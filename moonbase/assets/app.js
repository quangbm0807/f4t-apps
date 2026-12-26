// Moonbase Mole — a Free4Talk External App. A crew of little robots walks around a moon
// base doing tasks; one or more Moles hide among them, shut robots down and sabotage the
// base. A found wreck or the alarm bell calls a meeting: everyone talks in the Free4Talk
// room, then votes someone out.
//
// Network: the OWNER's browser runs the game (roles, tasks, kills, meetings, votes) and
// broadcasts the public STATE over TCP; roles go out privately. Every player owns their own
// position and sends it over UDP ~12 times a second to everyone; others smooth it out.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const M = window.MOON_MAP;
const TK = window.MoonTasks;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'moonbase';
const GAME_NAME = 'Moonbase Mole';
const I = K.i18n(window.MOON_I18N, 'moonbase-lang');
const tr = (k, p) => I.tr(k, p);

const COLORS = ['#e43b44', '#3b5dc9', '#38b764', '#ffcd75', '#ef7d57', '#f77bb5', '#8b4fd1', '#73eff7', '#e8ecf0', '#8f563b', '#a7f070', '#6b7a90'];
const MIN_PLAYERS = 3;
const SPEED = 4.2;
const GHOST_SPEED = 5.4;
const RAD = 0.3;
const R_CREW = 5.5;
const R_MOLE = 7.5;
const R_DARK = 2.3;
const USE_R = 1.35;
const BELL_R = 2.1;
const KILL_R = 1.6;
const REPORT_R = 2.4;
const SLACK = 1.6; // the owner allows for position lag when it checks a kill or a report
const RESULT_MS = 7000;
const GRACE_MS = 12000; // no kills or bell right after a start or a meeting
const SAB_GRACE_MS = 8000; // sabotage opens a bit before the bell
const SAB_CD = 30000;
const CORE_MS = 45000;
const VIEW = 12.5; // tiles across the short side of the screen
const OPTS = {
  moles: [1, 2, 3],
  cd: [20, 30, 45],
  tasks: [3, 5, 7],
  talk: [15, 30, 45],
  vote: [45, 90, 120],
  confirm: [1, 0],
};

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | MEET | END
  gid: 0, // game id
  rs: 0, // bumps when everyone goes back to the spawn
  settings: { moles: 1, cd: 30, tasks: 5, talk: 15, vote: 90, confirm: 1 },
  col: {}, // id -> colour index
  pl: [], // players in this game
  dead: {}, // id -> 1 shut down, 2 voted out, 3 left
  bodies: [], // [{ id, x, y }]
  td: 0, // tasks done / total
  tt: 0,
  sab: null, // { k: 'lights' } | { k: 'core', fx: [0, 0] }
  bell: {}, // id -> alarm uses left
  meet: null, // { by, body, stage: talk|vote|res, voted: [], res: { votes, out, mole, left } }
  win: '', // crew | mole
  why: '', // tasks | out | kill | core
  moles: [], // revealed at the end
  host: '', // who runs the game right now
  stats: {}, // id -> { g games, w wins, cw crew wins, mw mole wins, k shutdowns, t tasks, s streak, b best streak }
  hl: null, // this game's highlights: { t: [id, tasks], k: [id, shutdowns] }
  hat: {}, // id -> hat index
};
// local deadlines from the owner's timers
const D = { meet: 0, sab: 0, sabCd: 0, bellCd: 0, kill: 0 };

// ---------------------------------------------------------------- owner (game server)
const O = { roles: {}, tasks: {}, done: {}, cd: {}, votes: {}, kills: {}, inno: [], sabCdUntil: 0, bellCdUntil: 0, meetEnds: 0, sabEnds: 0, claimUntil: 0 };
function timers() {
  const now = Date.now();
  const rem = t => (t ? Math.max(0, t - now) : 0);
  return { m: rem(O.meetEnds), s: rem(O.sabEnds), sc: rem(O.sabCdUntil), b: rem(O.bellCdUntil) };
}
function push() {
  const tm = timers();
  ss.broadcast({ t: 'STATE', s: S, tm });
  applyState(S, tm);
}
function syncTo(id) {
  ss.send(id, { t: 'STATE', s: S, tm: timers() });
  if (S.pl.includes(id) && O.roles[id]) sendRole(id);
}
const SETTINGS_KEY = 'moonbase-settings';
function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
function ensureColors() {
  const here = ss.allIds();
  const col = { ...S.col };
  if (S.phase === 'LOBBY') Object.keys(col).forEach(id => !here.includes(id) && delete col[id]);
  here.forEach(id => {
    if (col[id] != null) return;
    const used = new Set(Object.values(col));
    let c = COLORS.findIndex((_, i) => !used.has(i));
    if (c < 0) c = Object.keys(col).length % COLORS.length;
    col[id] = c;
  });
  S.col = col;
}
const alive = id => S.pl.includes(id) && !S.dead[id];
const moleCount = n => Math.max(1, Math.min(S.settings.moles, Math.floor((n - 1) / 3)));
function posOf(id) {
  if (id === ss.me.id) return { x: me.x, y: me.y };
  const p = P[id];
  return p ? { x: p.tx, y: p.ty } : null;
}
const near = (a, b, r) => a && b && Math.hypot(a.x - b.x, a.y - b.y) <= r;

// ---------------------------------------------------------------- who runs the game
// The host is S.host: the Free4Talk OWNER at first. If the host leaves or reloads, the
// player with the smallest id takes over. The public state is already on every screen;
// the private part (roles, tasks, cooldowns) comes back from each player, who knows their own.
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set(); // players whose app said hello
const nextHost = (skip = '') => ss.allIds().filter(id => id !== skip).sort()[0] || '';
function becomeHost() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  loadOwner();
  ensureColors();
  push();
}
function takeover() {
  const now = Date.now();
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  O.roles = {};
  O.tasks = {};
  O.done = {};
  O.cd = {};
  O.votes = {};
  O.kills = {};
  O.meetEnds = D.meet || 0;
  O.sabEnds = D.sab || 0;
  O.sabCdUntil = Math.max(D.sabCd || 0, now + 5000);
  O.bellCdUntil = Math.max(D.bellCd || 0, now + 5000);
  O.claimUntil = 0;
  if (S.phase === 'MEET' && S.meet) {
    if (S.meet.stage === 'vote') S.meet = { ...S.meet, voted: [] }; // votes were on the old host: vote again
    if (!O.meetEnds) O.meetEnds = now + 5000;
  }
  if (S.phase === 'PLAY' || S.phase === 'MEET') {
    O.claimUntil = now + 3000;
    const here = ss.allIds();
    S.pl.forEach(id => !here.includes(id) && !S.dead[id] && (S.dead = { ...S.dead, [id]: 3 }));
  }
  ensureColors();
  push();
  ss.broadcast({ t: 'TAKEOVER' });
  if (O.claimUntil && R && R.gid === S.gid) claim(ss.me.id, mine());
}
function mine() {
  return { t: 'MINE', gid: R.gid, role: R.role, mates: R.mates, tasks: R.tasks, done: [...R.done], cd: Math.max(0, D.kill - Date.now()) };
}
// a player tells the new host who they are
function claim(id, d) {
  if (!O.claimUntil || d.gid !== S.gid || !S.pl.includes(id) || O.tasks[id]) return;
  const ok = i => Number.isInteger(i) && i >= 0 && i < M.STATIONS.length;
  O.roles[id] = d.role === 'mole' || O.roles[id] === 'mole' ? 'mole' : 'crew';
  (Array.isArray(d.mates) ? d.mates : []).forEach(m => S.pl.includes(m) && (O.roles[m] = 'mole'));
  O.tasks[id] = (Array.isArray(d.tasks) ? d.tasks : []).filter(ok).slice(0, 7);
  O.done[id] = (Array.isArray(d.done) ? d.done : []).filter(i => O.tasks[id].includes(i));
  if (O.roles[id] === 'mole') O.cd[id] = Date.now() + Math.max(0, Math.min(60000, +d.cd || 0));
  const here = ss.allIds();
  if (S.pl.filter(x => here.includes(x)).every(x => O.tasks[x])) finishClaims();
}
function finishClaims() {
  O.claimUntil = 0;
  const now = Date.now();
  const here = ss.allIds();
  S.pl.forEach(id => {
    if (O.tasks[id]) return;
    // nobody answered for this player: crew (unless a Mole named them), with fresh tasks
    O.roles[id] = O.roles[id] || 'crew';
    O.tasks[id] = K.shuffle(M.STATIONS.map(s => s.i)).slice(0, S.settings.tasks);
    O.done[id] = [];
    if (O.roles[id] === 'mole') O.cd[id] = now + S.settings.cd * 1000;
    if (here.includes(id)) sendRole(id);
  });
  recalcTasks();
  if (S.phase === 'PLAY' && checkWin()) return;
  if (S.phase === 'MEET' && S.meet.stage === 'vote' && allVoted()) {
    tally();
    return;
  }
  push();
}

function sendRole(id) {
  const role = O.roles[id];
  const data = {
    t: 'ROLE',
    gid: S.gid,
    role,
    mates: role === 'mole' ? S.pl.filter(x => O.roles[x] === 'mole') : [],
    tasks: O.tasks[id] || [],
    done: O.done[id] || [],
    cd: role === 'mole' ? Math.max(0, (O.cd[id] || 0) - Date.now()) : 0,
  };
  if (id === ss.me.id) onClient(id, data);
  else ss.send(id, data);
}
function sendCd(id) {
  const data = { t: 'CD', gid: S.gid, rem: Math.max(0, (O.cd[id] || 0) - Date.now()) };
  if (id === ss.me.id) onClient(id, data);
  else ss.send(id, data);
}
function recalcTasks() {
  const here = ss.allIds();
  let tt = 0;
  let td = 0;
  S.pl.forEach(id => {
    if (O.roles[id] !== 'crew') return;
    const d = (O.done[id] || []).length;
    td += d;
    tt += here.includes(id) ? (O.tasks[id] || []).length : d;
  });
  S.td = td;
  S.tt = tt;
}

function startGame() {
  ensureColors();
  const ids = ss.allIds().slice();
  if (ids.length < MIN_PLAYERS) return;
  const moles = K.shuffle(ids.slice()).slice(0, moleCount(ids.length));
  const now = Date.now();
  O.roles = {};
  O.tasks = {};
  O.done = {};
  O.cd = {};
  O.votes = {};
  O.kills = {};
  O.inno = [];
  O.claimUntil = 0;
  ids.forEach(id => {
    O.roles[id] = moles.includes(id) ? 'mole' : 'crew';
    O.tasks[id] = K.shuffle(M.STATIONS.map(s => s.i)).slice(0, S.settings.tasks);
    O.done[id] = [];
  });
  moles.forEach(id => (O.cd[id] = now + GRACE_MS));
  O.sabCdUntil = now + SAB_GRACE_MS;
  O.bellCdUntil = now + GRACE_MS;
  O.sabEnds = 0;
  O.meetEnds = 0;
  S = {
    ...S,
    phase: 'PLAY',
    gid: ((Math.random() * 2 ** 31) | 0) + 1,
    rs: S.rs + 1,
    pl: ids,
    dead: {},
    bodies: [],
    sab: null,
    meet: null,
    win: '',
    why: '',
    moles: [],
    hl: null,
    bell: Object.fromEntries(ids.map(id => [id, 1])),
  };
  recalcTasks();
  push();
  ids.forEach(sendRole);
}
function toLobby() {
  S = { ...S, phase: 'LOBBY', rs: S.rs + 1, pl: [], dead: {}, bodies: [], sab: null, meet: null, win: '', why: '', moles: [], td: 0, tt: 0 };
  O.meetEnds = 0;
  O.sabEnds = 0;
  ensureColors();
  push();
}
function endGame(win, why) {
  const stats = { ...S.stats };
  let ht = null;
  let hk = null;
  S.pl.forEach(id => {
    const st = { g: 0, w: 0, cw: 0, mw: 0, k: 0, t: 0, s: 0, b: 0, e: 0, ...(stats[id] || {}) };
    if (O.inno.includes(id)) st.e += 1;
    const role = O.roles[id] === 'mole' ? 'mole' : 'crew';
    const tasks = role === 'crew' ? (O.done[id] || []).length : 0;
    const kills = O.kills[id] || 0;
    st.g += 1;
    if (role === win) {
      st.w += 1;
      st[role === 'mole' ? 'mw' : 'cw'] += 1;
      st.s += 1;
      st.b = Math.max(st.b, st.s);
    } else st.s = 0;
    st.k += kills;
    st.t += tasks;
    stats[id] = st;
    if (tasks && (!ht || tasks > ht[1])) ht = [id, tasks];
    if (kills && (!hk || kills > hk[1])) hk = [id, kills];
  });
  S = { ...S, phase: 'END', win, why, moles: S.pl.filter(id => O.roles[id] === 'mole'), sab: null, meet: null, stats, hl: { t: ht, k: hk, e: O.inno.slice() } };
  O.meetEnds = 0;
  O.sabEnds = 0;
  push();
  return true;
}
// ends the game if someone has won; returns true then
function checkWin() {
  if (O.claimUntil) return false; // a new host is still learning who is who
  const here = ss.allIds();
  const live = S.pl.filter(id => !S.dead[id] && here.includes(id));
  const m = live.filter(id => O.roles[id] === 'mole').length;
  if (m === 0) return endGame('crew', 'out');
  if (m >= live.length - m) return endGame('mole', 'kill');
  if (S.tt > 0 && S.td >= S.tt) return endGame('crew', 'tasks');
  return false;
}
function startMeeting(by, body) {
  S = { ...S, phase: 'MEET', sab: null, meet: { by, body: body || '', stage: 'talk', voted: [], res: null } };
  O.votes = {};
  O.sabEnds = 0;
  O.meetEnds = Date.now() + S.settings.talk * 1000;
  push();
}
function allVoted() {
  const here = ss.allIds();
  return S.pl.filter(id => alive(id) && here.includes(id)).every(id => O.votes[id]);
}
function tally() {
  const here = ss.allIds();
  const count = {};
  Object.values(O.votes).forEach(v => (count[v] = (count[v] || 0) + 1));
  let top = '';
  let best = 0;
  let tie = false;
  Object.entries(count).forEach(([k, n]) => {
    if (n > best) {
      best = n;
      top = k;
      tie = false;
    } else if (n === best) tie = true;
  });
  let out = !tie && top && top !== 'skip' ? top : '';
  if (out && !alive(out)) out = '';
  const res = { votes: { ...O.votes }, out, mole: null, left: null };
  if (out) {
    S.dead = { ...S.dead, [out]: 2 };
    if (O.roles[out] !== 'mole') O.inno = [...O.inno, out];
    if (S.settings.confirm) {
      res.mole = O.roles[out] === 'mole';
      res.left = S.pl.filter(id => !S.dead[id] && here.includes(id) && O.roles[id] === 'mole').length;
    }
  }
  S.meet = { ...S.meet, stage: 'res', res };
  O.meetEnds = Date.now() + RESULT_MS;
  push();
}
function afterMeeting() {
  O.meetEnds = 0;
  S.meet = null;
  if (checkWin()) return;
  const now = Date.now();
  S = { ...S, phase: 'PLAY', bodies: [], rs: S.rs + 1 };
  Object.keys(O.cd).forEach(id => (O.cd[id] = now + S.settings.cd * 1000));
  O.sabCdUntil = now + SAB_GRACE_MS;
  O.bellCdUntil = now + GRACE_MS;
  push();
  Object.keys(O.cd).forEach(id => alive(id) && sendCd(id));
}
function ownerTick() {
  if (!amHost() || !ss.started) return;
  const now = Date.now();
  if (O.claimUntil) {
    if (now >= O.claimUntil) finishClaims();
    return;
  }
  // between games, give the game back to the Free4Talk room owner once their app is open
  if (S.phase === 'LOBBY' && !ss.isOwner()) {
    const o = ss.participants.find(p => p.role === 'OWNER');
    if (o && seen.has(o.id)) {
      S = { ...S, host: o.id };
      push();
      hostId = o.id;
      return;
    }
  }
  if (S.phase === 'PLAY' && S.sab && S.sab.k === 'core' && O.sabEnds && now >= O.sabEnds) {
    endGame('mole', 'core');
    return;
  }
  if (S.phase === 'MEET' && O.meetEnds && now >= O.meetEnds) {
    if (S.meet.stage === 'talk') {
      S.meet = { ...S.meet, stage: 'vote' };
      O.meetEnds = now + S.settings.vote * 1000;
      push();
    } else if (S.meet.stage === 'vote') tally();
    else afterMeeting();
  }
}
function onLeave() {
  const here = ss.allIds();
  if (S.phase === 'LOBBY') {
    ensureColors();
    push();
    return;
  }
  if (S.phase === 'END') {
    push();
    return;
  }
  let changed = false;
  S.pl.forEach(id => {
    if (!here.includes(id) && !S.dead[id]) {
      S.dead = { ...S.dead, [id]: 3 };
      changed = true;
    }
  });
  if (changed) recalcTasks();
  if (S.phase === 'PLAY' && changed && checkWin()) return;
  if (S.phase === 'MEET' && S.meet.stage === 'vote' && allVoted()) {
    tally();
    return;
  }
  push();
}

function onOwner(from, d) {
  const now = Date.now();
  switch (d.t) {
    case 'MINE':
      claim(from, d);
      break;
    case 'HAT': {
      const h = d.h | 0;
      if (h < 0 || h >= HATS.length || (S.hat[from] || 0) === h) return;
      S.hat = { ...S.hat, [from]: h };
      push();
      break;
    }
    case 'RESETSTATS':
      if (from !== ss.me.id || S.phase === 'PLAY' || S.phase === 'MEET') return;
      S.stats = {};
      S.hl = null;
      push();
      break;
    case 'COLOR': {
      const c = d.c | 0;
      if (S.phase !== 'LOBBY' || c < 0 || c >= COLORS.length) return;
      if (Object.entries(S.col).some(([id, v]) => v === c && id !== from)) return;
      S.col = { ...S.col, [from]: c };
      push();
      break;
    }
    case 'KILL': {
      const v = String(d.v || '');
      if (S.phase !== 'PLAY' || O.roles[from] !== 'mole' || !alive(from) || !alive(v) || O.roles[v] === 'mole') return;
      if (now < (O.cd[from] || 0)) return;
      const a = posOf(from);
      const b = posOf(v);
      if (!near(a, b, KILL_R + SLACK)) return;
      S.dead = { ...S.dead, [v]: 1 };
      S.bodies = [...S.bodies, { id: v, x: Math.round(b.x * 100) / 100, y: Math.round(b.y * 100) / 100 }];
      O.cd[from] = now + S.settings.cd * 1000;
      O.kills[from] = (O.kills[from] || 0) + 1;
      sendCd(from);
      if (!checkWin()) push();
      break;
    }
    case 'REPORT': {
      const b = S.bodies.find(x => x.id === d.b);
      if (S.phase !== 'PLAY' || !alive(from) || !b || !near(posOf(from), b, REPORT_R + SLACK)) return;
      startMeeting(from, b.id);
      break;
    }
    case 'BELL':
      if (S.phase !== 'PLAY' || !alive(from) || !(S.bell[from] > 0) || now < O.bellCdUntil) return;
      if (S.sab && S.sab.k === 'core') return;
      if (!near(posOf(from), M.SPOTS.bell, BELL_R + SLACK)) return;
      S.bell = { ...S.bell, [from]: S.bell[from] - 1 };
      startMeeting(from, '');
      break;
    case 'TASK': {
      const i = d.i | 0;
      if (S.phase !== 'PLAY' || O.roles[from] !== 'crew') return;
      if (!(O.tasks[from] || []).includes(i) || O.done[from].includes(i)) return;
      O.done[from] = [...O.done[from], i];
      recalcTasks();
      if (!checkWin()) push();
      break;
    }
    case 'SAB':
      if (S.phase !== 'PLAY' || O.roles[from] !== 'mole' || !alive(from) || S.sab || now < O.sabCdUntil) return;
      if (d.k === 'lights') S.sab = { k: 'lights' };
      else if (d.k === 'core') {
        S.sab = { k: 'core', fx: [0, 0] };
        O.sabEnds = now + CORE_MS;
      } else return;
      push();
      break;
    case 'FIX': {
      if (S.phase !== 'PLAY' || !S.sab || S.sab.k !== d.k || !alive(from)) return;
      if (d.k === 'lights') {
        if (!near(posOf(from), M.SPOTS.lights, USE_R + SLACK)) return;
        S.sab = null;
      } else {
        const p = d.p ? 1 : 0;
        if (!near(posOf(from), M.SPOTS[`core${p}`], USE_R + SLACK)) return;
        const fx = S.sab.fx.slice();
        fx[p] = 1;
        S.sab = fx[0] && fx[1] ? null : { k: 'core', fx };
      }
      if (!S.sab) {
        O.sabEnds = 0;
        O.sabCdUntil = now + SAB_CD;
      }
      push();
      break;
    }
    case 'VOTE': {
      if (S.phase !== 'MEET' || S.meet.stage !== 'vote' || !alive(from) || O.votes[from]) return;
      const v = d.v === 'skip' ? 'skip' : String(d.v || '');
      if (v !== 'skip' && !alive(v)) return;
      O.votes[from] = v;
      S.meet = { ...S.meet, voted: [...S.meet.voted, from] };
      if (allVoted() && !O.claimUntil) tally();
      else push();
      break;
    }
    // host only
    case 'SET': {
      if (from !== ss.me.id || S.phase !== 'LOBBY') return;
      const s = { ...S.settings };
      Object.keys(OPTS).forEach(k => d[k] != null && OPTS[k].includes(d[k]) && (s[k] = d[k]));
      S.settings = s;
      saveOwner();
      push();
      break;
    }
    case 'START':
      if (from === ss.me.id && (S.phase === 'LOBBY' || S.phase === 'END')) startGame();
      break;
    case 'LOBBY':
      if (from === ss.me.id && S.phase !== 'LOBBY') toLobby();
      break;
    default:
  }
}
function toOwner(data) {
  if (amHost()) onOwner(ss.me.id, data);
  else if (hostId) ss.send(hostId, data);
}
// someone opened the app and asks who runs the game
function onWho(from) {
  seen.add(from);
  if (amHost()) {
    ensureColors();
    push();
    if (S.pl.includes(from) && O.roles[from]) sendRole(from);
    return;
  }
  // the host itself asks: it reloaded and lost the game, so the next player takes over
  if (from === hostId) {
    const next = nextHost(from);
    if (next === ss.me.id) takeover();
    else hostId = next;
  }
}
function hello() {
  ss.broadcast({ t: 'WHO' });
  setTimeout(() => !hostId && ss.isOwner() && becomeHost(), 1500);
  setTimeout(() => {
    if (hostId) return;
    const ownerHere = ss.isOwner() || ss.participants.some(p => p.role === 'OWNER');
    if (!ownerHere && nextHost() === ss.me.id) becomeHost();
  }, 2500);
  setTimeout(() => {
    // still nobody: the smallest id among the open apps starts one
    if (hostId) return;
    const open = [...seen, ss.me.id].filter(id => ss.allIds().includes(id)).sort();
    if (open[0] === ss.me.id) becomeHost();
  }, 4500);
}

// ---------------------------------------------------------------- local player + others
const me = { x: M.SPAWN.x, y: M.SPAWN.y + M.SPAWN.r, f: 1, m: false, anim: 0, placed: false };
const P = {}; // id -> { x, y, tx, ty, f, m, anim, last }
let R = null; // my role: { gid, role, mates, tasks, done: Set }

const myRole = () => (R && R.gid === S.gid && S.phase !== 'LOBBY' ? R.role : '');
const inGame = () => S.phase !== 'LOBBY' && S.pl.includes(ss.me.id);
const isSpectator = () => S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id);
const isGhost = () => inGame() && !!S.dead[ss.me.id];
const amAlive = () => inGame() && !S.dead[ss.me.id];
const colorOf = id => COLORS[(S.col[id] ?? 11) % COLORS.length];

function spawnSlot() {
  const list = S.phase === 'LOBBY' ? ss.allIds().slice().sort() : S.pl;
  const i = Math.max(0, list.indexOf(ss.me.id));
  const a = (i / Math.max(1, list.length)) * Math.PI * 2 - Math.PI / 2;
  return { x: M.SPAWN.x + Math.cos(a) * M.SPAWN.r, y: M.SPAWN.y + Math.sin(a) * M.SPAWN.r };
}
function toSpawn() {
  const p = spawnSlot();
  me.x = p.x;
  me.y = p.y;
  me.placed = true;
  lastSent = 0;
}

// ---------------------------------------------------------------- client state
let prev = { phase: '', rs: -1, gid: 0, dead: 0, sab: '', stage: '' };
function applyState(s, tm = {}) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  const now = Date.now();
  D.meet = tm.m ? now + tm.m : 0;
  D.sab = tm.s ? now + tm.s : 0;
  D.sabCd = now + (tm.sc || 0);
  D.bellCd = now + (tm.b || 0);
  const myDead = S.dead[ss.me.id] || 0;
  const sabK = S.sab ? S.sab.k : '';
  const stage = S.meet ? S.meet.stage : '';
  if (S.rs !== prev.rs) toSpawn();
  if (S.phase !== prev.phase || stage !== prev.stage) {
    closeTask();
    closeMap();
  }
  if (S.phase === 'PLAY' && prev.phase && prev.phase !== 'PLAY' && prev.phase !== 'MEET') sound.start();
  if (S.phase === 'MEET' && prev.phase === 'PLAY') {
    sound.tone([880, 660, 880, 660], 0.14, 'square', 0.05);
    flashScreen('meet');
  }
  if (stage === 'res' && prev.stage === 'vote') {
    if (S.meet.res && S.meet.res.out) sound.tone([880, 700, 520, 380, 260, 180], 0.09, 'sawtooth', 0.035); // whoosh out the airlock
    else sound.tone([392, 330, 262], 0.16, 'triangle', 0.05);
  }
  if (S.gid === prev.gid && myDead === 1 && prev.dead === 0 && inGame()) {
    sound.tone([220, 110, 70], 0.16, 'sawtooth', 0.06);
    tipT.dead = Date.now();
    showSplash('dead');
  }
  if (sabK && sabK !== prev.sab && S.phase === 'PLAY') {
    sound.tone([660, 440, 660, 440], 0.12, 'sawtooth', 0.04);
    K.toast(tr(`sab.${sabK}.toast`));
  }
  if (!sabK && prev.sab && S.phase === 'PLAY') K.toast(tr('sab.fixed'), 'info');
  if (S.phase === 'END' && prev.phase !== 'END') countGame();
  if (S.phase === 'PLAY' && prev.phase !== 'PLAY' && prev.phase !== 'MEET') tipT.start = Date.now();
  if (S.phase === 'END' && prev.phase && prev.phase !== 'END') {
    const won = myTeam() && myTeam() === S.win;
    if (won) {
      sound.win();
      K.confetti(80);
    } else sound.bad();
  }
  if (S.phase === 'LOBBY') {
    R = null;
    freshHats = [];
  } else if ((!R || R.gid !== S.gid) && S.pl.includes(ss.me.id)) R = loadR(S.gid) || R;
  if (prev.host && S.host !== prev.host && S.phase !== 'LOBBY') K.toast(tr(S.host === ss.me.id ? 'toast.youHost' : 'toast.newHost'), 'info');
  prev = { phase: S.phase, rs: S.rs, gid: S.gid, dead: myDead, sab: sabK, stage, host: S.host };
  render();
}
function myTeam() {
  if (!S.pl.includes(ss.me.id)) return '';
  return S.moles.includes(ss.me.id) ? 'mole' : 'crew';
}

function onClient(from, d) {
  if (d.t === 'STATE') {
    if (!d.s || (from !== hostId && from !== d.s.host && from !== ss.me.id)) return;
    hostId = d.s.host || from;
    applyState(d.s, d.tm);
    return;
  }
  if (from !== hostId && from !== ss.me.id) return;
  if (d.t === 'TAKEOVER') {
    if (from !== ss.me.id && R && R.gid === S.gid) ss.send(from, mine());
  } else if (d.t === 'ROLE') {
    const fresh = !R || R.gid !== d.gid;
    R = { gid: d.gid, role: d.role, mates: d.mates || [], tasks: d.tasks || [], done: new Set(d.done || []) };
    saveR();
    D.kill = Date.now() + (d.cd || 0);
    if (fresh && d.gid === S.gid && S.phase === 'PLAY') showSplash('role');
    render();
  } else if (d.t === 'CD') {
    if (R && R.gid === d.gid) D.kill = Date.now() + (d.rem || 0);
  }
}
// ---------------------------------------------------------------- my record + hats (this device)
const REC_KEY = 'moonbase-me';
const HAT_KEY = 'moonbase-hat';
const TIPS_KEY = 'moonbase-tips';
const store = {
  get(k, d) {
    try {
      const v = JSON.parse(localStorage.getItem(k) || 'null');
      return v == null ? d : v;
    } catch (err) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (err) {
      /* storage blocked */
    }
  },
};
let rec = { g: 0, w: 0, cw: 0, mw: 0, last: '', ...store.get(REC_KEY, {}) };
let myHat = store.get(HAT_KEY, 0) | 0;
let tipsOff = store.get(TIPS_KEY, 0) === 1;
const hatOpen = (i, r = rec) => !!HATS[i] && r[HATS[i].need[0]] >= HATS[i].need[1];
let freshHats = []; // unlocked by the game that just ended
function countGame() {
  const team = myTeam();
  const tag = `${S.gid}`;
  if (!team || rec.last === tag) return;
  const before = HATS.map((h, i) => hatOpen(i));
  const won = team === S.win;
  rec = { ...rec, g: rec.g + 1, w: rec.w + (won ? 1 : 0), cw: rec.cw + (won && team === 'crew' ? 1 : 0), mw: rec.mw + (won && team === 'mole' ? 1 : 0), last: tag };
  store.set(REC_KEY, rec);
  freshHats = HATS.map((h, i) => i).filter(i => i && hatOpen(i) && !before[i]);
  if (freshHats.length) setTimeout(() => K.toast(tr('hat.new', { h: tr(`hat.${freshHats[0]}`) }), 'info'), 1800);
}
function pickHat(i) {
  if (!hatOpen(i) && i) {
    const [k, n] = HATS[i].need;
    K.toast(tr(`need.${k}`, { n }));
    return;
  }
  sound.click();
  myHat = i;
  store.set(HAT_KEY, i);
  toOwner({ t: 'HAT', h: i });
}

// my role survives a reload, so a new host can get it back from me
const R_KEY = 'moonbase-role';
function saveR() {
  try {
    if (R) localStorage.setItem(`${R_KEY}-${ss.me.id}`, JSON.stringify({ ...R, done: [...R.done] }));
  } catch (err) {
    /* storage blocked */
  }
}
function loadR(gid) {
  try {
    const r = JSON.parse(localStorage.getItem(`${R_KEY}-${ss.me.id}`) || 'null');
    if (r && r.gid === gid) return { gid, role: r.role, mates: r.mates || [], tasks: r.tasks || [], done: new Set(r.done || []) };
  } catch (err) {
    /* storage blocked */
  }
  return null;
}
function onPos(from, d) {
  if (from === ss.me.id) return;
  if ((d.rs | 0) < S.rs) return; // sent before the last teleport
  const x = +d.x;
  const y = +d.y;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  let p = P[from];
  if (!p) p = P[from] = { x, y, tx: x, ty: y, f: 1, m: false, anim: 0, last: 0 };
  p.tx = x;
  p.ty = y;
  p.f = d.f < 0 ? -1 : 1;
  p.m = !!d.m;
  p.last = Date.now();
}

// ---------------------------------------------------------------- input
const keys = new Set();
const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
let joy = null; // { id, ox, oy, x, y }
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (KEYMAP[e.code]) {
    keys.add(KEYMAP[e.code]);
    e.preventDefault();
    return;
  }
  if (e.repeat) return;
  if (e.code === 'Tab' && canWatch()) {
    e.preventDefault();
    return cycleWatch(e.shiftKey ? -1 : 1);
  }
  if (e.key === 'Escape') {
    if (helpOpen) setHelp(false);
    closeTask();
    closeMap();
  } else if (e.code === 'KeyE' || (e.code === 'Space' && !(e.target && e.target.tagName === 'BUTTON'))) {
    e.preventDefault();
    doUse();
  } else if (e.code === 'KeyQ') doKill();
  else if (e.code === 'KeyR') doReport();
  else if (e.code === 'KeyM') toggleMap();
});
window.addEventListener('keyup', e => KEYMAP[e.code] && keys.delete(KEYMAP[e.code]));
window.addEventListener('blur', () => {
  keys.clear();
  endJoy();
});

const view = $('#view');
const joyEl = $('#joy');
view.addEventListener('pointerdown', e => {
  if (joy || !canMove()) return;
  view.focus();
  joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
  try {
    view.setPointerCapture(e.pointerId);
  } catch (err) {
    /* fine */
  }
  const r = $('#stage').getBoundingClientRect();
  joyEl.style.left = `${e.clientX - r.left}px`;
  joyEl.style.top = `${e.clientY - r.top}px`;
  joyEl.hidden = false;
  joyEl.firstChild.style.transform = 'translate(-50%, -50%)';
});
view.addEventListener('pointermove', e => {
  if (!joy || e.pointerId !== joy.id) return;
  joy.x = e.clientX;
  joy.y = e.clientY;
  const v = joyVec();
  joyEl.firstChild.style.transform = `translate(calc(-50% + ${v.x * 34}px), calc(-50% + ${v.y * 34}px))`;
});
function endJoy() {
  joy = null;
  joyEl.hidden = true;
}
view.addEventListener('pointerup', e => joy && e.pointerId === joy.id && endJoy());
view.addEventListener('pointercancel', e => joy && e.pointerId === joy.id && endJoy());
view.addEventListener('contextmenu', e => e.preventDefault());
function joyVec() {
  if (!joy) return { x: 0, y: 0 };
  const dx = joy.x - joy.ox;
  const dy = joy.y - joy.oy;
  const d = Math.hypot(dx, dy);
  if (d < 6) return { x: 0, y: 0 };
  const k = Math.min(1, d / 40) / d;
  return { x: dx * k, y: dy * k };
}
function inputVec() {
  let x = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0);
  let y = (keys.has('d') ? 1 : 0) - (keys.has('u') ? 1 : 0);
  if (x || y) {
    const d = Math.hypot(x, y);
    return { x: x / d, y: y / d };
  }
  const j = joyVec();
  x = j.x;
  y = j.y;
  return { x, y };
}
// ---------------------------------------------------------------- watching
// Spectators and ghosts can follow one living player (◀ name ▶ or Tab) or fly free.
// Only the camera moves (a ghost stays where it is, so it never sits on top of the player);
// nothing new goes over the network.
let follow = null; // id being watched, null = free camera
let followAuto = true; // a spectator starts on someone; a ghost starts free
const canWatch = () => ss.started && S.phase === 'PLAY' && (isSpectator() || isGhost());
const watchList = () => S.pl.filter(id => id !== ss.me.id && alive(id) && P[id]);
function cycleWatch(dir) {
  const L = watchList();
  followAuto = false;
  if (!L.length) follow = null;
  else {
    const i = L.indexOf(follow);
    follow = i < 0 ? L[dir > 0 ? 0 : L.length - 1] : L[(i + dir + L.length) % L.length];
  }
  sound.click();
  renderWatch();
}
function freeWatch() {
  // fly on from where the watched player is (a ghost walks through walls, a spectator is never sent)
  if (follow && P[follow]) {
    me.x = P[follow].x;
    me.y = P[follow].y;
  }
  follow = null;
  followAuto = false;
  renderWatch();
}
// called every frame: who to stick to (null = free); a watched player who is out hands over to the next
function watchStep() {
  if (!canWatch()) {
    if (follow || !followAuto) {
      follow = null;
      followAuto = true;
      renderWatch();
    }
    return null;
  }
  if (follow && !(alive(follow) && P[follow])) {
    const L = watchList();
    follow = L.length ? L[0] : null;
    renderWatch();
  }
  if (!follow && followAuto && isSpectator()) {
    const L = watchList();
    if (L.length) {
      follow = L[0];
      renderWatch();
    }
  }
  if (!follow) return null;
  const v = canMove() ? inputVec() : { x: 0, y: 0 };
  if (v.x || v.y) {
    freeWatch();
    return null;
  }
  return P[follow];
}
let watchKey = '';
function renderWatch() {
  const bar = $('#watchbar');
  const on = canWatch();
  const k = [on, follow, I.lang, watchList().length].join('|');
  if (k === watchKey) return;
  watchKey = k;
  bar.hidden = !on;
  if (!on) return;
  bar.replaceChildren();
  const b = (txt, title, fn, cls = '') => {
    const x = el('button', `wb ${cls}`.trim(), txt);
    x.type = 'button';
    x.title = title;
    x.setAttribute('aria-label', title);
    x.onclick = fn;
    return x;
  };
  const who = el('div', 'wwho');
  if (follow) {
    who.append(el('span', 'wk', tr('watch.on')));
    who.append(K.nameFrame(f4t, follow, { fontSize: '13px', fontWeight: '700', color: '#f4f4f4', textAlign: 'center', lineHeight: '18px' }));
  } else who.append(el('span', 'wk free', tr(watchList().length ? 'watch.free' : 'watch.none')));
  bar.append(b('◀', tr('watch.prev'), () => cycleWatch(-1)), who, b('▶', tr('watch.next'), () => cycleWatch(1)));
  if (follow) bar.append(b('🕊', tr('watch.freeBtn'), freeWatch, 'wfree'));
}
function canMove() {
  if (!ss.started || taskOpen || mapOpen) return false;
  return S.phase === 'LOBBY' || S.phase === 'PLAY';
}

// ---------------------------------------------------------------- what is near me
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function visionR() {
  if (myRole() === 'mole') return R_MOLE;
  return S.sab && S.sab.k === 'lights' ? R_DARK : R_CREW;
}
const noFog = () => S.phase !== 'PLAY' || isSpectator() || isGhost();
function canSee(x, y) {
  if (noFog()) return true;
  return Math.hypot(x - me.x, y - me.y) <= visionR() && M.los(me.x, me.y, x, y);
}
function useTarget() {
  if (!ss.started || isSpectator()) return null;
  let best = null;
  let bd = 1e9;
  const consider = (o, d, r) => {
    if (d <= r && d < bd) {
      bd = d;
      best = o;
    }
  };
  if (S.phase === 'LOBBY') {
    M.STATIONS.forEach(st => consider({ type: 'task', st, practice: true }, dist(me, st), USE_R));
    return best;
  }
  if (S.phase !== 'PLAY') return null;
  const ghost = isGhost();
  if (!ghost && S.sab) {
    if (S.sab.k === 'lights') consider({ type: 'fix', k: 'lights' }, dist(me, M.SPOTS.lights), USE_R);
    else
      [0, 1].forEach(p => {
        if (!S.sab.fx[p]) consider({ type: 'fix', k: 'core', p }, dist(me, M.SPOTS[`core${p}`]), USE_R);
      });
  }
  if (!ghost) consider({ type: 'bell' }, dist(me, M.SPOTS.bell), BELL_R);
  if (R && R.gid === S.gid && !(ghost && R.role === 'mole'))
    R.tasks.forEach(i => {
      if (!R.done.has(i)) consider({ type: 'task', st: M.STATIONS[i] }, dist(me, M.STATIONS[i]), USE_R);
    });
  return best;
}
function killTarget() {
  if (S.phase !== 'PLAY' || myRole() !== 'mole' || !amAlive()) return null;
  let best = null;
  let bd = KILL_R;
  S.pl.forEach(id => {
    if (id === ss.me.id || !alive(id) || (R.mates || []).includes(id)) return;
    const p = P[id];
    if (!p) return;
    const d = Math.hypot(p.x - me.x, p.y - me.y);
    if (d <= bd && canSee(p.x, p.y)) {
      bd = d;
      best = id;
    }
  });
  return best;
}
function reportTarget() {
  if (S.phase !== 'PLAY' || !amAlive()) return null;
  let best = null;
  let bd = REPORT_R;
  S.bodies.forEach(b => {
    const d = dist(me, b);
    if (d <= bd && canSee(b.x, b.y)) {
      bd = d;
      best = b.id;
    }
  });
  return best;
}

// ---------------------------------------------------------------- actions
let taskOpen = null;
const taskHost = $('#task');
const taskApi = extra => ({ tr, sound, onClose: () => (taskOpen = null), ...extra });
function closeTask() {
  if (!taskOpen) return;
  taskOpen = null;
  TK.close(taskHost);
}
function doUse() {
  if (taskOpen || mapOpen) return;
  const t = useTarget();
  if (!t) return;
  endJoy();
  if (t.type === 'task') {
    const st = t.st;
    taskOpen = { type: 'task', i: st.i };
    TK.open(
      st.kind,
      taskHost,
      taskApi({
        onDone: () => {
          taskOpen = null;
          if (t.practice) return K.toast(tr('toast.practice'), 'info');
          if (!R || R.gid !== S.gid) return;
          R.done.add(st.i);
          saveR();
          if (!tipT.task) tipT.task = Date.now();
          if (R.role === 'crew') toOwner({ t: 'TASK', i: st.i });
          K.toast(tr('toast.taskDone'), 'info');
          render();
        },
      }),
      { title: `${tr(`room.${M.roomAt(st.x, st.y)}`)} · ${tr(`task.${st.kind}`)}` }
    );
  } else if (t.type === 'fix') {
    taskOpen = { type: 'fix', k: t.k, p: t.p };
    TK.open(
      'hold',
      taskHost,
      taskApi({
        onDone: () => {
          taskOpen = null;
          toOwner({ t: 'FIX', k: t.k, p: t.p || 0 });
        },
      }),
      { title: tr(`fix.${t.k}`), hint: tr(`fix.${t.k}.hint`), label: tr('tk.holdFix'), ms: 1500 }
    );
  } else if (t.type === 'bell') bellCard();
}
function bellCard() {
  taskOpen = { type: 'bell' };
  taskHost.hidden = false;
  const card = el('div', 'tk tk-bell');
  const head = el('div', 'tk-head');
  head.append(el('b', null, tr('bell.title')));
  const x = el('button', 'tk-x', '✕');
  x.type = 'button';
  x.onclick = closeTask;
  head.append(x);
  card.append(head);
  const uses = S.bell[ss.me.id] || 0;
  const wait = Math.ceil(Math.max(0, D.bellCd - Date.now()) / 1000);
  const core = S.sab && S.sab.k === 'core';
  const why = !uses ? tr('bell.used') : core ? tr('bell.core') : wait ? tr('bell.wait', { n: wait }) : '';
  const hint = el('p', 'tk-hint');
  hint.append(K.digits(why || tr('bell.hint')));
  card.append(hint);
  const b = el('button', 'tk-bellbtn', '🔔');
  b.type = 'button';
  b.disabled = !!why;
  b.onclick = () => {
    closeTask();
    toOwner({ t: 'BELL' });
  };
  const left = el('p', 'tk-msg');
  left.append(K.digits(tr('bell.left', { n: uses })));
  card.append(b, left);
  taskHost.replaceChildren(card);
}
function sabCard() {
  if (taskOpen) return;
  taskOpen = { type: 'sab' };
  taskHost.hidden = false;
  const card = el('div', 'tk tk-sab');
  const head = el('div', 'tk-head');
  head.append(el('b', null, tr('sab.title')));
  const x = el('button', 'tk-x', '✕');
  x.type = 'button';
  x.onclick = closeTask;
  head.append(x);
  const wait = Math.ceil(Math.max(0, D.sabCd - Date.now()) / 1000);
  const hint = el('p', 'tk-hint');
  hint.append(K.digits(S.sab ? tr('sab.busy') : wait ? tr('sab.wait', { n: wait }) : tr('sab.hint')));
  card.append(head, hint);
  const row = el('div', 'tk-sabrow');
  ['lights', 'core'].forEach(k => {
    const b = el('button', `tk-sabbtn ${k}`);
    b.type = 'button';
    b.append(el('span', 'ic', k === 'lights' ? '💡' : '☢'), el('b', null, tr(`sab.${k}`)), el('small', null, tr(`sab.${k}.desc`)));
    b.disabled = !!(S.sab || wait);
    b.onclick = () => {
      closeTask();
      toOwner({ t: 'SAB', k });
    };
    row.append(b);
  });
  card.append(row);
  taskHost.replaceChildren(card);
}
function doKill() {
  const v = killTarget();
  if (!v || Date.now() < D.kill || taskOpen) return;
  D.kill = Date.now() + S.settings.cd * 1000;
  toOwner({ t: 'KILL', v });
  sound.tone([300, 120], 0.1, 'sawtooth', 0.06);
  flashScreen('kill');
}
function doReport() {
  const b = reportTarget();
  if (!b || taskOpen) return;
  toOwner({ t: 'REPORT', b });
}

// ---------------------------------------------------------------- minimap
let mapOpen = false;
function closeMap() {
  mapOpen = false;
  $('#minimap').hidden = true;
}
function toggleMap() {
  if (mapOpen) return closeMap();
  if (taskOpen || !ss.started) return;
  mapOpen = true;
  endJoy();
  $('#minimap').hidden = false;
  drawMinimap();
}
$('#minimap').addEventListener('pointerdown', closeMap);
function drawMinimap() {
  const box = $('#minimap');
  const c = box.querySelector('canvas');
  const r = box.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const k = Math.min((r.width - 24) / M.W, (r.height - 60) / M.H);
  c.style.width = `${Math.floor(M.W * k)}px`;
  c.style.height = `${Math.floor(M.H * k)}px`;
  c.width = Math.floor(M.W * k * dpr);
  c.height = Math.floor(M.H * k * dpr);
  const g = c.getContext('2d');
  const s = c.width / M.W;
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#0b0d1a';
  g.fillRect(0, 0, c.width, c.height);
  g.globalAlpha = 0.85;
  g.drawImage(M.image(), 0, 0, c.width, c.height);
  g.globalAlpha = 1;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = `700 ${Math.max(10, Math.round(s * 1.1))}px ${I.lang === 'vi' ? 'VT323' : 'Pixelify Sans'}, sans-serif`;
  M.ROOMS.forEach(([id, x0, y0, x1, y1]) => {
    const cx = ((x0 + x1 + 1) / 2) * s;
    const cy = ((y0 + y1 + 1) / 2) * s;
    g.fillStyle = 'rgba(10,12,24,.65)';
    const t = tr(`room.${id}`);
    const w = g.measureText(t).width + 8;
    g.fillRect(cx - w / 2, cy - s * 0.8, w, s * 1.6);
    g.fillStyle = '#f4f4f4';
    g.fillText(t, cx, cy);
  });
  const mark = (x, y, col, sz = 0.7) => {
    g.fillStyle = '#1a1c2c';
    g.fillRect(x * s - sz * s - 2, y * s - sz * s - 2, sz * 2 * s + 4, sz * 2 * s + 4);
    g.fillStyle = col;
    g.fillRect(x * s - sz * s, y * s - sz * s, sz * 2 * s, sz * 2 * s);
  };
  if (S.phase === 'PLAY' && R && R.gid === S.gid) R.tasks.forEach(i => !R.done.has(i) && mark(M.STATIONS[i].x, M.STATIONS[i].y, '#ffcd75', 0.55));
  if (S.phase === 'PLAY' && S.sab) {
    if (S.sab.k === 'lights') mark(M.SPOTS.lights.x, M.SPOTS.lights.y, '#e43b44');
    else [0, 1].forEach(p => !S.sab.fx[p] && mark(M.SPOTS[`core${p}`].x, M.SPOTS[`core${p}`].y, '#e43b44'));
  }
  mark(M.SPOTS.bell.x, M.SPOTS.bell.y, '#b13e53', 0.45);
  mark(me.x, me.y, colorOf(ss.me.id), 0.75);
  const lg = $('#minimap .mm-legend');
  lg.replaceChildren();
  [
    [colorOf(ss.me.id), 'map.you'],
    ['#ffcd75', 'map.tasks'],
    ['#e43b44', 'map.sab'],
  ].forEach(([c, k]) => {
    const s = el('span');
    const i = el('i');
    i.style.setProperty('--c', c);
    s.append(i, tr(k));
    lg.append(s);
  });
  lg.append(el('span', null, tr('map.close')));
}

// ---------------------------------------------------------------- sprites
// An 11x14 pixel robot. b = body colour, d = its shade, w = its highlight.
const ROBOT = ['.....a.....', '.....o.....', '.ooooooooo.', '.obwbbbbbo.', '.obsssssbo.', 'EYES', '.obsssssbo.', '.obbbbbbbo.', '.ooooooooo.', 'obbdbbbdbbo', '.obbbbbbbo.', '.odddddddo.', 'LEG1', 'LEG2'];
const EYES = { r: '.obssesebo.', l: '.obesessbo.', f: '.obsesesbo.', x: '.obsxsxsbo.' };
const LEGS = [
  ['..og...go..', '..oo...oo..'],
  ['...og.go...', '...oo.oo...'],
];
// Hats sit on rows 0-4 of a 17-row sprite (the robot starts at row 3); a hat hides the antenna.
const HATS = [
  null,
  { need: ['g', 1], px: ['...........', '...........', '...ooooo...', '..orrrrro..', '.orrrrrrrro'] }, // cap
  { need: ['g', 3], px: ['.....w.....', '....ooo....', '...ouuuo...', '..ouuuuuo..', '.owlwlwlwo.'] }, // beanie
  { need: ['g', 5], px: ['.....y.....', '....opo....', '...opypo...', '..opppypo..', '.oypppppyo.'] }, // party hat
  { need: ['cw', 2], px: ['...........', '...p.p.....', '....y......', '...p.p.....', '....n......'] }, // flower
  { need: ['w', 3], px: ['..ooooooo..', '..okkkkko..', '..okkkkko..', '..orrrrro..', 'ooooooooooo'] }, // top hat
  { need: ['g', 10], px: ['..ooo.ooo..', '.owwwowwwo.', '.owwwwwwwo.', '..owwwwwo..', '..olllllo..'] }, // chef
  { need: ['mw', 1], px: ['l.........l', 'lo..ooo..ol', '.lommmmmol.', '..ommmmmo..', '.oyyyyyyyo.'] }, // viking
  { need: ['w', 8], px: ['...........', '..y..y..y..', '..yy.y.yy..', '..yyyyyyy..', '..yrycyry..'] }, // crown
  { need: ['g', 20], px: ['.....o.....', '....ovo....', '...ovyvo...', '..ovvvvvo..', 'ovvvvvvvvvo'] }, // wizard
];
const HAT_PAL = { o: '#1a1c2c', r: '#e43b44', w: '#f4f4f4', l: '#c0cbdc', u: '#3b5dc9', y: '#ffcd75', p: '#f77bb5', n: '#38b764', k: '#333c57', m: '#94b0c2', c: '#73eff7', v: '#8b4fd1' };
const hatOf = id => (S.hat && S.hat[id]) || 0;
if (!hatOpen(myHat)) myHat = 0;
const sprites = {};
function sprite(ci, eyes, leg, hat = 0) {
  const key = `${ci}|${eyes}|${leg}|${hat}`;
  if (sprites[key]) return sprites[key];
  const col = COLORS[ci % COLORS.length];
  const pal = { o: '#1a1c2c', b: col, d: M.shade(col, -0.35), w: M.shade(col, 0.55), s: '#29366f', e: '#73eff7', a: '#ffcd75', g: '#566c86', x: '#e43b44' };
  const c = document.createElement('canvas');
  c.width = 11;
  c.height = 17;
  const g = c.getContext('2d');
  ROBOT.forEach((row, y0) => {
    const y = y0 + 3;
    if (hat && y0 < 2) return;
    let r = row;
    if (row === 'EYES') r = EYES[eyes];
    else if (row === 'LEG1') r = LEGS[leg][0];
    else if (row === 'LEG2') r = LEGS[leg][1];
    [...r].forEach((ch, x) => {
      if (ch === '.') return;
      g.fillStyle = pal[ch];
      g.fillRect(x, y, 1, 1);
    });
  });
  if (HATS[hat])
    HATS[hat].px.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === '.') return;
        g.fillStyle = HAT_PAL[ch];
        g.fillRect(x, y, 1, 1);
      })
    );
  sprites[key] = c;
  return c;
}
const urls = {};
// a robot picture for lists; with a hat it is taller and pokes out above its box
function robotImg(ci, eyes = 'f', hat = 0) {
  const key = `${ci}|${eyes}|${hat}`;
  if (!urls[key]) {
    const c = document.createElement('canvas');
    const rows = hat ? 17 : 14;
    c.width = 33;
    c.height = rows * 3;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(sprite(ci, eyes, 0, hat), 0, 17 - rows, 11, rows, 0, 0, 33, rows * 3);
    urls[key] = c.toDataURL();
  }
  const img = el('img', hat ? 'robo hat' : 'robo');
  img.src = urls[key];
  img.alt = '';
  img.draggable = false;
  return img;
}

// ---------------------------------------------------------------- drawing
const g = view.getContext('2d');
const fogC = document.createElement('canvas');
const fg = fogC.getContext('2d');
const STARS = Array.from({ length: 140 }, () => ({ x: Math.random(), y: Math.random(), b: Math.random() < 0.2 ? 2 : 1, c: Math.random() < 0.15 ? '#73eff7' : '#f4f4f4' }));
let dpr = 1;
let sc = 32; // device pixels per tile
let cam = { x: me.x, y: me.y };
function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(view.clientWidth * dpr));
  const h = Math.max(1, Math.round(view.clientHeight * dpr));
  if (view.width !== w || view.height !== h) {
    view.width = w;
    view.height = h;
    fogC.width = w;
    fogC.height = h;
  }
  sc = Math.max(10, Math.round(Math.min(w, h) / VIEW));
}
new ResizeObserver(resize).observe(view);
// where on screen I stand: the middle, or the middle of what the lobby panel leaves free
const anchor = { x: 0.5, y: 0.5 };
function updateAnchor() {
  anchor.x = 0.5;
  anchor.y = 0.5;
  const lb = $('#lobbybox');
  if (lb.hidden || !lobbyOpen) return;
  const v = view.getBoundingClientRect();
  const r = lb.getBoundingClientRect();
  if (!v.width || !v.height) return;
  const freeRight = v.right - r.right;
  const freeBelow = v.bottom - r.bottom;
  if (freeRight > 170) anchor.x = (r.right - v.left + v.width) / 2 / v.width;
  else if (freeBelow > 120) anchor.y = (r.bottom - v.top + v.height) / 2 / v.height;
}
const SX = x => (x - cam.x) * sc + view.width * anchor.x;
const SY = y => (y - cam.y) * sc + view.height * anchor.y;

function drawRobot(x, y, ci, f, moving, anim, alpha = 1, hat = 0) {
  const pxl = (sc * 1.05) / 14;
  const leg = moving ? Math.floor(anim * 9) % 2 : 0;
  const bob = moving && leg ? -pxl : 0;
  const w = 11 * pxl;
  const h = 17 * pxl;
  const X = SX(x) - w / 2;
  const Y = SY(y) + sc * 0.3 - h + bob;
  g.globalAlpha = alpha * 0.35;
  g.fillStyle = '#000';
  g.fillRect(SX(x) - w * 0.4, SY(y) + sc * 0.22, w * 0.8, pxl * 2);
  g.globalAlpha = alpha;
  g.drawImage(sprite(ci, f < 0 ? 'l' : 'r', leg, hat), Math.round(X), Math.round(Y), Math.round(w), Math.round(h));
  g.globalAlpha = 1;
  return { x: SX(x), y: Y + (hat ? 0 : 3 * pxl) };
}
function drawWreck(x, y, ci, t) {
  const pxl = (sc * 1.05) / 14;
  g.save();
  g.translate(SX(x), SY(y) + sc * 0.1);
  g.rotate(-Math.PI / 2);
  g.drawImage(sprite(ci, 'x', 0), 0, 3, 11, 14, Math.round(-7 * pxl), Math.round(-5.5 * pxl), Math.round(11 * pxl), Math.round(14 * pxl));
  g.restore();
  // sparks
  if (Math.floor(t / 180) % 3 !== 0) {
    g.fillStyle = Math.floor(t / 90) % 2 ? '#ffcd75' : '#73eff7';
    const k = Math.floor(t / 180) % 4;
    g.fillRect(SX(x) + (k - 2) * pxl * 2, SY(y) - pxl * (3 + k), pxl * 1.5, pxl * 1.5);
    g.fillRect(SX(x) - (k - 1) * pxl * 3, SY(y) - pxl * (1 + k), pxl, pxl);
  }
}
function drawStars() {
  g.fillStyle = '#0b0d1a';
  g.fillRect(0, 0, view.width, view.height);
  const W = view.width;
  const H = view.height;
  STARS.forEach(s => {
    const x = (((s.x * W - cam.x * sc * 0.15) % W) + W) % W;
    const y = (((s.y * H - cam.y * sc * 0.15) % H) + H) % H;
    g.fillStyle = s.c;
    g.fillRect(Math.round(x), Math.round(y), s.b * dpr, s.b * dpr);
  });
}
function drawMap() {
  const img = M.image();
  const k = sc / M.TS;
  // only the part of the map image that is on screen
  const sx0 = Math.max(0, Math.floor((cam.x - view.width / 2 / sc) * M.TS));
  const sy0 = Math.max(0, Math.floor((cam.y - view.height / 2 / sc) * M.TS));
  const sx1 = Math.min(img.width, Math.ceil((cam.x + view.width / 2 / sc) * M.TS) + 1);
  const sy1 = Math.min(img.height, Math.ceil((cam.y + view.height / 2 / sc) * M.TS) + 1);
  if (sx1 <= sx0 || sy1 <= sy0) return;
  g.drawImage(img, sx0, sy0, sx1 - sx0, sy1 - sy0, SX(sx0 / M.TS), SY(sy0 / M.TS), (sx1 - sx0) * k, (sy1 - sy0) * k);
}
function drawFog() {
  const R0 = visionR();
  fg.globalCompositeOperation = 'source-over';
  fg.clearRect(0, 0, fogC.width, fogC.height);
  fg.fillStyle = 'rgba(6,7,16,0.92)';
  fg.fillRect(0, 0, fogC.width, fogC.height);
  const pts = M.vision(me.x, me.y, R0);
  fg.globalCompositeOperation = 'destination-out';
  fg.beginPath();
  for (let i = 0; i < pts.length; i += 2) {
    const x = SX(pts[i]);
    const y = SY(pts[i + 1]);
    if (i) fg.lineTo(x, y);
    else fg.moveTo(x, y);
  }
  fg.closePath();
  const cx = SX(me.x);
  const cy = SY(me.y);
  const gr = fg.createRadialGradient(cx, cy, R0 * sc * 0.55, cx, cy, R0 * sc);
  gr.addColorStop(0, 'rgba(0,0,0,1)');
  gr.addColorStop(1, 'rgba(0,0,0,0.15)');
  fg.fillStyle = gr;
  fg.fill();
  g.drawImage(fogC, 0, 0);
}
// pulsing frames on my tasks and on sabotage spots, with arrows at the screen edge
function markers(t) {
  const list = [];
  if (S.phase === 'PLAY' && R && R.gid === S.gid && !(isGhost() && R.role === 'mole'))
    R.tasks.forEach(i => !R.done.has(i) && list.push({ ...M.STATIONS[i], c: '#ffcd75' }));
  if (S.phase === 'PLAY' && S.sab && !isGhost()) {
    if (S.sab.k === 'lights') list.push({ ...M.SPOTS.lights, c: '#e43b44' });
    else [0, 1].forEach(p => !S.sab.fx[p] && list.push({ ...M.SPOTS[`core${p}`], c: '#e43b44' }));
  }
  const on = Math.floor(t / 400) % 2;
  const pad = 26 * dpr;
  list.forEach(m => {
    const x = SX(m.x);
    const y = SY(m.y);
    const inside = x > pad && y > pad && x < view.width - pad && y < view.height - pad;
    g.strokeStyle = m.c;
    g.lineWidth = Math.max(2, sc / 12);
    if (inside) {
      const r = sc * (on ? 0.62 : 0.55);
      g.strokeRect(Math.round(x - r), Math.round(y - r), Math.round(r * 2), Math.round(r * 2));
      return;
    }
    const cx = view.width * anchor.x;
    const cy = view.height * anchor.y;
    const a = Math.atan2(y - cy, x - cx);
    const ex = Math.cos(a) > 0 ? view.width - pad - cx : cx - pad;
    const ey = Math.sin(a) > 0 ? view.height - pad - cy : cy - pad;
    const k = Math.max(0, Math.min(ex / Math.abs(Math.cos(a) || 1e-6), ey / Math.abs(Math.sin(a) || 1e-6)));
    const ax = cx + Math.cos(a) * k;
    const ay = cy + Math.sin(a) * k;
    const z = (on ? 11 : 9) * dpr;
    g.save();
    g.translate(ax, ay);
    g.rotate(a);
    g.fillStyle = '#1a1c2c';
    g.beginPath();
    g.moveTo(z + 3 * dpr, 0);
    g.lineTo(-z, -z - 2 * dpr);
    g.lineTo(-z, z + 2 * dpr);
    g.closePath();
    g.fill();
    g.fillStyle = m.c;
    g.beginPath();
    g.moveTo(z, 0);
    g.lineTo(-z + 2 * dpr, -z + 1 * dpr);
    g.lineTo(-z + 2 * dpr, z - 1 * dpr);
    g.closePath();
    g.fill();
    g.restore();
  });
}

// name tags: one Free4Talk name iframe per player, moved over the canvas every frame
const tags = new Map(); // id -> { f, key }
function tagFor(id, color) {
  const key = `${id}|${color}`;
  let t = tags.get(id);
  if (t && t.key === key) return t.f;
  if (t) t.f.remove();
  const f = K.nameFrame(f4t, id, { fontSize: '12px', color, textAlign: 'center', textShadow: '1px 1px 0 #1a1c2c, -1px 1px 0 #1a1c2c, 1px -1px 0 #1a1c2c, -1px -1px 0 #1a1c2c' });
  f.classList.add('tag');
  $('#tags').append(f);
  tags.set(id, { f, key });
  return f;
}
function placeTags(shown) {
  tags.forEach((t, id) => {
    const s = shown.get(id);
    if (!s) {
      if (t.f.style.visibility !== 'hidden') t.f.style.visibility = 'hidden';
      return;
    }
    t.f.style.visibility = 'visible';
    t.f.style.opacity = s.ghost ? '0.6' : '1';
    t.f.style.transform = `translate(${Math.round(s.x / dpr - 70)}px, ${Math.round(s.y / dpr - 19)}px)`;
  });
}

let lastT = 0;
let lastSent = 0;
let sentX = 0;
let sentY = 0;
function frame(t) {
  const dt = Math.min(0.05, (t - (lastT || t)) / 1000);
  lastT = t;
  step(dt);
  draw(t);
  requestAnimationFrame(frame);
}
function step(dt) {
  const ghostLike = isGhost() || isSpectator();
  // watching someone: the camera rides along with them until a move key / the stick takes over
  const fp = watchStep();
  if (fp) me.m = false;
  else if (canMove()) {
    const v = inputVec();
    if (v.x || v.y) {
      const spd = (ghostLike ? GHOST_SPEED : SPEED) * dt;
      [me.x, me.y] = M.move(me.x, me.y, v.x * spd, v.y * spd, RAD, ghostLike);
      me.m = true;
      if (Math.abs(v.x) > 0.15) me.f = v.x < 0 ? -1 : 1;
      const was = Math.floor(me.anim * 4.5);
      me.anim += dt;
      if (!ghostLike && Math.floor(me.anim * 4.5) !== was) sound.tone([was % 2 ? 95 : 80], 0.045, 'triangle', 0.05);
      tipT.moved = true;
    } else me.m = false;
  } else me.m = false;
  // others glide toward their last reported spot
  const k = 1 - Math.exp(-dt * 14);
  Object.values(P).forEach(p => {
    const d = Math.hypot(p.tx - p.x, p.ty - p.y);
    if (d > 3) {
      p.x = p.tx;
      p.y = p.ty;
    } else {
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
    }
    if (p.m) p.anim += dt;
  });
  const tgt = fp || me;
  cam.x += (tgt.x - cam.x) * Math.min(1, dt * 12);
  cam.y += (tgt.y - cam.y) * Math.min(1, dt * 12);
  netSend();
}
function netSend() {
  if (!ss.started || isSpectator() || !ss.me.id) return;
  const now = Date.now();
  const moved = Math.abs(me.x - sentX) > 0.01 || Math.abs(me.y - sentY) > 0.01;
  if (now - lastSent < (moved ? 80 : 1000)) return;
  const others = ss.allIds().filter(id => id !== ss.me.id);
  lastSent = now;
  sentX = me.x;
  sentY = me.y;
  if (!others.length) return;
  f4t.sendUdpMessage(others, { t: 'P', x: Math.round(me.x * 100) / 100, y: Math.round(me.y * 100) / 100, f: me.f, m: me.m ? 1 : 0, rs: S.rs });
}
// one player's bad data must never stop the whole picture (crowded rooms): skip just that drawing, warn once
let drawErr = false;
function safely(ctx, fn) {
  const m = ctx.getTransform();
  try {
    fn();
  } catch (err) {
    ctx.setTransform(m);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([]);
    if (!drawErr) {
      drawErr = true;
      console.warn('draw skipped', err);
    }
  }
}
function draw(t) {
  if (!view.width) return;
  const shown = new Map();
  drawStars();
  g.imageSmoothingEnabled = false;
  drawMap();
  if (S.phase !== 'LOBBY') S.bodies.forEach(b => canSee(b.x, b.y) && safely(g, () => drawWreck(b.x, b.y, S.col[b.id] ?? 11, t)));
  const seeGhosts = isGhost() || isSpectator() || S.phase === 'END';
  const here = ss.allIds();
  const people = [];
  const roster = S.phase === 'LOBBY' ? here : S.pl;
  roster.forEach(id => {
    if (!here.includes(id)) return;
    const isMe = id === ss.me.id;
    if (isMe && isSpectator()) return;
    const p = isMe ? me : P[id];
    if (!p) return;
    const ghost = S.phase !== 'LOBBY' && !!S.dead[id];
    if (ghost && (S.dead[id] === 3 || !seeGhosts)) return;
    if (!isMe && !ghost && !canSee(p.x, p.y)) return;
    people.push({ id, p, ghost, isMe });
  });
  people.sort((a, b) => a.p.y - b.p.y);
  people.forEach(({ id, p, ghost }) => safely(g, () => {
    const ci = S.col[id] ?? 11;
    const float = ghost ? Math.sin(t / 300 + ci) * sc * 0.06 : 0;
    const top = drawRobot(p.x, p.y + float / sc, ci, p.f, ghost ? false : p.m, p.anim, ghost ? 0.45 : 1, hatOf(id));
    shown.set(id, { x: top.x, y: top.y, ghost });
  }));
  if (S.phase === 'PLAY' && !noFog()) drawFog();
  markers(t);
  // name tags: moles see each other in red
  const mates = myRole() === 'mole' ? R.mates : [];
  people.forEach(({ id }) => tagFor(id, mates.includes(id) || (S.phase === 'END' && S.moles.includes(id)) ? '#ff6b78' : '#f4f4f4'));
  placeTags(shown);
}

// ---------------------------------------------------------------- render (DOM)
const keysR = { head: '', hud: '', list: '', lobby: '', over: '', overLive: '' };
let helpOpen = false;
let lobbyOpen = true;
let listOpen = true;
let showSet = false;

function render() {
  document.body.classList.toggle('mini', ss.displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  renderHead();
  renderList();
  renderLobby();
  renderHud();
  renderWatch();
  renderOverlay();
  updateTimer();
  if (mapOpen) drawMinimap();
}

function renderHead() {
  const role = myRole();
  const k = [I.lang, S.phase, role, isGhost(), isSpectator(), S.td, S.tt].join('|');
  if (k === keysR.head) return;
  keysR.head = k;
  const chip = $('#phase');
  let txt = tr(`phase.${S.phase}`);
  let cls = '';
  if (S.phase === 'PLAY') {
    if (isSpectator()) txt = tr('role.watch');
    else if (isGhost()) {
      txt = tr('role.ghost');
      cls = 'ghost';
    } else if (role) {
      txt = tr(`role.${role}`);
      cls = role;
    }
  }
  chip.replaceChildren(el('b', cls, txt));
  const h = $('#headline');
  h.replaceChildren();
  if (S.phase === 'LOBBY') h.append(el('span', 'title', 'MOONBASE MOLE'));
  else {
    const pct = S.tt ? Math.min(100, Math.round((S.td / S.tt) * 100)) : 0;
    const bar = el('div', 'tbar');
    bar.title = tr('head.tasks');
    const lab = el('span', 'tlab', tr('head.tasks'));
    const track = el('i', 'track');
    const fill = el('b');
    fill.style.width = `${pct}%`;
    track.append(fill);
    const n = el('span', 'num tnum', `${S.td}/${S.tt}`);
    bar.append(lab, track, n);
    h.append(bar);
  }
}

function renderList() {
  const box = $('#tasklist');
  const show = S.phase === 'PLAY' && !isSpectator() && R && R.gid === S.gid;
  const k = [I.lang, show, listOpen, show && [...R.done].join(','), myRole(), isGhost(), show && R.tasks.join(',')].join('|');
  if (k === keysR.list) return;
  keysR.list = k;
  box.hidden = !show;
  box.replaceChildren();
  if (!show) return;
  const role = R.role;
  const head = el('button', 'tl-head');
  head.type = 'button';
  head.append(el('b', null, role === 'mole' ? tr('list.mole') : tr('list.crew')), el('span', null, listOpen ? '▴' : '▾'));
  head.onclick = () => {
    listOpen = !listOpen;
    keysR.list = '';
    renderList();
  };
  box.append(head);
  if (!listOpen) return;
  if (role === 'mole') {
    box.append(el('p', 'tl-note mole', isGhost() ? tr('list.moleGhost') : tr('list.moleHint')));
    if (R.mates.length > 1) {
      const m = el('div', 'tl-mates');
      m.append(el('span', null, tr('list.mates')));
      R.mates.filter(id => id !== ss.me.id).forEach(id => {
        const s = el('span', 'mate');
        s.append(robotImg(S.col[id] ?? 11), K.nameFrame(f4t, id, { fontSize: '12px', color: '#ff6b78' }));
        m.append(s);
      });
      box.append(m);
    }
  } else if (isGhost()) box.append(el('p', 'tl-note', tr('list.ghost')));
  const ul = el('ul');
  R.tasks.forEach(i => {
    const st = M.STATIONS[i];
    const li = el('li', R.done.has(i) ? 'done' : '');
    li.append(el('span', 'tl-room', tr(`room.${M.roomAt(st.x, st.y)}`)), el('span', null, tr(`task.${st.kind}`)));
    ul.append(li);
  });
  if (role === 'mole') ul.classList.add('fake');
  box.append(ul);
}

function renderLobby() {
  const box = $('#lobbybox');
  const show = S.phase === 'LOBBY' && ss.started;
  const taken = Object.entries(S.col).map(([id, c]) => `${id}:${c}`).join(',');
  const k = [I.lang, show, lobbyOpen, showSet, taken, JSON.stringify(S.settings), ss.allIds().length, amHost(), JSON.stringify(S.stats), JSON.stringify(S.hat), showBoard, rec.g].join('|');
  if (k === keysR.lobby) return;
  keysR.lobby = k;
  box.hidden = !show;
  box.replaceChildren();
  if (!show) return;
  if (!lobbyOpen) {
    const b = el('button', 'lb-pill', `▾ ${tr('lobby.show')}`);
    b.type = 'button';
    b.onclick = () => {
      lobbyOpen = true;
      renderLobby();
    };
    box.append(b);
    return;
  }
  const top = el('div', 'lb-top');
  top.append(el('h1', null, 'MOONBASE MOLE'));
  const hide = el('button', 'lb-hide', '▴');
  hide.type = 'button';
  hide.title = tr('lobby.hide');
  hide.onclick = () => {
    lobbyOpen = false;
    renderLobby();
  };
  top.append(hide);
  box.append(top, el('p', 'lead', tr('lobby.sub')));
  // colour picker
  const sw = el('div', 'swatches');
  const mine = S.col[ss.me.id];
  COLORS.forEach((c, i) => {
    const owner = Object.keys(S.col).find(id => S.col[id] === i);
    const b = el('button', `sw${i === mine ? ' on' : ''}${owner && owner !== ss.me.id ? ' taken' : ''}`);
    b.type = 'button';
    b.style.setProperty('--c', c);
    b.title = tr(`color.${i}`);
    b.disabled = !!(owner && owner !== ss.me.id);
    b.onclick = () => {
      sound.click();
      toOwner({ t: 'COLOR', c: i });
    };
    sw.append(b);
  });
  box.append(sw, hatRow());
  const n = ss.allIds().length;
  const cl = el('p', 'count-line');
  cl.append(K.digits(tr('lobby.players', { n, m: moleCount(n) })));
  box.append(cl);
  const sb = el('button', 'lb-set', `${showSet ? '▴' : '▾'} ${tr('lobby.settings')}`);
  sb.type = 'button';
  sb.onclick = () => {
    showSet = !showSet;
    renderLobby();
  };
  box.append(sb);
  if (showSet) box.append(settingsGrid());
  if (amHost()) {
    const go = btn('go big', tr('btn.start'), () => toOwner({ t: 'START' }), n < MIN_PLAYERS);
    box.append(go);
    if (n < MIN_PLAYERS) box.append(el('p', 'muted small', tr('lobby.need', { n: MIN_PLAYERS })));
  } else box.append(el('p', 'muted wait', tr('lobby.waitHost')));
  box.append(el('p', 'muted small', tr('lobby.practice')));
  if (Object.keys(S.stats).length) {
    const tb = el('button', 'lb-set', `${showBoard ? '▴' : '▾'} ${tr('board.title')}`);
    tb.type = 'button';
    tb.onclick = () => {
      showBoard = !showBoard;
      renderLobby();
    };
    box.append(tb);
    if (showBoard) {
      box.append(scoreboard());
      if (amHost()) {
        let armed = false;
        const rb = btn('ghost small', tr('board.reset'), () => {
          if (!armed) {
            armed = true;
            rb.textContent = tr('board.resetSure');
            return;
          }
          toOwner({ t: 'RESETSTATS' });
        });
        box.append(rb);
      }
    }
  }
  if (rec.g) {
    const r = el('p', 'muted small my-rec');
    r.append(K.digits(tr('rec.line', { g: rec.g, w: rec.w })));
    box.append(r);
  }
}
let showBoard = true;
function hatRow() {
  const row = el('div', 'hats');
  row.append(el('span', 'hats-k', tr('hat.label')));
  const ci = S.col[ss.me.id] ?? 11;
  HATS.forEach((h, i) => {
    const open = !i || hatOpen(i);
    const b = el('button', `hat-b${i === hatOf(ss.me.id) ? ' on' : ''}${open ? '' : ' locked'}`);
    b.type = 'button';
    b.title = open ? tr(`hat.${i}`) : `${tr(`hat.${i}`)} · ${tr(`need.${h.need[0]}`, { n: h.need[1] })}`;
    b.setAttribute('aria-label', b.title);
    if (i) b.append(robotImg(ci, 'f', i));
    else b.append(el('span', 'hat-none', '∅'));
    if (!open) b.append(el('i', 'lock', '🔒'));
    b.onclick = () => pickHat(i);
    row.append(b);
  });
  return row;
}
// session scoreboard: everyone who played in this room while the app was open
function scoreboard(highlight = false) {
  const here = ss.allIds();
  const ids = Object.keys(S.stats).filter(id => here.includes(id) || S.pl.includes(id));
  ids.sort((a, b) => S.stats[b].w - S.stats[a].w || S.stats[b].g - S.stats[a].g);
  const t = el('table', 'board');
  const hd = el('tr');
  ['', 'board.w', 'board.s', 'board.t', 'board.k'].forEach(k => {
    const th = el('th', null, k ? tr(k) : '');
    if (k) th.title = tr(`${k}T`);
    hd.append(th);
  });
  t.append(hd);
  ids.slice(0, 12).forEach((id, n) => {
    const st = S.stats[id];
    const tr_ = el('tr', `${id === ss.me.id ? 'me' : ''}${highlight && n === 0 && st.w ? ' top' : ''}`);
    const nm = el('td', 'b-name');
    nm.append(who(id, '13px'));
    const cell = (v, cls = '') => {
      const c = el('td', `num ${cls}`);
      c.append(K.digits(v));
      return c;
    };
    tr_.append(nm, cell(`${st.w}/${st.g}`), cell(st.s > 1 ? `${st.s}🔥` : String(st.s), st.s > 1 ? 'hot' : ''), cell(String(st.t)), cell(String(st.k)));
    t.append(tr_);
  });
  return t;
}
const SETTING_FIELDS = [
  ['moles', v => String(v)],
  ['cd', v => tr('fmt.s', { n: v })],
  ['tasks', v => String(v)],
  ['talk', v => tr('fmt.s', { n: v })],
  ['vote', v => tr('fmt.s', { n: v })],
  ['confirm', v => tr(v ? 'opt.on' : 'opt.off')],
];
function settingsGrid() {
  const grid = el('div', 'settings');
  SETTING_FIELDS.forEach(([key, fmt]) => {
    const row = el('div', 'set');
    row.append(el('span', 'set-k', tr(`set.${key}`)));
    if (amHost()) {
      const opts = el('div', 'opts');
      OPTS[key].forEach(v => {
        const b = el('button', `opt${S.settings[key] === v ? ' on' : ''}`);
        b.append(K.digits(fmt(v)));
        b.type = 'button';
        b.onclick = () => {
          sound.click();
          toOwner({ t: 'SET', [key]: v });
        };
        opts.append(b);
      });
      row.append(opts);
    } else {
      const v = el('b', 'set-v');
      v.append(K.digits(fmt(S.settings[key])));
      row.append(v);
    }
    grid.append(row);
  });
  return grid;
}

// action buttons + sabotage banner + room chip; cheap, so it runs on a timer too
function renderHud() {
  const use = useTarget();
  const kill = killTarget();
  const rep = reportTarget();
  const role = myRole();
  const now = Date.now();
  const kcd = Math.ceil(Math.max(0, D.kill - now) / 1000);
  const scd = Math.ceil(Math.max(0, D.sabCd - now) / 1000);
  const playing = S.phase === 'PLAY';
  const moleUp = playing && role === 'mole' && amAlive();
  const useLabel = !use ? 'use' : use.type === 'fix' ? 'fix' : use.type === 'bell' ? 'bell' : 'use';
  const at = (canWatch() && follow && P[follow]) || me;
  const room = M.roomAt(at.x, at.y);
  const sabTxt = playing && S.sab ? sabText() : '';
  const k = [I.lang, S.phase, !!use, useLabel, !!kill, kcd, !!rep, moleUp, scd, !!S.sab, room, sabTxt, isSpectator(), ss.started].join('|');
  if (k === keysR.hud) return;
  keysR.hud = k;
  const set = (id, on, label, dis) => {
    const b = $(id);
    b.hidden = !on;
    if (label != null) b.querySelector('b').textContent = label;
    b.disabled = !!dis;
  };
  const acting = ss.started && (S.phase === 'LOBBY' || playing) && !isSpectator();
  set('#b-use', acting, tr(`act.${useLabel}`), !use);
  $('#b-use').classList.toggle('ready', !!use);
  $('#b-report').classList.toggle('ready', !!rep);
  $('#b-kill').classList.toggle('ready', !!kill && !kcd);
  $('#b-use').querySelector('.ic').textContent = useLabel === 'fix' ? '🔧' : useLabel === 'bell' ? '🔔' : '✋';
  set('#b-report', playing && amAlive(), tr('act.report'), !rep);
  set('#b-kill', moleUp, kcd ? String(kcd) : tr('act.kill'), !kill || kcd > 0);
  set('#b-sab', moleUp, scd && !S.sab ? String(scd) : tr('act.sab'), !!S.sab || scd > 0);
  set('#b-map', ss.started && S.phase !== 'MEET' && S.phase !== 'END', tr('act.map'), false);
  const chip = $('#roomchip');
  const rn = room ? tr(`room.${room}`) : '';
  chip.hidden = !rn || S.phase !== 'PLAY';
  chip.textContent = rn;
  const sb = $('#sabbar');
  sb.hidden = !sabTxt;
  sb.replaceChildren(K.digits(sabTxt));
  sb.className = S.sab ? S.sab.k : '';
}
function sabText() {
  if (S.sab.k === 'lights') return tr('sab.lights.bar');
  const left = Math.ceil(Math.max(0, D.sab - Date.now()) / 1000);
  return tr('sab.core.bar', { n: left, a: S.sab.fx[0] ? '✔' : '✖', b: S.sab.fx[1] ? '✔' : '✖' });
}

// ---------------------------------------------------------------- overlay: meeting, end, help
function setHelp(on) {
  helpOpen = on;
  keysR.over = '';
  renderOverlay();
}
let pick = ''; // the player I tapped in a vote, before confirming
let meetEls = null; // { tiles, foot } of the open vote card
function renderOverlay() {
  const ov = $('#overlay');
  const show = helpOpen || S.phase === 'MEET' || S.phase === 'END';
  const m = S.meet;
  const k = [I.lang, helpOpen, S.phase, S.gid, m && m.stage, m && JSON.stringify(m.res), ss.allIds().join(','), amHost(), myTeam(), JSON.stringify(S.stats), JSON.stringify(S.hat)].join('|');
  // votes and taps only touch the open vote card, so its name frames never reload
  const live = [m && m.voted.join(','), pick].join('|');
  if (k === keysR.over) {
    if (live !== keysR.overLive) {
      keysR.overLive = live;
      updateMeet();
    }
    return;
  }
  keysR.over = k;
  keysR.overLive = live;
  meetEls = null;
  ov.hidden = !show;
  ov.replaceChildren();
  if (!show) return;
  const card = el('div', 'card');
  if (helpOpen) helpCard(card);
  else if (S.phase === 'MEET') meetCard(card);
  else endCard(card);
  ov.append(card);
}
function who(id, size = '14px', extra = {}) {
  const s = el('span', 'who');
  s.append(robotImg(S.col[id] ?? 11, S.dead[id] && S.phase !== 'LOBBY' ? 'x' : 'f', hatOf(id)), K.nameFrame(f4t, id, { fontSize: size, ...extra }));
  return s;
}
function meetCard(card) {
  const m = S.meet;
  card.classList.add('meet');
  card.append(el('h2', null, m.body ? tr('meet.body') : tr('meet.bell')));
  const sub = el('div', 'meet-sub');
  if (m.body) {
    sub.append(who(m.by), el('span', null, tr('meet.found')), who(m.body));
  } else sub.append(who(m.by), el('span', null, tr('meet.rang')));
  card.append(sub);
  const stageLine = el('p', 'meet-time');
  card.append(stageLine);
  const res = m.res;
  const votersFor = id => (res ? Object.keys(res.votes).filter(v => res.votes[v] === id) : []);
  const grid = el('div', 'vgrid');
  const tiles = {};
  S.pl.forEach(id => {
    const dead = !!S.dead[id];
    const t = el('div', 'vt');
    const main = el('button', 'vt-main');
    main.type = 'button';
    main.append(robotImg(S.col[id] ?? 11, dead ? 'x' : 'f', hatOf(id)));
    const nm = el('span', 'vt-name');
    nm.append(K.nameFrame(f4t, id, { fontSize: '14px' }));
    const tag = el('span', 'vt-tag');
    main.append(nm, tag);
    if (id === m.by) main.append(el('span', 'vt-caller', m.body ? '📢' : '🔔'));
    main.onclick = () => {
      sound.click();
      pick = pick === id ? '' : id;
      renderOverlay();
    };
    const row = el('div', 'vt-confirm');
    row.append(
      btn('go small', tr('vote.yes'), () => {
        toOwner({ t: 'VOTE', v: id });
        pick = '';
      }),
      btn('ghost small', '✕', () => {
        pick = '';
        renderOverlay();
      })
    );
    t.append(main, row);
    if (res) {
      const dots = el('div', 'vt-dots');
      votersFor(id).forEach(v => dots.append(robotImg(S.col[v] ?? 11)));
      t.append(dots);
    }
    grid.append(t);
    tiles[id] = { t, main, tag, row };
  });
  card.append(grid);
  const foot = el('div', 'meet-foot');
  card.append(foot);
  meetEls = { tiles, foot };
  updateMeet();
}
// the parts of the vote card that change with each vote or tap, written in place
function updateMeet() {
  const m = S.meet;
  if (!meetEls || !m) return;
  const iCan = m.stage === 'vote' && amAlive() && !m.voted.includes(ss.me.id);
  if (!pick || !iCan) pick = iCan ? pick : '';
  const here = ss.allIds();
  const res = m.res;
  const votersFor = id => (res ? Object.keys(res.votes).filter(v => res.votes[v] === id) : []);
  S.pl.forEach(id => {
    const o = meetEls.tiles[id];
    if (!o) return;
    const dead = !!S.dead[id];
    const gone = !here.includes(id);
    o.t.className = `vt${dead ? ' dead' : ''}${id === ss.me.id ? ' me' : ''}${pick === id ? ' pick' : ''}${res && res.out === id ? ' out' : ''}`;
    o.main.disabled = !iCan || dead || gone;
    const tagTxt = gone ? tr('vt.left') : S.dead[id] === 2 ? tr('vt.out') : dead ? tr('vt.dead') : m.voted.includes(id) ? tr('vt.voted') : '';
    o.tag.hidden = !tagTxt;
    o.tag.textContent = tagTxt;
    o.tag.className = `vt-tag${m.voted.includes(id) && !dead ? ' ok' : ''}`;
    o.row.hidden = !(pick === id && iCan);
  });
  const foot = meetEls.foot;
  if (res && foot.firstChild) return; // the result (with a name frame) is written once
  foot.replaceChildren();
  if (res) {
    const sk = el('div', 'skip-row');
    sk.append(el('span', null, tr('vote.skipped')));
    votersFor('skip').forEach(v => sk.append(robotImg(S.col[v] ?? 11)));
    foot.append(sk);
    const out = el('div', 'meet-res');
    if (res.out) {
      const line = el('p', 'res-line');
      line.append(who(res.out, '16px'), el('span', null, tr('res.out')));
      out.append(line);
      if (res.mole != null) {
        out.append(el('p', res.mole ? 'res-mole yes' : 'res-mole', tr(res.mole ? 'res.wasMole' : 'res.notMole')));
        const lf = el('p', 'muted');
        lf.append(K.digits(tr('res.left', { n: res.left })));
        out.append(lf);
      }
    } else out.append(el('p', 'res-line', tr('res.none')));
    foot.append(out);
  } else {
    if (m.stage === 'vote') {
      if (iCan) foot.append(btn('ghost', tr('vote.skip'), () => toOwner({ t: 'VOTE', v: 'skip' })));
      else if (amAlive()) foot.append(el('p', 'muted', tr('vote.done')));
    }
    foot.append(el('p', 'mic-note', tr(m.stage === 'talk' ? 'meet.talkNote' : 'meet.voteNote')));
    if (!amAlive()) foot.append(el('p', 'muted', tr('meet.ghost')));
  }
}
const WHY = { tasks: 'end.tasks', out: 'end.out', kill: 'end.kill', core: 'end.core' };
function endCard(card) {
  card.classList.add('end', S.win);
  card.append(el('h1', null, tr(S.win === 'mole' ? 'end.moleWin' : 'end.crewWin')));
  card.append(el('p', 'lead', tr(WHY[S.why] || 'end.out')));
  const team = myTeam();
  if (team) card.append(el('p', team === S.win ? 'you-won' : 'you-lost', tr(team === S.win ? 'end.youWon' : 'end.youLost')));
  const moles = el('div', 'end-moles');
  moles.append(el('span', 'k', tr(S.moles.length > 1 ? 'end.molesWere' : 'end.moleWas')));
  S.moles.forEach(id => moles.append(who(id, '15px', { color: '#ff6b78' })));
  card.append(moles);
  const crew = el('div', 'end-crew');
  S.pl.filter(id => !S.moles.includes(id)).forEach(id => crew.append(who(id, '13px')));
  card.append(crew);
  const hl = S.hl || {};
  const hlBox = el('div', 'end-hl');
  const line = (ic, key, id, n) => {
    const p = el('p', 'hl');
    p.append(el('span', 'hl-ic', ic), el('span', null, tr(key, { n })), who(id, '13px'));
    hlBox.append(p);
  };
  if (hl.t) line('🔧', 'hl.tasks', hl.t[0], hl.t[1]);
  if (hl.k) line('⚡', 'hl.kills', hl.k[0], hl.k[1]);
  (hl.e || []).forEach(id => line('😢', 'hl.inno', id));
  if (hlBox.childElementCount) card.append(hlBox);
  if (Object.keys(S.stats).length > 0) {
    card.append(el('p', 'board-k', tr('board.title')), scoreboard(true));
  }
  if (freshHats.length && myTeam()) {
    const nh = el('div', 'new-hats');
    nh.append(el('span', null, tr('hat.unlocked')));
    freshHats.forEach(i => nh.append(robotImg(S.col[ss.me.id] ?? 11, 'f', i)));
    card.append(nh);
  }
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) card.append(rate);
  if (amHost()) {
    const row = el('div', 'row');
    row.append(btn('ghost', tr('btn.lobby'), () => toOwner({ t: 'LOBBY' })), btn('go', tr('btn.again'), () => toOwner({ t: 'START' }), ss.allIds().length < MIN_PLAYERS));
    card.append(row);
  } else card.append(el('p', 'muted wait', tr('end.wait')));
}
function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, tr('help.title')));
  const mic = el('p', 'mic-note');
  mic.append(el('b', null, tr('help.micB')), tr('help.mic'));
  card.append(mic);
  const list = el('dl', 'rules');
  for (let i = 1; i <= 7; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
  card.append(list);
  if (amHost() && S.phase !== 'LOBBY') {
    let armed = false;
    const b = btn('warn small', tr('btn.stop'), () => {
      if (!armed) {
        armed = true;
        b.textContent = tr('btn.stopSure');
        return;
      }
      setHelp(false);
      toOwner({ t: 'LOBBY' });
    });
    card.append(b);
  }
  card.append(K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btn('go', tr('help.ok'), () => setHelp(false)));
}

// ---------------------------------------------------------------- splash + flashes
let splashTimer = 0;
function showSplash(kind) {
  if (ss.displayMode === 'MINIMIZED') return;
  const sp = $('#splash');
  sp.replaceChildren();
  sp.className = kind;
  const box = el('div', 'sp-box');
  if (kind === 'role') {
    const role = R.role;
    sp.classList.add(role);
    box.append(robotImg(S.col[ss.me.id] ?? 11, 'f', hatOf(ss.me.id)), el('h1', null, tr(`role.${role}`)), el('p', null, tr(`splash.${role}`)));
    if (role === 'mole' && R.mates.length > 1) {
      const m = el('div', 'sp-mates');
      R.mates.filter(id => id !== ss.me.id).forEach(id => m.append(who(id, '15px', { color: '#ff6b78' })));
      box.append(el('p', 'muted', tr('splash.mates')), m);
    }
  } else {
    box.append(robotImg(S.col[ss.me.id] ?? 11, 'x'), el('h1', null, tr('splash.deadT')), el('p', null, tr('splash.dead')));
  }
  sp.append(box);
  sp.hidden = false;
  clearTimeout(splashTimer);
  splashTimer = setTimeout(() => (sp.hidden = true), kind === 'role' ? 3800 : 3000);
}
$('#splash').addEventListener('pointerdown', () => ($('#splash').hidden = true));
function flashScreen(kind) {
  const f = $('#flash');
  f.className = '';
  void f.offsetWidth;
  f.className = kind;
}

// ---------------------------------------------------------------- timer
let lastSiren = 0;
function updateTimer() {
  const t = $('#timer');
  const now = Date.now();
  let left = 0;
  let total = 1;
  if (S.phase === 'MEET' && D.meet) {
    left = D.meet - now;
    total = (S.meet.stage === 'talk' ? S.settings.talk : S.meet.stage === 'vote' ? S.settings.vote : RESULT_MS / 1000) * 1000;
  } else if (S.phase === 'PLAY' && S.sab && S.sab.k === 'core' && D.sab) {
    left = D.sab - now;
    total = CORE_MS;
  }
  const line = document.querySelector('.meet-time');
  if (line && S.meet) {
    const n = Math.ceil(Math.max(0, D.meet - now) / 1000);
    line.replaceChildren(K.digits(S.meet.stage === 'talk' ? tr('meet.talk', { n }) : S.meet.stage === 'vote' ? tr('meet.vote', { n }) : tr('meet.next', { n })));
  }
  if (left <= 0 && !(S.phase === 'MEET' && D.meet)) {
    t.hidden = true;
  } else {
    t.hidden = false;
    const s = Math.ceil(Math.max(0, left) / 1000);
    t.querySelector('span').textContent = String(s);
    t.querySelector('b').style.width = `${Math.min(100, (Math.max(0, left) / total) * 100)}%`;
    t.classList.toggle('low', s <= 10);
    if (S.phase === 'PLAY' && s !== lastSiren) {
      lastSiren = s;
      sound.tone([s % 2 ? 740 : 560], 0.12, 'square', 0.035);
    }
  }
}

// ---------------------------------------------------------------- static text + wiring
function staticText() {
  document.documentElement.lang = I.lang;
  $('#lang-btn').textContent = `🌐 ${tr('lang.btn')}`;
  $('#lang-btn').title = tr('lang.title');
  $('#help-btn').title = tr('help.btn');
  $('#help-btn').setAttribute('aria-label', tr('help.btn'));
  if (audioCtl) audioCtl.refresh();
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
}
const audioCtl = window.F4TAudio ? window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang }) : null;
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  I.set(I.lang === 'vi' ? 'en' : 'vi');
  staticText();
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  render();
});
$('#help-btn').addEventListener('click', () => setHelp(!helpOpen));
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  sound.click();
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});
const press = (id, fn) =>
  $(id).addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    fn();
  });
press('#b-use', doUse);
press('#b-kill', doKill);
press('#b-report', doReport);
press('#b-sab', sabCard);
press('#b-map', toggleMap);

// ---------------------------------------------------------------- first-game tips
const tipT = { start: 0, task: 0, dead: 0, moved: false };
function coachTip() {
  if (tipsOff || rec.g >= 3 || !ss.started || ss.displayMode === 'MINIMIZED' || isSpectator()) return '';
  const now = Date.now();
  if (S.phase === 'LOBBY') return tipT.moved ? '' : 'tip.walk';
  if (S.phase !== 'PLAY' || !R || R.gid !== S.gid) return '';
  if (isGhost()) return now - tipT.dead < 12000 ? (R.role === 'mole' ? 'tip.ghostMole' : 'tip.ghost') : '';
  if (R.role === 'mole') return now - tipT.start < 16000 ? 'tip.mole' : '';
  if (!R.done.size) return now - tipT.start > 4000 ? 'tip.task' : '';
  return now - tipT.task < 9000 ? 'tip.report' : '';
}
let coachKey = '';
function renderCoach() {
  const key = coachTip();
  const k = `${key}|${I.lang}`;
  if (k === coachKey) return;
  coachKey = k;
  const box = $('#coach');
  box.hidden = !key;
  box.replaceChildren();
  if (!key) return;
  const x = el('button', 'coach-x', '✕');
  x.type = 'button';
  x.title = tr('tip.off');
  x.setAttribute('aria-label', tr('tip.off'));
  x.onclick = () => {
    tipsOff = true;
    store.set(TIPS_KEY, 1);
    renderCoach();
  };
  box.append(el('span', 'coach-ic', '💡'), el('span', 'coach-t', tr(key)), x);
}

// ---------------------------------------------------------------- music (CC0, see assets/music/CREDITS.md)
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { lobby: 0.2, base: 0.17, meeting: 0.08, alarm: 0.2, 'win-crew': 0.3, 'win-mole': 0.3 }, once: ['win-crew', 'win-mole'] }) : null;
function musicFor() {
  if (!ss.started) return '';
  if (S.phase === 'LOBBY') return 'lobby';
  if (S.phase === 'MEET') return 'meeting';
  if (S.phase === 'END') return S.win === 'mole' ? 'win-mole' : 'win-crew';
  return S.sab && S.sab.k === 'core' ? 'meeting' : 'base';
}
let hatSentTo = '';
setInterval(() => {
  updateAnchor();
  renderCoach();
  if (music) music.play(musicFor());
  if (hostId && hatSentTo !== hostId && (S.hat[ss.me.id] || 0) !== myHat) {
    hatSentTo = hostId;
    toOwner({ t: 'HAT', h: myHat });
  }
  ownerTick();
  updateTimer();
  renderHud();
  // drop people who left
  const here = ss.allIds();
  Object.keys(P).forEach(id => !here.includes(id) && delete P[id]);
  tags.forEach((t, id) => {
    if (!here.includes(id)) {
      t.f.remove();
      tags.delete(id);
    }
  });
  if (taskOpen && taskOpen.type === 'fix' && (!S.sab || S.sab.k !== taskOpen.k)) closeTask();
}, 150);

window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (!ss.started) return render();
  if (amHost()) onLeave();
  else if (hostId && !ss.allIds().includes(hostId)) {
    // the host left: the next player in line carries the game on
    const next = nextHost();
    if (next === ss.me.id) takeover();
    else {
      hostId = next;
      render();
    }
  } else render();
});
window.addEventListener('free4talk:display-mode', e => {
  ss.displayMode = e.detail.data;
  sound.mute(ss.displayMode === 'MINIMIZED');
  if (music) music.mute(ss.displayMode === 'MINIMIZED');
  if (ss.displayMode === 'MINIMIZED') {
    closeTask();
    closeMap();
  }
  render();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (data.t === 'P') return onPos(from, data);
  if (data.t === 'WHO') return onWho(from);
  if (amHost()) onOwner(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  hello();
  render();
});

// local dev only: a handle for automated tests
if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__mb = { get S() { return S; }, get R() { return R; }, get host() { return hostId; }, me, P, ss, D, O, useTarget, killTarget, reportTarget };

staticText();
render();
requestAnimationFrame(frame);
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '10px' } });
f4t.sendReady();

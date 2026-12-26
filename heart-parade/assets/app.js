// Heart Parade — a Free4Talk External App. Walk the hallways of a three-floor school, hold
// the heart beam on a boy until his hearts fill and he joins the line behind you. Fancier
// boys take longer and score more. Beam a rival to take the last boy in her line; two beams
// on each other (or on one boy) start a tapping duel. Hot girls turn up for the hot boys.
//
// Network (see docs/realtime-games.md): the OWNER's browser runs rules.js. Every player owns
// their position (UDP 'P'), and tells the owner when they hold the beam (BEAM) and how many
// times they tapped in a duel (TAP). The owner sends free boys, bots, beams and duels ten
// times a second (UDP 'TK') and the lines, items and scores in STATE (TCP) when they change.
// Lines are drawn by each browser from its own record of where each leader walked.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const R = window.HP_RULES;
const A = window.PARADE;
const SCH = window.SCHOOL;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'heart-parade';
const GAME_NAME = 'Heart Parade';
const I = K.i18n(window.HP_I18N, 'heart-parade-lang');
const tr = (k, p) => I.tr(k, p);

const MIN_GIRLS = 1; // people + bots: one girl alone plays solo
const MAX_PLAYERS = 8;
const GO_MS = 3000;
const TK_MS = 100;
const FULL_MS = 3000;
const LOBBY_BOYS = 6;
const VIEW_W = 14; // at least this many units of hallway across the screen
const SPACING = 1.05; // between boys in a line
const HOT_COL = '#ff4f8b';
const OPTS = { time: [90, 120, 180], bots: [0, 1, 2, 3] };
const isBot = id => /^bot\d$/.test(id);
const isHot = id => /^hot\d+$/.test(id);
const isNpc = id => isBot(id) || isHot(id);

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | END
  gid: 0,
  rs: 0, // bumps when everyone goes back to a spawn
  settings: { time: 120, bots: 0 },
  pl: [], // girls in this match: people, then bots (their order gives their colour)
  sat: [], // who sat out the last match (they go first next time)
  sp: {}, // id -> [floor, x] spawn
  look: {}, // id -> hat
  bm: [], // boys: [tier, look]
  lines: {}, // id -> [boy…], first in line first
  hot: [], // hot girls in the school now
  items: [], // [floor, x, id]
  st: {}, // id -> [charmed, stolen, duels won, best score, hot boys]
  res: null, // { rank: [id…], sc: { id: n }, n: { id: n }, aw: { c, s, d } }
};

// ---------------------------------------------------------------- owner (game server)
const O = {
  sim: null,
  goAt: 0,
  endAt: 0,
  lastStep: 0,
  lastTK: 0,
  lastFull: 0,
  dirty: 0,
  hold: {},
  taps: {},
};
const rem = t => (t ? Math.max(0, t - Date.now()) : 0);
function snapshot() {
  const sim = O.sim;
  if (sim) {
    S.lines = {};
    Object.entries(sim.lines).forEach(([id, l]) => (S.lines[id] = l.slice()));
    S.hot = sim.order.filter(isHot);
    S.items = sim.items.map(it => [it.fl, it.x, it.id]);
    S.st = {};
    Object.entries(sim.stats).forEach(([id, v]) => !isHot(id) && (S.st[id] = v.slice()));
    S.bm = sim.boys.map(b => [b.tier, b.look]);
  }
  return { go: rem(O.goAt), end: rem(O.endAt) };
}
function push() {
  O.dirty = 0;
  O.lastFull = Date.now();
  const tm = snapshot();
  ss.broadcast({ t: 'STATE', s: S, tm });
  applyState(S, tm);
}
function syncTo(id) {
  const tm = snapshot();
  ss.send(id, { t: 'STATE', s: S, tm });
}
const SETTINGS_KEY = 'heart-parade-settings';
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
const lobbySlot = id => Math.max(0, ss.allIds().slice().sort().indexOf(id));
const lobbySpot = id => [0, 16 + (lobbySlot(id) % 8) * 3.2];

// the lobby has its own small school with a few boys to practise on
function lobbySim() {
  O.sim = R.create({ lobby: true, seed: 1, girls: ss.allIds().map(id => ({ id, fl: 0, x: lobbySpot(id)[1] })), boys: LOBBY_BOYS });
}
function syncLobbyGirls() {
  if (!O.sim || S.phase !== 'LOBBY') return;
  const here = ss.allIds();
  O.sim.order.filter(id => !here.includes(id)).forEach(id => R.removeGirl(O.sim, id));
  here.forEach(id => !O.sim.girls[id] && R.addGirl(O.sim, id, 0, lobbySpot(id)[1]));
}
function startMatch() {
  const here = ss.allIds();
  let humans = here.slice();
  if (humans.length > MAX_PLAYERS) {
    const sat = new Set(S.sat);
    humans = [...K.shuffle(humans.filter(i => sat.has(i))), ...K.shuffle(humans.filter(i => !sat.has(i)))].slice(0, MAX_PLAYERS);
  }
  const bots = Array.from({ length: Math.min(S.settings.bots, MAX_PLAYERS - humans.length) }, (_, i) => `bot${i + 1}`);
  const pl = [...K.shuffle(humans), ...bots];
  if (pl.length < MIN_GIRLS) return;
  // spread everyone over the three floors
  const sp = {};
  pl.forEach((id, n) => {
    const fl = n % R.FLOORS;
    const k = Math.floor(n / R.FLOORS);
    sp[id] = [fl, 8 + k * 13 + (fl % 2) * 5];
  });
  const seed = ((Math.random() * 2 ** 31) | 0) + 1;
  O.sim = R.create({ seed, girls: pl.map(id => ({ id, fl: sp[id][0], x: sp[id][1], kind: isBot(id) ? 'bot' : 'p' })), boys: 12 + 3 * pl.length });
  O.hold = {};
  O.taps = {};
  const now = Date.now();
  O.goAt = now + GO_MS;
  O.endAt = O.goAt + S.settings.time * 1000;
  O.lastStep = now;
  S = {
    ...S,
    phase: 'PLAY',
    gid: ((Math.random() * 2 ** 31) | 0) + 1,
    rs: S.rs + 1,
    pl,
    sat: here.filter(i => !humans.includes(i)),
    sp,
    res: null,
  };
  push();
}
function toLobby() {
  O.goAt = 0;
  O.endAt = 0;
  O.hold = {};
  O.taps = {};
  S = { ...S, phase: 'LOBBY', rs: S.rs + 1, pl: [], sp: {}, res: null };
  lobbySim();
  push();
}
function finish() {
  const sim = O.sim;
  const rank = R.ranking(sim, S.pl.filter(id => sim.girls[id]));
  const sc = {};
  const n = {};
  S.pl.forEach(id => {
    sc[id] = sim.girls[id] ? R.score(sim, id) : 0;
    n[id] = (sim.lines[id] || []).length;
  });
  const award = k => {
    let best = '';
    let v = 0;
    S.pl.forEach(id => {
      const x = (sim.stats[id] || [])[k] || 0;
      if (x > v) {
        v = x;
        best = id;
      }
    });
    return best ? [best, v] : null;
  };
  const solo = S.pl.length === 1;
  S = { ...S, phase: 'END', res: { rank, sc, n, aw: solo ? {} : { c: award(0), s: award(1), d: award(2) } } };
  push();
}

// what each girl is doing, ten times a second (UDP): free boys, bots and hot girls, beams,
// energy, dizzy spells and duels. Positions in tenths of a unit.
const bits = e => (e.f === 'l' ? 1 : 0) | (e.m ? 2 : 0) | (e.tr ? 4 : 0);
function tick() {
  const sim = O.sim;
  if (!sim) return null;
  const b = [];
  sim.boys.forEach(boy => (boy.o ? b.push(-1, 0, 0, 0) : b.push(boy.fl, Math.round(boy.x * 10), Math.round(boy.y * 10), bits(boy))));
  const n = {};
  const bm = [];
  const en = {};
  const dz = {};
  sim.order.forEach(id => {
    const g = sim.girls[id];
    if (g.kind !== 'p') n[id] = [g.fl, Math.round(g.x * 10), Math.round(g.y * 10), bits(g)];
    if (g.tg) bm.push(id, g.tg, Math.round(g.p * 100));
    else if (g.pk && g.p > 0) bm.push(id, `~${g.pk}`, Math.round(g.p * 100));
    if (g.kind !== 'hot') en[id] = Math.round(g.en);
    if (g.dz > sim.now) dz[id] = Math.round(g.dz - sim.now);
  });
  const du = sim.duels.map(d => [d.a, d.b, d.boy == null ? -1 : d.boy, d.ta, d.tb, Math.round(d.until - sim.now)]);
  return { t: 'TK', rs: S.rs, gid: S.gid, b, n, bm, en, dz, du };
}
function sendTick(now) {
  O.lastTK = now;
  const m = tick();
  if (!m) return;
  const others = ss.allIds().filter(id => id !== ss.me.id);
  if (others.length) f4t.sendUdpMessage(others, m);
  onTK(m);
}
function posOf(id) {
  if (id === ss.me.id) return { fl: me.fl, x: me.x, y: me.y, f: me.f, tr: me.tr ? 1 : 0 };
  const p = P[id];
  return p ? { fl: p.fl, x: p.tx, y: p.ty, f: p.f, tr: p.tr } : null;
}
function ownerStep(now) {
  const sim = O.sim;
  const dt = Math.min(0.1, (now - (O.lastStep || now)) / 1000);
  O.lastStep = now;
  if (!sim || (S.phase === 'PLAY' && now < O.goAt) || S.phase === 'END') return;
  const pos = {};
  sim.order.forEach(id => {
    if (sim.girls[id].kind !== 'p') return;
    const p = posOf(id);
    if (p) pos[id] = p;
  });
  const ev = R.step(sim, dt, { pos, hold: O.hold, taps: O.taps });
  O.taps = {};
  if (!ev.length) return;
  const loud = ev.filter(e => e.k !== 'item' && e.k !== 'boy');
  if (loud.length) {
    const msg = { t: 'EV', gid: S.gid, e: loud };
    ss.broadcast(msg);
    onEV(msg);
  }
  O.dirty = O.dirty || now;
}
function ownerTick() {
  if (!ss.isOwner() || !ss.started) return;
  const now = Date.now();
  if (S.phase === 'PLAY' && now >= O.endAt) {
    finish();
    return;
  }
  ownerStep(now);
  if (now - O.lastTK >= TK_MS && S.phase !== 'END') sendTick(now);
  if (O.dirty && now - O.lastFull >= 120) push();
  else if (S.phase !== 'END' && now - O.lastFull >= FULL_MS) push();
}
function onLeave() {
  const here = ss.allIds();
  if (S.phase === 'LOBBY') syncLobbyGirls();
  else if (S.phase === 'PLAY' && O.sim) {
    S.pl.forEach(id => {
      if (isNpc(id) || here.includes(id) || !O.sim.girls[id]) return;
      R.removeGirl(O.sim, id);
      delete O.hold[id];
    });
  }
  push();
}

function onOwner(from, d) {
  switch (d.t) {
    case 'HELLO':
      if (S.phase === 'LOBBY') {
        syncLobbyGirls();
        push();
      } else syncTo(from);
      break;
    case 'LOOK': {
      const l = d.l;
      if (!window.F4TProgress || !F4TProgress.valid(l) || (l && !F4TProgress.HATS[l])) return;
      if ((S.look || {})[from] === l) return;
      S.look = { ...(S.look || {}), [from]: l };
      push();
      break;
    }
    case 'BEAM':
      if (!O.sim || !O.sim.girls[from]) return;
      O.hold[from] = !!d.on;
      break;
    case 'TAP': {
      const n = Math.max(0, Math.min(10, d.n | 0));
      if (n && O.sim && O.sim.girls[from] && O.sim.girls[from].duel) O.taps[from] = (O.taps[from] || 0) + n;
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
      if (from === ss.me.id && (S.phase === 'LOBBY' || S.phase === 'END')) startMatch();
      break;
    case 'LOBBY':
      if (from === ss.me.id && S.phase !== 'LOBBY') toLobby();
      break;
    default:
  }
}
function toOwner(data) {
  if (ss.isOwner()) onOwner(ss.me.id, data);
  else ss.send(ss.ownerId(), data);
}

// ---------------------------------------------------------------- client state
const me = { fl: 0, x: 8, y: 0, f: 'r', m: false, tr: null, anim: 0 };
const P = {}; // people: id -> { fl, x, y, tx, ty, f, m, tr, rs, anim, last }
const N = {}; // bots and hot girls from TK: same shape
const B = []; // boys as drawn: { fl, x, y, tx, ty, f, m, anim, free }
const trails = {}; // leader id -> [{ fl, x, y }], newest last
const D = { go: 0, end: 0 };
let TK = { bm: [], en: {}, dz: {}, du: [], at: 0 };
let viewFl = 0; // the floor on screen (spectators pick it)
let camX = 0;

const inGame = () => S.phase !== 'LOBBY' && S.pl.includes(ss.me.id);
const isSpectator = () => S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id);
const girlsNow = () => (S.phase === 'LOBBY' ? ss.allIds() : [...S.pl, ...(S.hot || [])]);
function colourOf(id) {
  if (isHot(id)) return HOT_COL;
  const list = S.phase === 'LOBBY' ? ss.allIds().slice().sort() : S.pl;
  const n = Math.max(0, list.indexOf(id));
  return A.COLS[n % A.COLS.length];
}
const hairOf = id => {
  if (isHot(id)) return '#ffcd75';
  if (isBot(id)) return A.HAIR[(Number(id.slice(3)) + 2) % A.HAIR.length];
  let h = 0;
  for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) | 0;
  return A.HAIR[Math.abs(h) % 4];
};
function myDuel() {
  return (TK.du || []).find(d => d[0] === ss.me.id || d[1] === ss.me.id) || null;
}
const dizzyLeft = id => Math.max(0, ((TK.dz || {})[id] || 0) - (Date.now() - TK.at));

function toSpawn() {
  const t = S.phase === 'LOBBY' ? lobbySpot(ss.me.id) : S.sp[ss.me.id];
  if (!t) return;
  me.fl = t[0];
  me.x = t[1];
  me.y = 0;
  me.tr = null;
  me.f = 'r';
  viewFl = me.fl;
  camX = -1;
  lastSent = 0;
  Object.keys(trails).forEach(k => delete trails[k]);
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'heart-parade-me',
  lookKey: 'heart-parade-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, boys: 0, steals: 0, duels: 0, hot: 0, best: 0, aw: 0, last: '' },
  badges: [
    { id: 'g1', icon: '💌', need: ['g', 1], name: ['First crush', 'Rung động đầu tiên'], how: ['Play a match', 'Chơi 1 trận'] },
    { id: 'w1', icon: '🥇', need: ['w', 1], name: ['Most popular', 'Nổi nhất trường'], how: ['Win a match', 'Thắng 1 trận'] },
    { id: 'aw1', icon: '🏅', need: ['aw', 1], name: ['Award winner', 'Có giải'], how: ['Win one of the awards at the end', 'Nhận 1 giải cá nhân cuối trận'] },
    { id: 'hot5', icon: '😎', need: ['hot', 5], name: ['Star catcher', 'Săn hot boy'], how: ['Charm 5 hot boys', 'Thu phục tổng 5 hot boy'] },
    { id: 'steal50', icon: '💘', need: ['steals', 50], name: ['Heart thief', 'Kẻ trộm tim'], how: ['Take 50 boys from rivals', 'Cướp tổng 50 bạn nam của đối thủ'] },
    { id: 'duel10', icon: '⚔️', need: ['duels', 10], name: ['Quick fingers', 'Ngón tay thần tốc'], how: ['Win 10 tapping duels', 'Thắng 10 lần đấu bấm'] },
    { id: 'best15', icon: '🎉', need: ['best', 15], name: ['Parade', 'Đoàn diễu hành'], how: ['Reach 15 points in one match', 'Đạt 15 điểm trong một trận'] },
    { id: 'boys100', icon: '💖', need: ['boys', 100], name: ['Heartbreaker', 'Sát thủ tình trường'], how: ['Charm 100 boys', 'Thu phục tổng 100 bạn nam'] },
    { id: 'w10', icon: '👑', need: ['w', 10], name: ['Prom royalty', 'Nữ hoàng dạ hội'], how: ['Win 10 matches', 'Thắng 10 trận'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'g1' },
    { id: 'party', badge: 'w1' },
    { id: 'beanie', badge: 'aw1' },
    { id: 'cap', badge: 'hot5' },
    { id: 'horns', badge: 'steal50' },
    { id: 'propeller', badge: 'duel10' },
    { id: 'halo', badge: 'best15' },
    { id: 'top', badge: 'boys100' },
    { id: 'crown', badge: 'w10' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.over = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} trận · ${r.w} thắng · ${r.boys} bạn nam đã thu phục` : `${r.g} played · ${r.w} won · ${r.boys} boys charmed`) : ''),
});
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !ss.ownerId() || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}
// solo: my best score for each match length, on this device
const SOLO_KEY = 'heart-parade-solo';
let soloRec = null; // { best, was } for the end card
const isSolo = () => (S.pl || []).length === 1;
function soloBest() {
  try {
    const o = JSON.parse(localStorage.getItem(SOLO_KEY) || '{}');
    return o && typeof o === 'object' ? o : {};
  } catch (err) {
    return {};
  }
}
function saveSolo() {
  const sc = ((S.res || {}).sc || {})[ss.me.id] || 0;
  const all = soloBest();
  const was = all[S.settings.time] | 0;
  soloRec = { best: Math.max(was, sc), was, sc };
  if (sc > was) {
    all[S.settings.time] = sc;
    try {
      localStorage.setItem(SOLO_KEY, JSON.stringify(all));
    } catch (err) {
      /* storage blocked */
    }
  }
}
function countMatch() {
  if (!S.pl.includes(ss.me.id) || PROG.rec.last === String(S.gid)) return;
  if (isSolo()) saveSolo();
  const st = (S.st && S.st[ss.me.id]) || [0, 0, 0, 0, 0];
  const r = S.res || { rank: [], aw: {} };
  const aw = Object.values(r.aw || {}).filter(a => a && a[0] === ss.me.id).length;
  PROG.set(
    {
      last: String(S.gid),
      g: PROG.rec.g + 1,
      w: PROG.rec.w + (!isSolo() && r.rank[0] === ss.me.id && (r.sc[ss.me.id] || 0) > 0 ? 1 : 0),
      boys: PROG.rec.boys + (st[0] || 0),
      steals: PROG.rec.steals + (st[1] || 0),
      duels: PROG.rec.duels + (st[2] || 0),
      hot: PROG.rec.hot + (st[4] || 0),
      best: Math.max(PROG.rec.best, st[3] || 0),
      aw: PROG.rec.aw + aw,
    },
    true
  );
}

let prev = { phase: '', rs: -1, gid: 0, mine: -1, hot: [] };
function applyState(s, tm = {}) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  const now = Date.now();
  D.go = tm.go ? now + tm.go : 0;
  D.end = tm.end ? now + tm.end : 0;
  if (S.rs !== prev.rs) toSpawn();
  // boys: one entry per boy in this school
  const nb = (S.bm || []).length;
  if (S.gid !== prev.gid || S.rs !== prev.rs || nb < B.length) B.length = 0;
  while (B.length < nb) B.push({ fl: 0, x: -10, y: 0, tx: -10, ty: 0, f: 'r', m: false, anim: 0, free: true, seen: false });
  if (S.phase === 'PLAY' && prev.phase !== 'PLAY') {
    sound.start();
    PROG.clearFresh();
  }
  if (S.phase === 'END' && prev.phase === 'PLAY') {
    countMatch();
    endFx();
  }
  const mine = (S.lines[ss.me.id] || []).length;
  prev = { phase: S.phase, rs: S.rs, gid: S.gid, mine, hot: (S.hot || []).slice() };
  syncLook();
  render();
}
let endShownAt = 0;
function endFx() {
  endShownAt = Date.now();
  const r = S.res;
  if (!r) return;
  setTimeout(() => {
    if (S.phase !== 'END') return;
    if (inGame() && r.rank[0] === ss.me.id) {
      sound.win();
      K.confetti(80);
    } else sound.tone([392, 330, 262], 0.16, 'triangle', 0.05);
  }, 600);
}
// events from the owner: sounds and toasts for the people they are about
function onEV(d) {
  if (d.gid !== S.gid) return;
  const myId = ss.me.id;
  (d.e || []).forEach(e => {
    if (e.k === 'charm') burst(e.b, e.g);
    if (e.k === 'charm' && e.g === myId) {
      sound.good();
      pop(e.b, tr('toast.charm', { n: tierPts(e.b) }));
    } else if (e.k === 'steal') {
      if (e.g === myId) {
        sound.good();
        K.toast(tr('toast.stole'), 'info');
      } else if (e.v === myId) {
        sound.bad();
        K.toast(tr('toast.lost'));
      }
    } else if (e.k === 'duel' && (e.a === myId || e.b === myId)) {
      sound.tone([523, 659, 784], 0.07, 'square', 0.05);
      tapsSent = 0;
      tapsQ = 0;
    } else if (e.k === 'duelEnd' && (e.a === myId || e.b === myId)) {
      const won = e.w === myId;
      if (won) sound.win();
      else if (e.w) sound.bad();
      K.toast(won ? tr(e.boy >= 0 ? 'toast.duelWonBoy' : 'toast.duelWon', { n: e.n }) : e.w ? tr('toast.duelLost') : tr('toast.duelDraw'), won ? 'info' : 'bad');
    } else if (e.k === 'hot') {
      if (e.fl === curFloor() && inGame()) {
        sound.tone([880, 1175, 1568], 0.06, 'triangle', 0.05);
        K.toast(tr('toast.hot'), 'info');
      }
    } else if (e.k === 'pick' && e.g === myId) {
      sound.good();
      K.toast(tr('toast.choco'), 'info');
    } else if (e.k === 'dizzy' && e.g === myId) {
      sound.tone([300, 220, 160], 0.09, 'square', 0.05);
      K.toast(tr('toast.dizzy'));
    }
  });
}
const tierPts = b => R.TIERS[((S.bm || [])[b] || [0])[0]].pts;
// a floating "+n" over a boy
const pops = [];
function pop(b, text) {
  pops.push({ b, text, at: Date.now() });
}
function onTK(d) {
  if (d.gid !== S.gid || (d.rs | 0) !== S.rs) return;
  const now = Date.now();
  TK = { bm: d.bm || [], en: d.en || {}, dz: d.dz || {}, du: (d.du || []).map(x => [...x.slice(0, 5), now + x[5]]), at: now };
  const b = d.b || [];
  for (let i = 0; i < B.length && i * 4 + 3 < b.length; i++) {
    const fl = b[i * 4];
    const o = B[i];
    if (fl < 0) {
      o.free = false;
      continue;
    }
    const x = b[i * 4 + 1] / 10;
    const y = b[i * 4 + 2] / 10;
    if (!o.free || !o.seen || o.fl !== fl || Math.abs(o.x - x) > 3) {
      o.x = x;
      o.y = y;
    }
    o.free = true;
    o.seen = true;
    o.fl = fl;
    o.tx = x;
    o.ty = y;
    o.f = b[i * 4 + 3] & 1 ? 'l' : 'r';
    o.m = !!(b[i * 4 + 3] & 2);
  }
  Object.keys(N).forEach(id => !(d.n || {})[id] && delete N[id]);
  Object.entries(d.n || {}).forEach(([id, v]) => {
    const x = v[1] / 10;
    const y = v[2] / 10;
    let p = N[id];
    if (!p || p.fl !== v[0] || Math.abs(p.x - x) > 3) p = N[id] = { fl: v[0], x, y, tx: x, ty: y, f: 'r', m: false, anim: 0 };
    p.fl = v[0];
    p.tx = x;
    p.ty = y;
    p.f = v[3] & 1 ? 'l' : 'r';
    p.m = !!(v[3] & 2);
    p.tr = !!(v[3] & 4);
  });
}

function onClient(from, d) {
  if (from !== ss.ownerId() && from !== ss.me.id) return;
  if (d.t === 'STATE') applyState(d.s, d.tm);
  else if (from === ss.me.id) return;
  else if (d.t === 'TK') onTK(d);
  else if (d.t === 'EV') onEV(d);
}
function onPos(from, d) {
  if (from === ss.me.id) return;
  if ((d.rs | 0) < S.rs) return; // sent before the last teleport
  const x = +d.x;
  const y = +d.y || 0;
  const fl = d.fl | 0;
  if (!Number.isFinite(x) || fl < 0 || fl >= R.FLOORS) return;
  let p = P[from];
  if (!p || p.fl !== fl || (d.rs | 0) > (p.rs | 0)) p = P[from] = { fl, x, y, tx: x, ty: y, f: 'r', m: false, anim: p ? p.anim : 0, last: 0 };
  p.rs = d.rs | 0;
  p.fl = fl;
  p.tx = x;
  p.ty = y;
  p.f = d.f === 'l' ? 'l' : 'r';
  p.m = !!d.m;
  p.tr = d.tr ? 1 : 0;
  p.last = Date.now();
}

// ---------------------------------------------------------------- input
const keys = { l: false, r: false };
let holdKey = false; // Space or J
let holdBtn = false; // the heart button
let joy = null;
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = KEYMAP[e.code];
  if (k) {
    e.preventDefault();
    keys[k] = true;
    return;
  }
  if (e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    if (!e.repeat) useStairs(1);
    return;
  }
  if (e.code === 'ArrowDown' || e.code === 'KeyS') {
    e.preventDefault();
    if (!e.repeat) useStairs(-1);
    return;
  }
  if (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'Enter') {
    if (e.code !== 'Enter' || myDuel()) e.preventDefault();
    if (e.repeat) return;
    if (myDuel()) tap();
    else if (e.code !== 'Enter') holdKey = true;
    return;
  }
  if (e.code === 'Tab' && canWatch()) {
    e.preventDefault();
    if (!e.repeat) cycleWatch(e.shiftKey ? -1 : 1);
    return;
  }
  if (e.key === 'Escape' && helpOpen) setHelp(false);
});
window.addEventListener('keyup', e => {
  const k = KEYMAP[e.code];
  if (k) keys[k] = false;
  if (e.code === 'Space' || e.code === 'KeyJ') holdKey = false;
});
window.addEventListener('blur', () => {
  keys.l = keys.r = false;
  holdKey = holdBtn = false;
  endJoy();
});

const view = $('#view');
const joyEl = $('#joy');
view.addEventListener('pointerdown', e => {
  if (isSpectator() && pickFloor(e)) return;
  if (joy || !canMove()) return;
  view.focus();
  joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, stair: false };
  try {
    view.setPointerCapture(e.pointerId);
  } catch (err) {
    /* fine */
  }
  const r = $('#arena').getBoundingClientRect();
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
  // a firm push up or down at the end of the hallway takes the stairs
  if (!joy.stair && Math.abs(v.y) > 0.85 && Math.abs(v.x) < 0.5) {
    joy.stair = true;
    useStairs(v.y < 0 ? 1 : -1);
  } else if (Math.abs(v.y) < 0.4) joy.stair = false;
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
  if (d < 8) return { x: 0, y: 0 };
  const k = Math.min(1, d / 40) / d;
  return { x: dx * k, y: dy * k };
}
function curDir() {
  if (keys.l !== keys.r) return keys.l ? -1 : 1;
  const v = joyVec();
  if (Math.abs(v.x) > 0.25) return Math.sign(v.x);
  return 0;
}
function canMove() {
  if (!ss.started || isSpectator()) return false;
  if (S.phase === 'LOBBY') return true;
  if (S.phase !== 'PLAY' || !inGame() || !(S.lines && S.lines[ss.me.id])) return false;
  const now = Date.now();
  return now >= D.go && now < D.end;
}
const frozen = () => !!myDuel();
function useStairs(dir) {
  if (!canMove() || me.tr || frozen() || !R.atEnd(me.x) || !R.canGo(me.fl, dir)) return;
  me.tr = { dir, end: R.endOf(me.x), u: 0 };
  sound.tone(dir > 0 ? [523, 659] : [659, 523], 0.07, 'triangle', 0.04);
  renderStairs();
}
function tap() {
  if (!myDuel()) return;
  tapsQ++;
  tapFx = Date.now();
  sound.tick();
}

// the heart button: hold to beam, tap in a duel
const heartBtn = $('#heart');
heartBtn.addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  try {
    heartBtn.setPointerCapture(e.pointerId);
  } catch (err) {
    /* fine */
  }
  if (myDuel()) tap();
  else holdBtn = true;
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => heartBtn.addEventListener(t, () => (holdBtn = false)));
heartBtn.addEventListener('contextmenu', e => e.preventDefault());
$('#up-btn').addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  useStairs(1);
});
$('#down-btn').addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  useStairs(-1);
});

// ---------------------------------------------------------------- per-frame logic
let lastT = 0;
let lastSent = 0;
let sentKey = '';
let beamSent = false;
let beamAt = 0;
let tapsQ = 0;
let tapsSent = 0;
let lastTapSend = 0;
let tapFx = 0;
let beamTone = 0;
function frame(t) {
  perfFrame(t);
  const dt = Math.min(0.05, (t - (lastT || t)) / 1000);
  lastT = t;
  step(dt);
  draw(t);
  requestAnimationFrame(frame);
}
function curFloor() {
  return me.tr ? R.stairPos(me.fl, me.tr.dir, me.tr.end, me.tr.u).fl : me.fl;
}
function myPos() {
  if (!me.tr) return { fl: me.fl, x: me.x, y: me.y };
  return R.stairPos(me.fl, me.tr.dir, me.tr.end, me.tr.u);
}
function step(dt) {
  const now = Date.now();
  // me
  if (me.tr) {
    const t = me.tr;
    t.u = Math.min(1, t.u + (dt * 1000) / R.TRANSIT_MS);
    const p = R.stairPos(me.fl, t.dir, t.end, t.u);
    me.x = p.x;
    me.y = p.y;
    me.m = true;
    me.anim += dt;
    me.f = (t.u < 0.5) === (t.dir > 0) ? (t.end === 'R' ? 'r' : 'l') : t.end === 'R' ? 'l' : 'r';
    if (t.u >= 1) {
      me.fl = p.fl;
      me.y = 0;
      me.tr = null;
      renderStairs();
    }
  } else {
    const dir = canMove() && !frozen() ? curDir() : 0;
    if (dir) {
      me.x = Math.max(R.XMIN, Math.min(R.XMAX, me.x + dir * R.SPEED * dt));
      me.f = dir < 0 ? 'l' : 'r';
      me.m = true;
      me.anim += dt;
    } else me.m = false;
    if (Math.abs(me.y) > 0) me.y = 0;
  }
  if (!isSpectator()) viewFl = curFloor();
  // the beam: tell the owner when it starts and stops (and now and then while held)
  const want = (holdKey || holdBtn) && canMove() && !me.tr && !frozen() && ss.started;
  if (want !== beamSent || (want && now - beamAt > 1000)) {
    beamSent = want;
    beamAt = now;
    toOwner({ t: 'BEAM', on: want ? 1 : 0 });
  }
  if (want && now - beamTone > 260 && myBeam()) {
    beamTone = now;
    const p = myBeam()[2] / 100;
    sound.tone([500 + p * 500], 0.04, 'triangle', 0.025);
  }
  // duel taps go to the owner in small batches
  if (tapsQ > tapsSent && now - lastTapSend >= 100) {
    lastTapSend = now;
    toOwner({ t: 'TAP', n: Math.min(10, tapsQ - tapsSent) });
    tapsSent += Math.min(10, tapsQ - tapsSent);
  }
  // others glide toward their last reported spot
  const k = 1 - Math.exp(-dt * 14);
  const glide = p => {
    if (Math.abs(p.tx - p.x) > 3) p.x = p.tx;
    else p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    if (p.m) p.anim += dt;
  };
  Object.values(P).forEach(glide);
  Object.values(N).forEach(glide);
  B.forEach(b => b.free && glide(b));
  updateTrails();
  placeFollowers(dt);
  netSend();
}
function myBeam() {
  const bm = TK.bm || [];
  for (let i = 0; i + 2 < bm.length; i += 3) if (bm[i] === ss.me.id && bm[i + 1][0] !== '~') return [bm[i], bm[i + 1], bm[i + 2]];
  return null;
}
function netSend() {
  if (!ss.started || isSpectator() || !ss.me.id) return;
  const now = Date.now();
  const key = [me.fl, me.x.toFixed(2), me.y.toFixed(2), me.f, me.tr ? 1 : 0].join('|');
  if (now - lastSent < (key !== sentKey ? 70 : 1000)) return;
  lastSent = now;
  sentKey = key;
  const others = ss.allIds().filter(id => id !== ss.me.id);
  if (!others.length) return;
  const p = myPos();
  f4t.sendUdpMessage(others, { t: 'P', fl: p.fl, x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, f: me.f, m: me.m ? 1 : 0, tr: me.tr ? 1 : 0, rs: S.rs });
}

// where a girl is drawn now: { fl, x, y, f, m, anim }
function girlAt(id) {
  if (id === ss.me.id) {
    if (isSpectator()) return null;
    const p = myPos();
    return { ...p, f: me.f, m: me.m, anim: me.anim };
  }
  const p = isNpc(id) ? N[id] : P[id];
  return p ? { fl: p.fl, x: p.x, y: p.y, f: p.f, m: p.m, anim: p.anim } : null;
}
// each leader leaves a trail; boy k in her line walks SPACING × (k+1) back along it
function updateTrails() {
  Object.keys(S.lines || {}).forEach(id => {
    const line = S.lines[id];
    if (!line || !line.length) return;
    const p = girlAt(id);
    if (!p) return;
    const t = trails[id] || (trails[id] = []);
    const last = t[t.length - 1];
    if (!last || last.fl !== p.fl || Math.hypot(last.x - p.x, last.y - p.y) >= 0.08) t.push({ fl: p.fl, x: p.x, y: p.y });
    const keep = Math.ceil(((line.length + 2) * SPACING) / 0.08) + 20;
    if (t.length > keep) t.splice(0, t.length - keep);
  });
  Object.keys(trails).forEach(id => !(S.lines || {})[id] && delete trails[id]);
}
function trailPoint(id, d) {
  const t = trails[id];
  if (!t || !t.length) return null;
  let left = d;
  for (let i = t.length - 1; i > 0; i--) {
    const a = t[i];
    const b = t[i - 1];
    const seg = a.fl !== b.fl ? 0.4 : Math.hypot(a.x - b.x, a.y - b.y);
    if (seg >= left) {
      if (a.fl !== b.fl) return { ...a };
      const k = seg ? left / seg : 0;
      return { fl: a.fl, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
    }
    left -= seg;
  }
  // the trail is too short yet: line up behind her, away from the way she faces
  const p = girlAt(id);
  const o = t[0];
  const back = p && p.f === 'l' ? 1 : -1;
  return { fl: o.fl, x: Math.max(R.XMIN, Math.min(R.XMAX, o.x + back * left)), y: o.y };
}
function placeFollowers(dt) {
  const k = 1 - Math.exp(-dt * 10);
  Object.entries(S.lines || {}).forEach(([id, line]) => {
    line.forEach((b, n) => {
      const o = B[b];
      if (!o || o.free === undefined) return;
      const s = trailPoint(id, SPACING * (n + 1));
      if (!s) return;
      if (o.free || o.fl !== s.fl || !o.seen) {
        o.x = o.free && o.fl === s.fl && o.seen ? o.x : s.x;
        o.y = s.y;
      }
      o.free = false;
      o.seen = true;
      o.fl = s.fl;
      const ox = o.x;
      o.x += (s.x - o.x) * k;
      o.y += (s.y - o.y) * k;
      const v = (o.x - ox) / Math.max(dt, 1e-3);
      if (Math.abs(v) > 0.3) {
        o.f = v < 0 ? 'l' : 'r';
        o.m = true;
        o.anim += dt;
      } else o.m = false;
    });
  });
}

// ---------------------------------------------------------------- drawing
const g = view.getContext('2d');
let dpr = 1;
let sc = 32; // pixels per unit
let oy = 0; // top of the hallway on the canvas
let mapH = 0;
// performance: the canvas never holds more than PERF.budget pixels (CSS scales it up), and a
// machine that cannot keep up (frames over 24 ms for 2 seconds) switches to a smaller canvas.
// Every frame is still simulated and drawn. Gaps over 250 ms (hidden tab) are pauses, not slow frames.
const PERF = { budget: 1.4e6, cap: 2, slow: false, ema: 16, last: 0, n: 0 };
function perfFrame(t) {
  const d = t - PERF.last;
  PERF.last = t;
  if (!(d > 0 && d <= 250)) {
    PERF.n = 0;
    return;
  }
  PERF.ema = PERF.ema * 0.95 + d * 0.05;
  if (PERF.ema <= 24) PERF.n = 0;
  else if (!PERF.n) PERF.n = t;
  if (!PERF.slow && PERF.n && t - PERF.n > 2000) {
    PERF.slow = true;
    PERF.cap = 1;
    PERF.budget = 0.6e6;
    resize();
  }
}
function resize() {
  dpr = Math.min(PERF.cap, window.devicePixelRatio || 1);
  const area = Math.max(1, view.clientWidth * view.clientHeight);
  if (area * dpr * dpr > PERF.budget) dpr = Math.sqrt(PERF.budget / area);
  const w = Math.max(1, Math.round(view.clientWidth * dpr));
  const h = Math.max(1, Math.round(view.clientHeight * dpr));
  if (view.width !== w || view.height !== h) {
    view.width = w;
    view.height = h;
  }
  mapH = Math.round(50 * dpr);
  // phones see less of the hallway, bigger
  const vw = view.clientWidth < 500 ? 10 : VIEW_W;
  // leave room under the hallway for the heart button
  sc = Math.max(8, Math.min(w / vw, (h - mapH - 92 * dpr) / SCH.FH));
  // the hallway sits right under the map: the heart button goes in the room left below it
  oy = mapH + Math.round(4 * dpr);
}
new ResizeObserver(resize).observe(view);
const stageEl = $('#stage');
new ResizeObserver(() => {
  const r = stageEl.getBoundingClientRect();
  const wide = r.width > 620 && r.width / Math.max(1, r.height) > 1.25;
  stageEl.classList.toggle('wide', wide);
  stageEl.classList.toggle('tall', !wide);
}).observe(stageEl);

const PW = 1.5; // person width in units
const PH = (PW * 16) / 12;
const X = x => Math.round((x - camX) * sc);
const Y = y => Math.round(oy + y * sc);
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
function aura(cx, cy, w, h, rgb, t) {
  const pulse = reduce.matches ? 1 : 0.9 + 0.1 * Math.sin(t / 220);
  const r = Math.max(w, h) * pulse;
  const gr = g.createRadialGradient(cx, cy, r * 0.15, cx, cy, r);
  gr.addColorStop(0, `rgba(${rgb},.7)`);
  gr.addColorStop(0.55, `rgba(${rgb},.3)`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(cx - r, cy - r, r * 2, r * 2);
  g.strokeStyle = `rgba(${rgb},.85)`;
  g.lineWidth = Math.max(2, sc / 14);
  g.setLineDash([sc / 6, sc / 6]);
  g.lineDashOffset = reduce.matches ? 0 : -t / 60;
  g.beginPath();
  g.ellipse(cx, cy + h * 0.42, w * 0.7, w * 0.18, 0, 0, 7);
  g.stroke();
  g.setLineDash([]);
}
// Every beam, drawn over everyone: from the girl's hands to the chest of whoever she charms,
// a wavy band of light with a bright core and little hearts running along it.
function beams(people, t) {
  const bm = TK.bm || [];
  for (let i = 0; i + 2 < bm.length; i += 3) {
    if (bm[i + 1][0] === '~') continue;
    const from = people.find(q => q.key === `g${bm[i]}`);
    const to = people.find(q => q.key === bm[i + 1]);
    if (!from || !to) continue;
    const col = colourOf(bm[i]);
    const dir = to.x >= from.x ? 1 : -1;
    const x0 = X(from.x + dir * PW * 0.32);
    const x1 = X(to.x - dir * PW * 0.12);
    const y0 = Y(SCH.FEET + from.y - 0.32 - PH * 0.42);
    const y1 = Y(SCH.FEET + to.y - PH * 0.5);
    const len = Math.abs(x1 - x0);
    const amp = reduce.matches ? 0 : sc * 0.1;
    const pts = [];
    const n = Math.max(6, Math.round(len / 4));
    for (let k = 0; k <= n; k++) {
      const f = k / n;
      const wob = Math.sin(f * Math.PI) * Math.sin(f * 9 - t / 70) * amp;
      pts.push([x0 + (x1 - x0) * f, y0 + (y1 - y0) * f + wob]);
    }
    const line = (w, style, alpha) => {
      g.globalAlpha = alpha;
      g.strokeStyle = style;
      g.lineWidth = w;
      g.lineCap = 'round';
      g.beginPath();
      pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    };
    const pulse = reduce.matches ? 1 : 0.85 + 0.15 * Math.sin(t / 80);
    line(Math.max(8, sc * 0.5 * pulse), col, 0.25);
    line(Math.max(4, sc * 0.22), col, 0.85);
    line(Math.max(2, sc * 0.07), '#ffffff', 0.95);
    g.globalAlpha = 1;
    // a glow where it lands
    const r = sc * 0.45 * pulse;
    const gr = g.createRadialGradient(x1, y1, 0, x1, y1, r);
    gr.addColorStop(0, 'rgba(255,255,255,.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(x1 - r, y1 - r, r * 2, r * 2);
    // hearts running from her to him
    const s = Math.max(7, Math.round(sc * 0.34));
    const m = Math.max(2, Math.round(len / (sc * 0.9)));
    const ph = reduce.matches ? 0 : (t / 450) % 1;
    for (let k = 0; k < m; k++) {
      const f = (k + ph) / m;
      const p = pts[Math.min(pts.length - 1, Math.round(f * n))];
      g.drawImage(A.heart(col), Math.round(p[0] - s / 2), Math.round(p[1] - s / 2), s, s);
    }
  }
}
// a sprite's silhouette in one colour (sprites are cached, so these are too)
const silCache = new WeakMap();
function silhouette(img, col) {
  let m = silCache.get(img);
  if (!m) silCache.set(img, (m = {}));
  if (!m[col]) {
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const x = c.getContext('2d');
    x.drawImage(img, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = col;
    x.fillRect(0, 0, c.width, c.height);
    m[col] = c;
  }
  return m[col];
}
// a thick pulsing outline in the charmer's colour round someone being charmed
function glow(img, x, y, w, h, col, p, mine, t) {
  const pulse = reduce.matches ? 0.5 : 0.5 + 0.5 * Math.sin(t / 120);
  const d = Math.max(2, Math.round(sc * (mine ? 0.09 : 0.06) * (1 + pulse * 0.6)));
  const s = silhouette(img, col);
  const W2 = Math.round(w);
  const H2 = Math.round(h);
  g.globalAlpha = 0.35 + 0.25 * pulse;
  for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) g.drawImage(s, x + (dx * d) / 2, y + (dy * d) / 2, W2, H2);
  g.globalAlpha = 1;
  const white = silhouette(img, '#ffffff');
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(white, x + dx * Math.max(1, d / 3), y + dy * Math.max(1, d / 3), W2, H2);
  // he blushes as his hearts fill
  if (p > 0.05) {
    g.globalAlpha = Math.min(0.45, p * 0.5);
    g.drawImage(silhouette(img, '#ff6fa8'), x, y, W2, H2);
    g.globalAlpha = 1;
  }
}
// little hearts float up off someone being charmed, more as his hearts fill
function risingHearts(cx, top, w, col, p, t, seed) {
  if (reduce.matches) return;
  const n = 2 + Math.round(p * 4);
  const s = Math.max(6, Math.round(sc * 0.3));
  for (let k = 0; k < n; k++) {
    const ph = (t / 900 + k / n + seed * 0.37) % 1;
    const x = cx + Math.sin(k * 2.1 + seed + ph * 4) * w * 0.45;
    const y = top + sc * 0.4 - ph * sc * 1.6;
    g.globalAlpha = 1 - ph;
    g.drawImage(A.heart(col), Math.round(x - s / 2), Math.round(y), s, s);
  }
  g.globalAlpha = 1;
}
// while my beam is on, everything but me and my target dims a little
function spotlight(people) {
  const on = myBeam();
  if (!on || reduce.matches) return;
  const a = people.find(q => q.key === `g${ss.me.id}`);
  const b = people.find(q => q.key === on[1]);
  if (!a || !b) return;
  const cx = (X(a.x) + X(b.x)) / 2;
  const cy = Y(SCH.FEET - PH * 0.55);
  const r0 = Math.abs(X(a.x) - X(b.x)) / 2 + PW * sc * 0.9;
  const r1 = r0 + sc * 2.2;
  const gr = g.createRadialGradient(cx, cy, r0, cx, cy, r1);
  gr.addColorStop(0, 'rgba(12,10,30,0)');
  gr.addColorStop(1, 'rgba(12,10,30,0.42)');
  g.fillStyle = gr;
  g.fillRect(0, 0, view.width, view.height);
}
// a ring of hearts bursting out of a boy who was just charmed
const bursts = [];
function burst(b, by) {
  bursts.push({ b, col: colourOf(by), at: Date.now() });
}
function drawBurst(bu, now) {
  const age = now - bu.at;
  if (age > 900) {
    bursts.splice(bursts.indexOf(bu), 1);
    return;
  }
  const o = B[bu.b];
  if (!o || o.fl !== viewFl) return;
  const f = age / 900;
  const cx = X(o.x);
  const cy = Y(SCH.FEET - PH * 0.55);
  const s = Math.max(8, Math.round(sc * 0.42 * (1 - f * 0.4)));
  const r = sc * (0.4 + f * 1.8);
  g.globalAlpha = 1 - f;
  for (let k = 0; k < 10; k++) {
    const an = (k / 10) * Math.PI * 2;
    g.drawImage(A.heart(bu.col), Math.round(cx + Math.cos(an) * r - s / 2), Math.round(cy + Math.sin(an) * r * 0.8 - s / 2), s, s);
  }
  g.strokeStyle = bu.col;
  g.lineWidth = Math.max(2, sc * 0.1 * (1 - f));
  g.beginPath();
  g.ellipse(cx, cy, r * 0.9, r * 0.75, 0, 0, 7);
  g.stroke();
  g.globalAlpha = 1;
}
function sparkles(cx, top, w, h, col, t) {
  g.fillStyle = col;
  const f = reduce.matches ? 0 : Math.floor(t / 200) % 4;
  [
    [-0.62, 0.15, 1],
    [0.6, 0.35, 0.8],
    [-0.5, 0.8, 0.7],
    [0.55, 0.9, 1],
  ].forEach(([dx, dy, k], i) => {
    if (i === f) return;
    const x = cx + dx * w;
    const y = top + dy * h;
    const a = Math.max(2, Math.round((sc / 7) * k));
    const b = Math.max(1, Math.round(sc / 22));
    g.fillRect(x - b, y - a, b * 2, a * 2);
    g.fillRect(x - a, y - b, a * 2, b * 2);
  });
}
function heartsRow(cx, y, n, fill, col, outline = '#f4f4f4', k = 1) {
  const hs = Math.max(8, Math.round(sc * 0.34 * k));
  for (let i = 0; i < n; i++) {
    const hx = Math.round(cx - (n * (hs + 2)) / 2 + i * (hs + 2));
    g.drawImage(A.heart(outline), hx, y, hs, hs);
    const f = Math.max(0, Math.min(1, fill * n - i));
    if (f > 0) {
      g.save();
      g.beginPath();
      g.rect(hx, y + hs * (1 - f), hs, hs * f);
      g.clip();
      g.drawImage(A.heart(col), hx, y, hs, hs);
      g.restore();
    }
  }
  return hs;
}
// Who my beam would lock on now, as the owner will pick it: the one it is on already, else
// the nearest free boy or rival with a line on my floor, someone behind me counting as further.
function aimTarget(people) {
  if (!canMove() || me.tr || frozen() || isSpectator()) return '';
  const on = myBeam();
  if (on) return on[1];
  const p = myPos();
  const reach = R.RANGE + R.SLACK * 0.5;
  let best = '';
  let bd = Infinity;
  people.forEach(q => {
    if (q.key === `g${ss.me.id}`) return;
    if (q.k === 'b' && (q.owner || !B[q.i].free)) return;
    if (q.k === 'g' && (isHot(q.id) || !((S.lines || {})[q.id] || []).length)) return;
    const d = Math.abs(q.x - p.x);
    if (d > reach) return;
    const v = (q.x < p.x ? 'l' : 'r') !== me.f ? d + 2.5 : d;
    if (v < bd) {
      bd = v;
      best = q.key;
    }
  });
  return best;
}
// a small energy bar under my feet while it is not full; it flashes when low or empty
function myEnergy(cx, y, w, t) {
  if (S.phase !== 'PLAY' || !inGame()) return;
  const en = (TK.en || {})[ss.me.id] ?? 100;
  const dizzy = dizzyLeft(ss.me.id) > 0;
  if (en >= 99.5 && !dizzy) return;
  const bw = Math.round(w * 1.1);
  const bh = Math.max(4, Math.round(sc * 0.14));
  const x = Math.round(cx - bw / 2);
  const yy = Math.round(y + sc * 0.06);
  const blink = !reduce.matches && Math.floor(t / 180) % 2;
  g.fillStyle = '#1a1c2c';
  g.fillRect(x - 2, yy - 2, bw + 4, bh + 4);
  g.fillStyle = dizzy && blink ? '#b13e53' : '#333c57';
  g.fillRect(x, yy, bw, bh);
  g.fillStyle = dizzy ? '#94b0c2' : en < 25 ? (blink ? '#ef7d57' : '#b13e53') : '#ffcd75';
  g.fillRect(x, yy, Math.round((bw * Math.max(0, Math.min(100, en))) / 100), bh);
  if (dizzy || en < 25) {
    const fs = Math.max(9, Math.round(sc * 0.32));
    g.font = `${fs}px system-ui, sans-serif`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = '#1a1c2c';
    g.fillText('⚡', x + bw + 4 + 1, yy + bh / 2 + 1);
    g.fillStyle = dizzy ? '#ff6b6b' : '#ffcd75';
    g.fillText('⚡', x + bw + 4, yy + bh / 2);
  }
}
// four corner marks round a sprite, breathing in and out
function brackets(cx, top, w, h, col, t) {
  const k = reduce.matches ? 0 : Math.round(Math.sin(t / 140) * sc * 0.06);
  const x0 = Math.round(cx - w * 0.62) - k;
  const x1 = Math.round(cx + w * 0.62) + k;
  const y0 = Math.round(top - sc * 0.08) - k;
  const y1 = Math.round(top + h + sc * 0.05) + k;
  const a = Math.max(4, Math.round(sc * 0.3));
  const b = Math.max(2, Math.round(sc * 0.08));
  g.fillStyle = '#1a1c2c';
  [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ].forEach(([x, y, sx, sy]) => {
    g.fillRect(sx > 0 ? x - 1 : x - a - 1, sy > 0 ? y - 1 : y - b - 1, a + 2, b + 2);
    g.fillRect(sx > 0 ? x - 1 : x - b - 1, sy > 0 ? y - 1 : y - a - 1, b + 2, a + 2);
  });
  g.fillStyle = col;
  [
    [x0, y0, 1, 1],
    [x1, y0, -1, 1],
    [x0, y1, 1, -1],
    [x1, y1, -1, -1],
  ].forEach(([x, y, sx, sy]) => {
    g.fillRect(sx > 0 ? x : x - a, sy > 0 ? y : y - b, a, b);
    g.fillRect(sx > 0 ? x : x - b, sy > 0 ? y : y - a, b, a);
  });
}
// the progress of every beam, by target: 'b3' -> { p, col }
function beamMap() {
  const m = {};
  const bm = TK.bm || [];
  for (let i = 0; i + 2 < bm.length; i += 3) {
    const live = bm[i + 1][0] !== '~';
    const k = bm[i + 1].replace('~', '');
    const p = bm[i + 2] / 100;
    if (!m[k] || m[k].p < p) m[k] = { p, col: colourOf(bm[i]), by: bm[i], live };
  }
  return m;
}
const shown = new Map(); // id -> { x, y } top of head on the canvas, for name tags
const stairsEl = $('#stairs');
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
  if (!view.width || !view.clientWidth) return;
  if (view.width !== Math.round(view.clientWidth * dpr)) resize();
  const now = Date.now();
  const W = view.width;
  const H = view.height;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#0b0d1a';
  g.fillRect(0, 0, W, H);
  const vw = W / sc;
  // camera: follow me (or, watching, the leader on this floor)
  let focus = null;
  if (!isSpectator()) focus = myPos();
  else {
    const fp = watchStep();
    if (fp) {
      if (viewFl !== fp.fl) camX = -1;
      viewFl = fp.fl;
      focus = fp;
    } else {
      const on = (S.pl || []).map(girlAt).filter(p => p && p.fl === viewFl);
      focus = on[0] || { x: R.LEN / 2 };
    }
  }
  // the lobby panel covers the left: keep me in the right part of the view
  const panel = S.phase === 'LOBBY' && lobbyOpen && view.clientWidth > 560;
  const want = Math.max(0, Math.min(R.LEN - vw, focus.x - vw * (panel ? 0.72 : 0.5)));
  if (camX < 0 || Math.abs(want - camX) > vw) camX = want;
  else camX += (want - camX) * 0.15;
  if (vw >= R.LEN) camX = (R.LEN - vw) / 2;
  // hallway
  const img = SCH.floor(viewFl, R.LEN, R.FLOORS);
  const sx = Math.max(0, camX * SCH.U);
  const sw = Math.min(img.width - sx, vw * SCH.U);
  g.drawImage(img, sx, 0, sw, SCH.FH * SCH.U, X(sx / SCH.U), oy, Math.round(sw * (sc / SCH.U)), Math.round(SCH.FH * sc));
  // the up / down buttons sit at the top of the hallway
  const st = `${Math.round(oy / dpr) + 8}px`;
  if (stairsEl.style.top !== st) stairsEl.style.top = st;
  g.save();
  g.beginPath();
  g.rect(0, oy, W, Math.round(SCH.FH * sc));
  g.clip();
  // chocolate
  (S.items || []).forEach(([fl, x]) => {
    if (fl !== viewFl) return;
    const s = Math.round(sc * 0.9);
    const lift = reduce.matches ? 0 : Math.floor(t / 300) % 2 ? Math.round(sc / 14) : 0;
    g.drawImage(A.choco(), X(x) - s / 2, Y(SCH.FEET - 0.55) - lift, s, s);
  });
  // who is on this floor
  const people = [];
  B.forEach((b, i) => {
    if (!b.seen || b.fl !== viewFl || b.x < -5) return;
    const meta = (S.bm || [])[i] || [0, 0];
    let owner = '';
    if (!b.free) owner = Object.keys(S.lines || {}).find(id => S.lines[id].includes(i)) || '';
    people.push({ k: 'b', key: `b${i}`, i, x: b.x, y: b.y + ((i * 7) % 3) * 0.1, f: b.f, m: b.m, anim: b.anim, tier: meta[0], look: meta[1] | 0, owner });
  });
  girlsNow().forEach(id => {
    const p = girlAt(id);
    if (!p || p.fl !== viewFl) return;
    if (S.phase !== 'LOBBY' && !isHot(id) && !(S.lines || {})[id]) return; // left the match
    people.push({ k: 'g', key: `g${id}`, id, x: p.x, y: p.y + 0.32, f: p.f, m: p.m, anim: p.anim });
  });
  people.sort((a, b) => a.y - b.y);
  const bmap = beamMap();
  const aimKey = aimTarget(people);
  shown.clear();
  const duelIds = new Set();
  (TK.du || []).forEach(d => {
    duelIds.add(d[0]);
    duelIds.add(d[1]);
    if (d[2] >= 0) duelIds.add(`b${d[2]}`);
  });
  people.forEach(q => safely(g, () => {
    const w = PW * sc;
    const h = PH * sc;
    const cx = X(q.x);
    const top = Y(SCH.FEET + q.y - 0.3) - Math.round(h) + Math.round(sc * 0.4);
    const leg = q.m ? Math.floor(q.anim * 8) % 2 : 0;
    // shadow (not on the stairs)
    if (Math.abs(q.y - (q.k === 'g' ? 0.32 : 0)) < 0.35) {
      g.globalAlpha = 0.25;
      g.fillStyle = '#000';
      g.fillRect(cx - Math.round(w * 0.35), top + Math.round(h) - Math.round(sc * 0.1), Math.round(w * 0.7), Math.max(2, Math.round(sc / 10)));
      g.globalAlpha = 1;
    }
    const star = q.k === 'b' && q.tier === 2;
    const hot = q.k === 'g' && isHot(q.id);
    if (star || hot) aura(cx, top + h * 0.5, w, h, star ? '255,205,117' : '255,120,180', t);
    let img;
    if (q.k === 'b') img = A.boy(q.owner ? colourOf(q.owner) : '#94b0c2', q.look, q.f, leg, q.tier);
    else img = A.person('g', colourOf(q.id), hairOf(q.id), q.f, leg, 0);
    // a quick shake while tapping in a duel
    const shake = duelIds.has(q.key.slice(q.k === 'g' ? 1 : 0)) && !reduce.matches ? Math.round(Math.sin(t / 30) * sc * 0.04) : 0;
    const charm = bmap[q.key] && bmap[q.key].live && !q.owner && !duelIds.has(q.key.slice(q.k === 'g' ? 1 : 0)) ? bmap[q.key] : null;
    if (charm) glow(img, cx - Math.round(w / 2) + shake, top, w, h, charm.col, charm.p, charm.by === ss.me.id, t);
    // the one being charmed sways toward her, faster as his hearts fill
    const sway = charm && !reduce.matches ? Math.round(Math.sin(t / (140 - 70 * charm.p)) * sc * (0.03 + 0.05 * charm.p)) : 0;
    g.drawImage(img, cx - Math.round(w / 2) + shake + sway, top, Math.round(w), Math.round(h));
    if (charm) risingHearts(cx, top, w, charm.col, charm.p, t, q.i ?? 0);
    if (star || hot) sparkles(cx, top, w, h, star ? '#ffcd75' : '#ffd2e8', t);
    if (q.key === aimKey) brackets(cx, top, w, h, colourOf(ss.me.id), t);
    if (q.k === 'g') {
      const look = (S.look || {})[q.id];
      if (look && !isNpc(q.id)) window.F4TProgress.drawHat(g, look, cx, top + (h / 16) * 1.2, w / 12, q.f === 'l');
    }
    // over the head
    let hy = top - Math.round(sc * 0.42);
    if (q.k === 'b') {
      const b = bmap[q.key];
      if (q.owner) g.drawImage(A.heart(colourOf(q.owner)), cx - Math.round(sc * 0.17), hy, Math.round(sc * 0.34), Math.round(sc * 0.34));
      else if (b && b.by === ss.me.id) {
        const big = Math.round(sc * 0.2);
        heartsRow(cx, hy - big, q.tier + 1, b.p, b.col, '#f4f4f4', 1.5 + (reduce.matches ? 0 : 0.12 * Math.sin(t / 110)));
      } else heartsRow(cx, hy, q.tier + 1, b ? b.p : 0, b ? b.col : '#f4f4f4');
    } else {
      const b = bmap[q.key];
      if (b) heartsRow(cx, hy, 1, b.p, b.col, '#566c86');
      if (dizzyLeft(q.id) > 0) {
        const f = Math.floor(t / 200) % 2;
        g.drawImage(A.dizzy(f), cx - Math.round(w * 0.5), top - Math.round(sc * 0.15), Math.round(w), Math.round(w * 0.42));
      }
      shown.set(q.id, { x: cx, y: hy });
    }
    if (q.key === `g${ss.me.id}`) {
      myEnergy(cx, top + h, w, t);
      const z = Math.max(4, Math.round(sc / 5));
      const bob = reduce.matches ? 0 : Math.floor(t / 250) % 2 ? 0 : Math.round(sc / 14);
      const ay = hy - z - bob - Math.round(sc * 0.2);
      g.fillStyle = '#1a1c2c';
      g.beginPath();
      g.moveTo(cx - z - 2, ay - 2);
      g.lineTo(cx + z + 2, ay - 2);
      g.lineTo(cx, ay + z + 2);
      g.fill();
      g.fillStyle = '#ffcd75';
      g.beginPath();
      g.moveTo(cx - z, ay);
      g.lineTo(cx + z, ay);
      g.lineTo(cx, ay + z);
      g.fill();
    }
    if (duelIds.has(q.key.slice(1)) && q.k === 'g') {
      g.font = `${Math.round(sc * 0.55)}px system-ui, sans-serif`;
      g.textAlign = 'center';
      g.fillText('⚔️', cx, hy - Math.round(sc * 0.55));
    }
  }));
  beams(people, t);
  spotlight(people);
  bursts.forEach(bu => drawBurst(bu, now));
  // "+n" pops
  for (let i = pops.length - 1; i >= 0; i--) {
    const p = pops[i];
    const age = now - p.at;
    if (age > 1100) {
      pops.splice(i, 1);
      continue;
    }
    const o = B[p.b];
    if (!o || o.fl !== viewFl) continue;
    g.globalAlpha = 1 - age / 1100;
    g.font = `${Math.round(sc * 0.6)}px 'Press Start 2P', monospace`;
    g.textAlign = 'center';
    g.fillStyle = '#1a1c2c';
    g.fillText(p.text, X(o.x) + 2, Y(SCH.FEET - PH - 0.6 - age / 900) + 2);
    g.fillStyle = '#ffcd75';
    g.fillText(p.text, X(o.x), Y(SCH.FEET - PH - 0.6 - age / 900));
    g.globalAlpha = 1;
  }
  npcTags();
  g.restore();
  drawMap(W);
  placeTags();
}
// labels for bots and hot girls (people get Free4Talk name tags)
function npcTags() {
  g.font = `${Math.round(Math.max(10, sc * 0.36))}px system-ui, sans-serif`;
  g.textAlign = 'center';
  shown.forEach((s, id) => {
    if (!isNpc(id)) return;
    const txt = isHot(id) ? '♛ Hot girl' : `🤖 ${tr('bot', { n: id.slice(3) })}`;
    const y = s.y - Math.round(sc * 0.12);
    g.fillStyle = '#1a1c2c';
    g.fillText(txt, s.x + dpr, y + dpr);
    g.fillStyle = isHot(id) ? '#ff8fc0' : '#f4f4f4';
    g.fillText(txt, s.x, y);
  });
}
// the mini map: one bar per floor (top floor on top), a dot per girl, small dots for free boys
const mapRows = [];
function drawMap(W) {
  const pad = Math.round(6 * dpr);
  const left = Math.round(30 * dpr);
  const rowH = Math.round((mapH - pad * 2) / R.FLOORS);
  g.fillStyle = 'rgba(26,28,44,.92)';
  g.fillRect(0, 0, W, mapH);
  mapRows.length = 0;
  const bw = W - left - pad;
  const mx = x => left + Math.round((x / R.LEN) * bw);
  for (let k = R.FLOORS - 1; k >= 0; k--) {
    const y = pad + (R.FLOORS - 1 - k) * rowH;
    const on = k === viewFl;
    mapRows.push({ k, y: y / dpr, h: rowH / dpr });
    g.fillStyle = on ? '#566c86' : '#333c57';
    g.fillRect(left, y + 2, bw, rowH - 4);
    g.font = `${Math.round(8 * dpr)}px 'Press Start 2P', monospace`;
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    g.fillStyle = on ? '#ffcd75' : '#94b0c2';
    g.fillText(`${k + 1}F`, left - 5 * dpr, y + rowH / 2 + dpr);
    g.textBaseline = 'alphabetic';
    if (on) {
      g.strokeStyle = '#ffcd75';
      g.lineWidth = Math.max(1, dpr);
      g.strokeRect(mx(camX) + 0.5, y + 0.5, Math.round(((W / sc) / R.LEN) * bw), rowH - 1);
    }
    const r = Math.max(2, Math.round(rowH * 0.22));
    B.forEach(b => {
      if (!b.free || !b.seen || b.fl !== k) return;
      g.fillStyle = '#f4f4f4';
      g.fillRect(mx(b.x) - 1, y + rowH / 2 - 1, Math.max(2, r - 1), Math.max(2, r - 1));
    });
    girlsNow().forEach(id => {
      const p = girlAt(id);
      if (!p || p.fl !== k) return;
      if (S.phase !== 'LOBBY' && !isHot(id) && !(S.lines || {})[id]) return;
      g.fillStyle = '#1a1c2c';
      g.fillRect(mx(p.x) - r - 1, y + rowH / 2 - r - 1, r * 2 + 2, r * 2 + 2);
      g.fillStyle = colourOf(id);
      g.fillRect(mx(p.x) - r, y + rowH / 2 - r, r * 2, r * 2);
      if (id === ss.me.id) {
        g.strokeStyle = '#f4f4f4';
        g.strokeRect(mx(p.x) - r - 1.5, y + rowH / 2 - r - 1.5, r * 2 + 3, r * 2 + 3);
      }
    });
  }
}
// spectators tap a floor on the mini map to watch it
function pickFloor(e) {
  const r = view.getBoundingClientRect();
  const y = e.clientY - r.top;
  if (y > mapH / dpr) return false;
  const row = mapRows.find(q => y >= q.y && y < q.y + q.h);
  if (row) {
    viewFl = row.k;
    camX = -1;
    // picking a floor by hand stops following a player
    if (follow) freeWatch();
  }
  return true;
}

// name tags: one Free4Talk name iframe per person, moved over the canvas every frame
const tags = new Map();
function tagFor(id) {
  if (tags.has(id)) return tags.get(id);
  const f = K.nameFrame(f4t, id, { fontSize: '12px', color: '#f4f4f4', textAlign: 'center', textShadow: '1px 1px 0 #1a1c2c, -1px 1px 0 #1a1c2c, 1px -1px 0 #1a1c2c, -1px -1px 0 #1a1c2c' });
  f.classList.add('tag');
  $('#tags').append(f);
  tags.set(id, f);
  return f;
}
function placeTags() {
  shown.forEach((_, id) => !isNpc(id) && tagFor(id));
  tags.forEach((f, id) => {
    const s = shown.get(id);
    if (!s || s.y < oy) {
      if (f.style.visibility !== 'hidden') f.style.visibility = 'hidden';
      return;
    }
    f.style.visibility = 'visible';
    f.style.transform = `translate(${Math.round(s.x / dpr - 70)}px, ${Math.round(s.y / dpr - 20)}px)`;
  });
}

// ---------------------------------------------------------------- sprites for the DOM
const urls = {};
function faceImg(id) {
  const key = `${colourOf(id)}|${hairOf(id)}`;
  if (!urls[key]) {
    const c = document.createElement('canvas');
    c.width = 24;
    c.height = 32;
    const cg = c.getContext('2d');
    cg.imageSmoothingEnabled = false;
    cg.drawImage(A.person('g', colourOf(id), hairOf(id), 'd', 0, 0), 0, 0, 24, 32);
    urls[key] = c.toDataURL();
  }
  const img = el('img', 'blob');
  img.src = urls[key];
  img.alt = '';
  img.draggable = false;
  return img;
}
function nameOf(id, size = '14px') {
  if (isBot(id)) return el('span', 'bot-name', `🤖 ${tr('bot', { n: id.slice(3) })}`);
  return K.nameFrame(f4t, id, { fontSize: size });
}
function who(id, size = '14px') {
  const s = el('span', 'who');
  s.append(faceImg(id), nameOf(id, size));
  return s;
}

// ---------------------------------------------------------------- render (DOM)
const keysR = { head: '', side: '', lobby: '', over: '', duel: '', stairs: '' };
let helpOpen = false;
let lobbyOpen = true;
let showSet = false;

// ---------------------------------------------------------------- watching
// A spectator follows one player (◀ name ▶ or Tab) across floors, or picks a floor on the map.
let follow = null; // id being watched, null = floor view (the leader on the picked floor)
let followAuto = true; // start on someone until the spectator picks for themselves
const canWatch = () => ss.started && S.phase === 'PLAY' && isSpectator();
const watchList = () => (S.pl || []).filter(id => id !== ss.me.id && girlAt(id));
function cycleWatch(dir) {
  const L = watchList();
  followAuto = false;
  if (!L.length) follow = null;
  else {
    const i = L.indexOf(follow);
    follow = i < 0 ? L[dir > 0 ? 0 : L.length - 1] : L[(i + dir + L.length) % L.length];
  }
  camX = -1;
  sound.click();
  renderWatch();
}
function freeWatch() {
  follow = null;
  followAuto = false;
  renderWatch();
}
// every frame: the player to keep on screen, or null; a player who left hands over to the next
function watchStep() {
  if (!canWatch()) {
    if (follow || !followAuto) {
      follow = null;
      followAuto = true;
      renderWatch();
    }
    return null;
  }
  if (follow && !(S.pl.includes(follow) && girlAt(follow))) {
    const L = watchList();
    follow = L.length ? L[0] : null;
    renderWatch();
  }
  if (!follow && followAuto) {
    const L = watchList();
    if (L.length) {
      follow = L[0];
      renderWatch();
    }
  }
  return follow ? girlAt(follow) : null;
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
  } else who.append(el('span', 'wk free', tr(watchList().length ? 'watch.floor' : 'watch.none')));
  bar.append(b('◀', tr('watch.prev'), () => cycleWatch(-1)), who, b('▶', tr('watch.next'), () => cycleWatch(1)));
  if (follow) bar.append(b('🗺', tr('watch.freeBtn'), freeWatch, 'wfree'));
}
function render() {
  document.body.classList.toggle('mini', ss.displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  renderHead();
  renderSide();
  renderLobby();
  renderOverlay();
  renderStairs();
  renderWatch();
  updateTimer();
}

function renderHead() {
  const k = [I.lang, S.phase, isSpectator()].join('|');
  if (k === keysR.head) return;
  keysR.head = k;
  let txt = tr(`phase.${S.phase}`);
  let cls = '';
  if (S.phase === 'PLAY' && isSpectator()) {
    txt = tr('role.watch');
    cls = 'watch';
  }
  const b = el('b', cls);
  b.append(K.digits(txt));
  $('#phase').replaceChildren(b);
  $('#headline').replaceChildren(el('span', 'title', 'HEART PARADE'));
}

const scoreOf = id => ((S.lines || {})[id] || []).reduce((a, b) => a + tierPts(b), 0);
// One row per person, kept for as long as they are listed: the name is a Free4Talk iframe, and
// rebuilding or moving it in the DOM reloads it (the name blinks). Ranking only changes CSS `order`.
const sideRows = new Map();
function sideRow(id) {
  let r = sideRows.get(id);
  if (r) return r;
  const row = el('div', 'pl');
  row.dataset.id = id;
  const rank = el('b', 'num rank');
  const face = el('span', 'pl-face');
  const nm = el('span', 'pl-name');
  nm.append(nameOf(id, '13px'));
  const pts = el('b', 'num pts');
  row.append(rank, face, nm, pts);
  r = { row, rank, face, pts, faceKey: '', k: '' };
  sideRows.set(id, r);
  return r;
}
function renderSide() {
  const here = ss.allIds();
  const lobby = S.phase === 'LOBBY';
  const list = lobby ? here.slice().sort() : S.pl.slice().sort((a, b) => scoreOf(b) - scoreOf(a) || ((S.lines[b] || []).length - (S.lines[a] || []).length));
  const watch = lobby ? 0 : here.filter(id => !S.pl.includes(id)).length;
  const k = [I.lang, S.phase, list.join(','), list.map(scoreOf).join(','), here.join(','), list.map(colourOf).join(',')].join('|');
  if (k !== keysR.side) {
    keysR.side = k;
    const box = $('#board');
    let head = box.querySelector('.side-k');
    if (!head) {
      head = el('p', 'side-k');
      head.style.order = '-1';
      box.prepend(head);
    }
    head.textContent = tr(lobby ? 'side.here' : 'side.board');
    sideRows.forEach((r, id) => {
      if (list.includes(id)) return;
      r.row.remove();
      sideRows.delete(id);
    });
    list.forEach((id, n) => {
      const r = sideRow(id);
      if (!r.row.isConnected) box.append(r.row);
      r.row.style.order = String(n);
      const gone = !isBot(id) && !here.includes(id);
      r.row.className = `pl${id === ss.me.id ? ' me' : ''}${gone ? ' dead' : ''}`;
      r.rank.hidden = r.pts.hidden = lobby;
      r.rank.textContent = String(n + 1);
      r.pts.textContent = `${scoreOf(id)}`;
      r.pts.title = tr('side.pts');
      const fk = `${colourOf(id)}|${hairOf(id)}`;
      if (fk !== r.faceKey) {
        r.faceKey = fk;
        r.face.replaceChildren(faceImg(id));
      }
    });
    let w = box.querySelector('.side-watch');
    if (watch && !w) {
      w = el('p', 'muted small side-watch');
      w.style.order = '9999';
      box.append(w);
    }
    if (w) {
      w.hidden = !watch;
      if (watch) w.replaceChildren(K.digits(tr('side.watching', { n: watch })));
    }
  }
  renderMine();
}
// my own numbers: points, boys in line and energy
let mineKey = '';
function renderMine() {
  const box = $('#mystats');
  const on = (inGame() && S.phase === 'PLAY') || (S.phase === 'LOBBY' && ss.started);
  const en = Math.round((TK.en || {})[ss.me.id] ?? 100);
  const k = [I.lang, on, scoreOf(ss.me.id), (S.lines[ss.me.id] || []).length, Math.round(en / 5), dizzyLeft(ss.me.id) > 0].join('|');
  if (k === mineKey) return;
  mineKey = k;
  box.hidden = !on;
  box.replaceChildren();
  if (!on) return;
  const s1 = el('span', 'stat');
  s1.title = tr('stat.pts');
  s1.append(el('i', null, '⭐'), el('b', 'num', String(scoreOf(ss.me.id))));
  const s2 = el('span', 'stat');
  s2.title = tr('stat.line');
  s2.append(el('i', null, '💞'), el('b', 'num', String((S.lines[ss.me.id] || []).length)));
  const bar = el('span', `energy${dizzyLeft(ss.me.id) > 0 ? ' dizzy' : en < 25 ? ' low' : ''}`);
  bar.title = tr('stat.energy');
  const fill = el('i');
  fill.style.width = `${en}%`;
  bar.append(fill, el('b', null, '⚡'));
  if (dizzyLeft(ss.me.id) > 0) bar.append(el('em', null, tr('stat.empty')));
  else if (en < 25) bar.append(el('em', null, tr('stat.low')));
  box.append(s1, s2, bar);
}

function renderLobby() {
  const box = $('#lobbybox');
  const show = S.phase === 'LOBBY' && ss.started;
  const n = ss.allIds().length;
  const k = [I.lang, show, lobbyOpen, showSet, JSON.stringify(S.settings), n, ss.isOwner(), PROG.key()].join('|');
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
  top.append(el('h1', null, 'HEART PARADE'));
  const hide = el('button', 'lb-hide', '▴');
  hide.type = 'button';
  hide.title = tr('lobby.hide');
  hide.onclick = () => {
    lobbyOpen = false;
    renderLobby();
  };
  top.append(hide);
  box.append(top, el('p', 'lead', tr('lobby.sub')));
  box.append(PROG.panel());
  const cl = el('p', 'count-line');
  cl.append(K.digits(tr(n > MAX_PLAYERS ? 'lobby.over' : 'lobby.players', { n, m: MAX_PLAYERS })));
  box.append(cl);
  const sb = el('button', 'lb-set', `${showSet ? '▴' : '▾'} ${tr('lobby.settings')}`);
  sb.type = 'button';
  sb.onclick = () => {
    showSet = !showSet;
    renderLobby();
  };
  box.append(sb);
  if (showSet) box.append(settingsGrid());
  const enough = Math.min(n, MAX_PLAYERS) + S.settings.bots >= MIN_GIRLS;
  if (ss.isOwner()) {
    const alone = Math.min(n, MAX_PLAYERS) + S.settings.bots === 1;
    box.append(btn('go big', tr(alone ? 'btn.solo' : 'btn.start'), () => toOwner({ t: 'START' }), !enough));
    if (alone) {
      const best = soloBest()[S.settings.time] | 0;
      box.append(el('p', 'muted small', tr(best ? 'lobby.soloBest' : 'lobby.solo', { n: best, s: S.settings.time })));
    }
  } else box.append(el('p', 'muted wait', tr('lobby.waitHost')));
  box.append(el('p', 'muted small', tr('lobby.practice')));
}
const SETTING_FIELDS = [
  ['time', v => tr('fmt.s', { n: v })],
  ['bots', v => (v ? String(v) : tr('opt.none'))],
];
function settingsGrid() {
  const grid = el('div', 'settings');
  SETTING_FIELDS.forEach(([key, fmt]) => {
    const row = el('div', 'set');
    row.append(el('span', 'set-k', tr(`set.${key}`)));
    if (ss.isOwner()) {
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

// the up / down buttons at the end of a hallway
function renderStairs() {
  const box = $('#stairs');
  const ok = canMove() && !me.tr && !frozen() && R.atEnd(me.x);
  const up = ok && R.canGo(me.fl, 1);
  const dn = ok && R.canGo(me.fl, -1);
  const k = [I.lang, up, dn, me.fl, R.endOf(me.x)].join('|');
  if (k === keysR.stairs) return;
  keysR.stairs = k;
  box.hidden = !up && !dn;
  box.classList.toggle('left', R.endOf(me.x) === 'L');
  $('#up-btn').hidden = !up;
  $('#down-btn').hidden = !dn;
  $('#up-btn').lastChild.textContent = tr('stairs.up', { n: me.fl + 2 });
  $('#down-btn').lastChild.textContent = tr('stairs.down', { n: me.fl });
}

// the tapping duel card
function renderDuel() {
  const box = $('#duel');
  const d = myDuel();
  const now = Date.now();
  const k = d ? [I.lang, d.join(','), Math.ceil((d[5] - now) / 500)].join('|') : '';
  if (k === keysR.duel) return;
  keysR.duel = k;
  box.hidden = !d;
  heartBtn.classList.toggle('mash', !!d);
  if (!d) {
    box.replaceChildren();
    return;
  }
  const mine = d[0] === ss.me.id ? 0 : 1;
  const other = d[1 - mine];
  const myTaps = Math.max(d[3 + mine], tapsQ);
  const theirs = d[3 + (1 - mine)];
  if (!box.firstChild || box.dataset.k !== `${d[0]}|${d[1]}`) {
    box.dataset.k = `${d[0]}|${d[1]}`;
    box.replaceChildren();
    const card = el('div', 'duel-card');
    card.append(el('h2', null, tr('duel.title')));
    const sub = el('p', 'duel-sub');
    card.append(sub);
    const tug = el('div', 'tug');
    tug.append(el('i', 'a'), el('i', 'b'));
    card.append(tug);
    const row = el('div', 'duel-who');
    const a = el('span', 'me-side');
    a.append(el('b', 'num', '0'), el('span', null, tr('duel.you')));
    const b = el('span', 'them-side');
    const nm = isHot(other) ? el('span', 'hot-name', '♛ Hot girl') : nameOf(other, '15px');
    b.append(nm, el('b', 'num', '0'));
    row.append(a, b);
    card.append(row);
    card.append(el('p', 'duel-hint', tr('duel.hint')));
    box.append(card);
  }
  const card = box.firstChild;
  card.querySelector('.duel-sub').textContent = tr(d[2] >= 0 ? 'duel.boy' : 'duel.face', { s: Math.max(0, Math.ceil((d[5] - now) / 1000)) });
  const tot = Math.max(1, myTaps + theirs);
  card.querySelector('.tug .a').style.cssText = `width:${(myTaps / tot) * 100}%;background:${colourOf(ss.me.id)}`;
  card.querySelector('.tug .b').style.cssText = `width:${(theirs / tot) * 100}%;background:${colourOf(other)}`;
  card.querySelector('.me-side .num').textContent = String(myTaps);
  card.querySelector('.them-side .num').textContent = String(theirs);
}

// ---------------------------------------------------------------- overlay: results + help
function setHelp(on) {
  helpOpen = on;
  keysR.over = '';
  renderOverlay();
}
function renderOverlay() {
  const ov = $('#overlay');
  const show = helpOpen || S.phase === 'END';
  const k = [I.lang, helpOpen, S.phase, S.gid, ss.allIds().join(','), ss.isOwner()].join('|');
  if (k === keysR.over) return;
  keysR.over = k;
  ov.hidden = !show;
  ov.replaceChildren();
  if (!show) return;
  const card = el('div', 'card');
  if (helpOpen) helpCard(card);
  else endCard(card);
  ov.append(card);
}
function endCard(card) {
  card.classList.add('end');
  const r = S.res || { rank: [], sc: {}, n: {}, aw: {} };
  card.append(el('p', 'k', tr('end.title')));
  const win = r.rank[0];
  if (isSolo()) {
    const sc = r.sc[r.rank[0]] || 0;
    const h = el('h2', 'champ');
    h.append(K.digits(tr('end.solo', { n: sc })));
    card.append(h);
    const rec = soloRec && r.rank[0] === ss.me.id ? soloRec : null;
    if (rec && rec.sc > rec.was && rec.was > 0) card.append(el('p', 'you-won', tr('end.record')));
    else if (rec && rec.sc > 0 && !rec.was) card.append(el('p', 'you-won', tr('end.firstRecord')));
    else if (rec && rec.best) card.append(el('p', 'muted', tr('end.best', { n: rec.best, s: S.settings.time })));
  } else if (win && (r.sc[win] || 0) > 0) {
    const h = el('h2', 'champ');
    h.append(who(win, '18px'), el('span', null, ` ${tr('end.wins')}`));
    card.append(h);
    if (win === ss.me.id) card.append(el('p', 'you-won', tr('end.youWon')));
  } else card.append(el('h2', null, tr('end.none')));
  const table = el('div', 'table');
  const head = el('div', 'tr th');
  head.append(el('span', null, '#'), el('span', null, ''), el('span', null, '⭐'), el('span', null, '💞'));
  table.append(head);
  r.rank.forEach((id, n) => {
    const row = el('div', `tr${id === ss.me.id ? ' me' : ''}`);
    row.append(el('b', 'num', String(n + 1)), who(id, '13px'), el('b', 'num', String(r.sc[id] || 0)), el('b', 'num', String(r.n[id] || 0)));
    table.append(row);
  });
  if (!isSolo()) card.append(table);
  const aw = el('div', 'awards');
  [
    ['c', '💖'],
    ['s', '💘'],
    ['d', '⚔️'],
  ].forEach(([k, ic]) => {
    const a = r.aw && r.aw[k];
    if (!a) return;
    const row = el('div', 'award');
    row.append(el('span', 'aw-ic', ic), el('span', 'aw-k', tr(`aw.${k}`)), who(a[0], '13px'), el('b', 'num', String(a[1])));
    aw.append(row);
  });
  if (aw.childElementCount) card.append(aw);
  const fresh = PROG.endBlock();
  if (fresh) card.append(fresh);
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) card.append(rate);
  if (ss.isOwner()) {
    const row = el('div', 'row');
    const enough = Math.min(ss.allIds().length, MAX_PLAYERS) + S.settings.bots >= MIN_GIRLS;
    row.append(btn('ghost', tr('btn.lobby'), () => toOwner({ t: 'LOBBY' })), btn('go', tr('btn.again'), () => toOwner({ t: 'START' }), !enough));
    card.append(row);
  } else card.append(el('p', 'muted wait', tr('end.wait')));
}
function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, tr('help.title')));
  const list = el('dl', 'rules');
  for (let i = 1; i <= 8; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
  card.append(list);
  if (ss.isOwner() && S.phase !== 'LOBBY') {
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

// ---------------------------------------------------------------- timers: count-in, clock
let lastCount = '';
function updateTimer() {
  const now = Date.now();
  const t = $('#timer');
  if (S.phase === 'PLAY' && D.end && now >= D.go) {
    const left = Math.max(0, D.end - now);
    const s = Math.ceil(left / 1000);
    t.hidden = false;
    t.querySelector('span').textContent = String(s);
    t.querySelector('b').style.width = `${Math.min(100, (left / (S.settings.time * 1000)) * 100)}%`;
    t.classList.toggle('low', s <= 10);
  } else t.hidden = true;
  const c = $('#count');
  let txt = '';
  if (S.phase === 'PLAY' && D.go) {
    if (now < D.go) txt = String(Math.ceil((D.go - now) / 1000));
    else if (now - D.go < 700) txt = tr('count.go');
  }
  if (txt !== lastCount) {
    lastCount = txt;
    c.hidden = !txt;
    c.textContent = txt;
    if (txt && ss.displayMode !== 'MINIMIZED') sound.tone([txt === tr('count.go') ? 990 : 660], 0.1, 'square', 0.04);
  }
  heartBtn.hidden = !(canMove() || myDuel());
  const dz = dizzyLeft(ss.me.id);
  heartBtn.classList.toggle('tired', dz > 0 && !myDuel());
  heartBtn.firstChild.textContent = dz > 0 && !myDuel() ? '⚡' : '❤';
  heartBtn.lastChild.textContent = dz > 0 && !myDuel() ? `${(dz / 1000).toFixed(1)}s` : 'Space';
  renderSide();
  renderStairs();
  renderDuel();
}

// ---------------------------------------------------------------- static text + wiring
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.14 } }) : null;
if (music) music.play('theme');
const audioCtl = window.F4TAudio ? window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang }) : null;

function staticText() {
  document.documentElement.lang = I.lang;
  if (audioCtl) audioCtl.refresh();
  $('#lang-btn').textContent = `🌐 ${tr('lang.btn')}`;
  $('#lang-btn').title = tr('lang.title');
  $('#help-btn').title = tr('help.btn');
  $('#help-btn').setAttribute('aria-label', tr('help.btn'));
  heartBtn.title = tr('btn.heart');
  heartBtn.setAttribute('aria-label', tr('btn.heart'));
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
}
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  I.set(I.lang === 'vi' ? 'en' : 'vi');
  staticText();
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  mineKey = '';
  render();
});
$('#help-btn').addEventListener('click', () => setHelp(!helpOpen));
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  sound.click();
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});

setInterval(ownerTick, 25);
setInterval(() => {
  updateTimer();
  const here = ss.allIds();
  Object.keys(P).forEach(id => !here.includes(id) && delete P[id]);
  tags.forEach((f, id) => {
    if (!here.includes(id)) {
      f.remove();
      tags.delete(id);
    }
  });
}, 100);

window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  if (ss.isOwner()) loadOwner();
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (ss.started && ss.isOwner()) onLeave();
  else render();
});
window.addEventListener('free4talk:display-mode', e => {
  ss.displayMode = e.detail.data;
  sound.mute(ss.displayMode === 'MINIMIZED');
  if (music) music.mute(ss.displayMode === 'MINIMIZED');
  render();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (data.t === 'P') return onPos(from, data);
  if (ss.isOwner()) onOwner(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  if (ss.isOwner()) {
    lobbySim();
    push();
  } else toOwner({ t: 'HELLO' });
  render();
});

// local dev only: a handle for automated tests
if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__hp = {
    PROG,
    PERF,
    get viewFl() {
      return viewFl;
    },
    get follow() {
      return follow;
    },
    get S() {
      return S;
    },
    O,
    me,
    P,
    N,
    B,
    ss,
    D,
    get TK() {
      return TK;
    },
    get viewFl() {
      return viewFl;
    },
    trails,
    push,
    useStairs,
    tap,
    setHold: v => (holdKey = v),
    get shown() {
      return [...shown.keys()];
    },
  };

staticText();
render();
requestAnimationFrame(frame);
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '10px' } });
f4t.sendReady();

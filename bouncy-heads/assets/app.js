// Bouncy Heads — a Free4Talk External App. A side-on pixel stadium where big-headed players
// run, jump, head and kick a bouncy ball into the other goal. 1 v 1 or 2 v 2; the winners stay
// on and the next players in the queue take them on.
//
// Network (see docs/realtime-games.md): one browser, the host, runs the ball, the clock, the
// score and the queue. Every player owns their own body: they move it locally (with gravity)
// and send it to the host over UDP. The host bounces the ball off those bodies and broadcasts
// a world snapshot 20 times a second. Each player also simulates the ball locally, so headers
// and kicks react at once, and eases it back toward the host's ball.
// If the host leaves, the player with the smallest id carries the match on.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'bouncy-heads';
const GAME_NAME = 'Bouncy Heads';
const I = K.i18n(window.HEADS_I18N, 'bouncy-heads-lang');
const tr = (k, p) => I.tr(k, p);

// ---------------------------------------------------------------- the stadium (world pixels)
const W = 320;
const H = 180;
const GY = 156; // ground
const GW = 24; // goal depth (from the side wall)
const GT = 92; // crossbar height (y)
const HR = 12; // head radius
const FEET = 24; // from head centre to the soles
const BODY_R = 7;
const BR = 7; // ball radius
const P_SPEED = 2.4;
const P_ACC = 0.55;
const P_G = 0.36;
const JUMP = 6.7;
const B_G = 0.2;
const B_DAMP = 0.998;
const B_MAX = 10;
const E_GROUND = 0.72;
const E_WALL = 0.7;
const E_HEAD = 0.92;
const KICK_T = 14; // ticks a kick swing lasts
const STEP = 1000 / 60;
const SLACK = 16;
const SIDES = ['l', 'r'];
const SIDE = {
  l: { c: '#e43b44', d: '#8f1d2c', l: '#ff6b78', face: 1 },
  r: { c: '#3b5dc9', d: '#1d2b6b', l: '#73eff7', face: -1 },
};
const COLORS = ['#ffcd75', '#38b764', '#f77bb5', '#8b4fd1', '#73eff7', '#ef7d57', '#1a1c2c', '#f4f4f4', '#a7f070', '#8f563b'];
const SKINS = ['#f2c49b', '#e0a878', '#c68642', '#8d5524', '#ffdbac', '#d9a066'];
const GO_MS = 3000;
const KICKOFF_MS = 1800;
const GOAL_MS = 2400;
const OPTS = { size: [1, 2], time: [60, 90, 120], goals: [3, 5, 7] };
const MIN_X = GW + 8;
const MAX_X = W - GW - 8;

// ---------------------------------------------------------------- public state (host -> all, TCP)
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | END
  host: '',
  gid: 0,
  rs: 0,
  settings: { size: 1, time: 90, goals: 5 },
  col: {}, // id -> cap colour
  look: {}, // id -> hat they picked (cosmetic)
  queue: [], // everyone in the room, in the order they play
  watch: [], // who chose to only watch: never picked for a match
  side: {}, // id -> 'l' | 'r' for this match
  pl: [],
  score: { l: 0, r: 0 },
  goals: {}, // id -> goals this match
  wins: {}, // id -> matches won (this room)
  streak: {}, // id -> matches won in a row
  goal: null,
  win: '', // 'l' | 'r' | '' (draw)
};
const D = { clock: 0, freeze: 0 };

// ---------------------------------------------------------------- host side
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const nextHost = (skip = '') =>
  ss
    .allIds()
    .filter(id => id !== skip)
    .sort()[0] || '';
const HS = {
  ball: { x: W / 2, y: 50, vx: 0, vy: 0 },
  bodies: {},
  touch: ['', ''],
  clock: 0,
  freezeUntil: 0,
  resumeAt: 0,
  lastKick: {},
};
function push() {
  ss.broadcast({ t: 'STATE', s: S });
  applyState(S);
}
const SETTINGS_KEY = 'bouncy-heads-settings';
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
const sideOf = id => (S.phase === 'LOBBY' ? '' : S.side[id] || '');
// everyone gets a cap colour and a place in the queue
function ensureRoom() {
  const here = ss.allIds();
  const col = {};
  here.forEach(id => S.col[id] != null && (col[id] = S.col[id]));
  here.forEach(id => {
    if (col[id] != null) return;
    const used = new Set(Object.values(col));
    let c = COLORS.findIndex((_, i) => !used.has(i));
    if (c < 0) c = Object.keys(col).length % COLORS.length;
    col[id] = c;
  });
  const queue = S.queue.filter(id => here.includes(id));
  here.forEach(id => !queue.includes(id) && queue.push(id));
  S.col = col;
  S.queue = queue;
}
function becomeHost() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  loadSettings();
  ensureRoom();
  hostKickoff(0);
  push();
}
function takeover() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  const now = Date.now();
  HS.ball = { ...ball };
  HS.bodies = {};
  Object.entries(others).forEach(([id, p]) => (HS.bodies[id] = { x: p.x, y: p.y, vx: p.vx, vy: p.vy, kt: 0, at: now }));
  HS.clock = Math.max(0, D.clock - now);
  HS.freezeUntil = D.freeze;
  HS.resumeAt = S.goal ? now + 1500 : 0;
  ensureRoom();
  if (S.phase === 'PLAY' && sideEmpty()) return endMatch();
  push();
}
const sideEmpty = () => {
  const here = ss.allIds();
  return SIDES.some(t => !S.pl.some(id => here.includes(id) && S.side[id] === t));
};
const seen = new Set();
function hello() {
  ss.broadcast({ t: 'WHO' });
  setTimeout(() => !hostId && ss.isOwner() && becomeHost(), 1500);
  setTimeout(() => {
    if (hostId) return;
    const ownerHere = ss.isOwner() || ss.participants.some(p => p.role === 'OWNER');
    if (!ownerHere && nextHost() === ss.me.id) becomeHost();
  }, 2500);
  setTimeout(() => {
    if (hostId) return;
    const open = [...seen, ss.me.id].filter(id => ss.allIds().includes(id)).sort();
    if (open[0] === ss.me.id) becomeHost();
  }, 4500);
}
function onWho(from) {
  seen.add(from);
  if (amHost()) {
    ensureRoom();
    push();
    return;
  }
  if (from === hostId) {
    const next = nextHost(from);
    if (next === ss.me.id) takeover();
    else hostId = next;
  }
}

// where each player starts
function spotOf(id) {
  if (S.phase === 'LOBBY') {
    const list = S.queue.filter(x => ss.allIds().includes(x));
    const i = Math.max(0, list.indexOf(id));
    const n = Math.max(1, list.length);
    return { x: MIN_X + 20 + ((MAX_X - MIN_X - 40) * (i + 0.5)) / n, y: GY - FEET };
  }
  const t = S.side[id];
  if (!t) return null;
  const mates = S.pl.filter(x => S.side[x] === t);
  const i = Math.max(0, mates.indexOf(id));
  const dist = 70 + i * 40;
  return { x: t === 'l' ? W / 2 - dist : W / 2 + dist, y: GY - FEET };
}
function hostKickoff(freezeMs, toward = '') {
  S = { ...S, rs: S.rs + 1, goal: null };
  HS.ball = { x: W / 2, y: 46, vx: toward === 'l' ? -0.6 : toward === 'r' ? 0.6 : 0, vy: 0 };
  HS.touch = ['', ''];
  HS.freezeUntil = freezeMs ? Date.now() + freezeMs : 0;
  HS.resumeAt = 0;
  Object.keys(HS.bodies).forEach(id => {
    const s = spotOf(id);
    if (s) HS.bodies[id] = { ...HS.bodies[id], x: s.x, y: s.y, vx: 0, vy: 0, kt: 0 };
  });
}
// the next players: the winners stay on, the rest come from the front of the queue
function pickPlayers() {
  const here = ss.allIds();
  const n = S.settings.size;
  const w = S.watch || [];
  const q = S.queue.filter(id => here.includes(id) && !w.includes(id));
  if (q.length < 2) return null;
  const per = q.length >= n * 2 ? n : Math.floor(q.length / 2);
  const stay = S.win ? S.pl.filter(id => here.includes(id) && !w.includes(id) && S.side[id] === S.win).slice(0, per) : [];
  const side = {};
  stay.forEach(id => (side[id] = S.win));
  const fresh = q.filter(id => !stay.includes(id));
  const needOther = per;
  const needMine = per - stay.length;
  const mineSide = S.win || 'l';
  const otherSide = mineSide === 'l' ? 'r' : 'l';
  fresh.slice(0, needMine).forEach(id => (side[id] = mineSide));
  fresh.slice(needMine, needMine + needOther).forEach(id => (side[id] = otherSide));
  const pl = Object.keys(side);
  if (!SIDES.every(t => pl.some(id => side[id] === t))) return null;
  return { pl, side };
}
function startMatch() {
  ensureRoom();
  const pick = pickPlayers();
  if (!pick) return;
  // whoever plays now goes to the back of the queue (winners stay on regardless)
  const queue = S.queue.filter(id => !pick.pl.includes(id)).concat(S.queue.filter(id => pick.pl.includes(id)));
  S = { ...S, phase: 'PLAY', gid: ((Math.random() * 2 ** 31) | 0) + 1, pl: pick.pl, side: pick.side, queue, score: { l: 0, r: 0 }, goals: {}, win: '' };
  HS.clock = S.settings.time * 1000;
  hostKickoff(GO_MS);
  push();
}
function toLobby() {
  S = { ...S, phase: 'LOBBY', pl: [], side: {}, goal: null, win: '' };
  ensureRoom();
  hostKickoff(0);
  push();
}
function endMatch() {
  const { l, r } = S.score;
  const win = l > r ? 'l' : r > l ? 'r' : '';
  const wins = { ...S.wins };
  const streak = { ...S.streak };
  S.pl.forEach(id => {
    if (win && S.side[id] === win) {
      wins[id] = (wins[id] || 0) + 1;
      streak[id] = (streak[id] || 0) + 1;
    } else streak[id] = 0;
  });
  S = { ...S, phase: 'END', goal: null, win, wins, streak };
  HS.freezeUntil = 0;
  push();
}
function scored(t) {
  const [last] = HS.touch;
  const own = last && sideOf(last) && sideOf(last) !== t ? 1 : 0;
  if (S.phase === 'PLAY') {
    S = {
      ...S,
      score: { ...S.score, [t]: S.score[t] + 1 },
      goals: own || !last ? S.goals : { ...S.goals, [last]: (S.goals[last] || 0) + 1 },
      goal: { t, id: last || '', own },
    };
  } else S = { ...S, goal: { t, id: last || '', own, practice: 1 } };
  HS.resumeAt = Date.now() + (S.phase === 'PLAY' ? GOAL_MS : 1000);
  push();
}
function hostTick(now) {
  if (S.phase === 'END') return;
  if (HS.resumeAt && now >= HS.resumeAt) {
    if (S.phase === 'LOBBY') {
      HS.resumeAt = 0;
      HS.ball = { x: W / 2, y: 46, vx: 0, vy: 0 };
      HS.touch = ['', ''];
      S = { ...S, goal: null };
      push();
      return;
    }
    const conceded = S.goal ? (S.goal.t === 'l' ? 'r' : 'l') : '';
    if (S.score.l >= S.settings.goals || S.score.r >= S.settings.goals) return endMatch();
    hostKickoff(KICKOFF_MS, conceded);
    push();
    return;
  }
  if (S.phase !== 'PLAY') return;
  if (now >= HS.freezeUntil && !S.goal) {
    HS.clock -= STEP;
    if (HS.clock <= 0) {
      HS.clock = 0;
      endMatch();
    }
  }
}
function bodiesFor(now) {
  const list = [];
  const here = ss.allIds();
  Object.entries(HS.bodies).forEach(([id, p]) => {
    if (id === ss.me.id || !here.includes(id) || !canPlay(id)) return;
    const age = Math.min(6, (now - p.at) / STEP);
    list.push({ id, x: p.x + p.vx * age, y: Math.min(GY - FEET, p.y + p.vy * age), vx: p.vx, vy: p.vy, kt: p.kt, f: p.f });
  });
  if (canPlay(ss.me.id)) list.push({ id: ss.me.id, x: me.x, y: me.y, vx: me.vx, vy: me.vy, kt: me.kt, f: me.f });
  return list;
}
function hostBall(now) {
  if (now < HS.freezeUntil) return;
  const b = HS.ball;
  ballStep(b);
  bodiesFor(now).forEach(p => bodyBounce(b, p) && touched(p.id));
  if (!S.goal && !HS.resumeAt) {
    if (b.x + BR < GW && b.y > GT) scored('r');
    else if (b.x - BR > W - GW && b.y > GT) scored('l');
  }
}
function touched(id) {
  if (HS.touch[0] !== id) HS.touch = [id, HS.touch[0]];
}
function sendWorld(now) {
  const p = {};
  bodiesFor(now).forEach(q => {
    p[q.id] = [r1(q.x), r1(q.y), r2(q.vx), r2(q.vy), q.kt | 0, q.f || 1];
  });
  const b = HS.ball;
  const msg = { t: 'W', rs: S.rs, b: [r1(b.x), r1(b.y), r2(b.vx), r2(b.vy)], p, c: Math.round(HS.clock / 100), f: Math.max(0, Math.round((HS.freezeUntil - now) / 100)) };
  const to = ss.allIds().filter(id => id !== ss.me.id);
  if (to.length) f4t.sendUdpMessage(to, msg);
  onWorld(msg, true);
}
const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100;

function onLeave() {
  const here = ss.allIds();
  Object.keys(HS.bodies).forEach(id => !here.includes(id) && delete HS.bodies[id]);
  ensureRoom();
  if (S.phase === 'PLAY' && sideEmpty()) return endMatch();
  push();
}
function onHost(from, d) {
  const now = Date.now();
  switch (d.t) {
    case 'P': {
      if ((d.rs | 0) < S.rs || !canPlay(from)) return;
      const x = +d.x;
      const y = +d.y;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      HS.bodies[from] = { x, y, vx: +d.vx || 0, vy: +d.vy || 0, kt: d.kt | 0, f: d.f < 0 ? -1 : 1, at: now };
      break;
    }
    case 'K': {
      if (!canPlay(from) || now < HS.freezeUntil) return;
      if (now - (HS.lastKick[from] || 0) < 200) return;
      const x = +d.x;
      const y = +d.y;
      const f = d.f < 0 ? -1 : 1;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const foot = footOf({ x, y, f });
      const b = HS.ball;
      if (Math.hypot(b.x - foot.x, b.y - foot.y) > foot.r + BR + SLACK) return;
      HS.lastKick[from] = now;
      kickBall(b, f, +d.vx || 0);
      touched(from);
      break;
    }
    case 'SEAT': {
      // watch from the next match on; a match already running is not touched
      const on = !!d.watch;
      const w = (S.watch || []).filter(id => ss.allIds().includes(id) && id !== from);
      if (on === (S.watch || []).includes(from) && w.length === (S.watch || []).filter(id => id !== from).length) return;
      S.watch = on ? [...w, from] : w;
      push();
      break;
    }
    case 'BENCH': {
      // the room owner moves someone who is away to the watchers (from the next match on)
      const id = String(d.id || '');
      if (from !== ss.ownerId() || id === from || !ss.allIds().includes(id) || (S.watch || []).includes(id)) return;
      S.watch = [...(S.watch || []).filter(x => ss.allIds().includes(x)), id];
      push();
      ss.send(id, { t: 'BENCHED' });
      break;
    }
    case 'LOOK': {
      const l = d.l;
      if (!window.F4TProgress || !F4TProgress.valid(l) || (l && !F4TProgress.HATS[l])) return;
      if ((S.look || {})[from] === l) return;
      S.look = { ...(S.look || {}), [from]: l };
      push();
      break;
    }
    case 'COLOR': {
      const c = d.c | 0;
      if (c < 0 || c >= COLORS.length) return;
      if (Object.entries(S.col).some(([id, v]) => v === c && id !== from)) return;
      S.col = { ...S.col, [from]: c };
      push();
      break;
    }
    case 'SET': {
      if (from !== ss.me.id || S.phase === 'PLAY') return;
      const s = { ...S.settings };
      Object.keys(OPTS).forEach(k => d[k] != null && OPTS[k].includes(d[k]) && (s[k] = d[k]));
      S.settings = s;
      saveSettings();
      push();
      break;
    }
    case 'START':
      if (from === ss.me.id && S.phase !== 'PLAY') startMatch();
      break;
    case 'LOBBY':
      if (from === ss.me.id && S.phase !== 'LOBBY') toLobby();
      break;
    default:
  }
}
function toHost(data) {
  if (amHost()) onHost(ss.me.id, data);
  else if (hostId) ss.send(hostId, data);
}

// ---------------------------------------------------------------- physics shared by host and players
const footOf = p => ({ x: p.x + (p.f || 1) * 11, y: p.y + FEET - 6, r: 8 });
function kickBall(b, f, pvx) {
  b.vx = f * 6.2 + pvx * 0.4;
  b.vy = -4.6;
}
function clampBall(b) {
  const v = Math.hypot(b.vx, b.vy);
  if (v > B_MAX) {
    b.vx *= B_MAX / v;
    b.vy *= B_MAX / v;
  }
}
// gravity, the ground, the walls, the ceiling and both crossbars
function ballStep(b) {
  b.vy += B_G;
  b.vx *= B_DAMP;
  b.vy *= B_DAMP;
  clampBall(b);
  b.x += b.vx;
  b.y += b.vy;
  if (b.y > GY - BR) {
    b.y = GY - BR;
    b.vy = -Math.abs(b.vy) * E_GROUND;
    if (Math.abs(b.vy) < 0.9) b.vy = 0;
    b.vx *= 0.985;
  }
  if (b.y < BR) {
    b.y = BR;
    b.vy = Math.abs(b.vy) * E_WALL;
  }
  if (b.x < BR) {
    b.x = BR;
    b.vx = Math.abs(b.vx) * (b.y > GT ? 0.25 : E_WALL);
  }
  if (b.x > W - BR) {
    b.x = W - BR;
    b.vx = -Math.abs(b.vx) * (b.y > GT ? 0.25 : E_WALL);
  }
  barBounce(b, 0, GW);
  barBounce(b, W - GW, W);
}
// a crossbar is a thin box from x0 to x1 at height GT
function barBounce(b, x0, x1) {
  const cx = Math.max(x0, Math.min(x1, b.x));
  const cy = Math.max(GT - 2, Math.min(GT + 2, b.y));
  const dx = b.x - cx;
  const dy = b.y - cy;
  const d = Math.hypot(dx, dy);
  if (d >= BR || (!dx && !dy)) return false;
  const nx = dx / (d || 1);
  const ny = dy / (d || 1);
  b.x = cx + nx * BR;
  b.y = cy + ny * BR;
  const rv = b.vx * nx + b.vy * ny;
  if (rv < 0) {
    b.vx -= (1 + E_WALL) * rv * nx;
    b.vy -= (1 + E_WALL) * rv * ny;
  }
  return true;
}
// the ball against a player's head and body (players are not pushed by the ball)
function circleBounce(b, cx, cy, r, pvx, pvy, e) {
  const dx = b.x - cx;
  const dy = b.y - cy;
  const d = Math.hypot(dx, dy);
  const min = r + BR;
  if (!d || d >= min) return false;
  const nx = dx / d;
  const ny = dy / d;
  b.x = cx + nx * min;
  b.y = cy + ny * min;
  const rv = (b.vx - pvx) * nx + (b.vy - pvy) * ny;
  if (rv < 0) {
    b.vx -= (1 + e) * rv * nx;
    b.vy -= (1 + e) * rv * ny;
  }
  clampBall(b);
  return true;
}
function bodyBounce(b, p) {
  const head = circleBounce(b, p.x, p.y, HR, p.vx, p.vy, E_HEAD);
  const body = circleBounce(b, p.x, p.y + 16, BODY_R, p.vx, p.vy, 0.5);
  return head || body;
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PR = window.F4TProgress.create({
  key: 'bouncy-heads-me',
  lookKey: 'bouncy-heads-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, goals: 0, best: 0, clean: 0, streak: 0, last: '' },
  badges: [
    { id: 'goal1', icon: '⚽', need: ['goals', 1], name: ['First goal', 'Bàn đầu tiên'], how: ['Score a goal in a match', 'Ghi 1 bàn trong trận'] },
    { id: 'g5', icon: '🎮', need: ['g', 5], name: ['Regular', 'Quen sân'], how: ['Play 5 matches', 'Chơi 5 trận'] },
    { id: 'w1', icon: '🥇', need: ['w', 1], name: ['First win', 'Trận thắng đầu'], how: ['Win a match', 'Thắng 1 trận'] },
    { id: 'hat3', icon: '🎯', need: ['best', 3], name: ['Hat-trick', 'Hat-trick'], how: ['Score 3 goals in one match', 'Ghi 3 bàn trong 1 trận'] },
    { id: 'clean', icon: '🧱', need: ['clean', 1], name: ['Brick wall', 'Bức tường'], how: ['Win without letting in a goal', 'Thắng mà không thủng lưới'] },
    { id: 'king', icon: '👑', need: ['streak', 3], name: ['King of the hill', 'Vua sân cỏ'], how: ['Win 3 matches in a row', 'Thắng 3 trận liên tiếp'] },
    { id: 'goals25', icon: '💥', need: ['goals', 25], name: ['Goal machine', 'Máy ghi bàn'], how: ['Score 25 goals', 'Ghi tổng 25 bàn'] },
    { id: 'w10', icon: '🏆', need: ['w', 10], name: ['Champion', 'Nhà vô địch'], how: ['Win 10 matches', 'Thắng 10 trận'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'goal1' },
    { id: 'party', badge: 'g5' },
    { id: 'propeller', badge: 'w1' },
    { id: 'top', badge: 'hat3' },
    { id: 'cowboy', badge: 'clean' },
    { id: 'viking', badge: 'goals25' },
    { id: 'crown', badge: 'king' },
    { id: 'wizard', badge: 'w10' },
  ],
  onLook: l => toHost({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.over = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} trận · ${r.w} thắng · ${r.goals} bàn` : `${r.g} played · ${r.w} won · ${r.goals} goals`) : ''),
});
let lookSent = 0;
function syncLook() {
  if (!hostId || !ss.me.id || (S.look || {})[ss.me.id] === PR.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toHost({ t: 'LOOK', l: PR.look });
}
function countMatch() {
  const t = S.side[ss.me.id];
  if (!t || !S.pl.includes(ss.me.id) || PR.rec.last === String(S.gid)) return;
  const won = S.win === t;
  const mine = S.goals[ss.me.id] || 0;
  const against = S.score[t === 'l' ? 'r' : 'l'];
  const streak = S.streak[ss.me.id] || 0;
  PR.set({
    last: String(S.gid),
    g: PR.rec.g + 1,
    w: PR.rec.w + (won ? 1 : 0),
    goals: PR.rec.goals + mine,
    best: Math.max(PR.rec.best, mine),
    clean: PR.rec.clean + (won && !against ? 1 : 0),
    streak: Math.max(PR.rec.streak, streak),
  }, true);
}

// ---------------------------------------------------------------- client state
const me = { x: W / 2 - 60, y: GY - FEET, vx: 0, vy: 0, f: 1, kt: 0, kicked: false, ground: true, anim: 0 };
const others = {};
let ball = { x: W / 2, y: 46, vx: 0, vy: 0 };
let ballT = null;
let trustUntil = 0;
function canPlay(id) {
  if (S.phase === 'LOBBY') return ss.allIds().includes(id);
  if (S.phase === 'PLAY') return S.pl.includes(id);
  return false;
}
const isWatching = () => ss.started && S.phase === 'PLAY' && !S.pl.includes(ss.me.id);
function toSpot() {
  const s = spotOf(ss.me.id);
  if (s) Object.assign(me, { x: s.x, y: s.y, vx: 0, vy: 0, kt: 0 });
  me.f = sideOf(ss.me.id) === 'r' ? -1 : 1;
  ball = { x: W / 2, y: 46, vx: 0, vy: 0 };
  ballT = null;
  Object.values(others).forEach(p => {
    p.x = p.tx;
    p.y = p.ty;
  });
}
let prev = { phase: '', rs: -1, goalKey: '', host: '' };
function applyState(s) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  if (S.rs !== prev.rs) toSpot();
  const gk = S.goal ? `${S.rs}|${S.goal.t}|${S.goal.id}` : '';
  if (gk && gk !== prev.goalKey) {
    const mine = sideOf(ss.me.id) === S.goal.t;
    if (!S.goal.practice) {
      sound.tone(mine || !sideOf(ss.me.id) ? [523, 659, 784, 1046] : [392, 330, 262], 0.14, 'triangle', 0.06);
      if (S.goal.id === ss.me.id && !S.goal.own) K.confetti(50);
    } else sound.tone([660, 880], 0.08, 'triangle', 0.04);
  }
  if (S.phase === 'PLAY' && prev.phase !== 'PLAY') {
    whistle(1);
    PR.clearFresh();
  }
  if (S.phase === 'END' && prev.phase === 'PLAY') {
    whistle(3);
    countMatch();
    const t = S.side[ss.me.id];
    if (t && S.pl.includes(ss.me.id) && S.win === t) {
      sound.win();
      K.confetti(90);
    }
  }
  if (prev.host && S.host !== prev.host && S.phase === 'PLAY') K.toast(tr(S.host === ss.me.id ? 'toast.youHost' : 'toast.newHost'), 'info');
  prev = { phase: S.phase, rs: S.rs, goalKey: gk, host: S.host };
  syncLook();
  syncSeat();
  render();
}
// play / watch: remembered here and told to whoever hosts
const WATCH_KEY = 'heads-watch';
let wantWatch = (() => {
  try {
    return localStorage.getItem(WATCH_KEY) === '1';
  } catch (err) {
    return false;
  }
})();
let seatSent = 0;
const watchingMe = () => (S.watch || []).includes(ss.me.id);
function setWant(on) {
  wantWatch = on;
  try {
    localStorage.setItem(WATCH_KEY, on ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
  seatSent = Date.now();
  toHost({ t: 'SEAT', watch: on });
}
function syncSeat() {
  if (!hostId || !ss.me.id || wantWatch === watchingMe() || Date.now() - seatSent < 2500) return;
  seatSent = Date.now();
  toHost({ t: 'SEAT', watch: wantWatch });
}
const watchBtn = () => btn(watchingMe() ? 'go small' : 'ghost small', tr(watchingMe() ? 'watch.play' : 'watch.watch'), () => setWant(!watchingMe()));
// the room owner can move a player who is away (but still counted in) to the watchers
const canBench = id => ss.isOwner() && id !== ss.me.id && ss.allIds().includes(id) && !(S.watch || []).includes(id);
function benchBtn(id) {
  const b = el('button', 'pl-bench', '👁');
  b.type = 'button';
  b.title = tr('bench.title');
  b.setAttribute('aria-label', b.title);
  b.onclick = e => {
    e.stopPropagation();
    sound.click();
    askBench(id);
  };
  return b;
}
// a mis-tap would bench someone who is playing, so ask first
function askBench(id) {
  const who = el('div', 'ask-who');
  who.append(K.nameFrame(f4t, id, { fontSize: '15px', textAlign: 'center' }));
  K.confirm({ title: tr('bench.ask'), body: who, text: tr('bench.askText'), yes: tr('bench.yes'), no: tr('bench.no'), onYes: () => toHost({ t: 'BENCH', id }) });
}
// I was moved to the watchers: remember it like my own choice, and say so
function benched() {
  if (wantWatch && watchingMe()) return;
  setWant(true);
  K.toast(tr('bench.you'), 'info');
}
function onClient(from, d) {
  if (d.t === 'STATE') {
    if (!d.s || (from !== hostId && from !== d.s.host && from !== ss.me.id)) return;
    hostId = d.s.host || from;
    applyState(d.s);
  } else if (d.t === 'BENCHED' && (from === hostId || from === ss.me.id)) benched();
}
function onWorld(d, local = false) {
  if (!d || (d.rs | 0) < S.rs) return;
  const now = Date.now();
  if (d.c != null) D.clock = now + d.c * 100;
  D.freeze = d.f ? now + d.f * 100 : 0;
  if (!local && Array.isArray(d.b)) ballT = { x: +d.b[0], y: +d.b[1], vx: +d.b[2], vy: +d.b[3], at: now };
  const seenIds = new Set();
  Object.entries(d.p || {}).forEach(([id, a]) => {
    if (id === ss.me.id || !Array.isArray(a)) return;
    seenIds.add(id);
    let p = others[id];
    if (!p) p = others[id] = { x: +a[0], y: +a[1], vx: 0, vy: 0, tx: +a[0], ty: +a[1], kt: 0, f: 1, at: now, anim: 0 };
    p.tx = +a[0];
    p.ty = +a[1];
    p.vx = +a[2];
    p.vy = +a[3];
    p.kt = a[4] | 0;
    p.f = a[5] < 0 ? -1 : 1;
    p.at = now;
  });
  Object.keys(others).forEach(id => !seenIds.has(id) && delete others[id]);
}

// ---------------------------------------------------------------- input
const held = new Set();
const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u' };
const KICK_KEYS = ['Space', 'KeyX', 'KeyJ', 'KeyK', 'Enter', 'NumpadEnter'];
let kickPress = false;
let jumpPress = false;
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = KEYMAP[e.code];
  if (k) {
    e.preventDefault();
    if (k === 'u' && !e.repeat) jumpPress = true;
    held.add(k);
    return;
  }
  if (e.key === 'Escape') {
    if (helpOpen) setHelp(false);
    return;
  }
  if (KICK_KEYS.includes(e.code) && !(e.target && e.target.tagName === 'BUTTON' && !e.target.classList.contains('act'))) {
    e.preventDefault();
    if (!e.repeat) kickPress = true;
  }
});
window.addEventListener('keyup', e => {
  const k = KEYMAP[e.code];
  if (k) held.delete(k);
});
window.addEventListener('blur', () => held.clear());
const touchHeld = new Set();
function holdBtn(id, key, onPress) {
  const b = $(id);
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    if (key) touchHeld.add(key);
    if (onPress) onPress();
    try {
      b.setPointerCapture(e.pointerId);
    } catch (err) {
      /* fine */
    }
  });
  const up = () => key && touchHeld.delete(key);
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(ev => b.addEventListener(ev, up));
}
holdBtn('#b-left', 'l');
holdBtn('#b-right', 'r');
holdBtn('#b-jump', '', () => (jumpPress = true));
holdBtn('#b-kick', '', () => (kickPress = true));
const view = $('#view');
view.addEventListener('contextmenu', e => e.preventDefault());

// ---------------------------------------------------------------- the fixed-step loop
let acc = 0;
let lastTick = performance.now();
let nStep = 0;
let lastSent = 0;
let sentKey = '';
function loop() {
  const t = performance.now();
  acc = Math.min(acc + (t - lastTick), STEP * 6);
  lastTick = t;
  while (acc >= STEP) {
    simStep();
    acc -= STEP;
  }
}
setInterval(loop, 8);
function simStep() {
  if (!ss.started) return;
  nStep++;
  const now = Date.now();
  const frozen = now < D.freeze || (amHost() && now < HS.freezeUntil);
  const playing = canPlay(ss.me.id) && S.phase !== 'END';
  // my body: run, jump, kick
  const dir = (held.has('r') || touchHeld.has('r') ? 1 : 0) - (held.has('l') || touchHeld.has('l') ? 1 : 0);
  const want = playing && !frozen ? dir * P_SPEED : 0;
  me.vx += Math.max(-P_ACC, Math.min(P_ACC, want - me.vx));
  if (dir && S.phase === 'LOBBY') me.f = dir;
  if (S.phase === 'PLAY') me.f = sideOf(ss.me.id) === 'r' ? -1 : 1;
  if (jumpPress && playing && !frozen && me.ground) {
    me.vy = -JUMP;
    me.ground = false;
    sound.tone([330, 520], 0.05, 'square', 0.03);
  }
  jumpPress = false;
  if (kickPress && playing && !frozen && !me.kt) {
    me.kt = KICK_T;
    me.kicked = false;
  }
  kickPress = false;
  me.vy += P_G;
  me.x += me.vx;
  me.y += me.vy;
  me.ground = false;
  if (me.y >= GY - FEET) {
    me.y = GY - FEET;
    me.vy = 0;
    me.ground = true;
  }
  me.x = Math.max(MIN_X, Math.min(MAX_X, me.x));
  if (me.kt) me.kt--;
  if (me.vx) me.anim += Math.abs(me.vx) * 0.08;
  // others
  Object.values(others).forEach(p => {
    const age = Math.min(6, (now - p.at) / STEP);
    const tx = p.tx + p.vx * age;
    const ty = Math.min(GY - FEET, p.ty + p.vy * age + 0.5 * P_G * age * age * (p.ty < GY - FEET - 0.5 ? 1 : 0));
    if (Math.hypot(tx - p.x, ty - p.y) > 40) {
      p.x = tx;
      p.y = ty;
    } else {
      p.x += (tx - p.x) * 0.4;
      p.y += (ty - p.y) * 0.4;
    }
    if (Math.abs(p.vx) > 0.2) p.anim += Math.abs(p.vx) * 0.08;
    if (p.kt > 0) p.kt--;
  });
  // bump into other players; land on their heads
  if (playing) {
    Object.entries(others).forEach(([id, p]) => {
      if (!canPlay(id)) return;
      const dx = me.x - p.x;
      const dy = me.y - p.y;
      if (Math.abs(dx) >= HR * 2 - 2 || Math.abs(dy) >= FEET + HR - 2) return;
      if (dy < -HR - 4 && me.vy >= 0) {
        me.y = p.y - (FEET + HR - 2);
        me.vy = 0;
        me.ground = true;
      } else {
        me.x = p.x + Math.sign(dx || me.f) * (HR * 2 - 2);
        me.x = Math.max(MIN_X, Math.min(MAX_X, me.x));
        if ((me.vx - p.vx) * Math.sign(dx || 1) < 0) me.vx = p.vx * 0.5;
      }
    });
  }
  const kickLive = me.kt > KICK_T - 9 && me.kt < KICK_T - 1 && !me.kicked;
  if (amHost()) {
    hostTick(now);
    if (playing && kickLive && !frozen) tryKick(HS.ball, now, true);
    hostBall(now);
    ball = HS.ball;
    if (nStep % 3 === 0) sendWorld(now);
  } else {
    clientBall(now, frozen, playing, kickLive);
    netSend(now);
  }
}
function tryKick(b, now, host) {
  const foot = footOf(me);
  if (Math.hypot(b.x - foot.x, b.y - foot.y) > foot.r + BR) return false;
  kickBall(b, me.f, me.vx);
  me.kicked = true;
  sound.tone([170, 100], 0.06, 'square', 0.07);
  if (host) touched(ss.me.id);
  else {
    trustUntil = now + 320;
    toHost({ t: 'K', x: r1(me.x), y: r1(me.y), f: me.f, vx: r2(me.vx) });
  }
  return true;
}
function clientBall(now, frozen, playing, kickLive) {
  const b = ball;
  if (!frozen) {
    ballStep(b);
    Object.entries(others).forEach(([id, p]) => canPlay(id) && bodyBounce(b, p));
    if (playing && bodyBounce(b, me)) trustUntil = now + 160;
    if (playing && kickLive) tryKick(b, now, false);
  }
  if (ballT) {
    // run the host's ball forward to "now" with the same physics (no players)
    const steps = Math.min(8, Math.round((now - ballT.at) / STEP) + 3);
    const t = { ...ballT };
    for (let i = 0; i < steps; i++) ballStep(t);
    const err = Math.hypot(t.x - b.x, t.y - b.y);
    if (err > 44 || frozen) {
      Object.assign(b, frozen ? { x: ballT.x, y: ballT.y, vx: ballT.vx, vy: ballT.vy } : { x: t.x, y: t.y, vx: t.vx, vy: t.vy });
    } else if (now > trustUntil) {
      const k = err > 10 ? 0.25 : 0.1;
      b.x += (t.x - b.x) * k;
      b.y += (t.y - b.y) * k;
      b.vx += (t.vx - b.vx) * k;
      b.vy += (t.vy - b.vy) * k;
    }
  }
}
function netSend(now) {
  if (!canPlay(ss.me.id) || !hostId) return;
  const key = `${r1(me.x)},${r1(me.y)},${me.kt > 0 ? 1 : 0},${me.f}`;
  const moving = key !== sentKey;
  if (now - lastSent < (moving ? 50 : 250)) return;
  lastSent = now;
  sentKey = key;
  f4t.sendUdpMessage([hostId], { t: 'P', rs: S.rs, x: r1(me.x), y: r1(me.y), vx: r2(me.vx), vy: r2(me.vy), kt: me.kt, f: me.f });
}

// ---------------------------------------------------------------- drawing
const g = view.getContext('2d');
const off = document.createElement('canvas');
off.width = W;
off.height = H;
const o = off.getContext('2d');
let dpr = 1;
let sc = 2;
let ox = 0;
let oy = 0;
// performance: the canvas never holds more than PERF.budget pixels (CSS scales it up,
// pixelated), and a machine that cannot keep up (frames over 24 ms for 2 seconds) switches to
// a smaller canvas and draws every other frame
const PERF = { budget: 1.4e6, cap: 2, slow: false, ema: 16, last: 0, n: 0, odd: false };
function perfFrame(t) {
  if (PERF.last) {
    PERF.ema = PERF.ema * 0.95 + Math.min(100, t - PERF.last) * 0.05;
    if (PERF.ema <= 24) PERF.n = 0;
    else if (!PERF.n) PERF.n = t;
    if (!PERF.slow && PERF.n && t - PERF.n > 2000) {
      PERF.slow = true;
      PERF.cap = 1;
      PERF.budget = 0.6e6;
      resize();
    }
  }
  PERF.last = t;
  PERF.odd = !PERF.odd;
  // skip every other frame only while frames come fast (a 30 Hz screen draws them all)
  return !PERF.slow || PERF.ema > 26 || PERF.odd;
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
  sc = Math.min(w / W, h / H);
  if (sc >= 2) sc = Math.floor(sc * 2) / 2;
  ox = Math.floor((w - W * sc) / 2);
  oy = Math.floor((h - H * sc) / 2);
}
new ResizeObserver(resize).observe(view);
const stageEl = $('#stage');
new ResizeObserver(() => {
  const r = stageEl.getBoundingClientRect();
  const wide = r.width / Math.max(1, r.height) > (W / H) * 1.15;
  stageEl.classList.toggle('wide', wide);
  stageEl.classList.toggle('tall', !wide);
}).observe(stageEl);

// the stadium never changes (the crowd has two frames)
function makeStadium(frame) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const p = c.getContext('2d');
  const sky = p.createLinearGradient(0, 0, 0, 90);
  sky.addColorStop(0, '#1a1c2c');
  sky.addColorStop(1, '#29366f');
  p.fillStyle = sky;
  p.fillRect(0, 0, W, H);
  // stars
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 40; i++) {
    p.fillStyle = rnd() < 0.3 ? '#73eff7' : '#f4f4f4';
    p.fillRect((rnd() * W) | 0, (rnd() * 34) | 0, 1, 1);
  }
  // floodlights
  [40, W - 40].forEach(x => {
    p.fillStyle = '#333c57';
    p.fillRect(x - 1, 8, 2, 44);
    p.fillStyle = '#f4f4f4';
    p.fillRect(x - 8, 4, 16, 5);
    p.fillStyle = 'rgba(255,205,117,0.12)';
    p.beginPath();
    p.moveTo(x - 8, 9);
    p.lineTo(x + 8, 9);
    p.lineTo(x + 40, 100);
    p.lineTo(x - 40, 100);
    p.fill();
  });
  // stands
  for (let row = 0; row < 7; row++) {
    const y = 40 + row * 7;
    p.fillStyle = row % 2 ? '#333c57' : '#29366f';
    p.fillRect(0, y, W, 7);
    for (let x = 2; x < W; x += 5) {
      const s = (x * 31 + row * 17) % 7;
      if (s === 0) continue;
      const cols = ['#e43b44', '#3b5dc9', '#ffcd75', '#f4f4f4', '#38b764', '#f77bb5', '#ef7d57'];
      const up = frame && (x + row) % 3 === 0 ? -1 : 0;
      p.fillStyle = ['#f2c49b', '#c68642', '#e0a878', '#8d5524'][(x + row) % 4];
      p.fillRect(x, y + 1 + up, 3, 2);
      p.fillStyle = cols[(x * 7 + row * 3) % cols.length];
      p.fillRect(x, y + 3 + up, 3, 4);
    }
  }
  // advertising boards
  p.fillStyle = '#1a1c2c';
  p.fillRect(0, 89, W, 12);
  const ads = ['BOUNCY HEADS', 'FREE4TALK', 'GOAL!', 'BOUNCY HEADS'];
  p.font = 'bold 8px monospace';
  p.textBaseline = 'middle';
  ads.forEach((t, i) => {
    const x = 10 + i * 80;
    p.fillStyle = ['#e43b44', '#38b764', '#3b5dc9', '#ef7d57'][i];
    p.fillRect(x - 4, 90, 72, 10);
    p.fillStyle = '#f4f4f4';
    p.fillText(t, x, 95.5);
  });
  // grass
  for (let i = 0; i < 10; i++) {
    p.fillStyle = i % 2 ? '#38a058' : '#2f8a4c';
    p.fillRect(i * 32, 101, 32, GY - 101);
  }
  p.fillStyle = 'rgba(232,245,232,0.7)';
  p.fillRect(W / 2 - 1, 101, 2, GY - 101);
  p.fillRect(0, 101, W, 1);
  p.fillStyle = '#257040';
  p.fillRect(0, GY, W, H - GY);
  p.fillStyle = '#1e5a3a';
  for (let x = 0; x < W; x += 4) p.fillRect(x, GY + 2 + ((x / 4) % 3), 2, 1);
  return c;
}
const stadium = [makeStadium(0), makeStadium(1)];
function drawGoal(x0, side) {
  const T = SIDE[side];
  const left = side === 'l';
  // net
  o.fillStyle = 'rgba(16,18,30,0.45)';
  o.fillRect(x0, GT, GW, GY - GT);
  o.fillStyle = 'rgba(244,244,244,0.35)';
  for (let y = GT + 4; y < GY; y += 5) o.fillRect(x0, y, GW, 1);
  for (let x = x0 + 3; x < x0 + GW; x += 5) o.fillRect(x, GT, 1, GY - GT);
  // crossbar + post
  o.fillStyle = '#f4f4f4';
  o.fillRect(x0, GT - 2, GW, 4);
  const px = left ? x0 + GW - 3 : x0;
  o.fillRect(px, GT - 2, 3, GY - GT + 2);
  o.fillStyle = T.c;
  o.fillRect(left ? x0 : x0 + GW - 4, GT - 2, 4, 4);
}
// a big-headed player, drawn from shapes on the small canvas
function skinOf(id) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return SKINS[Math.abs(h) % SKINS.length];
}
function drawPlayer(id, x, y, f, kt, anim, airborne, isMe) {
  const side = sideOf(id);
  const jersey = side ? SIDE[side].c : COLORS[S.col[id] ?? 0];
  const jerseyD = side ? SIDE[side].d : '#1a1c2c';
  const cap = COLORS[S.col[id] ?? 0];
  const X = Math.round(x);
  const Y = Math.round(y);
  // shadow
  o.fillStyle = 'rgba(0,0,0,0.3)';
  const sh = Math.max(4, 11 - (GY - FEET - y) / 6);
  o.fillRect(X - sh, GY - 1, sh * 2, 2);
  // legs + shoes
  const step = airborne ? 0 : Math.sin(anim * 3) * 2;
  const swing = kt ? Math.sin(((KICK_T - kt) / KICK_T) * Math.PI) : 0;
  o.fillStyle = '#1a1c2c';
  o.fillRect(X - 4 - f * step, Y + 18, 3, 4);
  o.fillRect(X + 1 + f * step, Y + 18, 3, 4);
  o.fillStyle = '#f4f4f4';
  o.fillRect(X - 6 - f * step, Y + 21, 5, 3);
  // kicking foot swings forward and up
  const fx = X + f * (2 + swing * 9);
  const fy = Y + 21 - swing * 6;
  o.fillStyle = '#1a1c2c';
  o.fillRect(Math.round(fx) - 2, Math.round(fy) - 3, 3, 4);
  o.fillStyle = kt ? '#ffcd75' : '#f4f4f4';
  o.fillRect(Math.round(fx) - (f > 0 ? 1 : 4), Math.round(fy), 5, 3);
  // body
  o.fillStyle = jersey;
  o.fillRect(X - 6, Y + 9, 12, 10);
  o.fillStyle = jerseyD;
  o.fillRect(X - 6, Y + 16, 12, 3);
  // head
  o.fillStyle = '#1a1c2c';
  o.beginPath();
  o.arc(X, Y, HR + 1, 0, Math.PI * 2);
  o.fill();
  o.fillStyle = skinOf(id);
  o.beginPath();
  o.arc(X, Y, HR, 0, Math.PI * 2);
  o.fill();
  // hair in the cap colour, and the hat they picked (or a cap with a peak toward where they face)
  const look = (S.look || {})[id];
  o.fillStyle = cap;
  o.beginPath();
  o.arc(X, Y - 1, HR, Math.PI, Math.PI * 2);
  o.fill();
  if (look && window.F4TProgress.HATS[look]) window.F4TProgress.drawHat(o, look, X, Y - 5, 2, f < 0);
  else {
    o.fillRect(f > 0 ? X : X - HR - 5, Y - 3, HR + 5, 3);
    o.fillStyle = 'rgba(0,0,0,0.25)';
    o.fillRect(f > 0 ? X : X - HR - 5, Y - 1, HR + 5, 1);
  }
  // eye looking at the ball
  const ex = X + f * 5;
  const ey = Y + 2;
  o.fillStyle = '#f4f4f4';
  o.fillRect(ex - 3, ey - 2, 6, 5);
  const lx = Math.max(-1, Math.min(1, Math.round((ball.x - ex) / 30)));
  const ly = Math.max(-1, Math.min(1, Math.round((ball.y - ey) / 30)));
  o.fillStyle = '#1a1c2c';
  o.fillRect(ex - 1 + lx, ey - 1 + ly, 2, 3);
  if (kt) o.fillRect(ex - 3, ey - 4, 6, 1); // determined brow
  // mouth
  o.fillStyle = '#5d275d';
  if (airborne || kt) o.fillRect(X + f * 6 - 1, Y + 7, 3, 3);
  else o.fillRect(X + f * 4 - 1, Y + 8, 4, 1);
  if (isMe) {
    o.fillStyle = '#ffcd75';
    o.beginPath();
    o.moveTo(X - 3, Y - HR - 7);
    o.lineTo(X + 3, Y - HR - 7);
    o.lineTo(X, Y - HR - 3);
    o.fill();
  }
}
function drawBall(b, t) {
  const X = Math.round(b.x);
  const Y = Math.round(b.y);
  o.fillStyle = 'rgba(0,0,0,0.3)';
  const sh = Math.max(2, 7 - (GY - b.y) / 10);
  o.fillRect(X - sh, GY - 1, sh * 2, 2);
  o.fillStyle = '#1a1c2c';
  o.beginPath();
  o.arc(X, Y, BR + 1, 0, Math.PI * 2);
  o.fill();
  o.fillStyle = '#f4f4f4';
  o.beginPath();
  o.arc(X, Y, BR, 0, Math.PI * 2);
  o.fill();
  // spinning patches
  const a = (b.x / BR) % (Math.PI * 2);
  o.fillStyle = '#1a1c2c';
  for (let i = 0; i < 3; i++) {
    const ang = a + (i * Math.PI * 2) / 3;
    o.fillRect(Math.round(X + Math.cos(ang) * 3.5) - 1, Math.round(Y + Math.sin(ang) * 3.5) - 1, 3, 3);
  }
}
const shownTags = new Map();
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
  requestAnimationFrame(draw);
  if (!view.width || !perfFrame(t)) return;
  const now = Date.now();
  o.drawImage(stadium[Math.floor(t / 400) % 2], 0, 0);
  drawGoal(0, 'l');
  drawGoal(W - GW, 'r');
  shownTags.clear();
  const list = [];
  Object.entries(others).forEach(([id, p]) => canPlay(id) && list.push({ id, x: p.x, y: p.y, f: p.f, kt: p.kt, anim: p.anim, air: p.y < GY - FEET - 0.5 }));
  if (canPlay(ss.me.id)) list.push({ id: ss.me.id, x: me.x, y: me.y, f: me.f, kt: me.kt, anim: me.anim, air: !me.ground, me: true });
  list.forEach(p => safely(o, () => {
    drawPlayer(p.id, p.x, p.y, p.f, p.kt, p.anim, p.air, p.me);
    shownTags.set(p.id, { x: p.x, y: p.y - HR - (p.me ? 9 : 2) });
  }));
  drawBall(ball, t);
  if (now < D.freeze && S.phase === 'PLAY') {
    o.fillStyle = 'rgba(255,205,117,0.5)';
    o.fillRect(W / 2 - 1, 0, 2, 40);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#1a1c2c';
  g.fillRect(0, 0, view.width, view.height);
  g.drawImage(off, ox, oy, W * sc, H * sc);
  placeTags();
}
const tags = new Map();
function tagFor(id) {
  if (tags.has(id)) return tags.get(id);
  const f = K.nameFrame(f4t, id, { fontSize: '11px', color: '#f4f4f4', textAlign: 'center', textShadow: '1px 1px 0 #1a1c2c, -1px 1px 0 #1a1c2c, 1px -1px 0 #1a1c2c, -1px -1px 0 #1a1c2c' });
  f.classList.add('tag');
  $('#tags').append(f);
  tags.set(id, f);
  return f;
}
function placeTags() {
  shownTags.forEach((_, id) => tagFor(id));
  tags.forEach((f, id) => {
    const s = shownTags.get(id);
    if (!s) {
      if (f.style.visibility !== 'hidden') f.style.visibility = 'hidden';
      return;
    }
    if (f.style.visibility !== 'visible') f.style.visibility = 'visible';
    const x = (ox + s.x * sc) / dpr;
    const y = (oy + s.y * sc) / dpr;
    const tf = `translate(${Math.round(x - 70)}px, ${Math.round(y - 17)}px)`;
    if (f.style.transform !== tf) f.style.transform = tf;
  });
}
function whistle(n) {
  const seq = [];
  for (let i = 0; i < n; i++) seq.push(2100, 2300);
  sound.tone(seq, 0.07, 'sine', 0.045);
}

// ---------------------------------------------------------------- DOM pictures: a little head
const urls = {};
function headImg(id) {
  const look = (S.look || {})[id] || '';
  const key = `${S.col[id] ?? 0}|${skinOf(id)}|${look}`;
  if (!urls[key]) {
    const c = document.createElement('canvas');
    c.width = 24;
    c.height = 24;
    const p = c.getContext('2d');
    p.fillStyle = '#1a1c2c';
    p.beginPath();
    p.arc(12, 12, 11, 0, Math.PI * 2);
    p.fill();
    p.fillStyle = skinOf(id);
    p.beginPath();
    p.arc(12, 12, 10, 0, Math.PI * 2);
    p.fill();
    p.fillStyle = COLORS[S.col[id] ?? 0];
    p.beginPath();
    p.arc(12, 11, 10, Math.PI, Math.PI * 2);
    p.fill();
    p.fillRect(12, 9, 11, 3);
    p.fillStyle = '#f4f4f4';
    p.fillRect(14, 12, 5, 4);
    p.fillStyle = '#1a1c2c';
    p.fillRect(16, 13, 2, 2);
    if (look) window.F4TProgress.drawHat(p, look, 12, 8, 2);
    urls[key] = c.toDataURL();
  }
  const img = el('img', 'blob');
  img.src = urls[key];
  img.alt = '';
  img.draggable = false;
  return img;
}
function who(id, size = '14px', extra = {}) {
  const s = el('span', 'who');
  s.append(headImg(id), K.nameFrame(f4t, id, { fontSize: size, ...extra }));
  return s;
}

// ---------------------------------------------------------------- render (DOM)
const keysR = { head: '', side: '', lobby: '', hud: '', banner: '', over: '' };
let helpOpen = false;
let lobbyOpen = true;
let showSet = false;
function render() {
  document.body.classList.toggle('mini', ss.displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  renderHead();
  renderSide();
  renderLobby();
  renderHud();
  renderBanner();
  renderOverlay();
  updateTimer();
}
function renderHead() {
  const k = [I.lang, S.phase, S.score.l, S.score.r, isWatching()].join('|');
  if (k === keysR.head) return;
  keysR.head = k;
  let txt = tr(`phase.${S.phase}`);
  let cls = '';
  if (S.phase === 'PLAY' && isWatching()) {
    txt = tr('role.watch');
    cls = 'watch';
  }
  $('#phase').replaceChildren(el('b', cls, txt));
  const h = $('#headline');
  h.replaceChildren();
  if (S.phase === 'LOBBY') {
    h.append(el('span', 'title', 'BOUNCY HEADS'));
    return;
  }
  const sb = el('div', 'scorebar');
  sb.append(el('b', 'sb-n l num', String(S.score.l)), el('i', null, '–'), el('b', 'sb-n r num', String(S.score.r)), el('span', 'sb-t', tr('head.first', { n: S.settings.goals })));
  h.append(sb);
}
function renderSide() {
  const here = ss.allIds();
  const k = [I.lang, ss.started, S.phase, JSON.stringify(S.watch), S.queue.join(','), S.pl.join(','), JSON.stringify(S.side), JSON.stringify(S.wins), JSON.stringify(S.streak), JSON.stringify(S.col), JSON.stringify(S.look), here.join(','), ss.isOwner()].join('|');
  if (k === keysR.side) return;
  keysR.side = k;
  const box = $('#board');
  box.replaceChildren();
  if (S.phase !== 'LOBBY' && S.pl.length) {
    const m = el('div', 'match');
    SIDES.forEach((t, i) => {
      const col = el('div', `m-side ${t}`);
      S.pl.filter(id => S.side[id] === t).forEach(id => col.append(row(id, here)));
      m.append(col);
      if (!i) m.append(el('b', 'vs', 'VS'));
    });
    box.append(m);
  }
  const w = S.watch || [];
  const q = S.queue.filter(id => here.includes(id) && !w.includes(id) && !(S.phase !== 'LOBBY' && S.pl.includes(id)));
  if (q.length) {
    box.append(el('p', 'st-h', tr(S.phase === 'LOBBY' ? 'side.queue' : 'side.next')));
    q.forEach((id, i) => {
      const r = row(id, here);
      r.prepend(el('span', 'qn num', String(i + 1)));
      box.append(r);
    });
  }
  const nw = here.filter(id => w.includes(id)).length;
  if (nw) {
    const p = el('p', 'muted small st-h');
    p.append(K.digits(`👁 ${tr('side.watching', { n: nw })}`));
    box.append(p);
  }
  if (ss.started && S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id)) {
    box.append(el('p', 'muted small st-h', tr(watchingMe() ? 'watch.note' : 'watch.late')));
    const b = watchBtn();
    b.classList.add('st-h');
    box.append(b);
  }
}
function row(id, here) {
  const r = el('div', `pl${id === ss.me.id ? ' me' : ''}${here.includes(id) ? '' : ' dead'}`);
  r.append(headImg(id));
  const nm = el('span', 'pl-name');
  nm.append(K.nameFrame(f4t, id, { fontSize: '13px' }));
  r.append(nm);
  if (S.wins[id]) r.append(el('span', 'gl num', `🏆${S.wins[id]}`));
  if ((S.streak[id] || 0) > 1) r.append(el('span', 'gl hot num', `🔥${S.streak[id]}`));
  if (canBench(id)) r.append(benchBtn(id));
  return r;
}
function renderLobby() {
  const box = $('#lobbybox');
  const show = S.phase === 'LOBBY' && ss.started;
  const taken = Object.entries(S.col).map(([id, c]) => `${id}:${c}`).join(',');
  const k = [I.lang, show, lobbyOpen, showSet, taken, JSON.stringify(S.settings), ss.allIds().length, amHost(), PR.key(), JSON.stringify(S.watch)].join('|');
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
  top.append(el('h1', null, 'BOUNCY HEADS'));
  const hide = el('button', 'lb-hide', '▴');
  hide.type = 'button';
  hide.title = tr('lobby.hide');
  hide.onclick = () => {
    lobbyOpen = false;
    renderLobby();
  };
  top.append(hide);
  box.append(top, el('p', 'lead', tr('lobby.sub')));
  const sw = el('div', 'swatches');
  const mine = S.col[ss.me.id];
  COLORS.forEach((c, i) => {
    const owner = Object.keys(S.col).find(id => S.col[id] === i);
    const b = el('button', `sw${i === mine ? ' on' : ''}${owner && owner !== ss.me.id ? ' taken' : ''}`);
    b.type = 'button';
    b.style.setProperty('--c', c);
    b.title = tr('lobby.cap');
    b.disabled = !!(owner && owner !== ss.me.id);
    b.onclick = () => {
      sound.click();
      toHost({ t: 'COLOR', c: i });
    };
    sw.append(b);
  });
  box.append(el('p', 'muted small', tr('lobby.cap')), sw, PR.panel());
  const n = ss.allIds().length;
  const nw = ss.allIds().filter(id => (S.watch || []).includes(id)).length;
  const cl = el('p', 'count-line');
  cl.append(K.digits(tr('lobby.players', { n }) + (nw ? ` · 👁 ${tr('side.watching', { n: nw })}` : '')));
  box.append(cl);
  if (watchingMe()) box.append(el('p', 'muted small', tr('watch.note')));
  box.append(watchBtn());
  const sb = el('button', 'lb-set', `${showSet ? '▴' : '▾'} ${tr('lobby.settings')}`);
  sb.type = 'button';
  sb.onclick = () => {
    showSet = !showSet;
    renderLobby();
  };
  box.append(sb);
  if (showSet) box.append(settingsGrid());
  if (amHost()) {
    box.append(btn('go big', tr('btn.start'), () => toHost({ t: 'START' }), n - nw < 2));
    if (n - nw < 2) box.append(el('p', 'muted small', tr('lobby.need')));
  } else box.append(el('p', 'muted wait', tr('lobby.waitHost')));
  box.append(el('p', 'muted small', tr('lobby.practice')));
}
const SETTING_FIELDS = [
  ['size', v => (v === 1 ? '1 v 1' : '2 v 2')],
  ['time', v => tr('fmt.s', { n: v })],
  ['goals', v => String(v)],
];
function settingsGrid() {
  const grid = el('div', 'settings');
  SETTING_FIELDS.forEach(([key, fmt]) => {
    const rowEl = el('div', 'set');
    rowEl.append(el('span', 'set-k', tr(`set.${key}`)));
    if (amHost()) {
      const opts = el('div', 'opts');
      OPTS[key].forEach(v => {
        const b = el('button', `opt${S.settings[key] === v ? ' on' : ''}`);
        b.append(K.digits(fmt(v)));
        b.type = 'button';
        b.onclick = () => {
          sound.click();
          toHost({ t: 'SET', [key]: v });
        };
        opts.append(b);
      });
      rowEl.append(opts);
    } else {
      const v = el('b', 'set-v');
      v.append(K.digits(fmt(S.settings[key])));
      rowEl.append(v);
    }
    grid.append(rowEl);
  });
  return grid;
}
function renderHud() {
  const can = canPlay(ss.me.id) && S.phase !== 'END';
  const k = [I.lang, can].join('|');
  if (k === keysR.hud) return;
  keysR.hud = k;
  $('#pad').hidden = !can;
  $('#acts').hidden = !can;
  $('#b-kick').querySelector('b').textContent = tr('act.kick');
  $('#b-jump').querySelector('b').textContent = tr('act.jump');
}
function renderBanner() {
  const box = $('#banner');
  const gl = S.goal;
  const show = !!gl && S.phase !== 'END';
  const k = [I.lang, show, gl && JSON.stringify(gl), S.rs].join('|');
  if (k === keysR.banner) return;
  keysR.banner = k;
  box.hidden = !show;
  box.replaceChildren();
  if (!show) return;
  box.className = gl.t;
  box.append(el('div', 'bn-goal', tr(gl.practice ? 'goal.practice' : 'goal.title')));
  if (gl.id && !gl.practice) {
    const line = el('div', 'bn-line');
    line.append(who(gl.id, '15px'), el('span', null, tr(gl.own ? 'goal.own' : 'goal.by')));
    box.append(line);
  }
}
function setHelp(on) {
  helpOpen = on;
  keysR.over = '';
  renderOverlay();
}
function renderOverlay() {
  const ov = $('#overlay');
  const show = helpOpen || S.phase === 'END';
  const k = [I.lang, helpOpen, S.phase, S.gid, JSON.stringify(S.score), S.queue.join(','), ss.allIds().join(','), amHost()].join('|');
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
  const here = ss.allIds();
  if (S.win) {
    card.append(el('p', 'k', tr('end.winner')));
    const c = el('div', 'champ');
    S.pl.filter(id => S.side[id] === S.win).forEach(id => c.append(who(id, '18px')));
    card.append(c);
  } else card.append(el('h1', null, tr('end.draw')));
  const sc = el('div', 'end-score');
  sc.append(el('b', 'l num', String(S.score.l)), el('i', null, '–'), el('b', 'r num', String(S.score.r)));
  card.append(sc);
  const t = S.side[ss.me.id];
  if (t && S.pl.includes(ss.me.id) && S.win) card.append(el('p', S.win === t ? 'you-won' : 'you-lost', tr(S.win === t ? 'end.youWon' : 'end.youLost')));
  const fresh = PR.endBlock();
  if (fresh) card.append(fresh);
  const nxt = pickPlayers();
  if (nxt) {
    const nl = el('div', 'next-up');
    nl.append(el('span', 'k', tr('end.next')));
    const m = el('div', 'next-m');
    SIDES.forEach((s, i) => {
      const col = el('span', `ns ${s}`);
      nxt.pl.filter(id => nxt.side[id] === s).forEach(id => col.append(who(id, '13px')));
      m.append(col);
      if (!i) m.append(el('b', 'vs', 'VS'));
    });
    nl.append(m);
    card.append(nl);
  }
  card.append(watchBtn());
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) card.append(rate);
  if (amHost()) {
    const rowEl = el('div', 'row');
    rowEl.append(btn('ghost', tr('btn.lobby'), () => toHost({ t: 'LOBBY' })), btn('go', tr('btn.next'), () => toHost({ t: 'START' }), !nxt));
    card.append(rowEl);
  } else card.append(el('p', 'muted wait', tr('end.wait')));
}
function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, tr('help.title')));
  const list = el('dl', 'rules');
  for (let i = 1; i <= 6; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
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
      toHost({ t: 'LOBBY' });
    });
    card.append(b);
  }
  card.append(K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btn('go', tr('help.ok'), () => setHelp(false)));
}

let lastCount = '';
let lastSec = -1;
function updateTimer() {
  const now = Date.now();
  const t = $('#timer');
  if (S.phase === 'PLAY') {
    const ms = Math.max(0, D.clock - now);
    const s = Math.ceil(ms / 1000);
    t.hidden = false;
    t.querySelector('span').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    t.querySelector('b').style.width = `${Math.min(100, (ms / (S.settings.time * 1000)) * 100)}%`;
    t.classList.toggle('low', s <= 10);
    if (s <= 5 && s > 0 && s !== lastSec && ss.displayMode !== 'MINIMIZED') sound.tick();
    lastSec = s;
  } else t.hidden = true;
  const c = $('#count');
  let txt = '';
  if (S.phase === 'PLAY' && D.freeze && !S.goal) {
    if (now < D.freeze) txt = String(Math.ceil((D.freeze - now) / 1000));
    else if (now - D.freeze < 600) txt = tr('count.go');
  }
  if (txt !== lastCount) {
    lastCount = txt;
    c.hidden = !txt;
    c.textContent = txt;
    if (txt && ss.displayMode !== 'MINIMIZED') {
      if (txt === tr('count.go')) whistle(1);
      else sound.tone([660], 0.08, 'square', 0.035);
    }
  }
}

// ---------------------------------------------------------------- static text + wiring
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.13 } }) : null;
if (music) music.play('theme');
const audioCtl = window.F4TAudio ? window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang }) : null;
function staticText() {
  document.documentElement.lang = I.lang;
  if (audioCtl) audioCtl.refresh();
  $('#lang-btn').textContent = `🌐 ${tr('lang.btn')}`;
  $('#lang-btn').title = tr('lang.title');
  $('#help-btn').title = tr('help.btn');
  $('#help-btn').setAttribute('aria-label', tr('help.btn'));
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
}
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
setInterval(() => {
  updateTimer();
  renderHud();
  const here = ss.allIds();
  Object.keys(others).forEach(id => !here.includes(id) && delete others[id]);
  tags.forEach((f, id) => {
    if (!here.includes(id)) {
      f.remove();
      tags.delete(id);
    }
  });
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
  render();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (data.t === 'W') {
    if (from === hostId) onWorld(data);
    return;
  }
  if (data.t === 'WHO') return onWho(from);
  if (amHost()) onHost(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  hello();
  render();
});

if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__bh = {
    PERF,
    get S() {
      return S;
    },
    get ball() {
      return ball;
    },
    get host() {
      return hostId;
    },
    HS,
    me,
    others,
    ss,
    D,
    held,
    PR,
    kick: () => (kickPress = true),
    jump: () => (jumpPress = true),
  };

staticText();
render();
requestAnimationFrame(draw);
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '56px' } });
f4t.sendReady();

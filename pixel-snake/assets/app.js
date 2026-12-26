// Pixel Snake — a Free4Talk External App. Everyone steers a snake on one board, eats fruit to
// grow, and crashes into walls or bodies. The last snake alive wins the round.
//
// Network (see docs/realtime-games.md): unlike the free-roaming games, the OWNER's browser
// runs the whole board on a fixed tick (8 a second, rising to 12 after 45 s). Players only send
// turns (DIR) and the boost button (BOOST) over TCP. Each tick the owner sends TK: the new head
// cells and length of every snake, who crashed, and the fruit. Clients grow each body from its
// heads; the whole board comes in STATE every 2 s or when a client notices a missing tick.
// The rules themselves live in board.js, which Node can test without a browser.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const B = window.SNAKE_BOARD;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'pixel-snake';
const GAME_NAME = 'Pixel Snake';
const I = K.i18n(window.SNAKE_I18N, 'pixel-snake-lang');
const tr = (k, p) => I.tr(k, p);

const COLORS = ['#38b764', '#41a6f6', '#ef7d57', '#ffcd75', '#f77bb5', '#a77be0', '#73eff7', '#e43b44', '#f4f4f4', '#a7f070'];
const MIN_SNAKES = 2;
const MAX_PLAYERS = 8;
const GO_MS = 3000;
const ROUND_S = 120;
const ROUND_MS = 4500; // between rounds
const RATE0 = 8; // ticks per second
const RATE1 = 12;
const RAMP_AT = 45; // seconds before the board speeds up
const RAMP_S = 45; // seconds to reach full speed
const FULL_MS = 2000;
const DEATH_MS = 700;
const OPTS = { rounds: [3, 5], bots: [0, 1, 2, 3] };
const isBot = id => /^bot\d$/.test(id);

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | ROUND | END
  gid: 0,
  rnd: 0,
  settings: { rounds: 3, bots: 1 },
  col: {}, // id -> colour index (bots too)
  look: {}, // id -> hat they picked (cosmetic)
  pl: [], // snakes in this match: players, then bots
  sat: [],
  watch: [], // who chose to only watch: never put in a match
  score: {}, // id -> rounds won
  tot: {}, // id -> total length over the rounds
  win: '',
  champ: '',
};

// ---------------------------------------------------------------- owner (game server)
const O = { sim: null, q: {}, boost: {}, len: {}, goAt: 0, endAt: 0, nextTick: 0, nextAt: 0, over: false, lastFull: 0 };
const rem = t => (t ? Math.max(0, t - Date.now()) : 0);
function push() {
  O.lastFull = Date.now();
  const tm = { go: rem(O.goAt), end: rem(O.endAt), nx: rem(O.nextAt) };
  const sim = O.sim && S.phase !== 'LOBBY' ? B.pack(O.sim) : null;
  ss.broadcast({ t: 'STATE', s: S, tm, sim });
  applyState(S, tm, sim);
}
function syncTo(id) {
  const tm = { go: rem(O.goAt), end: rem(O.endAt), nx: rem(O.nextAt) };
  ss.send(id, { t: 'STATE', s: S, tm, sim: O.sim && S.phase !== 'LOBBY' ? B.pack(O.sim) : null });
}
const SETTINGS_KEY = 'pixel-snake-settings';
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
function ensureColors(extra = []) {
  const here = [...ss.allIds(), ...extra];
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
const rate = now => {
  const t = (now - O.goAt) / 1000;
  return RATE0 + (RATE1 - RATE0) * Math.max(0, Math.min(1, (t - RAMP_AT) / RAMP_S));
};

function startMatch() {
  const here = players();
  let humans = here.slice();
  if (humans.length > MAX_PLAYERS) {
    const sat = new Set(S.sat);
    humans = [...K.shuffle(humans.filter(i => sat.has(i))), ...K.shuffle(humans.filter(i => !sat.has(i)))].slice(0, MAX_PLAYERS);
  }
  const bots = Array.from({ length: S.settings.bots }, (_, i) => `bot${i + 1}`);
  if (humans.length + bots.length < MIN_SNAKES) return;
  S = { ...S, pl: [...humans, ...bots], sat: here.filter(i => !humans.includes(i)), score: {}, tot: {}, rnd: 0, gid: ((Math.random() * 2 ** 31) | 0) + 1, champ: '', win: '' };
  ensureColors(bots);
  startRound();
}
function startRound() {
  const now = Date.now();
  O.sim = B.create(K.shuffle(S.pl.slice()));
  O.q = {};
  O.boost = {};
  O.len = {};
  O.goAt = now + GO_MS;
  O.endAt = O.goAt + ROUND_S * 1000;
  O.nextTick = O.goAt;
  O.nextAt = 0;
  O.over = false;
  // a player who already left is out from the start
  const here = ss.allIds();
  S.pl.forEach(id => !isBot(id) && !here.includes(id) && B.killNow(O.sim, id));
  S = { ...S, phase: 'PLAY', rnd: S.rnd + 1, win: '' };
  push();
}
function toLobby() {
  O.sim = null;
  O.goAt = 0;
  O.endAt = 0;
  O.nextAt = 0;
  S = { ...S, phase: 'LOBBY', pl: [], win: '', champ: '' };
  ensureColors();
  push();
}
const lenOf = (sim, id) => {
  const sn = sim && sim.snakes[id];
  if (!sn) return 0;
  return sn.alive ? sn.body.length : sn.len || sn.body.length;
};
function best(ids) {
  const list = ids.slice().sort((a, b) => (S.score[b] || 0) - (S.score[a] || 0) || (S.tot[b] || 0) - (S.tot[a] || 0));
  if (!list.length) return '';
  const [a, b] = list;
  if (b && (S.score[a] || 0) === (S.score[b] || 0) && (S.tot[a] || 0) === (S.tot[b] || 0)) return '';
  return a;
}
function aliveIds() {
  return S.pl.filter(id => O.sim && O.sim.snakes[id] && O.sim.snakes[id].alive);
}
// the round ends when one snake is left, when no player is left, or when time is up
function roundOver(now) {
  const live = aliveIds();
  if (live.length <= 1) return true;
  if (S.pl.some(id => !isBot(id)) && !live.some(id => !isBot(id))) return true;
  return now >= O.endAt;
}
function finishRound() {
  const live = aliveIds();
  let win = '';
  if (live.length === 1) win = live[0];
  else if (live.length > 1) {
    const ls = live.map(id => lenOf(O.sim, id));
    const top = Math.max(...ls);
    if (ls.filter(v => v === top).length === 1) win = live[ls.indexOf(top)];
  }
  const tot = { ...S.tot };
  S.pl.forEach(id => (tot[id] = (tot[id] || 0) + lenOf(O.sim, id)));
  const score = { ...S.score };
  if (win) score[win] = (score[win] || 0) + 1;
  const here = ss.allIds();
  const present = S.pl.filter(id => isBot(id) || here.includes(id));
  O.over = S.rnd >= S.settings.rounds || present.length < MIN_SNAKES || !present.some(id => !isBot(id));
  O.nextAt = Date.now() + ROUND_MS;
  S = { ...S, phase: 'ROUND', win, score, tot, last: O.over, champ: O.over ? best(S.pl) : '' };
  push();
}
function afterRound() {
  O.nextAt = 0;
  if (O.over) {
    S = { ...S, phase: 'END' };
    push();
  } else startRound();
}
function doTick(now) {
  const inputs = {};
  const every = Math.round(rate(now));
  // bots stay a little shorter than the longest player and keep out of players' way
  const people = aliveIds().filter(id => !isBot(id));
  const cap = Math.max(6, ...people.map(id => lenOf(O.sim, id) - 1));
  aliveIds().forEach(id => {
    if (isBot(id)) inputs[id] = { dir: B.botDir(O.sim, id, Math.random, { cap, wide: people }) };
    else inputs[id] = { dir: (O.q[id] || []).shift(), boost: !!O.boost[id] };
  });
  const ev = B.step(O.sim, inputs, Math.random, { every });
  const h = [];
  Object.entries(ev.heads).forEach(([id, cells]) => h.push([id, lenOf(O.sim, id), ...cells.flat()]));
  // a boosting snake can shrink without moving its head again: send its length anyway
  aliveIds().forEach(id => !ev.heads[id] && h.push([id, lenOf(O.sim, id)]));
  const msg = { t: 'TK', n: O.sim.n, h, d: ev.died, f: O.sim.food.flat(), e: ev.ate };
  ss.broadcast(msg);
  onTick(msg);
}
function ownerTick() {
  if (!ss.isOwner() || !ss.started) return;
  const now = Date.now();
  if (S.phase === 'PLAY' && O.sim && now >= O.goAt) {
    if (now - O.nextTick > 400) O.nextTick = now; // the tab was asleep: do not race to catch up
    let n = 0;
    while (now >= O.nextTick && n++ < 3 && S.phase === 'PLAY') {
      doTick(now);
      O.nextTick += 1000 / rate(now);
      if (roundOver(now)) {
        finishRound();
        return;
      }
    }
    if (now - O.lastFull >= FULL_MS) push();
  } else if (S.phase === 'ROUND' && O.nextAt && now >= O.nextAt) afterRound();
}
function onLeave() {
  if (S.phase === 'LOBBY') {
    ensureColors();
    push();
    return;
  }
  const here = ss.allIds();
  if (S.phase === 'PLAY' && O.sim) S.pl.forEach(id => !isBot(id) && !here.includes(id) && B.killNow(O.sim, id));
  push();
  if (S.phase === 'PLAY' && O.sim && Date.now() >= O.goAt && roundOver(Date.now())) finishRound();
}

const players = () => ss.allIds().filter(id => !(S.watch || []).includes(id));
// Watching keeps you out of the next matches (the one running is not touched).
function setWatch(id, on) {
  const w = (S.watch || []).filter(x => ss.allIds().includes(x) || x === id);
  S.watch = on ? (w.includes(id) ? w : [...w, id]) : w.filter(x => x !== id);
  if (S.phase === 'LOBBY') ensureColors();
  push();
}
function onOwner(from, d) {
  switch (d.t) {
    case 'HELLO':
      if (d.watch && !(S.watch || []).includes(from)) setWatch(from, true);
      else if (S.phase === 'LOBBY') {
        ensureColors();
        push();
      } else syncTo(from);
      break;
    case 'SEAT':
      setWatch(from, !!d.watch);
      break;
    case 'BENCH': {
      // the room owner moves someone who is away to the watchers
      const id = String(d.id || '');
      if (from !== ss.ownerId() || id === from || !ss.allIds().includes(id)) return;
      setWatch(id, true);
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
      if (S.phase !== 'LOBBY' || c < 0 || c >= COLORS.length) return;
      if (Object.entries(S.col).some(([id, v]) => v === c && id !== from)) return;
      S.col = { ...S.col, [from]: c };
      push();
      break;
    }
    case 'DIR': {
      if (S.phase !== 'PLAY' || !O.sim || !S.pl.includes(from)) return;
      const sn = O.sim.snakes[from];
      if (!sn || !sn.alive || !B.DIRS[d.d]) return;
      const q = (O.q[from] = O.q[from] || []);
      const last = q.length ? q[q.length - 1] : sn.dir;
      // two quick turns (up then left) both count; a U-turn does not
      if (d.d === last || d.d === B.OPP[last] || q.length >= 2) return;
      q.push(d.d);
      break;
    }
    case 'BOOST':
      if (S.phase === 'PLAY' && S.pl.includes(from)) O.boost[from] = !!d.on;
      break;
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

// ---------------------------------------------------------------- my record, badges + hats (this device)
// Each browser counts only what its own snake did in real matches (not lobby practice) and
// keeps it in localStorage (shared progress.js). Only the hat a player picks goes to the owner.
// need: [stat, at least]
const BADGE_LIST = [
  ['bite', '🍎', 'fruit', 1],
  ['l15', '📏', 'best', 15],
  ['round', '🥇', 'rw', 1],
  ['bell', '⏰', 'bell', 1],
  ['g10', '🎮', 'g', 10],
  ['glutton', '🍇', 'fruit', 100],
  ['l30', '🐉', 'best', 30],
  ['champ', '🏆', 'cw', 1],
  ['champ5', '👑', 'cw', 5],
];
// g matches, cw matches won, rw rounds won, fruit eaten, best length, bell = alive at the time limit
const PROG = window.F4TProgress.create({
  key: 'pixel-snake-me',
  lookKey: 'pixel-snake-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, cw: 0, rw: 0, fruit: 0, best: 0, bell: 0, lastG: 0, lastR: '' },
  badges: BADGE_LIST.map(([id, icon, k, n]) => ({ id, icon, need: [k, n], name: () => tr(`badge.${id}`), how: () => tr(`need.${id}`) })),
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'bite' },
    { id: 'beanie', badge: 'l15' },
    { id: 'cowboy', badge: 'round' },
    { id: 'propeller', badge: 'bell' },
    { id: 'party', badge: 'g10' },
    { id: 'chef', badge: 'glutton' },
    { id: 'viking', badge: 'l30' },
    { id: 'top', badge: 'champ' },
    { id: 'crown', badge: 'champ5' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.over = '';
    render();
  },
  line: r => (r.g ? tr('rec.line', { g: r.g, w: r.cw, b: r.best }) : ''),
});
const bumpRec = (change, quiet) => PROG.set(change, quiet);
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !ss.ownerId() || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}
function recRound(alive, nAlive) {
  const tag = `${S.gid}-${S.rnd}`;
  if (PROG.rec.lastR === tag) return;
  const change = { lastR: tag };
  if (S.win === ss.me.id) change.rw = PROG.rec.rw + 1;
  // still alive with another snake when the round ends: the clock ran out
  if (alive && nAlive >= 2) change.bell = PROG.rec.bell + 1;
  bumpRec(change);
}
function recMatch() {
  if (PROG.rec.lastG === S.gid) return;
  bumpRec({ lastG: S.gid, g: PROG.rec.g + 1, cw: PROG.rec.cw + (S.champ === ss.me.id ? 1 : 0) }, true);
}

// ---------------------------------------------------------------- client state
const D = { go: 0, end: 0, nx: 0 };
let V = null; // the board as I last heard it: { n, snakes: { id: { body, dir, alive } }, food }
const deadAt = {}; // id -> when I saw it crash
let myQ = []; // turns I sent that the owner has not used yet (to draw the arrow at once)
let boostOn = false;
let lastSyncAsk = 0;
let lastTickAt = 0;

const inGame = () => S.phase !== 'LOBBY' && S.pl.includes(ss.me.id);
const watchingMe = () => (S.watch || []).includes(ss.me.id);
const isSpectator = () => S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id);
const mySnake = () => (S.phase === 'LOBBY' ? PR && PR.snakes[ss.me.id] : V && V.snakes[ss.me.id]);
const amAlive = () => inGame() && !!mySnake() && mySnake().alive;
const colorOf = id => COLORS[(S.col[id] ?? 0) % COLORS.length];
const botNo = id => Number(id.slice(3));

let prev = { phase: '', gid: 0, rnd: 0 };
function applyState(s, tm = {}, sim = null) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  const now = Date.now();
  D.go = tm.go ? now + tm.go : 0;
  D.end = tm.end ? now + tm.end : 0;
  D.nx = tm.nx ? now + tm.nx : 0;
  const newRound = S.rnd !== prev.rnd || S.gid !== prev.gid;
  if (sim) {
    const old = V;
    V = B.unpack(sim);
    // a snake that crashed while I was not looking: no crash animation
    Object.entries(V.snakes).forEach(([id, sn]) => {
      if (!sn.alive && old && old.snakes[id] && old.snakes[id].alive && !newRound) deadAt[id] = deadAt[id] || now;
    });
  } else if (S.phase === 'LOBBY') V = null;
  if (newRound) {
    myQ = [];
    Object.keys(deadAt).forEach(k => delete deadAt[k]);
  }
  if (S.phase === 'PLAY' && prev.phase !== 'PLAY') sound.start();
  if (S.phase === 'PLAY' && S.rnd === 1 && newRound) PROG.clearFresh();
  if (S.phase === 'ROUND' && prev.phase === 'PLAY' && S.pl.includes(ss.me.id) && V) {
    const live = Object.values(V.snakes).filter(sn => sn.alive).length;
    const me = V.snakes[ss.me.id];
    recRound(!!(me && me.alive), live);
  }
  if (S.phase === 'END' && prev.phase !== 'END' && S.pl.includes(ss.me.id)) recMatch();
  if (S.phase === 'ROUND' && prev.phase === 'PLAY') {
    if (S.win === ss.me.id) {
      sound.win();
      K.confetti(S.champ === ss.me.id ? 90 : 40);
    } else sound.tone([392, 330, 262], 0.16, 'triangle', 0.05);
  }
  if (S.phase === 'LOBBY' && prev.phase !== 'LOBBY') newPractice();
  prev = { phase: S.phase, gid: S.gid, rnd: S.rnd };
  syncLook();
  render();
}
function onTick(m) {
  if (!V) return;
  const n = m.n | 0;
  if (n <= V.n) return;
  const now = Date.now();
  if (n !== V.n + 1 && now - lastSyncAsk > 1000) {
    // a tick went missing: ask for the whole board
    lastSyncAsk = now;
    toOwner({ t: 'HELLO' });
  }
  V.n = n;
  lastTickAt = now;
  (Array.isArray(m.h) ? m.h : []).forEach(row => {
    if (!Array.isArray(row)) return;
    const [id, len, ...cells] = row;
    let sn = V.snakes[id];
    if (!sn) sn = V.snakes[id] = { body: [], dir: 'r', alive: true };
    for (let i = 0; i + 1 < cells.length; i += 2) {
      const c = [cells[i] | 0, cells[i + 1] | 0];
      const h = sn.body[0];
      if (h) {
        const dx = c[0] - h[0];
        const dy = c[1] - h[1];
        sn.dir = dx > 0 ? 'r' : dx < 0 ? 'l' : dy > 0 ? 'd' : 'u';
      }
      sn.body.unshift(c);
    }
    sn.body.length = Math.max(1, Math.min(sn.body.length, len | 0));
  });
  (Array.isArray(m.d) ? m.d : []).forEach(id => {
    const sn = V.snakes[id];
    if (!sn || !sn.alive) return;
    sn.alive = false;
    deadAt[id] = now;
    if (id === ss.me.id) {
      sound.tone([400, 200, 90], 0.12, 'square', 0.05);
      K.toast(tr('toast.out'));
      setBoost(false);
    } else if (inGame()) sound.tone([180, 120], 0.06, 'square', 0.03);
  });
  if (Array.isArray(m.f)) {
    V.food = [];
    for (let i = 0; i + 1 < m.f.length; i += 2) V.food.push([m.f[i] | 0, m.f[i + 1] | 0]);
  }
  if (myQ.length) myQ.shift();
  const ate = Array.isArray(m.e) ? m.e.filter(id => id === ss.me.id).length : 0;
  if (ate) sound.tone([660, 990], 0.05, 'square', 0.03);
  if (S.phase === 'PLAY' && inGame()) {
    const mine = V.snakes[ss.me.id];
    const len = mine && mine.alive ? mine.body.length : 0;
    if (ate || len > PROG.rec.best) bumpRec({ fruit: PROG.rec.fruit + ate, best: Math.max(PROG.rec.best, len) });
  }
  updateLens();
}
function onClient(from, d) {
  if (from !== ss.ownerId() && from !== ss.me.id) return;
  if (d.t === 'STATE') applyState(d.s, d.tm, d.sim);
  else if (d.t === 'TK' && from !== ss.me.id) onTick(d);
  else if (d.t === 'BENCHED') benched();
}

// ---------------------------------------------------------------- lobby practice (my browser only)
let PR = null;
let prQ = [];
let prNext = 0;
let prDeadAt = 0;
function newPractice() {
  if (!ss.me.id) return;
  // start on the right, heading up: the lobby panel covers the left
  PR = B.create([ss.me.id], Math.random, [{ x: 25, y: 19, dir: 'u' }]);
  prQ = [];
  prDeadAt = 0;
  prNext = Date.now() + 400;
}
function practiceTick(now) {
  if (S.phase !== 'LOBBY' || !ss.started) return;
  if (!PR || (prDeadAt && now - prDeadAt > 900)) newPractice();
  if (!PR || prDeadAt || now < prNext) return;
  prNext = now + 1000 / RATE0;
  const ev = B.step(PR, { [ss.me.id]: { dir: prQ.shift(), boost: boostOn } }, Math.random, { every: RATE0 });
  if (ev.ate.length) sound.tone([660, 990], 0.05, 'square', 0.03);
  if (ev.died.length) {
    prDeadAt = now;
    deadAt[ss.me.id] = now;
    sound.tone([400, 200, 90], 0.1, 'square', 0.04);
  }
}

// ---------------------------------------------------------------- input
const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const BOOST_KEYS = ['Space', 'ShiftLeft', 'ShiftRight', 'KeyJ', 'KeyK'];
function turn(d) {
  if (!ss.started || isSpectator()) return;
  if (S.phase === 'LOBBY') {
    const sn = PR && PR.snakes[ss.me.id];
    if (!sn || !sn.alive) return;
    const last = prQ.length ? prQ[prQ.length - 1] : sn.dir;
    if (d === last || d === B.OPP[last] || prQ.length >= 2) return;
    prQ.push(d);
    return;
  }
  if (S.phase !== 'PLAY' || !amAlive()) return;
  const sn = mySnake();
  const last = myQ.length ? myQ[myQ.length - 1] : sn.dir;
  if (d === last || d === B.OPP[last] || myQ.length >= 2) return;
  myQ.push(d);
  toOwner({ t: 'DIR', d });
  sound.tone([300], 0.02, 'square', 0.015);
}
function setBoost(on) {
  on = !!on;
  if (on === boostOn) return;
  boostOn = on;
  if (S.phase === 'PLAY' && inGame()) toOwner({ t: 'BOOST', on: on ? 1 : 0 });
  const b = $('#b-boost');
  if (b) b.classList.toggle('on', on);
}
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = KEYMAP[e.code];
  if (k) {
    e.preventDefault();
    if (!e.repeat) turn(k);
    return;
  }
  if (e.key === 'Escape') {
    if (helpOpen) setHelp(false);
    return;
  }
  if (BOOST_KEYS.includes(e.code) && !(e.target && e.target.tagName === 'BUTTON' && e.target.id !== 'b-boost')) {
    e.preventDefault();
    setBoost(true);
  }
});
window.addEventListener('keyup', e => BOOST_KEYS.includes(e.code) && setBoost(false));
window.addEventListener('blur', () => setBoost(false));

// swipe anywhere on the board; each 24 px of drag is one turn, so one drag can turn twice
const view = $('#view');
let swipe = null;
view.addEventListener('pointerdown', e => {
  view.focus();
  swipe = { id: e.pointerId, x: e.clientX, y: e.clientY };
  try {
    view.setPointerCapture(e.pointerId);
  } catch (err) {
    /* fine */
  }
});
view.addEventListener('pointermove', e => {
  if (!swipe || e.pointerId !== swipe.id) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
  turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u');
  swipe.x = e.clientX;
  swipe.y = e.clientY;
});
const endSwipe = e => swipe && e.pointerId === swipe.id && (swipe = null);
view.addEventListener('pointerup', endSwipe);
view.addEventListener('pointercancel', endSwipe);
view.addEventListener('contextmenu', e => e.preventDefault());
document.querySelectorAll('#pad button').forEach(b =>
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    turn(b.dataset.d);
  })
);
const boostBtn = $('#b-boost');
boostBtn.addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  try {
    boostBtn.setPointerCapture(e.pointerId);
  } catch (err) {
    /* fine */
  }
  setBoost(true);
});
['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => boostBtn.addEventListener(t, () => setBoost(false)));

// ---------------------------------------------------------------- drawing
const g = view.getContext('2d');
let dpr = 1;
let sc = 20;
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
  sc = Math.max(3, Math.floor(Math.min(w / B.W, h / B.H)));
  ox = Math.floor((w - sc * B.W) / 2);
  oy = Math.floor((h - sc * B.H) / 2);
}
new ResizeObserver(resize).observe(view);
const stageEl = $('#stage');
new ResizeObserver(() => {
  const r = stageEl.getBoundingClientRect();
  const wide = r.width / Math.max(1, r.height) > (B.W / B.H) * 1.15;
  stageEl.classList.toggle('wide', wide);
  stageEl.classList.toggle('tall', !wide);
}).observe(stageEl);

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))));
  return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
}
// pixel sprites: an 8×8 grid of palette letters, drawn once and cached
const PAL = { k: '#1a1c2c', r: '#b13e53', R: '#e43b44', o: '#ef7d57', y: '#ffcd75', g: '#38b764', G: '#a7f070', p: '#5d275d', P: '#a77be0', w: '#f4f4f4', b: '#257179' };
const FRUIT = [
  // apple
  ['...gg...', '....g...', '.RRrRR..', 'RwRRRRR.', 'RRRRRRr.', 'RRRRRrr.', '.RRRrr..', '..r.r...'],
  // orange
  ['....gG..', '..oooo..', '.oyooooo', '.oyooooo', '.oooooor', '.ooooorr', '..oorr..', '........'],
  // grapes
  ['....g...', '...g....', '.PP.PP..', 'PwPPPPP.', '.PPPPP..', '..PPpP..', '...Pp...', '........'],
  // pear
  ['....g...', '....gG..', '...GG...', '..GGGG..', '.GwGGGg.', '.GGGGGg.', '..GGgg..', '........'],
];
const cache = {};
function sprite(name, rows) {
  if (cache[name]) return cache[name];
  const c = document.createElement('canvas');
  c.width = rows[0].length;
  c.height = rows.length;
  const cg = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && ((cg.fillStyle = PAL[ch]), cg.fillRect(x, y, 1, 1))));
  cache[name] = c;
  return c;
}
const TX = x => ox + x * sc;
const TY = y => oy + y * sc;

const boardC = document.createElement('canvas');
let boardKey = '';
function drawBoard() {
  const k = `${sc}`;
  if (k !== boardKey) {
    boardKey = k;
    boardC.width = sc * B.W;
    boardC.height = sc * B.H;
    paintBoard(boardC.getContext('2d'));
  }
  g.drawImage(boardC, TX(0), TY(0));
}
function paintBoard(g) {
  const TX = x => x * sc;
  const TY = y => y * sc;
  for (let y = 0; y < B.H; y++)
    for (let x = 0; x < B.W; x++) {
      if (B.wall(x, y)) {
        g.fillStyle = '#566c86';
        g.fillRect(TX(x), TY(y), sc, sc);
        g.fillStyle = '#94b0c2';
        g.fillRect(TX(x), TY(y), sc, Math.max(1, Math.round(sc / 5)));
        g.fillStyle = '#333c57';
        g.fillRect(TX(x), TY(y) + sc - Math.max(1, Math.round(sc / 5)), sc, Math.max(1, Math.round(sc / 5)));
        continue;
      }
      g.fillStyle = (x + y) % 2 ? '#1f2440' : '#232a4a';
      g.fillRect(TX(x), TY(y), sc, sc);
    }
}
function drawFood(food, t) {
  food.forEach(([x, y]) => {
    const k = (x * 7 + y * 13) % FRUIT.length;
    const bob = Math.floor(t / 400 + x + y) % 2 ? Math.round(sc / 12) : 0;
    g.drawImage(sprite(`fruit${k}`, FRUIT[k]), TX(x), TY(y) - bob, sc, sc);
  });
}
// a snake: an ink outline pass, then the body with stripes, then the head with eyes
function drawSnake(id, sn, now, t) {
  if (!sn.body.length) return;
  let alpha = 1;
  if (!sn.alive) {
    const since = now - (deadAt[id] || 0);
    if (since > DEATH_MS) return;
    alpha = Math.floor(since / 90) % 2 ? 0.25 : 0.9;
  }
  g.globalAlpha = alpha;
  const col = colorOf(id);
  const dark = shade(col, -0.25);
  const p = Math.max(1, Math.round(sc * 0.14));
  const body = sn.body;
  const seg = (a, b, inset, fill) => {
    const x0 = Math.min(a[0], b[0]);
    const y0 = Math.min(a[1], b[1]);
    const w = (Math.abs(a[0] - b[0]) + 1) * sc - inset * 2;
    const h = (Math.abs(a[1] - b[1]) + 1) * sc - inset * 2;
    // skip links across a gap (a missed tick)
    if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) > 1) return;
    g.fillStyle = fill;
    g.fillRect(TX(x0) + inset, TY(y0) + inset, w, h);
  };
  // outline
  for (let i = body.length - 1; i >= 0; i--) seg(body[i], body[i - 1] || body[i], p - 1, '#1a1c2c');
  for (let i = body.length - 1; i >= 0; i--) seg(body[i], body[i - 1] || body[i], p, i % 2 ? dark : col);
  // head
  const [hx, hy] = body[0];
  g.fillStyle = '#1a1c2c';
  g.fillRect(TX(hx) + p - 2, TY(hy) + p - 2, sc - (p - 2) * 2, sc - (p - 2) * 2);
  g.fillStyle = shade(col, 0.15);
  g.fillRect(TX(hx) + p - 1, TY(hy) + p - 1, sc - (p - 1) * 2, sc - (p - 1) * 2);
  // eyes look the way it goes
  const u = Math.max(1, Math.round(sc / 8));
  const [dx, dy] = B.DIRS[sn.dir] || [1, 0];
  const cx = TX(hx) + sc / 2;
  const cy = TY(hy) + sc / 2;
  const side = [dy, dx];
  [-1, 1].forEach(s => {
    const ex = Math.round(cx + dx * u * 1.2 + side[0] * s * u * 1.6 - u);
    const ey = Math.round(cy + dy * u * 1.2 + side[1] * s * u * 1.6 - u);
    g.fillStyle = '#f4f4f4';
    g.fillRect(ex, ey, u * 2, u * 2);
    g.fillStyle = sn.alive ? '#1a1c2c' : '#b13e53';
    g.fillRect(ex + (dx > 0 ? u : 0) + (dy ? Math.round(u / 2) : 0), ey + (dy > 0 ? u : 0) + (dx ? Math.round(u / 2) : 0), u, u);
  });
  // the hat they picked sits on the head
  const look = (S.look || {})[id];
  if (look) window.F4TProgress.drawHat(g, look, cx, TY(hy) + sc * 0.42, Math.max(1, Math.round(sc / 11)));
  // a little tongue now and then
  if (sn.alive && Math.floor(t / 300) % 5 === 0) {
    g.fillStyle = '#e43b44';
    g.fillRect(Math.round(cx + dx * sc * 0.5 - u / 2 + (dx ? 0 : 0)), Math.round(cy + dy * sc * 0.5 - u / 2), dx ? u * 2 : u, dy ? u * 2 : u);
  }
  g.globalAlpha = 1;
}
// the turn I just pressed, drawn ahead of my head before the owner confirms it
function drawArrow(sn, d, t) {
  if (!sn || !sn.alive || !d) return;
  const [hx, hy] = sn.body[0];
  const [dx, dy] = B.DIRS[d];
  const cx = TX(hx + 0.5 + dx * 0.95);
  const cy = TY(hy + 0.5 + dy * 0.95);
  const z = Math.max(3, Math.round(sc * 0.32));
  g.globalAlpha = Math.floor(t / 120) % 2 ? 0.95 : 0.6;
  g.fillStyle = '#f4f4f4';
  g.beginPath();
  g.moveTo(cx + dx * z, cy + dy * z);
  g.lineTo(cx - dx * z * 0.4 + dy * z, cy - dy * z * 0.4 + dx * z);
  g.lineTo(cx - dx * z * 0.4 - dy * z, cy - dy * z * 0.4 - dx * z);
  g.fill();
  g.globalAlpha = 1;
}
function drawMarker(sn, t) {
  if (!sn || !sn.alive) return;
  const [hx, hy] = sn.body[0];
  const z = Math.max(3, Math.round(sc / 4));
  const bob = Math.floor(t / 250) % 2 ? 0 : Math.round(sc / 8);
  const ax = TX(hx + 0.5);
  const ay = TY(hy) - z - bob - 2;
  g.fillStyle = '#1a1c2c';
  g.beginPath();
  g.moveTo(ax - z - 2, ay - 2);
  g.lineTo(ax + z + 2, ay - 2);
  g.lineTo(ax, ay + z + 2);
  g.fill();
  g.fillStyle = '#ffcd75';
  g.beginPath();
  g.moveTo(ax - z, ay - 1);
  g.lineTo(ax + z, ay - 1);
  g.lineTo(ax, ay + z);
  g.fill();
}
function frame(t) {
  practiceTick(Date.now());
  if (perfFrame(t)) draw(t);
  requestAnimationFrame(frame);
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
  if (!view.width || !view.clientWidth) return;
  if (view.width !== Math.round(view.clientWidth * dpr)) resize();
  const now = Date.now();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0b0d1a';
  g.fillRect(0, 0, view.width, view.height);
  g.imageSmoothingEnabled = false;
  drawBoard();
  const board = S.phase === 'LOBBY' ? PR : V;
  const shown = new Map();
  if (board) {
    drawFood(board.food, t);
    const ids = Object.keys(board.snakes);
    // the dead first, then mine last so it is on top
    ids.sort((a, b) => (board.snakes[a].alive - board.snakes[b].alive) || (a === ss.me.id) - (b === ss.me.id));
    ids.forEach(id => safely(g, () => drawSnake(id, board.snakes[id], now, t)));
    const mine = board.snakes[ss.me.id];
    if (S.phase === 'LOBBY') drawArrow(mine, prQ[0], t);
    else if (S.phase === 'PLAY') drawArrow(mine, myQ[0], t);
    if (S.phase !== 'END' && mine) drawMarker(mine, t);
    // names over the heads during the count-in
    if (S.phase === 'PLAY' && now < D.go)
      ids.forEach(id => {
        const sn = board.snakes[id];
        if (!sn.alive || !sn.body.length) return;
        shown.set(id, { x: TX(sn.body[0][0] + 0.5), y: TY(sn.body[0][1]) - sc * 0.4 });
      });
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  shown.forEach((_, id) => !isBot(id) && tagFor(id));
  placeTags(shown);
  drawBotTags(shown);
}

// name tags: one Free4Talk name iframe per player; bots get a canvas label
const tags = new Map();
function tagFor(id) {
  if (tags.has(id)) return tags.get(id);
  const f = K.nameFrame(f4t, id, { fontSize: '12px', color: '#f4f4f4', textAlign: 'center', textShadow: '1px 1px 0 #1a1c2c, -1px 1px 0 #1a1c2c, 1px -1px 0 #1a1c2c, -1px -1px 0 #1a1c2c' });
  f.classList.add('tag');
  $('#tags').append(f);
  tags.set(id, f);
  return f;
}
function placeTags(shown) {
  tags.forEach((f, id) => {
    const s = shown.get(id);
    if (!s) {
      if (f.style.visibility !== 'hidden') f.style.visibility = 'hidden';
      return;
    }
    if (f.style.visibility !== 'visible') f.style.visibility = 'visible';
    const tf = `translate(${Math.round(s.x / dpr - 70)}px, ${Math.round(s.y / dpr - 18)}px)`;
    if (f.style.transform !== tf) f.style.transform = tf;
  });
}
function drawBotTags(shown) {
  g.font = `${Math.round(11 * dpr)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  shown.forEach((s, id) => {
    if (!isBot(id)) return;
    const txt = tr('bot', { n: botNo(id) });
    g.fillStyle = '#1a1c2c';
    g.fillText(txt, s.x + dpr, s.y - 4 * dpr + dpr);
    g.fillStyle = '#f4f4f4';
    g.fillText(txt, s.x, s.y - 4 * dpr);
  });
}

// ---------------------------------------------------------------- sprites for the DOM
const urls = {};
function headImg(id) {
  const col = colorOf(id);
  if (!urls[col]) {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 8;
    const cg = c.getContext('2d');
    const px = (x, y, w, h, f) => ((cg.fillStyle = f), cg.fillRect(x, y, w, h));
    px(0, 1, 8, 6, '#1a1c2c');
    px(1, 0, 6, 8, '#1a1c2c');
    px(1, 1, 6, 6, col);
    px(1, 5, 6, 2, shade(col, -0.25));
    px(2, 2, 2, 2, '#f4f4f4');
    px(5, 2, 2, 2, '#f4f4f4');
    px(3, 3, 1, 1, '#1a1c2c');
    px(6, 3, 1, 1, '#1a1c2c');
    const big = document.createElement('canvas');
    big.width = 32;
    big.height = 32;
    const bg = big.getContext('2d');
    bg.imageSmoothingEnabled = false;
    bg.drawImage(c, 0, 0, 32, 32);
    urls[col] = big.toDataURL();
  }
  const img = el('img', 'blob');
  img.src = urls[col];
  img.alt = '';
  img.draggable = false;
  return img;
}
function nameOf(id, size = '13px') {
  if (isBot(id)) return el('span', 'bot-name', `🤖 ${tr('bot', { n: botNo(id) })}`);
  return K.nameFrame(f4t, id, { fontSize: size });
}
function who(id, size = '14px') {
  const s = el('span', 'who');
  s.append(headImg(id), nameOf(id, size));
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
  const out = inGame() && !amAlive() && S.phase === 'PLAY';
  const k = [I.lang, S.phase, S.rnd, S.settings.rounds, isSpectator(), out].join('|');
  if (k === keysR.head) return;
  keysR.head = k;
  let txt = S.phase === 'LOBBY' || S.phase === 'END' ? tr(`phase.${S.phase}`) : tr('head.round', { n: S.rnd, m: S.settings.rounds });
  let cls = '';
  if (S.phase === 'PLAY' && isSpectator()) {
    txt = tr('role.watch');
    cls = 'watch';
  } else if (out) {
    txt = tr('role.out');
    cls = 'out';
  }
  const b = el('b', cls);
  b.append(K.digits(txt));
  $('#phase').replaceChildren(b);
  const h = $('#headline');
  h.replaceChildren();
  if (S.phase === 'LOBBY' || S.phase === 'END') h.append(el('span', 'title', 'PIXEL SNAKE'));
}
function renderSide() {
  const here = ss.allIds();
  const list = S.phase === 'LOBBY' ? players() : S.pl;
  const k = [I.lang, ss.started, S.phase, list.join(','), JSON.stringify(S.watch), JSON.stringify(S.col), JSON.stringify(S.score), here.join(','), S.settings.rounds].join('|');
  if (k === keysR.side) return updateLens();
  keysR.side = k;
  const box = $('#board');
  // rows are kept per player so the name iframes never reload (see K.keyed)
  K.keyed(
    box,
    list,
    id => {
      const r = el('div', 'pl');
      r.dataset.id = id;
      const nm = el('span', 'pl-name');
      nm.append(nameOf(id));
      const n = el('b', 'num len');
      r.append(el('span', 'pl-face'), nm, n, el('span', 'pips'), benchBtn(id));
      return r;
    },
    (r, id) => {
      const gone = !isBot(id) && !here.includes(id);
      r.className = `pl${id === ss.me.id ? ' me' : ''}${gone ? ' dead' : ''}`;
      r.firstChild.replaceChildren(headImg(id));
      r.querySelector('.pl-bench').hidden = !canBench(id);
      const n = r.querySelector('.len');
      n.hidden = S.phase === 'LOBBY';
      n.title = tr('side.len');
      const pips = r.querySelector('.pips');
      pips.replaceChildren();
      if (S.phase !== 'LOBBY') for (let i = 0; i < S.settings.rounds; i++) pips.append(el('i', i < (S.score[id] || 0) ? 'on' : ''));
    }
  );
  const tl = K.tail(box);
  tl.replaceChildren();
  {
    const watch = S.phase === 'LOBBY' ? here.length - list.length : here.filter(id => !S.pl.includes(id)).length;
    if (watch) {
      const p = el('p', 'muted small');
      p.append(K.digits(tr('side.watching', { n: watch })));
      tl.append(p);
    }
    // came in during a match (or chose to watch): the choice for the next one is here
    if (ss.started && S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id)) {
      tl.append(el('p', 'muted small late', tr(watchingMe() ? 'watch.note' : 'watch.late')));
      tl.append(watchBtn());
    }
  }
  updateLens();
}
// lengths and who is still in, written into the rows without rebuilding them
function updateLens() {
  document.querySelectorAll('#board .pl[data-id]').forEach(r => {
    const id = r.dataset.id;
    const sn = V && V.snakes[id];
    const n = r.querySelector('.len');
    if (n) {
      const v = sn ? String(sn.alive ? sn.body.length : sn.len || sn.body.length) : '';
      if (n.textContent !== v) n.textContent = v;
    }
    const out = S.phase === 'PLAY' && sn && !sn.alive;
    r.classList.toggle('out', !!out);
  });
}
function renderLobby() {
  const box = $('#lobbybox');
  const show = S.phase === 'LOBBY' && ss.started;
  const taken = Object.entries(S.col).map(([id, c]) => `${id}:${c}`).join(',');
  const n = ss.allIds().length;
  const k = [I.lang, show, lobbyOpen, showSet, taken, JSON.stringify(S.settings), n, ss.isOwner(), PROG.key(), JSON.stringify(S.watch)].join('|');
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
  top.append(el('h1', null, 'PIXEL SNAKE'));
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
    b.title = tr(`color.${i}`);
    b.disabled = !!(owner && owner !== ss.me.id);
    b.onclick = () => {
      sound.click();
      toOwner({ t: 'COLOR', c: i });
    };
    sw.append(b);
  });
  box.append(sw);
  const cl = el('p', 'count-line');
  cl.append(K.digits(tr(players().length > MAX_PLAYERS ? 'lobby.over' : 'lobby.players', { n, m: MAX_PLAYERS }) + watchLine()));
  box.append(cl);
  if (watchingMe()) box.append(el('p', 'muted small', tr('watch.note')));
  box.append(watchBtn(), PROG.panel());
  const sb = el('button', 'lb-set', `${showSet ? '▴' : '▾'} ${tr('lobby.settings')}`);
  sb.type = 'button';
  sb.onclick = () => {
    showSet = !showSet;
    renderLobby();
  };
  box.append(sb);
  if (showSet) box.append(settingsGrid());
  const enough = Math.min(n, MAX_PLAYERS) + S.settings.bots >= MIN_SNAKES;
  if (ss.isOwner()) {
    box.append(btn('go big', tr('btn.start'), () => toOwner({ t: 'START' }), !enough));
    if (!enough) box.append(el('p', 'muted small', tr('lobby.need')));
  } else box.append(el('p', 'muted wait', tr('lobby.waitHost')));
  box.append(el('p', 'muted small', tr('lobby.practice')));
}
const SETTING_FIELDS = [
  ['rounds', v => String(v)],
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
function renderHud() {
  const playing = ss.started && !isSpectator() && (S.phase === 'LOBBY' || (S.phase === 'PLAY' && amAlive()));
  const sn = mySnake();
  const canBoost = playing && sn && sn.body.length >= B.BOOST_MIN;
  const k = [I.lang, playing, canBoost].join('|');
  if (k === keysR.hud) return;
  keysR.hud = k;
  $('#acts').hidden = !playing;
  $('#pad').hidden = !playing;
  const b = $('#b-boost');
  b.querySelector('b').textContent = tr('act.boost');
  b.disabled = !canBoost;
  if (!canBoost && boostOn) setBoost(false);
}
function renderBanner() {
  const box = $('#banner');
  const show = S.phase === 'ROUND';
  const k = [I.lang, show, S.win, S.champ, S.rnd].join('|');
  if (k === keysR.banner) return;
  keysR.banner = k;
  box.hidden = !show;
  box.replaceChildren();
  if (!show) return;
  if (S.win) {
    const line = el('div', 'bn-line');
    line.append(who(S.win, '16px'), el('span', null, tr('round.win')));
    box.append(line);
  } else box.append(el('div', 'bn-line', tr('round.draw')));
  box.append(el('p', 'bn-next'));
}

// ---------------------------------------------------------------- overlay: end + help
function setHelp(on) {
  helpOpen = on;
  keysR.over = '';
  renderOverlay();
}
function renderOverlay() {
  const ov = $('#overlay');
  const show = helpOpen || S.phase === 'END';
  const k = [I.lang, helpOpen, S.phase, S.gid, S.champ, JSON.stringify(S.score), ss.allIds().join(','), ss.isOwner(), JSON.stringify(S.watch)].join('|');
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
// ---------------------------------------------------------------- play / watch (each player)
const WATCH_KEY = 'snake-watch';
let wantWatch = (() => {
  try {
    return localStorage.getItem(WATCH_KEY) === '1';
  } catch (err) {
    return false;
  }
})();
function setWant(on) {
  wantWatch = on;
  try {
    localStorage.setItem(WATCH_KEY, on ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
  toOwner({ t: 'SEAT', watch: on });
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
  K.confirm({ title: tr('bench.ask'), body: who, text: tr('bench.askText'), yes: tr('bench.yes'), no: tr('bench.no'), onYes: () => toOwner({ t: 'BENCH', id }) });
}
// I was moved to the watchers: remember it like my own choice, and say so
function benched() {
  if (wantWatch && watchingMe()) return;
  setWant(true);
  K.toast(tr('bench.you'), 'info');
}
const watchLine = () => {
  const nw = ss.allIds().length - players().length;
  return nw ? ` · 👁 ${tr('side.watching', { n: nw })}` : '';
};
function endCard(card) {
  card.classList.add('end');
  if (S.champ) {
    card.append(el('p', 'k', tr('end.champ')));
    const c = el('div', 'champ');
    c.append(who(S.champ, '18px'));
    card.append(c);
    if (S.champ === ss.me.id) card.append(el('p', 'you-won', tr('end.youWon')));
  } else card.append(el('h1', null, tr('end.title')), el('p', 'lead', tr('end.none')));
  const tb = el('div', 'table');
  const head = el('div', 'tr th');
  head.append(el('span', null, ''), el('span', null, '🏆'), el('span', null, '📏'));
  head.children[1].title = tr('end.wins');
  head.children[2].title = tr('end.total');
  tb.append(head);
  S.pl
    .slice()
    .sort((a, b) => (S.score[b] || 0) - (S.score[a] || 0) || (S.tot[b] || 0) - (S.tot[a] || 0))
    .forEach(id => {
      const r = el('div', `tr${id === ss.me.id ? ' me' : ''}`);
      r.append(who(id, '14px'), el('span', 'num', String(S.score[id] || 0)), el('span', 'num', String(S.tot[id] || 0)));
      tb.append(r);
    });
  card.append(tb);
  const fresh = PROG.endBlock();
  if (fresh && S.pl.includes(ss.me.id)) card.append(fresh);
  card.append(watchBtn());
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) card.append(rate);
  if (ss.isOwner()) {
    const row = el('div', 'row');
    row.append(btn('ghost', tr('btn.lobby'), () => toOwner({ t: 'LOBBY' })), btn('go', tr('btn.again'), () => toOwner({ t: 'START' })));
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

// ---------------------------------------------------------------- timers: count-in, clock, banner
let lastCount = '';
function updateTimer() {
  const now = Date.now();
  const t = $('#timer');
  if (S.phase === 'PLAY' && D.end && now >= D.go) {
    const left = Math.max(0, D.end - now);
    const s = Math.ceil(left / 1000);
    t.hidden = false;
    t.querySelector('span').textContent = String(s);
    t.querySelector('b').style.width = `${Math.min(100, (left / (ROUND_S * 1000)) * 100)}%`;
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
  const nx = document.querySelector('.bn-next');
  if (nx && S.phase === 'ROUND') nx.replaceChildren(K.digits(tr(S.last ? 'round.end' : 'round.next', { n: Math.ceil(Math.max(0, D.nx - now) / 1000) })));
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
  document.querySelectorAll('#pad button').forEach(b => b.setAttribute('aria-label', tr(`dir.${b.dataset.d}`)));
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

setInterval(ownerTick, 10);
setInterval(() => {
  updateTimer();
  renderHud();
  renderHead();
  const here = ss.allIds();
  tags.forEach((f, id) => {
    if (!here.includes(id)) {
      f.remove();
      tags.delete(id);
    }
  });
}, 150);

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
  if (ss.isOwner()) onOwner(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  newPractice();
  if (ss.isOwner()) {
    if (wantWatch) S.watch = [ss.me.id];
    ensureColors();
    push();
  } else toOwner({ t: 'HELLO', watch: wantWatch });
  render();
});

// local dev only: a handle for automated tests
if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__ps = {
    PERF,
    PROG,
    get S() {
      return S;
    },
    get V() {
      return V;
    },
    get PR() {
      return PR;
    },
    get myQ() {
      return myQ;
    },
    O,
    ss,
    D,
    B,
    turn,
    setBoost,
    push,
    onTick,
    get lastTickAt() {
      return lastTickAt;
    },
  };

staticText();
render();
requestAnimationFrame(frame);
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '10px' } });
f4t.sendReady();

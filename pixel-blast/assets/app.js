// Pixel Blast — a Free4Talk External App. Up to eight blobs in a walled arena drop bombs,
// break crates, grab power-ups and blast each other; the last one standing wins the round.
// After a set time the arena closes in, ring by ring.
//
// Network (see docs/realtime-games.md): the OWNER's browser runs the rules (bombs, blasts,
// crates, items, deaths, rounds) and broadcasts the public STATE over TCP. Every player owns
// their own position and sends it over UDP; each player checks their own tile against the
// fire they can see and reports DIE, so what you see is what kills you.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const A = window.BLAST_ARENA;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'pixel-blast';
const GAME_NAME = 'Pixel Blast';
const I = K.i18n(window.BLAST_I18N, 'pixel-blast-lang');
const tr = (k, p) => I.tr(k, p);

const COLORS = ['#e43b44', '#3b5dc9', '#38b764', '#ffcd75', '#ef7d57', '#f77bb5', '#8b4fd1', '#73eff7', '#f4f4f4', '#a7f070'];
const MIN_PLAYERS = 2;
const MAX_PLAYERS = 8;
const FUSE_MS = 2400;
const FIRE_MS = 600;
const GO_MS = 3000; // 3, 2, 1 before a round
const END_GRACE = 1500; // after the last-but-one falls, wait for a double knock-out
const ROUND_MS = 4500;
const SHRINK_STEP = 280;
const BASE_SPEED = 3.3; // tiles per second
const SPEED_UP = 0.55;
const MAX_SPEED_UPS = 4;
const MAX_BOMBS = 6;
const MAX_FIRE = 8;
const START_ST = [1, 2, 0, 0]; // bombs, fire range, speed-ups, shield
const BARREL_R = 2;
const SHIELD_MS = 1200; // after a shield breaks, a moment to get out of the fire
const HALF = 0.38; // half the size of a player's box, in tiles
const SLACK = 2; // tiles the owner allows between a player's last known spot and their bomb
const OPTS = { map: ['mix', ...A.MAP_IDS], wins: [2, 3, 5], time: [60, 90, 120], items: [1, 2] };
const VENT_FIRST = 5000; // first eruption, after GO
const VENT_EVERY = 8000; // each vent group erupts this often; the two groups take turns
const VENT_WARN = 1500; // a vent glows this long before it erupts
const VENT_R = 2;
const BELT_SPEED = 2.1; // tiles per second
const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | ROUND | END
  gid: 0, // match id
  rnd: 0, // round number
  rs: 0, // bumps when everyone goes back to a spawn
  settings: { map: 'mix', wins: 3, time: 90, items: 1 },
  map: 'classic', // this round's map (in the lobby: the one picked, or classic)
  col: {}, // id -> colour index
  look: {}, // id -> hat they picked (cosmetic)
  pl: [], // players in this match
  sat: [], // who sat out the last match (they go first next time)
  watch: [], // who chose to only watch: never put in a match
  sp: {}, // id -> spawn index
  score: {}, // id -> rounds won
  kills: {}, // id -> players blasted
  dead: {}, // id -> 1 blasted, 2 crushed, 3 left
  st: {}, // id -> [bombs, fire, speed-ups, shield]
  grid: '',
  items: [], // [x, y, kind]
  bombs: [], // [x, y, range, ms left, owner]
  fires: [], // [tile index, d, ms left]
  shrink: 0,
  win: '', // round winner ('' = draw)
  champ: '', // match winner
};

// ---------------------------------------------------------------- owner (game server)
const O = { grid: A.baseGrid(), hidden: {}, bombs: [], fires: new Map(), goAt: 0, shrinkAt: 0, shrinkIdx: 0, lastShrink: 0, endAt: 0, nextAt: 0, ventK: [0, 0], lastMap: '' };
const rem = t => (t ? Math.max(0, t - Date.now()) : 0);
function snapshot() {
  const now = Date.now();
  S.grid = Array.from(O.grid, v => v.toString(36)).join('');
  S.bombs = O.bombs.map(b => [b.x, b.y, b.r, Math.max(0, b.at - now), b.o]);
  S.fires = [];
  O.fires.forEach((f, i) => f.until > now && S.fires.push([i, f.d, f.until - now]));
  return { go: rem(O.goAt), sh: rem(O.shrinkAt), nx: rem(O.nextAt), g0: O.goAt ? now - O.goAt : null };
}
function push() {
  const tm = snapshot();
  ss.broadcast({ t: 'STATE', s: S, tm });
  applyState(S, tm);
}
const SETTINGS_KEY = 'pixel-blast-settings';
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
const standing = () => {
  const here = ss.allIds();
  return S.pl.filter(id => !S.dead[id] && here.includes(id));
};
function posOf(id) {
  if (id === ss.me.id) return me;
  const p = P[id];
  return p ? { x: p.tx, y: p.ty } : null;
}

const players = () => ss.allIds().filter(id => !(S.watch || []).includes(id));
function startMatch() {
  ensureColors();
  const here = players();
  if (here.length < MIN_PLAYERS) return;
  let ids = here.slice();
  if (ids.length > MAX_PLAYERS) {
    const sat = new Set(S.sat);
    ids = [...K.shuffle(ids.filter(i => sat.has(i))), ...K.shuffle(ids.filter(i => !sat.has(i)))].slice(0, MAX_PLAYERS);
  }
  S = { ...S, pl: ids, sat: here.filter(i => !ids.includes(i)), score: {}, kills: {}, rnd: 0, gid: ((Math.random() * 2 ** 31) | 0) + 1, champ: '', win: '' };
  startRound();
}
function startRound() {
  const now = Date.now();
  let mapId = S.settings.map;
  if (!A.MAP_IDS.includes(mapId)) {
    const pool = A.MAP_IDS.filter(m => m !== O.lastMap);
    mapId = pool[Math.floor(Math.random() * pool.length)];
  }
  O.lastMap = mapId;
  const r = A.makeRound(Math.random, { map: mapId, itemP: S.settings.items === 2 ? 0.45 : 0.28, players: S.pl.length });
  O.grid = r.grid;
  O.hidden = r.hidden;
  O.bombs = [];
  O.fires = new Map();
  O.goAt = now + GO_MS;
  O.shrinkAt = O.goAt + S.settings.time * 1000;
  O.shrinkIdx = 0;
  O.endAt = 0;
  O.nextAt = 0;
  O.ventK = [0, 0];
  const sp = {};
  K.shuffle(S.pl.slice()).forEach((id, k) => (sp[id] = k));
  S = { ...S, phase: 'PLAY', map: mapId, rnd: S.rnd + 1, rs: S.rs + 1, sp, dead: {}, items: [], shrink: 0, win: '', st: Object.fromEntries(S.pl.map(id => [id, START_ST.slice()])) };
  push();
}
const lobbyMap = () => (A.MAP_IDS.includes(S.settings.map) ? S.settings.map : 'classic');
function toLobby() {
  O.grid = A.baseGrid(lobbyMap());
  O.hidden = {};
  O.bombs = [];
  O.fires = new Map();
  O.goAt = 0;
  O.shrinkAt = 0;
  O.endAt = 0;
  O.nextAt = 0;
  S = { ...S, phase: 'LOBBY', map: lobbyMap(), rs: S.rs + 1, pl: [], sp: {}, dead: {}, items: [], shrink: 0, win: '', champ: '', st: {} };
  ensureColors();
  push();
}
function best(ids) {
  const list = ids.slice().sort((a, b) => (S.score[b] || 0) - (S.score[a] || 0) || (S.kills[b] || 0) - (S.kills[a] || 0));
  if (!list.length) return '';
  const [a, b] = list;
  if (b && (S.score[a] || 0) === (S.score[b] || 0) && (S.kills[a] || 0) === (S.kills[b] || 0)) return '';
  return a;
}
function finishRound() {
  const live = standing();
  const win = live.length === 1 ? live[0] : '';
  if (win) S.score = { ...S.score, [win]: (S.score[win] || 0) + 1 };
  const here = ss.allIds();
  const present = S.pl.filter(id => here.includes(id));
  let champ = '';
  if (win && S.score[win] >= S.settings.wins) champ = win;
  else if (present.length < MIN_PLAYERS) champ = present.length === 1 ? present[0] : best(present);
  O.bombs = [];
  O.fires = new Map();
  O.endAt = 0;
  O.nextAt = Date.now() + ROUND_MS;
  S = { ...S, phase: 'ROUND', win, champ, items: S.items };
  O.over = !!champ || present.length < MIN_PLAYERS;
  push();
}
function afterRound() {
  O.nextAt = 0;
  if (O.over) {
    S = { ...S, phase: 'END' };
    push();
  } else startRound();
}

const fireKey = (x, y) => A.idx(x, y);
const curMap = () => A.map(S.map || 'classic');
const bombable = v => v === A.FLOOR || v === A.BUSH;
// no bombs on pads, vents or belts: only bare floor or ice
const bombTerrain = i => {
  const t = curMap().terr[i];
  return !t || t === A.T_ICE;
};
const passable = v => v === A.FLOOR || v === A.BUSH || v === A.PAD;
function addFire(x, y, d, by, now) {
  const i = fireKey(x, y);
  const f = O.fires.get(i);
  O.fires.set(i, { d: f && f.until > now && f.d !== d ? 'c' : d, until: now + FIRE_MS, by });
}
// Blow up these bombs and every bomb their fire reaches.
function blast(first, now) {
  const queue = first.slice();
  const done = new Set();
  const reveal = [];
  while (queue.length) {
    const b = queue.shift();
    if (done.has(b)) continue;
    done.add(b);
    O.bombs = O.bombs.filter(q => q !== b);
    addFire(b.x, b.y, 'c', b.o, now);
    Object.values(DIRS).forEach(([dx, dy]) => {
      for (let k = 1; k <= b.r; k++) {
        const x = b.x + dx * k;
        const y = b.y + dy * k;
        if (!A.inside(x, y)) break;
        const i = A.idx(x, y);
        const v = O.grid[i];
        if (v === A.WALL || v === A.DROP) break;
        const d = dx ? 'h' : 'v';
        if (v === A.BARREL) {
          // a barrel goes off like a bomb of its own
          O.grid[i] = A.FLOOR;
          addFire(x, y, d, b.o, now);
          queue.push({ x, y, o: b.o, r: BARREL_R });
          break;
        }
        if (v === A.BUSH) O.grid[i] = A.FLOOR;
        if (v === A.HARD) {
          // stone cracks on the first blast, breaks on the next one
          O.grid[i] = A.CRACK;
          addFire(x, y, d, b.o, now);
          break;
        }
        if (v === A.CRATE || v === A.CRACK) {
          O.grid[i] = A.FLOOR;
          addFire(x, y, d, b.o, now);
          if (O.hidden[i]) {
            reveal.push([x, y, O.hidden[i]]);
            delete O.hidden[i];
          }
          break;
        }
        const other = O.bombs.find(q => q.x === x && q.y === y);
        addFire(x, y, d, b.o, now);
        if (other) {
          queue.push(other);
          break;
        }
        S.items = S.items.filter(it => !(it[0] === x && it[1] === y));
      }
    });
  }
  // items from broken crates show up after the fire that freed them
  S.items = [...S.items, ...reveal];
}
function dropNext() {
  const sp = curMap().spiral;
  if (O.shrinkIdx >= sp.length) return;
  const i = sp[O.shrinkIdx++];
  O.grid[i] = A.DROP;
  delete O.hidden[i];
  const x = i % A.W;
  const y = Math.floor(i / A.W);
  O.bombs = O.bombs.filter(b => !(b.x === x && b.y === y));
  S.items = S.items.filter(it => !(it[0] === x && it[1] === y));
}
// Lava vents: two groups take turns; each eruption is a blast with no owner (nobody gets the kill).
const ventDue = (g, k) => O.goAt + VENT_FIRST + (g * VENT_EVERY) / 2 + k * VENT_EVERY;
function erupt(now) {
  const vents = curMap().vents;
  if (!vents.length || !O.goAt) return false;
  let hit = false;
  [0, 1].forEach(g => {
    if (now < ventDue(g, O.ventK[g])) return;
    while (now >= ventDue(g, O.ventK[g])) O.ventK[g]++;
    const list = vents.filter(v => v.g === g && O.grid[v.i] !== A.DROP).map(v => ({ x: v.x, y: v.y, o: '', r: VENT_R }));
    if (!list.length) return;
    blast(list, now);
    hit = true;
  });
  return hit;
}
function ownerTick() {
  if (!ss.isOwner() || !ss.started) return;
  const now = Date.now();
  let changed = false;
  if (S.phase === 'PLAY' || S.phase === 'LOBBY') {
    const due = O.bombs.filter(b => now >= b.at);
    if (due.length) {
      blast(due, now);
      changed = true;
    }
    O.fires.forEach((f, i) => f.until <= now && O.fires.delete(i));
  }
  if (S.phase === 'PLAY') {
    if (!S.shrink && O.shrinkAt && now >= O.shrinkAt) {
      S.shrink = 1;
      O.lastShrink = now - SHRINK_STEP;
      changed = true;
    }
    const spLen = curMap().spiral.length;
    if (S.shrink && O.shrinkIdx < spLen && now - O.lastShrink >= SHRINK_STEP) {
      while (now - O.lastShrink >= SHRINK_STEP && O.shrinkIdx < spLen) {
        dropNext();
        O.lastShrink += SHRINK_STEP;
      }
      changed = true;
    }
    if (erupt(now)) changed = true;
    if (!O.endAt && standing().length <= 1) O.endAt = now + END_GRACE;
    if (O.endAt && now >= O.endAt) {
      finishRound();
      return;
    }
  } else if (S.phase === 'ROUND' && O.nextAt && now >= O.nextAt) {
    afterRound();
    return;
  }
  if (changed) push();
}
function onLeave() {
  if (S.phase === 'LOBBY') {
    ensureColors();
    push();
    return;
  }
  const here = ss.allIds();
  if (S.phase === 'PLAY')
    S.pl.forEach(id => {
      if (!here.includes(id) && !S.dead[id]) S.dead = { ...S.dead, [id]: 3 };
    });
  push();
}

// Watching takes you out of the next matches; in a match it counts as leaving it.
function setWatch(id, on) {
  const w = (S.watch || []).filter(x => ss.allIds().includes(x) || x === id);
  S.watch = on ? (w.includes(id) ? w : [...w, id]) : w.filter(x => x !== id);
  if (on && S.phase === 'PLAY' && S.pl.includes(id) && !S.dead[id]) S.dead = { ...S.dead, [id]: 3 };
  push();
}
function onOwner(from, d) {
  const now = Date.now();
  switch (d.t) {
    case 'HELLO':
      ensureColors();
      if (d.watch) setWatch(from, true);
      else push();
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
    case 'BOMB': {
      const x = d.x | 0;
      const y = d.y | 0;
      const lobby = S.phase === 'LOBBY';
      if (lobby ? !ss.allIds().includes(from) : !(S.phase === 'PLAY' && alive(from) && now >= O.goAt)) return;
      if (!A.inside(x, y) || !bombable(O.grid[A.idx(x, y)]) || !bombTerrain(A.idx(x, y))) return;
      if (O.bombs.some(b => b.x === x && b.y === y)) return;
      const st = lobby ? START_ST : S.st[from];
      if (!st || O.bombs.filter(b => b.o === from).length >= st[0]) return;
      const p = posOf(from);
      if (p && Math.abs(Math.floor(p.x) - x) + Math.abs(Math.floor(p.y) - y) > SLACK) return;
      O.bombs.push({ x, y, o: from, r: st[1], at: now + FUSE_MS });
      push();
      break;
    }
    case 'PICK': {
      const x = d.x | 0;
      const y = d.y | 0;
      if (S.phase !== 'PLAY' || !alive(from)) return;
      const it = S.items.find(q => q[0] === x && q[1] === y);
      if (!it) return;
      S.items = S.items.filter(q => q !== it);
      const st = START_ST.map((v, k) => (S.st[from] || START_ST)[k] ?? v);
      if (it[2] === 'b') st[0] = Math.min(MAX_BOMBS, st[0] + 1);
      else if (it[2] === 'f') st[1] = Math.min(MAX_FIRE, st[1] + 1);
      else if (it[2] === 's') st[2] = Math.min(MAX_SPEED_UPS, st[2] + 1);
      else st[3] = 1;
      S.st = { ...S.st, [from]: st };
      push();
      break;
    }
    case 'DIE': {
      if (S.phase !== 'PLAY' || !alive(from)) return;
      const x = d.x | 0;
      const y = d.y | 0;
      const i = A.inside(x, y) ? A.idx(x, y) : -1;
      const crushed = i >= 0 && O.grid[i] === A.DROP;
      const st = S.st[from];
      if (!crushed && st && st[3] > 0) {
        // the shield takes the hit
        S.st = { ...S.st, [from]: [st[0], st[1], st[2], 0] };
        push();
        return;
      }
      S.dead = { ...S.dead, [from]: crushed ? 2 : 1 };
      const f = i >= 0 ? O.fires.get(i) : null;
      if (!crushed && f && f.by && f.by !== from && S.pl.includes(f.by)) S.kills = { ...S.kills, [f.by]: (S.kills[f.by] || 0) + 1 };
      push();
      break;
    }
    // host only
    case 'SET': {
      if (from !== ss.me.id || S.phase !== 'LOBBY') return;
      const s = { ...S.settings };
      Object.keys(OPTS).forEach(k => d[k] != null && OPTS[k].includes(d[k]) && (s[k] = d[k]));
      const newMap = s.map !== S.settings.map;
      S.settings = s;
      saveOwner();
      if (newMap) {
        // show the picked map in the lobby
        O.grid = A.baseGrid(lobbyMap());
        O.bombs = [];
        O.fires = new Map();
        S = { ...S, map: lobbyMap(), rs: S.rs + 1 };
      }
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
const me = { x: 1.5, y: 1.5, face: 'd', m: false, anim: 0, slide: '' };
const P = {}; // id -> { x, y, tx, ty, face, m, anim, last }
const D = { go: 0, sh: 0, nx: 0, g0: 0 }; // local deadlines; g0 = when this round's GO was
let G = A.baseGrid(); // the grid as I last heard it
let bombs = []; // { x, y, r, o, at }
let fires = new Map(); // tile -> { d, until }
let pend = []; // bombs I dropped that the owner has not confirmed yet
const walkOff = new Set(); // bombs I was standing on when they appeared: I may walk off them
let seenB = new Set();
const picked = new Set();
let dieKey = '';
const deadAt = {}; // id -> when I first saw them fall (for the knock-out puff)
const dropAt = {}; // tile -> when its sudden-death block landed
let shakeUntil = 0;
let shieldUntil = 0; // my shield just broke: fire cannot hurt me until then
let onPad = false;
let lastShown = new Map();

const inGame = () => S.phase !== 'LOBBY' && S.pl.includes(ss.me.id);
const watchingMe = () => (S.watch || []).includes(ss.me.id);
const isSpectator = () => (S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id)) || (S.phase === 'LOBBY' && watchingMe());
const amAlive = () => inGame() && !S.dead[ss.me.id] && dieKey !== roundKey();
const roundKey = () => `${S.gid}-${S.rnd}`;
const colorOf = id => COLORS[(S.col[id] ?? 0) % COLORS.length];
const myStats = () => (S.phase === 'LOBBY' ? START_ST : S.st[ss.me.id] || START_ST);
const bKey = (x, y) => `${x},${y}`;

function toSpawn() {
  let k;
  if (S.phase === 'LOBBY') {
    const list = ss.allIds().slice().sort();
    k = A.LOBBY_ORDER[Math.max(0, list.indexOf(ss.me.id)) % A.LOBBY_ORDER.length];
  } else k = S.sp[ss.me.id];
  if (k == null) return;
  const [x, y] = A.SPAWNS[k];
  me.x = x + 0.5;
  me.y = y + 0.5;
  me.face = 'd';
  me.slide = '';
  walkOff.clear();
  pend = [];
  lastSent = 0;
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'pixel-blast-me',
  lookKey: 'pixel-blast-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, cw: 0, rw: 0, kills: 0, best: 0, last: '', lastR: '' },
  badges: [
    { id: 'kill1', icon: '💥', need: ['kills', 1], name: ['First blast', 'Phát nổ đầu tiên'], how: ['Blast another player', 'Cho nổ trúng 1 người'] },
    { id: 'g5', icon: '🎮', need: ['g', 5], name: ['Regular', 'Quen tay'], how: ['Play 5 matches', 'Chơi 5 trận'] },
    { id: 'rw1', icon: '🥇', need: ['rw', 1], name: ['Last one standing', 'Người sống sót'], how: ['Win a round', 'Thắng 1 vòng'] },
    { id: 'cw1', icon: '🏆', need: ['cw', 1], name: ['Champion', 'Nhà vô địch'], how: ['Win a match', 'Thắng 1 trận'] },
    { id: 'best3', icon: '🔥', need: ['best', 3], name: ['Demolition', 'Phá đảo'], how: ['Blast 3 players in one match', 'Hạ 3 người trong 1 trận'] },
    { id: 'g20', icon: '🎖️', need: ['g', 20], name: ['Veteran', 'Lão làng'], how: ['Play 20 matches', 'Chơi 20 trận'] },
    { id: 'kills25', icon: '💣', need: ['kills', 25], name: ['Bomb expert', 'Chuyên gia bom'], how: ['Blast 25 players', 'Hạ tổng 25 người'] },
    { id: 'cw5', icon: '👑', need: ['cw', 5], name: ['Bomb king', 'Vua bom'], how: ['Win 5 matches', 'Thắng 5 trận'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'horns', badge: 'kill1' },
    { id: 'party', badge: 'g5' },
    { id: 'cowboy', badge: 'rw1' },
    { id: 'top', badge: 'cw1' },
    { id: 'viking', badge: 'best3' },
    { id: 'chef', badge: 'g20' },
    { id: 'wizard', badge: 'kills25' },
    { id: 'crown', badge: 'cw5' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.over = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} trận · ${r.cw} vô địch · ${r.kills} lần hạ` : `${r.g} played · ${r.cw} won · ${r.kills} blasts`) : ''),
});
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !ss.ownerId() || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}
function countRound() {
  const tag = `${S.gid}-${S.rnd}`;
  if (!S.pl.includes(ss.me.id) || PROG.rec.lastR === tag) return;
  PROG.set({ lastR: tag, rw: PROG.rec.rw + (S.win === ss.me.id ? 1 : 0) });
}
function countMatch() {
  if (!S.pl.includes(ss.me.id) || PROG.rec.last === String(S.gid)) return;
  const k = S.kills[ss.me.id] || 0;
  PROG.set({ last: String(S.gid), g: PROG.rec.g + 1, cw: PROG.rec.cw + (S.champ === ss.me.id ? 1 : 0), kills: PROG.rec.kills + k, best: Math.max(PROG.rec.best, k) }, true);
}

let prev = { phase: '', rs: -1, gid: 0, rnd: 0, dead: {}, st: '', shrink: 0, grid: '' };
function applyState(s, tm = {}) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  const now = Date.now();
  D.go = tm.go ? now + tm.go : 0;
  D.sh = tm.sh ? now + tm.sh : 0;
  D.nx = tm.nx ? now + tm.nx : 0;
  D.g0 = tm.g0 != null ? now - tm.g0 : 0;
  // grid: note new sudden-death blocks so they can fall in
  if (S.grid && S.grid !== prev.grid) {
    const ng = Uint8Array.from(S.grid, c => parseInt(c, 36) || 0);
    if (ng.length === A.W * A.H) {
      if (S.rs === prev.rs) ng.forEach((v, i) => v === A.DROP && G[i] !== A.DROP && (dropAt[i] = now));
      else Object.keys(dropAt).forEach(k => delete dropAt[k]);
      G = ng;
    }
  }
  // bombs + fire: owner sends time left; turn it into my own clock
  bombs = (S.bombs || []).map(([x, y, r, e, o]) => ({ x, y, r, o, at: now + e }));
  const nf = new Map();
  let boom = false;
  (S.fires || []).forEach(([i, d, e]) => {
    const old = fires.get(i);
    if (!old || old.until < now + e - 120) boom = boom || e > FIRE_MS - 300;
    nf.set(i, { d, until: now + e });
  });
  fires = nf;
  if (boom) {
    sound.tone([140, 90, 60], 0.12, 'sawtooth', 0.07);
    shakeUntil = now + 260;
  }
  const keys = new Set(bombs.map(b => bKey(b.x, b.y)));
  pend = pend.filter(p => !keys.has(bKey(p.x, p.y)));
  keys.forEach(k => {
    if (seenB.has(k)) return;
    const [x, y] = k.split(',').map(Number);
    if (overlapsTile(x, y)) walkOff.add(k);
  });
  seenB = keys;

  if (S.rs !== prev.rs) toSpawn();
  if (S.rnd !== prev.rnd || S.gid !== prev.gid) picked.clear();
  // who fell since last time
  Object.keys(S.dead || {}).forEach(id => {
    const fresh = !deadAt[id] || now - deadAt[id] > 2000;
    if (!prev.dead[id] && S.gid === prev.gid && S.rnd === prev.rnd && S.dead[id] !== 3 && fresh) deadAt[id] = now;
  });
  if (S.phase === 'PLAY' && S.gid === prev.gid && S.rnd === prev.rnd && S.dead[ss.me.id] && !prev.dead[ss.me.id] && dieKey !== roundKey()) {
    sound.tone([400, 200, 90], 0.12, 'square', 0.05);
    K.toast(tr('toast.out'));
  }
  // my power-ups
  const st = (S.st && S.st[ss.me.id]) || null;
  const stK = st ? st.join(',') : '';
  if (st && prev.st && stK !== prev.st && S.rnd === prev.rnd) {
    const old = prev.st.split(',').map(Number);
    const k = st[0] > old[0] ? 'b' : st[1] > old[1] ? 'f' : st[2] > old[2] ? 's' : st[3] > (old[3] || 0) ? 'h' : '';
    if (k) {
      sound.good();
      K.toast(tr(`toast.item.${k}`), 'info');
    }
  }
  if (S.phase === 'PLAY' && (prev.phase !== 'PLAY' || S.rnd !== prev.rnd)) K.toast(`🗺 ${tr(`map.${S.map || 'classic'}`)}`, 'info');
  if (S.phase === 'PLAY' && prev.phase !== 'PLAY') {
    sound.start();
    if (S.rnd === 1) PROG.clearFresh();
  }
  if (S.phase === 'ROUND' && prev.phase === 'PLAY') countRound();
  if (S.phase === 'END' && prev.phase && prev.phase !== 'END') countMatch();
  if (S.shrink && !prev.shrink && S.phase === 'PLAY') {
    sound.tone([880, 660, 880, 660], 0.14, 'square', 0.05);
    K.toast(tr('toast.sudden'));
  }
  if (S.phase === 'ROUND' && prev.phase === 'PLAY') {
    if (S.win === ss.me.id) {
      sound.win();
      K.confetti(S.champ === ss.me.id ? 90 : 40);
    } else sound.tone([392, 330, 262], 0.16, 'triangle', 0.05);
  }
  prev = { phase: S.phase, rs: S.rs, gid: S.gid, rnd: S.rnd, dead: { ...(S.dead || {}) }, st: stK, shrink: S.shrink, grid: S.grid };
  syncLook();
  render();
}

function onClient(from, d) {
  if (from !== ss.ownerId() && from !== ss.me.id) return;
  if (d.t === 'STATE') applyState(d.s, d.tm);
  else if (d.t === 'BENCHED') benched();
}
function onPos(from, d) {
  if (from === ss.me.id) return;
  if ((d.rs | 0) < S.rs) return; // sent before the last teleport
  const x = +d.x;
  const y = +d.y;
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  let p = P[from];
  if (!p) p = P[from] = { x, y, tx: x, ty: y, face: 'd', m: false, anim: 0, last: 0 };
  if ((d.rs | 0) > (p.rs | 0)) {
    p.x = x;
    p.y = y;
  }
  p.rs = d.rs | 0;
  p.tx = x;
  p.ty = y;
  p.face = DIRS[d.f] ? d.f : 'd';
  p.m = !!d.m;
  p.last = Date.now();
}

// ---------------------------------------------------------------- movement
const bombAt = (x, y) => bombs.some(b => b.x === x && b.y === y) || pend.some(b => b.x === x && b.y === y);
function overlapsTile(tx, ty) {
  return me.x + HALF > tx && me.x - HALF < tx + 1 && me.y + HALF > ty && me.y - HALF < ty + 1;
}
function walkable(tx, ty) {
  if (!A.inside(tx, ty) || !passable(G[A.idx(tx, ty)])) return false;
  return !bombAt(tx, ty) || walkOff.has(bKey(tx, ty));
}
function blockedAt(x, y) {
  const x0 = Math.floor(x - HALF);
  const x1 = Math.floor(x + HALF - 1e-6);
  const y0 = Math.floor(y - HALF);
  const y1 = Math.floor(y + HALF - 1e-6);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (!walkable(tx, ty)) return true;
  return false;
}
// One small step in a direction, with help around corners: a player a bit off the lane
// slides into it instead of snagging on the edge of a block.
function moveStep(dir, d) {
  const [dx, dy] = DIRS[dir];
  const along = dx ? 'x' : 'y';
  const across = dx ? 'y' : 'x';
  const s = dx || dy;
  const at = (a, c) => (dx ? blockedAt(a, c) : blockedAt(c, a));
  const a0 = me[along];
  const c0 = me[across];
  const lane = Math.floor(c0) + 0.5;
  if (!at(a0 + s * d, c0)) {
    me[along] = a0 + s * d;
    // drift back to the middle of the lane
    const off = lane - c0;
    if (Math.abs(off) > 1e-3) {
      const m = Math.sign(off) * Math.min(Math.abs(off), d * 0.8);
      if (!at(me[along], c0 + m)) me[across] = c0 + m;
    }
    return true;
  }
  const ahead = Math.floor(a0 + s * (HALF + d + 0.02));
  const rows = [Math.floor(c0), Math.floor(c0) - 1, Math.floor(c0) + 1].sort((p, q) => Math.abs(p + 0.5 - c0) - Math.abs(q + 0.5 - c0));
  for (const r of rows) {
    const c = r + 0.5;
    if (Math.abs(c - c0) > 0.62 || Math.abs(c - c0) < 1e-3) continue;
    const open = dx ? walkable(ahead, r) : walkable(r, ahead);
    if (!open) continue;
    const m = Math.sign(c - c0) * Math.min(Math.abs(c - c0), d);
    if (!at(a0, c0 + m)) {
      me[across] = c0 + m;
      return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------- input
const held = []; // directions held on the keyboard, newest last
const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const BOMB_KEYS = ['Space', 'Enter', 'NumpadEnter', 'KeyX', 'KeyJ', 'KeyK', 'KeyE'];
let joy = null;
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = KEYMAP[e.code];
  if (k) {
    e.preventDefault();
    if (!held.includes(k)) held.push(k);
    return;
  }
  if (e.key === 'Escape') {
    if (helpOpen) setHelp(false);
    return;
  }
  if (BOMB_KEYS.includes(e.code) && !(e.target && e.target.tagName === 'BUTTON' && e.target.id !== 'b-bomb')) {
    e.preventDefault();
    if (!e.repeat) placeBomb();
  }
});
window.addEventListener('keyup', e => {
  const k = KEYMAP[e.code];
  if (!k) return;
  const i = held.indexOf(k);
  if (i >= 0) held.splice(i, 1);
});
window.addEventListener('blur', () => {
  held.length = 0;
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
  if (held.length) return held[held.length - 1];
  const v = joyVec();
  if (!v.x && !v.y) return '';
  if (Math.abs(v.x) > Math.abs(v.y)) return v.x < 0 ? 'l' : 'r';
  return v.y < 0 ? 'u' : 'd';
}
function canMove() {
  if (!ss.started || isSpectator()) return false;
  if (S.phase === 'LOBBY') return true;
  return S.phase === 'PLAY' && amAlive() && Date.now() >= D.go;
}
function placeBomb() {
  if (!canMove()) return;
  const x = Math.floor(me.x);
  const y = Math.floor(me.y);
  if (!bombable(G[A.idx(x, y)]) || !bombTerrain(A.idx(x, y)) || bombAt(x, y)) return;
  const st = myStats();
  const mine = bombs.filter(b => b.o === ss.me.id).length + pend.length;
  if (mine >= st[0]) return;
  const now = Date.now();
  pend.push({ x, y, o: ss.me.id, r: st[1], at: now + FUSE_MS, ttl: now + 900 });
  walkOff.add(bKey(x, y));
  toOwner({ t: 'BOMB', x, y });
  sound.tone([240, 180], 0.05, 'square', 0.035);
}

// ---------------------------------------------------------------- per-frame logic
let lastT = 0;
let lastSent = 0;
let sentX = 0;
let sentY = 0;
let sentF = '';
function frame(t) {
  perfFrame(t);
  const dt = Math.min(0.05, (t - (lastT || t)) / 1000);
  lastT = t;
  step(dt);
  draw(t);
  requestAnimationFrame(frame);
}
function step(dt) {
  const now = Date.now();
  pend = pend.filter(p => p.ttl > now);
  const move = canMove();
  const dir = move ? curDir() : '';
  const under = () => curMap().terr[A.idx(Math.floor(me.x), Math.floor(me.y))];
  const go = (dd, dist) => {
    let left = dist;
    while (left > 1e-6) {
      const d = Math.min(0.08, left);
      left -= d;
      if (!moveStep(dd, d)) return false;
    }
    return true;
  };
  const speed = BASE_SPEED + SPEED_UP * myStats()[2];
  if (dir) {
    go(dir, speed * dt);
    me.m = true;
    me.face = dir;
    me.anim += dt;
    me.slide = under() === A.T_ICE ? dir : '';
  } else {
    me.m = false;
    // on ice you keep sliding until you hit something or step off it
    if (move && me.slide && under() === A.T_ICE) {
      if (!go(me.slide, speed * dt)) me.slide = '';
    } else me.slide = '';
  }
  // belts carry you along
  if (move) {
    const bd = A.BELT_DIR[under()];
    if (bd) go(bd, BELT_SPEED * dt);
  }
  teleport();
  // a bomb I stood on stops being passable once I am off it
  walkOff.forEach(k => {
    const [x, y] = k.split(',').map(Number);
    if (!overlapsTile(x, y)) walkOff.delete(k);
  });
  if (S.phase === 'PLAY' && inGame() && !S.dead[ss.me.id] && dieKey !== roundKey()) {
    const tx = Math.floor(me.x);
    const ty = Math.floor(me.y);
    const i = A.idx(tx, ty);
    const f = fires.get(i);
    const crushed = G[i] === A.DROP;
    if (f && f.until > now && !crushed && now < shieldUntil) {
      /* shield grace */
    } else if (f && f.until > now && !crushed && myStats()[3] > 0) {
      shieldUntil = now + SHIELD_MS;
      toOwner({ t: 'DIE', x: tx, y: ty });
      sound.tone([880, 440], 0.1, 'triangle', 0.05);
      K.toast(tr('toast.shield'), 'info');
    } else if ((f && f.until > now) || crushed) {
      dieKey = roundKey();
      deadAt[ss.me.id] = now;
      toOwner({ t: 'DIE', x: tx, y: ty });
      sound.tone([400, 200, 90], 0.12, 'square', 0.05);
      K.toast(tr('toast.out'));
      render();
    } else {
      const it = (S.items || []).find(q => q[0] === tx && q[1] === ty);
      if (it && !picked.has(bKey(tx, ty))) {
        picked.add(bKey(tx, ty));
        toOwner({ t: 'PICK', x: tx, y: ty });
      }
    }
  }
  // others glide toward their last reported spot
  const k = 1 - Math.exp(-dt * 16);
  Object.values(P).forEach(p => {
    const dd = Math.hypot(p.tx - p.x, p.ty - p.y);
    if (dd > 2.5) {
      p.x = p.tx;
      p.y = p.ty;
    } else {
      p.x += (p.tx - p.x) * k;
      p.y += (p.ty - p.y) * k;
    }
    if (p.m) p.anim += dt;
  });
  netSend();
}
// step on a pad, come out of the other one; step off before it works again
function teleport() {
  if (!canMove()) return;
  const tx = Math.floor(me.x);
  const ty = Math.floor(me.y);
  const m = curMap();
  const i = A.idx(tx, ty);
  const twin = m.terr[i] === A.T_PAD && G[i] !== A.DROP ? A.padTwin(m, i) : -1;
  if (twin < 0) {
    onPad = false;
    return;
  }
  if (onPad) return;
  onPad = true;
  if (!passable(G[twin])) return;
  me.x = (twin % A.W) + 0.5;
  me.y = Math.floor(twin / A.W) + 0.5;
  me.slide = '';
  sound.tone([520, 780, 1040], 0.06, 'triangle', 0.04);
}
function netSend() {
  if (!ss.started || isSpectator() || !ss.me.id) return;
  const now = Date.now();
  const moved = Math.abs(me.x - sentX) > 0.01 || Math.abs(me.y - sentY) > 0.01 || me.face !== sentF;
  if (now - lastSent < (moved ? 70 : 1000)) return;
  const others = ss.allIds().filter(id => id !== ss.me.id);
  lastSent = now;
  sentX = me.x;
  sentY = me.y;
  sentF = me.face;
  if (!others.length) return;
  f4t.sendUdpMessage(others, { t: 'P', x: Math.round(me.x * 100) / 100, y: Math.round(me.y * 100) / 100, f: me.face, m: me.m ? 1 : 0, rs: S.rs });
}

// ---------------------------------------------------------------- drawing
const g = view.getContext('2d');
let dpr = 1;
let sc = 32; // device pixels per tile
let ox = 0;
let oy = 0;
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
  sc = Math.max(6, Math.floor(Math.min(w / A.W, h / A.H)));
  ox = Math.floor((w - sc * A.W) / 2);
  oy = Math.floor((h - sc * A.H) / 2);
}
new ResizeObserver(resize).observe(view);
const stageEl = $('#stage');
new ResizeObserver(() => {
  const r = stageEl.getBoundingClientRect();
  const wide = r.width / Math.max(1, r.height) > (A.W / A.H) * 1.3;
  stageEl.classList.toggle('wide', wide);
  stageEl.classList.toggle('tall', !wide);
}).observe(stageEl);

const TX = x => ox + x * sc;
const TY = y => oy + y * sc;
function drawTile(img, x, y, dy = 0) {
  g.drawImage(img, TX(x), TY(y) + dy, sc, sc);
}
function drawBlob(x, y, id, face, moving, anim, alpha = 1) {
  const leg = moving ? Math.floor(anim * 10) % 2 : 0;
  const size = Math.round(sc * 0.92);
  const bob = moving && leg ? -Math.round(sc / 16) : 0;
  const X = Math.round(TX(x) - size / 2);
  const Y = Math.round(TY(y) + sc * 0.42 - size + bob);
  g.globalAlpha = alpha * 0.3;
  g.fillStyle = '#000';
  g.fillRect(Math.round(TX(x) - size * 0.35), Math.round(TY(y) + sc * 0.36), Math.round(size * 0.7), Math.max(2, Math.round(sc / 10)));
  g.globalAlpha = alpha;
  g.drawImage(A.blob(colorOf(id), face, leg), X, Y, size, size);
  const look = (S.look || {})[id];
  if (look) window.F4TProgress.drawHat(g, look, TX(x), Y + (size / 12) * 2.5, size / 12);
  g.globalAlpha = 1;
  return { x: TX(x), y: Y };
}
// how hot each vent group looks: 0 resting, 1/2 = about to erupt (flickers faster near the end)
function ventGlow(now, t) {
  if (S.phase !== 'PLAY' || !D.g0) return [0, 0];
  return [0, 1].map(g => {
    const since = now - D.g0 - VENT_FIRST - (g * VENT_EVERY) / 2;
    const toNext = since < 0 ? -since : VENT_EVERY - (since % VENT_EVERY);
    if (toNext > VENT_WARN) return 0;
    return Math.floor(t / (toNext < 600 ? 70 : 160)) % 2 ? 2 : 1;
  });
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
  const now = Date.now();
  g.setTransform(1, 0, 0, 1, 0, 0);
  const map = curMap();
  g.fillStyle = A.theme(map.theme).bg;
  g.fillRect(0, 0, view.width, view.height);
  g.imageSmoothingEnabled = false;
  if (now < shakeUntil && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const m = Math.max(1, Math.round(sc / 14));
    g.setTransform(1, 0, 0, 1, Math.round((Math.random() * 2 - 1) * m), Math.round((Math.random() * 2 - 1) * m));
  }
  // tiles (bushes go on top of the players later)
  const padF = Math.floor(t / 260) % 2;
  const beltF = Math.floor(t / 90) % 4;
  const ventHot = ventGlow(now, t);
  for (let y = 0; y < A.H; y++)
    for (let x = 0; x < A.W; x++) {
      const i = A.idx(x, y);
      const v = G[i];
      if (v === A.WALL) drawTile(A.wall(map.theme), x, y);
      else if (v === A.CRATE) drawTile(A.tile('crate'), x, y);
      else if (v === A.HARD) drawTile(A.tile('hard'), x, y);
      else if (v === A.CRACK) drawTile(A.tile('crack'), x, y);
      else {
        const tr0 = map.terr[i];
        if (tr0 === A.T_ICE) drawTile(A.tile('ice'), x, y);
        else drawTile(A.floor(map.theme, (x + y) % 2), x, y);
        if (tr0 === A.T_PAD) drawTile(A.pad(map.pads.findIndex(p => p.includes(i)) > 0 ? 1 : 0, padF), x, y);
        else if (tr0 === A.T_VENT) drawTile(A.vent(ventHot[map.vents.find(q => q.i === i).g]), x, y);
        else if (A.BELT_DIR[tr0]) drawTile(A.belt(A.BELT_DIR[tr0], beltF), x, y);
        if (v === A.BARREL) drawTile(A.tile('barrel'), x, y);
        else if (v === A.PAD) drawTile(A.pad(0, padF), x, y);
        else if (v === A.DROP) {
          const k = Math.min(1, (now - (dropAt[A.idx(x, y)] || 0)) / 220);
          drawTile(A.tile('drop'), x, y, -Math.round((1 - k) * sc * 1.2));
        }
      }
    }
  // items
  (S.items || []).forEach(([x, y, k]) => {
    if (picked.has(bKey(x, y))) return;
    const lift = Math.floor(t / 300) % 2 ? Math.round(sc / 16) : 0;
    drawTile(A.item(k), x, y, -lift);
  });
  // players; someone in a bush is hidden from the players still in the round
  const here = ss.allIds();
  const roster = S.phase === 'LOBBY' ? here.filter(id => !(S.watch || []).includes(id)) : S.pl;
  const seeAll = isSpectator() || (inGame() && !amAlive()) || S.phase === 'ROUND' || S.phase === 'END';
  const inBush = p => G[A.idx(Math.floor(p.x), Math.floor(p.y))] === A.BUSH;
  const people = [];
  roster.forEach(id => {
    if (!here.includes(id)) return;
    const isMe = id === ss.me.id;
    if (isMe && isSpectator()) return;
    const p = isMe ? me : P[id];
    if (!p) return;
    const out = S.phase !== 'LOBBY' && (S.dead[id] || (isMe && dieKey === roundKey()));
    if (out) {
      const since = now - (deadAt[id] || 0);
      if (since > 900 || S.dead[id] === 3) return;
      people.push({ id, p, out: true, since, isMe });
      return;
    }
    if (!isMe && !seeAll && inBush(p)) return;
    people.push({ id, p, isMe });
  });
  people.sort((a, b) => a.p.y - b.p.y);
  const shown = new Map();
  let myTop = null;
  people.forEach(({ id, p, out, since, isMe }) => safely(g, () => {
    if (out) {
      const k = since / 900;
      drawBlob(p.x, p.y - k * 0.6, id, 'x', false, 0, 1 - k);
      return;
    }
    const top = drawBlob(p.x, p.y, id, isMe ? me.face : p.face, isMe ? me.m : p.m, p.anim);
    shown.set(id, top);
    if (isMe) myTop = top;
    const st = S.phase === 'PLAY' && S.st && S.st[id];
    if (st && st[3] > 0) {
      // shield bubble
      g.strokeStyle = Math.floor(t / 200) % 2 ? '#73eff7' : '#41a6f6';
      g.lineWidth = Math.max(2, Math.round(sc / 12));
      const r = Math.round(sc * 0.52);
      g.strokeRect(Math.round(TX(p.x) - r), Math.round(TY(p.y) - r), r * 2, r * 2);
    }
  }));
  // bushes over everyone; the one I hide in is see-through for me
  const mine = A.idx(Math.floor(me.x), Math.floor(me.y));
  for (let y = 0; y < A.H; y++)
    for (let x = 0; x < A.W; x++) {
      const i = A.idx(x, y);
      if (G[i] !== A.BUSH) continue;
      g.globalAlpha = i === mine && !isSpectator() ? 0.5 : 1;
      drawTile(A.tile('bush'), x, y);
    }
  g.globalAlpha = 1;
  // bombs
  [...bombs, ...pend.filter(p => !bombs.some(b => b.x === p.x && b.y === p.y))].forEach(b => {
    const left = b.at - now;
    const hot = left < 700 && Math.floor(t / 90) % 2;
    const pulse = 1 + 0.07 * Math.sin(t / (left < 900 ? 50 : 130));
    const s = Math.round(sc * pulse);
    const off = Math.round((sc - s) / 2);
    g.drawImage(A.bomb(Math.floor(t / 120) % 2, hot), TX(b.x) + off, TY(b.y) + off, s, s);
  });
  // fire
  const ff = Math.floor(t / 70) % 2;
  fires.forEach((f, i) => {
    if (f.until <= now) return;
    drawTile(A.fire(f.d, ff), i % A.W, Math.floor(i / A.W));
  });
  // a small arrow over me
  if (myTop && S.phase === 'PLAY') {
    const z = Math.max(3, Math.round(sc / 7));
    const bob = Math.floor(t / 250) % 2 ? 0 : Math.round(sc / 16);
    const ax = myTop.x;
    const ay = myTop.y - z - bob - 2;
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
  lastShown = shown;
  g.setTransform(1, 0, 0, 1, 0, 0);
  // names only while they help: in the lobby and during the count-in
  const showTags = S.phase === 'LOBBY' || (S.phase === 'PLAY' && now < D.go);
  shown.forEach((_, id) => tagFor(id));
  placeTags(showTags ? shown : new Map());
}

// name tags: one Free4Talk name iframe per player, moved over the canvas every frame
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
    f.style.visibility = 'visible';
    f.style.transform = `translate(${Math.round(s.x / dpr - 70)}px, ${Math.round(s.y / dpr - 19)}px)`;
  });
}

// ---------------------------------------------------------------- sprites for the DOM
const urls = {};
function blobImg(id, face = 'd') {
  const col = colorOf(id);
  const key = `${col}|${face}`;
  if (!urls[key]) {
    const c = document.createElement('canvas');
    c.width = 36;
    c.height = 36;
    const cg = c.getContext('2d');
    cg.imageSmoothingEnabled = false;
    cg.drawImage(A.blob(col, face, 0), 0, 0, 36, 36);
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
  s.append(blobImg(id), K.nameFrame(f4t, id, { fontSize: size, ...extra }));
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
  const k = [I.lang, S.phase, S.rnd, S.settings.wins, isSpectator(), out, S.shrink, S.map].join('|');
  if (k === keysR.head) return;
  keysR.head = k;
  const chip = $('#phase');
  let txt = S.phase === 'LOBBY' || S.phase === 'END' ? tr(`phase.${S.phase}`) : tr('head.round', { n: S.rnd });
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
  chip.replaceChildren(b);
  const h = $('#headline');
  h.replaceChildren();
  h.classList.toggle('sudden', S.phase === 'PLAY' && !!S.shrink);
  if (S.phase === 'LOBBY') h.append(el('span', 'title', 'PIXEL BLAST'));
  else if (S.phase === 'PLAY' && S.shrink) h.append(el('span', 'sd', tr('head.sudden')));
  else {
    const mn = el('span', 'mapname', tr(`map.${S.map || 'classic'}`));
    mn.title = `${mn.textContent} · ${tr('head.first', { n: S.settings.wins })}`;
    h.append(mn);
  }
}

function renderSide() {
  const here = ss.allIds();
  const list = S.phase === 'LOBBY' ? here.filter(id => !(S.watch || []).includes(id)) : S.pl;
  const st = inGame() ? myStats() : null;
  const k = [I.lang, ss.started, S.phase, list.join(','), JSON.stringify(S.watch), JSON.stringify(S.col), JSON.stringify(S.score), JSON.stringify(S.kills), JSON.stringify(S.dead), here.join(','), st && st.join(','), S.settings.wins, S.win].join('|');
  if (k === keysR.side) return;
  keysR.side = k;
  const ms = $('#mystats');
  ms.hidden = !st || S.phase === 'END';
  ms.replaceChildren();
  if (st)
    [
      ['💣', st[0], 'stat.b'],
      ['🔥', st[1], 'stat.f'],
      ['👟', st[2], 'stat.s'],
      ...(st[3] ? [['🛡', st[3], 'stat.h']] : []),
    ].forEach(([ic, n, t]) => {
      const s = el('span', 'stat');
      s.title = tr(t);
      s.append(el('i', null, ic), el('b', 'num', String(n)));
      ms.append(s);
    });
  const box = $('#board');
  const rows = list.slice();
  if (S.phase !== 'LOBBY') rows.sort((a, b) => (S.score[b] || 0) - (S.score[a] || 0));
  // rows are kept per player so the name iframes never reload (see K.keyed)
  K.keyed(
    box,
    rows,
    id => {
      const r = el('div', 'pl');
      const nm = el('span', 'pl-name');
      nm.append(K.nameFrame(f4t, id, { fontSize: '13px' }));
      r.append(el('span', 'pl-face'), nm, el('span', 'pips'), benchBtn(id));
      return r;
    },
    (r, id) => {
      const gone = !here.includes(id);
      const dead = S.phase === 'PLAY' && !!S.dead[id];
      r.querySelector('.pl-bench').hidden = !canBench(id);
      r.className = `pl${id === ss.me.id ? ' me' : ''}${dead || gone ? ' dead' : ''}`;
      r.firstChild.replaceChildren(blobImg(id, dead ? 'x' : 'd'));
      const pips = r.querySelector('.pips');
      pips.replaceChildren();
      if (S.phase !== 'LOBBY') for (let i = 0; i < S.settings.wins; i++) pips.append(el('i', i < (S.score[id] || 0) ? 'on' : ''));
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
}

function renderLobby() {
  const box = $('#lobbybox');
  const show = S.phase === 'LOBBY' && ss.started;
  const taken = Object.entries(S.col).map(([id, c]) => `${id}:${c}`).join(',');
  const k = [I.lang, show, lobbyOpen, showSet, taken, JSON.stringify(S.settings), ss.allIds().length, ss.isOwner(), PROG.key(), JSON.stringify(S.watch)].join('|');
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
  top.append(el('h1', null, 'PIXEL BLAST'));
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
  box.append(sw, PROG.panel());
  const n = players().length;
  const nw = ss.allIds().length - n;
  const cl = el('p', 'count-line');
  cl.append(K.digits(tr(n > MAX_PLAYERS ? 'lobby.over' : 'lobby.players', { n: n + nw, m: MAX_PLAYERS }) + (nw ? ` · 👁 ${tr('side.watching', { n: nw })}` : '')));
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
  if (ss.isOwner()) {
    box.append(btn('go big', tr('btn.start'), () => toOwner({ t: 'START' }), n < MIN_PLAYERS));
    if (n < MIN_PLAYERS) box.append(el('p', 'muted small', tr('lobby.need', { n: MIN_PLAYERS })));
  } else box.append(el('p', 'muted wait', tr('lobby.waitHost')));
  box.append(el('p', 'muted small', tr('lobby.practice')));
}
const SETTING_FIELDS = [
  ['map', v => tr(`map.${v}`)],
  ['wins', v => String(v)],
  ['time', v => tr('fmt.s', { n: v })],
  ['items', v => tr(v === 2 ? 'opt.lots' : 'opt.few')],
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
  const can = canMove();
  const st = myStats();
  const mine = bombs.filter(b => b.o === ss.me.id).length + pend.length;
  const k = [I.lang, can, ss.started, S.phase, isSpectator(), mine >= st[0]].join('|');
  if (k === keysR.hud) return;
  keysR.hud = k;
  const b = $('#b-bomb');
  b.hidden = !ss.started || isSpectator() || !(S.phase === 'LOBBY' || (S.phase === 'PLAY' && inGame()));
  b.querySelector('b').textContent = tr('act.bomb');
  b.disabled = !can || mine >= st[0];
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
    line.append(who(S.win, '16px'), el('span', null, tr(S.champ === S.win ? 'round.champ' : 'round.win')));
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
const WATCH_KEY = 'blast-watch';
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
  head.append(el('span', null, ''), el('span', null, '🏆'), el('span', null, '💥'));
  tb.append(head);
  S.pl
    .slice()
    .sort((a, b) => (S.score[b] || 0) - (S.score[a] || 0) || (S.kills[b] || 0) - (S.kills[a] || 0))
    .forEach(id => {
      const r = el('div', `tr${id === ss.me.id ? ' me' : ''}`);
      r.append(who(id, '14px'), el('span', 'num', String(S.score[id] || 0)), el('span', 'num', String(S.kills[id] || 0)));
      tb.append(r);
    });
  card.append(tb);
  const fresh = PROG.endBlock();
  if (fresh) card.append(fresh);
  card.append(watchBtn());
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) card.append(rate);
  if (ss.isOwner()) {
    const row = el('div', 'row');
    row.append(btn('ghost', tr('btn.lobby'), () => toOwner({ t: 'LOBBY' })), btn('go', tr('btn.again'), () => toOwner({ t: 'START' }), players().length < MIN_PLAYERS));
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
  if (S.phase === 'PLAY' && !S.shrink && D.sh && now >= D.go) {
    const left = Math.max(0, D.sh - now);
    const s = Math.ceil(left / 1000);
    t.hidden = false;
    t.querySelector('span').textContent = String(s);
    t.querySelector('b').style.width = `${Math.min(100, (left / (S.settings.time * 1000)) * 100)}%`;
    t.classList.toggle('low', s <= 10);
  } else t.hidden = true;
  // 3, 2, 1, GO!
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
  if (nx && S.phase === 'ROUND') nx.replaceChildren(K.digits(tr(S.champ ? 'round.end' : 'round.next', { n: Math.ceil(Math.max(0, D.nx - now) / 1000) })));
}

// ---------------------------------------------------------------- static text + wiring
// background music (CC0, see assets/music/CREDITS.md) and the volume panel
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
$('#b-bomb').addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  placeBomb();
});

setInterval(ownerTick, 50);
setInterval(() => {
  updateTimer();
  renderHud();
  const here = ss.allIds();
  Object.keys(P).forEach(id => !here.includes(id) && delete P[id]);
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
  if (data.t === 'P') return onPos(from, data);
  if (ss.isOwner()) onOwner(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  if (ss.isOwner()) {
    ensureColors();
    if (wantWatch) S.watch = [ss.me.id];
    if (S.phase === 'LOBBY') {
      O.grid = A.baseGrid(lobbyMap());
      S.map = lobbyMap();
    }
    push();
  } else toOwner({ t: 'HELLO', watch: wantWatch });
  render();
});

// local dev only: a handle for automated tests
if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__pb = {
    PROG,
    PERF,
    get S() {
      return S;
    },
    get G() {
      return G;
    },
    get bombs() {
      return bombs;
    },
    get fires() {
      return fires;
    },
    O,
    me,
    P,
    ss,
    D,
    placeBomb,
    walkable,
    push,
    startMatch,
    toLobby,
    get shown() {
      return [...lastShown.keys()];
    },
  };

staticText();
render();
requestAnimationFrame(frame);
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '10px' } });
f4t.sendReady();

// Pixel Turf — a Free4Talk External App. Two teams (or up to six players on their own) run
// around a floor; every tile you step on turns your colour. When the clock runs out, the
// side that covers the most tiles wins.
//
// Network (see docs/realtime-games.md): the OWNER's browser runs the rules and owns the floor.
// Every player owns their position (UDP) and asks for the tiles they walk over with PAINT
// (TCP, batched every 100 ms). The owner checks each tile is near that player, then sends the
// changes as small numbered deltas (PT) every 100 ms and the whole floor in STATE every 3 s.
// A client paints its own tile at once (a guess the deltas correct) so walking feels instant.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const A = window.TURF;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'pixel-turf';
const GAME_NAME = 'Pixel Turf';
const I = K.i18n(window.TURF_I18N, 'pixel-turf-lang');
const tr = (k, p) => I.tr(k, p);

const MIN_PLAYERS = 2;
const MAX_PLAYERS = 12;
const MAX_SOLO = 6;
const GO_MS = 3000;
const HIDE_MS = 10000; // the last 10 s hide the score
const BASE_SPEED = 3.4; // tiles per second
const OWN_K = 1.25; // on your own colour
const FOE_K = 0.8; // on someone else's colour
const BOOST_K = 1.4;
const FX_MS = 4000; // speed and roller last this long
const STUCK_MS = 1000;
const TRAP_MS = 10000;
const ITEM_EVERY = 8000;
const MAX_ITEMS = 3;
const FLUSH_MS = 100;
const FULL_MS = 3000;
const HALF = 0.36;
const SLACK = 2; // tiles the owner allows between a player's last known spot and the tile they paint
const OPTS = { mode: ['team', 'solo'], time: [60, 90, 120] };
const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
const N = A.W * A.H;

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | END
  gid: 0,
  rs: 0, // bumps when everyone goes back to a spawn
  settings: { mode: 'team', time: 90 },
  mode: 'team', // the mode of this match (solo falls back to teams above 6 players)
  side: {}, // lobby: id -> 0 | 1 (the team they picked)
  team: {}, // match: id -> colour index
  look: {}, // id -> hat they picked (cosmetic)
  pl: [], // players in this match
  sat: [], // who sat out the last match (they go first next time)
  watch: [], // who chose to only watch: never put in a match
  sp: {}, // id -> [x, y] spawn tile
  seed: 0, // map
  paint: '', // the floor: one character per tile, '0' = bare, '1'.. = colour index + 1
  pseq: 0, // the last delta this floor includes
  items: [], // [x, y, kind]
  traps: [], // [x, y, colour, ms left]
  fx: {}, // id -> [speed ms left, roller ms left, stuck ms left]
  st: {}, // id -> [tiles painted, rival tiles taken, power-ups]
  res: null, // { cnt: [...], win: colour | -1, aw: { p: [id, n], s: [id, n], i: [id, n] } }
};

// ---------------------------------------------------------------- owner (game server)
const O = {
  map: A.makeMap(0),
  paint: new Uint8Array(N),
  delta: new Map(),
  seq: 0,
  stDirty: false,
  goAt: 0,
  endAt: 0,
  itemAt: 0,
  traps: [], // { x, y, k, until }
  fx: {}, // id -> { s, r, k } (clock times)
  lastFlush: 0,
  lastFull: 0,
};
const rem = t => (t ? Math.max(0, t - Date.now()) : 0);
function snapshot() {
  const now = Date.now();
  S.paint = Array.from(O.paint, v => v.toString(36)).join('');
  S.pseq = O.seq;
  O.traps = O.traps.filter(t => t.until > now);
  S.traps = O.traps.map(t => [t.x, t.y, t.k, t.until - now]);
  const fx = {};
  Object.entries(O.fx).forEach(([id, f]) => {
    const v = [rem(f.s), rem(f.r), rem(f.k)];
    if (v.some(Boolean)) fx[id] = v;
  });
  S.fx = fx;
  return { go: rem(O.goAt), end: rem(O.endAt) };
}
function push() {
  // the full floor replaces every delta so far
  O.delta.clear();
  O.lastFull = Date.now();
  const tm = snapshot();
  ss.broadcast({ t: 'STATE', s: S, tm });
  applyState(S, tm);
}
function syncTo(id) {
  const tm = snapshot();
  ss.send(id, { t: 'STATE', s: S, tm });
}
const SETTINGS_KEY = 'pixel-turf-settings';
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
// lobby sides: newcomers join the smaller team; people who left are dropped
function ensureSides() {
  const here = players();
  const side = {};
  Object.entries(S.side).forEach(([id, k]) => here.includes(id) && (side[id] = k));
  here.forEach(id => {
    if (side[id] != null) return;
    const a = Object.values(side).filter(k => k === 0).length;
    const b = Object.values(side).filter(k => k === 1).length;
    side[id] = a <= b ? 0 : 1;
  });
  S.side = side;
}
const sideSize = k => Object.values(S.side).filter(v => v === k).length;
// split into two teams that differ by at most one
function balance(ids, side) {
  const t = {};
  ids.forEach(id => (t[id] = side[id] === 1 ? 1 : 0));
  for (;;) {
    const a = ids.filter(id => t[id] === 0);
    const b = ids.filter(id => t[id] === 1);
    if (Math.abs(a.length - b.length) <= 1) break;
    const big = a.length > b.length ? a : b;
    const id = big[Math.floor(Math.random() * big.length)];
    t[id] = 1 - t[id];
  }
  return t;
}
const lobbySlot = id => {
  const list = ss.allIds().slice().sort();
  return Math.max(0, list.indexOf(id)) % MAX_SOLO;
};
// the colour a player paints with right now
function colourOf(id, s = S) {
  if (s.phase === 'LOBBY') return s.settings.mode === 'solo' && ss.allIds().length <= MAX_SOLO ? lobbySlot(id) : s.side[id] === 1 ? 1 : 0;
  const k = s.team[id];
  return k == null ? -1 : k;
}
const playing = id => S.pl.includes(id);
function posOf(id) {
  if (id === ss.me.id) return me;
  const p = P[id];
  return p ? { x: p.tx, y: p.ty } : null;
}
function stOf(id) {
  if (!S.st[id]) S.st = { ...S.st, [id]: [0, 0, 0] };
  return S.st[id];
}

function paintBases() {
  const put = ([bx, by], k) => {
    for (let y = by - 1; y <= by + 1; y++) for (let x = bx - 1; x <= bx + 1; x++) if (A.inside(x, y) && O.map[A.idx(x, y)] === A.FLOOR) O.paint[A.idx(x, y)] = k + 1;
  };
  if (S.mode === 'team') A.TEAM_BASE.forEach((b, k) => put(b, k));
  else S.pl.forEach(id => put(A.SOLO_BASE[S.team[id]], S.team[id]));
}
function startMatch() {
  if (S.phase === 'LOBBY') ensureSides();
  const here = players();
  if (here.length < MIN_PLAYERS) return;
  let ids = here.slice();
  if (ids.length > MAX_PLAYERS) {
    const sat = new Set(S.sat);
    ids = [...K.shuffle(ids.filter(i => sat.has(i))), ...K.shuffle(ids.filter(i => !sat.has(i)))].slice(0, MAX_PLAYERS);
  }
  const mode = S.settings.mode === 'solo' && ids.length <= MAX_SOLO ? 'solo' : 'team';
  let team = {};
  if (mode === 'solo') K.shuffle(ids.slice()).forEach((id, k) => (team[id] = k));
  else team = balance(ids, S.side);
  // spawn spots
  const sp = {};
  if (mode === 'solo') ids.forEach(id => (sp[id] = A.SOLO_BASE[team[id]].slice()));
  else
    [0, 1].forEach(k => {
      const [bx, by] = A.TEAM_BASE[k];
      K.shuffle(ids.filter(id => team[id] === k)).forEach((id, n) => {
        const [dx, dy] = A.TEAM_SLOTS[n % A.TEAM_SLOTS.length];
        sp[id] = [bx + (k ? -dx : dx), by + dy];
      });
    });
  const now = Date.now();
  const seed = ((Math.random() * 2 ** 31) | 0) + 1;
  O.map = A.makeMap(seed);
  O.paint = new Uint8Array(N);
  O.delta.clear();
  O.traps = [];
  O.fx = {};
  O.goAt = now + GO_MS;
  O.endAt = O.goAt + S.settings.time * 1000;
  O.itemAt = O.goAt + 5000;
  S = {
    ...S,
    phase: 'PLAY',
    gid: ((Math.random() * 2 ** 31) | 0) + 1,
    rs: S.rs + 1,
    mode,
    team,
    pl: ids,
    sat: here.filter(i => !ids.includes(i)),
    sp,
    seed,
    items: [],
    st: Object.fromEntries(ids.map(id => [id, [0, 0, 0]])),
    res: null,
  };
  paintBases();
  push();
}
function toLobby() {
  O.map = A.makeMap(0);
  O.paint = new Uint8Array(N);
  O.delta.clear();
  O.traps = [];
  O.fx = {};
  O.goAt = 0;
  O.endAt = 0;
  S = { ...S, phase: 'LOBBY', rs: S.rs + 1, pl: [], team: {}, sp: {}, seed: 0, items: [], st: {}, res: null };
  ensureSides();
  push();
}
function counts(paint, n) {
  const c = new Array(n).fill(0);
  paint.forEach(v => v && v <= n && c[v - 1]++);
  return c;
}
function colours() {
  return S.mode === 'solo' ? S.pl.length : 2;
}
function finish() {
  const cnt = counts(O.paint, colours());
  const top = Math.max(...cnt);
  const win = cnt.filter(v => v === top).length === 1 ? cnt.indexOf(top) : -1;
  const award = k => {
    let bestId = '';
    let n = 0;
    S.pl.forEach(id => {
      const v = (S.st[id] || [0, 0, 0])[k];
      if (v > n) {
        n = v;
        bestId = id;
      }
    });
    return bestId ? [bestId, n] : null;
  };
  O.traps = [];
  O.fx = {};
  S = { ...S, phase: 'END', items: [], res: { cnt, win, aw: { p: award(0), s: award(1), i: award(2) } } };
  push();
}

function setPaint(i, v, by) {
  const old = O.paint[i];
  if (old === v || O.map[i] !== A.FLOOR) return;
  O.paint[i] = v;
  O.delta.set(i, v);
  if (S.phase === 'PLAY' && by && playing(by)) {
    const st = stOf(by).slice();
    st[0]++;
    if (old) st[1]++;
    S.st = { ...S.st, [by]: st };
    O.stDirty = true;
  }
}
function flush(now) {
  O.lastFlush = now;
  if (!O.delta.size && !O.stDirty) return;
  O.seq++;
  const d = [];
  O.delta.forEach((v, i) => d.push(i, v));
  O.delta.clear();
  const msg = { t: 'PT', q: O.seq, d };
  if (O.stDirty) msg.st = S.st;
  O.stDirty = false;
  ss.broadcast(msg);
  onPT(msg);
}
function spawnItem(now) {
  O.itemAt = now + ITEM_EVERY;
  if (S.items.length >= MAX_ITEMS) return;
  const near = (x, y, list, r) => list.some(([bx, by]) => Math.abs(bx - x) <= r && Math.abs(by - y) <= r);
  const bases = S.mode === 'team' ? A.TEAM_BASE : S.pl.map(id => A.SOLO_BASE[S.team[id]]);
  for (let t = 0; t < 60; t++) {
    const x = 1 + Math.floor(Math.random() * (A.W - 2));
    const y = 1 + Math.floor(Math.random() * (A.H - 2));
    if (O.map[A.idx(x, y)] !== A.FLOOR || near(x, y, bases, 2) || S.items.some(it => it[0] === x && it[1] === y)) continue;
    const people = S.pl.map(posOf).filter(Boolean);
    if (people.some(p => Math.abs(Math.floor(p.x) - x) + Math.abs(Math.floor(p.y) - y) < 2)) continue;
    const r = Math.random();
    S.items = [...S.items, [x, y, r < 0.4 ? 'b' : r < 0.7 ? 's' : 'r']];
    push();
    return;
  }
}
function ownerTick() {
  if (!ss.isOwner() || !ss.started) return;
  const now = Date.now();
  if (S.phase === 'PLAY' && now >= O.endAt) {
    flush(now);
    finish();
    return;
  }
  if (now - O.lastFlush >= FLUSH_MS) flush(now);
  if (S.phase === 'PLAY' && now >= O.itemAt) spawnItem(now);
  if (S.phase === 'PLAY' && O.traps.some(t => t.until <= now)) push();
  else if (S.phase !== 'END' && now - O.lastFull >= FULL_MS) push();
}
function onLeave() {
  if (S.phase === 'LOBBY') ensureSides();
  push();
}
function near(from, x, y, r) {
  const p = posOf(from);
  if (!p) return true; // not heard from yet: trust it
  return Math.abs(Math.floor(p.x) - x) <= r && Math.abs(Math.floor(p.y) - y) <= r;
}

const players = () => ss.allIds().filter(id => !(S.watch || []).includes(id));
// Watching keeps you out of the next matches (the one running is not touched).
function setWatch(id, on) {
  const w = (S.watch || []).filter(x => ss.allIds().includes(x) || x === id);
  S.watch = on ? (w.includes(id) ? w : [...w, id]) : w.filter(x => x !== id);
  if (S.phase === 'LOBBY') ensureSides();
  push();
}
function onOwner(from, d) {
  const now = Date.now();
  switch (d.t) {
    case 'HELLO':
      if (d.watch && !(S.watch || []).includes(from)) setWatch(from, true);
      else if (S.phase === 'LOBBY') {
        ensureSides();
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
    case 'PAINT': {
      const lobby = S.phase === 'LOBBY';
      if (lobby ? !ss.allIds().includes(from) : !(S.phase === 'PLAY' && playing(from) && now >= O.goAt)) return;
      const k = colourOf(from);
      if (k < 0 || !Array.isArray(d.c)) return;
      const f = O.fx[from];
      const r = SLACK + (f && f.r > now ? 1 : 0);
      d.c.slice(0, 40).forEach(i => {
        i |= 0;
        if (i < 0 || i >= N) return;
        if (!near(from, i % A.W, Math.floor(i / A.W), r)) return;
        setPaint(i, k + 1, from);
      });
      break;
    }
    case 'PICK': {
      const x = d.x | 0;
      const y = d.y | 0;
      if (S.phase !== 'PLAY' || !playing(from) || now < O.goAt) return;
      const it = S.items.find(q => q[0] === x && q[1] === y);
      if (!it || !near(from, x, y, SLACK)) return;
      S.items = S.items.filter(q => q !== it);
      const st = stOf(from).slice();
      st[2]++;
      S.st = { ...S.st, [from]: st };
      const k = colourOf(from);
      const f = (O.fx[from] = O.fx[from] || { s: 0, r: 0, k: 0 });
      if (it[2] === 'b') {
        for (let yy = y - 2; yy <= y + 2; yy++) for (let xx = x - 2; xx <= x + 2; xx++) if (A.inside(xx, yy)) setPaint(A.idx(xx, yy), k + 1, from);
        O.traps = O.traps.filter(t => !(t.x === x && t.y === y));
        O.traps.push({ x, y, k, until: now + TRAP_MS });
      } else if (it[2] === 's') f.s = now + FX_MS;
      else f.r = now + FX_MS;
      flush(now);
      push();
      break;
    }
    case 'STUCK': {
      const x = d.x | 0;
      const y = d.y | 0;
      if (S.phase !== 'PLAY' || !playing(from)) return;
      const t = O.traps.find(q => q.x === x && q.y === y && q.until > now);
      // no distance check: getting stuck only hurts the one who asks, and their STUCK (TCP)
      // can arrive before the position (UDP) that put them on the blob
      if (!t || t.k === colourOf(from)) return;
      O.traps = O.traps.filter(q => q !== t);
      const f = (O.fx[from] = O.fx[from] || { s: 0, r: 0, k: 0 });
      f.k = now + STUCK_MS;
      push();
      break;
    }
    case 'SIDE': {
      const k = d.k === 1 ? 1 : 0;
      if (S.phase !== 'LOBBY' || S.side[from] === k) return;
      if (sideSize(k) >= MAX_PLAYERS / 2) return;
      S.side = { ...S.side, [from]: k };
      push();
      break;
    }
    // host only
    case 'SHUFFLE': {
      if (from !== ss.me.id || S.phase !== 'LOBBY') return;
      const ids = K.shuffle(ss.allIds().slice());
      const side = {};
      ids.forEach((id, n) => (side[id] = n % 2));
      S.side = side;
      push();
      break;
    }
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
const me = { x: 2.5, y: 7.5, face: 'd', m: false, anim: 0 };
const P = {}; // id -> { x, y, tx, ty, face, m, anim, last }
const D = { go: 0, end: 0 }; // local deadlines
let MAP = A.makeMap(0);
let mapSeed = 0;
const L = new Uint8Array(N); // the floor as I see it
let pseq = 0;
const guess = new Map(); // tile -> { v, until }: my own paint the owner has not confirmed yet
const freshAt = new Float64Array(N); // when a tile last changed colour (for the splash)
let sendQ = [];
let lastQ = 0;
let lastSyncAsk = 0;
const FX = {}; // id -> { s, r, k } local clock times
let traps = []; // { x, y, k, until }
const picked = new Map(); // tile -> when I asked for its item (asked again if the owner missed it)
let stuckKey = '';
let lastShown = new Map();

const inGame = () => S.phase !== 'LOBBY' && S.pl.includes(ss.me.id);
const watchingMe = () => (S.watch || []).includes(ss.me.id);
const isSpectator = () => (S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id)) || (S.phase === 'LOBBY' && watchingMe());
const myColour = () => colourOf(ss.me.id);
const bKey = (x, y) => `${x},${y}`;
const hidden = () => S.phase === 'PLAY' && D.end && D.end - Date.now() <= HIDE_MS;
const nColours = () => (S.phase === 'LOBBY' ? (S.settings.mode === 'solo' && ss.allIds().length <= MAX_SOLO ? MAX_SOLO : 2) : S.mode === 'solo' ? S.pl.length : 2);

// a team member's own shade, so players on one team can tell each other apart
function bodyColour(id) {
  const k = colourOf(id);
  const base = A.TEAMS[(k < 0 ? 0 : k) % A.TEAMS.length].c;
  if (S.phase !== 'LOBBY' && S.mode === 'solo') return base;
  const mates = (S.phase === 'LOBBY' ? ss.allIds() : S.pl).filter(q => colourOf(q) === k).sort();
  const n = mates.indexOf(id);
  const SH = [0, 0.3, -0.25, 0.5, -0.4, 0.15];
  return n > 0 ? A.shade(base, SH[n % SH.length]) : base;
}

function toSpawn() {
  let t = null;
  if (S.phase === 'LOBBY') {
    const k = myColour();
    // lobby spots are on the right: the lobby panel covers the top-left
    if (S.settings.mode === 'solo' && ss.allIds().length <= MAX_SOLO) t = A.LOBBY_SOLO[k % A.LOBBY_SOLO.length];
    else {
      const mates = ss.allIds().filter(id => colourOf(id) === k).sort();
      const [dx, dy] = A.TEAM_SLOTS[Math.max(0, mates.indexOf(ss.me.id)) % A.TEAM_SLOTS.length];
      t = [A.LOBBY_TEAM[k][0] - dx, A.LOBBY_TEAM[k][1] + dy];
    }
  } else t = S.sp[ss.me.id];
  if (!t) return;
  me.x = t[0] + 0.5;
  me.y = t[1] + 0.5;
  me.face = 'd';
  lastSent = 0;
  lastTile = -1;
}

function setTile(i, v, now) {
  if (L[i] === v) return;
  L[i] = v;
  freshAt[i] = now;
}
// take the owner's colour for a tile unless my own fresh paint is still on its way
function ownerTile(i, v, now) {
  const g = guess.get(i);
  if (g) {
    if (g.until > now && g.v !== v) return;
    guess.delete(i);
  }
  setTile(i, v, now);
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'pixel-turf-me',
  lookKey: 'pixel-turf-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, tiles: 0, steals: 0, items: 0, aw: 0, last: '' },
  badges: [
    { id: 'g1', icon: '🎨', need: ['g', 1], name: ['First coat', 'Lớp sơn đầu tiên'], how: ['Play a match', 'Chơi 1 trận'] },
    { id: 'w1', icon: '🥇', need: ['w', 1], name: ['Winning colours', 'Màu chiến thắng'], how: ['Win a match', 'Thắng 1 trận'] },
    { id: 'aw1', icon: '🏅', need: ['aw', 1], name: ['Award winner', 'Có giải'], how: ['Win one of the awards at the end', 'Nhận 1 giải cá nhân cuối trận'] },
    { id: 'tiles1k', icon: '🖌️', need: ['tiles', 1000], name: ['Painter', 'Thợ sơn'], how: ['Paint 1,000 tiles', 'Tô tổng 1.000 ô'] },
    { id: 'steal200', icon: '⚔️', need: ['steals', 200], name: ['Raider', 'Kẻ cướp màu'], how: ['Take 200 tiles from rivals', 'Cướp tổng 200 ô của đối thủ'] },
    { id: 'items25', icon: '🎁', need: ['items', 25], name: ['Collector', 'Nhà sưu tầm'], how: ['Grab 25 power-ups', 'Nhặt tổng 25 vật phẩm'] },
    { id: 'tiles10k', icon: '🌈', need: ['tiles', 10000], name: ['Master painter', 'Bậc thầy sơn'], how: ['Paint 10,000 tiles', 'Tô tổng 10.000 ô'] },
    { id: 'w10', icon: '🏆', need: ['w', 10], name: ['Champion', 'Nhà vô địch'], how: ['Win 10 matches', 'Thắng 10 trận'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'g1' },
    { id: 'propeller', badge: 'w1' },
    { id: 'party', badge: 'aw1' },
    { id: 'beanie', badge: 'tiles1k' },
    { id: 'cowboy', badge: 'steal200' },
    { id: 'chef', badge: 'items25' },
    { id: 'wizard', badge: 'tiles10k' },
    { id: 'crown', badge: 'w10' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.over = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} trận · ${r.w} thắng · ${r.tiles} ô đã tô` : `${r.g} played · ${r.w} won · ${r.tiles} tiles painted`) : ''),
});
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !ss.ownerId() || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}
function countMatch() {
  if (!S.pl.includes(ss.me.id) || PROG.rec.last === String(S.gid)) return;
  const st = (S.st && S.st[ss.me.id]) || [0, 0, 0];
  const r = S.res || { win: -1, aw: {} };
  const aw = Object.values(r.aw || {}).filter(a => a && a[0] === ss.me.id).length;
  PROG.set(
    {
      last: String(S.gid),
      g: PROG.rec.g + 1,
      w: PROG.rec.w + (r.win >= 0 && colourOf(ss.me.id) === r.win ? 1 : 0),
      tiles: PROG.rec.tiles + (st[0] || 0),
      steals: PROG.rec.steals + (st[1] || 0),
      items: PROG.rec.items + (st[2] || 0),
      aw: PROG.rec.aw + aw,
    },
    true
  );
}

let prev = { phase: '', rs: -1, gid: 0, st: '', fxK: 0, items: 0 };
function applyState(s, tm = {}) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  const now = Date.now();
  D.go = tm.go ? now + tm.go : 0;
  D.end = tm.end ? now + tm.end : 0;
  if (S.seed !== mapSeed || !MAP) {
    mapSeed = S.seed;
    MAP = A.makeMap(S.seed);
  }
  if (S.rs !== prev.rs) {
    guess.clear();
    freshAt.fill(0);
  }
  if (S.paint && S.paint.length === N) {
    const fresh = S.rs === prev.rs;
    for (let i = 0; i < N; i++) {
      const v = parseInt(S.paint[i], 36) || 0;
      if (fresh) ownerTile(i, v, now);
      else L[i] = v;
    }
    pseq = S.pseq | 0;
  }
  Object.keys(FX).forEach(id => delete FX[id]);
  Object.entries(S.fx || {}).forEach(([id, v]) => (FX[id] = { s: now + v[0], r: now + v[1], k: now + v[2] }));
  traps = (S.traps || []).map(([x, y, k, e]) => ({ x, y, k, until: now + e }));

  if (S.rs !== prev.rs) toSpawn();
  if (S.gid !== prev.gid) picked.clear();
  // my power-ups
  const st = (S.st && S.st[ss.me.id]) || null;
  const items = st ? st[2] : 0;
  if (S.phase === 'PLAY' && S.gid === prev.gid && items > prev.items) {
    sound.good();
    const f = FX[ss.me.id];
    const kind = f && f.s > now + FX_MS - 1500 ? 's' : f && f.r > now + FX_MS - 1500 ? 'r' : 'b';
    K.toast(tr(`toast.item.${kind}`), 'info');
  }
  const fk = FX[ss.me.id] ? FX[ss.me.id].k : 0;
  if (fk > now && fk - now > STUCK_MS - 400 && !(prev.fxK > now)) stuckFx();
  if (S.phase === 'PLAY' && prev.phase !== 'PLAY') {
    sound.start();
    PROG.clearFresh();
  }
  if (S.phase === 'END' && prev.phase === 'PLAY') {
    countMatch();
    endFx();
  }
  prev = { phase: S.phase, rs: S.rs, gid: S.gid, items, fxK: fk };
  syncLook();
  render();
}
function stuckFx() {
  sound.tone([300, 220, 160], 0.09, 'square', 0.05);
  K.toast(tr('toast.stuck'));
}
let endShownAt = 0;
function endFx() {
  endShownAt = Date.now();
  const r = S.res;
  if (!r) return;
  const mine = colourOf(ss.me.id);
  setTimeout(() => {
    if (S.phase !== 'END') return;
    if (inGame() && r.win === mine) {
      sound.win();
      K.confetti(70);
    } else sound.tone([392, 330, 262], 0.16, 'triangle', 0.05);
  }, REVEAL_MS);
}
function onPT(d) {
  const q = d.q | 0;
  if (q <= pseq) return;
  const now = Date.now();
  if (q !== pseq + 1 && now - lastSyncAsk > 1000) {
    // a delta went missing: ask for the whole floor
    lastSyncAsk = now;
    toOwner({ t: 'HELLO' });
  }
  pseq = q;
  const a = Array.isArray(d.d) ? d.d : [];
  for (let n = 0; n + 1 < a.length; n += 2) {
    const i = a[n] | 0;
    if (i >= 0 && i < N) ownerTile(i, a[n + 1] | 0, now);
  }
  if (d.st && typeof d.st === 'object') {
    S.st = d.st;
    updateTiles();
  }
}

function onClient(from, d) {
  if (from !== ss.ownerId() && from !== ss.me.id) return;
  if (d.t === 'STATE') applyState(d.s, d.tm);
  else if (d.t === 'PT' && from !== ss.me.id) onPT(d);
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
function walkable(tx, ty) {
  return A.inside(tx, ty) && MAP[A.idx(tx, ty)] === A.FLOOR;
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
function speedNow(now) {
  const v = L[A.idx(Math.floor(me.x), Math.floor(me.y))];
  const k = myColour();
  let s = BASE_SPEED;
  if (v && v === k + 1) s *= OWN_K;
  else if (v) s *= FOE_K;
  const f = FX[ss.me.id];
  if (f && f.s > now && S.phase === 'PLAY') s *= BOOST_K;
  return s;
}

// ---------------------------------------------------------------- input
const held = [];
const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
let joy = null;
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = KEYMAP[e.code];
  if (k) {
    e.preventDefault();
    if (!held.includes(k)) held.push(k);
    return;
  }
  if (e.key === 'Escape' && helpOpen) setHelp(false);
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
  if (S.phase === 'LOBBY') return myColour() >= 0;
  if (S.phase !== 'PLAY' || !inGame()) return false;
  const now = Date.now();
  const f = FX[ss.me.id];
  return now >= D.go && now < D.end && !(f && f.k > now);
}

// ---------------------------------------------------------------- per-frame logic
let lastT = 0;
let lastSent = 0;
let sentX = 0;
let sentY = 0;
let sentF = '';
let lastTile = -1;
function frame(t) {
  perfFrame(t);
  const dt = Math.min(0.05, (t - (lastT || t)) / 1000);
  lastT = t;
  step(dt);
  draw(t);
  requestAnimationFrame(frame);
}
// paint a tile myself (a guess) and queue it for the owner
function myPaint(i, now) {
  if (i < 0 || i >= N || MAP[i] !== A.FLOOR) return;
  const v = myColour() + 1;
  if (v <= 0) return;
  if (L[i] === v && !guess.has(i)) return;
  if (L[i] !== v) setTile(i, v, now);
  guess.set(i, { v, until: now + 700 });
  if (!sendQ.includes(i)) sendQ.push(i);
}
function step(dt) {
  const now = Date.now();
  const dir = canMove() ? curDir() : '';
  if (dir) {
    let left = speedNow(now) * dt;
    while (left > 1e-6) {
      const d = Math.min(0.08, left);
      left -= d;
      if (!moveStep(dir, d)) break;
    }
    me.m = true;
    me.face = dir;
    me.anim += dt;
  } else me.m = false;
  const paintNow = S.phase === 'LOBBY' ? ss.started && myColour() >= 0 : canMove();
  if (paintNow) {
    const tx = Math.floor(me.x);
    const ty = Math.floor(me.y);
    const i = A.idx(tx, ty);
    const v = myColour() + 1;
    if (i !== lastTile || L[i] !== v) {
      lastTile = i;
      myPaint(i, now);
      const f = FX[ss.me.id];
      if (f && f.r > now && S.phase === 'PLAY') {
        // the roller paints the tiles either side too
        const [dx, dy] = DIRS[me.face] || DIRS.d;
        [-1, 1].forEach(s => A.inside(tx + dy * s, ty + dx * s) && myPaint(A.idx(tx + dy * s, ty + dx * s), now));
      }
    }
    if (S.phase === 'PLAY') {
      const it = (S.items || []).find(q => q[0] === tx && q[1] === ty);
      if (it && now - (picked.get(bKey(tx, ty)) || 0) > 800) {
        picked.set(bKey(tx, ty), now);
        toOwner({ t: 'PICK', x: tx, y: ty });
      }
      const trap = traps.find(q => q.x === tx && q.y === ty && q.until > now && q.k !== myColour());
      const key = trap ? `${S.gid}-${trap.x},${trap.y},${Math.round(trap.until / 1000)}` : '';
      if (trap && stuckKey !== key) {
        stuckKey = key;
        FX[ss.me.id] = { ...(FX[ss.me.id] || { s: 0, r: 0 }), k: now + STUCK_MS };
        traps = traps.filter(q => q !== trap);
        toOwner({ t: 'STUCK', x: tx, y: ty });
        stuckFx();
      }
    }
  }
  if (sendQ.length && now - lastQ >= FLUSH_MS) {
    lastQ = now;
    const c = sendQ.splice(0, 40);
    toOwner({ t: 'PAINT', c });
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
let sc = 32;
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
  sc = Math.max(4, Math.floor(Math.min(w / A.W, h / A.H)));
  ox = Math.floor((w - sc * A.W) / 2);
  oy = Math.floor((h - sc * A.H) / 2);
}
new ResizeObserver(resize).observe(view);
const stageEl = $('#stage');
new ResizeObserver(() => {
  const r = stageEl.getBoundingClientRect();
  const wide = r.width / Math.max(1, r.height) > (A.W / A.H) * 1.15;
  stageEl.classList.toggle('wide', wide);
  stageEl.classList.toggle('tall', !wide);
}).observe(stageEl);

const TX = x => ox + x * sc;
const TY = y => oy + y * sc;
function drawTile(img, x, y, dy = 0) {
  g.drawImage(img, TX(x), TY(y) + dy, sc, sc);
}
function drawBlob(x, y, id, face, moving, anim) {
  const leg = moving ? Math.floor(anim * 10) % 2 : 0;
  const size = Math.round(sc * 0.92);
  const bob = moving && leg ? -Math.round(sc / 16) : 0;
  const X = Math.round(TX(x) - size / 2);
  const Y = Math.round(TY(y) + sc * 0.42 - size + bob);
  g.globalAlpha = 0.3;
  g.fillStyle = '#000';
  g.fillRect(Math.round(TX(x) - size * 0.35), Math.round(TY(y) + sc * 0.36), Math.round(size * 0.7), Math.max(2, Math.round(sc / 10)));
  g.globalAlpha = 1;
  g.drawImage(A.blob(bodyColour(id), face, leg), X, Y, size, size);
  const look = (S.look || {})[id];
  if (look) window.F4TProgress.drawHat(g, look, TX(x), Y + (size / 12) * 2.5, size / 12);
  return { x: TX(x), y: Y, size };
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
  if (!view.clientWidth) return;
  if (view.width !== Math.round(view.clientWidth * dpr)) resize();
  const now = Date.now();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#0b0d1a';
  g.fillRect(0, 0, view.width, view.height);
  g.imageSmoothingEnabled = false;
  // floor and paint
  for (let y = 0; y < A.H; y++)
    for (let x = 0; x < A.W; x++) {
      const i = A.idx(x, y);
      if (MAP[i] === A.WALL) {
        drawTile(A.tile('wall'), x, y);
        continue;
      }
      const v = L[i];
      if (v) drawTile(A.paint(v - 1, (x + y) % 2), x, y);
      else drawTile(A.tile((x + y) % 2 ? 'floor1' : 'floor0'), x, y);
    }
  // fresh splashes on top
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce)
    for (let i = 0; i < N; i++) {
      const age = now - freshAt[i];
      if (!L[i] || age > 330) continue;
      const f = age < 110 ? 0 : age < 220 ? 1 : 2;
      const s = Math.round(sc * 1.25);
      const x = i % A.W;
      const y = (i - x) / A.W;
      g.globalAlpha = f === 2 ? 0.6 : 1;
      g.drawImage(A.splash(L[i] - 1, f), Math.round(TX(x + 0.5) - s / 2), Math.round(TY(y + 0.5) - s / 2), s, s);
    }
  g.globalAlpha = 1;
  // sticky traps and items
  const wob = Math.floor(t / 260) % 2;
  traps.forEach(q => q.until > now && drawTile(A.goo(q.k, wob), q.x, q.y));
  (S.items || []).forEach(([x, y, k]) => {
    if (Date.now() - (picked.get(bKey(x, y)) || 0) < 800) return;
    const lift = Math.floor(t / 300) % 2 ? Math.round(sc / 16) : 0;
    drawTile(A.item(k), x, y, -lift);
  });
  // players
  const here = ss.allIds();
  const roster = S.phase === 'LOBBY' ? players() : S.pl;
  const people = [];
  roster.forEach(id => {
    if (!here.includes(id)) return;
    const isMe = id === ss.me.id;
    if (isMe && isSpectator()) return;
    const p = isMe ? me : P[id];
    if (!p) return;
    people.push({ id, p, isMe });
  });
  people.sort((a, b) => a.p.y - b.p.y);
  const shown = new Map();
  let myTop = null;
  people.forEach(({ id, p, isMe }) => safely(g, () => {
    const top = drawBlob(p.x, p.y, id, isMe ? me.face : p.face, isMe ? me.m : p.m, p.anim);
    shown.set(id, top);
    if (isMe) myTop = top;
    const f = FX[id];
    if (f && f.k > now) {
      // stuck in paint: goo over the feet
      const s = Math.round(sc * 0.8);
      g.drawImage(A.goo(colourOf(id) === 0 ? 1 : 0, wob), Math.round(TX(p.x) - s / 2), Math.round(TY(p.y) - s * 0.3), s, s);
    } else if (f && (f.s > now || f.r > now) && Math.floor(t / 120) % 2) {
      // a glow while boosted
      g.strokeStyle = f.s > now ? '#ffcd75' : '#a7f070';
      g.lineWidth = Math.max(2, Math.round(sc / 14));
      g.strokeRect(Math.round(top.x - top.size / 2 - 2), Math.round(top.y - 2), top.size + 4, top.size + 4);
    }
  }));
  // a small arrow over me
  if (myTop && S.phase !== 'END') {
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
    g.fillStyle = '#f4f4f4';
    g.beginPath();
    g.moveTo(ax - z, ay - 1);
    g.lineTo(ax + z, ay - 1);
    g.lineTo(ax, ay + z);
    g.fill();
  }
  lastShown = shown;
  g.setTransform(1, 0, 0, 1, 0, 0);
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
function blobImg(id) {
  const col = bodyColour(id);
  if (!urls[col]) {
    const c = document.createElement('canvas');
    c.width = 36;
    c.height = 36;
    const cg = c.getContext('2d');
    cg.imageSmoothingEnabled = false;
    cg.drawImage(A.blob(col, 'd', 0), 0, 0, 36, 36);
    urls[col] = c.toDataURL();
  }
  const img = el('img', 'blob');
  img.src = urls[col];
  img.alt = '';
  img.draggable = false;
  return img;
}
function who(id, size = '14px') {
  const s = el('span', 'who');
  s.append(blobImg(id), K.nameFrame(f4t, id, { fontSize: size }));
  return s;
}
const colourName = k => (S.mode === 'solo' && S.phase !== 'LOBBY' ? tr(`colour.${k}`) : tr(`team.${k}`));

// ---------------------------------------------------------------- render (DOM)
const keysR = { head: '', side: '', lobby: '', over: '' };
let helpOpen = false;
let lobbyOpen = true;
let showSet = false;

function render() {
  document.body.classList.toggle('mini', ss.displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  renderHead();
  renderSide();
  renderLobby();
  renderOverlay();
  updateTimer();
}

function renderHead() {
  const k = [I.lang, S.phase, isSpectator(), S.mode, S.pl.length].join('|');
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
  const h = $('#headline');
  h.replaceChildren();
  if (S.phase === 'LOBBY' || S.phase === 'END') h.append(el('span', 'title', 'PIXEL TURF'));
  else {
    const bar = el('div', 'ratio');
    bar.id = 'ratio';
    h.append(bar);
  }
  updateRatio();
}
// the share of each colour on the floor, live (hidden in the last 10 s)
let ratioKey = '';
function updateRatio() {
  const bar = $('#ratio');
  if (!bar) return;
  const n = nColours();
  const cnt = counts(L, n);
  const total = cnt.reduce((a, b) => a + b, 0) || 1;
  const hide = hidden();
  const k = [hide, cnt.join(','), I.lang].join('|');
  if (k === ratioKey && bar.childElementCount) return;
  ratioKey = k;
  bar.classList.toggle('hide', hide);
  if (hide) {
    bar.replaceChildren(el('span', 'q', '???'));
    return;
  }
  const order = S.mode === 'solo' ? S.pl.map(id => S.team[id]).sort((a, b) => a - b) : [0, 1];
  bar.replaceChildren(
    ...order.map(c => {
      const seg = el('i');
      seg.style.background = A.TEAMS[c].c;
      seg.style.flexGrow = String(cnt[c] || 0.001);
      const pct = Math.round(((cnt[c] || 0) * 100) / total);
      if (pct >= 8) seg.append(el('b', 'num', `${pct}%`));
      return seg;
    })
  );
}

function renderSide() {
  const here = ss.allIds();
  const list = S.phase === 'LOBBY' ? players() : S.pl;
  const k = [I.lang, ss.started, S.phase, JSON.stringify(S.watch), S.mode, S.settings.mode, list.join(','), JSON.stringify(S.side), JSON.stringify(S.team), here.join(','), ss.isOwner()].join('|');
  if (k === keysR.side) return updateTiles();
  keysR.side = k;
  const box = $('#board');
  box.replaceChildren();
  const groups = [];
  const solo = S.phase === 'LOBBY' ? S.settings.mode === 'solo' && here.length <= MAX_SOLO : S.mode === 'solo';
  if (solo) groups.push({ k: -1, ids: list.slice() });
  else [0, 1].forEach(c => groups.push({ k: c, ids: list.filter(id => colourOf(id) === c) }));
  groups.forEach(gr => {
    if (gr.k >= 0) {
      const h = el('div', 'team-h');
      h.style.setProperty('--c', A.TEAMS[gr.k].c);
      h.append(el('span', null, tr(`team.${gr.k}`)), el('span', 'muted', String(gr.ids.length)));
      box.append(h);
    }
    gr.ids
      .slice()
      .sort()
      .forEach(id => {
        const gone = !here.includes(id);
        const r = el('div', `pl${id === ss.me.id ? ' me' : ''}${gone ? ' dead' : ''}`);
        r.dataset.id = id;
        r.append(blobImg(id));
        const nm = el('span', 'pl-name');
        nm.append(K.nameFrame(f4t, id, { fontSize: '13px' }));
        r.append(nm);
        if (S.phase !== 'LOBBY') {
          const n = el('b', 'num tiles');
          n.title = tr('side.tiles');
          r.append(n);
        }
        if (canBench(id)) r.append(benchBtn(id));
        box.append(r);
      });
  });
  {
    const watch = S.phase === 'LOBBY' ? here.length - list.length : here.filter(id => !S.pl.includes(id)).length;
    if (watch) {
      const p = el('p', 'muted small');
      p.append(K.digits(tr('side.watching', { n: watch })));
      box.append(p);
    }
    // came in during a match (or chose to watch): the choice for the next one is here
    if (ss.started && S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id)) {
      box.append(el('p', 'muted small late', tr(watchingMe() ? 'watch.note' : 'watch.late')));
      box.append(watchBtn());
    }
  }
  updateTiles();
}
// tiles painted by each player, written into the rows without rebuilding them
function updateTiles() {
  const hide = hidden();
  document.querySelectorAll('#board .pl[data-id]').forEach(r => {
    const n = r.querySelector('.tiles');
    if (!n) return;
    const v = hide ? '?' : String((S.st[r.dataset.id] || [0])[0] || 0);
    if (n.textContent !== v) n.textContent = v;
  });
}

function renderLobby() {
  const box = $('#lobbybox');
  const show = S.phase === 'LOBBY' && ss.started;
  const n = players().length;
  const k = [I.lang, show, lobbyOpen, showSet, JSON.stringify(S.side), JSON.stringify(S.settings), n, ss.isOwner(), PROG.key(), JSON.stringify(S.watch)].join('|');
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
  top.append(el('h1', null, 'PIXEL TURF'));
  const hide = el('button', 'lb-hide', '▴');
  hide.type = 'button';
  hide.title = tr('lobby.hide');
  hide.onclick = () => {
    lobbyOpen = false;
    renderLobby();
  };
  top.append(hide);
  box.append(top, el('p', 'lead', tr('lobby.sub')));
  const solo = S.settings.mode === 'solo' && n <= MAX_SOLO;
  if (!solo && !watchingMe()) {
    const row = el('div', 'sides');
    [0, 1].forEach(c => {
      const b = el('button', `side-b${S.side[ss.me.id] === c ? ' on' : ''}`);
      b.type = 'button';
      b.style.setProperty('--c', A.TEAMS[c].c);
      b.append(el('span', null, tr(`team.${c}`)), el('b', 'num', String(sideSize(c))));
      b.disabled = S.side[ss.me.id] !== c && sideSize(c) >= MAX_PLAYERS / 2;
      b.onclick = () => {
        sound.click();
        toOwner({ t: 'SIDE', k: c });
      };
      row.append(b);
    });
    box.append(row);
    if (ss.isOwner()) box.append(btn('ghost small', `🔀 ${tr('btn.shuffle')}`, () => toOwner({ t: 'SHUFFLE' })));
    box.append(el('p', 'muted small', tr('lobby.balance')));
  }
  if (S.settings.mode === 'solo' && n > MAX_SOLO) box.append(el('p', 'note small', tr('lobby.soloFull', { n: MAX_SOLO })));
  box.append(PROG.panel());
  const cl = el('p', 'count-line');
  cl.append(K.digits(tr(n > MAX_PLAYERS ? 'lobby.over' : 'lobby.players', { n: ss.allIds().length, m: MAX_PLAYERS }) + watchLine()));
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
  ['mode', v => tr(`opt.${v}`)],
  ['time', v => tr('fmt.s', { n: v })],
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

// ---------------------------------------------------------------- overlay: results + help
const REVEAL_MS = 2600; // the result bars fill up, then the winner shows
function setHelp(on) {
  helpOpen = on;
  keysR.over = '';
  renderOverlay();
}
function renderOverlay() {
  const ov = $('#overlay');
  const show = helpOpen || S.phase === 'END';
  const k = [I.lang, helpOpen, S.phase, S.gid, ss.allIds().join(','), ss.isOwner(), JSON.stringify(S.watch)].join('|');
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
const WATCH_KEY = 'turf-watch';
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
  const r = S.res || { cnt: [], win: -1, aw: {} };
  const order = S.mode === 'solo' ? S.pl.map(id => S.team[id]) : [0, 1];
  const total = r.cnt.reduce((a, b) => a + b, 0) || 1;
  card.append(el('p', 'k', tr('end.title')));
  // the bars fill up together, then the winner shows
  const bars = el('div', 'res-bars');
  const top = Math.max(1, ...r.cnt);
  const animate = Date.now() - endShownAt < 1000 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  order
    .slice()
    .sort((a, b) => (r.cnt[b] || 0) - (r.cnt[a] || 0))
    .forEach(c => {
      const row = el('div', `res-row${c === r.win ? ' win' : ''}`);
      row.style.setProperty('--c', A.TEAMS[c].c);
      const label = el('span', 'res-name');
      if (S.mode === 'solo') {
        const id = S.pl.find(q => S.team[q] === c);
        if (id) label.append(who(id, '13px'));
      } else label.textContent = tr(`team.${c}`);
      const track = el('span', 'res-track');
      const fill = el('i');
      const full = `${((r.cnt[c] || 0) * 100) / top}%`;
      fill.style.width = animate ? '0%' : full;
      track.append(fill);
      const num = el('b', 'num', animate ? '0' : `${Math.round(((r.cnt[c] || 0) * 100) / total)}%`);
      row.append(label, track, num);
      bars.append(row);
      if (animate) {
        requestAnimationFrame(() => requestAnimationFrame(() => (fill.style.width = full)));
        const t0 = Date.now();
        const end = Math.round(((r.cnt[c] || 0) * 100) / total);
        // the card is not on the page yet: start on the next frame, stop if it is replaced
        const tick = () => {
          if (!num.isConnected) return;
          const k = Math.min(1, (Date.now() - t0) / (REVEAL_MS - 200));
          num.textContent = `${Math.round(end * k)}%`;
          if (k < 1) setTimeout(tick, 60);
        };
        requestAnimationFrame(tick);
      }
    });
  card.append(bars);
  const verdict = el('div', 'verdict');
  if (r.win < 0) verdict.append(el('h2', null, tr('end.draw')));
  else {
    const h = el('h2', null, S.mode === 'solo' ? '' : tr('end.teamWins', { t: tr(`team.${r.win}`) }));
    if (S.mode === 'solo') {
      const id = S.pl.find(q => S.team[q] === r.win);
      if (id) h.append(who(id, '18px'), el('span', null, ` ${tr('end.wins')}`));
    }
    h.style.setProperty('--c', A.TEAMS[r.win].c);
    verdict.append(h);
    if (inGame() && colourOf(ss.me.id) === r.win) verdict.append(el('p', 'you-won', tr(S.mode === 'solo' ? 'end.youWon' : 'end.yourTeam')));
  }
  if (animate) {
    verdict.classList.add('later');
    verdict.style.animationDelay = `${REVEAL_MS}ms`;
  }
  card.append(verdict);
  // awards
  const aw = el('div', 'awards');
  [
    ['p', '🎨'],
    ['s', '⚔️'],
    ['i', '🎁'],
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
  for (let i = 1; i <= 7; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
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
let wasHidden = false;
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
  const h = hidden();
  if (h && !wasHidden && inGame()) {
    K.toast(tr('toast.hidden'), 'info');
    sound.tone([660, 880], 0.08, 'square', 0.04);
  }
  wasHidden = h;
  updateTiles();
  updateRatio();
  renderMine();
}
// my own numbers: tiles painted and any power-up running
let mineKey = '';
function renderMine() {
  const box = $('#mystats');
  const now = Date.now();
  const st = inGame() && S.phase === 'PLAY' ? S.st[ss.me.id] || [0, 0, 0] : null;
  const f = FX[ss.me.id];
  const sLeft = f && f.s > now ? Math.ceil((f.s - now) / 1000) : 0;
  const rLeft = f && f.r > now ? Math.ceil((f.r - now) / 1000) : 0;
  const hide = hidden();
  const k = [I.lang, st && st[0], hide, sLeft, rLeft].join('|');
  if (k === mineKey) return;
  mineKey = k;
  box.hidden = !st;
  box.replaceChildren();
  if (!st) return;
  const add = (ic, n, title, cls = '') => {
    const s = el('span', `stat ${cls}`);
    s.title = title;
    s.append(el('i', null, ic), el('b', 'num', String(n)));
    box.append(s);
  };
  add('🎨', hide ? '?' : st[0], tr('stat.tiles'));
  if (sLeft) add('⚡', sLeft, tr('stat.speed'), 'fx');
  if (rLeft) add('🌀', rLeft, tr('stat.roller'), 'fx');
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
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
}
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  I.set(I.lang === 'vi' ? 'en' : 'vi');
  staticText();
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  ratioKey = '';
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
    if (wantWatch) S.watch = [ss.me.id];
    ensureSides();
    push();
  } else toOwner({ t: 'HELLO', watch: wantWatch });
  render();
});

// local dev only: a handle for automated tests
if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__pt = {
    PROG,
    PERF,
    get S() {
      return S;
    },
    L,
    get MAP() {
      return MAP;
    },
    O,
    me,
    P,
    ss,
    D,
    FX,
    get traps() {
      return traps;
    },
    get pseq() {
      return pseq;
    },
    counts,
    speedNow,
    push,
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

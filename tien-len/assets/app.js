// Tiến Lên (miền Nam) — a Free4Talk External App: the Vietnamese shedding card game, 2–4 players.
// The host's browser (the room OWNER at first) runs the table: it deals, checks every play and
// broadcasts the public STATE. Hands never go into the STATE: each player gets their own cards
// in a private HAND message. If the host leaves, the next player takes over; the hands went with
// the old host, so the game in play is called off (points so far are kept).

const f4t = window.Free4Talk();
const K = window.F4TKit;
const T = window.TL_RULES;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.TL_I18N, 'tl-lang');
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;

const GAME_ID = 'tien-len';
const GAME_NAME = 'Tiến Lên';
const MAX_SEATS = 4;
const OPTS = { time: [15, 20, 30], bonus: [1, 0], all: [0, 1] }; // all = nhất ăn tất
const SLACK = 1200; // ms added to every turn for network delay
const DEAL_MS = 1500; // the deal animation, added to the first turn
const dev = window.location.href.indexOf('http://localhost:3456/') === 0;
const SUIT_CH = ['♠', '♣', '♦', '♥'];

const rand = () => {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] / 4294967296;
  } catch (err) {
    return Math.random();
  }
};
const clone = o => JSON.parse(JSON.stringify(o));

// ---------------------------------------------------------------- public state (everyone gets it)
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | OVER
  host: '',
  gid: 0, // this deal; hands are tagged with it
  gn: 0, // game number since the host opened the table
  order: [], // everyone in the room, in seat order
  watch: {}, // id -> 1: only watches
  look: {}, // id -> hat
  settings: { time: 20, bonus: 1, all: 0 },
  seats: [], // { id, n (cards left), pass, out (emptied the hand), lv (left the room), place, pts (this game) }
  turn: -1,
  tk: 0, // turn counter: plays for an old turn are ignored
  table: null, // { c: [cards], k: kind, by: seat } the play to beat
  prev: null, // the play under it (shown dimmed)
  must: null, // the first play of the first game must hold this card
  places: [], // seats in the order they went out
  pts: {}, // id -> points over all games
  lastWin: '', // the last game's winner leads the next one
  fx: 0, // event counter
  ev: null, // { n, t: deal | play | pass | out, s }
  chop: null, // { n, by, of, two, amt, stack }
  pot: null, // the chop on the table now, for chặt chồng: { by, of, amt, key }
  white: null, // tới trắng: { s, why, c (the hand) }
  d3: null, // đút 3 bích: the winner went out on a lone 3♠ { s }
  rot: null, // thối at the end: [{ s, pts, items, c (the cards that cost) }]
  left: null, // the cards everyone still held at the end, face up: [[cards] per seat]
  voidN: 0, // a game was called off (host left)
  res: null, // [{ s, place, d }] at the end of a game
};
// owner only: the hands and the clock
const O = { hands: [], deadline: 0 };
// client clock (this machine's time)
const D = { deadline: 0 };
let mine = null; // my cards: { gid, c: [...] }

const mySeat = () => S.seats.findIndex(s => s.id === ss.me.id);
const seatOf = id => S.seats.findIndex(s => s.id === id);
const mini = () => document.body.classList.contains('mini');
const cardText = c => (c == null ? '' : T.RANKS[T.rankOf(c)] + SUIT_CH[T.suitOf(c)]);
const comboText = k => (k ? tr(`k.${k.t}`, { n: k.len }) : '');
const total = s => (S.pts[s.id] || 0) + (S.phase === 'PLAY' ? s.pts || 0 : 0);

// ---------------------------------------------------------------- who runs the game
// The host is S.host: the Free4Talk OWNER at first; if the host leaves or reloads, the
// player with the smallest id takes over (same rule on every screen).
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set(); // players whose app said hello
const nextHost = (skip = '') => ss.allIds().filter(id => id !== skip).sort()[0] || '';

function rem() {
  const now = Date.now();
  return { d: O.deadline ? Math.max(1, O.deadline - now) : 0 };
}
function push() {
  const tm = rem();
  ss.broadcast({ t: 'STATE', s: S, tm });
  applyState(clone(S), tm);
}
function toOwner(d) {
  if (amHost()) onOwner(ss.me.id, d);
  else if (hostId) ss.send(hostId, d);
}
// a seated player's cards, to them only
function sendHand(si) {
  const s = S.seats[si];
  if (S.phase !== 'PLAY' || !s || !O.hands[si]) return;
  const msg = { t: 'HAND', gid: S.gid, c: O.hands[si].slice() };
  if (s.id === ss.me.id) setMine(msg);
  else ss.send(s.id, msg);
}

function becomeHost() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  loadOwner();
  ownerSyncOrder();
  if (S.phase === 'LOBBY') {
    if (myWatchPref()) S.watch[ss.me.id] = 1;
    S.look[ss.me.id] = PROG.look;
  }
  push();
}
function takeover() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  O.hands = [];
  O.deadline = 0;
  loadOwner();
  if (S.phase === 'PLAY') {
    // the hands went with the old host: call the game off, keep the points
    S.phase = 'LOBBY';
    S.seats = [];
    S.table = null;
    S.prev = null;
    S.turn = -1;
    S.voidN = ++S.fx;
  } else if (S.phase === 'OVER') {
    S.phase = 'LOBBY';
    S.seats = [];
  }
  ownerSyncOrder();
  push();
}
// someone opened the app and asks who runs the game
function onWho(from) {
  seen.add(from);
  if (amHost()) {
    push();
    const si = seatOf(from);
    if (si >= 0) sendHand(si);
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

// ---------------------------------------------------------------- owner: settings, seats
function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem('tl-settings') || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem('tl-settings', JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
function ownerSyncOrder() {
  // the host first, then everyone else in the order they came
  const ids = [ss.me.id, ...ss.allIds().filter(id => id !== ss.me.id)].filter(Boolean);
  ids.forEach(id => !S.order.includes(id) && S.order.push(id));
  S.order = S.order.filter(id => ids.includes(id));
  Object.keys(S.watch).forEach(id => !ids.includes(id) && delete S.watch[id]);
  if (S.phase === 'LOBBY') Object.keys(S.look).forEach(id => !ids.includes(id) && delete S.look[id]);
}
const lobbyPlayers = () => S.order.filter(id => !S.watch[id]).slice(0, MAX_SEATS);
const validLook = l => l === '' || (window.F4TProgress && F4TProgress.valid(l) && !!F4TProgress.HATS[l]);

// ---------------------------------------------------------------- owner: the game
function startGame() {
  ownerSyncOrder();
  const ids = lobbyPlayers();
  if (ids.length < 2) return;
  const hands = T.deal(ids.length, rand);
  O.hands = hands;
  S.gn++;
  S.gid = 1 + Math.floor(rand() * 1e9);
  S.seats = ids.map(id => ({ id, n: 13, pass: false, out: false, lv: false, place: -1, pts: 0 }));
  // the last winner leads; otherwise whoever holds the lowest card dealt, and must play it
  const wi = ids.indexOf(S.lastWin);
  if (wi >= 0) {
    S.turn = wi;
    S.must = null;
  } else {
    let low = 99;
    let who = 0;
    hands.forEach((h, i) => h[0] < low && ((low = h[0]), (who = i)));
    S.turn = who;
    S.must = low;
  }
  Object.assign(S, { phase: 'PLAY', table: null, prev: null, places: [], chop: null, pot: null, white: null, d3: null, rot: null, left: null, res: null });
  // tới trắng: a hand that wins on the deal ends the game at once
  let wi2 = -1;
  let why = null;
  hands.forEach((h, i) => {
    const w = T.instant(h, wi < 0); // first game: nobody here won the last one
    if (w && (wi2 < 0 || T.WHITE.indexOf(w) < T.WHITE.indexOf(why))) {
      wi2 = i;
      why = w;
    }
  });
  if (wi2 >= 0) {
    S.white = { s: wi2, why, c: hands[wi2].slice() };
    S.places = [wi2];
    S.seats[wi2].place = 0;
    S.tk++;
    S.ev = { n: ++S.fx, t: 'deal', s: wi2 };
    push();
    S.seats.forEach((s, i) => sendHand(i));
    endGame();
    return;
  }
  S.ev = { n: ++S.fx, t: 'deal', s: S.turn };
  S.tk++;
  O.deadline = Date.now() + S.settings.time * 1000 + SLACK + DEAL_MS;
  push();
  S.seats.forEach((s, i) => sendHand(i));
}
// the next player after seat si; the table clears when everyone else passed
function advance(si) {
  const r = T.nextTurn(S.seats, si, S.table ? S.table.by : -1);
  if (r.reset) {
    S.table = null;
    S.prev = null;
    S.pot = null;
    S.seats.forEach(s => (s.pass = false));
  }
  S.turn = r.turn;
  S.tk++;
  O.deadline = r.turn >= 0 ? Date.now() + S.settings.time * 1000 + SLACK : 0;
  push();
}
function doPlay(si, cards) {
  const res = T.check(cards, O.hands[si] || [], S.table, S.must);
  if (!res.ok) return false;
  const s = S.seats[si];
  O.hands[si] = O.hands[si].filter(c => !cards.includes(c));
  s.n = O.hands[si].length;
  // chặt, chặt chồng: the last one chopped pays the whole pot (T.chopStep)
  const step = T.chopStep(S.pot, S.table, si, res.chop);
  if (step) {
    const two = T.rankOf(S.table.k.hi) === T.TWO;
    const amt = S.settings.bonus ? step.amt : 0;
    if (S.settings.bonus && step.undo) {
      if (S.seats[step.undo.by]) S.seats[step.undo.by].pts -= step.undo.amt;
      if (S.seats[step.undo.of]) S.seats[step.undo.of].pts += step.undo.amt;
    }
    s.pts += amt;
    if (S.seats[step.of]) S.seats[step.of].pts -= amt;
    S.chop = { n: ++S.fx, by: si, of: step.of, two, amt, stack: !!step.undo };
  }
  S.prev = S.table;
  S.table = { c: cards.slice().sort((a, b) => a - b), k: res.k, by: si };
  S.pot = step ? { by: si, of: step.of, amt: step.amt, key: S.table.c.join(',') } : null;
  S.must = null;
  S.ev = { n: ++S.fx, t: 'play', s: si };
  if (!s.n) {
    s.out = true;
    S.places.push(si);
    s.place = S.places.length - 1;
    S.ev = { n: S.fx, t: 'out', s: si };
    if (S.places.length === 1) {
      // chết cóng: nobody else may still hold all 13
      S.seats.forEach(x => T.isCong(x) && (x.cong = true));
      // đút 3 bích: the game stops, everyone else loses
      if (T.spade3Win(cards, s.n)) S.d3 = { s: si };
    }
  }
  sendHand(si);
  // nhất ăn tất: the game ends as soon as the first player is out
  if (T.alive(S.seats) <= 1 || (S.settings.all && s.out) || S.d3) {
    endGame();
    return true;
  }
  advance(si);
  return true;
}
function doPass(si) {
  if (!S.table || S.table.by === si) return false;
  S.seats[si].pass = true;
  S.ev = { n: ++S.fx, t: 'pass', s: si };
  advance(si);
  return true;
}
function endGame() {
  if (S.phase !== 'PLAY') return;
  const n = S.seats.length;
  const order = S.places.slice();
  const rest = (lv) => S.seats.map((s, i) => i).filter(i => !order.includes(i) && !!S.seats[i].lv === lv).sort((a, b) => S.seats[a].n - S.seats[b].n || a - b);
  order.push(...rest(false), ...rest(true));
  // tới trắng is won like nhất ăn tất
  const all = !!S.settings.all || !!S.white || !!S.d3;
  order.forEach((si, place) => {
    const s = S.seats[si];
    s.place = place;
    s.pts += T.points(n, place, all);
  });
  // thối: cards still held by a player who stayed cost them points, paid to the winner
  S.rot = [];
  S.left = S.seats.map((s, i) => (O.hands[i] ? T.sortHand(O.hands[i], false) : []));
  if (S.settings.bonus && !S.white) {
    order.slice(1).forEach(si => {
      const s = S.seats[si];
      if (s.lv || s.out || !O.hands[si]) return;
      const r = T.rot(O.hands[si]);
      if (s.cong) {
        r.items.unshift(['cong', T.CONG, []]);
        r.pts += T.CONG;
      }
      if (!r.pts) return;
      s.pts -= r.pts;
      S.seats[order[0]].pts += r.pts;
      S.rot.push({ s: si, pts: r.pts, items: r.items.map(x => x[0]), c: [].concat(...r.items.map(x => x[2])) });
    });
  }
  order.forEach(si => {
    const s = S.seats[si];
    S.pts[s.id] = (S.pts[s.id] || 0) + s.pts;
  });
  S.res = order.map(si => ({ s: si, place: S.seats[si].place, d: S.seats[si].pts }));
  S.lastWin = S.seats[order[0]].id;
  S.phase = 'OVER';
  S.turn = -1;
  O.deadline = 0;
  push();
}

function ownerTick() {
  if (!amHost() || !ss.started) return;
  if (S.phase === 'LOBBY') {
    // the room owner came back: hand the waiting room back to them
    if (!ss.isOwner()) {
      const o = ss.participants.find(p => p.role === 'OWNER');
      if (o && seen.has(o.id)) {
        S = { ...S, host: o.id };
        push();
        hostId = o.id;
      }
    }
    return;
  }
  if (S.phase !== 'PLAY') return;
  const si = S.turn;
  if (si < 0 || !S.seats[si]) return;
  // a seat that cannot play any more (left the room): move on at once
  if (!T.active(S.seats[si])) return advance(si);
  if (O.deadline && Date.now() >= O.deadline) {
    O.deadline = 0;
    // time is up: pass, or play the lowest card when leading
    if (!S.table || S.table.by === si) doPlay(si, [T.lowest(O.hands[si])]);
    else doPass(si);
  }
}

// someone left the room: their seat stops playing
function onLeave() {
  if (S.phase === 'PLAY') {
    const here = ss.allIds();
    let turnGone = false;
    S.seats.forEach((s, i) => {
      if (s.lv || here.includes(s.id)) return;
      s.lv = true;
      if (i === S.turn) turnGone = true;
    });
    ownerSyncOrder();
    if (S.seats.filter(s => !s.lv).length < 2 || T.alive(S.seats) <= 1) return endGame();
    if (turnGone) return advance(S.turn);
    return push();
  }
  ownerSyncOrder();
  push();
}

function onOwner(from, d) {
  const host = from === ss.me.id;
  switch (d.t) {
    case 'HELLO': {
      ownerSyncOrder();
      if (!S.order.includes(from)) S.order.push(from);
      if (d.watch) S.watch[from] = 1;
      else delete S.watch[from];
      if (validLook(d.l)) S.look[from] = d.l;
      push();
      const si = seatOf(from);
      return si >= 0 && sendHand(si);
    }
    case 'MINE': {
      const si = seatOf(from);
      return si >= 0 && sendHand(si);
    }
    case 'LOOK':
      if (!validLook(d.l) || S.look[from] === d.l) return;
      S.look[from] = d.l;
      return push();
    case 'WATCH':
      if (d.on) S.watch[from] = 1;
      else delete S.watch[from];
      return push();
    case 'SET':
      if (!host || S.phase === 'PLAY') return;
      Object.keys(OPTS).forEach(k => OPTS[k].includes(d[k]) && (S.settings[k] = d[k]));
      saveOwner();
      return push();
    case 'SHUFFLE':
      if (!host || S.phase !== 'LOBBY') return;
      ownerSyncOrder();
      K.shuffle(S.order, rand);
      return push();
    case 'START':
      if (!host || S.phase === 'PLAY') return;
      return startGame();
    case 'LOBBY':
      if (!host || S.phase !== 'OVER') return;
      S.phase = 'LOBBY';
      S.seats = [];
      S.table = null;
      S.prev = null;
      ownerSyncOrder();
      return push();
    case 'PLAY':
    case 'PASS': {
      if (S.phase !== 'PLAY' || d.gid !== S.gid || d.tk !== S.tk) return;
      const si = seatOf(from);
      if (si < 0 || si !== S.turn || !T.active(S.seats[si])) return;
      if (d.t === 'PASS') return doPass(si);
      const cards = Array.isArray(d.c) ? d.c.filter(c => Number.isInteger(c)) : [];
      if (!cards.length || cards.length > 13 || !doPlay(si, cards)) sendHand(si);
      return;
    }
    default:
  }
}

// ---------------------------------------------------------------- client
function onClient(from, d) {
  if (d.t === 'STATE') {
    if (!d.s || typeof d.s !== 'object' || from === ss.me.id) return;
    if (from !== hostId && from !== d.s.host) return;
    const was = hostId;
    hostId = d.s.host || from;
    applyState(d.s, d.tm || {});
    if (was !== hostId && !amHost()) toOwner({ t: 'HELLO', watch: myWatchPref(), l: PROG.look });
    return;
  }
  if (from !== hostId) return;
  if (d.t === 'HAND') setMine(d);
}
function setMine(d) {
  const ok = c => Number.isInteger(c) && c >= 0 && c < 52;
  if (!d || !Array.isArray(d.c) || d.c.length > 13 || !d.c.every(ok)) return;
  mine = { gid: d.gid, c: d.c.slice() };
  [...sel].forEach(c => !mine.c.includes(c) && sel.delete(c));
  render();
}
const myCards = () => (mine && mine.gid === S.gid ? mine.c : null);

let prev = null;
let pending = null; // my play on its way to the host: { tk, at }
function applyState(s, tm) {
  const old = prev;
  S = s;
  D.deadline = tm.d ? Date.now() + tm.d : 0;
  if (pending && pending.tk !== S.tk) pending = null;
  if (old && old.gid !== S.gid) sel.clear();
  effects(old, S);
  countProgress();
  prev = clone(S);
  render();
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'tl-me',
  lookKey: 'tl-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, ch: 0, lastG: '', lastC: '' },
  badges: [
    { id: 'g1', icon: '🃏', need: ['g', 1], name: ['First game', 'Ván đầu tiên'], how: ['Play a game', 'Chơi 1 ván'] },
    { id: 'w1', icon: '🥇', need: ['w', 1], name: ['Out first', 'Về nhất'], how: ['Win a game', 'Về nhất 1 ván'] },
    { id: 'ch1', icon: '🐷', need: ['ch', 1], name: ['Pig chopper', 'Chặt heo'], how: ['Chop once', 'Chặt 1 lần'] },
    { id: 'g10', icon: '🎮', need: ['g', 10], name: ['Regular', 'Khách quen'], how: ['Play 10 games', 'Chơi 10 ván'] },
    { id: 'ch5', icon: '⚡', need: ['ch', 5], name: ['Butcher', 'Đồ tể'], how: ['Chop 5 times', 'Chặt 5 lần'] },
    { id: 'w5', icon: '👑', need: ['w', 5], name: ['Card king', 'Vua bài'], how: ['Win 5 games', 'Về nhất 5 ván'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'g1' },
    { id: 'cap', badge: 'w1' },
    { id: 'party', badge: 'ch1' },
    { id: 'cowboy', badge: 'g10' },
    { id: 'wizard', badge: 'ch5' },
    { id: 'crown', badge: 'w5' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.result = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} ván · ${r.w} lần về nhất · ${r.ch} lần chặt` : `${r.g} games · ${r.w} won · ${r.ch} chops`) : ''),
});
function countProgress() {
  const si = mySeat();
  if (si < 0 || !S.gid) return;
  if (S.chop && S.chop.by === si && S.phase !== 'LOBBY') {
    const tag = `${S.gid}:${S.chop.n}`;
    if (PROG.rec.lastC !== tag) PROG.set({ lastC: tag, ch: PROG.rec.ch + 1 });
  }
  if (S.phase === 'OVER' && PROG.rec.lastG !== String(S.gid)) {
    PROG.set({ lastG: String(S.gid), g: PROG.rec.g + 1, w: PROG.rec.w + (S.seats[si].place === 0 ? 1 : 0) }, true);
  }
}
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !hostId || amHost() || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}

// ---------------------------------------------------------------- personal settings
function pref(k, d) {
  try {
    const v = localStorage.getItem(k);
    return v == null ? d : v === '1';
  } catch (err) {
    return d;
  }
}
function setPref(k, on) {
  try {
    localStorage.setItem(k, on ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
}
const myWatchPref = () => pref('tl-watch', false);
const bySuit = () => pref('tl-sort', false);

// ---------------------------------------------------------------- sounds
const SFX = {
  deal: () => sound.tone([1500, 1300], 0.03, 'triangle', 0.03),
  pick: () => sound.tone([1800], 0.02, 'triangle', 0.025),
  play: () => sound.tone([700, 1000], 0.05, 'triangle', 0.04),
  pass: () => sound.tone([300, 240], 0.06, 'triangle', 0.025),
  turn: () => sound.tone([660, 880, 1320], 0.08, 'triangle', 0.05),
  chop: () => sound.tone([180, 120, 90, 520, 780], 0.09, 'sawtooth', 0.05),
  win: () => sound.win(),
  lose: () => sound.tone([392, 330, 262], 0.12, 'triangle', 0.035),
  click: () => sound.click(),
};
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.12 } }) : null;
const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- layout: one design box scaled to the frame
// landscape 1000x660, portrait 480x860. Seats sit in slots around the table, me at the bottom.
const LAY = {
  land: {
    W: 1000, H: 660, pile: [500, 236], cw: 62, ch: 88, size: '', pstep: 44,
    hand: { x0: 140, x1: 852, y: 534, step: 50 }, hint: [496, 476, 'c'],
    slot: { bottom: [150, 438, ''], top: [500, 82, 'c'], left: [14, 226, ''], right: [986, 226, 'r'] },
  },
  port: {
    W: 480, H: 860, pile: [240, 368], cw: 48, ch: 68, size: 'md2', pstep: 33,
    hand: { x0: 52, x1: 474, y: 744, step: 31 }, hint: [466, 590, 'r'],
    slot: { bottom: [14, 572, ''], left: [82, 84, 'c'], top: [240, 84, 'c'], right: [398, 84, 'c'] },
  },
};
const SLOTS = { 2: ['bottom', 'top'], 3: ['bottom', 'right', 'left'], 4: ['bottom', 'right', 'top', 'left'] };
let mode = 'land';
const G = () => LAY[mode];
function fit() {
  const w = window.innerWidth || 1000;
  const h = window.innerHeight || 660;
  const m = w / h < 0.95 ? 'port' : 'land';
  const L = LAY[m];
  const scale = Math.min(w / L.W, h / L.H);
  const st = $('#stage');
  st.style.width = `${L.W}px`;
  st.style.height = `${L.H}px`;
  st.style.transform = `translate(-50%, -50%) scale(${scale})`;
  if (m !== mode) {
    mode = m;
    document.body.classList.toggle('port', m === 'port');
    Object.keys(keysR).forEach(k => (keysR[k] = ''));
    render();
  }
}
function slotOf(si) {
  const n = S.seats.length;
  const base = Math.max(0, mySeat());
  return (SLOTS[n] || SLOTS[4])[(si - base + n) % n];
}

// ---------------------------------------------------------------- cards
// 15x15, enough pixels to tell the suits apart even on the small cards
const SUIT_PX = {
  s: [
    '.......#.......',
    '......###......',
    '.....#####.....',
    '....#######....',
    '...#########...',
    '..###########..',
    '.#############.',
    '###############',
    '###############',
    '###############',
    '.######.######.',
    '..####.#.####..',
    '......###......',
    '.....#####.....',
    '....#######....',
  ],
  h: [
    '..####...####..',
    '.######.######.',
    '###############',
    '###############',
    '###############',
    '###############',
    '###############',
    '.#############.',
    '..###########..',
    '...#########...',
    '....#######....',
    '.....#####.....',
    '......###......',
    '.......#.......',
    '...............',
  ],
  d: [
    '.......#.......',
    '......###......',
    '.....#####.....',
    '....#######....',
    '...#########...',
    '..###########..',
    '.#############.',
    '###############',
    '.#############.',
    '..###########..',
    '...#########...',
    '....#######....',
    '.....#####.....',
    '......###......',
    '.......#.......',
  ],
  c: [
    '.....#####.....',
    '....#######....',
    '....#######....',
    '....#######....',
    '....#######....',
    '.....#####.....',
    '.####.###.####.',
    '######.#.######',
    '###############',
    '######.#.######',
    '######.#.######',
    '.####..#..####.',
    '......###......',
    '.....#####.....',
    '....#######....',
  ],
};
const suitCache = {};
function suitSvg(s, px) {
  const key = `${s}${px}`;
  if (suitCache[key]) return suitCache[key];
  // one path of row runs, 7.5 screen px per size step
  let d = '';
  SUIT_PX[s].forEach((row, y) => {
    for (const m of row.matchAll(/#+/g)) d += `M${m.index} ${y}h${m[0].length}v1.02h-${m[0].length}z`;
  });
  return (suitCache[key] = `<svg width="${7.5 * px}" height="${7.5 * px}" viewBox="0 0 15 15" fill="currentColor" aria-hidden="true"><path d="${d}"/></svg>`);
}
// size: '' (62x88) | md2 | sm | xs | xs2
function cardEl(c, size = '', cls = '') {
  const d = el('div', `card ${size} ${cls}`.replace(/\s+/g, ' ').trim());
  if (c == null || c < 0) {
    d.classList.add('back');
    return d;
  }
  const s = T.SUITS[T.suitOf(c)];
  d.classList.add(s === 'h' || s === 'd' ? 'red' : 'black');
  const px = size === 'xs2' ? [2, 3] : size === 'sm' ? [1.4, 3] : size === 'md2' ? [1.6, 3.6] : [2, 5];
  d.innerHTML = `<span class="r">${T.RANKS[T.rankOf(c)]}</span><span class="s1">${suitSvg(s, px[0])}</span><span class="s2">${suitSvg(s, px[1])}</span>`;
  d.dataset.c = c;
  d.setAttribute('aria-label', cardText(c));
  return d;
}

// ---------------------------------------------------------------- name + avatar
function nameNode(id, size = 15, align = 'left') {
  if (id === ss.me.id) return el('span', 'you', tr('you'));
  return K.nameFrame(f4t, id, { fontSize: `${size}px`, fontWeight: '800', textAlign: align, lineHeight: `${Math.round(size * 1.4)}px`, fontFamily: 'Baloo 2, system-ui, Segoe UI, sans-serif' });
}
function hatted(id, px) {
  const wrap = el('span', 'hatted');
  wrap.append(K.avatarFrame(f4t, id, px));
  const img = el('img', 'hat');
  img.alt = '';
  img.hidden = true;
  wrap.append(img);
  return wrap;
}
function setHat(wrap, id) {
  const img = wrap && wrap.querySelector('.hat');
  if (!img) return;
  const look = (S.look || {})[id] || '';
  if (img.dataset.l === look) return;
  img.dataset.l = look;
  img.hidden = !look;
  if (look) img.src = F4TProgress.hatUrl(look, 4);
}
function setText(node, text) {
  if (node && node.textContent !== text) node.textContent = text;
}

// ---------------------------------------------------------------- render
const keysR = {};
const seenFx = { deal: '' }; // what was already animated (kept across language / layout changes)
const SE = new Map(); // seat index -> refs
const sel = new Set(); // my selected cards
let helpOpen = false;

function render() {
  document.documentElement.lang = I.lang;
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  renderSeats();
  renderPile();
  renderHand();
  renderActions();
  renderInfo();
  renderLobby();
  renderResult();
  syncLook();
}

function renderSeats() {
  const box = $('#seats');
  const show = S.phase !== 'LOBBY';
  const key = show ? `${S.gid}|${S.seats.map(s => s.id).join(',')}|${ss.me.id}|${mode}|${I.lang}` : 'none';
  if (keysR.seats !== key) {
    keysR.seats = key;
    box.replaceChildren();
    SE.clear();
    if (show) S.seats.forEach((s, si) => SE.set(si, makeSeat(si)));
  }
  if (!show) return;
  SE.forEach((r, si) => updateSeat(r, si));
}
function makeSeat(si) {
  const s = S.seats[si];
  const me = si === mySeat();
  const slot = slotOf(si);
  const [x, y, al] = G().slot[slot];
  const root = el('div', `seat${me ? ' me' : ''}${al === 'r' ? ' rev' : ''}`);
  root.style.left = `${x}px`;
  root.style.top = `${y}px`;
  if (al === 'c') root.style.transform = 'translateX(-50%)';
  if (al === 'r') root.style.transform = 'translateX(-100%)';
  const r = { root };
  const av = el('div', 'ava');
  r.hat = hatted(s.id, mode === 'port' ? 40 : 46);
  av.append(r.hat);
  const plate = el('div', 'plate');
  const n = el('div', 'n');
  n.append(nameNode(s.id, 15, al === 'r' ? 'right' : mode === 'port' && !me ? 'center' : 'left'));
  r.c = el('div', 'c');
  r.timer = el('div', 'timer');
  r.timer.append(el('i'));
  r.timer.hidden = true;
  plate.append(n, r.c, r.timer);
  r.tag = el('div', 'tag');
  r.tag.hidden = true;
  root.append(av, plate, r.tag);
  if (!me && mode === 'land') {
    r.backs = el('div', 'backs');
    root.append(r.backs);
  }
  $('#seats').append(root);
  return r;
}
function updateSeat(r, si) {
  const s = S.seats[si];
  const play = S.phase === 'PLAY';
  const turn = play && S.turn === si;
  r.root.classList.toggle('turn', turn);
  r.root.classList.toggle('passed', play && s.pass && !s.out);
  r.root.classList.toggle('gone', !!s.lv);
  r.root.classList.toggle('done', s.place >= 0);
  setHat(r.hat, s.id);
  const pts = tr('seat.pts', { n: total(s) > 0 ? `+${total(s)}` : total(s) });
  setText(r.c, s.lv ? tr('seat.left') : `${s.cong ? `${tr('seat.cong')} · ` : ''}${tr('seat.cards', { n: s.n })} · ${pts}`);
  let tag = '';
  let cls = 'tag';
  if (s.place >= 0) {
    tag = tr(`tag.p${Math.min(3, s.place)}`);
    cls += ` place p${s.place}`;
  } else if (play && s.pass) tag = tr('tag.pass');
  else if (play && turn && !S.table) {
    tag = tr('tag.lead');
    cls += ' lead';
  }
  r.tag.hidden = !tag;
  if (tag) {
    setText(r.tag, tag);
    if (r.tag.className !== cls) r.tag.className = cls;
  }
  r.timer.hidden = !turn;
  if (r.backs) {
    const nb = play && !s.out && !s.lv ? Math.min(5, s.n) : 0;
    if (r.backs.childElementCount !== nb) {
      r.backs.replaceChildren();
      for (let i = 0; i < nb; i++) {
        const b = cardEl(-1, 'xs');
        b.style.left = `${i * 6}px`;
        b.style.transform = `rotate(${i * 6 - 12}deg)`;
        r.backs.append(b);
      }
    }
  }
}

// the play to beat in the middle, the one under it dimmed, and who played it
let pileNames = null;
function renderPile() {
  const box = $('#pile');
  const L = G();
  const play = S.phase === 'PLAY' || S.phase === 'OVER';
  // the label names: one hidden node per seat, built once per deal (no iframe churn)
  const nk = play ? `${S.gid}|${S.seats.map(s => s.id).join(',')}|${ss.me.id}|${mode}|${I.lang}` : 'none';
  if (keysR.pileNames !== nk) {
    keysR.pileNames = nk;
    keysR.pile = '';
    box.replaceChildren();
    pileNames = null;
    if (play) {
      const cards = el('div', 'pcards');
      const lab = el('div', 'plabel');
      const nm = el('span', 'nmw');
      const names = S.seats.map(s => {
        const w = el('span');
        w.append(nameNode(s.id, 16, 'right'));
        w.hidden = true;
        nm.append(w);
        return w;
      });
      const txt = el('span', 'kt');
      lab.append(nm, txt);
      const note = el('div', 'pnote');
      box.append(cards, lab, note);
      pileNames = { cards, lab, names, txt, note };
    }
  }
  if (!pileNames) return;
  const tb = S.table;
  const pv = S.prev;
  const key = `${S.gid}|${tb ? tb.c.join(',') : ''}|${pv ? pv.c.join(',') : ''}|${S.must}|${mode}|${I.lang}`;
  if (keysR.pile === key) return;
  const fresh = tb && keysR.pile && !keysR.pile.startsWith(`${S.gid}|${tb.c.join(',')}|`);
  keysR.pile = key;
  const { cards, lab, names, txt, note } = pileNames;
  cards.replaceChildren();
  const [cx, cy] = L.pile;
  if (pv) {
    const step = mode === 'port' ? 18 : 24;
    const w = mode === 'port' ? 26 : 40;
    const x0 = cx - ((pv.c.length - 1) * step + w) / 2 - (mode === 'port' ? 30 : 60);
    pv.c.forEach((c, i) => {
      const d = cardEl(c, mode === 'port' ? 'xs2' : 'sm', 'dim');
      d.style.position = 'absolute';
      d.style.left = `${x0 + i * step}px`;
      d.style.top = `${cy - L.ch / 2 - (mode === 'port' ? 26 : 34)}px`;
      cards.append(d);
    });
  }
  if (tb) {
    const n = tb.c.length;
    const step = Math.min(L.pstep, (mode === 'port' ? 400 : 560) / Math.max(1, n));
    const x0 = cx - ((n - 1) * step + L.cw) / 2;
    tb.c.forEach((c, i) => {
      const d = cardEl(c, L.size, fresh && !mini() && !reducedMotion() ? 'drop' : '');
      d.style.left = `${x0 + i * step}px`;
      d.style.top = `${cy - L.ch / 2}px`;
      d.style.rotate = `${(i - (n - 1) / 2) * 3}deg`;
      if (fresh) d.style.animationDelay = `${i * 0.03}s`;
      cards.append(d);
    });
  }
  names.forEach((w, i) => (w.hidden = !tb || tb.by !== i));
  lab.hidden = !tb;
  lab.style.left = `${cx}px`;
  lab.style.top = `${cy + L.ch / 2 + 12}px`;
  setText(txt, tb ? `· ${comboText(tb.k)}` : '');
  const nt = S.phase === 'PLAY' && !tb ? (S.must != null ? tr('pile.must', { c: cardText(S.must) }) : tr('pile.empty')) : '';
  note.hidden = !nt;
  setText(note, nt);
  note.style.left = `${cx}px`;
  note.style.top = `${cy - 12}px`;
}

// my cards, fanned at the bottom; tap to pick
function handOrder() {
  const c = myCards();
  return c ? T.sortHand(c, bySuit()) : [];
}
function renderHand() {
  const box = $('#hand');
  const si = mySeat();
  const s = si >= 0 ? S.seats[si] : null;
  const has = S.phase === 'PLAY' && s && !s.out && !s.lv && myCards();
  const cards = has ? handOrder() : [];
  const L = G();
  const key = has ? `${S.gid}|${cards.join(',')}|${mode}` : 'none';
  if (keysR.hand !== key) {
    keysR.hand = key;
    const fresh = has && seenFx.deal !== String(S.gid);
    if (has) seenFx.deal = String(S.gid);
    box.replaceChildren();
    const n = cards.length;
    const H = L.hand;
    const step = n > 1 ? Math.min(H.step, (H.x1 - H.x0 - L.cw) / (n - 1)) : 0;
    const x0 = (H.x0 + H.x1) / 2 - ((n - 1) * step + L.cw) / 2;
    cards.forEach((c, i) => {
      const d = cardEl(c, L.size, fresh && !mini() && !reducedMotion() ? 'dealt' : '');
      d.style.left = `${x0 + i * step}px`;
      d.style.top = `${H.y}px`;
      if (fresh) d.style.animationDelay = `${i * 0.06}s`;
      d.onclick = () => pick(c);
      box.append(d);
    });
  }
  const tip = myTurn() && !pending ? tipFor() : null;
  box.querySelectorAll('.card').forEach(d => {
    const c = Number(d.dataset.c);
    d.classList.toggle('sel', sel.has(c));
    d.classList.toggle('tip', !!tip && tip.includes(c));
  });
  box.classList.toggle('off', !has);
  renderHint();
}
function pick(c) {
  if (!myCards() || !myCards().includes(c)) return;
  if (sel.has(c)) sel.delete(c);
  else sel.add(c);
  SFX.pick();
  renderHand();
  renderActions();
}
const myTurn = () => S.phase === 'PLAY' && mySeat() >= 0 && S.turn === mySeat();
// the hint: plays that work now, best first. On my turn the best one glows; once I pick cards,
// the best play that holds all of them glows instead (pick 3 of 3 4 4 5 5 6: 3 4 5 glows)
const TIP = { key: '', list: [] };
function tips() {
  const c = myCards();
  if (!c || !myTurn()) return [];
  const lead = !S.table || S.table.by === mySeat();
  const key = `${S.gid}|${S.tk}|${c.join(',')}`;
  if (TIP.key !== key) Object.assign(TIP, { key, list: T.suggest(c, lead ? null : S.table, S.must) });
  return TIP.list;
}
// the glowing hint: only with nothing picked, and only if I keep hints on
const tipOn = () => pref('tl-tip', true);
function tipFor() {
  if (sel.size || !tipOn()) return null;
  return tips()[0] || null;
}
// is my pick playable now?
function myCheck() {
  const c = myCards();
  if (!c) return null;
  // nothing picked: Play plays the glowing hint
  const pick = sel.size ? [...sel] : myTurn() ? tipFor() : null;
  if (!pick) return null;
  return T.check(pick, c, S.table, S.must);
}
const myPlay = () => (sel.size ? [...sel] : tipFor() || []);
function renderHint() {
  const h = $('#hint');
  const si = mySeat();
  const has = S.phase === 'PLAY' && si >= 0 && !S.seats[si].out && !S.seats[si].lv && myCards();
  let text = '';
  let cls = '';
  if (has && myTurn()) {
    const r = myCheck();
    const lead = !S.table || S.table.by === si;
    if (!r) {
      text = lead ? (S.must != null ? tr('hint.must', { c: cardText(S.must) }) : tr('hint.lead')) : tips().length ? tr('hint.follow') : tr('hint.none');
      if (!lead && !tips().length) cls = 'bad';
    } else if (r.ok) {
      text = tr(sel.size ? (r.chop ? 'hint.chop' : 'hint.ok') : r.chop ? 'hint.tipChop' : 'hint.tip', { k: comboText(r.k) });
      cls = r.chop ? 'chop' : 'ok';
    } else {
      text = r.why === 'must' ? tr('hint.mustc', { c: cardText(S.must) }) : r.why === 'low' ? tr('hint.low') : tr('hint.combo');
      cls = 'bad';
    }
  } else if (has && sel.size) {
    const k = T.kind([...sel]);
    if (k) {
      text = comboText(k);
      cls = 'ok';
    }
  }
  h.hidden = !text;
  if (!text) return;
  setText(h, text);
  if (h.className !== cls) h.className = cls;
  const [x, y, al] = G().hint;
  h.style.left = `${x}px`;
  h.style.top = `${y}px`;
  h.style.transform = al === 'c' ? 'translateX(-50%)' : al === 'r' ? 'translateX(-100%)' : '';
}

function renderActions() {
  const box = $('#actions');
  const si = mySeat();
  const play = S.phase === 'PLAY';
  box.hidden = !play;
  if (!play) return;
  const s = si >= 0 ? S.seats[si] : null;
  const state = !s ? 'watch' : s.out ? 'out' : s.cong ? 'cong' : 'play';
  const key = `${state}|${I.lang}|${mode}`;
  if (keysR.actions !== key) {
    keysR.actions = key;
    box.replaceChildren();
    if (state !== 'play') box.append(el('div', 'msg', tr(`act.${state}`)));
    else {
      const go = el('button', 'bt go', tr('act.play'));
      go.type = 'button';
      go.onclick = sendPlay;
      const ps = el('button', 'bt pass', tr('act.pass'));
      ps.type = 'button';
      ps.onclick = sendPass;
      const so = el('button', 'bt sort', tr(bySuit() ? 'act.bySuit' : 'act.byRank'));
      so.type = 'button';
      so.onclick = () => {
        SFX.click();
        setPref('tl-sort', !bySuit());
        so.textContent = tr(bySuit() ? 'act.bySuit' : 'act.byRank');
        renderHand();
      };
      const tg = el('button', 'bt tipt', tr(tipOn() ? 'act.tipOn' : 'act.tipOff'));
      tg.type = 'button';
      tg.onclick = () => {
        SFX.click();
        setPref('tl-tip', !tipOn());
        tg.textContent = tr(tipOn() ? 'act.tipOn' : 'act.tipOff');
        tg.classList.toggle('off', !tipOn());
        renderHand();
        renderActions();
      };
      tg.classList.toggle('off', !tipOn());
      const secs = el('div', 'secs');
      box.append(go, ps, so, tg, secs);
    }
  }
  if (state !== 'play') return;
  const turn = myTurn();
  const r = myCheck();
  const [go, ps] = box.querySelectorAll('.bt');
  go.disabled = !turn || !r || !r.ok || !!pending;
  ps.disabled = !turn || !S.table || S.table.by === si || !!pending;
  ps.classList.toggle('only', turn && !ps.disabled && !tips().length);
  box.classList.toggle('turn', turn);
  updateClocks();
}
function sendPlay() {
  const r = myCheck();
  if (!myTurn() || !r || !r.ok || pending) return;
  pending = { tk: S.tk, at: Date.now() };
  SFX.click();
  toOwner({ t: 'PLAY', gid: S.gid, tk: S.tk, c: myPlay() });
  sel.clear();
  renderHand();
  renderActions();
}
function sendPass() {
  if (!myTurn() || !S.table || pending) return;
  pending = { tk: S.tk, at: Date.now() };
  SFX.click();
  toOwner({ t: 'PASS', gid: S.gid, tk: S.tk });
  sel.clear();
  renderHand();
  renderActions();
}

function renderInfo() {
  const box = $('#info');
  const show = S.phase !== 'LOBBY' && S.gn > 0;
  box.hidden = !show;
  if (show) setText(box, tr('info.game', { n: S.gn }));
}
// timers that run between STATEs
function updateClocks() {
  const total = (S.settings.time || 20) * 1000;
  const left = D.deadline ? Math.max(0, D.deadline - Date.now() - SLACK) : 0;
  const pct = `${Math.max(0, Math.min(100, (left / total) * 100)).toFixed(1)}%`;
  SE.forEach((r, si) => {
    if (S.turn !== si) return;
    const bar = r.timer.firstChild;
    if (bar.style.width !== pct) bar.style.width = pct;
    r.timer.classList.toggle('low', left < 5000);
  });
  const secs = $('#actions .secs');
  if (secs) setText(secs, myTurn() && D.deadline ? `${Math.ceil(left / 1000)}s` : '');
}

// ---------------------------------------------------------------- effects: sounds, the chop banner, the win
let bannerT = 0;
function showBanner(title, sub) {
  const b = $('#banner');
  b.replaceChildren(document.createTextNode(title), el('small', null, sub));
  b.hidden = false;
  // restart the pop animation
  b.style.animation = 'none';
  void b.offsetWidth;
  b.style.animation = '';
  clearTimeout(bannerT);
  bannerT = setTimeout(() => (b.hidden = true), 2400);
}
function effects(a, b) {
  if (!a) return;
  const me = b.seats.findIndex(s => s.id === ss.me.id);
  if (b.voidN && b.voidN !== a.voidN) K.toast(tr('toast.void'), 'bad');
  if (b.phase === 'PLAY' && (a.gid !== b.gid || a.phase !== 'PLAY')) SFX.deal();
  if (b.phase !== 'PLAY' && b.phase !== 'OVER') return;
  if (b.ev && (!a.ev || a.ev.n !== b.ev.n) && b.ev.t !== 'deal') (b.ev.t === 'pass' ? SFX.pass : SFX.play)();
  if (b.chop && (!a.chop || a.chop.n !== b.chop.n) && a.gid === b.gid) {
    const c = b.chop;
    if (!mini()) showBanner(tr(c.stack ? 'chop.stack' : c.two ? 'chop.two' : 'chop.title'), c.amt ? tr('chop.sub', { n: c.amt }) : tr('chop.nosub'));
    SFX.chop();
    if (b.chop.of === me && me >= 0) K.toast(tr(b.chop.two ? 'toast.chopped' : 'toast.choppedB'), 'bad');
  }
  if (b.phase === 'PLAY' && me >= 0 && b.turn === me && a.turn !== me) SFX.turn();
  if (b.white && (!a.white || a.gid !== b.gid) && !mini()) showBanner(tr('white.title'), tr(`white.${b.white.why}`));
  if (b.d3 && (!a.d3 || a.gid !== b.gid) && !mini()) showBanner(tr('d3.title'), tr('d3.sub'));
  if (me >= 0 && b.seats[me] && b.seats[me].cong && !(a.seats[me] && a.seats[me].cong) && a.gid === b.gid) K.toast(tr('toast.cong'), 'bad');
  if (b.phase === 'OVER' && (a.phase === 'PLAY' || (b.white && a.gid !== b.gid))) {
    const s = me >= 0 ? b.seats[me] : null;
    if (s && s.place === 0) {
      SFX.win();
      luckRain(46);
    } else if (s) SFX.lose();
  }
}
// the winner's screen rains lucky red envelopes (lì xì) and gold coins
function luckRain(n) {
  if (mini() || reducedMotion()) return;
  const box = el('div', 'luck');
  for (let i = 0; i < n; i++) {
    const it = el('i', i % 3 ? 'lx' : 'coinf');
    it.style.left = `${Math.random() * 100}%`;
    it.style.setProperty('--dx', `${Math.round(Math.random() * 120 - 60)}px`);
    it.style.setProperty('--r', `${Math.round(Math.random() * 70 - 35)}deg`);
    it.style.animationDuration = `${(2.2 + Math.random() * 1.8).toFixed(2)}s`;
    it.style.animationDelay = `${(Math.random() * 0.9).toFixed(2)}s`;
    box.append(it);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 5000);
}

// ---------------------------------------------------------------- lobby
function sbtn(cls, text, onClick, disabled = false) {
  const b = el('button', `sbtn ${cls}`.trim(), text);
  b.type = 'button';
  b.disabled = disabled;
  b.onclick = () => {
    SFX.click();
    onClick();
  };
  return b;
}
function optRow(label, key, values, text) {
  const row = el('div', 'optrow');
  row.dataset.key = key;
  row.append(el('span', 'ol', label));
  const bx = el('div', 'obtns');
  values.forEach(v => {
    const b = el('button', 'tbtn', text(v));
    b.type = 'button';
    b.dataset.v = String(v);
    b.onclick = () => {
      if (!amHost()) return;
      SFX.click();
      toOwner({ t: 'SET', ...S.settings, [key]: v });
    };
    bx.append(b);
  });
  row.append(bx);
  return row;
}
const lob = {};
function renderLobby() {
  const modal = $('#lobby');
  const show = S.phase === 'LOBBY' && !mini() && !!hostId;
  modal.hidden = !show;
  if (!show) return;
  const host = amHost();
  const panel = modal.querySelector('.panel');
  const key = `${I.lang}|${host}`;
  if (keysR.lobby !== key) {
    keysR.lobby = key;
    panel.replaceChildren();
    const h = el('h2');
    h.innerHTML = `<span style="color:#f4f4f4">♠</span> ${tr('lobby.title')} <span style="color:#d23c4b">♥</span>`;
    lob.seatsH = el('h3');
    lob.list = el('div', 'lseats');
    lob.watch = el('p', 'note');
    const opts = el('div', 'opts');
    lob.rows = [
      optRow(tr('lobby.time'), 'time', OPTS.time, v => `${v}s`),
      optRow(tr('lobby.bonus'), 'bonus', OPTS.bonus, v => (v ? tr('lobby.on') : tr('lobby.off'))),
      optRow(tr('lobby.all'), 'all', OPTS.all, v => (v ? tr('lobby.on') : tr('lobby.off'))),
    ];
    opts.append(...lob.rows);
    lob.btns = el('div', 'panel-btns');
    lob.note = el('p', 'note center');
    lob.prog = el('div', 'progbox');
    // the lobby covers the ? button, where the author card has its own feedback button
    lob.fb = el('div', 'fbrow');
    const fb = window.F4TFeedback && window.F4TFeedback.button({ game: GAME_NAME, lang: I.lang });
    if (fb) lob.fb.append(fb);
    panel.append(h, el('p', 'lead', tr('lobby.sub')), lob.seatsH, lob.list, lob.watch, opts, lob.btns, lob.note, lob.fb, lob.prog);
    keysR.lobbyLive = '';
    keysR.lobbyProg = '';
  }
  const players = lobbyPlayers();
  const watchers = S.order.filter(id => !players.includes(id));
  setText(lob.seatsH, tr('lobby.seats', { n: players.length, m: MAX_SEATS }));
  K.keyed(
    lob.list,
    players,
    id => {
      const row = el('div', 'lrow');
      row.append(hatted(id, 26));
      const nm = el('div', 'nmwrap');
      nm.append(nameNode(id, 16, 'left'));
      row.append(nm, el('span', 'pts'), el('span', 'hostb'));
      return row;
    },
    (row, id) => {
      setHat(row.firstChild, id);
      const p = S.pts[id];
      setText(row.children[2], p ? (p > 0 ? `+${p}` : String(p)) : '');
      setText(row.lastChild, id === hostId ? '👑' : '');
    }
  );
  setText(lob.watch, watchers.length ? `👁 ${tr('lobby.watch')}: ${watchers.length}` : '');
  lob.watch.hidden = !watchers.length;
  const live = `${JSON.stringify(S.settings)}|${players.length}|${!!S.watch[ss.me.id]}|${S.order.length}`;
  if (keysR.lobbyLive !== live) {
    keysR.lobbyLive = live;
    lob.rows.forEach(row => {
      const k = row.dataset.key;
      row.querySelectorAll('.tbtn').forEach(b => {
        b.classList.toggle('on', String(S.settings[k]) === b.dataset.v);
        b.disabled = !host;
      });
    });
    lob.btns.replaceChildren();
    const watching = !!S.watch[ss.me.id];
    lob.btns.append(
      sbtn('', watching ? tr('lobby.play') : tr('lobby.justWatch'), () => {
        setPref('tl-watch', !watching);
        toOwner({ t: 'WATCH', on: !watching });
      })
    );
    if (host) {
      lob.btns.append(sbtn('', tr('lobby.shuffle'), () => toOwner({ t: 'SHUFFLE' })));
      lob.btns.append(sbtn('go', tr('lobby.start'), () => toOwner({ t: 'START' }), players.length < 2));
    }
    const notes = [tr(S.settings.all ? 'lobby.ptsAll' : 'lobby.pts')];
    if (!host) notes.push(tr('lobby.waitHost'));
    else if (players.length < 2) notes.push(tr('lobby.need2'));
    if (S.order.filter(id => !S.watch[id]).length > MAX_SEATS) notes.push(tr('lobby.full'));
    setText(lob.note, notes.join(' '));
  }
  if (keysR.lobbyProg !== PROG.key()) {
    keysR.lobbyProg = PROG.key();
    lob.prog.replaceChildren(PROG.panel());
  }
}

// ---------------------------------------------------------------- result
const MEDAL = ['🥇', '🥈', '🥉', '🐢'];
function renderResult() {
  const modal = $('#result');
  const show = S.phase === 'OVER' && !mini() && !!S.res;
  modal.hidden = !show;
  if (!show) return;
  const key = `${S.gid}|${I.lang}|${amHost()}|${PROG.key()}`;
  if (keysR.result === key) return;
  keysR.result = key;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  panel.append(el('h2', null, tr('result.title', { n: S.gn })));
  if (S.white) {
    const wbox = el('div', 'white');
    wbox.append(el('p', 'note center', `${tr('white.title')} · ${tr(`white.${S.white.why}`)}`));
    const cs = el('div', 'kcards');
    T.sortHand(S.white.c, false).forEach(c => cs.append(cardEl(c, 'xs2')));
    wbox.append(cs);
    panel.append(wbox);
  } else if (S.d3) panel.append(el('p', 'note center', `${tr('d3.title')} · ${tr('d3.sub')}`));
  else if (S.settings.all) panel.append(el('p', 'note center', tr('result.all')));
  const w = S.res[0];
  if (w && S.seats[w.s]) {
    const top = el('div', 'champ');
    top.append(hatted(S.seats[w.s].id, 64));
    const nm = el('div', 'nmwrap big');
    nm.append(nameNode(S.seats[w.s].id, 22, 'center'));
    top.append(el('span', 'crown', '🏆'), nm);
    setHat(top.firstChild, S.seats[w.s].id);
    panel.append(top);
  }
  const head = el('div', 'rhead');
  head.append(el('span', null, tr('result.game')), el('span', null, tr('result.total')));
  const list = el('div', 'rlist');
  list.append(head);
  S.res.forEach((x, k) => {
    const s = S.seats[x.s];
    if (!s) return;
    const row = el('div', `rrow${k === 0 ? ' first' : ''}`);
    const nm = el('div', 'nmwrap');
    nm.append(nameNode(s.id, 16, 'left'));
    const tot = S.pts[s.id] || 0;
    const rt = (S.rot || []).find(r => r.s === x.s);
    const rb = rt ? el('span', 'rot', `${tr('result.rot')} −${rt.pts}`) : null;
    if (rb) rb.title = rt.items.map(i => tr(`rot.${i}`)).join(', ');
    row.append(el('div', 'rk', MEDAL[Math.min(3, x.place)]), nm, ...(rb ? [rb] : []), el('div', `d ${x.d > 0 ? 'up' : x.d < 0 ? 'dn' : ''}`, x.d > 0 ? `+${x.d}` : String(x.d)), el('div', 'tot', tot > 0 ? `+${tot}` : String(tot)));
    list.append(row);
    // the cards they still held, face up; the ones that cost (thối) are marked
    const left = (S.left || [])[x.s] || [];
    if (left.length && !(S.white && S.white.s === x.s)) {
      const strip = el('div', 'rleft');
      left.forEach(c => strip.append(cardEl(c, 'xs2', rt && rt.c && rt.c.includes(c) ? 'rotc' : '')));
      list.append(strip);
    }
  });
  panel.append(list);
  const fresh = PROG.endBlock();
  if (fresh) panel.append(fresh);
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) panel.append(rate);
  if (amHost()) {
    const btns = el('div', 'panel-btns');
    btns.append(sbtn('', tr('result.lobby'), () => toOwner({ t: 'LOBBY' })), sbtn('go', tr('result.again'), () => toOwner({ t: 'START' })));
    panel.append(btns);
  } else panel.append(el('p', 'note center', tr('lobby.waitHost')));
}

// ---------------------------------------------------------------- help
const EXAMPLES = [
  ['single', '9h'],
  ['pair', '7s 7d'],
  ['triple', 'Jc Jd Jh'],
  ['straight', '8c 9d 10s Jh'],
  ['pairs', '4s 4h 5c 5d 6s 6h'],
  ['quad', 'Qs Qc Qd Qh'],
];
const cardOf = s => T.RANKS.indexOf(s.slice(0, -1)) * 4 + T.SUITS.indexOf(s.slice(-1));
function setHelp(on) {
  helpOpen = on;
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const body = el('div', 'body', tr('help.body'));
  const kinds = el('div', 'kinds');
  kinds.append(el('h3', null, tr('help.kinds')));
  EXAMPLES.forEach(([t, str]) => {
    const cs = str.split(' ').map(cardOf);
    const row = el('div', 'krow');
    const box = el('div', 'kcards');
    cs.forEach(c => box.append(cardEl(c, 'xs2')));
    row.append(el('span', 'kname', comboText(T.kind(cs))), box);
    kinds.append(row);
  });
  const chops = el('div', 'kinds');
  chops.append(el('h3', null, tr('help.chops')), el('p', null, `• ${tr('help.chop1')}`), el('p', null, `• ${tr('help.chop2')}`), el('p', null, `• ${tr('help.chop3')}`), el('p', null, `• ${tr('help.chop4')}`), el('p', null, `• ${tr('help.chop5')}`), el('p', null, `• ${tr('help.chop6')}`), el('p', null, `• ${tr('help.chop7')}`), el('p', null, `• ${tr('help.chop8')}`));
  const btns = el('div', 'panel-btns');
  btns.append(sbtn('go', tr('help.ok'), () => setHelp(false)));
  panel.append(el('h2', null, tr('help.title')), body, kinds, chops, K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
}

function setLang(l) {
  I.set(l);
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (helpOpen) setHelp(true);
  render();
}

// ---------------------------------------------------------------- Tết decorations, pixel art drawn here
function lantern(w) {
  return `<svg width="${w}" viewBox="0 0 13 20" shape-rendering="crispEdges" aria-hidden="true"><rect x="6" y="0" width="1" height="3" fill="#1a1c2c"/><rect x="4" y="3" width="5" height="2" fill="#ffcd75"/><rect x="2" y="5" width="9" height="1" fill="#1a1c2c"/><rect x="1" y="6" width="11" height="8" fill="#b13e53"/><rect x="0" y="7" width="13" height="6" fill="#b13e53"/><rect x="3" y="6" width="1" height="8" fill="#5d275d"/><rect x="9" y="6" width="1" height="8" fill="#5d275d"/><rect x="2" y="8" width="1" height="3" fill="#ef7d57"/><text x="6.5" y="12.2" font-size="5.2" text-anchor="middle" fill="#ffcd75" font-family="serif" font-weight="700">福</text><rect x="2" y="14" width="9" height="1" fill="#1a1c2c"/><rect x="4" y="15" width="5" height="1" fill="#ffcd75"/><rect x="5" y="16" width="1" height="4" fill="#ffcd75"/><rect x="7" y="16" width="1" height="3" fill="#ffcd75"/></svg>`;
}
// apricot (mai) or peach (đào) blossom branch, 32 x 22 pixels
const BRANCH = [
  '..........................LPL...',
  '.........................PPcPP..',
  '..........................LPL...',
  '...............LPL.........b....',
  '..............PPcPP.......b.....',
  '...............LPL.......b..LPL.',
  '................b.......b..PPcPP',
  '.........P.......b.....b....LPL.',
  '........PcP.......b...b...bb....',
  '.........P.........bbbBbbb......',
  '..........b.......bBBb..........',
  '...........b....bbBb...gg.......',
  '..LPL.......b.bbBb..LPL.g.......',
  '.PPcPP.......bBBb..PPcPP........',
  '..LPL......bbBb.....LPL.........',
  '....b....bbBb...................',
  '.....b.bbBb.....................',
  '......bBBb......................',
  '....bbBb........................',
  '..bbBb..........................',
  'bbBb............................',
  'Bb..............................',
];
function branch(cls, petal, light, flip) {
  const C = { b: '#5a3423', B: '#8f563b', P: petal, L: light, c: '#ef7d57', g: '#38b764' };
  let r = '';
  BRANCH.forEach((row, y) => [...row].forEach((ch, x) => C[ch] && (r += `<rect x="${flip ? 31 - x : x}" y="${y}" width="1.02" height="1.02" fill="${C[ch]}"/>`)));
  return `<svg class="deco ${cls}" viewBox="0 0 32 22" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
function buildStatic() {
  $('#logo').innerHTML = `<svg width="34" height="40" viewBox="0 0 34 40" aria-hidden="true"><rect x="2" y="6" width="22" height="30" rx="3" fill="#b13e53" stroke="#1a1c2c" stroke-width="3" transform="rotate(-12 13 21)"/><rect x="10" y="3" width="22" height="30" rx="3" fill="#f4f4f4" stroke="#1a1c2c" stroke-width="3" transform="rotate(8 21 18)"/><path d="M18 14 l4 -4 l4 4 l-4 6 z" fill="#b13e53" transform="rotate(8 21 18)"/></svg><span>TIẾN LÊN</span><span class="tet">TẾT</span>`;
  $('#lan1').innerHTML = lantern(30);
  $('#lan2').innerHTML = lantern(36);
  $('#lan3').innerHTML = lantern(28);
  const rnd = K.rng(7);
  let p = '';
  for (let i = 0; i < 22; i++) {
    p += `<i style="left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 100).toFixed(1)}%;background:${i % 2 ? '#ffcd75' : '#f77bb5'};transform:rotate(${Math.round(rnd() * 90)}deg);border-radius:${i % 3 ? '0 50% 0 50%' : '50%'}"></i>`;
  }
  $('#petals').innerHTML = p;
  $('#blossom').innerHTML = branch('br1', '#ffcd75', '#fff09a', false) + branch('br2', '#f77bb5', '#ffd0e6', true);
}

// ---------------------------------------------------------------- wiring
buildStatic();
fit();
window.addEventListener('resize', fit);
if (music) music.play('theme');
if (window.F4TAudio) window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang });
if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  SFX.click();
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});
$('#help-btn').addEventListener('click', () => {
  SFX.click();
  setHelp(!helpOpen);
});
$('#lang-btn').addEventListener('click', () => {
  SFX.click();
  setLang(I.lang === 'vi' ? 'en' : 'vi');
});
$('#help').addEventListener('click', e => e.target === e.currentTarget && setHelp(false));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') setHelp(false);
  if (e.key === 'Enter' && !helpOpen) sendPlay();
});

// the host's clock; a Worker keeps it ticking while the host's tab is in the background
let lastAsk = 0;
function tick() {
  ownerTick();
  updateClocks();
  const now = Date.now();
  // the host turned my play down (too late, out of date): let me try again
  if (pending && now - pending.at > 3000) {
    pending = null;
    render();
  }
  // my cards did not arrive or are out of date (lost message, reload): ask the host again
  const si = mySeat();
  const s = si >= 0 ? S.seats[si] : null;
  const c = myCards();
  if (hostId && !amHost() && S.phase === 'PLAY' && s && !s.out && !s.lv && (!c || c.length !== s.n) && now - lastAsk > 2500) {
    lastAsk = now;
    toOwner({ t: 'MINE' });
  }
}
setInterval(tick, 150);
try {
  const w = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},250)'], { type: 'text/javascript' })));
  w.onmessage = () => document.hidden && ownerTick();
} catch (err) {
  /* no workers here: the timer above still runs */
}

window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (!ss.started) return render();
  if (amHost()) onLeave();
  else if (hostId && !ss.allIds().includes(hostId)) {
    // the host left: the next player in line carries on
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
  const m = ss.displayMode === 'MINIMIZED';
  document.body.classList.toggle('mini', m);
  sound.mute(m);
  if (music) music.mute(m);
  if (m) setHelp(false);
  render();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (data.t === 'WHO') return onWho(from);
  if (amHost()) onOwner(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  hello();
  render();
});

render();
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '10px' } });
f4t.sendReady();

if (dev)
  window.__tl = {
    get S() {
      return S;
    },
    get O() {
      return O;
    },
    get mine() {
      return mine;
    },
    get host() {
      return hostId;
    },
    sel,
    ss,
    D,
    toOwner,
    render,
    mySeat,
    keysR,
    PROG,
    pick,
    sendPlay,
    sendPass,
    push,
    sendHand,
  };

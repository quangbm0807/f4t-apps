// Pixel Poker — a Free4Talk External App: Texas Hold'em No-Limit with play chips, 2–8 players.
// The host's browser (the room OWNER at first) runs the table: it shuffles, deals, checks every
// action and broadcasts the public STATE. Hole cards never go into the STATE: each player gets
// their own two cards in a private HOLE message. If the host leaves, the next player takes over;
// the deck went with the old host, so the hand in play is called off and the chips go back.

const f4t = window.Free4Talk();
const K = window.F4TKit;
const P = window.PP_POKER;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.PP_I18N, 'pp-lang');
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;

const GAME_ID = 'pixel-poker';
const GAME_NAME = 'Pixel Poker';
const MAX_SEATS = 8;
const STACK = 1000;
const OPTS = { time: [15, 20, 30], up: [5, 8, 12], len: [0, 20, 30, 45], rebuy: [0, 1] };
const SLACK = 1500; // ms added to every turn for network delay and animations
const RUN_MS = 1300; // between streets when everyone is all in
const NEXT_FOLD = 2600; // after a hand won without a showdown
const NEXT_SHOW = 6500; // after a showdown
const dev = window.location.href.indexOf('http://localhost:3456/') === 0;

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
  gid: 0,
  order: [], // everyone in the room, in seat order
  watch: {}, // id -> 1: only watches
  look: {}, // id -> hat
  settings: { time: 20, up: 8, len: 30, rebuy: 0 },
  seats: [], // see poker.js
  hn: 0,
  tk: 0, // turn counter: a new turn timer each time it changes
  dealer: -1,
  sb: -1,
  bb: -1,
  lvl: 0,
  street: '',
  board: [],
  turn: -1,
  cur: 0,
  minR: 0,
  rl: 0,
  win: null,
  show: {},
  evs: {},
  voided: false,
  last: false, // time is up: this is the last hand
  rank: [],
  result: [],
  final: null,
  feed: [],
  fq: 0,
};
// owner only: the deck, the hole cards and the clocks
const O = { deck: [], hole: {}, holeHn: -1, deadline: 0, upAt: 0, endAt: 0, nextAt: 0, runAt: 0 };
// client clocks (this machine's time)
const D = { deadline: 0, upAt: 0, endAt: 0, nextAt: 0 };
let mine = null; // my hole cards: { gid, hn, c: [a, b] }

const mySeat = () => S.seats.findIndex(s => s.id === ss.me.id);
const mini = () => document.body.classList.contains('mini');
function fmt(n) {
  const v = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, I.lang === 'vi' ? '.' : ',');
  return (n < 0 ? '-' : '') + v;
}
const handText = d => (d ? tr(d.k, d) : '');

// ---------------------------------------------------------------- who runs the game
// The host is S.host: the Free4Talk OWNER at first; if the host leaves or reloads, the
// player with the smallest id takes over (same rule on every screen).
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set(); // players whose app said hello
const nextHost = (skip = '') => ss.allIds().filter(id => id !== skip).sort()[0] || '';

function rem() {
  const now = Date.now();
  const r = t => (t ? Math.max(1, t - now) : 0);
  return { d: r(O.deadline), u: r(O.upAt), e: r(O.endAt), n: r(O.nextAt) };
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
// a seated player's two cards, to them only
function syncPriv(id) {
  const si = S.seats.findIndex(s => s.id === id);
  if (S.phase !== 'PLAY' || si < 0 || O.holeHn !== S.hn || !O.hole[si]) return;
  const msg = { t: 'HOLE', gid: S.gid, hn: S.hn, c: O.hole[si].slice() };
  if (id === ss.me.id) setMine(msg);
  else ss.send(id, msg);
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
  const now = Date.now();
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  O.deck = [];
  O.hole = {};
  O.holeHn = -1;
  O.deadline = 0;
  O.runAt = 0;
  O.nextAt = 0;
  O.upAt = S.phase === 'PLAY' ? D.upAt || now + S.settings.up * 60000 : 0;
  O.endAt = S.phase === 'PLAY' ? D.endAt : 0;
  if (S.phase === 'PLAY') {
    if (P.voidHand(S)) log('log.void');
    // street DONE first, so leave() only marks and ranks the absent (no fold, no advance)
    S.street = 'DONE';
    S.turn = -1;
    const here = ss.allIds();
    S.seats.forEach((s, i) => !s.out && !s.lv && !here.includes(s.id) && P.leave(S, O, i));
    O.nextAt = now + 3000;
  }
  ownerSyncOrder();
  push();
}
// someone opened the app and asks who runs the game
function onWho(from) {
  seen.add(from);
  if (amHost()) {
    push();
    syncPriv(from);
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
    const s = JSON.parse(localStorage.getItem('pp-settings') || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem('pp-settings', JSON.stringify(S.settings));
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

function log(k, p = {}) {
  S.fq++;
  S.feed.push({ k, p, n: S.fq });
  if (S.feed.length > 5) S.feed.shift();
}
const newSeat = id => ({ id, st: STACK, bet: 0, put: 0, fold: false, allin: false, out: false, lv: false, acted: false, rl: -1, last: '', rb: 0 });

// ---------------------------------------------------------------- owner: the game
function startGame() {
  ownerSyncOrder();
  const ids = lobbyPlayers();
  if (ids.length < 2) return;
  const now = Date.now();
  Object.assign(S, {
    phase: 'PLAY', gid: 1 + Math.floor(rand() * 1e9), seats: ids.map(newSeat), hn: 0, dealer: -1, sb: -1, bb: -1, lvl: 0,
    street: '', board: [], turn: -1, cur: 0, minR: 0, rl: 0, win: null, show: {}, evs: {}, voided: false, last: false,
    rank: [], result: [], final: null, feed: [],
  });
  O.upAt = now + S.settings.up * 60000;
  O.endAt = S.settings.len ? now + S.settings.len * 60000 : 0;
  O.nextAt = 0;
  O.runAt = 0;
  log('log.start');
  startHand();
}
function startHand() {
  const now = Date.now();
  if (S.phase !== 'PLAY') return;
  if (S.last || (O.endAt && now >= O.endAt) || P.alive(S) < 2) return endGame();
  if (O.upAt && now >= O.upAt) {
    if (S.lvl < P.BLINDS.length - 1) {
      S.lvl++;
      const [sb, bb] = P.blinds(S);
      log('log.blinds', { sb, bb });
    }
    O.upAt = now + S.settings.up * 60000;
  }
  if (!P.newHand(S, O, rand)) return endGame();
  O.holeHn = S.hn;
  O.nextAt = 0;
  afterChange(true);
  S.seats.forEach(s => syncPriv(s.id));
}
// after every change to the hand: timers, then the new STATE
function afterChange(newTurn) {
  const now = Date.now();
  if (S.street === 'DONE') {
    O.deadline = 0;
    O.runAt = 0;
    if (!O.nextAt) {
      const fold = S.win && S.win[0] && S.win[0].fold;
      O.nextAt = now + (fold || !S.win ? NEXT_FOLD : NEXT_SHOW);
      (S.win || []).forEach(w => log(w.fold ? 'log.winFold' : 'log.win', { a: w.s, amt: w.amt, h: w.d || null }));
    }
  } else if (S.street === 'RUN') {
    O.deadline = 0;
    if (!O.runAt) O.runAt = now + RUN_MS;
  } else if (newTurn && S.turn >= 0) {
    S.tk++;
    O.deadline = now + S.settings.time * 1000 + SLACK;
  }
  push();
}
function endGame() {
  if (S.phase !== 'PLAY') return;
  S.seats.forEach((s, i) => (s.out || s.lv) && !S.rank.includes(i) && S.rank.push(i));
  const live = S.seats.map((s, i) => i).filter(i => !S.rank.includes(i));
  live.sort((a, b) => S.seats[b].st - S.seats[a].st || a - b);
  S.result = live.concat(S.rank.slice().reverse());
  S.final = S.seats.map((s, i) => (S.rank.includes(i) ? 0 : s.st));
  S.phase = 'OVER';
  S.turn = -1;
  S.street = '';
  Object.assign(O, { deadline: 0, nextAt: 0, runAt: 0, upAt: 0, endAt: 0 });
  push();
}

function ownerTick() {
  if (!amHost() || !ss.started) return;
  const now = Date.now();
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
  if (O.endAt && now >= O.endAt && !S.last) {
    S.last = true;
    O.endAt = 0;
    push();
  }
  if (S.street === 'RUN' && O.runAt && now >= O.runAt) {
    O.runAt = 0;
    P.dealNext(S, O);
    return afterChange(true);
  }
  if (S.street === 'DONE' && O.nextAt && now >= O.nextAt) {
    O.nextAt = 0;
    P.finishHand(S, { rebuy: !!S.settings.rebuy, stack: STACK }).forEach(e => {
      if (e.k !== 'left') log(e.k === 'bust' ? 'log.bust' : 'log.rebuy', { a: e.s });
    });
    return startHand();
  }
  if (O.deadline && now >= O.deadline && S.turn >= 0) {
    const si = S.turn;
    const L = P.legal(S, si);
    O.deadline = 0;
    if (!L) return;
    log('log.timeout', { a: si });
    P.act(S, O, si, L.check ? 'CHECK' : 'FOLD');
    afterChange(true);
  }
}

// someone left the room: their seat folds and leaves the table when the hand ends
function onLeave() {
  if (S.phase === 'PLAY') {
    const here = ss.allIds();
    let moved = false;
    S.seats.forEach((s, i) => {
      if (s.out || s.lv || here.includes(s.id)) return;
      const before = `${S.turn}|${S.street}|${S.board.length}`;
      log('log.left', { a: i });
      P.leave(S, O, i);
      if (`${S.turn}|${S.street}|${S.board.length}` !== before) moved = true;
    });
    ownerSyncOrder();
    return afterChange(moved);
  }
  ownerSyncOrder();
  push();
}

function onOwner(from, d) {
  const host = from === ss.me.id;
  switch (d.t) {
    case 'HELLO':
      ownerSyncOrder();
      if (!S.order.includes(from)) S.order.push(from);
      if (d.watch) S.watch[from] = 1;
      else delete S.watch[from];
      if (validLook(d.l)) S.look[from] = d.l;
      push();
      return syncPriv(from);
    case 'MINE':
      return syncPriv(from);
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
      S.feed = [];
      ownerSyncOrder();
      return push();
    case 'ACT':
      return onAct(from, d);
    default:
  }
}
function onAct(from, d) {
  if (S.phase !== 'PLAY' || d.hn !== S.hn || d.tk !== S.tk) return;
  const si = mySeatOf(from);
  if (si < 0 || si !== S.turn) return;
  const L = P.legal(S, si);
  if (!L) return;
  const s = S.seats[si];
  let k = d.k;
  let to = Number(d.to);
  if (!['FOLD', 'CHECK', 'CALL', 'RAISE', 'ALLIN'].includes(k)) return;
  if (k === 'ALLIN') {
    if (s.bet + s.st <= S.cur || !L.canRaise) k = L.check ? 'CHECK' : 'CALL';
    else {
      k = 'RAISE';
      to = L.maxTo;
    }
  }
  const was = S.cur;
  const amt = k === 'CALL' ? L.call : k === 'RAISE' ? Math.min(Math.floor(to), L.maxTo) : 0;
  if (!P.act(S, O, si, k, to)) return;
  let key = { FOLD: 'log.fold', CHECK: 'log.check', CALL: 'log.call', RAISE: was === 0 ? 'log.bet' : 'log.raise' }[k];
  if (s.allin) key = 'log.allin';
  log(key, { a: si, amt });
  afterChange(true);
}
const mySeatOf = id => S.seats.findIndex(s => s.id === id);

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
  if (d.t === 'HOLE') setMine(d);
}
function setMine(d) {
  const ok = c => Number.isInteger(c) && c >= 0 && c < 52;
  if (!d || !Array.isArray(d.c) || d.c.length !== 2 || !d.c.every(ok)) return;
  mine = { gid: d.gid, hn: d.hn, c: d.c.slice() };
  render();
}
const myCards = () => (mine && mine.gid === S.gid && mine.hn === S.hn ? mine.c : null);

let prev = null;
let pending = null; // my action on its way to the host: { hn, tk }
function applyState(s, tm) {
  const old = prev;
  S = s;
  const now = Date.now();
  D.deadline = tm.d ? now + tm.d : 0;
  D.upAt = tm.u ? now + tm.u : 0;
  D.endAt = tm.e ? now + tm.e : 0;
  D.nextAt = tm.n ? now + tm.n : 0;
  if (pending && (pending.hn !== S.hn || pending.tk !== S.tk)) pending = null;
  effects(old, S);
  countProgress();
  prev = clone(S);
  render();
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'pp-me',
  lookKey: 'pp-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, h: 0, hw: 0, ai: 0, best: 0, lastH: '', lastG: '' },
  badges: [
    { id: 'g1', icon: '🃏', need: ['g', 1], name: ['First game', 'Ván đầu tiên'], how: ['Play a game', 'Chơi 1 ván'] },
    { id: 'hw10', icon: '🪙', need: ['hw', 10], name: ['Pot taker', 'Ăn pot'], how: ['Win 10 hands', 'Thắng 10 ván bài'] },
    { id: 'w1', icon: '🥇', need: ['w', 1], name: ['Last one standing', 'Trụ lại cuối cùng'], how: ['Win a game', 'Thắng 1 ván'] },
    { id: 'ai3', icon: '🔥', need: ['ai', 3], name: ['Fearless', 'Gan dạ'], how: ['Win 3 hands all in at the showdown', 'Thắng 3 lần khi đang tất tay'] },
    { id: 'flush', icon: '🌊', need: ['best', 5], name: ['Flushed', 'Ra thùng'], how: ['Win a showdown with a flush or better', 'Thắng khi lật bài bằng Thùng trở lên'] },
    { id: 'quads', icon: '💎', need: ['best', 7], name: ['Four of a kind', 'Tứ quý'], how: ['Win a showdown with four of a kind or better', 'Thắng khi lật bài bằng Tứ quý trở lên'] },
    { id: 'g20', icon: '🎮', need: ['g', 20], name: ['Regular', 'Khách quen'], how: ['Play 20 games', 'Chơi 20 ván'] },
    { id: 'w5', icon: '👑', need: ['w', 5], name: ['Card shark', 'Cao thủ'], how: ['Win 5 games', 'Thắng 5 ván'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'g1' },
    { id: 'cap', badge: 'hw10' },
    { id: 'party', badge: 'w1' },
    { id: 'cowboy', badge: 'ai3' },
    { id: 'wizard', badge: 'flush' },
    { id: 'viking', badge: 'quads' },
    { id: 'top', badge: 'g20' },
    { id: 'crown', badge: 'w5' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.result = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} ván · ${r.w} thắng · ${r.hw} lần ăn pot` : `${r.g} games · ${r.w} won · ${r.hw} pots`) : ''),
});
function countProgress() {
  const si = mySeat();
  if (si < 0 || !S.gid) return;
  if (S.phase === 'PLAY' && S.street === 'DONE' && S.win && !S.voided) {
    const tag = `${S.gid}:${S.hn}`;
    if (PROG.rec.lastH !== tag && myCards()) {
      const w = S.win.find(x => x.s === si);
      const show = w && !w.fold;
      const ch = { lastH: tag, h: PROG.rec.h + 1, hw: PROG.rec.hw + (w ? 1 : 0), ai: PROG.rec.ai + (show && S.seats[si].allin ? 1 : 0) };
      if (show) ch.best = Math.max(PROG.rec.best || 0, w.cat);
      PROG.set(ch);
    }
  }
  if (S.phase === 'OVER' && PROG.rec.lastG !== String(S.gid)) {
    PROG.set({ lastG: String(S.gid), g: PROG.rec.g + 1, w: PROG.rec.w + (S.result[0] === si ? 1 : 0) }, true);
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
const myWatchPref = () => pref('pp-watch', false);
const hintOn = () => pref('pp-hint', true);

// ---------------------------------------------------------------- sounds
const SFX = {
  deal: () => sound.tone([1500], 0.025, 'triangle', 0.025),
  chip: () => sound.tone([2200, 2900], 0.035, 'triangle', 0.035),
  check: () => sound.tone([180, 150], 0.05, 'square', 0.03),
  fold: () => sound.tone([440, 330], 0.06, 'triangle', 0.025),
  turn: () => sound.tone([660, 880, 1320], 0.08, 'triangle', 0.05),
  allin: () => sound.tone([262, 330, 392, 523], 0.09, 'sawtooth', 0.035),
  flip: () => sound.tone([900], 0.03, 'triangle', 0.03),
  win: () => sound.win(),
  lose: () => sound.tone([392, 330, 262], 0.12, 'triangle', 0.035),
  click: () => sound.click(),
};
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.12 } }) : null;

// ---------------------------------------------------------------- layout
// One fixed design box scaled to the frame: landscape 1000x660, portrait 480x860.
const LAY = {
  land: { W: 1000, H: 660, cx: 500, cy: 310, rx: 440, ry: 222, board: { y: 252, w: 62, h: 88, gap: 10 }, pot: 206, me: { x: 500, y: 600, bet: 400, cards: 170 }, deck: [500, 200] },
  port: { W: 480, H: 860, cx: 240, cy: 370, rx: 186, ry: 290, board: { y: 335, w: 50, h: 70, gap: 5 }, pot: 290, me: { x: 240, y: 660, bet: 468, cards: 130 }, deck: [240, 250] },
};
let mode = 'land';
let scale = 1;
const G = () => LAY[mode];
function fit() {
  // a phone keyboard shrinks the frame: turning the layout now would rebuild the bet box and close it
  if (document.activeElement && document.activeElement.classList.contains('amt')) return;
  const w = window.innerWidth || 1000;
  const h = window.innerHeight || 660;
  const m = w / h < 0.95 ? 'port' : 'land';
  const L = LAY[m];
  scale = Math.min(w / L.W, h / L.H);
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
// where seat si sits on screen: me (or seat 0 for watchers) at the bottom, the others clockwise
function seatPos(si) {
  const L = G();
  const n = S.seats.length || 1;
  const me = Math.max(0, mySeat());
  const k = (si - me + n) % n;
  if (k === 0 && mySeat() >= 0) return [L.me.x, L.me.y];
  const a = ((90 + (k * 360) / n) * Math.PI) / 180;
  return [L.cx + L.rx * Math.cos(a), L.cy + L.ry * Math.sin(a)];
}
function boardRect() {
  const b = G().board;
  const w = 5 * b.w + 4 * b.gap;
  return { x: G().cx - w / 2, y: b.y, w, h: b.h };
}
// a point between a seat and the middle that keeps clear of the shared cards
function toward(si, t) {
  const L = G();
  if (si === mySeat()) return [L.me.x, L.me.bet];
  const [x, y] = seatPos(si);
  let px = x + (L.cx - x) * t;
  let py = y + (L.cy - y) * t;
  const r = boardRect();
  if (px > r.x - 40 && px < r.x + r.w + 40 && py > r.y - 22 && py < r.y + r.h + 22) py = y <= L.cy + 1 ? r.y - 24 : r.y + r.h + 24;
  return [px, py];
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
// size: sm | md | lg
function cardEl(c, size = 'md', cls = '') {
  const d = el('div', `card ${size} ${cls}`.trim());
  if (c == null || c < 0) {
    d.classList.add('back');
    return d;
  }
  const s = P.SUITS[P.suitOf(c)];
  d.classList.add(s === 'h' || s === 'd' ? 'red' : 'black');
  const px = size === 'lg' ? [3, 6] : size === 'sm' ? [2.6, 0] : size === 'md2' ? [1.6, 3.8] : [2, 5];
  d.innerHTML = `<span class="r">${P.RANKS[P.rankOf(c)]}</span><span class="s1">${suitSvg(s, px[0])}</span><span class="s2">${suitSvg(s, px[1])}</span>`;
  d.dataset.c = c;
  d.setAttribute('aria-label', P.code(c));
  return d;
}
function chipStack(n = 3) {
  const st = el('div', 'stack');
  const cols = ['#3b5dc9', '#b13e53', '#ffcd75', '#38b764'];
  for (let i = 0; i < n; i++) {
    const c = el('i', 'chip');
    c.style.setProperty('--c', cols[i % cols.length]);
    c.style.top = `${4 - i * 4}px`;
    st.append(c);
  }
  return st;
}

// ---------------------------------------------------------------- name + avatar
function nameNode(id, size = 15, align = 'center') {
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
// tr() with seat numbers as names; a name always ends its line (F4T names are fixed-size iframes)
function lineWithName(text, si, size = 14) {
  const row = el('div', 'nline');
  row.append(el('span', 'tl', text));
  const p = S.seats[si];
  if (p) {
    const nm = el('span', 'nmw');
    nm.append(nameNode(p.id, size, 'left'));
    row.append(nm);
  }
  return row;
}

// ---------------------------------------------------------------- render
const keysR = {};
// what was already animated (kept across language / layout changes, unlike keysR)
const seenFx = { board: '', mine: '', tk: '' };
const SE = new Map(); // seat index -> { root, refs }
let helpOpen = false;

function render() {
  document.documentElement.lang = I.lang;
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  renderSeats();
  renderBoard();
  renderMine();
  renderBanner();
  renderInfo();
  renderFeed();
  renderActions();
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
  const done = S.street === 'DONE';
  const winSet = winCards();
  SE.forEach((r, si) => updateSeat(r, si, done, winSet));
}
function makeSeat(si) {
  const s = S.seats[si];
  const me = si === mySeat();
  const [x, y] = seatPos(si);
  const root = el('div', `seat${me ? ' me' : ''}`);
  root.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  const r = { root };
  if (!me) {
    const av = el('div', 'ava');
    r.hat = hatted(s.id, 52);
    av.append(r.hat);
    r.mini = el('div', 'minicards');
    r.reveal = el('div', 'reveal');
    av.append(r.mini, r.reveal);
    root.append(av);
  }
  r.tag = el('div', 'tag');
  r.tag.hidden = true;
  const plate = el('div', 'plate');
  const n = el('div', 'n');
  n.append(nameNode(s.id, 15));
  r.chips = el('div', 'c');
  plate.append(n, r.chips);
  r.timer = el('div', 'timer');
  r.timer.append(el('i'));
  r.label = el('div', 'hlabel');
  r.label.hidden = true;
  root.append(r.tag, plate, r.timer, r.label);
  $('#seats').append(root);
  // the bet in front of the seat and the dealer button live on the table layer
  r.bet = el('div', 'bet');
  r.bet.append(chipStack(3), el('b'));
  r.bet.hidden = true;
  const [bx, by] = toward(si, me ? 0 : 0.42);
  r.bet.style.transform = `translate(${Math.round(bx)}px, ${Math.round(by)}px)`;
  r.dealer = el('div', 'dealer', 'D');
  r.dealer.hidden = true;
  const [dx, dy] = me ? [G().me.x + 110, G().me.bet] : toward(si, 0.24);
  r.dealer.style.transform = `translate(${Math.round(dx + (me ? 0 : dx <= G().cx ? 34 : -34))}px, ${Math.round(dy)}px)`;
  $('#seats').append(r.bet, r.dealer);
  return r;
}
function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}
function updateSeat(r, si, done, winSet) {
  const s = S.seats[si];
  const me = si === mySeat();
  const play = S.phase === 'PLAY';
  const turn = play && S.turn === si;
  const won = done && S.win && S.win.some(w => w.s === si);
  r.root.classList.toggle('turn', turn);
  r.root.classList.toggle('folded', play && s.fold && !s.out && !s.lv);
  r.root.classList.toggle('out', !!(s.out || s.lv));
  r.root.classList.toggle('winner', !!won);
  if (r.hat) setHat(r.hat, s.id);
  setText(r.chips, s.lv ? tr('seat.left') : s.out ? tr('seat.out') : fmt(s.st));
  // action label: this street's last action, blinds before anyone acts
  const tagKey = play && !s.out && !s.lv && s.last && !(done && s.last !== 'fold') ? s.last : '';
  r.tag.hidden = !tagKey;
  if (tagKey) {
    setText(r.tag, tr(`tag.${tagKey}`));
    r.tag.className = `tag ${tagKey}`;
  }
  r.timer.hidden = !turn;
  // bet chips
  const showBet = play && s.bet > 0 && S.street !== 'DONE';
  r.bet.hidden = !showBet;
  if (showBet) setText(r.bet.lastChild, fmt(s.bet));
  r.dealer.hidden = !(play && S.dealer === si);
  // face-down cards for players in the hand, face-up at the showdown
  if (r.mini) {
    const shown = done && S.show && S.show[si];
    const inHand = play && !s.fold && !s.out && !s.lv && S.hn > 0 && !shown && !S.voided;
    const mk = `${inHand ? 1 : 0}|${S.hn}`;
    if (r.mini.dataset.k !== mk) {
      r.mini.dataset.k = mk;
      r.mini.replaceChildren();
      if (inHand) r.mini.append(cardEl(-1, 'xs'), cardEl(-1, 'xs'));
    }
    const rk = shown ? `${S.hn}|${shown.join(',')}|${[...winSet].join(',')}` : '';
    if (r.reveal.dataset.k !== rk) {
      r.reveal.dataset.k = rk;
      r.reveal.replaceChildren();
      if (shown) shown.forEach(c => r.reveal.append(cardEl(c, 'sm', winSet.has(c) && won ? 'win' : winSet.size ? 'dim' : '')));
    }
  }
  const ev = done && S.evs && S.evs[si];
  const lab = ev ? handText(ev.d) : '';
  r.label.hidden = !lab || me;
  if (lab) setText(r.label, lab);
  r.label.classList.toggle('win', !!won);
}
// the cards that made the winning hands (to light them up)
function winCards() {
  const set = new Set();
  if (S.street !== 'DONE' || !S.win) return set;
  S.win.forEach(w => (w.best || []).forEach(c => set.add(c)));
  return set;
}

function renderBoard() {
  const box = $('#board');
  const L = G();
  const r = boardRect();
  const play = S.phase === 'PLAY';
  const ws = winCards();
  const key = play ? `${S.gid}|${S.hn}|${S.board.join(',')}|${[...ws].join(',')}|${mode}` : 'none';
  if (keysR.board !== key) {
    const hk = `${S.gid}|${S.hn}`;
    const old = seenFx.board.startsWith(`${hk}|`) ? Number(seenFx.board.split('|')[2]) : 0;
    keysR.board = key;
    seenFx.board = `${hk}|${Math.max(old, S.board.length)}`;
    box.replaceChildren();
    box.style.transform = `translate(${Math.round(r.x)}px, ${r.y}px)`;
    if (play) {
      for (let i = 0; i < 5; i++) {
        const c = S.board[i];
        const d = c == null ? el('div', `card ${mode === 'port' ? 'md2' : 'md'} slot`) : cardEl(c, mode === 'port' ? 'md2' : 'md', ws.size ? (ws.has(c) ? 'win' : 'dim') : '');
        d.style.left = `${i * (L.board.w + L.board.gap)}px`;
        if (c != null && i >= old && !mini()) {
          d.classList.add('flip');
          d.style.animationDelay = `${(i - old) * 0.12}s`;
        }
        box.append(d);
      }
    }
  }
  // the pot: chips already in the middle (bets in front of seats are added at the end of the round)
  const pot = $('#pot');
  const middle = play && S.street !== 'DONE' ? S.seats.reduce((a, s) => a + s.put - s.bet, 0) : 0;
  pot.hidden = !middle;
  if (middle) {
    if (!pot.firstChild) pot.append(chipStack(4), el('span', null, tr('pot')), el('b'));
    pot.children[1].textContent = tr('pot');
    setText(pot.lastChild, fmt(middle));
    pot.style.transform = `translate(${L.cx}px, ${L.pot}px) translate(-50%, 0)`;
  }
}

function renderMine() {
  const box = $('#mine');
  const si = mySeat();
  const play = S.phase === 'PLAY';
  const cards = myCards();
  const s = si >= 0 ? S.seats[si] : null;
  const has = play && s && cards && !s.out && !s.lv && !S.voided;
  const folded = has && s.fold;
  const ws = winCards();
  const won = S.street === 'DONE' && S.win && S.win.some(w => w.s === si);
  const key = has ? `${S.gid}|${S.hn}|${cards.join(',')}|${folded}|${[...ws].join(',')}|${won}|${mode}` : 'none';
  if (keysR.mine !== key) {
    const fresh = has && seenFx.mine !== `${S.gid}|${S.hn}`;
    keysR.mine = key;
    if (has) seenFx.mine = `${S.gid}|${S.hn}`;
    box.replaceChildren();
    if (has) {
      const L = G();
      box.style.transform = `translate(${L.me.x}px, ${L.me.y - L.me.cards}px)`;
      cards.forEach((c, i) => {
        const d = cardEl(c, mode === 'port' ? 'lgp' : 'lg', folded ? 'dim' : ws.size ? (ws.has(c) && won ? 'win' : 'dim') : '');
        d.classList.add(i ? 'second' : 'first');
        if (fresh && !mini()) {
          d.classList.add('dealt');
          d.style.animationDelay = `${0.15 + i * 0.12}s`;
        }
        box.append(d);
      });
    }
  }
  // hand hint
  const hint = $('#hint');
  const ev = has && !folded ? P.evaluate(cards.concat(S.board)) : null;
  const shown = S.street === 'DONE' && S.evs && S.evs[si];
  const d = shown ? shown.d : ev && hintOn() ? P.describe(ev) : null;
  hint.hidden = !d;
  if (d) {
    const cat = shown ? shown.cat : ev.cat;
    const hk = `${I.lang}|${d.k}|${d.a}|${d.b}|${cat}|${mode}`;
    if (hint.dataset.k !== hk) {
      hint.dataset.k = hk;
      hint.replaceChildren(el('small', null, tr('hint.k')), el('b', null, handText(d)));
      const m = el('div', 'meter');
      const n = P.strength(cat);
      for (let i = 0; i < 5; i++) m.append(el('i', i < n ? 'on' : null));
      hint.append(m);
    }
  }
}

function renderBanner() {
  const b = $('#banner');
  const play = S.phase === 'PLAY';
  const show = play && S.street === 'DONE' && (S.voided || (S.win && S.win.length));
  b.hidden = !show;
  if (!show) {
    keysR.banner = '';
    return;
  }
  const key = `${S.gid}|${S.hn}|${S.voided}|${I.lang}|${mode}`;
  if (keysR.banner === key) return;
  keysR.banner = key;
  b.replaceChildren();
  b.classList.toggle('void', !!S.voided);
  if (S.voided) {
    b.append(el('div', 'h', tr('info.void')));
    return;
  }
  const ws = S.win.slice(0, 2);
  ws.forEach(w => {
    const row = el('div', 'wrow');
    const amt = el('span', 't', `+${fmt(w.amt)}`);
    const nm = el('span', 'nmw');
    nm.append(nameNode(S.seats[w.s].id, 19, 'left'));
    row.append(amt, nm);
    b.append(row);
  });
  const w = S.win[0];
  b.append(el('div', 'h', w.fold ? tr('win.fold') : S.win.length > 1 && S.win[1].amt === w.amt && S.win[1].cat === w.cat ? `${tr('win.split')} · ${handText(w.d)}` : handText(w.d)));
}

function renderInfo() {
  const box = $('#info');
  const show = S.phase === 'PLAY';
  box.hidden = !show;
  if (!show) return;
  if (!box.firstChild) box.append(el('div', 'l1'), el('div', 'l2'), el('div', 'l3'));
  const [sb, bb] = P.blinds(S);
  setText(box.children[0], `${tr('info.blinds', { sb: fmt(sb), bb: fmt(bb) })} · ${tr('info.hand', { n: S.hn })}`);
  updateClocks();
}
const mmss = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
// timers that run between STATEs
function updateClocks() {
  const now = Date.now();
  const box = $('#info');
  if (S.phase === 'PLAY' && box.children.length === 3) {
    const up = D.upAt ? (D.upAt - now > 0 ? tr('info.up', { t: mmss(D.upAt - now) }) : tr('info.upNext')) : '';
    setText(box.children[1], S.lvl >= P.BLINDS.length - 1 ? '' : up);
    setText(box.children[2], S.last ? tr('info.last') : D.endAt ? tr('info.end', { t: mmss(D.endAt - now) }) : '');
    box.children[2].classList.toggle('warn', !!S.last);
  }
  // the turn bar on the seat whose turn it is
  const total = (S.settings.time || 20) * 1000;
  const left = D.deadline ? Math.max(0, D.deadline - now - SLACK) : 0;
  const pct = `${Math.max(0, Math.min(100, (left / total) * 100)).toFixed(1)}%`;
  SE.forEach((r, si) => {
    if (S.turn !== si) return;
    const bar = r.timer.firstChild;
    if (bar.style.width !== pct) bar.style.width = pct;
    r.timer.classList.toggle('low', left < 5000);
  });
  const secs = $('#actions .secs');
  if (secs) setText(secs, `${Math.ceil(left / 1000)}s`);
  const nx = $('#actions .nextin');
  if (nx) setText(nx, D.nextAt ? tr('act.next', { n: Math.max(0, Math.ceil((D.nextAt - now) / 1000)) }) : '');
}

function renderFeed() {
  const f = $('#feed');
  const show = S.phase === 'PLAY' && S.feed.length > 0 && mode === 'land';
  f.hidden = !show;
  if (!show) return;
  if (keysR.feedLang !== `${I.lang}|${S.gid}`) {
    keysR.feedLang = `${I.lang}|${S.gid}`;
    f.replaceChildren();
    f.__keyed = null;
  }
  K.keyed(
    f,
    S.feed.map(x => x.n),
    n => feedLine(S.feed.find(x => x.n === n)),
    (row, n, i) => row.classList.toggle('new', i === S.feed.length - 1)
  );
}
function feedLine(x) {
  const p = { ...x.p };
  if (p.amt != null) p.amt = fmt(p.amt);
  if (p.sb != null) p.sb = fmt(p.sb);
  if (p.bb != null) p.bb = fmt(p.bb);
  if (p.h) p.h = handText(p.h);
  const text = tr(x.k, p);
  if (p.a == null) return el('div', 'nline sys', text);
  return lineWithName(text, x.p.a, 14);
}

// ---------------------------------------------------------------- my turn
let raiseTo = 0;
function renderActions() {
  const box = $('#actions');
  const si = mySeat();
  const play = S.phase === 'PLAY';
  const s = si >= 0 ? S.seats[si] : null;
  const L = play && si >= 0 ? P.legal(S, si) : null;
  let kind = 'none';
  if (play && s) {
    if (L) kind = 'turn';
    else if (S.street === 'DONE') kind = 'next';
    else if (s.fold || s.out || s.lv) kind = 'folded';
    else kind = 'wait';
  } else if (play) kind = S.street === 'DONE' ? 'next' : 'watch';
  box.hidden = kind === 'none';
  const key = `${kind}|${S.hn}|${S.tk}|${I.lang}|${pending ? 1 : 0}|${mode}`;
  if (keysR.actions === key) return;
  const fresh = kind === 'turn' && seenFx.tk !== `${S.gid}|${S.hn}|${S.tk}`;
  keysR.actions = key;
  if (kind === 'turn') seenFx.tk = `${S.gid}|${S.hn}|${S.tk}`;
  box.replaceChildren();
  box.className = kind;
  if (kind === 'none') return;
  if (kind !== 'turn') {
    const msg = kind === 'next' ? '' : tr(kind === 'folded' ? 'act.folded' : kind === 'watch' ? 'act.watch' : 'act.wait');
    if (msg) box.append(el('div', 'msg', msg));
    if (kind === 'next') box.append(el('div', 'msg nextin'));
    updateClocks();
    return;
  }
  if (fresh) {
    raiseTo = Math.min(L.maxTo, Math.max(L.minTo, presetTo(L, 0.75)));
    if (!mini()) SFX.turn();
  }
  const send = (k, to) => {
    if (pending) return;
    pending = { hn: S.hn, tk: S.tk, at: Date.now() };
    SFX.click();
    toOwner({ t: 'ACT', k, to, hn: S.hn, tk: S.tk });
    render();
  };
  const top = el('div', 'atop');
  top.append(el('span', 'turnlab', tr('toast.yourTurn')), el('span', 'secs'));
  box.append(top);
  if (L.canRaise && L.maxTo > L.minTo) {
    const pre = el('div', 'presets');
    [['act.half', 0.5], ['act.threeq', 0.75], ['act.pot', 1], ['act.max', -1]].forEach(([k, f]) => {
      const b = el('button', 'pre', tr(k));
      b.type = 'button';
      b.disabled = !!pending;
      b.onclick = () => {
        raiseTo = f < 0 ? L.maxTo : Math.min(L.maxTo, Math.max(L.minTo, presetTo(L, f)));
        syncSlider();
      };
      pre.append(b);
    });
    box.append(pre);
    const sl = el('div', 'slider');
    const inp = el('input');
    inp.type = 'range';
    inp.min = String(L.minTo);
    inp.max = String(L.maxTo);
    inp.step = String(stepOf());
    inp.value = String(raiseTo);
    inp.disabled = !!pending;
    inp.setAttribute('aria-label', tr('act.raise'));
    inp.oninput = () => {
      let v = Number(inp.value);
      if (v >= L.maxTo - stepOf() / 2) v = L.maxTo;
      raiseTo = Math.max(L.minTo, Math.min(L.maxTo, v));
      syncSlider(true);
    };
    // type the exact amount; the green button always shows what will really be sent
    const amt = el('input', 'amt');
    amt.type = 'text';
    amt.inputMode = 'numeric';
    amt.autocomplete = 'off';
    amt.maxLength = 9;
    amt.disabled = !!pending;
    amt.setAttribute('aria-label', tr('act.type'));
    amt.title = tr('act.type');
    amt.onfocus = () => amt.select();
    amt.oninput = () => {
      const v = amt.value.replace(/\D/g, '');
      if (v !== amt.value) amt.value = v;
      raiseTo = Math.max(L.minTo, Math.min(L.maxTo, Number(v) || 0));
      syncSlider();
    };
    amt.addEventListener('keydown', e => e.key === 'Enter' && amt.blur()); // not onkeydown: its `false` would block typing
    amt.onblur = () => {
      syncSlider();
      setTimeout(fit, 250); // after the click that took the focus away
    };
    sl.append(inp, amt);
    box.append(sl);
  }
  const btns = el('div', 'btns');
  const mk = (cls, label, sub, fn) => {
    const b = el('button', `btn ${cls}`);
    b.type = 'button';
    b.append(el('span', null, label));
    if (sub) b.append(el('small', null, sub));
    b.disabled = !!pending;
    b.onclick = fn;
    btns.append(b);
    return b;
  };
  if (!L.check) mk('fold', tr('act.fold'), '', () => send('FOLD'));
  if (L.check) mk('call', tr('act.check'), '', () => send('CHECK'));
  else if (L.call >= s.st) mk('call', tr('act.allin'), fmt(L.call), () => send('CALL'));
  else mk('call', tr('act.call'), fmt(L.call), () => send('CALL'));
  if (L.canRaise) {
    const b = mk('raise', '', fmt(raiseTo), () => send(raiseTo >= L.maxTo ? 'ALLIN' : 'RAISE', raiseTo));
    b.classList.add('rbtn');
  }
  box.append(btns);
  syncSlider();
  updateClocks();

  function syncSlider(fromInput) {
    const inp = box.querySelector('input[type=range]');
    if (inp && !fromInput) inp.value = String(raiseTo);
    const amt = box.querySelector('.slider .amt');
    if (amt && document.activeElement !== amt) amt.value = String(raiseTo);
    const rb = box.querySelector('.rbtn');
    if (rb) {
      const all = raiseTo >= L.maxTo;
      // texts in place: leaving the bet box runs this between press and release of this very button,
      // and swapping its children there would lose the click
      setText(rb.children[0], all ? tr('act.allin') : S.cur === 0 ? tr('act.bet') : tr('act.raise'));
      setText(rb.children[1], fmt(raiseTo));
      rb.classList.toggle('all', all);
    }
    box.querySelectorAll('.pre').forEach((b, i) => {
      const f = [0.5, 0.75, 1, -1][i];
      const v = f < 0 ? L.maxTo : Math.min(L.maxTo, Math.max(L.minTo, presetTo(L, f)));
      b.classList.toggle('on', v === raiseTo);
    });
  }
}
const stepOf = () => Math.max(5, P.blinds(S)[0]);
// a raise to a share of the pot (after calling), rounded to the small blind
function presetTo(L, f) {
  const si = mySeat();
  const s = S.seats[si];
  const pot = S.seats.reduce((a, x) => a + x.put, 0);
  const to = s.bet + L.toCall + f * (pot + L.toCall);
  const st = stepOf();
  return Math.round(to / st) * st;
}

// ---------------------------------------------------------------- effects from STATE changes
function effects(a, b) {
  if (!a || !b || a.gid !== b.gid || b.phase !== 'PLAY' || mini()) return;
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const si = mySeat();
  if (a.hn !== b.hn) {
    // a new hand: cards fly to every seat in it
    let k = 0;
    b.seats.forEach((s, i) => {
      if (s.fold || s.out) return;
      if (!quiet) flyCard(i, k * 60);
      setTimeout(SFX.deal, k * 60);
      k++;
    });
    return;
  }
  // chips put in this street fly from the seat to its bet spot
  let chips = false;
  b.seats.forEach((s, i) => {
    const o = a.seats[i];
    if (!o) return;
    if (s.put > o.put) {
      chips = true;
      if (!quiet) flyChips(seatPos(i), toward(i, 0.42), 0);
    }
    if (s.last !== o.last && s.last === 'fold') SFX.fold();
    if (s.last !== o.last && s.last === 'check') SFX.check();
    if (s.allin && !o.allin) SFX.allin();
  });
  if (chips) SFX.chip();
  // the round ended: bets slide into the pot
  if (b.board.length > a.board.length || (b.street === 'DONE' && a.street !== 'DONE')) {
    a.seats.forEach((s, i) => s.bet > 0 && !quiet && flyChips(toward(i, 0.42), [G().cx, G().pot + 12], 0));
    if (b.board.length > a.board.length) setTimeout(SFX.flip, 120);
  }
  // somebody won: the pot flies to them
  if (b.street === 'DONE' && a.street !== 'DONE' && b.win && b.win.length) {
    b.win.forEach((w, k) => !quiet && flyChips([G().cx, G().pot + 12], seatPos(w.s), 450 + k * 200, 5));
    const iWon = b.win.some(w => w.s === si);
    setTimeout(() => (iWon ? SFX.win() : si >= 0 && b.show && b.show[si] ? SFX.lose() : SFX.chip()), 500);
    if (iWon && !b.win[0].fold) K.confetti(40);
  }
  if (b.turn === si && si >= 0 && (a.turn !== si || a.tk !== b.tk)) {
    /* the action bar plays the turn sound when it opens */
  }
}
function fxNode(node, from, to, delay, ms) {
  const fx = $('#fx');
  node.style.transform = `translate(${from[0]}px, ${from[1]}px)`;
  fx.append(node);
  const anim = node.animate(
    [
      { transform: `translate(${from[0]}px, ${from[1]}px)`, opacity: 1 },
      { transform: `translate(${to[0]}px, ${to[1]}px)`, opacity: 1 },
    ],
    { duration: ms, delay, easing: 'cubic-bezier(.3,.7,.4,1)', fill: 'both' }
  );
  anim.onfinish = () => node.remove();
  setTimeout(() => node.remove(), delay + ms + 400);
}
function flyChips(from, to, delay, n = 3) {
  for (let k = 0; k < n; k++) {
    const c = el('i', 'chip fly');
    c.style.setProperty('--c', ['#ffcd75', '#b13e53', '#3b5dc9', '#38b764'][k % 4]);
    fxNode(c, [from[0] - 10 + k * 3, from[1] - 10 - k * 2], [to[0] - 10 + k * 3, to[1] - 10 - k * 2], delay + k * 40, 420);
  }
}
function flyCard(si, delay) {
  const [x, y] = seatPos(si);
  const [dx, dy] = G().deck;
  fxNode(el('div', 'card xs back fly'), [dx - 13, dy - 18], [x - 13, y - 30], delay, 380);
}

// ---------------------------------------------------------------- lobby
const lob = {};
function sbtn(cls, text, onClick, disabled = false) {
  const b = el('button', `sbtn ${cls}`.trim());
  b.type = 'button';
  b.append(K.digits(text));
  b.disabled = disabled;
  b.onclick = () => {
    SFX.click();
    onClick();
  };
  return b;
}
function optRow(label, key, values, text) {
  const row = el('div', 'optrow');
  row.append(el('span', 'ol', label));
  const bx = el('div', 'obtns');
  values.forEach(v => {
    const b = el('button', 'tbtn');
    b.type = 'button';
    b.dataset.v = String(v);
    b.append(K.digits(text(v)));
    b.onclick = () => {
      if (!amHost()) return;
      SFX.click();
      toOwner({ t: 'SET', ...S.settings, [key]: v });
    };
    bx.append(b);
  });
  row.append(bx);
  row.dataset.key = key;
  return row;
}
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
    h.append(el('span', 'suitc', '♠'), document.createTextNode(` ${tr('lobby.title')} `), el('span', 'suitc red', '♥'));
    lob.seatsH = el('h3');
    lob.list = el('div', 'lseats');
    lob.watch = el('p', 'note');
    const opts = el('div', 'opts');
    lob.rows = [
      optRow(tr('lobby.time'), 'time', OPTS.time, v => `${v}s`),
      optRow(tr('lobby.up'), 'up', OPTS.up, v => tr('lobby.min', { n: v })),
      optRow(tr('lobby.len'), 'len', OPTS.len, v => (v ? tr('lobby.min', { n: v }) : tr('lobby.unlimited'))),
      optRow(tr('lobby.rebuy'), 'rebuy', OPTS.rebuy, v => (v ? tr('lobby.on') : tr('lobby.off'))),
    ];
    opts.append(...lob.rows);
    // personal: the hand hint
    const hr = el('div', 'optrow mine');
    hr.append(el('span', 'ol', tr('lobby.hint')));
    const hb = el('div', 'obtns');
    [1, 0].forEach(v => {
      const b = el('button', 'tbtn', v ? tr('lobby.on') : tr('lobby.off'));
      b.type = 'button';
      b.dataset.v = String(v);
      b.onclick = () => {
        SFX.click();
        setPref('pp-hint', !!v);
        keysR.lobbyLive = '';
        render();
      };
      hb.append(b);
    });
    hr.append(hb);
    lob.hint = hb;
    opts.append(hr);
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
      row.append(nm, el('span', 'hostb'));
      return row;
    },
    (row, id) => {
      setHat(row.firstChild, id);
      setText(row.lastChild, id === hostId ? '👑' : '');
    }
  );
  setText(lob.watch, watchers.length ? `👁 ${tr('lobby.watch')}: ${watchers.length}` : '');
  lob.watch.hidden = !watchers.length;
  const live = `${JSON.stringify(S.settings)}|${players.length}|${!!S.watch[ss.me.id]}|${hintOn()}`;
  if (keysR.lobbyLive !== live) {
    keysR.lobbyLive = live;
    lob.rows.forEach(row => {
      const k = row.dataset.key;
      row.querySelectorAll('.tbtn').forEach(b => {
        b.classList.toggle('on', String(S.settings[k]) === b.dataset.v);
        b.disabled = !host;
      });
    });
    lob.hint.querySelectorAll('.tbtn').forEach(b => b.classList.toggle('on', (b.dataset.v === '1') === hintOn()));
    lob.btns.replaceChildren();
    const watching = !!S.watch[ss.me.id];
    lob.btns.append(
      sbtn('', watching ? tr('lobby.play') : tr('lobby.justWatch'), () => {
        setPref('pp-watch', !watching);
        toOwner({ t: 'WATCH', on: !watching });
      })
    );
    if (host) {
      lob.btns.append(sbtn('', tr('lobby.shuffle'), () => toOwner({ t: 'SHUFFLE' })));
      lob.btns.append(sbtn('go', tr('lobby.start'), () => toOwner({ t: 'START' }), players.length < 2));
    }
    const notes = [tr('lobby.chips', { n: fmt(STACK) })];
    if (!host) notes.push(tr('lobby.waitHost'));
    else if (players.length < 2) notes.push(tr('lobby.need2'));
    if (S.order.length > MAX_SEATS) notes.push(tr('lobby.full'));
    setText(lob.note, notes.join(' '));
  }
  if (keysR.lobbyProg !== PROG.key()) {
    keysR.lobbyProg = PROG.key();
    lob.prog.replaceChildren(PROG.panel());
  }
}

// ---------------------------------------------------------------- result
function renderResult() {
  const modal = $('#result');
  const show = S.phase === 'OVER' && !mini();
  modal.hidden = !show;
  if (!show) return;
  const key = `${S.gid}|${I.lang}|${amHost()}|${PROG.key()}`;
  if (keysR.result === key) return;
  keysR.result = key;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  panel.append(el('h2', null, tr('result.title')));
  const w = S.result[0];
  if (w != null && S.seats[w]) {
    const top = el('div', 'champ');
    top.append(hatted(S.seats[w].id, 64));
    const nm = el('div', 'nmwrap big');
    nm.append(nameNode(S.seats[w].id, 22));
    top.append(el('span', 'crown', '🏆'), nm);
    setHat(top.firstChild, S.seats[w].id);
    panel.append(top);
  }
  const list = el('div', 'rlist');
  S.result.forEach((si, k) => {
    const s = S.seats[si];
    if (!s) return;
    const row = el('div', `rrow${k === 0 ? ' first' : ''}`);
    const nm = el('div', 'nmwrap');
    nm.append(nameNode(s.id, 16, 'left'));
    const v = S.final ? S.final[si] : 0;
    row.append(el('div', 'rk', String(k + 1)), nm, el('div', v ? 'val' : 'val off', v ? fmt(v) : s.lv ? tr('seat.left') : tr('seat.out')));
    list.append(row);
  });
  panel.append(list, el('p', 'note center', tr('result.hands', { n: S.hn })));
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
const EXAMPLES = {
  9: 'As Ks Qs Js 10s', 8: '9h 8h 7h 6h 5h', 7: 'Kc Kd Kh Ks 2d', 6: 'Qh Qd Qs 4c 4h', 5: 'Ad Jd 8d 5d 3d',
  4: '9c 8d 7s 6h 5c', 3: '7c 7d 7s Kh 2c', 2: 'Jh Jc 4s 4d Ac', 1: '10h 10s 8c 5d 2h', 0: 'Ah Qc 9d 6s 3h',
};
const cardOf = s => P.RANKS.indexOf(s.slice(0, -1)) * 4 + P.SUITS.indexOf(s.slice(-1));
function setHelp(on) {
  helpOpen = on;
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const body = el('div', 'body', tr('help.body'));
  const ranks = el('div', 'ranks');
  ranks.append(el('h3', null, tr('help.ranks')));
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0].forEach(k => {
    const row = el('div', 'rkrow');
    const cs = el('div', 'rkcards');
    EXAMPLES[k].split(' ').forEach(x => cs.append(cardEl(cardOf(x), 'xs2')));
    row.append(el('span', 'rkn', tr(`r.${k}`)), cs);
    ranks.append(row);
  });
  const btns = el('div', 'panel-btns');
  btns.append(sbtn('go', tr('help.ok'), () => setHelp(false)));
  panel.append(el('h2', null, tr('help.title')), body, ranks, K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
}

function setLang(l) {
  I.set(l);
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  $('#hint').dataset.k = '';
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (helpOpen) setHelp(true);
  render();
}

// ---------------------------------------------------------------- wiring
function buildStatic() {
  $('#logo').innerHTML = `${suitSvg('s', 3)}<span>PIXEL POKER</span>`;
  $('#feltlogo').innerHTML = `${suitSvg('s', 2)}<span>PIXEL POKER</span>${suitSvg('h', 2)}`;
}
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
});

// the host's clock; a Worker keeps it ticking while the host's tab is in the background
let lastAsk = 0;
function tick() {
  ownerTick();
  updateClocks();
  // my cards did not arrive (lost message, reload): ask the host again
  const si = mySeat();
  const now = Date.now();
  // the host turned my action down (too late, out of date): let me try again
  if (pending && now - pending.at > 3000) {
    pending = null;
    render();
  }
  if (hostId && !amHost() && S.phase === 'PLAY' && si >= 0 && S.hn > 0 && !S.voided && !S.seats[si].out && !S.seats[si].lv && !myCards() && now - lastAsk > 2500) {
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
  window.__pp = {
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
    ss,
    D,
    toOwner,
    render,
    mySeat,
    keysR,
    PROG,
  };

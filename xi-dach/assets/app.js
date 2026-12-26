// Xì Dách — a Free4Talk External App: Vietnamese blackjack against a dealer who changes every round.
// The host's browser (the room OWNER at first) runs the table: it shuffles, deals, times each stage
// and broadcasts the public STATE. Cards never go into the STATE until they are shown: each player
// gets their own hand in a private HAND message. If the host leaves, the next player takes over;
// the deck went with the old host, so hands not checked yet are called off.

const f4t = window.Free4Talk();
const K = window.F4TKit;
const X = window.XD_RULES;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.XD_I18N, 'xd-lang');
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;

const GAME_ID = 'xi-dach';
const GAME_NAME = 'Xì Dách';
const MAX_SEATS = 7; // six players and the dealer
const START = 200;
const LIXI = 20;
const BETS = [5, 10, 20];
const OPTS = { rounds: [6, 10, 15] };
const T_BET = 8000;
const T_PLAY = 15000;
const T_DEALER = 20000;
const T_DONE = 4500;
const SLACK = 1200; // ms added to every stage for network delay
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
  settings: { rounds: 10 },
  seats: [], // { id, co, bet, pb, n, st, res, p, lv, dm, lx }
  rn: 0, // round number
  dl: -1, // dealer seat
  st: '', // BET | PLAY | DEALER | DONE
  tk: 0, // stage counter
  show: {}, // seat -> cards shown (checked or instant)
  dshow: null, // the dealer's cards once shown
  ev: [], // { n, k, si, m } for banners
  evn: 0,
  why: '', // a called-off round: the reason key
  result: [],
  final: null,
};
// owner only: the deck, every hand and the clocks
const O = { deck: [], hands: {}, key: '', deadline: 0, nextAt: 0 };
// client clocks (this machine's time)
const D = { deadline: 0, nextAt: 0 };
let mine = null; // my cards: { gid, rn, c }

const mySeat = () => S.seats.findIndex(s => s.id === ss.me.id);
const seatOf = id => S.seats.findIndex(s => s.id === id);
const mini = () => document.body.classList.contains('mini');
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => String(Math.round(n));
const amDealer = () => S.phase === 'PLAY' && S.dl >= 0 && S.dl === mySeat();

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
  return { d: r(O.deadline), n: r(O.nextAt) };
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
// a seated player's own cards, to them only
function syncPriv(id) {
  const si = seatOf(id);
  if (S.phase !== 'PLAY' || si < 0 || O.key !== `${S.gid}:${S.rn}` || !O.hands[si]) return;
  const msg = { t: 'HAND', gid: S.gid, rn: S.rn, c: O.hands[si].slice() };
  if (id === ss.me.id) setMine(msg);
  else ss.send(id, msg);
}
const syncAll = () => S.seats.forEach(s => syncPriv(s.id));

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
  O.deck = [];
  O.hands = {};
  O.key = '';
  O.deadline = 0;
  O.nextAt = 0;
  if (S.phase === 'PLAY') {
    const here = ss.allIds();
    S.seats.forEach(s => !here.includes(s.id) && (s.lv = 1));
    if (S.st !== 'DONE') {
      // the deck went with the old host: hands not checked yet are called off
      players().forEach(i => !S.seats[i].res && voidSeat(i));
      S.why = 'st.voidHost';
      S.st = 'DONE';
      S.tk++;
    }
    O.nextAt = Date.now() + 3000;
  }
  ownerSyncOrder();
  push();
  K.toast(tr('toast.newHost'), 'info');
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
    const s = JSON.parse(localStorage.getItem('xd-settings') || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem('xd-settings', JSON.stringify(S.settings));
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
const newSeat = id => ({ id, co: START, bet: 0, pb: 10, n: 0, st: '', res: null, p: 0, lv: 0, dm: 0, lx: 0 });
// the players in this round (not the dealer)
const players = () => S.seats.map((s, i) => i).filter(i => S.seats[i].p && i !== S.dl);
// players whose hand is not settled yet
const pending = () => players().filter(i => !S.seats[i].res);

function addEv(k, si, m = 0) {
  S.evn++;
  S.ev.push({ n: S.evn, k, si, m });
  if (S.ev.length > 6) S.ev.shift();
}

// ---------------------------------------------------------------- owner: the game
function startGame() {
  ownerSyncOrder();
  const ids = lobbyPlayers();
  if (ids.length < 2) return;
  Object.assign(S, {
    phase: 'PLAY', gid: 1 + Math.floor(rand() * 1e9), seats: ids.map(newSeat), rn: 0, dl: -1, st: '', tk: S.tk + 1,
    show: {}, dshow: null, ev: [], why: '', result: [], final: null,
  });
  startRound();
}
function startRound() {
  if (S.phase !== 'PLAY') return;
  ownerSyncOrder();
  const here = ss.allIds();
  // newcomers sit down; players who came back play on
  lobbyPlayers().forEach(id => S.seats.length < MAX_SEATS && seatOf(id) < 0 && S.seats.push(newSeat(id)));
  S.seats.forEach(s => (s.lv = here.includes(s.id) ? 0 : 1));
  const live = S.seats.map((s, i) => i).filter(i => !S.seats[i].lv);
  if (S.rn >= S.settings.rounds || live.length < 2) return endGame();
  S.rn++;
  // the dealer moves to the next player still here
  let d = S.dl;
  for (let k = 0; k < S.seats.length; k++) {
    d = (d + 1) % S.seats.length;
    if (!S.seats[d].lv) break;
  }
  S.dl = d;
  S.seats.forEach(s => Object.assign(s, { p: s.lv ? 0 : 1, bet: 0, n: 0, st: '', res: null, dm: 0, lx: 0 }));
  live.forEach(i => {
    const s = S.seats[i];
    if (s.co <= 0) {
      s.co += LIXI;
      s.lx = 1;
      addEv('LX', i, LIXI);
    }
    if (i !== S.dl) s.bet = Math.min(s.pb, s.co);
  });
  Object.assign(S, { show: {}, dshow: null, why: '', st: 'BET', tk: S.tk + 1 });
  O.deck = X.deck(rand);
  O.hands = {};
  O.key = `${S.gid}:${S.rn}`;
  O.deadline = Date.now() + T_BET + SLACK;
  O.nextAt = 0;
  push();
}
// two cards each; special hands are shown and paid at once
function deal() {
  const now = Date.now();
  S.seats.forEach((s, i) => {
    if (!s.p) return;
    O.hands[i] = [O.deck.pop(), O.deck.pop()];
    s.n = 2;
  });
  S.tk++;
  const dh = O.hands[S.dl];
  const di = X.instant(dh);
  if (di) {
    // the dealer has xì bàn / xì dách: everyone is compared now
    S.dshow = dh.slice();
    addEv(di === 2 ? 'XB' : 'XD', S.dl, 0);
    players().forEach(i => settle(i));
    return finishRound();
  }
  players().forEach(i => {
    const k = X.instant(O.hands[i]);
    if (!k) return;
    const r = settle(i);
    addEv(r.k, i, r.m);
  });
  if (!pending().length) return finishRound();
  S.st = 'PLAY';
  O.deadline = now + T_PLAY + SLACK;
  push();
  syncAll();
}
// compare a player with the dealer and move the coins
function settle(i) {
  const s = S.seats[i];
  const d = S.seats[S.dl];
  const ph = X.hand(O.hands[i]);
  const v = X.compare(ph, X.hand(O.hands[S.dl]));
  let m = 0;
  if (v > 0) {
    m = Math.min(v * s.bet, Math.max(0, d.co));
    d.co -= m;
    s.co += m;
  } else if (v < 0) {
    m = -Math.min(-v * s.bet, Math.max(0, s.co));
    s.co += m;
    d.co -= m;
  }
  d.dm -= m;
  s.res = { k: ph.k, t: ph.t, m, v: Math.sign(v) };
  s.st = 'S';
  S.show[i] = O.hands[i].slice();
  return s.res;
}
function voidSeat(i) {
  const s = S.seats[i];
  s.res = { k: '', t: 0, m: 0, v: 0, void: 1 };
  s.st = 'S';
}
function hit(si) {
  const h = O.hands[si];
  if (!h || X.done(h) || !O.deck.length) return false;
  h.push(O.deck.pop());
  S.seats[si].n = h.length;
  return true;
}
// every player stood (or busted / five cards): the dealer's turn
function checkStood() {
  if (S.st !== 'PLAY') return false;
  if (pending().some(i => S.seats[i].st !== 'S')) return false;
  toDealer();
  return true;
}
function toDealer() {
  S.st = 'DEALER';
  S.tk++;
  O.deadline = Date.now() + T_DEALER + SLACK;
  if (!pending().length) return finishRound();
  push();
}
const dealerHand = () => O.hands[S.dl] || [];
const dealerReady = () => X.total(dealerHand()) >= X.DEALER || X.done(dealerHand());
function xet(i) {
  S.dshow = dealerHand().slice();
  const r = settle(i);
  if (r.k === 'NL' || r.k === 'BUST') addEv(r.k, i, r.m);
}
function finishRound() {
  S.st = 'DONE';
  S.tk++;
  if (O.hands[S.dl]) S.dshow = O.hands[S.dl].slice();
  O.deadline = 0;
  O.nextAt = Date.now() + T_DONE;
  push();
  syncAll();
}
function voidRound(why) {
  pending().forEach(voidSeat);
  S.why = why;
  finishRound();
}
function endGame() {
  if (S.phase !== 'PLAY') return;
  const idx = S.seats.map((s, i) => i);
  idx.sort((a, b) => (S.seats[a].lv ? 1 : 0) - (S.seats[b].lv ? 1 : 0) || S.seats[b].co - S.seats[a].co || a - b);
  S.result = idx;
  S.final = S.seats.map(s => s.co);
  S.phase = 'OVER';
  S.st = '';
  Object.assign(O, { deadline: 0, nextAt: 0 });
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
  if (S.st === 'DONE') {
    if (O.nextAt && now >= O.nextAt) {
      O.nextAt = 0;
      startRound();
    }
    return;
  }
  if (!O.deadline || now < O.deadline) return;
  O.deadline = 0;
  if (S.st === 'BET') return deal();
  if (S.st === 'PLAY') {
    // out of time: stand at 16+, otherwise draw until 16
    pending().forEach(i => {
      const s = S.seats[i];
      if (s.st === 'S') return;
      X.autoDraw(O.hands[i], O.deck, X.STAND);
      s.n = O.hands[i].length;
      s.st = 'S';
    });
    syncAll();
    return toDealer();
  }
  if (S.st === 'DEALER') {
    X.autoDraw(dealerHand(), O.deck, X.DEALER);
    S.seats[S.dl].n = dealerHand().length;
    pending().forEach(xet);
    finishRound();
  }
}

// someone left the room
function onLeave() {
  ownerSyncOrder();
  if (S.phase === 'PLAY') {
    const here = ss.allIds();
    let dealerGone = false;
    S.seats.forEach((s, i) => {
      if (s.lv || here.includes(s.id)) return;
      s.lv = 1;
      if (!s.p || S.st === 'DONE') return;
      if (i === S.dl) dealerGone = true;
      else if (!s.res) voidSeat(i);
    });
    if (S.st !== 'DONE' && S.st) {
      if (dealerGone) return voidRound('st.void');
      if (!players().some(i => !S.seats[i].lv)) return voidRound('');
      if (S.st === 'PLAY' && checkStood()) return;
      if (S.st === 'DEALER' && !pending().length) return finishRound();
    }
  }
  push();
}

function onOwner(from, d) {
  const host = from === ss.me.id;
  const si = seatOf(from);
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
      S.st = '';
      ownerSyncOrder();
      return push();
    default:
  }
  // moves in the round
  if (S.phase !== 'PLAY' || si < 0 || d.rn !== S.rn || !S.seats[si].p) return;
  const s = S.seats[si];
  if (d.t === 'BET') {
    if (S.st !== 'BET' || si === S.dl || !BETS.includes(d.v)) return;
    s.pb = d.v;
    s.bet = Math.min(d.v, s.co);
    return push();
  }
  if (d.t === 'HIT') {
    if (S.st === 'PLAY' && si !== S.dl && !s.res && s.st !== 'S') {
      if (!hit(si)) return;
      if (X.done(O.hands[si])) s.st = 'S';
      syncPriv(from);
      if (!checkStood()) push();
      return;
    }
    if (S.st === 'DEALER' && si === S.dl) {
      if (!hit(si)) return;
      const dh = dealerHand();
      if (S.dshow) S.dshow = dh.slice();
      syncPriv(from);
      if (X.done(dh)) {
        // bust or five cards: every hand left is checked now
        if (X.total(dh) > 21) addEv('BUST', si, 0);
        else addEv('NL', si, 0);
        pending().forEach(xet);
        return finishRound();
      }
      return push();
    }
    return;
  }
  if (d.t === 'STAND') {
    if (S.st !== 'PLAY' || si === S.dl || s.res || s.st === 'S' || !X.canStand(O.hands[si] || [])) return;
    s.st = 'S';
    if (!checkStood()) push();
    return;
  }
  if (d.t === 'XET' || d.t === 'XALL') {
    if (S.st !== 'DEALER' || si !== S.dl || !dealerReady()) return;
    const list = d.t === 'XALL' ? pending() : pending().filter(i => i === d.si);
    if (!list.length) return;
    list.forEach(xet);
    if (!pending().length) return finishRound();
    push();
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
  if (!d || !Array.isArray(d.c) || d.c.length < 1 || d.c.length > X.MAX || !d.c.every(ok)) return;
  if (mine && mine.gid === d.gid && mine.rn === d.rn && mine.c.length > d.c.length) return; // an older copy
  mine = { gid: d.gid, rn: d.rn, c: d.c.slice() };
  render();
}
const myCards = () => (mine && mine.gid === S.gid && mine.rn === S.rn ? mine.c : null);

let prev = null;
let pend = null; // my move on its way to the host: { tk, n, at }
function applyState(s, tm) {
  const old = prev;
  S = s;
  const now = Date.now();
  D.deadline = tm.d ? now + tm.d : 0;
  D.nextAt = tm.n ? now + tm.n : 0;
  if (pend && (pend.tk !== S.tk || pend.rn !== S.rn || (mySeat() >= 0 && S.seats[mySeat()].n !== pend.n))) pend = null;
  effects(old, S);
  countProgress();
  prev = clone(S);
  render();
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'xd-me',
  lookKey: 'xd-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, r: 0, rw: 0, xd: 0, nl: 0, lastR: '', lastG: '' },
  badges: [
    { id: 'g1', icon: '🃏', need: ['g', 1], name: ['First game', 'Ván đầu tiên'], how: ['Play a game', 'Chơi 1 trận'] },
    { id: 'xd1', icon: '🧧', need: ['xd', 1], name: ['Blackjack!', 'Xì dách!'], how: ['Get a Blackjack or Double Ace', 'Có Xì dách hoặc Xì bàn'] },
    { id: 'nl1', icon: '🖐️', need: ['nl', 1], name: ['Five cards', 'Ngũ linh'], how: ['Win with Five Cards', 'Có Ngũ linh'] },
    { id: 'rw20', icon: '🪙', need: ['rw', 20], name: ['Coin taker', 'Ăn xu'], how: ['Win 20 hands', 'Thắng 20 tay bài'] },
    { id: 'w1', icon: '🥇', need: ['w', 1], name: ['Richest', 'Giàu nhất bàn'], how: ['Win a game', 'Thắng 1 trận'] },
    { id: 'g20', icon: '🎮', need: ['g', 20], name: ['Regular', 'Khách quen'], how: ['Play 20 games', 'Chơi 20 trận'] },
    { id: 'w5', icon: '👑', need: ['w', 5], name: ['Card shark', 'Cao thủ'], how: ['Win 5 games', 'Thắng 5 trận'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'g1' },
    { id: 'party', badge: 'xd1' },
    { id: 'cowboy', badge: 'nl1' },
    { id: 'cap', badge: 'rw20' },
    { id: 'wizard', badge: 'w1' },
    { id: 'top', badge: 'g20' },
    { id: 'crown', badge: 'w5' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.result = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} trận · ${r.w} thắng · ${r.rw} tay ăn` : `${r.g} games · ${r.w} won · ${r.rw} hands won`) : ''),
});
function countProgress() {
  const si = mySeat();
  if (si < 0 || !S.gid) return;
  const s = S.seats[si];
  if (S.phase === 'PLAY' && S.st === 'DONE' && s.p) {
    const tag = `${S.gid}:${S.rn}`;
    if (PROG.rec.lastR !== tag) {
      const r = s.res && !s.res.void ? s.res : null;
      const won = si === S.dl ? s.dm > 0 : !!(r && r.v > 0);
      const ch = { lastR: tag, r: PROG.rec.r + 1, rw: PROG.rec.rw + (won ? 1 : 0) };
      const k = r ? r.k : si === S.dl && S.dshow ? X.hand(S.dshow).k : '';
      if (k === 'XD' || k === 'XB') ch.xd = PROG.rec.xd + 1;
      if (k === 'NL' && (si === S.dl || won)) ch.nl = PROG.rec.nl + 1;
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
const myWatchPref = () => pref('xd-watch', false);

// ---------------------------------------------------------------- sounds
const SFX = {
  deal: () => sound.tone([1500], 0.025, 'triangle', 0.025),
  flip: () => sound.tone([900, 1200], 0.03, 'triangle', 0.03),
  chip: () => sound.tone([2200, 2900], 0.035, 'triangle', 0.035),
  turn: () => sound.tone([660, 880, 1320], 0.08, 'triangle', 0.05),
  big: () => sound.tone([523, 659, 784, 1046], 0.09, 'triangle', 0.06),
  bust: () => sound.tone([300, 220, 150], 0.1, 'sawtooth', 0.035),
  win: () => sound.win(),
  lose: () => sound.tone([392, 330, 262], 0.12, 'triangle', 0.035),
  click: () => sound.click(),
};
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.12 } }) : null;

// ---------------------------------------------------------------- layout
// One fixed design box scaled to the frame: landscape 1000x660, portrait 480x860.
// Seats go to named slots: the dealer at the top, me at the bottom, the others around.
const LAY = {
  land: {
    W: 1000, H: 660, top: 'TC',
    slots: { L1: [84, 386], L2: [84, 212], T1: [292, 116], TC: [500, 116], T2: [708, 116], R2: [916, 212], R1: [916, 386], X: [500, 300] },
    oth: { 1: ['L2'], 2: ['L2', 'R2'], 3: ['L1', 'L2', 'R2'], 4: ['L1', 'L2', 'R2', 'R1'], 5: ['L1', 'L2', 'T1', 'T2', 'R2'], 6: ['L1', 'L2', 'T1', 'T2', 'R2', 'R1'] },
    all: { 1: ['TC'], 2: ['T1', 'T2'], 3: ['L2', 'TC', 'R2'], 4: ['L2', 'T1', 'T2', 'R2'], 5: ['L2', 'T1', 'TC', 'T2', 'R2'], 6: ['L1', 'L2', 'T1', 'T2', 'R2', 'R1'], 7: ['L1', 'L2', 'T1', 'TC', 'T2', 'R2', 'R1'] },
    me: { x: 500, y: 486, step: 62, size: 'lg', cw: 80 },
  },
  port: {
    W: 480, H: 860, top: 'P2',
    slots: { P1: [86, 236], P2: [240, 236], P3: [394, 236], P4: [86, 404], P5: [240, 404], P6: [394, 404], P7: [240, 320] },
    oth: { 1: ['P5'], 2: ['P4', 'P6'], 3: ['P4', 'P5', 'P6'], 4: ['P1', 'P3', 'P4', 'P6'], 5: ['P1', 'P3', 'P4', 'P5', 'P6'], 6: ['P1', 'P3', 'P4', 'P5', 'P6', 'P7'] },
    all: { 1: ['P2'], 2: ['P1', 'P3'], 3: ['P1', 'P2', 'P3'], 4: ['P1', 'P3', 'P4', 'P6'], 5: ['P1', 'P2', 'P3', 'P4', 'P6'], 6: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'], 7: ['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7'] },
    me: { x: 200, y: 596, step: 50, size: 'lgp', cw: 64 },
  },
};
let mode = 'land';
let scale = 1;
const G = () => LAY[mode];
function fit() {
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
// where every other seat sits on screen
function places() {
  const L = G();
  const n = S.seats.length;
  const me = mySeat();
  const out = new Map();
  const base = me >= 0 ? me : n - 1;
  const order = [];
  for (let k = 1; k <= n; k++) {
    const i = (base + k) % n;
    if (i !== me) order.push(i);
  }
  let names;
  if (S.dl >= 0 && S.dl !== me && order.includes(S.dl) && order.length > 1) {
    out.set(S.dl, L.slots[L.top]);
    const rest = order.filter(i => i !== S.dl);
    names = L.oth[rest.length] || [];
    rest.forEach((i, k) => out.set(i, L.slots[names[k]] || L.slots[L.top]));
  } else {
    names = L.all[order.length] || [];
    order.forEach((i, k) => out.set(i, L.slots[names[k]] || L.slots[L.top]));
  }
  return out;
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
// size: sm | lg | lgp | xs2
function cardEl(c, size = 'sm', cls = '') {
  const d = el('div', `card ${size} ${cls}`.trim());
  if (c == null || c < 0) {
    d.classList.add('back');
    return d;
  }
  const s = X.SUITS[X.suitOf(c)];
  d.classList.add(s === 'h' || s === 'd' ? 'red' : 'black');
  const px = size === 'lg' ? [3, 6] : size === 'lgp' ? [2, 5] : size === 'sm' ? [2.6, 0] : [2, 3];
  d.innerHTML = `<span class="r">${X.RANKS[X.rankOf(c)]}</span><span class="s1">${suitSvg(s, px[0])}</span><span class="s2">${suitSvg(s, px[1])}</span>`;
  d.setAttribute('aria-label', X.code(c));
  return d;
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
function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}
// a hand's label: "19", "QUẮC 24", "XÌ DÁCH"…
const kindText = h => tr(`k.${h.k}`, { t: h.t });
// a settled hand: "19 · ĂN +10"
function resText(r) {
  if (r.void) return tr('tag.void');
  const k = kindText(r);
  const w = r.v > 0 ? tr('tag.win', { n: r.m }) : r.v < 0 ? tr('tag.lose', { n: -r.m }) : tr('tag.tie');
  return `${k} · ${w}`;
}
const resCls = r => (r.void ? 'void' : r.k === 'BUST' ? 'bust' : r.v > 0 ? 'win' : r.v < 0 ? 'lose' : 'tie');

// ---------------------------------------------------------------- render
const keysR = {};
const SE = new Map(); // seat index -> refs
let helpOpen = false;

function render() {
  document.documentElement.lang = I.lang;
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  renderInfo();
  renderSeats();
  renderMine();
  renderActions();
  renderBanner();
  renderLobby();
  renderResult();
  updateClocks();
  syncLook();
}

function renderInfo() {
  const box = $('#info');
  const show = S.phase === 'PLAY' && S.rn > 0;
  box.hidden = !show;
  if (show) setText(box, S.rn >= S.settings.rounds ? `${tr('info.round', { n: S.rn, m: S.settings.rounds })} · ${tr('info.last')}` : tr('info.round', { n: S.rn, m: S.settings.rounds }));
}

function renderSeats() {
  const box = $('#seats');
  const show = S.phase !== 'LOBBY';
  const key = show ? `${S.gid}|${S.seats.map(s => s.id).join(',')}|${ss.me.id}|${I.lang}` : 'none';
  if (keysR.seats !== key) {
    keysR.seats = key;
    box.replaceChildren();
    SE.clear();
    if (show) S.seats.forEach((s, si) => si !== mySeat() && SE.set(si, makeSeat(si)));
  }
  if (!show) return;
  const pk = `${mode}|${S.dl}|${S.seats.length}|${mySeat()}`;
  if (keysR.place !== pk) {
    keysR.place = pk;
    const pos = places();
    SE.forEach((r, si) => {
      const p = pos.get(si) || [-400, -400];
      r.root.style.transform = `translate(${p[0]}px, ${p[1]}px)`;
    });
  }
  SE.forEach((r, si) => updateSeat(r, si));
}
function makeSeat(si) {
  const s = S.seats[si];
  const root = el('div', 'seat');
  const r = { root };
  r.cards = el('div', 'scards');
  const plate = el('div', 'plate');
  r.hat = hatted(s.id, 34);
  const info = el('div', 'pinfo');
  const n = el('div', 'n');
  n.append(nameNode(s.id, 15, 'left'));
  r.coins = el('div', 'c');
  info.append(n, r.coins);
  r.badge = el('div', 'dbadge', tr('dealer'));
  plate.append(r.badge, r.hat, info);
  r.tag = el('div', 'stag');
  r.xet = el('button', 'xet', `👆 ${tr('act.xet')}`);
  r.xet.type = 'button';
  r.xet.onclick = () => {
    if (!amDealer()) return;
    SFX.click();
    r.xet.disabled = true;
    toOwner({ t: 'XET', si, rn: S.rn });
  };
  root.append(r.cards, plate, r.tag, r.xet);
  $('#seats').append(root);
  return r;
}
// what a seat's cards show: faces if shown, backs if dealt
function seatCards(si) {
  if (si === S.dl && S.dshow) return S.dshow;
  if (S.show && S.show[si]) return S.show[si];
  return null;
}
function fillCards(box, si, n, shown, size) {
  const k = `${S.gid}|${S.rn}|${n}|${shown ? shown.join(',') : ''}|${size}`;
  if (box.dataset.k === k) return;
  const old = Number(box.dataset.n || 0);
  const sameRound = box.dataset.r === `${S.gid}|${S.rn}`;
  box.dataset.k = k;
  box.dataset.r = `${S.gid}|${S.rn}`;
  box.dataset.n = String(n);
  box.replaceChildren();
  const list = shown || Array.from({ length: n }, () => -1);
  list.forEach((c, i) => {
    const d = cardEl(c, size);
    if (!mini() && !reducedMotion() && (!sameRound || i >= old)) {
      d.classList.add('dealt');
      d.style.animationDelay = `${sameRound ? 0 : i * 0.08}s`;
    }
    box.append(d);
  });
}
function seatTag(si) {
  const s = S.seats[si];
  if (!s.p) return [s.lv ? tr('tag.left') : tr('tag.wait'), 'off'];
  if (si === S.dl) {
    const sh = S.dshow;
    if (S.st === 'DONE' && sh) {
      const t = kindText(X.hand(sh));
      return [s.dm ? `${t} · ${s.dm > 0 ? '+' : '−'}${Math.abs(s.dm)}` : t, s.dm > 0 ? 'win' : s.dm < 0 ? 'lose' : 'tie'];
    }
    if (sh) return [kindText(X.hand(sh)), ''];
    return [s.lv ? tr('tag.left') : '', ''];
  }
  if (s.res) return [resText(s.res), resCls(s.res)];
  if (s.lv) return [tr('tag.left'), 'off'];
  if (S.st === 'BET') return [tr('tag.bet', { n: s.bet }), 'bet'];
  if (S.st === 'PLAY') return [s.st === 'S' ? tr('tag.stood') : tr('tag.drawing'), s.st === 'S' ? 'stood' : 'draw'];
  return [tr('tag.stood'), 'stood'];
}
function updateSeat(r, si) {
  const s = S.seats[si];
  const play = S.phase === 'PLAY';
  const dealer = play && si === S.dl;
  r.root.classList.toggle('dealer', dealer);
  r.root.classList.toggle('out', !!s.lv);
  r.root.classList.toggle('acting', play && ((S.st === 'PLAY' && !dealer && s.p && s.st !== 'S') || (S.st === 'DEALER' && dealer)));
  setHat(r.hat, s.id);
  setText(r.coins, `${tr('xu', { n: fmt(s.co) })}${play && !dealer && s.p && s.bet && !s.res ? ` · ${s.bet}` : ''}`);
  r.badge.hidden = !dealer;
  const shown = play && s.p ? seatCards(si) : null;
  fillCards(r.cards, si, play && s.p ? s.n : 0, shown, 'sm');
  const [t, cls] = play ? seatTag(si) : ['', ''];
  r.tag.hidden = !t;
  setText(r.tag, t);
  r.tag.className = `stag ${cls}`;
  const canXet = amDealer() && S.st === 'DEALER' && s.p && !s.res && si !== S.dl;
  r.xet.hidden = !canXet;
  if (canXet) r.xet.disabled = !myReady() || !!(pend && pend.si === si);
}

function renderMine() {
  const si = mySeat();
  const play = S.phase === 'PLAY';
  const s = si >= 0 ? S.seats[si] : null;
  const inRound = play && s && s.p;
  const cards = inRound ? myCards() : null;
  const box = $('#mine');
  const L = G();
  box.hidden = !cards;
  if (cards) {
    const k = `${S.gid}|${S.rn}|${cards.join(',')}|${mode}|${s.res ? resCls(s.res) : ''}`;
    if (keysR.mine !== k) {
      const sameRound = keysR.mineR === `${S.gid}|${S.rn}`;
      const old = sameRound ? Number(keysR.mineN || 0) : 0;
      keysR.mine = k;
      keysR.mineR = `${S.gid}|${S.rn}`;
      keysR.mineN = String(cards.length);
      box.replaceChildren();
      const w = (cards.length - 1) * L.me.step + L.me.cw;
      const x0 = L.me.x - w / 2;
      const lost = s.res && !s.res.void && s.res.v < 0;
      cards.forEach((c, i) => {
        const d = cardEl(c, L.me.size, lost ? 'dim' : s.res && s.res.v > 0 ? 'win' : '');
        d.style.left = `${Math.round(x0 + i * L.me.step)}px`;
        d.style.top = `${L.me.y}px`;
        d.style.rotate = `${((i - (cards.length - 1) / 2) * 4).toFixed(1)}deg`;
        if (i >= old && !mini() && !reducedMotion()) {
          d.classList.add('dealt');
          d.style.animationDelay = `${sameRound ? 0 : 0.1 + i * 0.12}s`;
          if (sameRound) SFX.flip();
        }
        box.append(d);
      });
      keysR.mineW = String(w);
    }
  } else keysR.mine = '';
  // the total badge next to my cards
  const tb = $('#mytotal');
  tb.hidden = !cards;
  if (cards) {
    const h = X.hand(cards);
    const res = s.res;
    const t = res && !res.void ? resText(res) : h.k === 'PT' ? tr('total', { t: h.t }) : kindText(h);
    setText(tb, t);
    tb.className = res ? resCls(res) : h.k === 'BUST' ? 'bust' : h.k === 'PT' ? '' : 'big';
    if (si === S.dl && S.st === 'DONE' && s.dm) {
      setText(tb, `${kindText(h)} · ${s.dm > 0 ? '+' : '−'}${Math.abs(s.dm)}`);
      tb.className = s.dm > 0 ? 'win' : 'lose';
    }
    const w = Number(keysR.mineW || L.me.cw);
    if (mode === 'land') tb.style.transform = `translate(${Math.round(L.me.x + w / 2 + 18)}px, ${L.me.y + 34}px)`;
    else tb.style.transform = `translate(${Math.round(L.me.x + w / 2 + 14)}px, ${L.me.y + 28}px)`;
  }
  // my plate: avatar, coins, bet or dealer badge
  const pl = $('#myplate');
  const showPl = play && !!s;
  pl.hidden = !showPl;
  if (!showPl) return;
  const pk = `${ss.me.id}|${I.lang}`;
  if (keysR.plate !== pk) {
    keysR.plate = pk;
    pl.replaceChildren();
    const hat = hatted(ss.me.id, 40);
    const info = el('div', 'pinfo');
    info.append(el('div', 'n you', tr('you')), el('div', 'c'), el('div', 'b'));
    pl.append(el('div', 'dbadge', tr('dealer')), hat, info);
  }
  setHat(pl.querySelector('.hatted'), ss.me.id);
  setText(pl.querySelector('.c'), tr('xu', { n: fmt(s.co) }));
  const dealer = si === S.dl;
  pl.querySelector('.dbadge').hidden = !dealer;
  pl.classList.toggle('dealer', dealer);
  pl.classList.toggle('acting', (S.st === 'PLAY' && !dealer && s.p && s.st !== 'S') || (S.st === 'DEALER' && dealer));
  setText(pl.querySelector('.b'), !s.p ? tr('tag.wait') : dealer || !s.bet ? '' : tr('tag.bet', { n: s.bet }));
}
const myReady = () => {
  const c = myCards();
  return !!c && (X.total(c) >= X.DEALER || X.done(c));
};

// ---------------------------------------------------------------- status line + my buttons
function statusOf() {
  const si = mySeat();
  const s = si >= 0 ? S.seats[si] : null;
  const playing = s && s.p && !s.lv;
  const dealer = amDealer();
  const left = D.deadline ? Math.max(0, Math.ceil((D.deadline - Date.now() - SLACK) / 1000)) : 0;
  const p = { s: left };
  if (S.st === 'BET') {
    if (dealer) return [tr('st.betDealer'), tr('st.betDealerSub', p), T_BET];
    if (playing) return [tr('st.bet'), tr('st.betSub', p), T_BET];
    return [tr('st.betWatch'), tr('st.betSub', p), T_BET];
  }
  if (S.st === 'PLAY') {
    if (dealer) return [tr('st.playDealer'), tr('st.playDealerSub', p), T_PLAY];
    if (playing && s.res) return [resText(s.res), tr('st.stoodSub'), T_PLAY];
    if (playing && s.st === 'S') return [tr('st.stood'), tr('st.stoodSub'), T_PLAY];
    if (playing) return [tr('st.play'), tr('st.playSub', p), T_PLAY];
    return [tr('st.playWatch'), tr('st.dealerWaitSub', p), T_PLAY];
  }
  if (S.st === 'DEALER') {
    if (dealer) return [tr('st.dealer'), myReady() ? tr('st.dealerSub', p) : tr('st.dealerLow', p), T_DEALER];
    return [tr('st.dealerWait'), tr('st.dealerWaitSub', p), T_DEALER];
  }
  if (S.st === 'DONE') {
    const n = D.nextAt ? Math.max(0, Math.ceil((D.nextAt - Date.now()) / 1000)) : 0;
    return [S.why ? tr(S.why) : tr('st.done'), tr('st.doneSub', { s: n }), 0];
  }
  return null;
}
function updateClocks() {
  const box = $('#status');
  const st = S.phase === 'PLAY' ? statusOf() : null;
  box.hidden = !st;
  if (st) {
    setText(box.children[0], st[0]);
    setText(box.children[1], st[1]);
    const bar = box.children[2];
    bar.hidden = !st[2];
    if (st[2]) {
      const left = D.deadline ? Math.max(0, D.deadline - Date.now() - SLACK) : 0;
      const pct = `${Math.max(0, Math.min(100, (left / st[2]) * 100)).toFixed(1)}%`;
      if (bar.firstChild.style.width !== pct) bar.firstChild.style.width = pct;
      bar.classList.toggle('low', left < 4000);
    }
  }
  const secs = $('#actions .secs');
  if (secs && D.deadline) setText(secs, tr('act.secs', { s: Math.max(0, Math.ceil((D.deadline - Date.now() - SLACK) / 1000)) }));
}

function renderActions() {
  const box = $('#actions');
  const si = mySeat();
  const s = si >= 0 ? S.seats[si] : null;
  const play = S.phase === 'PLAY' && s && s.p && !s.lv;
  const dealer = amDealer();
  const cards = myCards();
  let kind = 'none';
  if (play && S.st === 'BET' && !dealer) kind = 'bet';
  else if (play && S.st === 'PLAY' && !dealer && !s.res && s.st !== 'S' && cards) kind = 'play';
  else if (play && S.st === 'DEALER' && dealer && cards) kind = 'dealer';
  box.hidden = kind === 'none';
  const stand = cards ? X.canStand(cards) : false;
  const key = `${kind}|${S.rn}|${S.tk}|${I.lang}|${pend ? 1 : 0}|${s ? `${s.bet}:${s.pb}` : 0}|${stand}|${myReady()}|${cards ? cards.length : 0}|${mode}`;
  if (keysR.actions === key) return;
  const fresh = kind !== 'none' && keysR.actKind !== `${kind}|${S.rn}`;
  keysR.actions = key;
  keysR.actKind = `${kind}|${S.rn}`;
  box.replaceChildren();
  box.className = kind;
  if (kind === 'none') return;
  if (fresh && kind !== 'bet' && !mini()) SFX.turn();
  const send = (d, extra = {}) => {
    if (pend) return;
    pend = { tk: S.tk, rn: S.rn, n: s.n, at: Date.now(), ...extra };
    SFX.click();
    toOwner({ ...d, rn: S.rn });
    render();
  };
  const top = el('div', 'atop');
  top.append(el('span', 'alab', kind === 'bet' ? tr('act.bet') : ''), el('span', 'secs'));
  box.append(top);
  const btns = el('div', 'btns');
  const mk = (cls, label, fn, dis) => {
    const b = el('button', `btn ${cls}`, label);
    b.type = 'button';
    b.disabled = !!dis;
    b.onclick = fn;
    btns.append(b);
    return b;
  };
  if (kind === 'bet') {
    // a bet bigger than my coins is cut down to what I have
    BETS.forEach(v => {
      const b = mk(`chipb${s.pb === v ? ' on' : ''}`, '', () => {
        SFX.click();
        toOwner({ t: 'BET', v, rn: S.rn });
      });
      b.append(el('i', 'coin'), el('b', null, String(v)));
    });
    box.append(btns);
  } else if (kind === 'play') {
    mk('go', tr('act.hit'), () => send({ t: 'HIT' }), pend);
    mk('pass', tr('act.stand'), () => send({ t: 'STAND' }), pend || !stand);
    box.append(btns);
    if (!stand) box.append(el('div', 'hint', tr('act.young')));
  } else {
    mk('go', tr('act.hit'), () => send({ t: 'HIT' }), pend || X.done(cards));
    mk('pass', tr('act.xetAll'), () => send({ t: 'XALL' }), pend || !myReady());
    box.append(btns);
    if (!myReady()) box.append(el('div', 'hint', tr('act.dealerLow')));
  }
  updateClocks();
}

// ---------------------------------------------------------------- banner for special hands
let seenEv = -1;
let banTimer = 0;
function renderBanner() {
  const b = $('#banner');
  if (S.phase !== 'PLAY') {
    b.hidden = true;
    seenEv = S.evn || 0;
    return;
  }
  if (seenEv < 0) seenEv = S.evn; // just opened: do not replay old banners
  const fresh = S.ev.filter(e => e.n > seenEv);
  if (!fresh.length) return;
  seenEv = S.evn;
  if (mini()) return;
  // the most exciting one: special hands before busts and lucky money
  const rankOf = e => ({ XB: 5, XD: 4, NL: 3, BUST: 2, LX: 1 })[e.k] || 0;
  const me = mySeat();
  const e = fresh.slice().sort((a, c) => rankOf(c) - rankOf(a) || (c.si === me) - (a.si === me))[0];
  const s = S.seats[e.si];
  if (!s) return;
  b.replaceChildren();
  b.className = `k${e.k}`;
  b.append(el('div', 'bt', tr(`ban.${e.k}`)));
  const row = el('div', 'brow');
  const nm = el('span', 'nmw');
  nm.append(nameNode(s.id, 17, 'right'));
  let sub = '';
  if (e.k === 'LX') sub = tr('ban.lx', { n: e.m });
  else if (e.si === S.dl) sub = tr('ban.dealer');
  else sub = e.m > 0 ? tr('ban.won', { n: e.m }) : e.m < 0 ? tr('ban.lost', { n: -e.m }) : tr('ban.tie');
  row.append(nm, el('span', 'bs', sub));
  b.append(row);
  b.hidden = false;
  if (e.k === 'BUST') SFX.bust();
  else if (e.k !== 'LX') SFX.big();
  if ((e.k === 'XD' || e.k === 'XB') && e.si === me) luckRain(30);
  clearTimeout(banTimer);
  banTimer = setTimeout(() => (b.hidden = true), 2600);
}

// ---------------------------------------------------------------- effects from STATE changes
function effects(a, b) {
  if (!a || !b || a.gid !== b.gid || b.phase !== 'PLAY' || mini()) {
    if (a && b && a.phase === 'PLAY' && b.phase === 'OVER' && !mini()) overFx(b);
    return;
  }
  const si = b.seats.findIndex(s => s.id === ss.me.id);
  if (a.rn !== b.rn) SFX.chip();
  if (a.st === 'BET' && b.st !== 'BET') for (let k = 0; k < 6; k++) setTimeout(SFX.deal, k * 70);
  // my hand was settled
  if (si >= 0 && b.seats[si].res && !(a.seats[si] && a.seats[si].res)) {
    const r = b.seats[si].res;
    if (!r.void) setTimeout(() => (r.v > 0 ? SFX.win() : r.v < 0 ? SFX.lose() : SFX.chip()), 250);
  }
  // as the dealer: the round's result
  if (si >= 0 && si === b.dl && b.st === 'DONE' && a.st !== 'DONE' && b.seats[si].dm) setTimeout(() => (b.seats[si].dm > 0 ? SFX.win() : SFX.lose()), 300);
}
function overFx(b) {
  const si = b.seats.findIndex(s => s.id === ss.me.id);
  if (si >= 0 && b.result[0] === si) {
    SFX.win();
    luckRain(70);
  }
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
    lob.rows = [optRow(tr('lobby.rounds'), 'rounds', OPTS.rounds, v => String(v))];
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
        setPref('xd-watch', !watching);
        toOwner({ t: 'WATCH', on: !watching });
      })
    );
    if (host) {
      lob.btns.append(sbtn('', tr('lobby.shuffle'), () => toOwner({ t: 'SHUFFLE' })));
      lob.btns.append(sbtn('go', tr('lobby.start'), () => toOwner({ t: 'START' }), players.length < 2));
    }
    const notes = [tr('lobby.coins', { n: START })];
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
    top.append(el('span', 'crown', '🏆🧧'), nm);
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
    const v = S.final ? S.final[si] : s.co;
    row.append(el('div', 'rk', String(k + 1)), nm, el('div', s.lv ? 'val off' : 'val', s.lv ? tr('seat.left') : tr('xu', { n: fmt(v) })));
    list.append(row);
  });
  panel.append(list, el('p', 'note center', tr('result.rounds', { n: S.rn })));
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
  ['k.XB', 'As Ah'],
  ['k.XD', 'Ad Kc'],
  ['k.NL', '2s 3d 4c 5h 6s'],
  ['k.BUST', 'Kd 8s 6h'],
];
const cardOf = s => X.RANKS.indexOf(s.slice(0, -1)) * 4 + X.SUITS.indexOf(s.slice(-1));
function setHelp(on) {
  helpOpen = on;
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const body = el('div', 'body', tr('help.body'));
  const ranks = el('div', 'ranks');
  EXAMPLES.forEach(([k, cs]) => {
    const row = el('div', 'rkrow');
    const box = el('div', 'rkcards');
    const list = cs.split(' ').map(cardOf);
    list.forEach(c => box.append(cardEl(c, 'xs2')));
    row.append(el('span', 'rkn', tr(k, { t: X.total(list) })), box);
    ranks.append(row);
  });
  const btns = el('div', 'panel-btns');
  btns.append(sbtn('go', 'OK', () => setHelp(false)));
  panel.append(el('h2', null, tr('help.title')), body, ranks, K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
}

function setLang(l) {
  I.set(l);
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  $('#seats').replaceChildren();
  SE.clear();
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (helpOpen) setHelp(true);
  render();
}

// ---------------------------------------------------------------- Tết decorations, all pixel art drawn here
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
function branch(cls, petal, light, flip, vflip) {
  const C = { b: '#5a3423', B: '#8f563b', P: petal, L: light, c: '#ef7d57', g: '#38b764' };
  let r = '';
  BRANCH.forEach((row, y) => [...row].forEach((ch, x) => C[ch] && (r += `<rect x="${flip ? 31 - x : x}" y="${vflip ? 21 - y : y}" width="1.02" height="1.02" fill="${C[ch]}"/>`)));
  return `<svg class="deco ${cls}" viewBox="0 0 32 22" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
}
// two cards, an ace and a king, for the logo
function logoCards() {
  return `<svg width="38" height="40" viewBox="0 0 19 20" shape-rendering="crispEdges" aria-hidden="true"><g transform="rotate(-12 6 11)"><rect x="1" y="3" width="10" height="14" fill="#1a1c2c"/><rect x="2" y="4" width="8" height="12" fill="#f4f4f4"/><text x="3" y="10" font-size="6" font-family="monospace" font-weight="900" fill="#1a1c2c">A</text></g><g transform="rotate(10 13 9)"><rect x="7" y="2" width="10" height="14" fill="#1a1c2c"/><rect x="8" y="3" width="8" height="12" fill="#f4f4f4"/><text x="9" y="9" font-size="6" font-family="monospace" font-weight="900" fill="#b13e53">K</text></g></svg>`;
}
function buildStatic() {
  $('#logo').innerHTML = `${logoCards()}<span>XÌ DÁCH</span><span class="tet">TẾT</span>`;
  $('#lan1').innerHTML = lantern(26);
  $('#lan2').innerHTML = lantern(30);
  $('#lan3').innerHTML = lantern(24);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  let p = '';
  for (let i = 0; i < 24; i++) {
    p += `<i style="left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 100).toFixed(1)}%;background:${i % 2 ? '#ffcd75' : '#f77bb5'};transform:rotate(${Math.round(rnd() * 90)}deg);border-radius:${i % 3 ? '0 50% 0 50%' : '50%'}"></i>`;
  }
  $('#petals').innerHTML = p;
  $('#blossom').innerHTML = branch('br1', '#ffcd75', '#fff09a', false, false) + branch('br2', '#f77bb5', '#ffd0e6', true, false);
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
});

// the host's clock; a Worker keeps it ticking while the host's tab is in the background
let lastAsk = 0;
function tick() {
  ownerTick();
  updateClocks();
  const si = mySeat();
  const now = Date.now();
  // the host turned my move down (too late, out of date): let me try again
  if (pend && now - pend.at > 3000) {
    pend = null;
    render();
  }
  // my cards did not arrive (lost message, reload): ask the host again
  const c = myCards();
  if (hostId && !amHost() && S.phase === 'PLAY' && si >= 0 && S.seats[si].p && S.seats[si].n > 0 && (!c || c.length < S.seats[si].n) && now - lastAsk > 2500) {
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
  window.__xd = {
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

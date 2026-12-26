// Cờ vây (Go) for a Free4Talk room. rules.js knows the game and the bot, skin.js draws the board, this file runs the rest.
//
// Two places to play:
//   room  one shared table. The host's browser (the room OWNER at first) checks every move with rules.js and
//         broadcasts STATE. Two seats, a queue, everyone else watches; the winner stays.
//   solo  against the bot. Runs only on this machine (bot.js in a Worker), so everybody in the room can have
//         a game of their own at the same time. Kept in localStorage, so a reload does not lose it.
// A game: PLAY until both sides pass in a row, SCORE (mark dead stones, both accept or play on), END.

const f4t = window.Free4Talk();
const K = window.F4TKit;
const R = window.RULES;
const SK = window.SKIN;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.GAME_I18N, `${SK.key}-lang`);
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;

const GAME_ID = SK.id;
const GAME_NAME = SK.name;
const BOT = 'BOT';
const VER = window.F4TChangelog ? window.F4TChangelog.version(GAME_ID) : '1.0';
const OPTS = { sz: [9, 13, 19], tc: [5, 10, 20, 0] }; // board size, minutes for each side (0 = no clock)
const OK_MS = 90000; // counting: a player who does nothing for this long accepts the count
const INC_MS = 5000; // added after every move
const START_MS = 3000; // both seats taken -> the game starts
const END_MS = 15000; // result, then the winner stays and the next player sits
const GONE_MS = 45000; // a player who drops out (reload, bad network) has this long to come back
const BOT_MIN_MS = 550; // the bot never answers faster than this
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
const store = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(`${SK.key}-${k}`) || 'null');
    } catch (err) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(`${SK.key}-${k}`, JSON.stringify(v));
    } catch (err) {
      /* storage blocked */
    }
  },
};
const live = ph => ph === 'PLAY' || ph === 'SCORE';
const newer = (a, b) => {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  return (x[0] || 0) - (y[0] || 0) || (x[1] || 0) - (y[1] || 0);
};

// ---------------------------------------------------------------- public state of the table (everyone gets it)
let S = {
  phase: 'WAIT', // WAIT | PLAY | SCORE | END
  host: '',
  v: VER, // newest app version seen in the room
  gid: 0, // changes every game
  gn: 0, // games finished in this room
  order: [],
  look: {},
  seats: ['', ''], // seat 0 moves first (Black)
  gone: [0, 0], // 1 = that player dropped out of the room for a moment
  q: [], // queue
  settings: { sz: 9, tc: 10 },
  tc: 10, // clock of the running game
  lastW: '', // who had seat 0 in the last game: the colours swap
  champ: '', // last winner
  g: null, // rules.js state
  mv: [], // points played, -1 = pass
  dead: [], // counting: dead stones
  dv: 0, // counting: goes up with every change of `dead`
  ok: [0, 0], // counting: who accepted
  drop: [], // ids that lose their seat after this result
  score: {}, // id -> games won in this room
  res: null, // { w, why, ids, x, o, by } (x, o, by: the count)
};
// host only: the clocks
const O = { clk: [0, 0], from: 0, nextAt: 0, startAt: 0, okAt: 0, gone: [0, 0] };
// this machine's copy of the clocks
const D = { c: [0, 0], at: 0, next: 0, start: 0, ok: 0 };

const mini = () => document.body.classList.contains('mini');
const seatOf = id => (id ? S.seats.indexOf(id) : -1);
const mySeat = () => seatOf(ss.me.id);
const isBot = id => id === BOT;

// ---------------------------------------------------------------- who runs the table
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set();
const nextHost = (skip = '') => ss.allIds().filter(id => id !== skip).sort()[0] || '';

// clock values right now, the side to move already paying for the time it has used
function hostClocks() {
  const c = O.clk.slice();
  if (S.phase === 'PLAY' && S.g && S.tc) c[S.g.t] = Math.max(0, c[S.g.t] - (Date.now() - O.from));
  return c;
}
function clientClocks() {
  const c = D.c.slice();
  if (S.phase === 'PLAY' && S.g && S.tc) c[S.g.t] = Math.max(0, c[S.g.t] - (Date.now() - D.at));
  return c;
}
function rem() {
  const now = Date.now();
  const r = t => (t ? Math.max(1, t - now) : 0);
  return { c: hostClocks(), n: r(O.nextAt), s: r(O.startAt), k: r(O.okAt) };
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
const helloMsg = () => ({ t: 'HELLO', l: PROG.look, v: VER });

function becomeHost() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  const s = store.get('settings');
  if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  S.look[ss.me.id] = PROG.look;
  ownerSyncOrder();
  push();
}
function takeover() {
  const now = Date.now();
  O.clk = clientClocks();
  O.from = now;
  O.nextAt = S.phase === 'END' ? now + 6000 : 0;
  O.startAt = 0;
  O.okAt = S.phase === 'SCORE' ? now + OK_MS : 0;
  O.gone = [0, 0];
  pend = null;
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  ownerSyncOrder();
  push();
  K.toast(tr('toast.host'), 'info');
}
function onWho(from) {
  seen.add(from);
  if (amHost()) return push();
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
    if (hostId) return;
    const open = [...seen, ss.me.id].filter(id => ss.allIds().includes(id)).sort();
    if (open[0] === ss.me.id) becomeHost();
  }, 4500);
}

// ---------------------------------------------------------------- owner
function ownerSyncOrder() {
  const ids = [ss.me.id, ...ss.allIds().filter(id => id !== ss.me.id)].filter(Boolean);
  ids.forEach(id => !S.order.includes(id) && S.order.push(id));
  S.order = S.order.filter(id => ids.includes(id));
  S.q = S.q.filter(id => ids.includes(id));
  Object.keys(S.look).forEach(id => !ids.includes(id) && delete S.look[id]);
  S.seats.forEach((id, k) => {
    const away = !!id && !ids.includes(id);
    if (live(S.phase)) {
      if (away && !O.gone[k]) O.gone[k] = Date.now();
      if (!away) O.gone[k] = 0;
      S.gone[k] = away ? 1 : 0;
    } else if (away) {
      if (S.phase === 'END') S.drop.push(id);
      else S.seats[k] = '';
    }
  });
  if (S.phase === 'WAIT') fillSeats();
}
const validLook = l => l === '' || (typeof l === 'string' && window.F4TProgress && F4TProgress.valid(l) && !!F4TProgress.HATS[l]);

// empty seats take the first in the queue; two players at the table start the countdown
function fillSeats() {
  if (S.phase !== 'WAIT') return;
  for (let k = 0; k < 2; k++) if (!S.seats[k] && S.q.length) S.seats[k] = S.q.shift();
  const full = S.seats[0] && S.seats[1];
  if (full && !O.startAt) O.startAt = Date.now() + START_MS;
  if (!full) O.startAt = 0;
}
function startGame() {
  // colours swap every game; two new players draw lots
  const [a, b] = S.seats;
  if (S.lastW === a || (S.lastW !== b && rand() < 0.5)) S.seats = [b, a];
  S.lastW = S.seats[0];
  const tc = S.settings.tc;
  Object.assign(S, { phase: 'PLAY', gid: 1 + Math.floor(rand() * 1e9), g: R.newGame(S.settings.sz), mv: [], dead: [], dv: 0, ok: [0, 0], drop: [], res: null, tc, gone: [0, 0] });
  Object.assign(O, { clk: [tc * 60000, tc * 60000], from: Date.now(), nextAt: 0, startAt: 0, okAt: 0, gone: [0, 0] });
  push();
}
function ownerMove(seat, p) {
  const r = R.apply(S.g, p);
  if (!r) return push(); // the sender's board is out of step: show it the real one
  const now = Date.now();
  O.clk = hostClocks();
  if (S.tc) O.clk[seat] += INC_MS;
  O.from = now;
  S.g = r.g;
  S.mv.push(p);
  if (R.stop(r.g)) {
    Object.assign(S, { phase: 'SCORE', dead: R.deadStones(r.g), dv: S.dv + 1, ok: [0, 0] });
    O.okAt = now + OK_MS;
  }
  push();
}
function endCount() {
  const c = R.score(S.g, S.dead);
  endGame(c.w, 'score', { x: c.x, o: c.o, by: c.by });
}
function endGame(w, why, more) {
  O.clk = hostClocks();
  O.okAt = 0;
  S.res = { w, why, ids: S.seats.slice(), ...more };
  if (w === 0 || w === 1) {
    const id = S.seats[w];
    S.score[id] = (S.score[id] || 0) + 1;
    S.champ = id;
    // whoever ran out of time or left gives the seat back
    if (why === 'time' || why === 'left') S.drop.push(S.seats[1 - w]);
  }
  S.gn++;
  S.gone = [0, 0];
  S.phase = 'END';
  O.nextAt = Date.now() + END_MS;
  push();
}
function dropSeats() {
  S.drop.forEach(id => {
    const k = seatOf(id);
    if (k >= 0) S.seats[k] = '';
  });
  S.drop = [];
  S.seats = S.seats.map(id => (S.order.includes(id) ? id : ''));
}
// after the result: someone is waiting -> the loser (after a draw: the last winner) goes to the back of the queue
function rotate() {
  const res = S.res || { w: -1 };
  dropSeats();
  if (S.q.length && S.seats[0] && S.seats[1]) {
    const out = res.w === 0 || res.w === 1 ? 1 - res.w : Math.max(0, seatOf(S.champ));
    S.q.push(S.seats[out]);
    S.seats[out] = '';
  }
  toWait();
}
function toWait() {
  Object.assign(S, { phase: 'WAIT', res: null, g: null, mv: [], dead: [], ok: [0, 0], gone: [0, 0] });
  Object.assign(O, { nextAt: 0, startAt: 0, okAt: 0, gone: [0, 0] });
  fillSeats();
  push();
}
function ownerTick() {
  if (!amHost() || !ss.started) return;
  const now = Date.now();
  if (S.phase === 'WAIT') {
    // the room owner came back: hand the table back to them between games
    if (!ss.isOwner()) {
      const o = ss.participants.find(p => p.role === 'OWNER');
      if (o && seen.has(o.id)) {
        S = { ...S, host: o.id };
        push();
        hostId = o.id;
        return;
      }
    }
    if (S.seats[0] && S.seats[1]) {
      if (!O.startAt) {
        fillSeats();
        push();
      } else if (now >= O.startAt) startGame();
    }
    return;
  }
  if (live(S.phase)) {
    for (let k = 0; k < 2; k++) if (O.gone[k] && now - O.gone[k] > GONE_MS) return endGame(1 - k, 'left');
    if (S.phase === 'SCORE') return O.okAt && now >= O.okAt ? endCount() : undefined;
    if (S.tc && hostClocks()[S.g.t] <= 0) return endGame(1 - S.g.t, 'time');
    return;
  }
  if (O.nextAt && now >= O.nextAt) rotate();
}
function leaveSeat(from) {
  const k = seatOf(from);
  if (k < 0) return;
  if (live(S.phase)) return endGame(1 - k, 'left');
  if (S.phase === 'END') !S.drop.includes(from) && S.drop.push(from);
  else S.seats[k] = '';
  fillSeats();
  push();
}

function onOwner(from, d) {
  const host = from === ss.me.id;
  if (typeof d.v === 'string' && newer(d.v, S.v) > 0) S.v = d.v.slice(0, 8);
  switch (d.t) {
    case 'HELLO':
      ownerSyncOrder();
      if (validLook(d.l)) S.look[from] = d.l;
      return push();
    case 'LOOK':
      if (!validLook(d.l) || S.look[from] === d.l) return;
      S.look[from] = d.l;
      return push();
    case 'JOIN':
      if (S.q.includes(from) || !S.order.includes(from)) return;
      if (seatOf(from) >= 0) {
        if (S.phase !== 'END' || !S.drop.includes(from)) return;
        S.drop = S.drop.filter(id => id !== from); // changed their mind before the seat was cleared
        return push();
      }
      if (S.phase === 'WAIT' && S.seats.includes('')) S.seats[S.seats.indexOf('')] = from;
      else S.q.push(from);
      fillSeats();
      return push();
    case 'UNQ':
      if (!S.q.includes(from)) return;
      S.q = S.q.filter(id => id !== from);
      return push();
    case 'LEAVE':
      return leaveSeat(from);
    case 'MOVE': {
      const seat = seatOf(from);
      if (S.phase !== 'PLAY' || seat < 0 || d.g !== S.gid || seat !== S.g.t || d.n !== S.g.n) return;
      return ownerMove(seat, Number.isInteger(d.p) ? d.p : -2);
    }
    case 'RESIGN': {
      const seat = seatOf(from);
      if (!live(S.phase) || seat < 0 || d.g !== S.gid) return;
      return endGame(1 - seat, 'resign');
    }
    // counting
    case 'DEAD': {
      if (S.phase !== 'SCORE' || seatOf(from) < 0 || d.g !== S.gid) return;
      S.dead = R.toggleDead(S.g, S.dead, d.p | 0);
      S.dv++;
      S.ok = [0, 0];
      O.okAt = Date.now() + OK_MS;
      return push();
    }
    case 'OK': {
      const seat = seatOf(from);
      if (S.phase !== 'SCORE' || seat < 0 || d.g !== S.gid || d.dv !== S.dv) return; // accepted an older count
      S.ok[seat] = 1;
      if (S.ok[0] && S.ok[1]) return endCount();
      return push();
    }
    case 'MORE':
      if (S.phase !== 'SCORE' || seatOf(from) < 0 || d.g !== S.gid) return;
      Object.assign(S, { phase: 'PLAY', dead: [], ok: [0, 0] });
      O.okAt = 0;
      O.from = Date.now();
      return push();
    case 'SET':
      if (!host || !OPTS[d.k] || !OPTS[d.k].includes(d.v)) return;
      S.settings[d.k] = d.v;
      store.set('settings', S.settings);
      return push();
    case 'NEW':
      if (!host || S.phase === 'WAIT') return;
      dropSeats();
      return toWait();
    default:
  }
}

// ---------------------------------------------------------------- client side of the table
function onClient(from, d) {
  if (d.t !== 'STATE') return;
  if (!d.s || typeof d.s !== 'object' || from === ss.me.id) return;
  if (from !== hostId && from !== d.s.host) return;
  const was = hostId;
  hostId = d.s.host || from;
  applyState(d.s, d.tm || {});
  if (was !== hostId && !amHost()) toOwner(helloMsg());
}

let prev = null;
let pend = null; // my move, shown at once while the host confirms it: { gid, n, g, m, at }
function applyState(s, tm) {
  const old = prev;
  S = s;
  const now = Date.now();
  D.c = Array.isArray(tm.c) ? tm.c.slice() : [0, 0];
  D.at = now;
  D.next = tm.n ? now + tm.n : 0;
  D.start = tm.s ? now + tm.s : 0;
  D.ok = tm.k ? now + tm.k : 0;
  if (pend && (S.phase !== 'PLAY' || S.gid !== pend.gid || S.g.n >= pend.n)) pend = null;
  // my game starts (or I came back into it): bring me to the table
  if (S.phase === 'PLAY' && mySeat() >= 0 && (!old || !live(old.phase) || old.gid !== S.gid)) {
    if (view === 'solo') K.toast(tr('toast.table'), 'info');
    view = 'room';
    SFX.start();
  }
  if (old && S.phase === 'SCORE' && old.phase === 'PLAY' && view === 'room') SFX.ask();
  if (S.phase === 'END' && old && live(old.phase) && old.gid === S.gid) {
    countRoom();
    if (view === 'room') endSound(mySeat() < 0 ? -2 : S.res.w === mySeat() ? 1 : S.res.w < 0 ? 0 : -1);
  }
  prev = { phase: S.phase, gid: S.gid };
  render();
}

// ---------------------------------------------------------------- solo: me against the bot, on this machine only
let view = 'room'; // room | solo
let L = { phase: 'NONE', lv: 2, side: 0, sz: 9, g: null, mv: [], dead: [], res: null, undid: false, gid: 0 };
let pickSz = 9;
let pickLv = 2;
let pickSide = 0; // 0 first, 1 second, 2 random
let picking = false; // the level picker is open over a game that is still there
const bot = { w: null, dead: false, id: 0, at: 0, on: false, timer: 0, guard: 0 };

function saveSolo() {
  store.set('solo', { phase: L.phase, lv: L.lv, side: L.side, sz: L.sz, mv: L.mv, undid: L.undid, gid: L.gid, res: L.res });
}
// the moves are the truth: the position is rebuilt from them
function replay(sz, mv) {
  let g = R.newGame(sz);
  for (const p of mv) {
    const r = R.apply(g, p);
    if (!r) return null;
    g = r.g;
  }
  return g;
}
function loadSolo() {
  const p = store.get('pick');
  if (p && p.lv >= 1 && p.lv <= 5) pickLv = p.lv | 0;
  if (p && [0, 1, 2].includes(p.side)) pickSide = p.side;
  if (p && OPTS.sz.includes(p.sz)) pickSz = p.sz;
  const s = store.get('solo');
  if (!s || !['PLAY', 'SCORE', 'END'].includes(s.phase) || !Array.isArray(s.mv) || !(s.lv >= 1 && s.lv <= 5) || ![0, 1].includes(s.side) || !OPTS.sz.includes(s.sz)) return;
  const g = replay(s.sz, s.mv);
  if (!g || (s.phase === 'END' && !s.res) || (s.phase === 'SCORE' && !R.stop(g))) return;
  L = { phase: s.phase, lv: s.lv, side: s.side, sz: s.sz, g, mv: s.mv, dead: R.stop(g) ? R.deadStones(g) : [], res: s.res || null, undid: !!s.undid, gid: s.gid || 1 };
}
function soloStart(lv, side, sz = L.sz) {
  botStop();
  picking = false;
  store.set('pick', { lv, side, sz });
  L = { phase: 'PLAY', lv, side: side === 2 ? (rand() < 0.5 ? 0 : 1) : side, sz, g: R.newGame(sz), mv: [], dead: [], res: null, undid: false, gid: 1 + Math.floor(rand() * 1e9) };
  saveSolo();
  clearSel();
  SFX.start();
  render();
  botGo();
}
function soloMove(p) {
  const r = R.apply(L.g, p);
  if (!r) return false;
  L.g = r.g;
  L.mv.push(p);
  if (R.stop(r.g)) {
    botStop();
    L.phase = 'SCORE';
    L.dead = R.deadStones(r.g);
    if (view === 'solo') SFX.ask();
  }
  saveSolo();
  render();
  botGo();
  return true;
}
function soloCount() {
  const c = R.score(L.g, L.dead);
  soloEnd(c.w, 'score', { x: c.x, o: c.o, by: c.by });
}
function soloMore() {
  L.phase = 'PLAY';
  L.dead = [];
  saveSolo();
  render();
  botGo();
}
function soloEnd(w, why, more) {
  botStop();
  L.phase = 'END';
  L.res = { w, why, ...more };
  saveSolo();
  countSolo();
  endHide = '';
  if (view === 'solo') endSound(w === L.side ? 1 : w < 0 ? 0 : -1);
  render();
}
// take back my last move (and the bot's answer to it)
const canUndo = () => (live(L.phase) || (L.phase === 'END' && L.res.w !== L.side)) && L.mv.length > L.side;
function soloUndo() {
  if (!canUndo()) return;
  botStop();
  let n = L.mv.length - 1;
  while (n % 2 !== L.side) n--;
  const g = replay(L.sz, L.mv.slice(0, n));
  if (!g) return;
  Object.assign(L, { phase: 'PLAY', res: null, g, dead: [], mv: L.mv.slice(0, n), undid: true });
  saveSolo();
  clearSel();
  render();
}
function botStop() {
  bot.id++;
  bot.on = false;
  clearTimeout(bot.timer);
  clearTimeout(bot.guard);
}
function botWorker() {
  if (bot.w || bot.dead) return bot.w;
  try {
    // same version stamp as rules.js in index.html, so the Worker never runs an older copy
    const src = document.querySelector('script[src*="rules.js"]').src;
    bot.w = new Worker(src.replace('rules.js', 'bot.js'));
    bot.w.onmessage = e => botAnswer(e.data.id, e.data.m);
    bot.w.onerror = () => {
      bot.dead = true;
      bot.w = null;
      if (bot.on) botHere(bot.id);
    };
  } catch (err) {
    bot.dead = true;
    bot.w = null;
  }
  return bot.w;
}
// no Worker: think on the page, but not for long
function botHere(id) {
  setTimeout(() => {
    if (id !== bot.id || L.phase !== 'PLAY') return;
    botAnswer(id, R.best(L.g, L.lv, rand, L.lv > 3 ? { ms: 350 } : {}));
  }, 60);
}
function botGo() {
  if (L.phase !== 'PLAY' || L.g.t === L.side || bot.on) return;
  bot.on = true;
  bot.at = Date.now();
  const id = ++bot.id;
  const w = botWorker();
  if (!w) return botHere(id);
  w.postMessage({ id, g: L.g, lv: L.lv });
  bot.guard = setTimeout(() => {
    if (id !== bot.id || !bot.on) return;
    w.terminate();
    bot.w = null;
    bot.dead = true;
    botHere(id);
  }, 12000);
}
function botAnswer(id, m) {
  if (id !== bot.id || !bot.on) return;
  clearTimeout(bot.guard);
  bot.timer = setTimeout(() => {
    if (id !== bot.id || L.phase !== 'PLAY') return;
    bot.on = false;
    if (Number.isInteger(m) && !soloMove(m)) soloMove(-1);
  }, Math.max(0, BOT_MIN_MS - (Date.now() - bot.at)));
}

// ---------------------------------------------------------------- what the board shows
const empties = {};
const emptyG = z => empties[z] || (empties[z] = R.newGame(z));
function V() {
  if (view === 'solo') {
    const none = L.phase === 'NONE';
    return { solo: true, phase: L.phase, g: L.g || emptyG(pickSz), mv: L.mv, dead: L.dead, seats: none ? ['', ''] : L.side === 0 ? [ss.me.id, BOT] : [BOT, ss.me.id], me: none ? -1 : L.side, res: L.res, gid: `s${L.gid}`, tc: 0 };
  }
  const p = pend;
  return { solo: false, phase: S.phase, g: p ? p.g : S.g || emptyG(S.settings.sz), mv: p ? S.mv.concat(p.m) : S.mv, dead: S.dead || [], seats: S.seats, me: mySeat(), res: S.res, gid: `r${S.gid}`, tc: S.phase === 'WAIT' ? S.settings.tc : S.tc };
}
// the count is on screen: while counting, and after a game that ended with one
const counted = v => v.phase === 'SCORE' || (v.phase === 'END' && !!v.res && v.res.why === 'score');
let scoreMemo = { k: '', v: null };
function countOf(v) {
  const k = `${v.g.b}|${v.dead}`;
  if (scoreMemo.k !== k) scoreMemo = { k, v: R.score(v.g, v.dead) };
  return scoreMemo.v;
}
const pts = n => (I.lang === 'vi' ? String(n).replace('.', ',') : String(n));
const flipped = v => v.me === 1; // my card is always the lower one
const myTurn = v => v.phase === 'PLAY' && v.me >= 0 && v.g.t === v.me && !pend && !(v.solo && bot.on);

function setView(x) {
  if (view === x) return;
  view = x;
  clearSel();
  if (x === 'solo') botGo();
  render();
}

// ---------------------------------------------------------------- my move
// Mouse: the stone follows the pointer, a click puts it down. Finger: on a board with small cells the first tap only
// shows where the stone goes (drag to correct it); a second tap on it or the button puts it down.
const aim = { p: -1, wait: false, id: -1, was: -1 };
const FINGER = 32; // cells smaller than this many screen pixels ask for the second tap
function clearSel() {
  aim.p = -1;
  aim.wait = false;
  aim.id = -1;
}
function sendMove(p) {
  const v = V();
  clearSel();
  if (!myTurn(v)) return render();
  if (p >= 0) {
    const no = R.why(v.g, p);
    if (no) {
      if (no !== 'full') K.toast(tr(`toast.${no}`), 'bad');
      return render();
    }
  }
  if (v.solo) return soloMove(p);
  if (!amHost()) pend = { gid: S.gid, n: S.g.n + 1, g: R.apply(S.g, p).g, m: p, at: Date.now() };
  toOwner({ t: 'MOVE', g: S.gid, n: S.g.n, p });
  render();
}
function ptAt(e) {
  const r = $('#board').getBoundingClientRect();
  return SK.at(V().g.z, ((e.clientX - r.left) / r.width) * SK.W, ((e.clientY - r.top) / r.height) * SK.H);
}
const cellPx = z => (SK.geom(z).c * $('#board').getBoundingClientRect().width) / SK.W;
function aimAt(v, p) {
  const q = p >= 0 && v.g.b[p] === '.' ? p : -1;
  if (q === aim.p) return;
  aim.p = q;
  renderAim(v);
}
function onDown(e) {
  if (e.button) return;
  const v = V();
  const p = ptAt(e);
  if (v.phase === 'SCORE') {
    if (p < 0 || v.g.b[p] === '.' || v.me < 0) return;
    if (v.solo) return K.toast(tr('toast.solodead'), 'info');
    SFX.pick();
    return toOwner({ t: 'DEAD', g: S.gid, p });
  }
  if (!myTurn(v)) return;
  if (e.pointerType === 'mouse') return p >= 0 ? sendMove(p) : undefined;
  aim.was = aim.wait ? aim.p : -1;
  aim.id = e.pointerId;
  aim.wait = false;
  try {
    $('#board').setPointerCapture(e.pointerId);
  } catch (err) {
    /* the pointer is already gone */
  }
  aimAt(v, p);
}
function onMove(e) {
  const v = V();
  if (!myTurn(v)) return;
  if (e.pointerType === 'mouse' ? !aim.wait : e.pointerId === aim.id) aimAt(v, ptAt(e));
}
function onUp(e) {
  if (e.pointerType === 'mouse' || e.pointerId !== aim.id) return;
  aim.id = -1;
  const v = V();
  if (e.type !== 'pointerup' || !myTurn(v) || aim.p < 0) {
    clearSel();
    return render();
  }
  if (cellPx(v.g.z) >= FINGER || aim.was === aim.p) return sendMove(aim.p);
  aim.wait = true;
  SFX.pick();
  render();
}
function onLeave(e) {
  if (e.pointerType !== 'mouse' || aim.wait) return;
  aim.p = -1;
  renderAim(V());
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: `${SK.key}-me`,
  lookKey: `${SK.key}-look`,
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, h: 0, bot: 0, last: '', slast: '' },
  badges: SK.badges,
  looks: [{ id: 'cap' }, { id: 'flower', badge: 'g1' }, { id: 'party', badge: 'w1' }, { id: 'horns', badge: 'b3' }, { id: 'viking', badge: 'b4' }, { id: 'wizard', badge: 'b5' }, { id: 'top', badge: 'h3' }, { id: 'crown', badge: 'h10' }],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    if (hatsOpen) setHats(true);
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} ván · thắng ${r.w}` : `${r.g} games · ${r.w} wins`) : ''),
});
function countRoom() {
  const k = S.res ? S.res.ids.indexOf(ss.me.id) : -1;
  if (k < 0 || PROG.rec.last === String(S.gid) || S.mv.length < 2) return;
  const won = S.res.w === k ? 1 : 0;
  PROG.set({ last: String(S.gid), g: PROG.rec.g + 1, w: PROG.rec.w + won, h: PROG.rec.h + won });
}
function countSolo() {
  if (PROG.rec.slast === String(L.gid) || L.mv.length < 2) return;
  const won = L.res.w === L.side ? 1 : 0;
  // a level only counts as beaten without taking moves back
  PROG.set({ slast: String(L.gid), g: PROG.rec.g + 1, w: PROG.rec.w + won, bot: Math.max(PROG.rec.bot, won && !L.undid ? L.lv : 0) });
}
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !hostId || amHost() || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}

// ---------------------------------------------------------------- sound
const SFX = {
  pick: () => sound.tone([620], 0.03, 'triangle', 0.03),
  move: () => sound.tone([240, 170], 0.04, 'triangle', 0.09),
  eat: () => sound.tone([190, 330, 140], 0.045, 'square', 0.035),
  pass: () => sound.tone([440, 330], 0.09, 'triangle', 0.05),
  ask: () => sound.tone([523, 698], 0.12, 'triangle', 0.05),
  win: () => sound.win(),
  lose: () => sound.tone([392, 330, 262], 0.14, 'triangle', 0.045),
  other: () => sound.tone([392, 523, 659, 523], 0.1, 'triangle', 0.045),
  start: () => sound.start(),
  click: () => sound.click(),
};
// 1 won, 0 draw, -1 lost, -2 watching
function endSound(r) {
  if (mini()) return;
  setTimeout(() => {
    if (r === 1) {
      SFX.win();
      K.confetti(60);
    } else if (r === -1) SFX.lose();
    else SFX.other();
  }, 350);
}
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.1 } }) : null;

// ---------------------------------------------------------------- layout: one design box scaled to the frame
let mode = 'land';
function fit() {
  const w = window.innerWidth || 1000;
  const h = window.innerHeight || 660;
  const st = $('#stage');
  const m = mini() ? 'mini' : w / h < 0.95 ? 'port' : 'land';
  let W = 1000;
  let H = 660;
  if (m === 'mini') W = 584;
  let sc;
  if (m === 'port') {
    W = 480;
    H = 860;
    sc = Math.min(w / W, h / H);
    H = Math.min(1100, h / sc); // a tall phone gives the panel more room
  } else sc = Math.min(w / W, h / H);
  st.style.width = `${W}px`;
  st.style.height = `${H}px`;
  st.style.transform = `translate(-50%, -50%) scale(${sc})`;
  if (m !== mode) {
    mode = m;
    document.body.classList.toggle('port', m === 'port');
    keysR = {};
    render();
  }
}

// ---------------------------------------------------------------- names + avatars
const AVB = ['.oooooo.', 'oggggggo', 'ogeggego', 'oggggggo', 'oogmmgoo', '.oggggo.', 'oyoooooy', '.oyyyyo.'];
const BOT_COL = ['#a7f070', '#73eff7', '#ffcd75', '#ef7d57', '#b13e53'];
function botAvatar(px, lv) {
  const C = { o: '#1a1c2c', g: '#94b0c2', e: BOT_COL[lv - 1], m: '#566c86', y: BOT_COL[lv - 1] };
  let r = '';
  AVB.forEach((row, y) => [...row].forEach((ch, x) => C[ch] && (r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${C[ch]}"/>`)));
  const s = el('span', 'hatted bot');
  s.innerHTML = `<svg class="av" width="${px}" height="${px}" viewBox="-1 -1 10 10" shape-rendering="crispEdges" style="background:#3b5dc9">${r}</svg>`;
  return s;
}
function nameNode(id, size = 15) {
  if (isBot(id)) return el('span', 'botn', tr('bot.name', { lv: tr(`lv.${L.lv}`) }));
  if (id === ss.me.id) return el('span', 'you', tr('you'));
  return K.nameFrame(f4t, id, { fontSize: `${size}px`, fontWeight: '800', textAlign: 'left', color: '#f4f4f4', lineHeight: `${Math.round(size * 1.35)}px`, fontFamily: 'Baloo 2, system-ui, Segoe UI, sans-serif' });
}
function hatted(id, px) {
  if (isBot(id)) return botAvatar(px, L.lv);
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
  const look = id === ss.me.id ? PROG.look : (S.look || {})[id] || '';
  if (img.dataset.l === look) return;
  img.dataset.l = look;
  img.hidden = !look;
  if (look) img.src = F4TProgress.hatUrl(look, 4);
}
function setText(node, text) {
  if (node && node.textContent !== text) node.textContent = text;
}
function btn(cls, text, fn, dis) {
  const b = el('button', cls);
  b.type = 'button';
  b.append(K.digits(text));
  b.disabled = !!dis;
  b.onclick = () => {
    SFX.click();
    fn();
  };
  return b;
}

// ---------------------------------------------------------------- board
const B = { z: 0, gid: '', n: 0, at: new Map() };
function putAt(e, z, p) {
  const q = SK.geom(z), c = SK.xy(z, p);
  e.style.left = `${c.x - q.c / 2}px`;
  e.style.top = `${c.y - q.c / 2}px`;
  e.style.width = e.style.height = `${q.c}px`;
  return e;
}
// one element per stone: only what changed is touched
function renderStones(v) {
  const { z, b } = v.g;
  const box = $('#pieces');
  if (B.z !== z || B.gid !== v.gid) {
    box.replaceChildren();
    B.at.clear();
  }
  const quiet = B.gid !== v.gid || Math.abs(v.g.n - B.n) > 2 || mini();
  B.at.forEach((s, p) => {
    if (b[p] === s.ch) return;
    B.at.delete(p);
    if (quiet) return s.el.remove();
    s.el.classList.add('gone');
    setTimeout(() => s.el.remove(), 260);
  });
  for (let p = 0; p < b.length; p++) {
    if (b[p] === '.' || B.at.has(p)) continue;
    const e = putAt(el('i', `st ${b[p] === 'X' ? 'sb' : 'sw'}${quiet ? '' : ' pop'}`), z, p);
    box.append(e);
    B.at.set(p, { ch: b[p], el: e });
  }
  const dead = new Set(counted(v) ? v.dead : []);
  B.at.forEach((s, p) => s.el.classList.toggle('dead', dead.has(p)));
  Object.assign(B, { gid: v.gid, z, n: v.g.n });
}
let heard = { gid: '', n: 0, cp: 0 };
function moveSounds(v) {
  const cp = v.g.cp[0] + v.g.cp[1];
  if (heard.gid === v.gid && v.g.n > heard.n && !mini()) {
    if (v.g.ps) {
      SFX.pass();
      // a pass is easy to miss
      if (v.phase === 'PLAY' && v.g.t === v.me) K.toast(tr('toast.pass', { side: tr(`side.${1 - v.g.t}`) }), 'info');
    } else if (cp > heard.cp) SFX.eat();
    else SFX.move();
  }
  heard = { gid: v.gid, n: v.g.n, cp };
}
function renderBoard(v) {
  const z = v.g.z;
  if (keysR.board !== z) {
    keysR.board = z;
    $('#ground').innerHTML = SK.board(z);
  }
  renderStones(v);
  // marks: last stone, territory while counting
  const own = counted(v) ? countOf(v).own : '';
  const key = `${v.gid}|${v.g.lm}|${v.g.n}|${own}|${own ? v.dead : ''}`;
  if (keysR.marks !== key) {
    keysR.marks = key;
    const out = [];
    if (own) {
      for (let p = 0; p < own.length; p++)
        if (own[p] !== '.' && v.g.b[p] === '.') out.push(putAt(el('i', `terr ${own[p] === 'X' ? 'tb' : 'tw'}`), z, p));
    } else if (v.g.lm >= 0) out.push(putAt(el('i', `last ${v.g.b[v.g.lm] === 'X' ? 'onb' : 'onw'}`), z, v.g.lm));
    $('#dots').replaceChildren(...out);
  }
  renderAim(v);
  $('#board').classList.toggle('mine', myTurn(v) || (v.phase === 'SCORE' && !v.solo && v.me >= 0));
}
// the stone that is about to be put down
function renderAim(v) {
  const on = myTurn(v) && aim.p >= 0;
  const key = on ? `${v.g.z}|${aim.p}|${v.g.t}|${aim.wait || aim.id >= 0}` : '';
  if (keysR.aim === key) return;
  keysR.aim = key;
  const box = $('#marks');
  if (!on) return box.replaceChildren();
  const out = [putAt(el('i', `st ghost ${v.g.t ? 'sw' : 'sb'}`), v.g.z, aim.p)];
  if (aim.wait || aim.id >= 0) {
    const c = SK.xy(v.g.z, aim.p);
    const h = el('i', 'hx'), w = el('i', 'hy');
    h.style.top = `${c.y - 1}px`;
    w.style.left = `${c.x - 1}px`;
    out.unshift(h, w);
  }
  box.replaceChildren(...out);
}

// the small windows that sit on the board: sit down, level picker, promotion
function renderOver(v) {
  const box = $('#over');
  const wantPick = v.solo && (v.phase === 'NONE' || picking);
  const canSit = !v.solo && S.phase === 'WAIT' && mySeat() < 0 && !S.q.includes(ss.me.id) && S.seats.includes('') && !!hostId;
  const waiting = !v.solo && S.phase === 'WAIT' && mySeat() >= 0 && S.seats.includes('');
  const kind = mini() ? '' : wantPick ? 'pick' : canSit ? 'sit' : waiting ? 'wait' : '';
  const key = `${kind}|${I.lang}|${pickLv}|${pickSide}|${pickSz}|${v.phase}|${v.me}|${PROG.rec.bot}`;
  box.hidden = !kind;
  if (keysR.over === key) return;
  keysR.over = key;
  if (!kind) return box.replaceChildren();
  const card = el('div', `ocard ${kind}`);
  if (kind === 'pick') {
    card.append(el('h3', null, tr('pick.title')));
    const lv = el('div', 'lvs');
    for (let i = 1; i <= 5; i++) {
      const b = btn(`lv${pickLv === i ? ' on' : ''}`, '', () => {
        pickLv = i;
        render();
      });
      const nm = el('span');
      nm.append(el('b', null, tr(`lv.${i}`)), el('small', null, tr(`lvd.${i}`)));
      b.replaceChildren(botAvatar(26, i), nm, el('em', null, PROG.rec.bot >= i ? '✓' : ''));
      lv.append(b);
    }
    const again = fn => x => {
      fn(x);
      render();
    };
    const sz = setRow(tr('opt.sz'), seg(OPTS.sz, x => `${x}×${x}`, x => x === pickSz, again(x => (pickSz = x))));
    const sd = setRow(tr('pick.side'), seg([0, 1, 2], x => (x === 2 ? tr('pick.rand') : tr(`side.${x}`)), x => x === pickSide, again(x => (pickSide = x))));
    const go = el('div', 'orow');
    if (v.phase !== 'NONE')
      go.append(
        btn('obt', tr('pick.back'), () => {
          picking = false;
          render();
        })
      );
    go.append(btn('obt go', tr('pick.start'), () => soloStart(pickLv, pickSide, pickSz)));
    card.append(lv, sz, sd, go);
  } else {
    const row = el('div', 'orow');
    if (kind === 'sit') {
      card.append(el('h3', null, tr('sit.title')), el('small', null, tr('sit.sub')));
      row.append(btn('obt go', tr('sit.btn'), () => toOwner({ t: 'JOIN' })));
    } else card.append(el('h3', null, tr('wait.title')), el('small', null, tr('wait.sub')));
    row.append(btn('obt gold', tr('sit.bot'), () => setView('solo')));
    card.append(row);
  }
  box.replaceChildren(card);
}

// ---------------------------------------------------------------- render
let keysR = {};
let helpOpen = false;
let hatsOpen = false;
let endHide = ''; // the result card of this game was closed to look at the board

function render() {
  document.documentElement.lang = I.lang;
  setText($('#lang-btn'), I.lang === 'vi' ? 'VI' : 'EN');
  const v = V();
  if (!myTurn(v) || (aim.p >= 0 && v.g.b[aim.p] !== '.')) clearSel();
  moveSounds(v);
  renderBoard(v);
  renderOver(v);
  renderCards(v);
  renderTabs();
  renderMoves(v);
  renderActs(v);
  renderPanel(v);
  renderEnd(v);
  updateClocks();
  syncLook();
  $('#upd').hidden = newer(S.v, VER) <= 0;
  setText($('#upd'), tr('upd'));
}

const cards = { top: {}, bot: {} };
function renderCards(v) {
  const f = flipped(v);
  [
    ['top', f ? 0 : 1],
    ['bot', f ? 1 : 0],
  ].forEach(([pos, seat]) => {
    const box = $(`#card-${pos}`);
    const id = v.seats[seat] || '';
    const c = cards[pos];
    const key = `${id}|${I.lang}|${seat}|${isBot(id) ? L.lv : ''}`;
    if (c.key !== key) {
      c.key = key;
      c.av = id ? hatted(id, 32) : el('span', 'av-empty', '?');
      const nm = el('div', 'nm');
      const nw = el('div', 'nmw');
      nw.append(id ? nameNode(id, 17) : el('span', 'emptyn', tr('card.empty')));
      nm.append(nw);
      const dot = el('span', `dot d${seat}`);
      dot.title = tr(`side.${seat}`);
      c.sub = el('small', 'sub');
      c.eat = el('div', 'eat');
      c.clk = el('b', 'clk');
      c.eatKey = '';
      box.replaceChildren(dot, c.av, nm, c.sub, c.eat, c.clk);
    }
    if (id) setHat(c.av, id);
    const wins = !v.solo && id ? S.score[id] || 0 : 0;
    setText(c.sub, !v.solo && S.gone[seat] ? tr('card.gone') : wins ? `★${wins}` : tr(`side.${seat}`));
    c.sub.classList.toggle('warn', !v.solo && !!S.gone[seat]);
    // stones this side has captured, and the points White gets for moving second
    const ek = `${v.g.cp[seat]}|${I.lang}`;
    if (c.eatKey !== ek) {
      c.eatKey = ek;
      c.eat.replaceChildren();
      if (seat === 1) c.eat.append(el('small', 'komi', `+${pts(R.KOMI)}`));
      c.eat.append(el('i', `st mini ${seat ? 'sb' : 'sw'}`), el('em', null, String(v.g.cp[seat])));
      c.eat.title = tr('card.cap');
    }
    box.classList.toggle('turn', v.phase === 'PLAY' && v.g.t === seat);
    box.classList.toggle('vacant', !id);
  });
}

const mmss = ms => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
function updateClocks() {
  const v = V();
  const f = flipped(v);
  const cl = v.solo ? null : S.phase === 'WAIT' ? [v.tc * 60000, v.tc * 60000] : clientClocks();
  [
    ['top', f ? 0 : 1],
    ['bot', f ? 1 : 0],
  ].forEach(([pos, seat]) => {
    const c = cards[pos];
    if (!c.clk) return;
    const on = !v.solo && !!v.tc;
    c.clk.hidden = !on;
    if (!on) return;
    setText(c.clk, mmss(cl[seat]));
    c.clk.classList.toggle('low', S.phase === 'PLAY' && cl[seat] < 30000);
  });
  renderStatus(v);
  const nx = $('#end .next');
  if (nx && !v.solo && S.phase === 'END') setText(nx.firstChild, D.next > Date.now() ? tr('end.next', { s: Math.ceil((D.next - Date.now()) / 1000) }) : '');
  const ks = $('#moves .left');
  if (ks) setText(ks, !v.solo && D.ok > Date.now() ? tr('cnt.left', { s: Math.ceil((D.ok - Date.now()) / 1000) }) : '');
}
function renderStatus(v) {
  let text = '';
  let hot = false;
  if (v.solo) {
    if (v.phase === 'NONE') text = tr('st.solo');
    else if (v.phase === 'END') text = endWhy(v);
    else if (v.phase === 'SCORE') {
      hot = true;
      text = tr('st.count');
    } else if (v.g.t === v.me) {
      hot = true;
      text = aim.wait ? tr('st.aim') : tr('st.me');
    } else text = tr('st.bot');
  } else if (S.phase === 'WAIT') {
    if (D.start > Date.now()) text = tr('st.start', { s: Math.ceil((D.start - Date.now()) / 1000) });
    else text = !hostId ? tr('st.conn') : v.me >= 0 ? tr('st.waitMe') : tr('st.wait');
  } else if (S.phase === 'END') text = endWhy(v);
  else if (S.phase === 'SCORE') {
    hot = v.me >= 0 && !S.ok[v.me];
    text = v.me < 0 ? tr('st.countW') : S.ok[v.me] ? tr('st.countOk') : S.ok[1 - v.me] ? tr('st.countYou') : tr('st.count');
  } else if (v.me === v.g.t) {
    hot = true;
    text = aim.wait ? tr('st.aim') : tr('st.me');
  } else if (v.me >= 0) text = tr('st.opp');
  else text = tr('st.watch', { side: tr(`side.${v.g.t}`) });
  const k = `${text}|${hot}`;
  if (keysR.status === k) return;
  keysR.status = k;
  const box = $('#status');
  box.classList.toggle('hot', hot);
  box.replaceChildren(K.digits(text));
}

function renderTabs() {
  const a = $('#tab-room');
  const b = $('#tab-solo');
  setText(a.firstChild, tr('tab.room'));
  setText(b.firstChild, tr('tab.solo'));
  a.classList.toggle('on', view === 'room');
  b.classList.toggle('on', view === 'solo');
  // a dot when something is going on in the other place
  a.lastChild.hidden = view === 'room' || !(live(S.phase) || S.seats.some(Boolean));
  b.lastChild.hidden = view === 'solo' || !live(L.phase);
}

function renderMoves(v) {
  const box = $('#moves');
  const cnt = v.phase === 'SCORE';
  const key = `${v.gid}|${I.lang}|${v.mv.length}|${v.mv[v.mv.length - 1]}|${cnt ? `${v.dead}|${v.solo ? '' : S.ok}` : ''}`;
  if (keysR.moves === key) return;
  keysR.moves = key;
  if (cnt) return renderCount(v, box);
  if (!v.mv.length) return box.replaceChildren(el('div', 'none', tr('mv.none')));
  const rows = [];
  for (let i = 0; i < v.mv.length; i += 2) {
    const r = el('div', 'mv');
    r.append(el('i', null, `${i / 2 + 1}.`));
    for (let k = i; k < i + 2; k++) r.append(el('span', k === v.mv.length - 1 ? 'on' : '', k >= v.mv.length ? '' : v.mv[k] < 0 ? tr('mv.pass') : R.name(v.g.z, v.mv[k])));
    rows.push(r);
  }
  box.replaceChildren(...rows);
  box.scrollTop = box.scrollHeight;
}

// the count, while both sides look at the dead stones
function renderCount(v, box) {
  const c = countOf(v);
  const row = (seat, n, extra) => {
    const e = el('div', `cn${c.w === seat ? ' on' : ''}`);
    e.append(el('i', `st mini ${seat ? 'sw' : 'sb'}`), el('b', null, tr(`side.${seat}`)), el('small', null, extra), el('em', null, pts(n)), el('span', null, !v.solo && S.ok[seat] ? '✓' : ''));
    return e;
  };
  box.replaceChildren(
    row(0, c.x, ''),
    row(1, c.o, tr('cnt.komi', { n: pts(R.KOMI) })),
    el('div', 'none', v.solo ? tr('cnt.solo') : v.me >= 0 ? tr('cnt.tap') : tr('cnt.watch')),
    el('div', 'none left')
  );
  box.scrollTop = 0;
}

function renderActs(v) {
  const box = $('#acts');
  const me = myTurn(v);
  const inQ = S.q.includes(ss.me.id);
  const out0 = S.phase === 'END' && S.drop.includes(ss.me.id);
  const key = `${I.lang}|${view}|${v.phase}|${v.me}|${me}|${aim.wait ? aim.p : ''}|${v.solo ? canUndo() : `${S.gid}|${S.ok}|${S.dv}|${out0}|${inQ}|${!!hostId}|${S.seats.includes('')}`}`;
  if (keysR.acts === key) return;
  keysR.acts = key;
  const out = [];
  if (me && aim.wait) {
    const p = aim.p;
    out.push(btn('abt go', tr('act.put', { p: R.name(v.g.z, p) }), () => sendMove(p)));
    out.push(
      btn('abt slimx', '✕', () => {
        clearSel();
        render();
      })
    );
  } else if (v.solo) {
    if (v.phase === 'SCORE') {
      out.push(btn('abt go', tr('act.finish'), () => L.phase === 'SCORE' && soloCount()));
      out.push(btn('abt', tr('act.more'), () => L.phase === 'SCORE' && soloMore()));
    } else if (v.phase !== 'NONE') out.push(btn('abt', tr('act.pass'), () => sendMove(-1), !me));
    if (v.phase !== 'NONE') out.push(btn('abt', tr('act.undo'), soloUndo, !canUndo()));
    if (v.phase === 'PLAY') out.push(btn('abt', tr('act.resign'), () => K.confirm({ title: tr('ask.resign'), text: tr('ask.resignBot'), yes: tr('act.resign'), no: tr('ask.no'), onYes: () => live(L.phase) && soloEnd(1 - L.side, 'resign') })));
    if (v.phase !== 'NONE' && v.phase !== 'SCORE')
      out.push(
        btn('abt gold', tr('act.new'), () => {
          picking = true;
          pickLv = L.lv;
          pickSz = L.sz;
          clearSel();
          render();
        })
      );
  } else if (S.phase === 'SCORE' && v.me >= 0) {
    const g = S.gid, dv = S.dv;
    out.push(btn('abt go', S.ok[v.me] ? tr('act.okd') : tr('act.ok'), () => toOwner({ t: 'OK', g, dv }), !!S.ok[v.me]));
    out.push(btn('abt', tr('act.more'), () => toOwner({ t: 'MORE', g })));
  } else if (S.phase === 'PLAY' && v.me >= 0) {
    const gid = S.gid;
    out.push(btn('abt', tr('act.pass'), () => K.confirm({ title: tr('ask.pass'), text: tr('ask.passText'), yes: tr('act.pass'), no: tr('ask.no'), onYes: () => S.gid === gid && view === 'room' && sendMove(-1) }), !me));
    out.push(btn('abt', tr('act.resign'), () => K.confirm({ title: tr('ask.resign'), text: tr('ask.resignText'), yes: tr('act.resign'), no: tr('ask.no'), onYes: () => toOwner({ t: 'RESIGN', g: gid }) })));
  } else if (hostId && ss.me.id) {
    if (v.me >= 0 && !out0) out.push(btn('abt', tr('act.leave'), () => toOwner({ t: 'LEAVE' })));
    else if (inQ) out.push(btn('abt', tr('act.unq'), () => toOwner({ t: 'UNQ' })));
    else out.push(btn('abt go', out0 || (S.phase === 'WAIT' && S.seats.includes('')) ? tr('sit.btn') : tr('act.queue'), () => toOwner({ t: 'JOIN' })));
  }
  box.replaceChildren(...out);
}

// ---------------------------------------------------------------- lower panel: queue + watchers + settings
function seg(values, label, on, click, disabled) {
  const box = el('div', 'seg');
  values.forEach(x => box.append(btn(`sg${on(x) ? ' on' : ''}`, label(x), () => click(x), disabled)));
  return box;
}
function setRow(label, ctl) {
  const r = el('div', 'set');
  r.append(el('span', null, label), ctl);
  return r;
}
function renderPanel(v) {
  $('#p-room').hidden = v.solo;
  $('#p-solo').hidden = !v.solo;
  const opts = $(v.solo ? '#opts-solo' : '#opts');
  const host = amHost();
  const key = `${I.lang}|${v.solo}|${host}|${JSON.stringify(S.settings)}|${S.phase}|${S.tc}|${L.lv}|${L.phase}|${PROG.rec.bot}|${L.undid}`;
  if (keysR.opts !== key) {
    keysR.opts = key;
    const rows = [];
    if (v.solo) {
      rows.push(el('div', 'hint', live(L.phase) && L.undid ? tr('solo.undid') : tr('solo.note')));
    } else {
      rows.push(setRow(tr('opt.sz'), seg(OPTS.sz, x => `${x}×${x}`, x => x === S.settings.sz, x => toOwner({ t: 'SET', k: 'sz', v: x }), !host)));
      rows.push(setRow(tr('opt.tc'), seg(OPTS.tc, x => (x ? tr('opt.min', { n: x }) : '∞'), x => x === S.settings.tc, x => toOwner({ t: 'SET', k: 'tc', v: x }), !host)));
      rows.push(el('div', 'hint', live(S.phase) && (S.tc !== S.settings.tc || S.g.z !== S.settings.sz) ? tr('opt.next') : host ? tr('opt.inc') : tr('opt.hostOnly')));
      if (host && S.phase !== 'WAIT')
        rows.push(btn('abt slim', tr('opt.stop'), () => (live(S.phase) ? K.confirm({ title: tr('ask.stop'), text: tr('ask.stopText'), yes: tr('opt.stop'), no: tr('ask.no'), onYes: () => toOwner({ t: 'NEW' }) }) : toOwner({ t: 'NEW' }))));
    }
    opts.replaceChildren(...rows);
    // the other box keeps its old rows until it is shown again
    keysR.optsBox = opts.id;
  }
  if (v.solo) {
    const lk = `${I.lang}|${PROG.rec.bot}|${L.lv}|${L.phase}`;
    if (keysR.ladder !== lk) {
      keysR.ladder = lk;
      setText($('#lad-t'), tr('solo.ladder'));
      $('#ladder').replaceChildren(
        ...[1, 2, 3, 4, 5].map(i => {
          const r = el('div', `lad${L.phase !== 'NONE' && L.lv === i ? ' on' : ''}${PROG.rec.bot >= i ? ' won' : ''}`);
          r.append(botAvatar(24, i), el('b', null, tr(`lv.${i}`)), el('em', null, PROG.rec.bot >= i ? '✓' : ''));
          return r;
        })
      );
    }
    return;
  }
  setText($('#q-t'), tr('tb.queue', { n: S.q.length }));
  const qb = $('#queue');
  if (keysR.qLang !== I.lang) {
    keysR.qLang = I.lang;
    qb.replaceChildren();
    qb.__keyed = null;
  }
  K.keyed(
    qb,
    S.q,
    id => {
      const row = el('div', 'seat');
      const nm = el('div', 'nm');
      const nw = el('div', 'nmw');
      nw.append(nameNode(id, 15));
      nm.append(nw);
      row.append(el('span', 'qn'), hatted(id, 26), nm, el('span', 'st'));
      return row;
    },
    (row, id, i) => {
      setText(row.firstChild, String(i + 1));
      setHat(row.children[1], id);
      row.classList.toggle('me', id === ss.me.id);
      setText(row.lastChild, S.score[id] ? `★${S.score[id]}` : '');
    }
  );
  const qe = K.tail(qb, 'empty');
  setText(qe, S.q.length ? '' : tr('tb.noQueue'));
  qe.hidden = !!S.q.length;
  const watchers = S.order.filter(id => seatOf(id) < 0 && !S.q.includes(id));
  setText($('#w-t'), tr('tb.watch', { n: watchers.length }));
  const wb = $('#watch');
  K.keyed(wb, watchers.slice(0, 24), id => hatted(id, 26), (node, id) => setHat(node, id));
  const we = K.tail(wb, 'empty');
  setText(we, watchers.length ? '' : tr('tb.noWatch'));
  we.hidden = !!watchers.length;
}

// ---------------------------------------------------------------- end of a game
function endWhy(v) {
  const r = v.res;
  if (!r) return '';
  return tr(`why.${r.why}`, { n: pts(r.by || 0), x: pts(r.x || 0), o: pts(r.o || 0), side: tr(`side.${r.w === 0 ? 1 : 0}`), win: tr(`side.${r.w === 0 ? 0 : 1}`) });
}
function renderEnd(v) {
  const box = $('#end');
  const show = v.phase === 'END' && !!v.res && !mini() && endHide !== v.gid && !(v.solo && picking);
  box.hidden = !show;
  if (!show) {
    if (keysR.end) {
      box.replaceChildren();
      if (v.phase !== 'END') PROG.clearFresh();
    }
    keysR.end = '';
    return;
  }
  const w = v.res.w;
  const key = `${v.gid}|${I.lang}|${v.me}|${v.solo ? '' : S.q[0] || ''}|${v.solo ? canUndo() : ''}|${PROG.fresh.length}`;
  if (keysR.end === key) return;
  keysR.end = key;
  const title = v.me < 0 ? tr('end.side', { side: tr(`side.${w}`) }) : w === v.me ? tr('end.win') : tr('end.lose');
  const x = btn('ex', '✕', () => {
    endHide = v.gid;
    PROG.clearFresh();
    render();
  });
  x.setAttribute('aria-label', tr('end.look'));
  const out = [x, el('h1', w >= 0 && v.me >= 0 && w !== v.me ? 'lose' : '', title), el('div', 'why', endWhy(v))];
  const got = PROG.endBlock();
  if (got) out.push(got);
  if (v.res.why === 'score') out.push(el('div', 'pts', tr('end.pts', { x: pts(v.res.x), o: pts(v.res.o) })));
  if (v.solo) {
    const row = el('div', 'orow');
    if (canUndo()) row.append(btn('obt', tr('act.undo'), soloUndo));
    row.append(btn('obt go', tr('end.again'), () => soloStart(L.lv, 1 - L.side)));
    if (w === v.me && L.lv < 5) row.append(btn('obt gold', tr('end.harder'), () => soloStart(L.lv + 1, 1 - L.side)));
    else
      row.append(
        btn('obt', tr('end.level'), () => {
          picking = true;
          pickLv = L.lv;
          pickSz = L.sz;
          render();
        })
      );
    out.push(row);
  } else {
    const next = el('div', 'next');
    next.append(el('span'));
    if (S.q.length) {
      const nw = el('span', 'nmw');
      nw.append(nameNode(S.q[0], 15));
      next.append(el('span', null, `· ${tr('end.nextWho')}`), nw);
    }
    out.push(next);
  }
  if (PROG.rec.g >= 3 || S.gn >= 3) {
    const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
    if (rate) out.push(rate);
  }
  box.replaceChildren(...out);
}

// ---------------------------------------------------------------- help + hats
function setHelp(on) {
  helpOpen = on;
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const btns = el('div', 'panel-btns');
  btns.append(btn('sbtn go', tr('help.ok'), () => setHelp(false)));
  const legend = el('div', 'legend');
  legend.innerHTML = SK.legend(tr);
  modal.querySelector('.panel').replaceChildren(el('h2', null, tr('help.title')), legend, el('div', 'body', tr('help.body')), K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
}
function setHats(on) {
  hatsOpen = on;
  const modal = $('#hats');
  modal.hidden = !on;
  if (!on) return;
  const btns = el('div', 'panel-btns');
  btns.append(btn('sbtn go', tr('help.ok'), () => setHats(false)));
  modal.querySelector('.panel').replaceChildren(el('h2', null, tr('hats.title')), PROG.panel(), btns);
}
function setLang(l) {
  I.set(l);
  keysR = {};
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (helpOpen) setHelp(true);
  if (hatsOpen) setHats(true);
  render();
}

// ---------------------------------------------------------------- wiring
$('#logo').innerHTML = SK.logo();
const board = $('#board');
board.style.width = `${SK.W}px`;
board.style.height = `${SK.H}px`;
document.documentElement.style.setProperty('--bw', `${SK.W}px`);
document.documentElement.style.setProperty('--bh', `${SK.H}px`);
document.documentElement.style.setProperty('--bs', String(SK.portScale));
board.addEventListener('pointerdown', onDown);
board.addEventListener('pointermove', onMove);
board.addEventListener('pointerup', onUp);
board.addEventListener('pointercancel', onUp);
board.addEventListener('pointerleave', onLeave);
board.addEventListener('contextmenu', e => e.preventDefault());
loadSolo();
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
[
  ['#help-btn', () => setHelp(!helpOpen)],
  ['#hat-btn', () => setHats(!hatsOpen)],
  ['#lang-btn', () => setLang(I.lang === 'vi' ? 'en' : 'vi')],
  ['#tab-room', () => setView('room')],
  ['#tab-solo', () => setView('solo')],
].forEach(([s, fn]) =>
  $(s).addEventListener('click', () => {
    SFX.click();
    fn();
  })
);
$('#help').addEventListener('click', e => e.target === e.currentTarget && setHelp(false));
$('#hats').addEventListener('click', e => e.target === e.currentTarget && setHats(false));
window.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  setHelp(false);
  setHats(false);
  if (aim.p >= 0) {
    clearSel();
    render();
  }
});

function tick() {
  ownerTick();
  updateClocks();
  // the host never confirmed my move (it left, or the message was lost): show the real board again
  if (pend && Date.now() - pend.at > 4000) {
    pend = null;
    toOwner(helloMsg());
    render();
  }
}
setInterval(tick, 200);
try {
  const w = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},250)'], { type: 'text/javascript' })));
  w.onmessage = () => document.hidden && ownerTick();
} catch (err) {
  /* no workers: the timer above still runs */
}

window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = (Array.isArray(e.detail.data) ? e.detail.data : []).map(p => ({ ...p, id: String(p.id) }));
  if (!ss.started) return render();
  if (amHost()) {
    ownerSyncOrder();
    push();
  } else if (hostId && !ss.allIds().includes(hostId)) {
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
  if (m) {
    setHelp(false);
    setHats(false);
    K.closeConfirm();
    clearSel();
  }
  fit();
  render();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  const id = String(from);
  if (data.t === 'WHO') return onWho(id);
  if (amHost()) onOwner(id, data);
  onClient(id, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  hello();
  render();
  botGo(); // a saved game may be waiting for the bot
});
render();
if (window.F4TReact) F4TReact.mount({ f4t, lang: () => I.lang, pos: { right: '8px', bottom: '8px' } });
f4t.sendReady();

if (dev)
  window.__bg = {
    get S() { return S; },
    get L() { return L; },
    get O() { return O; },
    get view() { return view; },
    get pend() { return pend; },
    get aim() { return aim; },
    bot, V, amHost, mySeat, setView, soloStart, sendMove, PROG, R, SK, replay,
  };

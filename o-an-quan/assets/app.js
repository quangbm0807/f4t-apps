// Ô Ăn Quan — a Free4Talk External App: the Vietnamese pebble game for two, with a queue and watchers.
// The host's browser (the room OWNER at first) keeps the rules: it checks every move with rules.js,
// applies it and broadcasts the new STATE with the list of steps, so every screen plays the same
// sowing animation. Winner stays, the next in the queue sits down. Alone? Play the bot (it runs on the host).

const f4t = window.Free4Talk();
const K = window.F4TKit;
const R = window.OAQ;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.OAQ_I18N, 'oaq-lang');
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;

const GAME_ID = 'o-an-quan';
const GAME_NAME = 'Ô Ăn Quan';
const BOT = 'BOT';
const OPTS = { qv: [10, 5], qn: [1, 0], tt: [20, 30, 60], bot: ['easy', 'medium', 'hard'] };
const START_MS = 2500; // both seats taken → the game starts
const END_MS = 9000; // result screen, then the winner stays and the next player sits
const BOT_MS = 800; // the bot waits a little after the animation
const AFK = 3; // turns in a row that ran out of time → that player loses
const SEAT_COL = ['#41a6f6', '#ef7d57'];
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
  phase: 'WAIT', // WAIT | PLAY | END
  host: '',
  gid: 0, // changes every game
  gn: 0, // games played in this room
  order: [],
  look: {},
  seats: ['', ''], // seat 0 = bottom row for watchers, seat 1 = top row; '' empty, BOT = the bot
  q: [], // queue
  settings: { qv: 10, qn: 1, tt: 30, bot: 'medium' },
  botLv: 'medium',
  first: -1, // seat that moves first in the next game (-1 random)
  g: null, // rules.js state
  last: null, // { n, s, st, a } the last move: move number, seat, steps, auto (time ran out)
  log: [],
  score: {}, // id -> games won in this room
  res: null, // the result of the game that just ended
};
// host only: the clocks
const O = { turnAt: 0, botAt: 0, nextAt: 0, startAt: 0, miss: [0, 0], drop: new Set() };
// this machine's clocks
const D = { turn: 0, next: 0, start: 0 };

const mini = () => document.body.classList.contains('mini');
const mySeat = () => (ss.me.id ? S.seats.indexOf(ss.me.id) : -1);
const seatOf = id => S.seats.indexOf(id);
const isBot = id => id === BOT;
const humans = () => S.seats.filter(id => id && !isBot(id));

// ---------------------------------------------------------------- who runs the game
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set();
const nextHost = (skip = '') => ss.allIds().filter(id => id !== skip).sort()[0] || '';

function rem() {
  const now = Date.now();
  const r = t => (t ? Math.max(1, t - now) : 0);
  return { t: r(O.turnAt), n: r(O.nextAt), s: r(O.startAt) };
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

function becomeHost() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  loadOwner();
  ownerSyncOrder();
  S.look[ss.me.id] = PROG.look;
  push();
}
function takeover() {
  const now = Date.now();
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  O.miss = [0, 0];
  O.turnAt = S.phase === 'PLAY' ? now + S.settings.tt * 1000 : 0;
  O.nextAt = S.phase === 'END' ? now + 5000 : 0;
  O.startAt = 0;
  O.botAt = 0;
  ownerSyncOrder();
  if (S.phase === 'PLAY') scheduleBot(0);
  if (S.phase !== 'PLAY') fillSeats();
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
function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem('oaq-settings') || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
  if (!S.seats.includes(BOT)) S.botLv = S.settings.bot;
}
function saveOwner() {
  try {
    localStorage.setItem('oaq-settings', JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
function ownerSyncOrder() {
  const ids = [ss.me.id, ...ss.allIds().filter(id => id !== ss.me.id)].filter(Boolean);
  ids.forEach(id => !S.order.includes(id) && S.order.push(id));
  S.order = S.order.filter(id => ids.includes(id));
  S.q = S.q.filter(id => ids.includes(id));
  Object.keys(S.look).forEach(id => !ids.includes(id) && delete S.look[id]);
  S.seats.forEach((id, k) => {
    if (!id || isBot(id) || ids.includes(id)) return;
    if (S.phase === 'PLAY') forfeit(k, 'left');
    else if (S.phase === 'END') O.drop.add(id);
    else S.seats[k] = '';
  });
  if (S.phase === 'WAIT') fillSeats();
}
const validLook = l => l === '' || (window.F4TProgress && F4TProgress.valid(l) && !!F4TProgress.HATS[l]);

// empty seats take the first in the queue; the bot gives its seat to a waiting player
function fillSeats() {
  if (S.phase === 'PLAY') return;
  if (S.q.length && S.seats.includes(BOT) && S.phase === 'WAIT') S.seats[S.seats.indexOf(BOT)] = '';
  for (let k = 0; k < 2; k++) if (!S.seats[k] && S.q.length) S.seats[k] = S.q.shift();
  if (S.phase !== 'WAIT') return;
  const full = S.seats[0] && S.seats[1];
  if (full && !O.startAt) O.startAt = Date.now() + START_MS;
  if (!full) O.startAt = 0;
}

function startGame() {
  const now = Date.now();
  const first = S.first === 0 || S.first === 1 ? S.first : rand() < 0.5 ? 0 : 1;
  S.gid = 1 + Math.floor(rand() * 1e9);
  S.gn++;
  S.g = R.newGame({ quanValue: S.settings.qv, quanNon: !!S.settings.qn, first });
  S.phase = 'PLAY';
  S.last = null;
  S.log = [];
  S.res = null;
  S.botLv = S.settings.bot;
  O.miss = [0, 0];
  O.startAt = 0;
  O.nextAt = 0;
  O.turnAt = now + 1200 + S.settings.tt * 1000;
  scheduleBot(1200);
  push();
}
function scheduleBot(ms) {
  O.botAt = S.phase === 'PLAY' && S.g && !S.g.over && isBot(S.seats[S.g.turn]) ? Date.now() + ms + BOT_MS : 0;
}
// the line in the play-by-play: square 1..5 counted from the mover's left, +1 = to the right (true for both rows)
function logLine(seat, cell, dir, steps, auto) {
  const eats = steps.filter(x => x.t === 'eat' && x.p === seat);
  const line = { s: seat, c: seat === 0 ? cell : cell - 6, d: dir, e: 0, q: 0, ch: 0, w: '', a: auto ? 1 : 0 };
  eats.forEach(x => {
    line.e += x.dan;
    line.q += x.quan;
    line.ch = Math.max(line.ch, x.chain);
  });
  const stop = steps.find(x => x.t === 'stop');
  line.w = stop ? stop.why : '';
  const rf = steps.find(x => x.t === 'refill');
  if (rf) line.rf = { p: rf.p, b: rf.borrow };
  return line;
}
function ownerMove(seat, cell, dir, auto) {
  const r = R.applyMove(S.g, cell, dir);
  S.g = r.state;
  S.last = { n: S.g.moves, s: seat, st: r.steps, a: auto ? 1 : 0 };
  S.log = [logLine(seat, cell, dir, r.steps, auto), ...S.log].slice(0, 3);
  const ms = animMs(r.steps);
  if (S.g.over) return endGame(ms, S.g.winner, S.g.reason, r.steps);
  O.turnAt = Date.now() + ms + S.settings.tt * 1000;
  scheduleBot(ms);
  push();
}
function forfeit(seat, why) {
  endGame(0, 1 - seat, why, []);
}
function endGame(ms, w, why, steps) {
  const g = S.g;
  const row = [0, 0];
  steps.filter(x => x.t === 'sweep').forEach(x => (row[x.p] = x.n));
  const debt = g.debt.slice();
  const paid = steps.some(x => x.t === 'repay');
  const pts = R.score(g);
  // seeds caught during the game, before the row and the debts were settled
  const dan = [0, 1].map(p => g.cap[p].dan - row[p] + (paid ? debt[p] - debt[1 - p] : 0));
  S.res = { w, why, ids: S.seats.slice(), pts, q: [g.cap[0].quan, g.cap[1].quan], dan, row, debt: paid ? debt : [0, 0], qv: g.opts.quanValue, bot: S.botLv };
  if (w === 0 || w === 1) {
    const wid = S.seats[w];
    if (wid && !isBot(wid)) S.score[wid] = (S.score[wid] || 0) + 1;
    S.first = 1 - w;
  } else S.first = -1;
  S.phase = 'END';
  O.turnAt = 0;
  O.botAt = 0;
  O.nextAt = Date.now() + ms + END_MS;
  push();
}
// after the result: the loser goes to the back of the queue when someone is waiting
function rotate() {
  const res = S.res || { w: -1 };
  O.drop.forEach(id => {
    const k = S.seats.indexOf(id);
    if (k >= 0) S.seats[k] = '';
  });
  O.drop.clear();
  if (S.q.length && (res.w === 0 || res.w === 1)) {
    const lk = 1 - res.w;
    const lid = S.seats[lk];
    if (lid) {
      S.seats[lk] = '';
      if (!isBot(lid) && S.order.includes(lid)) S.q.push(lid);
    }
  }
  Object.assign(S, { phase: 'WAIT', res: null, g: null, last: null, log: [] });
  O.nextAt = 0;
  fillSeats();
  push();
}
function ownerTick() {
  if (!amHost() || !ss.started) return;
  const now = Date.now();
  if (S.phase === 'WAIT') {
    // the room owner came back: hand the game back to them between games
    if (!ss.isOwner()) {
      const o = ss.participants.find(p => p.role === 'OWNER');
      if (o && seen.has(o.id)) {
        S = { ...S, host: o.id };
        push();
        hostId = o.id;
        return;
      }
    }
    if (O.startAt && now >= O.startAt) {
      O.startAt = 0;
      if (S.seats[0] && S.seats[1]) startGame();
      else push();
    }
    return;
  }
  if (S.phase === 'PLAY') {
    const seat = S.g.turn;
    if (O.botAt && now >= O.botAt && isBot(S.seats[seat])) {
      O.botAt = 0;
      const m = R.bestMove(S.g, S.botLv, rand);
      if (m) ownerMove(seat, m.cell, m.dir, false);
      return;
    }
    if (O.turnAt && now >= O.turnAt && !isBot(S.seats[seat])) {
      O.miss[seat]++;
      if (O.miss[seat] >= AFK) return forfeit(seat, 'afk');
      const m = R.bestMove(S.g, 'medium', rand);
      if (m) ownerMove(seat, m.cell, m.dir, true);
    }
    return;
  }
  if (S.phase === 'END' && O.nextAt && now >= O.nextAt) rotate();
}
function onLeave() {
  ownerSyncOrder();
  push();
}
function leaveSeat(from) {
  const k = seatOf(from);
  if (k < 0) return;
  if (S.phase === 'PLAY') {
    O.drop.add(from);
    return forfeit(k, 'left');
  }
  if (S.phase === 'END') O.drop.add(from);
  else S.seats[k] = '';
  if (S.phase === 'WAIT' && S.seats.includes(BOT) && !humans().length) S.seats[S.seats.indexOf(BOT)] = '';
  fillSeats();
  push();
}

function onOwner(from, d) {
  const host = from === ss.me.id;
  switch (d.t) {
    case 'HELLO':
      ownerSyncOrder();
      if (!S.order.includes(from)) S.order.push(from);
      if (validLook(d.l)) S.look[from] = d.l;
      return push();
    case 'LOOK':
      if (!validLook(d.l) || S.look[from] === d.l) return;
      S.look[from] = d.l;
      return push();
    case 'JOIN':
      if (seatOf(from) >= 0 || S.q.includes(from) || !S.order.includes(from)) return;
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
    case 'BOT': {
      if (S.phase !== 'WAIT') return;
      if (!d.on) {
        if (!S.seats.includes(BOT) || (!host && seatOf(from) < 0)) return;
        S.seats[S.seats.indexOf(BOT)] = '';
        fillSeats();
        return push();
      }
      if (S.seats.includes(BOT) || S.q.length) return;
      if (seatOf(from) < 0) {
        if (!S.seats.includes('')) return;
        S.seats[S.seats.indexOf('')] = from;
      }
      if (!S.seats.includes('')) return push();
      S.seats[S.seats.indexOf('')] = BOT;
      S.botLv = S.settings.bot;
      fillSeats();
      return push();
    }
    case 'MOVE': {
      if (S.phase !== 'PLAY' || !S.g) return;
      const seat = seatOf(from);
      if (seat < 0 || seat !== S.g.turn || d.n !== S.g.moves) return;
      if (!R.legalMoves(S.g).some(m => m.cell === d.c && m.dir === d.d)) return;
      O.miss[seat] = 0;
      return ownerMove(seat, d.c, d.d, false);
    }
    case 'SET':
      if (!host || !OPTS[d.k] || !OPTS[d.k].includes(d.v)) return;
      S.settings[d.k] = d.v;
      if (d.k === 'bot') S.botLv = d.v;
      saveOwner();
      return push();
    case 'NEW':
      if (!host || S.phase === 'WAIT') return;
      Object.assign(S, { phase: 'WAIT', res: null, first: -1, g: null, last: null, log: [] });
      Object.assign(O, { turnAt: 0, botAt: 0, nextAt: 0, startAt: 0 });
      O.drop.forEach(id => {
        const k = S.seats.indexOf(id);
        if (k >= 0) S.seats[k] = '';
      });
      O.drop.clear();
      fillSeats();
      return push();
    default:
  }
}

// ---------------------------------------------------------------- client
function onClient(from, d) {
  if (d.t !== 'STATE') return;
  if (!d.s || typeof d.s !== 'object' || from === ss.me.id) return;
  if (from !== hostId && from !== d.s.host) return;
  const was = hostId;
  hostId = d.s.host || from;
  applyState(d.s, d.tm || {});
  if (was !== hostId && !amHost()) toOwner({ t: 'HELLO', l: PROG.look });
}

let prev = null;
function applyState(s, tm) {
  const old = prev;
  S = s;
  const now = Date.now();
  D.turn = tm.t ? now + tm.t : 0;
  D.next = tm.n ? now + tm.n : 0;
  D.start = tm.s ? now + tm.s : 0;
  if (sel.n !== (S.g ? S.g.moves : -1) || S.phase !== 'PLAY') sel = { cell: -1, n: -1, sent: 0 };
  effects(old, S);
  countProgress(old);
  prev = clone(S);
  render();
}

// ---------------------------------------------------------------- sowing animation (same steps on every screen)
function stepTimes(steps) {
  const sows = steps.filter(x => x.t === 'sow').length;
  const sow = Math.max(60, Math.min(170, Math.round(7000 / Math.max(1, sows))));
  const T = { pick: 280, sow, eat: 560, stop: 200, refill: 700, sweep: 700, repay: 500 };
  return x => T[x.t] || 0;
}
function animMs(steps) {
  const f = stepTimes(steps);
  return steps.reduce((a, x) => a + f(x), 0);
}
const A = { on: false, q: [], view: null, timer: 0, f: null, hand: -1, n: 0, seat: -1 };
function playSteps(fromG, steps, seat) {
  clearTimeout(A.timer);
  A.on = true;
  A.seat = seat;
  A.view = { dan: fromG.dan.slice(), quan: fromG.quan.slice(), cap: clone(fromG.cap), debt: fromG.debt.slice() };
  A.q = steps.slice();
  A.f = stepTimes(steps);
  A.hand = -1;
  A.n = 0;
  nextStep();
}
function nextStep() {
  if (!A.q.length) return endAnim();
  const x = A.q.shift();
  const v = A.view;
  switch (x.t) {
    case 'pick':
      v.dan[x.cell] = 0;
      A.hand = x.cell;
      A.n = x.n;
      SFX.pick();
      break;
    case 'sow':
      v.dan[x.cell]++;
      A.hand = x.cell;
      A.n = Math.max(0, A.n - 1);
      SFX.sow();
      break;
    case 'eat':
      v.cap[x.p].dan += x.dan;
      v.cap[x.p].quan += x.quan;
      v.dan[x.cell] = 0;
      v.quan[x.cell] = 0;
      A.hand = x.cell;
      flyToStore(x.cell, x.p, x.quan);
      if (x.quan) SFX.quan();
      else SFX.eat(x.chain);
      break;
    case 'refill':
      v.cap[x.p].dan -= x.own;
      v.cap[1 - x.p].dan -= x.borrow;
      v.debt[x.p] += x.borrow;
      R.ROWS[x.p].forEach(i => (v.dan[i] = 1));
      A.hand = -1;
      SFX.refill();
      break;
    case 'sweep':
      v.cap[x.p].dan += x.n;
      R.ROWS[x.p].forEach(i => (v.dan[i] = 0));
      A.hand = -1;
      break;
    case 'repay':
      v.cap[x.p].dan -= x.n;
      v.cap[1 - x.p].dan += x.n;
      break;
    default:
      A.hand = -1;
  }
  renderBoard();
  renderCards();
  A.timer = setTimeout(nextStep, A.f(x));
}
function endAnim() {
  clearTimeout(A.timer);
  A.on = false;
  A.q = [];
  A.view = null;
  A.hand = -1;
  render();
}
function skipAnim() {
  if (A.on) endAnim();
}

// ---------------------------------------------------------------- effects from STATE changes
function effects(a, b) {
  if (!b) return;
  if (!a || a.gid !== b.gid) {
    if (A.on) endAnim();
    if (a && b.phase === 'PLAY' && !mini()) SFX.start();
    return;
  }
  const la = a.last ? a.last.n : 0;
  const lb = b.last ? b.last.n : 0;
  if (lb === la + 1 && a.g && b.last && !mini()) playSteps(a.g, b.last.st, b.last.s);
  else if (lb !== la && A.on) endAnim();
  if (b.phase === 'PLAY' && b.g && mySeat() === b.g.turn && (a.phase !== 'PLAY' || !a.g || a.g.turn !== b.g.turn || lb !== la) && !mini()) {
    setTimeout(() => S.phase === 'PLAY' && S.g && mySeat() === S.g.turn && SFX.turn(), b.last ? animMs(b.last.st) : 0);
  }
  if (b.phase === 'END' && a.phase === 'PLAY' && b.res && !mini()) {
    const wait = b.last && lb !== la ? animMs(b.last.st) : 0;
    setTimeout(() => {
      const me = mySeat();
      if (me >= 0 && b.res.w === me) {
        SFX.win();
        K.confetti(60);
      } else if (me >= 0 && b.res.w === 1 - me) SFX.lose();
      else SFX.other();
    }, wait);
  }
}

// ---------------------------------------------------------------- my move
let sel = { cell: -1, n: -1, sent: 0 };
const myTurn = () => S.phase === 'PLAY' && !!S.g && !S.g.over && mySeat() === S.g.turn && !A.on && !sel.sent;
function tapCell(i) {
  if (A.on) return skipAnim();
  if (!myTurn()) return;
  if (R.owner(i) !== mySeat() || !S.g.dan[i]) {
    SFX.no();
    return K.toast(tr('toast.bad'), 'info');
  }
  SFX.click();
  sel = sel.cell === i ? { cell: -1, n: -1, sent: 0 } : { cell: i, n: S.g.moves, sent: 0 };
  preview(0);
  render();
}
// +1 / -1 is the direction on the screen: the bottom row is always the mover's row, so "right" is +1
function sendMove(dir) {
  if (!myTurn() || sel.cell < 0) return;
  sel.sent = Date.now();
  preview(0);
  SFX.click();
  toOwner({ t: 'MOVE', n: S.g.moves, c: sel.cell, d: dir });
  render();
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'oaq-me',
  lookKey: 'oaq-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, ch: 0, q2: 0, hard: 0, last: '' },
  badges: [
    { id: 'g1', icon: '🪨', need: ['g', 1], name: ['First game', 'Ván đầu tiên'], how: ['Finish a game', 'Chơi hết 1 ván'] },
    { id: 'w1', icon: '🎉', need: ['w', 1], name: ['First win', 'Trận thắng đầu'], how: ['Win a game', 'Thắng 1 ván'] },
    { id: 'ch3', icon: '⛓', need: ['ch', 3], name: ['Chain', 'Ăn dây'], how: ['Catch 3 squares in one turn', 'Ăn liền 3 ô trong một lượt'] },
    { id: 'q2', icon: '👑', need: ['q2', 1], name: ['Both Quan', 'Hai Quan'], how: ['Catch both Quan in one game', 'Ăn cả 2 Quan trong một ván'] },
    { id: 'hard', icon: '🤖', need: ['hard', 1], name: ['Beat the machine', 'Thắng máy'], how: ['Beat the Hard bot', 'Thắng máy mức Khó'] },
    { id: 'w10', icon: '🏆', need: ['w', 10], name: ['Village champion', 'Vô địch làng'], how: ['Win 10 games', 'Thắng 10 ván'] },
  ],
  looks: [
    { id: 'cap' },
    { id: 'flower', badge: 'g1' },
    { id: 'party', badge: 'w1' },
    { id: 'propeller', badge: 'ch3' },
    { id: 'viking', badge: 'q2' },
    { id: 'wizard', badge: 'hard' },
    { id: 'crown', badge: 'w10' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.hats = '';
    if (hatsOpen) setHats(true);
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} ván · thắng ${r.w}` : `${r.g} games · ${r.w} wins`) : ''),
});
function countProgress(old) {
  const me = mySeat();
  if (S.last && me >= 0 && S.last.s === me && (!old || !old.last || old.last.n !== S.last.n || old.gid !== S.gid)) {
    const ch = Math.max(0, ...S.last.st.filter(x => x.t === 'eat' && x.p === me).map(x => x.chain));
    if (ch) PROG.max({ ch });
  }
  if (S.phase !== 'END' || !S.res) return;
  const k = S.res.ids.indexOf(ss.me.id);
  if (k < 0) return;
  const tag = String(S.gid);
  if (PROG.rec.last === tag) return;
  const won = S.res.w === k;
  const vsHard = isBot(S.res.ids[1 - k]) && S.res.bot === 'hard';
  PROG.set({ last: tag, g: PROG.rec.g + 1, w: PROG.rec.w + (won ? 1 : 0), q2: Math.max(PROG.rec.q2, S.res.q[k] >= 2 ? 1 : 0), hard: Math.max(PROG.rec.hard, won && vsHard ? 1 : 0) });
}
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !hostId || amHost() || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}

// ---------------------------------------------------------------- sound
const SFX = {
  pick: () => sound.tone([330, 262], 0.05, 'triangle', 0.035),
  sow: () => sound.tone([700 + Math.floor(rand() * 160)], 0.03, 'square', 0.018),
  eat: n => sound.tone([523, 659, 784, 1046].slice(0, 2 + Math.min(2, n || 1)), 0.06, 'triangle', 0.045),
  quan: () => sound.tone([392, 523, 659, 784, 1046], 0.08, 'square', 0.04),
  refill: () => sound.tone([440, 440, 440, 440, 440], 0.04, 'triangle', 0.03),
  turn: () => sound.tone([659, 988], 0.08, 'triangle', 0.045),
  no: () => sound.tone([180, 140], 0.07, 'square', 0.025),
  win: () => sound.win(),
  lose: () => sound.tone([392, 330, 262], 0.14, 'triangle', 0.045),
  other: () => sound.tone([392, 523, 659, 523], 0.1, 'triangle', 0.045),
  start: () => sound.start(),
  click: () => sound.click(),
};
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.1 } }) : null;

// ---------------------------------------------------------------- layout: one design box scaled to the frame
const LAY = { land: { W: 1000, H: 660 }, port: { W: 480, H: 860 } };
let mode = 'land';
let scale = 1;
function fit() {
  const w = window.innerWidth || 1000;
  const h = window.innerHeight || 660;
  const m = w / h < 0.95 ? 'port' : 'land';
  const Lx = LAY[m];
  scale = Math.min(w / Lx.W, h / Lx.H);
  const st = $('#stage');
  st.style.width = `${Lx.W}px`;
  st.style.height = `${Lx.H}px`;
  st.style.transform = `translate(-50%, -50%) scale(${scale})`;
  if (m !== mode) {
    mode = m;
    document.body.classList.toggle('port', m === 'port');
    Object.keys(keysR).forEach(k => (keysR[k] = ''));
    render();
  }
}

// ---------------------------------------------------------------- pixel art
const PEB = ['.XXX.', 'XHXXX', 'XXXXX', '.XXX.'];
const STONES = [['#94b0c2', '#f4f4f4'], ['#566c86', '#94b0c2'], ['#94b0c2', '#f4f4f4'], ['#73eff7', '#f4f4f4'], ['#566c86', '#94b0c2'], ['#ef7d57', '#ffcd75']];
function pebble(x, y, k, sz) {
  const [c, h] = STONES[k % STONES.length];
  let r = `<rect x="${x + sz}" y="${y + 4 * sz - 1}" width="${3 * sz}" height="${sz}" fill="#1a1c2c" opacity=".45"/>`;
  PEB.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && (r += `<rect x="${x + i * sz}" y="${y + j * sz}" width="${sz}" height="${sz}" fill="${ch === 'H' ? h : c}"/>`)));
  return r;
}
const QS = ['...XXXXX...', '..XXHHXXX..', '.XXHHXXXXX.', 'XXXHXXXXXXX', 'XXXXXXXXXSX', 'XXXXXXXXXSX', '.XXXXXXXSS.', '..XXXXSSS..', '...SSSSS...'];
function quanStone(x, y, sz) {
  let r = `<ellipse cx="${x + 5.5 * sz}" cy="${y + 9 * sz}" rx="${5.5 * sz}" ry="${1.4 * sz}" fill="#1a1c2c" opacity=".5"/>`;
  QS.forEach((row, j) => [...row].forEach((ch, i) => ch !== '.' && (r += `<rect x="${x + i * sz}" y="${y + j * sz}" width="${sz}" height="${sz}" fill="${ch === 'H' ? '#fff3c4' : ch === 'S' ? '#ef7d57' : '#ffcd75'}"/>`)));
  return r;
}
const quanIcon = sz => `<svg width="${11 * sz}" height="${10 * sz}" shape-rendering="crispEdges" aria-hidden="true">${quanStone(0, 0, sz)}</svg>`;
const pebIcon = sz => `<svg width="${5 * sz}" height="${5 * sz}" shape-rendering="crispEdges" aria-hidden="true">${pebble(0, 0, 0, sz)}</svg>`;
// a pile of n pebbles in a w×h box; positions come from the cell so piles don't jump around
function pileSvg(n, w, h, seed) {
  const r = K.rng(seed);
  const show = Math.min(n, 12);
  const cols = show <= 4 ? 2 : 3;
  const rows = Math.ceil(show / cols);
  const ox = (w - (cols - 1) * 24 - 20) / 2;
  const oy = (h - (rows - 1) * 19 - 16) / 2;
  let out = '';
  for (let k = 0; k < show; k++) {
    const cx = k % cols;
    const cy = Math.floor(k / cols);
    out += pebble(Math.round(ox + cx * 24 + (cy % 2 ? 6 : 0) - 3 + r() * 6), Math.round(oy + cy * 19 - 2 + r() * 4), Math.floor(r() * 6), 4);
  }
  return `<svg width="${w}" height="${h}" shape-rendering="crispEdges" aria-hidden="true">${out}</svg>`;
}
const AVB = ['.oooooo.', 'oggggggo', 'ogeggego', 'oggggggo', 'oogmmgoo', '.oggggo.', 'oyoooooy', '.oyyyyo.'];
function botAvatar(px) {
  const C = { o: '#1a1c2c', g: '#94b0c2', e: '#73eff7', m: '#566c86', y: '#ffcd75' };
  let r = '';
  AVB.forEach((row, y) => [...row].forEach((ch, x) => C[ch] && (r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${C[ch]}"/>`)));
  const s = el('span', 'hatted bot');
  s.innerHTML = `<svg class="av" width="${px}" height="${px}" viewBox="-1 -1 10 10" shape-rendering="crispEdges" style="background:#3b5dc9">${r}</svg>`;
  return s;
}

// ---------------------------------------------------------------- names + avatars
function nameNode(id, size = 15, align = 'left', color = '#f4f4f4') {
  if (id === ss.me.id) return el('span', 'you', tr('you'));
  if (isBot(id)) return el('span', 'botn', tr('bot.name', { lv: tr(`opt.${S.botLv}`) }));
  return K.nameFrame(f4t, id, { fontSize: `${size}px`, fontWeight: '800', textAlign: align, color, lineHeight: `${Math.round(size * 1.35)}px`, fontFamily: 'Baloo 2, system-ui, Segoe UI, sans-serif' });
}
function hatted(id, px) {
  if (isBot(id)) return botAvatar(px);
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

// ---------------------------------------------------------------- board geometry (board box 714 x 270)
const BW = 714;
const BH = 270;
const C = 100;
const X0 = 7;
const TOP = 22;
// watchers and seat 0 see seat 0's row at the bottom; seat 1 sees the board turned round
const flip = () => mySeat() === 1;
function slotOf(i) {
  const f = flip();
  const q = (x, y) => ({ x, y, w: C, h: 2 * C, quan: true });
  if (i === R.QL) return f ? q(X0 + 6 * C, TOP) : q(X0, TOP);
  if (i === R.QR) return f ? q(X0, TOP) : q(X0 + 6 * C, TOP);
  const bottom = f ? i >= 7 : i <= 5;
  let k;
  if (!f) k = bottom ? i - 1 : 11 - i;
  else k = bottom ? i - 7 : 5 - i;
  return { x: X0 + C * (1 + k), y: bottom ? TOP + C : TOP, w: C, h: C, bottom };
}
const B = { cells: [], flip: null, built: false };
function buildBoard() {
  const box = $('#board');
  const L = X0 + C;
  const Rx = X0 + 6 * C;
  const T = TOP;
  const Bt = TOP + 2 * C;
  const M = TOP + C;
  const r0 = K.rng(5);
  let dirt = '';
  for (let k = 0; k < 160; k++) dirt += `<rect x="${Math.floor(12 + r0() * (BW - 24))}" y="${Math.floor(12 + r0() * (BH - 24))}" width="3" height="3" fill="${r0() < 0.5 ? '#3f2538' : '#24141f'}"/>`;
  let d = `M${L} ${T} H${Rx} M${L} ${Bt} H${Rx} M${L} ${M} H${Rx}`;
  for (let k = 0; k <= 5; k++) d += ` M${L + k * C} ${T} V${Bt}`;
  d += ` M${L} ${T} A ${C} ${C} 0 0 0 ${L} ${Bt} M${Rx} ${T} A ${C} ${C} 0 0 1 ${Rx} ${Bt}`;
  box.innerHTML = `<svg class="bg" width="${BW}" height="${BH}" shape-rendering="crispEdges" aria-hidden="true">
    <rect x="0" y="4" width="${BW}" height="${BH - 8}" rx="26" fill="#2e1a2a" stroke="#1a1c2c" stroke-width="3"/>${dirt}
    <rect id="myrow" x="${L + 3}" y="${M + 3}" width="${5 * C - 6}" height="${C - 6}" fill="#3b5dc9" opacity="0"/>
    <path d="${d}" fill="none" stroke="#f4f4f4" stroke-width="4" stroke-linecap="square" opacity=".85" shape-rendering="geometricPrecision"/>
    <path d="${d}" fill="none" stroke="#f4f4f4" stroke-width="1.5" opacity=".25" transform="translate(2 1.5)" shape-rendering="geometricPrecision"/></svg>`;
  B.cells = [];
  for (let i = 0; i < 12; i++) {
    const c = el('button', `c${R.isQuan(i) ? ' quan' : ''}`);
    c.type = 'button';
    c.dataset.i = String(i);
    c.append(el('span', 'pile'), el('b', 'n'), el('span', 'tag'));
    c.addEventListener('click', () => tapCell(i));
    c.addEventListener('pointerdown', e => e.pointerType !== 'mouse' && e.preventDefault());
    box.append(c);
    B.cells.push({ el: c, key: '', n: -1 });
  }
  const mkArrow = dir => {
    const a = el('button', 'arrow');
    a.type = 'button';
    a.setAttribute('aria-label', dir < 0 ? '◀' : '▶');
    a.innerHTML = `<svg width="22" height="20" viewBox="0 0 22 20" aria-hidden="true"><path d="${dir < 0 ? 'M16 2 L2 10 L16 18 Z' : 'M6 2 L20 10 L6 18 Z'}" fill="#1a1c2c"/></svg>`;
    a.addEventListener('click', () => sendMove(dir));
    a.addEventListener('pointerenter', () => preview(dir));
    a.addEventListener('pointerleave', () => preview(0));
    box.append(a);
    return a;
  };
  B.left = mkArrow(-1);
  B.right = mkArrow(1);
  B.hand = el('div', 'hand');
  B.hand.innerHTML = `<svg width="30" height="34" viewBox="0 0 10 11" shape-rendering="crispEdges" aria-hidden="true">
    <path d="M2 0h2v1h-2zM1 1h1v4h-1zM4 1h1v3h-1zM5 3h2v1h-2zM7 4h1v1h-1zM8 5h1v4h-1zM0 5h1v3h-1zM1 8h1v2h-1zM2 10h6v1h-6zM7 9h1v1h-1z" fill="#1a1c2c"/>
    <path d="M2 1h2v4h-2zM1 5h7v3h-7zM2 8h6v2h-6zM4 4h1v1h-1zM5 4h2v1h-2z" fill="#f4f4f4"/></svg><i></i>`;
  box.append(B.hand);
  B.sit = el('div', 'sit');
  box.append(B.sit);
  B.built = true;
}
// "+1" on the squares the seeds of the selected square will land on first
let pvDir = 0;
function preview(dir) {
  pvDir = dir;
  const on = new Set();
  if (dir && sel.cell >= 0 && S.g && !A.on) {
    let p = sel.cell;
    for (let k = 0; k < S.g.dan[sel.cell]; k++) {
      p = R.nxt(p, dir);
      on.add(p);
    }
  }
  B.cells.forEach((c, i) => c.el.classList.toggle('pv', on.has(i)));
  B.left.classList.toggle('on', dir < 0);
  B.right.classList.toggle('on', dir > 0);
}

// ---------------------------------------------------------------- render
const keysR = {};
let helpOpen = false;
let hatsOpen = false;

function render() {
  document.documentElement.lang = I.lang;
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  if (!B.built) buildBoard();
  renderHud();
  renderBoard();
  renderCards();
  renderStatus();
  renderLog();
  renderTable();
  renderOpts();
  renderEnd();
  updateClocks();
  syncLook();
}

const shownG = () => (A.on ? A.view : S.g || EMPTY_G);
let EMPTY_G = R.newGame();

function renderHud() {
  const g = S.g;
  const qv = g ? g.opts.quanValue : S.settings.qv;
  const qn = g ? g.opts.quanNon : !!S.settings.qn;
  const parts = [];
  if (S.gn) parts.push(tr('hud.game', { n: S.gn }));
  parts.push(tr('hud.qv', { v: qv }));
  if (qn) parts.push(tr('hud.qn'));
  const key = `${I.lang}|${parts.join('·')}`;
  if (keysR.hud === key) return;
  keysR.hud = key;
  $('#round').replaceChildren(K.digits(parts.join(' · ')));
}

function renderBoard() {
  const g = shownG();
  const f = flip();
  if (B.flip !== f) {
    B.flip = f;
    B.cells.forEach((c, i) => {
      const s = slotOf(i);
      Object.assign(c.el.style, { left: `${s.x}px`, top: `${s.y}px`, width: `${s.w}px`, height: `${s.h}px` });
      c.el.classList.toggle('bottom', !!s.bottom);
      c.el.classList.toggle('right', !!s.quan && s.x > X0);
    });
  }
  const me = mySeat();
  const turn = myTurn();
  const nonOn = (S.g ? S.g.opts.quanNon : !!S.settings.qn) && S.phase !== 'WAIT';
  B.cells.forEach((c, i) => {
    const n = g.dan[i];
    const q = R.isQuan(i) ? g.quan[i] : 0;
    const key = `${n}|${q}`;
    if (c.key !== key) {
      c.key = key;
      const pile = c.el.firstChild;
      if (R.isQuan(i)) pile.innerHTML = (q ? `<svg class="qs" width="44" height="40" shape-rendering="crispEdges" aria-hidden="true">${quanStone(0, 0, 4)}</svg>` : '') + (n ? pileSvg(n, 76, q ? 70 : 96, i * 13 + 3) : '');
      else pile.innerHTML = n ? pileSvg(n, 88, 74, i * 31 + 7) : '';
      setText(c.el.children[1], R.isQuan(i) ? (q ? `Q+${n}` : String(n)) : String(n));
      c.el.classList.toggle('zero', !n && !q);
      c.el.classList.toggle('more', n > 12);
      c.el.dataset.more = n > 12 ? `+${n - 12}` : '';
      if (c.n >= 0 && n > c.n) {
        c.el.classList.remove('bump');
        void c.el.offsetWidth;
        c.el.classList.add('bump');
      }
      c.n = n;
    }
    const tag = R.isQuan(i) ? (!q && !n ? tr('board.empty') : nonOn && q && n < 5 ? tr('board.non') : '') : '';
    setText(c.el.lastChild, tag);
    const mine = turn && R.owner(i) === me && n > 0;
    c.el.classList.toggle('can', mine);
    c.el.classList.toggle('sel', i === sel.cell && (turn || !!sel.sent));
    c.el.classList.toggle('handon', A.on && A.hand === i);
    c.el.disabled = !mine && !A.on;
  });
  $('#myrow').setAttribute('opacity', me >= 0 ? '0.12' : '0');
  // direction arrows under the selected square
  const showA = turn && sel.cell >= 0;
  B.left.hidden = !showA;
  B.right.hidden = !showA;
  if (showA) {
    const s = slotOf(sel.cell);
    B.left.style.transform = `translate(${s.x - 26}px, ${TOP + 2 * C + 8}px)`;
    B.right.style.transform = `translate(${s.x + s.w - 18}px, ${TOP + 2 * C + 8}px)`;
  } else if (pvDir) preview(0);
  // the hand: follows the sowing, or points at the selected square
  const hc = A.on ? A.hand : turn && sel.cell >= 0 ? sel.cell : -1;
  B.hand.hidden = hc < 0;
  if (hc >= 0) {
    const s = slotOf(hc);
    const tf = `translate(${s.x + s.w / 2 - 6}px, ${s.y + s.h / 2 - (A.on ? 30 : -4)}px)`;
    if (B.hand.style.transform !== tf) B.hand.style.transform = tf;
    const hn = B.hand.lastChild;
    hn.hidden = !A.on || !A.n;
    setText(hn, A.n ? String(A.n) : '');
  }
  // empty table: a big "Sit down" in the middle of the board
  const canSit = S.phase === 'WAIT' && me < 0 && !S.q.includes(ss.me.id) && S.seats.includes('') && !!hostId;
  B.sit.hidden = !canSit;
  const sk = `${I.lang}|${canSit}`;
  if (canSit && keysR.sit !== sk) {
    keysR.sit = sk;
    const b = el('button', 'sitbtn', tr('board.sit'));
    b.type = 'button';
    b.onclick = () => {
      SFX.click();
      toOwner({ t: 'JOIN' });
    };
    B.sit.replaceChildren(b, el('small', null, tr('board.sitSub')));
  }
}

// the two player cards: the top one is the other side of the board
const cards = { top: { id: null }, bot: { id: null } };
function renderCards() {
  const f = flip();
  [
    ['top', f ? 0 : 1],
    ['bot', f ? 1 : 0],
  ].forEach(([pos, seat]) => {
    const box = $(pos === 'top' ? '#card-top' : '#card-bot');
    const id = S.seats[seat] || '';
    const c = cards[pos];
    const key = `${id}|${I.lang}|${seat}|${isBot(id) ? S.botLv : ''}`;
    if (c.key !== key) {
      c.key = key;
      c.id = id;
      box.replaceChildren();
      const dot = el('span', 'dot');
      dot.style.background = SEAT_COL[seat];
      if (id) {
        c.av = hatted(id, 44);
        box.append(dot, c.av);
      } else box.append(dot, el('span', 'av-empty', '?'));
      const nm = el('div', 'nm');
      const nw = el('div', 'nmw');
      nw.append(id ? nameNode(id, 19) : el('span', 'emptyn', tr('card.empty')));
      c.sub = el('small');
      nm.append(nw, c.sub);
      const store = el('div', 'store');
      c.q = el('span', 'q');
      c.cnt = el('span', 'cnt');
      c.debt = el('span', 'debt');
      const peb = el('span', 'peb');
      peb.innerHTML = pebIcon(3);
      store.append(el('span', 'lbl', tr('card.ate')), c.q, peb, c.cnt, c.debt);
      c.pts = el('div', 'pts');
      c.pts.append(el('b'), el('small', null, tr('card.pts')));
      box.append(nm, store, c.pts);
      c.qn = -1;
    }
    if (id && c.av) setHat(c.av, id);
    const g = shownG();
    const cap = g.cap[seat];
    const qv = S.g ? S.g.opts.quanValue : S.settings.qv;
    const wins = id && !isBot(id) ? S.score[id] || 0 : 0;
    const sub = !id ? tr('card.emptySub') : [tr(`side.${seat}`), wins ? tr('card.wins', { n: wins }) : ''].filter(Boolean).join(' · ');
    setText(c.sub, sub);
    if (c.qn !== cap.quan) {
      c.qn = cap.quan;
      c.q.innerHTML = cap.quan ? quanIcon(2).repeat(cap.quan) : '<span class="lbl dash">—</span>';
    }
    setText(c.cnt, `×${cap.dan}`);
    setText(c.debt, g.debt[seat] ? tr('card.debt', { n: g.debt[seat] }) : '');
    setText(c.pts.firstChild, String(cap.dan + cap.quan * qv));
    box.classList.toggle('turn', S.phase === 'PLAY' && !!S.g && S.g.turn === seat && !A.on);
    box.classList.toggle('vacant', !id);
  });
}

function renderStatus() {
  const box = $('#status');
  const me = mySeat();
  let text = '';
  let hot = false;
  if (S.phase === 'WAIT') {
    if (D.start > Date.now()) text = tr('st.start', { s: Math.ceil((D.start - Date.now()) / 1000) });
    else if (me >= 0) text = tr('st.waitMe');
    else text = humans().length ? tr('st.wait1') : tr('st.wait0');
  } else if (S.phase === 'END') text = tr('st.over');
  else if (A.on) text = tr('st.sow');
  else if (S.g) {
    const t = S.g.turn;
    if (me === t) {
      hot = true;
      text = sel.cell >= 0 ? tr('st.dir', { n: S.g.dan[sel.cell] }) : tr('st.pick');
    } else if (isBot(S.seats[t])) text = tr('st.bot');
    else if (me >= 0) text = tr('st.opp');
    else text = tr('st.watch', { side: tr(`side.${t}`) });
  }
  const left = S.phase === 'PLAY' && !A.on && D.turn > Date.now() ? Math.ceil((D.turn - Date.now()) / 1000) : 0;
  const full = left && left <= S.settings.tt ? `${text} ${tr('st.left', { s: left })}` : text;
  if (keysR.status === full + hot) return;
  keysR.status = full + hot;
  box.classList.toggle('hot', hot);
  box.replaceChildren(K.digits(full));
}

function updateClocks() {
  const bar = $('#timer');
  const on = S.phase === 'PLAY' && !!S.g;
  bar.hidden = !on;
  if (on) {
    const tt = S.settings.tt * 1000;
    const left = A.on ? tt : Math.max(0, D.turn - Date.now());
    const p = Math.max(0, Math.min(1, left / tt));
    const w = `${Math.round(p * 1000) / 10}%`;
    const i = bar.firstChild;
    if (i.style.width !== w) i.style.width = w;
    bar.classList.toggle('low', p < 0.25);
  }
  renderStatus();
  const nx = $('#end .next');
  if (nx && S.phase === 'END') setText(nx.firstChild, D.next > Date.now() ? tr('end.next', { s: Math.ceil((D.next - Date.now()) / 1000) }) : '');
}

function whoLabel(seat) {
  const me = mySeat();
  if (me >= 0) return seat === me ? tr('log.you') : tr('log.opp');
  return tr(`log.s${seat}`);
}
function lineText(x) {
  let s = tr('log.move', { who: whoLabel(x.s), c: x.c, d: tr(x.d > 0 ? 'log.right' : 'log.left') });
  if (x.e || x.q) {
    const parts = [];
    if (x.q) parts.push(x.q > 1 ? tr('log.quans', { n: x.q }) : tr('log.quan'));
    if (x.e) parts.push(tr('log.seeds', { n: x.e }));
    s += tr('log.ate', { x: parts.join(' + ') });
    if (x.ch > 1) s += tr('log.chain', { n: x.ch });
  } else if (x.w === 'quan') s += tr('log.stopQ');
  else if (x.w === 'empty') s += tr('log.stopE');
  if (x.a) s += tr('log.auto');
  if (x.rf) s += `. ${tr('log.refill', { who: whoLabel(x.rf.p) })}${x.rf.b ? tr('log.borrow', { n: x.rf.b }) : ''}`;
  return s;
}
function renderLog() {
  const key = `${I.lang}|${S.gid}|${S.last ? S.last.n : 0}|${mySeat()}|${A.on}`;
  if (keysR.log === key) return;
  keysR.log = key;
  setText($('#log-t'), tr('log.t'));
  const box = $('#log-l');
  // while the move is still being sown, the newest line waits
  const lines = A.on ? S.log.slice(1) : S.log;
  if (!lines.length) return box.replaceChildren(el('div', 'none', tr('log.none')));
  box.replaceChildren(
    ...lines.map(x => {
      const r = el('div', 'll');
      const dot = el('span', 'dot');
      dot.style.background = SEAT_COL[x.s];
      r.append(dot, K.digits(lineText(x)));
      if (x.e || x.q) r.classList.add('ate');
      return r;
    })
  );
}

function renderTable() {
  setText($('#seat-t'), tr('tb.seats'));
  const seats = $('#seats');
  if (keysR.seatsLang !== I.lang) {
    keysR.seatsLang = I.lang;
    seats.replaceChildren();
    seats.__keyed = null;
    $('#queue').replaceChildren();
    $('#queue').__keyed = null;
  }
  const seatKeys = S.seats.map((id, k) => `${k}:${id || '-'}${isBot(id) ? S.botLv : ''}`);
  K.keyed(
    seats,
    seatKeys,
    key => {
      const k = Number(key[0]);
      const id = S.seats[k];
      const row = el('div', 'seat');
      const dot = el('span', 'dot');
      dot.style.background = SEAT_COL[k];
      row.append(dot);
      if (id) row.append(hatted(id, 30));
      else row.append(el('span', 'av-empty sm', '?'));
      const nm = el('div', 'nm');
      const nw = el('div', 'nmw');
      nw.append(id ? nameNode(id, 15) : el('span', 'emptyn', tr('tb.empty')));
      nm.append(nw, el('small'));
      row.append(nm, el('span', 'st'));
      return row;
    },
    (row, key) => {
      const k = Number(key[0]);
      const id = S.seats[k];
      if (id) setHat(row.children[1], id);
      row.classList.toggle('me', id === ss.me.id);
      const w = id && !isBot(id) ? S.score[id] || 0 : 0;
      const top = Math.max(0, ...Object.values(S.score || {}));
      setText(row.querySelector('small'), [tr(`side.${k}`), w ? tr('tb.wins', { n: w }) : ''].filter(Boolean).join(' · '));
      setText(row.querySelector('.st'), w ? `${w === top ? '👑' : ''}★${w}` : '');
    }
  );
  setText($('#q-t'), tr('tb.queue', { n: S.q.length }));
  const qb = $('#queue');
  K.keyed(
    qb,
    S.q,
    id => {
      const row = el('div', 'seat');
      row.append(el('span', 'qn'), hatted(id, 30));
      const nm = el('div', 'nm');
      const nw = el('div', 'nmw');
      nw.append(nameNode(id, 15));
      nm.append(nw, el('small'));
      row.append(nm, el('span', 'st'));
      return row;
    },
    (row, id, i) => {
      setText(row.firstChild, String(i + 1));
      setHat(row.children[1], id);
      row.classList.toggle('me', id === ss.me.id);
      setText(row.querySelector('small'), i === 0 ? tr('tb.next') : '');
      const w = S.score[id] || 0;
      setText(row.querySelector('.st'), w ? `★${w}` : '');
    }
  );
  const qe = K.tail(qb, 'empty');
  setText(qe, S.q.length ? '' : tr('tb.noQueue'));
  qe.hidden = !!S.q.length;
  const watchers = S.order.filter(id => seatOf(id) < 0 && !S.q.includes(id));
  setText($('#w-t'), tr('tb.watch', { n: watchers.length }));
  const wb = $('#watch');
  K.keyed(
    wb,
    watchers,
    id => hatted(id, 26),
    (node, id) => setHat(node, id)
  );
  const we = K.tail(wb, 'empty');
  setText(we, watchers.length ? '' : tr('tb.noWatch'));
  we.hidden = !!watchers.length;
  // my button
  const b = $('#join-btn');
  const me = mySeat();
  const inQ = S.q.includes(ss.me.id);
  let label = '';
  if (me >= 0) label = tr('tb.leave');
  else if (inQ) label = tr('tb.leaveQ');
  else if (S.phase === 'WAIT' && S.seats.includes('')) label = tr('tb.join');
  else label = tr('tb.queueJoin');
  setText(b, label);
  b.hidden = !hostId || !ss.me.id;
  b.classList.toggle('go', me < 0 && !inQ);
}
function onJoinBtn() {
  SFX.click();
  const me = mySeat();
  if (me >= 0) {
    if (S.phase === 'PLAY' && !isBot(S.seats[1 - me])) {
      return K.confirm({ title: tr('ask.title'), text: tr('ask.text'), yes: tr('ask.yes'), no: tr('ask.no'), onYes: () => toOwner({ t: 'LEAVE' }) });
    }
    return toOwner({ t: 'LEAVE' });
  }
  if (S.q.includes(ss.me.id)) return toOwner({ t: 'UNQ' });
  toOwner({ t: 'JOIN' });
  if (!(S.phase === 'WAIT' && S.seats.includes(''))) K.toast(tr('toast.queued'), 'info');
}

// ---------------------------------------------------------------- settings panel
function seg(values, label, on, click, disabled) {
  const box = el('div', 'seg');
  values.forEach(v => {
    const b = el('button', `sg${on(v) ? ' on' : ''}`);
    b.type = 'button';
    b.append(K.digits(label(v)));
    b.disabled = !!disabled;
    b.onclick = () => {
      SFX.click();
      click(v);
    };
    box.append(b);
  });
  return box;
}
function tog(on, click, disabled) {
  const b = el('button', `tog${on ? ' on' : ''}`);
  b.type = 'button';
  b.disabled = !!disabled;
  b.setAttribute('aria-pressed', on ? 'true' : 'false');
  b.onclick = () => {
    SFX.click();
    click(!on);
  };
  return b;
}
function setRow(label, ctl) {
  const r = el('div', 'set');
  r.append(el('span', null, label), ctl);
  return r;
}
function renderOpts() {
  const box = $('#opts');
  const host = amHost();
  const me = mySeat();
  const st = S.settings;
  const botHere = S.seats.includes(BOT);
  const canBot = S.phase === 'WAIT' && !botHere && !S.q.length && (me >= 0 ? S.seats.includes('') : S.seats.filter(x => !x).length === 2 || (S.seats.includes('') && host));
  const canBotOff = S.phase === 'WAIT' && botHere && (host || me >= 0);
  const g = S.g;
  const changed = S.phase === 'PLAY' && g && (g.opts.quanValue !== st.qv || g.opts.quanNon !== !!st.qn);
  const key = `${I.lang}|${host}|${S.phase}|${JSON.stringify(st)}|${canBot}|${canBotOff}|${changed}|${mode}`;
  if (keysR.opts === key) return;
  keysR.opts = key;
  const set = (k, v) => toOwner({ t: 'SET', k, v });
  box.replaceChildren(el('div', 'ptitle', host ? tr('opt.host') : tr('opt.title')));
  box.append(
    setRow(tr('opt.qv'), seg(OPTS.qv, v => String(v), v => v === st.qv, v => set('qv', v), !host)),
    setRow(tr('opt.qn'), tog(!!st.qn, on => set('qn', on ? 1 : 0), !host)),
    setRow(tr('opt.tt'), seg(OPTS.tt, v => `${v}s`, v => v === st.tt, v => set('tt', v), !host)),
    setRow(tr('opt.bot'), seg(OPTS.bot, v => tr(`opt.${v}`), v => v === st.bot, v => set('bot', v), !host))
  );
  if (changed) box.append(el('div', 'hint', tr('opt.nextGame')));
  const btns = el('div', 'obtn');
  const mk = (cls, text, fn, dis) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.disabled = !!dis;
    b.onclick = () => {
      SFX.click();
      fn();
    };
    btns.append(b);
  };
  if (canBotOff) mk('', tr('opt.botOff'), () => toOwner({ t: 'BOT', on: 0 }));
  else mk('gold', tr('opt.vsBot'), () => toOwner({ t: 'BOT', on: 1 }), !canBot);
  if (host) mk('', tr('opt.new'), () => toOwner({ t: 'NEW' }), S.phase === 'WAIT');
  box.append(btns);
}

// ---------------------------------------------------------------- end of a game
function renderEnd() {
  const box = $('#end');
  const show = S.phase === 'END' && !!S.res && !A.on && !mini();
  box.hidden = !show;
  $('#dim').hidden = !show;
  if (!show) return;
  const res = S.res;
  const me = res.ids.indexOf(ss.me.id);
  const key = `${S.gid}|${I.lang}|${me}|${mode}|${JSON.stringify(S.score)}|${S.q[0] || ''}`;
  if (keysR.end === key) return;
  keysR.end = key;
  let title = tr('end.over');
  if (res.w < 0) title = tr('end.draw');
  else if (me >= 0) title = res.w === me ? tr('end.win') : tr('end.lose');
  const h = el('h1', res.w >= 0 && me >= 0 && res.w !== me ? 'lose' : '', title);
  const why = el('div', 'why', res.why === 'broke' ? tr('end.why.broke', { side: tr(`side.${1 - res.w}`) }) : tr(`end.why.${res.why}`));
  const vs = el('div', 'vs');
  const order = me === 1 ? [1, 0] : [0, 1];
  order.forEach(k => {
    const id = res.ids[k];
    const col = el('div', `col${res.w === k ? ' w' : ''}`);
    const hd = el('div', 'hd');
    if (id) {
      const av = hatted(id, 38);
      hd.append(av);
      setHat(av, id);
    }
    const nw = el('div', 'nmw');
    nw.append(id ? nameNode(id, 19) : el('span', null, '—'));
    hd.append(nw);
    if (res.w === k && id && !isBot(id)) hd.append(el('em', null, '+1★'));
    col.append(hd);
    const ln = (label, val, cls = '') => {
      const r = el('div', `ln ${cls}`.trim());
      r.append(el('span', null, label), el('b', null, val));
      col.append(r);
    };
    ln(tr('end.quan', { n: res.q[k] }), String(res.q[k] * res.qv));
    ln(tr('end.dan'), String(res.dan[k]));
    if (res.row[k]) ln(tr('end.row'), `+${res.row[k]}`, 'pos');
    if (res.debt[1 - k]) ln(tr('end.paidIn'), `+${res.debt[1 - k]}`, 'pos');
    if (res.debt[k]) ln(tr('end.paidOut'), `-${res.debt[k]}`, 'neg');
    ln(tr('end.total'), String(res.pts[k]), 'tot');
    vs.append(col);
  });
  box.replaceChildren(h, why, vs);
  const next = el('div', 'next');
  next.append(el('span'));
  if (S.q.length) {
    const nw = el('span', 'nmw');
    nw.append(nameNode(S.q[0], 16));
    next.append(el('span', null, ' · '), nw, el('span', null, ` ${tr('end.nextWho')}`));
  }
  box.append(next);
  if (S.gn >= 3) {
    const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
    if (rate) box.append(rate);
  }
  updateClocks();
}

// ---------------------------------------------------------------- eaten pebbles fly to the store
function flyToStore(cell, p, quan) {
  if (mini() || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const stage = $('#stage');
  const s = slotOf(cell);
  const bx = mode === 'port' ? 8 : 12;
  const by = mode === 'port' ? 140 : 134;
  const bs = mode === 'port' ? 0.65 : 1;
  const x0 = bx + (s.x + s.w / 2) * bs;
  const y0 = by + (s.y + s.h / 2) * bs;
  const card = $(((flip() ? 1 : 0) === p) ? '#card-bot' : '#card-top');
  const x1 = card.offsetLeft + card.offsetWidth * 0.62;
  const y1 = card.offsetTop + card.offsetHeight / 2;
  const fly = el('div', 'fly');
  fly.innerHTML = quan ? quanIcon(3) : pebIcon(4) + pebIcon(4);
  fly.style.transform = `translate(${x0}px, ${y0}px)`;
  stage.append(fly);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      fly.style.transform = `translate(${x1}px, ${y1}px) scale(.6)`;
      fly.style.opacity = '0.2';
    })
  );
  setTimeout(() => fly.remove(), 600);
}

// ---------------------------------------------------------------- help + hats
function sbtn(cls, text, onClick) {
  const b = el('button', `sbtn ${cls}`.trim());
  b.type = 'button';
  b.append(K.digits(text));
  b.onclick = () => {
    SFX.click();
    onClick();
  };
  return b;
}
function setHelp(on) {
  helpOpen = on;
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const panel = modal.querySelector('.panel');
  const btns = el('div', 'panel-btns');
  btns.append(sbtn('go', tr('help.ok'), () => setHelp(false)));
  panel.replaceChildren(el('h2', null, tr('help.title')), el('div', 'body', tr('help.body')), K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
}
function setHats(on) {
  hatsOpen = on;
  const modal = $('#hats');
  modal.hidden = !on;
  if (!on) return;
  const panel = modal.querySelector('.panel');
  const btns = el('div', 'panel-btns');
  btns.append(sbtn('go', tr('help.ok'), () => setHats(false)));
  panel.replaceChildren(el('h2', null, tr('hats.title')), PROG.panel(), btns);
}
function setLang(l) {
  I.set(l);
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  cards.top.key = '';
  cards.bot.key = '';
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (helpOpen) setHelp(true);
  if (hatsOpen) setHats(true);
  buildStatic();
  render();
}

// ---------------------------------------------------------------- wiring
function buildStatic() {
  $('#logo').innerHTML = `<svg width="30" height="28" shape-rendering="crispEdges" aria-hidden="true">${quanStone(2, 0, 2.4)}</svg><span>Ô ĂN QUAN</span>`;
  const words = I.lang === 'vi' ? [['XUÂN', 'AN'], ['TẾT', 'VUI']] : [['XUÂN', 'AN'], ['TẾT', 'VUI']];
  $('#ban1').innerHTML = words[0].map(w => `<span>${w}</span>`).join('');
  $('#ban2').innerHTML = words[1].map(w => `<span>${w}</span>`).join('');
  // peach blossom branch
  let g = '<svg width="140" height="70" shape-rendering="crispEdges" aria-hidden="true">';
  [[0, 10, 40, 4], [36, 12, 4, 10], [38, 20, 36, 4], [70, 22, 4, 10], [72, 30, 30, 4], [96, 32, 4, 8], [98, 38, 26, 4], [20, 12, 4, 16], [22, 26, 14, 4], [86, 12, 4, 20], [88, 10, 20, 4]].forEach(
    ([x, y, w, h]) => (g += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#3a1f2c"/>`)
  );
  [[10, 4], [30, 24], [48, 12], [60, 26], [80, 36], [104, 4], [110, 32], [122, 44], [92, 22], [16, 30], [66, 10]].forEach(([x, y], k) => {
    const c = k % 3 ? '#f7a8b8' : '#f4f4f4';
    g += `<rect x="${x}" y="${y - 4}" width="4" height="4" fill="${c}"/><rect x="${x - 4}" y="${y}" width="4" height="4" fill="${c}"/><rect x="${x + 4}" y="${y}" width="4" height="4" fill="${c}"/><rect x="${x}" y="${y + 4}" width="4" height="4" fill="${c}"/><rect x="${x}" y="${y}" width="4" height="4" fill="#ffcd75"/>`;
  });
  $('#blossom').innerHTML = `${g}</svg>`;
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
$('#hat-btn').addEventListener('click', () => {
  SFX.click();
  setHats(!hatsOpen);
});
$('#lang-btn').addEventListener('click', () => {
  SFX.click();
  setLang(I.lang === 'vi' ? 'en' : 'vi');
});
$('#opts-btn').addEventListener('click', () => {
  SFX.click();
  document.body.classList.toggle('opts-open');
});
$('#opts-close').addEventListener('click', () => document.body.classList.remove('opts-open'));
$('#join-btn').addEventListener('click', onJoinBtn);
$('#help').addEventListener('click', e => e.target === e.currentTarget && setHelp(false));
$('#hats').addEventListener('click', e => e.target === e.currentTarget && setHats(false));
$('#board').addEventListener('click', e => e.target === e.currentTarget && A.on && skipAnim());
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    setHelp(false);
    setHats(false);
    document.body.classList.remove('opts-open');
    if (sel.cell >= 0 && !sel.sent) {
      sel = { cell: -1, n: -1, sent: 0 };
      render();
    }
  }
  if (e.target.closest && e.target.closest('input, textarea')) return;
  if (sel.cell >= 0 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
    e.preventDefault();
    sendMove(e.key === 'ArrowLeft' ? -1 : 1);
  }
});

function tick() {
  ownerTick();
  updateClocks();
  if (sel.sent && Date.now() - sel.sent > 4000) {
    sel = { cell: -1, n: -1, sent: 0 };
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
  B.flip = null;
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
  const m = ss.displayMode === 'MINIMIZED';
  document.body.classList.toggle('mini', m);
  sound.mute(m);
  if (music) music.mute(m);
  if (m) {
    setHelp(false);
    setHats(false);
    skipAnim();
  }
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
  window.__oaq = {
    get S() {
      return S;
    },
    get O() {
      return O;
    },
    get A() {
      return A;
    },
    get sel() {
      return sel;
    },
    amHost,
    mySeat,
    tapCell,
    sendMove,
    skipAnim,
    PROG,
  };

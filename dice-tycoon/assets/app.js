// Dice Tycoon — a Free4Talk External App: a property board game for 2–4 players.
// The OWNER's browser runs the game: it rolls the dice, checks every request, moves money
// and broadcasts the whole public STATE (nothing here is secret). Everyone else sends
// requests (ROLL, BUY, BUILD…) and draws what the STATE says, animating tokens tile by tile.

const f4t = window.Free4Talk();
const K = window.F4TKit;
const B = window.CTP_BOARD;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.CTP_I18N, 'ctp-lang');
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;
const SFX = window.CTP_SOUND;
const LK = window.CTP_LOOKS;

const GAME_ID = 'dice-tycoon';
const GAME_NAME = 'Dice Tycoon';
const MAX_SEATS = 4;
const TIMES = [20, 40, 0]; // seconds per decision, 0 = no limit
const LENS = [0, 20, 30, 45]; // game length in minutes, 0 = until one player is left
const RULES_V = 2; // v2.0 rules: build with 2 plots of a group, 30-minute games by default
const GOALS = [0, 3000, 5000, 10000]; // total assets to win (millions), 0 = no wealth goal
const COLOR_KEYS = ['w.red', 'w.blue', 'w.green', 'w.yellow'];
const SLACK_MS = 3000; // extra time for dice and walking animations
const ROLL_MS = 1500; // dice tumble, keep in step with .diewrap.roll in style.css
const CELL = 60;
const STEP = 64;

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | OVER
  gid: 0,
  order: [], // everyone in the room, in seat order
  watch: {}, // id -> 1 for people who only watch
  seats: [], // { id, money, pos, jail, out, jp }
  own: {}, // tile -> seat
  lvl: {}, // tile -> 0..5 (5 = hotel)
  mort: {}, // tile -> 1
  pot: 0, // taxes and fines wait on the Park tile for whoever stops there
  turn: 0,
  step: '', // ROLL | JAIL | BUY | END | DEBT
  dice: [3, 4],
  rn: 0, // roll counter
  dbl: 0,
  buy: -1,
  card: null, // { n, seat, ev }
  route: { n: 0, seat: -1, legs: [] }, // this turn's path: [tile, 'walk' | 'fly' | 'wheel', ev?]
  feed: [],
  fq: 0,
  rank: [], // seats in the order they went out
  result: [], // final order of seats, winner first
  look: {}, // id -> outfit from the player's wardrobe
  settings: { time: 40, len: 30, goal: 0 },
};
const D = { deadline: 0, endAt: 0 };

const mySeat = () => S.seats.findIndex(p => p.id === ss.me.id);
// Game values are in millions: 200 shows as "200M", 1520 as "1.52B" (Vietnamese: "1,52B").
function fmtNum(n) {
  const v = Math.abs(Math.round(n));
  const vi = I.lang === 'vi';
  let t;
  if (v < 1000) t = `${v}M`;
  else {
    const b = String(+(v / 1000).toFixed(3));
    t = `${vi ? b.replace('.', ',') : b}B`;
  }
  return (n < 0 ? '-' : '') + t;
}
const money = n => fmtNum(n);

// ---------------------------------------------------------------- rules shared by owner and client
function groupInfo(i) {
  const t = B.TILES[i];
  const g = B.groupTiles(t.g);
  const o = S.own[i];
  const mine = o == null ? [] : g.filter(j => S.own[j] === o);
  return {
    t,
    g,
    full: o != null && mine.length === g.length,
    count: mine.length,
    // houses and mortgages that matter are the owner's own plots in this group
    lvls: mine.map(j => S.lvl[j] || 0),
    anyMort: mine.some(j => S.mort[j]),
  };
}
// How many houses plot i may get: 2 on any plot, 3 with 2 plots of its group, a hotel (5) with all of it.
function buildCap(i) {
  const { full, count } = groupInfo(i);
  return full ? 5 : count >= 2 ? 3 : 2;
}
// Houses go up only on the plot you just stopped on (this turn, before rolling on).
function standingOn(si, i) {
  return S.seats[si].pos === i && (S.step === 'END' || (S.step === 'ROLL' && S.dbl > 0));
}
function rentNow(i) {
  const { full } = groupInfo(i);
  return B.rentOf(i, S.lvl[i] || 0, full);
}
// Can seat si do kind (BUILD / SELL / MORT / UNMORT) on tile i right now?
function canManage(si, kind, i) {
  if (S.phase !== 'PLAY' || si < 0 || si !== S.turn) return false;
  if (!['ROLL', 'JAIL', 'BUY', 'END', 'DEBT'].includes(S.step)) return false;
  if (!B.isProp(i) || S.own[i] !== si) return false;
  const p = S.seats[si];
  const { t, lvls, anyMort } = groupInfo(i);
  const lv = S.lvl[i] || 0;
  if (kind === 'BUILD') return standingOn(si, i) && !anyMort && lv < buildCap(i) && p.money >= t.house;
  if (kind === 'SELL') return lv > 0;
  if (kind === 'MORT') return !S.mort[i] && lvls.every(x => x === 0);
  if (kind === 'UNMORT') return !!S.mort[i] && S.step !== 'DEBT' && p.money >= B.unmortgageCost(i);
  if (kind === 'SELLP') return lvls.every(x => x === 0);
  return false;
}
// Why BUILD on tile i is blocked right now (null when allowed or nothing to explain).
function buildWhy(si, i) {
  if (S.phase !== 'PLAY' || si < 0 || si !== S.turn || !B.isProp(i) || S.own[i] !== si) return null;
  if (canManage(si, 'BUILD', i)) return null;
  const p = S.seats[si];
  const { t, full, count, anyMort } = groupInfo(i);
  const lv = S.lvl[i] || 0;
  if (S.step === 'DEBT') return { k: 'pop.whyDebt' };
  if (lv >= 5) return null;
  if (lv >= buildCap(i)) return { k: !full && count < 2 && B.groupTiles(t.g).length > 2 ? 'pop.needTwo' : 'pop.needFull' };
  if (!standingOn(si, i)) return { k: 'pop.needStand' };
  if (anyMort) return { k: 'pop.whyMort' };
  if (lv >= 5) return null;
  if (p.money < t.house) return { k: 'pop.whyMoney', p: { price: fmtNum(t.house) } };
  return null;
}
// Can seat si buy plot i from its current owner right now?
function canBuyout(si, i) {
  if (S.phase !== 'PLAY' || si < 0 || si !== S.turn) return false;
  if (!['ROLL', 'JAIL', 'END'].includes(S.step)) return false;
  if (!B.isProp(i)) return false;
  const o = S.own[i];
  if (o == null || o === si || S.seats[o].out || S.mort[i]) return false;
  return S.seats[si].money >= B.buyoutCost(i, S.lvl[i] || 0);
}
function raiseable(si) {
  let v = 0;
  Object.keys(S.own).forEach(k => {
    const i = +k;
    if (S.own[i] !== si) return;
    if (S.mort[i]) v += Math.max(0, B.sellValue(i) - B.unmortgageCost(i));
    else v += ((S.lvl[i] || 0) * B.TILES[i].house) / 2 + B.sellValue(i);
  });
  return v;
}
function assets(si) {
  const p = S.seats[si];
  if (!p || p.out) return 0;
  let v = p.money;
  Object.keys(S.own).forEach(k => {
    const i = +k;
    if (S.own[i] !== si) return;
    v += S.mort[i] ? B.mortgageValue(i) : B.TILES[i].price;
    v += (S.lvl[i] || 0) * B.TILES[i].house;
  });
  return v;
}

// ---------------------------------------------------------------- network
const O = { deadline: 0, endAt: 0, deck: [], debtTo: null, again: false, lastReact: {} };

function remTimes() {
  const now = Date.now();
  return { d: O.deadline ? Math.max(0, O.deadline - now) : 0, e: O.endAt ? Math.max(0, O.endAt - now) : 0 };
}
function push() {
  const tm = remTimes();
  ss.broadcast({ t: 'STATE', s: S, tm });
  applyState(JSON.parse(JSON.stringify(S)), tm);
}
function syncTo(id) {
  if (id && id !== ss.me.id) ss.send(id, { t: 'STATE', s: S, tm: remTimes() });
}
function toOwner(d) {
  if (ss.isOwner()) onOwner(ss.me.id, d);
  else ss.send(ss.ownerId(), d);
}

// ---------------------------------------------------------------- owner (game server)
function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem('ctp-settings') || 'null');
    if (s && typeof s === 'object') {
      if (TIMES.includes(s.time)) S.settings.time = s.time;
      // settings saved before the v2.0 rules keep their time and goal, not the endless length
      if (s.rv === RULES_V && LENS.includes(s.len)) S.settings.len = s.len;
      if (GOALS.includes(s.goal)) S.settings.goal = s.goal;
    }
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem('ctp-settings', JSON.stringify({ ...S.settings, rv: RULES_V }));
  } catch (err) {
    /* storage blocked */
  }
}
function ownerSyncOrder() {
  const ids = ss.allIds();
  let changed = false;
  ids.forEach(id => {
    if (!S.order.includes(id)) {
      S.order.push(id);
      changed = true;
    }
  });
  const keep = S.order.filter(id => ids.includes(id));
  if (keep.length !== S.order.length) {
    S.order = keep;
    changed = true;
  }
  Object.keys(S.watch).forEach(id => !ids.includes(id) && delete S.watch[id]);
  if (S.phase === 'LOBBY') Object.keys(S.look).forEach(id => !ids.includes(id) && delete S.look[id]);
  return changed;
}
const lobbyPlayers = () => S.order.filter(id => !S.watch[id]).slice(0, MAX_SEATS);

function log(k, p = {}) {
  S.feed.push({ k, p });
  if (S.feed.length > 6) S.feed.shift();
  S.fq++;
}
// how long screens need to replay the current route (walk, flights, wheel), added once to the timer
function routeMs() {
  if (O.routeCounted === S.route.n) return 0;
  O.routeCounted = S.route.n;
  let at = S.seats[S.route.seat] ? S.route.from : 0;
  let ms = ROLL_MS + DEST_LEAD;
  S.route.legs.forEach(([tile, how]) => {
    const dist = (tile - at + 40) % 40;
    if (how === 'wheel') ms += 5500;
    else if (how === 'fly' || dist > 12) ms += 1000;
    else ms += dist * 300;
    at = tile;
  });
  return ms;
}
function setStep(step) {
  S.step = step;
  O.deadline = S.settings.time ? Date.now() + S.settings.time * 1000 + SLACK_MS + routeMs() : 0;
}
const rollDie = () => 1 + Math.floor(Math.random() * 6);
const alive = () => S.seats.filter(p => !p.out);

function startGame() {
  ownerSyncOrder();
  const ids = lobbyPlayers();
  if (ids.length < 2) return;
  S.gid = (Math.random() * 1e9) | 0;
  S.seats = ids.map(id => ({ id, money: B.START_MONEY, pos: 0, jail: 0, out: false, jp: 0 }));
  S.own = {};
  S.lvl = {};
  S.mort = {};
  S.pot = 0;
  S.turn = 0;
  S.dbl = 0;
  S.buy = -1;
  S.card = null;
  S.route = { n: 0, seat: -1, legs: [] };
  S.feed = [];
  S.rank = [];
  S.result = [];
  S.phase = 'PLAY';
  O.endAt = S.settings.len ? Date.now() + S.settings.len * 60000 : 0;
  log('log.start');
  beginTurn();
}
function beginTurn() {
  const p = S.seats[S.turn];
  S.dbl = 0;
  S.buy = -1;
  setStep(p.jail ? 'JAIL' : 'ROLL');
  push();
}
function nextTurn() {
  if (S.phase !== 'PLAY') return push();
  const n = S.seats.length;
  let t = S.turn;
  for (let k = 0; k < n; k++) {
    t = (t + 1) % n;
    if (!S.seats[t].out) break;
  }
  S.turn = t;
  beginTurn();
}
function endGame(win = -1) {
  if (S.phase !== 'PLAY') return;
  const live = S.seats.map((p, i) => i).filter(i => !S.seats[i].out);
  live.sort((a, b) => (a === win ? -1 : b === win ? 1 : assets(b) - assets(a)));
  S.result = live.concat(S.rank.slice().reverse());
  S.final = S.seats.map((p, i) => assets(i));
  S.phase = 'OVER';
  S.step = '';
  O.deadline = 0;
  O.endAt = 0;
  push();
}
// A wealth goal or a full hotel group (3+ plots) wins the game on the spot.
function winNow() {
  if (S.settings.goal) {
    const w = S.seats.findIndex((p, i) => !p.out && assets(i) >= S.settings.goal);
    if (w >= 0) return w;
  }
  return S.seats.findIndex((p, si) => !p.out && B.GROUPS.some((g, gi) => {
    const tiles = B.groupTiles(gi);
    return tiles.length >= 3 && tiles.every(i => S.own[i] === si && !S.mort[i] && (S.lvl[i] || 0) >= 5);
  }));
}

// every move is also written into S.route so each screen can replay it in order
function leg(si, tile, how, ev) {
  if (S.route.seat === si) S.route.legs.push(ev == null ? [tile, how] : [tile, how, ev]);
}
function move(si, n) {
  const p = S.seats[si];
  if (p.pos + n >= 40) {
    p.money += B.GO_BONUS;
    log('log.salary', { a: si, amt: B.GO_BONUS });
  }
  p.pos = (p.pos + n) % 40;
  leg(si, p.pos, 'walk');
}
const moveTo = (si, to) => move(si, (to - S.seats[si].pos + 40) % 40);
function sendJail(si) {
  const p = S.seats[si];
  p.pos = B.JAIL_TILE;
  leg(si, p.pos, 'fly');
  p.jail = 1;
  p.jp++;
  S.dbl = 0;
  O.again = false;
  log('log.jail', { a: si });
}
function charge(si, amt, to, key) {
  const p = S.seats[si];
  p.money -= amt;
  if (to != null) S.seats[to].money += amt;
  else S.pot += amt;
  if (key) log(key, { a: si, b: to, amt });
  if (p.money < 0 && si === S.turn) O.debtTo = to;
}

function doRoll() {
  const a = rollDie();
  const b = rollDie();
  S.dice = [a, b];
  S.rn++;
  const si = S.turn;
  S.route = { n: S.route.n + 1, seat: si, from: S.seats[si].pos, legs: [] };
  const p = S.seats[si];
  const dbl = a === b;
  O.debtTo = null;
  if (S.step === 'JAIL') {
    O.again = false;
    if (dbl) {
      p.jail = 0;
      log('log.jailout', { a: si });
    } else if (p.jail >= 3) {
      p.jail = 0;
      charge(si, B.JAIL_FEE, null, 'log.jailpay');
    } else {
      p.jail++;
      log('log.jailstay', { a: si });
      setStep('END');
      return push();
    }
    move(si, a + b);
    return land(si);
  }
  O.again = dbl;
  if (dbl) {
    S.dbl++;
    if (S.dbl >= 3) {
      log('log.dbl3', { a: si });
      sendJail(si);
      setStep('END');
      return push();
    }
  }
  move(si, a + b);
  land(si);
}

function land(si) {
  const p = S.seats[si];
  const t = B.TILES[p.pos];
  if (t.k === 'prop') {
    const o = S.own[p.pos];
    if (o == null) {
      S.buy = p.pos;
      setStep('BUY');
      return push();
    }
    if (o !== si && !S.mort[p.pos] && !S.seats[o].out) charge(si, rentNow(p.pos), o, 'log.rent');
  } else if (t.k === 'tax') charge(si, t.amt, null, 'log.tax');
  else if (t.k === 'park' && S.pot > 0) {
    p.money += S.pot;
    log('log.pot', { a: si, amt: S.pot });
    S.pot = 0;
  }
  else if (t.k === 'evt') return drawCard(si);
  else if (t.k === 'goto') sendJail(si);
  settle();
}

function drawCard(si) {
  // the Lucky Wheel: every slice has the same chance on every spin
  const ei = Math.floor(Math.random() * B.EVENTS.length);
  const ev = B.EVENTS[ei];
  const p = S.seats[si];
  S.card = { n: (S.card ? S.card.n : 0) + 1, seat: si, ev: ei };
  leg(si, p.pos, 'wheel', ei);
  log('log.evt', { a: si });
  if (ev.t === 'bank+') p.money += ev.amt;
  else if (ev.t === 'bank-') charge(si, ev.amt, null, null);
  else if (ev.t === 'go') moveTo(si, B.GO_TILE);
  else if (ev.t === 'jail') sendJail(si);
  else if (ev.t === 'move') {
    moveTo(si, ev.to);
    return land(si);
  } else if (ev.t === 'all+' || ev.t === 'all-') {
    // only players still in the game take part, and nobody pays more cash than they hold
    // (a gift from the wheel never forces anyone to sell houses or go bankrupt)
    const others = S.seats.map((o, oi) => oi).filter(oi => oi !== si && !S.seats[oi].out);
    let tot = 0;
    if (ev.t === 'all+') {
      others.forEach(oi => {
        const pay = Math.min(ev.amt, Math.max(0, S.seats[oi].money));
        S.seats[oi].money -= pay;
        tot += pay;
      });
      p.money += tot;
    } else if (others.length) {
      const each = Math.min(ev.amt, Math.floor(Math.max(0, p.money) / others.length));
      others.forEach(oi => (S.seats[oi].money += each));
      tot = each * others.length;
      p.money -= tot;
    }
    S.card.k = others.length;
    S.card.tot = tot;
  }
  settle();
}

// After landing: pay what is owed, then roll again (doubles) or end the turn.
function settle() {
  if (S.phase !== 'PLAY') return;
  const si = S.turn;
  const p = S.seats[si];
  if (p.money < 0) {
    if (p.money + raiseable(si) < 0) {
      bankrupt(si, O.debtTo);
      return S.phase === 'PLAY' ? nextTurn() : undefined;
    }
    setStep('DEBT');
    return push();
  }
  afterLand();
}
function afterLand() {
  if (S.phase !== 'PLAY') return;
  const p = S.seats[S.turn];
  S.buy = -1;
  if (p.out) return nextTurn();
  setStep(O.again && !p.jail ? 'ROLL' : 'END');
  push();
}

// Sell houses and mortgage plots until the money is back to zero; bankrupt if that is not enough.
function autoRaise(si, to) {
  const p = S.seats[si];
  const mine = () => Object.keys(S.own).map(Number).filter(i => S.own[i] === si);
  let guard = 200;
  while (p.money < 0 && guard-- > 0) {
    const built = mine().filter(i => (S.lvl[i] || 0) > 0);
    if (built.length) {
      built.sort((a, b) => (S.lvl[b] || 0) - (S.lvl[a] || 0));
      const i = built[0];
      S.lvl[i]--;
      p.money += B.TILES[i].house / 2;
      continue;
    }
    const free = mine().filter(i => !S.mort[i]);
    if (!free.length) {
      const m = mine();
      if (!m.length) break;
      const i = m[0];
      p.money += Math.max(0, B.sellValue(i) - B.unmortgageCost(i));
      delete S.mort[i];
      delete S.own[i];
      continue;
    }
    free.sort((a, b) => B.TILES[a].price - B.TILES[b].price);
    S.mort[free[0]] = 1;
    p.money += B.mortgageValue(free[0]);
  }
  if (p.money < 0) {
    bankrupt(si, to);
    return false;
  }
  return true;
}

function bankrupt(si, to) {
  const p = S.seats[si];
  if (p.out) return;
  let houses = 0;
  Object.keys(S.own)
    .map(Number)
    .filter(i => S.own[i] === si)
    .forEach(i => {
      houses += ((S.lvl[i] || 0) * B.TILES[i].house) / 2;
      delete S.lvl[i];
      if (to != null && !S.seats[to].out) S.own[i] = to;
      else {
        delete S.own[i];
        delete S.mort[i];
      }
    });
  // The creditor was already paid in full: take back what the debtor never had.
  if (to != null && !S.seats[to].out) S.seats[to].money += Math.min(0, p.money + houses);
  p.money = 0;
  p.out = true;
  p.jail = 0;
  S.rank.push(si);
  log('log.bankrupt', { a: si });
  if (alive().length <= 1) endGame();
}

function manage(si, kind, i) {
  if (!canManage(si, kind, i)) return;
  const p = S.seats[si];
  const t = B.TILES[i];
  const lv = S.lvl[i] || 0;
  if (kind === 'BUILD') {
    p.money -= t.house;
    S.lvl[i] = lv + 1;
    log(lv + 1 === 5 ? 'log.hotel' : 'log.build', { a: si, tile: i });
  } else if (kind === 'SELL') {
    S.lvl[i] = lv - 1;
    p.money += t.house / 2;
    log('log.sell', { a: si, tile: i });
  } else if (kind === 'MORT') {
    S.mort[i] = 1;
    p.money += B.mortgageValue(i);
    log('log.mort', { a: si, tile: i });
  } else if (kind === 'UNMORT') {
    delete S.mort[i];
    p.money -= B.unmortgageCost(i);
    log('log.unmort', { a: si, tile: i });
  } else if (kind === 'SELLP') {
    p.money += S.mort[i] ? B.sellValue(i) - B.unmortgageCost(i) : B.sellValue(i);
    delete S.mort[i];
    delete S.own[i];
    delete S.lvl[i];
    log('log.sellp', { a: si, tile: i });
  }
  if (S.step === 'DEBT' && p.money >= 0) return afterLand();
  push();
}
// Buy a plot from another player: they get the money, the plot (and its houses) changes hands.
function buyout(si, i) {
  if (!canBuyout(si, i)) return;
  const o = S.own[i];
  const cost = B.buyoutCost(i, S.lvl[i] || 0);
  S.seats[si].money -= cost;
  S.seats[o].money += cost;
  S.own[i] = si;
  log('log.buyout', { a: si, b: o, tile: i, amt: cost });
  push();
}

function onLeave() {
  if (S.phase === 'PLAY') {
    const ids = ss.allIds();
    const wasTurn = S.seats[S.turn] && S.seats[S.turn].id;
    S.seats.forEach((p, si) => {
      if (p.out || ids.includes(p.id)) return;
      log('log.left', { a: si });
      bankrupt(si, null);
    });
    if (S.phase === 'PLAY' && S.seats[S.turn].out && S.seats[S.turn].id === wasTurn) return nextTurn();
  }
  ownerSyncOrder();
  push();
}

function ownerTick() {
  if (!ss.isOwner() || S.phase !== 'PLAY') return;
  const now = Date.now();
  if (O.endAt && now >= O.endAt) return endGame();
  const ww = winNow();
  if (ww >= 0) return endGame(ww);
  if (!O.deadline || now < O.deadline) return;
  const si = S.turn;
  log('log.timeout', { a: si });
  if (S.step === 'ROLL' || S.step === 'JAIL') doRoll();
  else if (S.step === 'BUY') afterLand();
  else if (S.step === 'END') nextTurn();
  else if (S.step === 'DEBT') {
    if (autoRaise(si, O.debtTo)) afterLand();
    else if (S.phase === 'PLAY') nextTurn();
  } else O.deadline = 0;
}

function onOwner(from, d) {
  const host = from === ss.me.id;
  switch (d.t) {
    case 'HELLO':
      ownerSyncOrder();
      if (!S.order.includes(from)) S.order.push(from);
      if (d.watch) S.watch[from] = 1;
      else delete S.watch[from];
      if (d.look) S.look[from] = LK.clean(d.look);
      return push();
    case 'LOOK':
      S.look[from] = LK.clean(d.look);
      return push();
    case 'WATCH':
      if (d.on) S.watch[from] = 1;
      else delete S.watch[from];
      return push();
    case 'SET':
      if (!host || S.phase === 'PLAY') return;
      if (TIMES.includes(d.time)) S.settings.time = d.time;
      if (LENS.includes(d.len)) S.settings.len = d.len;
      if (GOALS.includes(d.goal)) S.settings.goal = d.goal;
      saveOwner();
      return push();
    case 'SHUFFLE':
      if (!host || S.phase !== 'LOBBY') return;
      ownerSyncOrder();
      K.shuffle(S.order);
      return push();
    case 'START':
      if (!host || S.phase === 'PLAY') return;
      return startGame();
    case 'REACT': {
      // anyone in the room, any phase; a short gap per person so nobody floods the board
      if (!REACTS.includes(d.e) || !S.order.includes(from)) return;
      const now = Date.now();
      if (now - (O.lastReact[from] || 0) < REACT_GAP_MS - 150) return;
      O.lastReact[from] = now;
      ss.broadcast({ t: 'REACT', e: d.e, who: from });
      return showReact(from, d.e);
    }
    case 'LOBBY':
      if (!host || S.phase !== 'OVER') return;
      S.phase = 'LOBBY';
      S.seats = [];
      ownerSyncOrder();
      return push();
    default:
      break;
  }
  if (S.phase !== 'PLAY') return;
  const si = S.seats.findIndex(p => p.id === from);
  if (si < 0 || S.seats[si].out) return;
  const p = S.seats[si];
  const mine = si === S.turn;
  switch (d.t) {
    case 'ROLL':
      if (mine && S.step === 'ROLL') doRoll();
      break;
    case 'JROLL':
      if (mine && S.step === 'JAIL') doRoll();
      break;
    case 'JPAY':
      if (mine && S.step === 'JAIL' && p.money >= B.JAIL_FEE) {
        p.money -= B.JAIL_FEE;
        p.jail = 0;
        log('log.jailpay', { a: si, amt: B.JAIL_FEE });
        setStep('ROLL');
        push();
      }
      break;
    case 'BUY': {
      const i = S.buy;
      if (!mine || S.step !== 'BUY' || i < 0 || S.own[i] != null || p.money < B.TILES[i].price) break;
      p.money -= B.TILES[i].price;
      S.own[i] = si;
      log('log.buy', { a: si, tile: i, amt: B.TILES[i].price });
      afterLand();
      break;
    }
    case 'SKIP':
      if (mine && S.step === 'BUY') afterLand();
      break;
    case 'END':
      if (mine && S.step === 'END') nextTurn();
      break;
    case 'BUILD':
      if (Number.isInteger(d.i) && d.i >= 0 && d.i < 40) {
        const n = Math.min(5, Math.max(1, Number(d.n) | 0 || 1));
        for (let k = 0; k < n && canManage(si, 'BUILD', d.i); k++) manage(si, 'BUILD', d.i);
      }
      break;
    case 'SELL':
    case 'MORT':
    case 'UNMORT':
    case 'SELLP':
      if (Number.isInteger(d.i) && d.i >= 0 && d.i < 40) manage(si, d.t, d.i);
      break;
    case 'BUYOUT':
      if (Number.isInteger(d.i) && d.i >= 0 && d.i < 40) buyout(si, d.i);
      break;
    case 'GIVEUP':
      if (mine && S.step === 'DEBT') {
        bankrupt(si, O.debtTo);
        if (S.phase === 'PLAY') nextTurn();
      }
      break;
    default:
      break;
  }
}

// ---------------------------------------------------------------- client
let prev = null;
const A = { tokens: [], disp: [], rollUntil: 0, walkAt: 0, holdUntil: 0, nextStep: 0, plan: {}, fxQ: [] };
let tileOpen = -1;
const keysR = {};

function applyState(s, tm) {
  const old = S;
  S = s;
  const now = Date.now();
  D.deadline = tm && tm.d ? now + tm.d : 0;
  D.endAt = tm && tm.e ? now + tm.e : 0;
  const fresh = !prev || prev.gid !== S.gid;
  if (!fresh && S.rn !== prev.rn) {
    A.rollUntil = now + ROLL_MS;
    // the dice settle, the goal tile lights up, then the figure walks there
    A.walkAt = now + ROLL_MS + DEST_LEAD;
    A.destAt = now + ROLL_MS;
    SFX.dice();
  }
  // replay this turn's path (walk, wheel, fly) in order; later pushes of the same route only add legs
  const r = S.route;
  if (!fresh && r && r.seat >= 0) {
    const cur = A.plan[r.seat];
    if (!cur || cur.n !== r.n) A.plan[r.seat] = { n: r.n, legs: r.legs.slice(), i: 0 };
    else if (r.legs.length > cur.legs.length) cur.legs = r.legs.slice();
  }
  if (fresh) A.plan = {};
  if (prev && prev.phase === 'PLAY' && S.phase === 'OVER') {
    const w = S.result[0];
    if (mySeat() >= 0) {
      record('games');
      if (S.seats[w] && S.seats[w].id === ss.me.id) record('wins');
    }
    if (S.seats[w] && S.seats[w].id === ss.me.id) {
      SFX.win();
      K.confetti(80);
    } else SFX.win();
  }
  if (!fresh && prev && prev.phase === 'PLAY' && S.phase !== 'LOBBY') A.fxQ.push(...diffFx(prev, S));
  if (fresh && S.phase === 'PLAY') A.fxQ.push(() => fxTurn(S.turn));
  prev = JSON.parse(JSON.stringify(S));
  syncTokens(fresh);
  render();
  return old;
}

function onClient(from, d) {
  if (d.t === 'REACT') {
    if (from === ss.ownerId() && !ss.isOwner()) showReact(d.who, d.e);
    return;
  }
  if (d.t === 'STATE') {
    if (from !== ss.ownerId() && from !== ss.me.id) return;
    if (ss.isOwner() && from !== ss.me.id) return;
    if (from === ss.me.id) return; // the owner already applied it in push()
    applyState(d.s, d.tm);
  }
}

// ---------------------------------------------------------------- 3D board
// The camera never moves, so a box that does not turn only shows its top, south and
// west faces. Leaving out north/east cuts ~40% of the 3D layers the browser draws.
// Boxes that spin (dice, pets, ducks, the wardrobe preview) pass full = true.
function box(w, d, h, cls, full = false) {
  const b = document.createElement('div');
  b.className = `box ${cls || ''}`;
  b.style.setProperty('--w', `${w}px`);
  b.style.setProperty('--d', `${d}px`);
  b.style.setProperty('--h', `${h}px`);
  b.innerHTML = full
    ? '<i class="f top"></i><i class="f north"></i><i class="f south"></i><i class="f west"></i><i class="f east"></i>'
    : '<i class="f top"></i><i class="f south"></i><i class="f west"></i>';
  return b;
}
const topOf = b => b.querySelector('.top');
function lift(z) {
  const w = el('div', 'lift');
  w.style.transform = `translateZ(${z}px)`;
  return w;
}
function tileRC(i) {
  if (i === 0) return [11, 11];
  if (i <= 10) return [11, 11 - i];
  if (i <= 19) return [11 - (i - 10), 1];
  if (i === 20) return [1, 1];
  if (i <= 29) return [1, 1 + (i - 20)];
  if (i === 30) return [1, 11];
  return [i - 29, 11];
}
function stripSide(i) {
  if (i >= 1 && i <= 9) return 's-bottom';
  if (i >= 11 && i <= 19) return 's-left';
  if (i >= 21 && i <= 29) return 's-top';
  return 's-right';
}
function bldSpot(side, w) {
  const c = 30 - w / 2;
  if (side === 's-bottom') return { x: c, y: 23 - w / 2 };
  if (side === 's-top') return { x: c, y: 37 - w / 2 };
  if (side === 's-left') return { x: 37 - w / 2, y: c };
  return { x: 23 - w / 2, y: c };
}
function diePips(n) {
  const P = {
    1: [[50, 50]],
    2: [[28, 28], [72, 72]],
    3: [[28, 28], [50, 50], [72, 72]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]],
    5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
    6: [[28, 28], [72, 28], [28, 50], [72, 50], [28, 72], [72, 72]],
  }[n] || [[50, 50]];
  return P.map(([x, y]) => `radial-gradient(circle at ${x}% ${y}%, #1a1c2c 0 3.4px, transparent 4.1px)`).join(',');
}

const T = []; // per tile: { box, top, name, lab, sub, side, bld, mark }
const DICE = [];
function buildBoard() {
  const board = $('#board');
  const base = box(780, 780, 12);
  base.id = 'base';
  base.style.cssText += 'left:-40px;top:-40px;transform:translateZ(-52px)';
  const slab = box(760, 760, 40);
  slab.id = 'slab';
  slab.style.cssText += 'left:-30px;top:-30px;transform:translateZ(-40px)';
  board.append(base, slab);

  const park = box(572, 572, 10, 'park');
  park.style.left = '64px';
  park.style.top = '64px';
  board.append(park);
  const ptop = topOf(park);
  const pond = el('div');
  pond.id = 'pond';
  ptop.append(el('div', 'road h'), el('div', 'road v'), pond);

  const plaza = box(200, 200, 8, 'plaza');
  plaza.style.left = '186px';
  plaza.style.top = '186px';
  ptop.append(plaza);
  const pltop = topOf(plaza);
  const title = el('div');
  title.id = 'plaza-title';
  title.append(rainbow('DICE'), rainbow('TYCOON'));
  pltop.append(title);
  const pad = el('div', 'dicepad');
  pad.append(el('div', 'dicetap'));
  pad.addEventListener('click', rollFromDice);
  pltop.append(pad);
  [[44, 118], [116, 118]].forEach(([x, y]) => {
    const wrap = el('div', 'diewrap');
    wrap.addEventListener('click', rollFromDice);
    wrap.style.left = `${x}px`;
    wrap.style.top = `${y}px`;
    const d = box(36, 36, 36, 'die', true);
    d.append(el('i', 'f bottom'));
    wrap.append(d);
    pltop.append(wrap);
    const faces = {};
    ['top', 'bottom', 'north', 'south', 'east', 'west'].forEach(k => (faces[k] = d.querySelector(`.${k}`)));
    DICE.push({ wrap, faces, k: DICE.length });
  });

  [[20, 150, 22], [150, 196, 18], [400, 186, 24], [530, 176, 18], [330, 522, 22], [384, 470, 16], [200, 508, 20], [150, 472, 16]].forEach(([x, y, h]) => {
    const t = el('div', 'tree');
    t.style.left = `${x}px`;
    t.style.top = `${y}px`;
    const sh = el('div', 'bsh');
    sh.style.cssText = 'left:3px;top:3px;width:18px;height:18px';
    const trunk = box(6, 6, 10, 'trunk');
    trunk.style.left = trunk.style.top = '6px';
    const cw = lift(10);
    cw.append(box(18, 18, h, 'crown'));
    t.append(sh, trunk, cw);
    ptop.append(t);
  });

  buildYard(ptop);

  for (let i = 0; i < 40; i++) {
    const [row, col] = tileRC(i);
    const t = B.TILES[i];
    const b = box(CELL, CELL, 8, 'tile');
    b.style.left = `${(col - 1) * STEP}px`;
    b.style.top = `${(row - 1) * STEP}px`;
    b.dataset.i = i;
    const top = topOf(b);
    const rec = { box: b, top, side: '', name: null, lab: null, sub: null, bld: el('div', 'lift'), mark: el('div', 'mortmark') };
    if (t.k === 'prop') {
      rec.side = stripSide(i);
      b.classList.add(rec.side, 'prop');
      b.style.setProperty('--gc', B.GROUPS[t.g].c);
      const strip = el('div', `strip ${rec.side}`);
      strip.style.setProperty('--gc', B.GROUPS[t.g].c);
      rec.name = el('div', 'tname');
      top.append(strip, rec.name, rec.mark);
      rec.mark.hidden = true;
    } else {
      b.classList.add(['go', 'jail', 'park', 'goto'].includes(t.k) ? 'corner' : 'special', t.k);
      rec.lab = el('div', 'clabel');
      rec.sub = el('div', 'csub');
      top.append(rec.lab, rec.sub);
    }
    top.append(rec.bld);
    b.addEventListener('click', () => {
      if (!B.isProp(i)) return;
      SFX.click();
      tileOpen = i;
      keysR.tile = '';
      render();
    });
    board.append(b);
    T.push(rec);
  }
  relabel();
}
// ---------------------------------------------------------------- the yard
// Flowers, lamps, ducks on the pond, pets that wander about, and one home lot
// per seat that grows with that player's wealth (hut → house → villa → tower).
const YARD = { lots: [], pets: [] };
const LOTS = [[448, 448], [40, 448], [40, 40], [448, 40]];
const PETS = [
  { kind: 'cat', fur: '#ef7d57', path: [[160, 150], [232, 160], [222, 60], [160, 36]] },
  { kind: 'dog', fur: '#a06030', path: [[330, 40], [420, 150], [330, 160], [345, 92]] },
  { kind: 'cat', fur: '#94b0c2', path: [[400, 330], [530, 350], [530, 412], [410, 424]] },
  { kind: 'dog', fur: '#f4f4f4', path: [[16, 318], [16, 432], [250, 434], [120, 434]] },
];
function part(parent, x, y, z, w, d, h, cls, vars, full = false) {
  const l = lift(z);
  const b = box(w, d, h, cls, full);
  b.style.left = `${x}px`;
  b.style.top = `${y}px`;
  if (vars) Object.entries(vars).forEach(([k, v]) => b.style.setProperty(k, v));
  l.append(b);
  parent.append(l);
  return b;
}
function makePet(p) {
  const wrap = el('div', `pet ${p.kind}`);
  const body = el('div', 'petbody');
  wrap.style.setProperty('--fur', p.fur);
  const dog = p.kind === 'dog';
  const L = dog ? 18 : 14;
  const W = dog ? 10 : 8;
  const legH = dog ? 6 : 5;
  // front and back legs as one block each: half the boxes, same look from the camera
  [[-L / 2 + 1, 0], [L / 2 - 4, 1]].forEach(([x, k]) => part(body, x, -W / 2 + 1, 0, 3, W - 2, legH, `pleg l${k}`, null, true));
  part(body, -L / 2, -W / 2, legH, L, W, dog ? 8 : 6, 'pfur', null, true);
  const hs = dog ? 10 : 9;
  part(body, L / 2 - 3, -hs / 2, legH + (dog ? 5 : 4), hs, hs, hs - 1, 'pfur phead', null, true);
  if (dog) {
    part(body, L / 2 + hs - 3, -2.5, legH + 6, 4, 5, 4, 'psnout', null, true);
    part(body, L / 2 - 1, -hs / 2 - 2, legH + 7, 4, 2, 6, 'pear', null, true);
    part(body, L / 2 - 1, hs / 2, legH + 7, 4, 2, 6, 'pear', null, true);
    part(body, -L / 2 - 4, -1, legH + 6, 5, 2, 2, 'pfur ptail', null, true);
  } else {
    part(body, L / 2 + 1, -hs / 2 + 1, legH + 12, 3, 3, 3, 'pfur pear', null, true);
    part(body, L / 2 + 1, hs / 2 - 4, legH + 12, 3, 3, 3, 'pfur pear', null, true);
    part(body, -L / 2 - 1, -1, legH + 5, 2, 2, 10, 'pfur ptail', null, true);
  }
  const sh = el('div', 'psh');
  wrap.append(sh, body);
  return wrap;
}
function buildYard(ptop) {
  // flower beds: one flat patch each (12 little boxes per bed were too heavy to draw)
  const COLS = ['#ff6b6b', '#ffcd75', '#f4f4f4', '#c792ff', '#73eff7', '#ef7d57'];
  [[60, 234], [410, 234], [470, 316], [330, 452], [210, 462], [100, 314], [236, 20], [20, 530]].forEach(([x, y], k) => {
    const bed = el('div', 'flowers');
    bed.style.left = `${x}px`;
    bed.style.top = `${y}px`;
    const dots = [];
    for (let n = 0; n < 6; n++) {
      const fx = (n % 3) * 11 + (n > 2 ? 5 : 0) + 3;
      const fy = (n > 2 ? 11 : 0) + 3;
      dots.push(`radial-gradient(circle at ${fx}px ${fy}px, ${COLS[(k + n) % COLS.length]} 0 3px, #1a1c2c 3.2px 4.2px, transparent 4.4px)`);
    }
    bed.style.backgroundImage = dots.join(',');
    ptop.append(bed);
  });
  // lamp posts at the plaza corners
  [[172, 172], [394, 172], [394, 394], [172, 394]].forEach(([x, y]) => {
    part(ptop, x, y, 0, 4, 4, 30, 'lamppole');
    part(ptop, x - 3, y - 3, 30, 10, 10, 6, 'lamp');
  });
  // ducks paddling round the pond
  [0, 1].forEach(k => {
    const d = el('div', `duck d${k}`);
    const b = el('div', 'petbody');
    part(b, -5, -3, 0, 10, 6, 4, 'dbody', null, true);
    part(b, 2, -2, 4, 5, 4, 5, 'dbody', null, true);
    part(b, 7, -1, 6, 3, 2, 2, 'beak', null, true);
    d.append(b);
    ptop.append(d);
  });
  // home lots
  LOTS.forEach(([x, y], k) => {
    const lot = el('div', 'lot');
    lot.style.left = `${x}px`;
    lot.style.top = `${y}px`;
    const pad = box(84, 84, 3, 'lotpad');
    const home = el('div', 'lift home');
    lot.append(pad, home);
    ptop.append(lot);
    YARD.lots.push({ lot, home, key: '' });
  });
  // pets
  PETS.forEach(p => {
    const w = makePet(p);
    ptop.append(w);
    const [x, y] = p.path[0];
    const pet = { p, w, at: 0, x, y, next: 0 };
    w.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    YARD.pets.push(pet);
  });
}
function homeLevel(si) {
  const v = assets(si);
  return v < 1100 ? 0 : v < 2000 ? 1 : v < 3200 ? 2 : 3;
}
function buildHome(home, lv, col) {
  home.replaceChildren();
  home.style.setProperty('--pc', col);
  const g = el('div', 'lift grow');
  home.append(g);
  // a flag post in the player's colour on every lot
  part(g, 6, 6, 3, 3, 3, 30, 'lamppole');
  part(g, 9, 6, 24, 12, 2, 8, 'hflag');
  if (lv < 0) {
    // bankrupt: a little pile of rubble
    [[30, 34, 8], [44, 30, 5], [38, 46, 6], [52, 44, 4]].forEach(([x, y, h]) => part(g, x, y, 3, 10, 10, h, 'rubble'));
    return;
  }
  if (lv === 0) {
    part(g, 30, 30, 3, 26, 22, 14, 'wall wood');
    part(g, 27, 27, 17, 32, 28, 5, 'roof');
  } else if (lv === 1) {
    part(g, 24, 26, 3, 38, 32, 22, 'wall');
    part(g, 21, 23, 25, 44, 38, 6, 'roof');
    part(g, 28, 29, 31, 30, 26, 6, 'roof');
    part(g, 50, 30, 31, 6, 6, 12, 'chimney');
    part(g, 66, 62, 3, 10, 8, 8, 'bush');
  } else if (lv === 2) {
    part(g, 16, 20, 3, 52, 40, 22, 'wall');
    part(g, 13, 17, 25, 58, 46, 5, 'roof');
    part(g, 24, 26, 30, 36, 28, 18, 'wall');
    part(g, 21, 23, 48, 42, 34, 6, 'roof');
    const pool = el('div', 'pool');
    g.append(pool);
    part(g, 62, 10, 3, 10, 10, 10, 'bush');
  } else {
    part(g, 22, 22, 3, 40, 40, 64, 'wall glass');
    part(g, 26, 26, 67, 32, 32, 10, 'wall glass');
    part(g, 30, 30, 77, 24, 24, 4, 'gold');
    part(g, 41, 41, 81, 2, 2, 16, 'lamppole');
    part(g, 66, 64, 3, 10, 10, 8, 'bush');
    part(g, 8, 62, 3, 10, 10, 8, 'bush');
  }
}
function renderPot() {
  const r = T[20];
  if (!r) return;
  const txt = S.phase === 'PLAY' && S.pot > 0 ? `💰 ${fmtNum(S.pot)}` : '';
  if (r.sub.dataset.pot !== txt) {
    r.sub.dataset.pot = txt;
    r.sub.replaceChildren(K.digits(txt));
    r.box.classList.toggle('potful', !!txt);
  }
}
function renderHomes() {
  YARD.lots.forEach((L, k) => {
    const p = S.phase !== 'LOBBY' ? S.seats[k] : null;
    let key = 'empty';
    if (p) key = p.out ? 'out' : `l${homeLevel(k)}`;
    if (L.key === key) return;
    const grew = L.key && key > L.key && key[0] === 'l' && L.key[0] === 'l';
    L.key = key;
    L.lot.classList.toggle('owned', !!p);
    L.lot.style.setProperty('--pc', B.PLAYER_COLORS[k]);
    if (!p) return L.home.replaceChildren();
    buildHome(L.home, p.out ? -1 : homeLevel(k), B.PLAYER_COLORS[k]);
    if (!reduced()) restart(L.home.firstElementChild, 'pop');
    if (grew) sparks(centerOf(L.lot), [B.PLAYER_COLORS[k], '#ffcd75', '#f4f4f4'], 12);
  });
}
// Slow machines: if the board draws under ~40 fps, switch to a still park
// (pets and ducks stop, the active token stops bobbing) so only real moves redraw.
const PERF = { checked: false, lite: false };
function checkPerf() {
  if (PERF.checked || S.phase !== 'PLAY') return;
  PERF.checked = true;
  let n = 0;
  const t0 = performance.now();
  const tick = () => {
    n++;
    if (performance.now() - t0 < 2500) return requestAnimationFrame(tick);
    const fps = (n * 1000) / (performance.now() - t0);
    if (fps < 45) {
      PERF.lite = true;
      document.body.classList.add('lite');
      if (fps < 28) document.body.classList.add('lite2');
    }
  };
  setTimeout(() => requestAnimationFrame(tick), 1500);
}
function tickPets() {
  checkPerf();
  // pets rest while dice roll or tokens move, so the busy moments get the whole frame budget
  if (reduced() || PERF.lite || A.busy) return;
  const now = Date.now();
  YARD.pets.forEach(pet => {
    if (now < pet.next) return;
    const path = pet.p.path;
    pet.at = (pet.at + 1) % path.length;
    const [x, y] = path[pet.at];
    const dist = Math.hypot(x - pet.x, y - pet.y);
    const ms = (dist / (pet.p.kind === 'dog' ? 34 : 24)) * 1000;
    const ang = (Math.atan2(y - pet.y, x - pet.x) * 180) / Math.PI;
    pet.w.style.setProperty('--ang', `${ang}deg`);
    pet.w.style.transitionDuration = `${ms}ms`;
    pet.w.style.transform = `translate3d(${x}px, ${y}px, 0)`;
    pet.w.classList.add('walk');
    clearTimeout(pet.stop);
    pet.stop = setTimeout(() => pet.w.classList.remove('walk'), ms);
    pet.x = x;
    pet.y = y;
    pet.next = now + ms + 800 + Math.random() * 2600;
  });
}

function relabel() {
  T.forEach((r, i) => {
    const t = B.TILES[i];
    if (t.k === 'prop') {
      r.name.textContent = B.tileName(i, I.lang);
      return;
    }
    const L = {
      go: [tr('t.go'), tr('t.go.sub', { amt: fmtNum(B.GO_BONUS) })],
      jail: [tr('t.jail'), tr('t.jail.sub')],
      park: [tr('t.park'), ''],
      goto: [tr('t.goto'), tr('t.goto.sub')],
      evt: [tr('t.evt'), tr('t.evt.sub')],
      tax: [tr('t.tax'), tr('t.tax.sub', { amt: fmtNum(t.amt || 0) })],
    }[t.k];
    r.lab.textContent = L[0];
    r.sub.textContent = L[1];
  });
}

// buildings, owner rims and mortgage marks
function renderTiles() {
  T.forEach((r, i) => {
    if (!B.isProp(i)) return;
    const o = S.phase === 'LOBBY' ? null : S.own[i];
    const lv = S.phase === 'LOBBY' ? 0 : S.lvl[i] || 0;
    const mort = S.phase !== 'LOBBY' && !!S.mort[i];
    const mono = o != null && groupInfo(i).full;
    const key = `${o}|${lv}|${mort}|${mono}`;
    if (r.key === key) return;
    const anim = r.key != null && r.o === o && o != null ? (lv > r.lv ? 'rise' : lv < r.lv ? 'drop' : '') : r.key != null && o != null && r.o !== o ? 'plant' : '';
    r.key = key;
    r.o = o;
    r.lv = lv;
    r.bld.className = 'lift';
    if (anim && !reduced()) {
      void r.bld.offsetWidth;
      r.bld.classList.add(anim);
    }
    r.box.classList.toggle('owned', o != null);
    r.box.classList.toggle('mono', mono);
    if (o != null) r.box.style.setProperty('--own', B.PLAYER_COLORS[o]);
    r.mark.hidden = !mort;
    r.bld.replaceChildren();
    if (o == null) return;
    // houses, hotel and flag all wear the owner's colour
    r.bld.style.setProperty('--pc', B.PLAYER_COLORS[o]);
    if (mono) r.bld.append(...monoCrown(r.side));
    if (lv === 0) {
      // a plot with no houses: a flag on a pole, planted in the middle of the plot
      const fs = bldSpot(r.side, 3);
      const pole = box(3, 3, 48, 'fpole');
      pole.style.left = `${fs.x}px`;
      pole.style.top = `${fs.y}px`;
      const cl = lift(29);
      const cloth = box(28, 3, 18, 'fcloth');
      cloth.style.left = `${fs.x + 3}px`;
      cloth.style.top = `${fs.y}px`;
      cl.append(cloth);
      const sh = el('div', 'bsh fsh');
      sh.style.cssText = `left:${fs.x + 2}px;top:${fs.y + 2}px;width:26px;height:5px`;
      r.bld.append(sh, pole, cl);
      return;
    }
    // one little house per level (easy to count), or one wide hotel, standing on the colour strip
    const hotel = lv >= 5;
    const n = hotel ? 1 : lv;
    const w = hotel ? 46 : [0, 24, 22, 16, 12.5][n];
    const h = hotel ? 30 : [0, 22, 21, 20, 19][n];
    houseRow(r.side, n, w, hotel ? 24 : 21, 1).forEach(([x, y, bw, bd]) => {
      const sh = el('div', 'bsh');
      sh.style.cssText = `left:${x + 3}px;top:${y + 3}px;width:${bw}px;height:${bd}px`;
      const b = box(bw, bd, h, hotel ? 'bld hotel' : 'bld house');
      b.style.left = `${x}px`;
      b.style.top = `${y}px`;
      if (hotel) topOf(b).append(el('b', 'hmark', 'H'));
      r.bld.append(sh, b);
    });
  });
}
// A gold block crown in the free corner of every plot of a monopoly (whole colour group, one owner).
function monoCrown(side) {
  const [x, y] = { 's-bottom': [37, 2], 's-top': [37, 37], 's-left': [37, 2], 's-right': [2, 2] }[side] || [2, 2];
  const out = [];
  const sh = el('div', 'bsh');
  sh.style.cssText = `left:${x + 3}px;top:${y + 3}px;width:21px;height:21px`;
  out.push(sh);
  const put = (w, d, h, cls, dx, dy, z) => {
    const b = box(w, d, h, cls);
    b.style.left = `${x + dx}px`;
    b.style.top = `${y + dy}px`;
    if (!z) return out.push(b);
    const l = lift(z);
    l.append(b);
    out.push(l);
  };
  put(21, 21, 9, 'mcrown', 0, 0, 0);
  [[0, 0], [15, 0], [0, 15], [15, 15], [7.5, 0], [0, 7.5]].forEach(([dx, dy]) => put(6, 6, 8, 'mcrown', dx, dy, 9));
  put(7, 1.4, 4.5, 'mgem', 7, 20.4, 2.5);
  put(1.4, 7, 4.5, 'mgem', -0.8, 7, 2.5);
  return out;
}
// n buildings of width w (along the strip) and depth d, centred on the tile's colour strip
function houseRow(side, n, w, d, gap) {
  const span = n * w + (n - 1) * gap;
  const start = 30 - span / 2;
  const across = { 's-bottom': 58 - d, 's-top': 2, 's-left': 2, 's-right': 58 - d }[side];
  const out = [];
  for (let k = 0; k < n; k++) {
    const along = start + k * (w + gap);
    if (side === 's-bottom' || side === 's-top') out.push([along, across, w, d]);
    else out.push([across, along, d, w]);
  }
  return out;
}

// ---------------------------------------------------------------- tokens
// Each player is a little block figure: legs, hips, a torso and arms, a smiling head and
// headwear, all built from the same 5-face boxes as the board. What it wears comes from
// the player's wardrobe (looks.js), sent to everyone in S.look.
const TOK_OFF = [[4, 6], [32, 6], [4, 32], [32, 32]];
const SHIRT_COLOR = {
  white: '#f4f4f4', black: '#333c57', suit: '#262a3f', gold: '#ffcd75', coat: '#c9a46a', pirate: '#f4f4f4',
  ninja: '#262a3f', robe: '#5d275d', santa: '#b13e53', armor: '#c2c3c7', astro: '#f4f4f4', robot: '#94b0c2',
};
const BACK_HAIR = ['hair', 14, 3, 6, 3, 0.5, 33];
// headwear, outfit extras and accessories as [class, w, d, h, x, y, z] boxes in figure units
// (head: x 4..16, y 1.5..11.5, z 28..39; the face is on the south side)
const HAT_PARTS = {
  hair: [['hair', 14, 12, 3, 3, 0.5, 39], BACK_HAIR],
  cap: [['hair', 14, 12, 2, 3, 0.5, 38], ['cap', 14, 12, 4, 3, 0.5, 39], ['cap', 10, 6, 1.5, 5, 11, 39]],
  helmet: [['helmet', 16, 14, 1.5, 2, -0.5, 38], ['helmet', 13, 11, 6, 3.5, 1, 39], ['helmet', 3, 11, 2, 9, 1, 45]],
  chef: [['chef', 13, 11, 9, 3.5, 1, 39], ['chef', 15, 13, 5, 2.5, 0, 47]],
  tophat: [['tophat', 17, 15, 1.5, 1.5, -1, 39], ['tophat', 11, 9, 11, 4.5, 2, 40.5], ['band', 11.4, 9.4, 2.5, 4.3, 1.8, 41.5]],
  crown: [['hair', 14, 12, 2, 3, 0.5, 38], ['crown', 14, 12, 3, 3, 0.5, 40], ['crown', 3, 3, 3, 3, 0.5, 43], ['crown', 3, 3, 3, 14, 0.5, 43], ['crown', 3, 3, 3, 3, 9.5, 43], ['crown', 3, 3, 3, 14, 9.5, 43], ['gem', 3, 1, 2, 8.5, 12.2, 41]],
  beanie: [BACK_HAIR, ['beanie', 14, 12, 5, 3, 0.5, 37], ['beanie2', 14.4, 12.4, 1.5, 2.8, 0.3, 37], ['pom', 4, 4, 3, 8, 4.5, 42]],
  cowboy: [BACK_HAIR, ['cowboy', 22, 20, 1.5, -1, -3.5, 38.5], ['cowboy', 12, 10, 6, 4, 1.5, 40], ['band2', 12.4, 10.4, 1.5, 3.8, 1.3, 40.5]],
  fedora: [BACK_HAIR, ['fedora', 18, 16, 1.5, 1, -1.5, 38.5], ['fedora', 12, 10, 5, 4, 1.5, 40], ['band', 12.4, 10.4, 1.5, 3.8, 1.3, 40.5]],
  pirate: [BACK_HAIR, ['pirate', 18, 14, 2, 1, -0.5, 38.5], ['pirate', 12, 10, 6, 4, 1.5, 40], ['skull', 4, 1, 3.5, 8, 11.4, 41.5]],
  wizard: [BACK_HAIR, ['wizard', 18, 16, 1.5, 1, -1.5, 38.5], ['wizard', 12, 10, 5, 4, 1.5, 40], ['wizard', 8, 7, 5, 6, 3, 45], ['wizard', 4, 4, 5, 8, 4.5, 50], ['star', 3, 1, 3, 6, 11.4, 41.5]],
  santa: [BACK_HAIR, ['santaw', 14.4, 12.4, 2.5, 2.8, 0.3, 38], ['santa', 12, 10, 5, 4, 1.5, 40.5], ['santa', 8, 7, 4, 6, 3, 45.5], ['pom', 4, 4, 4, 11, 5, 47.5]],
  nonla: [BACK_HAIR, ['nonla', 22, 20, 1.5, -1, -3.5, 39], ['nonla', 15, 13, 2, 2.5, 0, 40.5], ['nonla', 9, 8, 2, 5.5, 2.5, 42.5], ['nonla', 4, 4, 2, 8, 4.5, 44.5]],
  viking: [BACK_HAIR, ['viking', 14, 12, 5, 3, 0.5, 37], ['vband', 14.4, 12.4, 1.5, 2.8, 0.3, 37], ['horn', 3, 3, 4, 0, 5, 39], ['horn', 3, 3, 4, 17, 5, 39], ['horn', 2, 2, 3, -0.5, 5.5, 43], ['horn', 2, 2, 3, 18.5, 5.5, 43]],
  catears: [['hair', 14, 12, 3, 3, 0.5, 39], BACK_HAIR, ['ear', 4, 3, 4, 3.5, 4, 42], ['ear', 4, 3, 4, 12.5, 4, 42]],
  bunny: [['hair', 14, 12, 3, 3, 0.5, 39], BACK_HAIR, ['bunny', 3, 3, 11, 5, 4.5, 42], ['bunny', 3, 3, 11, 12, 4.5, 42]],
  headset: [['hair', 14, 12, 3, 3, 0.5, 39], BACK_HAIR, ['hs', 14.6, 3, 2, 2.7, 5, 41.5], ['hs', 2, 6, 6, 2, 3.5, 31], ['hs', 2, 6, 6, 16, 3.5, 31], ['mic', 5, 1.5, 1.5, 11.5, 10.5, 30]],
  flower: [['hair', 14, 12, 3, 3, 0.5, 39], BACK_HAIR, ['petal', 5, 5, 2, 12, 2, 41.5], ['pistil', 2, 2, 1, 13.5, 3.5, 43.2]],
  ninja: [['ninja', 14, 12, 3, 3, 0.5, 38.5], ['ninja', 14, 3, 11, 3, 0.5, 28], ['ninja', 1, 11, 11, 3, 1, 28], ['ninja', 12.6, 1, 5, 3.7, 11.4, 28], ['nband', 14.4, 12.4, 1.6, 2.8, 0.3, 36.5], ['nband', 2, 3, 6, 6, -2, 31]],
  knight: [['knight', 14, 12, 12, 3, 0.5, 27.5], ['plume', 3, 8, 7, 8.5, 2, 39.5]],
  astro: [['astro', 16, 14, 14, 2, -0.5, 27], ['astrotop', 6, 6, 1.5, 7, 3.5, 41]],
  robot: [['robot', 14, 12, 12, 3, 0.5, 27.5], ['ant', 1.5, 1.5, 4, 9.25, 5.75, 39.5], ['antb', 3, 3, 3, 8.5, 5, 43.5]],
};
const SHIRT_PARTS = {
  suit: [['tie', 3, 1, 9, 8.5, 10.6, 16]],
  hoodie: [['hood', 14, 3, 5, 3, 0, 24.5]],
  aodai: [['skirt aodaisk', 16, 8.4, 9, 2, 2.3, 4]],
  coat: [['skirt', 17, 9, 7, 1.5, 2, 5]],
  robe: [['skirt', 17, 9, 12, 1.5, 2, 0]],
  santa: [['beltb', 16.4, 8.4, 2, 1.8, 2.3, 15]],
  armor: [['pauld', 5, 7, 3, -3, 3, 24], ['pauld', 5, 7, 3, 18, 3, 24]],
};
const EXTRA_PARTS = {
  none: [],
  glasses: [['glass', 12.6, 1, 3.6, 3.7, 11.4, 32.5]],
  shades: [['glass shades', 12.6, 1, 3.6, 3.7, 11.4, 32.5]],
  eyepatch: [['patch', 4.5, 1, 4, 10, 11.6, 32.3], ['patchs', 12.6, 1, 1, 3.7, 11.4, 35.3]],
  mustache: [['must', 7, 1, 1.8, 6.5, 11.4, 30.4]],
  beard: [['beard', 12.6, 2.4, 6, 3.7, 9.8, 27.2], ['beard', 1.2, 10, 7, 3.4, 1.5, 28]],
  scarf: [['scarf', 16.6, 8.8, 2.6, 1.7, 2.1, 24.5], ['scarf', 3, 1, 8, 12.5, 10.6, 17]],
  cape: [['cape', 18, 1.5, 15, 1, 0.6, 11.5], ['cape', 18, 3, 2, 1, 0.6, 25]],
  backpack: [['pack', 12, 4, 11, 4, -1.8, 14.5], ['pack2', 8, 1, 4, 6, -2.4, 16]],
  tail: [['tail', 3, 7, 3, 8.5, -6, 9.5], ['tailtip', 3, 3, 3, 8.5, -9, 11]],
  wings: [['wing', 6, 1.2, 14, -5, 1, 16], ['wing', 6, 1.2, 14, 19, 1, 16]],
};
function makeFigure(look, col, U = 1.25, full = false) {
  const l = LK.clean(look);
  const t = el('div', `fig o-${l.o} h-${l.h} x-${l.x}`);
  t.style.setProperty('--tcol', col);
  t.style.setProperty('--shirt', SHIRT_COLOR[l.o] || col);
  t.style.setProperty('--skin', LK.SKIN[l.s]);
  t.style.setProperty('--hair', LK.HAIRC[l.hc]);
  t.style.setProperty('--pants', LK.PANTS[l.p]);
  const part = (cls, w, d, h, x, y, z) => {
    const wr = lift(z * U);
    const b = box(w * U, d * U, h * U, cls, full);
    b.style.left = `${x * U}px`;
    b.style.top = `${y * U}px`;
    wr.append(b);
    return wr;
  };
  const parts = [
    part('leg', 7, 7, 11, 2, 3, 0),
    part('leg', 7, 7, 11, 11, 3, 0),
    part('hip', 16, 8, 3, 2, 2.5, 11),
    part('torso', 16, 8, 12, 2, 2.5, 14),
    part('arm', 4, 6, 11, -2.5, 3.5, 15),
    part('arm', 4, 6, 11, 18.5, 3.5, 15),
    part('hand', 4, 4, 3, -2.5, 4.5, 12),
    part('hand', 4, 4, 3, 18.5, 4.5, 12),
    part('neck', 5, 5, 2, 7.5, 4, 26),
    part('head', 12, 10, 11, 4, 1.5, 28),
  ];
  [...(HAT_PARTS[l.h] || HAT_PARTS.hair), ...(SHIRT_PARTS[l.o] || []), ...(EXTRA_PARTS[l.x] || [])].forEach(a => parts.push(part(...a)));
  t.append(...parts);
  return t;
}
function makeToken(si) {
  const p = S.seats[si];
  const t = el('div', 'tok');
  t.style.setProperty('--tcol', B.PLAYER_COLORS[si]);
  const inner = el('div', 'tokin');
  const U = 1.25;
  const sh = el('div', 'tsh');
  sh.style.cssText = `left:${-1 * U}px;top:${2 * U}px;width:${22 * U}px;height:${12 * U}px`;
  const ring = el('div', 'tring');
  ring.style.cssText = `left:${-3 * U}px;top:${-1 * U}px;width:${26 * U}px;height:${18 * U}px`;
  // name tag floating above the head, turned back to face the camera
  const tag = el('div', 'ttag');
  tag.style.cssText = `left:${11 * U - 48}px;top:${7 * U - 22}px`;
  tagLift(tag, 0);
  // no box: white name with the game's ink outline, underlined in the player's colour
  const OUT = '#1a1c2c';
  if (p)
    tag.append(K.nameFrame(f4t, p.id, { fontSize: '14px', fontWeight: '800', textAlign: 'center', color: '#f4f4f4', fontFamily: 'Baloo UI, Baloo 2, system-ui, Segoe UI, sans-serif',
      textShadow: `2px 2px 0 ${OUT}, -1px -1px 0 ${OUT}, 1px -1px 0 ${OUT}, -1px 1px 0 ${OUT}, 1px 1px 0 ${OUT}` }));
  inner.append(ring, sh, makeFigure(S.look && p ? S.look[p.id] : null, B.PLAYER_COLORS[si], U), tag);
  t.append(inner);
  t.dataset.look = JSON.stringify(LK.clean(S.look && p ? S.look[p.id] : null));
  return t;
}
// name tags of players on the same tile stack up instead of overlapping
const TAG_Z = 52 * 1.25;
function tagLift(tag, k) {
  tag.style.transform = `translateZ(${TAG_Z + k * 30}px) rotateZ(38deg) rotateX(-50deg)`;
}
function stackTags() {
  const seen = {};
  // seats in the order their spot on a tile appears from the bottom of the screen up,
  // so a lower figure always gets the lower tag
  for (const si of [2, 3, 0, 1]) {
    const tok = A.tokens[si];
    const d = A.disp[si];
    const tag = tok && tok.querySelector('.ttag');
    if (!d || !tag || tok.hidden) continue;
    const k = seen[d.pos] || 0;
    seen[d.pos] = k + 1;
    if (tag._k !== k) {
      tag._k = k;
      tagLift(tag, k);
    }
  }
}
function placeToken(si, pos) {
  const tok = A.tokens[si];
  if (!tok) return;
  const [row, col] = tileRC(pos);
  const [ox, oy] = TOK_OFF[si] || [22, 22];
  tok.style.transform = `translate3d(${(col - 1) * STEP + ox}px, ${(row - 1) * STEP + oy}px, 8px)`;
}
function syncTokens(fresh) {
  const board = $('#board');
  if (fresh || A.tokens.length !== S.seats.length) {
    A.tokens.forEach(t => t.remove());
    A.tokens = [];
    A.disp = [];
    if (S.phase === 'LOBBY') return;
    S.seats.forEach((p, si) => {
      const t = makeToken(si);
      board.append(t);
      A.tokens.push(t);
      A.disp.push({ pos: p.pos, jp: p.jp });
      placeToken(si, p.pos);
    });
  }
  S.seats.forEach((p, si) => {
    const old = A.tokens[si];
    if (old && old.dataset.look !== JSON.stringify(LK.clean(S.look && S.look[p.id]))) {
      const t = makeToken(si);
      t.style.transform = old.style.transform;
      old.replaceWith(t);
      A.tokens[si] = t;
    }
  });
  S.seats.forEach((p, si) => {
    const d = A.disp[si];
    const tok = A.tokens[si];
    if (!d || !tok) return;
    if (p.out && !tok.hidden && !tok._out) {
      // hidden after the bankruptcy fall (fxOut) has played
      tok._out = setTimeout(() => (tok.hidden = true), reduced() ? 0 : 4500);
    } else if (!p.out) {
      clearTimeout(tok._out);
      tok._out = 0;
      tok.hidden = false;
    }
    tok.classList.toggle('hot', S.phase === 'PLAY' && si === S.turn);
  });
  stackTags();
}
// Replays the turn's route: one tile every 300 ms, a flight for jail or long jumps,
// and the Lucky Wheel when the route stops on a wheel tile.
const STEP_MS = 300;
const DEST_LEAD = 450; // ms the goal tile shows before the walk starts
// One flat marker on the tile a figure is heading to (ring + arrow in the player's colour).
function showDest(si, tile) {
  let m = A.dest;
  if (!m) {
    m = A.dest = el('div', 'dest');
    m.append(el('i', 'dring'), el('b', 'darrow'));
  }
  if (tile == null || !T[tile]) {
    m.remove();
    m._k = '';
    return;
  }
  const k = `${si}|${tile}`;
  if (m._k === k && m.isConnected) return;
  m._k = k;
  m.style.setProperty('--pc', B.PLAYER_COLORS[si]);
  T[tile].top.append(m);
}
// where seat si's replay goes next (first leg it has not reached yet)
function nextGoal(si) {
  const plan = A.plan[si];
  const d = A.disp[si];
  if (!plan || !d) return null;
  for (let k = plan.i; k < plan.legs.length; k++) {
    const [tile, kind] = plan.legs[k];
    if (kind === 'walk' && tile !== d.pos) return tile;
    if (kind !== 'walk') return null;
  }
  return null;
}
function walkLegs(si, now) {
  const p = S.seats[si];
  const d = A.disp[si];
  const plan = A.plan[si];
  let target = p.pos;
  let how = 'walk';
  if (plan && plan.i < plan.legs.length) {
    const [tile, kind, ev] = plan.legs[plan.i];
    if (kind === 'wheel') {
      if (d.pos === tile) {
        plan.i++;
        A.holdUntil = now + showWheel(ev, si);
        return 'hold';
      }
    } else how = kind;
    target = tile;
  }
  if (d.pos === target) {
    if (plan && plan.i < plan.legs.length) plan.i++;
    return 'idle';
  }
  const dist = (target - d.pos + 40) % 40;
  if (how === 'fly' || dist > 12) {
    d.pos = target;
    flyToken(si);
    stackTags();
    A.holdUntil = now + 1000;
    return 'hold';
  }
  d.pos = (d.pos + 1) % 40;
  placeToken(si, d.pos);
  stackTags();
  hop(A.tokens[si]);
  SFX.hop();
  if (d.pos === target) SFX.land();
  return 'step';
}
function stepTokens() {
  const now = Date.now();
  // goal marker: from the moment the dice settle until the figure gets there
  const ts = S.route && S.route.seat;
  const goal = ts >= 0 && now >= (A.destAt || 0) ? nextGoal(ts) : null;
  showDest(ts, goal);
  if (now < A.destAt) wakeSteps(A.destAt - now);
  if (now < A.walkAt || now < A.holdUntil) {
    A.busy = true;
    wakeSteps(Math.max(A.walkAt, A.holdUntil) - now);
    return;
  }
  if (now >= A.nextStep - 15) {
    for (let si = 0; si < S.seats.length; si++) {
      if (!A.disp[si] || !A.tokens[si]) continue;
      const r = walkLegs(si, now);
      if (r === 'hold') {
        wakeSteps(A.holdUntil - now);
        break;
      }
      if (r === 'step') {
        A.nextStep = now + STEP_MS;
        wakeSteps(STEP_MS);
      }
    }
  }
  const was = A.busy;
  A.busy = isBusy();
  if (was !== A.busy) render();
}
function wakeSteps(ms) {
  clearTimeout(A.stepT);
  A.stepT = setTimeout(stepTokens, Math.max(0, ms));
}
function flyToken(si) {
  const tok = A.tokens[si];
  tok.classList.add('fly');
  placeToken(si, A.disp[si].pos);
  if (!reduced()) restart(tok, 'flying');
  SFX.jail();
  clearTimeout(tok._fly);
  tok._fly = setTimeout(() => tok.classList.remove('fly', 'flying'), 1000);
}
const isBusy = () => {
  const now = Date.now();
  if (now < A.rollUntil || now < A.holdUntil) return true;
  return S.seats.some((p, si) => {
    if (!A.disp[si]) return false;
    const plan = A.plan[si];
    return A.disp[si].pos !== p.pos || (plan && plan.i < plan.legs.length);
  });
};

// A real die: opposite faces add up to 7. Start from 1 on top, 2 facing south, 3 east,
// and roll the cube until the wanted number is on top; a spin about the vertical axis
// (from the roll counter) varies the side faces between rolls.
const DIE0 = { top: 1, bottom: 6, south: 2, north: 5, east: 3, west: 4 };
const rollX = o => ({ ...o, south: o.top, bottom: o.south, north: o.bottom, top: o.north });
const rollY = o => ({ ...o, east: o.top, bottom: o.east, west: o.bottom, top: o.west });
const spinZ = o => ({ ...o, east: o.south, north: o.east, west: o.north, south: o.west });
function dieFaces(n, spin) {
  let o = DIE0;
  for (let k = 0; k < 4 && o.top !== n; k++) o = rollX(o);
  for (let k = 0; k < 4 && o.top !== n; k++) o = rollY(o);
  for (let k = 0; k < spin % 4; k++) o = spinZ(o);
  return o;
}
function renderDice() {
  const rolling = Date.now() < A.rollUntil;
  DICE.forEach((d, k) => {
    const key = `${S.dice[k]}|${S.rn}`;
    if (d.key !== key) {
      d.key = key;
      const o = dieFaces(S.dice[k], S.rn + k * 3);
      Object.keys(d.faces).forEach(f => (d.faces[f].style.backgroundImage = diePips(o[f])));
    }
    if (rolling && !d.wrap.classList.contains('roll')) restart(d.wrap, 'roll');
    else if (!rolling) d.wrap.classList.remove('roll');
  });
}

// ---------------------------------------------------------------- effects
// Every change between two STATEs becomes a small effect, played once the dice and tokens stop.
const reduced = () => document.body.classList.contains('mini') || matchMedia('(prefers-reduced-motion: reduce)').matches;
function restart(node, cls) {
  if (!node) return;
  node.classList.remove(cls);
  void node.offsetWidth;
  node.classList.add(cls);
}
function hop(tok) {
  if (!reduced()) restart(tok, 'hop');
}
function centerOf(node) {
  const r = node.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}
function floater(at, text, color, cls = '') {
  if (reduced() || !at) return;
  const f = el('div', `floater ${cls}`.trim());
  f.append(K.digits(text));
  f.style.left = `${at.x}px`;
  f.style.top = `${at.y}px`;
  f.style.color = color || '#f4f4f4';
  $('#fx').append(f);
  setTimeout(() => f.remove(), 1700);
}
function sparks(at, colors, n = 14) {
  if (reduced() || !at) return;
  for (let k = 0; k < n; k++) {
    const s = el('i', 'spark');
    const a = (Math.PI * 2 * k) / n + Math.random() * 0.4;
    const d = 30 + Math.random() * 40;
    s.style.left = `${at.x}px`;
    s.style.top = `${at.y}px`;
    s.style.background = colors[k % colors.length];
    s.style.setProperty('--dx', `${Math.cos(a) * d}px`);
    s.style.setProperty('--dy', `${Math.sin(a) * d - 20}px`);
    $('#fx').append(s);
    setTimeout(() => s.remove(), 900);
  }
}
const tileAt = i => T[i] && centerOf(T[i].top);
const tokenAt = si => A.tokens[si] && !A.tokens[si].hidden && centerOf(A.tokens[si]);
function banner(text, color, big = false) {
  if (reduced()) return;
  const b = $('#banner');
  b.replaceChildren(typeof text === 'string' ? K.digits(text) : text);
  b.style.setProperty('--bc', color);
  b.classList.toggle('big', big);
  b.hidden = false;
  restart(b, 'show');
  clearTimeout(b._t);
  b._t = setTimeout(() => (b.hidden = true), big ? 2200 : 1400);
}

function fxTurn(si) {
  if (S.phase !== 'PLAY' || !S.seats[si]) return;
  const mine = S.seats[si].id === ss.me.id;
  banner(mine ? tr('turn.your') : trN('turn.other', {}, { who: si }, '24px'), B.PLAYER_COLORS[si]);
  if (mine) SFX.turn();
  else SFX.other();
}
function fxBuy(i, o) {
  restart(T[i].box, 'claim');
  const at = tileAt(i);
  floater(at, tr('fx.buy'), B.PLAYER_COLORS[o], 'big');
  sparks(at, [B.PLAYER_COLORS[o], '#ffcd75', '#f4f4f4']);
  SFX.buy();
}
function fxBuild(i, lv) {
  const at = tileAt(i);
  floater(at, lv >= 5 ? tr('fx.hotel') : tr('fx.build', { n: lv }), '#ffcd75', 'big');
  sparks(at, ['#ffcd75', '#f4f4f4', B.GROUPS[B.TILES[i].g].c], 10);
  if (lv >= 5) SFX.hotel();
  else SFX.build();
}
function fxSell(i) {
  const at = tileAt(i);
  floater(at, tr('fx.sell'), '#94b0c2');
  sparks(at, ['#94b0c2', '#566c86', '#d9d4bf'], 12);
  SFX.sell();
}
function fxMonopoly(g, o) {
  const tiles = B.groupTiles(g);
  tiles.forEach((i, k) => setTimeout(() => restart(T[i].box, 'glow'), k * 140));
  banner(tr('fx.monopoly', { group: B.GROUPS[g][I.lang === 'vi' ? 'vi' : 'en'] }), B.GROUPS[g].c, true);
  tiles.forEach(i => sparks(tileAt(i), [B.GROUPS[g].c, '#ffcd75', B.PLAYER_COLORS[o]], 10));
  if (S.seats[o] && S.seats[o].id === ss.me.id) K.confetti(40);
  SFX.monopoly();
}
function fxMoney(si, d) {
  const at = tokenAt(si);
  floater(at && { x: at.x, y: at.y - 24 }, `${d > 0 ? '+' : '−'}${money(Math.abs(d))}`, d > 0 ? '#a7f070' : '#ff8c8c');
  const card = $('#hud-players').children[si];
  if (card) restart(card, d > 0 ? 'gain' : 'loss');
  const coin = $('#coin');
  if (si === mySeat() && coin && !coin.hidden) restart(coin, d > 0 ? 'gain' : 'loss');
  if (d > 0) SFX.coin();
  else SFX.pay();
}
function fxJail(si) {
  const at = tokenAt(si);
  floater(at, tr('fx.jail'), '#ff8c8c', 'big');
  restart(A.tokens[si], 'shake');
  SFX.jail();
}
function fxOut(si) {
  const at = tokenAt(si);
  const msg = el('span', 'tn col');
  msg.append(seatChip(si, '26px', 'center'), el('span', 'tl', tr('fx.bankrupt')));
  banner(msg, '#b13e53', true);
  floater(at, tr('fx.bankrupt'), '#b13e53', 'big');
  sparks(at, ['#94b0c2', '#566c86', '#333c57', '#ffcd75'], 18);
  const tok = A.tokens[si];
  if (tok && !reduced()) restart(tok, 'broke');
  SFX.bankrupt();
}

// My own record for the wardrobe; a new unlock gets its own little celebration.
function record(k) {
  LK.bump(k).forEach(item =>
    A.fxQ.push(() => {
      banner(`🔓 ${tr('wd.unlocked', { item: `${LK.ICON[item]} ${tr(`item.${item}`)}` })}`, '#a7f070', true);
      SFX.card();
      $('#look-btn').classList.add('new');
    })
  );
}
function diffFx(a, b) {
  const q = [];
  const me = b.seats.findIndex(p => p.id === ss.me.id);
  for (let i = 0; i < 40; i++) {
    if (!B.isProp(i)) continue;
    const o0 = a.own[i];
    const o1 = b.own[i];
    const l0 = a.lvl[i] || 0;
    const l1 = b.lvl[i] || 0;
    if (o1 != null && o0 !== o1 && o1 === me && o0 == null) record('plots');
    if (o0 === o1 && o1 === me && l1 > l0) record(l1 === 5 ? 'hotels' : 'houses');
    if (o1 != null && o0 !== o1) q.push(() => fxBuy(i, o1));
    else if (o0 === o1 && l1 > l0) q.push(() => fxBuild(i, l1));
    else if (o0 === o1 && o1 != null && l1 < l0) q.push(() => fxSell(i));
    else if (o0 != null && o1 == null && !b.seats[o0].out) q.push(() => {
        floater(tileAt(i), tr('fx.sellp'), '#ffcd75');
        SFX.sell();
      });
    if (o1 != null && !a.mort[i] && b.mort[i]) q.push(() => {
        floater(tileAt(i), tr('fx.mort'), '#94b0c2');
        SFX.mort();
      });
    if (o1 != null && a.mort[i] && !b.mort[i]) q.push(() => {
        floater(tileAt(i), tr('fx.unmort'), '#a7f070');
        SFX.unmort();
      });
  }
  if (a.pot > 0 && !b.pot && b.phase === 'PLAY') {
    const amt = a.pot;
    q.push(() => {
      banner(`💰 ${tr('fx.pot', { amt: fmtNum(amt) })}`, '#ffcd75', true);
      sparks(tileAt(20), ['#ffcd75', '#a7f070', '#f4f4f4'], 18);
      SFX.win();
    });
  }
  const fullBy = (s, g) => {
    const ts = B.groupTiles(g);
    const o = s.own[ts[0]];
    return o != null && ts.every(j => s.own[j] === o) ? o : -1;
  };
  B.GROUPS.forEach((g, gi) => {
    const o = fullBy(b, gi);
    if (o >= 0 && fullBy(a, gi) !== o) {
      if (o === me) record('monos');
      q.push(() => fxMonopoly(gi, o));
    }
  });
  b.seats.forEach((p, si) => {
    const old = a.seats[si];
    if (!old) return;
    if (p.money !== old.money && !p.out) q.push(() => fxMoney(si, p.money - old.money));
    if (p.jp !== old.jp) q.push(() => fxJail(si));
    if (p.out && !old.out) {
      const fo = () => fxOut(si);
      fo.ms = 2600;
      q.push(fo);
    }
  });
  if (b.phase === 'PLAY' && (b.turn !== a.turn || (b.step === 'ROLL' && a.step !== 'ROLL' && b.dbl === 0 && a.turn !== b.turn))) q.push(() => fxTurn(b.turn));
  return q;
}
function flushFx() {
  if (!A.fxQ.length || isBusy()) return;
  // effects play one after another; a long one (f.ms) makes the next ones wait for it
  let t = 0;
  A.fxQ.splice(0).forEach(f => {
    setTimeout(f, t);
    t += f.ms || 120;
  });
}

// ---------------------------------------------------------------- fit the stage to any screen
const STAGE_W = 1000;
const STAGE_H = 660;
// Zoom in steps and drag the board around. Only #stage's transform changes: dragging moves
// the already-drawn 3D layers, and a zoom step redraws them once (no continuous zoom).
const ZOOMS = [1, 1.4, 1.9, 2.5];
const VIEW = { zi: 0, x: 0, y: 0, base: 1 };
function fit() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  // keep a little room for the HUD on short and narrow screens
  VIEW.base = Math.min(w / STAGE_W, (h - (h < 480 ? 40 : 0)) / STAGE_H, 1.3);
  applyView();
}
function applyView() {
  const z = ZOOMS[VIEW.zi];
  // keep at least part of the board on screen
  const mx = ((STAGE_W * VIEW.base * z) / 2) * 0.9;
  const my = ((STAGE_H * VIEW.base * z) / 2) * 0.9;
  if (z === 1) VIEW.x = VIEW.y = 0;
  VIEW.x = Math.max(-mx, Math.min(mx, VIEW.x));
  VIEW.y = Math.max(-my, Math.min(my, VIEW.y));
  $('#stage').style.transform = `translate(calc(-50% + ${Math.round(VIEW.x)}px), calc(-50% + ${Math.round(VIEW.y)}px)) scale(${(VIEW.base * z).toFixed(3)})`;
  document.body.classList.toggle('zoomed', VIEW.zi > 0);
  const zl = $('#zoom-lv');
  if (zl) zl.textContent = `${Math.round(z * 100)}%`;
}
// zoom one step, keeping the point under (cx, cy) in place
function zoomStep(dir, cx = window.innerWidth / 2, cy = window.innerHeight / 2) {
  const zi = Math.max(0, Math.min(ZOOMS.length - 1, VIEW.zi + dir));
  if (zi === VIEW.zi) return;
  const k = ZOOMS[zi] / ZOOMS[VIEW.zi];
  const ox = cx - window.innerWidth / 2;
  const oy = cy - window.innerHeight / 2;
  VIEW.x = ox - (ox - VIEW.x) * k;
  VIEW.y = oy - (oy - VIEW.y) * k;
  VIEW.zi = zi;
  applyView();
  if (document.body.classList.contains('canroll')) renderDicePad();
}
// ---------------------------------------------------------------- reactions
// Tap 😊, pick an emoji: it pops up over your piece on everyone's screen (only the owner relays it).
const REACTS = ['👏', '😂', '😮', '😭', '😡', '😎', '🔥', '💸'];
const REACT_GAP_MS = 700;
let reactAt = 0;
function sendReact(e) {
  const now = Date.now();
  if (now - reactAt < REACT_GAP_MS) return;
  reactAt = now;
  toOwner({ t: 'REACT', e });
}
function showReact(id, e) {
  if (!REACTS.includes(e) || document.body.classList.contains('mini')) return;
  const si = S.seats.findIndex(p => p.id === id);
  const tok = S.phase !== 'LOBBY' && si >= 0 ? A.tokens[si] : null;
  const f = el('div', 'rxn', e);
  if (tok && !tok.hidden) {
    const r = tok.getBoundingClientRect();
    f.style.left = `${r.left + r.width / 2 + (Math.random() * 16 - 8)}px`;
    f.style.top = `${r.top - 6}px`;
  } else {
    // watchers and the lobby have no piece: the emoji rises from the bottom with the name under it
    f.classList.add('who');
    f.append(K.nameFrame(f4t, id, { fontSize: '13px', fontWeight: '800', textAlign: 'center', color: '#f4f4f4', lineHeight: '18px', fontFamily: 'Baloo 2, system-ui, Segoe UI, sans-serif' }));
    f.style.left = `${20 + Math.random() * 60}%`;
    f.style.top = '82%';
  }
  $('#fx').append(f);
  setTimeout(() => f.remove(), 2100);
}
function setupReact(ctl) {
  const wrap = el('div', 'rxwrap');
  const tray = el('div', 'rxtray');
  tray.hidden = true;
  const btn = el('button', 'pbtn zb rxbtn', '😊');
  btn.type = 'button';
  btn.id = 'react-btn';
  const close = () => {
    tray.hidden = true;
    btn.classList.remove('on');
  };
  REACTS.forEach(e => {
    const b = el('button', 'rxb', e);
    b.type = 'button';
    b.onclick = () => {
      sendReact(e);
      close();
    };
    tray.append(b);
  });
  btn.onclick = () => {
    SFX.click();
    tray.hidden = !tray.hidden;
    btn.classList.toggle('on', !tray.hidden);
  };
  document.addEventListener('pointerdown', ev => !wrap.contains(ev.target) && close());
  wrap.append(tray, btn);
  ctl.prepend(wrap);
}
function setupZoom() {
  const scene = $('#scene');
  const ctl = el('div');
  ctl.id = 'zoomctl';
  const zb = (txt, title, fn) => {
    const b = el('button', 'pbtn zb', txt);
    b.type = 'button';
    b.title = title;
    b.onclick = () => {
      SFX.click();
      fn();
    };
    return b;
  };
  const lv = el('span');
  lv.id = 'zoom-lv';
  ctl.append(zb('+', 'Zoom in', () => zoomStep(1)), lv, zb('−', 'Zoom out', () => zoomStep(-1)),
    zb('⟲', 'Reset', () => { VIEW.zi = 0; applyView(); if (document.body.classList.contains('canroll')) renderDicePad(); }));
  setupReact(ctl);
  document.body.append(ctl);
  // mouse wheel: one step per notch, at the pointer
  let wheelAt = 0;
  scene.addEventListener('wheel', e => {
    e.preventDefault();
    const now = Date.now();
    if (now - wheelAt < 180) return;
    wheelAt = now;
    zoomStep(e.deltaY < 0 ? 1 : -1, e.clientX, e.clientY);
  }, { passive: false });
  // drag with one pointer (when zoomed), pinch with two
  const pts = new Map();
  let drag = null;
  let pinch = null;
  let moved = false;
  let raf = 0;
  const paint = () => {
    raf = 0;
    applyView();
  };
  scene.addEventListener('pointerdown', e => {
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      drag = { x: e.clientX, y: e.clientY, vx: VIEW.x, vy: VIEW.y };
      moved = false;
    } else if (pts.size === 2) {
      const [a, b] = [...pts.values()];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      drag = null;
    }
  });
  scene.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && pts.size === 2) {
      const [a, b] = [...pts.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (d / pinch.d > 1.35) { zoomStep(1, pinch.cx, pinch.cy); pinch.d = d; moved = true; }
      else if (d / pinch.d < 0.74) { zoomStep(-1, pinch.cx, pinch.cy); pinch.d = d; moved = true; }
      return;
    }
    if (!drag || VIEW.zi === 0) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!moved && Math.hypot(dx, dy) < 7) return;
    if (!moved) scene.setPointerCapture(e.pointerId);
    moved = true;
    VIEW.x = drag.vx + dx;
    VIEW.y = drag.vy + dy;
    if (!raf) raf = requestAnimationFrame(paint);
  });
  const up = e => {
    pts.delete(e.pointerId);
    if (pts.size < 2) pinch = null;
    if (!pts.size) {
      drag = null;
      if (moved && document.body.classList.contains('canroll')) renderDicePad();
    }
  };
  scene.addEventListener('pointerup', up);
  scene.addEventListener('pointercancel', up);
  // a drag is not a click on the tile under the finger
  scene.addEventListener('click', e => {
    if (moved) {
      e.stopPropagation();
      e.preventDefault();
      moved = false;
    }
  }, true);
  applyView();
}

// ---------------------------------------------------------------- HUD
function nameNode(id, size = '15px') {
  if (id === ss.me.id) return el('span', 'you', tr('you'));
  return K.nameFrame(f4t, id, { fontSize: size, fontFamily: 'Baloo 2, system-ui, Segoe UI, sans-serif' });
}

// A player's name as a little tag in their colour. Free4Talk only hands out names
// as iframes, so sentences that mention a player are built from nodes, not strings.
// A player's name. F4T only gives names as fixed-size iframes, so we never let text flow
// after a name on the same line: a name is either the last thing on its line (left-aligned)
// or sits on a line of its own (centred). Underlined in the player's colour, sized to match.
function seatChip(si, size = '15px', align = 'left') {
  const p = S.seats[si];
  const chip = el('span', `nchip ${align === 'center' ? 'mid' : 'end'}`);
  const col = B.PLAYER_COLORS[si] || '#94b0c2';
  chip.style.setProperty('--pc', col);
  const px = parseFloat(size) || 15;
  chip.style.setProperty('--nh', `${Math.round(px * 1.5)}px`);
  chip.style.setProperty('--nw', `${Math.round(px * 8.5)}px`);
  if (!p) chip.append(el('span', 'you', '?'));
  else
    chip.append(
      K.nameFrame(f4t, p.id, {
        fontSize: `${px}px`, fontWeight: '800', textAlign: align, color: '#f4f4f4', lineHeight: `${Math.round(px * 1.5)}px`,
        fontFamily: 'Baloo 2, system-ui, Segoe UI, sans-serif',
        textDecoration: 'underline', textDecorationColor: col, textDecorationThickness: `${Math.max(2, Math.round(px / 6))}px`, textUnderlineOffset: `${Math.max(2, Math.round(px / 5))}px`,
      })
    );
  return chip;
}
// tr() with seat numbers in `seats` turned into player names (see seatChip for the layout rule)
function trN(key, params = {}, seats = {}, size = '15px', col = false) {
  const p = { ...params };
  Object.keys(seats).forEach(k => (p[k] = `\u0001${k}\u0001`));
  const parts = tr(key, p).split('\u0001');
  const lastText = parts.map((x, i) => (i % 2 === 0 && x.trim() ? i : -1)).reduce((a, b) => Math.max(a, b), -1);
  const names = parts.filter((x, i) => i % 2).length;
  // one name and nothing after it -> keep it on the line; otherwise names get their own lines
  const inline = !col && names === 1 && lastText < parts.length - 2;
  const out = el('span', inline ? 'tn' : 'tn col');
  let line = null;
  parts.forEach((part, idx) => {
    if (idx % 2) {
      out.append(seatChip(seats[part], size, inline ? 'left' : 'center'));
      line = null;
    } else if (part.trim()) {
      line = el('span', 'tl');
      line.append(K.digits(part.trim()));
      out.append(line);
    }
  });
  return out;
}

// the game name in bouncy multicolour letters (logo + plaza)
function rainbow(text) {
  const RAINBOW = ['#ff6b6b', '#ffcd75', '#a7f070', '#73eff7', '#41a6f6', '#c792ff', '#ef7d57', '#38e08a'];
  const wrap = el('span', 'rainbow');
  let k = 0;
  [...text].forEach(ch => {
    if (ch === ' ') return wrap.append(el('i', 'sp'));
    const i = el('i', null, ch);
    i.style.setProperty('--c', RAINBOW[k % RAINBOW.length]);
    i.style.setProperty('--r', `${k % 2 ? 4 : -4}deg`);
    i.style.setProperty('--y', `${k % 2 ? 1 : -1}px`);
    k++;
    wrap.append(i);
  });
  return wrap;
}
function renderHead() {
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  const logo = $('#logo');
  if (!logo.firstElementChild) logo.replaceChildren(rainbow('DICE TYCOON'));
  const pt = $('#plaza-title');
  if (pt && !pt.firstElementChild) pt.replaceChildren(rainbow('DICE'), rainbow('TYCOON'));
  const coin = $('#coin');
  const me = mySeat();
  coin.hidden = !(S.phase !== 'LOBBY' && me >= 0 && !S.seats[me].out);
  if (!coin.hidden) coin.replaceChildren(K.digits(money(S.seats[me].money)));
  updateTimer();
}
function updateTimer() {
  const turn = $('#turn');
  let text = '';
  let key = `${S.phase}|${I.lang}`;
  let who = null;
  if (S.phase === 'LOBBY') who = () => K.digits(tr('turn.lobby'));
  else if (S.phase === 'OVER') who = () => K.digits(tr('turn.over'));
  else {
    const me = mySeat();
    const si = S.turn;
    key += `|${si}|${me}|${S.seats[si] && S.seats[si].id}`;
    who = () => (si === me ? K.digits(tr('turn.your')) : trN(me >= 0 ? 'turn.other' : 'turn.watch', {}, { who: si }));
    if (D.deadline) text += ` · ${Math.max(0, Math.ceil((D.deadline - Date.now() - SLACK_MS) / 1000))}s`;
    if (D.endAt) {
      const m = Math.max(0, D.endAt - Date.now());
      text += ` · ⏱${Math.floor(m / 60000)}:${String(Math.floor(m / 1000) % 60).padStart(2, '0')}`;
    }
    turn.style.borderColor = B.PLAYER_COLORS[S.turn];
  }
  if (S.phase !== 'PLAY') turn.style.borderColor = '';
  if (turn.dataset.k !== key) {
    turn.dataset.k = key;
    turn.replaceChildren(el('span', 'tw'), el('span', 'tt'));
    turn.firstChild.append(who());
  }
  const tt = turn.lastChild;
  if (tt.textContent !== text) tt.textContent = text;
}

function monoCount(si) {
  return B.GROUPS.filter((g, gi) => {
    const ts = B.groupTiles(gi);
    return ts && ts.length && ts.every(i => S.own[i] === si);
  }).length;
}
function renderPlayers() {
  const box = $('#hud-players');
  if (S.phase === 'LOBBY') {
    if (keysR.players !== 'lobby') {
      keysR.players = 'lobby';
      box.replaceChildren();
    }
    return;
  }
  const key = `${S.gid}|${S.seats.map(p => p.id).join(',')}|${ss.me.id}|${I.lang}`;
  if (keysR.players !== key) {
    keysR.players = key;
    box.replaceChildren();
    S.seats.forEach((p, si) => {
      const card = el('div', 'pcard');
      const dot = el('div', 'dot');
      dot.style.background = B.PLAYER_COLORS[si];
      const pn = el('div', 'pn');
      pn.append(nameNode(p.id));
      card.append(dot, pn, el('div', 'pm'), el('div', 'pmono'), el('div', 'badge'));
      box.append(card);
    });
  }
  [...box.children].forEach((card, si) => {
    const p = S.seats[si];
    if (!p) return;
    card.classList.toggle('active', S.phase === 'PLAY' && si === S.turn);
    card.classList.toggle('out', p.out);
    const pm = card.querySelector('.pm');
    const m = p.out ? '—' : money(p.money);
    if (pm.dataset.v !== m) {
      pm.dataset.v = m;
      pm.replaceChildren(K.digits(m));
    }
    // 👑×n: how many whole colour groups this player owns
    const pmono = card.querySelector('.pmono');
    const nm = p.out || S.phase === 'LOBBY' ? 0 : monoCount(si);
    const mt = nm ? `👑${nm > 1 ? `×${nm}` : ''}` : '';
    if (pmono.textContent !== mt) {
      pmono.textContent = mt;
      pmono.title = nm ? tr('mono.count', { n: nm }) : '';
    }
    pmono.hidden = !nm;
    const badge = card.querySelector('.badge');
    const b = p.out ? tr('badge.out') : p.jail ? tr('badge.jail') : S.phase === 'PLAY' && si === S.turn ? tr('badge.turn') : '';
    badge.textContent = b;
    badge.hidden = !b;
    badge.classList.toggle('out-b', p.out);
  });
}

function act(cls, text, d, disabled = false) {
  const b = el('button', `abtn ${cls}`);
  b.type = 'button';
  b.append(K.digits(text));
  b.disabled = disabled;
  b.onclick = () => {
    SFX.click();
    toOwner(d);
  };
  return b;
}
// What the player can do right now with their plots, as ready-made buttons.
function turnOptions(me, step) {
  const out = [];
  const mine = Object.keys(S.own).map(Number).filter(i => S.own[i] === me).sort((x, y) => x - y);
  const name = i => B.tileName(i, I.lang);
  if (step === 'DEBT') {
    mine.forEach(i => {
      const t = B.TILES[i];
      if (canManage(me, 'SELL', i)) out.push({ t: 'SELL', i, label: tr('opt.sell', { tile: name(i), gain: fmtNum(t.house / 2) }) });
      else if (canManage(me, 'MORT', i)) out.push({ t: 'MORT', i, label: tr('opt.mort', { tile: name(i), gain: fmtNum(B.mortgageValue(i)) }) });
      else if (canManage(me, 'SELLP', i) && S.mort[i] && B.sellValue(i) > B.unmortgageCost(i))
        out.push({ t: 'SELLP', i, label: tr('opt.sellp', { tile: name(i), gain: fmtNum(B.sellValue(i) - B.unmortgageCost(i)) }) });
    });
    return out;
  }
  // the tile this player is standing on can be bought from its owner
  const pos = S.seats[me].pos;
  if (canBuyout(me, pos)) out.push({ t: 'BUYOUT', i: pos, label: tr('opt.buyout', { tile: name(pos), price: fmtNum(B.buyoutCost(pos, S.lvl[pos] || 0)) }) });
  mine.forEach(i => {
    const t = B.TILES[i];
    if (canManage(me, 'BUILD', i)) out.push({ t: 'BUILD', i, label: tr((S.lvl[i] || 0) === 4 ? 'opt.hotel' : 'opt.build', { tile: name(i), price: fmtNum(t.house) }) });
    if (canManage(me, 'UNMORT', i)) out.push({ t: 'UNMORT', i, label: tr('opt.unmort', { tile: name(i), price: fmtNum(B.unmortgageCost(i)) }) });
  });
  return out;
}
// The dice in the middle of the board are the roll button.
function canRollNow() {
  const me = mySeat();
  if (!(S.phase === 'PLAY' && me >= 0 && me === S.turn && !S.seats[me].out && (S.step === 'ROLL' || S.step === 'JAIL') && !isBusy())) return false;
  // a popup is asking first (build after a double): no "tap to roll" behind it
  return !offerFor();
}
function rollFromDice() {
  if (!canRollNow()) return;
  SFX.click();
  toOwner({ t: S.step === 'JAIL' ? 'JROLL' : 'ROLL' });
}
// A flat 2D spotlight over the screen: dark around, clear over the dice, with a big label.
// It sits outside the 3D scene and never moves while shown, so it costs one still layer.
function renderDicePad() {
  const on = canRollNow();
  if (document.body.classList.contains('canroll') !== on) document.body.classList.toggle('canroll', on);
  const txt = S.step === 'JAIL' ? tr('dice.tapJail') : tr('dice.tap');
  const tap = document.querySelector('.dicetap');
  if (tap && tap.textContent !== txt) tap.textContent = txt;
  let spot = $('#spot');
  if (!spot) {
    spot = el('div');
    spot.id = 'spot';
    const hit = el('div', 'spothit');
    hit.addEventListener('click', rollFromDice);
    const lab = el('b', 'spotlab');
    lab.addEventListener('click', rollFromDice);
    spot.append(hit, lab);
    document.body.append(spot);
  }
  spot.classList.toggle('on', on);
  if (!on || !DICE.length) return;
  const r = [DICE[0].wrap.getBoundingClientRect(), DICE[DICE.length - 1].wrap.getBoundingClientRect()];
  const x = (Math.min(r[0].left, r[1].left) + Math.max(r[0].right, r[1].right)) / 2;
  const y = (Math.min(r[0].top, r[1].top) + Math.max(r[0].bottom, r[1].bottom)) / 2;
  const rad = Math.max(36, (Math.max(r[0].right, r[1].right) - Math.min(r[0].left, r[1].left)) * 0.85);
  spot.style.setProperty('--x', `${Math.round(x)}px`);
  spot.style.setProperty('--y', `${Math.round(y)}px`);
  spot.style.setProperty('--r', `${Math.round(rad)}px`);
  const lab = spot.querySelector('.spotlab');
  if (lab.textContent !== txt) lab.textContent = txt;
}
// A button that counts down and then presses itself ("End turn · 6s"). The count pauses
// while the player looks at a plot or the help, and stops when the button leaves the page.
const END_WAIT_MS = 8000;
const OFFER_WAIT_MS = 10000;
function countdown(btn, label, ms, key, fn) {
  if (A.cd && A.cd.key === key && A.cd.btn === btn) return;
  clearInterval(A.cd && A.cd.iv);
  const cd = { key, btn, left: ms, at: Date.now() };
  A.cd = cd;
  const tick = () => {
    if (btn.isConnected) cd.seen = true;
    if (A.cd !== cd || (cd.seen && !btn.isConnected)) {
      clearInterval(cd.iv);
      return;
    }
    const now = Date.now();
    const paused = tileOpen >= 0 || helpOpen || wardOpen || isBusy();
    if (!paused) cd.left -= now - cd.at;
    cd.at = now;
    if (cd.left <= 0) {
      clearInterval(cd.iv);
      A.cd = null;
      fn();
      return;
    }
    const txt = `${label} · ${Math.ceil(cd.left / 1000)}s`;
    if (btn.textContent !== txt) btn.replaceChildren(K.digits(txt));
  };
  cd.iv = setInterval(tick, 250);
  tick();
}
// When skipping is the only choice, do it for the player after a short look.
function autoAct(key, msg, cmd) {
  if (A.autoKey === key) return;
  A.autoKey = key;
  clearTimeout(A.autoT);
  A.autoT = setTimeout(() => {
    if (A.autoKey !== key) return;
    if (isBusy()) {
      A.autoKey = '';
      keysR.actions = '';
      return;
    }
    toOwner(cmd);
  }, 1600);
  return el('div', 'hint auto', msg);
}
function renderActions() {
  const box = $('#hud-actions');
  const me = mySeat();
  const mine = S.phase === 'PLAY' && me >= 0 && me === S.turn && !S.seats[me].out;
  const busy = isBusy();
  const p = mine ? S.seats[me] : null;
  const key = mine && !busy ? JSON.stringify([S.step, S.buy, S.turn, p.money, S.rn, I.lang, S.lvl, S.mort, S.own, A.offerOff]) : `none|${S.phase}|${I.lang}`;
  if (keysR.actions === key) return;
  keysR.actions = key;
  box.replaceChildren();
  if (!mine || busy) {
    A.autoKey = '';
    clearTimeout(A.autoT);
    return;
  }
  const row = el('div', 'row');
  const card = (title, opts) => {
    const c = el('div', 'optcard');
    c.append(el('div', 'opttitle', title));
    opts.slice(0, 5).forEach(o => {
      const b = act('opt', o.label, { t: o.t, i: o.i });
      c.append(b);
    });
    if (opts.length > 5) c.append(el('div', 'hint', tr('opt.more', { n: opts.length - 5 })));
    return c;
  };
  const stepKey = `${S.gid}|${S.rn}|${S.step}|${S.turn}`;
  if (offerFor()) return; // the centred offer popup asks instead (renderOffer)
  if (S.step !== 'END' && S.step !== 'BUY') {
    A.autoKey = '';
    clearTimeout(A.autoT);
  }
  if (S.step === 'ROLL') {
    if (S.dbl > 0) box.append(el('div', 'hint', tr('hint.again')));
    box.append(el('div', 'hint tapdice', tr('hint.tapDice')));
  } else if (S.step === 'JAIL') {
    row.append(act('buy', tr('act.jailPay', { amt: fmtNum(B.JAIL_FEE) }), { t: 'JPAY' }, p.money < B.JAIL_FEE));
    box.append(el('div', 'hint', tr('hint.jail', { n: Math.max(0, 4 - p.jail) })), row, el('div', 'hint tapdice', tr('hint.tapDiceJail')));
  } else if (S.step === 'BUY' && S.buy >= 0) {
    const t = B.TILES[S.buy];
    if (p.money < t.price) {
      box.append(autoAct(stepKey, tr('opt.autoSkip', { tile: B.tileName(S.buy, I.lang), price: fmtNum(t.price) }), { t: 'SKIP' }) || el('div', 'hint auto', tr('opt.autoSkip', { tile: B.tileName(S.buy, I.lang), price: fmtNum(t.price) })));
      return;
    }
    const c = card(tr('opt.title'), []);
    c.append(act('buy', tr('act.buy', { tile: B.tileName(S.buy, I.lang), price: fmtNum(t.price) }), { t: 'BUY' }), act('', tr('act.skip'), { t: 'SKIP' }));
    box.append(c);
  } else if (S.step === 'END') {
    const k0 = stepKey;
    const dec = A.offerDecl && A.offerDecl.key === stepKey ? A.offerDecl : null;
    // what the player just turned down in the popup is not offered again
    const opts = turnOptions(me, 'END').filter(o => !(dec && o.i === dec.i && o.t === dec.t));
    if (!opts.length) {
      const k = `${stepKey}|${JSON.stringify([S.lvl, S.mort, p.money])}`;
      box.append(autoAct(k, tr('opt.auto'), { t: 'END' }) || el('div', 'hint auto', tr('opt.auto')));
      return;
    }
    A.autoKey = '';
    clearTimeout(A.autoT);
    const c = card(tr('opt.title'), opts);
    const endBtn = act('primary', tr('act.end'), { t: 'END' });
    c.append(endBtn);
    // nobody has to press End: the turn ends by itself if nothing is picked
    countdown(endBtn, tr('act.end'), END_WAIT_MS, `${k0}|${JSON.stringify([S.lvl, S.mort, p.money])}`, () => toOwner({ t: 'END' }));
    box.append(c);
  } else if (S.step === 'DEBT') {
    const c = card(tr('hint.debt', { amt: fmtNum(-p.money) }), turnOptions(me, 'DEBT'));
    c.classList.add('debt');
    c.append(act('', tr('act.giveup'), { t: 'GIVEUP' }));
    box.append(c);
  }
}

// After landing: a centred popup for buying a free plot or buying a rival's plot back.
// Returns {kind, i, key} while it should show; closing it remembers the step in A.offerOff.
function offerFor() {
  const me = mySeat();
  if (S.phase !== 'PLAY' || me < 0 || me !== S.turn || S.seats[me].out || isBusy()) return null;
  const key = `${S.gid}|${S.rn}|${S.step}|${S.turn}`;
  if (S.step === 'DEBT') return { kind: 'DEBT', i: -1, key }; // cannot be closed: pay or go bankrupt
  if (A.offerOff === key) return null;
  if (S.step === 'BUY' && S.buy >= 0) return { kind: 'BUY', i: S.buy, key };
  const i = S.seats[me].pos;
  const o = S.own[i];
  if (o === me && canManage(me, 'BUILD', i)) return { kind: 'BUILD', i, key };
  if (S.step === 'END' && B.isProp(i) && o != null && o !== me && !S.seats[o].out) return { kind: 'BUYOUT', i, key };
  return null;
}
const key0 = (of, p, o, lv) => JSON.stringify([of, p.money, o, lv, S.mort[of.i], I.lang, S.own]);
// "Build on X?" right after stopping on your own plot: one house, or several at once.
function renderBuildOffer(modal, of, key) {
  if (keysR.offer === key) return;
  keysR.offer = key;
  const me = mySeat();
  const p = S.seats[me];
  const i = of.i;
  const t = B.TILES[i];
  const lv = S.lvl[i] || 0;
  const cap = buildCap(i);
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const h = el('h3');
  const sw = el('span', 'tcolor');
  sw.style.background = B.GROUPS[t.g].c;
  h.append(sw, B.tileName(i, I.lang));
  const lvName = k => (k === 0 ? tr('rent.0') : k === 5 ? tr('rent.5') : tr('rent.n', { n: k }));
  panel.append(h, el('p', 'note', B.GROUPS[t.g][I.lang === 'vi' ? 'vi' : 'en']), el('p', 'oq', tr('offer.build', { tile: B.tileName(i, I.lang) })));
  const info = el('p', 'oinfo');
  info.append(K.digits(tr('offer.has', { what: lvName(lv), amt: fmtNum(rentNow(i)) })));
  const nx = el('p', 'oprice');
  nx.append(K.digits(tr('offer.next', { what: lvName(lv + 1), amt: fmtNum(t.rent[lv + 1]) })));
  const capN = el('p', 'note');
  capN.append(K.digits(cap === 5 ? tr('offer.capHotel') : tr('offer.cap', { n: cap })));
  panel.append(info, nx, capN);
  const btns = el('div', 'panel-btns');
  const afford = Math.floor(p.money / t.house);
  const many = Math.min(cap - lv, afford);
  btns.append(sbtn('go', lv === 4 ? `🏨 ${tr('pop.hotel', { price: fmtNum(t.house) })}` : `🏠 ${tr('offer.build1', { price: fmtNum(t.house) })}`, () => toOwner({ t: 'BUILD', i, n: 1 })));
  if (many >= 2) btns.append(sbtn('go', tr('offer.buildN', { what: lvName(lv + many), price: fmtNum(many * t.house) }), () => toOwner({ t: 'BUILD', i, n: many })));
  const later = sbtn('', tr('offer.noBuild'), () => closeOffer(of.key, 'BUILD', i));
  btns.append(later);
  panel.append(btns);
  countdown(later, tr('offer.noBuild'), OFFER_WAIT_MS, key, () => closeOffer(of.key, 'BUILD', i));
}
// Every way to raise cash in debt, cheapest first. "loss" = money gone for good:
// mortgage costs only the 10% extra to unmortgage, a house sells at half its cost,
// a plot sells at 70% of its price.
function debtOptions(me) {
  const out = [];
  Object.keys(S.own).map(Number).filter(i => S.own[i] === me).forEach(i => {
    const t = B.TILES[i];
    const tile = B.tileName(i, I.lang);
    if (canManage(me, 'SELL', i)) out.push({ t: 'SELL', i, gain: t.house / 2, loss: t.house / 2, label: tr('opt.sell', { tile, gain: fmtNum(t.house / 2) }) });
    if (canManage(me, 'MORT', i)) {
      const gain = B.mortgageValue(i);
      out.push({ t: 'MORT', i, gain, loss: B.unmortgageCost(i) - gain, back: B.unmortgageCost(i), label: tr('opt.mort', { tile, gain: fmtNum(gain) }) });
    }
    if (canManage(me, 'SELLP', i)) {
      const gain = S.mort[i] ? B.sellValue(i) - B.unmortgageCost(i) : B.sellValue(i);
      if (gain > 0) out.push({ t: 'SELLP', i, gain, loss: t.price - B.sellValue(i), label: tr('opt.sellp', { tile, gain: fmtNum(gain) }) });
    }
  });
  return out.sort((a, b) => a.loss - b.loss || b.gain - a.gain);
}
function renderDebtOffer(modal, key) {
  if (keysR.offer === key) return;
  keysR.offer = key;
  const me = mySeat();
  const p = S.seats[me];
  const owe = -p.money;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  modal.classList.add('debt');
  const h = el('h3', 'dtitle');
  h.append(K.digits(tr('debt.title', { amt: fmtNum(owe) })));
  panel.append(h, el('p', 'note', tr('debt.sub')));
  const list = el('div', 'dlist');
  const opts = debtOptions(me);
  opts.forEach((o, k) => {
    const b = el('button', `dopt${k === 0 ? ' best' : ''}${o.gain >= owe ? ' enough' : ''}`);
    b.type = 'button';
    const main = el('span', 'dl');
    main.append(K.digits(o.label));
    const sub = el('span', 'ds');
    const bits = [tr('debt.loss', { amt: fmtNum(o.loss) })];
    if (o.back) bits.push(tr('debt.back', { amt: fmtNum(o.back) }));
    if (o.gain >= owe) bits.push(tr('debt.enough'));
    sub.append(K.digits(bits.join(' · ')));
    if (k === 0) main.prepend(el('b', 'dbest', tr('debt.best')));
    b.append(main, sub);
    b.onclick = () => {
      SFX.click();
      toOwner({ t: o.t, i: o.i });
    };
    list.append(b);
  });
  if (!opts.length) list.append(el('p', 'note', tr('debt.none')));
  const btns = el('div', 'panel-btns');
  btns.append(sbtn('', tr('act.giveup'), () => toOwner({ t: 'GIVEUP' })));
  panel.append(list, btns);
}
function closeOffer(key, t, i) {
  A.offerOff = key;
  A.offerDecl = t ? { key, t, i } : null;
  render();
}
function renderOffer() {
  const modal = $('#offer');
  const of = offerFor();
  modal.hidden = !of;
  if (!of || of.kind !== 'DEBT') modal.classList.remove('debt');
  if (!of) {
    keysR.offer = '';
    return;
  }
  const me = mySeat();
  const p = S.seats[me];
  const { i, kind } = of;
  const t = B.TILES[i];
  const o = S.own[i];
  const lv = S.lvl[i] || 0;
  if (kind === 'BUILD') return renderBuildOffer(modal, of, key0(of, p, o, lv));
  if (kind === 'DEBT') return renderDebtOffer(modal, JSON.stringify([of, p.money, S.own, S.lvl, S.mort, I.lang]));
  const price = kind === 'BUY' ? t.price : B.buyoutCost(i, lv);
  const key = JSON.stringify([of, p.money, o, lv, S.mort[i], I.lang]);
  if (keysR.offer === key) return;
  keysR.offer = key;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const h = el('h3');
  const sw = el('span', 'tcolor');
  sw.style.background = B.GROUPS[t.g].c;
  h.append(sw, B.tileName(i, I.lang));
  panel.append(h, el('p', 'note', B.GROUPS[t.g][I.lang === 'vi' ? 'vi' : 'en']));
  const q = el('p', 'oq');
  if (kind === 'BUY') q.textContent = tr('offer.buy');
  else q.append(trN('offer.from', { tile: B.tileName(i, I.lang) }, { who: o }, '18px', true));
  panel.append(q);
  const info = el('p', 'oinfo');
  const what = lv === 0 ? tr('rent.0') : lv === 5 ? tr('rent.5') : tr('rent.n', { n: lv });
  info.append(K.digits(kind === 'BUY' ? tr('offer.rent', { amt: fmtNum(B.rentOf(i, 0, false)) }) : tr('offer.has', { what, amt: fmtNum(rentNow(i)) })));
  const pr = el('p', 'oprice');
  pr.append(K.digits(tr(kind === 'BUY' ? 'offer.price' : 'offer.priceBack', { price: fmtNum(price) })));
  panel.append(info, pr);
  const can = kind === 'BUY' ? p.money >= price : canBuyout(me, i);
  if (!can) panel.append(el('p', 'note owhy', S.mort[i] && kind !== 'BUY' ? tr('pop.whyMortTile') : tr('pop.whyBuyMoney', { price: fmtNum(price) })));
  const no = () => (kind === 'BUY' ? toOwner({ t: 'SKIP' }) : closeOffer(of.key, 'BUYOUT', i));
  const btns = el('div', 'panel-btns');
  const noBtn = sbtn('', kind === 'BUY' ? tr('act.skip') : tr('offer.no'), no);
  btns.append(
    sbtn('go', kind === 'BUY' ? tr('act.buy', { tile: B.tileName(i, I.lang), price: fmtNum(price) }) : tr('offer.yes', { price: fmtNum(price) }), () => toOwner({ t: kind, i }), !can),
    noBtn
  );
  panel.append(btns);
  // a buyout is only a suggestion: it closes by itself (buying a free plot waits for the turn timer)
  if (can && kind === 'BUYOUT') countdown(noBtn, tr('offer.no'), OFFER_WAIT_MS, key, no);
  // nothing to decide: show why for a moment, then move on by itself
  clearTimeout(A.offerT);
  if (!can) {
    panel.append(el('p', 'note oauto', tr('offer.auto')));
    A.offerT = setTimeout(() => {
      const now = offerFor();
      if (now && now.key === of.key) no();
    }, 3200);
  }
}

function renderFeed() {
  const f = $('#feed');
  const last = S.phase === 'LOBBY' ? null : S.feed[S.feed.length - 1];
  f.hidden = !last;
  if (!last) return;
  const key = JSON.stringify([last, I.lang, mySeat(), S.feed.length, S.gid]);
  if (f.dataset.k !== key) {
    f.dataset.k = key;
    f.replaceChildren(feedNode(last));
  }
}
function feedNode(f) {
  const p = { ...f.p };
  const seats = {};
  if (p.a != null) seats.a = p.a;
  if (p.b != null) seats.b = p.b;
  delete p.a;
  delete p.b;
  if (p.tile != null) p.tile = B.tileName(p.tile, I.lang);
  if (p.amt != null) p.amt = fmtNum(p.amt);
  return trN(f.k, p, seats);
}

// ---------------------------------------------------------------- lobby
function myWatchPref() {
  try {
    return localStorage.getItem('ctp-watch') === '1';
  } catch (err) {
    return false;
  }
}
function setWatchPref(on) {
  try {
    localStorage.setItem('ctp-watch', on ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
}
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
function renderLobby() {
  const modal = $('#lobby');
  const show = S.phase === 'LOBBY' && !document.body.classList.contains('mini');
  modal.hidden = !show;
  if (!show) {
    keysR.lobby = '';
    return;
  }
  const players = S.order.filter(id => !S.watch[id]).slice(0, MAX_SEATS);
  const watchers = S.order.filter(id => !players.includes(id));
  const owner = ss.isOwner();
  const key = JSON.stringify([players, watchers.length, S.settings, I.lang, owner, ss.me.id, !!S.watch[ss.me.id]]);
  if (keysR.lobby === key) return;
  keysR.lobby = key;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  panel.append(el('h2', null, tr('lobby.title')), el('h3', null, tr('lobby.seats')));
  const list = el('div');
  list.id = 'lobby-seats';
  for (let k = 0; k < MAX_SEATS; k++) {
    const row = el('div', `lrow${players[k] ? '' : ' empty'}`);
    const dot = el('div', 'dot');
    dot.style.background = B.PLAYER_COLORS[k];
    const nm = el('div', 'nmwrap');
    if (players[k]) nm.append(nameNode(players[k], '17px'));
    else nm.textContent = '—';
    row.append(dot, nm, el('span', 'tag', tr(COLOR_KEYS[k])));
    list.append(row);
  }
  panel.append(list);
  if (watchers.length) panel.append(el('p', 'note', `${tr('lobby.watch')}: ${watchers.length}`));

  const tbox = el('div', 'timebox');
  tbox.append(el('span', null, tr('lobby.time')));
  TIMES.forEach(v => {
    const b = el('button', `tbtn${S.settings.time === v ? ' on' : ''}`);
    b.type = 'button';
    b.append(K.digits(v ? `${v}s` : '∞'));
    b.disabled = !owner;
    b.onclick = () => toOwner({ t: 'SET', time: v, len: S.settings.len, goal: S.settings.goal });
    tbox.append(b);
  });
  const lbox = el('div', 'timebox');
  lbox.append(el('span', null, tr('lobby.len')));
  LENS.forEach(v => {
    const b = el('button', `tbtn${S.settings.len === v ? ' on' : ''}`);
    b.type = 'button';
    b.append(K.digits(v ? tr('lobby.min', { n: v }) : tr('lobby.unlimited')));
    b.disabled = !owner;
    b.onclick = () => toOwner({ t: 'SET', time: S.settings.time, len: v, goal: S.settings.goal });
    lbox.append(b);
  });
  const gbox = el('div', 'timebox');
  gbox.append(el('span', null, tr('lobby.goal')));
  GOALS.forEach(v => {
    const b = el('button', `tbtn${S.settings.goal === v ? ' on' : ''}`);
    b.type = 'button';
    b.append(K.digits(v ? fmtNum(v) : tr('lobby.goal.none')));
    b.disabled = !owner;
    b.onclick = () => toOwner({ t: 'SET', time: S.settings.time, len: S.settings.len, goal: v });
    gbox.append(b);
  });
  panel.append(tbox, lbox, gbox);

  const btns = el('div', 'panel-btns');
  const watching = !!S.watch[ss.me.id];
  btns.append(
    sbtn('', watching ? tr('lobby.play') : tr('lobby.justWatch'), () => {
      setWatchPref(!watching);
      toOwner({ t: 'WATCH', on: !watching });
    })
  );
  if (owner) {
    btns.append(sbtn('', tr('act.shuffle'), () => toOwner({ t: 'SHUFFLE' })));
    btns.append(sbtn('go', tr('act.start'), () => toOwner({ t: 'START' }), players.length < 2));
  }
  panel.append(btns);
  if (!owner) panel.append(el('p', 'note', tr('lobby.waitHost')));
  else if (players.length < 2) panel.append(el('p', 'note', tr('lobby.need2')));
}

// ---------------------------------------------------------------- result
function renderResult() {
  const modal = $('#result');
  const show = S.phase === 'OVER';
  modal.hidden = !show;
  if (!show) {
    keysR.result = '';
    return;
  }
  const key = `${S.gid}|${I.lang}|${ss.isOwner()}`;
  if (keysR.result === key) return;
  keysR.result = key;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const w = S.result[0];
  const wh = el('h3');
  wh.append(trN('result.winner', {}, { who: w }, '20px'));
  panel.append(el('h2', null, tr('result.title')), wh);
  const max = Math.max(1, ...S.result.map(si => (S.final ? S.final[si] : 0)));
  S.result.forEach((si, k) => {
    const p = S.seats[si];
    const row = el('div', `rrow${k === 0 ? ' first' : ''}`);
    const dot = el('div', 'dot');
    dot.style.background = B.PLAYER_COLORS[si];
    const nm = el('div', 'nmwrap');
    nm.append(nameNode(p.id, '17px'));
    const v = S.final ? S.final[si] : 0;
    const val = el('div', 'val');
    val.append(K.digits(p.out ? tr('badge.out') : money(v)));
    const bar = el('i', 'abar');
    bar.style.setProperty('--pct', `${p.out ? 0 : Math.round((v / max) * 100)}%`);
    bar.style.setProperty('--bc', B.PLAYER_COLORS[si]);
    row.append(el('div', 'rk', String(k + 1)), dot, nm, val, bar);
    panel.append(row);
  });
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) panel.append(rate);
  if (ss.isOwner()) {
    const btns = el('div', 'panel-btns');
    btns.append(sbtn('', tr('result.lobby'), () => toOwner({ t: 'LOBBY' })), sbtn('go', tr('result.again'), () => toOwner({ t: 'START' })));
    panel.append(btns);
  } else panel.append(el('p', 'note', tr('lobby.waitHost')));
}

// ---------------------------------------------------------------- tile popup
function renderTilePop() {
  const modal = $('#tilepop');
  const i = tileOpen;
  modal.hidden = i < 0;
  if (i < 0) {
    keysR.tile = '';
    return;
  }
  const me = mySeat();
  const t = B.TILES[i];
  const o = S.phase === 'LOBBY' ? null : S.own[i];
  const lv = S.phase === 'LOBBY' ? 0 : S.lvl[i] || 0;
  const key = JSON.stringify([i, o, lv, me >= 0 ? S.seats[me].money : 0, S.turn, S.step, S.phase, I.lang, S.own, S.lvl, S.mort]);
  if (keysR.tile === key) return;
  keysR.tile = key;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const h = el('h3');
  const sw = el('span', 'tcolor');
  sw.style.background = B.GROUPS[t.g].c;
  h.append(sw, B.tileName(i, I.lang));
  panel.append(h, el('p', 'note', B.GROUPS[t.g][I.lang === 'vi' ? 'vi' : 'en']));
  const own = el('p');
  if (o == null) own.textContent = tr('pop.none');
  else {
    own.replaceChildren(trN('pop.owner', {}, { who: o }));
    own.style.color = B.PLAYER_COLORS[o];
  }
  panel.append(own);
  if (S.mort[i] && o != null) panel.append(el('p', 'note', tr('pop.mortaged')));
  const pr = el('p');
  pr.append(K.digits(`${tr('pop.price', { price: fmtNum(t.price) })} · ${tr('pop.houseCost', { price: fmtNum(t.house) })}`));
  panel.append(pr);
  const full = o != null && groupInfo(i).full;
  for (let k = 0; k <= 5; k++) {
    const line = el('div', `rentline${o != null && k === lv && !S.mort[i] ? ' now' : ''}`);
    const label = k === 0 ? tr(full ? 'rent.full' : 'rent.0') : k === 5 ? tr('rent.5') : tr('rent.n', { n: k });
    const v = el('span');
    v.append(K.digits(money(k === 0 ? B.rentOf(i, 0, full) : t.rent[k])));
    line.append(el('span', 'k', label), v);
    panel.append(line);
  }
  const btns = el('div', 'panel-btns');
  const opts = [
    ['BUILD', lv === 4 ? tr('pop.hotel', { price: fmtNum(t.house) }) : tr('pop.build', { price: fmtNum(t.house) })],
    ['SELL', tr('pop.sell', { gain: fmtNum(t.house / 2) })],
    ['MORT', tr('pop.mort', { gain: fmtNum(B.mortgageValue(i)) })],
    ['UNMORT', tr('pop.unmort', { price: fmtNum(B.unmortgageCost(i)) })],
    ['SELLP', tr('pop.sellp', { gain: fmtNum(S.mort[i] ? B.sellValue(i) - B.unmortgageCost(i) : B.sellValue(i)) })],
  ];
  if (o === me && me >= 0) {
    opts.forEach(([kind, label]) => {
      if (kind === 'UNMORT' && !S.mort[i]) return;
      if (kind === 'MORT' && S.mort[i]) return;
      if (kind === 'SELL' && lv === 0) return;
      if (kind === 'BUILD' && lv >= 5) return;
      btns.append(sbtn(kind === 'BUILD' ? 'go' : '', label, () => toOwner({ t: kind, i }), !canManage(me, kind, i)));
    });
    if (me !== S.turn && S.phase === 'PLAY') panel.append(el('p', 'note', tr('pop.yourTurn')));
    else {
      const why = buildWhy(me, i);
      if (why) panel.append(el('p', 'note', tr(why.k, why.p)));
    }
  } else if (S.phase === 'PLAY' && o != null && me >= 0) {
    const price = B.buyoutCost(i, lv);
    const q = el('p', 'oq');
    q.append(trN('offer.from', { tile: B.tileName(i, I.lang) }, { who: o }, '16px', true));
    panel.append(q);
    btns.append(sbtn('go', tr('offer.yes', { price: fmtNum(price) }), () => toOwner({ t: 'BUYOUT', i }), !canBuyout(me, i)));
    if (S.mort[i]) panel.append(el('p', 'note', tr('pop.whyMortTile')));
    else if (me !== S.turn) panel.append(el('p', 'note', tr('pop.yourTurn')));
    else if (S.seats[me].money < price) panel.append(el('p', 'note', tr('pop.whyBuyMoney', { price: fmtNum(price) })));
  }
  btns.append(
    sbtn('', tr('pop.close'), () => {
      tileOpen = -1;
      render();
    })
  );
  panel.append(btns);
}

// ---------------------------------------------------------------- chance card
let cardTimer = 0;
// The Lucky Wheel: 12 slices, one per event; it spins to the slice the owner picked.
// Returns how long the board should wait (ms).
function wheelLabel(ev) {
  const amt = ev.t === 'go' ? B.GO_BONUS : ev.amt;
  if (ev.t === 'move') return `➡️${B.tileName(ev.to, I.lang)}`;
  if (ev.t === 'go') return `🏁+${fmtNum(amt)}`;
  if (ev.t === 'jail') return '🚔';
  const icon = { 'bank+': '💰+', 'bank-': '💸−', 'all+': '🎁+', 'all-': '🤝−' }[ev.t];
  return `${icon}${fmtNum(amt)}`;
}
// good slices get fireworks, bad ones a storm; only transform/opacity animate, and fewer
// pieces on slow devices (lite) or none but a flash (lite2)
const WHEEL_MOOD = { 'bank+': 1, go: 1, 'all+': 1, 'bank-': -1, jail: -1, 'all-': -1 };
function wheelWeather(modal, mood) {
  modal.querySelectorAll('.wfx').forEach(n => n.remove());
  if (!mood || reduced()) return;
  const lite = document.body.classList.contains('lite');
  const lite2 = document.body.classList.contains('lite2');
  const fx = el('div', `wfx ${mood > 0 ? 'fw' : 'storm'}`);
  if (mood > 0) {
    const COLS = ['#ffcd75', '#a7f070', '#73eff7', '#ff6b6b', '#c792ff', '#f4f4f4'];
    const bursts = lite2 ? 2 : lite ? 3 : 5;
    const per = lite2 ? 10 : lite ? 12 : 16;
    for (let b = 0; b < bursts; b++) {
      const burst = el('div', 'burst');
      burst.style.left = `${[18, 82, 50, 28, 72][b]}%`;
      burst.style.top = `${[22, 26, 12, 62, 58][b]}%`;
      const core = el('b', 'core');
      core.style.animationDelay = `${b * 330}ms`;
      burst.append(core);
      for (let k = 0; k < per; k++) {
        const s = el('i');
        const a = (Math.PI * 2 * k) / per;
        const d = 90 + Math.random() * 60;
        s.style.setProperty('--dx', `${Math.round(Math.cos(a) * d)}px`);
        s.style.setProperty('--dy', `${Math.round(Math.sin(a) * d)}px`);
        s.style.background = COLS[(b + k) % COLS.length];
        s.style.animationDelay = `${b * 330}ms`;
        burst.append(s);
      }
      fx.append(burst);
    }
  } else {
    fx.append(el('div', 'cloudbar'));
    const drops = lite2 ? 10 : lite ? 18 : 32;
    for (let k = 0; k < drops; k++) {
      const d = el('i', 'drop');
      d.style.left = `${(k * 37) % 100}%`;
      d.style.animationDelay = `${-((k * 173) % 600)}ms`;
      fx.append(d);
    }
    fx.append(el('div', 'flash'));
  }
  modal.prepend(fx);
}
function showWheel(ei, si) {
  const ev = B.EVENTS[ei];
  if (!ev || document.body.classList.contains('mini')) return 300;
  const modal = $('#evtcard');
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const N = B.EVENTS.length;
  const SL = 360 / N;
  const COLS = ['#ff6b6b', '#ffcd75', '#a7f070', '#73eff7', '#41a6f6', '#c792ff'];
  const wheel = el('div', 'wheel');
  wheel.style.background = `conic-gradient(${B.EVENTS.map((_, k) => `${COLS[k % COLS.length]} ${k * SL}deg ${(k + 1) * SL}deg`).join(',')})`;
  B.EVENTS.forEach((e, k) => {
    const lab = el('span', 'wl');
    lab.style.transform = `rotate(${k * SL + SL / 2}deg)`;
    lab.append(el('b', null, wheelLabel(e)));
    wheel.append(lab);
  });
  const res = el('div', 'big wres');
  const amt = ev.t === 'go' ? B.GO_BONUS : ev.amt;
  res.append(K.digits(tr(`evt.${ev.t}`, { amt: fmtNum(amt || 0), tile: ev.to != null ? B.tileName(ev.to, I.lang) : '' })));
  // the real total for "everyone pays you" / "pay everyone": number of players still in the game
  const c = S.card;
  if ((ev.t === 'all+' || ev.t === 'all-') && c && c.seat === si && c.tot != null) {
    res.append(el('br'), el('small', 'wtot', tr(ev.t === 'all+' ? 'evt.tot+' : 'evt.tot-', { n: c.k, tot: fmtNum(c.tot) })));
  }
  const wrap = el('div', 'wheelwrap');
  wrap.append(wheel, el('div', 'wpin'), el('div', 'whub', '🎡'));
  const who = el('p', 'note');
  who.classList.add('tn', 'col');
  who.append(seatChip(si, '17px', 'center'));
  panel.append(el('h2', null, `🎡 ${tr('evt.title')}`), who, wrap, res);
  modal.hidden = false;
  SFX.card();
  // land the middle of slice ei under the pin at the top, after 5 full turns
  const end = 360 * 5 + (360 - (ei * SL + SL / 2));
  const spin = reduced() ? 0 : 3800;
  wheel.style.transition = 'none';
  wheel.style.transform = 'rotate(0deg)';
  void wheel.offsetWidth;
  wheel.style.transition = `transform ${spin}ms cubic-bezier(.15,.85,.25,1)`;
  wheel.style.transform = `rotate(${end}deg)`;
  clearTimeout(cardTimer);
  const mood = WHEEL_MOOD[ev.t] || 0;
  setTimeout(() => {
    res.classList.add('show');
    SFX.coin();
    wheelWeather(modal, mood);
  }, spin);
  const stay = mood ? 2300 : 1600;
  cardTimer = setTimeout(() => {
    modal.hidden = true;
    modal.querySelectorAll('.wfx').forEach(n => n.remove());
  }, spin + stay);
  return spin + stay + 100;
}

// ---------------------------------------------------------------- wardrobe
let wardOpen = false;
let wardNote = '';
function setWardrobe(on) {
  wardOpen = on;
  wardNote = '';
  $('#wardrobe').hidden = !on;
  if (on) {
    $('#look-btn').classList.remove('new');
    renderWardrobe();
  }
}
function wearLook(l) {
  LK.setLook(l);
  toOwner({ t: 'LOOK', look: LK.myLook() });
  renderWardrobe();
}
function renderWardrobe() {
  if (!wardOpen) return;
  const panel = $('#wardrobe .panel');
  const cur = LK.myLook();
  const prog = LK.prog();
  const me = mySeat();
  const col = B.PLAYER_COLORS[me >= 0 ? me : Math.max(0, S.order.filter(id => !S.watch[id]).indexOf(ss.me.id))] || B.PLAYER_COLORS[0];
  panel.replaceChildren();
  panel.append(el('h2', null, `👕 ${tr('wd.title')}`));
  const pv = el('div', 'pv');
  const world = el('div', 'pv-world');
  const fig = makeFigure(cur, col, 3, true);
  fig.style.left = `${70 - 30}px`;
  fig.style.top = `${70 - 15}px`;
  const pad = el('div', 'pv-pad');
  world.append(pad, fig);
  pv.append(world);
  panel.append(pv);
  const row = (label, items, isOn, onPick, chip) => {
    const r = el('div', 'wd-row');
    r.append(el('span', 'wd-k', label));
    const box = el('div', 'wd-chips');
    items.forEach((it, k) => {
      const open = LK.unlocked(it, prog);
      const b = el('button', `wd-chip${isOn(it, k) ? ' on' : ''}${open ? '' : ' locked'}`);
      b.type = 'button';
      chip(b, it, k);
      if (!open) b.append(el('i', 'lock', '🔒'));
      b.onclick = () => {
        SFX.click();
        if (!open) {
          const n = LK.NEED[it];
          wardNote = `🔒 ${tr(`item.${it}`)}: ${tr(`need.${n.k}`, { n: n.n })} (${Math.min(prog[n.k], n.n)}/${n.n})`;
          return renderWardrobe();
        }
        wardNote = '';
        onPick(it, k);
      };
      box.append(b);
    });
    r.append(box);
    panel.append(r);
  };
  const swatch = c => (b, it) => {
    b.style.background = typeof it === 'string' && it[0] === '#' ? it : c;
  };
  // one-tap costumes
  const sets = el('div', 'wd-row');
  sets.append(el('span', 'wd-k', tr('wd.set')));
  const sbox = el('div', 'wd-chips');
  Object.keys(LK.SETS).forEach(name => {
    const st = LK.SETS[name];
    const open = LK.setOpen(name, prog);
    const on = cur.h === st.h && cur.o === st.o && cur.x === st.x;
    const b = el('button', `wd-chip set${on ? ' on' : ''}${open ? '' : ' locked'}`);
    b.type = 'button';
    b.textContent = LK.SET_ICON[name];
    b.title = tr(`set.${name}`);
    if (!open) b.append(el('i', 'lock', '🔒'));
    b.onclick = () => {
      SFX.click();
      if (!open) {
        const it = ['h', 'o', 'x'].map(k => st[k]).find(x => !LK.unlocked(x, prog));
        const n = LK.NEED[it];
        wardNote = `🔒 ${tr(`set.${name}`)}: ${tr(`need.${n.k}`, { n: n.n })} (${Math.min(prog[n.k], n.n)}/${n.n})`;
        return renderWardrobe();
      }
      wardNote = `${LK.SET_ICON[name]} ${tr(`set.${name}`)}`;
      wearLook({ ...cur, ...st });
    };
    sbox.append(b);
  });
  sets.append(sbox);
  panel.append(sets);
  row(tr('wd.skin'), LK.SKIN, (it, k) => cur.s === k, (it, k) => wearLook({ ...cur, s: k }), swatch());
  row(tr('wd.hairc'), LK.HAIRC, (it, k) => cur.hc === k, (it, k) => wearLook({ ...cur, hc: k }), swatch());
  row(tr('wd.hat'), LK.HATS, it => cur.h === it, it => wearLook({ ...cur, h: it }), (b, it) => {
    b.textContent = LK.ICON[it];
    b.title = tr(`item.${it}`);
  });
  row(tr('wd.shirt'), LK.SHIRTS, it => cur.o === it, it => wearLook({ ...cur, o: it }), (b, it) => {
    b.textContent = LK.ICON[it];
    b.title = tr(`item.${it}`);
  });
  row(tr('wd.extra'), LK.EXTRAS, it => cur.x === it, it => wearLook({ ...cur, x: it }), (b, it) => {
    b.textContent = LK.ICON[it];
    b.title = tr(`item.${it}`);
  });
  row(tr('wd.pants'), LK.PANTS, (it, k) => cur.p === k, (it, k) => wearLook({ ...cur, p: k }), swatch());
  const note = el('p', 'note wd-note');
  note.append(K.digits(wardNote || tr('wd.hint')));
  panel.append(note);
  const rec = el('p', 'note wd-rec');
  rec.append(K.digits(`🎲 ${prog.games} · 🏆 ${prog.wins} · 📜 ${prog.plots} · 🏠 ${prog.houses} · 🏨 ${prog.hotels} · 👑 ${prog.monos}`));
  panel.append(rec);
  const btns = el('div', 'panel-btns');
  btns.append(
    sbtn('', `🎲 ${tr('wd.random')}`, () => {
      const pick = a => a[Math.floor(Math.random() * a.length)];
      const okH = LK.HATS.filter(it => LK.unlocked(it, prog));
      const okO = LK.SHIRTS.filter(it => LK.unlocked(it, prog));
      const okX = LK.EXTRAS.filter(it => LK.unlocked(it, prog));
      const okS = Object.keys(LK.SETS).filter(n => LK.setOpen(n, prog));
      const base = { s: cur.s, hc: Math.floor(Math.random() * LK.HAIRC.length), p: Math.floor(Math.random() * LK.PANTS.length) };
      // half the time a whole costume, otherwise a mix (extras stay rare so it does not look busy)
      if (okS.length && Math.random() < 0.5) wearLook({ ...base, ...LK.SETS[pick(okS)] });
      else wearLook({ ...base, h: pick(okH), o: pick(okO), x: Math.random() < 0.35 ? pick(okX) : 'none' });
    }),
    sbtn('go', tr('wd.done'), () => setWardrobe(false))
  );
  panel.append(btns);
}

// ---------------------------------------------------------------- help
let helpOpen = false;
function setHelp(on) {
  helpOpen = on;
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const body = el('div', 'body');
  body.append(K.digits(tr('help.body')));
  const btns = el('div', 'panel-btns');
  btns.append(sbtn('go', tr('help.ok'), () => setHelp(false)));
  panel.append(el('h2', null, tr('help.title')), body, K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
}

// ---------------------------------------------------------------- render
function render() {
  document.documentElement.lang = I.lang;
  const rb = $('#react-btn');
  if (rb && rb.title !== tr('rx.title')) rb.title = rb.ariaLabel = tr('rx.title');
  SFX.music(true, { calm: S.phase !== 'PLAY' });
  renderHead();
  renderPlayers();
  renderActions();
  renderFeed();
  renderLobby();
  renderResult();
  renderTilePop();
  renderOffer();
  renderTiles();
  renderDice();
  renderDicePad();
  renderHomes();
  renderPot();
}
function setLang(l) {
  I.set(l);
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  relabel();
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (helpOpen) setHelp(true);
  renderWardrobe();
  render();
}

// ---------------------------------------------------------------- wiring
buildBoard();
setupZoom();
fit();
window.addEventListener('resize', fit);
if (window.F4TAudio) window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang });
if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  SFX.click();
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});
$('#look-btn').addEventListener('click', () => {
  SFX.click();
  setWardrobe(!wardOpen);
});
$('#help-btn').addEventListener('click', () => {
  SFX.click();
  setHelp(!helpOpen);
});
$('#lang-btn').addEventListener('click', () => {
  SFX.click();
  setLang(I.lang === 'vi' ? 'en' : 'vi');
});
$('#wardrobe').addEventListener('click', e => e.target === e.currentTarget && setWardrobe(false));
['#tilepop', '#help', '#evtcard'].forEach(sel =>
  $(sel).addEventListener('click', e => {
    if (e.target !== e.currentTarget) return;
    if (sel === '#tilepop') tileOpen = -1;
    if (sel === '#help') helpOpen = false;
    e.currentTarget.hidden = true;
    render();
  })
);
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    tileOpen = -1;
    if (wardOpen) setWardrobe(false);
    setHelp(false);
    $('#evtcard').hidden = true;
    render();
    return;
  }
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && !/INPUT|TEXTAREA|BUTTON/.test(document.activeElement.tagName)) {
    const me = mySeat();
    if (S.phase !== 'PLAY' || me !== S.turn || isBusy()) return;
    e.preventDefault();
    if (S.step === 'ROLL') toOwner({ t: 'ROLL' });
    else if (S.step === 'JAIL') toOwner({ t: 'JROLL' });
    else if (S.step === 'END') toOwner({ t: 'END' });
  }
});

setInterval(() => {
  ownerTick();
  stepTokens();
  tickPets();
  renderDice();
  updateTimer();
  flushFx();
}, 140);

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
  const mini = ss.displayMode === 'MINIMIZED';
  document.body.classList.toggle('mini', mini);
  sound.mute(mini);
  SFX.mute(mini);
  if (mini) {
    tileOpen = -1;
    setHelp(false);
    $('#evtcard').hidden = true;
  }
  fit();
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
  if (ss.isOwner()) {
    ownerSyncOrder();
    if (myWatchPref()) S.watch[ss.me.id] = 1;
    S.look[ss.me.id] = LK.myLook();
    push();
  } else toOwner({ t: 'HELLO', watch: myWatchPref(), look: LK.myLook() });
  render();
});

render();
f4t.sendReady();

if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__ctp = {
    get S() {
      return S;
    },
    get O() {
      return O;
    },
    ss,
    toOwner,
    isBusy,
    A,
    keysR,
    render,
    mySeat,
    push,
  };

// Cờ Cá Ngựa — a Free4Talk External App: the Vietnamese horse race board game for 2–4 seats, bots fill in.
// The host's browser (the room OWNER at first) runs the table: it rolls the dice, checks every move with
// rules.js and broadcasts STATE. Everything is public, so if the host leaves the next player carries on.
// Clients send requests (ROLL, MOVE…) and play the roll / move of each STATE as an animation, one after another.

const f4t = window.Free4Talk();
const K = window.F4TKit;
const R = window.CN_RULES;
const A = window.CN_ART;
const N = window.CN_ANIM;
const { $, el, sound } = K;
const V = A.V;
const ss = K.session(f4t);
const I = K.i18n(window.CN_I18N, 'cangua-lang');
const tr = (k, p) => I.tr(k, p);

const GAME_ID = 'co-ca-ngua';
const GAME_NAME = 'Cờ Cá Ngựa';
const OPTS = { dice: [2, 1], horses: [4, 2], block: [1, 0], first: [0, 1], time: [15, 30, 60], lv: [1, 2, 3] };
const SLACK = 1200; // ms added to every turn for network delay
const ROLL_MS = (A.SHAKE + A.THROW) * 1000 + 150;
const PASS_MS = 1000; // how long "no horse can move" stays up
const MISS = 2; // turns missed in a row before the bot plays for somebody
const dev = window.location.href.indexOf('http://localhost:3456/') === 0;
const clone = o => JSON.parse(JSON.stringify(o));
const clamp = A.clamp;
const legs = a => a.evs || (a.ev ? [a.ev] : []); // ev: a host still on v1.0

function die() {
  try {
    const a = new Uint8Array(1);
    do crypto.getRandomValues(a);
    while (a[0] >= 252); // 252 = 6 * 42: every face equally likely
    return 1 + (a[0] % 6);
  } catch (err) {
    return 1 + Math.floor(Math.random() * 6);
  }
}
const store = {
  get(k) {
    try {
      return JSON.parse(localStorage.getItem(k) || 'null');
    } catch (err) {
      return null;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (err) {
      /* storage blocked */
    }
  },
};

// ---------------------------------------------------------------- public state (everyone gets it)
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | OVER
  host: '',
  gid: 0, // this game
  seats: [null, null, null, null], // per colour: { id, bot (0 = person), lv (left the room), miss, away }
  settings: { dice: 2, horses: 4, block: 1, first: 0, time: 30, lv: 2 },
  g: null, // rules.js state
  step: '', // ROLL | MOVE | PASS
  tk: 0, // step counter: requests for an old step are ignored
  fx: 0,
  roll: null, // { n, c, d } the last roll
  act: null, // { n, evs } the last move, leg by leg (several when horses are kicked in a row)
  wins: {}, // id -> games won here
  voidN: 0,
};
// owner only: clocks (this machine's time)
const O = { deadline: 0, lock: 0, bot: 0 };
const D = { deadline: 0, total: 1 }; // client clock
const isBot = s => !!s && (!!s.bot || !!s.lv || !!s.away);
const mySeat = () => S.seats.findIndex(s => s && !s.bot && s.id === ss.me.id);
const mini = () => document.body.classList.contains('mini');
const smallView = () => document.body.classList.contains('sm') || V.port;
const botName = () => `${tr('bot')} · ${tr(`lv.${S.settings.lv}`)}`;
// what a message cache key needs to know about a seat: the person, or the bot level its name shows
const whoKey = c => {
  const s = S.seats[c];
  return s ? (s.id ? `p${s.id}` : `b${S.settings.lv}${I.lang}`) : '-';
};
const diceText = d => d.join('-');

// ---------------------------------------------------------------- who runs the game
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set(); // players whose app said hello
const nextHost = (skip = '') => {
  const ids = ss.allIds().filter(id => id !== skip).sort();
  // somebody whose app is open: seated, or heard from; then anybody
  return ids.find(id => S.seats.some(s => s && !s.bot && s.id === id && !s.away)) || ids.find(id => seen.has(id) || id === ss.me.id) || ids[0] || '';
};

const rem = () => ({ d: O.deadline ? Math.max(1, O.deadline - Date.now()) : 0, l: Math.max(0, O.lock - Date.now()) });
function push() {
  const tm = rem();
  ss.broadcast({ t: 'STATE', s: S, tm });
  if (S.phase === 'PLAY') store.set('cangua-game', { at: Date.now(), me: ss.me.id, s: S });
  else store.set('cangua-game', null);
  applyState(clone(S), tm);
}
function toOwner(d) {
  if (amHost()) onOwner(ss.me.id, d);
  else if (hostId) ss.send(hostId, d);
}
function becomeHost() {
  hostId = ss.me.id;
  const old = store.get('cangua-game');
  if (old && old.me === ss.me.id && old.s && old.s.phase === 'PLAY' && Date.now() - old.at < 600000) S = old.s; // I reloaded alone: go on
  S = { ...S, host: ss.me.id };
  loadOwner();
  if (S.phase === 'PLAY') resume();
  else sit(ss.me.id);
  push();
}
function takeover() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  if (S.phase === 'PLAY') resume();
  else syncSeats();
  push();
}
// a game picked up from another host (or a reload): fresh clocks, same position
function resume() {
  syncSeats();
  S.tk++;
  setClock(600);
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

// ---------------------------------------------------------------- owner: settings, seats
function loadOwner() {
  if (S.phase !== 'LOBBY') return;
  const s = store.get('cangua-settings');
  if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
}
const seatIdx = id => S.seats.findIndex(s => s && !s.bot && s.id === id);
function sit(id, c = S.seats.findIndex(s => !s)) {
  if (c < 0 || c > 3 || S.seats[c]) return false;
  const old = seatIdx(id);
  if (old >= 0) S.seats[old] = null;
  S.seats[c] = { id, bot: 0, lv: 0, miss: 0, away: 0 };
  return true;
}
const addBot = c => !S.seats[c] && (S.seats[c] = { id: '', bot: 1, lv: 0, miss: 0, away: 0 });
function syncSeats() {
  const here = ss.allIds();
  S.seats.forEach((s, c) => {
    if (!s || s.bot) return;
    const gone = !here.includes(s.id);
    if (S.phase === 'PLAY') s.lv = gone ? 1 : 0;
    else if (gone) S.seats[c] = null;
  });
}
function toLobby() {
  S.phase = 'LOBBY';
  S.g = null;
  S.step = '';
  S.roll = S.act = null;
  S.tk++;
  O.deadline = 0;
  S.seats.forEach(s => s && ((s.miss = 0), (s.away = 0)));
  syncSeats();
}

// ---------------------------------------------------------------- owner: the game
function setClock(anim) {
  const now = Date.now();
  O.lock = now + anim;
  O.bot = 350 + Math.random() * 450;
  O.deadline = O.lock + S.settings.time * 1000 + SLACK;
}
function startGame() {
  syncSeats();
  const on = S.seats.map(s => (s ? 1 : 0));
  if (on.reduce((a, b) => a + b, 0) < 2) return;
  const { dice, horses, block, first } = S.settings;
  S.g = R.newGame(on, { dice, horses, block, first });
  const cs = [0, 1, 2, 3].filter(c => on[c]);
  S.g.t = cs[Math.floor(Math.random() * cs.length)];
  S.gid = 1 + Math.floor(Math.random() * 1e9);
  S.seats.forEach(s => s && ((s.miss = 0), (s.away = 0)));
  Object.assign(S, { phase: 'PLAY', step: 'ROLL', roll: null, act: null });
  S.tk++;
  setClock(900);
  push();
}
function doRoll() {
  const d = Array.from({ length: S.g.opt.dice }, die);
  S.g = R.roll(S.g, d);
  S.roll = { n: ++S.fx, c: S.g.t, d };
  S.step = R.legal(S.g).length ? 'MOVE' : 'PASS';
  S.tk++;
  setClock(ROLL_MS);
  push();
}
function doMove(m) {
  const r = R.apply(S.g, m);
  if (!r) return false;
  S.g = r.g;
  S.act = { n: ++S.fx, evs: r.evs };
  S.tk++;
  if (S.g.over) {
    S.phase = 'OVER';
    S.step = '';
    O.deadline = 0;
    const w = S.seats[S.g.place[0]];
    if (w && !w.bot) S.wins[w.id] = (S.wins[w.id] || 0) + 1;
  } else {
    S.step = 'ROLL';
    setClock(r.evs.reduce((a, e) => a + R.animMs(e), 0));
  }
  push();
  return true;
}
function doPass() {
  S.g = R.next(S.g);
  S.step = 'ROLL';
  S.tk++;
  setClock(100);
  push();
}
function autoPlay(lv) {
  if (S.step === 'ROLL') doRoll();
  else if (S.step === 'MOVE') doMove(R.best(S.g, lv));
}
function ownerTick() {
  if (!amHost() || !ss.started) return;
  if (S.phase !== 'PLAY') {
    // the room owner came back: hand the waiting room back to them
    if (S.phase === 'LOBBY' && !ss.isOwner()) {
      const o = ss.participants.find(p => p.role === 'OWNER');
      if (o && seen.has(o.id)) {
        S = { ...S, host: o.id };
        push();
        hostId = o.id;
      }
    }
    return;
  }
  const now = Date.now();
  if (S.step === 'PASS') return now >= O.lock + PASS_MS && doPass();
  const s = S.seats[S.g.t];
  if (isBot(s)) return now >= O.lock + O.bot && autoPlay(s.bot ? S.settings.lv : 2);
  if (now >= O.deadline) {
    s.miss++;
    if (s.miss >= MISS) s.away = 1;
    autoPlay(2);
  }
}
function onLeave() {
  syncSeats();
  // nobody left at the table and nobody but me in the room to watch: stop
  if (S.phase === 'PLAY' && S.seats.every(s => !s || s.bot || s.lv)) {
    toLobby();
    S.voidN = ++S.fx;
  }
  push();
}
function onOwner(from, d) {
  const host = from === ss.me.id;
  const c = seatIdx(from);
  switch (d.t) {
    case 'HELLO':
      seen.add(from);
      syncSeats();
      if (S.phase === 'LOBBY' && c < 0 && !d.w) sit(from);
      if (c >= 0) S.seats[c].away = S.seats[c].miss = 0;
      return push();
    case 'BACK':
      if (c < 0 || !(S.seats[c].away || S.seats[c].miss)) return;
      S.seats[c].away = S.seats[c].miss = 0;
      if (S.phase === 'PLAY' && S.g.t === c) O.deadline = Math.max(O.deadline, Date.now() + 8000);
      return push();
    case 'SIT': {
      const t = d.c;
      if (![0, 1, 2, 3].includes(t)) return;
      if (S.phase === 'LOBBY') return void (sit(from, t) && push());
      // during a game a watcher can take a bot's place
      if (S.phase === 'PLAY' && c < 0 && S.seats[t] && S.seats[t].bot && !S.g.place.includes(t)) {
        S.seats[t] = { id: from, bot: 0, lv: 0, miss: 0, away: 0 };
        if (S.g.t === t) setClock(Math.max(0, O.lock - Date.now()));
        push();
      }
      return;
    }
    case 'STAND':
      if (S.phase !== 'LOBBY' || c < 0) return;
      S.seats[c] = null;
      return push();
    case 'BOT':
      if (!host || S.phase !== 'LOBBY' || ![0, 1, 2, 3].includes(d.c)) return;
      if (S.seats[d.c]) {
        if (S.seats[d.c].bot) S.seats[d.c] = null;
      } else addBot(d.c);
      return push();
    case 'FILL':
      if (!host || S.phase !== 'LOBBY') return;
      [0, 1, 2, 3].forEach(addBot);
      return push();
    case 'SET':
      if (!host || S.phase === 'PLAY') return;
      Object.keys(OPTS).forEach(k => OPTS[k].includes(d[k]) && (S.settings[k] = d[k]));
      store.set('cangua-settings', S.settings);
      return push();
    case 'START':
      return host && S.phase !== 'PLAY' && startGame();
    case 'LOBBY':
      if (!host || S.phase === 'LOBBY') return;
      toLobby();
      return push();
    case 'ROLL':
    case 'MOVE':
      if (S.phase !== 'PLAY' || d.g !== S.gid || d.n !== S.tk || c < 0 || c !== S.g.t || S.step !== d.t) return;
      if (Date.now() < O.lock - 700) return; // the dice are still rolling
      S.seats[c].miss = S.seats[c].away = 0;
      if (d.t === 'ROLL') return doRoll();
      return void doMove({ h: d.i, to: d.to });
    default:
  }
}

// ---------------------------------------------------------------- client: state in, animations queued
// X = what the screen shows. It trails S while rolls and moves play out one after another.
const X = { h: null, d: null, c: 0, q: [], cur: null, last: { roll: 0, act: 0, gid: 0 }, crown: {}, dice: null, dt: 99, seed: 1, fast: 1, turnTk: -1, showOver: 0 };
let sel = null; // the move I am about to make { h, to } (hover, first tap, arrow keys)
let sent = null; // my request on its way: { tk, at }
let gotState = false;
function onClient(from, d) {
  if (d.t !== 'STATE' || !d.s || typeof d.s !== 'object' || from === ss.me.id) return;
  if (hostId && from !== hostId && from !== d.s.host && !(ss.participants.find(p => p.id === from) || {}).role) return;
  const was = hostId;
  hostId = d.s.host || from;
  applyState(d.s, d.tm || {});
  if (was !== hostId && !amHost()) toOwner({ t: 'HELLO', w: !!store.get('cangua-watch') });
}
function applyState(s, tm) {
  const old = S;
  const first = !gotState;
  gotState = true;
  S = s;
  D.deadline = tm.d ? Date.now() + tm.d : 0;
  D.total = S.settings.time * 1000;
  if (sent && sent.tk !== S.tk) sent = null;
  const L = X.last;
  if (S.phase === 'LOBBY' || !S.g) {
    snap();
    if (S.voidN && !first && old.voidN !== S.voidN) K.toast(tr('void.left'), 'info');
  } else if (first || L.gid !== S.gid || document.hidden) {
    const fresh = L.gid !== S.gid && !first && S.phase === 'PLAY';
    snap();
    if (fresh) SFX.start();
  } else {
    if (S.roll && S.roll.n !== L.roll) X.q.push({ k: 'roll', c: S.roll.c, d: S.roll.d, n: S.roll.n, dur: ROLL_MS / 1000 });
    if (S.act && S.act.n !== L.act) legs(S.act).forEach(ev => X.q.push({ k: 'act', ev, n: S.act.n, dur: R.animMs(ev) / 1000 }));
    if (new Set(X.q.map(q => q.n)).size > 8) snap(); // hopelessly behind: jump to now
  }
  L.gid = S.gid;
  L.roll = S.roll ? S.roll.n : 0;
  L.act = S.act ? S.act.n : 0;
  sel = null;
  block = null;
  countProgress();
  render();
  if (calm()) onCalm(); // nothing to play first (after a pass, a late join): my turn starts now
  wake();
}
// show the current position at once: late joiners, hidden tabs, a new game
function snap() {
  X.q = [];
  X.cur = null;
  X.h = S.g ? clone(S.g.h) : null;
  X.dice = S.roll ? S.roll.d : null;
  X.dt = 99;
  X.drawn = false;
  X.fast = 1;
}
const calm = () => !X.cur && !X.q.length;
const myTurn = () => S.phase === 'PLAY' && mySeat() >= 0 && S.g.t === mySeat() && calm() && !sent;
let legalKey = '';
let legalList = [];
function myMoves() {
  if (!myTurn() || S.step !== 'MOVE') return [];
  const k = `${S.gid}|${S.tk}`;
  if (k !== legalKey) {
    legalKey = k;
    legalList = R.legal(S.g);
  }
  return legalList;
}
function sendRoll() {
  if (!myTurn() || S.step !== 'ROLL') return;
  sent = { tk: S.tk, at: Date.now() };
  toOwner({ t: 'ROLL', g: S.gid, n: S.tk });
  render();
}
function sendMove(m) {
  if (!m || !myMoves().length) return;
  sent = { tk: S.tk, at: Date.now() };
  sel = null;
  SFX.pick();
  toOwner({ t: 'MOVE', g: S.gid, n: S.tk, i: m.h, to: m.to });
  render();
}

// ---------------------------------------------------------------- achievements (this device)
const PROG = window.F4TProgress.create({
  key: 'cangua-me',
  lookKey: 'cangua-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, k: 0, row: 0, hm: 0, lastG: '', lastA: '' },
  badges: [
    { id: 'g1', icon: '🐴', need: ['g', 1], name: ['First race', 'Ván đầu tiên'], how: ['Finish a game', 'Chơi xong 1 ván'] },
    { id: 'k1', icon: '🦵', need: ['k', 1], name: ['First kick', 'Cú đá đầu tiên'], how: ['Kick a horse home', 'Đá 1 ngựa về chuồng'] },
    { id: 'c2', icon: '⚡', need: ['row', 2], name: ['Double kick', 'Đá liên hoàn'], how: ['Kick 2 horses in one move', 'Đá 2 ngựa trong một nước'] },
    { id: 'h4', icon: '🏠', need: ['hm', 4], name: ['Full stable', 'Đủ chuồng'], how: ['Bring 4 horses home', 'Đưa 4 ngựa về đích'] },
    { id: 'w1', icon: '🏆', need: ['w', 1], name: ['Champion', 'Về nhất'], how: ['Win a game', 'Thắng 1 ván'] },
    { id: 'k25', icon: '💥', need: ['k', 25], name: ['Hard hooves', 'Vó sắt'], how: ['Kick 25 horses', 'Đá 25 ngựa'] },
    { id: 'w5', icon: '👑', need: ['w', 5], name: ['Horse king', 'Vua ngựa'], how: ['Win 5 games', 'Thắng 5 ván'] },
  ],
  looks: [],
  onChange: () => {
    keys.lobby = keys.res = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} ván · ${r.w} lần thắng · đá ${r.k} ngựa` : `${r.g} games · ${r.w} won · ${r.k} kicks`) : ''),
});
function countProgress() {
  const c = mySeat();
  if (c < 0 || !S.gid || S.phase === 'LOBBY') return;
  const tag = S.act ? `${S.gid}:${S.act.n}` : '';
  const E = S.act ? legs(S.act) : [];
  if (E.length && E[0].c === c && PROG.rec.lastA !== tag) {
    const row = E.filter(e => e.kick).length;
    PROG.set({ lastA: tag, k: PROG.rec.k + row, row: Math.max(PROG.rec.row || 0, row), hm: PROG.rec.hm + E.filter(e => e.done).length }, true);
  }
  if (S.phase === 'OVER' && PROG.rec.lastG !== String(S.gid)) PROG.set({ lastG: String(S.gid), g: PROG.rec.g + 1, w: PROG.rec.w + (S.g.place[0] === c ? 1 : 0) }, true);
}

// ---------------------------------------------------------------- sounds
const T = sound.tone;
const SFX = {
  start: () => T([392, 523, 659, 784], 0.1, 'triangle', 0.05),
  shake: () => T([900 + Math.random() * 500], 0.025, 'triangle', 0.03),
  dice: () => T([420, 300, 520, 260], 0.045, 'triangle', 0.06),
  lucky: () => T([784, 988, 1319], 0.08, 'triangle', 0.05),
  hop: i => T([i % 2 ? 210 : 260], 0.05, 'triangle', 0.09),
  neigh: () => T([880, 1180, 1040, 1240, 900, 640], 0.07, 'sawtooth', 0.022),
  kick: () => T([150, 90, 60], 0.08, 'square', 0.07),
  fly: () => T([1200, 1000, 820, 660, 520], 0.13, 'sine', 0.03),
  climb: i => T([523 * 2 ** ([0, 2, 4, 5, 7, 9, 12][i] / 12)], 0.12, 'triangle', 0.06),
  home: () => T([659, 784, 988, 1319], 0.12, 'triangle', 0.06),
  turn: () => T([660, 990], 0.1, 'triangle', 0.05),
  pick: () => T([700], 0.04, 'triangle', 0.04),
  no: () => sound.bad(),
};
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.1 } }) : null;
const still = () => !!window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------------------------------------------------------------- layout: the biggest board that touches no panel
const bg = $('#bg');
const fg = $('#fg');
const g = fg.getContext('2d');
const dcv = $('#dice');
const PERF = { slow: false, ema: 16, bad: 0, last: 0 };
function outline(pad) {
  const e = 8 + pad;
  const q = [A.P(-e, -e), A.P(e, -e), A.P(e, e), A.P(-e, e)];
  return q;
}
function hits(q, r) {
  const inside = (x, y) => {
    let on = false;
    for (let i = 0, j = 3; i < 4; j = i++) if (q[i][1] > y !== q[j][1] > y && x < ((q[j][0] - q[i][0]) * (y - q[i][1])) / (q[j][1] - q[i][1]) + q[i][0]) on = !on;
    return on;
  };
  for (let i = 0; i <= 10; i++) {
    const x = r.left + (r.width * i) / 10;
    const y = r.top + (r.height * i) / 10;
    if (inside(x, r.top) || inside(x, r.bottom) || inside(r.left, y) || inside(r.right, y)) return true;
  }
  return q.some(p => p[0] > r.left && p[0] < r.right && p[1] > r.top && p[1] < r.bottom);
}
function place(U) {
  V.U = U;
  V.A = V.port ? U * 0.7 : U * 0.7071;
  V.TK = V.A * 0.7;
}
function fit() {
  const b = document.body;
  const W = (V.W = window.innerWidth || 1000);
  const H = (V.H = window.innerHeight || 700);
  const m = mini();
  V.port = !m && W / H < 0.82;
  b.classList.toggle('port', V.port);
  b.classList.toggle('sm', !V.port && (W < 1000 || H < 640));
  const area = W * H;
  V.D = Math.min(PERF.slow ? 1 : 2, window.devicePixelRatio || 1, Math.sqrt((PERF.slow ? 0.6e6 : 1.4e6) / area));
  V.TH = V.port ? 0 : Math.PI / 4;
  V.CO = Math.cos(V.TH);
  V.SI = Math.sin(V.TH);
  V.K = V.port ? 0.96 : 0.7;
  V.vr = Math.max(0, mySeat());
  $('#zoom-btn').hidden = true; // the layout is measured at zoom 1
  const boxes = m ? [] : ['#top', '#c0', '#c1', '#c2', '#c3', '#msg', '#tray', '#roll'].map(q => {
    const r = $(q).getBoundingClientRect();
    if (q !== '#msg') return r;
    const h = Math.max(r.height, b.classList.contains('sm') ? 70 : 96); // room for a shout and two lines
    return { left: r.left, right: r.right, width: r.width, top: r.bottom - h, bottom: r.bottom, height: h };
  }).filter(r => r.width);
  V.OX = W / 2;
  let U = V.port ? (W - 8) / 16 : Math.min((W - 12) / 22.7, (H - 12) / 16.6);
  if (V.port) {
    const top = Math.max(...boxes.filter(r => r.top < H / 2).map(r => r.bottom));
    const bot = Math.min(...boxes.filter(r => r.top >= H / 2).map(r => r.top));
    U = Math.min(U, (bot - top - 14) / 16.2);
    place(U);
    V.OY = (top + bot - V.TK) / 2;
  } else {
    place(U);
    V.OY = H / 2 - V.TK / 2;
    for (let i = 0; i < 60 && boxes.some(r => hits(outline(0.35), r)); i++) {
      place((U *= 0.98));
      V.OY = H / 2 - V.TK / 2;
    }
  }
  fg.width = Math.round(W * V.D);
  fg.height = Math.round(H * V.D);
  dcv.width = Math.max(1, Math.round(dcv.clientWidth * V.D));
  dcv.height = Math.max(1, Math.round(dcv.clientHeight * V.D));
  X.drawn = false;
  zoomTo(1, 0, 0, true);
  wake();
}

// ---------------------------------------------------------------- zoom: wheel or pinch, then drag the board around
const ZMAX = 3;
const Z = { z: 1, x: 0, y: 0, moving: 0 }; // where the camera is going; V.z/px/py is where it is
function zoomTo(z, x, y, now) {
  Z.z = Math.min(ZMAX, Math.max(1, z));
  if (Z.z < 1.02) Z.z = 1;
  // never past the edge of the normal view
  Z.x = Math.min(0, Math.max(V.W * (1 - Z.z), x));
  Z.y = Math.min(0, Math.max(V.H * (1 - Z.z), y));
  $('#zoom-btn').hidden = Z.z === 1;
  if (now) {
    V.z = V.zs = Z.z;
    V.px = Z.x;
    V.py = Z.y;
    Z.moving = 0;
    bgRes = 0;
    paintBg();
  } else Z.moving = 1;
  wake();
}
// the still layer: only a CSS transform while the camera moves, painted again (sharper) once the zoom settles
let bgRes = 0;
function paintBg() {
  bg.style.transform = V.z === 1 ? '' : `translate(${V.px.toFixed(1)}px,${V.py.toFixed(1)}px) scale(${V.z.toFixed(4)})`;
  if (Z.moving) return;
  const res = Math.max(V.D, Math.min(V.D * V.z, Math.sqrt((PERF.slow ? 1e6 : 3e6) / (V.W * V.H))));
  if (res === bgRes) return;
  bgRes = res;
  bg.width = Math.round(V.W * res);
  bg.height = Math.round(V.H * res);
  A.background(bg, res);
}
// zoom by k keeping the point under the pointer still
function zoomAt(k, x, y) {
  const z = Math.min(ZMAX, Math.max(1, Z.z * k));
  zoomTo(z, x - ((x - Z.x) * z) / Z.z, y - ((y - Z.y) * z) / Z.z);
}
function glide(dt) {
  if (!Z.moving) return;
  const e = still() ? 1 : 1 - Math.exp(-dt * 18);
  V.z += (Z.z - V.z) * e;
  V.px += (Z.x - V.px) * e;
  V.py += (Z.y - V.py) * e;
  if (Math.abs(V.z - Z.z) < 0.002 && Math.abs(V.px - Z.x) + Math.abs(V.py - Z.y) < 0.4) {
    V.z = V.zs = Z.z; // settled: horses are redrawn sharp at this size
    V.px = Z.x;
    V.py = Z.y;
    Z.moving = 0;
  }
  paintBg();
}
const zoomable = () => !mini() && !document.querySelector('.modal:not([hidden]), .ask, .fb-back');
window.addEventListener(
  'wheel',
  e => {
    if (!zoomable() || e.target.closest('#toast, .f4rx-wrap')) return;
    if (e.cancelable) e.preventDefault();
    const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1);
    zoomAt(Math.exp(-Math.max(-240, Math.min(240, d)) * 0.0018), e.clientX, e.clientY);
  },
  { passive: false }
);
const ptr = new Map(); // fingers / mouse button down on the board
let dragged = false; // this press moved the board: its click is not a pick
fg.addEventListener('pointerdown', e => {
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (!ptr.size) dragged = false;
  ptr.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
});
window.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId);
  if (!p || !zoomable()) return;
  const o = [...ptr.entries()].find(([id]) => id !== e.pointerId);
  const px = p.x;
  const py = p.y;
  if (o) {
    // two fingers: spread to zoom, move together to drag
    const q = o[1];
    const k = Math.hypot(e.clientX - q.x, e.clientY - q.y) / Math.max(20, Math.hypot(px - q.x, py - q.y));
    dragged = true;
    zoomAt(k, (e.clientX + q.x) / 2, (e.clientY + q.y) / 2);
    zoomTo(Z.z, Z.x + (e.clientX - px) / 2, Z.y + (e.clientY - py) / 2);
  } else {
    if (!dragged && (Z.z === 1 || Math.hypot(e.clientX - p.x0, e.clientY - p.y0) < 7)) return;
    if (!dragged) {
      dragged = true;
      if (sel && !sel.touch) setSel(null);
      fg.style.cursor = 'grabbing';
    }
    zoomTo(Z.z, Z.x + e.clientX - px, Z.y + e.clientY - py);
  }
  p.x = e.clientX;
  p.y = e.clientY;
});
['pointerup', 'pointercancel'].forEach(t =>
  window.addEventListener(t, e => {
    if (ptr.delete(e.pointerId) && dragged && !ptr.size) fg.style.cursor = Z.z > 1 ? 'grab' : '';
  })
);
$('#zoom-btn').addEventListener('click', () => {
  sound.click();
  zoomTo(1, 0, 0);
});

// ---------------------------------------------------------------- the frame
// One loop. It runs at full speed while something moves, slower for idle breathing, and stops when hidden.
let raf = 0;
let lastT = 0;
let lastDraw = 0;
let held = 0; // the roll button is held down: shake the dice
const clock = { t: 0 };
function wake() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(frame);
}
function frame(ms) {
  raf = 0;
  if (document.hidden) return;
  raf = requestAnimationFrame(frame);
  const busy = !calm() || held || S.phase === 'OVER' || myMoves().length || X.dt < 2.4 || Z.moving;
  const gap = busy ? 0 : PERF.slow ? 120 : 30;
  if (ms - lastDraw < gap) return;
  const raw = ms - lastT;
  const dt = Math.min(0.05, raw / 1000);
  lastT = lastDraw = ms;
  clock.t += dt;
  if (busy && raw < 200) {
    PERF.ema += (raw - PERF.ema) * 0.05;
    PERF.bad = PERF.ema > 24 ? PERF.bad + raw : 0;
    if (PERF.bad > 2000 && !PERF.slow) {
      PERF.slow = true;
      fit();
    }
  }
  try {
    advance(dt);
    glide(dt);
    draw();
  } catch (err) {
    // one bad frame must not stop the game: show the current position
    if (dev) console.error(err);
    snap();
  }
}
// walk the queue
function advance(dt) {
  X.dt += dt;
  if (!X.cur) {
    X.cur = X.q.shift() || null;
    if (!X.cur) return;
    X.cur.t = 0;
    X.fast = 1;
    X.cur.hop = -1;
    if (X.cur.k === 'roll') {
      X.dice = X.cur.d;
      X.dt = held ? A.SHAKE : 0;
      X.seed = X.cur.n;
    }
    render();
  }
  const c = X.cur;
  // far behind the host (slow tab): catch up
  const v = X.fast * (new Set(X.q.map(q => q.n)).size > 2 ? 3 : 1);
  const before = c.t;
  c.t += dt * v;
  if (c.k === 'roll') {
    if (v > 1) X.dt += dt * (v - 1);
    if (before < A.SHAKE && c.t >= A.SHAKE) SFX.dice();
    if (c.t >= c.dur && R.lucky(c.d)) SFX.lucky();
  } else cue(c, before);
  if (c.t < c.dur) return;
  if (c.k === 'act') {
    const e = c.ev;
    X.h[e.c][e.h] = e.to;
    if (e.kick) X.h[e.kick[0]][e.kick[1]] = -1;
  }
  X.cur = null;
  if (!X.q.length) {
    if (S.g) X.h = clone(S.g.h);
    render();
    onCalm();
  } else advance(0);
}
// sounds of a move, in step with anim.js
function cue(c, t0) {
  const e = c.ev;
  const hop = R.hopMs(e) / 1000;
  const pre = e.from < 0 ? 0.7 : 0.08;
  const n = e.from < 0 ? 2 : e.to - e.from;
  const at = (x, fn) => t0 <= x && c.t > x && fn();
  if (e.from < 0) at(0.05, SFX.neigh);
  const w = pre + (e.kick ? n - 1 : n) * hop;
  for (let i = 1; i <= n; i++) {
    const x = e.kick && i === n ? w + 0.95 + hop : pre + i * hop;
    at(x, () => (e.to > R.GATE ? SFX.climb(Math.min(6, i)) : SFX.hop(i)));
  }
  if (e.kick) {
    at(w + 0.5, SFX.kick);
    at(w + 0.72, SFX.fly);
  }
  if (e.done) at(w + (e.kick ? 0.95 + hop : 0) + 0.05, SFX.home);
}
let autoAt = 0;
function onCalm() {
  autoAt = 0;
  if (S.phase === 'OVER') {
    if (X.party === S.gid) return;
    X.party = S.gid;
    if (S.g.place[0] === mySeat()) sound.win();
    K.confetti(70);
    return;
  }
  if (S.phase !== 'PLAY' || S.g.t !== mySeat()) return;
  if (S.step === 'ROLL' && X.turnTk !== S.tk) {
    X.turnTk = S.tk;
    SFX.turn();
  }
  const L = myMoves();
  autoAt = L.length === 1 && autoMove() ? clock.t + 0.7 : 0;
}
const autoMove = () => store.get('cangua-auto') !== 0;

const inRest = (c, i, p) => p >= 0 && S.g && R.settled({ h: X.h }, c, i);
function scene() {
  const hs = [];
  const low = [];
  let shake = 0;
  let open = -1;
  let k = 0;
  let info = null;
  if (!X.h) {
    // the lobby shows full stables for the seats taken
    S.seats.forEach((s, c) => s && [0, 1, 2, 3].slice(0, S.settings.horses).forEach(i => hs.push(N.still(c, i, -1))));
    return { hs, low, shake, open, k };
  }
  const act = X.cur && X.cur.k === 'act' ? X.cur : null;
  const ev = act && act.ev;
  const over = S.phase === 'OVER' && calm();
  X.h.forEach((a, c) =>
    a.forEach((p, i) => {
      if (!S.g.on[c]) return;
      if (ev && ((ev.c === c && ev.h === i) || (ev.kick && ev.kick[0] === c && ev.kick[1] === i))) return;
      const h = N.still(c, i, p);
      if (inRest(c, i, p)) h.crown = 1;
      if (over && S.g.place[0] === c) {
        h.z = Math.abs(Math.sin(clock.t * 6 + i)) * 0.2;
        h.p = 'happy';
      }
      hs.push(h);
    })
  );
  if (ev) {
    info = N.pose(ev, act.t);
    hs.push(...info.hs);
    low.push(...info.low);
    shake = info.shake;
    open = info.open;
    k = ev.c;
    N.dodge(hs);
  }
  // my choices: every horse that can go bobs, every target is on the board from the start
  const L = myMoves();
  if (L.length) {
    const c = S.g.t;
    L.forEach(m => {
      const h = hs.find(x => x.k === c && x.i === m.h);
      const on = sel && sel.h === m.h;
      if (h) h.z = Math.abs(Math.sin(clock.t * (on ? 8 : 5) + m.h)) * (on ? 0.2 : 0.12);
      if (m.kick) {
        const v = hs.find(x => x.k === m.kick[0] && x.i === m.kick[1]);
        if (v) v.ox = Math.sin(clock.t * 45) * V.A * 0.025;
      }
    });
    low.push(q => drawChoices(q, L, c));
  }
  if (block) low.push(drawBlock);
  return { hs, low, shake, open, k, info };
}
const pathOf = m => N.cells({ c: S.g.t, h: m.h, from: S.g.h[S.g.t][m.h], to: m.to });
function drawChoices(q, L, c) {
  const C = A.COL[c];
  const t = clock.t;
  // rings under the horses that can go
  new Set(L.map(m => m.h)).forEach(i => {
    const p = S.g.h[c][i];
    const s = A.spot(c, i, p);
    const r = (p < 0 ? 0.62 : 0.5) + Math.sin(t * 5) * 0.03;
    A.disc(q, ...s, 0.04, r, sel && sel.h === i ? '#ffd54a' : '#ffe99a', '#f0a500', V.A * 0.12);
  });
  L.forEach(m => {
    const on = sel && sel.h === m.h && sel.to === m.to;
    const cells = pathOf(m);
    const from = S.g.h[c][m.h];
    if (on && from >= 0)
      for (let i = 1; i < cells.length - 1; i++) {
        // horses kicked on the way get the cross-hair too
        if (m.stops.some(e => e.kick && e.to === from + i)) {
          aim(q, cells[i], t, true);
          continue;
        }
        A.disc(q, ...cells[i], 0.04, 0.4, C.p, C.m, V.A * 0.07);
        A.num(q, i, ...cells[i], C.d);
      }
    const e = cells[cells.length - 1];
    if (m.kick) aim(q, e, t, on);
    else {
      q.globalAlpha = on || !sel ? 1 : 0.5;
      A.disc(q, ...e, 0.04, 0.42, on ? C.m : C.p, on ? '#fff' : C.m, V.A * 0.14);
      if (on) A.num(q, m.to > R.GATE ? m.to - R.GATE : cells.length - 1, ...e, '#fff');
      else A.disc(q, ...e, 0.04, 0.16 + Math.sin(t * 5) * 0.03, C.m);
      q.globalAlpha = 1;
    }
  });
}
// a red cross-hair around a horse that can be kicked
function aim(q, e, t, on) {
  const r = 0.56 + Math.sin(t * 6) * 0.04;
  A.disc(q, ...e, 0.04, r + 0.06, on ? '#ffb3b0' : '#ffdeda', '#fff', V.A * 0.3);
  A.disc(q, ...e, 0.04, r, null, '#e01020', V.A * 0.17);
  q.strokeStyle = '#e01020';
  q.lineWidth = V.A * 0.17;
  q.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const w = (i * Math.PI) / 2 + Math.PI / 4;
    q.beginPath();
    q.moveTo(...A.P(e[0] + Math.cos(w) * (r - 0.08), e[1] + Math.sin(w) * (r - 0.08), 0.04));
    q.lineTo(...A.P(e[0] + Math.cos(w) * (r + 0.2), e[1] + Math.sin(w) * (r + 0.2), 0.04));
    q.stroke();
  }
}
let block = null; // { x, y, until } the square that stops the horse I tapped
function drawBlock(q) {
  if (clock.t > block.until) return void (block = null);
  if (Math.sin(clock.t * 16) > -0.3) A.disc(q, block.x, block.y, 0.04, 0.56, '#ff6a6a99', '#a8323d', V.A * 0.16);
}

// the shout above the status: plain words, or the winner's chip and WINS!
let sayText = '';
function say(s) {
  const win = s && typeof s === 'object' ? s.win : -1;
  const sm = smallView();
  const key = win >= 0 ? `win${win}|${whoKey(win)}|${sm ? 1 : 0}` : s || '';
  if (key === sayText) return;
  sayText = key;
  const e = $('#say');
  e.replaceChildren();
  e.className = '';
  if (win >= 0) e.append(whoNode(win, { px: sm ? 17 : 25 }), el('span', 'sh', tr('say.win')));
  else if (s) e.textContent = s;
  if (s) {
    void e.offsetWidth;
    e.className = 'pop';
  }
}
function draw() {
  const sc = scene();
  const { hs, low } = sc;
  if (dev) watchOverlap(hs);
  const q = still() ? 0 : sc.shake * sc.shake * V.A * 0.22;
  const sx = Math.sin(clock.t * 51) * q;
  const sy = Math.sin(clock.t * 69) * q;
  const tf = q ? `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)` : '';
  if ($('#world').style.transform !== tf) $('#world').style.transform = tf;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.clearRect(0, 0, fg.width, fg.height);
  A.cam(g);
  low.forEach(f => f(g));
  const L = hs.map(h => [A.P(h.x, h.y)[1] + (h.oy || 0), h]);
  for (let c = 0; c < 4; c++) L.push([A.P(...A.rot([1.79, 6.7], c))[1], c]);
  L.sort((a, b) => a[0] - b[0]).forEach(([, h]) => (typeof h === 'number' ? A.fence(g, h, h === sc.k && sc.open > 0 ? sc.open : 0) : A.horse(g, h, clock.t)));
  if (!mini()) {
    if (held) {
      A.tray(dcv, -1 + (clock.t % 1), X.dice || (S.settings.dice === 1 ? [6] : [6, 1]), 1);
      if (Math.random() < 0.18) SFX.shake();
    } else if (X.dt < 60 || !X.drawn) {
      A.tray(dcv, X.dt, X.dice || (S.settings.dice === 1 ? [6] : [6, 1]), X.seed);
      X.drawn = true;
      if (X.dt > 2.4 && !(X.dice && R.lucky(X.dice))) X.dt = 99;
    }
  }
  status(sc);
  if (autoAt && clock.t > autoAt) {
    autoAt = 0;
    const m = myMoves();
    if (m.length === 1) sendMove(m[0]);
  }
}

// the words beside the board: one big shout, one line that says what to do.
// A line about a player is { who, text, tail }: the chip (avatar + name) on top, the words under it;
// tail is a second player's chip on the last line (who got kicked).
let stText = '';
const stSaid = el('span', 'said');
let whyUntil = 0;
function setStatus(s, no) {
  const sm = smallView();
  const named = s && typeof s === 'object';
  const key = named
    ? `w${s.who}${s.tail != null ? `>${s.tail}` : ''}|${whoKey(s.who)}${s.tail != null ? `|${whoKey(s.tail)}` : ''}|${s.text}|${sm ? 1 : 0}|${I.lang}`
    : s || '';
  const e = $('#st');
  if (stText !== key) {
    stText = key;
    if (named) {
      const px = sm ? 13 : 16;
      showWho(e, s.tail != null ? [s.who, s.tail] : [s.who], { px });
      stSaid.textContent = s.text;
    } else {
      showWho(e, []);
      stSaid.textContent = s || '';
    }
    if (stSaid.parentNode !== e) e.append(stSaid);
    e.hidden = !s;
  }
  e.classList.toggle('no', !!no);
}
function status(sc) {
  if (S.phase === 'LOBBY' || !S.g) {
    say('');
    return setStatus('');
  }
  if (clock.t < whyUntil) return;
  const c = X.cur;
  if (c && c.k === 'roll') {
    say('');
    return setStatus(tr('st.rolling'));
  }
  if (c) {
    const e = c.ev;
    const kind = sc.info ? sc.info.say : '';
    say(kind === 'kick' && e.combo > 1 ? tr('say.combo', { n: e.combo }) : kind ? tr(`say.${kind}`) : '');
    if (e.kick) return setStatus({ who: e.c, text: tr('st.kick'), tail: e.kick[0] });
    if (e.from < 0) return setStatus({ who: e.c, text: tr('st.out') });
    if (e.to > R.GATE) return setStatus({ who: e.c, text: tr('st.climb', { n: e.to - R.GATE }) });
    return setStatus({ who: e.c, text: tr('st.move', { n: e.to - e.from }) });
  }
  if (S.phase === 'OVER') {
    say({ win: S.g.place[0] });
    return setStatus(tr('btn.over'));
  }
  const mine = S.g.t === mySeat();
  const d = S.g.d ? diceText(S.g.d) : '';
  const lucky = S.g.d && R.lucky(S.g.d);
  const shout = lucky ? (S.g.d[0] === S.g.d[1] ? tr('say.double', { n: S.g.d[0] }) : tr('say.lucky', { d })) : '';
  if (S.step === 'ROLL') {
    say(mine ? tr('say.turn') : '');
    return setStatus(mine ? (S.g.rolls ? tr('st.bonus') : tr('st.roll')) : { who: S.g.t, text: tr('st.wait') });
  }
  say(shout);
  if (S.step === 'PASS') return setStatus(tr('st.none', { d }));
  if (!mine) return setStatus({ who: S.g.t, text: tr('st.other', { d }) });
  if (sel && sel.touch) return setStatus(tr(movesOf(sel.h).length > 1 ? 'st.target' : 'st.again'));
  setStatus(tr(myMoves().length === 1 && autoMove() ? 'st.pick1' : 'st.pick', { d }));
}

// ---------------------------------------------------------------- picking a horse
// what is under the pointer: a target square or a horse, the nearest within a comfortable finger's reach
function pickAt(x, y) {
  const L = myMoves();
  if (S.phase !== 'PLAY' || S.g.t !== mySeat() || !calm() || S.step !== 'MOVE') return null;
  x = (x - V.px) / V.z;
  y = (y - V.py) / V.z;
  const c = S.g.t;
  const best = { d: Math.max(24 / V.z, V.A * 1.05), hit: null };
  const test = (px, py, hit, bias = 0) => {
    const d = Math.hypot(px - x, py - y) + bias;
    if (d < best.d) {
      best.d = d;
      best.hit = hit;
    }
  };
  L.forEach(m => {
    const e = pathOf(m).pop();
    const q = A.P(...e);
    test(q[0], q[1] - (m.kick ? V.A * 0.4 : 0), { to: m });
  });
  S.g.h[c].forEach((p, i) => {
    const s = A.spot(c, i, p);
    const q = A.P(...s);
    // horses that can go win over ones that cannot
    test(q[0], q[1] - V.A * (p < 0 ? 0.9 : 0.55), { h: i }, L.some(m => m.h === i) || (p < 0 && L.some(m => S.g.h[c][m.h] < 0)) ? 0 : 6);
  });
  return best.hit;
}
const movesOf = i => {
  const L = myMoves();
  // horses in the stable are all alike: any of them stands for the one that may go
  if (S.g.h[S.g.t][i] < 0) return L.filter(m => S.g.h[S.g.t][m.h] < 0);
  // the one that kicks most first, then the furthest
  const kicks = m => m.stops.filter(e => e.kick).length;
  return L.filter(m => m.h === i).sort((a, b) => kicks(b) - kicks(a) || b.to - a.to);
};
function explain(i) {
  const w = R.why(S.g, i);
  if (!w) return;
  const p = S.g.h[S.g.t][i];
  let k = `why.${w.why}`;
  if (w.why === 'out' && S.g.opt.dice === 1) k = 'why.out1';
  SFX.no();
  whyUntil = 0;
  stText = '';
  setStatus(tr(k, { n: w.why === 'rank' ? p - R.GATE + 1 : w.n }), true);
  whyUntil = clock.t + 2.4;
  if (['start', 'own', 'block'].includes(w.why)) {
    const s = A.spot(S.g.t, i, w.at);
    block = { x: s[0], y: s[1], until: clock.t + 2 };
  }
}
function setSel(m, touch) {
  const same = sel && m && sel.h === m.h && sel.to === m.to;
  sel = m ? { ...m, touch: !!touch } : null;
  if (m && !same) SFX.pick();
  autoAt = 0;
  if (whyUntil && m) whyUntil = 0;
}
let ptype = 'mouse';
fg.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || ptr.size) return;
  const hit = pickAt(e.clientX, e.clientY);
  const m = hit && (hit.to || movesOf(hit.h)[0]);
  fg.style.cursor = m ? 'pointer' : Z.z > 1 ? 'grab' : '';
  if (m ? !sel || sel.h !== m.h || (hit.to && sel.to !== m.to) : sel) setSel(m || null);
});
fg.addEventListener('pointerdown', e => (ptype = e.pointerType));
fg.addEventListener('click', e => {
  if (dragged) return;
  if (!calm()) {
    X.fast = 3; // a tap hurries the animation along
    return;
  }
  const hit = pickAt(e.clientX, e.clientY);
  if (!hit) return void (sel && setSel(null));
  if (hit.to) return sendMove(hit.to);
  const L = movesOf(hit.h);
  if (!L.length) return explain(hit.h);
  if (ptype === 'mouse' || (sel && sel.touch && L.some(m => m.h === sel.h))) {
    // more than one way to go (either die): the target square has to be tapped
    if (L.length === 1) return sendMove(L[0]);
    if (ptype !== 'mouse') return setSel(L[(L.findIndex(m => m.to === sel.to) + 1) % L.length], true);
  }
  setSel(L[0], ptype !== 'mouse');
});
fg.addEventListener('pointerleave', e => e.pointerType === 'mouse' && sel && setSel(null));

// the roll button: press and hold to shake, let go to throw. The hold changes nothing but the show.
const rollBtn = $('#roll');
const canRoll = () => myTurn() && S.step === 'ROLL';
function hold(on) {
  held = on && canRoll() ? 1 : 0;
  wake();
}
[rollBtn, $('#tray')].forEach(b => {
  b.addEventListener('pointerdown', () => hold(true));
  b.addEventListener('pointerleave', () => hold(false));
  b.addEventListener('pointercancel', () => hold(false));
  b.addEventListener('click', () => {
    sendRoll();
    held = 0;
  });
});
window.addEventListener('pointerup', () => setTimeout(() => (held = 0), 0));
window.addEventListener('pointerdown', () => {
  const s = S.seats[mySeat()];
  if (s && (s.away || s.miss)) toOwner({ t: 'BACK' });
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') return setHelp(false);
  if (!$('#help').hidden || !$('#lobby').hidden || !$('#result').hidden || /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || $('#ask') || document.querySelector('.fb-back')) return;
  const s = S.seats[mySeat()];
  if (s && (s.away || s.miss)) toOwner({ t: 'BACK' });
  if (e.key === ' ' || e.key === 'Enter') {
    if (e.target.tagName === 'BUTTON' && e.target !== rollBtn) return;
    e.preventDefault();
    if (e.repeat) return;
    if (canRoll()) return sendRoll();
    if (sel) return sendMove(sel);
  }
  if (/^[-+=0]$/.test(e.key) && zoomable()) return e.key === '0' ? zoomTo(1, 0, 0) : zoomAt(e.key === '-' ? 0.8 : 1.25, V.W / 2, V.H / 2);
  const L = myMoves();
  if (L.length && /^Arrow/.test(e.key)) {
    e.preventDefault();
    const i = sel ? L.findIndex(m => m.h === sel.h && m.to === sel.to) : -1;
    const n = /Left|Up/.test(e.key) ? (i <= 0 ? L.length - 1 : i - 1) : (i + 1) % L.length;
    setSel(L[n]);
  }
});

// ---------------------------------------------------------------- DOM: cards, buttons, panels
const keys = {};
const NAME = { fontFamily: "'Baloo 2', system-ui, -apple-system, Segoe UI, sans-serif", fontWeight: '700', color: '#28464d', lineHeight: '20px' };
const PIC = {};
const pic = (c, p = 'idle') => PIC[c + p] || (PIC[c + p] = A.portrait(c, p));
const img = src => {
  const i = el('img');
  i.src = src;
  i.alt = '';
  i.draggable = false;
  return i;
};
function nameNode(s, px) {
  const w = el('div', 'nmw');
  if (s && s.id) w.append(K.nameFrame(f4t, s.id, { ...NAME, fontSize: `${px}px` }));
  else w.textContent = s ? botName() : tr('empty');
  return w;
}
// Free4Talk hands out a player's name only as an iframe of a fixed width, so no text can run around it.
// In a sentence a player is a chip: avatar, then the name in a box whose width comes from CSS (inside it
// a long name ends in …). The chip wears the seat colour; no message says a colour name.
function whoNode(c, o = {}) {
  const s = S.seats[c];
  const px = o.px || 16;
  const av = o.av || px + 8;
  const lh = Math.round(px * 1.35);
  const box = el('span', 'who');
  box.style.setProperty('--c', A.COL[c].m);
  box.style.setProperty('--l', A.COL[c].l);
  box.style.setProperty('--av', `${av}px`);
  const wav = el('span', 'wav');
  if (s && s.id) wav.append(K.avatarFrame(f4t, s.id, av));
  else if (s) wav.append(img(pic(c)));
  const wn = el('span', 'wn');
  wn.style.fontSize = `${px}px`;
  wn.style.lineHeight = `${lh}px`;
  wn.style.height = `${lh}px`;
  if (s && s.id) wn.append(K.nameFrame(f4t, s.id, { ...NAME, fontWeight: '800', fontSize: `${px}px`, lineHeight: `${lh}px`, textAlign: 'left' }));
  else wn.append(el('span', 'bt', s ? botName() : '?'));
  box.append(wav, wn);
  return box;
}
// Chips inside a box that keeps changing its words (status line, roll button). Each seat's chip is made once
// and then only shown or hidden: a Free4Talk iframe that is rebuilt or moved loads again and blinks.
// list = seats to show; the first stands before the words, the second after them (CSS order).
function showWho(box, list, o = {}) {
  const pool = box.__who || (box.__who = {});
  list.forEach(c => {
    const key = `${whoKey(c)}|${o.px}`;
    if (pool[c] && pool[c].key === key) return;
    if (pool[c]) pool[c].n.remove();
    pool[c] = { key, n: whoNode(c, o) };
    box.append(pool[c].n);
  });
  Object.keys(pool).forEach(c => {
    const i = list.indexOf(+c);
    pool[c].n.hidden = i < 0;
    pool[c].n.style.order = i === 1 ? '2' : '0';
  });
}
// a seat's picture: the person's avatar (with a small horse of their colour), or the horse of a bot or empty seat
function seatPic(c, s, px) {
  const box = el('span', 'spic');
  if (s && s.id) {
    box.append(K.avatarFrame(f4t, s.id, px));
    const b = img(pic(c));
    b.className = 'hb';
    box.append(b);
  } else box.append(img(pic(c)));
  return box;
}
const setText = (n, t) => n.textContent !== t && (n.textContent = t);
const cards = [0, 1, 2, 3].map(c => {
  const e = $(`#c${c}`);
  e.style.setProperty('--c', A.COL[c].m);
  e.style.setProperty('--l', A.COL[c].p);
  const av = el('div', 'av0');
  const sub = el('div', 'sub');
  const pips = [6, 5, 4, 3].map(r => {
    const i = el('i', '', String(r));
    sub.append(i);
    return i;
  });
  const tag = el('span', 'tag');
  sub.append(tag);
  const bar = el('div', 'bar');
  const fill = el('b');
  bar.append(fill);
  const take = el('button', 'take');
  take.type = 'button';
  take.onclick = () => toOwner({ t: 'SIT', c });
  const crown = el('span', 'crown');
  e.append(av, el('div', 'nmw'), sub, bar, take, crown);
  return { e, av, pips, tag, fill, take, crown };
});
function renderCards() {
  const me = mySeat();
  const small = document.body.classList.contains('sm') || V.port;
  cards.forEach((k, c) => {
    const s = S.seats[c];
    const slot = `s${A.slot(c)}`;
    ['s0', 's1', 's2', 's3'].forEach(x => k.e.classList.toggle(x, x === slot));
    k.e.classList.toggle('none', !s);
    k.e.classList.toggle('mine', c === me);
    k.e.classList.toggle('on', S.phase === 'PLAY' && !!s && (X.cur ? (X.cur.k === 'roll' ? X.cur.c : X.cur.ev.c) : S.g.t) === c);
    if (!s) return;
    // the name and avatar are Free4Talk iframes: rebuilt only when the person changes
    const key = `${s.id || `bot${S.settings.lv}${I.lang}`}|${small}`;
    if (keys[`card${c}`] !== key) {
      keys[`card${c}`] = key;
      k.av.replaceChildren(s.id ? K.avatarFrame(f4t, s.id, small ? 36 : 46) : img(pic(c)));
      k.e.replaceChild(nameNode(s, small ? 14 : 16), k.e.children[1]);
    }
    const h = X.h ? X.h[c] : [];
    k.pips.forEach((i, j) => {
      const show = j < S.settings.horses;
      if (i.hidden !== !show) i.hidden = !show;
      i.classList.toggle('f', h.includes(R.GATE + 6 - j));
    });
    const off = S.phase === 'PLAY' && !s.bot && (s.lv || s.away);
    k.e.classList.toggle('off', !!off);
    setText(k.tag, off ? tr(s.lv ? 'left' : 'away') : '');
    k.e.classList.toggle('can', S.phase === 'PLAY' && !!s.bot && me < 0 && !S.g.place.includes(c));
    setText(k.take, tr('takeSeat'));
    const pl = S.g ? S.g.place.indexOf(c) : -1;
    setText(k.crown, pl >= 0 && calm() ? ['🥇', '🥈', '🥉', '🐢'][pl] : '');
    k.e.classList.toggle('placed', !!k.crown.textContent);
  });
}
function updateClock() {
  if (S.phase !== 'PLAY' || !S.g) return;
  const left = D.deadline ? clamp((D.deadline - Date.now() - SLACK) / D.total) : 0;
  const tf = `scaleX(${S.step === 'PASS' || !calm() ? 1 : left.toFixed(3)})`;
  const f = cards[S.g.t].fill;
  if (f.style.transform !== tf) f.style.transform = tf;
}
// the roll button shows one thing at a time: a plain label, or the chip of the player it waits for
const rollSaid = el('span', 'said');
rollBtn.append(rollSaid);
function setRollText(t) {
  const key = `t|${t}`;
  if (keys.roll === key) return;
  keys.roll = key;
  showWho(rollBtn, []);
  rollSaid.textContent = t;
  rollBtn.setAttribute('aria-label', t);
}
function setRollWho(c) {
  const sm = smallView();
  const key = `w${c}|${whoKey(c)}|${sm ? 1 : 0}|${I.lang}`;
  if (keys.roll === key) return;
  keys.roll = key;
  showWho(rollBtn, [c], { px: sm ? 14 : 19, av: sm ? 22 : 30 });
  rollSaid.textContent = '';
  rollBtn.setAttribute('aria-label', tr('btn.wait'));
}
function render() {
  document.documentElement.lang = I.lang;
  const me = mySeat();
  document.body.classList.toggle('watch', me < 0);
  const vk = `${Math.max(0, me)}|${me < 0}`;
  if (keys.view !== vk) {
    keys.view = vk;
    V.vr = Math.max(0, me);
    renderCards();
    fit();
  } else renderCards();
  const can = canRoll();
  rollBtn.disabled = !can;
  rollBtn.classList.toggle('go', can);
  // waiting for somebody: the button shows whose turn it is (avatar + name); otherwise its own words
  if (!can && S.phase === 'PLAY' && S.g.t !== me) setRollWho(S.g.t);
  else setRollText(can || S.phase !== 'PLAY' ? tr('btn.roll') : tr(S.step === 'MOVE' && calm() ? 'btn.pick' : 'btn.roll'));
  $('#exit-btn').hidden = !(amHost() && S.phase === 'PLAY');
  setText($('#lang-btn'), I.lang === 'vi' ? 'EN' : 'VI');
  fg.setAttribute('aria-label', GAME_NAME);
  renderLobby();
  renderResult();
}

function big(cls, text, fn, off) {
  const b = el('button', `big ${cls}`.trim(), text);
  b.type = 'button';
  b.disabled = !!off;
  b.onclick = () => {
    sound.click();
    fn();
  };
  return b;
}
// minutes a game takes: measured with bots (animations), plus thinking time
function minutes() {
  const { dice, horses, block: bl, first } = S.settings;
  const n = S.seats.filter(Boolean).length || 4;
  const base = dice === 2 ? (horses === 4 ? 33 : 13) : horses === 4 ? 60 : 20;
  const m = base * (bl ? 1 : 0.7) * [0, 0, 0.34, 0.6, 1][Math.max(2, n)] * (first && n > 2 ? 0.85 : 1);
  return Math.max(5, Math.round(m / 5) * 5);
}
const lob = {};
function renderLobby() {
  const modal = $('#lobby');
  const show = S.phase === 'LOBBY' && !mini() && !!hostId;
  if (modal.hidden === show) modal.hidden = !show;
  if (!show) return;
  const host = amHost();
  const key = `${I.lang}|${host}`;
  if (keys.lobby !== key) {
    keys.lobby = key;
    lob.seats = [0, 1, 2, 3].map(c => {
      const e = el('div', 'seat');
      e.style.setProperty('--c', A.COL[c].d);
      e.style.setProperty('--p', A.COL[c].p);
      e.append(el('span', 'spic'), el('div', 'nmw'), el('div', 'acts'));
      return e;
    });
    const seats = el('div', 'seatrow');
    seats.append(...lob.seats);
    const opts = el('div', 'opts');
    const LAB = { dice: v => tr(`o.dice.${v}`), horses: v => tr(`o.horses.${v}`), block: v => tr(`o.block.${v}`), first: v => tr(`o.first.${v}`), time: v => `${v}s`, lv: v => tr(`lv.${v}`) };
    lob.rows = Object.keys(OPTS).map(k => {
      const row = el('div', 'optrow');
      row.append(el('span', 'ol', tr(`lobby.${k}`)));
      OPTS[k].forEach(v => {
        const b = el('button', 'tbtn', LAB[k](v));
        b.type = 'button';
        b.onclick = () => {
          sound.click();
          toOwner({ t: 'SET', [k]: v });
        };
        b.dataset.k = k;
        b.dataset.v = v;
        row.append(b);
      });
      opts.append(row);
      return row;
    });
    const chk = el('label', 'chk');
    const box = el('input');
    box.type = 'checkbox';
    box.checked = autoMove();
    box.onchange = () => store.set('cangua-auto', box.checked ? 1 : 0);
    chk.append(box, el('span', null, tr('lobby.auto')));
    lob.btns = el('div', 'pbtns');
    lob.note = el('p', 'note center');
    const fbr = el('div', 'fbrow');
    const fb = window.F4TFeedback && window.F4TFeedback.button({ game: GAME_NAME, lang: I.lang });
    if (fb) fbr.append(fb);
    modal.querySelector('.panel').replaceChildren(el('h2', null, GAME_NAME), el('p', 'lead', tr('lobby.sub')), el('h3', null, tr('lobby.seats')), seats, lob.btns, lob.note, opts, chk, PROG.panel(), fbr);
    keys.live = '';
    [0, 1, 2, 3].forEach(c => (keys[`seat${c}`] = keys[`seatb${c}`] = keys[`seatp${c}`] = ''));
  }
  const me = mySeat();
  S.seats.forEach((s, c) => {
    const e = lob.seats[c];
    e.classList.toggle('me', c === me);
    const kp = s && s.id ? `p${s.id}` : s ? `b${S.settings.lv}` : 'e';
    if (keys[`seatp${c}`] !== kp) {
      keys[`seatp${c}`] = kp;
      e.replaceChild(seatPic(c, s, 40), e.children[0]);
    }
    const k1 = s ? s.id || `bot${S.settings.lv}` : '-';
    if (keys[`seat${c}`] !== k1) {
      keys[`seat${c}`] = k1;
      e.replaceChild(nameNode(s, 15), e.children[1]);
    }
    const k2 = `${k1}|${c === me}|${host}`;
    if (keys[`seatb${c}`] === k2) return;
    keys[`seatb${c}`] = k2;
    const acts = e.children[2];
    acts.replaceChildren();
    const b = (cls, text, fn) => {
      const x = el('button', `sb ${cls}`.trim(), text);
      x.type = 'button';
      x.onclick = () => {
        sound.click();
        fn();
      };
      acts.append(x);
    };
    if (!s) {
      b('', tr('lobby.sit'), () => {
        store.set('cangua-watch', 0);
        toOwner({ t: 'SIT', c });
      });
      if (host) b('alt', tr('lobby.addBot'), () => toOwner({ t: 'BOT', c }));
    } else if (c === me)
      b('alt', tr('lobby.stand'), () => {
        store.set('cangua-watch', 1);
        toOwner({ t: 'STAND' });
      });
    else if (s.bot && host) b('alt', '✕', () => toOwner({ t: 'BOT', c }));
  });
  const n = S.seats.filter(Boolean).length;
  const live = `${JSON.stringify(S.settings)}|${n}|${host}`;
  if (keys.live === live) return;
  keys.live = live;
  lob.rows.forEach(row =>
    row.querySelectorAll('.tbtn').forEach(b => {
      b.classList.toggle('on', String(S.settings[b.dataset.k]) === b.dataset.v);
      b.disabled = !host;
    })
  );
  lob.btns.replaceChildren();
  if (host) {
    if (n < 4) lob.btns.append(big('alt', tr('lobby.fill'), () => toOwner({ t: 'FILL' })));
    lob.btns.append(big('', tr('lobby.start'), () => toOwner({ t: 'START' }), n < 2));
  }
  setText(lob.note, [n < 2 ? tr('lobby.need2') : tr('lobby.est', { n: minutes() }), host ? '' : tr('lobby.wait')].filter(Boolean).join(' · '));
}
function renderResult() {
  const modal = $('#result');
  const show = S.phase === 'OVER' && !mini() && calm() && !!S.g;
  if (!show) {
    modal.hidden = true;
    keys.res = '';
    X.showOver = 0;
    return;
  }
  if (!X.showOver) {
    // let everyone see the last horse get home first
    X.showOver = Date.now() + 1800;
    setTimeout(render, 1850);
  }
  if (Date.now() < X.showOver) return;
  modal.hidden = false;
  const key = `${S.gid}|${I.lang}|${amHost()}`;
  if (keys.res === key) return;
  keys.res = key;
  const list = el('div', 'rlist');
  S.g.place.forEach((c, i) => {
    const s = S.seats[c];
    if (!s) return;
    const row = el('div', 'rrow');
    row.style.setProperty('--p', A.COL[c].p);
    const w = s.id ? S.wins[s.id] || 0 : 0;
    row.append(el('div', 'rk', ['🥇', '🥈', '🥉', '🐢'][i]), s.id ? seatPic(c, s, 40) : img(pic(c, i ? 'idle' : 'happy')), nameNode(s, 16), el('div', 'pt', w ? (w === 1 ? tr('res.win1') : tr('res.wins', { n: w })) : ''));
    list.append(row);
  });
  const panel = modal.querySelector('.panel');
  panel.replaceChildren(el('h2', null, tr('res.title')), list);
  const got = PROG.endBlock();
  if (got) panel.append(got);
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) panel.append(rate);
  const btns = el('div', 'pbtns');
  if (amHost()) btns.append(big('alt', tr('res.lobby'), () => toOwner({ t: 'LOBBY' })), big('', tr('res.again'), () => (PROG.clearFresh(), toOwner({ t: 'START' }))));
  else btns.append(el('p', 'note', tr('lobby.wait')));
  panel.append(btns);
}
function setHelp(on) {
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const rows = [
    ['out', () => img(pic(0, 'rear'))],
    ['move', () => img(pic(1, 'hop'))],
    ['kick', () => img(pic(3, 'dizzy'))],
    ['gate', () => el('b', null, '⬆')],
    ['climb', () => el('b', null, '1 → 6')],
    ['win', () => img(pic(2, 'happy'))],
  ].map(([k, p]) => {
    const r = el('div', 'hrow');
    const box = el('div', 'pic');
    box.append(p());
    r.append(box, el('p', null, tr(`help.${k}`)));
    return r;
  });
  const btns = el('div', 'pbtns');
  btns.append(big('', tr('help.ok'), () => setHelp(false)));
  modal.querySelector('.panel').replaceChildren(el('h2', null, tr('help.title')), ...rows, el('p', 'note', tr('help.keys')), K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
}
function setLang(l) {
  I.set(l);
  Object.keys(keys).forEach(k => k !== 'view' && (keys[k] = ''));
  stText = sayText = '\0';
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: l });
  if (!$('#help').hidden) setHelp(true);
  render();
}

// ---------------------------------------------------------------- wiring
if (music) music.play('theme');
if (window.F4TAudio) window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang });
if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  sound.click();
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});
$('#help-btn').addEventListener('click', () => {
  sound.click();
  setHelp($('#help').hidden);
});
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  setLang(I.lang === 'vi' ? 'en' : 'vi');
});
$('#exit-btn').addEventListener('click', () => K.confirm({ title: tr('exit.title'), text: tr('exit.text'), yes: tr('exit.yes'), no: tr('exit.no'), onYes: () => toOwner({ t: 'LOBBY' }) }));
$('#help').addEventListener('click', e => e.target === e.currentTarget && setHelp(false));
window.addEventListener('resize', () => {
  fit();
  render();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  if (gotState) snap();
  lastT = performance.now();
  render();
  onCalm();
  wake();
});

function tick() {
  ownerTick();
  updateClock();
  // the host never answered my request: let me try again
  if (sent && Date.now() - sent.at > 2500) {
    sent = null;
    render();
  }
}
setInterval(tick, 120);
try {
  // keeps the host's clock going while its tab is in the background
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
    const next = nextHost();
    if (next === ss.me.id) takeover();
    else hostId = next;
  }
  render();
});
window.addEventListener('free4talk:display-mode', e => {
  ss.displayMode = e.detail.data;
  const m = ss.displayMode === 'MINIMIZED';
  document.body.classList.toggle('mini', m);
  sound.mute(m);
  if (music) music.mute(m);
  if (m) setHelp(false);
  fit();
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
// the canvas draws digits with the web font: repaint the board once it is in
if (document.fonts && document.fonts.load) document.fonts.load("800 20px 'Baloo 2'", '123').then(fit, () => {});
if (window.F4TReact) F4TReact.mount({ f4t, lang: () => I.lang, pos: { left: '10px', bottom: '10px' }, anchor: id => {
  const c = S.seats.findIndex(s => s && s.id === id);
  if (c < 0 || mini()) return null;
  const r = cards[c].e.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: Math.max(60, r.top) };
} });
f4t.sendReady();

// dev: how much any two horses cover each other, worst case so far (the board must stay readable)
const OV = { max: 0, at: '' };
function watchOverlap(hs) {
  for (let i = 0; i < hs.length; i++)
    for (let j = 0; j < i; j++) {
      const a = A.hbox(hs[i]);
      const b = A.hbox(hs[j]);
      const x = Math.min(a[2], b[2]) - Math.max(a[0], b[0]);
      const y = Math.min(a[3], b[3]) - Math.max(a[1], b[1]);
      if (x <= 0.5 || y <= 0.5) continue;
      const r = (x * y) / Math.min((a[2] - a[0]) * (a[3] - a[1]), (b[2] - b[0]) * (b[3] - b[1]));
      if (r > OV.max) {
        OV.max = r;
        OV.at = JSON.stringify({ a: hs[i], b: hs[j], ev: X.cur && X.cur.ev, t: X.cur && X.cur.t });
      }
    }
}
if (dev)
  window.__cn = {
    get S() { return S; },
    get host() { return hostId; },
    get sel() { return sel; },
    get sent() { return sent; },
    X, O, D, R, A, V, N, Z, OV, hits, outline, PERF, PROG, ss, toOwner, push, myMoves, canRoll, calm, mySeat, sendRoll, sendMove, setClock, pathOf, ownerTick,
  };

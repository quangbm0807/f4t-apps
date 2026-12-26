// Bầu Cua Tôm Cá — a Free4Talk External App: the Vietnamese New Year dice game for any number of players.
// The host's browser (the room OWNER at first) keeps everyone's xu, takes the bets, shakes the bowl with
// three dice and pays out. Dice are rolled only when the bowl closes and stay on the host until it lifts.
// If the host leaves, the next player takes over with the same xu and bets.

const f4t = window.Free4Talk();
const K = window.F4TKit;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.BC_I18N, 'bc-lang');
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;

const GAME_ID = 'bau-cua';
const GAME_NAME = 'Bầu Cua Tôm Cá';
const CHIPS = [1, 5, 10, 25];
const CHIP_COL = ['#94b0c2', '#a7f070', '#ffcd75', '#f77bb5'];
const START = 100; // xu each player starts with
const LIXI = 10; // a broke player's lucky money at the next round
const OPTS = { rounds: [5, 10, 15, 20], secs: [8, 12, 20] };
const ROLL_MS = 1700; // the bowl shakes
const SHOW_MS = 6000; // the dice stay up
const COLS = ['#a7f070', '#41a6f6', '#f77bb5', '#ffcd75', '#73eff7', '#ef7d57', '#c3a6ff', '#f4f4f4', '#38b764', '#94b0c2'];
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
const sum = a => (a || []).reduce((x, y) => x + y, 0);

// ---------------------------------------------------------------- public state (everyone gets it)
let S = {
  phase: 'LOBBY', // LOBBY | BET | ROLL | SHOW | END
  host: '',
  gid: 0,
  rd: 0,
  order: [],
  watch: {},
  look: {},
  col: {}, // id -> colour index (chips and the ring on the avatar)
  in: {}, // id -> 1: playing this game (late joiners come in at the next round)
  coins: {}, // id -> xu not on the table
  bets: {}, // id -> [6] xu on each animal this round
  dice: [], // the three faces, only after the bowl lifts
  hist: [], // [{ r, d }] newest first
  delta: {}, // id -> net xu of the last roll
  lixi: {}, // id -> 1: got lucky money this round
  win: [], // richest at the end
  settings: { rounds: 10, secs: 12 },
};
// host only: the dice under the bowl and the next deadline
const O = { dice: [], at: 0 };
// this machine's clock for the deadline
const D = { at: 0 };

const mini = () => document.body.classList.contains('mini');
const players = () => S.order.filter(id => !S.watch[id]);
const playing = id => !!S.in[id] && !S.watch[id] && S.order.includes(id);
const betOf = id => S.bets[id] || [0, 0, 0, 0, 0, 0];
const countOf = k => S.dice.filter(d => d === k).length;
const colOf = id => COLS[(S.col[id] || 0) % COLS.length];
// xu still on the table: after the bowl lifts the bets are settled into coins
const onTable = id => (S.phase === 'BET' || S.phase === 'ROLL' ? sum(S.bets[id]) : 0);

// ---------------------------------------------------------------- who runs the game
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set();
const nextHost = (skip = '') => ss.allIds().filter(id => id !== skip).sort()[0] || '';

function push() {
  clearTimeout(pushT);
  pushT = 0;
  const tm = { e: O.at ? Math.max(1, O.at - Date.now()) : 0 };
  ss.broadcast({ t: 'STATE', s: S, tm });
  applyState(clone(S), tm);
}
// many bets land at once: one STATE for all of them
let pushT = 0;
function pushSoon() {
  if (!pushT) pushT = setTimeout(push, 60);
}
function toOwner(d) {
  if (amHost()) onOwner(ss.me.id, d);
  else if (hostId) ss.send(hostId, d);
}
const roll3 = () => [0, 1, 2].map(() => Math.floor(rand() * 6));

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
  O.at = S.phase === 'LOBBY' || S.phase === 'END' ? 0 : Math.max(now + 1500, D.at || 0);
  if (S.phase === 'ROLL') O.dice = roll3();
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
function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem('bc-settings') || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem('bc-settings', JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
function ownerSyncOrder() {
  const ids = [ss.me.id, ...ss.allIds().filter(id => id !== ss.me.id)].filter(Boolean);
  ids.forEach(id => !S.order.includes(id) && S.order.push(id));
  S.order = S.order.filter(id => ids.includes(id));
  ['watch', 'col', 'in', 'coins', 'bets', 'delta', 'lixi'].forEach(k => Object.keys(S[k]).forEach(id => !ids.includes(id) && delete S[k][id]));
  if (S.phase === 'LOBBY') Object.keys(S.look).forEach(id => !ids.includes(id) && delete S.look[id]);
  // a colour per player that stays put while they are here
  S.order.forEach(id => {
    if (S.col[id] != null) return;
    const used = new Set(Object.values(S.col));
    let i = 0;
    while (used.has(i) && i < COLS.length) i++;
    S.col[id] = i % COLS.length;
  });
}
const validLook = l => l === '' || (window.F4TProgress && F4TProgress.valid(l) && !!F4TProgress.HATS[l]);

function startGame() {
  ownerSyncOrder();
  S.gid = 1 + Math.floor(rand() * 1e9);
  S.rd = 0;
  S.in = {};
  S.coins = {};
  S.hist = [];
  S.win = [];
  startRound();
}
function startRound() {
  ownerSyncOrder();
  S.rd++;
  S.lixi = {};
  players().forEach(id => {
    if (S.in[id]) return;
    S.in[id] = 1;
    S.coins[id] = START;
  });
  Object.keys(S.in).forEach(id => {
    if ((S.coins[id] || 0) > 0) return;
    S.coins[id] = LIXI;
    S.lixi[id] = 1;
  });
  S.bets = {};
  S.dice = [];
  S.delta = {};
  S.phase = 'BET';
  O.dice = [];
  O.at = Date.now() + S.settings.secs * 1000;
  push();
}
function closeBets() {
  S.phase = 'ROLL';
  O.dice = roll3();
  O.at = Date.now() + ROLL_MS;
  push();
}
// each die showing your animal pays the bet once; you also get the bet back. No die: the bet is lost.
function payout(bet, dice) {
  let back = 0;
  let net = 0;
  bet.forEach((b, k) => {
    if (!b) return;
    const c = dice.filter(d => d === k).length;
    if (c) {
      back += b * (c + 1);
      net += b * c;
    } else net -= b;
  });
  return { back, net };
}
function reveal() {
  S.dice = O.dice.length === 3 ? O.dice.slice() : roll3();
  S.delta = {};
  Object.keys(S.bets).forEach(id => {
    const { back, net } = payout(S.bets[id], S.dice);
    S.coins[id] = (S.coins[id] || 0) + back;
    S.delta[id] = net;
  });
  S.hist = [{ r: S.rd, d: S.dice.slice() }, ...S.hist].slice(0, 5);
  S.phase = 'SHOW';
  O.at = Date.now() + SHOW_MS;
  push();
}
function endGame() {
  const ids = Object.keys(S.in).filter(playing);
  const top = Math.max(0, ...ids.map(id => S.coins[id] || 0));
  S.win = ids.filter(id => (S.coins[id] || 0) === top);
  S.phase = 'END';
  O.at = 0;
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
  if (!O.at || now < O.at) return;
  if (S.phase === 'BET') closeBets();
  else if (S.phase === 'ROLL') reveal();
  else if (S.phase === 'SHOW') {
    if (S.rd >= S.settings.rounds) endGame();
    else startRound();
  }
}
function onLeave() {
  ownerSyncOrder();
  push();
}
function refund(id) {
  const b = sum(S.bets[id]);
  if (!b) return;
  S.coins[id] = (S.coins[id] || 0) + b;
  delete S.bets[id];
}

function onOwner(from, d) {
  const host = from === ss.me.id;
  switch (d.t) {
    case 'HELLO':
      ownerSyncOrder();
      if (!S.order.includes(from)) S.order.push(from);
      if (d.watch) {
        if (S.phase === 'BET') refund(from);
        S.watch[from] = 1;
      } else delete S.watch[from];
      if (validLook(d.l)) S.look[from] = d.l;
      ownerSyncOrder();
      return push();
    case 'LOOK':
      if (!validLook(d.l) || S.look[from] === d.l) return;
      S.look[from] = d.l;
      return push();
    case 'WATCH':
      if (d.on) {
        if (S.phase === 'BET') refund(from);
        S.watch[from] = 1;
      } else delete S.watch[from];
      return push();
    case 'SET': {
      if (!host || (S.phase !== 'LOBBY' && S.phase !== 'END')) return;
      let ch = false;
      Object.keys(OPTS).forEach(k => {
        if (d[k] != null && OPTS[k].includes(d[k]) && S.settings[k] !== d[k]) {
          S.settings[k] = d[k];
          ch = true;
        }
      });
      if (!ch) return;
      saveOwner();
      return push();
    }
    case 'START':
      if (!host || (S.phase !== 'LOBBY' && S.phase !== 'END') || !players().length) return;
      return startGame();
    case 'LOBBY':
      if (!host || S.phase === 'LOBBY') return;
      Object.assign(S, { phase: 'LOBBY', in: {}, coins: {}, bets: {}, dice: [], hist: [], delta: {}, lixi: {}, win: [] });
      Object.assign(O, { dice: [], at: 0 });
      ownerSyncOrder();
      return push();
    case 'BET': {
      if (S.phase !== 'BET' || d.rd !== S.rd || !playing(from)) return;
      const k = d.k;
      const v = d.v;
      if (!Number.isInteger(k) || k < 0 || k > 5 || !CHIPS.includes(v) || (S.coins[from] || 0) < v) return;
      const b = (S.bets[from] = S.bets[from] ? S.bets[from].slice() : [0, 0, 0, 0, 0, 0]);
      b[k] += v;
      S.coins[from] -= v;
      return pushSoon();
    }
    case 'CLR':
      if (S.phase !== 'BET' || d.rd !== S.rd || !S.bets[from]) return;
      refund(from);
      return pushSoon();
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
  if (was !== hostId && !amHost()) toOwner({ t: 'HELLO', watch: myWatchPref(), l: PROG.look });
}

let prev = null;
function applyState(s, tm) {
  const old = prev;
  S = s;
  D.at = tm.e ? Date.now() + tm.e : 0;
  effects(old, S);
  countProgress();
  prev = clone(S);
  render();
}

// ---------------------------------------------------------------- betting (this machine)
let chip = 5;
function tapTile(k) {
  if (!playing(ss.me.id)) {
    if (S.phase !== 'LOBBY' && !S.watch[ss.me.id]) K.toast(tr('toast.wait'), 'info');
    return;
  }
  if (S.phase !== 'BET') {
    SFX.no();
    return K.toast(tr('toast.closed'), 'info');
  }
  if ((S.coins[ss.me.id] || 0) < chip) {
    SFX.no();
    return K.toast(tr('toast.poor'));
  }
  SFX.chip();
  toOwner({ t: 'BET', rd: S.rd, k, v: chip });
}
function clearBets() {
  if (S.phase !== 'BET' || !sum(S.bets[ss.me.id])) return;
  SFX.click();
  toOwner({ t: 'CLR', rd: S.rd });
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'bc-me',
  lookKey: 'bc-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { r: 0, w: 0, big: 0, tri: 0, lastR: '', lastG: '' },
  badges: [
    { id: 'r1', icon: '🎲', need: ['r', 1], name: ['First roll', 'Ván đầu tiên'], how: ['Bet in a round', 'Đặt cược 1 ván'] },
    { id: 'big', icon: '💰', need: ['big', 1], name: ['Jackpot', 'Trúng đậm'], how: ['Win 50 xu in one roll', 'Thắng 50 xu trong 1 ván'] },
    { id: 'tri', icon: '🦀', need: ['tri', 1], name: ['Triple', 'Ba con'], how: ['All three dice show your animal', 'Cả ba hột ra đúng con bạn đặt'] },
    { id: 'w1', icon: '🧧', need: ['w', 1], name: ['New year tycoon', 'Đại gia đầu năm'], how: ['Finish a game with the most xu', 'Nhiều xu nhất khi hết ván'] },
    { id: 'r50', icon: '🎪', need: ['r', 50], name: ['Regular', 'Khách quen'], how: ['Bet in 50 rounds', 'Đặt cược 50 ván'] },
    { id: 'w5', icon: '👑', need: ['w', 5], name: ['Bowl master', 'Vua bầu cua'], how: ['Win 5 games', 'Thắng 5 trận'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'r1' },
    { id: 'party', badge: 'big' },
    { id: 'propeller', badge: 'tri' },
    { id: 'cowboy', badge: 'w1' },
    { id: 'top', badge: 'r50' },
    { id: 'crown', badge: 'w5' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    render();
  },
  line: (r, l) => (r.r ? (l === 'vi' ? `${r.r} ván · ${r.w} trận thắng` : `${r.r} rounds · ${r.w} wins`) : ''),
});
function countProgress() {
  const me = ss.me.id;
  if (!me) return;
  if (S.phase === 'SHOW' && S.delta[me] != null) {
    const tag = `${S.gid}:${S.rd}`;
    if (PROG.rec.lastR !== tag) {
      const b = betOf(me);
      const tri = b.some((v, k) => v && countOf(k) === 3);
      PROG.set({ lastR: tag, r: PROG.rec.r + 1, big: PROG.rec.big + (S.delta[me] >= 50 ? 1 : 0), tri: PROG.rec.tri + (tri ? 1 : 0) });
    }
  }
  if (S.phase === 'END' && S.win.includes(me) && PROG.rec.lastG !== String(S.gid)) PROG.set({ lastG: String(S.gid), w: PROG.rec.w + 1 });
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
    return v == null ? d : v;
  } catch (err) {
    return d;
  }
}
function setPref(k, v) {
  try {
    localStorage.setItem(k, String(v));
  } catch (err) {
    /* storage blocked */
  }
}
const myWatchPref = () => pref('bc-watch', '0') === '1';

// ---------------------------------------------------------------- sound
const SFX = {
  chip: () => sound.tone([1046, 1568], 0.04, 'triangle', 0.035),
  other: () => sound.tone([784], 0.03, 'triangle', 0.015),
  no: () => sound.tone([180, 140], 0.07, 'square', 0.025),
  shake: () => sound.tone([150, 190, 140, 200, 150, 210, 140, 190, 160, 220, 150, 200, 170, 230], 0.09, 'square', 0.02),
  lift: () => sound.tone([392, 587, 784], 0.07, 'triangle', 0.045),
  good: () => sound.good(),
  bad: () => sound.tone([330, 262, 196], 0.1, 'triangle', 0.035),
  lixi: () => sound.tone([659, 880, 1175], 0.08, 'triangle', 0.045),
  win: () => sound.win(),
  end: () => sound.tone([392, 523, 659, 523], 0.1, 'triangle', 0.045),
  start: () => sound.start(),
  click: () => sound.click(),
};
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.1 } }) : null;
const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---------------------------------------------------------------- effects from STATE changes
function effects(a, b) {
  if (!a || !b) return;
  const me = ss.me.id;
  const quiet = mini();
  if (b.phase === 'BET' && (a.gid !== b.gid || a.rd !== b.rd)) {
    if (!quiet) SFX.start();
    if (b.rd > 1 && !quiet) K.toast(tr('toast.round', { n: b.rd }), 'info');
    if (b.lixi[me]) {
      SFX.lixi();
      setTimeout(() => K.toast(tr('toast.lixi', { n: LIXI }), 'info'), 900);
    }
    return;
  }
  if (a.gid !== b.gid || a.rd !== b.rd) return;
  if (b.phase === 'BET') {
    const n = o => Object.keys(o.bets).reduce((x, id) => x + (id === me ? 0 : sum(o.bets[id])), 0);
    if (n(b) > n(a) && !quiet) SFX.other();
  }
  if (a.phase === 'BET' && b.phase === 'ROLL' && !quiet) SFX.shake();
  if (a.phase !== 'SHOW' && b.phase === 'SHOW') {
    if (!quiet) SFX.lift();
    const dl = b.delta[me];
    if (dl != null) {
      setTimeout(() => {
        if (dl > 0) SFX.good();
        else if (dl < 0) SFX.bad();
        if (dl) floatText(dl > 0 ? `+${dl}` : String(dl), dl > 0);
      }, 450);
    }
  }
  if (a.phase !== 'END' && b.phase === 'END') {
    if (b.win.includes(me)) {
      SFX.win();
      luckRain(46);
    } else SFX.end();
  }
}
function floatText(text, good) {
  if (mini() || reducedMotion()) return;
  const f = el('div', `float${good ? '' : ' neg'}`, text);
  $('#stage').append(f);
  setTimeout(() => f.remove(), 1400);
}

// ---------------------------------------------------------------- layout: one design box scaled to the frame
const LAY = { land: { W: 1000, H: 660 }, port: { W: 480, H: 860 } };
let mode = 'land';
function fit() {
  const w = window.innerWidth || 1000;
  const h = window.innerHeight || 660;
  const m = w / h < 0.95 ? 'port' : 'land';
  const Lx = LAY[m];
  const scale = Math.min(w / Lx.W, h / Lx.H);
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

// ---------------------------------------------------------------- the six animals (64 x 64, chunky outline)
const INK = '#1a1c2c';
const SYM = [
  // 0 nai (deer)
  `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M23 22 L17 6 M19 13 L11 10 M21 18 L13 18 M41 22 L47 6 M45 13 L53 10 M43 18 L51 18" fill="none" stroke="#5d275d" stroke-width="4"/><ellipse cx="14" cy="30" rx="8" ry="5" fill="#b86f3c" transform="rotate(-25 14 30)"/><ellipse cx="50" cy="30" rx="8" ry="5" fill="#b86f3c" transform="rotate(25 50 30)"/><path d="M18 30 Q18 20 32 20 Q46 20 46 30 L42 50 Q32 60 22 50 Z" fill="#c98345"/><ellipse cx="32" cy="50" rx="9" ry="7" fill="#f0c99a"/></g><ellipse cx="32" cy="47" rx="4" ry="3" fill="${INK}"/><circle cx="25" cy="34" r="3" fill="${INK}"/><circle cx="39" cy="34" r="3" fill="${INK}"/><circle cx="26" cy="33" r="1" fill="#fff"/><circle cx="40" cy="33" r="1" fill="#fff"/>`,
  // 1 bầu (gourd)
  `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M32 6 L32 13" stroke="#5d275d" stroke-width="5"/><path d="M33 9 Q44 2 50 10 Q42 14 33 11 Z" fill="#38b764"/><path d="M32 12 C22 12 22 24 25 28 C12 32 10 54 32 58 C54 54 52 32 39 28 C42 24 42 12 32 12 Z" fill="#a7f070"/></g><path d="M24 38 Q20 46 26 52" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round" opacity=".7"/><path d="M30 16 Q27 20 28 24" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round" opacity=".7"/>`,
  // 2 gà (rooster)
  `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M14 40 Q4 30 8 16 Q14 26 20 28 Q12 18 16 8 Q22 22 26 30 Z" fill="#257179"/><path d="M20 26 Q20 58 36 58 Q54 58 52 38 Q50 30 44 26 L44 18 Q44 10 36 12 Q28 14 30 24 Z" fill="#f4f4f4"/><path d="M30 14 Q30 4 36 8 Q38 2 42 7 Q47 5 46 13 Z" fill="#b13e53"/><path d="M44 18 L54 21 L44 25 Z" fill="#ffcd75"/><path d="M44 26 Q48 34 43 34 Q40 30 42 26 Z" fill="#b13e53"/><path d="M28 40 Q34 48 42 42" fill="none" stroke-width="2.5"/></g><circle cx="38" cy="18" r="2.6" fill="${INK}"/>`,
  // 3 cá (fish)
  `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round"><path d="M44 32 L60 18 L58 32 L60 46 Z" fill="#3b5dc9"/><path d="M26 18 Q30 10 38 16" fill="#3b5dc9"/><ellipse cx="28" cy="32" rx="22" ry="14" fill="#41a6f6"/><path d="M26 44 L30 52 L36 44" fill="#3b5dc9"/></g><path d="M28 25 Q32 32 28 39 M35 25 Q39 32 35 39" stroke="#73eff7" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M18 22 Q16 32 18 42" stroke="${INK}" stroke-width="2" fill="none" opacity=".5"/><circle cx="13" cy="29" r="3.4" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="12.5" cy="29" r="1.6" fill="${INK}"/>`,
  // 4 cua (crab)
  `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M14 40 L4 46 M16 46 L8 54 M50 40 L60 46 M48 46 L56 54" fill="none"/><path d="M20 32 L12 24 M44 32 L52 24" fill="none" stroke-width="4"/><path d="M4 20 Q4 8 14 8 Q20 10 18 16 L12 16 L14 22 Q6 26 4 20 Z" fill="#ef7d57"/><path d="M60 20 Q60 8 50 8 Q44 10 46 16 L52 16 L50 22 Q58 26 60 20 Z" fill="#ef7d57"/><path d="M26 28 L24 20 M38 28 L40 20" fill="none"/><ellipse cx="32" cy="40" rx="20" ry="13" fill="#e0533e"/></g><circle cx="24" cy="19" r="3.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="40" cy="19" r="3.5" fill="#fff" stroke="${INK}" stroke-width="2"/><circle cx="24" cy="19" r="1.6" fill="${INK}"/><circle cx="40" cy="19" r="1.6" fill="${INK}"/><path d="M24 44 Q32 49 40 44" stroke="${INK}" stroke-width="2.5" fill="none" stroke-linecap="round"/><circle cx="22" cy="36" r="2" fill="#ffcd75"/><circle cx="42" cy="36" r="2" fill="#ffcd75"/>`,
  // 5 tôm (shrimp)
  `<g stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M38 14 Q24 2 6 6 M40 12 Q30 -2 14 2" fill="none" stroke-width="2.5"/><path d="M14 50 L4 44 L6 58 Z M14 50 L10 62 L20 58 Z" fill="#ef7d57"/><circle cx="20" cy="52" r="7" fill="#f77bb5"/><circle cx="30" cy="51" r="8" fill="#f77bb5"/><circle cx="40" cy="45" r="9" fill="#f77bb5"/><circle cx="46" cy="35" r="9.5" fill="#f77bb5"/><circle cx="45" cy="24" r="10" fill="#f77bb5"/><path d="M36 14 Q44 8 52 14 Q56 20 54 26 L40 22 Z" fill="#ef7d57"/><path d="M34 38 L28 42 M38 32 L31 34 M36 28 L30 28" fill="none" stroke-width="2.5"/></g><circle cx="47" cy="17" r="2.4" fill="${INK}"/>`,
];
const symSvg = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 64 64" aria-hidden="true">${SYM[k]}</svg>`;
const BOWL = `<svg viewBox="0 0 110 100" aria-hidden="true"><path d="M8 92 Q4 20 55 14 Q106 20 102 92 Z" fill="#d23c4b" stroke="${INK}" stroke-width="4"/><path d="M18 84 Q18 34 55 28" stroke="#ff8a8a" stroke-width="5" fill="none" stroke-linecap="round" opacity=".6"/><rect x="2" y="86" width="106" height="10" rx="4" fill="#ffcd75" stroke="${INK}" stroke-width="4"/><ellipse cx="55" cy="12" rx="14" ry="7" fill="#ffcd75" stroke="${INK}" stroke-width="4"/><text x="55" y="66" text-anchor="middle" font-size="30" font-weight="800" fill="#ffcd75" stroke="${INK}" stroke-width="1.5" font-family="serif">福</text></svg>`;

// ---------------------------------------------------------------- names + avatars
function nameNode(id, size = 15, align = 'left', color = '#f4f4f4') {
  if (id === ss.me.id) return el('span', 'you', tr('you'));
  return K.nameFrame(f4t, id, { fontSize: `${size}px`, fontWeight: '800', textAlign: align, color, lineHeight: `${Math.round(size * 1.35)}px`, fontFamily: 'Baloo 2, system-ui, Segoe UI, sans-serif' });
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
let helpOpen = false;
let optsOpen = false;

function render() {
  document.documentElement.lang = I.lang;
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  renderHud();
  renderPlate();
  renderBoard();
  renderBar();
  renderPlayers();
  renderOpts();
  renderWin();
  renderLobby();
  syncLook();
}

function renderHud() {
  const box = $('#round');
  const show = S.phase !== 'LOBBY';
  box.hidden = !show;
  if (!show) return;
  const key = `${I.lang}|${S.rd}|${S.settings.rounds}`;
  if (keysR.hud === key) return;
  keysR.hud = key;
  box.replaceChildren(K.digits(tr('hud.round', { n: S.rd, m: S.settings.rounds })));
}

const DICE_POS = [
  [30, 40, -10],
  [124, 32, 8],
  [78, 118, -4],
];
function renderPlate() {
  const bowl = $('#bowl');
  if (!bowl.firstChild) bowl.innerHTML = BOWL;
  const up = (S.phase === 'SHOW' || S.phase === 'END') && S.dice.length === 3;
  bowl.classList.toggle('up', up);
  bowl.classList.toggle('shake', S.phase === 'ROLL' && !mini() && !reducedMotion());
  const dice = $('#dice');
  const dk = up ? `${S.gid}|${S.rd}|${S.dice.join('')}` : '';
  if (keysR.dice !== dk) {
    keysR.dice = dk;
    dice.replaceChildren();
    if (up)
      S.dice.forEach((k, i) => {
        const d = el('div', 'die');
        const [x, y, r] = DICE_POS[i];
        d.style.left = `${x}px`;
        d.style.top = `${y}px`;
        d.style.setProperty('--r', `${r + ((S.rd * 7 + i * 5) % 9) - 4}deg`);
        d.innerHTML = symSvg(k);
        dice.append(d);
      });
  }
  // the line under the plate
  const me = ss.me.id;
  const st = $('#state');
  let big = '';
  let sub = '';
  let cls = '';
  if (S.phase === 'LOBBY') big = tr('st.lobby');
  else if (S.phase === 'BET') {
    big = playing(me) ? tr('st.bet') : S.watch[me] ? tr('st.watch') : tr('st.later');
    sub = 'clock';
  } else if (S.phase === 'ROLL') {
    big = tr('st.roll');
    sub = tr('st.rollSub');
  } else if (S.dice.length === 3) {
    const seenK = [];
    S.dice.forEach(k => !seenK.includes(k) && seenK.push(k));
    big = tr('st.show', { list: seenK.map(k => `${cap(tr(`sym.${k}`))} ×${countOf(k)}`).join(' · ') });
    const dl = S.delta[me];
    if (dl == null) sub = playing(me) ? tr('st.none') : S.watch[me] ? tr('st.watch') : tr('st.later');
    else if (dl > 0) {
      sub = tr('st.win', { n: dl });
      cls = 'up';
    } else if (dl < 0) {
      sub = tr('st.lose', { n: -dl });
      cls = 'dn';
    } else sub = tr('st.even');
  }
  const key = `${I.lang}|${big}|${sub}|${cls}`;
  if (keysR.state !== key) {
    keysR.state = key;
    st.replaceChildren(el('b', null, big));
    if (sub && sub !== 'clock') st.append(el('small', cls, sub));
    if (sub === 'clock' || S.phase === 'SHOW') st.append(el('small', 'clock'));
  }
  $('#timer').hidden = S.phase !== 'BET';
  // last rounds
  const hk = `${I.lang}|${S.hist.map(h => `${h.r}:${h.d.join('')}`).join(',')}`;
  if (keysR.hist !== hk) {
    keysR.hist = hk;
    const box = $('#hist');
    box.replaceChildren();
    const rows = S.hist.slice(S.phase === 'SHOW' || S.phase === 'END' ? 1 : 0, 4);
    if (rows.length) {
      box.append(el('h4', null, tr('hist.t')));
      rows.forEach(h => {
        const row = el('div', 'hrow');
        row.append(el('span', null, tr('hist.r', { n: h.r })));
        row.insertAdjacentHTML('beforeend', h.d.map(k => symSvg(k)).join(''));
        box.append(row);
      });
    }
  }
  updateClocks();
}
const cap = s => s.charAt(0) + s.slice(1).toLowerCase();
function updateClocks() {
  const now = Date.now();
  const left = D.at ? Math.max(0, D.at - now) : 0;
  const t = $('#timer');
  if (!t.hidden) {
    const pct = `${Math.max(0, Math.min(100, (left / (S.settings.secs * 1000)) * 100)).toFixed(1)}%`;
    if (t.firstChild.style.width !== pct) t.firstChild.style.width = pct;
  }
  const c = $('#state .clock');
  if (c) {
    const n = Math.ceil(left / 1000);
    if (S.phase === 'BET') setText(c, tr('st.betSub', { n }));
    else if (S.phase === 'SHOW') setText(c, S.rd >= S.settings.rounds ? tr('st.last', { n }) : tr('st.next', { n }));
    else setText(c, '');
  }
}

const tiles = [];
function renderBoard() {
  const box = $('#board');
  const key = `${I.lang}|${mode}`;
  if (keysR.board !== key) {
    keysR.board = key;
    box.replaceChildren();
    tiles.length = 0;
    for (let k = 0; k < 6; k++) {
      const t = el('button', 'tile');
      t.type = 'button';
      t.innerHTML = symSvg(k, 'sym');
      const x = el('div', 'x');
      const my = el('div', 'my');
      const nm = el('div', 'nm', tr(`sym.${k}`));
      const pot = el('div', 'pot');
      const chips = el('div', 'chips');
      t.append(x, my, nm, pot, chips);
      t.onpointerdown = e => {
        e.preventDefault();
        tapTile(k);
      };
      t.onkeydown = e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          tapTile(k);
        }
      };
      tiles.push({ t, x, my, pot, chips, ck: '' });
      box.append(t);
    }
  }
  const me = ss.me.id;
  const shown = (S.phase === 'SHOW' || S.phase === 'END') && S.dice.length === 3;
  const can = S.phase === 'BET' && playing(me);
  const ids = S.order.filter(id => S.bets[id]);
  tiles.forEach((o, k) => {
    const c = shown ? countOf(k) : 0;
    o.t.classList.toggle('win', shown && c > 0);
    o.t.classList.toggle('lose', shown && !c);
    o.t.classList.toggle('can', can);
    o.x.hidden = !(shown && c);
    setText(o.x, `×${c}`);
    const mine = betOf(me)[k];
    o.my.hidden = !mine;
    setText(o.my, String(mine));
    o.t.classList.toggle('mine', !!mine);
    const pot = ids.reduce((x, id) => x + (S.bets[id][k] || 0), 0);
    setText(o.pot, pot ? tr('pot.n', { n: pot }) : tr('pot.none'));
    // chips: one per player who bet here, in their colour
    const list = ids.filter(id => S.bets[id][k]);
    const ck = list.map(id => `${id}:${S.bets[id][k]}:${S.col[id]}`).join(',');
    if (o.ck !== ck) {
      o.ck = ck;
      o.chips.replaceChildren();
      const cap2 = mode === 'port' ? 4 : 6;
      list.slice(0, cap2).forEach(id => {
        const ch = el('span', `chip${id === me ? ' me' : ''}`, String(S.bets[id][k]));
        ch.style.background = colOf(id);
        o.chips.append(ch);
      });
      if (list.length > cap2) o.chips.append(el('span', 'more', `+${list.length - cap2}`));
    }
  });
}

function renderBar() {
  const me = ss.me.id;
  const cbox = $('#chips');
  if (!cbox.firstChild)
    CHIPS.forEach((v, i) => {
      const b = el('button', 'coin', String(v));
      b.type = 'button';
      b.style.background = CHIP_COL[i];
      b.onclick = () => {
        chip = v;
        SFX.click();
        render();
      };
      cbox.append(b);
    });
  const mine = playing(me);
  const coins = S.coins[me] || 0;
  [...cbox.children].forEach((b, i) => {
    b.classList.toggle('sel', CHIPS[i] === chip);
    b.disabled = !mine || S.phase !== 'BET' || coins < CHIPS[i];
  });
  const clr = $('#clear');
  setText(clr, tr('bar.clear'));
  clr.disabled = S.phase !== 'BET' || !sum(S.bets[me]);
  const bal = $('#bal');
  const on = onTable(me);
  if (mine) {
    setText(bal.firstChild, tr('bar.bal', { n: coins }));
    setText(bal.lastChild, on ? tr('bar.bet', { n: on }) : S.phase === 'BET' ? tr('bar.nobet') : '');
  } else {
    setText(bal.firstChild, '');
    setText(bal.lastChild, S.phase === 'LOBBY' ? '' : S.watch[me] ? tr('st.watch') : tr('st.later'));
  }
}

function renderPlayers() {
  const box = $('#plist');
  const pl = players();
  setText($('#pl-t'), tr('pl.title', { n: pl.length }));
  const ids = S.order.slice();
  // richest first, then the ones waiting, watchers last
  const list = ids
    .slice()
    .sort(
      (a, b) =>
        (S.watch[a] ? 1 : 0) - (S.watch[b] ? 1 : 0) ||
        (S.in[b] ? 1 : 0) - (S.in[a] ? 1 : 0) ||
        (S.coins[b] || 0) + onTable(b) - ((S.coins[a] || 0) + onTable(a)) ||
        ids.indexOf(a) - ids.indexOf(b)
    );
  const top = Math.max(0, ...ids.filter(playing).map(id => (S.coins[id] || 0) + onTable(id)));
  if (keysR.plLang !== `${I.lang}|${mode}`) {
    keysR.plLang = `${I.lang}|${mode}`;
    box.replaceChildren();
    box.__keyed = null;
  }
  const px = mode === 'port' ? 24 : 30;
  K.keyed(
    box,
    list,
    id => {
      const row = el('div', `pl${id === ss.me.id ? ' me' : ''}`);
      row.append(hatted(id, px));
      const nm = el('div', 'nm');
      const nw = el('div', 'nmw');
      nw.append(nameNode(id, mode === 'port' ? 13 : 15));
      nm.append(nw, el('small'));
      const c = el('div', 'pc');
      c.append(el('b'), el('i'));
      row.append(nm, c);
      return row;
    },
    (row, id) => {
      setHat(row.firstChild, id);
      row.firstChild.style.borderColor = colOf(id);
      const w = S.watch[id];
      const on = onTable(id);
      const sub = w ? tr('pl.watch') : S.phase !== 'LOBBY' && !S.in[id] ? tr('pl.next') : on ? tr('pl.bet', { n: on }) : id === hostId ? tr('pl.host') : '';
      setText(row.querySelector('small'), sub);
      row.classList.toggle('watching', !!w);
      const inG = S.phase !== 'LOBBY' && S.in[id];
      const total = (S.coins[id] || 0) + on;
      setText(row.querySelector('.pc b'), inG ? `${total === top && playing(id) && total > 0 ? '👑' : ''}${total}` : '');
      const dl = S.phase === 'SHOW' ? S.delta[id] : null;
      const di = row.querySelector('.pc i');
      setText(di, dl ? `${dl > 0 ? '+' : ''}${dl}` : '');
      di.className = dl > 0 ? 'up' : dl < 0 ? 'dn' : '';
    }
  );
}

// ---------------------------------------------------------------- settings panel (⚙)
function renderOpts() {
  const box = $('#opts');
  const show = optsOpen && !mini();
  box.hidden = !show;
  if (!show) return;
  const host = amHost();
  const watching = !!S.watch[ss.me.id];
  const key = `${I.lang}|${host}|${S.phase}|${watching}`;
  if (keysR.opts === key) return;
  keysR.opts = key;
  box.replaceChildren(el('div', 'ptitle', tr('opt.title')));
  const btns = el('div', 'obtn');
  const mk = (cls, text, fn) => {
    const b = el('button', cls, text);
    b.type = 'button';
    b.onclick = () => {
      SFX.click();
      fn();
    };
    btns.append(b);
  };
  mk('', watching ? tr('opt.play') : tr('opt.watch'), () => {
    setPref('bc-watch', watching ? 0 : 1);
    toOwner({ t: 'WATCH', on: !watching });
  });
  if (host && S.phase !== 'LOBBY') mk('', tr('opt.lobby'), () => toOwner({ t: 'LOBBY' }));
  box.append(btns);
}

// ---------------------------------------------------------------- end of the game
function renderWin() {
  const box = $('#win');
  const show = S.phase === 'END';
  box.hidden = !show;
  $('#dim').hidden = !show;
  if (!show) return;
  const key = `${S.gid}|${S.win.join(',')}|${I.lang}|${amHost()}|${mode}`;
  if (keysR.win === key) return;
  keysR.win = key;
  box.replaceChildren(el('h1', null, tr('end.title')), el('div', 'sub', tr('end.sub')));
  const w = S.win[0];
  if (w) {
    const who = el('div', 'who');
    const hat = hatted(w, 58);
    who.append(hat);
    const nm = el('div', 'nmw big');
    nm.append(nameNode(w, 28, 'left'));
    who.append(nm, el('em', null, `${S.coins[w] || 0} xu`));
    setHat(hat, w);
    box.append(who);
    if (S.win.length > 1) box.append(el('div', 'also', `${tr('end.tie')} +${S.win.length - 1}`));
  }
  const ranked = Object.keys(S.in)
    .filter(playing)
    .sort((a, b) => (S.coins[b] || 0) - (S.coins[a] || 0))
    .slice(0, 5);
  if (ranked.length) {
    const rank = el('div', 'rank');
    ranked.forEach((id, i) => {
      const r = el('div', `r${S.win.includes(id) ? ' up' : ''}`);
      const n3 = el('div', 'nmw');
      n3.append(nameNode(id, 15, 'left'));
      r.append(el('i', null, String(i + 1)), n3, el('b', null, `${S.coins[id] || 0} xu`));
      rank.append(r);
    });
    box.append(rank);
  }
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) box.append(rate);
  if (amHost()) {
    const btns = el('div', 'panel-btns');
    btns.append(sbtn('', tr('end.lobby'), () => toOwner({ t: 'LOBBY' })), sbtn('go', tr('end.again'), () => toOwner({ t: 'START' })));
    box.append(btns);
  } else box.append(el('div', 'next', tr('end.wait')));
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
    h.append(el('span', 'lant', '🧧'), document.createTextNode(` ${tr('lobby.title')} `), el('span', 'lant', '🧧'));
    lob.ph = el('h3');
    lob.list = el('div', 'lseats');
    lob.watch = el('p', 'note');
    lob.opts = el('div', 'opts');
    lob.btns = el('div', 'panel-btns');
    lob.note = el('p', 'note center');
    lob.prog = el('div', 'progbox');
    // the lobby covers the ? button, where the author card has its own feedback button
    lob.fb = el('div', 'fbrow');
    const fb = window.F4TFeedback && window.F4TFeedback.button({ game: GAME_NAME, lang: I.lang });
    if (fb) lob.fb.append(fb);
    panel.append(h, el('p', 'lead', tr('lobby.sub')), lob.ph, lob.list, lob.watch, lob.opts, lob.btns, lob.note, lob.fb, lob.prog);
    keysR.lobbyLive = '';
    keysR.lobbyProg = '';
  }
  const pl = players();
  const watchers = S.order.filter(id => S.watch[id]);
  setText(lob.ph, tr('lobby.players', { n: pl.length }));
  K.keyed(
    lob.list,
    pl,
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
      row.firstChild.style.borderColor = colOf(id);
      setText(row.lastChild, id === hostId ? '👑' : '');
    }
  );
  setText(lob.watch, watchers.length ? `👁 ${tr('lobby.watch')}: ${watchers.length}` : '');
  lob.watch.hidden = !watchers.length;
  const watching = !!S.watch[ss.me.id];
  const live = `${S.settings.rounds}|${S.settings.secs}|${pl.length}|${watching}`;
  if (keysR.lobbyLive !== live) {
    keysR.lobbyLive = live;
    const row = (label, ctl) => {
      const r = el('div', 'optrow');
      r.append(el('span', 'ol', label), ctl);
      return r;
    };
    lob.opts.replaceChildren(
      row(tr('lobby.rounds'), seg(OPTS.rounds, v => String(v), v => v === S.settings.rounds, v => toOwner({ t: 'SET', rounds: v }), !host)),
      row(tr('lobby.secs'), seg(OPTS.secs, v => `${v}s`, v => v === S.settings.secs, v => toOwner({ t: 'SET', secs: v }), !host))
    );
    lob.btns.replaceChildren(
      sbtn('', watching ? tr('lobby.play') : tr('lobby.justWatch'), () => {
        setPref('bc-watch', watching ? 0 : 1);
        toOwner({ t: 'WATCH', on: !watching });
      })
    );
    if (host) lob.btns.append(sbtn('go', tr('lobby.start'), () => toOwner({ t: 'START' }), pl.length < 1));
    const notes = [tr('lobby.note')];
    if (!host) notes.push(tr('lobby.waitHost'));
    setText(lob.note, notes.join(' '));
  }
  if (keysR.lobbyProg !== PROG.key()) {
    keysR.lobbyProg = PROG.key();
    lob.prog.replaceChildren(PROG.panel());
  }
}

// ---------------------------------------------------------------- help
function setHelp(on) {
  helpOpen = on;
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const btns = el('div', 'panel-btns');
  btns.append(sbtn('go', tr('help.ok'), () => setHelp(false)));
  panel.append(el('h2', null, tr('help.title')), el('div', 'body', tr('help.body')), K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
}
function setLang(l) {
  I.set(l);
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (helpOpen) setHelp(true);
  render();
}

// ---------------------------------------------------------------- Tết decorations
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
  $('#logo').innerHTML = `${symSvg(4)}<span>BẦU CUA</span><span class="tet">TẾT</span>`;
  $('#lan1').innerHTML = lantern(26);
  $('#lan2').innerHTML = lantern(32);
  $('#lan3').innerHTML = lantern(24);
  const rnd = K.rng(7);
  let p = '';
  for (let i = 0; i < 24; i++) {
    p += `<i style="left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 100).toFixed(1)}%;background:${i % 2 ? '#ffcd75' : '#f77bb5'};transform:rotate(${Math.round(rnd() * 90)}deg);border-radius:${i % 3 ? '0 50% 0 50%' : '50%'}"></i>`;
  }
  $('#petals').innerHTML = p;
  $('#blossom').innerHTML = branch('br1', '#ffcd75', '#fff09a', false) + branch('br2', '#f77bb5', '#ffd0e6', true);
}
// the richest player's screen rains lucky red envelopes (lì xì) and gold coins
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
$('#opts-btn').addEventListener('click', () => {
  SFX.click();
  optsOpen = !optsOpen;
  render();
});
$('#clear').addEventListener('click', clearBets);
$('#help').addEventListener('click', e => e.target === e.currentTarget && setHelp(false));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    setHelp(false);
    optsOpen = false;
    render();
  }
  if (e.target.closest && e.target.closest('input, textarea')) return;
  // 1-4 pick a chip
  const n = '1234'.indexOf(e.key);
  if (n >= 0 && !e.repeat) {
    chip = CHIPS[n];
    render();
  }
});

function tick() {
  ownerTick();
  updateClocks();
}
setInterval(tick, 150);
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
    optsOpen = false;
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
  window.__bc = {
    get S() {
      return S;
    },
    get O() {
      return O;
    },
    get host() {
      return hostId;
    },
    ss,
    D,
    toOwner,
    render,
    payout,
    keysR,
    PROG,
  };

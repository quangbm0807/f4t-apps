// Pixel Lô Tô — a Free4Talk External App: Vietnamese fair-style bingo (lô tô) for any number of players.
// The host's browser (the room OWNER at first) keeps the bag of 90 numbers, calls them one by one
// and checks every KINH. Tickets are built from a seed (game, round, player, ticket), so nobody
// sends tickets around: the host rebuilds the player's ticket to check the row. If the host
// leaves, the next player takes over with the numbers that were not called yet.

const f4t = window.Free4Talk();
const K = window.F4TKit;
const L = window.LOTO;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.LT_I18N, 'lt-lang');
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;

const GAME_ID = 'pixel-loto';
const GAME_NAME = 'Pixel Lô Tô';
const MAX_T = 3; // tickets per player
const OPTS = { spd: [3, 5, 8, 0] }; // seconds between calls, 0 = the host calls by hand
const FIRST = 2500; // the first number after a round starts
const GRACE = 1500; // after the first KINH, others still count (same moment)
const NEXT_ROUND = 9000;
const RAO = 8; // caller phrases
const TCOL = ['#d23c4b', '#ffcd75', '#f77bb5']; // Tết: red, gold, peach blossom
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
  phase: 'LOBBY', // LOBBY | PLAY | WIN
  host: '',
  gid: 0,
  rd: 0, // round
  order: [],
  watch: {},
  look: {},
  nt: {}, // id -> tickets this round
  nn: {}, // id -> tickets from next round
  settings: { spd: 8 },
  pause: false,
  called: [],
  rq: 0, // caller phrase for the last number
  rv: 0, // Vietnamese line for the last number: 0 just the number, 1 rao line, 2 luc bat (assets/rao.js)
  wait: {}, // id -> rows waiting
  score: {}, // id -> stars this game
  win: [], // [{ id, k, r, row }]
};
// host only: the bag and the clocks
const O = { bag: [], nextAt: 0, roundAt: 0, winAt: 0 };
// this machine's clocks
const D = { next: 0, round: 0, grace: 0 };

const mini = () => document.body.classList.contains('mini');
const players = () => S.order.filter(id => !S.watch[id]);
const ntOf = id => S.nt[id] || 1;

// ---------------------------------------------------------------- who runs the game
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set();
const nextHost = (skip = '') => ss.allIds().filter(id => id !== skip).sort()[0] || '';

function rem() {
  const now = Date.now();
  const r = t => (t ? Math.max(1, t - now) : 0);
  return { n: r(O.nextAt), r: r(O.roundAt), g: r(O.winAt) };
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
function freshBag() {
  const left = [];
  for (let n = 1; n <= 90; n++) if (!S.called.includes(n)) left.push(n);
  return K.shuffle(left, rand);
}

function becomeHost() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  loadOwner();
  ownerSyncOrder();
  if (S.phase === 'LOBBY') {
    if (myWatchPref()) S.watch[ss.me.id] = 1;
    S.look[ss.me.id] = PROG.look;
    S.nt[ss.me.id] = myTicketsPref();
  }
  push();
}
function takeover() {
  const now = Date.now();
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  O.bag = freshBag();
  O.winAt = 0;
  O.nextAt = S.phase === 'PLAY' && S.settings.spd && !S.pause ? now + S.settings.spd * 1000 : 0;
  O.roundAt = S.phase === 'WIN' && !S.pause ? now + 5000 : 0;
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
    const s = JSON.parse(localStorage.getItem('lt-settings') || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem('lt-settings', JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
function ownerSyncOrder() {
  const ids = [ss.me.id, ...ss.allIds().filter(id => id !== ss.me.id)].filter(Boolean);
  ids.forEach(id => !S.order.includes(id) && S.order.push(id));
  S.order = S.order.filter(id => ids.includes(id));
  ['watch', 'nt', 'nn', 'wait'].forEach(k => Object.keys(S[k]).forEach(id => !ids.includes(id) && delete S[k][id]));
  if (S.phase === 'LOBBY') Object.keys(S.look).forEach(id => !ids.includes(id) && delete S.look[id]);
}
const validLook = l => l === '' || (window.F4TProgress && F4TProgress.valid(l) && !!F4TProgress.HATS[l]);
const validNt = n => Number.isInteger(n) && n >= 1 && n <= MAX_T;

function startGame() {
  ownerSyncOrder();
  S.gid = 1 + Math.floor(rand() * 1e9);
  S.rd = 0;
  S.score = {};
  startRound();
}
function startRound() {
  const now = Date.now();
  Object.assign(S.nt, S.nn);
  S.nn = {};
  S.rd++;
  S.phase = 'PLAY';
  S.called = [];
  S.rq = 0;
  S.rv = 0;
  S.wait = {};
  S.win = [];
  O.bag = freshBag();
  O.nextAt = S.settings.spd && !S.pause ? now + FIRST : 0;
  O.roundAt = 0;
  O.winAt = 0;
  push();
}
// the funny lines last 4-6 s: at 3 s and 5 s just the number, at 8 s or by hand a rao line or a luc bat
function pickLine(spd) {
  if (spd && spd < 8) return 0;
  return 1 + Math.floor(rand() * 2);
}
function callNext() {
  if (S.phase !== 'PLAY' || !O.bag.length) {
    O.nextAt = 0;
    return;
  }
  S.called.push(O.bag.pop());
  S.rq = Math.floor(rand() * RAO);
  S.rv = pickLine(S.settings.spd);
  O.nextAt = S.settings.spd && !S.pause && O.bag.length ? Date.now() + S.settings.spd * 1000 : 0;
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
  if (S.phase === 'PLAY' && O.nextAt && now >= O.nextAt) return callNext();
  if (S.phase === 'WIN' && O.winAt && now >= O.winAt) O.winAt = 0;
  if (S.phase === 'WIN' && O.roundAt && now >= O.roundAt && !S.pause) startRound();
}
function onLeave() {
  ownerSyncOrder();
  push();
}

function onOwner(from, d) {
  const host = from === ss.me.id;
  const now = Date.now();
  switch (d.t) {
    case 'HELLO':
      ownerSyncOrder();
      if (!S.order.includes(from)) S.order.push(from);
      if (d.watch) S.watch[from] = 1;
      else delete S.watch[from];
      if (validLook(d.l)) S.look[from] = d.l;
      if (validNt(d.nt)) {
        if (S.phase === 'LOBBY' || !S.nt[from]) S.nt[from] = d.nt;
        else if (d.nt !== S.nt[from]) S.nn[from] = d.nt;
      }
      return push();
    case 'LOOK':
      if (!validLook(d.l) || S.look[from] === d.l) return;
      S.look[from] = d.l;
      return push();
    case 'WATCH':
      if (d.on) S.watch[from] = 1;
      else delete S.watch[from];
      delete S.wait[from];
      return push();
    case 'NT':
      if (!validNt(d.n)) return;
      if (S.phase === 'LOBBY') S.nt[from] = d.n;
      else if (d.n === ntOf(from)) delete S.nn[from];
      else S.nn[from] = d.n;
      return push();
    case 'SET':
      if (!host || !OPTS.spd.includes(d.spd)) return;
      S.settings.spd = d.spd;
      saveOwner();
      if (S.phase === 'PLAY' && !S.pause) O.nextAt = d.spd && O.bag.length ? now + d.spd * 1000 : 0;
      return push();
    case 'PAUSE':
      if (!host || S.phase === 'LOBBY') return;
      S.pause = !!d.on;
      if (S.phase === 'PLAY') O.nextAt = !S.pause && S.settings.spd && O.bag.length ? now + S.settings.spd * 1000 : 0;
      if (S.phase === 'WIN' && !S.pause && (!O.roundAt || O.roundAt < now + 3000)) O.roundAt = now + 3000;
      return push();
    case 'CALL':
      if (!host || S.phase !== 'PLAY' || S.pause || S.settings.spd) return;
      return callNext();
    case 'START':
      if (!host || S.phase !== 'LOBBY' || !players().length) return;
      S.pause = false;
      return startGame();
    case 'NEXT':
      if (!host || S.phase !== 'WIN') return;
      return startRound();
    case 'LOBBY':
      if (!host || S.phase === 'LOBBY') return;
      Object.assign(S.nt, S.nn);
      Object.assign(S, { phase: 'LOBBY', nn: {}, called: [], wait: {}, win: [], pause: false });
      Object.assign(O, { bag: [], nextAt: 0, roundAt: 0, winAt: 0 });
      ownerSyncOrder();
      return push();
    case 'CHO': {
      if (S.phase !== 'PLAY' || d.rd !== S.rd || S.watch[from]) return;
      const n = Math.max(0, Math.min(27, Math.floor(Number(d.n) || 0)));
      if ((S.wait[from] || 0) === n) return;
      if (n) S.wait[from] = n;
      else delete S.wait[from];
      return push();
    }
    case 'KINH':
      return onKinh(from, d);
    default:
  }
}
function onKinh(from, d) {
  const now = Date.now();
  const late = S.phase === 'WIN' && O.winAt && now < O.winAt;
  if (d.rd !== S.rd || !(S.phase === 'PLAY' || late)) return;
  if (S.watch[from] || !S.order.includes(from) || S.win.some(w => w.id === from)) return;
  const set = new Set(S.called);
  const has = n => set.has(n);
  let hit = null;
  for (let k = 0; k < ntOf(from) && !hit; k++) {
    const t = L.ticket(L.seedOf(S.gid, S.rd, from, k));
    const rows = L.fullRows(t, has);
    if (!rows.length) continue;
    const r = k === d.k && rows.includes(d.r) ? d.r : rows[0];
    hit = { id: from, k, r, row: t[r].slice() };
  }
  if (!hit) {
    if (from === ss.me.id) K.toast(tr('toast.nope'));
    else ss.send(from, { t: 'NOPE', rd: S.rd });
    return;
  }
  S.win.push(hit);
  S.score[from] = (S.score[from] || 0) + 1;
  if (S.phase === 'PLAY') {
    S.phase = 'WIN';
    O.nextAt = 0;
    O.winAt = now + GRACE;
    O.roundAt = now + NEXT_ROUND;
  }
  push();
}

// ---------------------------------------------------------------- client
function onClient(from, d) {
  if (d.t === 'STATE') {
    if (!d.s || typeof d.s !== 'object' || from === ss.me.id) return;
    if (from !== hostId && from !== d.s.host) return;
    const was = hostId;
    hostId = d.s.host || from;
    applyState(d.s, d.tm || {});
    if (was !== hostId && !amHost()) toOwner({ t: 'HELLO', watch: myWatchPref(), l: PROG.look, nt: myTicketsPref() });
    return;
  }
  if (from !== hostId) return;
  if (d.t === 'NOPE' && d.rd === S.rd) {
    kinhSent = 0;
    K.toast(tr('toast.nope'));
    render();
  }
}

let prev = null;
function applyState(s, tm) {
  const old = prev;
  S = s;
  const now = Date.now();
  D.next = tm.n ? now + tm.n : 0;
  D.round = tm.r ? now + tm.r : 0;
  D.grace = tm.g ? now + tm.g : 0;
  effects(old, S);
  countProgress();
  prev = clone(S);
  render();
}

// ---------------------------------------------------------------- my tickets and marks
const inRound = () => (S.phase === 'PLAY' || S.phase === 'WIN') && !!ss.me.id && S.order.includes(ss.me.id) && !S.watch[ss.me.id];
const tCache = new Map();
function myTicket(k) {
  const key = L.seedOf(S.gid, S.rd, ss.me.id, k);
  if (!tCache.has(key)) {
    if (tCache.size > 12) tCache.clear();
    tCache.set(key, L.ticket(key));
  }
  return tCache.get(key);
}
const myTickets = () => (inRound() ? [...Array(ntOf(ss.me.id))].map((_, k) => myTicket(k)) : []);
let marks = { key: '', set: new Set() };
function markSet() {
  const key = `${S.gid}|${S.rd}`;
  if (marks.key !== key) {
    marks = { key, set: new Set() };
    try {
      const s = JSON.parse(sessionStorage.getItem('lt-marks') || 'null');
      if (s && s.key === key && Array.isArray(s.m)) marks.set = new Set(s.m);
    } catch (err) {
      /* storage blocked */
    }
  }
  return marks.set;
}
function saveMarks() {
  try {
    sessionStorage.setItem('lt-marks', JSON.stringify({ key: marks.key, m: [...marks.set] }));
  } catch (err) {
    /* storage blocked */
  }
}
let calledSet = new Set();
const isMarked = (k, n) => calledSet.has(n) && (autoOn() || markSet().has(k * 100 + n));
const markFn = k => n => isMarked(k, n);
function myStatus() {
  const ts = myTickets();
  const out = { waits: [], full: null, total: 0 };
  ts.forEach((t, k) => {
    const w = L.waitRows(t, markFn(k));
    out.waits.push(w);
    out.total += w.length;
    if (!out.full) {
      const f = L.fullRows(t, markFn(k));
      if (f.length) out.full = { k, r: f[0] };
    }
  });
  return out;
}
let sentCho = '';
function syncCho(st) {
  if (S.phase !== 'PLAY' || !inRound()) return;
  const key = `${S.gid}|${S.rd}|${st.total}`;
  if (sentCho === key) return;
  const before = sentCho.startsWith(`${S.gid}|${S.rd}|`) ? Number(sentCho.split('|')[2]) : 0;
  sentCho = key;
  toOwner({ t: 'CHO', rd: S.rd, n: st.total });
  if (st.total > before && !mini()) SFX.wait();
  if (st.total) PROG.max({ mw: st.total });
}
function tap(k, n, cell) {
  if (S.phase !== 'PLAY' && !(S.phase === 'WIN' && D.grace > Date.now())) return;
  if (autoOn()) return K.toast(tr('tap.auto'), 'info');
  if (!calledSet.has(n)) {
    SFX.no();
    cell.classList.remove('shake');
    void cell.offsetWidth;
    cell.classList.add('shake');
    return K.toast(tr('tap.notyet', { n }), 'info');
  }
  const m = markSet();
  const key = k * 100 + n;
  if (m.has(key)) m.delete(key);
  else {
    m.add(key);
    SFX.mark();
  }
  saveMarks();
  render();
}
let kinhSent = 0;
function shoutKinh() {
  const st = myStatus();
  if (!st.full || kinhSent) return;
  kinhSent = Date.now();
  SFX.kinh();
  toOwner({ t: 'KINH', rd: S.rd, k: st.full.k, r: st.full.r });
  render();
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'lt-me',
  lookKey: 'lt-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { r: 0, k: 0, ek: 0, mw: 0, lastR: '' },
  badges: [
    { id: 'r1', icon: '🎟', need: ['r', 1], name: ['First round', 'Ván đầu tiên'], how: ['Play a round', 'Chơi 1 ván'] },
    { id: 'k1', icon: '🎉', need: ['k', 1], name: ['Kinh!', 'Kinh!'], how: ['Win a round', 'Thắng 1 ván'] },
    { id: 'mw3', icon: '🔔', need: ['mw', 3], name: ['On the edge', 'Hồi hộp'], how: ['Wait on 3 rows at once', 'Chờ 3 hàng cùng lúc'] },
    { id: 'ek', icon: '🚀', need: ['ek', 1], name: ['Quick hands', 'Nhanh tay'], how: ['Win within the first 25 numbers', 'Kinh khi chưa hô quá 25 số'] },
    { id: 'r20', icon: '🎪', need: ['r', 20], name: ['Regular', 'Khách quen'], how: ['Play 20 rounds', 'Chơi 20 ván'] },
    { id: 'k10', icon: '👑', need: ['k', 10], name: ['Lucky star', 'Sao may mắn'], how: ['Win 10 rounds', 'Thắng 10 ván'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'r1' },
    { id: 'party', badge: 'k1' },
    { id: 'propeller', badge: 'mw3' },
    { id: 'cowboy', badge: 'ek' },
    { id: 'top', badge: 'r20' },
    { id: 'crown', badge: 'k10' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    render();
  },
  line: (r, l) => (r.r ? (l === 'vi' ? `${r.r} ván · ${r.k} lần kinh` : `${r.r} rounds · ${r.k} wins`) : ''),
});
function countProgress() {
  if (S.phase !== 'WIN' || !inRound() || !S.called.length) return;
  const tag = `${S.gid}:${S.rd}`;
  if (PROG.rec.lastR === tag) return;
  const won = S.win.some(w => w.id === ss.me.id);
  // wait for the grace window: a late KINH of mine may still land
  if (!won && D.grace > Date.now()) return;
  PROG.set({ lastR: tag, r: PROG.rec.r + 1, k: PROG.rec.k + (won ? 1 : 0), ek: PROG.rec.ek + (won && S.called.length <= 25 ? 1 : 0) });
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
const myWatchPref = () => pref('lt-watch', '0') === '1';
const autoOn = () => pref('lt-auto', '0') === '1';
const voiceOn = () => pref('lt-voice', '1') === '1';
const myTicketsPref = () => {
  const n = Number(pref('lt-nt', '1'));
  return validNt(n) ? n : 1;
};

// ---------------------------------------------------------------- sound
const SFX = {
  ball: () => sound.tone([880, 1320], 0.07, 'triangle', 0.045),
  mark: () => sound.tone([300, 420], 0.04, 'square', 0.03),
  no: () => sound.tone([180, 140], 0.07, 'square', 0.025),
  wait: () => sound.tone([988, 1319, 988, 1319], 0.06, 'triangle', 0.04),
  kinh: () => sound.tone([523, 784, 1046], 0.08, 'square', 0.04),
  win: () => sound.win(),
  other: () => sound.tone([392, 523, 659, 523], 0.1, 'triangle', 0.045),
  start: () => sound.start(),
  click: () => sound.click(),
  spin: () => sound.tone([196, 247, 208, 262, 220, 277, 233, 294, 247, 311, 262, 330], 0.065, 'square', 0.014),
};
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.1 } }) : null;
// One reused <audio> for the caller: a new element per number is often refused (iOS) or runs out of players
// (Android). The first tap or key press unlocks it with a muted play.
const voiceEl = new Audio();
voiceEl.preload = 'auto';
let voiceTok = 0;
let voiceHint = false;
function unlockVoice() {
  window.removeEventListener('pointerdown', unlockVoice, true);
  window.removeEventListener('keydown', unlockVoice, true);
  if (voiceTok) return;
  const t = voiceTok;
  voiceEl.muted = true;
  voiceEl.src = './assets/voice/vi/1.mp3';
  const done = () => {
    if (voiceTok === t) voiceEl.pause();
    voiceEl.muted = false;
  };
  const p = voiceEl.play();
  if (p && p.then) p.then(done, done);
  else done();
}
window.addEventListener('pointerdown', unlockVoice, true);
window.addEventListener('keydown', unlockVoice, true);
function playVoice(file, fail) {
  const tok = ++voiceTok;
  let failed = false;
  const bad = () => {
    if (failed || tok !== voiceTok) return;
    failed = true;
    fail();
  };
  voiceEl.onerror = bad;
  voiceEl.muted = false;
  voiceEl.src = `./assets/voice/${file}.mp3`;
  voiceEl.volume = window.F4TAudio.voice;
  const p = voiceEl.play();
  if (p && p.catch)
    p.catch(err => {
      if (tok !== voiceTok || !err) return;
      // the browser blocks sound until the player taps the game once
      if (err.name === 'NotAllowedError') {
        failed = true;
        if (!voiceHint && !mini()) K.toast(tr('toast.voice'), 'info');
        voiceHint = true;
      } else if (err.name !== 'AbortError') bad();
    });
}
// rv > 0 plays the funny line (Vietnamese only); a missing clip falls back to the plain number, then a beep.
// Also in minimized mode: the voice is what a player needs most there.
function sayNumber(n, rv) {
  if (!voiceOn() || !window.F4TAudio || window.F4TAudio.voice <= 0) return SFX.ball();
  const plain = () => playVoice(`${I.lang}/${n}`, () => SFX.ball());
  try {
    if (I.lang === 'vi' && rv && lineOf(n)) playVoice(`vi/${rv === 2 ? 'l' : 'r'}${n}`, plain);
    else plain();
  } catch (err) {
    SFX.ball();
  }
}
function lineOf(n) {
  return window.LT_RAO && window.LT_RAO[n];
}

// ---------------------------------------------------------------- ball cage: spins, then the ball drops out
const SPIN_MS = 900;
const CAGE_BALLS = Array.from({ length: 12 }, (_, i) => ({ r: 5 + ((i * 7) % 12), a: i * 2.4, c: L.ballColor(i * 8 + 3) }));
let spinRaf = 0;
let spinEnd = 0;
const reducedMotion = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
function spinCage(n, rv) {
  const caller = $('#caller');
  clearTimeout(spinEnd);
  cancelAnimationFrame(spinRaf);
  if (mini() || reducedMotion() || document.hidden) {
    caller.classList.remove('spin');
    return dropBall(n, rv);
  }
  caller.classList.add('spin');
  SFX.spin();
  const t0 = performance.now();
  const frame = now => {
    drawCage(Math.min(1, (now - t0) / SPIN_MS), L.ballColor(n));
    if (now - t0 < SPIN_MS) spinRaf = requestAnimationFrame(frame);
  };
  frame(t0);
  // a timer, not the last frame, ends the spin: rAF stops in a hidden tab
  spinEnd = setTimeout(() => {
    cancelAnimationFrame(spinRaf);
    caller.classList.remove('spin');
    dropBall(n, rv);
  }, SPIN_MS);
}
function dropBall(n, rv) {
  sayNumber(n, rv);
  const ball = $('#ball');
  ball.classList.remove('pop');
  void ball.offsetWidth;
  ball.classList.add('pop');
}
// 64x64 pixel cage, stretched by CSS: a gold wire drum turning on its stand, the balls tumbling inside
function drawCage(p, col) {
  const g = $('#cage').getContext('2d');
  const cx = 32;
  const cy = 28;
  const R = 20;
  const ink = '#1a1c2c';
  g.clearRect(0, 0, 64, 64);
  g.fillStyle = '#2b0c16';
  g.beginPath();
  g.arc(32, 32, 32, 0, Math.PI * 2);
  g.fill();
  const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(2 - 2 * p, 2) / 2;
  const a = e * Math.PI * 5;
  g.lineCap = 'round';
  // stand
  g.strokeStyle = '#7a4a12';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(cx, cy);
  g.lineTo(cx - 13, 55);
  g.moveTo(cx, cy);
  g.lineTo(cx + 13, 55);
  g.stroke();
  g.fillStyle = '#7a4a12';
  g.fillRect(cx - 19, 54, 38, 4);
  // balls
  for (let i = 0; i < CAGE_BALLS.length; i++) {
    const b = CAGE_BALLS[i];
    const t = b.a + a * (0.55 + (i % 3) * 0.2) + Math.sin(a * 2 + i) * 0.4;
    const x = Math.round(cx + Math.cos(t) * b.r);
    const y = Math.round(cy + Math.sin(t) * b.r * 0.9);
    g.fillStyle = ink;
    g.fillRect(x - 3, y - 3, 6, 6);
    g.fillStyle = b.c;
    g.fillRect(x - 2, y - 2, 4, 4);
  }
  // drum: hexagon wheel and spokes
  const pts = [];
  for (let k = 0; k < 6; k++) pts.push([cx + Math.cos(a + (k * Math.PI) / 3) * R, cy + Math.sin(a + (k * Math.PI) / 3) * R]);
  const hex = () => {
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    pts.forEach(([x, y]) => {
      g.moveTo(cx, cy);
      g.lineTo(x, y);
    });
  };
  g.strokeStyle = ink;
  g.lineWidth = 4;
  hex();
  g.stroke();
  g.strokeStyle = '#ffcd75';
  g.lineWidth = 2;
  hex();
  g.stroke();
  g.fillStyle = '#ffcd75';
  g.fillRect(cx - 3, cy - 3, 6, 6);
  // the drawn ball drops out at the end
  if (p > 0.72) {
    const y = Math.round(cy + R + ((p - 0.72) / 0.28) * 12);
    g.fillStyle = ink;
    g.fillRect(cx - 5, y - 5, 10, 10);
    g.fillStyle = col;
    g.fillRect(cx - 4, y - 4, 8, 8);
    g.fillStyle = '#fff';
    g.fillRect(cx - 2, y - 2, 4, 4);
  }
}

// ---------------------------------------------------------------- effects from STATE changes
function effects(a, b) {
  if (!a || !b) return;
  if (mini()) {
    if (a.gid === b.gid && a.rd === b.rd && b.called.length > a.called.length) sayNumber(b.called[b.called.length - 1], b.rv);
    return;
  }
  if (b.phase === 'PLAY' && (a.gid !== b.gid || a.rd !== b.rd)) {
    SFX.start();
    if (b.rd > 1 || a.phase !== 'LOBBY') K.toast(tr('toast.round', { n: b.rd }), 'info');
    kinhSent = 0;
    return;
  }
  if (a.gid !== b.gid || a.rd !== b.rd) return;
  if (b.called.length > a.called.length) {
    spinCage(b.called[b.called.length - 1], b.rv);
  }
  if (b.win.length > a.win.length) {
    const fresh = b.win.slice(a.win.length);
    if (fresh.some(w => w.id === ss.me.id)) {
      SFX.win();
      luckRain(46);
    } else SFX.other();
    kinhSent = 0;
  }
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
let tab = 0;

function render() {
  document.documentElement.lang = I.lang;
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  calledSet = new Set(S.called);
  const st = myStatus();
  syncCho(st);
  renderHud();
  renderCaller();
  renderTicket(st);
  renderStatus(st);
  renderKinh(st);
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
  const sp = S.pause ? tr('hud.paused') : S.settings.spd ? tr('hud.every', { s: S.settings.spd }) : tr('hud.manual');
  const key = `${I.lang}|${S.rd}|${sp}`;
  if (keysR.hud === key) return;
  keysR.hud = key;
  box.replaceChildren(K.digits(`${tr('hud.round', { n: S.rd })} · ${sp}`));
}

function renderCaller() {
  const last = S.called.length ? S.called[S.called.length - 1] : 0;
  const ball = $('#ball');
  ball.style.setProperty('--bc', last ? L.ballColor(last) : '#566c86');
  setText(ball.firstChild, last ? String(last) : '?');
  const key = `${I.lang}|${S.phase}|${S.gid}|${S.rd}|${S.called.length}|${S.rq}|${S.rv}|${mode}`;
  if (keysR.caller !== key) {
    keysR.caller = key;
    setText($('#call-t'), tr('call.title'));
    const rao = $('#rao');
    const line = I.lang === 'vi' && S.rv ? lineOf(last) : null;
    rao.classList.toggle('lb', !!line && S.rv === 2);
    if (line && S.rv === 1) rao.replaceChildren(el('small', null, `${line[0]},`), el('div', 'say', `Con số ${L.readVi(last).toLowerCase()}!`));
    else if (line) rao.replaceChildren(el('small', null, line[1]), el('small', null, line[2]), el('div', 'say', `${L.readVi(last)}!`));
    else if (last) rao.replaceChildren(el('small', null, tr(`rao.${S.rq % RAO}`)), el('div', 'say', `${I.lang === 'vi' ? L.readVi(last) : L.readEn(last)}!`));
    else rao.replaceChildren(el('div', 'say dim', S.phase === 'PLAY' ? tr('call.wait') : tr('call.none')));
    // the 6 numbers before the last one
    const hist = $('#hist');
    hist.replaceChildren();
    S.called
      .slice(-7, -1)
      .reverse()
      .forEach((n, i) => {
        const b = el('span', `mb${i > 2 ? ' old' : ''}`, String(n));
        b.style.setProperty('--bc', L.ballColor(n));
        hist.append(b);
      });
    // all 90
    const board = $('#board90');
    if (!board.firstChild) for (let n = 1; n <= 90; n++) board.append(el('span', null, String(n)));
    [...board.children].forEach((c, i) => {
      const n = i + 1;
      c.className = n === last ? 'now' : calledSet.has(n) ? 'on' : '';
    });
    $('#prog').replaceChildren(K.digits(tr('call.done', { n: S.called.length })));
  }
  // under the ball: the countdown, or the host's CALL button
  const bar = $('#callbar');
  const manual = S.phase === 'PLAY' && !S.settings.spd && !S.pause;
  const kind = S.phase !== 'PLAY' ? 'none' : S.pause ? 'paused' : manual ? (amHost() ? 'btn' : 'manual') : 'timer';
  const bk = `${kind}|${I.lang}`;
  if (keysR.callbar !== bk) {
    keysR.callbar = bk;
    bar.replaceChildren();
    bar.className = kind;
    if (kind === 'timer') bar.append(el('i'));
    else if (kind === 'btn') {
      const b = el('button', 'callbtn', tr('call.btn'));
      b.type = 'button';
      b.onclick = () => {
        SFX.click();
        toOwner({ t: 'CALL' });
      };
      bar.append(b);
    } else if (kind === 'paused') bar.append(el('span', null, tr('call.paused')));
    else if (kind === 'manual') bar.append(el('span', null, tr('call.manual')));
  }
  updateClocks();
}
function updateClocks() {
  const now = Date.now();
  const bar = $('#callbar');
  if (bar.className === 'timer' && bar.firstChild) {
    const total = (S.settings.spd || 5) * 1000;
    const left = D.next ? Math.max(0, D.next - now) : 0;
    const pct = `${Math.max(0, Math.min(100, (left / total) * 100)).toFixed(1)}%`;
    if (bar.firstChild.style.width !== pct) bar.firstChild.style.width = pct;
  }
  const nx = $('#win .next');
  if (nx) setText(nx, S.pause ? tr('win.paused') : D.round ? tr('win.next', { n: Math.max(0, Math.ceil((D.round - now) / 1000)) }) : '');
  // the grace window ended: count the round
  if (S.phase === 'WIN' && D.grace && now > D.grace) {
    D.grace = 0;
    countProgress();
    renderKinh(myStatus());
  }
}

function renderTicket(st) {
  const ts = myTickets();
  if (tab >= ts.length) tab = 0;
  const tabs = $('#tabs');
  const box = $('#ticket');
  const tk = ts.length ? `${S.gid}|${S.rd}|${ts.length}|${tab}|${I.lang}|${mode}` : `none|${S.phase}|${I.lang}|${S.watch[ss.me.id] ? 1 : 0}`;
  if (keysR.ticket !== tk) {
    keysR.ticket = tk;
    tabs.replaceChildren();
    box.replaceChildren();
    box.classList.toggle('empty', !ts.length);
    if (!ts.length) {
      const watching = S.phase !== 'LOBBY';
      box.style.removeProperty('--tc');
      box.append(el('div', 'emptymsg', watching ? tr('tick.watch') : tr('tick.lobby')), el('p', 'emptysub', watching ? tr('tick.watchSub') : tr('tick.lobbySub')));
    } else {
      ts.forEach((t, k) => {
        const b = el('button', `tab${k === tab ? ' on' : ''}`);
        b.type = 'button';
        b.style.setProperty('--tc', TCOL[k]);
        b.append(el('span', null, tr('tick.k', { n: k + 1 })), el('i', 'dot'));
        b.onclick = () => {
          tab = k;
          SFX.click();
          render();
        };
        tabs.append(b);
      });
      box.style.setProperty('--tc', TCOL[tab]);
      const inner = el('div', 'inner');
      const t = ts[tab];
      for (let b = 0; b < 3; b++) {
        const blk = el('div', 'block');
        for (let r = b * 3; r < b * 3 + 3; r++) {
          const row = el('div', 'trow');
          row.dataset.r = r;
          t[r].forEach(n => {
            if (!n) return row.append(el('div', 'cell blank'));
            const c = el('button', 'cell');
            c.type = 'button';
            c.dataset.n = n;
            c.append(el('span', null, String(n)));
            c.onpointerdown = e => {
              e.preventDefault();
              tap(tab, n, c);
            };
            row.append(c);
          });
          blk.append(row);
        }
        inner.append(blk);
      }
      box.append(inner);
    }
  }
  if (!ts.length) return;
  // marks, waiting rows, and the dots on the tabs
  const k = tab;
  const waitR = new Set(st.waits[k].map(w => w.r));
  const fullR = new Set(L.fullRows(ts[k], markFn(k)));
  box.querySelectorAll('.trow').forEach(row => {
    const r = Number(row.dataset.r);
    row.classList.toggle('wait', waitR.has(r));
    row.classList.toggle('full', fullR.has(r));
  });
  box.querySelectorAll('.cell[data-n]').forEach(c => c.classList.toggle('mk', isMarked(k, Number(c.dataset.n))));
  [...tabs.children].forEach((b, i) => {
    const full = st.full && st.full.k === i;
    b.lastChild.className = `dot${full ? ' full' : st.waits[i] && st.waits[i].length ? ' wait' : ''}`;
  });
}

function renderStatus(st) {
  const box = $('#status');
  const ts = myTickets();
  let key = 'none';
  let node = null;
  const won = S.win.some(w => w.id === ss.me.id);
  if (ts.length && S.phase === 'WIN') {
    key = `w|${won}|${I.lang}`;
    node = () => el('span', won ? 'good' : '', won ? tr('st.won') : tr('st.over'));
  } else if (ts.length && S.phase === 'PLAY') {
    const w = st.waits[tab] || [];
    const other = st.waits
      .map((x, k) => [k, x.length])
      .filter(([k, n]) => k !== tab && n)
      .map(([k, n]) => tr('st.other', { k: k + 1, n }));
    key = `p|${I.lang}|${tab}|${st.full ? 1 : 0}|${w.map(x => `${x.r}:${x.miss}`).join(',')}|${other.join(',')}|${autoOn()}`;
    node = () => {
      const f = document.createDocumentFragment();
      if (st.full) f.append(el('b', 'good', tr('st.full')));
      else if (w.length === 1) f.append(document.createTextNode(`${tr('st.wait1', { r: w[0].r + 1 })} `), el('i', 'need', String(w[0].miss)));
      else if (w.length > 1) {
        f.append(document.createTextNode(`${tr('st.waitN', { n: w.length })} `));
        w.slice(0, 4).forEach(x => f.append(el('i', 'need', String(x.miss))));
      } else f.append(document.createTextNode(autoOn() ? tr('st.auto') : tr('st.tap')));
      if (other.length) f.append(el('span', 'oth', ` · ${other.join(' · ')}`));
      return f;
    };
  }
  if (keysR.status === key) return;
  keysR.status = key;
  box.replaceChildren();
  if (node) box.append(node());
}

function renderKinh(st) {
  const b = $('#kinh');
  const ts = myTickets();
  const graceOpen = S.phase === 'WIN' && D.grace > Date.now();
  const mine = S.win.some(w => w.id === ss.me.id);
  const show = ts.length > 0;
  b.hidden = !show;
  $('#kinh-sub').hidden = !show;
  if (!show) return;
  if (kinhSent && Date.now() - kinhSent > 3000) kinhSent = 0;
  const ready = !!st.full && !mine && (S.phase === 'PLAY' || graceOpen);
  b.disabled = !ready || !!kinhSent;
  b.classList.toggle('ready', ready && !kinhSent);
  setText(b.firstChild, tr('kinh'));
  setText($('#kinh-sub'), kinhSent ? tr('kinh.sent') : ready ? tr('kinh.ready') : tr('kinh.sub'));
}

function renderPlayers() {
  const box = $('#plist');
  const ids = S.order.slice();
  const pl = players();
  setText($('#pl-t'), tr('pl.title', { n: pl.length }));
  // most stars first, then the order they came
  const list = ids.slice().sort((a, b) => (S.watch[a] ? 1 : 0) - (S.watch[b] ? 1 : 0) || (S.score[b] || 0) - (S.score[a] || 0) || ids.indexOf(a) - ids.indexOf(b));
  const top = Math.max(0, ...pl.map(id => S.score[id] || 0));
  if (keysR.plLang !== `${I.lang}|${mode}`) {
    keysR.plLang = `${I.lang}|${mode}`;
    box.replaceChildren();
    box.__keyed = null;
  }
  K.keyed(
    box,
    list,
    id => {
      const row = el('div', `pl${id === ss.me.id ? ' me' : ''}`);
      row.append(hatted(id, 30));
      const nm = el('div', 'nm');
      const nw = el('div', 'nmw');
      nw.append(nameNode(id, 15));
      nm.append(nw, el('small'));
      row.append(nm, el('span', 'badge'), el('span', 'st'));
      return row;
    },
    (row, id) => {
      setHat(row.firstChild, id);
      const w = S.watch[id];
      const sub = w ? tr('pl.watch') : `${tr('pl.tickets', { n: ntOf(id) })}${id === hostId ? ` · ${tr('pl.host')}` : ''}`;
      setText(row.querySelector('small'), sub);
      row.classList.toggle('watching', !!w);
      const n = S.phase === 'PLAY' ? S.wait[id] || 0 : 0;
      const bd = row.querySelector('.badge');
      bd.hidden = !n;
      setText(bd, n > 1 ? `${tr('pl.wait')}×${n}` : tr('pl.wait'));
      bd.classList.toggle('hot', n > 1);
      const sc = S.score[id] || 0;
      setText(row.querySelector('.st'), sc ? `${sc === top ? '👑' : ''}★${sc}` : '');
      row.classList.toggle('won', S.phase === 'WIN' && S.win.some(x => x.id === id));
    }
  );
}

// ---------------------------------------------------------------- settings panel
const op = {};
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
function tog(on, click) {
  const b = el('button', `tog${on ? ' on' : ''}`);
  b.type = 'button';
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
function setTickets(n) {
  setPref('lt-nt', n);
  toOwner({ t: 'NT', n });
  render();
}
function renderOpts() {
  const box = $('#opts');
  const host = amHost();
  const watching = !!S.watch[ss.me.id];
  const want = S.nn[ss.me.id] || ntOf(ss.me.id);
  const key = `${I.lang}|${host}|${S.phase}|${S.settings.spd}|${S.pause}|${autoOn()}|${voiceOn()}|${want}|${watching}|${mode}`;
  if (keysR.opts === key) return;
  keysR.opts = key;
  box.replaceChildren(el('div', 'ptitle', tr('opt.title')));
  box.append(
    setRow(
      tr('opt.auto'),
      tog(autoOn(), on => {
        setPref('lt-auto', on ? 1 : 0);
        render();
      })
    ),
    setRow(
      tr('opt.voice'),
      tog(voiceOn(), on => {
        setPref('lt-voice', on ? 1 : 0);
        render();
      })
    ),
    setRow(
      tr('opt.speed'),
      seg(OPTS.spd, v => (v ? `${v}s` : tr('opt.hand')), v => v === S.settings.spd, v => toOwner({ t: 'SET', spd: v }), !host)
    )
  );
  const tk = setRow(`${tr('opt.tickets')}${S.phase === 'LOBBY' ? '' : ` ${tr('opt.next')}`}`, seg([1, 2, 3], v => String(v), v => v === want, setTickets, watching));
  tk.classList.add('small');
  box.append(tk);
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
    setPref('lt-watch', watching ? 0 : 1);
    toOwner({ t: 'WATCH', on: !watching });
  });
  if (host && S.phase !== 'LOBBY') {
    mk(S.pause ? 'go' : 'gold', S.pause ? tr('opt.resume') : tr('opt.pause'), () => toOwner({ t: 'PAUSE', on: !S.pause }));
    mk('', tr('opt.lobby'), () => toOwner({ t: 'LOBBY' }));
  }
  box.append(btns);
}

// ---------------------------------------------------------------- KINH!
function renderWin() {
  const box = $('#win');
  const show = S.phase === 'WIN' && S.win.length > 0;
  box.hidden = !show;
  $('#dim').hidden = !show;
  if (!show) return;
  const key = `${S.gid}|${S.rd}|${S.win.map(w => w.id).join(',')}|${I.lang}|${amHost()}|${mode}|${JSON.stringify(S.score)}`;
  if (keysR.win === key) return;
  keysR.win = key;
  box.replaceChildren(el('h1', null, tr('win.title')), el('div', 'sub', tr('win.sub')));
  const w = S.win[0];
  const who = el('div', 'who');
  const hat = hatted(w.id, 58);
  who.append(hat);
  const nm = el('div', 'nmw big');
  nm.append(nameNode(w.id, 28, 'left'));
  who.append(nm, el('em', null, '+1★'));
  setHat(hat, w.id);
  box.append(who);
  const strip = el('div', 'strip');
  const row = el('div', 'trow');
  w.row.forEach(n => {
    const c = el('div', n ? 'cell g' : 'cell blank');
    if (n) c.append(el('span', null, String(n)));
    row.append(c);
  });
  strip.append(row);
  box.append(strip);
  if (S.win.length > 1) {
    const also = el('div', 'also');
    also.append(el('span', null, tr('win.also', { n: S.win.length - 1 })));
    S.win.slice(1, 4).forEach(x => {
      const n2 = el('div', 'nmw');
      n2.append(nameNode(x.id, 15, 'left', '#ffcd75'));
      also.append(n2);
    });
    box.append(also);
  }
  box.append(el('div', 'ok', tr('win.ok')));
  // stars so far
  const ranked = players()
    .filter(id => S.score[id])
    .sort((a, b) => S.score[b] - S.score[a])
    .slice(0, 3);
  if (ranked.length) {
    const rank = el('div', 'rank');
    ranked.forEach((id, i) => {
      const r = el('div', `r${S.win.some(x => x.id === id) ? ' up' : ''}`);
      const n3 = el('div', 'nmw');
      n3.append(nameNode(id, 15, 'left'));
      r.append(el('i', null, String(i + 1)), n3, el('b', null, `★${S.score[id]}`));
      rank.append(r);
    });
    box.append(rank);
  }
  box.append(el('div', 'next'));
  if (S.rd >= 3) {
    const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
    if (rate) box.append(rate);
  }
  if (amHost()) {
    const btns = el('div', 'panel-btns');
    btns.append(sbtn('', tr('win.lobby'), () => toOwner({ t: 'LOBBY' })), sbtn('go', tr('win.now'), () => toOwner({ t: 'NEXT' })));
    box.append(btns);
  }
  updateClocks();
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
    h.append(el('span', 'lant', '🏮'), document.createTextNode(` ${tr('lobby.title')} `), el('span', 'lant', '🏮'));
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
      row.append(nm, el('span', 'tk'), el('span', 'hostb'));
      return row;
    },
    (row, id) => {
      setHat(row.firstChild, id);
      setText(row.children[2], `🎟${ntOf(id)}`);
      setText(row.lastChild, id === hostId ? '👑' : '');
    }
  );
  setText(lob.watch, watchers.length ? `👁 ${tr('lobby.watch')}: ${watchers.length}` : '');
  lob.watch.hidden = !watchers.length;
  const watching = !!S.watch[ss.me.id];
  const live = `${S.settings.spd}|${pl.length}|${watching}|${ntOf(ss.me.id)}|${autoOn()}`;
  if (keysR.lobbyLive !== live) {
    keysR.lobbyLive = live;
    const row = (label, ctl, cls = '') => {
      const r = el('div', `optrow ${cls}`.trim());
      r.append(el('span', 'ol', label), ctl);
      return r;
    };
    lob.opts.replaceChildren(
      row(tr('lobby.speed'), seg(OPTS.spd, v => (v ? `${v}s` : tr('lobby.hand')), v => v === S.settings.spd, v => toOwner({ t: 'SET', spd: v }), !host)),
      row(tr('lobby.tickets'), seg([1, 2, 3], v => String(v), v => v === ntOf(ss.me.id), setTickets, watching), 'mine'),
      row(
        tr('lobby.auto'),
        seg(
          [1, 0],
          v => (v ? tr('lobby.on') : tr('lobby.off')),
          v => !!v === autoOn(),
          v => {
            setPref('lt-auto', v);
            render();
          }
        ),
        'mine'
      )
    );
    lob.btns.replaceChildren(
      sbtn('', watching ? tr('lobby.play') : tr('lobby.justWatch'), () => {
        setPref('lt-watch', watching ? 0 : 1);
        toOwner({ t: 'WATCH', on: !watching });
      })
    );
    if (host) lob.btns.append(sbtn('go', tr('lobby.start'), () => toOwner({ t: 'START' }), pl.length < 1));
    const notes = [tr('lobby.note')];
    if (!host) notes.push(tr('lobby.waitHost'));
    else if (pl.length < 1) notes.push(tr('lobby.need1'));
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

// ---------------------------------------------------------------- wiring
// ---------------------------------------------------------------- Tết decorations, all pixel art drawn here
// red lantern with 福 on a string
function lantern(w) {
  return `<svg width="${w}" viewBox="0 0 13 20" shape-rendering="crispEdges" aria-hidden="true"><rect x="6" y="0" width="1" height="3" fill="#1a1c2c"/><rect x="4" y="3" width="5" height="2" fill="#ffcd75"/><rect x="2" y="5" width="9" height="1" fill="#1a1c2c"/><rect x="1" y="6" width="11" height="8" fill="#b13e53"/><rect x="0" y="7" width="13" height="6" fill="#b13e53"/><rect x="3" y="6" width="1" height="8" fill="#5d275d"/><rect x="9" y="6" width="1" height="8" fill="#5d275d"/><rect x="2" y="8" width="1" height="3" fill="#ef7d57"/><text x="6.5" y="12.2" font-size="5.2" text-anchor="middle" fill="#ffcd75" font-family="serif" font-weight="700">福</text><rect x="2" y="14" width="9" height="1" fill="#1a1c2c"/><rect x="4" y="15" width="5" height="1" fill="#ffcd75"/><rect x="5" y="16" width="1" height="4" fill="#ffcd75"/><rect x="7" y="16" width="1" height="3" fill="#ffcd75"/></svg>`;
}
// a string of firecrackers hanging from the top
function phao(x, len) {
  let r = `<rect x="5" y="0" width="1" height="${len * 5 + 4}" fill="#1a1c2c"/>`;
  for (let i = 0; i < len; i++) {
    const y = 3 + i * 5;
    const o = i % 2 ? 6 : 1;
    r += `<rect x="${o}" y="${y}" width="4" height="4" fill="#d23c4b"/><rect x="${o}" y="${y}" width="4" height="1" fill="#ffcd75"/><rect x="${o}" y="${y + 3}" width="4" height="1" fill="#ffcd75"/>`;
  }
  r += `<rect x="3" y="${len * 5 + 4}" width="5" height="4" fill="#ffcd75"/><rect x="4" y="${len * 5 + 8}" width="1" height="4" fill="#ffcd75"/><rect x="6" y="${len * 5 + 8}" width="1" height="3" fill="#ffcd75"/>`;
  return `<svg class="phao" style="left:${x}px" width="33" viewBox="0 0 11 ${len * 5 + 13}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`;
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
  $('#logo').innerHTML = `${lantern(24)}<span>LÔ TÔ</span><span class="tet">TẾT</span>`;
  $('#wire').innerHTML = phao(240, 7) + phao(492, 5);
  $('#lan1').innerHTML = lantern(34);
  $('#lan2').innerHTML = lantern(26);
  $('#lan3').innerHTML = lantern(34);
  // petals behind everything, in % so both layouts use them
  const rnd = L.rng(5);
  let p = '';
  for (let i = 0; i < 26; i++) {
    p += `<i style="left:${(rnd() * 100).toFixed(1)}%;top:${(rnd() * 100).toFixed(1)}%;background:${i % 2 ? '#ffcd75' : '#f77bb5'};transform:rotate(${Math.round(rnd() * 90)}deg);border-radius:${i % 3 ? '0 50% 0 50%' : '50%'}"></i>`;
  }
  $('#petals').innerHTML = p;
  $('#blossom').innerHTML = branch('br1', '#ffcd75', '#fff09a', false) + branch('br2', '#f77bb5', '#ffd0e6', true) + branch('br3', '#ffcd75', '#fff09a', false);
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
buildStatic();
fit();
window.addEventListener('resize', fit);
if (music) music.play('theme');
if (window.F4TAudio) window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang, voice: true });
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
  document.body.classList.toggle('opts-open');
});
$('#opts-close').addEventListener('click', () => document.body.classList.remove('opts-open'));
$('#help').addEventListener('click', e => e.target === e.currentTarget && setHelp(false));
$('#kinh').addEventListener('pointerdown', e => {
  e.preventDefault();
  if (!$('#kinh').disabled) shoutKinh();
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    setHelp(false);
    document.body.classList.remove('opts-open');
  }
  if ((e.code === 'Space' || e.code === 'Enter') && !e.target.closest('input, textarea') && !$('#kinh').disabled && !$('#kinh').hidden) {
    e.preventDefault();
    shoutKinh();
  }
});

function tick() {
  ownerTick();
  updateClocks();
  if (kinhSent && Date.now() - kinhSent > 3000) {
    kinhSent = 0;
    render();
  }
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
    if (voiceEl) voiceEl.pause();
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
  window.__lt = {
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
    myTickets,
    myStatus,
    keysR,
    PROG,
  };

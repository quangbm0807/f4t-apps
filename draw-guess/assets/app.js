// Sketch & Guess — a Free4Talk External App.
// The OWNER's browser is the game server: it holds the word, the timer and the
// scores, and broadcasts a public STATE. The current artist streams strokes to
// everyone (UDP while drawing, TCP when a stroke or fill is committed).
import { getStroke } from './vendor/perfect-freehand.mjs';

const W = 800;
const H = 600;
const COLORS = [
  '#1b1b1f', '#4a4a52', '#9aa0a6', '#ffffff', '#7f1d1d', '#e53935', '#ff8a80', '#f06292',
  '#ad1457', '#8e24aa', '#ce93d8', '#5e35b1', '#1a237e', '#1e88e5', '#90caf9', '#00acc1',
  '#80deea', '#00897b', '#1b5e20', '#43a047', '#a5d6a7', '#c0ca33', '#fdd835', '#fff59d',
  '#ffb300', '#fb8c00', '#ffcc80', '#e65100', '#795548', '#d7a86e', '#ffe0bd', '#c68642',
];
const SIZES = [3, 6, 10, 16, 24, 36, 52];
const CHOOSE_MS = 15000;
const READY_GUARD_MS = 90000; // an artist who never presses Start is skipped after this
const GUARD_SHOW_MS = 20000; // the guard countdown only shows in its last 20 s
const START_MODES = { button: 'opt.start.button', auto: 'opt.start.auto' };
const REVEAL_MS = 6000;
const RATE_MS = 15000; // players rate the drawing for this long after it is revealed
const RATE_SUMMARY_MS = 4000; // then the turn summary shows the artist's stars
const RATE_PTS = 25; // artist bonus per average star (5★ = 125)
const HINT_STEPS = [0.5, 0.7, 0.85];
const LEVELS = ['easy', 'medium', 'hard', 'mixed'];
const LANGS = { en: 'English', vi: 'Tiếng Việt' };
const USED_KEY = 'sketch-guess.used.v2';
const USED_MAX = 4000;
// Built-in lists for the room's word language (Vietnamese falls back to English if missing).
function wordLists() {
  if (S.lang === 'vi' && window.WORDS_VI) return { W: window.WORDS_VI, P: window.WORD_PACKS_VI || {} };
  return { W: window.WORDS, P: window.WORD_PACKS || {} };
}
const TIMES = [30, 45, 60, 80, 100, 120, 150, 180];
const TIME_MIN = 20;
const TIME_MAX = 300;
const MAX_ROUNDS = 10;
const CUSTOM_MAX = 300;
const CUSTOM_MIN_ONLY = 3;
const CUSTOM_MODES = { off: 'opt.custom.off', mix: 'opt.custom.mix', only: 'opt.custom.only' };
const STORE_KEY = 'sketch-guess.settings.v1';
const ADVANCE = { turn: 'opt.adv.turn', round: 'opt.adv.round', auto: 'opt.adv.auto' };

// ---------------------------------------------------------------- UI language (each player)
// The interface follows the player's own pick; until they pick, it follows the room's word
// language (or a Vietnamese browser). System chat lines travel as keys, so each player
// reads them in their own language.
let uiLang = (() => {
  try {
    return localStorage.getItem('sg-ui-lang') || '';
  } catch (err) {
    return '';
  }
})();
const curLang = () =>
  uiLang || (S.lang === 'vi' || /^vi\b/i.test(navigator.language || '') ? 'vi' : 'en');
function t(key, params = {}) {
  const dict = window.SG_I18N || {};
  const v = (dict[curLang()] || {})[key] ?? (dict.en || {})[key] ?? key;
  return String(v).replace(/\{(\w+)\}/g, (_, k) => (params[k] != null ? params[k] : ''));
}

const f4t = window.Free4Talk();
const $ = s => document.querySelector(s);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

// ---------------------------------------------------------------- session
let me = { id: '', role: '' };
let participants = [];
let displayMode = 'NORMAL';
let started = false;

const isOwner = () => me.role === 'OWNER';
function ownerId() {
  const o = participants.find(p => p.role === 'OWNER');
  return o ? o.id : isOwner() ? me.id : '';
}
function allIds() {
  const ids = participants.map(p => p.id);
  if (me.id && !ids.includes(me.id)) ids.push(me.id);
  return ids;
}

// ---------------------------------------------------------------- network
function send(to, data, udp) {
  const list = [].concat(to).filter(id => id && id !== me.id);
  if (!list.length) return;
  if (udp) f4t.sendUdpMessage(list, data);
  else f4t.sendTcpMessage(list, data);
}
const broadcast = (data, udp) => send(allIds(), data, udp);
function deliver(id, data) {
  if (id === me.id) onClient(me.id, data);
  else send(id, data);
}
function deliverAll(data) {
  broadcast(data);
  onClient(me.id, data);
}
function toOwner(data) {
  if (isOwner()) onOwner(me.id, data);
  else send(ownerId(), data);
}

// ---------------------------------------------------------------- state
// Public state, mirrored on every client. Never contains the word until REVEAL.
let S = {
  phase: 'LOBBY', // LOBBY | CHOOSE | READY | DRAW | REVEAL | END
  startMode: 'button', // button: the artist presses Start; auto: the timer starts on pick
  turn: 0,
  round: 0,
  rounds: 3,
  drawTime: 80,
  level: 'easy',
  lang: 'en', // en | vi: language of the built-in words
  players: [],
  scores: {},
  drawerId: '',
  hint: '',
  guessed: [],
  gains: {},
  word: '',
  note: '',
  customMode: 'off', // off | mix | only. The words themselves never leave the owner.
  customCount: 0,
  watchers: [], // ids who chose to only watch: never drawers, never scored
  advance: 'turn', // auto | turn | round: pause after the reveal so the artist can explain
  waiting: '', // '' | 'turn' | 'round': reveal is paused until the host presses Next
  game: 0,
  rateArt: true, // players rate each drawing 1-5 stars; the artist earns points from them
  rating: false, // the current drawing is being rated
  rate: null, // { n, m } while rating; { n, avg, pts } once closed
  art: {}, // per game: { artistId: { sum, n } } for the best artist award
};
let curTurn = -1;
let myRate = null; // { game, turn, stars }
let prevPhase = '';
let deadline = 0;
let myChoices = null; // { turn, words }
let myWord = null; // { turn, word }

const canDraw = () => S.phase === 'DRAW' && S.drawerId === me.id;
const knownWord = () => (myWord && myWord.turn === S.turn ? myWord.word : '');

function applyState(s, rem) {
  if (!s || typeof s !== 'object') return;
  // Save the finished drawing before the board resets (or as soon as the host pauses).
  if (s.turn !== curTurn || s.waiting || ['END', 'LOBBY'].includes(s.phase)) captureDrawing();
  S = s;
  if (S.turn !== curTurn) {
    curTurn = S.turn;
    resetBoard();
  }
  if (S.phase === 'REVEAL' || S.phase === 'DRAW') {
    const sameTurn = turnInfo.turn === S.turn && turnInfo.game === S.game;
    turnInfo = {
      game: S.game,
      turn: S.turn,
      round: S.round,
      drawerId: S.drawerId,
      word: S.word || (sameTurn ? turnInfo.word : ''),
    };
  }
  deadline = rem ? Date.now() + rem : 0;
  if (!canDraw()) cur = shape = null;
  if (S.phase !== prevPhase) {
    if (S.phase === 'CHOOSE' && S.drawerId === me.id) sound.turn();
    if (S.phase === 'REVEAL') sound.reveal();
    if (S.phase === 'END') {
      sound.end();
      confetti(140);
    }
    prevPhase = S.phase;
  }
  render();
}

// ---------------------------------------------------------------- owner (game server)
const O = {
  word: '',
  choices: [],
  endsAt: 0,
  revealed: [],
  queue: [],
  qi: -1,
  used: new Set(),
  rates: {}, // voter -> stars for the drawing being rated (owner-private until closed)
  custom: [], // validated custom words (owner-private)
  customText: '', // raw textarea content
  rejected: [],
};

function push() {
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  broadcast({ t: 'STATE', s: S, rem });
  applyState(S, rem);
}

function syncTo(id) {
  if (!id || id === me.id) return;
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  send(id, { t: 'STATE', s: S, rem });
  send(id, { t: 'SYNC', turn: S.turn, ops });
  if (id === S.drawerId && S.phase === 'CHOOSE') {
    send(id, { t: 'CHOICES', turn: S.turn, words: O.choices });
  }
  if ((id === S.drawerId || S.guessed.includes(id)) && (S.phase === 'DRAW' || S.phase === 'READY')) {
    send(id, { t: 'WORD', turn: S.turn, word: O.word });
  }
}

const sysAll = (key, p) => deliverAll({ t: 'CHAT', k: 'sys', key, p });
const inTurn = () => S.phase === 'CHOOSE' || S.phase === 'READY' || S.phase === 'DRAW';
const relaxed = () => S.startMode === 'button' && S.phase === 'READY';
const guessers = () => S.players.filter(id => id !== S.drawerId);
const allGuessed = () =>
  guessers().length > 0 && guessers().every(id => S.guessed.includes(id));

function ownerPlayers() {
  const all = allIds();
  S.watchers = S.watchers.filter(id => all.includes(id));
  const ids = all.filter(id => !S.watchers.includes(id));
  const added = ids.filter(id => !S.players.includes(id));
  S.players = S.players.filter(id => ids.includes(id)).concat(added);
  added.forEach(id => {
    if (S.scores[id] == null) S.scores[id] = 0;
  });
  S.guessed = S.guessed.filter(id => S.players.includes(id));
  if (S.rating) {
    const m = raters().length;
    const n = Object.keys(O.rates).filter(id => raters().includes(id)).length;
    S.rate = { n, m };
    if (n >= m) O.endsAt = Math.min(O.endsAt, Date.now() + 1200);
  }

  if ((inTurn() || S.phase === 'REVEAL') && S.players.length < 2) {
    toLobby('sys.notEnough');
  } else if (inTurn() && !S.players.includes(S.drawerId)) {
    sysAll('sys.artistLeft');
    endTurn();
  } else if (S.phase === 'DRAW' && allGuessed()) {
    endTurn();
  } else {
    push();
  }
  added.forEach(syncTo);
}

// Watching works like leaving the game, playing like joining it: allowed any time.
function setWatch(id, on) {
  if (on === S.watchers.includes(id)) return;
  S.watchers = on ? [...S.watchers, id] : S.watchers.filter(w => w !== id);
  if (S.phase !== 'LOBBY') sysAll(on ? 'sys.nowWatching' : 'sys.watcherJoined');
  ownerPlayers();
}

function toLobby(note) {
  Object.assign(S, { phase: 'LOBBY', drawerId: '', word: '', hint: '', waiting: '', note: note || '', rating: false, rate: null });
  O.endsAt = 0;
  push();
}

function startGame() {
  if (!canStart()) return;
  S.game++;
  S.art = {};
  S.players.forEach(id => (S.scores[id] = 0));
  S.round = 1;
  S.note = '';
  O.queue = [...S.players];
  O.qi = -1;
  sysAll('sys.started');
  nextTurn();
}

function nextTurn() {
  if (S.players.length < 2) return toLobby('sys.notEnough');
  O.qi++;
  while (O.qi < O.queue.length && !S.players.includes(O.queue[O.qi])) O.qi++;
  if (O.qi >= O.queue.length) {
    if (S.round >= S.rounds) return endGame();
    S.round++;
    O.queue = [...S.players];
    O.qi = 0;
  }
  Object.assign(S, {
    turn: S.turn + 1,
    phase: 'CHOOSE',
    waiting: '',
    drawerId: O.queue[O.qi],
    guessed: [],
    gains: {},
    hint: '',
    word: '',
    rating: false,
    rate: null,
  });
  O.word = '';
  O.revealed = [];
  O.choices = pickWords(3);
  O.endsAt = Date.now() + CHOOSE_MS;
  push();
  deliver(S.drawerId, { t: 'CHOICES', turn: S.turn, words: O.choices });
}

const customReady = () => S.customMode !== 'only' || O.custom.length >= CUSTOM_MIN_ONLY;
const canStart = () => S.players.length >= 2 && customReady();

function builtInPool(slot) {
  const { W: L, P: packs } = wordLists();
  if (S.level === 'mixed') return L[LEVELS[slot % 3]];
  if (S.level.startsWith('pack:')) return packs[S.level.slice(5)] || L.easy;
  return L[S.level] || L.easy;
}

function wordPool(slot) {
  const custom = O.custom;
  if (S.customMode === 'only' && custom.length >= CUSTOM_MIN_ONLY) return custom;
  // "Mix": each of the 3 choices has an even chance to come from the host's list.
  if (S.customMode === 'mix' && custom.length && Math.random() < 0.5) return custom;
  return builtInPool(slot);
}

// Every word that was offered (not only the one drawn) is remembered in the host's
// browser across games and reloads, so choices do not come back until the whole
// pool has been seen. Then only that pool starts over.
const usedKey = w => `${S.lang}:${norm(w)}`;
function pickWords(n) {
  const out = [];
  for (let slot = 0; out.length < n && slot < n * 4; slot++) {
    const pool = wordPool(out.length);
    const taken = w => out.some(o => norm(o) === norm(w));
    let fresh = pool.filter(w => !O.used.has(usedKey(w)) && !taken(w));
    if (!fresh.length) {
      pool.forEach(w => O.used.delete(usedKey(w)));
      fresh = pool.filter(w => !taken(w));
    }
    if (!fresh.length) continue;
    out.push(fresh[(Math.random() * fresh.length) | 0]);
  }
  out.forEach(w => O.used.add(usedKey(w)));
  saveUsed();
  return out;
}
function saveUsed() {
  try {
    localStorage.setItem(USED_KEY, JSON.stringify([...O.used].slice(-USED_MAX)));
  } catch (err) {
    /* storage unavailable */
  }
}
function loadUsed() {
  try {
    const list = JSON.parse(localStorage.getItem(USED_KEY) || '[]');
    if (Array.isArray(list)) list.slice(-USED_MAX).forEach(k => O.used.add(String(k)));
  } catch (err) {
    /* ignore */
  }
}

function pickWord(i) {
  if (S.phase !== 'CHOOSE') return;
  O.word = O.choices[i] || O.choices[0];
  O.revealed = [];
  if (S.startMode !== 'button') return startDrawing();
  // The artist sees the word and starts the clock when ready.
  S.phase = 'READY';
  O.endsAt = Date.now() + READY_GUARD_MS;
  push();
  deliver(S.drawerId, { t: 'WORD', turn: S.turn, word: O.word });
}

function startDrawing() {
  if (!O.word || (S.phase !== 'CHOOSE' && S.phase !== 'READY')) return;
  S.phase = 'DRAW';
  S.hint = mask(O.word, O.revealed);
  O.endsAt = Date.now() + S.drawTime * 1000;
  push();
  deliver(S.drawerId, { t: 'WORD', turn: S.turn, word: O.word });
}

function skipTurn(key) {
  sysAll(key);
  O.word = '';
  endTurn();
}

function endTurn() {
  S.phase = 'REVEAL';
  S.word = O.word;
  S.hint = '';
  // A real drawing by an artist who is still here gets rated (when the host turned it on).
  S.rating = !!(S.rateArt && O.word && ops.length && S.players.includes(S.drawerId) && raters().length);
  S.rate = S.rating ? { n: 0, m: raters().length } : null;
  O.rates = {};
  O.endsAt = Date.now() + (S.rating ? RATE_MS : REVEAL_MS);
  push();
  if (O.word) sysAll('sys.wordWas', { word: O.word });
}

const raters = () => guessers().filter(id => !S.watchers.includes(id));
function onRate(from, stars) {
  if (S.phase !== 'REVEAL' || !S.rating || !raters().includes(from)) return;
  if (!(stars >= 1 && stars <= 5)) return;
  O.rates[from] = stars;
  const m = raters().length;
  const n = Object.keys(O.rates).filter(id => raters().includes(id)).length;
  S.rate = { n, m };
  // Everyone rated: close soon instead of waiting for the clock.
  if (n >= m) O.endsAt = Math.min(O.endsAt, Date.now() + 1200);
  push();
}
// Rating ends: the artist gets avg × RATE_PTS, shown in the turn summary and the chat.
function closeRating() {
  const votes = Object.entries(O.rates)
    .filter(([id]) => S.players.includes(id) && id !== S.drawerId)
    .map(([, v]) => v);
  S.rating = false;
  O.rates = {};
  if (!votes.length || !S.players.includes(S.drawerId)) {
    S.rate = { n: 0, avg: 0, pts: 0 };
    return;
  }
  const sum = votes.reduce((a, b) => a + b, 0);
  const avg = sum / votes.length;
  const pts = Math.round(avg * RATE_PTS);
  const id = S.drawerId;
  S.scores[id] = (S.scores[id] || 0) + pts;
  S.gains[id] = (S.gains[id] || 0) + pts;
  const a = S.art[id] || { sum: 0, n: 0 };
  S.art = { ...S.art, [id]: { sum: a.sum + sum, n: a.n + votes.length } };
  S.rate = { n: votes.length, avg: Math.round(avg * 10) / 10, pts };
  deliverAll({ t: 'CHAT', k: 'sys', from: id, key: 'sys.artScore', p: { avg: S.rate.avg, n: votes.length, pts } });
}

function endGame() {
  Object.assign(S, { phase: 'END', drawerId: '', word: '', hint: '', waiting: '', rating: false, rate: null });
  O.endsAt = 0;
  push();
}

function award(id) {
  if (S.phase !== 'DRAW' || id === S.drawerId) return;
  if (!S.players.includes(id) || S.guessed.includes(id)) return;
  const left = Math.max(0, O.endsAt - Date.now()) / (S.drawTime * 1000);
  const pts = 50 + Math.round(150 * left) + (S.guessed.length === 0 ? 30 : 0);
  S.scores[id] = (S.scores[id] || 0) + pts;
  S.gains[id] = pts;
  S.scores[S.drawerId] = (S.scores[S.drawerId] || 0) + 40;
  S.gains[S.drawerId] = (S.gains[S.drawerId] || 0) + 40;
  S.guessed.push(id);
  deliverAll({ t: 'CHAT', k: 'correct', from: id });
  deliver(id, { t: 'WORD', turn: S.turn, word: O.word });
  if (allGuessed()) endTurn();
  else push();
}

function onGuess(from, raw) {
  const text = String(raw || '').slice(0, 80).trim();
  if (!text || !allIds().includes(from)) return;
  if (S.watchers.includes(from)) {
    // Watchers can chat, but a message that is (or is close to) the word stays private.
    if (S.phase === 'DRAW' && (isMatch(text, O.word) || isClose(text, O.word))) {
      deliver(from, { t: 'CHAT', k: 'sys', key: 'sys.watchersCannotGuess' });
      return;
    }
    deliverAll({ t: 'CHAT', k: 'msg', from, text });
    return;
  }
  if (!S.players.includes(from)) return;
  if (inTurn() && from === S.drawerId) return; // the artist cannot type hints
  if (S.phase === 'DRAW' && S.guessed.includes(from)) {
    // Players who already know the word only talk among themselves.
    [S.drawerId, ...S.guessed].forEach(id =>
      deliver(id, { t: 'CHAT', k: 'secret', from, text })
    );
    return;
  }
  if (S.phase === 'DRAW' && isMatch(text, O.word)) return award(from);
  if (S.phase === 'DRAW' && isClose(text, O.word)) {
    deliver(from, { t: 'CHAT', k: 'close', from, text });
    return;
  }
  deliverAll({ t: 'CHAT', k: 'msg', from, text });
}

function ownerTick() {
  if (!isOwner() || !started) return;
  const now = Date.now();
  if (S.phase === 'CHOOSE' && now >= O.endsAt) {
    pickWord((Math.random() * O.choices.length) | 0);
  } else if (S.phase === 'READY' && now >= O.endsAt) {
    skipTurn('sys.notStarted');
  } else if (S.phase === 'DRAW') {
    const left = O.endsAt - now;
    if (left <= 0) return endTurn();
    const frac = 1 - left / (S.drawTime * 1000);
    const want = Math.min(maxHints(O.word), HINT_STEPS.filter(x => frac >= x).length);
    if (O.revealed.length < want) {
      revealLetter();
      push();
    }
  } else if (S.phase === 'REVEAL' && S.rating && now >= O.endsAt) {
    closeRating();
    O.endsAt = now + RATE_SUMMARY_MS;
    push();
  } else if (S.phase === 'REVEAL' && !S.waiting && now >= O.endsAt) {
    const pause = pauseAfterReveal();
    if (!pause) return nextTurn();
    S.waiting = pause;
    O.endsAt = 0;
    push();
  }
}

// With manual advance the reveal stays up until the host presses Next.
function pauseAfterReveal() {
  const more = O.queue.slice(O.qi + 1).some(id => S.players.includes(id));
  if (!more && S.round >= S.rounds) return ''; // last turn: straight to the podium
  if (S.advance === 'turn') return more ? 'turn' : 'round';
  if (S.advance === 'round' && !more) return 'round';
  return '';
}

function onOwner(from, d) {
  switch (d.t) {
    case 'GUESS':
      return onGuess(from, d.text);
    case 'PICK':
      if (from === S.drawerId) pickWord(Number(d.i) | 0);
      return;
    case 'AWARD':
      if (from === S.drawerId) award(String(d.id));
      return;
    case 'RATE':
      if (d.turn === S.turn) onRate(from, Number(d.stars) | 0);
      return;
    case 'START':
      if (from === S.drawerId && S.phase === 'READY') startDrawing();
      return;
    case 'SKIP':
      if (from === me.id && (S.phase === 'CHOOSE' || S.phase === 'READY')) skipTurn('sys.hostSkipped');
      return;
    case 'NEXT':
      // The host or the artist who just explained their drawing moves the game on.
      if ((from === me.id || from === S.drawerId) && S.phase === 'REVEAL' && S.waiting) nextTurn();
      return;
    case 'HELLO':
      if (d.watch) setWatch(from, true);
      return syncTo(from);
    case 'SEAT':
      return setWatch(from, !!d.watch);
    case 'BENCH': {
      // the room owner moves someone who is away to the watchers
      const id = String(d.id || '');
      if (from !== ownerId() || id === from || !allIds().includes(id)) return;
      setWatch(id, true);
      return deliver(id, { t: 'BENCHED' });
    }
    default:
  }
}

// ---------------------------------------------------------------- words
// Accent-insensitive: "đèn" == "den", "café" == "cafe". Keeps letters of any script.
const norm = s =>
  String(s)
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replace(/[^\p{L}\p{N} ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

function isMatch(guess, word) {
  const a = norm(guess);
  const b = norm(word);
  if (!a || !b) return false;
  if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return true;
  // "it's a cat" counts as "cat": the word appears as whole words in the guess.
  return ` ${a} `.includes(` ${b} `);
}

function isClose(guess, word) {
  const a = norm(guess).replace(/ /g, '');
  const b = norm(word).replace(/ /g, '');
  if (b.length < 4) return false;
  return lev(a, b) <= (b.length >= 8 ? 2 : 1);
}

function lev(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = row[0];
    row[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = row[j];
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return row[b.length];
}

const isLetter = ch => /[\p{L}\p{N}]/u.test(ch);

// Custom words: 2–24 chars, letters of any language plus spaces, hyphens, apostrophes.
const WORD_RE = /^\p{L}[\p{L}\p{M} '’-]*[\p{L}\p{M}]$/u;
function parseCustomWords(text) {
  const valid = [];
  const rejected = [];
  const seen = new Set();
  String(text || '')
    .split(/[,;\n\r]+/)
    .forEach(raw => {
      const w = raw.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ').replace(/’/g, "'");
      if (!w) return;
      if (w.length < 2 || w.length > 24 || !WORD_RE.test(w)) {
        rejected.push(raw.trim());
        return;
      }
      if (seen.has(w)) return;
      seen.add(w);
      valid.push(w);
    });
  const overflow = Math.max(0, valid.length - CUSTOM_MAX);
  return { valid: valid.slice(0, CUSTOM_MAX), rejected, overflow };
}

function validTime(v) {
  const t = String(v).trim();
  if (!/^\d+$/.test(t)) return 0;
  const n = Number(t);
  return n >= TIME_MIN && n <= TIME_MAX ? n : 0;
}

// Owner settings survive reloads (localStorage works in allow-same-origin sandboxes).
function saveSettings() {
  try {
    localStorage.setItem(
      STORE_KEY,
      JSON.stringify({
        rounds: S.rounds,
        drawTime: S.drawTime,
        level: S.level,
        lang: S.lang,
        advance: S.advance,
        startMode: S.startMode,
        rateArt: S.rateArt,
        customMode: S.customMode,
        customText: O.customText,
      })
    );
  } catch (err) {
    /* storage unavailable: settings just won't persist */
  }
}

function loadSettings() {
  let v = null;
  try {
    v = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  } catch (err) {
    v = null;
  }
  if (!v || typeof v !== 'object') return;
  if (LANGS[v.lang]) S.lang = v.lang;
  const levels = [...LEVELS, ...Object.keys(wordLists().P).map(k => `pack:${k}`)];
  if (Number.isInteger(v.rounds) && v.rounds >= 1 && v.rounds <= MAX_ROUNDS) S.rounds = v.rounds;
  if (validTime(v.drawTime)) S.drawTime = validTime(v.drawTime);
  if (levels.includes(v.level)) S.level = v.level;
  if (ADVANCE[v.advance]) S.advance = v.advance;
  if (START_MODES[v.startMode]) S.startMode = v.startMode;
  if (typeof v.rateArt === 'boolean') S.rateArt = v.rateArt;
  if (CUSTOM_MODES[v.customMode]) S.customMode = v.customMode;
  if (typeof v.customText === 'string') setCustomText(v.customText.slice(0, 20000));
}

function setCustomText(text) {
  O.customText = text;
  const r = parseCustomWords(text);
  O.custom = r.valid;
  O.rejected = r.rejected;
  O.overflow = r.overflow;
  S.customCount = O.custom.length;
}
const mask = (word, rev) =>
  [...word].map((ch, i) => (isLetter(ch) && !rev.includes(i) ? '_' : ch)).join('');

function maxHints(word) {
  const n = [...word].filter(isLetter).length;
  return Math.min(n - 1, n <= 3 ? 1 : n <= 6 ? 2 : 3);
}

function revealLetter() {
  const idx = [...O.word]
    .map((ch, i) => i)
    .filter(i => isLetter(O.word[i]) && !O.revealed.includes(i));
  if (!idx.length) return;
  O.revealed.push(idx[(Math.random() * idx.length) | 0]);
  S.hint = mask(O.word, O.revealed);
}

// ---------------------------------------------------------------- client messages
function onClient(from, d) {
  const fromOwner = from === ownerId();
  const fromArtist = from === S.drawerId && d.turn === S.turn;
  switch (d.t) {
    case 'STATE':
      if (fromOwner && from !== me.id) applyState(d.s, d.rem);
      break;
    case 'CHOICES':
      if (fromOwner) {
        myChoices = { turn: d.turn, words: d.words };
        render();
      }
      break;
    case 'WORD':
      if (fromOwner) {
        myWord = { turn: d.turn, word: String(d.word) };
        render();
      }
      break;
    case 'CHAT':
      if (fromOwner) addChat(d);
      break;
    case 'BENCHED':
      // moved to the watchers by the room owner: remember it like my own choice
      if (!fromOwner) break;
      wantWatch = true;
      try {
        localStorage.setItem('sg-watch', '1');
      } catch (err) {
        /* storage blocked */
      }
      addChat({ k: 'sys', key: 'bench.you' });
      break;
    case 'SYNC':
      if (fromOwner && from !== me.id && d.turn === S.turn && Array.isArray(d.ops)) {
        const extra = ops.filter(o => !d.ops.some(x => x.id === o.id));
        ops = d.ops.concat(extra);
        ops.forEach(o => done.add(o.id));
        redrawBase();
      }
      break;
    case 'PTS':
      if (fromArtist && !done.has(d.id)) {
        let s = live.get(d.id);
        if (!s) live.set(d.id, (s = { c: d.c, w: d.w, o: Number(d.o) || 0, chunks: new Map() }));
        s.chunks.set(d.k, d.p);
        markLive();
      }
      break;
    case 'SHP':
      if (fromArtist && d.op && !done.has(d.op.id)) {
        liveShapes.set(d.op.id, d.op);
        markLive();
      }
      break;
    case 'OP':
      if (fromArtist && d.op) applyOp(d.op);
      break;
    case 'UNDO':
      if (fromArtist) removeOp(d.id);
      break;
    case 'CLEAR':
      if (fromArtist) clearOps();
      break;
    default:
  }
}

// ---------------------------------------------------------------- board
const base = $('#base');
const liveC = $('#live');
base.width = liveC.width = W;
base.height = liveC.height = H;
const bctx = base.getContext('2d', { willReadFrequently: true });
const lctx = liveC.getContext('2d');

// Committed operations, replayed in order on every client:
//   { k:'s', c, w, p:[x,y,...], o? }     freehand stroke (o = opacity, for the marker)
//   { k: shape, c, w, f, a:[x0,y0,x1,y1] }  shape from SHAPE_KINDS (f = filled)
//   { k:'f', c, x, y }                     bucket fill
//   { k:'c' }                              clear (no longer offered; still replayed)
let ops = [];
const done = new Set(); // ids that must no longer be drawn live
const live = new Map(); // remote freehand strokes in progress
const liveShapes = new Map(); // remote shapes being dragged
let liveDirty = false;

function resetBoard() {
  ops = [];
  done.clear();
  live.clear();
  liveShapes.clear();
  redoStack = [];
  redrawBase();
  markLive();
}

function redrawBase() {
  bctx.fillStyle = '#ffffff';
  bctx.fillRect(0, 0, W, H);
  ops.forEach(o => drawOp(bctx, o));
}

function applyOp(op) {
  if (!op || done.has(op.id)) return;
  done.add(op.id);
  live.delete(op.id);
  liveShapes.delete(op.id);
  ops.push(op);
  drawOp(bctx, op);
  markLive();
}

function removeOp(id) {
  done.add(id);
  live.delete(id);
  liveShapes.delete(id);
  ops = ops.filter(o => o.id !== id);
  redrawBase();
  markLive();
}

function clearOps() {
  ops.forEach(o => done.add(o.id));
  live.clear();
  liveShapes.clear();
  ops = [];
  redrawBase();
  markLive();
}

function drawOp(ctx, op) {
  switch (op.k) {
    case 's':
      return drawStroke(ctx, op.c, op.w, op.p, true, op.o);
    case 'f':
      return floodFill(ctx, op.x, op.y, op.c);
    case 'c':
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, W, H);
      return undefined;
    default:
      if (SHAPE_KINDS.includes(op.k)) drawShape(ctx, op);
      return undefined;
  }
}

// l line, a arrow, r rectangle, o ellipse, ci circle (from its center), t triangle,
// d diamond, st star, h heart. Lines and arrows are never filled.
const SHAPE_KINDS = ['l', 'a', 'r', 'o', 'ci', 't', 'd', 'st', 'h'];
const OPEN_SHAPES = ['l', 'a'];

function drawShape(ctx, op) {
  if (!Array.isArray(op.a) || op.a.length !== 4) return;
  const [x0, y0, x1, y1] = op.a;
  ctx.save();
  ctx.strokeStyle = ctx.fillStyle = op.c;
  ctx.lineWidth = op.w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  if (op.k === 'l' || op.k === 'a') {
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
    if (op.k === 'a' && Math.hypot(x1 - x0, y1 - y0) > 2) {
      const ang = Math.atan2(y1 - y0, x1 - x0);
      const head = Math.max(14, op.w * 3);
      ctx.beginPath();
      ctx.moveTo(x1 + Math.cos(ang) * op.w * 0.5, y1 + Math.sin(ang) * op.w * 0.5);
      ctx.lineTo(x1 - head * Math.cos(ang - 0.45), y1 - head * Math.sin(ang - 0.45));
      ctx.lineTo(x1 - head * Math.cos(ang + 0.45), y1 - head * Math.sin(ang + 0.45));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }
  const left = Math.min(x0, x1);
  const top = Math.min(y0, y1);
  const w = Math.abs(x1 - x0);
  const h = Math.abs(y1 - y0);
  const cx = left + w / 2;
  const cy = top + h / 2;
  switch (op.k) {
    case 'r':
      ctx.rect(left, top, w, h);
      break;
    case 'o':
      ctx.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case 'ci':
      ctx.arc(x0, y0, Math.hypot(x1 - x0, y1 - y0), 0, Math.PI * 2);
      break;
    case 't': {
      // the tip points where the drag started
      const tipY = y0;
      const baseY = y1;
      ctx.moveTo(cx, tipY);
      ctx.lineTo(left + w, baseY);
      ctx.lineTo(left, baseY);
      ctx.closePath();
      break;
    }
    case 'd':
      ctx.moveTo(cx, top);
      ctx.lineTo(left + w, cy);
      ctx.lineTo(cx, top + h);
      ctx.lineTo(left, cy);
      ctx.closePath();
      break;
    case 'st':
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 0.42 : 1;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const px = cx + Math.cos(a) * (w / 2) * r;
        const py = top + h * 0.55 + Math.sin(a) * (h * 0.55) * r;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.closePath();
      break;
    case 'h':
      ctx.moveTo(cx, top + h * 0.3);
      ctx.bezierCurveTo(cx, top + h * 0.05, left + w * 0.05, top - h * 0.05, left, top + h * 0.32);
      ctx.bezierCurveTo(left - w * 0.02, top + h * 0.6, cx - w * 0.2, top + h * 0.78, cx, top + h);
      ctx.bezierCurveTo(cx + w * 0.2, top + h * 0.78, left + w * 1.02, top + h * 0.6, left + w, top + h * 0.32);
      ctx.bezierCurveTo(left + w * 0.95, top - h * 0.05, cx, top + h * 0.05, cx, top + h * 0.3);
      ctx.closePath();
      break;
    default:
  }
  if (op.f) ctx.fill();
  else ctx.stroke();
  ctx.restore();
}

// Smooth, pressure-like strokes from perfect-freehand (the engine behind tldraw).
function drawStroke(ctx, color, size, flat, last, alpha) {
  if (!flat || flat.length < 2) return;
  const marker = alpha > 0 && alpha < 1;
  ctx.save();
  ctx.fillStyle = color;
  if (marker) ctx.globalAlpha = alpha;
  try {
    paintStroke(ctx, color, size, flat, last, marker);
  } finally {
    ctx.restore();
  }
}
function paintStroke(ctx, color, size, flat, last, marker) {
  if (flat.length === 2) {
    ctx.beginPath();
    ctx.arc(flat[0], flat[1], size / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  const pts = [];
  for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
  const outline = getStroke(pts, {
    size,
    thinning: color === '#ffffff' || marker ? 0 : 0.45,
    smoothing: 0.6,
    streamline: 0.45,
    simulatePressure: true,
    last,
  });
  if (!outline.length) return;
  ctx.beginPath();
  ctx.moveTo(outline[0][0], outline[0][1]);
  for (let i = 1; i < outline.length; i++) {
    const [x0, y0] = outline[i - 1];
    const [x1, y1] = outline[i];
    ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
  }
  ctx.closePath();
  ctx.fill();
}

// Scanline span flood fill (QuickFill / q-floodfill approach): one getImageData,
// an explicit stack instead of recursion, one putImageData.
function floodFill(ctx, sx, sy, hex) {
  sx = Math.round(sx);
  sy = Math.round(sy);
  if (sx < 0 || sy < 0 || sx >= W || sy >= H) return;
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const s0 = (sy * W + sx) * 4;
  const tr = d[s0];
  const tg = d[s0 + 1];
  const tb = d[s0 + 2];
  if (Math.abs(tr - r) + Math.abs(tg - g) + Math.abs(tb - b) < 6) return;
  const TOL = 60;
  const seen = new Uint8Array(W * H);
  const match = p => {
    const o = p * 4;
    return (
      !seen[p] &&
      Math.abs(d[o] - tr) <= TOL &&
      Math.abs(d[o + 1] - tg) <= TOL &&
      Math.abs(d[o + 2] - tb) <= TOL
    );
  };
  const stack = [sx, sy];
  while (stack.length) {
    const y = stack.pop();
    const x = stack.pop();
    const row = y * W;
    if (!match(row + x)) continue;
    let lx = x;
    let rx = x;
    while (lx > 0 && match(row + lx - 1)) lx--;
    while (rx < W - 1 && match(row + rx + 1)) rx++;
    for (let i = lx; i <= rx; i++) {
      const p = row + i;
      seen[p] = 1;
      const o = p * 4;
      d[o] = r;
      d[o + 1] = g;
      d[o + 2] = b;
      d[o + 3] = 255;
    }
    for (const ny of [y - 1, y + 1]) {
      if (ny < 0 || ny >= H) continue;
      let inSpan = false;
      for (let i = lx; i <= rx; i++) {
        const ok = match(ny * W + i);
        if (ok && !inSpan) stack.push(i, ny);
        inSpan = ok;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function markLive() {
  if (liveDirty) return;
  liveDirty = true;
  requestAnimationFrame(() => {
    liveDirty = false;
    lctx.clearRect(0, 0, W, H);
    for (const s of live.values()) {
      const flat = [...s.chunks.keys()].sort((a, b) => a - b).flatMap(k => s.chunks.get(k));
      drawStroke(lctx, s.c, s.w, flat, false, s.o);
    }
    for (const op of liveShapes.values()) drawShape(lctx, op);
    if (cur) drawStroke(lctx, cur.c, cur.w, cur.p, false, cur.o);
    if (shape) drawShape(lctx, shape);
  });
}

// ---------------------------------------------------------------- drawing input (artist)
const SHAPE_TOOLS = {
  line: 'l',
  arrow: 'a',
  rect: 'r',
  ellipse: 'o',
  circle: 'ci',
  triangle: 't',
  diamond: 'd',
  star: 'st',
  heart: 'h',
};
const MARKER_ALPHA = 0.4;
let tool = 'brush';
let lastPen = 'brush'; // the color picker goes back to this tool
let color = COLORS[0];
let size = SIZES[2];
let fillShapes = false;
let cur = null; // freehand stroke being drawn
let shape = null; // shape being dragged
let shapeDirty = false;
let opSeq = 0;
let chunkSeq = 0;
let pending = [];
let redoStack = [];

const newId = () => `${me.id}.${S.turn}.${++opSeq}`;

function boardPos(e) {
  const r = liveC.getBoundingClientRect();
  return [
    Math.round(((e.clientX - r.left) / r.width) * W),
    Math.round(((e.clientY - r.top) / r.height) * H),
  ];
}

// Shift: lines snap to 45°, rectangles become squares, ellipses become circles.
function constrain(k, x0, y0, x, y) {
  const dx = x - x0;
  const dy = y - y0;
  if (k === 'l' || k === 'a') {
    const step = Math.PI / 4;
    const ang = Math.round(Math.atan2(dy, dx) / step) * step;
    const len = Math.hypot(dx, dy);
    return [Math.round(x0 + Math.cos(ang) * len), Math.round(y0 + Math.sin(ang) * len)];
  }
  const m = Math.max(Math.abs(dx), Math.abs(dy));
  return [x0 + Math.sign(dx || 1) * m, y0 + Math.sign(dy || 1) * m];
}

function commitLocal(op, keepRedo) {
  if (!keepRedo) redoStack = [];
  applyOp(op);
  broadcast({ t: 'OP', turn: S.turn, op });
  buildTools(); // refresh undo/redo states
}

function flushPts() {
  if (cur && pending.length) {
    broadcast(
      { t: 'PTS', turn: S.turn, id: cur.id, c: cur.c, w: cur.w, o: cur.o, k: chunkSeq++, p: pending },
      true
    );
    pending = [];
  }
  if (shape && shapeDirty) {
    broadcast({ t: 'SHP', turn: S.turn, op: shape }, true);
    shapeDirty = false;
  }
}
setInterval(flushPts, 50);

liveC.addEventListener('pointerdown', e => {
  if (!canDraw() || e.button > 0) return;
  e.preventDefault();
  const [x, y] = boardPos(e);
  if (tool === 'fill') {
    commitLocal({ id: newId(), k: 'f', c: color, x, y });
    return;
  }
  if (tool === 'picker') {
    pickColor(x, y);
    return;
  }
  liveC.setPointerCapture(e.pointerId);
  const k = SHAPE_TOOLS[tool];
  if (k) {
    shape = { id: newId(), k, c: color, w: size, f: fillShapes && !OPEN_SHAPES.includes(k), a: [x, y, x, y] };
    shapeDirty = true;
  } else {
    const eraser = tool === 'eraser';
    const marker = tool === 'marker';
    cur = {
      id: newId(),
      k: 's',
      c: eraser ? '#ffffff' : color,
      w: eraser || marker ? size * 2 : size,
      p: [x, y],
    };
    if (marker) cur.o = MARKER_ALPHA;
    chunkSeq = 0;
    pending = [x, y];
  }
  markLive();
});

liveC.addEventListener('pointermove', e => {
  if (shape) {
    let [x, y] = boardPos(e);
    if (e.shiftKey && shape.k !== 'ci') [x, y] = constrain(shape.k, shape.a[0], shape.a[1], x, y);
    shape.a[2] = x;
    shape.a[3] = y;
    shapeDirty = true;
    markLive();
    return;
  }
  if (!cur) return;
  const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
  for (const ev of events.length ? events : [e]) {
    const [x, y] = boardPos(ev);
    const n = cur.p.length;
    if (Math.hypot(x - cur.p[n - 2], y - cur.p[n - 1]) < 2) continue;
    cur.p.push(x, y);
    pending.push(x, y);
  }
  markLive();
});

function endStroke() {
  if (shape) {
    const op = shape;
    shape = null;
    const [x0, y0, x1, y1] = op.a;
    const tiny = Math.abs(x1 - x0) < 3 && Math.abs(y1 - y0) < 3;
    if (canDraw() && !(tiny && op.k !== 'l')) commitLocal(op);
    else broadcast({ t: 'UNDO', turn: S.turn, id: op.id }); // drop the remote preview
    markLive();
    return;
  }
  if (!cur) return;
  flushPts();
  const op = cur;
  cur = null;
  if (canDraw()) commitLocal(op);
  markLive();
}
liveC.addEventListener('pointerup', endStroke);
liveC.addEventListener('pointercancel', endStroke);

function undo() {
  if (!canDraw() || !ops.length) return;
  const op = ops[ops.length - 1];
  redoStack.push(op);
  removeOp(op.id);
  broadcast({ t: 'UNDO', turn: S.turn, id: op.id });
  buildTools();
}

function redo() {
  if (!canDraw() || !redoStack.length) return;
  const op = redoStack.pop();
  commitLocal({ ...op, id: newId() }, true);
  buildTools();
}

// Color picker: takes the color under the pointer, then goes back to the last pen.
function pickColor(x, y) {
  const px = bctx.getImageData(Math.max(0, Math.min(W - 1, x)), Math.max(0, Math.min(H - 1, y)), 1, 1).data;
  color = `#${[px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join('')}`;
  tool = paintTool();
  buildTools();
}

const KEY_TOOLS = {
  b: 'brush',
  m: 'marker',
  e: 'eraser',
  f: 'fill',
  i: 'picker',
  l: 'line',
  a: 'arrow',
  r: 'rect',
  o: 'ellipse',
  c: 'circle',
  t: 'triangle',
  d: 'diamond',
  s: 'star',
  h: 'heart',
};
window.addEventListener('keydown', e => {
  if (!canDraw() || e.target.tagName === 'INPUT') return;
  const key = e.key.toLowerCase();
  if ((e.ctrlKey || e.metaKey) && (key === 'y' || (key === 'z' && e.shiftKey))) {
    e.preventDefault();
    redo();
  } else if ((e.ctrlKey || e.metaKey) && key === 'z') {
    e.preventDefault();
    undo();
  } else if (!e.ctrlKey && !e.metaKey && !e.altKey && KEY_TOOLS[key]) {
    setTool(KEY_TOOLS[key]);
  } else if (key === 'g' && SHAPE_TOOLS[tool] && !OPEN_SHAPES.includes(SHAPE_TOOLS[tool])) {
    fillShapes = !fillShapes;
    buildTools();
  }
});

// ---------------------------------------------------------------- toolbar
const ICON = (() => {
  const svg = body =>
    `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
  return {
    brush: svg('<path d="M4 20l1-4L16 5l3 3L8 19z"/><path d="M14 7l3 3"/>'),
    marker: svg('<path d="M9 15l-4 5h6l2-2.5"/><path d="M9 15l7.5-10.5 4 3L13 17.5z"/><path d="M12 11.5l3 2.2" opacity=".5"/>'),
    eraser: svg('<path d="M8 20h12"/><path d="M4.5 15.5l9-9 6 6-7.5 7.5H8.5z"/><path d="M9 11l6 6"/>'),
    fill: svg('<path d="M4 12l7-7 7 7-7 7z"/><path d="M4 12h14"/><path d="M20.5 15.5c0 1.2-.7 2.2-.7 3a.7.7 0 0 0 1.4 0c0-.8-.7-1.8-.7-3z" fill="currentColor"/>'),
    picker: svg('<path d="M14.5 4.5l5 5"/><path d="M17 7l-9.5 9.5L5 19l2.5-2.5"/><path d="M13 5.5l5.5 5.5 1.5-1.5a2.5 2.5 0 0 0-3.5-3.5L15 7.5z" fill="currentColor"/>'),
    line: svg('<path d="M5 19L19 5"/><circle cx="5" cy="19" r="1.5" fill="currentColor"/><circle cx="19" cy="5" r="1.5" fill="currentColor"/>'),
    arrow: svg('<path d="M5 19L18 6"/><path d="M10 5.5h8.5V14"/>'),
    rect: svg('<rect x="4" y="6" width="16" height="12" rx="1.5"/>'),
    ellipse: svg('<ellipse cx="12" cy="12" rx="9" ry="6"/>'),
    circle: svg('<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'),
    triangle: svg('<path d="M12 4.5L20.5 19h-17z"/>'),
    diamond: svg('<path d="M12 3.5L20.5 12 12 20.5 3.5 12z"/>'),
    star: svg('<path d="M12 3.5l2.6 5.6 6 .6-4.5 4.1 1.3 6-5.4-3.1-5.4 3.1 1.3-6L3.4 9.7l6-.6z"/>'),
    heart: svg('<path d="M12 20s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7.6 4.2 4.2 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/>'),
    filled: svg('<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>'),
    outline: svg('<rect x="5" y="5" width="14" height="14" rx="2"/>'),
    undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    redo: svg('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
  };
})();

const PEN_TOOLS = ['brush', 'marker', 'eraser', 'fill', 'picker'];
const SHAPE_LIST = Object.keys(SHAPE_TOOLS);

const tools = $('#tools');
function setTool(t) {
  if (tool !== 'picker') lastPen = tool;
  if (t !== 'picker') lastPen = t;
  tool = t;
  buildTools();
}
// After choosing a color, leave the eraser or the picker for a tool that paints.
const paintTool = () => (tool === 'eraser' || tool === 'picker' ? (['eraser', 'picker'].includes(lastPen) ? 'brush' : lastPen) : tool);

function iconButton(cls, icon, label, onClick, { on = false, disabled = false } = {}) {
  const b = el('button', `${cls}${on ? ' on' : ''}`);
  b.innerHTML = ICON[icon];
  b.title = label;
  b.setAttribute('aria-label', label);
  if (on) b.setAttribute('aria-pressed', 'true');
  b.disabled = disabled;
  b.onclick = onClick;
  return b;
}

// The custom color input is kept across rebuilds so its picker is not torn down.
const customColor = el('input', 'swatch custom');
customColor.type = 'color';
customColor.addEventListener('input', () => {
  color = customColor.value;
  tool = paintTool();
  updateCursor();
});
customColor.addEventListener('change', () => {
  color = customColor.value;
  buildTools();
});

// Rebuilt only when something it shows changes: render() calls it on every state push.
let toolsKey = '';
function buildTools() {
  const key = JSON.stringify([tool, color, size, fillShapes, ops.length > 0, redoStack.length > 0, curLang()]);
  if (key === toolsKey && tools.childElementCount) {
    updateCursor();
    return;
  }
  toolsKey = key;
  tools.innerHTML = '';
  const pens = el('div', 'group');
  PEN_TOOLS.forEach(k => pens.append(iconButton('tool', k, t(`tool.${k}`), () => setTool(k), { on: tool === k })));
  const shapes = el('div', 'group shapes');
  SHAPE_LIST.forEach(k => shapes.append(iconButton('tool', k, t(`tool.${k}`), () => setTool(k), { on: tool === k })));
  const groups = [pens, shapes];
  if (SHAPE_TOOLS[tool] && !OPEN_SHAPES.includes(SHAPE_TOOLS[tool])) {
    const mode = el('div', 'group seg');
    [
      [false, 'outline', t('tool.outline')],
      [true, 'filled', t('tool.filled')],
    ].forEach(([v, icon, label]) =>
      mode.append(
        iconButton('tool', icon, label, () => {
          fillShapes = v;
          buildTools();
        }, { on: fillShapes === v })
      )
    );
    groups.push(mode);
  }

  const showOn = tool !== 'eraser';
  const sw = el('div', 'group swatches');
  COLORS.forEach(c => {
    const b = el('button', 'swatch' + (c === color && showOn ? ' on' : ''));
    b.style.background = c;
    b.title = c;
    b.setAttribute('aria-label', t('tool.color', { c }));
    b.onclick = () => {
      color = c;
      tool = paintTool();
      buildTools();
    };
    sw.append(b);
  });
  if (document.activeElement !== customColor) customColor.value = /^#[0-9a-f]{6}$/i.test(color) ? color : '#000000';
  customColor.classList.toggle('on', showOn && !COLORS.includes(color));
  customColor.title = t('tool.custom');
  customColor.setAttribute('aria-label', t('tool.custom'));
  sw.append(customColor);

  const sz = el('div', 'group sizes');
  SIZES.forEach(s => {
    const b = el('button', 'size' + (s === size ? ' on' : ''));
    const dot = el('i');
    dot.style.width = dot.style.height = `${Math.max(3, Math.round(4 + (s / 52) * 20))}px`;
    dot.style.background = tool === 'eraser' ? '#9aa0a6' : color === '#ffffff' ? '#d0d0d8' : color;
    b.append(dot);
    b.title = t('tool.size', { s });
    b.setAttribute('aria-label', b.title);
    b.onclick = () => {
      size = s;
      buildTools();
    };
    sz.append(b);
  });

  const act = el('div', 'group');
  act.append(
    iconButton('tool', 'undo', t('tool.undo'), undo, { disabled: !ops.length }),
    iconButton('tool', 'redo', t('tool.redo'), redo, { disabled: !redoStack.length })
  );

  tools.append(...groups, sw, sz, act);
  liveC.dataset.tool = tool;
  updateCursor();
}

// Brush and eraser show a ring the size of the stroke at the current zoom.
function updateCursor() {
  if (!canDraw() || !(tool === 'brush' || tool === 'eraser' || tool === 'marker')) {
    liveC.style.cursor = canDraw() && tool === 'picker' ? 'copy' : '';
    return;
  }
  const scale = liveC.clientWidth / W || 1;
  const d = Math.max(6, Math.min(120, Math.round((tool === 'brush' ? size : size * 2) * scale)));
  const box = d + 4;
  const c = box / 2;
  const ring = `<svg xmlns="http://www.w3.org/2000/svg" width="${box}" height="${box}"><circle cx="${c}" cy="${c}" r="${d / 2}" fill="none" stroke="white" stroke-width="3"/><circle cx="${c}" cy="${c}" r="${d / 2}" fill="none" stroke="black" stroke-width="1"/></svg>`;
  liveC.style.cursor = `url("data:image/svg+xml,${encodeURIComponent(ring)}") ${c} ${c}, crosshair`;
}
buildTools();

// ---------------------------------------------------------------- profile iframes
function nameFrame(id, opts = {}) {
  const f = f4t.createClientIframe('name', id, {
    fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
    fontSize: '14px',
    fontWeight: '600',
    color: '#eef0ff',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    ...opts,
  });
  f.className = 'nm';
  f.tabIndex = -1;
  f.title = t('frame.name');
  return f;
}
function avatarFrame(id, px = 32) {
  const f = f4t.createClientIframe('avatar', id, { width: `${px}px`, height: `${px}px` });
  f.className = 'av';
  f.style.width = f.style.height = `${px}px`;
  f.tabIndex = -1;
  f.title = t('frame.avatar');
  return f;
}

// ---------------------------------------------------------------- render
function render() {
  checkLang();
  document.body.classList.toggle('mini', displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  document.body.dataset.words = S.lang;
  liveC.classList.toggle('can-draw', canDraw());
  tools.hidden = !canDraw();
  if (canDraw()) buildTools();
  else updateCursor();
  renderHeader();
  renderPlayers();
  renderOverlay();
  renderInput();
  renderWatchBtn();
}

let lastHint = '';
function tiles(text, cls, prev) {
  const box = el('span', `tiles ${cls || ''}`);
  [...text].forEach((ch, i) => {
    if (ch === ' ') return box.append(el('span', 'gap'));
    const hidden = ch === '_';
    const t = el('span', `tile ${hidden ? 'hidden' : 'shown'}`, hidden ? '' : ch);
    // Flip only the letters that were just revealed.
    if (!hidden && prev != null && prev[i] === '_') t.classList.add('pop');
    box.append(t);
  });
  return box;
}

function renderHeader() {
  const round = $('#round');
  round.innerHTML = '';
  if (S.phase !== 'LOBBY' && S.round) {
    round.append(t('head.round'), el('b', null, String(Math.min(S.round, S.rounds))), ` / ${S.rounds}`);
  }
  const box = $('#word');
  box.innerHTML = '';
  const word = knownWord();
  if (S.phase === 'LOBBY' || S.phase === 'END') {
    const ti = el('span', 'title', t('head.title1'));
    ti.append(el('i', null, '&'), t('head.title2'));
    box.append(ti);
  } else if (S.phase === 'CHOOSE') {
    box.append(el('span', 'muted', S.drawerId === me.id ? t('head.pick') : t('head.choosing')));
  } else if (S.phase === 'READY') {
    if (S.drawerId === me.id && word) box.append(el('span', 'label', t('head.getReady')), tiles(word, 'known'));
    else box.append(el('span', 'muted', t('head.artistReady')));
  } else if (S.phase === 'REVEAL') {
    box.append(el('span', 'label', t('head.wordWas')), tiles(S.word || '—', 'known'));
  } else if (word) {
    const artist = S.drawerId === me.id;
    box.append(el('span', 'label', artist ? t('head.draw') : t('head.gotIt')), tiles(word, artist ? 'known' : 'won'));
  } else {
    const prev = lastHint.length === S.hint.length ? lastHint : null;
    box.append(tiles(S.hint, '', prev), el('span', 'count', S.hint.split(' ').map(w => w.length).join(' + ')));
  }
  lastHint = S.phase === 'DRAW' ? S.hint : '';
  updateTimer();
}

let lastBeepSec = -1;
function updateTimer() {
  const t = $('#timer');
  if (!deadline || S.phase === 'LOBBY' || S.phase === 'END') {
    t.hidden = true;
    return;
  }
  const left = Math.max(0, deadline - Date.now());
  const sec = Math.ceil(left / 1000);
  // No pressure before the artist starts: the away-guard only shows near its end.
  if (relaxed() && left > GUARD_SHOW_MS) {
    t.hidden = true;
    return;
  }
  const total = relaxed()
    ? GUARD_SHOW_MS
    : S.phase === 'DRAW'
    ? S.drawTime * 1000
    : S.phase === 'CHOOSE'
    ? CHOOSE_MS
    : S.rating
    ? RATE_MS
    : REVEAL_MS;
  t.hidden = false;
  t.querySelector('span').textContent = sec;
  const frac = Math.min(1, left / total);
  t.querySelector('.arc').style.strokeDashoffset = String(119.4 * (1 - frac));
  t.style.setProperty('--frac', frac.toFixed(3));
  t.classList.toggle('low', S.phase === 'DRAW' && sec <= 10);
  if (S.phase === 'DRAW' && sec <= 5 && sec > 0 && sec !== lastBeepSec) {
    lastBeepSec = sec;
    sound.tick();
  }
}

const rows = new Map();
function renderPlayers() {
  const box = $('#players');
  const present = allIds();
  const list = (S.players.length ? S.players : present.filter(id => !S.watchers.includes(id))).concat(
    S.watchers.filter(id => present.includes(id))
  );
  for (const [id, row] of rows) {
    if (!list.includes(id)) {
      row.el.remove();
      rows.delete(id);
    }
  }
  const ranked = list.filter(id => !S.watchers.includes(id)).sort((a, b) => (S.scores[b] || 0) - (S.scores[a] || 0));
  const ownId = ownerId();
  list.forEach(id => {
    let row = rows.get(id);
    if (!row) {
      // Rows are created once and reordered with CSS `order`: moving an iframe
      // in the DOM would reload it.
      row = { el: el('div', 'player') };
      row.rank = el('span', 'rank');
      row.score = el('span', 'score');
      row.badge = el('span', 'badge');
      row.gain = el('span', 'gain');
      row.award = el('button', 'award', '✓');
      row.award.title = t('row.awardTitle');
      row.award.setAttribute('aria-label', t('row.awardAria'));
      row.award.onclick = () => toOwner({ t: 'AWARD', id });
      // room owner: move a player who is away to the watchers
      row.bench = el('button', 'pl-bench', '👁');
      row.bench.type = 'button';
      row.bench.onclick = e => {
        e.stopPropagation();
        sound.unlock();
        askBench(id);
      };
      const info = el('div', 'pinfo');
      const nm = el('div', 'pname');
      nm.append(nameFrame(id));
      const line = el('div', 'pline');
      line.append(row.score, row.gain);
      info.append(nm, line);
      row.el.append(row.rank, avatarFrame(id), info, row.badge, row.award, row.bench);
      box.append(row.el);
      rows.set(id, row);
    }
    const playing = S.phase !== 'LOBBY';
    const watching = S.watchers.includes(id);
    const rank = ranked.indexOf(id);
    row.el.style.order = watching ? 1000 + list.indexOf(id) : playing ? rank : list.indexOf(id);
    row.el.classList.toggle('watching', watching);
    row.rank.textContent = playing && !watching ? `#${rank + 1}` : '';
    row.score.textContent = watching
      ? `${id === ownId ? t('row.hostDot') : ''}${t('row.watching')}`
      : playing
      ? t('pts', { n: S.scores[id] || 0 })
      : id === ownId
      ? t('row.host')
      : t('row.ready');
    row.badge.textContent =
      (inTurn() || S.phase === 'REVEAL') && id === S.drawerId
        ? '✏️'
        : S.guessed.includes(id)
        ? '✅'
        : '';
    row.gain.textContent = S.phase === 'REVEAL' && S.gains[id] ? `+${S.gains[id]}` : '';
    row.el.classList.toggle('me', id === me.id);
    row.el.classList.toggle('drawing', inTurn() && id === S.drawerId);
    row.el.classList.toggle('guessed', S.guessed.includes(id));
    row.award.hidden = !(canDraw() && id !== me.id && !S.guessed.includes(id));
    row.bench.hidden = !(isOwner() && id !== me.id && allIds().includes(id) && !S.watchers.includes(id));
    row.bench.title = t('bench.title');
    row.bench.setAttribute('aria-label', row.bench.title);
  });
}

// a mis-tap would bench someone who is playing, so ask first (Cancel, a tap outside or Esc close it)
function askBench(id) {
  closeAsk();
  const box = el('div', 'ask');
  box.id = 'ask';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  const card = el('div', 'card ask-card');
  const who = el('div', 'ask-who');
  who.append(nameFrame(id, { fontSize: '15px', textAlign: 'center' }));
  const row = el('div', 'ask-row');
  const no = (() => {
    const b = el('button', 'ghost', t('bench.no'));
    b.type = 'button';
    b.onclick = closeAsk;
    return b;
  })();
  const yes = (() => {
    const b = el('button', 'primary', t('bench.yes'));
    b.type = 'button';
    b.onclick = () => {
    closeAsk();
    toOwner({ t: 'BENCH', id });
  };
    return b;
  })();
  row.append(no, yes);
  card.append(el('h2', null, t('bench.ask')), who, el('p', 'muted', t('bench.askText')), row);
  box.append(card);
  box.addEventListener('click', e => e.target === box && closeAsk());
  box.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    closeAsk();
  });
  document.body.append(box);
  no.focus();
}
function closeAsk() {
  const a = document.getElementById('ask');
  if (a) a.remove();
}
let ovKey = '';
let rateKey = ''; // the rate box part of the reveal card, swapped on its own
function renderOverlay() {
  const ov = $('#overlay');
  const mineChoose = S.drawerId === me.id && myChoices && myChoices.turn === S.turn;
  const key = helpOpen ? 'HELP' : {
    // The owner's lobby holds live inputs, so it is only rebuilt when the note changes;
    // counts and the Start button are refreshed in place (refreshLobby).
    LOBBY: isOwner()
      ? `Lo${S.note}`
      : `Lg${JSON.stringify([S.rounds, S.drawTime, S.level, S.lang, S.advance, S.startMode, S.rateArt, S.players.length, S.watchers.length, S.note, S.customMode, S.customCount])}`,
    CHOOSE: `C${S.turn}${S.drawerId === me.id ? (mineChoose ? 'y' : 'n') : 'o'}${isOwner()}`,
    READY: `Y${S.turn}${S.drawerId === me.id ? knownWord() || '-' : 'o'}${isOwner()}`,
    DRAW: '',
    REVEAL: `R${S.turn}${S.waiting}${isOwner()}${S.drawerId === me.id}${S.waiting ? gallery.length : ''}${S.rating}`,
    END: `E${S.turn}${JSON.stringify(S.scores)}${isOwner()}`,
  }[S.phase];
  // ratings only swap the rate box, so the name frames of the scorers never reload
  const rk = S.phase === 'REVEAL' && !helpOpen ? `${JSON.stringify(S.rate)}${myStars()}` : '';
  if (key === ovKey) {
    if (S.phase === 'LOBBY' && isOwner() && !helpOpen) refreshLobby();
    if (rk !== rateKey) {
      rateKey = rk;
      const old = ov.querySelector('.rate-box');
      const nb = old && rateBox();
      if (nb) old.replaceWith(nb);
    }
    return;
  }
  ovKey = key;
  rateKey = rk;
  ov.innerHTML = '';
  ov.hidden = !key;
  // While paused after a drawing, the card docks at the bottom so everyone can see the picture.
  ov.classList.toggle('docked', S.phase === 'REVEAL' && (!!S.waiting || S.rating) && !helpOpen);
  if (!key) return;
  const card = el('div', 'card');
  ov.append(card);
  if (helpOpen) return helpCard(card);
  ({ LOBBY: lobbyCard, CHOOSE: chooseCard, READY: readyCard, REVEAL: revealCard, END: endCard }[S.phase])(card, mineChoose);
  if (S.phase === 'LOBBY' && isOwner()) refreshLobby();
}
$('#help-btn').addEventListener('click', () => setHelp(!helpOpen));
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  window.F4TChangelog.open({ game: 'draw-guess', lang: curLang() });
  window.F4TChangelog.label($('#news-btn'), { game: 'draw-guess', lang: curLang() });
});

const cap = s => s[0].toUpperCase() + s.slice(1);
const packLabel = k => (t(`pack.${k}`) === `pack.${k}` ? cap(k) : t(`pack.${k}`));
function levelLabel(v) {
  return v.startsWith('pack:') ? t('level.theme', { name: packLabel(v.slice(5)) }) : t(`level.${v}`);
}

// ---------------------------------------------------------------- author
// Free4Talk's App Store says apps are made by other developers, so the help card says who.
// The photo comes from F4T's public avatar URL: the avatar iframe (createClientIframe) only
// answers for people in this room. Apps have no way to follow someone, so there is no Follow button.
const AUTHOR = {
  id: 'GMERBHS2CTO9',
  name: 'Quang',
  coffee: 'https://ko-fi.com/quangbm0807',
  coffeeLabel: 'ko-fi.com/quangbm0807',
};
const AUTHOR_AVATAR = `https://browser.free4talk.com/browser/avatar/v1/${AUTHOR.id}`;
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // The app iframe may lack clipboard-write permission: fall back to a selected textarea.
    const ta = el('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
function authorCard() {
  const box = el('div', 'author-card');
  const img = el('img', 'author-av');
  img.src = AUTHOR_AVATAR;
  img.alt = '';
  img.draggable = false;
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => img.replaceWith(el('span', 'author-av', AUTHOR.name[0]));
  const info = el('div', 'author-info');
  info.append(el('span', 'author-k', t('author.k')), el('b', 'author-name notranslate', AUTHOR.name));
  const idRow = el('div', 'author-id');
  idRow.append(el('span', null, 'ID: '), el('code', 'notranslate', AUTHOR.id));
  const copy = el('button', 'author-copy', t('author.copy'));
  copy.type = 'button';
  copy.onclick = async () => {
    const ok = await copyText(AUTHOR.id);
    copy.textContent = ok ? t('author.copied') : AUTHOR.id;
    setTimeout(() => (copy.textContent = t('author.copy')), 1600);
  };
  idRow.append(copy);
  info.append(idRow);
  const fb = window.F4TFeedback && window.F4TFeedback.button({ game: 'Sketch & Guess', lang: curLang() });
  if (fb) info.append(fb);
  if (participants.some(p => p.id === AUTHOR.id)) info.append(el('span', 'author-here', t('author.here')));
  const note = el('div', 'author-note');
  note.append(el('p', 'author-msg', t('author.note')));
  const coffeeRow = el('div', 'author-coffee');
  const coffeeLink = el('span', 'author-coffee-link');
  coffeeLink.append(el('span', null, '☕'));
  const link = el('a', 'author-link notranslate', AUTHOR.coffeeLabel);
  link.href = AUTHOR.coffee;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const copyLink = el('button', 'author-copy', t('author.copyLink'));
  copyLink.type = 'button';
  const doCopyLink = async () => {
    const ok = await copyText(AUTHOR.coffee);
    copyLink.textContent = ok ? t('author.copied') : AUTHOR.coffeeLabel;
    setTimeout(() => (copyLink.textContent = t('author.copyLink')), 1600);
  };
  copyLink.onclick = doCopyLink;
  // Open Ko-fi in a new tab. Free4Talk's app iframe has no allow-popups, so there the
  // browser refuses the tab (window.open returns null): copy the link instead.
  link.onclick = e => {
    e.preventDefault();
    let w = null;
    try {
      w = window.open(AUTHOR.coffee, '_blank');
    } catch (err) {
      w = null;
    }
    if (w) w.opener = null;
    else doCopyLink();
  };
  coffeeLink.append(link);
  coffeeRow.append(coffeeLink, copyLink);
  note.append(coffeeRow);
  box.append(img, info, note);
  return box;
}

// ---------------------------------------------------------------- help
let helpOpen = false;
function setHelp(on) {
  helpOpen = on;
  ovKey = null;
  renderOverlay();
}
function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, t('help.title')));
  const list = el('dl', 'rules');
  ['draw', 'guess', 'points', 'rounds'].forEach(k =>
    list.append(el('dt', null, t(`help.${k}.k`)), el('dd', null, t(`help.${k}.v`)))
  );
  card.append(list, authorCard());
  const ok = el('button', 'primary', t('help.ok'));
  ok.type = 'button';
  ok.onclick = () => setHelp(false);
  card.append(ok);
}

function lobbyCard(card) {
  card.classList.add('lobby');
  card.append(
    el('div', 'logo', '✏️'),
    el('h1', null, t('lobby.title')),
    el('p', 'lead', t('lobby.lead'))
  );
  if (isOwner()) ownerSettings(card);
  else guestSettings(card);
  if (S.note) card.append(el('p', 'note', t(S.note)));
  if (isOwner()) {
    const btn = el('button', 'primary', t('lobby.start'));
    btn.id = 'start-btn';
    btn.onclick = () => {
      sound.unlock();
      startGame();
    };
    card.append(btn);
  } else {
    card.append(el('p', 'muted', t('lobby.waitStart')));
  }
}

function guestSettings(card) {
  const grid = el('div', 'settings');
  [
    [t('set.rounds'), String(S.rounds)],
    [t('set.drawTime'), `${S.drawTime}s`],
    [t('set.wordLang'), LANGS[S.lang] || LANGS.en],
    [t('set.words'), levelLabel(S.level)],
    [t('set.timerStarts'), t(START_MODES[S.startMode] || START_MODES.button)],
    [t('set.after'), t(ADVANCE[S.advance] || ADVANCE.turn)],
    [t('set.rate'), t(S.rateArt ? 'opt.rate.on' : 'opt.rate.off')],
  ].forEach(([label, value]) => {
    const f = el('div', 'field');
    f.append(el('span', null, label), el('b', null, value));
    grid.append(f);
  });
  card.append(grid);
  if (S.customMode !== 'off' && S.customCount) {
    card.append(
      el(
        'p',
        'custom-info',
        S.customMode === 'only'
          ? t('info.customOnly', { n: S.customCount })
          : t('info.customMix', { n: S.customCount })
      )
    );
  }
}

function ownerSettings(card) {
  const commit = () => {
    saveSettings();
    push();
  };
  const grid = el('div', 'settings');

  // Rounds
  const rounds = el('label', 'field');
  const rSel = el('select');
  for (let i = 1; i <= MAX_ROUNDS; i++) {
    const o = el('option', null, String(i));
    o.value = i;
    o.selected = i === S.rounds;
    rSel.append(o);
  }
  rSel.onchange = () => {
    S.rounds = Number(rSel.value);
    commit();
  };
  rounds.append(el('span', null, t('set.rounds')), rSel);

  // Draw time: presets + validated custom value
  const time = el('div', 'field');
  const tLabel = el('label', null);
  const tSel = el('select');
  tSel.id = 'time-select';
  TIMES.forEach(v => {
    const o = el('option', null, `${v}s`);
    o.value = v;
    tSel.append(o);
  });
  const customOpt = el('option', null, t('set.custom'));
  customOpt.value = 'custom';
  tSel.append(customOpt);
  const isPreset = TIMES.includes(S.drawTime);
  tSel.value = isPreset ? String(S.drawTime) : 'custom';
  const tWrap = el('div', 'custom-time');
  tWrap.hidden = isPreset;
  const tInput = el('input');
  tInput.id = 'time-input';
  tInput.type = 'number';
  tInput.min = TIME_MIN;
  tInput.max = TIME_MAX;
  tInput.step = 1;
  tInput.inputMode = 'numeric';
  tInput.value = S.drawTime;
  tInput.setAttribute('aria-label', t('set.customAria', { min: TIME_MIN, max: TIME_MAX }));
  const tErr = el('span', 'field-error');
  tErr.id = 'time-error';
  tErr.setAttribute('role', 'alert');
  const applyTime = () => {
    const v = validTime(tInput.value);
    tInput.classList.toggle('invalid', !v);
    tErr.textContent = v ? '' : t('set.timeErr', { min: TIME_MIN, max: TIME_MAX });
    if (v && v !== S.drawTime) {
      S.drawTime = v;
      commit();
    }
  };
  tInput.oninput = applyTime;
  tInput.onkeydown = e => {
    if (e.key === 'Enter') applyTime();
  };
  tSel.onchange = () => {
    const custom = tSel.value === 'custom';
    tWrap.hidden = !custom;
    if (custom) {
      tInput.value = S.drawTime;
      tInput.focus();
      applyTime();
    } else {
      tErr.textContent = '';
      tInput.classList.remove('invalid');
      S.drawTime = Number(tSel.value);
      commit();
    }
  };
  tWrap.append(tInput, el('span', 'unit', t('set.sec')));
  tLabel.append(el('span', null, t('set.drawTime')), tSel);
  time.append(tLabel, tWrap, tErr);

  // Word list: levels + themed packs
  const words = el('label', 'field');
  const wSel = el('select');
  wSel.id = 'words-select';
  const g1 = el('optgroup');
  g1.label = t('set.level');
  LEVELS.forEach(v => {
    const o = el('option', null, t(`level.${v}`));
    o.value = v;
    g1.append(o);
  });
  const g2 = el('optgroup');
  g2.label = t('set.theme');
  Object.keys(wordLists().P).forEach(k => {
    const o = el('option', null, packLabel(k));
    o.value = `pack:${k}`;
    g2.append(o);
  });
  wSel.append(g1, g2);
  wSel.value = S.level;
  wSel.onchange = () => {
    S.level = wSel.value;
    commit();
  };
  words.append(el('span', null, t('set.words')), wSel);

  const lang = el('label', 'field');
  const lSel = el('select');
  lSel.id = 'lang-select';
  Object.entries(LANGS).forEach(([v, t]) => {
    const o = el('option', null, t);
    o.value = v;
    lSel.append(o);
  });
  lSel.value = S.lang;
  lSel.onchange = () => {
    S.lang = lSel.value;
    if (S.level.startsWith('pack:') && !wordLists().P[S.level.slice(5)]) S.level = 'easy';
    commit();
    ovKey = ''; // rebuild: the theme list depends on the language
    render();
  };
  lang.append(el('span', null, t('set.wordLang')), lSel);

  const adv = el('label', 'field');
  const aSel = el('select');
  aSel.id = 'advance-select';
  Object.entries(ADVANCE).forEach(([v, key]) => {
    const o = el('option', null, t(key));
    o.value = v;
    aSel.append(o);
  });
  aSel.value = S.advance;
  aSel.onchange = () => {
    S.advance = aSel.value;
    commit();
  };
  adv.append(el('span', null, t('set.after')), aSel);

  const st = el('label', 'field');
  const sSel = el('select');
  sSel.id = 'start-select';
  Object.entries(START_MODES).forEach(([v, key]) => {
    const o = el('option', null, t(key));
    o.value = v;
    sSel.append(o);
  });
  sSel.value = S.startMode;
  sSel.onchange = () => {
    S.startMode = sSel.value;
    commit();
  };
  st.append(el('span', null, t('set.timerStarts')), sSel);

  const rate = el('label', 'field');
  const rtSel = el('select');
  rtSel.id = 'rate-select';
  [
    ['on', t('opt.rate.on')],
    ['off', t('opt.rate.off')],
  ].forEach(([v, label]) => {
    const o = el('option', null, label);
    o.value = v;
    rtSel.append(o);
  });
  rtSel.value = S.rateArt ? 'on' : 'off';
  rtSel.onchange = () => {
    S.rateArt = rtSel.value === 'on';
    commit();
  };
  rate.append(el('span', null, t('set.rate')), rtSel);

  grid.append(rounds, time, lang, words, st, adv, rate);
  card.append(grid);

  // Custom words (owner-private)
  const box = el('div', 'custom-words');
  const head = el('label', 'field inline');
  const mSel = el('select');
  mSel.id = 'custom-mode';
  Object.entries(CUSTOM_MODES).forEach(([v, key]) => {
    const o = el('option', null, t(key));
    o.value = v;
    mSel.append(o);
  });
  mSel.value = S.customMode;
  head.append(el('span', null, t('set.ownWords')), mSel);
  const ta = el('textarea');
  ta.id = 'custom-text';
  ta.rows = 3;
  ta.maxLength = 20000;
  ta.placeholder = t('set.ownPlaceholder');
  ta.value = O.customText;
  ta.setAttribute('aria-label', t('set.ownAria'));
  ta.setAttribute('aria-describedby', 'custom-status');
  const status = el('div', 'custom-status');
  status.id = 'custom-status';
  status.setAttribute('aria-live', 'polite');
  const body = el('div', 'custom-body');
  body.id = 'custom-body';
  body.hidden = S.customMode === 'off';
  body.append(ta, status);
  let timer = 0;
  ta.oninput = () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      setCustomText(ta.value);
      commit(); // only the count goes into STATE
    }, 250);
  };
  mSel.onchange = () => {
    S.customMode = mSel.value;
    body.hidden = S.customMode === 'off';
    commit();
    if (!body.hidden) ta.focus();
  };
  box.append(head, body);
  card.append(box);
}

// Updates the owner's lobby without rebuilding it (keeps focus and typing).
function refreshLobby() {
  const btn = document.getElementById('start-btn');
  if (!btn) return;
  const status = document.getElementById('custom-status');
  if (status) {
    status.innerHTML = '';
    const n = O.custom.length;
    const ok = el(
      'span',
      n ? 'ok' : 'muted',
      n ? t(n === 1 ? 'custom.ready1' : 'custom.readyN', { n }) : t('custom.none')
    );
    status.append(ok);
    if (S.customMode === 'only' && n < CUSTOM_MIN_ONLY) {
      status.append(el('span', 'warn', t('custom.needMin', { n: CUSTOM_MIN_ONLY })));
    }
    if (O.overflow) status.append(el('span', 'warn', t('custom.overflow', { n: CUSTOM_MAX })));
    if (O.rejected.length) {
      const shown = O.rejected.slice(0, 8).map(w => (w.length > 26 ? `${w.slice(0, 25)}…` : w));
      const more = O.rejected.length > 8 ? t('custom.more', { n: O.rejected.length - 8 }) : '';
      status.append(
        el(
          'div',
          'rejected',
          t('custom.skipped', { n: O.rejected.length, list: shown.join(', ') + more })
        )
      );
    }
  }
  btn.disabled = !canStart();
  btn.textContent =
    S.players.length < 2
      ? t('start.needPlayers') + (S.watchers.length ? t('start.watching', { n: S.watchers.length }) : '')
      : !customReady()
      ? t('start.needWords', { n: CUSTOM_MIN_ONLY })
      : t('lobby.start');
}

function chooseCard(card, mine) {
  if (S.drawerId === me.id) {
    card.append(el('h2', null, t('choose.title')));
    const row = el('div', 'choices');
    (mine ? myChoices.words : []).forEach((w, i) => {
      const b = el('button', 'choice', w);
      b.onclick = () => {
        sound.unlock();
        toOwner({ t: 'PICK', i });
      };
      row.append(b);
    });
    card.append(
      row,
      el(
        'p',
        'muted',
        t('choose.auto')
      )
    );
  } else {
    waitingFor(card, t('choose.waiting'));
  }
}

function waitingFor(card, text) {
  const who = el('div', 'who');
  who.append(avatarFrame(S.drawerId, 56));
  const nm = el('div', 'pname big');
  nm.append(nameFrame(S.drawerId, { fontSize: '18px', textAlign: 'center' }));
  card.append(who, nm, el('p', 'muted', text));
  if (isOwner()) {
    const skip = el('button', 'ghost', t('skip'));
    skip.id = 'skip-btn';
    skip.onclick = () => toOwner({ t: 'SKIP' });
    card.append(skip);
  }
}

function readyCard(card) {
  if (S.drawerId !== me.id) {
    waitingFor(card, t('ready.waiting'));
    return;
  }
  card.append(el('p', 'muted', t('ready.yourWord')), el('h2', 'reveal', knownWord() || '…'));
  const go = el('button', 'primary', t('ready.start'));
  go.id = 'ready-btn';
  go.onclick = () => {
    sound.unlock();
    go.disabled = true;
    toOwner({ t: 'START' });
  };
  card.append(go, el('p', 'muted', t('ready.hint', { s: S.drawTime })));
}

const myStars = () =>
  myRate && myRate.turn === S.turn && myRate.game === S.game ? myRate.stars : 0;
const iRate = () => S.players.includes(me.id) && !S.watchers.includes(me.id) && me.id !== S.drawerId;

function rateBox() {
  const box = el('div', 'rate-box');
  if (S.rating) {
    const artist = S.drawerId === me.id;
    if (iRate()) {
      const mine = myStars();
      box.append(el('span', 'rate-label', mine ? t('rate.thanks', { n: mine }) : t('rate.title')));
      const stars = el('div', 'stars');
      stars.setAttribute('role', 'group');
      stars.setAttribute('aria-label', t('rate.title'));
      for (let n = 1; n <= 5; n++) {
        const b = el('button', `star${n <= mine ? ' on' : ''}`, '★');
        b.type = 'button';
        b.title = t('rate.aria', { n });
        b.setAttribute('aria-label', b.title);
        b.onclick = () => {
          sound.unlock();
          sound.ding();
          myRate = { game: S.game, turn: S.turn, stars: n };
          toOwner({ t: 'RATE', turn: S.turn, stars: n });
          rateKey = '-';
          renderOverlay();
        };
        stars.append(b);
      }
      box.append(stars);
    } else {
      box.append(el('span', 'rate-label', artist ? t('rate.artist') : t('rate.watch')));
    }
    if (S.rate) box.append(el('span', 'rate-count', t('rate.count', { n: S.rate.n, m: S.rate.m })));
  } else if (S.rate && S.rate.avg != null) {
    box.append(
      el('span', 'rate-result', S.rate.n ? t('rate.result', { avg: S.rate.avg, n: S.rate.n, pts: S.rate.pts }) : t('rate.none'))
    );
  } else return null;
  return box;
}

function revealCard(card) {
  card.append(el('p', 'muted', S.word ? t('reveal.wordWas') : t('reveal.skipped')));
  if (S.word) card.append(el('h2', 'reveal', S.word));
  const rb = rateBox();
  if (rb) card.append(rb);
  const gains = Object.entries(S.gains).sort((a, b) => b[1] - a[1]);
  if (!gains.length) {
    card.append(el('p', 'muted', t('reveal.nobody')));
  } else {
    const list = el('div', 'gains');
    gains.forEach(([id, pts]) => {
      const r = el('div', 'gain-row');
      const nm = el('div', 'pname');
      nm.append(nameFrame(id));
      r.append(nm, el('b', null, `+${pts}`));
      list.append(r);
    });
    card.append(list);
  }
  if (!S.waiting) return;
  card.classList.add('docked-card');
  const label = S.waiting === 'round' ? t('reveal.nextRound', { n: S.round + 1 }) : t('reveal.next');
  const artist = S.drawerId === me.id;
  card.append(
    el(
      'p',
      'talk',
      artist ? t('reveal.talkArtist') : t('reveal.talk')
    )
  );
  const row = el('div', 'btn-row');
  if (artist || isOwner()) {
    const next = el('button', 'primary', label);
    next.id = 'next-btn';
    next.onclick = () => {
      sound.unlock();
      next.disabled = true;
      toOwner({ t: 'NEXT' });
    };
    row.append(next);
  }
  row.append(galleryButton('ghost'));
  card.append(row);
}

function endCard(card) {
  card.append(el('h2', null, t('end.title')));
  const ranked = [...S.players].sort((a, b) => (S.scores[b] || 0) - (S.scores[a] || 0));
  const podium = el('div', 'podium');
  ['🥇', '🥈', '🥉'].forEach((medal, i) => {
    const id = ranked[i];
    if (!id) return;
    const p = el('div', `place p${i + 1}`);
    const nm = el('div', 'pname');
    nm.append(nameFrame(id, { textAlign: 'center' }));
    p.append(el('div', 'medal', medal), avatarFrame(id, 48), nm, el('b', null, t('pts', { n: S.scores[id] || 0 })));
    podium.append(p);
  });
  card.append(podium);
  const best = Object.entries(S.art || {})
    .filter(([id, a]) => a.n > 0 && S.players.includes(id))
    .map(([id, a]) => ({ id, avg: a.sum / a.n, n: a.n }))
    .sort((a, b) => b.avg - a.avg || b.n - a.n)[0];
  if (best) {
    const row = el('div', 'best-artist');
    const nm = el('div', 'pname');
    nm.append(nameFrame(best.id, { fontSize: '14px' }));
    row.append(
      el('span', 'ba-label', t('end.bestArtist')),
      avatarFrame(best.id, 28),
      nm,
      el('b', null, t('end.bestArtistVal', { avg: (Math.round(best.avg * 10) / 10).toString(), n: best.n }))
    );
    card.append(row);
  }
  if (gallery.some(g => g.game === S.game)) card.append(galleryButton('ghost gallery-end'));
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: 'Sketch & Guess', lang: curLang() });
  if (rate) card.append(rate);
  if (isOwner()) {
    const again = el('button', 'primary', t('end.again'));
    again.disabled = S.players.length < 2;
    again.onclick = startGame;
    const lobby = el('button', 'ghost', t('end.lobby'));
    lobby.onclick = () => toLobby('');
    const row = el('div', 'btn-row');
    row.append(again, lobby);
    card.append(row);
  } else {
    card.append(el('p', 'muted', t('end.wait')));
  }
}

function renderInput() {
  const input = $('#guess');
  const artist = inTurn() && S.drawerId === me.id;
  input.disabled = artist;
  input.placeholder = artist
    ? t('input.artist')
    : S.watchers.includes(me.id)
    ? t('input.watching')
    : S.phase === 'DRAW' && S.guessed.includes(me.id)
    ? t('input.secret')
    : S.phase === 'DRAW'
    ? t('input.guess')
    : t('input.chat');
}

// ---------------------------------------------------------------- chat
function addChat(d) {
  const log = $('#log');
  const line = el('div', `line ${d.k}`);
  if (d.from) {
    const nm = el('span', 'who');
    nm.append(nameFrame(d.from, { fontSize: '13px' }));
    line.append(nm);
  }
  if (d.k === 'correct') {
    line.append(el('span', 'txt', t('chat.correct')));
    if (d.from === me.id) {
      sound.win();
      confetti(70);
    } else sound.ding();
  } else if (d.k === 'close') {
    line.append(el('span', 'txt', t('chat.close', { text: d.text })));
  } else if (d.key) {
    line.append(el('span', 'txt', t(String(d.key), d.p || {})));
  } else {
    line.append(el('span', 'txt', String(d.text || '')));
  }
  const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  log.append(line);
  while (log.children.length > 60) log.firstChild.remove();
  if (stick) log.scrollTop = log.scrollHeight;
}

function sendGuess() {
  sound.unlock();
  const input = $('#guess');
  const text = input.value.trim();
  if (!text || input.disabled) return;
  input.value = '';
  toOwner({ t: 'GUESS', text });
}
$('#send').addEventListener('click', sendGuess);
$('#guess').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.isComposing) {
    e.preventDefault();
    sendGuess();
  }
});

// ---------------------------------------------------------------- gallery (local only)
// Every client already has the finished drawing, so each one keeps its own copy:
// nothing extra goes over the network.
const gallery = []; // { game, turn, round, drawerId, word, src }
const GALLERY_MAX = 60;
let turnInfo = { game: 0, turn: -1, round: 0, drawerId: '', word: '' };
function captureDrawing() {
  const t = turnInfo;
  if (t.turn < 0 || !t.drawerId || !ops.length) return;
  if (gallery.some(g => g.game === t.game && g.turn === t.turn)) return;
  const c = document.createElement('canvas');
  c.width = W / 2;
  c.height = H / 2;
  c.getContext('2d').drawImage(base, 0, 0, c.width, c.height);
  let src = c.toDataURL('image/webp', 0.85);
  if (!src.startsWith('data:image/webp')) src = c.toDataURL('image/png');
  gallery.push({ ...t, src });
  while (gallery.length > GALLERY_MAX) gallery.shift();
  updateGalleryBtn();
}
const galleryGame = () => (gallery.length ? gallery[gallery.length - 1].game : 0);
function galleryButton(cls) {
  const n = gallery.filter(g => g.game === galleryGame()).length;
  const b = el('button', cls, t('gal.btn', { n }));
  b.disabled = !n;
  b.onclick = openGallery;
  return b;
}
function updateGalleryBtn() {
  const n = gallery.filter(g => g.game === galleryGame()).length;
  const b = $('#gallery-btn');
  b.textContent = t('gal.header', { n });
  b.hidden = !n;
  b.title = t('gal.headerTitle', { n });
}
function openGallery() {
  const box = $('#gallery');
  box.innerHTML = '';
  const card = el('div', 'card gallery-card');
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-label', t('gal.title'));
  const head = el('div', 'gallery-head');
  const close = el('button', 'ghost', t('gal.close'));
  close.onclick = closeGallery;
  head.append(el('h2', null, t('gal.title')), close);
  const big = el('div', 'gallery-big');
  big.hidden = true;
  const bigImg = el('img');
  bigImg.alt = '';
  const bigCap = el('p', 'muted');
  big.append(bigImg, bigCap);
  big.onclick = () => (big.hidden = true);
  const items = gallery.filter(g => g.game === galleryGame());
  const rounds = [...new Set(items.map(g => g.round))];
  const grid = el('div', 'gallery-grid');
  rounds.forEach(r => {
    grid.append(el('h3', 'gallery-round', t('gal.round', { n: r })));
    items
      .filter(g => g.round === r)
      .forEach(g => {
        const fig = el('figure', 'shot');
        const btn = el('button', 'shot-img');
        btn.title = t('gal.bigger');
        const img = el('img');
        img.src = g.src;
        img.alt = g.word ? t('gal.alt', { word: g.word }) : t('gal.altNone');
        btn.append(img);
        btn.onclick = () => {
          bigImg.src = g.src;
          bigImg.alt = img.alt;
          bigCap.textContent = g.word ? t('gal.cap', { word: g.word, n: g.round }) : t('gal.round', { n: g.round });
          big.hidden = false;
        };
        const cap = el('figcaption');
        const nm = el('div', 'pname');
        nm.append(nameFrame(g.drawerId, { fontSize: '13px' }));
        cap.append(nm, el('b', null, g.word || '?'));
        fig.append(btn, cap);
        grid.append(fig);
      });
  });
  card.append(head, grid, big);
  box.append(card);
  box.hidden = false;
  close.focus();
}
function closeGallery() {
  const box = $('#gallery');
  box.hidden = true;
  box.innerHTML = '';
}
$('#gallery-btn').addEventListener('click', openGallery);
$('#gallery').addEventListener('click', e => {
  if (e.target.id === 'gallery') closeGallery();
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !$('#gallery').hidden) closeGallery();
});

// ---------------------------------------------------------------- play / watch (each player)
let wantWatch = (() => {
  try {
    return localStorage.getItem('sg-watch') === '1';
  } catch (err) {
    return false;
  }
})();
function renderWatchBtn() {
  const b = $('#watch-btn');
  const on = S.watchers.includes(me.id);
  b.textContent = on ? t('watch.play') : t('watch.watch');
  b.title = on ? t('watch.playTitle') : t('watch.watchTitle');
  b.classList.toggle('on', on);
}
$('#watch-btn').addEventListener('click', () => {
  wantWatch = !S.watchers.includes(me.id);
  try {
    localStorage.setItem('sg-watch', wantWatch ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
  sound.unlock();
  if (isOwner()) setWatch(me.id, wantWatch);
  else toOwner({ t: 'SEAT', watch: wantWatch });
});

// ---------------------------------------------------------------- language button (each player)
let renderedLang = '';
// background music (CC0, see assets/music/CREDITS.md) and the volume panel
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.14 } }) : null;
if (music) music.play('theme');
const audioCtl = window.F4TAudio ? window.F4TAudio.button($('#sound-btn'), { lang: () => curLang() }) : null;

function applyLangChrome() {
  document.documentElement.lang = curLang();
  if (audioCtl) audioCtl.refresh();
  const lb = $('#lang-btn');
  lb.textContent = t('lang.btn');
  lb.title = t('lang.title');
  lb.setAttribute('aria-label', lb.title);
  const hb = $('#help-btn');
  hb.title = t('help.btn');
  hb.setAttribute('aria-label', hb.title);
  $('#send').textContent = t('send');
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: 'draw-guess', lang: curLang() });
  $('#players').setAttribute('aria-label', t('aria.players'));
  $('#chat').setAttribute('aria-label', t('aria.chat'));
  $('#timer').setAttribute('aria-label', t('aria.timer'));
}
// Re-labels everything built once (tools, buttons, open cards) when the language changes.
function checkLang() {
  if (renderedLang === curLang()) return;
  renderedLang = curLang();
  applyLangChrome();
  ovKey = '';
  if (canDraw()) buildTools();
  updateGalleryBtn();
  if (!$('#gallery').hidden) closeGallery();
}
$('#lang-btn').addEventListener('click', () => {
  uiLang = curLang() === 'vi' ? 'en' : 'vi';
  try {
    localStorage.setItem('sg-ui-lang', uiLang);
  } catch (err) {
    /* storage blocked */
  }
  render();
});

// ---------------------------------------------------------------- theme
// Pixel is the only style (the clean theme was removed).
function applyTheme() {
  document.documentElement.dataset.theme = 'pixel';
  requestAnimationFrame(updateCursor);
}
applyTheme();

// ---------------------------------------------------------------- confetti
const CONFETTI = ['#ffd23f', '#2f8cff', '#34c98b', '#ff5d6c', '#4fc3f7', '#ff9f43'];
function confetti(n) {
  if (displayMode === 'MINIMIZED' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = el('div', 'confetti');
  for (let i = 0; i < n; i++) {
    const p = el('i');
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = CONFETTI[i % CONFETTI.length];
    p.style.setProperty('--dx', `${Math.round(Math.random() * 240 - 120)}px`);
    p.style.setProperty('--r', `${Math.round(Math.random() * 900 - 450)}deg`);
    p.style.animationDuration = `${(1.6 + Math.random() * 1.4).toFixed(2)}s`;
    p.style.animationDelay = `${(Math.random() * 0.35).toFixed(2)}s`;
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3600);
}

// ---------------------------------------------------------------- sound (muted while minimized)
const sound = (() => {
  let ctx = null;
  const play = (freqs, dur = 0.1, type = 'sine', vol = 0.07) => {
    vol *= window.F4TAudio ? window.F4TAudio.sfx : 1; // the Effects slider
    if (displayMode === 'MINIMIZED' || !ctx || vol <= 0) return;
    let t = ctx.currentTime;
    freqs.forEach(f => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur);
      t += dur * 0.85;
    });
  };
  return {
    unlock() {
      try {
        ctx = ctx || new AudioContext();
        if (ctx.state === 'suspended' && displayMode !== 'MINIMIZED') ctx.resume();
      } catch (err) {
        ctx = null;
      }
    },
    mute(on) {
      if (!ctx) return;
      if (on) ctx.suspend();
      else ctx.resume();
    },
    win: () => play([660, 880, 1320], 0.12, 'triangle'),
    ding: () => play([988], 0.12, 'triangle', 0.05),
    turn: () => play([523, 784], 0.14, 'sine'),
    reveal: () => play([440, 330], 0.16, 'sine', 0.05),
    end: () => play([523, 659, 784, 1046], 0.14, 'triangle'),
    tick: () => play([1200], 0.05, 'square', 0.025),
  };
})();
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });

// ---------------------------------------------------------------- layout
function fitBoard() {
  const stage = $('#stage');
  const w = stage.clientWidth;
  const h = stage.clientHeight;
  const bw = Math.max(120, Math.floor(Math.min(w, (h * W) / H)));
  const board = $('#board');
  board.style.width = `${bw}px`;
  board.style.height = `${Math.floor((bw * H) / W)}px`;
  updateCursor();
}
new ResizeObserver(fitBoard).observe($('#stage'));

setInterval(() => {
  ownerTick();
  updateTimer();
}, 200);

// ---------------------------------------------------------------- Free4Talk events
window.addEventListener('free4talk:me', e => {
  me = { id: String(e.detail.data.id), role: e.detail.data.role };
  render();
});

window.addEventListener('free4talk:participant-list', e => {
  participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (started && isOwner()) ownerPlayers();
  else render();
});

window.addEventListener('free4talk:display-mode', e => {
  displayMode = e.detail.data;
  sound.mute(displayMode === 'MINIMIZED');
  if (music) music.mute(displayMode === 'MINIMIZED');
  render();
});

window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (isOwner()) onOwner(from, data);
  onClient(from, data);
});

window.addEventListener('free4talk:ready', () => {
  started = true;
  if (isOwner()) {
    loadSettings();
    loadUsed();
    ovKey = ''; // rebuild the lobby with the restored settings
    if (wantWatch) S.watchers = [me.id];
    ownerPlayers();
  }
  else toOwner({ t: 'HELLO', watch: wantWatch });
  render();
});

redrawBase();
render();
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '10px' } });
f4t.sendReady();

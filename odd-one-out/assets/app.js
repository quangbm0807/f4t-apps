// Odd One Out — a Free4Talk External App (social deduction, voice first).
// Everyone gets the same secret word except the odd one(s), who get a related
// word (or no word). Players take turns giving one spoken clue, discuss, vote.
// The OWNER's browser runs the game: it alone knows every word and role, and it
// broadcasts a public STATE that never contains them until the game ends.

const f4t = window.Free4Talk();
const $ = s => document.querySelector(s);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
const shuffle = a => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

const WORD_MS = 15000;
const RESULT_MS = 7000;
const SKIP = '-'; // a vote for nobody
const LAST_MS = 25000;
const MIN_PLAYERS = 3;
const CLUE_TIMES = [15, 20, 30, 45, 60];
const DISCUSS_TIMES = [0, 30, 45, 60, 90, 120];
const VOTE_TIMES = [20, 30, 45, 60];
const CLUE_ROUNDS = [1, 2, 3];
const MAX_CUSTOM = 200;
const WORD_LANGS = { en: 'English', vi: 'Tiếng Việt' }; // language of the built-in pairs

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
function send(to, data) {
  const list = [].concat(to).filter(id => id && id !== me.id);
  if (list.length) f4t.sendTcpMessage(list, data);
}
const broadcast = data => send(allIds(), data);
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

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | WORD | CLUE | DISCUSS | VOTE | DEFENSE | RESULT | LAST | END
  game: 0,
  round: 0,
  roster: [], // players in the current game
  alive: [],
  order: [],
  turn: 0,
  clueRound: 1,
  speakerId: '',
  clues: [], // { id, text, round }
  voted: [],
  votes: null, // { voter: target } — public only in RESULT
  ready: [], // WORD: "got my word"; DISCUSS: "ready to vote"
  tie: [], // players tied in the last vote
  candidates: [], // re-vote: only these can be voted for
  revote: false,
  out: [], // { id, role: 'odd' | 'civ', round }
  lastOut: null, // { id, role } | null (tie)
  lastId: '',
  oddCount: 1,
  scores: {},
  end: null, // { winner, civ, odd, oddIds, guess, stolen, reason }
  note: '',
  watchers: [], // ids who chose to only watch
  settings: {
    clueTime: 30,
    discussTime: 45,
    voteTime: 30,
    clueRounds: 1,
    mode: 'similar', // similar | blank
    pack: 'all',
    words: 'en', // en | vi: language of the built-in pairs
    customMode: 'off', // off | mix | only
    customCount: 0,
  },
};
let deadline = 0;
let myWord = null; // { game, word, blank }
let myVote = '';
let curGame = -1;
let prevPhase = '';

const amAlive = () => S.alive.includes(me.id);
const playerIds = () => allIds().filter(id => !S.watchers.includes(id));
let wantWatch = (() => {
  try {
    return localStorage.getItem('ooo-watch') === '1';
  } catch (err) {
    return false;
  }
})();
function setWantWatch(on) {
  wantWatch = on;
  try {
    localStorage.setItem('ooo-watch', on ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
  sound.click();
  toOwner({ t: 'SEAT', watch: on });
  barKey = '';
  render();
}
const inGame = () => !['LOBBY', 'END'].includes(S.phase);
const seatIds = () => (inGame() || S.phase === 'END' ? S.roster : allIds());

function applyState(s, rem) {
  if (!s || typeof s !== 'object') return;
  S = s;
  if (S.game !== curGame) {
    curGame = S.game;
    myVote = '';
  }
  if (S.phase !== 'VOTE') myVote = '';
  deadline = rem ? Date.now() + rem : 0;
  if (S.phase !== prevPhase) {
    onPhaseChange(prevPhase, S.phase);
    prevPhase = S.phase;
  }
  speakerPing();
  render();
}

// ---------------------------------------------------------------- owner (game server)
const O = {
  civ: '',
  odd: '',
  oddIds: [],
  votes: {},
  endsAt: 0,
  custom: [],
  customText: '',
  used: new Set(),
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
  if (inGame() && S.roster.includes(id)) send(id, { t: 'YOUR', ...wordFor(id) });
}

// Log lines travel as a key + params, so each player reads them in their own language.
const logAll = (key, p = {}, kind = 'sys') => deliverAll({ t: 'LOG', key, p, kind });

function wordFor(id) {
  const odd = O.oddIds.includes(id);
  const blank = odd && S.settings.mode === 'blank';
  return { game: S.game, word: blank ? '' : odd ? O.odd : O.civ, blank };
}

// persistence (host only)
function saveOwner() {
  try {
    localStorage.setItem(
      'ooo-settings',
      JSON.stringify({ ...S.settings, customCount: undefined, customText: O.customText })
    );
    localStorage.setItem('ooo-used', JSON.stringify([...O.used].slice(-3000)));
  } catch (err) {
    /* storage blocked */
  }
}
function loadOwner() {
  S.settings.words = lang === 'vi' ? 'vi' : 'en';
  try {
    const v = JSON.parse(localStorage.getItem('ooo-settings') || 'null');
    if (v) {
      const st = S.settings;
      if (CLUE_TIMES.includes(v.clueTime)) st.clueTime = v.clueTime;
      if (DISCUSS_TIMES.includes(v.discussTime)) st.discussTime = v.discussTime;
      if (VOTE_TIMES.includes(v.voteTime)) st.voteTime = v.voteTime;
      if (CLUE_ROUNDS.includes(v.clueRounds)) st.clueRounds = v.clueRounds;
      if (['similar', 'blank'].includes(v.mode)) st.mode = v.mode;
      if (WORD_LANGS[v.words]) st.words = v.words;
      if (typeof v.pack === 'string' && (v.pack === 'all' || wordPacks().some(x => x.id === v.pack))) st.pack = v.pack;
      if (['off', 'mix', 'only'].includes(v.customMode)) st.customMode = v.customMode;
      setCustomText(String(v.customText || ''));
    }
    const used = JSON.parse(localStorage.getItem('ooo-used') || '[]');
    if (Array.isArray(used)) used.forEach(k => O.used.add(String(k)));
  } catch (err) {
    /* ignore */
  }
}

// custom pairs: one per line, "word a / word b" (also | , ;)
const WORD_RE = /^[\p{L}][\p{L}' -]{0,22}[\p{L}]$/u;
function parseCustom(text) {
  const valid = [];
  const rejected = [];
  const seen = new Set();
  String(text)
    .split(/\n+/)
    .map(l => l.trim())
    .filter(Boolean)
    .forEach(line => {
      const parts = line.split(/\s*[/|,;]\s*/).map(w => w.toLowerCase().replace(/\s+/g, ' ').trim());
      const [a, b] = parts;
      const ok = parts.length === 2 && WORD_RE.test(a) && WORD_RE.test(b) && norm(a) !== norm(b);
      const key = ok ? [a, b].sort().join('|') : '';
      if (!ok) rejected.push(line);
      else if (!seen.has(key) && valid.length < MAX_CUSTOM) {
        seen.add(key);
        valid.push([a, b]);
      }
    });
  return { valid, rejected };
}
function setCustomText(text) {
  O.customText = text;
  O.custom = parseCustom(text).valid;
  S.settings.customCount = O.custom.length;
}

const pairKey = p => [...p].map(norm).sort().join('|');
const wordPacks = () => (S.settings.words === 'vi' ? window.PAIR_PACKS_VI : window.PAIR_PACKS) || [];
function pickPair() {
  const packs = wordPacks();
  const st = S.settings;
  let pool =
    st.pack === 'all'
      ? packs.flatMap(p => p.pairs)
      : (packs.find(p => p.id === st.pack) || { pairs: [] }).pairs;
  if (st.customMode === 'only' && O.custom.length) pool = O.custom;
  else if (st.customMode === 'mix') pool = pool.concat(O.custom);
  if (!pool.length) pool = packs.flatMap(p => p.pairs);
  // Never repeat a pair until this host has played through the whole pool.
  let fresh = pool.filter(p => !O.used.has(pairKey(p)));
  if (!fresh.length) {
    pool.forEach(p => O.used.delete(pairKey(p)));
    fresh = pool;
  }
  const p = fresh[(Math.random() * fresh.length) | 0];
  O.used.add(pairKey(p));
  saveOwner();
  // Either side can be the odd word, so each pair gives two different games.
  return Math.random() < 0.5 ? [p[0], p[1]] : [p[1], p[0]];
}

// Watch/play is a preference for the next game; it never changes a running game.
function setWatch(id, on) {
  const has = S.watchers.includes(id);
  if (on === has) return false;
  S.watchers = on ? [...S.watchers, id] : S.watchers.filter(w => w !== id);
  return true;
}

const canStart = () =>
  playerIds().length >= MIN_PLAYERS &&
  (S.settings.customMode !== 'only' || O.custom.length >= 3) &&
  wordPacks().length + O.custom.length > 0;

function startGame() {
  if (!canStart()) return;
  const roster = shuffle(playerIds());
  const [civ, odd] = pickPair();
  const oddCount = roster.length >= 7 ? 2 : 1;
  O.civ = civ;
  O.odd = odd;
  O.oddIds = shuffle(roster).slice(0, oddCount);
  O.votes = {};
  roster.forEach(id => {
    if (S.scores[id] == null) S.scores[id] = 0;
  });
  Object.assign(S, {
    phase: 'WORD',
    game: S.game + 1,
    round: 1,
    roster,
    alive: [...roster],
    order: [],
    turn: 0,
    clueRound: 1,
    speakerId: '',
    clues: [],
    voted: [],
    votes: null,
    ready: [],
    tie: [],
    candidates: [],
    revote: false,
    out: [],
    lastOut: null,
    lastId: '',
    oddCount,
    end: null,
    note: '',
  });
  O.endsAt = Date.now() + WORD_MS;
  push();
  roster.forEach(id => deliver(id, { t: 'YOUR', ...wordFor(id) }));
  logAll('log.game', { g: S.game, n: roster.length, o: oddCount });
}

function startClues() {
  // Rotate who starts each round so nobody always speaks first.
  const start = (S.round - 1) % S.alive.length;
  let order = S.alive.slice(start).concat(S.alive.slice(0, start));
  // A player with NO word never opens the game: they need to hear a clue first.
  if (S.round === 1 && S.settings.mode === 'blank') {
    const k = order.findIndex(id => !O.oddIds.includes(id));
    if (k > 0) order = order.slice(k).concat(order.slice(0, k));
  }
  Object.assign(S, { phase: 'CLUE', order, turn: 0, clueRound: 1, speakerId: order[0], ready: [], tie: [], candidates: [], revote: false });
  O.endsAt = Date.now() + S.settings.clueTime * 1000;
  push();
}

function nextSpeaker() {
  if (S.phase !== 'CLUE') return;
  let turn = S.turn + 1;
  while (turn < S.order.length && !S.alive.includes(S.order[turn])) turn++;
  if (turn >= S.order.length) {
    if (S.clueRound < S.settings.clueRounds) {
      S.clueRound++;
      turn = 0;
      while (turn < S.order.length && !S.alive.includes(S.order[turn])) turn++;
    } else {
      return startDiscuss();
    }
  }
  S.turn = turn;
  S.speakerId = S.order[turn];
  O.endsAt = Date.now() + S.settings.clueTime * 1000;
  push();
}

function startDiscuss() {
  S.speakerId = '';
  S.ready = [];
  if (!S.settings.discussTime) return startVote();
  S.phase = 'DISCUSS';
  O.endsAt = Date.now() + S.settings.discussTime * 1000;
  push();
}

function startVote(candidates = [], revote = false) {
  O.votes = {};
  Object.assign(S, { phase: 'VOTE', voted: [], votes: null, speakerId: '', ready: [], candidates, revote });
  O.endsAt = Date.now() + S.settings.voteTime * 1000;
  push();
}

// A tie gets one tie-break: the tied players each say one more clue out loud,
// then everyone re-votes between them only. A second tie sends nobody out.
function startDefense() {
  const order = S.tie.filter(id => S.alive.includes(id));
  if (order.length < 2) return startVote();
  Object.assign(S, { phase: 'DEFENSE', order, turn: 0, speakerId: order[0], ready: [] });
  O.endsAt = Date.now() + S.settings.clueTime * 1000;
  push();
}
function nextDefense() {
  if (S.phase !== 'DEFENSE') return;
  let turn = S.turn + 1;
  while (turn < S.order.length && !S.alive.includes(S.order[turn])) turn++;
  if (turn >= S.order.length) return startVote(S.order.filter(id => S.alive.includes(id)), true);
  S.turn = turn;
  S.speakerId = S.order[turn];
  O.endsAt = Date.now() + S.settings.clueTime * 1000;
  push();
}

function onReady(from, on) {
  if (S.phase === 'WORD' && S.roster.includes(from)) {
    if (!S.ready.includes(from)) S.ready = [...S.ready, from];
    if (S.roster.every(id => S.ready.includes(id) || !allIds().includes(id))) return startClues();
    return push();
  }
  if (S.phase === 'DISCUSS' && S.alive.includes(from)) {
    S.ready = on ? [...new Set([...S.ready, from])] : S.ready.filter(id => id !== from);
    if (S.alive.every(id => S.ready.includes(id))) return startVote();
    push();
  }
}

const canVoteFor = (from, target) =>
  target === SKIP ||
  (target !== from && S.alive.includes(target) && (!S.candidates.length || S.candidates.includes(target)));

function onVote(from, target) {
  if (S.phase !== 'VOTE' || !S.alive.includes(from)) return;
  if (target && !canVoteFor(from, target)) return;
  if (target) O.votes[from] = target;
  else delete O.votes[from];
  S.voted = Object.keys(O.votes);
  if (S.alive.every(id => O.votes[id])) resolveVote();
  else push();
}

function resolveVote() {
  const tally = {};
  Object.values(O.votes).forEach(t => (tally[t] = (tally[t] || 0) + 1));
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter(id => tally[id] === max);
  S.votes = { ...O.votes };
  S.tie = [];
  if (max === 0 || top.length !== 1 || top[0] === SKIP) {
    S.lastOut = null;
    if (max > 0 && top.includes(SKIP)) logAll('log.skipped');
    else if (max > 0 && !S.revote) {
      S.tie = top;
      logAll('log.tie', { n: top.length });
    } else logAll(max === 0 ? 'log.noVotes' : 'log.stillTie');
  } else {
    const id = top[0];
    const role = O.oddIds.includes(id) ? 'odd' : 'civ';
    S.alive = S.alive.filter(a => a !== id);
    S.out.push({ id, role, round: S.round });
    S.lastOut = { id, role };
    deliverAll({ t: 'LOG', kind: role, who: id, key: role === 'odd' ? 'log.wasOdd' : 'log.wasNotOdd' });
  }
  S.phase = 'RESULT';
  O.endsAt = Date.now() + RESULT_MS;
  push();
}

function afterResult() {
  const oddAlive = S.alive.filter(id => O.oddIds.includes(id));
  const civAlive = S.alive.filter(id => !O.oddIds.includes(id));
  if (!S.lastOut && S.tie.length > 1) return startDefense();
  if (
    S.lastOut &&
    S.lastOut.role === 'odd' &&
    !oddAlive.length &&
    S.settings.mode === 'blank' &&
    S.roster.includes(S.lastOut.id)
  ) {
    // Classic rule: a caught player who had NO word gets one guess at the word to steal the win.
    S.phase = 'LAST';
    S.lastId = S.lastOut.id;
    O.endsAt = Date.now() + LAST_MS;
    return push();
  }
  if (!oddAlive.length) return endGame('civ', { reason: 'why.allFound' });
  if (oddAlive.length >= civAlive.length) return endGame('odd', { reason: 'why.outnumber' });
  S.round++;
  return startClues();
}

function onLastGuess(from, text) {
  if (S.phase !== 'LAST' || from !== S.lastId) return;
  const guess = String(text || '').slice(0, 40).trim();
  if (!guess) return;
  if (isMatch(guess, O.civ)) endGame('odd', { guess, stolen: true, reason: 'why.guessed' });
  else endGame('civ', { guess, reason: 'why.wrong' });
}

function endGame(winner, extra = {}) {
  const civIds = S.roster.filter(id => !O.oddIds.includes(id));
  if (winner === 'civ') civIds.forEach(id => (S.scores[id] = (S.scores[id] || 0) + (S.alive.includes(id) ? 3 : 2)));
  else O.oddIds.forEach(id => (S.scores[id] = (S.scores[id] || 0) + (extra.stolen ? 6 : 5)));
  Object.assign(S, {
    phase: 'END',
    speakerId: '',
    end: { winner, civ: O.civ, odd: O.odd, oddIds: [...O.oddIds], mode: S.settings.mode, ...extra },
  });
  O.endsAt = 0;
  push();
  logAll(winner === 'civ' ? 'log.civWin' : 'log.oddWin', {}, winner);
}

function toLobby(note) {
  Object.assign(S, { phase: 'LOBBY', speakerId: '', note: note || '' });
  O.endsAt = 0;
  push();
}

function onClue(from, text) {
  if (!['CLUE', 'DEFENSE'].includes(S.phase) || from !== S.speakerId) return;
  const clue = String(text || '').replace(/\s+/g, ' ').slice(0, 40).trim();
  if (clue) {
    const w = wordFor(from).word;
    if (w && (isMatch(clue, w) || norm(clue).replace(/ /g, '').includes(norm(w).replace(/ /g, '')))) {
      deliver(from, { t: 'WARN', key: 'warn.ownWord' });
      return;
    }
    S.clues.push({ id: from, text: clue, round: S.round });
  }
  if (S.phase === 'DEFENSE') nextDefense();
  else nextSpeaker();
}

function ownerPlayers() {
  const ids = allIds();
  S.watchers = S.watchers.filter(id => ids.includes(id));
  if (!inGame()) {
    push();
    ids.forEach(id => syncTo(id));
    return;
  }
  const gone = S.alive.filter(id => !ids.includes(id));
  if (gone.length) {
    S.alive = S.alive.filter(id => ids.includes(id));
    gone.forEach(id => {
      delete O.votes[id];
      deliverAll({ t: 'LOG', kind: 'sys', who: id, key: 'log.left' });
    });
    S.voted = Object.keys(O.votes).filter(id => S.alive.includes(id));
    const oddAlive = S.alive.filter(id => O.oddIds.includes(id));
    const civAlive = S.alive.filter(id => !O.oddIds.includes(id));
    if (S.phase === 'LAST' && gone.includes(S.lastId)) return endGame('civ', { reason: 'why.oddLeft' });
    if (!oddAlive.length && S.phase !== 'LAST') return endGame('civ', { reason: 'why.oddLeftGame' });
    if (oddAlive.length >= civAlive.length && S.phase !== 'LAST')
      return endGame('odd', { reason: 'why.notEnough' });
    if (S.phase === 'CLUE' && gone.includes(S.speakerId)) return nextSpeaker();
    if (S.phase === 'DEFENSE' && gone.includes(S.speakerId)) return nextDefense();
    if (S.phase === 'VOTE' && S.alive.every(id => O.votes[id])) return resolveVote();
    if (S.phase === 'DISCUSS' && S.alive.every(id => S.ready.includes(id))) return startVote();
    if (S.phase === 'WORD' && S.roster.every(id => S.ready.includes(id) || !ids.includes(id))) return startClues();
  }
  push();
  ids.forEach(syncTo);
}

function ownerTick() {
  if (!isOwner() || !started || !O.endsAt || Date.now() < O.endsAt) return;
  switch (S.phase) {
    case 'WORD':
      return startClues();
    case 'CLUE':
      return nextSpeaker();
    case 'DEFENSE':
      return nextDefense();
    case 'DISCUSS':
      return startVote();
    case 'VOTE':
      return resolveVote();
    case 'RESULT':
      return afterResult();
    case 'LAST':
      return endGame('civ', { reason: 'why.timeUp' });
    default:
  }
}

function onOwner(from, d) {
  switch (d.t) {
    case 'HELLO':
      if (setWatch(from, !!d.watch)) push();
      return syncTo(from);
    case 'SEAT':
      if (setWatch(from, !!d.watch)) push();
      return;
    case 'BENCH': {
      // the room owner moves someone who is away to the watchers (from the next game on)
      const id = String(d.id || '');
      if (from !== ownerId() || id === from || !allIds().includes(id)) return;
      if (setWatch(id, true)) push();
      return deliver(id, { t: 'BENCHED' });
    }
    case 'CLUE':
      return onClue(from, d.text);
    case 'VOTE':
      return onVote(from, String(d.target || ''));
    case 'GUESS':
      return onLastGuess(from, d.text);
    case 'READY':
      return onReady(from, d.on !== false);
    default:
  }
}

// ---------------------------------------------------------------- words
const norm = s =>
  String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^\p{L}\p{N} ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
function isMatch(guess, word) {
  const a = norm(guess);
  const b = norm(word);
  if (!a || !b) return false;
  if (a === b || a.replace(/ /g, '') === b.replace(/ /g, '')) return true;
  return ` ${a} `.includes(` ${b} `);
}

// ---------------------------------------------------------------- client messages
function onClient(from, d) {
  if (from !== ownerId()) return;
  switch (d.t) {
    case 'STATE':
      if (from !== me.id) applyState(d.s, d.rem);
      break;
    case 'BENCHED':
      // moved to the watchers by the room owner: remember it like my own choice
      if (!wantWatch) setWantWatch(true);
      toast(tr('bench.you'), 'info');
      break;
    case 'YOUR':
      myWord = { game: d.game, word: String(d.word || ''), blank: !!d.blank };
      render();
      break;
    case 'LOG':
      addLog(d);
      break;
    case 'WARN':
      toast(d.key ? tr(d.key) : String(d.text || ''));
      sound.bad();
      break;
    default:
  }
}

// ---------------------------------------------------------------- profile iframes
function nameFrame(id, opts = {}) {
  const f = f4t.createClientIframe('name', id, {
    fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
    fontSize: '14px',
    fontWeight: '700',
    color: '#f4f4f4',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    ...opts,
  });
  f.className = 'nm';
  f.tabIndex = -1;
  f.title = 'Player name';
  return f;
}
function avatarFrame(id, px = 48) {
  const f = f4t.createClientIframe('avatar', id, { width: `${px}px`, height: `${px}px` });
  f.className = 'av';
  f.style.width = f.style.height = `${px}px`;
  f.tabIndex = -1;
  f.title = 'Player avatar';
  return f;
}

// ---------------------------------------------------------------- language
// Each player picks the UI language for their own screen. The host also picks
// the language of the built-in words (S.settings.words) for the whole room.
const I18N = window.OOO_I18N || { en: {} };
let lang = (() => {
  try {
    const v = localStorage.getItem('ooo-lang');
    if (I18N[v]) return v;
  } catch (err) {
    /* storage blocked */
  }
  return /^vi\b/i.test(navigator.language || '') ? 'vi' : 'en';
})();
function tr(key, p = {}) {
  const v = (I18N[lang] && I18N[lang][key]) ?? (I18N.en && I18N.en[key]);
  if (v == null) return key;
  if (typeof v === 'function') return v(p);
  return String(v).replace(/\{(\w+)\}/g, (m, n) => (p[n] != null ? String(p[n]) : m));
}
// background music (CC0, see assets/music/CREDITS.md) and the volume panel
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.14 } }) : null;
if (music) music.play('theme');
const audioCtl = window.F4TAudio ? window.F4TAudio.button($('#sound-btn'), { lang: () => lang }) : null;

function staticText() {
  document.documentElement.lang = lang;
  if (audioCtl) audioCtl.refresh();
  const b = $('#lang-btn');
  b.textContent = `🌐 ${tr('lang.btn')}`;
  b.title = tr('lang.title');
  const h = $('#help-btn');
  h.title = tr('help.btn');
  h.setAttribute('aria-label', tr('help.btn'));
  $('#side h2').textContent = tr('side.log');
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: 'odd-one-out', lang });
}
function setLang(l) {
  if (!I18N[l]) return;
  lang = l;
  try {
    localStorage.setItem('ooo-lang', l);
  } catch (err) {
    /* storage blocked */
  }
  staticText();
  headKey = spotKey = barKey = ovKey = '';
  seats.forEach(s => (s.sig = null));
  redrawLog();
  render();
}

// ---------------------------------------------------------------- render
// Voice happens OUTSIDE this app, in the Free4Talk room. The app cannot hear or
// mute anyone, so its job is to make "whose turn is it?" impossible to miss,
// and to give listeners a private place to jot down what each player said.
const myW = () => (myWord && myWord.game === S.game ? myWord : null);
const talkPhase = () => S.phase === 'CLUE' || S.phase === 'DEFENSE';
const inRoster = () => S.roster.includes(me.id);

// Where we are in the speaking order: { i, n, nextId } (1-based i).
function talkProgress() {
  const alive = S.order.filter(id => S.alive.includes(id));
  const k = alive.indexOf(S.speakerId);
  if (S.phase === 'DEFENSE') return { i: k + 1, n: alive.length, nextId: alive[k + 1] || '', alive, k };
  const rounds = S.settings.clueRounds;
  const nextId = alive[k + 1] || (S.clueRound < rounds ? alive[0] : '');
  return { i: (S.clueRound - 1) * alive.length + k + 1, n: alive.length * rounds, nextId, alive, k };
}

// Private notes: what I heard each player say. Never sent anywhere.
let notes = { game: -1, by: {} };
function noteList(id) {
  if (notes.game !== S.game) notes = { game: S.game, by: {} };
  return notes.by[id] || (notes.by[id] = []);
}
function addNote(id, text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!id || !t) return false;
  noteList(id).push(t);
  renderSeats();
  return true;
}

let helpOpen = false;
function setHelp(on) {
  helpOpen = on;
  ovKey = '';
  renderOverlay();
}

function render() {
  document.body.classList.toggle('mini', displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  document.body.dataset.words = S.settings.words || 'en';
  renderHeader();
  renderSpot();
  renderSeats();
  renderMyBar();
  renderOverlay();
}

let headKey = '';
function renderHeader() {
  const ph = $('#phase');
  ph.innerHTML = '';
  if (inGame()) ph.append(el('b', null, tr('round.short', { n: S.round })), el('span', null, tr(`phase.${S.phase}`)));
  else ph.append(el('span', null, tr(`phase.${S.phase}`)));
  ph.dataset.phase = S.phase;

  const key = `${S.phase}|${S.speakerId}|${S.lastOut ? S.lastOut.id : ''}|${amAlive()}|${S.lastId}|${S.tie.length}`;
  if (key !== headKey) {
    headKey = key;
    const h = $('#headline');
    h.innerHTML = '';
    const who = id => {
      const w = el('span', 'who');
      w.append(nameFrame(id, { fontSize: '15px' }));
      return w;
    };
    switch (S.phase) {
      case 'LOBBY':
      case 'END': {
        const t = el('span', 'title');
        'ODD'.split('').forEach(c => t.append(el('i', null, c)));
        t.append(' ', el('em', null, 'ONE'), ' OUT');
        h.append(t);
        break;
      }
      case 'WORD':
        h.append(el('span', null, tr('head.word')));
        break;
      case 'CLUE':
      case 'DEFENSE':
        if (S.speakerId === me.id) h.append(el('span', 'hot', tr('head.yourTurn')));
        else h.append(who(S.speakerId), el('span', null, tr('head.isTalking')));
        break;
      case 'DISCUSS':
        h.append(el('span', null, tr('head.discuss')));
        break;
      case 'VOTE':
        h.append(el('span', amAlive() ? 'hot' : null, amAlive() ? tr('head.voteMe') : tr('head.voting')));
        break;
      case 'RESULT':
        if (S.lastOut) h.append(who(S.lastOut.id), el('span', null, tr('head.isOut')));
        else h.append(el('span', null, S.tie.length ? tr('head.tie') : tr('head.nobody')));
        break;
      case 'LAST':
        h.append(who(S.lastId), el('span', null, tr('head.lastGuess')));
        break;
      default:
    }
  }
  updateTimer();
}

const phaseTotal = () =>
  ({
    WORD: WORD_MS,
    CLUE: S.settings.clueTime * 1000,
    DEFENSE: S.settings.clueTime * 1000,
    DISCUSS: S.settings.discussTime * 1000,
    VOTE: S.settings.voteTime * 1000,
    RESULT: RESULT_MS,
    LAST: LAST_MS,
  }[S.phase] || 1);

let lastBeep = -1;
function updateTimer() {
  const t = $('#timer');
  if (!deadline || !inGame()) {
    t.hidden = true;
    return;
  }
  const left = Math.max(0, deadline - Date.now());
  const sec = Math.ceil(left / 1000);
  t.hidden = false;
  const num = t.querySelector('span');
  const txt = String(sec);
  if (num.textContent !== txt) num.textContent = txt;
  t.style.setProperty('--frac', Math.min(1, left / phaseTotal()).toFixed(3));
  t.classList.toggle('low', sec <= 5);
  t.classList.toggle('mid', sec > 5 && sec <= 10);
  const mine = (talkPhase() && S.speakerId === me.id) || (S.phase === 'VOTE' && amAlive() && !myVote);
  t.classList.toggle('mine', mine);
  if (mine && sec <= 5 && sec > 0 && sec !== lastBeep) {
    lastBeep = sec;
    sound.tick();
  }
}

// ---------------------------------------------------------------- spotlight
// A big banner above the seats: who is talking now, who is next, how far along.
let spotKey = '';
function renderSpot() {
  const box = $('#spot');
  let key = '';
  if (talkPhase()) key = `T${S.phase}${S.speakerId}${S.clueRound}${S.turn}${me.id === S.speakerId}`;
  else if (S.phase === 'DISCUSS') key = `D${S.ready.length}/${S.alive.length}`;
  else if (S.phase === 'VOTE') key = `V${S.voted.length}/${S.alive.length}${S.candidates.join()}`;
  if (key === spotKey) return;
  spotKey = key;
  box.innerHTML = '';
  box.hidden = !key;
  box.className = '';
  if (!key) return;

  if (talkPhase()) {
    const p = talkProgress();
    const mine = S.speakerId === me.id;
    box.classList.add('talk');
    box.classList.toggle('mine', mine);
    const av = el('div', 'spot-av');
    av.append(avatarFrame(S.speakerId, 64), el('span', 'mic', '🎤'));
    const mid = el('div', 'spot-mid');
    const name = el('div', 'spot-name');
    if (mine) name.append(el('b', 'you', tr('spot.you')));
    else name.append(nameFrame(S.speakerId, { fontSize: '20px', fontWeight: '800', color: '#ffcd75' }));
    const eq = el('span', 'eq');
    for (let i = 0; i < 5; i++) eq.append(el('i'));
    const line = el('div', 'spot-line');
    line.append(eq, el('span', null, mine ? tr('spot.mine') : S.phase === 'DEFENSE' ? tr('spot.defense') : tr('spot.listen')));
    mid.append(name, line);
    const right = el('div', 'spot-right');
    right.append(el('div', 'step', tr(S.phase === 'DEFENSE' ? 'spot.tie' : 'spot.clue', { i: p.i, n: p.n })));
    const next = el('div', 'next');
    if (p.nextId) {
      next.append(el('span', null, p.nextId === me.id ? tr('spot.nextYou') : tr('spot.next')));
      if (p.nextId !== me.id) {
        const n = el('span', 'who');
        n.append(nameFrame(p.nextId, { fontSize: '13px' }));
        next.append(n);
      }
      next.classList.toggle('me', p.nextId === me.id);
    } else next.append(el('span', null, tr(S.phase === 'DEFENSE' ? 'spot.thenVote' : 'spot.thenDiscuss')));
    right.append(next);
    box.append(av, mid, right);
    return;
  }

  // DISCUSS / VOTE: a row of pips that fill up as people get ready / vote.
  const voting = S.phase === 'VOTE';
  const done = voting ? S.voted : S.ready;
  box.classList.add('meter');
  const label = voting ? (S.revote ? tr('spot.revote') : tr('spot.voting')) : tr('spot.talk');
  const pips = el('div', 'pips');
  S.alive.forEach(id => pips.append(el('i', done.includes(id) ? 'on' : '')));
  box.append(
    el('div', 'spot-label', label),
    pips,
    el('div', 'count', tr(voting ? 'spot.voted' : 'spot.ready', { n: done.length, m: S.alive.length }))
  );
}

// ---------------------------------------------------------------- seats
// Seats are built once per player and updated in place (moving an iframe reloads it).
const seats = new Map();
const SEAT_TINTS = ['#41a6f6', '#a7f070', '#ef7d57', '#73eff7', '#ffcd75', '#b13e53', '#38b764', '#3b5dc9', '#5d275d', '#94b0c2'];
function renderSeats() {
  const box = $('#seats');
  const ids = seatIds();
  for (const [id, seat] of seats) {
    if (!ids.includes(id)) {
      seat.el.remove();
      seats.delete(id);
    }
  }
  const voteMode = S.phase === 'VOTE' && amAlive();
  const tally = {};
  if (S.votes) Object.values(S.votes).forEach(t => (tally[t] = (tally[t] || 0) + 1));
  const prog = talkPhase() ? talkProgress() : null;
  box.dataset.count = String(Math.min(ids.length, 10));
  ids.forEach((id, i) => {
    let seat = seats.get(id);
    if (!seat) {
      seat = { el: el('button', 'seat') };
      seat.el.dataset.id = id;
      seat.el.type = 'button';
      seat.badge = el('span', 'badge');
      seat.stamp = el('span', 'stamp');
      seat.votes = el('span', 'votes');
      seat.status = el('span', 'status');
      seat.clues = el('ul', 'clues');
      const head = el('div', 'seat-head');
      const av = el('div', 'av-wrap');
      av.append(avatarFrame(id), seat.badge);
      const info = el('div', 'seat-info');
      const nm = el('div', 'pname');
      nm.append(nameFrame(id));
      info.append(nm, seat.status);
      head.append(av, info, seat.votes);
      // room owner: move a player who is away to the watchers (a span: the seat itself is a button)
      seat.bench = el('span', 'pl-bench', '👁');
      seat.bench.setAttribute('role', 'button');
      seat.bench.tabIndex = 0;
      const bench = e => {
        e.stopPropagation();
        e.preventDefault();
        sound.click();
        askBench(id);
      };
      seat.bench.addEventListener('click', bench);
      seat.bench.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && bench(e));
      head.append(seat.bench);
      seat.el.append(head, seat.clues, seat.stamp);
      seat.el.addEventListener('click', () => castVote(id));
      box.append(seat.el);
      seats.set(id, seat);
    }
    const outRec = S.out.find(o => o.id === id);
    const alive = S.alive.includes(id);
    const speaking = talkPhase() && S.speakerId === id;
    const canPick = voteMode && canVoteFor(me.id, id);
    const c = seat.el.classList;
    seat.el.style.order = String(i);
    seat.el.style.setProperty('--tint', SEAT_TINTS[S.roster.indexOf(id) >= 0 ? S.roster.indexOf(id) % 10 : i % 10]);
    seat.el.dataset.vote = tr('seat.yourVote');
    seat.status.dataset.you = tr('seat.you');
    c.toggle('me', id === me.id);
    c.toggle('watching', !inGame() && S.phase !== 'END' && S.watchers.includes(id));
    c.toggle('speaking', speaking);
    c.toggle('out', inGame() && !alive);
    c.toggle('pickable', canPick);
    c.toggle('picked', canPick && myVote === id);
    c.toggle('tied', (S.phase === 'DEFENSE' && S.order.includes(id)) || (S.phase === 'VOTE' && S.candidates.includes(id)));
    c.toggle('dim', S.phase === 'VOTE' && S.candidates.length > 0 && !S.candidates.includes(id) && alive);
    c.toggle('next', !!prog && prog.nextId === id && !speaking);
    c.toggle('odd', !!(S.end && S.end.oddIds.includes(id)) || !!(outRec && outRec.role === 'odd'));
    // not `disabled`: a disabled button swallows the clicks on the owner's 👁 inside it
    seat.el.setAttribute('aria-disabled', String(!canPick));
    seat.el.tabIndex = canPick ? 0 : -1;
    seat.bench.hidden = !(isOwner() && id !== me.id && allIds().includes(id) && !S.watchers.includes(id));
    seat.bench.title = tr('bench.title');
    seat.bench.setAttribute('aria-label', seat.bench.title);
    seat.el.setAttribute('aria-label', canPick ? tr('seat.voteAria') : tr('seat.player'));

    // badge: mic for the speaker, turn number for the queue, ✓ once done/voted
    let badge = '';
    let bcls = '';
    if (speaking) badge = '🎤';
    else if (prog && alive) {
      const k = prog.alive.indexOf(id);
      if (k >= 0) {
        badge = k < prog.k ? '✓' : String(k + 1);
        bcls = k < prog.k ? 'done' : 'num';
      }
    } else if (S.phase === 'VOTE' && S.voted.includes(id)) badge = '✓';
    else if (S.phase === 'DISCUSS' && S.ready.includes(id)) badge = '✋';
    else if (c.contains('watching')) badge = '👁';
    seat.badge.textContent = badge;
    seat.badge.className = `badge ${bcls}`;
    seat.badge.hidden = !badge;
    seat.votes.textContent = S.phase === 'RESULT' && tally[id] ? `×${tally[id]}` : '';
    seat.votes.hidden = !seat.votes.textContent;

    const pts = tr('seat.pts', { n: S.scores[id] || 0 });
    let status = '';
    if (!inGame() && S.phase !== 'END')
      status = `${id === ownerId() ? tr('seat.host') : ''}${S.watchers.includes(id) ? tr('seat.watching') : tr('seat.playing')}`;
    else if (S.phase === 'END') status = pts;
    else if (!alive) status = outRec ? tr('seat.outRound', { n: outRec.round }) : tr('seat.left');
    else if (speaking) status = tr('seat.talking');
    else if (c.contains('next')) status = tr('seat.upNext');
    else if (S.phase === 'VOTE') status = S.voted.includes(id) ? tr('seat.voted') : tr('seat.thinking');
    else if (S.phase === 'DISCUSS') status = S.ready.includes(id) ? tr('seat.readyVote') : tr('seat.talking');
    else status = pts;
    seat.status.textContent = status;

    const stamp = outRec
      ? outRec.role === 'odd'
        ? tr('stamp.odd')
        : tr('stamp.notOdd')
      : S.end && S.end.oddIds.includes(id)
      ? tr('stamp.oddEnd')
      : '';
    seat.stamp.textContent = stamp;
    seat.stamp.hidden = !stamp;
    seat.stamp.className = `stamp ${outRec && outRec.role === 'civ' ? 'civ' : 'odd'}`;

    // public typed clues + my private notes
    const typed = S.clues.filter(cl => cl.id === id).slice(-3);
    const mine = inGame() || S.phase === 'END' ? (notes.game === S.game ? notes.by[id] || [] : []).slice(-3) : [];
    const sig = typed.map(m => m.text).join('\u0001') + '\u0002' + mine.join('\u0001');
    if (seat.sig !== sig) {
      seat.sig = sig;
      seat.clues.innerHTML = '';
      typed.forEach(m => {
        const li = el('li', null, m.text);
        li.dataset.round = tr('round.short', { n: m.round });
        seat.clues.append(li);
      });
      mine.forEach(t => {
        const li = el('li', 'note', t);
        li.dataset.round = '📝';
        li.title = tr('seat.note');
        seat.clues.append(li);
      });
    }
  });
  const watchers = allIds().filter(id => !ids.includes(id)).length;
  $('#table').dataset.watchers = watchers ? tr('seat.watchers', { n: watchers }) : '';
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
  const no = btn('ghost', tr('bench.no'), closeAsk);
  const yes = btn('go', tr('bench.yes'), () => {
    closeAsk();
    toOwner({ t: 'BENCH', id });
  });
  row.append(no, yes);
  card.append(el('h2', null, tr('bench.ask')), who, el('p', 'muted', tr('bench.askText')), row);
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
function castVote(id) {
  if (S.phase !== 'VOTE' || !amAlive() || !canVoteFor(me.id, id)) return;
  myVote = myVote === id ? '' : id;
  sound.click();
  toOwner({ t: 'VOTE', target: myVote });
  renderSeats();
  renderMyBar();
}

// ---------------------------------------------------------------- my bar
let barKey = '';
let peek = true;
function btn(cls, text, onclick, title) {
  const b = el('button', `btn ${cls || ''}`.trim(), text);
  b.type = 'button';
  if (title) b.title = title;
  b.onclick = onclick;
  return b;
}
function onEnter(input, fn) {
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      fn();
    }
  });
}
function renderMyBar() {
  const box = $('#myword');
  const act = $('#action');
  const w = myW();
  const meReady = S.ready.includes(me.id);
  const key = [
    S.phase,
    S.game,
    w ? w.word : '-',
    amAlive(),
    S.speakerId,
    peek,
    myVote,
    isOwner(),
    inRoster(),
    wantWatch,
    S.phase === 'DISCUSS' ? `${meReady}${S.ready.length}` : '',
  ].join('|');
  if (key === barKey) return;
  barKey = key;
  // Keep a half-typed note: save it for the player it was about.
  const old = act.querySelector('.note-input');
  if (old && old.value.trim()) addNote(old.dataset.for, old.value);
  box.innerHTML = '';
  act.innerHTML = '';

  if (inGame() && !inRoster()) {
    box.append(el('span', 'label', tr('bar.watching')), el('span', 'hint', tr('bar.wordsHidden')));
  } else if (inGame() && w) {
    box.append(el('span', 'label', tr('bar.yourWord')));
    if (w.blank) {
      box.append(el('span', 'secret blank', tr('bar.noWord')), el('span', 'hint', tr('bar.blendIn')));
    } else {
      const sec = el('button', `secret${peek ? '' : ' hidden'}`, peek ? w.word : '• • • •');
      sec.type = 'button';
      sec.title = peek ? tr('bar.hide') : tr('bar.show');
      sec.onclick = () => {
        peek = !peek;
        renderMyBar();
      };
      box.append(sec, el('span', 'hint', peek ? tr('bar.tapHide') : tr('bar.tapShow')));
    }
    if (!amAlive()) box.append(el('span', 'hint out', tr('bar.outNoHints')));
  } else if (S.phase === 'END' && S.end) {
    box.append(
      el('span', 'label', tr('bar.words')),
      el('span', 'secret', S.end.civ),
      el('span', 'vs', tr('bar.vs')),
      el('span', 'secret odd', S.end.mode === 'blank' ? tr('bar.noWordEnd') : S.end.odd)
    );
  } else {
    box.append(el('span', 'label', tr('bar.voice')), el('span', 'hint', tr('bar.voiceHint')));
  }

  if (!inGame() || !inRoster()) {
    const seg = el('div', 'seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', inGame() ? tr('bar.nextGame') : tr('bar.playOrWatch'));
    if (inGame()) seg.append(el('span', 'hint', tr('bar.nextGame')));
    [
      [false, tr('bar.play')],
      [true, tr('bar.watch')],
    ].forEach(([v, t]) => {
      const b = btn('seg-btn', t, () => wantWatch !== v && setWantWatch(v));
      b.setAttribute('aria-pressed', String(wantWatch === v));
      seg.append(b);
    });
    act.append(seg);
    return;
  }

  if (talkPhase() && S.speakerId === me.id) {
    const input = el('input', 'clue-input');
    input.maxLength = 40;
    input.placeholder = tr('bar.cluePh');
    input.setAttribute('aria-label', tr('bar.clueAria'));
    const submit = () => toOwner({ t: 'CLUE', text: input.value });
    onEnter(input, submit);
    act.append(input, btn('go big done', tr('bar.done'), submit, tr('bar.doneTitle')));
    return;
  }

  if (talkPhase()) {
    // Listener: jot down what the speaker said (private).
    const input = el('input', 'clue-input note-input');
    input.maxLength = 40;
    input.dataset.for = S.speakerId;
    input.placeholder = tr('bar.notePh');
    input.setAttribute('aria-label', tr('bar.noteAria'));
    const save = () => {
      if (addNote(input.dataset.for, input.value)) {
        input.value = '';
        sound.click();
      }
    };
    onEnter(input, save);
    act.append(input, btn('ghost', tr('bar.save'), save));
    if (isOwner())
      act.append(btn('ghost', tr('bar.skip'), () => (S.phase === 'DEFENSE' ? nextDefense() : nextSpeaker()), tr('bar.skipTitle')));
    return;
  }

  if (S.phase === 'DISCUSS') {
    if (amAlive()) {
      const b = btn(meReady ? 'on' : 'go', meReady ? tr('bar.readyOn') : tr('bar.readyOff'), () => {
        sound.click();
        toOwner({ t: 'READY', on: !meReady });
      });
      b.setAttribute('aria-pressed', String(meReady));
      act.append(b);
    }
    if (isOwner()) act.append(btn('ghost', tr('bar.voteNow'), () => S.phase === 'DISCUSS' && startVote(), tr('bar.voteNowTitle')));
    return;
  }

  if (S.phase === 'VOTE' && amAlive()) {
    const skipping = myVote === SKIP;
    act.append(el('span', 'hint', skipping ? tr('bar.skipSaved') : myVote ? tr('bar.voteSaved') : tr('bar.tapCard')));
    const b = btn(skipping ? 'on' : 'ghost', skipping ? tr('bar.skipping') : tr('bar.skipVote'), () => castVote(SKIP), tr('bar.skipVoteTitle'));
    b.setAttribute('aria-pressed', String(skipping));
    act.append(b);
  }
  if (S.phase === 'VOTE' && isOwner())
    act.append(btn('ghost', tr('bar.endVote'), () => S.phase === 'VOTE' && resolveVote(), tr('bar.endVoteTitle')));
}

// ---------------------------------------------------------------- overlays
let ovKey = '';
function renderOverlay() {
  const ov = $('#overlay');
  const w = myW();
  const key = helpOpen
    ? `HELP${lang}`
    : {
        LOBBY: isOwner() ? `Lo${S.note}` : `Lg${JSON.stringify([S.settings, allIds().length, S.watchers, S.note])}`,
        WORD: `W${S.game}${w ? w.word + w.blank : '-'}${inRoster()}${S.ready.includes(me.id)}${S.ready.length}`,
        RESULT: `R${S.game}.${S.round}.${S.revote}`,
        LAST: `X${S.game}${S.lastId === me.id}`,
        END: `E${S.game}${isOwner()}${JSON.stringify(S.scores)}`,
      }[S.phase];
  if (key === ovKey) {
    if (S.phase === 'LOBBY' && isOwner() && !helpOpen) refreshLobby();
    return;
  }
  ovKey = key || '';
  ov.innerHTML = '';
  ov.hidden = !key;
  if (!key) return;
  const card = el('div', 'card');
  ov.append(card);
  if (helpOpen) return helpCard(card);
  ({ LOBBY: lobbyCard, WORD: wordCard, RESULT: resultCard, LAST: lastCard, END: endCard }[S.phase])(card, w);
  if (S.phase === 'LOBBY' && isOwner()) refreshLobby();
}

const STEP_ICONS = ['🔑', '🎤', '💬', '🗳'];
function stepsRow() {
  const row = el('ol', 'steps');
  STEP_ICONS.forEach((icon, i) => {
    const li = el('li');
    li.append(el('span', 'ic', icon), el('b', null, `${i + 1}. ${tr(`step.${i + 1}`)}`), el('span', null, tr(`step.${i + 1}t`)));
    row.append(li);
  });
  return row;
}

function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, tr('help.title')));
  const mic = el('p', 'mic-note');
  mic.append(el('b', null, tr('help.micB')), tr('help.mic'));
  card.append(mic);
  const list = el('dl', 'rules');
  for (let i = 1; i <= 7; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
  card.append(list, authorCard(), btn('go', tr('help.ok'), () => setHelp(false)));
}

const SETTING_FIELDS = [
  ['clueTime', 'set.clueTime', CLUE_TIMES, v => tr('fmt.each', { n: v })],
  ['clueRounds', 'set.clueRounds', CLUE_ROUNDS, v => tr('fmt.perRound', { n: v })],
  ['discussTime', 'set.discuss', DISCUSS_TIMES, v => (v ? tr('fmt.sec', { n: v }) : tr('fmt.skip'))],
  ['voteTime', 'set.vote', VOTE_TIMES, v => tr('fmt.sec', { n: v })],
  ['mode', 'set.mode', ['similar', 'blank'], v => tr(`mode.${v}`)],
  ['words', 'set.words', Object.keys(WORD_LANGS), v => WORD_LANGS[v]],
];

function packLabel(id) {
  if (id === 'all') return tr('pack.all');
  // Vietnamese packs reuse the English topic ids, so either list can name a topic.
  const en = (window.PAIR_PACKS || []).find(x => x.id === id);
  const vi = (window.PAIR_PACKS_VI || []).find(x => x.id === id);
  if (lang === 'vi') return (I18N.vi && I18N.vi[`pack.${id}`]) || (vi && (vi.vi || vi.name)) || (en && en.name) || id;
  return (en && en.name) || (vi && vi.name) || id;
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
  info.append(el('span', 'author-k', tr('author')), el('b', 'author-name notranslate', AUTHOR.name));
  const idRow = el('div', 'author-id');
  idRow.append(el('span', null, 'ID: '), el('code', 'notranslate', AUTHOR.id));
  const copy = el('button', 'author-copy', tr('author.copy'));
  copy.type = 'button';
  copy.onclick = async () => {
    const ok = await copyText(AUTHOR.id);
    copy.textContent = ok ? tr('author.copied') : AUTHOR.id;
    setTimeout(() => (copy.textContent = tr('author.copy')), 1600);
  };
  idRow.append(copy);
  info.append(idRow);
  const fb = window.F4TFeedback && window.F4TFeedback.button({ game: 'Odd One Out', lang: lang });
  if (fb) info.append(fb);
  if (participants.some(p => p.id === AUTHOR.id)) info.append(el('span', 'author-here', tr('author.here')));
  const note = el('div', 'author-note');
  note.append(el('p', 'author-msg', tr('author.note')));
  const coffeeRow = el('div', 'author-coffee');
  const coffeeLink = el('span', 'author-coffee-link');
  coffeeLink.append(el('span', null, '☕'));
  const link = el('a', 'author-link notranslate', AUTHOR.coffeeLabel);
  link.href = AUTHOR.coffee;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const copyLink = el('button', 'author-copy', tr('author.copyLink'));
  copyLink.type = 'button';
  const doCopyLink = async () => {
    const ok = await copyText(AUTHOR.coffee);
    copyLink.textContent = ok ? tr('author.copied') : AUTHOR.coffeeLabel;
    setTimeout(() => (copyLink.textContent = tr('author.copyLink')), 1600);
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

function lobbyCard(card) {
  card.classList.add('lobby');
  const total = wordPacks().reduce((n, p) => n + p.pairs.length, 0);
  const h = el('h1');
  h.append('ODD ', el('em', null, 'ONE'), ' OUT');
  const mic = el('p', 'mic-note');
  mic.append(el('b', null, tr('lobby.micB')), tr('lobby.mic'));
  card.append(h, stepsRow(), mic);
  const grid = el('div', 'settings');
  if (isOwner()) {
    const commit = () => {
      saveOwner();
      push();
    };
    SETTING_FIELDS.forEach(([k, label, opts, fmt]) => {
      const f = el('label', 'field');
      const sel = el('select');
      opts.forEach(o => {
        const op = el('option', null, fmt(o));
        op.value = String(o);
        op.selected = String(S.settings[k]) === String(o);
        sel.append(op);
      });
      sel.onchange = () => {
        S.settings[k] = typeof opts[0] === 'number' ? Number(sel.value) : sel.value;
        if (k === 'words') {
          // Topics differ per word language: start from "all" and rebuild the card.
          S.settings.pack = 'all';
          ovKey = '';
        }
        commit();
      };
      f.append(el('span', null, tr(label)), sel);
      grid.append(f);
    });
    const f = el('label', 'field');
    const sel = el('select');
    [{ id: 'all', label: tr('pack.allN', { n: total }) }]
      .concat(wordPacks().map(p => ({ id: p.id, label: `${packLabel(p.id)} (${p.pairs.length})` })))
      .forEach(p => {
        const op = el('option', null, p.label);
        op.value = p.id;
        op.selected = S.settings.pack === p.id;
        sel.append(op);
      });
    sel.onchange = () => {
      S.settings.pack = sel.value;
      commit();
    };
    f.append(el('span', null, tr('set.topic')), sel);
    grid.append(f);
    const more = el('details', 'more');
    more.open = moreOpen;
    more.addEventListener('toggle', () => (moreOpen = more.open));
    more.append(el('summary', null, tr('set.game')), grid, customBox(commit));
    card.append(more);
    const start = el('button', 'btn go big', tr('lobby.start'));
    start.type = 'button';
    start.id = 'start-btn';
    start.onclick = () => {
      sound.unlock();
      startGame();
    };
    const count = el('p', 'count-line');
    count.id = 'lobby-count';
    card.append(count, start);
  } else {
    SETTING_FIELDS.forEach(([k, label, , fmt]) => {
      const f = el('div', 'field');
      f.append(el('span', null, tr(label)), el('b', null, fmt(S.settings[k])));
      grid.append(f);
    });
    const f = el('div', 'field');
    f.append(el('span', null, tr('set.topic')), el('b', null, packLabel(S.settings.pack)));
    grid.append(f);
    card.append(grid);
    if (S.settings.customMode !== 'off' && S.settings.customCount) {
      card.append(el('p', 'info', tr('lobby.custom', { n: S.settings.customCount })));
    }
    card.append(countLine(), el('p', 'muted wait', tr('lobby.wait')));
  }
  card.append(btn('ghost small', tr('lobby.rules'), () => setHelp(true)));
  if (S.note) card.append(el('p', 'note', S.note));
}
let moreOpen = false;

function countLine(line = el('p', 'count-line')) {
  const w = S.watchers.length;
  line.innerHTML = '';
  line.append(el('b', null, String(playerIds().length)), tr('lobby.playing', { m: MIN_PLAYERS }));
  if (w) line.append(tr('lobby.watching', { n: w }));
  return line;
}

function customBox(commit) {
  const box = el('div', 'custom');
  const head = el('label', 'field inline');
  const sel = el('select');
  ['off', 'mix', 'only'].forEach(v => {
    const op = el('option', null, tr(`custom.${v}`));
    op.value = v;
    op.selected = S.settings.customMode === v;
    sel.append(op);
  });
  head.append(el('span', null, tr('custom.title')), sel);
  const body = el('div', 'custom-body');
  const ta = el('textarea');
  ta.rows = 3;
  ta.placeholder = tr('custom.ph');
  ta.value = O.customText;
  ta.setAttribute('aria-label', tr('custom.aria'));
  const status = el('div', 'custom-status');
  status.id = 'custom-status';
  body.append(ta, status);
  body.hidden = S.settings.customMode === 'off';
  sel.onchange = () => {
    S.settings.customMode = sel.value;
    body.hidden = sel.value === 'off';
    commit();
  };
  let timer = 0;
  ta.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      setCustomText(ta.value);
      refreshLobby();
      commit();
    }, 250);
  });
  box.append(head, body);
  return box;
}

function refreshLobby() {
  const status = $('#custom-status');
  if (status) {
    const { valid, rejected } = parseCustom(O.customText);
    status.innerHTML = '';
    status.append(el('span', valid.length ? 'ok' : null, tr('custom.ready', { n: valid.length })));
    if (rejected.length) {
      const list = `${rejected.slice(0, 3).join(' · ')}${rejected.length > 3 ? '…' : ''}`;
      status.append(el('div', 'bad', tr('custom.skipped', { n: rejected.length, list })));
    }
  }
  const count = $('#lobby-count');
  if (count) countLine(count);
  const start = $('#start-btn');
  if (start) {
    const n = playerIds().length;
    start.disabled = !canStart();
    start.textContent =
      n < MIN_PLAYERS
        ? tr('lobby.needMore', { n: MIN_PLAYERS - n })
        : S.settings.customMode === 'only' && O.custom.length < 3
        ? tr('lobby.add3')
        : tr('lobby.start');
  }
}

function wordCard(card, w) {
  if (!inRoster()) {
    card.append(el('h2', null, tr('word.new')), el('p', 'muted', tr('word.watching')));
    return;
  }
  card.append(el('p', 'kicker', tr('word.kicker')));
  if (!w) card.append(el('p', 'muted', tr('word.loading')));
  else if (w.blank) {
    card.append(el('div', 'big-word blank', tr('bar.noWord')), el('p', 'lead', tr('word.blank')));
  } else {
    card.append(
      el('div', 'big-word', w.word),
      el('p', 'lead', S.settings.mode === 'similar' ? tr('word.similar') : tr('word.blankMode'))
    );
  }
  card.append(el('p', 'warn', tr('word.warn')));
  const ready = S.ready.includes(me.id);
  const b = btn(ready ? 'on' : 'go big', ready ? tr('word.ready') : tr('word.gotIt'), () => {
    if (ready) return;
    sound.click();
    toOwner({ t: 'READY' });
  });
  b.disabled = ready;
  card.append(b, el('p', 'count-line', tr('word.count', { n: S.ready.length, m: S.roster.length })));
}

function resultCard(card) {
  if (!S.lastOut) {
    card.append(el('h2', null, S.tie.length ? tr('res.tie') : tr('res.nobody')));
    if (S.tie.length) {
      const row = el('div', 'tie-row');
      S.tie.forEach(id => {
        const a = el('div', 'who');
        a.append(avatarFrame(id, 56));
        row.append(a);
      });
      card.append(row, el('p', 'lead', tr('res.tieLead')));
    } else {
      const skipped = S.votes && Object.values(S.votes).includes(SKIP);
      card.append(el('p', 'lead', S.revote ? tr('res.stillTie') : skipped ? tr('res.skipped') : tr('res.noVotes')));
    }
  } else {
    const who = el('div', 'who big');
    who.append(avatarFrame(S.lastOut.id, 72));
    const nm = el('div', 'pname big');
    nm.append(nameFrame(S.lastOut.id, { fontSize: '18px', textAlign: 'center' }));
    const odd = S.lastOut.role === 'odd';
    card.append(who, nm, el('div', `verdict ${odd ? 'odd' : 'civ'}`, odd ? tr('res.wasOdd') : tr('res.notOdd')));
  }
  if (S.votes && Object.keys(S.votes).length) {
    // Tally: one row per player who got votes, with a pixel bar and big number.
    const tally = {};
    Object.entries(S.votes).forEach(([from, to]) => (tally[to] = tally[to] || []).push(from));
    const max = Math.max(...Object.values(tally).map(v => v.length));
    const list = el('div', 'tally');
    Object.entries(tally)
      .sort((a, b) => b[1].length - a[1].length)
      .forEach(([to, from]) => {
        const r = el('div', 'tally-row');
        const nm = el('span', 'pname');
        if (to === SKIP) nm.append(el('span', 'skip-label', tr('res.skip')));
        else nm.append(nameFrame(to, { fontSize: '14px' }));
        const bar = el('span', 'tbar');
        bar.style.setProperty('--w', String(from.length / max));
        r.append(nm, bar, el('b', 'n', String(from.length)));
        list.append(r);
      });
    card.append(list);
    const det = el('details', 'who-voted');
    det.append(el('summary', null, tr('res.whoVoted')));
    const vl = el('div', 'vote-list');
    Object.entries(S.votes).forEach(([from, to]) => {
      const r = el('div', 'vote-row');
      const a = el('span', 'pname');
      a.append(nameFrame(from, { fontSize: '13px' }));
      const b = el('span', 'pname');
      if (to === SKIP) b.append(el('span', 'skip-label', tr('res.skip')));
      else b.append(nameFrame(to, { fontSize: '13px' }));
      r.append(a, el('span', 'arrow', '→'), b);
      vl.append(r);
    });
    det.append(vl);
    card.append(det);
  }
}

function lastCard(card) {
  if (S.lastId === me.id) {
    card.append(el('h2', null, tr('last.title')), el('p', 'lead', tr('last.lead')));
    const row = el('div', 'row');
    const input = el('input', 'clue-input');
    input.maxLength = 40;
    input.placeholder = tr('last.ph');
    input.setAttribute('aria-label', tr('last.aria'));
    const submit = () => input.value.trim() && toOwner({ t: 'GUESS', text: input.value });
    onEnter(input, submit);
    row.append(input, btn('go', tr('last.go'), submit));
    card.append(row);
    if (document.hasFocus()) requestAnimationFrame(() => input.focus());
  } else {
    const who = el('div', 'who big');
    who.append(avatarFrame(S.lastId, 72));
    card.append(who, el('h2', null, tr('last.title')), el('p', 'lead', tr('last.other')));
  }
}

function endCard(card) {
  const e = S.end;
  const oddWon = e.winner === 'odd';
  const iWon = oddWon ? e.oddIds.includes(me.id) : inRoster() && !e.oddIds.includes(me.id);
  card.append(el('div', `banner ${oddWon ? 'odd' : 'civ'}`, oddWon ? tr('end.odd') : tr('end.civ')));
  if (inRoster()) card.append(el('p', `lead result ${iWon ? 'won' : 'lost'}`, iWon ? tr('end.won') : tr('end.lost')));
  if (e.reason) card.append(el('p', 'muted', tr(e.reason)));
  if (e.guess) card.append(el('p', 'muted', tr('end.guess', { g: e.guess })));
  const words = el('div', 'words');
  words.append(
    el('div', 'w civ', e.civ),
    el('span', 'vs', tr('bar.vs')),
    el('div', 'w odd', e.mode === 'blank' ? tr('bar.noWordEnd') : e.odd)
  );
  card.append(words);
  const odds = el('div', 'odd-list');
  odds.append(el('span', 'muted', e.oddIds.length > 1 ? tr('end.oddOnes') : tr('end.oddOne')));
  e.oddIds.forEach(id => {
    const p = el('span', 'pname');
    p.append(nameFrame(id, { fontSize: '14px', color: '#ef7d57' }));
    odds.append(p);
  });
  card.append(odds);
  const board = el('div', 'board');
  [...S.roster]
    .sort((a, b) => (S.scores[b] || 0) - (S.scores[a] || 0))
    .slice(0, 6)
    .forEach((id, i) => {
      const r = el('div', `score-row r${i + 1}`);
      const p = el('span', 'pname');
      p.append(nameFrame(id, { fontSize: '14px' }));
      r.append(el('b', 'rank', String(i + 1)), p, el('b', 'pts', String(S.scores[id] || 0)), el('span', 'unit', tr('end.pts')));
      board.append(r);
    });
  card.append(board);
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: 'Odd One Out', lang: lang });
  if (rate) card.append(rate);
  if (isOwner()) {
    const row = el('div', 'row');
    const again = btn('go', tr('end.again'), startGame);
    again.disabled = !canStart();
    row.append(again, btn('ghost', tr('end.settings'), () => toLobby('')));
    card.append(row);
  } else {
    card.append(el('p', 'muted', tr('end.wait')));
  }
}

// ---------------------------------------------------------------- log + toast
const logItems = [];
function logLine(d) {
  const line = el('div', `line ${d.kind || 'sys'}`);
  if (d.who) {
    const w = el('span', 'who');
    w.append(nameFrame(d.who, { fontSize: '13px' }));
    line.append(w);
  }
  line.append(el('span', 'txt', d.key ? tr(d.key, d.p || {}) : String(d.text || '')));
  return line;
}
function addLog(d) {
  const log = $('#log');
  logItems.push(d);
  if (logItems.length > 60) logItems.shift();
  log.append(logLine(d));
  while (log.children.length > 60) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}
function redrawLog() {
  const log = $('#log');
  log.innerHTML = '';
  logItems.forEach(d => log.append(logLine(d)));
  log.scrollTop = log.scrollHeight;
}

let toastTimer = 0;
function toast(text, kind = 'bad') {
  const t = $('#toast');
  t.textContent = text;
  t.className = kind;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3000);
}

function onPhaseChange(from, to) {
  if (to === 'WORD') {
    peek = true;
    sound.start();
  }
  if (to === 'VOTE' || to === 'DEFENSE') sound.turn();
  if (from !== to && helpOpen && to !== 'LOBBY') helpOpen = false;
  if (to === 'RESULT') (S.lastOut && S.lastOut.role === 'odd' ? sound.good : sound.reveal)();
  if (to === 'END') {
    const e = S.end;
    const iWon = e && (e.winner === 'odd' ? e.oddIds.includes(me.id) : S.roster.includes(me.id) && !e.oddIds.includes(me.id));
    if (iWon) {
      sound.win();
      confetti(120);
    } else sound.reveal();
  }
}
let lastSpeaker = '';
let lastNext = '';
function speakerPing() {
  const talking = talkPhase() ? S.speakerId : '';
  if (talking === me.id && lastSpeaker !== me.id) sound.turn();
  lastSpeaker = talking;
  // Heads-up one turn early, so nobody is caught with their mic off.
  const nextId = talking ? talkProgress().nextId : '';
  if (nextId === me.id && lastNext !== `${S.game}.${S.round}.${S.phase}.${talking}`) {
    lastNext = `${S.game}.${S.round}.${S.phase}.${talking}`;
    toast(tr('toast.next'), 'info');
    sound.click();
  }
}

// ---------------------------------------------------------------- confetti
const CONFETTI = ['#ffcd75', '#41a6f6', '#a7f070', '#ef7d57', '#73eff7', '#b13e53'];
function confetti(n) {
  if (displayMode === 'MINIMIZED' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = el('div', 'confetti');
  for (let i = 0; i < n; i++) {
    const p = el('i');
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = CONFETTI[i % CONFETTI.length];
    p.style.setProperty('--dx', `${Math.round(Math.random() * 240 - 120)}px`);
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
  const play = (freqs, dur = 0.1, type = 'square', vol = 0.04) => {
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
    start: () => play([392, 523, 659], 0.12),
    turn: () => play([660, 880], 0.1),
    click: () => play([520], 0.05, 'square', 0.03),
    tick: () => play([1200], 0.04, 'square', 0.02),
    good: () => play([523, 784, 1046], 0.12, 'triangle', 0.06),
    reveal: () => play([440, 330], 0.14, 'triangle', 0.05),
    bad: () => play([200, 150], 0.12, 'sawtooth', 0.03),
    win: () => play([523, 659, 784, 1046, 1318], 0.12, 'triangle', 0.06),
  };
})();
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
$('#help-btn').addEventListener('click', () => setHelp(!helpOpen));
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  sound.click();
  window.F4TChangelog.open({ game: 'odd-one-out', lang });
  window.F4TChangelog.label($('#news-btn'), { game: 'odd-one-out', lang });
});
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  setLang(lang === 'vi' ? 'en' : 'vi');
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && helpOpen) setHelp(false);
});

setInterval(() => {
  ownerTick();
  updateTimer();
}, 200);

// ---------------------------------------------------------------- Free4Talk events
window.addEventListener('free4talk:me', e => {
  me = { id: String(e.detail.data.id), role: e.detail.data.role };
  if (isOwner()) loadOwner();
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
    setWatch(me.id, wantWatch);
    ownerPlayers();
  } else toOwner({ t: 'HELLO', watch: wantWatch });
  render();
});

staticText();
render();
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '10px' } });
f4t.sendReady();

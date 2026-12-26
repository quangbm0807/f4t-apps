// Spot the Difference — a Free4Talk External App. Every round the app draws a new
// scene from a seed, twice: the right copy has a few differences. Everyone looks at the
// same pair; the first to tap a difference scores it. The OWNER's browser runs the rounds,
// decides who was first, and broadcasts a public STATE.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const f4t = window.Free4Talk();
const ss = K.session(f4t);
const SC = window.SpotScene;
const ART = window.SpotArt;

const GAME_ID = 'spot-diff';
const GAME_NAME = 'Spot the Difference';
const DIFFS = [5, 7];
const TIMES = [60, 90, 120];
const ROUNDS = [3, 5, 8];
const RESULT_MS = 9000;
const WRONG_MS = 3000;
const REACTS = ['👏', '😂', '😮', '🔥', '👀', '🤔'];
// a ring colour per player, in the order they first scored
const COLORS = ['#d9791f', '#2878d0', '#8a55d6', '#168a5e', '#d23b59', '#00869c', '#b8449c', '#7d5a2a', '#55637f', '#9a7b00'];

const INK = '#23365c'; // names, on the light panels

const I = K.i18n(window.SPOT_I18N, 'spot-lang');
const tr = (k, p) => I.tr(k, p);

let S = {
  phase: 'LOBBY', // LOBBY | PLAY | RESULT | END
  round: 0,
  seed: 0,
  sv: SC.V, // scene version: a client with another one cannot draw the owner's pictures
  settings: { diffs: 5, time: 90, rounds: 5 },
  found: {}, // difference index -> id of the finder
  scores: {}, // id -> differences found in the game
  round_s: {}, // id -> found this round
  color: {}, // id -> colour index
};
let deadline = 0;
let oldScenes = false;

// ---------------------------------------------------------------- owner (game server)
const O = { endsAt: 0, n: 0, react: {}, theme: '', bag: [] }; // bag: themes still to deal before any repeats
function push() {
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  ss.broadcast({ t: 'STATE', s: S, rem });
  applyState(S, rem);
}
function syncTo(id) {
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  ss.send(id, { t: 'STATE', s: S, rem });
}
function toOwner(data) {
  if (ss.isOwner()) onOwner(ss.me.id, data);
  else ss.send(ss.ownerId(), data);
}
function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem('spot-settings') || 'null');
    if (s && typeof s === 'object') {
      if (DIFFS.includes(s.diffs)) S.settings.diffs = s.diffs;
      if (TIMES.includes(s.time)) S.settings.time = s.time;
      if (ROUNDS.includes(s.rounds)) S.settings.rounds = s.rounds;
    }
    const b = JSON.parse(localStorage.getItem('spot-bag') || 'null');
    if (b && Array.isArray(b.bag)) {
      O.bag = b.bag.filter(t => SC.THEMES.includes(t));
      O.theme = typeof b.last === 'string' ? b.last : '';
    }
  } catch (err) {
    /* storage blocked */
  }
}
// every theme once, in shuffled order, before any comes back; never the same theme twice in a row
function nextTheme() {
  O.bag = O.bag.filter(t => SC.THEMES.includes(t) && t !== O.theme);
  if (!O.bag.length) O.bag = K.shuffle(SC.THEMES.filter(t => t !== O.theme));
  O.theme = O.bag.shift();
  try {
    localStorage.setItem('spot-bag', JSON.stringify({ bag: O.bag, last: O.theme }));
  } catch (err) {
    /* storage blocked */
  }
  return O.theme;
}
function saveOwner() {
  try {
    localStorage.setItem('spot-settings', JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
function startRound(n) {
  // the theme comes from the bag; try seeds of that theme until a scene has enough differences
  const theme = nextTheme();
  let seed = 0;
  let sc = null;
  for (let k = 0; k < 40; k++) {
    const s = SC.seedFor(theme);
    const c = SC.make(s, S.settings.diffs, SC.V);
    if (!sc || c.diffs.length > sc.diffs.length) [seed, sc] = [s, c];
    if (sc.diffs.length >= S.settings.diffs) break;
  }
  O.n = sc.diffs.length;
  S.sv = SC.V;
  S.phase = 'PLAY';
  S.round = n;
  S.seed = seed;
  S.found = {};
  S.round_s = {};
  O.endsAt = Date.now() + S.settings.time * 1000;
  push();
}
function endRound() {
  S.phase = 'RESULT';
  O.endsAt = Date.now() + RESULT_MS;
  push();
}
function next() {
  if (S.round >= S.settings.rounds) {
    S.phase = 'END';
    O.endsAt = 0;
    push();
  } else startRound(S.round + 1);
}
function ownerTick() {
  if (!ss.isOwner() || !ss.started || !O.endsAt || Date.now() < O.endsAt) return;
  O.endsAt = 0;
  if (S.phase === 'PLAY') endRound();
  else if (S.phase === 'RESULT') next();
}
function onOwner(from, d) {
  switch (d.t) {
    case 'HELLO':
      syncTo(from);
      break;
    case 'CLAIM': {
      if (S.phase !== 'PLAY' || d.seed !== S.seed || !Number.isInteger(d.k) || d.k < 0 || d.k >= O.n) return;
      if (S.found[d.k]) return ss.isOwner() && from === ss.me.id ? onClient(from, { t: 'TAKEN' }) : ss.send(from, { t: 'TAKEN' });
      if (S.color[from] == null) S.color = { ...S.color, [from]: Object.keys(S.color).length % COLORS.length };
      S.found = { ...S.found, [d.k]: from };
      S.scores = { ...S.scores, [from]: (S.scores[from] || 0) + 1 };
      S.round_s = { ...S.round_s, [from]: (S.round_s[from] || 0) + 1 };
      if (Object.keys(S.found).length >= O.n) endRound();
      else push();
      break;
    }
    case 'REACT': {
      if (!REACTS.includes(d.e)) return;
      const now = Date.now();
      if (now - (O.react[from] || 0) < 700) return;
      O.react[from] = now;
      ss.broadcast({ t: 'REACT', e: d.e });
      onClient(ss.me.id, { t: 'REACT', e: d.e });
      break;
    }
    case 'SET': {
      if (from !== ss.me.id || S.phase === 'PLAY') return;
      const s = { ...S.settings };
      if (DIFFS.includes(d.diffs)) s.diffs = d.diffs;
      if (TIMES.includes(d.time)) s.time = d.time;
      if (ROUNDS.includes(d.rounds)) s.rounds = d.rounds;
      S.settings = s;
      saveOwner();
      push();
      break;
    }
    case 'START':
      if (from !== ss.me.id) return;
      if (S.phase === 'LOBBY' || S.phase === 'END') {
        S.scores = {};
        S.color = {};
        startRound(1);
      } else if (S.phase === 'RESULT') next();
      break;
    case 'ENDROUND':
      if (from === ss.me.id && S.phase === 'PLAY') endRound();
      break;
    case 'LOBBY':
      if (from === ss.me.id && S.phase !== 'PLAY') {
        S.phase = 'LOBBY';
        O.endsAt = 0;
        push();
      }
      break;
    default:
  }
}

// ---------------------------------------------------------------- client
let scene = null; // { seed, sc }
let lockUntil = 0;
let prev = { phase: '', seed: 0, found: 0 };

function sceneFor(seed) {
  if (!scene || scene.seed !== seed) {
    scene = { seed, sc: SC.make(seed, S.settings.diffs) };
    paint();
  }
  return scene.sc;
}
function applyState(s, rem) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  deadline = rem ? Date.now() + rem : 0;
  if (S.sv !== SC.V && !oldScenes) K.toast(tr('toast.update'));
  oldScenes = S.sv !== SC.V; // one of us has a cached copy of another version: the pictures would not match
  if (S.seed) sceneFor(S.seed);
  const nFound = Object.keys(S.found).length;
  if (S.phase === 'PLAY' && prev.seed !== S.seed) {
    sound.start();
    lockUntil = 0;
  } else if (S.phase !== 'LOBBY' && prev.seed === S.seed && nFound > prev.found) {
    const mine = Object.entries(S.found).filter(([, id]) => id === ss.me.id).length;
    const before = prev.mine || 0;
    if (mine > before) {
      sound.good();
      K.toast(tr('toast.found'), 'info');
    } else sound.tone([440, 330], 0.08, 'triangle', 0.04);
  }
  if (S.phase === 'RESULT' && prev.phase === 'PLAY') sound.tone([523, 659], 0.1, 'triangle', 0.05);
  if (S.phase === 'END' && prev.phase && prev.phase !== 'END') {
    const top = standings()[0];
    if (top && top.id === ss.me.id) {
      sound.win();
      K.confetti(80);
    } else sound.good();
  }
  prev = { phase: S.phase, seed: S.seed, found: nFound, mine: Object.values(S.found).filter(id => id === ss.me.id).length };
  render();
}
function onClient(from, d) {
  const fromHost = from === ss.ownerId() || from === ss.me.id;
  if (!fromHost) return;
  if (d.t === 'STATE') applyState(d.s, d.rem);
  if (d.t === 'REACT') floatReact(d.e);
  if (d.t === 'TAKEN') K.toast(tr('toast.taken'), 'info');
}

// A tap on either picture, in scene units.
function tapAt(x, y, pic) {
  if (S.phase !== 'PLAY' || !scene) return;
  if (oldScenes) return K.toast(tr('toast.update'));
  if (Date.now() < lockUntil) return K.toast(tr('toast.wait'));
  const diffs = scene.sc.diffs;
  const hit = diffs.findIndex(d => {
    const [bx, by, bw, bh] = d.box;
    const pad = 4 + Math.max(0, 20 - Math.min(bw, bh)) / 2; // small things get a bigger target
    return x >= bx - pad && x < bx + bw + pad && y >= by - pad && y < by + bh + pad;
  });
  if (hit >= 0) {
    if (S.found[hit]) return K.toast(tr('toast.taken'), 'info');
    toOwner({ t: 'CLAIM', seed: S.seed, k: hit });
    return;
  }
  lockUntil = Date.now() + WRONG_MS;
  sound.bad();
  K.toast(tr('toast.wrong'));
  missMark(pic, x, y);
  renderLock();
}

// ---------------------------------------------------------------- pictures
let scale = 0; // css px per scene unit
let painted = { sc: null, px: 0 }; // what the canvases show
let paintRun = 0;
async function paint() {
  if (!scene || !scale) return;
  const { sc } = scene;
  // sharp on any screen, but never more than 1.3M pixels per picture
  const px = Math.min(scale * Math.min(2, window.devicePixelRatio || 1), 5.4);
  // a small change of size (the result strip comes and goes) only stretches the canvas
  if (painted.sc === sc && px < painted.px * 1.12 && px > painted.px * 0.6) return;
  const run = ++paintRun;
  if (!ART.ready(sc)) await ART.load(sc);
  if (run !== paintRun) return; // a newer round or size came in meanwhile
  painted = { sc, px };
  ['#pic-l', '#pic-r'].forEach((id, i) => ART.draw($(`${id} canvas`), sc, i === 1, px));
  keys.marks = '';
  renderMarks();
}
// The pictures take all the room the other rows leave, side by side or stacked, whichever is bigger.
function fitPics() {
  const app = $('#app');
  const cs = getComputedStyle(app);
  const gap = parseFloat(cs.rowGap) || 0;
  let h = app.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
  ['#top', '#timer', '#result', '#side'].forEach(q => {
    const r = $(q).offsetHeight;
    if (r) h -= r + gap;
  });
  const w = app.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const side = Math.min((w - gap) / 2 / SC.W, h / SC.H);
  const stack = Math.min(w / SC.W, (h - gap) / 2 / SC.H);
  const next = Math.max(0.3, side, stack);
  $('#pics').classList.toggle('stacked', stack > side);
  if (Math.abs(next - scale) < 0.004) return;
  scale = next;
  document.querySelectorAll('.pic').forEach(p => {
    p.style.width = `${Math.floor(SC.W * scale)}px`;
    p.style.height = `${Math.floor(SC.H * scale)}px`;
  });
  paint();
}
const watchSize = new ResizeObserver(() => fitPics());
['#app', '#top', '#timer', '#result', '#side'].forEach(q => watchSize.observe($(q)));
document.querySelectorAll('.pic').forEach(p =>
  p.addEventListener('click', e => {
    const r = p.getBoundingClientRect();
    tapAt(((e.clientX - r.left) / r.width) * SC.W, ((e.clientY - r.top) / r.height) * SC.H, p);
  })
);
function missMark(pic, x, y) {
  const m = el('i', 'miss');
  m.style.left = `${(x / SC.W) * 100}%`;
  m.style.top = `${(y / SC.H) * 100}%`;
  pic.querySelector('.marks').append(m);
  setTimeout(() => m.remove(), 900);
}
function renderLock() {
  document.body.classList.toggle('locked', Date.now() < lockUntil);
}

const keys = { head: '', over: '', marks: '', score: '' };
function renderMarks() {
  if (!scene) return;
  const k = [S.seed, JSON.stringify(S.found), S.phase].join('|');
  if (k === keys.marks) return;
  keys.marks = k;
  const reveal = S.phase === 'RESULT' || S.phase === 'END';
  document.querySelectorAll('.pic .marks').forEach(layer => {
    layer.replaceChildren();
    scene.sc.diffs.forEach((d, i) => {
      const who = S.found[i];
      if (!who && !reveal) return;
      const [bx, by, bw, bh] = d.box;
      const r = el('i', who ? 'ring' : 'ring missed');
      const pad = 4;
      r.style.left = `${((bx - pad) / SC.W) * 100}%`;
      r.style.top = `${((by - pad) / SC.H) * 100}%`;
      r.style.width = `${((bw + 2 * pad) / SC.W) * 100}%`;
      r.style.height = `${((bh + 2 * pad) / SC.H) * 100}%`;
      if (who) r.style.setProperty('--rc', COLORS[S.color[who] || 0]);
      layer.append(r);
    });
  });
}

// ---------------------------------------------------------------- render
let helpOpen = false;
function render() {
  document.body.classList.toggle('mini', ss.displayMode === 'MINIMIZED');
  renderHead();
  renderMarks();
  renderScores();
  renderOverlay();
  updateTimer();
}
function renderHead() {
  const n = scene ? scene.sc.diffs.length : S.settings.diffs;
  const left = n - Object.keys(S.found).length;
  const k = [I.lang, S.phase, S.round, S.settings.rounds, left, Object.values(S.found).join(), ss.isOwner()].join('|');
  if (k === keys.head) return;
  keys.head = k;
  $('#phase').replaceChildren(el('b', null, tr(`phase.${S.phase}`, { n: S.round, m: S.settings.rounds })));
  const h = $('#headline');
  h.replaceChildren();
  if (S.phase === 'LOBBY') h.append(el('span', 'title', GAME_NAME));
  else if (S.phase === 'PLAY') {
    h.append(el('span', 'what', tr('head.play', { n })), foundDots(n));
  } else h.append(el('span', 'what', tr(S.phase === 'END' ? 'head.end' : 'head.result')));
  $('#end-btn').replaceChildren(...(S.phase === 'PLAY' && ss.isOwner() ? [btn('ghost small', tr('btn.endRound'), () => toOwner({ t: 'ENDROUND' }))] : []));
}
// one dot per difference, in the colour of whoever found it
function foundDots(n) {
  const dots = el('span', 'dots');
  const who = Object.values(S.found);
  for (let i = 0; i < n; i++) {
    const d = el('i', who[i] ? 'on' : '');
    if (who[i]) d.style.background = COLORS[S.color[who[i]] || 0];
    dots.append(d);
  }
  return dots;
}
function standings() {
  return Object.entries(S.scores)
    .map(([id, s]) => ({ id, s }))
    .sort((a, b) => b.s - a.s);
}
function renderScores() {
  const ids = ss.allIds();
  const rows = ids.map(id => ({ id, s: S.scores[id] || 0, r: S.round_s[id] || 0 })).sort((a, b) => b.s - a.s || b.r - a.r);
  const k = [I.lang, rows.map(r => `${r.id}:${r.s}:${r.r}:${S.color[r.id]}`).join(','), S.phase].join('|');
  if (k === keys.score) return;
  keys.score = k;
  const box = $('#scores');
  let ol = box.querySelector('ol');
  if (!ol) box.replaceChildren((ol = el('ol')));
  box.setAttribute('aria-label', tr('side.score'));
  // rows are kept per player and only re-ordered, so their name iframes never reload
  K.keyed(
    ol,
    rows.map(r => r.id),
    id => {
      const li = el('li');
      const nm = el('span', 'r-name');
      nm.append(K.nameFrame(f4t, id, { fontSize: '14px', color: INK }));
      const pic = el('span', 'who');
      pic.append(K.avatarFrame(f4t, id, 32));
      li.append(pic, nm, el('span', 'plus num'), el('b', 'num'));
      return li;
    },
    (li, id, i) => {
      const r = rows[i];
      li.className = id === ss.me.id ? 'me' : '';
      li.style.setProperty('--rc', S.color[id] != null ? COLORS[S.color[id]] : '#c3d3e6');
      const plus = li.children[2];
      plus.hidden = !((S.phase === 'PLAY' || S.phase === 'RESULT') && r.r);
      plus.textContent = `+${r.r}`;
      li.lastChild.textContent = String(r.s);
    }
  );
}

// ---------------------------------------------------------------- overlay cards
function setHelp(on) {
  helpOpen = on;
  keys.over = '';
  renderOverlay();
}
const SETTING_FIELDS = [
  ['diffs', 'set.diffs', DIFFS, v => String(v)],
  ['time', 'set.time', TIMES, v => tr('fmt.sec', { n: v })],
  ['rounds', 'set.rounds', ROUNDS, v => String(v)],
];
function settingsGrid() {
  const grid = el('div', 'settings');
  SETTING_FIELDS.forEach(([key, label, values, fmt]) => {
    const row = el('div', 'set');
    row.append(el('span', 'set-k', tr(label)));
    if (ss.isOwner()) {
      const opts = el('div', 'opts');
      values.forEach(v => {
        const b = el('button', `opt${S.settings[key] === v ? ' on' : ''}`);
        b.append(K.digits(fmt(v)));
        b.type = 'button';
        b.onclick = () => {
          sound.click();
          toOwner({ t: 'SET', [key]: v });
        };
        opts.append(b);
      });
      row.append(opts);
    } else {
      const v = el('b', 'set-v');
      v.append(K.digits(fmt(S.settings[key])));
      row.append(v);
    }
    grid.append(row);
  });
  return grid;
}
function stepsRow() {
  const r = el('div', 'steps');
  ['lobby.s1', 'lobby.s2', 'lobby.s3'].forEach((k, i) => {
    const s = el('div', 'step');
    s.append(el('b', 'num', String(i + 1)), el('span', null, tr(k)));
    r.append(s);
  });
  return r;
}
function lobbyCard(card) {
  card.append(el('h1', null, GAME_NAME), el('p', 'lead', tr('lobby.sub')), stepsRow(), settingsGrid());
  const cl = el('p', 'count-line');
  cl.append(K.digits(tr('lobby.players', { n: ss.allIds().length })));
  card.append(cl);
  if (ss.isOwner()) card.append(btn('go big', tr('btn.start'), () => toOwner({ t: 'START' })));
  else card.append(el('p', 'muted wait', tr('lobby.waitHost')));
}
function rankList(rows) {
  const ol = el('ol', 'ranks');
  rows.forEach((r, i) => {
    const li = el('li', r.id === ss.me.id ? 'me' : '');
    li.append(el('b', 'num rk', ['🥇', '🥈', '🥉'][i] || String(i + 1)));
    const nm = el('span', 'r-name');
    nm.append(K.nameFrame(f4t, r.id, { fontSize: '15px', color: INK }));
    li.append(nm);
    li.append(el('b', 'num tot', String(S.scores[r.id] || 0)));
    ol.append(li);
  });
  return ol;
}
// The result card sits under the pictures, so the blinking missed differences stay visible.
function resultCard(card) {
  const n = scene ? scene.sc.diffs.length : 0;
  const missed = n - Object.keys(S.found).length;
  const text = el('div', 'res-text');
  text.append(el('h2', null, missed ? tr('res.missed', { n: missed }) : tr('res.all')), el('p', 'res-next'));
  card.append(text, foundDots(n));
  if (ss.isOwner()) card.append(btn('go small', tr('btn.next'), () => toOwner({ t: 'START' })));
}
function endCard(card) {
  const st = standings();
  card.append(el('h2', null, tr('head.end')));
  if (st[0]) {
    const champ = el('div', 'champ');
    const pic = el('span', 'who big');
    pic.append(K.avatarFrame(f4t, st[0].id, 64));
    champ.append(el('span', 'crown', '👑'), pic);
    const nm = el('div', 'champ-name');
    nm.append(K.nameFrame(f4t, st[0].id, { fontSize: '18px', color: INK, textAlign: 'center' }));
    champ.append(nm, el('span', 'muted', tr('res.winner')));
    card.append(champ, rankList(st));
  }
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) card.append(rate);
  if (ss.isOwner()) {
    const row = el('div', 'row');
    row.append(btn('ghost', tr('btn.lobby'), () => toOwner({ t: 'LOBBY' })), btn('go', tr('btn.again'), () => toOwner({ t: 'START' })));
    card.append(row);
  }
}
function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, tr('help.title')));
  const mic = el('p', 'mic-note');
  mic.append(el('b', null, tr('help.micB')), tr('help.mic'));
  card.append(mic);
  const list = el('dl', 'rules');
  for (let i = 1; i <= 4; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
  card.append(list, K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btn('go', tr('help.ok'), () => setHelp(false)));
}
function renderOverlay() {
  const ov = $('#overlay');
  const res = $('#result');
  const k = [I.lang, helpOpen, S.phase, S.round, JSON.stringify(S.settings), ss.allIds().length, ss.isOwner(), S.phase === 'RESULT' ? JSON.stringify(S.round_s) : ''].join('|');
  if (k === keys.over) return;
  keys.over = k;
  // result: a strip under the pictures; lobby, end and help: a card over everything
  res.hidden = !(S.phase === 'RESULT' && !helpOpen);
  res.replaceChildren();
  if (!res.hidden) resultCard(res);
  const show = helpOpen || S.phase === 'LOBBY' || S.phase === 'END';
  ov.hidden = !show;
  ov.replaceChildren();
  if (!show) return;
  const card = el('div', 'card');
  if (helpOpen) helpCard(card);
  else if (S.phase === 'LOBBY') lobbyCard(card);
  else endCard(card);
  ov.append(card);
}

// ---------------------------------------------------------------- timer
let lastTick = 0;
function updateTimer() {
  renderLock();
  const t = $('#timer');
  const left = deadline ? Math.max(0, deadline - Date.now()) : 0;
  const s = Math.ceil(left / 1000);
  const next = document.querySelector('.res-next');
  if (next) next.textContent = deadline ? tr(S.round >= S.settings.rounds ? 'res.finalIn' : 'res.next', { n: s }) : tr('res.wait');
  if (S.phase !== 'PLAY' || !deadline) {
    t.hidden = true;
    return;
  }
  t.hidden = false;
  t.querySelector('span').textContent = String(s);
  t.querySelector('b').style.transform = `scaleX(${Math.min(1, left / (S.settings.time * 1000)).toFixed(3)})`;
  t.classList.toggle('low', s <= 10);
  if (s <= 5 && s > 0 && s !== lastTick) {
    lastTick = s;
    sound.tick();
  }
}

// ---------------------------------------------------------------- cheers
let lastReact = 0;
function buildReacts() {
  const re = $('#reacts');
  REACTS.forEach(e => {
    const b = el('button', 'react', e);
    b.type = 'button';
    b.onclick = () => {
      if (Date.now() - lastReact < 700) return;
      lastReact = Date.now();
      toOwner({ t: 'REACT', e });
    };
    re.append(b);
  });
}
function floatReact(e) {
  if (ss.displayMode === 'MINIMIZED') return;
  const f = el('span', 'float', e);
  f.style.left = `${10 + Math.random() * 80}%`;
  $('#fx').append(f);
  setTimeout(() => f.remove(), 2200);
}

// ---------------------------------------------------------------- static text + wiring
// background music (CC0, see assets/music/CREDITS.md) and the volume panel
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.16 } }) : null;
if (music) music.play('theme');
const audioCtl = window.F4TAudio ? window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang }) : null;

function staticText() {
  document.documentElement.lang = I.lang;
  if (audioCtl) audioCtl.refresh();
  $('#lang-btn').textContent = `🌐 ${tr('lang.btn')}`;
  $('#lang-btn').title = tr('lang.title');
  $('#help-btn').title = tr('help.btn');
  $('#help-btn').setAttribute('aria-label', tr('help.btn'));
  $('#cheer').setAttribute('aria-label', tr('side.react'));
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
}
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  I.set(I.lang === 'vi' ? 'en' : 'vi');
  staticText();
  keys.head = keys.over = keys.score = '';
  render();
});
$('#help-btn').addEventListener('click', () => setHelp(!helpOpen));
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  sound.click();
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && helpOpen) setHelp(false);
});
setInterval(() => {
  ownerTick();
  updateTimer();
}, 200);

window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  if (ss.isOwner()) loadOwner();
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (ss.started && ss.isOwner()) push();
  else render();
});
window.addEventListener('free4talk:display-mode', e => {
  ss.displayMode = e.detail.data;
  sound.mute(ss.displayMode === 'MINIMIZED');
  if (music) music.mute(ss.displayMode === 'MINIMIZED');
  render();
  fitPics();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (ss.isOwner()) onOwner(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  if (ss.isOwner()) push();
  else toOwner({ t: 'HELLO' });
  render();
});

// test hook
window.__spot = { ART, get S() { return S; }, get scene() { return scene && scene.sc; }, isOwner: () => ss.isOwner(), toOwner, SC };

// lobby preview: a scene to look at while waiting
scene = { seed: -1, sc: SC.make(SC.seedFor(K.shuffle(SC.THEMES.slice())[0]), 5) };
buildReacts();
staticText();
render();
fitPics();
f4t.sendReady();

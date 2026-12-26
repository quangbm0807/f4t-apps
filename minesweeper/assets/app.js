// Pixel Mines — a Free4Talk External App (minesweeper race). Everyone in the room gets
// the SAME minefield from one seed, with the same safe start already open. Each player
// digs on their own screen and reports progress; the OWNER's browser runs the rounds,
// the clock and the leaderboard. A mine does not knock you out: it freezes you for 5 s.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'minesweeper';
const GAME_NAME = 'Pixel Mines';
const SIZES = { easy: [9, 9, 10], mid: [12, 16, 30], hard: [16, 22, 70] };
const TIMES = [120, 180, 300, 0]; // 0 = no time limit
const ROUNDS = [1, 3, 5];
const RESULT_MS = 10000;
const RUSH_MS = 30000; // time left for everyone once the first player clears the field
const FREEZE_MS = 5000;
const BOOM_COST = 15;
const REACTS = ['👏', '😂', '😮', '🔥', '💥', '🐢'];

const I = K.i18n(window.MINES_I18N, 'mines-lang');
const tr = (k, p) => I.tr(k, p);

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | RESULT | END
  round: 0,
  seed: 0,
  settings: { size: 'mid', time: 180, rounds: 3 },
  prog: {}, // id -> { p: safe squares open, s: score, d: done, at: ms into the round when done, b: booms }
  total: {}, // id -> score over the game
  res: [], // last round: [{ id, p, s, d, at }] best first
  rush: '', // id of the first player who cleared this round
  watch: [], // ids who only watch: no board, not ranked
};
let deadline = 0;

// ---------------------------------------------------------------- owner (game server)
const O = { endsAt: 0, startedAt: 0, pt: 0 };
function push() {
  clearTimeout(O.pt);
  O.pt = 0;
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  ss.broadcast({ t: 'STATE', s: S, rem });
  applyState(S, rem);
}
function pushSoon() {
  if (!O.pt) O.pt = setTimeout(push, 250);
}
function syncTo(id) {
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  ss.send(id, { t: 'STATE', s: S, rem });
}
function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem('mines-settings') || 'null');
    if (s && typeof s === 'object') {
      if (SIZES[s.size]) S.settings.size = s.size;
      if (TIMES.includes(s.time)) S.settings.time = s.time;
      if (ROUNDS.includes(s.rounds)) S.settings.rounds = s.rounds;
    }
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem('mines-settings', JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}

function startRound(n) {
  S.phase = 'PLAY';
  S.round = n;
  S.seed = (Math.random() * 2 ** 31) | 0;
  S.prog = {};
  S.rush = '';
  O.startedAt = Date.now();
  O.endsAt = S.settings.time ? Date.now() + S.settings.time * 1000 : 0; // time 0 = no limit
  push();
}
function endRound() {
  const ids = Object.keys(S.prog);
  S.res = ids
    .map(id => ({ id, ...S.prog[id] }))
    .sort((a, b) => b.s - a.s || (b.d ? 1 : 0) - (a.d ? 1 : 0) || (a.at || 1e9) - (b.at || 1e9));
  S.res.forEach(r => (S.total[r.id] = (S.total[r.id] || 0) + r.s));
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
function allDone() {
  const ids = ss.allIds().filter(id => !(S.watch || []).includes(id));
  return ids.length > 0 && ids.every(id => S.prog[id] && S.prog[id].d);
}

// Watching works like leaving the race, playing like joining it late: allowed any time.
function setWatch(id, on) {
  const w = (S.watch || []).filter(x => ss.allIds().includes(x) || x === id);
  if (on === w.includes(id)) {
    S.watch = w;
    return syncTo(id);
  }
  S.watch = on ? [...w, id] : w.filter(x => x !== id);
  if (on && S.prog[id]) {
    const p = { ...S.prog };
    delete p[id];
    S.prog = p;
  }
  push();
  if (S.phase === 'PLAY' && allDone()) endRound();
}
function onOwner(from, d) {
  switch (d.t) {
    case 'HELLO':
      if (d.watch) setWatch(from, true);
      else syncTo(from);
      break;
    case 'SEAT':
      setWatch(from, !!d.watch);
      break;
    case 'BENCH': {
      // the room owner moves someone who is away to the watchers
      const id = String(d.id || '');
      if (from !== ss.ownerId() || id === from || !ss.allIds().includes(id)) return;
      setWatch(id, true);
      ss.send(id, { t: 'BENCHED' });
      break;
    }
    case 'PROG': {
      if (S.phase !== 'PLAY' || d.r !== S.round || d.seed !== S.seed || (S.watch || []).includes(from)) return;
      const p = Math.max(0, Math.min(400, d.p | 0));
      const bm = Math.max(0, Math.min(99, d.b | 0));
      const sc = Math.max(-9999, Math.min(99999, d.s | 0));
      const was = S.prog[from];
      const done = !!d.d;
      S.prog = { ...S.prog, [from]: { p, s: sc, b: bm, d: done, at: done ? (was && was.at) || Date.now() - O.startedAt : 0 } };
      if (done && !S.rush) {
        S.rush = from;
        if (O.endsAt && O.endsAt - Date.now() > RUSH_MS) O.endsAt = Date.now() + RUSH_MS;
        push();
      } else pushSoon();
      if (allDone()) endRound();
      break;
    }
    case 'REACT': {
      if (!REACTS.includes(d.e)) return;
      const now = Date.now();
      O.react = O.react || {};
      if (now - (O.react[from] || 0) < 700) return;
      O.react[from] = now;
      ss.broadcast({ t: 'REACT', e: d.e });
      onClient(ss.me.id, { t: 'REACT', e: d.e });
      break;
    }
    // host only
    case 'SET': {
      if (from !== ss.me.id || S.phase === 'PLAY') return;
      const s = { ...S.settings };
      if (SIZES[d.size]) s.size = d.size;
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
        S.total = {};
        S.res = [];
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
function toOwner(data) {
  if (ss.isOwner()) onOwner(ss.me.id, data);
  else ss.send(ss.ownerId(), data);
}


// ---------------------------------------------------------------- the field (local)
let B = null; // { r, seed, R, C, M, mine: Uint8Array, num, open, flag, opened, total, score, booms, done, frozenUntil }

function newBoard(round, seed) {
  const [R, C, M] = SIZES[S.settings.size];
  const rand = K.rng(seed);
  const N = R * C;
  // the safe start: a seeded square, with its 3x3 block kept free of mines
  const start = Math.floor(rand() * N);
  const sr = Math.floor(start / C);
  const sc = start % C;
  const near = i => Math.abs(Math.floor(i / C) - sr) <= 1 && Math.abs((i % C) - sc) <= 1;
  const spots = K.shuffle([...Array(N).keys()].filter(i => !near(i)), rand).slice(0, M);
  const mine = new Uint8Array(N);
  spots.forEach(i => (mine[i] = 1));
  const num = new Uint8Array(N);
  for (let i = 0; i < N; i++) num[i] = neighbours(i, R, C).filter(j => mine[j]).length;
  B = { r: round, seed, R, C, M, mine, num, open: new Uint8Array(N), flag: new Uint8Array(N), opened: 0, total: N - M, score: 0, booms: 0, done: false, frozenUntil: 0, flagMode: B ? B.flagMode : false };
  flood(start, false);
  B.score = 0; // the free start scores nothing
  buildBoardDom();
}
function neighbours(i, R, C) {
  const r = Math.floor(i / C);
  const c = i % C;
  const out = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr;
      const cc = c + dc;
      if (rr >= 0 && cc >= 0 && rr < R && cc < C) out.push(rr * C + cc);
    }
  return out;
}
// open a safe square; blanks spread to their neighbours. Returns squares opened.
function flood(i, score = true) {
  const stack = [i];
  let n = 0;
  while (stack.length) {
    const k = stack.pop();
    if (B.open[k] || B.flag[k] || B.mine[k]) continue;
    B.open[k] = 1;
    n += 1;
    if (!B.num[k]) neighbours(k, B.R, B.C).forEach(j => !B.open[j] && stack.push(j));
  }
  B.opened += n;
  if (score) B.score += n;
  return n;
}

function timeLeft() {
  return deadline ? Math.max(0, deadline - Date.now()) : 0;
}
const watching = () => (S.watch || []).includes(ss.me.id);
function canPlay() {
  return !watching() && S.phase === 'PLAY' && B && B.r === S.round && B.seed === S.seed && !B.done && (!S.settings.time || timeLeft() > 0);
}
const frozen = () => B && Date.now() < B.frozenUntil;
function report() {
  toOwner({ t: 'PROG', r: B.r, seed: B.seed, p: B.opened, s: B.score, b: B.booms, d: B.done });
}

function boom(i) {
  B.booms += 1;
  B.score -= BOOM_COST;
  B.flag[i] = 2; // an exploded mine stays shown, and counts as found
  B.frozenUntil = Date.now() + FREEZE_MS;
  lastBoom = i;
  sound.tone([180, 120, 80], 0.14, 'sawtooth', 0.06);
  K.toast(tr('toast.boom'));
  const b = $('#board');
  b.classList.remove('quake');
  void b.offsetWidth;
  b.classList.add('quake');
}
let lastBoom = -1;

function dig(i) {
  if (B.open[i] || B.flag[i]) return 0;
  if (B.mine[i]) {
    boom(i);
    return -1;
  }
  return flood(i);
}
function tap(i, flagIt) {
  if (!canPlay() || frozen()) return;
  if (B.open[i]) {
    // chord: a number with all its mines flagged opens the rest around it
    const around = neighbours(i, B.R, B.C);
    if (!B.num[i] || around.filter(j => B.flag[j]).length !== B.num[i]) return;
    let opened = 0;
    for (const j of around) {
      const r = dig(j);
      if (r < 0) break;
      opened += r;
    }
    if (opened) sound.tone([520, 700], 0.05, 'triangle', 0.04);
  } else if (flagIt) {
    if (B.flag[i] === 2) return;
    B.flag[i] = B.flag[i] ? 0 : 1;
    sound.tone([B.flag[i] ? 880 : 440], 0.05, 'square', 0.03);
  } else {
    if (B.flag[i]) return;
    const r = dig(i);
    if (r > 0) sound.tone(r > 1 ? [520, 660, 780] : [600], 0.05, 'triangle', 0.04);
  }
  if (B.opened >= B.total && !B.done) {
    B.done = true;
    const bonus = 2 * Math.ceil(timeLeft() / 1000);
    B.score += bonus;
    sound.win();
    K.confetti(70);
    K.toast(tr(bonus ? 'toast.cleared' : 'toast.clearedFree', { n: bonus }), 'info');
  }
  report();
  renderCells();
  renderMe();
}

// ---------------------------------------------------------------- render: field
// 8x8 pixel sprites for the mine and the flag
const SPR = {
  mine: ['...k....', '.k.kk.k.', '..kkkk..', 'kkkwkkkk', '.kkkkkk.', '..kkkk..', '.k.kk.k.', '...k....'],
  flag: ['..rr....', '..rrrr..', '..rrrrr.', '..rrr...', '..k.....', '..k.....', '.kkkk...', 'kkkkkk..'],
};
const PAL = { k: '#1a1c2c', w: '#f4f4f4', r: '#b13e53' };
function sprite(name) {
  let rects = '';
  SPR[name].forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && (rects += `<rect x='${x}' y='${y}' width='1' height='1' fill='${PAL[ch]}'/>`)));
  return `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'>${rects}</svg>`)}")`;
}
document.documentElement.style.setProperty('--spr-mine', sprite('mine'));
document.documentElement.style.setProperty('--spr-flag', sprite('flag'));

let cells = [];
function buildBoardDom() {
  const b = $('#board');
  b.replaceChildren();
  b.style.setProperty('--R', B.R);
  b.style.setProperty('--C', B.C);
  cells = [];
  for (let i = 0; i < B.R * B.C; i++) {
    const c = el('button', 'cell');
    c.type = 'button';
    c.tabIndex = -1;
    c.dataset.i = i;
    b.append(c);
    cells.push({ e: c, k: '' });
  }
  fitBoard();
  renderCells();
}
function renderCells() {
  if (!B || !cells.length) return;
  const reveal = S.phase !== 'PLAY' || B.done || (S.settings.time && timeLeft() <= 0);
  for (let i = 0; i < cells.length; i++) {
    let cls = 'cell';
    let txt = '';
    if (B.open[i]) {
      cls += ' open';
      if (B.num[i]) {
        cls += ` n${B.num[i]}`;
        txt = String(B.num[i]);
      }
    } else if (B.flag[i] === 2) cls += ' mine boom';
    else if (B.flag[i]) cls += reveal && !B.mine[i] ? ' flag wrong' : ' flag';
    else if (reveal && B.mine[i]) cls += ' mine shown';
    const k = cls + txt;
    if (cells[i].k !== k) {
      cells[i].k = k;
      cells[i].e.className = cls;
      cells[i].e.textContent = txt;
    }
  }
  const b = $('#board');
  b.classList.toggle('locked', !canPlay());
  b.classList.toggle('frozen', frozen());
  b.classList.toggle('flagging', !!B.flagMode);
}
// the board loop also redraws the board when the clock runs out
const renderTiles = renderCells;
function fitBoard() {
  if (!B) return;
  const w = $('#board-wrap');
  const s = Math.max(14, Math.floor(Math.min(w.clientWidth / B.C, w.clientHeight / B.R)));
  $('#board').style.setProperty('--s', `${s}px`);
}
new ResizeObserver(() => fitBoard()).observe($('#board-wrap'));
$('#board').addEventListener('click', e => {
  const c = e.target.closest('.cell');
  if (c) tap(+c.dataset.i, !!(B && B.flagMode));
});
$('#board').addEventListener('contextmenu', e => {
  e.preventDefault();
  const c = e.target.closest('.cell');
  if (c) tap(+c.dataset.i, true);
});

// ---------------------------------------------------------------- client state
let prev = { phase: '', round: 0, seed: 0, rush: '' };
function applyState(s, rem) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  deadline = rem ? Date.now() + rem : 0;
  if (S.phase === 'PLAY' && (!B || B.r !== S.round || B.seed !== S.seed)) {
    const late = prev.phase === '' || (prev.phase === 'PLAY' && prev.seed !== S.seed && prev.round === S.round);
    newBoard(S.round, S.seed);
    sound.start();
    if (late && !watching() && rem < S.settings.time * 1000 - 3000) K.toast(tr('toast.late'), 'info');
  }
  if (S.phase === 'PLAY' && S.rush && S.rush !== prev.rush && prev.seed === S.seed) {
    if (S.rush === ss.me.id) K.toast(tr('toast.firstMe'), 'info');
    else {
      K.toast(tr(S.settings.time ? 'toast.first' : 'toast.firstFree'));
      sound.tone([880, 660, 880], 0.08);
    }
  }
  if (S.phase === 'RESULT' && prev.phase === 'PLAY') sound.good();
  if (S.phase === 'END' && prev.phase !== 'END' && prev.phase) {
    const top = standings()[0];
    if (top && top.id === ss.me.id) {
      sound.win();
      K.confetti(80);
    } else sound.good();
  }
  prev = { phase: S.phase, round: S.round, seed: S.seed, rush: S.rush };
  render();
}

function onClient(from, d) {
  const fromHost = from === ss.ownerId() || from === ss.me.id;
  if (!fromHost) return;
  if (d.t === 'STATE') applyState(d.s, d.rem);
  if (d.t === 'REACT') floatReact(d.e);
  if (d.t === 'BENCHED') benched();
}

// ---------------------------------------------------------------- render
const keys = { head: '', side: '', over: '' };
let helpOpen = false;

function render() {
  document.body.classList.toggle('mini', ss.displayMode === 'MINIMIZED');
  const bw = $('#board-wrap');
  bw.classList.toggle('watching', watching() && S.phase === 'PLAY');
  bw.dataset.watch = tr('watch.board');
  renderHead();
  renderTiles();
  renderMe();
  renderRace();
  renderOverlay();
  updateTimer();
}

function renderHead() {
  const fz = frozen() ? Math.ceil((B.frozenUntil - Date.now()) / 1000) : 0;
  const k = [I.lang, S.phase, S.round, S.settings.rounds, B && B.done, fz].join('|');
  if (k === keys.head) return;
  keys.head = k;
  const m = S.settings.rounds;
  $('#phase').replaceChildren(el('b', null, tr(`phase.${S.phase}`, { n: S.round, m })));
  const h = $('#headline');
  h.replaceChildren();
  if (S.phase === 'LOBBY') h.append(el('span', 'title', 'PIXEL MINES'));
  else if (S.phase === 'PLAY') {
    if (fz) h.append(el('span', 'boomtxt', tr('head.boom', { n: fz })));
    else h.append(el('span', B && B.done ? 'ok' : '', tr(B && B.done ? 'head.done' : 'head.play')));
  } else h.append(el('span', null, tr(S.phase === 'END' ? 'head.end' : 'head.result')));
}

// ---------------------------------------------------------------- play / watch (each player)
const WATCH_KEY = 'mines-watch';
let wantWatch = (() => {
  try {
    return localStorage.getItem(WATCH_KEY) === '1';
  } catch (err) {
    return false;
  }
})();
function setWant(on) {
  wantWatch = on;
  try {
    localStorage.setItem(WATCH_KEY, on ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
  toOwner({ t: 'SEAT', watch: on });
}
const watchBtn = () => btn(watching() ? 'go small' : 'ghost small', tr(watching() ? 'watch.play' : 'watch.watch'), () => setWant(!watching()));
// the room owner can move a player who is away (but still counted in) to the watchers
const canBench = id => ss.isOwner() && id !== ss.me.id && ss.allIds().includes(id) && !(S.watch || []).includes(id);
function benchBtn(id) {
  const b = el('button', 'pl-bench', '👁');
  b.type = 'button';
  b.title = tr('bench.title');
  b.setAttribute('aria-label', b.title);
  b.onclick = e => {
    e.stopPropagation();
    sound.click();
    askBench(id);
  };
  return b;
}
// a mis-tap would bench someone who is playing, so ask first
function askBench(id) {
  const who = el('div', 'ask-who');
  who.append(K.nameFrame(f4t, id, { fontSize: '15px', textAlign: 'center' }));
  K.confirm({ title: tr('bench.ask'), body: who, text: tr('bench.askText'), yes: tr('bench.yes'), no: tr('bench.no'), onYes: () => toOwner({ t: 'BENCH', id }) });
}
// I was moved to the watchers: remember it like my own choice, and say so
function benched() {
  if (wantWatch && watching()) return;
  setWant(true);
  K.toast(tr('bench.you'), 'info');
}
function renderMe() {
  const box = $('#me');
  box.replaceChildren(el('h2', null, tr('side.me')));
  if (watching()) {
    box.append(el('p', 'muted small watch-note', tr('watch.note')));
    if (S.phase !== 'LOBBY') box.append(watchBtn());
    return;
  }
  const stats = el('div', 'stats');
  const stat = (k, v) => {
    const s = el('div', 'stat');
    s.append(el('span', 'k', tr(k)), el('b', 'num', String(v)));
    return s;
  };
  const playing = B && B.r === S.round && B.seed === S.seed && S.phase !== 'LOBBY';
  const flags = playing ? B.flag.reduce((a, v) => a + (v ? 1 : 0), 0) : 0;
  stats.append(
    stat('st.score', playing ? B.score : 0),
    stat('st.left', playing ? B.M - flags : '-'),
    stat('st.boom', playing ? B.booms : 0)
  );
  box.append(stats);
  if (S.phase === 'PLAY') {
    const row = el('div', 'row');
    const fm = !!(B && B.flagMode);
    row.append(
      btn(fm ? 'on small' : 'ghost small', tr(fm ? 'btn.dig' : 'btn.flag'), () => {
        if (!B) return;
        B.flagMode = !B.flagMode;
        renderMe();
        renderCells();
      })
    );
    if (ss.isOwner()) row.append(btn('ghost small', tr('btn.endRound'), () => toOwner({ t: 'ENDROUND' })));
    box.append(row);
  }
  if (S.phase !== 'LOBBY') box.append(watchBtn());
}

// Everyone in the room plus anyone who already reported, best first.
function raceRows() {
  const ids = new Set([...ss.allIds(), ...Object.keys(S.prog)]);
  const here = ss.allIds();
  return [...ids]
    .filter(id => here.includes(id) && !(S.watch || []).includes(id))
    .map(id => ({ id, ...(S.prog[id] || { p: 0, s: 0, d: false, at: 0 }) }))
    .sort((a, b) => b.s - a.s || b.p - a.p);
}
function standings() {
  return Object.entries(S.total)
    .map(([id, s]) => ({ id, s }))
    .sort((a, b) => b.s - a.s);
}

let raceKey = '';
function renderRace() {
  const box = $('#race');
  const rows = raceRows();
  const nw = (S.watch || []).filter(id => ss.allIds().includes(id)).length;
  const k = [I.lang, S.phase, rows.map(r => r.id).join(','), ss.allIds().join(','), nw, ss.isOwner()].join('|');
  let ol = box.querySelector('ol');
  if (!ol) box.replaceChildren(el('h2'), (ol = el('ol')), el('p', 'muted small watchers'));
  if (k !== raceKey) {
    // rows are kept per player and only re-ordered, so their name iframes never reload
    raceKey = k;
    box.firstChild.textContent = tr('side.race');
    K.keyed(
      ol,
      rows.map(r => r.id),
      id => {
        const li = el('li');
        li.dataset.id = id;
        const top = el('div', 'r-top');
        const nm = el('span', 'r-name');
        nm.append(K.nameFrame(f4t, id, { fontSize: '13px' }));
        top.append(nm, el('span', 'you'), el('b', 'num r-s'), benchBtn(id));
        li.append(top, el('i', 'r-bar'));
        return li;
      },
      (li, id) => {
        const you = li.querySelector('.you');
        you.hidden = id !== ss.me.id;
        you.textContent = I.lang === 'vi' ? 'BẠN' : 'YOU';
        li.querySelector('.pl-bench').hidden = !canBench(id);
      }
    );
    const w = box.lastChild;
    w.hidden = !nw;
    w.textContent = nw ? tr('watch.n', { n: nw }) : '';
  }
  const [sr, sc2, sm] = SIZES[S.settings.size];
  const total = B ? B.total : sr * sc2 - sm;
  rows.forEach(r => {
    const li = box.querySelector(`li[data-id="${CSS.escape(r.id)}"]`);
    if (!li) return;
    li.querySelector('.r-s').textContent = String(S.phase === 'LOBBY' ? 0 : r.s);
    li.querySelector('.r-bar').style.setProperty('--f', S.phase === 'LOBBY' ? 0 : Math.min(1, r.p / total));
    li.classList.toggle('done', !!r.d && S.phase === 'PLAY');
  });
}

// ---------------------------------------------------------------- overlay cards
function setHelp(on) {
  helpOpen = on;
  keys.over = '';
  renderOverlay();
}
const SETTING_FIELDS = [
  ['size', 'set.size', Object.keys(SIZES), v => tr(`size.${v}`)],
  ['time', 'set.time', TIMES, v => (v ? tr('fmt.min', { n: v / 60 }) : '∞')],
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
  const h = el('h1');
  h.append(el('i', 'mini mine'), el('span', null, 'PIXEL MINES'), el('i', 'mini flag'));
  card.append(h, el('p', 'lead', tr('lobby.sub')), stepsRow(), settingsGrid());
  const cl = el('p', 'count-line');
  const nw = (S.watch || []).filter(id => ss.allIds().includes(id)).length;
  cl.append(K.digits(tr('lobby.players', { n: ss.allIds().length - nw }) + (nw ? ` · ${tr('watch.n', { n: nw })}` : '')));
  card.append(cl, watchBtn());
  if (ss.isOwner()) card.append(btn('go big', tr('btn.start'), () => toOwner({ t: 'START' })));
  else card.append(el('p', 'muted wait', tr('lobby.waitHost')));
}
function rankList(rows, withRound) {
  const ol = el('ol', 'ranks');
  rows.forEach((r, i) => {
    const li = el('li', r.id === ss.me.id ? 'me' : '');
    li.append(el('b', 'num rk', ['🥇', '🥈', '🥉'][i] || String(i + 1)));
    const nm = el('span', 'r-name');
    nm.append(K.nameFrame(f4t, r.id, { fontSize: '15px' }));
    li.append(nm);
    if (withRound) {
      const [rr, rc, rm] = SIZES[S.settings.size];
      const pct = Math.round((100 * r.p) / (rr * rc - rm));
      li.append(el('span', 'muted', `${tr('res.cells', { n: pct })}${r.b ? ` · 💥${r.b}` : ''}${r.d ? ` · ✔ ${tr('res.clear')}` : ''}`));
      li.append(el('b', 'num', r.s < 0 ? String(r.s) : `+${r.s}`));
    }
    li.append(el('b', 'num tot', String(S.total[r.id] || 0)));
    ol.append(li);
  });
  return ol;
}
function resultCard(card) {
  card.append(el('h2', null, `${tr('res.round')} ${S.round}/${S.settings.rounds}`));
  if (S.res.length) card.append(rankList(S.res, true));
  card.append(el('p', 'count-line res-next'));
  if (ss.isOwner()) card.append(btn('go', tr('btn.next'), () => toOwner({ t: 'START' })));
}
function endCard(card) {
  const st = standings();
  card.append(el('h2', null, tr('head.end')));
  if (st[0]) {
    const champ = el('div', 'champ');
    champ.append(el('span', 'crown', '👑'), K.avatarFrame(f4t, st[0].id, 56));
    const nm = el('div', 'champ-name');
    nm.append(K.nameFrame(f4t, st[0].id, { fontSize: '18px', color: '#ffcd75', textAlign: 'center' }));
    champ.append(nm, el('span', 'muted', tr('res.winner')));
    card.append(champ, rankList(st, false));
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
  for (let i = 1; i <= 5; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
  card.append(list, K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btn('go', tr('help.ok'), () => setHelp(false)));
}
function renderOverlay() {
  const ov = $('#overlay');
  const show = helpOpen || S.phase !== 'PLAY';
  const k = [I.lang, helpOpen, S.phase, JSON.stringify(S.watch), S.round, JSON.stringify(S.settings), ss.allIds().length, ss.isOwner(), S.res.length].join('|');
  if (k === keys.over) return;
  keys.over = k;
  ov.hidden = !show;
  ov.replaceChildren();
  if (!show) return;
  const card = el('div', 'card');
  if (helpOpen) helpCard(card);
  else if (S.phase === 'LOBBY') lobbyCard(card);
  else if (S.phase === 'RESULT') resultCard(card);
  else endCard(card);
  ov.append(card);
}

// ---------------------------------------------------------------- timer
let lastTick = 0;
let wasPlayable = false;
function updateTimer() {
  const t = $('#timer');
  const left = timeLeft();
  const s = Math.ceil(left / 1000);
  const next = document.querySelector('.res-next');
  if (next) {
    const last = S.round >= S.settings.rounds;
    next.textContent = deadline ? tr(last ? 'res.finalIn' : 'res.next', { n: s }) : tr('res.wait');
  }
  if (S.phase !== 'PLAY' || !deadline) {
    t.hidden = true;
    return;
  }
  t.hidden = false;
  t.querySelector('span').textContent = s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : String(s);
  t.querySelector('b').style.width = `${Math.min(100, (left / (S.settings.time * 1000)) * 100)}%`;
  t.classList.toggle('low', s <= 10);
  if (s <= 5 && s > 0 && s !== lastTick && B && !B.done) {
    lastTick = s;
    sound.tick();
  }
  const playable = canPlay();
  if (wasPlayable && !playable && B && !B.done && left <= 0) {
    K.toast(tr('toast.timeup'));
    sound.bad();
  }
  if (wasPlayable !== playable) renderCells();
  wasPlayable = playable;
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
  $('#react-h').textContent = tr('side.react');
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
}
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  I.set(I.lang === 'vi' ? 'en' : 'vi');
  staticText();
  keys.head = keys.over = '';
  raceKey = '';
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
  if (B && S.phase === 'PLAY') {
    renderHead();
    const fz = frozen();
    if ($('#board').classList.contains('frozen') !== fz) renderCells();
  }
}, 200);

window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  if (ss.isOwner()) loadOwner();
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (ss.started && ss.isOwner()) {
    if (S.phase === 'PLAY' && allDone()) endRound();
    else push();
  } else render();
});
window.addEventListener('free4talk:display-mode', e => {
  ss.displayMode = e.detail.data;
  sound.mute(ss.displayMode === 'MINIMIZED');
  if (music) music.mute(ss.displayMode === 'MINIMIZED');
  render();
  fitBoard();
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
    if (wantWatch) S.watch = [ss.me.id];
    push();
  } else toOwner({ t: 'HELLO', watch: wantWatch });
  render();
});

buildReacts();
staticText();
render();
f4t.sendReady();

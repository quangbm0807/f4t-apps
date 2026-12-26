// Pixel Link — a Free4Talk External App (tile matching: connect two identical tiles
// with a line of at most 3 straight segments). Everyone in the room races on the SAME
// board, built from one seed. Each player plays on their own screen and reports
// progress; the OWNER's browser runs the rounds, the clock and the leaderboard.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'pixel-link';
const GAME_NAME = 'Pixel Link';
const SIZES = { s: [8, 12], l: [9, 16] };
const TIMES = [120, 180, 240, 300, 0]; // 0 = no time limit
const ROUNDS = [1, 3, 5];
const SHIFTS = ['off', 'round'];
const GRAVITY = ['none', 'down', 'left', 'up', 'right'];
const RESULT_MS = 10000;
const RUSH_MS = 30000; // time left for everyone once the first player clears the board
const HINTS = 3;
const COMBO_MS = 4000;
const REACTS = ['👏', '😂', '😮', '🔥', '😱', '🐢'];
// 40 animals, drawn small and upscaled so they look like pixel art
const ICONS = [...'🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐤🦆🦉🐺🐴🦄🐝🐛🦋🐌🐞🐢🐍🐙🦀🐠🐬🐳🦒🐘🦔🦓🦩'].filter(c => c.trim() && c !== '\ufe0f');

const I = K.i18n(window.LINK_I18N, 'link-lang');
const tr = (k, p) => I.tr(k, p);

const gravityFor = (round, shift) => (shift === 'round' && round > 1 ? GRAVITY[1 + ((round - 2) % (GRAVITY.length - 1))] : 'none');

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | RESULT | END
  round: 0,
  seed: 0,
  settings: { size: 's', time: 180, rounds: 3, shift: 'round' },
  prog: {}, // id -> { p: pairs, s: score, d: done, at: ms into the round when done }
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
    const s = JSON.parse(localStorage.getItem('link-settings') || 'null');
    if (s && typeof s === 'object') {
      if (SIZES[s.size]) S.settings.size = s.size;
      if (TIMES.includes(s.time)) S.settings.time = s.time;
      if (ROUNDS.includes(s.rounds)) S.settings.rounds = s.rounds;
      if (SHIFTS.includes(s.shift)) S.settings.shift = s.shift;
    }
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem('link-settings', JSON.stringify(S.settings));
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
      const p = Math.max(0, Math.min(200, d.p | 0));
      const sc = Math.max(0, Math.min(99999, d.s | 0));
      const was = S.prog[from];
      const done = !!d.d;
      S.prog = { ...S.prog, [from]: { p, s: sc, d: done, at: done ? (was && was.at) || Date.now() - O.startedAt : 0 } };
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
      if (SHIFTS.includes(d.shift)) s.shift = d.shift;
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

// ---------------------------------------------------------------- the board (local)
// Tiles live on an R x C grid; paths may also use a ring of empty squares around it.
let B = null; // { r, seed, R, C, grid: tile|null[], tiles, total, pairs, score, combo, lastAt, hints, done, grav, rand, sel }
let tileId = 0;

function newBoard(round, seed) {
  const [R, C] = SIZES[S.settings.size];
  const rand = K.rng(seed);
  const kinds = (R * C) / 4;
  const icons = K.shuffle([...ICONS.keys()], rand).slice(0, kinds);
  const types = K.shuffle(icons.flatMap(t => [t, t, t, t]), rand);
  const grid = types.map(t => ({ id: ++tileId, t }));
  B = {
    r: round,
    seed,
    R,
    C,
    grid,
    total: (R * C) / 2,
    pairs: 0,
    score: 0,
    combo: 0,
    lastAt: 0,
    hints: HINTS,
    done: false,
    grav: gravityFor(round, S.settings.shift),
    rand,
    sel: -1,
  };
  if (!findMove()) reshuffle(); // same for everyone: it only uses the seeded rand
  buildBoardDom();
}

// Shortest path with at most 3 segments from cell a to cell b, as a list of corner points
// in padded coordinates (row, col with the outside ring at -1 and R / C). null if none.
function findPath(a, b) {
  const { R, C, grid } = B;
  const W = C + 2;
  const H = R + 2;
  const P = i => (Math.floor(i / C) + 1) * W + (i % C) + 1;
  const start = P(a);
  const goal = P(b);
  const free = p => {
    const r = Math.floor(p / W) - 1;
    const c = (p % W) - 1;
    if (r < 0 || c < 0 || r >= R || c >= C) return true;
    return !grid[r * C + c];
  };
  const seen = new Int8Array(W * H).fill(-1);
  const prev = new Int32Array(W * H).fill(-1);
  seen[start] = 9;
  let frontier = [start];
  const DIRS = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];
  for (let seg = 0; seg < 3; seg++) {
    const nextF = [];
    for (const cell of frontier) {
      const r0 = Math.floor(cell / W);
      const c0 = cell % W;
      for (const [dr, dc] of DIRS) {
        let r = r0 + dr;
        let c = c0 + dc;
        while (r >= 0 && c >= 0 && r < H && c < W) {
          const p = r * W + c;
          if (p === goal) {
            prev[goal] = cell;
            const pts = [];
            for (let q = goal; q !== -1; q = q === start ? -1 : prev[q]) pts.push([Math.floor(q / W) - 1, (q % W) - 1]);
            return pts.reverse();
          }
          if (!free(p)) break;
          if (seen[p] === -1) {
            seen[p] = seg;
            prev[p] = cell;
            nextF.push(p);
          }
          r += dr;
          c += dc;
        }
      }
    }
    frontier = nextF;
  }
  return null;
}
function findMove() {
  const by = {};
  B.grid.forEach((t, i) => t && (by[t.t] = by[t.t] || []).push(i));
  for (const list of Object.values(by))
    for (let i = 0; i < list.length; i++)
      for (let j = i + 1; j < list.length; j++) if (findPath(list[i], list[j])) return [list[i], list[j]];
  return null;
}
function reshuffle() {
  for (let k = 0; k < 30; k++) {
    const cells = B.grid.map((t, i) => (t ? i : -1)).filter(i => i >= 0);
    const tiles = K.shuffle(cells.map(i => B.grid[i]), B.rand);
    cells.forEach((c, n) => (B.grid[c] = tiles[n]));
    if (findMove()) return true;
  }
  return false;
}
function applyGravity() {
  const { R, C, grid, grav } = B;
  if (grav === 'none') return;
  const line = (cells) => {
    const tiles = cells.map(i => grid[i]).filter(Boolean);
    cells.forEach((i, n) => (grid[i] = tiles[n] || null));
  };
  if (grav === 'down' || grav === 'up')
    for (let c = 0; c < C; c++) {
      const col = [...Array(R).keys()].map(r => r * C + c);
      line(grav === 'down' ? col.reverse() : col);
    }
  else
    for (let r = 0; r < R; r++) {
      const row = [...Array(C).keys()].map(c => r * C + c);
      line(grav === 'right' ? row.reverse() : row);
    }
}

function timeLeft() {
  return deadline ? Math.max(0, deadline - Date.now()) : 0;
}
const watching = () => (S.watch || []).includes(ss.me.id);
function canPlay() {
  return !watching() && S.phase === 'PLAY' && B && B.r === S.round && B.seed === S.seed && !B.done && (!S.settings.time || timeLeft() > 0);
}
function report() {
  toOwner({ t: 'PROG', r: B.r, seed: B.seed, p: B.pairs, s: B.score, d: B.done });
}

function tap(i) {
  if (!canPlay() || !B.grid[i]) return;
  const t = B.grid[i];
  if (B.sel === -1 || B.sel === i) {
    B.sel = B.sel === i ? -1 : i;
    sound.click();
    return renderTiles();
  }
  const a = B.sel;
  if (B.grid[a].t !== t.t) {
    B.sel = i;
    sound.click();
    return renderTiles();
  }
  const path = findPath(a, i);
  if (!path) {
    B.sel = i;
    sound.bad();
    shakeTiles([a]);
    K.toast(tr('toast.noPath'));
    return renderTiles();
  }
  // match
  drawPath(path);
  popTiles([B.grid[a], t]);
  B.grid[a] = B.grid[i] = null;
  B.sel = -1;
  B.pairs += 1;
  const now = Date.now();
  B.combo = now - B.lastAt < COMBO_MS ? B.combo + 1 : 1;
  B.lastAt = now;
  B.score += 10 + Math.min(10, 2 * (B.combo - 1));
  sound.tone([520 + Math.min(8, B.combo) * 60, 780 + Math.min(8, B.combo) * 60], 0.07, 'triangle', 0.05);
  applyGravity();
  if (B.pairs >= B.total) {
    B.done = true;
    const bonus = Math.ceil(timeLeft() / 1000);
    B.score += bonus;
    sound.win();
    K.confetti(70);
    K.toast(tr(bonus ? 'toast.cleared' : 'toast.clearedFree', { n: bonus }), 'info');
  } else if (!findMove()) {
    reshuffle();
    K.toast(tr('toast.shuffle'), 'info');
  }
  report();
  setTimeout(renderTiles, 160);
  renderMe();
}
function useHint() {
  if (!canPlay()) return;
  if (B.hints <= 0) return K.toast(tr('toast.noHint'));
  const m = findMove();
  if (!m) return;
  B.hints -= 1;
  hintTiles(m);
  renderMe();
}

// ---------------------------------------------------------------- pixel icons
// Each emoji is drawn on a small canvas with hard alpha edges and a 1px dark
// outline (so pale animals stand out on the cream tile), then shown upscaled.
const ICON_URL = {};
function iconUrl(t) {
  if (ICON_URL[t]) return ICON_URL[t];
  const N = 32;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '28px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
  g.fillText(ICONS[t], N / 2, N / 2 + 2);
  try {
    const img = g.getImageData(0, 0, N, N);
    const d = img.data;
    const solid = new Uint8Array(N * N);
    for (let k = 0; k < N * N; k++) solid[k] = d[k * 4 + 3] > 110 ? 1 : 0;
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const k = y * N + x;
        if (solid[k]) {
          d[k * 4 + 3] = 255;
          continue;
        }
        let edge = false;
        for (let dy = -1; dy <= 1 && !edge; dy++)
          for (let dx = -1; dx <= 1; dx++) {
            const X = x + dx, Y = y + dy;
            if (X >= 0 && Y >= 0 && X < N && Y < N && solid[Y * N + X]) { edge = true; break; }
          }
        d.set(edge ? [26, 28, 44, 255] : [0, 0, 0, 0], k * 4); // --ink
      }
    g.putImageData(img, 0, 0);
  } catch (err) {
    /* canvas read blocked: keep the soft edges */
  }
  ICON_URL[t] = c.toDataURL();
  return ICON_URL[t];
}

// ---------------------------------------------------------------- render: board
let tileEls = new Map(); // tile id -> element
function buildBoardDom() {
  const b = $('#board');
  b.replaceChildren();
  tileEls = new Map();
  b.style.setProperty('--R', B.R);
  b.style.setProperty('--C', B.C);
  B.grid.forEach(t => {
    const e = el('button', 'tile');
    e.type = 'button';
    e.tabIndex = -1;
    const img = el('img');
    img.src = iconUrl(t.t);
    img.alt = ICONS[t.t];
    img.draggable = false;
    e.append(img);
    e.dataset.id = t.id;
    b.append(e);
    tileEls.set(t.id, e);
  });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.id = 'path';
  svg.setAttribute('viewBox', `-1 -1 ${B.C + 2} ${B.R + 2}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  b.append(svg);
  fitBoard();
  renderTiles();
}
function renderTiles() {
  if (!B) return;
  const alive = new Set();
  B.grid.forEach((t, i) => {
    if (!t) return;
    alive.add(t.id);
    const e = tileEls.get(t.id);
    if (!e) return;
    e.style.setProperty('--r', Math.floor(i / B.C));
    e.style.setProperty('--c', i % B.C);
    e.dataset.i = i;
    e.classList.toggle('sel', B.sel === i);
  });
  tileEls.forEach((e, id) => {
    if (!alive.has(id) && !e.classList.contains('pop')) e.remove();
  });
  $('#board').classList.toggle('locked', !canPlay());
}
function fitBoard() {
  if (!B) return;
  const w = $('#board-wrap');
  const s = Math.max(14, Math.floor(Math.min(w.clientWidth / (B.C + 1), w.clientHeight / (B.R + 1))));
  $('#board').style.setProperty('--s', `${s}px`);
}
new ResizeObserver(() => fitBoard()).observe($('#board-wrap'));
$('#board').addEventListener('click', e => {
  const t = e.target.closest('.tile');
  if (t && t.dataset.i != null) tap(+t.dataset.i);
});

function drawPath(pts) {
  const svg = $('#path');
  if (!svg) return;
  const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  pl.setAttribute('points', pts.map(([r, c]) => `${c + 0.5},${r + 0.5}`).join(' '));
  svg.append(pl);
  setTimeout(() => pl.remove(), 320);
}
function popTiles(tiles) {
  tiles.forEach(t => {
    const e = tileEls.get(t.id);
    if (!e) return;
    e.classList.add('pop');
    setTimeout(() => e.remove(), 300);
  });
}
function shakeTiles(cells) {
  cells.forEach(i => {
    const t = B.grid[i];
    const e = t && tileEls.get(t.id);
    if (!e) return;
    e.classList.remove('shake');
    void e.offsetWidth;
    e.classList.add('shake');
  });
}
function hintTiles(cells) {
  cells.forEach(i => {
    const e = tileEls.get(B.grid[i].id);
    if (!e) return;
    e.classList.add('hint');
    setTimeout(() => e.classList.remove('hint'), 2200);
  });
}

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
  const k = [I.lang, S.phase, S.round, S.settings.rounds, B && B.done, S.settings.shift].join('|');
  if (k === keys.head) return;
  keys.head = k;
  const m = S.settings.rounds;
  $('#phase').replaceChildren(el('b', null, tr(`phase.${S.phase}`, { n: S.round, m })));
  const h = $('#headline');
  h.replaceChildren();
  if (S.phase === 'LOBBY') h.append(el('span', 'title', 'PIXEL LINK'));
  else if (S.phase === 'PLAY') {
    h.append(el('span', B && B.done ? 'ok' : '', tr(B && B.done ? 'head.done' : 'head.play')));
    const g = gravityFor(S.round, S.settings.shift);
    if (g !== 'none') h.append(el('span', 'grav', tr(`grav.${g}`)));
  } else h.append(el('span', null, tr(S.phase === 'END' ? 'head.end' : 'head.result')));
}

// ---------------------------------------------------------------- play / watch (each player)
const WATCH_KEY = 'link-watch';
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
  stats.append(
    stat('st.score', playing ? B.score : 0),
    stat('st.pairs', playing ? `${B.pairs}/${B.total}` : '-'),
    stat('st.combo', playing && Date.now() - B.lastAt < COMBO_MS ? `x${B.combo}` : '-')
  );
  box.append(stats);
  if (S.phase === 'PLAY') {
    const row = el('div', 'row');
    row.append(btn('ghost small', tr('btn.hint', { n: playing ? B.hints : 0 }), useHint, !canPlay() || !B.hints));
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
  const total = B ? B.total : (SIZES[S.settings.size][0] * SIZES[S.settings.size][1]) / 2;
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
  ['shift', 'set.shift', SHIFTS, v => tr(`shift.${v}`)],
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
  const pair = el('span', 'pair');
  [0, 0].forEach(() => {
    const t = el('i', 'mini-tile');
    const img = el('img');
    img.src = iconUrl(0);
    img.alt = '';
    t.append(img);
    pair.append(t);
  });
  h.append(el('span', null, 'PIXEL LINK'));
  card.append(pair, h, el('p', 'lead', tr('lobby.sub')), stepsRow(), settingsGrid());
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
      li.append(el('span', 'muted', `${r.p} ${tr('st.pairs').toLowerCase()}${r.d ? ` · ✔ ${tr('res.clear')}` : ''}`));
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
  if (wasPlayable !== playable) $('#board').classList.toggle('locked', !playable);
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
  if (B && S.phase === 'PLAY' && B.combo && Date.now() - B.lastAt > COMBO_MS && Date.now() - B.lastAt < COMBO_MS + 250) renderMe();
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

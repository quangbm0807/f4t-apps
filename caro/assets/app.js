// Pixel Caro — a Free4Talk External App (gomoku, five in a row, 1 vs 1).
// Two players are at the board; everyone else waits in a line, watches, guesses the
// winner and sends cheers. The OWNER's browser runs the game: it checks every move,
// keeps the clock, the line and the scores, and broadcasts a public STATE.
// Nothing here is secret, so the whole board travels in every STATE.

const f4t = window.Free4Talk();
const $ = s => document.querySelector(s);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

const GAME_ID = 'caro';
const GAME_NAME = 'Pixel Caro';
const SIZES = [15, 19];
const RULES = ['block', 'free'];
const TIMES = [15, 20, 30, 45, 60, 0];
const MODES = ['stay', 'rotate'];
const BOTS = [0, 1, 2, 3]; // the computer player: off, easy, normal, hard
const BOT = 'bot'; // its id in the line and on the board
const isBot = id => id === BOT;
const NEXT_MS = 12000; // pause between games, so people can talk about it
const PRED_MOVES = 6; // watchers can guess the winner until this many moves are played
const REACTS = ['👏', '😂', '😮', '🔥', '😱', '🤔'];
const REACT_GAP_MS = 700;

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
function deliverAll(data) {
  broadcast(data);
  onClient(me.id, data);
}
function deliver(id, data) {
  if (id === me.id) onClient(me.id, data);
  else send(id, data);
}
function toOwner(data) {
  if (isOwner()) onOwner(me.id, data);
  else send(ownerId(), data);
}

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | OVER
  game: 0,
  n: 15,
  board: '', // n*n chars: '.', 'x' or 'o'
  moves: [], // cell indexes in play order
  x: '',
  o: '',
  turn: 'x',
  end: null, // { winner: 'x'|'o'|'', reason, line: [cells], right: n }
  line: [], // everyone who wants to play, in order (the two players included)
  scores: {}, // id -> { w, l, d, p }
  streak: { id: '', n: 0 },
  preds: {}, // watcher id -> 'x' | 'o'
  look: {}, // id -> hat they picked (cosmetic)
  settings: { size: 15, rule: 'block', time: 30, mode: 'stay', bot: 0 },
};
let deadline = 0;

const other = side => (side === 'x' ? 'o' : 'x');
const sideOf = id => (id && id === S.x ? 'x' : id && id === S.o ? 'o' : '');
const mySide = () => (S.phase === 'PLAY' ? sideOf(me.id) : '');
const predOpen = () => S.phase === 'PLAY' && S.moves.length < PRED_MOVES;

// ---------------------------------------------------------------- owner (game server)
const O = { endsAt: 0, lastReact: {} };

function push() {
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  broadcast({ t: 'STATE', s: S, rem });
  applyState(S, rem);
}
function syncTo(id) {
  if (!id || id === me.id) return;
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  send(id, { t: 'STATE', s: S, rem });
}

function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem('caro-settings') || 'null');
    if (s && typeof s === 'object') {
      if (SIZES.includes(s.size)) S.settings.size = s.size;
      if (RULES.includes(s.rule)) S.settings.rule = s.rule;
      if (TIMES.includes(s.time)) S.settings.time = s.time;
      if (MODES.includes(s.mode)) S.settings.mode = s.mode;
      if (BOTS.includes(s.bot)) S.settings.bot = s.bot;
    }
  } catch (err) {
    /* storage blocked */
  }
  S.n = S.settings.size;
  S.board = '.'.repeat(S.n * S.n);
  syncBot();
}
// the computer stands in the line while it is on
function syncBot() {
  if (S.settings.bot && !S.line.includes(BOT)) S.line = [...S.line, BOT];
  if (!S.settings.bot) S.line = S.line.filter(id => !isBot(id));
}
function saveOwner() {
  try {
    localStorage.setItem('caro-settings', JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}

const seatIds = () => (S.settings.bot ? [...allIds(), BOT] : allIds());
const present = () => S.line.filter(id => seatIds().includes(id));
const score = id => S.scores[id] || (S.scores[id] = { w: 0, l: 0, d: 0, p: 0 });

// Who plays next, from the line. The line is rotated before this is called.
function startGame() {
  S.line = present();
  if (S.line.length < 2) {
    O.endsAt = 0;
    return push();
  }
  const prev = [S.x, S.o];
  const prevEnd = S.end;
  let pair = S.line.slice(0, 2);
  // In "winner stays", the winner keeps the seat even if they are not first in line.
  if (S.phase === 'OVER' && prevEnd && prevEnd.winner && S.settings.mode === 'stay') {
    const w = S[prevEnd.winner];
    if (S.line.includes(w)) pair = [w, S.line.find(id => id !== w)];
  }
  // X moves first: a newcomer gets X; in a rematch the loser does; after a draw they swap.
  let x;
  const fresh = pair.filter(id => !prev.includes(id));
  if (fresh.length === 1) x = fresh[0];
  else if (fresh.length === 2 || !prevEnd) x = pair[Math.random() < 0.5 ? 0 : 1];
  else if (prevEnd.winner) x = S[other(prevEnd.winner)];
  else x = S.o;
  S.x = x;
  S.o = pair.find(id => id !== x);
  S.phase = 'PLAY';
  S.game += 1;
  S.n = S.settings.size;
  S.board = '.'.repeat(S.n * S.n);
  S.moves = [];
  S.turn = 'x';
  S.end = null;
  S.preds = {};
  O.endsAt = S.settings.time ? Date.now() + S.settings.time * 1000 : 0;
  push();
}

// After a game: move people down the line so the next pair is at the front.
function rotateLine() {
  const e = S.end;
  const toBack = id => {
    const i = S.line.indexOf(id);
    if (i >= 0) S.line.splice(i, 1);
    if (id && seatIds().includes(id)) S.line.push(id);
  };
  if (!e) return;
  if (e.winner && S.settings.mode === 'stay') toBack(S[other(e.winner)]);
  else {
    // loser first, so a waiting player is never jumped
    const loser = e.winner ? S[other(e.winner)] : S.x;
    toBack(loser);
    toBack(loser === S.x ? S.o : S.x);
  }
}

function endGame(winner, reason, line = []) {
  S.phase = 'OVER';
  let right = 0;
  if (winner) {
    const w = S[winner];
    const l = S[other(winner)];
    score(w).w += 1;
    score(l).l += 1;
    S.streak = S.streak.id === w ? { id: w, n: S.streak.n + 1 } : { id: w, n: 1 };
    Object.entries(S.preds).forEach(([id, side]) => {
      if (side === winner) {
        score(id).p += 1;
        right += 1;
      }
    });
  } else {
    score(S.x).d += 1;
    score(S.o).d += 1;
    S.streak = { id: '', n: 0 };
  }
  S.end = { winner, reason, line, right };
  rotateLine();
  O.endsAt = present().length >= 2 ? Date.now() + NEXT_MS : 0;
  push();
}

// The run of `side` through cell i in direction (dr, dc), and whether each end is blocked.
function runAt(b, n, i, side, dr, dc) {
  const r0 = Math.floor(i / n);
  const c0 = i % n;
  const at = (r, c) => (r < 0 || c < 0 || r >= n || c >= n ? '' : b[r * n + c]);
  const cells = [i];
  let r = r0 - dr;
  let c = c0 - dc;
  while (at(r, c) === side) {
    cells.unshift(r * n + c);
    r -= dr;
    c -= dc;
  }
  const headBlocked = at(r, c) === other(side); // the board edge is not a block
  r = r0 + dr;
  c = c0 + dc;
  while (at(r, c) === side) {
    cells.push(r * n + c);
    r += dr;
    c += dc;
  }
  const tailBlocked = at(r, c) === other(side);
  return { cells, both: headBlocked && tailBlocked };
}
// { line } when the move at i wins, { blocked: true } when only a both-ends-blocked five was made.
function checkWin(b, n, i, side, rule) {
  let blocked = false;
  for (const [dr, dc] of [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]) {
    const run = runAt(b, n, i, side, dr, dc);
    if (run.cells.length < 5) continue;
    if (rule === 'block' && run.both) {
      blocked = true;
      continue;
    }
    return { line: run.cells };
  }
  return { blocked };
}

function ownerMove(from, d) {
  if (S.phase !== 'PLAY' || d.g !== S.game) return;
  const side = sideOf(from);
  if (!side) return;
  if (side !== S.turn) return deliver(from, { t: 'ERR', key: 'toast.notTurn' });
  const i = d.i;
  if (!Number.isInteger(i) || i < 0 || i >= S.n * S.n) return;
  if (S.board[i] !== '.') return deliver(from, { t: 'ERR', key: 'toast.taken' });
  S.board = S.board.slice(0, i) + side + S.board.slice(i + 1);
  S.moves = [...S.moves, i];
  const res = checkWin(S.board, S.n, i, side, S.settings.rule);
  if (res.line) return endGame(side, 'five', res.line);
  if (res.blocked) deliverAll({ t: 'BLOCKED', i });
  if (S.moves.length >= S.n * S.n) return endGame('', 'draw');
  S.turn = other(side);
  O.endsAt = S.settings.time ? Date.now() + S.settings.time * 1000 : 0;
  push();
}

function ownerPlayers() {
  const ids = seatIds();
  S.line = S.line.filter(id => ids.includes(id));
  Object.keys(S.preds).forEach(id => {
    if (!ids.includes(id)) delete S.preds[id];
  });
  if (S.phase === 'PLAY') {
    if (!ids.includes(S.x)) return endGame('o', 'left');
    if (!ids.includes(S.o)) return endGame('x', 'left');
  }
  if (S.phase === 'OVER' && O.endsAt && present().length < 2) O.endsAt = 0;
  push();
}

function ownerTick() {
  if (isOwner() && started) botTurn();
  if (!isOwner() || !started || !O.endsAt || Date.now() < O.endsAt) return;
  O.endsAt = 0;
  if (S.phase === 'PLAY') endGame(other(S.turn), 'timeout');
  else if (S.phase === 'OVER') startGame();
}

function onOwner(from, d) {
  switch (d.t) {
    case 'HELLO':
      syncTo(from);
      break;
    case 'LOOK': {
      const l = d.l;
      if (!window.F4TProgress || !F4TProgress.valid(l) || (l && !F4TProgress.HATS[l])) return;
      if ((S.look || {})[from] === l) return;
      S.look = { ...(S.look || {}), [from]: l };
      push();
      break;
    }
    case 'JOIN':
      if (!S.line.includes(from)) {
        S.line.push(from);
        if (S.phase === 'OVER' && !O.endsAt && present().length >= 2) O.endsAt = Date.now() + NEXT_MS;
        push();
      }
      break;
    case 'BENCH': {
      // the room owner takes a player who is away out of the line (a player in the game resigns)
      const id = String(d.id || '');
      if (from !== ownerId() || id === from || !allIds().includes(id)) return;
      if (S.phase === 'PLAY' && sideOf(id)) {
        S.line = S.line.filter(x => x !== id);
        send(id, { t: 'BENCHED' });
        return endGame(other(sideOf(id)), 'resign');
      }
      if (!S.line.includes(id)) return;
      S.line = S.line.filter(x => x !== id);
      if (S.phase === 'OVER' && present().length < 2) O.endsAt = 0;
      push();
      send(id, { t: 'BENCHED' });
      break;
    }
    case 'LEAVE': {
      if (S.phase === 'PLAY' && sideOf(from)) {
        S.line = S.line.filter(id => id !== from);
        return endGame(other(sideOf(from)), 'resign');
      }
      S.line = S.line.filter(id => id !== from);
      if (S.phase === 'OVER' && present().length < 2) O.endsAt = 0;
      push();
      break;
    }
    case 'MOVE':
      ownerMove(from, d);
      break;
    case 'RESIGN':
      if (S.phase === 'PLAY' && d.g === S.game && sideOf(from)) endGame(other(sideOf(from)), 'resign');
      break;
    case 'PRED':
      if (predOpen() && !sideOf(from) && (d.side === 'x' || d.side === 'o')) {
        S.preds = { ...S.preds, [from]: d.side };
        push();
      }
      break;
    case 'REACT': {
      if (!REACTS.includes(d.e)) return;
      const now = Date.now();
      if (now - (O.lastReact[from] || 0) < REACT_GAP_MS) return;
      O.lastReact[from] = now;
      deliverAll({ t: 'REACT', e: d.e, who: from });
      break;
    }
    // host only
    case 'SET': {
      if (from !== me.id || S.phase === 'PLAY') return;
      const s = { ...S.settings };
      if (SIZES.includes(d.size)) s.size = d.size;
      if (RULES.includes(d.rule)) s.rule = d.rule;
      if (TIMES.includes(d.time)) s.time = d.time;
      if (MODES.includes(d.mode)) s.mode = d.mode;
      if (BOTS.includes(d.bot)) s.bot = d.bot;
      S.settings = s;
      syncBot();
      if (S.phase === 'OVER' && !O.endsAt && present().length >= 2) O.endsAt = Date.now() + NEXT_MS;
      if (S.phase === 'LOBBY') {
        S.n = s.size;
        S.board = '.'.repeat(S.n * S.n);
      }
      saveOwner();
      push();
      break;
    }
    case 'START':
      if (from === me.id && S.phase !== 'PLAY') startGame();
      break;
    case 'LOBBY':
      if (from === me.id && S.phase === 'OVER') {
        S.phase = 'LOBBY';
        O.endsAt = 0;
        push();
      }
      break;
    case 'RESET':
      if (from === me.id && S.phase !== 'PLAY') {
        S.scores = {};
        S.streak = { id: '', n: 0 };
        push();
      }
      break;
    default:
  }
}

// ---------------------------------------------------------------- the computer player (owner only)
// It thinks a moment, then plays like anyone else, through ownerMove.
function botTurn() {
  if (S.phase !== 'PLAY' || !isBot(S[S.turn])) return (O.bot = null);
  const at = `${S.game}|${S.moves.length}`;
  if (!O.bot || O.bot.at !== at) O.bot = { at, when: Date.now() + 500 + Math.random() * 700 + S.settings.bot * 150 };
  else if (Date.now() >= O.bot.when) {
    O.bot = null;
    ownerMove(BOT, { g: S.game, i: botPick(S.board, S.n, S.turn, S.settings.bot) });
  }
}
// Every 5-cell window through a cell that the other side does not touch counts, more the
// fuller it is. A cell is worth its attack (my windows) plus its defence (theirs).
const WIN_W = [0, 1, 12, 120, 2500, 200000];
function cellValue(b, n, i, side) {
  const r0 = Math.floor(i / n);
  const c0 = i % n;
  const foe = other(side);
  let v = 0;
  for (const [dr, dc] of [
    [0, 1],
    [1, 0],
    [1, 1],
    [1, -1],
  ]) {
    for (let k = 0; k < 5; k++) {
      let mine = 1;
      let ok = true;
      for (let j = -k; j < 5 - k; j++) {
        if (!j) continue;
        const r = r0 + dr * j;
        const c = c0 + dc * j;
        if (r < 0 || c < 0 || r >= n || c >= n) {
          ok = false;
          break;
        }
        const ch = b[r * n + c];
        if (ch === foe) {
          ok = false;
          break;
        }
        if (ch === side) mine++;
      }
      if (ok) v += WIN_W[Math.min(5, mine)];
    }
  }
  return v;
}
// level 1 (easy) often looks only at its own chances and picks loosely; 3 (hard) never does
function botPick(b, n, side, level) {
  const mid = Math.floor(n / 2) * n + Math.floor(n / 2);
  if (b.indexOf('x') < 0 && b.indexOf('o') < 0) return mid;
  const near = new Set();
  for (let i = 0; i < b.length; i++) {
    if (b[i] === '.') continue;
    const r = Math.floor(i / n);
    const c = i % n;
    for (let dr = -2; dr <= 2; dr++)
      for (let dc = -2; dc <= 2; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && cc >= 0 && rr < n && cc < n && b[rr * n + cc] === '.') near.add(rr * n + cc);
      }
  }
  const careless = level === 1 ? Math.random() < 0.35 : level === 2 ? Math.random() < 0.08 : false;
  const list = [...near].map(i => {
    const a = cellValue(b, n, i, side);
    const d = careless ? 0 : cellValue(b, n, i, other(side));
    return { i, v: a * 1.1 + d + Math.random() };
  });
  list.sort((p, q) => q.v - p.v);
  // a sure five is never missed, at any level
  if (list[0].v >= WIN_W[5] * 1.1) return list[0].i;
  const top = level === 1 ? 5 : level === 2 ? 2 : 1;
  const pool = list.slice(0, top);
  if (level === 2 && Math.random() < 0.75) return pool[0].i;
  return pool[Math.floor(Math.random() * pool.length)].i;
}

// ---------------------------------------------------------------- client
let pending = null; // { g, n, i }: my move on its way to the host
let prev = { phase: '', game: 0, moves: 0, turn: '' };

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'caro-me',
  lookKey: 'caro-look',
  lang: () => lang,
  toast: m => toast(m, 'info'),
  rec: { g: 0, w: 0, pred: 0, quick: 0, streak: 0, last: '' },
  badges: [
    { id: 'g1', icon: '✏️', need: ['g', 1], name: ['First game', 'Ván đầu tiên'], how: ['Play a game', 'Chơi 1 ván'] },
    { id: 'w1', icon: '🥇', need: ['w', 1], name: ['First win', 'Trận thắng đầu'], how: ['Win a game', 'Thắng 1 ván'] },
    { id: 'pred3', icon: '🔮', need: ['pred', 3], name: ['Fortune teller', 'Thầy bói'], how: ['Guess the winner right 3 times while watching', 'Đoán đúng người thắng 3 lần khi xem'] },
    { id: 'quick', icon: '⚡', need: ['quick', 1], name: ['Lightning', 'Tốc chiến'], how: ['Get five in a row within your first 10 moves', 'Xếp được 5 quân liền nhau trong 10 nước đầu của bạn'] },
    { id: 'streak3', icon: '🔥', need: ['streak', 3], name: ['On fire', 'Đang vào phom'], how: ['Win 3 games in a row', 'Thắng 3 ván liên tiếp'] },
    { id: 'g20', icon: '🎮', need: ['g', 20], name: ['Regular', 'Khách quen'], how: ['Play 20 games', 'Chơi 20 ván'] },
    { id: 'w10', icon: '🏆', need: ['w', 10], name: ['Champion', 'Nhà vô địch'], how: ['Win 10 games', 'Thắng 10 ván'] },
    { id: 'w30', icon: '👑', need: ['w', 30], name: ['Grandmaster', 'Kỳ thủ'], how: ['Win 30 games', 'Thắng 30 ván'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'g1' },
    { id: 'propeller', badge: 'w1' },
    { id: 'halo', badge: 'pred3' },
    { id: 'horns', badge: 'quick' },
    { id: 'cowboy', badge: 'streak3' },
    { id: 'chef', badge: 'g20' },
    { id: 'top', badge: 'w10' },
    { id: 'crown', badge: 'w30' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keys.over = '';
    keys.duel = '';
    overKey = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} ván · ${r.w} thắng` : `${r.g} played · ${r.w} won`) : ''),
});
let lookSent = 0;
function syncLook() {
  if (!me.id || !ownerId() || (S.look || {})[me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}
function countGame() {
  if (!S.end || PROG.rec.last === String(S.game)) return;
  const side = sideOf(me.id);
  const tag = { last: String(S.game) };
  if (side) {
    const won = S.end.winner === side;
    PROG.set(
      {
        ...tag,
        g: PROG.rec.g + 1,
        w: PROG.rec.w + (won ? 1 : 0),
        quick: PROG.rec.quick + (won && S.end.reason === 'five' && Math.ceil(S.moves.length / 2) <= 10 ? 1 : 0),
        streak: Math.max(PROG.rec.streak, won && S.streak.id === me.id ? S.streak.n : 0),
      },
      true
    );
  } else if (S.end.winner && S.preds[me.id] === S.end.winner) PROG.set({ ...tag, pred: PROG.rec.pred + 1 });
}
// a profile picture with the hat its owner picked on top
function hatted(id, px) {
  const wrap = el('span', 'hatted');
  wrap.append(avatarFrame(id, px));
  const look = (S.look || {})[id];
  if (look && window.F4TProgress) {
    const img = el('img', 'hat');
    img.src = F4TProgress.hatUrl(look, 3);
    img.alt = '';
    wrap.append(img);
  }
  return wrap;
}

function applyState(s, rem) {
  if (!s || typeof s !== 'object' || typeof s.board !== 'string') return;
  S = s;
  deadline = rem ? Date.now() + rem : 0;
  if (pending && (pending.g !== S.game || S.moves.length > pending.n || S.phase !== 'PLAY')) pending = null;
  react();
  render();
}

// Sounds and toasts for what just changed.
function react() {
  const side = sideOf(me.id);
  if (S.phase === 'PLAY' && (prev.phase !== 'PLAY' || prev.game !== S.game)) {
    sound.start();
    resignArm = false;
  }
  if (S.phase === 'PLAY' && S.moves.length > prev.moves && prev.game === S.game) sound.place(S.moves.length);
  if (S.phase === 'PLAY' && side && S.turn === side && (prev.turn !== S.turn || prev.game !== S.game)) {
    if (S.moves.length) sound.turn();
    toast(tr('toast.yourTurn'), 'info');
  }
  if (S.phase === 'PLAY' && (prev.phase !== 'PLAY' || prev.game !== S.game)) PROG.clearFresh();
  if (S.phase === 'OVER' && prev.phase === 'PLAY' && S.end) {
    countGame();
    const won = S.end.winner && S[S.end.winner] === me.id;
    const lost = S.end.winner && S[other(S.end.winner)] === me.id;
    if (won) {
      sound.win();
      confetti(60);
      toast(tr('toast.youWin'), 'info');
    } else if (lost) {
      sound.bad();
      toast(tr('toast.youLose'));
    } else {
      sound.good();
      if (S.end.winner && S.preds[me.id] === S.end.winner) toast(tr('toast.predRight'), 'info');
    }
  }
  prev = { phase: S.phase, game: S.game, moves: S.moves.length, turn: S.turn };
  syncLook();
}

function onClient(from, d) {
  switch (d.t) {
    case 'STATE':
      if (from === ownerId() || from === me.id) applyState(d.s, d.rem);
      break;
    case 'REACT':
      if (from === ownerId() || from === me.id) floatReact(d.e);
      break;
    case 'BENCHED':
      if (from === ownerId()) toast(tr('bench.you'), 'info');
      break;
    case 'BLOCKED':
      if (from === ownerId() || from === me.id) {
        flashCell(d.i);
        toast(tr('toast.blocked'), 'info');
      }
      break;
    case 'ERR':
      if (from === ownerId() || from === me.id) {
        pending = null;
        toast(tr(d.key));
        sound.bad();
        renderBoard();
      }
      break;
    default:
  }
}

function play(i) {
  if (S.phase !== 'PLAY' || pending) return;
  const side = mySide();
  if (!side) return;
  if (S.turn !== side) {
    toast(tr('toast.notTurn'));
    return;
  }
  if (S.board[i] !== '.') return;
  pending = { g: S.game, n: S.moves.length, i };
  renderBoard();
  toOwner({ t: 'MOVE', g: S.game, i });
}

// ---------------------------------------------------------------- profile iframes
function nameFrame(id, opts = {}) {
  if (isBot(id)) {
    const b = el('span', 'nm bot-name', `🤖 ${tr('bot.name')} · ${tr(`bot.l${S.settings.bot || 2}`)}`);
    if (opts.fontSize) b.style.fontSize = opts.fontSize;
    if (opts.color) b.style.color = opts.color;
    return b;
  }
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
function avatarFrame(id, px = 40) {
  if (isBot(id)) {
    const b = el('span', 'av bot-av', '🤖');
    b.style.width = b.style.height = `${px}px`;
    b.style.fontSize = `${Math.round(px * 0.7)}px`;
    return b;
  }
  const f = f4t.createClientIframe('avatar', id, { width: `${px}px`, height: `${px}px` });
  f.className = 'av';
  f.style.width = f.style.height = `${px}px`;
  f.tabIndex = -1;
  f.title = 'Player avatar';
  return f;
}

// ---------------------------------------------------------------- language
const I18N = window.CARO_I18N || { en: {} };
let lang = (() => {
  try {
    const v = localStorage.getItem('caro-lang');
    if (I18N[v]) return v;
  } catch (err) {
    /* storage blocked */
  }
  return /^vi\b/i.test(navigator.language || '') ? 'vi' : 'en';
})();
function tr(key, p = {}) {
  const v = (I18N[lang] && I18N[lang][key]) ?? (I18N.en && I18N.en[key]);
  if (v == null) return key;
  return String(v).replace(/\{(\w+)\}/g, (m, k) => (p[k] != null ? String(p[k]) : m));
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
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang });
}
function setLang(l) {
  if (!I18N[l]) return;
  lang = l;
  try {
    localStorage.setItem('caro-lang', l);
  } catch (err) {
    /* storage blocked */
  }
  staticText();
  keys.side = keys.over = keys.head = '';
  render();
}

// ---------------------------------------------------------------- pixel sprites
// 8x8 marks drawn as SVG rects (crisp at any size), with a 1px drop shadow.
const SPRITES = {
  x: ['XX....XX', 'XXX..XXX', '.XXXXXX.', '..XXXX..', '..XXXX..', '.XXXXXX.', 'XXX..XXX', 'XX....XX'],
  o: ['..XXXX..', '.XXXXXX.', 'XXX..XXX', 'XX....XX', 'XX....XX', 'XXX..XXX', '.XXXXXX.', '..XXXX..'],
};
const INK = { x: ['#b13e53', '#5d275d'], o: ['#3b5dc9', '#29366f'] };
function spriteUrl(side) {
  const rects = (dx, color) =>
    SPRITES[side]
      .flatMap((row, y) => [...row].map((ch, x) => (ch === 'X' ? `<rect x='${x + dx}' y='${y + dx}' width='1' height='1' fill='${color}'/>` : '')))
      .join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9' shape-rendering='crispEdges'>${rects(1, INK[side][1])}${rects(0, INK[side][0])}</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
document.documentElement.style.setProperty('--spr-x', spriteUrl('x'));
document.documentElement.style.setProperty('--spr-o', spriteUrl('o'));
const mark = (side, cls = '') => {
  const m = el('i', `mark ${side} ${cls}`.trim());
  m.setAttribute('aria-label', side.toUpperCase());
  return m;
};

// ---------------------------------------------------------------- render
const keys = { side: '', over: '', head: '', duel: '', line: '', sb: '' };
let helpOpen = false;
let resignArm = false;
let toastTimer = 0;

function btn(cls, text, onClick, disabled = false) {
  const b = el('button', `btn ${cls}`.trim(), text);
  b.type = 'button';
  b.disabled = disabled;
  b.onclick = () => {
    sound.click();
    onClick();
  };
  return b;
}

function render() {
  document.body.classList.toggle('mini', displayMode === 'MINIMIZED');
  renderHead();
  renderBoard();
  renderSide();
  renderOverlay();
  updateTimer();
}

function renderHead() {
  const side = mySide();
  const k = [lang, S.phase, S.game, S.turn, side, S.x, S.o, S.end && S.end.winner].join('|');
  if (k === keys.head) return;
  keys.head = k;
  $('#phase').replaceChildren(el('b', null, tr(`phase.${S.phase}`, { n: S.game })));
  const h = $('#headline');
  h.replaceChildren();
  h.className = '';
  if (S.phase === 'LOBBY') h.append(el('span', 'title', 'PIXEL CARO'));
  else if (S.phase === 'PLAY') {
    if (side && S.turn === side) {
      h.className = 'mine';
      h.append(mark(side), el('span', null, tr('head.you')));
    } else {
      // no name iframe here: it would reload on every move; the glowing player card shows who
      h.append(mark(S.turn), el('span', null, `${S.turn.toUpperCase()} ${tr('head.turn')}`));
    }
  } else h.append(el('span', null, tr('head.over')));
}

// Board: built once per size, then only the changed cells are touched.
let cells = [];
let builtN = 0;
function buildBoard() {
  const b = $('#board');
  b.replaceChildren();
  cells = [];
  builtN = S.n;
  b.style.setProperty('--n', S.n);
  for (let i = 0; i < S.n * S.n; i++) {
    const c = el('button', 'cell');
    c.type = 'button';
    c.dataset.i = i;
    c.setAttribute('aria-label', `${Math.floor(i / S.n) + 1}-${(i % S.n) + 1}`);
    c.tabIndex = -1;
    b.append(c);
    cells.push({ e: c, k: '' });
  }
  fitBoard();
}
function renderBoard() {
  if (builtN !== S.n || !cells.length) buildBoard();
  const b = $('#board');
  const side = mySide();
  const myTurn = side && S.turn === side && !pending;
  b.classList.toggle('my-turn', !!myTurn);
  if (myTurn) b.dataset.ghost = side;
  else delete b.dataset.ghost;
  b.classList.toggle('over', S.phase === 'OVER');
  const last = S.moves[S.moves.length - 1];
  const win = new Set((S.end && S.end.line) || []);
  const winSide = S.end && S.end.winner;
  for (let i = 0; i < cells.length; i++) {
    let v = S.board[i] || '.';
    let cls = 'cell';
    if (v === '.' && pending && pending.i === i) {
      v = side;
      cls += ' pending';
    }
    if (v !== '.') cls += ` ${v}`;
    if (i === last && S.phase !== 'LOBBY') cls += ' last';
    if (win.has(i)) cls += ` win win-${winSide}`;
    if (cells[i].k !== cls) {
      cells[i].k = cls;
      cells[i].e.className = cls;
    }
  }
  const mv = $('#movecount');
  mv.textContent = S.phase === 'LOBBY' ? '' : tr('moves', { n: S.moves.length });
}
function fitBoard() {
  const wrap = $('#board-wrap');
  const n = builtN || S.n;
  const s = Math.max(12, Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight) / n) - 1);
  $('#board').style.setProperty('--cs', `${s}px`);
}
new ResizeObserver(() => fitBoard()).observe($('#board-wrap'));

$('#board').addEventListener('click', e => {
  const c = e.target.closest('.cell');
  if (!c) return;
  sound.unlock();
  play(+c.dataset.i);
});

function flashCell(i) {
  const c = cells[i];
  if (!c) return;
  c.e.classList.add('blocked');
  setTimeout(() => c.e.classList.remove('blocked'), 1600);
}

// ---------------------------------------------------------------- side panel
// room owner: take a player who is away out of the line. It asks first, since a mis-tap costs them their place.
const canBench = id => isOwner() && id !== me.id && allIds().includes(id);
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
function askBench(id) {
  closeAsk();
  const playing = S.phase === 'PLAY' && !!sideOf(id);
  const box = el('div', 'ask');
  box.id = 'ask';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  const card = el('div', 'card ask-card');
  const who = el('div', 'ask-who');
  who.append(nameFrame(id, { fontSize: '15px', textAlign: 'center' }));
  const row = el('div', 'ask-row');
  const no = btn('ghost', tr('bench.no'), closeAsk);
  const yes = btn('warn', tr('bench.yes'), () => {
    closeAsk();
    toOwner({ t: 'BENCH', id });
  });
  row.append(no, yes);
  card.append(el('h2', null, tr('bench.ask')), who, el('p', 'muted', tr(playing ? 'bench.askPlay' : 'bench.askLine')), row);
  box.append(card);
  box.addEventListener('click', e => e.target === box && closeAsk());
  document.body.append(box);
  no.focus();
}
function closeAsk() {
  const a = document.getElementById('ask');
  if (a) a.remove();
}

function playerCard(side) {
  const id = S[side];
  const card = el('div', `pcard ${side}`);
  if (!id) return card;
  const sc = S.scores[id] || { w: 0, l: 0, d: 0 };
  const top = el('div', 'p-top');
  top.append(mark(side, 'big'), hatted(id, 36));
  const info = el('div', 'p-info');
  const nm = el('div', 'p-name');
  nm.append(nameFrame(id, { fontSize: '14px' }));
  info.append(nm);
  const rec = el('div', 'p-rec');
  rec.append(el('span', 'num', `${sc.w}-${sc.l}`));
  if (id === me.id) rec.append(el('span', 'you', tr('you')));
  if (S.streak.id === id && S.streak.n >= 2) rec.append(el('span', 'streak', `🔥${S.streak.n}`));
  info.append(rec);
  top.append(info);
  if (canBench(id)) top.append(benchBtn(id));
  card.append(top, el('i', 'p-bar'));
  return card;
}

function renderSide() {
  const inLine = S.line.includes(me.id);
  const side = sideOf(me.id);
  const ids = seatIds();
  const k = JSON.stringify([
    lang,
    S.phase,
    S.game,
    S.x,
    S.o,
    S.line,
    S.scores,
    S.preds,
    predOpen(),
    S.end,
    S.streak,
    ids,
    resignArm,
    S.settings.mode,
  ]);
  // the active player's card glows; that changes every move, so it is a class, not a rebuild
  const turnFlag = () => {
    document.querySelectorAll('.pcard').forEach(c => c.classList.toggle('active', S.phase === 'PLAY' && c.classList.contains(S.turn)));
  };
  if (k === keys.side) return turnFlag();
  keys.side = k;

  // duel
  const duel = $('#duel');
  const duelKey = [S.x, S.o, (S.look || {})[S.x], (S.look || {})[S.o], S.phase === 'LOBBY', JSON.stringify(S.scores[S.x]), JSON.stringify(S.scores[S.o]), S.streak.id, S.streak.n, lang, isOwner(), allIds().join(',')].join('|');
  if (duelKey !== keys.duel) {
    keys.duel = duelKey;
    duel.replaceChildren();
    if (S.phase !== 'LOBBY' && S.x && S.o) {
      duel.append(el('h2', null, tr('side.duel')), playerCard('x'), el('div', 'vs', 'VS'), playerCard('o'));
      duel.hidden = false;
    } else duel.hidden = true;
  }
  turnFlag();

  // my buttons
  const act = $('#actions');
  act.replaceChildren();
  if (S.phase === 'PLAY' && side) {
    act.append(
      btn(resignArm ? 'warn' : 'ghost', tr(resignArm ? 'btn.sure' : 'btn.resign'), () => {
        if (!resignArm) {
          resignArm = true;
          keys.side = '';
          renderSide();
          setTimeout(() => {
            if (resignArm) {
              resignArm = false;
              keys.side = '';
              renderSide();
            }
          }, 3000);
          return;
        }
        resignArm = false;
        toOwner({ t: 'RESIGN', g: S.game });
      })
    );
  } else if (inLine) act.append(btn('ghost', tr('btn.leave'), () => toOwner({ t: 'LEAVE' })));
  else act.append(btn('go', tr('btn.join'), () => toOwner({ t: 'JOIN' })));

  // guess the winner
  const pred = $('#pred');
  pred.replaceChildren();
  if (S.phase === 'PLAY' || (S.phase === 'OVER' && S.end)) {
    const count = s => Object.values(S.preds).filter(v => v === s).length;
    const mine = S.preds[me.id];
    pred.append(el('h2', null, tr('pred.q')));
    const row = el('div', 'pred-row');
    ['x', 'o'].forEach(s => {
      const b = el('button', `pred-btn ${s}${mine === s ? ' on' : ''}`);
      b.type = 'button';
      b.append(mark(s), el('span', 'num', String(count(s))));
      b.disabled = !predOpen() || !!side;
      b.onclick = () => {
        sound.click();
        toOwner({ t: 'PRED', side: s });
      };
      row.append(b);
    });
    pred.append(row);
    let note = '';
    if (S.phase === 'OVER') note = S.end.winner ? (S.end.right ? tr('pred.right', { n: S.end.right }) : tr('pred.none')) : '';
    else if (mine) note = tr('pred.mine', { side: mine.toUpperCase() });
    else if (predOpen() && !side) note = tr('pred.closes', { n: PRED_MOVES });
    else if (!predOpen()) note = tr('pred.closed');
    if (note) pred.append(el('p', 'muted', note));
    pred.hidden = false;
  } else pred.hidden = true;

  // cheers
  const re = $('#reacts');
  if (!re.childElementCount) {
    REACTS.forEach(e => {
      const b = el('button', 'react', e);
      b.type = 'button';
      b.onclick = () => sendReact(e);
      re.append(b);
    });
  }
  $('#react-h').textContent = tr('side.react');

  // the line and the table hold name frames: rebuilt only when they change, not on every tap or prediction
  const ln = $('#line');
  const playing = id => S.phase === 'PLAY' && (id === S.x || id === S.o);
  const waiting = S.line.filter(id => ids.includes(id) && !playing(id));
  const lineKey = [lang, me.id, waiting.join(','), isOwner(), allIds().join(',')].join('|');
  if (lineKey !== keys.line) {
    keys.line = lineKey;
    ln.replaceChildren(el('h2', null, tr('side.line')));
    if (!waiting.length) ln.append(el('p', 'muted', tr('side.lineEmpty')));
    else {
      const ol = el('ol');
      waiting.forEach(id => {
        const li = el('li');
        li.append(nameFrame(id, { fontSize: '13px' }));
        if (id === me.id) li.append(el('span', 'you', tr('you')));
        if (canBench(id)) li.append(benchBtn(id));
        ol.append(li);
      });
      ln.append(ol);
    }
  }

  // scoreboard
  const sb = $('#scores');
  const rows = Object.entries(S.scores)
    .filter(([id]) => ids.includes(id))
    .sort((a, b) => b[1].w - a[1].w || a[1].l - b[1].l || b[1].p - a[1].p);
  const sbKey = JSON.stringify([lang, me.id, rows.slice(0, 10), isOwner() && S.phase !== 'PLAY']);
  if (sbKey === keys.sb) return;
  keys.sb = sbKey;
  sb.replaceChildren(el('h2', null, tr('side.score')));
  if (!rows.length) sb.append(el('p', 'muted', tr('side.scoreEmpty')));
  else {
    const t = el('table');
    const hr = el('tr');
    ['', tr('sc.w'), tr('sc.l'), tr('sc.d'), tr('sc.p')].forEach(h => hr.append(el('th', null, h)));
    t.append(hr);
    rows.slice(0, 10).forEach(([id, s]) => {
      const tr_ = el('tr', id === me.id ? 'me' : '');
      const td = el('td', 'nmcell');
      td.append(nameFrame(id, { fontSize: '13px' }));
      tr_.append(td, el('td', 'num', String(s.w)), el('td', 'num', String(s.l)), el('td', 'num', String(s.d)), el('td', 'num', String(s.p)));
      t.append(tr_);
    });
    sb.append(t);
  }
  if (isOwner() && S.phase !== 'PLAY' && rows.length) sb.append(btn('ghost small', tr('btn.reset'), () => toOwner({ t: 'RESET' })));
}

// ---------------------------------------------------------------- overlay cards
function setHelp(on) {
  helpOpen = on;
  keys.over = '';
  renderOverlay();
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

// Pixelify Sans draws 2, 3 and 5 alike at small sizes: put runs of digits in the number font.
function digits(text) {
  const f = document.createDocumentFragment();
  String(text)
    .split(/(\d+)/)
    .forEach((part, i) => part && f.append(i % 2 ? el('span', 'num', part) : part));
  return f;
}

const SETTING_FIELDS = [
  ['size', 'set.size', SIZES, v => `${v}×${v}`],
  ['rule', 'set.rule', RULES, v => tr(`rule.${v}`)],
  ['time', 'set.time', TIMES, v => (v ? tr('fmt.sec', { n: v }) : tr('fmt.none'))],
  ['mode', 'set.mode', MODES, v => tr(`mode.${v}`)],
  ['bot', 'set.bot', BOTS, v => tr(v ? `bot.l${v}` : 'bot.off')],
];

function settingsGrid() {
  const grid = el('div', 'settings');
  SETTING_FIELDS.forEach(([key, label, values, fmt]) => {
    const row = el('div', 'set');
    row.append(el('span', 'set-k', tr(label)));
    if (isOwner()) {
      const opts = el('div', 'opts');
      values.forEach(v => {
        const b = el('button', `opt${S.settings[key] === v ? ' on' : ''}`);
        b.append(digits(fmt(v)));
        b.type = 'button';
        b.onclick = () => {
          sound.click();
          toOwner({ t: 'SET', [key]: v });
        };
        opts.append(b);
      });
      row.append(opts);
    } else {
      const sv = el('b', 'set-v');
      sv.append(digits(fmt(S.settings[key])));
      row.append(sv);
    }
    grid.append(row);
  });
  return grid;
}

function lobbyCard(card) {
  card.classList.add('lobby');
  const h = el('h1');
  h.append(mark('x', 'big'), el('span', null, 'CARO'), mark('o', 'big'));
  card.append(h, el('p', 'lead', tr('lobby.sub')), stepsRow(), settingsGrid(), PROG.panel());
  const n = present().length;
  const cl = el('p', 'count-line');
  cl.append(digits(tr('lobby.inLine', { n })));
  card.append(cl);
  // the owner sees who is in the line, to take out someone who is away before starting
  const inLine = S.line.filter(id => allIds().includes(id));
  if (isOwner() && inLine.some(canBench)) {
    const ol = el('ol', 'lobby-line');
    inLine.forEach(id => {
      const li = el('li');
      li.append(nameFrame(id, { fontSize: '13px' }));
      if (canBench(id)) li.append(benchBtn(id));
      ol.append(li);
    });
    card.append(ol);
  }
  const row = el('div', 'row');
  if (S.line.includes(me.id)) row.append(btn('ghost', tr('btn.leave'), () => toOwner({ t: 'LEAVE' })));
  else row.append(btn('go big', tr('btn.join'), () => toOwner({ t: 'JOIN' })));
  if (isOwner()) row.append(btn('on big', tr('btn.start'), () => toOwner({ t: 'START' }), n < 2));
  card.append(row);
  if (n < 2) card.append(el('p', 'note', tr('lobby.need')));
  else if (!isOwner()) card.append(el('p', 'muted wait', tr('lobby.waitHost')));
}

function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, tr('help.title')));
  const mic = el('p', 'mic-note');
  mic.append(el('b', null, tr('help.micB')), tr('help.mic'));
  card.append(mic);
  const list = el('dl', 'rules');
  for (let i = 1; i <= 6; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`, { n: PRED_MOVES })));
  card.append(list, authorCard(), btn('go', tr('help.ok'), () => setHelp(false)));
}

function renderOverlay() {
  const ov = $('#overlay');
  const k = [lang, helpOpen, S.phase, JSON.stringify(S.settings), S.line.join(','), allIds().join(','), isOwner(), PROG.key()].join('|');
  if (k === keys.over) return;
  keys.over = k;
  const show = helpOpen || S.phase === 'LOBBY';
  ov.hidden = !show;
  ov.replaceChildren();
  if (!show) return;
  const card = el('div', 'card');
  if (helpOpen) helpCard(card);
  else lobbyCard(card);
  ov.append(card);
}

// Result: a banner under the board, so the winning five stays visible.
let overKey = '';
let rateGame = '';
function renderResult() {
  const r = $('#result');
  if (S.phase !== 'OVER' || !S.end) {
    r.hidden = true;
    $('#rate').hidden = true;
    overKey = '';
    return;
  }
  const k = [lang, S.game, isOwner(), present().length, !!deadline].join('|');
  if (k !== overKey) {
    overKey = k;
    r.replaceChildren();
    const e = S.end;
    const head = el('div', 'res-head');
    if (e.winner) {
      head.append(mark(e.winner, 'big'));
      const who = el('div', 'res-who');
      who.append(nameFrame(S[e.winner], { fontSize: '16px', color: '#ffcd75' }));
      head.append(who, el('b', 'res-title', tr('over.win', { side: e.winner.toUpperCase() })));
    } else head.append(el('b', 'res-title', tr('over.draw')));
    const loser = e.winner ? other(e.winner).toUpperCase() : '';
    r.append(head, el('p', 'res-why', tr(`why.${e.reason}`, { side: loser })));
    const fresh = PROG.endBlock();
    if (fresh) r.append(fresh);
    const row = el('div', 'row');
    row.append(el('span', 'res-next'));
    if (isOwner()) {
      row.append(btn('ghost small', tr('btn.lobby'), () => toOwner({ t: 'LOBBY' })));
      row.append(btn('go small', tr('btn.next'), () => toOwner({ t: 'START' }), present().length < 2));
    }
    r.append(row);
    r.hidden = false;
    // the rating card sits at the top of the side panel, so the board keeps its size
    if (k.split('|')[1] !== rateGame) {
      rateGame = k.split('|')[1];
      const rs = $('#rate');
      const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang });
      rs.replaceChildren();
      if (rate) rs.append(rate);
      rs.hidden = !rate;
    }
  }
  const next = r.querySelector('.res-next');
  if (next) {
    const s = deadline ? Math.ceil(Math.max(0, deadline - Date.now()) / 1000) : 0;
    next.textContent = present().length < 2 ? tr('over.needMore') : s ? tr('over.next', { n: s }) : tr('over.wait');
  }
}

// ---------------------------------------------------------------- timer
let lastTick = 0;
function updateTimer() {
  renderResult();
  const t = $('#timer');
  if (S.phase !== 'PLAY' || !deadline || !S.settings.time) {
    t.hidden = true;
    document.querySelectorAll('.p-bar').forEach(b => (b.style.width = '0'));
    return;
  }
  const left = Math.max(0, deadline - Date.now());
  const s = Math.ceil(left / 1000);
  const frac = Math.min(1, left / (S.settings.time * 1000));
  t.hidden = false;
  t.querySelector('span').textContent = String(s);
  t.querySelector('b').style.width = `${frac * 100}%`;
  t.classList.toggle('low', s <= 5);
  const bar = document.querySelector(`.pcard.${S.turn} .p-bar`);
  document.querySelectorAll('.p-bar').forEach(b => (b.style.width = b === bar ? `${frac * 100}%` : '0'));
  if (mySide() === S.turn && s <= 5 && s > 0 && s !== lastTick) {
    lastTick = s;
    sound.tick();
  }
}

// ---------------------------------------------------------------- cheers
let lastReactAt = 0;
function sendReact(e) {
  const now = Date.now();
  if (now - lastReactAt < REACT_GAP_MS) return;
  lastReactAt = now;
  toOwner({ t: 'REACT', e });
}
function floatReact(e) {
  if (displayMode === 'MINIMIZED') return;
  const f = el('span', 'float', e);
  f.style.left = `${10 + Math.random() * 80}%`;
  $('#fx').append(f);
  setTimeout(() => f.remove(), 2200);
}

// ---------------------------------------------------------------- author
// Free4Talk's App Store says apps are made by other developers, so the help card says who.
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
  const fb = window.F4TFeedback && window.F4TFeedback.button({ game: GAME_NAME, lang });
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
  // Free4Talk's app iframe has no allow-popups, so there window.open returns null: copy instead.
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

// ---------------------------------------------------------------- toast + confetti
function toast(text, kind = 'bad') {
  const t = $('#toast');
  t.textContent = text;
  t.className = kind;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 2600);
}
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
  const tone = (freqs, dur = 0.1, type = 'square', vol = 0.04) => {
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
    start: () => tone([392, 523, 659], 0.12),
    place: n => tone([n % 2 ? 440 : 330], 0.06, 'square', 0.035),
    turn: () => tone([660, 880], 0.08),
    click: () => tone([520], 0.05, 'square', 0.03),
    tick: () => tone([1200], 0.04, 'square', 0.02),
    good: () => tone([523, 784], 0.12, 'triangle', 0.05),
    bad: () => tone([200, 150], 0.12, 'sawtooth', 0.03),
    win: () => tone([523, 659, 784, 1046, 1318], 0.12, 'triangle', 0.06),
  };
})();

// ---------------------------------------------------------------- wiring
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
$('#help-btn').addEventListener('click', () => setHelp(!helpOpen));
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  sound.click();
  window.F4TChangelog.open({ game: GAME_ID, lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang });
});
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  setLang(lang === 'vi' ? 'en' : 'vi');
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') closeAsk();
  if (e.key === 'Escape' && helpOpen) setHelp(false);
});

setInterval(() => {
  ownerTick();
  updateTimer();
}, 200);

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
  fitBoard();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (isOwner()) onOwner(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  started = true;
  if (isOwner()) ownerPlayers();
  else toOwner({ t: 'HELLO' });
  render();
});

S.board = '.'.repeat(S.n * S.n);
staticText();
render();
f4t.sendReady();

if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__caro = {
    get S() {
      return S;
    },
    PROG,
    toOwner,
    botPick,
  };

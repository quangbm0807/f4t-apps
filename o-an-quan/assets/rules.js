// Ô Ăn Quan rules + bot, no DOM and no network (also loaded by node for tests).
// The board is a ring of 12 cells:
//   0 = left Quan, 1..5 = seat 0's row (left to right), 6 = right Quan,
//   7..11 = seat 1's row (right to left, so the ring goes round).
// dir +1 walks 0→1→…→11→0, dir −1 walks the other way.
// applyMove() is pure: it returns the new state plus the list of steps the UI animates.
(function (root) {
  const N = 12;
  const QL = 0;
  const QR = 6;
  const ROWS = [[1, 2, 3, 4, 5], [7, 8, 9, 10, 11]];
  const MAX_ROUNDS = 400; // relay sowing could in theory cycle; stop the turn if it does

  const isQuan = i => i === QL || i === QR;
  const owner = i => (i >= 1 && i <= 5 ? 0 : i >= 7 && i <= 11 ? 1 : -1);
  const nxt = (i, d) => (i + d + N) % N;

  function newGame(opts = {}) {
    const dan = Array(N).fill(5);
    dan[QL] = 0;
    dan[QR] = 0;
    const quan = Array(N).fill(0);
    quan[QL] = 1;
    quan[QR] = 1;
    return {
      dan, quan,
      cap: [{ dan: 0, quan: 0 }, { dan: 0, quan: 0 }],
      debt: [0, 0],
      turn: opts.first === 1 ? 1 : 0,
      over: false, winner: -1, reason: '', moves: 0,
      opts: { quanValue: opts.quanValue === 5 ? 5 : 10, quanNon: opts.quanNon !== false },
    };
  }

  function clone(s) {
    return {
      dan: s.dan.slice(), quan: s.quan.slice(),
      cap: [{ ...s.cap[0] }, { ...s.cap[1] }],
      debt: s.debt.slice(),
      turn: s.turn, over: s.over, winner: s.winner, reason: s.reason, moves: s.moves,
      opts: { ...s.opts },
    };
  }

  const empty = (s, i) => s.dan[i] === 0 && s.quan[i] === 0;

  // Quan non: a Quan cell that still holds its Quan but fewer than 5 dân cannot be eaten.
  function canEat(s, i) {
    if (empty(s, i)) return false;
    if (isQuan(i) && s.quan[i] && s.opts.quanNon && s.dan[i] < 5) return false;
    return true;
  }

  const points = (s, p) => s.cap[p].dan + s.cap[p].quan * s.opts.quanValue;
  const score = s => [points(s, 0), points(s, 1)];

  function legalMoves(s) {
    if (s.over) return [];
    const out = [];
    for (const i of ROWS[s.turn]) if (s.dan[i] > 0) out.push({ cell: i, dir: 1 }, { cell: i, dir: -1 });
    return out;
  }

  // Game over: each side takes the dân left on its own row, then borrowed dân are paid back.
  function finish(s, steps, reason, loser) {
    for (const p of [0, 1]) {
      let got = 0;
      for (const i of ROWS[p]) { got += s.dan[i]; s.dan[i] = 0; }
      s.cap[p].dan += got;
      if (steps && got) steps.push({ t: 'sweep', p, n: got });
    }
    for (const p of [0, 1]) {
      if (!s.debt[p]) continue;
      s.cap[p].dan -= s.debt[p];
      s.cap[1 - p].dan += s.debt[p];
      if (steps) steps.push({ t: 'repay', p, n: s.debt[p] });
    }
    s.over = true;
    s.reason = reason;
    if (loser === 0 || loser === 1) s.winner = 1 - loser;
    else {
      const [a, b] = score(s);
      s.winner = a > b ? 0 : b > a ? 1 : -1;
    }
    if (steps) steps.push({ t: 'end', winner: s.winner, reason });
  }

  // Start of a turn with an empty row: put 1 dân back on each of the 5 cells,
  // from your own catch first, then borrowed from the other side. Can't find 5: you lose.
  function refill(s, steps) {
    const p = s.turn;
    if (ROWS[p].some(i => s.dan[i] > 0)) return;
    const own = Math.min(5, s.cap[p].dan);
    const borrow = Math.min(5 - own, s.cap[1 - p].dan);
    if (own + borrow < 5) { finish(s, steps, 'broke', p); return; }
    s.cap[p].dan -= own;
    s.cap[1 - p].dan -= borrow;
    s.debt[p] += borrow;
    for (const i of ROWS[p]) s.dan[i] = 1;
    if (steps) steps.push({ t: 'refill', p, own, borrow });
  }

  function applyMove(s0, cell, dir, quiet) {
    const s = clone(s0);
    const steps = quiet ? null : [];
    const p = s.turn;
    if (s.over || owner(cell) !== p || s.dan[cell] === 0 || (dir !== 1 && dir !== -1)) throw new Error('illegal move');
    let pos = cell;
    let hand = s.dan[cell];
    s.dan[cell] = 0;
    if (steps) steps.push({ t: 'pick', cell, n: hand });
    for (let round = 0; ; round++) {
      while (hand > 0) {
        pos = nxt(pos, dir);
        s.dan[pos]++;
        hand--;
        if (steps) steps.push({ t: 'sow', cell: pos });
      }
      const a = nxt(pos, dir);
      if (round >= MAX_ROUNDS) { if (steps) steps.push({ t: 'stop', why: 'loop' }); break; }
      if (!empty(s, a)) {
        if (isQuan(a)) { if (steps) steps.push({ t: 'stop', cell: a, why: 'quan' }); break; }
        hand = s.dan[a];
        s.dan[a] = 0;
        pos = a;
        if (steps) steps.push({ t: 'pick', cell: a, n: hand });
        continue;
      }
      // a is empty: eat the cell after it, and keep going while "empty, full" repeats.
      let e = a;
      let ate = 0;
      for (;;) {
        const b = nxt(e, dir);
        if (!canEat(s, b)) break;
        const got = { dan: s.dan[b], quan: s.quan[b] };
        s.cap[p].dan += got.dan;
        s.cap[p].quan += got.quan;
        s.dan[b] = 0;
        s.quan[b] = 0;
        ate++;
        if (steps) steps.push({ t: 'eat', cell: b, p, dan: got.dan, quan: got.quan, chain: ate });
        e = nxt(b, dir);
        if (!empty(s, e)) break;
      }
      if (steps) steps.push({ t: 'stop', why: ate ? 'ate' : 'empty' });
      break;
    }
    s.moves++;
    if (empty(s, QL) && empty(s, QR)) finish(s, steps, 'quan');
    else {
      s.turn = 1 - p;
      refill(s, steps);
    }
    return { state: s, steps };
  }

  // ---- bot ----
  // Borrowed dân go back at the end, so each one costs the borrower 2 points of lead.
  function evaluate(s, p) {
    if (s.over) {
      const d = points(s, p) - points(s, 1 - p);
      return s.winner === p ? 1000 + d : s.winner === 1 - p ? -1000 + d : 0;
    }
    let v = points(s, p) - points(s, 1 - p) - 2 * (s.debt[p] - s.debt[1 - p]);
    for (const i of ROWS[p]) v += 0.2 * s.dan[i];
    for (const i of ROWS[1 - p]) v -= 0.2 * s.dan[i];
    return v;
  }

  function negamax(s, depth, alpha, beta) {
    if (depth === 0 || s.over) return evaluate(s, s.turn);
    let best = -Infinity;
    for (const m of legalMoves(s)) {
      const { state } = applyMove(s, m.cell, m.dir, true);
      // turns always alternate, unless the game just ended
      const v = state.over ? evaluate(state, s.turn) : -negamax(state, depth - 1, -beta, -alpha);
      if (v > best) best = v;
      if (v > alpha) alpha = v;
      if (alpha >= beta) break;
    }
    return best;
  }

  const DEPTH = { easy: 0, medium: 1, hard: 5 };

  function bestMove(s, level = 'medium', rand = Math.random) {
    const moves = legalMoves(s);
    if (!moves.length) return null;
    const depth = DEPTH[level] ?? 1;
    if (depth === 0) return moves[Math.floor(rand() * moves.length)];
    let best = -Infinity;
    let pick = [];
    for (const m of moves) {
      const { state } = applyMove(s, m.cell, m.dir, true);
      const v = state.over || depth === 1 ? evaluate(state, s.turn) : -negamax(state, depth - 1, -Infinity, Infinity);
      if (v > best + 1e-9) { best = v; pick = [m]; } else if (Math.abs(v - best) <= 1e-9) pick.push(m);
    }
    return pick[Math.floor(rand() * pick.length)];
  }

  const api = { N, QL, QR, ROWS, isQuan, owner, nxt, newGame, clone, empty, canEat, points, score, legalMoves, applyMove, evaluate, bestMove };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.OAQ = api;
})(typeof window !== 'undefined' ? window : globalThis);

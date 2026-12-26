// Game-tree search shared by the board games with a bot. No DOM: runs in a page,
// a Worker (bot.js) or Node.
//
// makeSearch(P) works on a position object P that knows its own rules:
//   side, ply, lo, hi            side to move, plies made since load, 2 x 32-bit hash
//   gen(list, capsOnly)          fills list with pseudo-legal moves (ints: from | to << 8 | flags), returns the count
//   make(m) -> bool / unmake()   make returns false (and undoes itself) when it leaves the own king in check
//   makeNull() / unmakeNull() / nullOk()
//   inCheck()  evaluate()        evaluate: centipawns for the side to move
//   gain(m) attacker(m) hist(m)  value captured (0 = quiet), value of the moving piece, history slot (0..4095)
//   rep()                        null, or the score for the side to move when the position repeats
//   noMove(ply)                  score when the side to move has no legal move (mate or stalemate)
(function (root) {
  const INF = 32000;
  const MATE = 30000;
  const MAXPLY = 96;
  const TT_BITS = 18;
  const TT_SIZE = 1 << TT_BITS;
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  function makeSearch(P) {
    const lists = Array.from({ length: MAXPLY + 2 }, () => new Int32Array(256));
    const scores = Array.from({ length: MAXPLY + 2 }, () => new Int32Array(256));
    const killers = new Int32Array((MAXPLY + 2) * 2);
    const history = new Int32Array(8192);
    const ttKey = new Int32Array(TT_SIZE);
    const ttMove = new Int32Array(TT_SIZE);
    const ttVal = new Int16Array(TT_SIZE);
    const ttInfo = new Int16Array(TT_SIZE); // depth << 2 | bound (1 exact, 2 lower, 3 upper)
    let nodes = 0;
    let stop = false;
    let endAt = 0;
    let noise = 0;
    let seed = 0;

    // The same position always gets the same nudge within one search, and another one in the next search:
    // small at the top levels (so games differ), large at the low ones (so they misjudge).
    function evaluate() {
      let v = P.evaluate();
      if (noise) {
        let h = Math.imul(P.lo ^ seed, 0x9e3779b1);
        h ^= h >>> 15;
        v += ((h >>> 0) % (2 * noise + 1)) - noise;
      }
      return v;
    }
    function order(list, sc, n, tt, ply) {
      const k1 = killers[ply * 2];
      const k2 = killers[ply * 2 + 1];
      for (let i = 0; i < n; i++) {
        const m = list[i];
        const g = P.gain(m);
        if (m === tt) sc[i] = 1 << 30;
        else if (g > 0) sc[i] = (1 << 26) + g * 16 - P.attacker(m);
        else if (m === k1) sc[i] = (1 << 25) + 1;
        else if (m === k2) sc[i] = 1 << 25;
        else sc[i] = history[P.side * 4096 + P.hist(m)];
      }
    }
    function pick(list, sc, i, n) {
      let b = i;
      for (let j = i + 1; j < n; j++) if (sc[j] > sc[b]) b = j;
      if (b !== i) {
        const m = list[b];
        list[b] = list[i];
        list[i] = m;
        const s = sc[b];
        sc[b] = sc[i];
        sc[i] = s;
      }
      return list[i];
    }

    function quiesce(alpha, beta, ply, q) {
      nodes++;
      if ((nodes & 1023) === 0 && endAt && now() > endAt) stop = true;
      if (stop) return 0;
      if (ply >= MAXPLY) return evaluate();
      const chk = q < 4 && P.inCheck();
      let best = -INF;
      if (!chk) {
        best = evaluate();
        if (best >= beta) return best;
        if (best > alpha) alpha = best;
      }
      const base = best;
      const list = lists[ply];
      const sc = scores[ply];
      const n = P.gen(list, !chk);
      order(list, sc, n, 0, ply);
      let legal = 0;
      for (let i = 0; i < n; i++) {
        const m = pick(list, sc, i, n);
        if (!chk && base + P.gain(m) + 200 <= alpha) continue;
        if (!P.make(m)) continue;
        legal++;
        const v = -quiesce(-beta, -alpha, ply + 1, q + 1);
        P.unmake();
        if (stop) return 0;
        if (v > best) {
          best = v;
          if (v > alpha) alpha = v;
          if (v >= beta) break;
        }
      }
      if (chk && !legal) return P.noMove(ply);
      return best;
    }

    function search(depth, alpha, beta, ply, canNull) {
      if ((++nodes & 1023) === 0 && endAt && now() > endAt) stop = true;
      if (stop) return 0;
      const r = P.rep(ply);
      if (r !== null) return r;
      if (ply >= MAXPLY) return evaluate();
      const chk = P.inCheck();
      if (chk) depth++;
      if (depth <= 0) return quiesce(alpha, beta, ply, 0);
      const pv = beta - alpha > 1;
      const slot = P.lo & (TT_SIZE - 1);
      let tt = 0;
      if (ttKey[slot] === P.hi && ttInfo[slot]) {
        tt = ttMove[slot];
        if (!pv && ttInfo[slot] >> 2 >= depth) {
          let v = ttVal[slot];
          if (v > MATE - 500) v -= ply;
          else if (v < -MATE + 500) v += ply;
          const b = ttInfo[slot] & 3;
          if (b === 1 || (b === 2 && v >= beta) || (b === 3 && v <= alpha)) return v;
        }
      }
      if (canNull && !pv && !chk && depth >= 3 && P.nullOk() && evaluate() >= beta) {
        P.makeNull();
        const v = -search(depth - 3 - (depth > 6 ? 1 : 0), -beta, -beta + 1, ply + 1, false);
        P.unmakeNull();
        if (stop) return 0;
        if (v >= beta) return v > MATE - 500 ? beta : v;
      }
      const list = lists[ply];
      const sc = scores[ply];
      const n = P.gen(list, false);
      order(list, sc, n, tt, ply);
      const a0 = alpha;
      let best = -INF;
      let bm = 0;
      let legal = 0;
      for (let i = 0; i < n; i++) {
        const m = pick(list, sc, i, n);
        const quiet = P.gain(m) === 0;
        if (!P.make(m)) continue;
        legal++;
        let v;
        if (legal === 1) v = -search(depth - 1, -beta, -alpha, ply + 1, true);
        else {
          let red = 0;
          if (depth >= 3 && legal > 4 && quiet && !chk) red = legal > 14 && depth > 4 ? 2 : 1;
          v = -search(depth - 1 - red, -alpha - 1, -alpha, ply + 1, true);
          if (v > alpha && red) v = -search(depth - 1, -alpha - 1, -alpha, ply + 1, true);
          if (v > alpha && v < beta) v = -search(depth - 1, -beta, -alpha, ply + 1, true);
        }
        P.unmake();
        if (stop) return 0;
        if (v > best) {
          best = v;
          bm = m;
          if (v > alpha) alpha = v;
          if (v >= beta) {
            if (quiet) {
              if (killers[ply * 2] !== m) {
                killers[ply * 2 + 1] = killers[ply * 2];
                killers[ply * 2] = m;
              }
              const h = P.side * 4096 + P.hist(m);
              history[h] += depth * depth;
              if (history[h] > 1 << 22) for (let k = 0; k < history.length; k++) history[k] >>= 1;
            }
            break;
          }
        }
      }
      if (!legal) return P.noMove(ply);
      let sv = best;
      if (sv > MATE - 500) sv += ply;
      else if (sv < -MATE + 500) sv -= ply;
      ttKey[slot] = P.hi;
      ttMove[slot] = bm;
      ttVal[slot] = sv;
      ttInfo[slot] = (Math.min(depth, 200) << 2) | (best >= beta ? 2 : best > a0 ? 1 : 3);
      return best;
    }

    // opts: { depth, ms, noise, rand } -> { m, score, depth, nodes } (m = 0 when there is no legal move)
    function best(opts) {
      const rand = opts.rand || Math.random;
      nodes = 0;
      stop = false;
      noise = opts.noise || 0;
      seed = Math.floor(rand() * 4294967296) | 0;
      const t0 = now();
      endAt = 0; // depth 1 always completes
      killers.fill(0);
      history.fill(0);
      ttInfo.fill(0);
      const buf = new Int32Array(256);
      const n = P.gen(buf, false);
      let roots = [];
      for (let i = 0; i < n; i++) {
        if (!P.make(buf[i])) continue;
        P.unmake();
        roots.push({ m: buf[i], s: P.gain(buf[i]) + rand() });
      }
      if (!roots.length) return { m: 0, score: 0, depth: 0, nodes };
      roots.sort((a, b) => b.s - a.s);
      let out = { m: roots[0].m, score: 0, depth: 0, nodes };
      if (roots.length === 1 && opts.ms) return out;
      const maxD = Math.min(opts.depth || 40, 40);
      for (let d = 1; d <= maxD; d++) {
        if (d === 2 && opts.ms) endAt = t0 + opts.ms;
        let alpha = -INF;
        let bm = 0;
        for (const r of roots) {
          P.make(r.m);
          let v;
          if (!bm) v = -search(d - 1, -INF, INF, 1, true);
          else {
            v = -search(d - 1, -alpha - 1, -alpha, 1, true);
            if (!stop && v > alpha) v = -search(d - 1, -INF, -alpha, 1, true);
          }
          P.unmake();
          if (stop) break;
          if (v > alpha) {
            alpha = v;
            bm = r.m;
            out = { m: bm, score: v, depth: d, nodes };
          }
        }
        if (stop) break;
        const k = roots.findIndex(r => r.m === out.m);
        roots.unshift(...roots.splice(k, 1));
        if (Math.abs(out.score) > MATE - 200) break; // a forced mate is found
        if (opts.ms && now() - t0 > opts.ms * 0.55) break; // the next depth would not finish
      }
      out.nodes = nodes;
      return out;
    }
    return { best };
  }

  // The five bot levels. slip = chance of playing any legal move instead of the best one.
  const LEVELS = [
    { depth: 1, noise: 130, slip: 0.28 },
    { depth: 2, noise: 60, slip: 0.08 },
    { depth: 3, noise: 25, slip: 0 },
    { depth: 6, noise: 10, slip: 0, ms: 700 },
    { depth: 40, noise: 4, slip: 0, ms: 2500 },
  ];
  const API = { makeSearch, LEVELS, MATE };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.BoardSearch = API;
})(typeof self !== 'undefined' ? self : this);

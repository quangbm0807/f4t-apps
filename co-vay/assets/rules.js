// Cờ vây (Go) rules + bot. No DOM: runs in the page, in the bot Worker and in Node (node dev/test-covay.js).
//
// Public game state g (plain JSON, travels in STATE):
//   z  board size (9 | 13 | 19)   b  z*z chars, row by row from the top: '.' empty, 'X' Black, 'O' White
//   t  side to move (0 Black, 1 White)   n  moves played (passes too)
//   k  keys of every position so far (no position may come back: positional superko)
//   ps passes in a row: play stops for counting when it reaches 2, 4, ... (after "play on" two new passes are needed)
//   cp stones each side has captured   lm last point played (-1: pass or none)
// A move is a point 0..z*z-1, or -1 = pass. Suicide is not allowed. Counting: area (stones + territory), komi for White.
(function (root) {
  const KOMI = 7.5;
  const SIZES = [9, 13, 19];

  // ---------------------------------------------------------------- fast board (bordered, chains with pseudo-liberties)
  let zs = 0x3c6ef372;
  const zr = () => {
    zs = (zs + 0x6d2b79f5) | 0;
    let t = Math.imul(zs ^ (zs >>> 15), 1 | zs);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  };
  const Z1 = new Int32Array(3 * 441).map(zr), Z2 = new Int32Array(3 * 441).map(zr);

  // geometry of one board size
  const GEO = {};
  function geo(N) {
    if (GEO[N]) return GEO[N];
    const S = N + 2;
    const L = S * S;
    const box = Array.from({ length: N * N }, (_, i) => (((i / N) | 0) + 1) * S + (i % N) + 1);
    const back = new Int16Array(L).fill(-1);
    const line = new Uint8Array(L);
    box.forEach((p, i) => {
      back[p] = i;
      const r = (i / N) | 0, c = i % N;
      line[p] = Math.min(r, c, N - 1 - r, N - 1 - c);
    });
    return (GEO[N] = { N, S, L, box: Int16Array.from(box), back, line, D: [-S, -1, 1, S], X: [-S - 1, -S + 1, S - 1, S + 1] });
  }

  class Board {
    constructor(N) {
      const q = geo(N);
      this.q = q;
      this.N = N;
      this.c = new Uint8Array(q.L).fill(3); // 0 empty, 1 Black, 2 White, 3 edge
      this.h = new Int16Array(q.L); // stone -> root of its chain
      this.x = new Int16Array(q.L); // next stone of the chain (ring)
      this.z = new Int16Array(q.L); // root: stones
      this.lc = new Int32Array(q.L); // root: pseudo-liberties: count, sum, sum of squares
      this.ls = new Int32Array(q.L);
      this.lq = new Int32Array(q.L);
      this.e = new Int16Array(N * N); // empty points
      this.ei = new Int16Array(q.L);
      this.en = 0;
      this.ko = 0;
      this.h1 = 0;
      this.h2 = 0;
      this.cap = 0; // stones taken by the last play
      for (let i = 0; i < q.box.length; i++) {
        this.c[q.box[i]] = 0;
        this.addE(q.box[i]);
      }
    }
    addE(p) {
      this.ei[p] = this.en;
      this.e[this.en++] = p;
    }
    delE(p) {
      const i = this.ei[p], l = this.e[--this.en];
      this.e[i] = l;
      this.ei[l] = i;
    }
    copy(o) {
      this.c.set(o.c);
      this.h.set(o.h);
      this.x.set(o.x);
      this.z.set(o.z);
      this.lc.set(o.lc);
      this.ls.set(o.ls);
      this.lq.set(o.lq);
      this.e.set(o.e);
      this.ei.set(o.ei);
      this.en = o.en;
      this.ko = o.ko;
      this.h1 = o.h1;
      this.h2 = o.h2;
      this.cap = o.cap;
      return this;
    }
    // the chain with this root has exactly one liberty / which one
    atari(r) {
      return this.lc[r] > 0 && this.lc[r] * this.lq[r] === this.ls[r] * this.ls[r];
    }
    lib(r) {
      return this.ls[r] / this.lc[r];
    }
    // simple ko + no suicide
    ok(p, col) {
      const c = this.c, D = this.q.D;
      if (c[p] || p === this.ko) return false;
      for (let i = 0; i < 4; i++) {
        const v = c[p + D[i]];
        if (v === 0) return true;
        if (v !== 3 && this.atari(this.h[p + D[i]]) !== (v === col)) return true;
      }
      return false;
    }
    play(p, col) {
      const { c, h, x, z, lc, ls, lq } = this;
      const D = this.q.D;
      this.ko = 0;
      this.cap = 0;
      if (!p) return;
      const opp = 3 - col;
      c[p] = col;
      this.delE(p);
      this.h1 ^= Z1[col * 441 + p];
      this.h2 ^= Z2[col * 441 + p];
      h[p] = p;
      x[p] = p;
      z[p] = 1;
      let n = 0, s = 0, q = 0;
      for (let i = 0; i < 4; i++) {
        const a = p + D[i], v = c[a];
        if (v === 0) {
          n++;
          s += a;
          q += a * a;
        } else if (v !== 3) {
          const r = h[a];
          lc[r]--;
          ls[r] -= p;
          lq[r] -= p * p;
        }
      }
      lc[p] = n;
      ls[p] = s;
      lq[p] = q;
      let me = p;
      for (let i = 0; i < 4; i++) {
        const a = p + D[i];
        if (c[a] !== col || h[a] === me) continue;
        let r = h[a];
        let big = me;
        if (z[r] > z[big]) {
          big = r;
          r = me;
        }
        lc[big] += lc[r];
        ls[big] += ls[r];
        lq[big] += lq[r];
        z[big] += z[r];
        let y = r;
        do {
          h[y] = big;
          y = x[y];
        } while (y !== r);
        const t = x[big];
        x[big] = x[r];
        x[r] = t;
        me = big;
      }
      let last = 0;
      for (let i = 0; i < 4; i++) {
        const a = p + D[i];
        if (c[a] !== opp || lc[h[a]] !== 0) continue;
        last = a;
        this.cap += this.lift(h[a], opp);
      }
      if (this.cap === 1 && z[me] === 1 && lc[me] === 1) this.ko = last;
    }
    lift(r, col) {
      const { c, h, x, lc, ls, lq } = this;
      const D = this.q.D;
      let n = 0, y = r;
      do {
        const nx = x[y];
        c[y] = 0;
        this.addE(y);
        this.h1 ^= Z1[col * 441 + y];
        this.h2 ^= Z2[col * 441 + y];
        for (let i = 0; i < 4; i++) {
          const v = c[y + D[i]];
          if (v === 0 || v === 3) continue;
          const g = h[y + D[i]];
          lc[g]++;
          ls[g] += y;
          lq[g] += y * y;
        }
        n++;
        y = nx;
      } while (y !== r);
      return n;
    }
    // a point nobody should fill: own stones on all sides and not a false eye
    eye(p, col) {
      const c = this.c, D = this.q.D, X = this.q.X;
      for (let i = 0; i < 4; i++) {
        const v = c[p + D[i]];
        if (v !== col && v !== 3) return false;
      }
      let bad = 0, edge = 0;
      for (let i = 0; i < 4; i++) {
        const v = c[p + X[i]];
        if (v === 3) edge = 1;
        else if (v === 3 - col) bad++;
      }
      return bad + edge < 2;
    }
    // liberties of the chain at a, counted up to max
    libs(a, max, out) {
      const c = this.c, x = this.x, D = this.q.D;
      let n = 0, y = a;
      do {
        for (let i = 0; i < 4; i++) {
          const p = y + D[i];
          if (c[p]) continue;
          let old = false;
          for (let j = 0; j < n; j++) if (out[j] === p) old = true;
          if (old) continue;
          out[n++] = p;
          if (n >= max) return n;
        }
        y = x[y];
      } while (y !== a);
      return n;
    }
  }

  // ---------------------------------------------------------------- 3x3 patterns around a point (from the MoGo / Michi list)
  // X and O are the two colours either way round, x = not X, o = not O, ' ' = edge, ? = anything
  const PATS = [
    ['XOX', '...', '???'], ['XO.', '...', '?.?'], ['XO?', 'X..', 'x.?'], ['.O.', 'X..', '...'],
    ['XO?', 'O.o', '?o?'], ['XO?', 'O.X', '???'], ['?X?', 'O.O', 'ooo'], ['OX?', 'o.O', '???'],
    ['X.?', 'O.?', '   '], ['OX?', 'X.O', '   '], ['?X?', 'x.O', '   '], ['?XO', 'x.x', '   '], ['?OX', 'X.O', '   '],
  ];
  let PT = null;
  function patTable() {
    if (PT) return PT;
    PT = new Uint8Array(65536);
    const val = { '.': 0, X: 1, O: 2, ' ': 3 };
    const wild = { '?': '.XO ', x: '.O ', o: '.X ' };
    const rot = s => [6, 3, 0, 7, 4, 1, 8, 5, 2].map(i => s[i]).join('');
    const flip = s => [2, 1, 0, 5, 4, 3, 8, 7, 6].map(i => s[i]).join('');
    const swap = s => s.replace(/[XOxo]/g, m => ({ X: 'O', O: 'X', x: 'o', o: 'x' }[m]));
    const all = new Set();
    PATS.forEach(p => {
      let s = p.join('');
      for (let i = 0; i < 4; i++) {
        [s, flip(s), swap(s), swap(flip(s))].forEach(y => all.add(y));
        s = rot(s);
      }
    });
    const fill = (s, i, key) => {
      if (i === 9) return (PT[key] = 1);
      if (i === 4) return fill(s, 5, key);
      for (const ch of wild[s[i]] || s[i]) fill(s, i + 1, (key << 2) | val[ch]);
      return 0;
    };
    all.forEach(s => fill(s, 0, 0));
    return PT;
  }
  function pat(B, p) {
    const c = B.c, S = B.q.S;
    return PT[(c[p - S - 1] << 14) | (c[p - S] << 12) | (c[p - S + 1] << 10) | (c[p - 1] << 8) | (c[p + 1] << 6) | (c[p + S - 1] << 4) | (c[p + S] << 2) | c[p + S + 1]];
  }

  // ---------------------------------------------------------------- tactics
  const LB = Array.from({ length: 80 }, () => new Int16Array(4));
  const pool = {};
  const tmpB = (N, i) => {
    const a = pool[N] || (pool[N] = []);
    return a[i] || (a[i] = new Board(N));
  };
  // the chain at a (colour col, one liberty) is to move: can it get out? (ladder reading)
  function escapes(B, a, col, d) {
    if (d > 60) return true;
    const T = tmpB(B.N, d);
    const c = B.c, D = B.q.D;
    // taking a neighbour in atari saves it
    let y = a;
    do {
      for (let i = 0; i < 4; i++) {
        const p = y + D[i];
        if (c[p] !== 3 - col || !B.atari(B.h[p])) continue;
        const l = B.lib(B.h[p]);
        if (!B.ok(l, col)) continue;
        T.copy(B).play(l, col);
        const n = T.libs(a, 3, LB[d]);
        if (n >= 2 && (n >= 3 || !caught(T, a, col, d + 1))) return true;
      }
      y = B.x[y];
    } while (y !== a);
    const l = B.lib(B.h[a]);
    if (!B.ok(l, col)) return false;
    T.copy(B).play(l, col);
    const n = T.libs(a, 3, LB[d]);
    return n >= 3 || (n === 2 && !caught(T, a, col, d + 1));
  }
  // the chain at a (two liberties), the other side to move: does a ladder catch it? returns the move or 0
  function caught(B, a, col, d) {
    if (d > 60) return 0;
    const L = new Int16Array(4);
    if (B.libs(a, 3, L) !== 2) return 0;
    const T = tmpB(B.N, d);
    for (let i = 0; i < 2; i++) {
      if (!B.ok(L[i], 3 - col)) continue;
      T.copy(B).play(L[i], 3 - col);
      const r = T.h[L[i]];
      if (T.atari(r) && T.z[r] > 0 && T.ok(T.lib(r), col) && T.z[r] > 1) continue;
      if (T.atari(T.h[a]) && !escapes(T, a, col, d + 1)) return L[i];
    }
    return 0;
  }
  // would the stone at p leave its own chain with one liberty?
  function selfAtari(B, p, col) {
    const c = B.c, D = B.q.D;
    let e = 0;
    for (let i = 0; i < 4; i++) if (c[p + D[i]] === 0) e++;
    if (e >= 2) return false;
    const T = tmpB(B.N, 70);
    T.copy(B).play(p, col);
    return T.atari(T.h[p]) && !(T.cap && T.z[T.h[p]] === 1 && T.ko);
  }

  // ---------------------------------------------------------------- playouts
  let seed = 1;
  const rnd = n => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) % n) | 0;
  };
  const cand = new Int16Array(16);
  function simMove(B, col, last) {
    const c = B.c, h = B.h, D = B.q.D, X = B.q.X;
    if (last) {
      // answer the last stone: take it, save my chain, 3x3 patterns
      let n = 0;
      if (rnd(10) < 9) {
        const r = h[last];
        if (c[last] === 3 - col && B.atari(r)) cand[n++] = B.lib(r);
        else
          for (let i = 0; i < 4; i++) {
            const a = last + D[i];
            if (c[a] !== col || !B.atari(h[a])) continue;
            // take a stone around, or run if that gives liberties
            const l = B.lib(h[a]);
            let y = a, got = 0;
            do {
              for (let j = 0; j < 4 && !got; j++) {
                const p = y + D[j];
                if (c[p] === 3 - col && B.atari(h[p])) got = B.lib(h[p]);
              }
              y = B.x[y];
            } while (y !== a && !got);
            if (got) cand[n++] = got;
            let e = 0;
            for (let j = 0; j < 4; j++) {
              const p = l + D[j];
              if (c[p] === 0) e++;
              else if (c[p] === col && h[p] !== h[a] && !B.atari(h[p])) e += 2;
            }
            if (e >= 2) cand[n++] = l;
          }
        if (n) {
          const p = cand[rnd(n)];
          if (B.ok(p, col)) return p;
        }
      }
      if (rnd(20) < 19) {
        n = 0;
        for (let i = 0; i < 4; i++) {
          let p = last + D[i];
          if (c[p] === 0 && pat(B, p)) cand[n++] = p;
          p = last + X[i];
          if (c[p] === 0 && pat(B, p)) cand[n++] = p;
        }
        while (n) {
          const i = rnd(n);
          const p = cand[i];
          if (B.ok(p, col) && !selfAtariFast(B, p, col)) return p;
          cand[i] = cand[--n];
        }
      }
    }
    const m = B.en;
    if (!m) return 0;
    const s = rnd(m);
    for (let i = 0; i < m; i++) {
      const p = B.e[s + i < m ? s + i : s + i - m];
      if (B.eye(p, col) || !B.ok(p, col)) continue;
      if (selfAtariFast(B, p, col) && rnd(8)) continue;
      return p;
    }
    return 0;
  }
  // cheap test: no free point next to p, no capture, and every own neighbour chain is short of liberties
  function selfAtariFast(B, p, col) {
    const c = B.c, h = B.h, D = B.q.D;
    let e = 0, own = 0, sz = 0;
    for (let i = 0; i < 4; i++) {
      const a = p + D[i], v = c[a];
      if (v === 0) e++;
      else if (v === col) {
        const r = h[a];
        if (e > 1) return false;
        own++;
        sz += B.z[r];
        // three or more pseudo-liberties besides p: call it safe
        if (B.lc[r] > 3) return false;
        const lc = B.lc[r], other = B.libs(a, 3, LB[79]);
        if (lc && other + e > 2) return false;
      } else if (v === 3 - col && B.atari(h[a])) return false;
    }
    if (e >= 2) return false;
    return own > 0 && sz > 1;
  }
  let amaf = new Int8Array(441);
  // plays the game to the end; returns Black area - White area (no komi)
  function playout(B, col, last, own) {
    let passes = 0;
    const max = B.N * B.N * 3;
    for (let i = 0; i < max && passes < 2; i++) {
      const p = simMove(B, col, last);
      if (p) {
        B.play(p, col);
        if (!amaf[p]) amaf[p] = col;
        passes = 0;
      } else {
        B.ko = 0;
        passes++;
      }
      last = p;
      col = 3 - col;
    }
    const c = B.c, box = B.q.box, D = B.q.D;
    let s = 0;
    for (let i = 0; i < box.length; i++) {
      const p = box[i];
      let v = c[p];
      if (!v) {
        let m = 0;
        for (let j = 0; j < 4; j++) if (c[p + D[j]] < 3) m |= c[p + D[j]];
        v = m === 1 || m === 2 ? m : 0;
      }
      if (v === 1) s++;
      else if (v === 2) s--;
      if (own) own[i] += v === 1 ? 1 : v === 2 ? -1 : 0;
    }
    return s;
  }

  // ---------------------------------------------------------------- tree search with RAVE
  const mk = p => ({ p, n: 0, w: 0, an: 0, aw: 0, pn: 10, pw: 5, kids: null });
  function grow(node, B, col, last, first) {
    patTable();
    const { S, line, D } = B.q;
    const c = B.c;
    const map = new Map();
    const kids = [];
    for (let i = 0; i < B.en; i++) {
      const p = B.e[i];
      if (B.eye(p, col) || !B.ok(p, col) || (first && !first(p))) continue;
      const k = mk(p);
      kids.push(k);
      map.set(p, k);
      // open area: third and fourth line are good, the edge is not
      let near = false;
      const ln = line[p];
      const R = B.N > 9 ? 3 : 2;
      for (let y = -R; y <= R && !near; y++)
        for (let x = -R; x <= R; x++) {
          const q = p + y * S + x;
          if (Math.abs(x) + Math.abs(y) > R || q < 0 || q >= B.q.L) continue;
          if (c[q] === 1 || c[q] === 2) near = true;
        }
      if (!near) {
        if (ln < 2) k.pn += 10;
        else if (ln === 2 || (ln === 3 && B.N > 9)) {
          k.pn += 10;
          k.pw += 10;
          const r = ((p / S) | 0) - 1, q = (p % S) - 1;
          const cr = Math.min(r, B.N - 1 - r), cq = Math.min(q, B.N - 1 - q);
          if (B.N > 9 && cr <= 3 && cq <= 3) {
            k.pn += 20;
            k.pw += 20;
          }
        }
      }
      if (last) {
        const dy = Math.abs(((p / S) | 0) - ((last / S) | 0)), dx = Math.abs((p % S) - (last % S));
        const d = dx + dy + Math.max(dx, dy);
        const b = d <= 2 ? 20 : d <= 4 ? 18 : d <= 6 ? 8 : 0;
        k.pn += b;
        k.pw += b;
      }
      if (pat(B, p)) {
        k.pn += 10;
        k.pw += 10;
      }
      if (selfAtari(B, p, col)) k.pn += 20;
    }
    // chains in trouble
    const seen = new Set();
    const L = new Int16Array(4);
    const bonus = (p, v) => {
      const k = map.get(p);
      if (!k) return;
      k.pn += v;
      k.pw += v;
    };
    for (let i = 0; i < B.q.box.length; i++) {
      const p = B.q.box[i];
      const v = c[p];
      if (!v || seen.has(B.h[p])) continue;
      const r = B.h[p];
      seen.add(r);
      const big = B.z[r] > 1 ? 30 : 15;
      const n = B.libs(p, 3, L);
      if (n === 1) {
        const a = L[0];
        if (v !== col) {
          // take it, more so if it could run
          bonus(a, escapes(B, p, v, 0) ? big + 10 : 8);
        } else if (escapes(B, p, v, 0)) {
          bonus(a, big);
          let y = p;
          do {
            for (let j = 0; j < 4; j++) {
              const q = y + D[j];
              if (c[q] === 3 - col && B.atari(B.h[q])) bonus(B.lib(B.h[q]), big);
            }
            y = B.x[y];
          } while (y !== p);
        } else {
          const k = map.get(a);
          if (k) k.pn += 20;
        }
      } else if (n === 2) {
        const a0 = L[0], a1 = L[1];
        const m = caught(B, p, v, 0);
        if (!m) continue;
        if (v !== col) bonus(m, big);
        else {
          bonus(a0, big / 2);
          bonus(a1, big / 2);
        }
      }
    }
    node.kids = kids;
  }
  const RAVE = 3000;
  function pick(node) {
    let best = null, bv = -1;
    for (const k of node.kids) {
      const n = k.n + k.pn, v = (k.w + k.pw) / n;
      let x = v;
      if (k.an) {
        const rv = k.aw / k.an;
        const b = k.an / (k.an + n + (n * k.an) / RAVE);
        x = b * rv + (1 - b) * v;
      }
      x += 1e-6 * rnd(100);
      if (x > bv) {
        bv = x;
        best = k;
      }
    }
    return best;
  }
  function think(B0, col, last, o) {
    const root1 = mk(0);
    grow(root1, B0, col, last, o.first);
    if (!root1.kids.length) return { kids: [], wr: 0 };
    const B = new Board(B0.N);
    const t0 = Date.now();
    let sims = 0, wins = 0;
    const path = [];
    while (sims < o.sims) {
      if (o.ms && (sims & 7) === 0 && Date.now() - t0 > o.ms) break;
      B.copy(B0);
      amaf.fill(0);
      path.length = 0;
      let node = root1, c = col, l = last;
      path.push(node);
      let ps = 0;
      while (node.kids && ps < 2) {
        const k = node.kids.length ? pick(node) : null;
        if (!k) {
          B.ko = 0;
          ps++;
          break;
        }
        B.play(k.p, c);
        if (!amaf[k.p]) amaf[k.p] = c;
        l = k.p;
        c = 3 - c;
        node = k;
        path.push(node);
        if (!node.kids && node.n >= 7) grow(node, B, c, l, null);
      }
      const s = playout(B, c, l, null) - KOMI;
      // mostly win or lose, a little for the margin: a side far ahead (or behind) still plays sensible moves
      const forB = (s > 0 ? 0.88 : 0) + 0.12 * (0.5 + (0.5 * s) / B0.q.box.length);
      // path[i] was played by col, 3 - col, ...
      let who = col;
      for (let i = 0; i < path.length; i++) {
        const nd = path[i];
        nd.n++;
        nd.w += who === 1 ? 1 - forB : forB; // for the side that moved into nd
        if (nd.kids) {
          const w = who === 1 ? forB : 1 - forB;
          for (const k of nd.kids)
            if (amaf[k.p] === who) {
              k.an++;
              k.aw += w;
            }
        }
        who = 3 - who;
      }
      if (s > 0 === (col === 1)) wins++;
      sims++;
    }
    return { kids: root1.kids.sort((a, b) => b.n - a.n || b.pw / b.pn - a.pw / a.pn), wr: wins / Math.max(1, sims), sims };
  }

  // ---------------------------------------------------------------- public rules
  const CH = '.XO';
  function load(g) {
    const B = new Board(g.z);
    const box = B.q.box;
    for (let i = 0; i < g.b.length; i++) if (g.b[i] !== '.') B.play(box[i], g.b[i] === 'X' ? 1 : 2);
    B.ko = 0;
    return B;
  }
  const keyOf = B => `${(B.h1 >>> 0).toString(36)}${(B.h2 >>> 0).toString(36)}`;
  const newGame = z => ({ z: SIZES.includes(z) ? z : 9, b: '.'.repeat((SIZES.includes(z) ? z : 9) ** 2), t: 0, n: 0, k: ['00'], ps: 0, cp: [0, 0], lm: -1 });
  // rows of . X O, for tests
  function fromRows(rows, t = 0) {
    const g = { z: rows.length, b: rows.join('').replace(/ /g, ''), t, n: 0, k: [], ps: 0, cp: [0, 0], lm: -1 };
    g.k = [keyOf(load(g))];
    return g;
  }
  const COLS = 'ABCDEFGHJKLMNOPQRST';
  const name = (z, p) => (p < 0 ? 'pass' : `${COLS[p % z]}${z - ((p / z) | 0)}`);
  // why a stone cannot go there: '' | 'full' | 'dead' | 'ko'
  function why(g, p, B) {
    if (!Number.isInteger(p) || p < 0 || p >= g.b.length || g.b[p] !== '.') return 'full';
    const T = B || load(g);
    const q = T.q.box[p];
    if (!T.ok(q, g.t + 1)) return 'dead';
    T.play(q, g.t + 1);
    return g.k.includes(keyOf(T)) ? 'ko' : '';
  }
  function apply(g, p) {
    if (p === -1) return { g: { ...g, t: 1 - g.t, n: g.n + 1, ps: g.ps + 1, lm: -1 }, cap: 0, name: 'pass' };
    const B = load(g);
    if (why(g, p, B)) return null;
    let b = '';
    const box = B.q.box;
    for (let i = 0; i < box.length; i++) b += CH[B.c[box[i]]];
    const cp = g.cp.slice();
    cp[g.t] += B.cap;
    return { g: { z: g.z, b, t: 1 - g.t, n: g.n + 1, k: g.k.concat(keyOf(B)), ps: 0, cp, lm: p }, cap: B.cap, name: name(g.z, p) };
  }
  const near = (z, p) => {
    const r = (p / z) | 0, c = p % z, o = [];
    if (r) o.push(p - z);
    if (c) o.push(p - 1);
    if (c < z - 1) o.push(p + 1);
    if (r < z - 1) o.push(p + z);
    return o;
  };
  // points reached from p through the given chars
  function flood(g, p, chars, skip) {
    const seen = new Set([p]), st = [p], edge = new Set();
    while (st.length)
      for (const q of near(g.z, st.pop())) {
        if (seen.has(q)) continue;
        const ch = skip && skip.has(q) ? '.' : g.b[q];
        if (chars.includes(ch)) {
          seen.add(q);
          st.push(q);
        } else edge.add(ch);
      }
    return { pts: [...seen], edge };
  }
  // area count. dead = points of dead stones. own: per point 'X' | 'O' | '.' (nobody)
  function score(g, dead = []) {
    const D = new Set(dead.filter(p => g.b[p] && g.b[p] !== '.'));
    const own = [...g.b].map((c, i) => (D.has(i) ? '.' : c));
    const done = new Set();
    for (let i = 0; i < own.length; i++) {
      if (own[i] !== '.' || done.has(i)) continue;
      const f = flood(g, i, '.', D);
      const o = f.edge.size === 1 ? [...f.edge][0] : '.';
      f.pts.forEach(p => {
        done.add(p);
        if (o !== '.') own[p] = o;
      });
    }
    const x = own.filter(c => c === 'X').length, w = own.filter(c => c === 'O').length + KOMI;
    return { x, o: w, w: x > w ? 0 : 1, by: Math.abs(x - w), own: own.join('') };
  }
  // who will own each point (-1 White .. 1 Black) by playing many games to the end
  function owners(g, sims) {
    patTable();
    const B0 = load(g), B = new Board(g.z);
    const own = new Float64Array(g.b.length);
    let s = 0;
    for (let i = 0; i < sims; i++) {
      B.copy(B0);
      s += playout(B, ((g.t + i) & 1) + 1, 0, own) > KOMI ? 1 : 0;
    }
    return { own: own.map(v => v / sims), wr: s / sims };
  }
  // stones that cannot live: the ones the other side ends up owning
  function deadStones(g, sims) {
    seed = 20261225;
    const { own } = owners(g, sims || (g.z === 19 ? 200 : 400));
    const out = [], done = new Set();
    for (let i = 0; i < g.b.length; i++) {
      if (g.b[i] === '.' || done.has(i)) continue;
      const f = flood(g, i, g.b[i]);
      f.pts.forEach(p => done.add(p));
      const m = f.pts.reduce((a, p) => a + own[p], 0) / f.pts.length;
      if (g.b[i] === 'X' ? m < -0.35 : m > 0.35) out.push(...f.pts);
    }
    return out.sort((a, b) => a - b);
  }
  // tapping a stone while counting: it and every stone of its colour around it (over empty points) change together
  function toggleDead(g, dead, p) {
    if (!g.b[p] || g.b[p] === '.') return dead;
    const col = g.b[p];
    const pts = flood(g, p, `${col}.`).pts.filter(q => g.b[q] === col);
    const D = new Set(dead);
    const on = !D.has(p);
    pts.forEach(q => (on ? D.add(q) : D.delete(q)));
    return [...D].sort((a, b) => a - b);
  }

  // ---------------------------------------------------------------- bot: 1..5
  // sims on 9x9 | time | how often it plays a careless move
  const LEVELS = [null, { sims: 12, slip: 0.35 }, { sims: 60, slip: 0.1 }, { sims: 450, slip: 0 }, { sims: 20000, ms: 1000, slip: 0 }, { sims: 60000, ms: 3200, slip: 0 }];
  function best(g, lv, rand = Math.random, over = {}) {
    const L = { ...LEVELS[lv], ...over };
    seed = 1 + Math.floor(rand() * 2147483000);
    patTable();
    const B0 = load(g);
    const box = B0.q.box, back = B0.q.back;
    const col = g.t + 1;
    const lastPass = g.ps > 0;
    // late in the game: only points that are still open matter. None left -> pass
    let open = null;
    if (g.n > g.b.length * 0.35 || lastPass) {
      const o = owners(g, g.z === 19 ? 120 : 200);
      open = i => {
        if (Math.abs(o.own[i]) < 0.9) return true;
        // a chain next to it is still in doubt
        return near(g.z, i).some(q => g.b[q] !== '.' && Math.abs(o.own[q]) < 0.8);
      };
      let any = false;
      for (let i = 0; i < g.b.length && !any; i++) any = g.b[i] === '.' && open(i) && !B0.eye(box[i], col) && B0.ok(box[i], col);
      if (!any) return -1;
      // the other side passed and I win the count as it stands
      if (lastPass && g.n > g.b.length * 0.25 && score(g, deadStones(g)).w === g.t) return -1;
    }
    const legal = p => {
      const i = back[p];
      return (!open || open(i)) && !why(g, i);
    };
    if (L.slip && rand() < L.slip) {
      const list = [];
      for (let i = 0; i < B0.en; i++) {
        const p = B0.e[i];
        if (B0.q.line[p] > 0 && !B0.eye(p, col) && B0.ok(p, col) && !selfAtari(B0, p, col) && legal(p)) list.push(p);
      }
      if (list.length) return back[list[Math.floor(rand() * list.length)]];
    }
    const last = g.lm >= 0 && g.b[g.lm] !== '.' ? box[g.lm] : 0;
    const r = think(B0, col, last, { sims: L.sims, ms: L.ms, first: legal });
    if (!r.kids.length) return -1;
    best.info = { wr: r.wr, sims: r.sims };
    return back[r.kids[0].p];
  }

  const RULES = { KOMI, SIZES, newGame, fromRows, apply, why, score, deadStones, toggleDead, best, name, near, owners, stop: g => g.ps > 0 && g.ps % 2 === 0, Board, LEVELS };
  if (typeof module !== 'undefined' && module.exports) module.exports = RULES;
  else root.RULES = RULES;
})(typeof self !== 'undefined' ? self : this);

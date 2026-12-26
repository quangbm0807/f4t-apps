// Cờ tướng (xiangqi) rules + bot. No DOM: runs in the page, in the bot Worker and in Node (node dev/test-cotuong.js).
//
// Public game state g (plain JSON, travels in STATE):
//   b  90 chars, row by row from Black's back rank (9 files x 10 ranks); upper case = Red, '.' = empty
//      K general, A advisor, B elephant, N horse, R chariot, C cannon, P soldier
//   t  side to move (0 Red, 1 Black)   h  half moves since a capture   n  half moves played
//   k  position keys since then (repetition)   ck  was the side to move in check there (0/1), same length as k
//   chk  the side to move is in check   pc  the side that will lose for perpetual check if it repeats once more (or -1)
//   over, w (0 | 1 | -1 draw), why ('mate' | 'stale' | 'perp' | 'rep' | 'move60' | 'material')
// A move is { f, t, p }: from, to (0..89); p is always ''.
(function (root) {
  const S = typeof require !== 'undefined' && typeof module !== 'undefined' ? require('./search.js') : root.BoardSearch;
  const MATE = S.MATE;
  const K = 1, A = 2, B = 3, N = 4, R = 5, C = 6, P = 7;
  const LET = '.KABNRCP.kabnrcp';
  const VAL = [0, 0, 200, 200, 430, 950, 470, 90];
  const ROW0 = 3, COL0 = 3; // the board sits inside a 16 x 16 box
  const toBox = s => ((((s / 9) | 0) + ROW0) << 4) | ((s % 9) + COL0);
  const toSq = q => ((q >> 4) - ROW0) * 9 + ((q & 15) - COL0);
  const SQ = Array.from({ length: 90 }, (_, s) => toBox(s));
  const IN = new Uint8Array(256), PAL = new Uint8Array(256), ROWOF = new Int8Array(256), COLOF = new Int8Array(256);
  SQ.forEach((q, s) => {
    const r = (s / 9) | 0, c = s % 9;
    IN[q] = 1;
    ROWOF[q] = r;
    COLOF[q] = c;
    if (c >= 3 && c <= 5 && (r <= 2 || r >= 7)) PAL[q] = 1;
  });
  const ORTH = [-16, -1, 1, 16];
  const DIAG = [-17, -15, 15, 17];
  const HORSE = [-33, -31, -18, -14, 14, 18, 31, 33];
  const LEG = [-16, -16, -1, 1, -1, 1, 16, 16];

  let zs = 0x7654321;
  const zr = () => {
    zs = (zs + 0x6d2b79f5) | 0;
    let t = Math.imul(zs ^ (zs >>> 15), 1 | zs);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return (t ^ (t >>> 14)) | 0;
  };
  const Z1 = new Int32Array(16 * 256).map(zr), Z2 = new Int32Array(16 * 256).map(zr);
  const ZS1 = zr(), ZS2 = zr();

  // piece value + place on the board; fr = rows forward from the own back rank (0..9), cc = files from the centre
  const PST = Array.from({ length: 16 }, () => new Int16Array(256));
  function place(ty, fr, cc) {
    switch (ty) {
      case K: return -fr * 25 - cc * 12;
      case A: return fr === 1 ? 6 : 0;
      case B: return cc === 0 ? 12 : cc === 4 ? -8 : 0;
      case N: return [-18, -6, 4, 6, 12, 18, 24, 26, 16, -6][fr] + (4 - cc) * 3 - (cc === 4 ? 14 : 0) - (fr === 1 && cc === 0 ? 40 : 0);
      case R: return [-12, 2, 4, 6, 12, 14, 16, 14, 18, 8][fr] + (cc < 2 ? 6 : 0);
      case C: return (cc === 0 ? 16 : 0) + (fr === 9 ? 10 : fr === 6 || fr === 7 ? -6 : 0);
      case P: {
        if (fr < 5) return fr === 4 ? 12 : cc === 0 ? 10 : 0;
        if (fr === 9) return 10 + (4 - cc) * 4;
        return [60, 85, 105, 100][fr - 5] + (4 - cc) * 12;
      }
      default: return 0;
    }
  }
  for (let ty = 1; ty <= 7; ty++)
    SQ.forEach((q, s) => {
      const r = (s / 9) | 0, cc = Math.abs((s % 9) - 4);
      PST[ty][q] = VAL[ty] + place(ty, 9 - r, cc);
      PST[ty | 8][q] = VAL[ty] + place(ty, r, cc);
    });

  class Pos {
    constructor() {
      this.b = new Int8Array(256);
      this.king = [0, 0];
      this.st = Array.from({ length: 1400 }, () => ({ m: 0, x: 0, h: 0, lo: 0, hi: 0, ck: 0 }));
      this.fc = new Int8Array(32);
    }
    load(g) {
      this.b.fill(0);
      this.lo = 0;
      this.hi = 0;
      for (let s = 0; s < 90; s++) {
        const ch = g.b[s];
        if (ch === '.') continue;
        const p = LET.indexOf(ch), q = SQ[s];
        this.b[q] = p;
        this.lo ^= Z1[p * 256 + q];
        this.hi ^= Z2[p * 256 + q];
        if ((p & 7) === K) this.king[p >> 3] = q;
      }
      this.side = g.t;
      this.h = g.h;
      this.n = 0;
      if (this.side) {
        this.lo ^= ZS1;
        this.hi ^= ZS2;
      }
      this.past = (g.k || []).slice(0, -1);
      this.pastCk = (g.ck || []).slice(0, -1);
      this.ck = -1; // is the side to move in check here? -1 = not worked out yet
      return this;
    }
    key() {
      return ((this.hi >>> 0) & 0x1fffff) * 4294967296 + (this.lo >>> 0);
    }
    // is side `me`'s general attacked (the two generals facing each other counts)?
    hit(me) {
      const b = this.b, k = this.king[me], o = (me ^ 1) << 3;
      for (let i = 0; i < 4; i++) {
        const d = ORTH[i];
        let t = k + d;
        while (IN[t] && !b[t]) t += d;
        if (!IN[t]) continue;
        const p = b[t];
        if (p === (R | o) || (p === (K | o) && (d === 16 || d === -16))) return true;
        t += d;
        while (IN[t] && !b[t]) t += d;
        if (IN[t] && b[t] === (C | o)) return true;
      }
      for (let i = 0; i < 8; i++) {
        const q = k - HORSE[i];
        if (b[q] === (N | o) && IN[q] && !b[q + LEG[i]]) return true;
      }
      const s = P | o;
      return b[k + 1] === s || b[k - 1] === s || b[k + (me ? 16 : -16)] === s;
    }
    inCheck() {
      if (this.ck < 0) this.ck = this.hit(this.side) ? 1 : 0;
      return this.ck === 1;
    }
    gen(list, caps) {
      const b = this.b, me = this.side;
      let n = 0;
      for (let s = 0; s < 90; s++) {
        const f = SQ[s], p = b[f];
        if (!p || p >> 3 !== me) continue;
        switch (p & 7) {
          case K:
            for (let i = 0; i < 4; i++) {
              const t = f + ORTH[i], x = b[t];
              if (PAL[t] && (x ? x >> 3 !== me : !caps)) list[n++] = f | (t << 8);
            }
            break;
          case A:
            for (let i = 0; i < 4; i++) {
              const t = f + DIAG[i], x = b[t];
              if (PAL[t] && (x ? x >> 3 !== me : !caps)) list[n++] = f | (t << 8);
            }
            break;
          case B:
            for (let i = 0; i < 4; i++) {
              const t = f + 2 * DIAG[i];
              if (!IN[t] || b[f + DIAG[i]] || (me ? ROWOF[t] > 4 : ROWOF[t] < 5)) continue;
              const x = b[t];
              if (x ? x >> 3 !== me : !caps) list[n++] = f | (t << 8);
            }
            break;
          case N:
            for (let i = 0; i < 8; i++) {
              const t = f + HORSE[i];
              if (!IN[t] || b[f + LEG[i]]) continue;
              const x = b[t];
              if (x ? x >> 3 !== me : !caps) list[n++] = f | (t << 8);
            }
            break;
          case R:
            for (let i = 0; i < 4; i++) {
              const d = ORTH[i];
              let t = f + d;
              for (; IN[t] && !b[t]; t += d) if (!caps) list[n++] = f | (t << 8);
              if (IN[t] && b[t] >> 3 !== me) list[n++] = f | (t << 8);
            }
            break;
          case C:
            for (let i = 0; i < 4; i++) {
              const d = ORTH[i];
              let t = f + d;
              for (; IN[t] && !b[t]; t += d) if (!caps) list[n++] = f | (t << 8);
              if (!IN[t]) continue;
              t += d;
              while (IN[t] && !b[t]) t += d;
              if (IN[t] && b[t] >> 3 !== me) list[n++] = f | (t << 8);
            }
            break;
          default: {
            const r = ROWOF[f];
            const t = f + (me ? 16 : -16), x = b[t];
            if (IN[t] && (x ? x >> 3 !== me : !caps)) list[n++] = f | (t << 8);
            if (me ? r >= 5 : r <= 4)
              for (let d = -1; d <= 1; d += 2) {
                const y = b[f + d];
                if (IN[f + d] && (y ? y >> 3 !== me : !caps)) list[n++] = f | ((f + d) << 8);
              }
          }
        }
      }
      return n;
    }
    make(m) {
      const f = m & 255, t = (m >> 8) & 255, me = this.side, u = this.st[this.n++], b = this.b;
      const p = b[f], x = b[t];
      u.m = m;
      u.x = x;
      u.h = this.h;
      u.lo = this.lo;
      u.hi = this.hi;
      u.ck = this.ck;
      b[f] = 0;
      b[t] = p;
      this.lo ^= Z1[p * 256 + f] ^ Z1[p * 256 + t] ^ ZS1;
      this.hi ^= Z2[p * 256 + f] ^ Z2[p * 256 + t] ^ ZS2;
      if (x) {
        this.lo ^= Z1[x * 256 + t];
        this.hi ^= Z2[x * 256 + t];
      }
      if ((p & 7) === K) this.king[me] = t;
      this.h = x ? 0 : this.h + 1;
      this.side ^= 1;
      this.ck = -1;
      if (this.hit(me)) {
        this.unmake();
        return false;
      }
      return true;
    }
    unmake() {
      const u = this.st[--this.n], f = u.m & 255, t = (u.m >> 8) & 255, b = this.b;
      this.side ^= 1;
      const p = b[t];
      b[f] = p;
      b[t] = u.x;
      if ((p & 7) === K) this.king[this.side] = f;
      this.h = u.h;
      this.lo = u.lo;
      this.hi = u.hi;
      this.ck = u.ck;
    }
    makeNull() {
      const u = this.st[this.n++];
      u.h = this.h;
      u.lo = this.lo;
      u.hi = this.hi;
      u.ck = this.ck;
      this.h = 0;
      this.side ^= 1;
      this.lo ^= ZS1;
      this.hi ^= ZS2;
      this.ck = -1;
    }
    unmakeNull() {
      const u = this.st[--this.n];
      this.side ^= 1;
      this.h = u.h;
      this.lo = u.lo;
      this.hi = u.hi;
      this.ck = u.ck;
    }
    nullOk() {
      const o = this.side << 3;
      let n = 0;
      for (let s = 0; s < 90; s++) {
        const p = this.b[SQ[s]];
        if (p && (p & 8) === o && (p & 7) >= N && (p & 7) <= C) n++;
      }
      return n > 1;
    }
    gain(m) {
      const t = (m >> 8) & 255, x = this.b[t];
      return x ? PST[x][t] : 0;
    }
    attacker(m) {
      return VAL[this.b[m & 255] & 7] >> 5;
    }
    hist(m) {
      return ((this.b[m & 255] & 7) << 8) | ((m >> 8) & 255);
    }
    // a repeated position: the side that gave check on every move of the cycle loses, otherwise a draw
    rep(ply) {
      if (this.h >= 120) return 0;
      const len = Math.min(this.h, this.n + this.past.length);
      if (len < 4) return null;
      this.inCheck();
      let mine = this.ck, theirs = 1; // mine: I am in check each time; theirs: they are
      const key = this.key();
      for (let i = 1; i <= len; i++) {
        let same, ck;
        if (i <= this.n) {
          const u = this.st[this.n - i];
          same = u.lo === this.lo && u.hi === this.hi;
          ck = u.ck;
        } else {
          const j = this.past.length - (i - this.n);
          same = this.past[j] === key;
          ck = this.pastCk[j];
        }
        if (i & 1) {
          if (ck !== 1) theirs = 0;
          continue;
        }
        if (same) {
          if (mine && !theirs) return MATE - 600 - ply; // they check for ever: they lose
          if (theirs && !mine) return -MATE + 600 + ply;
          return 0;
        }
        if (ck !== 1) mine = 0;
      }
      return null;
    }
    noMove(ply) {
      return -MATE + ply; // checkmate and stalemate both lose
    }
    evaluate() {
      const b = this.b, fc = this.fc;
      let v = 0, ra = 0, ba = 0, rAdv = 0, bAdv = 0, rEl = 0, bEl = 0;
      fc.fill(0);
      for (let s = 0; s < 90; s++) {
        const q = SQ[s], p = b[q];
        if (!p) continue;
        const ty = p & 7, w = p < 8;
        let a = PST[p][q];
        if (ty === R) {
          let mob = 0;
          for (let i = 0; i < 4; i++) for (let t = q + ORTH[i]; IN[t]; t += ORTH[i]) {
            mob++;
            if (b[t]) break;
          }
          a += mob * 3;
        } else if (ty === N) {
          for (let i = 0; i < 4; i++) if (IN[q + ORTH[i]] && b[q + ORTH[i]]) a -= 7;
        }
        if (ty >= N) {
          const pw = ty === R ? 2 : ty === P ? 0 : 1;
          if (w) ra += pw;
          else ba += pw;
        } else if (ty === A) {
          if (w) rAdv++;
          else bAdv++;
        } else if (ty === B) {
          if (w) rEl++;
          else bEl++;
        }
        v += w ? a : -a;
      }
      // missing guards hurt more the more attackers are left
      v -= ((2 - rAdv) * 9 + (2 - rEl) * 5) * ba;
      v += ((2 - bAdv) * 9 + (2 - bEl) * 5) * ra;
      return (this.side ? -v : v) + 6;
    }
  }

  // ---------------------------------------------------------------- game layer
  const X = new Pos();
  let engine = null;
  const buf = new Int32Array(256);
  function legalInts() {
    const n = X.gen(buf, false), out = [];
    for (let i = 0; i < n; i++) {
      const m = buf[i];
      if (!X.make(m)) continue;
      X.unmake();
      out.push(m);
    }
    return out;
  }
  const pub = m => ({ f: toSq(m & 255), t: toSq((m >> 8) & 255), p: '' });
  function fromFen(fen) {
    const [b, t] = fen.split(' ');
    const g = { b: b.replace(/\//g, '').replace(/\d/g, d => '.'.repeat(+d)), t: t === 'b' ? 1 : 0, h: 0, n: 0, k: [], ck: [], chk: false, pc: -1, over: false, w: -1, why: '' };
    X.load(g);
    g.k = [X.key()];
    g.chk = X.inCheck();
    g.ck = [g.chk ? 1 : 0];
    return g;
  }
  const newGame = () => fromFen('rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w');
  function legal(g) {
    if (g.over) return [];
    X.load(g);
    return legalInts().map(pub);
  }
  // Notation as a neutral string the page turns into its language: piece, file, direction, number.
  // '+' forward, '-' back, '=' sideways. Two alike on one file: '^' front, '~' middle, '_' rear instead of the file.
  function notation(g, m) {
    const ch = g.b[m.f], ty = ch.toUpperCase(), red = ch === ty;
    const file = s => (red ? 9 - (s % 9) : (s % 9) + 1);
    const row = s => (s / 9) | 0;
    let who = `${ty}${file(m.f)}`;
    if ('NRCP'.includes(ty)) {
      const same = [];
      for (let s = m.f % 9; s < 90; s += 9) if (g.b[s] === ch) same.push(s);
      if (!red) same.reverse(); // front piece first
      if (same.length > 1) {
        const i = same.indexOf(m.f);
        who = `${ty}${i === 0 ? '^' : i === same.length - 1 ? '_' : '~'}`;
      }
    }
    const dr = red ? row(m.f) - row(m.t) : row(m.t) - row(m.f);
    const dir = dr > 0 ? '+' : dr < 0 ? '-' : '=';
    return `${who}${dir}${dr === 0 || 'NAB'.includes(ty) ? file(m.t) : Math.abs(dr)}`;
  }
  // -> { g, san, cap } or null when the move is not legal
  function apply(g, m) {
    if (g.over) return null;
    X.load(g);
    const i = legalInts().find(x => {
      const o = pub(x);
      return o.f === m.f && o.t === m.t;
    });
    if (i === undefined) return null;
    const san = notation(g, m);
    X.make(i);
    const cap = X.st[X.n - 1].x;
    const chk = X.inCheck();
    const next = legalInts();
    let b = '';
    for (let s = 0; s < 90; s++) b += LET[X.b[SQ[s]]];
    const keep = X.h > 0;
    const o = { b, t: X.side, h: X.h, n: g.n + 1, k: (keep ? g.k : []).concat(X.key()), ck: (keep ? g.ck : []).concat(chk ? 1 : 0), chk, pc: -1, over: false, w: -1, why: '' };
    const end = (w, why) => Object.assign(o, { over: true, w, why });
    if (!next.length) end(g.t, chk ? 'mate' : 'stale');
    else if (!/[NRCPnrcp]/.test(b)) end(-1, 'material');
    else {
      const L = o.k.length - 1, at = [];
      o.k.forEach((x, j) => x === o.k[L] && at.push(j));
      if (at.length >= 2) {
        // who gave check on every move since the position first came up?
        let me = 1, foe = 1;
        for (let j = at[0]; j <= L; j++) {
          if ((L - j) & 1) foe &= o.ck[j];
          else me &= o.ck[j];
        }
        const guilty = me && !foe ? o.t ^ 1 : foe && !me ? o.t : -1;
        if (at.length >= 3) end(guilty < 0 ? -1 : guilty ^ 1, guilty < 0 ? 'rep' : 'perp');
        else o.pc = guilty;
      }
      if (!o.over && o.h >= 120) end(-1, 'move60');
    }
    return { g: o, san, cap: cap ? LET[cap] : '' };
  }
  const canWin = (g, side) => [...g.b].some(ch => 'NRCP'.includes(ch.toUpperCase()) && (ch < 'a' ? 0 : 1) === side);
  // lv 1..5
  function best(g, lv, rand = Math.random, over = {}) {
    const L = { ...S.LEVELS[lv - 1], ...over };
    const all = legal(g);
    if (!all.length) return null;
    if (L.slip && rand() < L.slip) return { ...all[Math.floor(rand() * all.length)], score: 0, depth: 0 };
    if (!engine) engine = S.makeSearch(X);
    X.load(g);
    const r = engine.best({ depth: L.depth, ms: L.ms, noise: L.noise, rand });
    return { ...pub(r.m), score: r.score, depth: r.depth, nodes: r.nodes };
  }
  function perft(g, d) {
    X.load(g);
    const go = k => {
      const l = new Int32Array(256), n = X.gen(l, false);
      let c = 0;
      for (let i = 0; i < n; i++) {
        if (!X.make(l[i])) continue;
        c += k > 1 ? go(k - 1) : 1;
        X.unmake();
      }
      return c;
    };
    return go(d);
  }
  const API = { ROWS: 10, COLS: 9, newGame, fromFen, legal, apply, best, canWin, perft, sideOf: ch => (ch === '.' ? -1 : ch < 'a' ? 0 : 1), _P: X };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.RULES = API;
})(typeof self !== 'undefined' ? self : this);

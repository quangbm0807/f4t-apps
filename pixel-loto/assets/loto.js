// Lô Tô rules, no DOM and no network (also loaded by node for tests).
// A ticket is 9 rows x 9 columns in 3 blocks. Every row holds 5 numbers, every column 5:
// column 0 takes 1–9, column 1 takes 10–19 … column 8 takes 80–90, sorted top to bottom.
// Tickets come from a seed string, so the host can rebuild anyone's ticket to check a KINH.
(function (root) {
  const ROWS = 9;
  const COLS = 9;

  // FNV-1a: a seed string -> 32-bit number
  function hash(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }
  function rng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, r) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  const colRange = c => [c ? c * 10 : 1, c === 8 ? 90 : c * 10 + 9];
  const colOf = n => Math.min(8, Math.floor(n / 10));

  // 9x9 array of numbers, 0 = blank
  function ticket(seedStr) {
    const r = rng(hash(String(seedStr)));
    // a 9x9 0/1 pattern with 5 per row and 5 per column: a shifted band, rows and columns shuffled
    const rp = shuffle([...Array(ROWS).keys()], r);
    const cp = shuffle([...Array(COLS).keys()], r);
    const M = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
    for (let i = 0; i < ROWS; i++) for (let k = 0; k < 5; k++) M[rp[i]][cp[(i + k) % COLS]] = 1;
    for (let c = 0; c < COLS; c++) {
      const [lo, hi] = colRange(c);
      const pool = [];
      for (let n = lo; n <= hi; n++) pool.push(n);
      const pick = shuffle(pool, r).slice(0, 5).sort((a, b) => a - b);
      let k = 0;
      for (let row = 0; row < ROWS; row++) if (M[row][c]) M[row][c] = pick[k++];
    }
    return M;
  }
  const seedOf = (gid, rd, id, k) => `${gid}|${rd}|${id}|${k}`;
  const rowNums = (t, r) => t[r].filter(Boolean);
  // rows whose 5 numbers all pass has(n)
  const fullRows = (t, has) => t.map((row, r) => r).filter(r => rowNums(t, r).every(has));
  // rows with exactly 4 of 5: { r, miss }
  function waitRows(t, has) {
    const out = [];
    t.forEach((row, r) => {
      const miss = rowNums(t, r).filter(n => !has(n));
      if (miss.length === 1) out.push({ r, miss: miss[0] });
    });
    return out;
  }

  // numbers read aloud
  const VI = ['', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
  function readVi(n) {
    let s;
    if (n < 10) s = VI[n];
    else {
      const t = Math.floor(n / 10);
      const u = n % 10;
      s = t === 1 ? 'mười' : `${VI[t]} mươi`;
      if (u === 1 && t > 1) s += ' mốt';
      else if (u === 5) s += ' lăm';
      else if (u === 4 && t > 1) s += ' tư';
      else if (u) s += ` ${VI[u]}`;
    }
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
  const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
  function readEn(n) {
    const s = n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : '');
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  // ball colour by tens
  const BALL = ['#b13e53', '#ef7d57', '#ffcd75', '#a7f070', '#38b764', '#73eff7', '#41a6f6', '#3b5dc9', '#8b4fd1'];
  const ballColor = n => BALL[colOf(n)];

  const api = { ROWS, COLS, hash, rng, shuffle, colRange, colOf, ticket, seedOf, rowNums, fullRows, waitRows, readVi, readEn, ballColor };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.LOTO = api;
})(typeof window !== 'undefined' ? window : globalThis);

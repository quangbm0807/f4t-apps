// Tiến Lên (miền Nam) rules, no DOM: deal, read a play, compare plays, next turn, places.
// Cards are 0..51: rank = c >> 2 (0 = 3 … 11 = A, 12 = 2), suit = c & 3 (♠ ♣ ♦ ♥, low to high),
// so a bigger number is always a bigger card.
(function (root) {
  const RANKS = ['3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A', '2'];
  const SUITS = ['s', 'c', 'd', 'h'];
  const TWO = 12;
  const rankOf = c => c >> 2;
  const suitOf = c => c & 3;
  const code = c => RANKS[rankOf(c)] + SUITS[suitOf(c)];
  const byNum = (a, b) => a - b;

  // shuffle 52 cards and give 13 to each player (2–4 players)
  function deal(n, rand = Math.random) {
    const d = Array.from({ length: 52 }, (_, i) => i);
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    const hands = [];
    for (let p = 0; p < n; p++) hands.push(d.slice(p * 13, p * 13 + 13).sort(byNum));
    return hands;
  }

  // what a set of cards is: { t, len, hi } or null
  // t: single | pair | triple | quad (tứ quý) | straight (sảnh) | pairs (đôi thông, len = number of pairs)
  function kind(cards) {
    if (!Array.isArray(cards) || !cards.length) return null;
    const c = cards.slice().sort(byNum);
    const n = c.length;
    const hi = c[n - 1];
    const r = c.map(rankOf);
    if (new Set(c).size !== n || c.some(x => !Number.isInteger(x) || x < 0 || x > 51)) return null;
    const same = r.every(x => x === r[0]);
    if (n === 1) return { t: 'single', len: 1, hi };
    if (same && n === 2) return { t: 'pair', len: 1, hi };
    if (same && n === 3) return { t: 'triple', len: 1, hi };
    if (same && n === 4) return { t: 'quad', len: 1, hi };
    if (r[n - 1] === TWO) return null; // no 2 in a straight or in đôi thông
    if (n >= 3 && r.every((x, i) => i === 0 || x === r[i - 1] + 1)) return { t: 'straight', len: n, hi };
    if (n >= 6 && n % 2 === 0) {
      let ok = true;
      for (let i = 0; i < n; i += 2) {
        if (r[i] !== r[i + 1] || (i && r[i] !== r[i - 2] + 1)) ok = false;
      }
      if (ok) return { t: 'pairs', len: n / 2, hi };
    }
    return null;
  }

  // does play a beat play b? 0 = no, 1 = yes, 2 = yes by chopping (chặt)
  function beats(a, b) {
    if (!a) return 0;
    if (!b) return 1;
    if (a.t === b.t && a.len === b.len) return a.hi > b.hi ? 1 : 0;
    const two = b.hi >> 2 === TWO;
    if (b.t === 'single' && two && (a.t === 'quad' || (a.t === 'pairs' && a.len >= 3))) return 2;
    if (b.t === 'pair' && two && (a.t === 'quad' || (a.t === 'pairs' && a.len >= 4))) return 2;
    if (b.t === 'pairs' && b.len === 3 && (a.t === 'quad' || (a.t === 'pairs' && a.len >= 4))) return 2;
    if (b.t === 'quad' && a.t === 'pairs' && a.len >= 4) return 2;
    return 0;
  }

  // can this hand play these cards now? { ok, k, chop, why }
  // why: none | own | combo | must | low
  function check(cards, hand, table, must) {
    if (!cards || !cards.length) return { ok: false, why: 'none' };
    if (!cards.every(c => hand.includes(c))) return { ok: false, why: 'own' };
    const k = kind(cards);
    if (!k) return { ok: false, why: 'combo' };
    if (!table && must != null && !cards.includes(must)) return { ok: false, why: 'must' };
    const b = beats(k, table ? table.k : null);
    if (!b) return { ok: false, k, why: 'low' };
    return { ok: true, k, chop: b === 2 };
  }

  const active = s => !s.out && !s.lv && !s.cong; // cong = chết cóng: out of this game
  const alive = seats => seats.filter(active).length;

  // after seat `from` played or passed: who plays next, and does the round start again?
  // returns { turn, reset }; reset = everyone else passed, the table clears
  function nextTurn(seats, from, tableBy) {
    const n = seats.length;
    for (let k = 1; k <= n; k++) {
      const i = (from + k) % n;
      const s = seats[i];
      if (i === tableBy && tableBy >= 0 && active(s)) return { turn: i, reset: true };
      if (!active(s) || s.pass) continue;
      return { turn: i, reset: false };
    }
    // the one who played last has gone out and everyone else passed: the next one in line leads
    const start = tableBy >= 0 ? tableBy : from;
    for (let k = 1; k <= n; k++) {
      const i = (start + k) % n;
      if (active(seats[i])) return { turn: i, reset: true };
    }
    return { turn: -1, reset: true };
  }

  // points by place for this many players
  // all = nhất ăn tất: the winner takes 3 from each of the others
  const PTS = { 2: [3, -3], 3: [3, 0, -3], 4: [3, 1, -1, -3] };
  const points = (n, place, all) => (all ? (place ? -3 : 3 * (n - 1)) : (PTS[n] || PTS[4])[place] || 0);

  // every combo that can be made from this hand (some suit choices left out)
  function plays(hand) {
    const h = hand.slice().sort(byNum);
    const out = [];
    const byRank = [];
    h.forEach(c => (byRank[rankOf(c)] = byRank[rankOf(c)] || []).push(c));
    h.forEach(c => out.push([c]));
    byRank.forEach(g => {
      if (!g) return;
      for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) out.push([g[i], g[j]]);
      if (g.length >= 3) for (let x = 0; x < g.length; x++) out.push(g.filter((_, i) => i !== x));
      if (g.length === 4) out.push(g.slice());
    });
    // straights and pairs in a row: lowest cards below, every choice at the top rank
    for (let lo = 0; lo < TWO; lo++) {
      for (let hi = lo + 2; hi < TWO && byRank[hi - 1] && byRank[lo]; hi++) {
        if (!byRank[hi]) break;
        const base = [];
        for (let r = lo; r < hi; r++) base.push(byRank[r][0]);
        byRank[hi].forEach(c => out.push(base.concat(c)));
      }
      for (let hi = lo + 2; hi < TWO; hi++) {
        let ok = true;
        for (let r = lo; r <= hi; r++) if (!byRank[r] || byRank[r].length < 2) ok = false;
        if (!ok) break;
        const base = [];
        for (let r = lo; r < hi; r++) base.push(byRank[r][0], byRank[r][1]);
        const g = byRank[hi];
        for (let i = 0; i < g.length; i++) for (let j = i + 1; j < g.length; j++) out.push(base.concat(g[i], g[j]));
      }
    }
    return out;
  }
  // fewest plays that empty this hand (exact search, small hands only), cached in memo
  function moves(hand, memo) {
    if (!hand.length) return 0;
    const key = hand.join(',');
    if (memo.has(key)) return memo.get(key);
    const low = hand[0];
    let best = hand.length;
    plays(hand).forEach(p => {
      if (!p.includes(low) || !kind(p) || best <= 1) return;
      const m = 1 + moves(hand.filter(c => !p.includes(c)), memo);
      if (m < best) best = m;
    });
    memo.set(key, best);
    return best;
  }
  // every play from this hand that can go on the table now, best first (the hint):
  // empty the hand if possible, chop a 2 when you can, otherwise leave the rest of the hand
  // in as few plays as possible, spending low cards before 2s (and bombs, when following)
  function suggest(hand, table, must) {
    if (!hand || !hand.length) return [];
    const h = hand.slice().sort(byNum);
    const memo = new Map();
    const list = [];
    const seen = new Set();
    plays(h).forEach(p => {
      const r = check(p, h, table, must);
      if (!r.ok) return;
      const c = p.slice().sort(byNum);
      const key = c.join(',');
      if (seen.has(key)) return;
      seen.add(key);
      const bomb = r.k.t === 'quad' || r.k.t === 'pairs';
      const two = rankOf(r.k.hi) === TWO;
      let score;
      if (c.length === h.length) score = -1e9;
      else {
        score = moves(h.filter(x => !c.includes(x)), memo) * 1000 + r.k.hi;
        if (!table) score -= c.length * 20; // leading: dump more cards at once
        if (r.chop) score -= 3000;
        else if (bomb && table) score += 700; // don't waste a bomb on a plain card
        if (two && !r.chop) score += 400;
      }
      list.push({ c, s: score });
    });
    return list.sort((a, b) => a.s - b.s).map(x => x.c);
  }

  // tới trắng: a hand that wins on the deal. first = the first game since the table opened
  // order: tứ quý heo, sảnh rồng (3 → A), 5 đôi thông, 6 đôi; first game only: tứ quý 3
  const WHITE = ['quad2', 'dragon', 'pairs5', 'pairs6', 'quad3'];
  function instant(hand, first) {
    const cnt = Array(13).fill(0);
    hand.forEach(c => cnt[rankOf(c)]++);
    if (cnt[TWO] === 4) return 'quad2';
    if (cnt.slice(0, TWO).every(x => x > 0)) return 'dragon';
    let run = 0;
    for (let r = 0; r < TWO; r++) {
      run = cnt[r] >= 2 ? run + 1 : 0;
      if (run >= 5) return 'pairs5';
    }
    if (cnt.reduce((a, x) => a + (x >> 1), 0) >= 6) return 'pairs6';
    if (first && cnt[0] === 4) return 'quad3';
    return null;
  }

  // thối: what is left in a losing hand costs points. heo đen (♠ ♣) 1, heo đỏ (♦ ♥) 2,
  // 3 đôi thông 2, tứ quý 3, 4+ đôi thông 4. returns { pts, items: [[what, pts, cards]] }
  // spade3 = thối 3 bích: the one card left is 3♠
  const ROT = { blackTwo: 1, redTwo: 2, pairs3: 2, quad: 3, pairs4: 4, spade3: 2 };
  function rot(hand) {
    const items = [];
    const by = Array.from({ length: 13 }, () => []);
    hand.slice().sort(byNum).forEach(c => {
      by[rankOf(c)].push(c);
      if (rankOf(c) === TWO) items.push([suitOf(c) >= 2 ? 'redTwo' : 'blackTwo', suitOf(c) >= 2 ? ROT.redTwo : ROT.blackTwo, [c]]);
    });
    // bombs: a card counts once. A tứ quý inside đôi thông (5555 66 77) is either the tứ quý or
    // part of the đôi thông: try tứ quý first and đôi thông first, keep whichever costs more
    const quads = left => {
      const out = [];
      for (let r = 0; r < TWO; r++) if (left[r].length === 4) {
        out.push(['quad', ROT.quad, left[r]]);
        left[r] = [];
      }
      return out;
    };
    const runs = left => {
      const out = [];
      let run = 0;
      for (let r = 0; r <= TWO; r++) {
        if (r < TWO && left[r].length >= 2) run++;
        else {
          if (run >= 3) {
            const cs = [];
            for (let q = r - run; q < r; q++) {
              cs.push(left[q][0], left[q][1]);
              left[q] = left[q].slice(2);
            }
            out.push(run >= 4 ? ['pairs4', ROT.pairs4, cs] : ['pairs3', ROT.pairs3, cs]);
          }
          run = 0;
        }
      }
      return out;
    };
    const ranks = () => by.map(g => g.slice(0));
    const a = ranks();
    const qFirst = quads(a).concat(runs(a));
    const b = ranks();
    const rFirst = runs(b).concat(quads(b));
    const cost = list => list.reduce((t, x) => t + x[1], 0);
    items.push(...(cost(rFirst) > cost(qFirst) ? rFirst : qFirst));
    if (hand.length === 1 && hand[0] === 0) items.push(['spade3', ROT.spade3, [0]]);
    return { pts: items.reduce((a, x) => a + x[1], 0), items };
  }

  // đút 3 bích: going out with a lone 3♠ as the very last play
  const spade3Win = (cards, left) => !left && cards.length === 1 && cards[0] === 0;
  // chết cóng: when the first player goes out, whoever has not played a card yet (13 left)
  const CONG = 3;
  const isCong = s => !s.out && !s.lv && s.n === 13;

  // chặt / chặt chồng: seat `by` plays on `table`. pot = the chop now on the table
  // { by, of, amt, key } or null. A chop starts a pot: 2 a heo (đôi heo 4), 2 for a bomb. Beating
  // the play that chopped (chặt đè, chặt chồng) moves the whole pot onto that player, plus 2:
  // the last one chopped pays it all. returns { by, of, amt, undo: the pot to give back } or null
  function chopStep(pot, table, by, chop) {
    if (!table) return null;
    const onChop = !!pot && pot.by === table.by && pot.key === table.c.join(',');
    if (!chop && !onChop) return null;
    const val = rankOf(table.k.hi) === TWO ? 2 * table.c.length : 2;
    return { by, of: table.by, amt: (onChop ? pot.amt : 0) + val, undo: onChop ? pot : null };
  }

  // the smallest card of a hand, and the hand sorted by rank or by suit
  const lowest = hand => hand.slice().sort(byNum)[0];
  function sortHand(hand, bySuit) {
    const h = hand.slice();
    return bySuit ? h.sort((a, b) => suitOf(a) - suitOf(b) || a - b) : h.sort(byNum);
  }

  // a short name for a play, for the log and the hint
  function label(k) {
    if (!k) return '';
    if (k.t === 'straight' || k.t === 'pairs') return `${k.t}${k.len}`;
    return k.t;
  }

  const api = { RANKS, SUITS, TWO, rankOf, suitOf, code, deal, kind, beats, check, active, alive, nextTurn, points, suggest, WHITE, instant, rot, chopStep, spade3Win, CONG, isCong, lowest, sortHand, label };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TL_RULES = api;
})(typeof window !== 'undefined' ? window : this);

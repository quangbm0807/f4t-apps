// Xì Dách rules, no DOM: cards, totals, special hands and the comparison with the dealer.
// A card is 0..51: rank = c >> 2 (A, 2..10, J, Q, K), suit = c & 3 (spade, club, diamond, heart).
(function (root) {
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUITS = ['s', 'c', 'd', 'h'];
  const rankOf = c => c >> 2;
  const suitOf = c => c & 3;
  const code = c => RANKS[rankOf(c)] + SUITS[suitOf(c)];
  const isAce = c => rankOf(c) === 0;
  const isTen = c => rankOf(c) >= 9; // 10, J, Q, K
  const pts = c => (rankOf(c) >= 9 ? 10 : rankOf(c) + 1);

  function deck(rand) {
    const d = [];
    for (let c = 0; c < 52; c++) d.push(c);
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }

  // the best total: each ace counts 1, 10 or 11, whatever gives the highest total up to 21;
  // if nothing stays at 21 or under, the smallest total (every ace = 1)
  function total(cards) {
    let base = 0;
    let aces = 0;
    cards.forEach(c => (isAce(c) ? aces++ : (base += pts(c))));
    let best = -1;
    let low = base + aces;
    // every ace takes 1, 10 or 11: the reachable totals are base + aces + 9a + 10b (a + b <= aces)
    for (let a = 0; a <= aces; a++) {
      for (let b = 0; a + b <= aces; b++) {
        const t = base + aces + 9 * a + 10 * b;
        if (t <= 21 && t > best) best = t;
      }
    }
    return best >= 0 ? best : low;
  }

  // 2 = xì bàn (two aces), 1 = xì dách (an ace and a 10/J/Q/K), 0 = none; only on the first two cards
  function instant(cards) {
    if (!cards || cards.length !== 2) return 0;
    const [a, b] = cards;
    if (isAce(a) && isAce(b)) return 2;
    if ((isAce(a) && isTen(b)) || (isAce(b) && isTen(a))) return 1;
    return 0;
  }

  // what a hand is worth: k = XB | XD | NL (five cards, 21 or under) | BUST (22+) | PT (points)
  function hand(cards) {
    const t = total(cards);
    const i = instant(cards);
    if (i === 2) return { k: 'XB', t };
    if (i === 1) return { k: 'XD', t };
    if (t > 21) return { k: 'BUST', t };
    if (cards.length >= 5) return { k: 'NL', t };
    return { k: 'PT', t };
  }
  const STRENGTH = { BUST: 0, PT: 1, NL: 2, XD: 3, XB: 4 };
  const mult = h => (h.k === 'PT' || h.k === 'BUST' ? 1 : 2);

  // the player's side against the dealer: > 0 the player wins that many bets, < 0 loses, 0 a tie
  function compare(p, d) {
    if (p.k === 'BUST') return d.k === 'BUST' ? -1 : -mult(d); // busting loses even if the dealer busts
    if (d.k === 'BUST') return mult(p);
    const sp = STRENGTH[p.k];
    const sd = STRENGTH[d.k];
    if (sp > sd) return mult(p);
    if (sp < sd) return -mult(d);
    if (p.k !== 'PT') return 0; // two of the same special hand: a tie
    return p.t > d.t ? 1 : p.t < d.t ? -1 : 0;
  }

  const MAX = 5;
  const STAND = 16; // a player needs this to stand ("đủ tuổi")
  const DEALER = 15; // the dealer needs this before checking anyone
  const canStand = cards => total(cards) >= STAND || cards.length >= MAX;
  const done = cards => cards.length >= MAX || total(cards) > 21;
  // draw for someone who ran out of time: until they reach the line, bust or hold five cards
  function autoDraw(cards, dk, line) {
    while (cards.length < MAX && total(cards) < line && dk.length) cards.push(dk.pop());
    return cards;
  }

  const api = { RANKS, SUITS, rankOf, suitOf, code, pts, deck, total, instant, hand, compare, mult, canStand, done, autoDraw, MAX, STAND, DEALER, STRENGTH };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.XD_RULES = api;
})(typeof window !== 'undefined' ? window : this);

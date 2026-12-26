// Pixel Poker rules: Texas Hold'em No-Limit, pure code (no DOM, no network), so Node can test it.
// The owner's app keeps the public table in S and the secrets (deck, hole cards) in O, and calls
// newHand / act / dealNext / leave / finishHand. Cards are numbers 0..51: rank = c >> 2 (0 = deuce
// … 12 = ace), suit = c & 3 (s h d c).
(function (root) {
  'use strict';
  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const SUITS = ['s', 'h', 'd', 'c'];
  // [small blind, big blind] per level; the app raises the level every few minutes
  const BLINDS = [
    [10, 20], [15, 30], [25, 50], [40, 80], [50, 100], [75, 150], [100, 200], [150, 300],
    [200, 400], [300, 600], [400, 800], [500, 1000], [750, 1500], [1000, 2000],
  ];
  const rankOf = c => c >> 2;
  const suitOf = c => c & 3;
  const code = c => RANKS[rankOf(c)] + SUITS[suitOf(c)];

  function newDeck(rand) {
    const d = [];
    for (let i = 0; i < 52; i++) d.push(i);
    for (let i = d.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [d[i], d[j]] = [d[j], d[i]];
    }
    return d;
  }

  // ---------------------------------------------------------------- hand values
  // parts: [category, tie-breaks…] -> one comparable number
  const toScore = parts => {
    let s = 0;
    for (let i = 0; i < 6; i++) s = s * 16 + (parts[i] || 0);
    return s;
  };
  function eval5(cs) {
    const r = cs.map(rankOf).sort((a, b) => b - a);
    const flush = cs.every(c => suitOf(c) === suitOf(cs[0]));
    const uniq = [...new Set(r)];
    let high = -1;
    if (uniq.length === 5) {
      if (uniq[0] - uniq[4] === 4) high = uniq[0];
      else if (uniq[0] === 12 && uniq[1] === 3) high = 3; // A-2-3-4-5: the five is the top card
    }
    const cnt = {};
    r.forEach(x => (cnt[x] = (cnt[x] || 0) + 1));
    // groups by size, then rank: [[rank, n], …]
    const g = Object.keys(cnt)
      .map(k => [+k, cnt[k]])
      .sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    let parts;
    if (high >= 0 && flush) parts = [8, high];
    else if (g[0][1] === 4) parts = [7, g[0][0], g[1][0]];
    else if (g[0][1] === 3 && g[1][1] === 2) parts = [6, g[0][0], g[1][0]];
    else if (flush) parts = [5, ...r];
    else if (high >= 0) parts = [4, high];
    else if (g[0][1] === 3) parts = [3, g[0][0], g[1][0], g[2][0]];
    else if (g[0][1] === 2 && g[1][1] === 2) parts = [2, g[0][0], g[1][0], g[2][0]];
    else if (g[0][1] === 2) parts = [1, g[0][0], g[1][0], g[2][0], g[3][0]];
    else parts = [0, ...r];
    return { score: toScore(parts), cat: parts[0], parts, best: cs.slice() };
  }
  // fewer than 5 cards (only for the hint before the flop): pairs and high cards
  function evalShort(cs) {
    const r = cs.map(rankOf).sort((a, b) => b - a);
    const cnt = {};
    r.forEach(x => (cnt[x] = (cnt[x] || 0) + 1));
    const g = Object.keys(cnt)
      .map(k => [+k, cnt[k]])
      .sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    let parts;
    if (g[0][1] === 4) parts = [7, g[0][0]];
    else if (g[0][1] === 3) parts = [3, g[0][0], ...g.slice(1).map(x => x[0])];
    else if (g[0][1] === 2 && g[1] && g[1][1] === 2) parts = [2, g[0][0], g[1][0]];
    else if (g[0][1] === 2) parts = [1, g[0][0], ...g.slice(1).map(x => x[0])];
    else parts = [0, ...r];
    const keep = parts[0] === 0 ? cs.filter(c => rankOf(c) === r[0]).slice(0, 1) : cs.filter(c => cnt[rankOf(c)] >= 2);
    return { score: toScore(parts), cat: parts[0], parts, best: keep };
  }
  // best 5 of 5..7 cards
  function evaluate(cards) {
    const cs = cards.filter(c => Number.isInteger(c) && c >= 0 && c < 52);
    if (cs.length < 5) return cs.length ? evalShort(cs) : null;
    let best = null;
    const n = cs.length;
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++)
        for (let c = b + 1; c < n; c++)
          for (let d = c + 1; d < n; d++)
            for (let e = d + 1; e < n; e++) {
              const v = eval5([cs[a], cs[b], cs[c], cs[d], cs[e]]);
              if (!best || v.score > best.score) best = v;
            }
    return best;
  }
  // i18n key + rank names for a hand value: { k: 'h1', a: 'K' }
  function describe(v) {
    if (!v) return null;
    const p = v.parts;
    const R = i => RANKS[i];
    switch (p[0]) {
      case 8:
        return p[1] === 12 ? { k: 'h9' } : { k: 'h8', a: R(p[1]) };
      case 6:
      case 2:
        return { k: `h${p[0]}`, a: R(p[1]), b: R(p[2]) };
      default:
        return { k: `h${p[0]}`, a: R(p[1]) };
    }
  }
  // 1..5 bars for the beginner's hint
  const strength = cat => (cat >= 7 ? 5 : cat >= 4 ? 4 : cat >= 2 ? 3 : cat === 1 ? 2 : 1);

  // ---------------------------------------------------------------- the table
  // seat: { id, st (chips behind), bet (this street), put (this hand), fold, allin, out, lv (left), acted, rl, last, rb }
  const inHand = s => !s.out && !s.fold;
  const canAct = s => inHand(s) && !s.allin;
  const blinds = S => BLINDS[Math.min(S.lvl || 0, BLINDS.length - 1)];
  function nextSeat(S, from, ok) {
    const n = S.seats.length;
    for (let k = 1; k <= n; k++) {
      const i = (((from + k) % n) + n) % n;
      if (ok(S.seats[i], i)) return i;
    }
    return -1;
  }
  const needsAct = (S, s) => canAct(s) && (!s.acted || s.bet < S.cur);
  function post(s, amt) {
    const a = Math.max(0, Math.min(amt, s.st));
    s.st -= a;
    s.bet += a;
    s.put += a;
    if (s.st === 0) s.allin = true;
    return a;
  }
  function draw(O) {
    return O.deck.pop();
  }

  // Starts the next hand. Returns false when fewer than two players have chips.
  function newHand(S, O, rand) {
    const live = S.seats.map((s, i) => (!s.out && !s.lv && s.st > 0 ? i : -1)).filter(i => i >= 0);
    if (live.length < 2) return false;
    S.seats.forEach(s => {
      s.bet = 0;
      s.put = 0;
      s.allin = false;
      s.acted = false;
      s.rl = -1;
      s.last = '';
      s.fold = s.out || !!s.lv || s.st <= 0;
    });
    S.hn = (S.hn || 0) + 1;
    const isLive = (s, i) => live.includes(i);
    S.dealer = S.dealer >= 0 && S.dealer < S.seats.length ? nextSeat(S, S.dealer, isLive) : live[Math.floor(rand() * live.length)];
    const [sbv, bbv] = blinds(S);
    if (live.length === 2) {
      S.sb = S.dealer;
      S.bb = nextSeat(S, S.dealer, isLive);
    } else {
      S.sb = nextSeat(S, S.dealer, isLive);
      S.bb = nextSeat(S, S.sb, isLive);
    }
    post(S.seats[S.sb], sbv);
    S.seats[S.sb].last = 'sb';
    post(S.seats[S.bb], bbv);
    S.seats[S.bb].last = 'bb';
    S.cur = bbv;
    S.minR = bbv;
    S.rl = 0;
    S.board = [];
    S.street = 'PRE';
    S.win = null;
    S.show = {};
    S.evs = {};
    S.voided = false;
    O.deck = newDeck(rand);
    O.hole = {};
    // two rounds of one card each, starting left of the button
    for (let r = 0; r < 2; r++) {
      let i = S.dealer;
      for (let k = 0; k < live.length; k++) {
        i = nextSeat(S, i, isLive);
        (O.hole[i] = O.hole[i] || []).push(draw(O));
      }
    }
    S.turn = nextSeat(S, S.bb, s => needsAct(S, s));
    if (S.turn < 0 || roundDone(S)) closeRound(S, O);
    return true;
  }

  // What seat si may do now.
  function legal(S, si) {
    const s = S.seats[si];
    if (!s || !['PRE', 'FLOP', 'TURN', 'RIVER'].includes(S.street) || S.turn !== si || !canAct(s)) return null;
    const toCall = Math.max(0, S.cur - s.bet);
    const others = S.seats.some((o, i) => i !== si && canAct(o));
    const canRaise = s.st > toCall && others && (!s.acted || s.rl !== S.rl);
    const maxTo = s.bet + s.st;
    const minTo = Math.min(maxTo, S.cur + S.minR);
    return { toCall, call: Math.min(toCall, s.st), check: toCall === 0, canRaise, minTo, maxTo };
  }

  function roundDone(S) {
    const live = S.seats.filter(inHand);
    if (live.length <= 1) return true;
    const free = live.filter(s => !s.allin);
    if (!free.length) return true;
    const top = Math.max(...live.map(s => s.bet));
    if (free.length === 1 && free[0].bet >= top) return true;
    return free.every(s => s.acted && s.bet === S.cur);
  }

  // Applies an action of the seat on turn: FOLD, CHECK, CALL, RAISE {to}, ALLIN. False if not allowed.
  function act(S, O, si, kind, to) {
    const L = legal(S, si);
    if (!L) return false;
    const s = S.seats[si];
    if (kind === 'ALLIN') {
      // all in for no more than the call, or when raising is closed (everyone else is all in, or
      // only a short all-in came since this seat acted): that is just a call
      if (s.bet + s.st <= S.cur || !L.canRaise) kind = L.check ? 'CHECK' : 'CALL';
      else {
        kind = 'RAISE';
        to = s.bet + s.st;
      }
    }
    if (kind === 'FOLD') {
      s.fold = true;
      s.last = 'fold';
    } else if (kind === 'CHECK') {
      if (!L.check) return false;
      s.last = 'check';
    } else if (kind === 'CALL') {
      if (L.check) return false;
      post(s, L.call);
      s.last = s.allin ? 'allin' : 'call';
    } else if (kind === 'RAISE') {
      if (!L.canRaise || !Number.isFinite(to)) return false;
      to = Math.floor(to);
      if (to >= L.maxTo) to = L.maxTo;
      else if (to < L.minTo) return false;
      if (to <= S.cur) return false;
      const size = to - S.cur;
      if (size >= S.minR) {
        S.minR = size;
        S.rl++;
      }
      S.cur = to;
      post(s, to - s.bet);
      s.last = s.allin ? 'allin' : 'raise';
    } else return false;
    s.acted = true;
    s.rl = S.rl;
    advance(S, O, true);
    return true;
  }

  // After a change: one player left wins, a finished round moves to the next street, or the turn moves on.
  function advance(S, O, moveTurn) {
    const live = S.seats.map((s, i) => (inHand(s) ? i : -1)).filter(i => i >= 0);
    if (live.length === 1) return winByFold(S, live[0]);
    if (roundDone(S)) return closeRound(S, O);
    if (moveTurn || !needsAct(S, S.seats[S.turn] || {})) S.turn = nextSeat(S, S.turn, s => needsAct(S, s));
  }
  function closeRound(S, O) {
    const live = S.seats.filter(inHand);
    if (live.length === 1) return winByFold(S, S.seats.indexOf(live[0]));
    S.seats.forEach(s => {
      s.bet = 0;
      s.acted = false;
      s.rl = -1;
      if (s.last !== 'fold' && s.last !== 'allin') s.last = '';
    });
    S.cur = 0;
    S.minR = blinds(S)[1];
    S.rl = 0;
    S.turn = -1;
    if (S.board.length >= 5) return showdown(S, O);
    if (live.filter(s => !s.allin).length <= 1) {
      S.street = 'RUN'; // nobody can bet any more: the app deals the rest one street at a time
      return;
    }
    dealStreet(S, O);
    S.turn = nextSeat(S, S.dealer, s => needsAct(S, s));
  }
  function dealStreet(S, O) {
    draw(O); // burn
    const n = S.board.length === 0 ? 3 : 1;
    for (let k = 0; k < n; k++) S.board.push(draw(O));
    S.street = S.board.length === 3 ? 'FLOP' : S.board.length === 4 ? 'TURN' : 'RIVER';
  }
  // RUN: deal one more street, or show down once the board is full
  function dealNext(S, O) {
    if (S.street !== 'RUN') return false;
    if (S.board.length < 5) {
      dealStreet(S, O);
      S.street = 'RUN';
      S.turn = -1;
    }
    if (S.board.length >= 5) showdown(S, O);
    return true;
  }

  function winByFold(S, si) {
    const total = S.seats.reduce((a, s) => a + s.put, 0);
    S.seats[si].st += total;
    S.seats.forEach(s => {
      s.bet = 0;
      s.put = 0;
    });
    S.win = [{ s: si, amt: total, fold: 1 }];
    S.street = 'DONE';
    S.turn = -1;
  }

  // Main pot and side pots from what each seat put in: [{ amt, elig: [seat…], from: [seat…], ret }]
  // (from = who put chips in it; ret = only one seat's own chips: an uncalled bet going back)
  function pots(S) {
    const live = S.seats.map((s, i) => (inHand(s) ? i : -1)).filter(i => i >= 0);
    // slice at every amount someone put in (folded seats too), then join neighbours with the same players
    const levels = [...new Set(S.seats.map(s => s.put).filter(v => v > 0))].sort((a, b) => a - b);
    const out = [];
    let prev = 0;
    levels.forEach(L => {
      let amt = 0;
      const from = [];
      S.seats.forEach((s, i) => {
        const a = Math.min(s.put, L) - Math.min(s.put, prev);
        if (a > 0) from.push(i);
        amt += a;
      });
      prev = L;
      let elig = live.filter(i => S.seats[i].put >= L);
      const last = out[out.length - 1];
      // chips a folded seat put in above every live seat join the pot below them
      if (!elig.length) {
        if (!last) elig = live.slice();
        else {
          last.amt += amt;
          from.forEach(i => !last.from.includes(i) && last.from.push(i));
          last.ret = false;
          return;
        }
      }
      const ret = elig.length === 1 && from.length === 1 && from[0] === elig[0];
      if (last && !!last.ret === ret && last.elig.length === elig.length && last.elig.every(i => elig.includes(i))) {
        last.amt += amt;
        from.forEach(i => !last.from.includes(i) && last.from.push(i));
      } else out.push({ amt, elig, from, ret });
    });
    return out;
  }

  function showdown(S, O) {
    const live = S.seats.map((s, i) => (inHand(s) ? i : -1)).filter(i => i >= 0);
    const ev = {};
    S.show = {};
    S.evs = {};
    live.forEach(i => {
      const hole = (O.hole && O.hole[i]) || [];
      ev[i] = evaluate(hole.concat(S.board));
      S.show[i] = hole.slice();
      S.evs[i] = { cat: ev[i].cat, d: describe(ev[i]), best: ev[i].best };
    });
    const got = {};
    const won = {};
    // odd chips go to the first winner left of the button
    const order = [];
    for (let k = 1; k <= S.seats.length; k++) order.push((S.dealer + k) % S.seats.length);
    pots(S).forEach(p => {
      const top = Math.max(...p.elig.map(i => ev[i].score));
      const w = order.filter(i => p.elig.includes(i) && ev[i].score === top);
      const share = Math.floor(p.amt / w.length);
      let rem = p.amt - share * w.length;
      w.forEach(i => {
        const a = share + (rem > 0 ? 1 : 0);
        if (rem > 0) rem--;
        got[i] = (got[i] || 0) + a;
        // a pot made only of this seat's own chips is an uncalled bet coming back, not a win
        if (!p.ret) won[i] = (won[i] || 0) + a;
      });
    });
    Object.keys(got).forEach(k => (S.seats[k].st += got[k]));
    S.seats.forEach(s => {
      s.bet = 0;
      s.put = 0;
    });
    S.win = Object.keys(won)
      .map(k => +k)
      .map(i => ({ s: i, amt: won[i], cat: ev[i].cat, d: describe(ev[i]), best: ev[i].best }))
      .sort((a, b) => b.amt - a.amt);
    S.street = 'DONE';
    S.turn = -1;
  }

  // The host changed mid-hand and the deck is gone: everyone gets back what they put in.
  function voidHand(S) {
    if (!['PRE', 'FLOP', 'TURN', 'RIVER', 'RUN'].includes(S.street)) return false;
    S.seats.forEach(s => {
      s.st += s.put;
      s.put = 0;
      s.bet = 0;
      s.allin = false;
      if (!s.out && !s.lv) s.fold = false;
    });
    S.board = [];
    S.win = null;
    S.show = {};
    S.evs = {};
    S.street = 'DONE';
    S.turn = -1;
    S.voided = true;
    return true;
  }

  // A player left the room: they fold now and leave the table when the hand ends.
  function leave(S, O, si) {
    const s = S.seats[si];
    if (!s || s.lv) return;
    s.lv = true;
    // whoever leaves first ranks last
    if (!s.out) {
      S.rank = S.rank || [];
      if (!S.rank.includes(si)) S.rank.push(si);
    }
    if (!['PRE', 'FLOP', 'TURN', 'RIVER', 'RUN'].includes(S.street) || !inHand(s)) return;
    if (s.allin) return; // their chips are already in; the hand plays on
    s.fold = true;
    s.last = 'fold';
    advance(S, O, S.turn === si);
  }

  // Between hands: busted players are out (or buy back in once), leavers leave. Returns events.
  function finishHand(S, opts = {}) {
    const ev = [];
    S.rank = S.rank || [];
    S.seats.forEach((s, i) => {
      if (s.out) return;
      if (s.lv) {
        s.out = true;
        if (!S.rank.includes(i)) S.rank.push(i);
        ev.push({ k: 'left', s: i });
        return;
      }
      if (s.st > 0) return;
      if (opts.rebuy && !s.rb) {
        s.rb = 1;
        s.st = opts.stack;
        ev.push({ k: 'rebuy', s: i });
        return;
      }
      s.out = true;
      if (!S.rank.includes(i)) S.rank.push(i);
      ev.push({ k: 'bust', s: i });
    });
    return ev;
  }
  const alive = S => S.seats.filter(s => !s.out && !s.lv && s.st > 0).length;

  const api = { RANKS, SUITS, BLINDS, rankOf, suitOf, code, newDeck, evaluate, describe, strength, blinds, legal, newHand, act, dealNext, pots, showdown, voidHand, leave, finishHand, alive, inHand, canAct, roundDone };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PP_POKER = api;
})(typeof window !== 'undefined' ? window : this);

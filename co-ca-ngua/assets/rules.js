// Cờ cá ngựa rules + bot. No DOM: runs in the page and in Node (node dev/test-cangua.js).
//
// Public game state g (plain JSON, travels in STATE):
//   on   [1|0 x4]  colours in play (0 red, 1 blue, 2 yellow, 3 green), in turn order
//   h    [[p]]     every horse of every colour: -1 stable, 0..54 on the ring counted from its own start,
//                  55 own gate, 56..61 ranks 1..6. Ring square shared by all = (p + 14 * colour) % 56
//   t    colour to move     d  dice on the table ([a, b], [a] or null = has to roll)
//   rolls  rolls in a row in this turn
//   place  colours in the order they finished      over
//   opt  { dice: 2|1, horses: 4|2, block: 1|0, first: 1|0 }  first = the game ends with the first winner,
//        the others are ranked by how far their horses got
// A move is { h, to, kick, stops } : horse index, new p, kick = [colour, horse] standing on `to` or null,
//   stops = [{ to, kick }] the legs it is made of (more than one when horses are kicked on the way).
// With a double x-x a horse may go x or 2x. After a kick, one more leg of x or 2x is allowed as long as it
// ends on another enemy, so a row of horses 2 or 4 apart can all be kicked with 2-2.
(function (root) {
  const RING = 56;
  const GATE = 55;
  const ring = (c, p) => (p + 14 * c) % RING;
  const clone = o => JSON.parse(JSON.stringify(o));

  function newGame(on, opt = {}) {
    const o = { dice: 2, horses: 4, block: 1, first: 0, ...opt };
    const g = { on: on.map(x => (x ? 1 : 0)), h: [0, 1, 2, 3].map(() => Array(o.horses).fill(-1)), t: 0, d: null, rolls: 0, place: [], over: false, opt: o };
    g.t = g.on.indexOf(1);
    return g;
  }
  // a roll that lets a horse out and gives another roll
  const lucky = d => (d.length === 1 ? d[0] === 1 || d[0] === 6 : d[0] === d[1] || (d[0] + d[1] === 7 && d[0] * d[1] === 6));
  // who stands on a ring square: [colour, horse] or null
  function at(g, sq) {
    for (let c = 0; c < 4; c++) if (g.on[c]) for (let i = 0; i < g.h[c].length; i++) if (g.h[c][i] >= 0 && g.h[c][i] <= GATE && ring(c, g.h[c][i]) === sq) return [c, i];
    return null;
  }
  const twin = d => d.length === 2 && d[0] === d[1];
  // can horse i of the colour to move go from p to q (its own start when p = -1)? -> { ok, kick } or { why, at }
  // gone: enemies already kicked in this move, no longer there
  function reach(g, i, to, p = g.h[g.t][i], gone = []) {
    const c = g.t;
    const there = q => {
      const w = q <= GATE ? at(g, ring(c, q)) : g.h[c].includes(q) ? [c, g.h[c].indexOf(q)] : null;
      return w && !(w[0] === c && w[1] === i) && !gone.some(x => x[0] === w[0] && x[1] === w[1]) ? w : null;
    };
    if (p < 0) {
      const w = there(0);
      return w && w[0] === c ? { why: 'start', at: 0 } : { ok: true, kick: w };
    }
    for (let q = p + 1; q <= to; q++) {
      const w = there(q);
      if (!w) continue;
      if (q === to) return w[0] === c ? { why: 'own', at: q } : { ok: true, kick: w };
      if (g.opt.block) return { why: 'block', at: q };
    }
    return { ok: true, kick: null };
  }
  // squares horse i could aim for with the dice on the table (before looking who is in the way)
  function aims(g, i) {
    const p = g.h[g.t][i];
    const d = g.d;
    if (p < 0) return lucky(d) ? [0] : [];
    // on the ranks: one rank up with a double (with one die: with a 1 or a 6)
    if (p > GATE) return p < GATE + 6 && (d.length === 1 ? lucky(d) : twin(d)) ? [p + 1] : [];
    // on the ring: count on through the gate straight up the ranks
    return (twin(d) ? [d[0], 2 * d[0]] : [d.reduce((a, b) => a + b, 0)]).map(n => p + n).filter(q => q <= GATE + 6);
  }
  // every way horse i can go: [{ h, to, kick, stops }], one per square, the one that kicks most
  function ways(g, i) {
    const p = g.h[g.t][i];
    const out = [];
    const kicks = m => m.stops.filter(x => x.kick).length;
    const add = stops => {
      const e = stops[stops.length - 1];
      const m = { h: i, to: e.to, kick: e.kick, stops };
      const k = out.findIndex(x => x.to === m.to);
      if (k < 0) out.push(m);
      else if (kicks(m) > kicks(out[k])) out[k] = m;
    };
    const leg = (from, to, stops) => {
      const x = reach(g, i, to, from, stops.map(e => e.kick).filter(Boolean));
      return x.ok ? { to, kick: x.kick } : null;
    };
    aims(g, i).forEach(to => {
      const e = leg(p, to, []);
      if (e) add([e]);
    });
    if (p < 0 || p > GATE || !twin(g.d)) return out;
    const x = g.d[0];
    const chain = stops => {
      const a = stops[stops.length - 1];
      if (!a.kick) return;
      [x, 2 * x].forEach(n => {
        if (a.to + n > GATE + 6) return;
        const e = leg(a.to, a.to + n, stops);
        // the second die may be walked out without a kick, anything further has to kick
        if (!e || !(e.kick || (stops.length === 1 && a.to === p + x && n === x))) return;
        const next = [...stops, e];
        add(next);
        chain(next);
      });
    };
    out.slice().forEach(m => m.stops.length === 1 && chain(m.stops));
    return out;
  }
  const kicking = m => m.stops.some(e => e.kick);
  function legal(g) {
    if (g.over || !g.d) return [];
    const out = [];
    let stable = false; // horses in the stable are all alike: offer one
    g.h[g.t].forEach((p, i) => {
      if (p < 0 && stable) return;
      const w = ways(g, i);
      if (p < 0 && w.length) stable = true;
      out.push(...w);
    });
    // a kick is compulsory: when one is possible, only moves that kick are allowed
    const must = out.filter(kicking);
    return must.length ? must : out;
  }
  // why horse i cannot move now: { why, at } — why: roll | out | start | own | block | far | rank | top | must (another horse has to kick)
  function why(g, i) {
    const p = g.h[g.t][i];
    if (!g.d) return { why: 'roll' };
    if (settled(g, g.t, i)) return { why: 'top', at: p };
    const a = aims(g, i);
    if (!a.length) return { why: p < 0 ? 'out' : p <= GATE ? 'far' : 'rank', at: p };
    if (ways(g, i).length) return legal(g).some(m => m.h === i || (p < 0 && g.h[g.t][m.h] < 0)) ? null : { why: 'must', at: p };
    let first = null;
    for (const to of a) {
      const r = reach(g, i, to);
      first = first || { ...r, n: r.at - Math.max(0, p) };
    }
    return first;
  }
  const finished = (g, c) => {
    const n = g.h[c].length;
    return g.h[c].slice().sort((a, b) => b - a).every((p, k) => p === GATE + 6 - k) && n > 0;
  };
  // a horse on its final rank: every rank above it is taken by its own colour
  function settled(g, c, i) {
    const p = g.h[c][i];
    if (p <= GATE || p < GATE + 7 - g.h[c].length) return false;
    for (let q = p + 1; q <= GATE + 6; q++) if (!g.h[c].includes(q)) return false;
    return true;
  }
  // how far a colour got: steps walked by all its horses
  const far = (g, c) => g.h[c].reduce((a, p) => a + p + 1, 0);
  function pass(g) {
    g.d = null;
    g.rolls = 0;
    for (let k = 0; k < 4; k++) {
      g.t = (g.t + 1) % 4;
      if (g.on[g.t] && !g.place.includes(g.t)) return g;
    }
    return g;
  }
  function roll(g0, d) {
    const g = clone(g0);
    g.d = d.slice(0, g.opt.dice);
    g.rolls++;
    return g;
  }
  // after a move, or when nothing can move: roll again or the next colour
  function next(g0) {
    const g = clone(g0);
    const again = g.d && lucky(g.d) && !g.place.includes(g.t);
    if (!again) return pass(g);
    g.d = null;
    return g;
  }
  // -> { g, evs } or null. evs = the legs, played one after another:
  //    { c, h, from, to, kick: [colour, horse, from] | null, combo: kicks so far in this move, done, won }
  function apply(g0, m) {
    const mv = legal(g0).find(x => x.h === m.h && x.to === m.to);
    if (!mv) return null;
    let g = clone(g0);
    const c = g.t;
    let combo = 0;
    const evs = mv.stops.map(e => {
      const ev = { c, h: mv.h, from: g.h[c][mv.h], to: e.to, kick: null, combo: 0, done: false, won: false };
      if (e.kick) {
        ev.kick = [...e.kick, g.h[e.kick[0]][e.kick[1]]];
        g.h[e.kick[0]][e.kick[1]] = -1;
        ev.combo = ++combo;
      }
      g.h[c][mv.h] = e.to;
      return ev;
    });
    const ev = evs[evs.length - 1];
    ev.done = settled(g, c, mv.h);
    if (finished(g, c)) {
      ev.won = true;
      g.place.push(c);
      const left = [0, 1, 2, 3].filter(x => g.on[x] && !g.place.includes(x));
      if (left.length <= 1 || g.opt.first) {
        g.place.push(...left.sort((a, b) => far(g, b) - far(g, a)));
        g.over = true;
        g.d = null;
        return { g, evs };
      }
    }
    g = next(g);
    return { g, evs };
  }

  // how long the move animation takes (ms); the host waits this long before the next clock starts
  function animMs(ev) {
    const n = ev.from < 0 ? 2 : ev.to - ev.from;
    return Math.round((ev.from < 0 ? 700 : 80) + n * hopMs(ev) + (ev.kick ? 1900 : 250) + (ev.done ? 1300 : 0));
  }
  const hopMs = ev => (ev.from < 0 ? 280 : Math.max(140, Math.min(240, 1700 / (ev.to - ev.from))));

  // ---------------------------------------------------------------- bot
  // chance (0..1) that one roll moves an enemy exactly n steps, or lets one out onto its start
  const P2 = [0, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1].map(x => x / 36);
  function danger(g, c, p) {
    if (p < 0 || p > GATE) return 0;
    const sq = ring(c, p);
    let safe = 1;
    for (let e = 0; e < 4; e++) {
      if (e === c || !g.on[e] || g.place.includes(e)) continue;
      if (sq === ring(e, 0) && g.h[e].includes(-1)) safe *= 1 - (g.opt.dice === 2 ? 8 / 36 : 1 / 3);
      g.h[e].forEach(q => {
        if (q < 0 || q >= GATE) return;
        const n = (sq - ring(e, q) + RING) % RING;
        if (!n || q + n > GATE || n > 12) return;
        if (g.opt.block) for (let k = 1; k < n; k++) if (at(g, (ring(e, q) + k) % RING)) return;
        safe *= 1 - (g.opt.dice === 2 ? (P2[n] || 0) + (n <= 6 ? 1 / 36 : 0) : n <= 6 ? 1 / 6 : 0); // the total, or one die of a double
      });
    }
    return 1 - safe;
  }
  function score(g, m, lv) {
    const c = g.t;
    const from = g.h[c][m.h];
    let s = 0;
    m.stops.forEach(e => e.kick && (s += 30 + g.h[e.kick[0]][e.kick[1]]));
    if (from < 0) s += 26;
    else if (from > GATE) s += 22;
    else if (m.to > GATE) {
      // the best rank still open is worth the most; every rank short of it costs a double later
      let top = GATE + 6;
      while (g.h[c].includes(top)) top--;
      s += 46 - (top - m.to) * 7;
    } else if (m.to === GATE) s += 20;
    else s += (m.to - from) * 0.6 + m.to * 0.12;
    if (lv >= 3) {
      const r = apply(g, m);
      if (r) {
        const risk = q => q.h[c].reduce((a, p) => a + danger(q, c, p) * (12 + p), 0);
        s += (risk(g) - risk(r.g)) * 0.9;
        if (r.evs[r.evs.length - 1].won) s += 500;
      }
    }
    return s;
  }
  function best(g, lv = 2, rand = Math.random) {
    const L = legal(g);
    if (L.length < 2) return L[0] || null;
    if (lv === 1 && rand() < 0.55) return L[Math.floor(rand() * L.length)];
    let top = null;
    let ts = -Infinity;
    L.forEach(m => {
      const s = score(g, m, lv) + rand() * 0.01;
      if (s > ts) {
        ts = s;
        top = m;
      }
    });
    return top;
  }

  const api = { RING, GATE, ring, newGame, lucky, at, twin, aims, reach, ways, legal, why, roll, next, apply, settled, finished, far, animMs, hopMs, danger, best };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CN_RULES = api;
})(typeof window !== 'undefined' ? window : globalThis);

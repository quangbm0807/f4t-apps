// Hook Havoc rules: the mine, the swinging hooks, tug of war, dynamite. Pure: no DOM, no
// network, so the room owner, the lobby practice and Node tests all run the same code.
//
//   const st = MINE.create(ids, rand, { tnt, pw, luck, lens, mag })   one round
//   MINE.drop(st, id, a)  MINE.tap(st, id)  MINE.tnt(st, id)        player actions
//   MINE.step(st, dt, rand) -> events                                 advance dt seconds
//   MINE.bot(st, id, dt, rand) -> { drop } | { tnt } | null           what a bot does now
//   MINE.pack(st) / MINE.unpack(p)                                    for the network
(function (root) {
  const W = 1000; // world size; the canvas scales it
  const H = 608;
  const PY = 76; // pivot height of every hook
  const GROUND = 98;
  const AMP = 1.22; // reference swing half-angle (rad): the peak turn speed of every hook matches a ±AMP swing
  // v1.3: each hook swings over its own range, wide enough to reach the shallowest item in both
  // far corners, so a hook at the edge of the beam covers the whole mine too
  const REACH_Y = 165; // depth of the shallowest item centre (g1 band top + radius)
  const EDGE = 45; // the outermost item centre sits this far from a wall
  const AMAX = 1.48; // never swing flatter than this (rad from straight down)
  const OMEGA = 1.6; // phase speed of the swing (rad/s); v1.1: slower so a drop is easier to aim
  const V_OUT = 540; // px/s going down
  const V_EMPTY = 760; // px/s coming back empty
  const PULL = 480; // pull speed = PULL / (1 + weight); v1.1: slower reel-in
  const ROPE0 = 34; // rope length at rest
  const TUG_S = 6; // a tug of war ends after this many seconds
  const CROWD = 4; // most hooks on one mother lode
  const CROWD_S = 8; // a crowd tug runs this long (time for more hooks to join)
  const LODE_HP = 3; // dynamite hits it takes to blow up the mother lode
  const RUSH_S = 10; // gold rush: catches pay double this long
  const TUG_K = 0.085; // meter moved by one tap
  const FLY_S = 0.55; // dynamite flight time
  const BOOM_R = 115; // a barrel blast clears this radius
  const BOTTOM = 548; // nothing lies below this (the footer covers it)

  const KINDS = {
    g1: { r: 12, v: 50, w: 0.6, gold: 1 },
    g2: { r: 20, v: 120, w: 1.6, gold: 1 },
    g3: { r: 31, v: 280, w: 3.4, gold: 1 },
    g4: { r: 45, v: 520, w: 5.8, gold: 1 },
    // the mother lode: up to CROWD hooks tug it at once, most pulls at the bell wins
    g5: { r: 58, v: 1500, w: 9, gold: 1, crowd: 1 },
    r1: { r: 18, v: 12, w: 2.6 },
    r2: { r: 32, v: 28, w: 5.4 },
    gem: { r: 11, v: 480, w: 0.25, gem: 1 },
    box: { r: 19, v: 0, w: 0.9 },
    mole: { r: 15, v: 6, w: 0.5, move: 1 },
    mgem: { r: 15, v: 500, w: 0.7, move: 1, gem: 1 },
    tnt: { r: 17, v: 0, w: 0 },
    // a cursed bag: costs money when it reaches the top (dynamite gets rid of it)
    bad: { r: 16, v: -150, w: 1.4, bad: 1 },
    // the flying chest of the "chest" event: zips across the mine, rich contents
    fbox: { r: 19, v: 0, w: 0.5, move: 1 },
  };
  // [kind, share of the field, top of its depth band]
  const MIX = [
    ['g1', 21, 150],
    ['g2', 17, 190],
    ['g3', 10, 270],
    ['g4', 5, 320],
    ['g5', 0, 360], // never by share: genItems adds at most one
    ['r1', 13, 160],
    ['r2', 10, 250],
    ['gem', 6, 330],
    ['box', 7, 200],
    ['mole', 3, 300],
    ['mgem', 3, 330],
    ['tnt', 5, 200],
    ['bad', 5, 180],
  ];

  // maps: same rules, own look and own mix (more fish in the sea, more gifts in the snow…)
  const MAPS = ['night', 'sea', 'ice', 'tomb', 'candy', 'tet', 'volcano', 'space', 'jungle', 'spooky', 'shroom', 'sakura', 'neon'];
  const MIX_BY = {
    sea: { mole: 7, mgem: 4, r2: 7, box: 8 },
    ice: { box: 10, tnt: 6, r1: 15 },
    tomb: { g3: 12, g4: 6, r2: 13, mole: 4, gem: 5 },
    candy: { g1: 27, g2: 20, tnt: 7, r2: 7, mole: 4 },
    tet: { g2: 24, box: 9, gem: 7, r2: 8 },
    volcano: { g3: 12, g4: 6, tnt: 8, r2: 12 },
    space: { gem: 9, mgem: 5, r1: 16, g1: 16 },
    jungle: { mole: 6, mgem: 4, g2: 20, box: 9 },
    spooky: { box: 11, mole: 5, mgem: 4, tnt: 6 },
    shroom: { mole: 6, gem: 8, box: 9 },
    sakura: { g1: 24, g3: 12, r1: 15 },
    neon: { box: 10, mgem: 5, tnt: 7, r2: 12 },
  };
  const mixOf = map => MIX.map(([k, w, top]) => [k, MIX_BY[map] && MIX_BY[map][k] != null ? MIX_BY[map][k] : w, top]);

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const pivotX = (i, n) => Math.round((W * (i + 1)) / (n + 1));
  const spans = new Map();
  // a hook's swing range from its pivot: lo..hi, centre c, half-width s
  function spanOf(px) {
    px = +px || W / 2;
    let p = spans.get(px);
    if (p) return p;
    const dy = REACH_Y - PY;
    const lo = -Math.min(AMAX, Math.atan2(Math.max(0, px - EDGE), dy));
    const hi = Math.min(AMAX, Math.atan2(Math.max(0, W - EDGE - px), dy));
    p = { lo, hi, c: (lo + hi) / 2, s: Math.max(0.3, (hi - lo) / 2) };
    if (spans.size > 200) spans.clear();
    spans.set(px, p);
    return p;
  }
  const angleOf = h => {
    const p = spanOf(h.px);
    return p.c + p.s * Math.sin(h.ph);
  };
  const SLOW = 0.65; // the slow charm: this claw swings at 65% speed
  // phase speed, scaled so every hook turns as fast at the bottom of its swing whatever its range
  const omegaOf = h => (OMEGA * (h && h.slow ? SLOW : 1) * AMP) / spanOf(h && h.px).s;
  const isRock = k => k === 'r1' || k === 'r2';
  function tipOf(h, len = h.len, a = h.a) {
    return { x: h.px + Math.sin(a) * len, y: PY + Math.cos(a) * len };
  }

  function genItems(rand, n, map) {
    const MIX = mixOf(map);
    const total = 17 + 3 * Math.min(n, 6);
    const sum = MIX.reduce((s, m) => s + m[1], 0);
    const list = [];
    // at least one huge nugget and one gem, the rest by share
    list.push('g4', 'gem', 'box');
    while (list.length < total) {
      let r = rand() * sum;
      const m = MIX.find(x => (r -= x[1]) < 0) || MIX[0];
      list.push(m[0]);
    }
    // with 3+ hooks, most rounds hide one mother lode deep down
    if (n >= 3 && rand() < 0.7) list.push('g5');
    // big things first so they find room
    list.sort((a, b) => KINDS[b].r - KINDS[a].r);
    const items = [];
    let nid = 1;
    list.forEach(k => {
      const K = KINDS[k];
      const top = MIX.find(m => m[0] === k)[2];
      for (let tries = 0; tries < 60; tries++) {
        const x = 40 + K.r + rand() * (W - 80 - K.r * 2);
        const y = top + K.r + rand() * Math.max(10, BOTTOM - top - K.r * 2);
        if (items.some(o => Math.hypot(o.x - x, o.y - y) < o.r + K.r + (K.move ? 40 : 14))) continue;
        const it = { i: nid++, k, x: Math.round(x), y: Math.round(y), r: K.r, by: '' };
        if (K.crowd) it.hp = LODE_HP;
        if (K.move) {
          it.x0 = Math.max(30, it.x - 110);
          it.x1 = Math.min(W - 30, it.x + 110);
          it.vx = (rand() < 0.5 ? -1 : 1) * (45 + rand() * 30);
        }
        items.push(it);
        break;
      }
    });
    return { items, nid };
  }

  // ids: who plays this round, in pivot order. inv: id -> { tnt, pw, luck, lens, mag }
  function create(ids, rand = Math.random, inv = {}, map = 'night') {
    const n = ids.length;
    const { items, nid } = genItems(rand, n, MAPS.includes(map) ? map : 'night');
    const hooks = {};
    ids.forEach((id, i) => {
      const v = inv[id] || {};
      hooks[id] = {
        px: pivotX(i, n),
        ph: rand() * Math.PI * 2,
        a: 0,
        len: ROPE0,
        st: 'sw', // sw swinging | out going down | back reeling in | tug tug of war
        it: 0, // item held
        tnt: clamp(v.tnt | 0, 0, 9),
        pw: v.pw ? 1.5 : 1, // power drink
        luck: v.luck ? 1 : 0,
        lens: v.lens ? 1 : 0,
        mag: v.mag ? 1 : 0, // magnet: bigger grab radius
        shield: v.shield ? 1 : 0, // helmet: the first dynamite someone throws at my catch fizzles
        ham: v.ham ? 1 : 0, // rock hammer: rocks pay 4× and come up faster
        slow: v.slow ? 1 : 0, // slow charm: my claw swings slower (easier to aim)
        taps: 0,
        hist: [], // recent [t, angle] while swinging, to check a client's aim
        bt: null, // bot brain
      };
      hooks[id].a = angleOf(hooks[id]);
    });
    return { n: 0, t: 0, items, nid, hooks, tugs: [], fly: [] };
  }

  const itemById = (st, i) => st.items.find(o => o.i === i);
  const tugIds = t => [t.a, t.b, ...(t.x || [])];
  function holders(st, i) {
    return Object.keys(st.hooks).filter(id => st.hooks[id].it === i);
  }
  function release(st, id) {
    const h = st.hooks[id];
    h.it = 0;
    h.st = 'back';
  }
  function removeItem(st, i) {
    const k = st.items.findIndex(o => o.i === i);
    if (k >= 0) st.items.splice(k, 1);
    st.tugs = st.tugs.filter(t => t.i !== i);
    st.fly = st.fly.filter(f => f.to !== i);
  }
  // the hook points at where its item is now (after a tug moves who holds it)
  function aimAt(h, x, y) {
    const dx = x - h.px;
    const dy = Math.max(1, y - PY);
    h.a = Math.atan2(dx, dy);
    h.len = Math.hypot(dx, dy);
  }

  // a player let go of the hook at angle a (what their screen showed). The owner accepts an
  // angle the hook really had in the last 0.7 s, so lag does not spoil the aim.
  function drop(st, id, a, check = true) {
    const h = st.hooks[id];
    if (!h || h.st !== 'sw' || typeof a !== 'number' || !isFinite(a)) return false;
    const sp = spanOf(h.px);
    a = clamp(a, sp.lo, sp.hi);
    if (check && !h.hist.some(([, b]) => Math.abs(b - a) < 0.16) && Math.abs(angleOf(h) - a) > 0.16) return false;
    h.a = a;
    h.st = 'out';
    h.hist = [];
    return true;
  }
  function tap(st, id) {
    const h = st.hooks[id];
    if (!h || h.st !== 'tug') return false;
    h.taps = Math.min(h.taps + 1, 4); // a tick never counts more than 4 taps
    return true;
  }
  // dynamite: on my own catch if I hold one, else at the best catch someone else is reeling in
  function tnt(st, id) {
    const h = st.hooks[id];
    if (!h || h.tnt <= 0) return null;
    let to = 0;
    if (h.it && (h.st === 'back' || h.st === 'tug')) to = h.it;
    else {
      let best = -1;
      st.items.forEach(o => {
        if (!o.by || o.by === id || st.fly.some(f => f.to === o.i)) return;
        const hs = holders(st, o.i);
        if (!hs.length || hs.includes(id)) return;
        const v = valueOf(o, st.hooks[hs[0]]) + (st.tugs.some(t => t.i === o.i) ? 100 : 0);
        if (v > best) {
          best = v;
          to = o.i;
        }
      });
    }
    if (!to) return null;
    h.tnt--;
    const f = { by: id, to, t: to === h.it ? 0.12 : FLY_S, T: to === h.it ? 0.12 : FLY_S };
    st.fly.push(f);
    return { e: 'throw', id, to };
  }

  function valueOf(o, h) {
    const K = KINDS[o.k];
    let v = K.v;
    if (K.gem && h && h.lens) v = Math.round(v * 1.5);
    if (isRock(o.k) && h && h.ham) v *= 4;
    return v;
  }
  // what a mystery chest holds, decided when it reaches the top
  function openBox(h, rand) {
    const r = rand();
    if (h.luck) {
      if (r < 0.45) return { v: 250 + Math.round(rand() * 350) };
      if (r < 0.65) return { v: 700 };
      if (r < 0.82) return { v: 60, bonus: 'tnt' };
      return { v: 60, bonus: 'pw' };
    }
    if (r < 0.4) return { v: 80 + Math.round(rand() * 270) };
    if (r < 0.52) return { v: 600 };
    if (r < 0.67) return { v: 20, bonus: 'tnt' };
    if (r < 0.82) return { v: 20, bonus: 'pw' };
    return { v: 1 };
  }

  // barrel blast at x,y: everything near goes, held or not; other barrels chain
  function blast(st, x, y, by, ev, skip = 0) {
    const gone = [];
    const queue = [[x, y]];
    while (queue.length) {
      const [bx, by2] = queue.shift();
      st.items.slice().forEach(o => {
        if (o.i === skip || gone.includes(o.i)) return;
        if (KINDS[o.k].crowd && o.hp > 1) {
          if (!o.hitBy || o.hitBy !== st.n) {
            o.hitBy = st.n;
            o.hp--;
            ev.push({ e: 'crack', id: by, i: o.i, hp: o.hp, x: Math.round(o.x), y: Math.round(o.y) });
          }
          return;
        }
        if (Math.hypot(o.x - bx, o.y - by2) > BOOM_R + o.r * 0.5) return;
        gone.push(o.i);
        if (o.k === 'tnt') queue.push([o.x, o.y]);
      });
    }
    gone.forEach(i => {
      holders(st, i).forEach(hid => release(st, hid));
      removeItem(st, i);
    });
    ev.push({ e: 'blast', id: by, x: Math.round(x), y: Math.round(y), gone });
  }

  function step(st, dt, rand = Math.random) {
    const ev = [];
    st.t += dt;
    st.n++;
    // moles wander unless hooked
    st.items.forEach(o => {
      if (!o.vx || o.by) return;
      o.x += o.vx * dt;
      if (o.x < o.x0) (o.x = o.x0), (o.vx = Math.abs(o.vx));
      if (o.x > o.x1) (o.x = o.x1), (o.vx = -Math.abs(o.vx));
    });
    Object.entries(st.hooks).forEach(([id, h]) => {
      if (h.st === 'sw') {
        h.ph += omegaOf(h) * dt;
        if (h.ph > Math.PI * 2) h.ph -= Math.PI * 2;
        h.a = angleOf(h);
        h.len = ROPE0;
        h.hist.push([st.t, h.a]);
        while (h.hist.length && st.t - h.hist[0][0] > 0.7) h.hist.shift();
      } else if (h.st === 'out') {
        // move in small steps so a fast hook never jumps over a small nugget
        let left = V_OUT * dt;
        while (left > 0 && h.st === 'out') {
          const d = Math.min(8, left);
          left -= d;
          h.len += d;
          const p = tipOf(h);
          if (p.x < 0 || p.x > W || p.y > H - 4) {
            h.st = 'back';
            break;
          }
          const reach = h.mag ? 20 : 9;
          const o = st.items.find(o2 => Math.hypot(o2.x - p.x, o2.y - p.y) < o2.r + reach && !st.fly.some(f => f.to === o2.i && f.T === 0.12));
          if (!o) continue;
          if (o.k === 'tnt') {
            blast(st, o.x, o.y, id, ev);
            h.st = 'back';
            break;
          }
          if (!o.by) {
            o.by = id;
            h.it = o.i;
            h.st = 'back';
            aimAt(h, o.x, o.y - o.r * 0.6);
            ev.push({ e: 'grab', id, i: o.i, k: o.k });
            break;
          }
          // a mother lode already in a crowd tug: hop in while there is room
          const ct = KINDS[o.k].crowd && st.tugs.find(t => t.i === o.i && t.x);
          if (ct) {
            if (tugIds(ct).length < CROWD && !tugIds(ct).includes(id)) {
              ct.x.push(id);
              ct.s.push(0);
              h.it = o.i;
              h.st = 'tug';
              h.taps = 0;
              aimAt(h, o.x, o.y);
              ev.push({ e: 'tug', id, vs: ct.a, i: o.i, k: o.k, ids: tugIds(ct) });
            } else h.st = 'back';
            break;
          }
          // somebody is reeling it in: tug of war (two hooks, or up to CROWD on a mother lode)
          const other = st.hooks[o.by];
          if (other && other.st === 'back' && other.it === o.i && !st.tugs.some(t => t.i === o.i)) {
            h.it = o.i;
            h.st = 'tug';
            other.st = 'tug';
            aimAt(h, o.x, o.y);
            other.taps = 0;
            h.taps = 0;
            const crowd = !!KINDS[o.k].crowd;
            st.tugs.push(crowd ? { i: o.i, a: o.by, b: id, m: 0, end: st.t + CROWD_S, x: [], s: [0, 0] } : { i: o.i, a: o.by, b: id, m: 0, end: st.t + TUG_S });
            ev.push({ e: 'tug', id, vs: o.by, i: o.i, k: o.k, ids: [o.by, id] });
          } else h.st = 'back';
          break;
        }
      } else if (h.st === 'back') {
        const o = h.it ? itemById(st, h.it) : null;
        const v = o ? (PULL / (1 + KINDS[o.k].w)) * h.pw * (h.ham && isRock(o.k) ? 1.8 : 1) : V_EMPTY;
        h.len = Math.max(ROPE0, h.len - v * dt);
        if (o) {
          const p = tipOf(h);
          o.x = p.x;
          o.y = p.y + o.r * 0.6;
        }
        if (h.len <= ROPE0) {
          if (o) {
            let v2 = valueOf(o, h);
            let bonus = '';
            if (o.k === 'box' || o.k === 'fbox') {
              const b = openBox(o.k === 'fbox' ? { ...h, luck: 1 } : h, rand);
              v2 = b.v;
              bonus = b.bonus || '';
              if (bonus === 'tnt') h.tnt = Math.min(9, h.tnt + 1);
              if (bonus === 'pw') h.pw = Math.max(h.pw, 1.5);
              if (o.k === 'fbox') v2 = Math.max(300, v2);
            }
            const x2 = v2 > 0 && st.rush > st.t;
            if (x2) v2 *= 2;
            ev.push(x2 ? { e: 'got', id, i: o.i, k: o.k, v: v2, bonus, x2: 1 } : { e: 'got', id, i: o.i, k: o.k, v: v2, bonus });
            removeItem(st, o.i);
          }
          h.it = 0;
          h.st = 'sw';
          const sp = spanOf(h.px);
          h.ph = Math.asin(clamp((h.a - sp.c) / sp.s, -1, 1));
          h.len = ROPE0;
        }
      }
    });
    // tug of war: taps push the meter; whoever reaches the end (or leads at the bell) wins
    st.tugs.slice().forEach(t => {
      const A = st.hooks[t.a];
      const B = st.hooks[t.b];
      const o = itemById(st, t.i);
      if (!A || !B || !o) {
        st.tugs = st.tugs.filter(x => x !== t);
        return;
      }
      if (t.x) {
        // crowd tug: every pull counts for its puller; the most pulls at the bell takes it all
        const ids = tugIds(t);
        ids.forEach((hid, k) => {
          const hh = st.hooks[hid];
          if (!hh) return;
          t.s[k] = (t.s[k] || 0) + hh.taps * hh.pw;
          hh.taps = 0;
        });
        const top = Math.max(...t.s);
        t.m = top > 0 ? clamp((t.s[0] - Math.max(...t.s.slice(1))) / top, -1, 1) : 0;
        if (st.t < t.end) return;
        const best = ids.filter((_, k) => t.s[k] === top);
        const win = best[Math.floor(rand() * best.length) % best.length];
        const rest = ids.filter(x => x !== win);
        const second = rest.slice().sort((p, q) => t.s[ids.indexOf(q)] - t.s[ids.indexOf(p)])[0];
        st.tugs = st.tugs.filter(x => x !== t);
        const hw = st.hooks[win];
        o.by = win;
        hw.st = 'back';
        hw.it = o.i;
        aimAt(hw, o.x, o.y - o.r * 0.6);
        rest.forEach(hid => st.hooks[hid] && release(st, hid));
        ev.push({ e: 'tugwin', id: win, vs: second, i: o.i, k: o.k, n: ids.length });
        return;
      }
      t.m = clamp(t.m + (A.taps * A.pw - B.taps * B.pw) * TUG_K, -1, 1);
      A.taps = 0;
      B.taps = 0;
      if (Math.abs(t.m) < 1 && st.t < t.end) return;
      const aWins = t.m > 0 || (t.m === 0 && rand() < 0.5);
      const [win, lose] = aWins ? [t.a, t.b] : [t.b, t.a];
      st.tugs = st.tugs.filter(x => x !== t);
      const hw = st.hooks[win];
      o.by = win;
      hw.st = 'back';
      hw.it = o.i;
      aimAt(hw, o.x, o.y - o.r * 0.6);
      release(st, lose);
      ev.push({ e: 'tugwin', id: win, vs: lose, i: o.i, k: o.k });
    });
    // flying dynamite
    st.fly.slice().forEach(f => {
      f.t -= dt;
      if (f.t > 0) return;
      st.fly = st.fly.filter(x => x !== f);
      const o = itemById(st, f.to);
      if (!o) return;
      const hs = holders(st, o.i);
      // a helmet saves the catch once from someone else's dynamite
      const guard = hs.find(hid => hid !== f.by && st.hooks[hid] && st.hooks[hid].shield > 0);
      if (guard) {
        st.hooks[guard].shield = 0;
        ev.push({ e: 'block', id: guard, by: f.by, i: o.i, x: Math.round(o.x), y: Math.round(o.y) });
        return;
      }
      // the mother lode takes LODE_HP hits: before that it only cracks
      if (KINDS[o.k].crowd && o.hp > 1) {
        o.hp--;
        ev.push({ e: 'crack', id: f.by, i: o.i, hp: o.hp, x: Math.round(o.x), y: Math.round(o.y) });
        return;
      }
      hs.forEach(hid => release(st, hid));
      removeItem(st, o.i);
      ev.push({ e: 'boom', id: f.by, i: o.i, k: o.k, x: Math.round(o.x), y: Math.round(o.y), vs: hs.filter(x => x !== f.by), v: valueOf(o, st.hooks[hs[0]]) });
      if (o.k === 'tnt') blast(st, o.x, o.y, f.by, ev, o.i);
    });
    return ev;
  }

  // a player left mid-round: their catch drops where it is, a tug goes to the other side
  function leave(st, id) {
    const h = st.hooks[id];
    if (!h) return;
    st.tugs.slice().forEach(t => {
      if (!tugIds(t).includes(id)) return;
      if (t.x && tugIds(t).length > 2) {
        // a crowd tug goes on without the leaver
        const ids = tugIds(t);
        const k = ids.indexOf(id);
        const left = ids.filter(x => x !== id);
        const sc = t.s.filter((_, j) => j !== k);
        Object.assign(t, { a: left[0], b: left[1], x: left.slice(2), s: sc });
        const o = itemById(st, t.i);
        if (o && o.by === id) o.by = left[0];
        return;
      }
      const other = t.a === id ? t.b : t.a;
      const o = itemById(st, t.i);
      st.tugs = st.tugs.filter(x => x !== t);
      const ho = st.hooks[other];
      if (o && ho) {
        o.by = other;
        ho.st = 'back';
        ho.it = o.i;
        aimAt(ho, o.x, o.y - o.r * 0.6);
      }
    });
    if (h.it) {
      const o = itemById(st, h.it);
      if (o && o.by === id) o.by = '';
    }
    st.fly = st.fly.filter(f => f.by !== id);
    delete st.hooks[id];
  }

  // ------------------------------------------------------------ bots
  function bot(st, id, dt, rand = Math.random) {
    const h = st.hooks[id];
    if (!h) return null;
    // v1.2: bots play like a casual player (slower, sloppier, fewer tricks) so people win more often
    const b = (h.bt = h.bt || { aim: null, wait: 1.2 + rand() * 1.5, next: 0, tap: 0, skill: 0.3 + rand() * 0.35 });
    if (h.st === 'tug') {
      // mash 3.5 to 5.5 times a second (a quick player does 7+)
      b.tap += dt * (3.5 + rand() * 2 * b.skill);
      while (b.tap >= 1) {
        b.tap -= 1;
        tap(st, id);
      }
      return null;
    }
    if (h.st === 'back' && h.it && h.tnt > 0) {
      const o = itemById(st, h.it);
      if (o && (o.k === 'r2' || (o.k === 'r1' && h.len > 300)) && !b.blown) {
        b.blown = true;
        if (rand() < 0.35) return { tnt: 1 };
      }
      return null;
    }
    if (h.st !== 'sw') {
      b.blown = false;
      return null;
    }
    b.wait -= dt;
    // now and then blow up someone's big catch
    if (h.tnt > 0 && rand() < dt * 0.04 && st.items.some(o => o.by && o.by !== id && valueOf(o) >= 280)) return { tnt: 1 };
    if (b.wait > 0) return null;
    if (b.aim == null || !st.items.some(o => o.i === b.aim.i && (!o.by || rand() < 0.02))) {
      // pick among the best few by value per second of work
      const opts = st.items
        .filter(o => !o.by || (st.hooks[o.by] && st.hooks[o.by].st === 'back' && valueOf(o) >= 280) || (KINDS[o.k].crowd && st.tugs.some(t => t.i === o.i && t.x && tugIds(t).length < CROWD && !tugIds(t).includes(id))))
        .map(o => {
          const dx = o.x - h.px;
          const dy = o.y - PY;
          const a = Math.atan2(dx, dy);
          const sp = spanOf(h.px);
          if (a < sp.lo + 0.05 || a > sp.hi - 0.05) return null;
          const d = Math.hypot(dx, dy);
          const K = KINDS[o.k];
          const val = o.k === 'box' ? 230 : o.k === 'fbox' ? 600 : o.k === 'tnt' ? -40 : valueOf(o, h);
          const tm = d / V_OUT + d / ((PULL / (1 + K.w)) * h.pw * (h.ham && isRock(o.k) ? 1.8 : 1)) + 0.6;
          return { i: o.i, a, s: val / tm + rand() * 90 };
        })
        .filter(Boolean)
        .sort((p, q) => q.s - p.s)
        .slice(0, 6);
      if (!opts.length) return null;
      // like people, bots often just go for whatever catches the eye
      b.aim = rand() < 0.35 ? { ...opts[opts.length - 1] } : opts[Math.floor(rand() * opts.length)];
    }
    // let go when the hook passes the aim (with a little human error)
    if (Math.abs(h.a - b.aim.a) < 0.045) {
      const a = b.aim.a + (rand() - 0.5) * 0.2 * (1.4 - b.skill);
      b.aim = null;
      b.wait = 1.6 + rand() * 1.8;
      return { drop: a };
    }
    return null;
  }

  // ------------------------------------------------------------ network
  const r1 = v => Math.round(v * 10) / 10;
  const r3 = v => Math.round(v * 1000) / 1000;
  function packHooks(st) {
    return Object.entries(st.hooks).map(([id, h]) => [id, h.px, h.st, r3(h.a), r1(h.len), h.it, r3(h.ph), h.tnt, h.pw > 1 ? 1 : 0, h.mag, h.lens, h.luck, h.shield | 0, h.ham | 0, h.slow | 0]);
  }
  // one item on the wire: [i, kind, x, y, holder, vx, x0, x1, hp]
  const itemRow = o => [o.i, o.k, r1(o.x), r1(o.y), o.by, o.vx ? r1(o.vx) : 0, o.x0 || 0, o.x1 || 0, o.hp || 0];
  function itemOf([i, k, x, y, by, vx, x0, x1, hp]) {
    const K = KINDS[k] || KINDS.r1;
    const o = { i, k: KINDS[k] ? k : 'r1', x: +x, y: +y, r: K.r, by: by || '' };
    if (vx) Object.assign(o, { vx: +vx, x0: +x0, x1: +x1 });
    if (+hp > 0) o.hp = Math.min(LODE_HP, +hp | 0);
    return o;
  }
  // items an event adds on a client's copy (skips ones it already has)
  function addItems(st, rows) {
    (Array.isArray(rows) ? rows : []).forEach(r => {
      if (!Array.isArray(r) || itemById(st, r[0])) return;
      st.items.push(itemOf(r));
      st.nid = Math.max(st.nid || 0, (r[0] | 0) + 1);
    });
  }
  // a free spot for a new item, or null
  function freeSpot(st, K, rand, top) {
    for (let tries = 0; tries < 50; tries++) {
      const x = 40 + K.r + rand() * (W - 80 - K.r * 2);
      const y = top + K.r + rand() * Math.max(10, BOTTOM - top - K.r * 2);
      if (!st.items.some(o => Math.hypot(o.x - x, o.y - y) < o.r + K.r + 10)) return { x: Math.round(x), y: Math.round(y) };
    }
    return null;
  }
  // mid-round events, started by the room owner: rush (x2 pay), rain (new treasure), quake
  // (everything loose shifts), chest (a rich flying chest). Returns the events to broadcast.
  function event(st, k, rand = Math.random) {
    if (k === 'rush') {
      st.rush = st.t + RUSH_S;
      return [{ e: 'evt', k, s: RUSH_S }];
    }
    if (k === 'rain') {
      const add = [];
      ['g2', 'g1', 'g2', 'gem', 'g3'].forEach(kk => {
        const p = freeSpot(st, KINDS[kk], rand, 150);
        if (!p) return;
        const o = { i: st.nid++, k: kk, x: p.x, y: p.y, r: KINDS[kk].r, by: '' };
        st.items.push(o);
        add.push(itemRow(o));
      });
      return [{ e: 'evt', k, it: add }];
    }
    if (k === 'quake') {
      const mv = [];
      st.items.forEach(o => {
        if (o.by || KINDS[o.k].crowd) return;
        const dx = (rand() - 0.5) * 120;
        const dy = (rand() - 0.5) * 70;
        o.x = clamp(Math.round(o.x + dx), 40 + o.r, W - 40 - o.r);
        o.y = clamp(Math.round(o.y + dy), 150 + o.r, BOTTOM - o.r);
        if (o.vx) {
          o.x0 = Math.max(30, o.x - 110);
          o.x1 = Math.min(W - 30, o.x + 110);
        }
        mv.push([o.i, o.x, o.y]);
      });
      return [{ e: 'evt', k, mv }];
    }
    if (k === 'chest') {
      const left = rand() < 0.5;
      const o = { i: st.nid++, k: 'fbox', x: left ? 50 : W - 50, y: Math.round(230 + rand() * 200), r: KINDS.fbox.r, by: '', vx: left ? 170 : -170, x0: 40, x1: W - 40 };
      st.items.push(o);
      return [{ e: 'evt', k, it: [itemRow(o)] }];
    }
    return [];
  }
  // a client copy follows an event the owner ran
  function applyEvent(st, e) {
    if (!e || e.e !== 'evt') return;
    if (e.k === 'rush') st.rush = st.t + (+e.s || RUSH_S);
    if (e.it) addItems(st, e.it);
    if (Array.isArray(e.mv))
      e.mv.forEach(([i, x, y]) => {
        const o = itemById(st, i);
        if (!o || o.by) return;
        o.x = +x;
        o.y = +y;
        o.tx = +x;
        o.ty = +y;
      });
  }
  function pack(st) {
    return {
      n: st.n,
      t: r1(st.t),
      it: st.items.map(itemRow),
      ru: st.rush > st.t ? r1(st.rush - st.t) : 0,
      h: packHooks(st),
      tg: st.tugs.map(t => (t.x ? [t.i, t.a, t.b, Math.round(t.m * 100) / 100, r1(t.end - st.t), t.x, t.s.map(v => Math.round(v * 10) / 10)] : [t.i, t.a, t.b, Math.round(t.m * 100) / 100, r1(t.end - st.t)])),
      fl: st.fly.map(f => [f.by, f.to, r3(f.t), f.T]),
    };
  }
  // a small tick: hooks, moving items, tugs, dynamite in the air
  function packTick(st) {
    return {
      n: st.n,
      h: packHooks(st),
      mv: st.items.filter(o => o.vx || o.by).map(o => [o.i, r1(o.x), r1(o.y), o.by]),
      tg: st.tugs.map(t => (t.x ? [t.i, t.a, t.b, Math.round(t.m * 100) / 100, r1(t.end - st.t), t.x, t.s.map(v => Math.round(v * 10) / 10)] : [t.i, t.a, t.b, Math.round(t.m * 100) / 100, r1(t.end - st.t)])),
      fl: st.fly.map(f => [f.by, f.to, r3(f.t), f.T]),
    };
  }
  function unpackHooks(st, rows) {
    const seen = {};
    (Array.isArray(rows) ? rows : []).forEach(r => {
      if (!Array.isArray(r)) return;
      const [id, px, s, a, len, it, ph, tn, pw, mag, lens, luck, shield, ham, slow] = r;
      const h = st.hooks[id] || (st.hooks[id] = { px, ph, a, len, st: s, it, tnt: 0, pw: 1, hist: [], taps: 0 });
      Object.assign(h, { px: +px || 0, st: String(s), a: +a || 0, len: +len || ROPE0, it: it | 0, tnt: tn | 0, pw: pw ? 1.5 : 1, mag: mag | 0, lens: lens | 0, luck: luck | 0, shield: shield | 0, ham: ham | 0, slow: slow | 0 });
      h.oph = +ph || 0; // the owner's swing phase: the view eases towards it
      seen[id] = 1;
    });
    Object.keys(st.hooks).forEach(id => !seen[id] && delete st.hooks[id]);
  }
  function unpackTugs(st, p) {
    st.tugs = (Array.isArray(p.tg) ? p.tg : []).map(([i, a, b, m, left, x, sc]) => {
      const t = { i, a, b, m: +m || 0, end: st.t + (+left || 0) };
      if (Array.isArray(x)) {
        t.x = x.slice(0, CROWD - 2).map(String);
        t.s = (Array.isArray(sc) ? sc : []).slice(0, CROWD).map(v => +v || 0);
      }
      return t;
    });
    st.fly = (Array.isArray(p.fl) ? p.fl : []).map(([by, to, t, T]) => ({ by, to, t: +t || 0, T: +T || FLY_S }));
  }
  function unpack(p) {
    const st = { n: p.n | 0, t: +p.t || 0, items: [], nid: 0, hooks: {}, tugs: [], fly: [] };
    st.items = (Array.isArray(p.it) ? p.it : []).map(itemOf);
    st.rush = +p.ru > 0 ? st.t + +p.ru : 0;
    unpackHooks(st, p.h);
    unpackTugs(st, p);
    Object.values(st.hooks).forEach(h => (h.ph = h.oph));
    return st;
  }
  function applyTick(st, p) {
    st.n = p.n | 0;
    unpackHooks(st, p.h);
    (Array.isArray(p.mv) ? p.mv : []).forEach(([i, x, y, by]) => {
      const o = itemById(st, i);
      if (!o) return;
      o.tx = +x;
      o.ty = +y;
      o.by = by || '';
    });
    unpackTugs(st, p);
  }

  root.MINE = { MAPS, W, H, PY, GROUND, AMP, spanOf, CROWD, tugIds, LODE_HP, RUSH_S, event, applyEvent, addItems, OMEGA, SLOW, omegaOf, V_OUT, ROPE0, KINDS, BOTTOM, TUG_S, create, drop, tap, tnt, step, bot, leave, pack, packTick, unpack, applyTick, removeItem, angleOf, tipOf, valueOf, itemById, holders };
})(typeof window !== 'undefined' ? window : globalThis);

// Heart Parade: the rules, with no DOM and no network, so the owner's browser and Node tests
// run the same code. The school has FLOORS long hallways, side on, joined by stairwells at
// both ends. Everyone stands on a floor at an x; going up or down the stairs takes TRANSIT_MS.
//
//   const R = HP_RULES
//   const st = R.create({ seed, girls: [{ id, fl, x, kind }], boys: n, lobby })
//   const ev = R.step(st, dt, { pos: { id: { fl, x, f, tr } }, hold: { id: bool }, taps: { id: n } })
//   ev: [{ k: 'charm' | 'steal' | 'duel' | 'duelEnd' | 'dizzy' | 'pick' | 'item' | 'hot' | 'free', ... }]
//
// kind: 'p' a person (position comes from their browser), 'bot' a rival run here, 'hot' a hot
// girl: she turns up now and then when someone is charming a hot boy, and tries to win him.
// A boy who follows someone has no position here: each browser draws the line from its own
// record of where the leader walked.
(function (root) {
  const LEN = 48; // hallway length, units
  const FLOORS = 3;
  const END = 3.2; // the stairwell zone at each end
  const XMIN = 1;
  const XMAX = LEN - 1;
  const TRANSIT_MS = 1000;
  const RANGE = 5.5; // beam reach
  const BEHIND = 2.5; // a target behind you counts as this much further away
  const SLACK = 1; // extra reach for people: their position reaches the owner a little late
  const TIERS = [
    { t: 1.2, pts: 1 },
    { t: 2.2, pts: 2 },
    { t: 3.5, pts: 3 },
  ];
  const STEAL_S = 1.6;
  const DECAY = 1.5; // progress lost per second without the beam
  const DRAIN = 25; // energy per second while the beam is on someone
  const REGEN = 15;
  const DIZZY_MS = 2000;
  const DUEL_MS = 3000;
  const DUEL_TAKE = 2; // boys a face-off winner takes
  const SAFE_MS = 3000; // a boy who just changed hands cannot be taken
  const TAP_RATE = 20; // most taps a second that count
  const CONTEST_P = 0.15; // two girls past this on one free boy start a duel
  const SPEED = 3.6; // people
  const BOT_SPEED = 2.5;
  const BOT_CHARM = 0.6; // bots fill hearts this much slower than people
  const HOT_SPEED = 4.4;
  const BOY_SPEED = 1.1;
  const HOT_CHANCE = 0.45; // a hot girl turns up for this share of hot-boy charms
  const HOT_MAX = 2;
  const HOT_LEAVE_MS = 12000; // a hot girl with nobody to chase goes away after this
  const ITEM_EVERY = 11000;
  const ITEM_FIRST = 7000;
  const MAX_ITEMS = 2;
  const MAX_BOYS = 60; // in the school at once
  const START_BOYS = 21;
  const PER_FLOOR = 7; // free boys on one floor at most, so a hallway never gets crowded
  const GAP = 1.4; // a walking boy turns back rather than bump into the next one
  const LOOKS = 960; // boy looks (PARADE.LOOKS)
  const NEW_BOY_MS = 2000; // a new boy walks in this often while free boys are few

  function rng(seed) {
    let a = seed >>> 0 || 1;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const clampX = x => Math.max(XMIN, Math.min(XMAX, x));
  const endOf = x => (x < LEN / 2 ? 'L' : 'R');
  const atEnd = x => x <= END || x >= LEN - END;
  const canGo = (fl, dir) => fl + dir >= 0 && fl + dir < FLOORS;

  // ---------------------------------------------------------------- the stairs
  // Where someone is while using the stairs: u runs 0..1. The first half is on the floor they
  // leave, the second half on the floor they reach. y is how far above (−) or below (+) the
  // floor line their feet are. The up flight climbs toward the outer wall; the way down is an
  // opening in the floor near the end. Mirrored at the left end.
  function stairPos(fl, dir, end, u) {
    const m = x => (end === 'R' ? x : LEN - x);
    if (u < 0.5) {
      const k = u / 0.5;
      if (dir > 0) return { fl, x: m(LEN - 3.4 + 2.8 * k), y: -5 * k };
      return { fl, x: m(LEN - 2.0 - 0.4 * k), y: 1.6 * k };
    }
    const k = (u - 0.5) / 0.5;
    const to = fl + dir;
    if (dir > 0) return { fl: to, x: m(LEN - 1.6 - 1.2 * k), y: 1.6 * (1 - k) };
    return { fl: to, x: m(LEN - 0.6 - 2.8 * k), y: -5 * (1 - k) };
  }

  // ---------------------------------------------------------------- state
  function newGirl(id, fl, x, kind) {
    return { id, kind: kind || 'p', fl, x: clampX(x), y: 0, f: 'r', m: false, tr: null, en: 100, dz: 0, hold: false, tg: '', pk: '', p: 0, duel: null, taps: 0, tapK: 0, tapAcc: 0, think: 0, goal: null, rest: false, prey: -1, idle: 0, rolled: '' };
  }
  function create(o) {
    const seed = o.seed | 0;
    const st = {
      rand: rng((seed || 7) * 31 + 5),
      lobby: !!o.lobby,
      now: 0,
      girls: {},
      order: [],
      boys: [],
      lines: {},
      duels: [],
      items: [],
      itemAt: ITEM_FIRST,
      boyAt: NEW_BOY_MS,
      minFree: o.lobby ? 4 : Math.min(PER_FLOOR * FLOORS, 9 + 3 * (o.girls || []).length),
      hotN: 0,
      stats: {},
    };
    (o.girls || []).forEach(g => addGirl(st, g.id, g.fl | 0, g.x, g.kind));
    const n = Math.min(START_BOYS, o.boys | 0);
    const hot = o.lobby ? 0 : Math.max(1, Math.round(n * 0.12));
    // spread evenly: the same number on each floor, in equal slots along the hallway
    const per = [0, 0, 0];
    for (let i = 0; i < n; i++) per[o.lobby ? 0 : i % FLOORS]++;
    const seat = [0, 0, 0];
    for (let i = 0; i < n; i++) {
      const tier = o.lobby ? 0 : i < hot ? 2 : st.rand() < 0.36 ? 1 : 0;
      const fl = o.lobby ? 0 : i % FLOORS;
      const slot = (LEN - 10) / per[fl];
      const x = 5 + slot * (seat[fl]++ + 0.5) + (st.rand() - 0.5) * slot * 0.4;
      st.boys.push(newBoy(fl, x, tier, st));
    }
    return st;
  }
  function newBoy(fl, x, tier, st) {
    return { fl, x, y: 0, f: st.rand() < 0.5 ? 'l' : 'r', dir: st.rand() < 0.5 ? -1 : 1, tier, look: Math.floor(st.rand() * LOOKS), o: '', safe: 0, wait: st.rand() * 1500, tr: null, m: false };
  }
  // free boys on a floor, those on the stairs into it included
  const freeOn = (st, fl) => st.boys.filter(b => !b.o && (b.tr ? b.fl + b.tr.dir : b.fl) === fl).length;
  // while free boys are few, a new one walks in down (or up) the stairs
  function boyArrives(st, ev) {
    if (st.now < st.boyAt) return;
    st.boyAt = st.now + NEW_BOY_MS;
    const free = st.boys.filter(b => !b.o).length;
    if (free >= st.minFree || st.boys.length >= MAX_BOYS) return;
    // he comes in on the floor with the fewest free boys
    const free1 = [0, 1, 2].map(f => freeOn(st, f) + st.rand() * 0.5);
    const fl = st.lobby ? 0 : free1.indexOf(Math.min(...free1));
    if (!st.lobby && freeOn(st, fl) >= PER_FLOOR) return;
    const end = st.rand() < 0.5 ? 'L' : 'R';
    const dir = canGo(fl, -1) && (!canGo(fl, 1) || st.rand() < 0.5) ? 1 : -1; // up from below, or down from above
    const r = st.rand();
    const tier = st.lobby ? 0 : r < 0.12 ? 2 : r < 0.45 ? 1 : 0;
    const boy = newBoy(fl - dir, end === 'R' ? LEN - 2.2 : 2.2, tier, st);
    boy.tr = { dir, end, u: 0.5 };
    boy.wait = 0;
    boy.dir = end === 'R' ? -1 : 1;
    st.boys.push(boy);
    ev.push({ k: 'boy', b: st.boys.length - 1, fl });
  }
  function addGirl(st, id, fl, x, kind) {
    if (st.girls[id]) return;
    st.girls[id] = newGirl(id, fl, x, kind);
    st.order.push(id);
    st.lines[id] = [];
    st.stats[id] = st.stats[id] || [0, 0, 0, 0, 0]; // charmed, stolen, duels won, best score, hot boys
  }
  function removeGirl(st, id) {
    const g = st.girls[id];
    if (!g) return [];
    const ev = [];
    if (g.duel) endDuel(st, g.duel, null, ev);
    freeLine(st, id, ev);
    delete st.girls[id];
    delete st.lines[id];
    st.order = st.order.filter(q => q !== id);
    // nobody keeps beaming at someone who is gone
    Object.values(st.girls).forEach(h => {
      if (h.pk === `g${id}`) {
        h.pk = '';
        h.p = 0;
        h.tg = '';
      }
    });
    return ev;
  }
  // every boy in id's line goes free round where she stands
  function freeLine(st, id, ev) {
    const g = st.girls[id];
    const line = st.lines[id] || [];
    if (!g || !line.length) return;
    const fl = g.tr ? stairPos(g.fl, g.tr.dir, g.tr.end, g.tr.u).fl : g.fl;
    line.forEach((b, n) => {
      const boy = st.boys[b];
      boy.o = '';
      boy.fl = fl;
      boy.x = clampX(g.x + (n % 2 ? 1 : -1) * (0.9 + Math.floor(n / 2) * 0.9));
      boy.y = 0;
      boy.tr = null;
      boy.wait = 600 + st.rand() * 900;
      boy.safe = 0;
    });
    ev.push({ k: 'free', g: id, n: line.length });
    st.lines[id] = [];
  }
  const score = (st, id) => (st.lines[id] || []).reduce((a, b) => a + TIERS[st.boys[b].tier].pts, 0);

  // ---------------------------------------------------------------- targets
  const busy = e => !!e.tr;
  // distance along the hallway, or Infinity when not on the same floor
  function dist(a, b) {
    if (busy(a) || busy(b) || a.fl !== b.fl) return Infinity;
    return Math.abs(a.x - b.x);
  }
  const inDuel = (st, b) => st.duels.some(d => d.boy === b);
  function targetOf(st, key) {
    if (!key) return null;
    if (key[0] === 'b') {
      const b = +key.slice(1);
      const boy = st.boys[b];
      return boy && !boy.o && !busy(boy) && !inDuel(st, b) ? boy : null;
    }
    const h = st.girls[key.slice(1)];
    if (!h || h.duel || busy(h)) return null;
    const line = st.lines[h.id];
    if (!line.length || st.boys[line[line.length - 1]].safe > st.now) return null;
    return h;
  }
  const reach = g => RANGE + (g.kind === 'p' ? SLACK : 0);
  // people aim the way they face: someone behind counts as a little further away
  const aim = (g, t, d) => (g.kind === 'p' && (t.x < g.x ? 'l' : 'r') !== g.f ? d + BEHIND : d);
  // the beam sticks to its target while it stays in reach, else takes the nearest one
  function pickTarget(st, g) {
    const ok = (k, t) => {
      if (!t || t === g) return false;
      // a hot girl only wants hot boys (or one taken from her prey's new owner, never)
      if (g.kind === 'hot') return k[0] === 'b' && t.tier === 2;
      return true;
    };
    const keep = targetOf(st, g.pk);
    if (keep && ok(g.pk, keep) && dist(g, keep) <= reach(g)) return g.pk;
    let best = '';
    let bd = Infinity;
    st.boys.forEach((boy, i) => {
      const k = `b${i}`;
      if (!ok(k, targetOf(st, k))) return;
      const d = dist(g, boy);
      if (d <= reach(g) && aim(g, boy, d) < bd) {
        bd = aim(g, boy, d);
        best = k;
      }
    });
    // bots go for a free boy in reach before a rival
    if (g.kind === 'bot' && best) return best;
    if (g.kind !== 'hot')
      st.order.forEach(id => {
        if (id === g.id) return;
        const k = `g${id}`;
        const h = targetOf(st, k);
        if (!ok(k, h)) return;
        const d = dist(g, h);
        if (d <= reach(g) && aim(g, h, d) < bd) {
          bd = aim(g, h, d);
          best = k;
        }
      });
    return best;
  }

  // ---------------------------------------------------------------- duels
  function startDuel(st, a, b, boy, ev) {
    const d = { a: a.id, b: b.id, boy, ta: 0, tb: 0, t0: st.now, until: st.now + DUEL_MS };
    st.duels.push(d);
    [a, b].forEach(g => {
      g.duel = d;
      g.tg = '';
      g.pk = '';
      g.p = 0;
      g.taps = 0;
      g.tapAcc = 0;
      g.tapK = g.kind === 'hot' ? 5.5 + st.rand() * 2 : 3 + st.rand() * 2; // how fast a bot taps
      g.m = false;
    });
    ev.push({ k: 'duel', a: a.id, b: b.id, boy });
  }
  function endDuel(st, d, winner, ev) {
    st.duels = st.duels.filter(q => q !== d);
    const ga = st.girls[d.a];
    const gb = st.girls[d.b];
    if (ga) ga.duel = null;
    if (gb) gb.duel = null;
    if (!winner || !st.girls[winner]) {
      ev.push({ k: 'duelEnd', a: d.a, b: d.b, w: '', ta: d.ta, tb: d.tb, boy: d.boy, n: 0 });
      return;
    }
    const loser = winner === d.a ? d.b : d.a;
    let n = 0;
    if (d.boy != null) {
      const boy = st.boys[d.boy];
      if (boy && !boy.o) {
        give(st, d.boy, winner);
        st.stats[winner][0]++;
        if (boy.tier === 2) st.stats[winner][4]++;
        n = 1;
      }
    } else if (st.lines[loser]) {
      for (let k = 0; k < DUEL_TAKE && st.lines[loser].length; k++) {
        const b = st.lines[loser].pop();
        give(st, b, winner);
        st.stats[winner][1]++;
        n++;
      }
      if (!n && st.girls[loser]) st.girls[loser].dz = st.now + DIZZY_MS * 0.75;
    }
    st.stats[winner][2]++;
    ev.push({ k: 'duelEnd', a: d.a, b: d.b, w: winner, ta: d.ta, tb: d.tb, boy: d.boy, n });
  }
  function give(st, b, id) {
    const boy = st.boys[b];
    boy.o = id;
    boy.safe = st.now + SAFE_MS;
    boy.tr = null;
    st.lines[id].push(b);
  }

  // ---------------------------------------------------------------- walking (bots, hot girls, boys)
  // move e toward x on its floor; returns true when there
  function walkTo(e, x, v, dt) {
    const dx = clampX(x) - e.x;
    const s = v * dt;
    if (Math.abs(dx) <= s) {
      e.x = clampX(x);
      e.m = false;
      return true;
    }
    e.x += Math.sign(dx) * s;
    e.f = dx < 0 ? 'l' : 'r';
    e.m = true;
    return false;
  }
  function startStairs(e, dir) {
    if (!canGo(e.fl, dir)) return false;
    e.tr = { dir, end: endOf(e.x), u: 0 };
    e.m = true;
    return true;
  }
  // advance a stairs trip; returns true on the step it finishes
  function stairStep(e, dt) {
    const t = e.tr;
    t.u = Math.min(1, t.u + (dt * 1000) / TRANSIT_MS);
    const p = stairPos(e.fl, t.dir, t.end, t.u);
    e.x = p.x;
    e.y = p.y;
    e.f = (t.u < 0.5) === (t.dir > 0) ? (t.end === 'R' ? 'r' : 'l') : t.end === 'R' ? 'l' : 'r';
    if (t.u < 1) return false;
    e.fl = p.fl;
    e.y = 0;
    e.tr = null;
    return true;
  }
  // head for (fl, x) anywhere in the school, through the stairwells; true when there
  function travel(e, fl, x, v, dt) {
    if (e.tr) {
      stairStep(e, dt);
      return false;
    }
    if (e.fl === fl) return walkTo(e, x, v, dt);
    // the nearer end, counting where the goal is on the other floor too
    const left = e.x + x;
    const right = LEN - e.x + (LEN - x);
    const ex = left <= right ? 2.2 : LEN - 2.2;
    if (walkTo(e, ex, v, dt)) startStairs(e, Math.sign(fl - e.fl));
    return false;
  }
  const cost = (a, fl, x) => (a.fl === fl ? Math.abs(a.x - x) : Math.min(a.x + x, LEN * 2 - a.x - x) + Math.abs(a.fl - fl) * 6);

  // ---------------------------------------------------------------- bots
  function tapBot(st, g, dt) {
    g.tapAcc += g.tapK * dt * (0.7 + st.rand() * 0.6);
    const n = Math.floor(g.tapAcc);
    g.tapAcc -= n;
    g.taps += n;
  }
  function botThink(st, g, dt) {
    if (g.duel) return tapBot(st, g, dt);
    if (g.en < 30) g.rest = true;
    else if (g.en > 80) g.rest = false;
    // a short break after each boy, so people can keep up
    if (st.now < (g.nap || 0)) {
      g.hold = false;
      g.m = false;
      return;
    }
    g.think -= dt;
    if (g.think <= 0) {
      g.think = 1 + st.rand() * 0.8;
      g.goal = botGoal(st, g);
    }
    const here = g.tr ? '' : pickTarget(st, g);
    g.hold = !g.rest && st.now >= g.dz && !!here;
    if (g.hold) {
      g.m = false;
      return;
    }
    if (g.goal) travel(g, g.goal[0], g.goal[1], BOT_SPEED, dt);
    else if (g.tr) stairStep(g, dt);
    else g.m = false;
  }
  function botGoal(st, g) {
    if (g.en < 55 && st.items.length) {
      const it = st.items.slice().sort((p, q) => cost(g, p.fl, p.x) - cost(g, q.fl, q.x))[0];
      if (cost(g, it.fl, it.x) < 20) return [it.fl, it.x];
    }
    if (g.rest) {
      // keep away from everyone while the energy comes back
      return [g.fl, g.x < LEN / 2 ? LEN - 6 - st.rand() * 8 : 6 + st.rand() * 8];
    }
    let best = null;
    let bv = 0;
    st.boys.forEach((boy, i) => {
      if (boy.o || boy.tr || inDuel(st, i)) return;
      const v = TIERS[boy.tier].pts / (cost(g, boy.fl, boy.x) + 4) + st.rand() * 0.02;
      if (v > bv) {
        bv = v;
        best = [boy.fl, boy.x];
      }
    });
    // a rival with a long line nearby is worth a try
    st.order.forEach(id => {
      const h = st.girls[id];
      if (id === g.id || h.duel || h.tr) return;
      const n = score(st, id);
      if (n < 4) return;
      const v = (n * 0.2) / (cost(g, h.fl, h.x) + 4);
      if (v > bv) {
        bv = v;
        best = [h.fl, h.x];
      }
    });
    return best;
  }
  // a hot girl runs to her hot boy and charms him; with nobody to chase she wanders, and
  // leaves through the stairs if she has no boys of her own
  function hotThink(st, g, dt) {
    if (g.duel) return tapBot(st, g, dt);
    if (g.tr) {
      g.hold = false;
      stairStep(g, dt);
      if (!g.tr && g.leaving) g.gone = true;
      return;
    }
    const prey = g.prey >= 0 ? st.boys[g.prey] : null;
    if (prey && (prey.o || prey.tier !== 2)) g.prey = -1;
    const here = pickTarget(st, g);
    g.hold = !!here && st.now >= g.dz;
    if (g.hold) {
      g.m = false;
      g.idle = 0;
      return;
    }
    if (g.prey >= 0) {
      const b = st.boys[g.prey];
      if (!b.tr) travel(g, b.fl, b.x + (b.x > g.x ? -2.4 : 2.4), HOT_SPEED, dt);
      g.idle = 0;
      return;
    }
    g.idle += dt * 1000;
    if (g.idle > HOT_LEAVE_MS && !st.lines[g.id].length) {
      const ex = g.x < LEN / 2 ? 2.2 : LEN - 2.2;
      if (walkTo(g, ex, BOT_SPEED, dt)) {
        g.leaving = true;
        // leave by whichever flight exists from here
        if (!startStairs(g, canGo(g.fl, 1) ? 1 : -1)) g.gone = true;
      }
      return;
    }
    // stroll
    if (!g.goal || walkTo(g, g.goal[1], 1.6, dt)) g.goal = [g.fl, 6 + st.rand() * (LEN - 12)];
  }
  function spawnHot(st, b, ev) {
    const boy = st.boys[b];
    const id = `hot${++st.hotN}`;
    const end = Math.abs(boy.x - 2) < Math.abs(boy.x - (LEN - 2)) ? 'L' : 'R';
    // she arrives by the stairs: down from above if there is a floor above, else up from below
    const dir = canGo(boy.fl, -1) && (!canGo(boy.fl, 1) || st.rand() < 0.5) ? 1 : -1;
    addGirl(st, id, boy.fl - dir, end === 'R' ? LEN - 2.2 : 2.2, 'hot');
    const g = st.girls[id];
    g.tr = { dir, end, u: 0.5 };
    g.prey = b;
    g.en = 100;
    ev.push({ k: 'hot', g: id, b, fl: boy.fl });
  }

  // ---------------------------------------------------------------- free boys wander
  function boyStep(st, boy, i, dt) {
    if (boy.o) return;
    if (boy.tr) {
      stairStep(boy, dt);
      return;
    }
    if (inDuel(st, i)) {
      boy.m = false;
      return;
    }
    // a boy someone is charming stops and looks at her
    const key = `b${i}`;
    const fan = st.order.map(id => st.girls[id]).find(g => g.pk === key && g.p > 0);
    if (fan) {
      boy.f = fan.x < boy.x ? 'l' : 'r';
      boy.m = false;
      return;
    }
    if (boy.wait > 0) {
      boy.wait -= dt * 1000;
      boy.m = false;
      return;
    }
    // the next free boy ahead too close: turn back
    const ahead = st.boys.some(o => o !== boy && !o.o && !o.tr && o.fl === boy.fl && (o.x - boy.x) * boy.dir > 0 && Math.abs(o.x - boy.x) < GAP);
    if (ahead) {
      boy.dir = -boy.dir;
      boy.wait = 300 + st.rand() * 700;
      boy.m = false;
      return;
    }
    boy.x += boy.dir * BOY_SPEED * dt;
    boy.f = boy.dir < 0 ? 'l' : 'r';
    boy.m = true;
    if (st.rand() < dt * 0.25) boy.wait = 500 + st.rand() * 2000;
    if (boy.x <= 2.4 || boy.x >= LEN - 2.4) {
      boy.x = Math.max(2.4, Math.min(LEN - 2.4, boy.x));
      // he only changes floor toward a quieter one, so the floors stay even
      const here = freeOn(st, boy.fl);
      const dirs = [1, -1].filter(d => canGo(boy.fl, d) && freeOn(st, boy.fl + d) < here - 1 + (st.rand() < 0.3 ? 1 : 0));
      if (!st.lobby && dirs.length && st.rand() < 0.5) startStairs(boy, dirs[Math.floor(st.rand() * dirs.length)]);
      boy.dir = boy.x < LEN / 2 ? 1 : -1;
    }
  }

  // ---------------------------------------------------------------- chocolate
  function itemStep(st, ev) {
    if (!st.lobby && st.now >= st.itemAt) {
      st.itemAt = st.now + ITEM_EVERY;
      if (st.items.length < MAX_ITEMS) {
        for (let t = 0; t < 30; t++) {
          const fl = Math.floor(st.rand() * FLOORS);
          const x = Math.round((5 + st.rand() * (LEN - 10)) * 2) / 2;
          if (st.items.some(it => it.fl === fl && Math.abs(it.x - x) < 6)) continue;
          if (st.order.some(id => dist(st.girls[id], { fl, x, tr: null }) < 4)) continue;
          st.items.push({ fl, x, id: Math.floor(st.rand() * 1e9) });
          ev.push({ k: 'item' });
          break;
        }
      }
    }
    st.items = st.items.filter(it => {
      const g = st.order.map(id => st.girls[id]).find(q => q.kind !== 'hot' && !q.duel && dist(q, { fl: it.fl, x: it.x, tr: null }) < 0.7);
      if (!g) return true;
      g.en = 100;
      g.dz = 0;
      g.rest = false;
      ev.push({ k: 'pick', g: g.id });
      return false;
    });
  }

  // ---------------------------------------------------------------- one step
  function step(st, dt, input = {}) {
    dt = Math.max(0, Math.min(0.1, dt));
    st.now += dt * 1000;
    const ev = [];
    const pos = input.pos || {};
    const hold = input.hold || {};
    const taps = input.taps || {};
    st.order.slice().forEach(id => {
      const g = st.girls[id];
      if (g.kind === 'bot') return botThink(st, g, dt);
      if (g.kind === 'hot') return hotThink(st, g, dt);
      const p = pos[id];
      if (p && Number.isFinite(p.x) && !g.duel) {
        const fl = p.fl | 0;
        if (fl >= 0 && fl < FLOORS) g.fl = fl;
        g.x = Math.max(0, Math.min(LEN, +p.x));
        g.y = Number.isFinite(p.y) ? +p.y : 0;
        g.tr = p.tr ? { dir: 0, end: endOf(g.x), u: 0 } : null;
        if (p.f === 'l' || p.f === 'r') g.f = p.f;
      }
      g.hold = !!hold[id];
      if (g.duel && taps[id]) g.taps += Math.max(0, Math.min(10, taps[id] | 0));
    });
    // hot girls who walked off go away
    st.order.filter(id => st.girls[id].gone).forEach(id => removeGirl(st, id));

    // beams, energy, progress
    st.order.forEach(id => {
      const g = st.girls[id];
      if (g.duel) {
        g.tg = '';
        return;
      }
      const dizzy = g.dz > st.now;
      const tg = g.hold && !dizzy && !g.tr ? pickTarget(st, g) : '';
      g.tg = tg;
      if (tg) {
        if (tg !== g.pk) {
          g.pk = tg;
          g.p = 0;
        }
        if (g.kind !== 'hot') g.en -= DRAIN * dt;
        const t = targetOf(st, tg);
        if (t) g.f = t.x < g.x ? 'l' : 'r';
        if (g.en <= 0) {
          g.en = 0;
          g.dz = st.now + DIZZY_MS;
          g.tg = '';
          g.pk = '';
          g.p = 0;
          ev.push({ k: 'dizzy', g: id });
          return;
        }
        g.p += (dt / (tg[0] === 'b' ? TIERS[st.boys[+tg.slice(1)].tier].t : STEAL_S)) * (g.kind === 'bot' ? BOT_CHARM : 1);
      } else {
        g.en = Math.min(100, g.en + REGEN * dt);
        g.p = Math.max(0, g.p - DECAY * dt);
        if (!g.p) g.pk = '';
      }
    });

    // someone charming a hot boy: now and then a hot girl comes running
    if (!st.lobby)
      st.order.forEach(id => {
        const g = st.girls[id];
        if (g.kind === 'hot' || !g.tg || g.tg[0] !== 'b' || g.p < 0.2 || g.rolled === g.tg) return;
        const b = +g.tg.slice(1);
        if (st.boys[b].tier !== 2) return;
        g.rolled = g.tg;
        const hots = st.order.filter(q => st.girls[q].kind === 'hot');
        if (hots.length >= HOT_MAX || hots.some(q => st.girls[q].prey === b)) return;
        if (st.rand() < HOT_CHANCE) spawnHot(st, b, ev);
      });

    // two beams on each other, or on one free boy: a duel
    for (let i = 0; i < st.order.length; i++)
      for (let j = i + 1; j < st.order.length; j++) {
        const a = st.girls[st.order[i]];
        const b = st.girls[st.order[j]];
        if (a.duel || b.duel || !a.tg || !b.tg) continue;
        if (a.tg === `g${b.id}` && b.tg === `g${a.id}`) startDuel(st, a, b, null, ev);
        else if (a.tg === b.tg && a.tg[0] === 'b' && a.p > CONTEST_P && b.p > CONTEST_P) startDuel(st, a, b, +a.tg.slice(1), ev);
      }

    // full hearts
    st.order.forEach(id => {
      const g = st.girls[id];
      if (g.duel || !g.tg || g.p < 1) return;
      const tg = g.tg;
      g.p = 0;
      g.pk = '';
      if (g.kind === 'bot') g.nap = st.now + 1500 + st.rand() * 1500;
      if (!targetOf(st, tg)) return;
      if (tg[0] === 'b') {
        const b = +tg.slice(1);
        give(st, b, id);
        st.stats[id][0]++;
        if (st.boys[b].tier === 2) st.stats[id][4]++;
        ev.push({ k: 'charm', g: id, b });
        st.order.forEach(q => q !== id && st.girls[q].pk === tg && ((st.girls[q].pk = ''), (st.girls[q].p = 0)));
      } else {
        const v = tg.slice(1);
        const b = st.lines[v].pop();
        give(st, b, id);
        st.stats[id][1]++;
        ev.push({ k: 'steal', g: id, v, b });
      }
    });

    // duels: count taps (no faster than TAP_RATE a second), settle when time is up
    st.duels.slice().forEach(d => {
      const ga = st.girls[d.a];
      const gb = st.girls[d.b];
      const cap = Math.ceil(((st.now - d.t0) / 1000) * TAP_RATE) + 2;
      if (ga) d.ta = Math.min(cap, ga.taps);
      if (gb) d.tb = Math.min(cap, gb.taps);
      if (st.now < d.until) return;
      const w = d.ta > d.tb ? d.a : d.tb > d.ta ? d.b : '';
      endDuel(st, d, w, ev);
    });

    st.boys.forEach((boy, i) => boyStep(st, boy, i, dt));
    boyArrives(st, ev);
    itemStep(st, ev);
    st.order.forEach(id => {
      const s = st.stats[id];
      s[3] = Math.max(s[3], score(st, id));
    });
    return ev;
  }

  // ---------------------------------------------------------------- results
  // most points first; a tie goes to the longer line, then to whoever charmed more
  function ranking(st, ids) {
    const list = (ids || st.order).filter(id => !st.girls[id] || st.girls[id].kind !== 'hot');
    return list.slice().sort((a, b) => score(st, b) - score(st, a) || (st.lines[b] || []).length - (st.lines[a] || []).length || (st.stats[b] || [0])[0] - (st.stats[a] || [0])[0]);
  }
  // a quick self-check for tests: every boy is free or in exactly one line, and inside the school
  function check(st) {
    const seen = new Map();
    Object.entries(st.lines).forEach(([id, line]) =>
      line.forEach(b => {
        if (seen.has(b)) throw new Error(`boy ${b} in two lines`);
        seen.set(b, id);
        if (st.boys[b].o !== id) throw new Error(`boy ${b} owner mismatch`);
      })
    );
    st.boys.forEach((boy, b) => {
      if (boy.o && seen.get(b) !== boy.o) throw new Error(`boy ${b} follows ${boy.o} but is not in the line`);
      if (!boy.o && (!Number.isFinite(boy.x) || boy.x < 0 || boy.x > LEN || boy.fl < 0 || boy.fl >= FLOORS)) throw new Error(`boy ${b} out of the school`);
    });
    Object.values(st.girls).forEach(g => {
      if (!Number.isFinite(g.x) || g.fl < 0 || g.fl >= FLOORS) throw new Error(`girl ${g.id} out of the school`);
    });
    return true;
  }

  const api = {
    LEN,
    FLOORS,
    END,
    XMIN,
    XMAX,
    TRANSIT_MS,
    RANGE,
    SLACK,
    TIERS,
    STEAL_S,
    DUEL_MS,
    DIZZY_MS,
    SAFE_MS,
    SPEED,
    MAX_BOYS,
    LOOKS,
    rng,
    stairPos,
    atEnd,
    canGo,
    endOf,
    create,
    addGirl,
    removeGirl,
    step,
    pickTarget,
    targetOf,
    score,
    ranking,
    check,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HP_RULES = api;
})(typeof window !== 'undefined' ? window : globalThis);

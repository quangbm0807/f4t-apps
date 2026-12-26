// Pixel Snake: the board rules, with no DOM and no network, so Node can test them.
//   create(ids, rand)          a new round: snakes spread round the board, heads to the middle
//   step(state, inputs, rand)  one tick; inputs = { id: { dir, boost } }; returns what happened
//   botDir(state, id, rand, opts)  a direction for a bot (opts: { cap, perfect })
//   pack(state) / unpack(obj)  the whole board for the network
// The browser gets window.SNAKE_BOARD; Node gets module.exports.
(function (root) {
  const W = 32;
  const H = 24;
  const DIRS = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] };
  const OPP = { u: 'd', d: 'u', l: 'r', r: 'l' };
  const START_LEN = 4;
  const BOOST_MIN = 6; // shortest snake that can boost
  const wall = (x, y) => x <= 0 || y <= 0 || x >= W - 1 || y >= H - 1;
  const key = (x, y) => y * W + x;

  // Spots round an ellipse; each head points along the axis that leads to the middle and the
  // body trails outward, so no two bodies cross.
  function spawns(n) {
    const out = [];
    const cx = (W - 1) / 2;
    const cy = (H - 1) / 2;
    for (let k = 0; k < n; k++) {
      const a = (Math.PI * 2 * k) / n + Math.PI / 4;
      const x = Math.round(cx + Math.cos(a) * 11);
      const y = Math.round(cy + Math.sin(a) * 7);
      const dx = cx - x;
      const dy = cy - y;
      const dir = Math.abs(dx) / 11 > Math.abs(dy) / 7 ? (dx > 0 ? 'r' : 'l') : dy > 0 ? 'd' : 'u';
      out.push({ x, y, dir });
    }
    return out;
  }

  // at: optional spots [{ x, y, dir }] instead of the usual ring
  function create(ids, rand = Math.random, at = null) {
    const s = { n: 0, snakes: {}, food: [] };
    (at || spawns(ids.length)).forEach((sp, k) => {
      const [dx, dy] = DIRS[sp.dir];
      const body = [];
      for (let i = 0; i < START_LEN; i++) body.push([sp.x - dx * i, sp.y - dy * i]);
      s.snakes[ids[k]] = { body, dir: sp.dir, alive: true, grow: 0, boost: false, bt: 0 };
    });
    fillFood(s, rand);
    return s;
  }

  const foodTarget = s => Object.keys(s.snakes).length + 2;
  function occupied(s) {
    const m = new Set();
    Object.values(s.snakes).forEach(sn => sn.alive && sn.body.forEach(([x, y]) => m.add(key(x, y))));
    return m;
  }
  function fillFood(s, rand) {
    const occ = occupied(s);
    s.food.forEach(([x, y]) => occ.add(key(x, y)));
    let tries = 0;
    while (s.food.length < foodTarget(s) && tries++ < 400) {
      const x = 1 + Math.floor(rand() * (W - 2));
      const y = 1 + Math.floor(rand() * (H - 2));
      if (occ.has(key(x, y))) continue;
      occ.add(key(x, y));
      s.food.push([x, y]);
    }
  }
  function addFood(s, x, y) {
    if (wall(x, y) || s.food.some(f => f[0] === x && f[1] === y)) return;
    s.food.push([x, y]);
  }

  // Move some snakes one cell, then sort out who ate and who crashed.
  function move(s, ids, ev) {
    const heads = {};
    ids.forEach(id => {
      const sn = s.snakes[id];
      const [dx, dy] = DIRS[sn.dir];
      const [hx, hy] = sn.body[0];
      heads[id] = [hx + dx, hy + dy];
    });
    ids.forEach(id => {
      const sn = s.snakes[id];
      const [x, y] = heads[id];
      const f = s.food.findIndex(q => q[0] === x && q[1] === y);
      if (f >= 0) {
        s.food.splice(f, 1);
        sn.grow++;
        ev.ate.push(id);
      }
      sn.body.unshift([x, y]);
      if (sn.grow > 0) sn.grow--;
      else sn.body.pop();
      (ev.heads[id] = ev.heads[id] || []).push([x, y]);
    });
    // what each cell holds now: bodies (and the heads of snakes that did not move) block
    const block = new Map();
    const headAt = new Map();
    Object.entries(s.snakes).forEach(([id, sn]) => {
      if (!sn.alive) return;
      sn.body.forEach(([x, y], i) => {
        const k = key(x, y);
        if (i === 0 && heads[id]) headAt.set(k, (headAt.get(k) || 0) + 1);
        else block.set(k, (block.get(k) || 0) + 1);
      });
    });
    const dead = ids.filter(id => {
      const [x, y] = heads[id];
      const k = key(x, y);
      return wall(x, y) || block.has(k) || headAt.get(k) > 1;
    });
    dead.forEach(id => kill(s, id, ev));
  }
  // a crashed snake falls apart into food: one piece for every two cells
  function kill(s, id, ev) {
    const sn = s.snakes[id];
    if (!sn || !sn.alive) return;
    sn.alive = false;
    sn.len = sn.body.length;
    sn.body.forEach(([x, y], i) => i % 2 === 1 && addFood(s, x, y));
    ev.died.push(id);
  }

  function step(s, inputs = {}, rand = Math.random, opts = {}) {
    const ev = { died: [], ate: [], heads: {} };
    const live = Object.keys(s.snakes).filter(id => s.snakes[id].alive);
    live.forEach(id => {
      const sn = s.snakes[id];
      const inp = inputs[id] || {};
      if (DIRS[inp.dir] && inp.dir !== OPP[sn.dir]) sn.dir = inp.dir;
      sn.boost = !!inp.boost && sn.body.length >= BOOST_MIN;
    });
    // boosting snakes move twice a tick: first on their own, then with everyone
    const fast = live.filter(id => s.snakes[id].boost);
    if (fast.length) move(s, fast, ev);
    move(
      s,
      live.filter(id => s.snakes[id].alive),
      ev
    );
    // boosting costs a cell about every second (opts.every ticks), dropped as food
    const every = opts.every || 8;
    fast.forEach(id => {
      const sn = s.snakes[id];
      if (!sn.alive) return;
      sn.bt++;
      if (sn.bt >= every && sn.body.length > BOOST_MIN - 1) {
        sn.bt = 0;
        const [x, y] = sn.body.pop();
        addFood(s, x, y);
      }
    });
    fillFood(s, rand);
    s.n++;
    return ev;
  }
  function killNow(s, id) {
    const ev = { died: [], ate: [], heads: {} };
    kill(s, id, ev);
    return ev;
  }

  // ---------------------------------------------------------------- bots
  // Head for the nearest food without getting boxed in; keep away from cells another head
  // could reach next tick; when no food is safe, take the way with the most room.
  // Bots are beatable on purpose: now and then they look away from the food, miss a snake's
  // head, or turn the wrong way, and they stop chasing food once they are opts.cap long.
  // opts.perfect turns all of that off (tests).
  function botDir(s, id, rand = Math.random, opts = {}) {
    const me = s.snakes[id];
    if (!me || !me.alive) return '';
    const sharp = !!opts.perfect;
    const cap = opts.cap || 999;
    const blocked = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (wall(x, y)) blocked[key(x, y)] = 1;
    Object.values(s.snakes).forEach(sn => {
      if (!sn.alive) return;
      // the tail moves away next tick unless the snake is growing
      const n = sn.grow > 0 ? sn.body.length : sn.body.length - 1;
      for (let i = 0; i < n; i++) blocked[key(sn.body[i][0], sn.body[i][1])] = 1;
    });
    const danger = new Uint8Array(W * H);
    Object.entries(s.snakes).forEach(([oid, sn]) => {
      if (!sn.alive || oid === id) return;
      const [hx, hy] = sn.body[0];
      Object.values(DIRS).forEach(([dx, dy]) => {
        const x = hx + dx;
        const y = hy + dy;
        if (x >= 0 && y >= 0 && x < W && y < H) danger[key(x, y)] = 1;
      });
    });
    // give players room: no cutting in right in front of them (opts.wide: their ids)
    (opts.wide || []).forEach(oid => {
      const sn = s.snakes[oid];
      if (!sn || !sn.alive || oid === id) return;
      const [ox, oy] = sn.body[0];
      for (let dy = -2; dy <= 2; dy++)
        for (let dx = -2; dx <= 2; dx++) {
          const x = ox + dx;
          const y = oy + dy;
          if (Math.abs(dx) + Math.abs(dy) <= 2 && x >= 0 && y >= 0 && x < W && y < H) danger[key(x, y)] = 1;
        }
    });
    const [hx, hy] = me.body[0];
    const options = Object.keys(DIRS).filter(d => {
      if (d === OPP[me.dir]) return false;
      const [dx, dy] = DIRS[d];
      return !blocked[key(hx + dx, hy + dy)];
    });
    if (!options.length) return me.dir;
    // a slip: any way that is open right now, whatever comes after
    if (!sharp && rand() < (opts.slip || 0.04)) return options[Math.floor(rand() * options.length)];
    const seesHeads = sharp || rand() < 0.75;
    const room = d => {
      const [dx, dy] = DIRS[d];
      const start = key(hx + dx, hy + dy);
      const seen = new Uint8Array(W * H);
      seen[start] = 1;
      const q = [start];
      let n = 0;
      while (q.length && n < 200) {
        const k = q.pop();
        n++;
        const x = k % W;
        const y = (k - x) / W;
        Object.values(DIRS).forEach(([ax, ay]) => {
          const j = key(x + ax, y + ay);
          if (!blocked[j] && !seen[j]) {
            seen[j] = 1;
            q.push(j);
          }
        });
      }
      return n;
    };
    const need = sharp ? Math.min(200, me.body.length + 4) : Math.min(60, Math.ceil(me.body.length / 2) + 2);
    const safe = options.filter(d => {
      const [dx, dy] = DIRS[d];
      return !(seesHeads && danger[key(hx + dx, hy + dy)]) && room(d) >= need;
    });
    // looking away: keep going straight for this tick if that is fine
    const hungry = sharp || (me.body.length < cap && rand() < (opts.hunger || 0.5));
    if (!hungry && safe.includes(me.dir)) return me.dir;
    // breadth-first search to the nearest food, starting through the safe ways
    if (hungry && safe.length && s.food.length) {
      const food = new Set(s.food.map(([x, y]) => key(x, y)));
      const first = new Int8Array(W * H).fill(-1);
      const q = [];
      safe.forEach((d, i) => {
        const [dx, dy] = DIRS[d];
        const k = key(hx + dx, hy + dy);
        if (first[k] < 0) {
          first[k] = i;
          q.push(k);
        }
      });
      for (let h = 0; h < q.length; h++) {
        const k = q[h];
        if (food.has(k)) return safe[first[k]];
        const x = k % W;
        const y = (k - x) / W;
        Object.values(DIRS).forEach(([ax, ay]) => {
          const j = key(x + ax, y + ay);
          if (!blocked[j] && first[j] < 0) {
            first[j] = first[k];
            q.push(j);
          }
        });
      }
    }
    const pool = safe.length ? safe : options;
    let best = pool[0];
    let most = -1;
    pool.forEach(d => {
      const r = room(d) - (seesHeads && danger[key(hx + DIRS[d][0], hy + DIRS[d][1])] ? 50 : 0) + (d === me.dir ? 0.5 : 0);
      if (r > most) {
        most = r;
        best = d;
      }
    });
    return best;
  }

  // ---------------------------------------------------------------- network form
  function pack(s) {
    const b = {};
    Object.entries(s.snakes).forEach(([id, sn]) => {
      b[id] = { b: sn.body.flat(), d: sn.dir, a: sn.alive ? 1 : 0, g: sn.grow };
    });
    return { n: s.n, b, f: s.food.flat() };
  }
  function pairs(a) {
    const out = [];
    for (let i = 0; i + 1 < (a || []).length; i += 2) out.push([a[i] | 0, a[i + 1] | 0]);
    return out;
  }
  function unpack(o) {
    const s = { n: o.n | 0, snakes: {}, food: pairs(o.f) };
    Object.entries(o.b || {}).forEach(([id, v]) => {
      s.snakes[id] = { body: pairs(v.b), dir: DIRS[v.d] ? v.d : 'r', alive: !!v.a, grow: v.g | 0, boost: false, bt: 0 };
    });
    return s;
  }

  const api = { W, H, DIRS, OPP, START_LEN, BOOST_MIN, wall, spawns, create, step, killNow, botDir, pack, unpack, fillFood };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SNAKE_BOARD = api;
})(typeof window !== 'undefined' ? window : globalThis);

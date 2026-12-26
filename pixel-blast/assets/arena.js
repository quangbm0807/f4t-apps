// Pixel Blast: the arena (a 15×13 grid), round generation, the sudden-death order and every
// pixel sprite. No game rules here: app.js owns those.
(function () {
  const W = 15;
  const H = 13;
  // tile values in the grid
  const FLOOR = 0;
  const WALL = 1;
  const CRATE = 2;
  const DROP = 3; // a sudden-death block
  const BUSH = 4; // walk in to hide; fire burns it away
  const BARREL = 5; // blocks like a crate, blows up when fire reaches it
  const PAD = 6; // (old grids only: pads now live in the terrain layer)
  const HARD = 7; // stone block: the first blast cracks it, the second breaks it
  const CRACK = 8; // a cracked stone block

  // Terrain: a fixed layer under the grid, the same all round. Crates and bushes sit on top of it.
  const T_ICE = 1; // keeps you sliding until you press another way or hit something
  const T_VENT = 2; // lava vent: erupts every few seconds
  const T_BELT = { u: 3, d: 4, l: 5, r: 6 }; // conveyor belts carry you along
  const T_PAD = 7; // teleport pad: step on one, come out of its twin
  const BELT_DIR = { 3: 'u', 4: 'd', 5: 'l', 6: 'r' };

  // eight starting tiles: corners first, so two or four players spread out
  const SPAWNS = [
    [1, 1],
    [13, 11],
    [13, 1],
    [1, 11],
    [7, 1],
    [7, 11],
    [1, 6],
    [13, 6],
  ];

  const idx = (x, y) => y * W + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  // Sudden death fills the arena ring by ring, from the outside in, clockwise (walls skipped per map).
  const SPIRAL = (() => {
    const out = [];
    let x0 = 1;
    let y0 = 1;
    let x1 = W - 2;
    let y1 = H - 2;
    while (x0 <= x1 && y0 <= y1) {
      for (let x = x0; x <= x1; x++) out.push(idx(x, y0));
      for (let y = y0 + 1; y <= y1; y++) out.push(idx(x1, y));
      if (y1 > y0) for (let x = x1 - 1; x >= x0; x--) out.push(idx(x, y1));
      if (x1 > x0) for (let y = y1 - 1; y > y0; y--) out.push(idx(x0, y));
      x0++;
      y0++;
      x1--;
      y1--;
    }
    return out;
  })();

  // Maps, 15×13. # wall, . maybe a crate / bush / barrel, _ always empty, H stone block,
  // B bush, O barrel, i ice (kept clear), j ice that may get a crate, ^ v < > belts,
  // V lava vent, 1↔2 and 3↔4 teleport pads.
  const ROWS_ODD = '#.............#';
  const ROWS_EVEN = '#.#.#.#.#.#.#.#';
  const MAPS = [
    {
      id: 'classic',
      theme: 'classic',
      rows: [ROWS_ODD, ROWS_EVEN, ROWS_ODD, ROWS_EVEN, ROWS_ODD, '#.#1#.#.#.#2#.#', ROWS_ODD, ROWS_EVEN, ROWS_ODD, ROWS_EVEN, ROWS_ODD],
    },
    {
      id: 'ice',
      theme: 'ice',
      rows: [ROWS_ODD, ROWS_EVEN, '#..jjjjjjjjj..#', '#.#jiiiiiiij#.#', '#..ji#iii#ij..#', '#.#jiiiiiiij#.#', '#..ji#iii#ij..#', '#.#jiiiiiiij#.#', '#..jjjjjjjjj..#', ROWS_EVEN, ROWS_ODD],
    },
    {
      id: 'factory',
      theme: 'factory',
      barrelP: 0.14,
      rows: [ROWS_ODD, ROWS_EVEN, '#..>>>>>>>>v..#', '#.#^#.#.#.#v#.#', '#..^.OH.HO.v..#', '#.#^#.#_#.#v#.#', '#..^.OH.HO.v..#', '#.#^#.#.#.#v#.#', '#..^<<<<<<<<..#', ROWS_EVEN, ROWS_ODD],
    },
    {
      id: 'volcano',
      theme: 'volcano',
      barrelP: 0.16,
      rows: [ROWS_ODD, ROWS_EVEN, '#..V.......V..#', ROWS_EVEN, ROWS_ODD, '#.#.#.#V#.#.#.#', ROWS_ODD, ROWS_EVEN, '#..V.......V..#', ROWS_EVEN, ROWS_ODD],
    },
    {
      id: 'garden',
      theme: 'garden',
      density: 0.55,
      bushP: 0.55,
      rows: [ROWS_ODD, '#.#.BB#.#BB.#.#', '#...B1...3B...#', '#.#.B.#B#.B.#.#', '#.....BBB.....#', '#.#.B.B_B.B.#.#', '#.....BBB.....#', '#.#.B.#B#.B.#.#', '#...B4...2B...#', '#.#.BB#.#BB.#.#', ROWS_ODD],
    },
    {
      id: 'fort',
      theme: 'fort',
      density: 0.6,
      rows: [ROWS_ODD, ROWS_EVEN, '#...HHH.HHH...#', '#.#.H.#.#.H.#.#', '#...H..O..H...#', '#.#1..O_O..2#.#', '#...H..O..H...#', '#.#.H.#.#.H.#.#', '#...HHH.HHH...#', ROWS_EVEN, ROWS_ODD],
    },
  ];
  const MAP_IDS = MAPS.map(m => m.id);

  // Turn a map's rows into its grid, terrain, pads, vents and sudden-death order (cached).
  const parsed = {};
  function map(id) {
    if (parsed[id]) return parsed[id];
    const def = MAPS.find(m => m.id === id) || MAPS[0];
    if (parsed[def.id]) return (parsed[id] = parsed[def.id]);
    const rows = ['#'.repeat(W), ...def.rows, '#'.repeat(W)];
    const grid = new Uint8Array(W * H);
    const terr = new Uint8Array(W * H);
    const fill = new Uint8Array(W * H); // 1 = random crates may go here
    const padAt = {};
    const vents = [];
    rows.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        const i = idx(x, y);
        if (ch === '#') grid[i] = WALL;
        else if (ch === 'H') grid[i] = HARD;
        else if (ch === 'B') grid[i] = BUSH;
        else if (ch === 'O') grid[i] = BARREL;
        else if (ch === '.') fill[i] = 1;
        else if (ch === 'i') terr[i] = T_ICE;
        else if (ch === 'j') {
          terr[i] = T_ICE;
          fill[i] = 1;
        } else if (ch in { '^': 1, v: 1, '<': 1, '>': 1 }) terr[i] = T_BELT[{ '^': 'u', v: 'd', '<': 'l', '>': 'r' }[ch]];
        else if (ch === 'V') {
          terr[i] = T_VENT;
          vents.push({ x, y, i, g: vents.length % 2 });
        } else if (ch >= '1' && ch <= '4') {
          terr[i] = T_PAD;
          padAt[ch] = i;
        }
      })
    );
    const pads = [];
    if (padAt[1] != null && padAt[2] != null) pads.push([padAt[1], padAt[2]]);
    if (padAt[3] != null && padAt[4] != null) pads.push([padAt[3], padAt[4]]);
    const spiral = SPIRAL.filter(i => grid[i] !== WALL);
    parsed[def.id] = { id: def.id, theme: def.theme, def, grid, terr, fill, pads, vents, spiral };
    return (parsed[id] = parsed[def.id]);
  }
  // the tile a pad sends you to, or -1
  function padTwin(m, i) {
    for (const [a, b] of m.pads) {
      if (a === i) return b;
      if (b === i) return a;
    }
    return -1;
  }

  // The map with only its fixed pieces: the lobby, and the start of every round.
  function baseGrid(id = 'classic') {
    return map(id).grid.slice();
  }

  // Crates everywhere the map allows, except near the spawns, pads and vents; some hide an item
  // (b = bomb, f = fire, s = speed, h = shield). A few crates are barrels, and bushes grow
  // on the free floor. Only the spawns in use stay clear, so a small game still has plenty of crates.
  // Stone blocks hide an item more often: they take two blasts.
  function makeRound(rand, { map: id = 'classic', itemP = 0.3, players = SPAWNS.length } = {}) {
    const m = map(id);
    const { density = 0.66, bushP = 0.3, barrelP = 0.08 } = m.def;
    const g = m.grid.slice();
    const keep = new Set();
    const clear = ([sx, sy], r) => {
      for (let y = sy - r; y <= sy + r; y++)
        for (let x = sx - r; x <= sx + r; x++) if (inside(x, y) && Math.abs(x - sx) + Math.abs(y - sy) <= r) keep.add(idx(x, y));
    };
    SPAWNS.slice(0, players).forEach(p => clear(p, 2));
    m.pads.flat().forEach(i => clear([i % W, Math.floor(i / W)], 1));
    m.vents.forEach(v => clear([v.x, v.y], 1));
    const pick = () => {
      const r = rand();
      return r < 0.34 ? 'b' : r < 0.68 ? 'f' : r < 0.88 ? 's' : 'h';
    };
    const hidden = {};
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = idx(x, y);
        if (g[i] === HARD) {
          if (rand() < Math.min(0.8, itemP * 1.6)) hidden[i] = pick();
          continue;
        }
        if (!m.fill[i] || keep.has(i)) continue;
        if (rand() > density) {
          if (rand() < bushP && !m.terr[i]) g[i] = BUSH;
          continue;
        }
        if (rand() < barrelP) {
          g[i] = BARREL;
          continue;
        }
        g[i] = CRATE;
        if (rand() < itemP) hidden[i] = pick();
      }
    return { grid: g, hidden };
  }

  // ---------------------------------------------------------------- sprites (16 px tiles)
  const cache = {};
  function canvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const px = (x, y, ww, hh, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, ww, hh);
    };
    draw(px, g);
    return c;
  }
  const C = {
    ink: '#1a1c2c',
    plum: '#5d275d',
    red: '#b13e53',
    orange: '#ef7d57',
    gold: '#ffcd75',
    lime: '#a7f070',
    green: '#38b764',
    teal: '#257179',
    navy: '#29366f',
    blue: '#3b5dc9',
    sky: '#41a6f6',
    cyan: '#73eff7',
    white: '#f4f4f4',
    mist: '#94b0c2',
    slate: '#566c86',
    deep: '#333c57',
  };
  const TILES = {
    crate: px => {
      px(0, 0, 16, 16, C.red);
      px(1, 1, 14, 14, C.orange);
      px(1, 1, 14, 2, C.gold);
      px(1, 5, 14, 1, C.red);
      px(1, 10, 14, 1, C.red);
      px(1, 13, 14, 2, '#c4573f');
      px(3, 3, 1, 2, C.red);
      px(11, 6, 1, 4, C.red);
      px(6, 11, 1, 2, C.red);
      px(0, 15, 16, 1, C.ink);
    },
    bush: px => {
      px(1, 4, 14, 11, '#257179');
      px(0, 7, 16, 7, '#257179');
      px(2, 2, 5, 4, C.green);
      px(8, 1, 6, 5, C.green);
      px(1, 6, 6, 5, C.green);
      px(9, 6, 6, 5, C.green);
      px(4, 9, 8, 5, C.green);
      px(3, 3, 2, 1, C.lime);
      px(10, 2, 2, 1, C.lime);
      px(2, 7, 2, 1, C.lime);
      px(11, 7, 2, 1, C.lime);
      px(6, 10, 2, 1, C.lime);
      px(0, 14, 16, 2, '#1d5560');
    },
    barrel: px => {
      px(3, 1, 10, 14, C.ink);
      px(2, 3, 12, 10, C.ink);
      px(4, 2, 8, 12, C.red);
      px(3, 4, 10, 8, C.red);
      px(3, 4, 10, 1, C.plum);
      px(3, 11, 10, 1, C.plum);
      px(5, 2, 2, 12, C.orange);
      px(6, 6, 4, 4, C.gold);
      px(7, 7, 2, 2, C.ink);
      px(2, 15, 12, 1, 'rgba(0,0,0,.35)');
    },
    hard: px => {
      px(0, 0, 16, 16, C.ink);
      px(1, 1, 14, 14, '#7a8597');
      px(1, 1, 14, 3, '#b5c0cf');
      px(1, 12, 14, 3, '#4b5466');
      px(1, 4, 2, 8, '#95a1b2');
      px(13, 4, 2, 8, '#5d6778');
      px(4, 6, 8, 4, '#6b7688');
      [[3, 2], [11, 2], [3, 12], [11, 12]].forEach(([x, y]) => px(x, y, 2, 1, '#2e3442'));
    },
    crack: px => {
      TILES.hard(px);
      px(7, 1, 1, 3, C.ink);
      px(6, 4, 1, 3, C.ink);
      px(7, 7, 1, 2, C.ink);
      px(8, 9, 1, 3, C.ink);
      px(9, 12, 1, 3, C.ink);
      px(3, 8, 3, 1, C.ink);
      px(2, 9, 1, 2, C.ink);
      px(10, 5, 3, 1, C.ink);
      px(12, 6, 1, 2, C.ink);
    },
    ice: px => {
      px(0, 0, 16, 16, '#9fd9ef');
      px(0, 15, 16, 1, '#7cc0dc');
      px(15, 0, 1, 16, '#7cc0dc');
      px(3, 3, 4, 1, C.white);
      px(2, 4, 1, 2, C.white);
      px(10, 9, 3, 1, '#e6f7ff');
      px(9, 10, 1, 1, '#e6f7ff');
      px(12, 3, 1, 1, '#e6f7ff');
      px(5, 12, 1, 1, '#c8eefa');
    },
    drop: px => {
      px(0, 0, 16, 16, C.plum);
      // hazard stripes
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if ((x + y) % 6 < 2) px(x, y, 1, 1, C.red);
      px(0, 0, 16, 2, '#7a3a70');
      px(0, 14, 16, 2, C.ink);
    },
  };
  // item badges: b = extra bomb, f = bigger fire, s = speed
  const ITEMS = {
    b: px => {
      px(5, 6, 6, 7, C.ink);
      px(4, 7, 8, 5, C.ink);
      px(6, 7, 2, 2, C.slate);
      px(9, 4, 2, 2, C.mist);
      px(11, 3, 1, 1, C.gold);
    },
    f: px => {
      px(7, 3, 2, 2, C.gold);
      px(6, 5, 4, 2, C.gold);
      px(5, 7, 6, 4, C.orange);
      px(4, 9, 8, 3, C.orange);
      px(6, 9, 4, 3, C.gold);
      px(7, 10, 2, 2, C.white);
    },
    s: px => {
      px(5, 4, 4, 6, C.cyan);
      px(5, 10, 7, 2, C.cyan);
      px(4, 12, 9, 1, C.white);
      px(9, 8, 3, 2, C.sky);
      px(2, 6, 2, 1, C.white);
      px(1, 8, 3, 1, C.white);
    },
    h: px => {
      px(4, 3, 8, 2, C.mist);
      px(3, 4, 10, 6, C.mist);
      px(4, 10, 8, 2, C.mist);
      px(6, 12, 4, 2, C.mist);
      px(5, 5, 6, 5, C.sky);
      px(6, 10, 4, 2, C.sky);
      px(7, 4, 2, 9, C.white);
    },
  };
  function tile(kind) {
    if (!cache[kind]) cache[kind] = canvas(16, 16, TILES[kind]);
    return cache[kind];
  }
  // per-map colours: floor (two shades, grout, specks) and walls (face, top, bottom, light, dark)
  const THEMES = {
    classic: { f: ['#2a3566', '#2e3a6e', '#26305c', '#33407a'], w: [C.slate, C.mist, C.deep, '#6b819b', '#46586f'], bg: '#0b0d1a' },
    ice: { f: ['#3d5f8a', '#426591', '#365580', '#5a80ad'], w: ['#7fb3d5', '#e6f7ff', '#41709a', '#a8d6f0', '#5f93bd'], bg: '#0a1424' },
    factory: { f: ['#3c414f', '#424857', '#33373f', '#525a6b'], w: ['#5d6878', '#9aa6b6', '#2f3540', '#7a8596', '#475060'], bg: '#0d0e12' },
    volcano: { f: ['#3a1d27', '#41212c', '#2f1720', '#5a2a35'], w: ['#4a3b45', '#6e5a66', '#241a22', '#5c4955', '#352a32'], bg: '#140608' },
    garden: { f: ['#2c4a2e', '#305032', '#263f28', '#3d6440'], w: ['#6f7d6a', '#a7b59a', '#3e4a3b', '#87957f', '#56634f'], bg: '#08120a' },
    fort: { f: ['#4a3d33', '#514338', '#3f342c', '#5e4f42'], w: ['#8a6f56', '#b99a7a', '#4f3d2f', '#a0846a', '#6e5643'], bg: '#120d09' },
  };
  const theme = t => THEMES[t] || THEMES.classic;
  function floor(t, odd) {
    const key = `floor-${t}-${odd ? 1 : 0}`;
    if (!cache[key]) {
      const f = theme(t).f;
      cache[key] = canvas(16, 16, px => {
        px(0, 0, 16, 16, f[odd ? 1 : 0]);
        px(0, 15, 16, 1, f[2]);
        px(15, 0, 1, 16, f[2]);
        if (odd) {
          px(9, 4, 1, 1, f[3]);
          px(3, 11, 1, 1, f[3]);
        } else {
          px(4, 5, 1, 1, f[3]);
          px(11, 10, 1, 1, f[3]);
        }
        if (t === 'garden') {
          px(6, 8, 1, 2, f[3]);
          px(7, 9, 1, 1, f[3]);
        }
        if (t === 'volcano' && odd) px(12, 12, 2, 1, '#6b2630');
        if (t === 'factory') [[2, 2], [13, 2], [2, 13], [13, 13]].forEach(([x, y]) => px(x, y, 1, 1, f[3]));
      });
    }
    return cache[key];
  }
  function wall(t) {
    const key = `wall-${t}`;
    if (!cache[key]) {
      const [face, top, bot, lit, dark] = theme(t).w;
      cache[key] = canvas(16, 16, px => {
        px(0, 0, 16, 16, face);
        px(0, 0, 16, 3, top);
        px(0, 13, 16, 3, bot);
        px(0, 0, 2, 13, lit);
        px(14, 3, 2, 10, dark);
        px(5, 6, 2, 2, lit);
        px(10, 8, 2, 2, dark);
        if (t === 'fort') {
          px(0, 7, 16, 1, bot);
          px(7, 3, 1, 4, bot);
          px(3, 8, 1, 5, bot);
          px(11, 8, 1, 5, bot);
        }
        if (t === 'volcano') {
          px(4, 9, 3, 1, C.red);
          px(6, 10, 1, 2, C.red);
          px(10, 4, 1, 3, C.red);
        }
        if (t === 'garden') {
          px(0, 0, 16, 2, C.green);
          px(2, 2, 3, 1, C.green);
          px(9, 2, 2, 2, C.green);
        }
        if (t === 'factory') {
          // steel block with a hazard stripe and rivets
          for (let x = 0; x < 16; x++) px(x, 0, 1, 3, Math.floor((x + 16) / 3) % 2 ? C.gold : C.ink);
          [[3, 5], [12, 5], [3, 11], [12, 11]].forEach(([x, y]) => px(x, y, 1, 1, top));
        }
      });
    }
    return cache[key];
  }
  // teleport pads: pair 0 is blue, pair 1 pink; f = 0/1 pulse
  function pad(pair, f) {
    const key = `pad-${pair}-${f}`;
    if (!cache[key]) {
      const [a, b, c] = pair ? [C.plum, '#f77bb5', '#ffd0e8'] : [C.blue, C.sky, C.cyan];
      cache[key] = canvas(16, 16, px => {
        px(1, 1, 14, 14, C.ink);
        px(2, 2, 12, 12, f ? b : a);
        px(4, 4, 8, 8, f ? a : b);
        px(6, 6, 4, 4, c);
        px(7, 7, 2, 2, C.white);
        if (f) {
          px(12, 2, 2, 2, c);
          px(2, 12, 2, 2, c);
        } else {
          px(2, 2, 2, 2, c);
          px(12, 12, 2, 2, c);
        }
      });
    }
    return cache[key];
  }
  // conveyor belt moving toward dir; f = 0..3 animation step
  function belt(dir, f) {
    const key = `belt-${dir}-${f}`;
    if (!cache[key]) {
      const base = canvas(16, 16, px => {
        px(0, 0, 16, 16, '#2b2f3a');
        px(0, 0, 16, 2, C.ink);
        px(0, 14, 16, 2, C.ink);
        px(0, 2, 16, 1, '#566c86');
        px(0, 13, 16, 1, '#566c86');
        for (let k = 0; k < 2; k++) {
          const cx = (k * 8 + f * 2) % 16;
          [
            [0, 5],
            [1, 6],
            [2, 7],
            [2, 8],
            [1, 9],
            [0, 10],
          ].forEach(([dx, y]) => {
            px((cx + dx) % 16, y, 1, 1, C.gold);
            px((cx + dx + 1) % 16, y, 1, 1, C.gold);
          });
        }
      });
      const rot = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[dir];
      cache[key] = canvas(16, 16, (px, g) => {
        g.translate(8, 8);
        g.rotate(rot);
        g.drawImage(base, -8, -8);
      });
    }
    return cache[key];
  }
  // lava vent; hot = 0 resting, 1/2 about to erupt (flicker)
  function vent(hot) {
    const key = `vent-${hot}`;
    if (!cache[key])
      cache[key] = canvas(16, 16, px => {
        px(1, 1, 14, 14, '#241a22');
        px(2, 2, 12, 12, '#4a3b45');
        px(3, 3, 10, 10, '#2d2229');
        px(4, 4, 8, 8, C.ink);
        if (!hot) {
          px(5, 5, 6, 6, C.plum);
          px(6, 6, 4, 4, C.red);
          px(7, 7, 2, 2, C.orange);
        } else {
          px(4, 4, 8, 8, hot === 1 ? C.red : C.orange);
          px(5, 5, 6, 6, hot === 1 ? C.orange : C.gold);
          px(6, 6, 4, 4, C.gold);
          px(7, 7, 2, 2, C.white);
          px(1, 7, 2, 2, C.orange);
          px(13, 7, 2, 2, C.orange);
          px(7, 1, 2, 2, C.orange);
          px(7, 13, 2, 2, C.orange);
        }
        px(2, 2, 2, 1, '#6e5a66');
        px(12, 13, 2, 1, '#1a1018');
      });
    return cache[key];
  }
  function item(k) {
    const key = `item-${k}`;
    if (!cache[key])
      cache[key] = canvas(16, 16, px => {
        px(1, 1, 14, 14, C.ink);
        px(2, 2, 12, 12, C.gold);
        px(3, 3, 10, 10, C.navy);
        ITEMS[k](px);
      });
    return cache[key];
  }
  // a round bomb; f = frame (0/1) for the fuse spark, hot = about to blow
  function bomb(f, hot) {
    const key = `bomb-${f}-${hot ? 1 : 0}`;
    if (!cache[key])
      cache[key] = canvas(16, 16, px => {
        const body = hot ? C.red : C.ink;
        px(4, 4, 8, 10, body);
        px(3, 5, 10, 8, body);
        px(2, 7, 12, 4, body);
        px(5, 6, 3, 2, hot ? C.orange : C.slate);
        px(5, 8, 1, 2, hot ? C.orange : C.slate);
        px(9, 2, 2, 2, C.mist);
        px(11, 1, 1, 1, C.mist);
        if (f) {
          px(12, 0, 2, 2, C.gold);
          px(14, 1, 1, 1, C.orange);
        } else {
          px(12, 0, 1, 1, C.orange);
          px(13, 1, 2, 2, C.gold);
        }
        px(3, 14, 10, 1, 'rgba(0,0,0,.35)');
      });
    return cache[key];
  }
  // fire: d = c (centre), h (horizontal), v (vertical); f = flicker frame
  function fire(d, f) {
    const key = `fire-${d}-${f}`;
    if (!cache[key])
      cache[key] = canvas(16, 16, px => {
        const o = f ? 1 : 0;
        const band = (a, b, col) => {
          if (d === 'h') px(0, a, 16, b - a, col);
          else if (d === 'v') px(a, 0, b - a, 16, col);
          else {
            px(0, a, 16, b - a, col);
            px(a, 0, b - a, 16, col);
          }
        };
        band(1 + o, 15 - o, C.red);
        band(3 + o, 13 - o, C.orange);
        band(5, 11, C.gold);
        band(7, 9, C.white);
        if (d === 'c') {
          px(3, 3, 10, 10, C.orange);
          px(5, 5, 6, 6, C.gold);
          px(6, 6, 4, 4, C.white);
        }
      });
    return cache[key];
  }

  // A round little blob, 12×12. face: d u l r (looking), x (knocked out); leg: 0/1.
  const BLOB = [
    '....oooo....',
    '..oowwbboo..',
    '.owwbbbbbbo.',
    '.owbbbbbbbo.',
    'obbbbbbbbbbo',
    'EYE1',
    'EYE2',
    'obbbbbbbbbdo',
    'obbbbbbbbddo',
    '.obbbbbbddo.',
    '..odddddoo..',
    'LEGS',
  ];
  const LEGS = ['..oo....oo..', '...oo..oo...'];
  // pupils inside each 2×2 eye: [left eye x,y], [right eye x,y]; x = dead
  const PUPIL = { d: [[1, 1], [0, 1]], u: [[1, 0], [0, 0]], l: [[0, 1], [0, 1]], r: [[1, 1], [1, 1]] };
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))));
    return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
  }
  function blob(col, face, leg) {
    const key = `blob-${col}-${face}-${leg}`;
    if (cache[key]) return cache[key];
    const pal = { o: C.ink, b: col, d: shade(col, -0.35), w: shade(col, 0.55), E: C.white, P: C.ink };
    cache[key] = canvas(12, 12, px => {
      BLOB.forEach((row, y) => {
        let r = row;
        if (row === 'LEGS') r = LEGS[leg];
        if (row === 'EYE1' || row === 'EYE2') {
          const ey = row === 'EYE1' ? 0 : 1;
          const cells = [...'obbEEbbEEbbo'];
          [3, 7].forEach((ex, k) => {
            for (let dx = 0; dx < 2; dx++) {
              let ch = 'E';
              if (face === 'x') ch = dx === ey ? 'P' : 'E';
              else {
                const p = PUPIL[face] || PUPIL.d;
                if (p[k][0] === dx && p[k][1] === ey) ch = 'P';
              }
              cells[ex + dx] = ch;
            }
          });
          r = cells.join('');
        }
        [...r].forEach((ch, x) => ch !== '.' && px(x, y, 1, 1, pal[ch]));
      });
    });
    return cache[key];
  }

  // lobby spots start on the right: the lobby panel covers the top-left
  const LOBBY_ORDER = [1, 2, 7, 5, 4, 3, 6, 0];

  window.BLAST_ARENA = { LOBBY_ORDER, W, H, FLOOR, WALL, CRATE, DROP, BUSH, BARREL, PAD, HARD, CRACK, T_ICE, T_VENT, T_BELT, T_PAD, BELT_DIR, SPAWNS, MAPS, MAP_IDS, map, padTwin, THEMES, theme, idx, inside, baseGrid, makeRound, tile, item, bomb, fire, blob, shade, floor, wall, pad, belt, vent };
})();

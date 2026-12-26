// Pixel Turf: the floor (a 21×15 grid), map generation, spawns and every pixel sprite.
// No game rules here: app.js owns those.
(function () {
  const W = 21;
  const H = 15;
  const FLOOR = 0;
  const WALL = 1;

  // team colours: paint, a darker edge, a lighter speck
  const TEAMS = [
    { c: '#ef7d57', d: '#b13e53', l: '#ffcd75' }, // orange
    { c: '#41a6f6', d: '#3b5dc9', l: '#73eff7' }, // blue
    { c: '#a7f070', d: '#38b764', l: '#f4f4f4' }, // lime
    { c: '#f77bb5', d: '#b13e8a', l: '#ffd2e8' }, // pink
    { c: '#ffcd75', d: '#c58a3f', l: '#f4f4f4' }, // gold
    { c: '#a77be0', d: '#5d275d', l: '#e0c8ff' }, // purple
  ];

  // Teams start on the left and right; in solo everyone gets a spot round the edge.
  const TEAM_BASE = [
    [2, 7],
    [18, 7],
  ];
  // where the members of a team stand, around its base (mirrored for the right-hand team)
  const TEAM_SLOTS = [
    [0, 0],
    [0, -1],
    [0, 1],
    [-1, 0],
    [-1, -1],
    [-1, 1],
  ];
  const SOLO_BASE = [
    [2, 2],
    [18, 12],
    [18, 2],
    [2, 12],
    [10, 2],
    [10, 12],
  ];

  // lobby spots, on the right half of the floor
  const LOBBY_TEAM = [
    [15, 4],
    [15, 10],
  ];
  const LOBBY_SOLO = [
    [13, 3],
    [18, 3],
    [13, 11],
    [18, 11],
    [15, 7],
    [18, 7],
  ];

  const idx = (x, y) => y * W + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;

  // A map with a few blocks, mirrored both ways so every base is as good as the others.
  // seed 0 = the lobby floor (no blocks in the way while people try things out).
  function makeMap(seed) {
    const tries = seed ? 40 : 1;
    const rand = window.F4TKit ? window.F4TKit.rng(seed || 1) : Math.random;
    for (let t = 0; t < tries; t++) {
      const g = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!x || !y || x === W - 1 || y === H - 1) g[idx(x, y)] = WALL;
      if (seed) {
        const keep = new Set();
        const clear = ([sx, sy], r) => {
          for (let y = sy - r; y <= sy + r; y++) for (let x = sx - r; x <= sx + r; x++) if (inside(x, y)) keep.add(idx(x, y));
        };
        TEAM_BASE.forEach(b => clear(b, 2));
        SOLO_BASE.forEach(b => clear(b, 1));
        const put = (x, y) => {
          [
            [x, y],
            [W - 1 - x, y],
            [x, H - 1 - y],
            [W - 1 - x, H - 1 - y],
          ].forEach(([a, b]) => !keep.has(idx(a, b)) && (g[idx(a, b)] = WALL));
        };
        const n = 4 + Math.floor(rand() * 3);
        for (let k = 0; k < n; k++) {
          const x = 2 + Math.floor(rand() * 8); // 2..9
          const y = 2 + Math.floor(rand() * 5); // 2..6
          put(x, y);
          // some blocks are two long
          const r = rand();
          if (r < 0.35 && x < 9) put(x + 1, y);
          else if (r < 0.6 && y < 6) put(x, y + 1);
        }
      }
      if (connected(g)) return g;
    }
    return makeMap(0);
  }
  function connected(g) {
    const start = idx(...TEAM_BASE[0]);
    const seen = new Uint8Array(W * H);
    const q = [start];
    seen[start] = 1;
    let n = 1;
    while (q.length) {
      const i = q.pop();
      const x = i % W;
      const y = (i - x) / W;
      [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ].forEach(([dx, dy]) => {
        const j = idx(x + dx, y + dy);
        if (inside(x + dx, y + dy) && !seen[j] && g[j] === FLOOR) {
          seen[j] = 1;
          n++;
          q.push(j);
        }
      });
    }
    let floor = 0;
    g.forEach(v => v === FLOOR && floor++);
    return n === floor;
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
    floor0: px => {
      px(0, 0, 16, 16, '#262b4a');
      px(0, 15, 16, 1, '#20243f');
      px(15, 0, 1, 16, '#20243f');
      px(4, 5, 1, 1, '#2f3558');
      px(11, 10, 1, 1, '#2f3558');
    },
    floor1: px => {
      px(0, 0, 16, 16, '#2a3050');
      px(0, 15, 16, 1, '#20243f');
      px(15, 0, 1, 16, '#20243f');
      px(9, 4, 1, 1, '#353c62');
      px(3, 11, 1, 1, '#353c62');
    },
    wall: px => {
      px(0, 0, 16, 16, C.slate);
      px(0, 0, 16, 3, C.mist);
      px(0, 13, 16, 3, C.deep);
      px(0, 0, 2, 13, '#6b819b');
      px(14, 3, 2, 10, '#46586f');
      px(5, 6, 2, 2, '#6b819b');
      px(10, 8, 2, 2, '#46586f');
    },
  };
  function tile(kind) {
    if (!cache[kind]) cache[kind] = canvas(16, 16, TILES[kind]);
    return cache[kind];
  }
  // a painted tile; v = checker variant so a big area does not look flat
  function paint(k, v) {
    const key = `paint-${k}-${v}`;
    if (!cache[key]) {
      const t = TEAMS[k % TEAMS.length];
      cache[key] = canvas(16, 16, px => {
        px(0, 0, 16, 16, t.c);
        px(0, 15, 16, 1, t.d);
        px(15, 0, 1, 16, t.d);
        if (v) {
          px(3, 3, 2, 1, t.l);
          px(3, 4, 1, 1, t.l);
          px(11, 10, 1, 2, t.d);
        } else {
          px(10, 4, 1, 1, t.l);
          px(4, 11, 2, 1, t.d);
        }
      });
    }
    return cache[key];
  }
  // a splash of fresh paint, bigger than a tile; f = 0..2 (grows then settles)
  const SPLASH = [
    ['.....', '..o..', '.ooo.', '..o..', '.....'],
    ['o...o', '.ooo.', '.ooo.', '.ooo.', 'o...o'],
    ['o.o.o', '.....', 'o...o', '.....', 'o.o.o'],
  ];
  function splash(k, f) {
    const key = `splash-${k}-${f}`;
    if (!cache[key]) {
      const t = TEAMS[k % TEAMS.length];
      cache[key] = canvas(20, 20, px =>
        SPLASH[f].forEach((row, y) => [...row].forEach((ch, x) => ch === 'o' && px(x * 4, y * 4, 4, 4, f === 2 ? t.l : t.c)))
      );
    }
    return cache[key];
  }
  // a sticky blob of paint left by a paint bomb; f = wobble frame
  function goo(k, f) {
    const key = `goo-${k}-${f}`;
    if (!cache[key]) {
      const t = TEAMS[k % TEAMS.length];
      cache[key] = canvas(16, 16, px => {
        const o = f ? 1 : 0;
        px(3 - o, 6, 10 + o * 2, 7, C.ink);
        px(2, 8 - o, 12, 4 + o, C.ink);
        px(4 - o, 7, 8 + o * 2, 5, t.d);
        px(3, 9 - o, 10, 2 + o, t.d);
        px(5, 7, 6, 3, t.c);
        px(5, 7, 2, 1, t.l);
        px(9 + o, 4, 2, 2, C.ink);
        px(9 + o, 4, 1, 1, t.c);
        px(12, 6 - o, 1, 1, t.c);
      });
    }
    return cache[key];
  }
  // item badges: b = paint bomb, s = speed, r = roller
  const ITEMS = {
    b: px => {
      px(5, 6, 6, 7, C.ink);
      px(4, 7, 8, 5, C.ink);
      px(5, 7, 6, 5, C.orange);
      px(6, 8, 2, 2, C.gold);
      px(7, 3, 2, 3, C.mist);
      px(9, 2, 2, 1, C.gold);
      px(3, 4, 1, 1, C.sky);
      px(12, 5, 1, 1, C.lime);
      px(12, 12, 1, 1, C.sky);
    },
    s: px => {
      px(8, 2, 3, 2, C.gold);
      px(7, 4, 3, 2, C.gold);
      px(6, 6, 3, 2, C.gold);
      px(5, 8, 6, 1, C.gold);
      px(8, 9, 3, 2, C.gold);
      px(7, 11, 2, 2, C.gold);
      px(6, 13, 1, 1, C.gold);
      px(9, 2, 1, 1, C.white);
    },
    r: px => {
      px(3, 4, 10, 4, C.ink);
      px(4, 5, 8, 2, C.lime);
      px(4, 5, 8, 1, C.white);
      px(12, 6, 2, 1, C.mist);
      px(13, 6, 1, 4, C.mist);
      px(7, 9, 7, 1, C.mist);
      px(7, 9, 1, 5, C.mist);
      px(6, 12, 3, 2, C.ink);
    },
  };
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

  // A round little blob, 12×12. face: d u l r (looking); leg: 0/1.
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

  window.TURF = { W, H, FLOOR, WALL, TEAMS, TEAM_BASE, TEAM_SLOTS, SOLO_BASE, LOBBY_TEAM, LOBBY_SOLO, idx, inside, makeMap, tile, paint, splash, goo, item, blob, shade };
})();

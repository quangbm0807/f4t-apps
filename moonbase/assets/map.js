// Moonbase Mole: the station map. Rooms and halls are rectangles of floor tiles; every
// tile next to floor becomes wall, the rest is open space. Walls block movement and sight;
// furniture ("props") blocks movement only. Also: line-of-sight, the vision polygon and
// the pre-rendered 16 px-per-tile map image.
(function () {
  const W = 56;
  const H = 40;
  const TS = 16; // pixels per tile in the map image

  // [id, x0, y0, x1, y1, floor colour] (inclusive tiles)
  const ROOMS = [
    ['greenhouse', 3, 2, 14, 9, '#2f5a3c'],
    ['lab', 22, 2, 33, 9, '#3d4a6e'],
    ['comms', 41, 2, 51, 9, '#4a3d6e'],
    ['reactor', 2, 14, 10, 23, '#6a3a3a'],
    ['hub', 21, 14, 34, 23, '#4a5470'],
    ['medbay', 42, 14, 52, 22, '#3a6266'],
    ['engine', 2, 28, 12, 36, '#5e4a36'],
    ['storage', 20, 28, 34, 37, '#56503c'],
    ['power', 41, 28, 52, 36, '#5a5530'],
  ];
  const HALLS = [
    [15, 5, 21, 7],
    [34, 5, 40, 7],
    [6, 10, 8, 13],
    [27, 10, 29, 13],
    [45, 10, 47, 13],
    [11, 18, 20, 20],
    [35, 18, 41, 20],
    [5, 24, 7, 27],
    [27, 24, 29, 27],
    [45, 23, 47, 27],
    [13, 31, 19, 33],
    [35, 31, 40, 33],
  ];
  // furniture: [kind, x0, y0, x1, y1]
  const PROPS = [
    ['table', 27, 18, 28, 19],
    ['bench', 25, 5, 30, 5],
    ['planter', 6, 5, 7, 6],
    ['planter', 10, 5, 11, 6],
    ['bed', 49, 16, 50, 16],
    ['bed', 49, 19, 50, 19],
    ['crate', 24, 31, 25, 32],
    ['crate', 30, 34, 31, 35],
    ['generator', 45, 31, 47, 33],
    ['machine', 4, 31, 5, 32],
    ['core', 5, 18, 6, 19],
    ['dish', 46, 4, 47, 5],
  ];
  // task stations: [kind, x, y] (centres)
  const STATIONS = [
    ['clean', 12.5, 3.5],
    ['wires', 4.5, 8.5],
    ['numbers', 23.5, 2.5],
    ['simon', 32.5, 8.5],
    ['hold', 50.5, 2.5],
    ['wires', 42.5, 8.5],
    ['calib', 2.5, 15.5],
    ['numbers', 51.5, 21.5],
    ['clean', 43.5, 14.5],
    ['calib', 2.5, 35.5],
    ['wires', 11.5, 28.5],
    ['clean', 33.5, 36.5],
    ['hold', 21.5, 28.5],
    ['simon', 51.5, 35.5],
    ['wires', 21.5, 22.5],
    ['numbers', 9.5, 14.5],
  ].map(([kind, x, y], i) => ({ i, kind, x, y }));
  const SPOTS = {
    bell: { x: 28, y: 19 },
    lights: { x: 41.5, y: 28.5 },
    core0: { x: 9.5, y: 22.5 },
    core1: { x: 8.5, y: 36.5 },
  };
  const SPAWN = { x: 28, y: 19, r: 2.6 };

  // T: -1 space, 0 wall, 1 hall, 2+i room i. PR: 1 where furniture stands.
  const T = new Int8Array(W * H).fill(-1);
  const PR = new Uint8Array(W * H);
  const fill = (x0, y0, x1, y1, v) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) T[y * W + x] = v;
  };
  HALLS.forEach(([x0, y0, x1, y1]) => fill(x0, y0, x1, y1, 1));
  ROOMS.forEach(([, x0, y0, x1, y1], i) => fill(x0, y0, x1, y1, 2 + i));
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      if (T[y * W + x] >= 1) continue;
      let near = false;
      for (let dy = -1; dy <= 1 && !near; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < W && yy < H && T[yy * W + xx] >= 1) {
            near = true;
            break;
          }
        }
      if (near) T[y * W + x] = 0;
    }
  PROPS.forEach(([, x0, y0, x1, y1]) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) PR[y * W + x] = 1;
  });

  const tile = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? -1 : T[y * W + x]);
  const opaque = (x, y) => tile(x, y) < 1;
  const solid = (x, y) => opaque(x, y) || PR[y * W + x] === 1;
  function roomAt(x, y) {
    const v = tile(Math.floor(x), Math.floor(y));
    return v >= 2 ? ROOMS[v - 2][0] : v === 1 ? 'hall' : '';
  }

  // Distance a ray travels from (x, y) along (dx, dy) before it enters an opaque tile.
  function ray(x, y, dx, dy, max) {
    let tx = Math.floor(x);
    let ty = Math.floor(y);
    const sx = dx > 0 ? 1 : -1;
    const sy = dy > 0 ? 1 : -1;
    const ddx = dx ? Math.abs(1 / dx) : 1e9;
    const ddy = dy ? Math.abs(1 / dy) : 1e9;
    let nx = dx ? (dx > 0 ? tx + 1 - x : x - tx) * ddx : 1e9;
    let ny = dy ? (dy > 0 ? ty + 1 - y : y - ty) * ddy : 1e9;
    if (opaque(tx, ty)) return 0;
    for (let n = 0; n < 200; n++) {
      let d;
      if (nx < ny) {
        d = nx;
        nx += ddx;
        tx += sx;
      } else {
        d = ny;
        ny += ddy;
        ty += sy;
      }
      if (d >= max) return max;
      if (opaque(tx, ty)) return d;
    }
    return max;
  }
  function los(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay);
    if (d < 0.01) return true;
    return ray(ax, ay, (bx - ax) / d, (by - ay) / d, d) >= d - 0.01;
  }
  // The area seen from (x, y) within radius r: a polygon of ray end points. Rays run a
  // little into the wall they hit, so wall faces are lit too.
  const RAYS = 220;
  function vision(x, y, r) {
    const pts = new Float32Array(RAYS * 2);
    for (let i = 0; i < RAYS; i++) {
      const a = (i / RAYS) * Math.PI * 2;
      const dx = Math.cos(a);
      const dy = Math.sin(a);
      let d = ray(x, y, dx, dy, r);
      if (d < r) d = Math.min(r, d + 0.55);
      pts[i * 2] = x + dx * d;
      pts[i * 2 + 1] = y + dy * d;
    }
    return pts;
  }

  // Move a body of radius rad from (x, y) by (dx, dy), sliding along walls and furniture.
  function move(x, y, dx, dy, rad, ghost) {
    const blocked = ghost ? (tx, ty) => tx < 1 || ty < 1 || tx >= W - 1 || ty >= H - 1 : solid;
    const hit = (px, py) => {
      const x0 = Math.floor(px - rad);
      const x1 = Math.floor(px + rad);
      const y0 = Math.floor(py - rad);
      const y1 = Math.floor(py + rad);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (blocked(tx, ty)) return true;
      return false;
    };
    const step = (px, py, ddx, ddy) => {
      // split long steps so nothing tunnels through a one-tile wall
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(ddx), Math.abs(ddy)) / 0.2));
      for (let i = 0; i < n; i++) {
        if (ddx && !hit(px + ddx / n, py)) px += ddx / n;
        if (ddy && !hit(px, py + ddy / n)) py += ddy / n;
      }
      return [px, py];
    };
    return step(x, y, dx, dy);
  }

  // ---------------------------------------------------------------- the map image
  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))));
    return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
  }
  function px(g, x, y, w, h, c) {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  }

  function drawProp(g, kind, x0, y0, x1, y1) {
    const X = x0 * TS;
    const Y = y0 * TS;
    const w = (x1 - x0 + 1) * TS;
    const h = (y1 - y0 + 1) * TS;
    px(g, X + 2, Y + 4, w - 2, h - 2, 'rgba(0,0,0,.35)'); // shadow
    switch (kind) {
      case 'table':
        px(g, X + 1, Y + 1, w - 2, h - 4, '#8a95b0');
        px(g, X + 2, Y + 2, w - 4, h - 7, '#b3c0d8');
        px(g, X + 1, Y + h - 4, w - 2, 3, '#566c86');
        break;
      case 'bench':
        px(g, X, Y + 2, w, h - 5, '#94b0c2');
        px(g, X, Y + h - 4, w, 3, '#566c86');
        for (let i = 0; i < w / TS; i++) {
          px(g, X + i * TS + 3, Y + 4, 4, 5, ['#73eff7', '#a7f070', '#ef7d57'][i % 3]);
          px(g, X + i * TS + 9, Y + 5, 3, 4, '#f4f4f4');
        }
        break;
      case 'planter':
        px(g, X + 1, Y + 6, w - 2, h - 7, '#8f563b');
        px(g, X + 2, Y + 7, w - 4, 4, '#5e3a24');
        for (let i = 0; i < 6; i++) {
          const lx = X + 3 + ((i * 5) % (w - 6));
          px(g, lx, Y + 1 + (i % 2) * 3, 4, 6, i % 2 ? '#38b764' : '#a7f070');
        }
        break;
      case 'bed':
        px(g, X + 1, Y + 2, w - 2, h - 4, '#f4f4f4');
        px(g, X + 1, Y + 2, 8, h - 4, '#94b0c2');
        px(g, X + 1, Y + h - 3, w - 2, 2, '#566c86');
        break;
      case 'crate':
        px(g, X + 1, Y + 1, w - 2, h - 2, '#c58a3f');
        px(g, X + 3, Y + 3, w - 6, h - 6, '#8f563b');
        g.strokeStyle = '#c58a3f';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(X + 3, Y + 3);
        g.lineTo(X + w - 3, Y + h - 3);
        g.stroke();
        break;
      case 'generator':
        px(g, X + 1, Y + 1, w - 2, h - 2, '#333c57');
        px(g, X + 4, Y + 4, w - 8, h - 8, '#ffcd75');
        px(g, X + 8, Y + 8, w - 16, h - 16, '#ef7d57');
        break;
      case 'machine':
        px(g, X + 1, Y + 1, w - 2, h - 2, '#566c86');
        px(g, X + 4, Y + 4, w - 8, 6, '#1a1c2c');
        px(g, X + 6, Y + 6, 4, 2, '#a7f070');
        px(g, X + 4, Y + h - 8, w - 8, 3, '#94b0c2');
        break;
      case 'core':
        px(g, X + 1, Y + 1, w - 2, h - 2, '#5d275d');
        px(g, X + 5, Y + 5, w - 10, h - 10, '#b13e53');
        px(g, X + 10, Y + 10, w - 20, h - 20, '#ffcd75');
        break;
      case 'dish':
        px(g, X + 1, Y + 1, w - 2, h - 2, '#94b0c2');
        px(g, X + 5, Y + 5, w - 10, h - 10, '#f4f4f4');
        px(g, X + w / 2 - 2, Y + h / 2 - 2, 4, 4, '#3b5dc9');
        break;
      default:
    }
  }
  // a console on the floor; the screen colour tells the task kind
  const SCREEN = { wires: '#ffcd75', numbers: '#73eff7', hold: '#a7f070', calib: '#ef7d57', simon: '#f77bb5', clean: '#94b0c2', bell: '#b13e53', lights: '#ffcd75', core0: '#ef7d57', core1: '#ef7d57' };
  function drawConsole(g, x, y, kind) {
    const X = Math.round(x * TS - 7);
    const Y = Math.round(y * TS - 7);
    px(g, X + 1, Y + 3, 14, 13, 'rgba(0,0,0,.35)');
    px(g, X, Y, 14, 12, '#1a1c2c');
    px(g, X + 1, Y + 1, 12, 10, '#566c86');
    px(g, X + 2, Y + 2, 10, 6, '#29366f');
    px(g, X + 3, Y + 3, 8, 4, SCREEN[kind] || '#73eff7');
    px(g, X + 3, Y + 9, 2, 1, '#b13e53');
    px(g, X + 6, Y + 9, 2, 1, '#a7f070');
  }

  let img = null;
  function image() {
    if (img) return img;
    const c = document.createElement('canvas');
    c.width = W * TS;
    c.height = H * TS;
    const g = c.getContext('2d');
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const v = T[y * W + x];
        const X = x * TS;
        const Y = y * TS;
        if (v >= 2) {
          const base = ROOMS[v - 2][5];
          px(g, X, Y, TS, TS, (x + y) % 2 ? base : shade(base, -0.06));
          px(g, X, Y + TS - 1, TS, 1, shade(base, -0.25));
          px(g, X + TS - 1, Y, 1, TS, shade(base, -0.25));
          if (hash(x, y) > 0.86) px(g, X + 4 + ((hash(y, x) * 8) | 0), Y + 5, 2, 2, shade(base, 0.12));
        } else if (v === 1) {
          px(g, X, Y, TS, TS, '#30364d');
          for (let i = 0; i < TS; i += 4) px(g, X + i, Y, 2, TS, '#3a415c');
          px(g, X, Y + TS - 1, TS, 1, '#262a3d');
        } else if (v === 0) {
          const below = tile(x, y + 1) >= 1;
          px(g, X, Y, TS, TS, '#1f2440');
          px(g, X, Y, TS, 2, '#333c57');
          if (below) {
            px(g, X, Y + 5, TS, TS - 5, '#566c86');
            px(g, X, Y + 5, TS, 2, '#94b0c2');
            px(g, X, Y + TS - 3, TS, 3, '#333c57');
            if (x % 3 === 0) px(g, X + 6, Y + 9, 3, 2, '#29366f');
          }
        }
      }
    PROPS.forEach(p => drawProp(g, ...p));
    STATIONS.forEach(s => drawConsole(g, s.x, s.y, s.kind));
    drawConsole(g, SPOTS.lights.x, SPOTS.lights.y, 'lights');
    drawConsole(g, SPOTS.core0.x, SPOTS.core0.y, 'core0');
    drawConsole(g, SPOTS.core1.x, SPOTS.core1.y, 'core1');
    // the alarm bell sits on the hub table
    const bx = SPOTS.bell.x * TS;
    const by = SPOTS.bell.y * TS;
    px(g, bx - 6, by - 4, 12, 8, '#1a1c2c');
    px(g, bx - 5, by - 6, 10, 8, '#b13e53');
    px(g, bx - 3, by - 5, 4, 2, '#ef7d57');
    img = c;
    return c;
  }

  window.MOON_MAP = { W, H, TS, ROOMS, HALLS, PROPS, STATIONS, SPOTS, SPAWN, T, tile, opaque, solid, roomAt, ray, los, vision, move, image, shade };
})();

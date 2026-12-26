// Heart Parade: one floor of the school seen from the side, a long hallway drawn once into a
// canvas (16 px per unit). A stairwell closes each end. The game scrolls along it.
//
//   SCHOOL.floor(k, len, floors) -> canvas of len*16 × FH*16 (k = 0 for the ground floor)
//   SCHOOL.FH: hallway height in units; SCHOOL.FEET: where feet stand; SCHOOL.STAIR: stairwell width
(function () {
  const U = 16;
  const FH = 7;
  const FEET = 6.3;
  const STAIR = 4;
  const C = {
    ink: '#1a1c2c',
    ceil: '#d9c4ac',
    ceilD: '#b99d82',
    lamp: '#fff4d6',
    wall: '#f3e3cf',
    wallD: '#e6cfb4',
    trim: '#c28569',
    floor: '#b0754f',
    floorL: '#c98a5e',
    floorD: '#7a4a32',
    sky: '#73eff7',
    skyD: '#41a6f6',
    frame: '#f4f4f4',
    door: '#8f563b',
    locker: '#41a6f6',
    lockerD: '#3b5dc9',
    cork: '#d6a06e',
    pink: '#f77bb5',
    gold: '#ffcd75',
    red: '#e43b44',
    green: '#38b764',
    lime: '#a7f070',
    pot: '#b86f3c',
    stair: '#d6b38e',
    stairD: '#a9845f',
    rail: '#566c86',
    well: '#c9b49c',
  };
  // each floor has its own wall colour, so you can tell at a glance where you are
  const WALLS = [
    ['#f3e3cf', '#e6cfb4'],
    ['#dcefd8', '#c3dcbf'],
    ['#e3e0f5', '#cbc6e6'],
  ];
  const cache = new Map();
  function floor(k, len, floors = 3) {
    const key = `${k}|${len}|${floors}`;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement('canvas');
    c.width = len * U;
    c.height = FH * U;
    const g = c.getContext('2d');
    const px = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
    };
    const [wall, wallD] = WALLS[k % WALLS.length];
    const fy = 5.6 * U; // top of the floor
    // ceiling with lamps
    px(0, 0, c.width, U * 0.7, C.ceil);
    px(0, U * 0.7 - 3, c.width, 3, C.ceilD);
    for (let x = 4; x < len - 4; x += 6) {
      px(x * U, U * 0.7, U * 1.6, 4, C.ink);
      px(x * U + 2, U * 0.7 + 1, U * 1.6 - 4, 2, C.lamp);
    }
    // wall with a darker band at the bottom
    px(0, U * 0.7, c.width, fy - U * 0.7, wall);
    px(0, fy - U * 1.2, c.width, U * 1.2, wallD);
    px(0, fy - U * 1.2, c.width, 2, C.trim);
    // things on the wall
    const items = ['door', 'win', 'locker', 'win', 'board', 'door', 'win', 'plant', 'locker', 'win', 'door', 'fountain'];
    let n = k * 4;
    for (let x = STAIR + 1.5; x < len - STAIR - 3; ) {
      const kind = items[n % items.length];
      const w = { door: 2.6, win: 3, locker: 3, board: 3, plant: 1.4, fountain: 1.6 }[kind];
      draw(px, g, kind, x * U, fy, k, n);
      x += w + 1.4;
      n++;
    }
    // the floor: boards with a little depth
    px(0, fy, c.width, FH * U - fy, C.floor);
    px(0, fy, c.width, 3, C.floorL);
    for (let y = fy + 7; y < FH * U; y += 7) px(0, y, c.width, 1, C.floorD);
    for (let x = 0; x < c.width; x += U * 2.5) px(x + ((k * 9) % 20), fy + 3, 1, FH * U - fy, C.floorD);
    // stairwells at both ends
    stairwell(px, g, 0, fy, k, floors, -1);
    stairwell(px, g, (len - STAIR) * U, fy, k, floors, 1);
    cache.set(key, c);
    return c;
  }

  // side: -1 = the left end, 1 = the right end. Steps up go toward the outer wall,
  // the way down is an opening with a rail.
  function stairwell(px, g, X, fy, k, floors, side) {
    const w = STAIR * U;
    px(X, U * 0.7, w, fy - U * 0.7, C.well);
    px(side < 0 ? X + w - 3 : X, U * 0.7, 3, fy - U * 0.7, C.trim);
    // up
    if (k < floors - 1) {
      const steps = 8;
      for (let i = 0; i < steps; i++) {
        const sx = side > 0 ? X + w * 0.15 + (i * w * 0.8) / steps : X + w * 0.85 - ((i + 1) * w * 0.8) / steps;
        const sy = fy - ((i + 1) * (fy - U * 0.9)) / steps;
        px(sx, sy, (w * 0.8) / steps + 1, fy - sy, C.stairD);
        px(sx, sy, (w * 0.8) / steps + 1, 3, C.stair);
      }
      g.strokeStyle = C.rail;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(side > 0 ? X + w * 0.15 : X + w * 0.85, fy - U * 1.4);
      g.lineTo(side > 0 ? X + w * 0.95 : X + w * 0.05, U * 0.9 - U * 0.5);
      g.stroke();
    }
    // down: a dark opening in the floor with a rail
    if (k > 0) {
      const ox = side > 0 ? X + w * 0.1 : X + w * 0.2;
      px(ox, fy, w * 0.7, U * 0.9, '#5d3a2a');
      px(ox + 3, fy + 3, w * 0.7 - 6, U * 0.9 - 3, '#3b2418');
      for (let i = 0; i < 3; i++) px(ox + 6 + i * 12, fy + 8 + i * 4, 10, 3, C.stairD);
      px(ox, fy - U * 1.1, w * 0.7, 2, C.rail);
      for (let i = 0; i <= 4; i++) px(ox + (i * (w * 0.7 - 2)) / 4, fy - U * 1.1, 2, U * 1.1, C.rail);
    }
    // a sign: which floors this stairwell leads to
    const sx = X + w / 2 - U * 1.1;
    px(sx, U * 1.2, U * 2.2, U * 1.3, C.ink);
    px(sx + 2, U * 1.2 + 2, U * 2.2 - 4, U * 1.3 - 4, '#38b764');
    g.fillStyle = C.frame;
    g.font = `bold ${Math.round(U * 0.5)}px monospace`;
    g.textBaseline = 'top';
    const up = k < floors - 1 ? `▲${k + 2}F` : '';
    const dn = k > 0 ? `▼${k}F` : '';
    g.fillText(up || dn, sx + 5, U * 1.3);
    if (up && dn) g.fillText(dn, sx + 5, U * 1.85);
  }

  function draw(px, g, kind, X, fl, k, n) {
    if (kind === 'win') {
      const w = U * 3;
      const t = U * 1.5;
      const h = U * 2.2;
      px(X, t, w, h, C.frame);
      px(X + 3, t + 3, w - 6, h - 6, C.sky);
      px(X + 3, t + h - 10, w - 6, 7, C.skyD);
      px(X + w / 2 - 1, t, 3, h, C.frame);
      px(X + 6, t + 6, 4, 8, '#f4f4f4');
      // a cloud
      px(X + w * 0.6, t + 8, 12, 4, '#f4f4f4');
    } else if (kind === 'door') {
      const w = U * 2.6;
      const h = U * 3.8;
      px(X, fl - h, w, h, C.ink);
      px(X + 3, fl - h + 3, w - 6, h - 3, C.door);
      px(X + 6, fl - h + 7, w - 12, U * 1.1, C.sky);
      px(X + w - 10, fl - h * 0.45, 4, 4, C.gold);
      px(X + w / 2 - U * 0.8, fl - h - U * 0.8, U * 1.6, U * 0.65, C.frame);
      g.fillStyle = C.ink;
      g.font = `bold ${Math.round(U * 0.5)}px monospace`;
      g.textBaseline = 'top';
      g.fillText(`${k + 1}-${'ABCDE'[n % 5]}`, X + w / 2 - U * 0.65, fl - h - U * 0.75);
    } else if (kind === 'locker') {
      const w = U * 3;
      const h = U * 3;
      px(X, fl - h, w, h, C.ink);
      for (let i = 0; i < 4; i++) {
        const lw = (w - 4) / 4;
        const lx = X + 2 + i * lw;
        px(lx, fl - h + 2, lw - 1, h - 2, C.locker);
        px(lx + 3, fl - h + 7, lw - 7, 1, C.lockerD);
        px(lx + 3, fl - h + 10, lw - 7, 1, C.lockerD);
        px(lx + lw - 5, fl - h * 0.5, 2, 5, C.gold);
      }
    } else if (kind === 'board') {
      const w = U * 3;
      const t = U * 1.6;
      const h = U * 2;
      px(X, t, w, h, C.door);
      px(X + 3, t + 3, w - 6, h - 6, C.cork);
      px(X + 8, t + 7, 12, 10, C.frame);
      px(X + 24, t + 9, 11, 12, C.pink);
      px(X + 12, t + 21, 14, 6, C.gold);
      px(X + 12, t + 5, 3, 3, C.red);
    } else if (kind === 'plant') {
      px(X + 4, fl - 11, 15, 11, C.ink);
      px(X + 5, fl - 10, 13, 10, C.pot);
      px(X + 1, fl - 32, 21, 22, C.ink);
      px(X + 2, fl - 31, 19, 20, C.green);
      px(X + 5, fl - 28, 6, 6, C.lime);
      px(X + 14, fl - 21, 5, 5, C.lime);
    } else if (kind === 'fountain') {
      px(X, fl - U * 1.8, U * 1.6, U * 1.8, C.ink);
      px(X + 2, fl - U * 1.8 + 2, U * 1.6 - 4, U * 1.8 - 2, '#94b0c2');
      px(X + 4, fl - U * 1.8 + 5, U * 1.6 - 8, 5, '#566c86');
      px(X + U * 0.7, fl - U * 1.8 - 4, 3, 5, '#566c86');
    }
  }

  window.SCHOOL = { U, FH, FEET, STAIR, floor };
})();

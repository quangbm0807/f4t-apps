// Pixel Fishing map pack (see worlds.js): a lake in the Swiss Alps ('swiss', ids sw…) and the Grand Canal of Venice ('venice', ids ve…).
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  const TAU = Math.PI * 2;

  // ================================================================ colours and small shapes
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // a mixed colour that stays a #hex, so it can be mixed or made see-through again
  const mix = (a, b, t) => {
    const [p, q] = [rgb(a), rgb(b)];
    return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
  };
  const AIR = { night: ['#131b40', 0.62], dawn: ['#b87890', 0.32], day: ['#ffffff', 0], dusk: ['#43265a', 0.48] };
  const tone = (E, col) => mix(col, ...AIR[E.ph]);
  const lit = (E, col) => mix(tone(E, col), '#ffffff', 0.16);
  const low = (E, col) => mix(tone(E, col), '#10142e', 0.26);
  const poly = (c, col, pts) => {
    c.fillStyle = col;
    c.beginPath();
    pts.forEach(p => c.lineTo(p[0], p[1]));
    c.closePath();
    c.fill();
  };
  const seg = (c, col, w, ...p) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.stroke();
  };
  const box = (c, col, x, y, w, h) => {
    c.fillStyle = col;
    c.fillRect(x, y, w, h);
  };
  // a pointed or round-headed opening, its foot at (x, y)
  const arch = (c, col, x, y, w, h, gothic) => {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.lineTo(x - w / 2, y - h + w * 0.6);
    if (gothic) {
      c.quadraticCurveTo(x - w / 2, y - h + w * 0.2, x, y - h - w * 0.15);
      c.quadraticCurveTo(x + w / 2, y - h + w * 0.2, x + w / 2, y - h + w * 0.6);
    } else c.bezierCurveTo(x - w / 2, y - h - w * 0.1, x + w / 2, y - h - w * 0.1, x + w / 2, y - h + w * 0.6);
    c.lineTo(x + w / 2, y);
    c.fill();
  };
  const PANE = '#ffd88a';
  const dim = E => (E.ph === 'dawn' ? '#4a3a52' : '#3c4658');
  // a soft light around a lamp or a window after dark
  const halo = (c, E, x, y, r, col = '#ffc86a') => E.dark && c.drawImage(E.h.glow(col, 64), x - r, y - r, r * 2, r * 2);

  // ================================================================ the Alps
  const SNOW = {
    night: { rockL: '#53649a', rockD: '#28345f', snowL: '#c4d4f4', snowD: '#6f86bc', haze: '#3a5290' },
    dawn: { rockL: '#d08a78', rockD: '#665080', snowL: '#ffdcc0', snowD: '#b08ab4', haze: '#e0a090' },
    day: { rockL: '#a59a98', rockD: '#5f6d8c', snowL: '#ffffff', snowD: '#b2c8ea', haze: '#b8d8f4' },
    dusk: { rockL: '#d87a62', rockD: '#4c3866', snowL: '#ffc09a', snowD: '#8c6c9e', haze: '#a85c80' },
  };
  // a line from a to b that breaks like rock
  function jag(rnd, a, b, n, k) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = i / n;
      out.push([a[0] + (b[0] - a[0]) * t + (i ? (rnd() - 0.5) * k : 0), a[1] + (b[1] - a[1]) * t + (i ? (rnd() - 0.5) * k * 1.1 : 0)]);
    }
    return out;
  }
  // one snowy peak with a sunny and a shaded side
  function peak(c, rnd, x, base, w, h, P, sunRight, cap = 0.62) {
    const top = [x, base - h];
    const L = jag(rnd, [x - w / 2, base], top, 9, h * 0.075);
    const R = jag(rnd, top, [x + w / 2, base], 9, h * 0.075);
    const M = jag(rnd, top, [x + w * 0.06, base], 7, w * 0.07);
    const foot = [x + w * 0.06, base];
    const [a, b] = sunRight ? [P.rockD, P.rockL] : [P.rockL, P.rockD];
    const [sa, sb] = sunRight ? [P.snowD, P.snowL] : [P.snowL, P.snowD];
    const left = [...L, ...M, foot];
    const right = [...R, [x + w / 2, base], foot, ...M.slice(1).reverse()];
    poly(c, a, left);
    poly(c, b, right);
    // snow down to a torn edge
    [[left, sa, -1], [right, sb, 1]].forEach(([shape, col, d]) => {
      c.save();
      c.beginPath();
      shape.forEach(p => c.lineTo(...p));
      c.clip();
      const edge = [[x - d * w * 0.2, base - h * 1.1], [x - d * w * 0.2, base - h * (1 - cap)]];
      for (let i = 0; i <= 8; i++) edge.push([x + d * (i / 8) * w * 0.5, base - h * (1 - cap) - h * (i % 2 ? -0.13 : 0.1) * (0.5 + rnd()) + h * 0.06]);
      edge.push([x + d * w * 0.6, base - h * 1.1]);
      poly(c, col, edge);
      c.restore();
    });
  }
  // the Matterhorn: a crooked tooth of rock with one ridge running straight at us
  const HORN_L = [[-1.05, 0], [-0.8, 0.1], [-0.62, 0.22], [-0.47, 0.33], [-0.36, 0.46], [-0.285, 0.57], [-0.235, 0.68], [-0.19, 0.76], [-0.15, 0.86], [-0.1, 0.94], [-0.05, 0.99]];
  const HORN_R = [[-0.05, 0.99], [0.02, 1], [0.065, 0.975], [0.085, 0.9], [0.13, 0.8], [0.15, 0.7], [0.2, 0.61], [0.31, 0.53], [0.37, 0.43], [0.52, 0.32], [0.7, 0.18], [0.86, 0.09], [1.05, 0]];
  const HORN_M = [[-0.05, 0.99], [-0.03, 0.9], [-0.055, 0.82], [-0.02, 0.7], [-0.045, 0.6], [0.0, 0.48], [-0.03, 0.38], [0.03, 0.25], [0.0, 0.12], [0.06, 0]];
  function matterhorn(c, E, x, base, hw, h) {
    const P = SNOW[E.ph];
    const right = E.ph === 'dusk';
    const rnd = E.h.rng(4478);
    const at = p => [x + p[0] * hw, base - p[1] * h];
    const L = [...HORN_L, ...HORN_M.slice(1)].map(at);
    const R = [...HORN_R, ...HORN_M.slice(1).reverse()].map(at);
    [[L, !right, -1], [R, right, 1]].forEach(([S, sun, d]) => {
      const rock = sun ? P.rockL : P.rockD;
      const snow = sun ? P.snowL : P.snowD;
      poly(c, E.h.lin(c, base - h, base, [[0, mix(rock, '#ffffff', sun ? 0.1 : 0.02)], [0.6, rock], [1, mix(rock, P.haze, 0.4)]]), S);
      c.save();
      c.beginPath();
      S.forEach(p => c.lineTo(...p));
      c.clip();
      // slanted bands of rock, and snow lying on every ledge
      for (let i = 0; i < 26; i++) {
        const v = 0.2 + (i / 26) * 0.76;
        const half = 0.06 + (1 - v) * 0.72;
        const u0 = d * rnd() * half * 0.8;
        const lx = (0.05 + rnd() * 0.16) * (1.25 - v) * hw;
        const [px, py] = at([u0, v]);
        const drop = lx * (0.34 + rnd() * 0.25);
        const th = h * (0.008 + rnd() * 0.016);
        poly(c, i % 3 ? snow : mix(rock, '#1a1e3c', 0.28), [[px, py], [px + d * lx, py + drop], [px + d * lx * 0.7, py + drop + th], [px + d * lx * 0.25, py + drop * 0.35 + th * 1.5]]);
      }
      // couloirs that fan out into the snowfields
      for (let i = 0; i < 9; i++) {
        const u = d * (0.03 + i * 0.075);
        const [px, py] = at([u, 0.74 - i * 0.06 + rnd() * 0.04]);
        const [qx, qy] = at([u + d * (0.12 + i * 0.03), 0.02]);
        poly(c, snow, [[px, py], [px + d * hw * 0.012, py], [px + (qx - px) * 0.5 + hw * 0.012, (py + qy) / 2], [qx + hw * 0.055, qy], [qx - hw * 0.045, qy], [px + (qx - px) * 0.45 - hw * 0.008, (py + qy) / 2]]);
      }
      const F = [];
      for (let i = 0; i <= 16; i++) F.push(at([d * (i / 16) * 1.1, (i % 2 ? 0.2 : 0.3) * (1 - (i / 16) * 0.55) + rnd() * 0.05]));
      poly(c, snow, [at([-d * 0.1, 0]), at([-d * 0.1, 0.24]), ...F, at([d * 1.2, 0])]);
      c.restore();
    });
    // the crest catches the light; snow on the summit roof
    seg(c, E.h.rgba(P.snowL, 0.75), Math.max(0.8, h * 0.006), ...HORN_M.slice(0, 7).map(at).flat());
    poly(c, P.snowL, [[-0.1, 0.94], [-0.05, 0.99], [0.02, 1], [0.05, 0.978], [0.0, 0.955], [-0.05, 0.94], [-0.09, 0.9]].map(at));
    // haze where it meets the forests
    c.fillStyle = E.h.lin(c, base - h * 0.36, base, [[0, E.h.rgba(P.haze, 0)], [1, E.h.rgba(P.haze, 0.55)]]);
    c.fillRect(x - hw * 1.1, base - h * 0.36, hw * 2.2, h * 0.36);
  }
  // meadows and forests between the lake and the snow
  function slope(c, E, yAt, cols) {
    c.beginPath();
    c.moveTo(0, E.HZ + 8);
    for (let x = 0; x < E.W + 8; x += 8) c.lineTo(x, yAt(x));
    c.lineTo(E.W + 8, E.HZ + 8);
    c.closePath();
    c.fillStyle = E.h.lin(c, E.HZ * 0.72, E.HZ + 8, [[0, cols[0]], [1, cols[1]]]);
    c.fill();
  }
  const MEADOW = '#7cc063';
  const FOREST = '#2f7258';
  function swissFar(c, E) {
    const { W: w, HZ } = E;
    const P = SNOW[E.ph];
    const fade = (a, b, d) => ({ rockL: mix(P.rockL, P.haze, a), rockD: mix(P.rockD, P.haze, a), snowL: mix(P.snowL, P.haze, b), snowD: mix(P.snowD, P.haze, d) });
    const F = fade(0.5, 0.22, 0.35);
    const N = fade(0.22, 0.06, 0.14);
    const rnd = E.h.rng(1865);
    const right = E.ph === 'dusk';
    const n = E.more(8);
    for (let i = 0; i < n; i++) {
      const h = HZ * (0.34 + rnd() * 0.16);
      peak(c, rnd, w * ((i + 0.3) / n) + rnd() * 20, HZ, h * (1.7 + rnd() * 0.5), h, F, right, 0.66);
    }
    const mx = w * 0.5;
    const hw = Math.min(w * 0.42, HZ * 0.98);
    const side = [[-1.5, 0.46], [-0.98, 0.4], [1.02, 0.44], [1.55, 0.5]];
    if (w >= 1000) side.push([-2.2, 0.5], [2.25, 0.42], [-3, 0.42], [3, 0.5]);
    side.forEach(([u, v]) => peak(c, rnd, mx + u * hw, HZ, HZ * v * 2.1, HZ * v, N, right));
    matterhorn(c, E, mx, HZ, hw, HZ * 0.83);
    const wave = (a, b, f, o) => x => HZ - HZ * a - HZ * b * Math.sin(x / f + o) - HZ * b * 0.4 * Math.sin(x / (f * 0.36) + o * 2);
    const green = (col, k) => mix(mix(tone(E, col), P.haze, k), P.snowD, E.snow ? 0.6 : 0);
    slope(c, E, wave(0.17, 0.035, 92, 0.7), [green(FOREST, 0.42), green(FOREST, 0.25)]);
    slope(c, E, wave(0.1, 0.028, 66, 2.6), [green(MEADOW, 0.25), green(MEADOW, 0.1)]);
  }

  // a wooden chalet, gable to the lake: stone foot, balcony full of geraniums, a wide roof
  function chalet(c, E, x, base, s, rnd, wood) {
    const X = a => x + a * s;
    const Y = b => base - b * s;
    const wd = tone(E, wood);
    const dk = low(E, wood);
    box(c, dk, X(8), Y(41), 5 * s, 12 * s); // chimney
    box(c, E.snow ? tone(E, '#ffffff') : low(E, '#8a8078'), X(7), Y(43), 7 * s, 2.4 * s);
    poly(c, E.h.lin(c, Y(34), Y(0), [[0, dk], [0.35, wd], [1, wd]]), [[X(-21), Y(0)], [X(-21), Y(21)], [X(0), Y(35)], [X(21), Y(21)], [X(21), Y(0)]]);
    for (let i = 1; i < 5; i++) seg(c, E.h.rgba(dk, 0.55), 0.6 * s, X(-21), Y(7 + i * 3.4), X(21), Y(7 + i * 3.4));
    box(c, E.h.lin(c, Y(8), Y(0), [[0, lit(E, '#efe6d6')], [1, tone(E, '#cfc4b2')]]), X(-21), Y(8), 42 * s, 8 * s);
    const win = (a, b, w, h, on) => {
      const glowing = E.dark && on;
      if (glowing) halo(c, E, X(a), Y(b + h / 2), 9 * s);
      [-1, 1].forEach(d => box(c, tone(E, '#c23a34'), X(a + d * (w * 0.5 + 1.1) - 1.1), Y(b + h), 2.2 * s, h * s));
      box(c, lit(E, '#fffaf0'), X(a - w / 2 - 0.5), Y(b + h + 0.5), (w + 1) * s, (h + 1) * s);
      box(c, glowing ? PANE : tone(E, '#54708c'), X(a - w / 2), Y(b + h), w * s, h * s);
      seg(c, lit(E, '#fffaf0'), 0.6 * s, X(a), Y(b), X(a), Y(b + h));
    };
    win(-12, 2, 4.4, 4.4, rnd() < 0.7);
    win(12, 2, 4.4, 4.4, rnd() < 0.7);
    arch(c, low(E, '#6a3a20'), X(0), Y(0), 6 * s, 7.4 * s);
    win(-11, 14, 4.4, 5.4, rnd() < 0.8);
    win(0, 14, 5, 5.8, true);
    win(11, 14, 4.4, 5.4, rnd() < 0.8);
    win(0, 24.5, 4, 4.2, rnd() < 0.6);
    // balcony, then the flowers over its rail
    box(c, dk, X(-19), Y(13.4), 38 * s, 4.6 * s);
    for (let i = 0; i < 13; i++) box(c, lit(E, wood), X(-18.4 + i * 2.95), Y(13), 1.5 * s, 3.8 * s);
    for (let i = 0; i < 24; i++) E.h.ell(c, X(-18.6 + i * 1.62), Y(12.4 + (i % 3) * 0.3), 1.35 * s, 1.1 * s, tone(E, '#4a9a4a'));
    for (let i = 0; i < 24; i++) E.h.ell(c, X(-18.6 + i * 1.62), Y(13.8 + ((i * 7) % 4) * 0.36), 1.05 * s, s, mix(tone(E, ['#ff3a48', '#ff6a8a', '#e8283a'][i % 3]), '#ff3a48', E.dark ? 0.25 : 0));
    // the roof
    poly(c, E.snow ? tone(E, '#f6faff') : tone(E, '#6a4630'), [[X(-30), Y(16)], [X(0), Y(38)], [X(30), Y(16)], [X(30), Y(19.5)], [X(0), Y(42)], [X(-30), Y(19.5)]]);
    if (E.snow) poly(c, tone(E, '#ffffff'), [[X(-31), Y(19)], [X(0), Y(41.5)], [X(31), Y(19)], [X(30.5), Y(22)], [X(0), Y(45.5)], [X(-30.5), Y(22)]]);
    else seg(c, lit(E, '#a8724a'), 1.1 * s, X(-30), Y(19.6), X(0), Y(42), X(30), Y(19.6));
    seg(c, dk, 0.9 * s, X(-30), Y(16), X(0), Y(38), X(30), Y(16));
  }
  // a white village church with a needle spire
  function church(c, E, x, base, s) {
    const X = a => x + a * s;
    const Y = b => base - b * s;
    const wall = E.h.lin(c, Y(40), Y(0), [[0, lit(E, '#f8f2e6')], [1, tone(E, '#d8cdbc')]]);
    box(c, wall, X(4), Y(16), 26 * s, 16 * s);
    poly(c, E.snow ? tone(E, '#f4f9ff') : tone(E, '#8a4a3c'), [[X(2), Y(15)], [X(6), Y(27)], [X(28), Y(27)], [X(33), Y(15)]]);
    box(c, wall, X(-6), Y(38), 12 * s, 38 * s);
    box(c, E.h.rgba(low(E, '#8a7a70'), 0.35), X(2), Y(38), 4 * s, 38 * s);
    poly(c, tone(E, '#a8483c'), [[X(-8), Y(37)], [X(-3), Y(48)], [X(0), Y(72)], [X(3), Y(48)], [X(8), Y(37)]]);
    poly(c, low(E, '#a8483c'), [[X(1), Y(37)], [X(1), Y(48)], [X(0), Y(72)], [X(3), Y(48)], [X(8), Y(37)]]);
    E.h.ell(c, X(0), Y(73), 1.3 * s, 1.3 * s, '#ffd86a');
    halo(c, E, X(0), Y(30), 10 * s);
    arch(c, E.dark ? PANE : dim(E), X(0), Y(26), 4.4 * s, 8 * s);
    [10, 17, 24].forEach(a => arch(c, E.dark ? PANE : dim(E), X(a), Y(4), 3.4 * s, 8 * s));
  }
  // a castle standing in the lake on its own rock: round towers, a square keep, warm tiled roofs
  function lakeCastle(c, E, x, base, s) {
    const X = a => x + a * s;
    const Y = b => base - b * s;
    const st = '#dccfb4';
    const tile = E.snow ? '#eef4fc' : '#a4523a';
    const wall = (a, w, h, k = 0) => box(c, E.h.lin(c, Y(h), Y(0), [[0, mix(lit(E, st), '#3a3050', k)], [1, mix(tone(E, '#a89a84'), '#3a3050', k)]]), X(a), Y(h), w * s, h * s);
    const slit = (a, b, w = 2, h = 5, on = 1) => {
      if (E.dark && on) halo(c, E, X(a), Y(b + h / 2), 7 * s);
      arch(c, E.dark && on ? PANE : dim(E), X(a), Y(b), w * s, h * s);
    };
    const hip = (a, w, h, up, over = 2.4) => {
      poly(c, tone(E, tile), [[X(a - over), Y(h)], [X(a + w * 0.32), Y(h + up)], [X(a + w * 0.68), Y(h + up)], [X(a + w + over), Y(h)]]);
      poly(c, low(E, tile), [[X(a + w * 0.5), Y(h)], [X(a + w * 0.68), Y(h + up)], [X(a + w + over), Y(h)]]);
      seg(c, low(E, '#5a3a30'), 0.9 * s, X(a - over), Y(h), X(a + w + over), Y(h));
    };
    const side = (a, r, cols) => {
      const g = c.createLinearGradient(X(a - r), 0, X(a + r), 0);
      cols.forEach((q, i) => g.addColorStop([0, 0.35, 1][i], q));
      return g;
    };
    const round = (a, r, h, up) => {
      box(c, side(a, r, [tone(E, '#c8baa0'), lit(E, '#efe4cc'), low(E, '#a4967e')]), X(a - r), Y(h), r * 2 * s, h * s);
      box(c, lit(E, '#f0e6d0'), X(a - r - 1), Y(h + 1), (r * 2 + 2) * s, 3 * s);
      for (let i = 0; i < 5; i++) box(c, low(E, '#8a7c68'), X(a - r + (i + 0.3) * (r / 2.6)), Y(h - 2), 1.1 * s, 1.8 * s);
      c.fillStyle = side(a, r, [tone(E, tile), lit(E, tile), low(E, tile)]);
      c.beginPath();
      c.moveTo(X(a - r - 2.4), Y(h));
      c.quadraticCurveTo(X(a - r * 0.3), Y(h + up * 0.4), X(a), Y(h + up));
      c.quadraticCurveTo(X(a + r * 0.3), Y(h + up * 0.4), X(a + r + 2.4), Y(h));
      c.fill();
      E.h.ell(c, X(a), Y(h + up + 1), 0.9 * s, 1.3 * s, '#ffd86a');
      slit(a - r * 0.2, h * 0.62);
      slit(a + r * 0.3, h * 0.3, 1.8, 4.4, 0);
    };
    // back row: the keep and the great halls
    wall(-14, 22, 66, 0.06);
    box(c, E.h.rgba(low(E, '#7a6c5c'), 0.35), X(2), Y(66), 6 * s, 66 * s);
    for (let i = 0; i < 6; i++) box(c, lit(E, st), X(-15 + i * 4.3), Y(69), 2.6 * s, 4 * s);
    hip(-12.5, 19, 67, 19, 0.6);
    slit(-8, 48, 2.6, 6);
    slit(-1, 48, 2.6, 6);
    wall(-50, 34, 34, 0.04);
    hip(-50, 34, 34, 15);
    wall(10, 36, 38, 0.04);
    hip(10, 36, 38, 14);
    [16, 23, 30, 37].forEach((a, i) => slit(a, 25, 2.6, 6.4, i !== 2));
    round(47, 7.5, 40, 22);
    // front row: curtain wall between its towers
    wall(-62, 116, 21);
    for (let i = 0; i < 24; i++) box(c, lit(E, st), X(-61 + i * 4.8), Y(23.4), 2.7 * s, 3 * s);
    seg(c, E.h.rgba(low(E, '#8a7a68'), 0.4), 0.7 * s, X(-62), Y(12), X(54), Y(12));
    [-44, -20, 5, 34].forEach((a, i) => slit(a, 7, 2.2, 5.4, i % 2));
    round(-60, 9, 34, 25);
    round(-32, 8, 31, 21);
    round(20, 8, 30, 21);
    round(56, 6.6, 27, 18);
    // the rock it stands on, ivy
    poly(c, E.h.lin(c, Y(5), Y(-8), [[0, tone(E, '#8c8a86')], [1, low(E, '#5a5c64')]]), [[X(-74), Y(-8)], [X(-69), Y(2)], [X(-56), Y(4)], [X(-38), Y(2)], [X(-18), Y(5)], [X(8), Y(2.5)], [X(30), Y(4.6)], [X(52), Y(2.6)], [X(66), Y(3)], [X(72), Y(-8)]]);
    for (let i = 0; i < 26; i++) E.h.ell(c, X(-66 + i * 5.1), Y(3 + ((i * 5) % 4)), 3 * s, 2.3 * s, i % 2 ? tone(E, '#5a9a4e') : low(E, '#3f7a44'));
  }
  // the red mountain train on its stone viaduct
  function viaduct(c, E, x0, x1, deck, s) {
    const foot = E.HZ + 6;
    const st = '#c9beac';
    const n = Math.max(3, Math.round((x1 - x0) / (17 * s)));
    const w = (x1 - x0) / n;
    const r = w * 0.33;
    c.fillStyle = E.h.lin(c, deck, foot, [[0, lit(E, st)], [1, tone(E, '#94897a')]]);
    c.beginPath();
    c.rect(x0 - 6, deck, x1 - x0 + 12, foot - deck);
    for (let i = 0; i < n; i++) {
      const a = x0 + w * (i + 0.17);
      c.moveTo(a, foot + 1);
      c.lineTo(a, deck + 5 * s + r);
      c.arc(a + r, deck + 5 * s + r, r, Math.PI, 0);
      c.lineTo(a + r * 2, foot + 1);
      c.closePath();
    }
    c.fill('evenodd');
    c.strokeStyle = E.h.rgba(low(E, '#7a6e60'), 0.7);
    c.lineWidth = s;
    for (let i = 0; i < n; i++) {
      c.beginPath();
      c.arc(x0 + w * (i + 0.5), deck + 5 * s + r, r + 0.8 * s, Math.PI, 0);
      c.stroke();
    }
    box(c, lit(E, '#e4dacb'), x0 - 6, deck - 1.4 * s, x1 - x0 + 12, 2.6 * s);
    // the train
    const len = 27 * s;
    const cars = Math.max(2, Math.min(4, Math.floor((x1 - x0) / len - 0.4)));
    const tx = x0 + ((x1 - x0) - cars * len) * 0.45;
    seg(c, low(E, '#4a4650'), 0.6 * s, x0, deck - 17 * s, x1, deck - 17 * s);
    for (let i = 0; i < cars; i++) {
      const a = tx + i * len;
      const top = deck - 13 * s;
      halo(c, E, a + len / 2, top + 5 * s, 17 * s);
      c.fillStyle = E.h.lin(c, top, deck - 2 * s, [[0, lit(E, '#f04048')], [0.5, tone(E, '#e02a32')], [1, low(E, '#b01822')]]);
      c.beginPath();
      if (i) c.rect(a, top, len - s, 10.6 * s);
      else {
        c.moveTo(a + 7 * s, top);
        c.lineTo(a + len - s, top);
        c.lineTo(a + len - s, deck - 2.4 * s);
        c.lineTo(a, deck - 2.4 * s);
        c.quadraticCurveTo(a + 0.6 * s, top + 4 * s, a + 7 * s, top);
      }
      c.fill();
      box(c, lit(E, '#d8dce4'), a + (i ? 0 : 6) * s, top - 1.4 * s, len - (i ? 1 : 7) * s, 1.8 * s);
      const pane = E.dark ? PANE : tone(E, '#3c5470');
      for (let j = i ? 0 : 1; j < 5; j++) box(c, pane, a + (2.2 + j * 4.8) * s, top + 2.4 * s, 3.5 * s, 3.7 * s);
      if (!i) poly(c, pane, [[a + 2.4 * s, top + 6 * s], [a + 5.4 * s, top + 2.2 * s], [a + 6 * s, top + 2.2 * s], [a + 6 * s, top + 6 * s]]);
      box(c, tone(E, '#ffffff'), a + (i ? 0 : 0.8) * s, deck - 5.4 * s, len - (i ? 1 : 1.8) * s, 0.9 * s);
      [5, 21].forEach(q => E.h.ell(c, a + q * s, deck - 2 * s, 1.9 * s, 1.7 * s, low(E, '#2a2a36')));
    }
    halo(c, E, tx, deck - 5 * s, 13 * s, '#fff0c0');
    E.h.ell(c, tx + 1.6 * s, deck - 5 * s, 1.1 * s, 1.1 * s, '#fff6d0');
  }
  function swissNear(c, E) {
    const { W: w, HZ } = E;
    const rnd = E.h.rng(1291);
    const k = Math.min(1.25, HZ / 200);
    const s = k * Math.min(1, 0.45 + w / 1300);
    const ease = (a, b, x) => {
      const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
      return t * t * (3 - 2 * t);
    };
    const bank = x => HZ - 3 - 1.6 * Math.sin(x / 37) - HZ * 0.2 * ease(w * 0.58, w * 0.97, x) - HZ * 0.13 * ease(w * 0.1, -w * 0.06, x);
    const cs = Math.min(k * 0.95, w / 560);
    const cx = Math.max(76 * cs, w * 0.17);
    const v0 = cx + 62 * cs;
    const v1 = Math.max(v0 + 60, Math.min(w * 0.645, v0 + 300 * s));
    const wood = (x0, x1, up, hh, n) => {
      for (let i = 0; i < n; i++) {
        const x = x0 + ((i + 0.5 * rnd()) / n) * (x1 - x0);
        E.h.pine(c, rnd, x, bank(x) - up + rnd() * 5, hh * (0.75 + rnd() * 0.5), 0, false, E.snow, E.dark, null);
      }
    };
    wood(-6, w * 0.08, 0, 46 * k, E.more(4));
    const G = mix(tone(E, MEADOW), '#f2f7ff', E.snow ? (E.dark ? 0.35 : 0.72) : 0);
    wood(w * 0.64, w * 1.01, 4, 40 * k, E.more(13));
    if (v1 < w * 0.6) wood(v1, w * 0.64, 0, 32 * k, E.more(5));
    slope(c, E, bank, [mix(G, '#ffffff', 0.12), mix(G, '#12304a', 0.24)]);
    c.save();
    c.globalAlpha = 0.35;
    [0.09, 0.05].forEach((q, i) => {
      c.strokeStyle = mix(G, i ? '#ffffff' : '#1a4a3a', 0.4);
      c.lineWidth = 2;
      c.beginPath();
      for (let x = w * 0.66; x < w + 6; x += 8) c.lineTo(x, bank(x) + HZ * q * ease(w * 0.62, w * 0.98, x));
      c.stroke();
    });
    c.restore();
    viaduct(c, E, v0, v1, HZ - 25 * s, s);
    // knolls that take the railway in at both ends
    [[v0 - 4, 16], [v1 + 6, 30]].forEach(([x, r]) => {
      c.fillStyle = E.h.lin(c, HZ - 34 * s, HZ + 8, [[0, mix(G, '#ffffff', 0.06)], [1, mix(G, '#12304a', 0.26)]]);
      c.beginPath();
      c.moveTo(x - r * 1.5 * s, HZ + 8);
      c.quadraticCurveTo(x - r * 0.9 * s, HZ - 32 * s, x, HZ - 32 * s);
      c.quadraticCurveTo(x + r * 0.9 * s, HZ - 32 * s, x + r * 1.7 * s, HZ + 8);
      c.fill();
    });
    [[v1 + 2, 34], [v1 + 15 * s, 44], [v0 - 9 * s, 30], [v0 + s, 38]].forEach(([x, h]) => E.h.pine(c, rnd, x, HZ + 1, h * s, 0, false, E.snow, E.dark, null));
    lakeCastle(c, E, cx, HZ - 1, cs);
    // the village on the slope
    church(c, E, w * 0.835, bank(w * 0.835) + 6, s * 0.86);
    const row = [[0.75, 7, 0.78, '#a8683a'], [0.945, 8, 0.86, '#8a5230'], [0.865, 20 * k, 0.98, '#a4623a']];
    if (w >= 1000) row.push([0.7, 3, 0.7, '#94582f'], [0.905, 16, 0.84, '#b07444'], [0.795, 12, 0.86, '#8a5230'], [0.985, 14, 0.95, '#a8683a']);
    row.sort((a, b) => a[1] - b[1]).forEach(([f, d, q, col]) => chalet(c, E, w * f, Math.min(HZ + 2, bank(w * f) + d), s * q, rnd, col));
    // flowers and stones along the water
    if (!E.snow) for (let i = 0; i < E.more(80); i++) {
      const x = w * (0.62 + rnd() * 0.38);
      E.h.ell(c, x, bank(x) + rnd() * (HZ + 2 - bank(x)), 1.1, 0.9, tone(E, ['#ffffff', '#ffe05a', '#ff9ac8', '#a88aff'][i % 4]));
    }
    for (let i = 0; i < E.more(40); i++) {
      const x = rnd() * w;
      if (x > cx - 78 * cs && x < v1 - 4) continue;
      E.h.ell(c, x, HZ + 4 + rnd() * 3, 4 + rnd() * 5, 2.2 + rnd() * 1.6, i % 2 ? tone(E, '#aab0b4') : low(E, '#8a9096'));
    }
  }
  // a white paddle steamer of the Belle Époque
  function steamer(c, E, x, y, s) {
    const X = a => x + a * s;
    const Y = b => y - b * s;
    const w1 = lit(E, '#ffffff');
    const w2 = tone(E, '#d4dbe6');
    const pane = E.dark ? PANE : tone(E, '#4a6a88');
    E.h.ell(c, x, y + 3 * s, 50 * s, 3.6 * s, 'rgba(8,26,50,.28)');
    halo(c, E, x, Y(9), 44 * s);
    c.fillStyle = E.h.lin(c, Y(8), Y(-3), [[0, w1], [0.62, w2], [0.66, tone(E, '#c83238')], [1, low(E, '#8a1c28')]]);
    c.beginPath();
    c.moveTo(X(-50), Y(9.4));
    c.quadraticCurveTo(X(-42), Y(-2), X(-32), Y(-3));
    c.lineTo(X(38), Y(-3));
    c.quadraticCurveTo(X(46), Y(0), X(47), Y(8));
    c.quadraticCurveTo(X(0), Y(5.4), X(-50), Y(9.4));
    c.fill();
    box(c, w1, X(-28), Y(13.6), 62 * s, 7 * s);
    for (let i = 0; i < 13; i++) box(c, pane, X(-26 + i * 4.6), Y(12.2), 3 * s, 3.4 * s);
    box(c, w2, X(-32), Y(15), 70 * s, 1.6 * s);
    box(c, w1, X(-16), Y(20.6), 32 * s, 6 * s);
    for (let i = 0; i < 6; i++) box(c, pane, X(-14 + i * 5), Y(19.4), 3.2 * s, 2.8 * s);
    box(c, tone(E, '#e8b860'), X(-19), Y(22), 38 * s, 1.6 * s);
    box(c, tone(E, '#f0c25a'), X(-1), Y(35), 6 * s, 13.6 * s);
    box(c, low(E, '#2a2a36'), X(-1), Y(36), 6 * s, 4 * s);
    seg(c, low(E, '#8a6a4a'), 0.9 * s, X(-38), Y(8), X(-38), Y(34));
    seg(c, low(E, '#8a6a4a'), 0.9 * s, X(35), Y(8), X(35), Y(30));
    seg(c, 'rgba(255,255,255,.4)', 0.5 * s, X(-50), Y(10), X(-38), Y(34), X(2), Y(36), X(35), Y(30), X(46), Y(9));
    c.fillStyle = tone(E, '#e4e8f0');
    c.beginPath();
    c.arc(X(5), Y(3), 9.6 * s, Math.PI, 0);
    c.fill();
    for (let i = 1; i < 6; i++) seg(c, tone(E, '#d8a84a'), 0.8 * s, X(5), Y(3), X(5) - Math.cos((i / 6) * Math.PI) * 8.4 * s, Y(3) - Math.sin((i / 6) * Math.PI) * 8.4 * s);
    seg(c, 'rgba(255,255,255,.7)', 1.2 * s, X(-48), Y(-3.4), X(-12), Y(-4), X(48), Y(-3.4));
    [[6, 41, 4], [12, 46, 5.4], [21, 50, 7]].forEach(([a, b, r]) => E.h.ell(c, X(a), Y(b), r * s, r * 0.7 * s, E.dark ? 'rgba(190,200,230,.14)' : 'rgba(255,255,255,.42)'));
  }
  function swanAt(c, E, x, y, s) {
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    E.h.ell(c, 0, 2.6, 11, 1.7, 'rgba(8,26,50,.25)');
    c.fillStyle = E.h.lin(c, -10, 3, [[0, lit(E, '#ffffff')], [1, tone(E, '#c4d2ea')]]);
    c.beginPath();
    c.moveTo(-8, -1);
    c.quadraticCurveTo(-7, -6, 0, -6.4);
    c.quadraticCurveTo(7, -8, 13, -7);
    c.quadraticCurveTo(10, 2.6, 0, 2.6);
    c.quadraticCurveTo(-7, 2.6, -8, -1);
    c.fill();
    c.strokeStyle = lit(E, '#ffffff');
    c.lineWidth = 2.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-6.6, -1);
    c.bezierCurveTo(-12, -6, -3, -10, -7.4, -14);
    c.stroke();
    E.h.ell(c, -8, -14.2, 2.2, 1.7, lit(E, '#ffffff'));
    poly(c, '#ff9a3a', [[-9.6, -14.8], [-13, -13], [-9.4, -13.2]]);
    E.h.ell(c, -8.6, -14.6, 0.45, 0.45, '#1a1a2a');
    c.restore();
  }
  function swissFront(c, E) {
    const { W: w, HZ } = E;
    const s = Math.min(1, 0.55 + w / 1600);
    steamer(c, E, w * 0.46, HZ + 36, 0.86 * s);
    [[0, 62, 0.86], [25, 67, 0.72], [45, 63, 0.42]].forEach(([d, y, q]) => swanAt(c, E, w * 0.71 + d, HZ + y, q));
    E.fleet((x, y, q) => E.h.rowBoat(c, x, y, q * 0.9, E.ph));
  }

  // ================================================================ Venice
  const HAZE = { night: '#3a5088', dawn: '#e8a88e', day: '#c4e0f0', dusk: '#b8647c' };
  const tileOf = E => tone(E, '#b8603f');
  // one palace on the water: gothic windows, white stone, a balcony, a flared chimney
  function palazzo(c, E, x, base, w, h, col, rnd, far = 0) {
    const T = q => (far ? mix(q, HAZE[E.ph], far) : q);
    const stone = T(lit(E, '#f8efdf'));
    c.fillStyle = E.h.lin(c, base - h, base, [[0, T(lit(E, col))], [0.7, T(tone(E, col))], [1, T(low(E, col))]]);
    c.fillRect(x, base - h, w, h);
    poly(c, T(tileOf(E)), [[x - 2, base - h], [x + w * 0.1, base - h - h * 0.075], [x + w * 0.9, base - h - h * 0.075], [x + w + 2, base - h]]);
    box(c, stone, x - 1.5, base - h - 1, w + 3, 2.4);
    if (rnd() < 0.75) {
      const q = x + w * (0.2 + rnd() * 0.55);
      box(c, T(tone(E, col)), q, base - h - h * 0.15, 3.4, h * 0.12);
      poly(c, T(tileOf(E)), [[q - 2.4, base - h - h * 0.2], [q + 5.8, base - h - h * 0.2], [q + 3.8, base - h - h * 0.135], [q - 0.4, base - h - h * 0.135]]);
    }
    if (far) {
      for (let j = 0; j < 3; j++) for (let i = 0; i < Math.floor(w / 7); i++) box(c, E.dark && rnd() < 0.5 ? T(PANE) : T(low(E, '#6a5a60')), x + 3 + i * 7, base - h * (0.86 - j * 0.27), 2.6, h * 0.12);
      return;
    }
    const floors = h > 74 ? 3 : 2;
    const fh = (h * 0.72) / floors;
    const n = Math.max(3, Math.floor(w / 9.5));
    const pit = w / n;
    const gothic = rnd() < 0.62;
    for (let f = 0; f < floors; f++) {
      const y = base - h * 0.24 - f * fh;
      const wh = fh * 0.66;
      box(c, stone, x, y + 1.2, w, 1.3);
      const mid = f === 0 && n >= 4;
      for (let i = 0; i < n; i++) {
        const cx = x + pit * (i + 0.5);
        const on = E.dark && rnd() < 0.62;
        if (on) halo(c, E, cx, y - wh * 0.5, wh * 0.8);
        arch(c, stone, cx, y, pit * 0.68, wh + 1.6, gothic);
        arch(c, on ? PANE : dim(E), cx, y, pit * 0.46, wh, gothic);
        if (!(mid && i > 0 && i < n - 1) && rnd() < 0.5) [-0.46, 0.29].forEach(q => box(c, tone(E, '#3f7a5e'), cx + pit * q, y - wh * 0.78, pit * 0.17, wh * 0.78));
      }
      if (mid) {
        const bw = w - pit * 1.6;
        const bx = x + pit * 0.8;
        box(c, stone, bx, y - 1, bw, 1.8);
        box(c, stone, bx, y - 5, bw, 1.4);
        for (let i = 0; i < bw / 2.6; i++) box(c, stone, bx + i * 2.6, y - 5, 0.9, 5);
        if (rnd() < 0.7) for (let i = 0; i < bw / 3; i++) E.h.ell(c, bx + i * 3, y - 5.4 - (i % 2), 1.8, 1.4, i % 3 ? tone(E, '#4a9a4e') : tone(E, '#ff5a7a'));
      }
    }
    // water gate and the tide line
    arch(c, stone, x + w * 0.5, base, 12, h * 0.19, gothic);
    arch(c, low(E, '#2a2434'), x + w * 0.5, base, 8.4, h * 0.165, gothic);
    [0.2, 0.8].forEach(q => arch(c, dim(E), x + w * q, base - h * 0.06, 4.6, h * 0.1, gothic));
    box(c, E.h.rgba(low(E, '#3a6a5a'), 0.55), x, base - 3.4, w, 4.4);
    box(c, 'rgba(10,10,30,.16)', x + w - 2, base - h, 2, h);
  }
  // the great bridge: one arch of white stone, stairs of arcades on both sides, a porch on top
  function rialto(c, E, x, base, w) {
    const h = w * 0.4;
    const X = u => x + u * w;
    const Y = v => base - v * h;
    const st = '#f6ecda';
    const deck = u => 0.48 + 0.2 * Math.max(0, 1 - Math.max(0, Math.abs(u) - 0.1) / 0.4) - (Math.abs(u) > 0.42 ? (Math.abs(u) - 0.42) * 0.6 : 0);
    c.fillStyle = E.h.lin(c, Y(0.7), Y(0), [[0, lit(E, st)], [0.55, tone(E, '#e2d4bc')], [1, low(E, '#a89a84')]]);
    c.beginPath();
    c.moveTo(X(-0.56), base + 6);
    for (let i = -28; i <= 28; i++) c.lineTo(X(i / 50), Y(deck(i / 50)));
    c.lineTo(X(0.56), base + 6);
    c.closePath();
    c.moveTo(X(-0.29), base + 7);
    c.lineTo(X(-0.29), Y(0.05));
    c.bezierCurveTo(X(-0.22), Y(0.56), X(0.22), Y(0.56), X(0.29), Y(0.05));
    c.lineTo(X(0.29), base + 7);
    c.closePath();
    c.fill('evenodd');
    const ring = (col, lw, k) => {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.beginPath();
      c.moveTo(X(-0.29 - k), base + 6);
      c.lineTo(X(-0.29 - k), Y(0.05));
      c.bezierCurveTo(X(-0.22 - k), Y(0.56 + k * 2.4), X(0.22 + k), Y(0.56 + k * 2.4), X(0.29 + k), Y(0.05));
      c.lineTo(X(0.29 + k), base + 6);
      c.stroke();
    };
    ring(low(E, '#8a7c70'), w * 0.012, 0);
    ring(lit(E, '#ffffff'), w * 0.011, 0.014);
    [-1, 1].forEach(d => {
      E.h.ell(c, X(d * 0.35), Y(0.36), w * 0.022, w * 0.022, lit(E, '#ffffff'));
      E.h.ell(c, X(d * 0.35), Y(0.36), w * 0.015, w * 0.015, tone(E, '#c4b49c'));
      box(c, low(E, '#94866f'), X(d * 0.43) - w * 0.045, base - h * 0.1, w * 0.09, h * 0.1 + 6);
      // arcades climbing to the middle: dark shops, white frames, a sloping lead roof
      const lo = u => X(d * u);
      const roofY = u => Y(deck(u) + 0.235);
      poly(c, tone(E, '#e9dcc6'), [[lo(0.075), Y(deck(0.075))], [lo(0.075), roofY(0.075)], [lo(0.45), roofY(0.45)], [lo(0.45), Y(deck(0.45))]]);
      for (let i = 0; i < 6; i++) {
        const u = 0.115 + i * 0.061;
        if (i % 2 === 0) halo(c, E, lo(u), Y(deck(u) + 0.09), w * 0.045);
        arch(c, lit(E, '#ffffff'), lo(u), Y(deck(u)), w * 0.05, h * 0.2);
        arch(c, E.dark ? (i % 2 ? '#c88a4a' : PANE) : '#4c4454', lo(u), Y(deck(u)), w * 0.037, h * 0.175);
      }
      poly(c, tone(E, '#8f98a8'), [[lo(0.068), roofY(0.075) + 1], [lo(0.075), roofY(0.075) - h * 0.055], [lo(0.445), roofY(0.45) - h * 0.055], [lo(0.47), roofY(0.45) + 1]]);
      seg(c, lit(E, '#d8dee8'), 1, lo(0.075), roofY(0.075) - h * 0.055, lo(0.445), roofY(0.45) - h * 0.055);
    });
    // parapet with balusters in front of the shops
    for (let i = -46; i <= 46; i++) box(c, lit(E, st), X(i / 100) - w * 0.0028, Y(deck(i / 100) + 0.065), w * 0.0056, h * 0.08);
    c.strokeStyle = lit(E, '#ffffff');
    c.lineWidth = Math.max(1.4, w * 0.009);
    [0.07, -0.015].forEach(o => {
      c.beginPath();
      for (let i = -25; i <= 25; i++) c.lineTo(X((i / 25) * 0.48), Y(deck((i / 25) * 0.48) + o));
      c.stroke();
    });
    // the porch at the crown
    box(c, tone(E, '#f8f0e2'), X(-0.078), Y(1.02), w * 0.156, h * 0.36);
    halo(c, E, x, Y(0.84), w * 0.1);
    arch(c, E.dark ? PANE : mix(HAZE[E.ph], '#ffffff', 0.2), x, Y(0.685), w * 0.088, h * 0.29);
    [-0.052, 0.052].forEach(u => seg(c, low(E, '#b8a890'), w * 0.006, X(u), Y(0.7), X(u), Y(1)));
    poly(c, lit(E, '#ffffff'), [[X(-0.094), Y(1.01)], [x, Y(1.17)], [X(0.094), Y(1.01)]]);
    poly(c, tone(E, '#d8c8b0'), [[X(-0.06), Y(1.035)], [x, Y(1.125)], [X(0.06), Y(1.035)]]);
  }
  // St Mark's bell tower: brick shaft, white belfry, green spire, a golden angel
  function campanile(c, E, x, base, h) {
    const s = h / 100;
    const X = a => x + a * s;
    const Y = b => base - b * s;
    const g = c.createLinearGradient(X(-7), 0, X(7), 0);
    [[0, tone(E, '#c86a4c')], [0.4, lit(E, '#d8805e')], [1, low(E, '#9c4a38')]].forEach(q => g.addColorStop(...q));
    const white = lit(E, '#fff6e8');
    box(c, g, X(-7), Y(58), 14 * s, 58 * s);
    [-5, -1.6, 1.8, 5.2].forEach(a => box(c, E.h.rgba(low(E, '#8a3a2c'), 0.6), X(a - 0.5), Y(55), 1.2 * s, 50 * s));
    for (let i = 0; i < 4; i++) box(c, dim(E), X(-0.6), Y(14 + i * 12), 1.2 * s, 2.6 * s);
    box(c, white, X(-8.4), Y(60), 16.8 * s, 2.6 * s);
    box(c, tone(E, '#f4ead8'), X(-7.4), Y(70), 14.8 * s, 10 * s);
    halo(c, E, X(0), Y(65), 13 * s);
    [-4.6, -1.55, 1.55, 4.6].forEach(a => arch(c, E.dark ? PANE : '#4a4456', X(a), Y(61), 2.1 * s, 7.4 * s));
    box(c, white, X(-8.4), Y(72), 16.8 * s, 2.4 * s);
    box(c, g, X(-6.6), Y(78), 13.2 * s, 6.2 * s);
    box(c, white, X(-7.4), Y(79.4), 14.8 * s, 1.6 * s);
    poly(c, tone(E, '#5fa08c'), [[X(-6.8), Y(79)], [X(0), Y(97)], [X(1), Y(79)]]);
    poly(c, low(E, '#4a8474'), [[X(0.6), Y(79)], [X(0), Y(97)], [X(6.8), Y(79)]]);
    halo(c, E, X(0), Y(98), 5 * s, '#ffe08a');
    E.h.ell(c, X(0), Y(98.4), s, 1.9 * s, '#ffd24a');
    poly(c, '#ffe08a', [[X(-2.4), Y(100)], [X(0), Y(98)], [X(2.4), Y(100)], [X(0), Y(96.8)]]);
  }
  function dome(c, E, x, base, rx, h, col, rib = 5) {
    const g = c.createLinearGradient(x - rx, 0, x + rx, 0);
    [[0, tone(E, col)], [0.34, mix(tone(E, col), '#ffffff', 0.4)], [1, low(E, col)]].forEach(q => g.addColorStop(...q));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - rx, base);
    c.bezierCurveTo(x - rx * 1.18, base - h * 0.62, x - rx * 0.5, base - h * 0.96, x, base - h);
    c.bezierCurveTo(x + rx * 0.5, base - h * 0.96, x + rx * 1.18, base - h * 0.62, x + rx, base);
    c.fill();
    c.strokeStyle = E.h.rgba(low(E, col), 0.45);
    c.lineWidth = Math.max(0.6, rx * 0.04);
    for (let i = 1; i < rib; i++) {
      const u = (i / rib) * 2 - 1;
      c.beginPath();
      c.moveTo(x + u * rx, base);
      c.bezierCurveTo(x + u * rx * 1.18, base - h * 0.62, x + u * rx * 0.5, base - h * 0.94, x, base - h);
      c.stroke();
    }
  }
  const orb = (c, E, x, y, s) => {
    seg(c, '#e8b83a', 0.8 * s, x, y, x, y - 5 * s);
    E.h.ell(c, x, y - 1.2 * s, 1.2 * s, 1.2 * s, '#ffd86a');
    E.h.ell(c, x, y - 5 * s, 0.9 * s, 0.9 * s, '#ffe9a0');
  };
  // the basilica: five portals, five pearl-grey domes, gold in the arches
  function basilica(c, E, x, base, s) {
    const X = a => x + a * s;
    const Y = b => base - b * s;
    const lead = '#9fb0c4';
    [-24, 24].forEach(a => {
      box(c, tone(E, '#e8dcc8'), X(a - 7.6), Y(28), 15.2 * s, 6 * s);
      dome(c, E, X(a), Y(27), 8.4 * s, 13 * s, lead);
      orb(c, E, X(a), Y(40), s);
    });
    [-12.5, 12.5].forEach(a => {
      dome(c, E, X(a), Y(30), 7.6 * s, 12 * s, mix(lead, '#6a7a94', 0.3));
      orb(c, E, X(a), Y(42), s);
    });
    box(c, tone(E, '#f0e4cf'), X(-9.4), Y(34), 18.8 * s, 9 * s);
    for (let i = 0; i < 5; i++) arch(c, dim(E), X(-7 + i * 3.5), Y(28.4), 1.6 * s, 4 * s);
    dome(c, E, X(0), Y(33.4), 10.4 * s, 17 * s, lead, 6);
    orb(c, E, X(0), Y(50.4), 1.2 * s);
    box(c, E.h.lin(c, Y(28), Y(0), [[0, lit(E, '#f8eedc')], [1, tone(E, '#d4c2a8')]]), X(-37), Y(17), 74 * s, 17 * s);
    [[-29.5, 13, 13], [-15.6, 13.4, 14], [0, 16.4, 18], [15.6, 13.4, 14], [29.5, 13, 13]].forEach(([a, w, h], i) => {
      arch(c, lit(E, '#ffffff'), X(a), Y(16), w * s, h * 0.95 * s, true);
      arch(c, mix(tone(E, '#e8b440'), '#ffd86a', E.dark ? 0.35 : 0.1), X(a), Y(16), w * 0.76 * s, h * 0.74 * s);
      E.h.ell(c, X(a), Y(16 + h * 0.98), 0.9 * s, 1.6 * s, '#ffd86a');
      arch(c, lit(E, '#fff8ea'), X(a), Y(0), w * 0.86 * s, 14.4 * s);
      arch(c, mix(tone(E, '#d89a3a'), '#ffc860', E.dark ? 0.4 : 0), X(a), Y(0), w * 0.7 * s, 12.8 * s);
      halo(c, E, X(a), Y(5), w * 0.7 * s);
      arch(c, E.dark ? '#7a4426' : '#4a3848', X(a), Y(0), w * 0.46 * s, (i === 2 ? 9.6 : 8.4) * s);
    });
    box(c, lit(E, '#ffffff'), X(-38), Y(17), 76 * s, 1.6 * s);
  }
  // the great white church of the canal mouth: eight sides, scrolls, one huge dome and a small one
  function salute(c, E, x, base, s) {
    const X = a => x + a * s;
    const Y = b => base - b * s;
    const lead = '#a9b6c6';
    [27, 40].forEach(a => {
      box(c, tone(E, '#e0d6c8'), X(a - 3), Y(46), 6 * s, 46 * s);
      arch(c, dim(E), X(a), Y(36), 2.6 * s, 6 * s);
      dome(c, E, X(a), Y(46), 3.6 * s, 7 * s, lead, 3);
    });
    box(c, tone(E, '#e6dccd'), X(22), Y(32), 23 * s, 32 * s);
    dome(c, E, X(33.5), Y(32), 9.4 * s, 13 * s, lead);
    orb(c, E, X(33.5), Y(45), s);
    box(c, E.h.lin(c, Y(36), Y(0), [[0, lit(E, '#fbf5ea')], [1, tone(E, '#cfc3b2')]]), X(-24), Y(28), 48 * s, 28 * s);
    box(c, E.h.rgba(low(E, '#8a7c74'), 0.3), X(12), Y(28), 12 * s, 28 * s);
    box(c, lit(E, '#ffffff'), X(-25.5), Y(29), 51 * s, 2 * s);
    // scroll buttresses round the drum
    box(c, tone(E, '#f0e8da'), X(-15.5), Y(44), 31 * s, 16 * s);
    [-19, -11.4, 11.4, 19].forEach(a => {
      E.h.ell(c, X(a), Y(33), 3.9 * s, 4.4 * s, lit(E, '#fffaf0'));
      E.h.ell(c, X(a), Y(33), 2 * s, 2.3 * s, tone(E, '#c8b8a4'));
    });
    [-6, 0, 6].forEach(a => arch(c, E.dark ? PANE : dim(E), X(a), Y(33.4), 3 * s, 8 * s));
    box(c, lit(E, '#ffffff'), X(-17), Y(45.4), 34 * s, 2 * s);
    dome(c, E, X(0), Y(45), 16.4 * s, 21 * s, lead, 8);
    box(c, tone(E, '#f4ecdf'), X(-3.2), Y(74), 6.4 * s, 9.6 * s);
    [-1.5, 1.5].forEach(a => arch(c, E.dark ? PANE : dim(E), X(a), Y(66), 1.7 * s, 6 * s));
    dome(c, E, X(0), Y(74), 3.8 * s, 5 * s, lead, 3);
    orb(c, E, X(0), Y(79), 1.1 * s);
    // the portal: a triumphal arch with columns, and steps down to the water
    poly(c, lit(E, '#ffffff'), [[X(-10), Y(27)], [X(0), Y(33.4)], [X(10), Y(27)]]);
    box(c, tone(E, '#f8f1e6'), X(-9), Y(27), 18 * s, 27 * s);
    halo(c, E, X(0), Y(10), 14 * s);
    arch(c, E.dark ? '#e8a850' : '#4a4252', X(0), Y(2), 7.6 * s, 18 * s);
    [-7.4, -5, 5, 7.4].forEach(a => box(c, lit(E, '#ffffff'), X(a - 0.7), Y(25), 1.4 * s, 23 * s));
    [-17, 17].forEach(a => arch(c, dim(E), X(a), Y(6), 5 * s, 14 * s));
    for (let i = 0; i < 4; i++) box(c, i % 2 ? tone(E, '#ded2c0') : lit(E, '#f8f0e2'), X(-15 - i * 2), Y(3.4 - i * 1.5), (30 + i * 4) * s, 1.6 * s);
  }
  const WALLS = ['#e0936c', '#f0c98a', '#cc6e56', '#f2dcb8', '#dba49a', '#e8b06a', '#d8846a', '#f4e4c8'];
  function row(c, E, x0, x1, base, h0, h1, rnd, far) {
    let x = x0;
    let i = (rnd() * 8) | 0;
    while (x < x1 - 14) {
      const w = Math.min(x1 - x, (30 + rnd() * 26) * (far ? 0.8 : 1));
      const last = x1 - x - w < 20;
      palazzo(c, E, x, base, last ? x1 - x : w, h0 + rnd() * (h1 - h0), WALLS[(i += 3) % 8], rnd, far);
      if (last) break;
      x += w;
    }
  }
  const layout = E => {
    const { W: w, HZ } = E;
    const k = HZ / 214;
    return { k, bw: Math.min(w * 0.42, HZ * 1.3), bx: w * 0.55, m: Math.min(k, w / 560), cx: w * 0.3, sx: w - Math.min(w * 0.12, 62 * k) };
  };
  function veniceFar(c, E) {
    const { W: w, HZ } = E;
    const L = layout(E);
    row(c, E, -6, w + 8, HZ + 4, HZ * 0.22, HZ * 0.34, E.h.rng(1630), 0.55);
    c.save();
    c.globalAlpha = 0.55;
    dome(c, { ...E, dark: false }, w * 0.43, HZ * 0.72, 13 * L.k, 20 * L.k, '#9fb0c4');
    c.restore();
    box(c, E.h.rgba(HAZE[E.ph], 0.34), 0, HZ * 0.5, w, HZ * 0.5 + 4);
  }
  // a mooring pole, striped like a sweet, with a gold cap
  function pole(c, E, x, base, h, col, r) {
    c.save();
    c.beginPath();
    c.rect(x - r, base - h, r * 2, h);
    c.clip();
    box(c, lit(E, '#fffaf2'), x - r, base - h, r * 2, h);
    const step = r * 4.6;
    for (let y = base - h - step; y < base + step; y += step) poly(c, tone(E, col), [[x - r, y + r * 1.7], [x + r, y], [x + r, y + step * 0.5], [x - r, y + step * 0.5 + r * 1.7]]);
    box(c, 'rgba(10,16,40,.2)', x + r * 0.3, base - h, r * 0.7, h);
    c.restore();
    E.h.ell(c, x, base - h, r * 1.35, r * 0.8, '#e8b03a');
    E.h.ell(c, x, base - h - r * 1.2, r * 0.95, r * 1.1, '#ffd86a');
  }
  function veniceNear(c, E) {
    const { W: w, HZ } = E;
    const L = layout(E);
    const rnd = E.h.rng(1204);
    const base = HZ + 6;
    const b0 = L.bx - L.bw * 0.53;
    const b1 = L.bx + L.bw * 0.53;
    const quay = L.cx + 13 * L.m;
    const left = quay - 122 * L.m; // the piazza keeps a clear sky for its domes
    row(c, E, -8, Math.max(8, left), base, HZ * 0.42, HZ * 0.56, rnd);
    row(c, E, quay + 4, b0 + 8, base, HZ * 0.34, HZ * 0.44, rnd);
    row(c, E, b1 - 8, L.sx - 28 * L.k, base, HZ * 0.4, HZ * 0.54, rnd);
    if (w - L.sx > 60 * L.k) row(c, E, L.sx + 46 * L.k, w + 8, base, HZ * 0.4, HZ * 0.52, rnd);
    basilica(c, E, left + 48 * L.m, base - 5, 1.22 * L.m);
    campanile(c, E, L.cx - 2 * L.m, base - 4, Math.min(HZ * 0.84, HZ * 0.62 + w * 0.06));
    box(c, E.h.lin(c, base - 6, base + 6, [[0, lit(E, '#f4eadb')], [0.5, tone(E, '#cfc0ac')], [1, low(E, '#8a7e74')]]), left - 4, base - 6, quay - left + 8, 12);
    [0.12, 0.5, 0.88].forEach(u => {
      const x = left + (quay - left) * u;
      const y = base - 5 - 17 * L.k;
      seg(c, low(E, '#3a3444'), 1.6, x, base - 5, x, y);
      halo(c, E, x, y - 2, 15, '#ffb0c8');
      E.h.ell(c, x, y - 2, 2.6, 3.2, E.dark ? '#ffd8dc' : tone(E, '#f0b8c4'));
    });
    salute(c, E, L.sx, base - 1, 1.32 * L.k * Math.min(1, 0.5 + w / 1200));
    rialto(c, E, L.bx, base, L.bw);
    const cols = ['#2f6ac8', '#d8323c', '#2f9a72', '#d8323c', '#2f6ac8'];
    [b0 - 8, b1 + 12, left - 14, quay + 30, w * 0.985].concat(w >= 1000 ? [w * 0.03, w * 0.12, w * 0.74, w * 0.82] : []).forEach((x, i) => [0, 7, 13].forEach((d, j) => pole(c, E, x + d, HZ + 9, 25 + ((i * 5 + j * 7) % 9), cols[(i + (j === 1 ? 1 : 0)) % 5], 1.9)));
  }
  // a gondola: black lacquer, the toothed iron prow, a gondolier in stripes and a straw hat
  function gondola(c, E, x, y, s, d = 1) {
    c.save();
    c.translate(x, y);
    c.scale(s * d, s);
    E.h.ell(c, 0, 5, 44, 3.4, 'rgba(6,24,30,.3)');
    seg(c, tone(E, '#b88a50'), 1.3, 27, -20, 47, 7);
    c.fillStyle = E.h.lin(c, -14, 6, [[0, mix('#3a3a50', tone(E, '#3a3a50'), 0.5)], [1, '#0e0e1a']]);
    c.beginPath();
    c.moveTo(-49, -17);
    c.quadraticCurveTo(-41, 1, -20, 4.6);
    c.lineTo(20, 4.6);
    c.quadraticCurveTo(39, 2, 50, -13);
    c.quadraticCurveTo(38, -4.6, 22, -4);
    c.lineTo(-22, -4);
    c.quadraticCurveTo(-38, -5, -49, -17);
    c.fill();
    c.strokeStyle = tone(E, '#e8b84a');
    c.lineWidth = 0.9;
    c.beginPath();
    c.moveTo(-47, -13.4);
    c.quadraticCurveTo(-38, -4.2, -22, -3);
    c.lineTo(22, -3);
    c.quadraticCurveTo(38, -3.4, 48, -11.6);
    c.stroke();
    // the ferro
    c.strokeStyle = lit(E, '#d8e0ec');
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-45, -7);
    c.quadraticCurveTo(-50, -14, -50, -19);
    c.quadraticCurveTo(-49, -25, -43.6, -22);
    c.stroke();
    for (let i = 0; i < 5; i++) seg(c, lit(E, '#d8e0ec'), 1.1, -49.4 + i * 0.7, -17.4 + i * 2.3, -53.4 + i * 0.9, -16.6 + i * 2.4);
    // red seats
    c.fillStyle = tone(E, '#d02a3a');
    c.beginPath();
    c.moveTo(-3, -3.6);
    c.lineTo(-3, -9);
    c.quadraticCurveTo(3, -14, 8, -9);
    c.lineTo(8, -3.6);
    c.fill();
    E.h.rr(c, -16, -6.4, 12, 3.4, 1.6);
    c.fillStyle = tone(E, '#e84a56');
    c.fill();
    E.h.ell(c, 2.6, -12, 1.3, 1.3, '#ffd86a');
    // the gondolier
    const skin = tone(E, '#f0b890');
    seg(c, low(E, '#23233a'), 3, 25, -4, 26, -13);
    seg(c, low(E, '#23233a'), 3, 29.6, -4, 28, -13);
    box(c, tone(E, '#ffffff'), 23.8, -23, 6.6, 10.6);
    for (let i = 0; i < 4; i++) box(c, tone(E, '#25407c'), 23.8, -22 + i * 2.6, 6.6, 1.2);
    seg(c, skin, 1.7, 24.4, -21, 21.6, -16.4, 27.6, -17.6);
    box(c, tone(E, '#d8283a'), 24.6, -24, 5, 1.7);
    E.h.ell(c, 27, -26.4, 2.7, 3, skin);
    E.h.ell(c, 27, -28.2, 5.2, 1.2, tone(E, '#f4d890'));
    box(c, tone(E, '#f4d890'), 24.2, -31, 5.6, 2.8);
    box(c, tone(E, '#d8283a'), 24.2, -29.2, 5.6, 1.1);
    if (E.ph !== 'day') {
      c.drawImage(E.h.glow('#ffc86a', 64), -44, -24, 26, 26);
      seg(c, '#e8b84a', 0.8, -31, -6, -31, -10);
      E.h.ell(c, -31, -11.6, 1.7, 2.3, '#ffe9a8');
    }
    seg(c, 'rgba(255,255,255,.4)', 0.9, -34, 6.6, 0, 7.4, 36, 6.4);
    c.restore();
  }
  function veniceFront(c, E) {
    const { W: w, HZ } = E;
    const s = Math.min(1, 0.6 + w / 1800);
    gondola(c, E, w * 0.4, HZ + 42, 0.72 * s);
    gondola(c, E, w * 0.74, HZ + 84, 0.98 * s, -1);
    E.fleet((x, y, q) => gondola(c, E, x, y, q * 0.8));
    const h = Math.min(64, HZ * 0.3);
    [[0.022, 40, '#2f6ac8', 1], [0.05, 47, '#d8323c', 0.86], [0.965, 34, '#2f9a72', 0.9]].forEach(([f, y, col, q]) => {
      E.h.ell(c, w * f, HZ + y, 6.4, 1.5, 'rgba(6,24,30,.3)');
      pole(c, E, w * f, HZ + y, h * q, col, 3.1);
      c.save();
      c.globalAlpha = 0.18;
      box(c, tone(E, col), w * f - 3, HZ + y + 2, 6, h * 0.4);
      c.restore();
    });
  }

  // ================================================================ beasts
  function makeArt(K) {
    const { lerp, spine, at, off, strip, flesh, shine, scales, fan, veil, ridge, spikes, dot, lamp, line, eye, fangs, crown, sparks, flower, face, through, rgba, star4, PAINT } = K;
    const P = K.poly;
    const sh = (h, f) => (f < 1 ? mix(h, '#000000', 1 - f) : mix(h, '#ffffff', Math.min(1, f - 1)));
    const grad = (c, x0, y0, x1, y1, ...st) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      st.forEach((q, i) => g.addColorStop(i / (st.length - 1), q));
      return g;
    };
    const ball = (c, x, y, r, a, b, d) => {
      const g = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r * 1.05);
      [a, b, d].forEach((q, i) => g.addColorStop(i / 2, q));
      return g;
    };
    // a closed shape of quadratic curves: start, then control and end points
    const path = (c, fill, ...q) => {
      c.fillStyle = fill;
      c.beginPath();
      c.moveTo(q[0], q[1]);
      for (let i = 2; i < q.length; i += 4) c.quadraticCurveTo(q[i], q[i + 1], q[i + 2], q[i + 3]);
      c.closePath();
      c.fill();
    };

    // ---------------------------------------------------------------- real species, each from its field marks
    // smooth curve through [[t, v], ...]
    function curve(T, u) {
      let i = 0;
      while (i < T.length - 2 && u > T[i + 1][0]) i++;
      const [a, b] = [T[i], T[i + 1]];
      const slope = (p, q) => (q[1] - p[1]) / (q[0] - p[0]);
      const m0 = i ? slope(T[i - 1], b) : slope(a, b);
      const m1 = i < T.length - 2 ? slope(a, T[i + 2]) : slope(a, b);
      const h = b[0] - a[0];
      const s = Math.max(0, Math.min(1, (u - a[0]) / h));
      return (2 * s ** 3 - 3 * s * s + 1) * a[1] + (s ** 3 - 2 * s * s + s) * h * m0 + (3 * s * s - 2 * s ** 3) * b[1] + (s ** 3 - s * s) * h * m1;
    }
    const SPINY = [[0, 0.45], [0.18, 1], [0.45, 0.9], [0.8, 0.45], [1, 0.12]];
    const SOFT = [[0, 0.55], [0.15, 1], [0.6, 0.62], [1, 0.2]];
    const ROUND = [[0, 0.35], [0.3, 0.95], [0.6, 1], [0.85, 0.75], [1, 0.2]];
    const LONG = [[0, 0.3], [0.08, 0.85], [0.5, 1], [0.9, 0.9], [1, 0.5]];
    // x: snout and tail root. u, d: outline above and below the axis. D, A: fins on the back and under the tail [from, to, height, shape, lean, rays, options].
    // tail: kind, length, spread, notch. pec, pel: paired fins [t, k, length, from, to]. adi: adipose fin. eye [t, k, radius, iris]. jaw: mouth [length, y, slope]. bg: before the body, skin: on the body, top: last
    const REAL = {
      // perch: high back, two back fins, a black spot at the end of the first, wedge-shaped bars, red lower fins
      egli: { x: [-0.47, 0.32], u: [[0, 0.012], [0.08, 0.062], [0.2, 0.125], [0.34, 0.158], [0.55, 0.125], [0.85, 0.046], [1, 0.036]], d: [[0, 0.018], [0.1, 0.062], [0.3, 0.112], [0.5, 0.115], [0.72, 0.075], [0.88, 0.04], [1, 0.036]],
        D: [[0.27, 0.57, 0.145, SPINY, 0.45, 13, { col: 'top', tip: 'body', cut: 0.3 }], [0.6, 0.79, 0.095, SOFT, 0.6, 10, { col: 'top', tip: 'body' }]], A: [[0.64, 0.79, 0.09, SOFT, 0.6, 7]], tail: ['fork', 0.17, 0.125, 0.3], pec: [0.27, -0.25, 0.12, 0.9, 0.2, 'body'], pel: [0.36, -0.95, 0.12, 1.25, 0.55], eye: [0.115, 0.34, 0.023, '#e8a83a'], jaw: [0.085, 0.022, 0.018],
        scale: 9, skin(c, S, sp) {
          [[0.25, 0.05], [0.35, 0.052], [0.46, 0.055], [0.57, 0.05], [0.68, 0.045], [0.79, 0.038], [0.9, 0.03]].forEach(([t, w], i) => {
            const [a, b, e] = [off(at(S, t - w / 2), 1.02), off(at(S, t + w / 2), 1.02), off(at(S, t + 0.006), i % 2 ? -0.5 : -0.72)];
            path(c, rgba(sp.mark, 0.78), a[0], a[1], a[0] + 0.006, (a[1] + e[1]) / 2, e[0], e[1], b[0] + 0.004, (b[1] + e[1]) / 2, b[0], b[1]);
          });
        }, top(c, S) {
          const p = off(at(S, 0.545), 1.35);
          dot(c, p[0] + 0.02, p[1], 0.026, 0.024, '#14181c');
        } },
      // whitefish: slim silver body, small mouth under a blunt snout, large scales, adipose fin, deep fork
      felchen: { x: [-0.47, 0.32], u: [[0, 0.016], [0.06, 0.04], [0.2, 0.078], [0.4, 0.1], [0.65, 0.074], [0.88, 0.03], [1, 0.028]], d: [[0, 0.01], [0.08, 0.044], [0.25, 0.088], [0.45, 0.103], [0.7, 0.065], [0.88, 0.03], [1, 0.028]],
        D: [[0.39, 0.52, 0.115, SOFT, 0.75, 9, { tip: 'top' }]], A: [[0.7, 0.82, 0.062, SOFT, 0.7, 9]], adi: [0.8, 0.042], tail: ['fork', 0.19, 0.15, 0.62, { edge: 'top' }], pec: [0.23, -0.55, 0.12, 0.6, 0.15], pel: [0.47, -0.95, 0.08, 1.0, 0.45], eye: [0.085, 0.12, 0.0235, '#e8eef4'], jaw: [0.035, 0.021, 0.004], scale: 9, metal: 1, skin(c, S) {
          c.setLineDash([0.008, 0.007]);
          line(c, 'rgba(70,100,130,.5)', 0.005, ...off(at(S, 0.24), 0.12), at(S, 0.6).x, at(S, 0.6).y - 0.004, at(S, 0.99).x, at(S, 0.99).y);
          c.setLineDash([]);
        } },
      // rudd: deep golden body, mouth turned up, blood-red fins, the back fin set far behind the belly fins
      rudd: { x: [-0.45, 0.31], u: [[0, 0.01], [0.08, 0.062], [0.25, 0.135], [0.45, 0.16], [0.7, 0.1], [0.9, 0.046], [1, 0.042]], d: [[0, 0.02], [0.08, 0.072], [0.25, 0.135], [0.45, 0.16], [0.7, 0.095], [0.9, 0.044], [1, 0.042]],
        D: [[0.54, 0.67, 0.125, SOFT, 0.75, 9]], A: [[0.68, 0.82, 0.095, SOFT, 0.7, 10]], tail: ['fork', 0.19, 0.155, 0.52], pec: [0.25, -0.55, 0.11, 0.9, 0.3], pel: [0.43, -0.95, 0.115, 1.2, 0.5], eye: [0.105, 0.2, 0.025, '#ff8a2a'], jaw: [0.04, -0.012, 0.03], scale: 9, net: 0.7 },
      // bleak: a thin silver blade, green back, mouth cut upwards, long fin under the tail starting below the back fin
      bleak: { x: [-0.47, 0.33], u: [[0, 0.004], [0.08, 0.03], [0.3, 0.058], [0.55, 0.055], [0.88, 0.021], [1, 0.02]], d: [[0, 0.016], [0.08, 0.044], [0.3, 0.082], [0.5, 0.084], [0.75, 0.05], [0.9, 0.023], [1, 0.02]],
        D: [[0.52, 0.62, 0.082, SOFT, 0.8, 8]], A: [[0.6, 0.83, 0.058, [[0, 0.8], [0.08, 1], [0.4, 0.5], [1, 0.25]], 0.5, 16]], tail: ['fork', 0.17, 0.125, 0.66], pec: [0.23, -0.5, 0.11, 0.35, 0.05], pel: [0.42, -0.95, 0.06, 0.9, 0.4], eye: [0.1, 0.16, 0.0255, '#f4fbff'], jaw: [0.03, -0.008, 0.028], scale: 8, metal: 1, sheen: '#3ab8a0' },
      // gudgeon: a little rod, mouth below with one barbel at each corner, a row of dark blotches, speckled fins
      gudgeon: { x: [-0.47, 0.33], u: [[0, 0.026], [0.06, 0.05], [0.16, 0.072], [0.34, 0.09], [0.6, 0.062], [0.88, 0.028], [1, 0.026]], d: [[0, 0.014], [0.05, 0.034], [0.2, 0.06], [0.4, 0.066], [0.65, 0.05], [0.88, 0.026], [1, 0.026]],
        D: [[0.38, 0.51, 0.115, SOFT, 0.7, 8, { spots: 1 }]], A: [[0.69, 0.78, 0.068, SOFT, 0.7, 7]], tail: ['fork', 0.17, 0.12, 0.45, { spots: 1 }], pec: [0.2, -0.75, 0.135, 0.55, 0.05], pel: [0.42, -0.95, 0.085, 0.8, 0.25], eye: [0.12, 0.56, 0.0205, '#f0c860'], jaw: [0.046, 0.03, 0.006], barbs: [[0.042, 0.036, 0.055, 0.07, 0.012]], scale: 7,
        skin(c, S, sp) {
          for (let i = 0; i < 8; i++) dot(c, ...off(at(S, 0.26 + i * 0.098), 0.16), 0.026 - i * 0.0012, 0.019 - i * 0.0008, rgba(sp.mark, 0.72));
          for (let i = 0; i < 22; i++) dot(c, ...off(at(S, 0.14 + ((i * 37) % 82) / 100), 0.45 + ((i * 29) % 50) / 100), 0.006, 0.005, rgba(sp.mark, 0.6));
        } },
      // tench: stout olive-gold body with a thick tail root, tiny scales, dark rounded fins, square tail, small red eye, one tiny barbel
      tench: { x: [-0.47, 0.32], u: [[0, 0.018], [0.07, 0.06], [0.2, 0.108], [0.42, 0.14], [0.65, 0.118], [0.88, 0.078], [1, 0.072]], d: [[0, 0.02], [0.08, 0.066], [0.25, 0.118], [0.45, 0.136], [0.7, 0.108], [0.9, 0.075], [1, 0.072]],
        D: [[0.43, 0.58, 0.13, ROUND, 0.5, 9]], A: [[0.68, 0.79, 0.1, ROUND, 0.5, 8]], tail: ['fork', 0.165, 0.118, 0.1], pec: [0.25, -0.6, 0.13, 1.0, 0.1], pel: [0.44, -0.95, 0.125, 1.5, 0.45], eye: [0.115, 0.28, 0.0165, '#ff4a1e'], jaw: [0.045, 0.012, 0.012], barbs: [[0.048, 0.026, 0.028, 0.026, 0.006]], scale: 15, net: 0.35 },
      // brown trout: butter-yellow flanks, black spots and red ones ringed with white, adipose fin tipped red, broad square tail, mouth past the eye
      trout: { x: [-0.47, 0.31], u: [[0, 0.018], [0.06, 0.05], [0.18, 0.088], [0.4, 0.112], [0.68, 0.08], [0.88, 0.05], [1, 0.05]], d: [[0, 0.024], [0.08, 0.06], [0.25, 0.1], [0.45, 0.112], [0.7, 0.078], [0.88, 0.05], [1, 0.05]],
        D: [[0.4, 0.55, 0.11, SOFT, 0.65, 11, { spots: 1 }]], A: [[0.69, 0.79, 0.08, SOFT, 0.65, 9, { edge: '#ffffff' }]], adi: [0.81, 0.045, '#e8482a'], tail: ['fork', 0.16, 0.125, 0.14, { spots: 1 }], pec: [0.23, -0.6, 0.12, 0.8, 0.15], pel: [0.48, -0.95, 0.09, 1.0, 0.45], eye: [0.1, 0.3, 0.023, '#f0d070'], jaw: [0.108, 0.024, 0.024], scale: 0,
        skin(c, S) {
          for (let i = 0; i < 34; i++) {
            const p = off(at(S, 0.05 + ((i * 41) % 92) / 100), 0.02 + ((i * 31) % 90) / 100);
            dot(c, p[0], p[1], 0.0105, 0.0095, 'rgba(34,24,18,.85)');
          }
          for (let i = 0; i < 13; i++) {
            const p = off(at(S, 0.28 + i * 0.054), (i % 2 ? -0.24 : 0.02) + (i % 3) * 0.05);
            dot(c, p[0], p[1], 0.0165, 0.015, 'rgba(255,250,225,.85)');
            dot(c, p[0], p[1], 0.0105, 0.0095, '#d8281c');
          }
        } },
      // burbot: broad flat frog-like head, one barbel under the chin, a short back fin then a very long one, round tail, marbled skin without visible scales
      burbot: { x: [-0.5, 0.42], u: [[0, 0.026], [0.05, 0.05], [0.14, 0.072], [0.28, 0.084], [0.5, 0.066], [0.8, 0.036], [1, 0.022]], d: [[0, 0.02], [0.06, 0.05], [0.2, 0.088], [0.34, 0.095], [0.55, 0.062], [0.8, 0.034], [1, 0.022]],
        D: [[0.31, 0.4, 0.062, ROUND, 0.5, 7, { spots: 1 }], [0.42, 0.97, 0.064, LONG, 0.35, 34, { spots: 1 }]], A: [[0.48, 0.97, 0.056, LONG, 0.35, 30, { spots: 1 }]], tail: ['round', 0.115, 0.052, 0, { spots: 1 }], pec: [0.235, -0.35, 0.125, 0.75, -0.1], pel: [0.19, -0.95, 0.105, 0.95, 0.7], eye: [0.082, 0.62, 0.016, '#f0c040'], jaw: [0.108, 0.018, 0.02], barbs: [[0.045, 0.052, 0.0, 0.085, 0.011]], scale: 0,
        skin(c, S, sp) {
          for (let i = 0; i < 44; i++) {
            const p = off(at(S, 0.04 + ((i * 29) % 94) / 100), -0.45 + ((i * 47) % 145) / 100);
            c.save();
            c.translate(p[0], p[1]);
            c.rotate(i * 1.3);
            dot(c, 0, 0, 0.03 - (i % 4) * 0.004, 0.012, rgba(i % 3 ? sp.mark : sp.belly, i % 3 ? 0.62 : 0.4));
            c.restore();
          }
        } },
      // bitterling: tiny, as deep as a coin, a turquoise stripe running into the tail, rosy breast, red in the fins
      bitter: { x: [-0.42, 0.29], u: [[0, 0.012], [0.08, 0.07], [0.22, 0.152], [0.42, 0.195], [0.66, 0.125], [0.9, 0.05], [1, 0.045]], d: [[0, 0.018], [0.08, 0.075], [0.25, 0.155], [0.45, 0.18], [0.7, 0.108], [0.9, 0.048], [1, 0.045]],
        D: [[0.42, 0.68, 0.12, SOFT, 0.6, 11, { tip: 'mark2', col: 'top' }]], A: [[0.56, 0.76, 0.105, SOFT, 0.6, 10, { tip: 'mark2', col: 'mark2' }]], tail: ['fork', 0.17, 0.135, 0.45], pec: [0.26, -0.4, 0.09, 0.8, 0.2, 'body'], pel: [0.4, -0.95, 0.09, 1.3, 0.6, 'mark2'], eye: [0.115, 0.2, 0.0275, '#ff5a3a'], jaw: [0.03, 0.012, 0.008], scale: 8, net: 0.6,
        skin(c, S, sp) {
          for (let i = 0; i < 5; i++) dot(c, -0.24 + i * 0.045, 0.1, 0.1, 0.075, rgba(sp.mark2, 0.13));
          strip(c, S, -0.07, 0.09, 0.44, 1);
          c.fillStyle = rgba(sp.mark, 0.9);
          c.fill();
        } },
      // arctic char: dark back with pale spots, fire-red belly, lower fins red with a pure white front edge, adipose fin
      char: { x: [-0.47, 0.32], u: [[0, 0.016], [0.06, 0.046], [0.18, 0.082], [0.4, 0.102], [0.68, 0.07], [0.9, 0.034], [1, 0.034]], d: [[0, 0.022], [0.08, 0.056], [0.25, 0.098], [0.46, 0.112], [0.7, 0.072], [0.9, 0.036], [1, 0.034]],
        D: [[0.41, 0.54, 0.1, SOFT, 0.7, 10, { col: 'top' }]], A: [[0.69, 0.79, 0.08, SOFT, 0.7, 9, { edge: '#ffffff' }]], adi: [0.82, 0.042], tail: ['fork', 0.18, 0.14, 0.4, { col: 'top', tip: 'fin' }], pec: [0.23, -0.62, 0.125, 0.8, 0.15, 'fin', 1], pel: [0.48, -0.95, 0.095, 1.05, 0.45, 'fin', 1], eye: [0.098, 0.28, 0.022, '#e8d890'], jaw: [0.092, 0.024, 0.02], scale: 0,
        skin(c, S, sp) {
          for (let j = 0; j < 6; j++) {
            strip(c, S, -1, -0.62 + j * 0.09, 0.16, 0.98);
            c.fillStyle = rgba(sp.mark, 0.26);
            c.fill();
          }
          for (let i = 0; i < 44; i++) dot(c, ...off(at(S, 0.2 + ((i * 37) % 78) / 100), -0.35 + ((i * 53) % 120) / 100), 0.0085, 0.0075, 'rgba(255,240,214,.92)');
        } },
      // pike: a duck's bill full of teeth, back fin and lower fin opposite each other just before the tail, rows of pale beans on green
      pike: { x: [-0.56, 0.42], u: [[0, 0.014], [0.05, 0.018], [0.12, 0.024], [0.2, 0.054], [0.3, 0.078], [0.55, 0.085], [0.76, 0.074], [0.92, 0.034], [1, 0.03]], d: [[0, 0.022], [0.05, 0.03], [0.14, 0.048], [0.26, 0.075], [0.5, 0.088], [0.74, 0.074], [0.92, 0.034], [1, 0.03]],
        D: [[0.75, 0.88, 0.115, ROUND, 0.6, 12, { spots: 1 }]], A: [[0.77, 0.88, 0.105, ROUND, 0.6, 11, { spots: 1 }]], tail: ['fork', 0.17, 0.15, 0.5, { spots: 1 }], pec: [0.27, -0.75, 0.105, 0.75, 0.15], pel: [0.56, -0.95, 0.095, 0.95, 0.35], eye: [0.168, 0.72, 0.0185, '#ffd23a'], jaw: [0.138, 0.014, 0.012], teeth: 11, scale: 0,
        skin(c, S, sp) {
          for (let j = 0; j < 6; j++) for (let i = 0; i < 17; i++) {
            const p = off(at(S, 0.27 + i * 0.043 + (j % 2) * 0.021), 0.72 - j * 0.25);
            dot(c, p[0], p[1], 0.0135, 0.0072, rgba(sp.mark, 0.85 - j * 0.05));
          }
          line(c, rgba(sp.mark, 0.8), 0.009, ...off(at(S, 0.2), 0.1), -0.33, 0.02, ...off(at(S, 0.25), -0.5));
        } },
      // sea bass: long silver body, two separate back fins (the first all spines), large mouth, dark smudge on the gill cover
      bass: { x: [-0.48, 0.32], u: [[0, 0.012], [0.08, 0.05], [0.2, 0.088], [0.38, 0.106], [0.65, 0.076], [0.88, 0.04], [1, 0.038]], d: [[0, 0.022], [0.08, 0.06], [0.25, 0.1], [0.45, 0.108], [0.7, 0.075], [0.88, 0.04], [1, 0.038]],
        D: [[0.33, 0.55, 0.12, SPINY, 0.5, 8, { cut: 0.42 }], [0.59, 0.76, 0.088, SOFT, 0.65, 11]], A: [[0.66, 0.78, 0.082, SOFT, 0.65, 9]], tail: ['fork', 0.18, 0.145, 0.42], pec: [0.27, -0.25, 0.11, 0.7, 0.1], pel: [0.34, -0.95, 0.105, 1.0, 0.45], eye: [0.108, 0.26, 0.0235, '#f0e8c0'], jaw: [0.092, 0.018, 0.026], scale: 11, metal: 1, lateral: 0.3,
        top(c, S) {
          dot(c, ...off(at(S, 0.225), 0.36), 0.017, 0.022, 'rgba(24,30,44,.72)');
        } },
      // gilthead bream: tall oval, steep brow with a gold bar between the eyes, black blotch where the flank line starts with rust below it, one long back fin
      orata: { x: [-0.43, 0.3], u: [[0, 0.02], [0.06, 0.082], [0.16, 0.16], [0.36, 0.196], [0.62, 0.136], [0.88, 0.046], [1, 0.04]], d: [[0, 0.024], [0.08, 0.08], [0.24, 0.142], [0.45, 0.158], [0.7, 0.102], [0.9, 0.044], [1, 0.04]],
        D: [[0.23, 0.82, 0.085, [[0, 0.5], [0.15, 1], [0.5, 0.82], [0.9, 0.62], [1, 0.3]], 0.4, 24, { line: 1 }]], A: [[0.59, 0.82, 0.066, SOFT, 0.45, 13]], tail: ['fork', 0.2, 0.165, 0.58, { tips: '#20242e' }], pec: [0.29, -0.3, 0.19, 0.55, 0.2], pel: [0.35, -0.95, 0.105, 1.1, 0.55], eye: [0.15, 0.42, 0.0275, '#f4e8b8'], jaw: [0.055, 0.034, 0.012], scale: 12, metal: 1, lateral: 0.42,
        skin(c, S, sp) {
          for (let i = 0; i < 6; i++) {
            strip(c, S, 0.72 - i * 0.24, 0.66 - i * 0.24, 0.3, 0.97);
            c.fillStyle = 'rgba(120,128,136,.28)';
            c.fill();
          }
        }, top(c, S, sp) {
          const p = off(at(S, 0.09), 0.84);
          c.save();
          c.translate(p[0] + 0.012, p[1] + 0.006);
          c.rotate(-0.92);
          dot(c, 0, 0, 0.05, 0.021, '#c8861a');
          dot(c, 0, -0.002, 0.044, 0.0155, '#ffd23a');
          c.restore();
          dot(c, ...off(at(S, 0.265), 0.4), 0.026, 0.034, 'rgba(26,28,38,.88)');
          dot(c, ...off(at(S, 0.255), 0.05), 0.02, 0.026, 'rgba(216,96,60,.55)');
        } },
      // sardine: blue-green back, bright silver belly, a row of dark dots high on the flank, one small back fin in the middle, rays on the gill cover
      sardine: { x: [-0.47, 0.33], u: [[0, 0.012], [0.08, 0.042], [0.25, 0.07], [0.48, 0.076], [0.75, 0.046], [0.92, 0.022], [1, 0.02]], d: [[0, 0.02], [0.08, 0.054], [0.28, 0.086], [0.5, 0.09], [0.75, 0.054], [0.92, 0.024], [1, 0.02]],
        D: [[0.41, 0.54, 0.088, SOFT, 0.75, 9]], A: [[0.75, 0.91, 0.027, [[0, 0.8], [0.6, 0.7], [1, 1]], 0.5, 12]], tail: ['fork', 0.17, 0.13, 0.68], pec: [0.23, -0.72, 0.1, 0.45, 0.1], pel: [0.52, -0.96, 0.055, 0.9, 0.4], eye: [0.105, 0.14, 0.024, '#f8fcff'], jaw: [0.05, -0.002, 0.034], scale: 7, net: 0.6, metal: 1, sheen: '#2a9ad8',
        skin(c, S) {
          for (let i = 0; i < 9; i++) dot(c, ...off(at(S, 0.265 + i * 0.075), 0.34), 0.0125 - i * 0.0007, 0.0115 - i * 0.0006, 'rgba(16,30,66,.8)');
        }, top(c, S) {
          for (let i = 0; i < 5; i++) line(c, 'rgba(60,84,116,.55)', 0.005, -0.335, -0.012 + i * 0.006, -0.325 + i * 0.004, 0.012 + i * 0.008, -0.33 + i * 0.012, 0.03 + i * 0.006);
        } },
      // grass goby: bug eyes on top of a thick-lipped head, two back fins and a round tail striped lengthwise, belly fins joined in a cup, wavy crossbars, a dark spot at the tail root
      goby: { x: [-0.46, 0.34], u: [[0, 0.026], [0.05, 0.055], [0.14, 0.09], [0.3, 0.095], [0.6, 0.07], [0.88, 0.05], [1, 0.046]], d: [[0, 0.03], [0.06, 0.062], [0.2, 0.092], [0.38, 0.09], [0.65, 0.062], [0.88, 0.048], [1, 0.046]],
        D: [[0.31, 0.47, 0.11, ROUND, 0.35, 6, { bands: 1 }], [0.51, 0.87, 0.098, LONG, 0.5, 15, { bands: 1 }]], A: [[0.56, 0.86, 0.076, LONG, 0.5, 13, { col: 'top' }]], tail: ['round', 0.165, 0.085, 0, { bands: 1 }], pec: [0.255, -0.1, 0.13, 1.0, -0.6, 'fin'], pel: [0.29, -0.95, 0.09, 1.25, 0.35, 'top'], eye: [0.115, 0.86, 0.0235, '#f4d880'], jaw: [0.078, 0.016, 0.022], lips: 1, scale: 11, net: 0.35,
        skin(c, S, sp) {
          for (let i = 0; i < 12; i++) {
            const t = 0.29 + i * 0.058;
            const [a, b] = [off(at(S, t), 0.95), off(at(S, t), -0.55)];
            line(c, rgba(sp.mark, 0.5), 0.021, a[0], a[1], a[0] + (i % 2 ? 0.022 : -0.014), (a[1] + b[1]) / 2, b[0], b[1]);
          }
          for (let i = 0; i < 9; i++) dot(c, ...off(at(S, 0.12 + ((i * 37) % 11) / 100), -0.55 + i * 0.11), 0.0085, 0.0085, 'rgba(255,248,214,.8)');
          dot(c, ...off(at(S, 0.965), 0), 0.018, 0.021, rgba(sp.mark, 0.9));
        } },
      // flathead mullet: broad flat head, blunt snout with a thin mouth, glassy eyelid, two short back fins far apart, stripes along the scale rows
      mullet: { x: [-0.47, 0.32], u: [[0, 0.03], [0.04, 0.046], [0.14, 0.064], [0.3, 0.088], [0.5, 0.094], [0.78, 0.056], [0.92, 0.04], [1, 0.04]], d: [[0, 0.024], [0.05, 0.05], [0.18, 0.088], [0.4, 0.108], [0.62, 0.09], [0.86, 0.046], [1, 0.04]],
        D: [[0.42, 0.52, 0.098, SPINY, 0.65, 4, { cut: 0.4 }], [0.69, 0.79, 0.085, SOFT, 0.7, 8]], A: [[0.68, 0.79, 0.082, SOFT, 0.7, 8]], tail: ['fork', 0.18, 0.15, 0.52], pec: [0.25, 0.22, 0.12, 0.35, -0.15], pel: [0.37, -0.95, 0.1, 0.85, 0.35], eye: [0.1, 0.22, 0.021, '#e8dcb0'], jaw: [0.036, 0.008, 0.012], scale: 8, net: 0.6, metal: 1,
        skin(c, S, sp) {
          for (let i = 0; i < 7; i++) {
            strip(c, S, 0.8 - i * 0.21, 0.74 - i * 0.21, 0.24, 0.98);
            c.fillStyle = rgba(sp.mark, 0.5 - i * 0.035);
            c.fill();
          }
        }, top(c, S) {
          dot(c, ...off(at(S, 0.1), 0.22), 0.037, 0.024, 'rgba(255,255,255,.26)');
          dot(c, ...off(at(S, 0.252), 0.22), 0.011, 0.014, 'rgba(20,24,40,.75)');
        } },
      // red mullet: steep forehead, two long barbels under the chin, big loose scales, red with golden lines, a banded first back fin
      triglia: { x: [-0.44, 0.33], u: [[0, 0.0], [0.05, 0.062], [0.12, 0.108], [0.28, 0.124], [0.55, 0.09], [0.85, 0.04], [1, 0.036]], d: [[0, 0.036], [0.06, 0.062], [0.25, 0.088], [0.45, 0.09], [0.7, 0.066], [0.88, 0.038], [1, 0.036]],
        D: [[0.27, 0.44, 0.125, SPINY, 0.55, 7, { bands: 1 }], [0.56, 0.73, 0.076, SOFT, 0.6, 9]], A: [[0.63, 0.75, 0.066, SOFT, 0.6, 7]], tail: ['fork', 0.18, 0.145, 0.55, { bands: 1 }], pec: [0.27, -0.35, 0.125, 0.7, 0.05], pel: [0.31, -0.95, 0.11, 0.95, 0.4], eye: [0.13, 0.64, 0.0235, '#ffe0c0'], jaw: [0.046, 0.034, 0.008], barbs: [[0.055, 0.058, 0.075, 0.115, 0.012], [0.07, 0.06, 0.12, 0.09, 0.011]], scale: 7, net: 0.75,
        skin(c, S, sp) {
          [0.12, -0.18, -0.46].forEach((k, i) => {
            strip(c, S, k - 0.06, k + 0.06, 0.26, 0.98);
            c.fillStyle = rgba(sp.mark, 0.72 - i * 0.12);
            c.fill();
          });
        } },
      // garfish: a needle with both jaws drawn out (the lower one longer), back and lower fins far back and opposite, tail lobe longer below
      garfish: { x: [-0.47, 0.55], u: [[0, 0.016], [0.06, 0.03], [0.2, 0.04], [0.5, 0.043], [0.8, 0.03], [0.93, 0.015], [1, 0.014]], d: [[0, 0.012], [0.07, 0.03], [0.22, 0.044], [0.5, 0.047], [0.8, 0.03], [0.93, 0.015], [1, 0.014]],
        D: [[0.75, 0.94, 0.07, [[0, 0.7], [0.12, 1], [0.35, 0.42], [1, 0.25]], 0.6, 14]], A: [[0.72, 0.94, 0.078, [[0, 0.7], [0.12, 1], [0.35, 0.42], [1, 0.25]], 0.6, 16]], tail: ['fork', 0.13, 0.095, 0.55, { dn: 1.3 }], pec: [0.17, -0.1, 0.075, 0.4, -0.05], pel: [0.6, -0.95, 0.045, 0.8, 0.35], eye: [0.058, 0.14, 0.0195, '#f8f0c8'], scale: 0, metal: 1, sheen: '#2ab89a',
        bg(c, S, sp) {
          P(c, grad(c, -0.44, 0, -0.76, 0, sp.top, sh(sp.top, 1.3)), -0.42, -0.026, -0.47, -0.017, -0.735, -0.006, -0.735, 0.0, -0.44, 0.006);
          P(c, grad(c, -0.44, 0, -0.76, 0, sp.body, sh(sp.top, 1.5)), -0.42, 0.024, -0.47, 0.016, -0.765, 0.009, -0.765, 0.003, -0.44, -0.002);
          for (let i = 0; i < 19; i++) P(c, '#ffffff', -0.715 + i * 0.0135, i % 2 ? -0.002 : 0.005, -0.71 + i * 0.0135, i % 2 ? 0.008 : -0.006, -0.705 + i * 0.0135, i % 2 ? -0.002 : 0.005);
        } },
      // eel: a snake of a fish, one fin running round the tail tip, a small round breast fin, no belly fins, small eye, lower jaw a little longer
      eel: { x: [-0.62, 0.66], wave: [0.055, 1.15], u: [[0, 0.012], [0.03, 0.024], [0.1, 0.044], [0.2, 0.052], [0.6, 0.044], [0.88, 0.024], [1, 0.006]], d: [[0, 0.018], [0.03, 0.03], [0.1, 0.048], [0.22, 0.056], [0.6, 0.046], [0.88, 0.024], [1, 0.006]],
        D: [[0.3, 0.995, 0.034, [[0, 0.1], [0.15, 0.8], [0.7, 1.1], [1, 0.9]], 0.25, 40]], A: [[0.43, 0.995, 0.034, [[0, 0.1], [0.15, 0.8], [0.7, 1.1], [1, 0.9]], 0.25, 32]], pec: [0.145, 0.05, 0.062, 0.9, -0.5], eye: [0.047, 0.36, 0.0135, '#ffd84a'], jaw: [0.062, 0.004, 0.008], scale: 0, lateral: 0.05 },
      // Adriatic sturgeon: long shark-like body, five rows of bony shields, a broad blunt snout, four barbels nearer its tip than the mouth, tail with a long upper lobe
      sturgeon: { x: [-0.58, 0.42], u: [[0, 0.004], [0.06, 0.026], [0.15, 0.054], [0.28, 0.082], [0.5, 0.074], [0.78, 0.04], [1, 0.016]], d: [[0, 0.012], [0.06, 0.028], [0.15, 0.038], [0.3, 0.06], [0.5, 0.062], [0.78, 0.036], [1, 0.016]],
        D: [[0.73, 0.85, 0.095, SOFT, 0.75, 16]], A: [[0.79, 0.87, 0.07, SOFT, 0.8, 11]], tail: ['shark', 0.27, 0.2], pec: [0.255, -0.85, 0.165, 0.62, 0.15], pel: [0.69, -0.95, 0.08, 0.95, 0.4], eye: [0.125, 0.3, 0.0115, '#f0d890'], barbs: [[0.052, 0.022, 0.03, 0.068, 0.0065], [0.06, 0.024, 0.046, 0.07, 0.0065], [0.07, 0.026, 0.062, 0.071, 0.0065], [0.08, 0.028, 0.079, 0.07, 0.0065]], scale: 0,
        skin(c, S, sp) {
          for (let i = 0; i < 60; i++) star4(c, ...off(at(S, 0.24 + ((i * 37) % 74) / 100), -0.6 + ((i * 53) % 140) / 100), 0.008, 'rgba(255,255,255,.4)');
        }, top(c, S, sp) {
          // the mouth hangs below like a small tube
          path(c, sh(sp.belly, 0.8), -0.475, 0.032, -0.482, 0.066, -0.452, 0.07, -0.42, 0.068, -0.42, 0.038);
          line(c, '#8a5a5a', 0.008, -0.478, 0.062, -0.452, 0.075, -0.428, 0.063);
          const shield = (p, k, r) => {
            const [x, y] = off(p, k);
            c.save();
            c.translate(x, y);
            c.rotate(Math.atan2(p.ty, p.tx));
            P(c, sh(sp.top, 0.62), -r * 1.25, 0, -r * 0.1, -r, r * 1.35, 0, -r * 0.1, r * 0.85);
            P(c, sp.plate, -r * 1.02, 0, -r * 0.1, -r * 0.78, r * 1.1, 0, -r * 0.1, r * 0.62);
            line(c, sh(sp.top, 0.8), 0.004, -r * 0.8, 0, 0, -r * 0.08, r * 0.95, 0);
            c.restore();
          };
          for (let i = 0; i < 11; i++) shield(at(S, 0.23 + i * 0.045), 1.02, 0.0235 - i * 0.0008);
          for (let i = 0; i < 25; i++) shield(at(S, 0.235 + i * 0.0298), 0.1, 0.0125 - i * 0.0002);
          for (let i = 0; i < 8; i++) shield(at(S, 0.31 + i * 0.05), -0.86, 0.0135);
        } },
    };
    function natEye(c, x, y, r, iris) {
      dot(c, x, y, r * 1.18, r * 1.18, 'rgba(18,22,36,.45)');
      dot(c, x, y, r, r, iris);
      dot(c, x, y, r * 0.86, r * 0.86, ball(c, x, y, r, sh(iris, 1.4), iris, sh(iris, 0.72)));
      dot(c, x - r * 0.04, y, r * 0.52, r * 0.55, '#10131f');
      dot(c, x - r * 0.24, y - r * 0.3, r * 0.2, r * 0.19, '#ffffff');
    }
    function real(c, sp) {
      const q = REAL[sp.k];
      const [x0, x1] = q.x;
      const col = k => (!k ? sp.fin : k[0] === '#' ? k : sp[k] || sp.fin);
      const tip = sp.tip || sh(sp.fin, 1.25);
      const [wa, wn] = q.wave || [0, 1];
      const S = spine(t => {
        const [a, b] = [curve(q.u, t), curve(q.d, t)];
        return [lerp(x0, x1, t), (b - a) / 2 + wa * Math.sin(t * TAU * wn + 0.5) * Math.min(1, 0.35 + t * 1.6), Math.max(0.002, (a + b) / 2)];
      }, 110);
      const e = S[S.length - 1];
      if (q.bg) q.bg(c, S, sp);
      // ---- tail
      if (q.tail) {
        const [kind, l, s, notch, o = {}] = q.tail;
        const [x, y, w] = [e.x - 0.012, e.y, e.w * 0.96];
        const base = col(o.col);
        const end = o.tip ? col(o.tip) : tip;
        c.save();
        c.beginPath();
        if (kind === 'round') {
          c.moveTo(x, y - w);
          c.bezierCurveTo(x + l * 0.45, y - s * 1.12, x + l, y - s * 0.85, x + l, y);
          c.bezierCurveTo(x + l, y + s * 0.85, x + l * 0.45, y + s * 1.12, x, y + w);
        } else if (kind === 'shark') {
          c.moveTo(x - 0.05, y - w * 1.6);
          c.quadraticCurveTo(x + l * 0.45, y - s * 0.25, x + l, y - s);
          c.quadraticCurveTo(x + l * 0.62, y - s * 0.34, x + l * 0.36, y + 0.004);
          c.quadraticCurveTo(x + l * 0.4, y + s * 0.3, x + l * 0.36, y + s * 0.55);
          c.quadraticCurveTo(x + l * 0.1, y + s * 0.34, x - 0.05, y + w * 1.5);
        } else {
          const dn = o.dn || 1;
          c.moveTo(x, y - w);
          c.quadraticCurveTo(x + l * 0.35, y - w - (s - w) * 0.45, x + l * 0.94, y - s);
          c.quadraticCurveTo(x + l * 1.02, y - s * 0.95, x + l * 0.98, y - s * 0.8);
          c.quadraticCurveTo(x + l * (1 - notch * 0.62), y - s * 0.3, x + l * (1 - notch), y);
          c.quadraticCurveTo(x + l * (1 - notch * 0.62), y + s * 0.3 * dn, x + l * (0.98 + (dn - 1)), y + s * 0.8 * dn);
          c.quadraticCurveTo(x + l * (1.02 + (dn - 1)), y + s * 0.95 * dn, x + l * (0.94 + (dn - 1)), y + s * dn);
          c.quadraticCurveTo(x + l * 0.35, y + w + (s - w) * 0.45, x, y + w);
        }
        c.closePath();
        c.fillStyle = grad(c, x, y, x + l, y, sh(base, 0.82), base, end);
        c.fill();
        if (o.edge) {
          c.strokeStyle = rgba(col(o.edge), 0.8);
          c.lineWidth = 0.008;
          c.stroke();
        }
        c.clip();
        for (let i = -9; i <= 9; i++) line(c, rgba(sh(base, 0.45), 0.38), 0.0045, x, y + (i / 9) * w * 0.8, x + l * 0.5, y + (i / 9) * s * 0.5, x + l * 1.1, y + (i / 9) * s * 1.12);
        if (o.spots) for (let i = 0; i < 20; i++) dot(c, x + l * (0.3 + ((i * 37) % 65) / 100), y - s + ((i * 29) % 100) * 0.02 * s, 0.0095, 0.008, rgba(sp.mark2 || sp.mark || '#2a2018', 0.75));
        if (o.bands) [0.38, 0.6, 0.82].forEach(u => line(c, rgba(sp.mark2 || sp.mark, 0.5), 0.016, x + l * u, y - s * 1.1, x + l * (u + 0.04), y, x + l * u, y + s * 1.1));
        if (o.tips) [-1, 1].forEach(d => dot(c, x + l * 1.0, y + d * s * 0.95, 0.055, 0.045, rgba(o.tips, 0.7)));
        c.restore();
      }
      // ---- fins on the back and below
      const rowFin = side => ([t0, t1, hh, T, lean, rays, o = {}]) => {
        const f = col(o.col);
        ridge(c, S, t0, t1, u => hh * curve(T, u), f, { side, lean, rays, tip: o.tip ? col(o.tip) : tip, cut: o.cut || 0.1, a: 1, ta: 0.92, ray: 0.16 });
        const p = (u, v) => {
          const b = at(S, lerp(t0, t1, u));
          const [x, y] = off(b, side * 0.93);
          const H = hh * curve(T, u) * v;
          return [x + b.nx * side * H + b.tx * H * lean, y + b.ny * side * H + b.ty * H * lean];
        };
        for (let i = 0; i <= rays; i++) line(c, rgba(sh(f, 0.45), 0.42), 0.0048, ...p(i / rays, 0), ...p(i / rays, 0.5), ...p(i / rays, 0.97));
        if (o.edge) line(c, o.edge, 0.013, ...p(0, 0), ...p(0, 0.5), ...p(0.02, 1));
        if (o.spots) for (let i = 0; i < rays * 2; i++) dot(c, ...p(((i * 37) % 95) / 100, 0.25 + ((i * 23) % 60) / 100), 0.0085, 0.007, rgba(sp.mark2 || sp.mark || '#2a2018', 0.75));
        [o.bands ? [0.3, 0.55, 0.8] : [], o.line ? [0.55] : []].flat().forEach(v => {
          c.strokeStyle = rgba(sp.mark2 || sp.mark || '#2a2a34', 0.6);
          c.lineWidth = 0.011;
          c.beginPath();
          for (let i = 0; i <= 14; i++) c.lineTo(...p(i / 14, v));
          c.stroke();
        });
      };
      (q.D || []).forEach(rowFin(1));
      (q.A || []).forEach(rowFin(-1));
      if (q.adi) {
        const [t, h, ed] = q.adi;
        const p = off(at(S, t), 0.85);
        path(c, ed || sp.top, p[0] - 0.022, p[1] + 0.006, p[0] + 0.01, p[1] - h * 0.9, p[0] + 0.045, p[1] - h, p[0] + 0.052, p[1] - h * 0.5, p[0] + 0.022, p[1] + 0.008);
        path(c, sh(sp.top, 1.15), p[0] - 0.018, p[1] + 0.006, p[0] + 0.004, p[1] - h * 0.62, p[0] + 0.03, p[1] - h * 0.72, p[0] + 0.036, p[1] - h * 0.36, p[0] + 0.016, p[1] + 0.008);
      }
      const pair = ([t, k, l, a0, a1, cc, white], back) => {
        const p = off(at(S, t), k);
        const f = col(cc);
        fan(c, p[0] + (back ? 0.03 : 0), p[1], a0, a1, u => l * (1 - 0.35 * Math.abs(u - 0.35)), back ? sh(f, 0.72) : f, { n: 7, tip: back ? sh(f, 0.9) : cc && cc !== 'fin' ? sh(f, 1.25) : tip, a: 1, ta: 0.92, notch: 0.05, ray: 0.3, root: 0.014 });
        if (white && !back) line(c, '#ffffff', 0.014, p[0], p[1], p[0] + Math.cos(a0) * l * 0.5, p[1] + Math.sin(a0) * l * 0.5, p[0] + Math.cos(a0) * l * 0.9, p[1] + Math.sin(a0) * l * 0.9);
      };
      if (q.pel) {
        pair(q.pel, 1);
        pair(q.pel);
      }
      // ---- body
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      if (q.sheen) {
        strip(c, S, 0.2, 0.42, 0.1, 1);
        c.fillStyle = rgba(q.sheen, 0.5);
        c.fill();
      }
      c.restore();
      if (q.scale) scales(c, S, sh(sp.top, 0.9), { rows: q.scale, t0: 0.235, t1: 0.985, a: q.net || 0.42, lit: q.metal ? 0.7 : 0.45 });
      c.save();
      strip(c, S, -0.99, 0.99);
      c.clip();
      if (q.skin) q.skin(c, S, sp);
      c.restore();
      if (q.lateral != null) {
        c.strokeStyle = rgba(sh(sp.top, 0.6), 0.55);
        c.lineWidth = 0.0055;
        c.beginPath();
        for (let t = 0.25; t < 0.99; t += 0.02) c.lineTo(...off(at(S, t), q.lateral * (1 - t * 0.8)));
        c.stroke();
      }
      shine(c, S, q.metal ? 0.62 : 0.36, 0.07, 0.86);
      // ---- head: gill cover, mouth, barbels, eye
      const gt = sp.k === 'sturgeon' ? 0.215 : sp.k === 'eel' ? 0.13 : sp.k === 'garfish' ? 0.145 : sp.k === 'pike' ? 0.255 : 0.225;
      const g = at(S, gt);
      const [ga, gb] = [off(g, 0.62), off(g, -0.82)];
      line(c, rgba(sh(sp.top, 0.5), 0.55), 0.0085, ga[0], ga[1], g.x + g.w * 0.48, g.y, gb[0], gb[1]);
      line(c, 'rgba(255,255,255,.35)', 0.005, ga[0] - 0.01, ga[1] + 0.004, g.x + g.w * 0.38, g.y, gb[0] - 0.01, gb[1]);
      if (q.jaw) {
        const [l, y, m] = q.jaw;
        const X = S[0].x;
        const Y = S[0].y + y;
        if (q.teeth) {
          path(c, '#5a1420', X + 0.002, Y - 0.002, X + l * 0.5, Y + 0.008, X + l, Y + m, X + l * 0.5, Y + m + 0.016, X + 0.004, Y + 0.012);
          fangs(c, X + 0.008, Y + 0.0, X + l * 0.9, Y + m * 0.8, q.teeth, 0.012, 1, 1);
          fangs(c, X + 0.012, Y + 0.018, X + l * 0.8, Y + m + 0.012, q.teeth - 3, 0.013, -1, 2);
        }
        if (q.lips) {
          line(c, sh(sp.body, 0.8), 0.024, X + 0.008, Y - 0.006, X + l * 0.5, Y + m * 0.2, X + l, Y + m);
          line(c, sh(sp.body, 1.15), 0.016, X + 0.01, Y + 0.012, X + l * 0.5, Y + m * 0.9, X + l * 0.9, Y + m + 0.008);
        }
        line(c, rgba(sh(sp.top, 0.38), 0.9), 0.0085, X + 0.001, Y, X + l * 0.55, Y + m * 0.35, X + l, Y + m);
        if (l > 0.07) line(c, rgba(sh(sp.body, 1.3), 0.6), 0.006, X + l * 0.3, Y + m * 0.3 + 0.011, X + l * 0.6, Y + m * 0.7 + 0.011, X + l * 0.97, Y + m + 0.01);
        dot(c, X + 0.03, S[4].y - S[4].w * 0.42, 0.005, 0.004, rgba(sh(sp.top, 0.4), 0.8));
      }
      if (q.pec) {
        pair(q.pec);
      }
      const ep = off(at(S, q.eye[0]), q.eye[1]);
      if (q.top) q.top(c, S, sp);
      if (q.eye[1] > 0.6) dot(c, ep[0] + 0.002, ep[1] - 0.002, q.eye[2] * 1.45, q.eye[2] * 1.35, sh(sp.top, 1.08));
      natEye(c, ep[0], ep[1], q.eye[2], q.eye[3]);
      (q.barbs || []).forEach(([a, b, d, f, w]) => {
        const X = S[0].x;
        const Y = S[0].y;
        const bc = sp.barb || sh(sp.body, 0.85);
        line(c, sh(bc, 0.6), w + 0.004, X + a, Y + b, X + (a + d) / 2 - 0.02, Y + (b + f) / 2 + 0.012, X + d, Y + f);
        line(c, bc, w, X + a, Y + b, X + (a + d) / 2 - 0.02, Y + (b + f) / 2 + 0.012, X + d, Y + f);
      });
    }
    // cuttlefish: a broad oval shield edged all round by a rippling fin, eight short arms, two long clubs, eyes with a W pupil, zebra bands
    function veSeppia(c, sp) {
      [-1, 1].forEach(d => {
        const S = through([[-0.36, d * 0.03, 0.014], [-0.5, d * 0.13, 0.009], [-0.62, d * 0.05, 0.008], [-0.73, d * 0.1, 0.02], [-0.76, d * 0.105, 0.008]], 50);
        strip(c, S, -1, 1);
        c.fillStyle = sh(sp.body, 0.85);
        c.fill();
        [0, 1, 2].forEach(i => dot(c, -0.7 - i * 0.017, d * (0.093 + i * 0.004), 0.006, 0.006, '#fff4e8'));
      });
      // fringe
      c.beginPath();
      const N = 64;
      for (let i = 0; i <= N; i++) {
        const a = -2.62 + (i / N) * 5.24;
        const r = 1 + 0.035 * Math.sin(i * 1.25);
        c.lineTo(0.12 + Math.cos(a) * 0.42 * r, Math.sin(a) * 0.255 * r);
      }
      c.closePath();
      c.fillStyle = grad(c, -0.2, 0, 0.55, 0, sp.fin, sh(sp.fin, 1.1), sp.fin);
      c.fill();
      for (let i = 0; i <= 46; i++) {
        const a = -2.5 + (i / 46) * 5.0;
        line(c, rgba(sp.top, 0.32), 0.005, 0.12 + Math.cos(a) * 0.37, Math.sin(a) * 0.215, 0.12 + Math.cos(a) * 0.4, Math.sin(a) * 0.235, 0.12 + Math.cos(a) * 0.42, Math.sin(a) * 0.25);
      }
      // arms
      for (let i = 0; i < 8; i++) {
        const v = (i - 3.5) / 3.5;
        const S = through([[-0.27, v * 0.085, 0.032], [-0.4, v * 0.12, 0.025], [-0.5, v * 0.125 + 0.012 * Math.sin(i * 2), 0.015], [-0.575 + Math.abs(v) * 0.05, v * 0.095 + 0.02 * Math.cos(i * 1.7), 0.004]], 36);
        strip(c, S, -1, 1);
        c.fillStyle = grad(c, -0.27, 0, -0.57, 0, sp.body, sh(sp.body, i % 2 ? 0.92 : 1.12));
        c.fill();
        line(c, rgba(sp.top, 0.5), 0.005, ...off(S[1], -1), ...off(S[16], -1), ...off(S[33], -1));
        [6, 11, 16, 21].forEach(j => dot(c, S[j].x, S[j].y, 0.009, S[j].w * 0.75, rgba(sp.top, 0.32)));
      }
      // mantle with a point over the neck
      const mantle = () => {
        c.beginPath();
        c.moveTo(-0.215, 0);
        c.bezierCurveTo(-0.19, -0.12, -0.12, -0.225, 0.1, -0.22);
        c.bezierCurveTo(0.33, -0.21, 0.49, -0.11, 0.5, 0);
        c.bezierCurveTo(0.49, 0.11, 0.33, 0.21, 0.1, 0.22);
        c.bezierCurveTo(-0.12, 0.225, -0.19, 0.12, -0.215, 0);
        c.closePath();
      };
      dot(c, -0.24, 0, 0.1, 0.13, ball(c, -0.24, 0, 0.13, sh(sp.body, 1.3), sp.body, sh(sp.body, 0.8)));
      mantle();
      const g = c.createRadialGradient(0.1, -0.05, 0.03, 0.14, 0, 0.4);
      [[0, sp.belly], [0.45, sp.body], [1, sp.top]].forEach(q => g.addColorStop(...q));
      c.fillStyle = g;
      c.fill();
      c.save();
      mantle();
      c.clip();
      for (let i = 0; i < 13; i++) {
        const x = -0.15 + i * 0.052;
        const b = i % 2 ? 0.035 : -0.02;
        [-1, 1].forEach(d => line(c, rgba(sp.mark, 0.62), 0.017 - (i % 3) * 0.003, x - 0.03, d * 0.25, x + 0.02 + b, d * 0.13, x + b * 0.6, d * (0.035 + (i % 3) * 0.02)));
      }
      for (let i = 0; i < 30; i++) dot(c, -0.14 + ((i * 41) % 60) / 100, -0.19 + ((i * 29) % 38) / 100, 0.007, 0.006, 'rgba(255,250,236,.65)');
      line(c, 'rgba(255,255,255,.4)', 0.03, -0.08, -0.15, 0.08, -0.195, 0.28, -0.15);
      c.restore();
      [-1, 1].forEach(d => {
        dot(c, -0.255, d * 0.108, 0.05, 0.042, sh(sp.body, 0.9));
        dot(c, -0.258, d * 0.112, 0.036, 0.03, '#fff2c8');
        const w = [[-0.03, -0.008], [-0.016, 0.01], [0, -0.006], [0.016, 0.01], [0.03, -0.008]];
        c.strokeStyle = '#141018';
        c.lineWidth = 0.011;
        c.beginPath();
        w.forEach(([a, b]) => c.lineTo(-0.258 + a, d * 0.112 + b));
        c.stroke();
        line(c, sh(sp.top, 0.9), 0.012, -0.3, d * 0.112 - 0.016, -0.258, d * 0.112 - 0.038, -0.216, d * 0.112 - 0.016);
      });
    }

    // ---------------------------------------------------------------- playful fish: a round friend from beasts.js in its own skin.
    // skin() is clipped to the body and lies under the face, dress() goes on top
    const RX = { long: 0.38, square: 0.27, round: 0.3 };
    const RY = { long: 0.19, square: 0.26, round: 0.265 };
    const pal = (skin, dress, before) => (c, sp) => {
      if (before) before(c, sp);
      const rx = RX[sp.shape || 'round'];
      const ry = RY[sp.shape || 'round'];
      PAINT.puff(c, { ...sp, face: 'none', wear: sp.wear || 'none' });
      if (skin) {
        c.save();
        c.beginPath();
        if (sp.shape === 'square') c.roundRect(-rx, -ry, rx * 2, ry * 2, 0.07);
        else if (sp.shape === 'long') c.roundRect(-rx, -ry, rx * 2, ry * 2, ry);
        else c.ellipse(0, 0, rx, ry, 0, 0, TAU);
        c.clip();
        skin(c, sp, rx, ry);
        c.rotate(-0.35);
        dot(c, -0.02, -ry * 0.72, rx * 0.36, ry * 0.1, 'rgba(255,255,255,.5)');
        c.restore();
        c.save();
        c.translate(0.09, 0.09);
        c.rotate(0.35);
        dot(c, 0.045, 0, 0.075, 0.046, sp.fin);
        dot(c, 0.045, -0.008, 0.05, 0.022, 'rgba(255,255,255,.35)');
        c.restore();
      }
      if (sp.face && sp.face !== 'none') face(c, sp.face, -rx * 0.37, 0, 1, sp.iris);
      if (dress) dress(c, sp, rx, ry);
    };
    const fillBox = (c, col, rx, ry) => {
      c.fillStyle = col;
      c.fillRect(-rx, -ry, rx * 2, ry * 2);
    };

    // ---- Swiss friends
    const swCheese = pal((c, sp, rx, ry) => {
      fillBox(c, grad(c, 0, -ry, 0, ry, '#fff0a0', '#ffd04a', '#f0a82a'), rx, ry);
      c.fillStyle = '#d8842a';
      c.fillRect(rx - 0.05, -ry, 0.05, ry * 2);
      [[0.12, -0.15, 0.058], [-0.17, -0.19, 0.036], [0.17, 0.03, 0.036], [0.08, 0.18, 0.06], [-0.2, 0.17, 0.045], [-0.05, 0.2, 0.024], [0, -0.21, 0.022], [0.2, -0.06, 0.018], [-0.245, 0.01, 0.02]].forEach(([x, y, r]) => {
        dot(c, x, y, r * 1.12, r, '#fff3b0');
        dot(c, x - r * 0.05, y - r * 0.1, r, r * 0.86, '#d88a1e');
        dot(c, x + r * 0.1, y + r * 0.12, r * 0.74, r * 0.6, '#b86a14');
      });
    }, c => {
      line(c, '#4a8a3a', 0.014, 0.02, -0.25, 0.03, -0.31, 0.07, -0.36);
      [[0.03, -0.3, -2.4], [0.04, -0.31, -0.5], [0.06, -0.345, -2.0], [0.07, -0.36, -0.9]].forEach(([x, y, a]) => dot(c, x + Math.cos(a) * 0.03, y + Math.sin(a) * 0.02, 0.028, 0.015, '#6ac04e'));
    });
    const swChoc = pal((c, sp, rx, ry) => {
      fillBox(c, grad(c, 0, -ry, 0, ry, '#a8683c', '#7a4424', '#54290f'), rx, ry);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
        const x = -0.02 + i * 0.085;
        const y = -0.185 + j * 0.125;
        c.fillStyle = '#5a2f16';
        c.fillRect(x, y, 0.076, 0.114);
        c.fillStyle = grad(c, x, y, x + 0.07, y + 0.1, '#b87a4c', '#844a28');
        c.fillRect(x + 0.008, y + 0.008, 0.06, 0.096);
      }
      // silver paper peeled back at the tail end
      P(c, grad(c, 0.14, -ry, 0.4, ry, '#ffffff', '#b8c4d8', '#eef4ff'), rx, -ry, 0.15, -ry, 0.2, -0.13, 0.13, -0.07, 0.2, 0, 0.12, 0.07, 0.19, 0.12, 0.14, ry, rx, ry);
      [[0.24, -0.12, 0.3, 0.02], [0.22, 0.04, 0.33, 0.1], [0.28, -0.17, 0.36, -0.05]].forEach(([a, b, d, f]) => line(c, 'rgba(120,136,168,.6)', 0.006, a, b, (a + d) / 2, (b + f) / 2 - 0.01, d, f));
      c.fillStyle = '#d8283c';
      c.fillRect(0.25, -ry, 0.055, ry * 2);
    }, c => {
      [-1, 1].forEach(d => path(c, '#e83a4c', 0.27, -0.18, 0.27 + d * 0.05, -0.3, 0.27 + d * 0.13, -0.25, 0.27 + d * 0.12, -0.16, 0.27, -0.18));
      dot(c, 0.27, -0.185, 0.028, 0.026, '#b81c30');
    });
    const swFondue = pal((c, sp, rx, ry) => {
      fillBox(c, grad(c, -rx, 0, rx, 0, '#f0525a', '#d8283a', '#98142a'), rx, ry);
      [[0.15, 0.13], [-0.02, 0.19], [-0.2, 0.15]].forEach(([x, y]) => {
        for (let i = 0; i < 6; i++) dot(c, x + Math.cos((i / 6) * TAU) * 0.025, y + Math.sin((i / 6) * TAU) * 0.025, 0.014, 0.014, '#ffffff');
        dot(c, x, y, 0.012, 0.012, '#ffd23a');
      });
      // melted cheese over the rim
      path(c, grad(c, 0, -ry, 0, 0.05, '#fff6b8', '#ffd45a', '#f4b030'), 0.32, -0.12, 0.25, 0.03, 0.2, -0.1, 0.16, -0.13, 0.12, -0.08, 0.08, 0.1, 0.03, -0.09, -0.02, -0.14, -0.08, -0.12, -0.15, -0.14, -0.21, -0.11, -0.25, 0.04, -0.29, -0.1, -0.32, -0.2, -0.32, -0.3, 0, -0.32, 0.32, -0.3);
    }, c => {
      // two loop handles make it a pot
      [[0.02, -0.24, 0.17, -0.385, '#3aa0e0'], [-0.08, -0.25, -0.17, -0.39, '#f08a2a']].forEach(([x, y, X, Y, col]) => {
        line(c, '#c8d0dc', 0.012, x, y, (x + X) / 2, (y + Y) / 2, X, Y);
        line(c, col, 0.026, lerp(x, X, 0.62), lerp(y, Y, 0.62), lerp(x, X, 0.8), lerp(y, Y, 0.8), X, Y);
      });
      c.save();
      c.translate(0, -0.265);
      c.rotate(-0.2);
      c.fillStyle = '#d89a4a';
      c.beginPath();
      c.roundRect(-0.035, -0.03, 0.085, 0.07, 0.014);
      c.fill();
      c.fillStyle = '#ffe6a8';
      c.beginPath();
      c.roundRect(-0.028, -0.024, 0.07, 0.04, 0.01);
      c.fill();
      c.restore();
    }, c => {
      c.strokeStyle = '#2a2028';
      c.lineWidth = 0.034;
      c.beginPath();
      c.ellipse(-0.31, -0.1, 0.06, 0.05, 0, 0, TAU);
      c.stroke();
    });
    // it swims in the middle of its own woolly star
    const swEdelBody = pal(null, null, c => [[0.385, 0.075, '#dfe8e0', 0.2], [0.35, 0.07, '#ffffff', 0.55]].forEach(([r, w, col, o]) => {
      for (let i = 0; i < 9; i++) {
        c.save();
        c.rotate(o + (i / 9) * TAU);
        path(c, grad(c, 0.1, 0, r, 0, '#eaf2dc', col, '#ffffff'), 0.1, -w * 0.7, r * 0.62, -w * 1.35, r, 0, r * 0.62, w * 1.35, 0.1, w * 0.7);
        line(c, 'rgba(140,164,136,.55)', 0.007, 0.2, 0, 0.28, 0.004, r - 0.02, 0);
        c.restore();
      }
    }));
    const swEdel = (c, sp) => {
      swEdelBody(c, sp);
      for (let i = 0; i < 7; i++) {
        const a = (i / 6) * TAU;
        const [x, y] = i < 6 ? [0.12 + Math.cos(a) * 0.055, -0.15 + Math.sin(a) * 0.042] : [0.12, -0.15];
        dot(c, x, y, 0.028, 0.024, '#d89a1a');
        dot(c, x - 0.004, y - 0.006, 0.022, 0.018, '#ffe05a');
      }
    };
    const swCow = pal(c => [[0.14, -0.13, 0.13, 0.1], [0.22, 0.1, 0.09, 0.09], [-0.26, -0.1, 0.09, 0.1], [0.03, 0.23, 0.1, 0.05]].forEach(([x, y, a, b]) => {
      dot(c, x, y, a, b, '#3a3038');
      dot(c, x + a * 0.4, y + b * 0.5, a * 0.66, b * 0.66, '#3a3038');
    }), c => {
      dot(c, -0.115, 0.095, 0.115, 0.066, '#ffc0c0');
      [-1, 1].forEach(d => dot(c, -0.115 + d * 0.045, 0.08, 0.013, 0.017, '#a85a68'));
      line(c, '#8a3a4a', 0.011, -0.16, 0.115, -0.115, 0.145, -0.07, 0.115);
      [[-0.27, -1], [0.05, 1]].forEach(([x, d]) => {
        path(c, '#e8d8b8', x, -0.19, x + d * 0.12, -0.24, x + d * 0.09, -0.36, x + d * 0.045, -0.28, x - d * 0.05, -0.23);
        path(c, '#3a3038', x + d * 0.02, -0.15, x + d * 0.17, -0.2, x + d * 0.14, -0.08, x + d * 0.06, -0.06, x + d * 0.02, -0.15);
        dot(c, x + d * 0.09, -0.125, 0.035, 0.02, '#ff9aa8');
      });
      // dressed for the parade down from the alp: a wreath and a great bell
      for (let i = 0; i < 9; i++) dot(c, -0.29 + i * 0.045, -0.225 - 0.045 * Math.sin((i / 8) * Math.PI), 0.032, 0.026, i % 2 ? '#3f8a44' : '#5cae54');
      ['#ff5a7a', '#ffffff', '#ffc83a', '#5a8af0', '#ff5a7a'].forEach((col, i) => flower(c, -0.25 + i * 0.07, -0.235 - 0.045 * Math.sin(((i + 0.5) / 5) * Math.PI), 0.044, col, '#e89a1a', i));
      line(c, '#7a4a24', 0.036, -0.27, 0.16, -0.12, 0.26, 0.03, 0.21);
      path(c, grad(c, -0.2, 0, -0.04, 0, '#ffe9a0', '#f0b030', '#a86a14'), -0.165, 0.235, -0.12, 0.2, -0.075, 0.235, -0.07, 0.31, -0.035, 0.345, -0.12, 0.355, -0.205, 0.345, -0.17, 0.31, -0.165, 0.235);
      dot(c, -0.12, 0.36, 0.02, 0.018, '#8a5414');
    });
    const swWatch = pal((c, sp, rx, ry) => fillBox(c, grad(c, -rx, -ry, rx, ry, '#fff2b8', '#f0b83a', '#a86a14'), rx, ry), c => {
      // crown and bow at the top, the dial, the chain
      dot(c, 0, -0.3, 0.042, 0.03, '#d8962a');
      c.fillStyle = '#ffe08a';
      c.fillRect(-0.028, -0.3, 0.056, 0.045);
      c.strokeStyle = '#d8962a';
      c.lineWidth = 0.016;
      c.beginPath();
      c.arc(0, -0.345, 0.036, 0, TAU);
      c.stroke();
      dot(c, 0, 0, 0.255, 0.226, '#a86a14');
      dot(c, 0, 0, 0.243, 0.215, '#fffdf4');
      dot(c, 0, 0, 0.17, 0.15, '#eef2fa');
      for (let i = 0; i < 60; i++) {
        const a = (i / 60) * TAU;
        const q = r => [Math.cos(a) * 0.243 * r, Math.sin(a) * 0.215 * r];
        line(c, i % 5 ? 'rgba(40,52,84,.5)' : '#1d2a4a', i % 5 ? 0.004 : 0.012, ...q(i % 5 ? 0.91 : 0.84), ...q(0.92), ...q(0.96));
      }
      // a glimpse of the wheels
      [[0.115, 0.075, 0.056, 10, '#d8962a'], [0.165, 0.005, 0.034, 8, '#c8485a']].forEach(([x, y, r, n, col]) => {
        for (let i = 0; i < n; i++) dot(c, x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r, 0.0095, 0.0095, col);
        dot(c, x, y, r, r, col);
        dot(c, x, y, r * 0.66, r * 0.66, '#eef2fa');
        dot(c, x, y, r * 0.24, r * 0.24, col);
      });
      line(c, '#1d2a4a', 0.017, 0, 0, 0.05, -0.05, 0.1, -0.1);
      line(c, '#1d2a4a', 0.012, 0, 0, 0, -0.08, 0, -0.165);
      dot(c, 0, 0, 0.018, 0.018, '#d8962a');
      face(c, 'smile', -0.105, 0.05, 0.86, '#c87a1a');
      line(c, 'rgba(255,255,255,.75)', 0.018, -0.19, -0.08, -0.14, -0.16, -0.05, -0.185);
      for (let i = 0; i < 9; i++) {
        c.strokeStyle = i % 2 ? '#d8962a' : '#ffd86a';
        c.lineWidth = 0.011;
        c.beginPath();
        c.ellipse(0.04 + i * 0.052, -0.36 + 0.02 * Math.sin(i * 0.75) + i * 0.011, 0.028, 0.017, 0.4, 0, TAU);
        c.stroke();
      }
    });
    const swBernard = pal(c => {
      dot(c, 0.17, -0.16, 0.2, 0.17, '#b8642a');
      dot(c, 0.26, 0.05, 0.1, 0.12, '#b8642a');
      [-1, 1].forEach(d => dot(c, -0.11 + d * 0.13, -0.06, 0.088, 0.13, '#b8642a'));
      dot(c, -0.11, -0.12, 0.034, 0.16, '#ffffff');
    }, c => {
      // floppy ears, soft jowls, a big nose, and the little barrel
      [[-0.27, -1], [0.07, 1]].forEach(([x, d]) => {
        path(c, '#6a3418', x, -0.21, x + d * 0.14, -0.23, x + d * 0.13, -0.03, x + d * 0.08, 0.08, x + d * 0.015, -0.02, x - d * 0.02, -0.12, x, -0.21);
        line(c, 'rgba(255,210,170,.3)', 0.012, x + d * 0.05, -0.18, x + d * 0.1, -0.12, x + d * 0.09, -0.02);
      });
      dot(c, -0.11, 0.135, 0.032, 0.036, '#ff8a9a');
      [-0.15, -0.07].forEach(x => dot(c, x, 0.085, 0.062, 0.05, '#ffffff'));
      line(c, '#8a6a5a', 0.008, -0.11, 0.06, -0.11, 0.09, -0.11, 0.115);
      dot(c, -0.11, 0.045, 0.036, 0.025, '#241820');
      dot(c, -0.12, 0.037, 0.011, 0.007, '#ffffff');
      line(c, '#c8283a', 0.03, -0.29, 0.15, -0.11, 0.25, 0.09, 0.2);
      c.save();
      c.translate(-0.1, 0.275);
      c.fillStyle = grad(c, 0, -0.06, 0, 0.065, '#d89a5a', '#a8642c', '#6a3a18');
      c.beginPath();
      c.roundRect(-0.1, -0.056, 0.2, 0.118, 0.045);
      c.fill();
      c.fillStyle = '#ffd05a';
      [-0.062, 0.05].forEach(x => c.fillRect(x, -0.06, 0.018, 0.124));
      dot(c, 0, 0.004, 0.024, 0.024, '#ffffff');
      c.fillStyle = '#e0283a';
      c.beginPath();
      c.moveTo(0, 0.02);
      c.bezierCurveTo(-0.028, 0, -0.012, -0.018, 0, -0.004);
      c.bezierCurveTo(0.012, -0.018, 0.028, 0, 0, 0.02);
      c.fill();
      c.restore();
    });

    // ---- the Alpine Capricorn: an ibex in front, a fish behind
    // scimitar horn sweeping up and back, with the knotted ridges of a real ibex along its front
    function ibexHorn(c, x, y, k, col) {
      const S = spine(t => {
        const a = 3.35 + t * 2.5;
        return [x + 0.2 * k + Math.cos(a) * 0.205 * k * (1 + t * 0.35), y + 0.02 + Math.sin(a) * 0.115 * k, 0.031 * k * (1 - t * 0.82) + 0.002];
      }, 60);
      for (let i = 4; i < 46; i += 4) {
        const p = off(S[i], 0.85);
        dot(c, p[0], p[1], 0.0165 * k * (1 - i / 80), 0.0165 * k * (1 - i / 80), sh(col, 0.72));
      }
      strip(c, S, -1, 1);
      c.fillStyle = grad(c, S[0].x, 0, S[59].x, 0, sh(col, 0.55), col, sh(col, 1.5));
      c.fill();
      for (let i = 3; i < 46; i += 4) {
        const [p, a, b] = [S[i], off(S[i], 1.1), off(S[i], -0.8)];
        line(c, sh(col, 0.42), 0.01 * k, a[0], a[1], p.x + p.tx * 0.008, p.y + p.ty * 0.008, b[0], b[1]);
        line(c, sh(col, 1.55), 0.005 * k, a[0] - p.tx * 0.008, a[1] - p.ty * 0.008, p.x, p.y, b[0] - p.tx * 0.008, b[1] - p.ty * 0.008);
      }
    }
    function swIbex(c, sp) {
      c.translate(0.02, 0.02);
      const S = through([[-0.2, 0.03, 0.1], [-0.08, 0.08, 0.135], [0.1, 0.09, 0.12], [0.27, 0.13, 0.085], [0.42, 0.09, 0.055], [0.5, -0.05, 0.034], [0.48, -0.15, 0.02]], 120);
      const N = through([[-0.33, -0.12, 0.06], [-0.27, -0.07, 0.08], [-0.21, 0.0, 0.105], [-0.14, 0.09, 0.125]], 50);
      const e = S[S.length - 1];
      // breast fins in place of forelegs
      const flip = (x, y, a, l, w, k) => {
        const b = a - 0.95;
        fan(c, x, y, b + 0.52, b - 0.52, u => l * (0.74 + 0.36 * u), sh(sp.fin, k), { n: 7, tip: sh(sp.tip, k), notch: 0.18, ta: 1, root: w * 0.3 });
      };
      flip(-0.18, 0.09, 2.35, 0.21, 0.11, 0.75);
      fan(c, e.x + 0.004, e.y + 0.03, -2.75, -0.3, u => 0.17 + 0.09 * Math.abs(u - 0.5) * 2, sp.fin, { n: 11, tip: sp.tip, notch: 0.2, root: 0.02 });
      ridge(c, S, 0.36, 0.95, u => 0.085 * Math.sin(Math.PI * (0.2 + u * 0.7)), sp.fin, { rays: 9, tip: sp.tip, cut: 0.35, lean: 0.8 });
      fan(c, 0.24, 0.2, 1.5, 0.35, 0.15, sp.fin, { n: 6, tip: sp.tip });
      flesh(c, S, { top: sp.scale, body: sp.sbody, belly: '#ffffff' });
      scales(c, S, sp.scale, { t0: 0.3, t1: 0.99, rows: 6, a: 0.7, lit: 0.6 });
      // the furry half: a rounded coat with a torn hem where the scales begin
      strip(c, S, -1, 1, 0, 0.36);
      c.fillStyle = grad(c, 0, -0.08, 0, 0.22, sp.top, sp.body, sp.belly);
      c.fill();
      for (let i = 0; i < 9; i++) {
        const p = off(at(S, 0.35), 1 - i * 0.25);
        P(c, mix(sp.top, sp.belly, i / 9), p[0] - 0.05, p[1] - 0.018, p[0] + 0.055 - (i % 2) * 0.02, p[1] + 0.004, p[0] - 0.05, p[1] + 0.03);
      }
      flesh(c, N, sp);
      dot(c, -0.13, 0.085, 0.115, 0.115, sp.body);
      // short coat drawn in strokes
      for (let i = 0; i < 34; i++) {
        const x = -0.24 + ((i * 37) % 26) / 100;
        const y = -0.02 + ((i * 23) % 20) / 100;
        line(c, rgba(sp.top, 0.4), 0.006, x, y, x + 0.012, y + 0.008, x + 0.02, y + 0.022);
      }
      shine(c, S, 0.36, 0.38, 0.85);
      flip(-0.09, 0.12, 1.75, 0.25, 0.14, 1);
      for (let i = 0; i < 7; i++) {
        const p = off(at(N, 0.25 + i * 0.1), -0.75);
        veil(c, p[0], p[1], 1.9 - i * 0.08, 0.09, 0.022, sp.belly, { a: 1, end: 0.6, ph: i, lines: 1 });
      }
      ibexHorn(c, -0.265, -0.25, 0.96, sh(sp.horn, 0.75));
      // head: long goat face, bearded chin, slit pupil lying flat
      c.save();
      c.translate(-0.335, -0.155);
      c.rotate(-0.42);
      c.scale(0.2, 0.2);
      path(c, sh(sp.top, 0.9), 0.3, -0.16, 0.62, -0.3, 0.86, -0.1, 0.6, 0.06, 0.28, 0.04);
      path(c, '#ffb8b0', 0.36, -0.12, 0.6, -0.2, 0.74, -0.1, 0.56, 0, 0.36, 0);
      veil(c, -0.62, 0.3, 1.95, 0.6, 0.13, sh(sp.top, 0.7), { a: 1, end: 0.8, ph: 1, tip: sp.top, lines: 2 });
      c.fillStyle = grad(c, 0, -0.4, 0, 0.4, sp.top, sp.body, sp.belly);
      c.beginPath();
      c.moveTo(0.42, -0.2);
      c.quadraticCurveTo(0.12, -0.42, -0.25, -0.28);
      c.quadraticCurveTo(-0.62, -0.2, -0.95, -0.12);
      c.quadraticCurveTo(-1.16, -0.02, -1.08, 0.14);
      c.quadraticCurveTo(-1.0, 0.3, -0.76, 0.27);
      c.quadraticCurveTo(-0.45, 0.28, -0.2, 0.38);
      c.quadraticCurveTo(0.15, 0.46, 0.42, 0.26);
      c.closePath();
      c.fill();
      dot(c, -0.86, 0.1, 0.24, 0.15, rgba('#fff4e4', 0.75));
      dot(c, -1.02, 0, 0.05, 0.035, '#2a1a1e');
      line(c, '#4a2a24', 0.03, -1.05, 0.16, -0.9, 0.16, -0.76, 0.1);
      dot(c, -0.24, -0.07, 0.125, 0.105, '#3a2418');
      dot(c, -0.24, -0.07, 0.1, 0.082, sp.eye);
      dot(c, -0.24, -0.065, 0.07, 0.024, '#1a1016');
      dot(c, -0.28, -0.105, 0.026, 0.022, '#ffffff');
      line(c, sh(sp.top, 0.55), 0.045, -0.42, -0.14, -0.24, -0.25, -0.04, -0.15);
      c.restore();
      ibexHorn(c, -0.305, -0.245, 1, sp.horn);
      [[-0.32, 0], [-0.27, 0.04], [-0.21, 0.055], [-0.15, 0.045]].forEach(([x, y], i) => flower(c, x, y - 0.02, 0.04, ['#ffffff', '#5a7af0', '#ffffff', '#ff6a9a'][i], '#f0b030', i));
      sparks(c, [[-0.66, -0.26, 0.036], [0.3, -0.3, 0.036], [0.68, 0.16, 0.034], [0.05, 0.35, 0.028], [-0.62, 0.2, 0.026]], sp.aura);
    }

    // a wing of three rows of feathers, root (x, y), from angle a0 (top) to a1: long quills, then coverts
    function wing(c, x, y, a0, a1, L, cols, { n = 11, w = 0.034, sweep = 0.35 } = {}) {
      [[1, 0, 1], [0.7, 1, 0.92], [0.44, 2, 0.85]].forEach(([k, ci, spread]) => {
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1);
          const l = L(u) * k;
          c.save();
          c.translate(x, y);
          c.rotate(lerp(a0, a0 + (a1 - a0) * spread, u));
          c.fillStyle = grad(c, 0, 0, l, 0, sh(cols[ci], 0.72), cols[ci], sh(cols[ci], 1.35));
          c.beginPath();
          c.moveTo(0, -w * 0.4);
          c.quadraticCurveTo(l * 0.55, -w * 1.25 - l * sweep * 0.12, l, l * sweep * 0.18);
          c.quadraticCurveTo(l * 0.6, w * 1.2, 0, w * 0.5);
          c.fill();
          line(c, 'rgba(255,255,255,.4)', 0.004, l * 0.3, 0, l * 0.65, -w * 0.12, l * 0.94, l * sweep * 0.15);
          c.restore();
        }
      });
    }

    // ---- the Swan Queen: a mute swan (S-shaped neck, orange bill with a black knob) with the tail of a fish
    function swSwan(c, sp) {
      const S = through([[-0.28, 0.12, 0.05], [-0.18, 0.14, 0.12], [0, 0.15, 0.155], [0.18, 0.13, 0.115], [0.34, 0.1, 0.06], [0.45, 0.06, 0.03]], 90);
      const e = S[S.length - 1];
      [[-0.95, 0.3, 1], [-0.35, 0.32, 3], [0.25, 0.28, 5], [0.75, 0.2, 2]].forEach(([a, l, ph]) => veil(c, e.x - 0.04, e.y, a, l, 0.06, sp.fin, { ph, tip: sp.tip, a: 0.95, end: 0.35, lines: 3, amp: 0.14 }));
      wing(c, 0, 0.06, -1.75, -0.45, u => 0.36 + 0.1 * Math.sin(u * Math.PI), [sh(sp.fin, 0.86), sh(sp.body, 0.86), sh(sp.body, 0.92)], { n: 9, w: 0.04 });
      const N = through([[-0.42, -0.25, 0.028], [-0.37, -0.31, 0.034], [-0.29, -0.29, 0.034], [-0.27, -0.2, 0.034], [-0.32, -0.09, 0.037], [-0.36, 0.02, 0.044], [-0.31, 0.12, 0.062], [-0.2, 0.16, 0.09]], 100);
      flesh(c, S, sp);
      flesh(c, N, sp);
      scales(c, S, sh(sp.top, 0.8), { t0: 0.52, t1: 0.99, rows: 7, a: 0.6, lit: 0.6 });
      shine(c, S, 0.5, 0.1, 0.8);
      shine(c, N, 0.5, 0.05, 0.9, 0.3);
      fan(c, -0.02, 0.28, 1.6, 0.5, 0.11, sp.fin, { n: 6, tip: sp.tip });
      wing(c, -0.1, 0.13, -1.42, -0.1, u => 0.4 + 0.08 * Math.sin(u * Math.PI), [sp.fin, sp.body, '#ffffff'], { n: 11, w: 0.042 });
      dot(c, -0.4, -0.27, 0.052, 0.042, ball(c, -0.4, -0.27, 0.06, '#ffffff', sp.body, sh(sp.top, 1.1)));
      path(c, grad(c, -0.44, -0.27, -0.57, -0.22, '#ff7a1e', '#ffb04a'), -0.435, -0.29, -0.5, -0.275, -0.57, -0.215, -0.5, -0.205, -0.43, -0.24);
      path(c, '#1c1c30', -0.405, -0.27, -0.435, -0.285, -0.452, -0.305, -0.474, -0.298, -0.468, -0.27, -0.455, -0.255, -0.44, -0.24, -0.425, -0.255, -0.405, -0.27);
      dot(c, -0.566, -0.215, 0.008, 0.006, '#1c1c30');
      line(c, '#b8501a', 0.005, -0.555, -0.218, -0.5, -0.232, -0.45, -0.24);
      dot(c, -0.404, -0.276, 0.0125, 0.0135, '#1c1c30');
      dot(c, -0.407, -0.281, 0.0045, 0.0045, '#ffffff');
      crown(c, -0.375, -0.328, 0.05, 0.3);
      for (let i = 0; i < 7; i++) {
        const p = off(at(N, 0.62), 1.05 - i * 0.35);
        dot(c, p[0], p[1] + 0.012 * Math.sin((i / 6) * Math.PI), 0.0115, 0.0115, i === 3 ? '#6ab8ff' : '#fff6ff');
      }
      sparks(c, [[-0.62, -0.3, 0.032], [0.32, -0.3, 0.038], [0.7, 0.24, 0.034], [-0.5, 0.26, 0.03], [0.12, 0.36, 0.024]], sp.aura);
    }

    // a big cat's roaring head in profile, about 1 unit wide, neck joint near (0.35, 0.1).
    // kind: 'lynx' = pointed tufted ears, short muzzle, slit pupil; 'lion' = small round ears, long broad muzzle, heavy chin, round pupil
    function catHead(c, sp, x, y, s, rot, kind) {
      const lion = kind === 'lion';
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(s, s);
      const dk = sh(sp.top, 0.5);
      const m = lion ? -0.14 : 0; // the longer muzzle
      const ear = (a, b, X, Y, k) => {
        if (lion) {
          dot(c, a, b - 0.1, 0.17, 0.18, sh(sp.top, k * 0.8));
          dot(c, a - 0.02, b - 0.08, 0.105, 0.12, sh('#f0c8a0', k));
          return;
        }
        path(c, sh(sp.top, k), a - 0.2, b + 0.1, a - 0.12, (b + Y) / 2, X, Y, a + 0.24, (b + Y) / 2, a + 0.24, b + 0.14);
        path(c, sh('#ff9aa0', k), a - 0.08, b + 0.08, a - 0.02, (b + Y) / 2 + 0.05, X, Y + 0.12, a + 0.14, (b + Y) / 2 + 0.06, a + 0.13, b + 0.1);
        [-0.05, 0.02, 0.09].forEach(d => line(c, sh('#1c2638', k), 0.03, X, Y + 0.03, X + d * 0.5, Y - 0.1, X + d * 1.6, Y - 0.2));
      };
      ear(-0.12, -0.46, -0.22, -0.92, 0.75);
      path(c, '#4a0818', -0.72 + m, 0.1, -0.3, 0.14, 0.02, 0.18, -0.12, 0.42, -0.46, 0.62, -0.66 + m, 0.4, -0.72 + m, 0.1);
      path(c, '#f0607a', -0.08, 0.3, -0.36, 0.3, -0.56 + m, 0.46, -0.4, 0.62, -0.12, 0.46);
      // lower jaw and chin
      path(c, grad(c, 0, 0.3, 0, 0.84, sp.body, sp.belly), 0.24, 0.24, -0.06, 0.24, -0.2, 0.44, -0.4, 0.58, -0.62 + m, 0.5, -0.76 + m, 0.62, -0.6 + m, lion ? 0.86 : 0.74, -0.2, 0.82, 0.22, 0.56);
      fangs(c, -0.62 + m, 0.53, -0.22, 0.45, 5, 0.12, -1, 0);
      c.fillStyle = grad(c, 0, -0.6, 0, 0.3, sp.top, sp.body, sp.belly);
      c.beginPath();
      c.moveTo(0.42, 0.42);
      c.quadraticCurveTo(0.16, 0.22, -0.04, 0.2);
      c.quadraticCurveTo(-0.32, 0.26, -0.62 + m, 0.22);
      c.quadraticCurveTo(-0.84 + m, 0.18, -0.87 + m, -0.02);
      if (lion) {
        // the straight, broad bridge of a lion's nose
        c.quadraticCurveTo(-0.88 + m, -0.2, -0.72 + m, -0.24);
        c.lineTo(-0.36, -0.38);
        c.quadraticCurveTo(-0.24, -0.52, -0.06, -0.55);
      } else {
        c.quadraticCurveTo(-0.84, -0.18, -0.6, -0.24);
        c.quadraticCurveTo(-0.42, -0.34, -0.32, -0.48);
        c.quadraticCurveTo(-0.16, -0.6, 0.0, -0.58);
      }
      c.quadraticCurveTo(0.5, -0.5, 0.52, 0.05);
      c.closePath();
      c.fill();
      dot(c, -0.58 + m, 0.05, 0.26, 0.16, rgba(sp.belly, 0.85));
      path(c, lion ? '#8a4a40' : '#c84a5c', -0.89 + m, -0.08, -0.89 + m, -0.21, -0.72 + m, -0.22, -0.7 + m, -0.06, -0.83 + m, 0.0);
      dot(c, -0.82 + m, -0.08, 0.035, 0.022, '#2a0c12');
      line(c, dk, 0.02, -0.83 + m, 0, -0.82 + m, 0.08, -0.76 + m, 0.16);
      [[-0.64, 0.02], [-0.56, 0.08], [-0.5, 0], [-0.6, 0.12]].forEach(([a, b]) => dot(c, a + m, b, 0.018, 0.016, dk));
      [[-0.52, -0.2, -0.44, -0.1], [-0.44, -0.25, -0.36, -0.14]].forEach(([a, b, d, f]) => line(c, rgba(dk, 0.6), 0.025, a, b, a + 0.07, b + 0.02, d, f));
      fangs(c, -0.76 + m, 0.18, -0.18, 0.2, 6, 0.16, 1, 1);
      ear(0.16, -0.42, 0.24, -0.96, 1);
      if (lion) {
        lamp(c, -0.25, -0.2, 0.3, sp.eye);
        path(c, '#2a120a', -0.4, -0.13, -0.32, -0.3, -0.1, -0.22, -0.16, -0.08, -0.4, -0.13);
        dot(c, -0.25, -0.185, 0.068, 0.062, sp.eye);
        dot(c, -0.255, -0.185, 0.03, 0.032, '#1a0c06');
        dot(c, -0.275, -0.21, 0.016, 0.015, '#ffffff');
        line(c, dk, 0.06, -0.44, -0.2, -0.28, -0.35, -0.06, -0.28);
      } else eye(c, -0.24, -0.18, 0.085, sp.eye, true, dk);
      [[-0.4, 0.5], [-0.12, 0.58], [0.16, 0.56]].forEach(([d, l]) => line(c, 'rgba(255,255,255,.85)', 0.014, -0.52 + m, 0.05, -0.52 + m + l * 0.4, 0.06 + d * 0.3, -0.52 + m + l, 0.14 + d));
      c.restore();
    }
    // a big cat's foreleg: shoulder, elbow, wrist, and a broad paw with four toes and drawn claws
    function paw(c, [sx, sy], [ex, ey], [wx, wy], w, col, claw) {
      const limb = (k, q) => {
        line(c, q, w * 1.25 * k, sx, sy, (sx + ex) / 2 - 0.01, (sy + ey) / 2 + 0.01, ex, ey);
        line(c, q, w * k, ex, ey, (ex + wx) / 2 - 0.008, (ey + wy) / 2, wx, wy);
      };
      limb(1.18, sh(col, 0.62));
      limb(1, col);
      line(c, 'rgba(255,255,255,.2)', w * 0.2, sx - w * 0.2, sy, (sx + ex) / 2 - w * 0.2, (sy + ey) / 2, ex - w * 0.15, ey);
      dot(c, wx - 0.022, wy + 0.008, w * 0.78, w * 0.5, sh(col, 0.62));
      dot(c, wx - 0.022, wy + 0.004, w * 0.7, w * 0.43, col);
      [-0.078, -0.05, -0.02, 0.012].forEach((d, i) => {
        P(c, claw, wx + d - 0.014, wy + 0.014, wx + d - 0.034, wy + 0.054, wx + d + 0.01, wy + 0.022);
        dot(c, wx + d, wy + 0.012 + (i === 0 || i === 3 ? 0 : 0.004), 0.0195, 0.018, sh(col, 0.72));
        dot(c, wx + d - 0.001, wy + 0.009 + (i === 0 || i === 3 ? 0 : 0.004), 0.0165, 0.015, sh(col, 1.12));
      });
    }


    // ---- Venetian friends
    const slice = (c, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(-0.45, 0);
      c.quadraticCurveTo(-0.47, 0.05, -0.41, 0.06);
      c.quadraticCurveTo(-0.1, 0.17, 0.2, 0.29);
      c.quadraticCurveTo(0.31, 0, 0.2, -0.29);
      c.quadraticCurveTo(-0.1, -0.17, -0.41, -0.055);
      c.quadraticCurveTo(-0.46, -0.045, -0.45, 0);
      c.fill();
    };
    function vePizza(c, sp) {
      [-1, 1].forEach(d => fan(c, 0.25, d * 0.05, d * 0.05, d * 0.95, 0.26, sp.fin, { n: 5, tip: sp.tip, notch: 0.2, ta: 1, root: 0.05 }));
      fan(c, -0.02, -0.17, -1.9, -0.85, 0.15, sp.fin, { n: 5, tip: sp.tip, notch: 0.22, ta: 1, root: 0.06 });
      c.save();
      c.translate(0.012, 0.016);
      slice(c, '#b8662a');
      c.restore();
      slice(c, '#e84a2a');
      c.save();
      c.scale(0.93, 0.9);
      slice(c, grad(c, -0.4, -0.2, 0.2, 0.25, '#fff0a8', '#ffd05a', '#f8b040'));
      c.restore();
      [[-0.18, 0.12, 0.05], [0.02, 0.19, 0.075], [0.13, 0.24, 0.045]].forEach(([x, y, l]) => line(c, '#ffd05a', 0.03, x, y, x, y + l * 0.6, x, y + l));
      [['#c8783a', 0.09, 0], ['#f0b060', 0.06, -0.008]].forEach(([col, w, d]) => line(c, col, w, 0.21 + d, -0.275, 0.32 + d * 1.8, 0, 0.21 + d, 0.275));
      [[0.225, -0.19], [0.262, -0.04], [0.245, 0.12]].forEach(([x, y]) => dot(c, x, y, 0.016, 0.024, 'rgba(150,80,30,.55)'));
      [[0.13, -0.14, 0.055], [0.14, 0.135, 0.06], [-0.03, -0.09, 0.038]].forEach(([x, y, r]) => {
        dot(c, x, y, r, r * 0.92, '#a81c20');
        dot(c, x - 0.004, y - 0.005, r * 0.86, r * 0.78, '#e04038');
        dot(c, x - r * 0.3, y - r * 0.3, r * 0.2, r * 0.16, '#ff9a80');
      });
      [[0.12, 0, 0.5], [0.05, -0.17, -0.6], [0.04, 0.12, 2.6]].forEach(([x, y, a]) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        path(c, '#3f9a3a', -0.05, 0, 0, -0.045, 0.055, 0, 0, 0.04, -0.05, 0);
        line(c, '#8ad06a', 0.005, -0.04, 0, 0, -0.005, 0.045, 0);
        c.restore();
      });
      face(c, sp.face, -0.125, 0.01, 0.76, sp.iris);
    }
    // the cone is the tail, three scoops are the fish
    function veGelato(c, sp) {
      const cone = [0.02, -0.2, 0.6, -0.012, 0.6, 0.012, 0.02, 0.2];
      P(c, grad(c, 0, -0.2, 0, 0.2, '#f8c070', '#d8883a', '#a8602a'), ...cone);
      c.save();
      c.clip();
      for (let i = -3; i < 9; i++) [1, -1].forEach(d => line(c, 'rgba(140,72,24,.6)', 0.01, i * 0.08, -0.2 * d, i * 0.08 + 0.12, 0, i * 0.08 + 0.24, 0.2 * d));
      c.restore();
      [-1, 1].forEach(d => fan(c, 0.5, d * 0.012, d * 0.25, d * 1.05, 0.2, sp.fin, { n: 4, tip: sp.tip, ta: 1, notch: 0.2, root: 0.02 }));
      const scoop = (x, y, r, a, b, d) => {
        dot(c, x, y, r, r * 0.97, ball(c, x, y, r, a, b, d));
        for (let i = 0; i < 9; i++) dot(c, x + r * 0.62 + (i % 2) * 0.014 + (i > 2 && i < 7 ? 0.035 : 0), y - r * 0.72 + i * r * 0.18, r * 0.2, r * 0.17, b);
      };
      scoop(0.02, 0.105, 0.165, '#fff0f4', '#ff8fb0', '#d85a84');
      scoop(0.03, -0.115, 0.17, '#f4ffe0', '#a8d88a', '#6aa85a');
      [[0.06, -0.2], [0.1, -0.1], [-0.02, -0.24], [0.14, -0.17]].forEach(([x, y], i) => line(c, '#6a8a3a', 0.013, x, y, x + 0.01, y + 0.006, x + 0.022, y + (i % 2) * 0.014));
      scoop(-0.17, 0, 0.225, '#fffdf4', '#fff0c8', '#e8c890');
      c.save();
      c.beginPath();
      c.ellipse(-0.17, 0, 0.225, 0.219, 0, 0, TAU);
      c.clip();
      path(c, grad(c, 0, -0.22, 0, -0.04, '#8a5030', '#5a2c18'), 0.06, -0.07, 0.02, 0.03, -0.02, -0.08, -0.06, -0.12, -0.1, -0.1, -0.15, -0.08, -0.2, -0.11, -0.25, -0.13, -0.29, -0.1, -0.34, 0, -0.4, -0.08, -0.42, -0.2, -0.42, -0.28, -0.1, -0.3, 0.08, -0.26);
      ['#ffd23a', '#6ae0ff', '#ff6a9a', '#ffffff', '#9af06a', '#ffd23a'].forEach((q, i) => line(c, q, 0.013, -0.31 + i * 0.055, -0.15 - (i % 3) * 0.022, -0.3 + i * 0.055, -0.145 - (i % 3) * 0.022, -0.285 + i * 0.055, -0.15 - (i % 2) * 0.02));
      c.restore();
      dot(c, -0.24, -0.15, 0.06, 0.018, 'rgba(255,255,255,.4)');
      line(c, '#c8843a', 0.045, -0.03, -0.22, 0.0, -0.28, 0.03, -0.34);
      line(c, '#f8cc80', 0.026, -0.03, -0.22, 0.0, -0.28, 0.03, -0.34);
      line(c, '#5a8a2a', 0.009, -0.17, -0.27, -0.16, -0.33, -0.12, -0.36);
      dot(c, -0.18, -0.25, 0.046, 0.044, ball(c, -0.18, -0.25, 0.05, '#ff9aa0', '#e8283a', '#a01020'));
      fan(c, -0.03, 0.1, 1.2, 0.35, 0.12, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
      face(c, sp.face, -0.23, 0.03, 0.98, sp.iris);
    }
    const veGlass = pal((c, sp, rx, ry) => {
      fillBox(c, grad(c, -rx, -ry, rx, ry, '#8af4ff', '#3a8af0', '#7a3ae0', '#f05ac0'), rx, ry);
      // threads of colour drawn through molten glass, then millefiori flowers
      ['#ffffff', '#ffd86a', '#5af0e0', '#ff8ad0', '#ffffff'].forEach((q, i) => {
        c.strokeStyle = rgba(q, 0.6);
        c.lineWidth = 0.02 - (i % 2) * 0.008;
        c.beginPath();
        for (let j = 0; j <= 20; j++) c.lineTo(-rx + (j / 20) * rx * 2, -0.2 + i * 0.1 + 0.05 * Math.sin(j * 0.55 + i * 1.4));
        c.stroke();
      });
      [[0.14, -0.12, 0.052, '#ff4a7a', '#ffffff'], [0.2, 0.08, 0.044, '#ffb01a', '#2a4ae0'], [0.03, 0.18, 0.05, '#2ad0b0', '#ffffff'], [-0.22, 0.16, 0.036, '#ff4a7a', '#ffe08a'], [0, -0.21, 0.036, '#ffb01a', '#ffffff'], [-0.24, -0.13, 0.034, '#2ad0b0', '#ff5a9a']].forEach(([x, y, r, a, b]) => {
        dot(c, x, y, r * 1.14, r * 1.14, 'rgba(255,255,255,.85)');
        for (let i = 0; i < 9; i++) dot(c, x + Math.cos((i / 9) * TAU) * r * 0.74, y + Math.sin((i / 9) * TAU) * r * 0.74, r * 0.27, r * 0.27, a);
        dot(c, x, y, r * 0.55, r * 0.55, b);
        dot(c, x, y, r * 0.28, r * 0.28, a);
      });
      for (let i = 0; i < 26; i++) dot(c, -0.28 + ((i * 43) % 56) / 100, -0.24 + ((i * 31) % 48) / 100, 0.004 + (i % 3) * 0.002, 0.004, '#ffe9a0');
      dot(c, -0.11, 0.02, 0.165, 0.11, 'rgba(255,255,255,.62)');
      line(c, 'rgba(255,255,255,.85)', 0.024, -0.25, -0.05, -0.23, -0.17, -0.12, -0.225);
      line(c, 'rgba(255,255,255,.5)', 0.016, 0.26, 0.05, 0.22, 0.18, 0.1, 0.235);
    }, c => sparks(c, [[-0.4, -0.27, 0.036], [0.36, -0.26, 0.034], [0.24, 0.32, 0.028]], '#8ae8ff'));
    const veMask = pal((c, sp, rx, ry) => {
      fillBox(c, grad(c, 0, -ry, 0, ry, sp.body, sp.top), rx, ry);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) star4(c, 0.02 + i * 0.075 + (j % 2) * 0.037, -0.22 + j * 0.11, 0.03, '#ffd05a');
    }, (c, sp) => {
      // plumes, then the porcelain half mask
      [[-2.15, '#f05aa8'], [-1.75, '#ffd05a'], [-1.38, '#3ac8d8'], [-1.0, '#f05aa8'], [-0.62, '#ffd05a']].forEach(([a, col]) => {
        const l = Math.min(0.24, 0.17 / Math.max(0.2, -Math.sin(a)));
        const q = t => [-0.05 + Math.cos(a) * l * t, -0.19 + Math.sin(a) * l * t];
        for (let k = 0; k < 9; k++) {
          const [px, py] = q(0.3 + k * 0.085);
          [-1, 1].forEach(d => line(c, k % 2 ? col : mix(col, '#ffffff', 0.35), 0.011, px, py, px + Math.cos(a + d * 0.6) * 0.03, py + Math.sin(a + d * 0.6) * 0.03, px + Math.cos(a + d * 0.9) * 0.05, py + Math.sin(a + d * 0.9) * 0.04));
        }
        line(c, '#fff6e0', 0.007, ...q(0), ...q(0.5), ...q(1));
      });
      const m = k => {
        c.beginPath();
        c.moveTo(-0.115, -0.13 * k);
        c.bezierCurveTo(0, -0.21 * k, 0.12 * k, -0.17 * k, 0.13 * k, -0.115 * k);
        c.bezierCurveTo(0.12 * k, 0.05, 0.02, 0.1 * k, -0.075, 0.045);
        c.quadraticCurveTo(-0.115, 0.03, -0.155, 0.045);
        c.bezierCurveTo(-0.25, 0.1 * k, -0.33 * k, 0.05, -0.33 * k, -0.115 * k);
        c.bezierCurveTo(-0.31 * k, -0.17 * k, -0.23, -0.21 * k, -0.115, -0.13 * k);
        c.closePath();
      };
      m(1.08);
      c.fillStyle = '#e0a030';
      c.fill();
      m(1);
      c.fillStyle = grad(c, -0.3, -0.2, 0.1, 0.1, '#ffffff', '#f8f0f8', '#d8c8e4');
      c.fill();
      [-0.21, -0.02].forEach((x, i) => {
        const d = i ? 1 : -1;
        path(c, '#e0a030', x - d * 0.066, 0.02, x - d * 0.03, -0.09, x + d * 0.085, -0.085, x + d * 0.055, 0.05, x - d * 0.066, 0.02);
        path(c, '#1c1230', x - d * 0.054, 0.014, x - d * 0.026, -0.073, x + d * 0.068, -0.072, x + d * 0.045, 0.036, x - d * 0.054, 0.014);
        dot(c, x + 0.002, -0.022, 0.026, 0.03, sp.iris);
        dot(c, x + 0.002, -0.022, 0.012, 0.022, '#140c24');
        dot(c, x - 0.008, -0.034, 0.008, 0.009, '#ffffff');
        line(c, '#c83a78', 0.008, x + d * 0.03, 0.055, x + d * 0.075, 0.04, x + d * 0.095, 0);
      });
      P(c, '#ff4a78', -0.115, -0.12, -0.092, -0.085, -0.115, -0.05, -0.138, -0.085);
      dot(c, -0.121, -0.095, 0.006, 0.008, '#ffd8e4');
      path(c, '#d82a50', -0.165, 0.115, -0.138, 0.098, -0.115, 0.108, -0.092, 0.098, -0.065, 0.115, -0.115, 0.17, -0.165, 0.115);
    });
    const veGondo = pal((c, sp, rx, ry) => {
      fillBox(c, '#ffffff', rx, ry);
      for (let i = 0; i < 7; i++) {
        c.strokeStyle = '#24407c';
        c.lineWidth = 0.034;
        c.beginPath();
        c.ellipse(-0.28 + i * 0.09, 0, 0.09, ry * 1.1, 0, -TAU / 4, TAU / 4);
        c.stroke();
      }
      dot(c, -0.13, 0.01, 0.19, 0.17, '#ffd8b4');
    }, c => {
      // a neckerchief, a moustache, the boater with its ribbon
      path(c, '#d8283a', 0, 0.17, -0.12, 0.27, -0.26, 0.165, -0.24, 0.24, -0.13, 0.275, -0.02, 0.27, 0, 0.17);
      P(c, '#e84a56', -0.13, 0.24, -0.2, 0.34, -0.12, 0.31, -0.07, 0.35, -0.1, 0.25);
      dot(c, -0.13, 0.25, 0.026, 0.024, '#a81426');
      line(c, '#4a2a1a', 0.022, -0.115, 0.055, -0.155, 0.04, -0.2, 0.06);
      line(c, '#4a2a1a', 0.022, -0.105, 0.055, -0.065, 0.04, -0.02, 0.06);
      c.save();
      c.translate(-0.07, -0.19);
      c.rotate(-0.1);
      dot(c, 0.01, 0.018, 0.25, 0.046, '#c8923a');
      dot(c, 0, 0, 0.25, 0.046, '#ffe6a0');
      path(c, grad(c, 0, -0.13, 0, 0, '#fff4cc', '#f4cc74'), -0.14, 0, -0.135, -0.06, -0.13, -0.115, 0, -0.145, 0.13, -0.115, 0.135, -0.06, 0.14, 0, 0, 0.035, -0.14, 0);
      path(c, '#d8283a', -0.14, -0.002, 0, 0.033, 0.14, -0.002, 0.137, -0.03, 0.135, -0.048, 0, -0.014, -0.135, -0.048);
      line(c, '#d8283a', 0.026, 0.135, -0.02, 0.24, 0.02, 0.29, 0.1);
      line(c, '#f05a64', 0.02, 0.135, -0.02, 0.22, 0.06, 0.23, 0.14);
      c.restore();
    });
    const veTira = pal((c, sp, rx) => {
      [['#6a3a1e', -0.27, 0.075], ['#fff4dc', -0.195, 0.11], ['#c88a4a', -0.085, 0.075], ['#fff8e8', -0.01, 0.13], ['#b8763a', 0.12, 0.07], ['#fff0d0', 0.19, 0.08]].forEach(([col, y, h]) => {
        c.fillStyle = col;
        c.fillRect(-rx, y, rx * 2, h + 0.004);
      });
      // soft cream edges, soaked biscuits, cocoa dust
      [[-0.195, '#6a3a1e'], [-0.085, '#fff4dc'], [0.12, '#fff8e8']].forEach(([y, col]) => {
        for (let i = 0; i < 9; i++) dot(c, -0.26 + i * 0.065, y + 0.002, 0.036, 0.014, col);
      });
      for (let i = 0; i < 40; i++) dot(c, -0.26 + ((i * 41) % 53) / 100, -0.25 + ((i * 7) % 8) / 100, 0.008, 0.007, i % 2 ? '#4a2410' : '#9a6034');
      [[0.05, -0.055], [0.17, -0.045], [0.12, 0.155], [-0.2, 0.155], [0.22, 0.15], [-0.02, 0.16]].forEach(([x, y]) => dot(c, x, y, 0.024, 0.009, 'rgba(90,46,18,.45)'));
    }, c => {
      dot(c, 0.07, -0.275, 0.07, 0.045, '#fffaf0');
      dot(c, 0.065, -0.315, 0.045, 0.034, '#ffffff');
      [[0, -0.3, -0.5], [0.13, -0.3, 0.6]].forEach(([x, y, a]) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        dot(c, 0, 0, 0.034, 0.022, '#5a2e16');
        line(c, '#2a1208', 0.006, -0.03, 0, 0, 0.007, 0.03, 0);
        c.restore();
      });
    });
    const veBeak = pal(c => {
      for (let i = 0; i < 4; i++) line(c, 'rgba(10,8,24,.5)', 0.012, 0.06 + i * 0.07, -0.24, 0.12 + i * 0.065, 0, 0.06 + i * 0.06, 0.24);
    }, (c, sp) => {
      // the long beak, stitched, with round amber lenses, under a wide hat
      path(c, '#8a7a5c', -0.02, -0.1, -0.3, -0.16, -0.62, 0.17, -0.64, 0.225, -0.59, 0.2, -0.36, 0.13, -0.05, 0.16, 0.05, 0.03, -0.02, -0.1);
      path(c, grad(c, -0.2, -0.14, -0.25, 0.14, '#fffaea', '#ecdcb8', '#b8a07a'), -0.02, -0.1, -0.3, -0.17, -0.615, 0.165, -0.36, 0.085, -0.06, 0.14, 0.04, 0.03, -0.02, -0.1);
      line(c, 'rgba(120,90,50,.75)', 0.008, -0.6, 0.175, -0.36, 0, -0.09, 0.045);
      for (let i = 0; i < 7; i++) {
        const [x, y] = [-0.16 - i * 0.06, 0.035 + i * i * 0.0034];
        line(c, 'rgba(120,90,50,.75)', 0.007, x, y - 0.017, x + 0.005, y, x + 0.01, y + 0.017);
      }
      [[-0.185, -0.055, 0.05], [-0.02, -0.03, 0.062]].forEach(([x, y, r]) => {
        lamp(c, x, y, r * 2.4, sp.iris);
        dot(c, x, y, r * 1.25, r * 1.25, '#5a3a1a');
        dot(c, x, y, r * 1.1, r * 1.1, '#e8b84a');
        dot(c, x, y, r * 0.88, r * 0.88, ball(c, x, y, r, '#ffe0a0', sp.iris, '#7a2410'));
        dot(c, x - r * 0.3, y - r * 0.34, r * 0.24, r * 0.2, '#ffffff');
      });
      c.save();
      c.translate(0, -0.17);
      c.rotate(0.08);
      dot(c, 0, 0.012, 0.31, 0.05, '#08060f');
      dot(c, 0, 0, 0.31, 0.046, grad(c, -0.3, 0, 0.3, 0, '#4a4468', '#1e1a30'));
      path(c, grad(c, -0.13, 0, 0.13, 0, '#4a4468', '#2a2540', '#141020'), -0.14, 0, -0.13, -0.2, 0, -0.205, 0.13, -0.2, 0.14, 0, 0, 0.035, -0.14, 0);
      path(c, '#8a2ad0', -0.14, 0, 0, 0.034, 0.14, 0, 0.139, -0.025, 0.137, -0.045, 0, -0.01, -0.137, -0.045);
      c.strokeStyle = '#e8b84a';
      c.lineWidth = 0.012;
      c.strokeRect(0.02, -0.035, 0.036, 0.033);
      c.restore();
    });
    // the harlequin: a slender dancer in lozenges with a ruff and a belled cap
    function veHarle(c, sp) {
      const S = PAINT.noble(c, sp);
      c.save();
      strip(c, S, -0.97, 0.97, 0.24, 0.98);
      c.clip();
      const cols = ['#e8304a', '#ffc83a', '#2a9a8a', '#3a4ac8', '#fff6e8'];
      for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) {
        const t = 0.25 + (i + (j % 2) * 0.5) * 0.07;
        if (t > 0.99) continue;
        const v = 1 - j * 0.5;
        const q = [off(at(S, Math.min(1, t - 0.035)), v), off(at(S, t), v + 0.5), off(at(S, Math.min(1, t + 0.035)), v), off(at(S, t), v - 0.5)];
        P(c, rgba(cols[(i * 2 + j) % 5], 0.88), ...q.flat());
        line(c, '#ffe08a', 0.005, ...q[0], (q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2, ...q[1]);
      }
      c.restore();
      shine(c, S, 0.5, 0.24, 0.9);
      for (let i = 0; i < 9; i++) {
        const p = off(at(S, 0.235), 1.12 - i * 0.28);
        dot(c, p[0] + (i % 2) * 0.014, p[1], 0.034, 0.028, i % 2 ? '#e4dcf0' : '#ffffff');
      }
      // a two-horned cap with bells
      const [hx, hy] = off(at(S, 0.13), 0.75);
      [[-1, '#e8304a', -0.12, -0.02], [1, '#3a4ac8', 0.2, 0.0]].forEach(([d, col, X, Y]) => {
        path(c, grad(c, hx, hy, hx + X, hy + Y, sh(col, 1.2), col), hx - d * 0.05, hy + 0.03 + (d < 0 ? -0.02 : 0.02), hx - d * 0.01, hy - 0.2, hx + X, hy + Y - 0.03, hx + X * 0.55, hy - 0.05, hx + d * 0.055, hy + (d < 0 ? 0.035 : 0));
        dot(c, hx + X, hy + Y - 0.02, 0.028, 0.028, '#c8861a');
        dot(c, hx + X - 0.004, hy + Y - 0.026, 0.021, 0.021, '#ffe08a');
      });
      fan(c, ...off(at(S, 0.3), -0.5), 1.15, 0.25, 0.14, '#e8304a', { n: 6, tip: '#ffc83a' });
    }

    // ---- the golden seahorse that rides on every gondola: horse head with a tube snout, coronet, ringed trunk, tail curled forward
    function veSeahorse(c, sp) {
      c.translate(0.02, 0);
      const S = through([[-0.13, -0.26, 0.05], [-0.035, -0.255, 0.066], [0.035, -0.17, 0.07], [-0.005, -0.06, 0.1], [-0.05, 0.05, 0.12], [-0.02, 0.16, 0.085], [0.06, 0.235, 0.052], [0.13, 0.3, 0.036], [0.075, 0.355, 0.024], [0.01, 0.325, 0.018], [0.03, 0.285, 0.012], [0.07, 0.295, 0.006]], 150);
      veil(c, 0.03, -0.12, -0.55, 0.4, 0.05, sp.fin, { a: 0.95, tip: sp.tip, end: 0.3, ph: 1, lines: 2 });
      wing(c, 0.03, -0.02, -0.95, 0.62, u => 0.36 + 0.16 * Math.sin(Math.pow(u, 0.8) * Math.PI), [sp.fin, sp.wing, '#fff6d8'], { n: 11, w: 0.034, sweep: 0.6 });
      ridge(c, S, 0.03, 0.4, u => 0.08 * (1 - u * 0.35), sp.fin, { rays: 9, cut: 0.5, lean: -0.5, tip: sp.tip, a: 1, ta: 1 });
      flesh(c, S, sp);
      for (let i = 0; i < 25; i++) {
        const p = at(S, 0.2 + i * 0.029);
        const [a, b] = [off(p, 0.98), off(p, -0.98)];
        line(c, rgba(sh(sp.top, 0.62), 0.75), 0.008, a[0], a[1], p.x + p.tx * 0.022, p.y + p.ty * 0.022, b[0], b[1]);
        line(c, 'rgba(255,250,210,.7)', 0.005, a[0] + p.tx * 0.008, a[1] + p.ty * 0.008, p.x + p.tx * 0.03, p.y + p.ty * 0.03, b[0] + p.tx * 0.008, b[1] + p.ty * 0.008);
        if (i < 16) dot(c, b[0], b[1], 0.0125 * (1 - i * 0.03), 0.0125 * (1 - i * 0.03), '#ffe9a0');
      }
      shine(c, S, 0.6, 0.06, 0.75, 0.35);
      [[0.3, '#e8304a'], [0.38, '#3a8af0'], [0.46, '#2ac08a']].forEach(([t, col]) => {
        const p = at(S, t);
        dot(c, p.x, p.y, 0.03, 0.03, '#a86a14');
        dot(c, p.x, p.y, 0.022, 0.022, col);
        dot(c, p.x - 0.007, p.y - 0.008, 0.007, 0.006, '#ffffff');
      });
      c.save();
      c.translate(-0.09, -0.26);
      path(c, grad(c, 0, -0.05, 0, 0.06, sp.belly, sp.body, sp.top), 0.03, -0.06, -0.08, -0.045, -0.2, 0, -0.245, -0.012, -0.255, 0.03, -0.245, 0.075, -0.2, 0.05, -0.1, 0.04, 0.04, 0.075, 0.09, 0, 0.03, -0.06);
      dot(c, -0.243, 0.031, 0.011, 0.022, '#7a4410');
      line(c, 'rgba(255,255,255,.7)', 0.008, -0.2, 0.008, -0.1, -0.02, -0.03, -0.034);
      dot(c, 0.045, 0.02, 0.05, 0.046, rgba(sp.top, 0.45));
      line(c, 'rgba(255,250,210,.8)', 0.007, 0.05, -0.03, 0.1, 0.02, 0.04, 0.065);
      eye(c, -0.015, -0.006, 0.024, sp.eye);
      c.restore();
      crown(c, -0.05, -0.327, 0.055, 0.02);
      fan(c, 0.01, -0.2, 0.75, -0.5, 0.11, sp.fin, { n: 5, tip: sp.tip, notch: 0.3, a: 1, ta: 1 });
      sparks(c, [[-0.42, -0.02, 0.04], [-0.28, 0.24, 0.034], [0.3, 0.3, 0.036], [0.52, -0.24, 0.036], [-0.36, -0.36, 0.024]], sp.aura);
    }

    // ---- the ghost gondola: a boat that learned to swim
    function veGhost(c, sp) {
      const S = through([[-0.6, -0.3, 0.012], [-0.57, -0.18, 0.026], [-0.46, -0.03, 0.062], [-0.26, 0.075, 0.105], [0, 0.11, 0.125], [0.24, 0.07, 0.095], [0.42, -0.02, 0.05], [0.52, -0.1, 0.026]], 130);
      const e = S[S.length - 1];
      [[-0.95, 0.24, 0], [-0.4, 0.26, 2], [0.15, 0.24, 4]].forEach(([a, l, ph]) => veil(c, e.x - 0.03, e.y, a, l, 0.055, sp.fin, { ph, tip: sp.tip, a: 0.9, end: 0.25, lines: 3 }));
      [[-0.2, 0.17, 1.75], [0.06, 0.21, 1.3], [0.24, 0.15, 0.95]].forEach(([x, y, a], i) => veil(c, x, y, a, 0.18, 0.045, sp.fin, { ph: i * 2, tip: sp.tip, a: 0.75, end: 0.15, lines: 2 }));
      // the little cabin with its lit windows, and a lantern at the stern
      lamp(c, 0.03, -0.1, 0.3, sp.eye);
      path(c, grad(c, 0, -0.27, 0, 0.02, sh(sp.top, 1.5), sp.top), -0.15, 0.02, -0.145, -0.05, -0.14, -0.12, -0.12, -0.27, 0.03, -0.275, 0.18, -0.27, 0.2, -0.12, 0.205, -0.05, 0.21, 0.02);
      line(c, sp.gold, 0.013, -0.15, -0.105, -0.13, -0.275, 0.03, -0.28, 0.19, -0.275, 0.21, -0.105);
      [[-0.06, 0.07], [0.05, 0.075], [0.15, 0.055]].forEach(([x, w]) => {
        path(c, sp.gold, x - w * 0.62, 0, x - w * 0.62, -0.12, x, -0.205, x + w * 0.62, -0.12, x + w * 0.62, 0);
        path(c, grad(c, 0, -0.18, 0, 0, '#f4fff0', sp.eye, sh(sp.eye, 0.6)), x - w * 0.44, 0, x - w * 0.44, -0.11, x, -0.178, x + w * 0.44, -0.11, x + w * 0.44, 0);
        line(c, sp.gold, 0.006, x, -0.17, x, -0.1, x, 0);
      });
      star4(c, 0.03, -0.32, 0.042, '#ffe9a0');
      line(c, sp.gold, 0.011, 0.36, 0, 0.33, -0.12, 0.39, -0.19);
      lamp(c, 0.39, -0.17, 0.15, '#ffd27a');
      P(c, sp.gold, 0.36, -0.2, 0.42, -0.2, 0.41, -0.225, 0.37, -0.225);
      dot(c, 0.39, -0.165, 0.026, 0.036, '#fff2b8');
      P(c, sp.gold, 0.365, -0.135, 0.415, -0.135, 0.4, -0.115, 0.38, -0.115);
      // lacquered hull with gilt scrolls
      flesh(c, S, sp);
      shine(c, S, 0.38, 0.08, 0.92, 0.45);
      c.strokeStyle = sp.gold;
      [[0.86, 0.06, 0.98, 0.014], [-0.5, 0.2, 0.9, 0.007]].forEach(([k, a, b, w]) => {
        c.lineWidth = w;
        c.beginPath();
        for (let t = a; t <= b; t += 0.01) c.lineTo(...off(at(S, t), k));
        c.stroke();
      });
      [0.5, 0.6, 0.7, 0.8].forEach((t, i) => {
        const p = off(at(S, t), 0.12);
        [1, -1].forEach(d => {
          c.beginPath();
          c.arc(p[0] + d * 0.021, p[1], 0.019 - i * 0.002, d > 0 ? Math.PI : 0, d > 0 ? Math.PI * 2.6 : Math.PI * 1.6);
          c.stroke();
        });
      });
      // the toothed iron of the prow
      const iron = grad(c, -0.66, 0, -0.54, 0, '#ffffff', '#a8c0d8', '#5a7090');
      line(c, iron, 0.036, -0.5, -0.05, -0.61, -0.14, -0.6, -0.28);
      path(c, iron, -0.618, -0.25, -0.64, -0.375, -0.55, -0.385, -0.49, -0.375, -0.5, -0.31, -0.55, -0.335, -0.575, -0.29, -0.58, -0.25);
      for (let i = 0; i < 6; i++) {
        const y = -0.255 + i * 0.031;
        const x = -0.617 + (i > 3 ? (i - 3) * 0.013 : 0);
        P(c, '#e8f2fc', x, y, x - 0.062, y + 0.003, x - 0.062, y + 0.018, x, y + 0.02);
      }
      // the face of the drowned boat
      eye(c, -0.385, 0, 0.026, sp.eye, true, sh(sp.top, 0.6));
      P(c, sh(sp.eye, 0.9), -0.49, 0.045, -0.45, 0.07, -0.44, 0.062, -0.4, 0.105, -0.385, 0.09, -0.34, 0.135, -0.325, 0.112, -0.27, 0.15, -0.31, 0.092, -0.4, 0.05);
      [[-0.5, 0.27, 0.17], [0.3, 0.28, 0.2], [0.62, 0.06, 0.16], [-0.1, 0.32, 0.16]].forEach(([x, y, r]) => lamp(c, x, y, r, sp.aura));
      sparks(c, [[-0.32, -0.27, 0.03], [0.62, -0.32, 0.032], [0.68, 0.24, 0.026]], sp.eye);
    }

    // ---- the winged lion of the lagoon: a lion's head, mane, chest and paws, an eagle's wings, a fish from the ribs back
    function veLion(c, sp) {
      c.translate(0.02, 0.015);
      const S = through([[-0.26, 0, 0.1], [-0.14, 0.05, 0.15], [0.04, 0.09, 0.14], [0.2, 0.12, 0.105], [0.35, 0.09, 0.07], [0.46, -0.02, 0.043], [0.5, -0.12, 0.024]], 120);
      const e = S[S.length - 1];
      wing(c, -0.04, -0.02, -1.2, -0.32, u => 0.36 + 0.2 * Math.pow(u, 0.9), [sh(sp.wing, 0.62), sh(sp.fin, 0.6), sh(sp.top, 0.75)], { n: 9, w: 0.045 });
      paw(c, [-0.2, 0.08], [-0.33, 0.13], [-0.47, 0.2], 0.072, sh(sp.body, 0.74), '#fff4d8');
      fan(c, e.x, e.y + 0.04, -2.5, 0.05, u => 0.16 + 0.1 * Math.abs(u - 0.5) * 2, sp.fin, { n: 12, tip: sp.tip, notch: 0.24, root: 0.024 });
      fan(c, 0.2, 0.2, 1.7, 0.4, 0.17, sp.fin, { n: 7, tip: sp.tip });
      ridge(c, S, 0.44, 0.94, u => 0.07 * Math.sin(Math.PI * (0.25 + u * 0.65)), sp.fin, { rays: 8, tip: sp.tip, cut: 0.4, lean: 0.8 });
      flesh(c, S, { top: sp.scale, body: sp.sbody, belly: '#d8fff0' });
      scales(c, S, sp.scale, { t0: 0.36, t1: 0.99, rows: 6, a: 0.75, lit: 0.6, fill: '#ffd86a' });
      strip(c, S, -1, 1, 0, 0.42);
      c.fillStyle = grad(c, 0, -0.1, 0, 0.23, sp.top, sp.body, sp.belly);
      c.fill();
      for (let i = 0; i < 10; i++) {
        const p = off(at(S, 0.41), 1 - i * 0.22);
        P(c, mix(sp.top, sp.belly, i / 10), p[0] - 0.06, p[1] - 0.02, p[0] + 0.06 - (i % 2) * 0.025, p[1] + 0.004, p[0] - 0.06, p[1] + 0.03);
      }
      // the shoulder blade and ribs under the skin
      line(c, rgba(sp.top, 0.45), 0.012, -0.03, 0.02, 0.0, 0.1, -0.05, 0.18);
      line(c, rgba(sp.top, 0.3), 0.01, 0.03, 0.05, 0.05, 0.11, 0.02, 0.18);
      shine(c, S, 0.4, 0.1, 0.85);
      wing(c, -0.07, 0.03, -1.0, 0, u => 0.42 + 0.22 * Math.sin(Math.pow(u, 1.1) * Math.PI * 0.72), [sp.wing, sp.fin, sh(sp.top, 1.25)], { n: 12, w: 0.046 });
      dot(c, -0.075, 0.03, 0.062, 0.05, ball(c, -0.075, 0.03, 0.065, sh(sp.body, 1.4), sp.body, sp.top));
      // the mane: dark locks over neck and chest, tawny ones framing the face
      [[0.29, 19, sp.mane, 0.05, 2.75], [0.215, 15, sp.mane2, 0.044, 2.3]].forEach(([l, n, col, w, a1], k) => {
        for (let i = 0; i < n; i++) {
          const a = -2.45 + (i / (n - 1)) * (a1 + 2.45);
          const y = -0.125 + Math.sin(a) * 0.07;
          const room = Math.sin(a) < -0.2 ? Math.min(1, (0.4 + y + 0.005) / (-Math.sin(a) * l)) : 1;
          veil(c, -0.35 + Math.cos(a) * 0.07, y, a + 0.1, l * room * (0.92 + (i % 3) * 0.06), w, i % 2 ? col : sh(col, 0.82), { ph: i * 1.1 + k, a: 1, end: 0.85, tip: k ? '#ffd890' : sh(col, 1.2), lines: 1, amp: 0.1 });
        }
      });
      catHead(c, sp, -0.39, -0.12, 0.235, 0, 'lion');
      [[-0.52, 0.06, 2.0], [-0.46, 0.07, 1.75], [-0.4, 0.07, 1.5]].forEach(([x, y, a], i) => veil(c, x, y, a, 0.12, 0.03, i % 2 ? sp.mane : sp.mane2, { a: 1, end: 0.8, ph: i, lines: 1 }));
      paw(c, [-0.14, 0.12], [-0.21, 0.21], [-0.28, 0.32], 0.086, sp.body, '#fffaf0');
      sparks(c, [[-0.7, -0.25, 0.036], [0.64, 0.2, 0.036], [0.1, 0.34, 0.03], [-0.62, 0.32, 0.028]], sp.aura);
    }

    return {
      swreal: real, vereal: real, veseppia: veSeppia,
      swcheese: swCheese, swchoc: swChoc, swfondue: swFondue, swedel: swEdel, swcow: swCow, swwatch: swWatch, swbernard: swBernard, swibex: swIbex, swswan: swSwan,
      vepizza: vePizza, vegelato: veGelato, veglass: veGlass, vemask: veMask, vegondo: veGondo, vetira: veTira, vebeak: veBeak, veharle: veHarle, vehorse: veSeahorse, veghost: veGhost, velion: veLion,
    };
  }

  // ================================================================ maps and fish
  const S = 'swiss';
  const V = 'venice';
  W.add({
    maps: {
      swiss: {
        icon: '🫕',
        n: ['Swiss Alps Lake', 'Hồ Núi Alps Thụy Sĩ'],
        d: ['Clear glacier water under the Matterhorn: a castle on the shore, geraniums on the chalets, a red train on its viaduct.', 'Nước sông băng trong vắt dưới chân núi Matterhorn: lâu đài ven hồ, nhà gỗ đầy hoa phong lữ, đoàn tàu đỏ chạy qua cầu đá.'],
        wx: [['clear', 26], ['snow', 22], ['fog', 12], ['rain', 12], ['wind', 8], ['storm', 8], ['rainbow', 6], ['meteor', 6]],
        feat: ['🫕', 'Guardian of the Alps', 'Vệ Thần Dãy Alps'],
        track: 'boss-ice',
        water: {
          night: ['#3f66a4', '#23467e', '#132c5a', '#0a1838'],
          dawn: ['#e8b0a8', '#9a88b4', '#44689c', '#1c3a6a'],
          day: ['#b4ecf2', '#56bedc', '#2484b8', '#12568c'],
          dusk: ['#e08a7c', '#8a5a8c', '#3c4078', '#181e46'],
        },
        far: swissFar,
        near: swissNear,
        front: swissFront,
      },
      venice: {
        icon: '🎭',
        n: ['Venice, the Grand Canal', 'Kênh Lớn Venice'],
        d: ['Gondolas glide past striped poles and palaces, between the bell tower of St Mark and a white stone bridge.', 'Thuyền gondola lướt qua hàng cọc sọc và những lâu đài cổ, giữa tháp chuông San Marco và cây cầu đá trắng.'],
        wx: [['clear', 28], ['fog', 18], ['rain', 14], ['firework', 12], ['wind', 8], ['storm', 8], ['rainbow', 6], ['meteor', 6]],
        feat: ['🎭', 'Doge of the Lagoon', 'Tổng Trấn Đầm Phá'],
        track: 'boss-dragon',
        water: {
          night: ['#3a6a80', '#204a5e', '#123040', '#091a26'],
          dawn: ['#f0b8a0', '#a08e98', '#4a7480', '#1e404e'],
          day: ['#bce6d6', '#62b8a8', '#2f8c86', '#175c60'],
          dusk: ['#f09a78', '#a0647a', '#46486c', '#1c2240'],
        },
        far: veniceFar,
        near: veniceNear,
        front: veniceFront,
      },
    },
    fish: [
      // ---- Swiss Alps
      { id: 'swegli', m: S, r: 1, n: ['Egli Perch', 'Cá Vược Egli'], w: [0.1, 0.8], sp: { art: 'swreal', k: 'egli', top: '#3f6430', body: '#a4b85a', belly: '#fff6d8', fin: '#f0502a', tip: '#ff9a5a', mark: '#22381e' } },
      { id: 'swfelchen', m: S, r: 1, n: ['Lake Whitefish', 'Cá Trắng Felchen'], w: [0.2, 1.5], sp: { art: 'swreal', k: 'felchen', top: '#4a6a7c', body: '#c4d8e2', belly: '#ffffff', fin: '#a8b8c0', tip: '#6a7c88' } },
      { id: 'swrudd', m: S, r: 1, n: ['Rudd', 'Cá Vây Đỏ'], w: [0.1, 1], sp: { art: 'swreal', k: 'rudd', top: '#6a6428', body: '#e0bc50', belly: '#fff4c4', fin: '#e02e1e', tip: '#ff6a3a' } },
      { id: 'swbleak', m: S, r: 1, n: ['Bleak', 'Cá Mương Âu'], w: [0.01, 0.06], sp: { art: 'swreal', k: 'bleak', top: '#2a7468', body: '#c8e4e8', belly: '#ffffff', fin: '#b4c8c4', tip: '#dce8e4' } },
      { id: 'swgudgeon', m: S, r: 1, n: ['Gudgeon', 'Cá Đục Suối'], w: [0.02, 0.15], sp: { art: 'swreal', k: 'gudgeon', top: '#6a5a3e', body: '#c4ae84', belly: '#fbf4e4', fin: '#d0bc90', tip: '#ecdfc0', mark: '#2e2c3c' } },
      { id: 'swtench', m: S, r: 1, n: ['Tench', 'Cá Tinca'], w: [0.3, 3], sp: { art: 'swreal', k: 'tench', top: '#2c401c', body: '#6e7c2c', belly: '#dcb84a', fin: '#3a4026', tip: '#4c5232' } },
      { id: 'swforelle', m: S, r: 2, n: ['Alpine Brown Trout', 'Cá Hồi Nâu Alps'], w: [0.3, 4], sp: { art: 'swreal', k: 'trout', top: '#5a4a24', body: '#cfa448', belly: '#fff0b8', fin: '#c89038', tip: '#e8c070', mark: '#2a2018' } },
      { id: 'swburbot', m: S, r: 2, n: ['Burbot', 'Cá Tuyết Sông'], w: [0.5, 5], c: { ph: ['night', 'dusk'], or: { wx: ['snow', 'fog'] } }, sp: { art: 'swreal', k: 'burbot', top: '#4a4022', body: '#94803e', belly: '#f0e4b0', fin: '#7a6832', tip: '#a8944e', mark: '#2c2412' } },
      { id: 'swbitter', m: S, r: 2, n: ['European Bitterling', 'Cá Bướm Âu'], w: [0.01, 0.03], c: { ph: ['day', 'dawn'] }, sp: { art: 'swreal', k: 'bitter', top: '#5a6a80', body: '#c8ccdc', belly: '#ffe4e0', fin: '#d8d0d0', tip: '#f0e4e0', mark: '#10b8b0', mark2: '#f0485a' } },
      { id: 'swcheese', m: S, r: 2, n: ['Holey Cheese Fish', 'Cá Phô Mai Lỗ'], w: [0.3, 2], sp: { art: 'swcheese', shape: 'square', nobelly: 1, top: '#e8a02a', body: '#ffd45a', belly: '#fff0a8', fin: '#f0a030', tip: '#fff0a8', face: 'happy' } },
      { id: 'swchoc', m: S, r: 2, n: ['Chocolate Bar Fish', 'Cá Sô-cô-la'], w: [0.1, 1], sp: { art: 'swchoc', shape: 'long', nobelly: 1, dorsal: 1, top: '#4a2410', body: '#8a5030', belly: '#b87a4c', fin: '#d8283c', tip: '#ff9aa4', face: 'smile', iris: '#c8743a' } },
      { id: 'swsaibling', m: S, r: 3, n: ['Arctic Char', 'Cá Hồi Chấm Bắc Cực'], w: [0.5, 6], c: { ph: ['dawn', 'dusk', 'night'], or: { wx: ['snow', 'clear'] } }, sp: { art: 'swreal', k: 'char', top: '#22423e', body: '#5c8478', belly: '#ff7a34', fin: '#f0502a', tip: '#ff8a50', mark: '#ff5a1e' } },
      { id: 'swfondue', m: S, r: 3, n: ['Fondue Pot Fish', 'Cá Nồi Lẩu Phô Mai'], w: [0.5, 4], sp: { art: 'swfondue', nobelly: 1, top: '#98142a', body: '#d8283a', belly: '#ff9a9a', fin: '#f8b840', tip: '#fff0b0', face: 'wow', iris: '#e88a1a' } },
      { id: 'swedel', m: S, r: 3, n: ['Edelweiss Fish', 'Cá Nhung Tuyết'], w: [0.2, 1.5], c: { ph: ['day', 'dawn', 'dusk'], or: { wx: ['snow'] } }, sp: { art: 'swedel', top: '#a8c4b0', body: '#f0f8e8', belly: '#ffffff', fin: '#8ab88a', tip: '#e8f8dc', face: 'sleepy' } },
      { id: 'swcow', m: S, r: 3, n: ['Alpine Cow Fish', 'Cá Bò Sữa Alps'], w: [2, 14], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'swcow', top: '#d0c8c8', body: '#ffffff', belly: '#ffffff', fin: '#ffb0b0', tip: '#ffe8e8', face: 'smile', iris: '#6a4a2a' } },
      { id: 'swhecht', m: S, r: 4, n: ['Great Lake Pike', 'Cá Chó Hồ Lớn'], w: [5, 25], sp: { art: 'swreal', k: 'pike', top: '#2c4a20', body: '#749244', belly: '#fbf6d0', fin: '#c87038', tip: '#e8a860', mark: '#e8eca0', mark2: '#3a2c18', aura: '#c8e87a' } },
      { id: 'swwatch', m: S, r: 4, n: ['Pocket Watch Fish', 'Cá Đồng Hồ Quả Quýt'], w: [1, 6], sp: { art: 'swwatch', nobelly: 1, tailk: 'ruffle', top: '#a86a14', body: '#f0b83a', belly: '#fff2b8', fin: '#e0a02a', tip: '#fff2b8', face: 'none', fx: 'sparkle', aura: '#ffe08a' } },
      { id: 'swbernard', m: S, r: 4, n: ['St Bernard Dog Fish', 'Cá Chó Cứu Hộ'], w: [8, 40], c: { wx: ['snow', 'fog', 'storm', 'wind'], or: { ph: ['dawn', 'day'] } }, sp: { art: 'swbernard', top: '#d8c0a8', body: '#fff8f0', belly: '#ffffff', fin: '#b8642a', tip: '#ffd8a8', face: 'sleepy', aura: '#ffd8a8' } },
      { id: 'swibex', m: S, r: 5, n: ['Alpine Capricorn', 'Ma Kết Dãy Alps'], w: [50, 140], c: { ph: ['dawn', 'dusk'], or: { wx: ['snow', 'wind', 'storm'] } }, pool: 20, sp: { art: 'swibex', top: '#6e4e34', body: '#b88a5e', belly: '#f4e6d0', fin: '#4ab0f0', tip: '#e8fbff', scale: '#2a78c0', sbody: '#7accf0', horn: '#8a7258', eye: '#ffc83a', sz: 1.4, aura: '#a8e0ff' } },
      { id: 'swswan', m: S, r: 5, n: ['Swan Queen of the Lake', 'Nữ Hoàng Thiên Nga'], w: [30, 90], c: { ph: ['day'], or: { wx: ['clear', 'rainbow', 'fog', 'meteor'] } }, pool: 19, sp: { art: 'swswan', top: '#b4c8f0', body: '#f4f8ff', belly: '#ffffff', fin: '#d4e2ff', tip: '#ffffff', sz: 1.35, aura: '#d8e8ff' } },
      { id: 'swtatzel', m: S, r: 6, n: ['Tatzelwurm of the Glacier', 'Rắn Mèo Tatzelwurm'], w: [1500, 5000], sk: 'freeze', sp: { art: 'swtatzel', top: '#5a84b8', body: '#a4cdf0', belly: '#ffffff', fin: '#7ab8f0', tip: '#ffffff', sz: 2.6, aura: '#c0ecff' } },

      // ---- Venice
      { id: 'vebranzino', m: V, r: 1, n: ['European Sea Bass', 'Cá Vược Châu Âu'], w: [0.3, 4], sp: { art: 'vereal', k: 'bass', top: '#46586a', body: '#b4c4d0', belly: '#ffffff', fin: '#8a98a4', tip: '#b8c4cc' } },
      { id: 'veorata', m: V, r: 1, n: ['Gilthead Bream', 'Cá Tráp Đầu Vàng'], w: [0.2, 2], sp: { art: 'vereal', k: 'orata', top: '#5c6878', body: '#c4ccd4', belly: '#ffffff', fin: '#98a4b0', tip: '#c0c8d0' } },
      { id: 'vesarda', m: V, r: 1, n: ['Adriatic Sardine', 'Cá Mòi Adriatic'], w: [0.02, 0.1], sp: { art: 'vereal', k: 'sardine', top: '#1c4a80', body: '#b8d4e8', belly: '#ffffff', fin: '#9ab4c8', tip: '#c8d8e4' } },
      { id: 'vego', m: V, r: 1, n: ['Grass Goby', 'Cá Bống Cỏ Biển'], w: [0.02, 0.2], sp: { art: 'vereal', k: 'goby', top: '#54502a', body: '#a89a58', belly: '#f4ecc4', fin: '#c8b474', tip: '#e4d6a0', mark: '#3c2c14' } },
      { id: 'vecefalo', m: V, r: 1, n: ['Flathead Mullet', 'Cá Đối Mục'], w: [0.3, 3], sp: { art: 'vereal', k: 'mullet', top: '#4e5c58', body: '#b4c0b4', belly: '#fdfefa', fin: '#94a09a', tip: '#bcc8c0', mark: '#56645c' } },
      { id: 'vetriglia', m: V, r: 1, n: ['Red Mullet', 'Cá Phèn Đỏ'], w: [0.05, 0.4], sp: { art: 'vereal', k: 'triglia', top: '#c8302e', body: '#f47a62', belly: '#ffeee4', fin: '#ffb070', tip: '#ffe0a0', mark: '#ffc83a', mark2: '#a82a2a', barb: '#ffe4c8' } },
      { id: 'veaguglia', m: V, r: 2, n: ['Garfish', 'Cá Nhói Mỏ Kim'], w: [0.1, 0.9], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'vereal', k: 'garfish', top: '#1a5a6a', body: '#b8d8dc', belly: '#ffffff', fin: '#6a9a9c', tip: '#a8c8c8' } },
      { id: 'vebisato', m: V, r: 2, n: ['European Eel', 'Cá Chình Châu Âu'], w: [0.3, 3], c: { ph: ['night', 'dusk'], or: { wx: ['fog', 'rain'] } }, sp: { art: 'vereal', k: 'eel', top: '#2e3420', body: '#767a3a', belly: '#f4dc7a', fin: '#5a5e30', tip: '#8a8a4a' } },
      { id: 'veseppia', m: V, r: 2, n: ['Cuttlefish', 'Mực Nang Venice'], w: [0.2, 3], sp: { art: 'veseppia', top: '#6e4a34', body: '#cfa07a', belly: '#f4dcc0', fin: '#ecd8c8', mark: '#4a2c20' } },
      { id: 'vepizza', m: V, r: 2, n: ['Pizza Slice Fish', 'Cá Pizza'], w: [0.2, 1.5], sp: { art: 'vepizza', top: '#d8842a', body: '#ffd05a', belly: '#fff0a8', fin: '#e8482e', tip: '#ffd07a', face: 'happy' } },
      { id: 'vegelato', m: V, r: 2, n: ['Gelato Fish', 'Cá Kem Ốc Quế'], w: [0.1, 1], c: { ph: ['day', 'dusk', 'dawn'] }, sp: { art: 'vegelato', top: '#e8c890', body: '#fff0c8', belly: '#ffffff', fin: '#ff7aa0', tip: '#ffe0ea', face: 'smile', iris: '#a85a2a' } },
      { id: 'veglass', m: V, r: 3, n: ['Murano Glass Fish', 'Cá Thủy Tinh Murano'], w: [0.3, 2], sp: { art: 'veglass', nobelly: 1, tailk: 'ruffle', dorsal: 1, top: '#5a3ad0', body: '#5ab4ff', belly: '#d8f4ff', fin: '#ff6ac0', tip: '#8af4ff', face: 'smile', iris: '#3a5ae0' } },
      { id: 'vegondo', m: V, r: 3, n: ['Gondolier Fish', 'Cá Lái Đò Gondola'], w: [1, 8], sp: { art: 'vegondo', nobelly: 1, top: '#c8d0e0', body: '#ffffff', belly: '#ffffff', fin: '#24407c', tip: '#8aa8e8', face: 'happy' } },
      { id: 'vetira', m: V, r: 3, n: ['Tiramisu Fish', 'Cá Tiramisu'], w: [0.2, 1.5], sp: { art: 'vetira', shape: 'square', nobelly: 1, top: '#a86a3a', body: '#fff0d0', belly: '#fff8e8', fin: '#8a5030', tip: '#f0c890', face: 'sleepy' } },
      { id: 'vemask', m: V, r: 3, n: ['Carnival Mask Fish', 'Cá Mặt Nạ Hóa Trang'], w: [0.5, 4], c: { ph: ['dusk', 'night'], or: { wx: ['firework', 'fog', 'clear'] } }, sp: { art: 'vemask', nobelly: 1, tailk: 'ruffle', top: '#4a1a8a', body: '#8a3ac8', belly: '#d8a8ff', fin: '#e8a830', tip: '#fff0a8', face: 'none', iris: '#3ae0c8' } },
      { id: 'vestorione', m: V, r: 4, n: ['Adriatic Sturgeon', 'Cá Tầm Adriatic'], w: [10, 50], sp: { art: 'vereal', k: 'sturgeon', top: '#46483c', body: '#8c8a74', belly: '#fbf4e0', fin: '#767460', tip: '#a8a48c', plate: '#d8cfae', barb: '#e8d8c0', aura: '#c8d8e8' } },
      { id: 'veharle', m: V, r: 4, n: ['Harlequin Fish', 'Cá Hề Harlequin'], w: [2, 12], sp: { art: 'veharle', kind: 'koi', top: '#c8a8c0', body: '#fff0e4', belly: '#ffffff', fin: '#2a9a8a', tip: '#ffe08a', tail: 'fork', eye: '#ffc83a', er: 0.021, aura: '#ffb0c8' } },
      { id: 'vebeak', m: V, r: 4, n: ['Long-Beak Mask Fish', 'Cá Mặt Nạ Mỏ Dài'], w: [3, 16], c: { ph: ['night', 'dusk', 'dawn'], or: { wx: ['fog', 'rain', 'storm'] } }, sp: { art: 'vebeak', nobelly: 1, tailk: 'ruffle', top: '#141024', body: '#3e3860', belly: '#6a6090', fin: '#6a3ab8', tip: '#c8a0ff', face: 'none', iris: '#ff8a2a', fx: 'mist', aura: '#b89aff' } },
      { id: 'vehorse', m: V, r: 5, n: ['Golden Seahorse of the Gondolas', 'Hải Mã Vàng Gondola'], w: [25, 80], c: { ph: ['dawn', 'day'], or: { wx: ['clear', 'rainbow', 'firework'] } }, pool: 20, sp: { art: 'vehorse', top: '#b8741a', body: '#f4bc3e', belly: '#fff4b8', fin: '#ff9a3a', tip: '#fff2c0', wing: '#ffcf5a', eye: '#4ad8ff', sz: 1.3, aura: '#ffe08a' } },
      { id: 'veghost', m: V, r: 5, n: ['Ghost Gondola', 'Gondola Ma'], w: [80, 200], c: { ph: ['night'], or: { wx: ['fog', 'storm', 'rain'] } }, pool: 19, sp: { art: 'veghost', top: '#12102a', body: '#343056', belly: '#6a62a0', fin: '#4ae0d0', tip: '#d8fff8', gold: '#e8b84a', eye: '#7affd0', sz: 1.45, aura: '#8af0e0' } },
      { id: 'velion', m: V, r: 6, n: ['Winged Lion of the Lagoon', 'Sư Tử Cánh Đầm Phá'], w: [2000, 6000], sk: 'roar', sp: { art: 'velion', top: '#b07628', body: '#e2aa54', belly: '#fff0cc', fin: '#1fa89a', tip: '#ffe9a0', wing: '#f8e2a8', scale: '#0e6a6e', sbody: '#3ac8b4', mane: '#6a3216', mane2: '#b8641e', eye: '#ffc82a', sz: 2.6, aura: '#ffd86a' } },
    ],
    text: {
      en: {
        'perk.swibex': 'Climbs out of the Alpine lake at dawn and dusk, or in snow, wind and storms',
        'perk.swswan': 'Glides over the Alpine lake by day, or in clear, misty, rainbow or shooting-star weather',
        'perk.vehorse': 'Shines on the Grand Canal at dawn and by day, or under clear skies, rainbows and fireworks',
        'perk.veghost': 'Drifts down the Grand Canal at night, or in fog, rain and storms',
      },
      vi: {
        'perk.swibex': 'Trồi lên hồ Alps lúc bình minh và hoàng hôn, hoặc khi có tuyết, gió, giông',
        'perk.swswan': 'Lướt trên hồ Alps ban ngày, hoặc khi trời quang, sương mù, cầu vồng, sao băng',
        'perk.vehorse': 'Tỏa sáng trên Kênh Lớn lúc bình minh và ban ngày, hoặc khi trời quang, cầu vồng, pháo hoa',
        'perk.veghost': 'Trôi dọc Kênh Lớn về đêm, hoặc khi sương mù, mưa, giông',
      },
    },
    art: makeArt,
    swim: {
      swibex: ['body', 0.04, 0.42, 0.9], swswan: ['body', 0.032, 0.5, 0.9], swtatzel: ['body', 0.04, 0.34, 1.1], velion: ['body', 0.038, 0.45, 0.9],
      ...Object.fromEntries(['swcheese', 'swchoc', 'swfondue', 'swedel', 'swcow', 'swwatch', 'swbernard', 'vepizza', 'vegelato', 'veglass', 'vemask', 'vegondo', 'vetira', 'vebeak', 'vehorse', 'veghost', 'veseppia'].map(k => [k, ['bob', 0.03]])),
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);

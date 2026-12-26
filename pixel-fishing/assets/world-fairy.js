// Pixel Fishing map pack: Fairy Cove (map 'fairy', fish fa…): only cute fish, fairies and merfolk, and an angry Neptune.
// The contract is in worlds.js; the beasts use the toolkit of beasts.js, the scene the painters of art.js (E.h).
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  const TAU = Math.PI * 2;

  // ---------------------------------------------------------------- colours of the hour
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => `#${a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
  const mix = (a, b, t) => {
    const B = rgb(b);
    return hex(rgb(a).map((v, i) => v + (B[i] - v) * t));
  };
  const AMB = {
    day: c => c,
    dawn: c => mix(c, '#ffb8c0', 0.24),
    dusk: c => mix(mix(c, '#5a1a6a', 0.14), '#d060a8', 0.28),
    night: c => mix(mix(c, '#1c0a5c', 0.34), '#6a50d0', 0.34),
  };

  // ================================================================ the scene
  function cloud(c, K, x, y, s, top, low) {
    const P = [[-46, 0, 17], [-28, -10, 20], [-4, -17, 25], [22, -11, 21], [44, -1, 16], [10, 3, 22], [-18, 4, 20]];
    P.forEach(([dx, dy, r]) => K.ell(c, x + dx * s, y + (dy + 6) * s, r * s, r * 0.8 * s, low));
    P.forEach(([dx, dy, r]) => K.ell(c, x + dx * s, y + dy * s, r * 0.94 * s, r * 0.74 * s, top));
  }
  // a tower of the shell palace: a pearly shaft and a roof like a turret shell
  function tower(c, E, x, y, w, h, roof) {
    const K = E.h;
    const a = AMB[E.ph];
    const g = c.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    [['#ffffff', 0], ['#ffeaf6', 0.45], ['#d8b4e4', 1]].forEach(([q, o]) => g.addColorStop(o, a(q)));
    c.fillStyle = g;
    c.fillRect(x - w / 2, y - h, w, h);
    K.ell(c, x, y - h, w * 0.66, w * 0.16, a('#ffd27a'));
    const rh = w * 1.75;
    const q = c.createLinearGradient(x - w * 0.6, 0, x + w * 0.6, 0);
    q.addColorStop(0, a(mix(roof, '#ffffff', 0.45)));
    q.addColorStop(1, a(mix(roof, '#5a2a8a', 0.25)));
    c.fillStyle = q;
    c.beginPath();
    c.moveTo(x - w * 0.62, y - h);
    c.quadraticCurveTo(x - w * 0.3, y - h - rh * 0.5, x, y - h - rh);
    c.quadraticCurveTo(x + w * 0.3, y - h - rh * 0.5, x + w * 0.62, y - h);
    c.quadraticCurveTo(x, y - h + w * 0.2, x - w * 0.62, y - h);
    c.fill();
    c.strokeStyle = K.rgba('#ffffff', 0.45);
    c.lineWidth = Math.max(0.6, w * 0.05);
    [0.22, 0.46, 0.68].forEach(t => {
      const k = w * 0.56 * (1 - t) ** 1.25;
      c.beginPath();
      c.moveTo(x - k, y - h - rh * t * 0.92);
      c.quadraticCurveTo(x, y - h - rh * t * 0.92 + w * 0.2, x + k, y - h - rh * (t * 0.92 + 0.07));
      c.stroke();
    });
    K.ell(c, x, y - h - rh, w * 0.1, w * 0.1, a('#fff4c0'));
    const lit = E.dark ? '#ffe48a' : a('#8a6ac8');
    if (E.dark) c.drawImage(K.glow('#ffd86a', 64), x - w, y - h * 0.66 - w, w * 2, w * 2);
    c.fillStyle = lit;
    c.beginPath();
    c.ellipse(x, y - h * 0.66, w * 0.14, w * 0.24, 0, 0, TAU);
    c.fill();
  }
  function far(c, E) {
    const { W: w, HZ, ph, h: K } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    // three rows of round candy hills
    [['#d8c8ff', 40, 0], ['#ffc4e4', 27, 1.7], ['#b4ecd8', 15, 3.6]].forEach(([q, hh, f]) => {
      c.fillStyle = K.lin(c, HZ - hh * s, HZ, [[0, a(q)], [1, a(mix(q, '#ffffff', 0.4))]]);
      c.beginPath();
      c.moveTo(0, HZ + 3);
      for (let x = 0; x <= w + 8; x += 8) c.lineTo(x, HZ - hh * s * (0.55 + 0.45 * Math.abs(Math.sin(x * 0.0125 + f))));
      c.lineTo(w + 8, HZ + 3);
      c.fill();
    });
    const x = w * (w < 480 ? 0.66 : 0.63);
    const y = HZ - 88 * s;
    // the rainbow fall, from the cloud to the water
    const F = ['#ff8ab8', '#ffb88a', '#fff0a0', '#a8f0b8', '#8ad8ff', '#c0a0ff'];
    c.drawImage(K.glow('#ffd8f8', 128), x - 130 * s, y - 120 * s, 260 * s, 230 * s);
    F.forEach((q, i) => {
      c.fillStyle = K.lin(c, y, HZ, [[0, K.rgba(a(q), 0.95)], [1, K.rgba(a(q), 0.6)]]);
      const p = (i - 3) * 6.4 * s;
      c.beginPath();
      c.moveTo(x + p, y);
      c.quadraticCurveTo(x + p * 1.05, y + 40 * s, x + p * 1.5, HZ + 2);
      c.lineTo(x + (p + 6.6 * s) * 1.5, HZ + 2);
      c.quadraticCurveTo(x + (p + 6.6 * s) * 1.05, y + 40 * s, x + p + 6.6 * s, y);
      c.fill();
    });
    c.strokeStyle = 'rgba(255,255,255,.5)';
    c.lineWidth = 1.1 * s;
    const r = K.rng(77);
    for (let i = 0; i < 16; i++) {
      const px = (r() - 0.5) * 34 * s;
      const py = y + 8 * s + r() * 40 * s;
      c.beginPath();
      c.moveTo(x + px, py);
      c.lineTo(x + px * 1.1, py + (8 + r() * 14) * s);
      c.stroke();
    }
    for (let i = 0; i < 12; i++) K.ell(c, x + (r() - 0.5) * 84 * s, HZ - r() * 7 * s, (6 + r() * 8) * s, (3 + r() * 4) * s, K.rgba(a('#ffffff'), 0.5));
    // the palace of shells on its cloud
    const R = ['#ff8ac4', '#a88aff', '#6ad0e8'];
    [[-44, 20, 11, 1], [44, 18, 11, 2], [-28, 36, 14, 0], [29, 33, 14, 1], [-12, 48, 13, 2], [13, 46, 13, 0], [0, 62, 17, 0]].forEach(([dx, h, tw, i]) => tower(c, E, x + dx * s, y - 4 * s, tw * s, h * s, R[i]));
    // the great scallop over its gate
    for (let i = 0; i < 9; i++) {
      const g = Math.PI + (i / 8) * Math.PI;
      c.save();
      c.translate(x, y - 5 * s);
      c.rotate(g);
      K.ell(c, 14 * s, 0, 13 * s, 5 * s, a(i % 2 ? '#ffb4d8' : '#ffd8ea'));
      c.restore();
    }
    K.ell(c, x, y - 3 * s, 8 * s, 12 * s, E.dark ? '#ffe08a' : a('#a06ac8'));
    cloud(c, K, x, y + 4 * s, 1.12 * s, a('#ffffff'), a('#e4c4f4'));
    // little clouds and floating isles
    [[0.42, 128, 0.5], [0.86, 140, 0.62], [0.95, 70, 0.42]].forEach(([u, dy, z]) => cloud(c, K, w * u, HZ - dy * s, z * s, a('#ffffff'), a('#e8ccf8')));
    [[0.84, 78, 1], [0.47, 74, 0.72]].forEach(([u, dy, z]) => {
      const ix = w * u;
      const iy = HZ - dy * s;
      const q = z * s;
      c.fillStyle = K.lin(c, iy, iy + 24 * q, [[0, a('#c89ad8')], [1, a('#8a6ab8')]]);
      c.beginPath();
      c.moveTo(ix - 24 * q, iy);
      c.quadraticCurveTo(ix - 12 * q, iy + 12 * q, ix - 2 * q, iy + 25 * q);
      c.quadraticCurveTo(ix + 12 * q, iy + 12 * q, ix + 24 * q, iy);
      c.fill();
      K.ell(c, ix, iy, 25 * q, 6 * q, a('#8ae0a0'));
      K.ell(c, ix - 3 * q, iy - 2 * q, 19 * q, 3.6 * q, a('#b8f4b0'));
      c.fillStyle = a('#a87a9a');
      c.fillRect(ix - 1.6 * q, iy - 14 * q, 3.2 * q, 14 * q);
      [[-7, -17, 8], [6, -18, 9], [0, -25, 9]].forEach(([dx, dy2, rr]) => K.ell(c, ix + dx * q, iy + dy2 * q, rr * q, rr * 0.86 * q, a('#ffa4d0')));
      [[-9, -20, 3.5], [3, -29, 4]].forEach(([dx, dy2, rr]) => K.ell(c, ix + dx * q, iy + dy2 * q, rr * q, rr * 0.8 * q, a('#ffd4ea')));
    });
  }
  function mushroom(c, E, x, y, z, col, home) {
    const K = E.h;
    const a = AMB[E.ph];
    if (E.dark) c.drawImage(K.glow(mix(col, '#ffffff', 0.3), 64), x - 44 * z, y - 74 * z, 88 * z, 78 * z);
    const g = c.createLinearGradient(x - 11 * z, 0, x + 11 * z, 0);
    g.addColorStop(0, a('#fffaf0'));
    g.addColorStop(1, a('#e0c0d8'));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - 8 * z, y - 32 * z);
    c.quadraticCurveTo(x - 7 * z, y - 12 * z, x - 12 * z, y);
    c.quadraticCurveTo(x, y + 4 * z, x + 12 * z, y);
    c.quadraticCurveTo(x + 7 * z, y - 12 * z, x + 8 * z, y - 32 * z);
    c.fill();
    K.ell(c, x, y - 31 * z, 24 * z, 6 * z, a('#ffe4d0'));
    const q = K.lin(c, y - 62 * z, y - 28 * z, [[0, E.dark ? mix(col, '#ffffff', 0.35) : a(mix(col, '#ffffff', 0.3))], [1, E.dark ? mix(col, '#5a2a9a', 0.2) : a(col)]]);
    c.fillStyle = q;
    c.beginPath();
    c.moveTo(x - 29 * z, y - 31 * z);
    c.bezierCurveTo(x - 28 * z, y - 68 * z, x + 28 * z, y - 68 * z, x + 29 * z, y - 31 * z);
    c.quadraticCurveTo(x, y - 24 * z, x - 29 * z, y - 31 * z);
    c.fill();
    [[-15, -40, 4.4], [0, -50, 5.4], [15, -41, 4.6], [-5, -34, 3], [9, -33, 2.6]].forEach(([dx, dy, r]) => K.ell(c, x + dx * z, y + dy * z, r * z, r * 0.8 * z, K.rgba('#ffffff', 0.9)));
    if (!home) return;
    c.fillStyle = a('#a8622e');
    c.beginPath();
    c.arc(x, y - 9 * z, 5 * z, Math.PI, 0);
    c.lineTo(x + 5 * z, y + 1 * z);
    c.lineTo(x - 5 * z, y + 1 * z);
    c.fill();
    K.ell(c, x, y - 22 * z, 3.4 * z, 3.4 * z, E.dark ? '#ffe88a' : a('#8ad4f0'));
  }
  function near(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    const r = K.rng(4141);
    const bank = (x0, x1, hh) => {
      const T = u => HZ + 5 - hh * s * Math.sin(Math.min(1, Math.max(0, u)) * Math.PI * 0.5 + Math.PI * 0.5) ** 0.7 - 3 * s;
      c.fillStyle = K.lin(c, HZ - hh * s, HZ + 9, [[0, a('#a8f0a4')], [0.55, a('#5cc890')], [1, a('#3a8a8a')]]);
      c.beginPath();
      c.moveTo(x0, HZ + 9);
      for (let i = 0; i <= 40; i++) c.lineTo(x0 + (x1 - x0) * (i / 40), T(i / 40));
      c.lineTo(x1, HZ + 9);
      c.fill();
      // flowers in the grass
      for (let i = 0; i < 46; i++) {
        const u = r() * 0.96;
        const fy = T(u) + r() * (HZ + 3 - T(u));
        const z = (1.3 + r() * 1.4) * s;
        const q = a(['#ff8ac0', '#ffffff', '#ffe06a', '#c09aff'][i % 4]);
        for (let k = 0; k < 5; k++) K.ell(c, x0 + (x1 - x0) * u + Math.cos(k * 1.26) * z, fy + Math.sin(k * 1.26) * z * 0.8, z * 0.7, z * 0.6, q);
        K.ell(c, x0 + (x1 - x0) * u, fy, z * 0.5, z * 0.45, a('#ffb03a'));
      }
      return u => [x0 + (x1 - x0) * u, T(u)];
    };
    const L = bank(-4, Math.min(w * 0.42, 330 * s), 30);
    const put = (P, u, z, q, home) => {
      const [x, y] = P(u);
      mushroom(c, E, x, y + 5 * s, z * s, q, home);
    };
    put(L, 0.13, 1.7, '#ff6a9a', 1);
    put(L, 0.36, 0.86, '#a87aff');
    put(L, 0.53, 1.16, '#ff9a5a', 1);
    put(L, 0.7, 0.56, '#5ac8e8');
    put(L, 0.79, 0.4, '#ff8ac4');
    const Q = bank(w + 4, w - Math.min(w * 0.14, 120 * s), 17);
    put(Q, 0.24, 0.95, '#8a8aff');
    put(Q, 0.6, 0.5, '#ff7aa8');
    // a string of star lanterns between the two houses
    const [x0, y0] = L(0.13);
    const [x1, y1] = L(0.53);
    for (let i = 1; i < 8; i++) {
      const u = i / 8;
      const x = x0 + (x1 - x0) * u;
      const y = y0 - 84 * s + (y1 - 46 * s - y0 + 84 * s) * u + Math.sin(u * Math.PI) * 17 * s;
      if (E.dark) c.drawImage(K.glow('#ffe48a', 64), x - 11 * s, y - 11 * s, 22 * s, 22 * s);
      K.star4(c, x, y, 5 * s, i % 2 ? '#fff0a0' : '#ffc8ec');
    }
  }
  // a swan boat with a shell for a seat
  function swanBoat(c, E, x, y, z) {
    const K = E.h;
    const a = AMB[E.ph];
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    K.ell(c, 0, 9, 40, 5, 'rgba(60,40,120,.22)');
    for (let i = 0; i < 7; i++) {
      c.save();
      c.translate(9, 1);
      c.rotate(-Math.PI * (0.1 + i * 0.133));
      K.ell(c, 13, 0, 14, 5, a(i % 2 ? '#ff9acc' : '#ffc4e2'));
      c.restore();
    }
    c.fillStyle = K.lin(c, -8, 11, [[0, a('#ffffff')], [1, a('#d4c0f0')]]);
    c.beginPath();
    c.moveTo(-31, -3);
    c.quadraticCurveTo(-28, 11, -8, 11);
    c.lineTo(20, 11);
    c.quadraticCurveTo(36, 8, 42, -11);
    c.quadraticCurveTo(26, -1, 6, -1);
    c.closePath();
    c.fill();
    c.strokeStyle = a('#ffffff');
    c.lineWidth = 7;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-25, 2);
    c.bezierCurveTo(-42, -12, -16, -22, -27, -34);
    c.stroke();
    K.ell(c, -29, -35, 6.4, 5.2, a('#ffffff'));
    c.fillStyle = a('#ff9a3a');
    c.beginPath();
    c.moveTo(-34, -37);
    c.lineTo(-43, -32);
    c.lineTo(-34, -32);
    c.fill();
    K.ell(c, -31, -36.5, 1.1, 1.3, '#2a1a4a');
    c.fillStyle = a('#ffd23a');
    c.beginPath();
    [[-33, -40], [-34, -46], [-30.5, -43], [-28, -47.5], [-26, -43], [-22.5, -45], [-24, -39.5]].forEach(p => c.lineTo(...p));
    c.fill();
    c.restore();
  }
  function front(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const a = AMB[ph];
    const lily = (x, y, z, q) => {
      K.ell(c, x, y, 15 * z, 4.6 * z, a('#5ac890'));
      K.ell(c, x - 2 * z, y - 0.8 * z, 11 * z, 3 * z, a('#8ae8a8'));
      if (E.dark) c.drawImage(K.glow(q, 64), x - 17 * z, y - 20 * z, 34 * z, 34 * z);
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(x, y - 2 * z);
        c.rotate(-Math.PI * (0.14 + i * 0.18));
        K.ell(c, 5.4 * z, 0, 6 * z, 2.3 * z, i % 2 ? q : mix(q, '#ffffff', 0.5));
        c.restore();
      }
    };
    lily(w * 0.44, HZ + 24, 0.7, '#ff9ad0');
    lily(w * 0.88, HZ + 38, 0.95, '#c8a0ff');
    lily(w * 0.38, HZ + 66, 1.1, '#ffd08a');
    swanBoat(c, E, w * 0.6, HZ + 52, 0.95);
    if (w >= 1000) swanBoat(c, E, w * 0.22, HZ + 74, 1.05);
    if (w >= 1400) lily(w * 0.78, HZ + 72, 1.3, '#ff9ad0');
  }

  // ================================================================ beasts
  const art = h => {
    const { star4, rgba, at, off, strip, flesh, shine, scales, fan, veil, ridge, dot, lamp, line, poly, sparks, through, bolt, PAINT, flat } = h;
    const grad = (c, x0, y0, x1, y1, ...cols) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q));
      return g;
    };
    const rad = (c, x, y, r, ...cols) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q));
      return g;
    };
    // stays a hex colour, so it can be shaded again or handed to the toolkit
    const shade = (q, f) => (f < 1 ? mix(q, '#2a1450', 1 - f) : mix(q, '#ffffff', Math.min(1, (f - 1) * 1.6)));
    // a smooth closed outline through the points
    const blob = (c, fill, ...p) => {
      const n = p.length / 2;
      const P = i => [p[((i + n) % n) * 2], p[((i + n) % n) * 2 + 1]];
      c.beginPath();
      c.moveTo(...P(0));
      for (let i = 0; i < n; i++) {
        const [a, b, d, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
        c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d);
      }
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    };
    const put = (c, x, y, r, s, fn) => {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      c.scale(s, s);
      fn();
      c.restore();
    };
    const star = (c, x, y, r, col, turn = 0) => {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 10; i++) c.lineTo(x + Math.cos(turn - TAU / 4 + (i * TAU) / 10) * r * (i % 2 ? 0.48 : 1), y + Math.sin(turn - TAU / 4 + (i * TAU) / 10) * r * (i % 2 ? 0.48 : 1));
      c.closePath();
      c.fill();
    };
    const gem = (c, x, y, r, col) => {
      dot(c, x, y, r, r, col);
      dot(c, x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.35, 'rgba(255,255,255,.85)');
    };
    const flowerDot = (c, x, y, r, col) => {
      for (let k = 0; k < 5; k++) dot(c, x + Math.cos(k * 1.257 - 1.57) * r * 0.62, y + Math.sin(k * 1.257 - 1.57) * r * 0.62, r * 0.5, r * 0.5, col);
      dot(c, x, y, r * 0.36, r * 0.36, '#ffb83a');
    };
    const butter = (c, x, y, s, col) => {
      [-1, 1].forEach(d => put(c, x, y, d * 0.5, s, () => (dot(c, d * 0.5, -0.35, 0.5, 0.42, col), dot(c, d * 0.4, 0.3, 0.34, 0.3, shade(col, 1.3)))));
      line(c, '#5a3a7a', s * 0.16, x, y - s * 0.5, x, y, x, y + s * 0.5);
    };
    const leafBow = (c, x, y) => {
      [-1, 1].forEach(d => put(c, x, y, d * 0.35, 1, () => blob(c, grad(c, 0, 0, d * 0.12, 0, '#3aa85a', '#b8f48a'), 0, 0, d * 0.05, -0.045, d * 0.12, 0, d * 0.05, 0.03)));
      gem(c, x, y, 0.024, '#ff7ab8');
    };
    // butterfly wings, root at (x, y); two pairs, veined, with pale spots
    const wings = (c, x, y, s, col, tip, turn = 0) => put(c, x, y, turn, s, () => {
      const w = (d, l, wd, a) => put(c, 0, 0, a, 1, () => {
        const g = grad(c, 0, 0, l, 0, tip, col, shade(col, 0.72));
        blob(c, g, 0, 0, l * 0.35, -wd * 0.75, l * 0.8, -wd, l, -wd * 0.35, l * 0.93, wd * 0.4, l * 0.5, wd * 0.55);
        [-0.5, -0.1, 0.25].forEach(k => line(c, 'rgba(255,255,255,.55)', 0.012, 0.02, 0, l * 0.45, wd * k * 0.7, l * 0.86, wd * k));
        [[0.82, -0.62], [0.88, -0.2], [0.8, 0.18]].forEach(([u, k]) => dot(c, l * u, wd * k, 0.032, 0.026, 'rgba(255,255,255,.8)'));
      });
      w(1, 0.72, 0.3, -0.45);
      w(1, 0.56, 0.24, 0.5);
      w(1, 0.92, 0.42, -1.05);
    });
    const wand = (c, x0, y0, x1, y1, col = '#ffe06a') => {
      line(c, '#fff4d8', 0.016, x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, x1, y1);
      lamp(c, x1, y1, 0.17, col);
      star(c, x1, y1, 0.062, '#ffc83a', -0.2);
      star(c, x1, y1, 0.04, '#fff4b8', -0.2);
    };
    // a chibi head, r = its radius. hair falls behind it first (back), the fringe comes last
    const girl = (c, x, y, r, o) => put(c, x, y, 0, r, () => {
      const skin = o.skin || '#ffdcc6';
      dot(c, 0.16, -0.16, 1.24, 1.2, o.hair);
      dot(c, -0.08, 0.06, 1, 0.94, rad(c, -0.3, -0.2, 1.4, '#fff4ea', skin, shade(skin, 0.9)));
      [-0.56, 0.32].forEach((ex, i) => {
        if (o.wink && i) {
          line(c, '#4a2240', 0.1, ex - 0.2, 0.12, ex, -0.06, ex + 0.2, 0.12);
        } else {
          dot(c, ex, 0.12, 0.2, 0.28, '#3a1c3e');
          dot(c, ex, 0.2, 0.15, 0.17, o.eye || '#4ab8e8');
          dot(c, ex - 0.06, 0.02, 0.085, 0.1, '#ffffff');
          dot(c, ex + 0.07, 0.24, 0.04, 0.05, 'rgba(255,255,255,.9)');
          line(c, '#3a1c3e', 0.07, ex - 0.22, 0.02, ex, -0.27, ex + 0.24, -0.04);
        }
        dot(c, ex + (i ? 0.22 : -0.16), 0.5, 0.17, 0.1, 'rgba(255,110,150,.5)');
      });
      line(c, '#c03a66', 0.075, -0.26, 0.52, -0.12, 0.68, 0.02, 0.52);
      // fringe
      blob(c, grad(c, -1, -1.3, 0.8, 0, shade(o.hair, 1.28), o.hair), -1.12, 0.1, -1.08, -0.72, -0.4, -1.36, 0.5, -1.32, 1.24, -0.62, 1.3, 0.34, 1.0, 0.1, 0.78, -0.36, 0.2, -0.62, -0.36, -0.28, -0.86, -0.4);
      line(c, 'rgba(255,255,255,.55)', 0.12, -0.72, -0.82, -0.1, -1.16, 0.62, -0.92);
    });
    // a merchild or a princess: tail from the hip, a small body, the head as big as the body
    const mermaid = (c, sp, o) => {
      const S = through(o.tail, 100);
      const e = S[S.length - 1];
      const [hx, hy, hr] = o.head;
      (o.locks || []).forEach(([a, l, ph], i) => veil(c, hx + 0.04, hy - 0.02 + i * 0.02, a, l, 0.075, i % 2 ? sp.hair : shade(sp.hair, 0.86), { ph, tip: sp.hair2, a: 1, end: 0.7, lines: 3, amp: 0.09 }));
      const A = Math.atan2(e.ty, e.tx);
      [-0.62, 0.62].forEach((d, i) => put(c, e.x, e.y, A + d, 1, () => {
        const l = o.fluke;
        blob(c, grad(c, 0, 0, l, 0, sp.fin, sp.tip), -0.02, 0, l * 0.4, -l * 0.3, l * 0.9, -l * 0.24, l, l * 0.06, l * 0.62, l * 0.2, l * 0.2, l * 0.12);
        [-0.12, 0.02].forEach(k => line(c, 'rgba(255,255,255,.5)', 0.006, 0.02, 0, l * 0.4, l * k, l * 0.85, l * k * 0.9));
      }));
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.06, t1: 0.96, rows: 6, a: 0.45, lit: 0.8, fill: sp.tip });
      shine(c, S, 0.5, 0.06, 0.9);
      const [bx, by, bw, bh] = o.body;
      const skin = sp.skin || '#ffdcc6';
      line(c, shade(skin, 0.9), 0.034, bx + bw * 0.7, by - bh * 0.45, ...o.arm2);
      blob(c, grad(c, bx - bw, by, bx + bw, by, '#fff0e4', skin, shade(skin, 0.9)), bx - bw * 0.8, by - bh, bx + bw * 0.8, by - bh, bx + bw * 0.86, by, bx + bw * 1.1, by + bh, bx - bw * 0.9, by + bh, bx - bw * 0.86, by);
      [-0.42, 0.42].forEach(d => put(c, bx + d * bw * 1.05, by - bh * 0.18, 0, bw * 0.6, () => {
        for (let i = 0; i < 5; i++) put(c, 0, 0.5, -Math.PI * (0.12 + i * 0.19), 1, () => dot(c, 0.55, 0, 0.52, 0.2, i % 2 ? sp.shell : shade(sp.shell, 1.22)));
      }));
      for (let i = 0; i < 7; i++) dot(c, bx - bw * 1.02 + i * bw * 0.36, by + bh * 0.98 + Math.sin((i / 6) * Math.PI) * 0.014, 0.012, 0.012, i % 2 ? '#ffe9b0' : '#ffffff');
      girl(c, hx, hy, hr, { hair: sp.hair, eye: sp.iris, skin, wink: o.wink });
      line(c, skin, 0.036, bx - bw * 0.7, by - bh * 0.5, ...o.arm);
      return S;
    };
    const A = {};

    // ---- the monster: Neptune in a rage, beard like surf, trident full of lightning
    A.faneptune = (c, sp) => {
      const skin = '#f2a688';
      const S = through([[-0.13, 0.1, 0.125], [-0.03, 0.2, 0.128], [0.14, 0.255, 0.108], [0.32, 0.2, 0.08], [0.44, 0.06, 0.056], [0.49, -0.08, 0.034]], 120);
      const e = S[S.length - 1];
      lamp(c, -0.1, -0.05, 0.62, '#5ab8ff');
      // the squall behind him: two curling waves
      if (!flat()) {
        [[0.3, 0.02, 1, 0.5], [-0.38, 0.12, -1, 0.42]].forEach(([x, y, d, z]) => put(c, x, y, 0, z, () => {
          c.scale(d, 1);
          c.globalAlpha = 0.5;
          blob(c, grad(c, 0, -0.5, 0, 0.5, '#d8f8ff', '#4ab0e8', '#2a5ac0'), -0.5, 0.5, -0.36, 0.0, 0.0, -0.42, 0.42, -0.42, 0.62, -0.12, 0.4, -0.02, 0.3, -0.18, 0.12, -0.1, 0.16, 0.24, 0.5, 0.5);
          c.globalAlpha = 1;
        }));
      }
      // fluke, wide and torn like a storm flag
      [-0.72, 0.5].forEach((d, i) => fan(c, e.x, e.y + 0.02, Math.atan2(e.ty, e.tx) + d - 0.42, Math.atan2(e.ty, e.tx) + d + 0.42, 0.26, sp.fin, { n: 6, tip: sp.tip, notch: 0.2, ta: 1 }));
      ridge(c, S, 0.2, 0.86, u => 0.075 * Math.sin(Math.PI * (0.12 + u * 0.8)), sp.fin, { rays: 9, tip: sp.tip, cut: 0.3 });
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.05, t1: 0.97, rows: 8, a: 0.6, lit: 0.8, fill: sp.tip });
      shine(c, S, 0.45, 0.06, 0.9);
      // far arm: a fist raised at whoever took his fish
      const limb = (pts, w, q) => {
        const L = through(pts.map(([x, y, k]) => [x, y, w * k]), 40);
        flesh(c, L, { top: shade(q, 0.82), body: q, belly: shade(q, 1.16) });
      };
      limb([[-0.03, -0.02, 1.25], [0.11, 0.045, 1.15], [0.2, -0.03, 0.95], [0.19, -0.13, 0.8]], 0.046, shade(skin, 0.94));
      line(c, '#ffd23a', 0.03, 0.155, -0.085, 0.19, -0.078, 0.226, -0.09);
      dot(c, 0.19, -0.165, 0.052, 0.048, skin);
      [-0.028, -0.004, 0.02].forEach(d => line(c, shade(skin, 0.7), 0.007, 0.188 + d, -0.206, 0.182 + d, -0.186, 0.186 + d, -0.166));
      // chest, a round belly and a golden belt
      blob(c, rad(c, -0.2, -0.02, 0.24, shade(skin, 1.2), skin, shade(skin, 0.84)), -0.31, -0.07, -0.18, -0.1, -0.03, -0.075, 0.015, 0.02, 0.0, 0.13, -0.11, 0.19, -0.25, 0.15, -0.315, 0.04);
      line(c, '#c8861a', 0.044, -0.275, 0.115, -0.13, 0.215, 0.012, 0.115);
      line(c, '#ffd84a', 0.028, -0.275, 0.112, -0.13, 0.21, 0.012, 0.112);
      gem(c, -0.135, 0.163, 0.034, '#ff4a6a');
      // trident
      const T = [-0.5, 0.345, -0.46, -0.2];
      line(c, '#a86a12', 0.034, T[0], T[1], (T[0] + T[2]) / 2, 0.07, T[2], T[3]);
      line(c, '#ffd84a', 0.02, T[0] - 0.003, T[1], (T[0] + T[2]) / 2 - 0.003, 0.07, T[2] - 0.003, T[3]);
      lamp(c, T[2], -0.28, 0.24, '#8af0ff');
      put(c, T[2], T[3], 0.073, 1, () => {
        [['#a86a12', 0], ['#ffd84a', 0.007]].forEach(([q, k]) => {
          const w = 0.034 - k * 1.9;
          line(c, q, w, -0.1, -0.1, -0.1, 0.0, 0, 0.0, 0.1, 0.0, 0.1, -0.1);
          line(c, q, w, 0, 0.0, 0, -0.06, 0, -0.12);
          [[-0.1, -0.1], [0, -0.125], [0.1, -0.1]].forEach(([x, y]) => poly(c, q, x - 0.034 + k, y + 0.012 - k * 0.5, x, y - 0.07 + k * 1.6, x + 0.034 - k, y + 0.012 - k * 0.5));
        });
        gem(c, 0, 0.004, 0.028, '#3ae0f0');
      });
      if (!flat()) {
        [[-0.54, -0.25, -0.62, -0.17, -0.6, -0.1, -0.7, -0.02], [-0.4, -0.24, -0.35, -0.3, -0.37, -0.34, -0.31, -0.38], [-0.55, -0.3, -0.62, -0.33, -0.65, -0.3, -0.73, -0.34]].forEach(p => {
          const L = (q, w) => {
            c.strokeStyle = q;
            c.lineWidth = w;
            c.beginPath();
            for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
            c.stroke();
          };
          L('rgba(120,230,255,.6)', 0.024);
          L('#ffffff', 0.009);
        });
      }
      // near arm on the shaft
      limb([[-0.27, -0.03, 1.35], [-0.36, 0.07, 1.2], [-0.42, 0.075, 1], [-0.475, 0.055, 0.85]], 0.05, skin);
      line(c, '#ffd23a', 0.03, -0.41, 0.032, -0.4, 0.075, -0.415, 0.118);
      dot(c, -0.485, 0.05, 0.052, 0.05, skin);
      [-0.024, 0.002, 0.028].forEach(d => line(c, shade(skin, 0.7), 0.007, -0.53, 0.045 + d, -0.512, 0.043 + d, -0.492, 0.047 + d));

      // hair streaming back
      [[-0.5, 0.36, 0], [-0.18, 0.4, 1.6], [0.12, 0.36, 3], [0.42, 0.28, 4.4]].forEach(([a, l, ph], i) => veil(c, -0.13, -0.2 + i * 0.03, a, l, 0.08, i % 2 ? sp.hair : shade(sp.hair, 0.86), { ph, tip: sp.hair2, a: 1, end: 0.55, lines: 3, amp: 0.1 }));
      dot(c, -0.145, -0.185, 0.145, 0.135, sp.hair);
      dot(c, -0.185, -0.165, 0.122, 0.112, rad(c, -0.22, -0.2, 0.18, shade(skin, 1.18), skin, '#e07a68'));
      fan(c, -0.052, -0.165, -0.75, 0.55, 0.1, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
      // the beard: locks of surf that curl at the tips
      const lock = (x, y, a, l, w, q) => put(c, x, y, a, 1, () => {
        blob(c, grad(c, 0, 0, l, 0, sp.hair, q), 0, -w, l * 0.5, -w * 0.95, l * 0.88, -w * 0.5, l, -w * 1.1, l * 1.04, w * 0.1, l * 0.8, w * 0.75, l * 0.4, w, 0, w);
        line(c, 'rgba(60,130,190,.35)', 0.007, l * 0.12, 0, l * 0.5, w * 0.15, l * 0.86, 0);
      });
      [[-0.09, -0.11, 1.15, 0.2, 0.042], [-0.29, -0.1, 2.05, 0.2, 0.042], [-0.12, -0.085, 1.35, 0.25, 0.046], [-0.26, -0.08, 1.85, 0.25, 0.046], [-0.19, -0.075, 1.6, 0.285, 0.052]].forEach(([x, y, a, l, w], i) => lock(x, y, a, l, w, i % 2 ? sp.hair2 : shade(sp.hair2, 1.15)));
      dot(c, -0.19, -0.082, 0.112, 0.05, sp.hair);
      // a shouting mouth, moustache over it
      dot(c, -0.2, -0.068, 0.046, 0.034, '#5a1430');
      dot(c, -0.2, -0.05, 0.028, 0.014, '#ff7a8a');
      poly(c, '#ffffff', -0.236, -0.094, -0.164, -0.094, -0.17, -0.082, -0.23, -0.082);
      [-1, 1].forEach(d => put(c, -0.2, -0.108, d > 0 ? 0.32 : Math.PI - 0.32, 1, () => {
        c.scale(1, d);
        blob(c, grad(c, 0, 0, 0.17, 0, '#ffffff', sp.hair2), 0, -0.024, 0.07, -0.036, 0.135, -0.012, 0.175, -0.04, 0.165, 0.014, 0.1, 0.03, 0.0, 0.022);
      }));
      dot(c, -0.212, -0.13, 0.034, 0.028, '#f28a78');
      dot(c, -0.222, -0.139, 0.011, 0.008, 'rgba(255,255,255,.6)');
      [-0.285, -0.095].forEach(x => dot(c, x, -0.13, 0.026, 0.015, 'rgba(230,50,60,.5)'));
      // eyes ablaze under storm-cloud brows
      [[-0.256, 1], [-0.148, -1]].forEach(([x, d]) => {
        dot(c, x, -0.18, 0.029, 0.027, '#ffffff');
        dot(c, x - 0.004, -0.176, 0.019, 0.021, sp.eye);
        dot(c, x - 0.004, -0.176, 0.009, 0.013, '#0a1a3a');
        dot(c, x - 0.011, -0.184, 0.006, 0.006, '#ffffff');
        put(c, x, -0.21, d * 0.42, 1, () => blob(c, grad(c, 0, -0.03, 0, 0.02, '#ffffff', '#6aa8dc'), -0.062, -0.012, -0.03, -0.038, 0.03, -0.028, 0.064, 0.01, 0.02, 0.02, -0.038, 0.016));
      });
      // the crown: gold points like coral, a pearl on each
      const cr = [[-0.29, -0.245], [-0.325, -0.335], [-0.262, -0.29], [-0.235, -0.372], [-0.185, -0.3], [-0.14, -0.385], [-0.11, -0.295], [-0.052, -0.35], [-0.052, -0.245]];
      c.fillStyle = grad(c, -0.32, 0, -0.04, 0, '#fff2a0', '#ffc82a', '#c8801a');
      c.beginPath();
      cr.forEach(p => c.lineTo(...p));
      c.quadraticCurveTo(-0.17, -0.215, -0.29, -0.245);
      c.fill();
      line(c, '#b06a10', 0.01, -0.286, -0.256, -0.17, -0.226, -0.056, -0.256);
      [1, 3, 5, 7].forEach(i => gem(c, cr[i][0], cr[i][1], 0.016, '#f4f0ff'));
      [[-0.235, '#3ad0e8'], [-0.17, '#ff4a7a'], [-0.105, '#3ad0e8']].forEach(([x, q]) => gem(c, x, -0.262, 0.0165, q));
      // spray
      [[-0.62, 0.2], [-0.56, 0.28], [0.1, -0.3], [0.3, -0.26], [0.62, 0.16], [-0.34, 0.3], [0.56, 0.26]].forEach(([x, y], i) => gem(c, x, y, 0.013 + (i % 3) * 0.006, '#a8ecff'));
    };

    // ---- the princess of the merfolk, on a scallop
    A.faprincess = (c, sp) => {
      lamp(c, -0.1, 0, 0.5, '#ffb8e8');
      for (let i = 0; i < 9; i++) put(c, -0.1, 0.23, -Math.PI * (0.06 + i * 0.11), 1, () => {
        const l = 0.36 + Math.sin((i / 8) * Math.PI) * 0.12;
        blob(c, grad(c, 0, 0, l, 0, '#e88ac8', '#ffc8e8', '#fff4fc'), 0, -0.03, l * 0.6, -0.082, l, -0.05, l, 0.05, l * 0.6, 0.082, 0, 0.03);
        line(c, 'rgba(210,100,180,.4)', 0.007, 0.05, 0, l * 0.5, 0, l * 0.94, 0);
      });
      mermaid(c, sp, {
        tail: [[-0.12, 0.12, 0.066], [-0.02, 0.2, 0.084], [0.16, 0.235, 0.078], [0.34, 0.17, 0.056], [0.46, 0.04, 0.034], [0.5, -0.05, 0.022]],
        fluke: 0.25, head: [-0.17, -0.165, 0.118], body: [-0.14, 0.04, 0.064, 0.088], arm: [-0.26, 0.08, -0.31, -0.01], arm2: [0.02, 0.06, 0.05, 0.12],
        locks: [[0.1, 0.4, 0], [0.45, 0.46, 1.5], [0.85, 0.42, 3], [1.25, 0.34, 4.2]],
      });
      // coral crown, a pearl held up
      [[-0.255, -0.4], [-0.205, -0.15], [-0.15, 0.0], [-0.095, 0.2], [-0.045, 0.45]].forEach(([x, a], i) => put(c, x, -0.285 - Math.sin((i / 4) * Math.PI) * 0.03, a, 1, () => {
        line(c, '#ff7a6a', 0.018, 0, 0.012, 0, -0.02, 0, -0.05);
        line(c, '#ff7a6a', 0.012, 0, -0.02, 0.014, -0.026, 0.02, -0.044);
        gem(c, 0, -0.056, 0.012, '#ffffff');
      }));
      lamp(c, -0.33, -0.05, 0.16, '#fff0c8');
      dot(c, -0.33, -0.05, 0.045, 0.045, rad(c, -0.345, -0.066, 0.07, '#ffffff', '#fff0fc', '#d0b8f0'));
      star(c, -0.03, -0.24, 0.036, '#ffd84a', 0.3);
      sparks(c, [[-0.5, -0.24, 0.04], [0.32, -0.26, 0.036], [0.62, 0.2, 0.034], [-0.52, 0.2, 0.03]], sp.aura);
    };
    // ---- a merchild hugging a starfish
    A.fabetien = (c, sp) => {
      mermaid(c, sp, {
        tail: [[-0.1, 0.13, 0.085], [0.02, 0.18, 0.1], [0.2, 0.17, 0.082], [0.36, 0.06, 0.05], [0.42, -0.05, 0.028]],
        fluke: 0.23, head: [-0.17, -0.12, 0.155], body: [-0.13, 0.09, 0.075, 0.075], arm: [-0.24, 0.14, -0.27, 0.13], arm2: [-0.02, 0.14, -0.14, 0.15], wink: 1,
        locks: [[0.35, 0.28, 0], [0.8, 0.27, 2]],
      });
      star(c, -0.25, 0.135, 0.1, '#ff9a3a', -0.2);
      star(c, -0.25, 0.135, 0.076, '#ffc46a', -0.2);
      [-0.275, -0.227].forEach(x => dot(c, x, 0.125, 0.0085, 0.011, '#4a2030'));
      line(c, '#a8402a', 0.007, -0.264, 0.146, -0.252, 0.158, -0.24, 0.146);
      line(c, '#ffdcc6', 0.036, -0.19, 0.07, -0.13, 0.13, -0.19, 0.165);
      put(c, -0.02, -0.25, 0.4, 1, () => {
        [-1, 1].forEach(d => blob(c, sp.shell, 0, 0, d * 0.05, -0.04, d * 0.085, -0.01, d * 0.05, 0.035));
        gem(c, 0, 0, 0.018, '#fff0a8');
      });
    };
    // ---- fairies among the fish: a round fish with butterfly wings; wand and hat as sp says
    A.fafairy = (c, sp) => {
      wings(c, 0.07, -0.09, 0.4, sp.wing, sp.wing2, 0.25);
      PAINT.puff(c, { ...sp, wear: 'x' });
      wings(c, 0.1, -0.02, 0.3, shade(sp.wing, 1.08), sp.wing2, 0.55);
      [-1, 1].forEach(d => {
        line(c, sp.top, 0.011, -0.1 + d * 0.05, -0.24, -0.12 + d * 0.08, -0.32, -0.15 + d * 0.1, -0.335);
        gem(c, -0.15 + d * 0.1, -0.338, 0.021, sp.wing2);
      });
      if (sp.hood) {
        // the godmother's hood, a bow under the chin, her wand
        blob(c, grad(c, -0.2, -0.34, 0.2, 0, shade(sp.hood, 1.2), sp.hood), -0.27, -0.13, -0.16, -0.27, 0.0, -0.325, 0.17, -0.27, 0.27, -0.1, 0.2, 0.14, 0.13, 0.06, 0.1, -0.1, -0.03, -0.2, -0.17, -0.17);
        line(c, '#ffffff', 0.018, -0.26, -0.13, -0.02, -0.3, 0.12, -0.05);
        [-1, 1].forEach(d => blob(c, '#ff7ab8', -0.05, 0.23, -0.05 + d * 0.07, 0.185, -0.05 + d * 0.105, 0.235, -0.05 + d * 0.06, 0.28));
        gem(c, -0.05, 0.232, 0.021, '#ffe06a');
      }
      if (sp.wand) wand(c, -0.24, 0.17, -0.45, -0.1);
      sparks(c, [[-0.42, -0.26, 0.04], [0.44, 0.22, 0.036], [-0.4, 0.26, 0.028]], sp.wing2);
    };
    // ---- Titania: a fairy queen with a fishtail and great wings
    A.fatitania = (c, sp) => {
      lamp(c, 0, 0, 0.55, '#c8a0ff');
      wings(c, -0.06, 0.0, 0.62, sp.wing, sp.wing2, 0.5);
      wings(c, -0.09, 0.02, 0.44, shade(sp.wing, 1.12), sp.wing2, 1.05);
      mermaid(c, sp, {
        tail: [[-0.13, 0.12, 0.062], [-0.03, 0.2, 0.075], [0.14, 0.25, 0.066], [0.32, 0.24, 0.046], [0.46, 0.16, 0.026]],
        fluke: 0.24, head: [-0.19, -0.135, 0.112], body: [-0.15, 0.05, 0.06, 0.086], arm: [-0.28, 0.08, -0.34, 0.03], arm2: [0.02, 0.05, 0.0, 0.12],
        locks: [[0.5, 0.32, 0], [0.95, 0.34, 1.6], [1.3, 0.3, 3]],
      });
      // a crown of flowers
      for (let i = 0; i < 7; i++) {
        const a = Math.PI * (1.08 + i * 0.13);
        const [x, y] = [-0.172 + Math.cos(a) * 0.13, -0.16 + Math.sin(a) * 0.125];
        for (let k = 0; k < 5; k++) dot(c, x + Math.cos(k * 1.257) * 0.018, y + Math.sin(k * 1.257) * 0.018, 0.014, 0.014, ['#ffffff', '#ff9ad0', '#ffe48a'][i % 3]);
        dot(c, x, y, 0.01, 0.01, '#ffb02a');
      }
      wand(c, -0.32, 0.1, -0.47, -0.15, '#d8a8ff');
      sparks(c, [[-0.56, 0.14, 0.036], [0.58, -0.3, 0.036], [-0.42, 0.3, 0.03]], sp.aura);
    };
    // ---- a sea unicorn: a seahorse with a horn, a rainbow mane and a curled tail; no legs
    A.faunicorn = (c, sp) => {
      const cols = ['#ff8ab8', '#ffb87a', '#ffe07a', '#8ae8b8', '#8ac8ff', '#c89aff'];
      lamp(c, 0, 0, 0.5, '#ffd0f4');
      const S = through([[-0.03, -0.16, 0.068], [0.055, -0.07, 0.092], [0.06, 0.05, 0.118], [0.015, 0.165, 0.086], [0.02, 0.265, 0.056], [-0.04, 0.335, 0.041], [-0.125, 0.325, 0.032], [-0.155, 0.255, 0.024], [-0.105, 0.215, 0.017], [-0.07, 0.25, 0.011]], 150);
      // a fin like a wing in the middle of the back
      [[-0.75, 0.3, 0.1], [-0.3, 0.34, 0.11], [0.15, 0.29, 0.1], [0.55, 0.2, 0.075]].forEach(([a, l, w], i) => put(c, 0.1, 0.05 + i * 0.012, a, 1, () => {
        blob(c, grad(c, 0, 0, l, 0, sp.fin, sp.tip, '#ffffff'), 0, -w * 0.3, l * 0.5, -w * 0.62, l * 0.92, -w * 0.4, l, 0.01, l * 0.8, w * 0.42, l * 0.3, w * 0.4);
        [-0.22, 0.08].forEach(k => line(c, 'rgba(255,255,255,.75)', 0.006, 0.03, 0, l * 0.5, w * k, l * 0.9, w * k));
      }));
      // the mane, from the crown down the neck
      cols.forEach((q, i) => veil(c, -0.02 + i * 0.02, -0.265 + i * 0.034, -0.42 + i * 0.17, 0.4 - i * 0.025, 0.058, q, { ph: i * 0.8, tip: shade(q, 1.35), a: 1, end: 0.55, lines: 2, amp: 0.11 }));
      flesh(c, S, sp);
      // the rings of a seahorse, soft, and a pale plated belly
      for (let i = 0; i < 17; i++) {
        const p = at(S, 0.13 + i * 0.048);
        line(c, rgba(sp.scales, 0.42), 0.007, ...off(p, 0.86), p.x - p.tx * p.w * 0.1, p.y + p.w * 0.16, ...off(p, -0.94));
      }
      shine(c, S, 0.45, 0.1, 0.72);
      for (let i = 0; i < 5; i++) star(c, ...off(at(S, 0.2 + i * 0.075), 0.3 - (i % 2) * 0.6), 0.015 - (i % 2) * 0.003, ['#ffb0d8', '#ffd88a', '#a8d8ff'][i % 3], i);
      // little breast fin
      put(c, -0.0, 0.05, 2.5, 1, () => blob(c, grad(c, 0, 0, 0.14, 0, sp.fin, sp.tip), 0, -0.02, 0.07, -0.048, 0.14, -0.02, 0.13, 0.025, 0.06, 0.036, 0, 0.018));
      // head: round and young, a short muzzle
      put(c, -0.035, -0.255, 0.3, 1, () => {
        blob(c, sp.top, -0.034, 0.03, -0.012, -0.05, 0.008, -0.085, 0.032, -0.03, 0.034, 0.035);
        blob(c, '#ffc4dc', -0.014, 0.02, -0.002, -0.035, 0.008, -0.056, 0.018, -0.02, 0.016, 0.02);
      });
      blob(c, rad(c, -0.14, -0.235, 0.25, '#ffffff', sp.body, sp.top), 0.03, -0.2, -0.015, -0.282, -0.105, -0.292, -0.18, -0.24, -0.25, -0.196, -0.292, -0.15, -0.28, -0.1, -0.225, -0.085, -0.15, -0.092, -0.06, -0.075, 0.02, -0.11);
      dot(c, -0.258, -0.133, 0.04, 0.037, '#ffd8e6');
      dot(c, -0.27, -0.146, 0.0065, 0.0085, '#c8709a');
      line(c, '#c8709a', 0.0075, -0.272, -0.118, -0.248, -0.102, -0.222, -0.116);
      dot(c, -0.118, -0.182, 0.034, 0.045, '#3a1c4e');
      dot(c, -0.118, -0.168, 0.025, 0.027, '#9a6af4');
      dot(c, -0.13, -0.2, 0.014, 0.016, '#ffffff');
      dot(c, -0.107, -0.163, 0.007, 0.008, 'rgba(255,255,255,.9)');
      line(c, '#3a1c4e', 0.01, -0.154, -0.205, -0.128, -0.24, -0.084, -0.214);
      line(c, '#3a1c4e', 0.008, -0.084, -0.214, -0.076, -0.217, -0.068, -0.23);
      dot(c, -0.105, -0.117, 0.03, 0.017, 'rgba(255,110,160,.45)');
      // horn
      lamp(c, -0.2, -0.34, 0.13, '#ffe8a0');
      c.fillStyle = grad(c, -0.13, -0.27, -0.235, -0.395, '#ffc23a', '#fff8d0');
      c.beginPath();
      [[-0.163, -0.253], [-0.24, -0.396], [-0.108, -0.288]].forEach(p => c.lineTo(...p));
      c.fill();
      [0.22, 0.45, 0.68].forEach(u => line(c, '#e8962a', 0.006, -0.163 - 0.077 * u, -0.253 - 0.143 * u, -0.14 - 0.095 * u, -0.262 - 0.13 * u, -0.108 - 0.132 * u, -0.288 - 0.108 * u));
      // forelock
      [0, 2, 4].forEach((k, i) => veil(c, -0.07 + i * 0.028, -0.283 + i * 0.008, 2.35 - i * 0.55, 0.115, 0.03, cols[k], { ph: i, tip: shade(cols[k], 1.3), a: 1, end: 0.4, lines: 0, amp: 0.05 }));
      sparks(c, [[-0.42, -0.24, 0.04], [-0.36, 0.14, 0.034], [0.46, 0.24, 0.036], [0.5, -0.3, 0.03]], sp.aura);
    };
    // ---- the cloud whale with the shell palace on its back
    A.facloudwhale = (c, sp) => {
      lamp(c, 0, 0.05, 0.6, '#ffd8f4');
      const T = [['#a88aff', -0.13, 0.13, 0.055], ['#6ad0e8', 0.12, 0.12, 0.055], ['#ff8ac4', -0.005, 0.18, 0.075]];
      T.forEach(([q, x, hh, w]) => {
        c.fillStyle = grad(c, x - w / 2, 0, x + w / 2, 0, '#ffffff', '#ffe8f4', '#d8b4e4');
        c.fillRect(x - w / 2, -0.12 - hh * 0.5, w, hh);
        poly(c, grad(c, x - w * 0.6, 0, x + w * 0.6, 0, shade(q, 1.3), q), x - w * 0.68, -0.12 - hh * 0.5, x, -0.12 - hh * 0.5 - w * 1.8, x + w * 0.68, -0.12 - hh * 0.5);
        dot(c, x, -0.09 - hh * 0.5, w * 0.15, w * 0.24, '#8a5ac0');
        gem(c, x, -0.12 - hh * 0.5 - w * 1.8, 0.011, '#ffe06a');
      });
      // flukes of cloud
      [[0.5, -0.05, 0.075], [0.58, -0.12, 0.07], [0.46, -0.13, 0.055], [0.66, -0.07, 0.055], [0.42, 0.02, 0.07]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.8, shade(sp.body, 0.97)));
      blob(c, grad(c, 0, -0.16, 0, 0.3, '#ffffff', sp.body, sp.belly), -0.5, 0.08, -0.44, -0.06, -0.24, -0.12, 0.05, -0.12, 0.28, -0.07, 0.46, -0.02, 0.42, 0.08, 0.24, 0.2, 0.0, 0.29, -0.28, 0.27, -0.46, 0.19);
      [[-0.36, -0.08, 0.07], [-0.23, -0.12, 0.08], [-0.08, -0.115, 0.075], [0.07, -0.12, 0.08], [0.21, -0.08, 0.07]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.72, '#ffffff'));
      [[-0.3, 0.245, 0.07], [-0.16, 0.275, 0.075], [0.0, 0.265, 0.075], [0.15, 0.22, 0.065]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.6, sp.belly));
      [0, 1, 2].forEach(i => line(c, 'rgba(190,130,220,.45)', 0.009, -0.42 + i * 0.03, 0.17 + i * 0.03, -0.24, 0.22 + i * 0.028, -0.07 + i * 0.02, 0.2 + i * 0.03));
      blob(c, grad(c, -0.1, 0.1, 0.1, 0.36, sp.fin, sp.tip), -0.1, 0.13, 0.03, 0.15, 0.12, 0.27, 0.1, 0.36, 0.0, 0.32, -0.09, 0.23);
      // a sleepy smile
      line(c, '#7a4a9a', 0.013, -0.355, 0.05, -0.32, 0.085, -0.28, 0.05);
      line(c, '#b05a9a', 0.01, -0.48, 0.12, -0.41, 0.165, -0.34, 0.135);
      dot(c, -0.3, 0.12, 0.045, 0.024, 'rgba(255,120,170,.45)');
      sparks(c, [[-0.56, -0.16, 0.042], [0.36, -0.28, 0.036], [0.6, 0.18, 0.036], [-0.42, -0.3, 0.03]], sp.aura);
    };
    // ---- the small folk of the cove
    const heartTail = (c, x, y, s, col, tip) => [-0.5, 0.5].forEach(d => put(c, x, y, d, s, () => blob(c, grad(c, 0, 0, 0.24, 0, col, tip), 0, 0, 0.09, -0.09, 0.22, -0.07, 0.24, 0.02, 0.12, 0.075)));
    const sideFin = (c, x, y, col, tip) => put(c, x, y, 0.5, 1, () => blob(c, grad(c, 0, 0, 0.12, 0, col, tip), 0, -0.02, 0.06, -0.045, 0.12, -0.01, 0.07, 0.045, 0, 0.025));
    A.fabubble = (c, sp) => {
      heartTail(c, 0.24, 0, 1, sp.fin, sp.tip);
      dot(c, 0, 0, 0.29, 0.29, rad(c, -0.08, -0.1, 0.36, '#ffffff', sp.belly, sp.body, sp.top));
      ['#ff9ad8', '#ffe08a', '#8af0d8', '#8ab8ff'].forEach((q, i) => {
        c.strokeStyle = rgba(q, 0.8);
        c.lineWidth = 0.02;
        c.beginPath();
        c.arc(0, 0, 0.265 - i * 0.022, 0.1 + i * 0.12, 1.75 - i * 0.12);
        c.stroke();
      });
      put(c, -0.12, -0.17, -0.6, 1, () => dot(c, 0, 0, 0.085, 0.035, 'rgba(255,255,255,.9)'));
      h.face(c, 'happy', -0.09, 0.01, 1);
      sideFin(c, 0.09, 0.07, sp.fin, sp.tip);
      [[-0.38, -0.14, 0.045], [-0.44, 0.08, 0.028], [0.3, -0.25, 0.05], [0.44, -0.2, 0.026], [-0.3, -0.29, 0.024]].forEach(([x, y, r]) => {
        dot(c, x, y, r, r, sp.belly);
        dot(c, x - r * 0.3, y - r * 0.3, r * 0.3, r * 0.3, '#ffffff');
      });
    };
    A.fagummy = (c, sp) => {
      // a gummy bear's ears, a sugared see-through body
      [[-0.21, -0.2], [0.04, -0.24]].forEach(([x, y]) => {
        dot(c, x, y, 0.075, 0.075, sp.top);
        dot(c, x, y, 0.04, 0.04, sp.belly);
      });
      PAINT.puff(c, { ...sp, wear: 'x' });
      for (let i = 0; i < 26; i++) dot(c, -0.04 + ((i * 37) % 29) / 100, -0.2 + ((i * 53) % 40) / 100, 0.008, 0.008, 'rgba(255,255,255,.75)');
      dot(c, -0.12, 0.16, 0.12, 0.07, 'rgba(255,255,255,.35)');
    };
    A.fabutton = (c, sp) => {
      heartTail(c, 0.25, 0, 1, sp.fin, sp.tip);
      dot(c, 0, 0, 0.3, 0.3, sp.top);
      dot(c, -0.008, -0.01, 0.285, 0.285, rad(c, -0.1, -0.12, 0.42, shade(sp.body, 1.3), sp.body, sp.top));
      c.strokeStyle = rgba('#ffffff', 0.55);
      c.lineWidth = 0.014;
      c.beginPath();
      c.arc(0, 0, 0.235, 0, TAU);
      c.stroke();
      // the four holes and a cross of thread
      [[0.09, -0.12], [0.18, -0.06], [0.05, -0.04], [0.14, 0.02]].forEach(([x, y]) => dot(c, x, y, 0.026, 0.026, shade(sp.top, 0.6)));
      line(c, sp.tip, 0.018, 0.09, -0.12, 0.115, -0.05, 0.14, 0.02);
      line(c, sp.tip, 0.018, 0.18, -0.06, 0.115, -0.05, 0.05, -0.04);
      line(c, sp.tip, 0.014, 0.14, 0.02, 0.3, 0.12, 0.24, 0.24, 0.18, 0.34, 0.3, 0.34);
      h.face(c, 'smile', -0.11, 0.06, 0.95);
    };
    A.fadew = (c, sp) => {
      heartTail(c, 0.2, 0.08, 1, sp.fin, sp.tip);
      // a clover leaf carries the drop
      [-2.3, -1.57, -0.84].forEach(a => put(c, 0.0, -0.25, a, 1, () => blob(c, grad(c, 0, 0, 0.13, 0, '#3aa85a', '#a8f08a'), 0, 0, 0.06, -0.055, 0.12, -0.045, 0.105, 0, 0.12, 0.045, 0.06, 0.055)));
      blob(c, rad(c, -0.08, -0.02, 0.36, '#ffffff', sp.belly, sp.body, sp.top), 0, -0.32, 0.09, -0.16, 0.23, 0.02, 0.22, 0.2, 0.0, 0.3, -0.22, 0.2, -0.23, 0.02, -0.09, -0.16);
      put(c, -0.13, -0.04, 0.4, 1, () => dot(c, 0, 0, 0.028, 0.07, 'rgba(255,255,255,.9)'));
      dot(c, 0.1, 0.2, 0.07, 0.035, 'rgba(255,255,255,.4)');
      h.face(c, 'happy', -0.06, 0.1, 0.95);
      sideFin(c, 0.1, 0.13, sp.fin, sp.tip);
    };
    A.fablush = (c, sp) => {
      PAINT.puff(c, { ...sp, face: 'none' });
      h.face(c, 'smile', -0.111, 0.0, 1.12, sp.iris);
      [-0.28, 0.06].forEach(x => {
        dot(c, x, 0.085, 0.07, 0.048, 'rgba(255,70,120,.55)');
        [-0.022, 0.006, 0.034].forEach(d => line(c, '#ff4a80', 0.008, x + d + 0.01, 0.066, x + d, 0.085, x + d - 0.01, 0.102));
      });
      // a heart floats up
      [[-0.36, -0.22, 0.05], [0.34, -0.26, 0.036]].forEach(([x, y, r]) => blob(c, '#ff5a92', x, y - r * 0.5, x + r * 0.6, y - r, x + r * 1.05, y - r * 0.3, x, y + r, x - r * 1.05, y - r * 0.3, x - r * 0.6, y - r));
    };
    A.facandy = (c, sp) => {
      // cotton candy on its stick
      line(c, '#d8a060', 0.034, 0.02, 0.1, 0.06, 0.26, 0.09, 0.39);
      line(c, '#fff0d8', 0.016, 0.015, 0.1, 0.055, 0.26, 0.085, 0.39);
      heartTail(c, 0.26, -0.03, 1, sp.fin, sp.tip);
      const P = [[-0.18, 0.08, 0.13], [0.16, 0.08, 0.13], [0, 0.13, 0.14], [-0.22, -0.08, 0.13], [0.2, -0.08, 0.13], [-0.12, -0.21, 0.12], [0.11, -0.21, 0.12], [0, -0.27, 0.09], [0, -0.04, 0.23]];
      P.forEach(([x, y, r]) => dot(c, x, y, r, r, sp.top));
      P.forEach(([x, y, r], i) => dot(c, x - 0.01, y - 0.014, r * 0.92, r * 0.9, i % 3 === 1 ? sp.belly : sp.body));
      [[-0.12, -0.18, 0.07], [0.14, -0.1, 0.075], [0.08, 0.13, 0.07]].forEach(([x, y, r], i) => {
        c.strokeStyle = 'rgba(255,255,255,.7)';
        c.lineWidth = 0.012;
        c.beginPath();
        c.arc(x, y, r, i * 2, i * 2 + 3.6);
        c.stroke();
      });
      h.face(c, 'happy', -0.09, 0.0, 1);
    };
    A.faribbon = (c, sp) => {
      // a bow: two loops for fins, streamers for a tail
      [[-0.15, 0.42, 0], [0.32, 0.4, 2]].forEach(([a, l, ph]) => veil(c, 0.1, 0.03, a, l, 0.065, sp.fin, { ph, tip: sp.tip, a: 1, end: 0.9, lines: 2, amp: 0.13 }));
      [-1, 1].forEach(d => put(c, 0.03, d * 0.05, d * 1.0, 1, () => {
        c.scale(1, d);
        blob(c, grad(c, 0, 0, 0.36, 0, sp.top, sp.body, sp.tip), 0, -0.05, 0.16, -0.15, 0.34, -0.12, 0.36, 0.03, 0.2, 0.09, 0, 0.05);
        blob(c, rgba(sp.top, 0.55), 0.1, -0.04, 0.2, -0.09, 0.29, -0.06, 0.28, 0.01, 0.18, 0.04);
      }));
      dot(c, -0.1, 0, 0.215, 0.195, rad(c, -0.16, -0.08, 0.3, '#ffffff', sp.belly, sp.body));
      h.face(c, 'smile', -0.15, -0.01, 0.95, sp.iris);
      [[0.04, -0.08], [0.06, 0.02], [0.03, 0.1]].forEach(([x, y]) => gem(c, x, y, 0.016, '#fff4d8'));
    };
    A.fastar = (c, sp) => {
      // a starfish asleep under a nightcap
      const P = [];
      for (let i = 0; i < 10; i++) {
        const a = -TAU / 4 + (i * TAU) / 10;
        const r = i % 2 ? 0.2 : 0.36;
        P.push(Math.cos(a) * r, 0.03 + Math.sin(a) * r);
      }
      const G = k => P.map((v, i) => (i % 2 ? 0.03 + (v - 0.03) * k : v * k));
      blob(c, sp.top, ...P);
      blob(c, rad(c, -0.05, -0.05, 0.36, sp.belly, sp.body, sp.body), ...G(0.92));
      for (let i = 0; i < 5; i++) for (let j = 1; j < 4; j++) {
        const a = -TAU / 4 + (i * TAU) / 5;
        dot(c, Math.cos(a) * (0.15 + j * 0.042), 0.03 + Math.sin(a) * (0.15 + j * 0.042), 0.013 - j * 0.0018, 0.013 - j * 0.0018, 'rgba(255,255,255,.75)');
      }
      h.face(c, 'sleepy', 0, 0.05, 0.95);
      blob(c, grad(c, -0.1, 0, 0.3, 0, sp.fin, shade(sp.fin, 0.8)), -0.13, -0.15, -0.07, -0.29, 0.05, -0.36, 0.22, -0.3, 0.29, -0.16, 0.2, -0.2, 0.12, -0.14);
      line(c, '#ffffff', 0.045, -0.14, -0.14, 0.0, -0.18, 0.13, -0.12);
      dot(c, 0.295, -0.135, 0.04, 0.04, '#ffffff');
      star(c, 0.06, -0.26, 0.03, '#ffe48a');
      [[0.34, -0.27, 0.05], [0.42, -0.36, 0.034]].forEach(([x, y, s]) => {
        c.strokeStyle = '#e8e0ff';
        c.lineWidth = s * 0.3;
        c.beginPath();
        [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]].forEach(([a, b]) => c.lineTo(x + a * s, y + b * s));
        c.stroke();
      });
    };
    A.facrab = (c, sp) => {
      // claws up like a cheer, tiny feet hidden under the shell
      [-1, 1].forEach(d => {
        [0.12, 0.2, 0.27].forEach((x, i) => dot(c, d * x, 0.2 - i * 0.035, 0.045, 0.034, sp.top));
        line(c, sp.top, 0.05, d * 0.24, 0.02, d * 0.38, 0.0, d * 0.37, -0.12);
        put(c, d * 0.38, -0.2, d * 0.35, 1, () => {
          dot(c, 0, 0, 0.1, 0.115, sp.body);
          poly(c, shade(sp.top, 0.7), -d * 0.015, -0.13, d * 0.04, -0.13, 0, -0.02);
          dot(c, -d * 0.04, -0.02, 0.03, 0.05, 'rgba(255,255,255,.4)');
        });
      });
      dot(c, 0, 0.05, 0.29, 0.2, sp.top);
      dot(c, 0, 0.035, 0.28, 0.185, rad(c, -0.07, -0.05, 0.36, shade(sp.body, 1.35), sp.body, sp.top));
      dot(c, 0, 0.15, 0.17, 0.055, sp.belly);
      h.face(c, 'happy', 0, 0.02, 1.05);
      c.fillStyle = grad(c, -0.13, 0, 0.13, 0, '#fff2a0', '#ffc82a', '#d8921a');
      c.beginPath();
      [[-0.13, -0.12], [-0.155, -0.27], [-0.075, -0.2], [0, -0.31], [0.075, -0.2], [0.155, -0.27], [0.13, -0.12]].forEach(p => c.lineTo(...p));
      c.quadraticCurveTo(0, -0.16, -0.13, -0.12);
      c.fill();
      [[-0.155, -0.275, '#ff7ab8'], [0, -0.315, '#7ad8ff'], [0.155, -0.275, '#ff7ab8'], [0, -0.175, '#ff4a7a']].forEach(([x, y, q]) => gem(c, x, y, 0.02, q));
    };
    A.fachime = (c, sp) => {
      // a glass wind bell: dome, a painted band, a paper strip and little pipes
      heartTail(c, 0.25, -0.04, 1, sp.fin, sp.tip);
      line(c, sp.fin, 0.014, 0, -0.36, 0.03, -0.34, 0, -0.27);
      c.strokeStyle = sp.fin;
      c.lineWidth = 0.018;
      c.beginPath();
      c.arc(0, -0.335, 0.032, 0, TAU);
      c.stroke();
      [[-0.17, 0.12], [-0.08, 0.17], [0.08, 0.16], [0.17, 0.11]].forEach(([x, l], i) => {
        line(c, '#ffffff', 0.007, x, 0.12, x, 0.15, x, 0.17);
        c.fillStyle = grad(c, x - 0.02, 0, x + 0.02, 0, '#ffffff', ['#ffb0d8', '#a8e0ff', '#ffe08a', '#c8b0ff'][i], '#8a7ac8');
        c.beginPath();
        c.roundRect(x - 0.02, 0.165, 0.04, l, 0.016);
        c.fill();
      });
      blob(c, rad(c, -0.09, -0.12, 0.42, '#ffffff', sp.belly, sp.body, sp.top), 0, -0.29, 0.19, -0.23, 0.27, -0.03, 0.26, 0.14, 0, 0.17, -0.26, 0.14, -0.27, -0.03, -0.19, -0.23);
      line(c, sp.top, 0.026, -0.255, 0.135, 0, 0.185, 0.255, 0.135);
      for (let i = 0; i < 5; i++) flowerDot(c, -0.18 + i * 0.09, -0.165 - Math.sin((i / 4) * Math.PI) * 0.05, 0.022, i % 2 ? '#ffffff' : '#ff9ac8');
      h.face(c, 'happy', -0.06, 0.0, 1);
      put(c, -0.16, -0.12, 0.6, 1, () => dot(c, 0, 0, 0.024, 0.06, 'rgba(255,255,255,.8)'));
    };
    A.fasnail = (c, sp) => {
      // a snail with a palace for a shell
      blob(c, grad(c, 0, 0, 0, 0.3, sp.belly, sp.body, sp.top), -0.42, 0.1, -0.36, -0.03, -0.25, 0.02, -0.2, 0.15, 0.1, 0.17, 0.42, 0.24, 0.3, 0.3, -0.1, 0.3, -0.33, 0.27);
      [[-0.38, -0.02, -0.44, -0.18], [-0.31, -0.02, -0.29, -0.18]].forEach(([x, y, X, Y]) => {
        line(c, sp.body, 0.024, x, y, (x + X) / 2, (y + Y) / 2, X, Y);
        gem(c, X, Y, 0.032, '#ff9ac8');
      });
      heartTail(c, 0.38, 0.22, 0.75, sp.fin, sp.tip);
      dot(c, 0.06, 0.0, 0.23, 0.22, sp.fin);
      dot(c, 0.055, -0.008, 0.215, 0.205, rad(c, 0.0, -0.08, 0.32, '#ffffff', sp.tip, sp.fin));
      c.strokeStyle = shade(sp.fin, 0.8);
      c.lineWidth = 0.018;
      c.beginPath();
      for (let i = 0; i < 46; i++) c.lineTo(0.06 + Math.cos(i * 0.32) * i * 0.0044, 0.01 + Math.sin(i * 0.32) * i * 0.0042);
      c.stroke();
      [[-0.09, -0.15, 0.07, '#a88aff'], [0.2, -0.16, 0.07, '#6ad0e8'], [0.055, -0.19, 0.09, '#ff7ab8']].forEach(([x, y, w, q]) => {
        c.fillStyle = grad(c, x - w / 2, 0, x + w / 2, 0, '#ffffff', '#ffe8f4', '#d8b4e4');
        c.fillRect(x - w / 2, y - 0.07, w, 0.1);
        poly(c, grad(c, x - w * 0.6, 0, x + w * 0.6, 0, shade(q, 1.3), q), x - w * 0.7, y - 0.065, x, y - 0.075 - w * 1.2, x + w * 0.7, y - 0.065);
        dot(c, x, y - 0.018, w * 0.15, w * 0.24, '#8a5ac0');
      });
      h.face(c, 'smile', -0.335, 0.1, 0.62, '#8a5ac0');
    };
    // a fairy of the cherry or of the snow: the shape of A.fafairy with her own crown
    A.fablossom = (c, sp) => {
      A.fafairy(c, sp);
      for (let i = 0; i < 6; i++) {
        const a = Math.PI * (1.12 + i * 0.145);
        flowerDot(c, -0.04 + Math.cos(a) * 0.27, Math.sin(a) * 0.245, 0.034, i % 2 ? '#ffffff' : '#ff8ab8');
      }
      [[-0.45, -0.05, 0.5], [0.46, -0.28, 1.4], [-0.33, 0.31, 2.4], [0.5, 0.05, 0.2]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => blob(c, '#ffb0d0', -0.035, 0, 0, -0.022, 0.035, 0, 0, 0.022)));
    };
    A.fasnow = (c, sp) => {
      A.fafairy(c, sp);
      // tiara of ice, flakes in the air
      [[-0.18, 0.09, -0.4], [-0.1, 0.13, -0.15], [-0.01, 0.16, 0.05], [0.08, 0.12, 0.3]].forEach(([x, l, a]) => put(c, x, -0.215 - (0.03 - Math.abs(x + 0.04) * 0.15), a, 1, () => poly(c, grad(c, 0, 0, 0, -l, '#8ad0ff', '#ffffff'), -0.032, 0.02, 0, -l, 0.032, 0.02)));
      gem(c, -0.05, -0.23, 0.02, '#5ab0ff');
      if (!flat()) [[-0.44, 0.06, 0.05], [0.46, -0.26, 0.055], [0.46, 0.25, 0.04]].forEach(([x, y, r]) => h.flake(c, x, y, r));
    };
    A.fajelly = (c, sp) => {
      // a jellyfish in a dancer's skirt, three layers of frill
      [-0.2, -0.1, 0, 0.1, 0.2].forEach((x, i) => veil(c, x, 0.09, 1.57 + x * 1.4, 0.27 - Math.abs(x) * 0.2, 0.026, i % 2 ? sp.fin : sp.tip, { ph: i * 1.3, tip: '#ffffff', a: 0.95, end: 0.5, lines: 1, amp: 0.12 }));
      [[0.37, 0.12, sp.top], [0.32, 0.06, sp.body], [0.265, 0.0, sp.tip]].forEach(([w, y, q]) => {
        const n = 9;
        const P = [];
        for (let i = 0; i <= n; i++) P.push(-w + (i / n) * 2 * w, y + (i % 2 ? 0.075 : 0.035));
        blob(c, q, -w * 0.6, y - 0.06, w * 0.6, y - 0.06, ...P.reduceRight((a, v, i) => (i % 2 ? a : [...a, v, P[i + 1]]), []));
        for (let i = 1; i < n; i++) line(c, 'rgba(255,255,255,.45)', 0.007, (-w + (i / n) * 2 * w) * 0.7, y - 0.04, (-w + (i / n) * 2 * w) * 0.85, y, -w + (i / n) * 2 * w, y + 0.045);
      });
      blob(c, rad(c, -0.07, -0.2, 0.36, '#ffffff', sp.belly, sp.body), -0.23, 0.0, -0.22, -0.19, -0.1, -0.32, 0.1, -0.32, 0.22, -0.19, 0.23, 0.0, 0, 0.04);
      h.face(c, 'happy', -0.02, -0.12, 0.95);
      put(c, 0.13, -0.29, 0.35, 1, () => {
        [-1, 1].forEach(d => blob(c, '#ff5a9a', 0, 0, d * 0.05, -0.045, d * 0.1, -0.02, d * 0.095, 0.035, d * 0.045, 0.03));
        gem(c, 0, 0, 0.02, '#ffe08a');
      });
    };
    A.farainbow = (c, sp) => {
      // a cloud with a rainbow behind it
      ['#ff8ab0', '#ffb87a', '#ffe88a', '#9af0b0', '#8ad0ff', '#c0a0ff'].forEach((q, i) => {
        c.strokeStyle = q;
        c.lineWidth = 0.036;
        c.lineCap = 'butt';
        c.beginPath();
        c.arc(0.17, 0.12, 0.31 - i * 0.034, -2.2, 0.12);
        c.stroke();
      });
      c.lineCap = 'round';
      [[0.36, 0.17, 0.075], [0.45, 0.15, 0.06], [0.28, 0.19, 0.06], [0.4, 0.21, 0.06]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.85, '#f4ecff'));
      const P = [[-0.27, 0.07, 0.13], [-0.13, -0.05, 0.17], [0.04, 0.02, 0.15], [-0.17, 0.12, 0.15], [0.0, 0.13, 0.14]];
      P.forEach(([x, y, r]) => dot(c, x, y + 0.018, r, r * 0.94, sp.top));
      P.forEach(([x, y, r]) => dot(c, x - 0.005, y - 0.008, r * 0.97, r * 0.9, sp.body));
      h.face(c, 'happy', -0.16, 0.05, 1);
      sideFin(c, 0.02, 0.11, sp.fin, sp.tip);
    };
    A.fabunny = (c, sp) => {
      // a cloud rabbit: long soft ears, a puff for a tail
      [[0.29, 0.03, 0.1], [0.37, -0.03, 0.075], [0.37, 0.09, 0.07]].forEach(([x, y, r]) => dot(c, x, y, r, r, sp.belly));
      [[-0.17, -0.2, -0.32], [0.0, -0.21, 0.22]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => {
        dot(c, 0, -0.07, 0.058, 0.15, sp.top);
        dot(c, 0, -0.07, 0.05, 0.14, sp.body);
        dot(c, 0, -0.05, 0.026, 0.095, '#ffb8d4');
      }));
      for (let i = 0; i < 12; i++) dot(c, Math.cos((i / 12) * TAU) * 0.22, 0.035 + Math.sin((i / 12) * TAU) * 0.19, 0.095, 0.09, sp.top);
      for (let i = 0; i < 12; i++) dot(c, Math.cos((i / 12) * TAU) * 0.215 - 0.004, 0.025 + Math.sin((i / 12) * TAU) * 0.185, 0.092, 0.086, sp.body);
      dot(c, 0, 0.03, 0.23, 0.2, sp.body);
      h.face(c, 'smile', -0.1, 0.02, 1, sp.iris);
      blob(c, '#ff8ab0', -0.12, 0.047, -0.08, 0.047, -0.1, 0.068);
      sideFin(c, 0.08, 0.09, sp.fin, sp.tip);
      flowerDot(c, 0.1, -0.16, 0.036, '#ffc0dc');
    };
    A.falantern = (c, sp) => {
      // a jar lantern full of fireflies
      heartTail(c, 0.22, 0.04, 1.05, sp.fin, sp.tip);
      lamp(c, 0, 0.03, 0.46, '#ffe48a');
      c.strokeStyle = '#c88a3a';
      c.lineWidth = 0.016;
      c.beginPath();
      c.arc(0, -0.2, 0.15, Math.PI, 0);
      c.stroke();
      blob(c, rad(c, 0, 0.08, 0.36, '#fffbe0', '#ffe99a', sp.body, sp.top), -0.18, -0.17, 0.18, -0.17, 0.25, -0.04, 0.25, 0.2, 0.16, 0.3, -0.16, 0.3, -0.25, 0.2, -0.25, -0.04);
      c.fillStyle = grad(c, -0.18, 0, 0.18, 0, '#e8b05a', '#c8803a');
      c.beginPath();
      c.roundRect(-0.175, -0.235, 0.35, 0.085, 0.025);
      c.fill();
      line(c, 'rgba(255,240,190,.8)', 0.01, -0.16, -0.195, 0, -0.185, 0.16, -0.195);
      put(c, -0.17, 0.03, 0.1, 1, () => dot(c, 0, 0, 0.022, 0.1, 'rgba(255,255,255,.75)'));
      h.face(c, 'happy', -0.03, 0.08, 1);
      [[0.13, -0.07], [0.17, 0.2], [-0.12, -0.09], [0.04, -0.1], [-0.1, 0.24], [0.33, -0.22], [-0.36, -0.1], [-0.33, 0.22]].forEach(([x, y]) => {
        lamp(c, x, y, 0.06, '#fff08a');
        dot(c, x, y, 0.013, 0.013, '#ffffff');
        [-1, 1].forEach(d => put(c, x, y - 0.012, d * 0.7, 1, () => dot(c, 0, -0.014, 0.007, 0.015, 'rgba(255,255,255,.75)')));
      });
      leafBow(c, 0.0, -0.27);
    };
    A.fatooth = (c, sp) => {
      // the tooth fairy: a shining molar with wings and a coin
      wings(c, 0.12, -0.07, 0.42, sp.wing, sp.wing2, 0.3);
      heartTail(c, 0.21, 0.06, 0.9, sp.fin, sp.tip);
      blob(c, rad(c, -0.08, -0.12, 0.5, '#ffffff', '#ffffff', sp.body, sp.top), -0.13, -0.23, 0, -0.19, 0.13, -0.23, 0.245, -0.13, 0.23, 0.06, 0.17, 0.29, 0.095, 0.29, 0.05, 0.15, -0.03, 0.15, -0.08, 0.29, -0.16, 0.29, -0.23, 0.06, -0.245, -0.13);
      put(c, -0.17, -0.1, 0.35, 1, () => dot(c, 0, 0, 0.024, 0.06, 'rgba(255,255,255,1)'));
      h.face(c, 'happy', -0.05, -0.02, 1);
      wand(c, -0.2, 0.17, -0.43, -0.08, '#8ae8ff');
      // tiara and the coin she leaves
      poly(c, '#ffd23a', -0.1, -0.205, -0.115, -0.29, -0.06, -0.25, -0.0, -0.33, 0.06, -0.25, 0.115, -0.29, 0.1, -0.205);
      [[-0.115, -0.29], [0, -0.33], [0.115, -0.29]].forEach(([x, y]) => gem(c, x, y, 0.016, '#7ae0ff'));
      dot(c, 0.33, 0.24, 0.07, 0.07, '#d8921a');
      dot(c, 0.327, 0.237, 0.058, 0.058, '#ffe27a');
      star(c, 0.327, 0.24, 0.034, '#e8a82a');
      sparks(c, [[-0.38, 0.24, 0.036], [0.52, 0.05, 0.034]], sp.wing2);
    };
    A.faturtle = (c, sp) => {
      // a turtle that carries a garden: flippers, no feet
      const fl = (x, y, a, l, w, q) => put(c, x, y, a, 1, () => blob(c, grad(c, 0, 0, l, 0, q, sp.tip), 0, -w * 0.4, l * 0.5, -w * 0.62, l, -w * 0.1, l * 0.75, w * 0.42, 0, w * 0.4));
      fl(0.2, 0.15, 0.75, 0.2, 0.12, sp.top);
      fl(-0.12, 0.17, 1.35, 0.24, 0.15, sp.top);
      dot(c, -0.38, 0.04, 0.13, 0.12, sp.body);
      dot(c, -0.39, 0.02, 0.115, 0.1, shade(sp.body, 1.18));
      blob(c, sp.body, 0.3, 0.1, 0.44, 0.13, 0.5, 0.18, 0.4, 0.19, 0.28, 0.17);
      blob(c, grad(c, 0, -0.18, 0, 0.2, '#c89a6a', '#8a5a3a'), -0.31, 0.13, -0.27, -0.05, -0.1, -0.16, 0.12, -0.16, 0.3, -0.04, 0.34, 0.13, 0.02, 0.2);
      blob(c, grad(c, 0, -0.24, 0, 0.08, '#b8f48a', '#4ab85a'), -0.32, 0.05, -0.27, -0.09, -0.1, -0.2, 0.12, -0.2, 0.3, -0.08, 0.35, 0.05, 0.22, 0.03, 0.12, 0.08, 0.02, 0.03, -0.1, 0.08, -0.2, 0.03);
      line(c, '#f4e4c0', 0.034, -0.3, 0.14, 0.02, 0.21, 0.33, 0.14);
      // a tiny house, a tree, a bed of flowers
      c.fillStyle = '#fff4e4';
      c.fillRect(-0.02, -0.28, 0.12, 0.11);
      poly(c, '#ff7a9a', -0.05, -0.27, 0.04, -0.37, 0.13, -0.27);
      dot(c, 0.04, -0.21, 0.02, 0.03, '#8a5a3a');
      line(c, '#8a5a3a', 0.02, 0.2, -0.12, 0.2, -0.18, 0.205, -0.22);
      [[0.17, -0.24], [0.24, -0.24], [0.205, -0.29]].forEach(([x, y]) => dot(c, x, y, 0.05, 0.045, '#ff9ac8'));
      [[-0.23, -0.05], [-0.17, -0.13], [-0.1, -0.08], [-0.08, -0.18], [0.0, -0.09], [0.1, -0.05], [0.2, -0.03], [0.27, 0.0], [-0.15, 0.0]].forEach(([x, y], i) => flowerDot(c, x, y, 0.028, ['#ff8ab8', '#ffffff', '#ffe06a', '#c89aff'][i % 4]));
      h.face(c, 'happy', -0.4, 0.02, 0.72);
      butter(c, -0.3, -0.24, 0.07, '#8ac8ff');
      butter(c, 0.4, -0.18, 0.055, '#ffb0e0');
    };
    A.facat = (c, sp) => {
      // a cat cut from crystal: facets in the coat, a comet of light for a tail
      [['#ffb0e8', -0.5], ['#b0e8ff', 0.0], ['#d8b8ff', 0.5]].forEach(([q, a], i) => veil(c, 0.24, 0, a, 0.36, 0.07, q, { ph: i * 2, tip: '#ffffff', a: 1, end: 0.5, lines: 3, amp: 0.1 }));
      [[-0.23, -0.15, -0.34], [0.03, -0.2, 0.3]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => {
        poly(c, sp.top, -0.09, 0.06, 0, -0.17, 0.09, 0.06);
        poly(c, '#ffd0f0', -0.045, 0.03, 0, -0.1, 0.045, 0.03);
      }));
      const O = [[-0.29, 0], [-0.22, -0.19], [-0.03, -0.265], [0.18, -0.2], [0.29, -0.02], [0.22, 0.18], [0.0, 0.265], [-0.21, 0.19]];
      const I = [[-0.16, -0.1], [0, -0.16], [0.14, -0.09], [0.15, 0.08], [0, 0.16], [-0.15, 0.1]];
      const Q = [sp.belly, '#ffffff', sp.body, '#e8c8ff', sp.top, '#b8d8ff', sp.body, '#ffe0f8'];
      O.forEach((p, i) => poly(c, Q[i], ...p, ...O[(i + 1) % 8], 0, 0));
      poly(c, rgba('#ffffff', 0.4), ...I.flat());
      I.forEach((p, i) => line(c, 'rgba(255,255,255,.75)', 0.007, ...p, (p[0] + I[(i + 1) % 6][0]) / 2, (p[1] + I[(i + 1) % 6][1]) / 2, ...I[(i + 1) % 6]));
      h.face(c, 'cat', -0.07, 0.01, 1.08, sp.iris);
      [-1, 1].forEach(d => [0.05, 0.08].forEach((y, i) => line(c, '#8a6ac0', 0.006, -0.07 + d * 0.17, y, -0.07 + d * 0.24, y - 0.005 + i * 0.01, -0.07 + d * 0.3, y + 0.02 * (i * 2 - 1))));
      sparks(c, [[-0.4, -0.22, 0.045], [0.34, 0.25, 0.036], [-0.34, 0.26, 0.03], [0.14, -0.12, 0.034]], '#ffffff');
    };
    A.fafrog = (c, sp) => {
      // the frog prince: crown, ruff, a cloak that ends in a fishtail
      heartTail(c, 0.27, 0.04, 1.1, sp.fin, sp.tip);
      blob(c, grad(c, 0, 0, 0.36, 0, '#e84a7a', '#a82a6a'), 0.0, -0.2, 0.2, -0.17, 0.33, 0.06, 0.33, 0.28, 0.2, 0.23, 0.1, 0.3, 0.0, 0.2);
      [-0.235, 0.015].forEach(x => dot(c, x, -0.19, 0.092, 0.092, sp.top));
      dot(c, -0.08, 0.02, 0.27, 0.235, rad(c, -0.16, -0.08, 0.42, shade(sp.body, 1.3), sp.body, sp.top));
      dot(c, -0.11, 0.13, 0.18, 0.11, sp.belly);
      [-0.235, 0.015].forEach(x => {
        dot(c, x, -0.195, 0.07, 0.07, '#ffffff');
        dot(c, x + 0.004, -0.19, 0.045, 0.052, '#1c1428');
        dot(c, x - 0.012, -0.212, 0.018, 0.02, '#ffffff');
      });
      line(c, '#1f6a3a', 0.013, -0.25, 0.0, -0.11, 0.115, 0.03, 0.0);
      [-0.27, 0.05].forEach(x => dot(c, x, 0.03, 0.038, 0.024, 'rgba(255,100,130,.55)'));
      for (let i = 0; i < 7; i++) dot(c, -0.23 + i * 0.05, 0.245 + Math.sin((i / 6) * Math.PI) * 0.02, 0.038, 0.034, i % 2 ? '#ffffff' : '#ffe8f4');
      gem(c, -0.08, 0.268, 0.024, '#ff4a7a');
      poly(c, grad(c, -0.2, 0, 0.0, 0, '#fff2a0', '#ffc82a'), -0.19, -0.24, -0.205, -0.355, -0.15, -0.31, -0.11, -0.385, -0.07, -0.31, -0.015, -0.355, -0.03, -0.24);
      [[-0.205, -0.355], [-0.11, -0.385], [-0.015, -0.355]].forEach(([x, y]) => gem(c, x, y, 0.015, '#ff7ab8'));
      // a pink kiss, hoped for
      blob(c, '#ff5a92', -0.42, -0.13, -0.395, -0.165, -0.36, -0.14, -0.42, -0.07, -0.48, -0.14, -0.445, -0.165);
    };
    // ---- the moonlight jelly fairy: a lady under a bell of light
    A.famoon = (c, sp) => {
      lamp(c, 0, -0.02, 0.6, '#a8c8ff');
      for (let i = 0; i < 9; i++) veil(c, -0.24 + i * 0.06, -0.03, 1.25 - (i - 4) * 0.05 - i * 0.08, 0.42 - Math.abs(i - 5) * 0.022, 0.034, [sp.fin, sp.tip, '#ffd8f4'][i % 3], { ph: i * 0.9, tip: '#ffffff', a: 0.9, end: 0.4, lines: 1, amp: 0.12 });
      [[0.1, 0.52, 1], [0.45, 0.5, 3]].forEach(([a, l, ph]) => veil(c, 0.13, 0.0, a, l, 0.06, sp.fin, { ph, tip: '#ffffff', a: 0.85, end: 0.4, lines: 2, amp: 0.12 }));
      // her little body in a gown of light
      blob(c, grad(c, 0, 0, 0, 0.3, sp.belly, sp.body, sp.top), -0.1, 0.03, 0.0, 0.03, 0.05, 0.16, 0.07, 0.29, -0.05, 0.25, -0.17, 0.29, -0.15, 0.16);
      line(c, '#ffe4d4', 0.03, -0.1, 0.07, -0.19, 0.12, -0.24, 0.06);
      line(c, '#ffe4d4', 0.03, 0.0, 0.07, 0.09, 0.12, 0.14, 0.07);
      girl(c, -0.05, -0.05, 0.115, { hair: sp.hair, eye: sp.iris, skin: '#ffe8dc' });
      // the bell, over her like a parasol
      const bell = () => blob(c, grad(c, 0, -0.38, 0, -0.05, '#ffffff', sp.tip, sp.body), -0.37, -0.1, -0.31, -0.27, -0.12, -0.375, 0.1, -0.375, 0.3, -0.26, 0.36, -0.09, 0.27, -0.13, 0.18, -0.09, 0.1, -0.15, -0.01, -0.165, -0.12, -0.15, -0.2, -0.09, -0.28, -0.13);
      bell();
      [[-0.2, -0.27, 0.04], [-0.05, -0.31, 0.055], [0.12, -0.3, 0.045], [0.24, -0.22, 0.032], [-0.29, -0.19, 0.026]].forEach(([x, y, r]) => {
        dot(c, x, y, r, r * 0.8, rgba(sp.top, 0.45));
        dot(c, x - r * 0.2, y - r * 0.2, r * 0.5, r * 0.4, 'rgba(255,255,255,.8)');
      });
      // a crescent and hanging pearls
      dot(c, -0.02, -0.215, 0.036, 0.036, '#ffe89a');
      dot(c, -0.005, -0.222, 0.03, 0.03, sp.tip);
      [-0.28, -0.2, 0.18, 0.27].forEach((x, i) => gem(c, x, -0.07 + (i % 2) * 0.02, 0.017, '#ffffff'));
      sparks(c, [[-0.48, -0.2, 0.04], [0.5, -0.24, 0.038], [-0.44, 0.2, 0.034], [0.56, 0.24, 0.03]], sp.aura);
    };
    return A;
  };

  const fish = [
    { id: 'fabongbong', m: 'fairy', r: 1, n: ["Soap Bubble Fish", 'Cá Bong Bóng Xà Phòng'], w: [0.01, 0.1], sp: { art: 'fabubble', top: '#8ab8f0', body: '#c0e0ff', belly: '#ecf8ff', fin: '#a8c8ff', tip: '#ffd8f4' } },
    { id: 'fakeodeo', m: 'fairy', r: 1, n: ["Gummy Fish", 'Cá Kẹo Dẻo'], w: [0.05, 0.4], sp: { art: 'fagummy', top: '#d83a6a', body: '#ff6a8a', belly: '#ffc0cc', fin: '#ff9a5a', tip: '#ffe0a0', face: 'happy' } },
    { id: 'facucao', m: 'fairy', r: 1, n: ["Button Fish", 'Cá Cúc Áo'], w: [0.02, 0.2], sp: { art: 'fabutton', top: '#3a9aa8', body: '#6ad8d8', belly: '#d8fff8', fin: '#ffb04a', tip: '#fff0c0' } },
    { id: 'fagiotsuong', m: 'fairy', r: 1, n: ["Dewdrop Fish", 'Cá Giọt Sương'], w: [0.01, 0.1], sp: { art: 'fadew', top: '#4aa8d8', body: '#8adcf4', belly: '#e0faff', fin: '#7ad88a', tip: '#d8ffc8' } },
    { id: 'famahong', m: 'fairy', r: 1, n: ["Blushing Fish", 'Cá Má Hồng'], w: [0.05, 0.5], sp: { art: 'fablush', top: '#f0a08a', body: '#ffd0b8', belly: '#fff4ea', fin: '#ff8aa8', tip: '#ffe0e8', iris: '#8a4a5a' } },
    { id: 'fakeobong', m: 'fairy', r: 2, n: ["Cotton Candy Fish", 'Cá Kẹo Bông'], w: [0.05, 0.5], sp: { art: 'facandy', top: '#f08ac0', body: '#ffb8dc', belly: '#c8e4ff', fin: '#a8c8ff', tip: '#eef6ff' } },
    { id: 'fanolua', m: 'fairy', r: 2, n: ["Silk Bow Fish", 'Cá Nơ Lụa'], w: [0.1, 0.8], sp: { art: 'faribbon', top: '#c02a6a', body: '#ff6a9a', belly: '#ffd8e6', fin: '#ff4a88', tip: '#ffc0d8', iris: '#a83a6a' } },
    { id: 'fasaobien', m: 'fairy', r: 2, n: ["Dozing Starfish", 'Sao Biển Ngủ Gật'], w: [0.1, 0.9], sp: { art: 'fastar', top: '#e88a3a', body: '#ffc05a', belly: '#ffe8a8', fin: '#7a7ae8', tip: '#d0d0ff' } },
    { id: 'facua', m: 'fairy', r: 2, n: ["Crowned Crab", 'Cua Vương Miện'], w: [0.2, 1.5], sp: { art: 'facrab', top: '#d83a4a', body: '#ff7a6a', belly: '#ffe0c8', fin: '#ff9a7a', tip: '#ffd8c0' } },
    { id: 'fachuong', m: 'fairy', r: 2, n: ["Wind Chime Fish", 'Cá Chuông Gió'], w: [0.1, 0.8], sp: { art: 'fachime', top: '#5a9ae0', body: '#a8d8ff', belly: '#eaf8ff', fin: '#8a9af0', tip: '#e4e8ff' } },
    { id: 'faocsen', m: 'fairy', r: 2, n: ["Palace Snail", 'Ốc Sên Lâu Đài'], w: [0.1, 1], sp: { art: 'fasnail', top: '#c89a5a', body: '#ffdca0', belly: '#fff6dc', fin: '#c89af0', tip: '#f4e4ff' } },
    { id: 'fahoadao', m: 'fairy', r: 3, n: ["Cherry Fairy Fish", 'Cá Tiên Hoa Đào'], w: [0.1, 0.9], c: { ph: ['dawn', 'day'], or: { wx: ['petals'] } }, sp: { art: 'fablossom', top: '#f07aa0', body: '#ffc0d4', belly: '#fff4f8', fin: '#ff8ab0', tip: '#ffe4ee', face: 'smile', iris: '#c84a7a', wing: '#ff9ac4', wing2: '#fff0f6' } },
    { id: 'fatuyet', m: 'fairy', r: 3, n: ["Snow Fairy Fish", 'Cá Tiên Tuyết'], w: [0.1, 0.9], c: { ph: ['night', 'dawn'], or: { wx: ['fog', 'wind'] } }, sp: { art: 'fasnow', top: '#6aa8e8', body: '#c8e6ff', belly: '#ffffff', fin: '#8ac4ff', tip: '#f0faff', face: 'smile', iris: '#3a7ad8', wing: '#9ad4ff', wing2: '#ffffff' } },
    { id: 'fasuavay', m: 'fairy', r: 3, n: ["Ballerina Jelly", 'Sứa Váy Múa'], w: [0.2, 1.6], sp: { art: 'fajelly', top: '#d86ae0', body: '#f0a0f4', belly: '#ffe8ff', fin: '#c08aff', tip: '#ffd0f4' } },
    { id: 'facauvong', m: 'fairy', r: 3, n: ["Rainbow Cloud Fish", 'Cá Mây Cầu Vồng'], w: [0.2, 1.8], c: { wx: ['rainbow', 'clear', 'petals'] }, sp: { art: 'farainbow', top: '#d0c0f0', body: '#ffffff', belly: '#ffffff', fin: '#ffb0d8', tip: '#fff0fa' } },
    { id: 'fathomay', m: 'fairy', r: 3, n: ["Cloud Bunny Fish", 'Cá Thỏ Mây'], w: [0.3, 2], sp: { art: 'fabunny', top: '#e0c8ec', body: '#fffaff', belly: '#ffffff', fin: '#ffb8d8', tip: '#fff0f8', iris: '#a85a8a' } },
    { id: 'fadenlong', m: 'fairy', r: 3, n: ["Firefly Lantern Fish", 'Cá Đèn Đom Đóm'], w: [0.3, 2], c: { ph: ['night', 'dusk'] }, sp: { art: 'falantern', top: '#f0a83a', body: '#ffd86a', belly: '#fff8d0', fin: '#8ad86a', tip: '#e8ffc0' } },
    { id: 'fatienrang', m: 'fairy', r: 4, n: ["Tooth Fairy Fish", 'Cá Tiên Răng'], w: [0.5, 4], c: { ph: ['night', 'dusk', 'dawn'] }, sp: { art: 'fatooth', top: '#b8d0f0', body: '#f0f8ff', belly: '#ffffff', fin: '#8ad8f0', tip: '#e8fcff', wing: '#8ae0f0', wing2: '#f0ffff', aura: '#c8f0ff' } },
    { id: 'faruavuon', m: 'fairy', r: 4, n: ["Garden Turtle", 'Rùa Vườn Hoa'], w: [3, 25], sp: { art: 'faturtle', top: '#4a9a6a', body: '#8ad89a', belly: '#f0ffd8', fin: '#6ac88a', tip: '#d8ffc8', aura: '#c8ffc0' } },
    { id: 'fameo', m: 'fairy', r: 4, n: ["Crystal Cat Fish", 'Cá Mèo Pha Lê'], w: [1, 8], sp: { art: 'facat', top: '#a88af0', body: '#d0b8ff', belly: '#f4e8ff', fin: '#c8a0ff', tip: '#ffffff', iris: '#7a4ae0', aura: '#e8d0ff' } },
    { id: 'faech', m: 'fairy', r: 4, n: ["Frog Prince", 'Hoàng Tử Ếch'], w: [1, 7], c: { wx: ['clear', 'fog', 'petals', 'rainbow'] }, sp: { art: 'fafrog', top: '#3a9a4a', body: '#7ad85a', belly: '#f0ffc0', fin: '#5ac85a', tip: '#d8ff9a', aura: '#d0ff9a' } },
    { id: 'fatiensua', m: 'fairy', r: 5, n: ["Moonlight Jelly Fairy", 'Tiên Sứa Ánh Trăng'], w: [15, 40], pool: 20, c: { ph: ['night', 'dusk'], or: { wx: ['fog'] } }, sp: { art: 'famoon', top: '#7a8af0', body: '#b8c8ff', belly: '#f0f4ff', fin: '#a8b8ff', tip: '#e4ecff', hair: '#c8d4ff', iris: '#5a6ae8', sz: 1.4, aura: '#d0dcff' } },
    { id: 'fabuom', m: 'fairy', r: 3, n: ['Butterfly Fairy Fish', 'Cá Tiên Cánh Bướm'], w: [0.1, 0.8], sp: { art: 'fafairy', top: '#e85a9a', body: '#ff9ac8', belly: '#fff0f8', fin: '#ff7ab0', tip: '#ffe0f0', face: 'happy', wing: '#7ab8ff', wing2: '#e8f4ff' } },
    { id: 'fabadodau', m: 'fairy', r: 4, n: ['Fairy Godmother Fish', 'Cá Tiên Đỡ Đầu'], w: [0.5, 4], sp: { art: 'fafairy', top: '#c88a5a', body: '#ffd8b0', belly: '#fff6ea', fin: '#8a8af0', tip: '#dce0ff', face: 'smile', wing: '#c89aff', wing2: '#fff0ff', hood: '#7a8aea', wand: 1, aura: '#d8c8ff' } },
    { id: 'fabetien', m: 'fairy', r: 4, n: ['Little Mermaid Child', 'Bé Tiên Cá'], w: [4, 14], sp: { art: 'fabetien', top: '#2aa89a', body: '#5ae0c4', belly: '#e0fff0', fin: '#3ac8c0', tip: '#c8fff0', scales: '#1a8a84', hair: '#ff9a4a', hair2: '#ffd08a', shell: '#c88af0', iris: '#3aa86a', aura: '#a8ffe0' } },
    { id: 'faprincess', m: 'fairy', r: 5, n: ['Mermaid Princess', 'Công Chúa Tiên Cá'], w: [30, 60], pool: 20, c: { ph: ['dawn', 'dusk'], or: { wx: ['rainbow'] } }, sp: { art: 'faprincess', top: '#6a4ad8', body: '#a88aff', belly: '#f0e4ff', fin: '#c87af0', tip: '#ffe0ff', scales: '#5a3ac0', hair: '#ff7ab4', hair2: '#ffc8e4', shell: '#ffb03a', iris: '#5a8af0', sz: 1.4, aura: '#ffc8f0' } },
    { id: 'fatitania', m: 'fairy', r: 5, n: ['Titania, the Fairy Queen', 'Nữ Hoàng Tiên Titania'], w: [20, 45], pool: 20, c: { ph: ['night'], or: { wx: ['meteor'] } }, sp: { art: 'fatitania', top: '#2a9a6a', body: '#6ae0a0', belly: '#f0ffe4', fin: '#5ad8b0', tip: '#e8ffd8', scales: '#1f8a5a', hair: '#ffd05a', hair2: '#fff4c0', shell: '#ff8ac0', iris: '#8a5ae0', wing: '#a87af8', wing2: '#f4e0ff', sz: 1.4, aura: '#e0c8ff' } },
    { id: 'faunicorn', m: 'fairy', r: 5, n: ['Sea Unicorn', 'Kỳ Lân Biển'], w: [80, 200], pool: 20, c: { wx: ['rainbow', 'clear'] }, sp: { art: 'faunicorn', top: '#d8c8f0', body: '#fffaff', belly: '#ffffff', fin: '#c8a8ff', tip: '#ffe4f8', scales: '#a88ae0', sz: 1.4, aura: '#ffe0f8' } },
    { id: 'facloudwhale', m: 'fairy', r: 5, n: ['Castle Cloud Whale', 'Cá Voi Mây Chở Lâu Đài'], w: [3000, 9000], pool: 20, c: { ph: ['day', 'dawn'], wx: ['clear', 'rainbow', 'wind'] }, sp: { art: 'facloudwhale', top: '#d8c0f0', body: '#fbf0ff', belly: '#ecc8f0', fin: '#e0b0ec', tip: '#fff0ff', sz: 1.7, aura: '#ffe4ff' } },
    { id: 'faneptune', m: 'fairy', r: 6, n: ['Neptune in a Rage', 'Vua Neptune Nổi Giận'], w: [2500, 8000], sk: 'wave', sp: { art: 'faneptune', top: '#0f4a9a', body: '#2a9ad8', belly: '#a8f4e8', fin: '#1fb0b8', tip: '#b8fff0', scales: '#0c3a80', hair: '#e4f6ff', hair2: '#8accf0', eye: '#1a8af0', sz: 2.6, aura: '#8ae0ff' } },
  ];

  W.add({
    maps: {
      fairy: {
        icon: '🧚',
        n: ['Fairy Cove', 'Vịnh Tiên Cảnh'],
        d: ['A shell palace on a cloud, a rainbow fall and only cute fish', 'Lâu đài vỏ sò trên mây, thác cầu vồng và toàn cá dễ thương'],
        wx: [['clear', 30], ['rainbow', 20], ['meteor', 16], ['petals', 14], ['fog', 8], ['wind', 7], ['storm', 5]],
        feat: ['🧚', 'Friend of the Fairies', 'Bạn Của Các Nàng Tiên'],
        track: 'boss-serpent',
        sky: {
          night: ['#1c1450', '#3a2a86', '#7a4ab0', '#d88ad0'],
          dawn: ['#a8a4f0', '#f0b4e0', '#ffd0c8', '#fff0cc'],
          day: ['#7ac4ff', '#b4d4ff', '#ecd0ff', '#ffe4f4'],
          dusk: ['#4a3a9c', '#a0509c', '#f07aa0', '#ffc48a'],
        },
        water: {
          night: ['#8a6ac8', '#4a4aa8', '#243880', '#141c50'],
          dawn: ['#ffd0dc', '#d0a8e0', '#7a94d8', '#40609c'],
          day: ['#f0d4fa', '#a0d4f4', '#58b8d8', '#2a86ac'],
          dusk: ['#ffb0a0', '#d070a8', '#6a509c', '#2c2a6a'],
        },
        far,
        near,
        front,
      },
    },
    fish,
    text: {
      en: {
        'perk.faprincess': 'Sits on her shell at dawn and dusk, or under a rainbow',
        'perk.fatitania': 'Holds court at night, or while stars are falling',
        'perk.faunicorn': 'Swims in on clear days and rainbows',
        'perk.facloudwhale': 'Drifts by with its palace on fair or windy mornings and days',
        'perk.fatiensua': 'Glows in Fairy Cove at dusk, at night and in mist',
      },
      vi: {
        'perk.faprincess': 'Ngồi trên vỏ sò lúc bình minh, hoàng hôn hoặc khi có cầu vồng',
        'perk.fatitania': 'Thiết triều vào ban đêm hoặc khi có mưa sao băng',
        'perk.faunicorn': 'Bơi tới khi trời quang hoặc có cầu vồng',
        'perk.facloudwhale': 'Chở lâu đài trôi qua vào bình minh và ban ngày khi trời đẹp, có gió hoặc cầu vồng',
        'perk.fatiensua': 'Tỏa sáng ở Vịnh Tiên Cảnh lúc hoàng hôn, ban đêm và khi có sương',
      },
    },
    art,
    swim: { fabubble: ['bob', 0.03], fagummy: ['bob', 0.03], fabutton: ['bob', 0.03], fadew: ['bob', 0.03], fablush: ['bob', 0.03], facandy: ['bob', 0.03], faribbon: ['bob', 0.03], fastar: ['bob', 0.03], facrab: ['bob', 0.03], fachime: ['bob', 0.03], fasnail: ['bob', 0.03], fablossom: ['bob', 0.03], fasnow: ['bob', 0.03], farainbow: ['bob', 0.03], fabunny: ['bob', 0.03], falantern: ['bob', 0.03], fatooth: ['bob', 0.03], faturtle: ['bob', 0.03], facat: ['bob', 0.03], fafrog: ['bob', 0.03], famoon: ['bob', 0.03], fajelly: ['bob', 0.03], fafairy: ['bob', 0.03], fabetien: ['body', 0.03, 0.5, 0.8], faprincess: ['body', 0.026, 0.55, 0.8], fatitania: ['bob', 0.025], faunicorn: ['bob', 0.03], facloudwhale: ['body', 0.02, 0.5, 0.7], faneptune: ['body', 0.032, 0.52, 0.9] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

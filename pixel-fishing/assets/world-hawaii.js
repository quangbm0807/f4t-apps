// Pixel Fishing map pack: Hawaii (map 'hawaii', fish ha…). Tools: world-brush.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush) require('./world-brush.js');
  const TAU = Math.PI * 2;
  const { mix, AMB, poly, blob } = W.brush.scene;

  // ================================================================ the scene
  function far(c, E) {
    const { W: w, HZ, ph, h: K } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    // the volcano, wide and calm, with fire at the top
    const x = w * (w < 480 ? 0.72 : 0.68);
    const y = HZ - 104 * s;
    const hot = E.dark;
    c.drawImage(K.glow('#ff8a4a', 128), x - 90 * s, y - 80 * s, 180 * s, 130 * s);
    const r = K.rng(515);
    for (let i = 0; i < 13; i++) {
      const q = i / 12;
      K.ell(c, x + (q * 74 + Math.sin(i * 1.7) * 7) * s, y - (4 + q * 62) * s, (8 + q * 19) * s, (6 + q * 11) * s, K.rgba(a(mix('#ffb89a', '#e4dcec', Math.min(1, q * 1.6))), 0.5 - q * 0.26));
    }
    c.fillStyle = K.lin(c, y, HZ, [[0, a('#6a5a78')], [0.55, a('#6f8a94')], [1, a('#8ab8a8')]]);
    c.beginPath();
    c.moveTo(x - 260 * s, HZ + 3);
    c.bezierCurveTo(x - 130 * s, HZ - 18 * s, x - 62 * s, y + 24 * s, x - 21 * s, y);
    c.quadraticCurveTo(x, y + 7 * s, x + 21 * s, y);
    c.bezierCurveTo(x + 62 * s, y + 24 * s, x + 130 * s, HZ - 18 * s, x + 260 * s, HZ + 3);
    c.fill();
    K.ell(c, x, y + 1.5 * s, 20 * s, 3.6 * s, hot ? '#ffb04a' : a('#ff7a3a'));
    // rivers of lava
    c.lineCap = 'round';
    c.lineJoin = 'round';
    [[0, 3, -5, 22, 2, 40, -9, 62, -7, 101], [9, 3, 15, 24, 31, 40, 36, 58], [-9, 3, -21, 24, -30, 34]].forEach(p => [['#ff5a2a', 4.6], ['#ffd06a', 1.8]].forEach(([q, k]) => {
      c.strokeStyle = hot ? q : a(q);
      c.lineWidth = k * s;
      c.beginPath();
      for (let i = 0; i < p.length; i += 2) c.lineTo(x + p[i] * s, y + p[i + 1] * s);
      c.stroke();
    }));
    for (let i = 0; i < 9; i++) K.ell(c, x + (r() - 0.5) * 40 * s, y - r() * 26 * s, 1.3 * s, 1.3 * s, '#ffd86a');
    // far islands
    [[0.4, 90, 17], [0.96, 120, 26]].forEach(([u, iw, ih]) => {
      c.fillStyle = a('#a0c4cc');
      c.beginPath();
      c.moveTo(w * u - iw * s, HZ + 3);
      c.quadraticCurveTo(w * u - iw * 0.2 * s, HZ - ih * 2 * s, w * u + iw * s, HZ + 3);
      c.fill();
    });
  }
  function frond(c, x, y, a, l, col) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(l * 0.5, -l * 0.3, l, l * 0.2);
    for (let i = 7; i > 0; i--) {
      const u = i / 8;
      const py = -l * 0.3 * 2 * u * (1 - u) + l * 0.2 * u * u;
      c.lineTo(l * u + l * 0.02, py + l * 0.17 * Math.sin(u * Math.PI));
      c.lineTo(l * u - l * 0.05, py + l * 0.045);
    }
    c.fill();
    c.restore();
  }
  function palm(c, E, x, y, h, lean) {
    const a = AMB[E.ph];
    const tx = x + lean * h;
    const ty = y - h;
    c.strokeStyle = a('#8a6244');
    c.lineWidth = h * 0.062;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + lean * h * 0.15, y - h * 0.6, tx, ty);
    c.stroke();
    c.strokeStyle = a('#b88a60');
    c.lineWidth = h * 0.022;
    c.stroke();
    [-3.0, -2.55, -2.1, -1.45, -0.95, -0.45, 0.0, 0.42, 2.75].forEach((q, i) => {
      if (Math.abs(q) > 1.57) {
        c.save();
        c.translate(tx, ty);
        c.scale(-1, 1);
        frond(c, 0, 0, Math.PI - Math.abs(q) > 0 ? -(Math.PI - Math.abs(q)) * (q < 0 ? 1 : -1) : 0, h * 0.46, a(['#2a8a4a', '#48b060', '#1f7244'][i % 3]));
        c.restore();
      } else frond(c, tx, ty, q, h * 0.46, a(['#2a8a4a', '#48b060', '#1f7244'][i % 3]));
    });
    [[-0.03, 0.02], [0.03, 0.03], [0, 0.05]].forEach(([dx, dy]) => E.h.ell(c, tx + dx * h, ty + dy * h, h * 0.032, h * 0.034, a('#6a4428')));
  }
  function near(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    const cw = Math.min(w * 0.46, 350 * s);
    const r = K.rng(2718);
    // the green pleated cliffs of the Na Pali coast
    const top = u => HZ - 96 * s * (1 - u) ** 0.75 * (0.82 + 0.18 * Math.sin(u * 17 + 1)) - 5 * s;
    c.fillStyle = K.lin(c, HZ - 100 * s, HZ + 8, [[0, a('#5ab868')], [0.6, a('#2f8a58')], [1, a('#2a5e50')]]);
    c.beginPath();
    c.moveTo(-4, HZ + 9);
    for (let i = 0; i <= 50; i++) c.lineTo((cw * i) / 50, top(i / 50));
    c.lineTo(cw + 8, HZ + 9);
    c.fill();
    for (let i = 0; i < 12; i++) {
      const u = i / 12.5;
      const px = cw * u;
      const py = top(u);
      const wd = (15 + r() * 7) * s;
      poly(c, K.rgba(a('#a8e88a'), 0.42), px, py + 1, px - wd * 0.55, HZ + 8, px + wd * 0.12, HZ + 8);
      poly(c, K.rgba(a('#123c40'), 0.32), px, py + 1, px + wd * 0.12, HZ + 8, px + wd * 0.95, HZ + 8);
    }
    // two waterfalls
    [[0.17, 0.2, 5], [0.36, 0.26, 3.4]].forEach(([u, d, q]) => {
      const px = cw * u;
      const py = top(u) + (HZ - top(u)) * d;
      c.fillStyle = K.lin(c, py, HZ, [[0, a('#ffffff')], [1, K.rgba(a('#d8f4ff'), 0.8)]]);
      c.beginPath();
      c.moveTo(px - q * 0.4 * s, py);
      c.lineTo(px + q * 0.4 * s, py);
      c.lineTo(px + q * 0.8 * s, HZ + 2);
      c.lineTo(px - q * 0.8 * s, HZ + 2);
      c.fill();
      for (let i = 0; i < 5; i++) K.ell(c, px + (r() - 0.5) * q * 4 * s, HZ + 1, q * 1.1 * s, q * 0.6 * s, 'rgba(255,255,255,.4)');
    });
    // the beach, a thatched hut, boards standing in the sand
    const sand = (x0, x1, hh) => {
      c.fillStyle = K.lin(c, HZ - hh, HZ + 9, [[0, a('#fff0c8')], [1, a('#d8b07a')]]);
      c.beginPath();
      c.moveTo(x0, HZ + 9);
      c.quadraticCurveTo((x0 + x1) / 2, HZ - hh * 2, x1, HZ + 9);
      c.fill();
    };
    sand(cw * 0.42, cw * 1.3, 11 * s);
    const hx = cw * 0.86;
    const hy = HZ - 5 * s;
    if (E.dark) c.drawImage(K.glow('#ffc86a', 64), hx - 36 * s, hy - 46 * s, 72 * s, 60 * s);
    c.fillStyle = a('#a87444');
    c.fillRect(hx - 15 * s, hy - 15 * s, 30 * s, 17 * s);
    c.fillStyle = E.dark ? '#ffd87a' : a('#5a3a28');
    c.fillRect(hx - 5 * s, hy - 11 * s, 10 * s, 13 * s);
    blob(c, a('#d8a858'), hx - 24 * s, hy - 13 * s, hx - 11 * s, hy - 25 * s, hx, hy - 33 * s, hx + 11 * s, hy - 25 * s, hx + 24 * s, hy - 13 * s, hx, hy - 15 * s);
    for (let i = -4; i <= 4; i++) {
      c.strokeStyle = K.rgba(a('#8a5a28'), 0.6);
      c.lineWidth = 0.9 * s;
      c.beginPath();
      c.moveTo(hx + i * 1.4 * s, hy - 30 * s);
      c.lineTo(hx + i * 5 * s, hy - 14 * s);
      c.stroke();
    }
    [['#ff6a5a', 27, 0.08], ['#3ac0d8', 35, -0.06], ['#ffd04a', 43, 0.05]].forEach(([q, dx, t]) => {
      c.save();
      c.translate(hx + dx * s, hy + 3 * s);
      c.rotate(t);
      K.ell(c, 0, -14 * s, 3.4 * s, 15 * s, a(q));
      K.ell(c, 0, -14 * s, 0.8 * s, 13 * s, a('#ffffff'));
      c.restore();
    });
    palm(c, E, cw * 0.63, HZ + 2, 74 * s, 0.2);
    palm(c, E, cw * 0.72, HZ + 3, 54 * s, -0.16);
    palm(c, E, cw * 1.03, HZ + 3, 48 * s, 0.26);
    // the right shore
    sand(w - Math.min(w * 0.2, 150 * s), w + 90 * s, 10 * s);
    palm(c, E, w - 22 * s, HZ + 2, 80 * s, -0.24);
    palm(c, E, w - 52 * s, HZ + 3, 52 * s, 0.12);
    for (let i = 0; i < 10; i++) {
      const px = i < 6 ? cw * (0.5 + r() * 0.24) : w - r() * 70 * s;
      const q = a(['#ff5a7a', '#ffd04a', '#ff8ab8'][i % 3]);
      for (let k = 0; k < 5; k++) K.ell(c, px + Math.cos(k * 1.26) * 2 * s, HZ - 2 * s + Math.sin(k * 1.26) * 1.7 * s, 1.5 * s, 1.3 * s, q);
    }
  }
  // an outrigger canoe with a crab-claw sail
  function canoe(c, E, x, y, z, sail) {
    const K = E.h;
    const a = AMB[E.ph];
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    K.ell(c, 0, 10, 46, 4.6, 'rgba(10,30,60,.24)');
    poly(c, a('#7a4424'), 2, 3, 6, 3, 5, -48, 3, -48);
    c.fillStyle = K.lin(c, -52, 0, [[0, a(sail)], [1, a(mix(sail, '#ffffff', 0.4))]]);
    c.beginPath();
    c.moveTo(-3, 0);
    c.quadraticCurveTo(-24, -26, -16, -54);
    c.quadraticCurveTo(2, -38, 26, -48);
    c.quadraticCurveTo(24, -18, -3, 0);
    c.fill();
    c.strokeStyle = K.rgba(a('#ffffff'), 0.8);
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-14, -34);
    c.quadraticCurveTo(4, -22, 20, -30);
    c.stroke();
    c.strokeStyle = a('#a8683a');
    c.lineWidth = 2;
    [-14, 14].forEach(q => {
      c.beginPath();
      c.moveTo(q, 2);
      c.quadraticCurveTo(q + 3, 6, q + 5, 12);
      c.stroke();
    });
    blob(c, a('#8a4a26'), -44, -5, -34, 1, 0, 1, 34, 1, 46, -7, 36, 9, 0, 11, -34, 9);
    c.strokeStyle = a('#ffd87a');
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-37, 3);
    c.quadraticCurveTo(0, 6, 38, 2);
    c.stroke();
    K.ell(c, 5, 13, 32, 2.6, a('#c88a4a'));
    c.restore();
  }
  function front(c, E) {
    const { W: w, HZ } = E;
    canoe(c, E, w * 0.55, HZ + 46, 0.84, '#ff7a5a');
    canoe(c, E, w * 0.85, HZ + 27, 0.5, '#ffc84a');
    if (w >= 1000) canoe(c, E, w * 0.24, HZ + 72, 1, '#3ab8c8');
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { grad, rad, shade, blob, within, put, star, gem, bloom, leaf, heartTail, sideFin, paddle, toon, real, mermaid, vein, trace } = B;
    const { rgba, at, off, strip, flesh, shine, scales, fan, veil, ridge, dot, lamp, line, sparks, through, face, eye, PAINT, FX, flat } = h;
    const P = B.poly;
    const A = {};
    const R = (id, D) => (A[id] = (c, sp) => real(c, sp, D));

    // ---- the reef, as divers know it
    R('hamanini', { p: 'disc', h: 0.2, x: [-0.38, 0.26], tail: ['cut', 0.15, 0.13], dor: [[0.2, 0.92, 0.055, 0.6, 14]], anal: [[0.44, 0.92, 0.05, 0.6, 10]], pec: [0.27, -0.1, 0.11], eye: [0.15, 0.36, 0.022],
      marks: M => [0.15, 0.3, 0.46, 0.62, 0.78, 0.94].forEach(t => M.bar(t, 0.011, '#23281e')) });
    R('hatangvang', { p: [[0, 0.1], [0.08, 0.2], [0.18, 0.55], [0.34, 0.95], [0.5, 1], [0.7, 0.84], [0.88, 0.3], [0.95, 0.14], [1, 0.14]], h: 0.21, x: [-0.42, 0.25], tail: ['cut', 0.16, 0.13], dor: [[0.24, 0.94, 0.12, 0.5, 14]], anal: [[0.4, 0.94, 0.11, 0.5, 12]], pec: [0.32, -0.05, 0.12], eye: [0.21, 0.42, 0.02, '#fff6c0'], sc: 0,
      over: (c, M) => line(c, '#ffffff', 0.014, ...M.T(0.955, 0), ...M.T(0.97, 0), ...M.T(0.995, 0)) });
    R('hakikakapu', { p: 'disc', h: 0.22, x: [-0.4, 0.24], tail: ['cut', 0.13, 0.11], dor: [[0.2, 0.93, 0.055, 0.5, 14]], anal: [[0.46, 0.93, 0.055, 0.5, 10]], pec: [0.3, -0.1, 0.1], eye: [0.14, 0.32, 0.022, '#c8d0e0'],
      marks(M) {
        for (let i = 0; i < 9; i++) line(M.c, rgba('#c8681a', 0.6), 0.009, -0.28 + i * 0.06, 0.24, -0.2 + i * 0.06, 0.02, -0.05 + i * 0.06, -0.24);
        M.bar(0.135, 0.05, '#1a1420', 1, -0.6);
        M.bar(0.205, 0.022, '#ffffff', 1, -0.1);
        blob(M.c, '#1a1420', ...M.T(0.24, 1), ...M.T(0.36, 1), ...M.T(0.31, 0.3), ...M.T(0.23, 0.05));
        M.bar(0.93, 0.03, '#1a1420');
      } });
    R('haweke', { p: 'long', h: 0.1, tail: ['fork', 0.17, 0.12], dor: [[0.28, 0.44, 0.09, 0.4, 6, null, null, 0.8].map(v => v || undefined), [0.6, 0.76, 0.06, 0.6, 6]], anal: [[0.64, 0.78, 0.055, 0.6, 5]], pel: [0.32, 0.09], pec: [0.27, -0.25, 0.1], eye: [0.13, 0.42, 0.021],
      marks: M => M.run('#ffd23a', 0.026, 0.12, 0.14, 1),
      over: c => [0, 1].forEach(i => line(c, '#ffe8c0', 0.012, -0.37 + i * 0.02, 0.05, -0.38 + i * 0.03, 0.11, -0.33 + i * 0.04, 0.14)) });
    R('hamamo', { p: 'disc', h: 0.17, x: [-0.37, 0.24], tail: ['fork', 0.15, 0.13], dor: [[0.24, 0.9, 0.06, 0.7, 12]], anal: [[0.58, 0.88, 0.06, 0.7, 8]], pel: [0.34, 0.1], pec: [0.29, -0.05, 0.11], eye: [0.14, 0.3, 0.025, '#e8ecf4'], sa: 0.42,
      marks: M => [0.26, 0.42, 0.58, 0.74, 0.89].forEach(t => M.bar(t, 0.024, '#1c2838', 1, -0.65)) });
    R('haaholehole', { p: 'oval', h: 0.15, x: [-0.4, 0.25], tail: ['fork', 0.17, 0.15, '#c8d4e0', '#28303e'], dor: [[0.26, 0.86, 0.08, 0.6, 12]], anal: [[0.6, 0.86, 0.06, 0.6, 8]], pel: [0.35, 0.08], pec: [0.27, -0.1, 0.1], eye: [0.13, 0.2, 0.036, '#f4f8ff'], sa: 0.4 });

    // ---- the state fish: blue lips, a black wedge, a golden chevron
    R('hahumu', { p: [[0, 0.12], [0.1, 0.36], [0.28, 0.78], [0.48, 1], [0.66, 0.82], [0.86, 0.32], [0.94, 0.22], [1, 0.22]], h: 0.185, x: [-0.42, 0.25], tail: ['cut', 0.15, 0.12], dor: [[0.36, 0.44, 0.1, 0.2, 3], [0.55, 0.88, 0.09, 0.6, 12]], anal: [[0.56, 0.88, 0.085, 0.6, 12]], pec: [0.36, 0.0, 0.08], eye: [0.29, 0.6, 0.022, '#ff9a3a'], gill: 0, mouth: [0.03, 0],
      marks(M) {
        const c = M.c;
        blob(c, '#1a1a2a', ...M.T(0.25, 1.1), ...M.T(0.4, 1.1), ...M.T(0.47, 0.1), ...M.T(0.66, -1.1), ...M.T(0.46, -1.1), ...M.T(0.32, 0));
        line(c, '#5ad0f0', 0.012, ...M.T(0.24, 1), ...M.T(0.27, 0.2), ...M.T(0.34, -0.3));
        line(c, '#5ad0f0', 0.009, ...M.T(0.41, 1), ...M.T(0.42, 0.6), ...M.T(0.45, 0.2));
        P(c, '#1a1a2a', ...M.T(0.72, 0), ...M.T(1, 0.95), ...M.T(1, -0.95));
        line(c, '#ffc83a', 0.016, ...M.T(1, 1), ...M.T(0.82, 0.5), ...M.T(0.68, 0));
        line(c, '#ffc83a', 0.016, ...M.T(1, -1), ...M.T(0.82, -0.5), ...M.T(0.68, 0));
        line(c, '#5ad0f0', 0.02, ...M.T(0.025, 1), ...M.T(0.03, 0), ...M.T(0.025, -1));
        line(c, '#ff5a3a', 0.02, ...M.T(0.33, -0.1), ...M.T(0.36, -0.3), ...M.T(0.36, -0.5));
      } });
    // Moorish idol: long snout, two black bands, a trailing banner of a fin
    A.haidol = (c, sp) => {
      veil(c, -0.02, -0.21, -0.2, 0.62, 0.026, '#ffffff', { ph: 1, tip: '#ffffff', a: 1, end: 0.8, lines: 1, amp: 0.13 });
      real(c, sp, { p: [[0, 0.09], [0.1, 0.13], [0.2, 0.42], [0.36, 0.95], [0.52, 1], [0.72, 0.84], [0.9, 0.24], [0.95, 0.15], [1, 0.15]], h: 0.225, x: [-0.42, 0.22], tail: ['cut', 0.13, 0.11, '#1a1a24', '#1a1a24'], dor: [[0.32, 0.92, 0.12, 0.8, 12, '#ffe05a', '#ffffff', 0.85]], anal: [[0.45, 0.92, 0.13, 0.8, 12, '#1a1a24', '#ffffff', 0.85]], pec: [0.36, -0.1, 0.09, '#2a2a3a', '#5a5a6a'], eye: [0.235, 0.35, 0.021, '#ff9a4a'], sc: 0, gill: 0,
        marks(M) {
          M.bar(0.3, 0.1, '#1a1a24');
          M.bar(0.84, 0.085, '#1a1a24');
          M.bar(0.64, 0.1, '#ffe05a');
          M.bar(0.41, 0.012, '#ffffff');
          M.bar(0.94, 0.012, '#ffffff');
          blob(M.c, '#ff9a3a', ...M.T(0.1, 0.9), ...M.T(0.17, 0.75), ...M.T(0.15, 0));
        } });
    };
    // Achilles tang: velvet black, a flame drop by the tail
    R('haachilles', { p: 'disc', h: 0.19, x: [-0.39, 0.25], tail: ['lune', 0.17, 0.16, '#ff7a2a', '#ffffff'], dor: [[0.2, 0.94, 0.06, 0.6, 14, '#14121e', '#5ac8f0']], anal: [[0.44, 0.94, 0.06, 0.6, 12, '#14121e', '#5ac8f0']], pec: [0.3, -0.05, 0.11, '#2a2436', '#6a5a7a'], eye: [0.15, 0.4, 0.02, '#e8a04a'], sc: 0,
      marks(M) {
        blob(M.c, '#ff6a1a', ...M.T(0.68, 0.02), ...M.T(0.8, 0.5), ...M.T(0.93, 0.7), ...M.T(0.97, 0), ...M.T(0.93, -0.7), ...M.T(0.8, -0.5));
        blob(M.c, '#ffb04a', ...M.T(0.76, 0.0), ...M.T(0.86, 0.26), ...M.T(0.93, 0), ...M.T(0.86, -0.26));
        line(M.c, '#ffffff', 0.014, ...M.T(0.22, 0.2), ...M.T(0.245, -0.1), ...M.T(0.21, -0.4));
      } });
    // shave ice in a paper cone
    A.hadabao = (c, sp) => {
      heartTail(c, 0.22, -0.05, 1, sp.fin, sp.tip);
      blob(c, '#ffffff', -0.2, 0.05, 0.2, 0.05, 0.02, 0.38, -0.02, 0.38);
      within(c, () => trace(c, [-0.2, 0.05, 0.2, 0.05, 0.02, 0.38, -0.02, 0.38]), () => [-0.14, -0.04, 0.06, 0.16].forEach((x, i) => P(c, ['#ff7a9a', '#5ac8e8', '#ffd04a', '#8ad86a'][i], x - 0.03, 0, x + 0.03, 0, 0.012, 0.4, -0.012, 0.4)));
      const dome = () => { c.beginPath(); c.arc(0, -0.07, 0.25, 0, TAU); };
      within(c, dome, () => {
        [['#ff5a7a', -0.3], ['#ffc83a', -0.12], ['#4ab8f0', 0.06]].forEach(([q, x]) => { c.fillStyle = q; c.fillRect(x, -0.4, 0.2, 0.7); });
        for (let i = 0; i < 40; i++) dot(c, -0.24 + ((i * 37) % 48) / 100, -0.31 + ((i * 23) % 48) / 100, 0.014, 0.011, 'rgba(255,255,255,.4)');
        dot(c, -0.1, -0.2, 0.12, 0.06, 'rgba(255,255,255,.35)');
      });
      face(c, 'happy', -0.06, -0.04, 1);
      put(c, 0.13, -0.27, 0.5, 1, () => { P(c, '#ff6a5a', -0.12, 0, 0, -0.1, 0.12, 0); P(c, '#fff0d8', -0.04, 0, 0, -0.1, 0.04, 0); line(c, '#c88a4a', 0.012, 0, 0, 0, 0.05, 0, 0.1); });
    };
    // a ukulele with fins
    A.haukulele = (c, sp) => {
      fan(c, 0.33, 0.02, -0.7, 0.7, 0.2, sp.fin, { n: 6, tip: sp.tip, ta: 1, notch: 0.2, root: 0.04 });
      c.fillStyle = '#6a3a1c';
      c.fillRect(-0.62, -0.035, 0.42, 0.07);
      blob(c, '#8a4e26', -0.6, -0.06, -0.72, -0.055, -0.74, 0, -0.72, 0.055, -0.6, 0.06);
      [[-0.68, -0.075], [-0.63, -0.075], [-0.68, 0.075], [-0.63, 0.075]].forEach(([x, y]) => gem(c, x, y, 0.017, '#ffe9b0'));
      const b = () => trace(c, [-0.24, 0, -0.2, -0.14, -0.08, -0.16, 0.0, -0.115, 0.1, -0.19, 0.28, -0.19, 0.38, 0, 0.28, 0.19, 0.1, 0.19, 0.0, 0.115, -0.08, 0.16, -0.2, 0.14]);
      b();
      c.fillStyle = sp.top;
      c.fill();
      put(c, 0.005, 0, 0, 0.94, () => { b(); c.fillStyle = rad(c, 0, -0.1, 0.45, shade(sp.body, 1.25), sp.body, sp.top); c.fill(); });
      dot(c, 0.02, 0, 0.066, 0.066, '#4a2412');
      [-0.02, -0.007, 0.007, 0.02].forEach(y => line(c, '#fff8e0', 0.005, -0.66, y, -0.2, y, 0.26, y));
      c.fillStyle = '#4a2412';
      c.fillRect(0.25, -0.05, 0.026, 0.1);
      [-0.55, -0.48, -0.41, -0.34, -0.28].forEach(x => line(c, '#ffd87a', 0.006, x, -0.033, x, 0, x, 0.033));
      face(c, 'happy', 0.18, 0.1, 0.62);
      bloom(c, 0.24, -0.12, 0.05, '#ff6a8a', '#ffe06a');
      fan(c, 0.06, -0.17, -1.9, -0.7, 0.12, sp.fin, { n: 5, tip: sp.tip, ta: 1, root: 0.04 });
      [[-0.32, -0.2], [-0.12, -0.3]].forEach(([x, y]) => { dot(c, x, y, 0.028, 0.02, '#ffe48a'); line(c, '#ffe48a', 0.011, x + 0.024, y, x + 0.024, y - 0.05, x + 0.024, y - 0.09); line(c, '#ffe48a', 0.014, x + 0.024, y - 0.09, x + 0.05, y - 0.08, x + 0.056, y - 0.05); });
    };
    // ---- rare
    R('haflame', { p: 'oval', h: 0.185, x: [-0.36, 0.24], tail: ['round', 0.15, 0.13], dor: [[0.18, 0.93, 0.08, 0.7, 14, '#ff4a1a', '#2a4ae0']], anal: [[0.48, 0.93, 0.08, 0.7, 10, '#ff4a1a', '#2a4ae0']], pel: [0.36, 0.13], pec: [0.29, -0.1, 0.11, '#ffb04a', '#ffe08a'], eye: [0.14, 0.26, 0.027, '#ffe08a'], sa: 0.4,
      marks(M) {
        M.bar(0.52, 0.14, 'rgba(255,170,40,.55)', 0.7, -0.75);
        [0.27, 0.4, 0.52, 0.64, 0.76].forEach((t, i) => M.bar(t, 0.02, '#2a0e14', i ? 0.8 : 0.4, -0.7));
      } });
    // dragon moray: horns, a hooked jaw, rust and white spots
    A.hamoray = (c, sp) => {
      const S = through([[-0.42, -0.1, 0.066], [-0.28, -0.07, 0.085], [-0.1, 0.09, 0.088], [0.12, 0.13, 0.08], [0.32, -0.02, 0.066], [0.5, -0.09, 0.046], [0.64, 0.02, 0.016]], 130);
      ridge(c, S, 0.12, 1, u => 0.05 * (1 - u * 0.4), sp.fin, { rays: 26, tip: sp.tip, cut: 0.08, lean: 0.7, ta: 1 });
      flesh(c, S, sp);
      within(c, () => strip(c, S, -1, 1), () => {
        for (let i = 0; i < 52; i++) {
          const q = off(at(S, 0.05 + i * 0.0182), 0.75 - ((i * 7) % 5) * 0.38);
          dot(c, ...q, 0.022, 0.019, '#5a1c10');
          dot(c, ...q, 0.015, 0.012, '#fff4e0');
        }
      });
      shine(c, S, 0.35, 0.05, 0.9);
      blob(c, '#7a1020', -0.47, -0.1, -0.56, -0.12, -0.6, -0.07, -0.54, -0.03, -0.46, -0.05);
      blob(c, sp.body, -0.4, -0.17, -0.5, -0.165, -0.585, -0.155, -0.635, -0.12, -0.6, -0.105, -0.53, -0.115, -0.44, -0.08);
      blob(c, sp.body, -0.4, -0.035, -0.5, -0.03, -0.585, -0.045, -0.625, -0.08, -0.595, -0.03, -0.5, 0.01, -0.4, 0.0);
      [-0.6, -0.565, -0.53].forEach(x => { P(c, '#ffffff', x - 0.009, -0.115, x + 0.009, -0.115, x, -0.082); P(c, '#ffffff', x - 0.002, -0.04, x + 0.016, -0.036, x + 0.006, -0.067); });
      [[-0.6, -0.15, -2.0, 0.05], [-0.47, -0.165, -1.35, 0.1], [-0.43, -0.17, -1.1, 0.08]].forEach(([x, y, a, l]) => leaf(c, x, y, a, l, 0.012, '#ff8a3a', '#ffe08a'));
      eye(c, -0.51, -0.14, 0.018, '#ffe06a');
    };
    // a fish in a grass skirt and a garland
    A.hahula = toon({}, {
      under: c => { for (let i = 0; i < 17; i++) { const x = -0.24 + i * 0.03; leaf(c, x, 0.12, 1.57 + x * -0.9 * -1, 0.24, 0.02, i % 2 ? '#3a9a3a' : '#7ac84a', '#d8f08a'); } },
      kind: 'happy', at: [-0.1, -0.05],
      over(c) {
        for (let i = 0; i < 15; i++) { const x = -0.255 + i * 0.036; leaf(c, x, 0.115 + Math.sin((i / 14) * Math.PI) * 0.035, 1.57 + x * 0.9, 0.2, 0.021, i % 2 ? '#4aaa3a' : '#8ad04a', '#e8f49a'); }
        for (let i = 0; i < 9; i++) bloom(c, -0.265 + i * 0.066, 0.09 + Math.sin((i / 8) * Math.PI) * 0.06, 0.044, ['#ff5a8a', '#ffd04a', '#ffffff'][i % 3], '#ff9a2a');
        bloom(c, 0.1, -0.21, 0.085, '#ff4a7a', '#ffe06a');
        leaf(c, 0.16, -0.19, -0.3, 0.1, 0.03, '#2a8a3a', '#8ae05a');
      },
    });
    // a surfboard, riding its own wave
    A.halansong = (c, sp) => {
      blob(c, grad(c, 0, -0.1, 0, 0.36, '#c8f8ff', '#4ac0e8', '#1a7ac8'), -0.55, 0.3, -0.36, 0.14, -0.1, 0.13, 0.2, 0.05, 0.36, -0.16, 0.56, -0.18, 0.6, -0.04, 0.47, -0.07, 0.45, 0.08, 0.58, 0.3, 0.1, 0.36);
      [[0.38, -0.17], [0.46, -0.2], [0.54, -0.18], [0.6, -0.1], [0.58, -0.03]].forEach(([x, y], i) => dot(c, x, y, 0.05 - (i % 2) * 0.012, 0.042, '#ffffff'));
      put(c, -0.06, 0.02, -0.22, 1, () => {
        fan(c, 0.3, 0.0, -0.7, 0.7, 0.18, sp.fin, { n: 5, tip: sp.tip, ta: 1, notch: 0.2, root: 0.04 });
        const b = () => trace(c, [-0.44, 0, -0.32, -0.095, -0.05, -0.13, 0.22, -0.11, 0.35, -0.05, 0.35, 0.05, 0.22, 0.11, -0.05, 0.13, -0.32, 0.095]);
        b();
        c.fillStyle = grad(c, 0, -0.13, 0, 0.13, shade(sp.body, 1.3), sp.body, sp.top);
        c.fill();
        within(c, b, () => {
          [['#ffffff', 0.1, 0.06], ['#ff5a6a', 0.17, 0.05], ['#ffffff', 0.23, 0.02]].forEach(([q, x, wd]) => { c.fillStyle = q; c.fillRect(x, -0.2, wd, 0.4); });
          line(c, 'rgba(255,255,255,.75)', 0.012, -0.44, 0, -0.1, 0, 0.36, 0);
        });
        bloom(c, 0.04, 0.0, 0.06, '#ff8ab0', '#ffe06a');
        face(c, 'happy', -0.18, 0.0, 0.85);
        fan(c, 0.24, -0.1, -1.7, -0.7, 0.14, sp.fin, { n: 4, tip: sp.tip, ta: 1, root: 0.03 });
      });
      [[-0.5, 0.2, 0.03], [-0.42, 0.29, 0.024], [0.22, 0.27, 0.03], [-0.1, 0.33, 0.02]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.7, 'rgba(255,255,255,.75)'));
    };
    // spectacled parrotfish: beak, blue-green scales, a dark band across the eyes
    R('hauhu', { p: 'blunt', h: 0.165, x: [-0.42, 0.26], tail: ['lune', 0.18, 0.16], dor: [[0.22, 0.9, 0.065, 0.6, 14, '#ff8a9a', '#5ae0e8']], anal: [[0.56, 0.9, 0.055, 0.6, 10, '#ff8a9a', '#5ae0e8']], pel: [0.34, 0.09], pec: [0.29, -0.1, 0.13, '#5a7ae8', '#a8e8ff'], eye: [0.15, 0.36, 0.022, '#ffd86a'], sa: 0.7, sc: '#e87a8a', rows: 7, mouth: [0.0, 0],
      marks: M => blob(M.c, '#1f5a7a', ...M.T(0.02, 0.7), ...M.T(0.12, 0.65), ...M.T(0.3, 0.75), ...M.T(0.3, 0.45), ...M.T(0.14, 0.12), ...M.T(0.02, 0.3)),
      over(c, M) {
        const [x, y] = M.T(0, 0);
        blob(c, '#f0fffa', x - 0.022, y - 0.03, x + 0.03, y - 0.045, x + 0.045, y, x + 0.03, y + 0.045, x - 0.022, y + 0.03);
        line(c, '#1f5a6a', 0.007, x - 0.025, y, x + 0.01, y + 0.004, x + 0.05, y);
      } });

    // ---- epic
    // honu, the green sea turtle, a garland on its neck
    A.hahonu = (c, sp) => {
      paddle(c, 0.24, 0.1, 0.45, 0.2, 0.1, shade(sp.body, 0.7), sp.tip);
      paddle(c, -0.13, -0.04, -0.85, 0.27, 0.12, shade(sp.body, 0.7), sp.tip);
      const N = through([[-0.5, 0.0, 0.05], [-0.42, -0.02, 0.078], [-0.32, 0.01, 0.07], [-0.2, 0.05, 0.085]], 50);
      flesh(c, N, sp);
      for (let i = 0; i < 12; i++) dot(c, ...off(at(N, 0.2 + ((i * 23) % 76) / 100), -0.2 + ((i * 41) % 105) / 100), 0.022, 0.017, rgba(sp.top, 0.75));
      line(c, shade(sp.top, 0.6), 0.008, -0.54, 0.018, -0.5, 0.035, -0.45, 0.022);
      dot(c, -0.445, -0.02, 0.026, 0.03, '#141a24');
      dot(c, -0.453, -0.031, 0.01, 0.011, '#ffffff');
      const sh = () => trace(c, [-0.28, 0.09, -0.24, -0.06, -0.08, -0.175, 0.1, -0.18, 0.27, -0.09, 0.38, 0.05, 0.36, 0.12, 0.1, 0.17, -0.16, 0.16]);
      sh();
      c.fillStyle = shade(sp.fin, 0.62);
      c.fill();
      within(c, sh, () => {
        [[-0.12, -0.05, 0.115], [0.06, -0.09, 0.12], [0.22, -0.03, 0.105], [-0.2, 0.08, 0.09], [-0.03, 0.08, 0.115], [0.15, 0.09, 0.11], [0.31, 0.08, 0.09]].forEach(([x, y, r], i) => {
          const H = [];
          for (let k = 0; k < 6; k++) H.push(x + Math.cos((k / 6) * TAU + 0.5) * r * 0.86, y + Math.sin((k / 6) * TAU + 0.5) * r * 0.74);
          c.beginPath();
          for (let k = 0; k < 12; k += 2) c.lineTo(H[k], H[k + 1]);
          c.closePath();
          c.fillStyle = rad(c, x - r * 0.2, y - r * 0.3, r, '#e0f09a', '#7ab84a', '#3a7a3a');
          c.fill();
          for (let k = 0; k < 5; k++) line(c, 'rgba(40,80,20,.35)', 0.007, x, y, x + Math.cos(k * 1.3 + i) * r * 0.3, y + Math.sin(k * 1.3 + i) * r * 0.3, x + Math.cos(k * 1.3 + i) * r * 0.66, y + Math.sin(k * 1.3 + i) * r * 0.58);
        });
        dot(c, 0.0, -0.13, 0.2, 0.026, 'rgba(255,255,255,.4)');
      });
      line(c, '#f0e8b0', 0.022, -0.25, 0.125, 0.05, 0.19, 0.36, 0.1);
      for (let i = 0; i < 7; i++) bloom(c, -0.315 + i * 0.012, -0.07 + i * 0.034, 0.036, ['#ff6a9a', '#ffffff', '#ffd04a'][i % 3], '#ff9a2a');
      paddle(c, -0.14, 0.1, 0.95, 0.34, 0.15, sp.body, sp.tip);
      paddle(c, 0.22, 0.14, 0.75, 0.18, 0.1, sp.body, sp.tip);
      FX.bubbles(c);
    };
    // the monk seal: silver, whiskered, half asleep
    A.haseal = (c, sp) => {
      const S = through([[-0.42, -0.02, 0.095], [-0.3, 0.0, 0.12], [-0.08, 0.06, 0.175], [0.16, 0.08, 0.14], [0.36, 0.02, 0.07], [0.46, -0.04, 0.036]], 100);
      const e = S[99];
      [-0.75, 0.25].forEach(d => paddle(c, e.x - 0.02, e.y, d, 0.24, 0.1, shade(sp.top, 0.9), sp.fin));
      paddle(c, -0.06, 0.16, 1.5, 0.18, 0.1, shade(sp.top, 0.7), sp.top);
      flesh(c, S, sp);
      within(c, () => strip(c, S, -1, 1), () => { for (let i = 0; i < 26; i++) dot(c, ...off(at(S, 0.25 + ((i * 29) % 65) / 100), 0.9 - ((i * 13) % 11) / 10), 0.012 + (i % 3) * 0.004, 0.008, rgba(sp.top, 0.35)); });
      shine(c, S, 0.45, 0.1, 0.85);
      dot(c, -0.41, -0.015, 0.105, 0.1, sp.top);
      dot(c, -0.415, 0.0, 0.098, 0.088, rad(c, -0.44, -0.04, 0.15, sp.fin, sp.body));
      dot(c, -0.485, 0.035, 0.066, 0.05, sp.belly);
      dot(c, -0.545, 0.005, 0.026, 0.019, '#2a2430');
      line(c, '#5a4a54', 0.009, -0.54, 0.024, -0.52, 0.062, -0.46, 0.052);
      [[-0.035, 0.02], [0, 0.03], [0.03, 0.035]].forEach(([a, b]) => line(c, 'rgba(255,255,255,.85)', 0.005, -0.5, 0.03, -0.56, 0.05 + a, -0.63, 0.06 + a * 2 + b * 0.3));
      dot(c, -0.42, -0.035, 0.034, 0.036, '#1c1824');
      dot(c, -0.43, -0.05, 0.012, 0.013, '#ffffff');
      dot(c, -0.39, 0.02, 0.034, 0.02, 'rgba(255,130,140,.4)');
      paddle(c, -0.18, 0.13, 1.05, 0.23, 0.12, sp.top, sp.fin);
      bloom(c, -0.33, -0.105, 0.052, '#ffd04a', '#ff7a2a');
      FX.bubbles(c);
    };
    // a carved tiki with fins
    A.hatiki = (c, sp) => {
      fan(c, 0.19, 0.03, -0.8, 0.8, 0.27, sp.fin, { n: 8, tip: sp.tip, ta: 1, notch: 0.2, root: 0.06 });
      fan(c, -0.02, 0.1, 2.7, 3.7, 0.33, sp.fin, { n: 5, tip: sp.tip, ta: 1, notch: 0.2, root: 0.05 });
      for (let i = 0; i < 9; i++) leaf(c, -0.17 + i * 0.043, -0.24, -2.35 + i * 0.2, 0.17, 0.034, ['#2a9a4a', '#ff6a3a', '#ffc83a'][i % 3], '#fff0a0');
      const b = () => trace(c, [-0.23, -0.24, 0.0, -0.27, 0.23, -0.24, 0.25, 0.0, 0.22, 0.3, 0.0, 0.33, -0.22, 0.3, -0.25, 0.0]);
      b();
      c.fillStyle = grad(c, -0.25, 0, 0.25, 0, shade(sp.body, 1.25), sp.body, sp.top);
      c.fill();
      within(c, b, () => {
        for (let i = 0; i < 9; i++) line(c, rgba(sp.top, 0.4), 0.007, -0.24 + i * 0.06, -0.3, -0.22 + i * 0.06, 0, -0.245 + i * 0.06, 0.35);
        [-0.19, 0.255].forEach(y => { line(c, sp.top, 0.02, -0.26, y, 0, y + 0.03, 0.26, y); for (let i = 0; i < 9; i++) P(c, '#ffd86a', -0.24 + i * 0.056, y + 0.052, -0.212 + i * 0.056, y + 0.022, -0.184 + i * 0.056, y + 0.052); });
      });
      // heavy brow, ring eyes, a wide grin
      blob(c, sp.top, -0.22, -0.1, -0.1, -0.14, 0, -0.085, 0.1, -0.14, 0.22, -0.1, 0.18, -0.055, 0, -0.03, -0.18, -0.055);
      [-0.115, 0.115].forEach(x => { dot(c, x, -0.015, 0.075, 0.07, '#fff4d0'); dot(c, x, -0.015, 0.053, 0.05, '#2ab89a'); dot(c, x, -0.012, 0.03, 0.032, '#1a1420'); dot(c, x - 0.014, -0.03, 0.012, 0.012, '#ffffff'); });
      blob(c, sp.top, -0.03, -0.03, 0.03, -0.03, 0.055, 0.075, 0, 0.095, -0.055, 0.075);
      blob(c, '#4a1418', -0.17, 0.115, 0, 0.13, 0.17, 0.115, 0.15, 0.215, 0, 0.24, -0.15, 0.215);
      for (let i = 0; i < 6; i++) { c.fillStyle = '#fff8e4'; c.fillRect(-0.132 + i * 0.045, 0.126, 0.038, 0.034); c.fillRect(-0.12 + i * 0.041, 0.186, 0.034, 0.028); }
      sparks(c, [[-0.42, -0.24, 0.034], [0.42, -0.26, 0.034]], sp.aura);
    };
    R('haulua', { p: [[0, 0.24], [0.07, 0.66], [0.2, 0.96], [0.36, 1], [0.62, 0.7], [0.88, 0.18], [1, 0.12]], h: 0.185, x: [-0.42, 0.28], tail: ['lune', 0.2, 0.22], dor: [[0.28, 0.4, 0.05, 0.4, 5], [0.45, 0.95, 0.15, 0.9, 13, '#4a5668', '#8a98ac', 1.25]], anal: [[0.52, 0.95, 0.14, 0.9, 12, '#4a5668', '#8a98ac', 1.25]], pel: [0.32, 0.07], pec: [0.28, -0.12, 0.2, '#8a98ac', '#dfe8f2'], eye: [0.14, 0.34, 0.025, '#ffe48a'], sa: 0.18, mouth: [0.09, 0.03],
      marks(M) { for (let i = 0; i < 26; i++) dot(M.c, ...M.T(0.28 + ((i * 31) % 60) / 100, 0.75 - ((i * 17) % 13) / 10), 0.0065, 0.0065, '#1c2430'); M.bar(0.86, 0.12, 'rgba(40,52,70,.35)', 0.16, -0.16); } });
    // a hibiscus for a tail
    A.hahibi = (c, sp) => {
      [-1.25, -0.63, 0, 0.63, 1.25].forEach((a, i) => put(c, 0.1, 0, a, 1, () => {
        blob(c, grad(c, 0, 0, 0.42, 0, '#a8143a', sp.fin, sp.tip), 0, -0.03, 0.16, -0.12, 0.34, -0.145, 0.43, -0.06, 0.41, 0.05, 0.33, 0.14, 0.16, 0.12, 0, 0.03);
        [-0.5, 0, 0.5].forEach(k => line(c, 'rgba(255,230,240,.5)', 0.006, 0.06, 0, 0.22, k * 0.1, 0.38, k * 0.17));
      }));
      line(c, '#ffe06a', 0.022, 0.1, 0, 0.26, -0.03, 0.4, -0.12);
      for (let i = 0; i < 9; i++) dot(c, 0.26 + i * 0.018, -0.045 - i * 0.0095 + (i % 2 ? 0.022 : -0.022), 0.012, 0.012, '#ffc83a');
      real(c, sp, { p: 'oval', h: 0.13, x: [-0.43, 0.16], dor: [[0.3, 0.86, 0.1, 0.8, 10]], anal: [[0.45, 0.88, 0.1, 0.9, 10]], pel: [0.34, 0.16], pec: [0.28, -0.1, 0.1], eye: [0.14, 0.26, 0.026, '#ffe48a'], sa: 0.5, sc: '#ffb0c4', rows: 6 });
      sparks(c, [[-0.4, -0.24, 0.034], [0.6, 0.2, 0.03]], sp.aura);
    };

    // ---- legends
    // a manta at night off Kona, plankton shining in its wings
    A.hamanta = (c, sp) => {
      lamp(c, 0, 0, 0.6, '#4ae0ff');
      PAINT.ray(c, { ...sp, art: 0, kind: 'manta' });
      [-1, 1].forEach(d => {
        vein(c, '#3ae8f0', '#eaffff', 0.009, -0.24, d * 0.03, -0.12, d * 0.13, 0.02, d * 0.19, 0.14, d * 0.29, 0.2, d * 0.345);
        vein(c, '#3ae8f0', '#eaffff', 0.007, -0.08, d * 0.05, 0.02, d * 0.1, 0.1, d * 0.16);
        for (let i = 0; i < 24; i++) dot(c, -0.2 + ((i * 37) % 36) / 100, d * (0.03 + ((i * 19) % 23) / 100) * (0.4 + (((i * 37) % 36) / 36) * 0.8), 0.006 + (i % 3) * 0.003, 0.006 + (i % 3) * 0.003, ['#ffffff', '#8affe0', '#ffd8f8'][i % 3]);
      });
      for (let i = 0; i < 16; i++) gem(c, -0.62 + ((i * 47) % 124) / 100, -0.34 + ((i * 29) % 68) / 100, 0.006 + (i % 3) * 0.003, '#8af8ff');
      if (!flat()) h.star4(c, -0.06, 0, 0.07, '#ffffff');
    };
    // a marlin with the rainbow of the islands down its side
    A.hamarlin = (c, sp) => {
      const Q = ['#ff5a7a', '#ff9a3a', '#ffe04a', '#5ae08a', '#3ac0f8', '#8a6af8'];
      real(c, sp, { p: 'tuna', h: 0.115, x: [-0.38, 0.38], arc: 0.05, tail: ['lune', 0.17, 0.27], dor: [[0.16, 0.8, 0.2, 0.55, 22, '#2a4ae8', '#8ae8ff', 0.95], [0.87, 0.94, 0.04, 0.8, 3]], anal: [[0.6, 0.78, 0.08, 0.8, 5]], pel: [0.28, 0.17], pec: [0.27, -0.35, 0.17], eye: [0.1, 0.3, 0.021, '#ffe48a'], sc: 0, mouth: [0.07, 0.02],
        marks(M) { Q.forEach((q, i) => M.run(q, 0.017, u => 0.52 - i * 0.19 + Math.sin(u * 9) * 0.05, 0.2, 1)); [0.35, 0.48, 0.6, 0.72].forEach(t => M.bar(t, 0.012, 'rgba(255,255,255,.35)')); } });
      blob(c, grad(c, -0.76, 0, -0.36, 0, '#8ad8ff', sp.top), -0.36, -0.024, -0.56, -0.012, -0.765, 0.012, -0.56, 0.018, -0.36, 0.024);
      Q.forEach((q, i) => veil(c, 0.42, -0.06 + i * 0.024, -0.28 + i * 0.11, 0.26, 0.012, q, { ph: i, a: 0.75, end: 0, lines: 0, amp: 0.12 }));
      sparks(c, [[-0.52, -0.24, 0.04], [0.16, 0.28, 0.034], [-0.16, 0.24, 0.03]], sp.aura);
    };
    // the hula mermaid
    A.hatienca = (c, sp) => {
      lamp(c, -0.08, 0, 0.5, '#ffc88a');
      const O = {
        tail: [[-0.12, 0.12, 0.066], [-0.02, 0.2, 0.084], [0.16, 0.235, 0.078], [0.34, 0.17, 0.056], [0.46, 0.04, 0.034], [0.5, -0.05, 0.022]], fluke: 0.25, head: [-0.17, -0.165, 0.118], body: [-0.14, 0.04, 0.064, 0.088],
        arm: [-0.27, 0.06, -0.38, 0.0], arm2: [0.04, 0.04, 0.14, -0.05], locks: [[0.1, 0.42, 0], [0.4, 0.48, 1.5], [0.8, 0.44, 3], [1.2, 0.36, 4.2]],
        top(c, x, y, w, hh) { [-0.45, 0.45].forEach(d => { dot(c, x + d * w, y - hh * 0.1, w * 0.45, w * 0.42, '#8a5a30'); dot(c, x + d * w - 0.006, y - hh * 0.2, w * 0.2, w * 0.14, 'rgba(255,240,210,.5)'); }); },
      };
      mermaid(c, sp, O);
      for (let i = 0; i < 11; i++) leaf(c, -0.215 + i * 0.016, 0.12 + Math.sin(i / 3.2) * 0.008, 1.95 - i * 0.12, 0.15, 0.017, i % 2 ? '#3a9a3a' : '#8ad04a', '#e8f49a');
      for (let i = 0; i < 7; i++) bloom(c, -0.215 + i * 0.024, -0.035 + Math.sin((i / 6) * Math.PI) * 0.055, 0.026, ['#ff5a8a', '#ffe04a', '#ffffff'][i % 3], '#ff9a2a');
      bloom(c, -0.07, -0.25, 0.066, '#ff4a7a', '#ffe06a');
      bloom(c, -0.02, -0.19, 0.04, '#ffffff', '#ffd04a');
      sparks(c, [[-0.5, -0.22, 0.04], [0.28, -0.24, 0.036], [0.62, 0.2, 0.034], [-0.46, 0.22, 0.03]], sp.aura);
    };
    // a jellyfish of lava: a crust of black rock, fire running out of it
    A.hasualua = (c, sp) => {
      lamp(c, 0, 0, 0.62, '#ff6a2a');
      for (let i = 0; i < 8; i++) veil(c, -0.23 + i * 0.066, 0.02, 1.95 - i * 0.12, 0.36 - Math.abs(i - 3.5) * 0.02, 0.026, i % 2 ? '#ff8a2a' : '#ff4a1a', { ph: i * 1.2, tip: '#ffe06a', a: 1, end: 0.2, lines: 1, amp: 0.14 });
      [[0.3, 0.55, 0.5, 1], [0.12, 0.62, 0.42, 3]].forEach(([a, l, w, ph]) => veil(c, 0.1, 0.02, a, l * 0.8, 0.045, '#ff6a1a', { ph, tip: '#ffd84a', a: 0.95, end: 0.1, lines: 2, amp: 0.12 }));
      const b = () => trace(c, [-0.33, 0.06, -0.33, -0.12, -0.18, -0.29, 0.04, -0.33, 0.24, -0.22, 0.33, -0.03, 0.3, 0.07, 0.2, 0.02, 0.1, 0.08, -0.01, 0.03, -0.12, 0.09, -0.22, 0.03]);
      b();
      c.fillStyle = rad(c, -0.1, -0.18, 0.5, '#6a4a50', '#3a2430', '#180c14');
      c.fill();
      within(c, b, () => {
        lamp(c, 0, 0.06, 0.3, '#ff5a1a');
        [[-0.33, -0.06, -0.2, -0.1, -0.12, -0.02, 0.0, -0.08, 0.1, -0.02, 0.2, -0.1, 0.33, -0.05], [-0.2, -0.1, -0.16, -0.2, -0.05, -0.24, 0.0, -0.33], [0.0, -0.08, 0.02, -0.18, 0.12, -0.2, 0.2, -0.26], [-0.12, -0.02, -0.14, 0.1], [0.1, -0.02, 0.12, 0.1], [-0.05, -0.24, 0.02, -0.18]].forEach(p => vein(c, '#ff5a1a', '#fff0a0', 0.013, ...p));
      });
      [-0.15, 0.03].forEach(x => { dot(c, x, -0.115, 0.036, 0.044, '#ffd84a'); dot(c, x, -0.11, 0.02, 0.028, '#5a1408'); dot(c, x - 0.01, -0.125, 0.009, 0.01, '#ffffff'); });
      for (let i = 0; i < 12; i++) dot(c, -0.4 + ((i * 41) % 90) / 100, -0.36 + ((i * 23) % 20) / 100, 0.008, 0.008, '#ffc04a');
    };

    // ---- the monster: a shark of cooled lava, a crater on its back
    A.hashark = (c, sp) => {
      lamp(c, 0.05, -0.05, 0.7, '#ff4a1a');
      // smoke and fire from the crater
      [[-1.95, 0.24, 0.07, '#5a4a58', 0], [-1.35, 0.27, 0.075, '#7a6470', 2]].forEach(([a, l, w, q, ph]) => veil(c, -0.02, -0.16, a, l, w, q, { ph, a: 0.75, end: 0, lines: 0, amp: 0.12 }));
      [[-1.9, 0.2], [-1.57, 0.24], [-1.2, 0.2]].forEach(([a, l], i) => veil(c, -0.02, -0.13, a, l, 0.034, i % 2 ? '#ffc83a' : '#ff5a1a', { ph: i, tip: '#fff0a0', a: 1, end: 0.1, lines: 0, amp: 0.08 }));
      const S = PAINT.shark(c, { ...sp, art: 0, mega: 1 });
      within(c, () => strip(c, S, -0.25, 1), () => {
        // plates of black rock with fire between them
        for (let i = 0; i < 26; i++) {
          const [x, y] = off(at(S, 0.12 + i * 0.033), 0.85 - (i % 3) * 0.42);
          const r = 0.05 - i * 0.0009;
          c.fillStyle = i % 2 ? '#2c1c26' : '#3c2832';
          c.beginPath();
          for (let k = 0; k < 6; k++) c.lineTo(x + Math.cos(k * 1.05 + i) * r * (1 - (k % 2) * 0.24), y + Math.sin(k * 1.05 + i) * r * 0.8);
          c.closePath();
          c.fill();
        }
      });
      const V = p => vein(c, '#ff5a1a', '#fff0a0', 0.011, ...p.flatMap(([t, k]) => off(at(S, t), k)));
      V([[0.16, 0.5], [0.24, 0.15], [0.32, 0.45], [0.42, 0.0], [0.52, 0.35], [0.63, 0.0], [0.74, 0.4], [0.86, 0.05], [0.97, 0.2]]);
      V([[0.32, 0.45], [0.36, 0.95]]);
      V([[0.52, 0.35], [0.56, 0.95]]);
      V([[0.42, 0.0], [0.45, -0.4]]);
      V([[0.63, 0.0], [0.68, -0.45]]);
      V([[0.24, 0.15], [0.27, -0.3]]);
      // the crater
      blob(c, grad(c, -0.12, 0, 0.1, 0, '#6a4a52', '#2a1820'), -0.16, -0.09, -0.075, -0.185, 0.045, -0.185, 0.13, -0.08, 0, -0.07);
      dot(c, -0.015, -0.183, 0.06, 0.017, '#ff7a1a');
      dot(c, -0.015, -0.183, 0.04, 0.009, '#fff0a0');
      vein(c, '#ff5a1a', '#fff0a0', 0.011, -0.04, -0.178, -0.06, -0.13, -0.045, -0.08);
      vein(c, '#ff5a1a', '#fff0a0', 0.01, 0.01, -0.178, 0.04, -0.13, 0.035, -0.09);
      for (let i = 0; i < 14; i++) { const x = -0.34 + ((i * 53) % 74) / 100; const y = -0.36 + ((i * 31) % 18) / 100; dot(c, x, y, 0.009 + (i % 3) * 0.003, 0.009 + (i % 3) * 0.003, i % 2 ? '#ffb03a' : '#ff6a2a'); }
      [[-0.44, 0.27], [-0.5, 0.34]].forEach(([x, y]) => dot(c, x, y, 0.016, 0.022, '#ff8a2a'));
    };
    return A;
  };

  const f = W.brush.row('hawaii');
  const sun = { ph: ['day', 'dawn', 'dusk'] };
  const fish = [
    f('hamanini', 1, ['Convict Tang', 'Cá Đuôi Gai Tù Nhân'], [0.05, 0.3], ['#a8b070', '#e8ecb8', '#ffffff', '#c8cc88', '#f0f4d0']),
    f('hatangvang', 1, ['Yellow Tang', 'Cá Đuôi Gai Vàng'], [0.05, 0.4], ['#f0b800', '#ffe020', '#fff48a', '#ffd000', '#fff07a']),
    f('hakikakapu', 1, ['Raccoon Butterflyfish', 'Cá Bướm Gấu Mèo'], [0.05, 0.3], ['#d8781a', '#ffb83a', '#ffe88a', '#f0a02a', '#ffe07a']),
    f('haweke', 1, ['Yellowstripe Goatfish', 'Cá Phèn Sọc Vàng'], [0.1, 0.8], ['#8a9ab8', '#eceff8', '#ffffff', '#f0d88a', '#fff4d0']),
    f('hamamo', 1, ['Hawaiian Sergeant', 'Cá Trung Sĩ Hawaii'], [0.05, 0.3], ['#5aa0a8', '#c0e4e0', '#f8ffff', '#6a98a8', '#c8e4ea']),
    f('haaholehole', 1, ['Hawaiian Flagtail', 'Cá Đuôi Cờ Hawaii'], [0.05, 0.7], ['#8090a8', '#dce6f0', '#ffffff', '#a0b0c4', '#dce6f0']),
    f('hahumu', 2, ['Humuhumunukunukuapuaa', 'Cá Bò Humuhumu'], [0.1, 0.8], ['#a87a3a', '#ecd49a', '#ffffff', '#e8ecf4', '#ffffff']),
    f('haidol', 2, ['Moorish Idol', 'Cá Thù Lù'], [0.1, 0.6], ['#e8dcb0', '#fffdf0', '#ffffff', '#1a1a24', '#ffffff']),
    f('haachilles', 2, ['Achilles Tang', 'Cá Đuôi Gai Achilles'], [0.1, 0.6], ['#0c0a14', '#2a2236', '#4a3e58', '#14121e', '#5ac8f0']),
    f('hadabao', 2, ['Shave Ice Fish', 'Cá Đá Bào'], [0.1, 0.8], ['#c84a6a', '#ff8aa0', '#ffffff', '#5ac8f0', '#d8f8ff']),
    f('haukulele', 2, ['Ukulele Fish', 'Cá Đàn Ukulele'], [0.2, 1.5], ['#a85a1e', '#e89a4a', '#ffd8a0', '#2ab8a8', '#c8fff0']),
    f('haflame', 3, ['Flame Angelfish', 'Cá Thần Tiên Lửa'], [0.05, 0.3], ['#d02a0a', '#ff5a1a', '#ffb04a', '#ff4a1a', '#ffb04a']),
    f('hamoray', 3, ['Dragon Moray', 'Lịch Rồng'], [0.5, 4], ['#a8401a', '#e87a3a', '#ffd8a0', '#d85a2a', '#ffc07a'], {}, { ph: ['night', 'dusk'], or: { wx: ['rain', 'storm'] } }),
    f('hahula', 3, ['Hula Fish', 'Cá Hula'], [0.3, 2], ['#c8784a', '#ffc49a', '#fff0e0', '#ff8a5a', '#ffe0b8']),
    f('halansong', 3, ['Surfboard Fish', 'Cá Ván Lướt Sóng'], [0.5, 4], ['#e8901a', '#ffc83a', '#fff0a0', '#2ab8d8', '#c8f8ff'], {}, { wx: ['clear', 'wind', 'rainbow', 'storm'] }),
    f('hauhu', 3, ['Spectacled Parrotfish', 'Cá Mó Đeo Kính'], [0.5, 5], ['#1f8a9a', '#4ad0c8', '#c8fff0', '#3ab0c0', '#c8f8f0']),
    f('hahonu', 4, ['Honu, the Green Turtle', 'Rùa Xanh Honu'], [40, 180], ['#3a6a4a', '#8ab87a', '#f0f4c8', '#4a8a4a', '#c8e8a0'], { aura: '#c8ffb0' }, sun),
    f('haseal', 4, ['Hawaiian Monk Seal', 'Hải Cẩu Thầy Tu'], [120, 270], ['#6a6474', '#a8a4b0', '#f0ece8', '#8a8494', '#d0ccd4'], { aura: '#d8e8ff' }),
    f('hatiki', 4, ['Tiki Fish', 'Cá Tiki'], [2, 14], ['#6a3a1a', '#b8743a', '#e8b070', '#ff7a3a', '#ffe08a'], { aura: '#ffd86a' }),
    f('haulua', 4, ['Giant Trevally', 'Cá Khế Khổng Lồ'], [10, 80], ['#5a687e', '#b8c4d2', '#ffffff', '#5a687e', '#a8b4c4'], { aura: '#c8dcf0' }),
    f('hahibi', 4, ['Hibiscus Fish', 'Cá Dâm Bụt'], [0.5, 4], ['#c81a4a', '#ff5a7a', '#ffd0d8', '#ff3a6a', '#ffb0c8'], { aura: '#ff9ab8' }, { ph: ['day', 'dawn'], or: { wx: ['petals', 'rainbow'] } }),
    f('hamanta', 5, ['Night Manta of Kona', 'Đuối Đêm Kona'], [400, 1500], ['#0a1a3a', '#1f4a7a', '#8ad8f0', '#3a8ac0', '#a8f0ff'], { aura: '#5ae8ff' }, { ph: ['night'], or: { wx: ['meteor'] } }),
    f('hamarlin', 5, ['Rainbow Marlin', 'Cá Cờ Cầu Vồng'], [150, 700], ['#1a3a9a', '#4a8af0', '#f0f8ff', '#2a4ad0', '#8ad8ff'], { aura: '#ffd8f0' }, { ph: ['day', 'dawn'], wx: ['rainbow', 'clear', 'rain'] }),
    f('hatienca', 5, ['Hula Mermaid', 'Tiên Cá Hula'], [35, 65], ['#0a8a8a', '#2ad0b8', '#e0ffe8', '#ff8a5a', '#ffe0a8'], { scales: '#0a6a74', skin: '#e8a87a', hair: '#4a2818', hair2: '#8a5030', iris: '#3a9a6a', aura: '#ffd8a0' }, { ph: ['dusk'], or: { wx: ['petals', 'rainbow'] } }),
    f('hasualua', 5, ['Lava Jelly', 'Sứa Dung Nham'], [20, 90], ['#3a1a1e', '#ff6a2a', '#ffd86a', '#ff4a1a', '#ffe06a'], { aura: '#ff8a4a' }, { ph: ['night', 'dusk'], or: { wx: ['storm'] } }),
    { ...f('hashark', 6, ['Volcano Shark of Kilauea', 'Cá Mập Núi Lửa'], [3000, 9000], ['#241820', '#4a323c', '#c86a4a', '#2c1c26', '#ff6a2a'], { sz: 2.6, aura: '#ff6a2a' }), sk: 'quake' },
  ];
  W.add({
    maps: {
      hawaii: {
        icon: '🌺', n: ['Hawaii', 'Hawaii'], d: ['Lava runs to a warm blue bay under the palms', 'Dung nham chảy xuống vịnh biển xanh ấm dưới hàng dừa'],
        wx: [['clear', 36], ['rainbow', 16], ['wind', 14], ['rain', 12], ['petals', 9], ['storm', 7], ['meteor', 6]],
        feat: ['🌺', 'Aloha Angler', 'Cần Thủ Aloha'], track: 'boss-shark',
        water: { night: ['#3a6ab0', '#1a3c80', '#0c2256', '#061234'], dawn: ['#ffd0b8', '#8ac8d0', '#3a94b4', '#1a5480'], day: ['#a8f4ec', '#4ad8dc', '#1a9ccc', '#0c5a98'], dusk: ['#ffb07a', '#d06a80', '#5a4a94', '#1e2260'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.hamanta': 'Glides off Kona at night, or while stars are falling', 'perk.hamarlin': 'Leaps on fair, rainy or rainbow mornings and days in Hawaii', 'perk.hatienca': 'Dances at dusk, or among petals and rainbows', 'perk.hasualua': 'Glows off Hawaii at dusk, at night and in storms' },
      vi: { 'perk.hamanta': 'Lượn ngoài khơi Kona vào ban đêm hoặc khi có mưa sao băng', 'perk.hamarlin': 'Tung mình ở Hawaii vào bình minh và ban ngày khi trời quang, mưa hoặc có cầu vồng', 'perk.hatienca': 'Múa hula lúc hoàng hôn, khi hoa rơi hoặc có cầu vồng', 'perk.hasualua': 'Rực sáng ở Hawaii lúc hoàng hôn, ban đêm và khi có bão' },
    },
    art,
    swim: { hamanta: ['ray', 0.04, 0.6, 1], hatienca: ['body', 0.026, 0.55, 0.8], hasualua: ['bob', 0.03], hamarlin: ['body', 0.03, 0.42, 0.9], hashark: ['body', 0.034, 0.42, 0.9], hahonu: ['bob', 0.025], hatiki: ['bob', 0.03], hahula: ['bob', 0.03], hadabao: ['bob', 0.03], haukulele: ['bob', 0.03], halansong: ['bob', 0.03] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

// Pixel Fishing map pack: Guilin and the Li River (map 'guilin', fish gu…). Tools: world-brush.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush) require('./world-brush.js');
  const TAU = Math.PI * 2;
  const { mix, AMB, poly, blob } = W.brush.scene;

  // ================================================================ the scene
  // one karst tower, rounded like a thumb
  function tower(c, E, x, h, wd, cols, r) {
    const { HZ, h: K } = E;
    const k = 0.8 + r() * 0.3;
    c.fillStyle = K.lin(c, HZ - h, HZ, cols);
    c.beginPath();
    c.moveTo(x - wd, HZ + 4);
    c.bezierCurveTo(x - wd * 0.86, HZ - h * 0.4, x - wd * 0.74 * k, HZ - h * 0.94, x - wd * 0.12, HZ - h);
    c.bezierCurveTo(x + wd * 0.5, HZ - h * 1.03, x + wd * 0.62, HZ - h * 0.55, x + wd, HZ + 4);
    c.fill();
  }
  function far(c, E) {
    const { W: w, HZ, ph, h: K } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    const r = K.rng(2020);
    // three washes of ink, palest first
    [['#bcd4e0', '#dcecf0', 66, 40, 31], ['#8cb4c0', '#c4dce0', 54, 46, 28], ['#5e9498', '#a8ccc8', 40, 58, 27]].forEach(([q0, q1, hh, gap, wd], j) => {
      for (let x = -10 + j * 17 * s; x < w + 40 * s; x += gap * (0.75 + r() * 0.6) * s) tower(c, E, x, hh * (0.6 + r() * 0.75) * s, wd * (0.75 + r() * 0.5) * s, [[0, a(q0)], [1, a(q1)]], r);
      // mist lying in the valleys
      c.fillStyle = K.lin(c, HZ - (30 - j * 7) * s, HZ + 2, [[0, 'rgba(255,255,255,0)'], [1, K.rgba(a('#f4fbff'), E.dark ? 0.22 : 0.62)]]);
      c.fillRect(0, HZ - (30 - j * 7) * s, w, (32 - j * 7) * s);
    });
  }
  function near(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    const cw = Math.min(w * 0.46, 350 * s);
    const r = K.rng(909);
    const green = [[0, a('#4a9a6a')], [0.6, a('#2e7658')], [1, a('#28584c')]];
    const tufts = (x, h, wd, n) => {
      for (let i = 0; i < n; i++) {
        const u = r();
        const px = x + (r() - 0.5) * wd * 1.4 * (1 - u * 0.65);
        K.ell(c, px, HZ - h * u * 0.9, (3 + r() * 4) * s, (2 + r() * 2.6) * s, K.rgba(a(i % 2 ? '#7ac87a' : '#1f5a48'), 0.5));
      }
      for (let i = 0; i < 4; i++) { c.fillStyle = K.rgba(a('#d8d0c0'), 0.42); c.fillRect(x + (r() - 0.55) * wd * 0.7, HZ - h * (0.2 + r() * 0.5), (2 + r() * 2) * s, (6 + r() * 9) * s); }
    };
    [[0.06, 88, 44], [0.5, 60, 34]].forEach(([u, h, wd]) => { tower(c, E, cw * u, h * s, wd * s, green, r); tufts(cw * u, h * s, wd * s, 20); });
    // Elephant Trunk Hill: the trunk drinks from the river, a round gap like the moon
    const ex = cw * 0.84;
    c.fillStyle = K.lin(c, HZ - 62 * s, HZ, green);
    c.beginPath();
    c.moveTo(ex - 62 * s, HZ + 4);
    c.bezierCurveTo(ex - 62 * s, HZ - 30 * s, ex - 48 * s, HZ - 58 * s, ex - 14 * s, HZ - 60 * s);
    c.bezierCurveTo(ex + 14 * s, HZ - 63 * s, ex + 32 * s, HZ - 52 * s, ex + 38 * s, HZ - 34 * s);
    c.bezierCurveTo(ex + 45 * s, HZ - 20 * s, ex + 45 * s, HZ - 8 * s, ex + 43 * s, HZ + 4);
    c.lineTo(ex + 28 * s, HZ + 4);
    c.bezierCurveTo(ex + 32 * s, HZ - 14 * s, ex + 24 * s, HZ - 26 * s, ex + 12 * s, HZ - 26 * s);
    c.bezierCurveTo(ex, HZ - 26 * s, ex - 6 * s, HZ - 12 * s, ex - 4 * s, HZ + 4);
    c.closePath();
    c.fill();
    tufts(ex - 34 * s, 44 * s, 34 * s, 16);
    c.fillStyle = K.rgba(a('#d8d0c0'), 0.45);
    c.fillRect(ex + 30 * s, HZ - 24 * s, 4 * s, 14 * s);
    c.fillRect(ex + 1 * s, HZ - 36 * s, 11 * s, 5 * s);
    // the pagoda on its back
    const px = ex - 14 * s;
    const py = HZ - 59 * s;
    if (E.dark) c.drawImage(K.glow('#ffc86a', 64), px - 22 * s, py - 32 * s, 44 * s, 44 * s);
    for (let i = 0; i < 3; i++) {
      const y = py - i * 7 * s;
      c.fillStyle = E.dark ? '#ffd88a' : a('#e8d8c0');
      c.fillRect(px - (4.4 - i * 0.8) * s, y - 5 * s, (8.8 - i * 1.6) * s, 5.6 * s);
      blob(c, a('#a83a34'), px - (9 - i * 1.6) * s, y - 4.4 * s, px, y - 8.4 * s, px + (9 - i * 1.6) * s, y - 4.4 * s, px, y - 5.2 * s);
    }
    c.fillStyle = a('#ffd04a');
    c.fillRect(px - 0.6 * s, py - 27 * s, 1.2 * s, 6 * s);
    // bamboo, bowing over the bank
    const bamboo = (x, n, hh, d) => {
      for (let i = 0; i < n; i++) {
        const bx = x + i * 4.6 * s * d + r() * 3 * s;
        const h = hh * (0.72 + r() * 0.42) * s;
        const lean = (9 + r() * 15) * s * d;
        const q = a(['#5a9a4a', '#7ab85a', '#48863e'][i % 3]);
        c.strokeStyle = q;
        c.lineWidth = 2.3 * s;
        c.beginPath();
        c.moveTo(bx, HZ + 5);
        c.quadraticCurveTo(bx, HZ - h * 0.7, bx + lean, HZ - h);
        c.stroke();
        for (let k = 0; k < 9; k++) {
          const u = 0.42 + k * 0.066;
          const lx = bx + lean * u * u;
          const ly = HZ - h * (u * 1.4 - u * u * 0.4);
          const m = (k % 2 ? 1 : -1) * (6 + r() * 5) * s;
          blob(c, a(k % 3 ? '#6ab84e' : '#a0d870'), lx, ly, lx + m * 0.5, ly + 0.4 * s, lx + m, ly + 5 * s, lx + m * 0.45, ly + 3 * s);
        }
      }
    };
    c.fillStyle = K.lin(c, HZ - 9 * s, HZ + 9, [[0, a('#8ac070')], [1, a('#4a7a50')]]);
    c.beginPath();
    c.moveTo(-4, HZ + 9);
    c.lineTo(-4, HZ - 9 * s);
    c.quadraticCurveTo(cw * 0.4, HZ - 11 * s, cw * 0.66, HZ + 9);
    c.fill();
    bamboo(6 * s, 9, 66, 1);
    c.beginPath();
    c.moveTo(w + 4, HZ + 9);
    c.lineTo(w + 4, HZ - 12 * s);
    c.quadraticCurveTo(w - 60 * s, HZ - 11 * s, w - 116 * s, HZ + 9);
    c.fill();
    tower(c, E, w - 12 * s, 92 * s, 42 * s, green, r);
    tufts(w - 12 * s, 92 * s, 42 * s, 18);
    bamboo(w - 30 * s, 8, 58, -1);
  }
  // the cormorant fisherman and the lamp on his raft
  function raft(c, E, x, y, z) {
    const K = E.h;
    const a = AMB[E.ph];
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    K.ell(c, 0, 9, 60, 4.6, 'rgba(10,40,50,.26)');
    if (E.dark) c.drawImage(K.glow('#ffb84a', 128), 8, -56, 92, 84);
    [6, 3, 0].forEach((d, i) => {
      c.strokeStyle = a(['#7a6a34', '#c8b060', '#a89048'][i]);
      c.lineWidth = 3.6;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(-54, d - 4);
      c.quadraticCurveTo(-34, d + 3, 0, d + 2);
      c.quadraticCurveTo(36, d + 3, 56, d - 6);
      c.stroke();
    });
    // the fisherman in a straw hat
    blob(c, a('#3a5a78'), -8, 2, -9, -18, -5, -25, 3, -25, 7, -18, 7, 2);
    blob(c, a('#8a6a3a'), -10, -6, -11, -20, -5, -26, 3, -26, 8, -20, 8, -6, 0, -3);
    K.ell(c, -1, -30, 4.6, 5, a('#e8b890'));
    blob(c, a('#d8b05a'), -14, -31, -1, -43, 12, -31, -1, -29);
    c.strokeStyle = a('#c8b060');
    c.lineWidth = 1.7;
    c.beginPath();
    c.moveTo(-17, 13);
    c.lineTo(13, -48);
    c.stroke();
    c.strokeStyle = a('#e8b890');
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-3, -19);
    c.lineTo(1, -16);
    c.lineTo(4, -25);
    c.stroke();
    // the lamp
    c.strokeStyle = a('#6a4a2a');
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(42, 0);
    c.lineTo(42, -26);
    c.quadraticCurveTo(48, -32, 54, -25);
    c.stroke();
    blob(c, E.dark ? '#ffd86a' : a('#e85a3a'), 50, -23, 54, -25, 58, -23, 58, -14, 54, -12, 50, -14);
    // two cormorants
    [[-32, 1], [27, -1]].forEach(([q, d]) => {
      const k = a('#1c2430');
      blob(c, k, q - 4, 0, q - 5, -9, q, -13, q + 4, -7, q + 4, 0);
      c.strokeStyle = k;
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(q, -10);
      c.quadraticCurveTo(q - 3 * d, -16, q + 1 * d, -20);
      c.stroke();
      poly(c, a('#ffb83a'), q + 1 * d, -21.4, q + 9 * d, -20, q + 1 * d, -18.6);
    });
    c.restore();
  }
  function front(c, E) {
    const { W: w, HZ } = E;
    raft(c, E, w * 0.6, HZ + 50, 0.86);
    if (w >= 700) raft(c, E, w * 0.83, HZ + 27, 0.44);
    if (w >= 1000) raft(c, E, w * 0.26, HZ + 78, 1);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { grad, rad, shade, blob, within, put, star, gem, bloom, leaf, heartTail, sideFin, paddle, toon, real, vein, trace, snakeHead } = B;
    const { rgba, at, off, strip, spine, flesh, shine, scales, fan, veil, ridge, dot, lamp, line, sparks, through, face, eye, antler, PAINT, FX, flat, star4 } = h;
    const P = B.poly;
    const A = {};
    const R = (id, D) => (A[id] = (c, sp) => real(c, sp, D));
    // karst peaks painted small: [x, half-width, height] on a baseline
    const karsts = (c, y, L, q0, q1) => L.forEach(([x, wd, hh]) => { c.fillStyle = grad(c, 0, y - hh, 0, y, q0, q1); c.beginPath(); c.moveTo(x - wd, y + 0.01); c.bezierCurveTo(x - wd * 0.8, y - hh * 0.5, x - wd * 0.6, y - hh, x, y - hh); c.bezierCurveTo(x + wd * 0.55, y - hh, x + wd * 0.7, y - hh * 0.5, x + wd, y + 0.01); c.fill(); });
    const osman = (c, x, y, r) => [0, 1, 2, 3].forEach(k => dot(c, x + Math.cos(k * 1.571 + 0.4) * r * 0.55, y + Math.sin(k * 1.571 + 0.4) * r * 0.55, r * 0.5, r * 0.42, k % 2 ? '#ffd84a' : '#ffc02a')) || dot(c, x, y, r * 0.24, r * 0.24, '#f08a1a');

    // ---- the river's own fish
    R('gutramco', { p: 'long', h: 0.115, x: [-0.42, 0.28], tail: ['fork', 0.17, 0.14], dor: [[0.44, 0.56, 0.1, 0.5, 8]], anal: [[0.72, 0.84, 0.07, 0.6, 7]], pel: [0.48, 0.08], pec: [0.27, -0.45, 0.1], eye: [0.12, 0.24, 0.02, '#ffe48a'], sa: 0.75, sc: '#6a6a2a', rows: 7 });
    R('gume', { p: [[0, 0.36], [0.06, 0.72], [0.18, 1], [0.34, 1], [0.6, 0.76], [0.85, 0.36], [1, 0.28]], h: 0.145, x: [-0.4, 0.26], tail: ['fork', 0.17, 0.15], dor: [[0.5, 0.62, 0.1, 0.5, 8]], anal: [[0.68, 0.84, 0.07, 0.6, 9]], pel: [0.5, 0.08], pec: [0.33, -0.45, 0.13], eye: [0.14, -0.22, 0.02, '#ffe48a'], gill: 0.31, sa: 0.3, rows: 12, mouth: [0.05, -0.02],
      marks: M => { for (let i = 0; i < 26; i++) dot(M.c, ...M.T(0.34 + ((i * 0.618) % 1) * 0.62, 0.9 - (i / 26) * 1.1), 0.022, 0.013, 'rgba(20,30,40,.32)'); } });
    R('guvuxuong', { p: [[0, 0.08], [0.09, 0.28], [0.25, 0.8], [0.42, 1], [0.64, 0.8], [0.86, 0.3], [0.94, 0.2], [1, 0.2]], h: 0.195, x: [-0.4, 0.25], tail: ['fork', 0.17, 0.16], dor: [[0.44, 0.58, 0.14, 0.6, 8]], anal: [[0.56, 0.9, 0.07, 0.7, 16]], pel: [0.42, 0.08], pec: [0.27, -0.35, 0.11], eye: [0.12, 0.2, 0.023, '#e8f0ff'], sa: 0.6, sc: '#4a5a70', rows: 9 });
    R('gungangda', { p: 'cat', h: 0.095, x: [-0.42, 0.24], tail: ['fork', 0.17, 0.13, '#3a2a14', '#e8b83a'], dor: [[0.26, 0.37, 0.14, 0.4, 6], [0.6, 0.76, 0.05, 0.7, 4]], anal: [[0.62, 0.82, 0.07, 0.6, 9]], pel: [0.5, 0.07], pec: [0.23, -0.4, 0.13], eye: [0.12, 0.55, 0.019, '#fff0a0'], sc: 0,
      marks: M => { M.bar(0.36, 0.07, 'rgba(50,34,12,.72)', 0.9, -0.3); M.bar(0.68, 0.08, 'rgba(50,34,12,.72)', 0.9, -0.4); M.run('#ffd84a', 0.012, 0.18, 0.24, 1); },
      over: c => { line(c, '#5a4218', 0.01, -0.4, -0.01, -0.5, -0.06, -0.55, -0.04); line(c, '#e8c05a', 0.01, -0.4, 0.03, -0.49, 0.09, -0.46, 0.14); line(c, '#e8c05a', 0.01, -0.38, 0.04, -0.41, 0.11, -0.37, 0.15); } });
    R('guchach', { p: [[0, 0.4], [0.06, 0.8], [0.2, 1], [0.7, 0.9], [0.92, 0.7], [1, 0.6]], h: 0.06, x: [-0.45, 0.32], wave: 0.045, tail: ['round', 0.13, 0.075], dor: [[0.46, 0.58, 0.07, 0.6, 6]], anal: [[0.72, 0.8, 0.05, 0.6, 5]], pel: [0.5, 0.05], pec: [0.18, -0.4, 0.07], eye: [0.1, 0.4, 0.016, '#ffe48a'], sc: 0,
      marks: M => { for (let i = 0; i < 12; i++) M.bar(0.2 + i * 0.066, 0.017, 'rgba(70,34,12,.62)', 0.95, -0.3); },
      over: c => [0, 1, 2].forEach(i => line(c, '#c89a5a', 0.009, -0.44 + i * 0.015, 0.0, -0.49 + i * 0.02, 0.03 + i * 0.008, -0.49 + i * 0.03, 0.065)) });
    A.gulatre = (c, sp) => {
      [-0.42, 0, 0.42].forEach((a, i) => leaf(c, 0.2, 0, a, 0.27, 0.045, i === 1 ? '#7ac84a' : '#4a9a3a', '#d8f090'));
      real(c, sp, { p: [[0, 0.05], [0.12, 0.5], [0.34, 1], [0.6, 0.86], [0.85, 0.4], [1, 0.2]], h: 0.115, x: [-0.46, 0.24], dor: [[0.36, 0.7, 0.08, 0.8, 10]], anal: [[0.5, 0.78, 0.07, 0.8, 9]], pec: [0.29, -0.2, 0.1], eye: [0.14, 0.3, 0.022, '#ffffff'], sc: 0, marks: M => { M.run('#e8ffc0', 0.014, 0, 0.24, 1); [0.55, -0.5].forEach(k => M.run('rgba(40,110,40,.4)', 0.008, k, 0.26, 0.96)); } });
    };
    // ---- uncommon
    // the mandarin fish: humped, tiger-blotched, big-mouthed
    R('gucaque', { p: [[0, 0.14], [0.08, 0.42], [0.24, 0.88], [0.38, 1], [0.6, 0.86], [0.84, 0.36], [1, 0.27]], h: 0.165, x: [-0.42, 0.24], tail: ['round', 0.16, 0.12], dor: [[0.24, 0.62, 0.085, 0.35, 12, '#8a7a2a', '#f0e08a'], [0.64, 0.86, 0.12, 0.7, 9]], anal: [[0.64, 0.86, 0.11, 0.7, 9]], pel: [0.32, 0.12], pec: [0.29, -0.2, 0.13], eye: [0.13, 0.42, 0.024, '#ffd83a'], sa: 0.3, rows: 13, mouth: [0.11, 0.035],
      marks(M) {
        const c = M.c;
        line(c, '#3a2c14', 0.024, ...M.T(0.02, 0.2), ...M.T(0.13, 0.4), ...M.T(0.24, 0.95));
        for (let i = 0; i < 17; i++) { const [x, y] = M.T(0.32 + ((i * 0.618) % 1) * 0.64, 0.85 - (i / 17) * 1.2); const r = 0.03 + (i % 3) * 0.009; blob(c, 'rgba(58,40,16,.8)', x - r, y, x - r * 0.3, y - r * 0.7, x + r * 0.8, y - r * 0.4, x + r * 0.6, y + r * 0.5, x - r * 0.4, y + r * 0.6); }
      } });
    A.guhoaque = (c, sp) => {
      for (let i = 0; i < 5; i++) leaf(c, 0.17, 0, -0.9 + i * 0.45, 0.32, 0.055, '#2a7a4a', '#9ad87a');
      for (let i = 0; i < 16; i++) osman(c, 0.24 + ((i * 0.618) % 1) * 0.22, -0.18 + (i / 16) * 0.37, 0.036);
      real(c, sp, { p: 'oval', h: 0.15, x: [-0.42, 0.2], dor: [[0.26, 0.9, 0.08, 0.8, 11]], anal: [[0.5, 0.88, 0.07, 0.8, 8]], pel: [0.34, 0.1], pec: [0.29, -0.1, 0.1], eye: [0.13, 0.26, 0.027, '#7a4a1a'], sa: 0.5, sc: '#e8901a', rows: 6 });
      [[-0.14, -0.15], [-0.05, -0.18], [0.05, -0.16]].forEach(([x, y]) => osman(c, x, y, 0.045));
    };
    // a bowl of Guilin rice noodles
    A.gubun = (c, sp) => {
      heartTail(c, 0.27, 0.1, 1.05, '#e8504a', '#ffc8a0');
      for (let i = 0; i < 3; i++) veil(c, -0.1 + i * 0.09, -0.14, -1.75 + i * 0.16, 0.2, 0.018, '#ffffff', { ph: i * 2, a: 0.6, end: 0, lines: 0, amp: 0.25 });
      line(c, '#a8683a', 0.02, 0.07, -0.07, 0.2, -0.22, 0.32, -0.35); line(c, '#c88a54', 0.02, 0.12, -0.07, 0.26, -0.21, 0.38, -0.33);
      dot(c, 0, -0.05, 0.3, 0.1, '#fff8ec');
      for (let i = 0; i < 13; i++) { c.strokeStyle = i % 2 ? '#ffffff' : '#f0dcc0'; c.lineWidth = 0.018; c.beginPath(); c.arc(-0.18 + (i % 7) * 0.06, -0.075 + Math.floor(i / 7) * 0.035, 0.055, 3.3, 6.1); c.stroke(); }
      dot(c, -0.13, -0.11, 0.066, 0.046, '#fffaf0'); dot(c, -0.13, -0.112, 0.036, 0.027, '#ffb02a');
      [[0.02, -0.12, 0.2], [0.09, -0.09, -0.3]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => { dot(c, 0, 0, 0.055, 0.026, '#a8543a'); line(c, '#ffd0b0', 0.01, -0.04, 0, 0, -0.012, 0.04, 0); }));
      [[-0.03, -0.075], [-0.21, -0.06], [0.17, -0.07], [0.05, -0.05], [-0.07, -0.13]].forEach(([x, y], i) => dot(c, x, y, 0.014, 0.011, i % 2 ? '#e8402a' : '#5ab84a'));
      const b = () => trace(c, [-0.31, -0.045, -0.15, -0.005, 0.15, -0.005, 0.31, -0.045, 0.27, 0.13, 0.13, 0.27, -0.13, 0.27, -0.27, 0.13]);
      b(); c.fillStyle = grad(c, -0.3, 0, 0.3, 0, '#ffffff', '#eef4fc', '#b8c8e0'); c.fill();
      within(c, b, () => { for (let i = 0; i < 12; i++) { c.strokeStyle = '#3a6ad0'; c.lineWidth = 0.009; c.beginPath(); c.arc(-0.3 + i * 0.055, 0.205, 0.025, 0, TAU); c.stroke(); } line(c, '#3a6ad0', 0.011, -0.3, 0.17, 0, 0.18, 0.3, 0.17); });
      dot(c, 0, 0.285, 0.1, 0.022, '#c8d4e8');
      face(c, 'happy', -0.08, 0.065, 0.95);
    };
    // a length of bamboo with fins
    A.guongtre = (c, sp) => {
      [[0.3, -0.03, -0.6], [0.32, 0.0, 0.0], [0.3, 0.03, 0.6]].forEach(([x, y, a], i) => leaf(c, x, y, a, 0.26, 0.05, i === 1 ? '#8ad85a' : '#4a9a3a', '#e0f8a0'));
      [[-0.36, -0.1], [-0.12, 0.16], [0.14, 0.4]].forEach(([x0]) => { c.fillStyle = grad(c, 0, -0.14, 0, 0.14, shade(sp.body, 1.3), sp.body, sp.top); c.beginPath(); c.roundRect(x0 - 0.02, -0.13, 0.28, 0.26, 0.05); c.fill(); });
      [-0.13, 0.13].forEach(x => { dot(c, x, 0, 0.021, 0.142, sp.top); dot(c, x - 0.006, -0.01, 0.012, 0.125, shade(sp.body, 1.4)); });
      dot(c, -0.38, 0, 0.055, 0.128, sp.top); dot(c, -0.385, 0, 0.045, 0.108, '#f0f8c0'); dot(c, -0.385, 0, 0.03, 0.078, '#c8d88a');
      c.fillStyle = 'rgba(255,255,255,.4)'; c.beginPath(); c.roundRect(-0.32, -0.1, 0.6, 0.026, 0.013); c.fill();
      face(c, 'smile', -0.235, 0.015, 0.82);
      [[0.0, -0.13, -1.9], [0.03, -0.13, -1.3], [0.07, -0.13, -0.7]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.19, 0.034, '#4a9a3a', '#c8f08a'));
      sideFin(c, -0.03, 0.06, '#4a9a3a', '#d8f8a0', 1.1);
    };
    // a paper fan with a river painted on it
    A.guquat = (c, sp) => {
      const cx = -0.16;
      const N = 13;
      const a0 = -1.12;
      const a1 = 1.12;
      for (let i = 0; i < N; i++) {
        const u = a0 + ((a1 - a0) * i) / N;
        const v = a0 + ((a1 - a0) * (i + 1)) / N;
        P(c, i % 2 ? '#fff8e8' : '#f0e0c4', cx + Math.cos(u) * 0.12, Math.sin(u) * 0.12, cx + Math.cos(u) * 0.46, Math.sin(u) * 0.36, cx + Math.cos(v) * 0.46, Math.sin(v) * 0.36, cx + Math.cos(v) * 0.12, Math.sin(v) * 0.12);
      }
      within(c, () => { c.beginPath(); c.moveTo(cx, 0); for (let i = 0; i <= 20; i++) { const u = a0 + ((a1 - a0) * i) / 20; c.lineTo(cx + Math.cos(u) * 0.46, Math.sin(u) * 0.36); } c.closePath(); }, () => {
        karsts(c, 0.1, [[0.02, 0.06, 0.16], [0.11, 0.05, 0.22], [0.2, 0.06, 0.15], [0.28, 0.05, 0.2]], '#3a6a7a', '#c8dcd8');
        dot(c, 0.2, -0.14, 0.035, 0.035, '#e8503a');
        [0.12, 0.145, 0.17].forEach((y, i) => line(c, 'rgba(60,110,130,.5)', 0.008, 0.0 + i * 0.03, y, 0.1, y + 0.01, 0.24 - i * 0.02, y));
        P(c, '#5a4030', 0.09, 0.13, 0.17, 0.13, 0.15, 0.148, 0.11, 0.148);
      });
      c.strokeStyle = sp.fin; c.lineWidth = 0.024; c.beginPath(); for (let i = 0; i <= 20; i++) { const u = a0 + ((a1 - a0) * i) / 20; c.lineTo(cx + Math.cos(u) * 0.46, Math.sin(u) * 0.36); } c.stroke();
      for (let i = 0; i <= N; i++) { const u = a0 + ((a1 - a0) * i) / N; line(c, '#8a4a2a', 0.009, cx, 0, cx + Math.cos(u) * 0.07, Math.sin(u) * 0.07, cx + Math.cos(u) * 0.13, Math.sin(u) * 0.13); }
      dot(c, -0.24, 0, 0.17, 0.148, sp.top); dot(c, -0.243, -0.003, 0.16, 0.138, rad(c, -0.29, -0.06, 0.24, shade(sp.body, 1.4), sp.body, sp.top));
      face(c, 'happy', -0.29, 0.01, 0.9);
      sideFin(c, -0.15, 0.06, sp.fin, sp.tip);
      line(c, '#e8405a', 0.012, -0.24, 0.14, -0.22, 0.19, -0.24, 0.23); dot(c, -0.24, 0.24, 0.022, 0.022, '#ffc83a'); [-0.014, 0, 0.014].forEach(d => line(c, '#e8405a', 0.01, -0.24 + d * 0.5, 0.26, -0.24 + d, 0.29, -0.24 + d * 1.4, 0.32));
    };
    // ---- rare
    R('gutramden', { p: 'long', h: 0.125, x: [-0.43, 0.29], tail: ['fork', 0.18, 0.15], dor: [[0.42, 0.55, 0.11, 0.5, 8]], anal: [[0.7, 0.83, 0.08, 0.6, 7]], pel: [0.46, 0.09], pec: [0.27, -0.45, 0.13], eye: [0.11, 0.2, 0.02, '#c8d8f0'], sa: 0.8, sc: '#6a80a8', rows: 7 });
    // the golden-line fish of the caves, eyes nearly gone
    A.guhang = (c, sp) => {
      lamp(c, -0.04, 0, 0.42, sp.tip);
      real(c, sp, { p: [[0, 0.24], [0.06, 0.32], [0.17, 0.44], [0.25, 0.92], [0.38, 1], [0.64, 0.68], [0.88, 0.32], [1, 0.26]], h: 0.12, x: [-0.46, 0.24], tail: ['fork', 0.2, 0.16], dor: [[0.42, 0.58, 0.13, 0.5, 8]], anal: [[0.68, 0.8, 0.1, 0.6, 7]], pel: [0.46, 0.13], pec: [0.29, -0.4, 0.18], eye: [0.14, 0.25, 0.009, '#e87a8a'], sc: 0, mouth: [0.03, 0.02],
        marks: M => { M.run('#ffc83a', 0.022, 0.12, 0.26, 1); M.run('#fff4b0', 0.008, 0.15, 0.26, 1); dot(M.c, ...M.T(0.36, -0.35), 0.075, 0.045, 'rgba(255,110,130,.35)'); },
        over: c => [[-0.44, 0.02, -0.54, 0.06, -0.6, 0.04], [-0.42, 0.03, -0.49, 0.11, -0.54, 0.14]].forEach(p => line(c, '#ffd8d0', 0.009, ...p)) });
    };
    // a clay teapot
    A.guamtra = (c, sp) => {
      c.strokeStyle = sp.top; c.lineWidth = 0.05; c.beginPath(); c.arc(0.25, 0.03, 0.12, -1.5, 1.7); c.stroke();
      c.strokeStyle = sp.body; c.lineWidth = 0.026; c.stroke();
      blob(c, grad(c, -0.5, 0, -0.18, 0, shade(sp.body, 1.2), sp.body), -0.2, 0.0, -0.34, -0.02, -0.42, -0.15, -0.5, -0.17, -0.45, -0.02, -0.36, 0.12, -0.2, 0.16);
      dot(c, -0.468, -0.168, 0.036, 0.015, sp.top);
      [0, 1].forEach(i => veil(c, -0.48, -0.18, -1.8 + i * 0.3, 0.17, 0.018, '#ffffff', { ph: i * 2, a: 0.65, end: 0, lines: 0, amp: 0.25 }));
      dot(c, 0, 0.06, 0.28, 0.225, sp.top); dot(c, -0.005, 0.053, 0.268, 0.213, rad(c, -0.1, -0.06, 0.42, shade(sp.body, 1.4), sp.body, sp.top));
      dot(c, 0, -0.145, 0.16, 0.05, sp.top); dot(c, 0, -0.158, 0.15, 0.042, sp.body); dot(c, 0, -0.218, 0.036, 0.034, sp.top); dot(c, -0.008, -0.226, 0.026, 0.022, shade(sp.body, 1.3));
      line(c, sp.top, 0.01, -0.21, -0.08, 0, -0.06, 0.21, -0.08);
      line(c, '#ffe0b0', 0.011, 0.06, 0.2, 0.12, 0.08, 0.19, -0.02); [[0.1, 0.12, -0.4], [0.14, 0.05, -1.4], [0.17, 0.01, 0.1], [0.08, 0.16, -1.6]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.08, 0.017, '#ffe0b0', '#fff4d8'));
      face(c, 'happy', -0.09, 0.055, 1);
      dot(c, 0, 0.275, 0.12, 0.024, sp.top);
      fan(c, 0.36, 0.05, -0.5, 0.7, 0.17, '#5ab86a', { n: 5, tip: '#d8f8b0', ta: 1, notch: 0.2, root: 0.03 });
    };
    // the cormorant fish, a catch in its bill
    A.guchimcoc = (c, sp) => {
      const S = through([[-0.2, 0.06, 0.07], [-0.06, 0.1, 0.12], [0.12, 0.11, 0.105], [0.28, 0.06, 0.058], [0.39, -0.02, 0.03]], 80);
      const e = S[79];
      [-0.6, 0, 0.6].forEach(a => leaf(c, e.x - 0.02, e.y, a - 0.35, 0.24, 0.05, sp.top, sp.fin));
      dot(c, -0.17, 0.07, 0.085, 0.08, sp.body);
      flesh(c, S, sp);
      scales(c, S, '#4ac8b8', { t0: 0.3, t1: 0.98, rows: 7, a: 0.75, lit: 0.6 });
      const N = through([[-0.13, 0.06, 0.066], [-0.24, 0.0, 0.05], [-0.25, -0.1, 0.044], [-0.2, -0.2, 0.05]], 60);
      flesh(c, N, sp);
      dot(c, -0.215, -0.215, 0.072, 0.06, sp.body);
      blob(c, '#ffffff', -0.27, -0.17, -0.215, -0.165, -0.175, -0.2, -0.17, -0.14, -0.235, -0.125);
      blob(c, '#ffb83a', -0.28, -0.24, -0.2, -0.215, -0.205, -0.17, -0.27, -0.165);
      blob(c, grad(c, -0.46, 0, -0.26, 0, '#ffe8a8', '#c89a5a'), -0.265, -0.24, -0.38, -0.225, -0.45, -0.2, -0.455, -0.17, -0.38, -0.185, -0.265, -0.175);
      put(c, -0.4, -0.15, 0.5, 0.36, () => { dot(c, 0, 0, 0.17, 0.09, '#c8dcf0'); P(c, '#8ab0d8', 0.13, 0, 0.26, -0.09, 0.26, 0.09); dot(c, -0.1, -0.02, 0.02, 0.02, '#1a1a2a'); });
      dot(c, -0.225, -0.225, 0.021, 0.021, '#3af0d0'); dot(c, -0.227, -0.225, 0.011, 0.012, '#0c1018'); dot(c, -0.232, -0.23, 0.005, 0.005, '#ffffff');
      [-1.0, -0.6, -0.2, 0.15].forEach((a, i) => leaf(c, -0.06 + i * 0.012, 0.03 + i * 0.022, a, 0.33 - i * 0.022, 0.046, i % 2 ? sp.top : '#2a4a5a', '#5ab8b0'));
      line(c, '#e8d0a0', 0.016, -0.2, 0.02, -0.17, 0.045, -0.13, 0.03);
    };
    // painted in ink, still wet
    A.guthuymac = (c, sp) => {
      for (let i = 0; i < 6; i++) veil(c, 0.2, -0.03 + i * 0.012, -0.72 + i * 0.29, 0.36 - Math.abs(i - 2.5) * 0.03, 0.055, i % 2 ? '#2a3440' : '#5a6a78', { ph: i * 1.1, tip: '#c8d4dc', a: 0.8, end: 0.12, lines: 3, amp: 0.13 });
      veil(c, -0.04, -0.1, -0.85, 0.27, 0.065, '#3a4652', { ph: 1, tip: '#c8d4dc', a: 0.8, end: 0.15, lines: 3, amp: 0.1 });
      const b = () => trace(c, [-0.43, 0.0, -0.35, -0.1, -0.15, -0.16, 0.08, -0.12, 0.24, -0.03, 0.24, 0.03, 0.08, 0.11, -0.14, 0.14, -0.34, 0.1]);
      b(); c.fillStyle = grad(c, 0, -0.16, 0, 0.14, '#1c242e', '#5a6875', '#f0f4f4', '#ffffff'); c.fill();
      within(c, b, () => { [[-0.1, -0.12, 0.13, 0.06], [0.08, -0.08, 0.1, 0.05], [-0.3, -0.08, 0.08, 0.05]].forEach(([x, y, u, v]) => dot(c, x, y, u, v, 'rgba(10,16,24,.5)')); for (let i = 0; i < 10; i++) { c.strokeStyle = 'rgba(20,30,42,.45)'; c.lineWidth = 0.009; c.beginPath(); c.arc(-0.14 + (i % 5) * 0.075, -0.02 + Math.floor(i / 5) * 0.05, 0.035, -1.2, 1.2); c.stroke(); } });
      line(c, '#1c242e', 0.013, -0.24, -0.09, -0.205, 0, -0.24, 0.08);
      dot(c, -0.325, -0.025, 0.031, 0.031, '#ffffff'); dot(c, -0.33, -0.028, 0.019, 0.02, '#10161e');
      line(c, '#1c242e', 0.01, -0.42, 0.02, -0.39, 0.04, -0.36, 0.035); line(c, '#3a4652', 0.009, -0.4, 0.04, -0.47, 0.09, -0.53, 0.08);
      veil(c, -0.12, 0.08, 1.0, 0.19, 0.045, '#4a5864', { ph: 2, tip: '#d8e0e4', a: 0.85, end: 0.2, lines: 3, amp: 0.1 });
      c.fillStyle = '#d8302a'; c.beginPath(); c.roundRect(0.03, 0.0, 0.066, 0.066, 0.01); c.fill(); line(c, '#ffe8d8', 0.009, 0.045, 0.015, 0.063, 0.03, 0.045, 0.05); line(c, '#ffe8d8', 0.009, 0.083, 0.015, 0.072, 0.033, 0.083, 0.052);
      [[-0.52, -0.19, 0.022], [-0.46, -0.24, 0.012], [0.44, 0.27, 0.018], [0.1, 0.25, 0.012]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.85, 'rgba(150,170,188,.75)'));
    };

    // ---- epic
    // the giant salamander: flat head, folds, four short legs of its own
    A.gukynhong = (c, sp) => {
      const S = through([[-0.42, 0.02, 0.09], [-0.28, 0.02, 0.112], [-0.1, 0.05, 0.1], [0.12, 0.07, 0.095], [0.3, 0.02, 0.08], [0.46, -0.06, 0.06], [0.6, -0.03, 0.022]], 110);
      ridge(c, S, 0.58, 1, u => 0.055 * Math.sin(Math.min(1, u * 1.1) * Math.PI), sp.top, { rays: 10, tip: sp.body, ta: 1 });
      ridge(c, S, 0.62, 1, u => 0.045 * Math.sin(Math.min(1, u * 1.1) * Math.PI), sp.top, { side: -1, rays: 10, tip: sp.body, ta: 1 });
      const leg = (x, y, a, q) => { put(c, x, y, a, 1, () => { blob(c, q, -0.03, 0, 0.05, -0.035, 0.12, -0.022, 0.13, 0.022, 0.05, 0.035); [-0.5, -0.15, 0.2, 0.55].forEach(d => leaf(c, 0.12, 0, d, 0.058, 0.013, q, sp.body)); }); };
      leg(-0.05, 0.12, 1.9, sp.top); leg(0.22, 0.12, 1.25, sp.top);
      dot(c, -0.42, 0.02, 0.085, 0.09, grad(c, 0, -0.07, 0, 0.11, sp.top, sp.body, sp.belly));
      flesh(c, S, sp);
      within(c, () => strip(c, S, -1, 1), () => { for (let i = 0; i < 34; i++) { const [x, y] = off(at(S, 0.08 + ((i * 0.618) % 1) * 0.88), 0.9 - (i / 34) * 1.3); blob(c, i % 3 ? rgba(shade(sp.top, 0.65), 0.6) : rgba(sp.belly, 0.4), x - 0.026, y, x, y - 0.017, x + 0.028, y - 0.002, x + 0.005, y + 0.017); } });
      line(c, rgba(shade(sp.top, 0.6), 0.8), 0.011, -0.18, 0.1, 0.02, 0.135, 0.22, 0.115);
      line(c, shade(sp.top, 0.5), 0.013, -0.5, 0.035, -0.4, 0.068, -0.27, 0.035);
      dot(c, -0.42, -0.035, 0.014, 0.013, '#ffe48a'); dot(c, -0.422, -0.035, 0.008, 0.008, '#100c14'); dot(c, -0.495, 0.0, 0.006, 0.005, shade(sp.top, 0.4));
      leg(-0.18, 0.11, 2.3, sp.body); leg(0.12, 0.13, 1.6, sp.body);
      FX.bubbles(c);
    };
    // the Chinese sturgeon
    R('gucatam', { p: [[0, 0.06], [0.1, 0.34], [0.22, 0.8], [0.36, 1], [0.6, 0.82], [0.84, 0.4], [1, 0.2]], h: 0.1, x: [-0.52, 0.36], tail: ['cut', 0.08, 0.03], dor: [[0.74, 0.87, 0.1, 0.8, 9]], anal: [[0.78, 0.88, 0.07, 0.8, 7]], pel: [0.66, 0.09], pec: [0.29, -0.55, 0.16], eye: [0.15, 0.3, 0.016, '#ffe48a'], sc: 0, gill: 0.26, mouth: [0.0, 0],
      under: (c, T) => { const [x, y] = T(1, 0); blob(c, '#5a6a72', x - 0.04, y - 0.022, x + 0.1, y - 0.075, x + 0.27, y - 0.2, x + 0.2, y - 0.06, x + 0.08, y + 0.01, x + 0.13, y + 0.1, x + 0.03, y + 0.05, x - 0.04, y + 0.024); },
      over(c, M) {
        const plate = (t, k, r) => { const [x, y] = M.T(t, k); P(c, '#3a4650', x - r * 1.1, y + r * 0.5, x, y - r * 0.8, x + r * 1.3, y + r * 0.45, x, y + r * 0.7); P(c, '#d8e4e4', x - r * 0.65, y + r * 0.3, x, y - r * 0.5, x + r * 0.7, y + r * 0.25, x, y + r * 0.35); };
        for (let i = 0; i < 10; i++) plate(0.28 + i * 0.05, 1.0, 0.026 - i * 0.0008);
        for (let i = 0; i < 16; i++) plate(0.28 + i * 0.044, 0.12, 0.017 - i * 0.0004);
        for (let i = 0; i < 9; i++) plate(0.32 + i * 0.05, -0.82, 0.016);
        [0, 1, 2, 3].forEach(i => line(c, '#e8d8c0', 0.008, -0.44 + i * 0.012, 0.028 + i * 0.003, -0.45 + i * 0.013, 0.06, -0.44 + i * 0.016, 0.085));
        blob(c, '#8a5a5a', -0.4, 0.055, -0.36, 0.05, -0.33, 0.06, -0.36, 0.08);
      } });
    A.gugautruc = (c, sp) => {
      toon({}, {
        kind: 'none',
        under: c => { [[-0.2, -0.23], [0.13, -0.24]].forEach(([x, y]) => { dot(c, x, y, 0.088, 0.085, '#1a1822'); dot(c, x, y + 0.008, 0.045, 0.045, '#4a4450'); }); },
        over(c) {
          [[-0.18, 0.5], [0.04, -0.5]].forEach(([x, a]) => put(c, x, -0.005, a, 1, () => dot(c, 0, 0, 0.066, 0.085, '#1a1822')));
          [-0.172, 0.032].forEach(x => { dot(c, x, -0.01, 0.034, 0.036, '#ffffff'); dot(c, x - 0.003, -0.007, 0.023, 0.026, '#141020'); dot(c, x - 0.012, -0.02, 0.01, 0.011, '#ffffff'); });
          dot(c, -0.075, 0.055, 0.027, 0.019, '#1a1822'); line(c, '#1a1822', 0.011, -0.12, 0.09, -0.098, 0.106, -0.075, 0.085); line(c, '#1a1822', 0.011, -0.075, 0.085, -0.052, 0.106, -0.03, 0.09);
          [-0.24, 0.1].forEach(x => dot(c, x, 0.07, 0.04, 0.024, 'rgba(255,120,150,.5)'));
          line(c, '#5a9a3a', 0.026, -0.36, 0.27, -0.25, 0.18, -0.13, 0.12); line(c, '#a0d86a', 0.01, -0.36, 0.262, -0.25, 0.172, -0.13, 0.112);
          [[-0.35, 0.26, -2.5], [-0.34, 0.25, -1.7], [-0.27, 0.2, -2.7]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.13, 0.025, '#4a9a3a', '#c8f08a'));
          put(c, -0.2, 0.17, 0.5, 1, () => dot(c, 0, 0, 0.066, 0.046, '#1a1822'));
        },
      })(c, sp);
      sparks(c, [[-0.46, -0.22, 0.034], [0.42, -0.24, 0.034]], sp.aura);
    };
    // the raft, with a lamp to steer by
    A.gubetre = (c, sp) => {
      lamp(c, 0.2, -0.2, 0.3, '#ffb84a');
      heartTail(c, 0.36, 0.06, 1, '#3aa88a', '#c8fff0');
      [0.2, 0.13, 0.06, -0.01].forEach((y, i) => { const q = [sp.top, shade(sp.top, 1.2), sp.body, shade(sp.body, 1.15)][i]; const p = u => y - 0.14 * u ** 4; c.strokeStyle = shade(sp.top, 0.65); c.lineWidth = 0.085; c.beginPath(); for (let k = -10; k <= 8; k++) c.lineTo(k * 0.045, p(Math.min(0, k / 10))); c.stroke(); c.strokeStyle = q; c.lineWidth = 0.068; c.stroke(); c.strokeStyle = 'rgba(255,255,255,.3)'; c.lineWidth = 0.012; c.beginPath(); for (let k = -10; k <= 8; k++) c.lineTo(k * 0.045, p(Math.min(0, k / 10)) - 0.018); c.stroke(); });
      [-0.29, 0.02, 0.29].forEach(x => { c.fillStyle = '#7a4a24'; c.fillRect(x - 0.013, -0.05 - (x < -0.2 ? 0.02 : 0), 0.026, 0.29); });
      line(c, '#6a4424', 0.02, 0.24, -0.02, 0.25, -0.22, 0.21, -0.34); line(c, '#6a4424', 0.015, 0.21, -0.34, 0.15, -0.35, 0.12, -0.3);
      blob(c, rad(c, 0.12, -0.22, 0.12, '#fff8c8', '#ffb83a', '#e85a2a'), 0.06, -0.26, 0.12, -0.3, 0.18, -0.26, 0.185, -0.18, 0.12, -0.15, 0.055, -0.18);
      line(c, '#a83a24', 0.01, 0.065, -0.24, 0.12, -0.225, 0.175, -0.24); line(c, '#a83a24', 0.01, 0.06, -0.2, 0.12, -0.185, 0.18, -0.2); line(c, '#e8405a', 0.013, 0.12, -0.15, 0.125, -0.12, 0.12, -0.09);
      // straw hat
      face(c, 'happy', -0.14, 0.07, 1);
      blob(c, grad(c, -0.35, 0, 0.05, 0, '#ffe8a0', '#d8a84a', '#a87a2a'), -0.36, -0.06, -0.15, -0.25, 0.06, -0.06, -0.15, -0.025); for (let i = -3; i <= 3; i++) line(c, 'rgba(120,80,24,.5)', 0.007, -0.15, -0.23, -0.15 + i * 0.03, -0.14, -0.15 + i * 0.058, -0.055);
      sideFin(c, 0.08, 0.12, '#3aa88a', '#c8fff0', 1.1);
      sparks(c, [[-0.46, -0.2, 0.034], [0.48, -0.22, 0.034]], sp.aura);
    };
    // the lantern whose shadows run in circles
    A.guden = (c, sp) => {
      lamp(c, 0, 0, 0.5, '#ffb04a');
      heartTail(c, 0.24, 0.0, 1.25, '#ffb03a', '#fff0a0');
      for (let i = 0; i < 5; i++) veil(c, -0.1 + i * 0.05, 0.23, 1.75 - i * 0.09, 0.14, 0.012, i % 2 ? '#ffc83a' : '#e8304a', { ph: i, a: 1, end: 0.8, lines: 0, amp: 0.1 });
      const b = () => trace(c, [-0.19, -0.2, 0.19, -0.2, 0.265, -0.06, 0.265, 0.07, 0.19, 0.21, -0.19, 0.21, -0.265, 0.07, -0.265, -0.06]);
      b(); c.fillStyle = rad(c, -0.02, 0, 0.34, '#fffbd8', '#ffd05a', '#f0502a', '#b81a2a'); c.fill();
      within(c, b, () => { [-0.2, -0.1, 0.1, 0.2].forEach(x => { c.strokeStyle = 'rgba(160,30,20,.45)'; c.lineWidth = 0.009; c.beginPath(); c.moveTo(x * 0.7, -0.22); c.quadraticCurveTo(x * 1.45, 0, x * 0.7, 0.22); c.stroke(); });
        // galloping shadows
        [[-0.17, -0.12, 1], [0.0, -0.13, 1], [0.16, -0.12, 1]].forEach(([x, y]) => put(c, x, y, 0, 0.9, () => { blob(c, '#6a1420', -0.05, 0, -0.03, -0.022, 0.035, -0.02, 0.05, 0.004, 0.03, 0.016, -0.03, 0.016); blob(c, '#6a1420', -0.045, -0.005, -0.068, -0.045, -0.085, -0.03, -0.06, -0.05, -0.03, -0.018); [[-0.035, -0.066], [-0.025, -0.04], [0.03, 0.02], [0.04, 0.07]].forEach(([u, v]) => line(c, '#6a1420', 0.009, u, 0.008, (u + v) / 2, 0.025, v, 0.045)); line(c, '#6a1420', 0.011, 0.045, -0.01, 0.07, -0.02, 0.085, 0.0); }));
        [-0.15, 0.02, 0.17].forEach((x, i) => osman(c, x, 0.17 - (i % 2) * 0.01, 0.028)); });
      [[-0.235, 0.17], [0.23, 0.17]].forEach(([y, w]) => { c.fillStyle = '#8a1a24'; c.beginPath(); c.roundRect(-w, y - 0.026, w * 2, 0.052, 0.014); c.fill(); c.fillStyle = '#ffd04a'; c.fillRect(-w, y - 0.007, w * 2, 0.014); });
      line(c, '#ffd04a', 0.014, 0, -0.26, 0.01, -0.3, 0, -0.34);
      face(c, 'happy', -0.07, 0.04, 1);
      sideFin(c, 0.12, 0.08, '#ffb03a', '#fff0a0', 1.1);
      sparks(c, [[-0.42, -0.25, 0.036], [0.42, -0.26, 0.036], [-0.42, 0.22, 0.03]], sp.aura);
    };

    // ---- legends
    // Elephant Trunk Hill, swimming with the moon under its trunk
    A.guvoi = (c, sp) => {
      lamp(c, -0.2, 0.12, 0.42, '#d8f0ff');
      const S = through([[-0.18, 0.0, 0.19], [0.0, 0.03, 0.215], [0.2, 0.06, 0.165], [0.36, 0.02, 0.085], [0.47, -0.07, 0.04]], 90);
      const e = S[89];
      fan(c, e.x, e.y, -1.55, 0.45, 0.24, '#3aa89a', { n: 7, tip: '#d8fff0', ta: 1, notch: 0.25, root: 0.04 });
      // the moon in the gap
      dot(c, -0.305, 0.17, 0.082, 0.082, '#fffbe0'); dot(c, -0.325, 0.155, 0.03, 0.026, 'rgba(230,220,170,.6)');
      flesh(c, S, sp);
      // trunk down to the water
      const N = through([[-0.3, -0.06, 0.12], [-0.42, 0.02, 0.066], [-0.455, 0.15, 0.05], [-0.42, 0.27, 0.042], [-0.36, 0.3, 0.035]], 60);
      flesh(c, N, sp);
      for (let i = 0; i < 8; i++) line(c, rgba(sp.top, 0.55), 0.008, ...off(at(N, 0.36 + i * 0.07), 0.9), ...off(at(N, 0.375 + i * 0.07), 0), ...off(at(N, 0.36 + i * 0.07), -0.9));
      dot(c, -0.27, -0.04, 0.155, 0.155, sp.top); dot(c, -0.274, -0.044, 0.147, 0.147, rad(c, -0.33, -0.1, 0.26, shade(sp.body, 1.25), sp.body));
      blob(c, grad(c, -0.3, 0, -0.02, 0, sp.body, shade(sp.top, 0.9)), -0.24, -0.16, -0.12, -0.21, 0.01, -0.12, 0.0, 0.05, -0.1, 0.13, -0.2, 0.05); blob(c, 'rgba(255,190,190,.4)', -0.2, -0.12, -0.12, -0.16, -0.04, -0.1, -0.05, 0.03, -0.11, 0.08, -0.17, 0.02);
      blob(c, '#fff8e4', -0.37, 0.05, -0.31, 0.055, -0.33, 0.11, -0.4, 0.125, -0.385, 0.09);
      dot(c, -0.335, -0.06, 0.026, 0.03, '#141a24'); dot(c, -0.343, -0.071, 0.01, 0.011, '#ffffff'); line(c, sp.top, 0.012, -0.375, -0.1, -0.34, -0.115, -0.3, -0.1);
      dot(c, -0.29, 0.0, 0.03, 0.018, 'rgba(255,120,130,.4)');
      // trees and a pagoda on its back
      for (let i = 0; i < 24; i++) { const [x, y] = off(at(S, 0.16 + i * 0.029), 0.97); dot(c, x, y, 0.036, 0.026, ['#2a8a5a', '#5ac07a', '#1f6a4a'][i % 3]); }
      for (let i = 0; i < 3; i++) { const y = -0.2 - i * 0.05; c.fillStyle = '#fff0d0'; c.fillRect(0.045 - 0.028 + i * 0.005, y - 0.036, 0.056 - i * 0.01, 0.042); blob(c, '#c8402e', 0.045 - 0.062 + i * 0.012, y - 0.03, 0.045, y - 0.06, 0.045 + 0.062 - i * 0.012, y - 0.03, 0.045, y - 0.036); }
      line(c, '#ffd04a', 0.01, 0.045, -0.35, 0.045, -0.37, 0.045, -0.385);
      fan(c, 0.0, 0.2, 1.8, 0.7, 0.15, '#3aa89a', { n: 5, tip: '#d8fff0', ta: 1, notch: 0.2, root: 0.05 });
      sparks(c, [[-0.55, -0.2, 0.038], [0.36, -0.25, 0.036], [0.4, 0.24, 0.034]], sp.aura);
    };
    // the qilin carp
    A.gukylan = (c, sp) => {
      lamp(c, 0, 0, 0.58, '#ffd87a');
      const S = through([[-0.3, 0.0, 0.1], [-0.16, 0.05, 0.14], [0.04, 0.08, 0.14], [0.22, 0.02, 0.09], [0.35, -0.08, 0.046]], 100);
      const e = S[99];
      for (let i = 0; i < 6; i++) veil(c, e.x, e.y, -1.35 + i * 0.36, 0.34, 0.05, i % 2 ? '#ffb03a' : '#ff6a3a', { ph: i, tip: '#fff4b0', a: 1, end: 0.35, lines: 2, amp: 0.1 });
      for (let i = 0; i < 9; i++) { const [x, y] = off(at(S, 0.12 + i * 0.09), 0.9); veil(c, x, y, -0.85, 0.17, 0.034, i % 2 ? '#ff8a3a' : '#ffc83a', { ph: i, tip: '#fff4b0', a: 1, end: 0.2, lines: 0, amp: 0.12 }); }
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.1, t1: 0.98, rows: 7, a: 0.8, lit: 0.9, fill: '#8af0d0' });
      shine(c, S, 0.5, 0.05, 0.9);
      h.dragonHead(c, { ...sp, mane: '#ff8a3a', horn: '#ffd84a' }, -0.27, 0.0, 0.33, 0.05);
      [[-0.1, 0.17, 2.0], [0.13, 0.15, 1.2]].forEach(([x, y, a], i) => fan(c, x, y, a, a - 0.85, 0.19, '#ff8a3a', { n: 6, tip: '#fff0a0', ta: 1, notch: 0.2, root: 0.04, ph: i }));
      // auspicious clouds
      [[-0.48, 0.25], [0.3, 0.28]].forEach(([x, y]) => [[0, 0, 0.045], [0.055, 0.012, 0.036], [-0.05, 0.012, 0.034]].forEach(([dx, dy, r]) => { dot(c, x + dx, y + dy, r, r * 0.72, '#fff4e0'); c.strokeStyle = '#ffb86a'; c.lineWidth = 0.007; c.beginPath(); c.arc(x + dx, y + dy, r * 0.5, 0, 4.4); c.stroke(); }));
      sparks(c, [[-0.52, -0.26, 0.036], [0.14, -0.27, 0.034]], sp.aura);
    };
    // a crane of ink and cloud
    A.guhac = (c, sp) => {
      lamp(c, 0, -0.05, 0.55, '#e8f4ff');
      const wing = (x, y, r, q) => { for (let i = 8; i >= 0; i--) leaf(c, x + i * 0.02, y + i * 0.008, -2.0 + i * 0.21 + r, 0.4 - Math.abs(i - 2) * 0.02, 0.042, q, i < 6 ? '#2a3440' : '#8a98a8'); };
      wing(0.05, -0.02, 0.4, '#d0dce8');
      const S = through([[-0.18, 0.06, 0.065], [-0.05, 0.1, 0.1], [0.12, 0.11, 0.09], [0.28, 0.06, 0.05], [0.38, -0.01, 0.026]], 80);
      const e = S[79];
      for (let i = 0; i < 5; i++) veil(c, e.x - 0.02, e.y, -0.85 + i * 0.32, 0.34, 0.042, i % 2 ? '#2a3440' : '#6a7a8a', { ph: i, tip: '#e8f0f8', a: 0.92, end: 0.2, lines: 3, amp: 0.12 });
      dot(c, -0.16, 0.065, 0.078, 0.07, '#ffffff');
      flesh(c, S, sp);
      scales(c, S, '#8a9ab0', { t0: 0.45, t1: 0.98, rows: 6, a: 0.7, lit: 0.6 });
      const N = through([[-0.14, 0.06, 0.048], [-0.27, 0.03, 0.033], [-0.3, -0.09, 0.027], [-0.23, -0.18, 0.028], [-0.27, -0.26, 0.034]], 70);
      flesh(c, N, { top: '#1c2430', body: '#2e3a48', belly: '#5a6878' });
      dot(c, -0.285, -0.265, 0.056, 0.046, '#ffffff'); dot(c, -0.29, -0.298, 0.036, 0.02, '#e8302a');
      blob(c, grad(c, -0.52, 0, -0.32, 0, '#c8b88a', '#6a6a5a'), -0.33, -0.285, -0.43, -0.262, -0.525, -0.235, -0.43, -0.24, -0.33, -0.245);
      dot(c, -0.3, -0.268, 0.012, 0.013, '#10141c'); dot(c, -0.303, -0.272, 0.004, 0.004, '#ffffff');
      wing(-0.05, 0.01, 0.0, '#ffffff');
      [[0.02, 0.2, 1.5], [0.12, 0.18, 1.1]].forEach(([x, y, a], i) => veil(c, x, y - 0.03, a, 0.19, 0.036, i ? '#8a98a8' : '#3a4654', { ph: i, tip: '#f0f8ff', a: 0.9, end: 0.2, lines: 2, amp: 0.1 }));
      sparks(c, [[-0.5, 0.18, 0.036], [0.56, 0.22, 0.034], [0.56, -0.24, 0.036]], sp.aura);
    };
    // Moon Hill: an arch of stone with the full moon in it
    A.gutrang = (c, sp) => {
      lamp(c, 0, 0, 0.6, '#fff0b0');
      for (let i = 0; i < 6; i++) veil(c, 0.2, -0.05 + i * 0.022, -0.78 + i * 0.31, 0.38 - Math.abs(i - 2.5) * 0.03, 0.05, i % 2 ? '#8ac8f0' : '#c8e8ff', { ph: i, tip: '#ffffff', a: 0.9, end: 0.2, lines: 3, amp: 0.1 });
      const b = () => trace(c, [-0.4, 0.06, -0.33, -0.12, -0.18, -0.27, -0.02, -0.32, 0.13, -0.24, 0.24, -0.06, 0.24, 0.08, 0.1, 0.22, -0.12, 0.28, -0.32, 0.2]);
      b(); c.fillStyle = shade(sp.top, 0.7); c.fill();
      put(c, -0.002, 0, 0, 0.972, () => { b(); c.fillStyle = grad(c, 0, -0.3, 0, 0.28, shade(sp.body, 1.25), sp.body, sp.top); c.fill(); });
      within(c, b, () => {
        [[-0.3, -0.1, 0.1], [-0.12, -0.27, 0.12], [0.1, -0.2, 0.1], [0.2, 0.0, 0.08], [-0.34, 0.1, 0.09], [0.06, 0.22, 0.1], [-0.2, 0.25, 0.1]].forEach(([x, y, r], i) => { dot(c, x, y, r, r * 0.6, i % 2 ? 'rgba(60,150,100,.75)' : 'rgba(110,190,120,.7)'); dot(c, x - r * 0.2, y - r * 0.2, r * 0.5, r * 0.26, 'rgba(200,240,150,.5)'); });
        for (let i = 0; i < 9; i++) line(c, 'rgba(20,50,60,.3)', 0.008, -0.34 + i * 0.07, -0.2 + (i % 3) * 0.03, -0.33 + i * 0.07, -0.05, -0.35 + i * 0.07, 0.12);
      });
      // the arch and its moon
      dot(c, 0.0, 0.0, 0.15, 0.15, shade(sp.top, 0.62)); dot(c, 0.004, 0.004, 0.138, 0.138, '#1a2c5a');
      dot(c, 0.004, 0.004, 0.115, 0.115, rad(c, -0.03, -0.04, 0.19, '#ffffff', '#fff4b8', '#f0d070'));
      [[0.03, -0.04, 0.024], [-0.04, 0.03, 0.02], [0.045, 0.045, 0.016]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.85, 'rgba(220,180,90,.42)'));
      // the jade rabbit
      blob(c, '#ffffff', -0.035, 0.07, -0.045, 0.02, -0.01, 0.0, 0.03, 0.03, 0.045, 0.075, 0.0, 0.085); dot(c, -0.04, 0.0, 0.026, 0.024, '#ffffff'); leaf(c, -0.035, -0.015, -1.4, 0.055, 0.011, '#ffffff', '#ffd8e0'); leaf(c, -0.03, -0.012, -1.0, 0.055, 0.011, '#ffffff', '#ffd8e0'); dot(c, -0.05, -0.002, 0.005, 0.005, '#c8304a');
      face(c, 'sleepy', -0.27, 0.03, 0.72);
      fan(c, -0.1, 0.22, 1.9, 0.9, 0.14, '#8ac8f0', { n: 5, tip: '#ffffff', ta: 1, notch: 0.2, root: 0.04 });
      sparks(c, [[-0.5, -0.24, 0.04], [0.4, -0.27, 0.038], [0.48, 0.26, 0.034]], sp.aura);
    };

    // ---- the monster: Xuanwu, the black tortoise and its serpent
    A.guhuyenvu = (c, sp) => {
      lamp(c, 0, 0, 0.72, '#3aa8f0');
      const SN = { top: '#3aa884', body: '#8ae8b8', belly: '#f8ffe0' };
      paddle(c, 0.24, 0.13, 0.35, 0.29, 0.15, shade(sp.top, 0.8), sp.fin);
      paddle(c, -0.16, 0.06, 2.5, 0.27, 0.15, shade(sp.top, 0.8), sp.fin);
      const N = through([[-0.52, 0.02, 0.07], [-0.44, -0.0, 0.1], [-0.33, 0.04, 0.09], [-0.18, 0.08, 0.1]], 60);
      flesh(c, N, sp);
      veil(c, -0.5, 0.12, 1.9, 0.17, 0.028, '#c8e8f0', { ph: 1, tip: '#ffffff', a: 1, end: 0.2, lines: 1, amp: 0.12 });
      veil(c, -0.45, 0.13, 1.6, 0.14, 0.026, '#a8d0e0', { ph: 2, tip: '#ffffff', a: 1, end: 0.2, lines: 1, amp: 0.12 });
      snakeHead(c, -0.48, 0.02, 0.125, { top: '#2c4a70', body: '#6a9ac8', belly: '#e0f4ff' }, { kind: 'smile', iris: '#2a7ad8' });
      // the shell
      const sh = () => trace(c, [-0.3, 0.12, -0.27, -0.05, -0.12, -0.18, 0.06, -0.21, 0.24, -0.13, 0.36, 0.05, 0.34, 0.15, 0.08, 0.21, -0.18, 0.2]);
      sh(); c.fillStyle = '#0a1224'; c.fill();
      within(c, sh, () => {
        [[-0.14, -0.05, 0.125], [0.06, -0.09, 0.135], [0.24, -0.02, 0.11], [-0.22, 0.09, 0.095], [-0.04, 0.09, 0.125], [0.15, 0.1, 0.12], [0.32, 0.09, 0.09]].forEach(([x, y, r]) => {
          const H = k => [x + Math.cos((k / 6) * TAU + 0.5) * r * 0.86, y + Math.sin((k / 6) * TAU + 0.5) * r * 0.76];
          c.beginPath(); for (let k = 0; k < 6; k++) c.lineTo(...H(k)); c.closePath(); c.fillStyle = rad(c, x - r * 0.2, y - r * 0.3, r, '#7ac0e8', '#2a5a94', '#142c5a'); c.fill();
          c.beginPath(); for (let k = 0; k < 6; k++) { const [u, v] = H(k); c.lineTo(x + (u - x) * 0.6, y + (v - y) * 0.6); } c.closePath(); c.strokeStyle = '#8af0ff'; c.lineWidth = 0.007; c.stroke();
        });
        // the Dipper on its back
        const D = [[-0.21, -0.02], [-0.12, -0.08], [-0.04, -0.07], [0.04, -0.03], [0.05, 0.06], [0.18, 0.07], [0.2, -0.03]];
        c.strokeStyle = '#fff4b0'; c.lineWidth = 0.009; c.beginPath(); D.forEach(p => c.lineTo(...p)); c.lineTo(...D[3]); c.stroke();
        D.forEach(([x, y]) => { lamp(c, x, y, 0.06, '#ffe88a'); dot(c, x, y, 0.015, 0.015, '#ffffff'); });
        dot(c, 0.0, -0.17, 0.2, 0.024, 'rgba(255,255,255,.35)');
      });
      line(c, '#5ac8f0', 0.024, -0.29, 0.14, 0.04, 0.235, 0.35, 0.12); line(c, '#d8f8ff', 0.008, -0.28, 0.136, 0.04, 0.228, 0.34, 0.117);
      // the serpent coming over the top
      const fr = through([[0.5, 0.25, 0.016], [0.57, 0.12, 0.034], [0.47, 0.0, 0.05], [0.31, -0.02, 0.058], [0.17, -0.1, 0.06], [0.06, -0.22, 0.056], [-0.07, -0.29, 0.05], [-0.2, -0.28, 0.05]], 100);
      flesh(c, fr, SN); shine(c, fr, 0.4, 0.1, 0.9);
      for (let i = 0; i < 9; i++) { const [x, y] = off(at(fr, 0.08 + i * 0.095), 0.2); dot(c, x, y, 0.017, 0.013, '#ffe48a'); }
      snakeHead(c, -0.23, -0.25, 0.105, SN, { kind: 'happy', spots: 'rgba(255,255,255,.4)' });
      // big fore flippers
      paddle(c, -0.2, 0.14, 1.75, 0.22, 0.17, sp.body, sp.fin); paddle(c, 0.2, 0.17, 1.15, 0.2, 0.15, sp.body, sp.fin);
      sparks(c, [[-0.56, -0.24, 0.036], [0.42, -0.28, 0.038], [0.02, 0.33, 0.03]], sp.aura);
    };
    return A;
  };

  const f = W.brush.row('guilin');
  const fish = [
    f('gutramco', 1, ['Grass Carp', 'Cá Trắm Cỏ Li Giang'], [1, 15], ['#7a7a3a', '#c8c480', '#fff8d8', '#8a8a4a', '#d0d094']),
    f('gume', 1, ['Bighead Carp', 'Cá Mè Hoa'], [1, 18], ['#4a5460', '#98a4a8', '#f0f0e8', '#5a6670', '#a8b4bc']),
    f('guvuxuong', 1, ['Wuchang Bream', 'Cá Vũ Xương'], [0.3, 3], ['#5a6a84', '#a8b8cc', '#f8fcff', '#5a6a84', '#a8b8cc']),
    f('gungangda', 1, ['Yellowhead Catfish', 'Cá Ngạnh Vàng'], [0.05, 0.4], ['#8a6a1a', '#e8c040', '#fff4b8', '#c89a2a', '#ffe88a']),
    f('guchach', 1, ['Li River Loach', 'Chạch Sông Li'], [0.02, 0.15], ['#a87a3a', '#e8c080', '#fff4d8', '#d8a85a', '#fff0c0']),
    f('gulatre', 1, ['Bamboo Leaf Fish', 'Cá Lá Tre'], [0.02, 0.15], ['#3a8a3a', '#8ad05a', '#f0ffc8', '#5aa83a', '#d8f890']),
    f('gucaque', 2, ['Mandarin Fish', 'Cá Quế'], [0.5, 6], ['#8a7a2a', '#d8c45a', '#fff8d0', '#a8943a', '#f0e08a']),
    f('guhoaque', 2, ['Osmanthus Fish', 'Cá Hoa Quế'], [0.1, 1], ['#e88a1a', '#ffc04a', '#fff8d0', '#ffa82a', '#ffe88a']),
    f('gubun', 2, ['Rice Noodle Fish', 'Cá Bún Quế Lâm'], [0.3, 2], ['#c8d4e8', '#ffffff', '#ffffff', '#e8504a', '#ffc8a0']),
    f('guongtre', 2, ['Bamboo Fish', 'Cá Ống Tre'], [0.3, 2.5], ['#4a8a3a', '#8ac85a', '#e8f8b0', '#4a9a3a', '#c8f08a']),
    f('guquat', 2, ['Paper Fan Fish', 'Cá Quạt Giấy'], [0.1, 0.9], ['#a82a3a', '#f0605a', '#ffd8c8', '#d8404a', '#ffc0a8']),
    f('gutramden', 3, ['Black Carp', 'Cá Trắm Đen'], [5, 45], ['#1c2434', '#48566e', '#b8c4d4', '#242e40', '#5a6a88']),
    f('guhang', 3, ['Golden-line Cavefish', 'Cá Hang Kim Tuyến'], [0.05, 0.5], ['#f0b0b0', '#ffdcd8', '#ffffff', '#ffc0c0', '#fff4f0'], {}, { ph: ['night', 'dusk'], or: { wx: ['fog', 'rain'] } }),
    f('guamtra', 3, ['Teapot Fish', 'Cá Ấm Trà'], [0.4, 3], ['#6a2a1a', '#b8583a', '#f0b08a', '#5ab86a', '#d8f8b0']),
    f('guchimcoc', 3, ['Cormorant Fish', 'Cá Chim Cốc'], [1, 6], ['#141c28', '#2a3a4c', '#7aa0a8', '#1f3a44', '#5ab8b0']),
    f('guthuymac', 3, ['Ink Painting Fish', 'Cá Thủy Mặc'], [0.3, 3], ['#1c242e', '#5a6875', '#ffffff', '#3a4652', '#c8d4dc'], {}, { wx: ['fog', 'rain', 'petals'], or: { ph: ['dawn', 'dusk'] } }),
    f('gukynhong', 4, ['Giant Salamander', 'Kỳ Nhông Khổng Lồ'], [10, 60], ['#4a3428', '#8a6448', '#d8b890', '#6a4a34', '#b08a64'], { aura: '#e8c8a0' }, { ph: ['night', 'dusk', 'dawn'] }),
    f('gucatam', 4, ['Chinese Sturgeon', 'Cá Tầm Trung Hoa'], [50, 450], ['#4a5a64', '#8a9ea4', '#f8f4e8', '#5a6a72', '#a8bcc0'], { aura: '#c8e0e8' }),
    f('gugautruc', 4, ['Panda Fish', 'Cá Gấu Trúc'], [2, 14], ['#d0d4dc', '#ffffff', '#ffffff', '#1a1822', '#5a5468'], { aura: '#d8f8b0' }),
    f('gubetre', 4, ['Bamboo Raft Fish', 'Cá Bè Tre'], [3, 18], ['#8a6a2a', '#d8b85a', '#fff0b0', '#3aa88a', '#c8fff0'], { aura: '#ffd88a' }, { ph: ['dusk', 'night', 'dawn'], or: { wx: ['fog'] } }),
    f('guden', 4, ['Revolving Lantern Fish', 'Cá Đèn Kéo Quân'], [1, 8], ['#b81a2a', '#ff7a3a', '#ffe08a', '#ffb03a', '#fff0a0'], { aura: '#ffc86a' }, { ph: ['night', 'dusk'] }),
    f('guvoi', 5, ['Elephant Trunk Hill', 'Voi Đá Tượng Tỵ Sơn'], [3000, 9000], ['#3a6a70', '#7ab0a8', '#d8f0e0', '#3aa89a', '#d8fff0'], { sz: 1.6, aura: '#c8f8f0' }, { ph: ['dawn', 'dusk'], or: { wx: ['fog', 'rainbow'] } }),
    f('gukylan', 5, ['Qilin Carp', 'Cá Chép Kỳ Lân'], [60, 200], ['#0c7a6a', '#3ad0a8', '#fff4c0', '#ff8a3a', '#fff0a0'], { scales: '#0a6a5a', aura: '#ffe08a' }, { ph: ['day', 'dawn'], or: { wx: ['petals', 'rainbow'] } }),
    f('guhac', 5, ['Ink Crane', 'Hạc Thủy Mặc'], [8, 40], ['#c0ccd8', '#f4f8fc', '#ffffff', '#2a3440', '#8a98a8'], { aura: '#e8f4ff' }, { wx: ['fog', 'rain'], or: { ph: ['dawn'] } }),
    f('gutrang', 5, ['Moon Hill Fish', 'Cá Núi Trăng'], [100, 500], ['#4a6a74', '#8ab0b0', '#d8f0e8', '#8ac8f0', '#ffffff'], { aura: '#fff4b8' }, { ph: ['night'], or: { wx: ['meteor'] } }),
    { ...f('guhuyenvu', 6, ['Xuanwu, the Black Tortoise', 'Thần Thú Huyền Vũ'], [6000, 25000], ['#101c30', '#2c4a70', '#a8c8d8', '#1f6a9a', '#8ae8ff'], { sz: 2.6, aura: '#7ad8ff' }), sk: 'coil' },
  ];
  W.add({
    maps: {
      guilin: {
        icon: '🎋', n: ['Guilin', 'Quế Lâm'], d: ['Green peaks stand in the mist along the Li River', 'Núi xanh đứng trong sương dọc dòng Li Giang'],
        wx: [['clear', 28], ['fog', 20], ['rain', 18], ['petals', 12], ['rainbow', 8], ['storm', 7], ['meteor', 7]],
        feat: ['🎋', 'Poet of the Li River', 'Thi Sĩ Li Giang'], track: 'boss-dragon',
        water: { night: ['#345a80', '#1c3a60', '#102644', '#081428'], dawn: ['#ffdcc4', '#b8ccc8', '#5a98a0', '#28606e'], day: ['#c8f0e4', '#6cc8bc', '#3498a0', '#1c6474'], dusk: ['#ffb482', '#c07a88', '#4e5288', '#1e2850'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.guvoi': 'Comes to drink at dawn and dusk, or in mist and under rainbows', 'perk.gukylan': 'Brings luck at dawn and by day, or among petals and rainbows', 'perk.guhac': 'Steps out of the mist and rain, or at dawn', 'perk.gutrang': 'Rises at night, or while stars are falling' },
      vi: { 'perk.guvoi': 'Ra sông uống nước lúc bình minh, hoàng hôn hoặc khi có sương, cầu vồng', 'perk.gukylan': 'Mang điềm lành vào bình minh, ban ngày hoặc khi hoa rơi, có cầu vồng', 'perk.guhac': 'Bước ra từ sương và mưa, hoặc lúc bình minh', 'perk.gutrang': 'Hiện lên vào ban đêm hoặc khi có mưa sao băng' },
    },
    art,
    swim: { guvoi: ['body', 0.02, 0.6, 0.7], gukylan: ['body', 0.03, 0.45, 0.9], guhac: ['body', 0.026, 0.55, 0.8], gutrang: ['bob', 0.03], guhuyenvu: ['bob', 0.028], gukynhong: ['body', 0.03, 0.5, 0.9], gubun: ['bob', 0.03], guamtra: ['bob', 0.03], guquat: ['bob', 0.03], guongtre: ['bob', 0.03], gugautruc: ['bob', 0.03], gubetre: ['bob', 0.03], guden: ['bob', 0.03] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

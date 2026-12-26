// Pixel Fishing map pack: Bali (map 'bali', fish bl…). Tools: world-brush.js, world-kinds.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush || !W.brush.kinds) require('./world-kinds.js');
  const TAU = Math.PI * 2;
  const { land: G } = W.brush;
  const { mix, poly, blob } = G;

  // ================================================================ the scene
  function far(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    // Mount Agung in its scarf of cloud
    const x = w * (w < 480 ? 0.3 : 0.36);
    const y = HZ - 108 * s;
    c.fillStyle = K.lin(c, y, HZ, [[0, a('#6f86a8')], [0.6, a('#86a8b4')], [1, a('#a8ccc0')]]);
    c.beginPath();
    c.moveTo(x - 210 * s, HZ + 4);
    c.bezierCurveTo(x - 100 * s, HZ - 22 * s, x - 48 * s, y + 26 * s, x - 13 * s, y);
    c.lineTo(x - 3 * s, y + 5 * s);
    c.lineTo(x + 11 * s, y + 1 * s);
    c.bezierCurveTo(x + 50 * s, y + 30 * s, x + 100 * s, HZ - 20 * s, x + 220 * s, HZ + 4);
    c.fill();
    [[-34, 58, 46], [30, 66, 56], [-4, 50, 38]].forEach(([dx, dy, l]) => { K.ell(c, x + dx * s, HZ - dy * s, l * s, 5.5 * s, K.rgba(a('#ffffff'), 0.62)); K.ell(c, x + (dx + 12) * s, HZ - (dy + 4) * s, l * 0.55 * s, 5 * s, K.rgba(a('#ffffff'), 0.5)); });
    G.hills(c, E, w * 0.42, w + 30, 34 * s, '#8cc49a', '#5f9c78', 0.018, 1);
  }
  // a meru: a shrine under many black thatched roofs
  function meru(c, E, x, y, n, wd, step) {
    const a = G.amb(E);
    const top = y - 9 * step / 6;
    c.fillStyle = a('#b85a3a');
    c.fillRect(x - wd * 0.62, y - step * 1.5, wd * 1.24, step * 1.6);
    c.fillStyle = a('#e8a868');
    c.fillRect(x - wd * 0.72, y - step * 0.4, wd * 1.44, step * 0.5);
    c.fillStyle = E.dark ? '#ffd07a' : a('#5a3024');
    c.fillRect(x - wd * 0.16, y - step * 1.25, wd * 0.32, step * 0.95);
    for (let i = 0; i < n; i++) {
      const k = wd * (1.12 - (i / n) * 0.72);
      const v = top - i * step;
      c.fillStyle = a('#c88a4a');
      c.fillRect(x - k * 0.34, v - step * 0.95, k * 0.68, step);
      blob(c, a(i % 2 ? '#3c3440' : '#4a4250'), x - k, v, x - k * 0.62, v - step * 0.5, x - k * 0.3, v - step * 0.8, x + k * 0.3, v - step * 0.8, x + k * 0.62, v - step * 0.5, x + k, v, x, v + step * 0.12);
      c.fillStyle = a('#ffc85a');
      c.fillRect(x - k * 0.92, v - step * 0.02, k * 1.84, Math.max(0.7, step * 0.09));
    }
    const v = top - n * step;
    poly(c, a('#ffd04a'), x - wd * 0.09, v + step * 0.3, x, v - step * 0.9, x + wd * 0.09, v + step * 0.3);
  }
  function near(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const r = K.rng(808);
    // rice terraces step down the right-hand hill
    const x0 = w * 0.64;
    for (let i = 0; i < 7; i++) {
      const hh = (62 - i * 8.6) * s;
      c.fillStyle = a(i % 2 ? '#7ac85a' : '#a4dc6a');
      c.beginPath();
      c.moveTo(x0 + (6 - i) * w * 0.012 + i * -4, HZ + 6);
      for (let k = 0; k <= 30; k++) { const u = k / 30; c.lineTo(x0 + (6 - i) * 14 * s * (1 - u) + u * (w + 20 - x0), HZ - hh * Math.sin(u * 1.5) ** 0.8 - Math.sin(u * 9 + i) * 2.4 * s); }
      c.lineTo(w + 20, HZ + 6);
      c.fill();
      c.strokeStyle = K.rgba(a('#eaffc0'), 0.6);
      c.lineWidth = 1.1 * s;
      c.stroke();
    }
    for (let i = 0; i < 9; i++) K.palm(c, r, w * (0.72 + i * 0.033), HZ - (12 + r() * 26) * s, (22 + r() * 14) * s, (r() - 0.5) * 0.4, E.dark, 0);
    // the split gate and jungle on the left
    G.bank(c, E, -60 * s, w * 0.3, 11 * s, '#8ac46a', '#4a8458');
    G.bush(c, E, -8, w * 0.24, 8, 13 * s, ['#3f8a50', '#5aa85a', '#2f7048'], r, -4 * s);
    const gx = w * 0.13;
    const gy = HZ - 6 * s;
    G.lampAt(c, E, gx, gy - 14 * s, 42 * s);
    [-1, 1].forEach(d => {
      const p = [];
      for (let i = 0; i < 6; i++) p.push(gx + d * (5 + (6 - i) * 4.4) * s, gy - i * 8.4 * s, gx + d * (5 + (6 - i) * 4.4) * s, gy - (i + 0.7) * 8.4 * s);
      poly(c, a('#c8704a'), gx + d * 4 * s, gy + 3, ...p, gx + d * 4 * s, gy - 58 * s);
      for (let i = 0; i < 6; i++) { c.fillStyle = a(i % 2 ? '#e8b080' : '#a85a3c'); const l = (6 - i) * 4.4 * s; c.fillRect(d > 0 ? gx + 5 * s : gx - 5 * s - l, gy - (i + 0.72) * 8.4 * s, l, 2.4 * s); }
    });
    [[0.02, 72, 0.25], [0.24, 62, 0.35], [0.965, 82, -0.25]].forEach(([u, hh, l]) => K.palm(c, r, w * u, HZ + 2, hh * s, l, E.dark, 0));
    // the lake temple on its own small island
    const tx = w * (w < 480 ? 0.48 : 0.5);
    G.lampAt(c, E, tx, HZ - 20 * s, 70 * s);
    c.fillStyle = K.lin(c, HZ - 6 * s, HZ + 6, [[0, a('#b8a890')], [1, a('#7a6a60')]]);
    c.fillRect(tx - 44 * s, HZ - 5 * s, 88 * s, 8 * s);
    G.bush(c, E, tx - 44 * s, tx + 46 * s, 11, 6 * s, ['#e85a7a', '#5aa85a', '#ffb84a', '#3f8a50'], r, -3 * s);
    meru(c, E, tx - 6 * s, HZ - 5 * s, 9, 15 * s, 8 * s);
    meru(c, E, tx + 27 * s, HZ - 5 * s, 3, 13 * s, 8 * s);
    // two tedung, the ceremonial umbrellas
    [[-30, '#ffd04a'], [-39, '#ffffff']].forEach(([dx, q]) => { c.fillStyle = a('#8a5a3a'); c.fillRect(tx + dx * s - 0.6 * s, HZ - 27 * s, 1.2 * s, 24 * s); blob(c, a(q), tx + (dx - 8) * s, HZ - 24 * s, tx + dx * s, HZ - 32 * s, tx + (dx + 8) * s, HZ - 24 * s, tx + dx * s, HZ - 25.5 * s); });
  }
  // a jukung: outriggers, a painted face, a striped sail
  function front(c, E) {
    const jukung = q => (x, y, z) => G.boat(c, E, x, y, z, '#ffffff', q, (g, a) => {
      g.fillStyle = a('#a8743c');
      g.fillRect(-2, -56, 3, 58);
      const cols = [q, '#ffffff', '#ffd04a', '#ffffff', q];
      cols.forEach((k, i) => { const u = i / 5; const v = (i + 1) / 5; poly(g, a(k), -30 + u * 30 + 0, -6 - u * 50, 30 - u * 6, -14 - u * 44, 30 - v * 6, -14 - v * 44, -30 + v * 30, -6 - v * 50); });
      g.strokeStyle = a('#c89a5a');
      g.lineWidth = 2.4;
      [-16, 18].forEach(d => { g.beginPath(); g.moveTo(d, -3); g.quadraticCurveTo(d + 4, 4, d + 3, 13); g.stroke(); });
      g.lineWidth = 3.4;
      g.beginPath();
      g.moveTo(-34, 14);
      g.lineTo(36, 14);
      g.stroke();
    });
    G.fleet(E, [[0.66, 50, 0.86, 0, jukung('#e8405a')], [0.86, 28, 0.5, 0, jukung('#3a9ae0')], [0.22, 78, 1, 1000, jukung('#3ab88a')]]);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { line, fish, bars, spots, runs, both, spirit } = W.brush.kinds(h);
    const { grad, rad, shade, within, put, gem, bloom, leaf, heartTail, sideFin, paddle, toon, real, mermaid, trace, star } = B;
    const { rgba, at, off, flesh, shine, scales, fan, veil, ridge, dot, lamp, sparks, through, face, FX } = h;
    const P = B.poly;
    const blob = B.blob;
    const plumeria = (c, x, y, r, turn = 0) => { for (let k = 0; k < 5; k++) leaf(c, x, y, k * 1.257 + turn, r, r * 0.36, '#ffd86a', '#ffffff'); };
    return {
      // ---- the reefs of Menjangan and Amed
      bllemuru: fish('herring', { h: 0.1, marks: both(spots(1, 0.02, '#2a3a5a', 0.4, 0.4, 0.3, 0.31), runs([0.5, 0.012, '#ffd86a'])) }),
      blcaserio: fish('barb', { h: 0.12, tail: ['fork', 0.18, 0.15, '#ffd23a', '#fff4b0'], dor: [[0.26, 0.88, 0.06, 0.5, 16]], marks: M => { for (let i = 0; i < 12; i++) M.run(rgba('#ffd84a', 0.85), 0.012, 1 - i * 0.06, 0.5 + i * 0.012, 1); }, sa: 0.3 }),
      blanthias: fish('perch', { h: 0.13, tail: ['lune', 0.22, 0.17], dor: [[0.22, 0.86, 0.08, 0.5, 14], [0.24, 0.27, 0.19, 0.9, 2]], marks: runs([0.0, 0.02, '#b87aff', 0.13, 0.32]), eye: [0.14, 0.3, 0.026, '#c88aff'] }),
      blthiaxanh: fish('disc', { h: 0.15, tail: ['fork', 0.17, 0.14], sa: 0.5, rows: 9, eye: [0.13, 0.28, 0.026, '#e8f8ff'] }),
      blbonglua: fish('goby', { p: 'long', h: 0.066, x: [-0.42, 0.28], tail: ['round', 0.15, 0.09, '#c8202a', '#4a1020'], dor: [[0.24, 0.29, 0.26, 0.95, 3, '#fff4c0', '#ff8a6a'], [0.42, 0.96, 0.09, 0.6, 16, '#ff6a3a', '#a81a2a']], anal: [[0.46, 0.96, 0.075, 0.6, 14, '#ff6a3a', '#a81a2a']], sc: 0, marks: M => { for (let i = 0; i < 8; i++) M.bar(0.56 + i * 0.06, 0.034, `rgba(240,60,40,${0.12 + i * 0.09})`); } }),
      blheho: fish('perch', { h: 0.15, p: 'blunt', tail: ['round', 0.14, 0.11], dor: [[0.2, 0.88, 0.075, 0.5, 16]], sc: 0, marks: both(M => { for (let i = 0; i < 9; i++) M.run('#ffffff', 0.018, 1 - i * 0.004, 0.02, 1); }, bars(1, 0.24, 0.24, 0.026, '#ffffff')) }),
      blbanggai: fish('disc', { h: 0.13, p: 'oval', tail: ['fork', 0.24, 0.17, '#1c1c28', '#f4f8ff'], dor: [[0.3, 0.44, 0.22, 0.75, 5, '#1c1c28', '#e8f0ff'], [0.56, 0.7, 0.2, 0.8, 7, '#1c1c28', '#e8f0ff']], anal: [[0.56, 0.72, 0.2, 0.8, 8, '#1c1c28', '#e8f0ff']], pel: [0.34, 0.17, '#1c1c28', '#e8f0ff'], sc: 0, marks: both(bars(3, 0.14, 0.62, 0.028, '#1c1c28'), spots(12, 0.01, '#ffffff', 0.8, -0.8, 0.66, 0.98)) }),
      // ---- uncommon
      blmandarin: fish('goby', { h: 0.12, tail: ['round', 0.17, 0.13, '#ff7a2a', '#2a6ae8'], dor: [[0.24, 0.4, 0.17, 0.3, 6, '#2a6ae8', '#ff8a3a'], [0.44, 0.88, 0.12, 0.5, 12, '#2ab0c8', '#ff8a3a']], anal: [[0.52, 0.88, 0.09, 0.5, 10, '#2a6ae8', '#ff8a3a']], pec: [0.27, -0.35, 0.18, '#2ab0c8', '#ff8a3a'], sc: 0, marks: M => { for (let j = 0; j < 4; j++) { const g = k => u => k + Math.sin(u * 15 + j * 2.2) * 0.22; M.run('#1c4ac8', 0.038, g(0.75 - j * 0.48), 0.12, 1); M.run('#ff8a2a', 0.024, g(0.75 - j * 0.48), 0.12, 1); } } }),
      blidol: fish('disc', { h: 0.2, p: [[0, 0.04], [0.09, 0.14], [0.2, 0.55], [0.36, 1], [0.58, 0.96], [0.82, 0.4], [0.94, 0.16], [1, 0.15]], tail: ['cut', 0.12, 0.1, '#1a1620', '#ffffff'], dor: [[0.36, 0.42, 0.2, 1.2, 3, '#ffffff', '#ffffff'], [0.4, 0.92, 0.1, 0.6, 12, '#ffd83a', '#ffffff']], anal: [[0.44, 0.9, 0.1, 0.6, 11, '#1a1620', '#ffffff']], pel: null, sc: 0, eye: [0.21, 0.42, 0.022, '#ffa84a'], marks: both(bars(1, 0.26, 0.26, 0.075, '#1a1620'), bars(1, 0.5, 0.5, 0.05, '#fff4b0'), bars(1, 0.72, 0.72, 0.085, '#1a1620'), M => dot(M.c, ...M.T(0.1, 0.3), 0.035, 0.02, '#ff8a2a')) }),
      bldieu: (c, sp) => {
        // a kite shaped like a fish, flown at the kite festival
        [-0.5, 0.0, 0.5].forEach((a, i) => veil(c, 0.18, -0.02 + i * 0.02, a * 0.7, 0.42, 0.055, ['#ff5a7a', '#ffffff', '#ffc83a'][i], { ph: i * 2, tip: ['#ffb0c0', '#ffe0e8', '#fff0a0'][i], a: 1, end: 0.7, lines: 2, amp: 0.13 }));
        P(c, sp.top, -0.44, 0, -0.1, -0.31, 0.26, 0, -0.1, 0.31); P(c, sp.body, -0.42, 0, -0.1, -0.285, -0.1, 0.285); P(c, '#ffd84a', -0.1, -0.285, 0.235, 0, -0.1, 0.285); P(c, '#ff7a9a', -0.1, -0.15, 0.08, 0, -0.1, 0.15);
        line(c, '#8a5a34', 0.013, -0.43, 0, -0.1, 0, 0.25, 0); line(c, '#8a5a34', 0.013, -0.1, -0.3, -0.1, 0, -0.1, 0.3); face(c, 'happy', -0.23, 0.005, 0.72); line(c, '#ffffff', 0.007, -0.24, 0.1, -0.36, 0.24, -0.55, 0.3);
        [[-0.1, -0.31], [-0.1, 0.31]].forEach(([x, y]) => [-0.3, 0.3].forEach(d => line(c, '#ff5a7a', 0.012, x, y, x + 0.05, y + d * 0.03, x + 0.1, y + d * 0.08)));
      },
      // a palm-leaf basket of flowers
      blcanang: (c, sp) => {
        heartTail(c, 0.27, 0.06, 1.05, '#ffb0d0', '#fff0f8');
        P(c, shade(sp.top, 0.9), -0.31, -0.05, 0.31, -0.05, 0.24, 0.23, -0.24, 0.23); P(c, grad(c, 0, -0.05, 0, 0.23, '#e8f0a0', '#a8c85a'), -0.3, -0.045, 0.3, -0.045, 0.235, 0.22, -0.235, 0.22);
        for (let i = 0; i < 11; i++) P(c, i % 2 ? '#f4f8c0' : '#8ab84a', -0.31 + i * 0.056, -0.05, -0.282 + i * 0.056, -0.09, -0.254 + i * 0.056, -0.05);
        [-0.18, 0.0, 0.18].forEach(x => line(c, 'rgba(100,140,50,.45)', 0.009, x * 1.2, -0.04, x, 0.21));
        [['#ff5a7a', -0.2, -0.1], ['#ffc83a', -0.07, -0.14], ['#7a5ae8', 0.07, -0.13], ['#ffffff', 0.2, -0.1]].forEach(([q, x, y]) => { for (let k = 0; k < 7; k++) dot(c, x + Math.cos(k * 0.9) * 0.045, y + Math.sin(k * 0.9) * 0.032, 0.033, 0.027, k % 2 ? q : shade(q, 1.15)); }); plumeria(c, 0.0, -0.19, 0.1, 0.3);
        line(c, '#8a4a2a', 0.01, 0.15, -0.12, 0.19, -0.24, 0.22, -0.32); dot(c, 0.222, -0.325, 0.011, 0.011, '#ff7a3a'); veil(c, 0.22, -0.33, -1.7, 0.1, 0.014, '#ffffff', { ph: 1, a: 0.6, end: 0, lines: 0, amp: 0.3 });
        face(c, 'happy', -0.07, 0.07, 1); sideFin(c, 0.15, 0.09, '#8ab84a', '#f4f8c0', 1.1);
      },
      bldua: toon({}, {
        kind: 'happy', under: c => heartTail(c, 0.25, 0.02, 1.15, '#4aa85a', '#d8f8a0'),
        skin(c) { dot(c, 0, 0, 0.32, 0.28, rad(c, -0.1, -0.1, 0.42, '#a8e07a', '#5ab05a', '#2f8048')); dot(c, 0, -0.25, 0.23, 0.085, '#ffffff'); dot(c, 0, -0.25, 0.18, 0.055, '#c8f0f4'); [-0.2, 0.08, 0.22].forEach(x => line(c, 'rgba(255,255,255,.22)', 0.014, x * 0.7, -0.18, x * 1.15, 0, x * 0.7, 0.24)); },
        over(c) { line(c, '#ff5a7a', 0.022, 0.03, -0.22, 0.09, -0.36); line(c, '#ffffff', 0.022, 0.05, -0.267, 0.065, -0.303); P(c, '#ffb03a', -0.13, -0.24, -0.04, -0.37, 0.01, -0.24); line(c, '#8a5a34', 0.008, -0.04, -0.37, -0.045, -0.2); plumeria(c, 0.16, -0.18, 0.09); sideFin(c, 0.14, 0.08, '#4aa85a', '#d8f8a0', 1.2); },
      }),
      blthiencam: fish('disc', { h: 0.215, marks: M => { for (let i = 0; i < 11; i++) M.run(i % 2 ? '#ffe04a' : '#2a4ac8', 0.02, u => 0.95 - i * 0.19 + u * 0.25, 0.28, 0.98); M.bar(0.14, 0.032, '#141a3a', 1, -0.3); M.bar(0.2, 0.012, '#6ab8ff', 1, -0.6); M.bar(0.29, 0.034, '#141a3a', 0.6, -0.9); }, tail: ['round', 0.13, 0.12, '#ffd83a', '#fff4b0'], sc: 0 }),
      // ---- rare
      // a rhinopias dressed in lace
      blmao: (c, sp) => {
        const tuft = (x, y, a, l) => { leaf(c, x, y, a, l, l * 0.17, sp.fin, sp.tip); leaf(c, x + Math.cos(a) * l * 0.45, y + Math.sin(a) * l * 0.45, a + 0.7, l * 0.4, l * 0.1, sp.fin, sp.tip); leaf(c, x + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, a - 0.7, l * 0.4, l * 0.1, sp.fin, sp.tip); };
        [-0.5, -0.16, 0.18, 0.5].forEach(a => tuft(0.2, 0, a, 0.26));
        [[-0.2, -0.13, -2.1], [-0.12, -0.17, -1.8], [-0.03, -0.18, -1.55], [0.06, -0.15, -1.3], [0.14, -0.1, -1.0]].forEach(([x, y, a]) => tuft(x, y, a, 0.19)); [[0.02, 0.14, 1.5], [0.12, 0.1, 1.1]].forEach(([x, y, a]) => tuft(x, y, a, 0.15));
        real(c, sp, { p: 'blunt', h: 0.17, x: [-0.42, 0.22], sc: 0, pec: [0.33, -0.35, 0.21], eye: [0.17, 0.72, 0.03, '#ffe08a'], mouth: [0.1, -0.06], marks: M => { for (let i = 0; i < 14; i++) { M.c.strokeStyle = i % 2 ? '#ffe8a0' : shade(sp.top, 0.7); M.c.lineWidth = 0.009; M.c.beginPath(); M.c.ellipse(...M.T(0.22 + ((i * 0.618) % 1) * 0.72, 0.85 - i * 0.125), 0.04, 0.03, i, 0, 5.4); M.c.stroke(); } } });
        tuft(-0.31, -0.13, -1.9, 0.16); tuft(-0.4, 0.06, 2.4, 0.1); tuft(-0.34, 0.1, 2.0, 0.1);
      },
      blbatik: (c, sp) => real(c, sp, { p: 'oval', h: 0.18, x: [-0.42, 0.24], tail: ['cut', 0.2, 0.18], dor: [[0.22, 0.86, 0.12, 0.5, 14]], anal: [[0.56, 0.86, 0.11, 0.6, 9]], pel: [0.36, 0.13], pec: [0.29, -0.2, 0.13], eye: [0.14, 0.28, 0.027, '#ffe8b0'], sc: 0,
        marks: M => { const g = M.c; for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const [x, y] = M.T(0.32 + i * 0.1 + (j % 2) * 0.05, 0.78 - j * 0.5); [0, 1, 2, 3].forEach(k => leaf(g, x, y, k * 1.571 + 0.78, 0.045, 0.014, '#fff0cc', '#e8a84a')); dot(g, x, y, 0.01, 0.01, '#3a1c14'); } [0.62, 0.12, -0.4].forEach(k => M.run('rgba(255,240,204,.7)', 0.007, u => k + Math.sin(u * 22) * 0.1, 0.27, 1)); } }),
      // a gong that hums when it is happy
      blgong: (c, sp) => {
        fan(c, 0.24, 0, -0.7, 0.7, 0.26, '#e8405a', { n: 8, tip: '#ffc0a0', ta: 1, notch: 0.15, root: 0.04 });
        dot(c, 0, 0, 0.3, 0.29, sp.top); dot(c, -0.008, -0.006, 0.283, 0.274, rad(c, -0.1, -0.12, 0.45, '#fff4b0', sp.body, sp.top)); dot(c, -0.008, 0, 0.225, 0.217, rgba(sp.top, 0.55)); dot(c, -0.008, 0, 0.213, 0.206, rad(c, -0.06, -0.08, 0.32, '#fff0a0', sp.body, '#d8922a'));
        for (let i = 0; i < 16; i++) { const a = i * 0.393; leaf(c, Math.cos(a) * 0.226, Math.sin(a) * 0.218, a, 0.05, 0.016, '#a85a1a', '#c87a2a'); }
        dot(c, -0.008, 0, 0.09, 0.088, sp.top); dot(c, -0.012, -0.005, 0.082, 0.08, rad(c, -0.03, -0.03, 0.11, '#ffffff', '#ffe88a', '#e8a83a')); face(c, 'happy', -0.03, 0.0, 1.25);
        line(c, '#c8303a', 0.018, -0.12, -0.26, -0.08, -0.34, 0.06, -0.34, 0.11, -0.26); [[-0.42, -0.1], [-0.46, 0.0], [-0.42, 0.1]].forEach(([x, y], i) => { c.strokeStyle = 'rgba(255,232,150,.8)'; c.lineWidth = 0.012; c.beginPath(); c.arc(-0.1, 0, 0.27 + i * 0.05, 2.7, 3.58); c.stroke(); }); sideFin(c, 0.12, 0.12, '#e8405a', '#ffc0a0', 1.2);
      },
      blmap: fish('shark', { h: 0.09, p: [[0, 0.3], [0.05, 0.75], [0.16, 1], [0.4, 0.95], [0.7, 0.6], [0.9, 0.26], [1, 0.16]], dor: [[0.5, 0.62, 0.11, 0.9, 5], [0.68, 0.78, 0.09, 0.9, 4]], marks: both(bars(6, 0.2, 0.92, 0.035, 'rgba(110,70,40,.4)'), spots(26, 0.018, ['#fff0cc', '#7a5030'], 0.85, -0.6, 0.12)), over: c => [0, 1, 2, 3].forEach(i => leaf(c, -0.49 + i * 0.03, 0.045 + i * 0.008, 1.9 - i * 0.12, 0.06, 0.014, '#a87a4a', '#f0d8a8')) }),
      blngua: (c, sp) => {
        // a pygmy seahorse holding on to a sea fan
        const S = through([[-0.13, -0.13, 0.055], [-0.02, -0.06, 0.085], [0.02, 0.05, 0.1], [-0.03, 0.17, 0.06], [-0.09, 0.26, 0.036], [-0.17, 0.27, 0.026], [-0.2, 0.2, 0.02], [-0.15, 0.17, 0.014]], 110);
        for (let i = 0; i < 9; i++) { const a = -0.95 + i * 0.24; line(c, '#c83a6a', 0.016, 0.26, 0.31, 0.26 + Math.sin(a) * 0.17, 0.05 - Math.cos(a) * 0.12, 0.26 + Math.sin(a) * 0.27, -0.02 - Math.cos(a) * 0.27); [0.4, 0.62, 0.84].forEach(k => dot(c, 0.26 + Math.sin(a) * 0.29 * k, 0.31 - (0.33 + Math.cos(a) * 0.26) * k, 0.022, 0.018, '#ff9ac0')); }
        fan(c, 0.09, 0.03, -0.7, 0.8, 0.13, sp.fin, { n: 6, tip: sp.tip, ta: 1, root: 0.05 }); flesh(c, S, sp);
        for (let i = 0; i < 17; i++) { const [x, y] = off(at(S, 0.1 + ((i * 0.618) % 1) * 0.72), 0.85 - (i / 17) * 1.7); dot(c, x, y, 0.024, 0.022, '#ff6a9a'); dot(c, x - 0.006, y - 0.007, 0.01, 0.008, '#ffe0ec'); }
        dot(c, -0.16, -0.19, 0.115, 0.105, rad(c, -0.2, -0.23, 0.18, shade(sp.body, 1.3), sp.body, sp.top)); blob(c, sp.body, -0.24, -0.2, -0.33, -0.18, -0.335, -0.135, -0.24, -0.13); dot(c, -0.335, -0.157, 0.016, 0.024, shade(sp.top, 0.85));
        [[-0.1, -0.29], [-0.18, -0.3], [-0.24, -0.27]].forEach(([x, y]) => dot(c, x, y, 0.026, 0.026, '#ff6a9a')); dot(c, -0.185, -0.19, 0.034, 0.04, '#1c1428'); dot(c, -0.196, -0.206, 0.013, 0.015, '#ffffff'); dot(c, -0.14, -0.14, 0.026, 0.016, 'rgba(255,96,130,.6)');
      },
      // ---- epic
      blmola: (c, sp) => {
        const wing = (y0, d) => blob(c, grad(c, 0, y0, 0, y0 + d * 0.25, sp.top, sp.fin), 0.06, y0, 0.1, y0 + d * 0.14, 0.22, y0 + d * 0.21, 0.24, y0 + d * 0.12, 0.23, y0 - d * 0.02);
        wing(-0.15, -1); wing(0.15, 1);
        const b = () => trace(c, [-0.41, 0.01, -0.36, -0.1, -0.2, -0.21, 0.02, -0.225, 0.2, -0.17, 0.27, -0.07, 0.29, 0.03, 0.27, 0.1, 0.18, 0.18, 0.0, 0.225, -0.2, 0.2, -0.36, 0.1]);
        b(); c.fillStyle = grad(c, 0, -0.22, 0, 0.22, sp.top, sp.body, sp.belly); c.fill();
        within(c, b, () => { for (let i = 0; i < 26; i++) dot(c, -0.25 + ((i * 0.618) % 1) * 0.52, -0.2 + (i / 26) * 0.24, 0.02 + (i % 3) * 0.008, 0.014, 'rgba(255,255,255,.4)'); line(c, rgba(sp.top, 0.6), 0.012, 0.22, -0.18, 0.245, 0, 0.21, 0.18); });
        dot(c, -0.27, -0.04, 0.036, 0.038, '#1c1428'); dot(c, -0.27, -0.022, 0.024, 0.018, '#5a8ac8'); dot(c, -0.283, -0.055, 0.014, 0.015, '#ffffff'); dot(c, -0.28, 0.035, 0.032, 0.018, 'rgba(255,110,140,.5)'); c.strokeStyle = shade(sp.top, 0.6); c.lineWidth = 0.012; c.beginPath(); c.arc(-0.385, 0.02, 0.022, 0.2, 2.4); c.stroke();
        fan(c, -0.08, 0.02, -0.3, 0.6, 0.12, sp.fin, { n: 5, tip: sp.tip, ta: 1, root: 0.03 }); FX.bubbles(c);
      },
      // green terraces with water shining in them
      blruong: (c, sp) => {
        for (let i = 0; i < 6; i++) leaf(c, 0.2, 0, -0.8 + i * 0.32, 0.36, 0.036, '#7ac84a', '#fff0a0');
        real(c, sp, { p: 'disc', h: 0.235, x: [-0.42, 0.25], sc: 0, eye: [0.14, 0.24, 0.032, '#fff0a0'], pec: [0.28, -0.35, 0.12],
          marks: M => { for (let i = 0; i < 8; i++) { const k = 0.95 - i * 0.26; const q = u => k + Math.sin(u * 7 + i * 0.8) * 0.09; M.run(i % 2 ? '#8ad8f0' : '#c8f07a', 0.036, q, 0.27, 1); M.run('#3f8a3a', 0.011, u => q(u) - 0.1, 0.27, 1); } } });
        [[0.32, 0.97], [0.42, 1.0], [0.52, 1.0], [0.62, 0.93]].forEach(([t], i) => { const x = -0.42 + 0.67 * t; const y = -0.22 + Math.abs(t - 0.46) * 0.1; for (let k = -1; k < 2; k++) line(c, k ? '#8ad04a' : '#ffd84a', 0.012, x, y, x + k * 0.02, y - 0.06, x + k * 0.045 + 0.02, y - 0.1); });
        // a farmer's hat for the sun
        blob(c, grad(c, -0.45, 0, -0.18, 0, '#fff0b0', '#c89a4a'), -0.45, -0.1, -0.31, -0.24, -0.15, -0.15, -0.3, -0.1); sparks(c, [[-0.5, 0.2, 0.034], [0.44, -0.26, 0.036]], sp.aura);
      },
      // a little monkey from the Ubud forest
      blkhi: (c, sp) => {
        const T = through([[0.16, 0.12, 0.05], [0.32, 0.16, 0.036], [0.42, 0.04, 0.03], [0.36, -0.1, 0.028], [0.27, -0.06, 0.024]], 60); flesh(c, T, sp);
        [[-0.32, -0.04], [0.21, -0.04]].forEach(([x, y]) => { dot(c, x, y, 0.09, 0.095, sp.top); dot(c, x, y, 0.055, 0.06, '#ffc8b0'); });
        dot(c, -0.04, 0.02, 0.28, 0.25, sp.top); dot(c, -0.045, 0.015, 0.265, 0.235, rad(c, -0.12, -0.08, 0.4, shade(sp.body, 1.3), sp.body, sp.top));
        blob(c, '#ffe4cc', -0.26, -0.03, -0.17, -0.12, -0.075, -0.06, 0.02, -0.12, 0.1, -0.03, 0.06, 0.13, -0.075, 0.18, -0.21, 0.13); face(c, 'happy', -0.075, 0.01, 1.1); [-0.012, 0.012].forEach(d => dot(c, -0.075 + d, 0.045, 0.006, 0.005, '#8a4a3a'));
        P(c, sp.top, -0.13, -0.2, -0.08, -0.32, -0.05, -0.225, 0.0, -0.31, 0.02, -0.2); plumeria(c, 0.13, -0.17, 0.095);
        // a banana held in both fins
        c.strokeStyle = '#c8921a'; c.lineWidth = 0.062; c.beginPath(); c.arc(-0.09, 0.13, 0.13, 0.5, 2.7); c.stroke(); c.strokeStyle = '#ffe04a'; c.lineWidth = 0.046; c.stroke(); [[-0.21, 0.2, 0.4], [0.03, 0.2, 2.7]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => dot(c, 0, 0, 0.055, 0.035, sp.top)));
        sparks(c, [[-0.46, -0.24, 0.036], [0.46, 0.25, 0.034]], sp.aura);
      },
      // ---- legends
      // Barong, the shaggy guardian
      blbarong: (c, sp) => {
        lamp(c, 0, 0, 0.58, '#ffd87a');
        const S = through([[-0.2, 0.05, 0.13], [0.0, 0.08, 0.16], [0.2, 0.03, 0.12], [0.36, -0.06, 0.06]], 80); const e = S[79];
        for (let i = 0; i < 6; i++) veil(c, e.x - 0.02, e.y, -1.5 + i * 0.3, 0.3, 0.05, i % 2 ? '#e8303a' : '#ffc83a', { ph: i, tip: '#fff4b0', a: 1, end: 0.5, lines: 2, amp: 0.1 });
        flesh(c, S, sp); for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { const [x, y] = off(at(S, 0.22 + i * 0.085 + (j % 2) * 0.04), 0.9 - j * 0.55); veil(c, x, y, 1.1 - j * 0.12, 0.14, 0.036, (i + j) % 2 ? '#fff4e0' : '#f0d8a8', { ph: i + j, tip: '#ffffff', a: 1, end: 0.1, lines: 1, amp: 0.1 }); }
        ridge(c, S, 0.2, 0.95, () => 0.07, '#ffc83a', { rays: 12, tip: '#fff0a0', ta: 1, cut: 0.3 });
        // the gilded crown and mask
        for (let i = 0; i < 11; i++) { const a = -2.95 + i * 0.27; leaf(c, -0.27 + Math.cos(a) * 0.16, -0.03 + Math.sin(a) * 0.15, a, 0.14, 0.045, i % 2 ? '#ffb83a' : '#e8303a', '#fff4b0'); }
        dot(c, -0.27, 0, 0.185, 0.18, '#a81a24'); dot(c, -0.275, -0.004, 0.172, 0.168, rad(c, -0.33, -0.08, 0.28, '#ff7a5a', '#e8303a', '#b81a2a'));
        [[-0.365, -0.03], [-0.215, -0.03]].forEach(([x, y]) => { dot(c, x, y, 0.062, 0.064, '#ffc83a'); dot(c, x, y, 0.05, 0.052, '#ffffff'); dot(c, x + 0.004, y + 0.006, 0.031, 0.034, '#1c1428'); dot(c, x - 0.008, y - 0.01, 0.012, 0.013, '#ffffff'); line(c, '#1c1428', 0.02, x - 0.06, y - 0.06, x, y - 0.085, x + 0.06, y - 0.06); });
        dot(c, -0.29, 0.035, 0.04, 0.028, '#ffc83a'); blob(c, '#6a1018', -0.39, 0.065, -0.29, 0.075, -0.19, 0.065, -0.22, 0.13, -0.36, 0.13); for (let i = 0; i < 5; i++) { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-0.375 + i * 0.035, 0.072, 0.032, 0.024, 0.006); c.fill(); }
        for (let i = 0; i < 5; i++) veil(c, -0.35 + i * 0.04, 0.14, 1.9 - i * 0.12, 0.15, 0.022, '#2a1a24', { ph: i, tip: '#5a3a4a', a: 1, end: 0.1, lines: 0, amp: 0.1 }); gem(c, -0.285, -0.13, 0.026, '#3ad0c8'); [[-0.45, 0.02], [-0.09, 0.02]].forEach(([x, y]) => { gem(c, x, y, 0.024, '#ffd84a'); plumeria(c, x, y + 0.055, 0.045); });
        sparks(c, [[-0.55, -0.24, 0.036], [0.2, 0.27, 0.034], [0.5, 0.2, 0.034]], sp.aura);
      },
      // Garuda with a fish's tail
      blgaruda: (c, sp) => {
        lamp(c, 0, 0, 0.6, '#ffc87a');
        const wing = (x, y, r, L) => { for (let i = 8; i >= 0; i--) leaf(c, x + i * 0.021, y + i * 0.01, -2.05 + i * 0.22 + r, 0.4 - Math.abs(i - 2) * 0.022, 0.045, L[i % 3], '#fff0a0'); for (let i = 5; i >= 0; i--) leaf(c, x + i * 0.022, y + i * 0.008, -1.95 + i * 0.26 + r, 0.2, 0.04, '#ffc83a', '#fff8d0'); };
        wing(0.08, -0.01, 0.4, ['#a81a3a', '#d84a2a', '#2a7a9a']);
        const S = through([[-0.2, 0.04, 0.08], [-0.06, 0.09, 0.115], [0.12, 0.1, 0.095], [0.27, 0.03, 0.055], [0.37, -0.05, 0.03]], 80); const e = S[79];
        for (let i = 0; i < 7; i++) leaf(c, e.x - 0.03, e.y, -1.2 + i * 0.27, 0.3, 0.045, ['#d84a2a', '#ffc83a', '#2a8ab0'][i % 3], '#fff0a0');
        flesh(c, S, sp); scales(c, S, sp.scales, { t0: 0.2, t1: 0.97, rows: 7, a: 0.7, lit: 0.8, fill: '#fff0a0' }); wing(-0.05, 0.03, 0.02, ['#e8303a', '#ff8a3a', '#3ab0c8']);
        dot(c, -0.27, -0.08, 0.125, 0.12, sp.top); dot(c, -0.275, -0.084, 0.115, 0.11, rad(c, -0.32, -0.13, 0.19, '#fff4c0', sp.body, sp.top));
        blob(c, grad(c, -0.5, 0, -0.33, 0, '#ffb03a', '#ffe08a'), -0.35, -0.12, -0.45, -0.1, -0.505, -0.02, -0.44, -0.045, -0.35, -0.04); line(c, '#b86a1a', 0.009, -0.35, -0.07, -0.43, -0.07, -0.48, -0.05); [[-0.315, -0.1]].forEach(([x, y]) => { dot(c, x, y, 0.036, 0.042, '#1c1428'); dot(c, x, y + 0.018, 0.023, 0.018, '#c8721a'); dot(c, x - 0.012, y - 0.015, 0.014, 0.015, '#ffffff'); }); line(c, '#8a3a1a', 0.014, -0.36, -0.15, -0.315, -0.165, -0.265, -0.15); dot(c, -0.255, -0.045, 0.028, 0.017, 'rgba(255,96,110,.5)');
        P(c, '#ffc83a', -0.38, -0.16, -0.37, -0.25, -0.32, -0.21, -0.275, -0.33, -0.23, -0.21, -0.175, -0.24, -0.175, -0.15); gem(c, -0.275, -0.2, 0.02, '#e8306a'); line(c, '#ffc83a', 0.028, -0.26, 0.04, -0.2, 0.055, -0.13, 0.02); gem(c, -0.2, 0.056, 0.016, '#3ad0c8');
        sparks(c, [[-0.52, 0.18, 0.036], [0.14, 0.28, 0.034], [0.56, 0.2, 0.034]], sp.aura);
      },
      // Dewi Sri, who keeps the rice
      bldewi: (c, sp) => {
        lamp(c, -0.05, 0, 0.55, '#d8ff9a');
        for (let i = 0; i < 4; i++) { const x = 0.3 + i * 0.05; line(c, '#8ab83a', 0.012, x, 0.33, x + 0.01, 0.14, x + 0.05, 0.0); for (let k = 0; k < 6; k++) dot(c, x + 0.02 + k * 0.011, 0.07 - k * 0.022, 0.014, 0.009, '#ffd84a'); }
        mermaid(c, sp, { tail: [[-0.14, 0.13, 0.082], [-0.02, 0.21, 0.09], [0.14, 0.19, 0.07], [0.26, 0.06, 0.05], [0.34, -0.06, 0.028]], fluke: 0.26, head: [-0.2, -0.11, 0.108], body: [-0.17, 0.08, 0.06, 0.07], arm: [-0.3, 0.06, -0.39, 0.0, -0.41, -0.1], arm2: [-0.05, 0.07, 0.02, 0.02, 0.0, -0.06], locks: [[0.45, 0.32, 1], [0.7, 0.32, 2], [0.95, 0.28, 0]],
          top: (g, x, y, w) => { P(g, '#3aa85a', x - w, y - 0.03, x + w, y - 0.05, x + w * 1.05, y + 0.05, x - w * 1.05, y + 0.05); line(g, '#ffd84a', 0.018, x - w, y + 0.05, x, y + 0.065, x + w, y + 0.05); line(g, '#ffd84a', 0.012, x - w * 0.9, y - 0.03, x, y, x + w, y - 0.05); } });
        [-2.5, -2.15, -1.8, -1.45, -1.1, -0.75].forEach((a, i) => leaf(c, -0.19 + Math.cos(a) * 0.1, -0.13 + Math.sin(a) * 0.1, a, 0.12 - Math.abs(i - 2.5) * 0.012, 0.028, '#ffb83a', '#fff4b0')); plumeria(c, -0.12, -0.21, 0.06); plumeria(c, -0.27, -0.205, 0.05);
        for (let k = 0; k < 5; k++) { line(c, '#a8c84a', 0.008, -0.41, -0.09, -0.43 + k * 0.02, -0.17, -0.47 + k * 0.035, -0.22); for (let m = 0; m < 4; m++) dot(c, -0.436 + k * 0.024 - m * 0.006 * (2 - k), -0.17 - m * 0.018, 0.011, 0.009, '#ffd84a'); }
        sparks(c, [[-0.55, 0.16, 0.036], [0.12, -0.24, 0.036], [0.5, -0.27, 0.034]], sp.aura);
      },
      // Tanah Lot, the sea temple, fast asleep on a rock that swims
      bltanahlot: (c, sp) => {
        lamp(c, 0, -0.05, 0.6, '#ffb08a');
        fan(c, 0.36, 0.07, -0.8, 0.6, 0.25, sp.fin, { n: 8, tip: sp.tip, ta: 1, notch: 0.2, root: 0.05 }); paddle(c, -0.05, 0.18, 2.0, 0.2, 0.13, sp.fin, sp.tip);
        const m = (x, y, n, w) => { c.fillStyle = '#c8704a'; c.fillRect(x - w * 0.5, y - 0.045, w, 0.05); for (let i = 0; i < n; i++) { const k = w * (1.05 - (i / n) * 0.6); const v = y - 0.04 - i * 0.034; c.fillStyle = '#d89a5a'; c.fillRect(x - k * 0.35, v - 0.035, k * 0.7, 0.036); blob(c, i % 2 ? '#3a3040' : '#4c4254', x - k, v, x - k * 0.4, v - 0.028, x + k * 0.4, v - 0.028, x + k, v, x, v + 0.006); } P(c, '#ffd04a', x - 0.008, y - 0.03 - n * 0.034, x, y - 0.075 - n * 0.034, x + 0.008, y - 0.03 - n * 0.034); };
        const b = () => trace(c, [-0.46, 0.08, -0.42, -0.04, -0.28, -0.1, -0.1, -0.11, 0.1, -0.13, 0.28, -0.1, 0.4, 0.02, 0.36, 0.14, 0.2, 0.22, -0.06, 0.24, -0.32, 0.21]);
        m(0.02, -0.11, 5, 0.075); m(0.17, -0.11, 3, 0.065); m(-0.1, -0.1, 2, 0.05);
        b(); c.fillStyle = grad(c, 0, -0.12, 0, 0.24, shade(sp.body, 1.2), sp.body, sp.top); c.fill();
        within(c, b, () => { for (let i = 0; i < 7; i++) line(c, 'rgba(40,30,50,.28)', 0.011, -0.5, 0.0 + i * 0.036, -0.1 + i * 0.03, -0.02 + i * 0.036, 0.4, 0.0 + i * 0.036); for (let i = 0; i < 9; i++) dot(c, -0.22 + i * 0.07, -0.11 + (i % 2) * 0.02, 0.06, 0.036, i % 2 ? '#5ab05a' : '#8ad06a'); });
        face(c, 'sleepy', -0.29, 0.055, 1); paddle(c, 0.16, 0.19, 1.2, 0.17, 0.12, sp.fin, sp.tip); [[-0.42, 0.27], [-0.1, 0.3], [0.3, 0.27]].forEach(([x, y]) => { line(c, '#ffffff', 0.016, x - 0.09, y + 0.01, x, y - 0.018, x + 0.09, y + 0.01); line(c, '#8ae0f0', 0.012, x - 0.06, y + 0.03, x, y + 0.01, x + 0.07, y + 0.03); });
        sparks(c, [[-0.52, -0.2, 0.038], [0.42, -0.24, 0.036]], sp.aura);
      },
      // ---- the monster: Leyak, a spirit that is mostly hair, fire and a mask
      blleyak: (c, sp) => {
        lamp(c, 0, 0, 0.72, '#ff7a4a');
        for (let i = 0; i < 15; i++) veil(c, -0.02 + (i % 5) * 0.03, -0.12 + (i / 14) * 0.24, -0.78 + i * 0.112, 0.6 - Math.abs(i - 7) * 0.022, 0.08, ['#fff4e8', '#ffd8b0', '#ffffff'][i % 3], { ph: i * 1.2, tip: i % 2 ? '#ff9a5a' : '#ffc88a', a: 1, end: 0.12, lines: 3, amp: 0.11 });
        // fires that follow it about
        [[0.45, -0.24, 1], [0.6, 0.06, 0.8], [0.4, 0.28, 0.9], [-0.56, -0.2, 0.8]].forEach(([x, y, s]) => { lamp(c, x, y, 0.14 * s, '#ff9a3a'); put(c, x, y, 0, s, () => { blob(c, '#ff6a2a', -0.045, 0.02, -0.03, -0.04, 0.005, -0.1, 0.03, -0.035, 0.045, 0.02, 0, 0.05); blob(c, '#ffe06a', -0.024, 0.02, -0.01, -0.02, 0.005, -0.055, 0.02, -0.01, 0.024, 0.02, 0, 0.036); [-0.014, 0.014].forEach(d => dot(c, d, 0.008, 0.006, 0.009, '#6a1a1a')); }); });
        dot(c, -0.2, 0, 0.3, 0.29, sp.top); dot(c, -0.206, -0.005, 0.284, 0.274, rad(c, -0.3, -0.12, 0.46, '#ffb08a', sp.body, sp.top));
        for (let i = 0; i < 9; i++) { const a = -2.75 + i * 0.3; veil(c, -0.2 + Math.cos(a) * 0.23, Math.sin(a) * 0.23, a + 0.35, 0.17, 0.05, i % 2 ? '#ffffff' : '#ffe0c0', { ph: i, tip: '#ffb07a', a: 1, end: 0.1, lines: 1, amp: 0.12 }); }
        [[-0.32, -0.05, 1], [-0.09, -0.05, -1]].forEach(([x, y, d]) => { dot(c, x, y, 0.1, 0.1, '#ffc83a'); dot(c, x, y, 0.086, 0.086, '#ffffff'); dot(c, x + 0.012 * d, y + 0.012, 0.044, 0.048, '#1c1428'); dot(c, x + 0.012 * d, y + 0.032, 0.028, 0.02, '#e8502a'); dot(c, x + 0.012 * d - 0.014, y - 0.006, 0.016, 0.017, '#ffffff'); line(c, '#5a1420', 0.03, x - 0.09, y - 0.1 - 0.02 * d, x, y - 0.135, x + 0.09, y - 0.1 + 0.02 * d); });
        dot(c, -0.21, 0.045, 0.055, 0.036, shade(sp.top, 0.85)); dot(c, -0.215, 0.038, 0.045, 0.027, '#ff9a7a'); [-0.37, -0.04].forEach(x => dot(c, x, 0.07, 0.045, 0.027, 'rgba(255,190,120,.7)'));
        blob(c, '#6a1020', -0.36, 0.1, -0.21, 0.115, -0.06, 0.1, -0.1, 0.19, -0.21, 0.215, -0.32, 0.19); dot(c, -0.21, 0.185, 0.06, 0.026, '#ff7a8a'); for (let i = 0; i < 6; i++) { c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-0.325 + i * 0.039, 0.107, 0.036, 0.028, 0.008); c.fill(); }
        [[-0.355, 1], [-0.065, -1]].forEach(([x, d]) => blob(c, '#fffbe8', x - 0.016, 0.11, x - 0.018 * d, 0.065, x + 0.004 * d, 0.045, x + 0.016, 0.11));
        gem(c, -0.205, -0.185, 0.03, '#3ad0c8'); [[-0.49, 0.06], [0.08, 0.06]].forEach(([x, y]) => { gem(c, x, y, 0.03, '#ffd04a'); plumeria(c, x, y + 0.07, 0.06); }); sparks(c, [[-0.4, 0.31, 0.034], [0.2, -0.31, 0.036]], sp.aura);
      },
      // ---- the weather
      blrainbow: spirit('rainbow', 'snapper'), blthunder: spirit('thunder', 'jack', { h: 0.16 }), blfrost: spirit('frost', 'disc', { h: 0.18 }), blaurora: spirit('aurora', 'eel', { h: 0.062, x: [-0.46, 0.32], anal: null }), blcomet: spirit('comet', 'herring', { h: 0.1 }),
      blghost: spirit('ghost', 'puffer', { h: 0.17 }), blblossom: spirit('blossom', 'perch', {}, { petal: ['#fff0c8', '#ffffff', '#ffc83a', 5], over: c => plumeria(c, 0.3, 0.27, 0.07) }), bllantern: spirit('lantern', 'goby', { h: 0.11 }), blgolden: spirit('golden', 'trout', { h: 0.12 }),
    };
  };

  const f = W.brush.row('bali');
  const fish = [
    f('bllemuru', 1, ['Bali Sardinella', 'Cá Lemuru Bali'], [0.02, 0.2], ['#3a6a9a', '#b8d4e8', '#ffffff', '#c8d8e8', '#ffffff']),
    f('blcaserio', 1, ['Yellowback Fusilier', 'Cá Miền Lưng Vàng'], [0.1, 1], ['#3a8ae0', '#7ac0ff', '#ffe8f0', '#5aa8f0', '#d8f0ff']),
    f('blanthias', 1, ['Lyretail Anthias', 'Cá Hoàng Anh Đuôi Đàn'], [0.02, 0.15], ['#f0703a', '#ffb06a', '#ffe8d0', '#ff8a5a', '#ffd8c0']),
    f('blthiaxanh', 1, ['Blue-green Chromis', 'Cá Thia Xanh Ngọc'], [0.01, 0.06], ['#2ab0b8', '#7ae8d8', '#f0fff8', '#5ad8d0', '#e0fff8']),
    f('blbonglua', 1, ['Fire Goby', 'Cá Bống Lửa'], [0.005, 0.03], ['#f0e0a8', '#fff8dc', '#ffffff', '#ffe8a0', '#ffffff']),
    f('blheho', 1, ['Skunk Clownfish', 'Cá Hề Sọc Lưng'], [0.01, 0.06], ['#f09a4a', '#ffc08a', '#ffe8d4', '#ffb87a', '#fff0e0']),
    f('blbanggai', 1, ['Banggai Cardinalfish', 'Cá Sơn Banggai'], [0.01, 0.04], ['#b8c0d0', '#eef2f8', '#ffffff', '#1c1c28', '#e8f0ff']),
    f('blmandarin', 2, ['Mandarin Dragonet', 'Cá Trạng Nguyên Bali'], [0.01, 0.06], ['#1c5ab8', '#2a9ac0', '#8ae0c8', '#ff7a2a', '#2a6ae8']),
    f('blidol', 2, ['Bali Moorish Idol', 'Cá Thù Lù Bali'], [0.1, 0.6], ['#e8e0c8', '#ffffff', '#ffe86a', '#ffd83a', '#ffffff']),
    f('bldieu', 2, ['Bebean Kite Fish', 'Cá Diều Bali'], [0.05, 0.5], ['#3a5ac8', '#5a9af0', '#ffffff', '#ff5a7a', '#ffc83a']),
    f('blcanang', 2, ['Flower Basket Fish', 'Cá Giỏ Hoa Canang'], [0.1, 0.9], ['#8ab84a', '#d8e88a', '#ffffff', '#ff9ac0', '#fff0f8']),
    f('bldua', 2, ['Coconut Cooler Fish', 'Cá Dừa Mát Lạnh'], [0.4, 3], ['#2f8048', '#6ac06a', '#e8ffd0', '#4aa85a', '#d8f8a0']),
    f('blthiencam', 2, ['Amed Emperor Angelfish', 'Cá Hoàng Đế Amed'], [0.3, 1.5], ['#24409a', '#3a6ad8', '#8ab8ff', '#2a4ac8', '#8ad0ff']),
    f('blmao', 3, ['Lacy Rhinopias', 'Cá Mù Làn Ren'], [0.2, 1.4], ['#a82a4a', '#f0607a', '#ffc8c0', '#c83a5a', '#ffd8a0']),
    f('blbatik', 3, ['Batik Fish', 'Cá Hoa Văn Batik'], [0.4, 3.5], ['#4a2018', '#8a4628', '#d8a068', '#5a2a1c', '#e8a84a']),
    f('blgong', 3, ['Gamelan Gong Fish', 'Cá Cồng Gamelan'], [2, 12], ['#a8641a', '#f0b84a', '#fff0b0', '#e8405a', '#ffc0a0']),
    f('blmap', 3, ['Tasselled Wobbegong', 'Cá Mập Thảm Tua'], [5, 40], ['#7a5a3a', '#b8926a', '#f4e4c8', '#8a6644', '#d8b88a']),
    f('blngua', 3, ['Pygmy Seahorse', 'Cá Ngựa Lùn San Hô'], [0.001, 0.01], ['#d88aa0', '#ffd0dc', '#ffffff', '#ff9ab8', '#fff0f4']),
    f('blmola', 4, ['Nusa Penida Mola', 'Cá Mặt Trăng Mola'], [200, 1500], ['#5a7090', '#a8bcd0', '#ffffff', '#6a80a0', '#c8dcec'], { aura: '#d0e8ff' }),
    f('blruong', 4, ['Rice Terrace Fish', 'Cá Ruộng Bậc Thang'], [3, 18], ['#3f8a3a', '#8ad05a', '#f0ffc0', '#5aa84a', '#e8f8a0'], { aura: '#d8ffa0' }),
    f('blkhi', 4, ['Ubud Monkey Fish', 'Cá Khỉ Ubud'], [2, 12], ['#7a5a4a', '#b89078', '#ffe4cc', '#8a6a54', '#e8c8a8'], { aura: '#ffe0b8' }),
    f('blduoi', 4, ['Manta Point Ray', 'Cá Đuối Manta Point'], [300, 1400], ['#1f3a5a', '#3a6a94', '#f0f8ff', '#2a4a70', '#8ac0e8'], { art: 'raray', kind: 'manta', ray: 1, shoulder: '#e8f4ff', aura: '#a8e0ff' }),
    f('blbarong', 5, ['Barong, the Guardian', 'Linh Thú Barong'], [200, 900], ['#d8b070', '#fff0d0', '#ffffff', '#ffc83a', '#fff0a0'], { aura: '#ffd88a' }, { ph: ['day', 'dusk'], or: { wx: ['firefly', 'storm'] } }),
    f('blgaruda', 5, ['Garuda of the Sea Wind', 'Thần Điểu Garuda'], [20, 90], ['#c8641a', '#ffb84a', '#fff4c8', '#e8303a', '#fff0a0'], { scales: '#b8501a', aura: '#ffd08a' }, { ph: ['dawn', 'day'], or: { wx: ['wind', 'rainbow'] } }),
    f('bldewi', 5, ['Dewi Sri, the Rice Maiden', 'Nữ Thần Lúa Dewi Sri'], [30, 90], ['#3a9a4a', '#a8e05a', '#fff8c0', '#ffd04a', '#fff8d0'], { scales: '#4a9a3a', hair: '#2a1a28', hair2: '#6a4a5a', iris: '#4a9a3a', skin: '#e8b48c', aura: '#d8ff9a' }, { ph: ['dawn'], or: { wx: ['rain', 'petals', 'rainbow'] } }),
    f('bltanahlot', 5, ['Tanah Lot, the Dreaming Rock', 'Đảo Đền Tanah Lot'], [3000, 9000], ['#5a4a58', '#a08a90', '#e0ccc8', '#3aa8a0', '#d0fff0'], { sz: 1.6, aura: '#ffc0a0' }, { ph: ['dusk', 'night'], or: { wx: ['fog'] } }),
    { ...f('blleyak', 6, ['Leyak, the Midnight Mask', 'Mặt Nạ Đêm Leyak'], [4000, 18000], ['#b83a2a', '#f0704a', '#ffd8b0', '#ffffff', '#ff9a5a'], { sz: 2.6, aura: '#ffa06a' }), sk: 'reverse' },
    ...W.brush.spirits(f, 'bl', {
      rainbow: [['Rainbow Reef Snapper', 'Cá Hồng Cầu Vồng'], [0.8, 7]], thunder: [['Thunder Trevally', 'Cá Khế Sấm Sét'], [2, 22]], frost: [['Frost Butterflyfish', 'Cá Bướm Sương Giá'], [0.05, 0.5]],
      aurora: [['Aurora Ribbon Eel', 'Lươn Ruy Băng Cực Quang'], [0.3, 2]], comet: [['Shooting Star Sardine', 'Cá Mòi Sao Rơi'], [0.05, 0.6]], ghost: [['Ghost Puffer', 'Cá Nóc Sương Mờ'], [0.3, 3]],
      blossom: [['Frangipani Fish', 'Cá Hoa Sứ'], [0.2, 2], ['#e8b84a', '#fff0c0', '#ffffff', '#ffd86a', '#ffffff']], lantern: [['Firefly Goby', 'Cá Bống Đom Đóm'], [0.05, 0.6]], golden: [['Black Sand Gold Trout', 'Cá Vàng Bãi Cát'], [0.5, 5]],
    }),
  ];
  W.add({
    maps: {
      bali: {
        icon: '🌺', n: ['Bali', 'Bali'], d: ['A temple of many roofs floats between the volcano and the rice', 'Ngôi đền nhiều tầng mái nổi giữa núi lửa và ruộng lúa'],
        wx: [['clear', 24], ['rain', 12], ['petals', 10], ['wind', 8], ['fog', 8], ['rainbow', 8], ['storm', 7], ['firefly', 7], ['meteor', 5], ['aurora', 4], ['sand', 4], ['snow', 3]],
        feat: ['🌺', 'Child of the Island of Gods', 'Đứa Con Đảo Thần'], track: 'boss-kraken',
        water: { night: ['#34588c', '#1f3c6c', '#112650', '#081632'], dawn: ['#ffd8c0', '#e8a8a8', '#8a84a8', '#445078'], day: ['#c0f4ec', '#5cd0d0', '#2a9cb4', '#1a6488'], dusk: ['#ffb07a', '#e0788a', '#7a4a80', '#2a2050'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.blbarong': 'Walks by day and at dusk, or among fireflies and storms', 'perk.blgaruda': 'Flies at dawn and by day, or on the wind and under rainbows', 'perk.bldewi': 'Blesses the fields at dawn, or in rain, petals and rainbows', 'perk.bltanahlot': 'Drifts in at dusk and by night, or in the mist' },
      vi: { 'perk.blbarong': 'Dạo chơi ban ngày, hoàng hôn hoặc khi có đom đóm, bão', 'perk.blgaruda': 'Bay lượn lúc bình minh, ban ngày hoặc khi có gió, cầu vồng', 'perk.bldewi': 'Ban phước lúc bình minh hoặc khi có mưa, hoa rơi, cầu vồng', 'perk.bltanahlot': 'Trôi về lúc hoàng hôn, ban đêm hoặc khi có sương' },
    },
    art,
    swim: { blbarong: ['body', 0.024, 0.55, 0.8], blgaruda: ['body', 0.026, 0.55, 0.8], bldewi: ['body', 0.028, 0.5, 0.8], bltanahlot: ['bob', 0.026], blleyak: ['body', 0.04, 0.5, 1.1], bldieu: ['body', 0.03, 0.5, 1], blcanang: ['bob', 0.03], bldua: ['bob', 0.03], blgong: ['bob', 0.03], blngua: ['bob', 0.03], blmola: ['bob', 0.026], blkhi: ['bob', 0.03] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

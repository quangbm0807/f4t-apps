// Pixel Fishing map pack: Angkor Wat and the Tonle Sap (map 'angkor', fish ak…). Tools: world-brush.js, world-kinds.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush || !W.brush.kinds) require('./world-kinds.js');
  const TAU = Math.PI * 2;
  const { land: G } = W.brush;
  const { mix, poly, blob } = G;

  // ================================================================ the scene
  // a lotus-bud tower of the temple, foot at y
  function bud(c, E, x, y, wd, hh, top, low) {
    const a = G.amb(E);
    const N = 9;
    for (let i = 0; i < N; i++) {
      const u = i / N;
      const v = (i + 1) / N;
      const q = t => wd * (1 - t ** 2.3) * (0.92 + 0.12 * Math.sin(t * 3));
      c.fillStyle = a(mix(low, top, u));
      c.beginPath();
      c.moveTo(x - q(u) - wd * 0.07, y - hh * u);
      c.quadraticCurveTo(x - q(u) - wd * 0.09, y - hh * (u + 0.04), x - q(v), y - hh * v);
      c.lineTo(x + q(v), y - hh * v);
      c.quadraticCurveTo(x + q(u) + wd * 0.09, y - hh * (u + 0.04), x + q(u) + wd * 0.07, y - hh * u);
      c.fill();
      c.fillStyle = E.h.rgba(a('#4a3a44'), 0.3);
      c.fillRect(x - q(u), y - hh * u - 1, q(u) * 2, Math.max(0.8, hh * 0.014));
      c.fillStyle = E.h.rgba(a('#fff0c0'), 0.3);
      c.fillRect(x - q(u) * 0.75, y - hh * v, q(u) * 0.35, hh / N);
    }
    c.fillStyle = a(top);
    c.fillRect(x - wd * 0.04, y - hh * 1.09, wd * 0.08, hh * 0.12);
  }
  function far(c, E) {
    const { W: w, HZ } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    G.hills(c, E, -10, w + 10, 26 * s, '#9cc4b4', '#7aae98', 0.012, 2);
    G.hills(c, E, -10, w + 10, 15 * s, '#6aa080', '#4f8a6a', 0.05, 5);
    // the hot-air balloon that looks down on the temples
    const x = w * (w < 480 ? 0.9 : 0.86);
    const y = HZ - 128 * s;
    c.strokeStyle = a('#7a5a3a');
    c.lineWidth = 0.8 * s;
    [-7, 0, 7].forEach(d => { c.beginPath(); c.moveTo(x + d * s, y + 13 * s); c.lineTo(x + d * 0.5 * s, y + 25 * s); c.stroke(); });
    blob(c, a('#ffd04a'), x - 19 * s, y - 5 * s, x - 11 * s, y - 19 * s, x + 11 * s, y - 19 * s, x + 19 * s, y - 5 * s, x + 8 * s, y + 13 * s, x - 8 * s, y + 13 * s);
    blob(c, a('#f0803a'), x - 7 * s, y - 20 * s, x + 7 * s, y - 20 * s, x + 9 * s, y - 4 * s, x + 4 * s, y + 13 * s, x - 4 * s, y + 13 * s, x - 9 * s, y - 4 * s);
    c.fillStyle = a('#8a5a34');
    c.fillRect(x - 5 * s, y + 24 * s, 10 * s, 6 * s);
  }
  function near(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const r = K.rng(1113);
    const x = w * (w < 480 ? 0.56 : 0.6);
    const z = Math.min(s, w / 400);
    const stone = '#d8bc9a';
    const lowS = '#a88a78';
    G.bush(c, E, -10, w + 20, E.more(26), 15 * s, ['#3f7a4a', '#5a9a54', '#2f6644'], r);
    if (E.dark) c.drawImage(K.glow('#ffb45a', 128), x - 150 * z, HZ - 120 * z, 300 * z, 170 * z);
    // three rising terraces
    const block = (hw, y0, hh, q) => {
      c.fillStyle = K.lin(c, HZ - y0 * z - hh * z, HZ - y0 * z, [[0, a(q)], [1, a(lowS)]]);
      c.fillRect(x - hw * z, HZ - (y0 + hh) * z, hw * 2 * z, hh * z + 1);
      c.fillStyle = a('#f0dcb8');
      c.fillRect(x - (hw + 1.5) * z, HZ - (y0 + hh) * z, (hw + 1.5) * 2 * z, 1.8 * z);
      for (let i = -Math.floor(hw / 5); i <= hw / 5; i++) { c.fillStyle = E.dark ? '#ffc86a' : a('#7a6258'); if (Math.abs(i) > 1) c.fillRect(x + (i * 5 - 1) * z, HZ - (y0 + hh * 0.68) * z, 2 * z, hh * 0.5 * z); }
    };
    bud(c, E, x - 30 * z, HZ - 32 * z, 9 * z, 36 * z, '#e8d0aa', '#b09078');
    bud(c, E, x + 30 * z, HZ - 32 * z, 9 * z, 36 * z, '#e8d0aa', '#b09078');
    block(118, 0, 13, stone);
    [-96, 96].forEach(d => bud(c, E, x + d * z, HZ - 12 * z, 9 * z, 25 * z, '#e0c8a2', '#a88a74'));
    block(66, 12, 13, mix(stone, '#ffffff', 0.08));
    [-52, 52].forEach(d => bud(c, E, x + d * z, HZ - 24 * z, 10.5 * z, 38 * z, '#ecd6b0', '#b09078'));
    block(36, 24, 12, mix(stone, '#ffffff', 0.14));
    bud(c, E, x, HZ - 34 * z, 15 * z, 60 * z, '#f8e4c0', '#b8987c');
    // the stairs
    c.fillStyle = K.lin(c, HZ - 38 * z, HZ, [[0, a('#f8e8c8')], [1, a('#c0a288')]]);
    poly(c, c.fillStyle, x - 5 * z, HZ - 37 * z, x + 5 * z, HZ - 37 * z, x + 12 * z, HZ + 3, x - 12 * z, HZ + 3);
    for (let i = 0; i < 9; i++) { c.fillStyle = K.rgba(a('#6a5248'), 0.35); c.fillRect(x - (5.4 + i * 0.8) * z, HZ - (34 - i * 4) * z, (10.8 + i * 1.6) * z, 0.9 * z); }
    // sugar palms: a ball of fans on a thin trunk
    const sugar = (px, hh) => {
      c.strokeStyle = a('#6a5648');
      c.lineWidth = 3 * s;
      c.beginPath();
      c.moveTo(px, HZ + 3);
      c.quadraticCurveTo(px + 2 * s, HZ - hh * 0.5 * s, px, HZ - hh * s);
      c.stroke();
      for (let i = 0; i < 13; i++) { const t = -3.5 + i * 0.36; const l = (13 + r() * 5) * s; const [u, v] = [Math.cos(t), Math.sin(t)]; const y = HZ - hh * s; poly(c, a(i % 2 ? '#4a8a48' : '#6aa852'), px, y, px + u * l - v * 4 * s, y + v * l + u * 4 * s, px + u * l * 1.1, y + v * l * 1.1, px + u * l + v * 4 * s, y + v * l - u * 4 * s); }
    };
    G.bank(c, E, -40 * s, w * 0.27, 9 * s, '#8ab060', '#4a7a4a');
    G.bank(c, E, w * 0.86, w + 50 * s, 9 * s, '#8ab060', '#4a7a4a');
    [[0.03, 78], [0.1, 60], [0.17, 70], [0.97, 74], [0.9, 54]].forEach(([u, hh]) => sugar(w * u, hh));
  }
  function front(c, E) {
    const { W: w, HZ, h: K } = E;
    const boat = (x, y, z) => G.boat(c, E, x, y, z, '#7a4a2c', '#ffc85a', (g, a) => {
      blob(g, a('#c89a54'), -20, -4, -18, -19, 0, -25, 18, -19, 20, -4, 0, -8);
      poly(g, a('#5a3a28'), -14, -4, -14, -14, 14, -14, 14, -4);
      G.lampAt(g, E, 0, -9, 26);
      blob(g, a('#e8584a'), 25, 0, 25, -13, 29, -17, 33, -13, 33, 0);
      K.ell(g, 29, -20, 3.6, 4, a('#d8a078'));
      blob(g, a('#e8c878'), 21, -21, 29, -28, 37, -21, 29, -20);
    });
    G.fleet(E, [[0.68, 48, 0.84, 0, boat], [0.86, 27, 0.48, 700, boat], [0.24, 76, 1, 1000, boat]]);
    [[0.42, 22, 0.5], [0.5, 31, 0.7], [0.94, 58, 0.9], [0.3, 38, 0.66]].forEach(([u, d, z], i) => K.lilyPad(c, w * u, HZ + d, z, E.ph, i % 2 === 0));
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { line, fish, bars, spots, runs, both, whisk, spirit } = W.brush.kinds(h);
    const { grad, rad, shade, within, put, gem, bloom, leaf, heartTail, sideFin, paddle, toon, real, mermaid, trace, snakeHead } = B;
    const { rgba, at, off, flesh, shine, scales, fan, veil, ridge, dot, lamp, sparks, through, face } = h;
    const P = B.poly;
    const blob = B.blob;
    // a lotus-bud tower, foot at (x, y)
    const tower = (c, x, y, w, l, q0 = '#f4dcb0', q1 = '#b8906a') => { for (let i = 0; i < 6; i++) { const u = i / 6; const k = t => w * (1 - t ** 2.2); P(c, B.mix(q1, q0, u), x - k(u) - w * 0.12, y - l * u, x - k(u + 1 / 6), y - l * (u + 1 / 6), x + k(u + 1 / 6), y - l * (u + 1 / 6), x + k(u) + w * 0.12, y - l * u); line(c, 'rgba(90,60,50,.4)', 0.006, x - k(u), y - l * u, x + k(u), y - l * u); } line(c, q0, w * 0.18, x, y - l * 0.96, x, y - l * 1.12); };
    const lotus = (c, x, y, r, q = '#ff8ac0', t = '#ffe4f0') => { [-1.15, 1.15, -0.75, 0.75, -0.36, 0.36, 0].forEach(d => leaf(c, x, y, -1.57 + d, r, r * 0.26, q, t)); dot(c, x, y - r * 0.12, r * 0.2, r * 0.12, '#ffd84a'); };
    const A = {
      // ---- the great lake
      akriel: fish('herring', { h: 0.105, marks: spots(1, 0.026, '#3a4a5a', 0.1, 0.1, 0.97, 0.98) }),
      akrodong: fish('perch', { h: 0.135, tail: ['round', 0.14, 0.11], dor: [[0.24, 0.9, 0.085, 0.4, 16]], anal: [[0.52, 0.9, 0.07, 0.5, 11]], rows: 7, sa: 0.55, marks: both(bars(6, 0.35, 0.9, 0.022, 'rgba(50,60,30,.3)'), spots(1, 0.03, '#2a2c1a', 0.1, 0.1, 0.96, 0.97)) }),
      aksactrang: fish('disc', { h: 0.18, tail: ['cut', 0.13, 0.12], dor: [[0.44, 0.82, 0.1, 0.8, 9]], anal: [[0.3, 0.95, 0.07, 0.6, 18, '#ff9a5a', '#ffe0b0']], pel: null, sa: 0.5, over: c => [0, 1].forEach(i => line(c, '#ff8a4a', 0.009, -0.17 + i * 0.03, 0.13, -0.08 + i * 0.05, 0.24, 0.08 + i * 0.07, 0.28)) }),
      akkinh: (c, sp) => { c.save(); c.globalAlpha *= 0.82; fish('disc', { h: 0.155, sc: 0, dor: [[0.24, 0.48, 0.12, 0.4, 7], [0.5, 0.88, 0.09, 0.6, 11]], marks: M => { M.run('#ffffff', 0.014, 0, 0.24, 1); for (let i = 0; i < 13; i++) line(M.c, 'rgba(255,255,255,.75)', 0.007, ...M.T(0.3 + i * 0.05, 0.7), ...M.T(0.28 + i * 0.05, 0), ...M.T(0.3 + i * 0.05, -0.7)); dot(M.c, ...M.T(0.3, -0.35), 0.07, 0.055, 'rgba(220,240,255,.9)'); } })(c, sp); c.restore(); },
      akhe: fish('barb', { h: 0.175, tail: ['fork', 0.19, 0.17, '#e8402a', '#2a1a1a'], sa: 0.5 }),
      akcoc: fish('goby', { p: 'long', h: 0.085, tail: ['round', 0.14, 0.09], dor: [[0.3, 0.92, 0.06, 0.6, 22]], anal: [[0.48, 0.92, 0.05, 0.6, 16]], marks: both(runs([0.15, 0.03, '#2a3a24', 0.05]), bars(7, 0.34, 0.92, 0.018, 'rgba(40,50,30,.4)', 0, -0.8)) }),
      akbaytrau: fish('disc', { h: 0.13, p: 'oval', tail: ['round', 0.17, 0.11], dor: [[0.36, 0.56, 0.16, 0.9, 6]], anal: [[0.32, 0.94, 0.11, 0.7, 16]], sc: 0, marks: both(runs([0.4, 0.024, '#3a1c5a'], [-0.1, 0.024, '#3a1c5a']), spots(14, 0.011, '#8affea', 0.8, -0.7)) }),
      // ---- uncommon
      akthatlat: fish('disc', { p: [[0, 0.08], [0.08, 0.3], [0.2, 0.6], [0.34, 1], [0.55, 0.8], [0.8, 0.4], [1, 0.1]], h: 0.17, x: [-0.42, 0.44], tail: null, dor: [[0.42, 0.5, 0.09, 0.7, 5]], anal: [[0.3, 1, 0.08, 0.5, 30]], pel: null, eye: [0.12, 0.3, 0.02, '#ffe48a'], sa: 0.25, rows: 13, marks: M => { for (let i = 0; i < 6; i++) { const [x, y] = M.T(0.46 + i * 0.09, -0.42); const q = 0.032 - i * 0.003; dot(M.c, x, y, q * 1.4, q * 1.4, '#ffffff'); dot(M.c, x, y, q, q, '#1c1a26'); } } }),
      akho: fish('perch', { h: 0.18, p: 'disc', tail: ['cut', 0.15, 0.13], marks: bars(6, 0.13, 0.95, 0.034, '#2c1c14'), sa: 0.2 }),
      akthotnot: toon({}, {
        kind: 'happy', under: c => { heartTail(c, 0.26, 0.02, 1.15, '#4a9a4a', '#d8f8a0'); },
        skin(c) { dot(c, 0, 0, 0.32, 0.28, rad(c, -0.1, -0.1, 0.42, '#7a5a8a', '#4a2c54', '#2a1634')); dot(c, 0.02, 0.32, 0.36, 0.2, '#3a2044'); dot(c, -0.11, 0.06, 0.18, 0.12, 'rgba(255,240,230,.92)'); },
        over(c) { [-2.5, -1.95, -1.45, -0.95, -0.5].forEach((q, i) => leaf(c, 0, -0.235, q, 0.15, 0.036, i % 2 ? '#5aa84a' : '#8ad05a', '#e8ffb0')); dot(c, 0, -0.24, 0.05, 0.026, '#c8a05a'); sideFin(c, 0.13, 0.08, '#4a9a4a', '#d8f8a0', 1.2); [[-0.42, 0.24], [0.4, 0.25]].forEach(([x, y]) => { dot(c, x, y, 0.06, 0.04, '#e8d8c0'); dot(c, x - 0.01, y - 0.01, 0.046, 0.028, '#ffffff'); }); },
      }),
      akkrama: (c, sp) => {
        const S = through([[-0.4, 0.03, 0.1], [-0.2, 0.08, 0.15], [0.0, 0.0, 0.14], [0.2, -0.07, 0.115], [0.38, 0.0, 0.1]], 110);
        const e = S[109];
        for (let i = 0; i < 7; i++) line(c, i % 2 ? '#ffffff' : sp.top, 0.013, e.x - 0.01, e.y - 0.09 + i * 0.03, e.x + 0.07, e.y - 0.1 + i * 0.034, e.x + 0.15, e.y - 0.08 + i * 0.036);
        flesh(c, S, { top: '#ffffff', body: '#ffffff', belly: '#ffe8e4' });
        within(c, () => h.strip(c, S, -1, 1), () => { for (let i = 0; i < 15; i++) { const p = at(S, 0.27 + i * 0.052); line(c, rgba(sp.top, 0.62), 0.02, ...off(p, 1), ...off(p, 0), ...off(p, -1)); } [-0.8, -0.4, 0, 0.4, 0.8].forEach(k => { c.strokeStyle = rgba(sp.top, 0.62); c.lineWidth = 0.021; c.beginPath(); for (let i = 0; i <= 40; i++) c.lineTo(...off(at(S, 0.24 + i * 0.019), k)); c.stroke(); }); });
        dot(c, -0.35, 0.02, 0.145, 0.135, sp.top); dot(c, -0.354, 0.016, 0.135, 0.125, rad(c, -0.4, -0.05, 0.22, '#ff9a8a', sp.body, sp.top));
        face(c, 'happy', -0.36, 0.02, 0.66);
        fan(c, 0.0, -0.13, -2.0, -0.9, 0.13, sp.fin, { n: 6, tip: sp.tip, ta: 1, root: 0.05 }); sideFin(c, -0.12, 0.12, sp.fin, sp.tip, 1.2);
      },
      akamok: (c, sp) => {
        heartTail(c, 0.27, 0.06, 1.1, '#ff9a4a', '#ffe8a0');
        [-2.6, -2.1, -1.0, -0.5].forEach(a => leaf(c, Math.cos(a) * 0.16, 0.0, a, 0.3, 0.075, '#3a8a3a', '#a8e070'));
        blob(c, grad(c, 0, -0.06, 0, 0.28, '#6ab84a', '#2f7a3a'), -0.33, -0.06, -0.15, -0.02, 0.15, -0.02, 0.33, -0.06, 0.25, 0.2, 0.0, 0.27, -0.25, 0.2);
        [-0.22, -0.1, 0.1, 0.22].forEach(x => line(c, 'rgba(220,255,170,.5)', 0.008, x * 1.2, -0.02, x, 0.12, x * 0.7, 0.24));
        dot(c, 0, -0.07, 0.29, 0.085, '#e88a2a'); dot(c, 0, -0.08, 0.265, 0.07, '#ffc05a');
        [[-0.12, -0.1], [0.05, -0.08], [0.16, -0.1]].forEach(([x, y]) => dot(c, x, y, 0.05, 0.026, '#fff4d8')); [[-0.03, -0.11], [0.1, -0.06], [-0.18, -0.07]].forEach(([x, y], i) => line(c, i % 2 ? '#4a9a3a' : '#e8402a', 0.013, x - 0.03, y, x, y - 0.012, x + 0.03, y + 0.004));
        dot(c, -0.02, -0.095, 0.045, 0.02, '#ffffff'); face(c, 'happy', -0.08, 0.09, 1);
      },
      aksen: (c, sp) => {
        [-0.55, -0.18, 0.18, 0.55].forEach((a, i) => leaf(c, 0.2, 0, a, 0.34 - (i % 3 ? 0 : 0.05), 0.075, sp.fin, sp.tip));
        real(c, sp, { p: 'oval', h: 0.15, x: [-0.42, 0.24], pec: [0.28, -0.2, 0.11], eye: [0.13, 0.25, 0.026, '#5a2a7a'], sa: 0.4, rows: 6 });
        lotus(c, -0.02, -0.1, 0.2, '#ff7ab8', '#ffe8f4'); [[-0.1, 0.13, 2.2], [0.06, 0.14, 1.3]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.13, 0.035, sp.fin, sp.tip));
      },
      // ---- rare
      aklocbong: fish('goby', { p: [[0, 0.3], [0.06, 0.62], [0.18, 0.9], [0.34, 1], [0.7, 0.85], [0.92, 0.55], [1, 0.45]], h: 0.105, x: [-0.46, 0.34], tail: ['round', 0.16, 0.12], dor: [[0.28, 0.95, 0.07, 0.6, 24]], anal: [[0.5, 0.95, 0.06, 0.6, 17]], eye: [0.11, 0.55, 0.02, '#ff8a4a'], sa: 0.35, rows: 14, marks: M => { for (let i = 0; i < 7; i++) { const [x, y] = M.T(0.3 + i * 0.1, -0.15); blob(M.c, 'rgba(18,28,40,.8)', x - 0.05, y, x - 0.01, y - 0.05, x + 0.05, y - 0.02, x + 0.03, y + 0.05, x - 0.03, y + 0.04); } M.run('#e8f0e0', 0.01, 0.45, 0.24, 1); }, mouth: [0.12, 0.02] }),
      akphunnuoc: fish('perch', { p: [[0, 0.04], [0.1, 0.22], [0.26, 0.6], [0.5, 1], [0.7, 0.86], [0.9, 0.36], [1, 0.26]], h: 0.165, x: [-0.42, 0.26], tail: ['cut', 0.13, 0.12], dor: [[0.56, 0.9, 0.12, 0.7, 9]], anal: [[0.56, 0.9, 0.1, 0.7, 10]], eye: [0.17, 0.25, 0.03, '#ffe48a'], marks: M => [0.28, 0.46, 0.66, 0.88].forEach(t => M.bar(t, 0.036, '#1c1e28', 1, 0.0)),
        over: c => { [[-0.5, -0.06, 0.016], [-0.55, -0.13, 0.014], [-0.585, -0.2, 0.013], [-0.605, -0.27, 0.018]].forEach(([x, y, r]) => { dot(c, x, y, r, r * 1.3, '#8ad8ff'); dot(c, x - r * 0.3, y - r * 0.4, r * 0.35, r * 0.4, '#ffffff'); }); } }),
      // carved in sandstone, eight hundred years old
      akphudieu: (c, sp) => {
        real(c, sp, { p: 'long', h: 0.16, x: [-0.42, 0.28], tail: ['fork', 0.19, 0.19], dor: [[0.28, 0.8, 0.11, 0.4, 12]], anal: [[0.62, 0.85, 0.09, 0.5, 6]], pel: [0.42, 0.11], eye: [0.12, 0.25, 0.034, '#e8d0b0'], sa: 0.95, sc: '#6a5244', rows: 5, gill: 0.26,
          marks: M => { [0.0, -0.5].forEach((k, i) => { for (let j = 0; j < 6; j++) { const [x, y] = M.T(0.36 + j * 0.11, k + 0.15); M.c.strokeStyle = 'rgba(80,58,46,.55)'; M.c.lineWidth = 0.011; M.c.beginPath(); M.c.arc(x, y, 0.034, i, i + 4.6); M.c.stroke(); } }); for (let i = 0; i < 8; i++) dot(M.c, ...M.T(0.3 + ((i * 0.618) % 1) * 0.65, 0.9 - i * 0.2), 0.045, 0.02, 'rgba(110,160,90,.55)'); } });
        line(c, 'rgba(70,50,40,.8)', 0.008, 0.1, -0.13, 0.07, -0.05, 0.12, 0.0); leaf(c, -0.02, -0.17, -1.9, 0.09, 0.024, '#5aa84a', '#c8f08a'); leaf(c, 0.0, -0.17, -1.1, 0.075, 0.02, '#7ac85a', '#e0ffb0');
      },
      // wrapped in the roots of a silk-cotton tree
      akreco: (c, sp) => {
        for (let i = 0; i < 6; i++) veil(c, 0.2, -0.05 + i * 0.02, -0.65 + i * 0.26, 0.34, 0.03, i % 2 ? '#c8b89a' : '#e8dcc0', { ph: i * 1.4, tip: '#8a7a5a', a: 1, end: 0.2, lines: 1, amp: 0.16 });
        real(c, sp, { p: 'oval', h: 0.17, x: [-0.4, 0.24], eye: [0.14, 0.2, 0.028, '#ffe48a'], sa: 0.4, rows: 7, pec: [0.3, -0.3, 0.12, '#7ac05a', '#d8f8a0'] });
        const rt = (w, ...p) => { line(c, '#8a7a5c', w, ...p); line(c, '#efe4c8', w * 0.55, ...p); };
        rt(0.04, -0.12, -0.2, -0.15, -0.02, -0.2, 0.15); rt(0.034, -0.08, -0.2, -0.02, 0, -0.06, 0.17); rt(0.034, 0.0, -0.18, 0.06, -0.02, 0.05, 0.14); rt(0.026, -0.13, -0.04, -0.04, 0.03, 0.05, 0.02);
        [[-0.2, -0.24, 0.085], [-0.08, -0.29, 0.1], [0.06, -0.25, 0.085], [-0.02, -0.21, 0.07]].forEach(([x, y, r], i) => { dot(c, x, y, r, r * 0.74, i % 2 ? '#4a9a4a' : '#6ab854'); dot(c, x - 0.02, y - 0.02, r * 0.5, r * 0.3, 'rgba(230,255,170,.5)'); });
      },
      akbetta: (c, sp) => {
        for (let i = 0; i < 8; i++) veil(c, 0.14, -0.05 + i * 0.013, -1.0 + i * 0.28, 0.42 - Math.abs(i - 3.5) * 0.02, 0.07, i % 2 ? sp.fin : '#8a3ae0', { ph: i, tip: sp.tip, a: 0.95, end: 0.6, lines: 4, amp: 0.08 });
        [[-0.06, -0.09, -1.35], [0.02, -0.08, -1.0]].forEach(([x, y, a], i) => veil(c, x, y, a, 0.27, 0.075, i ? sp.fin : '#8a3ae0', { ph: i, tip: sp.tip, a: 0.95, end: 0.6, lines: 4, amp: 0.08 }));
        [[-0.12, 0.08, 1.35], [-0.02, 0.08, 1.1]].forEach(([x, y, a], i) => veil(c, x, y, a, 0.24, 0.07, i ? sp.fin : '#8a3ae0', { ph: i, tip: sp.tip, a: 0.95, end: 0.4, lines: 4, amp: 0.08 }));
        real(c, sp, { p: 'long', h: 0.1, x: [-0.44, 0.18], pec: [0.3, -0.2, 0.1, '#ffd84a', '#fff4b0'], eye: [0.13, 0.3, 0.022, '#8affea'], sa: 0.7, rows: 6, sc: '#ffe08a' });
        // an Apsara's crown
        P(c, '#ffc83a', -0.4, -0.07, -0.41, -0.15, -0.37, -0.12, -0.345, -0.23, -0.32, -0.125, -0.28, -0.16, -0.27, -0.085); gem(c, -0.345, -0.115, 0.016, '#ff4a7a');
      },
      // ---- epic
      // a young crocodile with a round snout, keeping its teeth to itself
      akcasau: (c, sp) => {
        const S = through([[-0.2, 0.03, 0.1], [-0.05, 0.05, 0.13], [0.13, 0.05, 0.115], [0.3, 0.0, 0.07], [0.46, -0.05, 0.042], [0.6, 0.02, 0.018]], 110);
        const leg = (x, y, a, q) => put(c, x, y, a, 1, () => { blob(c, q, -0.03, -0.01, 0.05, -0.04, 0.12, -0.025, 0.13, 0.025, 0.05, 0.04); [-0.5, 0, 0.5].forEach(d => leaf(c, 0.12, 0, d, 0.055, 0.016, q, sp.belly)); });
        leg(-0.02, 0.13, 1.9, shade(sp.top, 0.85)); leg(0.24, 0.08, 1.3, shade(sp.top, 0.85));
        for (let i = 0; i < 15; i++) { const p = at(S, 0.14 + i * 0.056); const [x, y] = off(p, 0.95); const q = 0.036 - i * 0.0012; P(c, i % 2 ? sp.top : shade(sp.top, 1.2), x - q * 0.8, y + 0.012, x + q * 0.3, y - q, x + q * 0.9, y + 0.012); }
        flesh(c, S, sp); scales(c, S, sp.top, { t0: 0.2, t1: 0.97, rows: 7, a: 0.4, lit: 0.6 });
        leg(-0.12, 0.13, 2.1, sp.body); leg(0.15, 0.13, 1.5, sp.body);
        blob(c, grad(c, 0, -0.1, 0, 0.14, shade(sp.body, 1.2), sp.body, sp.top), -0.18, -0.1, -0.3, -0.13, -0.42, -0.04, -0.58, -0.045, -0.63, 0.02, -0.58, 0.07, -0.4, 0.1, -0.2, 0.13);
        blob(c, sp.belly, -0.62, 0.035, -0.45, 0.055, -0.22, 0.05, -0.2, 0.13, -0.4, 0.115, -0.57, 0.09);
        line(c, shade(sp.top, 0.55), 0.011, -0.61, 0.035, -0.5, 0.055, -0.38, 0.045, -0.27, 0.02); [-0.55, -0.46].forEach(x => P(c, '#ffffff', x, 0.045, x + 0.028, 0.048, x + 0.014, 0.075));
        [-0.6, -0.565].forEach(x => dot(c, x, -0.035, 0.013, 0.01, shade(sp.top, 0.6)));
        [[-0.32, -0.115], [-0.22, -0.115]].forEach(([x, y]) => { dot(c, x, y, 0.052, 0.054, sp.body); dot(c, x - 0.004, y, 0.037, 0.041, '#1c1428'); dot(c, x - 0.004, y + 0.016, 0.024, 0.019, '#c8921a'); dot(c, x - 0.016, y - 0.016, 0.014, 0.015, '#ffffff'); }); dot(c, -0.29, -0.01, 0.034, 0.02, 'rgba(255,96,130,.5)');
        lotus(c, 0.02, -0.08, 0.085); h.FX.bubbles(c);
      },
      akkinhkhi: (c, sp) => {
        veil(c, 0.1, 0.0, 0.15, 0.42, 0.09, sp.fin, { ph: 1, tip: sp.tip, a: 1, end: 0.6, lines: 4, amp: 0.1 }); veil(c, 0.1, -0.06, -0.35, 0.4, 0.08, sp.top, { ph: 2, tip: sp.tip, a: 1, end: 0.6, lines: 4, amp: 0.1 });
        const b = () => trace(c, [-0.3, -0.08, -0.22, -0.27, 0, -0.34, 0.22, -0.27, 0.3, -0.08, 0.16, 0.12, 0.06, 0.18, -0.06, 0.18, -0.16, 0.12]);
        b(); c.fillStyle = sp.body; c.fill();
        within(c, b, () => { [-0.3, -0.18, -0.06, 0.06, 0.18].forEach((x, i) => blob(c, ['#e8503a', '#ffd04a', '#ff8a3a', '#ffd04a', '#e8503a'][i], x * 0.35, -0.36, x * 0.35 + 0.05, -0.36, x + 0.12, -0.08, x * 0.4 + 0.05, 0.2, x * 0.4, 0.2, x, -0.08)); dot(c, -0.1, -0.2, 0.09, 0.06, 'rgba(255,255,255,.35)'); });
        face(c, 'wow', -0.07, -0.08, 1.05);
        [-0.05, 0.05].forEach(x => line(c, '#8a5a34', 0.009, x, 0.17, x * 0.9, 0.23)); c.fillStyle = grad(c, 0, 0.22, 0, 0.33, '#d8a05a', '#8a5a34'); c.beginPath(); c.roundRect(-0.075, 0.22, 0.15, 0.1, 0.02); c.fill(); line(c, '#6a4024', 0.007, -0.07, 0.255, 0, 0.262, 0.07, 0.255); line(c, '#6a4024', 0.007, -0.07, 0.29, 0, 0.296, 0.07, 0.29);
        sparks(c, [[-0.45, -0.24, 0.036], [0.45, 0.2, 0.034]], sp.aura);
      },
      // ---- legends
      akapsara: (c, sp) => {
        lamp(c, -0.05, 0, 0.55, '#ffd87a');
        mermaid(c, sp, {
          tail: [[-0.14, 0.13, 0.082], [-0.02, 0.21, 0.09], [0.16, 0.2, 0.072], [0.3, 0.08, 0.05], [0.4, -0.02, 0.028]], fluke: 0.25, head: [-0.2, -0.12, 0.105], body: [-0.17, 0.07, 0.06, 0.07],
          arm: [-0.3, 0.04, -0.38, -0.04, -0.4, -0.14], arm2: [-0.06, 0.05, 0.02, -0.02, 0.04, -0.12], locks: [[0.5, 0.3, 1], [0.75, 0.28, 2]],
          top: (g, x, y, w) => { line(g, '#ffc83a', 0.03, x - w, y + 0.0, x, y + 0.02, x + w, y); dot(g, x, y - 0.055, 0.045, 0.018, '#ffd84a'); gem(g, x, y - 0.045, 0.012, '#e8306a'); line(g, '#ffc83a', 0.02, x - w * 1.1, y + 0.07, x, y + 0.085, x + w * 1.1, y + 0.07); },
        });
        // the three-towered crown
        blob(c, '#ffc83a', -0.31, -0.19, -0.2, -0.235, -0.08, -0.19, -0.1, -0.225, -0.2, -0.265, -0.3, -0.225);
        [[-0.27, -0.225, 0.02, 0.08], [-0.125, -0.225, 0.02, 0.08], [-0.198, -0.245, 0.026, 0.1]].forEach(([x, y, w, l]) => tower(c, x, y, w, l, '#fff0a0', '#e8a02a'));
        gem(c, -0.198, -0.225, 0.015, '#e8306a');
        lotus(c, -0.41, -0.16, 0.1); lotus(c, 0.045, -0.13, 0.08);
        sparks(c, [[-0.55, 0.18, 0.036], [0.34, -0.25, 0.038], [0.5, 0.24, 0.034]], sp.aura);
      },
      // the old turtle who carries the five towers
      akrua: (c, sp) => {
        lamp(c, 0, -0.05, 0.6, '#ffd08a');
        paddle(c, 0.26, 0.14, 0.4, 0.24, 0.12, shade(sp.top, 0.85), sp.fin); paddle(c, -0.12, 0.12, 2.3, 0.26, 0.14, shade(sp.top, 0.85), sp.fin);
        // towers standing behind the rim of the shell
        [[-0.17, -0.08, 0.042, 0.15], [0.2, -0.08, 0.042, 0.15], [-0.08, -0.12, 0.05, 0.18], [0.11, -0.12, 0.05, 0.18], [0.015, -0.14, 0.062, 0.24]].forEach(p => tower(c, ...p));
        const sh = () => trace(c, [-0.32, 0.12, -0.27, -0.02, -0.1, -0.12, 0.08, -0.13, 0.27, -0.05, 0.36, 0.1, 0.2, 0.18, -0.12, 0.19]);
        sh(); c.fillStyle = '#5a4438'; c.fill();
        within(c, sh, () => { for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) { c.fillStyle = ['#c8a888', '#b8967a', '#d8bc9a'][(i + j) % 3]; c.beginPath(); c.roundRect(-0.36 + i * 0.085 + (j % 2) * 0.04, -0.125 + j * 0.078, 0.079, 0.072, 0.012); c.fill(); } for (let i = 0; i < 7; i++) dot(c, -0.28 + i * 0.1, -0.05 + (i % 3) * 0.07, 0.05, 0.022, 'rgba(110,170,90,.6)'); dot(c, -0.02, -0.08, 0.2, 0.03, 'rgba(255,250,220,.35)'); });
        line(c, '#e8d0a8', 0.028, -0.32, 0.13, 0.02, 0.21, 0.36, 0.11);
        flesh(c, through([[-0.46, 0.04, 0.09], [-0.36, 0.07, 0.085], [-0.24, 0.1, 0.08]], 40), sp);
        dot(c, -0.46, 0.03, 0.13, 0.115, rad(c, -0.5, -0.02, 0.2, shade(sp.body, 1.3), sp.body, sp.top)); dot(c, -0.475, 0.08, 0.08, 0.045, sp.belly); face(c, 'smile', -0.465, 0.025, 0.62, '#8a5a1a');
        paddle(c, -0.2, 0.16, 1.9, 0.19, 0.13, sp.body, sp.fin); paddle(c, 0.16, 0.18, 1.2, 0.17, 0.12, sp.body, sp.fin);
        lotus(c, -0.4, -0.08, 0.085); sparks(c, [[-0.5, -0.22, 0.038], [0.42, -0.22, 0.036], [0.5, 0.26, 0.032]], sp.aura);
      },
      // Kinnari: half bird, half dancer, all gold
      akkinnari: (c, sp) => {
        lamp(c, 0, 0, 0.58, '#ffe08a');
        const wing = (x, y, r, q0, q1) => { for (let i = 7; i >= 0; i--) leaf(c, x + i * 0.022, y + i * 0.01, -2.0 + i * 0.22 + r, 0.36 - Math.abs(i - 2) * 0.022, 0.042, i % 2 ? q0 : shade(q0, 1.2), q1); };
        wing(0.08, -0.0, 0.35, '#c8821a', '#ffe08a');
        const S = through([[-0.2, 0.03, 0.08], [-0.08, 0.09, 0.115], [0.1, 0.1, 0.1], [0.26, 0.03, 0.055], [0.36, -0.06, 0.03]], 80);
        const e = S[79];
        for (let i = 0; i < 7; i++) { veil(c, e.x - 0.02, e.y, -1.25 + i * 0.28, 0.33, 0.045, i % 2 ? '#ff7a4a' : '#ffc83a', { ph: i, tip: '#fff4b0', a: 1, end: 0.55, lines: 2, amp: 0.08 }); }
        flesh(c, S, sp); scales(c, S, sp.scales, { t0: 0.1, t1: 0.97, rows: 7, a: 0.6, lit: 0.8, fill: '#fff0a0' });
        wing(-0.04, 0.04, 0.0, '#ffb83a', '#fff4c0');
        B.girl(c, -0.27, -0.09, 0.115, { hair: '#2a1a34', eye: '#c87a1a' });
        blob(c, '#ffc83a', -0.38, -0.17, -0.26, -0.22, -0.13, -0.17, -0.15, -0.21, -0.26, -0.26, -0.36, -0.21); tower(c, -0.258, -0.235, 0.032, 0.115, '#fff0a0', '#e8a02a'); gem(c, -0.258, -0.215, 0.016, '#3ad0c8');
        line(c, '#ffc83a', 0.03, -0.27, 0.035, -0.21, 0.055, -0.15, 0.03); gem(c, -0.215, 0.052, 0.014, '#e8306a');
        [[-0.02, 0.17, 1.9], [0.09, 0.17, 1.4]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.14, 0.04, '#ff8a4a', '#fff0a0'));
        sparks(c, [[-0.52, 0.12, 0.036], [0.12, 0.29, 0.034], [0.56, 0.18, 0.034]], sp.aura);
      },
      // the elephant from the royal terrace
      akvoi: (c, sp) => {
        lamp(c, 0, 0, 0.55, '#ffd8a0');
        const S = through([[-0.12, 0.04, 0.17], [0.04, 0.05, 0.2], [0.22, 0.05, 0.15], [0.36, 0.0, 0.07], [0.44, -0.07, 0.035]], 80);
        const e = S[79];
        fan(c, e.x, e.y, -1.25, 0.6, 0.23, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.25, root: 0.04 });
        flesh(c, S, sp);
        // the saddle-cloth and the little throne
        blob(c, '#c8303a', -0.06, -0.14, 0.06, -0.165, 0.18, -0.12, 0.2, 0.1, 0.06, 0.14, -0.05, 0.1); [[-0.02, 0.08], [0.06, 0.11], [0.14, 0.09]].forEach(([x, y]) => { dot(c, x, y, 0.022, 0.022, '#ffd04a'); line(c, '#ffd04a', 0.01, x, y + 0.03, x, y + 0.05, x, y + 0.07); }); line(c, '#ffd04a', 0.014, -0.05, -0.11, 0.06, -0.135, 0.18, -0.09); dot(c, 0.065, -0.01, 0.05, 0.05, '#ffd04a'); dot(c, 0.065, -0.01, 0.028, 0.028, '#3ab0a8');
        [-0.01, 0.13].forEach(x => line(c, '#c8821a', 0.018, x, -0.14, x, -0.2, x, -0.24)); blob(c, '#ffc83a', -0.06, -0.235, 0.06, -0.33, 0.18, -0.235, 0.06, -0.255); tower(c, 0.06, -0.28, 0.026, 0.075, '#fff0a0', '#e8a02a');
        const N = through([[-0.27, 0.02, 0.1], [-0.4, 0.09, 0.06], [-0.44, 0.2, 0.045], [-0.4, 0.28, 0.036], [-0.49, 0.29, 0.03]], 60);
        flesh(c, N, sp); for (let i = 0; i < 7; i++) line(c, rgba(sp.top, 0.5), 0.008, ...off(at(N, 0.36 + i * 0.08), 0.85), ...off(at(N, 0.37 + i * 0.08), 0), ...off(at(N, 0.36 + i * 0.08), -0.85));
        dot(c, -0.24, -0.02, 0.165, 0.16, rad(c, -0.31, -0.09, 0.28, shade(sp.body, 1.3), sp.body, sp.top));
        blob(c, grad(c, -0.2, 0, 0.02, 0, sp.body, shade(sp.top, 0.92)), -0.17, -0.14, -0.05, -0.16, 0.04, -0.04, 0.0, 0.12, -0.1, 0.13, -0.16, 0.03); blob(c, 'rgba(255,170,150,.45)', -0.13, -0.1, -0.05, -0.12, 0.0, -0.03, -0.03, 0.08, -0.09, 0.09, -0.13, 0.02);
        blob(c, '#fff8e4', -0.33, 0.09, -0.27, 0.09, -0.31, 0.16, -0.39, 0.17, -0.37, 0.14);
        face(c, 'happy', -0.27, -0.005, 0.72); P(c, '#ffc83a', -0.35, -0.12, -0.29, -0.17, -0.2, -0.175, -0.26, -0.07); gem(c, -0.275, -0.125, 0.02, '#e8306a');
        fan(c, 0.06, 0.2, 1.9, 0.8, 0.13, sp.fin, { n: 5, tip: sp.tip, ta: 1, notch: 0.2, root: 0.05 }); lotus(c, -0.52, 0.27, 0.08);
        sparks(c, [[-0.52, -0.2, 0.036], [0.36, -0.24, 0.036], [0.4, 0.24, 0.034]], sp.aura);
      },
      // ---- the monster: the seven-headed Naga, who shelters travellers from the rain
      aknaga: (c, sp) => {
        lamp(c, -0.1, -0.05, 0.7, '#5ae0c0');
        const S = through([[-0.2, 0.05, 0.1], [-0.1, 0.18, 0.115], [0.1, 0.22, 0.11], [0.26, 0.1, 0.095], [0.38, -0.04, 0.075], [0.52, -0.02, 0.05], [0.6, 0.1, 0.026]], 120);
        ridge(c, S, 0.25, 0.96, u => 0.07 * Math.sin(Math.PI * (0.1 + u * 0.82)), '#ffc83a', { rays: 14, tip: '#fff4b0', ta: 1, cut: 0.1 });
        const e = S[119]; [-0.6, 0, 0.6].forEach(a => leaf(c, e.x - 0.01, e.y, a + 1.0, 0.15, 0.04, '#ffb03a', '#fff4b0'));
        flesh(c, S, sp); shine(c, S, 0.5, 0.1, 0.9);
        for (let i = 0; i < 9; i++) { const [x, y] = off(at(S, 0.14 + i * 0.09), 0.35); gem(c, x, y, 0.017, i % 2 ? '#ff7a9a' : '#ffe06a'); }
        // the hood opens like a fan behind the seven smiles
        const H = [[-0.49, 0.07], [-0.47, -0.08], [-0.38, -0.2], [0.13, 0.07], [0.12, -0.08], [0.03, -0.2]];
        blob(c, '#c8821a', -0.54, 0.06, -0.52, -0.14, -0.4, -0.28, -0.175, -0.36, 0.05, -0.28, 0.17, -0.14, 0.19, 0.06, 0.06, 0.17, -0.175, 0.2, -0.41, 0.17);
        blob(c, rad(c, -0.175, -0.05, 0.4, '#fff0a0', '#7ae0b8', '#1f8a7a'), -0.52, 0.05, -0.5, -0.13, -0.39, -0.26, -0.175, -0.335, 0.04, -0.26, 0.15, -0.13, 0.17, 0.05, 0.05, 0.155, -0.175, 0.185, -0.4, 0.155);
        const kd = ['happy', 'smile', 'happy', 'sleepy', 'happy', 'smile'];
        H.forEach(([x, y], i) => { flesh(c, through([[-0.175, 0.16, 0.04], [(x - 0.175) / 2, y * 0.5 + 0.12, 0.045], [x, y, 0.05]], 40), sp); P(c, '#ffc83a', x - 0.03, y - 0.06, x, y - 0.13, x + 0.03, y - 0.06); snakeHead(c, x, y, 0.074, sp, { kind: kd[i], iris: '#c8821a' }); });
        flesh(c, through([[-0.175, 0.2, 0.075], [-0.175, 0.1, 0.085], [-0.175, -0.05, 0.09]], 40), sp);
        tower(c, -0.175, -0.2, 0.05, 0.13, '#fff4b0', '#e8a02a'); snakeHead(c, -0.175, -0.1, 0.118, sp, { kind: 'smile', iris: '#c8821a' }); gem(c, -0.175, -0.205, 0.02, '#e8306a');
        lotus(c, -0.19, 0.27, 0.1); sparks(c, [[-0.6, -0.24, 0.036], [0.34, -0.25, 0.038], [0.44, 0.27, 0.034]], sp.aura);
      },
      // ---- the weather
      akrainbow: spirit('rainbow', 'barb', { h: 0.165 }),
      akthunder: spirit('thunder', 'cat', { h: 0.13, over: whisk('#c8d0ff', -0.4, 0.05) }),
      akfrost: spirit('frost', 'perch', { h: 0.14 }),
      akaurora: spirit('aurora', 'goby', { h: 0.11 }),
      akcomet: spirit('comet', 'needle', { h: 0.065 }),
      akghost: spirit('ghost', 'disc', { h: 0.17 }),
      akblossom: spirit('blossom', 'carp', { h: 0.14 }, { petal: ['#ff8ac0', '#ffe8f4', '#ffd84a', 8] }),
      aklantern: spirit('lantern', 'snapper', { h: 0.155 }, { lamp: (c, x, y) => lotus(c, x, y + 0.05, 0.1, '#ff9a5a', '#fff0b0') }),
      akgolden: spirit('golden', 'grouper', { h: 0.15 }),
    };
    return A;
  };

  const f = W.brush.row('angkor');
  const fish = [
    f('akriel', 1, ['Trey Riel', 'Cá Linh Riel'], [0.02, 0.2], ['#5a7a8a', '#c0d8dc', '#ffffff', '#e8c86a', '#fff4c0']),
    f('akrodong', 1, ['Tonle Climbing Perch', 'Cá Rô Biển Hồ'], [0.05, 0.4], ['#5a6a34', '#a8b068', '#f4ecc0', '#8a8a44', '#d8d890']),
    f('aksactrang', 1, ['Moonlight Gourami', 'Cá Sặc Ánh Trăng'], [0.05, 0.3], ['#8aa8b0', '#e0f0ec', '#ffffff', '#c8dcd8', '#ffffff']),
    f('akkinh', 1, ['Siamese Glassfish', 'Cá Sơn Kính Xiêm'], [0.01, 0.08], ['#b8d8e0', '#e8f8fa', '#ffffff', '#c8e8f0', '#ffffff']),
    f('akhe', 1, ['Tonle Tinfoil Barb', 'Cá He Đỏ Biển Hồ'], [0.2, 2], ['#7a8a94', '#dce8e8', '#ffffff', '#ff5a3a', '#ffc0a0']),
    f('akcoc', 1, ['Croaking Gourami', 'Cá Bãi Trầu Kêu'], [0.01, 0.06], ['#5a7a4a', '#a8c88a', '#fff8d0', '#7ab0a0', '#d0f4e0']),
    f('akbaytrau', 1, ['Emerald Betel Fish', 'Cá Bã Trầu Lục Bảo'], [0.01, 0.05], ['#7a4a9a', '#c08ad0', '#ffe0f0', '#e8508a', '#ffc0dc']),
    f('akthatlat', 2, ['Royal Featherback', 'Cá Thát Lát Cườm Angkor'], [0.5, 6], ['#6a7a80', '#c0ccc8', '#f8f8f0', '#8a9a98', '#d8e4e0']),
    f('akho', 2, ['Siamese Tigerfish', 'Cá Hổ Xiêm'], [0.1, 1], ['#c8922a', '#ffd86a', '#fff8d8', '#2c1c14', '#ffd86a']),
    f('akthotnot', 2, ['Palmyra Fruit Fish', 'Cá Thốt Nốt'], [0.3, 2.5], ['#3a2044', '#6a4478', '#c8a8d0', '#4a9a4a', '#d8f8a0']),
    f('akkrama', 2, ['Krama Scarf Fish', 'Cá Khăn Krama'], [0.2, 1.6], ['#d8303a', '#ff7a6a', '#ffe8e4', '#e8404a', '#ffd0c8']),
    f('akamok', 2, ['Fish Amok', 'Cá Amok Lá Chuối'], [0.3, 2], ['#3a8a3a', '#6ab84a', '#ffc05a', '#ff9a4a', '#ffe8a0']),
    f('aksen', 2, ['Moat Lotus Fish', 'Cá Sen Hào Nước'], [0.2, 1.4], ['#c84a90', '#ff9ac8', '#fff0f8', '#4aa868', '#c8f8a8']),
    f('aklocbong', 3, ['Tonle Giant Snakehead', 'Cá Lóc Bông Biển Hồ'], [2, 20], ['#34485a', '#7a9aa0', '#f0f4e0', '#3a5060', '#8ab0b4']),
    f('akphunnuoc', 3, ['Temple Archerfish', 'Cá Mang Rổ Đền Cổ'], [0.1, 1], ['#a8a070', '#f0ecc8', '#ffffff', '#e8d05a', '#fff8c0']),
    f('akphudieu', 3, ['Bas-relief Fish', 'Cá Phù Điêu'], [5, 30], ['#8a6a58', '#cca888', '#f0dcc0', '#a88468', '#e8d0b0']),
    f('akreco', 3, ['Silk-cotton Root Fish', 'Cá Rễ Cổ Thụ'], [3, 18], ['#6a6058', '#a89a88', '#e0d4bc', '#7ac05a', '#d8f8a0']),
    f('akbetta', 3, ['Apsara Betta', 'Cá Xiêm Apsara'], [0.01, 0.1], ['#6a1f8a', '#c04ac8', '#ffc0f0', '#ff4a8a', '#ffe08a']),
    f('akduoi', 4, ['Mekong Freshwater Stingray', 'Cá Đuối Nước Ngọt Biển Hồ'], [30, 250], ['#6a4c34', '#a88058', '#f8ecd4', '#c89a6a', '#fff0d0'], { art: 'raray', kind: 'river', ray: 1, sting: 1, thorns: '#fff0c8', eye: '#ffd23a', aura: '#ffe0a8' }),
    f('akcasau', 4, ['Siamese Crocodile', 'Cá Sấu Xiêm'], [20, 120], ['#4a6a34', '#8ab05a', '#fff4c8', '#6a8a3a', '#d0e890'], { aura: '#d8f0a0' }),
    f('akheo', 4, ['Irrawaddy Dolphin', 'Cá Heo Irrawaddy'], [80, 150], ['#6a7e98', '#a4b8cc', '#f4f8ff', '#6a7e98', '#c0d0e0'], { art: 'dolphin', kind: 'boto', fx: 'bubbles', aura: '#c8e4ff' }, { ph: ['dawn', 'day', 'dusk'] }),
    f('akkinhkhi', 4, ['Hot-air Balloon Fish', 'Cá Khinh Khí Cầu Angkor'], [2, 14], ['#e8503a', '#ff9a3a', '#fff0b0', '#ffd04a', '#fff4c0'], { aura: '#ffe0a0' }, { ph: ['dawn', 'day', 'dusk'] }),
    f('akapsara', 5, ['Apsara of the Moat', 'Vũ Nữ Apsara'], [30, 90], ['#b8601a', '#ffb83a', '#fff0b8', '#ff7a6a', '#ffe8b0'], { scales: '#c8621a', hair: '#2a1a34', hair2: '#6a3a6a', iris: '#c87a1a', skin: '#f0bc94', aura: '#ffe08a' }, { ph: ['dusk', 'night'], or: { wx: ['petals', 'firefly'] } }),
    f('akrua', 5, ['Turtle of the Five Towers', 'Rùa Cõng Đền Angkor'], [2000, 8000], ['#5a6a3a', '#9ab068', '#f4f0c8', '#7a9a4a', '#d8f0a0'], { sz: 1.6, aura: '#ffe0a0' }, { ph: ['dawn', 'day'], or: { wx: ['fog', 'sand'] } }),
    f('akkinnari', 5, ['Kinnari, the Golden Dancer', 'Chim Thần Kinnari'], [15, 60], ['#c8821a', '#ffc84a', '#fff8d0', '#ff8a4a', '#fff0a0'], { scales: '#c8721a', aura: '#ffe88a' }, { ph: ['day', 'dawn'], or: { wx: ['rainbow', 'petals'] } }),
    f('akvoi', 5, ['Royal Terrace Elephant', 'Voi Thềm Hoàng Gia'], [1500, 6000], ['#8a7068', '#c0a498', '#f4e0d0', '#e8a03a', '#fff0b0'], { sz: 1.6, aura: '#ffe0b0' }, { ph: ['dusk', 'day'], or: { wx: ['rain', 'storm'] } }),
    { ...f('aknaga', 6, ['Naga of Seven Smiles', 'Rắn Thần Naga Bảy Đầu'], [6000, 26000], ['#1f8a7a', '#6ae0b8', '#fffbd0', '#ffc83a', '#fff4b0'], { sz: 2.6, aura: '#8affd8' }), sk: 'coil' },
    ...W.brush.spirits(f, 'ak', {
      rainbow: [['Rainbow Moat Barb', 'Cá He Cầu Vồng'], [0.5, 4]], thunder: [['Monsoon Thunder Catfish', 'Cá Trê Sấm Mùa Mưa'], [1, 9]], frost: [['Frosted Stone Perch', 'Cá Rô Đá Phủ Tuyết'], [0.2, 2]],
      aurora: [['Aurora Snakehead', 'Cá Lóc Cực Quang'], [2, 14]], comet: [['Meteor Needlefish', 'Cá Kìm Sao Băng'], [0.3, 3]], ghost: [['Mist Gourami', 'Cá Tai Tượng Sương'], [0.5, 5]],
      blossom: [['Lotus Rain Carp', 'Cá Chép Mưa Sen'], [1, 8]], lantern: [['Water Festival Lantern Fish', 'Cá Đèn Lễ Hội Nước'], [0.8, 6]], golden: [['Golden Sandstone Grouper', 'Cá Mú Sa Thạch Vàng'], [2, 16]],
    }),
  ];
  W.add({
    maps: {
      angkor: {
        icon: '🛕', n: ['Angkor Wat', 'Angkor Wat'], d: ['Five stone towers wake in the water at sunrise', 'Năm ngọn tháp đá thức giấc trong làn nước bình minh'],
        wx: [['clear', 24], ['rain', 14], ['storm', 9], ['fog', 8], ['petals', 8], ['rainbow', 8], ['firefly', 8], ['meteor', 6], ['sand', 6], ['aurora', 5], ['snow', 4]],
        feat: ['🛕', 'Guardian of Angkor', 'Người Gác Đền Angkor'], track: 'boss-serpent',
        water: { night: ['#3a4a80', '#22305e', '#142044', '#0a1028'], dawn: ['#ffd4a0', '#f0a088', '#a06a80', '#4a3a60'], day: ['#c4ecd8', '#74c4a8', '#3a9484', '#1f5f60'], dusk: ['#ffa85a', '#d86a5a', '#7a3e60', '#2c1c44'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.akapsara': 'Dances at dusk and by night, or among petals and fireflies', 'perk.akrua': 'Wakes at dawn and by day, or in mist and blowing sand', 'perk.akkinnari': 'Sings at dawn and by day, or under rainbows and petals', 'perk.akvoi': 'Bathes by day and at dusk, or in rain and storms' },
      vi: { 'perk.akapsara': 'Múa lúc hoàng hôn và ban đêm, hoặc khi có hoa rơi, đom đóm', 'perk.akrua': 'Thức dậy lúc bình minh, ban ngày hoặc khi có sương, gió cát', 'perk.akkinnari': 'Hót vào bình minh, ban ngày hoặc khi có cầu vồng, hoa rơi', 'perk.akvoi': 'Tắm sông ban ngày, hoàng hôn hoặc khi mưa bão' },
    },
    art,
    swim: { akapsara: ['body', 0.028, 0.5, 0.8], akrua: ['bob', 0.028], akkinnari: ['body', 0.028, 0.55, 0.8], akvoi: ['body', 0.02, 0.6, 0.7], aknaga: ['bob', 0.026], akthotnot: ['bob', 0.03], akamok: ['bob', 0.03], akkinhkhi: ['bob', 0.03] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

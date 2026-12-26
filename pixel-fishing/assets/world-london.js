// Pixel Fishing map pack: London and the Thames (map 'london', fish ld…). Tools: world-brush.js, world-kinds.js; the contract is in worlds.js.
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
    const r = K.rng(1666);
    // the skyline in haze: glass spire, gherkin, dome
    const q = a('#9cb0c8');
    const sky = (x, wd, hh) => { c.fillStyle = K.lin(c, HZ - hh * s, HZ, [[0, a('#93a8c4')], [1, a('#bccad4')]]); c.fillRect(x - wd * s / 2, HZ - hh * s, wd * s, hh * s + 2); if (E.dark) G.panes(c, E, x - wd * s / 2, HZ - hh * s, wd * s, hh * s, 3, Math.ceil(hh / 7), r, K.rgba('#ffe0a0', 0.6), '#5a6a86'); };
    for (let i = 0; i < E.more(26); i++) sky((i / E.more(26)) * (w + 20) - 5, 13 + r() * 12, 10 + r() * 24);
    const sx = w * 0.52;
    poly(c, K.lin(c, HZ - 104 * s, HZ, [[0, a('#c4d8ec')], [1, a('#8aa4c0')]]), sx - 13 * s, HZ + 2, sx - 1.4 * s, HZ - 104 * s, sx + 1 * s, HZ - 99 * s, sx + 13 * s, HZ + 2);
    poly(c, K.rgba(a('#ffffff'), 0.35), sx - 4 * s, HZ, sx - 0.6 * s, HZ - 100 * s, sx + 1 * s, HZ);
    blob(c, a('#8aaac0'), w * 0.6 - 9 * s, HZ + 3, w * 0.6 - 11 * s, HZ - 26 * s, w * 0.6, HZ - 60 * s, w * 0.6 + 11 * s, HZ - 26 * s, w * 0.6 + 9 * s, HZ + 3);
    for (let i = 0; i < 6; i++) { c.strokeStyle = K.rgba(a('#ffffff'), 0.35); c.lineWidth = 1 * s; c.beginPath(); c.moveTo(w * 0.6 - 9 * s + i * 2 * s, HZ); c.quadraticCurveTo(w * 0.6 - 3 * s + i * 3 * s, HZ - 34 * s, w * 0.6 + (i - 2) * 2 * s, HZ - 54 * s); c.stroke(); }
    const dx = w * (w < 480 ? 0.42 : 0.44);
    c.fillStyle = q;
    c.fillRect(dx - 17 * s, HZ - 24 * s, 34 * s, 26 * s);
    K.ell(c, dx, HZ - 34 * s, 13 * s, 15 * s, q);
    c.fillRect(dx - 13 * s, HZ - 34 * s, 26 * s, 12 * s);
    c.fillRect(dx - 2.4 * s, HZ - 58 * s, 4.8 * s, 12 * s);
    c.fillRect(dx - 0.6 * s, HZ - 65 * s, 1.2 * s, 10 * s);
  }
  function near(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const r = K.rng(1859);
    const gold = E.dark ? '#ffd98a' : '#f0d08a';
    // Parliament and the clock tower
    const z = Math.min(s, w / 380);
    const px = w * (w < 480 ? 0.02 : 0.05);
    const L = Math.min(w * 0.3, 210 * z);
    if (E.dark) c.drawImage(K.glow('#ffc46a', 128), px - 20 * z, HZ - 90 * z, L + 60 * z, 120 * z);
    c.fillStyle = K.lin(c, HZ - 34 * z, HZ, [[0, a('#e8cc94')], [1, a('#b8945e')]]);
    c.fillRect(px - 30 * z, HZ - 31 * z, L + 30 * z, 34 * z);
    for (let x = px - 28 * z; x < px + L; x += 6 * z) { c.fillStyle = a('#caa468'); c.fillRect(x, HZ - 34 * z, 1.6 * z, 34 * z); poly(c, a('#d8b478'), x - 0.6 * z, HZ - 34 * z, x + 0.8 * z, HZ - 40 * z, x + 2.2 * z, HZ - 34 * z); [25, 14].forEach(y => { c.fillStyle = E.dark ? '#ffe08a' : a('#6a5a58'); c.fillRect(x + 2.6 * z, HZ - y * z, 2.2 * z, 7 * z); }); }
    c.fillStyle = a('#d8b478'); c.fillRect(px + 8 * z, HZ - 56 * z, 18 * z, 58 * z); for (let i = 0; i < 4; i++) poly(c, a('#c89c5e'), px + (7 + i * 5.4) * z, HZ - 55 * z, px + (8.8 + i * 5.4) * z, HZ - 65 * z, px + (10.6 + i * 5.4) * z, HZ - 55 * z);
    const tx = px + L + 2 * z;
    c.fillStyle = K.lin(c, HZ - 92 * z, HZ, [[0, a('#f0d49c')], [1, a('#c09a62')]]);
    c.fillRect(tx - 8 * z, HZ - 78 * z, 16 * z, 80 * z);
    for (let i = 0; i < 4; i++) { c.fillStyle = a('#b08a54'); c.fillRect(tx + (-6.4 + i * 3.8) * z, HZ - 72 * z, 1.1 * z, 66 * z); }
    c.fillStyle = a('#e0c088'); c.fillRect(tx - 10 * z, HZ - 98 * z, 20 * z, 21 * z);
    if (E.dark) c.drawImage(K.glow('#fff0b0', 64), tx - 20 * z, HZ - 108 * z, 40 * z, 40 * z);
    K.ell(c, tx, HZ - 87.5 * z, 7.8 * z, 7.8 * z, a('#4a4a5a')); K.ell(c, tx, HZ - 87.5 * z, 6.8 * z, 6.8 * z, E.dark ? '#fff8d8' : a('#ffffff'));
    c.strokeStyle = '#2a2a3a'; c.lineWidth = 1 * z; c.beginPath(); c.moveTo(tx - 2.6 * z, HZ - 91 * z); c.lineTo(tx, HZ - 87.5 * z); c.lineTo(tx + 4.4 * z, HZ - 89 * z); c.stroke();
    poly(c, a('#5a6a72'), tx - 10.6 * z, HZ - 98 * z, tx - 5 * z, HZ - 108 * z, tx + 5 * z, HZ - 108 * z, tx + 10.6 * z, HZ - 98 * z);
    c.fillStyle = a(gold); c.fillRect(tx - 5 * z, HZ - 112 * z, 10 * z, 4 * z); poly(c, a('#5a6a72'), tx - 6 * z, HZ - 112 * z, tx, HZ - 130 * z, tx + 6 * z, HZ - 112 * z); c.fillStyle = a(gold); c.fillRect(tx - 0.5 * z, HZ - 135 * z, z, 7 * z);
    // Tower Bridge
    const bx = w * (w < 480 ? 0.75 : 0.72);
    const k = Math.min(s, w / 420);
    const d = 34 * k;
    if (E.dark) c.drawImage(K.glow('#8ac8ff', 128), bx - 90 * k, HZ - 80 * k, 180 * k, 110 * k);
    c.strokeStyle = a('#5aa8d8'); c.lineWidth = 2.4 * k;
    [-1, 1].forEach(t => { c.beginPath(); c.moveTo(bx + t * (d + 8 * k), HZ - 44 * k); c.quadraticCurveTo(bx + t * (d + 26 * k), HZ - 12 * k, bx + t * (d + 66 * k), HZ - 18 * k); c.stroke(); for (let i = 1; i < 8; i++) { c.fillStyle = a('#a8d4f0'); const u = i / 8; const y = HZ - (44 * (1 - u) ** 2 + 24 * u * (1 - u) + 18 * u * u) * k; c.fillRect(bx + t * (d + (8 + 58 * u) * k), y, 0.9 * k, HZ - 11 * k - y); } });
    c.fillStyle = a('#5a94bc'); c.fillRect(bx - d - 110 * k, HZ - 12 * k, d * 2 + 220 * k, 4.4 * k); c.fillStyle = a('#e8f0f4'); c.fillRect(bx - d - 110 * k, HZ - 13 * k, d * 2 + 220 * k, 1.2 * k);
    [44, 50].forEach(y => { c.fillStyle = a(y > 45 ? '#c8dce8' : '#5a9cc8'); c.fillRect(bx - d, HZ - y * k, d * 2, 2.6 * k); }); for (let i = 0; i < 8; i++) { c.fillStyle = a('#8abcdc'); c.fillRect(bx - d + (i * d * 2) / 8, HZ - 50 * k, 1 * k, 7 * k); }
    [-1, 1].forEach(t => {
      const x = bx + t * d;
      c.fillStyle = K.lin(c, HZ - 62 * k, HZ, [[0, a('#e8dcc4')], [1, a('#a8987e')]]); c.fillRect(x - 10 * k, HZ - 58 * k, 20 * k, 62 * k);
      c.fillStyle = a('#8a7a68'); c.fillRect(x - 13 * k, HZ - 5 * k, 26 * k, 9 * k);
      [-10, 7.6].forEach(q => { c.fillStyle = a('#f0e6d0'); c.fillRect(x + q * k, HZ - 63 * k, 2.6 * k, 58 * k); poly(c, a('#5a7284'), x + (q - 0.8) * k, HZ - 63 * k, x + (q + 1.3) * k, HZ - 73 * k, x + (q + 3.4) * k, HZ - 63 * k); });
      poly(c, a('#5a7284'), x - 7.6 * k, HZ - 58 * k, x, HZ - 80 * k, x + 7.6 * k, HZ - 58 * k); c.fillStyle = a('#ffd04a'); c.fillRect(x - 0.5 * k, HZ - 85 * k, k, 6 * k);
      [52, 38, 26].forEach(y => { c.fillStyle = E.dark ? '#ffe08a' : a('#5a6a84'); c.fillRect(x - 4.6 * k, HZ - y * k, 3 * k, 7 * k); c.fillRect(x + 1.6 * k, HZ - y * k, 3 * k, 7 * k); });
    });
    // a red bus on the bridge, planes along the bank
    c.fillStyle = a('#e02a34'); K.rr(c, bx - 9 * k, HZ - 24 * k, 19 * k, 11 * k, 1.6 * k); c.fill(); [22, 17.4].forEach(y => { c.fillStyle = E.dark ? '#ffe8a0' : a('#d8f0ff'); c.fillRect(bx - 7.6 * k, HZ - y * k, 16 * k, 2.4 * k); });
    c.fillStyle = a('#8a8a88'); c.fillRect(-4, HZ - 3 * s, w * 0.36, 8); c.fillRect(w * 0.93, HZ - 4 * s, w, 9); G.bush(c, E, w * 0.3, w * 0.42, 6, 8 * s, ['#5a8a50', '#7aa85a', '#48784a'], r); G.bush(c, E, w * 0.95, w + 20, 4, 11 * s, ['#5a8a50', '#7aa85a'], r);
    // two swans
    [[0.47, 14, 1], [0.52, 19, -0.8]].forEach(([u, y, f]) => { const x = w * u; blob(c, a('#ffffff'), x - 6 * f * s, HZ + (y - 1) * s, x + 1 * f * s, HZ + (y - 5) * s, x + 8 * f * s, HZ + (y - 5) * s, x + 4 * f * s, HZ + (y + 1.6) * s); c.strokeStyle = a('#ffffff'); c.lineWidth = 1.8 * s; c.beginPath(); c.moveTo(x - 4 * f * s, HZ + (y - 1) * s); c.quadraticCurveTo(x - 9 * f * s, HZ + (y - 5) * s, x - 6 * f * s, HZ + (y - 10) * s); c.stroke(); c.fillStyle = a('#ff8a2a'); c.fillRect(x - 9 * f * s, HZ + (y - 10.6) * s, 3 * f * s, 1.4 * s); });
  }
  function front(c, E) {
    const barge = q => (x, y, z) => G.boat(c, E, x, y, z, '#2a3a5a', '#ffd04a', (g, a) => { g.fillStyle = a('#f4f0e4'); g.fillRect(-24, -15, 46, 16); g.fillStyle = a(q); g.fillRect(-26, -18, 50, 4); for (let i = 0; i < 5; i++) { g.fillStyle = E.dark ? '#ffe08a' : a('#6a9ac0'); g.fillRect(-21 + i * 9, -11, 6, 6); } g.fillStyle = a('#2a2a34'); g.fillRect(12, -28, 5, 11); G.lampAt(g, E, 0, -8, 34); });
    G.fleet(E, [[0.56, 50, 0.82, 0, barge('#c82a34')], [0.88, 29, 0.46, 0, barge('#2a8a5a')], [0.22, 78, 1, 1000, barge('#3a6ac8')]]);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { line, fish, flat, bars, spots, runs, both, spirit } = W.brush.kinds(h);
    const { grad, rad, shade, within, put, gem, bloom, leaf, heartTail, sideFin, paddle, toon, real, trace } = B;
    const { rgba, at, off, flesh, shine, scales, fan, veil, ridge, dot, lamp, sparks, through, face, FX } = h;
    const P = B.poly;
    const blob = B.blob;
    const crown = (c, x, y, s, a = 0) => put(c, x, y, a, s, () => { dot(c, 0, -0.045, 0.085, 0.05, '#a81a3a'); P(c, '#ffc83a', -0.1, 0, -0.11, -0.08, -0.06, -0.045, -0.035, -0.1, 0, -0.05, 0.035, -0.1, 0.06, -0.045, 0.11, -0.08, 0.1, 0); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-0.105, -0.012, 0.21, 0.032, 0.014); c.fill(); [-0.07, 0, 0.07].forEach(d => dot(c, d, 0.004, 0.006, 0.008, '#2a2a34')); gem(c, 0, -0.055, 0.016, '#3a8af0'); dot(c, 0, -0.105, 0.014, 0.014, '#ffe88a'); });
    const box = (c, x, y, w, l, r, q) => { c.fillStyle = q; c.beginPath(); c.roundRect(x, y, w, l, r); c.fill(); };
    return {
      // ---- the river
      lddace: fish('carp', { h: 0.1, dor: [[0.46, 0.58, 0.085, 0.5, 8]], sa: 0.45, rows: 9 }),
      ldroach: fish('barb', { h: 0.14, dor: [[0.44, 0.58, 0.11, 0.5, 9]], eye: [0.13, 0.22, 0.026, '#ff5a3a'], sa: 0.5 }),
      ldsmelt: fish('herring', { h: 0.075, sc: 0, marks: M => M.run('rgba(255,255,255,.9)', 0.022, 0.15, 0.24, 1), dor: [[0.46, 0.58, 0.07, 0.5, 7], [0.8, 0.84, 0.03, 0.9, 3]] }),
      ldbleak: fish('herring', { h: 0.085, sa: 0.6, rows: 7, marks: M => M.run('#8ae0c8', 0.03, 0.75, 0.24, 1) }),
      ldgudgeon: fish('goby', { p: 'long', h: 0.09, tail: ['fork', 0.15, 0.12], dor: [[0.38, 0.52, 0.09, 0.5, 8]], anal: [[0.66, 0.76, 0.06, 0.6, 6]], sa: 0.4, eye: [0.13, 0.45, 0.024], marks: bars(8, 0.28, 0.95, 0.022, 'rgba(50,40,30,.5)', 0.3, -0.1), over: c => [0, 1].forEach(i => line(c, '#c8a878', 0.01, -0.36 + i * 0.015, 0.035, -0.37 + i * 0.03, 0.09, -0.33 + i * 0.03, 0.11)) }),
      ldflounder: flat({ dots: ['#ff9a4a', 'rgba(60,44,30,.6)'] }),
      ldgai: fish('goby', { p: 'oval', h: 0.095, x: [-0.36, 0.28], tail: ['cut', 0.12, 0.09], dor: [[0.66, 0.9, 0.09, 0.6, 9]], anal: [[0.68, 0.9, 0.07, 0.6, 7]], sc: 0, eye: [0.15, 0.35, 0.032, '#5ae0ff'], marks: both(M => M.bar(0.1, 0.24, 'rgba(255,60,50,.75)', -0.15, -1), bars(8, 0.34, 0.92, 0.014, 'rgba(40,70,60,.35)', 0.8, -0.3)), over: (c, M) => [0.34, 0.46, 0.58].forEach((t, i) => { const [x, y] = M.T(t, 0.9); P(c, '#c8e8d8', x - 0.012, y + 0.01, x + 0.03, y - 0.075 + i * 0.012, x + 0.02, y + 0.01); }) }),
      // ---- uncommon
      ldbarbel: fish('carp', { h: 0.115, p: 'cat', dor: [[0.4, 0.56, 0.12, 0.5, 9]], sa: 0.55, rows: 9, tail: ['fork', 0.18, 0.15, '#e88a4a', '#ffd0a0'], over: c => [0, 1].forEach(i => line(c, '#e8b888', 0.014, -0.4 + i * 0.035, 0.05, -0.43 + i * 0.05, 0.1, -0.37 + i * 0.05, 0.13)) }),
      ldtea: (c, sp) => {
        heartTail(c, 0.31, 0.08, 1.0, '#ff8aa8', '#ffe8f0'); c.strokeStyle = '#c8d4e8'; c.lineWidth = 0.05; c.beginPath(); c.arc(0.27, 0.06, 0.085, -1.4, 1.5); c.stroke(); c.strokeStyle = '#ffffff'; c.lineWidth = 0.034; c.stroke();
        dot(c, -0.02, 0.27, 0.32, 0.045, '#b8c4dc'); dot(c, -0.02, 0.26, 0.31, 0.037, '#ffffff'); [0, 1, 2].forEach(i => veil(c, -0.12 + i * 0.1, -0.15, -1.65 + i * 0.1, 0.17, 0.018, '#ffffff', { ph: i * 2, a: 0.65, end: 0, lines: 0, amp: 0.26 }));
        const b = () => trace(c, [-0.29, -0.11, -0.12, -0.075, 0.1, -0.075, 0.27, -0.11, 0.24, 0.08, 0.12, 0.235, -0.14, 0.235, -0.26, 0.08]); b(); c.fillStyle = grad(c, -0.3, 0, 0.3, 0, '#ffffff', '#f4f8ff', '#c8d4ec'); c.fill(); dot(c, -0.01, -0.11, 0.28, 0.066, '#dce4f4'); dot(c, -0.01, -0.108, 0.255, 0.052, '#a8622a'); dot(c, -0.04, -0.115, 0.17, 0.028, '#d08a4a');
        [[0.14, 0.05], [0.07, 0.17], [-0.23, 0.1]].forEach(([x, y], i) => { bloom(c, x, y, 0.036, '#ff8aa8', '#ffe06a'); leaf(c, x + 0.03, y + 0.015, 0.5, 0.05, 0.014, '#5ab86a', '#b8f0a0'); }); line(c, '#ffc83a', 0.012, -0.285, -0.075, -0.01, -0.01, 0.262, -0.075); face(c, 'happy', -0.07, 0.07, 1); box(c, 0.06, -0.16, 0.16, 0.05, 0.02, '#c8823a'); box(c, 0.065, -0.158, 0.15, 0.036, 0.016, '#f0b86a'); [0.09, 0.13, 0.17].forEach(x => dot(c, x, -0.14, 0.006, 0.006, '#a8642a'));
      },
      ldchips: (c, sp) => {
        // paper cone, chips and a wedge of lemon
        for (let i = 0; i < 9; i++) put(c, -0.18 + i * 0.045, -0.1, -0.3 + i * 0.08, 1, () => { box(c, -0.025, -0.2 + (i % 3) * 0.035, 0.05, 0.24, 0.008, i % 2 ? '#ffc84a' : '#ffe08a'); }); heartTail(c, 0.24, 0.1, 1.05, '#5a9ae0', '#d8f0ff');
        blob(c, grad(c, 0, -0.18, 0, 0.0, '#ffc86a', '#d8862a'), 0.0, -0.05, 0.06, -0.19, 0.17, -0.2, 0.26, -0.27, 0.27, -0.15, 0.22, -0.04); for (let i = 0; i < 6; i++) dot(c, 0.07 + (i % 3) * 0.055, -0.14 + Math.floor(i / 3) * 0.05, 0.014, 0.01, '#ffe4a0'); P(c, '#e8e0cc', -0.29, -0.09, 0.27, -0.09, 0.17, 0.28, -0.17, 0.28); P(c, '#fffaf0', -0.28, -0.085, 0.24, -0.085, 0.15, 0.27, -0.165, 0.27); for (let i = 0; i < 6; i++) line(c, 'rgba(120,130,150,.35)', 0.008, -0.25 + i * 0.014, -0.05 + i * 0.055, 0.0, -0.05 + i * 0.055, 0.23 - i * 0.018, -0.05 + i * 0.055);
        dot(c, -0.26, -0.13, 0.07, 0.066, '#ffd83a'); dot(c, -0.26, -0.13, 0.054, 0.05, '#fff6b0'); for (let k = 0; k < 6; k++) line(c, '#ffd83a', 0.008, -0.26, -0.13, -0.26 + Math.cos(k * 1.047) * 0.05, -0.13 + Math.sin(k * 1.047) * 0.048); face(c, 'happy', -0.04, 0.06, 0.95); sideFin(c, 0.09, 0.1, '#5a9ae0', '#d8f0ff', 1.1);
      },
      ldo: (c, sp) => {
        // an umbrella that never closes
        line(c, '#5a3a24', 0.024, -0.02, -0.1, -0.02, 0.1, -0.02, 0.25); c.strokeStyle = '#5a3a24'; c.lineWidth = 0.026; c.beginPath(); c.arc(0.03, 0.26, 0.05, 0, 3.14); c.stroke(); heartTail(c, 0.33, -0.02, 0.95, sp.fin, sp.tip);
        const b = () => { c.beginPath(); c.moveTo(-0.4, 0.04); c.bezierCurveTo(-0.36, -0.2, -0.18, -0.3, -0.02, -0.3); c.bezierCurveTo(0.16, -0.3, 0.33, -0.2, 0.37, 0.04); for (let i = 0; i < 4; i++) c.quadraticCurveTo(0.27 - i * 0.193, -0.05, 0.177 - i * 0.193, 0.04); c.closePath(); }; b(); c.fillStyle = grad(c, 0, -0.3, 0, 0.05, shade(sp.body, 1.2), sp.body, sp.top); c.fill();
        within(c, b, () => { [-0.21, -0.02, 0.17].forEach(x => { c.strokeStyle = rgba(sp.top, 0.7); c.lineWidth = 0.012; c.beginPath(); c.moveTo(-0.02, -0.3); c.quadraticCurveTo(x * 1.1, -0.18, x, 0.05); c.stroke(); }); dot(c, -0.2, -0.2, 0.1, 0.03, 'rgba(255,255,255,.35)'); }); line(c, '#ffd04a', 0.018, -0.02, -0.3, -0.02, -0.35); face(c, 'smile', -0.1, -0.1, 1.05, '#2a5ac8');
        [[-0.46, -0.16], [-0.38, -0.28], [0.3, -0.28], [0.42, 0.2], [-0.3, 0.2], [0.2, 0.18]].forEach(([x, y]) => blob(c, '#8ad8ff', x, y - 0.04, x + 0.018, y + 0.008, x, y + 0.026, x - 0.018, y + 0.008));
      },
      ldlinh: toon({ shape: 'square' }, {
        kind: 'none', under: c => heartTail(c, 0.25, 0.05, 1.1, '#2a3a6a', '#a8c0f0'),
        skin(c) { P(c, '#e02a3a', -0.4, 0.04, 0.4, 0.04, 0.4, 0.4, -0.4, 0.4); P(c, '#ffd8bc', -0.4, -0.12, 0.4, -0.12, 0.4, 0.07, -0.4, 0.07); P(c, '#ffffff', -0.4, 0.19, 0.4, 0.19, 0.4, 0.22, -0.4, 0.22); [0.1, 0.145].forEach(y => dot(c, -0.08, y, 0.016, 0.016, '#ffd84a')); line(c, '#1c1c28', 0.03, -0.3, 0.235, 0, 0.245, 0.3, 0.235); dot(c, -0.08, 0.238, 0.028, 0.02, '#ffd84a'); },
        over(c) { blob(c, '#14141e', -0.3, -0.07, -0.31, -0.24, -0.2, -0.36, 0.0, -0.385, 0.2, -0.36, 0.3, -0.24, 0.29, -0.07, 0.0, -0.11); for (let i = 0; i < 22; i++) { const x = -0.26 + ((i * 0.618) % 1) * 0.52; const y = -0.33 + (i / 22) * 0.2; line(c, 'rgba(130,130,160,.5)', 0.009, x, y, x + 0.012, y + 0.022, x + 0.008, y + 0.04); } face(c, 'smile', -0.08, -0.03, 0.95, '#3a6ad8'); line(c, '#ffd84a', 0.012, -0.265, -0.06, -0.24, 0.075, -0.08, 0.09); sideFin(c, 0.13, 0.13, '#e02a3a', '#ffb0a8', 1.2); },
      }),
      ldzebra: fish('goby', { h: 0.12, p: 'long', tail: ['fork', 0.16, 0.14, '#ff6a3a', '#ffc0a0'], dor: [[0.25, 0.52, 0.14, 0.3, 12, '#4a6a3a', '#a8c88a'], [0.55, 0.72, 0.09, 0.6, 9, '#4a6a3a', '#a8c88a']], anal: [[0.64, 0.78, 0.08, 0.6, 7, '#ff6a3a', '#ffc0a0']], pel: [0.34, 0.1, '#ff6a3a', '#ffc0a0'], marks: bars(6, 0.28, 0.9, 0.028, 'rgba(30,50,24,.65)', 1, -0.5) }),
      // ---- rare
      ldpike: fish('needle', { p: [[0, 0.18], [0.08, 0.36], [0.2, 0.68], [0.32, 1], [0.66, 0.92], [0.86, 0.45], [1, 0.32]], h: 0.095, x: [-0.52, 0.34], tail: ['fork', 0.17, 0.15], dor: [[0.72, 0.9, 0.11, 0.6, 11]], anal: [[0.74, 0.9, 0.1, 0.6, 10]], pel: [0.56, 0.08], pec: [0.27, -0.6, 0.1], eye: [0.17, 0.62, 0.022, '#ffe04a'], gill: 0.25, mouth: [0.13, 0.015], sa: 0.2, sc: '#3a5a34', marks: spots(30, 0.022, 'rgba(232,240,150,.8)', 0.85, -0.6) }),
      ldbus: (c, sp) => {
        heartTail(c, 0.33, 0.06, 1.0, '#ffd84a', '#fff4b0'); box(c, -0.38, -0.27, 0.73, 0.5, 0.075, '#a8141e'); box(c, -0.37, -0.262, 0.71, 0.48, 0.07, grad(c, 0, -0.26, 0, 0.22, '#ff5a5a', '#e8283a', '#c81a2a')); box(c, -0.37, -0.035, 0.71, 0.03, 0.005, '#ffffff');
        [-0.33, -0.17, -0.01, 0.15].forEach((x, i) => { box(c, x, -0.215, 0.14, 0.13, 0.024, '#7a1420'); box(c, x + 0.008, -0.207, 0.124, 0.114, 0.02, grad(c, 0, -0.2, 0, -0.09, '#e8fbff', '#8ad0f4')); P(c, 'rgba(255,255,255,.6)', x + 0.025, -0.2, x + 0.06, -0.2, x + 0.025, -0.13); }); [[0.05, '#8a4a2a'], [0.21, '#ffc84a']].forEach(([x, q]) => { dot(c, x, -0.13, 0.03, 0.032, q); dot(c, x, -0.12, 0.022, 0.022, '#ffd8bc'); });
        box(c, 0.05, 0.025, 0.24, 0.1, 0.02, '#8ad0f4'); line(c, '#e8283a', 0.014, 0.17, 0.02, 0.17, 0.13); [-0.22, 0.2].forEach(x => { dot(c, x, 0.23, 0.075, 0.072, '#1c1c28'); dot(c, x, 0.23, 0.038, 0.036, '#c8d0dc'); }); face(c, 'happy', -0.2, 0.065, 0.95); dot(c, -0.355, 0.13, 0.02, 0.026, '#ffe88a'); sideFin(c, 0.02, 0.15, '#ffd84a', '#fff4b0', 1.1);
      },
      ldphone: (c, sp) => {
        heartTail(c, 0.19, 0.1, 1.15, '#ffd84a', '#fff4b0'); box(c, -0.22, -0.3, 0.42, 0.6, 0.03, '#a8141e'); box(c, -0.21, -0.29, 0.4, 0.58, 0.028, grad(c, -0.2, 0, 0.2, 0, '#ff5a5a', '#e8283a', '#c01a28')); blob(c, '#e8283a', -0.21, -0.28, -0.1, -0.345, 0.08, -0.345, 0.19, -0.28); dot(c, -0.01, -0.32, 0.035, 0.018, '#ffd84a'); box(c, -0.18, -0.275, 0.34, 0.05, 0.01, '#fff8e8'); for (let i = 0; i < 6; i++) line(c, '#3a3a4a', 0.009, -0.13 + i * 0.045, -0.26, -0.13 + i * 0.045, -0.24);
        for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) { box(c, -0.17 + i * 0.112, -0.205 + j * 0.09, 0.1, 0.078, 0.01, grad(c, 0, -0.2, 0, 0.25, '#f0fbff', '#9ad8f4')); } box(c, -0.17, -0.02, 0.325, 0.165, 0.03, '#f4fcff'); face(c, 'smile', -0.02, 0.045, 0.98, '#c82a3a'); [[-0.36, -0.2, 0.09], [-0.42, -0.24, 0.15]].forEach(([, , r]) => { c.strokeStyle = 'rgba(255,240,170,.85)'; c.lineWidth = 0.013; c.beginPath(); c.arc(-0.22, -0.24, r + 0.03, 3.3, 4.5); c.stroke(); }); sideFin(c, 0.09, 0.16, '#ffd84a', '#fff4b0', 1.2);
      },
      ldsuong: (c, sp) => { real(c, sp, { p: 'eel', h: 0.062, x: [-0.46, 0.46], wave: 0.09, dor: [[0.24, 0.99, 0.05, 0.6, 30]], anal: [[0.45, 0.99, 0.04, 0.6, 22]], pec: [0.17, -0.2, 0.08], eye: [0.085, 0.35, 0.019, '#ffe08a'], sc: 0, gill: 0.16, marks: M => { for (let i = 0; i < 12; i++) M.bar(0.24 + i * 0.064, 0.012, 'rgba(230,240,255,.45)'); } }); lamp(c, -0.36, -0.2, 0.2, '#ffd87a'); line(c, '#2a2a38', 0.02, -0.36, 0.0, -0.36, -0.14); P(c, '#2a2a38', -0.41, -0.26, -0.31, -0.26, -0.33, -0.14, -0.39, -0.14); P(c, '#ffe88a', -0.4, -0.245, -0.32, -0.245, -0.335, -0.155, -0.385, -0.155); P(c, '#2a2a38', -0.42, -0.255, -0.36, -0.31, -0.3, -0.255); W.brush.kinds(h).cloud(c, 0.1, 0.24, 1.1, 'rgba(255,255,255,.75)', 'rgba(190,206,226,.6)'); W.brush.kinds(h).cloud(c, 0.42, -0.2, 0.8, 'rgba(255,255,255,.7)', 'rgba(190,206,226,.6)'); },
      ldvien: (c, sp) => {
        // a ruff of roses round a Tudor fish
        for (let i = 0; i < 5; i++) leaf(c, 0.18, 0, -0.75 + i * 0.375, 0.32, 0.06, i % 2 ? '#c81a3a' : '#ffffff', i % 2 ? '#ff8a9a' : '#ffe0e8'); real(c, sp, { p: 'oval', h: 0.155, x: [-0.4, 0.22], sc: 0, dor: [[0.36, 0.86, 0.1, 0.5, 12]], anal: [[0.6, 0.86, 0.08, 0.6, 7]], eye: [0.13, 0.28, 0.026, '#ffd84a'], marks: M => { for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const [x, y] = M.T(0.36 + i * 0.075, 0.75 - j * 0.48 + (i % 2) * 0.2); P(M.c, 'rgba(255,216,90,.85)', x, y - 0.024, x + 0.02, y, x, y + 0.024, x - 0.02, y); } } });
        for (let i = 0; i < 12; i++) { const a = i * 0.524; dot(c, -0.23 + Math.cos(a) * 0.05, Math.sin(a) * 0.155, 0.036, 0.036, i % 2 ? '#ffffff' : '#e4ecf8'); } bloom(c, -0.02, -0.14, 0.085, '#e02a4a', '#ffffff'); bloom(c, -0.02, -0.14, 0.046, '#ffffff', '#ffd04a'); crown(c, -0.29, -0.12, 0.55, -0.25);
      },
      // ---- epic
      ldcorgi: (c, sp) => {
        const S = through([[-0.1, 0.07, 0.13], [0.06, 0.09, 0.15], [0.2, 0.05, 0.11], [0.32, -0.02, 0.05]], 60); heartTail(c, 0.31, -0.02, 1.15, sp.body, '#fff4e0'); flesh(c, S, sp); blob(c, '#ffffff', -0.16, 0.03, -0.02, 0.03, 0.03, 0.14, -0.05, 0.235, -0.16, 0.2);
        [[-0.37, -0.32], [-0.13, 0.32]].forEach(([x, a]) => put(c, x, -0.14, a, 1, () => { blob(c, sp.top, -0.08, 0.06, -0.045, -0.14, 0.0, -0.19, 0.045, -0.14, 0.08, 0.06); blob(c, '#ffc8b0', -0.042, 0.04, -0.024, -0.1, 0.0, -0.135, 0.024, -0.1, 0.042, 0.04); })); dot(c, -0.25, -0.01, 0.19, 0.17, sp.top); dot(c, -0.255, -0.014, 0.18, 0.16, rad(c, -0.31, -0.09, 0.28, shade(sp.body, 1.3), sp.body, sp.top)); blob(c, '#ffffff', -0.285, -0.17, -0.245, -0.17, -0.21, 0.0, -0.13, 0.09, -0.19, 0.145, -0.33, 0.145, -0.4, 0.07, -0.31, 0.0);
        face(c, 'smile', -0.265, -0.02, 1.1, '#7a4a1a'); dot(c, -0.265, 0.035, 0.03, 0.021, '#2a1a1a'); dot(c, -0.272, 0.028, 0.009, 0.006, '#ffffff'); blob(c, '#ff8a9a', -0.285, 0.085, -0.245, 0.085, -0.25, 0.13, -0.28, 0.13); line(c, '#2a4ac8', 0.034, -0.36, 0.125, -0.25, 0.185, -0.13, 0.125); dot(c, -0.25, 0.185, 0.032, 0.032, '#ffd84a'); crown(c, -0.25, -0.17, 0.95); [[-0.02, 0.21, 2.0], [0.12, 0.2, 1.4]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.13, 0.045, sp.body, '#ffffff')); sparks(c, [[-0.52, -0.2, 0.036], [0.4, 0.24, 0.034]], sp.aura);
      },
      ldsalmon: fish('trout', { h: 0.13, tail: ['cut', 0.17, 0.15], marks: both(spots(20, 0.012, '#26364a', 0.95, 0.2), M => M.run('rgba(255,150,170,.55)', 0.05, 0.05, 0.26, 1)), over: c => { line(c, '#5a6a80', 0.012, -0.42, 0.055, -0.45, 0.03, -0.44, 0.0); sparks(c, [[-0.4, -0.2, 0.034], [0.4, 0.22, 0.034]], '#ffffff'); FX.bubbles(c); } }),
      ldhaicau: (c, sp) => {
        const S = through([[-0.26, 0.02, 0.13], [-0.1, 0.09, 0.165], [0.1, 0.09, 0.14], [0.28, 0.02, 0.075], [0.4, -0.05, 0.036]], 80); const e = S[79]; [-0.75, 0.25].forEach(a => paddle(c, e.x - 0.02, e.y, a, 0.19, 0.11, sp.top, sp.fin)); flesh(c, S, sp); for (let i = 0; i < 20; i++) { const [x, y] = off(at(S, 0.2 + ((i * 0.618) % 1) * 0.72), 0.85 - (i / 20) * 1.1); dot(c, x, y, 0.022 + (i % 3) * 0.006, 0.014, rgba(shade(sp.top, 0.7), 0.5)); }
        dot(c, -0.28, -0.04, 0.165, 0.155, rad(c, -0.34, -0.1, 0.26, shade(sp.body, 1.25), sp.body, sp.top)); [-0.325, -0.255].forEach(x => dot(c, x - 0.02, 0.045, 0.056, 0.045, '#f4f4f0')); dot(c, -0.31, 0.01, 0.03, 0.02, '#1c1c28'); [-0.375, -0.225].forEach(x => { dot(c, x, -0.05, 0.04, 0.046, '#141420'); dot(c, x - 0.012, -0.066, 0.015, 0.016, '#ffffff'); dot(c, x + 0.012, -0.036, 0.007, 0.007, '#ffffff'); }); [-0.42, -0.18].forEach(x => dot(c, x, 0.02, 0.028, 0.017, 'rgba(255,110,140,.55)')); line(c, '#3a3a48', 0.01, -0.34, 0.065, -0.31, 0.085, -0.28, 0.065); [-1, 1].forEach(d => [0, 0.022].forEach(k => line(c, '#ffffff', 0.006, -0.31 + d * 0.06, 0.045 + k, -0.31 + d * 0.13, 0.04 + k, -0.31 + d * 0.19, 0.055 + k * 2)));
        blob(c, '#1c1c28', -0.42, -0.165, -0.28, -0.2, -0.13, -0.165, -0.28, -0.14); box(c, -0.36, -0.34, 0.16, 0.17, 0.02, '#1c1c28'); box(c, -0.36, -0.215, 0.16, 0.035, 0.005, '#c82a3a'); paddle(c, -0.08, 0.2, 1.9, 0.18, 0.11, sp.top, sp.fin); line(c, '#e02a3a', 0.036, -0.4, 0.09, -0.27, 0.16, -0.13, 0.08); FX.bubbles(c);
      },
      ldtaxi: (c, sp) => {
        lamp(c, -0.4, 0.06, 0.22, '#ffe08a'); heartTail(c, 0.36, 0.05, 1, '#3a4a6a', '#a8c0e8'); blob(c, '#0c0c14', -0.41, 0.12, -0.41, 0.0, -0.3, -0.06, -0.2, -0.08, -0.13, -0.24, 0.02, -0.28, 0.2, -0.25, 0.28, -0.08, 0.38, -0.02, 0.38, 0.13, 0.2, 0.19, -0.25, 0.19); blob(c, grad(c, 0, -0.26, 0, 0.18, '#5a647c', '#2a2e40', '#181a28'), -0.395, 0.11, -0.395, 0.01, -0.29, -0.045, -0.19, -0.065, -0.12, -0.225, 0.02, -0.265, 0.19, -0.235, 0.265, -0.07, 0.365, -0.01, 0.365, 0.12, 0.2, 0.175, -0.25, 0.175);
        P(c, '#a8e4ff', -0.13, -0.075, -0.075, -0.21, 0.035, -0.23, 0.035, -0.075); P(c, '#a8e4ff', 0.06, -0.23, 0.17, -0.205, 0.225, -0.075, 0.06, -0.075); P(c, 'rgba(255,255,255,.55)', -0.08, -0.09, -0.04, -0.2, -0.01, -0.2, -0.05, -0.09); box(c, -0.05, -0.335, 0.17, 0.066, 0.02, '#ffb02a'); box(c, -0.04, -0.328, 0.15, 0.05, 0.016, '#fff0a0'); [-0.01, 0.025, 0.06, 0.09].forEach(x => line(c, '#4a3a1a', 0.01, x, -0.318, x, -0.29)); [-0.22, 0.21].forEach(x => { dot(c, x, 0.19, 0.085, 0.082, '#0c0c14'); dot(c, x, 0.19, 0.05, 0.048, '#dce4f0'); dot(c, x, 0.19, 0.02, 0.02, '#8a94a8'); });
        dot(c, -0.385, 0.05, 0.026, 0.032, '#fff4b0'); [-0.285, -0.13].forEach(x => { dot(c, x, 0.025, 0.042, 0.048, '#ffffff'); dot(c, x - 0.004, 0.028, 0.03, 0.037, '#1c1428'); dot(c, x - 0.014, 0.014, 0.011, 0.012, '#ffffff'); }); [-0.335, -0.075].forEach(x => dot(c, x, 0.075, 0.027, 0.016, '#ff7a9a')); line(c, '#ffffff', 0.013, -0.24, 0.085, -0.208, 0.108, -0.175, 0.085); sideFin(c, 0.03, 0.06, '#5a6a94', '#b8d0f8', 1.2); sparks(c, [[-0.5, -0.24, 0.034], [0.44, -0.22, 0.034]], sp.aura);
      },
      // ---- legends
      ldbigben: (c, sp) => {
        lamp(c, 0, 0, 0.58, '#ffe08a'); for (let i = 0; i < 6; i++) veil(c, 0.2, -0.05 + i * 0.02, -0.75 + i * 0.3, 0.4 - Math.abs(i - 2.5) * 0.03, 0.055, i % 2 ? '#c89a4a' : '#ffd88a', { ph: i, tip: '#fff8d8', a: 1, end: 0.3, lines: 3, amp: 0.09 }); box(c, -0.27, -0.2, 0.52, 0.46, 0.05, '#8a6a34'); box(c, -0.26, -0.19, 0.5, 0.44, 0.045, grad(c, 0, -0.2, 0, 0.25, '#ffe8b0', '#e0ba74', '#b88a48')); for (let i = 0; i < 9; i++) line(c, 'rgba(120,84,34,.4)', 0.009, -0.24 + i * 0.058, -0.18, -0.24 + i * 0.058, 0.24);
        P(c, '#4a5a66', -0.29, -0.19, -0.2, -0.29, 0.18, -0.29, 0.27, -0.19); box(c, -0.14, -0.315, 0.26, 0.03, 0.005, '#ffd04a'); P(c, '#4a5a66', -0.12, -0.31, -0.01, -0.385, 0.1, -0.31); [[-0.26, -0.2], [0.24, -0.2]].forEach(([x, y]) => P(c, '#ffd04a', x - 0.022, y, x, y - 0.1, x + 0.022, y)); for (let i = 0; i < 5; i++) dot(c, -0.17 + i * 0.08, -0.215, 0.012, 0.016, '#ffd04a');
        dot(c, -0.01, 0.03, 0.2, 0.198, '#5a4424'); dot(c, -0.01, 0.03, 0.186, 0.184, '#ffd04a'); dot(c, -0.01, 0.03, 0.17, 0.168, rad(c, -0.06, -0.03, 0.25, '#ffffff', '#fffbe8', '#f0e4c0')); for (let i = 0; i < 12; i++) { const a = i * 0.524; line(c, '#3a3a5a', i % 3 ? 0.009 : 0.017, -0.01 + Math.cos(a) * 0.142, 0.03 + Math.sin(a) * 0.14, -0.01 + Math.cos(a) * 0.162, 0.03 + Math.sin(a) * 0.16); } face(c, 'smile', -0.02, 0.05, 1.1, '#3a5ac8'); line(c, '#2a2a4a', 0.02, -0.01, 0.0, -0.06, -0.06); line(c, '#2a2a4a', 0.015, -0.01, 0.0, 0.07, -0.085); dot(c, -0.01, 0.0, 0.018, 0.018, '#ffd04a'); [[-0.36, 0.1, 2.7], [-0.34, -0.02, 3.4]].forEach(([x, y, a]) => leaf(c, x + 0.09, y, a, 0.13, 0.04, '#e0ba74', '#fff4d0')); sparks(c, [[-0.5, -0.24, 0.038], [0.4, -0.28, 0.036], [0.5, 0.27, 0.034]], sp.aura);
      },
      ldsutu: (c, sp) => {
        // a bronze lion from the square
        lamp(c, 0, 0, 0.58, '#ffd08a'); const S = through([[-0.14, 0.06, 0.13], [0.02, 0.09, 0.155], [0.18, 0.05, 0.115], [0.32, -0.04, 0.06], [0.42, -0.12, 0.032]], 80); const e = S[79]; fan(c, e.x, e.y, -1.5, 0.45, 0.24, '#3a7ac8', { n: 8, tip: '#b8f0ff', ta: 1, notch: 0.22, root: 0.04 }); flesh(c, S, sp); scales(c, S, sp.scales, { t0: 0.42, t1: 0.97, rows: 7, a: 0.65, lit: 0.8, fill: '#ffe0a0' });
        for (let j = 0; j < 2; j++) for (let i = 0; i < 15; i++) { const a = i * 0.419 + j * 0.2; const l = j ? 0.13 : 0.19; leaf(c, -0.24 + Math.cos(a) * 0.12, -0.02 + Math.sin(a) * 0.11, a, l, 0.05, j ? '#d8862a' : '#a85a1a', j ? '#ffd07a' : '#e8a04a'); } dot(c, -0.255, -0.01, 0.165, 0.155, sp.top); dot(c, -0.26, -0.014, 0.155, 0.145, rad(c, -0.31, -0.07, 0.25, shade(sp.body, 1.35), sp.body, sp.top)); dot(c, -0.28, 0.055, 0.085, 0.058, '#fff4dc'); face(c, 'cat', -0.28, -0.015, 1.05, '#3a7ac8'); dot(c, -0.28, 0.026, 0.026, 0.017, '#7a3a24'); [-1, 1].forEach(d => line(c, '#8a4a1a', 0.016, -0.28 + d * 0.05, -0.085, -0.28 + d * 0.095, -0.1, -0.28 + d * 0.135, -0.075));
        crown(c, -0.24, -0.15, 1.05); [[-0.05, 0.2, 2.0], [0.1, 0.2, 1.3]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.16, 0.05, '#3a7ac8', '#b8f0ff')); sparks(c, [[-0.56, 0.2, 0.036], [0.14, -0.2, 0.034], [0.52, 0.18, 0.036]], sp.aura);
      },
      ldqua: (c, sp) => {
        // the raven who keeps the Tower standing
        lamp(c, 0, 0, 0.56, '#a890ff'); const wing = (r, q, tip) => { for (let i = 8; i >= 0; i--) leaf(c, 0.02 + i * 0.02, 0.02 + i * 0.008, -2.05 + i * 0.21 + r, 0.38 - Math.abs(i - 2) * 0.02, 0.046, i % 2 ? q : shade(q, 1.2), tip); }; wing(0.4, '#1c1a34', '#5a4a9a'); const S = through([[-0.18, 0.04, 0.09], [-0.04, 0.1, 0.13], [0.13, 0.1, 0.1], [0.28, 0.03, 0.055], [0.38, -0.04, 0.03]], 80); const e = S[79]; for (let i = 0; i < 6; i++) veil(c, e.x - 0.02, e.y, -0.95 + i * 0.3, 0.32, 0.05, i % 2 ? '#2a2650' : '#5a4aa8', { ph: i, tip: '#b8a8ff', a: 1, end: 0.35, lines: 2, amp: 0.09 }); flesh(c, S, sp); scales(c, S, '#6a5ac0', { t0: 0.25, t1: 0.97, rows: 7, a: 0.55, lit: 0.7 }); wing(-0.05, '#2a2848', '#8a7ae0');
        dot(c, -0.26, -0.06, 0.135, 0.125, rad(c, -0.31, -0.12, 0.21, '#6a6298', sp.body, sp.top)); blob(c, grad(c, -0.52, 0, -0.34, 0, '#3a3a50', '#8a8aa8'), -0.355, -0.105, -0.46, -0.09, -0.53, -0.02, -0.45, -0.015, -0.35, 0.0); line(c, '#1c1a2c', 0.008, -0.36, -0.045, -0.44, -0.045, -0.51, -0.025); dot(c, -0.31, -0.08, 0.04, 0.045, '#ffffff'); dot(c, -0.313, -0.076, 0.029, 0.034, '#141020'); dot(c, -0.313, -0.062, 0.018, 0.014, '#9a7aff'); dot(c, -0.323, -0.09, 0.011, 0.012, '#ffffff'); dot(c, -0.25, -0.015, 0.03, 0.018, 'rgba(255,130,180,.6)'); crown(c, -0.245, -0.165, 0.75, 0.05);
        line(c, '#ffd04a', 0.012, -0.5, 0.0, -0.49, 0.06); c.strokeStyle = '#ffd04a'; c.lineWidth = 0.02; c.beginPath(); c.arc(-0.49, 0.09, 0.034, 0, 7); c.stroke(); line(c, '#ffd04a', 0.02, -0.49, 0.12, -0.49, 0.22); line(c, '#ffd04a', 0.018, -0.49, 0.2, -0.455, 0.2); line(c, '#ffd04a', 0.018, -0.49, 0.165, -0.46, 0.165); sparks(c, [[-0.54, -0.24, 0.036], [0.12, 0.29, 0.034], [0.5, 0.22, 0.036]], sp.aura);
      },
      ldthiennga: (c, sp) => {
        lamp(c, 0, 0, 0.56, '#d8ecff'); const S = through([[-0.16, 0.12, 0.09], [0.0, 0.15, 0.135], [0.18, 0.12, 0.1], [0.32, 0.02, 0.045], [0.38, -0.06, 0.024]], 80); const e = S[79]; [-0.9, -0.45, 0, 0.45].forEach((a, i) => leaf(c, e.x - 0.02, e.y, a - 0.3, 0.24, 0.05, '#c8dcf8', '#ffffff')); flesh(c, S, sp);
        const N = through([[-0.13, 0.12, 0.07], [-0.27, 0.06, 0.046], [-0.25, -0.08, 0.038], [-0.16, -0.18, 0.038], [-0.22, -0.26, 0.044]], 70); flesh(c, N, sp); for (let j = 0; j < 2; j++) for (let i = 7; i >= 0; i--) leaf(c, 0.0 + i * 0.026, 0.1 - i * 0.012 + j * 0.03, -1.95 + i * 0.22 + j * 0.15, (j ? 0.2 : 0.32) - i * 0.012, 0.045, j ? '#ffffff' : '#d0e2fa', '#ffffff'); dot(c, -0.24, -0.255, 0.066, 0.057, '#ffffff'); blob(c, grad(c, -0.4, 0, -0.28, 0, '#ffb04a', '#ff7a2a'), -0.285, -0.27, -0.35, -0.25, -0.4, -0.215, -0.34, -0.215, -0.285, -0.225); dot(c, -0.288, -0.262, 0.018, 0.018, '#1c1c28'); dot(c, -0.25, -0.262, 0.015, 0.017, '#1c1428'); dot(c, -0.254, -0.268, 0.005, 0.006, '#ffffff'); dot(c, -0.225, -0.235, 0.018, 0.011, 'rgba(255,120,150,.55)'); crown(c, -0.225, -0.305, 0.55, 0.05); line(c, '#3a6ad8', 0.022, -0.3, 0.02, -0.26, 0.045, -0.215, 0.02); gem(c, -0.262, 0.045, 0.017, '#ffd84a');
        [[-0.34, 0.26], [0.0, 0.31], [0.34, 0.25]].forEach(([x, y]) => line(c, 'rgba(200,232,255,.9)', 0.012, x - 0.09, y, x, y + 0.018, x + 0.09, y)); sparks(c, [[-0.46, -0.05, 0.036], [0.48, 0.12, 0.036], [0.42, -0.27, 0.034]], sp.aura);
      },
      // ---- the monster: the silver dragon of the Thames
      ldrong: (c, sp) => {
        lamp(c, 0, 0, 0.74, '#a8d0ff'); const S = through([[-0.3, 0.06, 0.11], [-0.18, 0.19, 0.13], [0.02, 0.2, 0.135], [0.18, 0.06, 0.112], [0.32, -0.04, 0.085], [0.47, 0.02, 0.055], [0.58, 0.13, 0.025]], 130); const wing = (x, y, s, q) => put(c, x, y, 0, s, () => { blob(c, shade(q, 0.8), 0, 0.02, 0.0, -0.2, 0.14, -0.33, 0.3, -0.33, 0.34, -0.2, 0.26, -0.16, 0.24, -0.06, 0.15, -0.05, 0.1, 0.04); blob(c, grad(c, 0, -0.32, 0.3, 0, '#ff9a8a', q, shade(q, 0.85)), 0.02, 0.0, 0.025, -0.19, 0.15, -0.305, 0.28, -0.31, 0.31, -0.2, 0.235, -0.175, 0.21, -0.08, 0.13, -0.07, 0.09, 0.01); [[0.29, -0.3], [0.31, -0.2], [0.21, -0.09]].forEach(([u, v]) => line(c, '#ffd8d0', 0.011, 0.03, -0.02, u * 0.4, v * 0.75, u, v)); }); wing(0.12, 0.02, 0.9, '#c8283a');
        ridge(c, S, 0.2, 0.97, u => 0.065 * (1 - u * 0.4), '#e8384a', { rays: 16, tip: '#ffb0a8', ta: 1, cut: 0.35 }); const e = S[129]; P(c, '#e8384a', e.x - 0.02, e.y - 0.02, e.x + 0.09, e.y - 0.07, e.x + 0.12, e.y + 0.06, e.x + 0.01, e.y + 0.08); flesh(c, S, sp); scales(c, S, sp.scales, { t0: 0.12, t1: 0.96, rows: 8, a: 0.55, lit: 0.9 }); shine(c, S, 0.5, 0.1, 0.9); wing(-0.06, 0.06, 1, '#e8384a');
        // the round head, small horns, a big smile
        [[-0.42, -0.2, -0.35], [-0.21, -0.2, 0.35]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => { blob(c, grad(c, 0, -0.14, 0, 0.03, '#ffffff', '#ffd86a'), -0.028, 0.03, -0.02, -0.08, 0.0, -0.14, 0.02, -0.08, 0.028, 0.03); })); [[-0.52, -0.06, 2.9], [-0.1, -0.06, 0.25]].forEach(([x, y, a]) => fan(c, x + (x < -0.3 ? 0.05 : -0.05), y, a - 0.5, a + 0.5, 0.15, '#e8384a', { n: 4, tip: '#ffb0a8', ta: 1, notch: 0.25, root: 0.03 })); dot(c, -0.31, -0.06, 0.21, 0.19, sp.top); dot(c, -0.315, -0.065, 0.198, 0.178, rad(c, -0.38, -0.14, 0.32, '#ffffff', sp.body, sp.top)); dot(c, -0.35, 0.04, 0.14, 0.085, sp.belly); [-0.385, -0.325].forEach(x => dot(c, x, 0.0, 0.011, 0.008, '#6a7a94')); face(c, 'smile', -0.345, -0.05, 1.3, '#3a8af0'); [-0.395, -0.3].forEach(x => P(c, '#ffffff', x - 0.012, 0.05, x + 0.012, 0.05, x, 0.075));
        // the shield of the city
        blob(c, '#ffd04a', -0.14, 0.1, 0.0, 0.1, 0.0, 0.2, -0.07, 0.29, -0.14, 0.2); blob(c, '#ffffff', -0.127, 0.113, -0.013, 0.113, -0.013, 0.195, -0.07, 0.27, -0.127, 0.195); line(c, '#e02a3a', 0.024, -0.07, 0.115, -0.07, 0.26); line(c, '#e02a3a', 0.024, -0.12, 0.165, -0.02, 0.165); [[-0.3, 0.26], [0.34, 0.24]].forEach(([x, y]) => line(c, '#c8ecff', 0.014, x - 0.1, y, x, y + 0.03, x + 0.1, y)); sparks(c, [[-0.6, -0.24, 0.038], [0.46, -0.24, 0.036], [0.3, 0.32, 0.034]], sp.aura);
      },
      // ---- the weather
      ldrainbow: spirit('rainbow', 'trout', { h: 0.125 }), ldthunder: spirit('thunder', 'perch'), ldfrost: spirit('frost', 'carp', { h: 0.14 }), ldaurora: spirit('aurora', 'jack', { h: 0.14 }), ldcomet: spirit('comet', 'snapper', { h: 0.15 }), ldghost: spirit('ghost', 'cat', { h: 0.13 }),
      ldblossom: spirit('blossom', 'barb', { h: 0.15 }, { petal: ['#e8385a', '#ffb0c0', '#ffe06a', 7] }), ldlantern: spirit('lantern', 'cod', { h: 0.13 }, { lamp: (c, x, y) => { P(c, '#2a2a38', x - 0.055, y - 0.06, x + 0.055, y - 0.06, x + 0.035, y + 0.07, x - 0.035, y + 0.07); P(c, '#ffe88a', x - 0.04, y - 0.045, x + 0.04, y - 0.045, x + 0.025, y + 0.055, x - 0.025, y + 0.055); P(c, '#2a2a38', x - 0.065, y - 0.055, x, y - 0.11, x + 0.065, y - 0.055); } }), ldgolden: spirit('golden', 'disc', { h: 0.19 }),
    };
  };

  const f = W.brush.row('london');
  const fish = [
    f('lddace', 1, ['Thames Dace', 'Cá Đác Sông Thames'], [0.05, 0.4], ['#5a7a7a', '#c0d8d0', '#ffffff', '#c8d8c0', '#f4fff0']),
    f('ldroach', 1, ['Embankment Roach', 'Cá Rutilus Sông Thames'], [0.05, 0.9], ['#5a7088', '#c4d4e0', '#ffffff', '#f0603a', '#ffc0a0']),
    f('ldsmelt', 1, ['European Smelt', 'Cá Ốt Me Sông Thames'], [0.01, 0.1], ['#7aa08a', '#d8ece0', '#ffffff', '#c8e0d4', '#ffffff']),
    f('ldbleak', 1, ['Silver Bleak', 'Cá Ngão Bạc Thames'], [0.01, 0.08], ['#3a8a88', '#c8e8e4', '#ffffff', '#a8d0cc', '#f0fffc']),
    f('ldgudgeon', 1, ['Thames Gudgeon', 'Cá Đục Sông Thames'], [0.01, 0.12], ['#7a6a4a', '#c8b88c', '#fff8e4', '#b8a070', '#f0e0b8']),
    f('ldflounder', 1, ['Thames Flounder', 'Cá Bơn Sông Thames'], [0.1, 1.5], ['#6a5638', '#a88c60', '#e8d4a8', '#8a7048', '#d0b888']),
    f('ldgai', 1, ['Regent Canal Stickleback', 'Cá Gai Kênh Regent'], [0.002, 0.01], ['#3a8a84', '#a0dcc8', '#ffe8e0', '#7ac0b0', '#e0fff4']),
    f('ldbarbel', 2, ['Thames Barbel', 'Cá Râu Sông Thames'], [0.5, 7], ['#7a6a34', '#c8b06a', '#fff8dc', '#e88a4a', '#ffd0a0']),
    f('ldtea', 2, ['Afternoon Tea Fish', 'Cá Trà Chiều'], [0.2, 1.4], ['#c8d4ec', '#ffffff', '#ffffff', '#ff8aa8', '#ffe8f0']),
    f('ldchips', 2, ['Fish and Chips Fish', 'Cá Khoai Tây Chiên'], [0.3, 2], ['#e8e0cc', '#fffaf0', '#ffc84a', '#5a9ae0', '#d8f0ff']),
    f('ldo', 2, ['Umbrella Fish', 'Cá Ô Che Mưa'], [0.2, 1.8], ['#1c3a8a', '#3a6ad8', '#a8c8ff', '#2a4aa8', '#a8c8ff'], {}, { wx: ['rain', 'storm', 'fog', 'rainbow'], or: { ph: ['day', 'dawn'] } }),
    f('ldlinh', 2, ['Royal Guard Fish', 'Cá Lính Gác Hoàng Gia'], [0.5, 4], ['#a81a2a', '#e02a3a', '#ffd8bc', '#2a3a6a', '#a8c0f0']),
    f('ldzebra', 2, ['Regent\u2019s Perch', 'Cá Vược Regent'], [0.1, 2], ['#4a6a3a', '#a8c06a', '#fff8e0', '#ff6a3a', '#ffc0a0']),
    f('ldpike', 3, ['Thames Pike', 'Cá Chó Sông Thames'], [2, 18], ['#3a5a34', '#8aa85a', '#fff8d8', '#b8683a', '#f0c08a']),
    f('ldbus', 3, ['Double-decker Fish', 'Cá Xe Buýt Hai Tầng'], [3, 20], ['#c81a2a', '#e8283a', '#ffffff', '#ffd84a', '#fff4b0']),
    f('ldphone', 3, ['Red Phone Box Fish', 'Cá Bốt Điện Thoại Đỏ'], [2, 14], ['#c01a28', '#e8283a', '#f0fbff', '#ffd84a', '#fff4b0']),
    f('ldsuong', 3, ['Lamplighter Eel', 'Lươn Thắp Đèn'], [0.5, 5], ['#3a4660', '#7a8cac', '#e4ecf8', '#5a6a8a', '#b8c8e0'], {}, { ph: ['night', 'dusk'], or: { wx: ['fog'] } }),
    f('ldvien', 3, ['Tudor Rose Fish', 'Cá Hoa Hồng Tudor'], [0.4, 3.5], ['#3a1a5a', '#6a3a9a', '#d8b0f0', '#c81a3a', '#ffd84a']),
    f('ldcorgi', 4, ['Royal Corgi Fish', 'Cá Corgi Hoàng Gia'], [5, 16], ['#c8741a', '#f0a04a', '#ffffff', '#e8923a', '#fff4e0'], { aura: '#ffe0b0' }),
    f('ldsalmon', 4, ['Returning Salmon', 'Cá Hồi Trở Về Sông Thames'], [3, 20], ['#4a6488', '#b0c8e0', '#ffffff', '#6a84a8', '#d0e4f8'], { aura: '#d8ecff' }),
    f('ldhaicau', 4, ['Top Hat Seal', 'Hải Cẩu Mũ Chóp'], [60, 250], ['#5a6474', '#9aa6b6', '#eef2f4', '#6a7688', '#c0ccd8'], { aura: '#d0e4f8' }),
    f('ldtaxi', 4, ['Black Cab Fish', 'Cá Taxi Đen'], [8, 40], ['#181a28', '#3a4058', '#8a94b0', '#5a6a94', '#b8d0f8'], { aura: '#ffe8a8' }, { ph: ['night', 'dusk', 'dawn'], or: { wx: ['rain', 'fog'] } }),
    f('ldbigben', 5, ['Big Ben, Keeper of Hours', 'Tháp Đồng Hồ Big Ben'], [2000, 8000], ['#a87a3a', '#f0cc88', '#fff8e0', '#e0ba74', '#fff4d0'], { sz: 1.6, aura: '#ffe8a0' }, { ph: ['dusk', 'night'], or: { wx: ['fog', 'snow'] } }),
    f('ldsutu', 5, ['Lion of the Square', 'Sư Tử Quảng Trường'], [150, 600], ['#a8641a', '#e8a84a', '#fff0d0', '#3a7ac8', '#b8f0ff'], { scales: '#a8641a', aura: '#ffd890' }, { ph: ['day', 'dawn'], or: { wx: ['rainbow', 'petals'] } }),
    f('ldqua', 5, ['Raven of the Tower', 'Quạ Thần Tháp London'], [3, 18], ['#14121e', '#2e2a48', '#7a70b0', '#2a2650', '#b8a8ff'], { aura: '#c0b0ff' }, { ph: ['night'], or: { wx: ['fog', 'storm', 'rain'] } }),
    f('ldthiennga', 5, ['Swan of the Crown', 'Thiên Nga Vương Miện'], [10, 45], ['#a8c0e0', '#f4f8ff', '#ffffff', '#c8dcf8', '#ffffff'], { aura: '#d8ecff' }, { ph: ['dawn', 'day'], or: { wx: ['snow', 'petals', 'rainbow'] } }),
    { ...f('ldrong', 6, ['Silver Dragon of the Thames', 'Rồng Bạc Sông Thames'], [5000, 22000], ['#6a84ac', '#c4d8f0', '#fff8e8', '#e8384a', '#ffb0a8'], { sz: 2.6, scales: '#5a78a8', aura: '#b8dcff' }), sk: 'wave' },
    ...W.brush.spirits(f, 'ld', {
      rainbow: [['Rainbow Bridge Trout', 'Cá Hồi Cầu Vồng London'], [0.4, 4]], thunder: [['Thunderstorm Bass', 'Cá Vược Giông Tố'], [0.5, 5]], frost: [['Frost Fair Carp', 'Cá Chép Hội Băng'], [1, 9]],
      aurora: [['Northern Light Scad', 'Cá Sòng Cực Quang'], [0.4, 3]], comet: [['Greenwich Comet Fish', 'Cá Sao Chổi Greenwich'], [0.5, 5]], ghost: [['Pea-souper Catfish', 'Cá Trê Sương Đặc'], [1, 10]],
      blossom: [['Rose Garden Fish', 'Cá Vườn Hồng'], [0.2, 2]], lantern: [['Bonfire Night Cod', 'Cá Tuyết Đêm Lửa Trại'], [1, 10]], golden: [['Gold Sovereign Bream', 'Cá Tráp Đồng Vàng'], [0.5, 5]],
    }),
  ];
  W.add({
    maps: {
      london: {
        icon: '🎡', n: ['London', 'Luân Đôn'], d: ['The clock strikes tea-time over the misty Thames', 'Chuông đồng hồ điểm giờ trà chiều trên sông Thames mờ sương'],
        wx: [['fog', 18], ['rain', 18], ['clear', 18], ['storm', 8], ['rainbow', 7], ['snow', 7], ['petals', 6], ['firework', 6], ['meteor', 4], ['aurora', 4], ['sand', 4]],
        feat: ['🎡', 'Knight of the Thames', 'Hiệp Sĩ Sông Thames'], track: 'boss-dragon',
        water: { night: ['#3a5078', '#24365c', '#142444', '#0a142c'], dawn: ['#f4d4c0', '#c8b0b8', '#7a88a4', '#3c5070'], day: ['#c8e0e4', '#8ab4c0', '#5088a0', '#2c5e7c'], dusk: ['#f8b080', '#c0788a', '#5e4e80', '#262448'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.ldbigben': 'Chimes at dusk and by night, or in fog and snow', 'perk.ldsutu': 'Leaves its plinth at dawn and by day, or among petals and rainbows', 'perk.ldqua': 'Keeps watch by night, or in fog, rain and storms', 'perk.ldthiennga': 'Glides at dawn and by day, or in snow, petals and rainbows' },
      vi: { 'perk.ldbigben': 'Điểm chuông lúc hoàng hôn, ban đêm hoặc khi có sương, tuyết', 'perk.ldsutu': 'Rời bệ đá lúc bình minh, ban ngày hoặc khi có hoa rơi, cầu vồng', 'perk.ldqua': 'Canh gác ban đêm hoặc khi có sương, mưa, bão', 'perk.ldthiennga': 'Lướt sóng lúc bình minh, ban ngày hoặc khi có tuyết, hoa rơi, cầu vồng' },
    },
    art,
    swim: { ldbigben: ['bob', 0.026], ldsutu: ['body', 0.022, 0.55, 0.8], ldqua: ['body', 0.026, 0.55, 0.8], ldthiennga: ['bob', 0.026], ldrong: ['body', 0.026, 0.5, 0.8], ldtea: ['bob', 0.03], ldchips: ['bob', 0.03], ldo: ['bob', 0.03], ldlinh: ['bob', 0.03], ldbus: ['bob', 0.03], ldphone: ['bob', 0.03], ldtaxi: ['bob', 0.03], ldcorgi: ['body', 0.02, 0.6, 0.8] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

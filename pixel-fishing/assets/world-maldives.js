// Pixel Fishing map pack: the Maldives (map 'maldives', fish mv…). Tools: world-brush.js, world-kinds.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush || !W.brush.kinds) require('./world-kinds.js');
  const TAU = Math.PI * 2;
  const { land: G } = W.brush;
  const { mix, poly, blob } = G;

  // ================================================================ the scene
  // a flat sand island with palms, umbrellas and green in the middle
  function atoll(c, E, x, hw, z, seed, palms, sun) {
    const { HZ, h: K } = E;
    const a = G.amb(E);
    const r = K.rng(seed);
    K.ell(c, x, HZ + 1 * z, hw * 1.25, 3.4 * z, K.rgba(a('#8af4e4'), 0.7));
    G.bush(c, E, x - hw * 0.66, x + hw * 0.66, Math.ceil(hw / (5 * z)), 8 * z, ['#3f9a5a', '#62b860', '#2f8458'], r, -1 * z);
    for (let i = 0; i < palms; i++) { const u = (i + 0.5) / palms - 0.5; const px = x + u * hw * 1.3 + (r() - 0.5) * 6 * z; K.palm(c, r, px, HZ - 1 * z, (30 + r() * 18) * z, (r() - 0.5) * 0.6, E.dark, 0); }
    c.fillStyle = K.lin(c, HZ - 6 * z, HZ + 3 * z, [[0, a('#fffaf0')], [1, a('#f4e0b8')]]);
    c.beginPath(); c.moveTo(x - hw, HZ + 2 * z); c.quadraticCurveTo(x - hw * 0.6, HZ - 5 * z, x, HZ - 4.4 * z); c.quadraticCurveTo(x + hw * 0.6, HZ - 5 * z, x + hw, HZ + 2 * z); c.fill();
    for (let i = 0; i < sun; i++) { const px = x + ((i + 0.5) / sun - 0.5) * hw * 1.1; const q = ['#ff6a6a', '#ffc83a', '#3ab8e0'][i % 3]; c.fillStyle = a('#ffffff'); c.fillRect(px - 0.4 * z, HZ - 12 * z, 0.8 * z, 10 * z); c.fillStyle = a(q); c.beginPath(); c.moveTo(px - 6 * z, HZ - 10 * z); c.quadraticCurveTo(px, HZ - 18 * z, px + 6 * z, HZ - 10 * z); c.fill(); c.fillStyle = a('#ffffff'); c.beginPath(); c.moveTo(px - 2 * z, HZ - 10 * z); c.quadraticCurveTo(px, HZ - 18 * z, px + 2 * z, HZ - 10 * z); c.fill(); }
  }
  function far(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    // far atolls: only a line of green on the edge of the sea
    [[0.36, 40], [0.5, 26], [0.9, 36]].forEach(([u, hw], i) => { const x = w * u; K.ell(c, x, HZ, hw * s, 2.4 * s, a('#f4ecd4')); for (let k = 0; k < 7; k++) K.ell(c, x + (k / 6 - 0.5) * hw * 1.3 * s, HZ - 2 * s, 7 * s, (4 + ((k * 3 + i) % 4)) * s, a('#7ab4a4')); });
    // a seaplane
    const x = w * 0.62; const y = HZ - 88 * s;
    c.fillStyle = a('#ffffff'); K.rr(c, x - 13 * s, y - 2.4 * s, 26 * s, 5 * s, 2.5 * s); c.fill(); poly(c, a('#e8483a'), x + 8 * s, y - 1 * s, x + 13 * s, y - 8 * s, x + 15 * s, y - 8 * s, x + 13 * s, y); c.fillStyle = a('#e8483a'); K.rr(c, x - 9 * s, y - 4.4 * s, 13 * s, 1.8 * s, 0.9 * s); c.fill(); c.fillStyle = a('#d8e4f0'); K.rr(c, x - 11 * s, y + 5 * s, 18 * s, 2 * s, 1 * s); c.fill(); c.fillRect(x - 6 * s, y + 2 * s, 1 * s, 4 * s); c.fillRect(x + 2 * s, y + 2 * s, 1 * s, 4 * s); c.fillStyle = a('#4a8ab8'); [-9, -5, -1, 3].forEach(d => c.fillRect(x + d * s, y - 1 * s, 2.4 * s, 1.8 * s));
  }
  function near(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const z = Math.min(s, w / 380);
    // shallows, bright over the sand bank
    K.ell(c, w * 0.72, HZ + 1, w * 0.36, 3 * s, K.rgba(a('#9afce8'), 0.55));
    atoll(c, E, w * 0.1, Math.min(w * 0.19, 170 * s), 1.05 * s, 1965, E.more(5), 3);
    // the jetty and its water villas
    const n = Math.max(4, Math.min(8, Math.round(w / (62 * z)) - 2));
    const x1 = w * 0.985;
    const gap = Math.min((w * 0.62) / n, 74 * z);
    const x0 = x1 - n * gap;
    c.fillStyle = a('#a8805a');
    for (let x = x0 - 20 * z; x < w + 10; x += 9 * z) c.fillRect(x, HZ - 7 * z, 1.3 * z, 9 * z);
    c.fillStyle = a('#d8b088'); c.fillRect(x0 - 24 * z, HZ - 8.6 * z, w - x0 + 40 * z, 2.2 * z);
    for (let i = 0; i < n; i++) {
      const x = x0 + (i + 0.5) * gap; const k = z * (i % 2 ? 0.92 : 1.06);
      G.lampAt(c, E, x, HZ - 14 * k, 26 * k);
      c.fillStyle = a('#8a6444'); [-13, -5, 4, 12].forEach(d => c.fillRect(x + d * k, HZ - 9 * k, 1.5 * k, 12 * k));
      c.fillStyle = a('#c89a6c'); c.fillRect(x - 17 * k, HZ - 10 * k, 34 * k, 2.4 * k);
      c.fillStyle = K.lin(c, HZ - 22 * k, HZ - 10 * k, [[0, a('#fff0d8')], [1, a('#e0b888')]]); c.fillRect(x - 12 * k, HZ - 22 * k, 24 * k, 12 * k);
      c.fillStyle = E.dark ? '#ffdc8a' : a('#7ac0d0'); [-9, -2.5, 4].forEach(d => { K.rr(c, x + d * k, HZ - 19 * k, 5 * k, 8.4 * k, 1 * k); c.fill(); });
      c.fillStyle = K.lin(c, HZ - 40 * k, HZ - 20 * k, [[0, a('#e8c07a')], [1, a('#a87840')]]); c.beginPath(); c.moveTo(x - 18 * k, HZ - 20 * k); c.quadraticCurveTo(x - 7 * k, HZ - 27 * k, x, HZ - 40 * k); c.quadraticCurveTo(x + 7 * k, HZ - 27 * k, x + 18 * k, HZ - 20 * k); c.closePath(); c.fill();
      c.strokeStyle = K.rgba(a('#7a5028'), 0.5); c.lineWidth = 0.8 * k; [-9, -3, 3, 9].forEach(d => { c.beginPath(); c.moveTo(x + d * 1.4 * k, HZ - 20.6 * k); c.lineTo(x + d * 0.25 * k, HZ - 35 * k); c.stroke(); });
    }
    // a sandbank with a single palm, where there is room beside the jetty
    if (w >= 700) atoll(c, E, w * 0.38, 26 * s, 0.75 * s, 7, 1, 1);
  }
  function front(c, E) {
    const dhoni = (x, y, z) => G.boat(c, E, x, y, z, '#3ab0c8', '#fff4d8', (g, a) => { g.strokeStyle = a('#2a98b4'); g.lineWidth = 3.4; g.beginPath(); g.moveTo(-32, -2); g.quadraticCurveTo(-42, -8, -38, -22); g.stroke(); g.fillStyle = a('#ffffff'); g.fillRect(-12, -11, 26, 12); g.fillStyle = a('#e8c07a'); g.beginPath(); g.moveTo(-17, -11); g.quadraticCurveTo(1, -19, 19, -11); g.fill(); for (let i = 0; i < 3; i++) { g.fillStyle = E.dark ? '#ffe08a' : a('#7ac0d8'); g.fillRect(-9 + i * 8, -8.6, 5, 5); } G.lampAt(g, E, 0, -8, 28); });
    const sail = (x, y, z) => G.boat(c, E, x, y, z, '#ffffff', '#ff7a5a', (g, a) => { g.fillStyle = a('#8a6444'); g.fillRect(-1, -48, 1.8, 48); g.fillStyle = a('#fff8ec'); g.beginPath(); g.moveTo(2, -46); g.quadraticCurveTo(24, -26, 24, -5); g.lineTo(2, -5); g.fill(); g.fillStyle = a('#ff8a5a'); g.beginPath(); g.moveTo(-3, -40); g.quadraticCurveTo(-18, -22, -19, -5); g.lineTo(-3, -5); g.fill(); });
    G.fleet(E, [[0.46, 40, 0.8, 0, dhoni], [0.7, 70, 0.75, 0, sail], [0.2, 76, 0.7, 1000, sail]]);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { line, fish, bars, spots, runs, both, spirit } = W.brush.kinds(h);
    const { grad, rad, shade, within, put, gem, bloom, leaf, heartTail, sideFin, paddle, mermaid, trace, star } = B;
    const { rgba, at, off, flesh, scales, fan, veil, dot, lamp, sparks, through, face } = h;
    const P = B.poly;
    const blob = B.blob;
    const box = (c, x, y, w, l, r, q) => { c.fillStyle = q; c.beginPath(); c.roundRect(x, y, w, l, r); c.fill(); };
    const hibi = (c, x, y, r, q = '#ff5a7a') => { bloom(c, x, y, r, q, '#c81a4a', 5); line(c, '#ffe08a', r * 0.16, x, y, x + r * 0.5, y - r * 0.5); dot(c, x + r * 0.55, y - r * 0.55, r * 0.16, r * 0.16, '#ffd84a'); };
    const pearl = (c, x, y, r) => { dot(c, x, y, r, r, rad(c, x - r * 0.35, y - r * 0.4, r * 1.5, '#ffffff', '#ffeef4', '#c8c0e0')); dot(c, x - r * 0.35, y - r * 0.4, r * 0.22, r * 0.18, '#ffffff'); };
    const palmTree = (c, x, y, l, z = 1) => { line(c, '#a8743f', 0.02 * z, x, y, x + 0.012, y - l * 0.5, x + 0.03, y - l); [-2.8, -2.2, -1.5, -0.8, -0.2, 0.35].forEach((a, i) => leaf(c, x + 0.03, y - l, a, 0.12 * z, 0.03 * z, i % 2 ? '#2f9a4a' : '#4aba5a', '#c8f89a')); };
    return {
      // ---- the reef
      mvpowder: fish('disc', { h: 0.165, p: 'oval', tail: ['fork', 0.14, 0.13], dor: [[0.2, 0.93, 0.075, 0.5, 20, '#ffd02a', '#fff0a0']], anal: [[0.44, 0.93, 0.06, 0.55, 15, '#ffffff', '#ffffff']], pec: [0.28, -0.1, 0.12, , '#ffd02a', '#fff0a0'], sc: 0, marks: M => { const g = M.c; g.fillStyle = '#141c3a'; g.beginPath(); for (let i = 0; i <= 10; i++) g.lineTo(...M.T(-0.02 + (0.2 + 0.03 * Math.sin((i / 10) * 3.14)) * 1, 1 - i * 0.2)); g.lineTo(...M.T(-0.02, -1)); g.lineTo(...M.T(-0.02, 1)); g.fill(); dot(g, ...M.T(0.1, -0.7), 0.05, 0.03, '#ffffff'); } }),
      mvblackfoot: fish('perch', { h: 0.15, tail: ['round', 0.14, 0.1], pel: [0.34, 0.13, '#1a1a2a', '#3a3a50'], sc: 0, marks: M => { M.bar(0.245, 0.095, '#1c1c2c', 1, -1); M.bar(0.245, 0.065, '#ffffff', 1, -1); } }),
      mvbluestripe: fish('snapper', { h: 0.14, marks: M => [0.75, 0.4, 0.05, -0.28].forEach(k => { M.run('#1a5ad0', 0.026, k, 0.05, 1); M.run('#7ad0ff', 0.013, k, 0.05, 1); }) }),
      mvfusilier: fish('herring', { h: 0.105, tail: ['fork', 0.18, 0.15, '#ffd02a', '#fff0a0'], marks: M => { const g = M.c; g.fillStyle = 'rgba(255,208,42,.95)'; g.beginPath(); g.moveTo(...M.T(0.36, 1)); g.lineTo(...M.T(1, 1)); g.lineTo(...M.T(1, -1)); g.closePath(); g.fill(); } }),
      mvcollare: fish('disc', { h: 0.2, tail: ['cut', 0.13, 0.11, '#e8402a', '#ffd0b0'], dor: [[0.2, 0.93, 0.08, 0.55, 18, '#c8c0a0', '#ffffff']], marks: M => { M.bar(0.12, 0.05, '#141420', 1, -1); M.bar(0.2, 0.05, '#ffffff', 1, -1); M.bar(0.25, 0.03, '#141420', 1, -1); spots(20, 0.012, 'rgba(255,240,190,.8)', 0.8, -0.8, 0.36, 0.92)(M); } }),
      mvchromis: fish('perch', { h: 0.13, tail: ['fork', 0.18, 0.16], sa: 0.7, marks: M => M.run('rgba(220,255,255,.7)', 0.016, 0.4, 0.26, 1) }),
      mvcleaner: fish('trout', { h: 0.075, sc: 0, dor: [[0.28, 0.9, 0.05, 0.5, 16]], marks: M => { const g = M.c; g.fillStyle = '#141c34'; g.beginPath(); g.moveTo(...M.T(0, 0.3)); g.lineTo(...M.T(0.5, 0.45)); g.lineTo(...M.T(1, 1)); g.lineTo(...M.T(1, -1)); g.lineTo(...M.T(0.5, -0.1)); g.closePath(); g.fill(); M.run('#5ad0ff', 0.012, 0.75, 0.1, 0.9); } }),
      mvlemon: fish('perch', { h: 0.145, sa: 0.5, marks: M => [0.06, 0.12, 0.17].forEach((t, i) => dot(M.c, ...M.T(t + 0.02, -0.2 - i * 0.12), 0.007, 0.007, '#5a7af0')) }),
      // ---- uncommon
      mvsweetlips: fish('snapper', { h: 0.15, dor: [[0.22, 0.88, 0.1, 0.45, 17]], marks: both(runs([0.82, 0.024, '#1c1c2c'], [0.5, 0.024, '#1c1c2c'], [0.18, 0.024, '#1c1c2c'], [-0.14, 0.022, '#1c1c2c'], [-0.45, 0.018, '#1c1c2c']), M => dot(M.c, ...M.T(0.03, -0.15), 0.03, 0.03, '#ff9a4a')) }),
      mvregal: fish('disc', { h: 0.18, p: 'oval', tail: ['round', 0.14, 0.12, '#ffc82a', '#fff0a0'], dor: [[0.22, 0.95, 0.085, 0.6, 18, '#2a4ad8', '#8ac0ff']], anal: [[0.46, 0.95, 0.075, 0.6, 13, '#ffa02a', '#ffe08a']], sc: 0, marks: M => [0.3, 0.44, 0.58, 0.72, 0.86].forEach(t => { M.bar(t, 0.056, '#1a2a8a', 1, -1); M.bar(t, 0.03, '#ffffff', 1, -1); }) }),
      mvhind: fish('grouper', { h: 0.145, marks: spots(40, 0.013, '#4ac8ff', 0.95, -0.9, 0.06, 0.98) }),
      mvcoco: (c, sp) => { [-0.5, 0, 0.5].forEach(a => leaf(c, 0.22, 0.02, a, 0.25, 0.066, '#3aa84a', '#c8f89a')); dot(c, 0, 0.03, 0.26, 0.245, '#5a3418'); dot(c, -0.005, 0.025, 0.248, 0.233, rad(c, -0.09, -0.06, 0.36, '#b8804a', sp.body, sp.top)); for (let i = 0; i < 26; i++) { const a = i * 2.4; const r = 0.06 + ((i * 7) % 10) * 0.017; line(c, 'rgba(255,220,170,.4)', 0.007, Math.cos(a) * r, 0.03 + Math.sin(a) * r, Math.cos(a) * r + 0.025, 0.045 + Math.sin(a) * r); } dot(c, -0.01, -0.155, 0.185, 0.066, '#ffffff'); dot(c, -0.01, -0.155, 0.15, 0.048, '#d8f8f4'); line(c, '#ff5a7a', 0.024, 0.05, -0.15, 0.09, -0.29, 0.17, -0.35); line(c, '#ffffff', 0.006, 0.06, -0.19, 0.085, -0.2); put(c, -0.1, -0.21, 0, 1, () => hibi(c, 0, 0, 0.075)); face(c, 'happy', -0.04, 0.05, 1.15); sideFin(c, 0.14, 0.12, '#3aa84a', '#c8f89a', 1.1); },
      mvsand: (c, sp) => { fan(c, 0.27, 0.12, -0.7, 0.6, 0.22, '#ff8a6a', { n: 7, tip: '#ffe0c8', ta: 1, notch: 0.2, root: 0.05 }); const q = () => grad(c, -0.3, 0, 0.3, 0, shade(sp.body, 1.12), sp.body, sp.top); box(c, -0.29, -0.02, 0.58, 0.28, 0.03, q()); [[-0.29, -0.16], [0.13, -0.16], [-0.09, -0.26]].forEach(([x, y]) => { box(c, x, y, x === -0.09 ? 0.18 : 0.16, 0.3, 0.012, q()); const w = x === -0.09 ? 0.18 : 0.16; for (let i = 0; i < 3; i++) box(c, x + i * w * 0.36, y - 0.04, w * 0.26, 0.05, 0.006, i ? sp.body : shade(sp.body, 1.12)); }); line(c, '#8a6444', 0.009, 0, -0.29, 0, -0.39); P(c, '#ff5a6a', 0.004, -0.39, 0.1, -0.36, 0.004, -0.325); for (let i = 0; i < 24; i++) dot(c, -0.27 + ((i * 0.618) % 1) * 0.54, -0.02 + ((i * 0.37) % 1) * 0.26, 0.007, 0.006, i % 2 ? rgba(sp.top, 0.8) : 'rgba(255,255,255,.7)'); star(c, 0.2, 0.0, 0.05, '#ff8a5a', 0.2); face(c, 'smile', -0.05, 0.1, 1.15, '#2a9ab8'); pearl(c, -0.22, 0.2, 0.028); sideFin(c, 0.13, 0.15, '#ff8a6a', '#ffe0c8', 1.1); },
      mvfloat: (c, sp) => { heartTail(c, 0.27, 0, 1.1, '#ffc83a', '#fff4b0'); dot(c, 0, 0, 0.29, 0.275, '#d8d8e8'); [[0.28, 0.265]].forEach(([a, b]) => { for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ffffff' : sp.body; c.beginPath(); c.moveTo(0, 0); c.ellipse(0, 0, a, b, 0, i * 0.785, (i + 1) * 0.785); c.fill(); } }); dot(c, 0, 0, 0.28, 0.265, rad(c, -0.1, -0.12, 0.42, 'rgba(255,255,255,.45)', 'rgba(255,255,255,0)', 'rgba(120,30,60,.25)')); dot(c, 0, 0, 0.165, 0.155, rgba(sp.top, 0.6)); dot(c, 0, 0, 0.155, 0.146, rad(c, -0.05, -0.05, 0.22, '#e0fff8', '#8af0e4', '#3ac0d0')); face(c, 'happy', -0.02, 0.01, 0.95); put(c, -0.02, -0.14, 0, 1, () => { [-0.07, 0.07].forEach(x => { box(c, x - 0.055, -0.035, 0.11, 0.07, 0.028, '#ff9a2a'); box(c, x - 0.043, -0.025, 0.086, 0.05, 0.02, '#1c2a4a'); line(c, 'rgba(255,255,255,.7)', 0.009, x - 0.028, 0.008, x - 0.01, -0.014); }); line(c, '#ff9a2a', 0.016, -0.018, -0.01, 0, -0.018, 0.018, -0.01); }); sideFin(c, 0.17, 0.13, '#ffc83a', '#fff4b0', 1.1); },
      // ---- rare
      mvvilla: (c, sp) => { lamp(c, 0, 0, 0.42, '#ffd89a'); heartTail(c, 0.24, 0.08, 1.1, '#3ac0d0', '#d8fff8'); [-0.2, -0.07, 0.07, 0.2].forEach(x => box(c, x - 0.014, 0.21, 0.028, 0.12, 0.006, '#8a6444')); box(c, -0.3, 0.2, 0.6, 0.034, 0.01, '#c89a6c'); box(c, -0.22, -0.08, 0.44, 0.285, 0.02, grad(c, 0, -0.08, 0, 0.2, '#fff8e8', sp.body, sp.top)); [-0.17, 0.11].forEach(x => box(c, x, -0.05, 0.07, 0.05, 0.01, '#7ad0e0')); c.fillStyle = grad(c, 0, -0.36, 0, -0.05, '#f0cc88', '#c8904c', '#9a6430'); c.beginPath(); c.moveTo(-0.33, -0.05); c.quadraticCurveTo(-0.13, -0.15, 0, -0.36); c.quadraticCurveTo(0.13, -0.15, 0.33, -0.05); c.closePath(); c.fill(); for (let i = 0; i < 9; i++) line(c, 'rgba(110,64,24,.4)', 0.008, -0.27 + i * 0.0675, -0.06, -0.12 + i * 0.03, -0.17, -0.02 + i * 0.005, -0.32); hibi(c, 0.05, -0.12, 0.055); face(c, 'smile', -0.04, 0.085, 1.15, '#2a9ab8'); sideFin(c, 0.14, 0.13, '#3ac0d0', '#d8fff8', 1.1); [[-0.38, 0.32], [0.34, 0.33]].forEach(([x, y]) => line(c, '#a8f4f0', 0.014, x - 0.07, y, x, y + 0.018, x + 0.07, y)); },
      mvplane: (c, sp) => { leaf(c, 0.02, -0.12, -0.35, 0.3, 0.05, '#c83a2a', '#ff9a7a'); P(c, '#e8483a', 0.24, -0.06, 0.38, -0.27, 0.46, -0.27, 0.41, 0.0); leaf(c, 0.36, 0.0, 0.3, 0.17, 0.045, '#e8483a', '#ffb0a0'); [-0.14, 0.08].forEach(x => line(c, '#8a9ab4', 0.02, x, 0.12, x - 0.01, 0.25)); blob(c, '#c8d8e8', -0.33, 0.24, -0.28, 0.21, 0.18, 0.21, 0.24, 0.24, 0.14, 0.3, -0.24, 0.3); const b = () => trace(c, [-0.38, 0.02, -0.3, -0.11, -0.08, -0.16, 0.18, -0.11, 0.42, -0.05, 0.42, 0.02, 0.14, 0.14, -0.14, 0.17, -0.32, 0.13]); b(); c.fillStyle = grad(c, 0, -0.16, 0, 0.17, '#ffffff', sp.body, sp.top); c.fill(); within(c, b, () => { P(c, '#e8483a', -0.5, 0.1, 0.5, 0.0, 0.5, 0.05, -0.5, 0.15); P(c, '#3ac0d8', -0.5, 0.15, 0.5, 0.05, 0.5, 0.3, -0.5, 0.3); }); [0.08, 0.16, 0.24].forEach(x => dot(c, x, -0.05, 0.026, 0.026, '#3a8ac0')); face(c, 'happy', -0.18, -0.01, 1.05); box(c, -0.18, -0.21, 0.4, 0.05, 0.022, '#e8483a'); box(c, -0.17, -0.205, 0.38, 0.016, 0.008, '#ffa08a'); [1, -1].forEach(d => put(c, -0.4, 0.02, d * 1.57, 1, () => leaf(c, 0, 0, 0, 0.17, 0.028, '#5a6a84', '#d8e4f0'))); dot(c, -0.4, 0.02, 0.034, 0.034, '#ffc83a'); },
      mvglow: (c, sp) => {
        // the sea of stars, in one small fish
        lamp(c, 0, 0, 0.58, '#3ac8ff'); for (let i = 0; i < 5; i++) veil(c, 0.18, 0, -0.6 + i * 0.3, 0.31, 0.055, i % 2 ? '#3ae0ff' : '#5a8aff', { ph: i, tip: '#e0ffff', a: 1, end: 0.5, lines: 2, amp: 0.1 }); [-2.1, -1.6, -1.1].forEach(a => leaf(c, -0.05, -0.12, a, 0.2, 0.05, '#3ab0f0', '#d8ffff')); const b = () => trace(c, [-0.33, 0.02, -0.24, -0.17, -0.02, -0.21, 0.18, -0.09, 0.23, 0.01, 0.17, 0.11, -0.02, 0.22, -0.24, 0.19]); b(); c.fillStyle = rad(c, -0.1, -0.08, 0.38, '#3a7ae0', sp.body, sp.top); c.fill(); within(c, b, () => { for (let i = 0; i < 46; i++) { const x = -0.32 + ((i * 0.618) % 1) * 0.55; const y = -0.2 + ((i * 0.754) % 1) * 0.42; const r = 0.004 + ((i * 5) % 4) * 0.003; dot(c, x, y, r, r, i % 3 ? '#8af4ff' : '#ffffff'); } line(c, 'rgba(90,230,255,.7)', 0.02, -0.34, 0.13, -0.05, 0.2, 0.22, 0.05); }); face(c, 'smile', -0.13, 0.0, 1.15, '#3ae0ff'); sideFin(c, 0.05, 0.09, '#3ae0ff', '#e0ffff', 1.1); for (let i = 0; i < 9; i++) dot(c, -0.45 + i * 0.115, 0.29 + Math.sin(i * 1.7) * 0.035, 0.009 + (i % 3) * 0.004, 0.009 + (i % 3) * 0.004, '#7af0ff'); sparks(c, [[-0.42, -0.22, 0.036], [0.3, -0.25, 0.034]], '#a8f4ff');
      },
      mvconch: (c, sp) => {
        // a conch with somebody at home
        heartTail(c, 0.3, 0.06, 1.0, '#ff9a8a', '#fff0d8'); const b = () => trace(c, [-0.3, 0.1, -0.24, -0.1, -0.08, -0.22, 0.1, -0.2, 0.3, -0.06, 0.4, 0.05, 0.28, 0.12, 0.08, 0.22, -0.14, 0.26]); b(); c.fillStyle = rad(c, -0.04, -0.08, 0.46, '#fff4e4', sp.body, sp.top); c.fill(); [[-0.16, -0.17, -2.0], [-0.05, -0.215, -1.7], [0.07, -0.2, -1.4], [0.17, -0.15, -1.2]].forEach(([x, y, a], i) => { const k = 0.085 - i * 0.014; P(c, sp.top, x - 0.03, y + 0.02, x + Math.cos(a) * k, y + Math.sin(a) * k, x + 0.035, y + 0.02); }); within(c, b, () => { [0.1, 0.19, 0.27, 0.34].forEach((x, i) => line(c, rgba(sp.top, 0.65), 0.013, x, -0.25, x + 0.045 - i * 0.004, 0.0, x - 0.03, 0.25)); }); blob(c, '#ff8a9a', -0.36, 0.08, -0.27, -0.09, -0.1, -0.12, 0.03, -0.02, 0.02, 0.14, -0.1, 0.24, -0.27, 0.22); blob(c, '#ffd0d0', -0.335, 0.08, -0.255, -0.065, -0.1, -0.095, 0.0, -0.01, -0.01, 0.13, -0.11, 0.21, -0.26, 0.195); face(c, 'happy', -0.17, 0.055, 0.98); pearl(c, -0.03, -0.06, 0.03); sideFin(c, 0.09, 0.14, '#ff9a8a', '#fff0d8', 1.1);
      },
      // ---- epic
      mvrua: (c, sp) => {
        lamp(c, 0, 0, 0.5, '#d8ffc0'); leaf(c, 0.26, 0.1, 0.35, 0.17, 0.05, sp.top, sp.body); paddle(c, 0.18, 0.12, 0.95, 0.19, 0.1, sp.top, sp.body); const N = through([[-0.18, 0.05, 0.08], [-0.34, 0.02, 0.075]], 20); flesh(c, N, sp); c.save(); c.translate(-0.06, -0.01); dot(c, -0.36, -0.01, 0.13, 0.12, sp.top); dot(c, -0.364, -0.014, 0.12, 0.11, rad(c, -0.41, -0.06, 0.19, shade(sp.body, 1.3), sp.body, sp.top)); [[-0.32, -0.09], [-0.27, -0.04], [-0.38, -0.105]].forEach(([x, y]) => dot(c, x, y, 0.026, 0.02, sp.top)); P(c, '#e8c070', -0.47, -0.005, -0.535, 0.035, -0.46, 0.05); face(c, 'smile', -0.375, -0.005, 0.85, '#4a8a2a'); c.restore();
        blob(c, '#fff0c0', -0.26, 0.09, 0, 0.12, 0.3, 0.1, 0.12, 0.19, -0.14, 0.19); const b = () => trace(c, [-0.27, 0.08, -0.18, -0.12, 0.02, -0.2, 0.2, -0.12, 0.34, 0.09, 0.05, 0.14]); b(); c.fillStyle = grad(c, 0, -0.2, 0, 0.14, '#e8a04a', '#b86a2a', '#7a3f1a'); c.fill(); within(c, b, () => { [[-0.14, -0.02], [0.02, -0.09], [0.02, 0.05], [0.17, -0.02], [-0.22, 0.08], [0.28, 0.08]].forEach(([x, y]) => { P(c, '#5a2c12', x - 0.085, y, x - 0.045, y - 0.075, x + 0.045, y - 0.075, x + 0.085, y, x + 0.045, y + 0.075, x - 0.045, y + 0.075); P(c, '#d8863a', x - 0.07, y, x - 0.038, y - 0.062, x + 0.038, y - 0.062, x + 0.07, y, x + 0.038, y + 0.062, x - 0.038, y + 0.062); [-0.4, 0, 0.4].forEach(d => line(c, '#ffd88a', 0.01, x + d * 0.03, y + 0.035, x + d * 0.08, y - 0.015, x + d * 0.1, y - 0.05)); }); }); hibi(c, 0.02, -0.2, 0.07); paddle(c, -0.14, 0.12, 2.0, 0.27, 0.13, sp.body, sp.top); sparks(c, [[-0.46, -0.22, 0.034], [0.42, -0.14, 0.036]], sp.aura);
      },
      mvdhoni: (c, sp) => {
        lamp(c, 0, 0, 0.48, '#c0fff0'); [-0.35, 0.1, 0.5].forEach(a => leaf(c, 0.35, 0.09, a, 0.2, 0.058, '#ff8a5a', '#ffe8c0')); box(c, 0.0, -0.38, 0.022, 0.42, 0.006, '#8a6444'); blob(c, '#fff8ec', 0.03, -0.36, 0.2, -0.24, 0.3, -0.02, 0.03, -0.02); blob(c, '#ff8a5a', -0.015, -0.33, -0.12, -0.2, -0.19, -0.02, -0.015, -0.02); [0.08, 0.16].forEach(y => line(c, 'rgba(255,170,110,.5)', 0.01, 0.03, -0.36 + y * 1.4, 0.16, -0.33 + y * 1.5, 0.24, -0.27 + y * 1.6)); const b = () => trace(c, [-0.42, -0.02, -0.2, 0.05, 0.2, 0.04, 0.41, -0.02, 0.32, 0.18, 0.1, 0.25, -0.16, 0.25, -0.34, 0.17]); line(c, sp.body, 0.055, -0.37, 0.08, -0.48, -0.03, -0.43, -0.2); line(c, '#ffd84a', 0.018, -0.445, -0.06, -0.47, -0.1, -0.435, -0.19); star(c, -0.43, -0.22, 0.045, '#ffd84a', 0.1); b(); c.fillStyle = grad(c, 0, 0, 0, 0.26, shade(sp.body, 1.15), sp.body, sp.top); c.fill(); within(c, b, () => { line(c, '#fff4d8', 0.024, -0.45, 0.005, 0, 0.09, 0.45, 0.0); for (let i = 0; i < 9; i++) dot(c, -0.32 + i * 0.08, 0.225 - Math.abs(i - 4) * 0.008, 0.012, 0.012, '#fff4d8'); }); face(c, 'happy', -0.06, 0.135, 1.05); hibi(c, 0.22, 0.1, 0.045); sparks(c, [[-0.3, -0.27, 0.034], [0.42, -0.22, 0.036]], sp.aura);
      },
      mvwhaleshark: (c, sp) => {
        // the spotted giant, as round and calm as it is in the water
        lamp(c, 0, 0, 0.56, '#8ae0ff'); blob(c, sp.top, 0.06, -0.13, 0.17, -0.27, 0.22, -0.26, 0.22, -0.1); blob(c, grad(c, 0.4, 0, 0.62, 0, sp.top, sp.body), 0.4, 0.0, 0.5, -0.09, 0.62, -0.28, 0.58, -0.08, 0.53, 0.01, 0.58, 0.16, 0.48, 0.06); const b = () => trace(c, [-0.48, 0.02, -0.46, -0.11, -0.28, -0.18, 0.0, -0.17, 0.26, -0.09, 0.48, -0.02, 0.26, 0.08, 0.0, 0.17, -0.3, 0.19, -0.46, 0.13]); b(); c.fillStyle = grad(c, 0, -0.18, 0, 0.18, sp.top, sp.body, shade(sp.body, 1.15)); c.fill(); within(c, b, () => { blob(c, sp.belly, -0.55, 0.08, -0.3, 0.1, 0.0, 0.09, 0.3, 0.04, 0.2, 0.25, -0.5, 0.25); for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) { const x = -0.42 + i * 0.07 + (j % 2) * 0.035; const y = -0.15 + j * 0.05; dot(c, x, y, 0.014 - i * 0.0005, 0.011 - i * 0.0004, 'rgba(240,252,255,.92)'); } for (let i = 0; i < 8; i++) line(c, 'rgba(200,240,255,.35)', 0.007, -0.25 + i * 0.075, -0.19, -0.23 + i * 0.075, -0.05, -0.25 + i * 0.075, 0.07); }); for (let i = 0; i < 4; i++) line(c, rgba(shade(sp.top, 0.7), 0.7), 0.01, -0.21 + i * 0.03, -0.01, -0.2 + i * 0.03, 0.04, -0.21 + i * 0.03, 0.09); line(c, shade(sp.top, 0.6), 0.016, -0.49, 0.045, -0.44, 0.085, -0.34, 0.07); dot(c, -0.36, -0.01, 0.035, 0.038, '#ffffff'); dot(c, -0.366, -0.008, 0.028, 0.032, '#142440'); dot(c, -0.375, -0.02, 0.011, 0.012, '#ffffff'); dot(c, -0.29, 0.06, 0.032, 0.019, 'rgba(255,130,160,.75)'); paddle(c, -0.12, 0.12, 1.1, 0.25, 0.12, sp.body, sp.top); [[-0.3, 0.27], [-0.18, 0.31]].forEach(([x, y]) => { dot(c, x, y, 0.04, 0.02, '#ffd02a'); P(c, '#ffd02a', x + 0.03, y, x + 0.065, y - 0.02, x + 0.065, y + 0.02); dot(c, x - 0.022, y - 0.004, 0.006, 0.007, '#1c1a2c'); line(c, '#2a2a3a', 0.008, x + 0.005, y - 0.018, x + 0.005, y + 0.018); }); sparks(c, [[-0.52, -0.24, 0.034], [0.36, 0.22, 0.036]], sp.aura);
      },
      // ---- legends
      mvprincess: (c, sp) => {
        lamp(c, -0.05, 0, 0.56, '#a8fff0'); mermaid(c, sp, { tail: [[-0.14, 0.13, 0.082], [-0.02, 0.21, 0.09], [0.15, 0.2, 0.07], [0.29, 0.08, 0.05], [0.38, -0.03, 0.028]], fluke: 0.25, head: [-0.2, -0.1, 0.108], body: [-0.17, 0.08, 0.06, 0.07], arm: [-0.3, 0.07, -0.38, 0.05, -0.42, 0.0], arm2: [-0.05, 0.07, 0.01, 0.03, 0.0, -0.04], locks: [[0.4, 0.42, 1], [0.7, 0.44, 2], [1.0, 0.36, 3]], top: (g, x, y, w) => { [-1, 1].forEach(d => fan(g, x + d * w * 0.5, y + 0.035, -1.57 - 0.9, -1.57 + 0.9, 0.06, '#ff8ab0', { n: 5, tip: '#fff0f4', ta: 1, root: 0.01 })); for (let i = 0; i < 5; i++) pearl(g, x - w * 0.6 + i * w * 0.3, y - 0.045 + Math.sin((i / 4) * 3.14) * 0.016, 0.011); } });
        dot(c, -0.44, -0.045, 0.1, 0.1, 'rgba(180,255,250,.35)'); fan(c, -0.44, 0.05, 0.2, 2.94, 0.075, '#ff9ab8', { n: 7, tip: '#fff0f4', ta: 1, root: 0.02 }); pearl(c, -0.44, -0.025, 0.066); hibi(c, -0.29, -0.17, 0.06); [-0.22, -0.17, -0.125].forEach((x, i) => pearl(c, x, -0.21 + i * 0.012, 0.016)); hibi(c, 0.03, -0.08, 0.045, '#ffb03a'); sparks(c, [[-0.58, -0.2, 0.036], [0.3, -0.27, 0.038], [0.52, 0.22, 0.034]], sp.aura);
      },
      mvisland: (c, sp) => {
        // an old turtle; people took its back for an island
        lamp(c, 0, 0, 0.6, '#a8fff0'); leaf(c, 0.34, 0.16, 0.3, 0.17, 0.05, sp.top, sp.body); paddle(c, 0.24, 0.17, 0.85, 0.22, 0.12, sp.top, sp.body); flesh(c, through([[-0.24, 0.14, 0.09], [-0.4, 0.07, 0.085]], 20), sp); dot(c, -0.45, 0.02, 0.145, 0.132, sp.top); dot(c, -0.455, 0.015, 0.135, 0.122, rad(c, -0.5, -0.04, 0.21, shade(sp.body, 1.3), sp.body, sp.top)); face(c, 'happy', -0.465, 0.025, 0.9); leaf(c, -0.42, -0.1, -2.4, 0.09, 0.03, '#4aba5a', '#c8f89a'); leaf(c, -0.42, -0.1, -0.9, 0.09, 0.03, '#4aba5a', '#c8f89a');
        const b = () => trace(c, [-0.33, 0.14, -0.24, 0.0, 0.03, -0.07, 0.3, 0.0, 0.41, 0.15, 0.04, 0.23]); b(); c.fillStyle = grad(c, 0, -0.07, 0, 0.23, '#5ac0a8', '#2a8a90', '#1a5a70'); c.fill(); within(c, b, () => { for (let i = 0; i < 6; i++) { const x = -0.26 + i * 0.12; P(c, 'rgba(160,255,230,.35)', x - 0.045, 0.11, x - 0.02, 0.05, x + 0.03, 0.05, x + 0.05, 0.11, x + 0.02, 0.17, x - 0.025, 0.17); } }); dot(c, 0.03, -0.045, 0.27, 0.05, '#5ae8e0'); dot(c, 0.03, -0.06, 0.23, 0.045, '#fff0c8'); dot(c, 0.05, -0.08, 0.13, 0.035, '#6ac85a'); palmTree(c, -0.05, -0.08, 0.2, 1.1); palmTree(c, 0.17, -0.08, 0.16, 0.9); box(c, 0.02, -0.15, 0.1, 0.07, 0.006, '#fff0d8'); box(c, 0.055, -0.125, 0.03, 0.045, 0.006, '#ffd06a'); P(c, '#c8904c', -0.005, -0.145, 0.07, -0.23, 0.145, -0.145); line(c, '#ffffff', 0.007, -0.14, -0.08, -0.14, -0.15); c.fillStyle = '#ff6a7a'; c.beginPath(); c.ellipse(-0.14, -0.145, 0.05, 0.035, 0, Math.PI, TAU); c.fill(); paddle(c, -0.18, 0.17, 1.95, 0.24, 0.13, sp.body, sp.top); [[-0.44, 0.3], [0.42, 0.3]].forEach(([x, y]) => line(c, '#c8fff8', 0.014, x - 0.1, y, x, y + 0.022, x + 0.1, y)); sparks(c, [[-0.54, -0.22, 0.036], [0.36, -0.25, 0.038], [0.56, 0.02, 0.034]], sp.aura);
      },
      mvclam: (c, sp) => {
        // the giant clam and the pearl child that sleeps in it
        lamp(c, 0, -0.02, 0.6, '#ffc8f0'); [-0.4, 0, 0.4].forEach(a => leaf(c, 0.31, 0.14, a, 0.2, 0.055, '#5a8af0', '#d8f0ff')); fan(c, 0, 0.1, -2.95, -0.19, 0.42, sp.top, { n: 9, tip: sp.body, ta: 1, notch: 0.12, root: 0.1 }); fan(c, 0, 0.1, -2.85, -0.29, 0.345, '#ff9ad0', { n: 9, tip: '#ffe8f8', ta: 1, notch: 0.05, root: 0.1 }); dot(c, 0, 0.1, 0.33, 0.085, '#8a3ad0'); for (let i = 0; i < 9; i++) dot(c, -0.28 + i * 0.07, 0.1 + (i % 2) * 0.02, 0.045, 0.036, i % 2 ? '#3ac8e8' : '#b05af0'); for (let i = 0; i < 9; i++) dot(c, -0.28 + i * 0.07, 0.095 + (i % 2) * 0.02, 0.015, 0.012, '#e0ffff');
        pearl(c, 0, -0.05, 0.155); face(c, 'happy', -0.01, -0.035, 1.0); P(c, '#ffd84a', -0.06, -0.185, -0.075, -0.255, -0.03, -0.22, 0, -0.275, 0.03, -0.22, 0.075, -0.255, 0.06, -0.185); gem(c, 0, -0.205, 0.015, '#ff5a9a'); const b = () => trace(c, [-0.38, 0.09, -0.24, 0.15, -0.12, 0.11, 0, 0.16, 0.12, 0.11, 0.24, 0.15, 0.38, 0.09, 0.27, 0.27, 0, 0.35, -0.27, 0.27]); b(); c.fillStyle = grad(c, 0, 0.1, 0, 0.35, sp.body, sp.top); c.fill(); within(c, b, () => [-0.25, -0.12, 0, 0.12, 0.25].forEach(x => line(c, 'rgba(255,255,255,.55)', 0.016, x, 0.14, x * 0.75, 0.25, x * 0.3, 0.35))); [[-0.52, 0.0, 0.03], [0.5, -0.12, 0.034], [-0.42, -0.22, 0.024]].forEach(([x, y, r]) => pearl(c, x, y, r)); sparks(c, [[-0.52, -0.14, 0.034], [0.42, -0.26, 0.038], [-0.46, 0.26, 0.034]], sp.aura);
      },
      mvhorse: (c, sp) => {
        // the blue-tide seahorse, its fins are light
        lamp(c, 0, 0, 0.6, '#4ae0ff'); const S = through([[-0.1, -0.16, 0.085], [-0.03, -0.04, 0.115], [0.03, 0.09, 0.125], [0.02, 0.21, 0.08], [0.1, 0.3, 0.05], [0.21, 0.28, 0.036], [0.22, 0.19, 0.024], [0.16, 0.18, 0.012]], 110); for (let i = 0; i < 7; i++) veil(c, 0.1, -0.08 + i * 0.03, -0.75 + i * 0.2, 0.42 - Math.abs(i - 3) * 0.035, 0.05, ['#3ae0ff', '#7a9aff', '#a8fff0'][i % 3], { ph: i, tip: '#ffffff', a: 0.95, end: 0.5, lines: 2, amp: 0.1 }); flesh(c, S, sp); within(c, () => h.strip(c, S, -1, 1), () => { for (let i = 0; i < 14; i++) { const p = at(S, 0.08 + i * 0.063); line(c, rgba('#d0ffff', 0.6), 0.01, ...off(p, 1), ...off(p, 0), ...off(p, -1)); } for (let i = 0; i < 24; i++) dot(c, ...off(at(S, 0.05 + ((i * 0.618) % 1) * 0.8), -0.7 + ((i * 0.37) % 1) * 1.4), 0.008, 0.008, i % 2 ? '#8affff' : '#ffffff'); }); for (let i = 0; i < 6; i++) leaf(c, -0.09 + i * 0.026, -0.27 + i * 0.012, -2.0 + i * 0.32, 0.15, 0.042, ['#3ae0ff', '#7a9aff'][i % 2], '#f0ffff'); flesh(c, through([[-0.2, -0.15, 0.062], [-0.32, -0.12, 0.034], [-0.42, -0.11, 0.036]], 30), sp); dot(c, -0.14, -0.17, 0.125, 0.115, sp.top); dot(c, -0.144, -0.174, 0.115, 0.105, rad(c, -0.19, -0.22, 0.18, '#a8f8ff', sp.body, sp.top)); dot(c, -0.175, -0.175, 0.042, 0.047, '#141c3a'); dot(c, -0.19, -0.193, 0.016, 0.018, '#ffffff'); dot(c, -0.165, -0.158, 0.01, 0.01, '#5ae0ff'); dot(c, -0.13, -0.105, 0.03, 0.018, 'rgba(255,130,200,.7)'); line(c, '#1a3a7a', 0.01, -0.43, -0.095, -0.4, -0.085, -0.37, -0.09); leaf(c, -0.04, 0.02, 0.6, 0.15, 0.05, '#7af4ff', '#ffffff'); for (let i = 0; i < 12; i++) dot(c, -0.56 + i * 0.1, 0.33 + Math.sin(i * 1.3) * 0.025, 0.008 + (i % 3) * 0.004, 0.008 + (i % 3) * 0.004, '#7af0ff'); sparks(c, [[-0.46, -0.24, 0.036], [0.42, 0.18, 0.038], [-0.4, 0.16, 0.034]], sp.aura);
      },
      // ---- the ghost ray of the outer reef
      mvghostray: (c, sp) => {
        lamp(c, 0, 0, 0.76, '#7af0ff'); for (let i = 0; i < 5; i++) veil(c, 0.24, (i - 2) * 0.025, (i - 2) * 0.2, 0.4 - Math.abs(i - 2) * 0.05, 0.04, ['#8af0ff', '#b8b0ff', '#ffffff'][i % 3], { ph: i, tip: '#ffffff', a: 0.9, end: 0.4, lines: 1, amp: 0.1 }); const b = () => trace(c, [-0.44, 0.0, -0.36, -0.13, -0.18, -0.22, -0.02, -0.36, 0.2, -0.39, 0.16, -0.24, 0.22, -0.12, 0.28, 0.0, 0.22, 0.12, 0.16, 0.24, 0.2, 0.39, -0.02, 0.36, -0.18, 0.22, -0.36, 0.13]); b(); c.fillStyle = rad(c, -0.12, 0, 0.55, 'rgba(250,255,255,.96)', rgba(sp.body, 0.9), rgba(sp.top, 0.82)); c.fill(); c.strokeStyle = '#d8ffff'; c.lineWidth = 0.02; c.stroke();
        within(c, b, () => { [1, -1].forEach(d => { [[0.02, 0.32], [0.08, 0.25], [0.12, 0.17]].forEach(([x, y], i) => line(c, 'rgba(255,255,255,.6)', 0.012, -0.12 + i * 0.05, d * 0.1, x - 0.03, d * (y - 0.05), x + 0.08, d * y)); for (let i = 0; i < 15; i++) { const x = -0.08 + ((i * 0.618) % 1) * 0.26; const y = d * (0.09 + ((i * 0.754) % 1) * 0.26); const r = 0.009 + (i % 3) * 0.006; dot(c, x, y, r, r, i % 3 ? 'rgba(90,220,255,.85)' : 'rgba(255,255,255,.95)'); } c.strokeStyle = 'rgba(130,120,255,.55)'; c.lineWidth = 0.018; [0.05, 0.085].forEach(r => { c.beginPath(); c.arc(0.06, d * 0.2, r, 0, TAU); c.stroke(); }); }); });
        [1, -1].forEach(d => leaf(c, -0.4, d * 0.09, 3.14 - d * -0.3, 0.17, 0.045, sp.body, '#ffffff')); face(c, 'smile', -0.2, 0.0, 1.6, '#4a5af0'); star(c, 0.13, 0, 0.07, '#fff0a0', 0.2); gem(c, 0.13, 0, 0.022, '#5ae0ff'); [[-0.46, -0.27], [0.4, -0.22], [0.42, 0.25]].forEach(([x, y]) => pearl(c, x, y, 0.024)); sparks(c, [[-0.6, 0.16, 0.036], [0.5, -0.05, 0.034], [-0.34, 0.31, 0.036], [0.3, -0.34, 0.036]], sp.aura);
      },
      // ---- the weather
      mvrainbow: spirit('rainbow', 'snapper', { h: 0.15, dor: null, anal: null }), mvthunder: spirit('thunder', 'jack', { h: 0.15 }), mvfrost: spirit('frost', 'disc', { h: 0.18 }), mvaurora: spirit('aurora', 'disc', { h: 0.17 }), mvcomet: spirit('comet', 'perch', { h: 0.14 }), mvghost: spirit('ghost', 'needle', { h: 0.065 }),
      mvblossom: spirit('blossom', 'disc', { h: 0.19 }, { petal: ['#ff6a8a', '#ffd8e0', '#ffd84a', 5] }), mvlantern: spirit('lantern', 'grouper', { h: 0.145 }, { lamp: (c, x, y) => { pearl(c, x, y, 0.055); dot(c, x, y, 0.03, 0.03, 'rgba(255,240,160,.7)'); } }), mvgolden: spirit('golden', 'puffer', { h: 0.165 }),
    };
  };

  const f = W.brush.row('maldives');
  const fish = [
    f('mvpowder', 1, ['Powder Blue Tang', 'Cá Đuôi Gai Xanh Phấn'], [0.1, 0.6], ['#3a8ae0', '#7ac8ff', '#c8f0ff', '#5ab0f0', '#ffffff']),
    f('mvblackfoot', 1, ['Maldives Anemonefish', 'Cá Hề Maldives'], [0.01, 0.08], ['#e87a2a', '#ffb05a', '#ffe8c0', '#ff9a3a', '#ffe0a8']),
    f('mvbluestripe', 1, ['Bluestripe Snapper', 'Cá Hồng Sọc Lam'], [0.1, 0.7], ['#e8b01a', '#ffd84a', '#fff8d8', '#ffc82a', '#fff0a0']),
    f('mvfusilier', 1, ['Lagoon Fusilier', 'Cá Miền Đầm Phá'], [0.1, 0.8], ['#2a7ad8', '#6ac0ff', '#f0faff', '#4a9ae8', '#c0e8ff']),
    f('mvcollare', 1, ['Collared Butterflyfish', 'Cá Bướm Cổ Trắng'], [0.05, 0.3], ['#6a5a44', '#b8a07a', '#f0e0b8', '#c8b48a', '#fff4d8']),
    f('mvchromis', 1, ['Green Chromis', 'Cá Thia Xanh Lục'], [0.01, 0.06], ['#2ab0a0', '#8af0d8', '#e8fff8', '#5ad8c4', '#d8fff4']),
    f('mvcleaner', 1, ['Cleaner Wrasse', 'Cá Dọn Vệ Sinh'], [0.01, 0.05], ['#5ab0f0', '#c0ecff', '#ffffff', '#3a9ae0', '#c8f0ff']),
    f('mvlemon', 1, ['Lemon Damsel', 'Cá Thia Chanh'], [0.01, 0.06], ['#f0b81a', '#ffe64a', '#fffbd0', '#ffd82a', '#fff8b0']),
    f('mvsweetlips', 2, ['Oriental Sweetlips', 'Cá Kẽm Sọc Môi Dày'], [0.3, 3], ['#e8e0b0', '#fffdf0', '#ffffff', '#ffc82a', '#fff0a0']),
    f('mvregal', 2, ['Regal Angelfish', 'Cá Thần Tiên Hoàng Gia'], [0.1, 0.7], ['#e8901a', '#ffc03a', '#ffe8a0', '#ffc82a', '#fff0a0']),
    f('mvhind', 2, ['Coral Hind', 'Cá Mú San Hô Đỏ'], [0.4, 4], ['#c8281a', '#ff6a3a', '#ffc8a0', '#e83a24', '#ffa07a']),
    f('mvcoco', 2, ['Coconut Cocktail Fish', 'Cá Cocktail Dừa'], [0.4, 2.5], ['#6a3f1c', '#9a6230', '#ffffff', '#3aa84a', '#c8f89a']),
    f('mvsand', 2, ['Sandcastle Fish', 'Cá Lâu Đài Cát'], [0.5, 4], ['#d8a860', '#f8dca0', '#fff4d8', '#ff8a6a', '#ffe0c8']),
    f('mvfloat', 2, ['Holiday Float Fish', 'Cá Phao Bơi Mùa Hè'], [0.2, 1.8], ['#c83a6a', '#ff7a9a', '#ffffff', '#ffc83a', '#fff4b0']),
    f('mvvilla', 3, ['Water Villa Fish', 'Cá Biệt Thự Trên Nước'], [3, 20], ['#d8a870', '#f8e4c0', '#ffffff', '#3ac0d0', '#d8fff8']),
    f('mvplane', 3, ['Seaplane Fish', 'Cá Thủy Phi Cơ'], [3, 18], ['#c8d8e8', '#f4f8ff', '#ffffff', '#e8483a', '#ffb0a0']),
    f('mvglow', 3, ['Sea of Stars Fish', 'Cá Biển Sao'], [0.1, 1], ['#0c1c50', '#1c3a90', '#7af0ff', '#3ae0ff', '#e0ffff'], {}, { ph: ['night'], or: { wx: ['meteor', 'aurora'] } }),
    f('mvconch', 3, ['Conch Shell Fish', 'Cá Vỏ Ốc Tù Và'], [0.5, 4], ['#d8804a', '#ffc894', '#fff4e4', '#ff9a8a', '#fff0d8']),
    f('mveagle', 3, ['Lagoon Eagle Ray', 'Đuối Ó Đầm Phá'], [20, 120], ['#1c3a5a', '#3a6a94', '#f0f8ff', '#2a5078', '#8ac0e0'], { art: 'raray', kind: 'eagle', ray: 1 }),
    f('mvrua', 4, ['Hawksbill of the Reef', 'Đồi Mồi Rạn San Hô'], [40, 80], ['#5a7a34', '#a0c468', '#fff8d0', '#6a9040', '#d8f0a0'], { aura: '#e0ffb0' }),
    f('mvdhoni', 4, ['Painted Dhoni Fish', 'Cá Thuyền Dhoni'], [6, 40], ['#1a8aa0', '#3ac8d0', '#fff4d8', '#ff8a5a', '#ffe8c0'], { aura: '#b8fff0' }),
    f('mvwhaleshark', 4, ['Whale Shark of Ari Atoll', 'Cá Nhám Voi Đảo Ari'], [4000, 15000], ['#1f4a78', '#4a88b8', '#f0faff', '#1f4a78', '#7ab4d8'], { aura: '#b0ecff' }),
    f('mvmanta', 4, ['Manta of Hanifaru Bay', 'Đuối Manta Vịnh Hanifaru'], [400, 1500], ['#141c34', '#2f4468', '#ffffff', '#1c2a48', '#5a7aa8'], { art: 'raray', kind: 'manta', ray: 1, aura: '#a8e0ff' }),
    f('mvprincess', 5, ['Pearl Princess of the Lagoon', 'Công Chúa Ngọc Trai Đầm Phá'], [30, 90], ['#1a9aa8', '#4ae0d0', '#f0fff0', '#ff9ab8', '#fff0f4'], { scales: '#1a8a9a', hair: '#e0486a', hair2: '#ffb09a', iris: '#2ab0a0', aura: '#c0fff4' }, { ph: ['dawn', 'day'], or: { wx: ['rainbow', 'petals'] } }),
    f('mvisland', 5, ['Old Island Turtle', 'Cụ Rùa Cõng Đảo'], [900, 4000], ['#2a8a78', '#6ad0b0', '#f8ffd8', '#3a9a88', '#c8ffe0'], { aura: '#b8fff0' }, { ph: ['day', 'dusk'], or: { wx: ['fog', 'wind'] } }),
    f('mvclam', 5, ['Pearl Child\u2019s Giant Clam', 'Sò Khổng Lồ Bé Ngọc Trai'], [120, 330], ['#7a5ac8', '#b8a0f4', '#ffffff', '#5a8af0', '#d8f0ff'], { aura: '#ffd0f4' }, { ph: ['night', 'dawn'], or: { wx: ['petals', 'rain'] } }),
    f('mvhorse', 5, ['Blue Tide Seahorse', 'Cá Ngựa Thủy Triều Xanh'], [10, 50], ['#1a4ab0', '#3aa0f0', '#c8ffff', '#3ae0ff', '#f0ffff'], { aura: '#8af4ff' }, { ph: ['night'], or: { wx: ['aurora', 'meteor', 'storm'] } }),
    { ...f('mvghostray', 6, ['Ghost Ray of the Outer Reef', 'Đuối Ma Rạn Ngoài'], [6000, 26000], ['#5a7af0', '#a8e8ff', '#ffffff', '#8af0ff', '#ffffff'], { sz: 2.6, aura: '#b0f8ff' }), sk: 'whirl' },
    ...W.brush.spirits(f, 'mv', {
      rainbow: [['Atoll Rainbow Snapper', 'Cá Hồng Cầu Vồng Đảo'], [0.8, 7]], thunder: [['Monsoon Thunder Trevally', 'Cá Khế Sấm Gió Mùa'], [2, 18]], frost: [['Shaved Ice Angelfish', 'Cá Thần Tiên Đá Lạnh'], [0.4, 4]],
      aurora: [['Aurora Reef Angelfish', 'Cá Thần Tiên Cực Quang'], [0.4, 4]], comet: [['Shooting Star Damsel', 'Cá Thia Sao Rơi'], [0.1, 1]], ghost: [['Sea Mist Needlefish', 'Cá Kìm Sương Biển'], [0.2, 2]],
      blossom: [['Hibiscus Butterflyfish', 'Cá Bướm Dâm Bụt'], [0.2, 2]], lantern: [['Pearl Lamp Grouper', 'Cá Mú Đèn Ngọc'], [1, 9]], golden: [['White Sand Puffer', 'Cá Nóc Cát Vàng Maldives'], [0.4, 4]],
    }),
  ];
  W.add({
    maps: {
      maldives: {
        icon: '🏝️', n: ['Maldives', 'Maldives'], d: ['Water villas over a lagoon that shines at night', 'Biệt thự trên mặt nước, đầm phá phát sáng về đêm'],
        wx: [['clear', 27], ['rain', 12], ['wind', 11], ['rainbow', 10], ['storm', 8], ['petals', 7], ['firework', 6], ['meteor', 6], ['fog', 5], ['sand', 4], ['aurora', 2], ['snow', 2]],
        feat: ['🏝️', 'Keeper of a Thousand Islands', 'Người Giữ Ngàn Đảo'], track: 'boss-shark',
        water: { night: ['#1f7a9a', '#125a80', '#0a3560', '#051c40'], dawn: ['#ffe0d0', '#b8e0dc', '#5ab8c8', '#2a7aa0'], day: ['#c0fff0', '#5af0e0', '#1fc0d8', '#1480b8'], dusk: ['#ffc09a', '#f090a0', '#8a78c0', '#2c4a88'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.mvprincess': 'Swims at dawn and by day, or under rainbows and falling petals', 'perk.mvisland': 'Drifts by day and at dusk, or in fog and wind', 'perk.mvclam': 'Opens by night and at dawn, or in rain and falling petals', 'perk.mvhorse': 'Glows by night, or in storms, auroras and falling stars' },
      vi: { 'perk.mvprincess': 'Bơi lúc bình minh, ban ngày hoặc khi có cầu vồng, hoa rơi', 'perk.mvisland': 'Trôi vào ban ngày, hoàng hôn hoặc khi có sương, gió', 'perk.mvclam': 'Hé mở ban đêm, bình minh hoặc khi có mưa, hoa rơi', 'perk.mvhorse': 'Phát sáng ban đêm hoặc khi có bão, cực quang, mưa sao băng' },
    },
    art,
    swim: { mvprincess: ['body', 0.028, 0.5, 0.8], mvisland: ['bob', 0.026], mvclam: ['bob', 0.03], mvhorse: ['bob', 0.034], mvghostray: ['ray', 0.04, 0.6, 0.8], mvcoco: ['bob', 0.03], mvsand: ['bob', 0.03], mvfloat: ['bob', 0.034], mvvilla: ['bob', 0.03], mvplane: ['bob', 0.034], mvglow: ['bob', 0.03], mvconch: ['bob', 0.03], mvrua: ['bob', 0.03], mvdhoni: ['bob', 0.034], mvwhaleshark: ['body', 0.022, 0.6, 0.7] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

// Pixel Fishing map pack: a Norwegian fjord (map 'norway', fish nw…). Tools: world-brush.js, world-kinds.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush || !W.brush.kinds) require('./world-kinds.js');
  const TAU = Math.PI * 2;
  const { land: G } = W.brush;
  const { mix, poly, blob } = G;

  // ================================================================ the scene
  // one wall of the fjord from x0 to x1: P = [u, height] along the top; snow above, green slopes below, falls at the given u
  function wall(c, E, x0, x1, T, seed, o) {
    const { HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const r = K.rng(seed);
    const X = u => x0 + (x1 - x0) * u;
    const top = u => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < u) i++; const [p, q] = [T[i], T[i + 1]]; return (p[1] + ((q[1] - p[1]) * (u - p[0])) / (q[0] - p[0])) * s; };
    const shape = () => { c.beginPath(); c.moveTo(X(T[0][0]), HZ + 3); T.forEach(([u, y]) => c.lineTo(X(u), HZ - y * s)); c.lineTo(X(T[T.length - 1][0]), HZ + 3); c.closePath(); };
    const hi = Math.max(...T.map(p => p[1])) * s;
    c.save();
    shape();
    c.fillStyle = K.lin(c, HZ - hi, HZ, [[0, a(mix(o.rock, '#ffffff', 0.15))], [0.45, a(o.rock)], [0.75, a(o.green)], [1, a(mix(o.green, '#20402a', 0.25))]]);
    c.fill();
    c.clip();
    // facets: light on one side of every rib
    for (let i = 0; i < 13; i++) { const u = (i + 0.4) / 13; const y = top(u); const w = ((x1 - x0) / 13) * 1.1; poly(c, K.rgba(a(i % 2 ? '#ffffff' : '#1c3450'), i % 2 ? 0.1 : 0.16), X(u), HZ - y, X(u) + w * 0.75, HZ - y * 0.55, X(u) + w * 0.4, HZ, X(u) - w * 0.35, HZ, X(u) - w * 0.06, HZ - y * 0.5); }
    // snow: follows the top line, with ragged feet
    if (o.snow) { c.fillStyle = a('#ffffff'); c.beginPath(); c.moveTo(X(0), HZ - hi - 20); c.lineTo(X(1), HZ - hi - 20); for (let i = 40; i >= 0; i--) { const u = i / 40; c.lineTo(X(u), HZ - Math.max(top(u) - (6 + (i % 3) * 7 + r() * 5) * s, o.snow * s + (i % 2) * 6 * s)); } c.fill(); }
    c.restore();
    (o.falls || []).forEach(([u, k]) => {
      const x = X(u); const y = HZ - top(u) * k; const b = (o.fw || 3) * s;
      c.fillStyle = K.lin(c, y, HZ, [[0, K.rgba(a('#ffffff'), 0.95)], [1, K.rgba(a('#d8f4ff'), 0.9)]]);
      c.beginPath(); c.moveTo(x - b * 0.4, y); c.quadraticCurveTo(x + b * 1.4, (y + HZ) / 2 - 8 * s, x - b * 0.7, HZ + 2); c.lineTo(x + b * 1.7, HZ + 2); c.quadraticCurveTo(x + b * 2.6, (y + HZ) / 2 - 8 * s, x + b * 0.5, y); c.fill();
      K.ell(c, x + b * 0.4, HZ, b * 3.4, b * 0.9, K.rgba(a('#ffffff'), 0.65));
    });
  }
  function far(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    // the head of the fjord, blue with distance
    const L = [w * 0.24, HZ + 2, w * 0.36, HZ - 52 * s, w * 0.41, HZ - 44 * s, w * 0.48, HZ - 78 * s, w * 0.53, HZ - 60 * s, w * 0.6, HZ - 70 * s, w * 0.67, HZ - 42 * s, w * 0.78, HZ + 2];
    poly(c, K.lin(c, HZ - 80 * s, HZ, [[0, a('#a8c4e0')], [1, a('#c8dcec')]]), ...L);
    [[0.36, 52, 16], [0.48, 78, 24], [0.6, 70, 20]].forEach(([u, y, q]) => { const x = w * u; poly(c, a('#f4faff'), x - q * 0.62 * s, HZ - (y - q * 0.95) * s, x, HZ - y * s, x + q * 0.55 * s, HZ - (y - q * 0.8) * s, x + q * 0.2 * s, HZ - (y - q * 0.55) * s, x - q * 0.1 * s, HZ - (y - q * 1.1) * s); });
  }
  function near(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const k = Math.max(1, w / (900 * s));
    const lw = Math.min(w * 0.46, 420 * s * k);
    const rw = Math.min(w * 0.44, 400 * s * k);
    wall(c, E, -12, lw, [[0, 128], [0.12, 140], [0.24, 122], [0.36, 126], [0.46, 96], [0.6, 84], [0.72, 52], [0.86, 26], [1, 0]], 814, { rock: '#7a90a4', green: '#5a9a62', snow: 104, falls: [[0.3, 0.9], [0.66, 0.92]] });
    wall(c, E, w - rw, w + 12, [[0, 0], [0.1, 30], [0.22, 62], [0.34, 74], [0.44, 112], [0.52, 116], [0.6, 113], [0.74, 142], [0.86, 126], [1, 134]], 1030, { rock: '#71879e', green: '#4f9068', snow: 108, falls: [[0.4, 0.9], [0.45, 0.8], [0.68, 0.86]] });
    // pines along both shores
    const r = K.rng(99);
    const tree = (x, y, z) => { const q = a(r() < 0.5 ? '#2f6a4a' : '#3d7a52'); for (let i = 0; i < 3; i++) poly(c, q, x - (5 - i * 1.2) * z, y - (3 + i * 5) * z, x, y - (12 + i * 5) * z, x + (5 - i * 1.2) * z, y - (3 + i * 5) * z); c.fillStyle = a('#6a4a34'); c.fillRect(x - 0.7 * z, y - 3 * z, 1.4 * z, 4 * z); };
    for (let i = 0; i < E.more(20); i++) { const u = r(); tree(u * lw * 0.86, HZ - r() * 5 * s, (0.75 + r() * 0.5) * s); tree(w - u * rw * 0.84, HZ - r() * 5 * s, (0.75 + r() * 0.5) * s); }
    // fishermen's cabins on stilts
    const cabin = (x, z, q) => { G.lampAt(c, E, x + 11 * z, HZ - 10 * z, 24 * z); c.fillStyle = a('#6a5444'); for (let i = 0; i < 4; i++) c.fillRect(x + (1 + i * 6.4) * z, HZ - 5 * z, 1.4 * z, 8 * z); c.fillRect(x - 3 * z, HZ - 5.4 * z, 29 * z, 1.8 * z); c.fillStyle = K.lin(c, HZ - 20 * z, HZ - 5 * z, [[0, a(mix(q, '#ffffff', 0.12))], [1, a(q)]]); c.beginPath(); c.moveTo(x, HZ - 5 * z); c.lineTo(x, HZ - 16 * z); c.lineTo(x + 11 * z, HZ - 25 * z); c.lineTo(x + 22 * z, HZ - 16 * z); c.lineTo(x + 22 * z, HZ - 5 * z); c.fill(); c.strokeStyle = a('#4a5464'); c.lineWidth = 2.4 * z; c.beginPath(); c.moveTo(x - 2 * z, HZ - 14.6 * z); c.lineTo(x + 11 * z, HZ - 25.4 * z); c.lineTo(x + 24 * z, HZ - 14.6 * z); c.stroke(); [[3.4, 14], [13.4, 14]].forEach(([d, y]) => { c.fillStyle = a('#ffffff'); c.fillRect(x + d * z, HZ - y * z, 5.4 * z, 5.6 * z); c.fillStyle = E.dark ? '#ffd880' : a('#6a9ab8'); c.fillRect(x + (d + 0.8) * z, HZ - (y - 0.8) * z, 1.6 * z, 4 * z); c.fillRect(x + (d + 3) * z, HZ - (y - 0.8) * z, 1.6 * z, 4 * z); }); };
    const z = Math.min(s, w / 380);
    [['#d03a34', 0.06], ['#e8a83a', 0.27], ['#d03a34', 0.44]].forEach(([q, u]) => cabin(lw * u, z * 1.05, q));
    [['#d03a34', 0.8], ['#f4f0e4', 0.58], ['#c83430', 0.36]].forEach(([q, u]) => cabin(w - rw * u, z, q));
  }
  function front(c, E) {
    const long = (x, y, z) => G.boat(c, E, x, y, z, '#a8663a', '#ffd070', (g, a) => { g.fillStyle = a('#6a4428'); g.fillRect(-1, -46, 2, 46); g.fillRect(-19, -43, 38, 1.8); for (let i = 0; i < 6; i++) { g.fillStyle = a(i % 2 ? '#ffffff' : '#e0443a'); g.beginPath(); g.moveTo(-18 + i * 6, -42); g.lineTo(-12 + i * 6, -42); g.quadraticCurveTo(-9 + i * 6.2, -28, -12.6 + i * 6.2, -13); g.lineTo(-18.8 + i * 6.2, -13); g.quadraticCurveTo(-15 + i * 6.2, -28, -18 + i * 6, -42); g.fill(); } g.strokeStyle = a('#a8663a'); g.lineWidth = 3.4; g.beginPath(); g.moveTo(-32, -2); g.quadraticCurveTo(-43, -8, -39, -20); g.quadraticCurveTo(-37, -25, -42, -25); g.stroke(); g.beginPath(); g.moveTo(32, -2); g.quadraticCurveTo(42, -8, 38, -19); g.stroke(); ['#ffc83a', '#3a8ac8', '#e0443a', '#ffc83a', '#3a8ac8'].forEach((q, i) => { g.fillStyle = a(q); g.beginPath(); g.arc(-20 + i * 10, 0, 4.2, 0, TAU); g.fill(); g.fillStyle = a('#f4f0e4'); g.beginPath(); g.arc(-20 + i * 10, 0, 1.4, 0, TAU); g.fill(); }); });
    const ferry = (x, y, z) => G.boat(c, E, x, y, z, '#2a5a94', '#ffffff', (g, a) => { g.fillStyle = a('#ffffff'); g.fillRect(-26, -13, 50, 14); g.fillRect(-14, -21, 28, 9); for (let i = 0; i < 6; i++) { g.fillStyle = E.dark ? '#ffe08a' : a('#5a8ab0'); g.fillRect(-23 + i * 8, -9.6, 5, 4.6); if (i < 3) g.fillRect(-11 + i * 8, -18.6, 5, 4); } g.fillStyle = a('#e0443a'); g.fillRect(-3, -30, 7, 10); G.lampAt(g, E, 0, -10, 34); });
    G.fleet(E, [[0.5, 44, 0.85, 0, long], [0.62, 18, 0.42, 0, ferry], [0.3, 78, 0.6, 1000, ferry]]);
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
    // a pair of curved horns for a helmet
    const horns = (c, x, y, z, d = 0.15) => [-1, 1].forEach(t => { blob(c, '#c8a878', x + t * d * z, y + 0.03 * z, x + t * (d + 0.1) * z, y - 0.02 * z, x + t * (d + 0.115) * z, y - 0.15 * z, x + t * (d + 0.055) * z, y - 0.07 * z, x + t * (d - 0.01) * z, y - 0.045 * z); blob(c, '#fff4dc', x + t * d * z, y + 0.015 * z, x + t * (d + 0.082) * z, y - 0.025 * z, x + t * (d + 0.108) * z, y - 0.135 * z, x + t * (d + 0.05) * z, y - 0.062 * z, x + t * (d - 0.005) * z, y - 0.035 * z); });
    const helmet = (c, x, y, z, q = '#b8c8dc') => { horns(c, x, y, z); const b = () => { c.beginPath(); c.ellipse(x, y + 0.03 * z, 0.165 * z, 0.15 * z, 0, Math.PI, TAU); c.closePath(); }; b(); c.fillStyle = rad(c, x - 0.05 * z, y - 0.08 * z, 0.24 * z, '#ffffff', q, shade(q, 0.68)); c.fill(); box(c, x - 0.018 * z, y - 0.12 * z, 0.036 * z, 0.14 * z, 0.01 * z, '#e8b03a'); box(c, x - 0.175 * z, y + 0.005 * z, 0.35 * z, 0.045 * z, 0.018 * z, '#e8b03a'); [-0.12, -0.06, 0, 0.06, 0.12].forEach(d => dot(c, x + d * z, y + 0.027 * z, 0.011 * z, 0.011 * z, '#fff4c0')); };
    const cross = (c, x, y, r, q) => { for (let i = 0; i < 8; i++) { const a = i * 0.785; P(c, q, x, y, x + Math.cos(a - 0.3) * r * 0.6, y + Math.sin(a - 0.3) * r * 0.6, x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(a + 0.3) * r * 0.6, y + Math.sin(a + 0.3) * r * 0.6); } };
    const long = (c, x, y, z) => put(c, x, y, 0, z, () => { box(c, -0.008, -0.26, 0.016, 0.25, 0.004, '#6a4428'); for (let i = 0; i < 4; i++) P(c, i % 2 ? '#ffffff' : '#e0443a', -0.1 + i * 0.05, -0.25, -0.05 + i * 0.05, -0.25, -0.045 + i * 0.05, -0.08, -0.1 + i * 0.05, -0.08); blob(c, '#a8663a', -0.2, -0.03, -0.12, -0.01, 0.12, -0.01, 0.2, -0.03, 0.13, 0.065, -0.13, 0.065); line(c, '#a8663a', 0.022, -0.19, -0.01, -0.25, -0.06, -0.22, -0.13); line(c, '#a8663a', 0.022, 0.19, -0.01, 0.25, -0.05, 0.23, -0.11); ['#ffc83a', '#3a8ac8', '#ffc83a'].forEach((q, i) => dot(c, -0.08 + i * 0.08, 0.012, 0.027, 0.027, q)); });
    return {
      // ---- the fjord
      nwsild: fish('herring', { h: 0.092, sa: 0.5 }),
      nwbrisling: fish('herring', { h: 0.075, x: [-0.38, 0.26], marks: M => M.run('#ffe08a', 0.016, 0.12, 0.24, 1) }),
      nwsei: fish('cod', { h: 0.115, tail: ['fork', 0.17, 0.14], marks: M => M.run('rgba(255,255,255,.95)', 0.014, 0.15, 0.26, 1) }),
      nwbergnebb: fish('snapper', { h: 0.125, tail: ['round', 0.15, 0.11], dor: [[0.24, 0.88, 0.075, 0.45, 17]], marks: both(spots(8, 0.01, '#fff0c0'), M => { dot(M.c, ...M.T(0.95, 0.55), 0.025, 0.022, '#2a1c24'); dot(M.c, ...M.T(0.3, 1.0), 0.03, 0.016, '#2a1c24'); }) }),
      nwberggylt: fish('perch', { h: 0.145, p: 'blunt', tail: ['round', 0.17, 0.13], dor: [[0.24, 0.88, 0.085, 0.45, 18]], sa: 0.8, rows: 6, marks: spots(26, 0.013, '#e8ffd0', 0.95, -0.8) }),
      nwlodde: fish('trout', { h: 0.075, sc: 0, marks: M => M.run('rgba(180,255,214,.8)', 0.016, 0.25, 0.24, 1) }),
      nwkutling: fish('goby', { h: 0.095, dor: [[0.27, 0.42, 0.16, 0.4, 6], [0.46, 0.86, 0.09, 0.6, 12]], marks: spots(15, 0.024, 'rgba(18,20,34,.5)', 0.9, -0.3) }),
      nwpout: fish('cod', { h: 0.1, eye: [0.13, 0.35, 0.034, '#f0f8ff'], marks: M => dot(M.c, ...M.T(0.28, 0.1), 0.017, 0.017, '#2a2430') }),
      // ---- uncommon
      nwskrei: fish('cod', { h: 0.15, marks: both(spots(32, 0.016, 'rgba(110,84,40,.55)', 0.95, -0.3), M => M.run('#ffffff', 0.014, 0.2, 0.26, 1)) }),
      nwhyse: fish('cod', { h: 0.13, dor: [[0.27, 0.38, 0.15, 0.8, 7], [0.43, 0.62, 0.075, 0.5, 9], [0.65, 0.84, 0.06, 0.5, 8]], marks: both(M => dot(M.c, ...M.T(0.33, 0.1), 0.034, 0.04, 'rgba(30,30,48,.75)'), M => M.run('#2a2c40', 0.01, 0.3, 0.26, 1)) }),
      nwuer: fish('grouper', { h: 0.155, eye: [0.13, 0.42, 0.036, '#ffe08a'], tail: ['cut', 0.16, 0.14], dor: [[0.24, 0.64, 0.12, 0.3, 11, , , 0.3], [0.66, 0.86, 0.1, 0.6, 9]], sa: 0.5 }),
      nwcuckoo: fish('perch', { h: 0.12, p: 'long', tail: ['round', 0.17, 0.13], dor: [[0.24, 0.9, 0.085, 0.5, 18]], anal: [[0.56, 0.9, 0.07, 0.6, 11]], marks: both(runs([0.72, 0.03, '#1c6af0'], [0.3, 0.026, '#3a9aff'], [-0.12, 0.022, '#5ac0ff']), M => { [0.1, 0.45].forEach(k => line(M.c, '#1c6af0', 0.016, ...M.T(0.05, k), ...M.T(0.14, k + 0.12), ...M.T(0.24, k))); }) }),
      nwbrunost: (c, sp) => { heartTail(c, 0.25, 0.04, 1.1, '#e0443a', '#ffd0b8'); P(c, shade(sp.body, 1.25), -0.31, -0.14, -0.2, -0.27, 0.3, -0.27, 0.21, -0.14); P(c, sp.top, 0.21, -0.14, 0.3, -0.27, 0.3, 0.1, 0.21, 0.24); box(c, -0.31, -0.145, 0.525, 0.385, 0.035, rad(c, -0.15, -0.05, 0.45, shade(sp.body, 1.18), sp.body, shade(sp.body, 0.86))); put(c, -0.13, -0.22, -0.08, 1, () => { blob(c, '#f4d8a0', -0.13, 0.0, -0.03, -0.045, 0.1, -0.03, 0.13, 0.02, 0.0, 0.03); line(c, '#c89a5a', 0.008, -0.1, 0.0, 0.0, -0.018, 0.1, 0.0); }); box(c, 0.03, -0.33, 0.2, 0.05, 0.01, '#d8e4f0'); box(c, 0.2, -0.325, 0.16, 0.038, 0.018, '#a8663a'); line(c, '#ffffff', 0.008, 0.05, -0.305, 0.2, -0.305); face(c, 'happy', -0.08, 0.04, 1.15); sideFin(c, 0.12, 0.12, '#e0443a', '#ffd0b8', 1.1); },
      nwgenser: (c, sp) => {
        // a knitted jumper pattern on a plump fish
        fan(c, 0.24, 0.0, -0.7, 0.7, 0.23, '#ffffff', { n: 9, tip: '#ff9a94', ta: 1, notch: 0.15, root: 0.05 }); const b = () => trace(c, [-0.37, 0.02, -0.27, -0.2, -0.02, -0.26, 0.2, -0.13, 0.27, 0.0, 0.2, 0.13, -0.02, 0.26, -0.27, 0.22]); b(); c.fillStyle = rad(c, -0.1, -0.1, 0.42, shade(sp.body, 1.18), sp.body, sp.top); c.fill(); within(c, b, () => { box(c, 0.02, -0.3, 0.13, 0.6, 0, '#ffffff'); [-0.18, -0.06, 0.06, 0.18].forEach(y => cross(c, 0.085, y, 0.055, sp.body)); [-0.01, 0.18].forEach(x => { for (let i = 0; i < 13; i++) P(c, i % 2 ? '#ffffff' : '#2a3a6a', x - 0.014, -0.26 + i * 0.043, x, -0.28 + i * 0.043, x + 0.014, -0.26 + i * 0.043, x, -0.24 + i * 0.043); }); for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) dot(c, -0.33 + i * 0.055, -0.22 + j * 0.055, 0.008, 0.008, 'rgba(255,255,255,.55)'); }); fan(c, 0.02, -0.24, -2.1, -0.9, 0.12, '#ffffff', { n: 7, tip: '#ff9a94', ta: 1, root: 0.07 }); face(c, 'happy', -0.18, 0.03, 1.05); sideFin(c, 0.02, 0.14, '#2a3a6a', '#a8c0f0', 1); },
      // ---- rare
      nwwolf: fish('eel', { p: 'blunt', h: 0.125, x: [-0.45, 0.34], wave: 0.02, tail: ['round', 0.12, 0.07], dor: [[0.24, 0.95, 0.09, 0.5, 26]], anal: [[0.5, 0.95, 0.06, 0.6, 16]], pec: [0.26, -0.3, 0.19], eye: [0.1, 0.5, 0.026, '#ffe08a'], marks: bars(9, 0.28, 0.92, 0.034, 'rgba(24,40,64,.6)', 1, -0.2), over: c => { line(c, '#2a3a50', 0.014, -0.45, 0.02, -0.4, 0.045, -0.34, 0.03); [-0.43, -0.4, -0.365].forEach((x, i) => P(c, '#ffffff', x - 0.012, 0.028 + i * 0.004, x + 0.012, 0.03 + i * 0.004, x, 0.065)); } }),
      nwvaffel: (c, sp) => {
        // heart waffles in a ring, jam and cream on top
        fan(c, 0.24, 0.02, -0.65, 0.65, 0.22, '#e83a5a', { n: 7, tip: '#ffd0c8', ta: 1, notch: 0.2, root: 0.05 }); for (let i = 0; i < 5; i++) put(c, 0, 0, i * 1.257 - 1.57, 1, () => { [[1, sp.top], [0.9, sp.body]].forEach(([k, q]) => { c.fillStyle = q; c.beginPath(); c.moveTo(0.02, 0); c.bezierCurveTo(0.1, -0.2 * k, 0.3 * k, -0.19 * k, 0.27 * k, 0); c.bezierCurveTo(0.3 * k, 0.19 * k, 0.1, 0.2 * k, 0.02, 0); c.fill(); }); [0.1, 0.16, 0.22].forEach(x => line(c, rgba(sp.top, 0.75), 0.012, x, -0.1, x, 0.1)); [-0.06, 0, 0.06].forEach(y => line(c, rgba(sp.top, 0.75), 0.012, 0.06, y * 0.7, 0.25, y)); }); dot(c, 0, 0, 0.165, 0.15, '#fff8e8'); dot(c, -0.01, -0.005, 0.15, 0.135, rad(c, -0.05, -0.05, 0.2, '#ffffff', '#fffaf0', '#ffe8d0')); [[-0.08, -0.13], [0.03, -0.155], [0.12, -0.08]].forEach(([x, y], i) => { dot(c, x, y, 0.042, 0.038, '#d8203a'); dot(c, x - 0.012, y - 0.013, 0.013, 0.01, '#ffb0b8'); if (i === 1) leaf(c, x, y - 0.03, -0.7, 0.07, 0.022, '#3a9a4a', '#a8e88a'); }); face(c, 'happy', -0.02, 0.02, 0.98); sideFin(c, 0.14, 0.13, '#e83a5a', '#ffd0c8', 1);
      },
      nwrorbu: (c, sp) => {
        // a red cabin with grass on its roof
        lamp(c, 0, 0, 0.42, '#ffd08a'); heartTail(c, 0.27, 0.06, 1.1, '#ffffff', '#ffb0a8'); [-0.2, -0.07, 0.07, 0.2].forEach(x => box(c, x - 0.014, 0.2, 0.028, 0.12, 0.006, '#8a6448')); box(c, -0.3, 0.195, 0.6, 0.032, 0.01, '#a87a54'); P(c, grad(c, 0, -0.25, 0, 0.2, shade(sp.body, 1.12), sp.body, sp.top), -0.25, 0.2, -0.25, -0.08, 0, -0.27, 0.25, -0.08, 0.25, 0.2); for (let i = 0; i < 8; i++) line(c, rgba(sp.top, 0.5), 0.008, -0.2 + i * 0.058, -0.1, -0.2 + i * 0.058, 0.19); line(c, '#6a9a44', 0.075, -0.31, -0.06, 0, -0.295); line(c, '#6a9a44', 0.075, 0, -0.295, 0.31, -0.06); line(c, '#9aca64', 0.03, -0.31, -0.08, 0, -0.315); line(c, '#9aca64', 0.03, 0, -0.315, 0.31, -0.08); [[-0.2, -0.17], [-0.08, -0.26], [0.1, -0.245], [0.22, -0.15]].forEach(([x, y], i) => bloom(c, x, y, 0.028, i % 2 ? '#ffffff' : '#ffd84a', '#ff9a3a', 5)); box(c, -0.052, -0.17, 0.104, 0.095, 0.012, '#ffffff'); box(c, -0.04, -0.158, 0.034, 0.071, 0.006, '#ffd86a'); box(c, 0.006, -0.158, 0.034, 0.071, 0.006, '#ffd86a'); face(c, 'smile', -0.04, 0.045, 1.2, '#2a6ab0'); sideFin(c, 0.15, 0.12, '#ffffff', '#ffb0a8', 1.1);
      },
      nwpuffin: (c, sp) => {
        // a puffin under water with a beak full of small fish
        fan(c, 0.27, 0.06, -0.5, 0.6, 0.2, sp.top, { n: 6, tip: '#7a8ab0', ta: 1, notch: 0.2, root: 0.04 }); [[0.26, 0.12, 0.7], [0.21, 0.16, 1.0]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.14, 0.05, '#ff7a2a', '#ffc07a')); leaf(c, 0.02, -0.08, -0.8, 0.32, 0.075, sp.top, '#5a6a94'); const S = through([[-0.18, 0.0, 0.12], [-0.02, 0.05, 0.165], [0.16, 0.07, 0.125], [0.31, 0.06, 0.05]], 60); flesh(c, S, sp); within(c, () => h.strip(c, S, -1, 1), () => blob(c, '#ffffff', -0.3, 0.04, 0.0, 0.05, 0.3, 0.1, 0.15, 0.26, -0.25, 0.26)); dot(c, -0.21, -0.05, 0.165, 0.155, sp.top); dot(c, -0.235, -0.03, 0.128, 0.118, '#f4f8ff'); blob(c, '#ff6a2a', -0.33, -0.11, -0.44, -0.08, -0.5, 0.01, -0.44, 0.055, -0.33, 0.06); blob(c, '#ffc83a', -0.33, -0.09, -0.385, -0.08, -0.395, 0.04, -0.33, 0.05); blob(c, '#4a6a9a', -0.32, -0.09, -0.352, -0.08, -0.355, 0.035, -0.32, 0.045); [0, 1, 2].forEach(i => { line(c, i % 2 ? '#a8d8f4' : '#d8f0ff', 0.026, -0.43 + i * 0.035, 0.04, -0.44 + i * 0.035, 0.1, -0.425 + i * 0.035, 0.15); }); P(c, '#ff8a2a', -0.28, -0.03, -0.24, -0.115, -0.195, -0.03); dot(c, -0.24, -0.055, 0.033, 0.036, '#1c1a2c'); dot(c, -0.25, -0.068, 0.012, 0.013, '#ffffff'); dot(c, -0.17, 0.015, 0.03, 0.019, 'rgba(255,130,150,.7)'); leaf(c, 0.02, 0.06, 0.95, 0.28, 0.08, sp.top, '#5a6a94');
      },
      nwmulte: (c, sp) => {
        // a cloudberry
        [-0.5, 0.05, 0.6].forEach(a => leaf(c, 0.2, 0, a, 0.26, 0.075, '#3a8a4a', '#c0f09a')); dot(c, -0.02, 0.0, 0.26, 0.24, sp.top); [[-0.17, -0.13], [-0.02, -0.19], [0.13, -0.13], [-0.23, 0.02], [-0.08, -0.05], [0.08, -0.04], [0.2, 0.01], [-0.17, 0.15], [-0.02, 0.1], [0.12, 0.13], [-0.02, 0.2]].forEach(([x, y]) => { dot(c, x, y, 0.105, 0.1, shade(sp.top, 1.05)); dot(c, x - 0.004, y - 0.005, 0.096, 0.091, rad(c, x - 0.035, y - 0.04, 0.14, '#fff0b0', sp.body, sp.top)); dot(c, x - 0.035, y - 0.04, 0.022, 0.016, 'rgba(255,255,255,.7)'); }); face(c, 'smile', -0.06, 0.03, 1.2, '#c8541a'); [-2.5, -2.0, -1.5, -1.0].forEach(a => leaf(c, 0.02, -0.21, a, 0.14, 0.04, '#3a8a4a', '#a8e08a')); sideFin(c, 0.12, 0.11, '#3a8a4a', '#c0f09a', 1.1);
      },
      // ---- epic
      nwskip: (c, sp) => {
        lamp(c, 0, -0.05, 0.5, '#ffd8a0'); [-0.35, 0.1, 0.5].forEach(a => leaf(c, 0.36, 0.07, a, 0.2, 0.058, '#3a8ac8', '#d0f0ff')); box(c, -0.02, -0.39, 0.03, 0.42, 0.008, '#7a4a2a'); for (let i = 0; i < 6; i++) { const x = -0.24 + i * 0.08; blob(c, i % 2 ? '#fff8ec' : '#e0443a', x, -0.36, x + 0.08, -0.36, x + 0.1, -0.2, x + 0.075, -0.05, x - 0.005, -0.05, x + 0.02, -0.2); } box(c, -0.27, -0.385, 0.53, 0.03, 0.012, '#8a5634'); star(c, 0.01, -0.21, 0.055, '#ffd04a', 0); const b = () => trace(c, [-0.44, -0.02, -0.2, 0.05, 0.2, 0.05, 0.42, -0.02, 0.33, 0.19, 0.12, 0.27, -0.16, 0.27, -0.36, 0.19]); b(); c.fillStyle = grad(c, 0, 0, 0, 0.28, shade(sp.body, 1.15), sp.body, sp.top); c.fill(); within(c, b, () => [0.13, 0.19].forEach(y => line(c, rgba(sp.top, 0.6), 0.01, -0.44, y - 0.04, 0, y + 0.02, 0.44, y - 0.04)));
        flesh(c, through([[-0.36, 0.05, 0.055], [-0.47, -0.05, 0.05], [-0.46, -0.17, 0.045]], 40), sp); dot(c, -0.47, -0.2, 0.082, 0.07, sp.body); blob(c, sp.body, -0.5, -0.24, -0.6, -0.2, -0.6, -0.15, -0.48, -0.14); [[-0.44, -0.9], [-0.47, -1.4]].forEach(([x, a]) => leaf(c, x, -0.25, a, 0.1, 0.028, '#ffd04a', '#fff0b0')); dot(c, -0.485, -0.215, 0.022, 0.025, '#2a1c1c'); dot(c, -0.492, -0.224, 0.008, 0.009, '#ffffff'); line(c, sp.top, 0.01, -0.59, -0.165, -0.54, -0.15, -0.5, -0.165); [['#ffc83a', -0.24], ['#3a8ac8', -0.12], ['#ffc83a', 0.14], ['#3a8ac8', 0.26]].forEach(([q, x]) => { dot(c, x, 0.065, 0.055, 0.055, '#7a4a2a'); dot(c, x, 0.065, 0.045, 0.045, q); dot(c, x, 0.065, 0.016, 0.016, '#fff4d8'); }); face(c, 'happy', 0.0, 0.15, 0.95); sparks(c, [[-0.34, -0.3, 0.034], [0.4, -0.24, 0.036]], sp.aura);
      },
      nwhest: (c, sp) => {
        // a fjord horse: cream coat, two-tone standing mane, a fish's tail
        lamp(c, 0, 0, 0.55, '#ffe8b0'); const S = through([[-0.16, 0.08, 0.1], [-0.02, 0.14, 0.13], [0.16, 0.12, 0.1], [0.3, 0.0, 0.06], [0.42, -0.1, 0.032]], 80); const e = S[79]; fan(c, e.x, e.y, -1.5, 0.45, 0.24, '#3a9ab8', { n: 8, tip: '#d0fff8', ta: 1, notch: 0.2, root: 0.04 }); flesh(c, S, sp); scales(c, S, sp.top, { t0: 0.42, t1: 0.97, rows: 6, a: 0.6, lit: 0.8 }); const N = through([[-0.08, 0.1, 0.115], [-0.17, -0.04, 0.088], [-0.24, -0.17, 0.075]], 50); flesh(c, N, sp); [[0.15, 0.95], [0.32, 0.95], [0.5, 0.95], [0.68, 0.95], [0.86, 0.95]].forEach(([t, k], i) => { const p = at(N, t); const [x, y] = off(p, -k); const [u, v] = off(p, k); const g = u > x ? [u, v] : [x, y]; leaf(c, g[0] - 0.02, g[1], -0.65 - i * 0.12, 0.13, 0.045, '#fff8e4', '#ffffff'); leaf(c, g[0] - 0.02, g[1], -0.65 - i * 0.12, 0.125, 0.016, '#4a3a34', '#6a5a50'); });
        [[-0.27, -1.9], [-0.19, -1.3]].forEach(([x, a]) => leaf(c, x, -0.24, a, 0.11, 0.034, sp.top, '#ffe8d0')); blob(c, sp.top, -0.16, -0.25, -0.28, -0.29, -0.38, -0.2, -0.49, -0.07, -0.44, 0.0, -0.34, -0.02, -0.2, -0.09); blob(c, sp.body, -0.17, -0.24, -0.28, -0.278, -0.375, -0.192, -0.478, -0.068, -0.434, -0.012, -0.34, -0.032, -0.2, -0.1); blob(c, '#fff4e0', -0.4, -0.1, -0.478, -0.068, -0.434, -0.012, -0.36, -0.03); dot(c, -0.45, -0.065, 0.011, 0.014, '#6a4a3a'); line(c, '#6a4a3a', 0.011, -0.44, -0.028, -0.41, -0.035, -0.385, -0.055); dot(c, -0.315, -0.175, 0.032, 0.037, '#2a1c1c'); dot(c, -0.325, -0.19, 0.012, 0.013, '#ffffff'); dot(c, -0.29, -0.1, 0.03, 0.018, 'rgba(255,130,120,.6)'); leaf(c, -0.25, -0.265, 2.75, 0.13, 0.036, '#fff8e4', '#ffffff'); line(c, '#e0443a', 0.026, -0.41, -0.15, -0.34, -0.09, -0.24, -0.08); [[-0.08, 0.17, 2.0], [0.06, 0.2, 1.3]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.18, 0.055, '#3a9ab8', '#d0fff8')); sparks(c, [[-0.52, -0.22, 0.034], [0.1, -0.24, 0.036], [0.48, 0.2, 0.034]], sp.aura);
      },
      nwkrabbe: (c, sp) => {
        // the red king crab, six long legs and two claws
        lamp(c, 0, 0, 0.52, '#ff9a7a'); [-1, 1].forEach(d => { [[0.12, 0.3, -0.1, 0.44, 0.14], [0.16, 0.33, 0.02, 0.42, 0.25], [0.12, 0.25, 0.14, 0.29, 0.33]].forEach(([x, a, b, u, v]) => { line(c, sp.top, 0.052, d * x, 0.05, d * a, b, d * u, v); line(c, sp.body, 0.034, d * x, 0.05, d * a, b, d * u, v); dot(c, d * a * 0.93, b + 0.012, 0.024, 0.022, '#ffd0b0'); }); line(c, sp.top, 0.06, d * 0.14, -0.05, d * 0.3, -0.06, d * 0.33, -0.16); line(c, sp.body, 0.042, d * 0.14, -0.05, d * 0.3, -0.06, d * 0.33, -0.16); const z = d < 0 ? 1.15 : 0.9; put(c, d * 0.34, -0.2, d * 0.25, z, () => { blob(c, sp.top, -0.075, 0.05, -0.09, -0.06, -0.035, -0.15, -0.02, -0.055, 0.03, -0.14, 0.085, -0.05, 0.07, 0.05); blob(c, sp.body, -0.062, 0.04, -0.075, -0.055, -0.04, -0.12, -0.02, -0.03, 0.03, -0.11, 0.07, -0.045, 0.056, 0.04); }); }); const b = () => trace(c, [-0.22, 0.04, -0.17, -0.12, 0.0, -0.18, 0.17, -0.12, 0.22, 0.04, 0.13, 0.17, -0.13, 0.17]); b(); c.fillStyle = rad(c, -0.06, -0.08, 0.32, shade(sp.body, 1.25), sp.body, sp.top); c.fill(); for (let i = 0; i < 9; i++) { const a = 3.4 + i * 0.31; const x = Math.cos(a) * 0.2; const y = Math.sin(a) * 0.155 + 0.01; P(c, '#ffd8b8', x - 0.018, y + 0.012, x * 1.2, y * 1.28, x + 0.018, y + 0.012); } [[-0.06, -0.1], [0.05, -0.12], [0.1, -0.06], [-0.12, -0.05]].forEach(([x, y]) => dot(c, x, y, 0.018, 0.015, '#ffc0a0')); face(c, 'smile', 0, 0.035, 1.15, '#8a2a2a'); P(c, '#ffd04a', -0.07, -0.17, -0.09, -0.26, -0.035, -0.215, 0, -0.28, 0.035, -0.215, 0.09, -0.26, 0.07, -0.17); gem(c, 0, -0.195, 0.017, '#3a9ae8'); sparks(c, [[-0.5, -0.1, 0.034], [0.5, -0.12, 0.034]], sp.aura);
      },
      nwsol: (c, sp) => {
        // the midnight sun, half gold and half blue night
        lamp(c, 0, 0, 0.62, '#ffb84a'); for (let i = 0; i < 14; i++) { const a = i * 0.4488; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.5) continue; leaf(c, Math.cos(a) * 0.22, Math.sin(a) * 0.21, a, i % 2 ? 0.17 : 0.12, 0.045, i % 2 ? '#ff9a2a' : '#ffc83a', '#fff4b0'); } [0, 1, 2, 3].forEach(i => veil(c, 0.2, -0.03 + i * 0.02, -0.5 + i * 0.33, 0.29, 0.045, ['#ff8a3a', '#ffc83a', '#ff9ac0', '#8a8af0'][i], { ph: i, tip: '#fff4d0', a: 1, end: 0.5, lines: 2, amp: 0.1 })); dot(c, 0, 0, 0.26, 0.25, sp.top); const b = () => { c.beginPath(); c.ellipse(0, 0, 0.25, 0.24, 0, 0, TAU); c.closePath(); }; b(); c.fillStyle = rad(c, -0.08, -0.08, 0.36, '#fff8c8', '#ffd84a', '#ff9a2a'); c.fill(); within(c, b, () => { P(c, '#5a6ad0', -0.3, 0.13, -0.17, 0.09, -0.08, 0.13, 0.03, 0.08, 0.14, 0.13, 0.3, 0.09, 0.3, 0.3, -0.3, 0.3); P(c, '#3a4aa8', -0.3, 0.2, -0.12, 0.16, 0.05, 0.2, 0.3, 0.16, 0.3, 0.3, -0.3, 0.3); [[-0.1, 0.17], [0.06, 0.15], [0.15, 0.19]].forEach(([x, y]) => dot(c, x, y, 0.008, 0.008, '#ffffff')); }); face(c, 'smile', -0.04, -0.03, 1.2, '#c8641a'); sideFin(c, 0.15, 0.05, '#ff9a2a', '#fff4b0', 1.1); sparks(c, [[-0.46, -0.24, 0.036], [0.44, 0.24, 0.034]], sp.aura);
      },
      // ---- legends
      nwhavfrue: (c, sp) => {
        lamp(c, -0.05, 0, 0.56, '#b0f0e8'); mermaid(c, sp, { tail: [[-0.14, 0.13, 0.082], [-0.02, 0.21, 0.09], [0.15, 0.2, 0.07], [0.29, 0.08, 0.05], [0.38, -0.03, 0.028]], fluke: 0.25, head: [-0.2, -0.1, 0.108], body: [-0.17, 0.08, 0.06, 0.07], arm: [-0.3, 0.07, -0.38, 0.04, -0.42, -0.02], arm2: [-0.05, 0.07, 0.01, 0.03, 0.0, -0.04], locks: [[0.4, 0.42, 1], [0.7, 0.4, 2], [1.0, 0.32, 3]], top: (g, x, y, w) => { P(g, '#d83a44', x - w, y - 0.03, x + w, y - 0.04, x + w * 1.05, y + 0.06, x - w * 1.05, y + 0.06); line(g, '#ffffff', 0.012, x - w, y + 0.035, x + w, y + 0.03); [-0.5, 0, 0.5].forEach(d => gem(g, x + d * w, y - 0.005, 0.011, '#ffd84a')); } });
        [-0.3, -0.265, -0.225, -0.18, -0.135, -0.1].forEach((x, i) => bloom(c, x, -0.175 - Math.sin((i / 5) * Math.PI) * 0.045, 0.036, ['#ffffff', '#5a8af0', '#ffd84a'][i % 3], i % 3 === 2 ? '#ff8a3a' : '#ffd84a', 5)); [0, 1, 2, 3, 4].forEach(i => line(c, '#fff4d0', 0.007, -0.56 + i * 0.026, -0.15 - Math.sin(i * 0.8) * 0.02, -0.54 + i * 0.022, 0.12 - i * 0.052)); line(c, '#a8663a', 0.026, -0.58, -0.15, -0.5, -0.24, -0.42, -0.14); line(c, '#a8663a', 0.022, -0.58, -0.15, -0.61, 0.0, -0.55, 0.15); line(c, '#c8844a', 0.034, -0.55, 0.15, -0.42, -0.14); dot(c, -0.58, -0.155, 0.024, 0.024, '#ffd84a'); sparks(c, [[-0.36, -0.26, 0.034], [0.3, -0.27, 0.038], [0.52, 0.22, 0.034]], sp.aura);
      },
      nwtroll: (c, sp) => {
        // a kindly sea troll: moss, a big nose, a birch on its head, a tufted tail
        lamp(c, 0, 0, 0.56, '#b0f0a0'); const T = through([[0.12, 0.14, 0.13], [0.28, 0.12, 0.08], [0.4, -0.02, 0.045], [0.45, -0.15, 0.026]], 60); flesh(c, T, sp); [-1.9, -1.35, -0.8, -0.2].forEach(a => leaf(c, 0.45, -0.15, a, 0.15, 0.045, '#4a8a3a', '#c0f08a')); const S = through([[-0.16, 0.12, 0.16], [0.02, 0.14, 0.185], [0.2, 0.14, 0.11]], 40); flesh(c, S, sp); for (let i = 0; i < 9; i++) leaf(c, -0.02 + i * 0.035, -0.02 + i * 0.012, -1.9 + i * 0.16, 0.11, 0.034, i % 2 ? '#5a9a3a' : '#7aba4a', '#d8f8a0');
        [[-0.44, 2.9], [-0.06, 0.2]].forEach(([x, a]) => { leaf(c, x, -0.05, a, 0.17, 0.056, sp.top, sp.body); leaf(c, x, -0.05, a, 0.12, 0.028, '#ffb8a0', '#ffd8c0'); }); dot(c, -0.25, -0.04, 0.235, 0.2, sp.top); dot(c, -0.255, -0.045, 0.223, 0.188, rad(c, -0.33, -0.12, 0.33, shade(sp.body, 1.3), sp.body, sp.top)); for (let i = 0; i < 13; i++) leaf(c, -0.43 + i * 0.03, -0.13 - Math.sin((i / 12) * Math.PI) * 0.085, -2.5 + i * 0.16, 0.12, 0.034, i % 2 ? '#4a8a3a' : '#6aaa44', '#c8f08a'); box(c, -0.225, -0.36, 0.02, 0.14, 0.006, '#f4f0e4'); [[-0.24, -0.34], [-0.19, -0.35], [-0.215, -0.385]].forEach(([x, y]) => dot(c, x, y, 0.036, 0.03, '#8ad04a')); [[-0.36, -0.215], [-0.1, -0.2]].forEach(([x, y]) => { box(c, x - 0.01, y - 0.03, 0.02, 0.045, 0.005, '#fff4e0'); c.fillStyle = '#e83a3a'; c.beginPath(); c.ellipse(x, y - 0.03, 0.036, 0.034, 0, Math.PI, TAU); c.fill(); [[-0.014, -0.04], [0.012, -0.046]].forEach(([u, v]) => dot(c, x + u, y + v, 0.006, 0.006, '#ffffff')); }); face(c, 'smile', -0.27, -0.015, 1.15, '#5a8a2a'); dot(c, -0.28, 0.02, 0.062, 0.046, sp.top); dot(c, -0.283, 0.016, 0.055, 0.04, rad(c, -0.3, 0.0, 0.08, '#ffd8b8', '#f0a888')); [-0.33, -0.22].forEach(x => P(c, '#ffffff', x - 0.015, 0.09, x + 0.015, 0.09, x, 0.055)); [[-0.14, 0.24, 2.1], [0.08, 0.27, 1.2]].forEach(([x, y, a]) => leaf(c, x, y - 0.03, a, 0.16, 0.055, '#4a9a8a', '#c8fff0')); sparks(c, [[-0.52, -0.22, 0.036], [0.24, -0.24, 0.036], [0.5, 0.2, 0.034]], sp.aura);
      },
      nwulv: (c, sp) => {
        // the pup that chases the moon
        lamp(c, 0, 0, 0.58, '#a8b8ff'); const S = through([[-0.24, 0.05, 0.1], [-0.08, 0.1, 0.14], [0.1, 0.08, 0.125], [0.26, -0.02, 0.07], [0.36, -0.1, 0.04]], 70); for (let i = 0; i < 6; i++) veil(c, 0.35, -0.1, -1.2 + i * 0.34, 0.25, 0.055, ['#8a9af0', '#c8d4ff', '#b89aff'][i % 3], { ph: i, tip: '#ffffff', a: 1, end: 0.5, lines: 2, amp: 0.1 }); flesh(c, S, sp); for (let i = 0; i < 9; i++) { const [x, y] = off(at(S, 0.25 + i * 0.065), 0.85); leaf(c, x, y, -0.75, 0.09, 0.03, sp.top, '#c8d4ff'); } for (let i = 0; i < 10; i++) { const a = 0.35 + i * 0.27; leaf(c, -0.27 + Math.cos(a) * 0.1, 0.0 + Math.sin(a) * 0.1, a, 0.13, 0.045, '#d8e0ff', '#ffffff'); } [[-0.4, -0.15, -0.3], [-0.15, -0.15, 0.3]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => { P(c, sp.top, -0.07, 0.06, 0, -0.15, 0.07, 0.06); P(c, '#d8b0e8', -0.038, 0.04, 0, -0.09, 0.038, 0.04); })); dot(c, -0.28, -0.02, 0.19, 0.165, sp.top); dot(c, -0.285, -0.025, 0.178, 0.154, rad(c, -0.35, -0.09, 0.26, shade(sp.body, 1.3), sp.body, sp.top)); [-0.37, -0.2].forEach(x => dot(c, x, 0.03, 0.085, 0.07, '#f4f6ff')); dot(c, -0.285, 0.06, 0.085, 0.06, '#ffffff'); c.fillStyle = '#ffe88a'; c.beginPath(); c.arc(-0.285, -0.115, 0.033, 0.6, 5.0); c.arc(-0.272, -0.122, 0.026, 4.7, 0.9, true); c.fill(); face(c, 'cat', -0.285, -0.015, 1.15, '#5a6ae0'); dot(c, -0.285, 0.03, 0.026, 0.018, '#2a2a48');
        [[-0.1, 0.2, 2.0], [0.06, 0.2, 1.3]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.15, 0.052, sp.body, '#ffffff')); dot(c, 0.1, -0.27, 0.088, 0.088, '#ffe89a'); dot(c, 0.09, -0.28, 0.07, 0.07, '#fff8d0'); dot(c, 0.12, -0.25, 0.016, 0.014, '#ffdc80'); star(c, -0.54, 0.16, 0.036, '#fff4a0', 0.2); star(c, 0.24, 0.26, 0.034, '#fff4a0', 0.1); sparks(c, [[-0.52, -0.22, 0.034], [0.5, 0.18, 0.036]], sp.aura);
      },
      nwrein: (c, sp) => {
        // a reindeer with the aurora in its antlers
        lamp(c, 0, 0, 0.6, '#7affd0'); const S = through([[-0.12, 0.08, 0.1], [0.02, 0.13, 0.125], [0.18, 0.11, 0.095], [0.32, 0.0, 0.058], [0.42, -0.1, 0.03]], 80); const e = S[79]; for (let i = 0; i < 5; i++) veil(c, e.x, e.y, -1.35 + i * 0.4, 0.23, 0.05, ['#5affb8', '#7ae0ff', '#c89aff'][i % 3], { ph: i, tip: '#ffffff', a: 1, end: 0.5, lines: 2, amp: 0.1 }); [-1, 1].forEach(d => { [[0, 0, 0.12 * d, -0.09, 0.13 * d, -0.23], [0.09 * d, -0.06, 0.18 * d, -0.09, 0.21 * d, -0.17], [0.125 * d, -0.14, 0.06 * d, -0.17, 0.05 * d, -0.23]].forEach(p => { const q = p.map((v, i) => v + (i % 2 ? -0.17 : -0.24)); line(c, '#a8784a', 0.03, ...q); line(c, '#ffe4b8', 0.015, ...q); }); }); [[-0.37, -0.36], [-0.11, -0.36], [-0.45, -0.3], [-0.03, -0.3]].forEach(([x, y], i) => { lamp(c, x, y + 0.01, 0.075, i % 2 ? '#7ae0ff' : '#5affb8'); dot(c, x, y + 0.01, 0.014, 0.014, '#f0fff8'); }); flesh(c, S, sp); scales(c, S, '#2a9a8a', { t0: 0.48, t1: 0.97, rows: 7, a: 0.7, lit: 0.8, fill: '#a8ffe0' }); for (let i = 0; i < 6; i++) dot(c, ...off(at(S, 0.16 + i * 0.05), 0.6 - (i % 2) * 0.3), 0.014, 0.012, '#ffffff'); for (let i = 0; i < 7; i++) leaf(c, -0.2 + i * 0.026, 0.05 + i * 0.006, 1.95 - i * 0.1, 0.13, 0.04, '#f0e4d4', '#ffffff'); [[-0.38, 2.75], [-0.1, 0.4]].forEach(([x, a]) => leaf(c, x, -0.1, a, 0.13, 0.044, sp.top, '#ffd8c0')); dot(c, -0.24, -0.06, 0.15, 0.145, sp.top); dot(c, -0.244, -0.064, 0.14, 0.135, rad(c, -0.3, -0.12, 0.23, shade(sp.body, 1.3), sp.body, sp.top)); dot(c, -0.25, 0.015, 0.088, 0.062, '#f8ecdc'); face(c, 'smile', -0.25, -0.055, 0.98, '#2a8a7a'); dot(c, -0.25, -0.008, 0.034, 0.025, '#e8504a'); dot(c, -0.258, -0.016, 0.011, 0.008, '#ffd0c8'); line(c, '#e0443a', 0.032, -0.34, 0.075, -0.24, 0.115, -0.13, 0.07); dot(c, -0.24, 0.12, 0.03, 0.032, '#ffd04a'); [[-0.02, 0.23, 1.9], [0.12, 0.21, 1.2]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.15, 0.05, '#3aa89a', '#d0fff0')); sparks(c, [[-0.54, -0.1, 0.036], [0.16, -0.22, 0.036], [0.5, 0.2, 0.034]], sp.aura);
      },
      // ---- the Kraken of the north, with a helmet and a toy ship
      nwkraken: (c, sp) => {
        lamp(c, 0, 0, 0.74, '#ff9a8a'); const arm = (L, k = 1) => { const S = through(L, 70); flesh(c, S, { top: shade(sp.top, k), body: shade(sp.body, k), belly: sp.belly }); for (let i = 0; i < 8; i++) dot(c, ...off(at(S, 0.24 + i * 0.09), -0.42), 0.021 - i * 0.0018, 0.019 - i * 0.0017, '#fff0e0'); };
        arm([[0.12, 0.16, 0.085], [0.32, 0.2, 0.065], [0.5, 0.06, 0.05], [0.47, -0.14, 0.04], [0.56, -0.24, 0.028], [0.62, -0.17, 0.012]], 0.88); arm([[-0.2, 0.14, 0.085], [-0.38, 0.22, 0.065], [-0.56, 0.14, 0.05], [-0.6, -0.02, 0.036], [-0.52, -0.08, 0.024], [-0.48, -0.03, 0.012]], 0.88); arm([[0.08, 0.18, 0.085], [0.24, 0.29, 0.062], [0.42, 0.29, 0.045], [0.56, 0.2, 0.03], [0.62, 0.25, 0.012]]); arm([[-0.16, 0.18, 0.085], [-0.28, 0.3, 0.06], [-0.44, 0.31, 0.043], [-0.55, 0.24, 0.028], [-0.62, 0.28, 0.012]]);
        const b = () => trace(c, [-0.29, 0.14, -0.26, -0.1, -0.16, -0.25, 0.04, -0.27, 0.18, -0.13, 0.23, 0.12, 0.13, 0.27, -0.18, 0.28]); b(); c.fillStyle = rad(c, -0.12, -0.1, 0.48, shade(sp.body, 1.28), sp.body, sp.top); c.fill(); within(c, b, () => { [[0.14, 0.0, 0.034], [0.19, 0.09, 0.024], [0.12, -0.09, 0.022], [-0.24, 0.0, 0.026], [0.16, 0.18, 0.026]].forEach(([x, y, r]) => dot(c, x, y, r, r, 'rgba(255,220,190,.55)')); });
        [[-0.05, 0.25, 0.05], [0.03, 0.26, 0.05]].forEach(([x, y], i) => arm([[x, 0.2, 0.06], [x + (i ? 0.05 : -0.05), 0.3, 0.045], [x + (i ? 0.13 : -0.13), 0.34, 0.028], [x + (i ? 0.19 : -0.19), 0.31, 0.012]], 1.08)); face(c, 'smile', -0.055, 0.045, 1.6, '#e8902a'); put(c, -0.045, -0.165, 0, 1.2, () => helmet(c, 0, 0, 1)); long(c, 0.44, -0.225, 0.6); [[-0.5, -0.24], [0.26, -0.3]].forEach(([x, y]) => star(c, x, y, 0.036, '#ffe88a', 0.2)); sparks(c, [[-0.64, 0.14, 0.036], [-0.4, -0.12, 0.034], [0.66, 0.06, 0.034]], sp.aura);
      },
      // ---- the weather
      nwrainbow: spirit('rainbow', 'trout', { h: 0.13, dor: null, anal: null }), nwthunder: spirit('thunder', 'cod', { h: 0.14 }), nwfrost: spirit('frost', 'grouper', { h: 0.145 }), nwaurora: spirit('aurora', 'trout', { h: 0.12 }), nwcomet: spirit('comet', 'barb', { h: 0.14 }), nwghost: spirit('ghost', 'herring', { h: 0.105 }),
      nwblossom: spirit('blossom', 'trout', { h: 0.125 }, { petal: ['#ffb0d0', '#ffffff', '#ff8aa8', 5] }), nwlantern: spirit('lantern', 'cod', { h: 0.13 }, { lamp: (c, x, y) => { P(c, '#5a4434', x - 0.045, y - 0.045, x, y - 0.09, x + 0.045, y - 0.045); box(c, x - 0.038, y - 0.048, 0.076, 0.1, 0.012, '#5a4434'); box(c, x - 0.027, y - 0.036, 0.054, 0.074, 0.008, '#fff0a0'); dot(c, x, y + 0.004, 0.014, 0.022, '#ff9a3a'); } }), nwgolden: spirit('golden', 'jack', { h: 0.14 }),
    };
  };

  const f = W.brush.row('norway');
  const fish = [
    f('nwsild', 1, ['Fjord Herring', 'Cá Trích Vịnh Hẹp'], [0.1, 0.6], ['#2f5a84', '#a8c8e0', '#ffffff', '#8aa8c4', '#e8f4ff']),
    f('nwbrisling', 1, ['Brisling Sprat', 'Cá Trích Cơm Brisling'], [0.01, 0.06], ['#3a7a80', '#b8dcdc', '#ffffff', '#a0c4c4', '#f0ffff']),
    f('nwsei', 1, ['Fjord Coalfish', 'Cá Tuyết Than'], [0.5, 9], ['#2a4050', '#6a8a94', '#eef6f8', '#405a68', '#94b0b8']),
    f('nwbergnebb', 1, ['Goldsinny Wrasse', 'Cá Bàng Chài Vàng Cam'], [0.03, 0.2], ['#c8602a', '#ffa860', '#fff0d8', '#e8803a', '#ffd8a8']),
    f('nwberggylt', 1, ['Ballan Wrasse', 'Cá Bàng Chài Ballan'], [0.3, 3.5], ['#4a7a4a', '#94c07a', '#fff8d8', '#6a9a5a', '#d8f0b0']),
    f('nwlodde', 1, ['Barents Capelin', 'Cá Ốt Barents'], [0.01, 0.05], ['#3f7a6a', '#b4e0d0', '#ffffff', '#8ac0b0', '#e8fff8']),
    f('nwkutling', 1, ['Black Goby', 'Cá Bống Đen'], [0.02, 0.1], ['#2f3448', '#6a708a', '#c8cce0', '#464c64', '#8a90ac']),
    f('nwpout', 1, ['Norway Pout', 'Cá Pout Na Uy'], [0.03, 0.2], ['#8a7058', '#d4bca0', '#ffffff', '#b89a7a', '#f4e4d0']),
    f('nwskrei', 2, ['Skrei Cod', 'Cá Tuyết Skrei'], [4, 40], ['#8a7440', '#ccb87a', '#fffbec', '#a89050', '#e8d8a0']),
    f('nwhyse', 2, ['Thumbprint Haddock', 'Cá Haddock Dấu Vân Tay'], [0.8, 8], ['#4a4a64', '#a0a4bc', '#ffffff', '#64688a', '#c4c8dc']),
    f('nwuer', 2, ['Norway Redfish', 'Cá Quân Na Uy'], [0.6, 8], ['#c8301f', '#ff7a4a', '#ffe4d0', '#e8482a', '#ffc09a']),
    f('nwcuckoo', 2, ['Cuckoo Wrasse', 'Cá Bàng Chài Cu Cu'], [0.1, 0.9], ['#e8641a', '#ffa03a', '#ffe8b0', '#1c6af0', '#8ad0ff']),
    f('nwbrunost', 2, ['Brown Cheese Fish', 'Cá Phô Mai Nâu'], [0.3, 2], ['#8a4a1a', '#c8803a', '#f0c080', '#e0443a', '#ffd0b8']),
    f('nwgenser', 2, ['Fjord Jumper Fish', 'Cá Áo Len Bắc Âu'], [0.3, 2.4], ['#a81f2c', '#dc3a44', '#ffffff', '#ffffff', '#ff9a94']),
    f('nwwolf', 3, ['Fjord Wolffish', 'Cá Sói Vịnh Hẹp'], [2, 20], ['#3a5470', '#7a98b4', '#e0ecf4', '#4a6884', '#a0bcd4']),
    f('nwvaffel', 3, ['Heart Waffle Fish', 'Cá Bánh Quế Trái Tim'], [0.2, 1.8], ['#c07a2a', '#f4b85a', '#fff0c8', '#e83a5a', '#ffd0c8']),
    f('nwrorbu', 3, ['Fisherman\u2019s Cabin Fish', 'Cá Nhà Gỗ Ngư Dân'], [2, 14], ['#a02420', '#dc4038', '#ffb0a0', '#ffffff', '#ffb0a8']),
    f('nwpuffin', 3, ['Lunde the Puffin', 'Hải Âu Cổ Rụt Lunde'], [0.4, 0.7], ['#1c2238', '#3f4a6c', '#ffffff', '#1c2238', '#7a8ab0']),
    f('nwmulte', 3, ['Cloudberry Fish', 'Cá Mâm Xôi Vàng'], [0.1, 1], ['#e8782a', '#ffb84a', '#fff0b0', '#3a8a4a', '#c0f09a']),
    f('nwskip', 4, ['Viking Longship Fish', 'Cá Thuyền Rồng Viking'], [10, 60], ['#7a4424', '#c07a44', '#ffe0b0', '#3a8ac8', '#d0f0ff'], { aura: '#ffe0b0' }),
    f('nwhest', 4, ['Fjord Horse of the Deep', 'Ngựa Biển Fjord'], [60, 220], ['#c8a070', '#f4dcae', '#fff8e8', '#3a9ab8', '#d0fff8'], { aura: '#fff0c0' }),
    f('nwkrabbe', 4, ['Red King Crab', 'Cua Hoàng Đế Đỏ'], [3, 12], ['#a8201f', '#ea4a3a', '#ffd0b0', '#c8302a', '#ffb090'], { aura: '#ffc0a8' }),
    f('nwsol', 4, ['Midnight Sun Fish', 'Cá Mặt Trời Nửa Đêm'], [4, 26], ['#e8781a', '#ffc83a', '#fff4b0', '#ff9a2a', '#fff4b0'], { aura: '#ffe08a' }),
    f('nwhavfrue', 5, ['Havfrue of the Fjord', 'Nàng Tiên Cá Vịnh Hẹp'], [30, 90], ['#1f7a7a', '#5ac8b8', '#f0fff8', '#7ae0d8', '#ffffff'], { scales: '#1a6a70', hair: '#e8b84a', hair2: '#fff0b0', iris: '#3a8ac8', aura: '#c8fff0' }, { ph: ['dawn', 'dusk'], or: { wx: ['petals', 'rainbow'] } }),
    f('nwtroll', 5, ['Old Moss, the Sea Troll', 'Yêu Tinh Rêu Biển'], [300, 1200], ['#5a7a6a', '#9ab894', '#f0f4d8', '#4a9a8a', '#c8fff0'], { aura: '#c8ffb0' }, { ph: ['night', 'dusk'], or: { wx: ['fog', 'rain'] } }),
    f('nwulv', 5, ['Moon-Chasing Wolf Pup', 'Sói Con Đuổi Trăng'], [40, 160], ['#4a5490', '#8a98d8', '#f0f4ff', '#8a9af0', '#ffffff'], { aura: '#c8d4ff' }, { ph: ['night'], or: { wx: ['snow', 'meteor'] } }),
    f('nwrein', 5, ['Northern Lights Reindeer', 'Tuần Lộc Cực Quang'], [90, 260], ['#8a5a3a', '#c8946a', '#fff0e0', '#3aa89a', '#d0fff0'], { aura: '#a0ffdc' }, { wx: ['aurora', 'snow'], or: { ph: ['night'] } }),
    { ...f('nwkraken', 6, ['Kraken of the North', 'Kraken Phương Bắc'], [9000, 40000], ['#a83048', '#f0706a', '#ffe8d8', '#d84a58', '#ffc0a8'], { sz: 2.6, aura: '#ffb8a8' }), sk: 'ink' },
    ...W.brush.spirits(f, 'nw', {
      rainbow: [['Waterfall Rainbow Salmon', 'Cá Hồi Cầu Vồng Thác'], [2, 18]], thunder: [['Hammer Thunder Cod', 'Cá Tuyết Búa Sấm'], [2, 20]], frost: [['Glacier Redfish', 'Cá Quân Sông Băng'], [0.8, 7]],
      aurora: [['Tromso Aurora Trout', 'Cá Hồi Cực Quang Tromso'], [0.8, 7]], comet: [['Lofoten Star Fish', 'Cá Sao Băng Lofoten'], [0.4, 4]], ghost: [['Fjord Mist Herring', 'Cá Trích Sương Vịnh'], [0.1, 0.9]],
      blossom: [['Hardanger Blossom Trout', 'Cá Hồi Hoa Hardanger'], [0.8, 7]], lantern: [['Harbour Lantern Cod', 'Cá Tuyết Đèn Bến'], [1, 10]], golden: [['Viking Hoard Fish', 'Cá Kho Báu Viking'], [1, 9]],
    }),
  ];
  W.add({
    maps: {
      norway: {
        icon: '🏔️', n: ['Norwegian Fjord', 'Vịnh Hẹp Na Uy'], d: ['Waterfalls, red cabins and still water between high walls', 'Thác nước, nhà gỗ đỏ và mặt nước lặng giữa vách núi'],
        wx: [['clear', 18], ['rain', 14], ['snow', 12], ['fog', 11], ['aurora', 10], ['rainbow', 8], ['wind', 7], ['storm', 7], ['petals', 5], ['meteor', 3], ['firework', 3], ['sand', 2]],
        feat: ['🏔️', 'Jarl of the Fjord', 'Thủ Lĩnh Vịnh Hẹp'], track: 'boss-kraken',
        water: { night: ['#2a5a78', '#1a4360', '#0f2c48', '#071a30'], dawn: ['#ffd8c8', '#c8b4c4', '#6a8aa8', '#2f567a'], day: ['#b0e4e0', '#4aa8b0', '#24788e', '#144c6a'], dusk: ['#ffb898', '#c8809a', '#5f5a90', '#222a58'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.nwhavfrue': 'Plays her harp at dawn and dusk, or among petals and rainbows', 'perk.nwtroll': 'Wakes at dusk and by night, or in fog and rain', 'perk.nwulv': 'Runs by night, or through snow and falling stars', 'perk.nwrein': 'Comes with the aurora and the snow, or by night' },
      vi: { 'perk.nwhavfrue': 'Gảy đàn hạc lúc bình minh, hoàng hôn hoặc khi có hoa rơi, cầu vồng', 'perk.nwtroll': 'Thức dậy lúc hoàng hôn, ban đêm hoặc khi có sương, mưa', 'perk.nwulv': 'Chạy vào ban đêm hoặc khi có tuyết, mưa sao băng', 'perk.nwrein': 'Đến cùng cực quang và tuyết, hoặc vào ban đêm' },
    },
    art,
    swim: { nwhavfrue: ['body', 0.028, 0.5, 0.8], nwtroll: ['body', 0.024, 0.5, 0.7], nwulv: ['body', 0.028, 0.6, 0.9], nwrein: ['body', 0.026, 0.55, 0.8], nwkraken: ['sway', 0.05, 0.6], nwbrunost: ['bob', 0.03], nwgenser: ['bob', 0.03], nwvaffel: ['bob', 0.03], nwrorbu: ['bob', 0.03], nwmulte: ['bob', 0.03], nwskip: ['bob', 0.034], nwkrabbe: ['bob', 0.03], nwsol: ['bob', 0.034], nwhest: ['body', 0.026, 0.6, 0.8], nwpuffin: ['body', 0.02, 0.6, 0.9] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

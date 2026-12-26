// Pixel Fishing map pack: Istanbul and the Bosphorus (map 'istanbul', fish ib…). Tools: world-brush.js, world-kinds.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush || !W.brush.kinds) require('./world-kinds.js');
  const TAU = Math.PI * 2;
  const { land: G } = W.brush;
  const { mix, poly, blob } = G;

  // ================================================================ the scene
  // a skyline of domes: one big, two half, small ones at the feet, and slim towers
  function domes(c, E, x, z, wall, lead, towers) {
    const { HZ, h: K } = E;
    const a = G.amb(E);
    const cap = (dx, y, r, k = 1) => { c.fillStyle = K.lin(c, HZ - (y + r * k) * z, HZ - y * z, [[0, a(mix(lead, '#ffffff', 0.3))], [1, a(lead)]]); c.beginPath(); c.ellipse(x + dx * z, HZ - y * z, r * z, r * k * z, 0, Math.PI, TAU); c.fill(); c.fillStyle = a('#ffd86a'); c.fillRect(x + dx * z - 0.4 * z, HZ - (y + r * k + 5) * z, 0.8 * z, 5.4 * z); };
    towers.forEach(([dx, hh]) => { c.fillStyle = K.lin(c, HZ - hh * z, HZ, [[0, a('#fff4e4')], [1, a(wall)]]); c.fillRect(x + (dx - 1.7) * z, HZ - hh * z, 3.4 * z, hh * z + 2); [0.62, 0.82].forEach(u => { c.fillStyle = a('#d8c4b4'); c.fillRect(x + (dx - 2.8) * z, HZ - hh * u * z, 5.6 * z, 1.8 * z); }); poly(c, a(lead), x + (dx - 2) * z, HZ - hh * z, x + dx * z, HZ - (hh + 13) * z, x + (dx + 2) * z, HZ - hh * z); });
    c.fillStyle = K.lin(c, HZ - 30 * z, HZ, [[0, a(mix(wall, '#ffffff', 0.3))], [1, a(wall)]]);
    c.fillRect(x - 40 * z, HZ - 18 * z, 80 * z, 20 * z);
    c.fillRect(x - 26 * z, HZ - 32 * z, 52 * z, 16 * z);
    [-33, 33].forEach(d => cap(d, 18, 7));
    [-19, 19].forEach(d => cap(d, 31, 11, 0.8));
    c.fillStyle = a(mix(wall, '#ffffff', 0.35));
    c.fillRect(x - 17 * z, HZ - 43 * z, 34 * z, 12 * z);
    cap(0, 42, 18, 0.92);
    for (let i = 0; i < 7; i++) { c.fillStyle = E.dark ? '#ffd88a' : a('#7a6a74'); K.rr(c, x + (-15 + i * 4.6) * z, HZ - 40 * z, 2.2 * z, 6 * z, 1 * z); c.fill(); }
    for (let i = 0; i < 9; i++) { c.fillStyle = E.dark ? '#ffc86a' : a('#8a7480'); K.rr(c, x + (-36 + i * 8.4) * z, HZ - 14 * z, 4 * z, 10 * z, 2 * z); c.fill(); }
  }
  function far(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    G.hills(c, E, -20, w + 20, 34 * s, '#a4b4c4', '#c0c4c4', 0.011, 3);
    // the long bridge between two continents
    const x0 = w * 0.36;
    const x1 = w * 0.98;
    c.strokeStyle = K.rgba(a('#8a98ac'), 0.95);
    c.lineWidth = 1.6 * s;
    const t0 = x0 + (x1 - x0) * 0.24;
    const t1 = x0 + (x1 - x0) * 0.76;
    c.beginPath(); c.moveTo(x0, HZ - 17 * s); c.quadraticCurveTo(t0 - 20 * s, HZ - 24 * s, t0, HZ - 52 * s); c.quadraticCurveTo((t0 + t1) / 2, HZ + 8 * s, t1, HZ - 52 * s); c.quadraticCurveTo(t1 + 20 * s, HZ - 24 * s, x1, HZ - 17 * s); c.stroke();
    c.fillStyle = a('#9aa8ba'); c.fillRect(x0 - 10, HZ - 18 * s, x1 - x0 + 20, 2.6 * s);
    [t0, t1].forEach(t => { c.fillRect(t - 3.4 * s, HZ - 54 * s, 2 * s, 56 * s); c.fillRect(t + 1.4 * s, HZ - 54 * s, 2 * s, 56 * s); c.fillRect(t - 3.4 * s, HZ - 40 * s, 6.8 * s, 1.6 * s); });
    for (let i = 1; i < 15; i++) { const u = i / 15; const x = t0 + (t1 - t0) * u; const y = HZ - (52 * (1 - u) ** 2 - 16 * u * (1 - u) + 52 * u * u) * s; c.fillRect(x, y, 0.6 * s, HZ - 17 * s - y); if (E.dark) c.drawImage(K.glow('#a8c8ff', 64), x - 4 * s, HZ - 21 * s, 8 * s, 8 * s); }
  }
  function near(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const r = K.rng(1453);
    const z = Math.min(s, w / 400);
    // the old city on its hill
    const cw = Math.min(w * 0.44, 380 * s);
    G.bush(c, E, -10, cw * 1.06, 20, 11 * s, ['#5a8a5a', '#7aa864', '#48764e'], r, -3 * s);
    const roof = (x, y, wd, hh, q) => { c.fillStyle = a(q); c.fillRect(x, y - hh, wd, hh + 3); poly(c, a('#c8643c'), x - 1.4 * s, y - hh, x + wd / 2, y - hh - 5 * s, x + wd + 1.4 * s, y - hh); G.panes(c, E, x, y - hh, wd, hh, 2, 2, r, '#ffd98a', '#6a6278'); };
    if (E.dark) c.drawImage(K.glow('#ffc06a', 128), cw * 0.45 - 90 * z, HZ - 100 * z, 180 * z, 130 * z);
    domes(c, E, cw * 0.46, z, '#e4c8b4', '#7a90a8', [[-52, 74], [52, 74], [-44, 62], [44, 62]]);
    for (let i = 0; i < 12; i++) { const x = cw * (i / 11.5) - 6 * s + r() * 4; if (Math.abs(x + 6 * s - cw * 0.46) > 42 * z) roof(x, HZ, (13 + r() * 4) * s, (10 + r() * 9) * s, ['#f0d0a8', '#f4b8a0', '#c8dcd8', '#f8e4b8', '#e8c0c8'][i % 5]); }
    // Galata Tower on the other bank
    const gx = w * (w < 480 ? 0.9 : 0.87);
    for (let j = 1; j >= 0; j--) for (let i = 0; i < 9; i++) roof(gx + (-64 + i * 17 + r() * 4) * s, HZ - j * 11 * s, (13 + r() * 4) * s, (9 + r() * 7) * s, ['#f4c8a0', '#d8e0d0', '#f0a898', '#f8e4b8'][(i + j) % 4]);
    G.lampAt(c, E, gx, HZ - 62 * s, 34 * s);
    c.fillStyle = K.lin(c, HZ - 70 * s, HZ, [[0, a('#f0d8b8')], [1, a('#b89878')]]); c.fillRect(gx - 9 * s, HZ - 68 * s, 18 * s, 66 * s); c.fillStyle = a('#d8bc98'); c.fillRect(gx - 10.6 * s, HZ - 58 * s, 21.2 * s, 2.4 * s); c.fillRect(gx - 10.6 * s, HZ - 70 * s, 21.2 * s, 2.4 * s);
    for (let i = 0; i < 4; i++) { c.fillStyle = E.dark ? '#ffd98a' : a('#6a5a5a'); K.rr(c, gx + (-7.4 + i * 4) * s, HZ - 67 * s, 2.6 * s, 7 * s, 1.3 * s); c.fill(); }
    poly(c, a('#5a7aa0'), gx - 11 * s, HZ - 70 * s, gx, HZ - 96 * s, gx + 11 * s, HZ - 70 * s); c.fillStyle = a('#ffd04a'); c.fillRect(gx - 0.5 * s, HZ - 102 * s, 1 * s, 7 * s);
    // the Maiden's Tower on its rock
    const mx = w * (w < 480 ? 0.6 : 0.58);
    G.lampAt(c, E, mx, HZ - 14 * s, 38 * s);
    blob(c, a('#8a8078'), mx - 25 * s, HZ + 4, mx - 19 * s, HZ - 4 * s, mx, HZ - 6 * s, mx + 19 * s, HZ - 4 * s, mx + 25 * s, HZ + 4);
    c.fillStyle = a('#fff4e4'); c.fillRect(mx - 15 * s, HZ - 14 * s, 30 * s, 11 * s); c.fillStyle = a('#c8643c'); c.fillRect(mx - 16.5 * s, HZ - 15.6 * s, 33 * s, 2.4 * s); c.fillStyle = a('#fffaf0'); c.fillRect(mx - 5.6 * s, HZ - 34 * s, 11.2 * s, 21 * s); c.fillStyle = a('#e0ccb8'); c.fillRect(mx - 7 * s, HZ - 35.4 * s, 14 * s, 2 * s); c.fillStyle = a('#fffaf0'); c.fillRect(mx - 4 * s, HZ - 41 * s, 8 * s, 6 * s); c.fillStyle = a('#7a90a8'); c.beginPath(); c.ellipse(mx, HZ - 41 * s, 4.6 * s, 5 * s, 0, Math.PI, TAU); c.fill(); c.fillRect(mx - 0.4 * s, HZ - 56 * s, 0.8 * s, 11 * s); poly(c, a('#e02a3a'), mx + 0.4 * s, HZ - 56 * s, mx + 8 * s, HZ - 53.6 * s, mx + 0.4 * s, HZ - 51 * s);
    [[-11, 11], [-4, 11], [3, 11], [9, 11], [-1.4, 30]].forEach(([dx, y]) => { c.fillStyle = E.dark ? '#ffd98a' : a('#6a7a94'); c.fillRect(mx + dx * s, HZ - y * s, 2.4 * s, 4.4 * s); });
    // gulls
    c.strokeStyle = a('#ffffff'); c.lineWidth = 1.3 * s; [[0.5, 70, 5], [0.55, 82, 4], [0.68, 66, 4.6], [0.46, 92, 3.6]].forEach(([u, y, q]) => { const x = w * u; const v = HZ - y * s; c.beginPath(); c.moveTo(x - q * s, v - 1.4 * s); c.quadraticCurveTo(x - q * 0.4 * s, v - 2.6 * s, x, v); c.quadraticCurveTo(x + q * 0.4 * s, v - 2.6 * s, x + q * s, v - 1.4 * s); c.stroke(); });
  }
  function front(c, E) {
    const ferry = (x, y, z) => G.boat(c, E, x, y, z, '#ffffff', '#e8a02a', (g, a) => { g.fillStyle = a('#fffaf0'); g.fillRect(-31, -14, 60, 15); g.fillRect(-23, -23, 42, 10); g.fillStyle = a('#e8d8b8'); g.fillRect(-33, -15.4, 64, 2); g.fillRect(-25, -24.4, 46, 2); for (let i = 0; i < 7; i++) { g.fillStyle = E.dark ? '#ffe08a' : a('#5a88b0'); g.fillRect(-28 + i * 8, -10.4, 5, 5); if (i < 5) g.fillRect(-20 + i * 8, -20, 5, 4.4); } g.fillStyle = a('#ffc02a'); g.fillRect(-5, -38, 9, 14); g.fillStyle = a('#2a2a34'); g.fillRect(-5, -40, 9, 3.4); G.lampAt(g, E, 0, -12, 40); });
    G.fleet(E, [[0.42, 50, 0.8, 0, ferry], [0.78, 28, 0.46, 0, ferry], [0.2, 80, 1, 1000, ferry]]);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { line, fish, flat, bars, spots, runs, both, spirit } = W.brush.kinds(h);
    const { grad, rad, shade, within, put, gem, bloom, leaf, heartTail, sideFin, paddle, toon, real, mermaid, trace, star } = B;
    const { rgba, at, off, flesh, shine, scales, fan, veil, ridge, dot, lamp, sparks, through, face, FX } = h;
    const P = B.poly;
    const blob = B.blob;
    const box = (c, x, y, w, l, r, q) => { c.fillStyle = q; c.beginPath(); c.roundRect(x, y, w, l, r); c.fill(); };
    const tulip = (c, x, y, s, q = '#e8304a', t = '#ff9a8a', a = 0) => put(c, x, y, a, s, () => { [-0.4, 0.4, 0].forEach((d, i) => leaf(c, d * 0.05, 0, -1.57 + d * 0.8, 0.16, 0.05, i === 2 ? shade(q, 1.12) : q, t)); });
    const nazar = (c, x, y, r) => [[1, '#1a3ab8'], [0.72, '#ffffff'], [0.5, '#5ac0f8'], [0.27, '#141c3a']].forEach(([k, q]) => dot(c, x, y, r * k, r * k, q));
    return {
      // ---- the strait
      ibhamsi: fish('herring', { h: 0.075, marks: M => M.run('rgba(255,255,255,.85)', 0.02, 0.1, 0.24, 1), sa: 0.25 }),
      ibistavrit: fish('jack', { h: 0.115, p: 'long', tail: ['fork', 0.17, 0.15], marks: both(M => { for (let i = 0; i < 16; i++) { const [x, y] = M.T(0.32 + i * 0.043, i < 7 ? 0.25 : 0.0); P(M.c, 'rgba(90,110,120,.7)', x - 0.012, y, x, y - 0.018, x + 0.014, y, x, y + 0.018); } }, spots(1, 0.018, '#1c2a34', 0.35, 0.35, 0.25, 0.26)) }),
      ibcinekop: fish('trout', { h: 0.115, dor: [[0.32, 0.44, 0.05, 0.4, 7], [0.48, 0.86, 0.08, 0.7, 14, , , 0.6]], anal: [[0.54, 0.86, 0.07, 0.7, 12, , , 0.6]], tail: ['fork', 0.17, 0.15], sa: 0.35 }),
      ibbarbun: fish('goby', { h: 0.11, p: 'blunt', tail: ['fork', 0.16, 0.13], dor: [[0.28, 0.44, 0.12, 0.4, 8, '#c8303a', '#ffe08a'], [0.56, 0.74, 0.08, 0.6, 8]], anal: [[0.62, 0.74, 0.07, 0.6, 6]], sa: 0.5, rows: 7, marks: runs([0.35, 0.02, 'rgba(255,214,90,.8)'], [0.05, 0.016, 'rgba(255,214,90,.7)'], [-0.3, 0.014, 'rgba(255,214,90,.6)']), over: c => [0, 1].forEach(i => line(c, '#ffe8d0', 0.013, -0.35 + i * 0.02, 0.06, -0.38 + i * 0.03, 0.12, -0.31 + i * 0.05, 0.15)) }),
      ibzargana: fish('needle', { h: 0.05, marks: M => M.run('#d8fff0', 0.012, 0.1, 0.32, 1) }),
      ibkupes: fish('perch', { h: 0.1, p: 'long', dor: [[0.28, 0.86, 0.07, 0.4, 16]], marks: runs([0.35, 0.012, '#ffd84a'], [0.1, 0.012, '#ffd84a'], [-0.15, 0.012, '#ffd84a']), eye: [0.12, 0.25, 0.028, '#f4f8ff'] }),
      ibizmarit: fish('snapper', { h: 0.13, marks: both(M => dot(M.c, ...M.T(0.5, 0.15), 0.04, 0.032, '#2a3050'), M => { for (let i = 0; i < 5; i++) M.run('rgba(80,170,240,.6)', 0.009, 0.75 - i * 0.3, 0.24, 1); }), dor: [[0.24, 0.86, 0.1, 0.45, 15, '#4a90d8', '#ffe08a']] }),
      // ---- uncommon
      ibpalamut: fish('tuna', { h: 0.13, marks: M => { for (let i = 0; i < 6; i++) line(M.c, '#1c3a5a', 0.013, ...M.T(0.34 + i * 0.09, 0.98), ...M.T(0.46 + i * 0.09, 0.25)); }, tail: ['lune', 0.17, 0.18], dor: [[0.28, 0.54, 0.08, 0.5, 12, , , 0.7], [0.6, 0.7, 0.07, 0.9, 5, , , 0.9]] }),
      ibkalkan: flat({ dots: ['#c8a888', 'rgba(58,40,40,.7)'] }),
      // a ring of sesame bread
      ibsimit: (c, sp) => {
        heartTail(c, 0.27, 0.0, 1.05, '#e8405a', '#ffd0c8'); c.lineCap = 'round'; [[sp.top, 0.18], [sp.body, 0.15], [shade(sp.body, 1.18), 0.07]].forEach(([q, k], i) => { c.strokeStyle = q; c.lineWidth = k; c.beginPath(); c.ellipse(-0.02 - i * 0.004, -i * 0.008, 0.215, 0.195, 0, 0, TAU); c.stroke(); }); for (let i = 0; i < 9; i++) { const a = i * 0.698; line(c, rgba(sp.top, 0.6), 0.012, -0.02 + Math.cos(a) * 0.15, Math.sin(a) * 0.135, -0.02 + Math.cos(a + 0.2) * 0.22, Math.sin(a + 0.2) * 0.2, -0.02 + Math.cos(a + 0.22) * 0.285, Math.sin(a + 0.22) * 0.26); }
        for (let i = 0; i < 44; i++) { const a = i * 2.4; const r = 0.17 + ((i * 7) % 10) * 0.01; put(c, -0.02 + Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.95, a, 1, () => dot(c, 0, 0, 0.014, 0.008, '#fff4d0')); } face(c, 'happy', -0.06, 0.2, 0.62); sideFin(c, 0.14, 0.14, '#e8405a', '#ffd0c8', 1);
      },
      iblokum: toon({ shape: 'square' }, {
        kind: 'happy', under: c => heartTail(c, 0.24, 0.02, 1.1, '#5ab86a', '#d8f8b0'),
        skin(c) { P(c, '#ff9ac0', -0.4, -0.4, 0.4, -0.4, 0.4, 0.4, -0.4, 0.4); P(c, '#ffc8dc', -0.4, -0.4, 0.4, -0.4, 0.27, -0.17, -0.27, -0.17); [[0.12, 0.1], [0.18, -0.06], [-0.2, 0.18], [0.02, 0.2]].forEach(([x, y]) => { dot(c, x, y, 0.036, 0.027, '#7ac04a'); dot(c, x - 0.006, y - 0.006, 0.02, 0.013, '#b8e88a'); }); for (let i = 0; i < 40; i++) dot(c, -0.27 + ((i * 0.618) % 1) * 0.54, -0.26 + ((i * 0.37) % 1) * (i % 3 ? 0.12 : 0.5), 0.02, 0.014, 'rgba(255,255,255,.75)'); },
        over(c) { [[-0.16, -0.29], [0.04, -0.3], [0.19, -0.27]].forEach(([x, y], i) => { dot(c, x, y, 0.036, 0.028, i % 2 ? '#e8405a' : '#7ac04a'); dot(c, x - 0.01, y - 0.01, 0.013, 0.009, '#ffffff'); }); sideFin(c, 0.1, 0.12, '#5ab86a', '#d8f8b0', 1.1); },
      }),
      ibtulip: (c, sp) => { [-0.5, 0, 0.5].forEach((a, i) => leaf(c, 0.17, 0, a * 0.9, 0.36 - (i % 2 ? 0 : 0.03), 0.05, '#3a9a5a', '#c8f8a0')); const b = () => trace(c, [-0.42, 0.0, -0.3, -0.17, -0.08, -0.215, 0.13, -0.13, 0.22, 0.0, 0.13, 0.13, -0.08, 0.215, -0.3, 0.17]); blob(c, shade(sp.top, 0.9), -0.45, -0.15, -0.28, -0.26, 0.0, -0.21, 0.18, -0.08, -0.05, 0, -0.3, -0.05); blob(c, shade(sp.top, 0.9), -0.45, 0.15, -0.28, 0.26, 0.0, 0.21, 0.18, 0.08, -0.05, 0, -0.3, 0.05); b(); c.fillStyle = grad(c, -0.4, 0, 0.2, 0, '#ffd08a', sp.body, sp.top); c.fill(); [-0.11, 0, 0.11].forEach(y => line(c, 'rgba(255,240,200,.55)', 0.01, -0.34, y * 0.8, -0.1, y * 1.25, 0.18, y * 0.3)); face(c, 'happy', -0.23, 0.01, 0.95); sideFin(c, 0.0, 0.08, '#3a9a5a', '#c8f8a0', 1.1); },
      ibnazar: (c, sp) => { fan(c, 0.23, 0, -0.75, 0.75, 0.25, '#2a5ad8', { n: 8, tip: '#b8e8ff', ta: 1, notch: 0.15, root: 0.04 }); [-1.95, -1.2].forEach(a => fan(c, -0.02, -0.2, a, a + 0.5, 0.15, '#2a5ad8', { n: 4, tip: '#b8e8ff', ta: 1, root: 0.05 })); nazar(c, 0, 0, 0.285); dot(c, -0.1, -0.17, 0.09, 0.04, 'rgba(255,255,255,.45)'); dot(c, -0.028, -0.025, 0.024, 0.026, '#ffffff'); [-0.13, 0.13].forEach(x => dot(c, x, 0.1, 0.03, 0.018, '#ff9ac0')); line(c, '#1a2a6a', 0.014, -0.04, 0.105, 0, 0.13, 0.04, 0.105); sideFin(c, 0.15, 0.13, '#2a5ad8', '#b8e8ff', 1.1); },
      // ---- rare
      ibiznik: fish('disc', { h: 0.215, p: 'oval', tail: ['cut', 0.19, 0.17], dor: [[0.24, 0.88, 0.1, 0.5, 14]], anal: [[0.56, 0.88, 0.09, 0.6, 9]], sc: 0, eye: [0.13, 0.28, 0.027, '#ffd84a'], marks: M => { const g = M.c; M.run('#e8403a', 0.014, 0.86, 0.26, 1); M.run('#e8403a', 0.014, -0.8, 0.26, 1); [[0.38, 0.35], [0.38, -0.4], [0.56, -0.02], [0.74, 0.35], [0.74, -0.4], [0.92, 0]].forEach(([t, k], i) => { const [x, y] = M.T(t, k); for (let n = 0; n < 6; n++) leaf(g, x, y, n * 1.047, 0.058, 0.019, i % 2 ? '#1c4ac8' : '#1a9ab0', '#8ad8f0'); dot(g, x, y, 0.017, 0.017, '#e8403a'); }); [0.46, 0.65, 0.84].forEach(t => { const [x, y] = M.T(t, 0.3); leaf(g, x, y + 0.03, -1.2, 0.05, 0.012, '#2a9a5a', '#a8e8a0'); }); } }),
      ibtham: (c, sp) => {
        // a rug with fringes, swimming low
        const S = through([[-0.42, 0.02, 0.13], [-0.2, -0.05, 0.165], [0.02, 0.03, 0.16], [0.22, 0.07, 0.15], [0.42, -0.02, 0.13]], 120); const e = S[119]; for (let i = 0; i < 9; i++) { const k = -0.9 + i * 0.225; const [x, y] = off(e, k); line(c, i % 2 ? '#ffd84a' : '#fff0d0', 0.012, x, y, x + 0.05, y + 0.006, x + 0.1, y + (i % 2 ? 0.012 : -0.008)); } flesh(c, S, sp);
        within(c, () => h.strip(c, S, -1, 1), () => { [[0.88, '#1c3a7a', 0.04], [-0.88, '#1c3a7a', 0.04], [0.68, '#ffd84a', 0.012], [-0.68, '#ffd84a', 0.012]].forEach(([k, q, w]) => { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 50; i++) c.lineTo(...off(at(S, i / 50), k)); c.stroke(); }); [0.42, 0.62, 0.82].forEach((t, i) => { const [x, y] = off(at(S, t), 0); P(c, i % 2 ? '#1c3a7a' : '#ffd84a', x - 0.075, y, x, y - 0.085, x + 0.075, y, x, y + 0.085); P(c, i % 2 ? '#ffd84a' : '#1c3a7a', x - 0.045, y, x, y - 0.05, x + 0.045, y, x, y + 0.05); P(c, '#fff0d0', x - 0.02, y, x, y - 0.022, x + 0.02, y, x, y + 0.022); }); });
        dot(c, -0.35, 0.0, 0.145, 0.135, sp.top); dot(c, -0.354, -0.004, 0.135, 0.125, rad(c, -0.4, -0.06, 0.21, shade(sp.body, 1.35), sp.body, sp.top)); face(c, 'happy', -0.365, 0.005, 0.78); [[-0.12, 0.13, 1.9], [0.16, 0.2, 1.4]].forEach(([x, y, a]) => fan(c, x, y, a, a - 0.6, 0.1, '#ffd84a', { n: 5, tip: '#fff4c0', ta: 1, root: 0.04 })); fan(c, -0.05, -0.15, -2.0, -1.0, 0.11, '#ffd84a', { n: 6, tip: '#fff4c0', ta: 1, root: 0.05 });
      },
      ibden: (c, sp) => {
        lamp(c, 0, 0, 0.5, '#ffb86a'); heartTail(c, 0.26, 0.02, 1.15, '#ffc83a', '#fff4b0'); line(c, '#d8a02a', 0.018, 0, -0.27, 0.01, -0.33, 0, -0.39); P(c, '#d8a02a', -0.08, -0.23, -0.035, -0.31, 0.035, -0.31, 0.08, -0.23); const cols = ['#e8304a', '#2a9ae8', '#ffb83a', '#3ab87a', '#a85ae8', '#ff7a3a', '#3ad0c8']; dot(c, 0, 0, 0.28, 0.255, '#8a5a1a');
        within(c, () => { c.beginPath(); c.ellipse(0, 0, 0.27, 0.245, 0, 0, TAU); c.closePath(); }, () => { for (let j = 0; j < 8; j++) for (let i = 0; i < 10; i++) { const x = -0.29 + i * 0.066 + (j % 2) * 0.033; const y = -0.24 + j * 0.068; const q = cols[(i * 2 + j * 3) % 7]; P(c, q, x - 0.028, y, x, y - 0.031, x + 0.028, y, x, y + 0.031); dot(c, x - 0.006, y - 0.007, 0.01, 0.009, 'rgba(255,255,255,.65)'); } dot(c, -0.02, 0.03, 0.17, 0.12, '#fff0c0'); dot(c, -0.02, 0.03, 0.155, 0.108, rad(c, -0.02, 0.0, 0.17, '#ffffff', '#ffe89a', '#ffc85a')); }); face(c, 'smile', -0.03, 0.02, 1, '#c8702a'); P(c, '#d8a02a', -0.07, 0.235, 0.07, 0.235, 0.03, 0.3, -0.03, 0.3); line(c, '#ffc83a', 0.014, 0, 0.3, 0.0, 0.36); sideFin(c, 0.16, 0.1, '#ffc83a', '#fff4b0', 1.1);
      },
      ibcaphe: (c, sp) => {
        // a copper coffee pot
        heartTail(c, 0.25, 0.1, 1.05, '#4aa8b8', '#d8fff8'); line(c, '#7a3a1a', 0.05, 0.16, -0.13, 0.3, -0.2, 0.46, -0.25); line(c, '#c8844a', 0.028, 0.16, -0.135, 0.3, -0.205, 0.45, -0.255); [0, 1, 2].forEach(i => veil(c, -0.1 + i * 0.07, -0.23, -1.7 + i * 0.12, 0.14, 0.017, '#ffffff', { ph: i * 2, a: 0.65, end: 0, lines: 0, amp: 0.28 }));
        const b = () => trace(c, [-0.2, -0.19, -0.13, -0.1, -0.25, 0.06, -0.24, 0.22, 0.0, 0.265, 0.23, 0.22, 0.24, 0.06, 0.13, -0.1, 0.18, -0.19, 0.0, -0.17]); b(); c.fillStyle = grad(c, -0.25, 0, 0.25, 0, shade(sp.body, 1.35), sp.body, sp.top); c.fill(); within(c, b, () => { for (let i = 0; i < 10; i++) { c.strokeStyle = rgba(sp.top, 0.65); c.lineWidth = 0.01; c.beginPath(); c.arc(-0.22 + i * 0.052, 0.22, 0.026, 3.14, 6.28); c.stroke(); } line(c, rgba(sp.top, 0.65), 0.012, -0.28, 0.175, 0, 0.19, 0.28, 0.175); line(c, '#ffe0b0', 0.012, -0.16, -0.085, 0, -0.07, 0.16, -0.085); }); blob(c, sp.body, -0.17, -0.2, -0.29, -0.21, -0.22, -0.14); dot(c, 0, -0.19, 0.185, 0.04, sp.top); dot(c, 0, -0.192, 0.165, 0.03, '#4a2414'); dot(c, -0.02, -0.196, 0.11, 0.016, '#b8784a'); face(c, 'happy', -0.04, 0.05, 1.05); sideFin(c, 0.13, 0.08, '#4aa8b8', '#d8fff8', 1.1);
      },
      // ---- epic
      ibgalata: (c, sp) => {
        lamp(c, 0, -0.1, 0.45, '#ffd08a'); [-0.6, -0.2, 0.2, 0.6].forEach((a, i) => leaf(c, 0.17, 0.08, a, 0.34 - (i % 3 ? 0 : 0.04), 0.06, '#4a8ac8', '#d8f4ff')); const b = () => trace(c, [-0.19, -0.13, 0.17, -0.13, 0.19, 0.1, 0.21, 0.29, 0.0, 0.31, -0.23, 0.29, -0.21, 0.1]); b(); c.fillStyle = grad(c, -0.2, 0, 0.2, 0, shade(sp.body, 1.2), sp.body, sp.top); c.fill(); within(c, b, () => { for (let j = 0; j < 9; j++) for (let i = 0; i < 6; i++) { c.strokeStyle = 'rgba(120,84,60,.35)'; c.lineWidth = 0.007; c.strokeRect(-0.24 + i * 0.085 + (j % 2) * 0.04, -0.13 + j * 0.052, 0.085, 0.052); } });
        box(c, -0.215, -0.16, 0.415, 0.035, 0.008, '#fff0d8'); box(c, -0.2, -0.225, 0.385, 0.07, 0.008, shade(sp.body, 1.1)); [-0.155, -0.075, 0.005, 0.085].forEach(x => box(c, x, -0.215, 0.05, 0.055, 0.024, '#ffd86a')); box(c, -0.215, -0.245, 0.415, 0.026, 0.008, '#fff0d8'); P(c, grad(c, -0.2, 0, 0.2, 0, '#8ab8e0', '#4a7ab0'), -0.215, -0.243, -0.007, -0.36, 0.2, -0.243); line(c, '#ffd04a', 0.012, -0.007, -0.35, -0.007, -0.39); face(c, 'smile', -0.05, 0.03, 1.1, '#3a7ac8'); sideFin(c, 0.09, 0.13, '#4a8ac8', '#d8f4ff', 1.2); [[-0.42, -0.2], [0.36, -0.24]].forEach(([x, y]) => { line(c, '#ffffff', 0.013, x - 0.07, y - 0.025, x - 0.03, y - 0.05, x, y); line(c, '#ffffff', 0.013, x, y, x + 0.03, y - 0.05, x + 0.07, y - 0.025); });
      },
      ibmeo: (c, sp) => {
        // the street cat who owns the harbour
        const S = through([[-0.24, 0.05, 0.08], [-0.1, 0.08, 0.13], [0.05, 0.1, 0.145], [0.2, 0.05, 0.105], [0.33, -0.04, 0.05]], 60); heartTail(c, 0.32, -0.05, 1.1, sp.top, '#fff0d8'); flesh(c, S, sp); within(c, () => h.strip(c, S, -1, 1), () => { for (let i = 0; i < 6; i++) { const p = at(S, 0.35 + i * 0.11); line(c, rgba(sp.top, 0.8), 0.022, ...off(p, 1), ...off(p, 0.5), ...off(p, 0.1)); } });
        [[-0.38, -0.16, -0.3], [-0.14, -0.16, 0.3]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => { P(c, sp.top, -0.075, 0.06, 0, -0.13, 0.075, 0.06); P(c, '#ffb8b0', -0.042, 0.04, 0, -0.08, 0.042, 0.04); })); dot(c, -0.26, -0.01, 0.195, 0.17, sp.top); dot(c, -0.265, -0.015, 0.183, 0.159, rad(c, -0.33, -0.08, 0.27, shade(sp.body, 1.3), sp.body)); dot(c, -0.27, 0.07, 0.1, 0.065, '#ffffff'); [-0.045, 0, 0.045].forEach(d => line(c, sp.top, 0.02, -0.265 + d, -0.165, -0.265 + d * 0.8, -0.1)); face(c, 'cat', -0.27, -0.01, 1.2, '#4ab85a'); dot(c, -0.27, 0.038, 0.017, 0.012, '#ff8a9a'); [-1, 1].forEach(d => [0, 0.024].forEach(k => line(c, '#ffffff', 0.006, -0.27 + d * 0.09, 0.055 + k, -0.27 + d * 0.15, 0.05 + k, -0.27 + d * 0.21, 0.055 + k * 2)));
        line(c, '#e8303a', 0.03, -0.38, 0.125, -0.26, 0.175, -0.14, 0.12); nazar(c, -0.265, 0.19, 0.045); [[-0.03, 0.21, 2.0], [0.12, 0.2, 1.4]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.13, 0.045, sp.body, '#ffffff')); sparks(c, [[-0.5, -0.24, 0.034], [0.42, 0.22, 0.034]], sp.aura);
      },
      ibtram: (c, sp) => {
        lamp(c, -0.42, 0.08, 0.2, '#ffe89a'); heartTail(c, 0.35, 0.05, 1, '#ffd84a', '#fff4b0'); line(c, '#3a3a4a', 0.016, 0.05, -0.24, 0.14, -0.31, 0.24, -0.38); box(c, -0.4, -0.23, 0.76, 0.04, 0.02, '#fff4e0'); box(c, -0.38, -0.2, 0.73, 0.4, 0.05, '#8a141e'); box(c, -0.37, -0.19, 0.71, 0.38, 0.045, grad(c, 0, -0.19, 0, 0.19, '#f0485a', '#d8202e', '#b01824')); box(c, -0.37, -0.02, 0.71, 0.022, 0, '#fff4e0'); box(c, -0.37, 0.145, 0.71, 0.014, 0, '#ffd84a'); [-0.33, -0.15, 0.03, 0.19].forEach((x, i) => { box(c, x, -0.165, 0.14, 0.125, 0.03, '#fff4e0'); box(c, x + 0.012, -0.155, 0.116, 0.105, 0.024, grad(c, 0, -0.15, 0, -0.05, '#e8fbff', '#9ad4f0')); }); dot(c, 0.1, -0.095, 0.03, 0.032, '#3a2a2a'); dot(c, 0.1, -0.085, 0.022, 0.022, '#ffd8bc'); [-0.23, -0.11, 0.1, 0.22].forEach(x => { dot(c, x, 0.2, 0.05, 0.048, '#22222e'); dot(c, x, 0.2, 0.022, 0.021, '#b8c4d4'); }); line(c, '#5a6478', 0.016, -0.5, 0.255, 0.5, 0.255); face(c, 'happy', -0.18, 0.065, 0.9); dot(c, -0.355, 0.07, 0.022, 0.026, '#ffe89a'); nazar(c, 0.21, 0.065, 0.045); sideFin(c, 0.05, 0.08, '#ffd84a', '#fff4b0', 1.1); sparks(c, [[-0.5, -0.24, 0.034], [0.46, 0.2, 0.034]], sp.aura);
      },
      // ---- legends
      ibcongchua: (c, sp) => {
        lamp(c, -0.05, 0, 0.55, '#ffc8e0'); mermaid(c, sp, { tail: [[-0.14, 0.13, 0.082], [-0.02, 0.21, 0.09], [0.15, 0.2, 0.07], [0.29, 0.08, 0.05], [0.38, -0.03, 0.028]], fluke: 0.25, head: [-0.2, -0.1, 0.108], body: [-0.17, 0.08, 0.06, 0.07], arm: [-0.3, 0.07, -0.38, 0.05, -0.42, -0.01], arm2: [-0.05, 0.07, 0.0, 0.03, -0.02, -0.04], locks: [[0.5, 0.3, 1], [0.75, 0.3, 2]], top: (g, x, y, w) => { P(g, '#2a9ab8', x - w, y - 0.03, x + w, y - 0.04, x + w * 1.05, y + 0.06, x - w * 1.05, y + 0.06); line(g, '#ffd84a', 0.016, x - w, y + 0.055, x, y + 0.075, x + w, y + 0.055); gem(g, x, y - 0.01, 0.016, '#e8304a'); } });
        // the tower in the palm of her hand
        dot(c, -0.445, 0.02, 0.09, 0.03, '#9a8a80'); box(c, -0.51, -0.045, 0.13, 0.055, 0.005, '#fff4e4'); box(c, -0.515, -0.055, 0.14, 0.014, 0.003, '#d8643c'); box(c, -0.475, -0.155, 0.06, 0.105, 0.004, '#fffaf0'); box(c, -0.483, -0.163, 0.076, 0.012, 0.003, '#e0ccb8'); dot(c, -0.445, -0.168, 0.027, 0.028, '#7a90a8'); line(c, '#ffd84a', 0.008, -0.445, -0.19, -0.445, -0.235); [-0.495, -0.45, -0.405].forEach(x => box(c, x, -0.035, 0.015, 0.024, 0.006, '#ffd86a')); dot(c, -0.445, -0.115, 0.01, 0.014, '#ffd86a');
        blob(c, '#ffd84a', -0.3, -0.185, -0.2, -0.235, -0.1, -0.185, -0.12, -0.215, -0.2, -0.26, -0.28, -0.215); gem(c, -0.2, -0.225, 0.018, '#2a9ab8'); veil(c, -0.13, -0.2, 0.35, 0.38, 0.07, '#ffd8ec', { ph: 1, tip: '#ffffff', a: 0.6, end: 0.4, lines: 3, amp: 0.12 }); tulip(c, 0.02, -0.03, 0.8); sparks(c, [[-0.52, 0.2, 0.036], [0.3, -0.26, 0.038], [0.5, 0.22, 0.034]], sp.aura);
      },
      // the carpet that flies, shaped by the wind into a ray
      ibthambay: (c, sp) => {
        lamp(c, 0, 0, 0.6, '#c8a0ff'); const b = () => trace(c, [-0.36, 0.0, -0.22, -0.12, -0.06, -0.31, 0.14, -0.34, 0.12, -0.12, 0.22, 0.0, 0.12, 0.12, 0.14, 0.34, -0.06, 0.31, -0.22, 0.12]); for (let i = 0; i < 5; i++) veil(c, 0.18, -0.03 + i * 0.015, -0.3 + i * 0.15, 0.36, 0.034, i % 2 ? '#ffd84a' : '#e8405a', { ph: i, tip: '#fff4c0', a: 1, end: 0.4, lines: 1, amp: 0.1 }); [[-0.32], [0.32]].forEach(([y]) => { for (let i = 0; i < 8; i++) line(c, i % 2 ? '#ffd84a' : '#fff4d0', 0.011, -0.05 + i * 0.027, y, -0.05 + i * 0.027, y * 1.06, -0.045 + i * 0.027, y * 1.13); });
        b(); c.fillStyle = shade(sp.top, 0.85); c.fill(); put(c, -0.005, 0, 0, 0.95, () => { b(); c.fillStyle = rad(c, -0.08, 0, 0.4, shade(sp.body, 1.2), sp.body, sp.top); c.fill(); }); put(c, -0.015, 0, 0, 0.82, () => { b(); c.strokeStyle = '#ffd84a'; c.lineWidth = 0.018; c.stroke(); }); within(c, b, () => { [[0.02, -0.2], [0.02, 0.2], [0.05, 0]].forEach(([x, y], i) => { for (let k = 0; k < 8; k++) leaf(c, x, y, k * 0.785, 0.075, 0.021, k % 2 ? '#3ad0c8' : '#ffd84a', '#fff4d0'); dot(c, x, y, 0.024, 0.024, '#e8304a'); }); [[-0.09, -0.14], [-0.09, 0.14], [0.09, -0.1], [0.09, 0.1], [0.1, -0.27], [0.1, 0.27]].forEach(([x, y]) => P(c, '#ffb0c0', x - 0.022, y, x, y - 0.026, x + 0.022, y, x, y + 0.026)); }); face(c, 'happy', -0.2, 0.0, 0.85); [[-0.48, -0.2, 0.036], [0.42, -0.26, 0.038], [0.44, 0.26, 0.034]].forEach(([x, y, r]) => star(c, x, y, r, '#ffe88a', 0.2)); sparks(c, [[-0.46, 0.22, 0.036], [0.54, 0.02, 0.03]], sp.aura);
      },
      ibcong: (c, sp) => {
        // the Sultan's peacock
        lamp(c, 0.05, -0.02, 0.6, '#8affe0'); for (let j = 0; j < 2; j++) for (let i = 0; i < 11 - j * 2; i++) { const a = -1.5 + (i / (10 - j * 2)) * 2.3; const l = j ? 0.36 : 0.5; const x = 0.02 + Math.cos(a) * l; const y = 0.05 + Math.sin(a) * l * 0.72; line(c, '#2a9a7a', 0.012, 0.02, 0.05, (x + 0.02) / 2, y * 0.6, x, y); leaf(c, x - Math.cos(a) * 0.13, y - Math.sin(a) * 0.1, a, 0.17, 0.052, '#1f9a7a', '#b8f8a0'); dot(c, x, y, 0.034, 0.034, '#ffc83a'); dot(c, x, y, 0.025, 0.025, '#2ab0c8'); dot(c, x, y, 0.013, 0.013, '#1c2a8a'); }
        const S = through([[-0.14, 0.1, 0.07], [-0.02, 0.15, 0.115], [0.13, 0.14, 0.09], [0.25, 0.07, 0.04]], 60); flesh(c, S, sp); scales(c, S, '#0c4a9a', { t0: 0.1, t1: 0.95, rows: 6, a: 0.6, lit: 0.9, fill: '#6ae8f0' }); flesh(c, through([[-0.09, 0.13, 0.08], [-0.21, 0.07, 0.056], [-0.23, -0.04, 0.046], [-0.21, -0.12, 0.05]], 50), sp); dot(c, -0.22, -0.13, 0.085, 0.08, rad(c, -0.26, -0.17, 0.13, '#8af0ff', sp.body, sp.top)); P(c, '#ffb83a', -0.295, -0.145, -0.37, -0.11, -0.29, -0.1); dot(c, -0.25, -0.14, 0.028, 0.032, '#1c1428'); dot(c, -0.258, -0.152, 0.01, 0.011, '#ffffff'); dot(c, -0.2, -0.1, 0.022, 0.014, 'rgba(255,130,170,.7)'); [-0.3, 0, 0.3].forEach(d => { line(c, '#2a9a7a', 0.008, -0.21, -0.2, -0.21 + d * 0.13, -0.27); dot(c, -0.21 + d * 0.15, -0.285, 0.016, 0.018, '#ffd84a'); });
        // a jewelled turban
        dot(c, -0.205, -0.195, 0.085, 0.045, '#ffffff'); line(c, '#e8304a', 0.014, -0.28, -0.19, -0.2, -0.215, -0.13, -0.19); gem(c, -0.215, -0.205, 0.017, '#e8304a'); line(c, '#ffd84a', 0.02, -0.28, 0.06, -0.21, 0.095, -0.15, 0.05); [[0.0, 0.25, 2.0], [0.1, 0.24, 1.4]].forEach(([x, y, a]) => leaf(c, x, y - 0.02, a, 0.1, 0.035, '#1f9a7a', '#b8f8a0')); sparks(c, [[-0.46, -0.22, 0.036], [-0.46, 0.2, 0.034], [0.2, 0.31, 0.034]], sp.aura);
      },
      // the ram of the golden fleece, who swam this way once
      ibcuu: (c, sp) => {
        lamp(c, 0, 0, 0.58, '#ffe08a'); const S = through([[-0.26, 0.02, 0.09], [-0.14, 0.05, 0.13], [0.02, 0.08, 0.16], [0.18, 0.04, 0.115], [0.32, -0.05, 0.06], [0.42, -0.13, 0.032]], 80); const e = S[79]; fan(c, e.x, e.y, -1.5, 0.45, 0.24, '#2a9ab8', { n: 8, tip: '#c8fff8', ta: 1, notch: 0.2, root: 0.04 }); flesh(c, S, sp); scales(c, S, '#c8821a', { t0: 0.55, t1: 0.97, rows: 7, a: 0.7, lit: 0.8, fill: '#fff0a0' }); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const [x, y] = off(at(S, 0.12 + i * 0.075 + (j % 2) * 0.035), 0.95 - j * 0.6); dot(c, x, y, 0.06, 0.056, '#e8a42a'); dot(c, x - 0.008, y - 0.01, 0.05, 0.046, '#ffd85a'); c.strokeStyle = '#fff4b8'; c.lineWidth = 0.009; c.beginPath(); c.arc(x - 0.004, y - 0.004, 0.024, 1, 5.4); c.stroke(); }
        dot(c, -0.28, -0.02, 0.14, 0.15, '#c89a7a'); dot(c, -0.285, -0.024, 0.13, 0.14, rad(c, -0.33, -0.08, 0.22, '#fff8e8', '#ffe8c8', '#e0b890')); for (let i = 0; i < 8; i++) { const a = -2.7 + i * 0.3; dot(c, -0.27 + Math.cos(a) * 0.125, -0.04 + Math.sin(a) * 0.125, 0.052, 0.048, i % 2 ? '#ffd85a' : '#ffe88a'); } [[-0.435, 1], [-0.115, -1]].forEach(([x, d]) => { c.strokeStyle = '#8a5a2a'; c.lineWidth = 0.062; c.beginPath(); c.arc(x, -0.03, 0.075, d > 0 ? -1.2 : -1.94, d > 0 ? -5.6 : 2.5, d > 0); c.stroke(); c.strokeStyle = '#e8c08a'; c.lineWidth = 0.044; c.stroke(); }); face(c, 'smile', -0.29, -0.01, 0.92, '#2a9ab8'); dot(c, -0.29, 0.032, 0.02, 0.013, '#b87a6a'); tulip(c, -0.27, -0.15, 0.55);
        [[-0.05, 0.2, 2.0], [0.1, 0.19, 1.3]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.16, 0.05, '#2a9ab8', '#c8fff8')); sparks(c, [[-0.54, -0.24, 0.036], [0.14, -0.24, 0.034], [0.5, 0.18, 0.036]], sp.aura);
      },
      // ---- the monster of the Bosphorus: long neck, tiled back, a taste for tea
      ibquai: (c, sp) => {
        lamp(c, 0, 0, 0.7, '#5ad8e8'); c.translate(0, 0.012); c.scale(0.94, 0.94); paddle(c, 0.24, 0.16, 0.5, 0.3, 0.16, shade(sp.top, 0.85), sp.fin); const T = through([[0.1, 0.12, 0.16], [0.3, 0.1, 0.1], [0.46, -0.02, 0.06], [0.55, -0.16, 0.03]], 60); flesh(c, T, sp); [-0.9, 0.1].forEach(a => leaf(c, 0.55, -0.16, a - 0.6, 0.18, 0.055, sp.fin, sp.tip)); const b = () => trace(c, [-0.24, 0.12, -0.14, -0.04, 0.04, -0.12, 0.2, -0.05, 0.32, 0.1, 0.24, 0.23, 0.02, 0.27, -0.2, 0.23]); b(); c.fillStyle = grad(c, 0, -0.12, 0, 0.27, sp.top, sp.body, sp.belly); c.fill();
        within(c, b, () => { for (let j = 0; j < 3; j++) for (let i = 0; i < 7; i++) { const x = -0.16 + i * 0.075 + (j % 2) * 0.037; const y = -0.06 + j * 0.072; P(c, '#ffffff', x - 0.035, y, x, y - 0.034, x + 0.035, y, x, y + 0.034); P(c, ['#e8403a', '#1c5ac8', '#1a9ab0'][(i + j) % 3], x - 0.023, y, x, y - 0.022, x + 0.023, y, x, y + 0.022); dot(c, x, y, 0.007, 0.007, '#ffe88a'); } }); [[-0.08, -0.09], [0.03, -0.125], [0.14, -0.1], [0.24, -0.02]].forEach(([x, y], i) => tulip(c, x, y + 0.02, 0.62 - i * 0.05, ['#e8304a', '#ffb83a', '#a85ae8', '#ff7a9a'][i], '#fff0d0', 0.1 * i));
        const N = through([[-0.12, 0.13, 0.12], [-0.27, 0.06, 0.082], [-0.33, -0.07, 0.068], [-0.32, -0.18, 0.07]], 60); flesh(c, N, sp); for (let i = 0; i < 5; i++) { const [x, y] = off(at(N, 0.2 + i * 0.15), -0.35); nazar(c, x, y, 0.024); } dot(c, -0.35, -0.19, 0.185, 0.155, sp.top); dot(c, -0.355, -0.194, 0.174, 0.144, rad(c, -0.42, -0.26, 0.28, shade(sp.body, 1.35), sp.body, sp.top)); dot(c, -0.39, -0.115, 0.12, 0.066, sp.belly); face(c, 'smile', -0.385, -0.185, 1.2, '#e87a2a'); [[-0.51, 2.9], [-0.18, 0.2]].forEach(([x, a]) => fan(c, x, -0.17, a - 0.5, a + 0.5, 0.11, sp.fin, { n: 4, tip: sp.tip, ta: 1, notch: 0.2, root: 0.03 }));
        P(c, '#a81a2a', -0.4, -0.32, -0.385, -0.4, -0.29, -0.4, -0.27, -0.32); P(c, '#d8283a', -0.392, -0.322, -0.378, -0.393, -0.297, -0.393, -0.28, -0.322); line(c, '#ffd84a', 0.012, -0.335, -0.395, -0.25, -0.385, -0.235, -0.32); dot(c, -0.235, -0.31, 0.014, 0.022, '#ffd84a');
        paddle(c, -0.12, 0.2, 2.1, 0.27, 0.17, sp.body, sp.fin); paddle(c, 0.12, 0.22, 1.0, 0.2, 0.14, sp.body, sp.fin); [[-0.46, 0.28], [0.42, 0.28]].forEach(([x, y]) => line(c, '#c8f4ff', 0.014, x - 0.1, y, x, y + 0.025, x + 0.1, y)); sparks(c, [[-0.6, 0.06, 0.036], [0.36, -0.26, 0.038], [0.62, 0.16, 0.034]], sp.aura);
      },
      // ---- the weather
      ibrainbow: spirit('rainbow', 'tuna', { h: 0.14, dor: null, anal: null }), ibthunder: spirit('thunder', 'barb', { h: 0.155 }), ibfrost: spirit('frost', 'jack', { h: 0.15 }), ibaurora: spirit('aurora', 'perch'), ibcomet: spirit('comet', 'trout', { h: 0.115 }), ibghost: spirit('ghost', 'goby', { h: 0.115 }),
      ibblossom: spirit('blossom', 'snapper', { h: 0.15 }, { petal: ['#ff5a8a', '#ffe0ec', '#ffd84a', 6], over: c => { tulip(c, 0.28, 0.32, 0.6); tulip(c, -0.36, -0.14, 0.6, '#ffb83a', '#fff0b0', -0.3); } }), iblantern: spirit('lantern', 'disc', { h: 0.18 }, { lamp: (c, x, y) => { P(c, '#d8a02a', x - 0.04, y - 0.05, x, y - 0.1, x + 0.04, y - 0.05); dot(c, x, y, 0.055, 0.058, '#d8a02a'); ['#e8304a', '#2a9ae8', '#3ab87a', '#ffb83a'].forEach((q, i) => dot(c, x + Math.cos(i * 1.57 + 0.78) * 0.025, y + Math.sin(i * 1.57 + 0.78) * 0.027, 0.021, 0.021, q)); } }), ibgolden: spirit('golden', 'carp', { h: 0.14 }),
    };
  };

  const f = W.brush.row('istanbul');
  const fish = [
    f('ibhamsi', 1, ['Black Sea Anchovy', 'Cá Cơm Biển Đen'], [0.005, 0.03], ['#2a5a8a', '#a8cce4', '#ffffff', '#b8d4e4', '#ffffff']),
    f('ibistavrit', 1, ['Bosphorus Horse Mackerel', 'Cá Sòng Bosphorus'], [0.03, 0.4], ['#5a7a7a', '#c0d4c8', '#ffffff', '#a8b890', '#f0f8d0']),
    f('ibcinekop', 1, ['Little Lüfer', 'Cá Lüfer Nhỏ'], [0.05, 0.5], ['#3a6478', '#9ac0cc', '#ffffff', '#5a8494', '#c0dce4']),
    f('ibbarbun', 1, ['Striped Red Mullet', 'Cá Phèn Đỏ Sọc'], [0.05, 0.5], ['#c84a4a', '#ff9a8a', '#ffe8e0', '#e85a5a', '#ffd0b8']),
    f('ibzargana', 1, ['Golden Horn Garfish', 'Cá Nhói Sừng Vàng'], [0.05, 0.6], ['#1a7a8a', '#8ad8d0', '#ffffff', '#4ab0b0', '#d0fff4']),
    f('ibkupes', 1, ['Golden-lined Bogue', 'Cá Bogue Sọc Vàng'], [0.05, 0.4], ['#7a8a6a', '#d0dcc0', '#ffffff', '#c8d0a8', '#fbffe8']),
    f('ibizmarit', 1, ['Bosphorus Picarel', 'Cá Picarel Bosphorus'], [0.03, 0.2], ['#6a7ea0', '#c4d0e4', '#ffffff', '#4a90d8', '#d8ecff']),
    f('ibpalamut', 2, ['Bosphorus Bonito', 'Cá Ngừ Palamut'], [0.8, 7], ['#1f4a78', '#7aa8d0', '#ffffff', '#3a6a9a', '#a8d0f0']),
    f('ibkalkan', 2, ['Black Sea Turbot', 'Cá Bơn Kalkan'], [1, 12], ['#5a4640', '#947a6c', '#d8c0ac', '#7a6054', '#c8a898']),
    f('ibsimit', 2, ['Simit Fish', 'Cá Bánh Vòng Simit'], [0.1, 0.9], ['#a8541a', '#e09a4a', '#ffe0a8', '#e8405a', '#ffd0c8']),
    f('iblokum', 2, ['Turkish Delight Fish', 'Cá Kẹo Lokum'], [0.1, 0.8], ['#e87aa8', '#ffa8c8', '#ffffff', '#5ab86a', '#d8f8b0']),
    f('ibtulip', 2, ['Tulip Fish', 'Cá Tulip'], [0.1, 1], ['#c81a3a', '#f04a5a', '#ffd08a', '#3a9a5a', '#c8f8a0']),
    f('ibnazar', 2, ['Nazar Charm Fish', 'Cá Bùa Nazar'], [0.2, 1.6], ['#1a3ab8', '#3a6ae8', '#ffffff', '#2a5ad8', '#b8e8ff']),
    f('ibiznik', 3, ['Iznik Tile Fish', 'Cá Gạch Men Iznik'], [0.5, 4], ['#c8d8ec', '#ffffff', '#ffffff', '#1c4ac8', '#8ad8f0']),
    f('ibtham', 3, ['Woven Carpet Fish', 'Cá Thảm Dệt'], [0.8, 6], ['#a81a2a', '#e03a48', '#ff8a7a', '#ffd84a', '#fff4c0']),
    f('ibden', 3, ['Mosaic Lamp Fish', 'Cá Đèn Khảm Màu'], [0.6, 4.5], ['#a8641a', '#ffb83a', '#fff0c0', '#ffc83a', '#fff4b0'], {}, { ph: ['night', 'dusk'], or: { wx: ['firework', 'fog'] } }),
    f('ibcaphe', 3, ['Copper Coffee Fish', 'Cá Ấm Cà Phê Đồng'], [0.4, 3], ['#8a3a14', '#d87a3a', '#ffd0a0', '#4aa8b8', '#d8fff8']),
    f('ibkiem', 3, ['Marmara Swordfish', 'Cá Kiếm Marmara'], [30, 200], ['#1a2a50', '#4a6aa0', '#e8f0ff', '#2a3f70', '#7a9ad0'], { art: 'noble', kind: 'sword', bill: 1, tail: 'sickle', metal: 1, eye: '#a8e0ff', er: 0.017 }),
    f('ibgalata', 4, ['Galata Tower Fish', 'Cá Tháp Galata'], [5, 30], ['#a87a58', '#e8c8a0', '#fff4e0', '#4a8ac8', '#d8f4ff'], { aura: '#ffdca0' }),
    f('ibmeo', 4, ['Harbour Cat Fish', 'Cá Mèo Bến Cảng'], [2, 9], ['#d87a2a', '#ffb868', '#ffffff', '#e8923a', '#fff0d8'], { aura: '#ffe0b0' }),
    f('ibtram', 4, ['Nostalgic Tram Fish', 'Cá Tàu Điện Hoài Niệm'], [4, 24], ['#a81824', '#e02c3a', '#fff4e0', '#ffd84a', '#fff4b0'], { aura: '#ffd8b0' }),
    f('ibheo', 4, ['Bosphorus Dolphin', 'Cá Heo Eo Biển Bosphorus'], [90, 260], ['#2a4a6a', '#6a94b8', '#fff4dc', '#2a4a6a', '#8ab0cc'], { art: 'dolphin', fx: 'bubbles', aura: '#c0ecff' }, { ph: ['dawn', 'day', 'dusk'] }),
    f('ibcongchua', 5, ['Maiden of the Tower', 'Công Chúa Tháp Biển'], [30, 90], ['#b83a7a', '#ff8ab8', '#fff0f8', '#4ac0d0', '#e0fff8'], { scales: '#b82a6a', hair: '#4a2418', hair2: '#b8683a', iris: '#3a9a8a', aura: '#ffc8e0' }, { ph: ['dusk', 'dawn'], or: { wx: ['petals', 'fog'] } }),
    f('ibthambay', 5, ['Flying Carpet Ray', 'Thảm Bay Thần Kỳ'], [20, 90], ['#4a1a8a', '#8a3ad0', '#ffc0f0', '#ffd84a', '#fff4c0'], { aura: '#d8b0ff' }, { ph: ['night'], or: { wx: ['wind', 'meteor'] } }),
    f('ibcong', 5, ['The Sultan\u2019s Peacock', 'Công Xanh Của Sultan'], [8, 40], ['#1c4aa8', '#2a9ad8', '#b8f8ff', '#1f9a7a', '#b8f8a0'], { aura: '#a0ffe0' }, { ph: ['day', 'dawn'], or: { wx: ['rainbow', 'petals'] } }),
    f('ibcuu', 5, ['Ram of the Golden Fleece', 'Cừu Lông Vàng'], [80, 300], ['#c8821a', '#ffc84a', '#fff8d0', '#2a9ab8', '#c8fff8'], { aura: '#ffe88a' }, { ph: ['dawn', 'day'], or: { wx: ['sand', 'rainbow'] } }),
    { ...f('ibquai', 6, ['Canavar of the Bosphorus', 'Quái Vật Bosphorus'], [7000, 30000], ['#1a6a8a', '#5ac8d8', '#fff8dc', '#ff8a5a', '#ffe0a8'], { sz: 2.6, aura: '#8aecff' }), sk: 'wave' },
    ...W.brush.spirits(f, 'ib', {
      rainbow: [['Rainbow Bonito', 'Cá Ngừ Cầu Vồng'], [1, 9]], thunder: [['Thunder Bream', 'Cá Vền Sấm'], [0.5, 5]], frost: [['Snow over the Strait', 'Cá Tuyết Rơi Eo Biển'], [0.5, 5]],
      aurora: [['Aurora Sea Bass', 'Cá Vược Cực Quang'], [0.8, 8]], comet: [['Caravan Star Fish', 'Cá Sao Lữ Hành'], [0.4, 4]], ghost: [['Ferry Fog Goby', 'Cá Bống Sương Bến Phà'], [0.05, 0.6]],
      blossom: [['Tulip Season Snapper', 'Cá Hồng Mùa Tulip'], [0.6, 5]], lantern: [['Bazaar Lamp Fish', 'Cá Đèn Chợ Lớn'], [0.4, 4]], golden: [['Gold Bazaar Carp', 'Cá Chép Chợ Vàng'], [1, 9]],
    }),
  ];
  W.add({
    maps: {
      istanbul: {
        icon: '🌷', n: ['Istanbul', 'Istanbul'], d: ['Where two continents share one strait, tea and gulls', 'Nơi hai châu lục chung một eo biển, trà nóng và mòng biển'],
        wx: [['clear', 22], ['rain', 12], ['wind', 11], ['fog', 9], ['petals', 9], ['storm', 7], ['rainbow', 7], ['firework', 6], ['snow', 5], ['meteor', 5], ['sand', 4], ['aurora', 3]],
        feat: ['🌷', 'Sultan of the Bosphorus', 'Sultan Eo Biển Bosphorus'], track: 'boss-kraken',
        water: { night: ['#36588a', '#20406e', '#122a52', '#091834'], dawn: ['#ffd8b8', '#e8a8a4', '#8a86ac', '#40547e'], day: ['#c0ecf0', '#62bcd0', '#2f88b0', '#1c5a88'], dusk: ['#ffb070', '#e87a78', '#84487a', '#2c2250'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.ibcongchua': 'Waits at dawn and dusk, or among petals and in the mist', 'perk.ibthambay': 'Flies by night, or on the wind and under falling stars', 'perk.ibcong': 'Shows its tail at dawn and by day, or among petals and rainbows', 'perk.ibcuu': 'Swims by at dawn and by day, or in blowing sand and under rainbows' },
      vi: { 'perk.ibcongchua': 'Đứng đợi lúc bình minh, hoàng hôn hoặc khi có hoa rơi, sương', 'perk.ibthambay': 'Bay vào ban đêm hoặc khi có gió, mưa sao băng', 'perk.ibcong': 'Xòe đuôi lúc bình minh, ban ngày hoặc khi có hoa rơi, cầu vồng', 'perk.ibcuu': 'Bơi ngang lúc bình minh, ban ngày hoặc khi có gió cát, cầu vồng' },
    },
    art,
    swim: { ibcongchua: ['body', 0.028, 0.5, 0.8], ibthambay: ['ray', 0.04, 0.6, 1], ibcong: ['bob', 0.026], ibcuu: ['body', 0.024, 0.55, 0.8], ibquai: ['sway', 0.05, 0.6], ibsimit: ['bob', 0.03], iblokum: ['bob', 0.03], ibnazar: ['bob', 0.03], ibden: ['bob', 0.03], ibcaphe: ['bob', 0.03], ibgalata: ['bob', 0.03], ibtram: ['bob', 0.03], ibmeo: ['body', 0.022, 0.6, 0.8] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

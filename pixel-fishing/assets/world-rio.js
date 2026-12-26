// Pixel Fishing map pack: Rio de Janeiro (map 'rio', fish rj…). Tools: world-brush.js, world-kinds.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush || !W.brush.kinds) require('./world-kinds.js');
  const TAU = Math.PI * 2;
  const { land: G } = W.brush;
  const { mix, poly, blob } = G;

  // ================================================================ the scene
  const dome = (c, x, y, wd, hh, q, k = 0.5) => {
    c.fillStyle = q;
    c.beginPath();
    c.moveTo(x - wd, y + 4);
    c.bezierCurveTo(x - wd * 0.8, y - hh * 0.5, x - wd * k, y - hh, x, y - hh);
    c.bezierCurveTo(x + wd * k, y - hh, x + wd * 0.72, y - hh * 0.45, x + wd, y + 4);
    c.fill();
  };
  function far(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    // the peaks behind the bay, the tallest with its open arms
    const x = w * (w < 480 ? 0.24 : 0.28);
    const g = (hh, q0, q1) => K.lin(c, HZ - hh * s, HZ, [[0, a(q0)], [1, a(q1)]]);
    [[0.08, 120, 40], [0.5, 150, 34], [0.8, 120, 46], [1.0, 100, 36]].forEach(([u, wd, hh]) => dome(c, w * u, HZ, wd * s, hh * s, g(hh, '#94b8c0', '#b4d4cc')));
    dome(c, x, HZ, 74 * s, 96 * s, g(96, '#5f9088', '#8abaa4'), 0.16);
    dome(c, x + 64 * s, HZ, 70 * s, 52 * s, g(52, '#6a9c90', '#94c4ac'), 0.4);
    const y = HZ - 95 * s;
    if (E.dark) c.drawImage(K.glow('#fff4d0', 64), x - 20 * s, y - 28 * s, 40 * s, 40 * s);
    c.fillStyle = E.dark ? '#fff8e4' : a('#f8f4ea');
    c.fillRect(x - 2.2 * s, y - 2 * s, 4.4 * s, 4 * s);
    poly(c, c.fillStyle, x - 1.7 * s, y, x - 1.4 * s, y - 12 * s, x + 1.4 * s, y - 12 * s, x + 1.7 * s, y);
    poly(c, c.fillStyle, x - 8.4 * s, y - 11.4 * s, x - 1 * s, y - 12.6 * s, x + 1 * s, y - 12.6 * s, x + 8.4 * s, y - 11.4 * s, x + 8.2 * s, y - 10 * s, x + 1.6 * s, y - 9.4 * s, x - 1.6 * s, y - 9.4 * s, x - 8.2 * s, y - 10 * s);
    K.ell(c, x, y - 13.8 * s, 1.3 * s, 1.6 * s, c.fillStyle);
    c.fillStyle = K.rgba(a('#ffffff'), 0.4);
    [[-50, 60, 34], [40, 70, 28]].forEach(([dx, dy, l]) => K.ell(c, x + dx * s, HZ - dy * s, l * s, 3.6 * s, c.fillStyle));
  }
  function near(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const r = K.rng(2104);
    // Sugarloaf and Urca, joined by the cable
    const sx = w * (w < 480 ? 0.72 : 0.7);
    const g = (hh, q0, q1) => K.lin(c, HZ - hh * s, HZ + 4, [[0, a(q0)], [0.55, a(q1)], [1, a('#3f7a50')]]);
    dome(c, sx - 88 * s, HZ, 64 * s, 40 * s, g(40, '#8a8a80', '#5a8a62'), 0.62);
    dome(c, sx, HZ, 50 * s, 98 * s, g(98, '#a89a94', '#7a7a78'), 0.62);
    c.fillStyle = K.rgba(a('#fff0dc'), 0.28);
    c.beginPath();
    c.moveTo(sx - 30 * s, HZ - 40 * s);
    c.bezierCurveTo(sx - 26 * s, HZ - 86 * s, sx - 12 * s, HZ - 96 * s, sx, HZ - 96 * s);
    c.bezierCurveTo(sx - 16 * s, HZ - 80 * s, sx - 18 * s, HZ - 50 * s, sx - 16 * s, HZ - 24 * s);
    c.fill();
    G.bush(c, E, sx - 150 * s, sx + 62 * s, 24, 9 * s, ['#3f8a50', '#5aa85a', '#2f7048', '#7abc5a'], r);
    for (let i = 0; i < 6; i++) K.ell(c, sx + (r() - 0.5) * 50 * s, HZ - (93 - Math.abs(i - 3) * 2) * s, 5 * s, 3 * s, a('#5a9a54'));
    c.strokeStyle = K.rgba(a('#2a2a34'), 0.75);
    c.lineWidth = 0.9 * s;
    c.beginPath();
    c.moveTo(sx - 86 * s, HZ - 39 * s);
    c.quadraticCurveTo(sx - 44 * s, HZ - 58 * s, sx - 4 * s, HZ - 97 * s);
    c.stroke();
    const kx = sx - 48 * s;
    const ky = HZ - 59 * s;
    G.lampAt(c, E, kx, ky + 5 * s, 15 * s);
    c.fillStyle = a('#e8485a');
    K.rr(c, kx - 6 * s, ky + 2 * s, 12 * s, 7 * s, 2 * s);
    c.fill();
    c.fillStyle = E.dark ? '#ffe08a' : a('#d8f4ff');
    c.fillRect(kx - 4.6 * s, ky + 3.4 * s, 9.2 * s, 2.6 * s);
    // houses climbing the hill on the left, every one another colour
    const cw = Math.min(w * 0.34, 260 * s);
    dome(c, cw * 0.18, HZ, cw * 0.95, 58 * s, K.lin(c, HZ - 58 * s, HZ, [[0, a('#5aa05a')], [1, a('#3f7a50')]]), 0.6);
    const cols = ['#ff8a6a', '#ffd05a', '#5ac8c0', '#ff9ac0', '#8ab8ff', '#b8e06a', '#ffffff', '#ffa84a'];
    for (let j = 5; j >= 0; j--) for (let i = 0; i < 11 - j; i++) {
      const px = (i * 15 - 10 + r() * 6 + j * 3) * s;
      if (px > cw * (0.98 - j * 0.13)) continue;
      const py = HZ - (j * 8.4 + r() * 2.5) * s;
      const wd = (11 + r() * 4) * s;
      const hh = (9 + r() * 4) * s;
      c.fillStyle = a(cols[(i * 3 + j * 5) % 8]);
      c.fillRect(px, py - hh, wd, hh + 2);
      c.fillStyle = a(mix(cols[(i * 3 + j * 5) % 8], '#4a2a3a', 0.35));
      c.fillRect(px - 0.8 * s, py - hh - 1.6 * s, wd + 1.6 * s, 2 * s);
      G.panes(c, E, px, py - hh, wd, hh, 2, 1, r, '#ffe08a', '#4a5a78');
    }
    // the beach with its umbrellas, palms at both ends
    G.bank(c, E, -80 * s, cw * 1.5, 8 * s, '#fff0c8', '#e0bc88');
    G.bank(c, E, w * 0.88, w + 90 * s, 8 * s, '#fff0c8', '#e0bc88');
    for (let i = 0; i < 6; i++) { const px = cw * (0.22 + i * 0.17); const q = a(['#ff5a6a', '#ffd04a', '#3ab8c8'][i % 3]); c.fillStyle = a('#ffffff'); c.fillRect(px - 0.5 * s, HZ - 12 * s, 1 * s, 11 * s); blob(c, q, px - 7 * s, HZ - 10 * s, px, HZ - 16 * s, px + 7 * s, HZ - 10 * s, px, HZ - 11 * s); }
    [[cw * 0.1, 58, 0.25], [cw * 0.62, 44, -0.2], [cw * 1.16, 50, 0.3], [w - 16 * s, 78, -0.25], [w - 44 * s, 54, 0.15]].forEach(([px, hh, l]) => K.palm(c, r, px, HZ + 2, hh * s, l, E.dark, 0));
  }
  function front(c, E) {
    const sail = (q, q2) => (x, y, z) => G.boat(c, E, x, y, z, '#ffffff', q, (g, a) => {
      g.fillStyle = a('#8a8a98');
      g.fillRect(-1, -62, 2.4, 62);
      g.fillStyle = a(q);
      g.beginPath(); g.moveTo(3, -60); g.quadraticCurveTo(30, -30, 32, -6); g.lineTo(3, -5); g.fill();
      g.fillStyle = a(q2);
      g.beginPath(); g.moveTo(-3, -54); g.quadraticCurveTo(-14, -26, -30, -7); g.lineTo(-3, -5); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(3, -30); g.quadraticCurveTo(16, -26, 27, -28); g.stroke();
    });
    G.fleet(E, [[0.52, 48, 0.8, 0, sail('#3ab868', '#ffd84a')], [0.9, 28, 0.46, 0, sail('#ff6a5a', '#ffffff')], [0.2, 78, 1, 1000, sail('#4a8af0', '#ffd84a')]]);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { line, fish, bars, spots, runs, both, spirit } = W.brush.kinds(h);
    const { grad, rad, shade, within, put, gem, bloom, leaf, heartTail, sideFin, paddle, toon, real, mermaid, trace, star } = B;
    const { rgba, at, off, flesh, shine, scales, fan, veil, ridge, dot, lamp, sparks, through, face, FX } = h;
    const P = B.poly;
    const blob = B.blob;
    const PLUME = ['#ff4a8a', '#ffb83a', '#3ad0b8', '#8a5af0', '#ff7a3a', '#4aa8ff'];
    // carnival plumes fanned out from a point
    const plumes = (c, x, y, a0, a1, n, l, w = 0.045, L = PLUME) => { for (let i = 0; i < n; i++) { const a = a0 + ((a1 - a0) * i) / (n - 1); const q = L[i % L.length]; leaf(c, x, y, a, l, w, q, shade(q, 1.3)); const [u, v] = [x + Math.cos(a) * l * 0.86, y + Math.sin(a) * l * 0.86]; dot(c, u, v, w * 0.6, w * 0.6, '#fff4b0'); dot(c, u, v, w * 0.32, w * 0.32, '#2a3a9a'); } };
    const beak = (c, x, y, s) => { blob(c, grad(c, x - 0.24 * s, 0, x, 0, '#1a1420', '#ff8a1a', '#ffd23a'), x, y - 0.075 * s, x - 0.13 * s, y - 0.09 * s, x - 0.25 * s, y - 0.02 * s, x - 0.265 * s, y + 0.06 * s, x - 0.15 * s, y + 0.05 * s, x, y + 0.075 * s); line(c, '#a84a10', 0.009, x, y + 0.02 * s, x - 0.12 * s, y + 0.0, x - 0.24 * s, y + 0.045 * s); };
    return {
      // ---- the bay
      rjsardinha: fish('herring', { h: 0.095, marks: M => M.run('#ffe48a', 0.013, 0.42, 0.24, 1) }),
      rjtainha: fish('trout', { p: 'blunt', h: 0.1, tail: ['fork', 0.17, 0.14], dor: [[0.36, 0.46, 0.09, 0.4, 5], [0.64, 0.76, 0.08, 0.6, 7]], sa: 0.5, rows: 7, marks: runs([0.55, 0.008, 'rgba(60,80,100,.5)'], [0.25, 0.008, 'rgba(60,80,100,.5)'], [-0.05, 0.008, 'rgba(60,80,100,.4)']) }),
      rjsargento: fish('disc', { h: 0.185, tail: ['fork', 0.16, 0.14], marks: both(bars(5, 0.2, 0.86, 0.03, '#1c2434', 1, -0.7), M => M.bar(0.45, 0.24, 'rgba(255,224,70,.45)', 1, 0.45)) }),
      rjcorvina: fish('perch', { h: 0.14, tail: ['cut', 0.14, 0.12], dor: [[0.26, 0.44, 0.11, 0.4, 8], [0.46, 0.88, 0.07, 0.6, 15]], anal: [[0.64, 0.76, 0.07, 0.6, 5]], marks: M => { for (let i = 0; i < 13; i++) line(M.c, 'rgba(90,70,40,.4)', 0.009, ...M.T(0.28 + i * 0.05, 0.9), ...M.T(0.33 + i * 0.05, 0.05)); }, over: c => [0, 1, 2].forEach(i => line(c, '#e8d0a0', 0.007, -0.385 + i * 0.018, 0.045 + i * 0.006, -0.38 + i * 0.018, 0.075 + i * 0.006)) }),
      rjanchova: fish('jack', { h: 0.12, p: 'long', tail: ['fork', 0.18, 0.16], dor: [[0.3, 0.44, 0.045, 0.4, 7], [0.48, 0.88, 0.085, 0.7, 14, , , 0.7]], anal: [[0.52, 0.88, 0.075, 0.7, 12, , , 0.7]], marks: spots(1, 0.026, '#1c2a3a', 0.1, 0.1, 0.27, 0.28) }),
      rjcocoroca: fish('snapper', { h: 0.14, marks: M => { for (let i = 0; i < 8; i++) M.run(i % 2 ? '#5ab8f0' : '#ffd84a', 0.016, u => 0.85 - i * 0.2 + u * 0.12, 0.08, 1); }, sc: 0, mouth: [0.07, 0.02] }),
      rjbaiacu: fish('puffer', { h: 0.16, marks: both(spots(26, 0.018, ['#3a5a3a', '#5a7a44'], 0.95, 0.05, 0.1), M => M.run('#ffffff', 0.02, -0.25, 0.1, 1)) }),
      // ---- uncommon
      // a flying gurnard with its wings open
      rjcoio: (c, sp) => {
        const w = (d, k) => { fan(c, -0.16, 0.05 * d, d > 0 ? 0.05 : -0.05, d * 1.75, 0.34 * k, '#3a7ad8', { n: 11, tip: '#8af0ff', ta: 1, notch: 0.08, root: 0.05 }); for (let i = 0; i < 12; i++) { const a = d * (0.2 + (i % 6) * 0.26); const q = (i < 6 ? 0.2 : 0.28) * k; dot(c, -0.16 + Math.cos(a) * q, 0.05 * d + Math.sin(a) * q, 0.014, 0.014, i % 2 ? '#ffd84a' : '#1c2a8a'); } };
        w(-1, 0.85); fish('goby', { h: 0.1, pec: null, pel: null, x: [-0.44, 0.3], dor: [[0.26, 0.3, 0.16, 1, 2], [0.42, 0.84, 0.08, 0.6, 10]], tail: ['cut', 0.15, 0.12], marks: spots(16, 0.014, '#ffd8a0', 0.8, -0.2), eye: [0.12, 0.5, 0.03, '#ff9a5a'] })(c, sp); w(1, 1);
      },
      rjtucano: (c, sp) => {
        plumes(c, 0.18, 0, -0.55, 0.55, 5, 0.3, 0.05, ['#1c1c2c', '#e8303a', '#2a2a44']);
        real(c, sp, { p: 'disc', h: 0.21, x: [-0.34, 0.24], sc: 0, dor: [[0.3, 0.9, 0.06, 0.6, 12]], anal: [[0.6, 0.9, 0.06, 0.6, 7, '#e8303a', '#ff8a7a']], pec: null, eye: [0.18, 0.3, 0.0001], gill: 0, mouth: [0, 0] });
        dot(c, -0.2, 0.01, 0.13, 0.135, '#ffffff'); dot(c, -0.2, 0.07, 0.1, 0.07, '#ffe08a'); beak(c, -0.28, 0.0, 1.05);
        dot(c, -0.2, -0.045, 0.05, 0.05, '#3ab8ff'); dot(c, -0.2, -0.045, 0.035, 0.038, '#1c1428'); dot(c, -0.21, -0.06, 0.013, 0.014, '#ffffff'); dot(c, -0.15, 0.02, 0.026, 0.016, 'rgba(255,96,130,.5)');
        [0.5, 0.2, -0.1].forEach((a, i) => leaf(c, -0.06, 0.01 + i * 0.03, a, 0.2, 0.05, '#2a2a40', '#5a5a80'));
      },
      rjbola: toon({}, {
        kind: 'none', under: c => heartTail(c, 0.25, 0.02, 1.2, '#2a9a4a', '#ffe04a'),
        skin(c) {
          dot(c, 0, 0, 0.32, 0.28, rad(c, -0.1, -0.1, 0.42, '#ffffff', '#f4f6fa', '#b8c4d4'));
          const pent = (x, y, r, a) => { c.fillStyle = '#1c2434'; c.beginPath(); for (let i = 0; i < 5; i++) c.lineTo(x + Math.cos(a + i * 1.257) * r, y + Math.sin(a + i * 1.257) * r * 0.93); c.closePath(); c.fill(); };
          pent(0.14, -0.05, 0.075, 0.3); pent(-0.06, -0.24, 0.075, 1.2); pent(0.02, 0.24, 0.08, 0.5); pent(-0.31, 0.02, 0.07, 0); pent(0.3, 0.14, 0.07, 0.8); pent(0.24, -0.23, 0.06, 0.2);
          [[0.07, -0.08, -0.02, -0.18], [0.11, 0.02, 0.05, 0.17], [0.21, -0.04, 0.28, 0.08], [0.17, -0.12, 0.22, -0.18]].forEach(p => line(c, '#8a98ac', 0.01, ...p));
        },
        over(c) { face(c, 'happy', -0.12, 0.02, 1.05); sideFin(c, 0.09, 0.12, '#2a9a4a', '#ffe04a', 1.2); },
      }),
      // the wave mosaic of the promenade
      rjcalcadao: fish('snapper', { h: 0.17, tail: ['round', 0.17, 0.14], sc: 0, marks: M => { for (let i = 0; i < 7; i++) M.run(i % 2 ? '#1c1c28' : '#ffffff', 0.05, u => 1.0 - i * 0.33 + Math.sin(u * 17) * 0.2, 0.24, 1); }, eye: [0.14, 0.3, 0.028, '#ffd84a'] }),
      rjacai: (c, sp) => {
        heartTail(c, 0.27, 0.08, 1.05, '#4aa85a', '#d8f8a0');
        dot(c, 0, -0.06, 0.3, 0.1, '#5a2a18'); dot(c, 0, -0.075, 0.275, 0.085, '#6a2a8a'); dot(c, -0.04, -0.09, 0.2, 0.05, '#9a4ac0');
        [[-0.2, -0.1], [-0.12, -0.125], [-0.04, -0.13]].forEach(([x, y]) => { dot(c, x, y, 0.055, 0.036, '#e8c84a'); dot(c, x, y - 0.004, 0.047, 0.029, '#fff4c0'); [-0.012, 0.012].forEach(d => dot(c, x + d, y - 0.004, 0.005, 0.004, '#8a6a2a')); });
        [[0.09, -0.13], [0.17, -0.1]].forEach(([x, y]) => { blob(c, '#f03a4a', x - 0.045, y - 0.03, x, y - 0.04, x + 0.045, y - 0.03, x + 0.01, y + 0.045); [-0.02, 0.012].forEach(d => dot(c, x + d, y - 0.01, 0.005, 0.007, '#ffe08a')); leaf(c, x, y - 0.035, -1.9, 0.045, 0.014, '#4aa85a', '#b8f08a'); }); for (let i = 0; i < 11; i++) dot(c, -0.14 + ((i * 0.618) % 1) * 0.34, -0.055 + (i % 3) * 0.012, 0.013, 0.01, '#d89a4a');
        const b = () => trace(c, [-0.31, -0.06, -0.15, -0.0, 0.15, -0.0, 0.31, -0.06, 0.27, 0.12, 0.13, 0.26, -0.13, 0.26, -0.27, 0.12]); b(); c.fillStyle = grad(c, 0, -0.06, 0, 0.26, '#b8784a', '#7a4424'); c.fill();
        within(c, b, () => { for (let i = 0; i < 8; i++) line(c, 'rgba(255,220,170,.25)', 0.009, -0.3 + i * 0.09, -0.05, -0.27 + i * 0.075, 0.27); }); face(c, 'happy', -0.08, 0.08, 1); sideFin(c, 0.14, 0.1, '#4aa85a', '#d8f8a0', 1.1);
      },
      rjanhfrancesa: fish('disc', { h: 0.22, tail: ['round', 0.13, 0.12], dor: [[0.24, 0.94, 0.11, 0.8, 15, , , 0.0001]], anal: [[0.46, 0.94, 0.1, 0.8, 12]], sc: '#ffd84a', sa: 0.85, rows: 8, eye: [0.14, 0.34, 0.026, '#ffd84a'], marks: M => dot(M.c, ...M.T(0.05, -0.1), 0.05, 0.05, '#e8f0ff') }),
      // ---- rare
      rjbloco: (c, sp) => {
        // a carnival drum
        plumes(c, 0.24, 0, -0.75, 0.75, 7, 0.3, 0.05);
        c.fillStyle = grad(c, 0, -0.2, 0, 0.24, '#ff6a9a', '#e8306a', '#a81a4a'); c.beginPath(); c.roundRect(-0.27, -0.16, 0.54, 0.4, 0.08); c.fill();
        for (let i = 0; i < 6; i++) { P(c, i % 2 ? '#ffd84a' : '#3ad0b8', -0.27 + i * 0.09, -0.09, -0.18 + i * 0.09, -0.09, -0.225 + i * 0.09, 0.0); P(c, i % 2 ? '#3ad0b8' : '#ffd84a', -0.27 + i * 0.09, 0.2, -0.18 + i * 0.09, 0.2, -0.225 + i * 0.09, 0.12); }
        [[-0.15], [0.21]].forEach(([y]) => { dot(c, 0, y, 0.285, 0.055, '#b8c4d4'); dot(c, 0, y - 0.006, 0.275, 0.044, '#eef4fa'); }); dot(c, 0, -0.16, 0.25, 0.036, '#fff8e8'); for (let i = 0; i < 7; i++) dot(c, -0.27 + i * 0.09, -0.12, 0.012, 0.016, '#8a98ac');
        line(c, '#c88a4a', 0.018, -0.02, -0.17, 0.1, -0.31); dot(c, -0.025, -0.175, 0.03, 0.024, '#ffffff'); line(c, '#c88a4a', 0.018, -0.16, -0.18, -0.28, -0.31); dot(c, -0.155, -0.185, 0.03, 0.024, '#ffffff'); face(c, 'happy', -0.07, 0.04, 1.05); sideFin(c, 0.14, 0.06, '#ffb83a', '#fff4b0', 1.1);
        [[-0.42, -0.2], [0.34, -0.29], [-0.46, 0.06]].forEach(([x, y], i) => { dot(c, x, y, 0.022, 0.017, '#ffe04a'); line(c, '#ffe04a', 0.01, x + 0.018, y, x + 0.02, y - 0.07, x + 0.045, y - 0.05 - i * 0.004); });
      },
      rjcapivara: (c, sp) => {
        const S = through([[-0.12, 0.05, 0.16], [0.04, 0.06, 0.19], [0.2, 0.05, 0.14], [0.33, 0.0, 0.06]], 60); fan(c, 0.33, 0, -0.7, 0.7, 0.2, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.2, root: 0.04 }); flesh(c, S, sp);
        for (let i = 0; i < 26; i++) { const [x, y] = off(at(S, 0.2 + ((i * 0.618) % 1) * 0.72), 0.85 - (i / 26) * 1.2); line(c, rgba(sp.top, 0.5), 0.009, x, y, x + 0.035, y + 0.012); }
        [[-0.18, -0.15], [-0.08, -0.15]].forEach(([x, y]) => { dot(c, x, y, 0.036, 0.034, sp.top); dot(c, x, y + 0.005, 0.02, 0.019, '#ffc0a8'); });
        blob(c, grad(c, 0, -0.14, 0, 0.17, shade(sp.body, 1.15), sp.body, sp.top), -0.06, -0.12, -0.2, -0.15, -0.38, -0.08, -0.46, 0.0, -0.45, 0.12, -0.34, 0.17, -0.12, 0.16, -0.02, 0.02); blob(c, shade(sp.top, 0.85), -0.4, -0.05, -0.46, 0.01, -0.45, 0.05, -0.38, 0.03); [-0.435, -0.405].forEach(x => dot(c, x, 0.0, 0.007, 0.009, '#2a1a14'));
        line(c, shade(sp.top, 0.5), 0.012, -0.44, 0.085, -0.38, 0.115, -0.3, 0.09); line(c, '#2a1a24', 0.016, -0.28, -0.03, -0.245, -0.055, -0.21, -0.03); dot(c, -0.23, 0.035, 0.036, 0.02, 'rgba(255,110,130,.55)');
        // an orange balanced on its head, a bird beside it
        dot(c, -0.14, -0.215, 0.062, 0.06, '#e87a1a'); dot(c, -0.148, -0.222, 0.05, 0.048, '#ffa83a'); leaf(c, -0.14, -0.27, -0.5, 0.06, 0.018, '#4aa85a', '#b8f08a'); fan(c, 0.02, 0.17, 1.9, 0.7, 0.13, sp.fin, { n: 5, tip: sp.tip, ta: 1, root: 0.05 }); dot(c, 0.09, -0.17, 0.05, 0.042, '#ffe04a'); dot(c, 0.052, -0.2, 0.03, 0.028, '#ffe04a'); P(c, '#ff8a2a', 0.028, -0.205, 0.0, -0.195, 0.028, -0.188); dot(c, 0.046, -0.205, 0.007, 0.007, '#1c1428');
      },
      rjmorpho: (c, sp) => {
        const w = (x, y, a, l, k) => put(c, x, y, a, 1, () => { blob(c, '#0c1a4a', 0, 0, l * 0.35, -k * 1.1, l * 0.9, -k * 1.15, l * 1.03, -k * 0.2, l * 0.7, k * 0.8, l * 0.2, k * 0.6); blob(c, grad(c, 0, 0, l, 0, '#8af0ff', '#2a8aff', '#1a4ae0'), 0.015, 0, l * 0.36, -k * 0.88, l * 0.82, -k * 0.9, l * 0.9, -k * 0.2, l * 0.62, k * 0.56, l * 0.2, k * 0.42); [0.5, 0.7, 0.88].forEach((u, i) => dot(c, l * u, -k * (0.95 - i * 0.16), 0.011, 0.011, '#ffffff')); });
        w(-0.02, -0.02, -1.15, 0.36, 0.13); w(-0.02, 0.02, 1.15, 0.3, 0.12); w(0.03, -0.02, -0.45, 0.38, 0.13); w(0.03, 0.03, 0.5, 0.32, 0.12);
        real(c, sp, { p: 'long', h: 0.075, x: [-0.42, 0.16], sc: 0, eye: [0.13, 0.25, 0.024, '#8af0ff'], pec: null, marks: spots(8, 0.011, '#8af0ff', 0.6, -0.5) }); [-1, 1].forEach(d => { line(c, '#1c2a5a', 0.011, -0.36, -0.03, -0.43, -0.1 - (d > 0 ? 0.05 : 0), -0.47 + d * 0.03, -0.17); dot(c, -0.47 + d * 0.03, -0.17, 0.014, 0.014, '#5ad8ff'); });
      },
      rjrendeira: fish('goby', { h: 0.09, tail: ['lune', 0.2, 0.16, '#8a3ad0', '#ffb0f0'], dor: [[0.22, 0.27, 0.22, 0.95, 3, '#ffd84a', '#ff8ac0'], [0.36, 0.9, 0.11, 0.6, 16, '#8a3ad0', '#ff9ae0']], anal: [[0.42, 0.9, 0.09, 0.6, 14, '#8a3ad0', '#ff9ae0']], marks: both(M => M.bar(0.75, 0.3, 'rgba(255,200,40,.75)'), spots(12, 0.012, '#fff4b0', 0.7, -0.6, 0.5)), sc: 0 }),
      rjgaroupa: fish('grouper', { h: 0.185, marks: both(M => { for (let i = 0; i < 16; i++) { const [x, y] = M.T(0.26 + ((i * 0.618) % 1) * 0.7, 0.85 - i * 0.11); blob(M.c, 'rgba(255,236,196,.42)', x - 0.04, y, x - 0.01, y - 0.026, x + 0.04, y - 0.01, x + 0.02, y + 0.026, x - 0.02, y + 0.018); } }), mouth: [0.14, 0.035], eye: [0.14, 0.5, 0.025, '#ffb84a'] }),
      // ---- epic
      rjdourado: fish('carp', { h: 0.15, tail: ['fork', 0.21, 0.19, '#ff8a1a', '#ffe04a'], sa: 0.75, sc: '#c87a0a', rows: 8, marks: M => { for (let i = 0; i < 7; i++) M.run('rgba(120,60,0,.35)', 0.007, 0.8 - i * 0.24, 0.26, 1); M.bar(0.99, 0.02, '#3a2010', 0.5, -0.5); }, over: c => sparks(c, [[-0.42, -0.24, 0.034], [0.36, 0.25, 0.034]], '#ffe88a') }),
      rjbondinho: (c, sp) => {
        lamp(c, 0, 0, 0.5, '#ffe08a'); line(c, '#3a3a4a', 0.014, -0.6, -0.27, 0, -0.33, 0.6, -0.36); line(c, '#8a98ac', 0.03, 0, -0.32, 0.02, -0.25, 0, -0.18); [-0.05, 0.05].forEach(x => dot(c, x, -0.325, 0.026, 0.026, '#5a6478'));
        heartTail(c, 0.31, 0.04, 1.05, '#ffc83a', '#fff4b0'); c.fillStyle = sp.top; c.beginPath(); c.roundRect(-0.36, -0.19, 0.71, 0.41, 0.13); c.fill(); c.fillStyle = grad(c, 0, -0.18, 0, 0.21, shade(sp.body, 1.2), sp.body, sp.top); c.beginPath(); c.roundRect(-0.35, -0.18, 0.69, 0.385, 0.12); c.fill();
        c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-0.35, 0.115, 0.69, 0.035, 0.01); c.fill(); [-0.3, -0.07, 0.13].forEach((x, i) => { const w = i ? 0.17 : 0.2; c.fillStyle = '#2a4a6a'; c.beginPath(); c.roundRect(x, -0.13, w, 0.13, 0.035); c.fill(); c.fillStyle = grad(c, 0, -0.13, 0, 0, '#d8f8ff', '#7ac8f0'); c.beginPath(); c.roundRect(x + 0.01, -0.12, w - 0.02, 0.11, 0.028); c.fill(); P(c, 'rgba(255,255,255,.6)', x + 0.03, -0.11, x + 0.07, -0.11, x + 0.03, -0.03); }); [[-0.0, -0.03, '#8a4a2a'], [0.19, -0.03, '#ffb84a'], [0.25, -0.03, '#3a2a4a']].forEach(([x, y, q]) => { dot(c, x, y, 0.028, 0.03, q); dot(c, x, y + 0.008, 0.02, 0.02, '#f0c09a'); });
        face(c, 'happy', -0.18, 0.05, 0.8); sideFin(c, 0.08, 0.1, '#ffc83a', '#fff4b0', 1.2); sparks(c, [[-0.5, 0.2, 0.034], [0.5, -0.22, 0.036]], sp.aura);
      },
      rjarara: (c, sp) => {
        for (let i = 0; i < 6; i++) leaf(c, 0.17, 0, -0.42 + i * 0.17, 0.46 - Math.abs(i - 2.5) * 0.04, 0.04, ['#e8303a', '#2a6ae8', '#ffc83a'][i % 3], shade(['#ff8a6a', '#6ac8ff', '#fff0a0'][i % 3], 1.1));
        real(c, sp, { p: 'oval', h: 0.17, x: [-0.36, 0.23], sa: 0.6, sc: '#a81a24', rows: 7, dor: null, pec: null, gill: 0, eye: [0.18, 0.3, 0.0001], mouth: [0, 0] });
        for (let i = 6; i >= 0; i--) leaf(c, -0.1 + i * 0.022, -0.06 + i * 0.006, -1.5 + i * 0.26, 0.34 - i * 0.012, 0.048, ['#e8303a', '#ffc83a', '#3ab86a', '#2a6ae8'][Math.floor(i / 2)], shade(['#ff8a6a', '#fff0a0', '#a8f0a0', '#8ad0ff'][Math.floor(i / 2)], 1.05));
        dot(c, -0.25, -0.02, 0.135, 0.13, '#e8303a'); dot(c, -0.28, -0.0, 0.09, 0.08, '#ffffff'); [-0.03, 0.0, 0.03].forEach(d => line(c, '#e8303a', 0.007, -0.32, d + 0.015, -0.26, d + 0.025, -0.21, d + 0.01)); blob(c, '#fff4e0', -0.33, -0.08, -0.43, -0.07, -0.47, 0.03, -0.44, 0.09, -0.4, 0.02, -0.32, 0.01); blob(c, '#2a2a34', -0.34, 0.02, -0.41, 0.03, -0.41, 0.075, -0.33, 0.07); dot(c, -0.275, -0.045, 0.03, 0.034, '#1c1428'); dot(c, -0.284, -0.057, 0.011, 0.012, '#ffffff'); sparks(c, [[-0.48, -0.22, 0.034], [0.42, 0.25, 0.034]], sp.aura);
      },
      // ---- legends
      rjrainha: (c, sp) => {
        lamp(c, 0, 0, 0.6, '#ff9ad0'); plumes(c, 0.02, 0.05, -2.75, -0.15, 13, 0.42, 0.05); plumes(c, 0.02, 0.05, -2.4, -0.5, 8, 0.29, 0.045, ['#ffd84a', '#ff4a8a', '#3ad0b8']);
        mermaid(c, sp, { tail: [[-0.14, 0.13, 0.08], [-0.02, 0.22, 0.088], [0.16, 0.22, 0.072], [0.32, 0.12, 0.05], [0.43, 0.04, 0.028]], fluke: 0.23, head: [-0.2, -0.1, 0.105], body: [-0.17, 0.08, 0.06, 0.07], arm: [-0.31, 0.07, -0.4, 0.02, -0.43, -0.09], arm2: [-0.06, 0.05, 0.03, 0.03, 0.09, -0.05], locks: [[0.6, 0.24, 1], [0.85, 0.22, 2]],
          top: (g, x, y, w) => { P(g, '#ffd84a', x - w, y - 0.03, x + w, y - 0.04, x + w * 1.05, y + 0.02, x - w * 1.05, y + 0.03); [-0.03, 0, 0.03].forEach((d, i) => gem(g, x + d, y - 0.005, 0.013, ['#ff4a8a', '#3ad0b8', '#8a5af0'][i])); line(g, '#ffd84a', 0.022, x - w * 1.1, y + 0.07, x, y + 0.085, x + w * 1.1, y + 0.07); } });
        P(c, '#ffd84a', -0.32, -0.17, -0.31, -0.25, -0.26, -0.21, -0.2, -0.29, -0.15, -0.21, -0.1, -0.25, -0.09, -0.17); gem(c, -0.2, -0.205, 0.02, '#ff4a8a'); sparks(c, [[-0.55, -0.2, 0.036], [0.5, 0.26, 0.036], [-0.48, 0.24, 0.034]], sp.aura);
      },
      // Sugarloaf, asleep as a whale with a cable car over its back
      rjpaodeacucar: (c, sp) => {
        lamp(c, 0, 0, 0.6, '#ffd0a0'); const S = through([[-0.22, 0.05, 0.2], [0.0, 0.07, 0.21], [0.2, 0.06, 0.15], [0.36, 0.0, 0.075], [0.47, -0.08, 0.036]], 90); const e = S[89];
        [-0.95, 0.45].forEach(a => paddle(c, e.x - 0.02, e.y, a, 0.21, 0.12, sp.top, sp.fin)); flesh(c, S, sp); dot(c, -0.3, 0.06, 0.19, 0.18, rad(c, -0.36, -0.02, 0.32, shade(sp.body, 1.25), sp.body, sp.top)); blob(c, sp.belly, -0.47, 0.1, -0.3, 0.14, -0.05, 0.14, 0.1, 0.2, -0.05, 0.26, -0.3, 0.23, -0.43, 0.17); for (let i = 0; i < 4; i++) line(c, rgba(sp.top, 0.4), 0.008, -0.42 + i * 0.02, 0.145 + i * 0.022, -0.2, 0.17 + i * 0.022, 0.0, 0.17 + i * 0.022);
        const pk = (x, y, w, l) => { c.fillStyle = grad(c, 0, y - l, 0, y, '#c8b4a8', '#7a8a78'); c.beginPath(); c.moveTo(x - w, y); c.bezierCurveTo(x - w * 0.8, y - l * 0.6, x - w * 0.55, y - l, x, y - l); c.bezierCurveTo(x + w * 0.55, y - l, x + w * 0.8, y - l * 0.6, x + w, y); c.fill(); dot(c, x, y - l + 0.012, w * 0.45, 0.018, '#5ab05a'); }; pk(0.03, -0.1, 0.11, 0.23); pk(0.22, -0.06, 0.08, 0.11); for (let i = 0; i < 13; i++) dot(c, -0.14 + i * 0.037, -0.12 + Math.abs(i - 4) * 0.006, 0.034, 0.024, ['#4a9a4a', '#6ab854', '#3a8048'][i % 3]);
        line(c, '#3a3a4a', 0.008, 0.03, -0.325, 0.14, -0.21, 0.22, -0.165); c.fillStyle = '#e8485a'; c.beginPath(); c.roundRect(0.1, -0.245, 0.055, 0.036, 0.01); c.fill(); face(c, 'sleepy', -0.36, 0.05, 0.85); fan(c, -0.08, 0.22, 1.9, 0.9, 0.12, sp.fin, { n: 5, tip: sp.tip, ta: 1, root: 0.05 }); sparks(c, [[-0.52, -0.2, 0.036], [0.42, 0.24, 0.036], [-0.2, -0.27, 0.032]], sp.aura);
      },
      rjonca: (c, sp) => {
        lamp(c, 0, 0, 0.56, '#ffc86a'); const S = through([[-0.18, 0.05, 0.12], [0.0, 0.08, 0.15], [0.18, 0.04, 0.11], [0.32, -0.05, 0.055], [0.42, -0.13, 0.03]], 80); const e = S[79]; fan(c, e.x, e.y, -1.5, 0.4, 0.23, '#2a9a6a', { n: 8, tip: '#b8f8a0', ta: 1, notch: 0.2, root: 0.04 }); ridge(c, S, 0.35, 0.92, () => 0.07, '#2a9a6a', { rays: 9, tip: '#b8f8a0', ta: 1 }); flesh(c, S, sp);
        const ros = (x, y, r) => { for (let k = 0; k < 5; k++) dot(c, x + Math.cos(k * 1.257) * r, y + Math.sin(k * 1.257) * r * 0.8, r * 0.42, r * 0.36, '#3a2018'); dot(c, x, y, r * 0.5, r * 0.4, '#d88a2a'); }; for (let i = 0; i < 13; i++) { const p = at(S, 0.26 + ((i * 0.618) % 1) * 0.6); ros(...off(p, 0.75 - i * 0.085), 0.03); }
        [[-0.38, -0.17], [-0.15, -0.17]].forEach(([x, y]) => { dot(c, x, y, 0.062, 0.062, '#3a2018'); dot(c, x, y, 0.05, 0.05, sp.body); dot(c, x, y + 0.006, 0.03, 0.03, '#ffc0a0'); }); dot(c, -0.265, -0.02, 0.19, 0.175, sp.top); dot(c, -0.27, -0.025, 0.178, 0.165, rad(c, -0.33, -0.1, 0.28, shade(sp.body, 1.3), sp.body, sp.top)); dot(c, -0.285, 0.055, 0.1, 0.07, '#fff8e8'); face(c, 'cat', -0.285, -0.015, 1.15, '#3ab86a'); dot(c, -0.285, 0.028, 0.02, 0.014, '#5a2a24'); [[-0.33, -0.14], [-0.2, -0.14], [-0.265, -0.155], [-0.13, -0.05], [-0.13, 0.02]].forEach(([x, y]) => dot(c, x, y, 0.016, 0.013, '#3a2018')); [-1, 1].forEach(d => [0, 0.025].forEach(k => line(c, 'rgba(255,255,255,.9)', 0.006, -0.285 + d * 0.08, 0.05 + k, -0.285 + d * 0.14, 0.04 + k * 1.3, -0.285 + d * 0.2, 0.045 + k * 2)));
        [[-0.09, 0.18, 1.95], [0.06, 0.18, 1.3]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.17, 0.05, '#2a9a6a', '#b8f8a0')); [[-0.02, -0.12, -2.2], [0.03, -0.12, -1.5]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.15, 0.045, '#2a9a4a', '#a8f08a')); bloom(c, 0.0, -0.13, 0.055, '#ff6a9a'); sparks(c, [[-0.55, 0.12, 0.036], [0.12, 0.28, 0.034], [0.5, 0.2, 0.036]], sp.aura);
      },
      rjbeijaflor: (c, sp) => {
        lamp(c, 0, 0, 0.56, '#9affd8'); const wing = (r, q) => { for (let i = 7; i >= 0; i--) leaf(c, 0.0 + i * 0.012, 0.0, -2.1 + i * 0.17 + r, 0.42 - i * 0.026, 0.035, q[i % 2], '#e8fff8'); }; wing(0.5, ['#2a9ab0', '#3ac0c8']);
        const S = through([[-0.2, 0.02, 0.07], [-0.08, 0.08, 0.1], [0.08, 0.11, 0.08], [0.22, 0.09, 0.046], [0.32, 0.05, 0.026]], 70); const e = S[69]; [-0.55, -0.2, 0.15, 0.5].forEach((a, i) => { veil(c, e.x - 0.02, e.y, a, 0.36 - (i % 3 ? 0.04 : 0), 0.045, ['#1a8a7a', '#8a5af0'][i % 2], { ph: i, tip: '#b8fff0', a: 1, end: 0.7, lines: 2, amp: 0.06 }); }); flesh(c, S, sp); scales(c, S, '#0c6a5a', { t0: 0.1, t1: 0.96, rows: 7, a: 0.6, lit: 0.9, fill: '#9affe0' });
        wing(0, ['#3ad0b8', '#5ae8d0']); dot(c, -0.24, -0.04, 0.105, 0.1, rad(c, -0.28, -0.08, 0.16, '#b8fff0', sp.body, sp.top)); blob(c, '#ff4a8a', -0.32, 0.01, -0.22, 0.03, -0.14, 0.02, -0.17, 0.09, -0.25, 0.09); line(c, '#2a2a34', 0.016, -0.33, -0.03, -0.46, -0.04, -0.58, -0.01); dot(c, -0.27, -0.055, 0.032, 0.036, '#1c1428'); dot(c, -0.28, -0.068, 0.012, 0.013, '#ffffff'); dot(c, -0.215, -0.01, 0.024, 0.015, 'rgba(255,150,170,.7)');
        for (let k = 0; k < 5; k++) leaf(c, -0.6, 0.02, 1.2 + k * 0.5, 0.12, 0.036, '#ff7a3a', '#ffd84a'); line(c, '#4aa85a', 0.014, -0.61, 0.04, -0.62, 0.16, -0.56, 0.28); leaf(c, -0.6, 0.17, 0.3, 0.1, 0.026, '#4aa85a', '#b8f08a'); sparks(c, [[-0.46, -0.24, 0.036], [0.2, 0.28, 0.034], [0.5, -0.2, 0.036]], sp.aura);
      },
      // ---- the monster: Boitata, the serpent of kind fire that guards the forest
      rjboitata: (c, sp) => {
        lamp(c, 0, 0, 0.74, '#ff9a3a'); const S = through([[-0.38, 0.02, 0.09], [-0.31, 0.18, 0.11], [-0.1, 0.22, 0.118], [0.05, 0.06, 0.112], [0.18, -0.1, 0.1], [0.36, -0.06, 0.082], [0.42, 0.1, 0.06], [0.54, 0.16, 0.04], [0.62, 0.06, 0.02]], 150);
        const fire = (t0, n, l, q, tip) => { for (let i = 0; i < n; i++) { const p = at(S, t0 + (i / n) * (0.98 - t0)); const [x, y] = off(p, 0.75); const s = l * (0.65 + 0.35 * Math.sin(i * 2.4)) * Math.min(1, (n - i) / 5 + 0.35); veil(c, x, y, Math.atan2(p.ty, p.tx) - 0.95, s, s * 0.3, q, { ph: i, tip, a: 0.95, end: 0, lines: 0, amp: 0.12 }); } }; fire(0.14, 22, 0.2, '#ff6a2a', '#ffb84a'); fire(0.16, 18, 0.12, '#ffc83a', '#fff8c0');
        flesh(c, S, sp); for (let i = 0; i < 11; i++) { const [x, y] = off(at(S, 0.14 + i * 0.074), 0.15); lamp(c, x, y, 0.07, '#fff0a0'); dot(c, x, y, 0.024 - i * 0.001, 0.022 - i * 0.001, '#fff8d0'); dot(c, x, y, 0.012, 0.012, '#5ad8ff'); } shine(c, S, 0.5, 0.1, 0.9);
        for (let i = 0; i < 9; i++) { const a = -2.75 + i * 0.3; veil(c, -0.38 + Math.cos(a) * 0.14, -0.1 + Math.sin(a) * 0.12, a + 0.25, 0.17 - Math.abs(i - 4) * 0.012, 0.045, i % 2 ? '#ffc83a' : '#ff6a2a', { ph: i, tip: '#fff4b0', a: 1, end: 0, lines: 0, amp: 0.12 }); } B.snakeHead(c, -0.38, -0.08, 0.18, sp, { kind: 'smile', spots: 'rgba(255,255,255,.45)', iris: '#2a9ae8' });
        [[-0.6, 0.26, 2.4], [-0.02, 0.33, 0.2], [0.3, 0.27, -0.6], [0.56, -0.2, 0.8]].forEach(([x, y, a]) => { leaf(c, x, y, a, 0.11, 0.032, '#3aa85a', '#c8f88a'); leaf(c, x, y, a + 0.9, 0.09, 0.028, '#5ac06a', '#d8ffa0'); }); sparks(c, [[-0.62, -0.18, 0.038], [0.02, -0.26, 0.036], [0.6, -0.08, 0.034]], sp.aura);
      },
      // ---- the weather
      rjrainbow: spirit('rainbow', 'jack', { h: 0.15 }), rjthunder: spirit('thunder', 'tuna', { h: 0.14, dor: null, anal: null }), rjfrost: spirit('frost', 'puffer', { h: 0.175 }), rjaurora: spirit('aurora', 'trout', { h: 0.12 }), rjcomet: spirit('comet', 'barb', { h: 0.14 }), rjghost: spirit('ghost', 'eel', { x: [-0.46, 0.32], h: 0.07, anal: null }),
      rjblossom: spirit('blossom', 'disc', { h: 0.19 }, { petal: ['#a86aff', '#f0d8ff', '#ffe04a', 6] }), rjlantern: spirit('lantern', 'perch', { h: 0.145 }, { lamp: (c, x, y) => { blob(c, '#ff4a8a', x - 0.05, y - 0.02, x, y - 0.075, x + 0.05, y - 0.02, x + 0.03, y + 0.05, x, y + 0.065, x - 0.03, y + 0.05); blob(c, '#ffe88a', x - 0.02, y - 0.03, x, y - 0.06, x + 0.02, y - 0.03, x + 0.01, y + 0.045, x - 0.01, y + 0.045); } }), rjgolden: spirit('golden', 'snapper', { h: 0.165 }),
    };
  };

  const f = W.brush.row('rio');
  const fish = [
    f('rjsardinha', 1, ['Guanabara Sardine', 'Cá Mòi Guanabara'], [0.03, 0.2], ['#3a7a9a', '#b8dce4', '#ffffff', '#c8dce0', '#ffffff']),
    f('rjtainha', 1, ['Lebranche Mullet', 'Cá Đối Rio'], [0.3, 4], ['#4a6478', '#a8c0cc', '#ffffff', '#7a94a4', '#d0e0e8']),
    f('rjsargento', 1, ['Copacabana Sergeant', 'Cá Rô Biển Copacabana'], [0.05, 0.4], ['#8ab8b0', '#d0ece8', '#ffffff', '#6a8a94', '#c0dce0']),
    f('rjcorvina', 1, ['Whitemouth Croaker', 'Cá Đù Miệng Trắng'], [0.3, 4], ['#a08a5a', '#dccca0', '#fff8e4', '#d8b86a', '#fff0c0']),
    f('rjanchova', 1, ['Ipanema Bluefish', 'Cá Lạc Xanh Ipanema'], [0.5, 6], ['#2a5a8a', '#8ab8d8', '#ffffff', '#4a7aa8', '#b8d8ec']),
    f('rjcocoroca', 1, ['French Grunt', 'Cá Sạo Sọc Vàng'], [0.1, 0.9], ['#d8b83a', '#ffe88a', '#fffbe0', '#ffd84a', '#fff8c0']),
    f('rjbaiacu', 1, ['Checkered Puffer', 'Cá Nóc Bàn Cờ'], [0.05, 0.6], ['#6a8a4a', '#b0cc7a', '#ffffff', '#d8c84a', '#fff8b0']),
    f('rjcoio', 2, ['Flying Gurnard', 'Cá Chuồn Đất Cánh Xanh'], [0.2, 1.6], ['#a85a34', '#e09a68', '#ffe8d0', '#3a7ad8', '#8af0ff']),
    f('rjtucano', 2, ['Carnival Toucan Fish', 'Cá Toucan Carnival'], [0.3, 2], ['#141420', '#2a2a3c', '#4a4a64', '#1c1c2c', '#5a5a78']),
    f('rjbola', 2, ['Football Fish', 'Cá Bóng Đá'], [0.4, 2.4], ['#b8c4d4', '#ffffff', '#ffffff', '#2a9a4a', '#ffe04a']),
    f('rjcalcadao', 2, ['Promenade Wave Fish', 'Cá Sóng Vỉa Hè'], [0.3, 2.6], ['#2a2a38', '#ffffff', '#ffffff', '#3a3a4a', '#d8dce8']),
    f('rjacai', 2, ['Açaí Bowl Fish', 'Cá Tô Açaí'], [0.3, 2], ['#4a1a6a', '#8a3ab0', '#e0b0f0', '#4aa85a', '#d8f8a0']),
    f('rjanhfrancesa', 2, ['Bay French Angelfish', 'Cá Bướm Đen Viền Vàng'], [0.4, 2], ['#1c2430', '#3a4656', '#5a6878', '#2a3442', '#ffd84a']),
    f('rjbloco', 3, ['Samba Drum Fish', 'Cá Trống Samba'], [0.8, 6], ['#a81a4a', '#ff5a8a', '#ffd84a', '#ffb83a', '#fff4b0']),
    f('rjcapivara', 3, ['Orange-hat Capybara Fish', 'Cá Capybara Đội Cam'], [10, 60], ['#8a5a34', '#c8946a', '#f0d0a8', '#a8744a', '#f0d0a0']),
    f('rjmorpho', 3, ['Tijuca Morpho Fish', 'Cá Bướm Morpho Tijuca'], [0.02, 0.2], ['#12205a', '#2a4ab0', '#8ad0ff', '#2a8aff', '#8af0ff']),
    f('rjrendeira', 3, ['Royal Gramma', 'Cá Hoàng Gia Tím Vàng'], [0.01, 0.08], ['#7a2ac0', '#b05af0', '#f0c0ff', '#8a3ad0', '#ff9ae0']),
    f('rjgaroupa', 3, ['Guanabara Dusky Grouper', 'Cá Mú Nâu Đại Tây Dương'], [5, 45], ['#5a3a28', '#9a6a48', '#f0d8a8', '#6a4430', '#e8c890']),
    f('rjdourado', 4, ['Golden King Dorado', 'Cá Dourado Vàng'], [5, 30], ['#c87a0a', '#ffc02a', '#fff8d0', '#ff9a1a', '#ffe88a'], { aura: '#ffe08a' }),
    f('rjbondinho', 4, ['Cable Car Fish', 'Cá Cáp Treo'], [3, 20], ['#b81a34', '#f0485a', '#ffd0d0', '#ffc83a', '#fff4b0'], { aura: '#ffe0a0' }),
    f('rjarara', 4, ['Scarlet Macaw Fish', 'Cá Vẹt Arara'], [1, 8], ['#b81a24', '#f0403a', '#ffb08a', '#2a6ae8', '#ffc83a'], { aura: '#ffd0a0' }),
    f('rjboto', 4, ['Guiana Dolphin', 'Cá Heo Vịnh Guanabara'], [40, 90], ['#5a7a9a', '#94b4d0', '#ffe8f0', '#5a7a9a', '#b0cce0'], { art: 'dolphin', fx: 'bubbles', aura: '#c0e8ff' }, { ph: ['dawn', 'day', 'dusk'] }),
    f('rjrainha', 5, ['Carnival Queen', 'Nữ Hoàng Carnival'], [30, 90], ['#c81a6a', '#ff5aa0', '#ffe08a', '#ffb83a', '#fff0b0'], { scales: '#b81a5a', hair: '#3a1c24', hair2: '#8a4a5a', iris: '#3a9a6a', skin: '#d89a70', aura: '#ffb0e0' }, { ph: ['night', 'dusk'], or: { wx: ['firefly', 'petals'] } }),
    f('rjpaodeacucar', 5, ['Sugarloaf Whale', 'Cá Voi Núi Đường'], [8000, 30000], ['#5a7078', '#94acb0', '#f0f4ec', '#6a8a90', '#c8e0e0'], { sz: 1.6, aura: '#ffe0c0' }, { ph: ['dawn', 'day'], or: { wx: ['fog', 'rainbow'] } }),
    f('rjonca', 5, ['Jaguar of the Tide', 'Báo Đốm Thủy Triều'], [50, 180], ['#c8781a', '#ffb84a', '#fff4d8', '#2a9a6a', '#b8f8a0'], { aura: '#ffd08a' }, { ph: ['dusk', 'night'], or: { wx: ['rain', 'storm'] } }),
    f('rjbeijaflor', 5, ['Hummingbird of a Thousand Flowers', 'Chim Ruồi Ngàn Hoa'], [2, 12], ['#0c7a6a', '#2ac8a0', '#d8fff0', '#3ad0b8', '#b8fff0'], { aura: '#a8ffe0' }, { ph: ['day', 'dawn'], or: { wx: ['petals', 'rainbow', 'wind'] } }),
    { ...f('rjboitata', 6, ['Boitatá, the Kind Fire', 'Rắn Lửa Boitatá'], [3000, 14000], ['#e8602a', '#ffb04a', '#fff8d0', '#ff7a2a', '#ffe88a'], { sz: 2.6, aura: '#ffb85a' }), sk: 'whirl' },
    ...W.brush.spirits(f, 'rj', {
      rainbow: [['Rainbow Jack', 'Cá Háo Cầu Vồng'], [1, 10]], thunder: [['Thunder Skipjack', 'Cá Ngừ Sấm Vằn'], [2, 18]], frost: [['Snowball Puffer', 'Cá Nóc Cầu Tuyết'], [0.2, 2]],
      aurora: [['Southern Lights Trout', 'Cá Hồi Nam Cực Quang'], [0.6, 5]], comet: [['Falling Star Tetra', 'Cá Tetra Sao Sa'], [0.05, 0.6]], ghost: [['Morning Mist Eel', 'Lươn Sương Sớm'], [0.5, 4]],
      blossom: [['Jacaranda Fish', 'Cá Phượng Tím'], [0.2, 2], ['#7a4ad0', '#c8a0ff', '#f8f0ff', '#a86aff', '#f0d8ff']], lantern: [['Festa Junina Balloon Fish', 'Cá Đèn Trời Tháng Sáu'], [0.3, 3]], golden: [['Copacabana Gold Snapper', 'Cá Hồng Cát Vàng Copacabana'], [1, 9]],
    }),
  ];
  W.add({
    maps: {
      rio: {
        icon: '🎉', n: ['Rio de Janeiro', 'Rio de Janeiro'], d: ['Samba, Sugarloaf and a bay as blue as the sky', 'Điệu samba, núi Đường và vịnh biển xanh như trời'],
        wx: [['clear', 26], ['rain', 11], ['rainbow', 9], ['petals', 8], ['storm', 8], ['firefly', 8], ['wind', 7], ['fog', 7], ['meteor', 5], ['sand', 5], ['aurora', 3], ['snow', 3]],
        feat: ['🎉', 'Carnival Star of Rio', 'Ngôi Sao Carnival Rio'], track: 'boss-serpent',
        water: { night: ['#2f5a94', '#1c3c72', '#102654', '#081634'], dawn: ['#ffd4b8', '#f0a0a0', '#8a80b0', '#3f4c84'], day: ['#c4f4f8', '#58c4e0', '#2488c4', '#185a98'], dusk: ['#ffb46a', '#f07a7a', '#8a4a88', '#2c2258'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.rjrainha': 'Dances at dusk and by night, or among fireflies and petals', 'perk.rjpaodeacucar': 'Surfaces at dawn and by day, or in mist and under rainbows', 'perk.rjonca': 'Prowls at dusk and by night, or in rain and storms', 'perk.rjbeijaflor': 'Hovers at dawn and by day, or among petals, rainbows and wind' },
      vi: { 'perk.rjrainha': 'Khiêu vũ lúc hoàng hôn, ban đêm hoặc khi có đom đóm, hoa rơi', 'perk.rjpaodeacucar': 'Nổi lên lúc bình minh, ban ngày hoặc khi có sương, cầu vồng', 'perk.rjonca': 'Đi săn lúc hoàng hôn, ban đêm hoặc khi mưa bão', 'perk.rjbeijaflor': 'Lượn lờ lúc bình minh, ban ngày hoặc khi có hoa rơi, cầu vồng, gió' },
    },
    art,
    swim: { rjrainha: ['body', 0.024, 0.55, 0.8], rjpaodeacucar: ['body', 0.018, 0.6, 0.6], rjonca: ['body', 0.026, 0.5, 0.8], rjbeijaflor: ['body', 0.026, 0.5, 0.9], rjboitata: ['sway', 0.08, 0.6], rjbola: ['bob', 0.03], rjacai: ['bob', 0.03], rjbloco: ['bob', 0.03], rjbondinho: ['bob', 0.03], rjtucano: ['bob', 0.026], rjcapivara: ['body', 0.02, 0.55, 0.8] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

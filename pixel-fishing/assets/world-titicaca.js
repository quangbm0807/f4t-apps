// Pixel Fishing map pack: Lake Titicaca (map 'titicaca', fish ti…). Tools: world-brush.js; the contract is in worlds.js.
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
    const r = K.rng(3812);
    // the Cordillera Real, white against the thin blue air
    const peaks = [];
    for (let x = w * 0.2; x < w + 60 * s; x += (44 + r() * 26) * s) peaks.push([x, (40 + r() * 34) * s, (56 + r() * 24) * s]);
    peaks.forEach(([x, h, wd]) => {
      c.fillStyle = K.lin(c, HZ - h, HZ, [[0, a('#8a94b8')], [1, a('#b8c4d8')]]);
      c.beginPath();
      c.moveTo(x - wd, HZ + 3);
      c.lineTo(x - wd * 0.3, HZ - h * 0.66);
      c.lineTo(x, HZ - h);
      c.lineTo(x + wd * 0.34, HZ - h * 0.6);
      c.lineTo(x + wd, HZ + 3);
      c.fill();
      poly(c, a('#ffffff'), x - wd * 0.36, HZ - h * 0.58, x, HZ - h, x + wd * 0.06, HZ - h * 0.6, x - wd * 0.05, HZ - h * 0.46, x - wd * 0.16, HZ - h * 0.54, x - wd * 0.24, HZ - h * 0.42);
      poly(c, a('#c8d8f0'), x, HZ - h, x + wd * 0.38, HZ - h * 0.55, x + wd * 0.27, HZ - h * 0.45, x + wd * 0.18, HZ - h * 0.55, x + wd * 0.06, HZ - h * 0.42, x + wd * 0.02, HZ - h * 0.62);
    });
    // brown hills, and Isla del Sol with its terraces
    [['#c8b088', 0.36, 200, 15], ['#b89a70', 0.92, 180, 20]].forEach(([q, u, wd, hh]) => {
      c.fillStyle = a(q);
      c.beginPath();
      c.moveTo(w * u - wd * s, HZ + 3);
      c.bezierCurveTo(w * u - wd * 0.4 * s, HZ - hh * 1.3 * s, w * u + wd * 0.3 * s, HZ - hh * 1.4 * s, w * u + wd * s, HZ + 3);
      c.fill();
    });
    const ix = w * 0.63;
    for (let i = 0; i < 6; i++) {
      const wd = (104 - i * 15) * s;
      const y = HZ - i * 5.4 * s;
      c.fillStyle = a(['#7a8a4a', '#a8a85a', '#8a9a50', '#b8b068', '#94a058', '#c8bc78'][i]);
      c.beginPath();
      c.moveTo(ix - wd, y + 3);
      c.quadraticCurveTo(ix - wd * 0.8, y - 6 * s, ix - wd * 0.4, y - 6.4 * s);
      c.lineTo(ix + wd * 0.5, y - 6.4 * s);
      c.quadraticCurveTo(ix + wd * 0.85, y - 5 * s, ix + wd, y + 3);
      c.fill();
      c.strokeStyle = K.rgba(a('#5a4a30'), 0.4);
      c.lineWidth = 0.9 * s;
      c.beginPath();
      c.moveTo(ix - wd * 0.86, y - 0.5 * s);
      c.lineTo(ix + wd * 0.88, y - 0.5 * s);
      c.stroke();
    }
    c.fillStyle = a('#a8886a');
    c.fillRect(ix - 11 * s, HZ - 43 * s, 24 * s, 10 * s);
    [-7, 0, 7].forEach(d => poly(c, E.dark ? '#ffd87a' : a('#4a3428'), ix + (d - 0.4) * s, HZ - 33 * s, ix + (d + 0.5) * s, HZ - 40 * s, ix + (d + 2.4) * s, HZ - 40 * s, ix + (d + 3.3) * s, HZ - 33 * s));
  }
  function near(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    const cw = Math.min(w * 0.5, 370 * s);
    const r = K.rng(77);
    // a floating island of the Uros: straw on the water
    const mat = (x0, x1, hh) => {
      c.fillStyle = K.lin(c, HZ - hh, HZ + 9, [[0, a('#f0d88a')], [0.6, a('#d0a850')], [1, a('#8a6a30')]]);
      c.beginPath();
      c.moveTo(x0, HZ + 9);
      c.lineTo(x0, HZ - hh * 0.8);
      c.quadraticCurveTo((x0 + x1) / 2, HZ - hh * 1.3, x1 - 14 * s, HZ - hh * 0.7);
      c.quadraticCurveTo(x1, HZ, x1 - 3 * s, HZ + 9);
      c.fill();
      for (let i = 0; i < (x1 - x0) / (3.4 * s); i++) {
        const px = x0 + r() * (x1 - x0 - 10 * s);
        const py = HZ - hh * 0.8 + r() * (hh + 5);
        c.strokeStyle = K.rgba(a(i % 2 ? '#fff0b8' : '#8a6428'), 0.6);
        c.lineWidth = 0.9 * s;
        c.beginPath();
        c.moveTo(px, py);
        c.lineTo(px + (4 + r() * 7) * s, py + (r() - 0.5) * 3 * s);
        c.stroke();
      }
    };
    const reeds = (x, n, hh) => {
      for (let i = 0; i < n; i++) {
        const px = x + (r() - 0.5) * n * 2.2 * s;
        const h = hh * (0.7 + r() * 0.5) * s;
        const lean = (r() - 0.5) * 9 * s;
        c.strokeStyle = a(['#4a8a3a', '#7ab04a', '#a8c05a', '#3a7038'][i % 4]);
        c.lineWidth = 1.7 * s;
        c.beginPath();
        c.moveTo(px, HZ + 5);
        c.quadraticCurveTo(px, HZ - h * 0.6, px + lean, HZ - h);
        c.stroke();
        if (i % 3 === 0) K.ell(c, px + lean, HZ - h, 1.6 * s, 3.4 * s, a('#a8703a'));
      }
    };
    const hut = (x, z) => {
      const y = HZ - 11 * s;
      if (E.dark) c.drawImage(K.glow('#ffc86a', 64), x - 32 * s * z, y - 36 * s * z, 64 * s * z, 50 * s * z);
      c.fillStyle = K.lin(c, y - 20 * z * s, y, [[0, a('#e0bc68')], [1, a('#b08840')]]);
      c.fillRect(x - 15 * z * s, y - 15 * z * s, 30 * z * s, 18 * z * s);
      c.strokeStyle = K.rgba(a('#7a5420'), 0.5);
      c.lineWidth = 0.8 * s;
      for (let i = -4; i <= 4; i++) { c.beginPath(); c.moveTo(x + i * 3.5 * z * s, y - 14 * z * s); c.lineTo(x + i * 3.5 * z * s, y + 3 * z * s); c.stroke(); }
      c.fillStyle = E.dark ? '#ffdc8a' : a('#5a3a22');
      c.fillRect(x - 4 * z * s, y - 9 * z * s, 8 * z * s, 12 * z * s);
      blob(c, a('#c89a48'), x - 20 * z * s, y - 12 * z * s, x - 9 * z * s, y - 23 * z * s, x, y - 30 * z * s, x + 9 * z * s, y - 23 * z * s, x + 20 * z * s, y - 12 * z * s, x, y - 14.5 * z * s);
      c.strokeStyle = K.rgba(a('#fff0b8'), 0.7);
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(x + i * 1.4 * z * s, y - 28 * z * s); c.lineTo(x + i * 5 * z * s, y - 13.5 * z * s); c.stroke(); }
    };
    reeds(cw * 0.06, 18, 40);
    mat(-6, cw, 13 * s);
    hut(cw * 0.22, 1.12);
    hut(cw * 0.43, 0.86);
    // the lookout: a great fish of reeds on legs
    const tx = cw * 0.63;
    c.strokeStyle = a('#a87a38');
    c.lineWidth = 2.6 * s;
    [[-10, -5], [10, 5], [-3, -2], [3, 2]].forEach(([p, q]) => { c.beginPath(); c.moveTo(tx + p * s, HZ - 9 * s); c.lineTo(tx + q * s, HZ - 48 * s); c.stroke(); });
    c.lineWidth = 1.4 * s;
    [17, 27, 37].forEach(d => { c.beginPath(); c.moveTo(tx - 8 * s, HZ - d * s); c.lineTo(tx + 8 * s, HZ - d * s); c.stroke(); });
    blob(c, K.lin(c, HZ - 66 * s, HZ - 44 * s, [[0, a('#f8dc8a')], [1, a('#b88838')]]), tx - 25 * s, HZ - 54 * s, tx - 12 * s, HZ - 64 * s, tx + 6 * s, HZ - 63 * s, tx + 20 * s, HZ - 56 * s, tx + 33 * s, HZ - 65 * s, tx + 30 * s, HZ - 54 * s, tx + 33 * s, HZ - 44 * s, tx + 20 * s, HZ - 51 * s, tx + 4 * s, HZ - 45 * s, tx - 14 * s, HZ - 46 * s);
    K.ell(c, tx - 15 * s, HZ - 56 * s, 2 * s, 2 * s, a('#3a2414'));
    // a string of bright cloth
    const flags = ['#e8405a', '#ffc83a', '#3ab87a', '#3a8ae0', '#c85ad0', '#ff8a3a'];
    for (let i = 0; i < 13; i++) {
      const u = i / 12;
      const px = cw * 0.24 + (tx - cw * 0.24) * u;
      const py = HZ - (45 + u * 3) * s + Math.sin(u * Math.PI) * 9 * s;
      poly(c, a(flags[i % 6]), px - 3 * s, py, px + 3 * s, py, px, py + 7 * s);
    }
    reeds(cw * 0.83, 9, 25);
    // the right shore: reeds, a llama on a grassy bank
    c.fillStyle = K.lin(c, HZ - 12 * s, HZ + 9, [[0, a('#b8b860')], [1, a('#7a7a40')]]);
    c.beginPath();
    c.moveTo(w + 4, HZ + 9);
    c.lineTo(w + 4, HZ - 13 * s);
    c.quadraticCurveTo(w - 60 * s, HZ - 13 * s, w - 112 * s, HZ + 9);
    c.fill();
    const llama = (x, z, q, d) => {
      c.save();
      c.translate(x, HZ - 6 * s);
      c.scale(z * s * d, z * s);
      c.fillStyle = a(mix(q, '#4a3428', 0.4));
      [-9, -5, 5, 9].forEach(p => c.fillRect(p - 1.4, -11, 2.8, 12));
      blob(c, a(q), -13, -14, -12, -22, 0, -24, 11, -23, 14, -14, 6, -9, -8, -9);
      blob(c, a(q), -13, -17, -15, -34, -13, -37, -7, -37, -6, -20);
      blob(c, a(q), -20, -33, -19, -38, -12, -40, -6, -38, -7, -33, -13, -31);
      poly(c, a(q), -10, -38, -9, -46, -6.6, -38);
      K.ell(c, -14, -36, 1.1, 1.2, a('#1a1018'));
      c.fillStyle = a('#e0405a');
      c.fillRect(-6, -24, 12, 9);
      c.fillStyle = a('#ffd04a');
      c.fillRect(-6, -21, 12, 2.4);
      c.restore();
    };
    llama(w - 34 * s, 0.86, '#fff4e4', 1);
    if (w > 700) llama(w - 66 * s, 0.6, '#c8906a', -1);
    reeds(w - 98 * s, 12, 30);
    reeds(w - 3 * s, 8, 34);
  }
  // a totora boat with a puma's head on the bow
  function balsa(c, E, x, y, z) {
    const K = E.h;
    const a = AMB[E.ph];
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    K.ell(c, 0, 12, 52, 5, 'rgba(10,30,60,.24)');
    blob(c, K.lin(c, -30, 12, [[0, a('#f8dc8a')], [1, a('#b08438')]]), -46, -30, -38, -30, -31, -6, 0, 0, 31, -6, 40, -26, 47, -24, 42, 2, 26, 12, 0, 13, -26, 12, -43, 0);
    c.strokeStyle = K.rgba(a('#7a5420'), 0.7);
    c.lineWidth = 1.5;
    [-28, -14, 0, 14, 28].forEach(q => { c.beginPath(); c.moveTo(q, -4); c.lineTo(q * 0.94, 12); c.stroke(); });
    blob(c, a('#e8b850'), -54, -30, -51, -40, -43, -42, -36, -36, -38, -26, -47, -23);
    poly(c, a('#c88a30'), -49, -40, -47, -47, -43.5, -41);
    poly(c, a('#c88a30'), -42, -41, -38, -46, -37, -38);
    K.ell(c, -47, -34, 1.6, 1.8, a('#1a1018'));
    K.ell(c, -53, -30, 1.8, 1.4, a('#5a2a18'));
    c.fillStyle = a('#c89a48');
    c.fillRect(-5, -13, 24, 13);
    poly(c, a('#e8405a'), -9, -12, 7, -24, 23, -12);
    poly(c, a('#ffd04a'), -4, -15, 7, -23, 18, -15);
    c.restore();
  }
  function front(c, E) {
    const { W: w, HZ } = E;
    balsa(c, E, w * 0.6, HZ + 48, 0.84);
    if (w >= 1000) balsa(c, E, w * 0.3, HZ + 76, 1);
    if (w >= 700) balsa(c, E, w * 0.82, HZ + 30, 0.5);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { grad, rad, shade, blob, within, put, star, gem, bloom, leaf, heartTail, sideFin, paddle, toon, tail, real, vein, trace, snakeHead } = B;
    const { rgba, at, off, strip, spine, flesh, shine, scales, fan, veil, ridge, dot, lamp, line, sparks, through, face, eye, PAINT, FX, flat, star4 } = h;
    const P = B.poly;
    const A = {};
    const R = (id, D) => (A[id] = (c, sp) => real(c, sp, D));
    const CLOTH = ['#e8305a', '#ffc83a', '#2ab87a', '#3a7ae8', '#ff7a2a', '#b84ad0'];
    // woven bands: zigzags, diamonds, steps
    const cloth = (c, x0, x1, y0, y1, n = 5, d = 0) => {
      const hh = (y1 - y0) / n;
      for (let j = 0; j < n; j++) {
        const y = y0 + j * hh;
        c.fillStyle = CLOTH[(j + d) % 6];
        c.fillRect(x0, y, x1 - x0, hh + 0.002);
        const q = CLOTH[(j + d + 2) % 6];
        for (let x = x0; x < x1; x += hh * 1.3) {
          if (j % 2) P(c, q, x, y + hh * 0.5, x + hh * 0.45, y + hh * 0.12, x + hh * 0.9, y + hh * 0.5, x + hh * 0.45, y + hh * 0.88);
          else P(c, q, x, y + hh * 0.85, x + hh * 0.65, y + hh * 0.2, x + hh * 1.3, y + hh * 0.85);
        }
        c.fillStyle = '#fff4d8';
        c.fillRect(x0, y, x1 - x0, hh * 0.09);
      }
    };

    // ---- the lake's own fish
    R('tiispi', { p: 'long', h: 0.07, x: [-0.42, 0.28], tail: ['fork', 0.15, 0.1], dor: [[0.55, 0.72, 0.07, 0.6, 7]], anal: [[0.6, 0.76, 0.06, 0.6, 7]], pec: [0.27, -0.1, 0.09], eye: [0.12, 0.22, 0.03, '#f4f8ff'], sa: 0.25, marks: M => M.run('rgba(255,255,255,.85)', 0.022, 0.05, 0.18, 1) });
    const carachi = o => ({ p: [[0, 0.2], [0.07, 0.56], [0.22, 0.95], [0.4, 1], [0.64, 0.7], [0.86, 0.4], [1, 0.34]], h: 0.165, x: [-0.38, 0.24], tail: ['round', 0.15, 0.12], dor: [[0.52, 0.76, 0.09, 0.6, 9]], anal: [[0.6, 0.8, 0.08, 0.6, 8]], pec: [0.3, -0.15, 0.13], eye: [0.15, 0.4, 0.028], mouth: [0.04, -0.012], sa: 0.5, rows: 7, ...o });
    R('ticarachi', carachi({ marks: M => { for (let i = 0; i < 24; i++) dot(M.c, ...M.T(0.3 + ((i * 0.618) % 1) * 0.66, 0.9 - (i / 24) * 1.1), 0.012, 0.01, 'rgba(120,80,10,.55)'); } }));
    R('tinegro', carachi({ marks: M => [0.36, 0.5, 0.64, 0.78, 0.9].forEach(t => M.bar(t, 0.018, 'rgba(10,8,20,.45)', 0.8, -0.6)) }));
    R('tipejerrey', { p: 'long', h: 0.085, x: [-0.46, 0.3], tail: ['fork', 0.17, 0.13], dor: [[0.42, 0.5, 0.05, 0.5, 4], [0.62, 0.8, 0.08, 0.7, 8]], anal: [[0.56, 0.82, 0.07, 0.7, 11]], pec: [0.25, 0.1, 0.12], eye: [0.12, 0.2, 0.024, '#ffe88a'], sa: 0.35, marks: M => M.run('#e8f8ff', 0.026, 0.12, 0.16, 1) });
    R('timauri', { p: 'cat', h: 0.085, x: [-0.42, 0.28], wave: 0.02, tail: ['cut', 0.14, 0.09], dor: [[0.5, 0.64, 0.08, 0.6, 7]], anal: [[0.66, 0.78, 0.06, 0.6, 6]], pel: [0.52, 0.07], pec: [0.25, -0.4, 0.11], eye: [0.12, 0.6, 0.017, '#ffe48a'], sc: 0,
      marks: M => { for (let i = 0; i < 22; i++) dot(M.c, ...M.T(0.16 + ((i * 0.618) % 1) * 0.8, 0.8 - (i / 22) * 1.0), 0.02, 0.013, 'rgba(60,34,16,.5)'); },
      over: c => [0, 1, 2].forEach(i => line(c, '#c8a070', 0.009, -0.41 + i * 0.02, 0.03, -0.45 + i * 0.025, 0.07, -0.44 + i * 0.035, 0.11)) });
    R('tiboga', { p: 'long', h: 0.1, x: [-0.42, 0.28], tail: ['fork', 0.17, 0.13], dor: [[0.42, 0.56, 0.1, 0.5, 7]], anal: [[0.7, 0.82, 0.06, 0.6, 6]], pel: [0.46, 0.08], pec: [0.27, -0.3, 0.1], eye: [0.12, 0.3, 0.021, '#ff9a4a'], sa: 0.45, mouth: [0.03, 0.02], marks: M => { M.run('#2a3a4a', 0.02, 0.05, 0.24, 0.98); dot(M.c, ...M.T(0.96, 0), 0.03, 0.03, '#1a2434'); } });
    R('tisuche', { p: 'cat', h: 0.105, x: [-0.44, 0.28], wave: 0.02, tail: ['cut', 0.15, 0.1], dor: [[0.46, 0.6, 0.09, 0.6, 7]], anal: [[0.66, 0.78, 0.07, 0.6, 6]], pel: [0.5, 0.08], pec: [0.25, -0.45, 0.13], eye: [0.12, 0.6, 0.018, '#ffd86a'], sc: 0,
      marks: M => { for (let i = 0; i < 40; i++) dot(M.c, ...M.T(0.12 + ((i * 0.618) % 1) * 0.86, 0.85 - (i / 40) * 1.2), 0.014, 0.011, i % 3 ? 'rgba(30,34,20,.6)' : 'rgba(255,240,170,.5)'); },
      over: c => [[-0.42, 0.045, -0.53, 0.09, -0.56, 0.16], [-0.4, 0.05, -0.46, 0.12, -0.47, 0.19], [-0.37, 0.055, -0.38, 0.13, -0.36, 0.19]].forEach(p => line(c, '#d8c088', 0.011, ...p)) });
    A.tikhoaitay = toon({}, {
      kind: 'smile',
      skin(c, sp) {
        dot(c, 0.0, 0.06, 0.3, 0.26, rgba(sp.top, 0.18));
        for (let i = 0; i < 9; i++) { const x = -0.2 + ((i * 0.618) % 1) * 0.44; const y = -0.2 + ((i * 0.37) % 1) * 0.38; if (x < 0.06 && y > -0.1 && y < 0.13) continue; dot(c, x, y, 0.024, 0.012, shade(sp.top, 0.7)); line(c, sp.belly, 0.008, x - 0.024, y - 0.012, x, y - 0.024, x + 0.024, y - 0.012); }
      },
      over(c) {
        [[-0.05, -0.24, -2.1, 0.15], [0, -0.25, -1.5, 0.17], [0.05, -0.24, -0.9, 0.15]].forEach(([x, y, a, l]) => leaf(c, x, y, a, l, 0.045, '#3a8a3a', '#a8e06a'));
        bloom(c, 0.12, -0.24, 0.055, '#c88af0', '#ffd83a');
      },
    });
    A.tingotim = (c, sp) => {
      [[0.16, -0.02, -0.5], [0.2, 0.0, 0.0], [0.16, 0.02, 0.5]].forEach(([x, y, a], i) => leaf(c, x, y, a, 0.38, 0.09, i === 1 ? '#8ac84a' : '#5aa83a', '#e0f090'));
      const b = () => trace(c, [-0.42, 0.01, -0.34, -0.13, -0.1, -0.19, 0.12, -0.16, 0.24, -0.06, 0.24, 0.08, 0.12, 0.17, -0.1, 0.2, -0.34, 0.14]);
      b(); c.fillStyle = shade(sp.top, 0.6); c.fill();
      within(c, b, () => {
        for (let i = 0; i < 13; i++) for (let j = -4; j <= 4; j++) { const x = -0.1 + i * 0.044; dot(c, x + Math.abs(j) * 0.004, j * 0.046, 0.024, 0.025, ['#5a2a8a', '#7a3ab0', '#48206e', '#9a5ad0', '#e8c8f8'][(i * 3 + j * j + 20) % 5]); dot(c, x - 0.007, j * 0.046 - 0.009, 0.008, 0.007, 'rgba(255,255,255,.55)'); }
        blob(c, rad(c, -0.33, -0.06, 0.3, shade(sp.body, 1.5), sp.body, sp.top), -0.46, 0, -0.36, -0.2, -0.16, -0.22, -0.1, -0.08, -0.12, 0.08, -0.18, 0.24, -0.38, 0.18);
      });
      [[-0.14, -0.14, -0.2], [-0.12, 0.13, 0.25]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.36, 0.055, '#6ab83a', '#d8f08a'));
      face(c, 'happy', -0.25, 0.01, 0.85);
      for (let i = 0; i < 6; i++) line(c, i % 2 ? '#ffe8a0' : '#e8b04a', 0.009, -0.2 + i * 0.012, -0.18, -0.16 + i * 0.026, -0.27, -0.06 + i * 0.03, -0.3 + i * 0.012);
    };
    // a reed boat with a fin
    A.tithuyensay = (c, sp) => {
      heartTail(c, 0.34, 0.0, 0.9, '#3ab8a8', '#c8fff0');
      const b = () => trace(c, [-0.5, -0.2, -0.44, -0.22, -0.36, -0.03, -0.1, 0.02, 0.18, 0.0, 0.33, -0.08, 0.4, -0.02, 0.32, 0.16, 0.1, 0.24, -0.18, 0.24, -0.4, 0.14, -0.49, -0.02]);
      b(); c.fillStyle = shade(sp.top, 0.8); c.fill();
      put(c, -0.002, 0, 0, 0.975, () => { b(); c.fillStyle = grad(c, 0, -0.2, 0, 0.24, sp.belly, sp.body, sp.top); c.fill(); });
      within(c, b, () => { for (let i = 0; i < 9; i++) line(c, rgba(sp.top, 0.55), 0.008, -0.5, -0.18 + i * 0.045, -0.2, 0.03 + i * 0.026, 0.4, -0.08 + i * 0.036); [-0.3, 0.13, 0.27].forEach(x => { line(c, '#7a4a1a', 0.02, x, -0.1, x + 0.012, 0.1, x, 0.3); line(c, '#e8405a', 0.009, x, -0.1, x + 0.012, 0.1, x, 0.3); }); });
      c.fillStyle = '#7a4a24'; c.fillRect(0.05, -0.32, 0.017, 0.33);
      const S = () => trace(c, [-0.13, -0.31, 0.05, -0.33, 0.24, -0.3, 0.23, -0.14, 0.24, -0.05, 0.05, -0.035, -0.13, -0.05, -0.1, -0.18]);
      S(); c.fillStyle = '#fff4d8'; c.fill();
      within(c, S, () => { cloth(c, -0.2, 0.3, -0.36, -0.28, 1); cloth(c, -0.2, 0.3, -0.1, -0.02, 1, 3); for (let i = 0; i < 8; i++) P(c, '#ff9a2a', 0.055 + Math.cos(i * 0.785 - 0.15) * 0.05, -0.19 + Math.sin(i * 0.785 - 0.15) * 0.05, 0.055 + Math.cos(i * 0.785) * 0.082, -0.19 + Math.sin(i * 0.785) * 0.082, 0.055 + Math.cos(i * 0.785 + 0.15) * 0.05, -0.19 + Math.sin(i * 0.785 + 0.15) * 0.05); dot(c, 0.055, -0.19, 0.05, 0.05, '#ffc83a'); });
      face(c, 'happy', -0.09, 0.12, 0.85);
      sideFin(c, 0.17, 0.12, '#3ab8a8', '#c8fff0');
    };
    // chullo: the knitted hat with ear flaps
    A.timulen = toon({}, {
      kind: 'smile', at: [-0.1, 0.06],
      over(c) {
        const b = () => trace(c, [-0.29, -0.03, -0.27, -0.17, -0.12, -0.29, 0.0, -0.33, 0.12, -0.29, 0.27, -0.17, 0.29, -0.03, 0.0, -0.075]);
        b(); c.fillStyle = '#c8284a'; c.fill();
        within(c, b, () => cloth(c, -0.32, 0.32, -0.36, 0.0, 5));
        [[-0.285, 0.03, 0.1], [0.265, 0.03, -0.1]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => {
          blob(c, '#e8305a', -0.05, -0.08, 0.05, -0.08, 0.045, 0.04, 0, 0.09, -0.045, 0.04);
          P(c, '#ffc83a', 0, -0.05, 0.028, 0, 0, 0.05, -0.028, 0);
          line(c, '#fff4d8', 0.012, 0, 0.09, 0.005, 0.13, 0, 0.17);
          [0, 1, 2].forEach(k => dot(c, -0.018 + k * 0.018, 0.185 + (k % 2) * 0.012, 0.018, 0.022, CLOTH[k + 1]));
        }));
        [0, 1, 2, 3, 4].forEach(k => dot(c, -0.04 + k * 0.02, -0.345 - (k % 2) * 0.015, 0.024, 0.024, CLOTH[k]));
      },
    });
    // ---- rare
    // the Titicaca water frog: a baggy skin to breathe with
    A.tiech = (c, sp) => {
      const skin = (...p) => { blob(c, grad(c, 0, -0.2, 0, 0.3, sp.body, sp.top), ...p); };
      const toes = (x, y, a, r) => [-0.6, -0.2, 0.2, 0.6].forEach(d => leaf(c, x, y, a + d, r, 0.018, sp.top, sp.body));
      skin(0.12, -0.02, 0.3, -0.14, 0.42, -0.08, 0.4, 0.06, 0.52, 0.12, 0.5, 0.18, 0.34, 0.16, 0.18, 0.18);
      toes(0.5, 0.15, 0.2, 0.15);
      toes(-0.28, 0.26, 2.2, 0.11);
      skin(-0.22, 0.08, -0.33, 0.18, -0.31, 0.28, -0.24, 0.27, -0.13, 0.17);
      blob(c, rad(c, -0.12, -0.12, 0.5, shade(sp.body, 1.3), sp.body, sp.top), -0.46, 0.0, -0.38, -0.14, -0.2, -0.2, 0.05, -0.18, 0.24, -0.08, 0.27, 0.06, 0.2, 0.17, 0.12, 0.13, 0.05, 0.21, -0.04, 0.15, -0.14, 0.22, -0.24, 0.15, -0.38, 0.13);
      [[-0.1, 0.08, 0.05, 0.12, 0.18, 0.09], [-0.16, 0.13, -0.05, 0.16, 0.06, 0.17], [0.02, 0.02, 0.12, 0.05, 0.22, 0.02], [-0.36, 0.1, -0.25, 0.13, -0.15, 0.09]].forEach(p => line(c, rgba(shade(sp.top, 0.7), 0.7), 0.012, ...p));
      for (let i = 0; i < 26; i++) dot(c, -0.26 + ((i * 0.618) % 1) * 0.46, -0.13 + (i / 26) * 0.2, 0.012 + (i % 3) * 0.005, 0.01, i % 2 ? rgba(sp.belly, 0.65) : rgba(shade(sp.top, 0.7), 0.5));
      line(c, shade(sp.top, 0.5), 0.012, -0.47, 0.02, -0.38, 0.055, -0.26, 0.02);
      [[-0.37, -0.12], [-0.25, -0.155]].forEach(([x, y]) => { dot(c, x, y, 0.06, 0.056, sp.body); dot(c, x - 0.005, y - 0.004, 0.044, 0.042, '#ffd86a'); dot(c, x - 0.006, y, 0.032, 0.02, '#16121e'); dot(c, x - 0.018, y - 0.014, 0.01, 0.01, '#ffffff'); });
      dot(c, -0.45, -0.015, 0.007, 0.005, shade(sp.top, 0.5));
      skin(-0.05, 0.1, -0.12, 0.2, -0.15, 0.3, -0.08, 0.31, 0.0, 0.2, 0.04, 0.12);
      toes(-0.12, 0.3, 2.0, 0.09);
      FX.bubbles(c);
    };
    // a llama with a fish's tail
    A.tillama = (c, sp) => {
      heartTail(c, 0.3, 0.09, 1.1, '#e8405a', '#ffd06a');
      const wool = (x, y, r) => dot(c, x, y, r, r, sp.body);
      [[0.0, 0.06, 0.2], [0.13, 0.08, 0.18], [0.25, 0.09, 0.12], [-0.12, 0.08, 0.17], [0.05, 0.16, 0.16], [-0.06, 0.18, 0.13], [0.16, 0.18, 0.12]].forEach(([x, y, r]) => { dot(c, x, y + 0.008, r + 0.008, r + 0.008, sp.top); });
      blob(c, sp.top, -0.31, 0.06, -0.335, -0.2, -0.13, -0.2, -0.05, 0.04);
      [[0.0, 0.06, 0.2], [0.13, 0.08, 0.18], [0.25, 0.09, 0.12], [-0.12, 0.08, 0.17], [0.05, 0.16, 0.16], [-0.06, 0.18, 0.13], [0.16, 0.18, 0.12]].forEach(p => wool(...p));
      blob(c, grad(c, 0, -0.2, 0, 0.1, shade(sp.body, 1.2), sp.body), -0.3, 0.06, -0.325, -0.2, -0.14, -0.2, -0.06, 0.04);
      for (let i = 0; i < 9; i++) { c.strokeStyle = rgba(sp.top, 0.6); c.lineWidth = 0.009; c.beginPath(); c.arc(-0.12 + (i % 3) * 0.14, 0.13 + Math.floor(i / 3) * 0.055, 0.03, 0.4, 3.4); c.stroke(); }
      const b = () => trace(c, [-0.08, -0.13, 0.17, -0.12, 0.2, 0.02, 0.17, 0.15, 0.05, 0.18, -0.09, 0.14, -0.1, 0.0]);
      within(c, b, () => cloth(c, -0.12, 0.22, -0.16, 0.19, 5));
      [[-0.27, -0.27, -1.9], [-0.17, -0.28, -1.25]].forEach(([x, y, a]) => { leaf(c, x, y, a, 0.12, 0.03, sp.body, sp.top); });
      dot(c, -0.24, -0.2, 0.12, 0.105, sp.top); dot(c, -0.243, -0.204, 0.112, 0.097, sp.belly);
      [[-0.28, -0.29], [-0.23, -0.31], [-0.18, -0.29]].forEach(([x, y]) => dot(c, x, y, 0.04, 0.035, sp.body));
      dot(c, -0.325, -0.165, 0.062, 0.05, shade(sp.belly, 1.2));
      line(c, '#5a3a2a', 0.009, -0.36, -0.15, -0.335, -0.135, -0.31, -0.15); dot(c, -0.355, -0.18, 0.011, 0.008, '#5a3a2a');
      [-0.29, -0.2].forEach(x => { dot(c, x, -0.22, 0.02, 0.025, '#1a1220'); dot(c, x - 0.006, -0.23, 0.007, 0.008, '#ffffff'); });
      dot(c, -0.2, -0.17, 0.025, 0.015, 'rgba(255,110,120,.45)');
      [0, 1, 2, 3].forEach(k => dot(c, -0.3 + k * 0.05, -0.06 + Math.sin(k) * 0.015, 0.024, 0.024, CLOTH[k]));
    };
    // zampoña: pan pipes in a row
    A.tisao = (c, sp) => {
      heartTail(c, 0.27, 0.0, 1.05, '#e8405a', '#ffc86a');
      for (let i = 0; i < 9; i++) {
        const x = -0.36 + i * 0.075;
        const l = 0.44 - i * 0.021;
        c.fillStyle = grad(c, x - 0.035, 0, x + 0.035, 0, shade(sp.body, 1.35), sp.body, sp.top);
        c.beginPath(); c.roundRect(x - 0.035, -0.2, 0.07, l, 0.03); c.fill();
        dot(c, x, -0.2, 0.034, 0.013, '#5a3414'); dot(c, x, -0.197, 0.024, 0.008, '#2a1408');
        line(c, rgba(sp.top, 0.8), 0.006, x - 0.03, -0.2 + l * 0.74, x, -0.195 + l * 0.74, x + 0.03, -0.2 + l * 0.74);
      }
      within(c, () => { c.beginPath(); c.rect(-0.395, -0.14, 0.67, 0.08); }, () => cloth(c, -0.4, 0.3, -0.14, -0.06, 1, 0));
      face(c, 'happy', -0.14, 0.02, 0.92);
      sideFin(c, 0.11, 0.04, '#e8405a', '#ffc86a');
      [[-0.42, -0.29], [-0.18, -0.33], [0.1, -0.3]].forEach(([x, y], i) => { const q = CLOTH[i + 1]; dot(c, x, y, 0.027, 0.02, q); line(c, q, 0.011, x + 0.024, y, x + 0.024, y - 0.04, x + 0.024, y - 0.075); });
      [[-0.36, 1], [0.24, 2]].forEach(([x, k]) => { line(c, CLOTH[k], 0.012, x, -0.06, x + 0.01, 0.0 - 0.02, x, 0.02); });
    };
    // a flamingo of the high salt lakes, finned below
    A.tihonghac = (c, sp) => {
      const S = through([[-0.14, 0.1, 0.07], [0.0, 0.1, 0.13], [0.16, 0.1, 0.1], [0.32, 0.05, 0.05], [0.42, -0.02, 0.028]], 70);
      const e = S[69];
      [-0.5, 0.1, 0.7].forEach(a => leaf(c, e.x - 0.02, e.y, a - 0.4, 0.24, 0.05, sp.fin, sp.tip));
      dot(c, -0.12, 0.1, 0.085, 0.074, sp.body);
      flesh(c, S, sp);
      scales(c, S, sp.top, { t0: 0.5, t1: 0.98, rows: 5, a: 0.4, lit: 0.6 });
      const N = through([[-0.1, 0.1, 0.05], [-0.22, 0.06, 0.036], [-0.24, -0.06, 0.03], [-0.15, -0.16, 0.028], [-0.16, -0.27, 0.031], [-0.25, -0.29, 0.034]], 70);
      flesh(c, N, { top: sp.body, body: sp.body, belly: sp.belly });
      dot(c, -0.255, -0.28, 0.054, 0.046, sp.body);
      blob(c, '#fff0e0', -0.29, -0.31, -0.36, -0.27, -0.365, -0.22, -0.32, -0.225, -0.28, -0.25);
      blob(c, '#1c1420', -0.35, -0.26, -0.385, -0.22, -0.37, -0.155, -0.345, -0.19, -0.33, -0.225);
      dot(c, -0.265, -0.29, 0.015, 0.016, '#ffe48a'); dot(c, -0.267, -0.29, 0.008, 0.01, '#1a0c14');
      [-0.55, -0.25, 0.05, 0.35].forEach((a, i) => leaf(c, -0.04 + i * 0.01, 0.04 + i * 0.02, a, 0.32 - i * 0.02, 0.05, i % 2 ? sp.body : sp.fin, i < 2 ? '#2a1a28' : sp.tip));
    };
    // cloth of the Andes, swimming
    A.tivai = (c, sp) => {
      const S = spine(t => [-0.4 + 0.66 * t, Math.sin(t * 7 + 0.3) * 0.025, 0.16 * h.prof([[0, 0.3], [0.1, 0.8], [0.3, 1], [0.7, 0.8], [1, 0.4]], t)], 80);
      for (let i = 0; i < 7; i++) veil(c, 0.24, -0.06 + i * 0.02, -0.66 + i * 0.22, 0.3, 0.02, CLOTH[i % 6], { ph: i * 0.8, tip: CLOTH[(i + 1) % 6], a: 1, end: 0.7, lines: 0, amp: 0.1 });
      ridge(c, S, 0.2, 0.86, u => 0.08 * Math.min(1, u * 5 + 0.3), sp.fin, { rays: 14, tip: sp.tip, cut: 0.3, ta: 1 });
      flesh(c, S, sp);
      within(c, () => strip(c, S, -1, 1), () => { cloth(c, -0.22, 0.32, -0.2, 0.2, 7); c.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 30; i++) c.fillRect(-0.22 + i * 0.018, -0.2, 0.005, 0.4); });
      line(c, '#fff4d8', 0.02, -0.215, -0.17, -0.2, 0, -0.215, 0.17);
      shine(c, S, 0.5, 0.05, 0.9);
      face(c, 'happy', -0.3, 0.02, 0.62);
      fan(c, -0.1, 0.05, 0.9, 0.1, 0.14, sp.fin, { n: 5, tip: sp.tip, ta: 1, root: 0.03 });
    };
    // ---- epic
    // cuy: the guinea pig
    A.ticuy = (c, sp) => {
      heartTail(c, 0.3, 0.08, 1.1, '#ff9a5a', '#ffe0a8');
      const b = () => trace(c, [-0.43, 0.06, -0.36, -0.1, -0.2, -0.2, 0.06, -0.22, 0.28, -0.12, 0.34, 0.06, 0.26, 0.2, 0.0, 0.24, -0.26, 0.22, -0.4, 0.16]);
      for (let i = 0; i < 20; i++) { const a = -2.9 + i * 0.15; leaf(c, 0.02 + Math.cos(a) * 0.27, 0.02 + Math.sin(a) * 0.18, a * 0.6 - 0.5, 0.09, 0.02, i % 3 ? sp.top : sp.body, sp.body); }
      b(); c.fillStyle = sp.top; c.fill();
      put(c, 0, 0, 0, 0.98, () => { b(); c.fillStyle = grad(c, 0, -0.22, 0, 0.24, shade(sp.body, 1.15), sp.body); c.fill(); });
      within(c, b, () => {
        blob(c, '#fff8ec', -0.12, -0.3, 0.06, -0.3, 0.08, -0.05, 0.05, 0.3, -0.14, 0.3, -0.1, 0.05);
        blob(c, '#3a2430', 0.18, -0.3, 0.5, -0.2, 0.5, 0.3, 0.24, 0.3, 0.17, 0.05);
        blob(c, '#fff8ec', -0.5, 0.02, -0.38, -0.04, -0.33, -0.18, -0.29, -0.18, -0.3, 0.02, -0.26, 0.14, -0.34, 0.3, -0.5, 0.3);
        for (let i = 0; i < 30; i++) line(c, 'rgba(255,255,255,.2)', 0.006, -0.3 + ((i * 0.618) % 1) * 0.6, -0.18 + (i / 30) * 0.36, -0.27 + ((i * 0.618) % 1) * 0.6, -0.165 + (i / 30) * 0.36, -0.25 + ((i * 0.618) % 1) * 0.6, -0.14 + (i / 30) * 0.36);
      });
      [[-0.24, -0.17, 0.5]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => { dot(c, 0, 0, 0.07, 0.05, sp.top); dot(c, 0.004, 0.006, 0.05, 0.034, '#ff9aa0'); }));
      dot(c, -0.255, -0.04, 0.038, 0.042, '#1a1018'); dot(c, -0.268, -0.055, 0.014, 0.015, '#ffffff');
      dot(c, -0.415, 0.035, 0.022, 0.017, '#ff8a9a'); line(c, '#5a3440', 0.009, -0.41, 0.05, -0.395, 0.08, -0.36, 0.075);
      dot(c, -0.3, 0.075, 0.035, 0.02, 'rgba(255,110,130,.45)');
      [-0.02, 0.02, 0.055].forEach(d => line(c, 'rgba(255,255,255,.85)', 0.005, -0.38, 0.06, -0.45, 0.06 + d, -0.52, 0.05 + d * 2));
      sideFin(c, -0.13, 0.12, '#ff9a5a', '#ffe0a8', 1.3);
      bloom(c, -0.1, -0.235, 0.06, '#e8305a', '#ffd04a'); bloom(c, -0.01, -0.245, 0.045, '#ffc83a', '#e8501a');
    };
    // the grebe that lives only here and cannot fly
    A.tilele = (c, sp) => {
      const S = through([[-0.18, 0.12, 0.08], [-0.05, 0.12, 0.125], [0.14, 0.12, 0.115], [0.3, 0.06, 0.06], [0.4, -0.02, 0.03]], 80);
      const e = S[79];
      [-0.6, -0.1, 0.4].forEach(a => leaf(c, e.x - 0.02, e.y, a - 0.4, 0.2, 0.045, sp.top, sp.fin));
      dot(c, -0.165, 0.12, 0.09, 0.082, '#e87a3a');
      flesh(c, S, { ...sp, belly: '#fff4e0' });
      scales(c, S, sp.top, { t0: 0.55, t1: 0.98, rows: 5, a: 0.5, lit: 0.5 });
      const N = through([[-0.12, 0.1, 0.075], [-0.21, 0.0, 0.052], [-0.22, -0.11, 0.048], [-0.25, -0.19, 0.056]], 50);
      flesh(c, N, { top: '#b84a24', body: '#e87a3a', belly: '#fff8ec' });
      for (let i = 0; i < 6; i++) leaf(c, -0.2 + i * 0.008, -0.25 + i * 0.012, -1.5 + i * 0.3, 0.13 - i * 0.008, 0.022, '#2a1a24', '#8a4a34');
      dot(c, -0.265, -0.2, 0.075, 0.066, '#2a1a24');
      blob(c, '#ffffff', -0.31, -0.165, -0.24, -0.185, -0.19, -0.14, -0.23, -0.11, -0.3, -0.125);
      blob(c, grad(c, -0.5, 0, -0.32, 0, '#ffe08a', '#f0a02a'), -0.32, -0.225, -0.42, -0.2, -0.515, -0.175, -0.42, -0.17, -0.32, -0.17);
      dot(c, -0.29, -0.21, 0.02, 0.021, '#ffd83a'); dot(c, -0.292, -0.21, 0.011, 0.012, '#1a0c10'); dot(c, -0.297, -0.216, 0.005, 0.005, '#ffffff');
      [-0.2, 0.05, 0.3].forEach((a, i) => leaf(c, -0.05 + i * 0.015, 0.06 + i * 0.026, a, 0.27 - i * 0.025, 0.045, i % 2 ? sp.body : sp.top, sp.fin));
      FX.bubbles(c);
    };
    // the umanto, not seen since the thirties
    A.tiumanto = (c, sp) => {
      lamp(c, 0, 0, 0.45, sp.aura);
      real(c, sp, { p: [[0, 0.3], [0.05, 0.42], [0.16, 0.6], [0.32, 0.95], [0.46, 1], [0.68, 0.72], [0.88, 0.38], [1, 0.32]], h: 0.125, x: [-0.46, 0.28], tail: ['round', 0.17, 0.13], dor: [[0.52, 0.76, 0.12, 0.6, 11]], anal: [[0.6, 0.8, 0.1, 0.6, 9]], pec: [0.31, -0.15, 0.15], eye: [0.16, 0.5, 0.025, '#ffe48a'], sa: 0.5, sc: '#8ac8f8', rows: 8, mouth: [0.07, -0.03],
        marks: M => { for (let i = 0; i < 26; i++) dot(M.c, ...M.T(0.34 + ((i * 0.618) % 1) * 0.62, 0.8 - (i / 26) * 1.2), 0.011, 0.01, 'rgba(210,244,255,.8)'); } });
      sparks(c, [[-0.46, -0.22, 0.036], [0.3, -0.26, 0.034], [0.1, 0.26, 0.03]], sp.aura);
    };
    // the devil mask of the Diablada
    A.timatna = (c, sp) => {
      for (let i = 0; i < 7; i++) veil(c, 0.14, -0.12 + i * 0.04, -0.72 + i * 0.24, 0.38, 0.032, CLOTH[i % 6], { ph: i, tip: '#fff0a0', a: 1, end: 0.7, lines: 1, amp: 0.09 });
      const horn = (x, y, d) => { blob(c, grad(c, 0, -0.38, 0, -0.1, '#fff0a0', '#2ab87a'), x - 0.05, y, x + d * 0.09, y - 0.09, x + d * 0.09, y - 0.2, x + d * 0.03, y - 0.255, x + d * 0.17, y - 0.17, x + d * 0.17, y - 0.04, x + 0.05, y + 0.01); [0.05, 0.1, 0.15].forEach(k => line(c, '#e8305a', 0.012, x + d * (0.05 + k * 0.35), y - k, x + d * 0.115, y - k + 0.012, x + d * (0.17), y - k + 0.02)); };
      horn(-0.21, -0.13, -1); horn(0.1, -0.13, 1);
      const b = () => trace(c, [-0.34, -0.1, -0.2, -0.2, -0.05, -0.215, 0.1, -0.2, 0.22, -0.1, 0.2, 0.1, 0.09, 0.24, -0.05, 0.3, -0.2, 0.24, -0.32, 0.1]);
      b(); c.fillStyle = shade(sp.top, 0.7); c.fill();
      put(c, -0.002, 0.002, 0, 0.965, () => { b(); c.fillStyle = rad(c, -0.1, -0.05, 0.4, sp.belly, sp.body, sp.top); c.fill(); });
      [-0.195, 0.075].forEach((x, i) => { dot(c, x, -0.03, 0.098, 0.094, '#ffc83a'); dot(c, x, -0.03, 0.08, 0.077, '#fffdf0'); dot(c, x, -0.03, 0.056, 0.055, '#2a8ae8'); dot(c, x, -0.028, 0.028, 0.032, '#100c1c'); dot(c, x - 0.02, -0.055, 0.015, 0.016, '#ffffff'); blob(c, '#2ab87a', x - 0.1, -0.13 + i * 0.0, x, -0.17, x + 0.1, -0.13, x, -0.125); });
      dot(c, -0.06, 0.065, 0.05, 0.04, sp.top); [-0.08, -0.04].forEach(x => dot(c, x, 0.075, 0.012, 0.01, '#3a0810'));
      blob(c, '#4a0814', -0.24, 0.12, -0.06, 0.135, 0.13, 0.12, 0.06, 0.22, -0.06, 0.245, -0.18, 0.21);
      for (let i = 0; i < 8; i++) P(c, '#ffffff', -0.215 + i * 0.041, 0.125, -0.177 + i * 0.041, 0.127, -0.196 + i * 0.041, 0.158);
      P(c, '#ffffff', -0.19, 0.215, -0.15, 0.225, -0.18, 0.145); P(c, '#ffffff', 0.03, 0.225, 0.07, 0.212, 0.06, 0.145);
      // a small snake on the brow, gems
      line(c, '#1f8a5a', 0.034, -0.16, -0.19, -0.06, -0.27, 0.04, -0.19); line(c, '#8af0a8', 0.012, -0.16, -0.19, -0.06, -0.27, 0.04, -0.19);
      dot(c, -0.06, -0.235, 0.034, 0.03, '#2ab87a'); [-0.072, -0.048].forEach(x => dot(c, x, -0.24, 0.007, 0.008, '#ffe04a'));
      [[-0.3, 0.05], [0.18, 0.05], [-0.06, 0.275]].forEach(([x, y]) => gem(c, x, y, 0.02, '#4ae0f0'));
    };
    // cantuta, the bell flower of Peru and Bolivia
    A.ticantuta = (c, sp) => {
      const bell = (x, y, a, s) => put(c, x, y, a, s, () => {
        blob(c, grad(c, 0, 0, 0.3, 0, '#ffd83a', '#ff8a2a', '#e8203a'), 0, -0.022, 0.12, -0.034, 0.22, -0.05, 0.31, -0.115, 0.285, -0.045, 0.34, 0.0, 0.285, 0.045, 0.31, 0.115, 0.22, 0.05, 0.12, 0.034, 0, 0.022);
        line(c, 'rgba(255,255,255,.45)', 0.009, 0.04, -0.008, 0.13, -0.014, 0.23, -0.02);
        [-0.03, 0, 0.03].forEach(d => { line(c, '#ffe88a', 0.007, 0.28, d * 0.5, 0.34, d, 0.38, d * 1.4); dot(c, 0.38, d * 1.4, 0.011, 0.011, '#ffe04a'); });
      });
      bell(0.12, 0, -0.75, 0.9); bell(0.12, 0.02, 0.75, 0.9); bell(0.14, 0.01, 0, 1.08);
      [[0.14, -0.04, -0.4], [0.14, 0.05, 0.4]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.2, 0.04, '#2a8a4a', '#a8e87a'));
      real(c, sp, { p: 'oval', h: 0.135, x: [-0.43, 0.17], dor: [[0.28, 0.88, 0.1, 0.8, 11]], anal: [[0.46, 0.88, 0.09, 0.8, 9]], pel: [0.34, 0.13], pec: [0.28, -0.1, 0.11], eye: [0.14, 0.26, 0.026, '#ffe48a'], sa: 0.5, sc: '#c81a34', rows: 6 });
      sparks(c, [[-0.42, -0.23, 0.034], [0.5, -0.26, 0.03]], sp.aura);
    };

    // ---- legends
    // the golden fish of the Inca
    A.tivanginca = (c, sp) => {
      lamp(c, 0, 0, 0.6, '#ffd04a');
      const S = real(c, sp, { p: 'disc', h: 0.195, x: [-0.4, 0.24], tail: ['cut', 0.24, 0.21], dor: [[0.18, 0.92, 0.11, 0.6, 15]], anal: [[0.46, 0.92, 0.1, 0.6, 11]], pel: [0.34, 0.15], pec: [0.3, -0.15, 0.13], eye: [0.14, 0.32, 0.03, '#4af0e0'], sc: 0,
        marks(M) {
          // stepped crosses and frets, beaten into the gold
          M.bar(0.27, 0.008, '#a8640a'); M.bar(0.3, 0.008, '#fff4b0'); M.bar(0.8, 0.008, '#a8640a'); M.bar(0.83, 0.008, '#fff4b0');
          const [x, y] = M.T(0.55, 0);
          const X = (r, q) => P(M.c, q, x - r, y - r * 0.33, x - r * 0.66, y - r * 0.33, x - r * 0.66, y - r * 0.66, x - r * 0.33, y - r * 0.66, x - r * 0.33, y - r, x + r * 0.33, y - r, x + r * 0.33, y - r * 0.66, x + r * 0.66, y - r * 0.66, x + r * 0.66, y - r * 0.33, x + r, y - r * 0.33, x + r, y + r * 0.33, x + r * 0.66, y + r * 0.33, x + r * 0.66, y + r * 0.66, x + r * 0.33, y + r * 0.66, x + r * 0.33, y + r, x - r * 0.33, y + r, x - r * 0.33, y + r * 0.66, x - r * 0.66, y + r * 0.66, x - r * 0.66, y + r * 0.33, x - r, y + r * 0.33);
          X(0.125, '#a8640a'); X(0.108, '#ffe88a'); X(0.075, '#e0304a'); X(0.05, '#ffd84a');
          gem(M.c, x, y, 0.024, '#2ae0c0');
          [[0.34, 0.75], [0.34, -0.75], [0.74, 0.7], [0.74, -0.7]].forEach(([t, k]) => gem(M.c, ...M.T(t, k), 0.017, '#2ae0c0'));
        } });
      // a crown of the sun
      const [cx, cy] = off(at(S, 0.2), 1);
      for (let i = 0; i < 7; i++) { const a = -2.5 + i * 0.27; P(c, i % 2 ? '#ffe88a' : '#f0a82a', cx + Math.cos(a - 0.14) * 0.05, cy + 0.02 + Math.sin(a - 0.14) * 0.05, cx + Math.cos(a) * (i % 2 ? 0.17 : 0.14), cy + 0.02 + Math.sin(a) * (i % 2 ? 0.17 : 0.14), cx + Math.cos(a + 0.14) * 0.05, cy + 0.02 + Math.sin(a + 0.14) * 0.05); }
      dot(c, cx, cy + 0.02, 0.054, 0.05, '#e8901a'); gem(c, cx, cy + 0.015, 0.026, '#ff4a5a');
      sparks(c, [[-0.52, -0.2, 0.042], [0.5, -0.26, 0.04], [0.54, 0.24, 0.036], [-0.4, 0.26, 0.034]], sp.aura);
    };
    // the condor of the Andes, a fish below the wings
    A.ticondor = (c, sp) => {
      lamp(c, 0, -0.05, 0.56, '#a8c8ff');
      const wing = (x, y, r, n, q) => { for (let i = n - 1; i >= 0; i--) leaf(c, x + i * 0.02, y + i * 0.006, -2.15 + i * 0.21 + r, 0.4 - Math.abs(i - 2) * 0.022, 0.042, q, i < 6 ? '#e8f0ff' : sp.fin); };
      wing(0.05, -0.02, 0.35, 8, shade(sp.top, 0.9));
      const S = through([[-0.33, -0.08, 0.045], [-0.22, 0.0, 0.085], [-0.12, 0.07, 0.115], [0.06, 0.12, 0.125], [0.26, 0.1, 0.075], [0.42, 0.02, 0.034]], 90);
      const e = S[89];
      [-0.75, -0.25, 0.25, 0.75].forEach(a => leaf(c, e.x - 0.02, e.y, a - 0.35, 0.25, 0.055, sp.top, sp.tip));
      flesh(c, S, sp);
      scales(c, S, '#8aa8e0', { t0: 0.45, t1: 0.98, rows: 6, a: 0.7, lit: 0.7 });
      shine(c, S, 0.4, 0.1, 0.9);
      wing(-0.06, 0.0, 0.0, 9, sp.body);
      line(c, '#c86a64', 0.075, -0.33, -0.09, -0.3, -0.05, -0.25, -0.01);
      // white ruff, bare head, comb, hooked bill
      for (let i = 0; i < 10; i++) dot(c, -0.275 + i * 0.017, 0.0 - i * 0.0135 + (i % 2) * 0.014, 0.034, 0.03, i % 2 ? '#ffffff' : '#e0e8f8');
      dot(c, -0.33, -0.1, 0.08, 0.07, '#8a3a40'); dot(c, -0.335, -0.105, 0.072, 0.062, '#c86a64');
      blob(c, '#8a2a34', -0.4, -0.14, -0.39, -0.2, -0.33, -0.21, -0.29, -0.165, -0.34, -0.15);
      blob(c, grad(c, -0.5, 0, -0.38, 0, '#fff4d8', '#d8b88a'), -0.39, -0.14, -0.46, -0.135, -0.51, -0.09, -0.5, -0.045, -0.475, -0.08, -0.4, -0.075);
      dot(c, -0.35, -0.115, 0.022, 0.022, '#ffe04a'); dot(c, -0.352, -0.114, 0.012, 0.014, '#1a0810'); dot(c, -0.357, -0.121, 0.005, 0.005, '#ffffff');
      sparks(c, [[-0.52, 0.22, 0.036], [0.56, 0.24, 0.036], [0.58, -0.2, 0.034]], sp.aura);
    };
    // Titi Karka, the rock puma that gave the lake its name
    A.tipuma = (c, sp) => {
      lamp(c, 0, 0, 0.56, '#5ae0e8');
      const S = through([[-0.22, 0.04, 0.11], [-0.08, 0.09, 0.135], [0.12, 0.11, 0.115], [0.3, 0.05, 0.065], [0.42, -0.06, 0.034]], 90);
      const e = S[89];
      const Q = ['#3ad0d8', '#c8fff8'];
      fan(c, e.x, e.y, -1.6, 0.4, 0.24, Q[0], { n: 7, tip: Q[1], ta: 1, notch: 0.3, root: 0.04 });
      ridge(c, S, 0.15, 0.95, u => 0.1 * Math.min(1, u * 5 + 0.3) * (1 - u * 0.4), Q[0], { rays: 14, tip: Q[1], cut: 0.24, lean: 0.8, ta: 1 });
      fan(c, -0.1, 0.17, 1.5, 0.5, 0.2, '#28a8b8', { n: 5, tip: Q[1], ta: 1, notch: 0.25, root: 0.05 });
      dot(c, -0.23, 0.05, 0.12, 0.108, sp.body);
      flesh(c, S, sp);
      scales(c, S, '#3ad0d8', { t0: 0.5, t1: 0.98, rows: 6, a: 0.85, lit: 0.8, fill: '#5ae0e0' });
      for (let i = 0; i < 5; i++) vein(c, '#2ad0e0', '#eaffff', 0.007, ...off(at(S, 0.3 + i * 0.08), 0.85), ...off(at(S, 0.34 + i * 0.08), 0.35), ...off(at(S, 0.31 + i * 0.08), 0.0));
      shine(c, S, 0.4, 0.1, 0.9);
      // the head
      [[-0.37, -0.2], [-0.2, -0.22]].forEach(([x, y]) => { dot(c, x, y, 0.055, 0.058, sp.top); dot(c, x, y + 0.008, 0.034, 0.038, '#ff9a8a'); });
      blob(c, rad(c, -0.32, -0.12, 0.26, shade(sp.body, 1.25), sp.body, sp.top), -0.45, -0.02, -0.42, -0.17, -0.28, -0.22, -0.14, -0.17, -0.12, -0.02, -0.18, 0.08, -0.31, 0.12, -0.42, 0.08);
      dot(c, -0.35, 0.045, 0.095, 0.062, sp.belly); dot(c, -0.35, 0.08, 0.055, 0.036, '#ffffff');
      blob(c, '#8a3a3a', -0.385, -0.005, -0.315, -0.005, -0.35, 0.035);
      line(c, '#5a2a28', 0.01, -0.35, 0.03, -0.35, 0.055, -0.4, 0.068); line(c, '#5a2a28', 0.01, -0.35, 0.03, -0.35, 0.055, -0.3, 0.068);
      [[-0.4, 0.034], [-0.27, 0.04]].forEach(([x, r]) => { dot(c, x, -0.06, r * 1.15, r, '#3a1a18'); dot(c, x, -0.06, r, r * 0.85, '#4af0e0'); dot(c, x, -0.06, r * 0.32, r * 0.76, '#0c1420'); dot(c, x - 0.01, -0.073, 0.009, 0.009, '#ffffff'); line(c, '#5a2a18', 0.013, x - r * 1.1, -0.075, x, -0.105, x + r * 1.2, -0.085); });
      [-0.02, 0.01, 0.04].forEach(d => { line(c, 'rgba(255,255,255,.9)', 0.005, -0.4, 0.05, -0.47, 0.045 + d, -0.55, 0.03 + d * 2); line(c, 'rgba(255,255,255,.9)', 0.005, -0.3, 0.05, -0.23, 0.05 + d, -0.16, 0.05 + d * 2); });
      star(c, -0.31, -0.155, 0.035, '#5af0f0');
      fan(c, -0.16, 0.12, 1.35, 0.35, 0.2, Q[0], { n: 6, tip: Q[1], ta: 1, notch: 0.25, root: 0.05 });
      sparks(c, [[-0.52, -0.24, 0.038], [0.12, -0.28, 0.034], [0.56, 0.18, 0.036]], sp.aura);
    };
    // Inti: the sun's own ray
    A.tiinti = (c, sp) => {
      lamp(c, 0, 0, 0.62, '#ffd04a');
      veil(c, 0.24, 0, 0.06, 0.5, 0.026, '#ff8a2a', { ph: 1, tip: '#fff0a0', a: 1, end: 0.8, lines: 0, amp: 0.1 });
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * TAU;
        const k = 1 + 0.16 * Math.abs(Math.sin(a));
        if (i % 2) { const l = 0.345 * k; P(c, '#ffb02a', -0.02 + Math.cos(a - 0.09) * 0.2, Math.sin(a - 0.09) * 0.2, -0.02 + Math.cos(a) * l, Math.sin(a) * l * 0.93, -0.02 + Math.cos(a + 0.09) * 0.2, Math.sin(a + 0.09) * 0.2); }
        else put(c, -0.02 + Math.cos(a) * 0.19, Math.sin(a) * 0.19, a, 1, () => { line(c, '#ff6a2a', 0.032, 0, 0, 0.05, 0.03, 0.09, 0); line(c, '#ff6a2a', 0.024, 0.08, 0.005, 0.12, -0.026, 0.155 * k, 0.005); line(c, '#ffd86a', 0.01, 0, 0, 0.05, 0.03, 0.09, 0); });
      }
      dot(c, -0.02, 0, 0.24, 0.24, '#c86a0a'); dot(c, -0.022, -0.004, 0.228, 0.228, rad(c, -0.1, -0.1, 0.36, '#fffbd0', '#ffdc4a', '#f0a01a'));
      c.strokeStyle = '#c86a0a'; c.lineWidth = 0.011; c.beginPath(); c.arc(-0.02, 0, 0.19, 0, TAU); c.stroke();
      for (let i = 0; i < 20; i++) dot(c, -0.02 + Math.cos(i * 0.314) * 0.21, Math.sin(i * 0.314) * 0.21, 0.01, 0.01, i % 2 ? '#e83a4a' : '#2ad0b8');
      // the calm gold face of a mask
      line(c, '#b85a0a', 0.018, -0.13, -0.075, -0.085, -0.1, -0.035, -0.07, -0.02, 0.02, -0.02, 0.03); line(c, '#b85a0a', 0.018, 0.09, -0.075, 0.045, -0.1, -0.005, -0.07);
      [-0.085, 0.045].forEach(x => { dot(c, x, -0.035, 0.036, 0.024, '#fffdf0'); dot(c, x, -0.033, 0.02, 0.022, '#1f8a9a'); dot(c, x, -0.033, 0.01, 0.013, '#0c1420'); line(c, '#8a3a0a', 0.01, x - 0.042, -0.035, x, -0.066, x + 0.042, -0.035); dot(c, x, 0.03, 0.03, 0.02, 'rgba(255,90,60,.5)'); });
      blob(c, '#ffc02a', -0.035, -0.01, -0.005, -0.01, 0.012, 0.04, -0.02, 0.05, -0.052, 0.04);
      blob(c, '#c8302a', -0.075, 0.085, -0.02, 0.076, 0.035, 0.085, -0.02, 0.118);
      sparks(c, [[-0.52, -0.24, 0.04], [0.42, -0.26, 0.04], [-0.5, 0.25, 0.034], [0.5, 0.26, 0.034]], sp.aura);
    };

    // ---- the monster: Amaru, winged serpent of two worlds
    A.tiamaru = (c, sp) => {
      lamp(c, 0, 0, 0.7, '#3ae0a8');
      const S = through([[-0.4, -0.06, 0.07], [-0.3, 0.0, 0.09], [-0.15, 0.06, 0.105], [0.02, 0.18, 0.108], [0.2, 0.12, 0.092], [0.28, -0.03, 0.074], [0.39, -0.12, 0.054], [0.51, -0.05, 0.036], [0.57, 0.07, 0.02]], 150);
      const e = S[149];
      const wing = (x, y, r, dim) => { for (let i = 8; i >= 0; i--) { const q = [['#e8305a', '#ffb03a'], ['#ff7a2a', '#ffe88a'], ['#2ab87a', '#c8ff9a'], ['#2a7ae8', '#a8f0ff']][i % 4]; leaf(c, x + i * 0.017, y + i * 0.01, -2.0 + i * 0.2 + r, 0.36 - Math.abs(i - 3) * 0.018, 0.04, dim ? shade(q[0], 0.62) : q[0], dim ? shade(q[1], 0.7) : q[1]); } for (let i = 0; i < 6; i++) leaf(c, x + i * 0.02, y + i * 0.012, -1.85 + i * 0.24 + r, 0.17, 0.032, dim ? '#8a6a1a' : '#ffd84a', dim ? '#a8904a' : '#fff4b0'); };
      wing(0.07, 0.03, 0.42, 1);
      [-0.9, -0.45, 0, 0.45, 0.9].forEach((a, i) => leaf(c, e.x, e.y, Math.atan2(e.ty, e.tx) + a, 0.155, 0.034, CLOTH[i], '#fff0a0'));
      ridge(c, S, 0.14, 0.97, u => 0.07 * (1 - u * 0.45), '#e8305a', { rays: 34, tip: '#ffd84a', cut: 0.35, lean: 0.9, ta: 1 });
      flesh(c, S, sp);
      within(c, () => strip(c, S, -1, 1), () => {
        for (let i = 0; i < 22; i++) { const t = 0.1 + i * 0.041; const [x, y] = off(at(S, t), 0.3); const r = 0.04 - i * 0.0009; P(c, i % 2 ? '#ffd84a' : '#e8305a', x - r, y, x, y - r, x + r, y, x, y + r); P(c, '#103a4a', x - r * 0.45, y, x, y - r * 0.45, x + r * 0.45, y, x, y + r * 0.45); }
        for (let i = 0; i < 44; i++) line(c, rgba(sp.top, 0.45), 0.007, ...off(at(S, 0.1 + i * 0.02), -0.35), ...off(at(S, 0.104 + i * 0.02), -0.7), ...off(at(S, 0.1 + i * 0.02), -1));
      });
      shine(c, S, 0.5, 0.05, 0.95);
      wing(-0.03, 0.07, 0.0, 0);
      // the head: round and kind, a crown of feathers
      for (let i = 0; i < 9; i++) leaf(c, -0.44 + i * 0.022, -0.2 + Math.abs(i - 4) * 0.006, -2.35 + i * 0.2, 0.2, 0.034, CLOTH[i % 6], '#fff0a0');
      snakeHead(c, -0.42, -0.1, 0.17, sp, { iris: '#1f8a6a' });
      line(c, '#ffd84a', 0.02, -0.57, -0.17, -0.42, -0.235, -0.27, -0.17);
      gem(c, -0.44, -0.205, 0.024, '#ff5a7a');
      sparks(c, [[-0.5, 0.24, 0.034], [0.42, 0.27, 0.036], [0.62, -0.26, 0.034]], sp.aura);
    };
    return A;
  };

  const f = W.brush.row('titicaca');
  const fish = [
    f('tiispi', 1, ['Ispi', 'Cá Ispi'], [0.01, 0.08], ['#6a8ab0', '#d0e4f4', '#ffffff', '#a8c4dc', '#e8f4ff']),
    f('ticarachi', 1, ['Yellow Carachi', 'Cá Carachi Vàng'], [0.03, 0.2], ['#a87a10', '#f0c83a', '#fff4b0', '#d8a02a', '#ffe88a']),
    f('tinegro', 1, ['Black Carachi', 'Cá Carachi Đen'], [0.03, 0.25], ['#24222e', '#5a5868', '#c8b890', '#3a3844', '#8a8898']),
    f('tipejerrey', 1, ['Lake Pejerrey', 'Cá Pejerrey'], [0.2, 2.5], ['#5a8a8a', '#c0e0d8', '#ffffff', '#a0c4c0', '#e8fff8']),
    f('timauri', 1, ['Mauri Catfish', 'Cá Trê Mauri'], [0.05, 0.4], ['#6a4a2a', '#b08a5a', '#f0dcb0', '#a87a48', '#e8c890']),
    f('tiboga', 1, ['Boga', 'Cá Boga'], [0.1, 0.9], ['#4a6a7a', '#a8c4cc', '#fff8e8', '#e8804a', '#ffc89a']),
    f('tisuche', 2, ['Suche Catfish', 'Cá Trê Suche'], [0.3, 3], ['#4a5228', '#8a9450', '#f0e8b0', '#6a7438', '#c8d088']),
    f('tikhoaitay', 2, ['Andean Potato Fish', 'Cá Khoai Tây Andes'], [0.2, 1.8], ['#a8743a', '#e0b06a', '#fff0c8', '#5aa84a', '#d0f08a']),
    f('tingotim', 2, ['Purple Corn Fish', 'Cá Ngô Tím'], [0.2, 1.6], ['#4a1a6a', '#8a4ab8', '#e0b8f8', '#6ab83a', '#d8f08a']),
    f('tithuyensay', 2, ['Reed Boat Fish', 'Cá Thuyền Sậy'], [0.6, 5], ['#a87a2a', '#e0b858', '#fff0b0', '#3ab8a8', '#c8fff0']),
    f('timulen', 2, ['Chullo Hat Fish', 'Cá Đội Mũ Len'], [0.3, 2], ['#4a7ab0', '#8ac0ec', '#f0faff', '#e8405a', '#ffc0a0']),
    f('tiech', 3, ['Titicaca Water Frog', 'Ếch Khổng Lồ Titicaca'], [0.4, 3], ['#4a5a2a', '#8a9a4a', '#e8e8a0', '#5a6a30', '#c0cc78']),
    f('tillama', 3, ['Llama Fish', 'Cá Lạc Đà Llama'], [0.8, 7], ['#d8c0a0', '#fff4e0', '#fffaf0', '#e8405a', '#ffd06a']),
    f('tisao', 3, ['Pan Flute Fish', 'Cá Sáo Zampoña'], [0.4, 3], ['#a8702a', '#e8b85a', '#fff0b8', '#e8405a', '#ffc86a']),
    f('tihonghac', 3, ['Andean Flamingo Fish', 'Cá Hồng Hạc Andes'], [0.6, 4], ['#e85a7a', '#ff9ab0', '#ffe8ec', '#ff6a8a', '#ffc8d4'], {}, { ph: ['day', 'dawn', 'dusk'] }),
    f('tivai', 3, ['Woven Cloth Fish', 'Cá Vải Thổ Cẩm'], [0.3, 2.5], ['#c8284a', '#ff6a5a', '#ffd8b0', '#3a7ae8', '#a8e0ff']),
    f('ticuy', 4, ['Cuy Fish', 'Cá Chuột Lang Cuy'], [0.8, 6], ['#a85a24', '#e8944a', '#fff0dc', '#ff9a5a', '#ffe0a8'], { aura: '#ffd8a8' }),
    f('tilele', 4, ['Titicaca Grebe', 'Chim Lặn Titicaca'], [0.5, 3], ['#3a2a34', '#6a5058', '#fff4e0', '#8a6a68', '#d8c0b0'], { aura: '#ffc8a0' }, { ph: ['day', 'dawn', 'dusk'] }),
    f('tiumanto', 4, ['Umanto, the Lost Fish', 'Cá Umanto Thất Lạc'], [0.3, 2], ['#1a4a8a', '#3a8ad0', '#d0f0ff', '#2a6ab8', '#a8e0ff'], { aura: '#a8e8ff' }, { ph: ['night', 'dawn'], or: { wx: ['fog', 'rain', 'snow'] } }),
    f('timatna', 4, ['Diablada Mask Fish', 'Cá Mặt Nạ Diablada'], [2, 12], ['#a80c24', '#f0304a', '#ff9a7a', '#ffc83a', '#fff0a0'], { aura: '#ffc84a' }),
    f('ticantuta', 4, ['Cantuta Flower Fish', 'Cá Hoa Cantuta'], [0.4, 4], ['#c81a34', '#ff5a4a', '#ffe08a', '#ff8a2a', '#ffe88a'], { aura: '#ffb87a' }, { ph: ['day', 'dawn'], or: { wx: ['clear', 'rainbow'] } }),
    f('tivanginca', 5, ['Golden Fish of the Inca', 'Cá Vàng Inca'], [20, 90], ['#b8740a', '#ffc82a', '#fff4a8', '#f0a01a', '#fff0a0'], { aura: '#ffe06a' }, { ph: ['dusk', 'dawn'], or: { wx: ['rainbow'] } }),
    f('ticondor', 5, ['Condor of the Andes', 'Cá Thần Ưng Condor'], [12, 60], ['#14182a', '#2c3450', '#8a9ac8', '#4a5a88', '#e8f0ff'], { aura: '#c8dcff' }, { ph: ['day', 'dawn'], or: { wx: ['wind'] } }),
    f('tipuma', 5, ['Rock Puma of Titicaca', 'Cá Báo Đá Titicaca'], [60, 180], ['#8a5024', '#d89048', '#fff0d0', '#3ad0d8', '#c8fff8'], { aura: '#8af0f0' }, { ph: ['night', 'dusk'], or: { wx: ['storm'] } }),
    f('tiinti', 5, ['Inti, Ray of the Sun', 'Đuối Thần Mặt Trời Inti'], [80, 300], ['#d87a0a', '#ffd03a', '#fff8c0', '#ff8a2a', '#fff0a0'], { aura: '#ffe88a' }, { ph: ['day', 'dawn'], wx: ['clear', 'rainbow', 'wind'] }),
    { ...f('tiamaru', 6, ['Amaru, the Winged Serpent', 'Rắn Thần Có Cánh Amaru'], [4000, 15000], ['#0c5a50', '#1fa888', '#c8f8a8', '#e8305a', '#ffd84a'], { sz: 2.6, aura: '#5af0b8' }), sk: 'whirl' },
  ];
  W.add({
    maps: {
      titicaca: {
        icon: '🛶', n: ['Lake Titicaca', 'Hồ Titicaca'], d: ['Reed islands float on the lake nearest to the sky', 'Những đảo sậy nổi trên mặt hồ gần trời nhất'],
        wx: [['clear', 38], ['wind', 14], ['rain', 12], ['fog', 9], ['rainbow', 8], ['storm', 7], ['snow', 7], ['meteor', 5]],
        feat: ['🛶', 'Child of the Sun Lake', 'Con Của Hồ Mặt Trời'], track: 'boss-rong',
        water: { night: ['#2e4e94', '#162e6c', '#0c1c4c', '#060e2c'], dawn: ['#ffccb0', '#a8a8d0', '#4a70b4', '#1e3c78'], day: ['#9ad8f8', '#3a96dc', '#1a62b4', '#0e3a80'], dusk: ['#ffa86e', '#c86a80', '#4e4494', '#1c1e58'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.tivanginca': 'Gleams on Titicaca at dawn and dusk, or under a rainbow', 'perk.ticondor': 'Soars in at dawn, by day, or on the wind', 'perk.tipuma': 'Prowls at dusk, at night and in storms', 'perk.tiinti': 'Shines on fair or windy mornings and days' },
      vi: { 'perk.tivanginca': 'Lấp lánh trên hồ Titicaca lúc bình minh, hoàng hôn hoặc khi có cầu vồng', 'perk.ticondor': 'Sà xuống vào bình minh, ban ngày hoặc khi trời nổi gió', 'perk.tipuma': 'Rình mồi lúc hoàng hôn, ban đêm và khi có bão', 'perk.tiinti': 'Tỏa sáng vào bình minh và ban ngày khi trời đẹp hoặc có gió' },
    },
    art,
    swim: { tiinti: ['bob', 0.03], ticondor: ['body', 0.026, 0.55, 0.8], tipuma: ['body', 0.028, 0.5, 0.8], tiamaru: ['body', 0.034, 0.7, 0.9], timatna: ['bob', 0.03], timulen: ['bob', 0.03], tikhoaitay: ['bob', 0.03], tithuyensay: ['bob', 0.03], tisao: ['bob', 0.03], tillama: ['bob', 0.03], ticuy: ['bob', 0.03], tiech: ['bob', 0.03] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

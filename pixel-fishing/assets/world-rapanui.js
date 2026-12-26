// Pixel Fishing map pack: Rapa Nui, Easter Island (map 'rapanui', fish ra…). Tools: world-brush.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush) require('./world-brush.js');
  const TAU = Math.PI * 2;
  const { mix, AMB, poly, blob } = W.brush.scene;

  // ================================================================ the scene
  // one moai, (x, y) = the middle of its foot, h tall, d = 1 looks right; hat = a red topknot
  function moai(c, E, x, y, h, d, hat, far) {
    const K = E.h;
    const a = q => (far ? mix(AMB[E.ph](q), AMB[E.ph]('#b8c8d8'), 0.4) : AMB[E.ph](q));
    c.save();
    c.translate(x, y);
    c.scale(h * d, h);
    const g = c.createLinearGradient(-0.22, 0, 0.24, 0);
    [[0, '#5a5650'], [0.5, '#98928a'], [1, '#c8c0b0']].forEach(([o, q]) => g.addColorStop(o, a(q)));
    // torso
    blob(c, g, -0.22, 0.02, -0.24, -0.3, -0.17, -0.42, 0.13, -0.42, 0.21, -0.28, 0.19, 0.02);
    // long head: heavy brow, straight nose, set mouth, jutting chin
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(-0.15, -0.38);
    c.quadraticCurveTo(-0.2, -0.7, -0.15, -0.97);
    c.quadraticCurveTo(0.02, -1.02, 0.14, -0.96);
    c.lineTo(0.17, -0.84);
    c.lineTo(0.12, -0.79);
    c.quadraticCurveTo(0.17, -0.68, 0.24, -0.6);
    c.lineTo(0.15, -0.575);
    c.lineTo(0.195, -0.53);
    c.lineTo(0.165, -0.5);
    c.lineTo(0.2, -0.465);
    c.quadraticCurveTo(0.22, -0.4, 0.13, -0.38);
    c.closePath();
    c.fill();
    c.fillStyle = K.rgba(a('#2a2830'), 0.62);
    c.beginPath();
    c.ellipse(0.075, -0.775, 0.06, 0.036, 0.1, 0, TAU);
    c.fill();
    c.fillRect(0.06, -0.522, 0.12, 0.016);
    // the long ear, an arm along the belly
    c.strokeStyle = K.rgba(a('#3a3638'), 0.6);
    c.lineWidth = 0.02;
    c.strokeRect(-0.1, -0.76, 0.05, 0.25);
    c.beginPath();
    c.moveTo(-0.1, -0.32);
    c.quadraticCurveTo(-0.1, -0.1, 0.13, -0.08);
    c.stroke();
    if (hat) {
      c.fillStyle = a('#b8503a');
      c.beginPath();
      c.ellipse(-0.01, -1.03, 0.2, 0.09, 0, 0, TAU);
      c.fill();
      c.fillStyle = a('#d86a4a');
      c.fillRect(-0.12, -1.18, 0.22, 0.1);
      c.beginPath();
      c.ellipse(-0.01, -1.18, 0.11, 0.035, 0, 0, TAU);
      c.fill();
    }
    c.restore();
  }
  function far(c, E) {
    const { W: w, HZ, ph, h: K } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    // soft old volcanoes under grass, and the bird islets
    [['#a8c0b0', 46, 0.62, 230], ['#88b088', 33, 0.9, 200], ['#9ab898', 26, 0.42, 170]].forEach(([q, hh, u, wd]) => {
      c.fillStyle = K.lin(c, HZ - hh * s, HZ, [[0, a(q)], [1, a(mix(q, '#e8f0d0', 0.35))]]);
      c.beginPath();
      c.moveTo(w * u - wd * s, HZ + 3);
      c.bezierCurveTo(w * u - wd * 0.5 * s, HZ - 4 * s, w * u - wd * 0.3 * s, HZ - hh * s, w * u - 26 * s, HZ - hh * s);
      c.quadraticCurveTo(w * u, HZ - (hh - 7) * s, w * u + 26 * s, HZ - hh * s);
      c.bezierCurveTo(w * u + wd * 0.3 * s, HZ - hh * s, w * u + wd * 0.5 * s, HZ - 4 * s, w * u + wd * s, HZ + 3);
      c.fill();
    });
    for (let i = 0; i < 5; i++) moai(c, E, w * 0.6 + i * 15 * s, HZ - (33 - Math.abs(i - 1.5) * 1.4) * s, 21 * s, -1, 0, 1);
    [[0.79, 13, 27], [0.835, 9, 15]].forEach(([u, wd, hh]) => {
      poly(c, a('#5a5a6a'), w * u - wd * s, HZ + 3, w * u - wd * 0.5 * s, HZ - hh * 0.7 * s, w * u - 1 * s, HZ - hh * s, w * u + wd * 0.6 * s, HZ - hh * 0.5 * s, w * u + wd * s, HZ + 3);
      poly(c, a('#8a8a94'), w * u - wd * s, HZ + 3, w * u - wd * 0.5 * s, HZ - hh * 0.7 * s, w * u - 1 * s, HZ - hh * s, w * u - wd * 0.2 * s, HZ + 3);
    });
    // frigatebirds
    c.strokeStyle = a('#3a4050');
    c.lineWidth = 1.5 * s;
    [[0.5, 96, 1], [0.55, 110, 0.7], [0.74, 84, 0.9], [0.9, 104, 0.8]].forEach(([u, dy, z]) => {
      c.beginPath();
      c.moveTo(w * u - 10 * z * s, HZ - dy * s - 3 * z * s);
      c.quadraticCurveTo(w * u - 4 * z * s, HZ - dy * s - 6 * z * s, w * u, HZ - dy * s);
      c.quadraticCurveTo(w * u + 4 * z * s, HZ - dy * s - 6 * z * s, w * u + 10 * z * s, HZ - dy * s - 3 * z * s);
      c.stroke();
    });
  }
  function near(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const a = AMB[ph];
    const s = Math.min(1.25, HZ / 214);
    const cw = Math.min(w * 0.5, 380 * s);
    const r = K.rng(1722);
    c.fillStyle = K.lin(c, HZ - 26 * s, HZ + 9, [[0, a('#a8c868')], [0.55, a('#7a9a4a')], [1, a('#54603c')]]);
    c.beginPath();
    c.moveTo(-4, HZ + 9);
    c.lineTo(-4, HZ - 25 * s);
    c.quadraticCurveTo(cw * 0.5, HZ - 27 * s, cw * 0.86, HZ - 10 * s);
    c.quadraticCurveTo(cw, HZ - 3 * s, cw * 1.06, HZ + 9);
    c.fill();
    // the ahu: a long platform of fitted stone
    const y = HZ - 19 * s;
    const x1 = cw * 0.8;
    c.fillStyle = K.lin(c, y - 5 * s, y + 9 * s, [[0, a('#a89c90')], [1, a('#6a625e')]]);
    c.fillRect(-4, y - 4 * s, x1 + 4, 13 * s);
    c.strokeStyle = K.rgba(a('#3a3638'), 0.5);
    c.lineWidth = 0.9 * s;
    for (let j = 0; j < 2; j++) for (let px = (j % 2) * 7 * s; px < x1; px += (11 + r() * 8) * s) c.strokeRect(px, y - 4 * s + j * 6.4 * s, 14 * s, 6.4 * s);
    const n = w < 480 ? 4 : 6;
    for (let i = 0; i < n; i++) moai(c, E, x1 * ((i + 0.55) / n), y - 3 * s, [64, 76, 58, 84, 66, 54][i] * s, 1, i % 2 === 1, 0);
    // horses' grass and rocks on the shore
    for (let i = 0; i < 40; i++) {
      const px = r() * cw;
      const py = HZ - r() * 8 * s;
      c.strokeStyle = a(i % 2 ? '#c8dc7a' : '#5a7a3a');
      c.lineWidth = 1.1 * s;
      c.beginPath();
      c.moveTo(px, py);
      c.quadraticCurveTo(px + 1 * s, py - 4 * s, px + 3 * s, py - (5 + r() * 4) * s);
      c.stroke();
    }
    for (let i = 0; i < 20; i++) K.ell(c, i < 13 ? r() * cw * 1.08 : w - r() * 120 * s, HZ + 5, (4 + r() * 6) * s, (3 + r() * 3.4) * s, a(['#4a4448', '#6a5e5c', '#38343c'][i % 3]));
    // a toppled giant on the right shore
    c.fillStyle = K.lin(c, HZ - 13 * s, HZ + 9, [[0, a('#a8c868')], [1, a('#54603c')]]);
    c.beginPath();
    c.moveTo(w + 4, HZ + 9);
    c.lineTo(w + 4, HZ - 15 * s);
    c.quadraticCurveTo(w - 60 * s, HZ - 14 * s, w - 118 * s, HZ + 9);
    c.fill();
    moai(c, E, w - 30 * s, HZ - 10 * s, 62 * s, -1, 0, 0);
  }
  // the reed swimming float of the birdman race, and a double canoe
  function boat(c, E, x, y, z) {
    const K = E.h;
    const a = AMB[E.ph];
    c.save();
    c.translate(x, y);
    c.scale(z, z);
    K.ell(c, 0, 11, 48, 4.6, 'rgba(10,30,60,.24)');
    poly(c, a('#6a4428'), -1, 0, 2, 0, 2, -56, -1, -56);
    c.fillStyle = K.lin(c, -56, -4, [[0, a('#e8d8a8')], [1, a('#c8a868')]]);
    c.beginPath();
    c.moveTo(4, -5);
    c.quadraticCurveTo(38, -18, 26, -56);
    c.quadraticCurveTo(14, -44, 3, -55);
    c.closePath();
    c.fill();
    c.fillStyle = a('#b84a34');
    c.beginPath();
    c.arc(16, -28, 6, 0, TAU);
    c.fill();
    blob(c, a('#7a4a2a'), -48, -8, -36, 1, 0, 2, 36, 1, 50, -9, 38, 10, 0, 12, -36, 10);
    blob(c, a('#a8683a'), -45, -5, -34, 3, 0, 4, 34, 3, 46, -6, 36, 6, 0, 8, -34, 6);
    c.fillStyle = a('#d8b070');
    c.fillRect(-15, -7, 14, 9);
    c.restore();
  }
  function front(c, E) {
    const { W: w, HZ } = E;
    boat(c, E, w * 0.62, HZ + 48, 0.85);
    if (w >= 1000) boat(c, E, w * 0.26, HZ + 74, 1);
    if (w >= 1400) boat(c, E, w * 0.86, HZ + 34, 0.6);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { grad, rad, shade, blob, within, put, star, gem, bloom, leaf, heartTail, sideFin, paddle, toon, real, vein, trace } = B;
    const { rgba, at, off, strip, flesh, shine, scales, fan, veil, ridge, dot, lamp, line, sparks, through, face, eye, PAINT, FX, flat, star4 } = h;
    const P = B.poly;
    const A = {};
    const R = (id, D) => (A[id] = (c, sp) => real(c, sp, D));
    // stone: chisel marks and lichen over whatever is clipped
    const stone = (c, n = 40, col = '#3a3840') => {
      for (let i = 0; i < n; i++) dot(c, -0.45 + ((i * 37) % 90) / 100, -0.4 + ((i * 53) % 80) / 100, 0.007 + (i % 4) * 0.004, 0.006 + (i % 3) * 0.003, i % 3 ? rgba(col, 0.28) : 'rgba(255,255,255,.22)');
      [[-0.2, -0.2], [0.14, 0.16], [0.2, -0.24], [-0.12, 0.27], [0.05, -0.02]].forEach(([x, y], i) => dot(c, x, y, 0.045, 0.024, i % 2 ? 'rgba(210,180,80,.35)' : 'rgba(120,170,100,.38)'));
    };

    // ---- the reef of the loneliest island
    R('ratipi', { p: 'disc', h: 0.2, x: [-0.38, 0.25], tail: ['cut', 0.13, 0.11, '#ffffff', '#ffe07a'], dor: [[0.2, 0.93, 0.06, 0.5, 14]], anal: [[0.46, 0.93, 0.06, 0.5, 10]], pec: [0.3, -0.1, 0.1], eye: [0.14, 0.32, 0.022, '#c8d0e0'], sa: 0.5, sc: '#4a5a80',
      marks: M => { M.bar(0.14, 0.03, '#1a1a24'); [0.42, 0.66, 0.9].forEach(t => M.bar(t, 0.045, '#1c2030', 1, 0.05)); } });
    R('radamsel', { p: 'disc', h: 0.17, x: [-0.36, 0.24], tail: ['fork', 0.15, 0.13], dor: [[0.22, 0.92, 0.075, 0.7, 13]], anal: [[0.56, 0.92, 0.07, 0.7, 9]], pel: [0.34, 0.1], pec: [0.29, -0.05, 0.1], eye: [0.14, 0.3, 0.025, '#a8e0ff'], sa: 0.45, sc: '#0a1a50',
      marks: M => M.bar(0.88, 0.06, 'rgba(255,255,255,.85)') });
    R('rananue', { p: 'oval', h: 0.155, x: [-0.4, 0.26], tail: ['fork', 0.17, 0.15], dor: [[0.24, 0.88, 0.06, 0.6, 14]], anal: [[0.56, 0.88, 0.055, 0.6, 9]], pel: [0.34, 0.09], pec: [0.28, -0.1, 0.11], eye: [0.13, 0.26, 0.022, '#ffffff'], sa: 0.35 });
    R('rachuon', { p: 'long', h: 0.075, tail: ['fork', 0.19, 0.14], dor: [[0.66, 0.86, 0.07, 0.7, 7]], anal: [[0.7, 0.86, 0.05, 0.7, 6]], pel: [0.52, 0.13], eye: [0.1, 0.2, 0.028, '#e8f4ff'],
      over: (c, M) => { fan(c, ...M.T(0.26, 0.4), -1.75, -0.35, 0.36, '#4a8ae0', { n: 11, tip: '#d8f4ff', ta: 0.75, notch: 0.06, root: 0.03 }); fan(c, ...M.T(0.28, -0.3), 0.95, 0.25, 0.27, '#4a8ae0', { n: 8, tip: '#d8f4ff', ta: 0.75, notch: 0.06, root: 0.03 }); } });
    R('rasoldier', { p: 'blunt', h: 0.16, x: [-0.38, 0.24], tail: ['fork', 0.18, 0.15], dor: [[0.24, 0.6, 0.08, 0.5, 9, '#e8283a', '#ffffff'], [0.62, 0.84, 0.09, 0.8, 7]], anal: [[0.62, 0.84, 0.09, 0.8, 7]], pel: [0.34, 0.1], pec: [0.29, -0.1, 0.1], eye: [0.16, 0.22, 0.044, '#ffd0c0'], sa: 0.7, sc: '#a8101e', rows: 7,
      marks: M => M.bar(0.25, 0.022, '#7a0c1c', 0.7, -0.5) });
    R('ramoi', { p: 'long', h: 0.085, tail: ['fork', 0.18, 0.13], dor: [[0.28, 0.42, 0.07, 0.5, 6], [0.5, 0.92, 0.035, 0.7, 14]], anal: [[0.58, 0.92, 0.03, 0.7, 12]], pec: [0.25, -0.1, 0.12], eye: [0.11, 0.24, 0.025, '#e8f4ff'], sa: 0.12,
      marks: M => { M.run('#ffd84a', 0.016, 0.12, 0.2, 1); M.run('#2a8ae0', 0.024, 0.42, 0.1, 1); } });
    R('rawrasse', { p: 'long', h: 0.105, tail: ['cut', 0.13, 0.09], dor: [[0.22, 0.92, 0.055, 0.4, 16, '#ff7a3a', '#4ae0e8']], anal: [[0.5, 0.92, 0.045, 0.4, 12, '#ff7a3a', '#4ae0e8']], pel: [0.32, 0.07], pec: [0.27, -0.1, 0.1, '#ffd86a', '#fff4c0'], eye: [0.12, 0.3, 0.02, '#ff8a4a'], sa: 0.5, sc: '#1a4a9a',
      marks(M) {
        blobs(M);
        for (let i = 0; i < 4; i++) line(M.c, '#ff7ab0', 0.012, ...M.T(0.02 + i * 0.05, 0.75 - i * 0.12), ...M.T(0.08 + i * 0.05, 0.1), ...M.T(0.07 + i * 0.05, -0.7));
        [0.5, 0.62, 0.74, 0.86].forEach(t => M.bar(t, 0.022, '#ffd04a', 0.95, 0.2));
      } });
    function blobs(M) { for (let i = 0; i < 30; i++) dot(M.c, ...M.T(0.3 + ((i * 29) % 68) / 100, 0.1 - ((i * 17) % 10) / 10), 0.008, 0.007, '#4af0f0'); }
    // white-spotted puffer
    R('ranoc', { p: [[0, 0.24], [0.08, 0.6], [0.26, 1], [0.44, 0.98], [0.66, 0.62], [0.88, 0.32], [1, 0.26]], h: 0.185, x: [-0.4, 0.24], tail: ['round', 0.15, 0.09], dor: [[0.72, 0.84, 0.09, 0.8, 5]], anal: [[0.74, 0.85, 0.08, 0.8, 5]], pec: [0.38, 0.0, 0.1], eye: [0.16, 0.6, 0.028, '#8af0c8'], sc: 0, gill: 0, mouth: [0.02, 0],
      marks(M) { for (let i = 0; i < 46; i++) dot(M.c, ...M.T(0.07 + ((i * 0.618) % 1) * 0.9, 0.92 - (i / 46) * 1.3), 0.011, 0.009, '#ffffff'); } });
    // a slipper lobster: plates in front, fan behind
    A.ramuni = (c, sp) => {
      for (let i = 0; i < 6; i++) line(c, sp.top, 0.02, -0.16 + i * 0.055, 0.12, -0.2 + i * 0.06, 0.2, -0.24 + i * 0.066, 0.26);
      [-0.55, -0.2, 0.15, 0.5].forEach(a => leaf(c, 0.33, 0.03, a, 0.17, 0.052, sp.body, sp.tip));
      for (let i = 5; i >= 0; i--) {
        const x = 0.06 + i * 0.053;
        dot(c, x, 0.015 + i * 0.003, 0.06, 0.15 - i * 0.014, sp.top);
        dot(c, x - 0.006, 0.0 + i * 0.003, 0.052, 0.134 - i * 0.013, i % 2 ? sp.body : shade(sp.body, 1.15));
        dot(c, x - 0.01, -0.07 + i * 0.006, 0.02, 0.026, sp.belly);
      }
      blob(c, rad(c, -0.16, -0.08, 0.32, shade(sp.body, 1.3), sp.body, sp.top), -0.32, -0.09, -0.12, -0.17, 0.08, -0.14, 0.1, 0.02, 0.08, 0.14, -0.12, 0.17, -0.32, 0.11);
      for (let i = 0; i < 26; i++) dot(c, -0.28 + ((i * 31) % 34) / 100, -0.12 + ((i * 17) % 24) / 100, 0.01, 0.01, i % 2 ? sp.belly : sp.top);
      [-0.14, 0.12].forEach((y, i) => blob(c, grad(c, -0.5, 0, -0.28, 0, sp.tip, sp.body), -0.3, y - 0.05, -0.44, y - 0.09, -0.52, y - 0.02, -0.5, y + 0.05, -0.4, y + 0.08, -0.29, y + 0.05));
      [[-0.23, -0.11], [-0.23, 0.02]].forEach(([x, y]) => { dot(c, x, y, 0.032, 0.034, '#1a1420'); dot(c, x - 0.01, y - 0.012, 0.012, 0.013, '#ffffff'); });
      line(c, '#7a2a1a', 0.009, -0.31, -0.06, -0.29, -0.03, -0.26, -0.045);
    };
    // sweet potato, the food that crossed the ocean
    A.rakhoai = toon({ shape: 'long' }, {
      kind: 'happy', at: [-0.17, 0.02],
      skin(c, sp) {
        for (let i = 0; i < 12; i++) line(c, rgba(sp.top, 0.65), 0.009, -0.3 + ((i * 29) % 62) / 100, -0.15 + ((i * 11) % 30) / 100, -0.27 + ((i * 29) % 62) / 100, -0.145 + ((i * 11) % 30) / 100, -0.23 + ((i * 29) % 62) / 100, -0.15 + ((i * 11) % 30) / 100);
        dot(c, 0.27, 0, 0.12, 0.14, '#ffb84a'); dot(c, 0.27, 0, 0.09, 0.105, '#ffd07a'); dot(c, 0.27, 0, 0.05, 0.06, '#ffc05a');
      },
      over(c) { [[-0.1, -0.17, -2.2], [-0.04, -0.18, -1.5], [0.02, -0.17, -0.8]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.15, 0.05, '#2a8a4a', '#a8e86a')); },
    });
    // a sooty tern's egg with a fin: the prize of the birdman race
    A.ratrung = (c, sp) => {
      heartTail(c, 0.22, 0.05, 1, sp.fin, sp.tip);
      for (let i = 0; i < 15; i++) line(c, i % 2 ? '#a87a3a' : '#d8a85a', 0.016, -0.32 + i * 0.045, 0.25 + (i % 3) * 0.02, -0.26 + i * 0.045, 0.32, -0.2 + i * 0.04, 0.27 + (i % 4) * 0.015);
      blob(c, rad(c, -0.09, -0.12, 0.46, '#ffffff', sp.belly, sp.body, sp.top), 0, -0.33, 0.15, -0.23, 0.235, 0.02, 0.18, 0.23, 0, 0.29, -0.18, 0.23, -0.235, 0.02, -0.15, -0.23);
      for (let i = 0; i < 18; i++) { const u = (i * 47) % 100; const v = (i * 31) % 100; const y = -0.24 + v * 0.0045; const w = 0.19 * Math.sqrt(1 - ((y - 0.02) / 0.32) ** 2); dot(c, -w + (u / 100) * 2 * w, y, 0.014 + (i % 3) * 0.006, 0.012 + (i % 3) * 0.004, i % 2 ? '#8a5a3a' : '#b88a5a'); }
      dot(c, -0.07, 0.07, 0.15, 0.09, rgba(sp.belly, 0.9));
      face(c, 'happy', -0.07, 0.05, 0.95);
      sideFin(c, 0.09, 0.11, sp.fin, sp.tip);
    };
    // ---- rare
    // the pukao: a fish with a red stone topknot
    A.rapukao = toon({}, {
      kind: 'smile',
      over(c) {
        blob(c, grad(c, -0.2, 0, 0.2, 0, '#e87a5a', '#c84a34', '#8a2a20'), -0.23, -0.17, -0.2, -0.26, 0, -0.29, 0.2, -0.26, 0.23, -0.17, 0, -0.14);
        blob(c, grad(c, -0.12, 0, 0.12, 0, '#f08a68', '#d85a40', '#9a3426'), -0.11, -0.26, -0.1, -0.38, 0, -0.4, 0.1, -0.38, 0.11, -0.26, 0, -0.24);
        [[-0.13, -0.22], [0.08, -0.2], [0.02, -0.33], [-0.05, -0.29], [0.15, -0.24]].forEach(([x, y]) => dot(c, x, y, 0.014, 0.01, 'rgba(90,20,16,.5)'));
        // white shell earrings
        [-0.3, 0.09].forEach(x => { dot(c, x, 0.11, 0.022, 0.03, '#ffffff'); dot(c, x, 0.11, 0.01, 0.015, '#e8c8b0'); });
      },
    });
    // toromiro: the yellow-flowered tree that grows nowhere else
    A.ratoromiro = (c, sp) => {
      for (let i = 0; i < 7; i++) leaf(c, 0.16, 0, -1.05 + i * 0.35, 0.36, 0.05, '#3a8a4a', '#b8e88a');
      for (let i = 0; i < 5; i++) bloom(c, 0.33 + Math.cos(-0.9 + i * 0.45) * 0.1, Math.sin(-0.9 + i * 0.45) * 0.22, 0.05, '#ffd42a', '#e8801a');
      real(c, sp, { p: 'oval', h: 0.145, x: [-0.42, 0.2], dor: [[0.28, 0.9, 0.09, 0.8, 10, '#4a9a4a', '#c8f08a']], anal: [[0.5, 0.88, 0.08, 0.8, 8, '#4a9a4a', '#c8f08a']], pel: [0.34, 0.11, '#4a9a4a', '#c8f08a'], pec: [0.29, -0.1, 0.1, '#ffb02a', '#fff0a0'], eye: [0.13, 0.26, 0.026, '#8a5a1a'], sa: 0.5, sc: '#d88a1a', rows: 6 });
      [[-0.1, -0.17], [0.02, -0.18]].forEach(([x, y]) => bloom(c, x, y, 0.045, '#ffe04a', '#e8801a'));
    };
    R('raamber', { p: 'tuna', h: 0.125, x: [-0.42, 0.28], tail: ['lune', 0.2, 0.18, '#ffc83a', '#ffe88a'], dor: [[0.28, 0.4, 0.04, 0.4, 5], [0.46, 0.94, 0.08, 0.9, 14, null, null, 1].map(v => (v === null ? undefined : v))], anal: [[0.6, 0.94, 0.06, 0.9, 10]], pel: [0.32, 0.08], pec: [0.27, -0.15, 0.11], eye: [0.11, 0.24, 0.022, '#ffe48a'], sa: 0.12, mouth: [0.08, 0.01],
      marks: M => M.run('#ffc83a', 0.022, 0.16, 0.06, 1) });
    // a fish cut into the rock of Orongo
    A.rakhacda = (c, sp) => {
      fan(c, 0.27, 0.0, -0.75, 0.75, 0.24, sp.body, { n: 6, tip: sp.tip, ta: 1, notch: 0.1, root: 0.07, ray: 0 });
      const b = () => trace(c, [-0.44, 0.03, -0.33, -0.14, -0.1, -0.235, 0.14, -0.18, 0.31, -0.05, 0.31, 0.06, 0.15, 0.19, -0.1, 0.23, -0.33, 0.15]);
      b(); c.fillStyle = sp.top; c.fill();
      put(c, -0.004, -0.008, 0, 0.965, () => { b(); c.fillStyle = grad(c, 0, -0.24, 0, 0.24, sp.belly, sp.body, sp.top); c.fill(); });
      within(c, b, () => stone(c, 50));
      const g = (...p) => [['rgba(255,255,255,.35)', 0.008], ['#3a3038', 0]].forEach(([q, d]) => line(c, q, 0.017, ...p.map((v, i) => (i % 2 ? v + d : v + d * 0.5))));
      g(-0.24, -0.15, -0.17, 0, -0.24, 0.16);
      [0, 0.09, 0.18].forEach((x, i) => { g(-0.12 + x, -0.13 + i * 0.02, -0.07 + x, -0.06, -0.12 + x, 0.0); g(-0.12 + x, 0.03, -0.07 + x, 0.09, -0.12 + x, 0.15 - i * 0.02); });
      [[0.03, 0]].forEach(([r]) => { c.strokeStyle = '#3a3038'; c.lineWidth = 0.016; c.beginPath(); c.arc(-0.325, -0.02, 0.043, 0, TAU); c.stroke(); dot(c, -0.325, -0.02, 0.016, 0.016, '#ffd86a'); });
      g(-0.42, 0.055, -0.37, 0.08, -0.32, 0.075);
      fan(c, -0.02, -0.2, -1.9, -0.7, 0.14, sp.body, { n: 4, tip: sp.tip, ta: 1, notch: 0.1, root: 0.05, ray: 0 });
    };
    // trumpetfish: a long horn of a fish
    R('ratrumpet', { p: [[0, 0.62], [0.03, 0.4], [0.16, 0.42], [0.27, 0.8], [0.4, 1], [0.8, 0.95], [0.92, 0.5], [1, 0.36]], h: 0.058, x: [-0.56, 0.42], tail: ['round', 0.12, 0.07], dor: [[0.8, 0.92, 0.09, 0.6, 6, '#e8b01a', '#fff0a0']], anal: [[0.8, 0.92, 0.09, 0.6, 6, '#e8b01a', '#fff0a0']], pel: [0.6, 0.05], pec: [0.33, 0, 0.055], eye: [0.235, 0.2, 0.021, '#ffffff'], sa: 0.2, gill: 0.29, mouth: [0.02, 0.03],
      marks: M => { [0.6, 0.0, -0.6].forEach(k => M.run('rgba(255,255,255,.55)', 0.007, k, 0.3, 0.95)); },
      over(c, M) { for (let i = 0; i < 9; i++) P(c, '#e8a01a', ...M.T(0.44 + i * 0.037, 0.9), ...M.T(0.456 + i * 0.037, 1.55), ...M.T(0.462 + i * 0.037, 0.9)); } });

    // ---- epic
    // the island's spiny lobster: no claws, long whips
    A.ratomhum = (c, sp) => {
      [[-0.32, -0.08, -0.55, -0.32, -0.22, -0.37, 0.12, -0.34], [-0.32, -0.02, -0.62, -0.18, -0.7, 0.06, -0.62, 0.24]].forEach(p => { line(c, sp.top, 0.026, p[0], p[1], p[2], p[3], p[4], p[5]); line(c, sp.body, 0.013, p[0], p[1], p[2], p[3], p[4], p[5]); });
      for (let i = 0; i < 5; i++) { line(c, sp.top, 0.022, -0.2 + i * 0.07, 0.08, -0.27 + i * 0.06, 0.19, -0.32 + i * 0.09, 0.3); line(c, '#ffd86a', 0.012, -0.235 + i * 0.065, 0.15, -0.26 + i * 0.065, 0.19, -0.28 + i * 0.07, 0.22); }
      const T = through([[0.06, 0.0, 0.12], [0.2, -0.03, 0.115], [0.34, 0.02, 0.098], [0.44, 0.12, 0.08], [0.48, 0.22, 0.06]], 60);
      const e = T[59];
      [-0.75, -0.3, 0.15, 0.6, 1.0].forEach(a => leaf(c, e.x, e.y, 1.35 + a, 0.16, 0.05, sp.body, sp.tip));
      for (let i = 6; i >= 0; i--) {
        const p = at(T, i / 6.4);
        put(c, p.x, p.y, Math.atan2(p.ty, p.tx), 1, () => { dot(c, 0, 0, 0.052, p.w * 1.04, sp.top); dot(c, -0.008, -0.006, 0.043, p.w * 0.94, i % 2 ? sp.body : shade(sp.body, 1.18)); dot(c, -0.008, -p.w * 0.5, 0.013, 0.02, '#ffe08a'); dot(c, -0.008, p.w * 0.45, 0.012, 0.018, '#ffe08a'); });
      }
      blob(c, rad(c, -0.18, -0.09, 0.36, shade(sp.body, 1.35), sp.body, sp.top), -0.4, -0.02, -0.3, -0.13, -0.08, -0.16, 0.1, -0.12, 0.12, 0.02, 0.08, 0.13, -0.1, 0.15, -0.32, 0.1);
      for (let i = 0; i < 14; i++) { const x = -0.32 + ((i * 29) % 38) / 100; const y = -0.1 + ((i * 7) % 5) * 0.04; P(c, '#ffe08a', x - 0.013, y + 0.01, x - 0.024, y - 0.022, x + 0.013, y + 0.004); }
      [[-0.36, -0.1], [-0.27, -0.14]].forEach(([x, y]) => { line(c, sp.top, 0.02, x + 0.02, y + 0.05, x, y + 0.02, x, y); dot(c, x, y, 0.033, 0.033, '#16121e'); dot(c, x - 0.01, y - 0.012, 0.012, 0.012, '#ffffff'); });
      line(c, '#5a1420', 0.009, -0.375, 0.035, -0.34, 0.06, -0.3, 0.045);
    };
    A.raca = (c, sp) => PAINT.shark(c, { ...sp, art: 0 });
    // the moai fish
    A.ramoai = (c, sp) => {
      fan(c, 0.2, 0.08, -0.7, 0.8, 0.27, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.18, root: 0.06 });
      fan(c, 0.16, -0.12, -1.3, -0.1, 0.19, sp.fin, { n: 5, tip: sp.tip, ta: 1, notch: 0.18, root: 0.05 });
      const b = () => trace(c, [-0.17, -0.34, 0.04, -0.37, 0.2, -0.32, 0.245, -0.05, 0.25, 0.22, 0.16, 0.34, -0.1, 0.35, -0.24, 0.3, -0.21, 0.2, -0.265, 0.1, -0.185, -0.12, -0.235, -0.2]);
      b(); c.fillStyle = grad(c, -0.25, 0, 0.27, 0, sp.belly, sp.body, sp.top); c.fill();
      within(c, b, () => stone(c, 46));
      blob(c, shade(sp.top, 0.75), -0.215, -0.17, -0.08, -0.21, 0.1, -0.17, 0.08, -0.125, -0.07, -0.13, -0.19, -0.11);
      [[-0.15, 0.036], [0.025, 0.044]].forEach(([x, r]) => { dot(c, x, -0.095, r * 1.2, r, shade(sp.top, 0.5)); dot(c, x, -0.092, r, r * 0.82, '#fffdf4'); dot(c, x - 0.004, -0.09, r * 0.6, r * 0.66, '#c8402a'); dot(c, x - 0.004, -0.09, r * 0.3, r * 0.36, '#140c14'); });
      blob(c, grad(c, -0.28, 0, 0.0, 0, shade(sp.belly, 1.1), sp.body), -0.12, -0.13, -0.045, -0.12, -0.02, 0.07, -0.12, 0.115, -0.27, 0.09, -0.2, -0.02);
      line(c, shade(sp.top, 0.55), 0.02, -0.21, 0.185, -0.08, 0.165, 0.05, 0.195);
      line(c, shade(sp.top, 0.7), 0.014, -0.18, 0.24, -0.08, 0.255, 0.02, 0.24);
      line(c, shade(sp.top, 0.6), 0.013, 0.13, -0.12, 0.18, -0.12, 0.175, 0.03, 0.17, 0.18, 0.125, 0.15);
      bloom(c, 0.13, -0.29, 0.06, '#ff7aa0', '#ffe06a');
    };
    // frigatebird fish, the red pouch blown up
    A.rachimdien = (c, sp) => {
      const S = through([[-0.3, -0.13, 0.066], [-0.2, -0.05, 0.085], [0.0, 0.02, 0.115], [0.2, 0.03, 0.08], [0.36, -0.01, 0.034]], 90);
      const e = S[89];
      [-0.42, 0.42].forEach(d => leaf(c, e.x - 0.03, e.y, d, 0.32, 0.055, sp.top, sp.fin));
      const w = (k, col) => { [[-2.35, 0.36], [-2.05, 0.42], [-1.75, 0.42], [-1.45, 0.38], [-1.15, 0.31]].forEach(([a, l]) => leaf(c, 0.02 + k, -0.03, a + 0.55 + k, l * 0.82, 0.045, col, shade(col, 1.5))); };
      w(0.09, shade(sp.body, 0.8));
      flesh(c, S, sp);
      scales(c, S, '#5a7aa8', { t0: 0.5, t1: 0.98, rows: 6, a: 0.7, lit: 0.6 });
      shine(c, S, 0.4, 0.1, 0.8);
      w(0, sp.body);
      dot(c, -0.24, 0.11, 0.15, 0.17, '#8a0c1a');
      dot(c, -0.245, 0.1, 0.143, 0.162, rad(c, -0.3, 0.04, 0.26, '#ff9a8a', '#f02a34', '#a81020'));
      put(c, -0.31, 0.04, 0.4, 1, () => dot(c, 0, 0, 0.026, 0.055, 'rgba(255,255,255,.65)'));
      dot(c, -0.3, -0.14, 0.085, 0.076, sp.top);
      line(c, '#8a96a8', 0.03, -0.36, -0.13, -0.5, -0.125, -0.57, -0.1);
      line(c, '#c8d0dc', 0.016, -0.36, -0.136, -0.5, -0.131, -0.57, -0.1, -0.59, -0.08, -0.575, -0.06);
      dot(c, -0.32, -0.155, 0.02, 0.021, '#ffffff'); dot(c, -0.323, -0.154, 0.012, 0.014, '#140c18'); dot(c, -0.327, -0.16, 0.005, 0.005, '#ffffff');
      sparks(c, [[0.4, -0.27, 0.034], [-0.56, 0.2, 0.03]], sp.aura);
    };
    // rongorongo: a wooden tablet nobody can read
    A.rachuco = (c, sp) => {
      fan(c, 0.32, 0.0, -0.75, 0.75, 0.24, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.18, root: 0.06 });
      const b = () => trace(c, [-0.44, 0.0, -0.36, -0.15, -0.1, -0.19, 0.2, -0.18, 0.36, -0.09, 0.36, 0.09, 0.2, 0.18, -0.1, 0.19, -0.36, 0.15]);
      b(); c.fillStyle = sp.top; c.fill();
      put(c, -0.003, -0.006, 0, 0.965, () => { b(); c.fillStyle = grad(c, 0, -0.2, 0, 0.2, shade(sp.body, 1.3), sp.body, sp.top); c.fill(); });
      lamp(c, 0.08, 0, 0.3, sp.aura);
      const ink = '#fff0b0';
      for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
        const x = -0.16 + i * 0.062 + (j % 2) * 0.012;
        if (x > 0.31 - Math.abs(j - 1.5) * 0.035) continue;
        put(c, x, -0.115 + j * 0.077, j % 2 ? Math.PI : 0, 0.028, () => {
          const L = (...p) => line(c, ink, 0.24, ...p);
          const k = (i * 5 + j * 3) % 6;
          if (k === 0) L(0, 1, 0, 0, 0, -0.5), L(-0.7, -0.9, 0, -0.1, 0.7, -0.9);
          else if (k === 1) dot(c, 0, -0.6, 0.38, 0.38, ink), L(0, -0.3, 0, 0.3, 0, 0.5), L(-0.6, 1, 0, 0, 0.6, 1);
          else if (k === 2) L(-0.6, -0.8, 0.9, 0, -0.6, 0.9), L(-0.6, 0, -0.1, 0, 0.1, 0);
          else if (k === 3) L(0, -1, -0.9, 0, 0, 1), L(0, -1, 0.9, 0, 0, 1);
          else if (k === 4) L(-0.7, 0.9, -0.5, -0.9, 0, -0.9), L(0, -0.9, 0.7, -0.6, 0.6, 0.2);
          else L(-0.7, -0.5, 0, -1.2, 0.7, -0.5), L(0, -0.8, 0, 0, 0, 1), L(-0.5, 0.3, 0, 0.1, 0.5, 0.3);
        });
      }
      dot(c, -0.31, -0.04, 0.04, 0.042, '#fff8e0'); dot(c, -0.312, -0.036, 0.024, 0.028, '#1a1018'); dot(c, -0.322, -0.05, 0.01, 0.011, '#ffffff');
      line(c, shade(sp.top, 0.5), 0.012, -0.42, 0.045, -0.36, 0.075, -0.3, 0.055);
      fan(c, -0.02, -0.17, -1.9, -0.7, 0.13, sp.fin, { n: 5, tip: sp.tip, ta: 1, root: 0.05 });
      fan(c, -0.06, 0.16, 1.9, 0.9, 0.11, sp.fin, { n: 4, tip: sp.tip, ta: 1, root: 0.04 });
    };

    // ---- legends
    // Tangata Manu: the birdman, egg in hand
    A.rabirdman = (c, sp) => {
      lamp(c, 0, 0, 0.56, '#ffb86a');
      const S = through([[-0.13, 0.1, 0.085], [-0.03, 0.19, 0.1], [0.15, 0.22, 0.085], [0.33, 0.14, 0.055], [0.43, 0.0, 0.03]], 100);
      const e = S[99];
      [-0.6, 0.6].forEach(d => leaf(c, e.x, e.y, Math.atan2(e.ty, e.tx) + d, 0.25, 0.075, sp.fin, sp.tip));
      const wing = (x, y, k, n, col) => { for (let i = 0; i < n; i++) leaf(c, x + i * 0.012, y + i * 0.012, -1.62 + i * 0.27 + k, 0.4 - Math.abs(i - 1.5) * 0.035, 0.048, i % 2 ? col : shade(col, 1.2), sp.tip); };
      wing(-0.03, -0.03, 0.12, 6, shade(sp.fin, 0.75));
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.1, t1: 0.98, rows: 6, a: 0.7, lit: 0.7, fill: sp.tip });
      shine(c, S, 0.4, 0.05, 0.9);
      const skin = '#b8714a';
      blob(c, grad(c, -0.24, 0, -0.03, 0, '#e09a6a', skin, '#8a4a30'), -0.225, -0.09, -0.12, -0.1, -0.04, -0.075, -0.045, 0.03, -0.035, 0.13, -0.14, 0.17, -0.225, 0.11, -0.2, 0.02);
      [[-0.17, -0.03], [-0.12, 0.0], [-0.08, 0.03]].forEach(([x, y]) => line(c, '#fff0d8', 0.01, x - 0.04, y, x, y + 0.025, x + 0.035, y));
      wing(-0.09, -0.04, 0.0, 5, sp.fin);
      // a frigatebird's head, hooked bill
      dot(c, -0.17, -0.17, 0.095, 0.088, sp.top);
      dot(c, -0.175, -0.175, 0.086, 0.078, rad(c, -0.2, -0.21, 0.15, shade(sp.fin, 1.4), sp.fin));
      blob(c, grad(c, -0.45, 0, -0.2, 0, '#ffd86a', '#e8901a'), -0.21, -0.215, -0.33, -0.205, -0.44, -0.17, -0.455, -0.1, -0.425, -0.135, -0.33, -0.15, -0.21, -0.125);
      dot(c, -0.195, -0.19, 0.03, 0.031, '#ffffff'); dot(c, -0.2, -0.188, 0.018, 0.02, '#1a0c14'); dot(c, -0.206, -0.197, 0.007, 0.007, '#ffffff');
      for (let i = 0; i < 5; i++) leaf(c, -0.12 + i * 0.012, -0.235 + i * 0.015, -1.25 + i * 0.3, 0.13, 0.024, i % 2 ? '#e8402a' : '#ffc83a', '#fff0b0');
      line(c, skin, 0.042, -0.2, -0.05, -0.31, 0.05, -0.37, 0.02);
      lamp(c, -0.42, -0.01, 0.16, '#fff0c0');
      put(c, -0.42, -0.02, -0.2, 1, () => { dot(c, 0, 0, 0.052, 0.066, '#fff8ea'); [[-0.02, -0.02], [0.02, 0.01], [-0.01, 0.035], [0.015, -0.04]].forEach(([x, y]) => dot(c, x, y, 0.008, 0.008, '#a87a4a')); });
      dot(c, -0.385, 0.035, 0.028, 0.022, skin);
      sparks(c, [[-0.56, -0.26, 0.038], [0.56, 0.24, 0.034], [0.4, -0.28, 0.034]], sp.aura);
    };
    // the wayfinder's ray: a star compass on its back
    A.raduoisao = (c, sp) => {
      lamp(c, 0, 0, 0.6, '#8ab0ff');
      PAINT.ray(c, { ...sp, art: 0, kind: 'manta' });
      c.strokeStyle = 'rgba(255,240,190,.9)';
      [[0.12, 0.007], [0.085, 0.004]].forEach(([r, w]) => { c.lineWidth = w; c.beginPath(); c.arc(-0.03, 0, r, 0, TAU); c.stroke(); });
      for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; const l = i % 4 === 0 ? 0.115 : i % 2 === 0 ? 0.085 : 0.05; P(c, i % 2 ? '#ffe9a0' : '#ffffff', -0.03 + Math.cos(a - 0.12) * 0.03, Math.sin(a - 0.12) * 0.03, -0.03 + Math.cos(a) * l, Math.sin(a) * l, -0.03 + Math.cos(a + 0.12) * 0.03, Math.sin(a + 0.12) * 0.03); }
      dot(c, -0.03, 0, 0.022, 0.022, '#ff9a4a');
      // the stars of the Southern Cross and the Scorpion's hook
      const L = (p, d) => { c.strokeStyle = 'rgba(200,224,255,.6)'; c.lineWidth = 0.005; c.beginPath(); p.forEach(([x, y]) => c.lineTo(x, d * y)); c.stroke(); p.forEach(([x, y], i) => { lamp(c, x, d * y, 0.05, '#a8d0ff'); if (!flat()) star4(c, x, d * y, 0.026 + (i % 2) * 0.01, '#ffffff'); }); };
      L([[-0.12, 0.15], [-0.02, 0.2], [0.08, 0.28], [0.17, 0.33], [0.14, 0.24], [0.1, 0.18]], 1);
      L([[-0.08, 0.17], [0.03, 0.21], [0.1, 0.3]], -1);
      L([[-0.02, 0.27], [0.09, 0.19]], -1);
      sparks(c, [[-0.58, -0.2, 0.034], [0.5, -0.24, 0.036], [0.56, 0.26, 0.03]], sp.aura);
    };
    // a whale that has slept so long it turned to stone and grass; moai stand on its back
    A.ravoida = (c, sp) => {
      const S = through([[-0.5, 0.08, 0.075], [-0.4, 0.08, 0.13], [-0.18, 0.09, 0.175], [0.08, 0.1, 0.145], [0.32, 0.05, 0.075], [0.48, -0.08, 0.038]], 110);
      const e = S[109];
      [-0.85, 0.35].forEach(d => paddle(c, e.x - 0.01, e.y, Math.atan2(e.ty, e.tx) + d * 0.9, 0.25, 0.11, sp.top, sp.body));
      const mo = (x, y, s, q) => put(c, x, y, 0, s, () => {
        blob(c, grad(c, -0.25, 0, 0.25, 0, shade(sp.belly, 1.05), sp.body, sp.top), -0.2, -1, 0.15, -1, 0.22, -0.5, 0.26, 0.1, -0.24, 0.1, -0.2, -0.3, -0.3, -0.44, -0.2, -0.72, -0.24, -0.84);
        dot(c, -0.1, -0.77, 0.09, 0.05, 'rgba(40,36,44,.7)');
        line(c, 'rgba(40,36,44,.7)', 0.05, -0.22, -0.3, -0.12, -0.32, -0.02, -0.3);
        if (q) { dot(c, -0.02, -1.05, 0.27, 0.11, '#b84a34'); dot(c, -0.02, -1.17, 0.16, 0.1, '#d86a4a'); }
      });
      [[-0.24, -0.065, 0.24, 1], [-0.09, -0.07, 0.29, 0], [0.06, -0.045, 0.23, 1], [0.19, -0.01, 0.17, 0]].forEach(p => mo(...p));
      blob(c, grad(c, 0, -0.03, 0, 0.2, sp.top, sp.body, sp.belly), -0.44, -0.02, -0.55, 0.02, -0.59, 0.09, -0.55, 0.155, -0.44, 0.2);
      flesh(c, S, sp);
      within(c, () => strip(c, S, -1, 1), () => stone(c, 60));
      for (let i = 0; i < 30; i++) { const p = off(at(S, 0.16 + i * 0.024), 0.96); leaf(c, p[0], p[1] + 0.02, -1.9 + (i % 5) * 0.18, 0.06, 0.012, i % 2 ? '#5a9a3a' : '#8ac84a', '#d8f08a'); }
      for (let i = 0; i < 5; i++) line(c, rgba(sp.top, 0.6), 0.009, -0.5 + i * 0.02, 0.13 + i * 0.024, -0.34, 0.2 + i * 0.022, -0.1 + i * 0.03, 0.2 + i * 0.016);
      line(c, shade(sp.top, 0.5), 0.013, -0.56, 0.085, -0.46, 0.13, -0.35, 0.09);
      dot(c, -0.33, 0.035, 0.03, 0.028, '#ffe9a0'); dot(c, -0.333, 0.037, 0.016, 0.018, '#1a1420'); dot(c, -0.34, 0.029, 0.007, 0.007, '#ffffff');
      paddle(c, -0.2, 0.2, 1.0, 0.24, 0.11, sp.body, sp.top);
      sparks(c, [[-0.52, -0.2, 0.036], [0.44, 0.24, 0.032], [0.36, -0.26, 0.034]], sp.aura);
    };
    // the first sun over Tongariki, swimming
    A.rabinhminh = (c, sp) => {
      lamp(c, 0.05, 0, 0.66, '#ff9a4a');
      for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; const l = i % 2 ? 0.37 : 0.3; veil(c, -0.02 + Math.cos(a) * 0.17, Math.sin(a) * 0.17, a, l - 0.17 + (Math.abs(a - Math.PI) > 2.4 ? 0.2 : 0), 0.034, i % 2 ? '#ffb03a' : '#ff5a4a', { ph: i, tip: '#ffe88a', a: 1, end: 0.35, lines: 1, amp: 0.1 }); }
      dot(c, -0.02, 0, 0.235, 0.235, '#e8601a');
      dot(c, -0.025, -0.005, 0.223, 0.223, rad(c, -0.1, -0.1, 0.36, '#fffbd0', '#ffe05a', '#ff9a2a', '#ff6a3a'));
      // spirals like the ones cut in the island's rock
      [[0.1, -0.09, 0.055], [0.11, 0.08, 0.045], [-0.03, 0.15, 0.036]].forEach(([x, y, r], k) => { c.strokeStyle = 'rgba(200,60,20,.65)'; c.lineWidth = 0.012; c.beginPath(); for (let i = 0; i < 28; i++) c.lineTo(x + Math.cos(i * 0.42 + k) * r * (i / 28), y + Math.sin(i * 0.42 + k) * r * (i / 28)); c.stroke(); });
      face(c, 'happy', -0.1, 0.0, 1.05, '#c84a1a');
      fan(c, 0.02, 0.03, 0.75, -0.1, 0.13, '#ff7a3a', { n: 5, tip: '#fff0a0', ta: 1, root: 0.03 });
      // the sea below, a row of small moai against the light
      sparks(c, [[-0.5, -0.24, 0.038], [0.54, -0.2, 0.038], [-0.46, 0.26, 0.032], [0.5, 0.27, 0.03]], sp.aura);
    };

    // ---- the monster: a moai that woke up under the sea
    A.ragiant = (c, sp) => {
      lamp(c, -0.1, -0.05, 0.62, '#3ae0c8');
      // the body it grew: boulders strung into a tail
      const S = through([[0.0, 0.1, 0.19], [0.16, 0.17, 0.165], [0.32, 0.15, 0.115], [0.45, 0.05, 0.075], [0.52, -0.08, 0.045]], 80);
      const e = S[79];
      fan(c, e.x, e.y, -2.2, -0.2, u => 0.2 + 0.05 * Math.abs(u - 0.5) * 2, sp.fin, { n: 8, tip: sp.tip, ta: 1, notch: 0.2, root: 0.04 });
      ridge(c, S, 0.2, 0.95, u => 0.09 * (1 - u * 0.4), sp.fin, { rays: 9, tip: sp.tip, cut: 0.35, lean: 0.8, ta: 1 });
      flesh(c, S, sp);
      within(c, () => strip(c, S, -1, 1), () => {
        for (let i = 0; i < 22; i++) { const [x, y] = off(at(S, 0.08 + i * 0.043), 0.7 - (i % 4) * 0.46); const r = 0.066 - i * 0.0015; blob(c, i % 3 ? sp.body : shade(sp.body, 1.2), x - r, y, x - r * 0.4, y - r * 0.8, x + r * 0.7, y - r * 0.7, x + r, y + r * 0.2, x + r * 0.4, y + r * 0.8, x - r * 0.6, y + r * 0.7); }
      });
      vein(c, '#2ad8c0', '#e0fff8', 0.009, ...[[0.12, 0.3], [0.26, -0.2], [0.4, 0.3], [0.55, -0.2], [0.7, 0.2], [0.88, 0]].flatMap(([t, k]) => off(at(S, t), k)));
      // a stone arm, its fist forward
      const arm = through([[0.06, 0.24, 0.07], [-0.1, 0.325, 0.052], [-0.3, 0.32, 0.048]], 40);
      // the head
      const b = () => trace(c, [-0.2, -0.29, 0.0, -0.31, 0.16, -0.27, 0.2, -0.05, 0.19, 0.13, 0.1, 0.24, -0.1, 0.27, -0.28, 0.24, -0.27, 0.14, -0.34, 0.03, -0.24, -0.12, -0.29, -0.2]);
      b(); c.fillStyle = shade(sp.top, 0.7); c.fill();
      put(c, 0.0, -0.004, 0, 0.975, () => { b(); c.fillStyle = grad(c, -0.33, 0, 0.2, 0, sp.belly, sp.body, sp.top); c.fill(); });
      within(c, b, () => { stone(c, 70); [[-0.02, -0.3, 0.02, -0.2, -0.03, -0.14], [0.19, 0.02, 0.1, 0.05, 0.08, 0.12, 0.0, 0.16]].forEach(p => vein(c, '#2ad8c0', '#e0fff8', 0.009, ...p)); });
      // brow like a cliff, eyes of coral that burn
      blob(c, shade(sp.top, 0.62), -0.3, -0.2, -0.12, -0.215, 0.09, -0.19, 0.08, -0.125, -0.08, -0.12, -0.26, -0.13);
      [[-0.215, 0.042], [-0.01, 0.052]].forEach(([x, r]) => { lamp(c, x, -0.09, r * 3.4, '#ff5a3a'); dot(c, x, -0.09, r * 1.18, r * 0.86, '#1a1218'); dot(c, x, -0.09, r, r * 0.68, '#fff8ea'); dot(c, x - 0.004, -0.088, r * 0.6, r * 0.6, '#ff4a2a'); dot(c, x - 0.004, -0.088, r * 0.24, r * 0.4, '#1a0808'); });
      P(c, shade(sp.top, 0.62), -0.3, -0.155, -0.12, -0.115, -0.12, -0.15);
      P(c, shade(sp.top, 0.62), 0.09, -0.16, -0.09, -0.112, -0.09, -0.15);
      blob(c, grad(c, -0.36, 0, -0.05, 0, shade(sp.belly, 1.15), sp.body), -0.15, -0.14, -0.08, -0.13, -0.065, 0.02, -0.16, 0.07, -0.345, 0.045, -0.24, -0.05);
      [-0.24, -0.14].forEach(x => dot(c, x, 0.045, 0.02, 0.012, '#2a2028'));
      // the mouth opens for the first time in five hundred years
      blob(c, '#241018', -0.265, 0.115, -0.12, 0.1, 0.05, 0.125, 0.04, 0.205, -0.1, 0.225, -0.255, 0.2);
      lamp(c, -0.11, 0.165, 0.13, '#3ae0c8');
      for (let i = 0; i < 6; i++) { P(c, sp.belly, -0.245 + i * 0.046, 0.112, -0.207 + i * 0.046, 0.112, -0.212 + i * 0.046, 0.145, -0.24 + i * 0.046, 0.145); P(c, sp.body, -0.24 + i * 0.044, 0.208, -0.203 + i * 0.044, 0.21, -0.208 + i * 0.044, 0.18, -0.235 + i * 0.044, 0.18); }
      // the topknot, weed and coral
      blob(c, grad(c, -0.25, 0, 0.18, 0, '#e87a58', '#c04430', '#7a2018'), -0.26, -0.28, -0.22, -0.345, -0.02, -0.365, 0.16, -0.335, 0.19, -0.265, -0.03, -0.25);
      blob(c, grad(c, -0.14, 0, 0.08, 0, '#f08a68', '#c84a34', '#8a281c'), -0.13, -0.34, -0.11, -0.41, -0.02, -0.425, 0.06, -0.41, 0.08, -0.335, -0.02, -0.33);
      [[0.18, -0.2, 0.5, '#3a9a6a'], [0.2, -0.08, 0.2, '#5ac88a'], [0.16, -0.26, 0.9, '#2a7a5a']].forEach(([x, y, a, q], i) => veil(c, x, y, -a + 0.3, 0.2, 0.022, q, { ph: i, tip: '#a8f0b0', a: 1, end: 0.6, lines: 0, amp: 0.16 }));
      flesh(c, arm, { top: sp.top, body: sp.body, belly: sp.belly });
      blob(c, grad(c, -0.45, 0, -0.27, 0, sp.belly, sp.body, sp.top), -0.45, 0.27, -0.36, 0.235, -0.28, 0.26, -0.27, 0.34, -0.34, 0.375, -0.44, 0.36);
      [0.285, 0.312, 0.338].forEach(y => line(c, shade(sp.top, 0.6), 0.008, -0.44, y, -0.41, y - 0.004, -0.37, y + 0.004));
      for (let i = 0; i < 10; i++) { const x = -0.6 + ((i * 47) % 120) / 100; const y = -0.34 + ((i * 29) % 66) / 100; if (Math.abs(x) > 0.32) blob(c, i % 2 ? sp.body : sp.top, x - 0.02, y, x, y - 0.018, x + 0.02, y, x, y + 0.016); }
    };
    return A;
  };

  const f = W.brush.row('rapanui');
  const fish = [
    f('ratipi', 1, ['Easter Island Butterflyfish', 'Cá Bướm Đảo Phục Sinh'], [0.05, 0.3], ['#5a6a90', '#e8ecf8', '#ffffff', '#ffd04a', '#fff0a0']),
    f('radamsel', 1, ['Rapa Nui Damselfish', 'Cá Thia Rapa Nui'], [0.03, 0.2], ['#0f1a4a', '#2a4a9a', '#8ab0f0', '#1a2a6a', '#5a8ae0']),
    f('rananue', 1, ['Nanue Sea Chub', 'Cá Nanue Vàng'], [0.3, 3], ['#e8a800', '#ffd42a', '#fff4a8', '#f0b800', '#ffe87a']),
    f('rachuon', 1, ['Easter Flying Fish', 'Cá Chuồn Phục Sinh'], [0.1, 0.6], ['#1a3a8a', '#5a9ae8', '#f0faff', '#4a8ae0', '#c8ecff']),
    f('rasoldier', 1, ['Pacific Soldierfish', 'Cá Sơn Đá Lính'], [0.1, 0.6], ['#b8141e', '#f0444a', '#ffc0b8', '#e8283a', '#ffb0a8']),
    f('ramoi', 1, ['Island Scad', 'Cá Nục Đảo'], [0.05, 0.5], ['#1a5a8a', '#a8d0e8', '#ffffff', '#8ab0c8', '#e0f0f8']),
    f('rawrasse', 2, ['Femininus Wrasse', 'Cá Bàng Chài Phục Sinh'], [0.1, 0.7], ['#1a4ab0', '#3a8af0', '#a8f0e8', '#ff7a3a', '#ffd86a']),
    f('ranoc', 2, ['White-spotted Puffer', 'Cá Nóc Đốm Trắng'], [0.2, 2], ['#4a4a5a', '#8a8a9a', '#ffffff', '#c8b86a', '#f0e8b0']),
    f('ramuni', 2, ['Slipper Lobster', 'Tôm Mũ Ni'], [0.2, 1.6], ['#7a3a24', '#c8744a', '#ffd0a0', '#a85a38', '#ffc89a']),
    f('rakhoai', 2, ['Sweet Potato Fish', 'Cá Khoai Lang'], [0.2, 1.8], ['#8a2a5a', '#c8508a', '#f0a0c8', '#4aa85a', '#c8f08a']),
    f('ratrung', 2, ['Tern Egg Fish', 'Cá Trứng Chim Nhạn'], [0.05, 0.4], ['#d8b890', '#fff0dc', '#ffffff', '#5a9ad8', '#d8f0ff']),
    f('rapukao', 3, ['Topknot Fish', 'Cá Mũ Pukao'], [0.6, 5], ['#7a7a84', '#b8b4b0', '#f0ece0', '#d85a40', '#ffc0a0']),
    f('ratoromiro', 3, ['Toromiro Blossom Fish', 'Cá Hoa Toromiro'], [0.2, 2], ['#e8901a', '#ffca3a', '#fff8c0', '#4a9a4a', '#c8f08a'], {}, { ph: ['day', 'dawn'], or: { wx: ['clear', 'rainbow'] } }),
    f('raamber', 3, ['Yellowtail Amberjack', 'Cá Cam Đuôi Vàng'], [4, 45], ['#1f4a7a', '#8ab4d0', '#ffffff', '#e8b83a', '#ffe88a']),
    f('rakhacda', 3, ['Petroglyph Fish', 'Cá Khắc Đá'], [1, 9], ['#6a5e62', '#a89a94', '#d8ccc0', '#a89a94', '#e0d4c8']),
    f('ratrumpet', 3, ['Golden Trumpetfish', 'Cá Kèn Vàng'], [0.3, 3], ['#e0a010', '#ffd02a', '#fff0a0', '#f0b82a', '#fff0a8']),
    f('ratomhum', 4, ['Rapa Nui Spiny Lobster', 'Tôm Hùm Gai Rapa Nui'], [1, 7], ['#7a1a2a', '#d8443a', '#ffc08a', '#e85a4a', '#ffc89a'], { aura: '#ffb08a' }, { ph: ['night', 'dusk', 'dawn'] }),
    f('raca', 4, ['Galapagos Shark', 'Cá Mập Galapagos'], [40, 190], ['#4a5868', '#8a9cb0', '#f4f8fc', '#4e5e70', '#8a9cb0'], { aura: '#a8c8e8' }),
    f('ramoai', 4, ['Moai Fish', 'Cá Moai'], [8, 60], ['#5e5a5c', '#98928e', '#ccc4b8', '#4ab0a0', '#c8fff0'], { aura: '#c8e8d8' }),
    f('rachimdien', 4, ['Frigatebird Fish', 'Cá Chim Cốc Biển'], [1, 6], ['#141826', '#2c3448', '#5a6a8a', '#1c2234', '#6a80a8'], { aura: '#ff8a8a' }, { wx: ['wind', 'clear', 'storm', 'rainbow'] }),
    f('rachuco', 4, ['Rongorongo Fish', 'Cá Chữ Cổ Rongorongo'], [2, 12], ['#4a2414', '#8a4e2a', '#c88a54', '#d8944a', '#ffe0a0'], { aura: '#ffd87a' }),
    f('rabirdman', 5, ['Tangata Manu, the Birdman', 'Người Chim Tangata Manu'], [40, 90], ['#1a4a6a', '#2a9ab0', '#d8fff0', '#2a3a6a', '#7ab0e8'], { scales: '#123a58', aura: '#ffd08a' }, { ph: ['dawn'], or: { wx: ['wind', 'clear'] } }),
    f('raduoisao', 5, ['Wayfinder Star Ray', 'Đuối Sao Dẫn Đường'], [200, 900], ['#0c1440', '#24408a', '#7aa8f0', '#4a7ad8', '#c8e0ff'], { aura: '#c8dcff' }, { ph: ['night'], or: { wx: ['meteor'] } }),
    f('ravoida', 5, ['Sleeping Stone Whale', 'Cá Voi Đá Ngủ Quên'], [6000, 20000], ['#5a5a5e', '#8e8c88', '#c8c4b8', '#6a6a6e', '#b8b4a8'], { sz: 1.7, aura: '#c8e8b8' }, { ph: ['dusk', 'dawn'], or: { wx: ['fog', 'rain'] } }),
    f('rabinhminh', 5, ['Tongariki Sunrise Fish', 'Cá Bình Minh Tongariki'], [15, 60], ['#ff6a3a', '#ffc83a', '#fff4b0', '#ff7a3a', '#ffe88a'], { aura: '#ffd88a' }, { ph: ['dawn', 'day'], wx: ['clear', 'rainbow', 'wind'] }),
    { ...f('ragiant', 6, ['The Moai Awakened', 'Moai Thức Giấc'], [8000, 30000], ['#4a464c', '#8a8480', '#c8c0b2', '#1f8a80', '#8af0d8'], { sz: 2.6, aura: '#5af0d8' }), sk: 'quake' },
  ];
  W.add({
    maps: {
      rapanui: {
        icon: '🗿', n: ['Easter Island', 'Đảo Phục Sinh'], d: ['Stone giants watch over the loneliest sea on Earth', 'Những người khổng lồ đá canh vùng biển cô độc nhất thế giới'],
        wx: [['clear', 34], ['wind', 20], ['rain', 12], ['fog', 10], ['meteor', 9], ['storm', 8], ['rainbow', 7]],
        feat: ['🗿', 'Keeper of the Moai', 'Người Canh Moai'], track: 'boss-cu',
        water: { night: ['#34548e', '#1a3268', '#0e1c46', '#070f2a'], dawn: ['#ffc8a0', '#c090a0', '#4a7098', '#203e68'], day: ['#a8e4ec', '#4aaed0', '#1f74aa', '#104674'], dusk: ['#ff9e68', '#b8607a', '#4a4080', '#1a1c4c'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.rabirdman': 'Races in at dawn, or on clear and windy days', 'perk.raduoisao': 'Shows the way at night, or while stars are falling', 'perk.ravoida': 'Stirs at dawn and dusk, or in mist and rain', 'perk.rabinhminh': 'Rises with the sun on fair or windy mornings and days' },
      vi: { 'perk.rabirdman': 'Đua tới lúc bình minh hoặc khi trời quang, có gió', 'perk.raduoisao': 'Dẫn đường vào ban đêm hoặc khi có mưa sao băng', 'perk.ravoida': 'Cựa mình lúc bình minh, hoàng hôn hoặc khi mưa, có sương', 'perk.rabinhminh': 'Mọc cùng mặt trời vào bình minh và ban ngày khi trời đẹp hoặc có gió' },
    },
    art,
    swim: { raduoisao: ['ray', 0.04, 0.6, 1], rabirdman: ['body', 0.028, 0.5, 0.8], ravoida: ['body', 0.018, 0.55, 0.7], rabinhminh: ['bob', 0.03], ragiant: ['body', 0.028, 0.6, 0.8], ramoai: ['bob', 0.025], rapukao: ['bob', 0.03], rakhoai: ['bob', 0.03], ratrung: ['bob', 0.03] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

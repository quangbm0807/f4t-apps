// Pixel Fishing: kinds of fish and weather spirits shared by the landmark packs (world-angkor.js and later). On top of world-brush.js.
//   W.brush.kinds(h) -> { fish(kind, D), bars, spots, runs, both, whisk, flat, spirit(kind, body, D, own) }
//   W.brush.spirits(f, prefix, L) -> the nine rows of a map's weather spirits, one for every weather mutation, so the map
//   needs every one of these weathers in its wx: rainbow, storm, snow, aurora, meteor, fog, petals, firefly/firework/lantern, sand
//   W.brush.land -> scenery helpers
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush) require('./world-brush.js');
  const { AMB, poly, blob, mix } = W.brush.scene;
  const fin = (a, b, h, lean, n) => [a, b, h, lean, n];
  const BASE = {
    perch: { p: 'oval', h: 0.15, x: [-0.4, 0.26], tail: ['fork', 0.16, 0.14], dor: [fin(0.24, 0.56, 0.1, 0.35, 10), fin(0.58, 0.86, 0.09, 0.6, 9)], anal: [fin(0.6, 0.86, 0.08, 0.6, 7)], pel: [0.34, 0.1], pec: [0.28, -0.2, 0.12], eye: [0.13, 0.32, 0.024] },
    snapper: { p: [[0, 0.1], [0.07, 0.5], [0.22, 0.95], [0.4, 1], [0.64, 0.72], [0.86, 0.32], [1, 0.24]], h: 0.165, x: [-0.4, 0.26], tail: ['fork', 0.17, 0.15], dor: [fin(0.22, 0.86, 0.09, 0.45, 15)], anal: [fin(0.62, 0.85, 0.08, 0.6, 7)], pel: [0.33, 0.11], pec: [0.28, -0.25, 0.15], eye: [0.14, 0.36, 0.024], sa: 0.4 },
    disc: { p: 'disc', h: 0.21, x: [-0.38, 0.25], tail: ['cut', 0.14, 0.12], dor: [fin(0.22, 0.92, 0.075, 0.55, 15)], anal: [fin(0.46, 0.92, 0.07, 0.55, 11)], pel: [0.34, 0.1], pec: [0.29, -0.1, 0.11], eye: [0.14, 0.32, 0.023] },
    carp: { p: 'long', h: 0.135, x: [-0.42, 0.27], tail: ['fork', 0.17, 0.15], dor: [fin(0.38, 0.72, 0.1, 0.5, 13)], anal: [fin(0.72, 0.84, 0.08, 0.6, 6)], pel: [0.46, 0.09], pec: [0.27, -0.5, 0.12], eye: [0.12, 0.25, 0.021], sa: 0.6, rows: 7 },
    barb: { p: 'oval', h: 0.15, x: [-0.4, 0.26], tail: ['fork', 0.18, 0.16], dor: [fin(0.4, 0.58, 0.13, 0.5, 9)], anal: [fin(0.68, 0.84, 0.08, 0.6, 7)], pel: [0.44, 0.1], pec: [0.27, -0.4, 0.11], eye: [0.13, 0.22, 0.022], sa: 0.65, rows: 7 },
    trout: { p: 'long', h: 0.112, x: [-0.44, 0.3], tail: ['cut', 0.15, 0.12], dor: [fin(0.42, 0.57, 0.09, 0.5, 9), fin(0.8, 0.85, 0.035, 0.9, 3)], anal: [fin(0.7, 0.82, 0.07, 0.6, 7)], pel: [0.52, 0.08], pec: [0.25, -0.5, 0.11], eye: [0.11, 0.28, 0.019], rows: 12, sa: 0.2, mouth: [0.08, 0.015] },
    cat: { p: 'cat', h: 0.115, x: [-0.42, 0.26], tail: ['fork', 0.17, 0.13], dor: [fin(0.27, 0.38, 0.13, 0.4, 6), fin(0.74, 0.82, 0.04, 0.8, 3)], anal: [fin(0.6, 0.84, 0.07, 0.6, 10)], pel: [0.5, 0.08], pec: [0.24, -0.45, 0.13], eye: [0.12, 0.42, 0.016], sc: 0 },
    eel: { p: 'eel', h: 0.055, x: [-0.46, 0.46], wave: 0.07, dor: [fin(0.22, 0.99, 0.04, 0.6, 30)], anal: [fin(0.45, 0.99, 0.035, 0.6, 22)], pec: [0.17, -0.2, 0.07], eye: [0.08, 0.35, 0.015], sc: 0, gill: 0.16 },
    tuna: { p: 'tuna', h: 0.14, x: [-0.44, 0.28], tail: ['lune', 0.17, 0.2], dor: [[0.3, 0.46, 0.1, 0.5, 8, , , 0.8], [0.54, 0.66, 0.12, 0.9, 6, , , 0.9]], anal: [[0.6, 0.7, 0.11, 0.9, 6, , , 0.9]], pel: [0.34, 0.07], pec: [0.27, -0.1, 0.17], eye: [0.13, 0.12, 0.022, '#f0f4ff'], sc: 0 },
    jack: { p: [[0, 0.12], [0.06, 0.52], [0.2, 0.92], [0.38, 1], [0.62, 0.74], [0.86, 0.2], [1, 0.1]], h: 0.155, x: [-0.4, 0.27], tail: ['lune', 0.17, 0.18], dor: [fin(0.28, 0.42, 0.06, 0.4, 6), [0.46, 0.92, 0.12, 0.8, 14, , , 0.9]], anal: [[0.5, 0.92, 0.1, 0.8, 12, , , 0.9]], pec: [0.29, -0.15, 0.17], pel: [0.34, 0.06], eye: [0.12, 0.26, 0.026], sa: 0.2, rows: 12 },
    herring: { p: 'long', h: 0.09, x: [-0.4, 0.28], tail: ['fork', 0.16, 0.13], dor: [fin(0.42, 0.56, 0.07, 0.5, 8)], anal: [fin(0.72, 0.86, 0.045, 0.6, 7)], pel: [0.5, 0.05], pec: [0.23, -0.5, 0.08], eye: [0.12, 0.18, 0.023, '#f0f4ff'], sa: 0.35, rows: 9 },
    goby: { p: 'blunt', h: 0.095, x: [-0.38, 0.26], tail: ['round', 0.16, 0.1], dor: [fin(0.27, 0.42, 0.11, 0.4, 6), fin(0.46, 0.86, 0.08, 0.6, 12)], anal: [fin(0.55, 0.86, 0.06, 0.6, 9)], pel: [0.28, 0.08], pec: [0.26, -0.15, 0.13], eye: [0.11, 0.62, 0.026], sa: 0.2 },
    grouper: { p: 'blunt', h: 0.165, x: [-0.42, 0.25], tail: ['round', 0.17, 0.14], dor: [fin(0.24, 0.88, 0.095, 0.45, 17)], anal: [fin(0.64, 0.87, 0.09, 0.6, 8)], pel: [0.34, 0.12], pec: [0.29, -0.3, 0.15], eye: [0.13, 0.48, 0.022], rows: 13, mouth: [0.12, 0.03] },
    cod: { p: 'long', h: 0.125, x: [-0.44, 0.3], tail: ['cut', 0.13, 0.1], dor: [fin(0.26, 0.4, 0.09, 0.5, 7), fin(0.43, 0.62, 0.075, 0.5, 9), fin(0.65, 0.84, 0.06, 0.5, 8)], anal: [fin(0.46, 0.64, 0.065, 0.5, 8), fin(0.67, 0.84, 0.055, 0.5, 7)], pel: [0.24, 0.09], pec: [0.27, -0.15, 0.12], eye: [0.12, 0.35, 0.024], rows: 13, sa: 0.18, mouth: [0.08, 0.02] },
    needle: { p: [[0, 0.06], [0.2, 0.16], [0.3, 0.75], [0.42, 1], [0.74, 0.9], [0.92, 0.45], [1, 0.3]], h: 0.055, x: [-0.6, 0.34], tail: ['fork', 0.13, 0.1], dor: [[0.72, 0.92, 0.07, 0.8, 9, , , 0.8]], anal: [[0.72, 0.92, 0.07, 0.8, 9, , , 0.8]], pel: [0.58, 0.05], pec: [0.36, -0.1, 0.07], eye: [0.275, 0.25, 0.019], sc: 0, gill: 0.33, mouth: [0.24, 0.0] },
    puffer: { p: [[0, 0.16], [0.08, 0.5], [0.25, 0.92], [0.45, 1], [0.68, 0.66], [0.86, 0.26], [1, 0.2]], h: 0.18, x: [-0.36, 0.26], tail: ['round', 0.15, 0.09], dor: [fin(0.7, 0.82, 0.09, 0.8, 6)], anal: [fin(0.72, 0.83, 0.08, 0.8, 6)], pec: [0.36, -0.05, 0.13], eye: [0.17, 0.5, 0.032], sc: 0, gill: 0, mouth: [0.03, 0] },
    shark: { p: [[0, 0.08], [0.1, 0.48], [0.26, 0.92], [0.4, 1], [0.66, 0.56], [0.88, 0.2], [1, 0.14]], h: 0.105, x: [-0.5, 0.34], dor: [[0.38, 0.53, 0.16, 0.9, 5, , , 0.95], [0.76, 0.83, 0.05, 0.9, 3, , , 0.9]], anal: [[0.76, 0.83, 0.05, 0.9, 3, , , 0.9]], pel: [0.64, 0.08], pec: [0.31, -0.5, 0.22], eye: [0.12, 0.3, 0.016, '#c8d8e0'], sc: 0, gill: 0, mouth: [0.1, 0.035] },
  };

  const kinds = h => {
    const B = W.brush.make(h);
    const { grad, shade, put, star, gem, bloom, leaf, real, vein } = B;
    const { rgba, at, off, through, flesh, fan, veil, ridge, dot, lamp, sparks } = h;
    // the toolkit's line wants 3, 5, 7… points (curves); with 2 or 4 this one draws it straight
    const line = (c, col, w, ...p) => {
      if (p.length % 4 === 2) return h.line(c, col, w, ...p);
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.stroke();
    };
    // the toothed tail and gill slits every shark has
    const sharkTail = sp => (c, T) => { const [x, y] = T(1, 0); blob(c, grad(c, x, 0, x + 0.28, 0, sp.fin, sp.tip), x - 0.05, y - 0.016, x + 0.09, y - 0.07, x + 0.28, y - 0.22, x + 0.21, y - 0.06, x + 0.1, y + 0.01, x + 0.13, y + 0.1, x + 0.03, y + 0.045, x - 0.05, y + 0.016); };
    const gills = (c, M, col) => { for (let i = 0; i < 5; i++) line(c, rgba(col, 0.55), 0.008, ...M.T(0.235 + i * 0.016, 0.3), ...M.T(0.243 + i * 0.016, -0.05), ...M.T(0.235 + i * 0.016, -0.4)); };
    const fish = (kind, D = {}) => (c, sp) => real(c, sp, { ...BASE[kind], ...D, ...(kind === 'shark' ? { under: (g, T) => { if (D.under) D.under(g, T); sharkTail(sp)(g, T); }, over: (g, M) => { gills(g, M, shade(sp.top, 0.5)); if (D.over) D.over(g, M); } } : {}) });
    // markings for D.marks: each returns M => …; both(a, b, …) puts several together
    const bars = (n, t0, t1, w, col, k0 = 1, k1 = -1) => M => { for (let i = 0; i < n; i++) M.bar(t0 + ((t1 - t0) * i) / Math.max(1, n - 1), w, Array.isArray(col) ? col[i % col.length] : col, k0, k1); };
    const spots = (n, r, col, k0 = 0.9, k1 = -0.4, t0 = 0.26, t1 = 0.98) => M => { for (let i = 0; i < n; i++) { const [x, y] = M.T(t0 + ((i * 0.618) % 1) * (t1 - t0), k0 + ((k1 - k0) * i) / n); const q = r * (0.75 + ((i * 7) % 5) * 0.12); dot(M.c, x, y, q, q * 0.82, Array.isArray(col) ? col[i % col.length] : col); } };
    const runs = (...L) => M => L.forEach(([k, w, col, t0 = 0.24, t1 = 1]) => M.run(col, w, k, t0, t1));
    const both = (...L) => M => L.forEach(f => f(M));
    const whisk = (col, x = -0.4, y = 0.04, l = 1) => c => [[-0.1, 0.05], [-0.05, 0.11], [0.02, 0.13]].forEach(([dx, dy], i) => line(c, col, 0.01, x + i * 0.015, y, x + i * 0.015 + dx * 0.6 * l, y + dy * 0.4 * l, x + i * 0.015 + dx * l, y + dy * l));
    // a flatfish seen from above, both eyes on one side
    const flat = (D = {}) => (c, sp) => {
      const S = through([[-0.4, 0.0, 0.05], [-0.3, 0.0, 0.13], [-0.1, 0.0, 0.2], [0.1, 0.0, 0.16], [0.26, 0.0, 0.05]], 100);
      B.tail(c, S[99], 'round', 0.17, 0.1, sp.fin, sp.tip);
      [1, -1].forEach(side => ridge(c, S, 0.12, 0.95, u => 0.075 * Math.sin(Math.PI * (0.1 + 0.85 * u)), sp.fin, { side, rays: 26, tip: sp.tip, ta: 0.95, cut: 0.1 }));
      flesh(c, S, { ...sp, belly: sp.body });
      for (let i = 0; i < 26; i++) { const [x, y] = off(at(S, 0.2 + ((i * 0.618) % 1) * 0.75), 0.8 - (i / 26) * 1.6); const r = 0.012 + (i % 4) * 0.006; dot(c, x, y, r, r * 0.8, (D.dots || [rgba(sp.top, 0.6), rgba(sp.belly, 0.5)])[i % 2]); }
      line(c, rgba(sp.top, 0.7), 0.008, -0.3, 0.02, -0.18, -0.05, 0.0, 0.0, 0.25, 0.0);
      [[-0.31, -0.05], [-0.27, 0.03]].forEach(([x, y]) => { dot(c, x, y, 0.028, 0.026, shade(sp.top, 0.8)); dot(c, x, y, 0.02, 0.019, '#ffe08a'); dot(c, x - 0.004, y, 0.011, 0.012, '#14101c'); });
      line(c, shade(sp.top, 0.5), 0.01, -0.4, 0.02, -0.37, 0.05, -0.33, 0.05);
      fan(c, -0.18, 0.04, 0.9, 0.2, 0.11, sp.fin, { n: 5, tip: sp.tip, ta: 0.9 });
    };

    // ---------------------------------------------------------- weather spirits: a fish of the map dressed in the sky
    const RB = ['#ff5a6a', '#ff9a3a', '#ffe04a', '#4ad07a', '#4aa8ff', '#a86aff'];
    const cloud = (c, x, y, s, q, lo) => { [[-0.09, 0.012, 0.05], [-0.03, -0.022, 0.062], [0.045, -0.012, 0.055], [0.1, 0.015, 0.042], [0, 0.02, 0.07]].forEach(([dx, dy, r]) => dot(c, x + dx * s, y + dy * s + 0.012 * s, r * s, r * s * 0.8, lo)); [[-0.09, 0.012, 0.045], [-0.03, -0.022, 0.056], [0.045, -0.012, 0.049], [0.1, 0.015, 0.036], [0, 0.012, 0.06]].forEach(([dx, dy, r]) => dot(c, x + dx * s, y + dy * s, r * s, r * s * 0.78, q)); };
    const flake = (c, x, y, r, col = '#ffffff') => { for (let k = 0; k < 3; k++) { const u = Math.cos(k * 1.047 + 0.3) * r; const v = Math.sin(k * 1.047 + 0.3) * r; line(c, col, r * 0.2, x - u, y - v, x, y, x + u, y + v); } dot(c, x, y, r * 0.22, r * 0.22, col); };
    const bolt = (c, x, y, s, a = 0) => put(c, x, y, a, s, () => { c.fillStyle = '#fff6a0'; c.strokeStyle = '#ffb81a'; c.lineWidth = 0.022; c.beginPath(); [0.02, -0.1, -0.05, 0.01, -0.005, 0.01, -0.03, 0.1, 0.055, -0.02, 0.01, -0.02, 0.05, -0.1].forEach((v, i, L) => i % 2 || c.lineTo(v, L[i + 1])); c.closePath(); c.stroke(); c.fill(); });
    const endOf = D => (D.x || [-0.42, 0.28])[1];
    const S = {
      rainbow: {
        under: (c, sp, X) => { RB.forEach((q, i) => veil(c, X - 0.03, -0.05 + i * 0.02, -0.62 + i * 0.25, 0.36 - Math.abs(i - 2.5) * 0.025, 0.05, q, { ph: i, tip: '#ffffff', a: 0.95, end: 0.25, lines: 1, amp: 0.1 })); },
        marks: M => RB.forEach((q, i) => M.run(rgba(q, 0.72), 0.034, 0.78 - i * 0.27, 0.27, 1)),
        over: c => { cloud(c, -0.3, 0.24, 1, '#ffffff', '#c8dcf4'); cloud(c, 0.42, 0.27, 0.8, '#ffffff', '#c8dcf4'); sparks(c, [[-0.45, -0.22, 0.036], [0.05, -0.29, 0.034]], '#ffe88a'); },
      },
      thunder: {
        under: (c, sp, X) => { [-0.6, 0, 0.6].forEach(a => put(c, X - 0.02, 0, a, 1, () => poly(c, '#ffd83a', 0, -0.035, 0.13, -0.045, 0.1, -0.012, 0.27, -0.02, 0.12, 0.05, 0.15, 0.015, 0, 0.035))); },
        marks: M => { const p = []; for (let i = 0; i <= 8; i++) p.push(...M.T(0.28 + i * 0.085, i % 2 ? 0.45 : -0.2)); vein(M.c, '#ffc81a', '#fffce0', 0.012, ...p); },
        over: c => { cloud(c, 0.02, -0.265, 1.25, '#8a94c8', '#4a5290'); bolt(c, -0.32, -0.23, 0.95, 0.2); bolt(c, 0.36, 0.23, 0.95, -0.2); bolt(c, 0.2, -0.17, 0.6, 0.1); },
      },
      frost: {
        under: (c, sp, X) => { [-0.75, -0.38, 0, 0.38, 0.75].forEach((a, i) => put(c, X - 0.02, 0, a, 1, () => { const l = 0.3 - Math.abs(i - 2) * 0.04; poly(c, grad(c, 0, 0, l, 0, '#8ad8ff', '#ffffff'), 0, -0.022, l * 0.7, -0.036, l, 0, l * 0.7, 0.036, 0, 0.022); line(c, '#ffffff', 0.007, 0.02, 0, l * 0.5, 0, l * 0.9, 0); })); },
        marks: M => { for (let i = 0; i < 9; i++) dot(M.c, ...M.T(0.28 + i * 0.085, 0.95), 0.05, 0.04 + (i % 3) * 0.012, 'rgba(255,255,255,.88)'); },
        over: (c, sp, M) => { for (let i = 0; i < 5; i++) { const [x, y] = M.T(0.3 + i * 0.12, 0.95); put(c, x, y, -1.57 + 0.3 + i * 0.06, 1, () => { const l = 0.13 - Math.abs(i - 1.5) * 0.02; poly(c, grad(c, 0, 0, l, 0, '#7accff', '#ffffff'), 0, -0.024, l * 0.6, -0.026, l, 0, l * 0.6, 0.026, 0, 0.024); }); } [[-0.47, -0.2, 0.05], [0.4, -0.25, 0.045], [-0.2, 0.28, 0.04], [0.45, 0.26, 0.036]].forEach(p => flake(c, ...p)); },
      },
      aurora: {
        under: (c, sp, X) => { ['#4affa8', '#3ae0e0', '#6a9aff', '#b06aff'].forEach((q, i) => { veil(c, -0.16 + i * 0.1, -0.04, -1.25 + i * 0.12, 0.32, 0.075, q, { ph: i * 1.3, tip: '#e8fff8', a: 0.85, end: 0.4, lines: 4, amp: 0.12 }); veil(c, X - 0.03, -0.03 + i * 0.02, -0.42 + i * 0.28, 0.36, 0.055, q, { ph: i, tip: '#e8fff8', a: 0.92, end: 0.3, lines: 3, amp: 0.12 }); }); },
        marks: M => { [['#5affb0', 0.5], ['#4ad8f0', 0.15], ['#b88aff', -0.2]].forEach(([q, k]) => M.run(rgba(q, 0.7), 0.03, u => k + Math.sin(u * 9 + k * 6) * 0.16, 0.26, 1)); },
        over: c => sparks(c, [[-0.46, -0.22, 0.038], [0.5, -0.27, 0.034], [-0.1, 0.27, 0.034], [0.42, 0.26, 0.036]], '#a8ffe0'),
      },
      comet: {
        under: (c, sp, X) => { lamp(c, -0.1, 0, 0.4, '#c8a8ff'); ['#6a4aff', '#ff7ad0', '#ffb04a', '#fff0a0', '#ff7ad0', '#6a4aff'].forEach((q, i) => veil(c, X - 0.05, -0.05 + i * 0.02, -0.34 + i * 0.136, 0.45 - Math.abs(i - 2.5) * 0.045, 0.045, q, { ph: i, tip: '#ffffff', a: 0.95, end: 0, lines: 1, amp: 0.06 })); },
        marks: M => { for (let i = 0; i < 9; i++) star(M.c, ...M.T(0.3 + ((i * 0.618) % 1) * 0.65, 0.7 - i * 0.16), 0.022 + (i % 3) * 0.006, '#fff4b0', i); },
        over: c => { [[0.5, -0.21, 0.04], [0.6, 0.13, 0.028], [-0.42, -0.25, 0.032], [-0.3, 0.25, 0.026]].forEach(([x, y, r]) => star(c, x, y, r, '#ffe88a', 0.3)); sparks(c, [[0.3, -0.28, 0.034], [0.4, 0.26, 0.034]], '#ffffff'); },
      },
      ghost: {
        under: (c, sp, X) => { for (let i = 0; i < 5; i++) veil(c, X - 0.06, -0.05 + i * 0.025, -0.5 + i * 0.25, 0.4 - Math.abs(i - 2) * 0.03, 0.06, i % 2 ? '#ffffff' : '#c0d4f0', { ph: i * 1.6, tip: '#ffffff', a: 0.62, end: 0, lines: 0, amp: 0.2 }); },
        marks: M => { [0.4, 0.62, 0.84].forEach((t, i) => M.bar(t, 0.05, `rgba(255,255,255,${0.35 + i * 0.12})`)); },
        over: c => { [[-0.42, 0.22, 1], [0.1, 0.27, 1.3], [0.44, -0.2, 0.8]].forEach(([x, y, s]) => { c.save(); c.globalAlpha *= 0.62; cloud(c, x, y, s, '#ffffff', '#c8d8f0'); c.restore(); }); [[-0.5, -0.12], [-0.12, -0.27], [0.26, -0.26]].forEach(([x, y]) => { lamp(c, x, y, 0.08, '#b8e8ff'); dot(c, x, y, 0.014, 0.014, '#ffffff'); }); },
      },
      blossom: {
        under: (c, sp, X, o) => { [-0.7, -0.25, 0.25, 0.7].forEach((a, i) => leaf(c, X - 0.02, 0, a, 0.3 - (i % 3 ? 0 : 0.04), 0.06, o.petal[0], o.petal[1])); },
        marks: M => { for (let i = 0; i < 7; i++) dot(M.c, ...M.T(0.3 + i * 0.1, i % 2 ? 0.4 : -0.1), 0.03, 0.02, 'rgba(255,255,255,.45)'); },
        over: (c, sp, M, o) => { [[0.3, 0.92, 0.07], [0.44, 1.05, 0.08], [0.6, 0.95, 0.062]].forEach(([t, k, r]) => bloom(c, ...M.T(t, k), r, o.petal[0], o.petal[2], o.petal[3] || 5)); [[-0.48, -0.16, 0.6], [-0.3, 0.25, -0.5], [0.14, 0.28, 0.9], [0.44, -0.24, 2], [0.5, 0.2, 1.2]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.075, 0.024, o.petal[0], o.petal[1])); },
      },
      lantern: {
        under: (c, sp, X) => { for (let i = 0; i < 5; i++) veil(c, X - 0.03, -0.04 + i * 0.02, -0.5 + i * 0.25, 0.32, 0.048, i % 2 ? '#ffb03a' : '#ff7a3a', { ph: i, tip: '#fff4b0', a: 0.95, end: 0.3, lines: 2, amp: 0.1 }); },
        marks: M => { for (let i = 0; i < 9; i++) { const [x, y] = M.T(0.3 + i * 0.08, 0.05 + (i % 2 ? 0.2 : -0.15)); lamp(M.c, x, y, 0.055, '#ffe06a'); dot(M.c, x, y, 0.017, 0.017, '#fffbe0'); } },
        over: (c, sp, M, o) => { const [x, y] = M.T(0.2, 0.95); line(c, shade(sp.top, 0.8), 0.014, x, y, x - 0.1, y - 0.16, x - 0.26, y - 0.09); lamp(c, x - 0.26, y + 0.0, 0.17, '#ffc85a'); if (o.lamp) o.lamp(c, x - 0.26, y - 0.02); else { dot(c, x - 0.26, y - 0.015, 0.05, 0.062, '#ff7a3a'); dot(c, x - 0.262, y - 0.015, 0.034, 0.048, '#ffe88a'); line(c, '#b8402a', 0.014, x - 0.29, y - 0.075, x - 0.26, y - 0.08, x - 0.23, y - 0.075); line(c, '#b8402a', 0.012, x - 0.285, y + 0.045, x - 0.26, y + 0.05, x - 0.235, y + 0.045); } [[0.4, -0.22], [0.5, 0.2], [0.1, 0.27], [-0.2, 0.26]].forEach(([u, v]) => { lamp(c, u, v, 0.07, '#ffe06a'); dot(c, u, v, 0.013, 0.013, '#fffbe0'); }); },
      },
      golden: {
        under: (c, sp, X) => { fan(c, X - 0.02, 0, -0.75, 0.75, 0.26, '#e8a02a', { n: 9, tip: '#fff0b0', ta: 1, notch: 0.12, root: 0.03 }); },
        marks: M => { [0.7, 0.35, 0, -0.35].forEach((k, i) => M.run(i % 2 ? 'rgba(255,248,210,.75)' : 'rgba(190,116,20,.5)', 0.014, u => k + Math.sin(u * 12 + i * 2) * 0.13, 0.27, 1)); },
        over: (c, sp, M) => { [[0.05, 0.27, 0.42], [-0.32, 0.24, 0.2], [0.42, -0.22, 0.17]].forEach(([x, y, l], i) => { [0, 1, 2].forEach(k => line(c, ['rgba(232,176,74,.85)', 'rgba(255,224,140,.9)', 'rgba(214,150,50,.7)'][k], 0.012 - k * 0.002, x - l * 0.5 + k * 0.03, y + k * 0.017, x, y - 0.022 + k * 0.017, x + l * 0.5 - k * 0.04, y + 0.006 + k * 0.017)); }); for (let i = 0; i < 12; i++) dot(c, -0.5 + ((i * 0.618) % 1) * 1.06, (i % 2 ? 1 : -1) * (0.21 + (i % 4) * 0.02), 0.009, 0.009, '#ffe08a'); gem(c, ...M.T(0.2, 0.75), 0.026, '#4ad8d0'); },
      },
    };
    // body = a kind of fish; own = { petal: [petal, tip, heart, count], lamp(c, x, y), over(c, sp, M) } for the map's own touch
    const spirit = (kind, body, D = {}, own = {}) => (c, sp) => {
      const o = { petal: ['#ff9ac8', '#ffe8f4', '#ffd04a'], ...own };
      const base = { ...BASE[body], ...D };
      const K = S[kind];
      c.save();
      if (kind === 'ghost') c.globalAlpha *= 0.9;
      real(c, sp, { ...base, tail: null,
        under: () => K.under(c, sp, endOf(base), o),
        marks: M => { K.marks(M); if (D.marks) D.marks(M); },
        over: (g, M) => { if (D.over) D.over(g, M); K.over(g, sp, M, o); if (own.over) own.over(g, sp, M); } });
      c.restore();
    };
    return { line, fish, bars, spots, runs, both, whisk, flat, spirit, cloud, flake, bolt, RB };
  };

  // the look, rarity and weather of each spirit
  const SKY = {
    rainbow: [4, ['rainbow'], ['#5a9ae0', '#e4f4ff', '#ffffff', '#ff8ab8', '#ffffff'], '#ffe88a'],
    thunder: [3, ['storm'], ['#2a2e6a', '#5a64c0', '#c8d0ff', '#ffd83a', '#fff8c0'], ''],
    frost: [3, ['snow'], ['#4a9ae0', '#a8dcff', '#ffffff', '#7accff', '#ffffff'], ''],
    aurora: [4, ['aurora'], ['#1c2a6a', '#3a5ab0', '#b8f0ff', '#4affb0', '#d8fff0'], '#7affc8'],
    comet: [4, ['meteor', 'stardust'], ['#3a2a8a', '#7a5ae0', '#ffd8f0', '#ff9a6a', '#fff0b0'], '#d8b8ff'],
    ghost: [3, ['fog'], ['#a8bcdc', '#e4eefa', '#ffffff', '#c8d8f0', '#ffffff'], ''],
    blossom: [3, ['petals', 'bloom'], ['#e87aa8', '#ffc0d8', '#fff4f8', '#ff9ac0', '#fff0f6'], ''],
    lantern: [4, ['firefly', 'firework', 'lantern'], ['#a83a2a', '#ff8a4a', '#fff0b0', '#ffb03a', '#fff4b0'], '#ffc86a'],
    golden: [3, ['sand'], ['#c8821a', '#ffcf5a', '#fff8d8', '#e8a02a', '#fff0b0'], ''],
  };
  // L = { kind: [[en, vi], [kg from, to], colours?] } for all nine
  const spirits = (f, pre, L) => Object.keys(SKY).map(k => {
    const [r, wx, q, aura] = SKY[k];
    const [n, w, own] = L[k];
    return f(`${pre}${k}`, r, n, w, own || q, aura ? { aura } : {}, { wx });
  });

  // ---------------------------------------------------------------- scenery helpers
  const land = {
    unit: E => Math.min(1.25, E.HZ / 214),
    amb: E => AMB[E.ph],
    // a run of soft hills: base colours top and bottom, height hh
    hills(c, E, x0, x1, hh, top, low, f1 = 0.02, seed = 1) {
      const a = AMB[E.ph];
      c.fillStyle = E.h.lin(c, E.HZ - hh * 1.3, E.HZ + 4, [[0, a(top)], [1, a(low)]]);
      c.beginPath();
      c.moveTo(x0, E.HZ + 5);
      for (let x = x0; x <= x1; x += 5) { const u = (x - x0) / (x1 - x0); c.lineTo(x, E.HZ - hh * Math.sin(Math.min(1, Math.min(u, 1 - u) * 5) * 1.57) * (0.72 + 0.2 * Math.sin(x * f1 + seed) + 0.12 * Math.sin(x * f1 * 2.7 + seed * 3))); }
      c.lineTo(x1, E.HZ + 5);
      c.fill();
    },
    bank(c, E, x0, x1, hh, top, low) {
      const a = AMB[E.ph];
      c.fillStyle = E.h.lin(c, E.HZ - hh, E.HZ + 9, [[0, a(top)], [1, a(low)]]);
      c.beginPath();
      c.moveTo(x0, E.HZ + 9);
      c.quadraticCurveTo(x0 + (x1 - x0) * 0.2, E.HZ - hh, (x0 + x1) / 2, E.HZ - hh);
      c.quadraticCurveTo(x1 - (x1 - x0) * 0.2, E.HZ - hh, x1, E.HZ + 9);
      c.fill();
    },
    // round trees standing on the bank
    bush(c, E, x0, x1, n, r0, cols, r, y = 0) {
      const a = AMB[E.ph];
      for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * (i + r() * 0.6)) / n; const q = r0 * (0.7 + r() * 0.6); const v = E.HZ + y - q * 0.7; E.h.ell(c, x, v, q, q * 0.85, a(cols[i % cols.length])); E.h.ell(c, x - q * 0.25, v - q * 0.3, q * 0.5, q * 0.32, E.h.rgba(a('#e8ffb0'), 0.22)); }
    },
    // lit or dark windows in a grid
    panes(c, E, x, y, w, hh, nx, ny, r, lit = '#ffdc8a', off = '#5a6a86') {
      const a = AMB[E.ph];
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { c.fillStyle = E.dark && r() < 0.72 ? lit : a(off); c.fillRect(x + (w * (i + 0.28)) / nx, y + (hh * (j + 0.24)) / ny, (w * 0.44) / nx, (hh * 0.5) / ny); }
    },
    lampAt(c, E, x, y, r, col = '#ffc86a') { if (E.dark) c.drawImage(E.h.glow(col, 64), x - r, y - r, r * 2, r * 2); },
    // a hull with its shadow; deck(c, a) paints what stands on it. Units: half-length 40
    boat(c, E, x, y, z, hull, trim, deck) {
      const a = AMB[E.ph];
      c.save();
      c.translate(x, y);
      c.scale(z, z);
      E.h.ell(c, 0, 9, 46, 4.4, 'rgba(10,30,50,.24)');
      if (deck) deck(c, a);
      blob(c, a(hull), -43, -7, -30, -1, 0, 0, 30, -1, 44, -9, 34, 7, 0, 10, -34, 7);
      c.strokeStyle = a(trim);
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(-38, -2.4);
      c.quadraticCurveTo(0, 5, 39, -4);
      c.stroke();
      c.restore();
    },
    fleet(E, L) { L.forEach(([u, dy, z, min = 0, fn]) => E.W >= min && fn(E.W * u, E.HZ + dy, z)); },
    mix, poly, blob,
  };
  Object.assign(W.brush, { kinds, spirits, land });
  if (typeof module !== 'undefined' && module.exports) module.exports = W;
})(typeof window !== 'undefined' ? window : globalThis);

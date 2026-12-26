// Pixel Fishing map pack: Antarctica (map 'antarctica', fish aq…). Tools: world-brush.js, world-kinds.js; the contract is in worlds.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush || !W.brush.kinds) require('./world-kinds.js');
  const TAU = Math.PI * 2;
  const { land: G } = W.brush;
  const { mix, poly, blob } = G;

  // ================================================================ the scene
  // one iceberg: a lit face, a blue face, a flat or a sharp top
  function berg(c, E, x, y, z, seed, sharp) {
    const { h: K } = E;
    const a = G.amb(E);
    const r = K.rng(seed);
    const w = 42 * z;
    const top = [];
    for (let i = 0; i <= 6; i++) { const u = i / 6; top.push(x - w * 0.86 + u * w * 1.72, y - (sharp ? 14 + 42 * Math.sin(Math.PI * (0.12 + u * 0.76)) * (i % 2 ? 1 : 0.7) : 24 + r() * 7) * z); }
    c.fillStyle = K.lin(c, y - 50 * z, y, [[0, a('#ffffff')], [0.6, a('#dcf2fc')], [1, a('#9ad4ec')]]);
    c.beginPath(); c.moveTo(x - w, y + 2); for (let i = 0; i < top.length; i += 2) c.lineTo(top[i], top[i + 1]); c.lineTo(x + w, y + 2); c.fill();
    c.fillStyle = K.rgba(a('#5ab4dc'), 0.5);
    c.beginPath(); c.moveTo(top[8], top[9]); c.lineTo(top[10], top[11]); c.lineTo(top[12], top[13]); c.lineTo(x + w, y + 2); c.lineTo(x + w * 0.2, y + 2); c.lineTo(x + w * 0.42, y - 12 * z); c.fill();
    c.strokeStyle = K.rgba(a('#7ac8e8'), 0.7); c.lineWidth = 0.9 * z;
    for (let i = 0; i < 3; i++) { const u = x - w * 0.6 + i * w * 0.34; c.beginPath(); c.moveTo(u, y - (18 + r() * 6) * z); c.lineTo(u + 4 * z, y - 10 * z); c.lineTo(u + 1 * z, y - 2 * z); c.stroke(); }
  }
  // a small standing penguin; chick: grey down
  function penguin(c, E, x, y, z, chick) {
    const { h: K } = E;
    const a = G.amb(E);
    K.ell(c, x, y - 6 * z, 3.7 * z, 6.2 * z, a(chick ? '#a8b0c0' : '#26304a'));
    K.ell(c, x, y - 5.4 * z, 2.6 * z, 5 * z, a(chick ? '#d8dde6' : '#ffffff'));
    K.ell(c, x, y - 12 * z, 2.6 * z, 2.7 * z, a('#26304a'));
    if (chick) K.ell(c, x, y - 11.8 * z, 1.8 * z, 1.8 * z, a('#ffffff'));
    else { K.ell(c, x - 1.7 * z, y - 10.2 * z, 0.9 * z, 1.1 * z, a('#ffc83a')); K.ell(c, x + 1.7 * z, y - 10.2 * z, 0.9 * z, 1.1 * z, a('#ffc83a')); }
    poly(c, a('#ff9a3a'), x - 0.8 * z, y - 12 * z, x + 0.8 * z, y - 12 * z, x, y - 10.4 * z);
    K.ell(c, x - 1.5 * z, y, 1.6 * z, 0.8 * z, a('#ff9a3a')); K.ell(c, x + 1.5 * z, y, 1.6 * z, 0.8 * z, a('#ff9a3a'));
  }
  function far(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    const r = K.rng(1911);
    // snow peaks with blue shadows
    [[0.12, 78, 120], [0.38, 58, 100], [0.63, 92, 130], [0.9, 70, 120], [0.26, 44, 90], [0.78, 50, 90]].forEach(([u, hh, ww], i) => {
      const x = w * u; const h0 = hh * s; const b = Math.max(ww * s, w * 0.14);
      c.fillStyle = K.lin(c, HZ - h0, HZ, [[0, a(i > 3 ? '#f8fdff' : '#eef8ff')], [1, a('#b4d8ec')]]);
      const L = [x - b, HZ + 2, x - b * 0.55, HZ - h0 * 0.42, x - b * 0.32, HZ - h0 * 0.58, x, HZ - h0, x + b * 0.2, HZ - h0 * 0.72, x + b * 0.48, HZ - h0 * 0.5, x + b, HZ + 2];
      poly(c, c.fillStyle, ...L);
      poly(c, K.rgba(a('#7aa8d0'), 0.6), x, HZ - h0, x + b * 0.2, HZ - h0 * 0.72, x + b * 0.48, HZ - h0 * 0.5, x + b, HZ + 2, x + b * 0.3, HZ + 2, x + b * 0.16, HZ - h0 * 0.36, x + b * 0.03, HZ - h0 * 0.55);
      for (let k = 0; k < 3; k++) { const q = x - b * (0.15 + r() * 0.4); const v = HZ - h0 * (0.15 + r() * 0.3); poly(c, K.rgba(a('#7a94b4'), 0.5), q, v, q + 5 * s, v - 7 * s, q + 8 * s, v + 1 * s); }
    });
  }
  function near(c, E) {
    const { W: w, HZ, h: K } = E;
    const a = G.amb(E);
    const s = G.unit(E);
    berg(c, E, w * 0.5, HZ, 0.7 * s, 5, true);
    berg(c, E, w * 0.62, HZ + 1, 1.05 * s, 9, false);
    // the ice shelf on the left with the station, a lower one on the right with the colony
    const shelf = (x0, x1, y) => {
      c.fillStyle = K.lin(c, HZ - y, HZ + 3, [[0, a('#ffffff')], [0.35, a('#e4f6ff')], [1, a('#78c0e0')]]);
      c.beginPath(); c.moveTo(x0, HZ + 3); c.lineTo(x0, HZ - y); for (let i = 1; i <= 8; i++) c.lineTo(x0 + ((x1 - x0) * i) / 8, HZ - y * (1 - (i % 2) * 0.09)); c.lineTo(x1, HZ + 3); c.fill();
      c.strokeStyle = K.rgba(a('#4aa8d4'), 0.45); c.lineWidth = 1 * s; for (let x = x0 + 9 * s; x < x1; x += 15 * s) { c.beginPath(); c.moveTo(x, HZ - y * 0.62); c.lineTo(x + 3 * s, HZ - y * 0.25); c.lineTo(x + 1 * s, HZ + 1); c.stroke(); }
    };
    const L = Math.min(w * 0.42, 330 * s);
    shelf(-10, L, 17 * s);
    const rx = w - Math.min(w * 0.27, 230 * s);
    shelf(rx, w + 10, 12 * s);
    // the station: red huts on stilts and a dome
    const z = Math.min(s, w / 400);
    const y = HZ - 16 * s;
    if (E.dark) c.drawImage(K.glow('#ffc87a', 128), L * 0.36 - 60 * z, y - 46 * z, 120 * z, 80 * z);
    const hut = (x, wd, q) => { for (let i = 0; i < 4; i++) { c.fillStyle = a('#5a6a80'); c.fillRect(x + 2 * z + (i * (wd - 6)) / 3 * z, y - 5 * z, 1.6 * z, 6 * z); } c.fillStyle = K.lin(c, y - 21 * z, y - 4 * z, [[0, a(mix(q, '#ffffff', 0.25))], [1, a(q)]]); K.rr(c, x, y - 21 * z, wd * z, 17 * z, 4 * z); c.fill(); c.fillStyle = a('#ffffff'); K.rr(c, x - 0.6 * z, y - 23 * z, (wd + 1.2) * z, 4.4 * z, 2.2 * z); c.fill(); for (let i = 0; i < Math.floor(wd / 9); i++) { c.fillStyle = E.dark ? '#ffe08a' : a('#4a6a8a'); K.rr(c, x + (4 + i * 9) * z, y - 15 * z, 5 * z, 5 * z, 1.4 * z); c.fill(); } };
    hut(L * 0.1, 46, '#e03a3a');
    hut(L * 0.1 + 52 * z, 30, '#ff8a2a');
    const dx = L * 0.1 + 100 * z;
    c.fillStyle = K.lin(c, y - 20 * z, y, [[0, a('#ffffff')], [1, a('#a8c4d8')]]); c.beginPath(); c.arc(dx, y, 14 * z, Math.PI, TAU); c.fill();
    c.strokeStyle = K.rgba(a('#7a9ab8'), 0.7); c.lineWidth = 0.8 * z; [-7, 0, 7].forEach(d => { c.beginPath(); c.moveTo(dx + d * z, y); c.quadraticCurveTo(dx + d * 0.8 * z, y - 9 * z, dx, y - 14 * z); c.stroke(); });
    c.fillStyle = a('#6a7a90'); c.fillRect(L * 0.1 + 12 * z, y - 44 * z, 1.2 * z, 22 * z); poly(c, a('#ff5a4a'), L * 0.1 + 13 * z, y - 44 * z, L * 0.1 + 24 * z, y - 41 * z, L * 0.1 + 13 * z, y - 37.6 * z);
    // the striped pole with its mirror ball
    const px = L * 0.86;
    for (let i = 0; i < 6; i++) { c.fillStyle = a(i % 2 ? '#ffffff' : '#e03a3a'); c.fillRect(px - 1.6 * s, y - (4 + i * 4) * s, 3.2 * s, 4.2 * s); }
    K.ell(c, px, y - 27 * s, 4.6 * s, 4.6 * s, a('#a8c8e0')); K.ell(c, px - 1.4 * s, y - 28.4 * s, 1.6 * s, 1.6 * s, '#ffffff');
    // the colony
    const r = K.rng(77);
    for (let i = 0; i < E.more(11); i++) penguin(c, E, rx + 14 * s + r() * (w - rx - 24 * s), HZ - (10 - (i / 11) * 7) * s, (0.85 + r() * 0.25) * s, i % 4 === 2);
    [0.6, 0.68, 0.74].forEach((u, i) => penguin(c, E, L * u, y + 2 * s, 0.9 * s, i === 1));
  }
  function front(c, E) {
    const floe = n => (x, y, z) => {
      const { h: K } = E; const a = G.amb(E);
      K.ell(c, x, y + 4 * z, 31 * z, 6 * z, K.rgba(a('#3a9ac8'), 0.55)); K.ell(c, x, y + 2 * z, 30 * z, 6 * z, a('#a0dcf2')); K.ell(c, x, y, 30 * z, 5.6 * z, a('#ffffff'));
      if (n === 9) { blob(c, a('#8a9ab0'), x - 17 * z, y - 1 * z, x - 14 * z, y - 7 * z, x - 4 * z, y - 7 * z, x + 10 * z, y - 3 * z, x + 17 * z, y - 5 * z, x + 15 * z, y, x, y + 1.6 * z); K.ell(c, x - 13 * z, y - 7 * z, 4.6 * z, 4.2 * z, a('#8a9ab0')); K.ell(c, x - 15.6 * z, y - 5.8 * z, 2.4 * z, 1.8 * z, a('#dfe6ee')); K.ell(c, x - 13.6 * z, y - 8.2 * z, 0.8 * z, 0.9 * z, '#1a2030'); } else for (let i = 0; i < n; i++) penguin(c, E, x + (-13 + i * 12) * z, y + (i % 2) * z, (1.15 - (i % 2) * 0.3) * z, i % 2 === 1);
    };
    const ship = (x, y, z) => G.boat(c, E, x, y, z, '#e03a3a', '#ffffff', (g, a) => { g.fillStyle = a('#ffffff'); g.fillRect(-4, -20, 26, 21); g.fillRect(0, -28, 17, 9); for (let i = 0; i < 4; i++) { g.fillStyle = E.dark ? '#ffe08a' : a('#4a7a9a'); g.fillRect(-1 + i * 5.6, -15, 3.6, 4); if (i < 3) g.fillRect(2 + i * 5, -25.6, 3.4, 4); } g.fillStyle = a('#ff9a2a'); g.fillRect(9, -38, 6, 11); g.fillStyle = a('#5a6a80'); g.fillRect(-15, -24, 1.4, 24); g.fillRect(-26, -16, 12, 1.2); G.lampAt(g, E, 4, -12, 34); });
    G.fleet(E, [[0.4, 46, 0.9, 0, floe(3)], [0.74, 30, 0.6, 0, ship], [0.86, 74, 0.9, 0, floe(9)], [0.16, 84, 0.7, 1000, floe(2)], [0.57, 24, 0.35, 1000, floe(0)]]);
  }

  // ================================================================ beasts
  const art = h => {
    const B = W.brush.make(h);
    const { line, fish, bars, spots, runs, both, spirit, flake } = W.brush.kinds(h);
    const { grad, rad, shade, within, put, gem, bloom, leaf, heartTail, sideFin, paddle, mermaid, trace, star } = B;
    const { rgba, at, off, flesh, fan, veil, dot, lamp, sparks, through, face } = h;
    const P = B.poly;
    const blob = B.blob;
    const ice = (c, L, y = 0, q = '#8ad8ff') => L.forEach(([x, w, l, d = 0]) => { P(c, grad(c, x - w, 0, x + w, 0, '#ffffff', '#c8f0ff', q), x - w, y, x - w * 0.8 + d * 0.6, y - l * 0.65, x + d, y - l, x + w * 0.8 + d * 0.6, y - l * 0.6, x + w, y); P(c, 'rgba(255,255,255,.75)', x - w * 0.55, y, x - w * 0.5 + d * 0.6, y - l * 0.6, x + d, y - l, x - w * 0.05, y); });
    const flakes = (c, L) => L.forEach(([x, y, r]) => [0, 1.047, 2.094].forEach(a => line(c, '#ffffff', 0.012, x - Math.cos(a) * r, y - Math.sin(a) * r, x + Math.cos(a) * r, y + Math.sin(a) * r)));
    // a penguin flying under water, head to the left
    const swimmer = o => (c, sp) => {
      if (sp.aura) lamp(c, -0.05, 0, 0.5, sp.aura);
      [[0.33, -0.02, -0.35], [0.33, 0.05, 0.35]].forEach(([x, y, a]) => leaf(c, x, y, a, 0.15, 0.05, '#ff9a3a', '#ffd08a'));
      leaf(c, 0.02, -0.08, -0.75, 0.32, 0.066, sp.top, sp.body);
      const b = () => trace(c, [-0.24, -0.16, 0.0, -0.19, 0.22, -0.11, 0.38, 0.02, 0.22, 0.14, 0.0, 0.21, -0.24, 0.16]);
      b(); c.fillStyle = grad(c, 0, -0.2, 0, 0.2, sp.top, sp.body); c.fill();
      within(c, b, () => { blob(c, '#ffffff', -0.34, 0.02, -0.1, -0.03, 0.16, 0.03, 0.36, 0.08, 0.2, 0.24, -0.1, 0.3, -0.36, 0.2); if (o.glow) blob(c, grad(c, -0.25, 0, 0.1, 0, o.glow, 'rgba(255,240,200,0)'), -0.34, 0.0, -0.1, -0.03, 0.08, 0.03, 0.0, 0.16, -0.2, 0.2); });
      dot(c, -0.28, -0.02, 0.185, 0.175, sp.top); dot(c, -0.283, -0.025, 0.173, 0.163, rad(c, -0.34, -0.1, 0.26, shade(sp.body, 1.25), sp.top));
      o.mask(c); face(c, o.look || 'smile', -0.3, -0.01, 1.05, o.iris || '#3a6aa8'); P(c, '#ff8a2a', -0.345, 0.018, -0.255, 0.018, -0.3, 0.075); P(c, '#ffc07a', -0.335, 0.02, -0.265, 0.02, -0.3, 0.045);
      leaf(c, 0.0, 0.05, 0.95, 0.3, 0.07, sp.top, sp.body); if (o.over) o.over(c); sparks(c, [[-0.52, -0.22, 0.034], [0.44, 0.22, 0.034]], sp.aura || '#c8f0ff');
    };
    // a seal: long body, two paddles, round face
    const seal = o => (c, sp) => {
      if (sp.aura) lamp(c, 0, 0, 0.52, sp.aura); [-0.45, 0.35].forEach(a => leaf(c, 0.42, 0.02, a, 0.17, 0.052, sp.fin, sp.tip));
      const S = through([[-0.3, 0.0, 0.13], [-0.12, 0.03, 0.18], [0.1, 0.05, 0.165], [0.3, 0.04, 0.085], [0.45, 0.02, 0.035]], 80); flesh(c, S, sp);
      within(c, () => h.strip(c, S, -1, 1), () => { for (let i = 0; i < 26; i++) { const [x, y] = off(at(S, 0.18 + ((i * 0.618) % 1) * 0.72), 0.85 - ((i * 0.37) % 1) * 1.1); dot(c, x, y, 0.014 + (i % 3) * 0.007, 0.011 + (i % 3) * 0.005, i % 3 ? rgba(sp.top, 0.75) : rgba('#ffffff', 0.6)); } });
      dot(c, -0.32, -0.03, 0.18, 0.165, sp.top); dot(c, -0.324, -0.034, 0.17, 0.155, rad(c, -0.39, -0.1, 0.27, shade(sp.body, 1.3), sp.body, sp.top)); dot(c, -0.355, 0.045, 0.105, 0.07, sp.belly); face(c, o.look || 'cat', -0.35, -0.03, 1.2, '#2a3a5a'); dot(c, -0.355, 0.015, 0.024, 0.017, '#2a3040');
      [-1, 1].forEach(d => [0, 0.026].forEach(k => line(c, '#ffffff', 0.007, -0.355 + d * 0.07, 0.045 + k, -0.355 + d * 0.13, 0.045 + k, -0.355 + d * 0.18, 0.06 + k * 1.5))); paddle(c, -0.12, 0.14, 1.9, 0.22, 0.12, sp.body, sp.fin); paddle(c, 0.04, 0.17, 1.2, 0.17, 0.1, sp.body, sp.fin); if (o.over) o.over(c, sp); sparks(c, [[-0.5, -0.24, 0.034], [0.3, -0.22, 0.036]], sp.aura);
    };
    const ICE = { p: [[0, 0.16], [0.08, 0.3], [0.17, 0.5], [0.26, 0.9], [0.38, 1], [0.64, 0.7], [0.86, 0.34], [1, 0.24]], eye: [0.19, 0.5, 0.026, '#c8e8ff'], sc: 0 };
    return {
      // ---- under the ice
      aqsilver: fish('herring', { h: 0.08, dor: [[0.3, 0.4, 0.05, 0.5, 5], [0.46, 0.9, 0.055, 0.6, 14]], anal: [[0.5, 0.9, 0.05, 0.6, 12]], marks: M => M.run('rgba(255,190,214,.75)', 0.014, 0.1, 0.24, 1) }),
      aqbald: fish('goby', { h: 0.1, tail: ['cut', 0.15, 0.11], marks: both(spots(20, 0.016, 'rgba(50,64,92,.6)', 0.9, -0.1), M => M.run('rgba(255,255,255,.6)', 0.014, -0.4, 0.26, 1)) }),
      aqemerald: fish('goby', { h: 0.115, marks: both(bars(6, 0.34, 0.92, 0.035, 'rgba(16,80,64,.6)', 1, -0.3), spots(12, 0.012, '#d8ffc8', 0.8, -0.5)) }),
      aqpainted: fish('perch', { h: 0.12, p: 'blunt', tail: ['round', 0.16, 0.11], eye: [0.12, 0.5, 0.026, '#ffd86a'], marks: both(bars(5, 0.34, 0.92, 0.05, ['rgba(140,30,60,.7)', 'rgba(255,220,160,.7)'], 1, -0.6), spots(10, 0.013, '#fff0c0', 0.9, -0.3)) }),
      aqkrill: (c, sp) => {
        // krill: clear pink shell, big dark eyes, feathery swimming legs, tail fan
        fan(c, 0.34, 0.06, -0.2, 1.0, 0.17, sp.fin, { n: 5, tip: sp.tip, ta: 1, notch: 0.3, root: 0.03 }); for (let i = 0; i < 6; i++) leaf(c, 0.04 + i * 0.05, 0.1 + (i < 3 ? 0.005 : -0.006 * i), 1.9 - i * 0.06, 0.12, 0.022, sp.fin, sp.tip); for (let i = 0; i < 6; i++) line(c, sp.fin, 0.011, -0.24 + i * 0.045, 0.08, -0.28 + i * 0.045, 0.16, -0.23 + i * 0.045, 0.21); [-0.13, -0.05].forEach((d, i) => line(c, sp.fin, 0.009, -0.36, -0.06, -0.22, d - 0.17, 0.02 + i * 0.1, d - 0.15));
        const S = through([[-0.38, -0.02, 0.055], [-0.26, 0.0, 0.1], [-0.1, 0.02, 0.105], [0.06, 0.0, 0.088], [0.2, 0.0, 0.07], [0.35, 0.06, 0.035]], 80); flesh(c, S, sp); within(c, () => h.strip(c, S, -1, 1), () => { [0.46, 0.57, 0.68, 0.79, 0.89].forEach(t => { const p = at(S, t); line(c, rgba(sp.top, 0.75), 0.013, ...off(p, 1), ...off(p, 0), ...off(p, -1)); }); dot(c, -0.14, -0.01, 0.08, 0.035, 'rgba(120,200,90,.55)'); for (let i = 0; i < 9; i++) dot(c, -0.05 + i * 0.045, 0.03 - i * 0.002, 0.011, 0.011, '#ff5a4a'); }); dot(c, -0.35, -0.065, 0.045, 0.047, '#1c1a30'); dot(c, -0.363, -0.08, 0.015, 0.016, '#ffffff'); dot(c, -0.29, 0.02, 0.026, 0.016, 'rgba(255,110,130,.6)'); line(c, '#8a2a3a', 0.01, -0.36, 0.01, -0.34, 0.026, -0.315, 0.02);
      },
      aqsailfin: fish('goby', { h: 0.105, dor: [[0.24, 0.36, 0.17, 0.3, 6], [0.42, 0.88, 0.12, 0.6, 14]], pec: [0.27, -0.15, 0.17], marks: both(bars(5, 0.36, 0.92, 0.04, 'rgba(90,60,40,.55)', 1, -0.4), spots(14, 0.012, 'rgba(255,240,200,.8)')), over: c => line(c, '#c8a070', 0.012, -0.37, 0.07, -0.39, 0.12, -0.36, 0.16) }),
      aqdragon: fish('eel', { h: 0.06, p: 'eel', x: [-0.44, 0.36], wave: 0.03, tail: ['round', 0.12, 0.05], dor: [[0.26, 0.98, 0.055, 0.7, 26]], anal: [[0.4, 0.98, 0.045, 0.6, 20]], marks: bars(9, 0.24, 0.96, 0.026, 'rgba(60,80,120,.55)', 1, -0.6) }),
      // ---- uncommon
      aqicefish: fish('trout', { ...ICE, h: 0.11, x: [-0.46, 0.28], tail: ['cut', 0.16, 0.13], dor: [[0.28, 0.42, 0.13, 0.4, 8], [0.47, 0.9, 0.08, 0.6, 16]], anal: [[0.5, 0.9, 0.07, 0.6, 14]], marks: bars(7, 0.34, 0.95, 0.03, 'rgba(90,150,200,.4)', 1, -0.3) }),
      aqblackfin: fish('cat', { ...ICE, h: 0.115, x: [-0.46, 0.27], tail: ['cut', 0.16, 0.13], dor: [[0.27, 0.41, 0.16, 0.35, 8, '#1c2438', '#4a5a80'], [0.47, 0.9, 0.09, 0.6, 16]], anal: [[0.5, 0.9, 0.08, 0.6, 14]], pec: [0.28, -0.3, 0.17], marks: M => M.run('rgba(255,255,255,.8)', 0.02, 0.05, 0.28, 1) }),
      aqtooth: fish('cod', { h: 0.14, p: 'blunt', dor: [[0.27, 0.36, 0.08, 0.5, 6], [0.41, 0.88, 0.085, 0.6, 17]], anal: [[0.48, 0.88, 0.075, 0.6, 14]], tail: ['cut', 0.15, 0.13], pec: [0.28, -0.25, 0.16], marks: both(spots(18, 0.024, 'rgba(38,42,54,.45)', 0.9, -0.5), M => M.run('rgba(255,255,255,.35)', 0.01, 0.35, 0.26, 1)) }),
      aqsnowball: (c, sp) => { fan(c, 0.21, 0.0, -0.65, 0.65, 0.23, '#5ab8f0', { n: 7, tip: '#e8fbff', ta: 1, notch: 0.2, root: 0.04 }); dot(c, 0, 0.01, 0.26, 0.25, '#9ccfea'); dot(c, -0.01, 0.0, 0.25, 0.24, rad(c, -0.09, -0.11, 0.38, '#ffffff', '#f0faff', '#bfe3f5')); [[0.08, -0.14], [0.15, 0.03], [0.05, 0.16], [-0.14, 0.17], [-0.04, -0.19]].forEach(([x, y]) => dot(c, x, y, 0.028, 0.018, 'rgba(140,200,232,.5)')); line(c, '#e03a4a', 0.075, -0.23, 0.13, -0.02, 0.24, 0.2, 0.14); line(c, '#ff8a8a', 0.016, -0.22, 0.115, -0.02, 0.222, 0.19, 0.125); P(c, '#e03a4a', 0.08, 0.17, 0.2, 0.31, 0.12, 0.34, 0.03, 0.2); face(c, 'happy', -0.07, -0.01, 1.05); P(c, '#ff8a2a', -0.09, 0.01, -0.05, 0.035, -0.17, 0.055); dot(c, 0.0, -0.245, 0.14, 0.035, '#e03a4a'); P(c, '#e03a4a', -0.1, -0.25, -0.03, -0.36, 0.07, -0.35, 0.11, -0.25); dot(c, 0.03, -0.355, 0.038, 0.036, '#ffffff'); sideFin(c, 0.13, 0.05, '#5ab8f0', '#e8fbff', 1.1); },
      aqmitten: (c, sp) => {
        // a knitted mitten
        [-0.5, 0, 0.5].forEach(a => leaf(c, 0.25, 0.02, a, 0.2, 0.055, '#ffd04a', '#fff4c0')); const b = () => trace(c, [-0.36, 0.0, -0.3, -0.15, -0.12, -0.18, 0.12, -0.14, 0.14, 0.18, -0.12, 0.19, -0.3, 0.15]); blob(c, sp.top, -0.02, -0.1, -0.1, -0.26, -0.03, -0.32, 0.06, -0.25, 0.12, -0.1); blob(c, sp.body, -0.01, -0.1, -0.075, -0.25, -0.025, -0.295, 0.045, -0.235, 0.1, -0.1); b(); c.fillStyle = rad(c, -0.15, -0.08, 0.4, shade(sp.body, 1.2), sp.body, sp.top); c.fill(); within(c, b, () => { [-0.13, 0.14].forEach(y => { for (let i = 0; i < 9; i++) P(c, '#ffffff', -0.36 + i * 0.06, y, -0.33 + i * 0.06, y - 0.028, -0.3 + i * 0.06, y, -0.33 + i * 0.06, y + 0.028); }); flakes(c, [[0.04, 0.03, 0.045]]); });
        c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0.1, -0.19, 0.15, 0.41, 0.06); c.fill(); for (let i = 0; i < 6; i++) line(c, '#c8dcec', 0.013, 0.115, -0.15 + i * 0.066, 0.235, -0.15 + i * 0.066); face(c, 'happy', -0.18, 0.02, 1); sideFin(c, 0.02, 0.1, '#ffd04a', '#fff4c0', 0.9);
      },
      aqcompass: (c, sp) => { heartTail(c, 0.25, 0, 1.1, '#3aa8d8', '#d8f8ff'); dot(c, 0, -0.31, 0.05, 0.05, '#a8741a'); dot(c, 0, -0.31, 0.026, 0.026, '#2a3a5c'); dot(c, 0, 0, 0.285, 0.275, '#a8741a'); dot(c, -0.005, -0.005, 0.272, 0.262, rad(c, -0.1, -0.12, 0.4, '#fff0b0', '#ffc84a', '#d8922a')); dot(c, 0, 0, 0.225, 0.217, rad(c, -0.06, -0.08, 0.3, '#ffffff', '#f0faff', '#c8e4f4')); for (let i = 0; i < 16; i++) { const a = i * 0.3927; line(c, '#5a7a9a', i % 4 ? 0.008 : 0.016, Math.cos(a) * 0.19, Math.sin(a) * 0.184, Math.cos(a) * 0.215, Math.sin(a) * 0.207); } put(c, 0, -0.095, 0.25, 1, () => { P(c, '#e03a4a', -0.018, 0, 0, -0.085, 0.018, 0); P(c, '#4a6a9a', -0.018, 0, 0, 0.05, 0.018, 0); dot(c, 0, 0, 0.012, 0.012, '#ffd84a'); }); face(c, 'smile', -0.03, 0.055, 0.95, '#3aa8d8'); sideFin(c, 0.17, 0.1, '#3aa8d8', '#d8f8ff', 1.1); },
      // ---- rare
      aqadelie: swimmer({ mask: c => [-0.4, -0.2].forEach(x => dot(c, x, -0.022, 0.068, 0.078, '#ffffff')), over: c => { line(c, '#e03a4a', 0.04, -0.4, 0.13, -0.28, 0.17, -0.15, 0.12); fan(c, -0.14, 0.12, -0.4, 0.4, 0.13, '#e03a4a', { n: 3, tip: '#ff9a9a', ta: 1, root: 0.03 }); } }),
      aqberg: (c, sp) => {
        // an iceberg: the small part above, the big part below
        heartTail(c, 0.27, 0.1, 1.1, '#3a9ae0', '#d8f8ff'); P(c, grad(c, 0, -0.02, 0, 0.36, '#6ad0f8', '#2a8ad8', '#1a5ab0'), -0.35, -0.02, 0.34, -0.02, 0.28, 0.14, 0.15, 0.24, 0.02, 0.36, -0.14, 0.27, -0.28, 0.15); P(c, 'rgba(255,255,255,.25)', -0.35, -0.02, -0.1, -0.02, -0.16, 0.14, -0.14, 0.27, -0.28, 0.15); P(c, 'rgba(20,60,140,.2)', 0.12, -0.02, 0.34, -0.02, 0.28, 0.14, 0.15, 0.24); P(c, grad(c, 0, -0.34, 0, 0, '#ffffff', '#e8f8ff', '#b0e0f8'), -0.29, -0.02, -0.24, -0.15, -0.13, -0.2, -0.05, -0.34, 0.06, -0.25, 0.13, -0.14, 0.24, -0.1, 0.28, -0.02); P(c, 'rgba(90,180,230,.5)', -0.05, -0.34, 0.06, -0.25, 0.13, -0.14, 0.24, -0.1, 0.28, -0.02, 0.07, -0.02, 0.02, -0.16); line(c, '#ffffff', 0.02, -0.4, -0.01, -0.2, -0.03, 0, -0.01, 0.2, 0.01, 0.39, -0.01); face(c, 'smile', -0.06, 0.09, 1.2, '#1a5ab0'); sideFin(c, 0.17, 0.12, '#3a9ae0', '#d8f8ff', 1.1); sparks(c, [[-0.42, -0.22, 0.034], [0.34, -0.24, 0.034]], '#c8f0ff');
      },
      aqballoon: (c, sp) => {
        // a weather balloon and its little box
        lamp(c, 0, -0.06, 0.42, '#ffd8a8'); [[-0.07, 0.16], [0.07, 0.16]].forEach(([x, y]) => line(c, '#7a8aa4', 0.01, x, y, x * 0.6, 0.27)); c.fillStyle = '#e03a3a'; c.beginPath(); c.roundRect(-0.075, 0.26, 0.15, 0.1, 0.02); c.fill(); dot(c, 0, 0.31, 0.026, 0.026, '#fff0a0'); heartTail(c, 0.24, -0.06, 1.1, '#3ab0d0', '#d8fff8'); const b = () => { c.beginPath(); c.ellipse(0, -0.09, 0.265, 0.26, 0, 0, TAU); c.closePath(); }; b(); c.fillStyle = sp.body; c.fill(); within(c, b, () => { [-0.265, -0.088, 0.088].forEach((x, i) => { c.fillStyle = i === 1 ? '#ffffff' : sp.body; c.fillRect(x, -0.36, 0.177, 0.54); }); dot(c, 0, -0.09, 0.265, 0.26, rad(c, -0.1, -0.2, 0.42, 'rgba(255,255,255,.55)', 'rgba(255,255,255,0)', 'rgba(150,60,20,.4)')); }); dot(c, 0, 0.165, 0.08, 0.022, sp.top); face(c, 'happy', -0.03, -0.07, 1.1); sideFin(c, 0.17, 0.02, '#3ab0d0', '#d8fff8', 1.1);
      },
      aqjelly: (c, sp) => { lamp(c, 0, -0.05, 0.5, '#ff9ad0'); for (let i = 0; i < 9; i++) veil(c, -0.2 + i * 0.05, 0.03, 1.57 + (i - 4) * 0.06, 0.31 - (i % 3) * 0.05, 0.019, i % 2 ? '#ff8ac0' : '#a8d8ff', { ph: i, tip: '#ffffff', a: 0.95, end: 0.3, lines: 0, amp: 0.13 }); const b = () => trace(c, [-0.29, 0.06, -0.26, -0.16, -0.12, -0.32, 0.12, -0.32, 0.26, -0.16, 0.29, 0.06, 0.0, 0.1]); b(); c.fillStyle = rad(c, -0.08, -0.2, 0.42, '#fff0fa', sp.body, sp.top); c.fill(); within(c, b, () => { for (let i = 0; i < 8; i++) line(c, 'rgba(255,255,255,.55)', 0.012, 0, -0.34, (i - 3.5) * 0.055, -0.15, (i - 3.5) * 0.083, 0.1); [[-0.06, -0.21], [0.06, -0.21], [0, -0.25], [0, -0.17]].forEach(([x, y]) => dot(c, x, y, 0.036, 0.026, 'rgba(255,240,160,.8)')); }); for (let i = 0; i < 8; i++) dot(c, -0.245 + i * 0.07, 0.07 + Math.sin(i / 7 * 3.14) * 0.018, 0.035, 0.026, sp.top); face(c, 'smile', -0.03, -0.055, 1.15, '#c83a8a'); },
      // ---- epic
      aqemperor: swimmer({ glow: '#ffc83a', iris: '#8a5a2a', mask: c => { [[-0.415, 0.075, -0.5], [-0.175, 0.075, 0.5]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => dot(c, 0, 0, 0.045, 0.07, grad(c, 0, -0.07, 0, 0.07, '#ff9a1a', '#ffe06a')))); [-0.4, -0.2].forEach(x => dot(c, x, -0.022, 0.064, 0.074, '#e8f0ff')); }, over: c => {
        // the chick holds on
        dot(c, 0.13, -0.18, 0.085, 0.09, '#8a96aa'); dot(c, 0.128, -0.185, 0.077, 0.082, '#c4ccd8'); dot(c, 0.11, -0.275, 0.066, 0.062, '#26304a'); dot(c, 0.105, -0.268, 0.05, 0.045, '#ffffff'); [-0.02, 0.02].forEach(d => dot(c, 0.1 + d, -0.275, 0.009, 0.011, '#1c1a30')); P(c, '#ff9a3a', 0.09, -0.262, 0.11, -0.262, 0.1, -0.248); leaf(c, 0.17, -0.18, 0.3, 0.09, 0.028, '#8a96aa', '#c4ccd8'); } }),
      aqweddell: seal({ look: 'cat' }),
      aqorca: (c, sp) => {
        lamp(c, 0, 0, 0.55, '#a8e0ff'); blob(c, sp.top, -0.02, -0.13, 0.05, -0.37, 0.12, -0.38, 0.11, -0.25, 0.17, -0.1); [-0.75, 0.5].forEach(a => leaf(c, 0.42, 0.01, a, 0.21, 0.062, sp.top, sp.body)); const b = () => trace(c, [-0.46, 0.03, -0.42, -0.1, -0.26, -0.18, 0.0, -0.18, 0.26, -0.09, 0.46, 0.0, 0.26, 0.09, 0.0, 0.19, -0.28, 0.17, -0.43, 0.1]); b(); c.fillStyle = grad(c, 0, -0.18, 0, 0.18, shade(sp.body, 1.25), sp.top); c.fill(); within(c, b, () => { blob(c, '#ffffff', -0.5, 0.06, -0.34, 0.08, -0.12, 0.09, 0.08, 0.1, 0.24, 0.0, 0.3, 0.04, 0.16, 0.2, -0.2, 0.24, -0.5, 0.18); blob(c, 'rgba(150,180,204,.65)', -0.02, -0.19, 0.07, -0.12, 0.2, -0.09, 0.2, -0.16); line(c, 'rgba(255,255,255,.35)', 0.022, -0.36, -0.13, -0.2, -0.155, -0.05, -0.155); }); put(c, -0.23, -0.07, -0.15, 1, () => dot(c, 0, 0, 0.07, 0.034, '#ffffff')); dot(c, -0.32, -0.02, 0.034, 0.037, '#ffffff'); dot(c, -0.325, -0.018, 0.027, 0.031, '#1a2040'); dot(c, -0.333, -0.03, 0.011, 0.011, '#ffffff'); line(c, '#2a3a5a', 0.013, -0.45, 0.045, -0.37, 0.085, -0.28, 0.07); dot(c, -0.265, 0.045, 0.028, 0.017, 'rgba(255,130,160,.7)'); paddle(c, -0.12, 0.13, 1.35, 0.24, 0.15, sp.top, sp.body); ice(c, [[-0.33, 0.028, 0.07], [-0.27, 0.032, 0.1], [-0.21, 0.028, 0.07]], -0.145); sparks(c, [[-0.52, -0.2, 0.034], [0.34, -0.22, 0.034], [0.42, 0.24, 0.03]], sp.aura);
      },
      aqship: (c, sp) => {
        lamp(c, -0.38, -0.05, 0.2, '#ffe89a'); [-0.4, 0, 0.4].forEach(a => leaf(c, 0.33, 0.1, a, 0.2, 0.06, '#ff9a2a', '#fff0b0')); const R = (x, y, w, l, r, q) => { c.fillStyle = q; c.beginPath(); c.roundRect(x, y, w, l, r); c.fill(); }; R(-0.05, -0.36, 0.1, 0.16, 0.02, '#ff9a2a'); R(-0.05, -0.36, 0.1, 0.045, 0.015, '#2a3450'); R(-0.14, -0.24, 0.3, 0.13, 0.025, '#ffffff'); R(-0.2, -0.13, 0.46, 0.13, 0.025, '#f0f6fa'); [-0.11, -0.035, 0.04, 0.105].forEach(x => R(x, -0.215, 0.045, 0.055, 0.012, '#5ac0e8')); [-0.16, -0.07, 0.02, 0.11, 0.19].forEach(x => dot(c, x, -0.06, 0.024, 0.024, '#3a8ac0')); line(c, '#4a5a78', 0.013, -0.28, 0.0, -0.28, -0.24); P(c, '#ffd84a', -0.275, -0.24, -0.2, -0.215, -0.275, -0.185);
        P(c, grad(c, 0, -0.01, 0, 0.27, shade(sp.body, 1.15), sp.body, sp.top), -0.46, -0.05, -0.36, 0.0, 0.36, 0.0, 0.34, 0.16, 0.26, 0.25, -0.24, 0.25, -0.36, 0.15); line(c, '#ffffff', 0.02, -0.44, -0.01, -0.34, 0.03, 0.355, 0.03); face(c, 'smile', -0.14, 0.12, 1.15, '#2a6ab0'); sideFin(c, 0.12, 0.13, '#ff9a2a', '#fff0b0', 1.1); [[-0.48, 0.24, 0.09], [-0.32, 0.3, 0.07], [0.34, 0.31, 0.07]].forEach(([x, y, r]) => { P(c, '#8ad4f4', x - r, y, x - r * 0.4, y - r * 0.6, x + r * 0.6, y - r * 0.5, x + r, y + r * 0.1, x + r * 0.2, y + r * 0.6, x - r * 0.7, y + r * 0.5); P(c, '#ffffff', x - r, y, x - r * 0.4, y - r * 0.6, x + r * 0.6, y - r * 0.5, x + r, y + r * 0.1, x, y + r * 0.16); }); sparks(c, [[-0.5, -0.24, 0.034], [0.38, -0.2, 0.034]], sp.aura);
      },
      // ---- legends
      aqqueen: (c, sp) => {
        lamp(c, -0.05, 0, 0.56, '#a8e8ff'); mermaid(c, sp, { tail: [[-0.14, 0.13, 0.082], [-0.02, 0.21, 0.09], [0.15, 0.2, 0.07], [0.29, 0.08, 0.05], [0.38, -0.03, 0.028]], fluke: 0.25, head: [-0.2, -0.1, 0.108], body: [-0.17, 0.08, 0.06, 0.07], arm: [-0.3, 0.07, -0.38, 0.06, -0.43, 0.0], arm2: [-0.05, 0.07, 0.01, 0.03, 0.0, -0.04], locks: [[0.45, 0.4, 1], [0.7, 0.4, 2], [0.95, 0.34, 3]], top: (g, x, y, w) => { P(g, '#5ab8f0', x - w, y - 0.03, x + w, y - 0.04, x + w * 1.05, y + 0.06, x - w * 1.05, y + 0.06); for (let i = 0; i < 6; i++) dot(g, x - w + i * w * 0.4, y - 0.045, 0.02, 0.018, '#ffffff'); gem(g, x, y + 0.01, 0.016, '#ffffff'); } });
        ice(c, [[-0.275, 0.018, 0.06, -0.012], [-0.24, 0.02, 0.09, -0.006], [-0.2, 0.024, 0.13], [-0.16, 0.02, 0.09, 0.006], [-0.125, 0.018, 0.06, 0.012]], -0.175); gem(c, -0.2, -0.2, 0.016, '#ff8ac8');
        line(c, '#8ad8ff', 0.017, -0.435, 0.16, -0.44, 0.0, -0.445, -0.14); flakes(c, [[-0.447, -0.2, 0.07]]); dot(c, -0.447, -0.2, 0.024, 0.024, '#8ad8ff'); flakes(c, [[-0.55, 0.14, 0.03], [0.14, -0.25, 0.036], [0.52, 0.2, 0.032], [0.03, -0.09, 0.026]]); sparks(c, [[-0.58, -0.08, 0.03], [0.3, -0.29, 0.034]], sp.aura);
      },
      aqwhale: (c, sp) => {
        // the greatest animal of all, with a berg on its back
        lamp(c, 0, 0, 0.62, '#8ad8ff'); [-0.95, 0.25].forEach(a => leaf(c, 0.5, -0.08, a, 0.2, 0.062, sp.fin, sp.tip)); const b = () => trace(c, [-0.54, 0.04, -0.46, -0.08, -0.25, -0.13, 0.0, -0.13, 0.28, -0.1, 0.54, -0.09, 0.32, 0.03, 0.08, 0.17, -0.2, 0.22, -0.44, 0.17]); ice(c, [[-0.13, 0.05, 0.13, -0.01], [0.13, 0.05, 0.12, 0.01], [-0.05, 0.065, 0.2], [0.06, 0.06, 0.24, 0.01]], -0.1); b(); c.fillStyle = grad(c, 0, -0.14, 0, 0.2, sp.top, sp.body, shade(sp.body, 1.15)); c.fill(); within(c, b, () => { blob(c, sp.belly, -0.58, 0.07, -0.34, 0.09, -0.1, 0.1, 0.1, 0.12, 0.0, 0.26, -0.3, 0.3, -0.58, 0.2); for (let i = 0; i < 7; i++) line(c, rgba(sp.top, 0.45), 0.009, -0.56, 0.085 + i * 0.02, -0.28, 0.1 + i * 0.024, 0.03, 0.12 + i * 0.012); for (let i = 0; i < 22; i++) dot(c, -0.3 + ((i * 0.618) % 1) * 0.72, -0.1 + ((i * 0.37) % 1) * 0.13, 0.014, 0.009, 'rgba(255,255,255,.4)'); }); line(c, shade(sp.top, 0.7), 0.013, -0.54, 0.045, -0.4, 0.09, -0.28, 0.05); dot(c, -0.27, 0.02, 0.031, 0.034, '#ffffff'); dot(c, -0.275, 0.022, 0.024, 0.028, '#12244a'); dot(c, -0.283, 0.012, 0.01, 0.01, '#ffffff'); dot(c, -0.215, 0.07, 0.03, 0.017, 'rgba(255,130,170,.65)'); paddle(c, -0.12, 0.15, 1.15, 0.22, 0.12, sp.body, sp.fin);
        // two passengers
        [[-0.2, 0.9], [0.22, 0.75]].forEach(([x, z]) => put(c, x, -0.12, 0, z, () => { dot(c, 0, -0.055, 0.036, 0.058, '#26304a'); dot(c, -0.004, -0.05, 0.025, 0.046, '#ffffff'); dot(c, 0, -0.115, 0.029, 0.029, '#26304a'); dot(c, -0.008, -0.118, 0.007, 0.008, '#ffffff'); P(c, '#ff9a3a', -0.026, -0.115, -0.05, -0.105, -0.024, -0.1); })); [-0.4, -0.2, 0.2].forEach((d, i) => veil(c, -0.37, -0.12, -1.57 + d, 0.17, 0.014, '#d8f8ff', { ph: i, tip: '#ffffff', a: 0.9, end: 0.3, lines: 0, amp: 0.1 })); sparks(c, [[-0.6, -0.16, 0.036], [0.36, 0.2, 0.036], [0.4, -0.28, 0.034]], sp.aura);
      },
      aqalba: (c, sp) => {
        // the wandering albatross: wings wide, a fish's tail
        lamp(c, 0, 0, 0.62, '#b8f0ff'); fan(c, 0.27, 0.05, -0.45, 0.65, 0.23, '#5ab8f0', { n: 7, tip: '#e8fbff', ta: 1, notch: 0.2, root: 0.04 }); const wing = (m, q) => { [[0, 0.43, 0.068], [0.14, 0.39, 0.062], [0.28, 0.33, 0.058], [0.43, 0.26, 0.054], [0.6, 0.19, 0.05]].forEach(([d, l, w], i) => leaf(c, 0.04 + i * 0.012, m ? 0.05 : -0.04, m ? 0.6 + d * 0.9 : -0.95 + d * 1.25, l * (m ? 0.75 : 1), w, i < 2 ? '#2a3450' : q, i < 2 ? '#8a9ac0' : '#ffffff')); }; wing(0, '#b8d4ec'); [-2.35, -2.12, -1.88].forEach((a, i) => leaf(c, -0.02, -0.05, a, 0.36 - i * 0.05, 0.055, i ? '#b8d4ec' : '#2a3450', i ? '#ffffff' : '#8a9ac0')); const S = through([[-0.2, -0.01, 0.075], [-0.06, 0.03, 0.115], [0.12, 0.05, 0.095], [0.3, 0.05, 0.035]], 60); flesh(c, S, sp); dot(c, -0.25, -0.05, 0.125, 0.115, '#c8dcec'); dot(c, -0.253, -0.054, 0.118, 0.108, rad(c, -0.3, -0.1, 0.19, '#ffffff', '#ffffff', '#dcecf8')); blob(c, '#ffb0a0', -0.35, -0.07, -0.47, -0.045, -0.51, 0.0, -0.49, 0.03, -0.44, 0.0, -0.345, 0.0); line(c, '#d87a6a', 0.009, -0.35, -0.035, -0.42, -0.025, -0.48, 0.0); dot(c, -0.28, -0.065, 0.03, 0.034, '#1c2440'); dot(c, -0.289, -0.077, 0.011, 0.012, '#ffffff'); line(c, '#6a7a98', 0.013, -0.315, -0.115, -0.28, -0.125, -0.245, -0.11); dot(c, -0.23, -0.01, 0.028, 0.016, 'rgba(255,130,160,.65)');
        line(c, '#e03a4a', 0.03, -0.29, 0.055, -0.21, 0.08, -0.14, 0.035); leaf(c, -0.02, 0.1, 0.9, 0.2, 0.06, '#b8d4ec', '#ffffff'); sparks(c, [[-0.52, -0.24, 0.036], [-0.4, 0.22, 0.034], [0.48, -0.2, 0.034]], sp.aura);
      },
      aqlight: (c, sp) => {
        // a dragon-eel of southern light
        lamp(c, 0, 0, 0.62, '#6affc8'); const S = through([[-0.32, -0.04, 0.095], [-0.16, 0.14, 0.09], [0.04, 0.12, 0.085], [0.14, -0.08, 0.075], [0.3, -0.13, 0.055], [0.46, 0.02, 0.026]], 120); const e = S[119]; for (let i = 0; i < 6; i++) veil(c, e.x, e.y, -0.7 + i * 0.32, 0.2, 0.035, ['#6affc8', '#8ad8ff', '#c89aff'][i % 3], { ph: i, tip: '#ffffff', a: 0.9, end: 0.4, lines: 1, amp: 0.1 }); for (let i = 0; i < 12; i++) { const [x, y] = off(at(S, 0.12 + i * 0.07), 0.8); veil(c, x, y, -1.15 - 0.2 * Math.sin(i), 0.16 + (i % 3) * 0.03, 0.03, ['#5affb8', '#7ae0ff', '#d08aff'][i % 3], { ph: i * 1.3, tip: '#e8fff8', a: 0.8, end: 0.3, lines: 0, amp: 0.1 }); } flesh(c, S, sp); within(c, () => h.strip(c, S, -1, 1), () => { [[0.4, '#5affb8'], [0.05, '#7ae0ff'], [-0.3, '#d08aff']].forEach(([k, q]) => { c.strokeStyle = q; c.lineWidth = 0.022; c.globalAlpha *= 0.8; c.beginPath(); for (let i = 0; i <= 60; i++) c.lineTo(...off(at(S, i / 60), k + 0.22 * Math.sin(i * 0.4))); c.stroke(); c.globalAlpha /= 0.8; }); for (let i = 0; i < 14; i++) dot(c, ...off(at(S, 0.16 + i * 0.058), 0.65 - (i % 4) * 0.35), 0.009, 0.009, '#ffffff'); });
        [[-0.42, -1.95], [-0.24, -1.2]].forEach(([x, a]) => veil(c, x, -0.14, a, 0.17, 0.03, '#8affd8', { ph: 1, tip: '#ffffff', a: 1, end: 0.3, lines: 0, amp: 0.1 })); dot(c, -0.34, -0.06, 0.155, 0.135, sp.top); dot(c, -0.344, -0.064, 0.145, 0.125, rad(c, -0.4, -0.12, 0.23, '#8af0e8', sp.body, sp.top)); dot(c, -0.37, 0.0, 0.09, 0.05, sp.belly); face(c, 'smile', -0.36, -0.05, 1.05, '#8a4ad8'); ice(c, [[-0.38, 0.018, 0.06], [-0.335, 0.022, 0.09], [-0.29, 0.018, 0.06]], -0.175); star(c, -0.52, 0.16, 0.034, '#fff4a0', 0.2); star(c, 0.42, -0.26, 0.036, '#fff4a0', 0.2); sparks(c, [[-0.54, -0.2, 0.034], [0.2, 0.24, 0.036]], sp.aura);
      },
      // ---- the giant squid that sleeps in the shelf
      aqsquid: (c, sp) => {
        lamp(c, 0, 0, 0.72, '#6ac8ff'); for (let i = 0; i < 8; i++) { const a = 2.55 + i * 0.17; const x = -0.13; const y = 0.0 + (i - 3.5) * 0.028; const l = i % 7 === 0 ? 0.42 : 0.36 + (i % 2) * 0.05; const T = through([[x, y, 0.04], [x + Math.cos(a) * l * 0.5, y + (i - 3.5) * 0.045, 0.033], [x - l * 0.85, y + (i - 3.5) * 0.07, 0.022], [x - l * 1.05, y + (i - 3.5) * 0.078, 0.013], [x - l * 1.17, y + (i - 3.5) * 0.074, 0.004]], 50); flesh(c, T, { top: i % 2 ? sp.top : shade(sp.top, 1.2), body: i % 2 ? sp.body : shade(sp.body, 1.12), belly: sp.belly }); for (let k = 0; k < 5; k++) dot(c, ...off(at(T, 0.3 + k * 0.13), i < 4 ? -0.35 : 0.35), 0.013 - k * 0.0012, 0.012 - k * 0.0012, '#f0fdff'); }
        [[1, -0.02], [-1, 0.02]].forEach(([d, o]) => { c.fillStyle = grad(c, 0.2, 0, 0.6, 0, sp.fin, sp.tip); trace(c, [0.3, -d * 0.08, 0.38, -d * 0.27, 0.5, -d * 0.3, 0.6, -d * 0.16, 0.62, 0]); c.fill(); }); const b = () => trace(c, [-0.2, 0.0, -0.14, -0.17, 0.06, -0.22, 0.32, -0.15, 0.62, 0.0, 0.32, 0.15, 0.06, 0.22, -0.14, 0.17]); b(); c.fillStyle = grad(c, 0, -0.22, 0, 0.22, sp.top, sp.body, sp.belly); c.fill(); within(c, b, () => { [[0.16, -0.22, 0.24, -0.04, 0.14, 0.06], [0.34, -0.16, 0.32, 0.0, 0.42, 0.06], [0.24, -0.04, 0.36, -0.02, 0.5, -0.06], [0.14, 0.06, 0.22, 0.14, 0.2, 0.24]].forEach(p => line(c, 'rgba(255,255,255,.6)', 0.012, ...p)); P(c, 'rgba(255,255,255,.25)', 0.16, -0.24, 0.24, -0.04, 0.36, -0.02, 0.34, -0.2); P(c, 'rgba(20,60,160,.18)', 0.14, 0.06, 0.24, -0.04, 0.36, -0.02, 0.42, 0.06, 0.22, 0.2); line(c, 'rgba(255,255,255,.6)', 0.024, -0.08, -0.15, 0.06, -0.185, 0.18, -0.175); });
        ice(c, [[0.02, 0.032, 0.09, -0.01], [0.09, 0.04, 0.15], [0.17, 0.042, 0.18, 0.008], [0.25, 0.036, 0.13, 0.014], [0.32, 0.028, 0.08, 0.016]], -0.155); face(c, 'smile', -0.035, 0.0, 1.55, '#2a6ae0'); [[-0.52, -0.3, 0.036], [0.52, 0.28, 0.038], [-0.3, 0.32, 0.03]].forEach(f => flakes(c, [f])); sparks(c, [[-0.62, 0.0, 0.034], [0.4, -0.31, 0.038], [0.66, -0.16, 0.032]], sp.aura);
      },
      // ---- the weather
      aqrainbow: spirit('rainbow', 'cod', { h: 0.13, dor: null, anal: null }), aqthunder: spirit('thunder', 'grouper', { h: 0.145 }), aqfrost: spirit('frost', 'trout', { ...ICE, h: 0.12 }), aqaurora: spirit('aurora', 'goby', { h: 0.115 }), aqcomet: spirit('comet', 'herring', { h: 0.105 }), aqghost: spirit('ghost', 'cod', { h: 0.12 }),
      aqblossom: spirit('blossom', 'perch', { h: 0.14 }, { petal: ['#8ad0ff', '#ffffff', '#ffe08a', 6] }), aqlantern: spirit('lantern', 'puffer', { h: 0.16 }, { lamp: (c, x, y) => { line(c, '#5a6a80', 0.012, x - 0.03, y - 0.055, x, y - 0.085, x + 0.03, y - 0.055); c.fillStyle = '#e03a3a'; c.beginPath(); c.roundRect(x - 0.045, y - 0.06, 0.09, 0.115, 0.02); c.fill(); c.fillStyle = '#fff4b0'; c.beginPath(); c.roundRect(x - 0.032, y - 0.035, 0.064, 0.065, 0.014); c.fill(); dot(c, x, y + 0.002, 0.016, 0.022, '#ffa03a'); } }), aqgolden: spirit('golden', 'snapper', { h: 0.145 }),
    };
  };

  const f = W.brush.row('antarctica');
  const fish = [
    f('aqsilver', 1, ['Antarctic Silverfish', 'Cá Bạc Nam Cực'], [0.02, 0.2], ['#7a8cb4', '#d8e4f4', '#ffffff', '#c8d8ec', '#ffffff']),
    f('aqbald', 1, ['Bald Notothen', 'Cá Trọc Dưới Băng'], [0.05, 0.4], ['#5a6a8a', '#a8b8d0', '#f4f8ff', '#8a9ab8', '#dce8f8']),
    f('aqemerald', 1, ['Emerald Rockcod', 'Cá Tuyết Đá Ngọc Lục'], [0.1, 0.9], ['#1f7a64', '#6ac8a4', '#f0fff0', '#3a9a80', '#c8ffe0']),
    f('aqpainted', 1, ['Painted Notie', 'Cá Notie Hoa'], [0.1, 0.7], ['#a83a5a', '#f08a94', '#ffeadc', '#d85a74', '#ffd0c0']),
    f('aqkrill', 1, ['Antarctic Krill', 'Nhuyễn Thể Krill'], [0.001, 0.005], ['#e85a6a', '#ffb0a8', '#fff0ea', '#ff7a84', '#ffd8d0']),
    f('aqsailfin', 1, ['Sailfin Plunderfish', 'Cá Cướp Biển Vây Buồm'], [0.1, 0.8], ['#8a6a48', '#d0b088', '#fff4e0', '#b08a5a', '#f8e4b8']),
    f('aqdragon', 1, ['Naked Dragonfish', 'Cá Rồng Băng Trần'], [0.05, 0.5], ['#6a7ea8', '#c0d0e8', '#ffffff', '#8aa0c8', '#e4f0ff']),
    f('aqicefish', 2, ['Mackerel Icefish', 'Cá Băng Thu'], [0.3, 2], ['#7ab4dc', '#d8f0fc', '#ffffff', '#a8d8f0', '#ffffff']),
    f('aqblackfin', 2, ['Blackfin Icefish', 'Cá Băng Vây Đen'], [0.6, 3.5], ['#6a86b4', '#c4d8f0', '#ffffff', '#5a6e98', '#b8cce8']),
    f('aqtooth', 2, ['Antarctic Toothfish', 'Cá Răng Nam Cực'], [10, 130], ['#3f4658', '#7e8a9e', '#d8e0ea', '#5a6478', '#a0aec4']),
    f('aqsnowball', 2, ['Snowman Fish', 'Cá Người Tuyết'], [0.2, 1.6], ['#a8d8f0', '#f4fbff', '#ffffff', '#5ab8f0', '#e8fbff']),
    f('aqmitten', 2, ['Woolly Mitten Fish', 'Cá Găng Tay Len'], [0.1, 0.9], ['#a81a3a', '#e8405a', '#ffd0d8', '#ffd04a', '#fff4c0']),
    f('aqcompass', 2, ['Compass Fish', 'Cá La Bàn'], [0.2, 1.5], ['#a8741a', '#ffc84a', '#fff0b0', '#3aa8d8', '#d8f8ff']),
    f('aqadelie', 3, ['Adelie Penguin', 'Cánh Cụt Adelie'], [3, 6], ['#1a2238', '#3a4664', '#ffffff', '#1a2238', '#3a4664']),
    f('aqberg', 3, ['Iceberg Fish', 'Cá Núi Băng Xanh'], [3, 20], ['#2a8ad8', '#8ae0ff', '#ffffff', '#3a9ae0', '#d8f8ff']),
    f('aqballoon', 3, ['Weather Balloon Fish', 'Cá Bóng Thám Không'], [0.3, 2.5], ['#d85a1a', '#ff8a3a', '#fff0d8', '#3ab0d0', '#d8fff8']),
    f('aqjelly', 3, ['Rose Ice Jelly', 'Sứa Băng Hồng'], [1, 8], ['#d84a9a', '#ffa0d0', '#ffffff', '#ff8ac0', '#ffffff'], {}, { ph: ['night', 'dusk'], or: { wx: ['aurora', 'fog'] } }),
    f('aqhourglass', 3, ['Hourglass Dolphin', 'Cá Heo Đồng Hồ Cát'], [60, 95], ['#141c30', '#3a4a68', '#ffffff', '#141c30', '#4a5a78'], { art: 'dolphin', fx: 'bubbles' }),
    f('aqemperor', 4, ['Emperor Penguin and Chick', 'Cánh Cụt Hoàng Đế Và Con'], [22, 45], ['#141c34', '#3a4a70', '#ffffff', '#141c34', '#3a4a70'], { aura: '#ffe8a8' }),
    f('aqweddell', 4, ['Weddell Seal', 'Hải Cẩu Weddell'], [300, 600], ['#5a6a84', '#a0b0c8', '#f4f8ff', '#6a7a94', '#c8d8ec'], { aura: '#c8ecff' }),
    f('aqorca', 4, ['Ice Crown Orca', 'Cá Voi Sát Thủ Vương Miện Băng'], [3000, 9000], ['#121a2e', '#33425e', '#ffffff', '#121a2e', '#4a5a7a'], { aura: '#b8ecff' }),
    f('aqship', 4, ['Red Icebreaker Fish', 'Cá Tàu Phá Băng'], [20, 120], ['#a01a24', '#e83a3a', '#ffffff', '#ff9a2a', '#fff0b0'], { aura: '#ffe0b0' }),
    f('aqqueen', 5, ['Snow Queen of the South', 'Bà Chúa Tuyết Phương Nam'], [30, 90], ['#2a7ad0', '#8ad8ff', '#ffffff', '#7ac8ff', '#ffffff'], { scales: '#2a6ac0', hair: '#5aa8e8', hair2: '#d8f4ff', iris: '#3a8ae0', aura: '#c8f4ff' }, { wx: ['snow', 'aurora'], or: { ph: ['night'] } }),
    f('aqwhale', 5, ['Blue Whale of the Ice', 'Cá Voi Xanh Biển Băng'], [80000, 170000], ['#1f5a9a', '#5aa4dc', '#e0f4ff', '#2f74b4', '#b0e0ff'], { aura: '#a8e8ff' }, { ph: ['day', 'dawn'], or: { wx: ['fog', 'rainbow'] } }),
    f('aqalba', 5, ['Wandering Albatross', 'Hải Âu Lang Thang'], [6, 13], ['#b8d0e4', '#f4faff', '#ffffff', '#5ab8f0', '#e8fbff'], { aura: '#c8f0ff' }, { wx: ['wind', 'storm'], or: { ph: ['dawn', 'dusk'] } }),
    f('aqlight', 5, ['Spirit of the Southern Lights', 'Linh Hồn Nam Cực Quang'], [20, 90], ['#1a3a7a', '#2a8aa8', '#d0fff0', '#6affc8', '#e0d0ff'], { aura: '#8affe0' }, { ph: ['night'], or: { wx: ['aurora', 'meteor'] } }),
    { ...f('aqsquid', 6, ['Colossal Ice Squid', 'Mực Băng Khổng Lồ'], [4000, 18000], ['#2a6ad0', '#7ac8ff', '#f0fcff', '#4a9af0', '#e0faff'], { sz: 2.6, aura: '#a8ecff' }), sk: 'freeze' },
    ...W.brush.spirits(f, 'aq', {
      rainbow: [['Ice Halo Cod', 'Cá Tuyết Hào Quang'], [1, 9]], thunder: [['Roaring Forties Rockcod', 'Cá Đá Bão Gầm'], [0.6, 5]], frost: [['Snowflake Icefish', 'Cá Băng Hoa Tuyết'], [0.4, 4]],
      aurora: [['Southern Lights Notie', 'Cá Notie Nam Cực Quang'], [0.3, 3]], comet: [['Polar Star Silverfish', 'Cá Bạc Sao Địa Cực'], [0.1, 1]], ghost: [['Whiteout Cod', 'Cá Tuyết Mù Trắng'], [1, 9]],
      blossom: [['Frost Flower Fish', 'Cá Hoa Băng'], [0.3, 3]], lantern: [['Expedition Lamp Puffer', 'Cá Nóc Đèn Thám Hiểm'], [0.4, 4]], golden: [['Dry Valley Goldfish', 'Cá Vàng Thung Lũng Khô'], [0.8, 7]],
    }),
  ];
  W.add({
    maps: {
      antarctica: {
        icon: '🐧', n: ['Antarctica', 'Nam Cực'], d: ['Penguins, blue ice and lights at the bottom of the world', 'Cánh cụt, băng xanh và cực quang nơi tận cùng thế giới'],
        wx: [['snow', 22], ['clear', 16], ['aurora', 13], ['wind', 10], ['fog', 10], ['storm', 8], ['meteor', 5], ['rainbow', 5], ['petals', 4], ['sand', 4], ['firework', 3]],
        feat: ['🐧', 'Friend of the Emperor Penguins', 'Bạn Của Cánh Cụt Hoàng Đế'], track: 'boss-ice',
        water: { night: ['#2a5a8a', '#174270', '#0c2a54', '#061838'], dawn: ['#ffe0e4', '#c8c8e8', '#7a9ac8', '#345a90'], day: ['#c8f4ff', '#6accec', '#2e96cc', '#175a98'], dusk: ['#ffc0b0', '#d890b8', '#7a6ab0', '#2c3470'] },
        far, near, front,
      },
    },
    fish,
    text: {
      en: { 'perk.aqqueen': 'Comes with the snow and the aurora, or by night', 'perk.aqwhale': 'Rises at dawn and by day, or in fog and under rainbows', 'perk.aqalba': 'Rides the wind and the storm, or glides at dawn and dusk', 'perk.aqlight': 'Glows by night, or under auroras and falling stars' },
      vi: { 'perk.aqqueen': 'Đến cùng tuyết và cực quang, hoặc vào ban đêm', 'perk.aqwhale': 'Nổi lên lúc bình minh, ban ngày hoặc khi có sương, cầu vồng', 'perk.aqalba': 'Cưỡi gió và bão, hoặc lượn lúc bình minh, hoàng hôn', 'perk.aqlight': 'Phát sáng ban đêm hoặc khi có cực quang, mưa sao băng' },
    },
    art,
    swim: { aqqueen: ['body', 0.028, 0.5, 0.8], aqwhale: ['body', 0.018, 0.5, 0.6], aqalba: ['bob', 0.034], aqlight: ['body', 0.034, 0.7, 0.8], aqsquid: ['body', 0.018, 0.5, 0.7], aqkrill: ['body', 0.02, 0.7, 1.2], aqsnowball: ['bob', 0.03], aqmitten: ['bob', 0.03], aqcompass: ['bob', 0.03], aqberg: ['bob', 0.03], aqballoon: ['bob', 0.036], aqjelly: ['bob', 0.036], aqship: ['bob', 0.03], aqadelie: ['body', 0.02, 0.6, 0.8], aqemperor: ['body', 0.016, 0.6, 0.7], aqweddell: ['body', 0.022, 0.6, 0.8] },
  });
})(typeof window !== 'undefined' ? window : globalThis);

// Pixel Fishing: the big snakes of several maps, painted to be gentle for players who are afraid of snakes: round heads,
// smiles, smooth pastel bodies. No fangs, forked tongues, slit eyes or hard scales here. Rows stay with their maps.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  if (!W.brush) require('./world-brush.js');

  const art = h => {
    const { grad, rad, shade, blob, put, gem, bloom, leaf, heartTail, snakeHead } = W.brush.make(h);
    const { rgba, at, off, flesh, shine, fan, ridge, dot, lamp, line, sparks, through } = h;
    const A = {};
    const body = (c, pts, sp, n = 140) => {
      const S = through(pts, n);
      flesh(c, S, sp);
      return S;
    };
    const spots = (c, S, q, n = 9, t0 = 0.12, t1 = 0.92) => {
      for (let i = 0; i < n; i++) {
        const p = at(S, t0 + ((t1 - t0) * i) / (n - 1));
        dot(c, ...off(p, 0.42), p.w * 0.36, p.w * 0.27, q);
        dot(c, ...off(p, 0.46), p.w * 0.16, p.w * 0.1, 'rgba(255,255,255,.4)');
      }
    };
    const softFin = (c, S, a, b, l, sp) => ridge(c, S, a, b, u => l * Math.sin(Math.PI * (0.1 + u * 0.82)), sp.fin, { rays: 12, tip: sp.tip, cut: 0.1, lean: 0.5, ta: 1 });

    // the river serpent of the Mekong, with a water lily
    A.snriver = (c, sp) => {
      const P = [[-0.36, 0.0, 0.085], [-0.28, 0.16, 0.105], [-0.07, 0.21, 0.112], [0.1, 0.09, 0.104], [0.24, -0.07, 0.09], [0.4, -0.06, 0.068], [0.5, 0.07, 0.044], [0.57, 0.06, 0.024]];
      const S0 = through(P, 140);
      softFin(c, S0, 0.3, 0.95, 0.085, sp);
      const e = S0[139];
      [-0.75, 0, 0.75].forEach(d => leaf(c, e.x - 0.01, e.y, d - 0.35, 0.17, 0.045, sp.fin, sp.tip));
      const S = body(c, P, sp);
      spots(c, S, rgba(sp.top, 0.6));
      shine(c, S, 0.55, 0.1, 0.9);
      for (let i = 0; i < 3; i++) leaf(c, -0.36 + i * 0.02, -0.22, -2.0 + i * 0.42, 0.16, 0.05, sp.fin, sp.tip);
      snakeHead(c, -0.37, -0.1, 0.18, sp, { spots: rgba(sp.top, 0.5), iris: '#4a9a4a' });
      bloom(c, -0.24, -0.23, 0.07, '#ffb0d0', '#ffe06a', 7);
    };

    // the Hydra: one round body, seven friends
    A.sahydra = (c, sp) => {
      const far = { top: shade(sp.top, 0.82), body: shade(sp.body, 0.86), belly: shade(sp.belly, 0.9) };
      const T = through([[0.2, 0.18, 0.13], [0.38, 0.22, 0.09], [0.49, 0.15, 0.06], [0.52, 0.02, 0.03]], 60);
      heartTail(c, 0.515, 0.02, 0.56, sp.fin, sp.tip);
      flesh(c, T, sp);
      const neck = (q, r, kind, iris, ...p) => {
        const n = p.length - 1;
        const S = through(p.map(([x, y], i) => [x, y, r * (0.5 + (0.22 * i) / n)]), 60);
        flesh(c, S, q);
        fan(c, p[0][0] + r * 0.2, p[0][1] - r * 0.7, -2.2, -0.9, r * 0.75, sp.fin, { n: 5, tip: sp.tip, ta: 1, notch: 0.12, root: r * 0.4 });
        snakeHead(c, p[0][0], p[0][1], r, q, { kind, iris });
      };
      neck(far, 0.082, 'happy', '#3a9a8a', [0.44, -0.19], [0.44, -0.04], [0.28, 0.12]);
      neck(far, 0.086, 'sleepy', '#3a9a8a', [0.23, -0.25], [0.26, -0.08], [0.18, 0.1]);
      neck(far, 0.09, 'smile', '#3a9a8a', [0.0, -0.27], [0.06, -0.1], [0.12, 0.1]);
      neck(sp, 0.096, 'wow', '#3a9a8a', [-0.23, -0.235], [-0.12, -0.08], [0.04, 0.1]);
      neck(sp, 0.098, 'happy', '#3a9a8a', [-0.33, 0.25], [-0.17, 0.25], [0.02, 0.2]);
      neck(sp, 0.125, 'smile', '#2a8a9a', [-0.42, 0.0], [-0.24, 0.08], [-0.02, 0.17]);
      dot(c, 0.12, 0.17, 0.225, 0.16, shade(sp.top, 0.95));
      dot(c, 0.115, 0.165, 0.215, 0.15, rad(c, 0.04, 0.06, 0.32, shade(sp.body, 1.25), sp.body, sp.top));
      dot(c, 0.08, 0.235, 0.15, 0.075, sp.belly);
      for (let i = 0; i < 3; i++) gem(c, 0.12 + i * 0.07, 0.075 + Math.abs(i - 1) * 0.02, 0.018, '#fff0a0');
    };

    // the worm of Lagarfljot, warm in a knitted scarf, with the ring that made it grow
    A.icworm = (c, sp) => {
      const P = [[-0.42, 0.0, 0.085], [-0.35, 0.15, 0.1], [-0.18, 0.2, 0.108], [-0.06, 0.04, 0.106], [0.06, -0.12, 0.1], [0.2, -0.06, 0.092], [0.29, 0.12, 0.082], [0.42, 0.15, 0.064], [0.52, 0.0, 0.044], [0.58, -0.1, 0.022]];
      softFin(c, through(P, 150), 0.28, 0.96, 0.07, sp);
      const S = body(c, P, sp, 150);
      const e = S[149];
      for (let k = 0; k < 6; k++) line(c, '#ffffff', 0.014, e.x, e.y, e.x + Math.cos(k * 1.047) * 0.036, e.y + Math.sin(k * 1.047) * 0.036, e.x + Math.cos(k * 1.047) * 0.068, e.y + Math.sin(k * 1.047) * 0.068);
      spots(c, S, 'rgba(255,255,255,.75)', 10);
      shine(c, S, 0.55, 0.1, 0.9);
      // scarf
      blob(c, '#e85a6a', -0.55, 0.03, -0.42, 0.08, -0.29, 0.02, -0.28, 0.08, -0.41, 0.15, -0.55, 0.1);
      blob(c, '#e85a6a', -0.34, 0.08, -0.27, 0.06, -0.23, 0.22, -0.31, 0.24);
      for (let i = 0; i < 5; i++) dot(c, -0.51 + i * 0.05, 0.085 + Math.sin((i / 4) * 3.14) * 0.03, 0.013, 0.013, '#ffffff');
      snakeHead(c, -0.42, -0.1, 0.175, sp, { spots: 'rgba(255,255,255,.7)', iris: '#3a7ad8' });
      [[-0.5, -0.265], [-0.43, -0.285], [-0.36, -0.265]].forEach(([x, y], i) => blob(c, grad(c, 0, y - 0.05, 0, y + 0.02, '#ffffff', '#a8e4ff'), x - 0.024, y + 0.02, x - 0.012, y - 0.035 - (i === 1 ? 0.015 : 0), x + 0.012, y - 0.035 - (i === 1 ? 0.015 : 0), x + 0.024, y + 0.02));
      // ring and coins
      c.strokeStyle = '#e8a82a';
      c.lineWidth = 0.026;
      c.beginPath();
      c.ellipse(0.12, 0.27, 0.06, 0.04, 0, 0, 7);
      c.stroke();
      gem(c, 0.12, 0.225, 0.02, '#5ad8f0');
      [[-0.03, 0.31], [0.24, 0.31], [0.31, 0.29]].forEach(([x, y]) => { dot(c, x, y, 0.032, 0.016, '#e8a82a'); dot(c, x, y - 0.005, 0.026, 0.011, '#ffe48a'); });
      sparks(c, [[-0.18, -0.24, 0.036], [0.36, -0.22, 0.036], [0.6, 0.22, 0.03]], sp.aura);
    };

    // the cobra eel of the Nile: a hood like a sunflower
    A.mocobra = (c, sp) => {
      const P = [[-0.24, 0.0, 0.07], [-0.2, 0.15, 0.08], [-0.04, 0.23, 0.09], [0.12, 0.13, 0.084], [0.24, -0.02, 0.072], [0.38, -0.02, 0.05], [0.47, 0.08, 0.03]];
      softFin(c, through(P, 120), 0.36, 0.96, 0.07, sp);
      const S = body(c, P, sp, 120);
      const e = S[119];
      fan(c, e.x - 0.01, e.y, -0.45, 1.35, 0.18, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.12, root: 0.03 });
      spots(c, S, rgba(sp.fin, 0.55), 8, 0.2);
      shine(c, S, 0.5, 0.2, 0.9);
      const hood = (k, q) => blob(c, q, -0.26, -0.3 * k, -0.26 + 0.2 * k, -0.2 * k, -0.26 + 0.22 * k, -0.02 * k, -0.26 + 0.1 * k, 0.12 * k, -0.26, 0.15 * k, -0.26 - 0.1 * k, 0.12 * k, -0.26 - 0.22 * k, -0.02 * k, -0.26 - 0.2 * k, -0.2 * k);
      hood(1, sp.top);
      hood(0.93, sp.body);
      for (let i = 0; i < 9; i++) { const a = -0.5 + i * 0.52; dot(c, -0.26 + Math.cos(a) * 0.168, -0.075 + Math.sin(a) * 0.168, 0.02, 0.02, i % 2 ? '#ffffff' : sp.fin); }
      dot(c, -0.26, 0.05, 0.075, 0.07, sp.belly);
      snakeHead(c, -0.26, -0.1, 0.13, sp, { kind: 'happy' });
      lamp(c, -0.26, -0.28, 0.13, '#ffc86a');
      dot(c, -0.26, -0.275, 0.05, 0.05, rad(c, -0.275, -0.29, 0.07, '#fffbd0', '#ffc84a', '#ff9a4a'));
    };

    // the Tatzelwurm: a kitten's face, two soft paws
    A.swtatzel = (c, sp) => {
      const P = [[-0.36, 0.02, 0.1], [-0.26, 0.15, 0.115], [-0.05, 0.19, 0.115], [0.12, 0.08, 0.104], [0.25, -0.08, 0.09], [0.4, -0.08, 0.07], [0.5, 0.05, 0.05], [0.56, 0.0, 0.034]];
      const S = body(c, P, sp);
      const e = S[139];
      [[0.02, 0, 0.066], [0.05, -0.05, 0.058], [0.02, -0.09, 0.05]].forEach(([x, y, r]) => dot(c, e.x + x, e.y + y, r, r, '#ffffff'));
      spots(c, S, rgba(sp.top, 0.45), 9, 0.2);
      shine(c, S, 0.55, 0.12, 0.9);
      for (let i = 0; i < 15; i++) { const a = i * 0.419; dot(c, -0.36 + Math.cos(a) * 0.185, -0.08 + Math.sin(a) * 0.165, 0.062, 0.058, i % 2 ? '#ffffff' : '#e4f2ff'); }
      [[-0.47, -0.23, -0.35], [-0.26, -0.23, 0.35]].forEach(([x, y, a]) => put(c, x, y, a, 1, () => { blob(c, sp.body, -0.06, 0.05, -0.025, -0.075, 0.025, -0.075, 0.06, 0.05); blob(c, '#ffb8cc', -0.032, 0.04, -0.012, -0.04, 0.012, -0.04, 0.032, 0.04); }));
      snakeHead(c, -0.36, -0.08, 0.165, sp, { kind: 'cat', iris: '#3a9ad8' });
      dot(c, -0.383, -0.036, 0.015, 0.011, '#ff8aa8');
      [-1, 1].forEach(d => [0, 0.03].forEach(k => line(c, 'rgba(255,255,255,.95)', 0.006, -0.383 + d * 0.075, -0.02 + k, -0.383 + d * 0.13, -0.025 + k * 1.4, -0.383 + d * 0.185, -0.03 + k * 2)));
      [[-0.45, 0.16], [-0.23, 0.2]].forEach(([x, y]) => { dot(c, x, y, 0.066, 0.056, shade(sp.body, 0.92)); dot(c, x, y - 0.005, 0.06, 0.05, '#ffffff'); dot(c, x, y + 0.012, 0.02, 0.015, '#ffb0c4'); [-0.027, 0, 0.027].forEach(q => dot(c, x + q, y - 0.018 + Math.abs(q) * 0.3, 0.0095, 0.0095, '#ffb0c4')); });
      [[-0.08, -0.22], [0.12, -0.26], [0.36, 0.25], [0.55, -0.25]].forEach(([x, y]) => { for (let k = 0; k < 3; k++) line(c, '#ffffff', 0.008, x - Math.cos(k * 1.047) * 0.034, y - Math.sin(k * 1.047) * 0.034, x, y, x + Math.cos(k * 1.047) * 0.034, y + Math.sin(k * 1.047) * 0.034); });
    };
    return A;
  };
  W.add({ art, swim: { snriver: ['sway', 0.1, 0.6] } });
  if (typeof module !== 'undefined' && module.exports) module.exports = W;
})(typeof window !== 'undefined' ? window : globalThis);

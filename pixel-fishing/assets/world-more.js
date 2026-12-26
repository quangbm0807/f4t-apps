// Pixel Fishing map pack (see worlds.js): four more fish for each of the twelve first maps, and a new legend for each.
(function (root) {
  const W = root.PFWorlds || require('./worlds.js');

  // ---------------------------------------------------------------- painters
  const art = h => {
    const { TAU, star4, rgba, shade, lerp, prof, spine, at, off, strip, flesh, shine, scales, fan, veil, ridge, spikes, dot, lamp, line, poly, eye, sparks, crown, noble, flower, face, paddle, through, FX, PAINT, flat } = h;

    // ---- shared tools
    const grad = (c, x0, y0, x1, y1, ...cols) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q));
      return g;
    };
    const rad = (c, x, y, r, ...cols) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      cols.forEach((q, i) => g.addColorStop(i / (cols.length - 1), q));
      return g;
    };
    // a smooth closed outline through the points
    const trace = (c, p) => {
      const n = p.length / 2;
      const P = i => [p[((i + n) % n) * 2], p[((i + n) % n) * 2 + 1]];
      c.beginPath();
      c.moveTo(...P(0));
      for (let i = 0; i < n; i++) {
        const [a, b, d, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
        c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, ...d);
      }
      c.closePath();
    };
    const blob = (c, fill, ...p) => {
      trace(c, p);
      c.fillStyle = fill;
      c.fill();
    };
    const within = (c, path, fn) => {
      c.save();
      path();
      c.clip();
      fn();
      c.restore();
    };
    const put = (c, x, y, r, s, fn) => {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      c.scale(s, s);
      fn();
      c.restore();
    };
    const oval = (c, x, y, rx, ry) => () => {
      c.beginPath();
      c.ellipse(x, y, rx, ry, 0, 0, TAU);
    };
    const inBody = (c, S, fn, t0 = 0, t1 = 1) => within(c, () => strip(c, S, -1, 1, t0, t1), fn);
    // one feather or leaf, root at (x, y)
    const plume = (c, x, y, a, l, w, col, tip, vein = 0.35) => put(c, x, y, a, 1, () => {
      c.fillStyle = grad(c, 0, 0, l, 0, col, col, tip);
      c.beginPath();
      c.moveTo(0, -w * 0.25);
      c.bezierCurveTo(l * 0.35, -w, l * 0.85, -w * 0.8, l, 0);
      c.bezierCurveTo(l * 0.8, w * 0.55, l * 0.35, w * 0.5, 0, w * 0.25);
      c.fill();
      if (vein) line(c, `rgba(255,255,255,${vein})`, 0.005, l * 0.08, 0, l * 0.5, -w * 0.12, l * 0.92, 0);
    });
    const wing = (c, x, y, a0, a1, n, len, w, col, tip, spread = 0.1) => {
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) : 0;
        plume(c, x + u * spread, y + u * spread * 0.25, lerp(a0, a1, u), len(u), w, i % 2 ? shade(col, 0.93) : col, tip);
      }
    };
    // a limb in two strokes, then a paw
    const limb = (c, col, w, x, y, kx, ky, hx, hy, paw, pc = col) => {
      line(c, col, w, x, y, (x + kx) / 2, (y + ky) / 2, kx, ky);
      line(c, col, w * 0.78, kx, ky, (kx + hx) / 2, (ky + hy) / 2, hx, hy);
      dot(c, hx - paw * 0.3, hy, paw * 1.15, paw * 0.82, pc);
      [-0.7, -0.1, 0.5].forEach(d => line(c, rgba(shade(pc, 0.45), 0.7), 0.005, hx - paw * 0.3 + d * paw, hy + paw * 0.1, hx - paw * 0.4 + d * paw, hy + paw * 0.4, hx - paw * 0.35 + d * paw, hy + paw * 0.65));
    };
    // a breast fin where a land beast has its foreleg: rayed, swept back
    const finLeg = (c, x, y, a, l, w, col, tip) => {
      const b = a - 0.95;
      fan(c, x, y, b + 0.52, b - 0.52, u => l * (0.74 + 0.36 * u), col, { n: 7, tip, notch: 0.18, ta: 1, root: w * 0.3 });
    };
    const shinyEye = (c, x, y, r, iris) => {
      dot(c, x, y, r, r * 1.2, '#17122a');
      dot(c, x, y + r * 0.4, r * 0.68, r * 0.56, iris);
      dot(c, x - r * 0.3, y - r * 0.45, r * 0.38, r * 0.42, '#ffffff');
      dot(c, x + r * 0.36, y + r * 0.45, r * 0.17, r * 0.17, '#ffffff');
    };
    // a puff with its own clothes: under(c) behind, skin(c) clipped to the body, over(c) on top
    const dress = (sp0, { under, skin, over, kind, at: [fx, fy] = [-0.111, 0.02], s = 1 }) => (c, sp) => {
      if (under) under(c, sp);
      PAINT.puff(c, { ...sp, ...sp0, face: 'none', wear: 'own' });
      const [rx, ry] = sp0.shape === 'long' ? [0.38, 0.19] : sp0.shape === 'square' ? [0.27, 0.26] : [0.3, 0.265];
      if (skin) within(c, () => {
        c.beginPath();
        if (sp0.shape) c.roundRect(-rx, -ry, rx * 2, ry * 2, sp0.shape === 'long' ? ry : 0.07);
        else c.ellipse(0, 0, rx, ry, 0, 0, TAU);
      }, () => skin(c, sp));
      if (kind) face(c, kind, fx, fy, s, sp.iris);
      if (over) over(c, sp);
    };
    const gloss = (c, x, y, rx, ry, r = -0.35, a = 0.5) => put(c, x, y, r, 1, () => dot(c, 0, 0, rx, ry, `rgba(255,255,255,${a})`));
    const fur = (c, S, col, t0, t1, n, k = 0.8, l = 0.03) => {
      for (let i = 0; i < n; i++) {
        const p = at(S, lerp(t0, t1, i / (n - 1)));
        const [x, y] = off(p, k);
        line(c, col, 0.009, x, y, x + p.tx * l * 0.5 + p.nx * l * 0.5, y + p.ty * l * 0.5 + p.ny * l * 0.5, x + p.tx * l + p.nx * l * 0.25, y + p.ty * l + p.ny * l * 0.25);
      }
    };
    // a cat's face, about 2 units wide, turned a little to the left
    const catFace = (c, x, y, s, r, o) => put(c, x, y, r, s, () => {
      [-1, 1].forEach(d => {
        const e = o.ear;
        if (o.round) {
          dot(c, d * 0.72, -0.72, 0.3, 0.29, shade(o.top, 0.9));
          dot(c, d * 0.71, -0.68, 0.18, 0.17, o.inner);
        } else {
          blob(c, shade(o.top, 0.9), d * 0.36, -0.62, d * 0.72, -1.2 * e, d * 0.98, -0.42);
          blob(c, o.inner, d * 0.52, -0.62, d * 0.73, -1.02 * e, d * 0.88, -0.46);
        }
      });
      blob(c, grad(c, 0, -0.9, 0, 0.9, o.top, o.body, o.belly), -0.5, -0.76, 0.3, -0.82, 0.86, -0.42, 0.98, 0.1, 0.6, 0.62, -0.1, 0.86, -0.75, 0.6, -1.0, 0.1, -0.92, -0.42);
      if (o.marks) o.marks();
      [-0.62, 0.3].forEach((ex, i) => {
        lamp(c, ex, -0.1, 0.42, o.eye);
        put(c, ex, -0.1, i ? 0.16 : -0.16, 1, () => {
          dot(c, 0, 0, 0.25, 0.18, '#120a16');
          dot(c, 0, 0.01, 0.2, 0.15, rad(c, 0, 0.04, 0.2, '#ffffff', o.eye, shade(o.eye, 0.75)));
          dot(c, 0, 0, o.round ? 0.075 : 0.05, o.round ? 0.085 : 0.145, '#120a16');
          dot(c, -0.06, -0.06, 0.045, 0.045, '#ffffff');
        });
      });
      [-0.4, -0.04].forEach(mx => dot(c, mx, 0.42, 0.25, 0.2, o.muzzle));
      blob(c, o.nose, -0.38, 0.2, -0.22, 0.16, -0.06, 0.2, -0.22, 0.38);
      line(c, '#2a1420', 0.035, -0.4, 0.5, -0.3, 0.56, -0.22, 0.42, -0.14, 0.56, -0.03, 0.5);
      if (o.round) [-0.5, -0.38, -0.06, 0.06].forEach((X, i) => dot(c, X, 0.38 + (i % 2) * 0.09, 0.025, 0.025, '#2a1420'));
      [-1, 1].forEach(d => [0, 1, 2].forEach(i => line(c, 'rgba(255,255,255,.75)', 0.02, -0.22 + d * 0.32, 0.38 + i * 0.07, -0.22 + d * 0.7, 0.32 + i * 0.09, -0.22 + d * 1.1, 0.24 + i * 0.2)));
    });
    // shell-backed bodies: overlapping rings of armour from tail to head
    const armour = (c, S, n, cols, t0, t1) => {
      for (let i = n - 1; i >= 0; i--) {
        const a = lerp(t0, t1, i / n);
        const b = Math.min(1, lerp(t0, t1, (i + 1.18) / n));
        strip(c, S, -1.0, 1.06, a, b);
        const p = at(S, a);
        const q = at(S, b);
        c.fillStyle = grad(c, p.x + p.nx * p.w, p.y + p.ny * p.w, p.x - p.nx * p.w, p.y - p.ny * p.w, cols[0], cols[1], cols[2]);
        c.fill();
        const [x0, y0] = off(q, 1.06);
        const [x1, y1] = off(q, -1);
        line(c, cols[3], 0.009, x0, y0, q.x + q.tx * 0.02, q.y + q.ty * 0.02, x1, y1);
        const [gx, gy] = off(at(S, (a + b) / 2), 0.55);
        gloss(c, gx, gy, 0.024, 0.008, 0, 0.55);
      }
    };
    const A = {};

    // ================================================================ legends
    // ---- the lake: a swan queen (mute swan: orange bill, black knob, S neck), a fish from the waist down
    A.moswan = (c, sp) => {
      const S = through([[-0.2, 0.09, 0.09], [-0.1, 0.12, 0.15], [0.08, 0.13, 0.155], [0.24, 0.1, 0.095], [0.38, 0.05, 0.04]], 90);
      const e = S[S.length - 1];
      [[-0.7, 0.32, 0], [-0.1, 0.36, 2], [0.5, 0.3, 4]].forEach(([a, l, ph]) => veil(c, e.x - 0.04, e.y, a, l, 0.065, sp.fin, { ph, tip: sp.tip, a: 0.95, end: 0.45, lines: 3, amp: 0.12 }));
      wing(c, -0.06, 0.04, -1.75, -0.55, 8, u => 0.3 + 0.11 * Math.sin(u * 2.6), 0.045, shade(sp.body, 0.84), sp.fin, 0.06);
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.52, t1: 0.99, rows: 6, a: 0.6, lit: 0.6, fill: sp.fin });
      const N = through([[-0.4, -0.24, 0.036], [-0.32, -0.305, 0.038], [-0.235, -0.24, 0.04], [-0.255, -0.12, 0.046], [-0.3, 0.0, 0.058], [-0.2, 0.1, 0.09]], 80);
      flesh(c, N, sp);
      shine(c, N, 0.5, 0.1, 0.9, -0.3);
      dot(c, -0.14, 0.1, 0.1, 0.1, rgba(sp.body, 0.9));
      // near wing in three rows
      wing(c, -0.02, 0.09, -1.35, -0.12, 9, u => 0.28 + 0.16 * Math.sin(u * 2.4 + 0.2), 0.05, sp.body, sp.tip, 0.1);
      wing(c, -0.03, 0.1, -1.15, 0.05, 7, u => 0.2 + 0.09 * Math.sin(u * 2.4), 0.046, '#ffffff', sp.top, 0.1);
      wing(c, -0.05, 0.1, -0.95, 0.15, 5, () => 0.15, 0.042, '#ffffff', '#e6ecff', 0.08);
      dot(c, -0.4, -0.245, 0.058, 0.05, sp.body);
      dot(c, -0.4, -0.26, 0.045, 0.028, '#ffffff');
      blob(c, grad(c, -0.45, 0, -0.56, 0, '#ff7a1a', '#ffa83a'), -0.445, -0.265, -0.5, -0.232, -0.565, -0.205, -0.545, -0.187, -0.49, -0.198, -0.435, -0.212);
      line(c, '#a84a14', 0.005, -0.55, -0.2, -0.5, -0.212, -0.45, -0.222);
      blob(c, '#1a1430', -0.47, -0.287, -0.44, -0.29, -0.415, -0.258, -0.435, -0.21, -0.455, -0.232);
      shinyEye(c, -0.4, -0.25, 0.013, '#5a4a6a');
      crown(c, -0.375, -0.312, 0.045, 0.12);
      sparks(c, [[-0.62, -0.3, 0.036], [0.55, -0.26, 0.042], [0.64, 0.24, 0.034], [-0.44, 0.18, 0.03], [0.0, 0.34, 0.028]], sp.aura);
    };

    // ---- the coral bay: the sea turtle that sailors took for an island
    const flipper = (c, x, y, a, l, w, sp, k = 1) => put(c, x, y, a, 1, () => {
      c.fillStyle = grad(c, 0, 0, l, 0, shade(sp.body, k), shade(sp.top, k));
      const p = () => {
        c.beginPath();
        c.moveTo(0, -w * 0.5);
        c.bezierCurveTo(l * 0.4, -w * 1.1, l * 0.9, -w * 0.7, l, w * 0.35);
        c.bezierCurveTo(l * 0.7, w * 0.25, l * 0.35, w * 0.9, 0, w * 0.55);
        c.closePath();
      };
      p();
      c.fill();
      within(c, p, () => {
        for (let i = 0; i < 18; i++) dot(c, l * (0.08 + ((i * 37) % 90) / 100), w * (-0.65 + ((i * 53) % 120) / 100), l * 0.06, w * 0.13, sp.plate ? rgba(sp.plate, 0.75 * k) : rgba(sp.belly, 0.4 * k));
      });
      line(c, 'rgba(255,255,255,.3)', 0.007, l * 0.1, -w * 0.5, l * 0.5, -w * 0.82, l * 0.88, -w * 0.3);
    });
    const palm = (c, x, y, s, lean) => {
      line(c, '#7a4a24', 0.02 * s, x, y, x + lean * 0.02, y - 0.08 * s, x + lean * 0.06, y - 0.15 * s);
      line(c, '#c08a4a', 0.008 * s, x - 0.003, y, x + lean * 0.02 - 0.003, y - 0.08 * s, x + lean * 0.06 - 0.003, y - 0.15 * s);
      [-2.95, -2.3, -1.5, -0.8, -0.1, 0.35, 2.8].forEach((a, i) => {
        const X = x + lean * 0.06;
        const Y = y - 0.15 * s;
        const l = 0.1 * s;
        c.fillStyle = i % 2 ? '#3aa04a' : '#6ad05a';
        c.beginPath();
        c.moveTo(X, Y);
        c.quadraticCurveTo(X + Math.cos(a) * l * 0.6, Y + Math.sin(a) * l * 0.6 - 0.03 * s, X + Math.cos(a) * l, Y + Math.sin(a) * l * 0.7 + 0.03 * s);
        c.quadraticCurveTo(X + Math.cos(a) * l * 0.45, Y + Math.sin(a) * l * 0.4 + 0.004, X, Y);
        c.fill();
      });
    };
    A.moisle = (c, sp) => {
      flipper(c, 0.26, 0.13, 0.75, 0.22, 0.075, sp, 0.7);
      flipper(c, -0.22, 0.13, 1.0, 0.24, 0.08, sp, 0.65);
      blob(c, sp.body, 0.34, 0.06, 0.5, 0.1, 0.36, 0.14);
      const N = through([[-0.56, -0.02, 0.055], [-0.47, -0.045, 0.082], [-0.37, 0.0, 0.07], [-0.25, 0.07, 0.085]], 60);
      flesh(c, N, sp);
      inBody(c, N, () => { for (let i = 0; i < 16; i++) dot(c, ...off(at(N, 0.3 + ((i * 29) % 68) / 100), -0.1 + ((i * 43) % 100) / 100), 0.016, 0.012, rgba(sp.top, 0.55)); });
      line(c, rgba(shade(sp.top, 0.5), 0.9), 0.008, -0.6, 0.0, -0.545, 0.034, -0.48, 0.012);
      eye(c, -0.51, -0.048, 0.02, '#ffd86a');
      line(c, shade(sp.top, 0.7), 0.014, -0.545, -0.076, -0.51, -0.096, -0.47, -0.078);
      dot(c, -0.592, -0.03, 0.006, 0.005, shade(sp.top, 0.4));
      // plastron, then the shell with coral on its rim
      blob(c, grad(c, 0, 0.08, 0, 0.21, '#fff0c0', '#d8b070'), -0.3, 0.07, 0.0, 0.1, 0.38, 0.07, 0.24, 0.18, 0.0, 0.2, -0.22, 0.17);
      const shell = () => trace(c, [-0.34, 0.09, -0.3, -0.03, -0.14, -0.13, 0.06, -0.155, 0.26, -0.1, 0.38, 0.02, 0.42, 0.11, 0.2, 0.13, -0.1, 0.135]);
      shell();
      c.fillStyle = grad(c, 0, -0.16, 0, 0.14, '#7ab86a', '#3a8a6a', '#1c5a5c');
      c.fill();
      within(c, shell, () => {
        [[-0.24, 0.02], [-0.08, -0.03], [0.09, -0.035], [0.25, 0.01], [-0.17, 0.12], [0.0, 0.09], [0.17, 0.09], [0.34, 0.11]].forEach(([x, y], i) => {
          const p = [];
          for (let j = 0; j < 6; j++) p.push(x + Math.cos((j / 6) * TAU) * 0.088, y + Math.sin((j / 6) * TAU) * 0.062);
          blob(c, i % 2 ? '#4aa07a' : '#3f8f74', ...p);
          blob(c, 'rgba(180,240,180,.28)', ...p.map((v, k) => (k % 2 ? y - 0.008 + (v - y) * 0.6 : x + (v - x) * 0.6)));
        });
      });
      [[-0.32, 0.1], [-0.2, 0.125], [-0.05, 0.135], [0.1, 0.133], [0.25, 0.125], [0.38, 0.108]].forEach(([x, y], i) => {
        dot(c, x, y, 0.034, 0.018, i % 2 ? '#c8a860' : '#e0c480');
        dot(c, x - 0.006, y - 0.005, 0.018, 0.006, 'rgba(255,255,255,.5)');
      });
      [[-0.27, 0.09, '#ff7a9a'], [0.31, 0.08, '#ffa04a'], [0.36, 0.07, '#ff7ac0']].forEach(([x, y, q]) => [[-0.6, 0.05], [0, 0.065], [0.6, 0.05]].forEach(([a, l]) => {
        line(c, q, 0.012, x, y, x + Math.sin(a) * l * 0.4, y - l * 0.6, x + Math.sin(a) * l, y - l);
        dot(c, x + Math.sin(a) * l, y - l, 0.009, 0.009, shade(q, 1.4));
      }));
      // the island: beach, green hill, waterfall, a hut and palms
      blob(c, '#ffe6a4', -0.2, -0.09, -0.08, -0.145, 0.1, -0.165, 0.26, -0.115, 0.3, -0.07, 0.06, -0.11);
      blob(c, grad(c, 0, -0.33, 0, -0.12, '#a4e86a', '#3a9a4a'), -0.06, -0.14, -0.01, -0.21, 0.07, -0.31, 0.14, -0.29, 0.2, -0.19, 0.24, -0.12, 0.08, -0.13);
      blob(c, '#8a8a9a', 0.06, -0.3, 0.09, -0.335, 0.13, -0.3, 0.12, -0.25, 0.08, -0.25);
      blob(c, 'rgba(255,255,255,.35)', 0.065, -0.3, 0.09, -0.328, 0.1, -0.29, 0.08, -0.265);
      line(c, '#bff0ff', 0.018, 0.1, -0.28, 0.105, -0.21, 0.085, -0.13);
      line(c, '#ffffff', 0.006, 0.1, -0.28, 0.102, -0.21, 0.082, -0.13);
      dot(c, 0.08, -0.128, 0.034, 0.009, '#e8fcff');
      palm(c, -0.11, -0.13, 1.25, -0.5);
      palm(c, 0.2, -0.13, 1.05, 0.7);
      poly(c, '#d8a45a', -0.045, -0.13, -0.045, -0.165, 0.005, -0.165, 0.005, -0.135);
      poly(c, '#8a5428', -0.062, -0.16, -0.02, -0.2, 0.022, -0.16);
      dot(c, -0.02, -0.147, 0.007, 0.009, '#ffe98a');
      flipper(c, 0.24, 0.14, 0.95, 0.19, 0.07, sp, 1);
      flipper(c, -0.18, 0.13, 0.72, 0.32, 0.1, sp, 1);
      FX.bubbles(c);
      sparks(c, [[-0.4, -0.27, 0.03], [0.46, -0.24, 0.036], [0.62, 0.02, 0.028]], sp.aura);
    };

    // ---- Ha Long: the Fighting Cocks islet awake, a junglefowl of the sea on its rocks
    const karst = (c, x, y, s) => {
      blob(c, grad(c, x - 0.08 * s, y - 0.16 * s, x + 0.08 * s, y, '#a8b4b0', '#5a6a6c'), x - 0.1 * s, y, x - 0.085 * s, y - 0.09 * s, x - 0.03 * s, y - 0.17 * s, x + 0.03 * s, y - 0.15 * s, x + 0.07 * s, y - 0.07 * s, x + 0.1 * s, y);
      blob(c, '#4a9a4a', x - 0.075 * s, y - 0.11 * s, x - 0.03 * s, y - 0.18 * s, x + 0.035 * s, y - 0.155 * s, x + 0.045 * s, y - 0.115 * s, x - 0.01 * s, y - 0.125 * s);
      blob(c, '#7ac85a', x - 0.05 * s, y - 0.14 * s, x - 0.025 * s, y - 0.175 * s, x + 0.02 * s, y - 0.158 * s, x - 0.01 * s, y - 0.14 * s);
      line(c, 'rgba(40,54,60,.5)', 0.006 * s, x - 0.03 * s, y - 0.1 * s, x - 0.035 * s, y - 0.05 * s, x - 0.02 * s, y - 0.01 * s);
      line(c, 'rgba(230,250,255,.8)', 0.01 * s, x - 0.12 * s, y + 0.004, x, y + 0.02 * s, x + 0.12 * s, y + 0.004);
    };
    A.morooster = (c, sp) => {
      // sickle tail, the feathers end in fins
      [[-1.25, 0.42, 0.05], [-0.98, 0.5, 0.055], [-0.7, 0.52, 0.055], [-0.42, 0.5, 0.05], [-0.12, 0.45, 0.05], [0.18, 0.36, 0.045]].forEach(([a, l, w], i) => {
        const T = spine(t => {
          const b = a + t * t * 1.15;
          return [0.16 + Math.cos(b) * l * t * 0.95, 0.02 + Math.sin(b) * l * t * 0.82, w * Math.sin(Math.PI * (0.12 + t * 0.86))];
        }, 40);
        const m = T[39];
        strip(c, T, -1, 1);
        c.fillStyle = grad(c, 0.16, 0, m.x, m.y, i % 2 ? '#0a5a5a' : '#12408a', i % 2 ? '#1fc09a' : '#2a8ae8', i % 2 ? '#8af0b8' : '#8ae0ff');
        c.fill();
        shine(c, T, 0.35, 0.15, 0.85, 0.3);
      });
      karst(c, -0.24, 0.375, 0.95);
      karst(c, 0.1, 0.375, 0.8);
      // shanks, spurs and claws on the rock
      [[-0.1, 0.17, -0.22, 0.21], [0.04, 0.18, 0.09, 0.25]].forEach(([x, y, X, Y]) => {
        line(c, '#c8841a', 0.03, x, y, (x + X) / 2 + 0.02, (y + Y) / 2, X, Y);
        line(c, '#ffe6a0', 0.012, (x + X) / 2 + 0.01, (y + Y) / 2 + 0.01, (x + X) / 2 + 0.03, (y + Y) / 2 + 0.01, (x + X) / 2 + 0.045, (y + Y) / 2 - 0.01);
        [-0.06, -0.02, 0.05].forEach(d => line(c, '#ffc83a', 0.017, X, Y, X + d * 0.6, Y + 0.01, X + d, Y + 0.028));
      });
      const S = through([[-0.3, -0.16, 0.07], [-0.22, -0.02, 0.115], [-0.06, 0.07, 0.15], [0.1, 0.06, 0.125], [0.24, 0.0, 0.055]], 90);
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.36, t1: 0.96, rows: 7, a: 0.6, lit: 0.6, fill: '#5af0c0' });
      wing(c, -0.05, 0.03, 0.62, -0.05, 6, u => 0.25 + 0.04 * u, 0.05, '#c8341a', '#ffb03a', 0.05);
      wing(c, -0.06, 0.02, 0.6, 0.0, 5, () => 0.15, 0.045, '#1f9a8a', '#8af0d0', 0.05);
      // hackle: a golden mane of long feathers
      for (let i = 0; i < 13; i++) plume(c, ...off(at(S, 0.02 + (i % 4) * 0.045), 0.85 - (i / 12) * 1.75), 0.7 + (i / 12) * 0.75, 0.2 - (i % 3) * 0.018, 0.026, i % 2 ? '#ff9a1a' : '#ffc83a', '#fff2a0');
      // head, comb, wattles
      blob(c, grad(c, -0.36, -0.38, -0.3, -0.22, '#ff6a4a', '#d81a2a'), -0.4, -0.25, -0.425, -0.325, -0.385, -0.31, -0.365, -0.372, -0.33, -0.325, -0.29, -0.365, -0.275, -0.31, -0.22, -0.315, -0.25, -0.235, -0.32, -0.225);
      dot(c, -0.325, -0.2, 0.09, 0.075, grad(c, 0, -0.28, 0, -0.12, '#ffc83a', '#ff8a1a'));
      blob(c, '#e0283a', -0.385, -0.21, -0.35, -0.245, -0.29, -0.225, -0.3, -0.18, -0.36, -0.17);
      dot(c, -0.275, -0.18, 0.018, 0.024, '#fff2dc');
      blob(c, grad(c, -0.4, 0, -0.5, 0, '#ffb01a', '#fff0a0'), -0.4, -0.225, -0.45, -0.215, -0.505, -0.17, -0.45, -0.172, -0.395, -0.178);
      line(c, '#a85a0a', 0.006, -0.49, -0.175, -0.44, -0.192, -0.395, -0.195);
      blob(c, '#e8283a', -0.4, -0.165, -0.365, -0.17, -0.355, -0.1, -0.385, -0.075, -0.41, -0.11);
      dot(c, -0.39, -0.13, 0.008, 0.018, 'rgba(255,255,255,.45)');
      eye(c, -0.345, -0.208, 0.018, '#ffb02a');
      line(c, '#7a1a1a', 0.01, -0.375, -0.236, -0.345, -0.242, -0.315, -0.226);
      sparks(c, [[-0.58, -0.28, 0.036], [0.5, 0.26, 0.034], [-0.52, 0.14, 0.03], [0.06, -0.33, 0.034]], sp.aura);
    };

    // ---- the Mekong: the otter general who saved a prince
    A.mootter = (c, sp) => {
      const S = through([[-0.4, -0.12, 0.09], [-0.27, -0.03, 0.105], [-0.08, 0.05, 0.13], [0.14, 0.05, 0.13], [0.32, 0.03, 0.075], [0.5, -0.05, 0.042], [0.7, -0.08, 0.014]], 120);
      limb(c, shade(sp.body, 0.62), 0.06, 0.2, 0.1, 0.3, 0.18, 0.4, 0.2, 0.045);
      // the cape of office
      [[-0.42, 0.52, 0], [-0.22, 0.6, 1.7], [0.0, 0.5, 3.2]].forEach(([a, l, ph], i) => veil(c, -0.24, -0.08 + i * 0.012, a, l, 0.085, i === 1 ? '#ff4a3a' : '#c81a2a', { ph, tip: '#ffb03a', a: 1, end: 0.75, lines: 2, amp: 0.09 }));
      flesh(c, S, sp);
      inBody(c, S, () => {
        strip(c, S, -1, -0.42, 0.04, 0.72);
        c.fillStyle = rgba(sp.belly, 0.7);
        c.fill();
      });
      fur(c, S, rgba(sp.top, 0.55), 0.3, 0.86, 22, 0.55, 0.03);
      fur(c, S, rgba(sp.belly, 0.3), 0.28, 0.8, 18, 0.1, 0.028);
      shine(c, S, 0.32, 0.2, 0.9);
      // webbed hind foot
      line(c, sp.body, 0.065, 0.2, 0.12, 0.27, 0.19, 0.28, 0.24);
      fan(c, 0.27, 0.235, 1.5, 0.25, 0.1, sp.top, { n: 4, tip: sp.fin, notch: 0.25, ta: 1, root: 0.03 });
      // gold breastplate
      strip(c, S, -1.04, 1.04, 0.19, 0.31);
      c.fillStyle = grad(c, -0.25, -0.15, -0.2, 0.14, '#fff0a0', '#ffb82a', '#c87a14');
      c.fill();
      inBody(c, S, () => scales(c, S, '#8a4a0a', { t0: 0.19, t1: 0.31, rows: 6, a: 0.8, lit: 0.8 }), 0.19, 0.31);
      [0.19, 0.31].forEach(t => line(c, '#c81a2a', 0.014, ...off(at(S, t), 1.04), at(S, t).x, at(S, t).y, ...off(at(S, t), -1.04)));
      // a flat broad head with small round ears
      [[-0.53, -0.185], [-0.29, -0.195]].forEach(([x, y]) => {
        dot(c, x, y, 0.032, 0.03, shade(sp.body, 0.8));
        dot(c, x, y + 0.006, 0.018, 0.016, '#c88a70');
      });
      dot(c, -0.41, -0.13, 0.148, 0.112, rad(c, -0.44, -0.18, 0.2, shade(sp.body, 1.25), sp.body, sp.top));
      dot(c, -0.45, -0.08, 0.092, 0.06, sp.belly);
      [-0.49, -0.335].forEach(x => shinyEye(c, x, -0.145, 0.02, '#8a5a2a'));
      blob(c, '#2a1820', -0.485, -0.112, -0.448, -0.122, -0.41, -0.112, -0.448, -0.08);
      dot(c, -0.458, -0.108, 0.008, 0.005, 'rgba(255,255,255,.7)');
      line(c, '#2a1820', 0.007, -0.482, -0.062, -0.462, -0.05, -0.448, -0.078, -0.434, -0.05, -0.412, -0.062);
      [-1, 1].forEach(d => [0, 1, 2].forEach(i => line(c, 'rgba(255,250,235,.85)', 0.005, -0.448 + d * 0.05, -0.085 + i * 0.013, -0.448 + d * 0.1, -0.09 + i * 0.018, -0.448 + d * 0.155, -0.1 + i * 0.034)));
      // helmet with a red plume
      veil(c, -0.395, -0.32, -0.25, 0.24, 0.034, '#ff3a3a', { ph: 1, tip: '#ff9a4a', a: 1, end: 0.7, lines: 1 });
      blob(c, grad(c, -0.45, -0.32, -0.35, -0.2, '#fff2b0', '#ffc02a', '#b8700f'), -0.505, -0.205, -0.485, -0.265, -0.4, -0.305, -0.325, -0.27, -0.295, -0.21, -0.4, -0.225);
      line(c, '#c81a2a', 0.018, -0.51, -0.2, -0.4, -0.235, -0.292, -0.205);
      poly(c, '#ffd23a', -0.41, -0.29, -0.398, -0.355, -0.386, -0.29);
      dot(c, -0.402, -0.258, 0.019, 0.019, '#fff6c8');
      dot(c, -0.402, -0.258, 0.013, 0.013, '#3ac8a0');
      // paws around a golden carp
      put(c, -0.4, 0.12, -0.25, 0.3, () => noble(c, { kind: 'koi', top: '#e8740a', body: '#ffc83a', belly: '#fff4c0', fin: '#ff6a2a', tip: '#ffe08a', scales: '#c8641a', er: 0.03 }));
      limb(c, sp.body, 0.05, -0.27, 0.06, -0.34, 0.13, -0.4, 0.11, 0.036, sp.top);
      limb(c, shade(sp.body, 0.85), 0.045, -0.25, 0.08, -0.26, 0.17, -0.33, 0.165, 0.034, sp.top);
      sparks(c, [[-0.64, -0.24, 0.034], [0.6, 0.18, 0.034], [0.1, -0.33, 0.032], [0.02, 0.33, 0.028]], sp.aura);
    };

    // ---- Phu Quoc: the pearl island's mermaid
    A.momermaid = (c, sp) => {
      const skin = '#ffd9bf';
      const S = through([[-0.2, 0.06, 0.066], [-0.08, 0.13, 0.092], [0.08, 0.19, 0.092], [0.24, 0.17, 0.07], [0.37, 0.05, 0.045], [0.43, -0.06, 0.026]], 110);
      const e = S[S.length - 1];
      // hair behind, long and streaming
      [[-0.32, 0.5, 0], [-0.1, 0.6, 1.4], [0.12, 0.58, 2.6], [0.32, 0.46, 4], [0.55, 0.32, 5]].forEach(([a, l, ph], i) => veil(c, -0.33, -0.18 + i * 0.016, a, l, 0.075, i % 2 ? sp.hair : shade(sp.hair, 0.82), { ph, tip: sp.hair2, a: 1, end: 0.65, lines: 3, amp: 0.1 }));
      // fluke
      [[-1.75, 0.27, 0], [-0.35, 0.3, 2.5], [-1.05, 0.22, 4]].forEach(([a, l, ph]) => veil(c, e.x, e.y + 0.02, a, l, 0.07, sp.fin, { ph, tip: sp.tip, a: 0.95, end: 0.6, lines: 4, amp: 0.1 }));
      ridge(c, S, 0.3, 0.8, u => 0.07 * Math.sin(Math.PI * (0.1 + u * 0.8)), sp.fin, { rays: 8, tip: sp.tip, cut: 0.3 });
      line(c, shade(skin, 0.86), 0.034, -0.24, -0.02, -0.34, 0.06, -0.44, 0.05);
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.08, t1: 0.98, rows: 7, a: 0.6, lit: 0.8, fill: sp.tip });
      shine(c, S, 0.5, 0.06, 0.9);
      // torso, a bodice of shell and pearls
      const B = through([[-0.285, -0.08, 0.04], [-0.255, -0.03, 0.072], [-0.215, 0.03, 0.054], [-0.18, 0.075, 0.066]], 50);
      flesh(c, B, { top: '#f0b898', body: skin, belly: '#fff0e2' });
      strip(c, B, -1.04, 1.04, 0.3, 0.72);
      c.fillStyle = grad(c, -0.32, 0, -0.18, 0, '#ffe6f4', '#ff9ac8', '#c86ad8');
      c.fill();
      [-0.6, -0.2, 0.2, 0.6].forEach(k => line(c, 'rgba(255,255,255,.6)', 0.005, ...off(at(B, 0.7), k * 0.6), ...off(at(B, 0.5), k * 0.9), ...off(at(B, 0.32), k)));
      for (let i = 0; i < 7; i++) dot(c, ...off(at(B, 0.88), -1.05 + i * 0.35), 0.012, 0.012, i % 2 ? '#ffffff' : '#ffe9b0');
      fan(c, -0.16, 0.12, 1.9, 0.9, 0.12, sp.fin, { n: 5, tip: sp.tip, ta: 0.8 });
      // head
      dot(c, -0.35, -0.17, 0.135, 0.13, sp.hair);
      dot(c, -0.375, -0.145, 0.108, 0.103, rad(c, -0.4, -0.17, 0.14, '#fff2e6', skin, '#f6c4a4'));
      [-0.435, -0.33].forEach(x => {
        shinyEye(c, x, -0.145, 0.024, '#2ab8c8');
        line(c, '#3a1a3a', 0.009, x - 0.028, -0.165, x, -0.186, x + 0.03, -0.17);
        dot(c, x + (x < -0.4 ? -0.018 : 0.026), -0.102, 0.02, 0.011, 'rgba(255,110,140,.5)');
      });
      line(c, '#b83a5a', 0.008, -0.405, -0.09, -0.386, -0.074, -0.367, -0.09);
      // fringe, side lock and an ear fin
      blob(c, grad(c, -0.45, -0.3, -0.3, -0.15, shade(sp.hair, 1.3), sp.hair), -0.49, -0.15, -0.47, -0.265, -0.36, -0.315, -0.24, -0.265, -0.215, -0.14, -0.255, -0.17, -0.3, -0.235, -0.37, -0.205, -0.42, -0.235, -0.465, -0.2);
      line(c, 'rgba(255,255,255,.55)', 0.012, -0.44, -0.262, -0.37, -0.296, -0.29, -0.262);
      veil(c, -0.25, -0.18, 1.25, 0.26, 0.036, sp.hair, { ph: 0.5, tip: sp.hair2, a: 1, end: 0.9, lines: 2 });
      fan(c, -0.258, -0.14, -0.7, 0.6, 0.08, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
      // tiara: starfish and pearls
      for (let i = 0; i < 7; i++) dot(c, -0.455 + i * 0.03, -0.262 - Math.sin((i / 6) * Math.PI) * 0.046, 0.011, 0.011, '#ffffff');
      put(c, -0.29, -0.27, 0.3, 0.05, () => blob(c, '#ff8a4a', ...Array.from({ length: 20 }, (_, i) => (i % 2 ? Math.sin : Math.cos)((Math.floor(i / 2) / 10) * TAU - 1.57) * (Math.floor(i / 2) % 2 ? 0.45 : 1))));
      // near arm and its pearl
      line(c, skin, 0.036, -0.27, -0.02, -0.3, 0.07, -0.42, 0.09);
      dot(c, -0.44, 0.09, 0.024, 0.02, skin);
      lamp(c, -0.5, 0.045, 0.2, '#fff0fc');
      dot(c, -0.5, 0.045, 0.058, 0.058, rad(c, -0.52, 0.025, 0.085, '#ffffff', '#ffeefc', '#c8d0ff', '#b0a0e0'));
      sparks(c, [[-0.52, 0.02, 0.03], [-0.62, -0.26, 0.036], [0.6, 0.24, 0.036], [0.12, -0.32, 0.034], [-0.42, 0.3, 0.028]], sp.aura);
    };

    // ---- Hoi An: the edible-nest swiftlet queen of the Cham Islands: sooty back, pale rump and belly, tiny bill, scythe wings, notched tail
    A.moswift = (c, sp) => {
      if (!flat()) [[0.1, 0.33, 0.2], [0.32, 0.29, 0.16], [-0.16, 0.35, 0.15]].forEach(([x, y, r]) => lamp(c, x, y, r, '#fff0e0'));
      const e = [0.27, 0.1];
      // gold silk trailing, then the short notched tail
      [[0.0, 0.42, 1], [0.32, 0.38, 3]].forEach(([a, l, ph]) => veil(c, e[0] - 0.03, e[1], a, l, 0.026, sp.tip, { ph, tip: '#fff6d8', a: 0.95, end: 0.3, lines: 1, amp: 0.1 }));
      [[-0.2, 0.22], [0.6, 0.21], [-0.05, 0.18], [0.44, 0.17], [0.2, 0.14]].forEach(([a, l]) => plume(c, e[0] - 0.05, e[1], a, l, 0.04, shade(sp.top, 1.05), sp.fin, 0.3));
      // scythe wings: long outer primaries, very short arms
      const scythe = (x, y, a0, a1, l0, l1, k) => {
        for (let i = 9; i >= 0; i--) {
          const u = i / 9;
          const l = lerp(l0, l1, Math.pow(u, 0.65));
          const T = spine(t => {
            const b = lerp(a0, a1, u) + t * t * 0.55 * k;
            return [x + u * 0.1 + Math.cos(b) * l * t, y + u * 0.02 + Math.sin(b) * l * t, 0.024 * Math.sin(Math.PI * (0.2 + t * 0.79))];
          }, 26);
          strip(c, T, -1, 1);
          c.fillStyle = grad(c, x, y, T[25].x, T[25].y, shade(sp.top, 1.35 - u * 0.1), shade(sp.top, 0.9 + u * 0.35), sp.fin);
          c.fill();
          c.strokeStyle = 'rgba(255,255,255,.2)';
          c.lineWidth = 0.004;
          c.stroke();
        }
      };
      scythe(-0.12, -0.05, -1.45, -0.25, 0.44, 0.16, 1);
      const S = through([[-0.42, -0.1, 0.05], [-0.33, -0.09, 0.085], [-0.18, -0.02, 0.105], [0.02, 0.05, 0.085], [0.18, 0.09, 0.05], [0.3, 0.1, 0.026]], 90);
      flesh(c, S, sp);
      inBody(c, S, () => {
        strip(c, S, -1, -0.15, 0.02, 0.85);
        c.fillStyle = rgba(sp.belly, 0.8);
        c.fill();
        strip(c, S, -1, 1, 0.7, 0.84);
        c.fillStyle = rgba(sp.belly, 0.75);
        c.fill();
        for (let i = 0; i < 26; i++) {
          const p = off(at(S, 0.18 + ((i * 23) % 60) / 100), -0.85 + ((i * 41) % 70) / 100);
          line(c, 'rgba(110,100,130,.4)', 0.006, p[0], p[1], p[0] + 0.012, p[1] + 0.008, p[0] + 0.024, p[1] + 0.004);
        }
      });
      shine(c, S, 0.55, 0.05, 0.7);
      scythe(-0.13, 0.0, 0.95, 0.25, 0.44, 0.15, -1);
      for (let i = 0; i < 6; i++) plume(c, -0.14 + i * 0.016, -0.005 + i * 0.006, lerp(0.95, 0.25, i / 5), 0.13, 0.034, sp.body, '#dfe8ff', 0.4);
      // small hooked bill with a wide gape, big dark eye
      blob(c, '#1f1826', -0.452, -0.125, -0.485, -0.115, -0.503, -0.09, -0.48, -0.09, -0.452, -0.085);
      line(c, '#1f1826', 0.007, -0.49, -0.096, -0.46, -0.084, -0.425, -0.078);
      shinyEye(c, -0.4, -0.115, 0.024, '#6a4a3a');
      // a crown woven like the prized white nest
      blob(c, grad(c, -0.4, -0.24, -0.3, -0.15, '#ffffff', '#ffe8b8', '#e0b060'), -0.425, -0.17, -0.44, -0.225, -0.36, -0.235, -0.275, -0.205, -0.29, -0.14, -0.35, -0.145);
      for (let i = 0; i < 6; i++) line(c, i % 2 ? '#c8944a' : '#ffffff', 0.006, -0.43 + i * 0.006, -0.18 - i * 0.01, -0.36, -0.16 - i * 0.013, -0.28, -0.155 - i * 0.01);
      [[-0.4, -0.238], [-0.355, -0.248], [-0.31, -0.23]].forEach(([x, y]) => {
        dot(c, x, y, 0.021, 0.026, '#ffffff');
        dot(c, x + 0.004, y + 0.006, 0.013, 0.014, '#e6ecff');
      });
      sparks(c, [[-0.62, -0.26, 0.034], [0.56, -0.24, 0.038], [-0.5, 0.2, 0.03], [0.62, 0.32, 0.03]], sp.aura);
    };

    // ---- the Amazon: the jaguar that rules the flooded forest (open rosettes with dots inside, round ears, heavy jaw)
    const rosette = (c, x, y, r, i, dark, mid) => {
      dot(c, x, y, r * 0.75, r * 0.62, mid);
      for (let j = 0; j < 5; j++) {
        const a = (j / 5) * TAU + i;
        dot(c, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.72, r * 0.33, r * 0.27, dark);
      }
      dot(c, x, y, r * 0.17, r * 0.15, dark);
    };
    A.mojaguar = (c, sp) => {
      const S = through([[-0.33, -0.08, 0.115], [-0.18, -0.03, 0.14], [0.0, 0.03, 0.12], [0.18, 0.08, 0.1], [0.36, 0.05, 0.058], [0.48, -0.05, 0.03]], 110);
      const e = S[S.length - 1];
      finLeg(c, -0.22, 0.06, 2.3, 0.22, 0.12, '#157a42', '#6ac85a');
      // tail: rainforest leaves in place of a fluke
      [[-1.75, 0.22], [-1.25, 0.3], [-0.75, 0.33], [-0.25, 0.28], [0.25, 0.2]].forEach(([a, l], i) => plume(c, e.x - 0.01, e.y, a, l, 0.075, i % 2 ? '#1f8a4a' : '#2ab05a', '#b8f07a', 0.7));
      for (let i = 0; i < 7; i++) {
        const p = off(at(S, 0.42 + i * 0.075), 0.85);
        plume(c, p[0], p[1], -1.0 + i * 0.07, 0.13 - i * 0.007, 0.045, '#1f8a4a', '#a8f07a', 0.6);
      }
      flesh(c, S, sp);
      inBody(c, S, () => {
        for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) {
          const t = 0.1 + i * 0.068;
          rosette(c, ...off(at(S, t), 0.8 - j * 0.47 - (i % 2) * 0.22), 0.036 - t * 0.02, i + j, sp.spots, shade(sp.body, 0.8));
        }
      });
      scales(c, S, '#0f6a3a', { t0: 0.7, t1: 0.99, rows: 6, a: 0.75, lit: 0.6, fill: '#3ad07a' });
      shine(c, S, 0.4, 0.1, 0.9);
      // jade and feather collar
      strip(c, S, -1.02, 1.02, 0.18, 0.235);
      c.fillStyle = '#0fa08a';
      c.fill();
      for (let i = 0; i < 8; i++) {
        const p = off(at(S, 0.25), -0.95 + i * 0.27);
        plume(c, p[0], p[1], 0.35 + (0.5 - i / 7) * 0.7, 0.075, 0.026, ['#ff4a3a', '#ffc83a', '#2a8af0'][i % 3], '#ffffff', 0.4);
        dot(c, ...off(at(S, 0.21), -0.95 + i * 0.27), 0.012, 0.012, '#ffd86a');
      }
      finLeg(c, -0.13, 0.08, 1.75, 0.27, 0.15, '#2ab05a', '#b8f07a');
      catFace(c, -0.38, -0.15, 0.17, -0.04, {
        round: 1, top: sp.top, body: sp.body, belly: sp.belly, inner: '#3a2018', eye: sp.eye, muzzle: '#fff6e0', nose: '#d8707a',
        marks() {
          [[-0.55, -0.55], [-0.2, -0.66], [0.15, -0.58], [0.45, -0.45], [-0.36, -0.42], [0.0, -0.42], [0.72, -0.1], [0.7, 0.2], [-0.86, 0.12], [0.56, 0.42]].forEach(([x, y], i) => dot(c, x, y, 0.085 - (i % 3) * 0.015, 0.06, sp.spots));
          blob(c, '#ffffff', -0.8, -0.32, -0.62, -0.4, -0.45, -0.3, -0.62, -0.28);
          blob(c, '#ffffff', 0.14, -0.3, 0.3, -0.4, 0.5, -0.3, 0.3, -0.28);
          lamp(c, -0.18, -0.52, 0.4, '#5affa0');
          blob(c, '#3ae08a', -0.18, -0.68, -0.09, -0.52, -0.18, -0.36, -0.27, -0.52);
        },
      });
      sparks(c, [[-0.64, -0.28, 0.034], [0.18, -0.3, 0.036], [0.64, 0.22, 0.034], [0.0, 0.33, 0.028]], sp.aura);
    };

    // ---- Mount Fuji: a nine-tailed fox, each tail a koi's veil
    const foxfire = (c, x, y, s) => {
      lamp(c, x, y, 0.13 * s, '#5ab8ff');
      blob(c, 'rgba(90,184,255,.85)', x - 0.03 * s, y + 0.02 * s, x - 0.026 * s, y - 0.02 * s, x + 0.012 * s, y - 0.075 * s, x + 0.014 * s, y - 0.03 * s, x + 0.034 * s, y + 0.01 * s, x, y + 0.038 * s);
      blob(c, '#e8fbff', x - 0.013 * s, y + 0.016 * s, x - 0.004 * s, y - 0.026 * s, x + 0.016 * s, y + 0.01 * s, x, y + 0.026 * s);
    };
    A.mokitsune = (c, sp) => {
      for (let i = 0; i < 9; i++) {
        const k = [0, 8, 1, 7, 2, 6, 3, 5, 4][i];
        const a = -1.5 + k * 0.3;
        const l = 0.46 + 0.14 * Math.sin((k / 8) * Math.PI) - Math.max(0, Math.abs(a) - 0.7) * 0.12;
        const T = spine(t => {
          const b = a * 0.86 + Math.sin(t * 3 + k) * 0.13;
          return [0.1 + Math.cos(b) * l * t, 0.08 + Math.sin(b) * l * t * 0.93, 0.05 * Math.sin(Math.PI * Math.min(1, 0.08 + t * 0.9)) * (0.6 + t * 0.7)];
        }, 44);
        const m = T[43];
        strip(c, T, -1, 1);
        c.fillStyle = grad(c, 0.1, 0.1, m.x, m.y, shade(sp.body, 0.86), sp.body, sp.fin, sp.tip);
        c.fill();
        c.strokeStyle = rgba(shade(sp.top, 0.8), 0.6);
        c.lineWidth = 0.006;
        c.stroke();
        [-0.4, 0.3].forEach(q => {
          c.beginPath();
          for (let j = 6; j < 40; j++) c.lineTo(...off(T[j], q));
          c.strokeStyle = 'rgba(255,255,255,.55)';
          c.lineWidth = 0.004;
          c.stroke();
        });
      }
      finLeg(c, -0.18, 0.08, 2.35, 0.2, 0.1, '#d9835a', sp.fin);
      const S = through([[-0.3, -0.06, 0.07], [-0.2, 0.03, 0.1], [-0.04, 0.09, 0.1], [0.12, 0.11, 0.09], [0.2, 0.1, 0.05]], 80);
      flesh(c, S, sp);
      scales(c, S, '#e8b0a0', { t0: 0.5, t1: 0.98, rows: 6, a: 0.5, lit: 0.8, fill: '#ffb890' });
      finLeg(c, 0.1, 0.15, 1.35, 0.17, 0.09, sp.fin, sp.tip);
      finLeg(c, -0.12, 0.11, 1.8, 0.24, 0.12, sp.fin, sp.tip);
      for (let i = 0; i < 8; i++) plume(c, -0.33 + i * 0.022, -0.05 + i * 0.012, 2.0 - i * 0.2, 0.13, 0.036, '#ffffff', '#ffe4d6', 0.2);
      // red rope and bell
      line(c, '#e0283a', 0.022, -0.4, -0.04, -0.3, 0.04, -0.2, -0.06);
      dot(c, -0.3, 0.015, 0.027, 0.027, rad(c, -0.31, 0.005, 0.035, '#fff6c0', '#ffc83a', '#b8740f'));
      line(c, '#7a4a0a', 0.006, -0.315, 0.02, -0.3, 0.026, -0.285, 0.02);
      // the head: big ears, wide cheeks, a narrow muzzle
      put(c, -0.33, -0.15, -0.05, 0.155, () => {
        [[-1, -0.66], [1, 0.5]].forEach(([d, x]) => {
          blob(c, sp.body, x - 0.34, -0.42, x + d * 0.16, -1.36, x + 0.36, -0.36);
          blob(c, sp.fin, x - 0.16, -0.55, x + d * 0.13, -1.12, x + 0.2, -0.5);
        });
        blob(c, grad(c, 0, -0.7, 0, 0.8, '#ffffff', sp.body, '#ffe6da'), -0.62, -0.58, 0.0, -0.68, 0.62, -0.5, 1.05, 0.05, 0.62, 0.32, 0.12, 0.52, -0.3, 0.92, -0.62, 0.5, -1.0, 0.26, -1.05, -0.05);
        [-0.68, 0.18].forEach((x, i) => put(c, x, 0.0, i ? -0.28 : 0.28, 1, () => {
          dot(c, 0, 0, 0.23, 0.1, '#2a1020');
          dot(c, 0.0, 0.01, 0.11, 0.09, '#ffb82a');
          dot(c, 0, 0, 0.035, 0.085, '#2a1020');
          line(c, '#e0283a', 0.07, i ? 0.2 : -0.2, -0.05, i ? 0.3 : -0.3, -0.12, i ? 0.42 : -0.42, -0.2);
        }));
        dot(c, -0.33, 0.74, 0.1, 0.08, '#3a1a2a');
        line(c, '#7a3a4a', 0.035, -0.55, 0.52, -0.44, 0.66, -0.33, 0.6, -0.2, 0.64, -0.08, 0.46);
        [[-0.27, -0.42, 0], [-0.4, -0.36, -0.35], [-0.12, -0.38, 0.35]].forEach(([x, y, r]) => put(c, x, y, r, 1, () => dot(c, 0, 0, 0.05, 0.15, '#e0283a')));
        [[-0.86, 0.2, -1], [0.62, 0.12, 1]].forEach(([x, y, d]) => [0, 0.12].forEach(q => line(c, '#e0283a', 0.045, x, y + q, x + d * 0.1, y + q - 0.02, x + d * 0.22, y + q - 0.09)));
      });
      [[-0.6, -0.2, 1], [-0.56, 0.12, 0.8], [0.02, -0.33, 0.8], [-0.08, 0.34, 0.7]].forEach(q => foxfire(c, ...q));
    };

    // ---- the Flower Wharf: the golden goat that opens the year: swept ringed horns, beard, slot pupils, cloven hooves
    A.mogoat = (c, sp) => {
      const S = through([[-0.24, 0.0, 0.1], [-0.12, 0.07, 0.135], [0.06, 0.08, 0.13], [0.24, 0.09, 0.088], [0.4, 0.04, 0.05], [0.48, -0.06, 0.028]], 110);
      const N = through([[-0.33, -0.14, 0.06], [-0.27, -0.07, 0.08], [-0.2, 0.02, 0.115]], 40);
      const e = S[S.length - 1];
      const horn = (x, y, s, dark) => {
        const H = spine(t => [x + s * (0.02 + t * 0.3), y - s * (0.2 * Math.sin(t * 2.35)), s * 0.036 * (1 - t * 0.88)], 40);
        strip(c, H, -1, 1);
        c.fillStyle = dark ? '#8a5418' : grad(c, x, y, x + s * 0.3, y - 0.1, '#a8681f', '#e8b45a', '#fff0c0');
        c.fill();
        for (let i = 2; i < 30; i += 3) line(c, 'rgba(90,48,10,.6)', 0.007, ...off(H[i], 1), H[i].x + 0.004, H[i].y, ...off(H[i], -1));
      };
      finLeg(c, -0.19, 0.09, 2.35, 0.21, 0.11, '#cc552e', sp.fin);
      [[-1.35, 0.3, 0.0], [-0.45, 0.28, 2.2], [0.3, 0.2, 4]].forEach(([a, l, ph]) => veil(c, e.x - 0.01, e.y + 0.015, a, l, 0.07, sp.fin, { ph, tip: sp.tip, a: 1, end: 0.7, lines: 4, amp: 0.1 }));
      ridge(c, S, 0.36, 0.92, u => 0.1 * Math.sin(Math.PI * (0.15 + u * 0.75)), sp.fin, { rays: 9, tip: sp.tip, cut: 0.4, lean: 0.8, ta: 0.9 });
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.46, t1: 0.98, rows: 6, a: 0.75, lit: 0.8, fill: '#ff7a3a' });
      flesh(c, N, { top: '#ffd88a', body: '#fff0cc', belly: '#ffffff' });
      // a long shaggy coat over chest and shoulder
      for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) {
        const p = off(at(S, 0.03 + i * 0.048), 0.75 - j * 0.5);
        plume(c, p[0], p[1], 1.15 - i * 0.09, 0.12 - i * 0.004, 0.03, j % 2 ? '#fff6dc' : '#ffeab8', '#ffffff', 0);
        line(c, 'rgba(206,140,50,.4)', 0.005, p[0], p[1], p[0] + 0.02, p[1] + 0.05, p[0] + 0.045, p[1] + 0.1);
      }
      finLeg(c, -0.1, 0.15, 1.75, 0.24, 0.13, sp.fin, sp.tip);
      // red silk, a lucky coin and apricot blossom
      veil(c, -0.22, -0.02, 0.25, 0.32, 0.05, '#e0202e', { ph: 1, tip: '#ff6a4a', a: 1, end: 0.8, lines: 2, amp: 0.08 });
      veil(c, -0.23, -0.02, 0.75, 0.24, 0.04, '#c0141e', { ph: 3, tip: '#ff6a4a', a: 1, end: 0.8, lines: 2, amp: 0.08 });
      line(c, '#c0141e', 0.05, ...off(at(N, 0.62), 1.05), at(N, 0.78).x, at(N, 0.78).y + 0.02, ...off(at(N, 0.62), -1.05));
      line(c, '#ff4a4a', 0.034, ...off(at(N, 0.62), 1.02), at(N, 0.78).x, at(N, 0.78).y + 0.016, ...off(at(N, 0.62), -1.02));
      dot(c, -0.285, 0.035, 0.036, 0.036, '#c87a12');
      dot(c, -0.287, 0.033, 0.03, 0.03, '#ffe08a');
      poly(c, '#c87a12', -0.297, 0.023, -0.277, 0.023, -0.277, 0.043, -0.297, 0.043);
      horn(-0.3, -0.21, 1.0, 1);
      // head in profile
      put(c, -0.355, -0.16, -0.12, 0.2, () => {
        blob(c, '#e8b878', 0.18, -0.06, 0.55, 0.06, 0.72, 0.3, 0.34, 0.24);
        blob(c, grad(c, 0, -0.45, 0, 0.45, '#ffe6b0', '#fff6e0', '#ffffff'), 0.4, -0.28, 0.05, -0.44, -0.3, -0.26, -0.7, -0.02, -0.92, 0.14, -0.86, 0.36, -0.55, 0.4, -0.2, 0.36, 0.2, 0.44, 0.48, 0.14);
        [[-0.68, 0.36, 1.9, 0.5], [-0.58, 0.38, 1.6, 0.6], [-0.48, 0.38, 1.3, 0.48]].forEach(([x, y, a, l]) => plume(c, x, y, a, l, 0.1, '#fff6e0', '#ffffff', 0.1));
        dot(c, -0.84, 0.12, 0.05, 0.035, '#a8485a');
        line(c, '#a85a4a', 0.035, -0.86, 0.27, -0.7, 0.3, -0.56, 0.24);
        put(c, -0.2, -0.04, 0.1, 1, () => {
          dot(c, 0, 0, 0.13, 0.11, '#4a2a14');
          dot(c, 0, 0, 0.1, 0.085, '#ffc02a');
          dot(c, 0, 0, 0.075, 0.03, '#2a1408');
          dot(c, -0.04, -0.045, 0.028, 0.028, '#ffffff');
          line(c, '#8a5a2a', 0.035, -0.17, -0.1, 0, -0.18, 0.16, -0.08);
        });
      });
      horn(-0.34, -0.215, 1.08);
      [[-0.31, -0.225, 0.045, 0.3], [-0.05, -0.05, 0.05, 1], [0.05, -0.065, 0.036, 2]].forEach(([x, y, r, a]) => flower(c, x, y, r, '#ffc81a', '#d8541a', a));
      sparks(c, [[-0.62, -0.28, 0.038], [0.2, -0.3, 0.036], [0.66, 0.2, 0.034], [-0.02, 0.33, 0.03]], sp.aura);
    };

    // ---- the Nile: Anubis on watch, black jackal before, river fish behind
    A.moanubis = (c, sp) => {
      const S = through([[-0.2, -0.04, 0.095], [-0.12, 0.06, 0.125], [0.06, 0.11, 0.11], [0.24, 0.12, 0.08], [0.4, 0.05, 0.048], [0.47, -0.06, 0.026]], 110);
      const N = through([[-0.27, -0.2, 0.055], [-0.22, -0.11, 0.068], [-0.17, 0.0, 0.1]], 40);
      const e = S[S.length - 1];
      const gold = (x0, y0, x1, y1) => grad(c, x0, y0, x1, y1, '#fff2b0', '#ffc83a', '#b8740f');
      finLeg(c, -0.18, 0.1, 2.4, 0.22, 0.11, '#163f8a', '#b8860f');
      fan(c, e.x - 0.01, e.y + 0.02, -1.95, 0.1, u => 0.26 + 0.05 * Math.sin(u * TAU), '#1f5ac0', { n: 11, tip: '#ffc83a', notch: 0.16, ta: 1, root: 0.03, ray: 0.6 });
      ridge(c, S, 0.4, 0.92, u => 0.085 * Math.sin(Math.PI * (0.15 + u * 0.75)), '#1f5ac0', { rays: 9, tip: '#ffc83a', cut: 0.35, lean: 0.8, ta: 1, ray: 0.6 });
      flesh(c, S, sp);
      scales(c, S, '#ffc83a', { t0: 0.46, t1: 0.98, rows: 6, a: 0.75, lit: 0.6, fill: '#2a5ad0' });
      shine(c, S, 0.5, 0.05, 0.9);
      flesh(c, N, sp);
      shine(c, N, 0.3, 0.05, 0.9, 0.4);
      strip(c, S, -1.03, 1.03, 0.4, 0.46);
      c.fillStyle = gold(0, 0, 0.05, 0.22);
      c.fill();
      finLeg(c, -0.1, 0.12, 1.8, 0.27, 0.14, '#1f5ac0', '#ffc83a');
      // striped headcloth down the neck
      const cloth = () => trace(c, [-0.28, -0.27, -0.2, -0.27, -0.13, -0.15, -0.08, 0.0, -0.13, 0.05, -0.19, -0.06, -0.24, -0.15]);
      cloth();
      c.fillStyle = '#1f4ab0';
      c.fill();
      within(c, cloth, () => { for (let i = 0; i < 9; i++) line(c, '#ffc83a', 0.014, -0.32, -0.24 + i * 0.04, -0.2, -0.27 + i * 0.04, -0.05, -0.2 + i * 0.04); });
      // broad collar
      [[0.105, '#ffc83a'], [0.09, '#1fa8a0'], [0.072, '#e0452a'], [0.056, '#1f4ab0'], [0.04, '#ffc83a']].forEach(([r, q]) => {
        c.beginPath();
        c.ellipse(-0.2, -0.005, r * 1.15, r, -0.5, 0.1, Math.PI + 0.1);
        c.fillStyle = q;
        c.fill();
      });
      // jackal head in profile, tall ears
      put(c, -0.27, -0.21, -0.08, 0.2, () => {
        [[0.32, -0.2, 0.42, -0.86, 0.66, -0.1, 0.72], [0.08, -0.26, 0.06, -0.92, 0.42, -0.2, 1]].forEach(([a, b, x, y, d, f, k]) => {
          blob(c, shade(sp.body, k), a - 0.06, b, (a + x) / 2 - 0.12, (b + y) / 2, x, y, (d + x) / 2 + 0.08, (f + y) / 2, d, f);
          blob(c, k < 1 ? '#a86a1a' : '#ffc83a', a + 0.05, b - 0.02, (a + x) / 2, (b + y) / 2, x + 0.02, y + 0.16, (d + x) / 2 + 0.0, (f + y) / 2, d - 0.12, f - 0.06);
        });
        blob(c, grad(c, 0, -0.4, 0, 0.3, '#5a6494', sp.body, sp.top), 0.42, -0.24, 0.1, -0.38, -0.2, -0.22, -0.66, -0.04, -1.1, 0.04, -1.16, 0.14, -1.05, 0.22, -0.6, 0.24, -0.2, 0.3, 0.2, 0.3, 0.46, 0.1);
        dot(c, -1.12, 0.09, 0.07, 0.055, '#05060e');
        line(c, '#05060e', 0.03, -1.08, 0.18, -0.8, 0.15, -0.5, 0.15);
        line(c, 'rgba(190,205,255,.5)', 0.03, -0.95, 0.04, -0.6, -0.02, -0.3, -0.12);
        lamp(c, -0.14, -0.06, 0.34, sp.eye);
        line(c, '#ffc83a', 0.05, -0.34, -0.02, -0.12, -0.2, 0.1, -0.02, 0.2, 0.04, 0.34, 0.04);
        line(c, '#ffc83a', 0.035, -0.12, 0.03, -0.12, 0.12, -0.04, 0.2);
        dot(c, -0.12, -0.05, 0.12, 0.075, '#fff6d0');
        dot(c, -0.13, -0.05, 0.06, 0.07, sp.eye);
        dot(c, -0.13, -0.05, 0.028, 0.045, '#05060e');
      });
      // the ankh it guards
      lamp(c, -0.6, 0.02, 0.2, sp.eye);
      c.strokeStyle = gold(-0.64, -0.08, -0.56, 0.12);
      c.lineWidth = 0.02;
      c.beginPath();
      c.ellipse(-0.6, -0.055, 0.028, 0.04, 0, 0, TAU);
      c.moveTo(-0.6, -0.015);
      c.lineTo(-0.6, 0.115);
      c.moveTo(-0.655, 0.015);
      c.lineTo(-0.545, 0.015);
      c.stroke();
      sparks(c, [[0.12, -0.26, 0.038], [0.62, 0.2, 0.034], [-0.5, -0.3, 0.03], [0.02, 0.33, 0.028]], sp.aura);
    };

    // ---- Loch Ness: Cat Sith, the fairy cat, black with a white spot on its chest
    A.mocatsith = (c, sp) => {
      const S = through([[-0.3, -0.06, 0.09], [-0.2, 0.02, 0.115], [-0.05, 0.0, 0.115], [0.1, 0.0, 0.12], [0.22, 0.1, 0.1], [0.36, 0.17, 0.055], [0.5, 0.08, 0.036], [0.53, -0.06, 0.026]], 120);
      const e = S[S.length - 1];
      // gossamer wings: the fairy half
      [[-1.65, 0.33, 0.12, 0.75], [-1.15, 0.38, 0.13, 0.85], [-0.62, 0.36, 0.11, 0.75]].forEach(([a, l, w, al], i) => put(c, -0.04 + i * 0.03, -0.04, a, 1, () => {
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(l * 0.35, -w, l * 0.95, -w, l, -w * 0.1);
        c.bezierCurveTo(l * 0.95, w * 0.7, l * 0.35, w * 0.55, 0, 0);
        c.fillStyle = grad(c, 0, 0, l, 0, rgba('#8affc8', al), rgba('#7ac8ff', al), rgba('#e0a8ff', al));
        c.fill();
        c.strokeStyle = 'rgba(240,255,255,.85)';
        c.lineWidth = 0.006;
        c.stroke();
        [-0.45, -0.1, 0.25].forEach(q => line(c, 'rgba(255,255,255,.55)', 0.005, l * 0.05, 0, l * 0.5, w * q * 0.8, l * 0.9, w * q));
      }));
      finLeg(c, -0.2, 0.06, 2.35, 0.23, 0.12, '#2ea680', sp.fin);
      [[-2.0, 0.24, 0], [-1.25, 0.3, 2], [-0.5, 0.24, 4]].forEach(([a, l, ph]) => veil(c, e.x, e.y + 0.02, a, l, 0.058, sp.fin, { ph, tip: sp.tip, a: 1, end: 0.6, lines: 3, amp: 0.1 }));
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.62, t1: 0.99, rows: 6, a: 0.8, lit: 0.7, fill: sp.fin });
      fur(c, S, rgba('#a8a0f0', 0.5), 0.14, 0.6, 20, 0.5, 0.032);
      fur(c, S, rgba('#a8a0f0', 0.35), 0.16, 0.58, 16, 0.05, 0.03);
      shine(c, S, 0.4, 0.12, 0.85);
      finLeg(c, 0.17, 0.12, 1.45, 0.19, 0.1, sp.fin, sp.tip);
      finLeg(c, -0.12, 0.07, 1.8, 0.27, 0.14, sp.fin, sp.tip);
      for (let i = 0; i < 9; i++) plume(c, -0.27 + i * 0.012, 0.01 + i * 0.006, 2.35 - i * 0.22, 0.12, 0.034, '#ffffff', '#dfe4ff', 0.1);
      catFace(c, -0.35, -0.14, 0.155, -0.06, {
        ear: 1.12, top: '#3a3666', body: sp.body, belly: '#38345e', inner: '#c87ab0', eye: sp.eye, muzzle: '#4a4674', nose: '#ff9ab8',
        marks() { [[-0.3, 1], [-0.12, 1.15], [0.06, 1]].forEach(([x, k]) => line(c, 'rgba(170,160,250,.5)', 0.04, x, -0.72, x + 0.02, -0.55, x + 0.02, -0.72 + 0.3 * k)); },
      });
      // a wreath of heather and thistle
      for (let i = 0; i < 9; i++) {
        const u = i / 8;
        const x = lerp(-0.47, -0.235, u);
        const y = -0.245 - Math.sin(u * Math.PI) * 0.045;
        plume(c, x, y, -2.3 + u * 1.6, 0.045, 0.02, '#3a9a5a', '#a8f08a', 0.3);
        dot(c, x, y, 0.016, 0.016, i % 2 ? '#c86af0' : '#ff9ae0');
        dot(c, x - 0.004, y - 0.004, 0.006, 0.006, '#ffffff');
      }
      [[-0.6, -0.12, 0.9], [0.32, -0.3, 0.8], [-0.52, 0.3, 0.7]].forEach(q => foxfire(c, ...q));
      sparks(c, [[0.64, 0.2, 0.034], [0.02, 0.34, 0.03], [-0.6, -0.32, 0.028]], sp.aura);
    };

    // ---- the Milky Way: Kun, the fish so vast that it becomes the bird Peng
    A.mokun = (c, sp) => {
      const S = through([[-0.5, 0.03, 0.05], [-0.42, 0.03, 0.125], [-0.26, 0.05, 0.165], [-0.04, 0.07, 0.15], [0.18, 0.06, 0.09], [0.36, 0.0, 0.045], [0.45, -0.05, 0.026]], 120);
      const e = S[S.length - 1];
      wing(c, -0.12, -0.03, -1.45, -0.35, 9, u => 0.36 - 0.1 * u, 0.045, '#3a2a9a', '#7ae0ff', 0.1);
      // long tail of light
      [[-0.95, 0.3, 0], [-0.45, 0.36, 1.5], [0.05, 0.36, 3], [0.55, 0.32, 4.4]].forEach(([a, l, ph], i) => veil(c, e.x - 0.02, e.y, a, l * 0.86, 0.06, i % 2 ? '#ff8ad8' : '#5ac8ff', { ph, tip: '#fff0a8', a: 0.95, end: 0.35, lines: 3, amp: 0.12 }));
      flesh(c, S, sp);
      inBody(c, S, () => {
        lamp(c, -0.16, 0.0, 0.26, '#8a5aff');
        lamp(c, 0.06, 0.05, 0.18, '#ff6ac8');
        lamp(c, -0.34, 0.0, 0.16, '#3ab8ff');
        for (let i = 0; i < 70; i++) dot(c, -0.48 + ((i * 61) % 92) / 100, -0.12 + ((i * 37) % 26) / 100, 0.0025 + (i % 4) * 0.0014, 0.0025 + (i % 4) * 0.0014, i % 6 ? '#ffffff' : '#ffe08a');
        // a spiral galaxy on its shoulder
        put(c, -0.1, -0.005, -0.3, 1, () => {
          [0, Math.PI].forEach(q => {
            for (let i = 0; i < 34; i++) {
              const a = q + i * 0.13;
              const r = 0.008 + i * 0.0032;
              dot(c, Math.cos(a) * r, Math.sin(a) * r * 0.55, 0.008 - i * 0.00012, 0.006, i % 3 ? 'rgba(210,235,255,.8)' : 'rgba(255,200,240,.9)');
            }
          });
          dot(c, 0, 0, 0.022, 0.015, '#fffbe0');
        });
      });
      // pale pleated throat
      within(c, () => strip(c, S, -1.02, 1), () => {
        blob(c, grad(c, 0, 0.06, 0, 0.23, '#c8d8ff', '#ffffff'), -0.55, 0.06, -0.4, 0.1, -0.2, 0.14, 0.04, 0.17, 0.0, 0.215, -0.2, 0.235, -0.38, 0.19, -0.5, 0.12);
        for (let i = 0; i < 6; i++) line(c, 'rgba(90,90,190,.5)', 0.006, -0.5 + i * 0.012, 0.09 + i * 0.022, -0.3, 0.125 + i * 0.022, 0.0, 0.17 + i * 0.012);
      });
      shine(c, S, 0.4, 0.08, 0.85);
      line(c, '#1a1250', 0.01, -0.548, 0.045, -0.46, 0.085, -0.34, 0.1);
      eye(c, -0.385, 0.045, 0.021, '#ffe08a');
      line(c, '#7ae0ff', 0.007, -0.42, 0.01, -0.385, -0.004, -0.345, 0.014);
      // near wing: feathers from violet to gold
      wing(c, -0.16, 0.08, 1.05, 0.12, 8, u => 0.3 - 0.06 * u, 0.045, '#5a3ae0', '#8af0ff', 0.12);
      wing(c, -0.16, 0.075, 1.0, 0.1, 6, () => 0.17, 0.042, '#8a5af0', '#ffd8a0', 0.1);
      wing(c, -0.17, 0.07, 0.9, 0.1, 4, () => 0.1, 0.036, '#ffb84a', '#fff4c0', 0.07);
      // crest plumes with little suns
      [[-0.95, 0.2], [-0.6, 0.24], [-0.28, 0.24]].forEach(([a, l], i) => {
        veil(c, -0.36, -0.085, a, l, 0.018, '#ffc83a', { ph: i, tip: '#fff2b0', a: 1, end: 0.9, lines: 0, amp: 0.06 });
        lamp(c, -0.36 + Math.cos(a) * l, -0.085 + Math.sin(a) * l, 0.05, '#ffd23a');
        dot(c, -0.36 + Math.cos(a) * l, -0.085 + Math.sin(a) * l, 0.015, 0.015, '#fff6c8');
      });
      // a small ringed planet it passes
      dot(c, -0.6, -0.24, 0.042, 0.042, rad(c, -0.615, -0.255, 0.065, '#ffe8c0', '#ff9a6a', '#a83a7a'));
      put(c, -0.6, -0.24, -0.35, 1, () => {
        c.strokeStyle = 'rgba(255,230,180,.9)';
        c.lineWidth = 0.008;
        c.beginPath();
        c.ellipse(0, 0, 0.072, 0.016, 0, -0.35, Math.PI + 0.35);
        c.stroke();
      });
      sparks(c, [[0.3, -0.31, 0.04], [-0.62, 0.24, 0.034], [0.4, 0.3, 0.036], [0.66, 0.28, 0.026], [-0.36, -0.33, 0.024]], sp.aura);
    };

    // ================================================================ the lake
    // Arctic grayling: a sail of a back fin with rows of spots, small mouth, black flecks behind the gill, adipose fin, forked tail
    A.mograyling = (c, sp) => {
      const S = noble(c, { ...sp, art: 0, kind: 'salmon', tail: 'fork', fat: 1.05, scales: '#7a86a8', rows: 9, band: '#e0a8c8' });
      const n = 40;
      const P = u => {
        const p = off(at(S, 0.24 + u * 0.36), 0.86);
        const H = 0.1 + 0.15 * Math.pow(u, 0.8);
        return [p, [p[0] + 0.03 + u * 0.12, p[1] - H * (1 - Math.max(0, u - 0.86) * 2.2)]];
      };
      const sail = () => {
        c.beginPath();
        for (let i = 0; i <= n; i++) c.lineTo(...P(i / n)[0]);
        for (let i = n; i >= 0; i--) c.lineTo(...P(i / n)[1]);
        c.closePath();
      };
      sail();
      c.fillStyle = grad(c, 0, -0.08, 0, -0.32, '#6a5a9a', '#4a4a86', '#7a5aa0');
      c.fill();
      within(c, sail, () => {
        for (let i = 0; i <= 12; i++) line(c, 'rgba(210,210,255,.4)', 0.005, ...P(i / 12)[0], ...P(i / 12)[0].map((v, k) => (v + P(i / 12)[1][k]) / 2), ...P(i / 12)[1]);
        [0.25, 0.5, 0.75].forEach((k, j) => {
          for (let i = 0; i < 10; i++) {
            const [a, b] = P((i + 0.5 + (j % 2) * 0.4) / 10.5);
            const x = lerp(a[0], b[0], k);
            const y = lerp(a[1], b[1], k);
            dot(c, x, y, 0.0135, 0.011, '#ff6a5a');
            dot(c, x, y, 0.006, 0.005, '#8ae8ff');
          }
        });
      });
      c.beginPath();
      for (let i = 0; i <= n; i++) c.lineTo(...P(i / n)[1]);
      c.strokeStyle = '#ff7a6a';
      c.lineWidth = 0.013;
      c.stroke();
      [[0.24, 0.35], [0.27, 0.05], [0.29, 0.5], [0.31, 0.2], [0.34, -0.05], [0.35, 0.4], [0.39, 0.22], [0.42, 0.45], [0.26, 0.6]].forEach(([t, k]) => dot(c, ...off(at(S, t), k), 0.009, 0.007, '#1c2038'));
    };
    A.mococoa = dress({ shape: 'square' }, {
      kind: 'happy', at: [-0.09, 0.06],
      under(c) {
        c.strokeStyle = '#b8283a';
        c.lineWidth = 0.05;
        c.beginPath();
        c.arc(0.27, -0.06, 0.085, -1.7, 1.7);
        c.stroke();
      },
      skin(c) {
        c.fillStyle = grad(c, 0, -0.26, 0, 0.26, '#f0485a', '#c8283f');
        c.fillRect(-0.3, -0.3, 0.6, 0.6);
        c.fillStyle = '#fff4e6';
        c.fillRect(-0.3, 0.15, 0.6, 0.075);
        for (let i = 0; i < 8; i++) poly(c, '#2f8a5f', -0.25 + i * 0.075, 0.215, -0.22 + i * 0.075, 0.158, -0.19 + i * 0.075, 0.215);
        gloss(c, 0.2, -0.02, 0.018, 0.1, 0, 0.4);
      },
      over(c) {
        dot(c, 0, -0.225, 0.275, 0.07, '#ffe9d8');
        dot(c, 0, -0.225, 0.245, 0.054, grad(c, -0.2, 0, 0.2, 0, '#8a4a28', '#5a2a16'));
        c.strokeStyle = 'rgba(240,200,160,.6)';
        c.lineWidth = 0.008;
        c.beginPath();
        c.ellipse(0.12, -0.222, 0.07, 0.02, 0, 0, 5);
        c.stroke();
        [[-0.13, -0.25, -0.2, '#ffffff'], [-0.02, -0.265, 0.25, '#ffd8e4'], [0.06, -0.235, -0.1, '#ffffff']].forEach(([x, y, r, q]) => put(c, x, y, r, 1, () => {
          c.fillStyle = shade(q, 0.86);
          c.beginPath();
          c.roundRect(-0.046, -0.026, 0.092, 0.062, 0.018);
          c.fill();
          dot(c, 0, -0.022, 0.044, 0.02, q);
        }));
        [[-0.07, 0], [0.08, 2]].forEach(([x, p]) => line(c, 'rgba(255,255,255,.65)', 0.016, x, -0.31, x + 0.035 * Math.cos(p), -0.335, x + 0.01, -0.355, x - 0.025, -0.37, x + 0.012, -0.385));
      },
    });
    A.moglobe = (c, sp) => {
      fan(c, 0.24, 0.02, -0.95, 0.95, u => 0.24 + 0.05 * Math.abs(u - 0.5) * 2, sp.fin, { n: 8, tip: sp.tip, notch: 0.2, ta: 1, root: 0.04 });
      const R = 0.295;
      const ball = oval(c, 0, -0.03, R, R);
      ball();
      c.fillStyle = grad(c, 0, -0.32, 0, 0.26, '#1c2f7a', '#4a78d0', '#a8dcff');
      c.fill();
      within(c, ball, () => {
        for (let i = 0; i < 9; i++) star4(c, -0.22 + ((i * 47) % 46) / 100, -0.27 + ((i * 31) % 14) / 100, 0.012 + (i % 3) * 0.004, '#fff6c8');
        blob(c, '#c8dcff', -0.34, 0.08, -0.14, -0.07, 0.02, 0.03, 0.2, -0.1, 0.36, 0.08, 0.3, 0.3, -0.3, 0.3);
        blob(c, '#ffffff', -0.34, 0.06, -0.1, 0.0, 0.12, 0.02, 0.34, 0.05, 0.3, 0.3, -0.3, 0.3);
        [[-0.24, 0.02, 0.8], [0.23, 0.03, 1], [0.02, -0.01, 0.7]].forEach(([x, y, s]) => [0, 1, 2].forEach(i => {
          const Y = y - i * 0.036 * s;
          const w = (0.056 - i * 0.013) * s;
          poly(c, '#1f6a58', x - w, Y, x, Y - 0.068 * s, x + w, Y);
          poly(c, '#eef8ff', x - w * 0.45, Y - 0.038 * s, x, Y - 0.068 * s, x + w * 0.45, Y - 0.038 * s);
        }));
        poly(c, '#8a4a2a', 0.07, 0.03, 0.07, -0.045, 0.19, -0.045, 0.19, 0.03);
        poly(c, '#6a3420', 0.155, -0.075, 0.155, -0.12, 0.178, -0.12, 0.178, -0.055);
        poly(c, '#ffffff', 0.05, -0.04, 0.13, -0.115, 0.21, -0.04);
        lamp(c, 0.105, -0.01, 0.07, '#ffd23a');
        poly(c, '#ffe48a', 0.088, -0.027, 0.122, -0.027, 0.122, 0.007, 0.088, 0.007);
        poly(c, '#c8864a', 0.142, 0.03, 0.142, -0.02, 0.17, -0.02, 0.17, 0.03);
        for (let i = 0; i < 26; i++) dot(c, -0.28 + ((i * 41) % 56) / 100, -0.3 + ((i * 29) % 48) / 100, 0.006 + (i % 3) * 0.002, 0.006 + (i % 3) * 0.002, '#ffffff');
      });
      c.strokeStyle = 'rgba(220,244,255,.95)';
      c.lineWidth = 0.012;
      ball();
      c.stroke();
      gloss(c, -0.15, -0.2, 0.085, 0.03, -0.7, 0.75);
      gloss(c, -0.235, -0.08, 0.018, 0.012, -1.2, 0.75);
      face(c, 'smile', -0.1, 0.1, 0.95, '#3a6ae0');
      // carved base
      blob(c, grad(c, 0, 0.2, 0, 0.36, '#d8925a', '#8a4a28'), -0.21, 0.22, 0.0, 0.255, 0.21, 0.22, 0.25, 0.345, 0.0, 0.37, -0.25, 0.345);
      line(c, '#ffd27a', 0.012, -0.215, 0.25, 0, 0.285, 0.215, 0.25);
      dot(c, 0, 0.315, 0.024, 0.024, '#ffd27a');
      star4(c, 0, 0.315, 0.022, '#ffffff');
      fan(c, 0.03, 0.12, 1.1, 0.15, 0.12, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
      fan(c, 0.0, -0.3, -2.0, -1.0, 0.09, sp.fin, { n: 4, tip: sp.tip, ta: 1, root: 0.05 });
    };

    // ================================================================ the coral bay
    // mandarinfish: scaleless blue body in an orange maze, broad flat head, bulging eye, tall first back fin, huge round pelvic fans, round tail
    A.momandarin = (c, sp) => {
      const S = spine(t => [-0.4 + t * 0.66, 0.0 + 0.02 * Math.sin(t * 4), prof([[0, 0.05], [0.06, 0.1], [0.2, 0.145], [0.4, 0.14], [0.7, 0.085], [1, 0.05]], t)], 90);
      const e = S[S.length - 1];
      const rim = (x, y, a0, a1, l, n) => {
        fan(c, x, y, a0, a1, l, '#ff8a2a', { n, tip: '#2a8af8', ta: 1, notch: 0.1, root: 0.03, ray: 0.25 });
        for (let j = 1; j < 4; j++) for (let i = 0; i < n; i++) {
          const a = lerp(a0, a1, (i + 0.5) / n);
          const r = (typeof l === 'function' ? l((i + 0.5) / n) : l) * (0.24 + j * 0.2);
          dot(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 0.013, 0.009, j % 2 ? '#1a5ae0' : '#3ae0c0');
        }
      };
      rim(e.x - 0.02, e.y, -0.95, 0.95, u => 0.23 + 0.03 * Math.sin(u * Math.PI), 9);
      const d1 = off(at(S, 0.3), 0.85);
      rim(d1[0], d1[1], -1.75, -0.7, u => 0.24 - 0.1 * u, 5);
      const d2 = off(at(S, 0.62), 0.8);
      rim(d2[0], d2[1], -1.5, -0.35, 0.17, 6);
      const an = off(at(S, 0.72), -0.8);
      rim(an[0], an[1], 1.6, 0.4, 0.14, 5);
      flesh(c, S, sp);
      inBody(c, S, () => {
        [['#0a2a7a', 0.036], ['#ff8a2a', 0.022]].forEach(([q, w]) => {
          for (let i = 0; i < 8; i++) {
            const t = 0.2 + i * 0.11;
            line(c, q, w, ...off(at(S, t), 1), ...off(at(S, Math.min(1, t + 0.09)), 0.5), ...off(at(S, t - 0.01), 0.1), ...off(at(S, t - 0.09), -0.3), ...off(at(S, Math.min(1, t + 0.05)), -0.85));
          }
        });
        [[-0.38, 0.05], [-0.34, 0.07], [-0.3, 0.06], [-0.27, 0.09], [-0.36, 0.02], [-0.32, 0.025]].forEach(([x, y], i) => dot(c, x, y, 0.012, 0.009, i % 2 ? '#3ae0c0' : '#ffd23a'));
        for (let i = 0; i < 12; i++) dot(c, ...off(at(S, 0.25 + i * 0.06), i % 2 ? 0.3 : -0.5), 0.011, 0.009, '#5af0c8');
      });
      shine(c, S, 0.35, 0.1, 0.85);
      line(c, '#0a2a7a', 0.008, -0.415, 0.03, -0.4, 0.05, -0.37, 0.045);
      dot(c, -0.325, -0.095, 0.05, 0.048, '#1f6ae0');
      eye(c, -0.33, -0.1, 0.03, '#ff6a2a');
      rim(-0.24, 0.1, 1.7, 0.25, 0.2, 7);
      rim(-0.15, 0.03, 0.6, -0.35, 0.15, 5);
    };
    // seahorse: tube snout, coronet, bony rings, one back fin, tail curled forward
    A.moseahorse = (c, sp) => {
      c.translate(0.05, 0.0);
      const S = through([[-0.13, -0.245, 0.07], [-0.02, -0.235, 0.075], [0.065, -0.14, 0.072], [0.04, -0.01, 0.105], [0.035, 0.11, 0.085], [0.11, 0.21, 0.05], [0.15, 0.3, 0.036], [0.07, 0.35, 0.028], [0.005, 0.305, 0.022], [0.04, 0.262, 0.013]], 130);
      fan(c, 0.12, 0.0, -0.75, 0.7, 0.18, sp.fin, { n: 9, tip: sp.tip, ta: 0.85, notch: 0.16, root: 0.05 });
      spikes(c, S, 0.1, 0.92, 16, u => 0.06 * (1 - u * 0.7), sp.top, { tip: sp.belly, w: 0.02, lean: 0.35 });
      [[-2.0, 0.1], [-1.6, 0.125], [-1.2, 0.11]].forEach(([a, l]) => plume(c, -0.05, -0.285, a + 0.2, l * 0.75, 0.03, sp.top, sp.belly, 0.4));
      blob(c, grad(c, 0, -0.27, 0, -0.17, sp.body, sp.belly), -0.15, -0.285, -0.26, -0.24, -0.36, -0.235, -0.405, -0.225, -0.4, -0.168, -0.36, -0.18, -0.25, -0.18, -0.13, -0.18);
      line(c, shade(sp.top, 0.7), 0.008, -0.402, -0.196, -0.39, -0.197, -0.375, -0.195);
      flesh(c, S, sp);
      inBody(c, S, () => {
        for (let i = 0; i < 24; i++) {
          const p = at(S, 0.2 + i * 0.034);
          line(c, rgba(sp.top, 0.65), 0.008, ...off(p, 1), p.x + p.tx * 0.012, p.y + p.ty * 0.012, ...off(p, -1));
          dot(c, ...off(p, -0.15), 0.008, 0.008, 'rgba(255,255,255,.55)');
        }
      });
      shine(c, S, 0.4, 0.05, 0.8, 0.45);
      eye(c, -0.12, -0.25, 0.027, '#ff8a3a');
      [0, 1, 2, 3].forEach(i => line(c, rgba(sp.top, 0.7), 0.006, -0.155 + Math.cos(2.2 + i * 0.5) * 0.045, -0.25 - Math.sin(2.2 + i * 0.5) * 0.045, -0.12, -0.25, -0.12 + Math.cos(2.4 + i) * 0.034, -0.25 + Math.sin(2.4 + i) * 0.034));
      fan(c, 0.02, -0.17, -0.2, 0.9, 0.08, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
      FX.bubbles(c);
    };
    // chambered nautilus: russet flames on the back half of a white coil, leathery hood, pinhole eye, many short arms
    A.monautilus = (c, sp) => {
      const X = 0.12;
      const Y = -0.03;
      for (let i = 0; i < 16; i++) veil(c, -0.17 + (i % 3) * 0.02, 0.03 + i * 0.01, 2.65 + i * 0.075 - 0.1, 0.24 + (i % 4) * 0.035, 0.014, i % 2 ? sp.fin : shade(sp.fin, 1.2), { ph: i * 0.9, tip: sp.tip, a: 1, end: 0.9, lines: 0, amp: 0.12 });
      const shell = () => {
        c.beginPath();
        for (let i = 0; i <= 80; i++) {
          const a = 2.55 + (i / 80) * 5.6;
          const r = 0.335 * Math.pow(0.87, i / 16);
          c.lineTo(X + Math.cos(a) * r, Y + Math.sin(a) * r);
        }
        c.closePath();
      };
      shell();
      c.fillStyle = grad(c, 0, -0.33, 0, 0.3, '#fffaf0', '#fff2e0', '#e8d4bc');
      c.fill();
      within(c, shell, () => {
        for (let i = 0; i < 11; i++) {
          const a = 3.85 + i * 0.29;
          const p = (r, d) => [X + Math.cos(a + d) * r, Y + Math.sin(a + d) * r];
          blob(c, i % 2 ? sp.top : sp.body, ...p(0.36, -0.1), ...p(0.36, 0.1), ...p(0.24, 0.16), ...p(0.13 + (i % 3) * 0.02, 0.28), ...p(0.22, 0.03));
        }
        c.strokeStyle = 'rgba(140,60,30,.55)';
        c.lineWidth = 0.012;
        c.beginPath();
        for (let i = 0; i <= 90; i++) {
          const a = 2.1 + i * 0.115;
          const r = 0.145 * Math.pow(0.86, i / 12);
          c.lineTo(X + 0.015 + Math.cos(a) * r, Y + 0.02 + Math.sin(a) * r);
        }
        c.stroke();
        dot(c, X + 0.02, Y + 0.02, 0.03, 0.03, '#5a2a20');
        gloss(c, X + 0.02, Y - 0.24, 0.14, 0.028, 0.05, 0.6);
      });
      // hood and body in the mouth of the shell
      blob(c, grad(c, -0.2, -0.2, -0.12, 0.2, shade(sp.top, 1.1), sp.fin, sp.tip), -0.09, -0.21, -0.24, -0.12, -0.28, 0.03, -0.2, 0.17, -0.07, 0.2, -0.09, 0.0);
      for (let i = 0; i < 14; i++) dot(c, -0.23 + ((i * 23) % 13) / 100, -0.13 + (i % 7) * 0.02, 0.01, 0.008, 'rgba(255,240,220,.55)');
      dot(c, -0.17, 0.045, 0.052, 0.047, '#fff2e2');
      dot(c, -0.172, 0.045, 0.04, 0.036, '#c88a6a');
      dot(c, -0.175, 0.045, 0.012, 0.018, '#1c1018');
      line(c, '#1c1018', 0.006, -0.172, 0.06, -0.168, 0.075, -0.166, 0.085);
      dot(c, -0.187, 0.03, 0.008, 0.007, '#ffffff');
      blob(c, shade(sp.fin, 0.85), -0.17, 0.17, -0.11, 0.17, -0.12, 0.25, -0.18, 0.25);
    };

    // ================================================================ Ha Long
    A.mochamuc = dress({}, {
      kind: 'happy',
      under(c) {
        // it kept a few squid arms
        [[1.15, 0.0], [1.5, 1.5], [1.85, 3]].forEach(([a, ph], i) => veil(c, -0.08 + i * 0.07, 0.2, a + 0.1, 0.19, 0.03, '#ffb0a8', { ph, tip: '#e8707a', a: 1, end: 1, lines: 1, amp: 0.3 }));
      },
      skin(c) {
        for (let i = 0; i < 34; i++) {
          const x = -0.3 + ((i * 43) % 60) / 100;
          const y = -0.26 + ((i * 29) % 52) / 100;
          dot(c, x, y, 0.024 + (i % 3) * 0.009, 0.018 + (i % 3) * 0.006, i % 3 ? 'rgba(190,96,20,.38)' : 'rgba(255,240,190,.55)');
        }
        [-0.02, 0.1, 0.22].forEach(x => line(c, 'rgba(130,60,14,.6)', 0.026, x - 0.06, -0.25, x + 0.02, -0.15, x + 0.05, -0.06));
        dot(c, -0.11, 0.03, 0.17, 0.115, 'rgba(255,226,150,.8)');
      },
      over(c) {
        // dill on top, one squid ring
        [-0.9, -0.5, 0, 0.5, 0.9].forEach(a => {
          line(c, '#3a9a3a', 0.009, 0.03, -0.24, 0.03 + Math.sin(a) * 0.05, -0.29, 0.03 + Math.sin(a) * 0.12, -0.25 - Math.cos(a) * 0.12);
          [0.6, 0.85, 1].forEach(k => dot(c, 0.03 + Math.sin(a) * 0.12 * k, -0.25 - Math.cos(a) * 0.12 * k, 0.012, 0.008, '#7ad05a'));
        });
        c.strokeStyle = '#ffffff';
        c.lineWidth = 0.024;
        c.beginPath();
        c.ellipse(-0.1, -0.215, 0.052, 0.026, -0.3, 0, TAU);
        c.stroke();
      },
    });
    // peacock mantis shrimp: green plates, leopard spots on the shield, banded periscope eyes, folded red clubs, bright tail fan
    A.momantis = (c, sp) => {
      const S = through([[-0.36, -0.03, 0.07], [-0.22, -0.05, 0.1], [0.0, -0.045, 0.105], [0.22, 0.0, 0.1], [0.42, 0.08, 0.075], [0.5, 0.12, 0.05]], 110);
      const e = S[S.length - 1];
      for (let i = 0; i < 9; i++) {
        const p = off(at(S, 0.3 + i * 0.07), -0.9);
        plume(c, p[0], p[1], 1.9 - i * 0.07, 0.13, 0.03, i % 2 ? '#ff5a3a' : '#ff8a3a', '#ffd08a', 0.3);
      }
      [[-0.65, '#ff5a4a'], [1.0, '#ff5a4a'], [-0.25, '#2a8af0'], [0.6, '#2a8af0'], [0.18, sp.body]].forEach(([a, q]) => plume(c, e.x - 0.03, e.y, a, 0.21, 0.075, q, '#ffe08a', 0.6));
      line(c, '#ff7a5a', 0.008, -0.4, -0.06, -0.55, -0.24, -0.7, -0.2);
      line(c, '#ff7a5a', 0.008, -0.4, -0.06, -0.52, -0.16, -0.68, -0.09);
      armour(c, S, 9, [sp.top, sp.body, sp.belly, '#ffb84a'], 0.26, 0.99);
      strip(c, S, -1.05, 1.1, 0, 0.31);
      c.fillStyle = grad(c, -0.3, -0.15, -0.3, 0.08, shade(sp.top, 0.85), '#5aa85a', '#ffe0a0');
      c.fill();
      inBody(c, S, () => [[0.1, 0.4], [0.18, 0.75], [0.2, 0.0], [0.26, 0.4], [0.12, -0.2], [0.27, -0.35], [0.14, 0.12]].forEach(([t, k]) => {
        dot(c, ...off(at(S, t), k), 0.02, 0.016, '#fff4d8');
        dot(c, ...off(at(S, t), k), 0.015, 0.012, '#5a2a1a');
      }));
      gloss(c, -0.26, -0.115, 0.07, 0.014, -0.1, 0.6);
      [[2.6, '#ff5a6a'], [3.0, '#ffb03a']].forEach(([a, q]) => plume(c, -0.38, 0.0, a, 0.13, 0.04, q, '#fff0c0', 0.5));
      [[-0.4, -0.05, -0.47, -0.17], [-0.36, -0.08, -0.38, -0.2]].forEach(([x, y, X, Y]) => {
        line(c, '#5ad8c0', 0.022, x, y, (x + X) / 2, (y + Y) / 2, X, Y);
        dot(c, X, Y, 0.046, 0.037, '#7a4af0');
        dot(c, X, Y, 0.047, 0.011, '#ffc8e8');
        dot(c, X - 0.006, Y - 0.02, 0.012, 0.008, '#160a2a');
        dot(c, X - 0.006, Y + 0.02, 0.012, 0.008, '#160a2a');
        dot(c, X + 0.014, Y - 0.022, 0.008, 0.006, '#ffffff');
      });
      // the punching arm, folded
      line(c, '#1f9a6a', 0.044, -0.28, 0.02, -0.34, 0.14, -0.47, 0.11);
      line(c, '#ff6a2a', 0.052, -0.47, 0.11, -0.38, 0.19, -0.27, 0.19);
      dot(c, -0.47, 0.11, 0.05, 0.044, rad(c, -0.485, 0.095, 0.06, '#ffd08a', '#ff5a2a', '#b82a1a'));
    };
    A.mojunk = (c, sp) => {
      // russet sails with bamboo battens stand where the back fin would be
      const sail = (x, y, w, ht, lean) => {
        const p = () => {
          c.beginPath();
          c.moveTo(x - w * 0.42, y);
          c.quadraticCurveTo(x - w * 0.62, y - ht * 0.5, x - w * 0.1 + lean, y - ht);
          c.quadraticCurveTo(x + w * 0.62 + lean, y - ht * 0.8, x + w * 0.62, y - ht * 0.02);
          c.closePath();
        };
        line(c, '#5a3420', 0.014, x, y + 0.04, x + lean * 0.4, y - ht * 0.5, x + lean * 0.6, y - ht * 1.0);
        p();
        c.fillStyle = grad(c, x - w * 0.5, y, x + w * 0.6, y - ht, '#8a2f18', '#d8602a', '#ffa05a');
        c.fill();
        within(c, p, () => {
          for (let i = 0; i < 6; i++) {
            const Y = y - ht * (0.02 + i * 0.17);
            line(c, 'rgba(70,24,10,.7)', 0.008, x - w * 0.7, Y - ht * 0.03, x, Y - ht * 0.05 - 0.01, x + w * 0.8, Y);
            line(c, 'rgba(255,214,160,.35)', 0.005, x - w * 0.7, Y - ht * 0.05, x, Y - ht * 0.07 - 0.01, x + w * 0.8, Y - ht * 0.02);
          }
        });
      };
      sail(0.24, -0.02, 0.17, 0.2, 0.03);
      sail(0.05, -0.06, 0.27, 0.31, 0.05);
      sail(-0.18, -0.07, 0.18, 0.22, 0.02);
      const S = noble(c, { ...sp, art: 0, kind: 'long', fat: 1.25 });
      inBody(c, S, () => {
        [-0.62, -0.32, -0.02, 0.28, 0.58].forEach(k => {
          c.beginPath();
          for (let i = 22; i < 88; i++) c.lineTo(...off(S[i], k));
          c.strokeStyle = 'rgba(74,34,14,.6)';
          c.lineWidth = 0.007;
          c.stroke();
        });
        strip(c, S, 0.62, 1.05, 0.2, 1);
        c.fillStyle = '#c8344a';
        c.fill();
        strip(c, S, 0.55, 0.64, 0.2, 1);
        c.fillStyle = '#ffd86a';
        c.fill();
      });
      poly(c, '#ffd23a', 0.08, -0.395, 0.17, -0.378, 0.08, -0.358);
    };

    // ================================================================ the Mekong
    A.modurian = dress({}, {
      kind: 'smile', at: [-0.11, 0.03],
      under(c) {
        for (let i = 0; i < 30; i++) {
          const a = (i / 30) * TAU;
          poly(c, i % 2 ? '#6a8a1f' : '#8aa82a', Math.cos(a - 0.11) * 0.295, Math.sin(a - 0.11) * 0.26, Math.cos(a) * 0.355, Math.sin(a) * 0.318, Math.cos(a + 0.11) * 0.295, Math.sin(a + 0.11) * 0.26);
        }
      },
      skin(c) {
        for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) {
          const x = -0.32 + i * 0.08 + (j % 2) * 0.04;
          const y = -0.24 + j * 0.08;
          poly(c, '#5f7f1a', x - 0.044, y + 0.034, x, y - 0.046, x + 0.044, y + 0.034);
          poly(c, '#b8d04a', x - 0.036, y + 0.026, x, y - 0.046, x + 0.004, y + 0.03);
        }
        // the split husk shows sweet yellow flesh
        blob(c, '#fff4d0', -0.3, 0.03, -0.24, -0.1, -0.1, -0.125, 0.04, -0.09, 0.09, 0.04, 0.03, 0.15, -0.11, 0.185, -0.25, 0.14);
        blob(c, grad(c, 0, -0.1, 0, 0.16, '#ffec8a', '#ffc83a'), -0.275, 0.03, -0.22, -0.08, -0.1, -0.1, 0.02, -0.07, 0.062, 0.04, 0.01, 0.13, -0.11, 0.16, -0.23, 0.12);
      },
      over(c) {
        line(c, '#6a5a1a', 0.036, 0.02, -0.26, 0.03, -0.32, 0.07, -0.36);
        line(c, '#a89a3a', 0.012, 0.012, -0.27, 0.02, -0.32, 0.055, -0.355);
        plume(c, 0.04, -0.32, -0.1, 0.17, 0.05, '#3a8a3a', '#a8e06a', 0.6);
      },
    });
    // giant river prawn: very long blue claw arms, upturned saw-toothed horn, humped tail, orange joints
    A.moprawn = (c, sp) => {
      const S = through([[-0.22, -0.08, 0.07], [-0.1, -0.12, 0.1], [0.08, -0.12, 0.105], [0.26, -0.05, 0.085], [0.37, 0.08, 0.06], [0.36, 0.2, 0.036]], 110);
      const e = S[S.length - 1];
      [[1.1, 0.2], [1.55, 0.22], [2.0, 0.2]].forEach(([a, l], i) => plume(c, e.x, e.y - 0.02, a, l * 0.85, 0.055, i === 1 ? sp.top : sp.fin, '#ffb84a', 0.6));
      for (let i = 0; i < 6; i++) plume(c, ...off(at(S, 0.42 + i * 0.08), -0.85), 1.9 - i * 0.02, 0.1, 0.03, sp.fin, '#d8f8ff', 0.4);
      for (let i = 0; i < 4; i++) line(c, shade(sp.top, 1.1), 0.013, -0.13 + i * 0.05, -0.02, -0.2 + i * 0.05, 0.1, -0.13 + i * 0.06, 0.2);
      const claw = (k, a, b, d) => {
        const q = shade(sp.fin, k);
        line(c, q, 0.026, -0.18, -0.04, ...a, ...b);
        line(c, q, 0.036, ...b, ...d);
        line(c, `rgba(255,255,255,${0.35 * k})`, 0.008, ...b, ...d);
        dot(c, b[0], b[1], 0.02, 0.02, '#ff9a4a');
        dot(c, d[2], d[3], 0.021, 0.021, '#ff9a4a');
        put(c, d[2], d[3], Math.atan2(d[3] - d[1], d[2] - d[0]), 1, () => {
          blob(c, q, -0.01, -0.026, 0.06, -0.042, 0.21, -0.016, 0.1, -0.004, 0, 0.0);
          blob(c, shade(q, 0.85), -0.01, 0.026, 0.06, 0.038, 0.19, 0.02, 0.08, 0.006, 0, 0.0);
          [0.05, 0.08, 0.11].forEach(x => dot(c, x, -0.004, 0.006, 0.006, '#ffffff'));
        });
      };
      claw(0.7, [-0.32, -0.22], [-0.38, -0.26], [-0.44, -0.3, -0.52, -0.26]);
      line(c, '#ff8a4a', 0.007, -0.27, -0.09, -0.5, -0.05, -0.74, -0.14);
      line(c, '#ff8a4a', 0.007, -0.27, -0.09, -0.46, 0.02, -0.7, 0.02);
      armour(c, S, 7, [sp.top, sp.body, sp.belly, '#ffb84a'], 0.3, 0.99);
      strip(c, S, -1.02, 1.08, 0, 0.37);
      c.fillStyle = grad(c, -0.1, -0.24, -0.1, 0.0, shade(sp.top, 0.9), sp.body, sp.belly);
      c.fill();
      inBody(c, S, () => [-0.5, 0, 0.5].forEach(k => {
        c.beginPath();
        for (let i = 6; i < 40; i++) c.lineTo(...off(S[i], k + Math.sin(i * 0.3) * 0.08));
        c.strokeStyle = rgba(sp.top, 0.5);
        c.lineWidth = 0.009;
        c.stroke();
      }));
      gloss(c, -0.07, -0.175, 0.09, 0.016, -0.12, 0.6);
      // the horn dips, then sweeps up
      blob(c, sp.top, -0.12, -0.215, -0.26, -0.185, -0.36, -0.2, -0.455, -0.255, -0.36, -0.165, -0.24, -0.13);
      for (let i = 0; i < 7; i++) poly(c, '#ff9a4a', -0.18 - i * 0.034, -0.197 - Math.max(0, i - 3) * 0.011, -0.212 - i * 0.034, -0.232 - Math.max(0, i - 3) * 0.012, -0.212 - i * 0.034, -0.19 - Math.max(0, i - 3) * 0.012);
      line(c, sp.top, 0.02, -0.21, -0.1, -0.25, -0.11, -0.275, -0.115);
      dot(c, -0.285, -0.115, 0.03, 0.03, '#141428');
      dot(c, -0.295, -0.125, 0.01, 0.01, '#ffffff');
      claw(1, [-0.24, 0.08], [-0.33, 0.1], [-0.42, 0.13, -0.5, 0.07]);
    };
    A.momarket = dress({ shape: 'long' }, {
      kind: 'happy', at: [-0.14, 0.045], s: 0.9,
      under(c) {
        // the pole that shows what the boat sells
        line(c, '#8a6a34', 0.014, 0.22, -0.1, 0.2, -0.25, 0.24, -0.385);
        line(c, '#8a6a34', 0.009, 0.235, -0.36, 0.31, -0.37, 0.36, -0.33);
        line(c, '#c8b080', 0.005, 0.355, -0.335, 0.357, -0.32, 0.357, -0.3);
        dot(c, 0.357, -0.272, 0.034, 0.03, '#ff9a2a');
        [-0.014, 0.014].forEach(d => line(c, '#c86414', 0.006, 0.357 + d * 0.5, -0.3, 0.357 + d * 2, -0.272, 0.357 + d * 0.5, -0.244));
        poly(c, '#5a9a3a', 0.35, -0.302, 0.357, -0.318, 0.366, -0.302);
      },
      skin(c) {
        c.fillStyle = grad(c, 0, -0.06, 0, 0.19, '#c8824a', '#8a4c24');
        c.fillRect(-0.4, -0.2, 0.8, 0.4);
        [0.03, 0.09, 0.145].forEach(y => line(c, 'rgba(70,32,12,.5)', 0.007, -0.4, y - 0.03, 0, y + 0.012, 0.4, y - 0.03));
        // a red bow, as every delta boat has
        blob(c, '#d8283a', -0.42, -0.2, -0.3, -0.2, -0.27, 0.0, -0.32, 0.2, -0.45, 0.2);
        dot(c, -0.14, 0.05, 0.165, 0.1, '#ffe0b0');
      },
      over(c) {
        const fruit = (x, y, r, a, b) => {
          dot(c, x, y, r, r * 0.94, rad(c, x - r * 0.3, y - r * 0.4, r * 1.4, shade(a, 1.4), a, b));
          dot(c, x - r * 0.35, y - r * 0.4, r * 0.24, r * 0.16, 'rgba(255,255,255,.65)');
        };
        // pineapple, melon, dragon fruit, oranges, bananas
        [-2.1, -1.8, -1.5, -1.2, -0.95].forEach(a => plume(c, -0.045, -0.27, a, 0.1, 0.025, '#3a9a3a', '#a8e06a', 0.4));
        dot(c, -0.045, -0.2, 0.055, 0.08, grad(c, 0, -0.28, 0, -0.12, '#ffd84a', '#d8841a'));
        for (let i = -2; i < 3; i++) {
          line(c, 'rgba(150,80,10,.6)', 0.006, -0.09, -0.2 + i * 0.03, -0.045, -0.185 + i * 0.03, 0.0, -0.17 + i * 0.03);
          line(c, 'rgba(150,80,10,.6)', 0.006, -0.09, -0.17 + i * 0.03, -0.045, -0.185 + i * 0.03, 0.0, -0.2 + i * 0.03);
        }
        fruit(0.09, -0.185, 0.082, '#4ab04a', '#1f6a34');
        [-0.045, 0, 0.045].forEach(d => line(c, '#1a5a2a', 0.012, 0.09 + d * 0.4, -0.26, 0.09 + d * 1.6, -0.185, 0.09 + d * 0.4, -0.11));
        fruit(-0.16, -0.17, 0.052, '#f04a8a', '#b81f5a');
        [[-0.2, -0.2, 3.6], [-0.15, -0.22, 4.6], [-0.12, -0.18, 5.6]].forEach(([x, y, a]) => plume(c, x, y, a, 0.05, 0.016, '#ff7aa8', '#a8e06a', 0));
        [[0.2, -0.16], [0.255, -0.145], [0.225, -0.205]].forEach(([x, y]) => fruit(x, y, 0.036, '#ff9a2a', '#d8620a'));
        [0, 1, 2].forEach(i => line(c, i % 2 ? '#ffd23a' : '#ffe26a', 0.024, -0.26 + i * 0.022, -0.17 - i * 0.008, -0.255 + i * 0.022, -0.12, -0.215 + i * 0.022, -0.095));
        // gunwale over the cargo, the oar
        line(c, '#5a2c12', 0.034, -0.36, -0.09, 0, -0.045, 0.36, -0.09);
        line(c, '#e8a45a', 0.018, -0.36, -0.096, 0, -0.053, 0.36, -0.096);
        line(c, '#a86a34', 0.015, 0.12, -0.07, 0.24, 0.1, 0.34, 0.27);
        put(c, 0.35, 0.29, 1.03, 1, () => dot(c, 0, 0, 0.066, 0.026, '#c88a4a'));
      },
    });

    // ================================================================ Phu Quoc
    // horned sea star, the one Rach Vem is known for: thick tapering arms, dark blunt horns in rows, grainy skin
    A.mostar = (c, sp) => {
      const R = 0.385;
      const pt = [];
      for (let i = 0; i < 10; i++) {
        const a = -TAU / 4 + 0.1 + (i / 10) * TAU;
        if (i % 2) pt.push(Math.cos(a) * 0.155, 0.03 + Math.sin(a) * 0.155);
        else [[-0.32, 0.25], [-0.06, 1], [0.06, 1], [0.32, 0.25]].forEach(([d, k]) => pt.push(Math.cos(a + d) * lerp(0.2, R, k), 0.03 + Math.sin(a + d) * lerp(0.2, R, k)));
      }
      put(c, 0.03, 0.02, 0, 0.98, () => {
        blob(c, shade(sp.top, 0.7), ...pt.map((v, i) => v + (i % 2 ? 0.02 : 0.006)));
        blob(c, rad(c, -0.05, -0.04, 0.4, shade(sp.body, 1.3), sp.body, sp.top), ...pt);
        within(c, () => trace(c, pt), () => {
          for (let i = 0; i < 90; i++) {
            const a = i * 2.4;
            const r = Math.sqrt(i / 90) * 0.38;
            dot(c, Math.cos(a) * r, 0.03 + Math.sin(a) * r, 0.007, 0.006, i % 2 ? rgba(sp.belly, 0.6) : rgba(sp.top, 0.55));
          }
        });
        for (let i = 0; i < 5; i++) {
          const a = -TAU / 4 + 0.1 + (i / 5) * TAU;
          line(c, rgba(sp.belly, 0.5), 0.024, 0, 0.03, Math.cos(a) * 0.15, 0.03 + Math.sin(a) * 0.15, Math.cos(a) * 0.35, 0.03 + Math.sin(a) * 0.35);
          for (let j = 0; j < 5; j++) {
            const r = 0.1 + j * 0.06;
            const s = 0.033 - j * 0.0045;
            const x = Math.cos(a) * r;
            const y = 0.03 + Math.sin(a) * r;
            dot(c, x + 0.008, y + 0.012, s * 1.1, s, 'rgba(90,20,10,.35)');
            dot(c, x, y, s, s, '#6a2a1a');
            dot(c, x - s * 0.1, y - s * 0.3, s * 0.62, s * 0.6, '#2e1418');
            dot(c, x - s * 0.3, y - s * 0.55, s * 0.22, s * 0.18, 'rgba(255,255,255,.8)');
          }
        }
        dot(c, 0, 0.03, 0.03, 0.03, '#6a2a1a');
        dot(c, -0.003, 0.022, 0.018, 0.018, '#2e1418');
      });
      FX.bubbles(c);
    };
    // Phu Quoc ridgeback: whorled ridge down the back, pricked ears, black muzzle
    A.moridge = dress({}, {
      under(c, sp) {
        for (let i = 0; i < 11; i++) {
          const a = -2.0 + i * 0.17;
          plume(c, Math.cos(a) * 0.28, Math.sin(a) * 0.245, a - 0.55 + i * 0.02, 0.1, 0.03, sp.top, shade(sp.top, 1.4), 0.15);
        }
      },
      skin(c, sp) {
        strip(c, spine(t => { const a = -2.0 + t * 1.75; return [Math.cos(a) * 0.255, Math.sin(a) * 0.22, 0.026]; }, 30), -1, 1);
        c.fillStyle = shade(sp.top, 0.85);
        c.fill();
        dot(c, -0.12, 0.13, 0.15, 0.13, sp.belly);
        dot(c, -0.13, 0.065, 0.092, 0.066, '#4a3024');
      },
      over(c, sp) {
        [[-0.25, -0.17, -1], [0.02, -0.2, 1]].forEach(([x, y, d]) => {
          blob(c, sp.top, x - 0.055, y + 0.02, x + d * 0.025, y - 0.15, x + 0.075, y + 0.0, x + 0.01, y + 0.045);
          blob(c, '#e8a890', x - 0.026, y + 0.01, x + d * 0.02, y - 0.105, x + 0.042, y + 0.0, x + 0.006, y + 0.024);
        });
        [-0.215, -0.035].forEach(x => {
          shinyEye(c, x, -0.02, 0.034, '#c8782a');
          dot(c, x, -0.088, 0.018, 0.012, sp.belly);
        });
        blob(c, '#1a1218', -0.172, 0.03, -0.13, 0.018, -0.088, 0.03, -0.13, 0.068);
        dot(c, -0.14, 0.032, 0.012, 0.006, 'rgba(255,255,255,.6)');
        blob(c, '#ff7a90', -0.15, 0.115, -0.108, 0.112, -0.105, 0.17, -0.128, 0.186, -0.152, 0.17);
        line(c, '#1a1218', 0.009, -0.19, 0.092, -0.155, 0.128, -0.13, 0.08, -0.105, 0.128, -0.07, 0.092);
        line(c, '#1f9ac8', 0.028, -0.24, 0.17, -0.1, 0.27, 0.06, 0.24);
        dot(c, -0.09, 0.262, 0.028, 0.028, '#ffffff');
        dot(c, -0.084, 0.268, 0.017, 0.017, '#e8dcff');
      },
    });
    // hawksbill: narrow hooked beak, overlapping amber plates, saw-edged back rim, dark plates with pale seams on skin
    A.mohawksbill = (c, sp) => {
      flipper(c, 0.24, 0.12, 0.35, 0.22, 0.07, sp, 0.65);
      flipper(c, -0.16, -0.06, -0.95, 0.27, 0.08, sp, 0.7);
      blob(c, sp.body, 0.3, 0.03, 0.46, 0.09, 0.32, 0.12);
      const N = through([[-0.5, -0.01, 0.045], [-0.42, -0.035, 0.074], [-0.32, 0.0, 0.066], [-0.2, 0.05, 0.08]], 50);
      flesh(c, N, sp);
      inBody(c, N, () => { for (let i = 0; i < 14; i++) dot(c, ...off(at(N, 0.16 + ((i * 23) % 80) / 100), -0.1 + ((i * 41) % 105) / 100), 0.021, 0.016, rgba(sp.top, 0.8)); });
      blob(c, '#e8c070', -0.49, -0.045, -0.555, -0.01, -0.572, 0.055, -0.535, 0.03, -0.485, 0.026);
      line(c, '#7a4a1a', 0.006, -0.553, 0.026, -0.5, 0.012, -0.45, 0.026);
      eye(c, -0.44, -0.035, 0.019, '#ffe08a');
      const shell = () => trace(c, [-0.28, 0.08, -0.25, -0.05, -0.1, -0.16, 0.08, -0.18, 0.24, -0.1, 0.37, 0.03, 0.39, 0.1, 0.22, 0.13, 0.0, 0.15, -0.18, 0.14]);
      for (let i = 0; i < 6; i++) poly(c, '#8a4414', 0.14 + i * 0.045, 0.14 - i * 0.004, 0.2 + i * 0.045, 0.1 - i * 0.012, 0.235 + i * 0.042, 0.165 - i * 0.012);
      shell();
      c.fillStyle = '#5a2a12';
      c.fill();
      within(c, shell, () => {
        [[0.33, 0.06, 0.1], [0.2, -0.03, 0.11], [0.2, 0.1, 0.1], [0.05, -0.09, 0.12], [0.06, 0.06, 0.12], [-0.08, -0.08, 0.11], [-0.08, 0.08, 0.12], [-0.2, 0.0, 0.1], [-0.21, 0.11, 0.09]].forEach(([x, y, r], i) => {
          blob(c, '#4a200c', x - r, y, x - r * 0.4, y - r * 0.8, x + r * 0.6, y - r * 0.7, x + r * 1.15, y + 0.01, x + r * 0.6, y + r * 0.75, x - r * 0.4, y + r * 0.8);
          const q = () => trace(c, [x - r * 0.88, y, x - r * 0.35, y - r * 0.68, x + r * 0.55, y - r * 0.58, x + r * 1.0, y + 0.01, x + r * 0.55, y + r * 0.62, x - r * 0.35, y + r * 0.68]);
          q();
          c.fillStyle = grad(c, x - r, y - r, x + r, y + r, '#ffd87a', '#e88a2a', '#9a4414');
          c.fill();
          within(c, q, () => {
            for (let j = 0; j < 6; j++) {
              const a = -1.1 + j * 0.44 + i * 0.1;
              line(c, 'rgba(80,28,8,.6)', 0.011, x - r * 0.7, y, x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.5, x + Math.cos(a) * r, y + Math.sin(a) * r);
            }
          });
        });
        gloss(c, 0.02, -0.135, 0.17, 0.02, 0.04, 0.5);
      });
      flipper(c, -0.15, 0.1, 0.85, 0.34, 0.105, sp, 1);
      flipper(c, 0.2, 0.13, 0.7, 0.18, 0.065, sp, 1);
      FX.bubbles(c);
    };

    // ================================================================ Hoi An
    A.mocaolau = dress({}, {
      kind: 'smile', at: [-0.1, 0.06],
      skin(c) {
        c.fillStyle = grad(c, 0, -0.1, 0, 0.26, '#ffffff', '#c8d8f0');
        c.fillRect(-0.3, -0.12, 0.6, 0.4);
        line(c, '#2a5ac0', 0.016, -0.3, -0.075, 0, -0.04, 0.3, -0.075);
        for (let i = 0; i < 9; i++) {
          c.strokeStyle = '#2a5ac0';
          c.lineWidth = 0.01;
          c.beginPath();
          c.arc(-0.26 + i * 0.065, 0.215, 0.028, Math.PI, TAU);
          c.stroke();
        }
        [[0.17, 0.05], [-0.27, 0.05]].forEach(([x, y]) => {
          for (let i = 0; i < 5; i++) dot(c, x + Math.cos((i / 5) * TAU) * 0.026, y + Math.sin((i / 5) * TAU) * 0.026, 0.018, 0.018, '#3a6ad8');
          dot(c, x, y, 0.012, 0.012, '#ffffff');
        });
      },
      over(c) {
        // chopsticks, thick amber noodles, pork, greens and crisp squares
        [[0.13, -0.33, 0.44], [0.17, -0.34, 0.47]].forEach(([x, , X]) => line(c, '#a8542a', 0.016, x - 0.06, -0.12, x + 0.09, -0.26, X - 0.06, -0.385));
        blob(c, '#e0a850', -0.27, -0.12, -0.2, -0.2, 0.0, -0.24, 0.2, -0.2, 0.27, -0.12, 0.1, -0.06, -0.1, -0.06);
        for (let i = 0; i < 13; i++) line(c, i % 2 ? '#ffe49a' : '#d8a048', 0.017, -0.25 + i * 0.03, -0.115 + (i % 3) * 0.012, -0.2 + i * 0.03, -0.25 + (i % 4) * 0.025, -0.1 + i * 0.026, -0.11 + (i % 2) * 0.02);
        [[-0.13, -0.19, -0.25], [-0.03, -0.215, 0.1]].forEach(([x, y, r]) => put(c, x, y, r, 1, () => {
          dot(c, 0, 0, 0.066, 0.038, '#8a3a24');
          dot(c, 0, -0.004, 0.054, 0.028, '#f0a084');
          dot(c, 0.005, -0.004, 0.024, 0.01, '#ffdcc8');
        }));
        [[0.08, -0.2, -0.9], [0.1, -0.2, -0.2], [0.07, -0.2, -1.8]].forEach(([x, y, a]) => plume(c, x, y, a, 0.11, 0.045, '#2f9a3a', '#a8e86a', 0.5));
        [[0.18, -0.165, 0.3], [0.215, -0.13, -0.4]].forEach(([x, y, r]) => put(c, x, y, r, 1, () => {
          c.fillStyle = '#c8781a';
          c.fillRect(-0.03, -0.022, 0.06, 0.05);
          c.fillStyle = '#ffd87a';
          c.fillRect(-0.027, -0.026, 0.054, 0.044);
        }));
        c.strokeStyle = '#ffffff';
        c.lineWidth = 0.022;
        c.beginPath();
        c.ellipse(0, -0.115, 0.278, 0.045, 0, 0.05, Math.PI - 0.05);
        c.stroke();
      },
    });
    A.mobasket = dress({}, {
      kind: 'wow', at: [-0.11, 0.06],
      under(c) {
        line(c, '#a8703a', 0.018, 0.02, 0.02, 0.2, -0.17, 0.32, -0.32);
        put(c, 0.345, -0.34, -0.86, 1, () => dot(c, 0, 0, 0.065, 0.032, '#d89a54'));
      },
      skin(c) {
        c.fillStyle = grad(c, 0, -0.26, 0, 0.26, '#d8a45a', '#8a5424');
        c.fillRect(-0.3, -0.3, 0.6, 0.6);
        for (let j = 0; j < 14; j++) for (let i = 0; i < 17; i++) put(c, -0.32 + i * 0.04, -0.28 + j * 0.04, (i + j) % 2 ? 0.78 : -0.78, 1, () => {
          c.fillStyle = (i + j) % 2 ? '#e8bc74' : '#b87a3a';
          c.fillRect(-0.021, -0.011, 0.042, 0.022);
        });
        c.fillStyle = grad(c, 0, -0.1, 0, 0.27, rgba('#5a2a0a', 0), rgba('#5a2a0a', 0.45));
        c.fillRect(-0.3, -0.3, 0.6, 0.6);
        dot(c, -0.11, 0.075, 0.17, 0.125, '#ffe4b4');
      },
      over(c) {
        // the lashed rim, looking down into the boat at the day's catch
        dot(c, 0, -0.14, 0.3, 0.092, '#7a4a1e');
        dot(c, 0, -0.145, 0.262, 0.068, grad(c, 0, -0.2, 0, -0.08, '#4a2a10', '#8a5a2a'));
        [[-0.14, '#5ab8e8'], [-0.04, '#8ad8ff'], [0.06, '#5ab8e8']].forEach(([x, q], i) => put(c, x, -0.165 + (i % 2) * 0.012, -0.9 + i * 0.7, 0.14, () => noble(c, { kind: 'salmon', top: '#2a6a9a', body: q, belly: '#ffffff', fin: '#ffc83a', tip: '#fff0a0' })));
        c.strokeStyle = '#ecc27c';
        c.lineWidth = 0.028;
        c.beginPath();
        c.ellipse(0, -0.14, 0.292, 0.088, 0, 0, Math.PI);
        c.stroke();
        c.lineWidth = 0.014;
        c.beginPath();
        c.ellipse(0, -0.14, 0.292, 0.088, 0, Math.PI, TAU);
        c.stroke();
        for (let i = 0; i < 9; i++) {
          const a = 0.18 + i * 0.35;
          line(c, '#8a4a1a', 0.01, Math.cos(a) * 0.292, -0.155 + Math.sin(a) * 0.088, Math.cos(a) * 0.297, -0.14 + Math.sin(a) * 0.088, Math.cos(a) * 0.294, -0.123 + Math.sin(a) * 0.088);
        }
      },
    });
    A.mogom = (c, sp) => {
      const S = noble(c, { ...sp, art: 0, kind: 'barb', arch: 0.03 });
      const blue = '#1f4ac0';
      inBody(c, S, () => {
        // scrolling peony painted in cobalt
        [['rgba(31,74,192,.35)', 0.03], [blue, 0.011]].forEach(([q, w]) => {
          line(c, q, w, ...off(at(S, 0.24), -0.3), ...off(at(S, 0.34), 0.9), ...off(at(S, 0.46), 0.1), ...off(at(S, 0.56), -0.8), ...off(at(S, 0.68), 0.0), ...off(at(S, 0.78), 0.8), ...off(at(S, 0.9), 0.0));
        });
        [[0.36, -0.1, 0.07], [0.57, 0.35, 0.05], [0.76, -0.05, 0.034]].forEach(([t, k, r], j) => {
          const [x, y] = off(at(S, t), k);
          for (let i = 0; i < 7; i++) {
            const a = (i / 7) * TAU + j;
            dot(c, x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.42, r * 0.42, blue);
            dot(c, x + Math.cos(a) * r * 0.64, y + Math.sin(a) * r * 0.64, r * 0.27, r * 0.27, '#9ab8ff');
          }
          dot(c, x, y, r * 0.38, r * 0.38, blue);
          dot(c, x, y, r * 0.2, r * 0.2, '#ffffff');
        });
        [[0.27, 0.5, -0.6], [0.47, 0.75, 0.4], [0.47, -0.65, 0.4], [0.66, -0.55, 0.0], [0.68, 0.75, 0.6]].forEach(([t, k, a]) => plume(c, ...off(at(S, t), k), a, 0.075, 0.03, blue, '#7a9af0', 0.8));
        strip(c, S, -1, 1, 0.215, 0.235);
        c.fillStyle = blue;
        c.fill();
      });
      strip(c, S, -1, 1, 0.02, 1);
      c.strokeStyle = blue;
      c.lineWidth = 0.009;
      c.stroke();
      shine(c, S, 0.9, 0.1, 0.8, 0.55);
      // barnacles: it slept in a wreck off Cham Island
      [[0.6, 0.95], [0.64, 0.9], [0.3, -0.95]].forEach(([t, k], i) => {
        const [x, y] = off(at(S, t), k);
        dot(c, x, y, 0.02 - i * 0.003, 0.016, '#d8ccb8');
        dot(c, x, y, 0.008, 0.007, '#7a6a5a');
      });
    };

    // ================================================================ the Amazon
    // banded leporinus: long torpedo body, nine black rings on yellow, small buck-toothed mouth, adipose fin, forked tail
    A.moleporin = (c, sp) => {
      const S = noble(c, { ...sp, art: 0, kind: 'salmon', tail: 'fork', fat: 1.02 });
      inBody(c, S, () => {
        for (let i = 0; i < 9; i++) {
          const t = 0.035 + i * 0.107;
          strip(c, S, -1, 1, t, Math.min(1, t + 0.05));
          c.fillStyle = 'rgba(30,24,30,.95)';
          c.fill();
        }
      });
      shine(c, S, 0.6, 0.07, 0.86);
      const p = at(S, 0.115);
      eye(c, p.x, p.y - p.w * 0.3, 0.022, '#ff9a3a');
      line(c, '#3a2018', 0.007, S[0].x + 0.002, S[0].y + 0.012, S[0].x + 0.018, S[0].y + 0.022, S[0].x + 0.036, S[0].y + 0.02);
      poly(c, '#ffffff', S[0].x + 0.003, S[0].y + 0.008, S[0].x + 0.016, S[0].y + 0.01, S[0].x + 0.01, S[0].y + 0.027);
      fan(c, ...off(at(S, 0.27), -0.55), 1.15, 0.25, 0.12, sp.fin, { n: 6, tip: sp.tip });
    };
    A.mocapy = dress({ shape: 'square' }, {
      skin(c, sp) {
        for (let i = 0; i < 40; i++) {
          const x = -0.27 + ((i * 37) % 54) / 100;
          const y = -0.24 + ((i * 23) % 48) / 100;
          line(c, i % 2 ? rgba(sp.top, 0.45) : 'rgba(255,220,170,.35)', 0.008, x, y, x + 0.02, y + 0.004, x + 0.04, y + 0.016);
        }
      },
      over(c, sp) {
        [[-0.19, -0.255], [0.06, -0.262]].forEach(([x, y]) => {
          dot(c, x, y, 0.042, 0.036, sp.top);
          dot(c, x, y + 0.006, 0.024, 0.019, '#6a3a2a');
        });
        // the deep blunt nose, eyes set high and calm
        blob(c, grad(c, 0, -0.05, 0, 0.18, shade(sp.body, 0.96), shade(sp.top, 0.92)), -0.3, -0.02, -0.17, -0.07, -0.03, -0.03, 0.0, 0.1, -0.08, 0.185, -0.23, 0.185, -0.33, 0.1);
        [[-0.23, 0.012], [-0.115, 0.012]].forEach(([x, y]) => dot(c, x, y, 0.019, 0.013, '#3a1f16'));
        line(c, '#3a1f16', 0.01, -0.172, 0.05, -0.172, 0.075, -0.172, 0.095);
        line(c, '#3a1f16', 0.01, -0.235, 0.105, -0.205, 0.13, -0.172, 0.1, -0.14, 0.13, -0.105, 0.105);
        [-0.245, -0.02].forEach(x => {
          dot(c, x, -0.125, 0.032, 0.026, '#1c1420');
          dot(c, x - 0.009, -0.13, 0.009, 0.008, '#ffffff');
          line(c, sp.top, 0.02, x - 0.04, -0.14, x, -0.155, x + 0.04, -0.138);
        });
        // an orange balanced on the head, as they do in the baths
        dot(c, -0.06, -0.31, 0.062, 0.058, rad(c, -0.08, -0.33, 0.085, '#ffd87a', '#ff9a2a', '#d8620a'));
        plume(c, -0.055, -0.362, -0.05, 0.08, 0.024, '#3a9a3a', '#a8e86a', 0.6);
        FX.bubbles(c);
      },
    });
    // blue morpho: metallic blue wings, black margin with pale beads, brown-black body, clubbed antennae
    A.momorpho = (c, sp) => {
      const pair = (d, k) => {
        const f = [-0.1, 0.0, -0.12, -0.19, 0.02, -0.35, 0.2, -0.385, 0.33, -0.34, 0.36, -0.2, 0.22, -0.06, 0.04, 0.0];
        const b = [0.0, 0.0, 0.16, -0.08, 0.36, -0.14, 0.46, -0.04, 0.4, 0.05, 0.28, 0.06, 0.1, 0.03];
        [b, f].forEach((p, n) => {
          const q = p.map((v, i) => (i % 2 ? v * d * k : v));
          const mid = n ? [0.1, -0.2] : [0.22, -0.03];
          blob(c, '#0c1030', ...q);
          const inner = q.map((v, i) => (i % 2 ? mid[1] * d * k + (v - mid[1] * d * k) * 0.86 : mid[0] + (v - mid[0]) * 0.86));
          const path = () => trace(c, inner);
          path();
          c.fillStyle = grad(c, -0.05, 0, 0.36, mid[1] * d * 1.7, '#0a3ad0', '#1f8aff', '#6af0ff');
          c.fill();
          within(c, path, () => {
            for (let i = 0; i < 7; i++) {
              const a = (n ? -1.75 : -0.75) + i * (n ? 0.23 : 0.19);
              line(c, 'rgba(10,20,80,.5)', 0.007, -0.02, 0, 0.02 + Math.cos(a) * 0.2, Math.sin(a) * 0.2 * d * k, 0.02 + Math.cos(a) * 0.46, Math.sin(a) * 0.46 * d * k);
            }
            lamp(c, mid[0] - 0.04, mid[1] * d * k, 0.16, '#a8f8ff');
          });
          for (let i = 2; i < q.length / 2 - 2; i++) dot(c, mid[0] + (q[i * 2] - mid[0]) * 0.94, mid[1] * d * k + (q[i * 2 + 1] - mid[1] * d * k) * 0.94, 0.009, 0.009, '#f0fbff');
        });
      };
      pair(1, 1);
      pair(-1, 0.94);
      const S = spine(t => [-0.42 + t * 0.72, 0.012 * Math.sin(t * 5), 0.062 * prof([[0, 0.3], [0.1, 0.85], [0.26, 1], [0.5, 0.75], [0.8, 0.35], [1, 0.2]], t)]);
      fan(c, 0.27, 0.0, -0.7, 0.7, 0.18, '#1f8aff', { n: 7, tip: '#a8f8ff', ta: 1, notch: 0.25 });
      flesh(c, S, sp);
      inBody(c, S, () => { for (let i = 0; i < 8; i++) line(c, 'rgba(120,220,255,.6)', 0.009, ...off(at(S, 0.32 + i * 0.08), 1), ...off(at(S, 0.34 + i * 0.08), 0), ...off(at(S, 0.32 + i * 0.08), -1)); });
      shine(c, S, 0.5, 0.05, 0.9);
      [[-0.5, -0.17, -0.6, -0.2], [-0.5, -0.09, -0.62, -0.08]].forEach(([a, b, d, e]) => {
        line(c, '#4a6ac0', 0.009, -0.38, -0.035, a, b, d, e);
        dot(c, d, e, 0.015, 0.012, '#6af0ff');
      });
      shinyEye(c, -0.355, -0.01, 0.026, '#2ab0ff');
      line(c, '#a8e8ff', 0.007, -0.405, 0.022, -0.39, 0.036, -0.37, 0.03);
    };

    // ================================================================ Mount Fuji
    A.motaiyaki = (c, sp) => {
      const P = [-0.44, 0.03, -0.38, -0.13, -0.2, -0.225, 0.03, -0.22, 0.2, -0.11, 0.3, -0.05, 0.42, -0.18, 0.55, -0.19, 0.52, 0.0, 0.56, 0.18, 0.43, 0.18, 0.3, 0.07, 0.18, 0.13, 0.0, 0.225, -0.22, 0.22, -0.38, 0.15];
      // the back fin and the thin crust where the two halves of the iron met
      blob(c, '#c87a2a', -0.06, -0.2, 0.04, -0.32, 0.18, -0.27, 0.16, -0.12);
      blob(c, '#eeb258', -0.03, -0.2, 0.05, -0.295, 0.155, -0.255, 0.14, -0.13);
      [0.03, 0.075, 0.12].forEach(x => line(c, 'rgba(120,58,12,.6)', 0.01, x, -0.27, x + 0.005, -0.23, x - 0.005, -0.19));
      blob(c, '#c87a2a', ...P.map(v => v * 1.055));
      const body = () => trace(c, P);
      body();
      c.fillStyle = grad(c, 0, -0.23, 0, 0.23, sp.fin, sp.body, sp.top);
      c.fill();
      within(c, body, () => {
        const emboss = (...p) => {
          line(c, 'rgba(120,58,12,.7)', 0.016, ...p);
          line(c, 'rgba(255,240,190,.75)', 0.007, ...p.map((v, i) => (i % 2 ? v + 0.011 : v + 0.004)));
        };
        for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
          const x = -0.1 + i * 0.066;
          const y = -0.15 + j * 0.078 + (i % 2) * 0.038;
          if (Math.abs(y) < 0.2 - i * 0.022) emboss(x, y - 0.034, x + 0.042, y, x, y + 0.034);
        }
        emboss(-0.16, -0.17, -0.09, 0.0, -0.16, 0.17);
        [-0.1, 0, 0.1].forEach(y => emboss(0.36, y * 0.5, 0.44, y * 0.9, 0.52, y * 1.3));
        dot(c, -0.02, -0.26, 0.3, 0.09, 'rgba(150,70,14,.35)');
        dot(c, 0.02, 0.24, 0.3, 0.07, 'rgba(150,70,14,.35)');
      });
      gloss(c, -0.24, -0.165, 0.09, 0.02, -0.3, 0.6);
      // sweet beans spilling from the mouth
      blob(c, '#5a1a24', -0.45, 0.03, -0.41, 0.035, -0.36, 0.065, -0.4, 0.105, -0.44, 0.09);
      [[-0.44, 0.045], [-0.415, 0.06], [-0.435, 0.08], [-0.4, 0.082], [-0.46, 0.066]].forEach(([x, y]) => {
        dot(c, x, y, 0.02, 0.016, '#7a2432');
        dot(c, x - 0.005, y - 0.005, 0.007, 0.004, '#e8a0a8');
      });
      shinyEye(c, -0.3, -0.05, 0.036, '#7a4a1a');
      [[-0.2, 0]].forEach(([x, p]) => line(c, 'rgba(255,255,255,.5)', 0.013, x, -0.28, x + 0.03 * Math.cos(p), -0.31, x, -0.335, x - 0.02, -0.36, x + 0.01, -0.38));
    };
    A.modango = (c, sp) => {
      line(c, '#a8703a', 0.026, -0.62, 0.02, 0, 0.0, 0.42, -0.015);
      line(c, '#ecc27c', 0.012, -0.62, 0.015, 0, -0.005, 0.42, -0.02);
      fan(c, 0.36, 0.0, -0.95, 0.95, 0.23, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.22, root: 0.03 });
      [[0.24, '#8ad06a', '#4a9a3a', '#e0ffc0'], [0.01, '#fff8ec', '#d8c8b0', '#ffffff'], [-0.24, '#ffa8c0', '#e0688a', '#ffe4ec']].forEach(([x, a, b, hi], i) => {
        const r = 0.165 + i * 0.012;
        fan(c, x + 0.02, -r + 0.03, -1.9, -0.7, 0.085, a, { n: 4, tip: hi, ta: 1, root: 0.05 });
        dot(c, x, 0, r, r * 0.97, rad(c, x - r * 0.35, -r * 0.4, r * 1.5, hi, a, b));
        gloss(c, x - r * 0.25, -r * 0.62, r * 0.34, r * 0.12, -0.35, 0.8);
        if (i === 0) for (let j = 0; j < 9; j++) dot(c, x - 0.08 + ((j * 37) % 20) / 100, -0.05 + ((j * 23) % 17) / 100, 0.007, 0.004, '#2a5a2a');
        if (i === 1) flower(c, x + 0.02, 0.03, 0.07, '#ff9ac0', '#e0487a', 0.4);
      });
      face(c, 'sleepy', -0.27, 0.015, 1, sp.iris);
      dot(c, -0.1, 0.13, 0.06, 0.036, '#ffb8cc');
    };
    A.mokoinobori = (c, sp) => {
      const S = spine(t => [-0.4 + t * 0.92, 0.03 + 0.055 * Math.sin(t * 5.2 + 0.4) * (0.4 + t), prof([[0, 0.17], [0.15, 0.185], [0.5, 0.165], [0.8, 0.11], [1, 0.15]], t)], 110);
      // pole top: a golden ball and a pinwheel, with the cords it flies on
      [[-0.4, -0.12], [-0.41, 0.03], [-0.39, 0.19]].forEach(([x, y]) => line(c, '#fff4dc', 0.008, x, y, -0.55, -0.02 + y * 0.4, -0.655, -0.1));
      line(c, '#c8a070', 0.02, -0.665, -0.2, -0.665, 0.1, -0.665, 0.38);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        poly(c, i % 2 ? '#ff5a4a' : '#ffd23a', -0.665, -0.26, -0.665 + Math.cos(a) * 0.09, -0.26 + Math.sin(a) * 0.09, -0.665 + Math.cos(a + 0.55) * 0.07, -0.26 + Math.sin(a + 0.55) * 0.07);
      }
      dot(c, -0.665, -0.26, 0.024, 0.024, '#fff0a0');
      const e = S[S.length - 1];
      const cloth = () => {
        c.beginPath();
        S.forEach(p => c.lineTo(...off(p, 1)));
        c.lineTo(e.x + 0.12, e.y - 0.19);
        c.quadraticCurveTo(e.x + 0.06, e.y - 0.06, e.x - 0.01, e.y + 0.01);
        c.quadraticCurveTo(e.x + 0.07, e.y + 0.08, e.x + 0.13, e.y + 0.19);
        for (let i = S.length - 1; i >= 0; i--) c.lineTo(...off(S[i], -1));
        c.closePath();
      };
      cloth();
      c.fillStyle = grad(c, 0, -0.16, 0, 0.24, sp.top, sp.body, sp.belly);
      c.fill();
      within(c, cloth, () => {
        // rows of printed scales
        const cols = ['#ffffff', '#8ad8ff', '#3a7af0', '#ffffff', '#ffd23a'];
        for (let i = 11; i >= 0; i--) for (let j = 0; j < 5; j++) {
          const p = at(S, 0.27 + i * 0.058);
          const [x, y] = off(p, -0.86 + j * 0.43 + (i % 2) * 0.21);
          const r = p.w * 0.29;
          dot(c, x, y, r * 1.05, r, '#1a2050');
          dot(c, x - r * 0.12, y, r * 0.93, r * 0.86, cols[(i + 1) % 5]);
          dot(c, x - r * 0.3, y, r * 0.5, r * 0.46, 'rgba(255,255,255,.45)');
        }
        [-0.12, -0.05, 0.05, 0.12].forEach(y => line(c, 'rgba(255,255,255,.7)', 0.009, 0.5, 0.01 + y * 0.5, 0.57, 0.01 + y, 0.64, 0.01 + y * 1.5));
        [0.42, 0.68].forEach(t => {
          strip(c, S, -1, 1, t, t + 0.07);
          c.fillStyle = 'rgba(20,20,70,.13)';
          c.fill();
        });
        strip(c, S, 0.5, 0.75, 0.05, 1);
        c.fillStyle = 'rgba(255,255,255,.25)';
        c.fill();
      });
      strip(c, S, -1, 1, 0.215, 0.24);
      c.fillStyle = '#ffd23a';
      c.fill();
      // hoop mouth, open to the wind
      dot(c, S[0].x, S[0].y, 0.045, 0.178, '#ffffff');
      dot(c, S[0].x - 0.004, S[0].y, 0.029, 0.15, '#7a1a2a');
      dot(c, -0.265, -0.005, 0.066, 0.066, '#ffffff');
      dot(c, -0.268, -0.005, 0.046, 0.046, '#1a2050');
      dot(c, -0.282, -0.022, 0.016, 0.016, '#ffffff');
      fan(c, 0.0, 0.13, 1.0, 0.1, 0.17, '#ff5a4a', { n: 5, tip: '#ffd23a', ta: 1 });
    };

    // ================================================================ the Flower Wharf
    A.mopiggy = dress({}, {
      skin(c) {
        // gold blossoms, as painted at the market
        [[0.16, 0.03, 0.055], [0.09, -0.15, 0.034], [0.22, -0.13, 0.028]].forEach(([x, y, r], j) => {
          for (let i = 0; i < 5; i++) dot(c, x + Math.cos((i / 5) * TAU + j) * r * 0.62, y + Math.sin((i / 5) * TAU + j) * r * 0.62, r * 0.44, r * 0.44, '#ffd23a');
          dot(c, x, y, r * 0.3, r * 0.3, '#fff8d8');
        });
        [[0.05, 0.13, 0.5], [0.24, 0.1, -1.2], [0.05, -0.06, 2.6]].forEach(([x, y, a]) => plume(c, x, y, a, 0.075, 0.026, '#ffd23a', '#fff0a0', 0));
      },
      over(c, sp) {
        [[-0.25, -0.19, -0.5], [0.0, -0.23, 0.45]].forEach(([x, y, r]) => put(c, x, y, r, 1, () => {
          blob(c, sp.top, -0.055, 0.05, -0.045, -0.06, 0.0, -0.1, 0.05, -0.05, 0.055, 0.05);
          blob(c, '#ffb8b8', -0.028, 0.035, -0.02, -0.04, 0.0, -0.066, 0.024, -0.034, 0.03, 0.035);
        }));
        [-0.225, -0.035].forEach(x => line(c, '#4a0a18', 0.017, x - 0.034, -0.045, x, -0.09, x + 0.034, -0.045));
        [-0.27, 0.02].forEach(x => dot(c, x, 0.02, 0.032, 0.019, 'rgba(255,214,120,.6)'));
        dot(c, -0.13, 0.04, 0.078, 0.057, shade(sp.top, 0.85));
        dot(c, -0.133, 0.034, 0.073, 0.052, '#ff9a9a');
        [-0.158, -0.108].forEach(x => dot(c, x, 0.034, 0.013, 0.021, '#7a1424'));
        line(c, '#4a0a18', 0.01, -0.165, 0.115, -0.13, 0.145, -0.095, 0.115);
        // the slot and a coin going in
        line(c, '#5a0a18', 0.02, 0.07, -0.252, 0.13, -0.245, 0.19, -0.212);
        put(c, 0.13, -0.31, 0.2, 1, () => {
          dot(c, 0, 0, 0.066, 0.066, '#c87a12');
          dot(c, -0.003, -0.003, 0.056, 0.056, '#ffe08a');
          poly(c, '#c87a12', -0.018, -0.018, 0.018, -0.018, 0.018, 0.018, -0.018, 0.018);
        });
      },
    });
    A.moscroll = (c, sp) => {
      const wave = x => 0.028 * Math.sin(((x + 0.34) / 0.68) * TAU * 0.95 + 0.5);
      const S = spine(t => [-0.34 + t * 0.68, wave(-0.34 + t * 0.68), 0.185], 80);
      const knot = (x, y, a) => {
        line(c, '#ffd23a', 0.01, x, y, x + 0.03, y + a * 0.04, x + 0.06, y + a * 0.03);
        dot(c, x + 0.07, y + a * 0.03, 0.022, 0.022, '#ffd23a');
        [-0.35, -0.1, 0.15, 0.4].forEach(d => line(c, d > 0 ? '#ff5a4a' : '#e0283a', 0.012, x + 0.08, y + a * 0.03, x + 0.14, y + a * 0.03 + d * 0.06, x + 0.23, y + a * 0.05 + d * 0.16));
      };
      fan(c, 0.36, 0.02, -0.75, 0.75, 0.3, sp.fin, { n: 8, tip: sp.tip, ta: 1, notch: 0.2, root: 0.05 });
      knot(0.38, -0.14, -1);
      knot(0.38, 0.18, 1);
      strip(c, S, -1, 1);
      c.fillStyle = grad(c, 0, -0.2, 0, 0.2, '#f0343a', '#d81f30', '#a80f22');
      c.fill();
      [[0.93, 0.012], [0.82, 0.005]].forEach(([k, w]) => [1, -1].forEach(d => {
        c.beginPath();
        S.forEach(p => c.lineTo(...off(p, k * d)));
        c.strokeStyle = '#ffd23a';
        c.lineWidth = w;
        c.stroke();
      }));
      // XUÂN in gold brush strokes
      const g = (x, k) => [x, wave(x) + k];
      const st = (...p) => {
        line(c, '#8a0a18', 0.03, ...p.map((v, i) => (i % 2 ? v + 0.006 : v + 0.005)));
        line(c, '#ffd86a', 0.021, ...p);
      };
      st(...g(0.0, -0.07), ...g(0.03, 0.0), ...g(0.055, 0.075));
      st(...g(0.06, -0.07), ...g(0.03, 0.0), ...g(-0.005, 0.075));
      st(...g(0.093, -0.07), ...g(0.083, 0.095), ...g(0.12, 0.075), ...g(0.152, 0.075), ...g(0.146, -0.07));
      st(...g(0.174, 0.075), ...g(0.193, 0.0), ...g(0.206, -0.065));
      st(...g(0.206, -0.065), ...g(0.22, 0.0), ...g(0.238, 0.075));
      line(c, '#ffd86a', 0.012, ...g(0.188, 0.03), ...g(0.206, 0.025), ...g(0.225, 0.03));
      line(c, '#ffd86a', 0.012, ...g(0.183, -0.093), ...g(0.196, -0.115), ...g(0.206, -0.122));
      line(c, '#ffd86a', 0.012, ...g(0.206, -0.122), ...g(0.218, -0.115), ...g(0.23, -0.093));
      st(...g(0.263, 0.075), ...g(0.263, 0.0), ...g(0.263, -0.07));
      st(...g(0.263, -0.07), ...g(0.286, 0.0), ...g(0.308, 0.075));
      st(...g(0.308, 0.075), ...g(0.308, 0.0), ...g(0.308, -0.07));
      dot(c, -0.17, wave(-0.17) + 0.01, 0.145, 0.115, '#ffe4b0');
      // rollers of dark wood, gold caps
      [-0.345, 0.365].forEach(x => {
        const v = wave(Math.max(-0.34, Math.min(0.34, x)));
        c.fillStyle = grad(c, x - 0.03, 0, x + 0.03, 0, '#4a2414', '#b86a34', '#4a2414');
        c.fillRect(x - 0.028, v - 0.215, 0.056, 0.43);
        [-1, 1].forEach(d => {
          dot(c, x, v + d * 0.222, 0.036, 0.018, '#c87a12');
          dot(c, x, v + d * 0.236, 0.022, 0.02, '#ffd23a');
        });
      });
      face(c, 'happy', -0.17, wave(-0.17) + 0.01, 0.95, sp.iris);
      [[-0.27, -0.12, 0.045, 0.2], [-0.215, -0.14, 0.03, 1]].forEach(([a, b, r, q]) => flower(c, a, b, r, '#ffc81a', '#d8541a', q));
      fan(c, -0.02, 0.17, 1.4, 0.5, 0.13, sp.fin, { n: 5, tip: sp.tip, ta: 1, root: 0.04 });
      fan(c, -0.02, -0.15, -1.7, -0.6, 0.13, sp.fin, { n: 5, tip: sp.tip, ta: 1, root: 0.05 });
    };
    A.mopuppet = (c, sp) => {
      // the bamboo rod it is worked with
      line(c, '#8a6a34', 0.022, 0.12, 0.1, 0.16, 0.24, 0.24, 0.385);
      line(c, '#d8b46a', 0.008, 0.115, 0.1, 0.155, 0.24, 0.235, 0.385);
      const S = spine(t => [-0.42 + t * 0.8, 0.045 * Math.sin(t * 4.6 + 0.2), prof([[0, 0.05], [0.1, 0.12], [0.28, 0.17], [0.5, 0.155], [0.8, 0.085], [1, 0.05]], t)], 110);
      const e = S[S.length - 1];
      const wood = (p, a) => {
        trace(c, p);
        c.fillStyle = a;
        c.fill();
        c.strokeStyle = '#ffd23a';
        c.lineWidth = 0.009;
        c.stroke();
      };
      // carved fins: flat boards with gold edges
      wood([e.x - 0.03, e.y, e.x + 0.09, e.y - 0.16, e.x + 0.24, e.y - 0.21, e.x + 0.19, e.y - 0.05, e.x + 0.2, e.y + 0.06, e.x + 0.25, e.y + 0.2, e.x + 0.09, e.y + 0.14], grad(c, e.x, 0, e.x + 0.24, 0, '#0f7a4a', '#3ac87a'));
      [-0.12, -0.05, 0.04, 0.12].forEach(d => line(c, '#ffd23a', 0.007, e.x + 0.03, e.y + d * 0.2, e.x + 0.1, e.y + d * 0.7, e.x + 0.18, e.y + d * 1.3));
      wood([-0.2, -0.12, -0.13, -0.26, 0.0, -0.31, 0.13, -0.25, 0.22, -0.08, 0.02, -0.1], grad(c, 0, -0.3, 0, -0.1, '#3ac87a', '#0f7a4a'));
      [-0.12, -0.04, 0.04, 0.11].forEach(x => line(c, '#ffd23a', 0.007, x, -0.12, x + 0.01, -0.2, x + 0.02, -0.27));
      // three lacquered blocks, jointed
      [[0.74, 1.0], [0.47, 0.72], [0.0, 0.45]].forEach(([a, b], n) => {
        const seg = () => strip(c, S, -1, 1, a, b);
        const p = at(S, (a + b) / 2);
        seg();
        c.fillStyle = grad(c, 0, p.y - p.w, 0, p.y + p.w, '#ff5a3a', '#d8202a', '#8a0f1e');
        c.fill();
        within(c, seg, () => {
          if (n < 2) for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
            const q = off(at(S, a + 0.03 + i * 0.062), -0.8 + j * 0.5 + (i % 2) * 0.25);
            c.strokeStyle = '#ffd23a';
            c.lineWidth = 0.009;
            c.beginPath();
            c.arc(q[0], q[1], 0.032, -1.4, 1.4);
            c.stroke();
            dot(c, q[0] + 0.01, q[1], 0.006, 0.006, '#fff0a0');
          }
        });
        seg();
        c.strokeStyle = '#ffd23a';
        c.lineWidth = 0.01;
        c.stroke();
        gloss(c, ...off(at(S, (a + b) / 2), 0.66), 0.055, 0.012, 0.05, 0.75);
      });
      // painted face: white cheek, black brow, gold swirl, two barbels
      blob(c, '#fff2dc', -0.4, 0.0, -0.33, -0.08, -0.22, -0.09, -0.17, 0.02, -0.23, 0.1, -0.35, 0.09);
      dot(c, -0.275, -0.02, 0.05, 0.05, '#1a1018');
      dot(c, -0.275, -0.02, 0.04, 0.04, '#ffffff');
      dot(c, -0.282, -0.018, 0.025, 0.025, '#1a1018');
      dot(c, -0.29, -0.028, 0.008, 0.008, '#ffffff');
      line(c, '#1a1018', 0.016, -0.34, -0.085, -0.28, -0.115, -0.21, -0.08);
      line(c, '#d8202a', 0.017, -0.41, 0.035, -0.36, 0.075, -0.3, 0.055);
      dot(c, -0.225, 0.05, 0.027, 0.018, 'rgba(240,60,70,.6)');
      c.strokeStyle = '#ffd23a';
      c.lineWidth = 0.011;
      c.beginPath();
      for (let i = 0; i < 24; i++) c.lineTo(-0.125 + Math.cos(i * 0.42) * (0.05 - i * 0.0019), Math.sin(i * 0.42) * (0.055 - i * 0.002));
      c.stroke();
      [[-0.44, 0.03, -0.55, 0.0, -0.58, 0.12], [-0.42, 0.045, -0.5, 0.08, -0.48, 0.18]].forEach(p => line(c, '#ffd23a', 0.011, ...p));
      wood([-0.12, 0.09, -0.02, 0.12, 0.05, 0.25, -0.06, 0.24, -0.15, 0.17], '#1f9a5a');
      FX.splash(c);
    };

    // ================================================================ the Nile
    A.mopyramid = (c, sp) => {
      fan(c, 0.26, 0.12, -0.85, 0.75, 0.24, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.2, root: 0.05 });
      const tri = (...p) => {
        c.beginPath();
        c.moveTo((p[0] + p[2]) / 2, (p[1] + p[3]) / 2);
        c.arcTo(p[2], p[3], p[4], p[5], 0.045);
        c.arcTo(p[4], p[5], p[0], p[1], 0.045);
        c.arcTo(p[0], p[1], p[2], p[3], 0.02);
        c.closePath();
      };
      const bricks = (path, a, b, d) => {
        path();
        c.fillStyle = a;
        c.fill();
        within(c, path, () => {
          for (let j = 0; j < 9; j++) {
            const y = -0.24 + j * 0.065;
            line(c, b, 0.007, -0.5, y, 0, y, 0.5, y - d * 0.06);
            for (let i = 0; i < 11; i++) line(c, b, 0.006, -0.46 + i * 0.09 + (j % 2) * 0.045, y, -0.46 + i * 0.09 + (j % 2) * 0.045, y + 0.03, -0.46 + i * 0.09 + (j % 2) * 0.045, y + 0.062);
          }
        });
      };
      bricks(() => tri(-0.02, -0.365, 0.38, 0.22, 0.14, 0.28), grad(c, 0, -0.3, 0.3, 0.3, '#c8903a', '#8a5a1f'), 'rgba(80,44,10,.45)', 1);
      bricks(() => tri(-0.02, -0.365, 0.2, 0.28, -0.42, 0.28), grad(c, 0, -0.35, 0, 0.3, '#ffe49a', '#f4c25a', '#d89a3a'), 'rgba(160,100,30,.45)', 0);
      // golden capstone
      lamp(c, -0.02, -0.3, 0.17, '#ffe05a');
      poly(c, '#fff6b0', -0.02, -0.365, 0.03, -0.215, -0.105, -0.215);
      poly(c, '#ffc01a', -0.02, -0.365, 0.075, -0.225, 0.03, -0.215);
      dot(c, -0.12, 0.13, 0.17, 0.11, 'rgba(255,244,206,.85)');
      face(c, 'smile', -0.12, 0.12, 1, sp.iris);
      fan(c, 0.06, 0.19, 1.1, 0.0, 0.13, sp.fin, { n: 5, tip: sp.tip, ta: 1 });
      if (!flat()) star4(c, -0.05, -0.31, 0.05, '#ffffff');
    };
    A.mohippo = dress({}, {
      skin(c) {
        // river plants painted on the glaze, like the tomb figures
        const ink = '#14385a';
        const lotus = (x, y, s, r) => put(c, x, y, r, s, () => {
          line(c, ink, 0.1, 0, 0.2, 0.1, 0.9, -0.1, 1.6);
          [-0.75, -0.38, 0, 0.38, 0.75].forEach(a => plume(c, 0, 0.2, a - TAU / 4, 0.95, 0.24, ink, ink, 0));
          [-0.36, 0, 0.36].forEach(a => plume(c, 0, 0.16, a - TAU / 4, 0.66, 0.11, '#7af0e8', '#e0fffa', 0));
        });
        lotus(0.15, -0.08, 0.09, 0.2);
        lotus(0.24, 0.06, 0.06, 0.5);
        [[0.08, 0.12], [0.16, 0.17]].forEach(([x, y]) => {
          c.strokeStyle = ink;
          c.lineWidth = 0.007;
          c.beginPath();
          c.ellipse(x, y, 0.036, 0.018, 0.2, 0, TAU);
          c.stroke();
        });
      },
      over(c, sp) {
        [[-0.25, -0.2], [-0.0, -0.235]].forEach(([x, y]) => {
          dot(c, x, y, 0.036, 0.036, sp.top);
          dot(c, x, y + 0.004, 0.019, 0.02, '#ffb8c8');
        });
        // the great square muzzle, tusks below
        blob(c, grad(c, 0, 0.0, 0, 0.23, shade(sp.body, 1.15), sp.body, sp.top), -0.33, 0.07, -0.28, -0.01, -0.12, -0.03, 0.03, 0.0, 0.07, 0.09, 0.02, 0.2, -0.12, 0.23, -0.28, 0.2);
        [-0.2, -0.05].forEach(x => dot(c, x, 0.045, 0.024, 0.016, '#14385a'));
        line(c, '#14385a', 0.012, -0.29, 0.12, -0.2, 0.175, -0.125, 0.14, -0.05, 0.175, 0.035, 0.12);
        [-0.215, -0.045].forEach(x => {
          c.fillStyle = '#fffdf0';
          c.beginPath();
          c.roundRect(x - 0.016, 0.14, 0.032, 0.046, 0.01);
          c.fill();
        });
        [-0.205, -0.03].forEach(x => shinyEye(c, x, -0.085, 0.032, '#1f8a9a'));
        [-0.9, -0.45, 0.45, 0.9, 0].forEach((a, i) => plume(c, -0.12, -0.235, a - TAU / 4, 0.115, 0.036, i < 4 ? '#ff8ab8' : '#ffc0d8', '#fff0f6', 0.4));
      },
    });

    // ================================================================ Loch Ness
    A.moscone = dress({}, {
      kind: 'sleepy', at: [-0.11, 0.075],
      skin(c) {
        for (let i = 0; i < 18; i++) dot(c, -0.28 + ((i * 41) % 56) / 100, 0.02 + ((i * 29) % 24) / 100, 0.016, 0.01, 'rgba(180,110,40,.35)');
        // jam, then clotted cream, then the baked lid
        blob(c, '#c81f3a', -0.34, -0.09, 0, -0.06, 0.34, -0.09, 0.32, 0.0, 0.2, 0.0, 0.16, 0.045, 0.12, 0.0, -0.02, -0.01, -0.06, 0.0, -0.22, -0.015, -0.32, 0.0);
        blob(c, '#fffaf0', -0.34, -0.14, 0, -0.11, 0.34, -0.14, 0.32, -0.06, 0.24, -0.035, 0.16, -0.06, 0.05, -0.035, -0.06, -0.06, -0.18, -0.035, -0.32, -0.06);
        blob(c, grad(c, 0, -0.27, 0, -0.1, '#c87a2a', '#f0b05a', '#ffd890'), -0.36, -0.3, 0.36, -0.3, 0.33, -0.12, 0.18, -0.1, 0.0, -0.095, -0.18, -0.1, -0.33, -0.12);
        [[-0.16, -0.18], [-0.04, -0.21], [0.08, -0.17], [0.18, -0.2]].forEach(([x, y]) => dot(c, x, y, 0.02, 0.015, '#5a2a3a'));
        gloss(c, -0.08, -0.225, 0.1, 0.014, -0.15, 0.5);
      },
      over(c) {
        blob(c, grad(c, 0, -0.37, 0, -0.25, '#ff5a5a', '#c8142e'), -0.02, -0.35, 0.05, -0.375, 0.11, -0.34, 0.09, -0.27, 0.045, -0.235, 0.0, -0.275);
        [[0.02, -0.32], [0.06, -0.31], [0.04, -0.28], [0.085, -0.325]].forEach(([x, y]) => dot(c, x, y, 0.005, 0.008, '#ffe08a'));
        [-2.9, -2.2, -1.5, -0.8, -0.2].forEach(a => plume(c, 0.05, -0.35, a, 0.05, 0.02, '#3a9a3a', '#a8e86a', 0));
      },
    });
    // Atlantic puffin: black back, white cheek, grey-yellow-red bill, red eye ring with a dark triangle, orange feet
    A.mopuffin = dress({}, {
      skin(c) {
        dot(c, -0.1, 0.16, 0.24, 0.17, '#ffffff');
        [-1, 1].forEach(d => dot(c, -0.12 + d * 0.085, -0.035, 0.095, 0.095, '#f4f6fa'));
        dot(c, -0.12, 0.02, 0.1, 0.08, '#f4f6fa');
      },
      over(c) {
        [-0.225, -0.025].forEach((x, i) => {
          poly(c, '#4a5468', x - 0.036, -0.035, x, -0.105, x + 0.036, -0.035);
          line(c, '#4a5468', 0.007, x, -0.01, x + (i ? 0.03 : -0.03), 0.02, x + (i ? 0.05 : -0.05), 0.045);
          c.strokeStyle = '#ff5a2a';
          c.lineWidth = 0.011;
          c.beginPath();
          c.arc(x, -0.045, 0.032, 0, TAU);
          c.stroke();
          shinyEye(c, x, -0.045, 0.025, '#5a4a3a');
        });
        const bill = () => trace(c, [-0.18, -0.03, -0.12, -0.065, -0.05, -0.01, -0.07, 0.08, -0.13, 0.13, -0.19, 0.08, -0.215, 0.02]);
        bill();
        c.fillStyle = '#ff5a2a';
        c.fill();
        within(c, bill, () => {
          blob(c, '#4a5a7a', -0.25, -0.08, -0.02, -0.1, -0.02, 0.0, -0.13, 0.008, -0.25, 0.0);
          line(c, '#ffd23a', 0.016, -0.23, 0.004, -0.13, 0.016, -0.03, 0.0);
          line(c, 'rgba(255,220,140,.8)', 0.008, -0.21, 0.05, -0.13, 0.068, -0.05, 0.045);
        });
        line(c, '#7a1f14', 0.007, -0.205, 0.035, -0.13, 0.042, -0.06, 0.03);
        [-0.21, -0.05].forEach(x => dot(c, x, 0.042, 0.017, 0.014, '#ffb03a'));
        // silver sand eels for lunch
        [0, 1, 2].forEach(i => {
          line(c, '#5a7a9a', 0.02, -0.2 + i * 0.03, 0.055, -0.22 + i * 0.045, 0.12, -0.23 + i * 0.055, 0.17);
          line(c, '#dff0ff', 0.012, -0.2 + i * 0.03, 0.053, -0.22 + i * 0.045, 0.118, -0.23 + i * 0.055, 0.168);
        });
      },
    });
    A.morune = (c, sp) => {
      const S = noble(c, { ...sp, art: 0, kind: 'barb' });
      inBody(c, S, () => {
        // cracks and moss
        for (let i = 0; i < 26; i++) dot(c, ...off(at(S, 0.05 + ((i * 37) % 90) / 100), -0.9 + ((i * 53) % 180) / 100), 0.012 + (i % 4) * 0.006, 0.008 + (i % 3) * 0.004, i % 2 ? 'rgba(40,50,66,.28)' : 'rgba(255,255,255,.2)');
        [[0.26, 0.9, 0.3, 0.3, 0.27, -0.1], [0.62, 0.95, 0.6, 0.4, 0.66, 0.1], [0.52, -0.95, 0.56, -0.6, 0.53, -0.35], [0.8, 0.8, 0.82, 0.2, 0.78, -0.6]].forEach(p => line(c, 'rgba(24,30,44,.65)', 0.01, ...off(at(S, p[0]), p[1]), ...off(at(S, p[2]), p[3]), ...off(at(S, p[4]), p[5])));
        for (let i = 0; i < 16; i++) dot(c, ...off(at(S, 0.2 + i * 0.048), 0.94 - (i % 3) * 0.1), 0.03, 0.018, i % 2 ? '#5a9a4a' : '#8ac85a');
      });
      // a triple spiral and ogham strokes, lit from inside
      const [X, Y] = off(at(S, 0.42), -0.05);
      const glow = (w, a) => {
        c.strokeStyle = rgba(sp.rune, a);
        c.lineWidth = w;
        for (let k = 0; k < 3; k++) {
          const b = (k / 3) * TAU - 0.5;
          c.beginPath();
          for (let i = 0; i < 26; i++) {
            const q = b + Math.PI + i * 0.36;
            c.lineTo(X + Math.cos(b) * 0.05 + Math.cos(q) * 0.044 * (1 - i / 30), Y + Math.sin(b) * 0.05 + Math.sin(q) * 0.044 * (1 - i / 30));
          }
          c.stroke();
        }
        c.beginPath();
        c.arc(X, Y, 0.115, 0, TAU);
        c.stroke();
        for (let i = 0; i < 7; i++) {
          const t = 0.62 + i * 0.045;
          c.beginPath();
          c.moveTo(...off(at(S, t), i % 3 ? 0.45 : 0.6));
          c.lineTo(...off(at(S, t + (i % 2) * 0.012), i % 2 ? -0.5 : -0.2));
          c.stroke();
        }
      };
      lamp(c, X, Y, 0.22, sp.rune);
      glow(0.03, 0.3);
      glow(0.012, 1);
      const p = at(S, 0.1);
      eye(c, p.x + 0.014, p.y - p.w * 0.28, 0.024, sp.rune);
    };

    // ================================================================ the Milky Way
    A.mosat = (c, sp) => {
      const panel = (x, y, r) => put(c, x, y, r, 1, () => {
        line(c, '#8a94b0', 0.024, 0, 0, 0.05, 0, 0.1, 0);
        c.fillStyle = '#e8eefc';
        c.beginPath();
        c.roundRect(0.075, -0.09, 0.285, 0.18, 0.012);
        c.fill();
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
          c.fillStyle = grad(c, 0.08 + i * 0.068, -0.08, 0.15 + i * 0.068, 0.08, '#4a9aff', '#1a3ab8', '#2a1a7a');
          c.fillRect(0.086 + i * 0.067, -0.08 + j * 0.082, 0.06, 0.075);
        }
        poly(c, 'rgba(255,255,255,.3)', 0.12, -0.08, 0.17, -0.08, 0.13, 0.08, 0.08, 0.08);
      });
      c.scale(0.94, 0.94);
      panel(0.1, -0.13, -0.5);
      panel(0.1, 0.13, 0.5);
      // foil body with a round window for a face
      put(c, -0.08, 0, 0, 0.86, () => {
        PAINT.puff(c, { ...sp, art: 0, shape: 'square', face: 'none', wear: 'own', nobelly: 1 });
        within(c, () => { c.beginPath(); c.roundRect(-0.27, -0.26, 0.54, 0.52, 0.07); }, () => {
          for (let i = 0; i < 16; i++) {
            const x = -0.27 + ((i * 37) % 54) / 100;
            const y = -0.26 + ((i * 23) % 52) / 100;
            poly(c, i % 2 ? 'rgba(255,250,200,.5)' : 'rgba(170,96,10,.3)', x, y, x + 0.11, y + 0.03, x + 0.04, y + 0.12);
          }
        });
        dot(c, -0.08, 0.02, 0.2, 0.165, '#8a94b0');
        dot(c, -0.08, 0.02, 0.18, 0.146, '#f4f8ff');
        face(c, 'smile', -0.08, 0.02, 0.95, '#3a8aff');
        [0, 1, 2].forEach(i => dot(c, 0.2, -0.12 + i * 0.09, 0.022, 0.022, ['#ff5a5a', '#5af08a', '#5ab8ff'][i]));
      });
      // dish and signal
      line(c, '#8a94b0', 0.018, -0.17, -0.21, -0.22, -0.25, -0.28, -0.27);
      put(c, -0.31, -0.27, 0.75, 1, () => {
        dot(c, 0, 0, 0.044, 0.105, '#c8d4ec');
        dot(c, -0.012, 0, 0.034, 0.09, '#ffffff');
        line(c, '#8a94b0', 0.009, -0.01, 0, -0.05, 0, -0.085, 0);
        dot(c, -0.09, 0, 0.015, 0.015, '#ff5a5a');
      });
      [0.07, 0.12].forEach((r, i) => {
        c.strokeStyle = `rgba(138,232,255,${0.9 - i * 0.35})`;
        c.lineWidth = 0.011;
        c.beginPath();
        c.arc(-0.38, -0.33, r, 2.6, 3.9);
        c.stroke();
      });
    };
    A.moconst = (c, sp) => {
      const S = noble(c, { ...sp, art: 0, kind: 'koi', veil: 0.9, fat: 1.25 });
      inBody(c, S, () => {
        for (let i = 0; i < 40; i++) dot(c, ...off(at(S, 0.2 + ((i * 37) % 78) / 100), -0.9 + ((i * 61) % 180) / 100), 0.003 + (i % 3) * 0.0015, 0.003 + (i % 3) * 0.0015, 'rgba(255,255,255,.8)');
      });
      strip(c, S, -1, 1);
      c.strokeStyle = '#8ad0ff';
      c.lineWidth = 0.009;
      c.stroke();
      // the Plough, swimming along its flank: four stars of the bowl, three of the handle
      const D = [[0.27, 0.6], [0.29, -0.4], [0.45, -0.5], [0.48, 0.3], [0.61, 0.5], [0.74, 0.35], [0.9, -0.2]].map(([t, k]) => off(at(S, t), k));
      c.strokeStyle = 'rgba(200,236,255,.95)';
      c.lineWidth = 0.007;
      c.beginPath();
      [0, 1, 2, 3, 0].forEach((i, n) => (n ? c.lineTo(...D[i]) : c.moveTo(...D[i])));
      c.moveTo(...D[3]);
      [4, 5, 6].forEach(i => c.lineTo(...D[i]));
      c.stroke();
      D.forEach(([x, y], i) => {
        lamp(c, x, y, 0.06, '#8ae0ff');
        star4(c, x, y, i === 6 ? 0.045 : 0.036, '#ffffff');
        dot(c, x, y, 0.009, 0.009, '#fff6c8');
      });
    };
    A.momanta = (c, sp) => {
      PAINT.ray(c, { ...sp, art: 0, kind: 'manta' });
      // two spiral arms of stars across the wings
      lamp(c, -0.02, 0, 0.3, '#ff7ad8');
      lamp(c, 0.1, -0.24, 0.13, '#5ad8ff');
      lamp(c, 0.1, 0.24, 0.13, '#5ad8ff');
      [0, Math.PI].forEach(q => {
        for (let i = 0; i < 60; i++) {
          const a = q + 0.3 + i * 0.062;
          const r = 0.02 + i * 0.0045;
          const x = -0.02 + Math.cos(a) * r * 0.62;
          const y = Math.sin(a) * r * 1.05;
          dot(c, x + ((i * 7) % 5) * 0.004, y + ((i * 11) % 5) * 0.004, 0.0035 + ((i * 3) % 4) * 0.002, 0.0035 + ((i * 3) % 4) * 0.002, ['#ffffff', '#ffd8f4', '#a8f0ff', '#ffe9a0'][i % 4]);
        }
      });
      dot(c, -0.02, 0, 0.034, 0.03, '#fffbe0');
      if (!flat()) star4(c, -0.02, 0, 0.09, '#ffffff');
    };
    return A;
  };

  // ---------------------------------------------------------------- fish
  const f = (id, m, r, n, w, sp, more) => ({ id, ...(m ? { m } : {}), r, n, w, ...more, sp: { art: id, ...sp } });
  const L = (id, m, n, w, pool, c, sp) => f(id, m, 5, n, w, { sz: 1.4, ...sp }, { pool, c });
  const fish = [
    // the lake
    f('mograyling', '', 2, ['Arctic Grayling', 'Cá Hồi Vây Cờ'], [0.3, 2.5], { top: '#4a5478', body: '#aab4cc', belly: '#f4f0ea', fin: '#c87a6a', tip: '#e8c0a8' }),
    f('mococoa', '', 3, ['Hot Cocoa Fish', 'Cá Ca Cao Nóng'], [0.4, 2.5], { top: '#b8283a', body: '#e8404f', belly: '#ff9a8a', fin: '#ffb84a', tip: '#fff0c8', nobelly: 1 }),
    f('moglobe', '', 4, ['Snow Globe Fish', 'Cá Quả Cầu Tuyết'], [2, 12], { top: '#4a78d0', body: '#a8dcff', belly: '#ffffff', fin: '#5a9af0', tip: '#e8f8ff' }),
    L('moswan', '', ['Swan Queen', 'Nữ Hoàng Thiên Nga'], [12, 40], 18, { ph: ['dusk'], or: { wx: ['wind', 'meteor'] } }, { top: '#b4c0ea', body: '#f6f8ff', belly: '#ffffff', fin: '#8aa4f0', tip: '#dce8ff', scales: '#7a8ed8', aura: '#b8c8ff' }),
    // Coral Bay
    f('momandarin', 'sea', 2, ['Mandarinfish', 'Cá Trạng Nguyên'], [0.02, 0.1], { top: '#0f3ab8', body: '#1f7af0', belly: '#5ad8e8', fin: '#ff8a2a', tip: '#5ad0ff' }),
    f('moseahorse', 'sea', 3, ['Yellow Seahorse', 'Cá Ngựa Vàng'], [0.01, 0.05], { top: '#e07a1a', body: '#ffc03a', belly: '#fff2b0', fin: '#e8963a', tip: '#ffe8a8' }),
    f('monautilus', 'sea', 4, ['Chambered Nautilus', 'Ốc Anh Vũ'], [0.5, 1.5], { top: '#a8381f', body: '#d8643a', belly: '#fff0d8', fin: '#d88a7a', tip: '#ffe0d0' }),
    L('moisle', 'sea', ['Living Island Turtle', 'Rùa Đảo Ngàn Năm'], [2000, 8000], 22, { ph: ['dawn'], or: { wx: ['clear', 'rainbow'] } }, { top: '#2a6a5a', body: '#6ab888', belly: '#f0f4b8', fin: '#3a8a6a', sz: 1.7, aura: '#a8f0c8' }),
    // Ha Long
    f('mochamuc', 'halong', 2, ['Squid Cake Fish', 'Cá Chả Mực'], [0.2, 1.2], { top: '#c87a24', body: '#f0b04a', belly: '#ffe0a0', fin: '#ff9a8a', tip: '#ffe0d4', nobelly: 1 }),
    f('momantis', 'halong', 3, ['Peacock Mantis Shrimp', 'Bề Bề Bảy Màu'], [0.03, 0.2], { top: '#0f6a4a', body: '#2ab87a', belly: '#d8f0a0', fin: '#ff6a4a' }),
    f('mojunk', 'halong', 4, ['Junk Sail Fish', 'Cá Thuyền Buồm Nâu'], [8, 45], { top: '#6a3a1e', body: '#b87440', belly: '#f0c890', fin: '#c8502a', tip: '#ffb87a' }),
    L('morooster', 'halong', ['Trong Mai Sea Rooster', 'Thần Kê Hòn Trống Mái'], [40, 140], 20, { ph: ['dawn', 'day'], wx: ['clear', 'rainbow', 'wind'] }, { top: '#0a5a6a', body: '#1fa89a', belly: '#c8f4d0', fin: '#ff8a1a', scales: '#0a4a5a', aura: '#ffc86a' }),
    // the Mekong
    f('modurian', 'mekong', 2, ['Durian Fish', 'Cá Sầu Riêng'], [0.8, 5], { top: '#6a8a1f', body: '#9ab83a', belly: '#ffe89a', fin: '#5aa83a', tip: '#d8f08a', nobelly: 1, iris: '#8a5a1a' }),
    f('moprawn', 'mekong', 3, ['Giant River Prawn', 'Tôm Càng Xanh'], [0.1, 0.5], { top: '#1f4a90', body: '#6aa8c8', belly: '#dcf0e4', fin: '#2a62d8' }),
    f('momarket', 'mekong', 4, ['Floating Market Fish', 'Cá Chợ Nổi'], [5, 28], { top: '#8a4c24', body: '#c8824a', belly: '#f0c890', fin: '#3aa88a', tip: '#c8fff0', nobelly: 1 }),
    L('mootter', 'mekong', ['Otter General', 'Rái Cá Tướng Quân'], [15, 60], 18, { ph: ['dawn', 'dusk'], or: { wx: ['firefly', 'meteor'] } }, { top: '#5a3420', body: '#a06a40', belly: '#ffe8c4', fin: '#c89a6a', aura: '#ffc86a' }),
    // Phu Quoc
    f('mostar', 'phuquoc', 2, ['Horned Sea Star', 'Sao Biển Rạch Vẹm'], [0.1, 0.8], { top: '#c8401f', body: '#f58a4a', belly: '#ffe8c0', fin: '#ff9a5a' }),
    f('moridge', 'phuquoc', 3, ['Ridgeback Puppy Fish', 'Cá Chó Xoáy Phú Quốc'], [2, 12], { top: '#8a4a1f', body: '#d89048', belly: '#ffe8c4', fin: '#1f9ac8', tip: '#c8f4ff', nobelly: 1 }),
    f('mohawksbill', 'phuquoc', 4, ['Hawksbill Turtle', 'Đồi Mồi'], [30, 80], { top: '#4a2c1c', body: '#e8c888', belly: '#fff0c4', fin: '#8a5a34', plate: '#5a3420' }),
    L('momermaid', 'phuquoc', ['Pearl Island Mermaid', 'Tiên Cá Đảo Ngọc'], [40, 90], 22, { ph: ['dusk'], or: { wx: ['clear', 'rainbow', 'meteor'] } }, { top: '#0f8a9a', body: '#3ad8d0', belly: '#d8fff4', fin: '#ff8ac0', tip: '#ffe0f4', scales: '#0a7a90', hair: '#ff7a5a', hair2: '#ffc88a', aura: '#8af0e8' }),
    // Hoi An
    f('mocaolau', 'hoian', 2, ['Cao Lau Noodle Fish', 'Cá Cao Lầu'], [0.3, 1.8], { top: '#b8c8e8', body: '#f0f4ff', belly: '#ffffff', fin: '#3a6ad8', tip: '#d0e0ff', nobelly: 1 }),
    f('mobasket', 'hoian', 3, ['Basket Boat Fish', 'Cá Thúng Chai'], [1, 8], { top: '#8a5424', body: '#d8a45a', belly: '#ffe4b4', fin: '#2ab0a0', tip: '#c8fff0', nobelly: 1 }),
    f('mogom', 'hoian', 4, ['Shipwreck Porcelain Fish', 'Cá Gốm Cù Lao Chàm'], [3, 16], { top: '#c8d8f4', body: '#fbfdff', belly: '#ffffff', fin: '#2a5ad0', tip: '#dce8ff' }),
    L('moswift', 'hoian', ['Swiftlet Queen', 'Yến Chúa Cù Lao Chàm'], [6, 24], 20, { ph: ['dawn', 'day'], wx: ['clear', 'wind', 'rainbow'] }, { top: '#2e2c48', body: '#6a6a8e', belly: '#e8e2dc', fin: '#8a90c0', tip: '#ffc86a', aura: '#ffe0a8' }),
    // the Amazon
    f('moleporin', 'amazon', 2, ['Banded Leporinus', 'Cá Leporinus Vằn'], [0.1, 0.8], { top: '#e0a01a', body: '#ffd83a', belly: '#fff0a0', fin: '#e8c86a', tip: '#fff4c8' }),
    f('mocapy', 'amazon', 3, ['Capybara Fish', 'Cá Capybara'], [5, 40], { top: '#7a4a28', body: '#c08450', belly: '#e8b888', fin: '#5ab88a', tip: '#d8fff0', nobelly: 1 }),
    f('momorpho', 'amazon', 4, ['Blue Morpho Fish', 'Cá Bướm Morpho'], [0.5, 4], { top: '#0c1030', body: '#2a3a8a', belly: '#8ab8ff', fin: '#1f8aff', aura: '#6ac8ff' }),
    L('mojaguar', 'amazon', ['Jaguar of the Flooded Forest', 'Báo Thần Rừng Ngập'], [90, 260], 20, { ph: ['night'], or: { wx: ['firefly', 'wind'] } }, { top: '#c8741a', body: '#ffb83a', belly: '#fff0c8', fin: '#2ab05a', spots: '#3a1a10', eye: '#7aff8a', aura: '#8af0a0' }),
    // Mount Fuji
    f('motaiyaki', 'fuji', 2, ['Taiyaki Fish', 'Cá Taiyaki'], [0.15, 1], { top: '#c87a2a', body: '#ffcc72', belly: '#ffe8b0', fin: '#e89a3a' }),
    f('modango', 'fuji', 3, ['Hanami Dango Fish', 'Cá Dango Ba Màu'], [0.3, 2], { top: '#e0688a', body: '#ffa8c0', belly: '#ffffff', fin: '#6ab84a', tip: '#e0ffc0' }),
    f('mokoinobori', 'fuji', 4, ['Koinobori Streamer', 'Cá Cờ Koinobori'], [2, 14], { top: '#1f3a9a', body: '#3a6ae0', belly: '#c8e4ff', fin: '#ff5a4a', tip: '#ffd23a' }),
    L('mokitsune', 'fuji', ['Nine-Tailed Kitsune', 'Cáo Chín Đuôi Kitsune'], [9, 45], 20, { ph: ['night', 'dusk'], or: { wx: ['rainbow'] } }, { top: '#e8c4c0', body: '#fffaf6', belly: '#ffffff', fin: '#ff9a6a', tip: '#e8343a', aura: '#8ac8ff' }),
    // the Flower Wharf
    f('mopiggy', 'xuan', 2, ['Piggy Bank Fish', 'Cá Heo Đất'], [0.5, 3], { top: '#c81f34', body: '#ff5a5a', belly: '#ffb0a0', fin: '#ffc83a', tip: '#fff0a8', nobelly: 1 }),
    f('moscroll', 'xuan', 3, ['Spring Scroll Fish', 'Cá Câu Đối Đỏ'], [0.3, 2], { top: '#a80f22', body: '#e0283a', belly: '#ff8a6a', fin: '#ff9a2a', tip: '#ffe08a' }),
    f('mopuppet', 'xuan', 4, ['Water Puppet Carp', 'Cá Chép Rối Nước'], [2, 12], { top: '#8a0f1e', body: '#d8202a', belly: '#ffd23a', fin: '#1f9a5a' }),
    L('mogoat', 'xuan', ['Golden Spring Goat', 'Dê Vàng Khai Xuân'], [30, 100], 20, { ph: ['dusk'], or: { wx: ['rainbow', 'wind', 'firefly'] } }, { top: '#f09a1a', body: '#ffd86a', belly: '#fffbe4', fin: '#ff6a3a', tip: '#ffe48a', scales: '#c8641a', aura: '#ffd23a' }),
    // the Nile
    f('mopyramid', 'nile', 2, ['Pyramid Fish', 'Cá Kim Tự Tháp'], [1, 7], { top: '#a8701f', body: '#f4c25a', belly: '#fff0c0', fin: '#2ab0a8', tip: '#c8fff4' }),
    f('mohippo', 'nile', 3, ['Blue Hippo Fish', 'Cá Hà Mã Men Lam'], [10, 60], { top: '#1f8aa8', body: '#4ad0d8', belly: '#c8fff8', fin: '#ff9ac0', tip: '#ffe8f4', nobelly: 1 }),
    f('mocobra', 'nile', 4, ['Royal Cobra Eel', 'Cá Chình Hổ Mang'], [3, 18], { top: '#d8982a', body: '#ffd46a', belly: '#fffae0', fin: '#5a8ae8', tip: '#d0ecff' }),
    L('moanubis', 'nile', ['Anubis, Guardian of the Nile', 'Thần Anubis Sông Nin'], [70, 220], 20, { wx: ['meteor', 'fog', 'storm', 'rain'] }, { top: '#0c0f22', body: '#262c50', belly: '#5a6498', fin: '#1f5ac0', eye: '#ffa01a', aura: '#ffc84a' }),
    // Loch Ness
    f('moscone', 'ness', 2, ['Strawberry Scone Fish', 'Cá Bánh Scone Dâu'], [0.2, 1.2], { top: '#c88a3a', body: '#ffd48a', belly: '#fff0c8', fin: '#f05a6a', tip: '#ffd8d8', nobelly: 1 }),
    f('mopuffin', 'ness', 3, ['Puffin Fish', 'Cá Hải Âu Cổ Rụt'], [0.4, 3], { top: '#0e1220', body: '#2f3850', belly: '#ffffff', fin: '#4a5674', tip: '#c8d4ec', nobelly: 1 }),
    f('morune', 'ness', 4, ['Runestone Fish', 'Cá Đá Cổ Ngữ'], [15, 70], { top: '#4a5466', body: '#8a96a8', belly: '#ccd4dc', fin: '#4a7a6a', tip: '#a8e8d0', rune: '#6affd8' }),
    L('mocatsith', 'ness', ['Cat Sith, the Fairy Cat', 'Mèo Tiên Cat Sith'], [15, 60], 19, { ph: ['dusk'], or: { wx: ['snow', 'wind'] } }, { top: '#121024', body: '#2c2850', belly: '#4a4680', fin: '#3ad0a0', tip: '#d0a8ff', scales: '#5af0c0', eye: '#8aff7a', aura: '#9a8aff' }),
    // the Milky Way
    f('mosat', 'ngan', 2, ['Satellite Fish', 'Cá Vệ Tinh'], [1, 9], { top: '#d8921a', body: '#ffd05a', belly: '#fff4c8', fin: '#5ab8ff', tip: '#e0f8ff' }),
    f('moconst', 'ngan', 3, ['Big Dipper Fish', 'Cá Bắc Đẩu'], [0.7, 7], { top: '#141a5a', body: '#2f49b8', belly: '#6a9af0', fin: '#5a7af0', tip: '#c8f0ff', eye: '#ffe9a0', aura: '#7aa8ff' }),
    f('momanta', 'ngan', 4, ['Spiral Galaxy Manta', 'Cá Đuối Thiên Hà'], [20, 120], { top: '#1c0f52', body: '#6a2ac0', belly: '#ff9ae0', fin: '#ff8ae8', eye: '#ffe9a0', aura: '#c87aff' }),
    L('mokun', 'ngan', ['Kun Peng, the Star Whale', 'Côn Bằng Tinh Hà'], [500, 3000], 22, { ph: ['day'], or: { wx: ['meteor', 'aurora'] } }, { top: '#140f4a', body: '#3a34a8', belly: '#8ab0ff', fin: '#5a3ae0', sz: 1.7, aura: '#8a9aff' }),
  ];

  const text = {
    en: {
      'perk.moswan': 'Glides over the lake at dusk, on windy days or under falling stars',
      'perk.moisle': 'Wakes in Coral Bay at dawn, on clear days or under a rainbow',
      'perk.morooster': 'Crows over Ha Long at dawn and by day when the weather is fair',
      'perk.mootter': 'Patrols the Mekong at dawn and dusk, or among fireflies and falling stars',
      'perk.momermaid': 'Sings off Phu Quoc at dusk, under clear skies, rainbows or falling stars',
      'perk.moswift': 'Flies in from the Cham Islands at dawn and by day when the weather is fair',
      'perk.mojaguar': 'Prowls the Amazon at night, among fireflies or in the wind',
      'perk.mokitsune': 'Walks the Fuji lake at dusk and at night, or under a rainbow',
      'perk.mogoat': 'Comes to the Flower Wharf at dusk, in the wind, or with rainbows and fireflies',
      'perk.moanubis': 'Guards the Nile in mist, rain and storms, or under falling stars',
      'perk.mocatsith': 'Slips along Loch Ness at dusk, in snow or in the wind',
      'perk.mokun': 'Crosses the Milky Way by day, under falling stars or northern lights',
    },
    vi: {
      'perk.moswan': 'Lướt trên hồ lúc hoàng hôn, khi gió lộng hoặc có mưa sao băng',
      'perk.moisle': 'Thức giấc ở Vịnh San Hô lúc bình minh, khi trời quang hoặc có cầu vồng',
      'perk.morooster': 'Cất tiếng gáy ở Hạ Long lúc bình minh và ban ngày khi trời đẹp',
      'perk.mootter': 'Tuần tra miền Tây lúc bình minh, hoàng hôn, hoặc khi có đom đóm, sao băng',
      'perk.momermaid': 'Cất tiếng hát ở Phú Quốc lúc hoàng hôn, khi trời quang, có cầu vồng hoặc sao băng',
      'perk.moswift': 'Bay về từ Cù Lao Chàm lúc bình minh và ban ngày khi trời đẹp',
      'perk.mojaguar': 'Rình mồi trên sông Amazon về đêm, khi có đom đóm hoặc gió lộng',
      'perk.mokitsune': 'Dạo quanh hồ Phú Sĩ lúc hoàng hôn, ban đêm hoặc khi có cầu vồng',
      'perk.mogoat': 'Ghé Bến Hoa Xuân lúc hoàng hôn, khi gió lộng, có cầu vồng hoặc đom đóm',
      'perk.moanubis': 'Canh giữ sông Nin khi sương mù, mưa, giông hoặc có sao băng',
      'perk.mocatsith': 'Lẻn qua hồ Loch Ness lúc hoàng hôn, khi tuyết rơi hoặc gió lộng',
      'perk.mokun': 'Bay ngang Sông Ngân Hà vào ban ngày, khi có sao băng hoặc cực quang',
    },
  };

  const swim = {
    moswan: ['body', 0.03, 0.5, 0.8], moisle: ['bob', 0.018], morooster: ['body', 0.03, 0.55, 0.8], mootter: ['body', 0.04, 0.4, 1], momermaid: ['body', 0.045, 0.42, 1], moswift: ['body', 0.035, 0.45, 0.9],
    mojaguar: ['body', 0.04, 0.42, 1], mokitsune: ['body', 0.045, 0.42, 1], mogoat: ['body', 0.04, 0.42, 1], moanubis: ['body', 0.036, 0.45, 1], mocatsith: ['body', 0.04, 0.42, 1], mokun: ['body', 0.04, 0.45, 0.9],
    momanta: ['ray', 0.04, 0.6, 1], moprawn: ['body', 0.02, 0.45, 0.8], mopuppet: ['body', 0.03, 0.45, 1],
  };
  ['mococoa', 'moglobe', 'moseahorse', 'monautilus', 'mochamuc', 'modurian', 'momarket', 'mostar', 'moridge', 'mohawksbill', 'mocaolau', 'mobasket', 'mocapy', 'modango', 'mopiggy', 'moscroll', 'mopyramid', 'mohippo', 'moscone', 'mopuffin', 'mosat'].forEach(k => (swim[k] = ['bob', 0.03]));

  W.add({ fish, text, art, swim });
})(typeof window !== 'undefined' ? window : globalThis);

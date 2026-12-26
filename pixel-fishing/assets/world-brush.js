// Pixel Fishing: shared brushes for the map packs written after Fairy Cove (world-isles.js, world-peaks.js, world-rare.js).
// PFWorlds.brush.scene = colours of the hour for scenery; PFWorlds.brush.make(kit) = tools for beasts, on top of beasts.js.
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  const TAU = Math.PI * 2;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => `#${a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
  const mix = (a, b, t) => {
    const B = rgb(b);
    return hex(rgb(a).map((v, i) => v + (B[i] - v) * t));
  };
  // stays a hex colour (the toolkit's own shade returns rgb(), which cannot be shaded twice)
  const shade = (q, f) => (f < 1 ? mix(q, '#0c1030', 1 - f) : mix(q, '#ffffff', Math.min(1, (f - 1) * 1.6)));
  const AMB = {
    day: c => c,
    dawn: c => mix(c, '#ffb0a0', 0.26),
    dusk: c => mix(mix(c, '#3a1440', 0.26), '#e0605a', 0.24),
    night: c => mix(mix(c, '#040a24', 0.52), '#2c4490', 0.26),
  };
  const poly = (c, col, ...p) => {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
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

  // body outlines, snout to tail: [t, share of the greatest half-height]
  const PRO = {
    oval: [[0, 0.1], [0.06, 0.42], [0.2, 0.86], [0.4, 1], [0.62, 0.8], [0.84, 0.34], [0.94, 0.2], [1, 0.2]],
    long: [[0, 0.14], [0.08, 0.55], [0.22, 0.9], [0.42, 1], [0.66, 0.78], [0.88, 0.38], [1, 0.3]],
    disc: [[0, 0.07], [0.09, 0.3], [0.25, 0.8], [0.45, 1], [0.66, 0.9], [0.85, 0.34], [0.93, 0.15], [1, 0.15]],
    blunt: [[0, 0.34], [0.06, 0.68], [0.2, 0.95], [0.4, 1], [0.66, 0.74], [0.88, 0.34], [1, 0.27]],
    eel: [[0, 0.3], [0.06, 0.8], [0.18, 1], [0.6, 0.88], [0.9, 0.5], [1, 0.1]],
    tuna: [[0, 0.08], [0.1, 0.55], [0.26, 0.92], [0.42, 1], [0.66, 0.7], [0.9, 0.16], [1, 0.1]],
    cat: [[0, 0.4], [0.05, 0.78], [0.18, 1], [0.36, 0.95], [0.65, 0.66], [0.9, 0.36], [1, 0.3]],
  };

  const make = kit => {
    const { star4, rgba, at, off, strip, spine, prof, flesh, shine, scales, fan, veil, ridge, dot, lamp, line, sparks, through, face, PAINT, flat } = kit;
    const star = (c, x, y, r, col, turn = 0) => {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 10; i++) c.lineTo(x + Math.cos(turn - TAU / 4 + (i * TAU) / 10) * r * (i % 2 ? 0.48 : 1), y + Math.sin(turn - TAU / 4 + (i * TAU) / 10) * r * (i % 2 ? 0.48 : 1));
      c.closePath();
      c.fill();
    };
    const gem = (c, x, y, r, col) => {
      dot(c, x, y, r, r, col);
      dot(c, x - r * 0.3, y - r * 0.35, r * 0.4, r * 0.35, 'rgba(255,255,255,.85)');
    };
    const bloom = (c, x, y, r, col, mid = '#ffb83a', n = 5) => {
      for (let k = 0; k < n; k++) dot(c, x + Math.cos((k / n) * TAU - 1.57) * r * 0.6, y + Math.sin((k / n) * TAU - 1.57) * r * 0.6, r * 0.5, r * 0.5, col);
      dot(c, x, y, r * 0.34, r * 0.34, mid);
    };
    const leaf = (c, x, y, a, l, w, col, tip) => put(c, x, y, a, 1, () => {
      blob(c, grad(c, 0, 0, l, 0, col, tip), 0, 0, l * 0.35, -w, l * 0.8, -w * 0.7, l, 0, l * 0.8, w * 0.7, l * 0.35, w);
      line(c, 'rgba(255,255,255,.4)', 0.006, l * 0.08, 0, l * 0.5, 0, l * 0.92, 0);
    });
    const heartTail = (c, x, y, s, col, tip) => [-0.5, 0.5].forEach(d => put(c, x, y, d, s, () => blob(c, grad(c, 0, 0, 0.24, 0, col, tip), 0, 0, 0.09, -0.09, 0.22, -0.07, 0.24, 0.02, 0.12, 0.075)));
    const sideFin = (c, x, y, col, tip, s = 1) => put(c, x, y, 0.5, s, () => blob(c, grad(c, 0, 0, 0.12, 0, col, tip), 0, -0.02, 0.06, -0.045, 0.12, -0.01, 0.07, 0.045, 0, 0.025));
    const paddle = (c, x, y, a, l, w, col, tip) => put(c, x, y, a, 1, () => blob(c, grad(c, 0, 0, l, 0, col, tip), 0, -w * 0.4, l * 0.5, -w * 0.62, l, -w * 0.1, l * 0.75, w * 0.42, 0, w * 0.4));
    // the round toon with its own clothes: under(c) behind, skin(c) clipped to the body, over(c) on top
    const toon = (sp0, { under, skin, over, kind = 'happy', at: [fx, fy] = [-0.111, 0.02], s = 1 }) => (c, sp) => {
      if (under) under(c, sp);
      PAINT.puff(c, { ...sp, ...sp0, face: 'none', wear: 'own' });
      const [rx, ry] = sp0.shape === 'long' ? [0.38, 0.19] : sp0.shape === 'square' ? [0.27, 0.26] : [0.3, 0.265];
      if (skin) within(c, () => {
        c.beginPath();
        if (sp0.shape) c.roundRect(-rx, -ry, rx * 2, ry * 2, sp0.shape === 'long' ? ry : 0.07);
        else c.ellipse(0, 0, rx, ry, 0, 0, TAU);
      }, () => skin(c, sp));
      if (kind !== 'none') face(c, kind, fx, fy, s, sp.iris);
      if (over) over(c, sp);
    };
    const tail = (c, e, kind, l, h, col, tip) => {
      const g = grad(c, e.x, 0, e.x + l, 0, col, tip);
      const w = Math.max(e.w, 0.014);
      const A = Math.atan2(e.ty, e.tx);
      put(c, e.x, e.y, A, 1, () => {
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-0.02, -w);
        if (kind === 'round') c.bezierCurveTo(l * 0.4, -h, l, -h * 0.9, l, 0), c.bezierCurveTo(l, h * 0.9, l * 0.4, h, -0.02, w);
        else if (kind === 'cut') c.quadraticCurveTo(l * 0.4, -h * 0.75, l, -h), c.quadraticCurveTo(l * 0.9, 0, l, h), c.quadraticCurveTo(l * 0.4, h * 0.75, -0.02, w);
        else {
          const k = kind === 'lune' ? 0.24 : 0.46;
          c.quadraticCurveTo(l * 0.4, -h * 0.55, l, -h);
          c.quadraticCurveTo(l * (k + 0.16), -h * 0.36, l * k, 0);
          c.quadraticCurveTo(l * (k + 0.16), h * 0.36, l, h);
          c.quadraticCurveTo(l * 0.4, h * 0.55, -0.02, w);
        }
        c.closePath();
        c.fillStyle = grad(c, 0, 0, l, 0, col, tip);
        c.fill();
        c.save();
        c.clip();
        for (let i = -4; i <= 4; i++) line(c, 'rgba(255,255,255,.28)', 0.005, 0, (w * i) / 5, l * 0.5, (h * i) / 7, l, (h * i) / 4);
        c.restore();
      });
    };
    // a fish as an angler knows it. D: p outline, x [from, to], h half-height, arc, tail [kind, length, half-height],
    // dor/anal [[t0, t1, height, lean, rays, colour, tip]], pel [t, length], pec [t, k, length], eye [t, k, r, iris],
    // sc scales, mouth [length, drop], marks(M), over(c, M). M = { c, S, T(t, k), bar(t, w, col, k0, k1), run(col, w, k, t0, t1) }
    const real = (c, sp, D) => {
      const [x0, x1] = D.x || [-0.42, 0.28];
      const P = typeof D.p === 'string' ? PRO[D.p] : D.p;
      const S = spine(t => [x0 + (x1 - x0) * t, (D.arc || 0) * Math.sin(t * Math.PI) * -1 + (D.wave ? D.wave * Math.sin(t * TAU * 1.05 + 0.5) : 0), D.h * prof(P, t)], 110);
      const T = (t, k) => off(at(S, t), k);
      const e = S[S.length - 1];
      if (D.under) D.under(c, T);
      if (D.tail) tail(c, e, D.tail[0], D.tail[1], D.tail[2], D.tail[3] || sp.fin, D.tail[4] || sp.tip);
      const fins = (L, side) => (L || []).forEach(([a, b, h, lean = 0.5, rays = 9, col = sp.fin, tip = sp.tip, sharp = 0]) => ridge(c, S, a, b, u => h * (sharp ? Math.max(0, 1 - u * sharp) * Math.min(1, u * 12 + 0.25) : Math.min(1, u * 5 + 0.25) * (1 - Math.max(0, u - 0.55) * 1.5)), col, { side, rays, lean, tip, cut: 0.1, ta: 0.95 }));
      fins(D.dor, 1);
      fins(D.anal, -1);
      if (D.pel) [0.03, 0].forEach((d, i) => fan(c, ...T(D.pel[0] + d, -0.85), 1.35, 0.55, D.pel[1], i ? D.pel[2] || sp.fin : shade(D.pel[2] || sp.fin, 0.75), { n: 5, tip: D.pel[3] || sp.tip, ta: 0.95 }));
      flesh(c, S, sp);
      const M = {
        c, S, T,
        bar: (t, w, col, k0 = 1, k1 = -1) => {
          strip(c, S, k0, k1, Math.max(0, t - w), Math.min(1, t + w));
          c.fillStyle = col;
          c.fill();
        },
        run: (col, w, k, t0 = 0.1, t1 = 0.98) => {
          c.strokeStyle = col;
          c.lineWidth = w;
          c.beginPath();
          for (let i = 0; i <= 30; i++) c.lineTo(...T(t0 + ((t1 - t0) * i) / 30, typeof k === 'function' ? k(i / 30) : k));
          c.stroke();
        },
      };
      if (D.marks) within(c, () => strip(c, S, -1, 1), () => D.marks(M));
      if (D.sc !== 0) scales(c, S, D.sc || sp.top, { t0: 0.24, t1: 0.97, rows: D.rows || 8, a: D.sa || 0.28, lit: 0.5 });
      shine(c, S, 0.34, 0.08, 0.86);
      // gill cover, mouth, eye
      if (D.gill !== 0) line(c, rgba(shade(sp.top, 0.6), 0.55), 0.009, ...T(D.gill || 0.235, 0.62), T((D.gill || 0.235) + 0.03, 0)[0], T(0.2, 0)[1], ...T((D.gill || 0.235) - 0.01, -0.68));
      const m = D.mouth || [0.05, 0.01];
      line(c, rgba(shade(sp.top, 0.45), 0.9), 0.009, S[0].x + 0.004, S[0].y + 0.012, S[0].x + m[0] * 0.5, S[0].y + 0.018 + m[1] * 0.4, S[0].x + m[0], S[0].y + 0.014 + m[1]);
      const [et, ek, er, iris] = D.eye || [0.12, 0.28, 0.024];
      const [ex, ey] = T(et, ek);
      dot(c, ex, ey, er * 1.24, er * 1.24, rgba('#0c1020', 0.55));
      dot(c, ex, ey, er, er, iris || sp.iris || '#ffd86a');
      dot(c, ex, ey, er * 0.6, er * 0.62, '#10122a');
      dot(c, ex - er * 0.3, ey - er * 0.34, er * 0.28, er * 0.28, '#ffffff');
      if (D.pec) fan(c, ...T(D.pec[0], D.pec[1]), 0.85, 0.05, D.pec[2], D.pec[3] || sp.fin, { n: 6, tip: D.pec[4] || sp.tip, ta: 0.8, root: 0.026 });
      if (D.over) D.over(c, M);
      return S;
    };
    // a chibi head, r = its radius (mermaids and fairies)
    const girl = (c, x, y, r, o) => put(c, x, y, 0, r, () => {
      const skin = o.skin || '#ffdcc6';
      dot(c, 0.16, -0.16, 1.24, 1.2, o.hair);
      dot(c, -0.08, 0.06, 1, 0.94, rad(c, -0.3, -0.2, 1.4, shade(skin, 1.25), skin, shade(skin, 0.92)));
      [-0.56, 0.32].forEach((ex, i) => {
        dot(c, ex, 0.12, 0.2, 0.28, '#2a1430');
        dot(c, ex, 0.2, 0.15, 0.17, o.eye || '#4ab8e8');
        dot(c, ex - 0.06, 0.02, 0.085, 0.1, '#ffffff');
        line(c, '#2a1430', 0.07, ex - 0.22, 0.02, ex, -0.27, ex + 0.24, -0.04);
        dot(c, ex + (i ? 0.22 : -0.16), 0.5, 0.17, 0.1, 'rgba(255,100,130,.45)');
      });
      line(c, '#b8304a', 0.075, -0.26, 0.52, -0.12, 0.68, 0.02, 0.52);
      blob(c, grad(c, -1, -1.3, 0.8, 0, shade(o.hair, 1.28), o.hair), -1.12, 0.1, -1.08, -0.72, -0.4, -1.36, 0.5, -1.32, 1.24, -0.62, 1.3, 0.34, 1.0, 0.1, 0.78, -0.36, 0.2, -0.62, -0.36, -0.28, -0.86, -0.4);
      line(c, 'rgba(255,255,255,.45)', 0.12, -0.72, -0.82, -0.1, -1.16, 0.62, -0.92);
    });
    // a mermaid: o.tail spine, o.fluke, o.head [x, y, r], o.body [x, y, w, h], o.arm / o.arm2, o.locks, o.top(c, x, y, w)
    const mermaid = (c, sp, o) => {
      const S = through(o.tail, 100);
      const e = S[S.length - 1];
      const [hx, hy, hr] = o.head;
      (o.locks || []).forEach(([a, l, ph], i) => veil(c, hx + 0.04, hy - 0.02 + i * 0.02, a, l, 0.075, i % 2 ? sp.hair : shade(sp.hair, 0.82), { ph, tip: sp.hair2, a: 1, end: 0.7, lines: 3, amp: 0.09 }));
      const A = Math.atan2(e.ty, e.tx);
      [-0.62, 0.62].forEach(d => put(c, e.x, e.y, A + d, 1, () => {
        const l = o.fluke;
        blob(c, grad(c, 0, 0, l, 0, sp.fin, sp.tip), -0.02, 0, l * 0.4, -l * 0.3, l * 0.9, -l * 0.24, l, l * 0.06, l * 0.62, l * 0.2, l * 0.2, l * 0.12);
        [-0.12, 0.02].forEach(k => line(c, 'rgba(255,255,255,.5)', 0.006, 0.02, 0, l * 0.4, l * k, l * 0.85, l * k * 0.9));
      }));
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.06, t1: 0.96, rows: 6, a: 0.45, lit: 0.8, fill: sp.tip });
      shine(c, S, 0.5, 0.06, 0.9);
      const [bx, by, bw, bh] = o.body;
      const skin = sp.skin || '#ffdcc6';
      line(c, shade(skin, 0.9), 0.034, bx + bw * 0.7, by - bh * 0.45, ...o.arm2);
      blob(c, grad(c, bx - bw, by, bx + bw, by, shade(skin, 1.2), skin, shade(skin, 0.9)), bx - bw * 0.8, by - bh, bx + bw * 0.8, by - bh, bx + bw * 0.86, by, bx + bw * 1.1, by + bh, bx - bw * 0.9, by + bh, bx - bw * 0.86, by);
      o.top(c, bx, by, bw, bh);
      girl(c, hx, hy, hr, { hair: sp.hair, eye: sp.iris, skin });
      line(c, skin, 0.036, bx - bw * 0.7, by - bh * 0.5, ...o.arm);
      return S;
    };
    // snakes in this game are gentle: a round head, big eyes, a smile; no fangs, no forked tongue, no hard scales
    const snakeHead = (c, x, y, r, q, { kind = 'smile', spots = '', iris } = {}) => {
      dot(c, x, y, r * 1.12, r, shade(q.top, 0.92));
      dot(c, x - r * 0.02, y - r * 0.02, r * 1.05, r * 0.93, rad(c, x - r * 0.35, y - r * 0.4, r * 1.7, shade(q.body, 1.3), q.body, q.top));
      dot(c, x - r * 0.14, y + r * 0.42, r * 0.66, r * 0.42, q.belly);
      if (spots) [[0.3, -0.62, 0.17], [0.62, -0.36, 0.12], [-0.12, -0.72, 0.1]].forEach(([u, v, k]) => dot(c, x + u * r, y + v * r, k * r, k * r * 0.72, spots));
      dot(c, x - r * 0.45, y - r * 0.62, r * 0.3, r * 0.1, 'rgba(255,255,255,.5)');
      if (kind !== 'cat') [-1, 1].forEach(d => dot(c, x - r * 0.14 + d * r * 0.09, y + r * 0.2, r * 0.035, r * 0.03, rgba(shade(q.top, 0.6), 0.7)));
      face(c, kind, x - r * 0.14, y + r * 0.03, r * 4.5, iris);
    };
    const snakeKid = (c, x, y, r, q) => {
      dot(c, x, y, r * 1.1, r, q.top);
      dot(c, x, y, r * 0.98, r * 0.88, q.body);
      [-1, 1].forEach(d => {
        dot(c, x + d * r * 0.4, y - r * 0.05, r * 0.2, r * 0.25, '#1c1428');
        dot(c, x + d * r * 0.4 - r * 0.06, y - r * 0.14, r * 0.09, r * 0.1, '#ffffff');
        dot(c, x + d * r * 0.68, y + r * 0.3, r * 0.16, r * 0.1, 'rgba(255,96,130,.6)');
      });
      line(c, '#8a2040', r * 0.12, x - r * 0.18, y + r * 0.28, x, y + r * 0.46, x + r * 0.18, y + r * 0.28);
    };
    // single teeth: [x, y of the gum, half-width, length (minus = upwards)]
    const teeth = (c, L) => L.forEach(([x, y, w, l]) => poly(c, '#fffdf0', x - w, y, x + w, y, x + w * 0.2, y + l));
    const glow = (c, x, y, r, col) => lamp(c, x, y, r, col);
    // cracks of fire, water or light over a body: a wide soft stroke under a thin bright one
    const vein = (c, col, hot, w, ...pts) => [[rgba(col, 0.55), w * 2.6], [col, w * 1.3], [hot, w * 0.5]].forEach(([q, k]) => {
      c.strokeStyle = q;
      c.lineWidth = k;
      c.beginPath();
      for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.stroke();
    });
    return { grad, rad, shade, mix, poly: (c, col, ...p) => poly(c, col, ...p), trace, blob, within, put, star, gem, bloom, leaf, heartTail, sideFin, paddle, toon, tail, real, girl, mermaid, glow, vein, teeth, snakeHead, snakeKid };
  };

  // shorthand for fish rows: row(prefix, map)(id, r, [en, vi], [kg], [top, body, belly, fin, tip], more sp, c, pool)
  const row = m => (id, r, n, w, q, sp, c, pool) => ({ id, m, r, n, w, ...(c ? { c } : {}), ...(r === 5 ? { pool: pool || 20 } : {}), sp: { art: id, top: q[0], body: q[1], belly: q[2], fin: q[3], tip: q[4], ...(r === 5 ? { sz: 1.4 } : {}), ...sp } });
  W.brush = { scene: { rgb, hex, mix, AMB, poly, trace, blob, within, put, grad, rad }, make, row };
  if (typeof module !== 'undefined' && module.exports) module.exports = W;
})(typeof window !== 'undefined' ? window : globalThis);

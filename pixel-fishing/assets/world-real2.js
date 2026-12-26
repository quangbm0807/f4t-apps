// Pixel Fishing: true-to-life painters for the first maps' fish (see worlds.js): the Amazon, Fuji, Tet, the Nile, Loch Ness,
// the Galaxy. sp.art 'rbfish' + sp.k = a species of SPEC below: its real outline, fins, mouth, barbels and marks.
// Units: fish length = 1, facing left. up / lo = the outline of back and belly, snout to tail root (y grows downwards).
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  W.add({
    swim: { rbfish: ['body', 0.034, 0.3, 1], rbray: ['ray', 0.04, 0.6, 1], rbcat: ['body', 0.034, 0.42, 0.9], rblion: ['bob', 0.03], rbonigiri: ['bob', 0.03], rbcoco: ['bob', 0.03], rbsnake: ['sway', 0.12, 0.6], rbnessie: ['sway', 0.1, 0.66], rbkelpie: ['bob', 0.03], rbscarab: ['bob', 0.03] },
    art: h => {
      const { TAU, rgba, shade, lerp, prof, spine, at, off, strip, flesh, shine, scales, fan, veil, ridge, dot, lamp, line, poly, eye, face, flower, through, PAINT, flat } = h;

      // no lightning in the silhouette: it would read as part of the fish
      const bolt = (...a) => flat() || h.bolt(...a);

      // ------------------------------------------------------------ the species painter
      const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const smooth = P => {
        const o = [];
        for (let i = 0; i < P.length - 1; i++) {
          const a = P[Math.max(0, i - 1)];
          const b = P[i];
          const d = P[i + 1];
          const e = P[Math.min(P.length - 1, i + 2)];
          for (let j = 0; j < 12; j++) {
            const t = j / 12;
            o.push([0, 1].map(k => 0.5 * (2 * b[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * t * t * t)));
          }
        }
        o.push(P[P.length - 1]);
        return o;
      };
      const yOn = (P, x) => {
        if (x <= P[0][0]) return P[0][1];
        for (let i = 1; i < P.length; i++) if (P[i][0] >= x && P[i][0] > P[i - 1][0]) return lerp(P[i - 1][1], P[i][1], (x - P[i - 1][0]) / (P[i][0] - P[i - 1][0]));
        return P[P.length - 1][1];
      };
      const hAt = (H, u) => {
        const k = u * (H.length - 1);
        const i = Math.min(H.length - 2, Math.floor(k));
        const f = k - i;
        return lerp(H[i], H[i + 1], f * f * (3 - 2 * f));
      };
      function geom(s) {
        const bend = s.wave || (() => 0);
        const up = smooth(s.up).map(([x, y]) => [x, y + bend(x)]);
        const lo = smooth(s.lo).map(([x, y]) => [x, y + bend(x)]);
        const y = (x, q) => lerp(yOn(up, x), yOn(lo, x), q);
        return { up, lo, y, x0: up[0][0], x1: up[up.length - 1][0] };
      }
      const outline = (c, g) => {
        c.beginPath();
        g.up.forEach(p => c.lineTo(...p));
        for (let i = g.lo.length - 1; i >= 0; i--) c.lineTo(...g.lo[i]);
        c.closePath();
      };
      // the part of the body between two heights (0 = back, 1 = belly)
      const band = (c, g, q0, q1, x0 = g.x0, x1 = g.x1) => {
        c.beginPath();
        for (let i = 0; i <= 40; i++) c.lineTo(lerp(x0, x1, i / 40), g.y(lerp(x0, x1, i / 40), q0));
        for (let i = 40; i >= 0; i--) c.lineTo(lerp(x0, x1, i / 40), g.y(lerp(x0, x1, i / 40), q1));
        c.closePath();
      };
      // marks on the skin, placed by (x, q): x along the body, q from the back to the belly
      const marks = (c, g) => ({
        c,
        g,
        y: g.y,
        band(q0, q1, x0, x1, col) {
          band(c, g, q0, q1, x0, x1);
          c.fillStyle = col;
          c.fill();
        },
        // a soft patch of colour: no hard edge at its ends (ends: 'l', 'r' or 'lr') nor along its sides
        wash(q0, q1, x0, x1, col, ends = 'r', f = 0.09) {
          const n = parseInt(col.slice(1), 16);
          const rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
          for (let i = 0; i < 4; i++) {
            const k = c.createLinearGradient(x0, 0, x1, 0);
            const w = Math.min(0.49, f / (x1 - x0));
            k.addColorStop(0, `rgba(${rgb},${ends.includes('l') ? 0 : 0.42})`);
            k.addColorStop(w, `rgba(${rgb},.42)`);
            k.addColorStop(1 - w, `rgba(${rgb},.42)`);
            k.addColorStop(1, `rgba(${rgb},${ends.includes('r') ? 0 : 0.42})`);
            const d = Math.min(0.035, (q1 - q0) / 9) * i;
            band(c, g, q0 + d, q1 > 1 ? q1 : q1 - d, x0, x1);
            c.fillStyle = k;
            c.fill();
          }
        },
        // a stripe along the body with pointed ends
        stripe(q, w, x0, x1, col, dq = 0) {
          c.fillStyle = col;
          c.beginPath();
          const e = u => Math.min(1, Math.sin(u * Math.PI) * 2.6);
          for (let i = 0; i <= 40; i++) c.lineTo(lerp(x0, x1, i / 40), g.y(lerp(x0, x1, i / 40), q + (dq * i) / 40) - w * e(i / 40));
          for (let i = 40; i >= 0; i--) c.lineTo(lerp(x0, x1, i / 40), g.y(lerp(x0, x1, i / 40), q + (dq * i) / 40) + w * e(i / 40));
          c.closePath();
          c.fill();
        },
        // a bar across the body; it bulges to the tail by b and thins to the point pt at the belly
        bar(x, w, col, { q0 = -0.05, q1 = 1.05, b = 0.012, pt = 0.6 } = {}) {
          c.fillStyle = col;
          c.beginPath();
          const n = 14;
          const P = i => {
            const u = i / n;
            return [x + b * Math.sin(u * Math.PI), g.y(x, lerp(q0, q1, u)), w * lerp(1, pt, u) * (u > 0.88 && pt < 1 ? 0.7 : 1)];
          };
          for (let i = 0; i <= n; i++) c.lineTo(P(i)[0] - P(i)[2], P(i)[1]);
          for (let i = n; i >= 0; i--) c.lineTo(P(i)[0] + P(i)[2], P(i)[1]);
          c.closePath();
          c.fill();
        },
        spot(x, q, r, col, ry = r) {
          dot(c, x, g.y(x, q), r, ry, col);
        },
        // eye-spot: ring, then core
        ocel(x, q, r, ring, core = '#14141c') {
          dot(c, x, g.y(x, q), r * 1.5, r * 1.5, ring);
          dot(c, x, g.y(x, q), r, r, core);
        },
        specks(n, seed, x0, x1, q0, q1, r, col, halo) {
          const R = rnd(seed);
          const P = [];
          for (let t = 0; t < n * 14 && P.length < n; t++) {
            const x = lerp(x0, x1, R());
            const y = g.y(x, lerp(q0, q1, R()));
            const z = r * (0.7 + R() * 0.6);
            if (P.some(p => Math.hypot(p[0] - x, p[1] - y) < r * 2.4)) continue;
            P.push([x, y]);
            if (halo) dot(c, x, y, z * 1.5, z * 1.5, halo);
            dot(c, x, y, z, z, col);
          }
        },
        scales(s, col, { x0 = -0.28, x1 = g.x1, a = 0.4, q0 = 0.02, q1 = 0.98, lit = 0.3, fill = 0 } = {}) {
          c.save();
          band(c, g, q0, q1, x0, x1);
          c.clip();
          const P = new Path2D();
          const Q = new Path2D();
          const F = new Path2D();
          let k = 0;
          for (let x = x0 - s; x < x1 + s; x += s * 0.78) {
            k++;
            const m = g.y(Math.max(g.x0, Math.min(g.x1, x)), 0.5);
            for (let j = -12; j <= 12; j++) {
              const y = m + (j + (k % 2) * 0.5) * s;
              if (y < g.y(x, 0) - s || y > g.y(x, 1) + s) continue;
              P.moveTo(x + Math.cos(-1.25) * s * 0.62, y + Math.sin(-1.25) * s * 0.62);
              P.arc(x, y, s * 0.62, -1.25, 1.25);
              if (j < 1) {
                Q.moveTo(x - s * 0.1 + Math.cos(-0.8) * s * 0.55, y + Math.sin(-0.8) * s * 0.55);
                Q.arc(x - s * 0.1, y, s * 0.55, -0.8, 0.5);
              }
              if (fill) {
                F.moveTo(x + s * 0.62, y);
                F.arc(x, y, s * 0.62, -1.1, 1.1);
              }
            }
          }
          if (fill) {
            c.fillStyle = rgba(col, fill);
            c.fill(F);
          }
          c.strokeStyle = rgba(col, a);
          c.lineWidth = s * 0.13;
          c.stroke(P);
          c.strokeStyle = `rgba(255,255,255,${lit})`;
          c.lineWidth = s * 0.08;
          c.stroke(Q);
          c.restore();
        },
        line(q, x0, x1, col, w = 0.005, dash) {
          c.strokeStyle = col;
          c.lineWidth = w;
          if (dash) c.setLineDash(dash);
          c.beginPath();
          for (let i = 0; i <= 40; i++) c.lineTo(lerp(x0, x1, i / 40), g.y(lerp(x0, x1, i / 40), q));
          c.stroke();
          c.setLineDash([]);
        },
      });
      const finFill = (c, x0, y0, x1, y1, col, tip, a, ta) => {
        const k = c.createLinearGradient(x0, y0, x1, y1);
        k.addColorStop(0, rgba(col, a));
        k.addColorStop(0.5, rgba(col, a));
        k.addColorStop(1, rgba(tip, ta));
        c.fillStyle = k;
        c.fill();
      };
      // a fin on the back (side 1) or belly (side -1), from x0 to x1. H = heights along it, lean = swept back,
      // jag = spines that stand out of the skin, m(c) = marks on it
      function fin(c, g, sp, [side, x0, x1, H, o = {}]) {
        const { lean = 0.45, jag = 0, rays = 8, col = sp.fin, tip = sp.tip || col, a = 0.96, ta = 0.82, m, ray = 0.28, edge, sink = 0.012 } = o;
        const lo = [];
        const hi = [];
        const n = 48;
        let mx = 0;
        for (let i = 0; i <= n; i++) {
          const u = i / n;
          const x = lerp(x0, x1, u);
          const y = g.y(x, side > 0 ? 0 : 1) + side * sink;
          const z = hAt(H, u) * (jag ? 1 - jag * Math.sin(((u * rays) % 1) * Math.PI) : 1);
          mx = Math.max(mx, z);
          lo.push([x, y]);
          hi.push([x + z * lean, y - side * (z + sink)]);
        }
        c.beginPath();
        lo.forEach(p => c.lineTo(...p));
        for (let i = n; i >= 0; i--) c.lineTo(...hi[i]);
        c.closePath();
        const k = n >> 1;
        finFill(c, lo[k][0], lo[k][1], lo[k][0], lo[k][1] - side * mx, col, tip, a, ta);
        if (m) {
          c.save();
          c.clip();
          m(c, lo, hi);
          c.restore();
        }
        if (ray) {
          c.lineWidth = 0.0045;
          c.strokeStyle = `rgba(255,255,255,${ray})`;
          c.beginPath();
          for (let i = 0; i <= rays; i++) {
            const j = Math.round((i / rays) * n);
            c.moveTo(...lo[j]);
            c.lineTo(...hi[j]);
          }
          c.stroke();
        }
        if (edge) {
          c.strokeStyle = edge;
          c.lineWidth = o.ew || 0.012;
          c.beginPath();
          hi.forEach(p => c.lineTo(...p));
          c.stroke();
        }
      }
      // tail fin. n < 1: forked down to n of its length, n > 1: rounded. l / h: length and half height, l2 / h2 = lower lobe
      function tail(c, g, sp, o) {
        const { l = 0.18, h = 0.15, l2 = l, h2 = h, n = 0.5, p = 1.4, col = sp.fin, tip = sp.tip || col, a = 0.97, ta = 0.85, rays = 12, m, edge, dy = 0, ray = 0.28 } = o;
        const x = g.x1 - 0.012;
        const yt = g.y(g.x1, 0);
        const yb = g.y(g.x1, 1);
        const ym = (yt + yb) / 2 + dy;
        const E = u => {
          const r = Math.abs(2 * u - 1);
          const len = lerp(l, l2, u);
          const X = n > 1 ? len * (1 - (n - 1) * Math.pow(r, 2.4)) : len * (n + (1 - n) * Math.pow(r, p));
          return [x + X, ym + (u < 0.5 ? -h * r : h2 * r) * (n > 1 ? 1 - 0.12 * Math.pow(r, 6) : 1)];
        };
        const R = [];
        for (let i = 0; i <= 40; i++) R.push(E(i / 40));
        c.beginPath();
        c.moveTo(x, yt);
        const cx = o.cx || 0.45;
        c.quadraticCurveTo(x + (R[0][0] - x) * cx, lerp(yt, R[0][1], n > 1 ? 0.75 : 0.45), ...R[0]);
        R.forEach(q => c.lineTo(...q));
        c.quadraticCurveTo(x + (R[40][0] - x) * cx, lerp(yb, R[40][1], n > 1 ? 0.75 : 0.45), x, yb);
        c.closePath();
        finFill(c, x, ym, x + Math.max(l, l2), ym, col, tip, a, ta);
        if (m) {
          c.save();
          c.clip();
          m(c, x, ym, R);
          c.restore();
        }
        if (ray) {
          c.strokeStyle = `rgba(255,255,255,${ray})`;
          c.lineWidth = 0.0045;
          c.beginPath();
          for (let i = 0; i <= rays; i++) {
            const q = E(i / rays);
            c.moveTo(x, lerp(yt, yb, i / rays));
            c.quadraticCurveTo(lerp(x, q[0], 0.5), lerp(lerp(yt, yb, i / rays), q[1], 0.42), ...q);
          }
          c.stroke();
        }
        if (edge) {
          c.strokeStyle = edge;
          c.lineWidth = o.ew || 0.012;
          c.beginPath();
          R.forEach(q => c.lineTo(...q));
          c.stroke();
        }
      }
      const whisker = (c, col, w, x, y, x1, y1, x2, y2) => {
        const S = through([[x, y], [x1, y1], [x2, y2]].map(q => q), 24).map((p, i) => ({ ...p, w: w * (1 - (i / 23) * 0.75) }));
        strip(c, S, -1, 1);
        c.fillStyle = col;
        c.fill();
      };
      function rbfish(c, sp) {
        const s = SPEC[sp.k](sp);
        const g = geom(s);
        const M = marks(c, g);
        const H = g.y(0, 1) - g.y(0, 0);
        if (s.under) s.under(c, g, M);
        if (s.tail) tail(c, g, sp, s.tail);
        (s.fins || []).forEach(f => fin(c, g, sp, f));
        if (s.adip) {
          const [x, z, col = sp.fin] = s.adip;
          const y = g.y(x, 0) + 0.008;
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(x - z * 0.5, y);
          c.quadraticCurveTo(x + z * 0.2, y - z * 1.15, x + z * 1.15, y - z * 0.85);
          c.quadraticCurveTo(x + z * 0.8, y - z * 0.2, x + z * 0.5, y);
          c.fill();
        }
        // pelvic fins
        (s.pel || []).forEach(([x, l, o = {}]) => fan(c, x, g.y(x, 1) - 0.012, o.a0 || 0.45, o.a1 || 1.35, u => l * (0.72 + 0.28 * Math.sin(u * 2.4 + 0.4)), o.col || sp.fin, { n: 5, tip: o.tip || sp.tip || sp.fin, notch: 0.06, ta: 0.85 }));
        // body: dark back, own colour, pale belly, rounded by soft layers
        outline(c, s.bare ? { up: [[0, 0]], lo: [[0, 0]] } : g);
        const y0 = Math.min(...g.up.map(p => p[1]));
        const y1 = Math.max(...g.lo.map(p => p[1]));
        const k = c.createLinearGradient(0, y0, 0, y1);
        const [t0, t1, t2] = s.tone || [0.1, 0.48, 0.92];
        k.addColorStop(0, sp.top);
        k.addColorStop(t0, sp.top);
        k.addColorStop(t1, sp.body);
        k.addColorStop(t2, sp.belly);
        k.addColorStop(1, sp.belly);
        c.fillStyle = k;
        if (s.glass && !flat()) c.globalAlpha = s.glass;
        c.fill();
        c.globalAlpha = 1;
        c.save();
        outline(c, g);
        c.clip();
        if (!s.glass && !s.bare) for (let i = 0; i < 4; i++) {
          band(c, g, -0.02, 0.2 - i * 0.045);
          c.fillStyle = rgba(sp.top, 0.22);
          c.fill();
          band(c, g, 0.8 + i * 0.045, 1.02);
          c.fillStyle = rgba(sp.belly, 0.3);
          c.fill();
        }
        if (s.marks) s.marks(M);
        // gill cover
        if (s.gill !== 0) {
          const x = s.gill || -0.27;
          const y = q => g.y(x, q);
          c.strokeStyle = rgba(shade2(sp.top), 0.55);
          c.lineWidth = 0.009;
          c.beginPath();
          c.moveTo(x - H * 0.06, y(0.2));
          c.quadraticCurveTo(x + H * 0.2, y(0.52), x - H * 0.1, y(0.93));
          c.stroke();
          c.strokeStyle = 'rgba(255,255,255,.22)';
          c.lineWidth = 0.005;
          c.beginPath();
          c.moveTo(x - H * 0.06 + 0.009, y(0.22));
          c.quadraticCurveTo(x + H * 0.2 + 0.009, y(0.52), x - H * 0.1 + 0.009, y(0.9));
          c.stroke();
        }
        // wet light along the back
        if (s.gloss !== 0)
          for (let i = 0; i < 3; i++) {
            c.beginPath();
            const a = g.x0 + 0.09;
            const b = lerp(g.x0, g.x1, 0.78);
            for (let j = 0; j <= 24; j++) c.lineTo(lerp(a, b, j / 24), g.y(lerp(a, b, j / 24), 0.17 - (0.03 + i * 0.017) * Math.sin((j / 24) * Math.PI)));
            for (let j = 24; j >= 0; j--) c.lineTo(lerp(a, b, j / 24), g.y(lerp(a, b, j / 24), 0.17 + (0.03 + i * 0.017) * Math.sin((j / 24) * Math.PI)));
            c.fillStyle = `rgba(255,255,255,${s.gloss || 0.13})`;
            c.fill();
          }
        c.restore();
        if (!s.bare) {
          outline(c, g);
          c.strokeStyle = rgba(shade2(sp.top), 0.45);
          c.lineWidth = 0.006;
          c.stroke();
        }
        // mouth
        (s.mouth || []).forEach(([x, y, x2, y2, w = 0.011, col = rgba(shade2(sp.top), 0.9)]) => line(c, col, w, x, y, (x + x2) / 2, Math.max(y, y2) + 0.004, x2, y2));
        if (s.skin) s.skin(c, g, M);
        const [ex, eq, er = 0.032, iris = '#f4d878'] = s.eye;
        eye(c, ex, g.y(ex, eq), er, sp.eye || iris, false);
        // pectoral fin
        if (s.pec) {
          const [x, q, l, o = {}] = s.pec;
          fan(c, x, g.y(x, q), o.a0 === undefined ? -0.1 : o.a0, o.a1 === undefined ? 0.95 : o.a1, u => l * (0.6 + 0.4 * Math.sin(u * 2.2 + 0.5)), o.col || sp.fin, { n: o.n || 6, tip: o.tip || sp.tip || sp.fin, notch: 0.05, ta: 0.85, root: 0.014 });
        }
        (s.barb || []).forEach(b => whisker(c, b[7] || s.bcol || sp.whisk || sp.top, b[6] || 0.007, ...b.slice(0, 6)));
        if (s.over) s.over(c, g, M);
        c.globalAlpha = 1;
      }
      // darker shade of a colour, as hex (rgba() needs hex)
      const shade2 = (col, f = 0.55) => `#${[1, 3, 5].map(i => Math.round(parseInt(col.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join('')}`;
      const teeth = (c, x0, y0, x1, y1, n, l, d) => {
        for (let i = 0; i < n; i++) {
          const x = lerp(x0, x1, (i + 0.5) / n);
          const y = lerp(y0, y1, (i + 0.5) / n);
          const w = (Math.abs(x1 - x0) / n) * 0.5;
          poly(c, '#fffdf2', x - w, y, x + w, y, x, y + d * l);
        }
      };

      // ------------------------------------------------------------ shared outlines
      const trout = (o = {}) => ({
        up: [[-0.5, 0], [-0.44, -0.045], [-0.34, -0.085], [-0.14, -0.12], [0.08, -0.105], [0.26, -0.055], [0.35, -0.045]],
        lo: [[-0.5, 0], [-0.46, 0.035], [-0.34, 0.08], [-0.14, 0.115], [0.08, 0.098], [0.26, 0.05], [0.35, 0.045]],
        tail: { l: 0.16, h: 0.135, n: 0.72 },
        fins: [[1, -0.1, 0.05, [0.075, 0.1, 0.07, 0.03]], [-1, 0.12, 0.22, [0.085, 0.065, 0.025]]],
        adip: [0.215, 0.036],
        pel: [[0, 0.085]],
        pec: [-0.27, 0.78, 0.105],
        eye: [-0.405, 0.36, 0.03, '#f0d070'],
        mouth: [[-0.498, 0.004, -0.385, 0.036]],
        gill: -0.29,
        ...o,
      });
      const koi = (o = {}) => ({
        up: [[-0.48, 0.03], [-0.43, -0.045], [-0.33, -0.105], [-0.12, -0.165], [0.08, -0.14], [0.26, -0.065], [0.33, -0.05]],
        lo: [[-0.48, 0.03], [-0.44, 0.075], [-0.32, 0.125], [-0.12, 0.15], [0.08, 0.125], [0.26, 0.055], [0.33, 0.05]],
        tail: { l: 0.2, h: 0.17, n: 0.5 },
        fins: [[1, -0.15, 0.17, [0.1, 0.1, 0.075, 0.06, 0.05], { rays: 12 }], [-1, 0.13, 0.22, [0.09, 0.075, 0.03]]],
        pel: [[-0.04, 0.105]],
        pec: [-0.26, 0.85, 0.13, { a0: 0.15, a1: 1.15 }],
        eye: [-0.375, 0.38, 0.026, '#e8b84a'],
        mouth: [[-0.482, 0.034, -0.435, 0.05]],
        gill: -0.265,
        barb: [[-0.452, 0.055, -0.475, 0.09, -0.462, 0.125], [-0.435, 0.07, -0.445, 0.1, -0.425, 0.13]],
        ...o,
      });
      const eel = (o = {}) => ({
        wave: x => 0.05 * Math.sin((x + 0.42) * 5.6) * Math.min(1, (x + 0.6) * 2),
        up: [[-0.56, 0], [-0.52, -0.035], [-0.42, -0.052], [-0.2, -0.058], [0.1, -0.052], [0.35, -0.036], [0.52, -0.014], [0.58, 0]],
        lo: [[-0.56, 0], [-0.52, 0.03], [-0.42, 0.05], [-0.2, 0.058], [0.1, 0.05], [0.35, 0.034], [0.52, 0.012], [0.58, 0]],
        fins: [[1, -0.14, 0.57, [0.012, 0.034, 0.04, 0.042, 0.045, 0.03], { rays: 26, lean: 0.9 }], [-1, 0, 0.57, [0.012, 0.03, 0.038, 0.042, 0.045, 0.03], { rays: 22, lean: 0.9 }]],
        pec: [-0.385, 0.6, 0.07],
        eye: [-0.495, 0.34, 0.02, '#e0c060'],
        mouth: [[-0.565, 0.0, -0.475, 0.016, 0.009]],
        gill: 0,
        ...o,
      });
      const cichlid = (o = {}) => ({
        up: [[-0.46, 0.02], [-0.41, -0.06], [-0.31, -0.145], [-0.12, -0.2], [0.08, -0.17], [0.25, -0.075], [0.31, -0.065]],
        lo: [[-0.46, 0.02], [-0.42, 0.07], [-0.3, 0.14], [-0.1, 0.18], [0.08, 0.15], [0.25, 0.07], [0.31, 0.065]],
        tail: { l: 0.18, h: 0.14, n: 1.22 },
        fins: [[1, -0.24, 0.24, [0.05, 0.075, 0.08, 0.085, 0.13, 0.05], { rays: 15, jag: 0.2, lean: 0.7 }], [-1, 0.03, 0.23, [0.05, 0.075, 0.13, 0.04], { rays: 8, lean: 0.7 }]],
        pel: [[-0.18, 0.13, { a0: 0.7, a1: 1.3 }]],
        pec: [-0.2, 0.62, 0.13, { a0: -0.35, a1: 0.6 }],
        eye: [-0.335, 0.34, 0.034, '#e8a03a'],
        mouth: [[-0.462, 0.022, -0.405, 0.045, 0.012]],
        gill: -0.215,
        ...o,
      });
      const puffer = (o = {}) => ({
        up: [[-0.44, -0.015], [-0.41, -0.055], [-0.3, -0.135], [-0.1, -0.175], [0.1, -0.13], [0.26, -0.055], [0.34, -0.045]],
        lo: [[-0.44, -0.015], [-0.42, 0.03], [-0.32, 0.13], [-0.1, 0.2], [0.1, 0.13], [0.26, 0.045], [0.34, 0.04]],
        tail: { l: 0.18, h: 0.09, n: 1.18 },
        fins: [[1, 0.12, 0.2, [0.07, 0.105, 0.06], { rays: 5, lean: 0.8 }], [-1, 0.14, 0.21, [0.06, 0.09, 0.05], { rays: 5, lean: 0.8 }]],
        pec: [-0.13, 0.5, 0.12, { a0: -0.7, a1: 0.7 }],
        eye: [-0.27, 0.24, 0.044, '#e8842a'],
        gill: 0,
        // the beak: two fused teeth plates behind small lips
        skin: c => {
          dot(c, -0.436, 0.0, 0.026, 0.034, '#f4dcc0');
          dot(c, -0.45, 0.0, 0.013, 0.02, '#ffffff');
          line(c, '#5a4030', 0.005, -0.464, 0.0, -0.45, 0.003, -0.43, 0.0);
        },
        ...o,
      });
      // ------------------------------------------------------------ the species
      const SPEC = {
        // ---- Amazon
        neon: () => ({
          up: [[-0.46, 0.01], [-0.4, -0.07], [-0.24, -0.125], [-0.04, -0.12], [0.18, -0.062], [0.32, -0.042]],
          lo: [[-0.46, 0.01], [-0.42, 0.055], [-0.24, 0.115], [-0.04, 0.108], [0.18, 0.055], [0.32, 0.042]],
          tail: { l: 0.18, h: 0.14, n: 0.42, a: 0.7, ta: 0.4 },
          fins: [[1, -0.07, 0.05, [0.11, 0.1, 0.05], { a: 0.7, ta: 0.4 }], [-1, 0.06, 0.2, [0.09, 0.06, 0.03], { a: 0.7, ta: 0.4 }]],
          adip: [0.22, 0.028],
          pel: [[-0.08, 0.075]],
          pec: [-0.25, 0.72, 0.08],
          eye: [-0.36, 0.42, 0.048, '#8af0ff'],
          mouth: [[-0.462, 0.012, -0.425, 0.03, 0.009]],
          gill: -0.26,
          marks: m => {
            m.wash(0.54, 0.94, -0.1, 0.33, '#f0203a', 'l', 0.05);
            m.stripe(0.4, 0.027, -0.45, 0.25, '#1a8aff');
            m.stripe(0.37, 0.013, -0.44, 0.22, '#7af8ff');
          },
        }),
        pacu: () => ({
          up: [[-0.44, 0.0], [-0.41, -0.05], [-0.33, -0.13], [-0.14, -0.255], [0.06, -0.24], [0.23, -0.09], [0.31, -0.05]],
          lo: [[-0.44, 0.0], [-0.42, 0.05], [-0.32, 0.16], [-0.12, 0.26], [0.08, 0.215], [0.24, 0.075], [0.31, 0.05]],
          tail: { l: 0.18, h: 0.18, n: 0.55, edge: '#2a323c' },
          fins: [[1, -0.06, 0.08, [0.12, 0.12, 0.05]], [-1, 0.06, 0.25, [0.13, 0.08, 0.05, 0.035], { col: '#c85a4a', tip: '#8a3a3a', rays: 10 }]],
          adip: [0.2, 0.035],
          pel: [[-0.08, 0.09, { col: '#d8685a' }]],
          pec: [-0.24, 0.72, 0.12, { col: '#d8685a' }],
          eye: [-0.335, 0.42, 0.034, '#d8dce0'],
          mouth: [[-0.44, 0.004, -0.395, 0.022]],
          gill: -0.225,
          marks: m => {
            m.scales(0.03, '#5a6672', { a: 0.28, x0: -0.2 });
            m.wash(0.72, 1.05, -0.44, 0.1, '#f08a70', 'r', 0.2);
          },
        }),
        piranha: () => ({
          up: [[-0.42, 0.03], [-0.415, -0.03], [-0.34, -0.13], [-0.14, -0.235], [0.06, -0.2], [0.23, -0.075], [0.31, -0.05]],
          lo: [[-0.42, 0.03], [-0.455, 0.055], [-0.44, 0.1], [-0.33, 0.175], [-0.13, 0.235], [0.07, 0.185], [0.23, 0.065], [0.31, 0.05]],
          tail: { l: 0.17, h: 0.18, n: 0.55, edge: '#1c242e', ew: 0.03 },
          fins: [[1, -0.08, 0.09, [0.12, 0.13, 0.06]], [-1, 0.05, 0.24, [0.12, 0.08, 0.05, 0.03], { col: '#e0302a', tip: '#7a1a24', rays: 10 }]],
          adip: [0.2, 0.034],
          pel: [[-0.08, 0.075, { col: '#e0402a' }]],
          pec: [-0.2, 0.66, 0.12, { col: '#e8402a' }],
          eye: [-0.33, 0.36, 0.036, '#ff4a2a'],
          gill: -0.195,
          tone: [0.06, 0.4, 0.72],
          marks: m => {
            m.specks(34, 7, -0.16, 0.26, 0.1, 0.6, 0.008, 'rgba(230,240,255,.75)');
            m.scales(0.026, '#3a4856', { a: 0.25, x0: -0.17, q1: 0.7 });
            m.wash(0.62, 1.05, -0.46, 0.24, '#e82228', 'r', 0.2);
          },
          // bulldog jaw with interlocking triangular teeth
          skin: c => {
            line(c, '#2a1218', 0.02, -0.438, 0.044, -0.38, 0.075, -0.315, 0.05);
            teeth(c, -0.43, 0.042, -0.33, 0.05, 6, 0.026, 1);
            teeth(c, -0.442, 0.07, -0.34, 0.072, 6, 0.024, -1);
          },
        }),
        oscar: () => cichlid({
          up: [[-0.45, 0.03], [-0.42, -0.06], [-0.32, -0.15], [-0.12, -0.195], [0.1, -0.175], [0.26, -0.095], [0.31, -0.085]],
          lo: [[-0.45, 0.03], [-0.43, 0.08], [-0.31, 0.15], [-0.1, 0.19], [0.1, 0.165], [0.26, 0.09], [0.31, 0.085]],
          fins: [[1, -0.22, 0.27, [0.04, 0.055, 0.06, 0.08, 0.15, 0.1], { rays: 16, lean: 0.55 }], [-1, 0.02, 0.27, [0.04, 0.08, 0.15, 0.1], { rays: 9, lean: 0.55 }]],
          tail: { l: 0.18, h: 0.14, n: 1.25 },
          eye: [-0.33, 0.38, 0.034, '#ff7a2a'],
          skin: c => {
            line(c, '#8a5a3a', 0.026, -0.445, 0.034, -0.41, 0.06, -0.38, 0.052);
            line(c, '#1a1210', 0.008, -0.452, 0.034, -0.41, 0.056, -0.375, 0.05);
          },
          marks: m => {
            const c = m.c;
            c.lineCap = 'round';
            [[-0.17, 0.35, -0.12, 0.62, -0.15, 0.86], [-0.06, 0.22, 0, 0.5, -0.06, 0.8], [0.05, 0.4, 0.09, 0.62, 0.03, 0.9], [0.14, 0.3, 0.17, 0.5, 0.13, 0.78], [-0.24, 0.62, -0.2, 0.8, -0.24, 0.95], [-0.12, 0.12, -0.08, 0.2, -0.1, 0.3], [-0.36, 0.72, -0.31, 0.78, -0.29, 0.9]].forEach(([a, b, d, e, x, f], i) => line(c, i % 2 ? '#ff8a2a' : '#f0601a', 0.03 - (i % 3) * 0.006, a, m.y(a, b), d, m.y(d, e), x, m.y(x, f)));
            m.ocel(0.27, 0.34, 0.024, '#ff8a2a');
          },
        }),
        corydoras: () => ({
          up: [[-0.42, 0.075], [-0.38, 0.0], [-0.3, -0.09], [-0.14, -0.16], [0.06, -0.125], [0.24, -0.055], [0.3, -0.05]],
          lo: [[-0.42, 0.075], [-0.4, 0.12], [-0.28, 0.145], [-0.08, 0.14], [0.1, 0.1], [0.24, 0.055], [0.3, 0.05]],
          tail: { l: 0.18, h: 0.15, n: 0.5, m: (c, x, y) => [0, 1, 2].forEach(i => [-1, 0, 1].forEach(j => dot(c, x + 0.06 + i * 0.045, y + j * (0.035 + i * 0.022), 0.01, 0.01, 'rgba(58,50,40,.6)'))) },
          fins: [[1, -0.14, 0.02, [0.17, 0.12, 0.06], { lean: 0.35, rays: 6 }], [-1, 0.1, 0.18, [0.085, 0.06, 0.02]]],
          adip: [0.19, 0.045],
          pel: [[-0.04, 0.09]],
          pec: [-0.22, 0.85, 0.13, { a0: 0.1, a1: 0.9 }],
          eye: [-0.28, 0.24, 0.036, '#e8c868'],
          gill: 0,
          marks: m => {
            // armour: two rows of overlapping plates that meet on the side
            m.wash(0.1, 0.6, -0.2, 0.3, '#a8b48c', 'l', 0.06);
            [[0.06, 0.52, 1], [0.52, 0.98, -1]].forEach(([a, b, d]) => {
              for (let i = 0; i < 13; i++) {
                const x = -0.17 + i * 0.037;
                line(m.c, 'rgba(60,56,40,.55)', 0.006, x, m.y(x, a), x + 0.028, m.y(x, (a + b) / 2), x + (d > 0 ? 0.03 : 0), m.y(x, b));
              }
            });
            m.line(0.52, -0.18, 0.3, 'rgba(50,46,34,.6)', 0.006);
            m.specks(12, 5, -0.36, -0.2, 0.1, 0.8, 0.009, 'rgba(50,46,34,.6)');
            m.specks(12, 9, -0.12, 0.26, 0.06, 0.45, 0.014, 'rgba(50,46,34,.45)');
          },
          skin: c => {
            line(c, '#4a3a2a', 0.009, -0.415, 0.1, -0.39, 0.115, -0.365, 0.112);
            line(c, 'rgba(60,56,40,.6)', 0.008, -0.2, -0.13, -0.165, 0, -0.21, 0.13);
          },
          barb: [[-0.415, 0.095, -0.45, 0.12, -0.45, 0.165, 0.009], [-0.4, 0.115, -0.415, 0.145, -0.4, 0.18, 0.009], [-0.38, 0.12, -0.38, 0.15, -0.355, 0.175, 0.008]],
        }),
        angelfish: () => ({
          up: [[-0.38, 0.0], [-0.33, -0.05], [-0.22, -0.15], [-0.08, -0.2], [0.06, -0.12], [0.13, -0.05], [0.17, -0.045]],
          lo: [[-0.38, 0.0], [-0.35, 0.035], [-0.22, 0.15], [-0.08, 0.2], [0.06, 0.12], [0.13, 0.05], [0.17, 0.045]],
          tail: { l: 0.22, h: 0.13, n: 0.72, m: (c, x) => [0.07, 0.13].forEach(d => { c.fillStyle = 'rgba(40,36,30,.25)'; c.fillRect(x + d, -0.2, 0.018, 0.4); }) },
          fins: [
            [1, -0.13, 0.1, [0.1, 0.2, 0.15, 0.03], { lean: 0.75, rays: 9, m: (c, lo, hi) => poly(c, 'rgba(34,30,28,.8)', ...lo[8], ...hi[10], ...hi[21], ...lo[19]) }],
            [-1, -0.12, 0.1, [0.1, 0.2, 0.14, 0.03], { lean: 0.75, rays: 9, m: (c, lo, hi) => poly(c, 'rgba(34,30,28,.8)', ...lo[7], ...hi[9], ...hi[20], ...lo[18]) }],
          ],
          eye: [-0.285, 0.44, 0.03, '#ff5a2a'],
          mouth: [[-0.38, 0.0, -0.35, 0.012, 0.009]],
          gill: -0.2,
          pec: [-0.17, 0.56, 0.09, { a0: -0.3, a1: 0.5 }],
          marks: m => {
            m.bar(-0.285, 0.014, 'rgba(30,28,30,.85)', { pt: 1 });
            m.bar(-0.17, 0.013, 'rgba(30,28,30,.6)', { pt: 1 });
            m.bar(-0.045, 0.028, 'rgba(26,24,28,.95)', { pt: 1 });
            m.bar(0.135, 0.018, 'rgba(26,24,28,.9)', { pt: 1 });
            m.scales(0.022, '#a89868', { x0: -0.18, a: 0.25 });
          },
          // the two long feelers under the throat
          under: c => [[-0.17, 0.15, -0.14, 0.28, -0.03, 0.39], [-0.15, 0.16, -0.17, 0.3, -0.1, 0.39]].forEach(p => whisker(c, '#e8e0c0', 0.009, ...p)),
        }),
        discus: sp => ({
          up: [[-0.4, 0.01], [-0.37, -0.07], [-0.27, -0.2], [-0.08, -0.29], [0.12, -0.2], [0.23, -0.065], [0.28, -0.055]],
          lo: [[-0.4, 0.01], [-0.385, 0.05], [-0.27, 0.19], [-0.08, 0.28], [0.12, 0.2], [0.23, 0.065], [0.28, 0.055]],
          tail: { l: 0.16, h: 0.12, n: 1.12, col: sp.fin },
          fins: [[1, -0.24, 0.24, [0.035, 0.05, 0.06, 0.075, 0.07], { rays: 18, lean: 0.5, edge: '#e02a2a' }], [-1, -0.14, 0.24, [0.035, 0.055, 0.075, 0.07], { rays: 15, lean: 0.5, edge: '#e02a2a' }]],
          pel: [[-0.2, 0.12, { a0: 0.8, a1: 1.25, col: '#e0402a' }]],
          pec: [-0.13, 0.5, 0.11, { a0: -0.3, a1: 0.6, col: '#ffe0b0' }],
          eye: [-0.29, 0.38, 0.034, '#e8202a'],
          mouth: [[-0.402, 0.012, -0.365, 0.022, 0.01]],
          gill: -0.185,
          marks: m => {
            // nine soft bars, turquoise wavy lines on the brow and fringe
            for (let i = 0; i < 8; i++) m.bar(-0.29 + i * 0.075, 0.012, 'rgba(110,40,20,.32)', { pt: 1 });
            [0.05, 0.13, 0.21, 0.3, 0.7, 0.79, 0.88, 0.96].forEach((q, j) => {
              const c = m.c;
              c.strokeStyle = sp.zig || '#3ab0f0';
              c.lineWidth = 0.011;
              c.beginPath();
              for (let i = 0; i <= 50; i++) {
                const x = lerp(q > 0.25 && q < 0.75 ? -0.06 : -0.36, 0.26, i / 50);
                c.lineTo(x, m.y(x, q) + Math.sin(i * 0.75 + j * 1.7) * 0.007);
              }
              c.stroke();
            });
          },
        }),
        cichla: sp => ({
          up: [[-0.49, 0.03], [-0.43, -0.03], [-0.33, -0.115], [-0.14, -0.155], [0.08, -0.12], [0.24, -0.06], [0.32, -0.052]],
          lo: [[-0.49, 0.03], [-0.5, 0.055], [-0.42, 0.09], [-0.28, 0.125], [-0.08, 0.13], [0.1, 0.1], [0.24, 0.055], [0.32, 0.052]],
          tail: { l: 0.18, h: 0.13, n: 1.1, col: '#c8b04a', tip: '#e8562a', m: (c, x, y) => { dot(c, x + 0.075, y - 0.035, 0.034, 0.034, '#ffd84a'); dot(c, x + 0.075, y - 0.035, 0.022, 0.022, '#15130c'); } },
          fins: [[1, -0.2, 0.03, [0.06, 0.11, 0.085, 0.03], { rays: 9, jag: 0.25, col: '#6a7a3a', tip: '#3a4a2a' }], [1, 0.04, 0.22, [0.08, 0.12, 0.09, 0.03], { rays: 8, col: '#5a7a7a', tip: '#8ac0b8' }], [-1, 0.07, 0.2, [0.06, 0.09, 0.03], { rays: 6 }]],
          pel: [[-0.16, 0.11]],
          pec: [-0.22, 0.65, 0.12, { col: '#e8b04a' }],
          eye: [-0.375, 0.28, 0.032, '#f0402a'],
          mouth: [[-0.492, 0.034, -0.375, 0.07, 0.013]],
          gill: -0.235,
          marks: m => {
            m.scales(0.022, '#6a6a1a', { a: 0.25 });
            [-0.12, 0.03, 0.17].forEach(x => m.bar(x, 0.028, 'rgba(28,32,18,.88)', { q1: 0.72, pt: 0.25 }));
            m.specks(6, 11, -0.33, -0.24, 0.5, 0.8, 0.012, 'rgba(28,32,18,.7)');
          },
        }),
        redtail: () => ({
          up: [[-0.52, 0.04], [-0.48, -0.015], [-0.38, -0.06], [-0.2, -0.115], [0.02, -0.09], [0.22, -0.05], [0.33, -0.045]],
          lo: [[-0.52, 0.04], [-0.51, 0.075], [-0.42, 0.105], [-0.2, 0.12], [0.02, 0.1], [0.22, 0.05], [0.33, 0.042]],
          tail: { l: 0.18, h: 0.15, n: 0.62, col: '#f0401a', tip: '#ff6a2a' },
          fins: [[1, -0.17, -0.05, [0.17, 0.12, 0.04], { col: '#3a3438', tip: '#f0481a', rays: 6, lean: 0.55 }], [-1, 0.1, 0.2, [0.1, 0.075, 0.02], { col: '#4a3a3a', tip: '#f0481a' }]],
          adip: [0.16, 0.055, '#c84a2a'],
          pel: [[0, 0.085, { col: '#5a4a48', tip: '#e8582a' }]],
          pec: [-0.27, 0.85, 0.16, { col: '#3a3438', tip: '#8a4a3a', a0: 0.05, a1: 0.7 }],
          eye: [-0.375, 0.16, 0.021, '#e8c858'],
          gill: 0,
          tone: [0.1, 0.36, 0.6],
          marks: m => {
            // the cream band from the mouth to the tail, sharply cut from the dark back
            m.band(0.44, 0.74, -0.53, 0.34, '#fbf4dc');
            m.band(0.74, 1.05, -0.53, 0.34, '#fdf8ea');
            m.wash(0.76, 1.05, -0.24, 0.34, '#6a646a', 'l', 0.1);
            m.specks(16, 21, -0.46, -0.2, 0.02, 0.36, 0.006, 'rgba(10,10,14,.7)');
          },
          skin: c => line(c, '#2a2224', 0.012, -0.522, 0.05, -0.47, 0.07, -0.405, 0.062),
          barb: [[-0.5, 0.03, -0.6, -0.02, -0.72, 0.04, 0.009, '#3a343a'], [-0.48, 0.095, -0.55, 0.17, -0.66, 0.17, 0.008, '#f4ead0'], [-0.44, 0.1, -0.47, 0.18, -0.55, 0.23, 0.008, '#f4ead0']],
        }),
        rongden: sp => ({
          up: [[-0.5, -0.045], [-0.42, -0.07], [-0.2, -0.085], [0.05, -0.085], [0.24, -0.06], [0.38, -0.03]],
          lo: [[-0.5, -0.045], [-0.47, 0.015], [-0.4, 0.07], [-0.2, 0.115], [0.05, 0.105], [0.24, 0.06], [0.38, 0.03]],
          tail: { l: 0.11, h: 0.075, n: 1.3 },
          fins: [[1, 0.06, 0.36, [0.03, 0.06, 0.07, 0.065, 0.05], { rays: 16, lean: 0.8 }], [-1, 0.0, 0.36, [0.03, 0.065, 0.085, 0.08, 0.055], { rays: 20, lean: 0.8 }]],
          pel: [[-0.08, 0.07, { a0: 0.3, a1: 0.9 }]],
          pec: [-0.29, 0.86, 0.17, { a0: 0.3, a1: 0.75 }],
          eye: [-0.425, 0.3, 0.031, '#d8dce8'],
          gill: -0.29,
          marks: m => {
            m.scales(0.042, '#0c0e18', { a: 0.6, lit: 0.45, x0: -0.27 });
            m.band(0.3, 0.6, -0.27, 0.38, 'rgba(120,110,200,.18)');
          },
          skin: c => line(c, '#0c0e16', 0.012, -0.5, -0.04, -0.46, 0.02, -0.395, 0.035),
          barb: [[-0.485, -0.005, -0.54, -0.03, -0.59, -0.065, 0.008, '#8a92ac'], [-0.475, 0.01, -0.54, 0.01, -0.595, -0.015, 0.008, '#8a92ac']],
        }),
        chinhdien: () => eel({
          up: [[-0.56, 0], [-0.53, -0.04], [-0.44, -0.062], [-0.2, -0.068], [0.1, -0.055], [0.35, -0.036], [0.52, -0.014], [0.58, 0]],
          lo: [[-0.56, 0], [-0.54, 0.035], [-0.44, 0.062], [-0.2, 0.06], [0.1, 0.042], [0.35, 0.026], [0.52, 0.01], [0.58, 0]],
          fins: [[-1, -0.3, 0.57, [0.02, 0.045, 0.05, 0.05, 0.05, 0.045, 0.02], { rays: 34, lean: 0.4 }]],
          pec: [-0.36, 0.6, 0.055],
          eye: [-0.485, 0.28, 0.014, '#a8c8d8'],
          mouth: [[-0.568, 0.004, -0.465, 0.022, 0.011]],
          marks: m => {
            m.wash(0.52, 1.05, -0.56, -0.08, '#ff8232', 'r', 0.22);
            m.specks(12, 3, -0.54, -0.36, 0.05, 0.45, 0.005, 'rgba(240,240,190,.7)');
            m.line(0.48, -0.36, 0.5, 'rgba(230,240,190,.45)', 0.005, [0.004, 0.016]);
          },
          over: c => {
            bolt(c, [[-0.1, -0.12], [-0.05, -0.19], [-0.02, -0.15], [0.05, -0.25]], 0.01, '#f0ffff', '#6ad8ff');
            bolt(c, [[0.2, 0.13], [0.24, 0.19], [0.28, 0.16], [0.33, 0.25]], 0.009, '#f0ffff', '#6ad8ff');
            bolt(c, [[-0.4, 0.15], [-0.42, 0.21], [-0.38, 0.2], [-0.41, 0.27]], 0.008, '#f0ffff', '#6ad8ff');
          },
        }),
        payara: () => ({
          up: [[-0.5, -0.05], [-0.43, -0.075], [-0.28, -0.115], [-0.08, -0.115], [0.12, -0.085], [0.28, -0.045], [0.35, -0.04]],
          lo: [[-0.5, -0.05], [-0.503, 0.01], [-0.465, 0.06], [-0.34, 0.1], [-0.12, 0.115], [0.1, 0.085], [0.28, 0.045], [0.35, 0.04]],
          tail: { l: 0.16, h: 0.15, n: 0.72, edge: '#22262e', ew: 0.028 },
          fins: [[1, 0.0, 0.1, [0.11, 0.08, 0.03]], [-1, 0.08, 0.29, [0.1, 0.06, 0.04, 0.03], { rays: 12, edge: '#3a3034' }]],
          adip: [0.24, 0.03],
          pel: [[-0.04, 0.08]],
          pec: [-0.26, 0.8, 0.15, { a0: 0.1, a1: 0.6 }],
          eye: [-0.39, 0.25, 0.03, '#f4e4a0'],
          gill: -0.255,
          marks: m => {
            m.scales(0.016, '#7a8a9a', { a: 0.2 });
            m.spot(-0.225, 0.42, 0.02, 'rgba(30,34,44,.75)', 0.034);
          },
          // the mouth opens steeply upwards; two sabre teeth stand on the lower jaw
          skin: c => {
            poly(c, '#4a1a28', -0.49, -0.04, -0.43, -0.012, -0.385, 0.03, -0.45, 0.046, -0.497, 0.01);
            line(c, '#4e6070', 0.011, -0.49, -0.044, -0.43, -0.018, -0.383, 0.03);
            line(c, '#8a9aa8', 0.012, -0.498, 0.008, -0.455, 0.05, -0.383, 0.032);
            teeth(c, -0.478, -0.034, -0.41, 0.002, 4, 0.02, 1);
            [[-0.472, 0.034, 0.0125, 0.092], [-0.444, 0.046, 0.0095, 0.052]].forEach(([x, y, w, l]) => { poly(c, '#2a3038', x - w * 1.35, y + 0.004, x + w * 1.35, y + 0.008, x - 0.004, y - l * 1.06); poly(c, '#fffdf4', x - w, y + 0.004, x + w, y + 0.008, x - 0.004, y - l); });
          },
        }),
        haituong: sp => ({
          up: [[-0.5, -0.01], [-0.45, -0.04], [-0.36, -0.06], [-0.14, -0.105], [0.1, -0.098], [0.3, -0.052], [0.4, -0.036]],
          lo: [[-0.5, -0.01], [-0.5, 0.02], [-0.44, 0.055], [-0.34, 0.085], [-0.12, 0.112], [0.1, 0.1], [0.3, 0.05], [0.4, 0.036]],
          tail: { l: 0.11, h: 0.085, n: 1.3, col: '#8a1c1a', tip: '#ff5a2a', m: (c, x, y) => { for (let i = 0; i < 9; i++) dot(c, x + 0.03 + (i % 3) * 0.028, y - 0.05 + Math.floor(i / 3) * 0.045 + (i % 3) * 0.008, 0.008, 0.008, 'rgba(255,190,120,.7)'); } },
          fins: [[1, 0.12, 0.38, [0.03, 0.075, 0.085, 0.075, 0.05], { rays: 14, lean: 0.75, col: '#5a1c1c', tip: '#e8402a' }], [-1, 0.14, 0.38, [0.03, 0.07, 0.085, 0.07, 0.05], { rays: 12, lean: 0.75, col: '#5a1c1c', tip: '#e8402a' }]],
          pel: [[0.02, 0.07, { a0: 0.2, a1: 0.9, col: '#8a2a20' }]],
          pec: [-0.29, 0.86, 0.12, { a0: 0.1, a1: 0.8, col: '#7a2420', tip: '#ff7a4a' }],
          eye: [-0.415, 0.32, 0.02, '#ffc83a'],
          gill: -0.3,
          marks: m => {
            // huge scales, each rimmed red, redder and redder to the tail
            m.scales(0.047, '#143028', { a: 0.55, lit: 0.4, x0: -0.29 });
            const c = m.c;
            const k = c.createLinearGradient(-0.2, 0, 0.36, 0);
            k.addColorStop(0, 'rgba(226,40,30,0)');
            k.addColorStop(1, 'rgba(226,40,30,.62)');
            m.band(0, 1, -0.2, 0.41, k);
            m.scales(0.047, '#ff3a24', { a: 0.75, lit: 0.2, x0: -0.05 });
            // bony, sculpted head
            m.band(0, 1, -0.5, -0.3, 'rgba(60,96,70,.55)');
            [[-0.45, 0.35, -0.39, 0.2, -0.33, 0.3], [-0.42, 0.62, -0.37, 0.52, -0.32, 0.6], [-0.4, 0.8, -0.36, 0.74, -0.32, 0.82]].forEach(([a, b, d, e, x, f]) => line(c, 'rgba(210,240,190,.45)', 0.006, a, m.y(a, b), d, m.y(d, e), x, m.y(x, f)));
          },
          skin: c => line(c, '#0e201c', 0.012, -0.503, -0.004, -0.45, 0.03, -0.4, 0.034),
        }),
        nocama: sp => puffer({
          marks: m => {
            m.band(0.62, 1.05, -0.44, 0.34, '#ffffff');
            [[-0.35, 0.02], [-0.19, 0.034], [-0.04, 0.034], [0.11, 0.03], [0.24, 0.022]].forEach(([x, w]) => m.bar(x, w, sp.spots, { q1: 0.58, pt: 0.4 }));
            m.spot(0.33, 0.5, 0.014, sp.spots, 0.05);
          },
          eye: [-0.27, 0.3, 0.046, '#e0702a'],
        }),
        baymau: () => ({
          up: [[-0.46, -0.02], [-0.41, -0.045], [-0.28, -0.075], [-0.12, -0.08], [0.02, -0.058], [0.08, -0.05]],
          lo: [[-0.46, -0.02], [-0.44, 0.015], [-0.34, 0.065], [-0.2, 0.08], [-0.04, 0.055], [0.08, 0.05]],
          tail: { l: 0.42, h: 0.25, n: 0.9, cx: 0.4, col: '#ff5a2a', tip: '#ffc83a', rays: 18, ray: 0.35, m: (c, x, y) => {
            const R = rnd(9);
            for (let i = 0; i < 46; i++) {
              const a = (R() - 0.5) * 1.1;
              const r = 0.08 + R() * 0.32;
              dot(c, x + Math.cos(a) * r, y + Math.sin(a) * r, 0.008 + R() * 0.012, 0.007 + R() * 0.007, ['#1a2a6a', '#3a6af0', '#1a1a3a', '#8a3ae0'][i % 4]);
            }
          } },
          fins: [[1, -0.12, -0.03, [0.09, 0.17, 0.12], { lean: 1.35, col: '#ff7a2a', tip: '#ffd86a', rays: 5 }], [-1, -0.1, -0.04, [0.05, 0.08, 0.03], { lean: 1.1, col: '#ffd86a' }]],
          pec: [-0.27, 0.6, 0.075, { col: '#e0f4ff' }],
          eye: [-0.375, 0.4, 0.034, '#f0f4d0'],
          mouth: [[-0.462, -0.016, -0.435, 0.004, 0.008]],
          gill: -0.285,
          marks: m => {
            m.wash(0.15, 0.8, -0.13, 0.09, '#2a6ef8', 'l', 0.08);
            m.spot(-0.16, 0.4, 0.026, '#ff5a2a', 0.018);
            m.spot(-0.05, 0.62, 0.022, '#ffb03a', 0.014);
            m.spot(-0.2, 0.32, 0.012, '#141830');
          },
        }),
        riu: () => ({
          up: [[-0.44, -0.12], [-0.36, -0.145], [-0.14, -0.14], [0.08, -0.13], [0.24, -0.1], [0.32, -0.085]],
          lo: [[-0.44, -0.12], [-0.43, -0.07], [-0.36, 0.06], [-0.22, 0.2], [-0.12, 0.225], [0.0, 0.14], [0.14, 0.0], [0.26, -0.02], [0.32, -0.015]],
          tail: { l: 0.16, h: 0.12, n: 0.45, a: 0.8, ta: 0.5 },
          fins: [[1, 0.1, 0.19, [0.09, 0.06, 0.02], { a: 0.8, ta: 0.5 }], [-1, 0.03, 0.24, [0.09, 0.05, 0.04, 0.02], { a: 0.8, ta: 0.5, rays: 10 }]],
          adip: [0.25, 0.024],
          eye: [-0.345, 0.25, 0.046, '#f0f4e0'],
          mouth: [[-0.44, -0.115, -0.41, -0.08, 0.009]],
          gill: -0.235,
          tone: [0.02, 0.24, 0.9],
          marks: m => {
            m.stripe(0.2, 0.008, -0.24, 0.32, 'rgba(34,44,60,.85)', 0.25);
            const c = m.c;
            for (let i = 0; i < 9; i++) line(c, 'rgba(120,140,150,.28)', 0.005, -0.28 + i * 0.035, m.y(-0.28 + i * 0.035, 0.3), -0.25 + i * 0.03, m.y(-0.25 + i * 0.03, 0.7), -0.24 + i * 0.026, m.y(-0.24 + i * 0.026, 1));
            m.band(0.3, 0.55, -0.44, 0.1, 'rgba(255,255,255,.35)');
          },
          // wing-like breast fins: it leaps and glides
          over: c => {
            fan(c, -0.2, -0.03, -1.0, -0.3, u => 0.34 * (0.75 + 0.25 * Math.sin(u * 3)), '#c8dce0', { n: 7, tip: '#ffffff', ta: 0.75, notch: 0.05 });
            c.lineWidth = 0.004;
          },
        }),
        laukinh: sp => ({
          up: [[-0.48, 0.1], [-0.42, 0.01], [-0.32, -0.07], [-0.16, -0.115], [0.06, -0.08], [0.24, -0.03], [0.33, -0.025]],
          lo: [[-0.48, 0.1], [-0.46, 0.115], [-0.34, 0.115], [-0.1, 0.112], [0.1, 0.085], [0.24, 0.05], [0.33, 0.045]],
          tail: { l: 0.18, h: 0.16, h2: 0.17, l2: 0.22, n: 0.62, m: (c, x, y) => { for (let i = 0; i < 14; i++) dot(c, x + 0.05 + (i % 4) * 0.042, y - 0.11 + Math.floor(i / 4) * 0.06 + (i % 4) * 0.01, 0.011, 0.011, 'rgba(20,16,10,.55)'); } },
          fins: [[1, -0.18, 0.1, [0.21, 0.2, 0.15, 0.07], { lean: 0.5, rays: 9, m: (c, lo, hi) => { for (let i = 0; i < 40; i++) { const a = 3 + ((i * 7) % 42); const u = 0.18 + ((i * 13) % 10) / 13; dot(c, lerp(lo[a][0], hi[a][0], u), lerp(lo[a][1], hi[a][1], u), 0.011, 0.011, 'rgba(20,16,10,.55)'); } } }], [-1, 0.13, 0.19, [0.07, 0.05, 0.02]]],
          adip: [0.2, 0.05],
          pel: [[-0.05, 0.11, { a0: 0.15, a1: 0.95 }]],
          pec: [-0.26, 0.92, 0.17, { a0: 0.0, a1: 0.7 }],
          eye: [-0.295, 0.17, 0.02, '#d8a84a'],
          gill: 0,
          tone: [0.08, 0.5, 1],
          marks: m => {
            // rows of bony plates with a keel, and leopard blotches
            [0.2, 0.42, 0.64, 0.84].forEach(q => {
              m.line(q, -0.22, 0.33, 'rgba(230,208,150,.35)', 0.006);
              for (let i = 0; i < 14; i++) {
                const x = -0.21 + i * 0.039;
                line(m.c, 'rgba(18,14,8,.5)', 0.006, x, m.y(x, q - 0.1), x + 0.022, m.y(x, q), x, m.y(x, q + 0.1));
              }
            });
            m.specks(30, 13, -0.44, 0.3, 0.05, 0.9, 0.013, 'rgba(24,18,10,.6)');
          },
          // the sucker mouth under the snout
          skin: c => {
            dot(c, -0.415, 0.122, 0.045, 0.02, '#c8a880');
            dot(c, -0.415, 0.126, 0.026, 0.009, '#5a4030');
            line(c, 'rgba(18,14,8,.6)', 0.008, -0.235, -0.075, -0.2, 0.02, -0.24, 0.1);
          },
          barb: [[-0.385, 0.125, -0.37, 0.15, -0.345, 0.155, 0.006]],
        }),
        dorado: sp => trout({
          up: [[-0.5, 0.0], [-0.46, -0.045], [-0.36, -0.1], [-0.16, -0.15], [0.06, -0.125], [0.26, -0.055], [0.34, -0.05]],
          lo: [[-0.5, 0.0], [-0.49, 0.035], [-0.4, 0.085], [-0.28, 0.12], [-0.12, 0.14], [0.08, 0.115], [0.26, 0.055], [0.34, 0.05]],
          tail: { l: 0.2, h: 0.2, n: 0.55, col: '#f0581a', tip: '#ff7a1a', m: (c, x, y) => poly(c, '#1c140c', x, y - 0.03, x + 0.2, y - 0.022, x + 0.2, y + 0.022, x, y + 0.03) },
          fins: [[1, -0.06, 0.08, [0.12, 0.1, 0.04], { col: '#c8841a', tip: '#f0a83a' }], [-1, 0.06, 0.24, [0.12, 0.075, 0.05, 0.03], { rays: 11, col: '#f0581a', tip: '#ff9a3a' }]],
          adip: [0.215, 0.034, '#e87a1a'],
          pel: [[-0.04, 0.1, { col: '#f06a1a' }]],
          pec: [-0.24, 0.8, 0.14, { col: '#f07a1a' }],
          eye: [-0.38, 0.32, 0.03, '#ffe06a'],
          mouth: [],
          gill: -0.225,
          marks: m => {
            m.scales(0.026, '#8a5a0a', { a: 0.35, x0: -0.21, lit: 0.45 });
            for (let i = 0; i < 10; i++) m.line(0.1 + i * 0.085, -0.19, 0.33, 'rgba(60,34,4,.5)', 0.0055, [0.013, 0.009]);
            m.band(0.3, 0.6, -0.5, -0.22, 'rgba(255,240,150,.4)');
          },
          skin: c => {
            line(c, '#4a2208', 0.02, -0.5, 0.008, -0.43, 0.05, -0.36, 0.045);
            teeth(c, -0.49, 0.008, -0.37, 0.04, 8, 0.018, 1);
          },
        }),
        // ---- Mount Fuji
        wakasagi: () => trout({
          up: [[-0.48, 0.005], [-0.42, -0.035], [-0.3, -0.062], [-0.1, -0.08], [0.1, -0.068], [0.28, -0.034], [0.35, -0.03]],
          lo: [[-0.48, 0.005], [-0.47, 0.022], [-0.32, 0.06], [-0.1, 0.078], [0.1, 0.064], [0.28, 0.032], [0.35, 0.03]],
          tail: { l: 0.16, h: 0.11, n: 0.38, a: 0.8, ta: 0.55 },
          fins: [[1, -0.07, 0.03, [0.085, 0.07, 0.02], { a: 0.8, ta: 0.5 }], [-1, 0.1, 0.23, [0.055, 0.045, 0.02], { a: 0.8, ta: 0.5 }]],
          adip: [0.215, 0.026],
          pel: [[-0.04, 0.06]],
          pec: [-0.27, 0.75, 0.08],
          eye: [-0.395, 0.42, 0.036, '#f4f8ff'],
          mouth: [[-0.48, 0.008, -0.415, 0.024, 0.008]],
          marks: m => {
            m.stripe(0.46, 0.014, -0.28, 0.35, 'rgba(255,255,255,.95)');
            m.stripe(0.36, 0.006, -0.28, 0.35, 'rgba(90,120,150,.6)');
            m.specks(26, 4, -0.36, 0.3, 0.03, 0.24, 0.005, 'rgba(60,80,100,.6)');
            m.wash(0.55, 0.9, -0.28, 0.04, '#ffe0e8', 'lr', 0.1);
          },
        }),
        funa: () => koi({
          up: [[-0.46, 0.02], [-0.42, -0.05], [-0.32, -0.13], [-0.12, -0.2], [0.08, -0.165], [0.25, -0.07], [0.32, -0.055]],
          lo: [[-0.46, 0.02], [-0.43, 0.065], [-0.31, 0.135], [-0.1, 0.175], [0.08, 0.145], [0.25, 0.062], [0.32, 0.055]],
          fins: [[1, -0.14, 0.18, [0.09, 0.1, 0.085, 0.07, 0.055], { rays: 13 }], [-1, 0.12, 0.21, [0.085, 0.07, 0.03]]],
          tail: { l: 0.18, h: 0.15, n: 0.58 },
          eye: [-0.355, 0.38, 0.032, '#e8c050'],
          barb: [],
          marks: m => {
            m.scales(0.038, '#5a5224', { a: 0.55, x0: -0.24, lit: 0.35 });
            m.band(0.1, 0.8, -0.45, -0.25, 'rgba(210,180,90,.25)');
          },
        }),
        oikawa: () => ({
          up: [[-0.47, 0.005], [-0.42, -0.045], [-0.3, -0.09], [-0.1, -0.112], [0.1, -0.09], [0.26, -0.045], [0.33, -0.04]],
          lo: [[-0.47, 0.005], [-0.44, 0.04], [-0.3, 0.09], [-0.1, 0.11], [0.1, 0.085], [0.26, 0.042], [0.33, 0.04]],
          tail: { l: 0.17, h: 0.14, n: 0.45, col: '#e0a878' },
          fins: [[1, -0.06, 0.06, [0.12, 0.11, 0.05], { col: '#ff8a7a', tip: '#ffc8b0' }], [-1, 0.05, 0.19, [0.09, 0.15, 0.19, 0.09], { rays: 8, col: '#ff7a6a', tip: '#ffb8a0', jag: 0.25, lean: 0.5 }]],
          pel: [[-0.06, 0.09]],
          pec: [-0.25, 0.78, 0.11],
          eye: [-0.375, 0.38, 0.033, '#ff5a3a'],
          mouth: [[-0.47, 0.01, -0.405, 0.03]],
          gill: -0.265,
          marks: m => {
            // breeding male: blue-green flanks with rosy bars, dark red cheek with white pearls
            m.band(0.15, 0.7, -0.25, 0.33, 'rgba(70,170,200,.45)');
            [-0.18, -0.1, -0.02, 0.06, 0.13, 0.2, 0.27].forEach((x, i) => m.bar(x, 0.017, 'rgba(255,110,140,.8)', { q0: 0.14, q1: 0.82 - (i % 2) * 0.12, pt: 0.5, b: 0.004 }));
            m.scales(0.022, '#3a6a8a', { a: 0.2 });
            m.band(0.42, 0.95, -0.46, -0.27, 'rgba(120,34,44,.75)');
            [[-0.43, 0.6], [-0.4, 0.75], [-0.36, 0.66], [-0.33, 0.8], [-0.3, 0.68], [-0.44, 0.4]].forEach(([x, q]) => m.spot(x, q, 0.008, '#fff4f0'));
          },
        }),
        dojo: () => eel({
          wave: x => 0.055 * Math.sin((x + 0.42) * 6) * Math.min(1, (x + 0.6) * 2),
          up: [[-0.52, 0.015], [-0.48, -0.035], [-0.38, -0.062], [-0.15, -0.066], [0.1, -0.058], [0.3, -0.045], [0.4, -0.042]],
          lo: [[-0.52, 0.015], [-0.5, 0.04], [-0.38, 0.056], [-0.15, 0.066], [0.1, 0.058], [0.3, 0.045], [0.4, 0.042]],
          tail: { l: 0.13, h: 0.07, n: 1.3, m: (c, x, y) => { for (let i = 0; i < 8; i++) dot(c, x + 0.035 + (i % 3) * 0.032, y - 0.04 + Math.floor(i / 3) * 0.035, 0.007, 0.007, 'rgba(50,34,20,.7)'); } },
          fins: [[1, -0.02, 0.07, [0.055, 0.06, 0.03]], [-1, 0.17, 0.24, [0.05, 0.045, 0.02]]],
          pel: [[0.02, 0.05]],
          pec: [-0.36, 0.8, 0.075],
          eye: [-0.435, 0.22, 0.019, '#f0d890'],
          mouth: [],
          marks: m => {
            m.specks(34, 17, -0.4, 0.4, 0.03, 0.5, 0.01, 'rgba(56,40,24,.6)');
            m.stripe(0.5, 0.006, -0.36, 0.4, 'rgba(70,50,30,.5)');
            m.spot(0.385, 0.18, 0.013, '#2a1a10');
          },
          barb: [[-0.52, 0.02, -0.57, 0.0, -0.61, 0.02, 0.007], [-0.515, 0.032, -0.565, 0.045, -0.6, 0.075, 0.007], [-0.505, 0.045, -0.53, 0.08, -0.565, 0.1, 0.007], [-0.49, 0.05, -0.5, 0.085, -0.52, 0.11, 0.006], [-0.475, 0.055, -0.47, 0.085, -0.48, 0.11, 0.006]],
        }),
        ayu: () => trout({
          up: [[-0.48, 0.0], [-0.42, -0.045], [-0.3, -0.085], [-0.1, -0.105], [0.1, -0.09], [0.27, -0.045], [0.34, -0.04]],
          lo: [[-0.48, 0.0], [-0.46, 0.028], [-0.32, 0.075], [-0.1, 0.1], [0.1, 0.085], [0.27, 0.042], [0.34, 0.04]],
          tail: { l: 0.18, h: 0.135, n: 0.42, col: '#c8b050', tip: '#f0b83a' },
          fins: [[1, -0.09, 0.04, [0.13, 0.13, 0.08, 0.04], { col: '#8a9468', tip: '#d8c878', lean: 0.65 }], [-1, 0.08, 0.24, [0.08, 0.075, 0.05, 0.02], { rays: 9, col: '#f0b83a', tip: '#ffe08a' }]],
          adip: [0.215, 0.034, '#e87a4a'],
          pel: [[-0.03, 0.09, { col: '#f0b83a' }]],
          pec: [-0.27, 0.8, 0.11, { col: '#f0b83a' }],
          eye: [-0.395, 0.36, 0.029, '#f4e8a0'],
          mouth: [],
          marks: m => {
            m.scales(0.014, '#6a7448', { a: 0.16, lit: 0.12 });
            // the yellow patch behind the gill cover
            m.spot(-0.2, 0.42, 0.05, 'rgba(255,214,40,.5)', 0.036);
            m.spot(-0.205, 0.42, 0.038, '#ffd21a', 0.026);
          },
          // thick pale lips made for scraping algae
          skin: c => {
            line(c, '#fff8e8', 0.02, -0.476, 0.006, -0.44, 0.03, -0.395, 0.034);
            line(c, '#5a5a3a', 0.006, -0.476, 0.012, -0.44, 0.036, -0.395, 0.038);
          },
        }),
        yamame: () => trout({
          marks: m => {
            m.band(0.4, 0.62, -0.28, 0.34, 'rgba(255,170,180,.35)');
            [-0.22, -0.135, -0.05, 0.035, 0.115, 0.19, 0.26, 0.325].forEach((x, i) => m.spot(x, 0.5, 0.024 - i * 0.0012, 'rgba(66,92,122,.85)', 0.05 - i * 0.0036));
            m.specks(30, 6, -0.36, 0.3, 0.03, 0.26, 0.008, 'rgba(26,34,34,.85)');
          },
        }),
        iwana: () => trout({
          tail: { l: 0.15, h: 0.13, n: 0.85 },
          fins: [[1, -0.1, 0.05, [0.075, 0.1, 0.07, 0.03], { col: '#5a6a5a', tip: '#8a9a80' }], [-1, 0.12, 0.22, [0.085, 0.065, 0.025]]],
          marks: m => {
            m.wash(0.7, 1.05, -0.46, 0.36, '#ff9446', 'l', 0.1);
            m.specks(48, 8, -0.36, 0.33, 0.05, 0.7, 0.0095, 'rgba(250,250,230,.92)');
          },
          over: (c, g) => {
            line(c, '#ffffff', 0.009, -0.0, g.y(0, 1), 0.01, g.y(0, 1) + 0.05, 0.03, g.y(0, 1) + 0.075);
            line(c, '#ffffff', 0.009, 0.125, g.y(0.125, 1), 0.14, g.y(0.125, 1) + 0.05, 0.165, g.y(0.125, 1) + 0.08);
          },
        }),
        nijimasu: () => trout({
          up: [[-0.49, 0], [-0.44, -0.05], [-0.34, -0.095], [-0.14, -0.135], [0.08, -0.115], [0.26, -0.058], [0.35, -0.05]],
          lo: [[-0.49, 0], [-0.46, 0.038], [-0.34, 0.09], [-0.14, 0.13], [0.08, 0.108], [0.26, 0.053], [0.35, 0.05]],
          tail: { l: 0.16, h: 0.14, n: 0.72, col: '#8a9a88', tip: '#b0b8a0', m: (c, x, y) => { for (let i = 0; i < 20; i++) dot(c, x + 0.03 + (i % 5) * 0.028, y - 0.09 + Math.floor(i / 5) * 0.055 + (i % 2) * 0.02, 0.0065, 0.0065, '#20302a'); } },
          marks: m => {
            m.stripe(0.5, 0.04, -0.42, 0.36, 'rgba(240,70,130,.35)');
            m.stripe(0.5, 0.026, -0.4, 0.36, 'rgba(244,74,128,.65)');
            m.spot(-0.33, 0.58, 0.05, 'rgba(244,74,128,.5)', 0.034);
            m.specks(62, 14, -0.42, 0.34, 0.03, 0.42, 0.0075, 'rgba(24,36,30,.9)');
            m.specks(14, 15, -0.2, 0.33, 0.6, 0.78, 0.006, 'rgba(24,36,30,.7)');
          },
        }),
        unagi: () => eel(),
        chinhau: () => eel({
          wave: x => -0.055 * Math.sin((x + 0.36) * 7.5) * Math.min(1, (x + 0.6) * 2),
          up: [[-0.56, 0], [-0.52, -0.04], [-0.42, -0.064], [-0.2, -0.072], [0.1, -0.062], [0.35, -0.042], [0.52, -0.016], [0.58, 0]],
          lo: [[-0.56, 0], [-0.53, 0.034], [-0.42, 0.06], [-0.2, 0.072], [0.1, 0.06], [0.35, 0.04], [0.52, 0.014], [0.58, 0]],
          marks: m => m.band(0.55, 1.05, -0.56, 0.5, 'rgba(232,220,130,.45)'),
        }),
        nheonhat: () => ({
          up: [[-0.51, 0.02], [-0.47, -0.02], [-0.36, -0.055], [-0.2, -0.085], [0.05, -0.08], [0.25, -0.05], [0.39, -0.025]],
          lo: [[-0.51, 0.02], [-0.515, 0.045], [-0.44, 0.09], [-0.28, 0.125], [-0.14, 0.115], [0.05, 0.075], [0.25, 0.045], [0.39, 0.025]],
          tail: { l: 0.13, h: 0.085, n: 1.12 },
          fins: [[1, -0.15, -0.1, [0.05, 0.075, 0.03], { rays: 3 }], [-1, -0.1, 0.385, [0.04, 0.07, 0.07, 0.065, 0.055, 0.045], { rays: 28, lean: 0.5 }]],
          pel: [[-0.13, 0.06]],
          pec: [-0.25, 0.76, 0.12, { a0: 0, a1: 0.8 }],
          eye: [-0.4, 0.17, 0.016, '#e8d080'],
          gill: 0,
          marks: m => {
            m.specks(18, 31, -0.3, 0.36, 0.05, 0.75, 0.024, 'rgba(40,40,24,.32)');
            m.band(0.78, 1.05, -0.5, -0.1, 'rgba(250,246,220,.6)');
          },
          skin: c => line(c, '#1e1e14', 0.012, -0.518, 0.034, -0.45, 0.055, -0.375, 0.045),
          barb: [[-0.48, 0.0, -0.6, -0.08, -0.7, 0.01, 0.009], [-0.47, 0.085, -0.52, 0.13, -0.57, 0.14, 0.007]],
        }),
        sakuramasu: () => trout({
          up: [[-0.5, 0.0], [-0.45, -0.05], [-0.34, -0.1], [-0.14, -0.145], [0.08, -0.12], [0.26, -0.058], [0.34, -0.048]],
          lo: [[-0.5, 0.0], [-0.475, 0.04], [-0.34, 0.1], [-0.14, 0.14], [0.08, 0.112], [0.26, 0.054], [0.34, 0.048]],
          tail: { l: 0.18, h: 0.16, n: 0.6 },
          marks: m => {
            m.scales(0.017, '#b86a84', { a: 0.22 });
            // cherry clouds of the spawning dress
            [-0.17, -0.07, 0.03, 0.13, 0.23].forEach((x, i) => {
              m.bar(x, 0.03 - i * 0.002, 'rgba(226,52,98,.36)', { q0: 0.2, q1: 0.92, pt: 0.7, b: 0.016 });
              m.bar(x, 0.017, 'rgba(226,52,98,.45)', { q0: 0.28, q1: 0.85, pt: 0.6, b: 0.016 });
            });
            m.specks(26, 12, -0.4, 0.3, 0.02, 0.2, 0.008, 'rgba(60,30,50,.85)');
          },
          mouth: [],
          skin: c => {
            line(c, '#5a2a3e', 0.013, -0.505, 0.0, -0.44, 0.045, -0.385, 0.036);
          },
        }),
        ogon: () => koi({
          marks: m => {
            m.scales(0.034, '#b8780a', { a: 0.55, x0: -0.25, lit: 0.6 });
            m.band(0.05, 0.4, -0.25, 0.33, 'rgba(255,255,220,.28)');
          },
        }),
        kohaku: () => koi({
          marks: m => {
            // red on the head (not over the nose) and steps along the back
            m.c.fillStyle = '#e8301a';
            [[-0.335, 0.12, 0.065, 0.07], [-0.13, 0.12, 0.09, 0.085], [-0.07, 0.3, 0.06, 0.05], [0.12, 0.14, 0.075, 0.075], [0.29, 0.3, 0.035, 0.04]].forEach(([x, q, r, z]) => m.spot(x, q, r, '#e8301a', z));
            m.scales(0.034, '#c8a49a', { a: 0.4, x0: -0.25 });
          },
        }),
        itou: sp => trout({
          up: [[-0.52, 0.0], [-0.47, -0.035], [-0.36, -0.066], [-0.14, -0.105], [0.1, -0.095], [0.29, -0.052], [0.37, -0.046]],
          lo: [[-0.52, 0.0], [-0.51, 0.03], [-0.38, 0.076], [-0.14, 0.108], [0.1, 0.095], [0.29, 0.05], [0.37, 0.046]],
          tail: { l: 0.17, h: 0.16, n: 0.68, col: '#c8402a', tip: '#ff8a5a' },
          fins: [[1, -0.05, 0.09, [0.09, 0.105, 0.075, 0.03], { col: '#5a5a5a', tip: '#e8805a' }], [-1, 0.16, 0.26, [0.1, 0.075, 0.03], { tip: '#ff9a6a' }]],
          adip: [0.26, 0.042, '#e0583a'],
          pel: [[0.06, 0.1, { tip: '#ff9a6a' }]],
          pec: [-0.28, 0.82, 0.13, { tip: '#ff9a6a' }],
          eye: [-0.415, 0.3, 0.021, '#ffd23a'],
          gill: -0.29,
          mouth: [],
          marks: m => {
            m.scales(0.014, '#2a4a5a', { a: 0.2 });
            m.wash(0.6, 1.05, -0.26, 0.38, '#f0907a', 'l', 0.2);
            m.specks(80, 23, -0.48, 0.36, 0.03, 0.56, 0.0085, 'rgba(16,28,40,.88)');
          },
          // a long jaw that reaches behind the eye, full of small teeth
          skin: c => {
            line(c, '#2a1418', 0.017, -0.522, 0.008, -0.45, 0.045, -0.365, 0.042);
            teeth(c, -0.51, 0.01, -0.385, 0.036, 9, 0.013, 1);
          },
        }),
        medaka: () => ({
          up: [[-0.44, -0.045], [-0.38, -0.07], [-0.2, -0.082], [0, -0.078], [0.18, -0.055], [0.28, -0.045]],
          lo: [[-0.44, -0.045], [-0.43, 0.0], [-0.34, 0.07], [-0.18, 0.105], [0, 0.085], [0.18, 0.045], [0.28, 0.04]],
          tail: { l: 0.18, h: 0.11, n: 0.98, a: 0.85, ta: 0.6 },
          fins: [[1, 0.13, 0.2, [0.07, 0.08, 0.05], { a: 0.85, ta: 0.6, rays: 4 }], [-1, -0.02, 0.2, [0.09, 0.085, 0.08, 0.07], { rays: 13, a: 0.85, ta: 0.6, lean: 0.35 }]],
          pel: [[-0.1, 0.05]],
          pec: [-0.2, 0.42, 0.1, { a0: -0.5, a1: 0.35 }],
          eye: [-0.335, 0.36, 0.056, '#d8f0ff'],
          mouth: [[-0.442, -0.042, -0.41, -0.015, 0.009]],
          gill: -0.225,
          marks: m => {
            m.scales(0.028, '#d8843a', { a: 0.35, x0: -0.2 });
            m.stripe(0.45, 0.004, -0.2, 0.28, 'rgba(180,100,40,.6)');
            m.spot(-0.18, 0.7, 0.045, 'rgba(255,255,255,.55)', 0.03);
          },
        }),
        tanago: () => koi({
          up: [[-0.42, 0.01], [-0.38, -0.05], [-0.28, -0.14], [-0.1, -0.205], [0.08, -0.16], [0.23, -0.06], [0.3, -0.045]],
          lo: [[-0.42, 0.01], [-0.4, 0.045], [-0.28, 0.13], [-0.1, 0.185], [0.08, 0.145], [0.23, 0.055], [0.3, 0.045]],
          tail: { l: 0.17, h: 0.14, n: 0.5, col: '#b8a0b8', m: (c, x, y) => dot(c, x + 0.07, y, 0.09, 0.022, '#e83a4a') },
          fins: [[1, -0.08, 0.15, [0.11, 0.12, 0.1, 0.06], { rays: 10, col: '#7a7a9a', tip: '#e87a8a' }], [-1, 0.0, 0.18, [0.09, 0.1, 0.08, 0.05], { rays: 9, col: '#e84a5a', tip: '#ffffff', edge: '#ffffff', ew: 0.009 }]],
          pel: [[-0.1, 0.085, { col: '#e84a5a', tip: '#ffffff' }]],
          pec: [-0.2, 0.7, 0.09, { col: '#e8b0c0' }],
          eye: [-0.32, 0.4, 0.034, '#ff6a4a'],
          mouth: [[-0.42, 0.014, -0.39, 0.028, 0.009]],
          gill: -0.21,
          barb: [],
          marks: m => {
            m.scales(0.032, '#4a5a9a', { a: 0.45, x0: -0.2 });
            m.wash(0.6, 1.05, -0.4, 0.16, '#f8688a', 'r', 0.2);
            m.stripe(0.5, 0.013, 0.0, 0.31, '#18a8c8');
          },
        }),
        // ---- the Nile
        rophinin: () => cichlid({
          tail: { l: 0.17, h: 0.13, n: 0.95, col: '#8a8a80', tip: '#d88a8a', m: (c, x) => [0.035, 0.065, 0.095, 0.125, 0.155].forEach(d => { c.fillStyle = 'rgba(44,48,54,.75)'; c.fillRect(x + d, -0.2, 0.012, 0.4); }) },
          fins: [[1, -0.24, 0.24, [0.06, 0.085, 0.09, 0.09, 0.14, 0.05], { rays: 16, jag: 0.28, lean: 0.7, col: '#6a746a', tip: '#a88a84', edge: 'rgba(40,40,46,.6)', ew: 0.007 }], [-1, 0.03, 0.23, [0.05, 0.08, 0.13, 0.04], { rays: 8, lean: 0.7, col: '#6a746a', tip: '#a88a84' }]],
          pec: [-0.2, 0.62, 0.15, { a0: -0.15, a1: 0.5, col: '#c89a94' }],
          eye: [-0.335, 0.34, 0.032, '#e8b04a'],
          marks: m => {
            m.scales(0.034, '#5a6a4c', { a: 0.45, x0: -0.2 });
            [-0.18, -0.1, -0.02, 0.06, 0.14, 0.21, 0.275].forEach(x => m.bar(x, 0.014, 'rgba(50,62,56,.42)', { q0: 0.08, q1: 0.85, pt: 0.5 }));
            m.spot(-0.212, 0.45, 0.014, 'rgba(20,24,24,.75)');
          },
        }),
        hongnin: () => ({
          up: [[-0.47, 0.0], [-0.42, -0.05], [-0.3, -0.1], [-0.1, -0.135], [0.1, -0.105], [0.26, -0.052], [0.33, -0.045]],
          lo: [[-0.47, 0.0], [-0.44, 0.04], [-0.3, 0.1], [-0.1, 0.13], [0.1, 0.1], [0.26, 0.048], [0.33, 0.045]],
          tail: { l: 0.18, h: 0.165, n: 0.38, m: (c, x, y) => dot(c, x, y, 0.045, 0.035, '#1c222c') },
          fins: [[1, -0.03, 0.08, [0.13, 0.1, 0.03], { col: '#b8a090' }], [-1, 0.1, 0.24, [0.09, 0.055, 0.025], { rays: 9 }]],
          adip: [0.22, 0.036],
          pel: [[-0.05, 0.09]],
          pec: [-0.24, 0.78, 0.1],
          eye: [-0.375, 0.38, 0.042, '#ff7a3a'],
          mouth: [[-0.47, 0.004, -0.425, 0.024, 0.009]],
          gill: -0.25,
          marks: m => {
            m.scales(0.036, '#6a7a8a', { a: 0.4, x0: -0.24, lit: 0.5 });
            m.spot(-0.21, 0.36, 0.013, 'rgba(30,36,46,.7)', 0.022);
            m.spot(0.315, 0.5, 0.036, '#1c222c', 0.028);
          },
        }),
        trenin: () => ({
          up: [[-0.53, 0.01], [-0.49, -0.025], [-0.38, -0.05], [-0.22, -0.068], [0.05, -0.068], [0.25, -0.05], [0.38, -0.035]],
          lo: [[-0.53, 0.01], [-0.525, 0.035], [-0.42, 0.06], [-0.25, 0.085], [0.0, 0.075], [0.25, 0.05], [0.38, 0.035]],
          tail: { l: 0.13, h: 0.085, n: 1.28 },
          fins: [[1, -0.18, 0.365, [0.03, 0.06, 0.065, 0.065, 0.06, 0.045], { rays: 32, lean: 0.5, edge: '#a89a70', ew: 0.007 }], [-1, -0.02, 0.365, [0.03, 0.055, 0.055, 0.055, 0.04], { rays: 26, lean: 0.5 }]],
          pel: [[-0.06, 0.055]],
          pec: [-0.27, 0.78, 0.1, { a0: 0.1, a1: 0.8 }],
          eye: [-0.44, 0.2, 0.014, '#e8d080'],
          gill: 0,
          marks: m => {
            m.band(0, 0.55, -0.53, -0.26, 'rgba(30,30,24,.4)');
            line(m.c, 'rgba(20,20,16,.7)', 0.008, -0.27, m.y(-0.27, 0.05), -0.235, m.y(-0.24, 0.4), -0.28, m.y(-0.28, 0.75));
            m.specks(16, 19, -0.2, 0.36, 0.1, 0.65, 0.022, 'rgba(36,36,26,.3)');
            m.band(0.74, 1.05, -0.53, 0.2, 'rgba(250,246,226,.55)');
          },
          skin: c => line(c, '#1c1c16', 0.011, -0.532, 0.022, -0.47, 0.042, -0.42, 0.034),
          barb: [[-0.505, -0.012, -0.54, -0.09, -0.6, -0.12, 0.008], [-0.525, 0.015, -0.62, -0.02, -0.73, 0.03, 0.009], [-0.51, 0.035, -0.58, 0.09, -0.65, 0.12, 0.008], [-0.485, 0.045, -0.51, 0.11, -0.56, 0.16, 0.008]],
        }),
        ancat: () => eel({
          wave: x => -0.04 * Math.sin((x + 0.45) * 6.4) * Math.min(1, (x + 0.6) * 2),
          up: [[-0.5, 0.025], [-0.47, -0.025], [-0.38, -0.056], [-0.15, -0.064], [0.1, -0.055], [0.3, -0.04], [0.38, -0.038]],
          lo: [[-0.5, 0.025], [-0.48, 0.045], [-0.36, 0.055], [-0.15, 0.06], [0.1, 0.052], [0.3, 0.04], [0.38, 0.038]],
          tail: { l: 0.15, h: 0.085, n: 0.92, m: (c, x) => [0.04, 0.08, 0.12].forEach(d => { c.fillStyle = 'rgba(120,76,28,.55)'; c.fillRect(x + d, -0.2, 0.014, 0.4); }) },
          fins: [[1, -0.08, 0.04, [0.075, 0.075, 0.035]], [-1, 0.15, 0.22, [0.055, 0.045, 0.02]]],
          pel: [[-0.02, 0.055]],
          pec: [-0.34, 0.82, 0.085],
          eye: [-0.41, 0.16, 0.024, '#fff0b0'],
          mouth: [],
          marks: m => {
            for (let i = 0; i < 11; i++) m.spot(-0.32 + i * 0.065, 0.5, 0.021, 'rgba(120,72,24,.85)', 0.018);
            for (let i = 0; i < 13; i++) m.spot(-0.34 + i * 0.055, 0.08, 0.016, 'rgba(120,72,24,.65)', 0.011);
            line(m.c, 'rgba(110,64,20,.8)', 0.01, -0.41, m.y(-0.41, 0.2), -0.44, m.y(-0.44, 0.4), -0.475, m.y(-0.475, 0.6));
          },
          barb: [[-0.5, 0.03, -0.535, 0.04, -0.555, 0.07, 0.007], [-0.49, 0.045, -0.51, 0.07, -0.525, 0.1, 0.007], [-0.475, 0.05, -0.48, 0.08, -0.485, 0.105, 0.006]],
        }),
        muivoi: sp => ({
          up: [[-0.4, -0.01], [-0.36, -0.055], [-0.26, -0.095], [-0.06, -0.115], [0.12, -0.09], [0.24, -0.03], [0.34, -0.018]],
          lo: [[-0.4, -0.01], [-0.395, 0.025], [-0.34, 0.07], [-0.24, 0.1], [-0.05, 0.115], [0.12, 0.085], [0.24, 0.026], [0.34, 0.018]],
          tail: { l: 0.17, h: 0.13, n: 0.3 },
          fins: [[1, 0.03, 0.22, [0.13, 0.08, 0.05, 0.03], { rays: 10, lean: 0.5 }], [-1, 0.0, 0.22, [0.13, 0.08, 0.055, 0.03], { rays: 11, lean: 0.5 }]],
          pel: [[-0.12, 0.06]],
          pec: [-0.22, 0.6, 0.12, { a0: -0.3, a1: 0.45 }],
          eye: [-0.32, 0.36, 0.021, '#c8d0f0'],
          mouth: [[-0.402, 0.0, -0.375, 0.008, 0.008]],
          gill: -0.225,
          tone: [0.1, 0.5, 1],
          marks: m => {
            m.specks(60, 27, -0.36, 0.3, 0.05, 0.95, 0.005, 'rgba(210,200,240,.35)');
            // the two pale brackets between back and belly fins
            line(m.c, 'rgba(244,240,255,.92)', 0.012, 0.045, m.y(0.045, 0.08), 0.0, m.y(0, 0.5), 0.035, m.y(0.035, 0.92));
            line(m.c, 'rgba(244,240,255,.92)', 0.012, 0.13, m.y(0.13, 0.06), 0.165, m.y(0.15, 0.5), 0.12, m.y(0.12, 0.94));
          },
          // the feeler grows from the chin, not the nose
          over: c => {
            const S = through([[-0.385, 0.022], [-0.45, 0.035], [-0.52, 0.06], [-0.575, 0.11]], 40).map((p, i) => ({ ...p, w: lerp(0.026, 0.014, i / 39) }));
            strip(c, S, -1, 1);
            c.fillStyle = sp.top;
            c.fill();
            dot(c, S[39].x, S[39].y, 0.0145, 0.0145, sp.top);
            strip(c, S, 0.1, 0.7);
            c.fillStyle = rgba(sp.body, 0.8);
            c.fill();
          },
        }),
        lonnguoc: () => ({
          up: [[-0.45, 0.05], [-0.4, -0.02], [-0.3, -0.1], [-0.13, -0.155], [0.08, -0.11], [0.23, -0.055], [0.3, -0.05]],
          lo: [[-0.45, 0.05], [-0.44, 0.085], [-0.34, 0.12], [-0.12, 0.14], [0.08, 0.105], [0.23, 0.05], [0.3, 0.045]],
          tail: { l: 0.19, h: 0.16, n: 0.38, m: (c, x, y) => { for (let i = 0; i < 16; i++) dot(c, x + 0.03 + (i % 4) * 0.045, y - 0.12 + Math.floor(i / 4) * 0.075, 0.012, 0.012, 'rgba(60,38,24,.7)'); } },
          fins: [[1, -0.15, -0.03, [0.2, 0.13, 0.05], { lean: 0.5, rays: 6 }], [1, 0.03, 0.24, [0.03, 0.065, 0.065, 0.02], { rays: 1, ray: 0, lean: 0.4 }], [-1, 0.09, 0.19, [0.08, 0.06, 0.02]]],
          pel: [[-0.02, 0.09]],
          pec: [-0.24, 0.72, 0.15, { a0: 0.05, a1: 0.55 }],
          eye: [-0.315, 0.32, 0.036, '#f0d080'],
          gill: 0,
          marks: m => {
            m.specks(34, 33, -0.4, 0.28, 0.05, 0.95, 0.017, 'rgba(66,40,24,.75)');
          },
          skin: c => {
            line(c, '#3a2418', 0.01, -0.45, 0.07, -0.42, 0.088, -0.385, 0.085);
            line(c, 'rgba(50,30,18,.6)', 0.009, -0.21, -0.12, -0.185, 0.0, -0.23, 0.12);
          },
          barb: [[-0.44, 0.06, -0.53, 0.03, -0.62, 0.09, 0.008], [-0.425, 0.09, -0.46, 0.15, -0.53, 0.19, 0.007], [-0.395, 0.1, -0.41, 0.15, -0.45, 0.2, 0.007]],
        }),
        trekinh: () => ({
          up: [[-0.47, 0.0], [-0.42, -0.05], [-0.3, -0.085], [-0.1, -0.09], [0.12, -0.068], [0.28, -0.035], [0.37, -0.025]],
          lo: [[-0.47, 0.0], [-0.45, 0.03], [-0.33, 0.085], [-0.18, 0.09], [0.05, 0.062], [0.28, 0.032], [0.37, 0.025]],
          tail: { l: 0.16, h: 0.12, n: 0.35, a: 0.6, ta: 0.35 },
          fins: [[-1, -0.12, 0.35, [0.06, 0.07, 0.06, 0.05, 0.03], { rays: 26, a: 0.55, ta: 0.35, lean: 0.4 }]],
          adip: [0.24, 0.022],
          pec: [-0.28, 0.62, 0.1, { a0: 0, a1: 0.55 }],
          eye: [-0.385, 0.42, 0.036, '#e8f8ff'],
          mouth: [[-0.47, 0.006, -0.43, 0.018, 0.008]],
          gill: 0,
          glass: 0.42,
          tone: [0.02, 0.4, 1],
          // see-through: the backbone, the ribs and the silver sac of organs
          marks: m => {
            const c = m.c;
            m.line(0.4, -0.3, 0.37, '#f4ffff', 0.012);
            for (let i = 0; i < 20; i++) {
              const x = -0.24 + i * 0.03;
              line(c, 'rgba(240,255,255,.7)', 0.0045, x, m.y(x, 0.4), x + 0.012, m.y(x, 0.25), x + 0.026, m.y(x, 0.08));
              line(c, 'rgba(240,255,255,.7)', 0.0045, x, m.y(x, 0.4), x + 0.012, m.y(x, 0.7), x + 0.026, m.y(x, 0.94));
            }
            m.spot(-0.27, 0.64, 0.075, 'rgba(236,246,255,.95)', 0.045);
            m.spot(-0.31, 0.68, 0.03, 'rgba(255,120,120,.75)', 0.024);
          },
          bcol: '#c8f0fa',
          barb: [[-0.46, -0.005, -0.52, -0.05, -0.59, -0.05, 0.005], [-0.465, 0.01, -0.54, 0.01, -0.61, 0.045, 0.005], [-0.45, 0.028, -0.5, 0.07, -0.55, 0.1, 0.005], [-0.435, 0.036, -0.46, 0.08, -0.49, 0.12, 0.005]],
        }),
        nocnin: sp => puffer({
          up: [[-0.47, -0.02], [-0.44, -0.06], [-0.34, -0.11], [-0.12, -0.13], [0.12, -0.1], [0.28, -0.05], [0.35, -0.045]],
          lo: [[-0.47, -0.02], [-0.45, 0.02], [-0.36, 0.1], [-0.14, 0.15], [0.1, 0.1], [0.27, 0.042], [0.35, 0.038]],
          tail: { l: 0.18, h: 0.1, n: 1.2, col: '#ff8a2a', tip: '#ffb04a' },
          fins: [[1, 0.13, 0.21, [0.07, 0.11, 0.06], { rays: 5, lean: 0.8 }], [-1, 0.15, 0.22, [0.06, 0.095, 0.05], { rays: 5, lean: 0.8 }]],
          eye: [-0.3, 0.2, 0.04, '#ff3a2a'],
          marks: m => {
            // the long yellow lines of the lined puffer
            m.band(0.66, 1.05, -0.47, 0.35, '#fff6d8');
            [[0.32, -0.22, 0.0], [0.47, -0.22, 0.0], [0.62, -0.26, 0.0], [0.76, -0.24, -0.03]].forEach(([q, x, dq], i) => {
              m.stripe(q, 0.0085, x, 0.3 - i * 0.03, '#4a3410', dq);
            });
            [-0.12, 0.0, 0.1, 0.24].forEach(x => m.bar(x, 0.026, 'rgba(74,52,16,.7)', { q1: 0.3, pt: 0.6 }));
          },
          skin: c => {
            dot(c, -0.462, -0.004, 0.026, 0.032, '#e8c890');
            dot(c, -0.476, -0.004, 0.013, 0.019, '#ffffff');
            line(c, '#5a4030', 0.005, -0.49, -0.004, -0.475, -0.001, -0.455, -0.004);
          },
        }),
        buomphi: () => ({
          up: [[-0.44, -0.05], [-0.38, -0.075], [-0.2, -0.085], [0.02, -0.075], [0.18, -0.05], [0.26, -0.042]],
          lo: [[-0.44, -0.05], [-0.44, 0.0], [-0.36, 0.07], [-0.2, 0.105], [0.0, 0.08], [0.18, 0.04], [0.26, 0.036]],
          tail: { l: 0.26, h: 0.13, n: 1.35, p: 1, rays: 9, ray: 0.4, m: (c, x) => [0.05, 0.1, 0.15].forEach(d => { c.fillStyle = 'rgba(70,44,20,.4)'; c.fillRect(x + d, -0.2, 0.014, 0.4); }) },
          fins: [[1, 0.13, 0.2, [0.06, 0.07, 0.03], { rays: 4 }], [-1, 0.04, 0.2, [0.05, 0.11, 0.09, 0.04], { rays: 8 }]],
          eye: [-0.355, 0.32, 0.034, '#f0d080'],
          gill: -0.24,
          marks: m => {
            m.scales(0.034, '#5a3a1a', { a: 0.4, x0: -0.23 });
            [-0.28, -0.14, 0.0, 0.14].forEach(x => m.bar(x, 0.022, 'rgba(76,46,20,.55)', { q1: 0.95, pt: 0.6 }));
            m.bar(-0.36, 0.014, 'rgba(60,36,16,.7)', { pt: 1 });
          },
          skin: c => line(c, '#3a2410', 0.012, -0.444, -0.042, -0.43, 0.0, -0.375, 0.022),
          // long separate belly rays like legs, breast fins spread like butterfly wings
          under: c => [[-0.12, 0.09, -0.12, 0.2, -0.2, 0.33], [-0.11, 0.09, -0.08, 0.22, -0.1, 0.36], [-0.1, 0.09, -0.02, 0.2, 0.02, 0.34], [-0.09, 0.09, 0.02, 0.17, 0.11, 0.27]].forEach(p => whisker(c, '#c8a468', 0.008, ...p)),
          over: c => {
            const m = (x, y, a0, a1, l, k) => {
              fan(c, x, y, a0, a1, u => l * (0.62 + 0.38 * Math.sin(u * 2.5 + 0.3)), '#a87a3a', { n: 9, tip: '#f0d49a', notch: 0.1, ta: 0.9 });
              for (let r = 1; r < 5; r++) for (let i = 0; i < 5; i++) {
                const a = lerp(a0, a1, 0.12 + i * 0.19);
                dot(c, x + Math.cos(a) * l * r * 0.17, y + Math.sin(a) * l * r * 0.17, 0.009, 0.009, 'rgba(74,44,18,.75)');
              }
            };
            m(-0.2, -0.01, -1.45, -0.25, 0.36);
          },
        }),
        caphoi: () => eel({
          wave: x => 0.05 * Math.sin((x + 0.4) * 5.4) * Math.min(1, (x + 0.6) * 2),
          up: [[-0.53, 0.01], [-0.5, -0.03], [-0.42, -0.062], [-0.2, -0.09], [0.08, -0.08], [0.32, -0.045], [0.5, -0.014], [0.58, 0]],
          lo: [[-0.53, 0.01], [-0.515, 0.04], [-0.42, 0.072], [-0.2, 0.09], [0.08, 0.075], [0.32, 0.04], [0.5, 0.012], [0.58, 0]],
          fins: [[1, -0.02, 0.57, [0.01, 0.04, 0.055, 0.06, 0.055, 0.03], { rays: 26, lean: 0.7 }], [-1, 0.2, 0.57, [0.015, 0.045, 0.055, 0.03], { rays: 16, lean: 0.7 }]],
          pec: 0,
          eye: [-0.445, 0.3, 0.019, '#e8c868'],
          mouth: [[-0.532, 0.016, -0.455, 0.036, 0.01]],
          marks: m => {
            m.scales(0.02, '#4a4a2a', { a: 0.25, x0: -0.36, lit: 0.12 });
            m.specks(34, 41, -0.48, 0.5, 0.04, 0.9, 0.024, 'rgba(48,46,26,.6)');
          },
          // thread-like limbs, the mark of the African lungfish
          over: (c, g) => {
            line(c, 'rgba(60,54,30,.6)', 0.009, -0.375, g.y(-0.375, 0.2), -0.35, g.y(-0.35, 0.55), -0.385, g.y(-0.38, 0.9));
            [[-0.35, 0.7, -0.33, 0.24, -0.21, 0.27], [0.16, 0.9, 0.17, 0.19, 0.27, 0.23]].forEach(([x, q, a, b, d, e]) => whisker(c, '#8a8450', 0.012, x, g.y(x, q), a, b, d, e));
          },
        }),
        vuocnin: () => ({
          up: [[-0.49, 0.055], [-0.44, 0.0], [-0.36, -0.045], [-0.27, -0.13], [-0.12, -0.185], [0.08, -0.145], [0.25, -0.068], [0.32, -0.06]],
          lo: [[-0.49, 0.055], [-0.505, 0.08], [-0.42, 0.115], [-0.28, 0.14], [-0.1, 0.145], [0.1, 0.115], [0.25, 0.06], [0.32, 0.055]],
          tail: { l: 0.16, h: 0.13, n: 1.25 },
          fins: [[1, -0.17, 0.03, [0.09, 0.15, 0.1, 0.03], { rays: 7, jag: 0.35, lean: 0.35, ray: 0.45 }], [1, 0.05, 0.23, [0.08, 0.1, 0.09, 0.04], { rays: 9 }], [-1, 0.1, 0.22, [0.09, 0.09, 0.04], { rays: 6 }]],
          pel: [[-0.16, 0.12]],
          pec: [-0.2, 0.66, 0.12],
          eye: [-0.375, 0.27, 0.03, '#ffd23a'],
          mouth: [[-0.497, 0.062, -0.365, 0.085, 0.013]],
          gill: -0.215,
          marks: m => {
            m.scales(0.029, '#54687a', { a: 0.42, x0: -0.2, lit: 0.45 });
            m.line(0.32, -0.2, 0.32, 'rgba(50,66,82,.6)', 0.006);
          },
        }),
        hosongnin: () => trout({
          up: [[-0.5, -0.005], [-0.44, -0.045], [-0.34, -0.085], [-0.14, -0.118], [0.08, -0.1], [0.26, -0.05], [0.34, -0.043]],
          lo: [[-0.5, -0.005], [-0.5, 0.03], [-0.42, 0.065], [-0.3, 0.1], [-0.12, 0.112], [0.08, 0.092], [0.26, 0.046], [0.34, 0.043]],
          tail: { l: 0.2, h: 0.18, n: 0.32, col: '#e8461a', tip: '#ff8a3a', edge: '#2a1a1a', ew: 0.01 },
          fins: [[1, -0.03, 0.08, [0.13, 0.09, 0.02], { col: '#8a7a7a', tip: '#e8704a' }], [-1, 0.13, 0.24, [0.1, 0.055, 0.02]]],
          adip: [0.215, 0.034, '#3a3a44'],
          pel: [[-0.02, 0.09]],
          pec: [-0.26, 0.8, 0.12],
          eye: [-0.385, 0.32, 0.029, '#ffb02a'],
          mouth: [],
          gill: -0.255,
          marks: m => {
            m.scales(0.026, '#5a6a76', { a: 0.3, x0: -0.24, lit: 0.5 });
            // black pinstripes run along the scale rows
            for (let i = 0; i < 7; i++) m.line(0.14 + i * 0.1, -0.23, 0.34, 'rgba(24,30,38,.8)', 0.0065);
          },
          // huge interlocking teeth, seen even with the mouth shut
          skin: c => {
            poly(c, '#3a1420', -0.507, -0.004, -0.44, 0.016, -0.378, 0.024, -0.4, 0.052, -0.46, 0.056, -0.5, 0.034);
            teeth(c, -0.505, 0.002, -0.395, 0.024, 5, 0.036, 1);
            teeth(c, -0.495, 0.032, -0.385, 0.044, 5, 0.032, -1);
          },
        }),
        tredien: () => ({
          up: [[-0.47, 0.02], [-0.45, -0.04], [-0.36, -0.1], [-0.16, -0.125], [0.08, -0.12], [0.25, -0.075], [0.32, -0.062]],
          lo: [[-0.47, 0.02], [-0.45, 0.07], [-0.34, 0.12], [-0.14, 0.135], [0.08, 0.12], [0.25, 0.07], [0.32, 0.058]],
          tail: { l: 0.15, h: 0.115, n: 1.28, col: '#e8909a', tip: '#ffd8d0', m: (c, x) => { c.fillStyle = 'rgba(50,34,50,.7)'; c.fillRect(x + 0.03, -0.2, 0.03, 0.4); } },
          fins: [[1, 0.13, 0.24, [0.03, 0.07, 0.06, 0.02], { ray: 0, col: '#d8909a', lean: 0.5 }], [-1, 0.1, 0.23, [0.04, 0.075, 0.04], { col: '#e8909a', tip: '#ffd8d0' }]],
          pel: [[-0.0, 0.075, { col: '#e8a0a8' }]],
          pec: [-0.25, 0.7, 0.1, { col: '#e8a0a8' }],
          eye: [-0.375, 0.3, 0.017, '#a8d8f0'],
          gill: 0,
          marks: m => {
            m.specks(30, 51, -0.34, 0.24, 0.04, 0.72, 0.019, 'rgba(60,42,58,.75)');
            m.bar(0.27, 0.022, 'rgba(50,34,50,.75)', { pt: 1 });
          },
          skin: c => {
            line(c, '#f0a8a8', 0.026, -0.465, 0.03, -0.42, 0.05, -0.385, 0.045);
            line(c, '#4a2a38', 0.009, -0.474, 0.03, -0.42, 0.05, -0.375, 0.044);
          },
          barb: [[-0.46, 0.0, -0.54, -0.05, -0.61, -0.02, 0.01, '#e8b0b0'], [-0.455, 0.06, -0.52, 0.12, -0.6, 0.12, 0.009, '#e8b0b0'], [-0.42, 0.085, -0.45, 0.15, -0.51, 0.19, 0.009, '#e8b0b0']],
          over: c => {
            bolt(c, [[-0.1, -0.17], [-0.05, -0.24], [-0.02, -0.2], [0.04, -0.31]], 0.011);
            bolt(c, [[-0.06, 0.18], [-0.1, 0.24], [-0.05, 0.24], [-0.09, 0.32]], 0.01);
          },
        }),
        rongoc: () => cichlid({
          up: [[-0.46, 0.015], [-0.41, -0.045], [-0.31, -0.115], [-0.12, -0.16], [0.08, -0.14], [0.25, -0.07], [0.31, -0.06]],
          lo: [[-0.46, 0.015], [-0.43, 0.055], [-0.3, 0.115], [-0.1, 0.15], [0.08, 0.125], [0.25, 0.065], [0.31, 0.06]],
          tail: { l: 0.17, h: 0.12, n: 1.22, m: (c, x, y) => { for (let i = 0; i < 16; i++) dot(c, x + 0.04 + (i % 4) * 0.034, y - 0.075 + Math.floor(i / 4) * 0.05 + (i % 2) * 0.014, 0.0075, 0.0075, '#7af0ff'); } },
          fins: [[1, -0.22, 0.24, [0.045, 0.065, 0.07, 0.075, 0.13, 0.04], { rays: 15, jag: 0.18, lean: 0.75, m: (c, lo, hi) => { for (let i = 0; i < 22; i++) { const a = 3 + i * 2; dot(c, lerp(lo[a][0], hi[a][0], 0.5), lerp(lo[a][1], hi[a][1], 0.35 + (i % 2) * 0.35), 0.007, 0.007, '#7af0ff'); } } }], [-1, 0.03, 0.23, [0.05, 0.07, 0.12, 0.04], { rays: 8, lean: 0.75 }]],
          eye: [-0.345, 0.36, 0.032, '#ffd84a'],
          marks: m => {
            const R = rnd(77);
            for (let i = 0; i < 12; i++) for (let j = 0; j < 7; j++) if (R() > 0.12) m.spot(-0.4 + i * 0.06 + (j % 2) * 0.03, 0.1 + j * 0.135, 0.0085, '#6aecff');
            m.spot(-0.235, 0.42, 0.024, '#241018');
            m.spot(0.02, 0.42, 0.034, '#241018', 0.036);
            m.spot(0.29, 0.45, 0.017, '#241018', 0.022);
          },
        }),
        mormyr: () => koi({
          up: [[-0.47, 0.035], [-0.42, -0.03], [-0.31, -0.1], [-0.1, -0.175], [0.08, -0.135], [0.25, -0.06], [0.32, -0.05]],
          lo: [[-0.47, 0.035], [-0.44, 0.07], [-0.31, 0.12], [-0.1, 0.14], [0.08, 0.115], [0.25, 0.052], [0.32, 0.048]],
          tail: { l: 0.19, h: 0.17, n: 0.4, col: '#e0903a', tip: '#f0b86a' },
          fins: [[1, -0.1, 0.05, [0.19, 0.12, 0.06], { col: '#9a9a5a', tip: '#c8a04a', lean: 0.4 }], [-1, 0.12, 0.21, [0.11, 0.07, 0.03], { col: '#f0902a', tip: '#ffc06a' }]],
          pel: [[-0.06, 0.1, { col: '#f0902a', tip: '#ffc06a' }]],
          pec: [-0.24, 0.84, 0.12, { col: '#f0902a', tip: '#ffc06a', a0: 0.1, a1: 0.95 }],
          eye: [-0.37, 0.36, 0.027, '#f0c050'],
          mouth: [[-0.468, 0.045, -0.425, 0.068]],
          marks: m => m.scales(0.036, '#6a7a3a', { a: 0.5, x0: -0.25, lit: 0.5 }),
        }),
        // ---- Loch Ness
        tuesuoi: () => ({
          up: [[-0.46, 0.0], [-0.42, -0.045], [-0.3, -0.08], [-0.1, -0.09], [0.12, -0.072], [0.28, -0.042], [0.34, -0.038]],
          lo: [[-0.46, 0.0], [-0.44, 0.03], [-0.3, 0.078], [-0.1, 0.092], [0.12, 0.068], [0.28, 0.04], [0.34, 0.038]],
          tail: { l: 0.16, h: 0.115, n: 0.52, col: '#c8b48a', tip: '#e8d8b0' },
          fins: [[1, -0.0, 0.09, [0.095, 0.085, 0.04], { col: '#b8a878' }], [-1, 0.08, 0.17, [0.08, 0.065, 0.02], { col: '#e8705a' }]],
          pel: [[-0.04, 0.07, { col: '#e8604a' }]],
          pec: [-0.26, 0.75, 0.085, { col: '#e8604a' }],
          eye: [-0.365, 0.4, 0.034, '#f4e8a0'],
          mouth: [[-0.46, 0.006, -0.42, 0.022, 0.009]],
          gill: -0.265,
          marks: m => {
            m.wash(0.7, 1.05, -0.44, 0.24, '#e83c3c', 'r', 0.2);
            for (let i = 0; i < 12; i++) m.spot(-0.24 + i * 0.05, 0.42, 0.021, 'rgba(40,52,24,.85)', 0.026 - i * 0.0008);
            m.stripe(0.24, 0.005, -0.3, 0.33, 'rgba(240,220,120,.7)');
            m.spot(0.325, 0.5, 0.015, '#20280f');
          },
        }),
        cagai: () => ({
          up: [[-0.45, 0.0], [-0.4, -0.05], [-0.28, -0.1], [-0.08, -0.115], [0.12, -0.07], [0.26, -0.02], [0.36, -0.016]],
          lo: [[-0.45, 0.0], [-0.44, 0.03], [-0.32, 0.09], [-0.12, 0.11], [0.1, 0.07], [0.26, 0.02], [0.36, 0.016]],
          tail: { l: 0.12, h: 0.075, n: 1.12 },
          fins: [[1, 0.1, 0.24, [0.08, 0.06, 0.02], { rays: 7 }], [-1, 0.12, 0.24, [0.07, 0.05, 0.02], { rays: 6 }]],
          pec: [-0.17, 0.55, 0.095, { a0: -0.5, a1: 0.5, col: '#c8e0e0' }],
          eye: [-0.34, 0.36, 0.042, '#3ad8e8'],
          mouth: [[-0.45, 0.002, -0.415, 0.014, 0.009]],
          gill: -0.225,
          tone: [0.06, 0.42, 1],
          marks: m => {
            m.wash(0.52, 1.05, -0.46, 0.1, '#f03022', 'r', 0.2);
            // the armour plates along the side
            for (let i = 0; i < 13; i++) {
              const x = -0.17 + i * 0.042;
              m.bar(x, 0.013, 'rgba(226,244,244,.5)', { q0: 0.22, q1: 0.8, pt: 0.9, b: 0.008 });
              m.bar(x + 0.018, 0.004, 'rgba(40,70,84,.6)', { q0: 0.2, q1: 0.82, pt: 1, b: 0.008 });
            }
          },
          // three free spines on the back, one at the belly
          under: (c, g) => {
            [[-0.19, 0.12], [-0.07, 0.14], [0.065, 0.06]].forEach(([x, l]) => {
              const y = g.y(x, 0) + 0.015;
              poly(c, '#9ac0c8', x + 0.01, y - 0.01, x + 0.06, y, x + 0.02 + l * 0.3, y - l * 0.55);
              poly(c, '#dff0f0', x - 0.013, y, x + 0.014, y, x + l * 0.35, y - l);
            });
            poly(c, '#ff8a6a', -0.1, 0.095, -0.07, 0.095, -0.02, 0.2);
          },
        }),
        hoinau: () => trout({
          up: [[-0.49, 0], [-0.44, -0.05], [-0.34, -0.1], [-0.14, -0.14], [0.08, -0.12], [0.26, -0.065], [0.34, -0.055]],
          lo: [[-0.49, 0], [-0.46, 0.04], [-0.34, 0.095], [-0.14, 0.13], [0.08, 0.112], [0.26, 0.06], [0.34, 0.055]],
          tail: { l: 0.15, h: 0.13, n: 0.9 },
          adip: [0.22, 0.04, '#e0582a'],
          marks: m => {
            m.specks(34, 61, -0.4, 0.28, 0.05, 0.45, 0.0115, '#2c1a10', 'rgba(255,236,190,.75)');
            m.specks(12, 64, -0.22, 0.32, 0.48, 0.68, 0.011, '#e0301a', 'rgba(255,240,205,.9)');
          },
        }),
        chehong: () => koi({
          up: [[-0.45, 0.01], [-0.41, -0.05], [-0.3, -0.115], [-0.1, -0.17], [0.08, -0.13], [0.25, -0.056], [0.32, -0.045]],
          lo: [[-0.45, 0.01], [-0.43, 0.045], [-0.3, 0.115], [-0.1, 0.155], [0.08, 0.12], [0.25, 0.052], [0.32, 0.045]],
          tail: { l: 0.18, h: 0.155, n: 0.42 },
          fins: [[1, -0.06, 0.06, [0.14, 0.11, 0.05]], [-1, 0.1, 0.22, [0.1, 0.075, 0.03], { rays: 7 }]],
          pel: [[-0.07, 0.095]],
          pec: [-0.24, 0.8, 0.1],
          eye: [-0.355, 0.4, 0.034, '#ff3a2a'],
          mouth: [[-0.45, 0.016, -0.415, 0.032]],
          gill: -0.24,
          barb: [],
          marks: m => m.scales(0.034, '#5a3a7a', { a: 0.5, x0: -0.23, lit: 0.5 }),
        }),
        chamho: () => trout({
          tail: { l: 0.17, h: 0.145, n: 0.52, col: '#6a6a5a', tip: '#e8784a' },
          fins: [[1, -0.1, 0.05, [0.075, 0.1, 0.07, 0.03], { col: '#3a5a50', tip: '#6a8a78' }], [-1, 0.12, 0.22, [0.09, 0.065, 0.025], { col: '#f04a1a' }]],
          pel: [[0, 0.09, { col: '#f04a1a' }]],
          pec: [-0.27, 0.8, 0.11, { col: '#f04a1a' }],
          tone: [0.06, 0.36, 0.7],
          marks: m => {
            m.wash(0.58, 1.05, -0.46, 0.35, '#ff4a18', 'l', 0.06);
            m.specks(30, 71, -0.28, 0.33, 0.2, 0.66, 0.0125, 'rgba(255,206,180,.95)');
          },
          over: (c, g) => [[0.0, 0.03, 0.082], [0.125, 0.042, 0.086]].forEach(([x, d, l]) => line(c, '#ffffff', 0.011, x, g.y(x, 1), x + d * 0.4, g.y(x, 1) + l * 0.55, x + d, g.y(x, 1) + l)),
        }),
        ferox: () => trout({
          up: [[-0.5, -0.005], [-0.45, -0.052], [-0.34, -0.1], [-0.14, -0.14], [0.08, -0.12], [0.26, -0.066], [0.34, -0.056]],
          lo: [[-0.5, -0.005], [-0.515, 0.0], [-0.495, 0.042], [-0.36, 0.095], [-0.14, 0.135], [0.08, 0.115], [0.26, 0.062], [0.34, 0.056]],
          tail: { l: 0.16, h: 0.15, n: 0.9 },
          adip: [0.22, 0.046, '#b0582a'],
          eye: [-0.385, 0.3, 0.028, '#ffb02a'],
          mouth: [],
          marks: m => {
            m.scales(0.016, '#4a3214', { a: 0.25 });
            m.specks(52, 81, -0.42, 0.31, 0.04, 0.68, 0.0125, '#1c100a', 'rgba(244,214,150,.55)');
          },
          // the hooked jaw (kype) of an old cannibal trout
          skin: c => {
            line(c, '#22120a', 0.019, -0.507, 0.008, -0.43, 0.05, -0.345, 0.04);
            teeth(c, -0.49, 0.012, -0.365, 0.04, 7, 0.019, 1);
            poly(c, '#c89a52', -0.515, 0.02, -0.495, 0.03, -0.512, -0.028);
          },
        }),
        vuocsoc: () => ({
          up: [[-0.46, 0.02], [-0.41, -0.035], [-0.3, -0.105], [-0.13, -0.165], [0.06, -0.125], [0.23, -0.055], [0.31, -0.045]],
          lo: [[-0.46, 0.02], [-0.45, 0.05], [-0.33, 0.105], [-0.12, 0.13], [0.08, 0.1], [0.23, 0.05], [0.31, 0.045]],
          tail: { l: 0.17, h: 0.13, n: 0.66, col: '#e8481a', tip: '#ff7a3a' },
          fins: [[1, -0.2, 0.04, [0.09, 0.14, 0.12, 0.08, 0.02], { rays: 11, jag: 0.3, col: '#8a8a5a', tip: '#a8a474', lean: 0.35, m: (c, lo) => dot(c, 0.035, lo[42][1] - 0.035, 0.022, 0.024, '#14160c') }], [1, 0.06, 0.2, [0.08, 0.09, 0.06, 0.02], { rays: 8, col: '#a8a060', tip: '#c8b870' }], [-1, 0.09, 0.19, [0.09, 0.08, 0.03]]],
          pel: [[-0.17, 0.11]],
          pec: [-0.22, 0.7, 0.1, { col: '#e8a84a' }],
          eye: [-0.355, 0.33, 0.034, '#f0b83a'],
          mouth: [[-0.462, 0.026, -0.385, 0.05]],
          gill: -0.225,
          marks: m => {
            m.scales(0.02, '#4a5418', { a: 0.25 });
            [-0.17, -0.09, -0.01, 0.07, 0.15, 0.225].forEach((x, i) => m.bar(x, i % 2 ? 0.013 : 0.021, 'rgba(38,50,18,.88)', { q1: 0.78, pt: 0.2 }));
          },
        }),
        bongsuoi: () => ({
          up: [[-0.47, 0.055], [-0.43, -0.015], [-0.34, -0.08], [-0.2, -0.105], [0.02, -0.075], [0.22, -0.035], [0.32, -0.03]],
          lo: [[-0.47, 0.055], [-0.46, 0.09], [-0.36, 0.115], [-0.2, 0.115], [0.02, 0.085], [0.22, 0.045], [0.32, 0.038]],
          tail: { l: 0.14, h: 0.085, n: 1.25, m: (c, x) => [0.04, 0.075, 0.11].forEach(d => { c.fillStyle = 'rgba(40,28,16,.5)'; c.fillRect(x + d, -0.2, 0.013, 0.4); }) },
          fins: [[1, -0.16, -0.04, [0.04, 0.06, 0.05, 0.02], { rays: 6, jag: 0.15 }], [1, -0.02, 0.25, [0.06, 0.09, 0.085, 0.07, 0.03], { rays: 14, m: (c, lo, hi) => { for (let i = 0; i < 7; i++) poly(c, 'rgba(50,34,18,.4)', ...lo[4 + i * 6], ...hi[4 + i * 6], ...hi[6 + i * 6], ...lo[6 + i * 6]); } }], [-1, 0.02, 0.24, [0.05, 0.065, 0.06, 0.03], { rays: 11 }]],
          eye: [-0.335, 0.13, 0.032, '#e8a03a'],
          gill: 0,
          marks: m => {
            [-0.12, 0.03, 0.17, 0.28].forEach(x => m.bar(x, 0.034, 'rgba(46,32,18,.6)', { q1: 0.8, pt: 0.5 }));
            m.specks(34, 91, -0.44, 0.3, 0.05, 0.75, 0.012, 'rgba(46,32,18,.6)');
          },
          skin: c => {
            line(c, '#2c1e12', 0.013, -0.474, 0.066, -0.42, 0.085, -0.345, 0.07);
            line(c, '#e8d0a0', 0.005, -0.21, 0.02, -0.19, 0.012, -0.175, 0.0);
          },
          // huge fan-shaped breast fins it rests on
          over: c => {
            fan(c, -0.21, 0.055, -0.15, 1.35, u => 0.2 * (0.78 + 0.22 * Math.sin(u * 3)), '#a08048', { n: 10, tip: '#e0c890', notch: 0.14, ta: 0.95 });
            [0.075, 0.115, 0.155].forEach((r, i) => { for (let j = 0; j < 6; j++) { const a = 0.0 + j * 0.22; dot(c, -0.21 + Math.cos(a) * r, 0.055 + Math.sin(a) * r, 0.01, 0.007, 'rgba(60,40,20,.65)'); } });
          },
        }),
        hoidtd: () => trout({
          up: [[-0.5, 0.005], [-0.45, -0.035], [-0.34, -0.08], [-0.14, -0.125], [0.08, -0.108], [0.27, -0.045], [0.35, -0.038]],
          lo: [[-0.5, 0.005], [-0.47, 0.032], [-0.34, 0.082], [-0.14, 0.125], [0.08, 0.103], [0.27, 0.043], [0.35, 0.038]],
          tail: { l: 0.18, h: 0.155, n: 0.62 },
          eye: [-0.415, 0.38, 0.026, '#f4e8b0'],
          marks: m => {
            m.scales(0.017, '#6a8496', { a: 0.28, lit: 0.45 });
            // small x-shaped marks, only above the side line, and a few on the gill cover
            const R = rnd(101);
            for (let i = 0; i < 30; i++) {
              const x = lerp(-0.26, 0.3, R());
              const y = m.y(x, lerp(0.08, 0.42, R()));
              const r = 0.0085;
              line(m.c, '#1c2a34', 0.0055, x - r, y - r, x, y, x + r, y + r);
              line(m.c, '#1c2a34', 0.0055, x + r, y - r, x, y, x - r, y + r);
            }
            [[-0.33, 0.42], [-0.35, 0.58], [-0.31, 0.6]].forEach(([x, q]) => m.spot(x, q, 0.0095, '#1c2a34'));
          },
        }),
        giaptheph: sp => ({
          up: [[-0.56, 0.02], [-0.5, -0.004], [-0.4, -0.045], [-0.26, -0.085], [-0.06, -0.09], [0.16, -0.06], [0.32, -0.03], [0.4, -0.028]],
          lo: [[-0.56, 0.02], [-0.5, 0.035], [-0.4, 0.055], [-0.26, 0.085], [-0.06, 0.085], [0.16, 0.06], [0.32, 0.03], [0.4, 0.016]],
          // shark-like tail: the long upper lobe carries the spine
          tail: { l: 0.24, h: 0.17, l2: 0.12, h2: 0.12, n: 0.6, p: 1.5, cx: 0.35 },
          under: (c, g) => [[-0.3, 0.2, 0.0], [-0.31, 0.17, 0.35], [-0.32, 0.13, 0.7]].forEach(([x, l, d]) => veil(c, x, g.y(x, 0) + 0.02, -0.85 + d, l, 0.022, '#c82a44', { amp: 0.1, ph: 2.6, tip: '#ff7a8a', end: 0.7, lines: 1 })),
          fins: [[1, 0.17, 0.27, [0.1, 0.075, 0.02], { rays: 6 }], [-1, 0.19, 0.27, [0.085, 0.06, 0.02], { rays: 5 }]],
          pel: [[0.1, 0.075]],
          pec: [-0.26, 0.9, 0.15, { a0: 0.15, a1: 0.8 }],
          eye: [-0.4, 0.34, 0.018, '#7ae0ff'],
          gill: 0,
          marks: m => {
            m.band(0.72, 1.05, -0.56, 0.4, 'rgba(255,255,255,.4)');
            const c = m.c;
            // helmet of bony plates
            [[-0.5, 0.2, -0.42, 0.5, -0.3, 0.42], [-0.44, 0.1, -0.37, 0.25, -0.27, 0.16]].forEach(([a, b, d, e, x, f]) => line(c, 'rgba(40,50,70,.55)', 0.007, a, m.y(a, b), d, m.y(d, e), x, m.y(x, f)));
            line(c, 'rgba(40,50,70,.75)', 0.01, -0.29, m.y(-0.29, 0.05), -0.23, m.y(-0.24, 0.5), -0.29, m.y(-0.29, 0.9));
            m.specks(40, 7, -0.24, 0.36, 0.2, 0.42, 0.004, 'rgba(255,255,255,.5)');
          },
          // rows of diamond shields: back, side, belly
          skin: (c, g) => {
            const sh = (x, y, w, z) => {
              poly(c, '#5a677c', x - w, y, x, y - z, x + w * 1.25, y, x, y + z);
              poly(c, '#e8f0fc', x - w * 0.8, y, x, y - z * 0.85, x + w, y);
            };
            for (let i = 0; i < 15; i++) sh(-0.22 + i * 0.041, g.y(-0.22 + i * 0.041, 0.52), 0.015, 0.018 - i * 0.0006);
            for (let i = 0; i < 9; i++) sh(0.0 - 0.18 + i * 0.041, g.y(-0.18 + i * 0.041, 0.9), 0.014, 0.012);
            for (let i = 0; i < 10; i++) {
              const x = -0.25 + i * 0.043;
              const y = g.y(x, 0);
              poly(c, '#66748c', x - 0.022, y + 0.012, x + 0.004, y - 0.034, x + 0.028, y + 0.012);
              poly(c, '#eef4ff', x - 0.014, y + 0.006, x + 0.004, y - 0.03, x + 0.006, y + 0.008);
            }
            line(c, '#3a4458', 0.012, -0.44, 0.058, -0.42, 0.07, -0.395, 0.062);
          },
          bcol: '#e8eefa',
          barb: [[-0.51, 0.035, -0.515, 0.07, -0.505, 0.105, 0.007], [-0.495, 0.038, -0.495, 0.075, -0.482, 0.11, 0.007], [-0.48, 0.042, -0.475, 0.075, -0.462, 0.105, 0.007]],
        }),
        // ---- Tet: playful, but each reads as what its name says
        bongmai: () => ({
          up: [[-0.46, 0.03], [-0.42, -0.035], [-0.32, -0.085], [-0.14, -0.1], [0.08, -0.085], [0.24, -0.055], [0.3, -0.05]],
          lo: [[-0.46, 0.03], [-0.45, 0.07], [-0.34, 0.1], [-0.14, 0.105], [0.08, 0.085], [0.24, 0.052], [0.3, 0.05]],
          fins: [[1, -0.17, -0.04, [0.1, 0.12, 0.06], { rays: 5, jag: 0.2 }], [1, 0, 0.2, [0.08, 0.1, 0.1, 0.05], { rays: 8 }], [-1, 0.03, 0.2, [0.06, 0.085, 0.05], { rays: 7 }]],
          pel: [[-0.22, 0.08]],
          pec: [-0.2, 0.55, 0.11, { a0: -0.4, a1: 0.7 }],
          eye: [-0.335, 0.16, 0.04, '#fff0b0'],
          mouth: [[-0.464, 0.04, -0.385, 0.056, 0.011]],
          gill: -0.225,
          under: (c, g) => { for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.62; dotRot(c, 0.31 + Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.085, 0.052, a, i % 2 ? '#ffc82a' : '#ffdc4a'); } },
          marks: m => [[-0.12, 0.45, 0.05], [0.06, 0.62, 0.04], [0.19, 0.4, 0.034]].forEach(([x, q, r]) => flower(m.c, x, m.y(x, q), r, '#fff2a0', '#e8741a', x * 9)),
          over: c => { for (let i = 0; i < 6; i++) line(c, '#e8741a', 0.005, 0.31, 0, 0.33, (i - 2.5) * 0.008, 0.355, (i - 2.5) * 0.016); },
        }),
        hoadao: () => ({
          up: [[-0.45, 0.0], [-0.41, -0.055], [-0.29, -0.11], [-0.1, -0.13], [0.1, -0.09], [0.24, -0.04], [0.28, -0.035]],
          lo: [[-0.45, 0.0], [-0.43, 0.04], [-0.29, 0.11], [-0.1, 0.13], [0.1, 0.09], [0.24, 0.04], [0.28, 0.035]],
          fins: [],
          pec: 0,
          eye: [-0.345, 0.38, 0.04, '#ffe8f0'],
          mouth: [[-0.45, 0.006, -0.41, 0.024, 0.009]],
          gill: -0.235,
          under: c => {
            // tail and fins are petals with a notch
            [[0.28, 0, 0, 0.2], [0.27, -0.01, -0.75, 0.2], [0.27, 0.01, 0.75, 0.2], [-0.06, -0.1, -1.15, 0.14], [0.06, -0.085, -0.95, 0.11], [0.02, 0.1, 1.0, 0.11]].forEach(([x, y, a, l], i) => petal(c, x, y, a, l, i % 2 ? '#ff7aa8' : '#ff94ba'));
          },
          marks: m => {
            m.specks(5, 3, -0.2, 0.22, 0.2, 0.85, 0.012, '#fff0f6');
            flower(m.c, -0.04, m.y(-0.04, 0.5), 0.065, '#fff0f6', '#d8285a', 0.3);
            flower(m.c, 0.13, m.y(0.13, 0.42), 0.04, '#fff0f6', '#d8285a', 1);
          },
          over: c => petal(c, -0.2, 0.045, 0.45, 0.12, '#ff6a9a'),
        }),
        chepcon: sp => koi({
          up: [[-0.45, 0.02], [-0.42, -0.06], [-0.32, -0.125], [-0.13, -0.17], [0.06, -0.135], [0.22, -0.06], [0.29, -0.05]],
          lo: [[-0.45, 0.02], [-0.43, 0.07], [-0.32, 0.13], [-0.13, 0.16], [0.06, 0.125], [0.22, 0.055], [0.29, 0.05]],
          tail: { l: 0.2, h: 0.16, n: 0.5, tip: '#ffb04a' },
          eye: [-0.345, 0.38, 0.044, '#ffe08a'],
          marks: m => m.scales(0.04, '#c83a10', { a: 0.6, x0: -0.23, lit: 0.5 }),
        }),
        // the carp that carries the Kitchen Gods to heaven, in a mandarin hat
        ongtao: sp => koi({
          tail: { l: 0.2, h: 0.17, n: 0.45, tip: '#ffd86a' },
          eye: [-0.375, 0.38, 0.032, '#ffe08a'],
          marks: m => {
            m.scales(0.036, '#b0280a', { a: 0.6, x0: -0.25, lit: 0.55 });
            m.band(0.05, 0.4, -0.25, 0.33, 'rgba(255,220,120,.2)');
          },
          under: c => {
            // the hat's two wings
            [[-0.44, -0.16, 2.95], [-0.17, -0.21, -0.12]].forEach(([x, y, a]) => { dotRot(c, x, y, 0.105, 0.022, a, '#2a1a30'); dotRot(c, x, y, 0.08, 0.009, a, '#ffc83a'); });
          },
          over: c => {
            c.save();
            c.translate(-0.305, -0.125);
            c.rotate(-0.2);
            c.fillStyle = '#1c1226';
            c.beginPath();
            c.moveTo(-0.095, 0.012);
            c.quadraticCurveTo(-0.1, -0.07, -0.055, -0.075);
            c.quadraticCurveTo(-0.03, -0.135, 0.03, -0.125);
            c.quadraticCurveTo(0.1, -0.11, 0.09, 0.012);
            c.quadraticCurveTo(0, 0.04, -0.095, 0.012);
            c.fill();
            line(c, '#ffc83a', 0.014, -0.094, 0.002, 0, 0.03, 0.09, 0.002);
            line(c, '#ffc83a', 0.007, -0.056, -0.072, 0, -0.045, 0.066, -0.08);
            dot(c, 0, -0.03, 0.022, 0.022, '#ffd86a');
            dot(c, 0, -0.03, 0.014, 0.014, '#f0283a');
            c.restore();
          },
        }),
        cucvang: () => ({
          up: [[-0.45, 0.0], [-0.41, -0.055], [-0.29, -0.115], [-0.1, -0.14], [0.08, -0.1], [0.2, -0.05], [0.24, -0.045]],
          lo: [[-0.45, 0.0], [-0.43, 0.04], [-0.29, 0.115], [-0.1, 0.14], [0.08, 0.1], [0.2, 0.05], [0.24, 0.045]],
          fins: [[-1, 0.0, 0.13, [0.06, 0.08, 0.03]]],
          pec: [-0.2, 0.62, 0.11, { col: '#5ab04a', tip: '#a8e08a' }],
          eye: [-0.345, 0.38, 0.04, '#fff4c0'],
          mouth: [[-0.45, 0.006, -0.41, 0.024, 0.009]],
          gill: -0.23,
          // the tail is a whole marigold: rings of ruffled petals
          under: c => {
            [[0.15, 16, '#e8700a'], [0.12, 14, '#ff8a1a'], [0.088, 12, '#ffa42a'], [0.055, 9, '#ffc43a'], [0.026, 6, '#ffe06a']].forEach(([r, n, col], k) => {
              for (let i = 0; i < n; i++) dot(c, 0.33 + Math.cos((i / n) * TAU + k) * r, Math.sin((i / n) * TAU + k) * r, 0.034 - k * 0.002, 0.034 - k * 0.002, i % 2 ? col : shade2(col, 0.9));
            });
            for (let i = 0; i < 9; i++) dot(c, -0.1 + i * 0.024, -0.145 - Math.sin((i / 8) * Math.PI) * 0.045, 0.026, 0.028, i % 2 ? '#ff8a1a' : '#ffb02a');
          },
          marks: m => m.scales(0.036, '#e07a0a', { a: 0.55, x0: -0.22, lit: 0.5 }),
        }),
        cukieu: () => ({
          up: [[-0.42, 0.0], [-0.38, -0.075], [-0.26, -0.155], [-0.09, -0.165], [0.06, -0.095], [0.18, -0.038], [0.26, -0.028]],
          lo: [[-0.42, 0.0], [-0.39, 0.065], [-0.26, 0.155], [-0.09, 0.165], [0.06, 0.095], [0.18, 0.038], [0.26, 0.028]],
          fins: [],
          pec: [-0.13, 0.6, 0.11, { col: '#8ad06a', tip: '#d8f8b0' }],
          eye: [-0.3, 0.42, 0.038, '#f0ffd8'],
          mouth: [[-0.42, 0.008, -0.38, 0.024, 0.009]],
          gill: 0,
          tone: [0.0, 0.3, 0.9],
          // a pickled shallot: layered white bulb, green shoots for a tail, root hairs on the chin
          under: c => [[-0.5, 0.3], [-0.2, 0.33], [0.08, 0.3], [0.36, 0.27]].forEach(([a, l], i) => {
            const S = through([[0.22, 0], [0.22 + Math.cos(a) * l * 0.5, Math.sin(a) * l * 0.4], [0.22 + Math.cos(a) * l, Math.sin(a) * l * 1.15]], 30).map((p, j) => ({ ...p, w: 0.024 * Math.sin(0.5 + (j / 29) * 2.6) + 0.002 }));
            strip(c, S, -1, 1);
            c.fillStyle = i % 2 ? '#4aa83a' : '#74c850';
            c.fill();
          }),
          marks: m => {
            [0.12, 0.26, 0.42, 0.58, 0.74, 0.88].forEach(q => m.line(q, -0.36, 0.26, 'rgba(120,180,90,.5)', 0.006));
            const k = m.c.createLinearGradient(0.02, 0, 0.26, 0);
            k.addColorStop(0, 'rgba(120,200,80,0)');
            k.addColorStop(1, 'rgba(120,200,80,.9)');
            m.band(0, 1, 0.02, 0.27, k);
          },
          barb: [[-0.4, 0.05, -0.44, 0.08, -0.45, 0.12, 0.005, '#d8c89a'], [-0.385, 0.075, -0.41, 0.11, -0.41, 0.15, 0.005, '#d8c89a'], [-0.365, 0.1, -0.375, 0.14, -0.365, 0.175, 0.005, '#d8c89a']],
        }),
        hatdua: () => ({
          up: [[-0.44, 0.0], [-0.38, -0.06], [-0.2, -0.155], [0.0, -0.19], [0.16, -0.14], [0.22, -0.05], [0.23, -0.02]],
          lo: [[-0.44, 0.0], [-0.38, 0.06], [-0.2, 0.155], [0.0, 0.19], [0.16, 0.14], [0.22, 0.05], [0.23, 0.02]],
          tail: { l: 0.2, h: 0.15, n: 0.55 },
          fins: [[1, -0.06, 0.08, [0.06, 0.09, 0.05]], [-1, 0, 0.09, [0.05, 0.075, 0.03]]],
          pec: [-0.08, 0.62, 0.12],
          eye: [-0.27, 0.4, 0.038, '#ffe8c0'],
          mouth: [[-0.44, 0.006, -0.395, 0.022, 0.009]],
          gill: 0,
          // a dyed melon seed: flat drop, raised rim, a crack that shows the white kernel
          marks: m => {
            const c = m.c;
            c.save();
            c.translate(-0.07, 0);
            c.scale(0.82, 0.8);
            c.translate(0.07, 0);
            outline(c, m.g);
            c.restore();
            c.fillStyle = 'rgba(110,8,20,.35)';
            c.fill();
            c.strokeStyle = 'rgba(255,170,150,.6)';
            c.lineWidth = 0.009;
            c.stroke();
            line(c, '#5a0810', 0.03, 0.215, -0.02, 0.1, -0.012, -0.06, 0.0);
            line(c, '#fff4d8', 0.018, 0.215, -0.02, 0.12, -0.012, -0.02, -0.002);
            m.stripe(0.16, 0.012, -0.25, 0.08, 'rgba(255,220,210,.55)');
          },
        }),
        dongho: sp => koi({
          tail: { l: 0.21, h: 0.18, n: 0.45, col: '#2a8a5a', tip: '#7ac88a' },
          up: [[-0.47, 0.03], [-0.43, -0.05], [-0.33, -0.12], [-0.12, -0.19], [0.08, -0.155], [0.25, -0.07], [0.32, -0.055]],
          lo: [[-0.47, 0.03], [-0.44, 0.08], [-0.32, 0.135], [-0.12, 0.17], [0.08, 0.135], [0.25, 0.06], [0.32, 0.055]],
          eye: [-0.36, 0.38, 0.038, '#fff4d8'],
          gloss: 0.04,
          marks: m => {
            // woodblock print: flat mineral colours, every scale carved, black key lines
            m.band(0, 0.42, -0.25, 0.33, '#d8482a');
            m.band(0.42, 0.56, -0.25, 0.33, '#f0a83a');
            m.band(0, 1, -0.47, -0.27, 'rgba(232,150,50,.55)');
            m.scales(0.05, '#2a1a14', { a: 0.95, x0: -0.24, lit: 0.25 });
            line(m.c, '#2a1a14', 0.014, -0.275, m.y(-0.27, 0.06), -0.2, m.y(-0.22, 0.5), -0.285, m.y(-0.28, 0.95));
          },
          skin: (c, g) => {
            outline(c, g);
            c.strokeStyle = '#2a1a14';
            c.lineWidth = 0.013;
            c.stroke();
          },
          bcol: '#2a1a14',
        }),
        // ---- the Galaxy: small fish of the night sky
        saonho: () => ({
          up: [[-0.4, 0.0], [-0.36, -0.05], [-0.24, -0.1], [-0.06, -0.11], [0.12, -0.07], [0.24, -0.03], [0.26, -0.028]],
          lo: [[-0.4, 0.0], [-0.37, 0.045], [-0.24, 0.1], [-0.06, 0.11], [0.12, 0.07], [0.24, 0.03], [0.26, 0.028]],
          fins: [],
          pec: 0,
          eye: [-0.24, 0.44, 0.042, '#fffbe0'],
          mouth: [[-0.375, 0.03, -0.32, 0.05, 0.01]],
          gill: 0,
          // a five-pointed star with a fish tail
          under: c => {
            star5(c, -0.13, 0, 0.36, 0.2, Math.PI, '#ffb82a');
            star5(c, -0.13, 0, 0.32, 0.175, Math.PI, '#ffe46a');
            star5(c, -0.15, -0.02, 0.2, 0.12, Math.PI, '#fff2a0');
                        [[-0.26, 0.055], [-0.08, 0.09]].forEach(([x, y]) => dot(c, x, y, 0.03, 0.018, 'rgba(255,120,90,.45)'));
            fan(c, 0.06, 0, -0.62, 0.62, u => 0.32 * (0.72 + 0.28 * Math.abs(u * 2 - 1)), '#ffa82a', { n: 8, tip: '#fff0a0', notch: 0.05, ta: 0.95, ray: 0.5, root: 0.05 });
            star5(c, -0.13, 0, 0.32, 0.175, Math.PI, '#ffe46a');
            star5(c, -0.15, -0.02, 0.2, 0.12, Math.PI, '#fff2a0');
          },
          bare: 1,
          marks: () => 0,
          gloss: 0,
        }),
        buitrang: () => ({
          up: [[-0.44, 0.0], [-0.4, -0.045], [-0.28, -0.085], [-0.1, -0.095], [0.1, -0.07], [0.27, -0.035], [0.32, -0.03]],
          lo: [[-0.44, 0.0], [-0.42, 0.03], [-0.28, 0.08], [-0.1, 0.095], [0.1, 0.068], [0.27, 0.034], [0.32, 0.03]],
          fins: [[-1, 0.06, 0.16, [0.06, 0.05, 0.02]]],
          pec: [-0.22, 0.7, 0.09],
          eye: [-0.34, 0.4, 0.036, '#fff8d0'],
          mouth: [[-0.44, 0.006, -0.405, 0.02, 0.008]],
          gill: -0.245,
          // crescent moon for a tail, another on the back, moondust behind
          under: c => {
            moon(c, 0.42, 0, 0.13, 0.07, '#f4f0c8');
            c.save();
            c.translate(-0.03, -0.12);
            c.rotate(-1.2);
            moon(c, 0, 0, 0.075, 0.035, '#fff8d8');
            c.restore();
            [[0.56, -0.14, 0.012], [0.62, 0.02, 0.009], [0.57, 0.15, 0.011], [0.66, -0.07, 0.007], [0.66, 0.11, 0.007]].forEach(([x, y, r]) => dot(c, x, y, r, r, '#e8ecff'));
          },
          marks: m => {
            m.specks(16, 5, -0.2, 0.28, 0.12, 0.85, 0.009, 'rgba(255,255,255,.9)');
            [[-0.12, 0.55, 0.024], [0.03, 0.4, 0.018], [0.13, 0.62, 0.014]].forEach(([x, q, r]) => { m.spot(x, q, r, 'rgba(120,132,180,.55)'); m.spot(x + 0.004, q + 0.03, r * 0.72, 'rgba(200,210,240,.8)'); });
          },
        }),
        thienthach: () => ({
          up: [[-0.46, 0.04], [-0.43, -0.05], [-0.37, -0.105], [-0.27, -0.115], [-0.18, -0.165], [-0.06, -0.14], [0.03, -0.15], [0.13, -0.09], [0.2, -0.085], [0.27, -0.045]],
          lo: [[-0.46, 0.04], [-0.44, 0.085], [-0.34, 0.11], [-0.26, 0.15], [-0.12, 0.13], [-0.02, 0.15], [0.1, 0.09], [0.18, 0.09], [0.27, 0.045]],
          tail: { l: 0.18, h: 0.13, n: 0.8, col: '#ff6a1a', tip: '#ffd23a' },
          fins: [[1, -0.1, 0.03, [0.08, 0.11, 0.05], { rays: 5, jag: 0.25, tip: '#ffd23a' }], [-1, 0.03, 0.14, [0.06, 0.08, 0.03], { rays: 5, tip: '#ffd23a' }]],
          pec: [-0.2, 0.62, 0.12, { a0: -0.4, a1: 0.7, tip: '#ffd23a' }],
          eye: [-0.33, 0.2, 0.042, '#ffe08a'],
          mouth: [[-0.465, 0.05, -0.38, 0.066, 0.012]],
          gill: 0,
          marks: m => {
            // cratered rock with glowing cracks
            [[-0.24, 0.72, 0.034], [-0.09, 0.3, 0.044], [0.04, 0.68, 0.032], [0.12, 0.3, 0.024], [-0.39, 0.72, 0.018], [-0.17, 0.12, 0.02], [0.2, 0.55, 0.017]].forEach(([x, q, r]) => { m.spot(x, q, r, 'rgba(40,28,44,.65)', r * 0.85); m.c.strokeStyle = 'rgba(232,212,220,.6)'; m.c.lineWidth = 0.006; m.c.beginPath(); m.c.arc(x, m.y(x, q), r * 0.95, 0.4, 2.4); m.c.stroke(); });
            [[-0.02, 0.95, 0.0, 0.8, -0.04, 0.62], [0.17, 0.95, 0.13, 0.75, 0.16, 0.6], [-0.3, 0.05, -0.26, 0.25, -0.27, 0.42]].forEach(([a, b, d, e, x, f]) => line(m.c, '#ff8a3a', 0.009, a, m.y(a, b), d, m.y(d, e), x, m.y(x, f)));
          },
        }),
        neonsao: () => ({
          ...SPEC.neon(),
          tail: undefined,
          marks: m => {
            m.band(0.56, 0.92, -0.06, 0.33, '#a83af0');
            m.stripe(0.4, 0.027, -0.45, 0.32, '#2ad0ff');
            m.stripe(0.37, 0.013, -0.44, 0.3, '#e0ffff');
          },
          under: c => comet(c, 0.28, ['#5af0ff', '#8a9aff', '#e0ffff']),
        }),
        duoisao: () => ({
          up: [[-0.45, 0.0], [-0.41, -0.05], [-0.29, -0.095], [-0.1, -0.11], [0.1, -0.075], [0.25, -0.03], [0.29, -0.026]],
          lo: [[-0.45, 0.0], [-0.43, 0.035], [-0.29, 0.09], [-0.1, 0.108], [0.1, 0.072], [0.25, 0.03], [0.29, 0.026]],
          fins: [[1, -0.1, 0.05, [0.11, 0.1, 0.04]], [-1, 0.04, 0.15, [0.075, 0.06, 0.02]]],
          pel: [[-0.08, 0.075]],
          pec: [-0.22, 0.7, 0.1],
          eye: [-0.345, 0.4, 0.038, '#fff0a0'],
          mouth: [[-0.45, 0.006, -0.412, 0.022, 0.009]],
          gill: -0.24,
          under: c => { star5(c, 0.41, 0, 0.17, 0.08, 0, '#ffb02a'); star5(c, 0.41, 0, 0.14, 0.064, 0, '#ffe48a'); },
          marks: m => [[-0.15, 0.4, 0.03], [-0.02, 0.62, 0.024], [0.08, 0.36, 0.022], [0.18, 0.55, 0.016]].forEach(([x, q, r]) => star5(m.c, x, m.y(x, q), r, r * 0.46, x * 7, '#fff0a0')),
        }),
        bang: () => ({
          up: [[-0.45, 0.0], [-0.4, -0.06], [-0.28, -0.11], [-0.1, -0.115], [0.08, -0.08], [0.22, -0.04], [0.28, -0.03]],
          lo: [[-0.45, 0.0], [-0.42, 0.045], [-0.28, 0.105], [-0.1, 0.112], [0.08, 0.078], [0.22, 0.038], [0.28, 0.03]],
          fins: [],
          pec: [-0.2, 0.65, 0.1],
          eye: [-0.34, 0.4, 0.038, '#e8ffff'],
          mouth: [[-0.45, 0.006, -0.41, 0.022, 0.009]],
          gill: 0,
          // ice crystals on the back, a frozen comet tail
          under: c => {
            comet(c, 0.22, ['#c8f8ff', '#8ae0ff', '#ffffff']);
            [[-0.2, -0.09, -1.9, 0.12], [-0.11, -0.1, -1.55, 0.17], [-0.01, -0.09, -1.2, 0.14], [0.08, -0.07, -0.95, 0.1], [-0.03, 0.09, 1.3, 0.09]].forEach(([x, y, a, l]) => shard(c, x, y, a, l));
          },
          marks: m => {
            [[-0.28, 0.1, -0.2, 0.5, -0.27, 0.95], [-0.1, 0.0, -0.05, 0.4, -0.13, 0.9], [0.08, 0.05, 0.1, 0.5, 0.04, 0.95]].forEach(([a, b, d, e, x, f]) => poly(m.c, 'rgba(255,255,255,.4)', a, m.y(a, b), d, m.y(d, e), x, m.y(x, f)));
            h.flake(m.c, -0.02, m.y(-0.02, 0.5), 0.045);
          },
        }),
      };
      // the sakura spirit: a true koi whose fins are petals
      SPEC.koianhdao = () => koi({
        up: [[-0.47, 0.035], [-0.42, -0.04], [-0.32, -0.1], [-0.13, -0.155], [0.05, -0.125], [0.18, -0.055], [0.24, -0.04]],
        lo: [[-0.47, 0.035], [-0.43, 0.08], [-0.32, 0.125], [-0.13, 0.145], [0.05, 0.11], [0.18, 0.045], [0.24, 0.035]],
        tail: undefined,
        fins: [],
        pel: [],
        pec: 0,
        eye: [-0.365, 0.38, 0.032, '#ff6a9a'],
        under: c => {
          [[-1.0, 0.27], [1.0, 0.27], [-0.5, 0.37], [0.5, 0.37], [0, 0.38]].forEach(([a, l], i) => petal(c, 0.21, 0, a, l, i > 3 ? '#ffc0d6' : i > 1 ? '#ffaeca' : '#ff9ac0', '#fff2f7'));
          [[-0.2, -0.12, -1.35, 0.16], [-0.1, -0.13, -1.1, 0.19], [0.0, -0.11, -0.85, 0.17], [0.09, -0.08, -0.65, 0.13]].forEach(([x, y, a, l], i) => petal(c, x, y, a, l, i % 2 ? '#ffb4ce' : '#ff9ec2', '#fff2f7'));
          petal(c, -0.06, 0.12, 1.05, 0.14, '#ff9ec2', '#fff2f7');
          petal(c, 0.1, 0.07, 0.9, 0.13, '#ff9ec2', '#fff2f7');
        },
        marks: m => {
          m.scales(0.032, '#f090b4', { a: 0.4, x0: -0.24, lit: 0.6 });
          m.wash(0, 0.35, -0.28, 0.24, '#ff9cc0', 'lr', 0.12);
          [[-0.16, 0.3, 0.075], [0.02, 0.42, 0.06], [0.14, 0.32, 0.04], [-0.07, 0.74, 0.035]].forEach(([x, q, z], i) => flower(m.c, x, m.y(x, q), z, '#ff6a9a', '#d8386a', i));
        },
        over: c => {
          petal(c, -0.24, 0.085, 0.75, 0.18, '#ff9ec2', '#fff2f7');
          dot(c, -0.35, 0.055, 0.024, 0.013, 'rgba(255,90,140,.45)');
          line(c, '#7a4a3a', 0.013, -0.345, -0.08, -0.29, -0.16, -0.19, -0.2);
          flower(c, -0.325, -0.115, 0.066, '#ff6a9a', '#d8386a', 0.4);
          flower(c, -0.2, -0.2, 0.045, '#ffb0cc', '#d8386a', 1.1);
        },
        bcol: '#ff9ac0',
      });
      // the dromedary of the Nile: one hump under a woven saddle cloth, long neck, split lip, long lashes, fish tail
      SPEC.lacda = sp => ({
        up: [[-0.3, 0.03], [-0.25, -0.045], [-0.16, -0.075], [-0.08, -0.18], [0.0, -0.23], [0.08, -0.17], [0.15, -0.065], [0.24, -0.035], [0.29, -0.03]],
        lo: [[-0.3, 0.03], [-0.28, 0.1], [-0.16, 0.165], [0.0, 0.17], [0.16, 0.115], [0.24, 0.045], [0.29, 0.035]],
        tail: { l: 0.2, h: 0.17, n: 0.62 },
        fins: [[-1, 0.08, 0.2, [0.07, 0.07, 0.03]]],
        pec: [-0.12, 0.72, 0.14],
        gill: 0,
        eye: [0, 0.5, 0.0001],
        under: () => 0,
        marks: m => {
          const c = m.c;
          m.wash(0, 0.3, -0.1, 0.1, '#b8824a', 'lr', 0.06);
          // woven cloth over the hump
          poly(c, '#d8344a', -0.105, -0.3, 0.095, -0.3, 0.115, 0.035, -0.115, 0.035);
          [[-0.03, '#ffd23a'], [-0.075, '#2a8a9a'], [-0.12, '#ffd23a'], [0.012, '#2a8a9a']].forEach(([y, col]) => line(c, col, 0.014, -0.12, y, 0, y + 0.014, 0.12, y));
          for (let i = 0; i < 5; i++) poly(c, '#fff4d0', -0.09 + i * 0.043, -0.052, -0.075 + i * 0.043, -0.066, -0.06 + i * 0.043, -0.052, -0.075 + i * 0.043, -0.038);
        },
        over: c => {
          for (let i = 0; i < 7; i++) { line(c, '#ffd23a', 0.009, -0.105 + i * 0.035, 0.035, -0.105 + i * 0.035, 0.05, -0.105 + i * 0.035, 0.066); dot(c, -0.105 + i * 0.035, 0.07, 0.01, 0.012, '#d8344a'); }
          const N = through([[-0.12, 0.04, 0.03], [-0.2, 0.07, 0.088], [-0.31, 0.105, 0.068], [-0.385, 0.03, 0.052], [-0.4, -0.08, 0.046], [-0.4, -0.15, 0.05]], 60);
          strip(c, N, -1, 1);
          c.fillStyle = sp.body;
          c.fill();
          for (let i = 0; i < 5; i++) { strip(c, N, -1, -0.3 - i * 0.14); c.fillStyle = rgba(sp.belly, 0.2); c.fill(); strip(c, N, 0.35 + i * 0.13, 1); c.fillStyle = rgba(sp.top, 0.13); c.fill(); }
          // shaggy throat
          for (let i = 0; i < 7; i++) { const [x, y] = off(at(N, 0.42 + i * 0.055), -0.95); poly(c, sp.top, x - 0.012, y - 0.01, x + 0.014, y - 0.004, x - 0.012, y + 0.032); }
          // ear, head, long muzzle
          dotRot(c, -0.352, -0.205, 0.032, 0.015, -0.7, sp.top);
          const k = c.createLinearGradient(0, -0.21, 0, -0.06);
          k.addColorStop(0, sp.body);
          k.addColorStop(1, '#f4d8a8');
          c.fillStyle = k;
          c.beginPath();
          c.moveTo(-0.35, -0.11);
          c.bezierCurveTo(-0.335, -0.2, -0.4, -0.225, -0.45, -0.205);
          c.bezierCurveTo(-0.5, -0.19, -0.545, -0.165, -0.572, -0.135);
          c.bezierCurveTo(-0.598, -0.1, -0.575, -0.065, -0.54, -0.07);
          c.bezierCurveTo(-0.5, -0.06, -0.43, -0.045, -0.4, -0.055);
          c.closePath();
          c.fill();
          [[-0.38, -0.215, 0.026], [-0.405, -0.225, 0.024], [-0.36, -0.2, 0.022]].forEach(([x, y, z]) => dot(c, x, y, z, z * 0.8, sp.top));
          line(c, '#7a4a2a', 0.009, -0.578, -0.098, -0.54, -0.082, -0.49, -0.092);
          line(c, '#7a4a2a', 0.007, -0.578, -0.098, -0.576, -0.115, -0.565, -0.128);
          line(c, '#7a4a2a', 0.009, -0.556, -0.142, -0.547, -0.136, -0.543, -0.126);
          line(c, '#3a2416', 0.012, -0.468, -0.152, -0.444, -0.132, -0.418, -0.152);
          [[-0.46, -0.143, -0.478, -0.127], [-0.446, -0.138, -0.455, -0.118], [-0.432, -0.141, -0.43, -0.12]].forEach(q => line(c, '#3a2416', 0.007, q[0], q[1], (q[0] + q[2]) / 2, q[3], q[2], q[3]));
          dot(c, -0.43, -0.098, 0.022, 0.013, 'rgba(255,110,110,.4)');
          // halter
          line(c, '#d8344a', 0.011, -0.5, -0.184, -0.49, -0.12, -0.5, -0.062);
          line(c, '#d8344a', 0.011, -0.495, -0.12, -0.43, -0.11, -0.352, -0.12);
          dot(c, -0.494, -0.12, 0.012, 0.012, '#ffd23a');
        },
      });
      const paddleFin = (c, x, y, a, l, w, col, tip) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        const k = c.createLinearGradient(0, 0, l, 0);
        k.addColorStop(0, col);
        k.addColorStop(1, tip);
        c.fillStyle = k;
        c.beginPath();
        c.moveTo(-0.01, -w * 0.4);
        c.bezierCurveTo(l * 0.4, -w * 0.95, l * 0.92, -w * 0.75, l, w * 0.12);
        c.bezierCurveTo(l * 0.8, w * 0.75, l * 0.35, w * 0.7, -0.01, w * 0.4);
        c.fill();
        for (let i = 0; i < 3; i++) line(c, 'rgba(255,255,255,.16)', 0.006, l * 0.18, (i - 1) * w * 0.2, l * 0.5, (i - 1) * w * 0.38, l * 0.84, (i - 1) * w * 0.25);
        c.restore();
      };
      const dotRot = (c, x, y, rx, ry, a, col) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        dot(c, 0, 0, rx, ry, col);
        c.restore();
      };
      const petal = (c, x, y, a, l, col, tip) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        const k = c.createLinearGradient(0, 0, l, 0);
        k.addColorStop(0, col);
        k.addColorStop(1, tip || col);
        c.fillStyle = k;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(l * 0.25, -l * 0.45, l * 0.8, -l * 0.5, l, -l * 0.12);
        c.lineTo(l * 0.88, 0);
        c.lineTo(l, l * 0.12);
        c.bezierCurveTo(l * 0.8, l * 0.5, l * 0.25, l * 0.45, 0, 0);
        c.fill();
        line(c, 'rgba(255,255,255,.5)', 0.005, l * 0.1, 0, l * 0.4, 0, l * 0.75, 0);
        line(c, 'rgba(255,255,255,.35)', 0.004, l * 0.1, 0, l * 0.4, -l * 0.12, l * 0.72, -l * 0.2);
        line(c, 'rgba(255,255,255,.35)', 0.004, l * 0.1, 0, l * 0.4, l * 0.12, l * 0.72, l * 0.2);
        c.restore();
      };
      const star5 = (c, x, y, R, r, a, col) => {
        c.fillStyle = c.strokeStyle = col;
        c.lineJoin = 'round';
        c.lineWidth = R * 0.14;
        c.beginPath();
        for (let i = 0; i < 10; i++) {
          const q = i % 2 ? r : R * 0.93;
          c.lineTo(x + Math.cos(a + (i * Math.PI) / 5) * q, y + Math.sin(a + (i * Math.PI) / 5) * q);
        }
        c.closePath();
        c.fill();
        c.stroke();
      };
      // a crescent whose horns point to the tail
      const moon = (c, x, y, R, d, col) => {
        c.fillStyle = col;
        c.beginPath();
        c.arc(x, y, R, 0.75, TAU - 0.75);
        c.quadraticCurveTo(x - R * 0.35 + d * 0.2, y, x + Math.cos(0.75) * R, y + Math.sin(0.75) * R);
        c.fill();
      };
      const shard = (c, x, y, a, l) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        poly(c, '#8ae0f8', 0, -l * 0.2, l * 0.75, -l * 0.17, l, 0, l * 0.75, l * 0.17, 0, l * 0.2);
        poly(c, '#f0ffff', 0, -l * 0.2, l * 0.75, -l * 0.17, l, 0, l * 0.1, -l * 0.02);
        c.restore();
      };
      const comet = (c, x, [a, b, d]) => {
        [[-0.3, 0.38, a], [0.3, 0.38, a], [-0.14, 0.46, b], [0.14, 0.46, b], [0, 0.5, d]].forEach(([k, l, col], i) => veil(c, x, 0, k, l, 0.04, col, { amp: 0.05, ph: i * 1.3, a: 0.95, end: 0.05, lines: 1 }));
      };

      // ------------------------------------------------------------ one-of-a-kind painters
      // ocellate river stingray, seen from above: round disc, eyes on top, a short stout tail with its sting
      function rbray(c, sp) {
        const X = -0.12;
        const S = through([[0.14, 0], [0.3, 0.02], [0.45, 0.0], [0.6, -0.05]], 40).map((p, i) => ({ ...p, w: lerp(0.05, 0.008, Math.pow(i / 39, 0.7)) }));
        ridge(c, S, 0.55, 1, () => 0.022, sp.top, { rays: 4, ray: 0 });
        strip(c, S, -1, 1);
        c.fillStyle = sp.body;
        c.fill();
        strip(c, S, 0.2, 1);
        c.fillStyle = rgba(sp.top, 0.5);
        c.fill();
        for (let i = 0; i < 8; i++) poly(c, '#f0dcb0', S[4 + i * 2].x - 0.006, S[4 + i * 2].y, S[4 + i * 2].x + 0.02, S[4 + i * 2].y - 0.004, S[4 + i * 2].x, S[4 + i * 2].y + 0.006);
        poly(c, '#fff4d8', 0.33, 0.012, 0.45, 0.028, 0.34, 0.03);
        // pelvic fins under the rim
        [-1, 1].forEach(d => fan(c, 0.12, d * 0.1, d * 0.05, d * 1.1, 0.14, sp.top, { n: 5, tip: sp.body }));
        const disc = k => {
          c.beginPath();
          c.moveTo(X - 0.33 * k, 0);
          c.bezierCurveTo(X - 0.33 * k, -0.24 * k, X - 0.14 * k, -0.345 * k, X + 0.05 * k, -0.33 * k);
          c.bezierCurveTo(X + 0.25 * k, -0.3 * k, X + 0.32 * k, -0.14 * k, X + 0.29 * k, 0);
          c.bezierCurveTo(X + 0.32 * k, 0.14 * k, X + 0.25 * k, 0.3 * k, X + 0.05 * k, 0.33 * k);
          c.bezierCurveTo(X - 0.14 * k, 0.345 * k, X - 0.33 * k, 0.24 * k, X - 0.33 * k, 0);
          c.closePath();
        };
        disc(1);
        c.fillStyle = sp.top;
        c.fill();
        c.strokeStyle = '#e0b070';
        c.lineWidth = 0.007;
        c.stroke();
        for (let i = 1; i < 9; i++) {
          disc(1 - i * 0.055);
          c.fillStyle = rgba(sp.body, 0.3);
          c.fill();
        }
        // spots: yellow-orange heart in a dark ring; small ones along the rim
        const o = (x, y, r) => {
          dot(c, x, y, r * 1.55, r * 1.55, '#1c120a');
          dot(c, x, y, r, r, '#ff9a2a');
          dot(c, x, y, r * 0.5, r * 0.5, '#ffe08a');
        };
        [[0.06, 0, 0.032], [-0.06, 0, 0.022], [0.0, 0.12, 0.03], [0.0, -0.12, 0.03], [-0.14, 0.14, 0.027], [-0.14, -0.14, 0.027], [0.1, 0.12, 0.026], [0.1, -0.12, 0.026], [-0.05, 0.21, 0.026], [-0.05, -0.21, 0.026], [0.07, 0.22, 0.023], [0.07, -0.22, 0.023], [-0.26, 0.17, 0.018], [-0.26, -0.17, 0.018], [0.0, 0.055, 0.016], [0.0, -0.055, 0.016]].forEach(q => o(...q));
        for (let i = 0; i < 26; i++) {
          const a = 0.35 + (i / 25) * (TAU - 0.7);
          const x = X + Math.cos(a) * 0.29;
          const y = Math.sin(a) * 0.292;
          dot(c, x, y, 0.014, 0.014, '#1c120a');
          dot(c, x, y, 0.008, 0.008, '#ffb04a');
        }
        dot(c, X - 0.06, -0.06, 0.16, 0.09, 'rgba(255,255,255,.08)');
        // eyes stand up, a breathing hole behind each
        [-1, 1].forEach(d => {
          dot(c, X - 0.1, d * 0.07, 0.022, 0.017, '#140c08');
          dot(c, X - 0.15, d * 0.068, 0.04, 0.035, sp.top);
          dot(c, X - 0.152, d * 0.068, 0.032, 0.028, '#c89a5a');
          eye(c, X - 0.155, d * 0.068, 0.021, '#ffd86a', false);
        });
      }

      // Namazu, the catfish whose thrashing shakes Japan, under the keystone (kaname-ishi) that pins him down
      function rbcat(c, sp) {
        const T = [[0, 0.075], [0.06, 0.13], [0.16, 0.172], [0.28, 0.17], [0.42, 0.13], [0.62, 0.085], [0.82, 0.05], [1, 0.024]];
        const S = spine(t => [lerp(-0.5, 0.46, t), 0.03 + 0.07 * Math.sin(t * 4.6 + 0.5) * t - 0.05 * t * t, prof(T, t)], 110);
        // tail and the long belly fin of a sheatfish
        const e = at(S, 1);
        fan(c, e.x - 0.01, e.y, -0.72, 0.85, u => 0.2 * (0.86 + 0.14 * Math.sin(u * Math.PI)), sp.fin, { n: 10, tip: sp.tip, notch: 0.06 });
        ridge(c, S, 0.42, 0.985, u => 0.05 + 0.055 * Math.sin(Math.min(1, u * 1.5) * Math.PI * 0.6), sp.fin, { side: -1, rays: 30, lean: 0.6, tip: sp.tip, cut: 0.12 });
        // the tiny back fin, far forward
        ridge(c, S, 0.36, 0.42, u => 0.09 - u * 0.04, sp.fin, { rays: 4, lean: 0.7, tip: sp.tip });
        fan(c, -0.12, 0.17, 0.5, 1.3, 0.15, shade2(sp.fin, 0.7), { n: 6, tip: sp.tip });
        // body: smooth, scaleless, shining slime
        strip(c, S, -1, 1);
        c.fillStyle = sp.body;
        c.fill();
        dot(c, -0.44, 0.045, 0.1, 0.1, sp.body);
        for (let i = 0; i < 9; i++) {
          strip(c, S, 0.0 + i * 0.105, 1.0);
          c.fillStyle = rgba(sp.top, 0.24);
          c.fill();
          strip(c, S, -1, -0.3 - i * 0.075);
          c.fillStyle = rgba(sp.belly, 0.2);
          c.fill();
        }
        c.save();
        strip(c, S, -1, 1);
        c.clip();
        const R = rnd(7);
        for (let i = 0; i < 40; i++) {
          const p = at(S, 0.2 + R() * 0.75);
          const [x, y] = off(p, -0.25 + R() * 1.1);
          dot(c, x, y, 0.012 + R() * 0.022, 0.008 + R() * 0.012, rgba('#0a0818', 0.3));
        }
        c.restore();
        shine(c, S, 0.5, 0.14, 0.8, 0.6);
        // glowing cracks of the quake
        [[0.36, 0.7, -0.3], [0.5, 0.75, -0.2], [0.64, 0.8, -0.3], [0.78, 0.8, -0.2]].forEach(([t, a, b], i) => {
          const P = [];
          for (let j = 0; j <= 4; j++) {
            const [x, y] = off(at(S, t + (j % 2 ? 0.018 : -0.012)), lerp(a, b, j / 4));
            P.push([x, y]);
          }
          bolt(c, P, 0.012 - i * 0.001, '#ffe0a0', sp.cracks);
        });
        // broad flat head: a mouth from cheek to cheek with a brush of tiny teeth
        c.fillStyle = '#1a0a1e';
        c.beginPath();
        c.moveTo(-0.545, 0.03);
        c.quadraticCurveTo(-0.44, 0.075, -0.3, 0.05);
        c.quadraticCurveTo(-0.33, 0.125, -0.42, 0.15);
        c.quadraticCurveTo(-0.52, 0.14, -0.545, 0.03);
        c.fill();
        c.fillStyle = '#a83a6a';
        c.beginPath();
        c.ellipse(-0.42, 0.118, 0.07, 0.02, 0.05, 0, TAU);
        c.fill();
        for (let i = 0; i < 15; i++) {
          const u = i / 14;
          const x = lerp(-0.53, -0.315, u);
          const y = 0.04 + Math.sin(u * Math.PI) * 0.022;
          poly(c, '#f4ecd8', x - 0.007, y - 0.004, x + 0.007, y - 0.004, x, y + 0.02);
        }
        // lower jaw juts out, thick pale lip
        const jaw = through([[-0.555, 0.045], [-0.52, 0.135], [-0.42, 0.172], [-0.31, 0.12], [-0.28, 0.055]], 40).map(p => ({ ...p, w: 0.016 }));
        strip(c, jaw, -1, 1);
        c.fillStyle = shade2(sp.belly, 0.82);
        c.fill();
        line(c, sp.top, 0.017, -0.555, 0.03, -0.44, 0.078, -0.285, 0.048);
        // gill cover, breast fin
        line(c, 'rgba(8,4,20,.6)', 0.012, -0.23, -0.09, -0.16, 0.05, -0.24, 0.17);
        fan(c, -0.19, 0.12, 0.15, 1.05, u => 0.2 * (0.7 + 0.3 * Math.sin(u * 2.4 + 0.4)), sp.fin, { n: 7, tip: sp.tip });
        line(c, '#e8d8ff', 0.011, -0.19, 0.115, -0.1, 0.11, 0.0, 0.145);
        // nostril and the small, high-set eye of a catfish, burning
        dot(c, -0.5, -0.03, 0.009, 0.006, '#0a0614');
        eye(c, -0.385, -0.055, 0.025, sp.eye, true, sp.top);
        // four whiskers: two very long from the lip, two short on the chin
        [[[-0.525, 0.0], [-0.62, -0.13], [-0.7, -0.06], [-0.74, 0.07], 0.015], [[-0.46, -0.035], [-0.5, -0.2], [-0.6, -0.26], [-0.7, -0.22], 0.014], [[-0.49, 0.155], [-0.54, 0.23], [-0.61, 0.25], [-0.66, 0.22], 0.01], [[-0.42, 0.175], [-0.44, 0.25], [-0.49, 0.3], [-0.55, 0.31], 0.01]].forEach(([a, b, d, f, w]) => {
          const Q = through([a, b, d, f], 40).map((p, i) => ({ ...p, w: w * (1 - (i / 39) * 0.8) }));
          strip(c, Q, -1, 1);
          c.fillStyle = sp.whisk;
          c.fill();
          lamp(c, f[0], f[1], 0.05, sp.cracks);
        });
        // the keystone with its sacred straw rope
        c.save();
        c.translate(-0.195, -0.165);
        c.rotate(0.12);
        const k = c.createLinearGradient(-0.08, 0, 0.08, 0);
        k.addColorStop(0, '#c8c4d8');
        k.addColorStop(0.6, '#8a86a0');
        k.addColorStop(1, '#565070');
        c.fillStyle = k;
        c.beginPath();
        c.moveTo(-0.085, 0.045);
        c.bezierCurveTo(-0.095, -0.06, -0.075, -0.17, -0.02, -0.185);
        c.bezierCurveTo(0.05, -0.19, 0.085, -0.08, 0.085, 0.05);
        c.quadraticCurveTo(0, 0.075, -0.085, 0.045);
        c.fill();
        line(c, 'rgba(255,255,255,.5)', 0.01, -0.055, -0.09, -0.05, -0.14, -0.02, -0.162);
        line(c, 'rgba(50,44,70,.5)', 0.005, 0.03, -0.14, 0.02, -0.11, 0.045, -0.085);
        dot(c, -0.03, 0.015, 0.03, 0.008, 'rgba(110,150,90,.6)');
        const r = through([[-0.095, -0.045], [0, -0.02], [0.09, -0.045]], 24).map(p => ({ ...p, w: 0.016 }));
        strip(c, r, -1, 1);
        c.fillStyle = '#e8cc84';
        c.fill();
        for (let i = 0; i < 9; i++) line(c, '#a8843a', 0.005, -0.085 + i * 0.021, -0.05 + Math.sin((i / 8) * Math.PI) * 0.02, -0.078 + i * 0.021, -0.035 + Math.sin((i / 8) * Math.PI) * 0.02, -0.068 + i * 0.021, -0.02 + Math.sin((i / 8) * Math.PI) * 0.022);
        [-0.045, 0.045].forEach(x => poly(c, '#ffffff', x - 0.012, -0.015, x + 0.012, -0.015, x + 0.012, 0.01, x + 0.022, 0.01, x + 0.022, 0.035, x + 0.004, 0.035, x + 0.004, 0.014, x - 0.012, 0.014));
        c.restore();
      }

      // the lion of the lion dance: horn, mirror, furry brows and lips, rolling eyes, a scalloped cloth body
      function rblion(c, sp) {
        // cloth body with rows of fringe, ending in a fish tail
        const S = spine(t => [lerp(-0.12, 0.38, t), 0.02 + 0.03 * Math.sin(t * 5), prof([[0, 0.2], [0.4, 0.19], [0.8, 0.1], [1, 0.05]], t)], 60);
        fan(c, 0.35, 0.02, -0.85, 0.85, u => 0.24 * (0.8 + 0.2 * Math.abs(Math.cos(u * Math.PI))), sp.fin, { n: 11, tip: '#ffffff', notch: 0.14, ta: 0.95 });
        strip(c, S, -1, 1);
        c.fillStyle = sp.top;
        c.fill();
        [[0.95, '#ffd23a'], [0.78, '#e8301a'], [0.6, '#ffffff'], [0.43, '#ff7a2a'], [0.26, '#ffd23a']].forEach(([t, col]) => {
          const p = at(S, t);
          for (let i = 0; i <= 8; i++) {
            const [x, y] = off(p, 1 - i * 0.25);
            dot(c, x, y, 0.036, 0.03, col);
          }
          const q = at(S, t - 0.07);
          c.fillStyle = shade2(sp.top, 1);
          strip(c, S, -1, 1, Math.max(0, t - 0.17), t - 0.03);
          c.fill();
          line(c, '#ffd23a', 0.01, ...off(q, 0.98), q.x + 0.02, q.y, ...off(q, -0.98));
        });
        for (let i = 0; i < 9; i++) dot(c, -0.02 + i * 0.045, off(at(S, 0.2 + i * 0.09), 1)[1] - 0.004, 0.028, 0.026, i % 2 ? '#ffffff' : '#ffe08a');
        // furry side fin
        fan(c, 0.06, 0.12, 0.3, 1.2, 0.16, sp.fin, { n: 6, tip: '#ffffff' });
        const fur = (list, col, col2) => list.forEach(([x, y, r], i) => { dot(c, x, y, r, r, i % 2 ? col : col2 || col); });
        const X = -0.2;
        // mane behind the head
        const mane = [];
        for (let i = 0; i < 22; i++) {
          const a = (i / 22) * TAU;
          mane.push([X + Math.cos(a) * 0.235, 0.01 + Math.sin(a) * 0.235, 0.048]);
        }
        fur(mane, '#ffffff', '#ffe48a');
        const k = c.createRadialGradient(X - 0.06, -0.09, 0.02, X, 0, 0.26);
        k.addColorStop(0, '#ff9a4a');
        k.addColorStop(0.6, '#f0401a');
        k.addColorStop(1, '#b81a14');
        dot(c, X, 0.0, 0.225, 0.215, k);
        // ears
        [-1, 1].forEach(d => { dotRot(c, X + d * 0.2, -0.17, 0.062, 0.036, d * -0.7, '#d8281a'); dotRot(c, X + d * 0.2, -0.17, 0.042, 0.02, d * -0.7, '#ffd23a'); fur([[X + d * 0.235, -0.205, 0.02], [X + d * 0.25, -0.185, 0.018]], '#ffffff'); });
        // horn and the mirror that scares spirits away
        poly(c, '#ffd23a', X - 0.04, -0.19, X + 0.04, -0.19, X + 0.016, -0.3, X - 0.01, -0.32);
        line(c, '#e8781a', 0.008, X - 0.03, -0.225, X, -0.215, X + 0.032, -0.225);
        line(c, '#e8781a', 0.008, X - 0.022, -0.26, X, -0.25, X + 0.024, -0.26);
        dot(c, X + 0.002, -0.32, 0.026, 0.026, '#ff4d8a');
        dot(c, X, -0.135, 0.043, 0.043, '#ffd23a');
        dot(c, X, -0.135, 0.031, 0.031, '#c8f0ff');
        dot(c, X - 0.01, -0.146, 0.01, 0.008, '#ffffff');
        // bulging eyes under furry brows
        [-1, 1].forEach(d => {
          const x = X + d * 0.095;
          fur([[x - 0.055, -0.06, 0.026], [x - 0.03, -0.092, 0.028], [x, -0.105, 0.029], [x + 0.03, -0.092, 0.028], [x + 0.055, -0.06, 0.026]], '#ffffff', '#ffe48a');
          dot(c, x, -0.045, 0.058, 0.056, '#ffd23a');
          dot(c, x, -0.045, 0.047, 0.046, '#ffffff');
          dot(c, x - 0.006, -0.04, 0.028, 0.03, '#14101c');
          dot(c, x - 0.016, -0.053, 0.01, 0.01, '#ffffff');
        });
        // round nose, wide flap mouth with teeth, white lip fur, beard
        dot(c, X, 0.028, 0.044, 0.03, '#2aa86a');
        dot(c, X - 0.013, 0.02, 0.013, 0.008, 'rgba(255,255,255,.7)');
        for (let i = 0; i < 9; i++) { const u = i / 8 - 0.5; const l = 0.13 * (1 - Math.abs(u) * 0.9); poly(c, i % 2 ? '#ffffff' : '#ffe48a', X + u * 0.24 - 0.02, 0.17, X + u * 0.24 + 0.02, 0.17, X + u * 0.27, 0.2 + l); }
        c.fillStyle = '#5a0a18';
        c.beginPath();
        c.moveTo(X - 0.165, 0.065);
        c.quadraticCurveTo(X, 0.105, X + 0.165, 0.065);
        c.quadraticCurveTo(X + 0.13, 0.215, X, 0.22);
        c.quadraticCurveTo(X - 0.13, 0.215, X - 0.165, 0.065);
        c.fill();
        dot(c, X, 0.18, 0.075, 0.03, '#ff6a7a');
        teeth(c, X - 0.12, 0.082, X + 0.12, 0.082, 7, 0.026, 1);
        const lip = [];
        for (let i = 0; i <= 12; i++) lip.push([X + (i / 6 - 1) * 0.175, 0.06 + 0.022 * Math.sin((i / 12) * Math.PI), 0.022]);
        for (let i = 0; i <= 12; i++) lip.push([X + Math.cos((i / 12) * Math.PI) * 0.158, 0.075 + Math.sin((i / 12) * Math.PI) * 0.148, 0.02]);
        fur(lip, '#ffffff', '#fff0b8');
        [-1, 1].forEach(d => dot(c, X + d * 0.17, 0.02, 0.026, 0.026, '#ff8ab0'));
      }

      // onigiri: a rice triangle, the nori strip low in the middle
      function rbonigiri(c, sp) {
        [-0.45, 0.45].forEach(a => { c.save(); c.translate(0.2, 0.07); c.rotate(a); const k = c.createLinearGradient(0, 0, 0.24, 0); k.addColorStop(0, sp.fin); k.addColorStop(1, sp.tip); dot(c, 0.11, 0, 0.12, 0.075, k); c.restore(); });
        fan(c, 0.03, -0.24, -1.35, -0.45, 0.12, sp.fin, { n: 5, tip: sp.tip });
        const tri = () => {
          c.beginPath();
          c.moveTo(-0.075, -0.225);
          c.quadraticCurveTo(-0.03, -0.31, 0.02, -0.225);
          c.lineTo(0.245, 0.14);
          c.quadraticCurveTo(0.285, 0.25, 0.17, 0.255);
          c.lineTo(-0.23, 0.255);
          c.quadraticCurveTo(-0.345, 0.25, -0.3, 0.14);
          c.closePath();
        };
        const k = c.createRadialGradient(-0.08, -0.03, 0.03, -0.03, 0.05, 0.34);
        k.addColorStop(0, '#ffffff');
        k.addColorStop(0.7, '#fbfaf4');
        k.addColorStop(1, '#d4d2dc');
        tri();
        c.fillStyle = k;
        c.fill();
        c.save();
        tri();
        c.clip();
        const R = rnd(17);
        for (let i = 0; i < 90; i++) dotRot(c, -0.33 + R() * 0.62, -0.28 + R() * 0.54, 0.014, 0.0075, R() * 3, i % 3 ? 'rgba(255,255,255,.95)' : 'rgba(196,196,214,.6)');
        c.fillStyle = '#16301f';
        c.beginPath();
        c.moveTo(-0.13, 0.115);
        c.lineTo(0.075, 0.115);
        c.lineTo(0.085, 0.3);
        c.lineTo(-0.14, 0.3);
        c.fill();
        for (let i = 0; i < 6; i++) line(c, 'rgba(110,160,110,.35)', 0.005, -0.12 + i * 0.036, 0.125, -0.122 + i * 0.037, 0.19, -0.125 + i * 0.038, 0.26);
        c.restore();
        face(c, 'happy', -0.09, 0.0, 0.92);
        fan(c, 0.13, 0.07, -0.3, 0.7, 0.11, sp.fin, { n: 5, tip: sp.tip });
      }

      // candied coconut: curled ribbons in the pastel colours of a Tet tray
      function rbcoco(c, sp) {
        const rib = (x, y, r, a, col, w = 0.036) => {
          const S = spine(t => { const q = a + t * 4.4; const R = r * (0.45 + t * 0.6); return [x + Math.cos(q) * R, y + Math.sin(q) * R * 0.9, w * (0.55 + 0.45 * Math.sin(t * Math.PI))]; }, 40);
          strip(c, S, -1, 1);
          c.fillStyle = col;
          c.fill();
          strip(c, S, 0.25, 0.75);
          c.fillStyle = 'rgba(255,255,255,.55)';
          c.fill();
          strip(c, S, -1, -0.65);
          c.fillStyle = 'rgba(120,80,110,.14)';
          c.fill();
        };
        // tail: two long curls
        [[-1, '#ffb0c8'], [1, '#b0e4b0']].forEach(([a, col]) => {
          const S = through([[0.1, a * 0.02], [0.24, a * 0.05], [0.37, a * 0.12], [0.41, a * 0.22], [0.33, a * 0.27], [0.27, a * 0.21], [0.31, a * 0.16]], 60).map((p, i) => ({ ...p, w: 0.036 * (1 - Math.pow(i / 59, 3) * 0.55) }));
          strip(c, S, -1, 1);
          c.fillStyle = col;
          c.fill();
          dot(c, S[59].x, S[59].y, S[59].w, S[59].w, col);
          strip(c, S, 0.2, 0.75);
          c.fillStyle = 'rgba(255,255,255,.55)';
          c.fill();
        });
        dot(c, -0.08, 0.02, 0.235, 0.2, '#fffaf2');
        [[-0.2, -0.13, 0.095, 2.4, '#ffc0d4'], [-0.04, -0.17, 0.1, 3.0, '#fff6d8'], [0.1, -0.1, 0.095, 4.0, '#c0ecb8'], [0.12, 0.06, 0.095, 5.2, '#ffc0d4'], [0.03, 0.17, 0.095, 0.2, '#fff0a8'], [-0.13, 0.19, 0.095, 0.9, '#c0ecb8'], [-0.26, 0.13, 0.08, 1.6, '#ffffff']].forEach(q => rib(...q));
        const k = c.createRadialGradient(-0.16, -0.05, 0.02, -0.12, 0.01, 0.17);
        k.addColorStop(0, '#ffffff');
        k.addColorStop(1, '#fdeee6');
        dot(c, -0.13, 0.015, 0.165, 0.135, k);
        const R = rnd(5);
        // sugar grains
        for (let i = 0; i < 50; i++) { const a = R() * TAU; const r = 0.13 + R() * 0.16; dot(c, -0.06 + Math.cos(a) * r, 0.01 + Math.sin(a) * r * 0.85, 0.0045, 0.0045, '#ffffff'); }
        face(c, 'happy', -0.14, 0.0, 0.9);
        rib(0.03, 0.05, 0.05, 1.2, '#ff9ab8', 0.02);
      }

      // the anaconda stays the plush friend of the beasts file; it only gets the marks of its kind
      function rbsnake(c, sp) {
        PAINT.snake(c, sp);
        // dark round saddles in two rows with a lighter heart, the stripe behind the eye, nostrils on top of the snout
        [[-0.27, 0.21], [-0.12, 0.17], [0.05, 0.165], [0.22, 0.18], [0.36, 0.22], [-0.17, 0.045], [-0.03, 0.02], [0.12, 0.02], [0.25, 0.055]].forEach(([x, y], i) => {
          dot(c, x, y, 0.045 - (i % 2) * 0.006, 0.032, rgba(sp.spots, 0.9));
          dot(c, x - 0.006, y - 0.006, 0.018, 0.011, rgba(sp.body, 0.55));
        });
        [[-0.27, -0.17, -0.3, -0.14, -0.305, -0.1], [0.095, -0.17, 0.15, -0.15, 0.195, -0.1]].forEach(q => line(c, rgba(sp.spots, 0.65), 0.022, ...q));
        [[-0.05, -0.29, 0.03], [0.02, -0.26, 0.022], [-0.15, -0.265, 0.018]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.7, rgba(sp.spots, 0.55)));
        [-1, 1].forEach(d => dot(c, -0.09 + d * 0.022, -0.118, 0.0085, 0.007, rgba('#3a4a24', 0.85)));
      }

      // Nessie: a plesiosaur. Small head on a long swan neck, humps on the water line, four diamond flippers, short tail
      function rbnessie(c, sp) {
        const S = through([[-0.5, -0.262, 0.034], [-0.415, -0.25, 0.04], [-0.352, -0.13, 0.044], [-0.305, 0.0, 0.062], [-0.18, 0.09, 0.115], [0.02, 0.09, 0.152], [0.21, 0.1, 0.118], [0.4, 0.135, 0.056], [0.57, 0.09, 0.022], [0.7, -0.01, 0.005]], 130);
        const far = shade2(sp.fin, 0.62);
        paddleFin(c, -0.02, 0.17, 0.95, 0.25, 0.085, far, sp.fin);
        paddleFin(c, 0.29, 0.15, 0.75, 0.21, 0.07, far, sp.fin);
        // humps
        [[-0.05, -0.02, 0.125, 0.105], [0.14, 0.01, 0.105, 0.09], [0.3, 0.075, 0.075, 0.062]].forEach(([x, y, a, b]) => {
          const k = c.createLinearGradient(0, y - b, 0, y + b);
          k.addColorStop(0, shade2(sp.body, 1.12));
          k.addColorStop(0.18, sp.top);
          k.addColorStop(1, sp.top);
          dot(c, x, y, a, b, k);
          dot(c, x - a * 0.25, y - b * 0.66, a * 0.4, b * 0.1, 'rgba(255,255,255,.28)');
          [[0.35, -0.5], [0.0, -0.35], [-0.5, -0.2]].forEach(([p, q]) => dot(c, x + a * p, y + b * q, a * 0.1, b * 0.08, rgba(sp.spots, 0.8)));
        });
        flesh(c, S, sp);
        c.save();
        strip(c, S, -1, 1);
        c.clip();
        // belly folds, wet skin blotches
        for (let i = 0; i < 24; i++) {
          const p = at(S, 0.1 + i * 0.032);
          const a = off(p, -0.98);
          const b = off(p, -0.42);
          line(c, rgba(sp.top, 0.3), 0.006, ...a, (a[0] + b[0]) / 2 + p.tx * 0.012, (a[1] + b[1]) / 2, ...b);
        }
        const R = rnd(13);
        for (let i = 0; i < 46; i++) {
          const p = at(S, 0.1 + R() * 0.82);
          const [x, y] = off(p, -0.1 + R() * 0.95);
          dot(c, x, y, 0.008 + p.w * 0.13 * R(), 0.006 + p.w * 0.07 * R(), rgba(sp.spots, 0.5));
        }
        c.restore();
        shine(c, S, 0.4, 0.1, 0.8, 0.62);
        paddleFin(c, -0.17, 0.16, 1.05, 0.27, 0.1, sp.fin, sp.body);
        paddleFin(c, 0.2, 0.17, 0.85, 0.23, 0.085, sp.fin, sp.body);
        // water weed hanging on the neck and back
        [[0.27, 0.4, 0.1], [0.5, 0.6, 0.09]].forEach(([t, k, l]) => { const [x, y] = off(at(S, t), k); veil(c, x, y, 1.5, l, 0.011, '#4aa83a', { amp: 0.14, tip: '#8ad84a', end: 0.9, lines: 1 }); });
        // the head: low, long, jaws full of needles, two small knobs like a young giraffe's
        [[-0.475, -0.3, 0.05], [-0.44, -0.297, 0.045]].forEach(([x, y, l]) => { line(c, sp.top, 0.017, x, y + 0.012, x + 0.008, y - l * 0.6, x + 0.016, y - l); dot(c, x + 0.017, y - l, 0.013, 0.011, sp.body); });
        c.fillStyle = '#4a0e1c';
        c.beginPath();
        c.moveTo(-0.69, -0.238);
        c.lineTo(-0.5, -0.225);
        c.lineTo(-0.48, -0.19);
        c.lineTo(-0.67, -0.168);
        c.fill();
        // lower jaw
        const j = c.createLinearGradient(0, -0.21, 0, -0.14);
        j.addColorStop(0, sp.body);
        j.addColorStop(1, sp.belly);
        c.fillStyle = j;
        c.beginPath();
        c.moveTo(-0.672, -0.186);
        c.quadraticCurveTo(-0.6, -0.176, -0.49, -0.215);
        c.quadraticCurveTo(-0.42, -0.215, -0.43, -0.2);
        c.quadraticCurveTo(-0.5, -0.142, -0.6, -0.143);
        c.quadraticCurveTo(-0.68, -0.15, -0.672, -0.186);
        c.fill();
        teeth(c, -0.66, -0.183, -0.53, -0.194, 7, 0.024, -1);
        // skull
        const k = c.createLinearGradient(0, -0.33, 0, -0.21);
        k.addColorStop(0, sp.top);
        k.addColorStop(1, sp.body);
        c.fillStyle = k;
        c.beginPath();
        c.moveTo(-0.425, -0.21);
        c.bezierCurveTo(-0.38, -0.27, -0.42, -0.318, -0.49, -0.318);
        c.bezierCurveTo(-0.55, -0.318, -0.58, -0.285, -0.65, -0.272);
        c.bezierCurveTo(-0.715, -0.262, -0.72, -0.232, -0.69, -0.228);
        c.bezierCurveTo(-0.62, -0.232, -0.55, -0.222, -0.49, -0.205);
        c.quadraticCurveTo(-0.45, -0.195, -0.425, -0.21);
        c.fill();
        teeth(c, -0.695, -0.234, -0.54, -0.22, 8, 0.03, 1);
        line(c, 'rgba(255,255,255,.35)', 0.008, -0.665, -0.262, -0.58, -0.285, -0.52, -0.306);
        dot(c, -0.683, -0.253, 0.009, 0.005, '#0a1614');
        eye(c, -0.52, -0.268, 0.019, sp.eye, true, sp.top);
      }

      // the kelpie: a wild horse's head and wet mane on a seahorse's body, no legs
      function rbkelpie(c, sp) {
        c.save();
        c.translate(0.2, 0.03);
        const S = through([[-0.4, -0.255, 0.05], [-0.335, -0.165, 0.08], [-0.29, -0.04, 0.115], [-0.315, 0.08, 0.103], [-0.31, 0.185, 0.072], [-0.225, 0.27, 0.052], [-0.105, 0.275, 0.039], [-0.045, 0.195, 0.028], [-0.105, 0.14, 0.018], [-0.15, 0.175, 0.01]], 130);
        fan(c, -0.22, -0.02, -0.55, 0.75, u => 0.4 + 0.05 * Math.sin(u * Math.PI), shade2(sp.fin, 0.85), { n: 9, tip: sp.tip });
        fan(c, -0.08, 0.26, -0.5, 0.9, 0.17, sp.fin, { n: 6, tip: sp.tip });
        flesh(c, S, sp);
        scales(c, S, sp.scales, { t0: 0.34 });
        for (let i = 0; i < 10; i++) {
          const p = at(S, 0.14 + i * 0.04);
          line(c, rgba(sp.top, 0.45), 0.009, ...off(p, 0.05), p.x - p.w * 0.45, p.y + p.w * 0.14, ...off(p, -0.95));
        }
        shine(c, S, 0.4, 0.1, 0.85, 0.55);
        fan(c, -0.3, 0.03, 1.5, 2.7, 0.15, sp.fin, { n: 6, tip: sp.tip });
        // mane: wet locks along the crest, streaming back
        for (let i = 0; i < 8; i++) {
          const p = off(at(S, 0.03 + i * 0.042), 0.85);
          veil(c, p[0] - 0.005, p[1], -0.42 + i * 0.13, 0.25 - Math.abs(i - 3) * 0.018, 0.036, i % 2 ? sp.fin : shade2(sp.fin, 0.82), { amp: 0.11, ph: i * 0.8, tip: sp.tip, end: 0.25, a: 0.95, lines: 2 });
        }
        // head
        c.save();
        c.translate(-0.395, -0.265);
        c.rotate(-0.06);
        poly(c, sp.top, 0.012, -0.012, 0.045, -0.095, 0.056, -0.008);
        poly(c, sp.body, -0.028, -0.018, -0.008, -0.105, 0.026, -0.015);
        poly(c, sp.tip, -0.012, -0.024, -0.005, -0.082, 0.012, -0.02);
        const k = c.createLinearGradient(-0.12, -0.01, -0.05, 0.12);
        k.addColorStop(0, sp.body);
        k.addColorStop(0.5, sp.body);
        k.addColorStop(1, sp.top);
        c.fillStyle = k;
        c.beginPath();
        c.moveTo(0.035, -0.02);
        c.bezierCurveTo(-0.01, -0.05, -0.06, -0.035, -0.085, -0.002);
        c.bezierCurveTo(-0.12, 0.035, -0.16, 0.075, -0.188, 0.112);
        c.bezierCurveTo(-0.212, 0.14, -0.21, 0.165, -0.19, 0.172);
        c.bezierCurveTo(-0.18, 0.19, -0.155, 0.188, -0.142, 0.168);
        c.bezierCurveTo(-0.11, 0.148, -0.085, 0.13, -0.06, 0.122);
        c.bezierCurveTo(-0.01, 0.128, 0.04, 0.09, 0.055, 0.045);
        c.closePath();
        c.fill();
        line(c, 'rgba(216,255,248,.55)', 0.009, -0.075, -0.003, -0.125, 0.05, -0.178, 0.112);
        line(c, rgba(sp.top, 0.55), 0.008, 0.02, 0.03, 0.015, 0.085, -0.045, 0.108);
        dotRot(c, -0.188, 0.133, 0.0125, 0.0075, 0.9, '#04161c');
        line(c, '#04242c', 0.007, -0.2, 0.166, -0.175, 0.162, -0.15, 0.142);
        line(c, rgba(sp.top, 0.5), 0.006, -0.11, 0.085, -0.075, 0.075, -0.05, 0.05);
        eye(c, -0.05, 0.022, 0.02, sp.eye, true, sp.top);
        // forelock and the silver bridle that masters it
        [[-0.01, -0.035, 2.95, 0.08], [0.0, -0.04, 3.25, 0.09]].forEach(([x, y, a, l], i) => veil(c, x, y, a, l, 0.02, sp.fin, { amp: 0.12, ph: i + 2, tip: sp.tip, end: 0.6, lines: 1 }));
        line(c, '#e8f4ff', 0.008, -0.142, 0.05, -0.12, 0.09, -0.098, 0.142);
        line(c, '#e8f4ff', 0.008, -0.115, 0.095, -0.02, 0.092, 0.048, 0.03);
        dot(c, -0.116, 0.095, 0.011, 0.011, '#ffffff');
        c.restore();
        c.restore();
      }

      // Khepri's scarab: notched head shield, breastplate, ribbed wing cases, saw-edged legs, rolling the sun; a fish behind
      function rbscarab(c, sp) {
        fan(c, 0.27, 0, -0.75, 0.75, u => 0.22 * (0.78 + 0.22 * Math.abs(u * 2 - 1)), sp.fin, { n: 10, tip: sp.tip, notch: 0.1, ta: 0.95 });
        const leg = (d, P, w) => {
          const L = through(P.map(([x, y]) => [x, y * d]), 30).map((p, i) => ({ ...p, w: w * (1 - (i / 29) * 0.55) }));
          strip(c, L, -1, 1);
          c.fillStyle = '#187f8c';
          c.fill();
          for (let i = 8; i < 28; i += 5) { const p = L[i]; const [x, y] = off(p, d); poly(c, '#187f8c', x - p.tx * 0.012, y - p.ty * 0.012, x + p.tx * 0.012, y + p.ty * 0.012, x + p.nx * d * 0.024, y + p.ny * d * 0.024); }
        };
        [-1, 1].forEach(d => {
          leg(d, [[-0.2, 0.12], [-0.3, 0.2], [-0.4, 0.17], [-0.46, 0.1]], 0.024);
          leg(d, [[-0.05, 0.17], [-0.04, 0.28], [-0.11, 0.35]], 0.021);
          leg(d, [[0.1, 0.17], [0.19, 0.27], [0.17, 0.36]], 0.021);
        });
        // wing cases
        const k = c.createRadialGradient(-0.02, -0.09, 0.02, 0.06, 0, 0.3);
        k.addColorStop(0, '#8af8ea');
        k.addColorStop(0.45, sp.body);
        k.addColorStop(1, sp.top);
        dot(c, 0.06, 0, 0.245, 0.215, k);
        c.save();
        c.beginPath();
        c.ellipse(0.06, 0, 0.245, 0.215, 0, 0, TAU);
        c.clip();
        [-1, 1].forEach(d => [0.05, 0.1, 0.15].forEach(y => line(c, rgba(sp.fin, 0.85), 0.008, -0.14, d * y * 0.8, 0.1, d * y * 1.45, 0.3, d * y * 0.3)));
        line(c, '#06323c', 0.014, -0.18, 0, 0.1, 0, 0.32, 0);
        c.restore();
        // breastplate and shield-shaped head
        const p = c.createRadialGradient(-0.22, -0.07, 0.01, -0.19, 0, 0.2);
        p.addColorStop(0, '#6ae8dc');
        p.addColorStop(0.6, '#189a98');
        p.addColorStop(1, sp.top);
        dot(c, -0.17, 0, 0.115, 0.175, p);
        line(c, sp.fin, 0.013, -0.115, -0.15, -0.055, 0, -0.115, 0.15);
        line(c, rgba(sp.fin, 0.7), 0.007, -0.2, -0.15, -0.15, 0, -0.2, 0.15);
        c.fillStyle = '#14868a';
        c.beginPath();
        c.moveTo(-0.24, -0.11);
        [[-0.3, -0.115], [-0.345, -0.085], [-0.335, -0.055], [-0.375, -0.045], [-0.36, -0.015], [-0.39, 0], [-0.36, 0.015], [-0.375, 0.045], [-0.335, 0.055], [-0.345, 0.085], [-0.3, 0.115], [-0.24, 0.11]].forEach(q => c.lineTo(...q));
        c.closePath();
        c.fill();
        line(c, 'rgba(255,255,255,.4)', 0.008, -0.3, -0.09, -0.33, -0.04, -0.34, 0);
        [-1, 1].forEach(d => eye(c, -0.275, d * 0.068, 0.026, sp.iris || '#ffc83a', false));
        line(c, '#06323c', 0.008, -0.315, -0.02, -0.327, 0, -0.315, 0.02);
        dot(c, 0.0, -0.11, 0.1, 0.03, 'rgba(255,255,255,.35)');
        // the sun it rolls
        lamp(c, -0.5, 0, 0.24, '#ffb01a');
        dot(c, -0.5, 0, 0.105, 0.105, '#ff9a1a');
        dot(c, -0.505, -0.008, 0.088, 0.088, '#ffc83a');
        dot(c, -0.52, -0.03, 0.045, 0.04, '#fff0a0');
      }

      return { rbnessie, rbkelpie, rbscarab, rbfish, rbray, rbcat, rblion, rbonigiri, rbcoco, rbsnake };
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);

// Pixel Fishing: painters for the rare fish, the legends and the monsters (art.js calls them when sp.art is set).
// Everything is drawn in units of the fish's length (L = 1), facing left, centred on (0, 0).
// Keep each beast inside x -0.78..0.78, y -0.4..0.4: the catch card and the book crop there.
// Sprites are cached by art.js, so detail is cheap; nothing here runs per frame.
(function (root) {
  const TAU = Math.PI * 2;
  root.PFBeasts = function (h) {
    const { glow, star4, rgba, shade } = h;
    // a snowflake in this file's units (art.js has one in pixels, whose line would swallow the fish here)
    const flake = (c, x, y, r) => {
      c.strokeStyle = '#ffffff';
      c.lineWidth = r * 0.18;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const X = Math.cos(a);
        const Y = Math.sin(a);
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + X * r, y + Y * r);
        [-0.5, 0.5].forEach(d => {
          c.moveTo(x + X * r * 0.6, y + Y * r * 0.6);
          c.lineTo(x + X * r * 0.6 + Math.cos(a + d) * r * 0.36, y + Y * r * 0.6 + Math.sin(a + d) * r * 0.36);
        });
        c.stroke();
      }
    };
    let flat = false; // silhouettes: no glows, no see-through parts

    // ------------------------------------------------------------ toolkit
    const lerp = (a, b, t) => a + (b - a) * t;
    // smooth curve through [[t, v], ...]
    function prof(tab, t) {
      let i = 1;
      while (i < tab.length - 1 && t > tab[i][0]) i++;
      const [a, va] = tab[i - 1];
      const [b, vb] = tab[i];
      const u = Math.max(0, Math.min(1, (t - a) / (b - a)));
      return va + (vb - va) * (u * u * (3 - 2 * u));
    }
    // fn(t) -> [x, y, halfWidth], head to tail. n points to the back (up while the body runs right).
    function spine(fn, n = 90) {
      const S = [];
      for (let i = 0; i < n; i++) {
        const t = i / (n - 1);
        const [x, y, w] = fn(t);
        S.push({ t, x, y, w });
      }
      S.forEach((p, i) => {
        const a = S[Math.max(0, i - 1)];
        const b = S[Math.min(n - 1, i + 1)];
        const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        p.tx = (b.x - a.x) / d;
        p.ty = (b.y - a.y) / d;
        p.nx = p.ty;
        p.ny = -p.tx;
      });
      return S;
    }
    const at = (S, t) => S[Math.max(0, Math.min(S.length - 1, Math.round(t * (S.length - 1))))];
    const off = (p, k) => [p.x + p.nx * p.w * k, p.y + p.ny * p.w * k];
    function strip(c, S, a, b, t0 = 0, t1 = 1) {
      const n = S.length - 1;
      const i0 = Math.round(t0 * n);
      const i1 = Math.round(t1 * n);
      c.beginPath();
      for (let i = i0; i <= i1; i++) c.lineTo(...off(S[i], a));
      for (let i = i1; i >= i0; i--) c.lineTo(...off(S[i], b));
      c.closePath();
    }
    // round shading that follows the curve of the body: dark back, pale belly, a lit edge
    function flesh(c, S, sp) {
      strip(c, S, -1, 1);
      c.fillStyle = sp.body;
      c.fill();
      for (let i = 0; i < 9; i++) {
        strip(c, S, 0.05 + i * 0.105, 1);
        c.fillStyle = rgba(sp.top, 0.2);
        c.fill();
        strip(c, S, -1, -0.12 - i * 0.095);
        c.fillStyle = rgba(sp.belly, 0.24);
        c.fill();
      }
    }
    function shine(c, S, a = 0.4, t0 = 0.08, t1 = 0.8, k = 0.62) {
      for (let j = 0; j < 3; j++) {
        strip(c, S, k - 0.05 - j * 0.035, k + 0.05 + j * 0.035, t0 + j * 0.02, t1 - j * 0.06);
        c.fillStyle = `rgba(255,255,255,${a / 3})`;
        c.fill();
      }
    }
    // overlapping scales along the body; every scale has a lit rim
    function scales(c, S, col, { t0 = 0.24, t1 = 0.94, rows = 7, a = 0.5, lit = 0.35, fill = '' } = {}) {
      c.save();
      strip(c, S, -1, 1, t0, t1);
      c.clip();
      const mid = at(S, 0.4);
      const step = (mid.w * 2) / rows;
      let run = 0;
      let k = 0;
      // one path per colour: a long body has thousands of scales, and a stroke call for each froze slow phones
      const rim = new Path2D();
      const tint = new Path2D();
      const glint = [];
      for (let i = Math.round(t0 * S.length); i < Math.round(t1 * S.length); i++) {
        const p = S[i];
        run += Math.hypot(p.x - S[i - 1].x, p.y - S[i - 1].y);
        if (run < step * 0.62) continue;
        run = 0;
        k++;
        const r = (p.w * 2) / rows / 1.45;
        const ang = Math.atan2(p.ty, p.tx);
        for (let j = 0; j <= rows; j++) {
          const q = -1 + ((j + (k % 2) * 0.5) * 2) / rows;
          const [x, y] = off(p, q);
          const w = fill && (j * 7 + k * 5) % 4 === 0;
          [rim, w ? tint : null].forEach(P => {
            if (!P) return;
            P.moveTo(x + Math.cos(ang - 1.35) * r, y + Math.sin(ang - 1.35) * r);
            P.arc(x, y, r, ang - 1.35, ang + 1.35);
          });
          const b = j * 2 + (k % 2);
          const X = x - p.tx * 0.004;
          const Y = y - p.ty * 0.004;
          const P = glint[b] || (glint[b] = new Path2D());
          P.q = q;
          P.moveTo(X + Math.cos(ang - 0.7) * r * 0.86, Y + Math.sin(ang - 0.7) * r * 0.86);
          P.arc(X, Y, r * 0.86, ang - 0.7, ang + 0.4);
        }
      }
      if (fill) {
        c.fillStyle = rgba(fill, 0.35);
        c.fill(tint);
      }
      c.strokeStyle = rgba(col, a);
      c.lineWidth = 0.0055;
      c.stroke(rim);
      c.lineWidth = 0.004;
      glint.forEach(P => {
        const v = lit * Math.max(0, P.q * 0.5 + 0.5);
        if (v < 0.02) return;
        c.strokeStyle = `rgba(255,255,255,${v})`;
        c.stroke(P);
      });
      c.restore();
    }
    // a fan of fin rays with skin between them, from (x, y): angles a0..a1, length len (number or u -> length)
    function fan(c, x, y, a0, a1, len, col, { n = 7, tip = col, a = 0.95, ta = 0.7, bend = 0, notch = 0.12, ray = 0.35, root: rw = 0.02 } = {}) {
      const L = typeof len === 'function' ? len : () => len;
      const P = [];
      let max = 0;
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const ang = lerp(a0, a1, u);
        const l = L(u);
        max = Math.max(max, l);
        P.push([x + Math.cos(ang) * l, y + Math.sin(ang) * l, x + Math.cos(ang - bend) * l * 0.55, y + Math.sin(ang - bend) * l * 0.55, ang, l]);
      }
      const m = (a0 + a1) / 2;
      const s = Math.sign(a1 - a0) || 1;
      const rx = -Math.sin(m) * rw * s;
      const ry = Math.cos(m) * rw * s;
      c.beginPath();
      c.moveTo(x - rx, y - ry);
      c.quadraticCurveTo(P[0][2], P[0][3], P[0][0], P[0][1]);
      for (let i = 1; i <= n; i++) {
        const a = (P[i - 1][4] + P[i][4]) / 2;
        const l = ((P[i - 1][5] + P[i][5]) / 2) * (1 - notch);
        c.quadraticCurveTo(x + Math.cos(a) * l, y + Math.sin(a) * l, P[i][0], P[i][1]);
      }
      c.quadraticCurveTo(P[n][2], P[n][3], x + rx, y + ry);
      c.closePath();
      const g = c.createRadialGradient(x, y, 0, x, y, max);
      g.addColorStop(0, rgba(col, a));
      g.addColorStop(0.45, rgba(col, a));
      g.addColorStop(1, rgba(tip, ta));
      c.fillStyle = g;
      c.fill();
      if (!ray) return;
      c.lineWidth = 0.0045;
      c.strokeStyle = `rgba(255,255,255,${ray})`;
      P.forEach(q => {
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(q[2], q[3], q[0], q[1]);
        c.stroke();
      });
    }
    // a flowing ribbon that thins and fades out: veil tails, manes, aurora
    function veil(c, x, y, ang, len, w, col, { amp = 0.12, ph = 0, a = 0.85, end = 0, tip = col, waves = 1, lines = 2 } = {}) {
      const S = spine(t => {
        const s = Math.sin(ph + t * TAU * waves) * amp * len * t;
        return [x + Math.cos(ang) * len * t - Math.sin(ang) * s, y + Math.sin(ang) * len * t + Math.cos(ang) * s, w * (0.35 + Math.sin(Math.min(1, t * 1.25) * Math.PI) * 0.75) * (1 - t * t * 0.75)];
      }, 40);
      const e = S[39];
      const g = c.createLinearGradient(x, y, e.x, e.y);
      g.addColorStop(0, rgba(col, a));
      g.addColorStop(0.55, rgba(tip, a * 0.8));
      g.addColorStop(1, rgba(tip, flat ? a : end));
      strip(c, S, -1, 1);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,.28)';
      c.lineWidth = 0.0045;
      for (let j = 0; j < lines; j++) {
        c.beginPath();
        for (let i = 0; i < 32; i++) c.lineTo(...off(S[i], lines > 1 ? -0.45 + (j / (lines - 1)) * 0.9 : 0));
        c.stroke();
      }
    }
    // skin along the back (side 1) or belly (side -1); hh(u) = height, scalloped between the rays
    function ridge(c, S, t0, t1, hh, col, { side = 1, lean = 0.5, rays = 9, tip = col, a = 0.95, ta = 0.75, cut = 0.25, ray = 0.3 } = {}) {
      const n = 60;
      const lo = [];
      const hi = [];
      for (let i = 0; i <= n; i++) {
        const u = i / n;
        const p = at(S, lerp(t0, t1, u));
        const [x, y] = off(p, side * 0.93);
        const f = (u * rays) % 1;
        const H = hh(u) * (1 - cut * Math.sin(f * Math.PI));
        lo.push([x, y]);
        hi.push([x + p.nx * side * H + p.tx * H * lean, y + p.ny * side * H + p.ty * H * lean]);
      }
      c.beginPath();
      lo.forEach(q => c.lineTo(...q));
      hi.reverse().forEach(q => c.lineTo(...q));
      c.closePath();
      hi.reverse();
      const m = Math.round(n / 2);
      const g = c.createLinearGradient(lo[m][0], lo[m][1], hi[m][0], hi[m][1]);
      g.addColorStop(0, rgba(col, a));
      g.addColorStop(1, rgba(tip, ta));
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = `rgba(255,255,255,${ray})`;
      c.lineWidth = 0.0045;
      for (let i = 0; i <= rays; i++) {
        const k = Math.round((i / rays) * n);
        c.beginPath();
        c.moveTo(...lo[k]);
        c.lineTo(...hi[k]);
        c.stroke();
      }
    }
    // separate spikes, crystals or flames standing on the back
    function spikes(c, S, t0, t1, n, hh, col, { lean = 0.6, w = 0.02, tip = '#ffffff', side = 1, facet = 0 } = {}) {
      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) : 0;
        const p = at(S, lerp(t0, t1, u));
        const H = hh(u) * (facet ? 0.7 + ((i * 37) % 10) / 18 : 1);
        const [x, y] = off(p, side * 0.85);
        const X = x + p.nx * side * H + p.tx * H * lean;
        const Y = y + p.ny * side * H + p.ty * H * lean;
        const g = c.createLinearGradient(x, y, X, Y);
        g.addColorStop(0, col);
        g.addColorStop(1, tip);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x - p.tx * w, y - p.ty * w);
        if (facet) c.lineTo(X, Y);
        else c.quadraticCurveTo(x + p.nx * side * H * 0.6, y + p.ny * side * H * 0.6, X, Y);
        c.lineTo(x + p.tx * w * 1.3, y + p.ty * w * 1.3);
        c.closePath();
        c.fill();
        if (facet) {
          c.fillStyle = 'rgba(255,255,255,.45)';
          c.beginPath();
          c.moveTo(x - p.tx * w * 0.2, y - p.ty * w * 0.2);
          c.lineTo(X, Y);
          c.lineTo(x + p.tx * w * 0.6, y + p.ty * w * 0.6);
          c.fill();
        }
      }
    }
    const dot = (c, x, y, rx, ry, col) => {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(x, y, Math.max(0.0005, rx), Math.max(0.0005, ry), 0, 0, TAU);
      c.fill();
    };
    const lamp = (c, x, y, r, col) => {
      if (!flat) c.drawImage(glow(col, 64), x - r, y - r, r * 2, r * 2);
    };
    const line = (c, col, w, ...pts) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 4) c.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]);
      c.stroke();
    };
    const poly = (c, col, ...pts) => {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
      c.closePath();
      c.fill();
    };
    // calm: a jewelled round eye. fierce: a glowing slit under a heavy brow.
    function eye(c, x, y, r, col, fierce, brow) {
      if (fierce) {
        lamp(c, x, y, r * 4, col);
        c.save();
        c.translate(x, y);
        c.rotate(0.22);
        dot(c, 0, 0, r * 1.45, r * 0.95, '#12060c');
        dot(c, 0, 0, r * 1.22, r * 0.78, col);
        dot(c, 0, r * 0.15, r * 0.8, r * 0.4, 'rgba(255,255,255,.35)');
        dot(c, -r * 0.1, 0, r * 0.2, r * 0.74, '#12060c');
        dot(c, -r * 0.45, -r * 0.3, r * 0.17, r * 0.17, '#fff');
        c.restore();
        poly(c, brow, x - r * 2.1, y - r * 0.1, x - r * 0.6, y - r * 1.15, x + r * 2.2, y - r * 1.7, x + r * 2.4, y - r * 0.9, x + r * 0.2, y - r * 0.62);
        return;
      }
      dot(c, x, y, r * 1.3, r * 1.3, 'rgba(10,12,30,.55)');
      dot(c, x, y, r * 1.12, r * 1.12, col);
      dot(c, x, y, r * 0.72, r * 0.72, '#10142a');
      dot(c, x - r * 0.35, y - r * 0.38, r * 0.32, r * 0.32, '#fff');
      dot(c, x + r * 0.3, y + r * 0.34, r * 0.14, r * 0.14, 'rgba(255,255,255,.7)');
    }
    // one row of fangs from (x0,y0) to (x1,y1); d = 1 down, -1 up
    function fangs(c, x0, y0, x1, y1, n, len, d, big = 0) {
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        const x = lerp(x0, x1, u);
        const y = lerp(y0, y1, u);
        const l = len * (i === big ? 1.8 : 0.75 + ((i * 7) % 4) * 0.12);
        const w = (Math.abs(x1 - x0) / n) * 0.46;
        const g = c.createLinearGradient(x, y, x, y + d * l);
        g.addColorStop(0, '#e8d8b0');
        g.addColorStop(0.5, '#fffdf2');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x - w, y);
        c.quadraticCurveTo(x - w * 0.3, y + d * l * 0.6, x + w * 0.35, y + d * l);
        c.lineTo(x + w, y);
        c.fill();
      }
    }
    // branching deer antler: base (x, y), size s, swept back
    function antler(c, x, y, s, col, back) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      const br = (w, ...p) => {
        line(c, shade(col, 0.6), w + 0.05, ...p);
        line(c, col, w, ...p);
      };
      if (back) c.globalAlpha *= 0.75;
      br(0.13, 0, 0, 0.12, -0.45, 0.62, -0.78, 1.0, -0.86, 1.32, -1.12);
      br(0.09, 0.2, -0.42, 0.12, -0.75, 0.24, -1.02);
      br(0.08, 0.58, -0.74, 0.6, -1.0, 0.84, -1.24);
      line(c, 'rgba(255,255,255,.5)', 0.03, 0.04, -0.1, 0.18, -0.48, 0.62, -0.8);
      c.restore();
    }
    function bolt(c, pts, w, col = '#fff6c8', halo = '#ffd23a') {
      [[w * 4, rgba(halo, 0.25)], [w * 2, rgba(halo, 0.7)], [w * 0.8, col]].forEach(([lw, s]) => {
        c.strokeStyle = s;
        c.lineWidth = lw;
        c.lineJoin = 'miter';
        c.beginPath();
        pts.forEach(p => c.lineTo(...p));
        c.stroke();
      });
    }
    const sparks = (c, list, col) => !flat && list.forEach(([x, y, r]) => {
      lamp(c, x, y, r * 1.7, col);
      star4(c, x, y, r, '#ffffff');
    });
    function crown(c, x, y, s, rot) {
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(s, s);
      const g = c.createLinearGradient(0, -1, 0, 0.3);
      g.addColorStop(0, '#fff2b0');
      g.addColorStop(0.5, '#ffc83a');
      g.addColorStop(1, '#c47a12');
      poly(c, g, -0.9, 0.3, -1.05, -0.75, -0.5, -0.2, 0, -1.1, 0.5, -0.2, 1.05, -0.75, 0.9, 0.3);
      [[-1.05, -0.8], [0, -1.15], [1.05, -0.8]].forEach(([a, b]) => dot(c, a, b, 0.15, 0.15, '#fff6d0'));
      dot(c, 0, 0, 0.18, 0.2, '#ff4d6d');
      dot(c, -0.5, 0.06, 0.11, 0.13, '#5ad0ff');
      dot(c, 0.5, 0.06, 0.11, 0.13, '#5ad0ff');
      c.restore();
    }

    // ------------------------------------------------------------ noble fish: koi, carp, tuna, salmon, arapaima, swordfish
    const SHAPES = {
      koi: [[0, 0.004], [0.05, 0.052], [0.16, 0.105], [0.36, 0.14], [0.62, 0.105], [0.86, 0.045], [1, 0.034]],
      barb: [[0, 0.006], [0.05, 0.075], [0.16, 0.15], [0.38, 0.195], [0.62, 0.145], [0.86, 0.06], [1, 0.045]],
      tuna: [[0, 0.003], [0.08, 0.06], [0.22, 0.12], [0.42, 0.138], [0.66, 0.085], [0.88, 0.02], [1, 0.014]],
      long: [[0, 0.012], [0.05, 0.045], [0.16, 0.078], [0.42, 0.1], [0.72, 0.085], [0.92, 0.045], [1, 0.034]],
      salmon: [[0, 0.01], [0.05, 0.042], [0.17, 0.085], [0.42, 0.112], [0.7, 0.075], [0.9, 0.036], [1, 0.036]],
      sword: [[0, 0.012], [0.08, 0.052], [0.22, 0.098], [0.4, 0.1], [0.68, 0.058], [0.9, 0.018], [1, 0.012]],
      moon: [[0, 0.004], [0.06, 0.07], [0.2, 0.155], [0.4, 0.185], [0.62, 0.13], [0.86, 0.045], [1, 0.03]],
    };
    function noble(c, sp) {
      const kind = sp.kind || 'koi';
      const tab = SHAPES[kind];
      const arch = sp.arch != null ? sp.arch : kind === 'koi' || kind === 'moon' ? 0.05 : 0.012;
      const x0 = sp.bill ? -0.3 : -0.44;
      const S = spine(t => [x0 + t * (sp.bill ? 0.78 : 0.8), 0.015 + arch * Math.sin(t * Math.PI * 1.5 + 0.4) - (sp.bill ? 0.02 : 0), prof(tab, t) * (sp.fat || 1)]);
      const end = S[S.length - 1];
      const tip = sp.tip || '#ffffff';
      if (sp.ghost && !flat) c.globalAlpha = 0.82;
      // far-side fin, then the tail
      const pec = at(S, 0.27);
      if (sp.veil) {
        const v = sp.veil;
        veil(c, pec.x + 0.04, pec.y + pec.w * 0.7, 0.75, 0.24 * v, 0.05, sp.fin, { a: 0.55, tip, ph: 1 });
        [[-0.62, 0.36, 0.06, 0.2], [0.62, 0.36, 0.06, 2.6], [-0.3, 0.44, 0.07, 1.2], [0.32, 0.43, 0.07, 3.6], [0.02, 0.4, 0.075, 5]].forEach(([a, l, w, ph]) => veil(c, end.x - 0.03, end.y, a, l * v * 0.86, w * 1.05, sp.fin, { ph, tip, a: 0.8, amp: 0.16, lines: 3 }));
        const an = at(S, 0.74);
        veil(c, an.x, an.y + an.w * 0.8, 0.85, 0.24 * v, 0.045, sp.fin, { ph: 2, tip, a: 0.8 });
      } else {
        fan(c, pec.x + 0.03, pec.y + pec.w * 0.75, 1.25, 0.55, 0.13, shade(sp.fin, 0.75), { n: 5, tip });
        if (sp.tail === 'sickle') {
          [-1, 1].forEach(d => {
            c.beginPath();
            c.moveTo(end.x - 0.03, end.y - 0.012 * d);
            c.quadraticCurveTo(end.x + 0.06, end.y + d * 0.07, end.x + 0.15, end.y + d * 0.3);
            c.quadraticCurveTo(end.x + 0.07, end.y + d * 0.13, end.x + 0.055, end.y);
            c.closePath();
            const g = c.createLinearGradient(end.x, end.y, end.x + 0.14, end.y + d * 0.3);
            g.addColorStop(0, shade(sp.fin, 0.8));
            g.addColorStop(1, tip);
            c.fillStyle = g;
            c.fill();
          });
        } else if (sp.tail === 'round') fan(c, end.x - 0.02, end.y, -0.95, 0.95, u => 0.17 + 0.03 * Math.sin(u * Math.PI), sp.fin, { n: 10, tip, notch: 0.06, root: 0.03 });
        else fan(c, end.x - 0.02, end.y, -0.85, 0.85, u => 0.17 + 0.11 * Math.abs(u - 0.5) * 2, sp.fin, { n: 10, tip, notch: 0.1, root: 0.03 });
      }
      // back and belly fins
      if (kind === 'tuna') {
        ridge(c, S, 0.32, 0.45, u => 0.1 * (1 - u * 0.75), shade(sp.top, 1.1), { rays: 6, lean: 0.7 });
        [[0.54, 1], [0.6, -1]].forEach(([t, d]) => {
          const p = at(S, t);
          const [x, y] = off(p, d * 0.9);
          c.fillStyle = sp.fin;
          c.beginPath();
          c.moveTo(x - 0.035, y);
          c.quadraticCurveTo(x + 0.04, y - d * 0.09, x + 0.15, y - d * 0.235);
          c.quadraticCurveTo(x + 0.06, y - d * 0.07, x + 0.035, y);
          c.fill();
        });
        [1, -1].forEach(d => spikes(c, S, d > 0 ? 0.64 : 0.69, 0.95, 7, () => 0.032, sp.fin, { side: d, lean: 1.1, w: 0.012, tip: sp.fin }));
      } else if (kind === 'long') {
        // arapaima: long soft fins set far back
        ridge(c, S, 0.6, 0.96, u => 0.075 * Math.sin(Math.PI * (0.18 + u * 0.75)), sp.fin, { rays: 12, tip, lean: 0.5 });
        ridge(c, S, 0.64, 0.96, u => 0.075 * Math.sin(Math.PI * (0.18 + u * 0.75)), sp.fin, { side: -1, rays: 11, tip, lean: 0.5 });
      } else if (kind === 'sword') {
        const p = at(S, 0.25);
        const [x, y] = off(p, 0.8);
        c.beginPath();
        c.moveTo(x - 0.05, y + 0.015);
        c.quadraticCurveTo(x + 0.01, y - 0.17, x + 0.13, y - 0.27);
        c.quadraticCurveTo(x + 0.08, y - 0.1, x + 0.15, y + 0.01);
        const g = c.createLinearGradient(x, y, x + 0.1, y - 0.27);
        g.addColorStop(0, sp.top);
        g.addColorStop(1, sp.fin);
        c.fillStyle = g;
        c.fill();
        spikes(c, S, 0.85, 0.85, 1, () => 0.05, sp.fin, { tip, lean: 0.9 });
        spikes(c, S, 0.8, 0.8, 1, () => 0.1, sp.fin, { tip, lean: 0.9, side: -1, w: 0.03 });
      } else if (sp.veil) {
        ridge(c, S, 0.24, 0.74, u => (0.08 + 0.07 * sp.veil) * Math.sin(Math.PI * Math.pow(u, 0.6)) + 0.015, sp.fin, { rays: 11, tip, lean: 0.85, cut: 0.18 });
      } else {
        ridge(c, S, 0.3, kind === 'salmon' ? 0.5 : 0.62, u => 0.105 * Math.sin(Math.PI * (0.25 + u * 0.68)), sp.fin, { rays: 9, tip, lean: 0.7 });
        ridge(c, S, 0.66, 0.82, u => 0.085 * (1 - u * 0.6), sp.fin, { side: -1, rays: 6, tip, lean: 0.7 });
        if (kind === 'salmon') spikes(c, S, 0.8, 0.8, 1, () => 0.05, sp.fin, { lean: 1.1, w: 0.018, tip: sp.fin });
      }
      if (sp.crest) sp.crest === 'ice' ? spikes(c, S, 0.14, 0.7, 7, u => 0.17 * Math.sin(Math.PI * (0.2 + u * 0.7)), '#7cc8f4', { facet: 1, w: 0.024 }) : spikes(c, S, 0.12, 0.8, 11, u => 0.1 * Math.sin(Math.PI * (0.25 + u * 0.7)), sp.crest, { tip });
      // body
      if (sp.bill) {
        const g = c.createLinearGradient(-0.3, 0, -0.76, 0);
        g.addColorStop(0, sp.top);
        g.addColorStop(0.5, '#a8bcd8');
        g.addColorStop(1, '#ffffff');
        poly(c, g, x0 + 0.05, S[4].y - 0.032, -0.77, S[0].y - 0.012, x0 + 0.05, S[4].y + 0.022);
        line(c, 'rgba(255,255,255,.7)', 0.005, x0, S[0].y - 0.014, -0.5, S[0].y - 0.016, -0.74, S[0].y - 0.013);
      }
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      if (sp.patch) {
        // painted koi patches with soft edges, never ovals
        [[0.13, 0.55, 0.075, 0.1], [0.2, 0.9, 0.09, 0.07], [0.42, 0.5, 0.095, 0.1], [0.5, 0.85, 0.08, 0.08], [0.73, 0.3, 0.06, 0.07], [0.78, 0.7, 0.055, 0.05]].forEach(([t, k, rx, ry], i) => {
          const [x, y] = off(at(S, t), k);
          for (let j = 0; j < 4; j++) dot(c, x + 0.022 * Math.cos(i * 2 + j * 1.7), y + 0.02 * Math.sin(i + j * 1.7), rx * (0.8 - j * 0.08), ry * (0.78 - j * 0.07), rgba(sp.patch, 0.72));
        });
      }
      if (sp.bars) for (let i = 0; i < 6; i++) {
        strip(c, S, -0.5, 1, 0.25 + i * 0.11, 0.285 + i * 0.11);
        c.fillStyle = rgba(sp.bars, 0.45);
        c.fill();
      }
      if (sp.rainbow && !flat) {
        ['#7ee0c3', '#6ab8ff', '#c47cff', '#ff8fd0'].forEach((q, i) => {
          strip(c, S, 0.32 - i * 0.2, 0.12 - i * 0.2, 0.18, 0.98);
          c.fillStyle = rgba(q, 0.5);
          c.fill();
        });
      }
      if (sp.band) {
        strip(c, S, -0.22, 0.14, 0.16, 1);
        c.fillStyle = rgba(sp.band, 0.55);
        c.fill();
      }
      c.restore();
      if (sp.scales) scales(c, S, sp.scales, { rows: sp.rows || 7, fill: sp.gild || '', t1: 0.96 });
      if (sp.spots) for (let i = 0; i < 26; i++) {
        const [x, y] = off(at(S, 0.16 + ((i * 37) % 80) / 100), -0.1 + ((i * 53) % 95) / 100);
        dot(c, x, y, 0.009 + (i % 3) * 0.003, 0.008 + (i % 3) * 0.002, rgba(sp.spots, 0.75));
      }
      if (sp.stars && !flat) [[0.3, 0.3, 0.03], [0.45, -0.25, 0.022], [0.55, 0.45, 0.026], [0.68, 0, 0.02], [0.8, 0.3, 0.017], [0.4, 0.7, 0.016]].forEach(([t, k, r]) => star4(c, ...off(at(S, t), k), r, '#fff6c8'));
      shine(c, S, sp.metal ? 0.75 : 0.42, 0.07, 0.86);
      if (sp.metal) {
        strip(c, S, 0.02, 0.07, 0.2, 0.95);
        c.fillStyle = 'rgba(255,255,255,.4)';
        c.fill();
      }
      // head: gill cover, mouth, eye
      const gl = at(S, 0.215);
      const gt = off(gl, 0.72);
      const gb = off(gl, -0.8);
      line(c, rgba(shade(sp.top, 0.5), 0.6), 0.009, gt[0], gt[1], gl.x + gl.w * 0.55, gl.y, gb[0], gb[1]);
      line(c, 'rgba(255,255,255,.35)', 0.005, gt[0] - 0.01, gt[1] + 0.006, gl.x + gl.w * 0.44, gl.y, gb[0] - 0.01, gb[1]);
      const m0 = S[0];
      if (sp.jaw) {
        // a hunter's hooked jaw, open a little
        c.fillStyle = '#4a0a1a';
        c.beginPath();
        c.moveTo(m0.x - 0.012, m0.y + 0.004);
        c.lineTo(m0.x + 0.12, m0.y + 0.036);
        c.lineTo(m0.x + 0.012, m0.y + 0.058);
        c.fill();
        fangs(c, m0.x, m0.y + 0.006, m0.x + 0.1, m0.y + 0.03, sp.jaw > 1 ? 5 : 6, sp.jaw > 1 ? 0.05 : 0.022, 1, 0);
        fangs(c, m0.x + 0.015, m0.y + 0.058, m0.x + 0.1, m0.y + 0.04, sp.jaw > 1 ? 5 : 5, sp.jaw > 1 ? 0.045 : 0.018, -1, 0);
        line(c, shade(sp.body, 0.7), 0.016, m0.x - 0.004, m0.y + 0.05, m0.x + 0.05, m0.y + 0.075, m0.x + 0.13, m0.y + 0.058);
      } else if (!sp.bill) line(c, rgba(shade(sp.top, 0.5), 0.8), 0.008, m0.x + 0.004, m0.y + 0.016, m0.x + 0.03, m0.y + 0.036, m0.x + 0.06, m0.y + 0.03);
      const ep = at(S, sp.bill ? 0.1 : 0.1);
      eye(c, ep.x + 0.012, ep.y - ep.w * 0.28, sp.er || 0.02, sp.eye || '#ffe9a8', sp.fierce, shade(sp.top, 0.6));
      if (sp.whisk) {
        [[0, 0.02, -0.07, 0.03, -0.12, 0.13], [0.02, 0.035, -0.03, 0.09, -0.05, 0.18]].forEach(([a, b, x1, y1, x2, y2]) => line(c, sp.whisk, 0.009, m0.x + a, m0.y + b, m0.x + x1, m0.y + y1, m0.x + x2, m0.y + y2));
      }
      if (sp.horn) {
        const q = off(at(S, 0.16), 0.75);
        antler(c, q[0] + 0.03, q[1], 0.15, shade(sp.horn, 0.8), 1);
        antler(c, q[0], q[1] + 0.012, 0.17, sp.horn);
      }
      if (sp.rednose) {
        lamp(c, m0.x, m0.y, 0.13, '#ff3a4a');
        dot(c, m0.x + 0.002, m0.y, 0.032, 0.032, '#ff3a4a');
        dot(c, m0.x - 0.008, m0.y - 0.01, 0.01, 0.008, '#ffd8d8');
      }
      if (sp.bells) {
        strip(c, S, -1.04, 1.04, 0.245, 0.3);
        c.fillStyle = '#d8283f';
        c.fill();
        [-0.75, -0.3, 0.15].forEach(k => {
          const [x, y] = off(at(S, 0.272), k);
          dot(c, x, y, 0.017, 0.017, '#ffc83a');
          dot(c, x - 0.005, y - 0.005, 0.005, 0.005, '#fff6d0');
          line(c, '#8a5a14', 0.004, x - 0.008, y + 0.006, x, y + 0.009, x + 0.008, y + 0.006);
        });
      }
      if (sp.mane) [[-0.5, 0.2], [-0.25, 0.24], [0, 0.2]].forEach(([a, l], i) => {
        const q = off(at(S, 0.2 + i * 0.015), 0.75 - i * 0.55);
        veil(c, q[0], q[1], a, l, 0.024, sp.mane, { ph: i * 1.6, a: 0.95, tip, end: 0.1, lines: 1 });
      });
      // near-side fin over the body
      const pf = off(at(S, 0.27), -0.55);
      if (sp.veil) veil(c, pf[0], pf[1], 0.98, 0.25 * sp.veil, 0.055, sp.fin, { a: 0.95, tip, ph: 0.4, lines: 3 });
      else if (kind === 'tuna' || kind === 'sword') {
        c.fillStyle = shade(sp.top, 1.25);
        c.beginPath();
        c.moveTo(pf[0], pf[1] - 0.02);
        c.quadraticCurveTo(pf[0] + 0.1, pf[1] + 0.03, pf[0] + 0.2, pf[1] + 0.13);
        c.quadraticCurveTo(pf[0] + 0.07, pf[1] + 0.09, pf[0], pf[1] + 0.02);
        c.fill();
      } else fan(c, pf[0], pf[1], 1.15, 0.25, 0.13, sp.fin, { n: 6, tip });
      if (sp.crown) {
        const q = off(at(S, 0.13), 0.95);
        crown(c, q[0] + 0.012, q[1] - 0.012, 0.055, -0.38);
      }
      return S;
    }

    // ------------------------------------------------------------ dragons, eels and serpents
    function dragonHead(c, sp, x, y, s, rot) {
      c.save();
      c.translate(x, y);
      c.rotate(rot || 0);
      c.scale(s, s); // the skull is about 1 unit long, its neck joint at (0, 0)
      const dk = shade(sp.top, 0.6);
      const kind = sp.head || 'dragon';
      if (sp.mane) for (let i = 0; i < 6; i++) veil(c, -0.08 + i * 0.02, -0.3 + i * 0.12, -0.6 + i * 0.24, 0.95 - Math.abs(i - 2) * 0.1, 0.1, sp.mane, { ph: i * 1.3, a: 0.95, tip: sp.tip || sp.mane, end: 0.15, lines: 1 });
      if (sp.horn && kind === 'dragon') {
        if (sp.ice) [[0.1, -0.3, 0.75, -1.05], [-0.06, -0.34, 0.45, -1.15], [0.2, -0.2, 0.9, -0.62]].forEach(([a, b, d, e]) => {
          poly(c, sp.horn, a - 0.09, b, d, e, a + 0.12, b + 0.08);
          poly(c, 'rgba(120,190,240,.55)', a + 0.02, b + 0.03, d, e, a + 0.12, b + 0.08);
        });
        else {
          antler(c, 0.12, -0.3, 0.62, shade(sp.horn, 0.75), 1);
          antler(c, -0.02, -0.32, 0.7, sp.horn);
        }
      }
      if (sp.crest) fan(c, -0.1, -0.32, -2.5, -0.5, u => 0.42 + 0.3 * Math.sin(u * Math.PI), sp.fin, { n: 6, tip: sp.tip, notch: 0.35, root: 0.16, ta: 1 });
      if (kind === 'levia') [[-0.3, -2.2, 0.75], [-0.05, -1.7, 0.95], [0.1, -1.15, 0.85]].forEach(([a, b, l], i) => veil(c, a, -0.3, b + 0.7, l, 0.12, sp.frill, { ph: i * 1.5, tip: sp.tip, a: 0.95, end: 0.1 }));
      // mouth interior
      c.fillStyle = '#4a0614';
      c.beginPath();
      c.moveTo(-0.95, -0.05);
      c.lineTo(-0.16, 0.14);
      c.lineTo(-0.74, 0.5);
      c.fill();
      line(c, '#e0566a', 0.07, -0.2, 0.18, -0.5, 0.26, -0.72, 0.18);
      // lower jaw
      c.beginPath();
      c.moveTo(0.05, 0.12);
      c.quadraticCurveTo(-0.3, 0.2, -0.5, 0.37);
      c.quadraticCurveTo(-0.68, 0.5, -0.82, 0.42);
      c.quadraticCurveTo(-0.78, 0.62, -0.55, 0.6);
      c.quadraticCurveTo(-0.2, 0.6, 0.12, 0.4);
      c.closePath();
      let g = c.createLinearGradient(0, 0.15, 0, 0.6);
      g.addColorStop(0, sp.body);
      g.addColorStop(1, sp.belly);
      c.fillStyle = g;
      c.fill();
      fangs(c, -0.76, 0.45, -0.24, 0.24, 6, 0.13, -1, 0);
      // skull: snout, brow, cheek
      c.beginPath();
      c.moveTo(0.16, 0.42);
      c.quadraticCurveTo(0.02, 0.2, -0.16, 0.16);
      c.quadraticCurveTo(-0.5, 0.1, -0.94, 0.02);
      if (kind === 'dragon') {
        c.quadraticCurveTo(-1.1, -0.06, -1.02, -0.22); // bulging nose
        c.quadraticCurveTo(-0.92, -0.34, -0.74, -0.24);
        c.quadraticCurveTo(-0.6, -0.2, -0.5, -0.3);
        c.quadraticCurveTo(-0.36, -0.56, -0.12, -0.46);
      } else {
        c.quadraticCurveTo(-1.04, -0.08, -0.92, -0.18);
        c.quadraticCurveTo(-0.5, -0.36, -0.12, -0.42);
      }
      c.quadraticCurveTo(0.12, -0.44, 0.2, -0.36);
      c.closePath();
      g = c.createLinearGradient(-0.2, -0.5, -0.1, 0.35);
      g.addColorStop(0, sp.top);
      g.addColorStop(0.5, sp.body);
      g.addColorStop(1, shade(sp.body, 0.85));
      c.fillStyle = g;
      c.fill();
      line(c, 'rgba(255,255,255,.35)', 0.035, -0.9, -0.22, -0.62, -0.18, -0.46, -0.28, -0.32, -0.46, -0.08, -0.4);
      fangs(c, -0.95, 0.02, -0.22, 0.15, 7, 0.15, 1, 1);
      line(c, dk, 0.03, -0.96, 0.0, -0.5, 0.11, -0.16, 0.17);
      dot(c, -0.9, -0.17, 0.05, 0.035, dk);
      // cheek frill
      if (sp.frill) {
        fan(c, 0.02, 0.08, 1.15, -0.5, 0.52, sp.frill, { n: 6, tip: sp.tip || sp.frill, notch: 0.25, root: 0.06, ta: 0.85 });
        line(c, rgba(dk, 0.5), 0.03, -0.05, -0.15, -0.14, 0.05, -0.02, 0.28);
      }
      eye(c, -0.34, -0.2, 0.085, sp.eye || '#ffd23a', true, dk);
      if (sp.beard) [[-0.62, 0.58, 2.0, 0.42], [-0.48, 0.6, 1.75, 0.5], [-0.32, 0.58, 1.4, 0.42]].forEach(([a, b, an, l], i) => veil(c, a, b, an, l, 0.06, sp.beard, { ph: i, a: 0.95, end: 0.2, lines: 1 }));
      if (sp.whisk) {
        line(c, sp.whisk, 0.04, -0.98, -0.04, -1.5, -0.2, -1.42, 0.3, -1.34, 0.72, -0.94, 0.86);
        line(c, sp.whisk, 0.035, -0.92, -0.1, -1.3, -0.55, -1.62, -0.3);
      }
      c.restore();
    }
    function leg(c, sp, p, s, flip) {
      const [x, y] = off(p, -0.55);
      c.save();
      c.translate(x, y);
      c.scale(s * (flip ? -1 : 1), s);
      line(c, shade(sp.body, 0.7), 0.36, 0, 0, 0.3, 0.3, 0.05, 0.62);
      line(c, sp.body, 0.27, 0, 0, 0.3, 0.3, 0.05, 0.62);
      line(c, sp.body, 0.17, 0.05, 0.62, -0.08, 0.74, -0.2, 0.78);
      [[-0.58, 0.72], [-0.52, 0.98], [-0.22, 1.12], [0.14, 1.0]].forEach(([a, b]) => {
        line(c, sp.body, 0.12, -0.14, 0.78, (a - 0.14) / 2 - 0.02, (b + 0.78) / 2 - 0.06, a * 0.72, b * 0.94);
        poly(c, '#fff4d0', a * 0.72 - 0.05, b * 0.94 - 0.05, a, b + 0.07, a * 0.72 + 0.06, b * 0.94 + 0.03);
      });
      c.restore();
    }
    function dragon(c, sp) {
      const w0 = sp.thick || 0.062;
      const hs = sp.hs || 0.27;
      const wv = sp.waves || 1.45;
      const amp = sp.amp || 0.13;
      const S = spine(t => {
        const e = Math.min(1, t * 4);
        return [-0.27 + t * 0.86, 0.02 + amp * Math.sin(t * TAU * wv - 1.15) * (0.55 + 0.45 * e) * (1 - t * 0.25), w0 * prof([[0, 0.95], [0.12, 0.88], [0.35, 1.12], [0.7, 0.72], [1, 0.12]], t)];
      }, 130);
      const e = S[S.length - 1];
      const tip = sp.tip || '#ffffff';
      if (sp.ribbon && !flat) sp.ribbon.forEach((col, i) => veil(c, -0.15 + i * 0.1, -0.02 + (i % 2 ? 0.08 : -0.09), (i % 2 ? 0.24 : -0.26) + (i - 2) * 0.03, 0.85 - i * 0.07, 0.055, col, { ph: i * 1.4, a: 0.5, amp: 0.16, waves: 1.2 }));
      if (sp.wings) {
        const p = at(S, 0.2);
        fan(c, p.x + 0.02, p.y - 0.02, -1.75, -0.35, u => 0.3 + 0.07 * Math.sin(u * Math.PI), sp.wings, { n: 6, tip, notch: 0.3, ta: 0.6, root: 0.05, bend: 0.25 });
        fan(c, at(S, 0.62).x, at(S, 0.62).y, -1.5, -0.4, 0.17, sp.wings, { n: 5, tip, notch: 0.3, ta: 0.6, root: 0.03 });
      }
      if (sp.legs) {
        const q = { ...sp, body: shade(sp.body, 0.72) };
        leg(c, q, at(S, 0.27), 0.12);
        leg(c, q, at(S, 0.66), 0.1);
      }
      // tail
      if (sp.tail === 'eel') {
        ridge(c, S, 0.16, 0.99, u => 0.055 * Math.sin(Math.PI * (0.1 + u * 0.82)) + 0.012, sp.fin, { rays: 26, tip, cut: 0.12 });
        ridge(c, S, 0.42, 0.99, u => 0.05 * Math.sin(Math.PI * (0.1 + u * 0.82)) + 0.01, sp.fin, { side: -1, rays: 20, tip, cut: 0.12 });
        fan(c, e.x - 0.02, e.y, -0.7, 0.7, 0.1, sp.fin, { tip });
      } else if (sp.tail === 'fluke') fan(c, e.x - 0.03, e.y, -1.05, 1.05, u => 0.1 + 0.13 * Math.abs(u - 0.5) * 2, sp.fin, { n: 9, tip, root: 0.02 });
      else if (sp.ice) [[-0.75, 0.16], [-0.3, 0.2], [0.15, 0.2], [0.6, 0.15]].forEach(([a, l]) => poly(c, sp.horn, e.x - 0.02 - Math.sin(a) * 0.022, e.y + Math.cos(a) * 0.022, e.x + Math.cos(a) * l, e.y + Math.sin(a) * l, e.x - 0.02 + Math.sin(a) * 0.022, e.y - Math.cos(a) * 0.022));
      else [[-0.7, 0.17], [-0.3, 0.21], [0.1, 0.21], [0.5, 0.17]].forEach(([a, l], i) => veil(c, e.x - 0.03, e.y, a, l, 0.026, sp.fin, { ph: i, a: 0.95, tip, end: 0.35, lines: 1 }));
      // crest
      if (sp.ice) spikes(c, S, 0.06, 0.9, 17, u => 0.12 * (1 - u * 0.6), '#6ab4ec', { facet: 1, w: 0.02, tip: '#f4fdff' });
      else if (sp.comb) {
        ridge(c, S, 0.03, 0.9, u => 0.09 * (1 - u * 0.65), sp.fin, { rays: 15, cut: 0.5, tip, lean: 0.8 });
      } else if (sp.tail !== 'eel') spikes(c, S, 0.05, 0.94, 24, u => 0.075 * (1 - u * 0.55), sp.fin, { w: 0.02, tip, lean: 0.9 });
      flesh(c, S, sp);
      // belly plates
      c.strokeStyle = rgba(shade(sp.belly, 0.5), 0.55);
      c.lineWidth = 0.005;
      for (let i = 4; i < S.length - 6; i += 3) {
        const a = off(S[i], -0.4);
        const b = off(S[i + 1], -1);
        c.beginPath();
        c.moveTo(...a);
        c.lineTo(...b);
        c.stroke();
      }
      if (sp.scales) scales(c, S, sp.scales, { t0: 0.02, t1: 0.97, rows: 5, a: 0.65, lit: 0.55, fill: sp.gild || '' });
      if (sp.stone) {
        // slabs of old stone grown into its back, moss in the cracks
        for (let i = 0; i < 11; i++) {
          const p = at(S, 0.06 + i * 0.078);
          const r = p.w * 1.05;
          c.save();
          c.translate(...off(p, 0.62));
          c.rotate(Math.atan2(p.ty, p.tx) + ((i % 3) - 1) * 0.12);
          poly(c, shade(sp.stone, 0.55), -r * 0.68, r * 0.5, -r * 0.6, -r * 0.62, r * 0.05, -r * 0.88, r * 0.62, -r * 0.5, r * 0.66, r * 0.5);
          poly(c, sp.stone, -r * 0.6, r * 0.34, -r * 0.52, -r * 0.58, r * 0.04, -r * 0.8, r * 0.52, -r * 0.46, r * 0.55, r * 0.34);
          line(c, 'rgba(255,255,255,.35)', 0.006, -r * 0.5, -r * 0.55, 0, -r * 0.8, r * 0.45, -r * 0.46);
          line(c, rgba('#2a2a20', 0.6), 0.004, -r * 0.1, -r * 0.7, r * 0.1, -r * 0.2, -r * 0.08, r * 0.3);
          dot(c, r * 0.25, -r * 0.55, r * 0.3, r * 0.14, 'rgba(122,170,70,.85)');
          c.restore();
        }
      }
      if (sp.lights) for (let i = 0; i < 15; i++) {
        const [x, y] = off(at(S, 0.08 + i * 0.06), 0);
        lamp(c, x, y, 0.034, sp.lights);
        dot(c, x, y, 0.009, 0.007, '#ffffff');
      }
      if (sp.spots) for (let i = 0; i < 16; i++) dot(c, ...off(at(S, 0.05 + i * 0.056), 0.38), 0.017 * (1 - i * 0.035), 0.013 * (1 - i * 0.03), rgba(sp.spots, 0.65));
      if (sp.rainbow && !flat) ['#7ee0c3', '#6ab8ff', '#c47cff', '#ff8fd0'].forEach((q, i) => {
        strip(c, S, 0.5 - i * 0.22, 0.28 - i * 0.22, 0.03, 0.97);
        c.fillStyle = rgba(q, 0.45);
        c.fill();
      });
      shine(c, S, 0.45, 0.02, 0.92, 0.66);
      if (sp.legs) {
        leg(c, sp, at(S, 0.2), 0.135);
        leg(c, sp, at(S, 0.58), 0.115);
      }
      if (sp.bridge) bridge(c, S);
      dragonHead(c, sp, S[2].x + 0.02, S[2].y - 0.005, hs, sp.rot || 0.05);
      if (sp.pearl) {
        lamp(c, -0.66, 0.1, 0.17, '#fff0fc');
        const g = c.createRadialGradient(-0.675, 0.082, 0, -0.66, 0.1, 0.05);
        [[0, '#ffffff'], [0.5, '#fbe8ff'], [0.8, '#c8d8ff'], [1, '#a8a0d8']].forEach(q => g.addColorStop(...q));
        dot(c, -0.66, 0.1, 0.05, 0.05, g);
      }
      return S;
    }

    // ------------------------------------------------------------ sharks
    function shark(c, sp) {
      const mega = sp.mega;
      const wh = sp.wdots;
      const H = sp.sh || (mega ? 0.155 : wh ? 0.12 : 0.105);
      const S = spine(t => [-0.5 + t * 0.94, 0.02 + 0.03 * Math.sin(t * 3.4 + 0.5), H * prof(wh ? [[0, 0.42], [0.04, 0.62], [0.2, 0.95], [0.4, 1], [0.7, 0.55], [0.92, 0.18], [1, 0.14]] : [[0, 0.02], [0.06, 0.34], [0.2, 0.86], [0.38, 1], [0.66, 0.6], [0.9, 0.17], [1, 0.12]], t)], 110);
      const e = S[S.length - 1];
      const fin = (p, k, pts, col) => {
        const [x, y] = off(p, k);
        const g = c.createLinearGradient(x, y, x + pts[2], y + pts[3]);
        g.addColorStop(0, col);
        g.addColorStop(1, sp.tipc || shade(col, 0.7));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + pts[0], y + pts[1], x + pts[2], y + pts[3]);
        c.quadraticCurveTo(x + pts[4], y + pts[5], x + pts[6], y + pts[7]);
        c.closePath();
        c.fill();
      };
      const f = sp.fin;
      const z = H / 0.12;
      fin(at(S, 0.36), -0.6, [0.06, 0.05, 0.14, 0.13 * z, 0.09, 0.05, 0.1, 0], shade(f, 0.7)); // far pectoral
      // upright crescent tail, upper lobe longer
      c.fillStyle = f;
      [[-1, 0.18, 0.31 * Math.min(1.15, z)], [1, 0.12, 0.2 * Math.min(1.15, z)]].forEach(([d, X, Y]) => {
        c.beginPath();
        c.moveTo(e.x - 0.05, e.y - d * 0.012);
        c.quadraticCurveTo(e.x + X * 0.4, e.y + d * Y * 0.3, e.x + X, e.y + d * Y);
        c.quadraticCurveTo(e.x + X * 0.55, e.y + d * Y * 0.35, e.x + 0.06, e.y);
        c.fill();
      });
      fin(at(S, 0.4), 0.8, [0.03, -0.13 * z, 0.12, -0.2 * z, 0.09, -0.08, 0.17, 0.02], f); // dorsal
      fin(at(S, 0.78), 0.8, [0.01, -0.03, 0.05, -0.06, 0.04, -0.02, 0.06, 0.01], f);
      fin(at(S, 0.74), -0.8, [0.01, 0.03, 0.06, 0.06, 0.04, 0.02, 0.06, -0.01], f);
      flesh(c, S, sp);
      // crisp countershading line
      strip(c, S, -1, wh ? -0.35 : -0.3, 0.03, 0.97);
      c.fillStyle = rgba(sp.belly, 0.8);
      c.fill();
      if (wh) {
        for (let i = 0; i < 24; i++) for (let j = 0; j < 5; j++) {
          const p = at(S, 0.06 + i * 0.038 + (j % 2) * 0.016);
          dot(c, ...off(p, -0.16 + j * 0.25), 0.0075 * (1 - i * 0.018), 0.0065 * (1 - i * 0.018), 'rgba(240,250,255,.95)');
        }
        c.strokeStyle = 'rgba(230,244,255,.35)';
        c.lineWidth = 0.005;
        for (let i = 0; i < 11; i++) {
          const p = at(S, 0.2 + i * 0.066);
          c.beginPath();
          c.moveTo(...off(p, 0.92));
          c.lineTo(...off(p, -0.25));
          c.stroke();
        }
      }
      shine(c, S, 0.4, 0.05, 0.85);
      // gills
      c.strokeStyle = rgba(shade(sp.top, 0.45), 0.8);
      c.lineWidth = 0.007;
      for (let i = 0; i < 5; i++) {
        const p = at(S, 0.235 + i * 0.022);
        const a = off(p, 0.3);
        const b = off(p, -0.48);
        c.beginPath();
        c.moveTo(...a);
        c.quadraticCurveTo(a[0] + 0.016, (a[1] + b[1]) / 2, ...b);
        c.stroke();
      }
      const n = S[0];
      if (mega) {
        // jaws wide open: gums, two rows above, one below
        c.save();
        c.beginPath();
        c.moveTo(n.x + 0.018, n.y + 0.02);
        c.quadraticCurveTo(n.x + 0.13, n.y + 0.0, n.x + 0.215, n.y + 0.065);
        c.quadraticCurveTo(n.x + 0.16, n.y + 0.15, n.x + 0.075, n.y + 0.235);
        c.quadraticCurveTo(n.x + 0.0, n.y + 0.2, n.x + 0.018, n.y + 0.02);
        const g = c.createRadialGradient(n.x + 0.15, n.y + 0.09, 0, n.x + 0.1, n.y + 0.1, 0.16);
        g.addColorStop(0, '#12000a');
        g.addColorStop(0.6, '#6a0a1c');
        g.addColorStop(1, '#c8485a');
        c.fillStyle = g;
        c.fill();
        c.restore();
        // lower jaw
        c.beginPath();
        c.moveTo(n.x + 0.225, n.y + 0.07);
        c.quadraticCurveTo(n.x + 0.16, n.y + 0.15, n.x + 0.07, n.y + 0.225);
        c.quadraticCurveTo(n.x + 0.06, n.y + 0.262, n.x + 0.11, n.y + 0.262);
        c.quadraticCurveTo(n.x + 0.24, n.y + 0.225, n.x + 0.3, n.y + 0.13);
        c.closePath();
        c.fillStyle = sp.belly;
        c.fill();
        line(c, rgba(shade(sp.belly, 0.6), 0.8), 0.006, n.x + 0.09, n.y + 0.256, n.x + 0.22, n.y + 0.215, n.x + 0.29, n.y + 0.135);
        fangs(c, n.x + 0.05, n.y + 0.03, n.x + 0.2, n.y + 0.06, 7, 0.035, 1, 9);
        fangs(c, n.x + 0.02, n.y + 0.022, n.x + 0.21, n.y + 0.055, 8, 0.058, 1, 1);
        fangs(c, n.x + 0.078, n.y + 0.228, n.x + 0.21, n.y + 0.1, 7, 0.05, -1, 0);
        // the scars of an old king
        [[0.3, 0.75, 0.38, 0.1], [0.335, 0.8, 0.415, 0.15], [0.37, 0.84, 0.45, 0.2], [0.6, 0.6, 0.66, -0.1]].forEach(([a, b, d, q]) => {
          const p = off(at(S, a), b);
          const r = off(at(S, d), q);
          line(c, 'rgba(255,214,214,.75)', 0.007, p[0], p[1], (p[0] + r[0]) / 2 + 0.01, (p[1] + r[1]) / 2, r[0], r[1]);
        });
      } else if (wh) {
        c.fillStyle = '#1a2438';
        c.beginPath();
        c.ellipse(n.x + 0.012, n.y + 0.004, 0.016, 0.04, 0.1, 0, TAU);
        c.fill();
        line(c, 'rgba(240,250,255,.75)', 0.008, n.x + 0.004, n.y - 0.042, n.x - 0.018, n.y, n.x + 0.008, n.y + 0.046);
      } else {
        const p = at(S, 0.05);
        c.fillStyle = '#5a0a1a';
        c.beginPath();
        c.moveTo(p.x, p.y + p.w * 0.45);
        c.quadraticCurveTo(p.x + 0.06, p.y + 0.055, p.x + 0.12, p.y + 0.028);
        c.quadraticCurveTo(p.x + 0.09, p.y + 0.085, p.x + 0.025, p.y + 0.075);
        c.fill();
        fangs(c, p.x + 0.005, p.y + 0.03, p.x + 0.11, p.y + 0.036, 7, 0.02, 1, 9);
      }
      const ep = off(at(S, wh ? 0.075 : mega ? 0.12 : 0.115), wh ? 0.0 : 0.3);
      if (mega) eye(c, ep[0], ep[1], 0.02, '#ff3b4f', true, shade(sp.top, 0.5));
      else if (wh) eye(c, ep[0], ep[1], 0.012, '#dff4ff');
      else eye(c, ep[0], ep[1], 0.014, sp.eye || '#c8e8ff', true, shade(sp.top, 0.6));
      fin(at(S, 0.31), -0.45, [0.05, 0.1 * z, 0.17, 0.19 * z, 0.1, 0.07, 0.12, 0.0], shade(f, 1.12)); // near pectoral
      if (sp.ice) {
        spikes(c, S, 0.16, 0.36, 5, u => 0.07 + u * 0.04, '#7cc8f4', { facet: 1, w: 0.016 });
        spikes(c, S, 0.58, 0.8, 5, u => 0.07 - u * 0.03, '#7cc8f4', { facet: 1, w: 0.014 });
      }
      return S;
    }

    // ------------------------------------------------------------ rays, seen from above
    function ray(c, sp) {
      const manta = sp.kind === 'manta';
      const wing = d => {
        c.moveTo(-0.32, 0);
        if (manta) {
          c.bezierCurveTo(-0.3, d * 0.1, -0.2, d * 0.17, -0.1, d * 0.24);
          c.bezierCurveTo(0, d * 0.32, 0.12, d * 0.39, 0.27, d * 0.385); // swept tip
          c.bezierCurveTo(0.16, d * 0.31, 0.12, d * 0.2, 0.17, d * 0.1);
          c.quadraticCurveTo(0.2, d * 0.04, 0.24, 0);
        } else {
          c.bezierCurveTo(-0.36, d * 0.06, -0.3, d * 0.17, -0.2, d * 0.26);
          c.bezierCurveTo(-0.08, d * 0.37, 0.06, d * 0.37, 0.14, d * 0.25);
          c.bezierCurveTo(0.2, d * 0.17, 0.21, d * 0.07, 0.25, 0);
        }
      };
      const shape = () => {
        c.beginPath();
        wing(-1);
        wing(1);
        c.closePath();
      };
      // tail whip with a barb
      const T = spine(t => [0.18 + t * 0.6, 0.075 * Math.sin(t * 5) * t, 0.022 * (1 - t * 0.9)], 40);
      strip(c, T, -1, 1);
      c.fillStyle = sp.top;
      c.fill();
      spikes(c, T, 0.12, 0.9, 12, u => 0.026 * (1 - u * 0.6), sp.fin, { tip: '#ffffff', w: 0.008 });
      if (!manta) poly(c, '#fff4d8', 0.36, -0.02, 0.52, -0.075, 0.42, 0.005);
      // little pelvic fins
      [-1, 1].forEach(d => fan(c, 0.17, d * 0.05, d * 0.2, d * 1.0, 0.12, shade(sp.fin, 0.8), { n: 4, tip: sp.fin }));
      if (manta) [-1, 1].forEach(d => {
        c.fillStyle = sp.top;
        c.beginPath();
        c.moveTo(-0.28, d * 0.03);
        c.quadraticCurveTo(-0.44, d * 0.05, -0.46, d * 0.115);
        c.quadraticCurveTo(-0.36, d * 0.14, -0.25, d * 0.12);
        c.fill();
      });
      shape();
      const g = c.createRadialGradient(-0.06, 0, 0.02, 0, 0, 0.42);
      g.addColorStop(0, sp.belly);
      g.addColorStop(0.28, sp.body);
      g.addColorStop(0.8, sp.top);
      g.addColorStop(1, shade(sp.top, 0.7));
      c.fillStyle = g;
      c.fill();
      c.save();
      shape();
      c.clip();
      // muscle rays running out into the wings
      c.lineWidth = 0.005;
      for (let i = 0; i < 13; i++) [-1, 1].forEach(d => {
        const a = lerp(2.15, 0.62, i / 12);
        c.strokeStyle = rgba(sp.fin, 0.38);
        c.beginPath();
        c.moveTo(-0.05 + Math.cos(a) * 0.09, d * Math.sin(a) * 0.09);
        c.quadraticCurveTo(-0.02 + Math.cos(a) * 0.22, d * Math.sin(a) * 0.24, 0.06 + Math.cos(a) * 0.38, d * Math.sin(a) * 0.42);
        c.stroke();
      });
      if (sp.rings) for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const r = 0.06 + 0.055 * Math.sqrt(i) * 1.05;
        const x = -0.05 + Math.cos(a) * r;
        const y = Math.sin(a) * r * 1.05;
        const s = 0.026 - (i % 3) * 0.004;
        dot(c, x, y, s, s, rgba(shade(sp.top, 0.5), 0.75));
        dot(c, x, y, s * 0.72, s * 0.72, sp.rings);
        dot(c, x, y, s * 0.32, s * 0.32, shade(sp.top, 0.6));
      }
      if (sp.runes && !flat) {
        // glowing spirit markings, mirrored on both wings
        [-1, 1].forEach(d => {
          [[0.012, 0.9], [0.03, 0.25]].forEach(([w, a]) => {
            line(c, rgba(sp.runes, a), w, -0.16, d * 0.08, -0.04, d * 0.2, 0.12, d * 0.3);
            line(c, rgba(sp.runes, a), w * 0.8, -0.04, d * 0.07, 0.04, d * 0.13, 0.08, d * 0.21);
          });
          [[-0.1, 0.17], [0.0, 0.25], [0.1, 0.33], [0.07, 0.11], [-0.18, 0.13]].forEach(([x, y], i) => {
            lamp(c, x, d * y, 0.045, sp.runes);
            dot(c, x, d * y, 0.011 - i * 0.001, 0.011 - i * 0.001, '#ffffff');
          });
        });
        lamp(c, -0.04, 0, 0.12, sp.runes);
        star4(c, -0.04, 0, 0.055, '#ffffff');
      }
      if (sp.thorns) for (let i = 0; i < 9; i++) {
        const x = -0.14 + i * 0.042;
        poly(c, '#fff0c8', x, -0.012, x + 0.036, 0, x, 0.012);
      }
      c.restore();
      shape();
      c.strokeStyle = rgba(sp.fin, 0.9);
      c.lineWidth = 0.011;
      c.stroke();
      // raised head and eyes
      [-1, 1].forEach(d => {
        dot(c, -0.215, d * 0.078, 0.034, 0.026, shade(sp.top, 1.2));
        eye(c, -0.222, d * 0.08, 0.015, sp.eye || '#ffe08a');
        line(c, rgba(shade(sp.top, 0.5), 0.7), 0.009, -0.165, d * 0.065, -0.15, d * 0.085, -0.16, d * 0.105);
      });
    }

    // ------------------------------------------------------------ giant catfish
    function cat(c, sp) {
      const H = sp.sh || 0.125;
      const S = spine(t => [-0.46 + t * 0.92, 0.0 + 0.045 * Math.sin(t * 4.2 + 0.3), H * prof([[0, 0.42], [0.05, 0.72], [0.18, 1], [0.34, 1.02], [0.6, 0.66], [0.88, 0.28], [1, 0.2]], t)], 110);
      const e = S[S.length - 1];
      const tip = sp.tip || '#ffffff';
      ridge(c, S, 0.52, 0.94, u => 0.085 * Math.sin(Math.PI * (0.15 + u * 0.75)), sp.fin, { side: -1, rays: 16, tip, ta: 0.6 });
      if (sp.boss) fan(c, e.x - 0.02, e.y, -1.0, 1.0, u => 0.17 + 0.05 * Math.sin(u * Math.PI), sp.fin, { n: 11, tip, root: 0.03, notch: 0.2 });
      else fan(c, e.x - 0.02, e.y, -0.9, 0.9, u => 0.12 + 0.15 * Math.abs(u - 0.5) * 2, sp.fin, { n: 10, tip, root: 0.026 });
      if (sp.boss) ridge(c, S, 0.2, 0.86, u => 0.13 * (1 - u * 0.6), sp.fin, { rays: 13, cut: 0.55, tip, lean: 0.9 });
      else {
        ridge(c, S, 0.27, 0.38, u => 0.14 * (1 - u * 0.5), sp.fin, { rays: 5, tip, lean: 0.8 });
        spikes(c, S, 0.78, 0.78, 1, () => 0.05, sp.fin, { lean: 1.2, w: 0.02, tip: sp.fin });
      }
      flesh(c, S, sp);
      if (sp.cracks && !flat) {
        // the earth splits along its hide: molten light in the cracks
        [[0.3, 0.7, 0.34, 0.3, 0.32, 0, 0.37, -0.3], [0.44, 0.8, 0.47, 0.4, 0.45, 0.1, 0.5, -0.2], [0.58, 0.7, 0.6, 0.3, 0.63, 0.1, 0.62, -0.3], [0.72, 0.7, 0.74, 0.2, 0.73, -0.2]].forEach(r => {
          const pts = [];
          for (let i = 0; i < r.length; i += 2) pts.push(off(at(S, r[i]), r[i + 1]));
          bolt(c, pts, 0.0075, '#fff0d0', sp.cracks);
        });
      }
      if (sp.mottle) for (let i = 0; i < 30; i++) dot(c, ...off(at(S, 0.2 + ((i * 29) % 74) / 100), -0.1 + ((i * 47) % 100) / 100), 0.02 + (i % 4) * 0.005, 0.012 + (i % 3) * 0.004, rgba(sp.mottle, 0.3));
      shine(c, S, 0.55, 0.03, 0.88, 0.6);
      const m = S[0];
      // the mouth runs right across a broad flat head
      if (sp.boss) {
        c.fillStyle = '#3a0414';
        c.beginPath();
        c.moveTo(m.x - 0.01, m.y - 0.012);
        c.quadraticCurveTo(m.x + 0.1, m.y + 0.018, m.x + 0.19, m.y + 0.02);
        c.quadraticCurveTo(m.x + 0.12, m.y + 0.125, m.x + 0.015, m.y + 0.105);
        c.quadraticCurveTo(m.x - 0.022, m.y + 0.05, m.x - 0.01, m.y - 0.012);
        c.fill();
        fangs(c, m.x, m.y - 0.004, m.x + 0.17, m.y + 0.022, 11, 0.026, 1, 1);
        fangs(c, m.x + 0.015, m.y + 0.103, m.x + 0.15, m.y + 0.075, 9, 0.028, -1, 1);
        line(c, shade(sp.belly, 0.85), 0.022, m.x + 0.004, m.y + 0.108, m.x + 0.1, m.y + 0.14, m.x + 0.19, m.y + 0.035);
      } else line(c, rgba(shade(sp.top, 0.45), 0.9), 0.011, m.x + 0.002, m.y + 0.018, m.x + 0.06, m.y + 0.045, m.x + 0.13, m.y + 0.03);
      const g = at(S, 0.24);
      const a = off(g, 0.55);
      const b = off(g, -0.85);
      line(c, rgba(shade(sp.top, 0.45), 0.6), 0.01, a[0], a[1], g.x + 0.06, g.y, b[0], b[1]);
      const ep = off(at(S, 0.115), sp.boss ? 0.42 : -0.02);
      eye(c, ep[0], ep[1], sp.boss ? 0.021 : 0.014, sp.eye || '#ffe08a', !!sp.boss, shade(sp.top, 0.55));
      // barbels
      const wl = sp.wl || 1;
      [[0, -0.03, -0.14, -0.12, -0.2, 0.02, -0.26, 0.14, -0.17, 0.2], [0.05, -0.05, -0.02, -0.2, -0.17, -0.18], [0.02, 0.07, -0.04, 0.15, -0.09, 0.2], [0.08, 0.09, 0.05, 0.17, 0.0, 0.24]].forEach((p, i) => {
        const q = p.map((v, j) => (j < 2 ? v : p[j % 2] + (v - p[j % 2]) * wl) + (j % 2 ? m.y : m.x));
        line(c, shade(sp.whisk, 0.6), 0.02 - i * 0.002, ...q);
        line(c, sp.whisk, 0.012 - i * 0.001, ...q);
        if (sp.boss) lamp(c, q[q.length - 2], q[q.length - 1], 0.045, sp.eye);
      });
      const pf = off(at(S, 0.29), -0.6);
      fan(c, pf[0], pf[1], 1.35, 0.35, 0.16, sp.fin, { n: 6, tip });
      return S;
    }

    // ------------------------------------------------------------ dolphins
    // Dolphins: beak, chin, belly and tail are ONE closed curve, so nothing can stick out under the chin.
    // sp.kind: bottle (default), boto (the pink one of the Amazon), susu (the blind one of the Ganges).
    // up = beak tip to tail along the back, lo = tail to beak tip along the belly, gape = the mouth line
    const DOLPHIN = {
      bottle: {
        up: [[-0.575, 0.052], [-0.53, 0.026], [-0.468, 0.014], [-0.425, -0.036], [-0.355, -0.098], [-0.24, -0.142], [-0.09, -0.162], [0.07, -0.142], [0.22, -0.088], [0.35, -0.022], [0.45, 0.034]],
        lo: [[0.45, 0.062], [0.33, 0.074], [0.18, 0.11], [0.02, 0.144], [-0.13, 0.156], [-0.27, 0.144], [-0.385, 0.114], [-0.47, 0.09], [-0.545, 0.08]],
        gape: [-0.566, 0.056, -0.47, 0.07, -0.385, 0.034], eye: [-0.335, 0.004, 0.018], hole: [-0.3, -0.12], fin: [-0.07, 0.13, 0.135], flip: [-0.205, 0.09, 1.02, 0.2, 0.05], fluke: 0.17,
      },
      boto: {
        up: [[-0.66, 0.05], [-0.6, 0.03], [-0.47, 0.016], [-0.43, -0.045], [-0.365, -0.112], [-0.275, -0.118], [-0.19, -0.112], [-0.03, -0.15], [0.13, -0.132], [0.28, -0.066], [0.42, 0.002]],
        lo: [[0.42, 0.032], [0.28, 0.066], [0.12, 0.13], [-0.05, 0.16], [-0.2, 0.15], [-0.33, 0.12], [-0.43, 0.092], [-0.54, 0.08], [-0.63, 0.076]],
        gape: [-0.652, 0.054, -0.5, 0.066, -0.395, 0.036], eye: [-0.35, 0.002, 0.014], hole: [-0.31, -0.112], ridge: [-0.06, 0.24, 0.05], flip: [-0.215, 0.085, 1.0, 0.25, 0.09], fluke: 0.2, teeth: 10,
      },
      susu: {
        up: [[-0.72, 0.075], [-0.67, 0.054], [-0.47, 0.022], [-0.43, -0.05], [-0.355, -0.122], [-0.255, -0.13], [-0.16, -0.122], [-0.02, -0.142], [0.13, -0.112], [0.28, -0.066], [0.42, -0.026]],
        lo: [[0.42, 0.006], [0.29, 0.06], [0.13, 0.136], [-0.04, 0.17], [-0.2, 0.158], [-0.33, 0.126], [-0.44, 0.1], [-0.57, 0.098], [-0.69, 0.102]],
        gape: [-0.712, 0.08, -0.54, 0.08, -0.385, 0.04], eye: [-0.335, 0.012, 0.0085], hole: [-0.3, -0.127], ridge: [-0.0, 0.2, 0.045], flip: [-0.2, 0.095, 0.92, 0.235, 0.12], fluke: 0.2, teeth: 17,
      },
    };
    // a smooth curve through the points; goes on from the current point when `on` is set
    function smoothTo(c, P, on) {
      if (!on) c.moveTo(P[0][0], P[0][1]);
      for (let i = 0; i < P.length - 1; i++) {
        const [a, b, d, e] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
        c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]);
      }
    }
    // a soft paddle or fluke: root at (x, y), rounded all the way round
    function flipper(c, x, y, a, l, w, col, tip) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      const g = c.createLinearGradient(0, 0, l, 0);
      g.addColorStop(0, col);
      g.addColorStop(1, tip);
      c.fillStyle = g;
      c.beginPath();
      smoothTo(c, [[-0.02, -w * 0.62], [l * 0.35, -w * 0.86], [l * 0.78, -w * 0.62], [l, w * 0.12], [l * 0.86, w * 0.5], [l * 0.45, w * 0.62], [-0.02, w * 0.62], [-0.05, 0], [-0.02, -w * 0.62]]);
      c.fill();
      c.restore();
    }
    function dolphin(c, sp) {
      const D = DOLPHIN[sp.kind] || DOLPHIN.bottle;
      const n = D.up.length - 1;
      const [ex, ey] = [D.up[n][0], (D.up[n][1] + D.lo[0][1]) / 2];
      const dark = shade(sp.fin, 0.78);
      // flukes, seen a little from above
      flipper(c, ex - 0.02, ey, 0.72, D.fluke, D.fluke * 0.27, sp.fin, dark);
      flipper(c, ex - 0.02, ey, -0.6, D.fluke * 1.1, D.fluke * 0.27, shade(sp.fin, 1.1), sp.fin);
      flipper(c, D.flip[0] + 0.07, D.flip[1] + 0.01, D.flip[2] + 0.12, D.flip[3] * 0.82, D.flip[4], dark, dark); // the far one
      if (D.fin) {
        // hooked back fin with a rounded tip
        const [x, y, h] = [D.fin[0], -D.fin[1], D.fin[2]];
        c.fillStyle = sp.fin;
        c.beginPath();
        c.moveTo(x - 0.05, y);
        c.bezierCurveTo(x + 0.03, y - h * 0.45, x + 0.08, y - h * 0.95, x + 0.15, y - h);
        c.quadraticCurveTo(x + 0.172, y - h, x + 0.162, y - h * 0.84);
        c.bezierCurveTo(x + 0.13, y - h * 0.45, x + 0.14, y - h * 0.1, x + 0.2, y + 0.03);
        c.closePath();
        c.fill();
      } else {
        const [a, b, h] = D.ridge;
        c.fillStyle = shade(sp.fin, 0.95);
        c.beginPath();
        smoothTo(c, [[a - 0.06, -0.12], [a + 0.04, -0.142 - h * 0.5], [(a + b) / 2 + 0.03, -0.125 - h], [b, -0.09 - h * 0.35], [b + 0.05, -0.04]]);
        c.closePath();
        c.fill();
      }
      const outline = () => {
        c.beginPath();
        smoothTo(c, [...D.up, ...D.lo, D.up[0]]);
        c.closePath();
      };
      outline();
      c.fillStyle = sp.body;
      c.fill();
      c.save();
      c.clip();
      // dark back and pale belly follow the outline
      for (let i = 0; i < 9; i++) {
        c.lineWidth = 0.3 - i * 0.03;
        c.strokeStyle = rgba(sp.belly, 0.2);
        c.beginPath();
        smoothTo(c, [...D.lo, D.up[0]]);
        c.stroke();
        c.lineWidth = 0.24 - i * 0.025;
        c.strokeStyle = rgba(sp.top, 0.2);
        c.beginPath();
        smoothTo(c, D.up.slice(1));
        c.stroke();
      }
      // a wet gleam along the back
      const mid = D.up.slice(4, n - 1).map(([x, y]) => [x + 0.01, y + 0.045]);
      [0.034, 0.022, 0.01].forEach(w => {
        c.lineWidth = w;
        c.strokeStyle = 'rgba(255,255,255,.17)';
        c.beginPath();
        smoothTo(c, mid);
        c.stroke();
      });
      c.restore();
      const ink = shade(sp.top, 0.5);
      const [gx, gy, , , hx, hy] = D.gape;
      for (let i = 0; i < (D.teeth || 0); i++) {
        const u = 0.03 + (i / D.teeth) * 0.62;
        const q = k => (1 - u) * (1 - u) * D.gape[k] + 2 * u * (1 - u) * D.gape[k + 2] + u * u * D.gape[k + 4];
        poly(c, '#fffdf2', q(0) - 0.005, q(1), q(0) + 0.007, q(1), q(0) + 0.001, q(1) + 0.017);
      }
      line(c, rgba(ink, 0.8), 0.008, gx, gy, D.gape[2], D.gape[3], hx, hy);
      line(c, rgba(ink, 0.6), 0.008, D.hole[0] - 0.014, D.hole[1] + 0.012, D.hole[0], D.hole[1] + 0.02, D.hole[0] + 0.016, D.hole[1] + 0.01);
      if (sp.kind === 'boto') dot(c, -0.335, 0.05, 0.03, 0.015, 'rgba(255,90,150,.35)');
      const [x, y, r] = D.eye;
      dot(c, x, y, r * 1.35, r * 1.3, rgba(ink, 0.35));
      dot(c, x, y, r, r, '#141a33');
      dot(c, x - r * 0.3, y - r * 0.35, r * 0.36, r * 0.36, '#ffffff');
      flipper(c, ...D.flip, sp.fin, dark);
    }

    // ------------------------------------------------------------ the kraken, facing us
    function kraken(c, sp) {
      c.scale(0.9, 0.9);
      c.translate(0, -0.015);
      const arm = (x, y, a, len, curl, w, front) => {
        const pts = [];
        let th = a;
        let px = x;
        let py = y;
        for (let i = 0; i < 46; i++) {
          const t = i / 45;
          pts.push([px, py]);
          th += curl * (0.012 + 0.2 * t * t);
          px += (Math.cos(th) * len) / 45;
          py += (Math.sin(th) * len) / 45;
        }
        const S = spine(t => [...pts[Math.round(t * 45)], w * (1 - t * 0.86)], 46);
        const col = front ? sp : { top: shade(sp.top, 0.8), body: shade(sp.body, 0.62), belly: shade(sp.body, 0.7) };
        flesh(c, S, col);
        const sd = curl > 0 ? -1 : 1;
        if (front) for (let i = 3; i < 42; i += 2) {
          const q = off(S[i], sd * 0.5);
          const r = S[i].w * 0.36;
          dot(c, q[0], q[1], r, r, rgba(sp.belly, 0.95));
          dot(c, q[0], q[1], r * 0.45, r * 0.45, rgba(sp.top, 0.8));
        }
        strip(c, S, -sd * 0.6, -sd * 0.8, 0.02, 0.9);
        c.fillStyle = 'rgba(255,255,255,.22)';
        c.fill();
      };
      [[-0.14, 0.02, 2.95, 0.72, 1, 0.038], [0.14, 0.02, 0.2, 0.72, -1, 0.038], [-0.1, 0.04, 2.6, 0.62, -0.95, 0.036], [0.1, 0.04, 0.55, 0.62, 0.95, 0.036]].forEach(p => arm(...p));
      // head and mantle
      const body = () => {
        c.beginPath();
        c.moveTo(-0.15, 0.1);
        c.bezierCurveTo(-0.25, -0.02, -0.27, -0.2, -0.16, -0.31);
        c.bezierCurveTo(-0.08, -0.41, 0.08, -0.41, 0.16, -0.31);
        c.bezierCurveTo(0.27, -0.2, 0.25, -0.02, 0.15, 0.1);
        c.closePath();
      };
      body();
      const g = c.createRadialGradient(-0.06, -0.26, 0.02, 0, -0.12, 0.34);
      g.addColorStop(0, shade(sp.body, 1.6));
      g.addColorStop(0.4, sp.body);
      g.addColorStop(1, sp.top);
      c.fillStyle = g;
      c.fill();
      c.save();
      body();
      c.clip();
      for (let i = 0; i < 24; i++) dot(c, -0.2 + ((i * 41) % 100) / 250, -0.36 + ((i * 23) % 60) / 260, 0.01 + (i % 4) * 0.005, 0.009 + (i % 3) * 0.004, rgba(i % 3 ? sp.top : sp.belly, 0.35));
      [-0.1, 0, 0.1].forEach(x => line(c, rgba(sp.top, 0.55), 0.012, x * 0.8, -0.37, x * 1.5, -0.26, x * 1.1, -0.13));
      c.restore();
      dot(c, -0.08, -0.3, 0.06, 0.028, 'rgba(255,255,255,.3)');
      [-1, 1].forEach(d => {
        c.save();
        c.scale(d, 1);
        poly(c, sp.top, 0.02, 0.0, 0.05, -0.085, 0.2, -0.13, 0.24, -0.03, 0.16, 0.05);
        c.restore();
      });
      // two burning eyes
      [-1, 1].forEach(d => {
        c.save();
        c.translate(d * 0.105, -0.028);
        c.scale(-d, 1);
        eye(c, 0, 0, 0.037, sp.eye, true, shade(sp.top, 0.6));
        c.restore();
      });
      [[-0.09, 0.08, 2.2, 0.62, 0.95, 0.042], [0.09, 0.08, 0.94, 0.62, -0.95, 0.042], [-0.035, 0.09, 1.85, 0.52, -1.1, 0.04], [0.035, 0.09, 1.29, 0.52, 1.1, 0.04]].forEach(p => arm(...p, true));
      // beak
      poly(c, '#1a0a14', -0.045, 0.055, 0, 0.035, 0.045, 0.055, 0, 0.13);
      poly(c, '#e8c88a', -0.035, 0.058, 0, 0.045, 0.035, 0.058, 0, 0.1);
    }

    // ------------------------------------------------------------ the anaconda: a plush toy, on purpose. Players were
    // scared of the real thing, so: no scales, no tongue, no fangs, no slit eyes, few fat smooth rolls
    function snake(c, sp) {
      // the tail peeks out behind and ends in a heart
      const T = spine(t => [0.26 + 0.4 * t - 0.08 * t * t, 0.22 - 0.36 * t * t + 0.04 * Math.sin(t * 3), 0.085 * (1 - t * 0.62)]);
      flesh(c, T, sp);
      const e = at(T, 1);
      c.save();
      c.translate(e.x + 0.005, e.y - 0.03);
      c.rotate(0.25);
      c.fillStyle = sp.fin;
      c.beginPath();
      c.moveTo(0, 0.06);
      c.bezierCurveTo(-0.13, -0.03, -0.07, -0.12, 0, -0.055);
      c.bezierCurveTo(0.07, -0.12, 0.13, -0.03, 0, 0.06);
      c.fill();
      dot(c, -0.03, -0.045, 0.016, 0.012, 'rgba(255,255,255,.7)');
      c.restore();
      // two soft rolls, like a stack of cushions
      const roll = (x, y, rx, ry) => {
        const g = c.createLinearGradient(0, y - ry, 0, y + ry);
        g.addColorStop(0, shade(sp.body, 1.12));
        g.addColorStop(0.5, sp.body);
        g.addColorStop(1, sp.top);
        c.save();
        c.fillStyle = g;
        c.beginPath();
        c.ellipse(x, y, rx, ry, 0, 0, TAU);
        c.fill();
        c.clip();
        [-0.72, -0.36, 0, 0.36, 0.72].forEach((k, i) => dot(c, x + k * rx, y + (i % 2 ? 0.02 : -0.015), rx * 0.1, ry * 0.3, sp.spots));
        dot(c, x - rx * 0.1, y + ry * 1.0, rx * 0.8, ry * 0.42, rgba(sp.belly, 0.75));
        c.restore();
        dot(c, x - rx * 0.42, y - ry * 0.58, rx * 0.26, ry * 0.13, 'rgba(255,255,255,.55)');
      };
      roll(0.04, 0.23, 0.4, 0.125);
      dot(c, 0.03, 0.135, 0.29, 0.035, rgba(sp.top, 0.45));
      roll(0.02, 0.07, 0.31, 0.12);
      dot(c, -0.03, -0.015, 0.2, 0.035, rgba(sp.top, 0.45));
      // a big round head
      const g = c.createRadialGradient(-0.14, -0.27, 0.02, -0.05, -0.14, 0.31);
      g.addColorStop(0, shade(sp.body, 1.3));
      g.addColorStop(0.6, sp.body);
      g.addColorStop(1, sp.top);
      c.fillStyle = g;
      c.beginPath();
      c.ellipse(-0.05, -0.15, 0.27, 0.205, 0, 0, TAU);
      c.fill();
      dot(c, -0.09, -0.06, 0.17, 0.095, rgba(sp.belly, 0.9));
      dot(c, -0.12, -0.295, 0.08, 0.022, 'rgba(255,255,255,.6)');
      face(c, 'smile', -0.09, -0.155, 1.3, sp.eye);
      [-0.02, 0.02].forEach(d => dot(c, -0.09 + d, -0.108, 0.006, 0.005, rgba(sp.top, 0.9)));
      // a jungle flower behind the ear
      [[-0.5, 1], [0.9, 0.85]].forEach(([r, k]) => {
        c.save();
        c.translate(0.12, -0.3);
        c.rotate(r);
        dot(c, 0.075, 0, 0.07 * k, 0.03 * k, '#4ab86a');
        c.restore();
      });
      for (let i = 0; i < 5; i++) dot(c, 0.12 + Math.cos(i * 1.257 - 1.57) * 0.045, -0.3 + Math.sin(i * 1.257 - 1.57) * 0.045, 0.037, 0.037, i % 2 ? '#ff8ab8' : '#ff9ec6');
      dot(c, 0.12, -0.3, 0.025, 0.025, '#ffe05a');
    }

    // ------------------------------------------------------------ the crocodile god
    function croc(c, sp) {
      const S = spine(t => [-0.24 + t * 0.98, 0.05 + 0.055 * Math.sin(t * 5 + 0.2) - (t > 0.6 ? (t - 0.6) * 0.16 : 0), 0.105 * prof([[0, 0.72], [0.12, 0.9], [0.32, 1.08], [0.55, 0.72], [0.8, 0.34], [1, 0.05]], t)], 120);
      const foot = (t, s, dark) => {
        const p = off(at(S, t), -0.5);
        const q = { ...sp, body: dark ? shade(sp.body, 0.6) : sp.body };
        c.save();
        c.translate(...p);
        c.scale(s, s);
        line(c, shade(q.body, 0.7), 0.4, 0, 0, 0.35, 0.35, 0.1, 0.72);
        line(c, q.body, 0.3, 0, 0, 0.35, 0.35, 0.1, 0.72);
        [[-0.5, 0.82], [-0.38, 1.05], [-0.05, 1.14], [0.28, 1.05]].forEach(([a, b]) => {
          line(c, q.body, 0.15, 0.06, 0.74, a * 0.4, (b + 0.74) / 2, a * 0.75, b * 0.95);
          poly(c, '#fff0c0', a * 0.75 - 0.06, b * 0.95 - 0.06, a - 0.04, b + 0.1, a * 0.75 + 0.07, b * 0.95 + 0.03);
        });
        c.restore();
      };
      foot(0.24, 0.13, 1);
      foot(0.52, 0.12, 1);
      // double row of tail and back scutes
      spikes(c, S, 0.05, 0.96, 24, u => 0.045 + 0.04 * Math.sin(Math.PI * Math.min(1, u * 1.1)), shade(sp.top, 0.8), { w: 0.02, tip: sp.fin, lean: 0.55 });
      flesh(c, S, sp);
      scales(c, S, shade(sp.top, 0.55), { t0: 0.02, t1: 0.95, rows: 5, a: 0.6, lit: 0.35 });
      for (let i = 0; i < 9; i++) strip(c, S, -0.95, 0.75, 0.42 + i * 0.06, 0.445 + i * 0.06), (c.fillStyle = rgba(shade(sp.top, 0.6), 0.4)), c.fill();
      shine(c, S, 0.35, 0.02, 0.85);
      foot(0.16, 0.155);
      foot(0.44, 0.14);
      // Egyptian collar
      [[0.075, 0.105, '#1f6ad0'], [0.105, 0.13, '#ffc83a'], [0.13, 0.155, '#d0433a'], [0.155, 0.185, '#ffc83a'], [0.185, 0.21, '#1f9a8a']].forEach(([a, b, col]) => {
        strip(c, S, -1.02, 1.02, a, b);
        c.fillStyle = col;
        c.fill();
      });
      // head
      c.save();
      c.translate(-0.2, 0.02);
      c.scale(0.4, 0.4);
      c.fillStyle = '#4a0616';
      poly(c, '#4a0616', -1.28, -0.14, -0.1, 0.02, -1.14, 0.42);
      let g = c.createLinearGradient(0, 0.1, 0, 0.5);
      g.addColorStop(0, sp.body);
      g.addColorStop(1, sp.belly);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0.1, 0.05);
      c.quadraticCurveTo(-0.5, 0.2, -1.2, 0.36);
      c.quadraticCurveTo(-1.28, 0.46, -1.14, 0.48);
      c.quadraticCurveTo(-0.4, 0.46, 0.12, 0.32);
      c.fill();
      fangs(c, -1.18, 0.37, -0.3, 0.14, 11, 0.13, -1, 1);
      g = c.createLinearGradient(0, -0.35, 0, 0.12);
      g.addColorStop(0, sp.top);
      g.addColorStop(0.6, sp.body);
      g.addColorStop(1, shade(sp.body, 0.8));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0.14, 0.2);
      c.quadraticCurveTo(-0.1, 0.06, -0.6, -0.02);
      c.quadraticCurveTo(-1.0, -0.06, -1.28, -0.08);
      c.quadraticCurveTo(-1.42, -0.16, -1.32, -0.28);
      c.quadraticCurveTo(-1.2, -0.34, -1.08, -0.23);
      c.quadraticCurveTo(-0.8, -0.18, -0.52, -0.22);
      c.quadraticCurveTo(-0.4, -0.42, -0.2, -0.38);
      c.quadraticCurveTo(0.05, -0.36, 0.16, -0.2);
      c.closePath();
      c.fill();
      fangs(c, -1.3, -0.08, -0.25, 0.04, 13, 0.13, 1, 2);
      dot(c, -1.28, -0.24, 0.035, 0.025, '#0c140c');
      for (let i = 0; i < 6; i++) dot(c, -1.0 + i * 0.09, -0.16, 0.022, 0.016, rgba(shade(sp.top, 0.5), 0.7));
      line(c, 'rgba(255,255,255,.35)', 0.025, -1.24, -0.29, -1.05, -0.2, -0.54, -0.2);
      eye(c, -0.3, -0.24, 0.062, sp.eye, true, shade(sp.top, 0.5));
      // sun disc between two plumes
      lamp(c, -0.05, -0.66, 0.5, '#ffd23a');
      [[-1, '#1f9a8a'], [1, '#1f6ad0']].forEach(([d, col]) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(-0.05, -0.34);
        c.quadraticCurveTo(-0.05 + d * 0.38, -0.6, -0.05 + d * 0.24, -1.0);
        c.quadraticCurveTo(-0.05 + d * 0.04, -0.7, -0.05, -0.34);
        c.fill();
        line(c, '#ffe08a', 0.02, -0.05, -0.36, -0.05 + d * 0.16, -0.64, -0.05 + d * 0.22, -0.92);
      });
      g = c.createRadialGradient(-0.1, -0.72, 0, -0.05, -0.66, 0.18);
      g.addColorStop(0, '#fff6c0');
      g.addColorStop(0.6, '#ffb82a');
      g.addColorStop(1, '#e0641a');
      dot(c, -0.05, -0.66, 0.17, 0.17, g);
      c.restore();
    }

    // the mummy: a bandaged fish with green fire behind the wrapping
    function mummy(c, sp) {
      const S = spine(t => [-0.46 + t * 0.8, 0.02 + 0.045 * Math.sin(t * 4.6), 0.165 * prof([[0, 0.3], [0.07, 0.66], [0.26, 1], [0.5, 0.86], [0.8, 0.36], [1, 0.18]], t)], 110);
      const e = S[S.length - 1];
      lamp(c, -0.05, 0, 0.5, sp.eye);
      // torn cloth for fins and tail
      [[-0.8, 0.36], [-0.4, 0.4], [0, 0.34], [0.4, 0.4], [0.8, 0.34]].forEach(([a, l], i) => veil(c, e.x - 0.03, e.y, a, l * 0.85, 0.036, i % 2 ? sp.fin : sp.body, { ph: i * 1.4, tip: sp.tip, a: 1, end: 0.65, lines: 2 }));
      ridge(c, S, 0.22, 0.72, u => 0.14 * Math.sin(Math.PI * (0.2 + u * 0.7)), sp.fin, { rays: 7, cut: 0.5, tip: sp.tip, ta: 1 });
      ridge(c, S, 0.5, 0.74, () => 0.08, sp.fin, { side: -1, rays: 4, cut: 0.5, tip: sp.tip, ta: 1 });
      strip(c, S, -1, 1);
      c.fillStyle = '#1c1a14';
      c.fill();
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      for (let i = 0; i < 17; i++) {
        const t = 0.03 + i * 0.058;
        const p = at(S, t);
        const q = at(S, Math.min(1, t + 0.05 + (i % 3) * 0.02));
        const a = off(p, 1.15);
        const b = off(q, -1.15);
        const w = 0.052 + (i % 3) * 0.006;
        line(c, '#8a744a', w + 0.008, a[0], a[1], (a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2, b[0], b[1]);
        line(c, i % 2 ? sp.body : shade(sp.body, 0.9), w, a[0], a[1], (a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2, b[0], b[1]);
        line(c, 'rgba(255,255,255,.4)', 0.006, a[0] - 0.012, a[1], (a[0] + b[0]) / 2 + 0.018, (a[1] + b[1]) / 2, b[0] - 0.012, b[1]);
      }
      // gaps where the green light leaks out
      [[0.42, 0.35, 0.05], [0.62, -0.2, 0.036], [0.3, -0.6, 0.03]].forEach(([t, k, l]) => {
        const [x, y] = off(at(S, t), k);
        lamp(c, x, y, l * 2.2, sp.eye);
        dot(c, x, y, l, l * 0.3, '#10241c');
        dot(c, x, y, l * 0.7, l * 0.14, sp.eye);
      });
      strip(c, S, -1, -0.35);
      c.fillStyle = 'rgba(90,66,30,.25)';
      c.fill();
      c.restore();
      // eye socket and crooked mouth
      const h1 = off(at(S, 0.13), 0.12);
      dot(c, h1[0], h1[1], 0.062, 0.05, '#14120e');
      lamp(c, h1[0], h1[1], 0.13, sp.eye);
      dot(c, h1[0], h1[1], 0.028, 0.028, sp.eye);
      dot(c, h1[0] - 0.006, h1[1] - 0.006, 0.013, 0.013, '#ffffff');
      const m = S[1];
      line(c, '#14120e', 0.024, m.x + 0.002, m.y + 0.034, m.x + 0.05, m.y + 0.07, m.x + 0.11, m.y + 0.05);
      fangs(c, m.x + 0.012, m.y + 0.036, m.x + 0.1, m.y + 0.052, 5, 0.018, 1, 9);
      // a golden scarab holds the wrapping
      const [sx, sy] = off(at(S, 0.36), -0.1);
      [-1, 1].forEach(d => fan(c, sx, sy, d > 0 ? -0.35 : Math.PI + 0.35, d > 0 ? 0.3 : Math.PI - 0.3, 0.095, '#1f6ad0', { n: 4, tip: '#ffc83a', ta: 1, notch: 0.1 }));
      dot(c, sx, sy, 0.026, 0.036, '#ffc83a');
      dot(c, sx, sy + 0.006, 0.019, 0.024, '#1f9a8a');
      dot(c, sx, sy - 0.044, 0.015, 0.015, '#ff5a3a');
      veil(c, ...off(at(S, 0.3), -0.7), 0.9, 0.24, 0.026, sp.body, { a: 1, end: 0.7, lines: 2 });
      sparks(c, [[-0.56, -0.22, 0.035], [0.5, -0.3, 0.04], [-0.2, 0.32, 0.03]], sp.eye);
    }
    // the old covered bridge that grew onto the monster's back
    function bridge(c, S) {
      const p = at(S, 0.42);
      c.save();
      c.translate(p.x, p.y - p.w * 0.75);
      c.rotate(-0.04);
      c.scale(0.95, 0.95);
      const red = '#a83a2a';
      c.fillStyle = '#7a6a58';
      c.beginPath();
      c.moveTo(-0.24, 0.05);
      c.quadraticCurveTo(0, -0.05, 0.24, 0.05);
      c.lineTo(0.24, 0.0);
      c.quadraticCurveTo(0, -0.1, -0.24, 0.0);
      c.fill();
      poly(c, '#5a2418', -0.17, -0.02, -0.17, -0.12, 0.17, -0.12, 0.17, -0.02, 0, -0.055);
      for (let i = 0; i < 7; i++) line(c, red, 0.012, -0.165 + i * 0.055, -0.025 - 0.018 * Math.sin((i / 6) * Math.PI), -0.165 + i * 0.055, -0.08, -0.165 + i * 0.055, -0.13);
      [-0.1, 0, 0.1].forEach(x => {
        lamp(c, x, -0.085, 0.05, '#ffb84d');
        dot(c, x, -0.085, 0.012, 0.014, '#ffd27a');
      });
      c.fillStyle = '#4a5048';
      c.beginPath();
      c.moveTo(-0.225, -0.13);
      c.quadraticCurveTo(-0.15, -0.14, -0.12, -0.2);
      c.quadraticCurveTo(0, -0.215, 0.12, -0.2);
      c.quadraticCurveTo(0.15, -0.14, 0.225, -0.13);
      c.quadraticCurveTo(0, -0.105, -0.225, -0.13);
      c.fill();
      for (let i = 0; i < 9; i++) line(c, 'rgba(255,255,255,.16)', 0.005, -0.1 + i * 0.025, -0.2, -0.13 + i * 0.033, -0.16, -0.16 + i * 0.04, -0.125);
      line(c, '#c8a85a', 0.01, -0.125, -0.203, 0, -0.22, 0.125, -0.203);
      c.restore();
    }

    // ------------------------------------------------------------ the moon fish: a full moon with fins of night sky
    function moonfish(c, sp) {
      c.scale(0.92, 0.92);
      const tip = sp.tip;
      [[-0.95, 0.5, 0.05], [0.95, 0.5, 0.05], [-0.45, 0.42, 0.045], [0.45, 0.42, 0.045], [0, 0.36, 0.05]].forEach(([a, l, w], i) => veil(c, 0.17, Math.sin(a) * 0.09, a * 0.62, l, w, sp.fin, { ph: i * 1.3, tip, a: 0.9, lines: 3 }));
      veil(c, -0.02, -0.21, -0.62, 0.42, 0.055, sp.fin, { ph: 1, tip, a: 0.95 });
      veil(c, -0.02, 0.21, 0.62, 0.42, 0.055, sp.fin, { ph: 3, tip, a: 0.95 });
      lamp(c, -0.08, 0, 0.42, '#fff2c0');
      const g = c.createRadialGradient(-0.16, -0.09, 0.02, -0.08, 0, 0.27);
      g.addColorStop(0, '#fffef0');
      g.addColorStop(0.55, '#fbeebc');
      g.addColorStop(1, '#a8b4e8');
      dot(c, -0.08, 0, 0.265, 0.255, g);
      [[0.04, -0.12, 0.045], [0.08, 0.05, 0.06], [-0.04, 0.15, 0.04], [-0.06, -0.18, 0.025], [0.1, -0.03, 0.02], [0.03, 0.14, 0.018]].forEach(([x, y, r]) => {
        dot(c, x, y, r, r * 0.92, 'rgba(150,156,210,.38)');
        dot(c, x + r * 0.12, y + r * 0.14, r * 0.82, r * 0.74, 'rgba(255,246,206,.55)');
      });
      // the dark side wraps the back as a crescent
      if (!flat) {
        c.save();
        c.beginPath();
        c.ellipse(-0.08, 0, 0.265, 0.255, 0, 0, TAU);
        c.arc(-0.17, 0, 0.29, 0, TAU);
        c.clip('evenodd');
        dot(c, -0.08, 0, 0.265, 0.255, 'rgba(44,58,140,.55)');
        sparks(c, [[0.14, -0.08, 0.02], [0.155, 0.06, 0.024], [0.09, 0.15, 0.016]], '#fff0b0');
        c.restore();
      }
      eye(c, -0.22, -0.04, 0.034, '#5a7cf0');
      line(c, '#7a84c0', 0.009, -0.335, 0.045, -0.31, 0.068, -0.28, 0.055);
      dot(c, -0.24, 0.045, 0.026, 0.014, 'rgba(255,150,170,.5)');
      veil(c, -0.08, 0.06, 0.5, 0.24, 0.045, sp.fin, { ph: 2, tip, a: 0.95 });
      sparks(c, [[-0.5, -0.24, 0.04], [0.32, -0.33, 0.04], [0.66, 0.02, 0.035], [-0.42, 0.27, 0.03], [0.4, 0.32, 0.028]], '#fff0b0');
    }

    // ------------------------------------------------------------ the ice whale: a chubby narwhal with a crystal tusk
    function narwhal(c, sp) {
      const S = spine(t => [-0.36 + t * 0.8, 0.05 - 0.09 * Math.sin(t * Math.PI * 0.9), 0.175 * prof([[0, 0.4], [0.05, 0.74], [0.2, 1], [0.42, 0.96], [0.72, 0.5], [0.93, 0.16], [1, 0.14]], t)]);
      const e = S[S.length - 1];
      [[-0.85, 0.24], [0.5, 0.2]].forEach(([a, l]) => {
        c.fillStyle = sp.fin;
        c.beginPath();
        c.moveTo(e.x - 0.03, e.y);
        c.quadraticCurveTo(e.x + Math.cos(a - 0.5) * l * 0.7, e.y + Math.sin(a - 0.5) * l * 0.7, e.x + Math.cos(a) * l, e.y + Math.sin(a) * l);
        c.quadraticCurveTo(e.x + Math.cos(a) * l * 0.5, e.y + Math.sin(a) * l * 0.3, e.x + 0.02, e.y + 0.01);
        c.fill();
      });
      // tusk with a spiral groove
      if (!sp.muzzle) {
      const g = c.createLinearGradient(-0.35, 0, -0.77, -0.16);
      g.addColorStop(0, '#7cc8f4');
      g.addColorStop(1, '#ffffff');
      lamp(c, -0.66, -0.13, 0.14, '#8fe3ff');
      poly(c, g, -0.33, -0.05, -0.77, -0.175, -0.34, 0.0);
      for (let i = 0; i < 8; i++) line(c, 'rgba(60,140,210,.6)', 0.006, -0.37 - i * 0.045, -0.062 - i * 0.0135, -0.375 - i * 0.045, -0.04 - i * 0.0135, -0.36 - i * 0.045, -0.018 - i * 0.0165);
      }
      flesh(c, S, sp);
      shine(c, S, 0.6, 0.05, 0.8);
      if (sp.muzzle) {
        // the dugong's soft downturned nose, and the seagrass it grazes on
        dot(c, -0.35, 0.115, 0.075, 0.066, sp.muzzle);
        dot(c, -0.365, 0.09, 0.04, 0.018, 'rgba(255,255,255,.35)');
        [[-0.385, 0.085], [-0.35, 0.08]].forEach(([x, y]) => dot(c, x, y, 0.009, 0.007, '#4a5060'));
        [[-0.38, 0.13], [-0.35, 0.14], [-0.32, 0.135]].forEach(([x, y]) => dot(c, x, y, 0.005, 0.005, '#6a7080'));
        [[-0.4, 0.17, 1], [-0.34, 0.18, -1], [-0.37, 0.18, 0.2]].forEach(([x, y, d]) => line(c, '#5ad07a', 0.017, x, y, x - 0.03 * d, y + 0.08, x + 0.03 * d, y + 0.15));
      }
      const ep = off(at(S, 0.12), -0.02);
      eye(c, ep[0], ep[1], 0.02, '#2f6ab0');
      if (!sp.muzzle) line(c, 'rgba(30,80,140,.8)', 0.009, S[0].x + 0.0, S[0].y + 0.06, S[0].x + 0.05, S[0].y + 0.1, S[0].x + 0.1, S[0].y + 0.075);
      dot(c, ep[0] + 0.01, ep[1] + 0.055, 0.03, 0.015, 'rgba(255,150,190,.45)');
      const pf = off(at(S, 0.34), -0.6);
      c.fillStyle = sp.fin;
      c.beginPath();
      c.moveTo(pf[0] - 0.05, pf[1]);
      c.quadraticCurveTo(pf[0] - 0.02, pf[1] + 0.14, pf[0] + 0.12, pf[1] + 0.15);
      c.quadraticCurveTo(pf[0] + 0.1, pf[1] + 0.04, pf[0] + 0.06, pf[1] - 0.02);
      c.fill();
    }

    // ------------------------------------------------------------ the whale lord: an old humpback, arched as if breaching, with wing-long flippers
    function humpback(c, sp) {
      const S = spine(t => [-0.5 + t * 0.96, 0.1 - 0.2 * Math.sin(t * Math.PI * 0.92) + 0.05 * t, 0.165 * prof([[0, 0.2], [0.05, 0.5], [0.2, 0.92], [0.4, 1], [0.7, 0.5], [0.92, 0.16], [1, 0.14]], t)], 110);
      const e = S[S.length - 1];
      const flip = (x, y, a, l, w, col) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        const g = c.createLinearGradient(0, 0, l, 0);
        g.addColorStop(0, col);
        g.addColorStop(1, sp.belly);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, -w * 0.6);
        for (let i = 1; i <= 6; i++) c.quadraticCurveTo(l * (i - 0.5) / 6, -w * (1.15 - i * 0.13), l * i / 6, -w * (0.72 - i * 0.1));
        c.quadraticCurveTo(l * 0.5, w * 1.1, 0, w * 0.7);
        c.fill();
        c.restore();
      };
      flip(-0.13, 0.08, 0.75, 0.26, 0.045, shade(sp.fin, 0.7));
      [[-1.0, 0.27], [0.45, 0.25]].forEach(([a, l]) => {
        c.fillStyle = sp.fin;
        c.beginPath();
        c.moveTo(e.x - 0.03, e.y);
        c.quadraticCurveTo(e.x + Math.cos(a - 0.5) * l * 0.7, e.y + Math.sin(a - 0.5) * l * 0.7, e.x + Math.cos(a) * l, e.y + Math.sin(a) * l);
        c.quadraticCurveTo(e.x + Math.cos(a) * l * 0.5, e.y + Math.sin(a) * l * 0.3, e.x + 0.02, e.y + 0.01);
        c.fill();
      });
      spikes(c, S, 0.66, 0.66, 1, () => 0.055, sp.fin, { w: 0.04, tip: sp.fin, lean: 0.8 });
      flesh(c, S, sp);
      // throat pleats
      c.strokeStyle = rgba(shade(sp.top, 0.7), 0.6);
      c.lineWidth = 0.006;
      for (let j = 0; j < 7; j++) {
        c.beginPath();
        for (let i = 4; i < 52 - j * 3; i++) c.lineTo(...off(S[i], -0.3 - j * 0.095));
        c.stroke();
      }
      shine(c, S, 0.35, 0.06, 0.85);
      // knobs, barnacles and scars of a long life
      [[0.03, 0.7], [0.06, 0.85], [0.1, 0.9], [0.14, 0.92], [0.05, 0.4], [0.09, 0.55]].forEach(([t, k]) => dot(c, ...off(at(S, t), k), 0.013, 0.011, shade(sp.body, 1.35)));
      [[0.2, 0.75], [0.23, 0.6], [0.19, 0.55], [0.5, 0.7], [0.53, 0.55]].forEach(([t, k], i) => {
        const [x, y] = off(at(S, t), k);
        const r = 0.015 + (i % 3) * 0.004;
        dot(c, x, y, r, r * 0.9, sp.barn);
        dot(c, x, y, r * 0.45, r * 0.4, '#5a5a5a');
      });
      [[0.33, 0.7, 0.42, 0.15], [0.37, 0.75, 0.46, 0.25], [0.62, 0.6, 0.68, 0]].forEach(([a, b, d, q]) => {
        const p = off(at(S, a), b);
        const r = off(at(S, d), q);
        line(c, rgba(sp.scar, 0.65), 0.007, p[0], p[1], (p[0] + r[0]) / 2 + 0.01, (p[1] + r[1]) / 2, r[0], r[1]);
      });
      const m = S[0];
      line(c, shade(sp.top, 0.5), 0.011, m.x + 0.004, m.y + 0.01, m.x + 0.1, m.y + 0.02, m.x + 0.17, m.y + 0.05);
      const ep = off(at(S, 0.19), -0.12);
      lamp(c, ep[0], ep[1], 0.07, sp.eye);
      eye(c, ep[0], ep[1], 0.017, sp.eye);
      line(c, shade(sp.top, 0.5), 0.011, ep[0] - 0.03, ep[1] - 0.024, ep[0], ep[1] - 0.038, ep[0] + 0.034, ep[1] - 0.022);
      flip(...off(at(S, 0.31), -0.5), 1.0, 0.36, 0.06, sp.fin);
    }

    // ------------------------------------------------------------ a silk carp lantern that swims
    function lanternfish(c, sp) {
      const S = spine(t => [-0.42 + t * 0.74, 0.03 * Math.sin(t * 4), 0.17 * prof([[0, 0.12], [0.07, 0.5], [0.24, 1], [0.45, 1], [0.75, 0.6], [1, 0.26]], t)]);
      const e = S[S.length - 1];
      // paper tail in three folds
      [[-0.62, 0.36], [0, 0.3], [0.62, 0.36]].forEach(([a, l], i) => fan(c, e.x - 0.01, e.y + a * 0.03, a - 0.3, a + 0.3, l, i === 1 ? sp.fin : sp.tip, { n: 4, tip: '#ffe08a', notch: 0.2, ta: 0.9, ray: 0.6 }));
      ridge(c, S, 0.22, 0.7, u => 0.13 * Math.sin(Math.PI * (0.2 + u * 0.7)), sp.tip, { rays: 6, tip: sp.fin, cut: 0.4, ta: 1, ray: 0.6, lean: 0.4 });
      ridge(c, S, 0.4, 0.72, () => 0.07, sp.tip, { side: -1, rays: 4, tip: sp.fin, cut: 0.4, ta: 1, ray: 0.6 });
      strip(c, S, -1, 1);
      c.fillStyle = sp.body;
      c.fill();
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      // silk panels, brighter toward the candle in the middle
      for (let i = 0; i < 8; i++) {
        strip(c, S, -1, 1, 0.2 + i * 0.1, 0.3 + i * 0.1);
        c.fillStyle = i % 2 ? sp.top : '#ffb03a';
        c.fill();
      }
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
        const [x, y] = off(at(S, 0.27 + i * 0.1), -0.7 + j * 0.46 + (i % 2) * 0.2);
        c.strokeStyle = 'rgba(255,240,180,.75)';
        c.lineWidth = 0.006;
        c.beginPath();
        c.arc(x, y, 0.034, -1.4, 1.4);
        c.stroke();
      }
      lamp(c, -0.06, 0.02, 0.27, '#fff2a0');
      lamp(c, -0.06, 0.02, 0.15, '#ffffff');
      c.restore();
      // bamboo ribs and gold rims
      [0.2, 0.4, 0.6, 0.8, 1].forEach(t => {
        const p = at(S, t);
        const a = off(p, 1);
        const b = off(p, -1);
        line(c, '#ffd86a', 0.012, a[0], a[1], p.x + p.w * 0.35, p.y, b[0], b[1]);
      });
      strip(c, S, -1, 1);
      c.strokeStyle = '#ffd86a';
      c.lineWidth = 0.011;
      c.stroke();
      const h1 = at(S, 0.1);
      eye(c, h1.x + 0.015, h1.y - h1.w * 0.25, 0.034, '#ffffff');
      line(c, '#a82a1a', 0.012, S[0].x + 0.005, S[0].y + 0.02, S[0].x + 0.03, S[0].y + 0.05, S[0].x + 0.075, S[0].y + 0.045);
      dot(c, h1.x + 0.03, h1.y + 0.055, 0.024, 0.014, 'rgba(255,90,90,.6)');
      fan(c, -0.12, 0.08, 1.4, 0.4, 0.15, sp.tip, { n: 5, tip: '#ffe08a', ta: 1, ray: 0.6, notch: 0.25 });
      // hanging cord above, tassels below
      line(c, '#ffd86a', 0.008, -0.05, -0.17, -0.04, -0.3, -0.08, -0.39);
      [-0.14, 0.06].forEach((x, i) => {
        const y = 0.165 - i * 0.02;
        line(c, '#ffd86a', 0.007, x, y, x, y + 0.04, x, y + 0.07);
        dot(c, x, y + 0.075, 0.018, 0.018, '#ffd23a');
        [-0.014, 0, 0.014].forEach(d => line(c, '#e83a2a', 0.009, x, y + 0.085, x + d, y + 0.13, x + d * 1.6, y + 0.18));
      });
    }

    // five-petal flower
    function flower(c, x, y, r, col, core, rot = 0) {
      for (let i = 0; i < 5; i++) {
        c.save();
        c.translate(x, y);
        c.rotate(rot + (i / 5) * TAU);
        const g = c.createLinearGradient(0, 0, r, 0);
        g.addColorStop(0, shade(col, 0.85));
        g.addColorStop(1, shade(col, 1.45));
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(r * 0.3, -r * 0.62, r * 0.95, -r * 0.55, r, -r * 0.1);
        c.lineTo(r * 0.88, 0);
        c.lineTo(r, r * 0.1);
        c.bezierCurveTo(r * 0.95, r * 0.55, r * 0.3, r * 0.62, 0, 0);
        c.fill();
        line(c, rgba(core, 0.9), r * 0.05, r * 0.1, 0, r * 0.25, 0, r * 0.42, 0);
        dot(c, r * 0.45, 0, r * 0.06, r * 0.06, '#fff2a0');
        c.restore();
      }
      dot(c, x, y, r * 0.14, r * 0.14, core);
    }
    // the blossom spirit: its fins are petals and its tail is a whole flower
    function blossom(c, sp) {
      const S = spine(t => [-0.42 + t * 0.62, 0.035 * Math.sin(t * 4.4), 0.125 * prof([[0, 0.05], [0.07, 0.5], [0.26, 1], [0.5, 0.95], [0.8, 0.46], [1, 0.2]], t)]);
      const petal = (x, y, a, l, w, k = 1) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        const g = c.createLinearGradient(0, 0, l, 0);
        g.addColorStop(0, shade(sp.fin, 0.92 * k));
        g.addColorStop(1, sp.tip);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(0, 0);
        c.bezierCurveTo(l * 0.3, -w, l * 0.95, -w, l, -w * 0.18);
        c.lineTo(l * 0.9, 0);
        c.lineTo(l, w * 0.18);
        c.bezierCurveTo(l * 0.95, w, l * 0.3, w, 0, 0);
        c.fill();
        [-0.45, 0, 0.45].forEach(q => line(c, 'rgba(255,255,255,.55)', 0.005, l * 0.12, 0, l * 0.5, w * q * 0.8, l * 0.8, w * q));
        c.restore();
      };
      const e = S[S.length - 1];
      [[-1.05, 0.3], [1.05, 0.3], [-0.5, 0.37], [0.5, 0.37], [0, 0.35]].forEach(([a, l], i) => petal(e.x - 0.02, e.y, a, l, 0.095, i > 3 ? 1.1 : 1));
      [[0.3, -1.5, 0.15], [0.42, -1.2, 0.19], [0.55, -0.9, 0.17]].forEach(([t, a, l]) => petal(...off(at(S, t), 0.7), a, l, 0.06));
      petal(...off(at(S, 0.6), -0.7), 0.95, 0.15, 0.05);
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      [[0.3, 0.75, 0.07], [0.52, 0.2, 0.06], [0.72, 0.6, 0.045]].forEach(([t, k, r], i) => flower(c, ...off(at(S, t), k), r, sp.patch, '#d8386a', i));
      c.restore();
      shine(c, S, 0.55, 0.08, 0.85);
      petal(...off(at(S, 0.32), -0.45), 0.85, 0.18, 0.06, 1.05);
      const h1 = at(S, 0.11);
      eye(c, h1.x + 0.012, h1.y - h1.w * 0.15, 0.03, '#ff6a9a');
      [[-0.02, -0.03], [0.0, -0.04]].forEach(([a, b]) => line(c, '#a8305a', 0.006, h1.x + 0.04 + a, h1.y - 0.045 + b * 0.2, h1.x + 0.05, h1.y - 0.06, h1.x + 0.07 + a, h1.y - 0.062));
      line(c, '#d8487a', 0.008, S[0].x + 0.005, S[0].y + 0.02, S[0].x + 0.025, S[0].y + 0.036, S[0].x + 0.05, S[0].y + 0.026);
      dot(c, h1.x + 0.02, h1.y + 0.04, 0.022, 0.012, 'rgba(255,90,140,.5)');
      line(c, '#7a4a3a', 0.012, h1.x + 0.06, h1.y - 0.08, h1.x + 0.12, h1.y - 0.16, h1.x + 0.22, h1.y - 0.19);
      flower(c, h1.x + 0.085, h1.y - 0.115, 0.07, sp.patch, '#d8386a', 0.4);
      flower(c, h1.x + 0.2, h1.y - 0.19, 0.045, '#ffb0cc', '#d8386a', 1.1);
    }

    // ------------------------------------------------------------ the apricot phoenix: peacock tail of golden blossom
    function phoenix(c, sp) {
      [[-0.75, 0.62], [-0.45, 0.72], [-0.15, 0.76], [0.15, 0.74], [0.45, 0.66]].forEach(([a, l], i) => {
        const ang = a * 0.62;
        const x = 0.06 + Math.cos(ang) * l * 0.84;
        const y = Math.sin(ang) * l * 0.84;
        veil(c, 0.06, a * 0.05, ang, l * 0.84, 0.04, i % 2 ? sp.fin : sp.tip, { ph: i * 1.2, amp: 0.05, tip: '#ffe08a', a: 0.95, end: 0.6, lines: 1 });
        lamp(c, x, y, 0.1, '#ffd23a');
        flower(c, x, y, 0.066, '#ffc81a', '#d8541a', i);
      });
      // wings swept up and down
      [[-1.95, -0.75, 0.33], [-1.6, -0.7, 0.22]].forEach(([a, b, l], i) => fan(c, -0.1, -0.05, a, b, u => l * (0.7 + 0.45 * u), i ? '#ffd23a' : sp.fin, { n: 7, tip: i ? '#fff2a0' : '#ff9a2a', notch: 0.3, ta: 1, root: 0.05, bend: 0.3 }));
      fan(c, -0.08, 0.06, 1.6, 0.6, u => 0.2 + 0.06 * u, sp.fin, { n: 6, tip: '#ffe08a', notch: 0.3, ta: 1, root: 0.04 });
      const S = spine(t => [-0.4 + t * 0.52, -0.1 + 0.1 * Math.sin(t * 2.2), 0.1 * prof([[0, 0.25], [0.12, 0.52], [0.3, 0.6], [0.6, 1], [0.85, 0.7], [1, 0.42]], t)]);
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.3, rows: 6, a: 0.6, lit: 0.6, fill: '#fff2a0' });
      shine(c, S, 0.5, 0.06, 0.9);
      const m = S[0];
      [[-2.0, 0.13], [-1.6, 0.17], [-1.2, 0.17]].forEach(([a, l], i) => {
        veil(c, m.x + 0.07, m.y - 0.035, a + 0.35, l, 0.018, sp.tip, { ph: i, a: 1, end: 0.9, lines: 0 });
        dot(c, m.x + 0.07 + Math.cos(a + 0.35) * l, m.y - 0.035 + Math.sin(a + 0.35) * l, 0.016, 0.016, '#ffd23a');
      });
      poly(c, '#ff8a1a', m.x + 0.02, m.y - 0.022, m.x - 0.075, m.y + 0.022, m.x + 0.02, m.y + 0.026);
      line(c, '#a84a0a', 0.005, m.x - 0.06, m.y + 0.018, m.x - 0.02, m.y + 0.006, m.x + 0.015, m.y + 0.008);
      eye(c, m.x + 0.06, m.y - 0.008, 0.02, '#ff5a2a');
    }

    // ------------------------------------------------------------ the new-year firework fish
    function firework(c, sp) {
      const burst = (x, y, r, cols, n) => {
        lamp(c, x, y, r * 0.9, cols[0]);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU + 0.1;
          const col = cols[i % cols.length];
          const k = i % 2 ? 1 : 0.72;
          line(c, rgba(col, 0.9), r * 0.045, x + Math.cos(a) * r * 0.2, y + Math.sin(a) * r * 0.2, x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, x + Math.cos(a) * r * k, y + Math.sin(a) * r * k);
          dot(c, x + Math.cos(a) * r * k, y + Math.sin(a) * r * k, r * 0.055, r * 0.055, '#ffffff');
        }
      };
      burst(0.42, 0, 0.33, ['#ff4d8a', '#ffd23a', '#5ad8ff'], 22);
      burst(0.04, -0.24, 0.15, ['#ffd23a', '#ff7a3a'], 12);
      burst(0.1, 0.25, 0.13, ['#7ee88a', '#5ad8ff'], 12);
      const S = spine(t => [-0.46 + t * 0.78, 0.025 * Math.sin(t * 5), 0.115 * prof([[0, 0.05], [0.08, 0.5], [0.28, 1], [0.55, 0.85], [1, 0.12]], t)]);
      fan(c, -0.02, -0.08, -1.9, -0.6, 0.18, sp.fin, { n: 7, tip: sp.tip, notch: 0.4, root: 0.05 });
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      // a city night on its flank: windows and sparks
      for (let i = 0; i < 34; i++) dot(c, ...off(at(S, 0.2 + ((i * 31) % 76) / 100), -0.8 + ((i * 43) % 160) / 100), 0.006 + (i % 3) * 0.003, 0.006 + (i % 3) * 0.003, ['#ffd23a', '#ff7ab8', '#7ee8ff', '#ffffff'][i % 4]);
      c.restore();
      shine(c, S, 0.5, 0.08, 0.8);
      fan(c, -0.16, 0.06, 1.3, 0.35, 0.15, sp.fin, { n: 5, tip: sp.tip, notch: 0.3 });
      const h1 = at(S, 0.12);
      eye(c, h1.x, h1.y - 0.018, 0.028, '#ffd23a');
      line(c, '#ffd0e8', 0.008, S[0].x + 0.005, S[0].y + 0.02, S[0].x + 0.03, S[0].y + 0.045, S[0].x + 0.06, S[0].y + 0.034);
      sparks(c, [[0.7, -0.2, 0.04], [0.66, 0.24, 0.035], [-0.3, -0.26, 0.035], [-0.42, 0.24, 0.028]], '#ffd23a');
    }

    // ------------------------------------------------------------ the Nian: lion mane, bull horn, fish tail
    function nian(c, sp) {
      const S = spine(t => [-0.16 + t * 0.74, 0.05 + 0.06 * Math.sin(t * 5.2), 0.15 * prof([[0, 0.9], [0.25, 1], [0.6, 0.62], [1, 0.16]], t)], 110);
      const e = S[S.length - 1];
      [[-0.75, 0.3], [-0.3, 0.27], [0.15, 0.26], [0.6, 0.27]].forEach(([a, l], i) => veil(c, e.x - 0.05, e.y, a, l * 0.85, 0.055, i % 2 ? sp.tip : sp.fin, { ph: i, tip: '#ffe08a', a: 1, end: 0.8, amp: 0.18 }));
      leg(c, { ...sp, body: shade(sp.body, 0.6) }, at(S, 0.16), 0.19);
      leg(c, { ...sp, body: shade(sp.body, 0.6) }, at(S, 0.56), 0.15);
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.1, rows: 6, a: 0.7, lit: 0.5, fill: '#ffe08a' });
      for (let i = 0; i < 8; i++) veil(c, ...off(at(S, 0.12 + i * 0.1), 0.85), -0.75, 0.15 - i * 0.011, 0.028, i % 2 ? sp.fin : sp.tip, { ph: i, tip: '#ffe08a', a: 1, end: 0.9, lines: 0 });
      leg(c, sp, at(S, 0.08), 0.21);
      leg(c, sp, at(S, 0.47), 0.17);
      // mane, three rings of flame
      [[0.36, sp.tip, 17], [0.3, sp.fin, 15], [0.235, '#ffd23a', 13]].forEach(([l, col, n], k) => {
        for (let i = 0; i < n; i++) {
          const a = -2.75 + (i / (n - 1)) * 5.1;
          veil(c, -0.28 + Math.cos(a) * 0.09, -0.02 + Math.sin(a) * 0.09, a, l - 0.05, 0.036, col, { ph: i + k, tip: k ? shade2(col) : '#ff9a3a', a: 1, end: 1, amp: 0.1, lines: 0 });
        }
      });
      c.save();
      c.translate(-0.3, 0.0);
      c.scale(0.235, 0.235);
      // horn
      let g = c.createLinearGradient(0, -0.6, -0.3, -1.6);
      g.addColorStop(0, '#c8861a');
      g.addColorStop(1, '#fff6c8');
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-0.34, -0.55);
      c.quadraticCurveTo(-0.35, -1.15, -0.72, -1.55);
      c.quadraticCurveTo(-0.02, -1.35, 0.12, -0.55);
      c.fill();
      [0, 1, 2].forEach(i => line(c, 'rgba(120,60,0,.5)', 0.035, -0.32 - i * 0.05, -0.74 - i * 0.2, -0.1 - i * 0.07, -0.68 - i * 0.22, 0.07 - i * 0.1, -0.76 - i * 0.2));
      // ears
      [[-0.75, -0.55, -1.15, -1.0], [0.42, -0.5, 0.85, -0.92]].forEach(([x, y, X, Y]) => poly(c, sp.body, x - 0.05, y + 0.25, X, Y, x + 0.25, y));
      // head and jaws
      g = c.createRadialGradient(-0.3, -0.35, 0.1, -0.15, 0, 1.05);
      g.addColorStop(0, shade(sp.body, 1.35));
      g.addColorStop(0.55, sp.body);
      g.addColorStop(1, sp.top);
      dot(c, -0.12, -0.05, 0.86, 0.72, g);
      c.fillStyle = '#4a0610';
      c.beginPath();
      c.moveTo(-0.98, 0.1);
      c.quadraticCurveTo(-0.3, 0.3, 0.42, 0.12);
      c.quadraticCurveTo(0.34, 0.86, -0.28, 0.9);
      c.quadraticCurveTo(-0.9, 0.86, -0.98, 0.1);
      c.fill();
      dot(c, -0.3, 0.68, 0.3, 0.17, '#ff5a6a');
      fangs(c, -0.94, 0.14, 0.38, 0.15, 8, 0.2, 1, 1);
      fangs(c, -0.72, 0.82, 0.16, 0.78, 6, 0.2, -1, 0);
      // muzzle, nose, brows of gold
      dot(c, -0.62, 0.0, 0.34, 0.2, '#ffd86a');
      dot(c, -0.08, 0.02, 0.34, 0.2, '#ffd86a');
      dot(c, -0.38, -0.12, 0.2, 0.14, '#3a0a10');
      dot(c, -0.43, -0.17, 0.06, 0.03, 'rgba(255,255,255,.6)');
      eye(c, -0.66, -0.32, 0.12, sp.eye, true, sp.top);
      c.save();
      c.translate(0.08, -0.32);
      c.scale(-1, 1);
      eye(c, 0, 0, 0.12, sp.eye, true, sp.top);
      c.restore();
      [[-0.88, -0.5, -1], [0.3, -0.5, 1]].forEach(([x, y, d]) => line(c, '#ffd23a', 0.1, x - d * 0.42, y + 0.02, x - d * 0.1, y - 0.18, x + d * 0.14, y + 0.0));
      line(c, '#ffd23a', 0.05, -0.36, -0.42, -0.28, -0.52, -0.36, -0.6);
      [[-0.75, 0.95, 2.2], [-0.4, 1.0, 1.75], [-0.05, 0.96, 1.35], [0.25, 0.85, 1.0]].forEach(([x, y, a], i) => veil(c, x, y - 0.12, a, 0.62, 0.1, i % 2 ? '#fff6e0' : '#ffd23a', { ph: i, a: 1, end: 0.9, lines: 0 }));
      c.restore();
    }
    const shade2 = col => (col === '#ffd23a' ? '#fff2a0' : '#ffd23a');

    // ------------------------------------------------------------ small round cuties: big face, blush, tiny fins
    function puff(c, sp) {
      const shape = sp.shape || 'round';
      const rx = shape === 'long' ? 0.38 : shape === 'square' ? 0.27 : 0.3;
      const ry = shape === 'long' ? 0.19 : shape === 'square' ? 0.26 : 0.265;
      const tip = sp.tip || '#ffffff';
      const path = () => {
        c.beginPath();
        if (shape === 'square') {
          const r = 0.07;
          c.moveTo(-rx + r, -ry);
          c.arcTo(rx, -ry, rx, ry, r);
          c.arcTo(rx, ry, -rx, ry, r);
          c.arcTo(-rx, ry, -rx, -ry, r);
          c.arcTo(-rx, -ry, rx, -ry, r);
        } else if (shape === 'long') {
          c.moveTo(-rx + ry, -ry);
          c.lineTo(rx - ry, -ry);
          c.arc(rx - ry, 0, ry, -TAU / 4, TAU / 4);
          c.lineTo(-rx + ry, ry);
          c.arc(-rx + ry, 0, ry, TAU / 4, (TAU * 3) / 4);
        } else c.ellipse(0, 0, rx, ry, 0, 0, TAU);
        c.closePath();
      };
      const band = near => {
        // a planet's ring: the far half goes behind the body, the near half in front
        c.save();
        c.rotate(-0.24);
        [[0.5, 0.05, 1], [0.44, 0.022, 0.6], [0.55, 0.014, 0.7]].forEach(([r, w, a]) => {
          c.strokeStyle = rgba(sp.ring, a);
          c.lineWidth = w;
          c.beginPath();
          c.ellipse(0, 0.02, r, r * 0.2, 0, near ? 0 : Math.PI, near ? Math.PI : TAU);
          c.stroke();
        });
        c.restore();
      };
      if (sp.ring) band(false);
      // stubby heart tail, back fin
      if (sp.tailk === 'flame') {
        [[0, 0.36, 0.1, '#ff5a2a', '#ffb03a'], [-0.3, 0.26, 0.06, '#ff8a2a', '#ffe08a'], [0.3, 0.26, 0.06, '#ff8a2a', '#ffe08a'], [0, 0.24, 0.05, '#fff6c0', '#ffe86a']].forEach(([a, l, w, a1, a2], i) => veil(c, rx - 0.02, 0, a, l, w, a1, { tip: a2, ph: i, a: 1, end: 0.2, lines: 0, amp: 0.05 }));
        lamp(c, rx + 0.1, 0, 0.2, '#ff9a3a');
        [-1, 1].forEach(d => poly(c, sp.fin, rx - 0.17, d * 0.13, rx + 0.09, d * 0.31, rx + 0.02, d * 0.08));
      } else if (sp.tailk === 'ruffle') fan(c, rx - 0.03, 0, -1.0, 1.0, 0.24, sp.fin, { n: 9, tip, notch: 0.22, ta: 1 });
      else {
        [-1, 1].forEach(d => {
          c.save();
          c.translate(rx - 0.02, 0);
          c.rotate(d * 0.5);
          const g = c.createLinearGradient(0, 0, 0.24, 0);
          g.addColorStop(0, sp.fin);
          g.addColorStop(1, tip);
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(0, 0);
          c.bezierCurveTo(0.08, -0.12, 0.25, -0.1, 0.24, 0.01);
          c.bezierCurveTo(0.22, 0.09, 0.08, 0.07, 0, 0);
          c.fill();
          c.restore();
        });
      }
      if (!sp.wear || sp.dorsal) fan(c, 0.05, -ry + 0.03, -1.75, -0.6, 0.13, sp.fin, { n: 5, tip, notch: 0.22, ta: 1, root: 0.06 });
      if (sp.prick) for (let i = 0; i < 22; i++) {
        const a = -2.6 + (i / 21) * 5.2;
        const x = Math.cos(a) * rx;
        const y = Math.sin(a) * ry;
        poly(c, sp.prick, x - Math.sin(a) * 0.016, y + Math.cos(a) * 0.016, x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.05, x + Math.sin(a) * 0.016, y - Math.cos(a) * 0.016);
      }
      path();
      const g = c.createRadialGradient(-0.08, -0.13, 0.02, 0, 0, rx * 1.15);
      g.addColorStop(0, shade(sp.body, 1.5));
      g.addColorStop(0.5, sp.body);
      g.addColorStop(1, sp.top);
      c.fillStyle = g;
      c.fill();
      c.save();
      path();
      c.clip();
      if (!sp.nobelly) dot(c, -0.06, ry * 0.95, rx * 0.85, ry * 0.62, rgba(sp.belly, 0.85));
      const P = sp.pat;
      if (P === 'melon') {
        for (let i = 0; i < 6; i++) {
          const x = -0.2 + i * 0.09;
          c.strokeStyle = '#1a5a2a';
          c.lineWidth = 0.026;
          c.beginPath();
          for (let j = 0; j <= 10; j++) c.lineTo(x * Math.cos((j / 10 - 0.5) * 2.6) * 1.25 + (j % 2 ? 0.012 : -0.012), -ry + (j / 10) * ry * 2);
          c.stroke();
        }
      } else if (P === 'chung') {
        // leaf-wrapped square, tied with bamboo string
        for (let i = 0; i < 9; i++) line(c, 'rgba(255,255,255,.13)', 0.006, -rx, -ry + i * 0.065, 0, -ry + i * 0.065 + 0.012, rx, -ry + i * 0.065);
        [-0.04, 0.15].forEach(x => (line(c, '#8a6a1a', 0.026, x, -ry, x, 0, x, ry), line(c, '#ffe9a0', 0.016, x, -ry, x, 0, x, ry)));
        [-0.15, 0.15].forEach(y => (line(c, '#8a6a1a', 0.026, -rx, y, 0, y, rx, y), line(c, '#ffe9a0', 0.016, -rx, y, 0, y, rx, y)));
      } else if (P === 'biscuit') {
        for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) if (i > 1 || j !== 2) dot(c, -0.2 + i * 0.135, -0.2 + j * 0.1, 0.012, 0.012, '#b87a34');
        c.strokeStyle = 'rgba(200,136,60,.55)';
        c.lineWidth = 0.02;
        c.strokeRect(-rx + 0.03, -ry + 0.03, rx * 2 - 0.06, ry * 2 - 0.06);
      } else if (P === 'crater') {
        [[0.13, -0.13, 0.055], [0.2, 0.05, 0.04], [0.02, 0.18, 0.05], [-0.02, -0.21, 0.03], [0.14, 0.18, 0.026], [-0.22, 0.13, 0.03], [0.07, -0.02, 0.022]].forEach(([x, y, r]) => {
          dot(c, x, y, r * 1.1, r, sp.spots);
          dot(c, x + r * 0.18, y + r * 0.2, r * 0.85, r * 0.75, shade(sp.spots, 1.18));
        });
      } else if (P === 'earth') {
        [[0.12, -0.12, 0.12, 0.075, 0.4], [0.2, 0.0, 0.055, 0.09, 0.2], [0.02, 0.17, 0.1, 0.05, -0.3], [-0.22, -0.13, 0.08, 0.05, -0.6], [-0.24, 0.14, 0.05, 0.04, 0]].forEach(([x, y, a, b, r]) => {
          c.save();
          c.translate(x, y);
          c.rotate(r);
          dot(c, 0, 0, a, b, '#4ab85a');
          dot(c, -a * 0.2, -b * 0.2, a * 0.6, b * 0.5, '#8ae07a');
          c.restore();
        });
        [[0.02, -0.2, 0.12], [0.16, 0.12, 0.09]].forEach(([x, y, w]) => line(c, 'rgba(255,255,255,.8)', 0.026, x - w, y, x, y - 0.02, x + w, y + 0.01));
      } else if (P === 'planet') {
        [[-0.17, 0.05], [-0.08, 0.026], [0.05, 0.05], [0.14, 0.03], [0.2, 0.04]].forEach(([y, w], i) => line(c, rgba(i % 2 ? '#fff4dc' : sp.spots, 0.75), w, -rx, y + 0.06, 0, y - 0.0, rx, y - 0.08));
      } else if (P === 'tartan') {
        for (let i = -4; i < 5; i++) {
          line(c, 'rgba(20,70,56,.62)', 0.034, i * 0.1, -ry, i * 0.1, 0, i * 0.1, ry);
          line(c, 'rgba(20,70,56,.62)', 0.034, -rx, i * 0.1, 0, i * 0.1, rx, i * 0.1);
          line(c, 'rgba(255,214,80,.85)', 0.007, i * 0.1 + 0.05, -ry, i * 0.1 + 0.05, 0, i * 0.1 + 0.05, ry);
          line(c, 'rgba(255,214,80,.85)', 0.007, -rx, i * 0.1 + 0.05, 0, i * 0.1 + 0.05, rx, i * 0.1 + 0.05);
        }
        dot(c, -rx * 0.37, 0.03, 0.17, 0.115, '#ffd8c0');
      } else if (P === 'tet') {
        [-0.04, 0.04, 0.12, 0.2, 0.28].forEach(x => (line(c, '#8a6a1a', 0.02, x, -ry, x + 0.015, 0, x, ry), line(c, '#ffe9a0', 0.012, x, -ry, x + 0.015, 0, x, ry)));
      } else if (P === 'lixi') {
        poly(c, '#b8142a', -rx, -ry, 0, -0.06, rx, -ry);
        line(c, '#ffd23a', 0.01, -rx, -ry, 0, -0.06, 0, -0.06);
        line(c, '#ffd23a', 0.01, 0, -0.06, 0, -0.06, rx, -ry);
        dot(c, 0.14, 0.09, 0.075, 0.075, '#ffd23a');
        dot(c, 0.14, 0.09, 0.058, 0.058, '#ffe68a');
        poly(c, '#d8283f', 0.12, 0.07, 0.16, 0.07, 0.16, 0.11, 0.12, 0.11);
      } else if (P === 'spots') for (let i = 0; i < 14; i++) dot(c, -0.02 + ((i * 37) % 30) / 100, -ry + 0.02 + ((i * 23) % 40) / 100, 0.02 + (i % 3) * 0.007, 0.018 + (i % 3) * 0.006, sp.spots);
      else if (P === 'boba') {
        dot(c, 0, ry * 0.55, rx, ry * 0.75, '#a8683a');
        for (let i = 0; i < 17; i++) {
          const x = -0.22 + ((i * 29) % 46) / 100;
          const y = 0.12 + ((i * 17) % 13) / 100;
          dot(c, x, y, 0.024, 0.024, '#2a1410');
          dot(c, x - 0.007, y - 0.008, 0.007, 0.006, 'rgba(255,255,255,.7)');
        }
      } else if (P === 'zebra') for (let i = 0; i < 6; i++) line(c, sp.spots, 0.022, 0.02 + i * 0.05, -ry, 0.05 + i * 0.05, 0, 0.02 + i * 0.05, ry);
      else if (P === 'cat') [[0.08, -0.2, 0.09], [0.22, 0.0, 0.08], [-0.18, -0.24, 0.07]].forEach(([x, y, r], i) => dot(c, x, y, r * 1.2, r, i % 2 ? '#5a4a52' : '#ffa04a'));
      else if (P === 'penguin') {
        dot(c, -0.09, 0.07, rx * 0.72, ry * 0.86, sp.belly);
        [-1, 1].forEach(d => dot(c, -0.11 + d * 0.095, -0.03, 0.085, 0.1, sp.belly));
      } else if (P === 'donut') {
        // icing that drips, sprinkles, the hole on the flank
        c.fillStyle = '#ff8ac0';
        c.beginPath();
        c.moveTo(-rx, -ry);
        c.lineTo(rx, -ry);
        c.lineTo(rx, 0.02);
        for (let i = 0; i < 6; i++) c.quadraticCurveTo(rx - 0.05 - i * 0.1, i % 2 ? 0.02 : 0.15, rx - (i + 1) * 0.1, i % 2 ? 0.05 : 0.02);
        c.closePath();
        c.fill();
        ['#ffe05a', '#6ae0ff', '#ffffff', '#9af06a', '#ffe05a', '#6ae0ff', '#ffffff', '#c08aff', '#ffe05a'].forEach((q, i) => {
          const x = -0.2 + ((i * 53) % 44) / 100;
          const y = -0.23 + ((i * 37) % 13) / 100;
          line(c, q, 0.014, x, y, x + 0.014, y + 0.008, x + 0.028, y + (i % 2 ? 0.02 : -0.012));
        });
        dot(c, 0.15, 0.0, 0.066, 0.058, '#a8683a');
        dot(c, 0.155, 0.008, 0.05, 0.042, '#6a3a1e');
      } else if (P === 'banhmi') {
        [0.02, 0.13, 0.24].forEach(x => {
          line(c, '#a85c1c', 0.05, x - 0.05, 0.01, x, -0.07, x + 0.03, -0.18);
          line(c, '#ffe6b0', 0.032, x - 0.05, 0.01, x, -0.07, x + 0.03, -0.18);
        });
        line(c, '#5ab84a', 0.04, -rx, 0.16, 0, 0.13, rx, 0.15);
        line(c, '#ff7a5a', 0.022, -rx, 0.185, 0, 0.165, rx, 0.18);
      } else if (P === 'pine') {
        for (let i = -6; i < 8; i++) {
          line(c, 'rgba(160,90,10,.55)', 0.011, i * 0.085 - 0.15, -ry, i * 0.085, 0, i * 0.085 + 0.15, ry);
          line(c, 'rgba(160,90,10,.55)', 0.011, i * 0.085 + 0.15, -ry, i * 0.085, 0, i * 0.085 - 0.15, ry);
        }
        dot(c, -0.11, 0.025, 0.165, 0.115, '#ffe48a');
      } else if (P === 'coco') {
        for (let i = 0; i < 26; i++) {
          const x = -0.28 + ((i * 41) % 56) / 100;
          const y = -0.24 + ((i * 29) % 46) / 100;
          line(c, i % 2 ? 'rgba(50,28,14,.5)' : 'rgba(210,160,110,.45)', 0.009, x, y, x + 0.03, y + 0.008, x + 0.055, y + 0.028);
        }
        dot(c, -0.11, 0.03, 0.175, 0.135, '#4a2c18');
        dot(c, -0.11, 0.03, 0.16, 0.12, '#fffaf0');
      } else if (P === 'corn') {
        for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) if (i > 3 || j < 1 || j > 5) {
          const x = -0.33 + i * 0.08;
          const y = -0.165 + j * 0.055;
          dot(c, x, y, 0.036, 0.026, (i * 5 + j * 3) % 7 === 0 ? '#a8641a' : '#e8a41a');
          dot(c, x - 0.006, y - 0.005, 0.026, 0.017, (i * 5 + j * 3) % 7 === 0 ? '#c8863a' : '#fff08a');
        }
        [-1, 1].forEach(d => poly(c, '#5aa83a', rx, d * 0.0, 0.12, d * 0.13, 0.24, d * ry, rx, d * ry));
      } else if (P === 'lantern') {
        [-0.24, -0.13, 0, 0.13, 0.24].forEach(x => {
          c.strokeStyle = 'rgba(120,6,20,.45)';
          c.lineWidth = 0.012;
          c.beginPath();
          c.ellipse(0, 0, Math.abs(x) + 0.001, ry, 0, x < 0 ? TAU / 4 : -TAU / 4, x < 0 ? (TAU * 3) / 4 : TAU / 4);
          c.stroke();
        });
        dot(c, -0.11, 0.02, 0.19, 0.14, 'rgba(255,226,120,.6)');
      } else if (P === 'onigiri') {
        c.fillStyle = '#1c3428';
        c.fillRect(-0.02, 0.1, 0.24, 0.2);
        for (let i = 0; i < 14; i++) dot(c, -0.24 + ((i * 43) % 50) / 100, -0.22 + ((i * 31) % 26) / 100, 0.015, 0.009, 'rgba(180,184,205,.55)');
      } else if (P === 'daruma') {
        dot(c, -0.11, 0.01, 0.185, 0.145, '#ffd23a');
        dot(c, -0.11, 0.01, 0.17, 0.13, '#ffecd8');
        [-1, 1].forEach(d => line(c, '#1a1424', 0.024, -0.11 + d * 0.035, -0.085, -0.11 + d * 0.09, -0.115, -0.11 + d * 0.145, -0.075));
        [0.1, 0.17, 0.24].forEach(x => line(c, '#ffd23a', 0.012, x, -0.13, x + 0.03, 0, x, 0.13));
      } else if (P === 'scarab') {
        line(c, '#063a44', 0.016, 0.02, -ry, 0.05, 0, 0.02, ry);
        [0.09, 0.15, 0.21].forEach(x => line(c, 'rgba(255,222,110,.75)', 0.01, x, -ry, x + 0.02, 0, x, ry));
        dot(c, 0.12, -0.16, 0.1, 0.03, 'rgba(220,255,250,.5)');
      } else if (P === 'bee') [0.07, 0.16, 0.25].forEach(x => line(c, '#3a2412', 0.044, x, -ry, x + 0.025, 0, x, ry));
      else if (P === 'cowp') [[0.12, -0.13, 0.085, 0.06], [0.2, 0.08, 0.06, 0.07], [-0.22, -0.16, 0.07, 0.05], [0.01, 0.2, 0.07, 0.04]].forEach(([x, y, a, b]) => dot(c, x, y, a, b, '#8ab0e8'));
      else if (P === 'sushi') {
        dot(c, 0, -ry * 0.55, rx * 1.1, ry * 0.72, '#ff7a4a');
        for (let i = 0; i < 6; i++) line(c, 'rgba(255,230,210,.8)', 0.014, -0.26 + i * 0.1, -ry, -0.2 + i * 0.1, -0.16, -0.22 + i * 0.1, -0.05);
        c.fillStyle = '#1a3a2a';
        c.fillRect(0.1, -ry, 0.09, ry * 2);
      }
      c.restore();
      // gloss
      c.save();
      c.rotate(-0.35);
      dot(c, -0.02, -ry * 0.72, rx * 0.36, ry * 0.11, 'rgba(255,255,255,.55)');
      c.restore();
      // side fin
      c.save();
      c.translate(0.09, 0.07);
      c.rotate(0.35);
      dot(c, 0.045, 0, 0.075, 0.046, sp.fin);
      dot(c, 0.045, -0.008, 0.05, 0.022, rgba('#ffffff', 0.35));
      c.restore();
      face(c, sp.face, -rx * 0.37, 0.0, 1, sp.iris);
      wear(c, sp, rx, ry);
      if (sp.ring) band(true);
      if (sp.lamp) {
        line(c, sp.top, 0.012, -0.05, -ry, -0.12, -ry - 0.14, -0.28, -ry - 0.06);
        lamp(c, -0.29, -ry - 0.04, 0.13, sp.lamp);
        dot(c, -0.29, -ry - 0.04, 0.032, 0.032, '#fffbe0');
      }
      if (sp.zap) {
        bolt(c, [[0.0, -0.13], [0.06, -0.05], [0.02, -0.04], [0.1, 0.05]], 0.009);
        bolt(c, [[0.36, -0.3], [0.31, -0.23], [0.36, -0.21], [0.3, -0.13]], 0.007);
        bolt(c, [[-0.4, 0.2], [-0.35, 0.26], [-0.39, 0.28], [-0.33, 0.35]], 0.007);
      }
    }
    // a kawaii face around (x, y)
    function face(c, kind, x, y, s = 1, iris = '#3a2a4a') {
      if (kind === 'none') return;
      const d = 0.095 * s;
      [-1, 1].forEach(k => {
        const ex = x + k * d;
        if (kind === 'happy' || kind === 'sleepy') {
          const q = kind === 'happy' ? -1 : 1;
          line(c, '#2a1a2a', 0.017 * s, ex - 0.035 * s, y - q * 0.012 * s, ex, y + q * 0.036 * s, ex + 0.035 * s, y - q * 0.012 * s);
          return;
        }
        const r = (kind === 'wow' ? 0.052 : 0.046) * s;
        dot(c, ex, y, r * 0.92, r * 1.12, '#1c1428');
        dot(c, ex, y + r * 0.42, r * 0.62, r * 0.5, iris);
        dot(c, ex - r * 0.28, y - r * 0.42, r * 0.36, r * 0.4, '#ffffff');
        dot(c, ex + r * 0.34, y + r * 0.42, r * 0.17, r * 0.18, '#ffffff');
      });
      [-1, 1].forEach(k => dot(c, x + k * d * 1.75, y + 0.055 * s, 0.03 * s, 0.018 * s, 'rgba(255,96,130,.55)'));
      if (kind === 'wow') dot(c, x, y + 0.075 * s, 0.017 * s, 0.022 * s, '#8a2040');
      else if (kind === 'cat') {
        line(c, '#2a1a2a', 0.009 * s, x - 0.034 * s, y + 0.05 * s, x - 0.018 * s, y + 0.076 * s, x, y + 0.052 * s);
        line(c, '#2a1a2a', 0.009 * s, x, y + 0.052 * s, x + 0.018 * s, y + 0.076 * s, x + 0.034 * s, y + 0.05 * s);
      } else {
        c.fillStyle = '#8a2040';
        c.beginPath();
        c.moveTo(x - 0.032 * s, y + 0.048 * s);
        c.quadraticCurveTo(x, y + 0.056 * s, x + 0.032 * s, y + 0.048 * s);
        c.quadraticCurveTo(x + 0.018 * s, y + 0.102 * s, x, y + 0.1 * s);
        c.quadraticCurveTo(x - 0.018 * s, y + 0.102 * s, x - 0.032 * s, y + 0.048 * s);
        c.fill();
        dot(c, x, y + 0.088 * s, 0.014 * s, 0.008 * s, '#ff8aa0');
      }
    }
    function wear(c, sp, rx, ry) {
      const W = sp.wear;
      if (W === 'santa') {
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.moveTo(-0.27, 0.07);
        c.bezierCurveTo(-0.33, 0.25, -0.2, 0.36, -0.13, 0.33);
        c.bezierCurveTo(-0.03, 0.36, 0.06, 0.24, 0.01, 0.07);
        c.quadraticCurveTo(-0.07, 0.13, -0.135, 0.085);
        c.quadraticCurveTo(-0.2, 0.13, -0.27, 0.07);
        c.fill();
        [[-0.2, 0.2], [-0.12, 0.25], [-0.05, 0.19]].forEach(([x, y]) => line(c, 'rgba(150,170,210,.5)', 0.007, x - 0.02, y, x, y + 0.025, x + 0.02, y));
        dot(c, -0.135, 0.085, 0.022, 0.018, '#ff8a8a');
        const g = c.createLinearGradient(-0.2, -0.2, 0.15, -0.4);
        g.addColorStop(0, '#c8142e');
        g.addColorStop(1, '#ff5a6a');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-0.23, -0.19);
        c.quadraticCurveTo(-0.13, -0.42, 0.07, -0.385);
        c.quadraticCurveTo(0.23, -0.34, 0.27, -0.2);
        c.quadraticCurveTo(0.17, -0.28, 0.12, -0.23);
        c.closePath();
        c.fill();
        line(c, '#ffffff', 0.062, -0.23, -0.17, -0.06, -0.27, 0.13, -0.215);
        dot(c, 0.275, -0.18, 0.04, 0.04, '#ffffff');
        line(c, '#1a1420', 0.045, 0.16, -0.21, 0.24, 0, 0.16, 0.215);
        line(c, '#ffd23a', 0.014, 0.17, -0.03, 0.225, -0.03, 0.225, 0.03);
        line(c, '#ffd23a', 0.014, 0.225, 0.03, 0.17, 0.03, 0.17, -0.03);
      } else if (W === 'cat') [[-0.2, -1], [0.02, 1]].forEach(([x, d]) => {
        poly(c, sp.top, x - 0.07, -ry + 0.06, x + d * 0.03, -ry - 0.11, x + 0.08, -ry + 0.03);
        poly(c, '#ffa8b8', x - 0.035, -ry + 0.03, x + d * 0.025, -ry - 0.065, x + 0.045, -ry + 0.015);
        [-1, 1].forEach(() => [0.03, 0.055].forEach(q => line(c, 'rgba(60,40,60,.6)', 0.006, -0.135 + d * 0.15, q, -0.135 + d * 0.2, q, -0.135 + d * 0.26, q * 1.5 - 0.02)));
      });
      else if (W === 'leaf') {
        line(c, '#5a8a2a', 0.014, 0, -ry + 0.01, 0, -ry - 0.05, 0.02, -ry - 0.08);
        [[-1, 0.13], [1, 0.12]].forEach(([d, l]) => {
          c.fillStyle = '#6ac84a';
          c.beginPath();
          c.moveTo(0.01, -ry - 0.05);
          c.quadraticCurveTo(0.01 + d * l * 0.5, -ry - 0.15, 0.01 + d * l, -ry - 0.07);
          c.quadraticCurveTo(0.01 + d * l * 0.5, -ry - 0.02, 0.01, -ry - 0.05);
          c.fill();
        });
      } else if (W === 'bow') {
        [[-1], [1]].forEach(([d]) => {
          c.fillStyle = sp.bow || '#ff5a8a';
          c.beginPath();
          c.moveTo(0.02, -ry);
          c.quadraticCurveTo(0.02 + d * 0.06, -ry - 0.11, 0.02 + d * 0.13, -ry - 0.055);
          c.quadraticCurveTo(0.02 + d * 0.13, -ry + 0.05, 0.02, -ry);
          c.fill();
        });
        dot(c, 0.02, -ry, 0.03, 0.03, shade(sp.bow || '#ff5a8a', 0.8));
      } else if (W === 'tao') {
        // the Kitchen God's winged hat
        poly(c, '#1a1424', -0.19, -ry + 0.06, -0.17, -ry - 0.08, 0.08, -ry - 0.08, 0.1, -ry + 0.03);
        c.fillStyle = '#1a1424';
        c.beginPath();
        c.ellipse(-0.045, -ry - 0.08, 0.1, 0.055, 0, Math.PI, 0);
        c.fill();
        [-1, 1].forEach(d => dot(c, -0.045 + d * 0.21, -ry - 0.02, 0.095, 0.024, '#2a2038'));
        line(c, '#ffd23a', 0.014, -0.185, -ry + 0.045, -0.05, -ry - 0.0, 0.095, -ry + 0.02);
        dot(c, -0.06, -ry - 0.055, 0.026, 0.026, '#ff4d5a');
      } else if (W === 'thantai') {
        poly(c, '#d8182e', -0.21, -ry + 0.07, -0.19, -ry - 0.09, 0.1, -ry - 0.09, 0.12, -ry + 0.04);
        c.fillStyle = '#ffd23a';
        c.beginPath();
        c.ellipse(-0.045, -ry - 0.085, 0.13, 0.05, 0, Math.PI, 0);
        c.fill();
        [-1, 1].forEach(d => {
          c.save();
          c.translate(-0.045 + d * 0.23, -ry - 0.03);
          c.rotate(d * -0.25);
          dot(c, 0, 0, 0.1, 0.03, '#ffd23a');
          dot(c, 0, 0, 0.075, 0.016, '#d8182e');
          c.restore();
        });
        dot(c, -0.045, -ry - 0.03, 0.036, 0.036, '#ffd23a');
        dot(c, -0.045, -ry - 0.03, 0.02, 0.02, '#5ad08a');
        line(c, '#2a1a2a', 0.013, -0.2, 0.05, -0.23, 0.1, -0.29, 0.13);
        line(c, '#2a1a2a', 0.013, -0.07, 0.05, -0.04, 0.1, 0.02, 0.13);
        line(c, '#2a1a2a', 0.02, -0.135, 0.11, -0.13, 0.17, -0.14, 0.23);
        // a gold ingot hugged to its belly
        c.fillStyle = '#ffb81a';
        c.beginPath();
        c.moveTo(-0.08, 0.2);
        c.quadraticCurveTo(0.05, 0.27, 0.18, 0.18);
        c.quadraticCurveTo(0.17, 0.33, 0.06, 0.33);
        c.quadraticCurveTo(-0.06, 0.33, -0.08, 0.2);
        c.fill();
        dot(c, 0.05, 0.205, 0.058, 0.04, '#ffe68a');
      } else if (W === 'pharaoh') {
        c.save();
        const hood = () => {
          c.beginPath();
          c.moveTo(-0.29, -0.07);
          c.quadraticCurveTo(-0.27, -0.32, -0.08, -0.35);
          c.quadraticCurveTo(0.14, -0.35, 0.2, -0.12);
          c.lineTo(0.25, 0.22);
          c.lineTo(0.08, 0.24);
          c.quadraticCurveTo(0.08, -0.05, 0.02, -0.12);
          c.quadraticCurveTo(-0.14, -0.2, -0.29, -0.07);
          c.closePath();
        };
        hood();
        c.fillStyle = '#ffc83a';
        c.fill();
        hood();
        c.clip();
        for (let i = 0; i < 7; i++) line(c, '#1f4ab0', 0.024, 0.02, -0.36 + i * 0.1, 0.14, -0.33 + i * 0.1, 0.3, -0.27 + i * 0.1);
        c.restore();
        line(c, '#ffe68a', 0.02, -0.285, -0.085, -0.14, -0.215, 0.03, -0.12);
        line(c, '#1f9a6a', 0.024, -0.13, -0.2, -0.17, -0.31, -0.11, -0.32);
        dot(c, -0.115, -0.32, 0.024, 0.02, '#ff4d3a');
        [-0.23, -0.04].forEach(x => line(c, '#1a2a6a', 0.012, x + 0.03, -0.01, x + 0.06, 0.02, x + 0.085, 0.005));
        poly(c, '#1f4ab0', -0.155, 0.11, -0.115, 0.11, -0.12, 0.27, -0.15, 0.27);
        [0.14, 0.2].forEach(y => line(c, '#ffc83a', 0.012, -0.153, y, -0.135, y, -0.118, y));
      } else if (W === 'lion') {
        [[-0.27, -0.21], [0.03, -0.23]].forEach(([x, y]) => (dot(c, x, y, 0.062, 0.055, '#ffd23a'), dot(c, x, y, 0.034, 0.03, '#ff5a3a')));
        for (let i = 0; i < 11; i++) dot(c, -0.33 + i * 0.045, -0.17 - 0.08 * Math.sin((i / 10) * Math.PI), 0.032, 0.032, i % 2 ? '#ffffff' : '#ffe08a');
        poly(c, '#ffd23a', -0.16, -0.24, -0.12, -0.37, -0.07, -0.24);
        dot(c, -0.12, -0.36, 0.03, 0.03, '#ff4d8a');
      } else if (W === 'wool') {
        // fleece curls round the back, two soft ears
        for (let i = 0; i < 15; i++) {
          const a = -2.35 + (i / 14) * 3.9;
          dot(c, Math.cos(a) * rx * 0.96, Math.sin(a) * ry * 0.96, 0.07, 0.066, i % 2 ? '#ffffff' : '#ece4dc');
        }
        [[0.1, -0.12], [0.17, 0.02], [0.08, 0.13]].forEach(([x, y]) => line(c, 'rgba(170,150,150,.5)', 0.009, x - 0.03, y, x, y - 0.035, x + 0.03, y));
        [[-0.2, -0.27], [-0.11, -0.3], [-0.02, -0.27]].forEach(([x, y]) => dot(c, x, y, 0.062, 0.056, '#ffffff'));
        [[-0.32, -1], [0.05, 1]].forEach(([x, d]) => {
          c.save();
          c.translate(x, -0.11);
          c.rotate(d * 0.5);
          dot(c, 0, 0, 0.07, 0.034, '#4a4048');
          dot(c, 0, 0.004, 0.045, 0.018, '#ffb0c0');
          c.restore();
        });
      } else if (W === 'cow') {
        // long horns and a fringe over the brow
        [-1, 1].forEach(d => {
          const x = -0.09 + d * 0.13;
          line(c, '#8a6a48', 0.052, x, -ry + 0.05, x + d * 0.16, -ry + 0.03, x + d * 0.2, -ry - 0.11);
          line(c, '#fff0d0', 0.038, x, -ry + 0.05, x + d * 0.16, -ry + 0.03, x + d * 0.2, -ry - 0.11);
          dot(c, x + d * 0.2, -ry - 0.115, 0.017, 0.02, '#5a4030');
        });
        [[0.12, 0.05], [0.19, -0.06], [0.1, 0.17], [0.0, 0.2]].forEach(([x, y]) => line(c, '#b8602a', 0.02, x, y - 0.05, x + 0.03, y, x - 0.005, y + 0.05));
        for (let i = 0; i < 9; i++) line(c, i % 2 ? '#f0a04a' : '#c86a24', 0.036, -0.1 + (i - 4) * 0.012, -ry - 0.01, -0.12 + (i - 4) * 0.044, -ry + 0.07, -0.115 + (i - 4) * 0.05, -0.075 - (i % 3) * 0.018);
        dot(c, -0.112, 0.085, 0.07, 0.042, '#ffd8b8');
        [-0.03, 0.03].forEach(d => dot(c, -0.112 + d, 0.08, 0.009, 0.012, '#8a4a3a'));
      } else if (W === 'thistle') {
        // the flower of Scotland for a hairdo
        for (let i = 0; i < 13; i++) {
          const a = -Math.PI / 2 + (i - 6) * 0.17;
          line(c, i % 2 ? '#e08aff' : '#a83ad8', 0.022, -0.04, -ry + 0.02, -0.04 + Math.cos(a) * 0.09, -ry + Math.sin(a) * 0.08, -0.04 + Math.cos(a) * 0.15, -ry + 0.02 + Math.sin(a) * 0.14);
        }
        dot(c, -0.04, -ry + 0.01, 0.09, 0.05, '#3a8a4a');
        [-0.05, 0, 0.05].forEach(d => dot(c, -0.04 + d, -ry + 0.01, 0.014, 0.02, '#8ae08a'));
      } else if (W === 'tam') {
        // tartan bonnet and a set of pipes on the back
        [[0.13, -0.2, -1.2], [0.17, -0.17, -0.95], [0.2, -0.12, -0.7]].forEach(([x, y, a]) => {
          const X = x + Math.cos(a) * 0.2;
          const Y = y + Math.sin(a) * 0.2;
          line(c, '#2a1a14', 0.03, x, y, (x + X) / 2, (y + Y) / 2, X, Y);
          line(c, '#fff0d0', 0.034, x + (X - x) * 0.45, y + (Y - y) * 0.45, x + (X - x) * 0.5, y + (Y - y) * 0.5, x + (X - x) * 0.55, y + (Y - y) * 0.55);
          dot(c, X, Y, 0.024, 0.024, '#fff0d0');
        });
        c.save();
        c.translate(-0.09, -ry + 0.0);
        c.rotate(-0.14);
        dot(c, 0, -0.02, 0.19, 0.066, '#1f4a8a');
        dot(c, -0.02, -0.036, 0.13, 0.03, '#3a72c0');
        line(c, '#ffffff', 0.024, -0.13, 0.035, 0, 0.055, 0.13, 0.035);
        for (let i = 0; i < 7; i++) dot(c, -0.12 + i * 0.04, 0.042, 0.011, 0.011, '#d8283f');
        dot(c, 0, -0.085, 0.036, 0.036, '#ff4d5a');
        c.restore();
      } else if (W === 'unicorn') {
        // rainbow mane, golden horn
        ['#ff8ac0', '#ffc86a', '#8ae0a8', '#7ac8ff', '#b88aff'].forEach((col, i) => veil(c, -0.02 + i * 0.045, -ry + 0.03 + i * 0.022, -0.15 + i * 0.22, 0.24, 0.045, col, { a: 1, end: 0.9, tip: col, ph: i, lines: 1 }));
        const g = c.createLinearGradient(-0.12, -ry, -0.2, -ry - 0.17);
        g.addColorStop(0, '#ffb83a');
        g.addColorStop(1, '#fff6c8');
        poly(c, g, -0.155, -ry + 0.045, -0.215, -ry - 0.13, -0.075, -ry + 0.02);
        [0.25, 0.5, 0.75].forEach(u => line(c, '#d88a1a', 0.008, -0.155 - u * 0.06, -ry + 0.045 - u * 0.175, -0.13 - u * 0.055, -ry + 0.035 - u * 0.165, -0.075 - u * 0.14, -ry + 0.02 - u * 0.15));
      } else if (W === 'astro') {
        // glass helmet, collar and a little flag
        dot(c, 0.17, 0.0, 0.07, 0.15, '#dfe6f4');
        c.strokeStyle = '#f4f8ff';
        c.lineWidth = 0.034;
        c.beginPath();
        c.ellipse(-0.08, -0.005, 0.27, 0.262, 0, 0, TAU);
        c.stroke();
        c.strokeStyle = '#9ab0d8';
        c.lineWidth = 0.008;
        c.beginPath();
        c.ellipse(-0.08, -0.005, 0.248, 0.24, 0, 0, TAU);
        c.stroke();
        if (!flat) dot(c, -0.08, -0.005, 0.245, 0.238, 'rgba(150,210,255,.16)');
        line(c, 'rgba(255,255,255,.85)', 0.026, -0.27, -0.08, -0.24, -0.18, -0.15, -0.205);
        line(c, '#c8d4ec', 0.014, 0.06, -0.25, 0.07, -0.31, 0.1, -0.35);
        lamp(c, 0.1, -0.36, 0.06, '#ff4d5a');
        dot(c, 0.1, -0.355, 0.022, 0.022, '#ff4d5a');
      } else if (W === 'bunny') {
        [[-0.17, -0.16], [0.02, 0.2]].forEach(([x, a]) => {
          c.save();
          c.translate(x, -ry + 0.05);
          c.rotate(a);
          dot(c, 0, -0.09, 0.05, 0.13, '#ffffff');
          dot(c, 0, -0.085, 0.026, 0.092, '#ffb0c8');
          c.restore();
        });
        // the moon it lives on
        c.save();
        c.translate(0.22, -0.27);
        lamp(c, 0, 0, 0.13, '#ffe9a0');
        c.fillStyle = '#ffe07a';
        c.beginPath();
        c.arc(0, 0, 0.07, 0.6, 5.0);
        c.quadraticCurveTo(-0.045, 0, 0.058, 0.04);
        c.fill();
        c.restore();
      } else if (W === 'alien') {
        [-1, 1].forEach(d => {
          line(c, '#4ab03a', 0.018, -0.06 + d * 0.06, -ry + 0.02, -0.06 + d * 0.08, -ry - 0.06, -0.06 + d * 0.15, -ry - 0.095);
          lamp(c, -0.06 + d * 0.15, -ry - 0.1, 0.08, '#ff8af0');
          dot(c, -0.06 + d * 0.15, -ry - 0.1, 0.03, 0.03, '#ff8af0');
        });
        // the third eye
        dot(c, -0.112, -0.115, 0.046, 0.05, '#1c1428');
        dot(c, -0.112, -0.1, 0.029, 0.022, '#3ae08a');
        dot(c, -0.125, -0.135, 0.016, 0.017, '#ffffff');
      } else if (W === 'rocket') {
        c.fillStyle = '#f0384a';
        c.beginPath();
        c.moveTo(-rx + 0.09, -0.165);
        c.quadraticCurveTo(-rx - 0.12, -0.11, -rx - 0.15, 0);
        c.quadraticCurveTo(-rx - 0.12, 0.11, -rx + 0.09, 0.165);
        c.quadraticCurveTo(-rx + 0.02, 0, -rx + 0.09, -0.165);
        c.fill();
        dot(c, -rx - 0.02, -0.055, 0.05, 0.018, 'rgba(255,255,255,.5)');
        dot(c, 0.17, -0.03, 0.07, 0.07, '#5a6a94');
        dot(c, 0.17, -0.03, 0.054, 0.054, '#6ad0ff');
        dot(c, 0.155, -0.048, 0.02, 0.015, '#ffffff');
      } else if (W === 'mush') {
        const cap = sp.cap || '#e8703a';
        c.fillStyle = shade(cap, 0.72);
        c.beginPath();
        c.ellipse(-0.02, -0.13, 0.35, 0.06, 0, 0, TAU);
        c.fill();
        const g = c.createLinearGradient(0, -0.4, 0, -0.12);
        g.addColorStop(0, shade(cap, 1.3));
        g.addColorStop(1, cap);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-0.38, -0.13);
        c.bezierCurveTo(-0.34, -0.47, 0.3, -0.47, 0.34, -0.13);
        c.quadraticCurveTo(-0.02, -0.2, -0.38, -0.13);
        c.fill();
        [[-0.2, -0.24, 0.045], [-0.02, -0.32, 0.055], [0.15, -0.23, 0.045], [-0.05, -0.215, 0.025]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.8, '#fff8ec'));
      } else if (W === 'duck' || W === 'toucan') {
        if (W === 'duck') {
          dot(c, -0.112, 0.062, 0.064, 0.032, '#e87a1a');
          dot(c, -0.112, 0.052, 0.06, 0.024, '#ffa83a');
          [-0.3, 0, 0.3].forEach(d => line(c, sp.body, 0.024, 0.0, -ry + 0.02, d * 0.1, -ry - 0.05, d * 0.22, -ry - 0.075));
        } else {
          c.fillStyle = '#ff9a1a';
          c.beginPath();
          c.moveTo(-0.13, -0.02);
          c.bezierCurveTo(-0.3, -0.1, -0.5, -0.06, -0.56, 0.12);
          c.bezierCurveTo(-0.42, 0.06, -0.28, 0.12, -0.13, 0.09);
          c.fill();
          line(c, '#ffe45a', 0.026, -0.17, 0.0, -0.34, -0.035, -0.47, 0.03);
          line(c, '#c84a1a', 0.008, -0.14, 0.05, -0.32, 0.035, -0.54, 0.105);
          dot(c, -0.545, 0.09, 0.024, 0.032, '#1a1420');
        }
      } else if (W === 'shell') {
        // the open clam it sleeps in, behind and below, with one pearl
        for (let i = 0; i < 7; i++) {
          const a = Math.PI * (0.14 + i * 0.12);
          dot(c, Math.cos(a) * 0.23, 0.12 + Math.sin(a) * 0.13, 0.075, 0.085, i % 2 ? '#f0a8d0' : '#ffc8e4');
        }
        line(c, '#fff0fa', 0.014, -0.29, 0.14, 0, 0.19, 0.29, 0.14);
        lamp(c, 0.06, -ry - 0.03, 0.12, '#ffe8ff');
        dot(c, 0.06, -ry - 0.03, 0.055, 0.055, '#f4e8ff');
        dot(c, 0.045, -ry - 0.05, 0.02, 0.017, '#ffffff');
      } else if (W === 'nonla') {
        poly(c, '#d8b878', -0.4, -0.12, -0.03, -0.45, 0.34, -0.12);
        poly(c, '#f4dca4', -0.4, -0.12, -0.03, -0.45, 0.06, -0.12);
        [0.25, 0.5, 0.75].forEach(t => line(c, 'rgba(150,110,50,.5)', 0.008, -0.03 - 0.37 * t, -0.45 + 0.33 * t, -0.03, -0.44 + 0.35 * t, -0.03 + 0.37 * t, -0.45 + 0.33 * t));
        line(c, '#b08a4a', 0.018, -0.4, -0.12, -0.03, -0.095, 0.34, -0.12);
        line(c, '#ff6a9a', 0.014, -0.26, -0.11, -0.27, 0.08, -0.15, 0.17);
      } else if (W === 'lotus') {
        const col = sp.petal || '#ff8ab8';
        [[-1.05, 0.2], [1.05, 0.2], [-0.62, 0.23], [0.62, 0.23], [0, 0.23]].forEach(([a, l], i) => {
          c.save();
          c.translate(-0.02, -ry + 0.05);
          c.rotate(a);
          c.fillStyle = i < 2 ? shade(col, 0.85) : i < 4 ? col : shade(col, 1.25);
          c.beginPath();
          c.moveTo(0, 0);
          c.quadraticCurveTo(-0.09, -l * 0.55, 0, -l);
          c.quadraticCurveTo(0.09, -l * 0.55, 0, 0);
          c.fill();
          c.restore();
        });
        dot(c, -0.02, -ry + 0.03, 0.13, 0.03, '#5ab86a');
      } else if (W === 'crownleaf') {
        [-1.0, 1.0, -0.6, 0.6, -0.25, 0.25, 0].forEach((a, i) => {
          c.save();
          c.translate(0, -ry + 0.03);
          c.rotate(a);
          c.fillStyle = i % 2 ? '#3a9a3a' : '#5ac04a';
          c.beginPath();
          c.moveTo(-0.035, 0);
          c.quadraticCurveTo(-0.03, -0.1, 0, -0.17);
          c.quadraticCurveTo(0.03, -0.1, 0.035, 0);
          c.fill();
          c.restore();
        });
      } else if (W === 'straw') {
        line(c, '#ffffff', 0.034, 0.04, -ry + 0.03, 0.07, -ry - 0.06, 0.16, -ry - 0.13);
        [0.2, 0.55, 0.9].forEach(t => dot(c, 0.05 + t * 0.1, -ry - t * 0.115, 0.017, 0.015, '#ff5a7a'));
        poly(c, '#ff7ab0', -0.1, -ry - 0.09, -0.02, -ry + 0.02, 0.02, -ry - 0.11);
        dot(c, -0.04, -ry - 0.1, 0.066, 0.03, '#ffa8cc');
      } else if (W === 'cap') {
        // a silk lantern: gold caps, a loop and a tassel
        [-1, 1].forEach(d => {
          c.fillStyle = '#ffd23a';
          c.fillRect(-0.12, d * ry - 0.026, 0.24, 0.052);
          line(c, '#b8781a', 0.008, -0.12, d * ry, 0, d * ry, 0.12, d * ry);
        });
        line(c, '#ffd23a', 0.014, -0.05, -ry - 0.02, 0, -ry - 0.13, 0.05, -ry - 0.02);
        [-0.04, 0, 0.04].forEach(d => line(c, '#ffb03a', 0.014, d, ry + 0.02, d * 1.2, ry + 0.07, d * 1.5, ry + 0.115));
      } else if (W === 'frog') {
        [-1, 1].forEach(d => {
          const x = -0.11 + d * 0.115;
          dot(c, x, -ry + 0.0, 0.082, 0.078, sp.body);
          dot(c, x, -ry - 0.01, 0.052, 0.054, '#fff4c0');
          dot(c, x - 0.008, -ry - 0.005, 0.03, 0.038, '#14101f');
          dot(c, x - 0.018, -ry - 0.022, 0.012, 0.013, '#ffffff');
        });
        line(c, '#0a1440', 0.013, -0.235, -0.02, -0.115, 0.075, 0.015, -0.02);
        [-1, 1].forEach(d => dot(c, -0.11 + d * 0.15, 0.03, 0.034, 0.02, 'rgba(255,120,150,.6)'));
      } else if (W === 'camel') {
        [[0.03, 0.12], [0.2, 0.1]].forEach(([x, r]) => {
          dot(c, x, -ry + 0.055 + x * 0.25, r, r * 1.15, shade(sp.body, 0.92));
          dot(c, x - 0.02, -ry + 0.0 + x * 0.25, r * 0.55, r * 0.45, shade(sp.body, 1.15));
        });
        poly(c, '#d83a4a', 0.02, -0.29, 0.21, -0.26, 0.24, -0.06, 0.05, -0.08);
        line(c, '#ffd23a', 0.014, 0.05, -0.1, 0.14, -0.08, 0.24, -0.08);
        [-1, 1].forEach(d => dot(c, -0.11 + d * 0.13, -0.2, 0.034, 0.05, sp.top));
        dot(c, -0.112, 0.085, 0.085, 0.05, '#fff0d8');
        [-0.03, 0.03].forEach(d => dot(c, -0.112 + d, 0.072, 0.008, 0.011, '#8a5a3a'));
        line(c, '#8a4a3a', 0.009, -0.14, 0.1, -0.112, 0.112, -0.084, 0.1);
      } else if (W === 'beetle') {
        // horn, golden sun disc, six little legs
        [-0.16, 0, 0.15].forEach(x => line(c, '#0a4450', 0.024, x, ry - 0.03, x - 0.02, ry + 0.04, x - 0.06, ry + 0.07));
        line(c, '#0a4450', 0.034, -0.24, -0.12, -0.36, -0.18, -0.36, -0.3);
        lamp(c, 0.0, -ry - 0.05, 0.16, '#ffd23a');
        dot(c, 0.0, -ry - 0.045, 0.075, 0.075, '#ffb01a');
        dot(c, -0.012, -ry - 0.057, 0.05, 0.05, '#ffe68a');
      } else if (W === 'ufo') {
        // it rides in the dome of its own saucer
        c.fillStyle = 'rgba(190,240,255,.28)';
        c.beginPath();
        c.ellipse(-0.04, 0.02, 0.3, 0.3, 0, Math.PI, 0);
        c.fill();
        line(c, 'rgba(255,255,255,.75)', 0.014, -0.28, -0.08, -0.22, -0.2, -0.1, -0.25);
        dot(c, 0, 0.17, 0.46, 0.1, '#4a5674');
        dot(c, 0, 0.145, 0.46, 0.09, '#b4c2e0');
        dot(c, 0, 0.125, 0.36, 0.05, '#dfe8fa');
        ['#ff6a8a', '#ffe05a', '#6af08a', '#6ad0ff', '#ff6a8a'].forEach((q, i) => {
          const x = -0.32 + i * 0.16;
          lamp(c, x, 0.18, 0.06, q);
          dot(c, x, 0.18, 0.024, 0.02, q);
        });
      } else if (W === 'sun') {
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * TAU;
          if (Math.cos(a) > 0.9) continue;
          const l = i % 2 ? 0.075 : 0.115;
          const x = Math.cos(a) * rx;
          const y = Math.sin(a) * ry;
          poly(c, i % 2 ? '#ffb03a' : '#ff7a1a', x - Math.sin(a) * 0.045, y + Math.cos(a) * 0.045, x + Math.cos(a) * l, y + Math.sin(a) * l, x + Math.sin(a) * 0.045, y - Math.cos(a) * 0.045);
        }
      } else if (W === 'bee') {
        [[-0.5, 0.2], [0.05, 0.18]].forEach(([a, l]) => {
          c.save();
          c.translate(0.1, -ry + 0.04);
          c.rotate(a);
          dot(c, 0.04, -l * 0.5, 0.065, l * 0.55, 'rgba(220,244,255,.8)');
          line(c, 'rgba(120,170,210,.7)', 0.007, 0.03, 0, 0.04, -l * 0.5, 0.045, -l * 0.9);
          c.restore();
        });
        [-1, 1].forEach(d => {
          line(c, '#3a2412', 0.014, -0.1 + d * 0.05, -ry + 0.03, -0.1 + d * 0.07, -ry - 0.05, -0.1 + d * 0.13, -ry - 0.08);
          dot(c, -0.1 + d * 0.13, -ry - 0.085, 0.024, 0.024, '#3a2412');
        });
      } else if (W === 'crownlet') crown(c, -0.06, -ry - 0.03, 0.08, -0.08);
      else if (W === 'scarf') {
        line(c, sp.bow, 0.05, 0.06, -ry + 0.03, 0.14, 0, 0.05, ry - 0.02);
        veil(c, 0.06, 0.2, 0.5, 0.2, 0.032, sp.bow, { a: 1, end: 1, lines: 1 });
      }
    }

    // axolotl: feathery gills and a permanent smile
    function axo(c, sp) {
      const S = spine(t => [-0.18 + t * 0.76, 0.05 + 0.05 * Math.sin(t * 5), 0.115 * prof([[0, 0.8], [0.25, 0.95], [0.55, 0.6], [1, 0.08]], t)]);
      ridge(c, S, 0.35, 0.99, u => 0.075 * Math.sin(Math.PI * (0.12 + u * 0.8)), sp.fin, { rays: 1, cut: 0, ray: 0, a: 0.8 });
      ridge(c, S, 0.55, 0.99, u => 0.06 * Math.sin(Math.PI * (0.12 + u * 0.8)), sp.fin, { side: -1, rays: 1, cut: 0, ray: 0, a: 0.8 });
      [[0.12, 1], [0.5, 1]].forEach(([t]) => {
        const p = off(at(S, t), -0.75);
        line(c, sp.body, 0.05, p[0], p[1], p[0] + 0.02, p[1] + 0.06, p[0] - 0.03, p[1] + 0.09);
        [-0.03, 0, 0.03].forEach(d => line(c, sp.body, 0.018, p[0] - 0.03, p[1] + 0.09, p[0] - 0.035 + d, p[1] + 0.11, p[0] - 0.04 + d * 1.5, p[1] + 0.125));
      });
      flesh(c, S, sp);
      [[-0.95, 0.27], [-0.5, 0.29], [-0.02, 0.26]].forEach(([a, l]) => [0, 1].forEach(m => {
        const x = m ? -0.36 : -0.12;
        const aa = m ? Math.PI - a : a;
        const X = x + Math.cos(aa) * l * 0.8;
        const Y = -0.04 + Math.sin(aa) * l * 0.8;
        if (m && a > -0.3) return;
        line(c, sp.gill, 0.026, x, -0.04, (x + X) / 2, (Y - 0.04) / 2 - 0.02, X, Y);
        for (let i = 2; i < 8; i++) [-1, 1].forEach(d => {
          const px = lerp(x, X, i / 8);
          const py = lerp(-0.04, Y, i / 8);
          line(c, sp.gill, 0.012, px, py, px + Math.cos(aa + d) * 0.03, py + Math.sin(aa + d) * 0.03, px + Math.cos(aa + d * 0.8) * 0.055, py + Math.sin(aa + d * 0.8) * 0.055);
        });
      }));
      const g = c.createRadialGradient(-0.3, -0.12, 0.02, -0.25, 0, 0.26);
      g.addColorStop(0, shade(sp.body, 1.5));
      g.addColorStop(0.6, sp.body);
      g.addColorStop(1, sp.top);
      dot(c, -0.25, 0, 0.215, 0.165, g);
      face(c, sp.face || 'smile', -0.27, -0.005, 1.15, '#5a3a6a');
      [[0.1, 0.4], [0.25, 0.5], [0.4, 0.3]].forEach(([t, k]) => dot(c, ...off(at(S, t), k), 0.014, 0.011, rgba(sp.top, 0.6)));
    }
    // dumbo octopus: a bell with ear fins
    function dumbo(c, sp) {
      for (let i = 0; i < 7; i++) {
        const x = -0.2 + i * 0.066;
        line(c, i % 2 ? sp.body : sp.top, 0.066, x, 0.1, x + 0.02, 0.24, x + 0.07 + (i % 2) * 0.03, 0.28 + (i % 3) * 0.02);
        dot(c, x + 0.075 + (i % 2) * 0.03, 0.285 + (i % 3) * 0.02, 0.018, 0.018, sp.belly);
      }
      [[-1, -0.24], [1, 0.22]].forEach(([d, x]) => {
        c.save();
        c.translate(x, -0.14);
        c.rotate(d * -0.5);
        dot(c, d * 0.09, 0, 0.14, 0.075, sp.top);
        dot(c, d * 0.095, 0, 0.1, 0.046, sp.fin);
        c.restore();
      });
      const g = c.createRadialGradient(-0.08, -0.16, 0.02, 0, 0, 0.32);
      g.addColorStop(0, shade(sp.body, 1.5));
      g.addColorStop(0.5, sp.body);
      g.addColorStop(1, sp.top);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(-0.27, 0.13);
      c.bezierCurveTo(-0.33, -0.18, -0.2, -0.33, -0.01, -0.33);
      c.bezierCurveTo(0.2, -0.33, 0.32, -0.18, 0.26, 0.13);
      c.quadraticCurveTo(0, 0.24, -0.27, 0.13);
      c.fill();
      dot(c, -0.08, -0.25, 0.1, 0.03, 'rgba(255,255,255,.5)');
      [[0.12, -0.2], [0.19, -0.1], [0.08, -0.12]].forEach(([x, y]) => dot(c, x, y, 0.02, 0.017, rgba(sp.fin, 0.8)));
      face(c, 'wow', -0.07, 0.0, 1.15, '#4a3a8a');
    }
    // elephant-nose fish: a slim body and one long friendly trunk
    function trunk(c, sp) {
      const S = spine(t => [-0.32 + t * 0.7, -0.03 + 0.03 * Math.sin(t * 4), 0.135 * prof([[0, 0.45], [0.12, 0.85], [0.35, 1], [0.7, 0.6], [0.92, 0.13], [1, 0.12]], t)]);
      const e = S[S.length - 1];
      [-1, 1].forEach(d => fan(c, e.x - 0.02, e.y, d * 0.2, d * 0.95, 0.2, sp.fin, { n: 4, tip: sp.tip, ta: 1 }));
      ridge(c, S, 0.56, 0.86, u => 0.1 * (1 - u * 0.5), sp.fin, { rays: 6, tip: sp.tip });
      ridge(c, S, 0.5, 0.86, u => 0.1 * (1 - u * 0.5), sp.fin, { side: -1, rays: 7, tip: sp.tip });
      line(c, sp.top, 0.075, -0.28, 0.0, -0.42, 0.02, -0.46, 0.13);
      line(c, sp.top, 0.05, -0.46, 0.11, -0.49, 0.2, -0.57, 0.18);
      line(c, sp.body, 0.03, -0.29, -0.01, -0.41, 0.01, -0.45, 0.11);
      flesh(c, S, sp);
      [0.56, 0.68].forEach(t => {
        strip(c, S, -0.9, 0.9, t, t + 0.035);
        c.fillStyle = 'rgba(240,240,255,.7)';
        c.fill();
      });
      shine(c, S, 0.5, 0.08, 0.85);
      eye(c, -0.24, -0.06, 0.03, '#8ad0ff');
      dot(c, -0.2, 0.02, 0.028, 0.016, 'rgba(255,96,130,.5)');
      line(c, '#1a1424', 0.009, -0.29, 0.055, -0.26, 0.08, -0.22, 0.06);
      fan(c, -0.1, 0.04, 0.95, 0.1, 0.13, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
    }

    // ------------------------------------------------------------ extras laid over a finished painting
    const FX = {
      splash(c) {
        [[-0.52, 0.2, 0.9], [-0.44, 0.27, 0.6], [0.34, 0.26, 0.9], [0.5, 0.21, 0.7], [0.0, 0.31, 0.7], [-0.58, -0.17, 0.5], [0.62, -0.22, 0.6]].forEach(([x, y, s]) => {
          c.fillStyle = 'rgba(190,236,255,.85)';
          c.beginPath();
          c.moveTo(x, y - 0.045 * s);
          c.bezierCurveTo(x + 0.035 * s, y, x + 0.025 * s, y + 0.03 * s, x, y + 0.03 * s);
          c.bezierCurveTo(x - 0.025 * s, y + 0.03 * s, x - 0.035 * s, y, x, y - 0.045 * s);
          c.fill();
        });
      },
      bubbles(c) {
        [[-0.6, -0.1, 0.03], [-0.55, -0.2, 0.02], [-0.62, -0.26, 0.026], [0.3, -0.3, 0.02], [0.5, 0.2, 0.024], [0.4, 0.28, 0.016]].forEach(([x, y, r]) => {
          c.strokeStyle = 'rgba(220,250,255,.9)';
          c.lineWidth = 0.006;
          c.beginPath();
          c.arc(x, y, r, 0, TAU);
          c.stroke();
          dot(c, x - r * 0.35, y - r * 0.35, r * 0.25, r * 0.2, '#ffffff');
        });
      },
      whirlfx(c) {
        [[0.3, 0.42, 0.9], [0.33, 0.33, 0.7], [0.35, 0.22, 0.5]].forEach(([y, r, a], i) => {
          c.strokeStyle = `rgba(180,226,214,${a})`;
          c.lineWidth = 0.012 - i * 0.002;
          c.beginPath();
          c.ellipse(0.02, y - 0.01, r * 1.2, r * 0.13, 0, 0.2 + i, 5.2 + i);
          c.stroke();
        });
      },
      // the whale god: temple silk around its body and a ring of incense light
      holy(c) {
        if (!flat) {
          [[0.17, 0.9], [0.15, 0.45]].forEach(([r, a]) => {
            c.strokeStyle = `rgba(255,216,106,${a})`;
            c.lineWidth = 0.013;
            c.beginPath();
            c.ellipse(-0.3, -0.27, r, r * 0.28, -0.08, 0, TAU);
            c.stroke();
          });
          lamp(c, -0.3, -0.27, 0.2, '#ffd86a');
        }
        line(c, '#8a0f1e', 0.052, 0.13, -0.135, 0.2, -0.02, 0.1, 0.09);
        line(c, '#e0283a', 0.04, 0.13, -0.135, 0.2, -0.02, 0.1, 0.09);
        line(c, '#ffd23a', 0.006, 0.115, -0.13, 0.182, -0.02, 0.085, 0.085);
        veil(c, 0.15, -0.12, -0.55, 0.3, 0.04, '#e0283a', { a: 1, end: 0.8, tip: '#ff6a5a' });
        veil(c, 0.15, -0.11, -0.15, 0.27, 0.034, '#c81a2e', { a: 1, end: 0.8, tip: '#ff6a5a', ph: 2 });
        dot(c, 0.15, -0.115, 0.034, 0.034, '#ffd23a');
        sparks(c, [[-0.52, -0.3, 0.035], [0.5, -0.32, 0.035], [-0.05, 0.3, 0.03]], '#ffd86a');
      },
      gold(c) {
        [[-0.52, -0.16], [-0.46, 0.26], [0.46, -0.27], [0.56, 0.2], [0.24, 0.34]].forEach(([x, y], i) => {
          lamp(c, x, y, 0.09, '#ffd23a');
          dot(c, x, y, 0.036, 0.036 - (i % 3) * 0.008, '#e89a1a');
          dot(c, x - 0.004, y - 0.004, 0.029, 0.029 - (i % 3) * 0.007, '#ffe08a');
          poly(c, '#c87a12', x - 0.009, y - 0.009, x + 0.007, y - 0.009, x + 0.007, y + 0.007, x - 0.009, y + 0.007);
        });
      },
      crackers(c) {
        [[-0.62, -0.3], [0.62, -0.34]].forEach(([x, y]) => {
          line(c, '#ffd23a', 0.008, x, y, x + 0.01, y + 0.16, x, y + 0.32);
          for (let i = 0; i < 7; i++) {
            c.save();
            c.translate(x + (i % 2 ? 0.026 : -0.026), y + 0.03 + i * 0.043);
            c.rotate(i % 2 ? 0.5 : -0.5);
            poly(c, '#e0283a', -0.028, -0.014, 0.028, -0.014, 0.028, 0.014, -0.028, 0.014);
            c.restore();
          }
          lamp(c, x, y + 0.34, 0.11, '#ffb01a');
          if (!flat) star4(c, x, y + 0.34, 0.06, '#fff6c8');
        });
      },
      // storm orca: lightning runs down its back
      storm(c) {
        if (flat) return;
        bolt(c, [[-0.02, -0.4], [0.03, -0.3], [-0.01, -0.27], [0.06, -0.16], [0.02, -0.14], [0.1, -0.03]], 0.008);
        bolt(c, [[-0.3, -0.24], [-0.24, -0.16], [-0.27, -0.14], [-0.2, -0.08]], 0.006);
        bolt(c, [[0.34, -0.22], [0.4, -0.12], [0.36, -0.1], [0.46, 0.0]], 0.006);
      },
      // ice whale: a crystal ridge and frost across the hide
      ice(c) {
        const S = spine(t => [-0.36 + t * 0.66, -0.13 - 0.05 * Math.sin(t * 2.6) + t * 0.09, 0.03]);
        spikes(c, S, 0, 1, 11, u => 0.2 * Math.sin(Math.PI * (0.18 + u * 0.68)), '#5fb4f0', { facet: 1, w: 0.03, tip: '#ffffff' });
        c.strokeStyle = 'rgba(255,255,255,.65)';
        c.lineWidth = 0.006;
        [[-0.24, -0.06], [0.02, -0.03], [0.2, -0.06]].forEach(([x, y]) => {
          for (let i = 0; i < 6; i++) {
            const a = (i / 6) * TAU + x * 9;
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x + Math.cos(a) * 0.05, y + Math.sin(a) * 0.04);
            c.stroke();
          }
        });
        if (!flat) [[-0.52, -0.24, 0.045], [0.44, -0.3, 0.05], [0.02, 0.3, 0.035], [-0.6, 0.12, 0.03], [0.6, 0.1, 0.035]].forEach(([x, y, r]) => flake(c, x, y, r));
      },
      // blue whale: a star map glimmers on its back
      deep(c) {
        sparks(c, [[-0.24, -0.09, 0.026], [-0.05, -0.11, 0.034], [0.1, -0.075, 0.024], [0.22, -0.07, 0.03], [-0.13, -0.04, 0.02], [0.02, -0.03, 0.022]], '#bff4ff');
      },
      sparkle(c, sp) {
        sparks(c, [[-0.56, -0.22, 0.04], [0.1, -0.33, 0.035], [0.5, -0.27, 0.045], [0.62, 0.18, 0.035], [-0.2, 0.33, 0.032], [-0.66, 0.2, 0.025]], sp.aura || '#ffffff');
      },
      petals(c, sp) {
        if (flat) return;
        [[-0.6, -0.24, 0.4], [-0.18, -0.34, 1.9], [0.3, -0.32, 0.9], [0.66, -0.1, 2.6], [0.58, 0.27, 0.2], [0.05, 0.34, 1.4], [-0.52, 0.29, 2.2], [0.72, 0.1, 1.1]].forEach(([x, y, a]) => {
          c.save();
          c.translate(x, y);
          c.rotate(a);
          c.fillStyle = sp.patch;
          c.beginPath();
          c.moveTo(0.034, 0);
          c.quadraticCurveTo(0.012, -0.032, -0.03, -0.012);
          c.lineTo(-0.02, 0);
          c.lineTo(-0.03, 0.012);
          c.quadraticCurveTo(0.012, 0.032, 0.034, 0);
          c.fill();
          line(c, 'rgba(255,255,255,.7)', 0.005, 0.02, 0, 0, 0, -0.012, 0);
          c.restore();
        });
      },
      lanterns(c) {
        [[-0.56, -0.22, 1, '#ff5a3a'], [0.3, -0.32, 0.85, '#ffb02a'], [0.02, 0.33, 0.75, '#ff5a3a']].forEach(([x, y, s, col]) => {
          lamp(c, x, y, 0.13 * s, '#ffb84d');
          c.save();
          c.translate(x, y);
          c.scale(s, s);
          const g = c.createRadialGradient(0, 0, 0, 0, 0, 0.055);
          g.addColorStop(0, '#fff4b0');
          g.addColorStop(0.7, col);
          g.addColorStop(1, shade(col, 0.7));
          dot(c, 0, 0, 0.052, 0.042, g);
          [-0.025, 0, 0.025].forEach(q => line(c, rgba('#a02a1a', 0.5), 0.004, q, -0.036, q * 2, 0, q, 0.036));
          poly(c, '#ffd27a', -0.02, -0.046, 0.02, -0.046, 0.02, -0.036, -0.02, -0.036);
          poly(c, '#ffd27a', -0.02, 0.036, 0.02, 0.036, 0.004, 0.075, -0.004, 0.075);
          c.restore();
        });
      },
      moon(c) {
        // a crescent behind the shoulder and a trail of stars
        lamp(c, 0.02, -0.02, 0.26, '#fff0b0');
        c.fillStyle = '#ffe9a0';
        c.beginPath();
        c.arc(0.02, -0.01, 0.105, 0.6, 5.2);
        c.quadraticCurveTo(-0.075, -0.0, 0.106, 0.05);
        c.fill();
        sparks(c, [[0.1, -0.03, 0.03], [-0.6, -0.22, 0.036], [0.42, -0.31, 0.04], [0.68, 0.2, 0.032], [0.2, 0.32, 0.028]], '#fff0b0');
      },
      mist(c) {
        if (flat) return;
        [[0.5, 0.05, 0.28], [0.26, 0.2, 0.2], [-0.1, 0.24, 0.2], [0.64, -0.16, 0.18], [-0.5, 0.2, 0.16]].forEach(([x, y, r]) => lamp(c, x, y, r, '#dff0ff'));
        sparks(c, [[-0.6, -0.16, 0.028], [0.3, -0.3, 0.032], [0.68, 0.12, 0.028]], '#bfe8ff');
      },
      thunder(c) {
        if (flat) return;
        bolt(c, [[-0.77, -0.02], [-0.66, -0.09], [-0.63, -0.03], [-0.52, -0.12], [-0.48, -0.05], [-0.38, -0.12]], 0.007);
        bolt(c, [[-0.1, 0.03], [0.02, -0.02], [0.04, 0.04], [0.16, -0.02], [0.19, 0.03], [0.34, -0.03]], 0.008);
        bolt(c, [[0.16, -0.31], [0.24, -0.22], [0.2, -0.2], [0.32, -0.12]], 0.007);
        sparks(c, [[-0.77, -0.02, 0.055], [0.42, 0.24, 0.03]], '#ffe08a');
      },
      waves(c) {
        // the flood dragon drags the tide along
        [[-0.42, 0.33, 1], [0.0, 0.35, 0.9], [0.36, 0.33, 0.8]].forEach(([x, y, s]) => {
          c.save();
          c.translate(x, y);
          c.scale(s, s);
          c.fillStyle = 'rgba(126,224,220,.6)';
          c.beginPath();
          c.moveTo(-0.17, 0.05);
          c.quadraticCurveTo(-0.08, -0.08, 0.02, -0.055);
          c.quadraticCurveTo(0.075, -0.03, 0.03, 0.0);
          c.quadraticCurveTo(0.1, 0.05, 0.2, 0.05);
          c.fill();
          line(c, 'rgba(255,255,255,.9)', 0.01, -0.15, 0.035, -0.07, -0.08, 0.02, -0.055, 0.07, -0.03, 0.028, -0.004);
          c.restore();
        });
      },
      frost(c) {
        // cold breath from the jaws
        if (flat) return;
        [[-0.6, 0.1, 0.12], [-0.68, 0.14, 0.1], [-0.72, 0.06, 0.07]].forEach(([x, y, r]) => lamp(c, x, y, r, '#c8f4ff'));
        [[-0.66, 0.2, 0.034], [0.1, -0.32, 0.04], [0.52, -0.26, 0.045], [0.66, 0.24, 0.034], [-0.1, 0.33, 0.034]].forEach(([x, y, r]) => flake(c, x, y, r));
      },
      quakefx(c) {
        // chunks of rock thrown up around it
        [[-0.6, 0.3, 0.035], [-0.2, 0.34, 0.03], [0.24, 0.33, 0.038], [0.62, 0.22, 0.028], [0.3, -0.33, 0.026], [0.66, -0.2, 0.022]].forEach(([x, y, r], i) => {
          c.save();
          c.translate(x, y);
          c.rotate(i * 1.1);
          poly(c, '#5a5040', -r, -r * 0.4, -r * 0.2, -r, r, -r * 0.5, r * 0.8, r * 0.6, -r * 0.3, r);
          poly(c, '#9a8c70', -r * 0.8, -r * 0.35, -r * 0.15, -r * 0.8, r * 0.7, -r * 0.45, 0, 0);
          c.restore();
        });
      },
      fire(c) {
        [[0.44, 0, 0.3, 0], [0.4, -0.05, 0.26, -0.45], [0.4, 0.05, 0.26, 0.45]].forEach(([x, y, l, a], i) => veil(c, x, y, a, l, 0.05, '#ff6a2a', { ph: i * 2, tip: '#ffe08a', a: 0.75, amp: 0.25 }));
        sparks(c, [[0.6, -0.24, 0.026], [0.68, 0.16, 0.022], [0.2, -0.3, 0.024]], '#ffb84d');
      },
    };
    // a smooth body through control points [x, y, halfWidth] (Catmull-Rom)
    const through = (P, n = 110) => spine(t => {
      const u = t * (P.length - 1);
      const i = Math.min(P.length - 2, Math.floor(u));
      const f = u - i;
      const [a, b, d, e] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(P.length - 1, i + 2)]];
      return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (d[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * d[k] - e[k]) * f * f + (3 * b[k] - a[k] - 3 * d[k] + e[k]) * f * f * f));
    }, n);
    // a broad paddle, root at (x, y)
    function paddle(c, x, y, a, l, w, col, tip) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      const g = c.createLinearGradient(0, 0, l, 0);
      g.addColorStop(0, col);
      g.addColorStop(1, tip);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0, -w * 0.45);
      c.bezierCurveTo(l * 0.4, -w * 1.1, l * 0.95, -w * 0.7, l, w * 0.2);
      c.bezierCurveTo(l * 0.7, w * 0.8, l * 0.3, w * 0.7, 0, w * 0.45);
      c.fill();
      for (let i = 1; i < 4; i++) line(c, 'rgba(255,255,255,.16)', 0.006, l * 0.15, (i - 2) * w * 0.2, l * 0.5, (i - 2) * w * 0.4, l * 0.85, (i - 2) * w * 0.25 + w * 0.05);
      c.restore();
    }

    // ------------------------------------------------------------ Nessie: a long swan neck over a humped back
    function nessie(c, sp) {
      const S = through([[-0.45, -0.24, 0.05], [-0.34, -0.235, 0.05], [-0.265, -0.13, 0.055], [-0.225, 0.0, 0.075], [-0.1, 0.09, 0.13], [0.1, 0.085, 0.165], [0.3, 0.13, 0.105], [0.5, 0.13, 0.05], [0.72, 0.0, 0.008]], 130);
      paddle(c, 0.02, 0.18, 0.75, 0.24, 0.07, shade(sp.fin, 0.6), shade(sp.fin, 0.8));
      paddle(c, 0.33, 0.18, 0.55, 0.2, 0.055, shade(sp.fin, 0.6), shade(sp.fin, 0.8));
      // three humps
      [[-0.09, -0.02, 0.105, 0.07], [0.12, -0.055, 0.13, 0.085], [0.32, 0.035, 0.09, 0.06]].forEach(([x, y, a, b]) => {
        const g = c.createLinearGradient(0, y - b, 0, y + b);
        g.addColorStop(0, shade(sp.top, 1.5));
        g.addColorStop(0.5, sp.top);
        g.addColorStop(1, sp.top);
        dot(c, x, y + 0.02, a, b, g);
      });
      spikes(c, S, 0.12, 0.95, 26, u => 0.03 + 0.028 * Math.sin(u * Math.PI), shade(sp.top, 0.75), { w: 0.016, tip: '#7ac0a0', lean: 0.6 });
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      for (let i = 0; i < 46; i++) {
        const p = off(at(S, 0.16 + ((i * 37) % 78) / 100), 0.05 + ((i * 29) % 85) / 100);
        dot(c, p[0], p[1], 0.012 + (i % 4) * 0.006, 0.009 + (i % 3) * 0.005, rgba(sp.spots, 0.4));
      }
      // belly folds
      for (let i = 0; i < 15; i++) {
        const p = at(S, 0.2 + i * 0.034);
        const a = off(p, -0.98);
        const b = off(p, -0.35);
        line(c, rgba(sp.top, 0.35), 0.007, a[0], a[1], (a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2, b[0], b[1]);
      }
      c.restore();
      shine(c, S, 0.42, 0.06, 0.8);
      paddle(c, -0.13, 0.17, 1.15, 0.27, 0.08, sp.fin, shade(sp.body, 1.15));
      paddle(c, 0.24, 0.2, 0.75, 0.23, 0.065, sp.fin, shade(sp.body, 1.15));
      // loch weed caught on the neck and back
      [[0.3, 0.6, 0.12], [0.36, 0.75, 0.09], [0.6, 0.8, 0.1]].forEach(([t, k, l], i) => {
        const p = off(at(S, t), k);
        line(c, '#2a7a3a', 0.016, p[0], p[1], p[0] + 0.03, p[1] + l * 0.5, p[0] - 0.01 + i * 0.01, p[1] + l);
        line(c, '#6ac05a', 0.007, p[0], p[1], p[0] + 0.03, p[1] + l * 0.5, p[0] - 0.01 + i * 0.01, p[1] + l);
      });
      // head: wedge jaws wide open
      c.save();
      c.translate(-0.42, -0.245);
      c.rotate(-0.05);
      c.scale(0.21, 0.21);
      poly(c, '#4a0a1c', -1.15, -0.1, 0, 0, -0.98, 0.62);
      line(c, '#ff6a8a', 0.13, -0.15, 0.16, -0.5, 0.22, -0.82, 0.24);
      let g = c.createLinearGradient(0, 0.1, 0, 0.7);
      g.addColorStop(0, sp.body);
      g.addColorStop(1, sp.belly);
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0.25, 0.05);
      c.quadraticCurveTo(-0.4, 0.3, -1.0, 0.52);
      c.quadraticCurveTo(-1.12, 0.66, -0.94, 0.7);
      c.quadraticCurveTo(-0.3, 0.68, 0.3, 0.3);
      c.fill();
      fangs(c, -0.98, 0.53, -0.25, 0.24, 7, 0.17, -1, 1);
      g = c.createLinearGradient(0, -0.45, 0, 0.1);
      g.addColorStop(0, sp.top);
      g.addColorStop(0.75, sp.body);
      g.addColorStop(1, shade(sp.body, 0.85));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0.3, 0.16);
      c.quadraticCurveTo(-0.3, 0.1, -1.1, -0.02);
      c.quadraticCurveTo(-1.3, -0.12, -1.16, -0.26);
      c.quadraticCurveTo(-0.85, -0.3, -0.55, -0.42);
      c.quadraticCurveTo(-0.1, -0.56, 0.3, -0.2);
      c.closePath();
      c.fill();
      fangs(c, -1.12, -0.03, -0.25, 0.09, 8, 0.19, 1, 1);
      dot(c, -1.08, -0.18, 0.05, 0.03, '#0a1614');
      eye(c, -0.42, -0.18, 0.12, sp.eye, true, shade(sp.top, 0.7));
      [[-0.05, -0.42, -0.02, -0.72], [0.14, -0.34, 0.3, -0.6]].forEach(([x, y, X, Y]) => poly(c, '#7ac0a0', x - 0.09, y, X, Y, x + 0.1, y + 0.05));
      line(c, 'rgba(255,255,255,.35)', 0.04, -1.0, -0.22, -0.7, -0.28, -0.5, -0.36);
      c.restore();
    }

    // ------------------------------------------------------------ the kelpie: a drowned horse with a mane of running water
    function kelpie(c, sp) {
      c.scale(0.94, 0.94);
      c.translate(0, 0.025);
      const S = through([[-0.2, -0.02, 0.1], [-0.08, 0.06, 0.135], [0.1, 0.05, 0.12], [0.28, 0.1, 0.085], [0.44, 0.09, 0.05], [0.54, -0.05, 0.026]], 110);
      const N = through([[-0.33, -0.27, 0.055], [-0.25, -0.2, 0.075], [-0.2, -0.08, 0.1], [-0.16, 0.05, 0.13]], 50);
      const e = S[S.length - 1];
      const leg = (x, y, kx, ky, hx, hy, k) => {
        const col = shade(sp.body, k);
        line(c, col, 0.062, x, y, (x + kx) / 2, (y + ky) / 2 - 0.02, kx, ky);
        line(c, col, 0.04, kx, ky, (kx + hx) / 2, (ky + hy) / 2, hx, hy);
        // a wet fetlock and the hoof
        [-0.03, 0, 0.03].forEach(d => line(c, sp.fin, 0.012, hx, hy - 0.01, hx + 0.03, hy + d, hx + 0.06, hy + 0.03 + d));
        poly(c, '#e8fff0', hx - 0.035, hy - 0.012, hx + 0.02, hy - 0.022, hx + 0.03, hy + 0.034, hx - 0.05, hy + 0.034);
      };
      leg(-0.19, 0.08, -0.38, 0.04, -0.42, 0.19, 0.6);
      // tail: two water flukes
      [[-1.25, 0.3, 1], [-0.35, 0.28, 3], [0.35, 0.2, 5]].forEach(([a, l, ph]) => veil(c, e.x - 0.02, e.y + 0.01, a, l, 0.065, sp.fin, { ph, tip: sp.tip, a: 0.95, end: 0.35, lines: 3, amp: 0.14 }));
      ridge(c, S, 0.3, 0.95, u => 0.1 * Math.sin(Math.PI * (0.15 + u * 0.75)), sp.fin, { rays: 9, tip: sp.tip, cut: 0.4, lean: 0.9, ta: 0.5 });
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.34, t1: 0.98, rows: 6, a: 0.7, lit: 0.5 });
      flesh(c, N, sp);
      const at0 = at(S, 0.12);
      dot(c, at0.x, at0.y, 0.12, 0.115, rgba(sp.body, 0.9));
      shine(c, S, 0.4, 0.1, 0.8);
      shine(c, N, 0.3, 0.1, 0.8, 0.2);
      leg(-0.14, 0.12, -0.3, 0.2, -0.24, 0.33, 1);
      // mane
      [[0.0, -0.75, 0.3], [0.2, -0.45, 0.36], [0.42, -0.2, 0.38], [0.62, 0.02, 0.36], [0.82, 0.22, 0.3]].forEach(([t, a, l], i) => {
        const p = off(at(N, t), 0.8);
        veil(c, p[0], p[1], a, l, 0.055, i % 2 ? sp.tip : sp.fin, { ph: i * 1.3, tip: sp.tip, a: 0.9, end: 0.15, lines: 2, amp: 0.13 });
      });
      // head: a long horse's profile
      c.save();
      c.translate(-0.33, -0.255);
      c.rotate(-0.62);
      c.scale(0.25, 0.25);
      [[0.16, -0.26, 0.24, -0.62], [0.36, -0.2, 0.5, -0.52]].forEach(([x, y, X, Y]) => {
        poly(c, sp.top, x - 0.1, y + 0.06, X, Y, x + 0.12, y + 0.08);
        poly(c, sp.belly, x - 0.03, y + 0.04, X - 0.01, Y + 0.12, x + 0.06, y + 0.06);
      });
      const g = c.createLinearGradient(0, -0.35, 0, 0.35);
      g.addColorStop(0, sp.top);
      g.addColorStop(0.45, sp.body);
      g.addColorStop(1, shade(sp.body, 1.25));
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(0.42, -0.22);
      c.quadraticCurveTo(0.1, -0.34, -0.25, -0.2);
      c.quadraticCurveTo(-0.6, -0.12, -0.92, -0.12);
      c.quadraticCurveTo(-1.12, -0.06, -1.08, 0.1);
      c.quadraticCurveTo(-1.02, 0.24, -0.82, 0.2);
      c.quadraticCurveTo(-0.5, 0.18, -0.3, 0.26);
      c.quadraticCurveTo(0.0, 0.42, 0.3, 0.3);
      c.closePath();
      c.fill();
      dot(c, -0.98, -0.0, 0.045, 0.035, '#06222a');
      line(c, '#06222a', 0.03, -1.03, 0.13, -0.9, 0.12, -0.78, 0.08);
      line(c, 'rgba(255,255,255,.4)', 0.04, -0.9, -0.08, -0.6, -0.08, -0.3, -0.15);
      lamp(c, -0.14, -0.05, 0.4, sp.eye);
      dot(c, -0.14, -0.05, 0.105, 0.08, '#06222a');
      dot(c, -0.14, -0.05, 0.08, 0.06, sp.eye);
      dot(c, -0.14, -0.05, 0.022, 0.055, '#06222a');
      line(c, sp.top, 0.05, -0.3, -0.1, -0.16, -0.19, 0.02, -0.13);
      c.restore();
      veil(c, -0.32, -0.33, 0.05, 0.2, 0.04, sp.tip, { ph: 2, tip: sp.fin, a: 1, end: 0.4 });
      sparks(c, [[-0.6, -0.3, 0.034], [0.24, -0.3, 0.036], [0.66, 0.2, 0.034], [-0.05, 0.34, 0.03]], sp.aura);
    }

    // ------------------------------------------------------------ the selkie: a pearl-grey seal in a silk cloak
    function selkie(c, sp) {
      const S = through([[-0.4, -0.14, 0.09], [-0.27, -0.12, 0.13], [-0.12, -0.0, 0.15], [0.1, 0.09, 0.145], [0.3, 0.09, 0.085], [0.45, 0.03, 0.038]], 110);
      const e = S[S.length - 1];
      [[-0.75, 0.2], [0.1, 0.22]].forEach(([a, l]) => paddle(c, e.x - 0.03, e.y, a, l, 0.05, sp.fin, sp.tip));
      // the cloak streams behind
      [[-0.55, 0.62, 0], [-0.36, 0.68, 1.5], [-0.18, 0.62, 3]].forEach(([a, l, ph], i) => veil(c, -0.17, -0.12 + i * 0.03, a, l, 0.075, i === 1 ? shade(sp.robe, 1.35) : sp.robe, { ph, tip: '#ffc8f0', a: 0.9, end: 0.12, lines: 3, amp: 0.11 }));
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      for (let i = 0; i < 26; i++) {
        const p = off(at(S, 0.42 + ((i * 31) % 52) / 100), 0.1 + ((i * 17) % 80) / 100);
        dot(c, p[0], p[1], 0.01 + (i % 3) * 0.006, 0.008 + (i % 3) * 0.004, rgba(sp.top, 0.4));
      }
      c.restore();
      shine(c, S, 0.6, 0.1, 0.85);
      // silk collar with a clasp, pearls
      strip(c, S, -1.03, 1.03, 0.3, 0.37);
      c.fillStyle = sp.robe;
      c.fill();
      strip(c, S, -1.03, 1.03, 0.355, 0.37);
      c.fillStyle = '#ffd86a';
      c.fill();
      for (let i = 0; i < 8; i++) {
        const p = off(at(S, 0.29), -0.95 + i * 0.27);
        dot(c, p[0], p[1], 0.017, 0.017, '#ffffff');
        dot(c, p[0] + 0.004, p[1] + 0.005, 0.01, 0.01, '#e0d0f0');
      }
      paddle(c, -0.05, 0.1, 0.95, 0.22, 0.06, sp.fin, sp.tip);
      // head
      const g = c.createRadialGradient(-0.42, -0.23, 0.02, -0.37, -0.15, 0.19);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.55, sp.body);
      g.addColorStop(1, sp.top);
      dot(c, -0.37, -0.15, 0.155, 0.14, g);
      dot(c, -0.44, -0.1, 0.07, 0.05, '#ffffff');
      [[-0.47, -0.17], [-0.345, -0.17]].forEach(([x, y]) => {
        dot(c, x, y, 0.028, 0.034, '#141228');
        dot(c, x, y + 0.012, 0.018, 0.013, '#4a6ae0');
        dot(c, x - 0.009, y - 0.013, 0.011, 0.012, '#ffffff');
        dot(c, x + 0.01, y + 0.013, 0.005, 0.005, '#ffffff');
      });
      dot(c, -0.445, -0.125, 0.018, 0.012, '#2a2438');
      line(c, '#2a2438', 0.006, -0.475, -0.09, -0.46, -0.073, -0.445, -0.093);
      line(c, '#2a2438', 0.006, -0.445, -0.093, -0.43, -0.073, -0.412, -0.092);
      [-0.5, -0.325].forEach(x => dot(c, x, -0.115, 0.02, 0.012, 'rgba(255,120,160,.5)'));
      [-1, 1].forEach(d => [0, 1].forEach(i => line(c, 'rgba(80,80,110,.6)', 0.004, -0.445 + d * 0.035, -0.1 + i * 0.014, -0.445 + d * 0.07, -0.1 + i * 0.02, -0.445 + d * 0.11, -0.105 + i * 0.035)));
      // a star of moonlight on the brow
      star4(c, -0.4, -0.245, 0.04, '#ffe9a0');
      dot(c, -0.4, -0.245, 0.01, 0.01, '#ffffff');
    }

    // ------------------------------------------------------------ Pisces: two fish circling, tied by a cord of stars
    function pisces(c, sp) {
      const cord = [[0.3, -0.17], [0.52, -0.2], [0.68, -0.05], [0.6, 0.06], [0.36, 0.02], [0.0, -0.0], [-0.36, -0.02], [-0.6, -0.06], [-0.68, 0.05], [-0.52, 0.2], [-0.3, 0.17]];
      if (!flat) {
        lamp(c, 0, 0, 0.32, '#8a9aff');
        cord.forEach(p => lamp(c, p[0], p[1], 0.06, '#bfe0ff'));
      }
      const S = through(cord.map(p => [...p, 0.006]), 90);
      strip(c, S, -1, 1);
      c.fillStyle = 'rgba(200,226,255,.8)';
      c.fill();
      const one = { ...sp, kind: 'koi', veil: 0.75, fat: 1.15, metal: 0, scales: '#3a6ae0', eye: '#ffe08a', er: 0.036 };
      const two = { ...one, top: sp.top2, body: sp.body2, fin: sp.fin2, tip: '#ffe8f4', scales: '#e05a9a' };
      [[one, 0], [two, Math.PI]].forEach(([q, r]) => {
        c.save();
        c.rotate(r);
        c.translate(-0.05, -0.2);
        c.rotate(-0.1);
        c.scale(0.68, 0.68);
        noble(c, q);
        c.restore();
      });
      cord.forEach((p, i) => i % 2 === 0 && star4(c, p[0], p[1], i === 5 ? 0.06 : 0.036, '#ffffff'));
      sparks(c, [[0, 0, 0.07], [-0.66, -0.28, 0.034], [0.66, 0.28, 0.034], [0.1, -0.36, 0.024], [-0.1, 0.36, 0.024]], '#ffe9a0');
    }

    // ------------------------------------------------------------ the nebula jellyfish: a bell with a galaxy inside
    function jelly(c, sp) {
      const T = [[-0.16, 0.7, 0], [-0.1, 0.84, 1.2], [-0.04, 0.9, 2.4], [0.03, 0.86, 3.6], [0.09, 0.88, 4.8], [0.15, 0.72, 6]];
      T.forEach(([y, l, ph], i) => veil(c, -0.16, y, y * 0.9, l, 0.034, i % 2 ? sp.fin : sp.body, { ph, tip: i % 2 ? '#d8ffff' : sp.tip, a: 0.9, end: 0.1, waves: 1.6, amp: 0.07, lines: 1 }));
      // frilled arms in the middle
      [[-0.05, 1], [0.05, 4]].forEach(([y, ph]) => veil(c, -0.18, y, y, 0.56, 0.07, '#ffd8ff', { ph, tip: sp.body, a: 0.85, end: 0.2, waves: 2.4, amp: 0.1, lines: 3 }));
      const bell = () => {
        c.beginPath();
        c.moveTo(-0.14, -0.3);
        c.bezierCurveTo(-0.44, -0.34, -0.6, -0.16, -0.6, 0);
        c.bezierCurveTo(-0.6, 0.16, -0.44, 0.34, -0.14, 0.3);
        for (let i = 0; i < 6; i++) {
          const y = 0.3 - i * 0.1;
          c.quadraticCurveTo(-0.055, y - 0.05, -0.14, y - 0.1);
        }
        c.closePath();
      };
      bell();
      let g = c.createRadialGradient(-0.36, 0, 0.02, -0.3, 0, 0.36);
      g.addColorStop(0, '#fff0ff');
      g.addColorStop(0.25, sp.body);
      g.addColorStop(0.7, sp.top);
      g.addColorStop(1, '#2a0a6a');
      c.fillStyle = g;
      c.fill();
      c.save();
      bell();
      c.clip();
      // spiral galaxy
      [0, Math.PI].forEach(o => {
        for (let i = 0; i < 40; i++) {
          const u = i / 40;
          const a = o + u * 4.2;
          const r = 0.02 + u * 0.24;
          const x = -0.35 + Math.cos(a) * r;
          const y = Math.sin(a) * r * 0.95;
          dot(c, x, y, 0.022 * (1.1 - u), 0.022 * (1.1 - u), rgba(i % 3 ? '#8af0ff' : '#ffe0a0', 0.55));
        }
      });
      if (!flat) lamp(c, -0.35, 0, 0.14, '#ffffff');
      for (let i = 0; i < 34; i++) dot(c, -0.58 + ((i * 43) % 48) / 100, -0.3 + ((i * 29) % 60) / 100, 0.004 + (i % 3) * 0.002, 0.004 + (i % 3) * 0.002, '#ffffff');
      c.restore();
      bell();
      c.strokeStyle = 'rgba(255,220,255,.75)';
      c.lineWidth = 0.011;
      c.stroke();
      line(c, 'rgba(255,255,255,.7)', 0.022, -0.53, -0.1, -0.48, -0.23, -0.33, -0.27);
      for (let i = 0; i < 6; i++) lamp(c, -0.13, 0.25 - i * 0.1, 0.045, '#8af0ff');
      sparks(c, [[-0.66, -0.28, 0.035], [0.3, -0.3, 0.04], [0.64, 0.26, 0.036], [0.05, 0.34, 0.028], [-0.62, 0.3, 0.026]], sp.aura);
    }

    // ------------------------------------------------------------ the black hole devourer: its mouth is the event horizon
    function voidmaw(c, sp) {
      c.scale(0.95, 0.95);
      const X = -0.14;
      const Y = 0.02;
      const disc = near => {
        c.save();
        c.translate(X, Y);
        c.rotate(-0.2);
        [[0.5, 0.075, '#8a2ae0', 0.55], [0.44, 0.07, '#ff4a2a', 0.8], [0.375, 0.055, '#ff9a3a', 0.95], [0.325, 0.03, '#fff0b0', 1]].forEach(([r, w, col, a]) => {
          c.strokeStyle = rgba(col, a);
          c.lineWidth = w;
          c.lineCap = 'butt';
          c.beginPath();
          c.ellipse(0, 0, r, r * 0.24, 0, near ? 0 : Math.PI, near ? Math.PI : TAU);
          c.stroke();
        });
        c.restore();
        c.lineCap = 'round';
      };
      disc(false);
      const S = through([[X, Y, 0.27], [0.06, 0.02, 0.25], [0.24, 0.0, 0.15], [0.42, -0.02, 0.07], [0.52, -0.02, 0.04]], 70);
      const e = S[S.length - 1];
      fan(c, e.x - 0.02, e.y, -1.0, 1.0, u => 0.19 + 0.09 * Math.abs(u - 0.5) * 2, sp.fin, { n: 8, tip: sp.tip, notch: 0.4, root: 0.03 });
      spikes(c, S, 0.12, 0.9, 9, u => 0.13 * (1 - u * 0.6), sp.fin, { w: 0.03, tip: sp.tip, lean: 0.9 });
      spikes(c, S, 0.4, 0.9, 5, u => 0.08 * (1 - u * 0.5), sp.fin, { w: 0.024, tip: sp.tip, lean: 0.9, side: -1 });
      flesh(c, S, sp);
      dot(c, X, Y, 0.275, 0.275, sp.body);
      for (let i = 0; i < 7; i++) dot(c, X, Y - 0.012 * i, 0.275 - i * 0.004, 0.262 - i * 0.012, rgba(sp.top, 0.16));
      // stars swallowed long ago shine through the skin
      for (let i = 0; i < 26; i++) {
        const p = off(at(S, 0.3 + ((i * 41) % 66) / 100), -0.8 + ((i * 23) % 160) / 100);
        const r = 0.004 + (i % 4) * 0.003;
        dot(c, p[0], p[1], r, r, i % 5 ? '#e8d8ff' : '#ffc88a');
      }
      [[0.1, -0.06, 0.03], [0.24, 0.05, 0.026], [0.12, 0.13, 0.022]].forEach(([x, y, r]) => star4(c, x, y, r, '#ffffff'));
      // the maw
      lamp(c, X, Y, 0.36, '#ff8a3a');
      const M = 0.2;
      const g = c.createRadialGradient(X, Y, M * 0.62, X, Y, M * 1.12);
      g.addColorStop(0, '#000000');
      g.addColorStop(0.55, '#1a0414');
      g.addColorStop(0.75, '#ff5a1a');
      g.addColorStop(0.9, '#fff0b8');
      g.addColorStop(1, '#ff7a2a');
      dot(c, X, Y, M * 1.12, M * 1.12, g);
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * TAU;
        const l = 0.075 + (i % 3) * 0.018;
        const p = r => [X + Math.cos(a) * r, Y + Math.sin(a) * r];
        const q = (r, d) => [X + Math.cos(a + d) * r, Y + Math.sin(a + d) * r];
        poly(c, i % 2 ? '#fffdf2' : '#ecdcb8', ...q(M * 1.04, -0.12), ...p(M * 1.04 - l), ...q(M * 1.04, 0.12));
      }
      // light bending into it
      [[0.13, 0.4], [0.09, 2.6], [0.05, 4.4]].forEach(([r, a]) => {
        c.strokeStyle = 'rgba(180,110,255,.55)';
        c.lineWidth = 0.006;
        c.beginPath();
        c.arc(X, Y, r, a, a + 2.3);
        c.stroke();
      });
      disc(true);
      // brow and burning eyes over the mouth
      [[-0.27, 1], [-0.0, -1]].forEach(([x, d]) => {
        c.save();
        c.translate(x, -0.215);
        c.scale(-d, 1);
        eye(c, 0, 0, 0.036, sp.eye, true, '#0a0418');
        c.restore();
      });
      // the lure: one captive star on a stalk
      line(c, sp.fin, 0.02, -0.1, -0.24, -0.2, -0.42, -0.42, -0.34);
      lamp(c, -0.46, -0.31, 0.13, '#8ae8ff');
      if (!flat) star4(c, -0.46, -0.31, 0.075, '#ffffff');
      dot(c, -0.46, -0.31, 0.026, 0.026, '#c8f8ff');
      // debris on its way in
      [[-0.62, 0.2, 0.024], [-0.5, 0.3, 0.017], [0.3, 0.3, 0.02], [0.62, -0.22, 0.018], [0.4, -0.3, 0.024]].forEach(([x, y, r], i) => {
        c.save();
        c.translate(x, y);
        c.rotate(i * 1.3);
        poly(c, '#5a4a6a', -r, -r * 0.4, -r * 0.1, -r, r, -r * 0.4, r * 0.7, r * 0.8, -r * 0.5, r * 0.8);
        poly(c, '#a890b8', -r * 0.8, -r * 0.3, -r * 0.1, -r * 0.8, r * 0.6, -r * 0.3, 0, 0);
        c.restore();
      });
    }

    const PAINT = { nessie, kelpie, selkie, pisces, jelly, voidmaw, moonfish, narwhal, humpback, lanternfish, blossom, phoenix, firework, nian, mummy, puff, axo, dumbo, trunk, noble, dragon, shark, ray, cat, dolphin, kraken, snake, croc };
    // the beasts of the map packs (worlds.js) are painted with the same tools
    const kit = { TAU, glow, star4, rgba, shade, flake, lerp, prof, spine, at, off, strip, flesh, shine, scales, fan, veil, ridge, spikes, dot, lamp, line, poly, eye, fangs, antler, bolt, sparks, crown, noble, dragonHead, leg, flower, face, paddle, through, FX, PAINT, flat: () => flat };
    ((root.PFWorlds && root.PFWorlds.art) || []).forEach(make => Object.assign(PAINT, make(kit)));

    function paint(c, sp) {
      c.lineCap = 'round';
      c.lineJoin = 'round';
      if (sp.under) sp.under.split(',').forEach(k => FX[k](c, sp));
      if (PAINT[sp.art]) PAINT[sp.art](c, sp);
      c.globalAlpha = 1;
      if (sp.fx) sp.fx.split(',').forEach(k => FX[k](c, sp));
    }
    // draws at the origin of c, L long. sil: one flat colour (the shape under the water, the locked book page)
    function draw(c, sp, L, sil) {
      if (!sil) {
        flat = false;
        c.save();
        c.scale(L, L);
        paint(c, sp);
        c.restore();
        return;
      }
      const m = c.getTransform();
      const k = Math.hypot(m.a, m.b) || 1;
      const W = Math.ceil(L * k * 1.8);
      const H = Math.ceil(L * k * 1.1);
      const mk = () => {
        const q = document.createElement('canvas');
        q.width = W;
        q.height = H;
        return q;
      };
      const o = mk();
      const g = o.getContext('2d');
      g.translate(W / 2, H / 2);
      g.scale(L * k, L * k);
      flat = true;
      paint(g, sp);
      flat = false;
      // stack it so see-through fins read as solid, then dye it
      const s = mk();
      const x = s.getContext('2d');
      for (let i = 0; i < 4; i++) x.drawImage(o, 0, 0);
      x.globalCompositeOperation = 'source-in';
      x.fillStyle = sil;
      x.fillRect(0, 0, W, H);
      c.drawImage(s, -W / 2 / k, -H / 2 / k, W / k, H / k);
    }
    return { draw, paint, has: sp => !!(sp.art && PAINT[sp.art]), fx: (c, sp, L) => {
      flat = false;
      c.save();
      c.scale(L, L);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      sp.fx.split(',').forEach(k => FX[k](c, sp));
      c.restore();
    } };
  };
})(typeof window !== 'undefined' ? window : globalThis);

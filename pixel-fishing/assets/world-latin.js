// Pixel Fishing map pack: the Seine in Paris (map 'paris', fish pa…) and the caldera of Santorini (map 'santorini', fish sa…).
// The contract is in worlds.js; the beasts use the toolkit of beasts.js, the scenes the painters of art.js (E.h).
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  const TAU = Math.PI * 2;

  // ---------------------------------------------------------------- colours: every scene colour goes through the light of the hour
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = a => `#${a.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;
  const mix = (a, b, t) => {
    const B = rgb(b);
    return toHex(rgb(a).map((v, i) => v + (B[i] - v) * t));
  };
  const mul = (h, f) => toHex(rgb(h).map(v => (f < 1 ? v * f : v + (255 - v) * (f - 1))));
  const AMB = {
    day: c => c,
    dawn: c => mix(mul(c, 0.92), '#e8a098', 0.2),
    dusk: c => mix(mul(c, 0.64), '#a8506a', 0.24),
    night: c => mix(mul(c, 0.36), '#1c2a5a', 0.36),
  };
  const poly = (c, col, ...p) => {
    c.fillStyle = col;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  };
  const table = (tab, t) => {
    let i = 1;
    while (i < tab.length - 1 && t > tab[i][0]) i++;
    const [a, va] = tab[i - 1];
    const [b, vb] = tab[i];
    return va + (vb - va) * Math.max(0, Math.min(1, (t - a) / (b - a)));
  };

  // ================================================================ Paris
  // the iron tower: four legs seen as two, arches, three platforms. base = its foot, h = its height
  const T_OUT = [[0, 0.192], [0.06, 0.165], [0.12, 0.137], [0.18, 0.112], [0.26, 0.084], [0.35, 0.061], [0.45, 0.044], [0.58, 0.031], [0.72, 0.021], [0.86, 0.013]];
  const T_IN = [[0, 0.112], [0.06, 0.095], [0.12, 0.078], [0.18, 0.062], [0.26, 0.04], [0.35, 0.02], [0.42, 0]];
  function tower(c, E, cx, base, h) {
    const { ph, h: K } = E;
    const a = AMB[ph];
    const lit = ph === 'night' || ph === 'dusk';
    const hot = ph === 'night';
    const X = (k, s = 1) => cx + k * h * s;
    const Y = t => base - t * h;
    const col = hot ? ['#e8a040', '#ffc860', '#a8621e'] : ph === 'dusk' ? ['#b0704a', '#f0b070', '#6a3c3a'] : [a('#9a7458'), a('#c8a07c'), a('#66483a')];
    if (lit) {
      c.globalAlpha = hot ? 0.75 : 0.4;
      c.drawImage(K.glow('#ffb84a', 128), X(-0.42), Y(0.72), h * 0.84, h * 0.84);
      c.drawImage(K.glow('#ffd88a', 128), X(-0.16), Y(1.02), h * 0.32, h * 0.6);
      c.globalAlpha = 1;
    }
    if (hot) {
      // the searchlight on the top
      [[-1, 0.03], [1, -0.05]].forEach(([d, r]) => {
        const L = h * 1.15;
        const g = c.createLinearGradient(cx, Y(0.95), cx + d * L, Y(0.95) - L * r);
        g.addColorStop(0, 'rgba(255,240,190,.42)');
        g.addColorStop(1, 'rgba(255,240,190,0)');
        poly(c, g, cx, Y(0.955), cx + d * L, Y(0.95) - L * (r + 0.045), cx + d * L, Y(0.95) - L * (r - 0.045), cx, Y(0.945));
      });
    }
    const shape = () => {
      c.beginPath();
      [-1, 1].forEach(s => {
        for (let i = 0; i <= 20; i++) c[i ? 'lineTo' : 'moveTo'](X(table(T_OUT, i / 20 * 0.42), s), Y(i / 20 * 0.42));
        for (let i = 20; i >= 0; i--) c.lineTo(X(table(T_IN, i / 20 * 0.42), s), Y(i / 20 * 0.42));
        c.closePath();
      });
      for (let i = 0; i <= 12; i++) c[i ? 'lineTo' : 'moveTo'](X(table(T_OUT, 0.41 + i / 12 * 0.46), -1), Y(0.41 + i / 12 * 0.46));
      for (let i = 12; i >= 0; i--) c.lineTo(X(table(T_OUT, 0.41 + i / 12 * 0.46)), Y(0.41 + i / 12 * 0.46));
      c.closePath();
    };
    shape();
    c.fillStyle = K.lin(c, Y(0.88), base, hot ? [[0, '#ffe6a0'], [0.5, '#e8962e'], [1, '#c8761e']] : [[0, mix(col[0], col[1], 0.3)], [1, col[0]]]);
    c.fill();
    c.save();
    shape();
    c.clip();
    // girders: crosses that shrink with the tower, a lit left edge, a dark right one
    [[col[2], 0.9, 0], [col[1], 0.55, 0.7]].forEach(([q, al, dx]) => {
      c.strokeStyle = q;
      c.globalAlpha = al;
      c.lineWidth = Math.max(0.5, h * 0.0042);
      c.beginPath();
      let t = 0;
      while (t < 0.86) {
        const d = 0.012 + table(T_OUT, t) * 0.21;
        const [o, i, o2, i2] = [table(T_OUT, t), t < 0.42 ? table(T_IN, t) : -table(T_OUT, t), table(T_OUT, t + d), t + d < 0.42 ? table(T_IN, t + d) : -table(T_OUT, t + d)];
        (t < 0.42 ? [-1, 1] : [1]).forEach(s => {
          c.moveTo(X(o, s) + dx, Y(t));
          c.lineTo(X(i2, s) + dx, Y(t + d));
          c.moveTo(X(i, s) + dx, Y(t));
          c.lineTo(X(o2, s) + dx, Y(t + d));
          c.moveTo(X(o, s) + dx, Y(t));
          c.lineTo(X(i, s) + dx, Y(t));
        });
        t += d;
      }
      c.stroke();
    });
    c.globalAlpha = 1;
    c.restore();
    // edges of the legs
    c.lineWidth = Math.max(0.7, h * 0.006);
    [-1, 1].forEach(s => {
      c.strokeStyle = s < 0 ? col[1] : col[2];
      c.beginPath();
      for (let i = 0; i <= 26; i++) c.lineTo(X(table(T_OUT, i / 26 * 0.86), s), Y(i / 26 * 0.86));
      c.stroke();
    });
    // the great arch between the legs
    c.strokeStyle = col[0];
    c.lineWidth = h * 0.016;
    c.beginPath();
    c.ellipse(cx, Y(0.045), h * 0.104, h * 0.108, 0, Math.PI * 1.02, Math.PI * 1.98);
    c.stroke();
    c.strokeStyle = col[1];
    c.lineWidth = Math.max(0.5, h * 0.004);
    c.beginPath();
    c.ellipse(cx, Y(0.045), h * 0.097, h * 0.1, 0, Math.PI * 1.02, Math.PI * 1.98);
    c.stroke();
    // platforms and the cabin
    [[0.172, 0.128, 0.026], [0.345, 0.075, 0.019], [0.85, 0.022, 0.018]].forEach(([t, w, d]) => {
      c.fillStyle = K.lin(c, Y(t + d), Y(t), [[0, col[1]], [0.4, col[0]], [1, col[2]]]);
      c.fillRect(X(-w), Y(t + d), w * 2 * h, d * h);
      c.fillStyle = col[2];
      c.fillRect(X(-w * 1.05), Y(t + d) - 0.6, w * 2.1 * h, 0.9);
    });
    poly(c, col[0], X(-0.016), Y(0.866), X(-0.011), Y(0.9), X(0.011), Y(0.9), X(0.016), Y(0.866));
    K.ell(c, cx, Y(0.902), h * 0.01, h * 0.012, col[1]);
    c.fillStyle = col[0];
    c.fillRect(cx - h * 0.003, Y(1), h * 0.006, h * 0.1);
    // stone feet
    [-1, 1].forEach(s => poly(c, a('#cbbda4'), X(0.202, s), base + 2, X(0.196, s), Y(0.02), X(0.108, s), Y(0.02), X(0.102, s), base + 2));
    if (lit) {
      const r = K.rng(1889);
      for (let i = 0; i < 46; i++) {
        const t = r() * 0.9;
        const o = table(T_OUT, t);
        const n = t < 0.42 ? table(T_IN, t) : 0;
        const x = X(n + (o - n) * r(), r() < 0.5 ? -1 : 1);
        if (hot) K.star4(c, x, Y(t), h * (0.007 + r() * 0.011), '#fffbe0');
        if (i % 2 || !hot) E.lights.push({ x, y: Y(t), col: '#fff0b0', ph: r() * TAU });
      }
      c.drawImage(K.glow('#fff6d0', 64), cx - h * 0.09, Y(0.99), h * 0.18, h * 0.14);
    }
  }

  // one Haussmann house: shop floor, tall windows, iron balconies, a slate mansard with dormers and chimney pots
  function haussmann(c, E, x, base, w, floors, s, r) {
    const { ph, h: K } = E;
    const a = AMB[ph];
    const dark = E.dark;
    const wall = ['#f0e4cc', '#e8d8ba', '#f4ead8', '#e4d2b8'][(r() * 4) | 0];
    const fh = 8.6 * s;
    const top = base - (floors * fh + 9 * s);
    c.fillStyle = K.lin(c, top, base, [[0, a(wall)], [1, a(mul(wall, 0.84))]]);
    c.fillRect(x, top, w, base - top);
    // shade on the far edge, joints between the houses
    c.fillStyle = 'rgba(60,40,50,.16)';
    c.fillRect(x + w - 2.4 * s, top, 2.4 * s, base - top);
    // mansard
    const rh = 12 * s;
    const slate = a('#66789a');
    c.fillStyle = K.lin(c, top - rh, top, [[0, mul(slate, 1.16)], [1, mul(slate, 0.82)]]);
    c.beginPath();
    c.moveTo(x - 0.8 * s, top + 0.4);
    c.quadraticCurveTo(x + 1.6 * s, top - rh * 0.6, x + 4 * s, top - rh);
    c.lineTo(x + w - 4 * s, top - rh);
    c.quadraticCurveTo(x + w - 1.6 * s, top - rh * 0.6, x + w + 0.8 * s, top + 0.4);
    c.fill();
    c.fillStyle = mul(slate, 1.35);
    c.fillRect(x + 3.4 * s, top - rh - 0.6 * s, w - 6.8 * s, 1.2 * s);
    // chimneys
    [[0.16, 1], [0.78, 1.25]].forEach(([k, m]) => {
      c.fillStyle = a('#d8bfa0');
      c.fillRect(x + w * k, top - rh - 6 * s * m, 5.4 * s, 6.4 * s * m);
      c.fillStyle = a('#c8623a');
      for (let i = 0; i < 3; i++) c.fillRect(x + w * k + (0.4 + i * 1.8) * s, top - rh - (6 * m + 2.6) * s, 1.2 * s, 2.8 * s);
    });
    // windows
    const n = Math.max(3, Math.round(w / (8.4 * s)));
    const gap = w / n;
    const pane = (px, py, pw, phh, on, round) => {
      if (on) {
        c.globalAlpha = 0.5;
        c.drawImage(K.glow('#ffc060', 32), px - pw * 1.4, py - phh * 0.7, pw * 3.8, phh * 2.4);
        c.globalAlpha = 1;
      }
      c.fillStyle = on ? (r() < 0.3 ? '#fff0b8' : '#ffcf74') : a('#5a6c88');
      if (round) {
        c.beginPath();
        c.moveTo(px, py + phh);
        c.lineTo(px, py + pw / 2);
        c.arc(px + pw / 2, py + pw / 2, pw / 2, Math.PI, 0);
        c.lineTo(px + pw, py + phh);
        c.fill();
      } else c.fillRect(px, py, pw, phh);
      if (!on) {
        c.fillStyle = 'rgba(255,255,255,.22)';
        c.fillRect(px, py, pw * 0.4, phh);
      }
    };
    for (let i = 0; i < n; i++) {
      const px = x + gap * (i + 0.5);
      // dormer
      if (i % 2 === (n > 4 ? 0 : 1) || n < 4) {
        c.fillStyle = a('#e8dcc4');
        K.rr(c, px - 2.5 * s, top - 8.4 * s, 5 * s, 8 * s, 2.2 * s);
        c.fill();
        pane(px - 1.4 * s, top - 6.8 * s, 2.8 * s, 5.4 * s, dark && r() < 0.5, true);
      }
      for (let f = 0; f < floors; f++) {
        const py = top + 2 * s + f * fh;
        c.fillStyle = a(mul(wall, 1.25));
        c.fillRect(px - 2.5 * s, py - 0.9 * s, 5 * s, 0.9 * s);
        pane(px - 1.8 * s, py, 3.6 * s, 6 * s, dark && r() < (ph === 'night' ? 0.55 : 0.32));
      }
    }
    // cornices and running balconies
    c.fillStyle = a(mul(wall, 1.3));
    c.fillRect(x - 0.6 * s, top - 0.6 * s, w + 1.2 * s, 1.5 * s);
    c.fillRect(x, base - 9.4 * s, w, 1.1 * s);
    c.fillStyle = a('#2c3240');
    [0, floors - 1].forEach(f => {
      const y = top + 6 * s + f * fh;
      c.globalAlpha = 0.8;
      c.fillRect(x + 1.2 * s, y, w - 2.4 * s, 0.6 * s);
      for (let px = x + 1.4 * s; px < x + w - 1.4 * s; px += 1.5 * s) c.fillRect(px, y, 0.45 * s, 2.3 * s);
      c.globalAlpha = 1;
    });
    // the shop on the ground floor and its awning
    c.fillStyle = a(['#2f5a4a', '#7a2f3a', '#2f4a78', '#5a4030'][(r() * 4) | 0]);
    c.fillRect(x + 1.6 * s, base - 8 * s, w - 3.2 * s, 8 * s);
    for (let i = 0; i < n; i++) pane(x + gap * (i + 0.5) - 2.6 * s, base - 5.6 * s, 5.2 * s, 5.2 * s, dark);
    const aw = a(['#d8404a', '#f0ece0', '#3a7a5a', '#e8a83a'][(r() * 4) | 0]);
    poly(c, aw, x + 2 * s, base - 8.4 * s, x + w - 2 * s, base - 8.4 * s, x + w - 0.8 * s, base - 5.4 * s, x + 0.8 * s, base - 5.4 * s);
    c.fillStyle = 'rgba(255,255,255,.35)';
    for (let px = x + 3 * s; px < x + w - 4 * s; px += 4.4 * s) c.fillRect(px, base - 8.4 * s, 1.8 * s, 3 * s);
  }

  // round, clipped plane trees of the quays
  function planeTree(c, E, x, base, r, rnd) {
    const { h: K, ph } = E;
    const a = AMB[ph];
    const leaf = E.w.wx === 'snow' ? '#dfe9f4' : E.w.wx === 'petals' ? '#f4a8c4' : '#6aa04c';
    c.strokeStyle = a('#6a5444');
    c.lineWidth = r * 0.2;
    c.beginPath();
    c.moveTo(x, base);
    c.lineTo(x, base - r * 1.3);
    c.stroke();
    [[0, -1.7, 1, 0.62], [-0.55, -1.45, 0.72, 0.68], [0.55, -1.45, 0.72, 0.6], [-0.1, -2.15, 0.78, 0.8], [0.32, -2.0, 0.55, 0.95], [-0.42, -1.95, 0.5, 1.1]].forEach(([dx, dy, q, f]) =>
      K.ell(c, x + dx * r, base + dy * r, r * q, r * q * 0.86, a(mul(leaf, f))));
    for (let i = 0; i < 9; i++) K.ell(c, x + (rnd() - 0.6) * r * 1.5, base - r * (1.4 + rnd() * 1.2), r * 0.16, r * 0.12, a(mul(leaf, 1.22)));
  }
  function streetLamp(c, E, x, base, s) {
    const { h: K } = E;
    c.strokeStyle = AMB[E.ph]('#2c3a3a');
    c.lineWidth = 1.1 * s;
    c.beginPath();
    c.moveTo(x, base);
    c.lineTo(x, base - 13 * s);
    c.moveTo(x - 3.4 * s, base - 11.4 * s);
    c.quadraticCurveTo(x, base - 9.4 * s, x + 3.4 * s, base - 11.4 * s);
    c.stroke();
    [[-3.4, -13], [3.4, -13], [0, -15.6]].forEach(([dx, dy]) => {
      if (E.ph !== 'day') c.drawImage(K.glow('#ffd88a', 32), x + (dx - 6) * s, base + (dy - 6) * s, 12 * s, 12 * s);
      K.ell(c, x + dx * s, base + dy * s, 1.5 * s, 1.8 * s, E.ph === 'day' ? '#fff8e4' : '#fff2c0');
    });
  }
  // a stone bridge on low arches; you see through them
  function stoneBridge(c, E, x0, x1, base, s) {
    const { h: K, ph } = E;
    const a = AMB[ph];
    const n = Math.max(2, Math.round((x1 - x0) / (58 * s)));
    const sp = (x1 - x0) / n;
    const deck = x => base - (24 + 5 * Math.sin(((x - x0) / (x1 - x0)) * Math.PI)) * s;
    const body = () => {
      c.beginPath();
      for (let i = 0; i <= 30; i++) c.lineTo(x0 + ((x1 - x0) * i) / 30, deck(x0 + ((x1 - x0) * i) / 30));
      c.lineTo(x1, base + 8);
      c.lineTo(x0, base + 8);
      c.closePath();
      for (let i = 0; i < n; i++) {
        const m = x0 + sp * (i + 0.5);
        const rx = sp / 2 - 4.6 * s;
        c.moveTo(m - rx, base + 9);
        c.lineTo(m - rx, base - 1 * s);
        c.ellipse(m, base - 1 * s, rx, 17.5 * s, 0, Math.PI, 0);
        c.lineTo(m + rx, base + 9);
        c.closePath();
      }
    };
    // the shaded vaults behind the front face
    c.fillStyle = a('#8a7a6c');
    for (let i = 0; i < n; i++) {
      const m = x0 + sp * (i + 0.5);
      const rx = sp / 2 - 4.6 * s;
      c.beginPath();
      c.moveTo(m - rx - 1, base + 9);
      c.lineTo(m - rx - 1, base - 1 * s);
      c.ellipse(m, base - 1 * s, rx + 1, 18.5 * s, 0, Math.PI, 0);
      c.lineTo(m + rx + 1, base + 9);
      c.lineTo(m + rx - 4 * s, base + 9);
      c.lineTo(m + rx - 4 * s, base - 1 * s);
      c.ellipse(m - 2.4 * s, base - 0.5 * s, rx - 1.6 * s, 14.5 * s, 0, 0, Math.PI, true);
      c.lineTo(m - rx - 0.6 * s, base + 9);
      c.fill();
    }
    body();
    c.fillStyle = K.lin(c, base - 30 * s, base + 8, [[0, a('#f0e2c6')], [0.6, a('#d2c0a2')], [1, a('#8e8070')]]);
    c.fill('evenodd');
    c.save();
    body();
    c.clip('evenodd');
    c.strokeStyle = 'rgba(80,60,50,.2)';
    c.lineWidth = 0.7;
    for (let y = base - 20 * s; y < base + 8; y += 3.6 * s) {
      c.beginPath();
      c.moveTo(x0, y);
      c.lineTo(x1, y);
      c.stroke();
    }
    c.restore();
    for (let i = 0; i < n; i++) {
      const m = x0 + sp * (i + 0.5);
      const rx = sp / 2 - 4.6 * s;
      c.strokeStyle = a('#fff4dc');
      c.lineWidth = 1.7 * s;
      c.beginPath();
      c.ellipse(m, base - 1 * s, rx + 0.6 * s, 18 * s, 0, Math.PI, 0);
      c.stroke();
      K.rr(c, m - 2.2 * s, base - 22 * s, 4.4 * s, 5.4 * s, 1.4 * s);
      c.fillStyle = a('#d8b458');
      c.fill();
    }
    // pointed piers
    for (let i = 0; i <= n; i++) {
      const m = x0 + sp * i;
      c.fillStyle = a('#b8a68c');
      K.rr(c, m - 4 * s, base - 9 * s, 8 * s, 9 * s + 8, 3 * s);
      c.fill();
      c.fillStyle = a('#e8d8ba');
      c.fillRect(m - 4.6 * s, base - 9.6 * s, 9.2 * s, 1.8 * s);
      K.ell(c, m, base - 15.5 * s, 3.2 * s, 3.2 * s, a('#e8dcc4'), a('#b09a78'), 0.8 * s);
    }
    // cornice, balustrade, lamps
    c.lineWidth = 2 * s;
    c.strokeStyle = a('#fff2da');
    c.beginPath();
    for (let i = 0; i <= 30; i++) c.lineTo(x0 + ((x1 - x0) * i) / 30, deck(x0 + ((x1 - x0) * i) / 30));
    c.stroke();
    c.lineWidth = 1 * s;
    c.beginPath();
    for (let i = 0; i <= 30; i++) c.lineTo(x0 + ((x1 - x0) * i) / 30, deck(x0 + ((x1 - x0) * i) / 30) - 4.4 * s);
    for (let x = x0 + 1; x < x1; x += 2.6 * s) {
      c.moveTo(x, deck(x));
      c.lineTo(x, deck(x) - 4.4 * s);
    }
    c.stroke();
    for (let i = 0; i <= n; i++) streetLamp(c, E, x0 + sp * i, deck(x0 + sp * i) - 1, s * 0.95);
  }
  // the old cathedral at the tip of its island: two square towers, the rose window, buttresses, a spire
  function cathedral(c, E, x, base, s) {
    const { h: K, ph } = E;
    const a = AMB[ph];
    const hi = a('#efe2c8');
    const lo = a('#b8a890');
    const sh = a('#6a5e60');
    const box = (dx, y0, w, h, k = 1) => {
      c.fillStyle = K.lin(c, base - (y0 + h) * s, base - y0 * s, [[0, mul(hi, k)], [1, mul(lo, k)]]);
      c.fillRect(x + dx * s, base - (y0 + h) * s, w * s, h * s);
    };
    // nave, roof, flying buttresses
    box(14, 0, 46, 25, 0.88);
    poly(c, a('#6e84a0'), x + 14 * s, base - 25 * s, x + 16 * s, base - 37 * s, x + 57 * s, base - 37 * s, x + 61 * s, base - 25 * s);
    c.strokeStyle = lo;
    c.lineWidth = 1.5 * s;
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.moveTo(x + (21 + i * 9) * s, base - 24 * s);
      c.quadraticCurveTo(x + (24 + i * 9) * s, base - 15 * s, x + (25 + i * 9) * s, base - 1);
      c.stroke();
      c.fillStyle = E.dark ? '#ffc86a' : sh;
      K.rr(c, x + (17.4 + i * 9) * s, base - 21 * s, 2.6 * s, 9 * s, 1.3 * s);
      c.fill();
    }
    poly(c, a('#54687e'), x + 34 * s, base - 36 * s, x + 36.5 * s, base - 66 * s, x + 39 * s, base - 36 * s);
    // west front
    box(-16, 0, 32, 34);
    box(-16.6, 0, 11.6, 56);
    box(5, 0, 11.6, 56, 0.93);
    c.fillStyle = hi;
    [20, 34, 55.4].forEach(y => {
      if (y < 40) c.fillRect(x - 17 * s, base - (y + 1.4) * s, 34 * s, 1.6 * s);
      else [-17.2, 4.4].forEach(d => c.fillRect(x + d * s, base - (y + 1.6) * s, 12.8 * s, 1.8 * s));
    });
    [-16.6, -9, 5, 12.6].forEach(d => poly(c, hi, x + d * s, base - 56.5 * s, x + (d + 2) * s, base - 61 * s, x + (d + 4) * s, base - 56.5 * s));
    c.fillStyle = E.dark ? '#ffb858' : sh;
    [-14.4, -10.4, 7.2, 11.2].forEach(d => {
      K.rr(c, x + d * s, base - 53 * s, 2.9 * s, 16 * s, 1.4 * s);
      c.fill();
    });
    c.fillStyle = sh;
    [[-14, 5.6], [-3.4, 6.8], [8, 5.6]].forEach(([d, w]) => {
      c.beginPath();
      c.moveTo(x + d * s, base);
      c.lineTo(x + d * s, base - 8 * s);
      c.quadraticCurveTo(x + (d + w * 0.1) * s, base - 13 * s, x + (d + w / 2) * s, base - 15 * s);
      c.quadraticCurveTo(x + (d + w * 0.9) * s, base - 13 * s, x + (d + w) * s, base - 8 * s);
      c.lineTo(x + (d + w) * s, base);
      c.fill();
    });
    if (E.dark) c.drawImage(K.glow('#8ab8ff', 64), x - 14 * s, base - 42 * s, 28 * s, 28 * s);
    K.ell(c, x, base - 28 * s, 5.2 * s, 5.2 * s, a('#5a4c58'), hi, 1.2 * s);
    for (let i = 0; i < 10; i++) {
      const q = (i / 10) * TAU;
      K.ell(c, x + Math.cos(q) * 3.2 * s, base - 28 * s + Math.sin(q) * 3.2 * s, 1.15 * s, 1.15 * s, E.dark ? ['#ff6a8a', '#6ab8ff', '#ffd86a'][i % 3] : a(['#c04a6a', '#4a7ac0', '#d8a83a'][i % 3]));
    }
    K.ell(c, x, base - 28 * s, 1.3 * s, 1.3 * s, '#ffe6a0');
  }

  const layoutP = E => {
    const s = Math.min(1.15, E.HZ / 214);
    const th = Math.min(E.HZ * 0.87, E.W * 0.5);
    const tx = E.W * (E.W < 480 ? 0.43 : 0.44);
    const b0 = Math.max(tx + th * 0.27, E.W * 0.6 - 20);
    return { s, th, tx, b0, b1: b0 + Math.min(E.W * 0.27, 250 * s) };
  };
  function parisFar(c, E) {
    const { W: w, HZ, ph, h: K } = E;
    const s = Math.min(1.15, HZ / 214);
    const r = K.rng(1789);
    const hz = { night: ['#2c3a6c', '#22305c'], dawn: ['#c89ab0', '#a07c9c'], day: ['#a8c0dc', '#8ea8c8'], dusk: ['#9a5a80', '#6a4470'] }[ph];
    // the hill of Montmartre and its white domes
    const hx = w * 0.655;
    c.fillStyle = hz[0];
    c.beginPath();
    c.moveTo(hx - 130 * s, HZ + 2);
    c.bezierCurveTo(hx - 60 * s, HZ - 14 * s, hx - 46 * s, HZ - 50 * s, hx, HZ - 50 * s);
    c.bezierCurveTo(hx + 46 * s, HZ - 50 * s, hx + 66 * s, HZ - 14 * s, hx + 140 * s, HZ + 2);
    c.fill();
    const wt = { night: '#7a8cc0', dawn: '#f4d4d4', day: '#f0f6ff', dusk: '#e0a0b0' }[ph];
    const dome = (dx, y, r0, k) => {
      c.fillStyle = K.lin(c, HZ - (y + r0 * 2.6) * s, HZ - y * s, [[0, wt], [1, mul(wt, 0.84)]]);
      c.beginPath();
      c.moveTo(hx + (dx - r0) * s, HZ - y * s);
      c.lineTo(hx + (dx - r0) * s, HZ - (y + r0 * 0.9) * s);
      c.bezierCurveTo(hx + (dx - r0) * s, HZ - (y + r0 * 2.1) * s, hx + (dx - r0 * 0.4) * s, HZ - (y + r0 * 2.3) * s, hx + dx * s, HZ - (y + r0 * k) * s);
      c.bezierCurveTo(hx + (dx + r0 * 0.4) * s, HZ - (y + r0 * 2.3) * s, hx + (dx + r0) * s, HZ - (y + r0 * 2.1) * s, hx + (dx + r0) * s, HZ - (y + r0 * 0.9) * s);
      c.lineTo(hx + (dx + r0) * s, HZ - y * s);
      c.fill();
    };
    c.fillStyle = mul(wt, 0.86);
    c.fillRect(hx - 17 * s, HZ - 58 * s, 34 * s, 12 * s);
    dome(0, 56, 7, 3);
    dome(-12, 56, 3.4, 3);
    dome(12, 56, 3.4, 3);
    // roofs behind roofs
    [[1, 26, hz[0]], [0.7, 17, hz[1]]].forEach(([k, hh, col], row) => {
      c.fillStyle = col;
      for (let x = -10; x < w + 20; ) {
        const bw = (18 + r() * 22) * s;
        const bh = (hh + r() * 9) * s;
        poly(c, col, x, HZ + 3, x, HZ - bh, x + 3 * s, HZ - bh - 6 * s, x + bw - 3 * s, HZ - bh - 6 * s, x + bw, HZ - bh, x + bw, HZ + 3);
        c.fillRect(x + bw * 0.25, HZ - bh - 10 * s, 3 * s, 6 * s);
        if (E.dark) {
          for (let i = 0; i < 4; i++) if (r() < (row ? 0.6 : 0.4)) {
            c.fillStyle = 'rgba(255,206,120,.75)';
            c.fillRect(x + (0.15 + i * 0.2) * bw, HZ - bh + (2 + r() * 10) * s, 1.8 * s, 2.4 * s);
          }
          c.fillStyle = col;
        }
        x += bw;
      }
    });
  }
  function parisNear(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const a = AMB[ph];
    const { s, th, tx, b0, b1 } = layoutP(E);
    const r = K.rng(75001);
    const q = HZ - 7 * s; // the top of the quay
    const quay = (x0, x1) => {
      c.fillStyle = K.lin(c, q, HZ + 9, [[0, a('#e6d8bc')], [0.3, a('#c4b296')], [1, a('#7c6e60')]]);
      c.fillRect(x0, q, x1 - x0, HZ + 10 - q);
      c.fillStyle = a('#fff2d8');
      c.fillRect(x0, q - 0.8 * s, x1 - x0, 1.8 * s);
      c.strokeStyle = 'rgba(70,50,50,.24)';
      c.lineWidth = 0.7;
      c.beginPath();
      [3.6, 7.4, 11].forEach((dy, k) => {
        c.moveTo(x0, q + dy * s);
        c.lineTo(x1, q + dy * s);
        for (let x = x0 + (k % 2 ? 6 : 1) * s; x < x1; x += 11 * s) {
          c.moveTo(x, q + dy * s);
          c.lineTo(x, q + (dy - 3.6) * s);
        }
      });
      c.stroke();
    };
    // left bank: houses, lower towards the tower
    let x = -12 * s;
    const lim = tx - th * 0.34;
    while (x < lim) {
      const bw = Math.min((34 + r() * 16) * s, Math.max(24 * s, lim + 14 * s - x));
      haussmann(c, E, x, q, bw, x > lim - 60 * s ? 3 : 4 + (r() < 0.4 ? 1 : 0), s, r);
      x += bw;
    }
    // the park at the tower's feet, seen between the legs
    for (let i = 0; i < 9; i++) K.ell(c, tx + (i - 4) * th * 0.075, q - 3 * s, th * 0.055, 6 * s, a(mul(E.w.wx === 'snow' ? '#dfe9f4' : '#5a9048', 0.8 + (i % 3) * 0.14)));
    tower(c, E, tx, q, th);
    // the right bank beyond the bridge
    const cx = Math.max(b1 + 22 * s, w * 0.86);
    if (w > cx + 66 * s) {
      let hx = cx + 64 * s;
      while (hx < w + 10) {
        const bw = (34 + r() * 14) * s;
        haussmann(c, E, hx, q, bw, 3 + ((r() * 2) | 0), s, r);
        hx += bw;
      }
    }
    cathedral(c, E, cx, q, s * 0.98);
    quay(-4, b0 + 4 * s);
    quay(b1 - 4 * s, w + 4);
    // plane trees and lamps along the walk
    const free = X => Math.abs(X - tx) > th * 0.2;
    for (let X = lim - 14 * s; X < b0; X += 15 * s) if (free(X)) planeTree(c, E, X, q + 1, (6.6 + r() * 1.8) * s, r);
    for (let X = 16 * s; X < lim - 26 * s; X += 46 * s) planeTree(c, E, X, q + 1, (5.6 + r() * 1.4) * s, r);
    for (let X = 40 * s; X < b0; X += 46 * s) if (free(X)) streetLamp(c, E, X, q, s * 0.9);
    [-30, 26, 38, 50].forEach(d => cx + d * s > b1 + 4 * s && planeTree(c, E, cx + d * s, q + 1, (5.6 + r() * 1.6) * s, r));
    stoneBridge(c, E, b0, b1, HZ, s);
    // steps down to the water
    for (let i = 0; i < 4; i++) {
      c.fillStyle = a(mul('#d8c8ac', 1 - i * 0.08));
      c.fillRect(tx - th * 0.3 - i * 3 * s, q + (1 + i * 3) * s, 14 * s, 3 * s);
    }
  }
  // the glass-roofed river boat
  function riverBoat(c, E, x, y, s) {
    const { h: K, ph } = E;
    const a = AMB[ph];
    K.ell(c, x, y + 5 * s, 56 * s, 4.4 * s, 'rgba(8,20,40,.28)');
    c.fillStyle = K.lin(c, y - 8 * s, y + 5 * s, [[0, a('#ffffff')], [0.45, a('#e4e8f0')], [0.55, a('#c8443e')], [1, a('#7a2430')]]);
    c.beginPath();
    c.moveTo(x - 56 * s, y - 8 * s);
    c.quadraticCurveTo(x - 50 * s, y + 5 * s, x - 38 * s, y + 5 * s);
    c.lineTo(x + 46 * s, y + 5 * s);
    c.quadraticCurveTo(x + 52 * s, y + 2 * s, x + 53 * s, y - 7 * s);
    c.closePath();
    c.fill();
    // cabin of glass
    const on = E.dark;
    if (on) c.drawImage(K.glow('#ffcf7a', 64), x - 54 * s, y - 32 * s, 108 * s, 44 * s);
    c.beginPath();
    c.moveTo(x - 42 * s, y - 7.5 * s);
    c.quadraticCurveTo(x - 40 * s, y - 19 * s, x - 28 * s, y - 19 * s);
    c.lineTo(x + 34 * s, y - 19 * s);
    c.quadraticCurveTo(x + 43 * s, y - 18 * s, x + 44 * s, y - 7.5 * s);
    c.closePath();
    c.fillStyle = on ? K.lin(c, y - 19 * s, y - 7 * s, [[0, '#ffe9a8'], [1, '#ffb85a']]) : K.lin(c, y - 19 * s, y - 7 * s, [[0, a('#d8f0ff')], [1, a('#7ab0d0')]]);
    c.fill();
    // heads of the people inside
    for (let i = 0; i < 9; i++) K.ell(c, x + (-30 + i * 8) * s, y - 10.4 * s, 1.9 * s, 2.2 * s, on ? '#8a4a3a' : a(['#7a5a4a', '#c89a6a', '#4a4a5a'][i % 3]));
    c.strokeStyle = a('#f8fbff');
    c.lineWidth = 1.2 * s;
    c.stroke();
    c.beginPath();
    for (let i = 0; i < 9; i++) {
      c.moveTo(x + (-34 + i * 8.6) * s, y - 18.6 * s);
      c.lineTo(x + (-34 + i * 8.6) * s, y - 7.6 * s);
    }
    c.lineWidth = 0.8 * s;
    c.stroke();
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.fillRect(x - 28 * s, y - 17.8 * s, 62 * s, 1.8 * s);
    // the bow rail and a lamp
    c.beginPath();
    c.moveTo(x - 55 * s, y - 8 * s);
    c.lineTo(x - 54 * s, y - 13 * s);
    c.lineTo(x - 43 * s, y - 12 * s);
    c.stroke();
    if (ph !== 'day') c.drawImage(K.glow('#fff0b0', 32), x - 64 * s, y - 24 * s, 20 * s, 20 * s);
    K.ell(c, x - 54 * s, y - 14 * s, 1.6 * s, 1.6 * s, '#fff2b0');
    c.fillStyle = 'rgba(255,255,255,.4)';
    c.fillRect(x + 40 * s, y + 5.4 * s, 34 * s, 0.9 * s);
  }
  function swan(c, E, x, y, s, d = 1) {
    const { h: K, ph } = E;
    const a = AMB[ph];
    const wh = WHITE[ph][0];
    c.save();
    c.translate(x, y);
    c.scale(s * d, s);
    K.ell(c, 0, 3, 11, 1.8, 'rgba(10,30,50,.25)');
    c.fillStyle = K.lin(c, -8, 3, [[0, wh], [1, WHITE[ph][1]]]);
    c.beginPath();
    c.moveTo(-9, -1);
    c.quadraticCurveTo(-7, 4, 2, 3);
    c.quadraticCurveTo(10, 3, 13, -6);
    c.quadraticCurveTo(8, -4, 5, -7);
    c.quadraticCurveTo(-2, -8, -9, -1);
    c.fill();
    c.strokeStyle = wh;
    c.lineCap = 'round';
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(-7.4, -1);
    c.bezierCurveTo(-13, -6, -4, -10, -8, -14);
    c.stroke();
    K.ell(c, -8.8, -14.4, 2.4, 1.9, wh);
    poly(c, a('#f08a2a'), -10.6, -15, -14, -13.2, -10.4, -13);
    K.ell(c, -9.6, -14.8, 0.5, 0.5, '#1a1a2a');
    c.restore();
  }
  function parisFront(c, E) {
    const { W: w, HZ, h: K, ph } = E;
    const { tx, th } = layoutP(E);
    if (E.dark) {
      // the tower's gold broken on the river
      const r = K.rng(324);
      for (let i = 0; i < 40; i++) {
        const y = HZ + 12 + i * i * 0.075 + i * 1.2;
        const wd = th * (0.32 - i * 0.0055) * (0.35 + r() * 0.75);
        c.globalAlpha = (ph === 'night' ? 0.42 : 0.22) * (1 - i / 42);
        K.ell(c, tx + (r() - 0.5) * th * 0.14, y, wd / 2, 0.9 + i * 0.02, '#ffc25a');
      }
      c.globalAlpha = 1;
    }
    riverBoat(c, E, E.spot(0.24, 0.24), HZ + 38, 0.82);
    K.rowBoat(c, w * 0.7, HZ + 96, 1.05, ph);
    swan(c, E, w * 0.55, HZ + 58, 0.8);
    swan(c, E, w * 0.55 + 27, HZ + 63, 0.7);
    if (w >= 1000) riverBoat(c, E, w * 0.82, HZ + 54, 0.95);
    if (w >= 1400) K.rowBoat(c, w * 0.4, HZ + 80, 0.95, ph);
  }

  // ================================================================ Santorini
  // the caldera wall: u 0..1 along the cliff -> its height as a share of the whole
  const C_TOP = [[0, 0.98], [0.08, 1], [0.2, 0.93], [0.34, 0.95], [0.46, 0.8], [0.58, 0.7], [0.68, 0.6], [0.8, 0.57], [0.86, 0.5], [0.92, 0.27], [0.97, 0.12], [1, 0]];
  const smooth = (tab, t) => (table(tab, t - 0.02) + table(tab, t) + table(tab, t + 0.02)) / 3;
  const layoutS = E => {
    const s = Math.min(1.2, E.HZ / 214);
    return { s, cw: Math.min(E.W * 0.68, E.HZ * 2.35), ch: E.HZ * 0.6 };
  };
  const WHITE = { night: ['#93a6da', '#5a6cac', '#48589a'], dawn: ['#fff0ea', '#e6bcc4', '#cf9fb2'], day: ['#ffffff', '#d2e0f2', '#b8cce6'], dusk: ['#ffd8b8', '#cf8c94', '#a86a86'] };
  const BLUE = { night: ['#4a72e0', '#1c3494'], dawn: ['#6a9af0', '#3a5cc0'], day: ['#4aa0ff', '#1656c8'], dusk: ['#7a86e8', '#3a3a9a'] };
  // a whitewashed cube: front, shaded side, maybe a vaulted roof, a blue door, lit windows
  function cube(c, E, x, y, w, h, r, plain) {
    const { h: K, ph } = E;
    let p = WHITE[ph];
    const z = r();
    if (!plain && z < 0.16) p = p.map(v => mix(v, z < 0.08 ? '#f0a878' : '#f4c878', 0.42));
    const side = w * 0.24;
    const vault = !plain && r() < 0.3;
    c.fillStyle = K.lin(c, y - h, y, [[0, p[0]], [1, mix(p[0], p[1], 0.65)]]);
    if (vault) {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x, y - h * 0.72);
      c.quadraticCurveTo(x + (w - side) / 2, y - h * 1.34, x + w - side, y - h * 0.72);
      c.lineTo(x + w - side, y);
      c.fill();
      c.fillStyle = p[2];
      c.beginPath();
      c.moveTo(x + w - side, y);
      c.lineTo(x + w - side, y - h * 0.72);
      c.quadraticCurveTo(x + (w - side) / 2 + side * 0.4, y - h * 1.2, x + (w - side) / 2, y - h * 1.03);
      c.quadraticCurveTo(x + w * 0.84, y - h * 1.1, x + w, y - h * 0.74);
      c.lineTo(x + w, y);
      c.fill();
    } else {
      c.fillRect(x, y - h, w - side, h);
      c.fillStyle = p[2];
      c.fillRect(x + w - side, y - h, side, h);
      c.fillStyle = mul(p[0], 1.4);
      c.fillRect(x - 0.5, y - h - 0.9, w + 1, 1.5);
    }
    const fw = w - side;
    const n = fw > 13 ? 2 : 1;
    const on = E.dark;
    for (let i = 0; i < n; i++) {
      const px = x + (fw * (i + 0.5)) / n;
      const door = i === 0 && r() < 0.6;
      const ww = Math.min(3.4, fw * 0.24);
      const hh = door ? h * 0.52 : h * 0.28;
      const py = door ? y - hh : y - h * 0.66;
      const lit = on && r() < 0.62;
      if (lit) {
        c.globalAlpha = 0.6;
        c.drawImage(K.glow('#ffb85a', 32), px - ww * 2.2, py - hh * 0.9, ww * 4.4, hh * 2.8);
        c.globalAlpha = 1;
      }
      c.fillStyle = lit ? '#ffdc8a' : door ? BLUE[ph][r() < 0.75 ? 1 : 0] : AMB[ph]('#4a6a9a');
      c.beginPath();
      c.moveTo(px - ww / 2, py + hh);
      c.lineTo(px - ww / 2, py + ww * 0.4);
      c.quadraticCurveTo(px, py - ww * 0.35, px + ww / 2, py + ww * 0.4);
      c.lineTo(px + ww / 2, py + hh);
      c.fill();
    }
  }
  // the blue-domed chapel
  function chapel(c, E, x, y, s) {
    const { h: K, ph } = E;
    const p = WHITE[ph];
    const b = BLUE[ph];
    const box = (dx, w, h, y0 = 0) => {
      c.fillStyle = K.lin(c, y - (y0 + h) * s, y - y0 * s, [[0, p[0]], [1, mix(p[0], p[1], 0.7)]]);
      c.fillRect(x + dx * s, y - (y0 + h) * s, w * s, h * s);
    };
    if (E.dark) {
      c.globalAlpha = 0.65;
      c.drawImage(K.glow('#ffc878', 64), x - 30 * s, y - 38 * s, 60 * s, 50 * s);
      c.globalAlpha = 1;
    }
    box(-15, 30, 13);
    c.fillStyle = p[2];
    c.fillRect(x + 9 * s, y - 13 * s, 6 * s, 13 * s);
    // drum with little windows
    box(-10, 20, 7, 13);
    c.fillStyle = 'rgba(40,60,130,.22)';
    c.fillRect(x + 4 * s, y - 20 * s, 6 * s, 7 * s);
    c.fillStyle = mul(p[0], 1.5);
    c.fillRect(x - 11 * s, y - 21 * s, 22 * s, 1.8 * s);
    c.fillRect(x - 15.6 * s, y - 14 * s, 31.2 * s, 1.6 * s);
    c.fillStyle = E.dark ? '#ffdc8a' : b[1];
    for (let i = -2; i <= 2; i++) {
      K.rr(c, x + (i * 3.8 - 0.9) * s, y - 19 * s, 1.8 * s, 4.4 * s, 0.9 * s);
      c.fill();
    }
    // dome
    const g = c.createRadialGradient(x - 4 * s, y - 28 * s, 1, x, y - 21 * s, 13 * s);
    g.addColorStop(0, mul(b[0], 1.5));
    g.addColorStop(0.35, b[0]);
    g.addColorStop(1, b[1]);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - 10.4 * s, y - 20.6 * s);
    c.bezierCurveTo(x - 11 * s, y - 34 * s, x + 11 * s, y - 34 * s, x + 10.4 * s, y - 20.6 * s);
    c.fill();
    c.strokeStyle = 'rgba(255,255,255,.2)';
    c.lineWidth = 0.7 * s;
    [-5, 0, 5].forEach(d => {
      c.beginPath();
      c.moveTo(x + d * 1.4 * s, y - 21 * s);
      c.quadraticCurveTo(x + d * 1.25 * s, y - 28 * s, x, y - 30.6 * s);
      c.stroke();
    });
    // lantern on the top
    c.fillStyle = p[0];
    c.fillRect(x - 1.8 * s, y - 34 * s, 3.6 * s, 3.8 * s);
    K.ell(c, x, y - 34.4 * s, 2.2 * s, 1.5 * s, b[0]);
    c.fillRect(x - 0.4 * s, y - 38.5 * s, 0.8 * s, 3.4 * s);
    // door
    c.fillStyle = E.dark ? '#ffd27a' : b[1];
    c.beginPath();
    c.moveTo(x - 6 * s, y);
    c.lineTo(x - 6 * s, y - 6 * s);
    c.arc(x - 3.4 * s, y - 6 * s, 2.6 * s, Math.PI, 0);
    c.lineTo(x - 0.8 * s, y);
    c.fill();
  }
  // a bell wall: three arches with bells
  function belfry(c, E, x, y, s) {
    const { h: K, ph } = E;
    const p = WHITE[ph];
    c.beginPath();
    c.moveTo(x - 9 * s, y);
    c.lineTo(x - 9 * s, y - 17 * s);
    c.lineTo(x - 5 * s, y - 17 * s);
    c.lineTo(x - 5 * s, y - 23 * s);
    c.quadraticCurveTo(x, y - 30 * s, x + 5 * s, y - 23 * s);
    c.lineTo(x + 5 * s, y - 17 * s);
    c.lineTo(x + 9 * s, y - 17 * s);
    c.lineTo(x + 9 * s, y);
    c.closePath();
    [[-4, 15], [4, 15], [0, 23.4]].forEach(([dx, h]) => {
      c.moveTo(x + (dx - 2.3) * s, y - (h - 7) * s);
      c.lineTo(x + (dx - 2.3) * s, y - (h - 2) * s);
      c.arc(x + dx * s, y - (h - 2) * s, 2.3 * s, Math.PI, 0);
      c.lineTo(x + (dx + 2.3) * s, y - (h - 7) * s);
      c.closePath();
    });
    c.fillStyle = K.lin(c, y - 28 * s, y, [[0, p[0]], [1, p[1]]]);
    c.fill('evenodd');
    c.fillStyle = AMB[ph]('#c89a3a');
    [[-4, 12.6], [4, 12.6], [0, 21]].forEach(([dx, h]) => poly(c, AMB[ph]('#d8a83a'), x + (dx - 0.6) * s, y - h * s, x + (dx + 0.6) * s, y - h * s, x + (dx + 1.6) * s, y - (h - 3.4) * s, x + (dx - 1.6) * s, y - (h - 3.4) * s));
  }
  function windmill(c, E, x, y, s) {
    const { h: K, ph } = E;
    const p = WHITE[ph];
    const a = AMB[ph];
    const hx = x - 3 * s;
    const hy = y - 31 * s;
    if (E.dark) {
      c.globalAlpha = 0.55;
      c.drawImage(K.glow('#ffc878', 64), x - 28 * s, y - 42 * s, 56 * s, 56 * s);
      c.globalAlpha = 1;
    }
    const g = c.createLinearGradient(x - 10 * s, 0, x + 10 * s, 0);
    g.addColorStop(0, p[0]);
    g.addColorStop(0.55, mix(p[0], p[1], 0.4));
    g.addColorStop(1, p[2]);
    poly(c, g, x - 10.4 * s, y + 1, x - 8.4 * s, y - 27 * s, x + 8.4 * s, y - 27 * s, x + 10.4 * s, y + 1);
    c.fillStyle = K.lin(c, y - 41 * s, y - 26 * s, [[0, a('#c8a068')], [1, a('#7a5a38')]]);
    c.beginPath();
    c.moveTo(x - 10.4 * s, y - 26.4 * s);
    c.quadraticCurveTo(x - 3 * s, y - 36 * s, x, y - 42 * s);
    c.quadraticCurveTo(x + 3 * s, y - 36 * s, x + 10.4 * s, y - 26.4 * s);
    c.quadraticCurveTo(x, y - 23.6 * s, x - 10.4 * s, y - 26.4 * s);
    c.fill();
    c.fillStyle = E.dark ? '#ffdc8a' : BLUE[ph][1];
    c.fillRect(x - 0.2 * s, y - 9 * s, 4 * s, 9 * s);
    c.fillRect(x + 1 * s, y - 20 * s, 2.8 * s, 3.4 * s);
    // the wheel: ten spokes, each with its small sail
    c.strokeStyle = a('#6a4c34');
    for (let i = 0; i < 10; i++) {
      const q = (i / 10) * TAU + 0.16;
      const q2 = q + 0.42;
      const R = 19 * s;
      const at = (t, r0) => [hx + Math.cos(t) * r0, hy + Math.sin(t) * r0];
      poly(c, i % 2 ? p[0] : mix(p[0], p[1], 0.5), ...at(q, R * 0.34), ...at(q, R * 0.97), ...at(q2, R * 0.72));
      c.lineWidth = 0.9 * s;
      c.beginPath();
      c.moveTo(hx, hy);
      c.lineTo(...at(q, R));
      c.stroke();
    }
    c.lineWidth = 0.5 * s;
    c.beginPath();
    c.arc(hx, hy, 18.6 * s, 0, TAU);
    c.stroke();
    K.ell(c, hx, hy, 1.9 * s, 1.9 * s, a('#8a6444'));
  }
  function santoriniFar(c, E) {
    const { W: w, HZ, ph, h: K } = E;
    const s = Math.min(1.2, HZ / 214);
    const col = { night: ['#2c3c74', '#1e2a54'], dawn: ['#b892b4', '#8e7098'], day: ['#8cb0d8', '#6a90c0'], dusk: ['#9a5c84', '#64406c'] }[ph];
    const r = K.rng(1646);
    // the island across the caldera, a dusting of white villages on its rim
    const ix = w * 0.86;
    const iw = 250 * s;
    c.fillStyle = K.lin(c, HZ - 34 * s, HZ, [[0, col[0]], [1, mul(col[0], 1.12)]]);
    c.beginPath();
    c.moveTo(ix - iw * 0.62, HZ + 3);
    c.bezierCurveTo(ix - iw * 0.45, HZ - 6 * s, ix - iw * 0.4, HZ - 26 * s, ix - iw * 0.2, HZ - 27 * s);
    c.bezierCurveTo(ix, HZ - 30 * s, ix + iw * 0.1, HZ - 37 * s, ix + iw * 0.3, HZ - 34 * s);
    c.lineTo(ix + iw * 1.2, HZ - 24 * s);
    c.lineTo(ix + iw * 1.2, HZ + 3);
    c.fill();
    for (let i = 0; i < 30; i++) {
      const u = r();
      c.fillStyle = E.dark && i % 3 === 0 ? '#ffd890' : { night: '#7a8cc4', dawn: '#ffe8e4', day: '#ffffff', dusk: '#f4c0b4' }[ph];
      c.fillRect(ix - iw * 0.16 + u * iw * 0.36, HZ - (26.6 + u * 5.4 - r() * 3.4) * s, 2.6 * s, 2 * s);
    }
    // the young volcano in the middle: black lava
    const vx = w * (w < 480 ? 0.76 : 0.72);
    c.fillStyle = col[1];
    c.beginPath();
    c.moveTo(vx - 70 * s, HZ + 3);
    c.bezierCurveTo(vx - 40 * s, HZ - 4 * s, vx - 30 * s, HZ - 15 * s, vx - 10 * s, HZ - 15 * s);
    c.quadraticCurveTo(vx - 2 * s, HZ - 11 * s, vx + 8 * s, HZ - 15.5 * s);
    c.bezierCurveTo(vx + 26 * s, HZ - 12 * s, vx + 40 * s, HZ - 3 * s, vx + 66 * s, HZ + 3);
    c.fill();
    // a thread of steam
    c.fillStyle = 'rgba(255,255,255,.13)';
    for (let i = 0; i < 7; i++) {
      c.beginPath();
      c.ellipse(vx + (-1 + i * 2.6) * s, HZ - (15 + i * 5.4) * s, (3 + i * 1.5) * s, (3 + i * 0.7) * s, 0, 0, TAU);
      c.fill();
    }
  }
  function santoriniNear(c, E) {
    const { HZ, h: K, ph } = E;
    const a = AMB[ph];
    const { s, cw, ch } = layoutS(E);
    const r = K.rng(8848);
    const X = u => u * cw;
    const T = u => HZ - smooth(C_TOP, u) * ch - (Math.sin(u * 47) * 1.6 + Math.sin(u * 19) * 2) * s * (u > 0.9 ? 0.3 : 1);
    const face = () => {
      c.beginPath();
      c.moveTo(-4, HZ + 9);
      for (let i = 0; i <= 80; i++) c.lineTo(X(i / 80), T(i / 80));
      c.quadraticCurveTo(X(1.02), HZ + 4, X(1.03), HZ + 9);
      c.closePath();
    };
    face();
    c.fillStyle = K.lin(c, HZ - ch, HZ + 8, [[0, a('#c09074')], [0.3, a('#a4644e')], [0.62, a('#7a4844')], [1, a('#4a3440')]]);
    c.fill();
    c.save();
    face();
    c.clip();
    // layers of ash and lava, each a wavy band
    [['#e8c8a8', 0.3, 4], ['#6a3434', 0.42, 7], ['#d89a78', 0.52, 3.4], ['#543038', 0.66, 8], ['#c88064', 0.76, 3], ['#3a2a38', 0.9, 9]].forEach(([q, d, t], k) => {
      c.fillStyle = K.rgba(a(q), 0.5);
      c.beginPath();
      for (let i = 0; i <= 60; i++) c.lineTo(X(i / 60), HZ - (1 - d) * smooth(C_TOP, i / 60) * ch * 1.02 + Math.sin(i * 0.7 + k) * 1.6 * s);
      for (let i = 60; i >= 0; i--) c.lineTo(X(i / 60), HZ - (1 - d) * smooth(C_TOP, i / 60) * ch * 1.02 + (t + Math.sin(i * 0.9 + k * 2) * 1.6) * s);
      c.fill();
    });
    // gullies: a lit left flank and a shaded right one
    for (let u = 0.02; u < 0.99; u += 0.034 + r() * 0.02) {
      const y0 = T(u) + ch * 0.12;
      const wd = (5 + r() * 6) * s;
      poly(c, K.rgba(a('#2c1c30'), 0.26), X(u), y0, X(u) + wd * 0.5, HZ + 9, X(u) + wd * 1.9, HZ + 9);
      poly(c, K.rgba(a('#ffd8b0'), 0.15), X(u), y0, X(u) - wd * 1.1, HZ + 9, X(u) + wd * 0.4, HZ + 9);
    }
    c.restore();
    // the zigzag path of the donkeys
    c.strokeStyle = a('#f0dcc0');
    c.lineWidth = 1.5 * s;
    c.lineJoin = 'round';
    c.beginPath();
    for (let i = 0; i < 9; i++) c.lineTo(X(0.735 + (i % 2 ? 0.045 : -0.02) + i * 0.012), HZ - ch * (0.5 - i * 0.058));
    c.stroke();
    // the white town, from the rim down: a row at a time, so lower houses stand in front
    const deep = u => 0.5 - 0.3 * Math.max(0, (u - 0.35) / 0.4) + 0.07 * Math.sin(u * 23);
    const rows = 7;
    for (let j = 0; j < rows; j++) {
      const d = (j / rows) * 0.62;
      for (let px = -6 * s + (j % 2) * 7 * s; px < X(0.74); ) {
        const u = Math.max(0, px / cw);
        const w = (11 + r() * 12) * s;
        const h = (9 + r() * 6.5) * s;
        if (d <= deep(u) && r() < 0.95) cube(c, E, px, T(u) + d * smooth(C_TOP, u) * ch + (3 + r() * 3) * s, w, h, r);
        px += w * (0.86 + r() * 0.22);
      }
      // bougainvillea and a cypress here and there
      for (let i = 0; i < 3; i++) {
        const u = r() * 0.66;
        const y = T(u) + d * smooth(C_TOP, u) * ch + 4 * s;
        if (d > deep(u)) continue;
        for (let k = 0; k < 6; k++) K.ell(c, X(u) + (r() - 0.5) * 9 * s, y + (r() - 0.6) * 5 * s, 1.9 * s, 1.6 * s, a(['#e83a8a', '#ff6ab0', '#c8286e'][k % 3]));
      }
    }
    // the chapels stand clear in front of the houses
    [[0.45, 0.07, 'bell', 1.1], [0.07, 0.2, 'dome', 1.2], [0.605, 0.12, 'dome', 1.12], [0.27, 0.24, 'dome', 1.5]].forEach(([u, d, k, z]) => (k === 'dome' ? chapel : belfry)(c, E, X(u), T(u) + d * smooth(C_TOP, u) * ch + 9 * s, z * s));
    windmill(c, E, X(0.795), T(0.795) + 2 * s, 0.98 * s);
    // the little harbour at the foot
    c.fillStyle = K.lin(c, HZ - 3 * s, HZ + 9, [[0, a('#e8d8c0')], [1, a('#6a5a5c')]]);
    c.fillRect(X(0.6), HZ - 2.4 * s, X(0.3), 12);
    for (let px = X(0.62); px < X(0.86); ) {
      const w = (13 + r() * 7) * s;
      cube(c, E, px, HZ - 2 * s, w, (9 + r() * 4) * s, r);
      px += w + r() * 3 * s;
    }
    // boulders in the shallows
    for (let i = 0; i < 22; i++) {
      const u = r();
      if (u > 0.58 && u < 0.9) continue;
      const q = (2.6 + r() * 4.4) * s;
      K.ell(c, X(u * 1.05), HZ + 5, q * 1.4, q, a(['#5a3c44', '#7a5250', '#432e3c'][i % 3]));
    }
  }
  function sailBoat(c, E, x, y, s, hull = '#ffffff', trim = '#2a6ad8') {
    const { h: K, ph } = E;
    const a = AMB[ph];
    K.ell(c, x, y + 4 * s, 32 * s, 3.4 * s, 'rgba(8,24,60,.28)');
    c.fillStyle = K.lin(c, y - 74 * s, y - 10 * s, [[0, WHITE[ph][0]], [1, mix(WHITE[ph][0], WHITE[ph][1], 0.5)]]);
    c.beginPath();
    c.moveTo(x + 1 * s, y - 76 * s);
    c.quadraticCurveTo(x + 20 * s, y - 42 * s, x + 29 * s, y - 13 * s);
    c.lineTo(x + 1 * s, y - 13 * s);
    c.fill();
    c.beginPath();
    c.moveTo(x - 2 * s, y - 70 * s);
    c.quadraticCurveTo(x - 14 * s, y - 36 * s, x - 30 * s, y - 11 * s);
    c.quadraticCurveTo(x - 14 * s, y - 13 * s, x - 2 * s, y - 13 * s);
    c.fill();
    c.strokeStyle = 'rgba(70,90,140,.22)';
    c.lineWidth = 0.8 * s;
    c.beginPath();
    [26, 40, 54].forEach(d => {
      c.moveTo(x + 1 * s, y - d * s);
      c.lineTo(x + (31 - d * 0.36) * s * (1 - (d - 13) / 74), y - (d - 3) * s);
    });
    c.stroke();
    c.fillStyle = a(trim);
    c.fillRect(x + 1.6 * s, y - 20 * s, 23 * s, 2 * s);
    c.strokeStyle = a('#8a6444');
    c.lineWidth = 1.5 * s;
    c.beginPath();
    c.moveTo(x, y - 80 * s);
    c.lineTo(x, y - 8 * s);
    c.moveTo(x, y - 12 * s);
    c.lineTo(x + 29 * s, y - 12 * s);
    c.stroke();
    c.fillStyle = K.lin(c, y - 9 * s, y + 4 * s, [[0, a(hull)], [0.6, a(mul(hull, 0.86))], [0.62, a(trim)], [1, a(mul(trim, 0.6))]]);
    c.beginPath();
    c.moveTo(x - 34 * s, y - 9 * s);
    c.quadraticCurveTo(x - 24 * s, y + 4 * s, x - 10 * s, y + 4 * s);
    c.lineTo(x + 22 * s, y + 4 * s);
    c.quadraticCurveTo(x + 28 * s, y + 1 * s, x + 29 * s, y - 8 * s);
    c.closePath();
    c.fill();
    c.fillStyle = E.dark ? '#ffdc8a' : a('#5a7aa8');
    [-6, 1, 8].forEach(d => {
      K.rr(c, x + d * s, y - 6.4 * s, 4 * s, 2.4 * s, 1.1 * s);
      c.fill();
    });
    if (E.dark) c.drawImage(K.glow('#ffd88a', 32), x - 8 * s, y - 90 * s, 16 * s, 16 * s);
    c.fillStyle = 'rgba(255,255,255,.45)';
    c.fillRect(x + 24 * s, y + 4 * s, 20 * s, 0.9 * s);
  }
  // a painted fishing caique
  function caique(c, E, x, y, s) {
    const { h: K, ph } = E;
    const a = AMB[ph];
    K.ell(c, x, y + 5 * s, 36 * s, 4 * s, 'rgba(8,24,60,.3)');
    c.strokeStyle = a('#8a6444');
    c.lineWidth = 1.8 * s;
    c.beginPath();
    c.moveTo(x - 6 * s, y - 44 * s);
    c.lineTo(x - 6 * s, y - 6 * s);
    c.stroke();
    c.lineWidth = 0.7 * s;
    c.beginPath();
    c.moveTo(x - 37 * s, y - 16 * s);
    c.lineTo(x - 6 * s, y - 43 * s);
    c.lineTo(x + 32 * s, y - 13 * s);
    c.stroke();
    // wheelhouse
    c.fillStyle = K.lin(c, y - 28 * s, y - 6 * s, [[0, a('#ffffff')], [1, a('#d4e0f0')]]);
    c.fillRect(x + 4 * s, y - 25 * s, 16 * s, 20 * s);
    c.fillStyle = a('#2a6ad8');
    c.fillRect(x + 2.4 * s, y - 27.4 * s, 19.2 * s, 3 * s);
    if (E.dark) c.drawImage(K.glow('#ffd27a', 32), x, y - 30 * s, 24 * s, 24 * s);
    c.fillStyle = E.dark ? '#ffe08a' : a('#6a9ac8');
    c.fillRect(x + 6 * s, y - 21 * s, 5 * s, 6 * s);
    c.fillRect(x + 13 * s, y - 21 * s, 5 * s, 6 * s);
    const hull = () => {
      c.beginPath();
      c.moveTo(x - 38 * s, y - 17 * s);
      c.quadraticCurveTo(x - 32 * s, y + 5 * s, x - 14 * s, y + 5 * s);
      c.lineTo(x + 20 * s, y + 5 * s);
      c.quadraticCurveTo(x + 32 * s, y + 2 * s, x + 34 * s, y - 14 * s);
      c.quadraticCurveTo(x, y - 3 * s, x - 38 * s, y - 17 * s);
    };
    hull();
    c.fillStyle = K.lin(c, y - 14 * s, y + 5 * s, [[0, a('#4aa8ff')], [0.6, a('#1c62d0')], [1, a('#123a88')]]);
    c.fill();
    c.lineWidth = 2.4 * s;
    c.strokeStyle = a('#ffffff');
    c.beginPath();
    c.moveTo(x - 38 * s, y - 17 * s);
    c.quadraticCurveTo(x, y - 3 * s, x + 34 * s, y - 14 * s);
    c.stroke();
    c.lineWidth = 1.3 * s;
    c.strokeStyle = a('#ff8a3a');
    c.beginPath();
    c.moveTo(x - 35.6 * s, y - 12 * s);
    c.quadraticCurveTo(x, y + 1 * s, x + 33 * s, y - 10 * s);
    c.stroke();
    // the lucky eye on the bow, yellow nets in the stern
    K.ell(c, x - 27 * s, y - 5.4 * s, 3.4 * s, 2.4 * s, a('#ffffff'));
    K.ell(c, x - 27 * s, y - 5.4 * s, 1.7 * s, 1.9 * s, a('#2a4a8a'));
    [0, 4, 8].forEach((d, i) => K.ell(c, x + (22 + d) * s, y - (13 - i * 0.4) * s, 3.4 * s, 2.6 * s, a(i % 2 ? '#ffb83a' : '#f0d03a')));
    [-20, -13].forEach(d => K.ell(c, x + d * s, y - 10 * s, 2.6 * s, 2.2 * s, a('#ff6a4a')));
  }
  function santoriniFront(c, E) {
    const { W: w, HZ } = E;
    sailBoat(c, E, w * 0.5, HZ + 42, 0.78);
    caique(c, E, w * 0.7, HZ + 97, 1.05);
    sailBoat(c, E, w * 0.93, HZ + 16, 0.36);
    if (w >= 1000) sailBoat(c, E, w * 0.24, HZ + 72, 0.95, '#ffffff', '#d8503a');
    if (w >= 1400) sailBoat(c, E, w * 0.85, HZ + 50, 0.85);
  }

  // ================================================================ the beasts
  const art = h => {
    const { star4, rgba, shade, prof, spine, at, off, strip, flesh, shine, scales, fan, veil, ridge, spikes, dot, lamp, line, poly: P, eye, fangs, sparks, crown, dragonHead, leg, flower, face, through, PAINT, flat } = h;
    // a puff (the round fish of beasts.js), smaller and moved to leave room for what it wears
    const puff = (c, sp, s, x, y, over, under) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      if (under) under();
      PAINT.puff(c, sp);
      over();
      c.restore();
    };
    const inBody = (c, rx, ry, fn) => {
      c.save();
      c.beginPath();
      c.ellipse(0, 0, rx, ry, 0, 0, TAU);
      c.clip();
      fn();
      c.restore();
    };
    const grad = (c, x0, y0, x1, y1, ...st) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      st.forEach((q, i) => g.addColorStop(i / (st.length - 1), q));
      return g;
    };

    // ------------------------------------------------------------ Paris: the bakery
    function baguette(c, sp) {
      c.scale(1.16, 0.86); // long and thin, as the real loaf
      puff(c, sp, 1, 0, 0, () => {
        [0.02, 0.13, 0.24].forEach(x => {
          line(c, '#a85c1c', 0.056, x - 0.05, 0.05, x, -0.05, x + 0.05, -0.17);
          line(c, '#fff0c4', 0.036, x - 0.05, 0.05, x, -0.05, x + 0.05, -0.17);
        });
        [[-0.3, -0.12], [-0.02, 0.13], [0.1, 0.15], [-0.2, 0.15], [0.2, 0.1]].forEach(([x, y]) => dot(c, x, y, 0.012, 0.007, 'rgba(255,250,230,.8)'));
        // the paper it came in, tied with string
        P(c, '#fffaf0', 0.2, -0.205, 0.25, -0.18, 0.41, -0.2, 0.4, -0.06, 0.43, 0.05, 0.39, 0.2, 0.23, 0.19, 0.25, 0.08, 0.2, -0.04);
        [0.27, 0.32, 0.37].forEach(x => line(c, 'rgba(226,64,80,.6)', 0.014, x, -0.18, x + 0.01, 0, x, 0.18));
        [-0.1, 0, 0.1].forEach(y => line(c, 'rgba(226,64,80,.45)', 0.014, 0.23, y, 0.3, y + 0.01, 0.4, y));
      });
    }
    function croissant(c, sp) {
      const S = through([[-0.5, 0.2, 0.022], [-0.36, 0.0, 0.085], [-0.18, -0.1, 0.16], [0, -0.13, 0.2], [0.18, -0.1, 0.16], [0.36, 0.0, 0.085], [0.5, 0.2, 0.022]], 120);
      [-1, 1].forEach(d => fan(c, 0.04, -0.29, d > 0 ? -1.5 : -2.3, d > 0 ? -0.8 : -1.5, 0.11, sp.fin, { n: 3, tip: sp.tip, ta: 1 }));
      fan(c, 0.47, 0.16, -0.9, 1.0, 0.18, sp.fin, { n: 6, tip: sp.tip, ta: 1, notch: 0.25 });
      flesh(c, S, sp);
      // seven rolled layers, each with a dark fold and a buttery edge
      [0.1, 0.23, 0.37, 0.63, 0.77, 0.9].forEach(t => {
        const k = t < 0.5 ? 1 : -1;
        [[0.03, 'rgba(120,58,12,.55)', 0.024], [0.0, '#8a4414', 0.011], [-0.022, 'rgba(255,236,170,.85)', 0.011]].forEach(([d, q, w]) => {
          const a = off(at(S, t + d * k), 1);
          const m = off(at(S, t + (d + 0.045) * k), 0);
          const b = off(at(S, t + d * k), -1);
          line(c, q, w, a[0], a[1], m[0] * 2 - (a[0] + b[0]) / 2, m[1] * 2 - (a[1] + b[1]) / 2, b[0], b[1]);
        });
      });
      shine(c, S, 0.65, 0.12, 0.88, 0.7);
      for (let i = 0; i < 12; i++) {
        const q = off(at(S, 0.16 + ((i * 37) % 68) / 100), 0.2 + ((i * 29) % 60) / 100);
        dot(c, q[0], q[1], 0.007, 0.005, 'rgba(255,248,220,.8)');
      }
      face(c, sp.face, -0.03, -0.09, 1.05);
      // a cup of jam-red bow tie
      [-1, 1].forEach(d => P(c, '#e0445a', -0.03, 0.045, -0.03 + d * 0.07, 0.01, -0.03 + d * 0.07, 0.085));
      dot(c, -0.03, 0.047, 0.018, 0.018, '#a82038');
    }
    function macaron(c, sp) {
      fan(c, 0.24, 0.0, -0.95, 0.95, 0.24, sp.fin, { n: 8, tip: sp.tip, ta: 1, notch: 0.25 });
      const shell = (y, d, top, body) => {
        const g = c.createRadialGradient(-0.09, y - d * 0.02 - 0.12, 0.02, 0, y, 0.34);
        g.addColorStop(0, shade(body, 1.55));
        g.addColorStop(0.55, body);
        g.addColorStop(1, top);
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-0.31, y);
        c.bezierCurveTo(-0.32, y - d * 0.17, -0.2, y - d * 0.235, 0, y - d * 0.235);
        c.bezierCurveTo(0.2, y - d * 0.235, 0.32, y - d * 0.17, 0.31, y);
        c.closePath();
        c.fill();
      };
      shell(0.085, -1, sp.top, sp.body);
      shell(-0.035, 1, sp.top, sp.body);
      // the frilly feet and the cream
      for (let i = 0; i < 15; i++) {
        dot(c, -0.29 + i * 0.0415, -0.03 + (i % 2) * 0.006, 0.03, 0.022, sp.body);
        dot(c, -0.29 + i * 0.0415, 0.085 - (i % 2) * 0.006, 0.03, 0.022, shade(sp.body, 0.9));
      }
      c.fillStyle = grad(c, 0, -0.02, 0, 0.075, '#ffffff', sp.belly);
      c.beginPath();
      c.ellipse(0, 0.028, 0.305, 0.045, 0, 0, TAU);
      c.fill();
      for (let i = 0; i < 9; i++) dot(c, -0.24 + i * 0.06, 0.03 + (i % 2) * 0.01, 0.03, 0.026, i % 2 ? '#ffffff' : sp.belly);
      dot(c, -0.1, -0.215, 0.1, 0.02, 'rgba(255,255,255,.6)');
      [[0.1, -0.2], [0.17, -0.15], [0.21, -0.1], [0.05, -0.23], [0.12, 0.2], [-0.12, 0.24]].forEach(([x, y]) => dot(c, x, y, 0.008, 0.006, 'rgba(255,255,255,.8)'));
      face(c, sp.face, -0.08, -0.13, 0.95, '#a83a6a');
      // a raspberry on top
      for (let i = 0; i < 7; i++) dot(c, 0.08 + [0, -0.028, 0.028, -0.014, 0.014, 0, 0][i], -0.3 + [0, 0.012, 0.012, -0.022, -0.022, 0.026, -0.036][i], 0.02, 0.02, i % 2 ? '#e02a5a' : '#ff5a86');
      [-1, 1].forEach(d => line(c, '#4aa04a', 0.012, 0.08, -0.335, 0.08 + d * 0.02, -0.36, 0.08 + d * 0.05, -0.352));
    }

    // ------------------------------------------------------------ Paris: artists, poodles, balloons, glass
    function painter(c, sp) {
      puff(c, sp, 0.9, 0.0, 0.05, () => {
        // a striped sailor's jersey
        c.save();
        c.beginPath();
        c.ellipse(0, 0, 0.3, 0.265, 0, 0, TAU);
        c.clip();
        c.fillStyle = '#fbfdff';
        c.beginPath();
        c.moveTo(-0.32, 0.11);
        c.quadraticCurveTo(-0.1, 0.17, 0.09, 0.08);
        c.quadraticCurveTo(0.16, -0.08, 0.14, -0.3);
        c.lineTo(0.34, -0.3);
        c.lineTo(0.34, 0.3);
        c.lineTo(-0.32, 0.3);
        c.fill();
        [0.155, 0.2, 0.245].forEach(y => line(c, '#2a4a9a', 0.019, -0.32, y - 0.012, -0.08, y + 0.05, 0.12, y - 0.03, 0.21, y - 0.1, 0.31, y - 0.12));
        [0.185, 0.235].forEach(x => line(c, '#2a4a9a', 0.019, x, -0.24, x + 0.02, -0.1, x - 0.01 + 0.03, 0.04));
        c.restore();
        dot(c, 0.13, 0.08, 0.072, 0.045, sp.fin);
        // curly moustache
        [-1, 1].forEach(d => {
          line(c, '#2c1a1a', 0.026, -0.11, 0.05, -0.11 + d * 0.04, 0.066, -0.11 + d * 0.085, 0.05);
          line(c, '#2c1a1a', 0.013, -0.11 + d * 0.08, 0.05, -0.11 + d * 0.13, 0.04, -0.11 + d * 0.12, 0.005);
        });
        // beret
        c.save();
        c.translate(-0.03, -0.235);
        c.rotate(-0.16);
        const g = c.createRadialGradient(-0.07, -0.08, 0.01, 0, 0, 0.27);
        g.addColorStop(0, '#ff7a80');
        g.addColorStop(0.5, '#d8283f');
        g.addColorStop(1, '#8a1228');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-0.2, 0.05);
        c.bezierCurveTo(-0.31, -0.03, -0.2, -0.13, 0.0, -0.13);
        c.bezierCurveTo(0.24, -0.13, 0.33, 0.0, 0.2, 0.06);
        c.quadraticCurveTo(0, 0.0, -0.2, 0.05);
        c.fill();
        line(c, '#6a0c1c', 0.03, -0.19, 0.045, 0, 0.0, 0.18, 0.05);
        line(c, '#8a1228', 0.02, 0.02, -0.125, 0.03, -0.15, 0.05, -0.155);
        dot(c, -0.08, -0.08, 0.07, 0.02, 'rgba(255,255,255,.35)');
        c.restore();
      });
      // the palette and a loaded brush
      c.save();
      c.translate(0.2, 0.2);
      c.rotate(-0.35);
      dot(c, 0.004, 0.006, 0.145, 0.095, '#7a4a1e');
      dot(c, 0, 0, 0.142, 0.09, '#d8a05a');
      dot(c, 0.06, 0.035, 0.024, 0.019, '#7a4a1e');
      [[-0.09, -0.01, '#ff4a5a'], [-0.055, -0.05, '#ffc83a'], [0, -0.06, '#4ac86a'], [0.055, -0.045, '#3a8aff'], [-0.05, 0.045, '#b05aff']].forEach(([x, y, q]) => {
        dot(c, x, y, 0.024, 0.018, q);
        dot(c, x - 0.007, y - 0.006, 0.007, 0.005, 'rgba(255,255,255,.8)');
      });
      c.restore();
      line(c, '#8a5a2a', 0.02, -0.4, 0.3, -0.46, 0.18, -0.5, 0.06);
      line(c, '#c8d0dc', 0.026, -0.5, 0.06, -0.507, 0.035, -0.513, 0.015);
      P(c, '#3a8aff', -0.531, 0.018, -0.55, -0.05, -0.515, -0.105, -0.494, -0.04, -0.496, 0.01);
      fan(c, -0.3, 0.17, 2.5, 1.7, 0.13, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
    }
    // curls: a bunch of small round locks
    const curls = (c, x, y, r, col, seed = 0) => {
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4 + seed;
        const q = r * 0.62 * Math.sqrt(i / 11);
        dot(c, x + Math.cos(a) * q * 1.15, y + Math.sin(a) * q, r * 0.52, r * 0.5, mix(col, '#e8a0c4', 0.34 - (i % 3) * 0.13));
      }
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4 + seed;
        const q = r * 0.7 * Math.sqrt(i / 11);
        const X = x + Math.cos(a) * q * 1.1;
        const Y = y + Math.sin(a) * q;
        c.strokeStyle = 'rgba(255,255,255,.75)';
        c.lineWidth = r * 0.1;
        c.beginPath();
        c.arc(X, Y, r * 0.2, 0.4 + i, 4.2 + i);
        c.stroke();
      }
    };
    function poodle(c, sp) {
      line(c, sp.body, 0.05, 0.2, -0.05, 0.36, -0.12, 0.42, -0.24);
      curls(c, 0.44, -0.25, 0.115, sp.tip, 2);
      puff(c, sp, 0.84, -0.03, 0.07, () => {
        curls(c, 0.2, 0.13, 0.12, sp.tip, 1);
        curls(c, 0.13, -0.17, 0.09, sp.tip, 3);
        // muzzle, nose
        dot(c, -0.12, 0.07, 0.075, 0.05, '#ffffff');
        dot(c, -0.12, 0.042, 0.03, 0.021, '#2a1a26');
        dot(c, -0.128, 0.036, 0.009, 0.006, '#ffffff');
        line(c, '#8a2040', 0.01, -0.15, 0.083, -0.135, 0.103, -0.12, 0.085);
        line(c, '#8a2040', 0.01, -0.12, 0.085, -0.105, 0.103, -0.09, 0.083);
      });
      // ears and the grand topknot
      curls(c, -0.33, 0.0, 0.1, shade2(sp.tip, 0.95), 4);
      curls(c, 0.09, 0.0, 0.1, shade2(sp.tip, 0.95), 5);
      curls(c, -0.11, -0.22, 0.165, sp.tip, 0);
      [-1, 1].forEach(d => {
        c.fillStyle = '#ff5a9a';
        c.beginPath();
        c.moveTo(0.02, -0.26);
        c.quadraticCurveTo(0.02 + d * 0.05, -0.35, 0.02 + d * 0.1, -0.3);
        c.quadraticCurveTo(0.02 + d * 0.1, -0.21, 0.02, -0.26);
        c.fill();
      });
      dot(c, 0.02, -0.262, 0.022, 0.022, '#d83a7a');
      [[-0.44, 0.27], [0.12, 0.3]].forEach(([x, y]) => curls(c, x + 0.16, y, 0.065, sp.tip, x));
    }
    const shade2 = (q, f) => mul(q, f);
    function balloon(c, sp) {
      const gores = ['#2a56b8', '#ffd04a', '#2a56b8', '#ffd04a', '#2a56b8', '#ffd04a', '#2a56b8'];
      // ropes and the basket
      [-0.13, -0.045, 0.045, 0.13].forEach(x => line(c, '#8a5a2a', 0.009, x * 1.2, 0.12, x * 0.9, 0.2, x * 0.62, 0.285));
      c.fillStyle = grad(c, 0, 0.27, 0, 0.385, '#d89a4a', '#8a5320');
      c.beginPath();
      c.moveTo(-0.1, 0.275);
      c.lineTo(0.1, 0.275);
      c.quadraticCurveTo(0.09, 0.385, 0.06, 0.385);
      c.lineTo(-0.06, 0.385);
      c.quadraticCurveTo(-0.09, 0.385, -0.1, 0.275);
      c.fill();
      [0.305, 0.33, 0.355].forEach(y => line(c, 'rgba(90,46,12,.6)', 0.007, -0.085, y, 0, y + 0.006, 0.085, y));
      line(c, '#ffd88a', 0.018, -0.103, 0.278, 0, 0.29, 0.103, 0.278);
      dot(c, 0.0, 0.225, 0.02, 0.03, '#ff8a2a');
      dot(c, 0.0, 0.232, 0.011, 0.018, '#fff0a0');
      puff(c, sp, 0.92, 0, -0.125, () => {
        inBody(c, 0.3, 0.265, () => {
          for (let i = 0; i < 7; i++) {
            const k0 = -1 + (i * 2) / 7;
            const k1 = -1 + ((i + 1) * 2) / 7;
            c.fillStyle = rgba(gores[i], 0.88);
            c.beginPath();
            c.ellipse(0, 0, Math.abs(k0) * 0.31, 0.27, 0, Math.PI * 1.5, Math.PI * 0.5, k0 < 0);
            c.ellipse(0, 0, Math.abs(k1) * 0.31, 0.27, 0, Math.PI * 0.5, Math.PI * 1.5, k1 > 0);
            c.fill();
          }
          const g = c.createRadialGradient(-0.1, -0.14, 0.02, 0, 0, 0.34);
          g.addColorStop(0, 'rgba(255,255,255,.55)');
          g.addColorStop(0.5, 'rgba(255,255,255,0)');
          g.addColorStop(1, 'rgba(20,16,70,.5)');
          c.fillStyle = g;
          c.fillRect(-0.32, -0.3, 0.64, 0.6);
          // gilded swags
          for (let i = 0; i < 5; i++) {
            const x = -0.3 + i * 0.12;
            line(c, '#fff0b0', 0.022, x, -0.13, x + 0.06, -0.06, x + 0.12, -0.13);
            line(c, '#d8283f', 0.01, x, -0.13, x + 0.06, -0.075, x + 0.12, -0.13);
            dot(c, x, -0.13, 0.02, 0.02, '#fff6c8');
          }
          dot(c, -0.11, 0.035, 0.18, 0.115, '#fff2d0');
        });
        face(c, sp.face, -0.11, 0.02, 0.95);
        c.save();
        c.translate(0.13, 0.08);
        c.rotate(0.35);
        dot(c, 0.045, 0, 0.075, 0.046, sp.fin);
        c.restore();
      });
    }
    function glassfish(c, sp) {
      const S = spine(t => [-0.42 + t * 0.78, 0.01 + 0.012 * Math.sin(t * 5), 0.235 * prof([[0, 0.05], [0.08, 0.42], [0.22, 0.82], [0.42, 1], [0.64, 0.74], [0.86, 0.28], [1, 0.2]], t)]);
      const e = S[S.length - 1];
      const lead = '#1c1a30';
      const G = ['#ff4a6a', '#ffb02a', '#3a7aff', '#2ac8a8', '#a85aff', '#ffe05a', '#ff7ac0', '#4ac8ff'];
      // fins: panes between lead bars
      const pane = (x, y, a0, a1, l, n, k) => {
        for (let i = 0; i < n; i++) {
          const p0 = a0 + ((a1 - a0) * i) / n;
          const p1 = a0 + ((a1 - a0) * (i + 1)) / n;
          const L = l * (0.86 + 0.14 * Math.sin((i / (n - 1)) * Math.PI));
          c.fillStyle = G[(i * 3 + k) % 8];
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + Math.cos(p0) * L, y + Math.sin(p0) * L);
          c.quadraticCurveTo(x + Math.cos((p0 + p1) / 2) * L * 1.12, y + Math.sin((p0 + p1) / 2) * L * 1.12, x + Math.cos(p1) * L, y + Math.sin(p1) * L);
          c.closePath();
          c.fill();
          c.strokeStyle = lead;
          c.lineWidth = 0.013;
          c.stroke();
        }
      };
      pane(e.x - 0.03, e.y, -0.85, 0.85, 0.27, 7, 0);
      pane(-0.02, -0.16, -2.2, -0.45, 0.2, 6, 2);
      pane(0.04, 0.18, 1.9, 0.6, 0.16, 4, 5);
      strip(c, S, -1, 1);
      c.fillStyle = '#3a6ae0';
      c.fill();
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      // panes over the body, then the rose window
      for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) {
        const x = -0.46 + i * 0.1 + (j % 2) * 0.05;
        const y = -0.25 + j * 0.11;
        P(c, G[(i * 5 + j * 3) % 8], x, y, x + 0.055, y - 0.03, x + 0.1, y, x + 0.1, y + 0.1, x + 0.05, y + 0.12, x, y + 0.1);
        c.strokeStyle = lead;
        c.lineWidth = 0.011;
        c.stroke();
      }
      const X = 0.02;
      dot(c, X, 0, 0.18, 0.18, lead);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU;
        c.save();
        c.translate(X, 0);
        c.rotate(a);
        dot(c, 0.125, 0, 0.044, 0.026, G[(i * 3) % 8]);
        dot(c, 0.068, 0, 0.026, 0.013, i % 2 ? '#ffe05a' : '#ff5a7a');
        c.restore();
      }
      dot(c, X, 0, 0.032, 0.032, '#fff2b0');
      // light through it
      const g = c.createLinearGradient(-0.2, -0.25, 0.1, 0.25);
      g.addColorStop(0, 'rgba(255,255,255,.5)');
      g.addColorStop(0.45, 'rgba(255,255,255,.04)');
      g.addColorStop(1, 'rgba(16,10,60,.42)');
      c.fillStyle = g;
      c.fillRect(-0.5, -0.3, 1, 0.6);
      c.restore();
      strip(c, S, -1, 1);
      c.strokeStyle = lead;
      c.lineWidth = 0.02;
      c.stroke();
      shine(c, S, 0.45, 0.1, 0.8, 0.72);
      dot(c, -0.285, -0.03, 0.055, 0.055, lead);
      eye(c, -0.285, -0.03, 0.033, '#ffe05a');
      line(c, lead, 0.013, -0.41, 0.035, -0.375, 0.075, -0.33, 0.065);
    }

    // ------------------------------------------------------------ Paris legends
    // the Iron Lady: a fish of girders and rivets with the tower on its back, lit up for the night
    function ironlady(c, sp) {
      const S = spine(t => [-0.46 + t * 0.86, 0.13 + 0.02 * Math.sin(t * 5 + 0.4), 0.15 * prof([[0, 0.04], [0.1, 0.5], [0.26, 0.92], [0.42, 1], [0.66, 0.66], [0.88, 0.2], [1, 0.13]], t)]);
      const e = S[S.length - 1];
      const au = '#ffd86a';
      const iron = grad(c, 0, -0.38, 0, 0.3, '#ffcf6a', '#c8762a', '#7a3f1c');
      lamp(c, 0, -0.08, 0.5, '#ffb03a');
      lamp(c, 0.02, 0.12, 0.42, '#ffce6a');
      const truss = (A, B, n, w) => {
        // two chords and the crosses between them
        [A, B].forEach(q => {
          c.strokeStyle = au;
          c.lineWidth = w;
          c.beginPath();
          for (let i = 0; i <= 24; i++) c.lineTo(...q(i / 24));
          c.stroke();
        });
        c.lineWidth = w * 0.6;
        c.beginPath();
        for (let i = 0; i < n; i++) {
          c.moveTo(...A(i / n));
          c.lineTo(...B((i + 1) / n));
          c.moveTo(...B(i / n));
          c.lineTo(...A((i + 1) / n));
          c.moveTo(...A((i + 1) / n));
          c.lineTo(...B((i + 1) / n));
        }
        c.stroke();
      };
      const horn = (x, y, X, Y, bx, by, w0, w1, n) => {
        const f = d => t => {
          const u = 1 - t;
          const w = (w0 + (w1 - w0) * t) * d;
          const px = u * u * x + 2 * u * t * bx + t * t * X;
          const py = u * u * y + 2 * u * t * by + t * t * Y;
          const tx = 2 * u * (bx - x) + 2 * t * (X - bx);
          const ty = 2 * u * (by - y) + 2 * t * (Y - by);
          const l = Math.hypot(tx, ty) || 1;
          return [px + (ty / l) * w, py - (tx / l) * w];
        };
        c.fillStyle = iron;
        c.beginPath();
        for (let i = 0; i <= 16; i++) c.lineTo(...f(1)(i / 16));
        for (let i = 16; i >= 0; i--) c.lineTo(...f(-1)(i / 16));
        c.fill();
        truss(f(1), f(-1), n, 0.009);
      };
      // tail: two curved iron arms joined by an arch
      horn(e.x - 0.03, e.y, 0.66, -0.13, 0.5, 0.1, 0.026, 0.03, 7);
      horn(e.x - 0.03, e.y, 0.64, 0.36, 0.5, 0.16, 0.026, 0.028, 6);
      line(c, au, 0.013, 0.555, 0.02, 0.49, 0.12, 0.55, 0.24);
      // fins below
      horn(-0.08, 0.23, 0.04, 0.38, -0.07, 0.33, 0.03, 0.012, 5);
      horn(0.17, 0.2, 0.27, 0.32, 0.18, 0.27, 0.02, 0.01, 4);
      // the tower on its back
      const bx = -0.015;
      const by = 0.02;
      const H = 0.395;
      const Y = t => by - t * H;
      const oX = t => table(T_OUT, t) * H * 1.18;
      const iX = t => (t < 0.42 ? table(T_IN, t) * H * 1.18 : 0);
      [-1, 1].forEach(d => {
        c.fillStyle = iron;
        c.beginPath();
        for (let i = 0; i <= 20; i++) c.lineTo(bx + d * oX((i / 20) * 0.88), Y((i / 20) * 0.88));
        for (let i = 20; i >= 0; i--) c.lineTo(bx + d * iX((i / 20) * 0.88), Y((i / 20) * 0.88));
        c.fill();
        truss(t => [bx + d * oX(t * 0.4), Y(t * 0.4)], t => [bx + d * iX(t * 0.4), Y(t * 0.4)], 7, 0.007);
      });
      truss(t => [bx + oX(0.42 + t * 0.44), Y(0.42 + t * 0.44)], t => [bx - oX(0.42 + t * 0.44), Y(0.42 + t * 0.44)], 9, 0.006);
      [[0.175, 0.15, 0.026], [0.35, 0.09, 0.02], [0.86, 0.03, 0.02]].forEach(([t, w, d]) => {
        P(c, '#8a4a1e', bx - w * H, Y(t), bx + w * H, Y(t), bx + w * H, Y(t + d), bx - w * H, Y(t + d));
        line(c, '#fff0b0', 0.006, bx - w * H, Y(t + d), bx, Y(t + d), bx + w * H, Y(t + d));
      });
      line(c, au, 0.008, bx, Y(0.88), bx, Y(0.95), bx, Y(1.02));
      c.strokeStyle = au;
      c.lineWidth = 0.008;
      c.beginPath();
      c.ellipse(bx, Y(0.05), H * 0.12, H * 0.115, 0, Math.PI, 0);
      c.stroke();
      // body: plates of iron under the lattice
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      const row = (k0, k1, n, t0, t1) => truss(t => off(at(S, t0 + (t1 - t0) * t), k0), t => off(at(S, t0 + (t1 - t0) * t), k1), n, 0.009);
      row(0.98, 0.36, 15, 0.24, 1);
      row(0.36, -0.3, 13, 0.24, 1);
      row(-0.3, -0.98, 15, 0.24, 1);
      c.restore();
      strip(c, S, -1, 1);
      c.strokeStyle = au;
      c.lineWidth = 0.013;
      c.stroke();
      shine(c, S, 0.5, 0.06, 0.88, 0.66);
      // face plate with rivets
      const g0 = at(S, 0.235);
      const ga = off(g0, 0.98);
      const gb = off(g0, -0.98);
      line(c, '#5a2c12', 0.022, ga[0], ga[1], g0.x + 0.08, g0.y, gb[0], gb[1]);
      line(c, au, 0.012, ga[0], ga[1], g0.x + 0.08, g0.y, gb[0], gb[1]);
      [0.7, 0.35, 0, -0.35, -0.7].forEach(k => {
        const q = off(g0, k);
        dot(c, q[0] + 0.02 - Math.abs(k) * 0.02, q[1], 0.008, 0.008, '#fff2b8');
      });
      eye(c, -0.35, 0.095, 0.031, '#fff2a8');
      line(c, '#4a200c', 0.012, S[0].x + 0.004, S[0].y + 0.012, S[0].x + 0.04, S[0].y + 0.05, S[0].x + 0.09, S[0].y + 0.035);
      // the evening's lights
      if (!flat()) {
        [[bx, Y(1), 0.05], [bx - 0.055, Y(0.2), 0.03], [bx + 0.055, Y(0.2), 0.03], [bx, Y(0.55), 0.028], [bx + 0.028, Y(0.37), 0.022], [bx - 0.028, Y(0.37), 0.022], [0.66, -0.13, 0.034], [0.64, 0.355, 0.03], [0.55, 0.03, 0.022]].forEach(([x, y, r]) => {
          lamp(c, x, y, r * 1.8, '#ffe08a');
          star4(c, x, y, r, '#ffffff');
        });
        for (let i = 0; i < 16; i++) {
          const q = off(at(S, 0.27 + ((i * 37) % 70) / 100), -0.8 + ((i * 53) % 165) / 100);
          star4(c, q[0], q[1], 0.011 + (i % 3) * 0.006, '#fffbe0');
        }
      }
    }
    // Melusine, the fairy of the old French springs: a lady above, a serpent below, wings on her back
    function melusine(c, sp) {
      const S = through([[-0.235, 0.0, 0.06], [-0.225, 0.1, 0.082], [-0.12, 0.215, 0.1], [0.06, 0.24, 0.1], [0.22, 0.14, 0.088], [0.3, -0.02, 0.07], [0.42, -0.12, 0.054], [0.55, -0.05, 0.038], [0.6, 0.08, 0.024]], 130);
      const e = S[S.length - 1];
      // dragon wings, as the old pictures show her
      batWing(c, -0.2, -0.03, 0.62, -0.42, '#5a6ad0', '#5a5ac8', '#a8a0f0');
      batWing(c, -0.17, -0.03, 0.8, 0.1, '#5a9af0', '#6a7af0', '#c0e8ff');
      // hair behind her
      [[-0.35, 0.44, 0], [-0.05, 0.4, 1.5], [0.3, 0.34, 3], [0.62, 0.3, 4.4]].forEach(([a, l, ph], i) => veil(c, -0.29, -0.23, a, l, 0.06, i % 2 ? '#ffb85a' : '#ff9a4a', { ph, tip: '#ffe6a0', a: 1, end: 0.25, lines: 3, amp: 0.12 }));
      // the serpent's tail
      ridge(c, S, 0.3, 0.97, u => 0.075 * Math.sin(Math.PI * (0.15 + u * 0.78)), sp.fin, { rays: 18, tip: sp.tip, cut: 0.35, ta: 0.7, lean: 0.7 });
      [[-0.35, 0.21], [0.55, 0.23], [1.4, 0.19]].forEach(([a, l], i) => veil(c, e.x - 0.01, e.y - 0.01, a, l * 0.72, 0.05, sp.fin, { ph: i * 2, tip: sp.tip, a: 0.95, end: 0.35, lines: 3 }));
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.16, t1: 0.98, rows: 6, a: 0.75, lit: 0.65, fill: '#bff8ff' });
      for (let i = 0; i < 8; i++) {
        strip(c, S, -1, 1, 0.3 + i * 0.082, 0.312 + i * 0.082);
        c.fillStyle = 'rgba(255,232,150,.85)';
        c.fill();
      }
      shine(c, S, 0.5, 0.12, 0.9);
      // gown: a scalloped shell bodice and a gold belt
      const skin = '#ffe2d0';
      line(c, shade(skin, 0.9), 0.034, -0.2, -0.085, -0.13, -0.02, -0.17, 0.045); // far arm
      c.fillStyle = grad(c, 0, -0.13, 0, 0.09, '#fff4fb', sp.robe);
      c.beginPath();
      c.moveTo(-0.29, -0.115);
      c.quadraticCurveTo(-0.245, -0.13, -0.195, -0.11);
      c.quadraticCurveTo(-0.2, -0.04, -0.175, 0.03);
      c.quadraticCurveTo(-0.23, 0.085, -0.305, 0.035);
      c.quadraticCurveTo(-0.275, -0.04, -0.29, -0.115);
      c.fill();
      line(c, '#ffd23a', 0.018, -0.3, 0.03, -0.235, 0.075, -0.175, 0.025);
      dot(c, -0.24, 0.054, 0.016, 0.016, '#ff5a8a');
      line(c, 'rgba(180,120,220,.55)', 0.006, -0.245, -0.11, -0.25, -0.04, -0.24, 0.04);
      // near arm holding out a pearl of spring water
      line(c, skin, 0.036, -0.275, -0.09, -0.35, -0.06, -0.38, 0.0);
      line(c, skin, 0.03, -0.38, 0.0, -0.43, 0.0, -0.475, -0.045);
      line(c, sp.robe, 0.05, -0.272, -0.095, -0.3, -0.085, -0.315, -0.065);
      lamp(c, -0.505, -0.1, 0.13, '#8af0ff');
      const g = c.createRadialGradient(-0.52, -0.115, 0, -0.505, -0.1, 0.046);
      [[0, '#ffffff'], [0.5, '#c8f8ff'], [1, '#4ab0f0']].forEach(q => g.addColorStop(...q));
      dot(c, -0.505, -0.1, 0.046, 0.046, g);
      // neck, head, hair, crown
      line(c, shade(skin, 0.93), 0.04, -0.255, -0.115, -0.265, -0.14, -0.275, -0.17);
      dot(c, -0.255, -0.232, 0.108, 0.108, '#ff9a4a');
      dot(c, -0.295, -0.212, 0.083, 0.085, skin);
      c.fillStyle = grad(c, 0, -0.34, 0, -0.16, '#ffd07a', '#ff9a4a');
      c.beginPath();
      c.moveTo(-0.375, -0.215);
      c.quadraticCurveTo(-0.385, -0.335, -0.265, -0.34);
      c.quadraticCurveTo(-0.14, -0.34, -0.15, -0.2);
      c.quadraticCurveTo(-0.165, -0.12, -0.2, -0.1);
      c.quadraticCurveTo(-0.225, -0.18, -0.225, -0.24);
      c.quadraticCurveTo(-0.3, -0.24, -0.33, -0.285);
      c.quadraticCurveTo(-0.355, -0.25, -0.375, -0.215);
      c.fill();
      face(c, 'smile', -0.312, -0.208, 0.44, '#3a8ad8');
      P(c, skin, -0.215, -0.215, -0.165, -0.25, -0.2, -0.185);
      crown(c, -0.265, -0.345, 0.045, -0.06);
      sparks(c, [[-0.62, -0.24, 0.035], [0.28, -0.32, 0.036], [0.66, -0.2, 0.034], [-0.42, 0.22, 0.032], [0.42, 0.28, 0.03]], '#a8f0ff');
    }

    // ------------------------------------------------------------ the monster of the Seine: La Gargouille, a stone dragon that spat floods
    function batWing(c, x, y, k, r, bone, skin, tip) {
      c.save();
      c.translate(x, y);
      c.rotate(r);
      c.scale(k, k);
      const wrist = [0.03, -0.3];
      const F = [[0.17, -0.42], [0.4, -0.33], [0.5, -0.13], [0.42, 0.06]];
      c.fillStyle = grad(c, 0, 0, 0.42, -0.3, skin, tip);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-0.05, -0.18, ...wrist);
      c.lineTo(...F[0]);
      for (let i = 1; i < 4; i++) c.quadraticCurveTo((F[i - 1][0] + F[i][0]) / 2 - 0.075, (F[i - 1][1] + F[i][1]) / 2 + 0.055, ...F[i]);
      c.quadraticCurveTo(0.24, 0.0, 0.1, 0.09);
      c.closePath();
      c.fill();
      // torn holes, veins
      F.forEach(([X, Y]) => {
        line(c, shade(bone, 0.55), 0.03, ...wrist, (wrist[0] + X) / 2 + 0.02, (wrist[1] + Y) / 2 - 0.03, X, Y);
        line(c, bone, 0.019, ...wrist, (wrist[0] + X) / 2 + 0.02, (wrist[1] + Y) / 2 - 0.03, X, Y);
      });
      [[0.12, -0.2, 0.26, -0.24], [0.14, -0.14, 0.3, -0.1], [0.1, -0.08, 0.26, -0.02]].forEach(([a, b, X, Y]) => line(c, 'rgba(30,24,44,.28)', 0.007, a, b, (a + X) / 2, (b + Y) / 2 + 0.03, X, Y));
      line(c, shade(bone, 0.55), 0.058, 0, 0.02, -0.055, -0.16, ...wrist);
      line(c, bone, 0.042, 0, 0.02, -0.055, -0.16, ...wrist);
      line(c, 'rgba(255,255,255,.35)', 0.009, -0.02, -0.03, -0.055, -0.16, 0.015, -0.28);
      P(c, '#e8e0cc', wrist[0] - 0.025, wrist[1] + 0.01, wrist[0] - 0.055, wrist[1] - 0.09, wrist[0] + 0.02, wrist[1] - 0.012);
      c.restore();
    }
    function gargouille(c, sp) {
      c.translate(0.03, 0.02);
      const S = through([[-0.37, -0.215, 0.052], [-0.28, -0.225, 0.058], [-0.205, -0.15, 0.066], [-0.16, -0.03, 0.09], [-0.02, 0.09, 0.132], [0.16, 0.1, 0.125], [0.32, 0.13, 0.082], [0.47, 0.08, 0.052], [0.58, -0.05, 0.034], [0.62, -0.19, 0.018]], 130);
      const e = S[S.length - 1];
      const dk = mul(sp.top, 0.6);
      const far = { ...sp, body: mul(sp.body, 0.66), top: mul(sp.top, 0.66) };
      batWing(c, -0.12, 0.0, 0.84, -0.72, far.body, mul(sp.fin, 0.55), mul(sp.fin, 0.8));
      leg(c, far, at(S, 0.45), 0.15);
      leg(c, far, at(S, 0.69), 0.14);
      // tail tip: a carved spade
      P(c, dk, e.x - 0.015, e.y + 0.02, e.x - 0.075, e.y - 0.05, e.x - 0.01, e.y - 0.13, e.x + 0.065, e.y - 0.07, e.x + 0.02, e.y + 0.02);
      P(c, sp.body, e.x - 0.01, e.y + 0.005, e.x - 0.055, e.y - 0.05, e.x - 0.01, e.y - 0.108, e.x + 0.02, e.y - 0.05);
      spikes(c, S, 0.06, 0.96, 19, u => 0.075 * (1 - u * 0.5), mul(sp.top, 0.8), { w: 0.022, tip: '#c8c4d0', lean: 0.8 });
      flesh(c, S, sp);
      // carved belly rings
      for (let i = 0; i < 26; i++) {
        const p = at(S, 0.08 + i * 0.034);
        const a = off(p, -0.98);
        const b = off(p, -0.42);
        line(c, rgba(dk, 0.55), 0.007, a[0], a[1], (a[0] + b[0]) / 2 + 0.012, (a[1] + b[1]) / 2, b[0], b[1]);
      }
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      // weathered stone: pits, pale lichen, soot
      for (let i = 0; i < 90; i++) {
        const q = off(at(S, ((i * 37) % 98) / 100), -0.95 + ((i * 61) % 190) / 100);
        dot(c, q[0], q[1], 0.004 + (i % 4) * 0.0024, 0.0035 + (i % 3) * 0.002, i % 3 ? rgba(dk, 0.45) : 'rgba(255,255,255,.4)');
      }
      for (let i = 0; i < 11; i++) {
        const q = off(at(S, 0.12 + ((i * 29) % 80) / 100), 0.35 + ((i * 17) % 60) / 100);
        for (let k = 0; k < 4; k++) dot(c, q[0] + Math.cos(k * 1.7 + i) * 0.018, q[1] + Math.sin(k * 1.7 + i) * 0.012, 0.018, 0.012, rgba(k % 2 ? '#7aa84a' : '#4f8238', 0.62));
      }
      c.restore();
      // cracks, the flood glowing inside
      [[0.24, 0.5, 1], [0.38, 0.35, -1], [0.5, 0.6, 1], [0.62, 0.2, -1], [0.76, 0.5, 1]].forEach(([t, k, d], i) => {
        const p = at(S, t);
        const [x, y] = off(p, k);
        const pts = [[x, y], [x + 0.022, y + 0.03 * d], [x + 0.008, y + 0.055 * d], [x + 0.036, y + 0.088 * d]];
        c.lineJoin = 'miter';
        [[0.018, dk], [0.008, sp.eye]].forEach(([w, q]) => {
          c.strokeStyle = q;
          c.lineWidth = w * (1 - i * 0.07);
          c.beginPath();
          pts.forEach(q2 => c.lineTo(...q2));
          c.stroke();
        });
        lamp(c, x + 0.015, y + 0.04 * d, 0.06, sp.eye);
      });
      c.lineJoin = 'round';
      shine(c, S, 0.4, 0.03, 0.9, 0.66);
      batWing(c, 0.0, 0.02, 0.98, 0.04, sp.body, mul(sp.fin, 0.8), sp.fin);
      leg(c, sp, at(S, 0.38), 0.175);
      leg(c, sp, at(S, 0.62), 0.165);
      // the flood it spits
      const J = through([[-0.53, -0.14, 0.026], [-0.63, -0.11, 0.036], [-0.705, 0.0, 0.045], [-0.735, 0.16, 0.05], [-0.73, 0.32, 0.055]], 40);
      [[1, '#2a78c8', 0.95], [0.72, '#5ab8f0', 0.9], [0.36, '#dff6ff', 0.95]].forEach(([k, q, a]) => {
        strip(c, J, -k, k);
        c.fillStyle = rgba(q, a);
        c.fill();
      });
      [[-0.68, -0.13, 0.014], [-0.75, -0.06, 0.012], [-0.64, 0.1, 0.014], [-0.63, 0.22, 0.012], [-0.6, 0.33, 0.018], [-0.55, 0.28, 0.011]].forEach(([x, y, r]) => {
        dot(c, x, y, r, r * 1.2, '#8ad4ff');
        dot(c, x - r * 0.3, y - r * 0.4, r * 0.3, r * 0.3, '#ffffff');
      });
      // head: a carved grotesque
      c.save();
      c.translate(-0.35, -0.225);
      c.rotate(-0.1);
      c.scale(0.25, 0.2);
      // far ear and horn
      const hornAt = (x, y, k, q) => {
        c.save();
        c.translate(x, y);
        c.scale(k, k);
        const N = through([[0, 0, 0.12], [0.12, -0.34, 0.105], [0.42, -0.5, 0.08], [0.72, -0.36, 0.05], [0.8, -0.1, 0.012]], 40);
        strip(c, N, -1, 1);
        c.fillStyle = grad(c, 0, 0, 0.7, -0.4, mul(q, 0.7), q);
        c.fill();
        for (let i = 1; i < 8; i++) {
          const a = off(at(N, i * 0.11), 1);
          const b = off(at(N, i * 0.11), -1);
          line(c, 'rgba(40,30,40,.4)', 0.03, a[0], a[1], (a[0] + b[0]) / 2 + 0.03, (a[1] + b[1]) / 2, b[0], b[1]);
        }
        c.restore();
      };
      hornAt(-0.02, -0.42, 0.85, '#8a8494');
      // mouth
      P(c, '#1c2c4a', -0.98, -0.1, -0.1, 0.0, -0.05, 0.32, -0.82, 0.62);
      P(c, '#6ac0f4', -0.96, 0.06, -0.3, 0.08, -0.3, 0.26, -0.86, 0.5);
      // jaw
      c.fillStyle = grad(c, 0, 0.2, 0, 0.8, sp.body, mul(sp.body, 0.7));
      c.beginPath();
      c.moveTo(0.22, 0.1);
      c.quadraticCurveTo(-0.3, 0.26, -0.72, 0.5);
      c.quadraticCurveTo(-0.95, 0.52, -0.92, 0.68);
      c.quadraticCurveTo(-0.85, 0.84, -0.6, 0.78);
      c.quadraticCurveTo(-0.1, 0.72, 0.3, 0.42);
      c.fill();
      fangs(c, -0.86, 0.55, -0.28, 0.28, 5, 0.2, -1, 0);
      [[-0.66, 0.78], [-0.46, 0.76], [-0.26, 0.68]].forEach(([x, y]) => P(c, mul(sp.body, 0.8), x - 0.08, y - 0.03, x + 0.02, y + 0.2, x + 0.1, y - 0.05));
      // skull: a snub nose, heavy brow, cheekbones
      c.fillStyle = grad(c, -0.2, -0.6, -0.1, 0.35, mul(sp.body, 1.18), sp.body, mul(sp.body, 0.68));
      c.beginPath();
      c.moveTo(0.34, 0.34);
      c.quadraticCurveTo(0.02, 0.26, -0.14, 0.12);
      c.quadraticCurveTo(-0.55, 0.08, -0.98, 0.0);
      c.quadraticCurveTo(-1.16, -0.1, -1.06, -0.3);
      c.quadraticCurveTo(-0.98, -0.46, -0.78, -0.36);
      c.quadraticCurveTo(-0.66, -0.28, -0.56, -0.42);
      c.quadraticCurveTo(-0.42, -0.68, -0.08, -0.6);
      c.quadraticCurveTo(0.24, -0.54, 0.36, -0.2);
      c.closePath();
      c.fill();
      dot(c, -0.95, -0.24, 0.07, 0.055, '#241c30');
      line(c, 'rgba(255,255,255,.45)', 0.035, -1.0, -0.36, -0.82, -0.4, -0.7, -0.32);
      [0, 1, 2].forEach(i => line(c, rgba(dk, 0.7), 0.026, -0.82 + i * 0.09, -0.29, -0.79 + i * 0.09, -0.2, -0.86 + i * 0.09, -0.1)); // snarl
      fangs(c, -1.0, -0.01, -0.2, 0.1, 6, 0.21, 1, 0);
      line(c, dk, 0.035, -1.0, -0.02, -0.5, 0.06, -0.12, 0.13);
      line(c, rgba(dk, 0.7), 0.03, -0.12, 0.12, 0.04, 0.0, 0.02, -0.18);
      // pointed ear
      P(c, mul(sp.body, 0.72), 0.06, -0.3, 0.62, -0.42, 0.98, -0.72, 0.8, -0.16, 0.3, 0.08);
      P(c, '#a86a80', 0.2, -0.24, 0.62, -0.32, 0.84, -0.54, 0.68, -0.18, 0.34, -0.02);
      hornAt(-0.16, -0.5, 1, '#b8b2be');
      eye(c, -0.42, -0.25, 0.12, sp.eye, true, dk);
      dot(c, 0.1, 0.1, 0.1, 0.06, 'rgba(110,158,70,.7)');
      dot(c, 0.0, -0.5, 0.12, 0.05, 'rgba(110,158,70,.75)');
      c.restore();
      // the river rises around it
      if (!flat()) [[0.0, 0.335, 0.62, 0.9], [0.06, 0.365, 0.5, 0.6]].forEach(([x, y, r, a], i) => {
        c.strokeStyle = `rgba(150,214,255,${a})`;
        c.lineWidth = 0.014 - i * 0.004;
        c.beginPath();
        for (let q = 0; q <= 40; q++) c.lineTo(x - r + (q / 40) * r * 2, y + Math.sin(q * 0.9 + i) * 0.012);
        c.stroke();
      });
    }

    // ------------------------------------------------------------ Santorini: food, clay, whitewash
    function feta(c, sp) {
      puff(c, sp, 0.86, 0, 0.055, () => {
        [[0.16, -0.16, 0.022], [0.2, -0.02, 0.016], [0.06, -0.19, 0.014], [0.12, 0.19, 0.02], [-0.2, 0.18, 0.016], [-0.02, 0.2, 0.011]].forEach(([x, y, r]) => {
          dot(c, x, y, r * 1.2, r, '#d4dcec');
          dot(c, x + r * 0.2, y + r * 0.25, r * 0.9, r * 0.7, '#f8fbff');
        });
        // olive oil runs down the corner, oregano
        c.fillStyle = 'rgba(232,196,40,.8)';
        c.beginPath();
        c.moveTo(-0.27, -0.2);
        c.quadraticCurveTo(-0.27, -0.27, -0.2, -0.265);
        c.lineTo(0.25, -0.265);
        c.quadraticCurveTo(0.275, -0.25, 0.27, -0.12);
        c.quadraticCurveTo(0.25, -0.02, 0.225, -0.12);
        c.quadraticCurveTo(0.2, -0.2, 0.15, -0.17);
        c.quadraticCurveTo(0.11, -0.05, 0.08, -0.17);
        c.quadraticCurveTo(-0.05, -0.22, -0.2, -0.17);
        c.quadraticCurveTo(-0.25, -0.12, -0.27, -0.2);
        c.fill();
        for (let i = 0; i < 16; i++) dot(c, -0.24 + ((i * 41) % 49) / 100, -0.24 + ((i * 17) % 9) / 100, 0.009, 0.005, i % 2 ? '#3a7a2a' : '#6aa04a');
      });
      // a tomato slice, a black olive and a leaf on top
      dot(c, -0.08, -0.205, 0.13, 0.034, '#b81e2a');
      dot(c, -0.08, -0.215, 0.125, 0.03, '#ff5a4a');
      [-0.05, 0, 0.05].forEach(x => dot(c, -0.08 + x, -0.217, 0.016, 0.011, '#ffc88a'));
      dot(c, -0.07, -0.275, 0.066, 0.055, '#3a2444');
      dot(c, -0.095, -0.295, 0.02, 0.012, 'rgba(255,255,255,.7)');
      dot(c, -0.045, -0.282, 0.017, 0.015, '#d8343a');
      [[0.05, -0.27, -0.45], [0.1, -0.235, -0.1]].forEach(([x, y, a]) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        dot(c, 0.05, 0, 0.066, 0.022, '#4a9a3a');
        line(c, '#a8e08a', 0.005, 0, 0, 0.05, 0, 0.1, 0);
        c.restore();
      });
    }
    function olive(c, sp) {
      puff(c, sp, 1, 0, 0.04, () => {
        // the red pepper in its end, a sprig on its head
        dot(c, 0.235, -0.03, 0.045, 0.062, '#4a6a1a');
        dot(c, 0.242, -0.03, 0.036, 0.052, '#e8382e');
        dot(c, 0.236, -0.05, 0.012, 0.014, 'rgba(255,255,255,.7)');
        line(c, '#7a5a2a', 0.016, -0.02, -0.25, 0.08, -0.36, 0.24, -0.36);
        [[0.02, -0.3, -2.5, 0.13], [0.05, -0.325, -0.1, 0.13], [0.11, -0.35, -2.8, 0.13], [0.15, -0.355, 0.35, 0.13], [0.23, -0.36, -0.35, 0.13]].forEach(([x, y, a, l], i) => {
          c.save();
          c.translate(x, y);
          c.rotate(a);
          dot(c, l / 2, 0, l / 2, 0.024, i % 2 ? '#8ab86a' : '#5a8a44');
          line(c, 'rgba(255,255,255,.5)', 0.005, 0.01, 0, l / 2, 0, l * 0.92, 0);
          c.restore();
        });
      });
    }
    function amphora(c, sp) {
      const ink = '#2a1712';
      const body = c.createRadialGradient(-0.1, -0.05, 0.02, 0, 0.05, 0.34);
      body.addColorStop(0, '#ffc08a');
      body.addColorStop(0.5, sp.body);
      body.addColorStop(1, sp.top);
      fan(c, 0.2, 0.08, -0.9, 0.95, 0.27, sp.fin, { n: 8, tip: sp.tip, ta: 1, notch: 0.25 });
      // handles
      [-1, 1].forEach(d => {
        line(c, sp.top, 0.05, d * 0.075, -0.285, d * 0.25, -0.31, d * 0.215, -0.1);
        line(c, sp.body, 0.03, d * 0.075, -0.285, d * 0.25, -0.31, d * 0.215, -0.1);
      });
      const path = () => {
        c.beginPath();
        c.moveTo(-0.085, -0.3);
        c.bezierCurveTo(-0.075, -0.2, -0.1, -0.19, -0.17, -0.15);
        c.bezierCurveTo(-0.36, -0.05, -0.29, 0.24, -0.075, 0.33);
        c.lineTo(0.075, 0.33);
        c.bezierCurveTo(0.29, 0.24, 0.36, -0.05, 0.17, -0.15);
        c.bezierCurveTo(0.1, -0.19, 0.075, -0.2, 0.085, -0.3);
        c.closePath();
      };
      P(c, sp.top, -0.06, 0.32, 0.06, 0.32, 0.1, 0.38, -0.1, 0.38);
      path();
      c.fillStyle = body;
      c.fill();
      c.save();
      path();
      c.clip();
      c.fillStyle = ink;
      c.fillRect(-0.3, -0.31, 0.6, 0.075);
      c.fillRect(-0.4, 0.3, 0.8, 0.1);
      // tongues on the shoulder, a key pattern, waves
      for (let i = 0; i < 13; i++) P(c, ink, -0.2 + i * 0.033, -0.19, -0.184 + i * 0.033, -0.19, -0.192 + i * 0.033, -0.125);
      [0.125, 0.205].forEach(y => line(c, ink, 0.01, -0.35, y, 0, y + 0.012, 0.35, y));
      c.strokeStyle = ink;
      c.lineWidth = 0.011;
      for (let i = 0; i < 10; i++) {
        const x = -0.31 + i * 0.064;
        const y = 0.142;
        c.beginPath();
        [[0, 0.052], [0, 0], [0.044, 0], [0.044, 0.036], [0.02, 0.036], [0.02, 0.019]].forEach(([a, b]) => c.lineTo(x + a, y + b + 0.005));
        c.stroke();
      }
      for (let i = 0; i < 8; i++) line(c, ink, 0.013, -0.24 + i * 0.062, 0.265, -0.21 + i * 0.062, 0.215, -0.185 + i * 0.062, 0.25);
      // a tiny painted octopus on the flank
      dot(c, 0.16, -0.045, 0.036, 0.034, ink);
      [-1, 0, 1].forEach(d => line(c, ink, 0.01, 0.16 + d * 0.018, -0.02, 0.16 + d * 0.05, 0.03, 0.16 + d * 0.06, 0.065));
      [-0.012, 0.012].forEach(d => dot(c, 0.16 + d, -0.045, 0.006, 0.006, '#ffd0a0'));
      const g = c.createLinearGradient(-0.3, 0, 0.3, 0);
      g.addColorStop(0, 'rgba(255,240,210,.28)');
      g.addColorStop(0.4, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(60,16,10,.45)');
      c.fillStyle = g;
      c.fillRect(-0.4, -0.35, 0.8, 0.75);
      c.restore();
      dot(c, 0, -0.302, 0.115, 0.03, ink);
      dot(c, 0, -0.31, 0.112, 0.028, sp.body);
      dot(c, 0, -0.312, 0.085, 0.018, '#5a2412');
      dot(c, -0.2, -0.07, 0.03, 0.06, 'rgba(255,255,255,.35)');
      face(c, sp.face, -0.07, 0.0, 0.98);
      c.save();
      c.translate(0.12, 0.09);
      c.rotate(0.4);
      dot(c, 0.045, 0, 0.07, 0.036, sp.fin);
      c.restore();
    }
    function domefish(c, sp) {
      puff(c, sp, 0.84, 0, 0.065, () => {
        // little blue shutters and a lit doorway on the flank
        [[0.1, -0.1], [0.19, -0.06]].forEach(([x, y]) => {
          c.fillStyle = '#1656c8';
          c.beginPath();
          c.moveTo(x - 0.024, y + 0.045);
          c.lineTo(x - 0.024, y - 0.01);
          c.arc(x, y - 0.01, 0.024, Math.PI, 0);
          c.lineTo(x + 0.024, y + 0.045);
          c.fill();
          line(c, 'rgba(255,255,255,.7)', 0.006, x, y - 0.03, x, y, x, y + 0.045);
        });
        // drum and dome
        c.fillStyle = grad(c, -0.2, 0, 0.2, 0, '#ffffff', '#f0f6ff', '#b8cce8');
        c.fillRect(-0.2, -0.27, 0.4, 0.075);
        [-0.14, -0.07, 0, 0.07, 0.14].forEach(x => dot(c, x, -0.232, 0.014, 0.024, '#2a5ac0'));
        const g = c.createRadialGradient(-0.08, -0.4, 0.01, 0, -0.29, 0.22);
        g.addColorStop(0, '#c8e8ff');
        g.addColorStop(0.3, '#4aa0ff');
        g.addColorStop(1, '#1248b0');
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(-0.205, -0.27);
        c.bezierCurveTo(-0.215, -0.52, 0.215, -0.52, 0.205, -0.27);
        c.quadraticCurveTo(0, -0.245, -0.205, -0.27);
        c.fill();
        [-0.09, 0, 0.09].forEach(x => line(c, 'rgba(255,255,255,.28)', 0.007, x * 1.5, -0.262, x * 1.3, -0.4, 0, -0.455));
        line(c, '#ffffff', 0.026, -0.21, -0.268, 0, -0.245, 0.21, -0.268);
        dot(c, 0, -0.468, 0.03, 0.028, '#ffffff');
        dot(c, 0, -0.505, 0.014, 0.016, '#ffd86a');
        // bougainvillea round the back
        [[0.24, 0.11], [0.2, 0.16], [0.26, 0.05], [0.15, 0.2], [0.21, 0.09], [0.1, 0.225]].forEach(([x, y], i) => flower(c, x, y, 0.036, i % 2 ? '#ff5aa8' : '#e02a88', '#fff2a0', i));
      });
    }
    function millfish(c, sp) {
      const X = 0.06;
      const Y = -0.03;
      // eight canvas sails on long spokes, standing out all round the body
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU + 0.2;
        const p = (r, d = 0) => [X + Math.cos(a + d) * r, Y + Math.sin(a + d) * r * 0.93];
        P(c, grad(c, ...p(0.2), ...p(0.39), '#d8e4f4', '#ffffff'), ...p(0.12), ...p(0.385), ...p(0.36, 0.44), ...p(0.16, 0.5));
        [0.27, 0.325].forEach(r => line(c, 'rgba(70,100,160,.45)', 0.006, ...p(r), ...p(r, 0.22), ...p(r * 0.96, 0.44)));
        line(c, '#e8505a', 0.013, ...p(0.378, 0.02), ...p(0.375, 0.22), ...p(0.355, 0.42));
        line(c, '#7a5232', 0.019, ...p(0.1), ...p(0.2), ...p(0.395));
      }
      puff(c, sp, 0.8, -0.05, 0.06, () => {
        // thatched cap
        c.fillStyle = grad(c, 0, -0.5, 0, -0.18, '#f0c878', '#9a6a34');
        c.beginPath();
        c.moveTo(-0.3, -0.15);
        c.quadraticCurveTo(-0.13, -0.33, -0.02, -0.48);
        c.quadraticCurveTo(0.09, -0.33, 0.27, -0.15);
        c.quadraticCurveTo(-0.01, -0.225, -0.3, -0.15);
        c.fill();
        for (let i = 0; i < 11; i++) line(c, i % 2 ? 'rgba(110,66,20,.5)' : 'rgba(255,236,170,.6)', 0.008, -0.26 + i * 0.05, -0.175 - Math.sin((i / 10) * Math.PI) * 0.03, -0.12 + i * 0.021, -0.32, -0.02, -0.46);
        dot(c, -0.02, -0.48, 0.024, 0.024, '#e8505a');
        c.fillStyle = '#2a6ad8';
        c.beginPath();
        c.moveTo(0.13, 0.03);
        c.lineTo(0.13, -0.06);
        c.arc(0.165, -0.06, 0.035, Math.PI, 0);
        c.lineTo(0.2, 0.03);
        c.fill();
      });
    }
    function volcano(c, sp) {
      // ash and sparks first
      if (!flat()) [[0.02, -0.33, 0.1], [0.12, -0.36, 0.09], [-0.08, -0.35, 0.075], [0.22, -0.33, 0.07]].forEach(([x, y, r], i) => {
        dot(c, x, y, r, r * 0.62, rgba(i % 2 ? '#6a5a70' : '#8a7a90', 0.8));
        dot(c, x - r * 0.2, y - r * 0.15, r * 0.6, r * 0.34, rgba('#c8b8c8', 0.6));
      });
      lamp(c, 0.02, -0.26, 0.24, '#ff7a2a');
      puff(c, sp, 0.96, 0, 0.09, () => {
        // the cone and its burning lake
        P(c, mul(sp.top, 0.9), -0.21, -0.17, -0.1, -0.345, 0.14, -0.345, 0.24, -0.15, 0.0, -0.2);
        P(c, sp.body, -0.19, -0.18, -0.09, -0.335, 0.0, -0.335, -0.02, -0.2);
        dot(c, 0.02, -0.345, 0.12, 0.03, '#ff5a1a');
        dot(c, 0.02, -0.348, 0.09, 0.02, '#ffd85a');
        // lava down the flanks
        const run = (q, w) => [[0.07, -0.34, 0.12, -0.24, 0.1, -0.14, 0.15, -0.02, 0.2, 0.08], [0.0, -0.34, 0.02, -0.27, 0.03, -0.2, 0.04, -0.15, 0.03, -0.115], [0.12, -0.335, 0.22, -0.24, 0.235, -0.13, 0.25, -0.06, 0.27, 0.0], [-0.06, -0.335, -0.13, -0.27, -0.17, -0.19, -0.2, -0.16, -0.225, -0.12]].forEach(p => line(c, q, w, ...p));
        run('#b8280e', 0.04);
        run('#ff7a1a', 0.026);
        run('#ffe27a', 0.01);
        // hot cracks
        [[[0.05, 0.16], [0.1, 0.13], [0.13, 0.19], [0.19, 0.16]], [[-0.22, 0.12], [-0.17, 0.16], [-0.13, 0.15], [-0.09, 0.21]], [[0.02, 0.05], [0.06, 0.07], [0.07, 0.03]]].forEach(p => {
          [[0.02, '#e0400e'], [0.008, '#ffd86a']].forEach(([w, q]) => {
            c.strokeStyle = q;
            c.lineWidth = w;
            c.beginPath();
            p.forEach(v => c.lineTo(...v));
            c.stroke();
          });
        });
        [[-0.05, -0.25], [0.2, 0.2], [-0.1, 0.24], [0.27, 0.05]].forEach(([x, y]) => dot(c, x, y, 0.018, 0.012, rgba('#1a1020', 0.45)));
      });
      [[-0.2, -0.31], [0.28, -0.25], [-0.3, -0.2], [0.36, -0.36], [0.1, -0.385]].forEach(([x, y], i) => {
        lamp(c, x, y, 0.05, '#ff8a2a');
        dot(c, x, y, 0.011 + (i % 2) * 0.005, 0.011 + (i % 2) * 0.005, '#ffc84a');
      });
    }

    // ------------------------------------------------------------ Santorini legends
    // the hippocampus that draws Poseidon's chariot: white horse, sea-green mane, a curling gilded tail
    function hippocampus(c, sp) {
      c.save();
      c.translate(0.15, 0);
      const S = through([[-0.2, -0.05, 0.1], [-0.15, 0.06, 0.126], [-0.18, 0.17, 0.097], [-0.17, 0.26, 0.067], [-0.09, 0.32, 0.048], [0.02, 0.312, 0.037], [0.075, 0.23, 0.027], [0.015, 0.18, 0.018], [-0.03, 0.215, 0.01]], 140);
      const N = through([[-0.33, -0.235, 0.05], [-0.235, -0.205, 0.075], [-0.175, -0.09, 0.1], [-0.175, 0.03, 0.12]], 50);
      // a great fin like a wing on the back, a small one by the curl
      fan(c, -0.1, 0.02, -0.75, 0.62, u => 0.44 + 0.06 * Math.sin(u * Math.PI), mul(sp.fin, 0.82), { n: 10, tip: sp.tip, notch: 0.24, ta: 0.8, root: 0.08, bend: 0.2 });
      fan(c, 0.04, 0.3, -0.5, 0.9, 0.17, sp.fin, { n: 6, tip: sp.tip, notch: 0.28, ta: 0.85, root: 0.04 });
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.3, t1: 0.98, rows: 6, a: 0.75, lit: 0.6, fill: '#ffe08a' });
      flesh(c, N, sp);
      // the ringed belly of a seahorse
      for (let i = 0; i < 9; i++) {
        const p = at(S, 0.05 + i * 0.045);
        line(c, rgba(sp.scales, 0.4), 0.008, ...off(p, 0.1), p.x - p.w * 0.45, p.y + p.w * 0.14, ...off(p, -0.95));
      }
      fan(c, -0.17, 0.06, 1.5, 2.7, 0.15, sp.fin, { n: 6, tip: sp.tip, notch: 0.24, ta: 0.95, root: 0.03 });
      // mane of foam
      [[0.0, -0.6, 0.26], [0.18, -0.36, 0.32], [0.38, -0.12, 0.34], [0.58, 0.08, 0.31], [0.8, 0.28, 0.26]].forEach(([t, a, l], i) => {
        const p = off(at(N, t), 0.85);
        veil(c, p[0], p[1], a, l, 0.055, i % 2 ? '#e8ffff' : sp.fin, { ph: i * 1.4, tip: i % 2 ? '#a8f0f0' : sp.tip, a: 0.95, end: 0.25, lines: 2, amp: 0.13 });
      });
      // golden collar set with a sapphire
      strip(c, N, -1.02, 1.02, 0.7, 0.8);
      c.fillStyle = grad(c, -0.3, 0, -0.05, 0, '#fff0a8', '#ffc83a', '#b8741a');
      c.fill();
      for (let i = 0; i < 5; i++) {
        const q = off(at(N, 0.75), -0.8 + i * 0.4);
        dot(c, q[0], q[1], 0.013, 0.013, i % 2 ? '#ff6a5a' : '#2a7ae8');
      }
      // head
      c.save();
      c.translate(-0.33, -0.235);
      c.rotate(-0.55);
      c.scale(0.25, 0.25);
      [[0.18, -0.24, 0.22, -0.6], [0.36, -0.2, 0.48, -0.52]].forEach(([x, y, X, Y]) => {
        P(c, mul(sp.body, 0.82), x - 0.1, y + 0.06, X, Y, x + 0.12, y + 0.08);
        P(c, '#ffc8c8', x - 0.03, y + 0.04, X - 0.01, Y + 0.14, x + 0.06, y + 0.06);
      });
      c.fillStyle = grad(c, 0, -0.35, 0, 0.35, '#ffffff', sp.body, mul(sp.body, 0.8));
      c.beginPath();
      c.moveTo(0.42, -0.22);
      c.quadraticCurveTo(0.1, -0.34, -0.25, -0.2);
      c.quadraticCurveTo(-0.6, -0.1, -0.92, -0.13);
      c.quadraticCurveTo(-1.12, -0.08, -1.08, 0.1);
      c.quadraticCurveTo(-1.02, 0.24, -0.82, 0.2);
      c.quadraticCurveTo(-0.5, 0.17, -0.3, 0.26);
      c.quadraticCurveTo(0.0, 0.42, 0.3, 0.3);
      c.closePath();
      c.fill();
      dot(c, -0.94, 0.05, 0.14, 0.12, 'rgba(255,190,190,.45)');
      dot(c, -0.99, -0.02, 0.04, 0.03, '#5a4a6a');
      line(c, '#5a4a6a', 0.026, -1.03, 0.13, -0.9, 0.13, -0.78, 0.07);
      dot(c, -0.14, -0.03, 0.105, 0.105, '#1c2a4a');
      dot(c, -0.14, 0.02, 0.07, 0.05, '#2a9ae0');
      dot(c, -0.18, -0.07, 0.038, 0.04, '#ffffff');
      line(c, '#1c2a4a', 0.035, -0.28, -0.08, -0.16, -0.18, 0.0, -0.1);
      // bridle
      line(c, '#d8941a', 0.055, -0.66, -0.14, -0.6, 0.04, -0.66, 0.2);
      line(c, '#ffd86a', 0.03, -0.66, -0.14, -0.6, 0.04, -0.66, 0.2);
      line(c, '#ffd86a', 0.035, -0.63, 0.02, -0.2, 0.2, 0.22, 0.02);
      line(c, '#ffd86a', 0.035, 0.22, 0.3, 0.26, 0.0, 0.16, -0.27);
      dot(c, 0.23, 0.03, 0.05, 0.05, '#ff6a5a');
      c.restore();
      veil(c, -0.3, -0.31, 0.25, 0.17, 0.035, '#e8ffff', { ph: 2, tip: sp.fin, a: 1, end: 0.5 });
      crown(c, -0.262, -0.338, 0.042, 0.1);
      c.restore();
      sparks(c, [[-0.6, -0.28, 0.034], [0.2, -0.32, 0.034], [0.68, 0.2, 0.032], [-0.02, 0.34, 0.028], [-0.62, 0.04, 0.026]], sp.aura);
    }
    // Apollo came to his island as a dolphin: gold, crowned with laurel, the sun behind him
    function apollo(c, sp) {
      if (!flat()) {
        lamp(c, -0.06, -0.08, 0.5, '#ffd86a');
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * TAU + 0.08;
          const R = i % 2 ? 0.31 : 0.385;
          const q = (r, d) => [-0.03 + Math.cos(a + d) * r, 0.0 + Math.sin(a + d) * r];
          P(c, rgba(i % 2 ? '#ffb83a' : '#ffe48a', 0.85), ...q(0.2, -0.08), ...q(R, 0), ...q(0.2, 0.08));
        }
        c.strokeStyle = '#fff2b0';
        c.lineWidth = 0.012;
        c.beginPath();
        c.arc(-0.03, 0, 0.215, 0, TAU);
        c.stroke();
        dot(c, -0.03, 0, 0.205, 0.205, 'rgba(255,196,70,.5)');
      }
      PAINT.dolphin(c, sp);
      const S = spine(t => [-0.42 + t * 0.92, 0.03 - 0.085 * Math.sin(t * Math.PI * 0.95 + 0.12), 0.115 * prof([[0, 0.45], [0.05, 0.75], [0.18, 1], [0.38, 1.02], [0.68, 0.58], [0.92, 0.2], [1, 0.16]], t)]);
      // a running wave along the flank, as on the old palace walls
      c.lineWidth = 0.011;
      c.strokeStyle = '#2a6ad8';
      for (let i = 0; i < 9; i++) {
        const p = at(S, 0.3 + i * 0.062);
        const [x, y] = off(p, -0.1);
        const r = 0.021 * (1 - i * 0.05);
        c.beginPath();
        c.arc(x, y, r, 0.6, TAU * 0.95);
        c.quadraticCurveTo(x + r * 1.3, y + r * 1.7, x + r * 2.4, y + r * 1.1);
        c.stroke();
      }
      // laurel wreath
      const w0 = at(S, 0.16);
      const a0 = off(w0, 0.98);
      const b0 = off(w0, -0.55);
      for (let i = 0; i < 8; i++) {
        const u = i / 7;
        const x = a0[0] + (b0[0] - a0[0]) * u + 0.035 * Math.sin(u * Math.PI);
        const y = a0[1] + (b0[1] - a0[1]) * u;
        [-1, 1].forEach(d => {
          c.save();
          c.translate(x, y);
          c.rotate(-1.35 + d * 0.62 + u * 0.4);
          dot(c, 0.032, 0, 0.036, 0.013, i % 2 ? '#5aa83a' : '#3a8a34');
          line(c, 'rgba(230,255,190,.7)', 0.004, 0.004, 0, 0.03, 0, 0.06, 0);
          c.restore();
        });
        if (i % 3 === 1) dot(c, x, y, 0.011, 0.011, '#ffd23a');
      }
      sparks(c, [[-0.58, -0.22, 0.036], [0.36, -0.3, 0.036], [0.62, 0.22, 0.03], [-0.24, 0.33, 0.03]], '#ffe08a');
    }


    // ------------------------------------------------------------ true species: one painter, each fish by its field marks
    // smooth curve through [[t, v], ...] with real slopes, so an outline has no steps
    const curve = (T, t) => {
      let i = 1;
      while (i < T.length - 1 && t > T[i][0]) i++;
      const sl = j => {
        const a = T[Math.max(0, j - 1)];
        const b = T[Math.min(T.length - 1, j + 1)];
        return (b[1] - a[1]) / (b[0] - a[0] || 1);
      };
      const [a, va] = T[i - 1];
      const [b, vb] = T[i];
      const d = b - a;
      const u = Math.max(0, Math.min(1, (t - a) / d));
      const q = u * u;
      const w = q * u;
      return (2 * w - 3 * q + 1) * va + (w - 2 * q + u) * d * sl(i - 1) + (3 * q - 2 * w) * vb + (w - q) * d * sl(i);
    };
    const times = (T, f) => T.map(([t, v]) => [t, v * f]);
    // a fin on the back (side 1) or belly (-1). h = [[u, height]], spiny: pointed spines with the skin cut between them
    function finOn(c, S, side, f, sp) {
      const N = 72;
      const n = f.n || 10;
      const lean = f.lean == null ? 0.55 : f.lean;
      const lo = [];
      const hi = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const p = at(S, f.a + (f.b - f.a) * u);
        const [x, y] = off(p, side * 0.9);
        const H = Math.max(0.004, curve(f.h, u)) * (f.spiny ? 1 - 0.22 * Math.abs(Math.sin(u * n * Math.PI)) : 1);
        lo.push([x, y]);
        hi.push([x + p.nx * side * H + p.tx * H * lean, y + p.ny * side * H + p.ty * H * lean]);
      }
      const path = () => {
        c.beginPath();
        lo.forEach(q => c.lineTo(...q));
        for (let i = N; i >= 0; i--) c.lineTo(...hi[i]);
        c.closePath();
      };
      const m = N >> 2;
      const col = f.col || sp.fin;
      const tip = f.tip || sp.tip || col;
      path();
      c.fillStyle = grad(c, lo[m][0], lo[m][1], hi[m][0], hi[m][1], col, col, tip);
      c.fill();
      c.save();
      path();
      c.clip();
      const P0 = (u, v) => {
        const i = Math.round(u * N);
        return [lo[i][0] + (hi[i][0] - lo[i][0]) * v, lo[i][1] + (hi[i][1] - lo[i][1]) * v];
      };
      (f.rows || []).forEach(v => {
        for (let i = 0; i < n; i++) dot(c, ...P0((i + 0.5) / n, v), 0.0085, 0.0085, rgba(f.dots, 0.85));
      });
      if (f.blot) dot(c, ...P0(f.blot[0], f.blot[1]), f.blot[2], f.blot[2] * 0.9, f.blot[3] || '#14141c');
      if (f.edge) {
        c.strokeStyle = f.edge;
        c.lineWidth = 0.02;
        c.beginPath();
        hi.forEach(q => c.lineTo(...q));
        c.stroke();
      }
      c.restore();
      c.strokeStyle = f.spiny ? rgba(f.ray || '#ffffff', 0.6) : rgba(mul(col, 0.5), 0.42);
      c.lineWidth = f.spiny ? 0.007 : 0.0045;
      c.beginPath();
      for (let i = 0; i <= n; i++) {
        const k = Math.round((i / n) * N);
        c.moveTo(...lo[k]);
        c.lineTo(...hi[k]);
      }
      c.stroke();
    }
    // l long, h half its spread, n how deep the fork (0 = straight, below 0 = rounded), low = the lower lobe against the upper
    function tailOf(c, e, T, sp) {
      const { l, h: hh, n = 0.5, low = 1 } = T;
      const w = e.w * 0.92;
      const x = e.x - 0.02;
      const col = T.col || sp.fin;
      const tip = T.tip || sp.tip || col;
      const path = () => {
        c.beginPath();
        c.moveTo(x, e.y - w);
        if (n < 0) {
          c.quadraticCurveTo(x + l * 0.34, e.y - w - (hh - w) * 0.55, x + l * 0.7, e.y - hh);
          c.quadraticCurveTo(x + l * 1.05, e.y - hh * 0.8, x + l, e.y);
          c.quadraticCurveTo(x + l * 1.05, e.y + hh * 0.8, x + l * 0.7, e.y + hh);
          c.quadraticCurveTo(x + l * 0.34, e.y + w + (hh - w) * 0.55, x, e.y + w);
        } else {
          c.quadraticCurveTo(x + l * 0.42, e.y - w - hh * 0.5, x + l, e.y - hh);
          c.quadraticCurveTo(x + l * (1 - n * 0.35), e.y - hh * 0.42, x + l * (1 - n), e.y);
          c.quadraticCurveTo(x + l * (1 - n * 0.35), e.y + hh * low * 0.42, x + l * low, e.y + hh * low);
          c.quadraticCurveTo(x + l * 0.42, e.y + w + hh * low * 0.5, x, e.y + w);
        }
        c.closePath();
      };
      path();
      c.fillStyle = grad(c, x, 0, x + l, 0, col, col, tip);
      c.fill();
      c.save();
      path();
      c.clip();
      if (T.under) {
        c.fillStyle = grad(c, 0, e.y - hh * 0.3, 0, e.y + hh * 0.5, rgba(T.under, 0), T.under, T.under);
        c.fillRect(x, e.y - hh * 0.3, l * 1.3, hh * 2);
      }
      c.strokeStyle = rgba(mul(col, 0.5), 0.4);
      c.lineWidth = 0.0045;
      c.beginPath();
      for (let i = -6; i <= 6; i++) {
        c.moveTo(x, e.y + (w * i) / 7);
        c.quadraticCurveTo(x + l * 0.45, e.y + (hh * i) / 11, x + l * 1.05, e.y + ((hh * i) / 6) * (i > 0 ? low : 1));
      }
      c.stroke();
      (T.rows || []).forEach(q => {
        for (let i = -4; i <= 4; i++) dot(c, x + l * q + Math.abs(i) * l * 0.05, e.y + ((hh * i) / 5) * (0.35 + q * 0.75), 0.0085, 0.0085, rgba(T.dots, 0.85));
      });
      c.restore();
      if (T.edge) {
        path();
        c.save();
        c.clip();
        c.strokeStyle = T.edge;
        c.lineWidth = T.ew || 0.026;
        if (T.sides) {
          c.beginPath();
          c.moveTo(x, e.y - w);
          c.quadraticCurveTo(x + l * 0.42, e.y - w - hh * 0.5, x + l, e.y - hh);
          c.moveTo(x, e.y + w);
          c.quadraticCurveTo(x + l * 0.42, e.y + w + hh * low * 0.5, x + l * low, e.y + hh * low);
        }
        c.stroke();
        c.restore();
      }
    }
    // a pelvic or breast fin
    function leaf(c, x, y, a, l, w, col, tip) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.fillStyle = grad(c, 0, 0, l, 0, col, col, tip);
      c.beginPath();
      c.moveTo(-0.004, -w * 0.22);
      c.quadraticCurveTo(l * 0.55, -w * 0.62, l, -w * 0.28);
      c.quadraticCurveTo(l * 0.98, w * 0.2, l * 0.7, w * 0.55);
      c.quadraticCurveTo(l * 0.3, w * 0.5, -0.004, w * 0.22);
      c.closePath();
      c.fill();
      c.strokeStyle = rgba(mul(col, 0.5), 0.45);
      c.lineWidth = 0.0045;
      c.beginPath();
      [-0.36, -0.12, 0.12, 0.34].forEach(q => {
        c.moveTo(0, q * w * 0.3);
        c.quadraticCurveTo(l * 0.5, q * w * 0.8, l * (0.96 - Math.max(0, q) * 0.4), q * w);
      });
      c.stroke();
      c.restore();
    }
    const CU = [[0, 0.006], [0.03, 0.03], [0.1, 0.062], [0.22, 0.105], [0.42, 0.135], [0.6, 0.108], [0.8, 0.056], [0.93, 0.034], [1, 0.035]];
    const CL = [[0, 0.01], [0.03, 0.03], [0.12, 0.064], [0.28, 0.1], [0.46, 0.112], [0.64, 0.086], [0.8, 0.045], [0.93, 0.03], [1, 0.031]];
    const HI = [[0, 0.03], [0.12, 0.125], [0.5, 0.085], [1, 0.04]];
    const AF = [[0, 0.02], [0.14, 0.085], [0.6, 0.05], [1, 0.025]];
    // bars and lines along the body: t along, k from back (1) to belly (-1)
    const kLine = (c, S, k, w, col, t0 = 0.16, t1 = 1, wav = 0) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      const n = S.length - 1;
      for (let i = Math.round(t0 * n); i <= Math.round(t1 * n); i++) c.lineTo(...off(S[i], (typeof k === 'function' ? k(i / n) : k) + (wav ? Math.sin(i * 0.9) * wav : 0)));
      c.stroke();
    };
    const barAt = (c, S, t, w, k0, k1, col, sl = 0) => {
      const a = off(at(S, t), k0);
      const b = off(at(S, t + sl), k1);
      const m = off(at(S, t + sl * 0.5), (k0 + k1) / 2);
      P(c, col, a[0] - w * 0.6, a[1], a[0] + w * 0.6, a[1], m[0] + w * 0.62, m[1], b[0] + w * 0.16, b[1], b[0] - w * 0.16, b[1], m[0] - w * 0.62, m[1]);
    };
    const SPEC = {
      // silver, blue-green back, red eye, red belly fins, big scales
      roach: { up: times(CU, 0.96), lo: CL, d: [{ a: 0.45, b: 0.6, h: HI, n: 9, col: '#8a6a5a', tip: '#c8765a' }], an: [{ a: 0.68, b: 0.83, h: AF, n: 9, col: '#e84a24', tip: '#ff9a6a' }], pv: [0.47, 0.105, 0.05], pc: [0.25, 0.1, 0.045, '#d8a080', '#f0c8a8'], tail: { l: 0.2, h: 0.145, n: 0.52, col: '#9a6a58', tip: '#d8805a' }, rows: 8, scale: '#5a7480', eye: [0.105, 0.2, 0.026, '#f0401e'], m: [0.0, 0.004, 0.02, 0.022, 0.034, 0.02] },
      // a slim silver sliver: turned-up mouth, big eye, dorsal far back over a long anal fin
      bleak: { up: times(CU, 0.52), lo: times(CL, 0.8), d: [{ a: 0.55, b: 0.66, h: times(HI, 0.75), n: 7 }], an: [{ a: 0.62, b: 0.88, h: times(AF, 0.72), n: 14 }], pv: [0.47, 0.075, 0.034], pc: [0.23, 0.12, 0.034], tail: { l: 0.19, h: 0.125, n: 0.62, low: 1.06 }, rows: 7, scale: '#8ab0b4', sa: 0.4, eye: [0.085, 0.12, 0.027, '#f4f8e8'], m: [0.002, -0.006, 0.012, 0.012, 0.02, 0.026], marks: (c, S) => { kLine(c, S, 0.42, 0.012, 'rgba(80,190,190,.55)', 0.2, 0.98); kLine(c, S, -0.1, 0.03, 'rgba(255,255,255,.7)', 0.2, 0.98); } },
      // a tall bronze plate: small head, humped neck, very long anal fin, dark fins, longer lower tail lobe
      bream: { up: [[0, 0.008], [0.03, 0.03], [0.1, 0.066], [0.17, 0.115], [0.28, 0.182], [0.4, 0.212], [0.55, 0.175], [0.75, 0.09], [0.92, 0.04], [1, 0.038]], lo: [[0, 0.012], [0.04, 0.036], [0.14, 0.082], [0.3, 0.145], [0.46, 0.168], [0.6, 0.142], [0.78, 0.075], [0.92, 0.036], [1, 0.034]], d: [{ a: 0.5, b: 0.62, h: [[0, 0.04], [0.12, 0.17], [0.5, 0.09], [1, 0.045]], n: 9 }], an: [{ a: 0.57, b: 0.92, h: [[0, 0.02], [0.08, 0.115], [0.35, 0.06], [1, 0.022]], n: 22 }], pv: [0.42, 0.11, 0.05], pc: [0.235, 0.13, 0.05], tail: { l: 0.2, h: 0.155, n: 0.6, low: 1.16 }, rows: 11, scale: '#6a4a1c', eye: [0.1, 0.16, 0.022, '#f0d88a'], m: [0.0, 0.012, 0.014, 0.026, 0.03, 0.03] },
      // a round little bottom fish: one pair of barbels, blotches down the side, spotted fins
      gudgeon: { up: times(CU, 0.72), lo: [[0, 0.012], [0.05, 0.034], [0.15, 0.052], [0.4, 0.062], [0.65, 0.05], [0.9, 0.026], [1, 0.026]], d: [{ a: 0.41, b: 0.55, h: HI, n: 8, dots: '#4a4632', rows: [0.35, 0.7] }], an: [{ a: 0.68, b: 0.78, h: times(AF, 0.85), n: 7 }], pv: [0.45, 0.095, 0.045], pc: [0.23, 0.12, 0.055], tail: { l: 0.18, h: 0.12, n: 0.46, dots: '#4a4632', rows: [0.35, 0.62, 0.88] }, rows: 6, scale: '#8a8258', eye: [0.115, 0.5, 0.022, '#f0dc9a'], m: [0.006, 0.02, 0.024, 0.032, 0.04, 0.026], barb: [[0.038, 0.026, 0.05, 0.06, 0.03, 0.085]], marks: (c, S) => { for (let i = 0; i < 9; i++) dot(c, ...off(at(S, 0.24 + i * 0.088), 0.12), 0.021 - i * 0.0008, 0.0155, 'rgba(44,62,84,.85)'); for (let i = 0; i < 26; i++) dot(c, ...off(at(S, 0.08 + ((i * 37) % 88) / 100), 0.5 + ((i * 23) % 42) / 100), 0.006, 0.005, 'rgba(60,56,36,.7)'); } },
      // humped green back, dark wedges, spiny fin with a black spot, separate soft fin, orange-red below
      perch: { up: [[0, 0.008], [0.04, 0.036], [0.13, 0.072], [0.22, 0.122], [0.34, 0.152], [0.55, 0.12], [0.78, 0.056], [0.93, 0.035], [1, 0.037]], lo: times(CL, 1.02), d: [{ a: 0.26, b: 0.55, h: [[0, 0.05], [0.22, 0.135], [0.6, 0.115], [1, 0.02]], n: 12, spiny: 1, col: '#6a7a5a', tip: '#a8b08a', blot: [0.88, 0.5, 0.026] }, { a: 0.57, b: 0.78, h: [[0, 0.07], [0.15, 0.1], [1, 0.03]], n: 12, col: '#8a9a5a', tip: '#c8c88a' }], an: [{ a: 0.68, b: 0.81, h: AF, n: 8, col: '#f0501a', tip: '#ff9a4a' }], pv: [0.34, 0.12, 0.05, '#f0501a', '#ff9a4a'], pc: [0.26, 0.11, 0.055, '#d8b060', '#f0d898'], tail: { l: 0.175, h: 0.12, n: 0.24, col: '#c85a24', tip: '#f0843a', under: '#ff5a1e' }, rows: 10, scale: '#4a6a34', sa: 0.35, eye: [0.115, 0.3, 0.028, '#f0a83a'], m: [0.0, 0.006, 0.03, 0.028, 0.062, 0.03], spine: 0.235, marks: (c, S) => [[0.24, 0.042, -0.25], [0.35, 0.05, -0.55], [0.46, 0.048, -0.5], [0.57, 0.046, -0.6], [0.69, 0.04, -0.55], [0.8, 0.034, -0.6], [0.91, 0.028, -0.7]].forEach(([t, w, k], i) => barAt(c, S, t, w * (i % 2 ? 0.8 : 1), 1.05, k, 'rgba(24,48,24,.78)')) },
      // like a perch gone brown: the two back fins are joined, both speckled; big glassy eye, thorny cheek
      ruffe: { up: [[0, 0.01], [0.04, 0.045], [0.12, 0.08], [0.24, 0.112], [0.38, 0.118], [0.6, 0.088], [0.8, 0.046], [0.93, 0.03], [1, 0.032]], lo: times(CL, 0.84), d: [{ a: 0.26, b: 0.58, h: [[0, 0.05], [0.25, 0.13], [0.6, 0.105], [1, 0.05]], n: 13, spiny: 1, dots: '#3a2a14', rows: [0.3, 0.58, 0.84] }, { a: 0.575, b: 0.8, h: [[0, 0.05], [0.25, 0.09], [1, 0.03]], n: 11, dots: '#3a2a14', rows: [0.35, 0.7] }], an: [{ a: 0.66, b: 0.77, h: AF, n: 7 }], pv: [0.33, 0.11, 0.05], pc: [0.25, 0.12, 0.06], tail: { l: 0.17, h: 0.115, n: 0.24, dots: '#3a2a14', rows: [0.35, 0.6, 0.85] }, rows: 8, scale: '#7a5e2c', sa: 0.35, eye: [0.115, 0.4, 0.035, '#a88ad0'], m: [0.002, 0.014, 0.022, 0.03, 0.046, 0.03], thorns: 1, marks: (c, S) => { for (let i = 0; i < 46; i++) dot(c, ...off(at(S, 0.16 + ((i * 37) % 80) / 100), -0.15 + ((i * 53) % 112) / 100), 0.006 + (i % 3) * 0.003, 0.006 + (i % 3) * 0.002, 'rgba(58,40,18,.72)'); } },
      // long and low, a snout over an underslung mouth, four fat barbels, orange fins, a high hollow-edged dorsal
      barbel: { up: [[0, 0.018], [0.04, 0.032], [0.13, 0.054], [0.26, 0.086], [0.42, 0.098], [0.6, 0.082], [0.8, 0.05], [0.93, 0.034], [1, 0.035]], lo: [[0, 0.012], [0.04, 0.03], [0.14, 0.048], [0.35, 0.062], [0.6, 0.056], [0.82, 0.036], [1, 0.03]], len: 0.79, d: [{ a: 0.42, b: 0.56, h: [[0, 0.04], [0.1, 0.145], [0.45, 0.08], [1, 0.05]], n: 9, col: '#8a6a34', tip: '#c88a4a' }], an: [{ a: 0.7, b: 0.78, h: [[0, 0.03], [0.4, 0.115], [1, 0.04]], n: 6, lean: 0.8 }], pv: [0.47, 0.105, 0.05], pc: [0.22, 0.12, 0.055], tail: { l: 0.19, h: 0.145, n: 0.6, low: 0.96 }, rows: 9, scale: '#7a5a20', sa: 0.6, eye: [0.125, 0.4, 0.016, '#ffd86a'], m: [0.014, 0.026, 0.034, 0.038, 0.056, 0.03], lips: '#f0a08a', barb: [[0.004, 0.022, -0.016, 0.05, 0.0, 0.08], [0.02, 0.028, 0.01, 0.06, 0.028, 0.085], [0.052, 0.03, 0.055, 0.065, 0.078, 0.09]], bw: 0.012 },
      // the snake: one ribbon of fin round the tail, small round breast fin, jutting lower jaw, no belly fins
      eel: { up: [[0, 0.01], [0.03, 0.02], [0.1, 0.033], [0.25, 0.04], [0.6, 0.036], [0.85, 0.024], [1, 0.003]], lo: [[0, 0.012], [0.03, 0.022], [0.1, 0.034], [0.3, 0.04], [0.6, 0.034], [0.85, 0.02], [1, 0.003]], x0: -0.5, len: 1.02, wave: [0.085, 1.2, 0.5], d: [{ a: 0.3, b: 1, h: [[0, 0.002], [0.12, 0.028], [0.7, 0.034], [0.95, 0.03], [1, 0.012]], n: 46, lean: 0.4 }], an: [{ a: 0.44, b: 1, h: [[0, 0.002], [0.12, 0.026], [0.7, 0.032], [0.95, 0.03], [1, 0.012]], n: 40, lean: 0.4 }], pc: [0.135, 0.062, 0.05], eye: [0.045, 0.3, 0.0135, '#f0e08a'], m: [-0.004, 0.002, 0.02, 0.014, 0.052, 0.008], gill0: 1, gloss: 0.75, marks: (c, S) => kLine(c, S, -0.05, 0.005, 'rgba(40,44,16,.5)', 0.13, 0.95) },
      // pike-perch: long grey-gold body, two spotted fins, two dog teeth, a glass eye, ghostly bars
      zander: { up: [[0, 0.01], [0.04, 0.03], [0.14, 0.055], [0.26, 0.086], [0.4, 0.094], [0.62, 0.074], [0.82, 0.042], [0.94, 0.03], [1, 0.032]], lo: [[0, 0.014], [0.04, 0.03], [0.14, 0.052], [0.34, 0.076], [0.6, 0.064], [0.82, 0.036], [1, 0.029]], len: 0.79, d: [{ a: 0.27, b: 0.51, h: [[0, 0.05], [0.25, 0.115], [0.65, 0.09], [1, 0.015]], n: 13, spiny: 1, dots: '#2a3428', rows: [0.3, 0.58, 0.85] }, { a: 0.535, b: 0.79, h: [[0, 0.07], [0.12, 0.1], [1, 0.03]], n: 15, dots: '#2a3428', rows: [0.35, 0.7] }], an: [{ a: 0.64, b: 0.76, h: AF, n: 9, col: '#c8ccb8', tip: '#f0f0e0' }], pv: [0.31, 0.1, 0.045, '#d8d8c0', '#f4f4e4'], pc: [0.235, 0.085, 0.045, '#c8c8a0', '#e8e8c8'], tail: { l: 0.18, h: 0.125, n: 0.34, low: 1, dots: '#2a3428', rows: [0.35, 0.6, 0.85] }, rows: 12, scale: '#5a6a4a', sa: 0.35, eye: [0.115, 0.42, 0.026, '#d8f4e8'], glass: 1, jaw: [0.115, 0.006], fang: [[0.016, 0.03], [0.034, 0.018]], marks: (c, S) => { for (let i = 0; i < 9; i++) barAt(c, S, 0.25 + i * 0.08, 0.026, 1.02, -0.1 - (i % 2) * 0.25, 'rgba(44,60,44,.42)'); } },
      // the duck-billed torpedo: dorsal and anal fins set right back by the tail, rows of pale beans on green
      pike: { up: [[0, 0.014], [0.05, 0.022], [0.12, 0.03], [0.18, 0.048], [0.27, 0.068], [0.45, 0.078], [0.68, 0.07], [0.84, 0.044], [0.94, 0.03], [1, 0.031]], lo: [[0, 0.012], [0.05, 0.02], [0.14, 0.036], [0.27, 0.062], [0.48, 0.076], [0.68, 0.064], [0.84, 0.038], [1, 0.029]], x0: -0.5, len: 0.86, d: [{ a: 0.7, b: 0.855, h: [[0, 0.03], [0.35, 0.115], [0.8, 0.1], [1, 0.05]], n: 14, dots: '#3a2414', rows: [0.35, 0.68] }], an: [{ a: 0.73, b: 0.865, h: [[0, 0.03], [0.35, 0.105], [0.8, 0.09], [1, 0.04]], n: 13, dots: '#3a2414', rows: [0.35, 0.68] }], pv: [0.52, 0.09, 0.05], pc: [0.27, 0.095, 0.05], tail: { l: 0.165, h: 0.13, n: 0.5, dots: '#3a2414', rows: [0.35, 0.6, 0.85] }, eye: [0.15, 0.5, 0.021, '#ffd23a'], jaw: [0.135, 0.004], fang: [[0.012, 0.012], [0.026, 0.016], [0.042, 0.012], [0.058, 0.018], [0.076, 0.013], [0.094, 0.013]], gill: 0.245, marks: (c, S) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 13; i++) { const q = off(at(S, 0.27 + i * 0.054 + (j % 2) * 0.026), 0.72 - j * 0.32); dot(c, q[0], q[1], 0.0145 - i * 0.0004, 0.0065, 'rgba(240,244,160,.9)'); } [[0.13, 0.2], [0.19, 0.0], [0.2, 0.45], [0.09, 0.3]].forEach(([t, k]) => dot(c, ...off(at(S, t), k), 0.012, 0.005, 'rgba(240,244,160,.7)')); } },
      // wels: a shovel head with a wide mouth, two whips and four chin threads, a thumb of a dorsal, an anal fin without end, bare marbled skin
      wels: { up: [[0, 0.026], [0.03, 0.05], [0.09, 0.07], [0.2, 0.094], [0.32, 0.096], [0.5, 0.075], [0.8, 0.042], [1, 0.016]], lo: [[0, 0.034], [0.03, 0.062], [0.1, 0.09], [0.24, 0.122], [0.36, 0.118], [0.48, 0.08], [0.8, 0.036], [1, 0.014]], x0: -0.44, len: 0.93, wave: [0.025, 0.7, 0.9], d: [{ a: 0.31, b: 0.35, h: [[0, 0.04], [0.3, 0.1], [1, 0.05]], n: 4, lean: 0.8 }], an: [{ a: 0.43, b: 0.985, h: [[0, 0.012], [0.08, 0.062], [0.8, 0.062], [1, 0.03]], n: 40, lean: 0.5 }], pv: [0.41, 0.08, 0.045], pc: [0.23, 0.14, 0.08], tail: { l: 0.105, h: 0.07, n: -1 }, eye: [0.085, 0.42, 0.0125, '#f0d878'], m: [-0.002, 0.004, 0.06, 0.04, 0.12, 0.02], lips: '#8a8a6a', gloss: 0.7, gill: 0.2, barb: [[0.03, -0.016, -0.14, -0.16, -0.3, -0.08], [0.04, 0.05, -0.02, 0.13, -0.09, 0.15], [0.07, 0.07, 0.04, 0.14, -0.01, 0.18]], whip: [0.05, -0.004, -0.1, 0.02, -0.29, 0.16], bw: 0.015, marks: (c, S) => { for (let i = 0; i < 70; i++) { const q = off(at(S, 0.05 + ((i * 37) % 92) / 100), -0.35 + ((i * 53) % 130) / 100); dot(c, q[0], q[1], 0.014 + (i % 4) * 0.006, 0.008 + (i % 3) * 0.004, i % 3 ? 'rgba(16,24,18,.4)' : 'rgba(190,196,130,.3)'); } } },
      // bogue: a spindle with an ox's eye, gold lines, one long low dorsal
      bogue: { up: times(CU, 0.64), lo: times(CL, 0.72), d: [{ a: 0.27, b: 0.82, h: [[0, 0.03], [0.2, 0.07], [0.6, 0.05], [1, 0.03]], n: 24, spiny: 1 }], an: [{ a: 0.62, b: 0.83, h: times(AF, 0.62), n: 14 }], pv: [0.35, 0.085, 0.034], pc: [0.24, 0.13, 0.038], tail: { l: 0.18, h: 0.13, n: 0.56 }, eye: [0.095, 0.14, 0.036, '#fff2c0'], m: [0.0, 0.0, 0.008, 0.012, 0.018, 0.014], marks: (c, S) => { [0.5, 0.22, -0.06, -0.34].forEach(k => kLine(c, S, k, 0.0095, 'rgba(232,176,36,.92)', 0.21, 0.99)); kLine(c, S, 0.76, 0.006, 'rgba(50,70,90,.7)', 0.2, 1); dot(c, ...off(at(S, 0.235), -0.12), 0.016, 0.013, '#4a2a2a'); } },
      // sardine: blue-green back, a row of dark dots, one small mid fin, fan-ribbed gill cover
      sardine: { up: times(CU, 0.56), lo: times(CL, 0.78), d: [{ a: 0.42, b: 0.56, h: times(HI, 0.62), n: 10, col: '#8aa4c0', tip: '#d8e4f0' }], an: [{ a: 0.76, b: 0.92, h: [[0, 0.014], [0.2, 0.03], [1, 0.02]], n: 12 }], pv: [0.52, 0.055, 0.028], pc: [0.25, 0.09, 0.03], tail: { l: 0.17, h: 0.13, n: 0.68, col: '#5a7a9a', tip: '#a8bccc' }, rows: 7, scale: '#a8c0d4', sa: 0.55, eye: [0.105, 0.1, 0.024, '#f4f0d8'], m: [-0.004, -0.002, 0.012, 0.014, 0.03, 0.022], gill: 0.215, marks: (c, S) => { strip(c, S, 0.36, 1.05, 0.1, 1); c.fillStyle = grad(c, 0, -0.08, 0, 0, '#123a7a', '#1f7a94'); c.globalAlpha = 0.85; c.fill(); c.globalAlpha = 1; kLine(c, S, 0.33, 0.008, 'rgba(236,200,90,.8)', 0.22, 0.99); for (let i = 0; i < 9; i++) dot(c, ...off(at(S, 0.25 + i * 0.075), 0.14), 0.0115 - i * 0.0006, 0.0115 - i * 0.0006, 'rgba(16,28,60,.9)'); for (let i = 0; i < 5; i++) { const p = at(S, 0.155); line(c, 'rgba(70,96,130,.55)', 0.004, p.x, p.y - 0.004, p.x + 0.02, p.y + 0.008 + i * 0.004, p.x + 0.036 - i * 0.002, p.y - 0.004 + i * 0.012); } } },
      // red mullet: a steep brow, two long chin barbels, two short separate back fins, the first striped, gold lines on red
      mullet: { up: [[0, 0.012], [0.02, 0.04], [0.07, 0.082], [0.14, 0.108], [0.28, 0.118], [0.45, 0.104], [0.7, 0.066], [0.9, 0.034], [1, 0.033]], lo: [[0, 0.014], [0.04, 0.034], [0.14, 0.054], [0.3, 0.068], [0.55, 0.06], [0.8, 0.038], [1, 0.028]], d: [{ a: 0.28, b: 0.43, h: [[0, 0.06], [0.15, 0.145], [0.6, 0.085], [1, 0.02]], n: 7, spiny: 1, col: '#fff0d0', tip: '#ffe0a8', band: 1, dots: '#8a2a1a', rows: [0.3, 0.62] }, { a: 0.55, b: 0.68, h: [[0, 0.05], [0.12, 0.09], [1, 0.035]], n: 9 }], an: [{ a: 0.6, b: 0.7, h: AF, n: 7 }], pv: [0.29, 0.11, 0.045, '#ffb87a', '#ffe0b8'], pc: [0.24, 0.115, 0.045], tail: { l: 0.18, h: 0.13, n: 0.52 }, rows: 7, scale: '#b8283a', sa: 0.6, eye: [0.13, 0.52, 0.022, '#ff9a8a'], m: [0.002, 0.022, 0.024, 0.034, 0.046, 0.026], barb: [[0.036, 0.036, 0.02, 0.1, 0.075, 0.14], [0.05, 0.036, 0.055, 0.1, 0.115, 0.125]], bw: 0.012, marks: (c, S) => { kLine(c, S, 0.12, 0.022, 'rgba(150,16,34,.65)', 0.2, 0.98); [0.42, -0.14, -0.4].forEach(k => kLine(c, S, k, 0.011, 'rgba(255,206,60,.92)', 0.2, 0.98)); } },
      // salema: an oval of silver ruled with ten gold lines, a small blunt mouth, a gold eye
      salema: { up: times(CU, 1.0), lo: times(CL, 1.1), d: [{ a: 0.26, b: 0.82, h: [[0, 0.03], [0.2, 0.07], [0.65, 0.05], [1, 0.025]], n: 24, spiny: 1, col: '#8a9aa0', tip: '#c0ccd0' }], an: [{ a: 0.62, b: 0.84, h: times(AF, 0.65), n: 15, col: '#8a9aa0', tip: '#c0ccd0' }], pv: [0.35, 0.1, 0.045, '#b8c4c8', '#e0e8ea'], pc: [0.24, 0.13, 0.045, '#d8d0a0', '#f0ecd0'], tail: { l: 0.19, h: 0.15, n: 0.5, col: '#5a6a74', tip: '#8a9aa4' }, eye: [0.11, 0.26, 0.026, '#ffcc1a'], m: [0.002, 0.004, 0.01, 0.018, 0.022, 0.018], marks: (c, S) => { for (let i = 0; i < 10; i++) kLine(c, S, 0.82 - i * 0.17, 0.0085, 'rgba(236,172,20,.95)', 0.2, 1); dot(c, ...off(at(S, 0.235), -0.02), 0.014, 0.018, '#2a2030'); } },
      // chromis: a dark chocolate oval, light-centred rows of scales, a swallow tail with black edges
      chromis: { up: [[0, 0.008], [0.03, 0.042], [0.1, 0.092], [0.22, 0.15], [0.4, 0.172], [0.62, 0.135], [0.82, 0.062], [0.94, 0.04], [1, 0.042]], lo: [[0, 0.01], [0.04, 0.045], [0.14, 0.096], [0.3, 0.142], [0.48, 0.152], [0.66, 0.112], [0.84, 0.052], [1, 0.038]], x0: -0.42, len: 0.66, d: [{ a: 0.28, b: 0.86, h: [[0, 0.03], [0.25, 0.085], [0.6, 0.08], [0.82, 0.12], [1, 0.03]], n: 22, spiny: 1 }], an: [{ a: 0.62, b: 0.86, h: [[0, 0.03], [0.5, 0.115], [1, 0.03]], n: 12 }], pv: [0.37, 0.15, 0.05], pc: [0.27, 0.12, 0.06, '#8a6a5a', '#c8a890'], tail: { l: 0.27, h: 0.19, n: 0.68, col: '#8a6a62', tip: '#c8aca0', edge: '#140c18', sides: 1, ew: 0.05 }, rows: 9, scale: '#1c1018', sa: 0.9, sfill: '#d8a878', eye: [0.13, 0.32, 0.03, '#d8c0a0'], m: [0.002, 0.0, 0.01, 0.014, 0.026, 0.014] },
      // blotched picarel: one black block in the middle of the flank, electric blue dots in lines
      picarel: { up: times(CU, 0.92), lo: times(CL, 0.9), d: [{ a: 0.27, b: 0.82, h: [[0, 0.03], [0.2, 0.09], [0.55, 0.06], [0.75, 0.08], [1, 0.03]], n: 22, spiny: 1, dots: '#2a7af0', rows: [0.35, 0.7] }], an: [{ a: 0.62, b: 0.83, h: times(AF, 0.75), n: 12, dots: '#2a7af0', rows: [0.5] }], pv: [0.35, 0.1, 0.045, '#6aa8e8', '#b8d8f8'], pc: [0.24, 0.14, 0.045, '#e0c888', '#f4e8c0'], tail: { l: 0.19, h: 0.14, n: 0.52, dots: '#2a7af0', rows: [0.4, 0.7] }, rows: 9, scale: '#7a9078', sa: 0.4, eye: [0.105, 0.2, 0.027, '#f4e8c0'], m: [-0.004, 0.0, 0.012, 0.02, 0.03, 0.018], marks: (c, S) => { const p = at(S, 0.5); c.save(); c.translate(p.x, p.y - 0.012); c.rotate(0.03); P(c, 'rgba(18,20,34,.92)', -0.032, -0.03, 0.034, -0.03, 0.036, 0.034, -0.03, 0.034); c.restore(); [0.6, 0.3, 0.0, -0.3, -0.56].forEach((k, j) => { for (let i = 0; i < 12; i++) { const t = 0.22 + i * 0.065 + (j % 2) * 0.03; if (t > 0.98 || (Math.abs(t - 0.5) < 0.06 && Math.abs(k) < 0.4)) continue; dot(c, ...off(at(S, t), k), 0.0085, 0.006, 'rgba(36,124,246,.92)'); } }); [[0.05, -0.2, 0.17, -0.3], [0.07, -0.5, 0.19, -0.62]].forEach(([a, k, b, q]) => line(c, '#2a7af0', 0.008, ...off(at(S, a), k), ...off(at(S, (a + b) / 2), (k + q) / 2 - 0.05), ...off(at(S, b), q))); } },
      // gilt-head: high blunt brow with a gold bar between the eyes, a black smudge where the lateral line starts, thick lips
      gilthead: { up: [[0, 0.012], [0.02, 0.048], [0.07, 0.106], [0.15, 0.162], [0.28, 0.186], [0.45, 0.168], [0.65, 0.112], [0.84, 0.052], [0.95, 0.035], [1, 0.036]], lo: [[0, 0.016], [0.04, 0.05], [0.14, 0.092], [0.3, 0.128], [0.48, 0.126], [0.66, 0.09], [0.84, 0.044], [1, 0.032]], d: [{ a: 0.24, b: 0.83, h: [[0, 0.04], [0.2, 0.1], [0.6, 0.075], [1, 0.03]], n: 23, spiny: 1, col: '#8a96b0', tip: '#b8c4d8', dots: '#3a4460', rows: [0.5] }], an: [{ a: 0.62, b: 0.83, h: times(AF, 0.75), n: 13 }], pv: [0.35, 0.115, 0.05], pc: [0.25, 0.19, 0.05, '#c8b8a8', '#e8e0d8'], tail: { l: 0.195, h: 0.16, n: 0.5, col: '#7a86a0', tip: '#4a546c' }, rows: 12, scale: '#7484a4', sa: 0.4, eye: [0.13, 0.42, 0.028, '#e8b84a'], m: [0.0, 0.016, 0.028, 0.034, 0.056, 0.028], lips: '#e0c8c0', marks: (c, S) => { for (let i = 0; i < 9; i++) kLine(c, S, 0.75 - i * 0.17, 0.005, 'rgba(90,104,140,.38)', 0.26, 0.98); const p = off(at(S, 0.235), 0.5); dot(c, p[0], p[1], 0.03, 0.042, 'rgba(26,28,44,.88)'); dot(c, p[0] - 0.01, p[1] + 0.056, 0.022, 0.016, 'rgba(226,100,84,.7)'); const g = [off(at(S, 0.075), 0.98), off(at(S, 0.1), 0.62), off(at(S, 0.13), 0.98)]; line(c, '#f0a80a', 0.042, ...g[0], ...g[1], ...g[2]); line(c, '#ffe05a', 0.024, ...g[0], ...g[1], ...g[2]); } },
      // ornate wrasse: orange-red head scribbled with turquoise, five blue bars on gold-green, a black saddle spot, a crescent tail
      wrasse: { up: times(CU, 0.72), lo: times(CL, 0.8), d: [{ a: 0.25, b: 0.88, h: [[0, 0.03], [0.15, 0.052], [0.9, 0.06], [1, 0.03]], n: 26, col: '#d86a3a', tip: '#3ac8e8', edge: '#2ab0f0' }], an: [{ a: 0.5, b: 0.88, h: [[0, 0.02], [0.15, 0.045], [0.9, 0.05], [1, 0.02]], n: 18, col: '#d86a3a', tip: '#3ac8e8', edge: '#2ab0f0' }], pv: [0.31, 0.075, 0.03, '#e8a05a', '#ffe0a0'], pc: [0.25, 0.115, 0.05, '#f0b050', '#2a7ae0'], tail: { l: 0.185, h: 0.12, n: 0.5, col: '#e8b84a', tip: '#f8e08a', edge: '#1f8ae8', sides: 1, ew: 0.036 }, rows: 8, scale: '#8a7a1a', sa: 0.5, eye: [0.115, 0.32, 0.018, '#ff7a3a'], m: [0.0, 0.004, 0.016, 0.02, 0.034, 0.016], lips: '#ffb08a', gill0: 1, marks: (c, S) => { strip(c, S, -1.05, 1.05, 0, 0.225); c.fillStyle = grad(c, S[0].x, 0, S[0].x + 0.19, 0, '#e8582e', '#f07a3a', '#e8903a'); c.fill(); [[0.01, 0.4, 0.09, 0.9, 0.2, 0.85], [0.03, -0.3, 0.1, -0.2, 0.21, 0.35], [0.06, -0.75, 0.13, -0.55, 0.21, -0.1], [0.12, -0.95, 0.17, -0.85, 0.21, -0.55]].forEach(q => { const s = [0, 2, 4].map(i => off(at(S, q[i]), q[i + 1])); line(c, '#2ad0f0', 0.0125, ...s[0], ...s[1], ...s[2]); }); [0.29, 0.42, 0.55, 0.68, 0.81].forEach((t, i) => { barAt(c, S, t, i ? 0.026 : 0.034, 1.05, -0.85, i ? '#2a9af0' : '#1f7ae0'); }); dot(c, ...off(at(S, 0.485), 0.86), 0.032, 0.02, '#14141c'); } },
      // Mediterranean parrotfish, female: scarlet, a grey patch rimmed in yellow behind the head, a yellow saddle by the tail, a beak
      parrot: { up: times(CU, 1.02), lo: times(CL, 1.08), d: [{ a: 0.24, b: 0.86, h: [[0, 0.04], [0.15, 0.07], [0.85, 0.075], [1, 0.03]], n: 19, spiny: 1, col: '#d83a34', tip: '#ff7a5a' }], an: [{ a: 0.58, b: 0.84, h: [[0, 0.02], [0.2, 0.06], [1, 0.03]], n: 11, col: '#d83a34', tip: '#ff7a5a' }], pv: [0.34, 0.095, 0.04, '#e04a3a', '#ff9a7a'], pc: [0.27, 0.14, 0.065, '#f0a050', '#ffd89a'], tail: { l: 0.165, h: 0.115, n: 0.08, col: '#d8303a', tip: '#ffb0a8' }, rows: 6, scale: '#7a1220', sa: 0.85, eye: [0.13, 0.36, 0.02, '#ffd23a'], gill0: 1, marks: (c, S) => { const p = off(at(S, 0.31), 0.45); dot(c, p[0], p[1], 0.092, 0.072, '#ffc81a'); dot(c, p[0], p[1], 0.074, 0.056, '#7a7a88'); for (let i = 0; i < 5; i++) dot(c, p[0] - 0.045 + i * 0.022, p[1] + (i % 2 ? 0.018 : -0.016), 0.012, 0.01, 'rgba(180,182,196,.7)'); strip(c, S, 0.1, 1.05, 0.86, 0.97); c.fillStyle = '#ffd01a'; c.fill(); }, after: (c, S) => { const [x, y] = [S[0].x, S[0].y]; c.fillStyle = grad(c, 0, y - 0.03, 0, y + 0.03, '#fffbe8', '#d8dcc8'); c.beginPath(); c.moveTo(x + 0.034, y - 0.034); c.quadraticCurveTo(x - 0.02, y - 0.03, x - 0.022, y + 0.004); c.lineTo(x + 0.03, y + 0.006); c.fill(); c.beginPath(); c.moveTo(x + 0.03, y + 0.006); c.lineTo(x - 0.016, y + 0.008); c.quadraticCurveTo(x - 0.008, y + 0.034, x + 0.034, y + 0.036); c.fill(); line(c, '#5a1a20', 0.007, x - 0.02, y + 0.006, x + 0.01, y + 0.004, x + 0.052, y + 0.014); [0.006, 0.018].forEach(d => line(c, 'rgba(90,60,50,.4)', 0.003, x - 0.012 + d, y - 0.022, x - 0.014 + d, y - 0.01, x - 0.013 + d, y)); } },
      // dusky grouper: heavy head, the lower jaw juts, cream blotches in rough bars on red-brown, a rounded tail edged in white
      grouper: { up: [[0, 0.01], [0.03, 0.044], [0.12, 0.098], [0.24, 0.142], [0.4, 0.16], [0.62, 0.132], [0.82, 0.082], [0.94, 0.06], [1, 0.06]], lo: [[0, 0.022], [0.03, 0.056], [0.12, 0.106], [0.28, 0.142], [0.46, 0.145], [0.65, 0.112], [0.84, 0.066], [1, 0.054]], len: 0.79, d: [{ a: 0.25, b: 0.62, h: [[0, 0.04], [0.25, 0.1], [1, 0.075]], n: 11, spiny: 1, tip: '#e8a03a' }, { a: 0.61, b: 0.88, h: [[0, 0.075], [0.6, 0.12], [1, 0.04]], n: 15, edge: '#fff4d8' }], an: [{ a: 0.66, b: 0.85, h: [[0, 0.03], [0.55, 0.12], [1, 0.03]], n: 9, edge: '#fff4d8' }], pv: [0.33, 0.115, 0.06], pc: [0.27, 0.15, 0.09, '#8a5234', '#e0a870'], tail: { l: 0.19, h: 0.125, n: -1, tip: '#4a2818', edge: '#fff8e8', ew: 0.022 }, eye: [0.125, 0.52, 0.024, '#ffb03a'], jaw: [0.13, 0.008], jut: 1, fang: [[0.012, 0.007], [0.024, 0.009], [0.036, 0.006], [0.048, 0.006]], rows: 13, scale: '#4a281a', sa: 0.35, gill: 0.25, marks: (c, S) => { [0.17, 0.3, 0.43, 0.56, 0.69, 0.82, 0.93].forEach((t, i) => { for (let j = 0; j < 8; j++) { const q = off(at(S, t + (((j * 37 + i * 11) % 7) - 3) * 0.009), 0.85 - j * 0.23); dot(c, q[0], q[1], 0.016 + ((j * 5 + i) % 4) * 0.006, 0.012 + ((j * 3 + i) % 3) * 0.005, 'rgba(252,226,164,.62)'); } }); [[0.1, -0.1, 0.23, -0.35], [0.11, 0.25, 0.23, 0.2]].forEach(([a, k, b, q]) => line(c, 'rgba(252,226,164,.6)', 0.012, ...off(at(S, a), k), ...off(at(S, (a + b) / 2), (k + q) / 2), ...off(at(S, b), q))); } },
      // swordfish: a flat blade a third of its length, stiff sickle dorsal right behind the head, no belly fins, a keel, a crescent tail, a big dark eye
      sword: { up: [[0, 0.02], [0.05, 0.05], [0.14, 0.086], [0.25, 0.104], [0.42, 0.098], [0.64, 0.066], [0.84, 0.03], [0.94, 0.017], [1, 0.018]], lo: [[0, 0.014], [0.05, 0.042], [0.16, 0.08], [0.3, 0.1], [0.46, 0.094], [0.66, 0.06], [0.84, 0.026], [1, 0.016]], x0: -0.33, len: 0.76, bill: 0.43, d: [{ a: 0.17, b: 0.32, h: [[0, 0.1], [0.12, 0.27], [0.4, 0.13], [1, 0.03]], n: 12, lean: 0.75 }, { a: 0.9, b: 0.935, h: [[0, 0.01], [0.4, 0.035], [1, 0.012]], n: 3 }], an: [{ a: 0.6, b: 0.72, h: [[0, 0.03], [0.18, 0.13], [0.5, 0.06], [1, 0.02]], n: 8, lean: 0.8 }, { a: 0.89, b: 0.925, h: [[0, 0.01], [0.4, 0.035], [1, 0.012]], n: 3 }], pc: [0.245, 0.21, 0.05, '#2a2c48', '#4a5680', -0.72, 0.95], tail: { l: 0.175, h: 0.235, n: 0.72 }, eye: [0.09, 0.1, 0.031, '#4a78b8'], gill: 0.215, gloss: 0.6, marks: (c, S) => { strip(c, S, 0.25, 1.05, 0, 1); c.fillStyle = 'rgba(28,26,52,.5)'; c.fill(); kLine(c, S, 0.22, 0.012, 'rgba(210,170,110,.45)', 0.23, 0.97); kLine(c, S, -0.45, 0.03, 'rgba(255,255,255,.45)', 0.2, 0.9); }, after: (c, S) => { const e = S[S.length - 6]; dot(c, e.x - 0.01, e.y, 0.06, 0.015, '#191a30'); dot(c, e.x - 0.012, e.y - 0.005, 0.045, 0.004, 'rgba(180,200,240,.6)'); } },
    };
    function realfish(c, sp) {
      const q = SPEC[sp.f];
      if (!q.bill && !q.whip && sp.f !== 'eel') {
        c.scale(1.13, 1.13);
        c.translate(-0.01, 0);
      }
      const x0 = q.x0 == null ? -0.46 : q.x0;
      const len = q.len || 0.77;
      const wv = q.wave;
      const S = spine(t => {
        const u = Math.max(0.002, curve(q.up, t));
        const l = Math.max(0.002, curve(q.lo, t));
        return [x0 + t * len, (l - u) / 2 + (wv ? wv[0] * Math.sin(t * TAU * wv[1] + wv[2]) * (0.35 + 0.65 * t) : 0), (u + l) / 2];
      }, 130);
      const e = S[S.length - 1];
      const tip = sp.tip || sp.fin;
      const m0 = S[0];
      const dk = mul(sp.top, 0.45);
      // behind the body: far fins, tail, back and belly fins
      if (q.pv) {
        const [t, l, w, col, tp] = q.pv;
        [[0.035, 0.72], [0, 1]].forEach(([d, k]) => {
          const p = off(at(S, t + d), -0.86);
          leaf(c, p[0], p[1], 1.0, l, w, mul(col || sp.fin, k), mul(tp || tip, k));
        });
      }
      if (q.tail) tailOf(c, e, q.tail, sp);
      q.d.forEach(f => finOn(c, S, 1, f, sp));
      q.an.forEach(f => finOn(c, S, -1, f, sp));
      if (q.bill) {
        P(c, grad(c, x0, 0, x0 - q.bill, 0, sp.top, '#4a5a86', '#a8b4d0'), x0 + 0.06, m0.y - 0.038, x0 - q.bill * 0.45, m0.y - 0.02, x0 - q.bill, m0.y - 0.011, x0 - q.bill * 0.45, m0.y - 0.002, x0 + 0.06, m0.y + 0.012);
        line(c, 'rgba(255,255,255,.55)', 0.005, x0, m0.y - 0.02, x0 - q.bill * 0.5, m0.y - 0.015, x0 - q.bill * 0.95, m0.y - 0.012);
        P(c, mul(sp.body, 0.8), x0 + 0.07, m0.y + 0.012, x0 - 0.05, m0.y + 0.013, x0 + 0.07, m0.y + 0.038);
      }
      flesh(c, S, sp);
      if (q.rows) scales(c, S, q.scale, { rows: q.rows, a: q.sa || 0.5, lit: 0.45, fill: q.sfill || '', t0: 0.21, t1: 0.97 });
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      if (q.marks) q.marks(c, S);
      c.restore();
      shine(c, S, q.gloss || 0.45, 0.06, 0.9, 0.66);
      // gill cover
      const gt = q.gill || 0.2;
      if (!q.gill0) {
        const g = at(S, gt);
        const a = off(g, 0.62);
        const b = off(g, -0.8);
        line(c, rgba(dk, 0.7), 0.009, a[0] - 0.01, a[1], g.x + g.w * 0.42, g.y + 0.01, b[0] - 0.03, b[1]);
        line(c, 'rgba(255,255,255,.4)', 0.005, a[0] - 0.018, a[1] + 0.004, g.x + g.w * 0.42 - 0.01, g.y + 0.01, b[0] - 0.038, b[1]);
        if (q.thorns) [0.15, -0.15, -0.45].forEach(k => {
          const p = off(g, k);
          P(c, '#fff0c8', p[0] - 0.005, p[1] - 0.012, p[0] + 0.045, p[1] + 0.002, p[0] - 0.005, p[1] + 0.012);
        });
      }
      // mouth
      if (q.jaw) {
        const [ml, y0] = q.jaw;
        const j = q.jut ? 0.016 : 0.002;
        c.fillStyle = '#5a1420';
        c.beginPath();
        c.moveTo(m0.x - 0.002, m0.y + y0 - 0.004);
        c.quadraticCurveTo(m0.x + ml * 0.5, m0.y + y0 + 0.006, m0.x + ml, m0.y + y0 + 0.024);
        c.quadraticCurveTo(m0.x + ml * 0.45, m0.y + y0 + 0.05, m0.x - j + 0.004, m0.y + y0 + 0.026);
        c.closePath();
        c.fill();
        q.fang.forEach(([x, l]) => {
          P(c, '#fffdf0', m0.x + x - 0.005, m0.y + y0 + x * 0.1, m0.x + x + 0.001, m0.y + y0 + x * 0.1 + l, m0.x + x + 0.006, m0.y + y0 + x * 0.1);
          P(c, '#f4ecd0', m0.x + x + 0.004, m0.y + y0 + 0.034, m0.x + x + 0.008, m0.y + y0 + 0.034 - l * 0.6, m0.x + x + 0.013, m0.y + y0 + 0.035);
        });
        line(c, mul(sp.body, 0.78), 0.015, m0.x - j, m0.y + y0 + 0.027, m0.x + ml * 0.45, m0.y + y0 + 0.054, m0.x + ml * 1.02, m0.y + y0 + 0.027);
        line(c, rgba(dk, 0.6), 0.006, m0.x + 0.002, m0.y + y0 - 0.005, m0.x + ml * 0.5, m0.y + y0 + 0.004, m0.x + ml, m0.y + y0 + 0.022);
      } else if (q.m) {
        const p = q.m.map((v, i) => v + (i % 2 ? m0.y : m0.x));
        if (q.lips) line(c, q.lips, 0.02, ...p);
        line(c, rgba(dk, 0.9), 0.0085, ...p);
      }
      // eye
      const [et, ek, er, ec] = q.eye;
      const ep = off(at(S, et), ek);
      if (q.glass) lamp(c, ep[0], ep[1], er * 2.6, '#e8fff4');
      eye(c, ep[0], ep[1], er, ec);
      // breast fin
      if (q.pc) {
        const [t, l, w, col, tp, k = -0.45, a = 0.42] = q.pc;
        const p = off(at(S, t), k);
        leaf(c, p[0], p[1], a, l, w, col || sp.fin, tp || tip);
      }
      if (q.after) q.after(c, S);
      // barbels
      const bw = q.bw || 0.0095;
      [...(q.barb || []), ...(q.whip ? [q.whip] : [])].forEach(b => {
        const p = b.map((v, i) => v + (i % 2 ? m0.y : m0.x));
        line(c, dk, bw * 1.5, ...p);
        line(c, q.lips || tip, bw * 0.85, ...p);
      });
    }
    // the common octopus: a bag of a mantle, eyes on turrets with a bar for a pupil, a web and eight arms with two rows of suckers
    function octopus(c, sp) {
      c.translate(0, 0.01);
      const arm = (pts, w, front) => {
        const S = through(pts.map(([x, y], i) => [x, y, w * (1 - i / (pts.length - 1) * 0.86)]), 70);
        const q = front ? sp : { ...sp, top: mul(sp.top, 0.62), body: mul(sp.body, 0.66), belly: mul(sp.belly, 0.7) };
        flesh(c, S, q);
        if (front) for (let i = 6; i < 66; i += 3) [-0.78, -0.3].forEach((k, j) => {
          const p = off(S[Math.min(69, i + j)], k);
          const r = S[i].w * 0.25;
          dot(c, p[0], p[1], r * 1.15, r, '#fff0dc');
          dot(c, p[0], p[1], r * 0.5, r * 0.45, rgba(sp.top, 0.75));
        });
        shine(c, S, 0.3, 0.05, 0.8, 0.5);
      };
      arm([[-0.12, 0.06], [-0.3, 0.02], [-0.45, -0.08], [-0.56, -0.02], [-0.5, 0.05]], 0.042);
      arm([[0.0, 0.1], [0.2, 0.2], [0.42, 0.15], [0.58, 0.2], [0.6, 0.29]], 0.044);
      arm([[-0.02, 0.1], [0.02, 0.24], [0.16, 0.33], [0.3, 0.3], [0.32, 0.23]], 0.042);
      arm([[-0.14, 0.08], [-0.2, 0.24], [-0.1, 0.35], [0.02, 0.35], [0.03, 0.29]], 0.042);
      // mantle leaning back
      const M = through([[-0.16, 0.1, 0.1], [-0.12, -0.01, 0.105], [-0.01, -0.11, 0.135], [0.13, -0.2, 0.155], [0.25, -0.27, 0.1], [0.3, -0.3, 0.02]], 80);
      flesh(c, M, sp);
      c.save();
      strip(c, M, -1, 1);
      c.clip();
      for (let i = 0; i < 80; i++) {
        const p = off(at(M, ((i * 37) % 97) / 97), -0.95 + ((i * 61) % 190) / 100);
        dot(c, p[0], p[1], 0.007 + (i % 4) * 0.004, 0.006 + (i % 3) * 0.003, i % 3 ? rgba(sp.top, 0.42) : 'rgba(255,232,200,.42)');
      }
      c.restore();
      shine(c, M, 0.45, 0.1, 0.9, 0.55);
      [[0.1, -0.33], [0.2, -0.33], [0.02, -0.24]].forEach(([x, y]) => P(c, sp.top, x - 0.016, y + 0.02, x + 0.004, y - 0.022, x + 0.02, y + 0.016));
      // siphon
      line(c, mul(sp.body, 0.8), 0.05, 0.02, 0.02, 0.08, 0.04, 0.1, 0.075);
      dot(c, 0.104, 0.084, 0.022, 0.016, '#5a1c10');
      // web and near arms
      P(c, mul(sp.body, 0.9), -0.24, 0.06, -0.05, 0.02, 0.08, 0.12, 0.02, 0.22, -0.16, 0.24, -0.29, 0.17);
      arm([[-0.18, 0.09], [-0.34, 0.12], [-0.5, 0.2], [-0.64, 0.14], [-0.62, 0.05], [-0.55, 0.07]], 0.054, 1);
      arm([[-0.16, 0.13], [-0.28, 0.24], [-0.42, 0.32], [-0.55, 0.3], [-0.54, 0.23]], 0.052, 1);
      arm([[-0.08, 0.13], [0.03, 0.22], [0.2, 0.25], [0.36, 0.33], [0.48, 0.28], [0.44, 0.22]], 0.054, 1);
      arm([[-0.03, 0.09], [0.14, 0.12], [0.3, 0.06], [0.46, 0.05], [0.55, -0.04], [0.48, -0.09]], 0.052, 1);
      const g = c.createRadialGradient(-0.15, 0.02, 0.01, -0.12, 0.06, 0.14);
      g.addColorStop(0, mul(sp.body, 1.25));
      g.addColorStop(1, sp.body);
      dot(c, -0.12, 0.065, 0.125, 0.1, g);
      // eye turrets
      [[-0.015, -0.045, 0.75], [-0.155, -0.03, 1]].forEach(([x, y, k]) => {
        dot(c, x, y + 0.012, 0.06 * k, 0.058 * k, sp.top);
        dot(c, x, y, 0.053 * k, 0.05 * k, sp.body);
        dot(c, x - 0.006, y + 0.002, 0.036 * k, 0.03 * k, '#ffe9a0');
        dot(c, x - 0.006, y + 0.003, 0.028 * k, 0.0095 * k, '#1a1014');
        dot(c, x - 0.018 * k, y - 0.013 * k, 0.008 * k, 0.007 * k, '#ffffff');
        line(c, mul(sp.top, 0.8), 0.012, x - 0.045 * k, y - 0.018 * k, x, y - 0.056 * k, x + 0.042 * k, y - 0.02 * k);
      });
    }

    return {
      lareal: realfish, saoctopus: octopus, pabaguette: baguette, pacroissant: croissant, pamacaron: macaron, papainter: painter, papoodle: poodle, paballoon: balloon, paglass: glassfish,
      padame: ironlady, pamelusine: melusine, pagargouille: gargouille,
      safeta: feta, saolive: olive, saamphora: amphora, sadome: domefish, samill: millfish, savolcano: volcano, sahippo: hippocampus, saapollo: apollo,
    };
  };

  // ================================================================ the pack
  W.add({
    maps: {
      paris: {
        icon: '🥐',
        n: ['Paris, the Seine', 'Sông Seine, Paris'],
        d: ['The Eiffel Tower lights up over the old river', 'Tháp Eiffel lên đèn bên dòng sông cổ'],
        wx: [['clear', 26], ['rain', 18], ['petals', 12], ['fog', 11], ['snow', 8], ['storm', 7], ['wind', 6], ['rainbow', 6], ['firework', 6]],
        feat: ['🗼', 'Seine Regular', 'Khách Quen Sông Seine'],
        track: 'boss-dragon',
        water: {
          night: ['#4a5a94', '#26366c', '#152348', '#0a1430'],
          dawn: ['#f0b8b4', '#a894b4', '#5a6e98', '#2c3c62'],
          day: ['#c4e2ea', '#7cb8c4', '#40889c', '#1f566e'],
          dusk: ['#f0a07c', '#a86c88', '#4c4678', '#201f48'],
        },
        far: parisFar,
        near: parisNear,
        front: parisFront,
      },
      santorini: {
        icon: '🔱',
        n: ['Santorini', 'Santorini, Hy Lạp'],
        d: ['White houses and blue domes above the Greek caldera', 'Nhà trắng mái vòm xanh trên miệng núi lửa Hy Lạp'],
        wx: [['clear', 38], ['wind', 18], ['meteor', 12], ['storm', 10], ['rain', 8], ['fog', 6], ['rainbow', 8]],
        feat: ['🏛️', 'Caldera Captain', 'Thuyền Trưởng Santorini'],
        track: 'boss-serpent',
        water: {
          night: ['#3c5ca4', '#1c3678', '#102250', '#081232'],
          dawn: ['#f4bcb8', '#8c9cd0', '#3c68b4', '#1a3a7c'],
          day: ['#9ce0f4', '#3ca4e4', '#1868c4', '#0c3c8c'],
          dusk: ['#ffb070', '#c86c84', '#50489a', '#1e2260'],
        },
        far: santoriniFar,
        near: santoriniNear,
        front: santoriniFront,
      },
    },
    fish: [
      // ---- Paris
      { id: 'paroach', m: 'paris', r: 1, n: ['Seine Roach', 'Cá Rutilut Sông Seine'], w: [0.1, 1], sp: { art: 'lareal', f: 'roach', top: '#3a6a7a', body: '#c8d8dc', belly: '#ffffff', fin: '#e84a24', tip: '#ff9a6a' } },
      { id: 'pableak', m: 'paris', r: 1, n: ['Bleak', 'Cá Ngão Bạc'], w: [0.01, 0.08], sp: { art: 'lareal', f: 'bleak', top: '#2a7a72', body: '#dcecf0', belly: '#ffffff', fin: '#b8c8c4', tip: '#e4f0ee' } },
      { id: 'pabream', m: 'paris', r: 1, n: ['Bronze Bream', 'Cá Vền Đồng'], w: [0.5, 4], sp: { art: 'lareal', f: 'bream', top: '#5a3e1a', body: '#c08e44', belly: '#f8e6b8', fin: '#4a3e3a', tip: '#6a5a54' } },
      { id: 'pagudgeon', m: 'paris', r: 1, n: ['Gudgeon', 'Cá Đục Sông'], w: [0.02, 0.15], sp: { art: 'lareal', f: 'gudgeon', top: '#6a6440', body: '#c8bc8a', belly: '#fff8e4', fin: '#c0b080', tip: '#e8dcb8' } },
      { id: 'paperch', m: 'paris', r: 1, n: ['European Perch', 'Cá Vược Sọc'], w: [0.1, 1.5], sp: { art: 'lareal', f: 'perch', top: '#2f5a2a', body: '#a4b84e', belly: '#fdf6d0', fin: '#f0501a', tip: '#ff9a4a' } },
      { id: 'paruffe', m: 'paris', r: 1, n: ['Ruffe', 'Cá Vược Gai'], w: [0.02, 0.2], sp: { art: 'lareal', f: 'ruffe', top: '#6a5226', body: '#c8a45c', belly: '#fff2d4', fin: '#b89454', tip: '#e4c894' } },
      { id: 'pabarbel', m: 'paris', r: 2, n: ['Barbel', 'Cá Râu Châu Âu'], w: [0.8, 7], sp: { art: 'lareal', f: 'barbel', top: '#5e4e20', body: '#c89e4c', belly: '#fff6de', fin: '#e0622e', tip: '#ffa87a' } },
      { id: 'pachinh', m: 'paris', r: 2, n: ['European Eel', 'Cá Chình Châu Âu'], w: [0.3, 4], c: { ph: ['night', 'dusk'], or: { wx: ['rain', 'storm', 'fog'] } }, sp: { art: 'lareal', f: 'eel', top: '#2e3418', body: '#7e8238', belly: '#fff0a8', fin: '#4e5622', tip: '#8a8e44' } },
      { id: 'pabanhmi', m: 'paris', r: 2, n: ['Baguette Fish', 'Cá Bánh Mì Baguette'], w: [0.2, 1.2], sp: { art: 'pabaguette', shape: 'long', top: '#b8691e', body: '#f0b050', belly: '#ffe0a0', nobelly: 1, fin: '#e08a34', tip: '#ffdc9a', face: 'happy', wear: 'x' } },
      { id: 'pasungbo', m: 'paris', r: 2, n: ['Croissant Fish', 'Cá Bánh Sừng Bò'], w: [0.1, 0.8], sp: { art: 'pacroissant', top: '#b8601a', body: '#f0a440', belly: '#ffdc90', fin: '#ff9a5a', tip: '#ffe2a8', face: 'smile' } },
      { id: 'pamacaron', m: 'paris', r: 2, n: ['Macaron Fish', 'Cá Macaron'], w: [0.05, 0.5], sp: { art: 'pamacaron', top: '#d8589a', body: '#ff9ac8', belly: '#ffe4c8', fin: '#8ad8c8', tip: '#e0fff4', face: 'happy' } },
      { id: 'pahoasi', m: 'paris', r: 3, n: ['Painter Fish', 'Cá Họa Sĩ'], w: [0.5, 4], sp: { art: 'papainter', top: '#e8a070', body: '#ffd4a8', belly: '#fff2e0', fin: '#5a9af0', tip: '#c8e4ff', face: 'smile', wear: 'x', iris: '#3a6ac0' } },
      { id: 'pachoxu', m: 'paris', r: 3, n: ['Poodle Fish', 'Cá Chó Xù'], w: [0.6, 5], sp: { art: 'papoodle', top: '#e0a8c0', body: '#ffe0ec', belly: '#ffffff', fin: '#ff9ac0', tip: '#fff0f8', face: 'smile', wear: 'x', iris: '#8a4a6a' } },
      { id: 'pakinhmau', m: 'paris', r: 3, n: ['Stained-Glass Fish', 'Cá Kính Màu'], w: [0.4, 3], c: { ph: ['dawn', 'day', 'dusk'] }, sp: { art: 'paglass', top: '#2a3a8a', body: '#3a6ae0', belly: '#a8c8ff', fin: '#ffb02a', aura: '#c8a8ff' } },
      { id: 'pazander', m: 'paris', r: 3, n: ['Zander', 'Cá Vược Zander'], w: [1, 12], sp: { art: 'lareal', f: 'zander', top: '#3e4e3a', body: '#b4b88a', belly: '#ffffff', fin: '#a8ac84', tip: '#dcdcb8' } },
      { id: 'pacacho', m: 'paris', r: 4, n: ['Northern Pike', 'Cá Chó Phương Bắc'], w: [3, 25], sp: { art: 'lareal', f: 'pike', top: '#1f4418', body: '#6e9434', belly: '#fff8d4', fin: '#c0692a', tip: '#e89a54', aura: '#b8e07a' } },
      { id: 'panheo', m: 'paris', r: 4, n: ['Wels Catfish', 'Cá Nheo Châu Âu'], w: [15, 130], c: { ph: ['night', 'dusk', 'dawn'], or: { wx: ['rain', 'storm', 'fog'] } }, sp: { art: 'lareal', f: 'wels', top: '#1e241c', body: '#5c6446', belly: '#ecdfc0', fin: '#3a4030', tip: '#6a6a4e', aura: '#a8c08a' } },
      { id: 'pakhinhkhi', m: 'paris', r: 4, n: ['Balloon Fish', 'Cá Khinh Khí Cầu'], w: [1, 8], c: { wx: ['clear', 'wind', 'rainbow', 'petals', 'firework'] }, sp: { art: 'paballoon', top: '#1a3a8a', body: '#3a6ad8', belly: '#a8c8ff', nobelly: 1, fin: '#e8384a', tip: '#ffd86a', face: 'happy', wear: 'x', aura: '#ffd86a' } },
      { id: 'padame', m: 'paris', r: 5, n: ['The Iron Lady', 'Quý Bà Sắt'], w: [30, 100], c: { ph: ['night', 'dusk'] }, pool: 20, sp: { art: 'padame', top: '#5a2c18', body: '#a8602a', belly: '#f0b860', fin: '#ffd86a', sz: 1.5, aura: '#ffc84a' } },
      { id: 'pamelusine', m: 'paris', r: 5, n: ['Melusine, the Serpent Fairy', 'Tiên Rắn Mélusine'], w: [40, 110], c: { wx: ['rain', 'fog', 'storm', 'rainbow'], or: { ph: ['dawn'] } }, pool: 20, sp: { art: 'pamelusine', top: '#1a5aa8', body: '#3ab0d8', belly: '#e0fff8', fin: '#7a7af0', tip: '#d8e0ff', scales: '#14488a', robe: '#c88af0', sz: 1.4, aura: '#a8e0ff' } },
      { id: 'pagargouille', m: 'paris', r: 6, n: ['La Gargouille, Dragon of the Seine', 'Rồng Đá Gargouille'], w: [2500, 7000], sk: 'wave', sp: { art: 'pagargouille', top: '#4a4658', body: '#8e8a9c', belly: '#d8d2cc', fin: '#7a5a8a', eye: '#5ae0ff', sz: 2.6, aura: '#8ac8ff' } },

      // ---- Santorini
      { id: 'sagopa', m: 'santorini', r: 1, n: ['Bogue', 'Cá Mắt Bò'], w: [0.05, 0.5], sp: { art: 'lareal', f: 'bogue', top: '#4a7a7a', body: '#d0e0dc', belly: '#ffffff', fin: '#c8c8a8', tip: '#ece8d0' } },
      { id: 'samoi', m: 'santorini', r: 1, n: ['Aegean Sardine', 'Cá Mòi Biển Aegean'], w: [0.02, 0.12], sp: { art: 'lareal', f: 'sardine', top: '#1f5a94', body: '#dce8f2', belly: '#ffffff', fin: '#b0c0d0', tip: '#e4ecf4' } },
      { id: 'saphen', m: 'santorini', r: 1, n: ['Red Mullet', 'Cá Phèn Hồng'], w: [0.1, 0.9], sp: { art: 'lareal', f: 'mullet', top: '#c82a3e', body: '#f8706a', belly: '#ffe8dc', fin: '#ffae5a', tip: '#ffdca0' } },
      { id: 'sasocvang', m: 'santorini', r: 1, n: ['Salema', 'Cá Tráp Sọc Vàng'], w: [0.1, 1.2], sp: { art: 'lareal', f: 'salema', top: '#5a7078', body: '#d8e2e4', belly: '#ffffff', fin: '#8a9aa0', tip: '#c0ccd0' } },
      { id: 'sathia', m: 'santorini', r: 1, n: ['Mediterranean Damselfish', 'Cá Thia Địa Trung Hải'], w: [0.01, 0.08], sp: { art: 'lareal', f: 'chromis', top: '#2a1a1e', body: '#5e3e3a', belly: '#9a705c', fin: '#2e1c26', tip: '#4a3240' } },
      { id: 'sadomlam', m: 'santorini', r: 1, n: ['Blotched Picarel', 'Cá Chấm Lam'], w: [0.05, 0.3], sp: { art: 'lareal', f: 'picarel', top: '#5a7a6a', body: '#c0d4c0', belly: '#fdfbf0', fin: '#c8b070', tip: '#f0e0a8' } },
      { id: 'satrap', m: 'santorini', r: 2, n: ['Gilt-head Bream', 'Cá Tráp Đầu Vàng'], w: [0.4, 6], sp: { art: 'lareal', f: 'gilthead', top: '#4e5c7c', body: '#c4cede', belly: '#ffffff', fin: '#a0acc4', tip: '#dce4f0' } },
      { id: 'sabangchai', m: 'santorini', r: 2, n: ['Ornate Wrasse', 'Cá Bàng Chài Gấm'], w: [0.05, 0.4], sp: { art: 'lareal', f: 'wrasse', top: '#6a8a1e', body: '#b8c43a', belly: '#fff0a0', fin: '#d86a3a', tip: '#3ac8e8' } },
      { id: 'saolive', m: 'santorini', r: 2, n: ['Olive Fish', 'Cá Ô Liu'], w: [0.1, 0.8], sp: { art: 'saolive', top: '#5a7a1e', body: '#a8c040', belly: '#eaf4a0', fin: '#7a9a2a', tip: '#d8f07a', face: 'happy', wear: 'x' } },
      { id: 'safeta', m: 'santorini', r: 2, n: ['Feta Fish', 'Cá Phô Mai Feta'], w: [0.2, 1.5], sp: { art: 'safeta', shape: 'square', top: '#c0cce4', body: '#f8fbff', belly: '#ffffff', nobelly: 1, fin: '#6ab84a', tip: '#d8f4b8', face: 'smile', wear: 'x' } },
      { id: 'samo', m: 'santorini', r: 2, n: ['Mediterranean Parrotfish', 'Cá Mó Địa Trung Hải'], w: [0.3, 2.5], sp: { art: 'lareal', f: 'parrot', top: '#a8162c', body: '#e83a36', belly: '#ff8a6a', fin: '#d83a34', tip: '#ff7a5a' } },
      { id: 'sabachtuoc', m: 'santorini', r: 3, n: ['Aegean Octopus', 'Bạch Tuộc Aegean'], w: [1, 9], c: { ph: ['dawn', 'dusk', 'night'], or: { wx: ['clear', 'fog'] } }, sp: { art: 'saoctopus', top: '#8a3a20', body: '#d0764a', belly: '#ffe4c4', fin: '#8a3a20' } },
      { id: 'savom', m: 'santorini', r: 3, n: ['Blue Dome Fish', 'Cá Mái Vòm Xanh'], w: [0.6, 5], sp: { art: 'sadome', top: '#b0c4e4', body: '#ffffff', belly: '#ffffff', fin: '#3a8af0', tip: '#c8e8ff', face: 'smile', wear: 'x', iris: '#2a6ad8' } },
      { id: 'sabinhgom', m: 'santorini', r: 3, n: ['Amphora Fish', 'Cá Bình Gốm Cổ'], w: [1, 7], sp: { art: 'saamphora', top: '#8a3a1c', body: '#e08448', belly: '#ffd0a0', fin: '#2a1712', tip: '#f0a060', face: 'happy' } },
      { id: 'samu', m: 'santorini', r: 3, n: ['Dusky Grouper', 'Cá Mú Nâu'], w: [2, 35], sp: { art: 'lareal', f: 'grouper', top: '#3e2016', body: '#8e5234', belly: '#e0a866', fin: '#5a3020', tip: '#8a5230' } },
      { id: 'sakiem', m: 'santorini', r: 4, n: ['Aegean Swordfish', 'Cá Kiếm Biển Aegean'], w: [30, 250], c: { ph: ['day', 'dawn', 'dusk'], or: { wx: ['meteor', 'clear'] } }, sp: { art: 'lareal', f: 'sword', top: '#1c1e3c', body: '#5a6894', belly: '#eef2fa', fin: '#20223e', tip: '#3c4668', aura: '#a8c8ff' } },
      { id: 'sacoixay', m: 'santorini', r: 4, n: ['Windmill Fish', 'Cá Cối Xay Gió'], w: [2, 14], c: { wx: ['wind', 'clear', 'rainbow'] }, sp: { art: 'samill', top: '#b8c4dc', body: '#ffffff', belly: '#ffffff', fin: '#3a8af0', tip: '#c8e4ff', face: 'wow', wear: 'x', iris: '#2a6ad8', aura: '#d8ecff' } },
      { id: 'sanuilua', m: 'santorini', r: 4, n: ['Volcano Fish', 'Cá Núi Lửa'], w: [4, 28], sp: { art: 'savolcano', top: '#2a1c2c', body: '#6a5060', belly: '#a88080', nobelly: 1, fin: '#ff5a1a', tip: '#ffd23a', face: 'smile', wear: 'x', tailk: 'ruffle', iris: '#ff7a2a', aura: '#ff8a4a' } },
      { id: 'sahaima', m: 'santorini', r: 5, n: ["Hippocampus, Poseidon's Steed", 'Ngựa Biển Của Poseidon'], w: [80, 220], c: { wx: ['wind', 'storm', 'rain'], or: { ph: ['dusk'] } }, pool: 20, sp: { art: 'sahippo', top: '#a8c4dc', body: '#f4fbff', belly: '#ffffff', fin: '#2ac4c8', tip: '#d8fff4', scales: '#4aa8c8', sz: 1.5, aura: '#8af0f0' } },
      { id: 'saapollo', m: 'santorini', r: 5, n: ['Golden Dolphin of Apollo', 'Cá Heo Vàng Apollo'], w: [70, 200], c: { ph: ['dawn', 'day'], wx: ['clear', 'rainbow', 'wind'] }, pool: 20, sp: { art: 'saapollo', top: '#c8741a', body: '#ffc23a', belly: '#fff6d0', fin: '#e8922a', sz: 1.4, aura: '#ffe08a' } },
      { id: 'sahydra', m: 'santorini', r: 6, n: ['Hydra, the Many-Headed Serpent', 'Rắn Nhiều Đầu Hydra'], w: [3000, 9000], sk: 'bite', sp: { art: 'sahydra', top: '#a05a90', body: '#eaa4cc', belly: '#fff2e4', fin: '#5ad0b0', tip: '#e0fff0', sz: 2.6, aura: '#ffd0ec' } },
    ],
    text: {
      en: {
        'perk.padame': 'Lights up the Seine at dusk and at night',
        'perk.pamelusine': 'Rises from the Seine in rain, mist, storms or rainbows, or at dawn',
        'perk.sahaima': 'Gallops in on wind, rain or storms off Santorini, or at dusk',
        'perk.saapollo': 'Leaps at Santorini on fair or windy mornings and days',
      },
      vi: {
        'perk.padame': 'Lên đèn trên sông Seine lúc hoàng hôn và ban đêm',
        'perk.pamelusine': 'Hiện trên sông Seine khi mưa, sương mù, bão hoặc cầu vồng, hoặc lúc bình minh',
        'perk.sahaima': 'Phi nước đại tới Santorini khi có gió, mưa hoặc bão, hoặc lúc hoàng hôn',
        'perk.saapollo': 'Tung mình ở Santorini vào bình minh và ban ngày khi trời đẹp, có gió hoặc cầu vồng',
      },
    },
    art,
    swim: {
      pabaguette: ['bob', 0.03], pacroissant: ['bob', 0.03], pamacaron: ['bob', 0.03], papainter: ['bob', 0.03], papoodle: ['bob', 0.03], paballoon: ['bob', 0.025],
      lareal: ['body', 0.03, 0.42, 0.9], saoctopus: ['arms', 0.04, 0.55],
      padame: ['body', 0.026, 0.55, 0.7], pamelusine: ['body', 0.04, 0.42, 1], pagargouille: ['body', 0.036, 0.42, 0.9],
      safeta: ['bob', 0.03], saolive: ['bob', 0.03], saamphora: ['bob', 0.03], sadome: ['bob', 0.03], samill: ['bob', 0.025], savolcano: ['bob', 0.03],
      sahippo: ['bob', 0.03], saapollo: ['body', 0.036, 0.4, 0.9], sahydra: ['sway', 0.08, 0.6],
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);

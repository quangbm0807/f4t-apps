// Pixel Fishing map pack: two harbour cities, New York and Sydney (contract: worlds.js).
(function (root) {
  'use strict';
  const W = root.PFWorlds || require('./worlds.js');
  const TAU = Math.PI * 2;

  // ================================================================ scenery helpers
  const dimOf = ph => ({ night: 0.5, dawn: 0.86, day: 1, dusk: 0.72 })[ph];
  // svg path: filled with a colour or a gradient, or stroked
  const P = (c, col, d) => {
    c.fillStyle = col;
    c.fill(new Path2D(d));
  };
  const L = (c, col, w, d) => {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.stroke(new Path2D(d));
  };

  const TOWN = {
    night: { back: ['#33427a', '#27346a'], front: ['#222d5c', '#141c42'], win: 0.42 },
    dawn: { back: ['#9384b2', '#c39aa8'], front: ['#6a5f94', '#94789c'], win: 0.14 },
    day: { back: ['#a6c2e2', '#c0d7ee'], front: ['#7392bc', '#a0bcda'], win: 0 },
    dusk: { back: ['#7a5590', '#b06c86'], front: ['#49366c', '#744a78'], win: 0.36 },
  };
  // a row of towers from x0 to x1. tall(u) = share of the tallest height at u (0..1)
  function towers(c, E, x0, x1, base, big, seed, layer, tall) {
    const { h, ph } = E;
    const pal = TOWN[ph];
    const [a, b] = pal[layer];
    const r = h.rng(seed);
    const k = Math.max(0.75, Math.min(1.15, E.HZ / 214));
    const glass = new Path2D();
    const lit = [new Path2D(), new Path2D(), new Path2D()];
    const cw = 3.4 * k;
    const ch = 4.8 * k;
    for (let px = x0; px < x1; ) {
      const w = Math.round((14 + r() * 17) * k);
      const u = Math.min(1, Math.max(0, (px + w / 2 - x0) / (x1 - x0)));
      const H = Math.max(14 * k, big * tall(u) * (0.62 + r() * 0.42));
      const y = base - H;
      const tone = 0.92 + r() * 0.18;
      c.fillStyle = h.lin(c, y, base, [[0, h.shade(a, tone)], [1, h.shade(b, tone)]]);
      const kind = (r() * 6) | 0;
      let top = y;
      c.beginPath();
      if (kind === 0) {
        c.rect(px, y + H * 0.22, w, H * 0.78);
        c.rect(px + w * 0.16, y + H * 0.1, w * 0.68, H * 0.2);
        c.rect(px + w * 0.32, y, w * 0.36, H * 0.2);
        top = y + H * 0.22;
      } else if (kind === 1) {
        c.moveTo(px, base);
        c.lineTo(px, y + w * 0.5);
        c.lineTo(px + w, y);
        c.lineTo(px + w, base);
        top = y + w * 0.5;
      } else if (kind === 2) {
        c.rect(px, y, w, H);
        c.rect(px + w * 0.46, y - 11 * k, 1.6 * k, 12 * k);
      } else if (kind === 3 && layer === 'front') {
        // a water tank on the roof
        c.rect(px, y, w, H);
        c.rect(px + w * 0.3, y - 5 * k, 1, 6 * k);
        c.rect(px + w * 0.62, y - 5 * k, 1, 6 * k);
        c.rect(px + w * 0.24, y - 11 * k, w * 0.46, 7 * k);
        c.moveTo(px + w * 0.2, y - 11 * k);
        c.lineTo(px + w * 0.47, y - 15 * k);
        c.lineTo(px + w * 0.74, y - 11 * k);
      } else c.rect(px, y, w, H);
      c.fill();
      // the side away from the light
      c.fillStyle = 'rgba(16,16,48,.13)';
      c.fillRect(px + w * 0.72, top, w * 0.28, base - top);
      if (E.snow && layer === 'front') {
        c.fillStyle = E.dark ? '#aebede' : '#ffffff';
        c.fillRect(px, top - 1.5, w, 2.4);
      }
      const nx = Math.floor((w - 4 * k) / cw);
      const pad = (w - nx * cw) / 2 + 0.6;
      const blind = r() < 0.18;
      for (let wy = top + 5 * k; wy < base - 7 * k; wy += ch) for (let i = 0; i < nx; i++) {
        const on = r() < pal.win * (blind ? 0.4 : 1);
        (on ? lit[(r() * 3) | 0] : glass).rect(px + pad + i * cw, wy, cw * 0.6, ch * 0.52);
      }
      px += w + (r() < 0.3 ? 1 + r() * 4 : 0);
    }
    c.fillStyle = ph === 'day' ? 'rgba(40,74,120,.2)' : ph === 'dawn' ? 'rgba(50,40,90,.2)' : 'rgba(8,10,36,.26)';
    c.fill(glass);
    const soft = layer === 'back' ? 0.6 : 1;
    ['#ffd98a', '#ffeec0', '#ffb867'].forEach((col, i) => {
      c.fillStyle = h.rgba(col, soft);
      c.fill(lit[i]);
    });
  }

  // ================================================================ New York
  // the deco giant: setbacks, bright ribs, a lit crown and a mast
  function deco(c, E, x, base, H) {
    const { h, ph } = E;
    const [a, b] = TOWN[ph].front;
    const w = H * 0.26;
    const steps = [[1, 0, 0.2], [0.78, 0.2, 0.34], [0.62, 0.34, 0.76], [0.44, 0.76, 0.84], [0.26, 0.84, 0.9], [0.12, 0.9, 0.95]];
    steps.forEach(([k, y0, y1]) => {
      c.fillStyle = h.lin(c, base - H, base, [[0, h.shade(a, 1.2)], [1, h.shade(b, 1.06)]]);
      c.fillRect(x - (w * k) / 2, base - H * y1, w * k, H * (y1 - y0) + 1);
      c.fillStyle = 'rgba(16,16,48,.16)';
      c.fillRect(x + w * k * 0.2, base - H * y1, w * k * 0.3, H * (y1 - y0) + 1);
    });
    c.fillStyle = h.shade(a, 1.2);
    c.beginPath();
    c.moveTo(x - 1.6, base - H * 0.95);
    c.lineTo(x, base - H * 1.13);
    c.lineTo(x + 1.6, base - H * 0.95);
    c.fill();
    const r = h.rng(77);
    for (let i = 0; i < 5; i++) {
      const lx = x - w * 0.25 + i * w * 0.125 - 1;
      for (let y = base - H * 0.74; y < base - 8; y += H * 0.028) {
        c.fillStyle = r() < TOWN[ph].win * 1.25 ? '#ffe3a0' : ph === 'day' ? 'rgba(40,74,120,.25)' : 'rgba(8,10,36,.28)';
        c.fillRect(lx, y, 2, H * 0.016);
      }
    }
    if (E.dark) {
      const g = E.w.wx === 'firework' ? '#ff7ac0' : '#ffd98a';
      c.drawImage(h.glow(g, 64), x - H * 0.2, base - H * 1.06, H * 0.4, H * 0.36);
      c.fillStyle = h.rgba(g, 0.75);
      c.fillRect(x - w * 0.22, base - H * 0.84, w * 0.44, H * 0.05);
      c.fillRect(x - w * 0.13, base - H * 0.9, w * 0.26, H * 0.04);
      h.ell(c, x, base - H * 1.13, 1.7, 1.7, '#ff6a5a');
    }
  }
  // the tower with a crown of nested steel arches
  function archCrown(c, E, x, base, H) {
    const { h, ph } = E;
    const [a, b] = TOWN[ph].front;
    const w = H * 0.22;
    c.fillStyle = h.lin(c, base - H, base, [[0, h.shade(a, 1.12)], [1, h.shade(b, 1.02)]]);
    c.fillRect(x - w * 0.62, base - H * 0.3, w * 1.24, H * 0.3);
    c.fillRect(x - w / 2, base - H * 0.68, w, H * 0.7);
    const metal = { night: '#7284bc', dawn: '#d8c0cc', day: '#dfeaf6', dusk: '#c79ab4' }[ph];
    for (let i = 0; i < 4; i++) {
      const q = 1 - i * 0.2;
      const by = base - H * (0.66 + i * 0.065);
      c.fillStyle = h.shade(metal, 1 - (i % 2) * 0.16);
      c.beginPath();
      c.moveTo(x - (w / 2) * q, by);
      c.quadraticCurveTo(x - (w / 2) * q, by - H * 0.12, x, by - H * 0.17);
      c.quadraticCurveTo(x + (w / 2) * q, by - H * 0.12, x + (w / 2) * q, by);
      c.fill();
      for (let j = -1; j < 2; j++) {
        c.fillStyle = E.dark ? '#fff0b8' : 'rgba(50,70,110,.5)';
        c.beginPath();
        c.moveTo(x + j * w * 0.24 * q - 1.6, by - H * 0.03);
        c.lineTo(x + j * w * 0.22 * q, by - H * 0.075);
        c.lineTo(x + j * w * 0.24 * q + 1.6, by - H * 0.03);
        c.fill();
      }
    }
    c.fillStyle = metal;
    c.beginPath();
    c.moveTo(x - 2, base - H * 0.98);
    c.lineTo(x, base - H * 1.2);
    c.lineTo(x + 2, base - H * 0.98);
    c.fill();
    const r = h.rng(91);
    for (let i = 0; i < 4; i++) for (let y = base - H * 0.62; y < base - 8; y += H * 0.036) {
      c.fillStyle = r() < TOWN[ph].win * 1.1 ? '#ffe9b0' : ph === 'day' ? 'rgba(40,74,120,.22)' : 'rgba(8,10,36,.26)';
      c.fillRect(x - w * 0.36 + i * w * 0.21, y, 2, H * 0.02);
    }
  }
  // the glass spire: long triangles that twist from square to square
  function glassSpire(c, E, x, base, H) {
    const { h, ph } = E;
    const [a, b] = TOWN[ph].front;
    const w = H * 0.24;
    const y = base - H * 0.86;
    const pan = (col, ...p) => {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
      c.fill();
    };
    pan(h.lin(c, y, base, [[0, h.shade(a, 1.3)], [1, h.shade(b, 1.1)]]), x - w / 2, base, x - w * 0.34, y, x + w * 0.34, y, x + w / 2, base);
    pan('rgba(255,255,255,.2)', x - w * 0.5, base, x - w * 0.34, y, x + w * 0.06, base);
    pan('rgba(16,16,60,.2)', x + w * 0.5, base, x + w * 0.34, y, x + w * 0.06, base);
    c.fillStyle = h.shade(a, 1.3);
    c.fillRect(x - 0.9, y - H * 0.2, 1.8, H * 0.21);
    if (E.dark) {
      const r = h.rng(55);
      for (let i = 0; i < 46; i++) {
        c.fillStyle = 'rgba(214,236,255,.75)';
        c.fillRect(x - w * 0.33 + r() * w * 0.62, y + 4 + r() * H * 0.78, 3, 1.4);
      }
      h.ell(c, x, y - H * 0.2, 1.7, 1.7, '#ff6a5a');
    }
  }

  // the copper lady on her star fort. H = from the ground to the flame
  function liberty(c, E, x, base, H) {
    const { h, ph } = E;
    const cu = { night: ['#5f9c98', '#2c5a68'], dawn: ['#a4c8b8', '#5a8a8c'], day: ['#a6dcc2', '#4f9e8e'], dusk: ['#8ab0a4', '#466a78'] }[ph];
    const st = { night: ['#6a6c90', '#3a3e62'], dawn: ['#d8b8ae', '#94798c'], day: ['#ecdcbc', '#b89f80'], dusk: ['#c0929a', '#6e5272'] }[ph];
    const s = H / 104;
    const ink = a => h.rgba('#0c3038', a);
    c.save();
    c.translate(x, base);
    c.scale(s, s);
    // the island: lawn, trees, wall
    const leaf = h.LEAF[ph];
    c.fillStyle = h.lin(c, -6, 5, [[0, h.shade(leaf, 1.3)], [1, h.shade(leaf, 0.75)]]);
    c.beginPath();
    c.ellipse(0, 3, 46, 8, 0, Math.PI, 0);
    c.lineTo(46, 4 / s + 3);
    c.lineTo(-46, 4 / s + 3);
    c.fill();
    const r = h.rng(1886);
    for (let i = 0; i < 15; i++) {
      const tx = i < 8 ? -42 + i * 3.1 : 17 + (i - 8) * 4;
      const q = 3 + r() * 2.2;
      h.ell(c, tx, -3 - q * 0.6, q, q * 1.05, h.shade(leaf, 0.85 + r() * 0.5));
      h.ell(c, tx - q * 0.3, -4.4 - q * 0.7, q * 0.5, q * 0.45, 'rgba(255,255,255,.1)');
    }
    const stone = (y0, y1) => h.lin(c, y0, y1, [[0, st[0]], [1, st[1]]]);
    P(c, stone(-10, 2), 'M-30 2L-27.5 -6L-19 -7L-15 -10L15 -10L19 -7L27.5 -6L30 2Z');
    P(c, 'rgba(20,16,40,.14)', 'M15 -10L19 -7L27.5 -6L30 2L8 2Z');
    L(c, 'rgba(20,16,40,.22)', 0.5, 'M-28 -2.4H28M-15 -10L-17 2M15 -10L17 2');
    if (E.snow) P(c, '#f4f8ff', 'M-28 -6.6L-19 -7.8L-15 -10.8L15 -10.8L19 -7.8L28 -6.6L19 -6.4L15 -9L-15 -9L-19 -6.4Z');
    // pedestal
    P(c, stone(-18, -8), 'M-13 -9L-11.4 -17L11.4 -17L13 -9Z');
    P(c, stone(-40, -14), 'M-9.6 -17L-7.6 -37L7.6 -37L9.6 -17Z');
    P(c, stone(-41, -36), 'M-9.4 -40.4H9.4L8.4 -36.6H-8.4Z');
    P(c, stone(-44, -40), 'M-7.8 -43.4H7.8V-40H-7.8Z');
    c.fillStyle = E.dark ? '#ffcf86' : 'rgba(50,40,60,.45)';
    [-4.4, -1.1, 2.2].forEach(a => c.fillRect(a, -34, 2.2, 8));
    c.fillStyle = 'rgba(50,40,60,.35)';
    c.fillRect(-1.6, -22.6, 3.2, 5.6);
    P(c, 'rgba(20,16,40,.17)', 'M3 -43.4H7.8V-40.4H9.4L8.4 -36.6H7.6L9.6 -17H11.4L13 -9H4Z');
    // floodlight
    if (E.dark) c.drawImage(h.glow('#a8f0d8', 128), -34, -104, 68, 80);
    // the raised arm
    const g = h.lin(c, -92, -43, [[0, cu[0]], [1, h.shade(cu[1], 1.12)]]);
    P(c, g, 'M-1.4 -73.4C-5 -75.6 -7.2 -80 -7.9 -88.4L-10.3 -88.4C-10.8 -79 -9.4 -70 -5 -64Z');
    P(c, ink(0.22), 'M-3 -73C-5.6 -75.6 -7.2 -80 -7.9 -88.4L-8.7 -88.4C-8.6 -80 -7 -74 -4 -69Z');
    // robe
    P(c, g, 'M-8.6 -43.4C-8.7 -52 -7.6 -60 -6 -66.6C-5.2 -71 -3 -73.8 0 -74C3.4 -73.8 5.8 -71.4 6.3 -67C7.6 -60 8.5 -52 8.5 -43.4Z');
    P(c, ink(0.24), 'M2.4 -73.6C5 -72.6 6 -70 6.3 -67C7.6 -60 8.5 -52 8.5 -43.4H3.6C4.4 -54 4 -64 2.4 -73.6Z');
    [['M-5 -64C-6.4 -57 -6.6 -50 -6.4 -43.4', 0.7], ['M-2.6 -60C-3.8 -54 -4 -49 -3.8 -43.4', 0.8], ['M0.2 -58C-0.8 -53 -1 -48 -1 -43.4', 0.7], ['M3 -56C2.2 -52 1.8 -47 1.9 -43.4', 0.8], ['M5.6 -54C5.4 -50 5 -47 5 -43.4', 0.6]].forEach(([d, w]) => {
      L(c, ink(0.34), w, d);
      c.save();
      c.translate(-0.8, 0);
      L(c, 'rgba(255,255,255,.22)', w * 0.7, d);
      c.restore();
    });
    // the shawl sweeps from the shoulder to the hip
    P(c, h.shade(cu[0], 1.06), 'M-5.6 -68C-3 -66 2 -61 7.4 -58.6L7.9 -54.4C1 -56.6 -4.4 -61 -6.6 -64Z');
    L(c, ink(0.3), 0.5, 'M-5.8 -66C-2.4 -62.6 2.6 -58.8 7.6 -56.6');
    // the tablet in the crook of the other arm
    P(c, h.shade(cu[1], 0.86), 'M4.4 -66.6L10.2 -69.4L12 -57.4L6.4 -54.6Z');
    P(c, h.shade(cu[0], 1.1), 'M4 -66.4L9.2 -69L11 -57.2L5.8 -54.6Z');
    P(c, cu[0], 'M5.2 -70.4C8.6 -68 9.4 -63 8.2 -58.4C6.6 -57 5 -57.4 4.2 -58.6C5.4 -62 5 -66 3.4 -68.6Z');
    // neck, head, hair, crown
    P(c, h.shade(cu[1], 1.05), 'M-1.7 -73H1.9L1.5 -77H-1.3Z');
    h.ell(c, 0.4, -79, 3.3, 3.9, h.shade(cu[1], 1.02));
    h.ell(c, 0, -78.6, 2.5, 3.5, h.shade(cu[0], 1.08));
    L(c, ink(0.5), 0.42, 'M-1.5 -79.3H-0.6M0.6 -79.3H1.5M0 -79L-0.2 -77.7M-0.8 -76.6H0.8');
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI * (0.07 + (i * 0.86) / 6);
      const X = Math.cos(a);
      const Y = Math.sin(a);
      c.fillStyle = h.shade(cu[0], 1.14);
      c.beginPath();
      c.moveTo(0.1 + X * 2.6 - Y * 0.62, -81 + Y * 2.2 + X * 0.62);
      c.lineTo(0.1 + X * 8.2, -81 + Y * 8.2);
      c.lineTo(0.1 + X * 2.6 + Y * 0.62, -81 + Y * 2.2 - X * 0.62);
      c.fill();
    }
    P(c, h.shade(cu[1], 0.95), 'M-3.4 -80.6C-3.2 -83.8 3.4 -83.8 3.6 -80.6C1.6 -81.8 -1.4 -81.8 -3.4 -80.6Z');
    // torch
    c.drawImage(h.glow('#ffc24a', 64), -22, -113, 26, 26);
    P(c, h.shade(cu[1], 0.9), 'M-9.8 -88H-8.4L-8 -93H-10.4Z');
    P(c, h.shade(cu[0], 1.05), 'M-12.4 -95H-6L-7.4 -92H-11Z');
    P(c, '#ffab2e', 'M-11.4 -95C-12.6 -99 -9.6 -100.6 -9 -104.4C-7.8 -101.6 -5.8 -99 -7 -95Z');
    P(c, '#fff0a0', 'M-10.3 -95C-10.8 -98 -9.2 -99 -8.8 -101.4C-8 -99 -7.4 -97 -8 -95Z');
    c.restore();
  }

  // a suspension bridge between stone towers with twin pointed arches
  function stoneBridge(c, E, xa, xb, base, H) {
    const { h, ph } = E;
    const st = { night: ['#6f6a92', '#393a62'], dawn: ['#d2a69c', '#86657e'], day: ['#d9b994', '#a07d66'], dusk: ['#b47c84', '#583e64'] }[ph];
    const steel = { night: '#8d93c4', dawn: '#6a547c', day: '#5d6684', dusk: '#4a3560' }[ph];
    const deck = base - H * 0.36;
    const top = base - H;
    const w = H * 0.3;
    const span = xb - xa;
    const side = span * 0.62;
    const yMain = u => top + H * 0.05 + (deck - 7 - top - H * 0.05) * (1 - (2 * u - 1) ** 2);
    const ySide = u => top + H * 0.05 + (deck - top - H * 0.05) * (1 - (1 - u) ** 1.7);
    const bulbs = [];
    // stays and hangers
    c.strokeStyle = h.rgba(steel, 0.5);
    c.lineWidth = 0.7;
    c.beginPath();
    [xa, xb].forEach(q => [-1, 1].forEach(d => {
      for (let i = 1; i < 7; i++) {
        c.moveTo(q, top + H * 0.06);
        c.lineTo(q + d * i * span * 0.062, deck);
      }
    }));
    const n = Math.round(span / 8);
    for (let i = 1; i < n; i++) {
      const X = xa + (span * i) / n;
      c.moveTo(X, yMain(i / n));
      c.lineTo(X, deck);
      if (i % 2) bulbs.push([X, yMain(i / n)]);
    }
    [[xa, -1], [xb, 1]].forEach(([q, d]) => {
      for (let i = 1; i < n * 0.62; i++) {
        const u = i / (n * 0.62);
        c.moveTo(q + d * side * u, ySide(u));
        c.lineTo(q + d * side * u, deck);
        if (i % 2) bulbs.push([q + d * side * u, ySide(u)]);
      }
    });
    c.stroke();
    // main cables
    c.strokeStyle = steel;
    c.lineWidth = Math.max(1.5, H * 0.017);
    c.beginPath();
    for (let i = 0; i <= 30; i++) c.lineTo(xa + (span * i) / 30, yMain(i / 30));
    [[xa, -1], [xb, 1]].forEach(([q, d]) => {
      for (let i = 0; i <= 14; i++) c[i ? 'lineTo' : 'moveTo'](q + d * side * (i / 14), ySide(i / 14));
    });
    c.stroke();
    // the arched viaduct that carries the road ashore
    const stone = (y0, y1) => h.lin(c, y0, y1, [[0, st[0]], [1, st[1]]]);
    [[xa - side, -1], [xb + side, 1]].forEach(([q, d]) => {
      if (d > 0 && q > E.W) return;
      const end = d < 0 ? q - H * 0.55 : E.W + 6;
      const x0 = Math.min(q, end);
      const x1 = Math.max(q, end);
      c.fillStyle = stone(deck, base);
      c.beginPath();
      c.rect(x0, deck + 2, x1 - x0, base - deck);
      const aw = H * 0.15;
      for (let X = x0 + aw * 0.4; X + aw < x1; X += aw * 1.45) {
        c.moveTo(X, base + 3);
        c.lineTo(X, deck + H * 0.17);
        c.arc(X + aw / 2, deck + H * 0.17, aw / 2, Math.PI, 0);
        c.lineTo(X + aw, base + 3);
        c.closePath();
      }
      c.fill('evenodd');
    });
    // road
    const xl = xa - side - H * 0.55;
    c.fillStyle = h.shade(steel, 0.85);
    c.fillRect(xl, deck, E.W + 6 - xl, Math.max(4, H * 0.05));
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.fillRect(xl, deck, E.W + 6 - xl, 0.9);
    // cars crossing: warm and red lights
    if (E.dark) for (let X = xl + 5, i = 0; X < E.W; X += 13, i++) h.ell(c, X, deck - 1.6, 1.5, 1, i % 2 ? '#fff0c0' : '#ff9a80');
    // towers
    [xa, xb].forEach(q => {
      c.fillStyle = stone(top, base);
      c.beginPath();
      [[-0.62, base + 8], [-0.56, deck + H * 0.04], [-0.5, deck], [-0.46, top + H * 0.05], [0.46, top + H * 0.05], [0.5, deck], [0.56, deck + H * 0.04], [0.62, base + 8]].forEach(([a, y]) => c.lineTo(q + w * a, y));
      c.closePath();
      [-1, 1].forEach(d => {
        const m = q + d * w * 0.205;
        const o = w * 0.125;
        c.moveTo(m - o, deck);
        c.lineTo(m - o, top + H * 0.32);
        c.quadraticCurveTo(m - o, top + H * 0.23, m, top + H * 0.17);
        c.quadraticCurveTo(m + o, top + H * 0.23, m + o, top + H * 0.32);
        c.lineTo(m + o, deck);
        c.closePath();
      });
      c.fill('evenodd');
      c.fillStyle = h.shade(st[0], 1.1);
      c.fillRect(q - w * 0.54, top, w * 1.08, H * 0.06);
      c.fillStyle = 'rgba(20,14,40,.2)';
      c.fillRect(q - w * 0.47, top + H * 0.06, w * 0.94, H * 0.02);
      c.fillRect(q + w * 0.36, top + H * 0.06, w * 0.11, H * 0.58);
      c.fillStyle = h.shade(st[0], 1.04);
      c.fillRect(q - w * 0.6, deck + H * 0.03, w * 1.2, H * 0.035);
      c.strokeStyle = 'rgba(20,14,40,.14)';
      c.lineWidth = 0.7;
      c.beginPath();
      for (let y = deck + H * 0.1; y < base; y += H * 0.055) {
        c.moveTo(q - w * 0.56, y);
        c.lineTo(q + w * 0.56, y);
      }
      c.stroke();
      if (E.snow) {
        c.fillStyle = '#eef4ff';
        c.fillRect(q - w * 0.54, top - 1.6, w * 1.08, 2.4);
      }
    });
    if (ph !== 'day') bulbs.forEach(([X, Y]) => {
      if (E.dark) c.drawImage(h.glow('#ffe2a0', 32), X - 4, Y - 4, 8, 8);
      h.ell(c, X, Y, 1.1, 1.1, '#fff6d8');
    });
  }

  // the big orange harbour ferry, y = waterline
  function ferry(c, E, x, y, s) {
    const { h, ph } = E;
    const k = dimOf(ph);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    h.ell(c, 0, 1.5, 52, 4, 'rgba(6,14,40,.28)');
    P(c, h.lin(c, -11, 2, [[0, h.shade('#ff9a3c', k)], [1, h.shade('#c8541c', k)]]), 'M-51 -10H51C49 -4 46 0 42 1.6H-42C-46 0 -49 -4 -51 -10Z');
    P(c, h.shade('#26324c', k), 'M-46 -1.6H46L42 1.6H-42Z');
    P(c, h.lin(c, -22, -10, [[0, h.shade('#ffb052', k)], [1, h.shade('#ee7a2a', k)]]), 'M-45 -21H45V-10H-45Z');
    P(c, h.shade('#ff9a3c', k), 'M-37 -30H37L39 -21H-39Z');
    P(c, h.shade('#fff2dc', k), 'M-46 -22.4H46V-20.6H-46ZM-39 -31.4H39V-29.8H-39Z');
    P(c, h.shade('#fff2dc', k), 'M-31 -38L-20 -38L-19 -31H-33ZM20 -38H31L33 -31H19Z');
    P(c, h.shade('#33405e', k), 'M-6 -41H6L7 -31H-7Z');
    P(c, h.shade('#ff9a3c', k), 'M-6 -41H6V-38H-6Z');
    c.fillStyle = E.dark ? '#ffe39a' : h.shade('#3a5678', k);
    for (let i = 0; i < 15; i++) c.fillRect(-41.5 + i * 5.7, -18.4, 3.6, 4.4);
    for (let i = 0; i < 12; i++) c.fillRect(-34 + i * 5.8, -28, 3.6, 4);
    [-29.5, 21.5].forEach(a => c.fillRect(a, -36.4, 8.4, 3));
    if (E.dark) {
      c.drawImage(h.glow('#ffcf7a', 64), -54, -38, 108, 40);
      h.ell(c, -50, -13, 1.6, 1.6, '#ff6a5a');
    }
    L(c, 'rgba(255,255,255,.55)', 1.3, 'M-56 2.4Q-46 -1 -38 2.4M-30 3H20');
    c.restore();
  }
  function tug(c, E, x, y, s) {
    const { h, ph } = E;
    const k = dimOf(ph);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    h.ell(c, 0, 2, 27, 3.4, 'rgba(6,14,40,.28)');
    P(c, h.lin(c, -13, 3, [[0, h.shade('#e24b4b', k)], [1, h.shade('#84243a', k)]]), 'M-27 -13C-16 -7 6 -6 24 -9L22 0C20 3 -16 3 -20 1C-24 -3 -26 -8 -27 -13Z');
    L(c, h.shade('#fff2dc', k), 1.5, 'M-26 -11.4C-16 -6 6 -5 24 -7.6');
    c.strokeStyle = h.shade('#20283e', k);
    c.lineWidth = 1.6;
    [-15, -5, 5, 15].forEach(a => {
      c.beginPath();
      c.arc(a, -2.2, 2.3, 0, TAU);
      c.stroke();
    });
    P(c, h.shade('#fff2dc', k), 'M-12 -19H8V-7H-12ZM-10 -27H1V-19H-10Z');
    P(c, h.shade('#e24b4b', k), 'M-13 -21H9V-18.6H-13ZM-11.4 -29H2.4V-26.6H-11.4Z');
    P(c, h.shade('#2c3a58', k), 'M8 -27H14V-7H8Z');
    P(c, h.shade('#ffc23a', k), 'M8 -24H14V-20.6H8Z');
    c.fillStyle = E.dark ? '#ffe39a' : h.shade('#3a5678', k);
    [[-8.6, -25, 3.6, 4], [-3.6, -25, 3.6, 4], [-9.6, -16, 4, 4], [-3.6, -16, 4, 4], [2.4, -16, 4, 4]].forEach(q => c.fillRect(...q));
    if (E.dark) c.drawImage(h.glow('#ffcf7a', 32), -18, -32, 26, 26);
    h.ell(c, 13, -31, 3.4, 2.6, `rgba(230,234,246,${0.4 * k})`);
    h.ell(c, 18, -35, 4.6, 3.2, `rgba(230,234,246,${0.26 * k})`);
    c.restore();
  }

  const newyork = {
    icon: '🗽',
    n: ['New York', 'New York'],
    d: ['The lady with the torch, a stone bridge and a city that never sleeps', 'Tượng Nữ thần Tự do, cây cầu đá và thành phố không bao giờ ngủ'],
    wx: [['clear', 26], ['rain', 16], ['fog', 16], ['snow', 14], ['storm', 10], ['wind', 10], ['firework', 8]],
    feat: ['🥨', 'Harbour Captain', 'Thuyền Trưởng Cảng New York'],
    track: 'boss-shark',
    water: {
      night: ['#3d5490', '#23386f', '#142450', '#0a1434'],
      dawn: ['#c496a8', '#77688f', '#3d4a78', '#1c2650'],
      day: ['#9acbe2', '#4f93ba', '#2b6a94', '#174768'],
      dusk: ['#c07a84', '#6a4a7a', '#333160', '#181a40'],
    },
    far(x, E) {
      const { W: w, HZ } = E;
      const big = Math.min(HZ * 0.62, w * 0.4);
      towers(x, E, w * 0.24, w + 10, HZ + 3, big, 3107, 'back', u => 0.5 + 0.42 * Math.sin(Math.min(1, u * 1.5) * Math.PI) - 0.1 * u);
    },
    near(t, E) {
      const { W: w, HZ, h, ph } = E;
      const big = Math.min(HZ * 0.72, w * 0.46);
      const x0 = E.spot(0.42, 0.32);
      towers(t, E, x0, w + 10, HZ + 1, big * 0.62, 6151, 'front', u => 0.42 + 0.5 * Math.sin(Math.min(1, 0.12 + u * 1.25) * Math.PI));
      glassSpire(t, E, E.spot(0.42, 0.375), HZ, big * 0.86);
      deco(t, E, E.spot(0.42, 0.485), HZ, big);
      archCrown(t, E, E.spot(0.7, 0.67), HZ, big * 0.7);
      // the quay
      t.fillStyle = h.lin(t, HZ - 6, HZ + 6, [[0, h.shade(h.LEAF[ph], 1.1)], [1, h.shade(TOWN[ph].front[1], 0.6)]]);
      t.fillRect(x0 - 8, HZ - 3, w, 9);
      const r = h.rng(2424);
      for (let X = x0; X < w; X += 9 + r() * 12) h.ell(t, X, HZ - 5, 5 + r() * 3, 4 + r() * 2.4, h.shade(h.LEAF[ph], 0.8 + r() * 0.45));
      const span = Math.min(w * 0.3, HZ * 1.05);
      const mid = E.spot(0.72, 0.72);
      stoneBridge(t, E, mid - span / 2, mid + span / 2, HZ + 4, Math.min(HZ * 0.47, w * 0.27));
      liberty(t, E, w * 0.155, HZ + 3, Math.min(HZ * 0.8, w * 0.42));
    },
    front(x, E) {
      const { W: w, HZ } = E;
      ferry(x, E, w * 0.42, HZ + 50, Math.min(0.72, w / 620));
      tug(x, E, w * 0.67, HZ + 92, 0.95);
      E.fleet((bx, by, s) => tug(x, E, bx, by, s));
    },
  };

  // ================================================================ Sydney
  // one roof shell. w, hh in px; d = 1 opens to the right, -1 to the left
  const SHELL = 'M-.56 0C-.46 .42 -.06 .84 .7 1.02C.36 .74 .2 .42 .14 0Z';
  function shell(c, E, x, base, w, hh, d, i) {
    const { h, ph } = E;
    const lit = E.w.wx === 'firework' && E.dark;
    const show = ['#ff9ad0', '#9ab0ff', '#8af0e0', '#ffc88a', '#c89aff'][i % 5];
    const a = lit ? show : { night: '#e6e8fa', dawn: '#fff0e6', day: '#ffffff', dusk: '#ffe2d0' }[ph];
    const b = lit ? h.shade(show, 0.55) : { night: '#8f9cd0', dawn: '#dcb2b8', day: '#c9d8ea', dusk: '#c08a9e' }[ph];
    c.save();
    c.translate(x, base);
    c.scale(d * w, -hh);
    // the glass wall under the open mouth
    const g = c.createLinearGradient(0, 0, 0, 0.9);
    g.addColorStop(0, E.dark ? '#ffd27a' : '#6a7f9e');
    g.addColorStop(1, E.dark ? '#8a4a3a' : '#33445e');
    P(c, g, 'M-.1 0L.54 0C.52 .3 .55 .62 .66 1C.3 .74 .06 .4 -.1 0Z');
    L(c, 'rgba(30,20,40,.45)', 0.012, 'M.14 0L.2 .42M.22 0L.285 .51M.3 0L.37 .6M.38 0L.455 .69M.46 0L.54 .78');
    // the shell itself
    const o = c.createLinearGradient(-0.5, 0, 0.6, 0.75);
    o.addColorStop(0, b);
    o.addColorStop(0.5, a);
    o.addColorStop(1, a);
    const body = new Path2D(SHELL);
    c.fillStyle = o;
    c.fill(body);
    c.save();
    c.clip(body);
    c.strokeStyle = h.rgba(b, 0.75);
    c.lineWidth = 0.011;
    c.beginPath();
    for (let q = 1; q < 7; q++) {
      const u = q / 7;
      c.moveTo(-0.56 + 0.7 * u, 0);
      c.quadraticCurveTo(-0.4 + 0.62 * u, 0.62 - 0.12 * u, 0.7, 1.02);
    }
    c.stroke();
    c.restore();
    L(c, 'rgba(255,255,255,.85)', 0.02, 'M.7 1.02C.36 .74 .2 .42 .14 0');
    c.restore();
  }
  function opera(c, E, x, base, s) {
    const { h, ph } = E;
    const st = { night: ['#7a6a8e', '#40395e'], dawn: ['#d6a69c', '#8c647a'], day: ['#dcbfa6', '#a5826e'], dusk: ['#b57c82', '#5c4060'] }[ph];
    if (E.dark) c.drawImage(h.glow('#ffd9a0', 128), x - 170 * s, base - 130 * s, 340 * s, 170 * s);
    const floor = base - 17 * s;
    const put = (ox, k, list, n) => list.forEach(([bx, w, hh, d], i) => shell(c, E, x + (ox + bx * k) * s, floor, w * k * s, hh * k * s, d, i + n));
    const hall = [[-84, 56, 58, -1], [-44, 86, 100, 1], [6, 76, 78, 1], [50, 60, 54, 1]];
    put(-16, 1, hall, 0);
    // the smaller hall stands nearer
    c.fillStyle = h.lin(c, floor - 4 * s, floor + 4 * s, [[0, h.shade(st[0], 1.05)], [1, st[1]]]);
    c.fillRect(x - 34 * s, floor - 5 * s, 136 * s, 7 * s);
    c.save();
    c.translate(0, -3 * s);
    put(52, 0.62, hall, 2);
    put(-122, 0.3, [[-20, 60, 62, -1], [28, 72, 74, 1]], 1);
    c.restore();
    // podium and the great steps
    c.fillStyle = h.lin(c, floor, base + 6, [[0, st[0]], [1, st[1]]]);
    c.beginPath();
    c.moveTo(x - 172 * s, base + 7);
    c.lineTo(x - 140 * s, floor);
    c.lineTo(x + 122 * s, floor);
    c.quadraticCurveTo(x + 136 * s, floor + 2 * s, x + 138 * s, base + 7);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,.28)';
    c.fillRect(x - 140 * s, floor, 262 * s, 1.4);
    c.strokeStyle = 'rgba(30,18,40,.18)';
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = 1; i < 6; i++) {
      c.moveTo(x - (140 + i * 6) * s, floor + i * 3.2 * s);
      c.lineTo(x - 104 * s, floor + i * 3.2 * s);
    }
    c.stroke();
    c.fillStyle = E.dark ? '#ffcf86' : 'rgba(44,34,60,.5)';
    for (let a = -92; a < 124; a += 8) c.fillRect(x + a * s, floor + 6 * s, 5 * s, 3.6 * s);
  }
  // the steel arch: two chords, truss, hangers, the road, granite pylons
  function archBridge(c, E, xm, base, span, from) {
    const { h, ph } = E;
    const steel = { night: '#8a96c8', dawn: '#66587e', day: '#5f7290', dusk: '#4b3b62' }[ph];
    const st = { night: ['#8582a8', '#494a74'], dawn: ['#e0b8a8', '#96748a'], day: ['#eadcc0', '#b8a288'], dusk: ['#c48f90', '#644866'] }[ph];
    const H = span * 0.31;
    const deck = base - H * 0.34;
    const x0 = xm - span / 2;
    const lo = u => base - 5 - (H * 0.86 - 5) * (1 - (2 * u - 1) ** 2);
    const hi = u => base - H * 0.42 - H * 0.58 * (1 - (2 * u - 1) ** 2);
    const n = 28;
    const X = u => x0 + span * u;
    c.lineJoin = 'round';
    // hangers and columns
    c.strokeStyle = h.rgba(steel, 0.65);
    c.lineWidth = 0.9;
    c.beginPath();
    for (let i = 1; i < n; i++) {
      c.moveTo(X(i / n), lo(i / n));
      c.lineTo(X(i / n), deck);
    }
    c.stroke();
    // truss web
    c.strokeStyle = steel;
    c.lineWidth = Math.max(0.8, span * 0.0026);
    c.beginPath();
    for (let i = 0; i < n; i++) {
      const a = i / n;
      const b = (i + 1) / n;
      c.moveTo(X(a), hi(a));
      c.lineTo(X(a), lo(a));
      c.moveTo(X(a), (i < n / 2 ? hi : lo)(a));
      c.lineTo(X(b), (i < n / 2 ? lo : hi)(b));
    }
    c.stroke();
    [[lo, 0.011], [hi, 0.009]].forEach(([f, w]) => {
      c.lineWidth = Math.max(2, span * w);
      c.strokeStyle = steel;
      c.beginPath();
      for (let i = 0; i <= 40; i++) c.lineTo(X(i / 40), f(i / 40));
      c.stroke();
      c.lineWidth *= 0.3;
      c.strokeStyle = 'rgba(255,255,255,.35)';
      c.stroke();
    });
    // road with approach spans on piers
    const ex = span * 0.3;
    c.fillStyle = h.shade(steel, 0.85);
    c.fillRect(from, deck, x0 + span + ex - from, Math.max(4, span * 0.014));
    c.fillStyle = 'rgba(255,255,255,.35)';
    c.fillRect(from, deck, x0 + span + ex - from, 1);
    for (let i = 1; i < 30; i++) [-1, 1].forEach(d => {
      const q = d < 0 ? x0 - (ex * i) / 4.4 : x0 + span + (ex * i) / 4.4;
      if (q < from || q > x0 + span + ex) return;
      c.fillStyle = h.lin(c, deck, base, [[0, st[0]], [1, st[1]]]);
      c.fillRect(q - 2, deck + 4, 4, base - deck);
    });
    // pylons in pairs
    [-1, 1].forEach(d => {
      const q = d < 0 ? x0 : x0 + span;
      [[d * 0.04, 0.84], [0, 1]].forEach(([o, tone]) => {
        const px = q + o * span;
        const w = span * 0.034;
        const top = base - H * 0.72;
        c.fillStyle = h.lin(c, top, base, [[0, h.shade(st[0], tone)], [1, h.shade(st[1], tone)]]);
        c.beginPath();
        c.moveTo(px - w * 0.8, base + 6);
        c.lineTo(px - w * 0.6, deck);
        c.lineTo(px - w * 0.5, top);
        c.lineTo(px + w * 0.5, top);
        c.lineTo(px + w * 0.6, deck);
        c.lineTo(px + w * 0.8, base + 6);
        c.fill();
        c.fillStyle = h.shade(st[0], tone * 1.1);
        c.fillRect(px - w * 0.6, top - 1, w * 1.2, 3);
        c.fillStyle = E.dark ? '#ffd98a' : 'rgba(40,30,50,.4)';
        c.fillRect(px - w * 0.12, top + H * 0.1, w * 0.24, H * 0.12);
        c.fillStyle = 'rgba(20,14,40,.16)';
        c.fillRect(px + w * 0.2, top + 2, w * 0.3, base - top);
      });
    });
    if (E.dark) {
      const fw = E.w.wx === 'firework';
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const col = fw ? ['#ff7ac0', '#ffd23a', '#7ad8ff'][i % 3] : '#ffe2a0';
        c.drawImage(h.glow(col, 32), X(u) - 4, hi(u) - 4, 8, 8);
        h.ell(c, X(u), hi(u), 1.1, 1.1, '#fffbe8');
      }
      for (let q = from, i = 0; q < x0 + span + ex; q += 13, i++) h.ell(c, q, deck - 1.4, 1.4, 1, i % 2 ? '#fff0c0' : '#ff9a80');
    }
  }
  function goldTower(c, E, x, base, H) {
    const { h, ph } = E;
    const k = dimOf(ph);
    c.fillStyle = h.shade('#c8b88a', k);
    c.fillRect(x - H * 0.014, base - H * 0.8, H * 0.028, H * 0.8);
    c.fillRect(x - 0.7, base - H * 1.06, 1.4, H * 0.3);
    c.fillStyle = h.lin(c, base - H * 0.9, base - H * 0.74, [[0, h.shade('#ffe08a', k * 1.1)], [1, h.shade('#c88a2a', k)]]);
    c.beginPath();
    [[-0.035, 0.74], [-0.075, 0.81], [-0.06, 0.88], [0.06, 0.88], [0.075, 0.81], [0.035, 0.74]].forEach(([a, b]) => c.lineTo(x + H * a, base - H * b));
    c.fill();
    c.fillStyle = E.dark ? '#fff0b8' : 'rgba(80,50,30,.5)';
    c.fillRect(x - H * 0.066, base - H * 0.825, H * 0.132, H * 0.02);
    if (E.dark) c.drawImage(h.glow('#ffd27a', 32), x - H * 0.13, base - H * 0.94, H * 0.26, H * 0.24);
  }
  // a yacht under sail, y = waterline
  function yacht(c, E, x, y, s, col, flip) {
    const { h, ph } = E;
    const k = dimOf(ph);
    c.save();
    c.translate(x, y);
    h.ell(c, 0, 1.5 * s, 22 * s, 2.8 * s, 'rgba(6,20,50,.26)');
    c.scale(flip ? -s : s, s);
    c.rotate(0.05);
    P(c, h.lin(c, -56, -8, [[0, h.shade('#ffffff', k * 1.02)], [1, h.shade('#dbe6f4', k)]]), 'M1.5 -57C10 -40 17 -24 20 -9.4L1.5 -8Z');
    L(c, h.rgba('#7a90b0', 0.45), 0.6, 'M1.5 -44L8.6 -43M1.5 -32L13.6 -31M1.5 -20L17.4 -19.4');
    P(c, h.lin(c, -52, -8, [[0, h.shade(col, k * 1.15)], [1, h.shade(col, k * 0.85)]]), 'M-.5 -53C-14 -40 -23 -24 -21 -10C-14 -13 -6 -12 -.5 -9Z');
    P(c, 'rgba(255,255,255,.24)', 'M-.5 -53C-9 -38 -14 -24 -13 -11.6C-9 -12 -4 -11 -.5 -9Z');
    L(c, h.shade('#7a6a5a', k), 1.1, 'M.5 -58V-6');
    P(c, h.lin(c, -8, 2, [[0, h.shade('#ffffff', k)], [1, h.shade('#9fb4d0', k)]]), 'M-22 -7.4C-10 -5.6 8 -5.6 21 -7.4L18 0C14 2.4 -12 2.4 -16 0Z');
    L(c, h.shade(col, k * 0.8), 1.3, 'M-19.6 -4C-8 -2.4 8 -2.4 19.6 -4');
    if (E.dark) {
      c.drawImage(h.glow('#ffd98a', 32), -10, -17, 20, 20);
      h.ell(c, 0.5, -59, 1.3, 1.3, '#fff6d0');
    }
    L(c, 'rgba(255,255,255,.55)', 1.1, 'M-26 2.6C-20 .6 -14 2.6 -8 2.8M4 3H22');
    c.restore();
  }
  // the small green and cream harbour ferry
  function greenFerry(c, E, x, y, s) {
    const { h, ph } = E;
    const k = dimOf(ph);
    c.save();
    c.translate(x, y);
    c.scale(s, s);
    h.ell(c, 0, 2, 35, 3.4, 'rgba(6,20,50,.26)');
    P(c, h.lin(c, -9, 2, [[0, h.shade('#2f8a5a', k)], [1, h.shade('#14503a', k)]]), 'M-35 -9.5H35C33 -3 30 1 26 2H-26C-30 1 -33 -3 -35 -9.5Z');
    L(c, h.shade('#ffd23a', k), 1.3, 'M-34 -7.4H34');
    P(c, h.lin(c, -26, -9, [[0, h.shade('#fff8e4', k)], [1, h.shade('#e4d4ac', k)]]), 'M-29 -18H29V-9.5H-29ZM-21 -26H21V-18H-21Z');
    P(c, h.shade('#2f8a5a', k), 'M-31 -19.4H31V-17.4H-31ZM-23 -27.6H23V-25.6H-23Z');
    P(c, h.shade('#fff8e4', k), 'M-18 -33H-9V-27.6H-18ZM9 -33H18V-27.6H9Z');
    P(c, h.shade('#2f8a5a', k), 'M-3.4 -35H3.4V-27.6H-3.4Z');
    c.fillStyle = E.dark ? '#ffe39a' : h.shade('#3a6078', k);
    for (let i = 0; i < 9; i++) c.fillRect(-26 + i * 6, -16, 3.8, 3.8);
    for (let i = 0; i < 6; i++) c.fillRect(-17.6 + i * 6.2, -24, 3.8, 3.6);
    [-16.4, 10.6].forEach(a => c.fillRect(a, -31.6, 5.8, 2.4));
    if (E.dark) c.drawImage(h.glow('#ffcf7a', 64), -36, -34, 72, 36);
    L(c, 'rgba(255,255,255,.55)', 1.2, 'M-40 3C-34 0 -28 3 -22 3M-12 3.4H18');
    c.restore();
  }
  // a tall layered island pine
  function islandPine(c, E, x, base, H) {
    const { h, ph } = E;
    c.fillStyle = h.shade('#6a4a3a', dimOf(ph));
    c.fillRect(x - 1.2, base - H * 0.95, 2.4, H * 0.95);
    for (let i = 0; i < 9; i++) {
      const y = base - H * (0.16 + i * 0.09);
      const w = H * 0.24 * (1 - i * 0.1);
      c.fillStyle = h.shade(h.LEAF[ph], 0.72 + (i % 2) * 0.24);
      c.beginPath();
      c.moveTo(x, y - H * 0.075);
      c.quadraticCurveTo(x - w * 0.5, y - H * 0.01, x - w, y - H * 0.03);
      c.quadraticCurveTo(x - w * 0.4, y + H * 0.045, x, y + H * 0.01);
      c.quadraticCurveTo(x + w * 0.4, y + H * 0.045, x + w, y - H * 0.03);
      c.quadraticCurveTo(x + w * 0.5, y - H * 0.01, x, y - H * 0.075);
      c.fill();
    }
  }
  function bush(c, E, r, x0, x1, y, q) {
    const { h, ph } = E;
    for (let X = x0; X < x1; X += q * (0.7 + r() * 0.6)) {
      const k = q * (0.7 + r() * 0.6);
      h.ell(c, X, y - k * 0.4, k, k * 0.85, h.shade(h.LEAF[ph], 0.85 + r() * 0.5));
      h.ell(c, X - k * 0.25, y - k * 0.7, k * 0.5, k * 0.38, 'rgba(255,255,255,.08)');
    }
  }

  const sydney = {
    icon: '🦘',
    n: ['Sydney', 'Sydney'],
    d: ['White sails of the Opera House and the great steel arch over a blue harbour', 'Nhà hát Con Sò trắng muốt và cầu vòm thép soi bóng xuống cảng biển xanh'],
    wx: [['clear', 32], ['wind', 18], ['rain', 14], ['storm', 10], ['rainbow', 10], ['firework', 10], ['fog', 6]],
    feat: ['🪃', 'Harbour Skipper', 'Thuyền Trưởng Vịnh Sydney'],
    track: 'boss-kraken',
    water: {
      night: ['#3a66a0', '#1e4480', '#102c5c', '#081a3c'],
      dawn: ['#e0a6a8', '#7f88b2', '#36669a', '#173c6a'],
      day: ['#92dcf4', '#38a4dc', '#1a6fb8', '#0f4a8a'],
      dusk: ['#e08f84', '#805a92', '#34407c', '#17204c'],
    },
    far(x, E) {
      const { W: w, HZ, h, ph } = E;
      const g = h.GREEN[ph];
      h.ridge(x, w, HZ, HZ * 0.93, 8, 96, 31, 1.4, [h.shade(g[0], 0.9), h.shade(g[1], 0.9)], false);
      const big = Math.min(HZ * 0.5, w * 0.3);
      towers(x, E, E.spot(0, -0.02), E.spot(0.25, 0.44), HZ + 2, big, 2000, 'back', u => 0.4 + 0.55 * Math.sin(Math.min(1, u * 1.1 + 0.1) * Math.PI));
      goldTower(x, E, E.spot(0.12, 0.085), HZ, Math.min(HZ * 0.68, w * 0.4));
    },
    near(t, E) {
      const { W: w, HZ, h, ph } = E;
      const leaf = h.LEAF[ph];
      const r = h.rng(1973);
      const span = Math.min(w * 0.5, HZ * 1.72);
      const mid = E.spot(0.7, 0.695);
      // the north shore
      t.fillStyle = h.lin(t, HZ - 26, HZ + 8, [[0, h.shade(leaf, 1.3)], [1, h.shade(leaf, 0.75)]]);
      t.beginPath();
      t.moveTo(mid + span * 0.36, HZ + 8);
      t.quadraticCurveTo(mid + span * 0.5, HZ - 8, mid + span * 0.62, HZ - 12);
      t.quadraticCurveTo(w * 0.98, HZ - 24, w + 10, HZ - 18);
      t.lineTo(w + 10, HZ + 8);
      t.fill();
      archBridge(t, E, mid, HZ + 4, span, E.spot(0.2, 0.265));
      bush(t, E, r, mid + span * 0.56, w + 8, HZ + 1, 9);
      const roof = ['#d8694a', '#c85a5a', '#e08a4a'];
      const k = dimOf(ph);
      for (let i = 0, X = mid + span * 0.6; X < w; X += 22 + r() * 16, i++) {
        const y = HZ - 7 - r() * 6;
        t.fillStyle = h.shade('#fff0dc', k);
        t.fillRect(X, y - 8, 12, 9);
        t.fillStyle = h.shade(roof[i % 3], k);
        t.beginPath();
        t.moveTo(X - 2, y - 8);
        t.lineTo(X + 6, y - 14);
        t.lineTo(X + 14, y - 8);
        t.fill();
        t.fillStyle = E.dark ? '#ffd98a' : '#5a7a98';
        t.fillRect(X + 2, y - 5.6, 3, 3);
        t.fillRect(X + 7.4, y - 5.6, 3, 3);
      }
      // the gardens on the point
      const s = Math.min(HZ * 0.45, w * 0.155) / 100;
      const ox = E.spot(0.2, 0.265);
      t.fillStyle = h.lin(t, HZ - 14, HZ + 8, [[0, h.shade(leaf, 1.25)], [1, h.shade(leaf, 0.7)]]);
      t.beginPath();
      t.moveTo(-5, HZ + 8);
      t.lineTo(-5, HZ - 14);
      t.quadraticCurveTo(ox - 150 * s, HZ - 12, ox - 60 * s, HZ + 8);
      t.fill();
      const room = ox - 165 * s;
      for (let i = 0; i < Math.min(5, Math.round(room / 22)); i++) islandPine(t, E, 10 + i * 24, HZ - 4, HZ * (0.34 - (i % 2) * 0.1));
      bush(t, E, r, -4, ox - 138 * s, HZ + 1, 10);
      opera(t, E, ox, HZ + 1, s);
    },
    front(x, E) {
      const { W: w, HZ } = E;
      yacht(x, E, w * 0.52, HZ + 36, 0.62, '#ff6a5a', false);
      greenFerry(x, E, w * 0.36, HZ + 58, 0.78);
      yacht(x, E, w * 0.7, HZ + 96, 1, '#ffb52e', true);
      E.fleet((bx, by, s) => yacht(x, E, bx, by + 6, s * 0.9, bx > w / 2 ? '#3ab0d8' : '#8a6ae0', bx > w / 2));
    },
  };

  // ================================================================ beasts
  const ART = K => {
    const { glow, rgba, shade, lerp, at, off, strip, flesh, shine, scales, fan, veil, ridge, spikes, dot, lamp, line, poly, eye, fangs, sparks, noble, paddle, through, PAINT, flat } = K;
    const lg = (c, x0, y0, x1, y1, ...cs) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      cs.forEach((q, i) => g.addColorStop(i / (cs.length - 1), q));
      return g;
    };
    // smooth curve through [[t, v], ...]
    const curve = (tab, t) => {
      let i = 0;
      while (i < tab.length - 2 && t > tab[i + 1][0]) i++;
      const sl = j => {
        const a = tab[Math.max(0, j - 1)];
        const b = tab[Math.min(tab.length - 1, j + 1)];
        return (b[1] - a[1]) / (b[0] - a[0] || 1);
      };
      const [a, va] = tab[i];
      const [b, vb] = tab[i + 1];
      const d = b - a;
      const u = Math.max(0, Math.min(1, (t - a) / d));
      const u2 = u * u;
      const u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * d * sl(i) + (3 * u2 - 2 * u3) * vb + (u3 - u2) * d * sl(i + 1);
    };
    // a round living eye with no expression: rim, iris, pupil, glint
    const look = (c, x, y, r, iris = '#d8c890') => {
      dot(c, x, y, r * 1.18, r * 1.18, 'rgba(16,18,34,.7)');
      dot(c, x, y, r, r, iris);
      dot(c, x - r * 0.05, y, r * 0.58, r * 0.58, '#0c0f1c');
      dot(c, x - r * 0.3, y - r * 0.34, r * 0.24, r * 0.24, '#fff');
    };

    // ---- the species painter: every fish below hands it the field marks of the real animal.
    // up/dn: height above and below the axis along the body; fins: [t0, t1, side, [[u, height]...], opt]; tail: [kind, size, opt]
    function fishy(c, m) {
      const x0 = m.x0 == null ? -0.48 : m.x0;
      const len = m.len || 0.82;
      const X = t => x0 + t * len;
      const U = t => -curve(m.up, t);
      const N = t => curve(m.dn, t);
      const Y = (t, k) => (k > 0 ? U(t) * k : -N(t) * k); // k: 1 = back, -1 = belly
      const F = { X, U, N, Y };
      const body = new Path2D();
      for (let i = 0; i <= 60; i++) body.lineTo(X(i / 60), U(i / 60));
      for (let i = 60; i >= 0; i--) body.lineTo(X(i / 60), N(i / 60));
      body.closePath();
      F.body = body;
      const fin = (t0, t1, side, tab, o = {}) => {
        const col = o.col || m.fin;
        const n = o.rays || 9;
        const hi = [];
        const lo = [];
        const at0 = t => (side > 0 ? U(t) * 0.94 : N(t) * 0.94);
        for (let i = 0; i <= n * 4; i++) {
          const u = i / (n * 4);
          const t = lerp(t0, t1, u);
          const cut = 1 - (o.spiny ? 0.3 : 0.07) * Math.sin(((u * n) % 1) * Math.PI);
          const H = curve(tab, u) * cut;
          lo.push([X(t), at0(t)]);
          hi.push([X(t) + H * (o.lean == null ? 0.45 : o.lean), at0(t) - side * H]);
        }
        c.beginPath();
        lo.forEach(q => c.lineTo(...q));
        hi.slice().reverse().forEach(q => c.lineTo(...q));
        c.closePath();
        const H = Math.max(...tab.map(q => q[1]));
        const y0 = at0((t0 + t1) / 2);
        c.fillStyle = lg(c, 0, y0, 0, y0 - side * H, rgba(col, o.a || 0.96), rgba(o.tip || col, o.ta || 0.88));
        c.fill();
        if (o.edge) {
          c.strokeStyle = o.edge;
          c.lineWidth = o.ew || 0.01;
          c.beginPath();
          hi.forEach(q => c.lineTo(...q));
          c.stroke();
        }
        c.strokeStyle = o.ray || rgba('#10142a', 0.26);
        c.lineWidth = o.spiny ? 0.0065 : 0.004;
        c.beginPath();
        for (let i = 0; i <= n; i++) {
          c.moveTo(...lo[i * 4]);
          c.lineTo(...hi[i * 4]);
        }
        c.stroke();
        if (o.on) o.on(hi, lo);
      };
      if (m.under) m.under(c, F);
      // tail
      const ex = X(1) - 0.012;
      const ey = (U(1) + N(1)) / 2;
      const eh = (N(1) - U(1)) / 2;
      const [kind, size, o = {}] = m.tail;
      const tc = o.col || m.fin;
      const sp = o.spread || size * 0.85;
      const tail = new Path2D();
      const back = { fork: 0.5, deep: 0.38, notch: 0.8, trunc: 0.96, round: 1.16, lunate: 0.3 }[kind];
      tail.moveTo(ex, ey - eh);
      tail.quadraticCurveTo(ex + size * 0.35, ey - eh - sp * 0.16, ex + size * (kind === 'round' ? 0.86 : 1), ey - sp * (kind === 'round' ? 0.72 : 1));
      if (kind === 'round') tail.bezierCurveTo(ex + size * 1.16, ey - sp * 0.4, ex + size * 1.16, ey + sp * 0.4, ex + size * 0.86, ey + sp * 0.72);
      else {
        tail.quadraticCurveTo(ex + size * (back * 0.75 + 0.2), ey - sp * 0.38, ex + size * back, ey);
        tail.quadraticCurveTo(ex + size * (back * 0.75 + 0.2), ey + sp * 0.38, ex + size, ey + sp);
      }
      tail.quadraticCurveTo(ex + size * 0.35, ey + eh + sp * 0.16, ex, ey + eh);
      tail.closePath();
      c.fillStyle = lg(c, ex, 0, ex + size, 0, tc, o.tip || tc);
      c.fill(tail);
      c.save();
      c.clip(tail);
      if (o.low) {
        c.fillStyle = o.low;
        c.fillRect(ex, ey + sp * 0.62, size * 1.3, sp);
      }
      if (o.on) o.on(ex, ey, size, sp);
      c.strokeStyle = o.ray || rgba('#10142a', 0.22);
      c.lineWidth = 0.004;
      c.beginPath();
      for (let i = -5; i <= 5; i++) {
        c.moveTo(ex, ey + (eh * i) / 6);
        c.lineTo(ex + size * 1.1, ey + (sp * i) / 5);
      }
      c.stroke();
      c.restore();
      if (o.edge) {
        c.strokeStyle = o.edge;
        c.lineWidth = o.ew || 0.012;
        c.stroke(tail);
      }
      (m.fins || []).forEach(f => fin(...f));
      // the pelvic fin on the far side, then the body
      if (m.pelvic) {
        const [t, l, col, a = 1.0] = m.pelvic;
        fan(c, X(t), N(t) * 0.9, a + 0.35, a - 0.2, l, col || m.fin, { n: 4, ray: 0.2, root: 0.018, ta: 0.9 });
      }
      c.fillStyle = lg(c, 0, -curve(m.up, 0.35), 0, curve(m.dn, 0.35), ...(m.grad || [m.top, m.body, m.body, m.belly]));
      c.fill(body);
      c.save();
      c.clip(body);
      if (m.pre) m.pre(c, F);
      if (m.scales) {
        const [col, sz = 0.034, t0 = 0.25] = m.scales;
        c.strokeStyle = col;
        c.lineWidth = 0.0045;
        c.beginPath();
        let k = 0;
        for (let x = X(t0); x < X(0.99); x += sz * 0.8, k++) for (let y = -0.3 + (k % 2) * sz * 0.5; y < 0.3; y += sz) {
          c.moveTo(x + sz * 0.1, y - sz * 0.5);
          c.quadraticCurveTo(x + sz * 0.95, y, x + sz * 0.1, y + sz * 0.5);
        }
        c.stroke();
      }
      if (m.marks) m.marks(c, F);
      // roundness: a lit back, a dark keel
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        for (let j = 0; j <= 24; j++) c.lineTo(X(0.05 + j * 0.036), Y(0.05 + j * 0.036, 0.72 - i * 0.02));
        for (let j = 24; j >= 0; j--) c.lineTo(X(0.05 + j * 0.036), Y(0.05 + j * 0.036, 0.4 + i * 0.05));
        c.fillStyle = `rgba(255,255,255,${m.gloss == null ? 0.07 : m.gloss})`;
        c.fill();
      }
      c.restore();
      c.strokeStyle = rgba('#0c1024', 0.3);
      c.lineWidth = 0.006;
      [U, N].forEach(f => {
        c.beginPath();
        for (let i = 0; i <= 60; i++) c.lineTo(X(i / 60), f(i / 60));
        c.stroke();
      });
      // gill cover
      if (m.gill) {
        const g = m.gill;
        const gx = X(g);
        c.strokeStyle = rgba('#0c1024', 0.4);
        c.lineWidth = 0.0085;
        c.beginPath();
        c.moveTo(gx - 0.012, U(g) * 0.62);
        c.quadraticCurveTo(gx + 0.045, (U(g) + N(g)) / 2, gx - 0.03, N(g) * 0.86);
        c.stroke();
      }
      if (m.mouth) {
        // [length, slope, lips colour]: from the tip of the snout backwards
        const [l, dy0, lip] = m.mouth;
        const dy = dy0 * 0.55;
        const my = m.my || 0;
        const mx = x0 + (m.mx || 0);
        if (lip) line(c, lip, 0.02, mx + 0.006, my + 0.006, mx + l * 0.5, my + dy * 0.35 + 0.004, mx + l, my + dy);
        line(c, rgba('#160c18', 0.85), 0.008, mx + 0.002, my, mx + l * 0.5, my + dy * 0.3, mx + l, my + dy);
      }
      if (m.eye) {
        const [t, k, r, iris] = m.eye;
        look(c, X(t), Y(t, k), r, iris);
      }
      if (m.pec) {
        const [t, k, a, l, col, w = 0.4] = m.pec;
        fan(c, X(t), Y(t, k), a + w, a - w, l, col || m.fin, { n: 6, ray: 0.28, root: 0.018, notch: 0.08, a: 0.95, ta: 0.85 });
      }
      if (m.over) m.over(c, F);
      return F;
    }
    // bars across the body: [[t, width, k0, k1]...]
    const bars = (c, F, list, col, lean = 0) => {
      c.fillStyle = col;
      list.forEach(([t, w, k0 = 1, k1 = -1]) => {
        c.beginPath();
        c.moveTo(F.X(t - w / 2), F.Y(t - w / 2, k0));
        c.lineTo(F.X(t + w / 2), F.Y(t + w / 2, k0));
        c.quadraticCurveTo(F.X(t + w * 0.8) + lean, 0, F.X(t + w * 0.32), F.Y(t, k1));
        c.lineTo(F.X(t - w * 0.32), F.Y(t, k1));
        c.quadraticCurveTo(F.X(t - w * 0.3) + lean, 0, F.X(t - w / 2), F.Y(t - w / 2, k0));
        c.fill();
      });
    };
    const lineOn = (c, F, k, t0, t1, col, w, bow = 0) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      for (let i = 0; i <= 30; i++) {
        const u = i / 30;
        const t = lerp(t0, t1, u);
        c.lineTo(F.X(t), F.Y(t, k + bow * Math.sin(u * Math.PI)));
      }
      c.stroke();
    };
    const freckle = (c, F, n, col, r, t0, t1, k0, k1, seed = 37) => {
      for (let i = 0; i < n; i++) {
        const t = lerp(t0, t1, ((i * seed) % 97) / 97);
        const k = lerp(k0, k1, ((i * 53) % 89) / 89);
        const q = r * (0.7 + ((i * 7) % 5) * 0.16);
        dot(c, F.X(t), F.Y(t, k), q, q * 0.85, col);
      }
    };

    // ================ New York
    // mummichog: stubby, blunt flat head, upturned mouth, one dorsal far back, round tail, thin silver bars, yellow belly
    const nymummi = c => fishy(c, {
      x0: -0.42, len: 0.66, top: '#4a5a34', body: '#7f8c4c', belly: '#f2dc6a', fin: '#a8a04a',
      up: [[0, 0.02], [0.06, 0.055], [0.25, 0.1], [0.45, 0.115], [0.7, 0.095], [0.9, 0.068], [1, 0.064]],
      dn: [[0, 0.012], [0.05, 0.05], [0.25, 0.11], [0.45, 0.13], [0.7, 0.1], [0.9, 0.066], [1, 0.062]],
      fins: [[0.6, 0.84, 1, [[0, 0.05], [0.4, 0.1], [1, 0.06]], { tip: '#e0c850' }], [0.62, 0.82, -1, [[0, 0.05], [0.4, 0.1], [1, 0.05]], { col: '#e8c83a' }]],
      tail: ['round', 0.16, { spread: 0.15, tip: '#e0c850' }], pelvic: [0.5, 0.06, '#e8c83a'],
      marks: (g, F) => bars(g, F, [0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.94].map(t => [t, 0.022, 0.75, -0.7]), 'rgba(240,248,232,.75)'),
      scales: ['rgba(30,40,20,.2)', 0.036], gill: 0.24, mouth: [0.05, 0.035, '#8f9a5a'], my: -0.012, eye: [0.12, 0.3, 0.026, '#e8c85a'], pec: [0.27, -0.25, 0.35, 0.11, '#e0c850'],
    });
    // scup: deep oval, small mouth, long spiny dorsal, long pointed pectoral, forked tail, faint bars, blue flecks
    const nyscup = c => fishy(c, {
      x0: -0.44, len: 0.7, top: '#7d86a4', body: '#cdd6e6', belly: '#ffffff', fin: '#9aa2ba',
      up: [[0, 0.01], [0.07, 0.07], [0.16, 0.16], [0.34, 0.225], [0.55, 0.19], [0.8, 0.085], [0.93, 0.038], [1, 0.038]],
      dn: [[0, 0.02], [0.08, 0.065], [0.25, 0.14], [0.45, 0.165], [0.7, 0.115], [0.88, 0.044], [1, 0.036]],
      fins: [[0.27, 0.86, 1, [[0, 0.045], [0.18, 0.1], [0.55, 0.065], [0.75, 0.06], [1, 0.03]], { spiny: 1, rays: 15 }], [0.6, 0.86, -1, [[0, 0.06], [0.3, 0.05], [1, 0.03]], { rays: 9 }]],
      tail: ['fork', 0.2, { spread: 0.19 }], pelvic: [0.36, 0.1],
      marks: (g, F) => {
        bars(g, F, [[0.3, 0.07], [0.44, 0.07], [0.58, 0.06], [0.71, 0.05], [0.84, 0.04]].map(q => [...q, 1, -0.3]), 'rgba(90,96,130,.3)');
        freckle(g, F, 46, 'rgba(70,176,238,.75)', 0.0075, 0.24, 0.92, 0.85, -0.4);
        lineOn(g, F, 0.98, 0.26, 0.9, 'rgba(80,190,240,.7)', 0.012);
      },
      scales: ['rgba(80,90,130,.22)', 0.034], gill: 0.26, mouth: [0.045, 0.022, '#c8b0b8'], my: 0.014, eye: [0.17, 0.42, 0.03, '#f0d880'], pec: [0.29, -0.12, 0.35, 0.2, '#b8c0d4', 0.2],
    });
    // white perch: deep silver-olive, arched back, spiny then soft dorsal, no stripes at all
    const nywperch = c => fishy(c, {
      x0: -0.45, len: 0.74, top: '#56694c', body: '#b9c6a8', belly: '#fbfdf4', fin: '#7f8a7c',
      up: [[0, 0.006], [0.08, 0.05], [0.2, 0.115], [0.36, 0.17], [0.55, 0.145], [0.8, 0.07], [0.94, 0.044], [1, 0.044]],
      dn: [[0, 0.02], [0.08, 0.06], [0.25, 0.105], [0.45, 0.12], [0.7, 0.09], [0.88, 0.048], [1, 0.044]],
      fins: [[0.3, 0.54, 1, [[0, 0.05], [0.25, 0.125], [1, 0.02]], { spiny: 1, rays: 9 }], [0.55, 0.8, 1, [[0, 0.095], [0.3, 0.09], [1, 0.03]], { rays: 10 }], [0.64, 0.82, -1, [[0, 0.085], [0.3, 0.08], [1, 0.03]], { rays: 8 }]],
      tail: ['notch', 0.17, { spread: 0.15 }], pelvic: [0.32, 0.1, '#d6b6b8'],
      marks: (g, F) => {
        lineOn(g, F, 0.32, 0.26, 0.98, 'rgba(50,60,50,.45)', 0.006, 0.12);
        dot(g, F.X(0.1), 0.045, 0.08, 0.045, 'rgba(170,110,190,.35)');
      },
      scales: ['rgba(60,80,50,.34)', 0.03], gill: 0.25, mouth: [0.085, 0.03, '#a8a8a0'], my: 0.012, eye: [0.15, 0.4, 0.028, '#e8dca0'], pec: [0.28, -0.25, 0.4, 0.13, '#a8b09c'],
    });
    // winter flounder: a flat oval, both eyes on one side, fins all the way round, small mouth, mottled mud
    const nyflounder = c => fishy(c, {
      x0: -0.44, len: 0.72, grad: ['#6a5236', '#86683f', '#8a6c42', '#6a5236'], fin: '#8a6a40', gloss: 0.035,
      up: [[0, 0.012], [0.06, 0.05], [0.2, 0.135], [0.42, 0.205], [0.65, 0.17], [0.86, 0.075], [0.95, 0.042], [1, 0.042]],
      dn: [[0, 0.014], [0.06, 0.05], [0.2, 0.135], [0.42, 0.205], [0.65, 0.17], [0.86, 0.075], [0.95, 0.042], [1, 0.042]],
      fins: [[0.1, 0.93, 1, [[0, 0.02], [0.5, 0.1], [1, 0.02]], { rays: 30, lean: 0.35, tip: '#a88a5a' }], [0.2, 0.93, -1, [[0, 0.02], [0.45, 0.1], [1, 0.02]], { rays: 26, lean: 0.35, tip: '#a88a5a' }]],
      tail: ['round', 0.16, { spread: 0.13, tip: '#a88a5a' }],
      marks: (g, F) => {
        freckle(g, F, 34, 'rgba(52,34,18,.4)', 0.026, 0.2, 0.96, 0.95, -0.95);
        freckle(g, F, 40, 'rgba(216,186,126,.5)', 0.012, 0.16, 0.96, 0.95, -0.95, 41);
        lineOn(g, F, 0.02, 0.24, 1, 'rgba(50,32,16,.6)', 0.007, 0.05);
      },
      scales: ['rgba(50,32,16,.2)', 0.026], gill: 0.23,
      over: (g, F) => {
        line(g, '#2a1a10', 0.01, F.X(0) + 0.002, 0.012, F.X(0) + 0.024, 0.026, F.X(0) + 0.05, 0.022);
        [[0.1, -0.035], [0.135, 0.028]].forEach(([t, y]) => {
          dot(g, F.X(t), y, 0.036, 0.032, '#94744a');
          look(g, F.X(t), y - 0.003, 0.021, '#e0c070');
        });
        fan(g, F.X(0.27), 0.03, 0.35, -0.35, 0.1, '#a88a5a', { n: 6, ray: 0.2 });
      },
    });
    // shad: slab-sided silver with a saw keel, deep fork, one small dorsal, spots in a row behind the gill
    const nyshad = c => fishy(c, {
      x0: -0.47, len: 0.8, grad: ['#2a5a78', '#7fa8bc', '#e6eef4', '#ffffff', '#ffffff'], fin: '#a9bcc6',
      up: [[0, 0.004], [0.08, 0.05], [0.25, 0.1], [0.42, 0.118], [0.65, 0.09], [0.86, 0.04], [1, 0.03]],
      dn: [[0, 0.03], [0.08, 0.068], [0.25, 0.128], [0.45, 0.155], [0.7, 0.1], [0.88, 0.042], [1, 0.03]],
      fins: [[0.42, 0.56, 1, [[0, 0.1], [0.4, 0.07], [1, 0.035]], { rays: 8 }], [0.72, 0.89, -1, [[0, 0.045], [0.5, 0.028], [1, 0.02]], { rays: 8 }]],
      tail: ['deep', 0.24, { spread: 0.18, tip: '#6f8894' }], pelvic: [0.48, 0.055],
      marks: (g, F) => {
        [0.27, 0.35, 0.42, 0.49, 0.56, 0.62].forEach((t, i) => dot(g, F.X(t), F.Y(t, 0.42), i ? 0.012 - i * 0.0008 : 0.021, i ? 0.012 - i * 0.0008 : 0.021, 'rgba(24,34,54,.8)'));
        for (let i = 0; i < 17; i++) poly(g, 'rgba(120,140,160,.6)', F.X(0.24 + i * 0.03), F.N(0.24 + i * 0.03), F.X(0.255 + i * 0.03), F.N(0.255 + i * 0.03) - 0.02, F.X(0.27 + i * 0.03), F.N(0.27 + i * 0.03));
      },
      scales: ['rgba(70,100,130,.32)', 0.042], gill: 0.23, mouth: [0.08, 0.05], my: 0.002, eye: [0.12, 0.05, 0.029, '#f0ead0'], pec: [0.25, -0.6, 0.4, 0.1, '#c8d6de', 0.25],
    });
    // sea robin: armoured shovel head, butterfly pectorals, three walking rays, eye-spot on the first dorsal
    const nyrobin = c => fishy(c, {
      x0: -0.47, len: 0.84, top: '#8a3f24', body: '#c4683c', belly: '#fbead6', fin: '#b86a40',
      up: [[0, 0.008], [0.06, 0.035], [0.15, 0.1], [0.25, 0.11], [0.45, 0.085], [0.75, 0.045], [1, 0.024]],
      dn: [[0, 0.02], [0.08, 0.045], [0.2, 0.075], [0.4, 0.07], [0.75, 0.036], [1, 0.022]],
      fins: [[0.29, 0.46, 1, [[0, 0.09], [0.25, 0.14], [1, 0.02]], { spiny: 1, rays: 8, on: hi => {
        const q = hi[14];
        dot(c, q[0] - 0.008, q[1] + 0.045, 0.024, 0.022, '#fbead6');
        dot(c, q[0] - 0.008, q[1] + 0.045, 0.018, 0.016, '#1a1018');
      } }], [0.5, 0.88, 1, [[0, 0.075], [0.3, 0.07], [1, 0.025]], { rays: 13 }], [0.5, 0.86, -1, [[0, 0.055], [0.4, 0.05], [1, 0.02]], { rays: 12, col: '#d89a70' }]],
      tail: ['notch', 0.13, { spread: 0.095, tip: '#8a3f24' }], pelvic: [0.25, 0.11, '#f0c8a0'],
      marks: (g, F) => {
        bars(g, F, [[0.38, 0.06, 1, 0], [0.54, 0.06, 1, 0], [0.7, 0.05, 1, 0], [0.85, 0.05, 1, 0]], 'rgba(96,36,20,.45)');
        freckle(g, F, 30, 'rgba(96,36,20,.5)', 0.008, 0.25, 0.95, 0.9, 0);
        // the bony helmet
        poly(g, 'rgba(110,50,30,.35)', F.X(0), 0, F.X(0.16), -0.12, F.X(0.3), -0.12, F.X(0.27), 0.0, F.X(0.2), 0.05);
        for (let i = 0; i < 7; i++) line(g, 'rgba(255,220,180,.4)', 0.005, F.X(0.17), -0.05, F.X(0.2), -0.05 + i * 0.012, F.X(0.27), -0.095 + i * 0.022);
        lineOn(g, F, 0.1, 0.28, 1, 'rgba(255,230,200,.6)', 0.007);
      },
      mouth: [0.09, 0.022, '#d88a60'], my: 0.012, eye: [0.16, 0.66, 0.027, '#6ac8d8'],
      over: (g, F) => {
        poly(g, '#a8583a', F.X(0.27), -0.1, F.X(0.34), -0.125, F.X(0.29), -0.07);
        // wide wings with dark bands and a blue rim
        const x = F.X(0.27);
        fan(g, x, 0.03, 1.25, -0.02, u => 0.36 + 0.05 * Math.sin(u * Math.PI), '#c46a34', { n: 11, tip: '#5a2a1a', ray: 0.4, ta: 0.96, root: 0.035, notch: 0.08 });
        g.lineWidth = 0.013;
        [[0.16, 'rgba(80,30,16,.5)'], [0.24, 'rgba(80,30,16,.5)'], [0.335, 'rgba(90,190,240,.85)']].forEach(([r, col]) => {
          g.strokeStyle = col;
          g.beginPath();
          g.arc(x, 0.03, r, 0.05, 1.18);
          g.stroke();
        });
        [[-0.13, 0.17], [-0.085, 0.2], [-0.035, 0.215]].forEach(([a, b]) => {
          line(g, '#e8a878', 0.016, x - 0.02, 0.06, x + a * 0.4, b * 0.75, x + a, b);
          line(g, '#fbead6', 0.006, x - 0.02, 0.06, x + a * 0.4, b * 0.75, x + a, b);
        });
      },
    });
    // bluefish: long and stout, big jaw with a row of blades, low spiny dorsal, long soft dorsal over the anal, fork
    const nybluefish = c => fishy(c, {
      x0: -0.49, len: 0.82, top: '#1f5a72', body: '#7fb2bc', belly: '#ffffff', fin: '#4a7f8c',
      up: [[0, 0.012], [0.08, 0.062], [0.22, 0.104], [0.42, 0.12], [0.7, 0.085], [0.9, 0.04], [1, 0.036]],
      dn: [[0, 0.03], [0.08, 0.07], [0.22, 0.105], [0.42, 0.115], [0.7, 0.085], [0.9, 0.04], [1, 0.036]],
      fins: [[0.31, 0.47, 1, [[0, 0.04], [0.4, 0.05], [1, 0.015]], { spiny: 1, rays: 8 }], [0.5, 0.88, 1, [[0, 0.095], [0.3, 0.07], [1, 0.03]], { rays: 14 }], [0.54, 0.88, -1, [[0, 0.09], [0.3, 0.065], [1, 0.03]], { rays: 13 }]],
      tail: ['fork', 0.21, { spread: 0.19, tip: '#2f5f70' }], pelvic: [0.3, 0.07, '#c8dce0'],
      marks: (g, F) => {
        lineOn(g, F, 0.2, 0.26, 1, 'rgba(20,60,80,.4)', 0.006, 0.12);
        dot(g, F.X(0.285), 0.02, 0.026, 0.024, 'rgba(14,30,48,.85)');
      },
      scales: ['rgba(20,60,80,.22)', 0.026], gill: 0.25, eye: [0.13, 0.36, 0.025, '#f0d870'], pec: [0.285, -0.18, 0.4, 0.11, '#5f97a2'],
      over: (g, F) => {
        const x = F.X(0);
        P(g, '#5a1626', `M${x} .008L${x + 0.125} .036L${x + 0.03} .056Z`);
        fangs(g, x + 0.004, 0.01, x + 0.11, 0.032, 8, 0.02, 1, 1);
        fangs(g, x + 0.024, 0.055, x + 0.105, 0.042, 7, 0.018, -1, 0);
        line(g, '#a8c6cc', 0.018, x + 0.016, 0.057, x + 0.07, 0.07, x + 0.14, 0.044);
      },
    });
    // lined seahorse: upright, horse head with a tube snout and coronet, ringed trunk, pouch, curled tail, white lines
    const nyhorse = (c, sp) => {
      const S = through([[-0.03, -0.235, 0.05], [0.045, -0.17, 0.062], [0.05, -0.07, 0.082], [0.0, 0.035, 0.105], [0.0, 0.12, 0.08], [0.045, 0.205, 0.046], [0.05, 0.28, 0.032], [-0.005, 0.33, 0.026], [-0.07, 0.31, 0.021], [-0.075, 0.25, 0.017], [-0.035, 0.24, 0.012]], 120);
      fan(c, 0.085, 0.03, -0.75, 0.75, u => 0.12 + 0.03 * Math.sin(u * Math.PI), sp.fin, { n: 11, tip: '#ffe0a0', notch: 0.05, root: 0.06, ta: 0.9 });
      spikes(c, S, 0.04, 0.6, 15, () => 0.026, sp.top, { w: 0.014, tip: sp.fin, lean: 0.1 });
      flesh(c, S, sp);
      // bony rings and the white lines
      for (let i = 3; i < 34; i++) {
        const p = at(S, 0.08 + i * 0.026);
        const a = off(p, 0.98);
        const b = off(p, -0.98);
        line(c, rgba(sp.top, 0.5), 0.008, a[0], a[1], p.x, p.y + 0.012, b[0], b[1]);
      }
      for (let j = 0; j < 4; j++) {
        c.strokeStyle = 'rgba(255,248,226,.75)';
        c.lineWidth = 0.007;
        c.beginPath();
        for (let i = 2; i < 58 - j * 6; i++) c.lineTo(...off(S[i], 0.62 - j * 0.4 + 0.05 * Math.sin(i * 0.6)));
        c.stroke();
      }
      dot(c, -0.052, 0.075, 0.055, 0.075, rgba(sp.belly, 0.75));
      shine(c, S, 0.35, 0.05, 0.6, 0.45);
      // head
      c.save();
      c.translate(-0.02, -0.25);
      c.rotate(0.12);
      [[0.02, -0.07, 0.01, -0.14], [0.05, -0.062, 0.062, -0.13], [0.078, -0.04, 0.115, -0.095]].forEach(([a, b, d, e]) => poly(c, sp.fin, a - 0.02, b + 0.012, d, e, a + 0.02, b + 0.012));
      P(c, lg(c, 0, -0.08, 0, 0.08, sp.top, sp.body, sp.belly), 'M.1 .02C.09 -.06 .04 -.085 -.01 -.075C-.05 -.066 -.065 -.03 -.1 -.022L-.235 -.016C-.262 -.03 -.268 .03 -.24 .026L-.1 .032C-.06 .07 .03 .09 .1 .02Z');
      line(c, 'rgba(255,248,226,.7)', 0.006, -0.22, 0.004, -0.13, 0.002, -0.06, 0.016);
      line(c, 'rgba(255,248,226,.7)', 0.006, 0.0, -0.05, 0.04, -0.03, 0.07, 0.02);
      dot(c, -0.25, 0.005, 0.008, 0.015, '#4a2414');
      look(c, -0.012, -0.018, 0.027, '#ffd870');
      fan(c, 0.055, 0.015, 0.5, -0.5, 0.06, '#ffd9a0', { n: 5 });
      c.restore();
    };
    // horseshoe crab: helmet shell, side eyes, spined rear shield, long tail spike, legs under the rim
    const nycrab = c => {
      [-0.32, -0.23, -0.14, -0.05, 0.04].forEach((x, i) => {
        line(c, '#4a3218', 0.026, x + 0.05, 0.12, x - 0.01, 0.2, x - 0.05 + i * 0.014, 0.265);
        line(c, '#8a6230', 0.012, x + 0.05, 0.12, x - 0.01, 0.2, x - 0.05 + i * 0.014, 0.265);
      });
      // telson
      P(c, lg(c, 0.3, 0, 0.3, 0.09, '#8a6a38', '#4a3218'), 'M.3 .02L.76 .055L.3 .085Z');
      line(c, 'rgba(255,230,170,.5)', 0.006, 0.32, 0.035, 0.5, 0.045, 0.7, 0.054);
      // rear shield with side spines
      for (let i = 0; i < 6; i++) poly(c, '#5a3e1c', 0.1 + i * 0.042, 0.11 - i * 0.004, 0.16 + i * 0.042, 0.17 - i * 0.008, 0.15 + i * 0.04, 0.09);
      P(c, lg(c, 0, -0.14, 0, 0.13, '#a88448', '#7a5a2a', '#4a3216'), 'M.04 -.13C.16 -.13 .3 -.05 .36 .03L.34 .095C.24 .13 .12 .13 .04 .12Z');
      for (let i = 0; i < 5; i++) dot(c, 0.12 + i * 0.045, 0.045 + i * 0.006, 0.011, 0.008, 'rgba(40,24,10,.6)');
      line(c, 'rgba(40,24,10,.5)', 0.008, 0.08, -0.09, 0.2, -0.06, 0.34, 0.03);
      [0.12, 0.2, 0.28].forEach((x, i) => poly(c, '#b8944e', x - 0.02, -0.1 + i * 0.035, x + 0.014, -0.145 + i * 0.045, x + 0.02, -0.085 + i * 0.035));
      // the great horseshoe
      P(c, lg(c, 0, -0.22, 0, 0.17, '#c09a58', '#8e6a34', '#5a3e1c'), 'M-.5 .13C-.5 -.08 -.32 -.22 -.12 -.215C.04 -.21 .13 -.12 .12 -.02C.115 .05 .16 .1 .19 .15C.1 .16 .04 .12 -.02 .13C-.18 .16 -.36 .18 -.5 .13Z');
      P(c, 'rgba(40,24,10,.32)', 'M-.5 .13C-.36 .18 -.18 .16 -.02 .13C.04 .12 .1 .16 .19 .15C.16 .1 .14 .08 .13 .05C.04 .08 -.3 .13 -.494 .085Z');
      line(c, 'rgba(50,30,12,.55)', 0.01, -0.36, 0.05, -0.28, -0.12, -0.1, -0.16);
      line(c, 'rgba(50,30,12,.4)', 0.008, 0.03, 0.05, 0.05, -0.08, -0.02, -0.15);
      line(c, 'rgba(255,240,200,.55)', 0.018, -0.42, -0.03, -0.32, -0.17, -0.14, -0.185);
      [[-0.1, 0.03, 0.012], [-0.03, -0.02, 0.01], [-0.4, 0.06, 0.01]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.8, 'rgba(40,24,10,.3)'));
      // compound eye under its ridge, and the small one in front
      dot(c, -0.2, -0.045, 0.046, 0.032, '#5a3e1c');
      look(c, -0.202, -0.043, 0.024, '#c8e0a0');
      line(c, '#6a4a22', 0.014, -0.25, -0.06, -0.205, -0.095, -0.15, -0.062);
      dot(c, -0.385, -0.02, 0.009, 0.008, '#1a1008');
    };
    // oyster toadfish: broad flat head, huge mouth with fleshy tabs, no scales, long soft fins, mud blotches
    const nytoad = c => fishy(c, {
      x0: -0.47, len: 0.78, top: '#4e4024', body: '#86703c', belly: '#dcc890', fin: '#7a6434', gloss: 0.045,
      up: [[0, 0.02], [0.05, 0.075], [0.16, 0.135], [0.3, 0.135], [0.5, 0.1], [0.8, 0.055], [1, 0.04]],
      dn: [[0, 0.05], [0.06, 0.105], [0.18, 0.15], [0.32, 0.15], [0.5, 0.115], [0.8, 0.055], [1, 0.04]],
      fins: [[0.31, 0.4, 1, [[0, 0.055], [1, 0.03]], { spiny: 1, rays: 3 }], [0.42, 0.97, 1, [[0, 0.07], [0.5, 0.085], [1, 0.04]], { rays: 20, on: (hi, lo) => [6, 18, 30, 42, 54, 66].forEach(i => line(c, 'rgba(50,36,16,.55)', 0.02, ...lo[i], ...hi[i + 3], ...hi[i + 3])) }], [0.55, 0.96, -1, [[0, 0.05], [0.5, 0.065], [1, 0.03]], { rays: 16 }]],
      tail: ['round', 0.15, { spread: 0.12, on: (x, y, s) => [0.35, 0.7].forEach(k => line(c, 'rgba(50,36,16,.5)', 0.022, x + s * k, y - 0.14, x + s * (k + 0.12), y, x + s * k, y + 0.14)) }],
      pelvic: [0.2, 0.1, '#a88e50', 1.3],
      marks: (g, F) => {
        bars(g, F, [[0.45, 0.08, 1, -0.4], [0.62, 0.08, 1, -0.4], [0.78, 0.07, 1, -0.4], [0.92, 0.05, 1, -0.6]], 'rgba(48,34,14,.5)', 0.02);
        freckle(g, F, 30, 'rgba(48,34,14,.45)', 0.02, 0.05, 0.98, 0.9, -0.5);
        freckle(g, F, 26, 'rgba(236,212,140,.4)', 0.012, 0.05, 0.98, 0.9, -0.6, 41);
      },
      eye: [0.13, 0.78, 0.029, '#e8b040'],
      over: (g, F) => {
        fan(g, F.X(0.32), 0.05, 1.0, -0.35, 0.17, '#94793e', { n: 9, tip: '#c8ac68', root: 0.035, ta: 0.95 });
        [0.09, 0.135].forEach(r => {
          g.strokeStyle = 'rgba(50,36,16,.45)';
          g.lineWidth = 0.015;
          g.beginPath();
          g.arc(F.X(0.32), 0.05, r, -0.3, 0.95);
          g.stroke();
        });
        const x = F.X(0);
        P(g, '#3a1216', `M${x + 0.003} .012C${x + 0.06} .006 ${x + 0.13} .02 ${x + 0.185} .05C${x + 0.12} .066 ${x + 0.06} .066 ${x + 0.012} .052Z`);
        for (let i = 0; i < 8; i++) dot(g, x + 0.025 + i * 0.019, 0.02 + i * 0.0035, 0.006, 0.008, '#f4e8c8');
        line(g, '#c8ac68', 0.02, x + 0.012, 0.06, x + 0.09, 0.08, x + 0.19, 0.056);
        // whiskery tabs
        [[0.02, 0.07, -0.012, 0.03], [0.06, 0.09, 0, 0.04], [0.11, 0.095, 0.01, 0.04], [0.16, 0.085, 0.016, 0.034], [0.02, -0.0, -0.03, -0.012], [0.19, 0.04, 0.03, 0.02]].forEach(([a, b, d, e]) => line(g, '#b89a56', 0.012, x + a, b, x + a + d * 0.3, b + e * 0.6, x + a + d, b + e));
        line(g, '#94793e', 0.014, F.X(0.13) - 0.01, F.Y(0.13, 0.9) - 0.01, F.X(0.13) - 0.016, F.Y(0.13, 1) - 0.03, F.X(0.13) + 0.004, F.Y(0.13, 1) - 0.045);
      },
    });
    // striped bass: long and strong, seven or eight unbroken dark lines, two separate dorsals, jutting jaw
    const nybass = c => fishy(c, {
      x0: -0.5, len: 0.84, grad: ['#3e5238', '#8fa284', '#dfe6da', '#ffffff', '#ffffff'], fin: '#6d7c70', gloss: 0.08,
      up: [[0, 0.004], [0.1, 0.055], [0.24, 0.1], [0.42, 0.12], [0.65, 0.092], [0.88, 0.046], [1, 0.042]],
      dn: [[0, 0.03], [0.09, 0.066], [0.24, 0.103], [0.42, 0.118], [0.68, 0.088], [0.88, 0.046], [1, 0.042]],
      fins: [[0.33, 0.52, 1, [[0, 0.05], [0.25, 0.115], [1, 0.015]], { spiny: 1, rays: 9 }], [0.58, 0.79, 1, [[0, 0.1], [0.4, 0.075], [1, 0.03]], { rays: 10 }], [0.63, 0.8, -1, [[0, 0.085], [0.4, 0.065], [1, 0.03]], { rays: 9 }]],
      tail: ['notch', 0.2, { spread: 0.165, tip: '#3e4c44' }], pelvic: [0.33, 0.085, '#c8d0c4'],
      marks: (g, F) => [0.86, 0.68, 0.5, 0.32, 0.13, -0.08, -0.3].forEach((k, i) => {
        for (let q = 0; q < 24 - (i > 4 ? (i - 4) * 4 : 0); q++) {
          const t = 0.25 + q * 0.032;
          if (i < 5 || q % 5 !== 4) line(g, 'rgba(26,34,34,.82)', 0.0112 * (F.N(t) - F.U(t)) / 0.235, F.X(t), F.Y(t, k), F.X(t + 0.013), F.Y(t + 0.013, k), F.X(t + 0.026), F.Y(t + 0.026, k));
        }
      }),
      scales: ['rgba(40,60,40,.24)', 0.03, 0.22], gill: 0.24, mouth: [0.125, 0.045, '#b8c0b0'], my: 0.006, eye: [0.14, 0.34, 0.024, '#f0dc90'], pec: [0.275, -0.3, 0.45, 0.115, '#9aa89a'],
      over: (g, F) => line(g, 'rgba(20,24,30,.35)', 0.006, F.X(0.03), 0.034, F.X(0.1), 0.066, F.X(0.17), 0.066),
    });
    // Atlantic sturgeon: rows of bony shields, shovel snout, four barbels before a mouth underneath, shark tail
    const nysturgeon = c => fishy(c, {
      x0: -0.56, len: 1.02, top: '#3e4636', body: '#87896c', belly: '#f6f0dc', fin: '#5f6350',
      up: [[0, 0.004], [0.07, 0.018], [0.15, 0.052], [0.26, 0.09], [0.45, 0.096], [0.7, 0.066], [0.9, 0.034], [1, 0.03]],
      dn: [[0, 0.016], [0.07, 0.03], [0.16, 0.056], [0.3, 0.076], [0.5, 0.074], [0.72, 0.046], [0.9, 0.024], [1, 0.012]],
      under: (g, F) => {
        // upper lobe carries the spine
        P(g, lg(g, 0.42, 0, 0.74, -0.2, '#5f6350', '#3e4636'), 'M.4 -.034C.54 -.05 .64 -.11 .75 -.23C.7 -.09 .62 -.0 .54 .02C.57 .06 .57 .09 .55 .13C.5 .08 .46 .04 .4 .02Z');
        line(g, 'rgba(240,232,200,.5)', 0.008, 0.45, -0.02, 0.6, -0.07, 0.72, -0.19);
      },
      fins: [[0.77, 0.89, 1, [[0, 0.05], [0.35, 0.1], [1, 0.02]], { rays: 9 }], [0.79, 0.88, -1, [[0, 0.03], [0.4, 0.07], [1, 0.02]], { rays: 7 }]],
      tail: ['fork', 0.02, { spread: 0.02 }], pelvic: [0.68, 0.07, '#7a7d64', 0.7],
      marks: (g, F) => {
        lineOn(g, F, -0.45, 0.2, 1, 'rgba(255,250,232,.55)', 0.03);
        line(g, 'rgba(40,40,28,.35)', 0.006, F.X(0.06), 0, F.X(0.12), -0.012, F.X(0.2), -0.05);
      },
      gill: 0.235, eye: [0.142, 0.25, 0.015, '#e8d8a0'], pec: [0.27, -0.75, 0.3, 0.15, '#6a6e58', 0.28],
      over: (g, F) => {
        const plate = (t, k, w, h) => {
          const x = F.X(t);
          const y = F.Y(t, k);
          poly(g, '#4a4c38', x - w, y + h * 0.5, x - w * 0.2, y - h, x + w * 1.1, y + h * 0.35);
          poly(g, '#e8dfb8', x - w * 0.72, y + h * 0.32, x - w * 0.12, y - h * 0.72, x + w * 0.3, y + h * 0.2);
        };
        for (let i = 0; i < 11; i++) plate(0.26 + i * 0.049, 0.98, 0.026, 0.026 - i * 0.0008);
        for (let i = 0; i < 20; i++) plate(0.27 + i * 0.035, 0.12, 0.014, 0.015 - i * 0.0002);
        for (let i = 0; i < 8; i++) plate(0.34 + i * 0.044, -0.86, 0.017, 0.013);
        [0, 1, 2, 3].forEach(i => line(g, '#e8dfb8', 0.0075, F.X(0.066 + i * 0.011), 0.03 + i * 0.002, F.X(0.06 + i * 0.011), 0.06, F.X(0.072 + i * 0.011), 0.088));
        P(g, '#d8a898', `M${F.X(0.125)} .042C${F.X(0.13)} .078 ${F.X(0.16)} .082 ${F.X(0.168)} .056Z`);
        line(g, '#6a3a34', 0.007, F.X(0.128), 0.062, F.X(0.146), 0.076, F.X(0.164), 0.062);
      },
    });

    // ---- the city's own fish
    const tailOf = (c, x, y, s, col, tip) => {
      fan(c, x, y, -0.95, 0.95, u => s * (1 + 0.35 * Math.abs(u - 0.5) * 2), col, { n: 9, tip, notch: 0.12, ta: 1, root: s * 0.14 });
    };
    const kawaii = (c, x, y, r, iris) => {
      dot(c, x, y, r * 1.2, r * 1.28, '#ffffff');
      dot(c, x - r * 0.08, y, r * 0.98, r * 1.08, '#1c1428');
      dot(c, x - r * 0.08, y + r * 0.42, r * 0.62, r * 0.46, iris);
      dot(c, x - r * 0.4, y - r * 0.42, r * 0.36, r * 0.38, '#ffffff');
    };
    const smile = (c, x, y, s) => {
      line(c, '#5a1a24', 0.011 * s, x, y, x + 0.025 * s, y + 0.036 * s, x + 0.07 * s, y + 0.012 * s);
    };
    const nyhotdog = c => {
      tailOf(c, 0.4, -0.02, 0.19, '#e8543a', '#ffc04a');
      fan(c, 0.02, -0.17, -2.0, -0.7, 0.13, '#5fbf4a', { n: 6, tip: '#c8f08a', ta: 1, root: 0.07, notch: 0.25 });
      // back bun, sausage, front bun
      P(c, lg(c, 0, -0.19, 0, 0.05, '#e8a850', '#c47a30'), 'M-.3 -.17C-.42 -.17 -.44 -.02 -.36 .04H.34C.43 -.02 .4 -.17 .28 -.17C.1 -.2 -.12 -.2 -.3 -.17Z');
      P(c, lg(c, 0, -0.13, 0, 0.1, '#ff8a5e', '#d8452c', '#8e2018'), 'M-.44 -.13C-.56 -.12 -.56 .08 -.44 .09H.4C.48 .07 .48 -.11 .4 -.12C.1 -.15 -.2 -.15 -.44 -.13Z');
      line(c, 'rgba(255,240,220,.6)', 0.016, -0.46, -0.09, -0.2, -0.115, 0.1, -0.11);
      P(c, lg(c, 0, -0.02, 0, 0.22, '#ffd58a', '#e8a850', '#b86a28'), 'M-.32 0C-.42 .02 -.42 .19 -.28 .205C-.1 .225 .1 .225 .26 .205C.4 .19 .4 .02 .3 0C.1 -.018 -.12 -.018 -.32 0Z');
      line(c, 'rgba(255,255,255,.5)', 0.018, -0.3, 0.045, -0.05, 0.025, 0.22, 0.04);
      [[-0.18, 0.09], [-0.06, 0.12], [0.08, 0.09], [0.2, 0.125], [-0.27, 0.13], [0.02, 0.165], [0.28, 0.08]].forEach(([x, y]) => dot(c, x, y, 0.011, 0.007, '#fff2cc'));
      // mustard
      c.strokeStyle = '#c88a10';
      c.lineWidth = 0.042;
      const z = new Path2D('M-.3 -.05C-.26 -.12 -.22 -.12 -.18 -.05S-.1 .01 -.06 -.05S.02 -.12 .06 -.05S.14 .01 .18 -.05S.26 -.12 .32 -.06');
      c.stroke(z);
      c.strokeStyle = '#ffd42e';
      c.lineWidth = 0.03;
      c.stroke(z);
      kawaii(c, -0.43, -0.03, 0.034, '#8a3a1a');
      smile(c, -0.5, 0.045, 0.9);
      fan(c, -0.02, 0.12, 1.1, 0.1, 0.14, '#e8543a', { n: 5, tip: '#ffc04a', ta: 1 });
    };
    const nybagel = c => {
      tailOf(c, 0.32, 0.02, 0.2, '#ff8a6a', '#ffd0b0');
      fan(c, 0.06, -0.21, -1.9, -0.7, 0.13, '#ff8a6a', { n: 6, tip: '#ffd0b0', ta: 1, root: 0.06, notch: 0.2 });
      // the lower half, then salmon, leaves and cream cheese peeping out
      dot(c, 0, 0.07, 0.345, 0.205, lg(c, 0, 0.05, 0, 0.28, '#c87c30', '#8e4e1a'));
      P(c, '#58b048', 'M-.35 .03C-.38 .1 -.3 .12 -.29 .17S-.2 .2 -.17 .23S-.06 .23 -.02 .25S.09 .23 .13 .23S.22 .18 .26 .16S.37 .1 .35 .03Z');
      P(c, '#ff7a54', 'M-.35 0C-.37 .08 -.29 .09 -.27 .14S-.18 .17 -.15 .2S-.05 .2 -.01 .22S.1 .2 .14 .2S.22 .15 .25 .13S.37 .08 .35 0Z');
      P(c, '#fffdf6', 'M-.35 -.03C-.37 .05 -.3 .07 -.27 .11S-.19 .15 -.15 .17S-.05 .185 0 .19S.11 .18 .15 .17S.24 .12 .28 .1S.37 .04 .35 -.03Z');
      // the ring itself, glossy and domed, with a real hole through it
      const ringed = new Path2D();
      ringed.ellipse(0, -0.045, 0.35, 0.2, 0, 0, TAU);
      ringed.ellipse(0.065, -0.075, 0.105, 0.052, 0, 0, TAU);
      dot(c, 0.065, -0.07, 0.12, 0.064, '#4a240c');
      dot(c, 0.065, -0.05, 0.09, 0.035, '#fff4dc');
      c.fillStyle = lg(c, 0, -0.25, 0, 0.16, '#f4c070', '#d88e3c', '#a45c1e');
      c.fill(ringed, 'evenodd');
      c.lineWidth = 0.02;
      c.strokeStyle = 'rgba(110,54,16,.55)';
      c.beginPath();
      c.ellipse(0.065, -0.075, 0.114, 0.06, 0, 0, TAU);
      c.stroke();
      c.strokeStyle = 'rgba(255,240,200,.6)';
      c.lineWidth = 0.02;
      c.beginPath();
      c.ellipse(0.02, -0.06, 0.27, 0.145, 0, 3.35, 5.1);
      c.stroke();
      for (let i = 0; i < 44; i++) {
        const a = i * 2.4;
        const q = 0.55 + ((i * 7) % 10) / 24;
        const x = 0.02 + Math.cos(a) * 0.32 * q;
        const y = -0.05 + Math.sin(a) * 0.18 * q;
        if (((x - 0.065) / 0.14) ** 2 + ((y + 0.075) / 0.085) ** 2 < 1 || (x < -0.12 && y > -0.13 && y < 0.07)) continue;
        c.save();
        c.translate(x, y);
        c.rotate(i * 1.3);
        dot(c, 0, 0, 0.012, 0.0065, i % 3 ? '#fff6d8' : '#2c1c14');
        c.restore();
      }
      kawaii(c, -0.215, -0.05, 0.038, '#a8601a');
      smile(c, -0.315, 0.03, 0.9);
      dot(c, -0.14, 0.015, 0.026, 0.015, 'rgba(255,96,110,.45)');
      fan(c, 0.08, 0.06, 0.9, -0.1, 0.13, '#ff8a6a', { n: 5, tip: '#ffd0b0', ta: 1 });
    };
    const nypretzel = c => {
      tailOf(c, 0.33, 0.0, 0.2, '#c8762e', '#ffd28a');
      [-1.9, -1.2].forEach((a, i) => fan(c, i ? 0.2 : -0.2, -0.2, a - 0.4, a + 0.4, 0.1, '#e0964a', { n: 4, tip: '#ffd28a', ta: 1, root: 0.03 }));
      const d = new Path2D('M-.17 .17C-.1 .06 .03 .03 .08 -.06C.13 -.23 .33 -.24 .33 -.04C.33 .15 .14 .245 0 .245C-.14 .245 -.33 .15 -.33 -.04C-.33 -.24 -.13 -.23 -.08 -.06C-.03 .03 .1 .06 .17 .17');
      [[0.128, '#5a2a0e'], [0.112, '#a85a1e'], [0.08, '#c87a2e'], [0.04, '#e09a4a']].forEach(([w, col], i) => {
        c.save();
        c.translate(0, -i * 0.006);
        c.strokeStyle = col;
        c.lineWidth = w;
        c.stroke(d);
        c.restore();
      });
      line(c, '#5a2a0e', 0.01, -0.005, 0.02, 0.035, 0.0, 0.07, -0.04);
      line(c, 'rgba(255,240,206,.75)', 0.014, -0.35, -0.09, -0.31, -0.19, -0.23, -0.2);
      line(c, 'rgba(255,240,206,.75)', 0.014, 0.14, -0.16, 0.2, -0.21, 0.27, -0.18);
      [[-0.25, 0.14], [-0.12, 0.225], [0.03, 0.24], [0.16, 0.215], [0.27, 0.13], [0.33, -0.01], [0.3, -0.13], [0.17, -0.19], [0.05, 0.03], [-0.1, 0.1], [0.11, 0.09], [-0.13, -0.15]].forEach(([x, y], i) => {
        c.save();
        c.translate(x, y);
        c.rotate(i);
        c.fillStyle = 'rgba(80,40,16,.4)';
        c.fillRect(-0.013, -0.009, 0.03, 0.026);
        c.fillStyle = '#fffaf0';
        c.fillRect(-0.014, -0.013, 0.027, 0.023);
        c.restore();
      });
      // its face sits on the front loop
      kawaii(c, -0.325, -0.06, 0.04, '#7a3a10');
      smile(c, -0.37, 0.03, 0.9);
    };
    const nypizza = c => {
      // the crust is the shoulder, the point is the snout
      tailOf(c, 0.33, 0, 0.21, '#e8543a', '#ffcf6a');
      fan(c, 0.06, -0.17, -1.95, -0.75, 0.13, '#5fb84a', { n: 6, tip: '#b8f080', ta: 1, root: 0.06, notch: 0.25 });
      fan(c, 0.08, 0.17, 1.9, 0.75, 0.11, '#5fb84a', { n: 6, tip: '#b8f080', ta: 1, root: 0.05, notch: 0.25 });
      P(c, '#b86a24', 'M-.51 .03C-.3 .12 .06 .27 .24 .28L.26 .24L-.46 .0Z');
      P(c, '#d8402a', 'M-.49 -.012C-.3 -.09 0 -.22 .22 -.26L.26 .25C.04 .23 -.3 .09 -.49 .02Z');
      P(c, lg(c, -0.4, -0.1, 0.2, 0.2, '#ffe27a', '#ffc23a', '#ffb02a'), 'M-.47 -.01C-.28 -.08 .02 -.19 .2 -.235L.235 .2C.2 .25 .17 .19 .13 .195S.08 .27 .04 .24S0 .14 -.05 .145S-.1 .19 -.13 .16S-.17 .09 -.22 .09S-.4 .05 -.47 .015Z');
      P(c, lg(c, 0.15, 0, 0.36, 0, '#f0b45a', '#c8782c', '#a05a1e'), 'M.2 -.27C.29 -.3 .35 -.24 .345 -.15C.36 -.05 .37 .08 .355 .18C.35 .28 .28 .31 .22 .27C.25 .1 .24 -.1 .2 -.27Z');
      [[0.285, -0.18], [0.305, -0.02], [0.3, 0.14]].forEach(([x, y]) => dot(c, x, y, 0.022, 0.034, 'rgba(255,232,170,.5)'));
      [[0.1, -0.12, 0.062], [0.13, 0.1, 0.062], [-0.02, 0.045, 0.05], [-0.06, -0.085, 0.035]].forEach(([x, y, r]) => {
        dot(c, x, y + 0.006, r * 1.06, r, '#8e1c1c');
        dot(c, x, y, r, r * 0.92, '#d8362e');
        dot(c, x - r * 0.25, y - r * 0.3, r * 0.5, r * 0.32, 'rgba(255,170,140,.7)');
        dot(c, x + r * 0.3, y + r * 0.2, r * 0.14, r * 0.12, '#9e2222');
      });
      [[0.03, -0.16, 0.6], [0.04, 0.17, -0.5], [-0.12, 0.05, 0.2]].forEach(([x, y, a]) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        dot(c, 0, 0, 0.032, 0.014, '#3f9a3a');
        line(c, '#a8e07a', 0.004, -0.026, 0, 0, 0, 0.026, 0);
        c.restore();
      });
      kawaii(c, -0.225, -0.02, 0.04, '#b84a1a');
      smile(c, -0.42, 0.028, 1);
    };
    // the rock pigeon: grey, green and purple neck, two black wing bars, orange eye, white cere
    const nypigeon = c => {
      // fish tail, banded like a pigeon's
      tailOf(c, 0.33, 0.03, 0.22, '#8b9ab4', '#5a6684');
      c.strokeStyle = 'rgba(28,34,54,.75)';
      c.lineWidth = 0.028;
      c.beginPath();
      c.arc(0.33, 0.03, 0.215, -0.72, 0.72);
      c.stroke();
      P(c, lg(c, 0, -0.32, 0, 0.24, '#6f7f9e', '#8fa0ba', '#a9b8ce', '#93a3bc'), 'M-.38 -.17C-.38 -.3 -.24 -.345 -.16 -.28C-.08 -.2 -.03 -.16 .1 -.15C.26 -.13 .37 -.04 .37 .03C.34 .13 .2 .22 .03 .225C-.17 .23 -.31 .13 -.32 -.0C-.32 -.06 -.36 -.1 -.38 -.17Z');
      c.save();
      c.clip(new Path2D('M-.35 -.14C-.28 -.12 -.2 -.13 -.11 -.2C-.02 -.12 .0 -.02 -.05 .08C-.14 .14 -.26 .11 -.32 .02C-.33 -.05 -.35 -.09 -.35 -.14Z'));
      c.fillStyle = lg(c, -0.3, -0.18, -0.12, 0.12, '#2fae8a', '#3a9a7a', '#8a5ac0', '#c060a8');
      c.fillRect(-0.4, -0.3, 0.5, 0.5);
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) line(c, 'rgba(255,255,255,.28)', 0.006, -0.35 + i * 0.055 + (j % 2) * 0.027, -0.14 + j * 0.045, -0.325 + i * 0.055 + (j % 2) * 0.027, -0.115 + j * 0.045, -0.3 + i * 0.055 + (j % 2) * 0.027, -0.14 + j * 0.045);
      c.restore();
      // wing with the two bars
      P(c, lg(c, 0, -0.12, 0, 0.14, '#b6c4d8', '#8b9bb6'), 'M-.09 -.04C.0 -.12 .16 -.11 .27 -.04C.34 .0 .4 .04 .44 .09C.3 .13 .1 .15 0 .1C-.06 .07 -.11 .02 -.09 -.04Z');
      line(c, '#2a3248', 0.03, 0.1, -0.09, 0.15, 0.02, 0.12, 0.115);
      line(c, '#2a3248', 0.03, 0.2, -0.065, 0.25, 0.02, 0.22, 0.11);
      [[0.3, 0.06], [0.33, 0.08]].forEach(([x, y]) => line(c, 'rgba(42,50,72,.6)', 0.01, x - 0.05, y - 0.05, x + 0.02, y - 0.02, x + 0.08, y + 0.01));
      fan(c, 0.1, -0.14, -1.9, -0.8, 0.1, '#7f90ac', { n: 5, tip: '#c0cce0', ta: 1, root: 0.05 });
      // bill and white cere
      P(c, '#3a3a48', 'M-.37 -.2C-.44 -.2 -.48 -.17 -.49 -.14C-.45 -.14 -.4 -.14 -.36 -.15Z');
      dot(c, -0.385, -0.2, 0.026, 0.018, '#f6f2ea');
      dot(c, -0.285, -0.215, 0.042, 0.042, '#dfe6f0');
      look(c, -0.285, -0.215, 0.03, '#ff8a2a');
    };
    // the yellow taxi with a tail
    const nytaxi = c => {
      lamp(c, -0.5, 0.03, 0.17, '#fff0a0');
      tailOf(c, 0.38, 0.02, 0.2, '#ff9a1a', '#ffe27a');
      fan(c, 0.17, -0.2, -1.5, -0.35, 0.13, '#ff9a1a', { n: 5, tip: '#ffe27a', ta: 1, root: 0.04 });
      const body = 'M-.5 .1C-.52 .0 -.49 -.05 -.38 -.065L-.25 -.085L-.15 -.2C-.13 -.225 -.1 -.235 -.06 -.235H.11C.15 -.235 .18 -.22 .2 -.19L.28 -.075C.36 -.07 .42 -.04 .42 .03V.11C.42 .14 .4 .155 .37 .155H-.46C-.49 .155 -.5 .13 -.5 .1Z';
      P(c, lg(c, 0, -0.24, 0, 0.16, '#ffe25a', '#ffc61e', '#f09a10'), body);
      // glass
      P(c, lg(c, 0, -0.2, 0, -0.07, '#bfe8fa', '#5a9ac0'), 'M-.215 -.085L-.13 -.19C-.12 -.2 -.1 -.205 -.085 -.205H-.04V-.085Z');
      P(c, lg(c, 0, -0.2, 0, -0.07, '#9ad4ee', '#4a86ac'), 'M-.01 -.205H.1C.13 -.205 .15 -.195 .165 -.175L.22 -.085H-.01Z');
      line(c, 'rgba(255,255,255,.7)', 0.012, -0.16, -0.1, -0.13, -0.14, -0.09, -0.19);
      // checker band
      for (let i = 0; i < 17; i++) for (let j = 0; j < 2; j++) {
        c.fillStyle = (i + j) % 2 ? '#1c1c26' : '#fffdf2';
        c.fillRect(-0.24 + i * 0.036, 0.0 + j * 0.026, 0.036, 0.026);
      }
      line(c, 'rgba(120,60,0,.45)', 0.007, -0.025, -0.08, -0.03, 0.04, -0.025, 0.15);
      line(c, 'rgba(120,60,0,.45)', 0.007, 0.22, -0.07, 0.2, 0.04, 0.15, 0.1);
      dot(c, 0.02, -0.035, 0.022, 0.008, '#a86a0a');
      line(c, 'rgba(255,255,255,.7)', 0.012, -0.44, -0.035, -0.3, -0.065, -0.2, -0.068);
      // roof lamp, no name on it
      P(c, '#8a5a0a', 'M-.05 -.24H.09V-.255H-.05Z');
      P(c, lg(c, 0, -0.31, 0, -0.25, '#fffbe0', '#ffd23a'), 'M-.035 -.25L-.02 -.31H.06L.075 -.25Z');
      lamp(c, 0.02, -0.285, 0.12, '#ffe27a');
      // wheels
      [-0.3, 0.22].forEach(x => {
        dot(c, x, 0.15, 0.09, 0.088, '#8a5206');
        dot(c, x, 0.16, 0.078, 0.078, '#1c1c26');
        dot(c, x, 0.16, 0.044, 0.044, '#d4dae4');
        dot(c, x, 0.16, 0.026, 0.026, '#8a94a6');
        for (let i = 0; i < 5; i++) dot(c, x + 0.034 * Math.cos(i * 1.257), 0.16 + 0.034 * Math.sin(i * 1.257), 0.006, 0.006, '#5a6478');
      });
      // headlight eye, bumper mouth, gill, fin
      kawaii(c, -0.4, -0.005, 0.046, '#b8640a');
      line(c, '#d4dae4', 0.03, -0.51, 0.105, -0.46, 0.125, -0.39, 0.12);
      line(c, '#7a8498', 0.008, -0.51, 0.108, -0.46, 0.13, -0.39, 0.124);
      [0, 1, 2].forEach(i => line(c, 'rgba(120,60,0,.5)', 0.008, -0.295 + i * 0.022, -0.045, -0.28 + i * 0.022, -0.01, -0.295 + i * 0.022, 0.03));
      fan(c, 0.05, 0.09, 0.9, -0.05, 0.13, '#ff9a1a', { n: 5, tip: '#ffe27a', ta: 1 });
    };

    // ---- the Liberty Fish: patina copper, crown of rays, torch, tablet, folds of a robe for fins
    const nyliberty = (c, sp) => {
      const S = noble(c, sp);
      // copper folds along the flank
      c.save();
      strip(c, S, -1, 1, 0.22, 0.96);
      c.clip();
      for (let i = 0; i < 9; i++) {
        const p = off(at(S, 0.26 + i * 0.075), 1);
        const q = off(at(S, 0.36 + i * 0.075), -1);
        line(c, 'rgba(10,60,66,.32)', 0.012, p[0], p[1], p[0] + 0.0, (p[1] + q[1]) / 2, q[0], q[1]);
        line(c, 'rgba(235,255,244,.35)', 0.006, p[0] - 0.011, p[1], p[0] - 0.011, (p[1] + q[1]) / 2, q[0] - 0.011, q[1]);
      }
      c.restore();
      // crown: band and seven rays
      const [hx, hy] = off(at(S, 0.13), 0.75);
      c.save();
      c.translate(hx, hy);
      c.rotate(-0.34);
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI * (0.1 + (i * 0.8) / 6);
        const X = Math.cos(a);
        const Y = Math.sin(a);
        poly(c, lg(c, 0, 0, X * 0.2, Y * 0.2, '#5aa894', '#e8fff2'), X * 0.06 - Y * 0.017, Y * 0.045 + X * 0.017, X * 0.195, Y * 0.185, X * 0.06 + Y * 0.017, Y * 0.045 - X * 0.017);
      }
      P(c, lg(c, 0, -0.06, 0, 0.03, '#d8f8e4', '#4f9e8e'), 'M-.09 .02C-.08 -.075 .08 -.075 .095 .015C.05 -.012 -.04 -.012 -.09 .02Z');
      for (let i = -2; i <= 2; i++) dot(c, i * 0.032, -0.026 + Math.abs(i) * 0.006, 0.008, 0.01, '#ffe9a0');
      c.restore();
      // tablet under the near fin
      const [tx, ty] = off(at(S, 0.42), -0.35);
      c.save();
      c.translate(tx, ty);
      c.rotate(-0.22);
      P(c, '#3f8a80', 'M-.05 -.075H.07V.085H-.05Z');
      P(c, lg(c, -0.06, 0, 0.06, 0, '#c8efd8', '#8accb4'), 'M-.062 -.08H.055V.078H-.062Z');
      [-0.045, -0.018, 0.009, 0.036].forEach(y => line(c, 'rgba(20,80,80,.5)', 0.007, -0.042, y, 0, y, 0.036, y));
      c.restore();
      fan(c, tx - 0.05, ty + 0.03, 0.75, -0.25, 0.11, '#7cc4ae', { n: 5, tip: '#e4fff0' });
      // the raised arm-fin and the torch
      const [ax, ay] = off(at(S, 0.23), -0.75);
      line(c, '#3f8a80', 0.05, ax, ay, -0.56, 0.2, -0.575, 0.02);
      line(c, '#8accb4', 0.034, ax, ay - 0.004, -0.56, 0.195, -0.575, 0.02);
      P(c, lg(c, -0.61, 0, -0.54, 0, '#9adcc0', '#3f8a80'), 'M-.595 .045L-.585 -.06H-.565L-.555 .045Z');
      P(c, lg(c, 0, -0.1, 0, -0.05, '#d8f8e4', '#4f9e8e'), 'M-.635 -.1H-.515L-.54 -.055H-.61Z');
      lamp(c, -0.575, -0.17, 0.2, '#ffc24a');
      P(c, lg(c, 0, -0.31, 0, -0.1, '#ff8a1a', '#ffb52e', '#ffd84a'), 'M-.625 -.1C-.67 -.18 -.59 -.21 -.585 -.31C-.55 -.25 -.49 -.19 -.525 -.1Z');
      P(c, '#fff6c0', 'M-.602 -.1C-.62 -.15 -.58 -.17 -.578 -.225C-.555 -.185 -.53 -.15 -.548 -.1Z');
    };

    // ---- the Midnight Express: an eel with a train for a body
    const nysubway = (c, sp) => {
      const S = through([[-0.4, 0.08, 0.1], [-0.27, 0.075, 0.098], [-0.1, 0.03, 0.094], [0.08, -0.1, 0.088], [0.25, -0.14, 0.078], [0.4, -0.02, 0.064], [0.44, 0.13, 0.05], [0.56, 0.2, 0.034], [0.72, 0.12, 0.008]], 170);
      ridge(c, S, 0.22, 0.99, u => 0.075 * Math.sin(Math.PI * (0.08 + u * 0.8)) + 0.012, sp.fin, { rays: 30, tip: sp.tip, cut: 0.16, lean: 0.5 });
      ridge(c, S, 0.4, 0.99, u => 0.06 * Math.sin(Math.PI * (0.1 + u * 0.8)) + 0.01, sp.fin, { side: -1, rays: 22, tip: sp.tip, cut: 0.16, lean: 0.5 });
      // brushed steel
      strip(c, S, -1, 1);
      c.fillStyle = sp.body;
      c.fill();
      [[0.55, 1, 'rgba(255,255,255,.4)'], [0.78, 0.92, 'rgba(255,255,255,.55)'], [-1, -0.45, 'rgba(40,52,84,.35)'], [-1, -0.75, 'rgba(30,40,70,.4)']].forEach(([a, b, col]) => {
        strip(c, S, a, b);
        c.fillStyle = col;
        c.fill();
      });
      for (let i = 0; i < 5; i++) {
        strip(c, S, -0.36 - i * 0.13, -0.33 - i * 0.13, 0.03, 0.95);
        c.fillStyle = 'rgba(255,255,255,.35)';
        c.fill();
      }
      strip(c, S, -0.3, -0.12, 0, 0.98);
      c.fillStyle = sp.band;
      c.fill();
      // four cars: windows, doors, rubber joints
      [[0.1, 0.275], [0.3, 0.475], [0.5, 0.675], [0.7, 0.86]].forEach(([a, b], n) => {
        const w = (b - a) / 6;
        for (let i = 0; i < 6; i++) {
          const door = i === 1 || i === 4;
          const t0 = a + i * w + w * 0.16;
          strip(c, S, door ? -0.86 : 0.02, 0.6, t0, t0 + w * 0.68);
          c.fillStyle = door ? '#8492b2' : '#2a3354';
          c.fill();
          strip(c, S, 0.08, 0.54, t0 + w * 0.08, t0 + w * 0.6);
          c.fillStyle = (i + n) % 5 === 3 ? '#ffb85a' : '#ffe9a0';
          c.fill();
          if (!flat()) {
            const p = off(at(S, t0 + w * 0.3), 0.3);
            lamp(c, p[0], p[1], 0.05, '#ffdc80');
          }
        }
        strip(c, S, -1.03, 1.03, b + 0.004, b + 0.021);
        c.fillStyle = '#1c2338';
        c.fill();
      });
      // the front car: round nose, windscreen, two lamps for eyes, a cowcatcher of teeth
      c.save();
      c.translate(-0.45, 0.085);
      P(c, lg(c, -0.16, 0, 0.12, 0, '#f2f6ff', '#b4c0da', '#8c9aba'), 'M.13 -.112C.04 -.125 -.06 -.13 -.11 -.105C-.16 -.08 -.175 -.02 -.17 .05C-.165 .1 -.13 .118 -.08 .118H.13Z');
      P(c, sp.band, 'M-.172 .022H.13V.052H-.168Z');
      P(c, '#141a30', 'M-.12 -.085C-.08 -.1 -.02 -.1 .02 -.098V-.02H-.15C-.15 -.05 -.14 -.07 -.12 -.085Z');
      P(c, lg(c, 0, -0.09, 0, -0.02, '#ffe9a0', '#ffb85a'), 'M-.11 -.076C-.08 -.086 -.04 -.086 -.02 -.085V-.03H-.137C-.135 -.05 -.125 -.068 -.11 -.076ZM-.008 -.086H.012V-.03H-.008Z');
      P(c, '#2a3354', 'M.045 -.095H.105V.1H.045Z');
      P(c, '#ffe9a0', 'M.056 -.08H.094V-.02H.056Z');
      line(c, 'rgba(255,255,255,.8)', 0.012, -0.12, -0.1, -0.05, -0.118, 0.1, -0.106);
      // eyes: live pupils in the headlamps
      [[-0.135, 0.004, 0.028], [-0.06, 0.004, 0.03]].forEach(([x, y, r]) => {
        lamp(c, x, y, 0.13, sp.eye);
        dot(c, x, y, r * 1.25, r * 1.25, '#2a3354');
        dot(c, x, y, r, r, sp.eye);
        dot(c, x - r * 0.1, y, r * 0.24, r * 0.8, '#1a1020');
        dot(c, x - r * 0.4, y - r * 0.4, r * 0.24, r * 0.24, '#fff');
      });
      P(c, '#241018', 'M-.17 .06C-.12 .078 -.04 .08 .02 .066L.0 .125C-.06 .14 -.13 .138 -.155 .112Z');
      fangs(c, -0.16, 0.063, 0.005, 0.07, 8, 0.03, 1, 1);
      fangs(c, -0.145, 0.122, -0.005, 0.128, 7, 0.026, -1, 0);
      lamp(c, -0.05, -0.13, 0.09, '#ff5a4a');
      dot(c, -0.05, -0.122, 0.016, 0.014, '#ff6a5a');
      c.restore();
      // whiskers of electric light
      if (!flat()) [[0.05, 0.11, 0.32], [0.5, 0.26, 0.2]].forEach(([x, y, l]) => K.bolt(c, [[x, y], [x + l * 0.25, y + 0.03], [x + l * 0.4, y - 0.005], [x + l * 0.75, y + 0.035]], 0.006, '#e8fbff', '#5ad0ff'));
    };

    // ---- the King of the Sewers: a white alligator. Alligator marks: broad round snout, lower teeth hidden,
    // rows of back scutes that merge into one keel on the tail, square leg stance with webbed hind feet
    const nygator = (c, sp) => {
      const S = through([[-0.27, -0.09, 0.12], [-0.13, -0.025, 0.135], [0.08, 0.035, 0.148], [0.24, 0.02, 0.12], [0.38, 0.02, 0.08], [0.52, 0.0, 0.055], [0.64, -0.09, 0.038], [0.66, -0.2, 0.025], [0.57, -0.28, 0.008]], 150);
      const limb = (t, s, hind, far) => {
        const [x, y] = off(at(S, t), -0.45);
        const col = far ? shade(sp.body, 0.66) : sp.body;
        const dk = shade(sp.top, far ? 0.55 : 0.85);
        c.save();
        c.translate(x, y);
        c.scale(s, s);
        // thigh, shin, foot: knee forward behind, elbow back in front
        const kx = hind ? -0.35 : 0.34;
        [[0.62, dk], [0.52, col]].forEach(([w, q]) => line(c, q, w, 0, 0, kx * 0.7, 0.2, kx, 0.55));
        [[0.42, dk], [0.33, col]].forEach(([w, q]) => line(c, q, w, kx, 0.55, kx * 0.4, 0.85, hind ? -0.02 : 0, 1.12));
        const n = hind ? 4 : 5;
        if (hind) P(c, rgba('#f0a8b0', 0.75), 'M0 1.05L-.72 1.2L-.55 1.42L-.18 1.5L.2 1.42Z');
        for (let i = 0; i < n; i++) {
          const a = lerp(Math.PI * 1.02, Math.PI * 0.3, i / (n - 1));
          const X = Math.cos(a) * 0.62;
          const Y = 1.12 + Math.sin(a) * 0.34;
          line(c, dk, 0.2, 0, 1.1, X * 0.5, 1.08 + (Y - 1.12) * 0.6, X, Y);
          line(c, col, 0.14, 0, 1.1, X * 0.5, 1.08 + (Y - 1.12) * 0.6, X, Y);
          poly(c, '#4a4438', X - 0.07, Y - 0.05, X + Math.cos(a) * 0.2, Y + 0.12, X + 0.07, Y + 0.02);
        }
        c.restore();
      };
      limb(0.2, 0.145, 0, 1);
      limb(0.56, 0.15, 1, 1);
      // scutes: twin rows, then the single tail keel
      spikes(c, S, 0.12, 0.56, 13, u => 0.034 + 0.014 * Math.sin(u * Math.PI), shade(sp.top, 0.72), { w: 0.021, tip: '#fff6e6', lean: 0.35 });
      spikes(c, S, 0.58, 0.97, 15, u => 0.062 * (1 - u * 0.55), shade(sp.top, 0.8), { w: 0.017, tip: '#fff6e6', lean: 0.55 });
      flesh(c, S, sp);
      // square belly plates and rows of back armour
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      for (let i = 0; i < 34; i++) {
        const p = at(S, 0.08 + i * 0.026);
        const a = off(p, -0.35);
        const b = off(p, -1);
        line(c, rgba('#a87a72', 0.45), 0.006, a[0], a[1], (a[0] + b[0]) / 2 + 0.006, (a[1] + b[1]) / 2, b[0], b[1]);
      }
      for (let r = 0; r < 4; r++) for (let i = 0; i < 28; i++) {
        const t = 0.1 + i * 0.029 + (r % 2) * 0.014;
        const p = at(S, t);
        const [x, y] = off(p, 0.8 - r * 0.28);
        const q = p.w * (0.15 - r * 0.014);
        c.save();
        c.translate(x, y);
        c.rotate(Math.atan2(p.ty, p.tx));
        dot(c, 0, q * 0.25, q * 1.15, q * 0.8, rgba('#8a6a72', 0.5));
        dot(c, 0, 0, q, q * 0.62, rgba('#fff8ec', 0.85));
        c.restore();
      }
      c.restore();
      shine(c, S, 0.3, 0.06, 0.8);
      limb(0.12, 0.165, 0, 0);
      limb(0.47, 0.17, 1, 0);
      // a broken pipe worn as a collar, dripping
      strip(c, S, -1.1, 1.12, 0.03, 0.085);
      c.fillStyle = lg(c, -0.24, -0.16, -0.1, 0.06, '#e0905a', '#a8542e', '#6a2e20');
      c.fill();
      [0.034, 0.082].forEach(t => {
        strip(c, S, -1.18, 1.2, t - 0.007, t + 0.007);
        c.fillStyle = '#7a3a26';
        c.fill();
      });
      [0.7, 0.2, -0.3, -0.8].forEach(k => dot(c, ...off(at(S, 0.058), k), 0.011, 0.011, '#ffc89a'));
      // head
      c.save();
      c.translate(-0.215, -0.085);
      c.rotate(0.05);
      c.scale(0.385, 0.385);
      P(c, '#5a1420', 'M.1 .0L-1.1 -.2L-1.02 .42L.05 .28Z');
      P(c, '#e86a80', 'M-.1 .2C-.4 .12 -.75 .2 -.92 .32C-.7 .4 -.35 .36 -.1 .3Z');
      // lower jaw: broad and spoon shaped
      P(c, lg(c, 0, 0.15, 0, 0.62, sp.body, sp.belly, '#d8b8ac'), 'M.22 .1C-.2 .26 -.6 .34 -1.06 .36C-1.2 .4 -1.2 .54 -1.06 .57C-.6 .62 -.1 .58 .26 .36Z');
      fangs(c, -1.08, 0.38, -0.28, 0.27, 11, 0.12, -1, 1);
      for (let i = 0; i < 5; i++) dot(c, -0.86 + i * 0.17, 0.49 - i * 0.012, 0.025, 0.018, rgba('#a87a72', 0.5));
      // upper jaw: long, flat, wide and round at the tip
      P(c, lg(c, 0, -0.55, 0, 0.0, shade(sp.top, 1.08), sp.body, shade(sp.body, 0.86)), 'M.26 .18C.1 .1 -.1 .04 -.4 -.04C-.7 -.1 -.95 -.12 -1.16 -.12C-1.34 -.16 -1.38 -.34 -1.24 -.42C-1.12 -.48 -1.0 -.4 -.88 -.37C-.72 -.35 -.6 -.36 -.5 -.42C-.42 -.55 -.24 -.57 -.12 -.47C.0 -.44 .1 -.42 .2 -.36C.3 -.3 .3 -.2 .22 -.1C.26 .02 .3 .08 .3 .16Z');
      fangs(c, -1.24, -0.13, -0.2, 0.05, 15, 0.12, 1, 3);
      // jaw muscle at the hinge, folds of neck skin
      dot(c, 0.16, 0.12, 0.21, 0.25, lg(c, 0, -0.12, 0, 0.36, sp.body, sp.belly));
      line(c, rgba('#a87a72', 0.6), 0.02, 0.06, 0.0, -0.02, 0.12, 0.06, 0.28);
      line(c, rgba('#a87a72', 0.4), 0.018, 0.27, -0.06, 0.36, 0.12, 0.28, 0.32);
      P(c, rgba('#c89a94', 0.55), 'M-1.16 -.12C-.95 -.12 -.7 -.1 -.4 -.04C-.2 .01 -.0 .07 .14 .12L.14 .07C-.1 -.0 -.4 -.1 -.7 -.15C-.9 -.18 -1.1 -.18 -1.2 -.17Z');
      [[-1.24, -0.39], [-1.14, -0.4]].forEach(([x, y]) => (dot(c, x, y, 0.055, 0.04, shade(sp.top, 0.95)), dot(c, x - 0.005, y - 0.004, 0.028, 0.018, '#4a2a34')));
      for (let i = 0; i < 9; i++) dot(c, -1.02 + i * 0.07, -0.26 + (i % 2) * 0.06, 0.022, 0.016, rgba('#a87a72', 0.45));
      line(c, 'rgba(255,255,255,.7)', 0.03, -1.08, -0.36, -0.8, -0.32, -0.56, -0.34);
      // raised eye bone, cold eye
      dot(c, -0.28, -0.44, 0.17, 0.13, shade(sp.top, 1.02));
      lamp(c, -0.3, -0.41, 0.34, sp.eye);
      dot(c, -0.3, -0.41, 0.095, 0.08, '#3a1a28');
      dot(c, -0.3, -0.41, 0.078, 0.066, sp.eye);
      dot(c, -0.3, -0.41, 0.018, 0.062, '#160810');
      dot(c, -0.33, -0.435, 0.016, 0.014, '#fff');
      line(c, shade(sp.top, 0.72), 0.06, -0.44, -0.46, -0.32, -0.54, -0.16, -0.46);
      [[0.02, -0.42], [0.14, -0.36], [0.08, -0.26], [0.2, -0.22]].forEach(([x, y]) => (dot(c, x, y + 0.015, 0.05, 0.035, rgba('#8a6a72', 0.5)), dot(c, x, y, 0.042, 0.028, '#fff8ec')));
      c.restore();
      // the crown stands behind the brow, where it hides nothing
      K.crown(c, -0.168, -0.272, 0.07, 0.16);
      // a manhole cover for a shield
      c.save();
      c.translate(0.14, 0.045);
      c.rotate(-0.15);
      dot(c, 0.008, 0.01, 0.112, 0.112, 'rgba(20,14,30,.45)');
      const g = c.createRadialGradient(-0.03, -0.04, 0.01, 0, 0, 0.11);
      [[0, '#a8aebe'], [0.7, '#687088'], [1, '#3c4258']].forEach(q => g.addColorStop(...q));
      dot(c, 0, 0, 0.108, 0.108, g);
      c.strokeStyle = '#30364a';
      c.lineWidth = 0.008;
      [0.092, 0.062, 0.03].forEach(r => {
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.stroke();
      });
      for (let i = 0; i < 12; i++) {
        const a = (i * TAU) / 12;
        line(c, '#30364a', 0.007, Math.cos(a) * 0.03, Math.sin(a) * 0.03, Math.cos(a) * 0.05, Math.sin(a) * 0.05, Math.cos(a) * 0.092, Math.sin(a) * 0.092);
      }
      line(c, 'rgba(255,255,255,.5)', 0.008, -0.085, -0.045, -0.06, -0.085, -0.01, -0.097);
      c.restore();
      // green slime
      [[-0.5, 0.125, 0.05], [-0.33, 0.13, 0.08], [0.05, 0.195, 0.05], [0.5, 0.07, 0.05]].forEach(([x, y, l]) => {
        P(c, '#5ab83e', `M${x - 0.04} ${y - 0.035}C${x - 0.012} ${y - 0.02} ${x - 0.01} ${y + 0.02} ${x - 0.008} ${y + l}H${x + 0.008}C${x + 0.01} ${y + 0.02} ${x + 0.014} ${y - 0.02} ${x + 0.045} ${y - 0.035}C${x + 0.02} ${y - 0.055} ${x - 0.02} ${y - 0.055} ${x - 0.04} ${y - 0.035}Z`);
        dot(c, x, y + l, 0.018, 0.022, '#7ee04a');
        dot(c, x - 0.005, y + l - 0.006, 0.005, 0.006, '#e8ffd0');
      });
    };

    // ================ Sydney
    // yellowfin bream: deep silver oval, pointed snout, yellow belly fins, black spot at the pectoral
    const sybream = c => fishy(c, {
      x0: -0.46, len: 0.72, top: '#76806c', body: '#d5dbd2', belly: '#ffffff', fin: '#8f9684',
      up: [[0, 0.008], [0.1, 0.075], [0.22, 0.15], [0.38, 0.19], [0.58, 0.16], [0.82, 0.075], [0.94, 0.044], [1, 0.044]],
      dn: [[0, 0.02], [0.1, 0.055], [0.3, 0.115], [0.5, 0.13], [0.72, 0.095], [0.88, 0.05], [1, 0.044]],
      fins: [[0.3, 0.84, 1, [[0, 0.05], [0.2, 0.1], [0.55, 0.055], [0.7, 0.06], [1, 0.03]], { spiny: 1, rays: 13 }], [0.62, 0.82, -1, [[0, 0.055], [0.2, 0.085], [1, 0.03]], { rays: 8, col: '#f4c430' }]],
      tail: ['fork', 0.2, { spread: 0.18, col: '#d8c04a', tip: '#8a8438', edge: 'rgba(40,40,30,.5)', ew: 0.008 }], pelvic: [0.35, 0.115, '#f8c828'],
      marks: (g, F) => {
        lineOn(g, F, 0.35, 0.26, 1, 'rgba(60,66,50,.45)', 0.006, 0.12);
        dot(g, F.X(0.305), 0.02, 0.02, 0.022, 'rgba(20,20,30,.85)');
      },
      scales: ['rgba(80,90,70,.38)', 0.036], gill: 0.26, mouth: [0.07, 0.03, '#d0b8b0'], my: 0.014, eye: [0.17, 0.4, 0.027, '#f0d060'], pec: [0.31, -0.15, 0.4, 0.17, '#e0cc70', 0.22],
    });
    // sand whiting: a long cone of a snout, small mouth low down, two dorsals, yellow fins, no blotches
    const sywhiting = c => fishy(c, {
      x0: -0.5, len: 0.88, top: '#b09a62', body: '#ead9a4', belly: '#ffffff', fin: '#d8c890',
      up: [[0, 0.006], [0.08, 0.03], [0.2, 0.062], [0.36, 0.078], [0.6, 0.064], [0.85, 0.034], [1, 0.028]],
      dn: [[0, 0.018], [0.08, 0.034], [0.22, 0.056], [0.4, 0.066], [0.65, 0.054], [0.87, 0.032], [1, 0.028]],
      fins: [[0.3, 0.45, 1, [[0, 0.09], [0.2, 0.1], [1, 0.01]], { spiny: 1, rays: 7, lean: 0.6 }], [0.48, 0.87, 1, [[0, 0.055], [1, 0.03]], { rays: 14 }], [0.5, 0.87, -1, [[0, 0.055], [1, 0.03]], { rays: 13, col: '#f8cc3a' }]],
      tail: ['notch', 0.15, { spread: 0.115, tip: '#b8a45c' }], pelvic: [0.3, 0.07, '#f8cc3a'],
      marks: (g, F) => {
        lineOn(g, F, 0.05, 0.22, 1, 'rgba(255,255,255,.75)', 0.018);
        lineOn(g, F, 0.16, 0.22, 1, 'rgba(120,98,50,.4)', 0.005);
        dot(g, F.X(0.255), 0.02, 0.016, 0.015, 'rgba(30,34,60,.8)');
      },
      scales: ['rgba(130,106,50,.28)', 0.022], gill: 0.215, mouth: [0.035, 0.008], my: 0.016, eye: [0.15, 0.36, 0.022, '#f0e0a0'], pec: [0.255, -0.35, 0.35, 0.085, '#f4dc80', 0.3],
    });
    // leatherjacket: a kite of rough skin, tiny pout, one great spine over the eye, blue scribbles
    const syleather = c => fishy(c, {
      x0: -0.45, len: 0.72, top: '#7a5a2c', body: '#c8963e', belly: '#ecd08a', fin: '#f0b43a', gloss: 0.04,
      up: [[0, 0.012], [0.1, 0.06], [0.26, 0.15], [0.42, 0.18], [0.62, 0.15], [0.84, 0.07], [0.94, 0.044], [1, 0.046]],
      dn: [[0, 0.02], [0.12, 0.07], [0.3, 0.16], [0.46, 0.215], [0.6, 0.18], [0.82, 0.075], [0.94, 0.044], [1, 0.046]],
      under: (g, F) => {
        const x = F.X(0.27);
        const y = F.Y(0.27, 0.9);
        P(g, 'rgba(240,180,60,.6)', `M${x} ${y}L${x + 0.05} ${y - 0.19}Q${x + 0.05} ${y - 0.05} ${x + 0.13} ${y - 0.01}Z`);
        poly(g, '#6a4a22', x - 0.016, y, x + 0.045, y - 0.215, x + 0.018, y);
        for (let i = 0; i < 6; i++) poly(g, '#6a4a22', x + 0.004 + i * 0.007, y - 0.04 - i * 0.026, x + 0.034 + i * 0.006, y - 0.034 - i * 0.026, x + 0.012 + i * 0.007, y - 0.055 - i * 0.026);
      },
      fins: [[0.55, 0.92, 1, [[0, 0.05], [0.3, 0.085], [1, 0.035]], { rays: 16 }], [0.56, 0.92, -1, [[0, 0.05], [0.3, 0.085], [1, 0.035]], { rays: 15 }]],
      tail: ['round', 0.18, { spread: 0.16, on: (x, y, s) => [0.4, 0.75].forEach(k => line(c, '#2a7ad0', 0.016, x + s * k, y - 0.17, x + s * (k + 0.16), y, x + s * k, y + 0.17)) }],
      marks: (g, F) => {
        freckle(g, F, 60, 'rgba(70,46,16,.35)', 0.006, 0.2, 0.95, 0.95, -0.95);
        [0.6, 0.3, 0, -0.3, -0.6].forEach((k, i) => {
          g.strokeStyle = 'rgba(42,122,216,.85)';
          g.lineWidth = 0.011;
          g.beginPath();
          for (let q = 0; q <= 26; q++) {
            const t = 0.24 + q * 0.026;
            g.lineTo(F.X(t), F.Y(t, k) + 0.012 * Math.sin(q * 0.9 + i * 2));
          }
          g.stroke();
        });
        [[0.02, 0.0], [0.035, 0.03], [0.05, 0.06]].forEach(([a, b]) => line(g, 'rgba(42,122,216,.8)', 0.008, F.X(a), b - 0.005, F.X(a + 0.1), b, F.X(a + 0.2), b - 0.02));
      },
      eye: [0.26, 0.62, 0.029, '#ff9a3a'], pec: [0.33, -0.05, 0.2, 0.09, '#f8d070'],
      over: (g, F) => {
        const x = F.X(0);
        P(g, '#ecd08a', `M${x + 0.03} -.022C${x - 0.012} -.026 ${x - 0.02} -.004 ${x - 0.012} .008C${x - 0.016} .024 ${x} .034 ${x + 0.03} .03Z`);
        P(g, '#fffdf2', `M${x - 0.014} -.004H${x + 0.006}V.014H${x - 0.012}Z`);
        line(g, '#4a2c14', 0.006, x - 0.014, 0.005, x, 0.006, x + 0.018, 0.006);
        line(g, '#4a2c14', 0.009, F.X(0.27), F.Y(0.27, -0.1), F.X(0.285), F.Y(0.27, -0.2), F.X(0.29), F.Y(0.27, -0.36));
        for (let i = 0; i < 6; i++) poly(g, '#5a3a18', F.X(0.87 + (i % 3) * 0.03), -0.022 + ((i / 3) | 0) * 0.04, F.X(0.9 + (i % 3) * 0.03), -0.03 + ((i / 3) | 0) * 0.04, F.X(0.88 + (i % 3) * 0.03), -0.01 + ((i / 3) | 0) * 0.04);
      },
    });
    // yellowtail scad: spindle, all-yellow fork, a curved row of bony shields, black gill spot, sickle pectoral
    const syyakka = c => fishy(c, {
      x0: -0.48, len: 0.82, grad: ['#3f7a56', '#8fc08a', '#eef4e4', '#ffffff', '#ffffff'], fin: '#c8c860',
      up: [[0, 0.006], [0.1, 0.055], [0.26, 0.096], [0.44, 0.105], [0.7, 0.068], [0.92, 0.02], [1, 0.016]],
      dn: [[0, 0.026], [0.1, 0.066], [0.26, 0.098], [0.44, 0.105], [0.7, 0.07], [0.92, 0.02], [1, 0.016]],
      fins: [[0.31, 0.44, 1, [[0, 0.05], [0.3, 0.1], [1, 0.01]], { spiny: 1, rays: 6 }], [0.47, 0.93, 1, [[0, 0.085], [0.25, 0.045], [1, 0.02]], { rays: 18 }], [0.52, 0.93, -1, [[0, 0.075], [0.25, 0.042], [1, 0.02]], { rays: 16 }]],
      tail: ['deep', 0.23, { spread: 0.18, col: '#ffd22e', tip: '#f0a81a' }], pelvic: [0.3, 0.06, '#f4e8b0'],
      marks: (g, F) => {
        for (let i = 0; i < 34; i++) {
          const t = 0.26 + i * 0.0218;
          const k = t < 0.5 ? 0.5 * (1 - ((t - 0.26) / 0.24) ** 2 * 0.8) : 0.1 * Math.max(0, 1 - (t - 0.5) * 3);
          const w = 0.011 + Math.max(0, t - 0.5) * 0.02;
          const y = F.Y(t, k);
          poly(g, 'rgba(80,110,80,.85)', F.X(t), y - w, F.X(t + 0.016), y, F.X(t), y + w);
          poly(g, 'rgba(255,255,240,.8)', F.X(t - 0.004), y - w * 0.6, F.X(t + 0.009), y, F.X(t - 0.004), y + w * 0.6);
        }
      },
      gill: 0.23, mouth: [0.06, 0.03], my: 0.004, eye: [0.13, 0.22, 0.03, '#f4e890'], pec: [0.28, -0.08, 0.28, 0.2, '#e4dc9a', 0.13],
      over: (g, F) => dot(g, F.X(0.245), F.Y(0.245, 0.3), 0.017, 0.017, '#14182a'),
    });
    // sand mullet: torpedo, flat broad head, tiny mouth, two small dorsals far apart, big scales in rows
    const symullet = c => fishy(c, {
      x0: -0.49, len: 0.82, grad: ['#5a6a70', '#a2b2b4', '#eaf0ee', '#ffffff'], fin: '#94a2a4',
      up: [[0, 0.02], [0.05, 0.045], [0.16, 0.068], [0.35, 0.094], [0.6, 0.086], [0.85, 0.05], [1, 0.044]],
      dn: [[0, 0.018], [0.05, 0.046], [0.18, 0.084], [0.4, 0.108], [0.65, 0.09], [0.87, 0.05], [1, 0.044]],
      fins: [[0.42, 0.53, 1, [[0, 0.095], [0.3, 0.085], [1, 0.01]], { spiny: 1, rays: 4, lean: 0.55 }], [0.7, 0.82, 1, [[0, 0.09], [0.4, 0.06], [1, 0.03]], { rays: 8 }], [0.68, 0.84, -1, [[0, 0.085], [0.4, 0.055], [1, 0.03]], { rays: 9 }]],
      tail: ['fork', 0.2, { spread: 0.165, tip: '#5a686c' }], pelvic: [0.4, 0.07, '#d8e0dc'],
      marks: (g, F) => {
        [0.7, 0.48, 0.26, 0.04, -0.2].forEach(k => lineOn(g, F, k, 0.22, 0.98, 'rgba(70,86,92,.3)', 0.008));
        dot(g, F.X(0.25), F.Y(0.25, 0.3), 0.02, 0.024, 'rgba(40,50,70,.7)');
      },
      scales: ['rgba(50,70,80,.42)', 0.04, 0.2], gill: 0.215, mouth: [0.03, 0.012, '#c8c0b4'], my: 0.004,
      over: (g, F) => {
        const x = F.X(0.115);
        const y = F.Y(0.115, 0.15);
        dot(g, x, y, 0.042, 0.03, 'rgba(235,240,220,.75)'); // the fatty eyelid
        look(g, x, y, 0.023, '#e8c050');
        fan(g, F.X(0.25), F.Y(0.25, 0.25), 0.55, -0.2, 0.12, '#a8b6b6', { n: 6, ray: 0.28 });
      },
    });
    // luderick: oval, small nibbling mouth, a dozen thin dark bars on bronze grey, low even dorsal
    const syluderick = c => fishy(c, {
      x0: -0.45, len: 0.72, top: '#4a4438', body: '#8a8068', belly: '#e0d8c0', fin: '#5a5242',
      up: [[0, 0.03], [0.06, 0.075], [0.18, 0.13], [0.38, 0.17], [0.6, 0.145], [0.84, 0.068], [0.95, 0.05], [1, 0.05]],
      dn: [[0, 0.02], [0.08, 0.06], [0.25, 0.115], [0.45, 0.145], [0.7, 0.11], [0.88, 0.056], [1, 0.05]],
      fins: [[0.27, 0.87, 1, [[0, 0.03], [0.4, 0.06], [0.6, 0.05], [0.8, 0.07], [1, 0.035]], { spiny: 1, rays: 18 }], [0.62, 0.85, -1, [[0, 0.06], [0.4, 0.065], [1, 0.03]], { rays: 10 }]],
      tail: ['notch', 0.18, { spread: 0.165 }], pelvic: [0.36, 0.09],
      marks: (g, F) => bars(g, F, Array.from({ length: 11 }, (_, i) => [0.28 + i * 0.063, 0.022, 1, -0.35]), 'rgba(28,24,20,.75)'),
      scales: ['rgba(40,34,24,.24)', 0.028], gill: 0.24, mouth: [0.032, 0.012, '#b8a890'], my: 0.006, eye: [0.15, 0.42, 0.025, '#d8c080'], pec: [0.28, -0.15, 0.4, 0.1, '#6a6250'],
    });
    // clownfish: stubby, orange, three white bands rimmed in black (the middle one bulges forward), round black-edged fins
    const syclown = c => fishy(c, {
      x0: -0.44, len: 0.66, top: '#f06a10', body: '#ff8a1e', belly: '#ffb04a', fin: '#ff8a1e',
      up: [[0, 0.02], [0.06, 0.085], [0.2, 0.155], [0.4, 0.18], [0.65, 0.145], [0.88, 0.08], [1, 0.07]],
      dn: [[0, 0.02], [0.06, 0.08], [0.22, 0.15], [0.42, 0.175], [0.66, 0.145], [0.88, 0.08], [1, 0.07]],
      fins: [[0.27, 0.92, 1, [[0, 0.045], [0.25, 0.085], [0.5, 0.045], [0.75, 0.105], [1, 0.05]], { rays: 17, edge: '#1a1420', ew: 0.02 }], [0.6, 0.9, -1, [[0, 0.06], [0.5, 0.1], [1, 0.045]], { rays: 9, edge: '#1a1420', ew: 0.02 }]],
      tail: ['round', 0.17, { spread: 0.165, edge: '#1a1420', ew: 0.02 }],
      under: (g, F) => {
        fan(g, F.X(0.36), F.Y(0.36, -0.85), 1.3, 0.5, 0.14, '#ff8a1e', { n: 6, ta: 1, root: 0.03 });
        g.strokeStyle = '#1a1420';
        g.lineWidth = 0.02;
        g.beginPath();
        g.arc(F.X(0.36), F.Y(0.36, -0.85), 0.135, 0.52, 1.28);
        g.stroke();
      },
      marks: (g, F) => {
        const band = (d, w) => {
          L(g, '#1a1420', w, d);
          P(g, '#ffffff', d);
        };
        const x = F.X;
        band(`M${x(0.2)} -.24C${x(0.27)} -.1 ${x(0.28)} .1 ${x(0.2)} .24L${x(0.31)} .24C${x(0.35)} .1 ${x(0.35)} -.1 ${x(0.32)} -.24Z`, 0.026);
        band(`M${x(0.53)} -.24C${x(0.53)} -.1 ${x(0.41)} -.06 ${x(0.42)} .0C${x(0.42)} .06 ${x(0.53)} .1 ${x(0.53)} .24L${x(0.66)} .24V-.24Z`, 0.026);
        band(`M${x(0.89)} -.2C${x(0.87)} -.05 ${x(0.87)} .05 ${x(0.89)} .2H${x(0.96)}V-.2Z`, 0.024);
      },
      gloss: 0.06, mouth: [0.055, 0.025, '#ffa84a'], my: 0.012, eye: [0.135, 0.3, 0.03, '#ff9a3a'],
      over: (g, F) => {
        const x = F.X(0.36);
        fan(g, x, 0.04, 0.95, -0.5, 0.155, '#ff8a1e', { n: 8, tip: '#ffb04a', ta: 1, root: 0.03, notch: 0.05 });
        g.strokeStyle = '#1a1420';
        g.lineWidth = 0.022;
        g.beginPath();
        g.arc(x, 0.04, 0.15, -0.5, 0.94);
        g.stroke();
      },
    });
    // dusky flathead: crocodile-flat head, eyes on top, longer lower jaw, cheek spines, tail with a dark blot on a pale edge
    const syflathead = c => fishy(c, {
      x0: -0.52, len: 0.94, top: '#6a5230', body: '#a8875a', belly: '#f8f0dc', fin: '#b8965e', gloss: 0.04,
      up: [[0, 0.004], [0.08, 0.02], [0.18, 0.05], [0.28, 0.066], [0.45, 0.064], [0.75, 0.038], [1, 0.024]],
      dn: [[0, 0.022], [0.08, 0.038], [0.2, 0.05], [0.35, 0.054], [0.55, 0.046], [0.8, 0.028], [1, 0.022]],
      fins: [[0.32, 0.47, 1, [[0, 0.05], [0.25, 0.115], [1, 0.015]], { spiny: 1, rays: 8 }], [0.5, 0.85, 1, [[0, 0.085], [0.4, 0.06], [1, 0.03]], { rays: 12 }], [0.52, 0.87, -1, [[0, 0.055], [0.4, 0.05], [1, 0.025]], { rays: 12, col: '#e4d2a8' }]],
      tail: ['round', 0.15, { spread: 0.115, tip: '#fbf6e4', on: (x, y, s) => {
        freckle5(c, x, y, s);
        dot(c, x + s * 0.72, y - 0.012, 0.035, 0.042, '#20283c');
        line(c, '#5ab0e0', 0.008, x + s * 0.95, y - 0.06, x + s * 1.06, y, x + s * 0.95, y + 0.06);
      } }], pelvic: [0.3, 0.115, '#d8bc84', 0.75],
      marks: (g, F) => {
        bars(g, F, [[0.36, 0.08, 1, -0.2], [0.53, 0.08, 1, -0.2], [0.69, 0.07, 1, -0.2], [0.84, 0.06, 1, -0.2]], 'rgba(62,42,18,.45)');
        freckle(g, F, 60, 'rgba(56,38,16,.6)', 0.007, 0.06, 0.97, 0.95, -0.35);
        freckle(g, F, 30, 'rgba(255,244,210,.6)', 0.006, 0.06, 0.97, 0.9, -0.2, 41);
        lineOn(g, F, -0.05, 0.26, 1, 'rgba(255,248,226,.6)', 0.007);
      },
      mouth: [0.135, 0.024, '#d8bc84'], my: 0.006, pec: [0.27, -0.35, 0.45, 0.1, '#c8a468'],
      over: (g, F) => {
        const x = F.X(0.155);
        const y = F.Y(0.155, 1);
        dot(g, x, y + 0.008, 0.032, 0.022, '#7a6038');
        look(g, x, y + 0.004, 0.02, '#e8c060');
        [[0.0, 0.016], [0.012, 0.03]].forEach(([a, b]) => poly(g, '#f0dcae', F.X(0.225) + a - 0.02, b - 0.006, F.X(0.225) + a + 0.045, b + 0.004, F.X(0.225) + a - 0.02, b + 0.01));
        for (let i = 0; i < 6; i++) poly(g, '#fffdf2', F.X(0.012 + i * 0.02), 0.008 + i * 0.002, F.X(0.018 + i * 0.02), -0.004 + i * 0.002, F.X(0.024 + i * 0.02), 0.009 + i * 0.002);
      },
    });
    const freckle5 = (c, x, y, s) => [[0.3, -0.06], [0.42, 0.05], [0.25, 0.03], [0.5, -0.08], [0.55, 0.08]].forEach(([a, b]) => dot(c, x + s * a, y + b, 0.008, 0.007, 'rgba(56,38,16,.6)'));
    // old wife: concave snout, chocolate zebra bands on silver, two tall separate dorsals, the second a curved plume
    const sywife = c => fishy(c, {
      x0: -0.42, len: 0.62, top: '#b8b4a8', body: '#ece8da', belly: '#ffffff', fin: '#4a3428',
      up: [[0, 0.016], [0.1, 0.05], [0.2, 0.12], [0.36, 0.215], [0.58, 0.18], [0.82, 0.085], [0.93, 0.05], [1, 0.05]],
      dn: [[0, 0.02], [0.1, 0.055], [0.3, 0.13], [0.5, 0.17], [0.7, 0.135], [0.88, 0.06], [1, 0.05]],
      fins: [[0.27, 0.52, 1, [[0, 0.06], [0.45, 0.17], [1, 0.03]], { spiny: 1, rays: 9, lean: 0.5, col: '#6a4e3a' }], [0.68, 0.88, -1, [[0, 0.09], [0.4, 0.1], [1, 0.03]], { rays: 9 }]],
      tail: ['fork', 0.19, { spread: 0.17, col: '#5a4032' }], pelvic: [0.4, 0.15, '#4a3428', 1.05],
      under: (g, F) => {
        const x = F.X(0.56);
        const y = F.Y(0.56, 0.9);
        P(g, lg(g, 0, y, 0, y - 0.24, '#4a3428', '#8a6a50'), `M${x - 0.02} ${y}C${x + 0.0} ${y - 0.13} ${x + 0.05} ${y - 0.21} ${x + 0.17} ${y - 0.22}C${x + 0.12} ${y - 0.12} ${x + 0.14} ${y - 0.02} ${x + 0.2} ${y + 0.09}Z`);
        [0, 0.045, 0.09, 0.13].forEach((a, i) => line(g, 'rgba(240,228,210,.45)', 0.005, x + a, y + a * 0.4, x + 0.03 + a * 0.8, y - 0.1 + a * 0.5, x + 0.13 - i * 0.005, y - 0.2 + i * 0.035));
      },
      marks: (g, F) => [[0.13, 0.05, 0.0], [0.27, 0.045, 0.03], [0.4, 0.06, 0.03], [0.53, 0.04, 0.02], [0.65, 0.05, 0.02], [0.78, 0.04, 0.01], [0.9, 0.045, 0.0]].forEach(([t, w, l]) => bars(g, F, [[t, w, 1.02, -1]], '#4a3024', l)),
      scales: ['rgba(90,80,60,.18)', 0.028], mouth: [0.04, 0.012, '#d8c8b0'], my: 0.006, eye: [0.17, 0.32, 0.03, '#e8d8a0'], pec: [0.33, -0.12, 0.3, 0.12, '#c8b49a', 0.3],
    });
    // Australasian snapper: rosy red, high back, electric-blue dots and eyebrow, white rim under the fork
    const sysnapper = c => fishy(c, {
      x0: -0.47, len: 0.74, grad: ['#c03a4a', '#f07a7c', '#ffc2bc', '#ffffff', '#ffffff'], fin: '#e0606c',
      up: [[0, 0.012], [0.07, 0.085], [0.16, 0.165], [0.34, 0.205], [0.55, 0.165], [0.82, 0.075], [0.94, 0.042], [1, 0.042]],
      dn: [[0, 0.03], [0.08, 0.07], [0.28, 0.125], [0.48, 0.138], [0.72, 0.095], [0.88, 0.048], [1, 0.042]],
      fins: [[0.28, 0.85, 1, [[0, 0.07], [0.18, 0.115], [0.55, 0.07], [0.72, 0.065], [1, 0.03]], { spiny: 1, rays: 14, tip: '#f8a0a0' }], [0.62, 0.83, -1, [[0, 0.06], [0.3, 0.075], [1, 0.03]], { rays: 9, tip: '#ffc8d0' }]],
      tail: ['fork', 0.21, { spread: 0.2, low: '#ffffff', tip: '#d04a5a' }], pelvic: [0.34, 0.11, '#ffb8c0'],
      marks: (g, F) => freckle(g, F, 58, 'rgba(48,168,255,.95)', 0.0095, 0.25, 0.94, 0.9, 0.0),
      scales: ['rgba(170,50,70,.24)', 0.034], gill: 0.25, mouth: [0.085, 0.034, '#f0a0a0'], my: 0.016, eye: [0.17, 0.44, 0.029, '#f8c040'], pec: [0.29, -0.2, 0.38, 0.21, '#f8b0b4', 0.2],
      over: (g, F) => line(g, '#38a8ff', 0.014, F.X(0.12), F.Y(0.17, 0.52), F.X(0.17), F.Y(0.17, 0.74), F.X(0.23), F.Y(0.17, 0.5)),
    });
    // lamington: a cube of sponge in chocolate and coconut, with jam and cream
    const sylam = c => {
      tailOf(c, 0.26, 0.02, 0.21, '#e8506a', '#ffc0cc');
      fan(c, 0.02, -0.22, -1.95, -0.75, 0.13, '#e8506a', { n: 6, tip: '#ffc0cc', ta: 1, root: 0.06, notch: 0.2 });
      P(c, lg(c, 0, -0.29, 0, -0.17, '#8a5a3a', '#6a3e26'), 'M-.22 -.27H.22C.27 -.26 .3 -.22 .31 -.17H-.31C-.3 -.22 -.27 -.26 -.22 -.27Z');
      P(c, lg(c, -0.3, -0.2, 0.3, 0.26, '#7a4a2e', '#5a321e', '#42220f'), 'M-.28 -.19H.28C.31 -.19 .32 -.17 .32 -.15V.21C.32 .25 .3 .27 .26 .27H-.26C-.3 .27 -.32 .25 -.32 .21V-.15C-.32 -.17 -.31 -.19 -.28 -.19Z');
      // the cut face: sponge, cream, jam
      P(c, '#ffe6a0', 'M.02 -.13H.27V.21H.02Z');
      P(c, '#fffaf0', 'M.02 .0H.27V.06H.02Z');
      P(c, '#e03a50', 'M.02 .045C.08 .07 .12 .04 .18 .06S.25 .05 .27 .055V.095H.02Z');
      for (let i = 0; i < 18; i++) dot(c, 0.04 + ((i * 37) % 22) / 100, (i % 2 ? -0.11 : 0.115) + ((i * 23) % 9) / 100, 0.007, 0.005, 'rgba(200,150,60,.55)');
      for (let i = 0; i < 110; i++) {
        const x = -0.31 + ((i * 41) % 62) / 100;
        const y = -0.26 + ((i * 59) % 52) / 100;
        if (Math.abs(x) > 0.29 || (y < -0.19 && Math.abs(x) > 0.2) || (x > 0.0 && x < 0.28 && y > -0.15 && y < 0.22) || (x < -0.06 && y > -0.1 && y < 0.12 && i % 4)) continue;
        c.save();
        c.translate(x, y);
        c.rotate(i * 2.1);
        c.fillStyle = i % 5 ? '#fffdf6' : '#e8dcc8';
        c.fillRect(-0.015, -0.0045, 0.03, 0.009);
        c.restore();
      }
      kawaii(c, -0.19, -0.02, 0.042, '#a85a2a');
      smile(c, -0.29, 0.06, 1);
      dot(c, -0.1, 0.045, 0.026, 0.015, 'rgba(255,120,140,.6)');
      fan(c, -0.0, 0.14, 0.95, 0.0, 0.13, '#e8506a', { n: 5, tip: '#ffc0cc', ta: 1 });
    };
    // weedy seadragon: tube snout, arched neck, slim trunk with purple bars and yellow dots, leaf flaps on stalks, long tail
    const sydragon = (c, sp) => {
      const S = through([[-0.3, -0.16, 0.036], [-0.215, -0.17, 0.034], [-0.145, -0.1, 0.05], [-0.04, -0.04, 0.084], [0.08, -0.02, 0.078], [0.19, 0.01, 0.045], [0.32, 0.06, 0.03], [0.48, 0.1, 0.022], [0.64, 0.08, 0.014], [0.74, 0.0, 0.005]], 150);
      const weed = (x, y, a, l, s = 1) => {
        const X = x + Math.cos(a) * l * 0.42;
        const Y = y + Math.sin(a) * l * 0.42;
        line(c, '#8a4a2a', 0.011, x, y, (x + X) / 2 + 0.006, (y + Y) / 2, X, Y);
        c.save();
        c.translate(X, Y);
        c.rotate(a);
        P(c, lg(c, 0, 0, l * 0.62, 0, '#5a2a5e', '#a83a5a', '#d8784a'), `M0 0C${l * 0.12} ${-0.034 * s} ${l * 0.45} ${-0.04 * s} ${l * 0.62} 0C${l * 0.45} ${0.03 * s} ${l * 0.12} ${0.034 * s} 0 0Z`);
        line(c, 'rgba(255,220,180,.55)', 0.004, 0, 0, l * 0.3, -0.004, l * 0.56, 0);
        c.restore();
      };
      const on = (t, k, a, l, s) => weed(...off(at(S, t), k), a, l, s);
      on(0.31, 0.9, -1.75, 0.2);
      on(0.35, 0.9, -1.1, 0.17);
      on(0.5, 0.9, -1.2, 0.17);
      on(0.36, -0.9, 1.75, 0.2);
      on(0.4, -0.9, 1.2, 0.17);
      on(0.53, -0.9, 1.45, 0.2);
      on(0.68, 0.9, -1.0, 0.15, 0.8);
      on(0.7, -0.9, 1.3, 0.15, 0.8);
      on(0.83, 0.9, -1.0, 0.13, 0.7);
      on(0.85, -0.9, 1.1, 0.12, 0.7);
      ridge(c, S, 0.5, 0.63, u => 0.012 + 0.055 * Math.sin(Math.PI * (0.1 + u * 0.8)), '#ffd8a0', { rays: 10, lean: 0.2, cut: 0.1, a: 0.8, ta: 0.55 });
      flesh(c, S, sp);
      // rings, blue-violet bars on the breast, yellow spots
      for (let i = 0; i < 42; i++) {
        const p = at(S, 0.16 + i * 0.019);
        const a = off(p, 0.98);
        const b = off(p, -0.98);
        line(c, 'rgba(120,40,20,.35)', 0.0055, a[0], a[1], p.x + 0.004, p.y, b[0], b[1]);
      }
      for (let i = 0; i < 7; i++) {
        strip(c, S, 0.25, -0.96, 0.225 + i * 0.033, 0.24 + i * 0.033);
        c.fillStyle = i % 2 ? '#7a4ae0' : '#4a5ae8';
        c.fill();
      }
      for (let i = 0; i < 44; i++) {
        const p = off(at(S, 0.2 + ((i * 37) % 70) / 100), 0.75 - ((i * 29) % 100) / 100);
        dot(c, p[0], p[1], 0.0085, 0.0075, '#ffe45a');
      }
      shine(c, S, 0.4, 0.05, 0.75);
      // head
      c.save();
      c.translate(-0.3, -0.155);
      c.rotate(-0.1);
      P(c, lg(c, 0, -0.05, 0, 0.05, sp.top, sp.body, sp.belly), 'M.045 -.03C.0 -.062 -.055 -.052 -.075 -.026L-.36 -.012C-.39 -.034 -.405 -.03 -.4 .004C-.405 .036 -.385 .036 -.36 .018L-.075 .026C-.05 .052 .02 .05 .05 .03Z');
      line(c, 'rgba(255,228,90,.85)', 0.006, -0.34, -0.0, -0.2, 0.0, -0.09, 0.0);
      [-0.13, -0.19, -0.25].forEach(x => dot(c, x, -0.008, 0.007, 0.006, '#ffe45a'));
      look(c, -0.03, -0.008, 0.024, '#ffd24a');
      c.restore();
      weed(-0.31, -0.2, -1.5, 0.15, 0.8);
      line(c, sp.top, 0.012, -0.32, -0.195, -0.325, -0.22, -0.335, -0.24);
      fan(c, -0.215, -0.15, 0.6, -0.3, 0.06, '#ffd8a0', { n: 5 });
    };
    // Port Jackson shark: blunt brow ridges, pig snout with a small low mouth, dark harness, a spine before each dorsal
    const syport = c => fishy(c, {
      x0: -0.48, len: 0.86, top: '#7a6650', body: '#b8a084', belly: '#f6ecd8', fin: '#9a8468', gloss: 0.04,
      up: [[0, 0.02], [0.03, 0.065], [0.1, 0.12], [0.2, 0.128], [0.4, 0.11], [0.7, 0.062], [0.9, 0.034], [1, 0.03]],
      dn: [[0, 0.03], [0.04, 0.066], [0.15, 0.092], [0.35, 0.09], [0.6, 0.062], [0.85, 0.034], [1, 0.024]],
      under: (g, F) => {
        // the uneven shark tail
        P(g, lg(g, 0.34, 0, 0.62, -0.16, '#9a8468', '#6a5642'), 'M.34 -.03C.44 -.05 .54 -.11 .64 -.19C.66 -.17 .64 -.13 .62 -.11C.63 -.07 .56 -.01 .48 .0C.51 .05 .5 .09 .47 .12C.42 .1 .38 .05 .34 .024Z');
        const f = (t, s) => {
          const x = F.X(t);
          const y = F.Y(t, 0.9);
          P(g, lg(g, 0, y, 0, y - 0.17 * s, '#a8927a', '#7a6650'), `M${x - 0.03 * s} ${y}C${x} ${y - 0.09 * s} ${x + 0.03 * s} ${y - 0.17 * s} ${x + 0.075 * s} ${y - 0.175 * s}C${x + 0.11 * s} ${y - 0.16 * s} ${x + 0.07 * s} ${y - 0.05 * s} ${x + 0.13 * s} ${y + 0.02}Z`);
          poly(g, '#fff4dc', x - 0.045 * s, y + 0.006, x - 0.012 * s, y - 0.1 * s, x - 0.005 * s, y);
        };
        f(0.33, 1.05);
        f(0.68, 0.85);
        P(g, '#8a745a', `M${F.X(0.8)} ${F.N(0.8) * 0.8}L${F.X(0.88)} .1L${F.X(0.9)} ${F.N(0.9) * 0.8}Z`);
      },
      tail: ['fork', 0.012, { spread: 0.02 }], pelvic: [0.56, 0.09, '#a08a6c', 0.8],
      marks: (g, F) => {
        const ink = 'rgba(48,32,22,.82)';
        const x = F.X;
        // the harness
        L(g, ink, 0.021, `M${x(0.13)} -.13C${x(0.12)} -.06 ${x(0.1)} -.02 ${x(0.07)} .03`);
        L(g, ink, 0.021, `M${x(0.33)} -.13C${x(0.27)} -.06 ${x(0.22)} -.01 ${x(0.24)} .1M${x(0.27)} -.045C${x(0.35)} -.05 ${x(0.42)} -.02 ${x(0.46)} .03M${x(0.4)} -.12C${x(0.44)} -.07 ${x(0.52)} -.045 ${x(0.6)} -.05`);
        L(g, ink, 0.019, `M${x(0.6)} -.09C${x(0.63)} -.04 ${x(0.68)} -.015 ${x(0.74)} -.01M${x(0.74)} -.06C${x(0.8)} -.03 ${x(0.88)} -.015 ${x(0.97)} -.012`);
        freckle(g, F, 40, 'rgba(255,246,224,.3)', 0.006, 0.15, 0.95, 0.9, -0.2);
      },
      over: (g, F) => {
        const x = F.X;
        // five gill slits, brow ridge, slit eye, nostril and mouth
        [0, 1, 2, 3, 4].forEach(i => line(g, 'rgba(40,26,18,.65)', 0.007, x(0.195 + i * 0.022), -0.03, x(0.208 + i * 0.022), 0.0, x(0.195 + i * 0.022), 0.034));
        P(g, '#94805f', `M${x(0.06)} -.082C${x(0.09)} -.135 ${x(0.16)} -.15 ${x(0.2)} -.115C${x(0.17)} -.108 ${x(0.12)} -.1 ${x(0.06)} -.082Z`);
        dot(g, x(0.118), -0.074, 0.024, 0.019, '#2a1c14');
        dot(g, x(0.118), -0.074, 0.019, 0.014, '#e0c070');
        dot(g, x(0.118), -0.074, 0.014, 0.005, '#0c0a10');
        dot(g, x(0.11), -0.08, 0.004, 0.004, '#fff');
        L(g, '#5a4232', 0.009, `M${x(0.012)} .022C${x(0.03)} .012 ${x(0.04)} .03 ${x(0.028)} .042`);
        P(g, '#5a2428', `M${x(0.02)} .052C${x(0.05)} .046 ${x(0.08)} .056 ${x(0.095)} .07C${x(0.07)} .08 ${x(0.04)} .078 ${x(0.02)} .052Z`);
        for (let i = 0; i < 5; i++) dot(g, x(0.033 + i * 0.012), 0.057 + i * 0.002, 0.005, 0.005, '#fff8e8');
        P(g, lg(g, x(0.28), 0, x(0.5), 0.2, '#a8927a', '#7a6650'), `M${x(0.27)} .045C${x(0.31)} .13 ${x(0.38)} .2 ${x(0.49)} .215C${x(0.5)} .15 ${x(0.45)} .09 ${x(0.4)} .06Z`);
        line(g, 'rgba(255,255,255,.25)', 0.007, x(0.3), 0.07, x(0.35), 0.14, x(0.46), 0.195);
      },
    });
    // blue-ringed octopus: sack body, eyes on bumps, eight arms with suckers, brown saddles, neon rings
    const syocto = (c, sp) => {
      const ring = (x, y, r) => {
        lamp(c, x, y, r * 3, '#3ab8ff');
        dot(c, x, y, r * 1.5, r * 1.4, 'rgba(110,60,20,.75)');
        c.strokeStyle = '#2ab4ff';
        c.lineWidth = r * 0.5;
        c.beginPath();
        c.arc(x, y, r, 0, TAU);
        c.stroke();
        c.strokeStyle = 'rgba(200,244,255,.9)';
        c.lineWidth = r * 0.14;
        c.stroke();
      };
      const arms = [
        [[-0.1, 0.06, 0.04], [-0.26, 0.05, 0.034], [-0.42, 0.13, 0.025], [-0.52, 0.09, 0.016], [-0.47, 0.03, 0.006]],
        [[-0.08, 0.08, 0.04], [-0.2, 0.16, 0.034], [-0.32, 0.26, 0.025], [-0.45, 0.26, 0.015], [-0.45, 0.19, 0.006]],
        [[-0.03, 0.09, 0.04], [-0.09, 0.2, 0.034], [-0.14, 0.31, 0.025], [-0.25, 0.35, 0.014], [-0.29, 0.31, 0.006]],
        [[0.02, 0.09, 0.04], [0.02, 0.21, 0.034], [0.04, 0.32, 0.024], [-0.04, 0.37, 0.014], [-0.09, 0.34, 0.006]],
        [[0.07, 0.08, 0.04], [0.13, 0.19, 0.034], [0.19, 0.3, 0.025], [0.29, 0.32, 0.015], [0.3, 0.25, 0.006]],
        [[0.1, 0.06, 0.04], [0.23, 0.13, 0.034], [0.34, 0.22, 0.025], [0.47, 0.19, 0.015], [0.46, 0.12, 0.006]],
        [[0.13, 0.0, 0.034], [0.25, -0.05, 0.03], [0.36, -0.09, 0.022], [0.45, -0.18, 0.013], [0.39, -0.22, 0.006]],
        [[0.12, 0.03, 0.04], [0.27, 0.04, 0.034], [0.41, 0.09, 0.024], [0.54, 0.02, 0.014], [0.49, -0.04, 0.006]],
      ];
      [6, 1, 3, 5, 0, 2, 4, 7].forEach((i, n) => {
        const S = through(arms[i], 60);
        const far = n < 4;
        flesh(c, S, far ? { ...sp, body: '#d89a3a', top: '#a8641e', belly: '#ecc880' } : sp);
        for (let j = 0; j < 12; j++) {
          const p = at(S, 0.2 + j * 0.06);
          const q = off(p, i < 4 ? 0.7 : -0.7);
          dot(c, q[0], q[1], p.w * 0.22, p.w * 0.22, 'rgba(255,248,226,.85)');
        }
        if (!far) [0.22, 0.42, 0.6, 0.76].forEach(t => ring(...off(at(S, t), i < 4 ? -0.1 : 0.1), 0.0165 * (1.15 - t * 0.5)));
      });
      // mantle
      const g = c.createRadialGradient(0.0, -0.2, 0.02, 0.05, -0.1, 0.27);
      [[0, '#fff0b0'], [0.45, sp.body], [1, sp.top]].forEach(q => g.addColorStop(...q));
      P(c, g, 'M-.13 .06C-.19 0 -.17 -.06 -.13 -.1C-.12 -.24 0 -.35 .13 -.34C.27 -.32 .31 -.17 .24 -.05C.2 .02 .19 .07 .13 .1C.05 .13 -.07 .12 -.13 .06Z');
      [[0.07, -0.25, 0.05], [0.18, -0.2, 0.045], [0.02, -0.15, 0.04], [0.13, -0.1, 0.045], [0.21, -0.09, 0.03]].forEach(([x, y, r], i) => {
        dot(c, x, y, r * 1.15, r, 'rgba(140,84,30,.5)');
        ring(x, y, 0.021 - (i % 2) * 0.003);
      });
      [[-0.02, -0.02, 0.016], [0.08, 0.02, 0.016], [0.15, 0.01, 0.014]].forEach(q => ring(...q));
      line(c, 'rgba(255,255,255,.6)', 0.02, -0.06, -0.2, 0.0, -0.3, 0.1, -0.31);
      // siphon, eyes on their bumps
      dot(c, 0.02, 0.075, 0.03, 0.02, '#c8842e');
      [[-0.095, -0.075, 0.036], [-0.0, -0.075, 0.034]].forEach(([x, y, r]) => {
        dot(c, x, y - 0.006, r * 1.35, r * 1.2, '#f4c860');
        dot(c, x, y, r * 0.95, r * 0.85, '#fff4d0');
        dot(c, x, y, r * 0.78, r * 0.7, '#c88a2a');
        dot(c, x, y + 0.002, r * 0.62, r * 0.24, '#10101c');
        dot(c, x - r * 0.35, y - r * 0.35, r * 0.18, r * 0.18, '#fff');
      });
    };
    // koala fish: round grey ears with white tufts, big black leather nose, white bib, gum leaf
    const sykoala = c => {
      tailOf(c, 0.27, 0.05, 0.21, '#8a94a8', '#dfe6f0');
      fan(c, 0.13, -0.19, -1.6, -0.5, 0.12, '#8a94a8', { n: 5, tip: '#dfe6f0', ta: 1, root: 0.05 });
      const ear = (x, y, s) => {
        for (let i = 0; i < 16; i++) {
          const a = (i * TAU) / 16;
          dot(c, x + Math.cos(a) * 0.085 * s, y + Math.sin(a) * 0.08 * s, 0.034 * s, 0.034 * s, '#7f8aa0');
        }
        dot(c, x, y, 0.095 * s, 0.09 * s, '#94a0b4');
        dot(c, x + 0.005, y + 0.015, 0.06 * s, 0.056 * s, '#f0b8c0');
        for (let i = 0; i < 11; i++) {
          const a = 0.35 + (i / 10) * 2.45;
          const q = 0.03 + (i % 3) * 0.008;
          line(c, i % 2 ? '#ffffff' : '#e8ecf4', 0.013 * s, x + Math.cos(a) * 0.092 * s, y + Math.sin(a) * 0.088 * s, x + Math.cos(a + 0.12) * 0.07 * s, y + Math.sin(a + 0.12) * 0.066 * s, x + Math.cos(a + 0.3) * q * s, y + Math.sin(a + 0.3) * q * s);
        }
      };
      ear(-0.3, -0.2, 0.92);
      const g = c.createRadialGradient(-0.12, -0.12, 0.02, 0, 0, 0.34);
      [[0, '#c8d0de'], [0.55, '#98a4b8'], [1, '#69748c']].forEach(q => g.addColorStop(...q));
      dot(c, 0, 0.01, 0.3, 0.255, g);
      // fur
      for (let i = 0; i < 90; i++) {
        const a = (i * TAU) / 90;
        const x = Math.cos(a);
        const y = Math.sin(a);
        line(c, i % 2 ? '#7f8ba1' : '#929eb2', 0.016, x * 0.28, 0.01 + y * 0.238, x * 0.292 + 0.006, 0.012 + y * 0.25, x * 0.302 + 0.014, 0.016 + y * 0.256);
      }
      for (let i = 0; i < 26; i++) {
        const x = -0.02 + ((i * 37) % 28) / 100;
        const y = -0.16 + ((i * 23) % 30) / 100;
        line(c, 'rgba(90,102,126,.4)', 0.008, x, y, x + 0.016, y + 0.004, x + 0.03, y + 0.014);
      }
      dot(c, -0.1, 0.2, 0.15, 0.065, '#ffffff');
      [-0.2, -0.13, -0.06, 0.01].forEach(x => poly(c, '#ffffff', x - 0.03, 0.17, x + 0.005, 0.12, x + 0.035, 0.17));
      ear(0.06, -0.225, 1);
      // face: small amber eyes wide apart, the long nose between them
      [[-0.245, -0.03], [-0.035, -0.03]].forEach(([x, y]) => {
        dot(c, x, y, 0.034, 0.032, '#5a657c');
        look(c, x, y, 0.024, '#b8722a');
      });
      P(c, lg(c, 0, -0.07, 0, 0.09, '#4a4a5a', '#1c1c28', '#0e0e16'), 'M-.145 -.065C-.11 -.065 -.095 -.03 -.092 .02C-.09 .07 -.11 .092 -.145 .092S-.2 .07 -.198 .02C-.195 -.03 -.18 -.065 -.145 -.065Z');
      dot(c, -0.158, -0.03, 0.012, 0.024, 'rgba(255,255,255,.4)');
      [-0.17, -0.12].forEach(x => dot(c, x, 0.066, 0.009, 0.007, '#000'));
      line(c, '#4a3a48', 0.009, -0.18, 0.112, -0.145, 0.135, -0.108, 0.112);
      // the gum leaf it never lets go
      line(c, '#6a8a4a', 0.01, -0.17, 0.125, -0.23, 0.13, -0.28, 0.1);
      [[-0.27, 0.1, 2.6, 0.17], [-0.24, 0.12, 1.9, 0.15]].forEach(([x, y, a, l]) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        P(c, lg(c, 0, 0, l, 0, '#5a9a5a', '#a8d08a'), `M0 0C${l * 0.3} -.035 ${l * 0.7} -.03 ${l} .02C${l * 0.7} .03 ${l * 0.3} .025 0 0Z`);
        line(c, 'rgba(240,255,220,.7)', 0.004, 0, 0, l * 0.5, -0.004, l * 0.95, 0.017);
        c.restore();
      });
      // clawed fin
      fan(c, 0.09, 0.09, 1.0, 0.0, 0.13, '#7a869c', { n: 5, tip: '#dfe6f0', ta: 1, root: 0.03 });
    };
    // eastern blue groper: a cobalt barrel of a fish, thick lips, peg teeth, blunt small tail, orange squiggles by the eye
    const sygroper = c => fishy(c, {
      x0: -0.5, len: 0.82, grad: ['#123c9a', '#1f62d8', '#2f7cec', '#2460c8'], fin: '#1a4cb8',
      up: [[0, 0.04], [0.05, 0.1], [0.16, 0.17], [0.36, 0.195], [0.6, 0.17], [0.85, 0.098], [1, 0.084]],
      dn: [[0, 0.04], [0.06, 0.1], [0.2, 0.16], [0.42, 0.185], [0.66, 0.155], [0.86, 0.095], [1, 0.084]],
      fins: [[0.27, 0.93, 1, [[0, 0.05], [0.5, 0.06], [0.78, 0.09], [1, 0.05]], { rays: 18, tip: '#4a9aff', edge: '#7ad0ff', ew: 0.008 }], [0.58, 0.9, -1, [[0, 0.05], [0.5, 0.085], [1, 0.05]], { rays: 11, tip: '#4a9aff', edge: '#7ad0ff', ew: 0.008 }]],
      tail: ['trunc', 0.17, { spread: 0.15, tip: '#3a86f4' }], pelvic: [0.35, 0.1, '#1a4cb8'],
      scales: ['rgba(8,28,96,.5)', 0.052, 0.26], gill: 0.25,
      marks: (g, F) => {
        for (let i = 0; i < 40; i++) {
          const t = 0.3 + ((i * 37) % 66) / 100;
          dot(g, F.X(t), F.Y(t, 0.85 - ((i * 29) % 160) / 100), 0.008, 0.007, 'rgba(120,200,255,.55)');
        }
      },
      pec: [0.3, -0.15, 0.45, 0.17, '#2a6ae0'],
      over: (g, F) => {
        const x = F.X(0);
        const ex = F.X(0.17);
        const ey = F.Y(0.17, 0.4);
        for (let i = 0; i < 9; i++) {
          const a = (i * TAU) / 9 + 0.2;
          line(g, '#ff9a3a', 0.0075, ex + Math.cos(a) * 0.034, ey + Math.sin(a) * 0.034, ex + Math.cos(a + 0.3) * 0.052, ey + Math.sin(a + 0.3) * 0.052, ex + Math.cos(a) * 0.072, ey + Math.sin(a) * 0.07);
        }
        look(g, ex, ey, 0.024, '#ffb84a');
        // lips like cushions, four pegs
        P(g, '#3a1226', `M${x + 0.004} .008L${x + 0.1} .03L${x + 0.02} .046Z`);
        [0, 1].forEach(i => {
          P(g, '#fffbe8', `M${x + 0.012 + i * 0.019} .004h.015l-.003 .025h-.008Z`);
          P(g, '#fffbe8', `M${x + 0.016 + i * 0.019} .055h.014l-.003 -.02h-.008Z`);
        });
        L(g, '#5a9cf6', 0.034, `M${x + 0.004} .0C${x + 0.04} -.012 ${x + 0.08} .008 ${x + 0.108} .03`);
        L(g, '#4a8cec', 0.034, `M${x + 0.014} .064C${x + 0.05} .076 ${x + 0.09} .06 ${x + 0.108} .034`);
        line(g, 'rgba(255,255,255,.45)', 0.008, x + 0.008, -0.008, x + 0.04, -0.018, x + 0.075, -0.004);
      },
    });
    // ornate wobbegong: a flat carpet shark, beard of branched tassels, saddles and dotted blotches, both dorsals far back
    const sywobbe = (c, sp) => {
      const S = through([[-0.565, 0.062, 0.012], [-0.53, 0.05, 0.05], [-0.44, 0.025, 0.088], [-0.3, 0.0, 0.115], [-0.14, 0.0, 0.115], [0.04, 0.0, 0.095], [0.22, 0.01, 0.07], [0.42, 0.0, 0.045], [0.6, -0.03, 0.028], [0.76, -0.07, 0.01]], 150);
      const f = (t, s) => {
        const [x, y] = off(at(S, t), 0.8);
        P(c, lg(c, 0, y, 0, y - 0.13 * s, '#94703c', '#5a4222'), `M${x - 0.03 * s} ${y + 0.01}C${x} ${y - 0.07 * s} ${x + 0.03 * s} ${y - 0.125 * s} ${x + 0.08 * s} ${y - 0.125 * s}C${x + 0.12 * s} ${y - 0.1 * s} ${x + 0.08 * s} ${y - 0.03 * s} ${x + 0.13 * s} ${y + 0.012}Z`);
        dot(c, x + 0.055 * s, y - 0.07 * s, 0.02 * s, 0.018 * s, 'rgba(240,214,150,.6)');
      };
      f(0.52, 1);
      f(0.66, 0.9);
      // low tail fin and anal fin
      ridge(c, S, 0.84, 0.99, u => 0.045 * Math.sin(Math.PI * (0.15 + 0.75 * u)), '#7a5a2e', { side: -1, rays: 6, tip: '#a8844a', ray: 0.15 });
      ridge(c, S, 0.72, 0.81, u => 0.05 * Math.sin(Math.PI * (0.2 + 0.7 * u)), '#7a5a2e', { side: -1, rays: 5, tip: '#a8844a', ray: 0.15 });
      paddle(c, 0.02, 0.07, 0.75, 0.16, 0.07, '#7a5a2e', '#b08c50');
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      // dark saddles rimmed with pale dots
      [[0.2, 0.045], [0.34, 0.05], [0.47, 0.042], [0.59, 0.036], [0.7, 0.032], [0.81, 0.028], [0.91, 0.022]].forEach(([t, w]) => {
        // a scalloped saddle, built of overlapping blots
        [[0, 0.75, 1], [-0.5, 0.35, 0.75], [0.5, 0.3, 0.8], [0, -0.1, 0.7]].forEach(([a, k, q]) => {
          const p = at(S, t + a * w);
          dot(c, ...off(p, k), w * 1.15 * q, p.w * 0.52 * q, 'rgba(66,42,18,.6)');
        });
        dot(c, ...off(at(S, t), 0.45), w * 0.5, at(S, t).w * 0.3, 'rgba(176,134,76,.85)');
        for (let i = 0; i < 13; i++) {
          const a = (i * TAU) / 13;
          dot(c, ...off(at(S, t + Math.cos(a) * w * 1.35), 0.3 + Math.sin(a) * 0.72), 0.0075 - (i % 2) * 0.002, 0.0065 - (i % 2) * 0.002, '#f6e4b0');
        }
      });
      for (let i = 0; i < 46; i++) {
        const p = off(at(S, 0.03 + ((i * 37) % 92) / 100), 0.9 - ((i * 53) % 150) / 100);
        const r = 0.009 + (i % 3) * 0.005;
        dot(c, p[0], p[1], r * 1.2, r, i % 2 ? 'rgba(248,230,180,.6)' : 'rgba(60,38,16,.55)');
      }
      c.restore();
      shine(c, S, 0.22, 0.05, 0.8);
      paddle(c, -0.24, 0.085, 0.55, 0.23, 0.11, '#94703c', '#c8a464');
      [[-0.15, 0.15], [-0.1, 0.18], [-0.17, 0.2], [-0.12, 0.13]].forEach(([x, y], i) => dot(c, x, y, 0.013, 0.01, i % 2 ? '#f6e4b0' : 'rgba(60,38,16,.6)'));
      // five short gill slits in front of the fin
      for (let i = 0; i < 5; i++) line(c, 'rgba(40,24,10,.6)', 0.007, -0.27 + i * 0.022, 0.0, -0.262 + i * 0.022, 0.025, -0.275 + i * 0.022, 0.05);
      // wide mouth at the very front, needle teeth
      P(c, '#4a1a1e', 'M-.545 .045C-.5 .035 -.43 .045 -.385 .075C-.43 .1 -.5 .1 -.538 .075Z');
      fangs(c, -0.53, 0.046, -0.42, 0.058, 7, 0.018, 1, 1);
      fangs(c, -0.52, 0.084, -0.43, 0.084, 6, 0.014, -1, 0);
      line(c, '#c8a464', 0.016, -0.54, 0.082, -0.48, 0.108, -0.38, 0.082);
      // the tasselled beard
      const tas = (x, y, a, l) => {
        const X = x + Math.cos(a) * l;
        const Y = y + Math.sin(a) * l;
        [['#5a3e1c', 0.018], ['#d8b470', 0.01]].forEach(([col, w]) => {
          line(c, col, w, x, y, (x + X) / 2 + 0.006, (y + Y) / 2, X, Y);
          [-0.7, 0, 0.7].forEach(d => line(c, col, w * 0.75, X, Y, X + Math.cos(a + d) * l * 0.25, Y + Math.sin(a + d) * l * 0.25, X + Math.cos(a + d * 1.2) * l * 0.55, Y + Math.sin(a + d * 1.2) * l * 0.55));
        });
      };
      [[-0.545, 0.04, 3.3, 0.05], [-0.535, 0.09, 2.6, 0.055], [-0.5, 0.108, 2.1, 0.055], [-0.45, 0.118, 1.8, 0.055], [-0.39, 0.118, 1.55, 0.055], [-0.32, 0.128, 1.4, 0.05], [-0.54, 0.0, 3.8, 0.042]].forEach(q => tas(...q));
      // little eye with a slot pupil, spiracle behind
      dot(c, -0.425, -0.045, 0.034, 0.022, '#5a3e1c');
      dot(c, -0.425, -0.045, 0.02, 0.015, '#e8d080');
      dot(c, -0.425, -0.045, 0.014, 0.0048, '#0c0a10');
      dot(c, -0.43, -0.05, 0.004, 0.004, '#fff');
      dot(c, -0.37, -0.028, 0.017, 0.009, '#2a1a0c');
    };
    // platypus: duck bill, no visible ear, dense brown fur, webbed front paws, hind spur, paddle tail
    const syplaty = (c, sp) => {
      const S = through([[-0.3, 0.0, 0.075], [-0.2, -0.02, 0.095], [-0.05, 0.0, 0.135], [0.12, 0.02, 0.145], [0.26, 0.02, 0.1], [0.36, 0.01, 0.06], [0.42, 0.0, 0.05]], 110);
      const paw = (x, y, a, s, far, spur) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        c.scale(s, s);
        line(c, far ? '#4a3020' : '#6a4a30', 0.06, 0, -0.05, 0.03, 0, 0.05, 0.02);
        fan(c, 0.04, 0.01, -0.75, 0.75, 0.17, far ? '#4a3a34' : '#6a5650', { n: 4, tip: far ? '#6a5650' : '#94807a', notch: 0.06, ta: 1, root: 0.03, ray: 0.3 });
        for (let i = 0; i < 5; i++) {
          const q = -0.75 + i * 0.375;
          poly(c, '#f0e4d0', 0.04 + Math.cos(q - 0.07) * 0.165, 0.01 + Math.sin(q - 0.07) * 0.165, 0.04 + Math.cos(q) * 0.2, 0.01 + Math.sin(q) * 0.2, 0.04 + Math.cos(q + 0.07) * 0.165, 0.01 + Math.sin(q + 0.07) * 0.165);
        }
        if (spur) poly(c, '#fff4dc', 0.02, 0.03, -0.02, 0.085, 0.045, 0.045);
        c.restore();
      };
      paw(-0.03, 0.12, 0.7, 0.68, 1);
      paw(0.29, 0.09, 0.4, 0.58, 1);
      // beaver tail
      P(c, lg(c, 0, -0.09, 0, 0.1, '#5a3a22', '#7a5434', '#4a2e1a'), 'M.36 -.055C.46 -.085 .62 -.1 .7 -.06C.76 -.02 .76 .05 .7 .08C.6 .11 .46 .08 .36 .06Z');
      for (let i = 0; i < 26; i++) {
        const x = 0.42 + ((i * 37) % 29) / 100;
        const y = -0.06 + ((i * 23) % 13) / 100;
        line(c, i % 2 ? 'rgba(40,22,10,.5)' : 'rgba(190,140,90,.45)', 0.007, x, y, x + 0.018, y + 0.002, x + 0.036, y + 0.006);
      }
      flesh(c, S, sp);
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      for (let i = 0; i < 170; i++) {
        const p = at(S, 0.05 + ((i * 37) % 95) / 100);
        const [x, y] = off(p, 0.95 - ((i * 61) % 190) / 100);
        line(c, i % 3 ? 'rgba(50,28,12,.35)' : 'rgba(226,180,120,.4)', 0.007, x, y, x + 0.016, y + 0.001, x + 0.032, y + 0.007);
      }
      c.restore();
      for (let i = 0; i < 40; i++) {
        const p = at(S, 0.12 + i * 0.021);
        [1, -1].forEach(d => {
          const [x, y] = off(p, d * 0.94);
          line(c, d > 0 ? sp.top : '#c89a68', 0.01, x, y, x + 0.014, y - d * 0.008, x + 0.03, y - d * 0.012);
        });
      }
      shine(c, S, 0.3, 0.1, 0.85);
      // bill with its shield over the brow
      P(c, lg(c, 0, 0.02, 0, 0.09, '#6a6e80', '#4a4c5c'), 'M-.3 .045C-.42 .05 -.54 .06 -.6 .075C-.62 .09 -.58 .1 -.5 .098C-.42 .096 -.34 .09 -.28 .08Z');
      P(c, lg(c, 0, -0.06, 0, 0.06, '#8a90a4', '#6a6e82', '#525668'), 'M-.27 -.085C-.31 -.05 -.35 -.02 -.44 -.0C-.54 .015 -.63 .025 -.645 .05C-.65 .072 -.62 .08 -.56 .076C-.46 .07 -.36 .066 -.27 .062C-.24 .02 -.25 -.05 -.27 -.085Z');
      line(c, 'rgba(255,255,255,.4)', 0.012, -0.32, -0.03, -0.42, 0.012, -0.56, 0.03);
      line(c, '#2c2e3a', 0.007, -0.63, 0.068, -0.48, 0.075, -0.3, 0.064);
      [[-0.585, 0.034], [-0.565, 0.03]].forEach(([x, y]) => dot(c, x, y, 0.007, 0.0045, '#22242e'));
      for (let i = 0; i < 16; i++) dot(c, -0.55 + ((i * 7) % 23) / 100, 0.045 + ((i * 5) % 3) / 100 - 0.01 * (i % 2), 0.0035, 0.003, 'rgba(30,32,44,.5)');
      // small eye with the pale patch, ear groove
      dot(c, -0.232, -0.05, 0.024, 0.017, '#ecc890');
      look(c, -0.215, -0.045, 0.017, '#4a2a14');
      line(c, 'rgba(40,22,10,.6)', 0.01, -0.175, -0.04, -0.155, -0.032, -0.135, -0.034);
      paw(-0.12, 0.12, 0.8, 0.82, 0);
      paw(0.21, 0.13, 0.45, 0.68, 0, 1);
    };

    // ---- the Opera Sail Fish: pearl skin under a back of white roof shells, lamplight in every mouth
    const syopera = (c, sp) => {
      const sail = (x, y, w, h0, d, rot = 0) => {
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.scale(d * w, -h0);
        P(c, lg(c, 0, 0, 0, 0.95, '#ffcf6a', '#ff9a4a', '#8a4a5a'), 'M-.1 -.1L.54 -.1C.52 .3 .55 .62 .66 1C.3 .74 .06 .4 -.1 -.1Z');
        L(c, 'rgba(90,30,40,.5)', 0.014, 'M.16 0L.24 .46M.27 0L.34 .57M.38 0L.45 .7M.48 0L.555 .82');
        const b = new Path2D('M-.56 -.1C-.46 .42 -.06 .84 .7 1.02C.36 .74 .2 .42 .14 -.1Z');
        c.fillStyle = lg(c, -0.5, 0, 0.5, 0.8, '#9fb2e0', '#ffffff', '#fffaf0');
        c.fill(b);
        c.save();
        c.clip(b);
        c.strokeStyle = 'rgba(120,140,196,.5)';
        c.lineWidth = 0.014;
        c.beginPath();
        for (let q = 1; q < 8; q++) {
          const u = q / 8;
          c.moveTo(-0.56 + 0.7 * u, -0.05);
          c.quadraticCurveTo(-0.4 + 0.62 * u, 0.62 - 0.12 * u, 0.7, 1.02);
        }
        c.stroke();
        // rows of tiles
        for (let q = 1; q < 6; q++) {
          c.beginPath();
          c.arc(0.75, 1.05, 0.2 + q * 0.17, 1.6, 3.4);
          c.stroke();
        }
        c.restore();
        L(c, '#ffffff', 0.026, 'M.7 1.02C.36 .74 .2 .42 .14 -.1');
        c.restore();
      };
      const S = through([[-0.5, 0.075, 0.006], [-0.44, 0.07, 0.052], [-0.3, 0.075, 0.1], [-0.1, 0.09, 0.12], [0.14, 0.085, 0.092], [0.34, 0.05, 0.045], [0.46, 0.03, 0.03]], 110);
      if (!flat()) lamp(c, -0.02, -0.1, 0.42, '#ffd27a');
      // shell tail
      [[-0.95, 0.27], [0.62, 0.24]].forEach(([a, l]) => {
        c.save();
        c.translate(0.45, 0.03);
        c.rotate(a + Math.PI / 2);
        sail(0.0, 0.02, 0.13, l, a < 0 ? 1 : -1);
        c.restore();
      });
      sail(-0.3, 0.0, 0.13, 0.15, -1, -0.12);
      sail(-0.16, -0.01, 0.26, 0.37, 1, 0.06);
      sail(0.0, -0.01, 0.22, 0.29, 1, 0.12);
      sail(0.13, 0.01, 0.18, 0.21, 1, 0.18);
      sail(0.25, 0.035, 0.12, 0.13, 1, 0.24);
      flesh(c, S, sp);
      scales(c, S, '#8a9ad0', { t0: 0.24, t1: 0.95, rows: 6, a: 0.4, lit: 0.8, fill: '#ffd8e8' });
      // a row of lit windows along the flank: the podium
      strip(c, S, -0.3, 0.04, 0.24, 0.93);
      c.fillStyle = 'rgba(196,150,130,.85)';
      c.fill();
      for (let i = 0; i < 17; i++) {
        strip(c, S, -0.21, -0.06, 0.26 + i * 0.039, 0.28 + i * 0.039);
        c.fillStyle = '#ffe08a';
        c.fill();
      }
      shine(c, S, 0.7, 0.08, 0.85);
      const g1 = at(S, 0.2);
      line(c, 'rgba(90,100,160,.6)', 0.009, ...off(g1, 0.75), g1.x + 0.045, g1.y, ...off(g1, -0.8));
      line(c, '#7a5a8a', 0.009, -0.492, 0.085, -0.46, 0.108, -0.415, 0.098);
      eye(c, -0.385, 0.05, 0.026, '#7ac8ff');
      line(c, '#5a5a9a', 0.008, -0.42, 0.02, -0.385, 0.0, -0.345, 0.022);
      const pf = off(at(S, 0.33), -0.5);
      veil(c, pf[0], pf[1], 0.75, 0.24, 0.05, '#dfe6ff', { tip: '#ffd8f0', a: 0.95, end: 0.3, lines: 3 });
      veil(c, 0.08, 0.16, 0.6, 0.2, 0.035, '#dfe6ff', { tip: '#ffd8f0', a: 0.9, end: 0.3, ph: 1.4 });
      // notes
      if (!flat()) [[-0.6, -0.12, 0.8, '#ffd27a'], [-0.5, -0.27, 1, '#ff9ad0'], [0.62, -0.26, 0.8, '#9ab0ff']].forEach(([x, y, s, col]) => {
        dot(c, x, y, 0.02 * s, 0.015 * s, col);
        line(c, col, 0.009 * s, x + 0.018 * s, y, x + 0.018 * s, y - 0.04 * s, x + 0.018 * s, y - 0.08 * s);
        line(c, col, 0.012 * s, x + 0.018 * s, y - 0.08 * s, x + 0.045 * s, y - 0.065 * s, x + 0.05 * s, y - 0.035 * s);
      });
    };

    // ---- the Bunyip, as the old colonial-era accounts tell it: dark shaggy coat, dog-like head, walrus tusks,
    // seal flippers with claws and a horse's tail, risen from a billabong
    const sybunyip = (c, sp) => {
      c.scale(0.94, 0.94);
      c.translate(-0.012, 0.022);
      const S = through([[-0.26, -0.15, 0.11], [-0.16, -0.06, 0.155], [0.0, 0.04, 0.185], [0.18, 0.09, 0.165], [0.34, 0.1, 0.11], [0.46, 0.05, 0.062], [0.52, -0.03, 0.036]], 130);
      const hair = (x, y, a, l, w, col) => {
        const X = x + Math.cos(a) * l;
        const Y = y + Math.sin(a) * l;
        P(c, col, `M${x - Math.sin(a) * w} ${y + Math.cos(a) * w}Q${(x + X) / 2 - Math.sin(a) * w * 1.6} ${(y + Y) / 2 + Math.cos(a) * w * 1.6} ${X} ${Y}Q${(x + X) / 2 + Math.sin(a) * w * 0.4} ${(y + Y) / 2 - Math.cos(a) * w * 0.4} ${x + Math.sin(a) * w} ${y - Math.cos(a) * w}Z`);
      };
      // horse tail
      const e = S[S.length - 1];
      [[-0.95, 0.34, 0.2], [-0.65, 0.35, 1.2], [-0.35, 0.31, 2.1], [-0.05, 0.27, 3], [0.3, 0.24, 4]].forEach(([a, l, ph], i) => veil(c, e.x - 0.03, e.y + 0.01, a, l * 0.88, 0.036, i % 2 ? '#1e3a34' : '#0f241f', { ph, a: 0.98, tip: '#4a7a5e', end: 0.5, amp: 0.2, lines: 3 }));
      const flipper = (x, y, a, l, w, col, tip) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        P(c, lg(c, 0, 0, l, 0, col, tip), `M0 ${-w * 0.7}C${l * 0.35} ${-w * 1.2} ${l * 0.75} ${-w * 0.95} ${l} ${-w * 0.45}C${l * 1.04} 0 ${l * 1.0} ${w * 0.5} ${l * 0.9} ${w * 0.75}C${l * 0.6} ${w * 0.9} ${l * 0.25} ${w * 0.95} 0 ${w * 0.7}Z`);
        for (let i = 0; i < 5; i++) {
          const Y0 = -w * 0.5 + i * w * 0.3;
          line(c, 'rgba(6,20,18,.5)', 0.008, l * 0.35, Y0 * 0.7, l * 0.65, Y0 * 1.05, l * 0.93, Y0);
          P(c, '#f4ecd0', `M${l * 0.93} ${Y0 - 0.011}Q${l * 1.1} ${Y0 - 0.012} ${l * 1.18} ${Y0 + 0.02}Q${l * 1.05} ${Y0 + 0.008} ${l * 0.93} ${Y0 + 0.011}Z`);
        }
        line(c, 'rgba(170,220,190,.3)', 0.012, l * 0.1, -w * 0.62, l * 0.45, -w * 0.9, l * 0.85, -w * 0.62);
        c.restore();
      };
      flipper(-0.08, 0.13, 1.0, 0.23, 0.062, '#0c1f1c', '#23443c');
      flipper(0.3, 0.16, 0.5, 0.22, 0.055, '#0c1f1c', '#23443c');
      // shaggy edge, body, then layers of coat
      const cols = ['#0e211d', '#1c3a32', '#2f5a49', '#4f8064'];
      for (let i = 0; i < 66; i++) {
        const p = at(S, 0.03 + (i * 0.93) / 66);
        const a = Math.atan2(p.ty, p.tx);
        hair(...off(p, 0.9), a - 0.55 - (i % 3) * 0.12, 0.075 + (i % 4) * 0.012, 0.013, cols[i % 2]);
        hair(...off(p, -0.88), a + 0.6 + (i % 3) * 0.14, 0.08 + (i % 5) * 0.013, 0.013, cols[i % 2]);
      }
      flesh(c, S, sp);
      for (let r = 0; r < 7; r++) for (let i = 0; i < 30; i++) {
        const t = 0.94 - i * 0.031 - (r % 2) * 0.014;
        const p = at(S, t);
        const k = 0.86 - r * 0.27;
        hair(...off(p, k), Math.atan2(p.ty, p.tx) + 0.12 - k * 0.3 + ((i * 7 + r) % 5) * 0.09, 0.066 + ((i + r * 3) % 4) * 0.011, 0.0085, rgba(cols[Math.min(3, 1 + ((i + r) % 3) + (k > 0.4 && i % 2 ? 1 : 0))], 0.82));
      }
      // waterweed over the back, a lily riding on it
      [[0.35, 0.8, 0.2], [0.42, 0.95, 0.15], [0.66, 0.9, 0.16]].forEach(([t, k, l], i) => {
        const p = off(at(S, t), k);
        line(c, '#4a9a3a', 0.018, p[0], p[1], p[0] + 0.05, p[1] + l * 0.5, p[0] + 0.02 + i * 0.01, p[1] + l);
        line(c, '#a8dc6a', 0.007, p[0], p[1], p[0] + 0.05, p[1] + l * 0.5, p[0] + 0.02 + i * 0.01, p[1] + l);
      });
      const lily = off(at(S, 0.52), 1);
      dot(c, lily[0], lily[1] + 0.012, 0.075, 0.022, '#4a9a4a');
      dot(c, lily[0] - 0.015, lily[1] + 0.006, 0.05, 0.012, '#7ac86a');
      [-0.9, 0.9, -0.45, 0.45, 0].forEach(a => {
        c.save();
        c.translate(lily[0] + 0.01, lily[1]);
        c.rotate(a);
        dot(c, 0, -0.034, 0.013, 0.032, Math.abs(a) > 0.6 ? '#e88ac8' : '#ffc4e6');
        c.restore();
      });
      flipper(-0.17, 0.11, 1.15, 0.24, 0.072, '#1c3a32', '#4a7a64');
      flipper(0.2, 0.19, 0.42, 0.23, 0.06, '#1c3a32', '#4a7a64');
      // ---- the head: a great dog's skull, muzzle, drooping ears, tusks
      c.save();
      c.translate(-0.3, -0.17);
      c.scale(0.42, 0.42);
      // far ear, mane
      P(c, '#0e211d', 'M.0 -.42C.1 -.62 .28 -.66 .36 -.56C.36 -.42 .22 -.3 .1 -.28Z');
      for (let i = 0; i < 22; i++) hair(0.16 + 0.12 * Math.sin(i * 1.7), -0.36 + i * 0.045, 0.1 + i * 0.05, 0.36 + (i % 4) * 0.06, 0.05, cols[i % 3]);
      // mouth
      P(c, '#4a0e1e', 'M.12 .1L-.78 .02L-.7 .42L.02 .42Z');
      P(c, '#e0607a', 'M-.05 .24C-.25 .18 -.5 .2 -.66 .3C-.5 .4 -.2 .4 -.02 .36Z');
      // lower jaw with chin beard
      for (let i = 0; i < 9; i++) hair(-0.6 + i * 0.085, 0.48, 1.7 - i * 0.07, 0.17 + (i % 3) * 0.05, 0.03, cols[(i + 1) % 3]);
      P(c, lg(c, 0, 0.2, 0, 0.6, '#3a6a56', '#1c3a32'), 'M.26 .12C.05 .28 -.3 .36 -.66 .35C-.78 .36 -.8 .47 -.7 .52C-.4 .6 .0 .58 .28 .4Z');
      fangs(c, -0.7, 0.37, -0.12, 0.32, 8, 0.1, -1, 0);
      // skull and muzzle
      P(c, lg(c, 0, -0.55, 0, 0.2, '#2f5a49', '#1f4238', '#15302a'), 'M.3 .3C.2 .16 .02 .12 -.2 .12C-.45 .13 -.66 .12 -.82 .06C-.95 .0 -.96 -.16 -.86 -.22C-.74 -.27 -.6 -.25 -.48 -.28C-.42 -.4 -.3 -.52 -.1 -.54C.16 -.56 .36 -.4 .4 -.16Z');
      P(c, lg(c, 0, -0.24, 0, 0.12, '#5f907a', '#3a6a56'), 'M-.44 -.2C-.6 -.22 -.78 -.22 -.86 -.18C-.94 -.12 -.92 .0 -.8 .05C-.62 .11 -.4 .12 -.24 .08C-.2 -.02 -.28 -.16 -.44 -.2Z');
      for (let i = 0; i < 24; i++) hair(-0.36 + ((i * 37) % 60) / 100, -0.46 + ((i * 23) % 48) / 100, 0.35 + (i % 4) * 0.12, 0.16, 0.018, rgba(cols[1 + (i % 3)], 0.75));
      fangs(c, -0.76, 0.06, -0.1, 0.12, 8, 0.12, 1, 6);
      // tusks
      [[-0.67, 0.05, 0.92], [-0.48, 0.09, 1]].forEach(([x, y, s], i) => {
        P(c, lg(c, x, y, x, y + 0.62 * s, '#e0c890', '#fffbe8'), `M${x - 0.055} ${y}C${x - 0.09} ${y + 0.25 * s} ${x - 0.05} ${y + 0.46 * s} ${x + 0.07} ${y + 0.62 * s}C${x + 0.05} ${y + 0.4 * s} ${x + 0.05} ${y + 0.2 * s} ${x + 0.06} ${y}Z`);
        line(c, 'rgba(140,100,50,.4)', 0.014, x - 0.01, y + 0.08, x - 0.04, y + 0.26 * s, x + 0.01, y + 0.42 * s);
        if (i) dot(c, x, y - 0.005, 0.085, 0.035, '#4a7a64');
      });
      // wet nose, whiskers
      P(c, '#0a1214', 'M-.96 -.16C-.94 -.24 -.8 -.26 -.76 -.2C-.76 -.1 -.84 -.06 -.9 -.07C-.95 -.09 -.97 -.12 -.96 -.16Z');
      dot(c, -0.87, -0.2, 0.04, 0.018, 'rgba(255,255,255,.6)');
      [[-0.7, -0.03], [-0.6, -0.01], [-0.66, 0.03]].forEach(([x, y], i) => {
        dot(c, x, y, 0.013, 0.013, '#0e211d');
        line(c, 'rgba(230,250,240,.7)', 0.012, x, y, x - 0.08, y + 0.02 + i * 0.03, x - 0.2 + i * 0.06, y + 0.12 + i * 0.05);
      });
      // glowing eye under a heavy brow
      lamp(c, -0.32, -0.29, 0.42, sp.eye);
      dot(c, -0.32, -0.29, 0.1, 0.082, '#06100e');
      dot(c, -0.32, -0.29, 0.08, 0.066, sp.eye);
      dot(c, -0.33, -0.285, 0.032, 0.044, '#160a08');
      dot(c, -0.355, -0.318, 0.018, 0.016, '#fff');
      P(c, '#122a24', 'M-.52 -.31C-.44 -.42 -.28 -.46 -.14 -.38C-.2 -.35 -.34 -.36 -.52 -.31Z');
      for (let i = 0; i < 6; i++) hair(-0.46 + i * 0.06, -0.38 - i * 0.008, -0.9 + i * 0.12, 0.1, 0.018, '#2f5a49');
      // near ear hangs down
      P(c, lg(c, 0.05, -0.5, 0.25, 0.1, '#2f5a49', '#0e211d'), 'M-.02 -.46C.1 -.56 .28 -.5 .32 -.32C.36 -.12 .3 .06 .2 .12C.1 .04 .06 -.14 .02 -.26Z');
      for (let i = 0; i < 7; i++) hair(0.08 + i * 0.03, -0.3 + i * 0.055, 1.15 + (i % 3) * 0.15, 0.2, 0.024, cols[1 + (i % 3)]);
      c.restore();
      // billabong water dripping from the chin
      [[-0.56, 0.2, 0.013], [-0.4, 0.17, 0.011]].forEach(([x, y, r]) => (dot(c, x, y, r * 0.8, r * 1.25, '#8adfe8'), dot(c, x - r * 0.25, y - r * 0.3, r * 0.25, r * 0.35, '#fff')));
    };

    return { nymummi, nyscup, nywperch, nyflounder, nyshad, nyrobin, nybluefish, nyhorse, nycrab, nytoad, nybass, nysturgeon, nyhotdog, nybagel, nypretzel, nypizza, nypigeon, nytaxi, nyliberty, nysubway, nygator, sybream, sywhiting, syleather, syyakka, symullet, syluderick, syclown, syflathead, sywife, sysnapper, sylam, sydragon, syport, syocto, sykoala, sygroper, sywobbe, syplaty, syopera, sybunyip };
  };

  // ================================================================ species
  // the first four colours of sp also tint splashes and cards, so they follow the real animal
  const sp = (art, top, body, belly, fin, more = {}) => ({ art, top, body, belly, fin, ...more });
  const FISH = [
    { id: 'nymummi', m: 'newyork', r: 1, n: ['Mummichog', 'Cá Killi Đầm Lầy'], w: [0.01, 0.05], sp: sp('nymummi', '#4a5a34', '#7f8c4c', '#f2dc6a', '#a8a04a') },
    { id: 'nyscup', m: 'newyork', r: 1, n: ['Scup', 'Cá Tráp Bạc New York'], w: [0.2, 1.8], sp: sp('nyscup', '#7d86a4', '#cdd6e6', '#ffffff', '#9aa2ba') },
    { id: 'nywperch', m: 'newyork', r: 1, n: ['White Perch', 'Cá Vược Trắng'], w: [0.1, 1.2], sp: sp('nywperch', '#56694c', '#b9c6a8', '#fbfdf4', '#7f8a7c') },
    { id: 'nyflounder', m: 'newyork', r: 1, n: ['Winter Flounder', 'Cá Bơn Mùa Đông'], w: [0.3, 2.5], sp: sp('nyflounder', '#6a5236', '#86683f', '#e8dcc0', '#8a6a40') },
    { id: 'nyshad', m: 'newyork', r: 1, n: ['American Shad', 'Cá Cháy Mỹ'], w: [0.8, 3.5], sp: sp('nyshad', '#2a5a78', '#e6eef4', '#ffffff', '#a9bcc6') },
    { id: 'nyrobin', m: 'newyork', r: 1, n: ['Northern Sea Robin', 'Cá Chào Mào Biển'], w: [0.2, 1.2], sp: sp('nyrobin', '#8a3f24', '#c4683c', '#fbead6', '#b86a40') },
    { id: 'nybluefish', m: 'newyork', r: 2, n: ['Bluefish', 'Cá Xanh Răng Sắc'], w: [1, 9], sp: sp('nybluefish', '#1f5a72', '#7fb2bc', '#ffffff', '#4a7f8c') },
    { id: 'nyhorse', m: 'newyork', r: 2, n: ['Lined Seahorse', 'Cá Ngựa Vằn'], w: [0.01, 0.03], sp: sp('nyhorse', '#8a4a1e', '#d8863a', '#ffd89a', '#e8a04a') },
    { id: 'nycrab', m: 'newyork', r: 2, n: ['Atlantic Horseshoe Crab', 'Sam Đại Tây Dương'], w: [1, 4.5], sp: sp('nycrab', '#5a3e1c', '#8e6a34', '#c09a58', '#7a5a2a') },
    { id: 'nyhotdog', m: 'newyork', r: 2, n: ['Hot Dog Fish', 'Cá Bánh Mì Xúc Xích'], w: [0.3, 2], sp: sp('nyhotdog', '#c47a30', '#e8a850', '#ffd58a', '#e8543a') },
    { id: 'nybagel', m: 'newyork', r: 2, n: ['Bagel Fish', 'Cá Bánh Bagel'], w: [0.3, 2], sp: sp('nybagel', '#a86222', '#d08636', '#fffdf6', '#ff8a6a') },
    { id: 'nytoad', m: 'newyork', r: 3, n: ['Oyster Toadfish', 'Cá Cóc Hàu'], w: [0.5, 2.3], c: { ph: ['night', 'dusk', 'dawn'], or: { wx: ['rain', 'fog', 'storm'] } }, sp: sp('nytoad', '#4e4024', '#86703c', '#dcc890', '#7a6434') },
    { id: 'nypretzel', m: 'newyork', r: 3, n: ['Pretzel Fish', 'Cá Bánh Quy Xoắn'], w: [0.5, 4], sp: sp('nypretzel', '#a85a1e', '#c87a2e', '#ffd28a', '#c8762e') },
    { id: 'nypizza', m: 'newyork', r: 3, n: ['Pizza Slice Fish', 'Cá Miếng Pizza'], w: [0.5, 4], sp: sp('nypizza', '#d8402a', '#ffc23a', '#ffe27a', '#e8543a') },
    { id: 'nypigeon', m: 'newyork', r: 3, n: ['Pigeon Fish', 'Cá Bồ Câu'], w: [0.3, 1.5], c: { ph: ['day', 'dawn', 'dusk'], or: { wx: ['clear', 'wind'] } }, sp: sp('nypigeon', '#6f7f9e', '#8fa0ba', '#a9b8ce', '#8b9ab4') },
    { id: 'nybass', m: 'newyork', r: 4, n: ['Trophy Striped Bass', 'Cá Vược Sọc Khổng Lồ'], w: [12, 36], c: { ph: ['dawn', 'dusk', 'night'], or: { wx: ['rain', 'storm', 'wind'] } }, sp: sp('nybass', '#3e5238', '#dfe6da', '#ffffff', '#6d7c70', { aura: '#cfe8d8', sz: 1.2 }) },
    { id: 'nysturgeon', m: 'newyork', r: 4, n: ['Atlantic Sturgeon', 'Cá Tầm Đại Tây Dương'], w: [60, 250], c: { wx: ['fog', 'rain', 'snow'], or: { ph: ['night', 'dawn'] } }, sp: sp('nysturgeon', '#3e4636', '#87896c', '#f6f0dc', '#5f6350', { aura: '#e8dfb8', sz: 1.3 }) },
    { id: 'nytaxi', m: 'newyork', r: 4, n: ['Yellow Taxi Fish', 'Cá Taxi Vàng'], w: [8, 40], sp: sp('nytaxi', '#f09a10', '#ffc61e', '#ffe25a', '#ff9a1a', { aura: '#ffd84a', sz: 1.1 }) },
    { id: 'nyliberty', m: 'newyork', r: 5, n: ['Liberty Fish', 'Cá Nữ Thần Tự Do'], w: [30, 90], c: { ph: ['dawn', 'day'], or: { wx: ['firework', 'clear'] } }, pool: 20, sp: sp('nyliberty', '#3f8a80', '#7cc4ae', '#d8f8e4', '#6ab8a4', { kind: 'koi', veil: 0.95, tip: '#e4fff0', scales: '#3f8a80', gild: '#c8784a', eye: '#ffe9a0', fx: 'sparkle', sz: 1.4, aura: '#a8f0d8' }) },
    { id: 'nysubway', m: 'newyork', r: 5, n: ['Midnight Express Eel', 'Cá Chình Tàu Đêm'], w: [80, 240], c: { ph: ['night'], or: { wx: ['rain', 'storm', 'snow'] } }, pool: 20, sp: sp('nysubway', '#6a7898', '#b4c0da', '#eef2ff', '#3a6ae0', { tip: '#7ae0ff', band: '#ff5a3a', eye: '#fff2a0', sz: 1.5, aura: '#7ab8ff' }) },
    { id: 'nygator', m: 'newyork', r: 6, n: ['King of the Sewers', 'Vua Cá Sấu Cống Ngầm'], w: [900, 3500], sk: 'bite', sp: sp('nygator', '#d8c2c4', '#f0e0d6', '#fff6e8', '#c8a8a8', { eye: '#ff4a6a', sz: 2.6, aura: '#8af06a' }) },

    { id: 'sybream', m: 'sydney', r: 1, n: ['Yellowfin Bream', 'Cá Tráp Vây Vàng Úc'], w: [0.3, 2.5], sp: sp('sybream', '#76806c', '#d5dbd2', '#ffffff', '#f4c430') },
    { id: 'sywhiting', m: 'sydney', r: 1, n: ['Sand Whiting', 'Cá Đục Cát'], w: [0.1, 0.9], sp: sp('sywhiting', '#b09a62', '#ead9a4', '#ffffff', '#f8cc3a') },
    { id: 'syleather', m: 'sydney', r: 1, n: ['Six-spined Leatherjacket', 'Cá Bò Da Sọc Xanh'], w: [0.2, 1.8], sp: sp('syleather', '#7a5a2c', '#c8963e', '#ecd08a', '#f0b43a') },
    { id: 'syyakka', m: 'sydney', r: 1, n: ['Yellowtail Scad', 'Cá Nục Đuôi Vàng'], w: [0.1, 0.6], sp: sp('syyakka', '#3f7a56', '#8fc08a', '#ffffff', '#ffd22e') },
    { id: 'symullet', m: 'sydney', r: 1, n: ['Sand Mullet', 'Cá Đối Cát'], w: [0.2, 1], sp: sp('symullet', '#5a6a70', '#a2b2b4', '#ffffff', '#94a2a4') },
    { id: 'syluderick', m: 'sydney', r: 1, n: ['Luderick', 'Cá Luderick Sọc Đen'], w: [0.4, 3], sp: sp('syluderick', '#4a4438', '#8a8068', '#e0d8c0', '#5a5242') },
    { id: 'syclown', m: 'sydney', r: 2, n: ['Reef Clownfish', 'Cá Hề Rạn San Hô'], w: [0.02, 0.15], sp: sp('syclown', '#f06a10', '#ff8a1e', '#ffb04a', '#ff8a1e') },
    { id: 'syflathead', m: 'sydney', r: 2, n: ['Dusky Flathead', 'Cá Chai Đầu Dẹt'], w: [0.5, 8], sp: sp('syflathead', '#6a5230', '#a8875a', '#f8f0dc', '#b8965e') },
    { id: 'sywife', m: 'sydney', r: 2, n: ['Old Wife', 'Cá Bà Lão'], w: [0.1, 0.6], sp: sp('sywife', '#4a3024', '#ece8da', '#ffffff', '#4a3428') },
    { id: 'sysnapper', m: 'sydney', r: 2, n: ['Australasian Snapper', 'Cá Tráp Đỏ Úc'], w: [0.8, 10], sp: sp('sysnapper', '#c03a4a', '#f07a7c', '#ffffff', '#e0606c') },
    { id: 'sylam', m: 'sydney', r: 2, n: ['Lamington Fish', 'Cá Bánh Lamington'], w: [0.3, 2], sp: sp('sylam', '#42220f', '#7a4a2e', '#ffe6a0', '#e8506a') },
    { id: 'sydragon', m: 'sydney', r: 3, n: ['Weedy Seadragon', 'Hải Long Cỏ'], w: [0.05, 0.3], c: { wx: ['clear', 'rainbow', 'wind', 'fog'], or: { ph: ['day', 'dawn'] } }, sp: sp('sydragon', '#a83a24', '#e8703a', '#ffd070', '#a83a5a') },
    { id: 'syport', m: 'sydney', r: 3, n: ['Port Jackson Shark', 'Cá Mập Port Jackson'], w: [5, 20], c: { ph: ['night', 'dusk', 'dawn'], or: { wx: ['rain', 'storm'] } }, sp: sp('syport', '#7a6650', '#b8a084', '#f6ecd8', '#9a8468') },
    { id: 'syocto', m: 'sydney', r: 3, n: ['Blue-ringed Octopus', 'Bạch Tuộc Đốm Xanh'], w: [0.03, 0.1], sp: sp('syocto', '#c87a22', '#f4bc4a', '#fff0c0', '#2ab4ff') },
    { id: 'sykoala', m: 'sydney', r: 3, n: ['Koala Fish', 'Cá Koala'], w: [2, 9], c: { ph: ['day', 'dawn', 'dusk'], or: { wx: ['clear', 'firework'] } }, sp: sp('sykoala', '#69748c', '#98a4b8', '#ffffff', '#8a94a8') },
    { id: 'sygroper', m: 'sydney', r: 4, n: ['Eastern Blue Groper', 'Cá Bàng Chài Xanh Úc'], w: [10, 40], sp: sp('sygroper', '#123c9a', '#1f62d8', '#2f7cec', '#1a4cb8', { aura: '#6ab0ff', sz: 1.15 }) },
    { id: 'sywobbe', m: 'sydney', r: 4, n: ['Ornate Wobbegong', 'Cá Mập Thảm Hoa Văn'], w: [15, 60], c: { ph: ['night', 'dusk'], or: { wx: ['rain', 'storm', 'fog'] } }, sp: sp('sywobbe', '#7a5a2e', '#b08a50', '#f0deb0', '#94703c', { aura: '#f0d890', sz: 1.2 }) },
    { id: 'syplaty', m: 'sydney', r: 4, n: ['Platypus', 'Thú Mỏ Vịt'], w: [0.8, 2.5], c: { ph: ['dawn', 'dusk', 'night'], or: { wx: ['rain', 'fog', 'rainbow'] } }, sp: sp('syplaty', '#4a2e1a', '#8a5c36', '#e0b884', '#6a5650', { aura: '#ffd8a0' }) },
    { id: 'syopera', m: 'sydney', r: 5, n: ['Opera Sail Fish', 'Cá Cánh Buồm Opera'], w: [25, 90], c: { ph: ['dusk', 'night'], or: { wx: ['firework'] } }, pool: 20, sp: sp('syopera', '#9fb0e4', '#eef2ff', '#ffffff', '#dfe6ff', { tip: '#ffd8f0', fx: 'sparkle', sz: 1.4, aura: '#ffd8a0' }) },
    { id: 'sywhale', m: 'sydney', r: 5, n: ['White Humpback', 'Cá Voi Lưng Gù Trắng'], w: [15000, 35000], c: { ph: ['day', 'dawn'], or: { wx: ['wind', 'rainbow'] } }, pool: 22, sp: sp('humpback', '#b8cce0', '#eaf2fa', '#ffffff', '#c8d8e8', { barn: '#d8ccb0', scar: '#9ab0c8', eye: '#5a9ad8', sz: 2, aura: '#d8f0ff', fx: 'bubbles' }) },
    { id: 'sybunyip', m: 'sydney', r: 6, n: ['The Bunyip', 'Quái Thú Bunyip'], w: [1500, 5000], sk: 'roar', sp: sp('sybunyip', '#122a24', '#264a3e', '#5a8a6e', '#1c3a32', { eye: '#ffb42a', sz: 2.6, aura: '#7ae0b0' }) },
  ];
  const TEXT = {
    en: {
      'perk.nyliberty': 'Lights her torch at dawn and by day, or in fair weather and fireworks',
      'perk.nysubway': 'Rattles in under New York at night, or in rain, storms and snow',
      'perk.syopera': 'Sings in Sydney at dusk and at night, or under fireworks',
      'perk.sywhale': 'Breaches off Sydney at dawn and by day, or in wind and rainbows',
    },
    vi: {
      'perk.nyliberty': 'Thắp đuốc lúc bình minh và ban ngày, hoặc khi trời đẹp và có pháo hoa',
      'perk.nysubway': 'Lao qua cảng New York về đêm, hoặc khi mưa, bão và tuyết rơi',
      'perk.syopera': 'Cất tiếng hát ở Sydney lúc hoàng hôn và ban đêm, hoặc khi có pháo hoa',
      'perk.sywhale': 'Tung mình ngoài cảng Sydney lúc bình minh và ban ngày, hoặc khi gió lộng và có cầu vồng',
    },
  };
  const SWIM = { nyhorse: ['bob', 0.03], nycrab: ['bob', 0.02], nyhotdog: ['bob', 0.03], nybagel: ['bob', 0.03], nypretzel: ['bob', 0.03], nypigeon: ['bob', 0.03], nytaxi: ['bob', 0.02], sylam: ['bob', 0.03], sykoala: ['bob', 0.03], syocto: ['arms', 0.05, 0.5], nygator: ['body', 0.032, 0.45, 0.9], sybunyip: ['body', 0.034, 0.45, 0.9], syopera: ['body', 0.03, 0.45, 0.8] };

  W.add({ maps: { newyork, sydney }, fish: FISH, text: TEXT, art: ART, swim: SWIM });
})(typeof window !== 'undefined' ? window : globalThis);

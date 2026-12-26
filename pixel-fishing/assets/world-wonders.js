// Pixel Fishing map pack (see worlds.js): the Taj Mahal on the Yamuna, and a glacier lagoon in Iceland
(function (root) {
  const W = root.PFWorlds || require('./worlds.js');
  const TAU = Math.PI * 2;

  // ================================================================ scenery helpers
  const path = (c, fill, ...p) => {
    c.fillStyle = fill;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  };
  const side = (c, x0, x1, stops) => {
    const g = c.createLinearGradient(x0, 0, x1, 0);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  };

  // ---------------------------------------------------------------- the Taj Mahal
  const MARBLE = {
    night: ['#dfe8ff', '#a9b8e0', '#6a7ab0', '#46548a'],
    dawn: ['#fff2ea', '#fbd3cc', '#cf9db0', '#a0748f'],
    day: ['#ffffff', '#f1f3f8', '#c6d0e2', '#93a3c0'],
    dusk: ['#ffe9d2', '#f6b9a4', '#b87890', '#7f5078'],
  };
  const BRICK = {
    night: ['#6a4660', '#46304a', '#2c2036'],
    dawn: ['#dc8a72', '#b0615c', '#7c4452'],
    day: ['#de8a62', '#b85e46', '#8a4236'],
    dusk: ['#c0685a', '#8c4650', '#5a2f44'],
  };
  const TREE = {
    night: ['#2c5a4c', '#16342f'],
    dawn: ['#7f9a6a', '#4c6a50'],
    day: ['#6cba5c', '#2f7d46'],
    dusk: ['#6a7048', '#363f38'],
  };
  // a pointed Mughal arch standing on y
  function arch(c, x, y, w, h, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(x - w / 2, y);
    c.lineTo(x - w / 2, y - h * 0.62);
    c.bezierCurveTo(x - w / 2, y - h * 0.82, x - w * 0.2, y - h * 0.9, x, y - h);
    c.bezierCurveTo(x + w * 0.2, y - h * 0.9, x + w / 2, y - h * 0.82, x + w / 2, y - h * 0.62);
    c.lineTo(x + w / 2, y);
    c.closePath();
    c.fill();
  }
  // an onion dome of radius r standing on y, with its gilt finial
  function dome(c, x, y, r, m, gold, fin = 0.62) {
    c.strokeStyle = gold;
    c.lineCap = 'round';
    c.lineWidth = Math.max(0.8, r * 0.07);
    c.beginPath();
    c.moveTo(x, y - r * 1.75);
    c.lineTo(x, y - r * (1.8 + fin));
    c.stroke();
    c.fillStyle = gold;
    [[1.92, 0.1], [2.1, 0.075]].forEach(([a, q]) => {
      c.beginPath();
      c.arc(x, y - r * a, Math.max(0.7, r * q), 0, TAU);
      c.fill();
    });
    const shape = () => {
      c.beginPath();
      c.moveTo(x - r * 0.84, y);
      c.bezierCurveTo(x - r * 1.16, y - r * 0.42, x - r * 1.06, y - r * 1.02, x - r * 0.5, y - r * 1.4);
      c.bezierCurveTo(x - r * 0.24, y - r * 1.56, x - r * 0.08, y - r * 1.68, x, y - r * 1.86);
      c.bezierCurveTo(x + r * 0.08, y - r * 1.68, x + r * 0.24, y - r * 1.56, x + r * 0.5, y - r * 1.4);
      c.bezierCurveTo(x + r * 1.06, y - r * 1.02, x + r * 1.16, y - r * 0.42, x + r * 0.84, y);
      c.closePath();
    };
    shape();
    c.fillStyle = side(c, x - r, x + r, [[0, m[1]], [0.3, m[0]], [0.62, m[1]], [1, m[2]]]);
    c.fill();
    if (r < 7) return;
    c.save();
    shape();
    c.clip();
    const g = c.createLinearGradient(0, y - r * 0.5, 0, y);
    g.addColorStop(0, 'rgba(70,70,130,0)');
    g.addColorStop(1, 'rgba(70,70,130,.22)');
    c.fillStyle = g;
    c.fillRect(x - r * 1.2, y - r * 0.5, r * 2.4, r * 0.5);
    // lotus petals round the crown
    c.fillStyle = m[2];
    c.globalAlpha = 0.55;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.ellipse(x + i * r * 0.13, y - r * 1.52 + Math.abs(i) * r * 0.05, r * 0.06, r * 0.15, i * 0.35, 0, TAU);
      c.fill();
    }
    c.restore();
  }
  // a little pillared kiosk with a dome
  function chhatri(c, x, y, r, m, gold) {
    c.fillStyle = m[3];
    c.globalAlpha = 0.55;
    c.fillRect(x - r * 0.8, y - r * 1.15, r * 1.6, r * 1.15);
    c.globalAlpha = 1;
    [-0.86, -0.3, 0.3, 0.86].forEach((k, i) => {
      c.fillStyle = m[i > 2 ? 2 : i ? 1 : 0];
      c.fillRect(x + k * r - r * 0.09, y - r * 1.15, r * 0.18, r * 1.15);
    });
    c.fillStyle = m[1];
    c.fillRect(x - r * 1.22, y - r * 1.32, r * 2.44, r * 0.22);
    c.fillStyle = m[2];
    c.fillRect(x - r * 1.05, y - r * 0.12, r * 2.1, r * 0.18);
    dome(c, x, y - r * 1.3, r * 0.92, m, gold, 0.45);
  }
  function taj(c, x, base, u, ph, h) {
    const m = MARBLE[ph];
    const b = BRICK[ph];
    const lit = ph === 'night' || ph === 'dusk';
    const gold = ph === 'night' ? '#c8a860' : '#e8b04a';
    const deep = lit ? '#7a4a4a' : ph === 'dawn' ? '#a87890' : '#8d9cba';
    const X = a => x + a * u;
    const Y = a => base - a * u;
    if (lit) {
      c.globalAlpha = ph === 'night' ? 0.55 : 0.35;
      c.drawImage(h.glow('#ffd9a0', 128), X(-85), Y(100), 170 * u, 120 * u);
      c.globalAlpha = 1;
    }
    // the mosque and its twin
    [-1, 1].forEach(d => {
      const cx = d * 88;
      c.fillStyle = h.lin(c, Y(32), Y(10), [[0, b[0]], [1, b[1]]]);
      c.fillRect(X(cx - 17), Y(27), 34 * u, 17 * u);
      c.fillRect(X(cx - 6), Y(31), 12 * u, 21 * u);
      [[-11.5, 6], [0, 8], [11.5, 6]].forEach(([a, w], i) => {
        arch(c, X(cx + a), Y(10), (w + 1.6) * u, (i === 1 ? 18.5 : 13) * u, m[1]);
        arch(c, X(cx + a), Y(10), w * u, (i === 1 ? 17 : 11.6) * u, lit ? '#e8a05a' : b[2]);
      });
      c.fillStyle = m[1];
      c.fillRect(X(cx - 17.5), Y(28), 35 * u, 1 * u);
      dome(c, X(cx - 11), Y(28), 4.6 * u, m, gold);
      dome(c, X(cx + 11), Y(28), 4.6 * u, m, gold);
      dome(c, X(cx), Y(32), 6 * u, m, gold);
    });
    // minarets
    [-1, 1].forEach(d => {
      const cx = d * 61;
      c.fillStyle = side(c, X(cx - 3.4), X(cx + 3.4), [[0, m[1]], [0.35, m[0]], [1, m[2]]]);
      c.beginPath();
      c.moveTo(X(cx - 3.5), Y(18));
      c.lineTo(X(cx - 2.2), Y(66));
      c.lineTo(X(cx + 2.2), Y(66));
      c.lineTo(X(cx + 3.5), Y(18));
      c.fill();
      [34, 50, 65].forEach(a => {
        c.fillStyle = m[2];
        c.fillRect(X(cx - 3.6), Y(a), 7.2 * u, 1.4 * u);
        c.fillStyle = m[0];
        c.fillRect(X(cx - 4.2), Y(a + 1.2), 8.4 * u, 1.2 * u);
      });
      chhatri(c, X(cx), Y(66.5), 3 * u, m, gold);
    });
    // the plinth
    c.fillStyle = h.lin(c, Y(19), Y(10), [[0, m[0]], [0.3, m[1]], [1, m[2]]]);
    c.fillRect(X(-67), Y(18.5), 134 * u, 8.5 * u);
    for (let i = 0; i < 25; i++) arch(c, X(-63 + i * 5.25), Y(11), 3.2 * u, 5.6 * u, m[2]);
    c.fillStyle = m[0];
    c.fillRect(X(-67.6), Y(19), 135.2 * u, 1 * u);
    // the tomb: chamfered corners in shade, then the front
    c.fillStyle = side(c, X(-39), X(-27), [[0, m[2]], [1, m[1]]]);
    c.fillRect(X(-39), Y(54), 12 * u, 35.5 * u);
    c.fillStyle = side(c, X(27), X(39), [[0, m[2]], [1, m[3]]]);
    c.fillRect(X(27), Y(54), 12 * u, 35.5 * u);
    c.fillStyle = h.lin(c, Y(54), Y(18), [[0, m[0]], [1, m[1]]]);
    c.fillRect(X(-28), Y(54), 56 * u, 35.5 * u);
    // kiosks beside the drum, then the drum and the great dome
    [-25, 25].forEach(a => chhatri(c, X(a), Y(54.4), 6.4 * u, m, gold));
    c.fillStyle = side(c, X(-16), X(16), [[0, m[1]], [0.35, m[0]], [1, m[2]]]);
    c.fillRect(X(-15.6), Y(65), 31.2 * u, 12 * u);
    c.fillStyle = m[2];
    c.fillRect(X(-16.2), Y(66), 32.4 * u, 1.5 * u);
    dome(c, X(0), Y(65.6), 19 * u, m, gold, 0.4);
    const bay = (a, y0, w, hh, dk) => {
      arch(c, X(a), Y(y0), (w + 1.8) * u, (hh + 1.4) * u, dk ? m[1] : m[2]);
      arch(c, X(a), Y(y0), w * u, hh * u, deep);
      if (lit) {
        const g = c.createRadialGradient(X(a), Y(y0 + hh * 0.2), 0, X(a), Y(y0 + hh * 0.2), hh * 0.95 * u);
        g.addColorStop(0, '#ffe6a8');
        g.addColorStop(0.55, 'rgba(255,176,92,.75)');
        g.addColorStop(1, 'rgba(160,80,70,0)');
        arch(c, X(a), Y(y0), w * u, hh * u, g);
      } else arch(c, X(a), Y(y0), w * 0.42 * u, hh * 0.52 * u, 'rgba(50,60,100,.45)');
    };
    [19.4, 36.6].forEach(y0 => {
      [-21.5, 21.5].forEach(a => bay(a, y0, 7.6, 14.4));
      [-33, 33].forEach(a => bay(a, y0, 4.8, 14, a > 0));
    });
    // the great portal
    c.fillStyle = m[0];
    c.fillRect(X(-14.5), Y(60), 29 * u, 41.5 * u);
    c.strokeStyle = m[2];
    c.lineWidth = Math.max(0.7, 0.7 * u);
    c.strokeRect(X(-12.6), Y(58.2), 25.2 * u, 39.2 * u);
    bay(0, 18.5, 17.6, 34);
    [-14.5, 14.5].forEach(a => {
      c.fillStyle = m[1];
      c.fillRect(X(a) - 0.8 * u, Y(63.5), 1.6 * u, 45 * u);
      dome(c, X(a), Y(63.5), 1.4 * u, m, gold);
    });
    c.fillStyle = m[2];
    [[-39, 11], [28, 11], [-28, 13.4], [14.6, 13.4]].forEach(([a, w]) => c.fillRect(X(a), Y(54.6), w * u, 1 * u));
    // inlaid flowers beside the arch
    [-9.4, 9.4].forEach(a => h.ell(c, X(a), Y(51.4), 1.3 * u, 1.3 * u, ph === 'night' ? '#8a90c0' : '#d89a8a'));
    // the red sandstone river terrace
    c.fillStyle = h.lin(c, Y(11), Y(-2), [[0, b[0]], [0.25, b[1]], [1, b[2]]]);
    c.fillRect(X(-108), Y(10.5), 216 * u, 12.5 * u);
    for (let i = 0; i < 39; i++) arch(c, X(-103.5 + i * 5.45), Y(0.6), 3.4 * u, 7 * u, h.shade(b[2], lit && i % 5 === 2 ? 1.5 : 0.92));
    c.fillStyle = h.shade(b[0], 1.2);
    c.fillRect(X(-108.6), Y(11.2), 217.2 * u, 1.1 * u);
    [-1, 1].forEach(d => {
      c.fillStyle = side(c, X(d * 109 - 5.4), X(d * 109 + 5.4), [[0, b[0]], [0.5, b[1]], [1, b[2]]]);
      c.fillRect(X(d * 109 - 5.4), Y(18), 10.8 * u, 20 * u);
      arch(c, X(d * 109), Y(1), 4.6 * u, 6.6 * u, b[2]);
      arch(c, X(d * 109), Y(10), 4.6 * u, 6.2 * u, lit ? '#ffc070' : b[2]);
      chhatri(c, X(d * 109), Y(18.2), 4.6 * u, m, gold);
    });
    if (lit) [[0, 26], [-21.5, 24], [21.5, 24], [-88, 14], [88, 14]].forEach(([a, y]) => c.drawImage(h.glow('#ffcf8a', 64), X(a - 9), Y(y + 9), 18 * u, 18 * u));
  }
  // a round shady tree: mango, neem
  function shadeTree(c, rnd, x, base, hh, ph, h, fruit) {
    const g = TREE[ph];
    c.strokeStyle = ph === 'night' ? '#1c1a26' : '#5a3d2c';
    c.lineCap = 'round';
    c.lineWidth = hh * 0.075;
    c.beginPath();
    c.moveTo(x, base);
    c.quadraticCurveTo(x + hh * 0.02, base - hh * 0.3, x - hh * 0.04, base - hh * 0.5);
    c.moveTo(x, base - hh * 0.26);
    c.quadraticCurveTo(x + hh * 0.1, base - hh * 0.4, x + hh * 0.17, base - hh * 0.52);
    c.stroke();
    const puffs = [[-0.27, 0.5, 0.19], [0.28, 0.52, 0.19], [0, 0.56, 0.26], [-0.17, 0.72, 0.2], [0.17, 0.74, 0.2], [0, 0.86, 0.16]];
    puffs.forEach(([a, b, r]) => h.ell(c, x + a * hh, base - b * hh, r * hh * 1.08, r * hh * 0.86, g[1]));
    puffs.forEach(([a, b, r]) => {
      h.ell(c, x + (a - 0.03) * hh, base - (b + 0.035) * hh, r * hh * 0.86, r * hh * 0.62, h.rgba(g[0], 0.55));
      h.ell(c, x + (a - 0.05) * hh, base - (b + 0.065) * hh, r * hh * 0.55, r * hh * 0.34, h.rgba(g[0], 0.7));
    });
    if (fruit) for (let i = 0; i < 9; i++) h.ell(c, x + (rnd() - 0.5) * hh * 0.7, base - (0.42 + rnd() * 0.36) * hh, hh * 0.024, hh * 0.032, ph === 'night' ? '#8a7a4a' : '#ffb02e');
  }
  function cypress(c, x, base, hh, ph, h) {
    const g = TREE[ph];
    c.fillStyle = side(c, x - hh * 0.1, x + hh * 0.1, [[0, h.shade(g[0], 0.85)], [1, h.shade(g[1], 0.85)]]);
    c.beginPath();
    c.moveTo(x, base - hh);
    c.bezierCurveTo(x + hh * 0.07, base - hh * 0.7, x + hh * 0.14, base - hh * 0.25, x + hh * 0.05, base);
    c.lineTo(x - hh * 0.05, base);
    c.bezierCurveTo(x - hh * 0.14, base - hh * 0.25, x - hh * 0.07, base - hh * 0.7, x, base - hh);
    c.fill();
  }
  // stone steps down to the river
  function ghat(c, x0, x1, HZ, ph, h) {
    const b = BRICK[ph];
    for (let i = 0; i < 5; i++) {
      c.fillStyle = h.shade(b[i % 2 ? 1 : 0], ph === 'day' ? 1.12 : 1);
      c.fillRect(x0 - i * 4, HZ - 12 + i * 4, x1 - x0 + i * 8, 4.4);
      c.fillStyle = 'rgba(30,14,40,.25)';
      c.fillRect(x0 - i * 4, HZ - 8.6 + i * 4, x1 - x0 + i * 8, 1);
    }
  }
  function marigolds(c, rnd, x0, x1, y, ph, h) {
    const dim = ph === 'night' ? 0.55 : ph === 'dusk' ? 0.85 : 1;
    for (let x = x0; x < x1; x += 5) h.ell(c, x + rnd() * 3, y - 1 + rnd() * 3, 4.5, 3.4, h.shade('#3f8a46', dim));
    for (let x = x0; x < x1; x += 4.2) {
      const X = x + rnd() * 4;
      const Y = y - 3 + rnd() * 5;
      const col = ['#ff9a1a', '#ffc21a', '#ff7a1a'][(rnd() * 3) | 0];
      h.ell(c, X, Y, 2.3, 2, h.shade(col, dim));
      h.ell(c, X - 0.4, Y - 0.5, 1, 0.8, h.shade(col, dim < 1 ? dim * 1.25 : 1.45));
    }
  }
  // a shikara: a long low boat with a curtained canopy
  function shikara(c, x, y, s, ph, h, cols) {
    const dim = ph === 'night' ? 0.6 : ph === 'dusk' ? 0.88 : 1;
    const q = col => h.shade(col, dim);
    h.ell(c, x, y + 5 * s, 46 * s, 4.4 * s, 'rgba(10,16,40,.28)');
    // canopy
    [-20, -7, 8, 21].forEach(a => {
      c.fillStyle = q('#8a5a2a');
      c.fillRect(x + a * s - 0.8 * s, y - 25 * s, 1.6 * s, 23 * s);
    });
    [[-21, 1], [22, -1]].forEach(([a, d]) => path(c, q(cols[1]), x + a * s, y - 24 * s, x + (a + d * 9) * s, y - 24 * s, x + (a + d * 2.6) * s, y - 13 * s, x + (a + d * 4) * s, y - 4 * s, x + a * s, y - 4 * s));
    if (ph !== 'day') c.drawImage(h.glow('#ffcf7a', 64), x - 17 * s, y - 30 * s, 34 * s, 30 * s);
    // a traveller under it
    h.ell(c, x + 1 * s, y - 6 * s, 4.4 * s, 6 * s, q('#5a3450'));
    h.ell(c, x + 1 * s, y - 14 * s, 2.9 * s, 3 * s, q('#c88a62'));
    h.ell(c, x + 1.6 * s, y - 15.2 * s, 3.1 * s, 2.4 * s, q('#2a1c28'));
    c.fillStyle = h.lin(c, y - 36 * s, y - 23 * s, [[0, h.shade(cols[0], Math.min(1.25, dim * 1.2))], [1, q(cols[0])]]);
    c.beginPath();
    c.moveTo(x - 27 * s, y - 24 * s);
    c.quadraticCurveTo(x - 20 * s, y - 35 * s, x, y - 36 * s);
    c.quadraticCurveTo(x + 21 * s, y - 35 * s, x + 28 * s, y - 24 * s);
    c.closePath();
    c.fill();
    c.fillStyle = q('#ffd25a');
    c.fillRect(x - 27 * s, y - 25 * s, 55 * s, 1.6 * s);
    for (let i = 0; i < 9; i++) h.ell(c, x + (-24 + i * 6.1) * s, y - 22.4 * s, 1.5 * s, 1.9 * s, q(i % 2 ? '#ffd25a' : '#ff8a2a'));
    // hull
    c.fillStyle = h.lin(c, y - 10 * s, y + 6 * s, [[0, q('#b8763c')], [1, q('#5e3420')]]);
    c.beginPath();
    c.moveTo(x - 52 * s, y - 13 * s);
    c.quadraticCurveTo(x - 40 * s, y + 5 * s, x - 12 * s, y + 5.4 * s);
    c.lineTo(x + 18 * s, y + 5.4 * s);
    c.quadraticCurveTo(x + 40 * s, y + 4 * s, x + 50 * s, y - 11 * s);
    c.quadraticCurveTo(x + 30 * s, y - 3.4 * s, x, y - 3.2 * s);
    c.quadraticCurveTo(x - 30 * s, y - 3.4 * s, x - 52 * s, y - 13 * s);
    c.fill();
    c.strokeStyle = q('#ffd98a');
    c.lineWidth = 1.2 * s;
    c.beginPath();
    c.moveTo(x - 51 * s, y - 12.6 * s);
    c.quadraticCurveTo(x - 30 * s, y - 3.2 * s, x, y - 3 * s);
    c.quadraticCurveTo(x + 30 * s, y - 3.2 * s, x + 49 * s, y - 10.8 * s);
    c.stroke();
    // the boatman and his paddle at the stern
    c.strokeStyle = q('#7a4a26');
    c.lineWidth = 1.5 * s;
    c.beginPath();
    c.moveTo(x + 30 * s, y - 20 * s);
    c.lineTo(x + 47 * s, y + 7 * s);
    c.stroke();
    path(c, q('#f4ead8'), x + 30 * s, y - 5 * s, x + 32 * s, y - 17 * s, x + 38 * s, y - 17 * s, x + 40 * s, y - 5 * s);
    h.ell(c, x + 34.6 * s, y - 20 * s, 2.8 * s, 3 * s, q('#a8704a'));
    h.ell(c, x + 34.8 * s, y - 22 * s, 3.6 * s, 2.1 * s, q('#ff8a3a'));
  }
  function lotus(c, x, y, s, ph, h) {
    h.lilyPad(c, x + 13 * s, y + 3 * s, s * 0.72, ph, false);
    h.lilyPad(c, x - 11 * s, y + 4 * s, s * 0.6, ph, false);
    const k = ph === 'night' ? 0.68 : ph === 'dusk' ? 0.88 : 1;
    const petal = (a, l, w, col) => {
      c.save();
      c.translate(x, y + 1.5 * s);
      c.rotate(a);
      c.fillStyle = h.lin(c, -l * s, 0, [[0, h.shade(col, k)], [1, h.shade('#fff2f6', k)]]);
      c.beginPath();
      c.moveTo(0, 0);
      c.quadraticCurveTo(-w * s, -l * 0.55 * s, 0, -l * s);
      c.quadraticCurveTo(w * s, -l * 0.55 * s, 0, 0);
      c.fill();
      c.restore();
    };
    [-1.2, 1.2, -0.8, 0.8].forEach(a => petal(a, 11.5, 4.6, '#f06aa0'));
    [-0.42, 0.42, 0].forEach(a => petal(a, 12.5, 5, '#ff8ab8'));
    [-0.95, 0.95].forEach(a => petal(a, 8, 4, '#ffa8ca'));
  }
  // a clay lamp on a leaf boat, ringed with marigolds
  function diya(c, x, y, s, ph, h) {
    const dim = ph === 'night' ? 0.72 : 1;
    if (ph !== 'day') {
      c.drawImage(h.glow('#ffb84d', 64), x - 17 * s, y - 24 * s, 34 * s, 36 * s);
      c.globalAlpha = 0.4;
      c.drawImage(h.glow('#ffb84d', 64), x - 6 * s, y - 4 * s, 12 * s, 38 * s);
      c.globalAlpha = 1;
    }
    h.ell(c, x, y + 1.6 * s, 10 * s, 3.4 * s, h.shade('#3f7a3a', dim));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU;
      h.ell(c, x + Math.cos(a) * 7 * s, y + 0.8 * s + Math.sin(a) * 2 * s, 1.9 * s, 1.6 * s, h.shade(i % 2 ? '#ffb01a' : '#ff8420', dim));
    }
    c.fillStyle = h.shade('#a85a34', dim);
    c.beginPath();
    c.ellipse(x, y - 1.4 * s, 4.4 * s, 3.4 * s, 0, 0, Math.PI);
    c.fill();
    h.ell(c, x, y - 1.5 * s, 4.4 * s, 1.4 * s, h.shade('#d88a56', dim));
    c.fillStyle = '#ffb02e';
    c.beginPath();
    c.moveTo(x, y - 10 * s);
    c.quadraticCurveTo(x + 3.2 * s, y - 4.5 * s, x, y - 1.6 * s);
    c.quadraticCurveTo(x - 3.2 * s, y - 4.5 * s, x, y - 10 * s);
    c.fill();
    h.ell(c, x, y - 3.8 * s, 1.1 * s, 2 * s, '#fffbe0');
  }

  const tajMap = {
    icon: '🪷',
    n: ['Taj Mahal', 'Taj Mahal'],
    d: ['The Yamuna river, a marble dream and floating lamps', 'Sông Yamuna, lăng cẩm thạch trắng và đèn hoa đăng trôi'],
    wx: [['clear', 28], ['rain', 18], ['fog', 14], ['lantern', 14], ['storm', 8], ['firefly', 6], ['rainbow', 6], ['wind', 4], ['meteor', 2]],
    feat: ['🪔', 'River-lamp nights on the Yamuna', 'Đêm hoa đăng trên sông Yamuna'],
    track: 'boss-dragon',
    water: {
      night: ['#5a6aa0', '#33447c', '#1a2858', '#0c1534'],
      dawn: ['#f6c6bc', '#c094a8', '#6d6d96', '#34406c'],
      day: ['#c6e6dc', '#7cc0b8', '#3f8f94', '#215f6c'],
      dusk: ['#f4a884', '#b46f7c', '#5f4672', '#251f44'],
    },
    far(x, E) {
      const { W: w, HZ, ph, h } = E;
      // the far plain and the city's domes and minarets, pale in the haze
      const hz = { night: '#33457c', dawn: '#d59a9e', day: '#a9cbd2', dusk: '#8e567c' }[ph];
      h.ridge(x, w, HZ, HZ * 0.95, 9, 90, 31, 1.4, [h.shade(hz, 1.12), hz], false);
      const r = h.rng(6161);
      const q = [h.shade(hz, 1.12), h.shade(hz, 1.08), hz, hz];
      for (let i = 0; i < E.more(9); i++) {
        const px = w * ((i + 0.3 + r() * 0.5) / E.more(9));
        const s = 0.5 + r() * 0.5;
        x.fillStyle = h.shade(hz, 1.04);
        x.fillRect(px - 11 * s, HZ * 0.93 - 10 * s, 22 * s, HZ * 0.08 + 12 * s);
        dome(x, px, HZ * 0.93 - 10 * s, 8 * s, q, q[0]);
        [-17, 17].forEach(a => {
          x.fillStyle = q[1];
          x.fillRect(px + (a - 1.2) * s, HZ * 0.93 - 32 * s, 2.4 * s, HZ * 0.08 + 34 * s);
          dome(x, px + a * s, HZ * 0.93 - 32 * s, 2.4 * s, q, q[0]);
        });
      }
      // a flight of birds
      x.strokeStyle = h.rgba(ph === 'day' ? '#4a6a8a' : '#2a2448', ph === 'night' ? 0.4 : 0.7);
      x.lineWidth = 1.3;
      const B = Math.min(w, 720);
      [[0, 0], [11, 5], [21, 11], [-10, 7], [-19, 14], [33, 15]].forEach(([a, b]) => {
        const X = w * 0.5 - B * 0.29 + a;
        const Y = HZ * 0.3 + b;
        x.beginPath();
        x.moveTo(X - 4.5, Y - 2.4);
        x.quadraticCurveTo(X - 1.6, Y - 3, X, Y);
        x.quadraticCurveTo(X + 1.6, Y - 3, X + 4.5, Y - 2.4);
        x.stroke();
      });
    },
    near(t, E) {
      const { W: w, HZ, ph, h } = E;
      const u = Math.min((HZ * 0.9) / 113, w / 238);
      const half = 116 * u;
      const cx = w * 0.5;
      const r = h.rng(1632);
      const g = TREE[ph];
      // gardens on both sides of the terrace
      for (let i = 0; i < E.more(10); i++) {
        const px = ((i + 0.5) / E.more(10)) * w;
        if (Math.abs(px - cx) < half - 8) continue;
        h.ell(t, px, HZ - 8, 34 + r() * 14, 17 + r() * 8, h.shade(g[1], 1.12));
      }
      taj(t, cx, HZ - 3, u, ph, h);
      const L = cx - half;
      const grove = (from, d) => {
        for (let px = from, i = 0; px > -30 && px < w + 30; px += d * 58 * (0.8 + r() * 0.4), i++) {
          if (i % 3 === 1) h.palm(t, r, px, HZ + 2, Math.min(104, HZ * 0.48), 0.3 - r() * 0.6, E.dark, 0, null);
          else shadeTree(t, r, px, HZ + 2, Math.min(92, HZ * 0.42) * (0.8 + r() * 0.3), ph, h, i % 2 === 0);
          cypress(t, px - d * 25, HZ + 1, HZ * (0.2 + r() * 0.08), ph, h);
        }
      };
      grove(L - 26, -1);
      grove(cx + half + 28, 1);
      // the bank: grass, steps with a kiosk, flower beds
      t.fillStyle = h.lin(t, HZ - 6, HZ + 9, [[0, h.shade(g[0], 1.05)], [1, h.shade(g[1], 0.8)]]);
      t.beginPath();
      t.moveTo(0, HZ + 9);
      for (let px = 0; px < w + 10; px += 10) t.lineTo(px, HZ - 2 - 1.6 * Math.sin(px / 37) - Math.sin(px / 13));
      t.lineTo(w, HZ + 9);
      t.fill();
      const gw = Math.min(74, L * 0.62);
      if (L > 60) [L * 0.46, w - L * 0.46].forEach(gx => {
        ghat(t, gx - gw / 2, gx + gw / 2, HZ - 4, ph, h);
        chhatri(t, gx, HZ - 15, Math.min(12, HZ * 0.058), [...BRICK[ph], BRICK[ph][2]], ph === 'night' ? '#c8a860' : '#ffd25a');
        if (E.dark) t.drawImage(h.glow('#ffcf7a', 64), gx - 15, HZ - 36, 30, 28);
      });
      marigolds(t, r, 0, w, HZ + 3, ph, h);
      // after dark, a row of lamps along the water's edge
      if (E.dark) for (let px = 14; px < w; px += 26) {
        t.drawImage(h.glow('#ffb84d', 32), px - 6, HZ - 5, 12, 12);
        h.ell(t, px, HZ + 1, 1.3, 1.9, '#fff2c0');
      }
    },
    front(x, E) {
      const { W: w, HZ, DY, ph, h } = E;
      const big = Math.max(0.72, Math.min(1, w / 640));
      shikara(x, w * 0.74, HZ + 44, 0.82 * big, ph, h, ['#d8366a', '#ff9ac0']);
      shikara(x, w * 0.27, HZ + 74, 1.02 * big, ph, h, ['#1f9a8a', '#ffd25a']);
      E.fleet((bx, by, s) => shikara(x, bx < w / 2 ? w * 0.11 : w * 0.89, by + (bx < w / 2 ? -26 : 34), s * 0.8, ph, h, bx < w / 2 ? ['#e8842a', '#fff0c8'] : ['#6a4ac8', '#ffc8e0']));
      const D = DY - HZ;
      [[0.05, 0.42, 1], [0.95, 0.52, 1.05], [0.9, 0.3, 0.75], [0.1, 0.72, 0.95]].forEach(([a, b, s]) => lotus(x, w * a, HZ + D * b, s, ph, h));
      if (w > 1000) [[0.17, 0.5, 0.9], [0.83, 0.74, 1]].forEach(([a, b, s]) => lotus(x, w * a, HZ + D * b, s, ph, h));
      const r = h.rng(777);
      const n = E.more(ph === 'day' ? 4 : 8);
      for (let i = 0; i < n; i++) diya(x, w * ((i + 0.25 + r() * 0.5) / n), HZ + 17 + r() * 13 + (i % 3 === 2 ? D * 0.36 : 0), 0.62 + r() * 0.25 + (i % 3 === 2 ? 0.2 : 0), ph, h);
    },
  };

  // ---------------------------------------------------------------- Iceland
  const ICE = {
    night: ['#e2f0ff', '#8fc0ea', '#3f7ec0', '#1f4a86'],
    dawn: ['#fff4f2', '#cfd4ee', '#7fa8d8', '#4a6cae'],
    day: ['#ffffff', '#b8ecfb', '#4fbbe4', '#1c84bc'],
    dusk: ['#ffe6da', '#c9b2dc', '#6f82c4', '#43508e'],
  };
  const BASALT = {
    night: ['#3a4560', '#232b42', '#131828'],
    dawn: ['#8a7590', '#5a4a68', '#352c46'],
    day: ['#6e7682', '#464e5c', '#2a303c'],
    dusk: ['#6e506a', '#46344e', '#271e34'],
  };
  const MOSS = {
    night: ['#3f6a5a', '#223f3c'],
    dawn: ['#a0a868', '#667452'],
    day: ['#a4cf52', '#5c9440'],
    dusk: ['#8a7c4e', '#4c4a40'],
  };
  // the volcano: a broad black cone, old snow, rivers of lava and a plume
  function volcano(c, x, base, hh, ph, h, snow) {
    const b = BASALT[ph];
    const lit = ph === 'night' || ph === 'dusk';
    const w = hh * 1.55;
    const top = base - hh;
    const cr = hh * 0.13;
    const pl = { night: '#46466e', dawn: '#c89aa8', day: '#e8ecf4', dusk: '#8a5a78' }[ph];
    [[0.02, 0.12, 0.13], [0.09, 0.24, 0.17], [0.2, 0.34, 0.2], [0.36, 0.4, 0.22], [0.55, 0.43, 0.2], [0.74, 0.43, 0.15]].forEach(([a, q, r], i) => {
      c.globalAlpha = 0.62 - i * 0.085;
      h.ell(c, x + a * hh, top - q * hh, r * hh, r * hh * 0.62, pl);
      c.globalAlpha *= 0.6;
      h.ell(c, x + (a - 0.03) * hh, top - (q + 0.03) * hh, r * hh * 0.6, r * hh * 0.34, h.shade(pl, 1.25));
    });
    c.globalAlpha = lit ? 0.95 : 0.6;
    c.drawImage(h.glow('#ff6a2a', 128), x - hh * 0.42, top - hh * 0.36, hh * 0.84, hh * 0.6);
    c.globalAlpha = 1;
    // fountain of lava
    c.lineCap = 'round';
    for (let i = 0; i < 11; i++) {
      const a = (i - 5) / 5;
      const l = hh * (0.2 - Math.abs(a) * 0.08 + (i % 2) * 0.03);
      c.strokeStyle = i % 3 ? '#ff8a3a' : '#ffe08a';
      c.lineWidth = Math.max(1, hh * 0.011);
      c.beginPath();
      c.moveTo(x + a * cr * 0.3, top + hh * 0.02);
      c.quadraticCurveTo(x + a * cr * 0.7, top - l * 1.15, x + a * cr * 1.35, top - l * (0.75 - Math.abs(a) * 0.35));
      c.stroke();
    }
    const cone = () => {
      c.beginPath();
      c.moveTo(x - w, base);
      c.bezierCurveTo(x - w * 0.5, base - hh * 0.2, x - cr * 2.2, base - hh * 0.72, x - cr, top);
      c.quadraticCurveTo(x - cr * 0.4, top + hh * 0.05, x, top + hh * 0.035);
      c.quadraticCurveTo(x + cr * 0.5, top + hh * 0.055, x + cr, top + hh * 0.012);
      c.bezierCurveTo(x + cr * 2.4, base - hh * 0.7, x + w * 0.52, base - hh * 0.18, x + w, base);
      c.closePath();
    };
    cone();
    c.fillStyle = side(c, x - w * 0.7, x + w * 0.7, [[0, b[0]], [0.42, b[1]], [0.6, b[2]], [1, b[1]]]);
    c.fill();
    c.save();
    cone();
    c.clip();
    // gullies of old snow
    c.fillStyle = h.rgba(ICE[ph][0], snow ? 0.9 : 0.62);
    [[-0.32, 0.3, 0.06], [-0.2, 0.42, 0.05], [0.2, 0.36, 0.05], [0.34, 0.26, 0.06], [-0.5, 0.18, 0.05], [0.52, 0.14, 0.05]].forEach(([a, q, ww]) => {
      const x1 = x + a * hh;
      const y0 = top + hh * (0.16 + Math.abs(a) * 0.62);
      const s = Math.sign(a) * hh * 0.05;
      c.beginPath();
      c.moveTo(x1 - s, y0 - hh * 0.08);
      c.quadraticCurveTo(x1 + hh * ww, y0 + hh * q * 0.4, x1 + a * hh * 0.7 + hh * 0.03, y0 + hh * q);
      c.quadraticCurveTo(x1 - hh * ww * 0.4, y0 + hh * q * 0.5, x1 - s, y0 - hh * 0.08);
      c.fill();
    });
    const flow = (pts, ww) => {
      [[ww * 3.4, 'rgba(255,80,30,.28)'], [ww * 1.7, '#e8431a'], [ww, '#ff9a3a'], [ww * 0.4, '#fff0a8']].forEach(([lw, col]) => {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(x + pts[0] * hh, top + pts[1] * hh);
        for (let i = 2; i < pts.length; i += 4) c.quadraticCurveTo(x + pts[i] * hh, top + pts[i + 1] * hh, x + pts[i + 2] * hh, top + pts[i + 3] * hh);
        c.stroke();
      });
    };
    flow([0.0, 0.03, -0.06, 0.18, 0.0, 0.32, 0.08, 0.46, 0.02, 0.6, -0.04, 0.74, 0.06, 1.0], hh * 0.024);
    flow([0.02, 0.36, 0.14, 0.44, 0.16, 0.58, 0.2, 0.74, 0.32, 0.92], hh * 0.014);
    flow([-0.05, 0.05, -0.15, 0.2, -0.14, 0.34, -0.16, 0.42, -0.21, 0.5], hh * 0.013);
    c.restore();
    h.ell(c, x, top + hh * 0.03, cr * 0.75, hh * 0.022, '#ffb84d');
  }
  // the ice cap and the blue tongue that calves into the lagoon
  function glacier(c, x, base, w, hh, ph, h) {
    const q = ICE[ph];
    c.fillStyle = h.lin(c, base - hh, base, [[0, q[0]], [0.55, q[1]], [1, q[2]]]);
    c.beginPath();
    c.moveTo(x - w, base);
    c.bezierCurveTo(x - w * 0.8, base - hh * 0.5, x - w * 0.55, base - hh * 0.95, x - w * 0.1, base - hh);
    c.bezierCurveTo(x + w * 0.4, base - hh * 1.04, x + w * 0.75, base - hh * 0.6, x + w, base);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    // crevasses bend downhill
    c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const y = base - hh * (0.8 - i * 0.085);
      c.strokeStyle = h.rgba(q[i % 2 ? 3 : 2], 0.35 + i * 0.03);
      c.lineWidth = 1 + i * 0.22;
      c.beginPath();
      for (let j = -5; j <= 5; j++) c.lineTo(x + j * w * (0.05 + i * 0.012), y + hh * 0.06 * Math.cos(j * 0.45) + (j % 2 ? 1.6 : -1.2));
      c.stroke();
    }
    c.restore();
    // the broken front
    const r = h.rng(515);
    for (let px = x - w * 0.86; px < x + w * 0.86; px += 9) {
      const t = 5 + hh * (0.12 + r() * 0.14) * (1 - Math.pow((px - x) / w, 2));
      path(c, h.lin(c, base - t, base, [[0, q[0]], [0.4, q[1]], [1, q[3]]]), px, base, px + 1, base - t * 0.9, px + 5, base - t, px + 9.6, base - t * 0.8, px + 10, base);
    }
  }
  // basalt columns with a mossy top and a waterfall
  function falls(c, W0, W1, base, hh, ph, h, snow) {
    const b = BASALT[ph];
    const g = MOSS[ph];
    const q = ICE[ph];
    const w = W1 - W0;
    const topAt = u => base - hh * (u < 0.22 ? 0.12 + 0.78 * Math.pow(u / 0.22, 0.6) : 0.9 + 0.1 * Math.sin(u * 7) - 0.035 * Math.sin(u * 19));
    const r = h.rng(930);
    for (let u = 0; u < 1; ) {
      const cw = (6 + r() * 5) / w;
      const x = W0 + u * w;
      const y = topAt(u + cw / 2) + r() * hh * 0.05;
      c.fillStyle = h.lin(c, y, base, [[0, h.shade(b[r() > 0.5 ? 0 : 1], 0.9 + r() * 0.25)], [1, b[2]]]);
      c.fillRect(x, y, cw * w + 0.6, base - y);
      c.fillStyle = 'rgba(8,8,20,.35)';
      c.fillRect(x, y, 1, base - y);
      c.fillStyle = 'rgba(255,255,255,.07)';
      c.fillRect(x + 1.4, y, 1.4, base - y);
      if (r() > 0.45) {
        c.fillStyle = h.rgba(g[1], 0.55);
        c.fillRect(x + 1, y + hh * (0.2 + r() * 0.5), cw * w - 1, 2.4);
      }
      u += cw;
    }
    // turf hanging over the edge
    c.beginPath();
    for (let i = 0; i <= 60; i++) c.lineTo(W0 + (i / 60) * w, topAt(i / 60) - hh * 0.05);
    for (let i = 60; i >= 0; i--) c.lineTo(W0 + (i / 60) * w, topAt(i / 60) + hh * (0.055 + 0.045 * Math.sin(i * 1.9)));
    c.closePath();
    c.fillStyle = snow ? q[0] : h.lin(c, base - hh * 1.08, base - hh * 0.7, [[0, g[0]], [1, g[1]]]);
    c.fill();
    // the water
    const fx = W0 + w * 0.52;
    const fw = Math.max(13, hh * 0.17);
    const fy = topAt(0.52) - hh * 0.02;
    c.fillStyle = side(c, fx - fw, fx + fw, [[0, 'rgba(6,8,20,0)'], [0.25, 'rgba(6,8,20,.45)'], [0.75, 'rgba(6,8,20,.45)'], [1, 'rgba(6,8,20,0)']]);
    c.fillRect(fx - fw, fy + hh * 0.05, fw * 2, base - fy - hh * 0.05);
    path(c, h.lin(c, fy, base, [[0, q[1]], [0.16, q[0]], [0.75, q[0]], [1, q[1]]]), fx - fw * 0.42, fy, fx, fy + 1.6, fx + fw * 0.42, fy, fx + fw * 0.62, base, fx - fw * 0.62, base);
    c.strokeStyle = h.rgba(q[2], 0.5);
    c.lineWidth = 1.2;
    for (let i = -3; i <= 3; i++) {
      c.beginPath();
      c.moveTo(fx + i * fw * 0.11, fy + 4 + (i & 1) * 9);
      c.lineTo(fx + i * fw * 0.165, base - 8 - (i & 1) * 12);
      c.stroke();
    }
    c.globalAlpha = ph === 'night' ? 0.5 : 0.75;
    c.drawImage(h.glow(q[0], 64), fx - fw * 1.9, base - hh * 0.28, fw * 3.8, hh * 0.42);
    c.globalAlpha = 1;
    // puffins on the ledge
    const blk = ph === 'night' ? '#10131f' : '#1c2030';
    const wht = ph === 'night' ? '#a8b4cc' : '#ffffff';
    [[0.3, 1], [0.355, -1], [0.75, 1]].forEach(([u, d]) => {
      const X = W0 + u * w;
      const Y = topAt(u) - hh * 0.045;
      const s = Math.max(0.75, hh / 130);
      h.ell(c, X, Y - 5 * s, 3 * s, 4.8 * s, blk);
      h.ell(c, X - d * 1.1 * s, Y - 4.4 * s, 1.9 * s, 3.6 * s, wht);
      h.ell(c, X - d * 0.6 * s, Y - 10 * s, 2.5 * s, 2.5 * s, blk);
      h.ell(c, X - d * 1.3 * s, Y - 9.8 * s, 1.6 * s, 1.7 * s, wht);
      path(c, '#ff7a2a', X - d * 2.4 * s, Y - 11.4 * s, X - d * 5.6 * s, Y - 9.4 * s, X - d * 2.4 * s, Y - 8.4 * s);
    });
  }
  // turf houses: a row of white-edged gables under one grass roof
  function turf(c, x, base, s, ph, h, snow, n) {
    const g = MOSS[ph];
    const dim = ph === 'night' ? 0.5 : ph === 'dusk' ? 0.8 : 1;
    const lit = ph !== 'day';
    const gw = 27 * s;
    const l = x - (n * gw) / 2;
    const r = x + (n * gw) / 2;
    c.fillStyle = h.lin(c, base - 34 * s, base, snow ? [[0, ICE[ph][0]], [1, ICE[ph][1]]] : [[0, g[0]], [1, g[1]]]);
    c.beginPath();
    c.moveTo(l - 20 * s, base);
    c.quadraticCurveTo(l - 6 * s, base - 14 * s, l + gw * 0.38, base - 35 * s);
    for (let i = 0; i < n; i++) {
      const X = x + (i - (n - 1) / 2) * gw;
      c.quadraticCurveTo(X, base - 39 * s, X + gw * 0.14, base - 34 * s);
      c.quadraticCurveTo(X + gw * 0.4, base - 24 * s, X + gw * 0.5, base - 21 * s);
      if (i < n - 1) c.quadraticCurveTo(X + gw * 0.62, base - 24 * s, X + gw * 0.88, base - 35 * s);
    }
    c.quadraticCurveTo(r + 9 * s, base - 9 * s, r + 20 * s, base);
    c.fill();
    for (let i = 0; i < n; i++) {
      const X = x + (i - (n - 1) / 2) * gw;
      path(c, h.shade('#fbf6ea', dim), X - 10.6 * s, base, X - 10.6 * s, base - 15 * s, X, base - 31 * s, X + 10.6 * s, base - 15 * s, X + 10.6 * s, base);
      path(c, h.shade(['#b8402e', '#2f6a8a', '#e0a83a'][i % 3], dim), X - 8.6 * s, base, X - 8.6 * s, base - 14.4 * s, X, base - 27.6 * s, X + 8.6 * s, base - 14.4 * s, X + 8.6 * s, base);
      c.strokeStyle = 'rgba(0,0,0,.18)';
      c.lineWidth = 0.7;
      for (let j = -3; j <= 3; j++) {
        c.beginPath();
        c.moveTo(X + j * 2.4 * s, base);
        c.lineTo(X + j * 2.4 * s, base - (24 - Math.abs(j) * 3.6) * s);
        c.stroke();
      }
      c.fillStyle = h.shade('#3a2420', dim);
      c.fillRect(X - 2.8 * s, base - 11 * s, 5.6 * s, 11 * s);
      if (lit) c.drawImage(h.glow('#ffc86a', 32), X - 10 * s, base - 27 * s, 20 * s, 18 * s);
      c.fillStyle = h.shade('#fbf6ea', dim);
      c.fillRect(X - 3.4 * s, base - 20.6 * s, 6.8 * s, 6 * s);
      c.fillStyle = lit ? '#ffd98a' : '#6a90a8';
      c.fillRect(X - 2.6 * s, base - 19.8 * s, 2.3 * s, 4.4 * s);
      c.fillRect(X + 0.4 * s, base - 19.8 * s, 2.3 * s, 4.4 * s);
    }
  }
  // icebergs: outline and facets [tone, points]; units: 60 wide, waterline at 0
  const BERG = [
    { o: [-34, 0, -31, -11, -24, -15, -20, -29, -11, -40, -5, -34, 1, -27, 8, -30, 15, -21, 24, -17, 30, -6, 33, 0],
      f: [[0, -20, -29, -11, -40, -9, -20, -17, -9, -24, -15], [2, -11, -40, -5, -34, 1, -27, 0, -9, -9, -20], [0, 1, -27, 8, -30, 9, -12, 0, -9], [3, 8, -30, 15, -21, 24, -17, 20, -6, 9, -12], [1, -31, -11, -24, -15, -17, -9, -20, 0, -34, 0]] },
    { o: [-26, 0, -25, -8, -17, -13, -9, -12, -4, -19, 5, -23, 10, -16, 18, -13, 25, -5, 27, 0],
      f: [[0, -25, -8, -17, -13, -9, -12, -10, -4, -22, -2], [0, -4, -19, 5, -23, 4, -9, -6, -6, -9, -12], [3, 5, -23, 10, -16, 18, -13, 14, -4, 4, -9]] },
    // an arch worn through by the tide
    { o: [-36, 0, -34, -16, -27, -31, -17, -36, -6, -31, 4, -33, 14, -26, 24, -24, 31, -10, 34, 0, 13, 0, 11, -10, 4, -17, -5, -16, -10, -8, -11, 0],
      f: [[0, -34, -16, -27, -31, -17, -36, -19, -18, -27, -9], [2, -17, -36, -6, -31, 4, -33, 4, -21, -8, -20, -19, -18], [3, 14, -26, 24, -24, 31, -10, 22, -5, 14, -15]] },
  ];
  function berg(c, x, y, s, ph, h, kind, flip) {
    const q = ICE[ph];
    const B = BERG[kind];
    const body = () => {
      c.beginPath();
      for (let i = 0; i < B.o.length; i += 2) c.lineTo(B.o[i], B.o[i + 1]);
      c.closePath();
    };
    c.save();
    c.translate(x, y);
    c.scale(flip ? -s : s, s);
    // the drowned part glows blue, then the mirror image
    path(c, h.lin(c, 0, 20, [[0, h.rgba(q[2], 0.6)], [1, h.rgba(q[2], 0)]]), -38, 0, -30, 11, -10, 20, 14, 18, 30, 9, 37, 0);
    c.save();
    c.globalAlpha = 0.18;
    c.scale(1, -0.6);
    body();
    c.fillStyle = q[0];
    c.fill();
    c.restore();
    body();
    c.fillStyle = h.lin(c, -38, 2, [[0, q[0]], [0.45, q[1]], [0.85, q[2]], [1, q[3]]]);
    c.fill();
    c.save();
    body();
    c.clip();
    B.f.forEach(([t, ...p]) => {
      c.globalAlpha = t === 0 ? 0.6 : 0.5;
      path(c, q[t], ...p);
    });
    c.globalAlpha = 0.5;
    c.strokeStyle = q[3];
    c.lineWidth = 1.1;
    [[-30, -4, -8, -9, 12, -4], [-12, -24, -2, -19, 10, -21], [2, -5, 14, -9, 28, -6]].forEach(p => {
      c.beginPath();
      c.moveTo(p[0], p[1]);
      c.quadraticCurveTo(...p.slice(2));
      c.stroke();
    });
    c.restore();
    c.strokeStyle = h.rgba('#ffffff', ph === 'night' ? 0.35 : 0.75);
    c.lineWidth = 0.9;
    c.beginPath();
    for (let i = 2; i < 16; i += 2) c.lineTo(B.o[i], B.o[i + 1]);
    c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.65)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(-38, 1);
    c.quadraticCurveTo(0, 3.4, 37, 1);
    c.stroke();
    c.restore();
  }
  function seal(c, x, y, s, ph, h) {
    const q = ICE[ph];
    const k = ph === 'night' ? 0.6 : 1;
    path(c, h.lin(c, y - 2 * s, y + 7 * s, [[0, q[0]], [0.5, q[1]], [1, q[3]]]), x - 27 * s, y + 1 * s, x - 21 * s, y - 2 * s, x + 20 * s, y - 2 * s, x + 28 * s, y + 1 * s, x + 21 * s, y + 6 * s, x - 18 * s, y + 6.5 * s);
    c.fillStyle = h.lin(c, y - 13 * s, y, [[0, h.shade('#a8b0be', k)], [1, h.shade('#6a7284', k)]]);
    c.beginPath();
    c.moveTo(x - 14 * s, y - 6 * s);
    c.bezierCurveTo(x - 17 * s, y - 14 * s, x - 7 * s, y - 15 * s, x - 5 * s, y - 9 * s);
    c.bezierCurveTo(x + 4 * s, y - 10 * s, x + 11 * s, y - 5 * s, x + 14 * s, y - 3 * s);
    c.quadraticCurveTo(x + 20 * s, y - 8 * s, x + 21 * s, y - 5 * s);
    c.quadraticCurveTo(x + 17 * s, y - 1 * s, x + 12 * s, y - 0.4 * s);
    c.lineTo(x - 8 * s, y - 0.4 * s);
    c.quadraticCurveTo(x - 12 * s, y - 2 * s, x - 14 * s, y - 6 * s);
    c.fill();
    h.ell(c, x - 12 * s, y - 10 * s, 1.1 * s, 1.2 * s, '#141826');
    h.ell(c, x - 15.4 * s, y - 8.4 * s, 1 * s, 0.8 * s, '#141826');
  }

  const iceMap = {
    icon: '🌋',
    n: ['Iceland', 'Iceland'],
    d: ['A glacier lagoon between fire, ice and northern lights', 'Đầm phá băng giữa núi lửa, sông băng và cực quang'],
    wx: [['aurora', 34], ['clear', 14], ['snow', 12], ['wind', 12], ['rain', 10], ['fog', 8], ['storm', 6], ['rainbow', 4]],
    feat: ['🌌', 'Brightest northern lights of all maps', 'Cực quang xuất hiện nhiều nhất'],
    track: 'boss-serpent',
    sky: {
      night: ['#050a20', '#0f1c44', '#1f3f6c', '#38708e'],
      dawn: ['#2c3468', '#7a5a94', '#e59a94', '#ffd4a8'],
      day: ['#4c86ba', '#86b4d6', '#bcd8e6', '#e4eff0'],
      dusk: ['#1a1f4c', '#533a74', '#c0607c', '#f7a070'],
    },
    water: {
      night: ['#4a86a4', '#235a80', '#123858', '#091c34'],
      dawn: ['#f0c4bc', '#9ea8c4', '#4f7ea4', '#24486c'],
      day: ['#d6f2f2', '#84cddb', '#3a94b0', '#1a5a78'],
      dusk: ['#eba48e', '#94749a', '#43547f', '#1a264a'],
    },
    far(x, E) {
      const { W: w, HZ, ph, h } = E;
      const B = Math.min(w, 760);
      const mt = { night: ['#4a6494', '#26406a'], dawn: ['#b093b0', '#80749e'], day: ['#a4bed0', '#7c9cb4'], dusk: ['#8a6490', '#5a4674'] }[ph];
      h.ridge(x, w, HZ, HZ * 0.72, 26, 70, 23, 2.4, mt, true);
      glacier(x, w * 0.5 + B * 0.13, HZ + 2, Math.min(w * 0.42, HZ * 1.35), HZ * 0.42, ph, h);
      volcano(x, w * 0.5 - B * 0.13, HZ + 2, HZ * 0.68, ph, h, E.snow);
    },
    near(t, E) {
      const { W: w, HZ, ph, h } = E;
      const g = MOSS[ph];
      const b = BASALT[ph];
      const q = ICE[ph];
      falls(t, w - Math.min(w * 0.33, HZ * 1.25), w + 4, HZ + 5, HZ * 0.5, ph, h, E.snow);
      // the green mound with the turf farm
      const mw = Math.min(w * 0.36, HZ * 1.3);
      t.fillStyle = h.lin(t, HZ - 30, HZ + 6, E.snow ? [[0, q[0]], [1, q[1]]] : [[0, g[0]], [1, g[1]]]);
      t.beginPath();
      t.moveTo(0, HZ + 8);
      t.lineTo(0, HZ - 24);
      t.bezierCurveTo(mw * 0.35, HZ - 27, mw * 0.7, HZ - 17, mw, HZ + 4);
      t.lineTo(mw, HZ + 8);
      t.fill();
      turf(t, mw * 0.36, HZ - 13, Math.min(1.12, HZ / 190, w / 560), ph, h, E.snow, 3);
      const r = h.rng(1262);
      for (let i = 0; i < 7; i++) h.ell(t, mw * (0.05 + r() * 0.85), HZ - 6 + r() * 6, 3 + r() * 4, 2 + r() * 2, b[1]);
      // black sand, with stranded diamonds of ice
      t.fillStyle = h.lin(t, HZ - 3, HZ + 9, [[0, h.shade(b[1], 0.95)], [1, h.shade(b[2], 0.9)]]);
      t.beginPath();
      t.moveTo(0, HZ + 10);
      for (let px = 0; px < w + 10; px += 10) t.lineTo(px, HZ + 1 - 1.5 * Math.sin(px / 47) - Math.sin(px / 15));
      t.lineTo(w, HZ + 10);
      t.fill();
      for (let i = 0; i < E.more(20); i++) {
        const px = w * ((i + r()) / E.more(20));
        const z = 2.4 + r() * 5;
        path(t, h.lin(t, HZ + 3 - z * 1.3, HZ + 5, [[0, q[0]], [1, q[2]]]), px - z, HZ + 5, px - z * 0.6, HZ + 5 - z * 0.9, px + z * 0.1, HZ + 5 - z * 1.3, px + z * 0.8, HZ + 5 - z * 0.7, px + z, HZ + 5);
      }
    },
    front(x, E) {
      const { W: w, HZ, DY, ph, h } = E;
      const k = Math.max(0.7, Math.min(1.1, w / 640));
      const D = DY - HZ;
      berg(x, w * 0.5, HZ + 24, 0.66 * k, ph, h, 1, 0);
      berg(x, w * 0.68, HZ + 46, 1.06 * k, ph, h, 2, 0);
      berg(x, w * 0.29, HZ + 62, 1.2 * k, ph, h, 0, 1);
      seal(x, w * 0.47, HZ + 68, 0.82 * k, ph, h);
      berg(x, w * 0.95, HZ + D * 0.42, 0.72 * k, ph, h, 1, 1);
      berg(x, w * 0.045, HZ + D * 0.5, 0.62 * k, ph, h, 1, 0);
      E.fleet((bx, by, s) => berg(x, bx < w / 2 ? w * 0.13 : w * 0.85, by - 14, s * 1.05, ph, h, bx < w / 2 ? 2 : 0, 1));
      // brash ice
      const r = h.rng(404);
      const q = ICE[ph];
      for (let i = 0; i < E.more(13); i++) {
        const px = w * ((i + r()) / E.more(13));
        const py = HZ + 14 + r() * D * 0.45;
        const z = 1.8 + r() * 3.4;
        h.ell(x, px, py + 1.6, z * 1.8, z * 0.5, h.rgba(q[2], 0.4));
        path(x, q[i % 3 ? 0 : 1], px - z * 1.5, py + 0.8, px - z * 0.7, py - z * 0.7, px + z * 0.5, py - z * 0.55, px + z * 1.5, py + 0.8);
      }
    },
  };

  // ================================================================ fish
  const P = (id, m, r, en, vi, w, sp, c, more) => ({ id, m, r, n: [en, vi], w, ...(c ? { c } : {}), ...more, sp });
  const fish = [
    // ---- Taj Mahal: the Yamuna
    P('tarohu', 'taj', 1, 'Rohu', 'Cá Trôi Ấn Độ', [0.5, 6], { art: 'wild', s: 'rohu', top: '#4e5c5e', body: '#c2bfb0', belly: '#fffaf0', fin: '#e0705a', tip: '#ffb8a0', eye: '#ff9a7a' }),
    P('tacatla', 'taj', 1, 'Catla', 'Cá Catla', [1, 9], { art: 'wild', s: 'catla', top: '#38424e', body: '#a3adb8', belly: '#ffffff', fin: '#39434f', tip: '#8a96a4', eye: '#ffe9a8' }),
    P('tadanio', 'taj', 1, 'Zebra Danio', 'Cá Ngựa Vằn', [0.01, 0.03], { art: 'wild', s: 'danio', top: '#8a8a4a', body: '#f4e4a0', belly: '#ffffff', fin: '#f4e4b0', tip: '#ffffff', eye: '#ffe08a' }),
    P('tabarb', 'taj', 1, 'Rosy Barb', 'Cá Đòng Đong Hồng', [0.02, 0.15], { art: 'wild', s: 'barb', top: '#8a6a3a', body: '#f0806a', belly: '#ff9a8a', fin: '#f0785f', tip: '#ffb8a8', eye: '#ffd27a' }),
    P('taglass', 'taj', 1, 'Indian Glassfish', 'Cá Thủy Tinh Ấn Độ', [0.01, 0.05], { art: 'wild', s: 'glass', top: '#9ab8a0', body: '#d8ecd4', belly: '#f4fff0', fin: '#c0dcc0', tip: '#ffffff', eye: '#e8f0ff' }),
    P('tamagur', 'taj', 1, 'Walking Catfish', 'Cá Trê Ấn Độ', [0.2, 1.5], { art: 'wild', s: 'magur', top: '#2c2a34', body: '#665a64', belly: '#d0b8b0', fin: '#4c4450', tip: '#a86a5a', eye: '#d8c890' }, { ph: ['night', 'dusk'], or: { wx: ['rain', 'storm', 'fog'] } }),
    P('tagourami', 'taj', 2, 'Honey Gourami', 'Cá Sặc Mật Ong', [0.02, 0.1], { art: 'wild', s: 'gourami', top: '#d8781a', body: '#ffa83a', belly: '#ffbe52', fin: '#ffd23a', tip: '#fff0a0', eye: '#ffe9a8' }),
    P('tatengara', 'taj', 2, 'Tengara Catfish', 'Cá Chốt Sọc Ấn Độ', [0.05, 0.3], { art: 'wild', s: 'tengara', top: '#8a7a3a', body: '#e4d08a', belly: '#fffbe8', fin: '#d8c078', tip: '#fff4c8', eye: '#ffffff' }),
    P('tachach', 'taj', 2, 'Zig-zag Eel', 'Cá Chạch Lấu', [0.2, 2.5], { art: 'taeel', top: '#5e3c1a', body: '#c08e50', belly: '#fae6bc', fin: '#a87840', tip: '#e8c88a', eye: '#ffd27a' }, { ph: ['night', 'dusk', 'dawn'], or: { wx: ['rain', 'fog'] } }),
    P('tamango', 'taj', 2, 'Mango Fish', 'Cá Xoài Alphonso', [0.2, 1.5], { art: 'tamango', top: '#e8641a', body: '#ffb52e', belly: '#ffe48a', fin: '#58b04a', tip: '#d8f0a0' }),
    P('tamarigold', 'taj', 2, 'Marigold Fish', 'Cá Cúc Vạn Thọ', [0.1, 0.9], { art: 'tamarigold', top: '#e8701a', body: '#ffb02a', belly: '#ffe89a', fin: '#5ab04a', tip: '#c8f09a', face: 'happy' }),
    P('tathatlat', 'taj', 3, 'Indian Featherback', 'Cá Thát Lát Cườm Ấn Độ', [1, 8], { art: 'taknife', top: '#4a5660', body: '#b0bcc4', belly: '#f4f8fa', fin: '#808c98', tip: '#c8d0d8' }, { ph: ['night', 'dusk', 'dawn'], or: { wx: ['rain', 'fog', 'storm'] } }),
    P('tadiya', 'taj', 3, 'Diya Lamp Fish', 'Cá Đèn Dầu Diya', [0.3, 2], { art: 'tadiya', top: '#8a3a1e', body: '#d8743e', belly: '#ffc890', fin: '#ff9a2a', tip: '#ffe08a', face: 'smile', iris: '#c85a1a', aura: '#ffb84d' }, { ph: ['night', 'dusk'], or: { wx: ['lantern'] } }),
    P('tasamosa', 'taj', 3, 'Samosa Fish', 'Cá Samosa', [0.2, 1.2], { art: 'tasamosa', top: '#a85f1c', body: '#eeb056', belly: '#ffe2a0', fin: '#4aa850', tip: '#b8e890' }),
    P('tasari', 'taj', 3, 'Silk Sari Fish', 'Cá Lụa Sari', [1, 5], { art: 'tasari', kind: 'moon', arch: 0.02, veil: 0.8, top: '#a81a6a', body: '#f0489a', belly: '#ffc0dc', fin: '#12a08e', tip: '#ffd25a', eye: '#ffe08a', er: 0.024, aura: '#ff9ac8' }, { ph: ['day', 'dawn', 'dusk'] }),
    P('tapeacock', 'taj', 4, 'Peacock Fish', 'Cá Công', [2, 12], { art: 'tapeacock', top: '#0f3a9a', body: '#1f7ae0', belly: '#5ae0e8', fin: '#0f9a7a', tip: '#7af0b0', aura: '#5ad8d0' }, { ph: ['day', 'dawn'], or: { wx: ['rain', 'rainbow'] } }),
    P('tamahseer', 'taj', 4, 'Golden Mahseer', 'Cá Mahseer Vàng', [8, 45], { art: 'wild', s: 'mahseer', top: '#6a5a24', body: '#e4b040', belly: '#fff4cc', fin: '#f08030', tip: '#ffc87a', eye: '#ffe08a', aura: '#ffd86a' }),
    P('tasusu', 'taj', 4, 'Ganges River Dolphin', 'Cá Heo Sông Hằng', [60, 100], { art: 'tasusu', top: '#5c5a6c', body: '#9b96a4', belly: '#f0d8d4', fin: '#6e6a7a', tip: '#a8a2b0', aura: '#a8c8d8' }, { ph: ['dawn', 'dusk', 'day'], or: { wx: ['fog', 'rain'] } }),
    P('tangoc', 'taj', 5, 'Moonlit Marble Fish', 'Cá Cẩm Thạch Ánh Trăng', [12, 45], { art: 'tamarble', kind: 'koi', top: '#a4b0d8', body: '#f6f8ff', belly: '#ffffff', fin: '#cfdcff', tip: '#ffffff', veil: 0.95, eye: '#7ac8ff', er: 0.022, fx: 'sparkle', sz: 1.3, aura: '#dfe8ff' }, { ph: ['night'], wx: ['clear', 'fog', 'lantern', 'firefly', 'wind', 'meteor'] }, { pool: 19 }),
    P('tachien', 'taj', 5, 'Goonch, the River Giant', 'Cá Chiên Khổng Lồ Goonch', [40, 110], { art: 'tagoonch', top: '#4a3416', body: '#b8893e', belly: '#f8e6b8', fin: '#7a5420', tip: '#e8b458', spots: '#2a1a0c', eye: '#ffd23a', fx: 'splash', sz: 1.5, aura: '#ffcf7a' }, { wx: ['rain', 'storm'], or: { ph: ['dawn', 'dusk'] } }, { pool: 21 }),
    P('tamakara', 'taj', 6, 'Makara, Guardian of the River', 'Thần Thú Makara', [2500, 8000], { art: 'tamakara', top: '#0c4658', body: '#1f9a98', belly: '#f4e6b0', fin: '#e8a02a', tip: '#ffe89a', scales: '#0a4450', gild: '#7af0d0', eye: '#ffc83a', fx: 'waves', sz: 2.6, aura: '#ffd27a' }, null, { sk: 'wave' }),

    // ---- Iceland: the glacier lagoon
    P('iccapelin', 'iceland', 1, 'Capelin', 'Cá Trứng', [0.01, 0.05], { art: 'wild', s: 'capelin', top: '#3f6a4e', body: '#b8d0c8', belly: '#ffffff', fin: '#9ab8a8', tip: '#e0f0e8', eye: '#ffffff' }),
    P('icherring', 'iceland', 1, 'Atlantic Herring', 'Cá Trích Đại Tây Dương', [0.1, 0.6], { art: 'wild', s: 'herring', top: '#163c78', body: '#b4cae4', belly: '#ffffff', fin: '#6a84a8', tip: '#b8c8dc', eye: '#ffffff' }),
    P('icgai', 'iceland', 1, 'Three-spined Stickleback', 'Cá Gai Ba Ngạnh', [0.005, 0.02], { art: 'icstickle', top: '#3a5a4a', body: '#a8b89a', belly: '#f4f4e4', fin: '#c8d8b0', tip: '#eef6dc' }),
    P('ichaddock', 'iceland', 1, 'Haddock', 'Cá Tuyết Chấm Đen', [0.5, 4], { art: 'wild', s: 'haddock', top: '#4c4258', body: '#b4acc0', belly: '#ffffff', fin: '#5e566c', tip: '#a098b0', eye: '#ffffff' }),
    P('icbonsao', 'iceland', 1, 'European Plaice', 'Cá Bơn Sao', [0.3, 3], { art: 'icplaice', top: '#5e4a2c', body: '#9a7c4a', belly: '#b8985e', fin: '#80663c', tip: '#b8985e', eye: '#ffd86a' }),
    P('icsand', 'iceland', 1, 'Sand Eel', 'Cá Lươn Cát', [0.01, 0.06], { art: 'wild', s: 'sandeel', top: '#5e8a5a', body: '#c8dcc0', belly: '#ffffff', fin: '#a8c0a0', tip: '#e8f4e0', eye: '#ffffff' }, { ph: ['day', 'dawn', 'dusk'] }),
    P('icchar', 'iceland', 2, 'Arctic Char', 'Cá Hồi Chấm Bắc Cực', [0.5, 5], { art: 'wild', s: 'char', top: '#2c4640', body: '#6f8a74', belly: '#ff6a32', fin: '#f05a30', tip: '#ff8a5a', eye: '#ffe08a' }),
    P('iccod', 'iceland', 2, 'Atlantic Cod', 'Cá Tuyết Đại Tây Dương', [2, 20], { art: 'wild', s: 'cod', top: '#5c5a2c', body: '#b4a864', belly: '#fffbe8', fin: '#7c7038', tip: '#c0b070', eye: '#ffe9a8' }),
    P('iclump', 'iceland', 2, 'Lumpfish', 'Cá Vây Tròn', [0.5, 5], { art: 'iclump', top: '#3a5664', body: '#6e9494', belly: '#ff8a5a', fin: '#f07a4a', tip: '#ffc09a' }),
    P('icredfish', 'iceland', 2, 'Golden Redfish', 'Cá Quân Đỏ', [0.5, 4], { art: 'wild', s: 'redfish', top: '#c42a18', body: '#ff5e38', belly: '#ffd0b4', fin: '#ee4426', tip: '#ff9a72', eye: '#ffd86a' }, { ph: ['night', 'dusk'], or: { wx: ['clear', 'fog', 'rain'] } }),
    P('icjumper', 'iceland', 2, 'Woolly Jumper Fish', 'Cá Áo Len Iceland', [0.2, 1.6], { art: 'icjumper', top: '#7a8aa0', body: '#c4d0de', belly: '#eef4fa', fin: '#e0565a', tip: '#ffd8d0', face: 'sleepy' }),
    P('icpuffin', 'iceland', 3, 'Puffin Fish', 'Cá Hải Âu Cổ Rụt', [0.4, 2.5], { art: 'icpuffin', top: '#10141f', body: '#2c3448', belly: '#ffffff', fin: '#ff8a2a', tip: '#ffc88a' }, { ph: ['day', 'dawn', 'dusk'] }),
    P('icwolf', 'iceland', 3, 'Atlantic Wolffish', 'Cá Sói Đại Tây Dương', [3, 18], { art: 'wild', s: 'wolf', top: '#33425c', body: '#7488a0', belly: '#b8c4d0', fin: '#46587a', tip: '#8a9cb8', eye: '#ffd86a' }),
    P('icberg', 'iceland', 3, 'Little Iceberg Fish', 'Cá Tảng Băng Trôi', [0.5, 6], { art: 'icberg', top: '#2a8ac8', body: '#8edcf8', belly: '#ffffff', fin: '#5ac0f0', tip: '#e8faff', aura: '#a8e8ff' }, { wx: ['snow', 'fog', 'clear', 'aurora', 'wind'] }),
    P('icgeyser', 'iceland', 3, 'Geyser Fish', 'Cá Mạch Nước Phun', [0.5, 5], { art: 'icgeyser', top: '#c8743a', body: '#f4b878', belly: '#ffe8c8', fin: '#3ab8d8', tip: '#c8f8ff', face: 'wow', iris: '#2a8ab8' }),
    P('icshark', 'iceland', 4, 'Greenland Shark', 'Cá Mập Greenland', [200, 900], { art: 'icshark', top: '#3c3a42', body: '#78747c', belly: '#a8a4a4', fin: '#504c56', tip: '#6e6a74', eye: '#b8ffd8' }, { ph: ['night', 'dusk'], or: { wx: ['fog', 'storm', 'snow'] } }),
    P('icviking', 'iceland', 4, 'Viking Fish', 'Cá Viking', [4, 24], { art: 'icviking', top: '#2a5a8a', body: '#6aa8d8', belly: '#e0f2ff', fin: '#c83a3a', tip: '#ffd8a0', face: 'happy', aura: '#a8c8f0' }),
    P('iclava', 'iceland', 4, 'Lava Fish', 'Cá Dung Nham', [5, 30], { art: 'iclava', kind: 'barb', fat: 0.86, top: '#1a1216', body: '#3a2a30', belly: '#6a3a34', fin: '#ff5a1a', tip: '#ffe08a', eye: '#ffd23a', aura: '#ff7a3a' }, { ph: ['night', 'dusk', 'dawn'], or: { wx: ['storm', 'wind', 'clear'] } }),
    P('icofug', 'iceland', 5, 'Öfuguggi, the Backward Trout', 'Cá Vây Ngược Öfuguggi', [15, 60], { art: 'icofug', top: '#0a0c14', body: '#262b3c', belly: '#c8283a', fin: '#e0304a', tip: '#ffb0a0', spots: '#ffcf7a', eye: '#ff5a4a', fx: 'mist', sz: 1.4, aura: '#ff8a9a' }, { wx: ['fog', 'rain', 'storm', 'wind'], or: { ph: ['dawn', 'dusk'] } }, { pool: 19 }),
    P('icredwhale', 'iceland', 5, 'Rauðkembingur, the Red-crested Whale', 'Cá Voi Mào Đỏ Rauðkembingur', [80, 220], { art: 'icredwhale', top: '#3a2420', body: '#8a5a44', belly: '#ffc0b8', fin: '#4e2e28', tip: '#b88468', red: '#e8242e', eye: '#ffe08a', sz: 1.7, aura: '#7ee0c3' }, { wx: ['aurora', 'snow'], or: { ph: ['night'], wx: ['clear'] } }, { pool: 22 }),
    P('icworm', 'iceland', 6, 'Lagarfljót Worm', 'Đại Xà Lagarfljót', [4000, 12000], { art: 'icworm', top: '#5a8ac8', body: '#a8d6f6', belly: '#ffffff', fin: '#8fe3ff', tip: '#ffffff', sz: 2.6, aura: '#c8f0ff' }, null, { sk: 'quake' }),
  ];

  // ---------------------------------------------------------------- real species, by their field marks
  // o: outline [t, back, belly] from the snout (t 0) to the tail root (t 1), heights in body lengths.
  // x: [snout, tail root]. fins: [t0, t1, [[u, height], ...], side, { lean, rays, cut, col }]. tail: [shape, length, half height].
  // pec: [t, k, angle0, angle1, length]. pel: [t, length]. mouth: [tip k, end t, end k]. eye: [t, k, r].
  const WILD = {
    // small mouth under a blunt snout, big scales each with a reddish mark, reddish fins, high concave dorsal, forked tail
    rohu: { x: [-0.47, 0.3], o: [[0, 0.012, 0.012], [0.05, 0.055, 0.045], [0.18, 0.105, 0.085], [0.4, 0.15, 0.115], [0.65, 0.105, 0.08], [0.88, 0.048, 0.04], [1, 0.046, 0.04]], tail: ['fork', 0.23, 0.19],
      fins: [[0.36, 0.6, [[0, 0.06], [0.12, 0.17], [0.45, 0.1], [1, 0.055]], 1, { rays: 12, lean: 0.5, col: '#8a8078' }], [0.75, 0.87, [[0, 0.05], [0.25, 0.11], [1, 0.03]], -1, { rays: 6, lean: 0.6 }]],
      pec: [0.24, -0.72, 0.85, 0.2, 0.13], pel: [0.47, 0.11], mouth: [-0.55, 0.075, -0.95], lip: '#c88a7a', eye: [0.105, 0.22, 0.021], scales: { rows: 8, col: '#8a7a6a', mark: '#d8705a' }, barb: [[0.05, -0.9, -0.02, 0.045, 0.008]] },
    // enormous head, upturned mouth with a jutting lower jaw, deep body, dark fins, no barbels
    catla: { x: [-0.45, 0.29], o: [[0, 0.03, 0.03], [0.05, 0.085, 0.08], [0.18, 0.155, 0.135], [0.4, 0.22, 0.155], [0.66, 0.135, 0.1], [0.89, 0.058, 0.052], [1, 0.054, 0.05]], tail: ['fork', 0.24, 0.23],
      fins: [[0.4, 0.68, [[0, 0.07], [0.12, 0.18], [0.45, 0.1], [1, 0.05]], 1, { rays: 14, lean: 0.55 }], [0.74, 0.87, [[0, 0.06], [0.25, 0.13], [1, 0.04]], -1, { rays: 6, lean: 0.6 }]],
      pec: [0.32, -0.6, 0.85, 0.15, 0.19], pel: [0.47, 0.13], mouth: [0.72, 0.085, -0.62], jut: 1, lip: '#6a7480', eye: [0.15, -0.12, 0.022], gill: 0.33, scales: { rows: 9, col: '#5c6874', from: 0.34 } },
    // five blue stripes on gold that run on over tail and anal fin
    danio: { x: [-0.44, 0.31], o: [[0, 0.012, 0.012], [0.07, 0.046, 0.04], [0.32, 0.088, 0.09], [0.62, 0.075, 0.07], [0.9, 0.038, 0.036], [1, 0.036, 0.034]], tail: ['fork', 0.22, 0.13],
      fins: [[0.56, 0.72, [[0, 0.05], [0.3, 0.11], [1, 0.05]], 1, { rays: 6, lean: 0.6 }], [0.58, 0.85, [[0, 0.08], [0.2, 0.12], [1, 0.03]], -1, { rays: 9, lean: 0.5, stripes: '#22389c' }]],
      pec: [0.23, -0.2, 0.75, 0.2, 0.11], pel: [0.42, 0.07], mouth: [0.4, 0.045, -0.2], jut: 0.6, eye: [0.105, 0.08, 0.025], stripes: [[0.8, 0.52], [0.32, 0.04], [-0.17, -0.42], [-0.62, -0.8]], stripe: '#22389c', tailStripes: '#22389c', barb: [[0.03, -0.2, 0.0, 0.05, 0.005]] },
    // deep rosy body, big scales, black blotch before the tail, black-tipped fins
    barb: { x: [-0.42, 0.27], o: [[0, 0.012, 0.012], [0.07, 0.07, 0.058], [0.36, 0.195, 0.155], [0.62, 0.14, 0.115], [0.88, 0.055, 0.052], [1, 0.053, 0.05]], tail: ['fork', 0.22, 0.17],
      fins: [[0.4, 0.62, [[0, 0.08], [0.15, 0.18], [1, 0.06]], 1, { rays: 8, lean: 0.7, tipc: '#2a1a24' }], [0.7, 0.86, [[0, 0.07], [0.2, 0.13], [1, 0.05]], -1, { rays: 6, lean: 0.6, tipc: '#2a1a24' }]],
      pec: [0.27, -0.45, 0.85, 0.2, 0.11], pel: [0.46, 0.12], mouth: [0, 0.055, -0.3], eye: [0.125, 0.12, 0.028], scales: { rows: 7, col: '#b0503a', a: 0.7 }, blot: [[0.83, 0.0, 0.035, 0.032]] },
    // see-through: the backbone and the silver belly sac show; two dorsal fins, long anal fin, huge eye
    glass: { x: [-0.4, 0.26], o: [[0, 0.015, 0.015], [0.06, 0.055, 0.07], [0.22, 0.13, 0.14], [0.4, 0.17, 0.165], [0.68, 0.105, 0.11], [0.92, 0.04, 0.04], [1, 0.038, 0.038]], tail: ['fork', 0.21, 0.16], clear: 1,
      fins: [[0.3, 0.47, [[0, 0.1], [0.2, 0.16], [1, 0.02]], 1, { rays: 6, lean: 0.5, cut: 0.4 }], [0.49, 0.82, [[0, 0.09], [0.15, 0.12], [1, 0.04]], 1, { rays: 11, lean: 0.5 }], [0.5, 0.84, [[0, 0.09], [0.15, 0.12], [1, 0.04]], -1, { rays: 13, lean: 0.5 }]],
      pec: [0.3, -0.15, 0.7, 0.1, 0.11], pel: [0.36, 0.09], mouth: [0.3, 0.09, -0.35], jut: 0.6, eye: [0.15, 0.16, 0.042], gill: 0.27 },
    // flat head, eight whiskers, bare skin, one long dorsal down the whole back, long anal, round tail
    magur: { x: [-0.46, 0.38], o: [[0, 0.03, 0.03], [0.05, 0.052, 0.05], [0.18, 0.078, 0.082], [0.36, 0.09, 0.105], [0.7, 0.068, 0.07], [1, 0.032, 0.032]], tail: ['round', 0.13, 0.075],
      fins: [[0.27, 0.985, [[0, 0.03], [0.08, 0.075], [0.85, 0.07], [1, 0.03]], 1, { rays: 32, lean: 0.35, cut: 0.05 }], [0.48, 0.985, [[0, 0.03], [0.1, 0.06], [0.85, 0.055], [1, 0.03]], -1, { rays: 24, lean: 0.35, cut: 0.05 }]],
      pec: [0.2, -0.6, 1.0, 0.45, 0.12], pel: [0.44, 0.07], mouth: [-0.1, 0.09, -0.4], eye: [0.095, 0.48, 0.012], specks: '#e8dcd0',
      barb: [[0.025, 0.5, -0.13, -0.16, 0.011], [0.02, 0.1, -0.23, -0.02, 0.013], [0.035, -0.5, -0.15, 0.12, 0.011], [0.06, -0.8, -0.07, 0.15, 0.01]] },
    // golden oval, blue-black throat and front of the anal fin, thread feelers under the breast
    gourami: { x: [-0.38, 0.27], o: [[0, 0.015, 0.015], [0.08, 0.07, 0.08], [0.32, 0.165, 0.18], [0.62, 0.15, 0.155], [0.9, 0.062, 0.062], [1, 0.056, 0.056]], tail: ['trunc', 0.18, 0.12],
      fins: [[0.24, 0.95, [[0, 0.04], [0.3, 0.085], [0.8, 0.12], [1, 0.04]], 1, { rays: 18, lean: 0.35, cut: 0.1 }], [0.3, 0.96, [[0, 0.05], [0.4, 0.1], [0.8, 0.12], [1, 0.04]], -1, { rays: 20, lean: 0.35, cut: 0.1, col: '#ff9a2a', front: '#162a5e' }]],
      pec: [0.32, -0.1, 0.55, -0.15, 0.13], mouth: [0.35, 0.05, -0.05], jut: 0.5, eye: [0.13, 0.14, 0.03], scales: { rows: 11, col: '#d87a1a', a: 0.35 }, throat: '#162a5e', feel: '#ffa83a' },
    // four brown stripes, black spot behind the gill, long adipose fin, stiff spines, whiskers to the anal fin, forked tail
    tengara: { x: [-0.44, 0.31], o: [[0, 0.02, 0.018], [0.06, 0.055, 0.046], [0.22, 0.12, 0.078], [0.42, 0.115, 0.09], [0.7, 0.07, 0.065], [0.92, 0.04, 0.038], [1, 0.042, 0.04]], tail: ['fork', 0.23, 0.17],
      fins: [[0.24, 0.38, [[0, 0.12], [0.2, 0.19], [1, 0.07]], 1, { rays: 6, lean: 0.55, spine: 0.19 }], [0.46, 0.86, [[0, 0.01], [0.6, 0.055], [1, 0.03]], 1, { rays: 0, lean: 0.4, cut: 0 }], [0.66, 0.8, [[0, 0.06], [0.3, 0.09], [1, 0.03]], -1, { rays: 7, lean: 0.6 }]],
      pec: [0.23, -0.7, 0.8, 0.3, 0.15], pel: [0.52, 0.08], mouth: [-0.35, 0.08, -0.7], eye: [0.12, 0.28, 0.021], stripes: [[0.86, 0.6], [0.42, 0.16], [-0.02, -0.26], [-0.44, -0.62]], stripe: '#80602c', stripeA: 0.75, blot: [[0.275, 0.32, 0.024, 0.032]],
      barb: [[0.03, -0.2, 0.3, 0.17, 0.009], [0.02, 0.6, 0.03, -0.12, 0.007], [0.05, -0.8, 0.12, 0.13, 0.007], [0.035, -0.6, 0.02, 0.14, 0.007]] },
    // long head, thick lips, two pairs of barbels, very large golden scales, strong dorsal spine, orange fins
    mahseer: { x: [-0.48, 0.3], o: [[0, 0.016, 0.02], [0.06, 0.05, 0.052], [0.22, 0.1, 0.09], [0.4, 0.138, 0.108], [0.66, 0.092, 0.078], [0.88, 0.05, 0.045], [1, 0.05, 0.045]], tail: ['fork', 0.25, 0.22],
      fins: [[0.4, 0.57, [[0, 0.1], [0.15, 0.18], [0.6, 0.08], [1, 0.04]], 1, { rays: 9, lean: 0.55, spine: 0.18, col: '#c87a34' }], [0.74, 0.84, [[0, 0.09], [0.35, 0.14], [1, 0.04]], -1, { rays: 6, lean: 0.5 }]],
      pec: [0.26, -0.72, 0.8, 0.25, 0.15], pel: [0.46, 0.12], mouth: [-0.25, 0.1, -0.6], lip: '#ffc08a', thick: 1, eye: [0.13, 0.26, 0.02], gill: 0.25, scales: { rows: 5, col: '#8a5a10', a: 0.85, lit: 0.7, from: 0.26 }, barb: [[0.02, -0.4, -0.05, 0.09, 0.011], [0.09, -0.75, -0.02, 0.1, 0.011]], metal: 1 },

    // slim, olive back over silver, jutting jaw, one mid dorsal, small adipose, forked tail
    capelin: { x: [-0.47, 0.34], o: [[0, 0.008, 0.012], [0.06, 0.03, 0.034], [0.22, 0.052, 0.05], [0.5, 0.06, 0.055], [0.78, 0.045, 0.045], [0.94, 0.024, 0.024], [1, 0.026, 0.026]], tail: ['fork', 0.17, 0.12],
      fins: [[0.47, 0.6, [[0, 0.05], [0.25, 0.085], [1, 0.025]], 1, { rays: 7, lean: 0.6 }], [0.7, 0.9, [[0, 0.04], [0.4, 0.06], [1, 0.02]], -1, { rays: 10, lean: 0.5 }]], adi: 0.86,
      pec: [0.21, -0.65, 0.6, 0.15, 0.11], pel: [0.5, 0.07], mouth: [0.45, 0.1, -0.35], jut: 1, eye: [0.09, 0.18, 0.02], back: 0.36, line: ['rgba(255,255,255,.9)', 0.32, 0.22, 0] },
    // blue-green back, silver flanks of big loose scales, sharp keel, single mid dorsal, pelvics under it, deep fork
    herring: { x: [-0.46, 0.32], o: [[0, 0.01, 0.014], [0.07, 0.042, 0.052], [0.25, 0.078, 0.095], [0.48, 0.09, 0.115], [0.72, 0.062, 0.075], [0.93, 0.026, 0.026], [1, 0.028, 0.028]], tail: ['fork', 0.22, 0.18],
      fins: [[0.42, 0.58, [[0, 0.06], [0.2, 0.105], [1, 0.03]], 1, { rays: 9, lean: 0.55 }], [0.74, 0.9, [[0, 0.035], [0.3, 0.045], [1, 0.02]], -1, { rays: 9, lean: 0.4 }]],
      pec: [0.23, -0.8, 0.5, 0.1, 0.12], pel: [0.52, 0.06], mouth: [0.55, 0.08, -0.35], jut: 1, eye: [0.105, 0.14, 0.024], back: 0.3, scales: { rows: 8, col: '#7a96ba', a: 0.55, lit: 0.6 } },
    // black side line, "St Peter's thumbprint" over the breast fin, tall pointed first dorsal
    haddock: { x: [-0.46, 0.33], o: [[0, 0.018, 0.012], [0.06, 0.052, 0.045], [0.22, 0.11, 0.095], [0.4, 0.125, 0.105], [0.66, 0.078, 0.066], [0.92, 0.028, 0.026], [1, 0.028, 0.026]], tail: ['notch', 0.19, 0.15],
      fins: [[0.25, 0.4, [[0, 0.14], [0.14, 0.22], [0.5, 0.08], [1, 0.03]], 1, { rays: 8, lean: 0.45, cut: 0.1 }], [0.44, 0.65, [[0, 0.09], [0.2, 0.105], [1, 0.03]], 1, { rays: 10, lean: 0.5 }], [0.69, 0.87, [[0, 0.07], [0.2, 0.085], [1, 0.03]], 1, { rays: 9, lean: 0.5 }], [0.42, 0.64, [[0, 0.08], [0.2, 0.095], [1, 0.03]], -1, { rays: 10, lean: 0.5 }], [0.69, 0.87, [[0, 0.06], [0.2, 0.08], [1, 0.03]], -1, { rays: 9, lean: 0.5 }]],
      pec: [0.26, -0.2, 0.45, -0.05, 0.14], pel: [0.2, 0.08], mouth: [-0.4, 0.075, -0.7], eye: [0.1, 0.22, 0.028], line: ['#1c1626', 0.5, 0.25, 1], blot: [[0.315, 0.16, 0.036, 0.046]], barb: [[0.045, -0.95, 0.0, 0.03, 0.007]] },
    // sandy-green mottling, pale curved side line, chin barbel, three dorsals and two anals, square tail
    cod: { x: [-0.48, 0.34], o: [[0, 0.02, 0.018], [0.05, 0.062, 0.055], [0.19, 0.115, 0.115], [0.38, 0.13, 0.135], [0.64, 0.082, 0.078], [0.92, 0.032, 0.03], [1, 0.034, 0.032]], tail: ['trunc', 0.15, 0.11],
      fins: [[0.27, 0.43, [[0, 0.09], [0.35, 0.135], [1, 0.04]], 1, { rays: 9, lean: 0.45 }], [0.46, 0.67, [[0, 0.09], [0.25, 0.12], [1, 0.035]], 1, { rays: 11, lean: 0.45 }], [0.7, 0.88, [[0, 0.07], [0.25, 0.095], [1, 0.03]], 1, { rays: 9, lean: 0.45 }], [0.48, 0.67, [[0, 0.08], [0.25, 0.105], [1, 0.03]], -1, { rays: 10, lean: 0.45 }], [0.7, 0.88, [[0, 0.06], [0.25, 0.085], [1, 0.03]], -1, { rays: 9, lean: 0.45 }]],
      pec: [0.26, -0.15, 0.4, -0.15, 0.14], pel: [0.2, 0.1], mouth: [-0.15, 0.115, -0.5], eye: [0.11, 0.38, 0.024], line: ['#fffbe0', 0.52, 0.05, 1], mottle: '#6a5a20', barb: [[0.05, -0.95, -0.012, 0.075, 0.012]] },
    // a ribbon of a fish: pointed jutting jaw, low dorsal nearly the whole length, small fork
    sandeel: { x: [-0.5, 0.4], o: [[0, 0.004, 0.01], [0.07, 0.022, 0.026], [0.2, 0.034, 0.034], [0.55, 0.037, 0.037], [0.85, 0.027, 0.027], [1, 0.014, 0.014]], tail: ['fork', 0.1, 0.065],
      fins: [[0.24, 0.95, [[0, 0.02], [0.1, 0.034], [0.9, 0.032], [1, 0.01]], 1, { rays: 38, lean: 0.4, cut: 0.05 }], [0.62, 0.95, [[0, 0.02], [0.15, 0.03], [0.85, 0.028], [1, 0.01]], -1, { rays: 18, lean: 0.4, cut: 0.05 }]],
      pec: [0.17, -0.5, 0.45, 0.1, 0.07], mouth: [0.4, 0.08, -0.2], jut: 1.3, eye: [0.085, 0.12, 0.013], back: 0.25, line: ['rgba(255,255,255,.9)', 0.18, 0.06, 0] },
    // trout build with adipose fin; pale spots on dark; orange belly; ivory leading edge on every lower fin
    char: { x: [-0.47, 0.33], o: [[0, 0.014, 0.014], [0.06, 0.045, 0.042], [0.2, 0.088, 0.08], [0.42, 0.112, 0.105], [0.68, 0.078, 0.072], [0.9, 0.04, 0.038], [1, 0.042, 0.04]], tail: ['notch', 0.17, 0.14],
      fins: [[0.43, 0.58, [[0, 0.08], [0.25, 0.12], [1, 0.05]], 1, { rays: 9, lean: 0.55, col: '#4e665a' }], [0.72, 0.83, [[0, 0.08], [0.25, 0.11], [1, 0.035]], -1, { rays: 7, lean: 0.6, edge: '#ffffff' }]], adi: 0.83,
      pec: [0.23, -0.72, 0.75, 0.25, 0.14], pel: [0.52, 0.1], edge: '#ffffff', mouth: [-0.05, 0.14, -0.4], eye: [0.105, 0.2, 0.021], pale: '#ffd8b8', belly: 1 },
    // bright red, spiny back fin, very large eye, bony knob on the lower jaw, spines on the gill cover
    redfish: { x: [-0.43, 0.29], o: [[0, 0.02, 0.03], [0.06, 0.06, 0.07], [0.24, 0.155, 0.135], [0.42, 0.17, 0.145], [0.68, 0.11, 0.095], [0.91, 0.046, 0.044], [1, 0.046, 0.044]], tail: ['notch', 0.18, 0.14],
      fins: [[0.25, 0.62, [[0, 0.06], [0.25, 0.115], [1, 0.05]], 1, { rays: 13, lean: 0.4, cut: 0.55 }], [0.63, 0.86, [[0, 0.09], [0.3, 0.13], [1, 0.04]], 1, { rays: 9, lean: 0.5 }], [0.67, 0.83, [[0, 0.1], [0.25, 0.13], [1, 0.05]], -1, { rays: 7, lean: 0.55 }]],
      pec: [0.32, -0.32, 0.75, -0.1, 0.19], pel: [0.37, 0.13], mouth: [0.42, 0.13, -0.45], jut: 1.1, eye: [0.165, 0.32, 0.045], gill: 0.3, scales: { rows: 12, col: '#d8341a', a: 0.4 }, bands: '#b82416', opsp: 1 },
    // blunt head full of canine teeth, dark bars, one back fin from nape to tail, fan breast fins, no pelvics, tiny round tail
    wolf: { x: [-0.47, 0.43], o: [[0, 0.06, 0.05], [0.04, 0.105, 0.085], [0.14, 0.135, 0.115], [0.3, 0.128, 0.13], [0.6, 0.075, 0.07], [0.88, 0.033, 0.03], [1, 0.024, 0.024]], tail: ['round', 0.09, 0.055],
      fins: [[0.17, 0.985, [[0, 0.05], [0.08, 0.085], [0.7, 0.07], [1, 0.02]], 1, { rays: 40, lean: 0.4, cut: 0.06 }], [0.42, 0.985, [[0, 0.03], [0.1, 0.05], [0.7, 0.045], [1, 0.02]], -1, { rays: 26, lean: 0.4, cut: 0.06 }]],
      pec: [0.225, -0.5, 1.15, -0.15, 0.2], mouth: [-0.2, 0.13, -0.42], wolf: 1, eye: [0.1, 0.52, 0.021], bars: '#1e2a42', gill: 0.2 },
  };

  // ================================================================ beasts
  const art = k => {
    const { spine, at, off, strip, flesh, shine, scales, fan, veil, ridge, spikes, dot, lamp, line, poly, eye, fangs, sparks, prof, through, paddle, rgba, shade, face, noble, PAINT, flat } = k;
    const lg = (c, x0, y0, x1, y1, ...s) => {
      const g = c.createLinearGradient(x0, y0, x1, y1);
      s.forEach(([o, col]) => g.addColorStop(o, col));
      return g;
    };
    const rg = (c, x, y, r, ...s) => {
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      s.forEach(([o, col]) => g.addColorStop(o, col));
      return g;
    };
    const clipBody = (c, S, fn) => {
      c.save();
      strip(c, S, -1, 1);
      c.clip();
      fn();
      c.restore();
    };
    // a smooth curve through [t, v] knots
    const curve = (tab, j, t) => {
      let i = 0;
      while (i < tab.length - 2 && t > tab[i + 1][0]) i++;
      const [p, q] = [tab[i], tab[i + 1]];
      const h = q[0] - p[0];
      const u = Math.max(0, Math.min(1, (t - p[0]) / h));
      const sl = a => {
        const l = tab[Math.max(0, a - 1)];
        const r = tab[Math.min(tab.length - 1, a + 1)];
        return (r[j] - l[j]) / (r[0] - l[0]);
      };
      const u2 = u * u;
      const u3 = u2 * u;
      return (2 * u3 - 3 * u2 + 1) * p[j] + (u3 - 2 * u2 + u) * h * sl(i) + (3 * u2 - 2 * u3) * q[j] + (u3 - u2) * h * sl(i + 1);
    };
    // a straight body from separate back and belly lines; works with every strip, ridge and scale painter
    const bodyOf = ([x0, x1], o, n = 110) => Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1);
      const a = Math.max(0.004, curve(o, 1, t));
      const b = Math.max(0.004, curve(o, 2, t));
      return { t, x: x0 + (x1 - x0) * t, y: (b - a) / 2, w: (a + b) / 2, tx: 1, ty: 0, nx: 0, ny: -1 };
    });
    function tailFin(c, e, [shape, len, hh], col, tip) {
      const x = e.x - 0.015;
      const inner = { fork: 0.4, notch: 0.82, trunc: 0.98, round: 1 }[shape];
      const g = lg(c, x, 0, x + len, 0, [0, col], [0.45, col], [1, tip]);
      if (shape === 'round') {
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, e.y - e.w * 0.95);
        c.bezierCurveTo(x + len * 0.4, e.y - hh * 1.2, x + len * 1.05, e.y - hh * 0.95, x + len, e.y);
        c.bezierCurveTo(x + len * 1.05, e.y + hh * 0.95, x + len * 0.4, e.y + hh * 1.2, x, e.y + e.w * 0.95);
        c.fill();
      } else [-1, 1].forEach(d => {
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x, e.y + d * e.w * 0.95);
        c.quadraticCurveTo(x + len * 0.5, e.y + d * hh * 0.62, x + len, e.y + d * hh);
        c.quadraticCurveTo(x + len * (shape === 'fork' ? 0.66 : inner + 0.05), e.y + d * hh * 0.45, x + len * inner, e.y);
        c.lineTo(x, e.y - d * 0.002);
        c.fill();
      });
      c.strokeStyle = 'rgba(255,255,255,.32)';
      c.lineWidth = 0.0045;
      for (let i = -5; i <= 5; i++) {
        const v = i / 5;
        const l = shape === 'round' ? 0.94 - 0.12 * v * v : inner + (0.96 - inner) * Math.pow(Math.abs(v), shape === 'fork' ? 0.75 : 1);
        c.beginPath();
        c.moveTo(x + 0.01, e.y + v * e.w * 0.7);
        c.quadraticCurveTo(x + len * l * 0.5, e.y + v * hh * 0.5, x + len * l, e.y + v * hh * (shape === 'round' ? 0.8 : 0.93));
        c.stroke();
      }
    }
    // a real species, field mark by field mark (WILD above)
    function wild(c, sp) {
      const f = WILD[sp.s];
      const S = bodyOf(f.x, f.o);
      const e = S[S.length - 1];
      const pt = (t, q) => off(at(S, t), q);
      tailFin(c, e, f.tail, sp.fin, sp.tip);
      if (f.tailStripes) [-0.62, 0, 0.62].forEach(v => line(c, f.tailStripes, 0.013, e.x + 0.01, e.y + v * 0.02, e.x + 0.09, e.y + v * 0.06, e.x + 0.09 + Math.abs(v) * 0.12, e.y + v * 0.16));
      f.fins.forEach(([a, b, h, sd, o]) => {
        const hh = u => Math.max(0, curve(h, 1, u));
        ridge(c, S, a, b, hh, o.col || sp.fin, { side: sd, rays: o.rays || 1, ray: o.rays ? 0.3 : 0, lean: o.lean, cut: o.cut == null ? 0.12 : o.cut, tip: o.tipc || sp.tip });
        if (o.front) ridge(c, S, a, a + (b - a) * 0.45, u => hh(u * 0.45) * 0.98, o.front, { side: sd, rays: 5, lean: o.lean, cut: 0.05, tip: '#3a55a0' });
        if (o.stripes) [0.35, 0.72].forEach(q => {
          c.strokeStyle = o.stripes;
          c.lineWidth = 0.012;
          c.beginPath();
          for (let i = 0; i <= 12; i++) {
            const p = at(S, a + ((b - a) * i) / 12);
            const [x, y] = off(p, sd);
            const v = hh(i / 12) * q;
            c.lineTo(x + v * o.lean, y - sd * v);
          }
          c.stroke();
        });
        const [x, y] = pt(a, sd * 0.9);
        if (o.spine) poly(c, shade(o.col || sp.fin, 0.7), x - 0.01, y, x + o.spine * o.lean, y - sd * o.spine, x + 0.016, y);
        if (o.edge) line(c, o.edge, 0.011, x, y, x + hh(0.12) * 0.3, y - sd * hh(0.12) * 0.6, x + hh(0.22) * o.lean + (b - a) * 0.15, y - sd * hh(0.22));
      });
      if (f.adi) {
        const [x, y] = pt(f.adi, 0.8);
        c.fillStyle = sp.s === 'char' ? '#4e665a' : sp.fin;
        c.beginPath();
        c.moveTo(x - 0.018, y + 0.006);
        c.bezierCurveTo(x - 0.005, y - 0.05, x + 0.04, y - 0.065, x + 0.052, y - 0.045);
        c.bezierCurveTo(x + 0.05, y - 0.025, x + 0.028, y - 0.015, x + 0.022, y + 0.006);
        c.fill();
      }
      const lower = (t, l, a0, a1, q, col) => {
        const [x, y] = pt(t, q);
        fan(c, x, y, a0, a1, l, col, { n: 6, tip: sp.tip, notch: 0.06, root: l * 0.16, ta: 0.95 });
        if (f.edge) line(c, f.edge, 0.011, x, y + 0.004, x + Math.cos(a0) * l * 0.5, y + Math.sin(a0) * l * 0.52, x + Math.cos(a0) * l * 0.98, y + Math.sin(a0) * l * 0.98);
      };
      if (f.pel) lower(f.pel[0], f.pel[1], 1.25, 0.5, -0.86, sp.fin);
      if (f.feel) [[0.34, 0.17], [0.31, 0.12]].forEach(([t, l]) => line(c, f.feel, 0.008, ...pt(t, -0.9), -0.12, 0.3, -0.02 + l, 0.33 + l * 0.2));

      // body
      if (f.clear && !flat()) {
        c.globalAlpha = 0.5;
        flesh(c, S, sp);
        c.globalAlpha = 1;
        line(c, '#a8c0a8', 0.013, ...pt(0.24, 0.15), 0, -0.004, ...pt(0.99, 0));
        c.strokeStyle = 'rgba(120,150,130,.6)';
        c.lineWidth = 0.005;
        for (let i = 0; i < 18; i++) {
          const t = 0.3 + i * 0.037;
          [0.75, -0.7].forEach(q => {
            c.beginPath();
            c.moveTo(...pt(t, 0.03));
            c.lineTo(...pt(t + 0.045, q));
            c.stroke();
          });
        }
        const [gx, gy] = pt(0.31, -0.42);
        dot(c, gx, gy, 0.085, 0.07, '#f8fcff');
        dot(c, gx - 0.01, gy + 0.012, 0.07, 0.048, '#c4d4e4');
        dot(c, gx - 0.02, gy - 0.02, 0.04, 0.016, '#ffffff');
        strip(c, S, 0.12, 0.03, 0.3, 0.99);
        c.fillStyle = 'rgba(255,255,255,.8)';
        c.fill();
      } else flesh(c, S, sp);
      clipBody(c, S, () => {
        if (f.belly) for (let i = 0; i < 4; i++) {
          strip(c, S, -0.3 - i * 0.09, -1, 0.1, 1);
          c.fillStyle = rgba(sp.belly, 0.34);
          c.fill();
        }
        if (f.back != null) {
          strip(c, S, 1, f.back);
          c.fillStyle = rgba(sp.top, 0.72);
          c.fill();
        }
        if (f.throat) {
          for (let i = 0; i < 4; i++) {
            const [x, y] = pt(0.2 + i * 0.05, -0.85 + i * 0.03);
            dot(c, x, y, 0.13 - i * 0.015, 0.09 - i * 0.008, rgba(f.throat, 0.55));
          }
        }
        if (f.stripes) f.stripes.forEach(([a, b]) => {
          strip(c, S, a, b, 0.2, 1);
          c.fillStyle = rgba(f.stripe, f.stripeA || 0.92);
          c.fill();
        });
        if (f.mottle) for (let i = 0; i < 95; i++) {
          const [x, y] = pt(0.06 + ((i * 37) % 92) / 100, -0.3 + ((i * 53) % 126) / 100);
          const r = 0.007 + (i % 4) * 0.003;
          dot(c, x, y, r * 1.3, r, rgba(i % 5 ? f.mottle : '#e8dc9a', 0.5));
        }
        if (f.bands) [[0.3, 0.035], [0.5, 0.045], [0.7, 0.035]].forEach(([t, w]) => {
          for (let j = 0; j < 3; j++) {
            strip(c, S, 0.0 + j * 0.14, 1, t - w + j * 0.008, t + w - j * 0.008);
            c.fillStyle = rgba(f.bands, 0.17);
            c.fill();
          }
        });
        if (f.bars) for (let i = 0; i < 11; i++) {
          const t = 0.2 + i * 0.072;
          for (let j = 0; j < 3; j++) {
            strip(c, S, -0.35 + j * 0.16, 1, t - 0.017 + j * 0.003, t + 0.017 - j * 0.003 + (i % 2) * 0.005);
            c.fillStyle = rgba(f.bars, 0.3);
            c.fill();
          }
        }
      });
      if (f.scales) scales(c, S, f.scales.col, { t0: f.scales.from || 0.22, t1: 0.98, rows: f.scales.rows, a: f.scales.a || 0.55, lit: f.scales.lit || 0.35, fill: f.scales.mark || '' });
      if (f.pale) for (let i = 0; i < 34; i++) {
        const [x, y] = pt(0.22 + ((i * 37) % 75) / 100, -0.25 + ((i * 53) % 108) / 100);
        dot(c, x, y, 0.0075 + (i % 3) * 0.002, 0.007 + (i % 3) * 0.002, rgba(f.pale, 0.9));
      }
      if (f.specks) for (let i = 0; i < 40; i++) dot(c, ...pt(0.2 + ((i * 37) % 78) / 100, -0.5 + ((i * 53) % 130) / 100), 0.0045, 0.0045, rgba(f.specks, 0.65));
      if (f.line) {
        const [col, k0, k1, wide] = f.line;
        c.strokeStyle = col;
        c.lineWidth = wide ? 0.013 : 0.009;
        c.beginPath();
        for (let i = 0; i <= 40; i++) {
          const u = i / 40;
          c.lineTo(...pt(0.21 + u * 0.78, k1 + (k0 - k1) * Math.pow(1 - u, 1.6)));
        }
        c.stroke();
      }
      (f.blot || []).forEach(([t, q, rx, ry]) => {
        const [x, y] = pt(t, q);
        dot(c, x, y, rx * 1.25, ry * 1.25, 'rgba(24,18,34,.35)');
        dot(c, x, y, rx, ry, 'rgba(20,14,28,.88)');
      });
      if (!f.clear) shine(c, S, f.metal ? 0.6 : 0.4, 0.07, 0.86);

      // head
      const gt = f.gill || 0.225;
      const g0 = pt(gt - 0.03, 0.7);
      const g1 = pt(gt - 0.035, -0.82);
      const gm = pt(gt + 0.045, -0.1);
      line(c, rgba('#1a1420', 0.42), 0.0085, ...g0, ...gm, ...g1);
      line(c, 'rgba(255,255,255,.3)', 0.005, g0[0] - 0.012, g0[1] + 0.004, gm[0] - 0.012, gm[1], g1[0] - 0.012, g1[1]);
      if (f.opsp) [0.45, 0.15, -0.15].forEach(q => {
        const [x, y] = pt(gt + 0.008, q);
        poly(c, '#b82416', x - 0.02, y - 0.011, x + 0.024, y, x - 0.02, y + 0.011);
      });
      const [mk, mt, me] = f.mouth;
      const m0 = pt(0, mk);
      const m1 = pt(mt, me);
      if (f.jut) {
        // the lower jaw sticks out past the upper
        c.fillStyle = shade(sp.body, 0.92);
        c.beginPath();
        c.moveTo(m0[0] + 0.01, m0[1] - 0.006);
        c.quadraticCurveTo(m0[0] - 0.034 * f.jut, m0[1] - 0.012, m0[0] - 0.018 * f.jut, m0[1] + 0.018);
        c.quadraticCurveTo(m0[0] + 0.01, m1[1] + 0.022, ...pt(mt + 0.02, -0.93));
        c.lineTo(...m1);
        c.fill();
      }
      if (f.wolf) {
        // jaws that crush whelks: thick lips, canines like tusks
        c.fillStyle = '#4a1620';
        c.beginPath();
        c.moveTo(m0[0] - 0.012, m0[1] - 0.01);
        c.quadraticCurveTo(m0[0] + 0.05, m0[1] - 0.005, ...m1);
        c.quadraticCurveTo(m0[0] + 0.05, m1[1] + 0.03, m0[0] + 0.002, m0[1] + 0.048);
        c.fill();
        line(c, shade(sp.body, 0.75), 0.022, m0[0] - 0.008, m0[1] - 0.012, m0[0] + 0.05, m0[1] - 0.012, m1[0], m1[1] - 0.002);
        fangs(c, m0[0] - 0.014, m0[1] - 0.004, m0[0] + 0.075, m0[1] + 0.004, 4, 0.04, 1, 0);
        fangs(c, m0[0] - 0.004, m0[1] + 0.05, m0[0] + 0.075, m0[1] + 0.045, 4, 0.036, -1, 1);
        line(c, shade(sp.body, 0.88), 0.022, m0[0], m0[1] + 0.055, m0[0] + 0.05, m1[1] + 0.036, m1[0] + 0.01, m1[1] + 0.012);
      } else {
        if (f.lip) line(c, f.lip, f.thick ? 0.026 : 0.016, m0[0] + 0.004, m0[1], (m0[0] + m1[0]) / 2, Math.max(m0[1], m1[1]) + 0.004, ...m1);
        line(c, 'rgba(40,24,34,.75)', 0.008, m0[0] - (f.jut ? 0.014 * f.jut : 0), m0[1] + (f.jut ? 0 : 0.001), (m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2 + 0.006, ...m1);
      }
      const [et, ek, er] = f.eye;
      eye(c, ...pt(et, ek), er, sp.eye);
      (f.barb || []).forEach(([t, q, dx, dy, w]) => {
        const [x, y] = pt(t, q);
        const col = shade(sp.top, sp.s === 'tengara' ? 1.1 : 1);
        line(c, col, w, x, y, x + dx * 0.55 - dy * 0.15, y + dy * 0.75 + Math.abs(dx) * 0.05, x + dx, y + dy);
      });
      // breast fin over the flank
      const [pt0, pk, a0, a1, pl] = f.pec;
      lower(pt0, pl, a0, a1, pk, sp.fin);
    }

    // ------------------------------------------------ Taj Mahal
    const heartTail = (c, x, y, sp) => [-1, 1].forEach(d => {
      c.save();
      c.translate(x, y);
      c.rotate(d * 0.5);
      c.fillStyle = lg(c, 0, 0, 0.24, 0, [0, sp.fin], [1, sp.tip]);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(0.08, -0.12, 0.25, -0.1, 0.24, 0.01);
      c.bezierCurveTo(0.22, 0.09, 0.08, 0.07, 0, 0);
      c.fill();
      c.restore();
    });
    // the body noble() paints, so that inlay and cracks follow it
    const SHAPE = { koi: [[0, 0.004], [0.05, 0.052], [0.16, 0.105], [0.36, 0.14], [0.62, 0.105], [0.86, 0.045], [1, 0.034]], barb: [[0, 0.006], [0.05, 0.075], [0.16, 0.15], [0.38, 0.195], [0.62, 0.145], [0.86, 0.06], [1, 0.045]], moon: [[0, 0.004], [0.06, 0.07], [0.2, 0.155], [0.4, 0.185], [0.62, 0.13], [0.86, 0.045], [1, 0.03]] };
    const nobleS = sp => {
      const bend = sp.arch != null ? sp.arch : sp.kind === 'barb' ? 0.012 : 0.05;
      return spine(t => [-0.44 + t * 0.8, 0.015 + bend * Math.sin(t * Math.PI * 1.5 + 0.4), prof(SHAPE[sp.kind], t) * (sp.fat || 1)]);
    };
    // the tyre-track eel: fleshy trunk on the snout, loose spines, back and belly fins that run into the tail
    function taeel(c, sp) {
      const S = through([[-0.6, 0.075, 0.012], [-0.52, 0.055, 0.032], [-0.42, 0.02, 0.05], [-0.25, -0.05, 0.062], [-0.04, -0.045, 0.066], [0.16, 0.04, 0.062], [0.36, 0.07, 0.048], [0.54, 0.0, 0.028], [0.62, -0.05, 0.012]], 130);
      const fin = u => 0.058 * Math.sin(Math.PI * (0.12 + u * 0.7)) + 0.012;
      ridge(c, S, 0.56, 1, fin, sp.fin, { rays: 26, tip: sp.tip, cut: 0.05, lean: 0.4 });
      ridge(c, S, 0.58, 1, fin, sp.fin, { side: -1, rays: 24, tip: sp.tip, cut: 0.05, lean: 0.4 });
      const e = S[S.length - 1];
      fan(c, e.x - 0.01, e.y, -1.25, 0.65, 0.075, sp.fin, { n: 6, tip: sp.tip, notch: 0.05 });
      spikes(c, S, 0.22, 0.54, 17, () => 0.036, '#7a5228', { w: 0.007, tip: '#ffe8b8', lean: 0.8 });
      flesh(c, S, sp);
      clipBody(c, S, () => {
        [[0.34, 0.017], [-0.3, 0.013]].forEach(([q, w]) => {
          c.strokeStyle = '#3e2410';
          c.lineWidth = w;
          c.lineJoin = 'round';
          c.beginPath();
          for (let i = 0; i <= 38; i++) c.lineTo(...off(at(S, 0.13 + i * 0.0225), q + (i % 2 ? 0.27 : -0.27)));
          c.stroke();
        });
        line(c, '#3e2410', 0.013, ...off(at(S, 0.03), 0.1), ...off(at(S, 0.08), 0.2), ...off(at(S, 0.14), 0.15));
      });
      shine(c, S, 0.35, 0.08, 0.92);
      // trunk with two little nostril tubes
      const m = S[0];
      line(c, sp.top, 0.021, m.x + 0.02, m.y - 0.006, m.x - 0.03, m.y + 0.005, m.x - 0.055, m.y + 0.04);
      line(c, sp.body, 0.01, m.x + 0.02, m.y - 0.006, m.x - 0.03, m.y + 0.005, m.x - 0.055, m.y + 0.04);
      line(c, 'rgba(50,26,10,.8)', 0.008, m.x + 0.004, m.y + 0.014, m.x + 0.04, m.y + 0.018, m.x + 0.075, m.y + 0.008);
      eye(c, ...off(at(S, 0.095), 0.22), 0.016, sp.eye);
      const [px, py] = off(at(S, 0.2), -0.35);
      fan(c, px, py, 1.0, 0.0, 0.085, sp.fin, { n: 6, tip: sp.tip, notch: 0.05 });
    }
    function tamango(c) {
      const body = () => {
        c.beginPath();
        c.moveTo(-0.3, 0.02);
        c.bezierCurveTo(-0.32, -0.2, -0.12, -0.3, 0.08, -0.25);
        c.bezierCurveTo(0.28, -0.2, 0.34, -0.06, 0.3, 0.05);
        c.bezierCurveTo(0.24, 0.17, 0.06, 0.27, -0.1, 0.25);
        c.bezierCurveTo(-0.24, 0.23, -0.29, 0.14, -0.3, 0.02);
        c.closePath();
      };
      const leaf = (x, y, a, l, w, tip) => {
        c.save();
        c.translate(x, y);
        c.rotate(a);
        c.fillStyle = lg(c, 0, 0, l, 0, [0, '#2f7a34'], [1, tip]);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(l * 0.45, -w, l, 0);
        c.quadraticCurveTo(l * 0.45, w, 0, 0);
        c.fill();
        line(c, 'rgba(240,255,200,.6)', 0.007, 0.02, 0, l * 0.5, -0.005, l * 0.9, 0);
        c.restore();
      };
      leaf(0.27, 0, -0.42, 0.34, 0.09, '#6ac04a');
      leaf(0.27, 0, 0.42, 0.3, 0.09, '#6ac04a');
      leaf(0.27, 0, 0, 0.25, 0.08, '#a8d86a');
      line(c, '#6a4420', 0.022, 0.04, -0.235, 0.05, -0.3, 0.09, -0.32);
      body();
      c.fillStyle = lg(c, -0.2, -0.25, 0.22, 0.22, [0, '#ff6a3a'], [0.35, '#ff9e2e'], [0.7, '#ffcb3a'], [1, '#c8cc4a']);
      c.fill();
      c.save();
      body();
      c.clip();
      dot(c, 0.16, -0.24, 0.2, 0.13, 'rgba(232,60,60,.45)');
      dot(c, 0.1, 0.26, 0.24, 0.1, 'rgba(120,170,40,.35)');
      for (let i = 0; i < 20; i++) dot(c, ((i * 37) % 28) / 100, -0.2 + ((i * 23) % 38) / 100, 0.006, 0.006, 'rgba(255,250,200,.6)');
      c.restore();
      leaf(0.05, -0.28, 3.5, 0.22, 0.055, '#6ac04a');
      c.save();
      c.rotate(-0.5);
      dot(c, -0.06, -0.21, 0.09, 0.024, 'rgba(255,255,255,.6)');
      c.restore();
      leaf(0.06, 0.08, 0.45, 0.14, 0.05, '#a8d86a');
      face(c, 'happy', -0.12, 0.02, 1, '#7a3a10');
    }
    function tamarigold(c, sp) {
      // ruffled petals, ring on ring, with the face in the heart of the flower
      heartTail(c, 0.29, 0, sp);
      [[0.33, 22, '#e8621a', '#ff8a2a'], [0.285, 19, '#f07a1e', '#ffa032'], [0.24, 16, '#ff9426', '#ffb83e']].forEach(([r, n, a, b], q) => {
        for (let i = 0; i < n; i++) {
          c.save();
          c.rotate((i / n) * TAU + q * 0.17);
          c.fillStyle = lg(c, r * 0.6, 0, r, 0, [0, a], [1, b]);
          c.beginPath();
          c.moveTo(r * 0.5, 0);
          c.bezierCurveTo(r * 0.7, -0.05, r * 0.95, -0.06, r, -0.022);
          c.lineTo(r * 0.94, 0);
          c.lineTo(r, 0.022);
          c.bezierCurveTo(r * 0.95, 0.06, r * 0.7, 0.05, r * 0.5, 0);
          c.fill();
          line(c, 'rgba(160,40,0,.28)', 0.005, r * 0.6, 0, r * 0.75, 0.004, r * 0.92, 0);
          c.restore();
        }
      });
      dot(c, -0.01, 0.005, 0.185, 0.17, rg(c, -0.05, -0.05, 0.22, [0, '#ffe07a'], [0.7, '#ffc23a'], [1, '#f79a24']));
      face(c, sp.face, -0.03, 0.0, 0.92, '#7a3a10');
      [0.5, -0.4].forEach((a, i) => {
        c.save();
        c.translate(0.16, i ? -0.17 : 0.18);
        c.rotate(a);
        dot(c, 0.06, 0, 0.09, 0.034, '#4aa040');
        line(c, 'rgba(230,255,190,.6)', 0.005, -0.01, 0, 0.06, 0, 0.13, 0);
        c.restore();
      });
    }
    function taknife(c, sp) {
      // humped back, one tiny plume, an anal fin from throat to tail, gold bars on the back, plain dark spots by the tail
      const S = through([[-0.54, -0.02, 0.014], [-0.46, -0.02, 0.045], [-0.33, -0.045, 0.09], [-0.12, -0.075, 0.15], [0.12, -0.04, 0.12], [0.36, 0.01, 0.06], [0.58, 0.05, 0.018]], 100);
      ridge(c, S, 0.33, 1, u => 0.095 * Math.sin(Math.PI * (0.2 + u * 0.66)) + 0.014, sp.fin, { side: -1, rays: 40, tip: sp.tip, cut: 0.05, lean: 0.35 });
      fan(c, 0.565, 0.05, -0.9, 0.9, 0.07, sp.fin, { n: 5, tip: sp.tip, notch: 0.05 });
      fan(c, 0.02, -0.2, -1.6, -0.85, 0.14, sp.fin, { n: 5, tip: sp.tip });
      flesh(c, S, sp);
      clipBody(c, S, () => {
        for (let i = 0; i < 13; i++) {
          const t = 0.34 + i * 0.043;
          line(c, 'rgba(246,226,150,.75)', 0.013, ...off(at(S, t), 1), ...off(at(S, t + 0.012), 0.6), ...off(at(S, t + 0.006), 0.28));
        }
      });
      scales(c, S, '#6a7888', { rows: 14, a: 0.25, lit: 0.25, t0: 0.26 });
      [[0.72, -0.5, 0.013], [0.775, -0.45, 0.015], [0.83, -0.4, 0.015], [0.88, -0.35, 0.014], [0.925, -0.3, 0.012], [0.8, 0.0, 0.01], [0.86, 0.05, 0.01]].forEach(([t, q, r]) => dot(c, ...off(at(S, t), q), r, r, '#1c2028'));
      shine(c, S, 0.5, 0.1, 0.8);
      const m = S[0];
      line(c, '#3a4456', 0.01, m.x - 0.002, m.y + 0.004, m.x + 0.08, m.y + 0.01, m.x + 0.135, m.y + 0.045);
      line(c, 'rgba(50,60,80,.5)', 0.008, -0.335, -0.115, -0.27, -0.03, -0.32, 0.045);
      fan(c, -0.25, 0.0, 0.7, -0.05, 0.12, sp.fin, { n: 6, tip: sp.tip, notch: 0.06 });
      eye(c, -0.44, -0.035, 0.022, '#ffd86a');
    }
    // the blind river dolphin (beasts.js)
    const tasusu = (c, sp) => PAINT.dolphin(c, { ...sp, kind: 'susu' });
    function tadiya(c, sp) {
      // a clay oil lamp: spout in front, painted dots, the flame above
      heartTail(c, 0.3, 0.03, sp);
      const bowl = () => {
        c.beginPath();
        c.moveTo(-0.42, -0.1);
        c.bezierCurveTo(-0.3, -0.05, 0.2, -0.05, 0.33, -0.09);
        c.bezierCurveTo(0.37, 0.12, 0.2, 0.29, -0.02, 0.29);
        c.bezierCurveTo(-0.22, 0.29, -0.31, 0.12, -0.42, -0.1);
        c.closePath();
      };
      lamp(c, -0.05, -0.22, 0.3, '#ffa83a');
      [[0.085, 0.27, '#ff7a1a'], [0.06, 0.2, '#ffb52e'], [0.034, 0.12, '#fff6c0']].forEach(([w, l, col]) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(-0.06, -0.08);
        c.bezierCurveTo(-0.06 - w * 1.5, -0.14, -0.06 - w * 0.5, -0.12 - l * 0.6, -0.035, -0.1 - l);
        c.bezierCurveTo(-0.03 + w * 0.8, -0.1 - l * 0.6, -0.06 + w * 1.5, -0.13, -0.06, -0.08);
        c.fill();
      });
      bowl();
      c.fillStyle = lg(c, 0, -0.1, 0, 0.29, [0, sp.body], [0.5, '#c25f2e'], [1, sp.top]);
      c.fill();
      c.save();
      bowl();
      c.clip();
      for (let i = 0; i < 10; i++) {
        dot(c, -0.3 + i * 0.075, -0.018 + 0.012 * Math.sin(i), 0.013, 0.013, i % 2 ? '#fff0c0' : '#ffd23a');
        poly(c, '#ffe6a0', -0.26 + i * 0.07, 0.245, -0.23 + i * 0.07, 0.2, -0.2 + i * 0.07, 0.245);
      }
      c.restore();
      line(c, '#f4a468', 0.032, -0.41, -0.1, -0.05, -0.045, 0.33, -0.09);
      face(c, sp.face, -0.1, 0.09, 0.95, sp.iris);
      fan(c, 0.13, 0.12, 0.9, 0.0, 0.13, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
      sparks(c, [[-0.42, -0.26, 0.03], [0.28, -0.27, 0.034], [0.12, -0.34, 0.022]], '#ffd27a');
    }
    function tasamosa(c, sp) {
      heartTail(c, 0.24, 0.12, sp);
      [-0.45, 0.35].forEach(a => {
        c.save();
        c.translate(0.02, -0.26);
        c.rotate(a);
        dot(c, 0, -0.055, 0.034, 0.075, '#58b84e');
        line(c, '#c8f0a0', 0.006, 0, 0, 0, -0.05, 0, -0.11);
        c.restore();
      });
      const tri = () => {
        c.beginPath();
        c.moveTo(-0.035, -0.29);
        c.quadraticCurveTo(0.02, -0.33, 0.065, -0.27);
        c.bezierCurveTo(0.15, -0.1, 0.25, 0.04, 0.35, 0.18);
        c.quadraticCurveTo(0.375, 0.255, 0.29, 0.265);
        c.quadraticCurveTo(0, 0.31, -0.31, 0.265);
        c.quadraticCurveTo(-0.4, 0.25, -0.35, 0.18);
        c.bezierCurveTo(-0.24, 0.04, -0.13, -0.12, -0.035, -0.29);
        c.closePath();
      };
      tri();
      c.fillStyle = lg(c, -0.2, -0.3, 0.2, 0.3, [0, '#ffd88a'], [0.5, sp.body], [1, '#c47a26']);
      c.fill();
      c.save();
      tri();
      c.clip();
      for (let i = 0; i < 26; i++) dot(c, -0.3 + ((i * 43) % 64) / 100, -0.2 + ((i * 29) % 45) / 100, 0.012 + (i % 3) * 0.006, 0.01 + (i % 3) * 0.004, i % 2 ? 'rgba(180,96,24,.28)' : 'rgba(255,244,200,.4)');
      line(c, 'rgba(150,80,20,.45)', 0.014, 0.03, -0.27, 0.1, 0.0, 0.05, 0.28);
      c.restore();
      // the crimped seam
      for (let i = 0; i < 13; i++) {
        const u = i / 12;
        dot(c, -0.33 + u * 0.65, 0.255 + 0.022 * Math.sin(u * Math.PI), 0.034, 0.026, i % 2 ? '#e8a448' : '#f8c878');
        line(c, 'rgba(140,74,20,.55)', 0.007, -0.32 + u * 0.65, 0.235, -0.315 + u * 0.65, 0.26, -0.33 + u * 0.65, 0.285);
      }
      line(c, 'rgba(255,255,255,.55)', 0.02, -0.27, 0.09, -0.18, -0.05, -0.1, -0.16);
      face(c, 'happy', -0.07, 0.07, 1, '#5a2a10');
      dot(c, 0.16, 0.13, 0.06, 0.036, '#58b84e');
    }
    function tasari(c, sp) {
      noble(c, sp);
      const S = nobleS(sp);
      clipBody(c, S, () => {
        // a gold border, paisley and dots woven in silk
        strip(c, S, -0.62, -0.95, 0.24, 1);
        c.fillStyle = '#12a08e';
        c.fill();
        [-0.6, -0.96].forEach(q => {
          strip(c, S, q + 0.03, q - 0.03, 0.24, 1);
          c.fillStyle = '#ffd25a';
          c.fill();
        });
        for (let i = 0; i < 13; i++) dot(c, ...off(at(S, 0.27 + i * 0.056), -0.78), 0.011, 0.011, '#ffe79a');
        [[0.34, 0.3], [0.5, 0.45], [0.5, -0.12], [0.64, 0.12], [0.78, 0.35], [0.36, -0.3]].forEach(([t, q], i) => {
          c.save();
          c.translate(...off(at(S, t), q));
          c.rotate(i * 0.7);
          c.fillStyle = '#ffd25a';
          c.beginPath();
          c.moveTo(0.005, 0.034);
          c.bezierCurveTo(-0.045, 0.03, -0.034, -0.035, 0.012, -0.05);
          c.bezierCurveTo(-0.005, -0.02, 0.04, 0.0, 0.005, 0.034);
          c.fill();
          dot(c, -0.004, 0.006, 0.01, 0.012, '#c8186a');
          c.restore();
        });
      });
      [0.92, 0.955].forEach(t => {
        const p = at(S, t);
        line(c, '#ffd25a', 0.013, ...off(p, 1.1), ...off(p, 0), ...off(p, -1.1));
      });
      sparks(c, [[0.1, -0.33, 0.026], [-0.5, -0.2, 0.028], [0.62, 0.28, 0.03]], '#ffe08a');
    }
    // one eye feather of a peacock's train, root at the origin, along +x
    function plume(c, l, z) {
      c.fillStyle = lg(c, 0, 0, l, 0, [0, '#0c5f54'], [0.6, '#1fa06a'], [1, '#c0d44a']);
      c.beginPath();
      c.moveTo(0, -0.012);
      c.bezierCurveTo(l * 0.4, -0.045 * z, l * 0.82, -0.095 * z, l + 0.045 * z, 0);
      c.bezierCurveTo(l * 0.82, 0.095 * z, l * 0.4, 0.045 * z, 0, 0.012);
      c.fill();
      c.strokeStyle = 'rgba(230,255,170,.4)';
      c.lineWidth = 0.004;
      c.beginPath();
      for (let i = 0; i < 9; i++) {
        const q = l * (0.28 + i * 0.075);
        const v = (0.025 + i * 0.0035) * z;
        c.moveTo(q + 0.03, -v);
        c.lineTo(q, 0);
        c.lineTo(q + 0.03, v);
      }
      c.stroke();
      [[0.052, 0.047, '#e8b84a'], [0.042, 0.038, '#2ac8b8'], [0.028, 0.027, '#1a2a9a']].forEach(([a, b, col], i) => dot(c, l - i * 0.004, 0, a * z, b * z, col));
      dot(c, l - 0.016 * z, -0.008 * z, 0.007 * z, 0.007 * z, '#ffffff');
    }
    function tapeacock(c, sp) {
      const fansOf = (list, l, z) => list.forEach(a => {
        c.save();
        c.translate(0.02, 0.02);
        c.rotate(a);
        plume(c, l - Math.abs(a + 0.12) * 0.17, z);
        c.restore();
      });
      fansOf([-0.7, -0.51, -0.32, -0.13, 0.06, 0.25, 0.43], 0.67, 0.95);
      fansOf([-0.6, -0.4, -0.2, 0.0, 0.2, 0.38], 0.46, 0.85);
      // the peacock's thin neck, white cheek stripes, beak and fan crest on a scaled fish body
      const S = through([[-0.5, -0.19, 0.045], [-0.455, -0.17, 0.052], [-0.4, -0.09, 0.05], [-0.32, 0.01, 0.075], [-0.15, 0.055, 0.13], [0.05, 0.04, 0.105], [0.2, 0.02, 0.05]], 100);
      for (let i = 0; i < 6; i++) {
        const a = -2.1 + i * 0.27;
        const x = -0.47 + Math.cos(a) * 0.15;
        const y = -0.215 + Math.sin(a) * 0.15;
        line(c, '#0f6a8a', 0.007, -0.47, -0.215, -0.47 + Math.cos(a) * 0.08, -0.215 + Math.sin(a) * 0.08, x, y);
        dot(c, x, y, 0.018, 0.018, '#2ad8c8');
        dot(c, x, y, 0.009, 0.009, '#1a3ac0');
      }
      ridge(c, S, 0.55, 0.82, u => 0.09 * Math.sin(Math.PI * (0.25 + u * 0.7)), '#0f9a7a', { tip: '#a8f0a0', side: -1, rays: 7 });
      flesh(c, S, sp);
      scales(c, S, '#0a2a7a', { t0: 0.2, rows: 7, a: 0.5, lit: 0.6, fill: '#5af0e0' });
      shine(c, S, 0.45, 0.05, 0.8);
      dot(c, -0.49, -0.188, 0.055, 0.047, rg(c, -0.5, -0.21, 0.08, [0, '#4aa8ff'], [1, '#1448b0']));
      poly(c, '#e8dcc0', -0.53, -0.205, -0.61, -0.165, -0.53, -0.16);
      poly(c, '#b8a888', -0.53, -0.18, -0.6, -0.166, -0.53, -0.16);
      line(c, '#ffffff', 0.012, -0.525, -0.212, -0.495, -0.225, -0.46, -0.208);
      line(c, '#ffffff', 0.013, -0.51, -0.168, -0.485, -0.158, -0.46, -0.172);
      eye(c, -0.495, -0.193, 0.013, '#6a4a1a');
      fan(c, -0.15, 0.07, 1.1, 0.1, 0.17, '#b8783a', { n: 6, tip: '#ffd86a', ta: 1 });
    }
    function inlay(c, x, y, r, rot) {
      // pietra dura: a flower of carnelian and lapis on jade leaves
      c.save();
      c.translate(x, y);
      c.rotate(rot);
      c.scale(r, r);
      line(c, '#2a8a5a', 0.14, 0, 0, 0.9, 0.5, 1.7, 0.1);
      line(c, '#2a8a5a', 0.14, 0, 0, -0.8, 0.7, -1.7, 0.4);
      [[1.0, 0.75, 0.4], [1.55, -0.2, -0.5], [-1.0, 0.95, -0.4], [-1.5, 0.05, 0.6]].forEach(([a, b, q]) => {
        c.save();
        c.translate(a, b);
        c.rotate(q);
        dot(c, 0, 0, 0.42, 0.17, '#3aa86a');
        c.restore();
      });
      for (let i = 0; i < 6; i++) dot(c, Math.cos(i * 1.047) * 0.55, Math.sin(i * 1.047) * 0.55, 0.36, 0.36, i % 2 ? '#e0483a' : '#f0705a');
      for (let i = 0; i < 6; i++) dot(c, Math.cos(i * 1.047 + 0.52) * 0.4, Math.sin(i * 1.047 + 0.52) * 0.4, 0.15, 0.15, '#2a5ad0');
      dot(c, 0, 0, 0.26, 0.26, '#ffcf4a');
      dot(c, 1.8, 0.05, 0.22, 0.22, '#2a5ad0');
      dot(c, -1.8, 0.4, 0.22, 0.22, '#2a5ad0');
      c.restore();
    }
    function tamarble(c, sp) {
      lamp(c, 0.02, -0.02, 0.42, '#cfe0ff');
      noble(c, sp);
      const S = nobleS(sp);
      clipBody(c, S, () => {
        // grey veins of the stone
        [[0.22, 0.6, 0.5, 0.1], [0.45, 0.9, 0.62, -0.2], [0.6, 0.2, 0.9, 0.4], [0.3, -0.4, 0.55, -0.8]].forEach(([a, b, d, e]) => {
          const p = off(at(S, a), b);
          const q = off(at(S, d), e);
          line(c, 'rgba(130,146,196,.45)', 0.006, p[0], p[1], (p[0] + q[0]) / 2 + 0.03, (p[1] + q[1]) / 2 - 0.02, q[0], q[1]);
        });
      });
      [[0.38, 0.12, 0.05, -0.1], [0.6, 0.1, 0.038, 0.1], [0.77, 0.12, 0.026, 0.2]].forEach(([t, q, r, a]) => inlay(c, ...off(at(S, t), q), r, a));
      // gilt collar and a little marble dome for a crown
      const p = at(S, 0.225);
      line(c, '#e8b04a', 0.018, ...off(p, 0.98), p.x + p.w * 0.45, p.y, ...off(p, -0.98));
      for (let i = 0; i < 6; i++) {
        const v = 0.8 - i * 0.32;
        dot(c, p.x + p.w * 0.23 * (1 - v * v), p.y - v * p.w, 0.008, 0.008, i % 2 ? '#2a5ad0' : '#e0483a');
      }
      const [x, y] = off(at(S, 0.17), 0.9);
      c.save();
      c.translate(x + 0.005, y + 0.014);
      c.rotate(-0.32);
      c.fillStyle = '#c8d2f0';
      c.fillRect(-0.055, -0.03, 0.11, 0.035);
      line(c, '#e8b04a', 0.01, 0, -0.12, 0, -0.16, 0, -0.195);
      dot(c, 0, -0.165, 0.012, 0.012, '#ffd86a');
      c.fillStyle = lg(c, -0.06, 0, 0.06, 0, [0, '#e4ebff'], [0.35, '#ffffff'], [1, '#a0aedc']);
      c.beginPath();
      c.moveTo(-0.045, -0.03);
      c.bezierCurveTo(-0.082, -0.07, -0.05, -0.112, 0, -0.142);
      c.bezierCurveTo(0.05, -0.112, 0.082, -0.07, 0.045, -0.03);
      c.fill();
      line(c, '#e8b04a', 0.01, -0.06, -0.03, 0, -0.026, 0.06, -0.03);
      c.restore();
    }
    // Bagarius: flat broad head, mouth slung below, bare warty skin, dark saddles, threads on every fin tip
    function tagoonch(c, sp) {
      const S = through([[-0.54, 0.04, 0.03], [-0.47, 0.03, 0.082], [-0.34, 0.01, 0.12], [-0.14, -0.005, 0.135], [0.1, 0.0, 0.092], [0.3, 0.02, 0.05], [0.46, 0.025, 0.034]], 110);
      const e = S[S.length - 1];
      [-1, 1].forEach(d => {
        c.fillStyle = lg(c, e.x, e.y, 0.7, e.y + d * 0.26, [0, sp.fin], [1, sp.tip]);
        c.beginPath();
        c.moveTo(e.x - 0.03, e.y - d * 0.015);
        c.quadraticCurveTo(e.x + 0.08, e.y + d * 0.06, 0.6, d * 0.26);
        c.quadraticCurveTo(0.68, d * 0.33, 0.76, d * 0.35);
        c.quadraticCurveTo(0.64, d * 0.22, 0.565, d * 0.09);
        c.quadraticCurveTo(e.x + 0.06, e.y + d * 0.02, e.x, e.y);
        c.fill();
        dot(c, 0.565, d * 0.155, 0.035, 0.028, 'rgba(42,26,12,.55)');
      });
      fan(c, -0.24, 0.1, 1.5, 0.75, 0.2, shade(sp.fin, 0.6), { n: 6, tip: sp.fin });
      const [dx, dy] = off(at(S, 0.38), 0.85);
      c.fillStyle = lg(c, dx, dy, dx + 0.12, dy - 0.24, [0, sp.fin], [1, sp.tip]);
      c.beginPath();
      c.moveTo(dx - 0.06, dy + 0.015);
      c.quadraticCurveTo(dx - 0.02, dy - 0.15, dx + 0.06, dy - 0.2);
      c.quadraticCurveTo(dx + 0.15, dy - 0.23, dx + 0.28, dy - 0.17);
      c.quadraticCurveTo(dx + 0.12, dy - 0.15, dx + 0.12, dy + 0.02);
      c.fill();
      dot(c, dx + 0.04, dy - 0.075, 0.05, 0.025, 'rgba(42,26,12,.5)');
      line(c, '#f8e0a0', 0.016, dx - 0.055, dy + 0.01, dx - 0.02, dy - 0.14, dx + 0.06, dy - 0.2);
      ridge(c, S, 0.68, 0.86, u => 0.06 * Math.sin(Math.PI * (0.2 + u * 0.7)), sp.fin, { rays: 1, ray: 0, tip: sp.tip });
      ridge(c, S, 0.66, 0.82, u => 0.1 * (1 - u * 0.5), sp.fin, { side: -1, rays: 6, tip: sp.tip });
      const pv = off(at(S, 0.52), -0.8);
      fan(c, pv[0], pv[1], 1.25, 0.5, 0.12, sp.fin, { n: 5, tip: sp.tip });
      flesh(c, S, sp);
      clipBody(c, S, () => {
        [[0.38, 0.1], [0.62, 0.085], [0.84, 0.055]].forEach(([t, r]) => {
          const [x, y] = off(at(S, t), 0.6);
          for (let j = 0; j < 5; j++) dot(c, x + 0.02 * Math.cos(j * 1.9), y + 0.03 * Math.sin(j * 1.9), r * (0.9 - j * 0.1), r * (1.1 - j * 0.1), rgba(sp.spots, 0.3));
        });
        for (let i = 0; i < 70; i++) {
          const [x, y] = off(at(S, 0.05 + ((i * 41) % 92) / 100), -0.5 + ((i * 29) % 145) / 100);
          const r = 0.005 + (i % 4) * 0.0028;
          dot(c, x, y, r, r * 0.8, i % 3 ? rgba(sp.spots, 0.5) : 'rgba(255,226,150,.5)');
        }
      });
      shine(c, S, 0.35, 0.08, 0.9);
      // the wide mouth under the snout, all needles
      c.fillStyle = '#4a0e14';
      c.beginPath();
      c.moveTo(-0.555, 0.058);
      c.quadraticCurveTo(-0.44, 0.07, -0.335, 0.095);
      c.quadraticCurveTo(-0.42, 0.165, -0.52, 0.135);
      c.quadraticCurveTo(-0.56, 0.11, -0.555, 0.058);
      c.fill();
      fangs(c, -0.545, 0.064, -0.36, 0.09, 11, 0.032, 1, 2);
      line(c, shade(sp.body, 0.85), 0.03, -0.54, 0.125, -0.45, 0.18, -0.335, 0.105);
      fangs(c, -0.525, 0.13, -0.38, 0.132, 10, 0.028, -1, 3);
      line(c, sp.top, 0.02, -0.565, 0.05, -0.45, 0.055, -0.335, 0.09);
      // four pairs of barbels: the great ones broad as straps
      [[-0.545, 0.04, -0.66, -0.06, -0.76, 0.12, 0.028], [-0.47, 0.14, -0.56, 0.24, -0.68, 0.29, 0.018], [-0.42, 0.155, -0.44, 0.27, -0.53, 0.35, 0.016], [-0.555, 0.02, -0.6, -0.03, -0.6, -0.1, 0.012]].forEach(([a, b, x1, y1, x2, y2, w]) => {
        line(c, shade(sp.top, 0.9), w, a, b, x1, y1, x2, y2);
        line(c, sp.body, w * 0.45, a, b, x1, y1, x2, y2);
      });
      eye(c, -0.37, -0.075, 0.014, sp.eye, true, shade(sp.top, 0.7));
      const [gx, gy] = off(at(S, 0.27), -0.6);
      fan(c, gx, gy, 1.3, 0.3, 0.24, sp.fin, { n: 8, tip: sp.tip, notch: 0.2, root: 0.035, ta: 1 });
      line(c, '#f8e0a0', 0.014, gx, gy, gx + 0.03, gy + 0.12, gx + 0.065, gy + 0.23);
    }
    // the Makara as temple carvers give it: elephant's trunk, crocodile's jaws, boar's tusk and ear, lion's paws, the body of a
    // fish, the tail of a peacock
    function tamakara(c, sp) {
      const gold = '#ffce54';
      const S = through([[-0.3, -0.06, 0.125], [-0.17, 0.02, 0.16], [0.0, 0.075, 0.172], [0.18, 0.05, 0.145], [0.33, -0.03, 0.1], [0.45, -0.1, 0.064], [0.53, -0.13, 0.048]], 120);
      const e = S[S.length - 1];
      [[-1.75, 0.2], [-1.3, 0.21], [-0.85, 0.21], [-0.4, 0.21], [0.05, 0.21], [0.5, 0.22], [0.95, 0.22], [1.4, 0.2]].forEach(([a, l]) => {
        c.save();
        c.translate(e.x - 0.03, e.y);
        c.rotate(a);
        plume(c, l, 0.85);
        c.restore();
      });
      // a lion's foreleg: heavy shoulder, wrist tuft, broad paw with claws
      const paw = (p, s, dim) => {
        const q = col => (dim ? shade(col, 0.6) : col);
        c.save();
        c.translate(...off(p, -0.5));
        c.scale(s, s);
        line(c, q('#a8781e'), 0.5, 0.05, -0.05, 0.2, 0.4, 0.0, 0.72);
        line(c, q('#eab650'), 0.4, 0.05, -0.05, 0.2, 0.4, 0.0, 0.72);
        line(c, q('#eab650'), 0.3, 0.0, 0.72, -0.08, 0.95, -0.2, 1.0);
        [[0.22, 0.5, 0.6, 0.62], [0.2, 0.62, 0.52, 0.86]].forEach(([a, b, x, y]) => line(c, q('#c8641e'), 0.1, a, b, (a + x) / 2 + 0.1, b, x, y));
        [-0.42, -0.24, -0.06, 0.1].forEach((x, i) => {
          dot(c, x, 1.06, 0.13, 0.13, q('#a8781e'));
          dot(c, x, 1.04, 0.115, 0.115, q('#f4c868'));
          poly(c, '#fffdf2', x - 0.08, 1.08 + (i % 2) * 0.01, x - 0.12, 1.28, x + 0.01, 1.13);
        });
        c.restore();
      };
      paw(at(S, 0.27), 0.17, 1);
      paw(at(S, 0.64), 0.135, 1);
      ridge(c, S, 0.12, 0.93, u => 0.13 * Math.sin(Math.PI * (0.2 + u * 0.66)), sp.fin, { rays: 17, tip: '#fff0b0', cut: 0.42, lean: 0.85, ta: 1 });
      flesh(c, S, sp);
      scales(c, S, sp.scales, { t0: 0.16, t1: 0.99, rows: 9, a: 0.75, lit: 0.55, fill: sp.gild });
      c.strokeStyle = 'rgba(150,110,40,.5)';
      c.lineWidth = 0.007;
      for (let i = 14; i < 100; i += 5) {
        c.beginPath();
        c.moveTo(...off(S[i], -0.52));
        c.quadraticCurveTo(...off(S[i + 2], -0.75), ...off(S[i + 1], -1));
        c.stroke();
      }
      shine(c, S, 0.4, 0.14, 0.9);
      // a jewelled girdle
      [0.5, 0.56].forEach(t => {
        const p = at(S, t);
        line(c, '#a86a14', 0.024, ...off(p, 0.99), p.x + p.w * 0.35, p.y, ...off(p, -0.99));
        line(c, gold, 0.014, ...off(p, 0.99), p.x + p.w * 0.35, p.y, ...off(p, -0.99));
      });
      for (let i = 0; i < 5; i++) {
        const v = 0.7 - i * 0.35;
        const p = at(S, 0.53);
        dot(c, p.x + p.w * 0.175 * (1 - v * v), p.y - v * p.w, 0.013, 0.013, ['#ff4a5a', '#ffffff', '#4a8aff'][i % 3]);
      }
      paw(at(S, 0.2), 0.2);
      paw(at(S, 0.57), 0.155);
      // curled mane, carved like temple stone
      [[-0.1, -0.19, 0.062, 2.6], [-0.075, -0.065, 0.066, 2.8], [-0.1, 0.06, 0.064, 3.2], [-0.155, 0.17, 0.056, 3.4]].forEach(([x, y, r, a]) => [[0.5, '#a8621a'], [0.31, gold]].forEach(([w, col]) => {
        c.strokeStyle = col;
        c.lineWidth = w * r;
        c.beginPath();
        for (let i = 0; i <= 26; i++) {
          const u = i / 26;
          const q = r * (1 - u * 0.86);
          c.lineTo(x + Math.cos(a + u * 8.2) * q, y + Math.sin(a + u * 8.2) * q);
        }
        c.stroke();
      }));
      // boar's ear, pricked, with a tuft
      [[0, '#0f6a70'], [1, '#e8967a']].forEach(([i, col]) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(-0.255 + i * 0.012, -0.17);
        c.quadraticCurveTo(-0.27 + i * 0.018, -0.3 + i * 0.04, -0.13 - i * 0.018, -0.37 + i * 0.045);
        c.quadraticCurveTo(-0.12 - i * 0.022, -0.24 + i * 0.01, -0.17 - i * 0.014, -0.13 - i * 0.012);
        c.fill();
      });
      // mouth, lower jaw
      c.fillStyle = lg(c, -0.2, 0, -0.62, 0.1, [0, '#ff7a3a'], [0.35, '#8a1220'], [1, '#4a0614']);
      c.beginPath();
      c.moveTo(-0.6, -0.045);
      c.lineTo(-0.24, 0.0);
      c.lineTo(-0.27, 0.13);
      c.lineTo(-0.6, 0.17);
      c.fill();
      line(c, '#ff8a9a', 0.036, -0.26, 0.09, -0.4, 0.05, -0.51, 0.115);
      c.fillStyle = lg(c, 0, 0.08, 0, 0.23, [0, sp.body], [0.6, '#7ac8a8'], [1, sp.belly]);
      c.beginPath();
      c.moveTo(-0.2, 0.03);
      c.bezierCurveTo(-0.3, 0.12, -0.44, 0.13, -0.6, 0.135);
      c.bezierCurveTo(-0.665, 0.125, -0.68, 0.17, -0.63, 0.195);
      c.bezierCurveTo(-0.5, 0.24, -0.3, 0.24, -0.19, 0.14);
      c.closePath();
      c.fill();
      for (let i = 0; i < 9; i++) dot(c, -0.58 + i * 0.038, 0.185 + (i % 2) * 0.014, 0.011, 0.008, 'rgba(10,68,80,.45)');
      fangs(c, -0.625, 0.14, -0.3, 0.115, 8, 0.05, -1, 0);
      // skull and trunk in one sweep
      const T = through([[-0.31, -0.115, 0.098], [-0.42, -0.105, 0.077], [-0.53, -0.105, 0.06], [-0.63, -0.14, 0.049], [-0.69, -0.215, 0.041], [-0.68, -0.3, 0.034], [-0.615, -0.335, 0.027], [-0.565, -0.29, 0.021], [-0.59, -0.255, 0.014]], 100);
      flesh(c, T, sp);
      dot(c, -0.295, -0.11, 0.122, 0.112, rg(c, -0.33, -0.17, 0.2, [0, '#4ac8bc'], [0.55, sp.body], [1, sp.top]));
      c.strokeStyle = 'rgba(6,50,64,.55)';
      c.lineWidth = 0.007;
      for (let i = 34; i < 96; i += 5) {
        c.beginPath();
        c.moveTo(...off(T[i], 0.95));
        c.quadraticCurveTo(...off(T[i - 2], 0), ...off(T[i], -0.95));
        c.stroke();
      }
      shine(c, T, 0.5, 0.05, 0.85, 0.5);
      fangs(c, -0.6, -0.05, -0.25, -0.005, 9, 0.055, 1, 1);
      line(c, '#0a3a48', 0.013, -0.61, -0.055, -0.45, -0.035, -0.22, 0.0);
      // tusk with a gold ring
      c.fillStyle = lg(c, -0.42, 0, -0.7, -0.02, [0, '#f0d8a0'], [0.4, '#fffdf2'], [1, '#ffffff']);
      c.beginPath();
      c.moveTo(-0.42, -0.065);
      c.bezierCurveTo(-0.5, 0.055, -0.64, 0.075, -0.745, -0.045);
      c.bezierCurveTo(-0.64, 0.02, -0.54, -0.005, -0.475, -0.09);
      c.closePath();
      c.fill();
      line(c, '#a86a14', 0.024, -0.425, -0.035, -0.455, -0.055, -0.49, -0.065);
      line(c, gold, 0.014, -0.425, -0.035, -0.455, -0.055, -0.49, -0.065);
      // diadem
      c.save();
      c.translate(-0.335, -0.215);
      c.rotate(-0.12);
      poly(c, lg(c, 0, -0.12, 0, 0.02, [0, '#fff2b0'], [0.6, gold], [1, '#c47a12']), -0.1, 0.03, -0.105, -0.035, -0.06, -0.015, -0.045, -0.085, -0.015, -0.03, 0.02, -0.125, 0.04, -0.03, 0.08, -0.08, 0.085, -0.01, 0.125, -0.02, 0.1, 0.04);
      dot(c, 0.015, -0.03, 0.02, 0.024, '#ff3a52');
      dot(c, 0.01, -0.037, 0.006, 0.007, '#ffffff');
      dot(c, -0.05, -0.005, 0.012, 0.013, '#4a9aff');
      dot(c, 0.08, 0.0, 0.012, 0.013, '#4a9aff');
      c.restore();
      eye(c, -0.345, -0.11, 0.03, sp.eye, true, '#083440');
      sparks(c, [[0.05, -0.32, 0.035], [-0.72, 0.28, 0.028]], '#ffe08a');
    }

    // ------------------------------------------------ Iceland
    // a breeding male: red throat, turquoise eye, three free spines, bony side plates, a wrist of a tail root
    function icstickle(c, sp) {
      const S = spine(t => [-0.42 + t * 0.82, 0.01 * Math.sin(t * 4), prof([[0, 0.008], [0.1, 0.065], [0.34, 0.115], [0.62, 0.075], [0.88, 0.018], [1, 0.016]], t)]);
      const e = S[S.length - 1];
      tailFin(c, e, ['trunc', 0.13, 0.09], sp.fin, sp.tip);
      [[0.3, 0.15], [0.42, 0.16], [0.56, 0.09]].forEach(([t, l]) => {
        const [x, y] = off(at(S, t), 0.85);
        fan(c, x, y, -1.15, -0.5, l * 0.7, sp.fin, { n: 2, tip: sp.tip });
        poly(c, '#5a6a4a', x - 0.016, y, x - 0.002, y - l, x + 0.02, y);
      });
      ridge(c, S, 0.62, 0.84, u => 0.075 * (1 - u * 0.5), sp.fin, { rays: 7, tip: sp.tip });
      ridge(c, S, 0.6, 0.84, u => 0.075 * (1 - u * 0.5), sp.fin, { side: -1, rays: 7, tip: sp.tip });
      const v = off(at(S, 0.4), -0.85);
      poly(c, '#5a6a4a', v[0] - 0.014, v[1], v[0] + 0.035, v[1] + 0.12, v[0] + 0.016, v[1]);
      flesh(c, S, sp);
      clipBody(c, S, () => {
        for (let i = 0; i < 4; i++) dot(c, -0.29 + i * 0.035, 0.09 - i * 0.002, 0.13 - i * 0.02, 0.065 - i * 0.008, 'rgba(240,58,40,.55)');
      });
      for (let i = 0; i < 14; i++) {
        const t = 0.27 + i * 0.05;
        strip(c, S, 0.62, -0.42, t, t + 0.04);
        c.fillStyle = i % 2 ? 'rgba(224,238,220,.6)' : 'rgba(130,152,134,.6)';
        c.fill();
      }
      shine(c, S, 0.4);
      line(c, '#3a3a30', 0.008, -0.42, 0.004, -0.395, 0.016, -0.375, 0.012);
      fan(c, -0.17, 0.03, 0.8, 0.0, 0.11, sp.fin, { n: 6, tip: sp.tip, notch: 0.05 });
      eye(c, -0.34, -0.016, 0.03, '#3ad8f0');
    }
    // the plaice lies on its left side: both eyes on the brown flank, a bony ridge behind them, orange spots
    function icplaice(c, sp) {
      const S = bodyOf([-0.43, 0.26], [[0, 0.02, 0.03], [0.07, 0.085, 0.095], [0.24, 0.185, 0.185], [0.48, 0.225, 0.225], [0.74, 0.14, 0.14], [0.92, 0.05, 0.05], [1, 0.045, 0.045]]);
      const e = S[S.length - 1];
      tailFin(c, e, ['round', 0.2, 0.1], sp.fin, sp.tip);
      const fringe = u => 0.03 + 0.085 * Math.pow(Math.sin(Math.PI * (0.06 + u * 0.88)), 0.9);
      ridge(c, S, 0.12, 0.93, fringe, sp.fin, { rays: 46, lean: 0.35, cut: 0.1, tip: sp.tip });
      ridge(c, S, 0.27, 0.93, fringe, sp.fin, { rays: 38, lean: 0.35, cut: 0.1, side: -1, tip: sp.tip });
      flesh(c, S, { ...sp, belly: sp.body });
      clipBody(c, S, () => {
        for (let i = 0; i < 70; i++) dot(c, ...off(at(S, 0.1 + ((i * 37) % 88) / 100), -0.95 + ((i * 53) % 190) / 100), 0.012 + (i % 3) * 0.006, 0.01, rgba(i % 2 ? '#5a4526' : '#c8ac70', 0.28));
      });
      line(c, 'rgba(60,44,22,.6)', 0.008, ...off(at(S, 0.27), 0.12), ...off(at(S, 0.33), -0.02), ...off(at(S, 0.98), 0));
      const spot = (x, y, r) => {
        dot(c, x, y, r * 1.35, r * 1.35, 'rgba(70,44,16,.35)');
        dot(c, x, y, r, r, '#ff7a1e');
        dot(c, x - r * 0.25, y - r * 0.3, r * 0.4, r * 0.35, '#ffb06a');
      };
      [[0.36, 0.6], [0.5, 0.35], [0.62, 0.7], [0.42, -0.2], [0.56, -0.5], [0.72, 0.2], [0.72, -0.45], [0.85, 0.35], [0.4, -0.72], [0.3, 0.15], [0.86, -0.4]].forEach(([t, q], i) => spot(...off(at(S, t), q), 0.017 + (i % 3) * 0.003));
      [[0.35, 1], [0.55, 1], [0.75, 1], [0.45, -1], [0.65, -1], [0.82, -1]].forEach(([t, d]) => {
        const [x, y] = off(at(S, t), d);
        spot(x + 0.018, y - d * 0.05, 0.012);
      });
      shine(c, S, 0.25, 0.1, 0.85);
      // gill cover, the row of knobs, a small twisted mouth
      line(c, 'rgba(50,34,16,.6)', 0.009, -0.27, -0.09, -0.2, 0.03, -0.27, 0.13);
      for (let i = 0; i < 5; i++) dot(c, -0.31 + i * 0.022, -0.05 + i * 0.004, 0.01, 0.009, '#e0c48a');
      line(c, '#3a2614', 0.011, -0.438, 0.004, -0.42, 0.04, -0.385, 0.045);
      [[-0.35, -0.105], [-0.375, -0.005]].forEach(([x, y]) => {
        dot(c, x, y, 0.038, 0.033, shade(sp.body, 1.12));
        eye(c, x, y - 0.003, 0.021, sp.eye);
      });
      fan(c, -0.21, 0.035, 0.5, -0.3, 0.12, sp.fin, { n: 6, tip: sp.tip, notch: 0.06 });
    }
    function iclump(c, sp) {
      // a ball with a high crest of a back, rows of bony studs, fins set far behind, a sucker under the breast
      tailFin(c, { x: 0.27, y: 0.03, w: 0.045 }, ['trunc', 0.19, 0.11], sp.fin, sp.tip);
      fan(c, 0.15, -0.135, -1.0, -0.2, 0.15, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.05, root: 0.05 });
      fan(c, 0.14, 0.18, 1.0, 0.2, 0.14, sp.fin, { n: 7, tip: sp.tip, ta: 1, notch: 0.05, root: 0.05 });
      dot(c, -0.14, 0.262, 0.075, 0.03, '#c8603a');
      dot(c, -0.14, 0.272, 0.05, 0.016, '#ffc09a');
      const body = () => {
        c.beginPath();
        c.moveTo(-0.37, 0.03);
        c.bezierCurveTo(-0.37, -0.09, -0.27, -0.15, -0.17, -0.25);
        c.bezierCurveTo(-0.11, -0.345, 0.0, -0.33, 0.07, -0.23);
        c.bezierCurveTo(0.14, -0.14, 0.24, -0.07, 0.3, -0.02);
        c.bezierCurveTo(0.33, 0.06, 0.18, 0.25, -0.04, 0.27);
        c.bezierCurveTo(-0.25, 0.28, -0.37, 0.17, -0.37, 0.03);
        c.closePath();
      };
      body();
      c.fillStyle = lg(c, -0.05, -0.32, 0.02, 0.28, [0, sp.top], [0.45, sp.body], [0.68, '#a8a890'], [1, sp.belly]);
      c.fill();
      c.save();
      body();
      c.clip();
      [[-0.17, -0.25, -0.04, -0.37, 0.09, -0.2, 8], [-0.25, -0.12, 0.0, -0.17, 0.27, -0.01, 12], [-0.17, 0.05, 0.05, 0.06, 0.27, 0.05, 10], [-0.15, 0.19, 0.03, 0.2, 0.2, 0.13, 8]].forEach(([x0, y0, x1, y1, x2, y2, n]) => {
        for (let i = 0; i < n; i++) {
          const u = i / (n - 1);
          const x = (1 - u) * (1 - u) * x0 + 2 * u * (1 - u) * x1 + u * u * x2;
          const y = (1 - u) * (1 - u) * y0 + 2 * u * (1 - u) * y1 + u * u * y2;
          poly(c, 'rgba(24,40,50,.5)', x - 0.024, y + 0.018, x, y - 0.026, x + 0.026, y + 0.018);
          poly(c, 'rgba(226,240,232,.85)', x - 0.017, y + 0.012, x - 0.002, y - 0.022, x + 0.006, y + 0.012);
        }
      });
      for (let i = 0; i < 46; i++) dot(c, -0.24 + ((i * 41) % 54) / 100, -0.24 + ((i * 29) % 46) / 100, 0.0055, 0.0055, 'rgba(240,255,250,.4)');
      c.restore();
      eye(c, -0.255, -0.035, 0.032, '#ffcf6a');
      line(c, '#24323a', 0.012, -0.365, 0.05, -0.33, 0.085, -0.255, 0.068);
      line(c, sp.belly, 0.014, -0.355, 0.075, -0.32, 0.105, -0.26, 0.086);
      fan(c, -0.09, 0.09, 1.25, -0.15, 0.17, sp.fin, { n: 9, tip: sp.tip, notch: 0.1, root: 0.05, ta: 1 });
    }
    function icjumper(c, sp) {
      PAINT.puff(c, { ...sp, face: 'none', dorsal: 1 });
      c.save();
      c.beginPath();
      c.ellipse(0, 0, 0.3, 0.265, 0, 0, TAU);
      c.clip();
      // knitted yoke: bands bend round the body behind the face
      const band = (x, fn) => {
        for (let i = 0; i <= 14; i++) {
          const v = -1 + (i / 14) * 2;
          fn(x - 0.07 * v * v, v * 0.27, i);
        }
      };
      [[0.055, 0.05, '#e8eef6'], [0.12, 0.062, '#c03a48'], [0.185, 0.05, '#e8eef6'], [0.24, 0.036, '#2a4a7a']].forEach(([x, w, col]) => line(c, col, w, x - 0.07, -0.27, x + 0.07, 0, x - 0.07, 0.27));
      band(0.12, (x, y, i) => {
        poly(c, '#ffffff', x - 0.024, y, x, y - 0.015, x + 0.024, y, x, y + 0.015);
        if (i % 2) dot(c, x, y, 0.006, 0.006, '#2a4a7a');
      });
      band(0.055, (x, y, i) => i % 2 && poly(c, '#2a4a7a', x - 0.02, y - 0.012, x + 0.018, y, x - 0.02, y + 0.012));
      band(0.185, (x, y, i) => i % 2 && poly(c, '#c03a48', x + 0.02, y - 0.012, x - 0.018, y, x + 0.02, y + 0.012));
      c.strokeStyle = 'rgba(60,76,110,.22)';
      c.lineWidth = 0.005;
      c.beginPath();
      for (let i = 0; i < 30; i++) for (let j = 0; j < 9; j++) {
        const x = -0.29 + i * 0.02;
        const y = -0.25 + j * 0.06;
        c.moveTo(x - 0.008, y - 0.012);
        c.lineTo(x, y);
        c.lineTo(x + 0.008, y - 0.012);
      }
      c.stroke();
      dot(c, -0.12, 0.02, 0.165, 0.125, '#ffe2cc');
      c.strokeStyle = '#eef4fa';
      c.lineWidth = 0.024;
      c.beginPath();
      c.ellipse(-0.12, 0.02, 0.17, 0.13, 0, 0, TAU);
      c.stroke();
      c.restore();
      face(c, sp.face, -0.12, 0.01, 1, '#3a2a4a');
      // a bobble hat
      c.fillStyle = lg(c, 0, -0.38, 0, -0.18, [0, '#e0565a'], [1, '#a82a3a']);
      c.beginPath();
      c.moveTo(-0.23, -0.17);
      c.bezierCurveTo(-0.22, -0.34, -0.02, -0.38, 0.05, -0.23);
      c.closePath();
      c.fill();
      line(c, '#f4f8ff', 0.048, -0.24, -0.165, -0.12, -0.235, 0.055, -0.225);
      dot(c, -0.11, -0.345, 0.04, 0.038, '#ffffff');
      fan(c, 0.13, 0.08, 0.8, -0.1, 0.12, sp.fin, { n: 4, tip: sp.tip, ta: 1 });
    }
    // half puffin: black back and collar, white face, the sad eye, a parrot beak of slate, yellow and orange
    function icpuffin(c, sp) {
      [-0.38, 0.38].forEach(a => fan(c, 0.31, 0.03, a - 0.36, a + 0.36, 0.23, sp.fin, { n: 3, tip: sp.tip, ta: 1, notch: 0.22, root: 0.02 }));
      fan(c, 0.08, -0.2, -1.5, -0.45, 0.15, sp.top, { n: 5, tip: '#4a5670', ta: 1 });
      const body = () => {
        c.beginPath();
        c.moveTo(-0.33, -0.09);
        c.bezierCurveTo(-0.31, -0.28, -0.12, -0.31, 0.04, -0.24);
        c.bezierCurveTo(0.22, -0.17, 0.34, -0.06, 0.35, 0.03);
        c.bezierCurveTo(0.31, 0.16, 0.14, 0.27, -0.04, 0.26);
        c.bezierCurveTo(-0.23, 0.25, -0.34, 0.1, -0.33, -0.09);
        c.closePath();
      };
      body();
      c.fillStyle = lg(c, 0, -0.28, 0, 0.26, [0, '#38425a'], [0.4, sp.top], [1, '#1a2030']);
      c.fill();
      c.save();
      body();
      c.clip();
      c.fillStyle = lg(c, 0, 0.0, 0, 0.27, [0, '#ffffff'], [1, '#cfd8e8']);
      c.beginPath();
      c.moveTo(-0.2, 0.12);
      c.bezierCurveTo(-0.05, 0.03, 0.1, 0.1, 0.32, 0.07);
      c.lineTo(0.3, 0.3);
      c.lineTo(-0.34, 0.3);
      c.closePath();
      c.fill();
      dot(c, -0.22, -0.075, 0.125, 0.12, '#f4f6fc');
      line(c, 'rgba(120,130,156,.7)', 0.01, -0.2, -0.09, -0.15, -0.07, -0.1, -0.075);
      c.restore();
      dot(c, -0.08, -0.215, 0.09, 0.02, 'rgba(255,255,255,.25)');
      // beak
      const beak = () => {
        c.beginPath();
        c.moveTo(-0.315, -0.17);
        c.bezierCurveTo(-0.42, -0.2, -0.54, -0.1, -0.555, 0.0);
        c.bezierCurveTo(-0.49, 0.03, -0.38, 0.05, -0.305, 0.035);
        c.quadraticCurveTo(-0.29, -0.07, -0.315, -0.17);
        c.closePath();
      };
      beak();
      c.fillStyle = lg(c, -0.55, 0, -0.37, 0, [0, '#e8401a'], [1, '#ff7a2a']);
      c.fill();
      c.save();
      beak();
      c.clip();
      line(c, '#4e6488', 0.09, -0.34, -0.21, -0.315, -0.07, -0.335, 0.07);
      line(c, '#ffd86a', 0.018, -0.388, -0.21, -0.36, -0.07, -0.385, 0.07);
      line(c, '#ffd86a', 0.022, -0.3, -0.21, -0.28, -0.07, -0.295, 0.07);
      [[-0.43, 0.012], [-0.47, 0.01]].forEach(([x, w]) => line(c, 'rgba(255,226,160,.8)', w, x, -0.2, x + 0.02, -0.07, x - 0.005, 0.07));
      c.restore();
      line(c, '#8a2a14', 0.009, -0.55, -0.008, -0.43, -0.035, -0.3, -0.03);
      dot(c, -0.292, -0.022, 0.026, 0.024, '#ffb02a');
      dot(c, -0.292, -0.022, 0.012, 0.011, '#e86a1a');
      // the clown's eye: dark triangle above, slate line below
      poly(c, '#4e6488', -0.262, -0.115, -0.225, -0.185, -0.185, -0.12);
      dot(c, -0.223, -0.112, 0.034, 0.034, '#e8401a');
      eye(c, -0.223, -0.112, 0.021, '#6a4a2a');
      line(c, '#4e6488', 0.011, -0.255, -0.07, -0.223, -0.064, -0.19, -0.072);
      // a wing for a side fin
      c.fillStyle = lg(c, 0.0, 0, 0.26, 0.1, [0, '#2c3448'], [1, '#0c101a']);
      c.beginPath();
      c.moveTo(-0.03, -0.02);
      c.bezierCurveTo(0.06, -0.08, 0.2, 0.0, 0.27, 0.13);
      c.bezierCurveTo(0.15, 0.16, 0.0, 0.13, -0.03, -0.02);
      c.fill();
      [0, 1, 2].forEach(i => line(c, 'rgba(180,196,226,.4)', 0.007, 0.04 + i * 0.03, 0.02 + i * 0.02, 0.1 + i * 0.03, 0.05 + i * 0.015, 0.17 + i * 0.03, 0.115 + i * 0.005));
    }
    function icberg(c, sp) {
      // crystal facets above, soft blue ice below
      [-0.55, 0, 0.55].forEach((a, i) => {
        const l = i === 1 ? 0.29 : 0.26;
        c.save();
        c.translate(0.29, 0.02);
        c.rotate(a);
        poly(c, lg(c, 0, 0, l, 0, [0, sp.fin], [1, '#f4fdff']), 0, -0.03, l * 0.6, -0.055, l, 0, l * 0.6, 0.045, 0, 0.03);
        poly(c, 'rgba(255,255,255,.55)', 0, -0.02, l * 0.6, -0.055, l, 0, l * 0.5, -0.01);
        c.restore();
      });
      c.beginPath();
      [[-0.37, 0.06], [-0.33, -0.08], [-0.22, -0.13], [-0.16, -0.28], [-0.05, -0.36], [0.04, -0.24], [0.13, -0.27], [0.21, -0.12], [0.31, -0.06], [0.33, 0.06], [0.24, 0.2], [0.08, 0.28], [-0.12, 0.27], [-0.28, 0.2]].forEach(p => c.lineTo(...p));
      c.closePath();
      c.fillStyle = lg(c, 0, -0.36, 0, 0.28, [0, '#ffffff'], [0.4, '#b4ecff'], [0.62, '#58c0ee'], [1, '#1f78c0']);
      c.fill();
      c.save();
      c.clip();
      [['rgba(255,255,255,.75)', -0.16, -0.28, -0.05, -0.36, -0.07, -0.16, -0.2, -0.05, -0.22, -0.13], ['rgba(110,200,240,.6)', -0.05, -0.36, 0.04, -0.24, 0.05, -0.1, -0.07, -0.16], ['rgba(255,255,255,.55)', 0.04, -0.24, 0.13, -0.27, 0.13, -0.1, 0.05, -0.1], ['rgba(60,150,214,.5)', 0.13, -0.27, 0.21, -0.12, 0.31, -0.06, 0.2, 0.0, 0.13, -0.1], ['rgba(20,90,170,.35)', 0.33, 0.06, 0.24, 0.2, 0.08, 0.28, 0.12, 0.1], ['rgba(255,255,255,.25)', -0.37, 0.06, -0.28, 0.2, -0.12, 0.27, -0.16, 0.14]].forEach(p => poly(c, ...p));
      line(c, 'rgba(255,255,255,.8)', 0.014, -0.4, 0.05, -0.18, 0.02, 0, 0.055, 0.18, 0.09, 0.36, 0.045);
      [[0.13, 0.17, 0.014], [0.2, 0.1, 0.01], [0.05, 0.22, 0.011], [-0.2, 0.2, 0.01]].forEach(([x, y, r]) => dot(c, x, y, r, r, 'rgba(230,250,255,.8)'));
      c.restore();
      dot(c, -0.13, 0.05, 0.15, 0.1, 'rgba(235,250,255,.55)');
      face(c, 'smile', -0.13, 0.04, 1, '#1a7ac0');
      dot(c, 0.11, 0.13, 0.062, 0.036, '#a8e8ff');
      if (!flat()) [[-0.44, -0.24, 0.045], [0.36, -0.28, 0.05], [-0.42, 0.3, 0.035]].forEach(([x, y, r]) => k.flake(c, x, y, r));
    }
    function icgeyser(c, sp) {
      // hot spring rings round the vent, and the spout goes up
      c.fillStyle = lg(c, 0, -0.4, 0, -0.18, [0, 'rgba(240,254,255,.95)'], [1, '#6ad8f0']);
      c.beginPath();
      c.moveTo(0.0, -0.2);
      c.quadraticCurveTo(0.02, -0.3, -0.05, -0.37);
      c.quadraticCurveTo(0.08, -0.4, 0.2, -0.37);
      c.quadraticCurveTo(0.12, -0.3, 0.14, -0.2);
      c.fill();
      [[-0.07, -0.34, 0.052], [0.02, -0.36, 0.048], [0.11, -0.36, 0.05], [0.21, -0.335, 0.052], [-0.14, -0.29, 0.032], [0.28, -0.28, 0.032]].forEach(([x, y, r]) => dot(c, x, y, r, r * 0.62, 'rgba(240,253,255,.95)'));
      [[-0.2, -0.2], [0.33, -0.19], [0.38, -0.27], [-0.23, -0.3]].forEach(([x, y]) => dot(c, x, y, 0.013, 0.018, '#8ae4f8'));
      PAINT.puff(c, { ...sp, wear: 'spout', face: 'none' });
      c.save();
      c.beginPath();
      c.ellipse(0, 0, 0.3, 0.265, 0, 0, TAU);
      c.clip();
      [[0.22, '#ffe08a'], [0.18, '#ff9a3a'], [0.145, '#8ae0a0'], [0.115, '#3ac8e0'], [0.08, '#1a7ac8']].forEach(([r, col]) => dot(c, 0.07, -0.235, r, r * 0.5, col));
      c.restore();
      face(c, sp.face, -0.11, 0.045, 1, sp.iris);
    }
    // Somniosus: a grey log with a short round snout, two small equal back fins, no anal fin, a broad low tail,
    // and the copepod that hangs from its eye
    function icshark(c, sp) {
      const S = through([[-0.56, 0.01, 0.045], [-0.51, 0.005, 0.09], [-0.38, 0.0, 0.128], [-0.14, 0.0, 0.142], [0.12, 0.005, 0.118], [0.34, 0.0, 0.064], [0.5, -0.025, 0.036]], 120);
      const e = S[S.length - 1];
      const fin = (x, y, pts, col) => {
        c.fillStyle = lg(c, x, y, x + pts[2], y + pts[3], [0, col], [1, sp.tip]);
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + pts[0], y + pts[1], x + pts[2], y + pts[3]);
        c.quadraticCurveTo(x + pts[4], y + pts[5], x + pts[6], y + pts[7]);
        c.fill();
      };
      fin(-0.2, 0.1, [0.02, 0.09, 0.1, 0.13, 0.1, 0.06, 0.08, 0], shade(sp.fin, 0.7));
      c.fillStyle = lg(c, e.x, 0, 0.73, 0, [0, sp.fin], [1, sp.tip]);
      c.beginPath();
      c.moveTo(e.x - 0.03, e.y - 0.034);
      c.quadraticCurveTo(0.58, -0.09, 0.71, -0.22);
      c.quadraticCurveTo(0.735, -0.16, 0.665, -0.075);
      c.quadraticCurveTo(0.62, -0.03, 0.665, 0.055);
      c.quadraticCurveTo(0.68, 0.115, 0.63, 0.13);
      c.quadraticCurveTo(0.56, 0.06, e.x - 0.03, e.y + 0.034);
      c.fill();
      [[0.44, 1], [0.76, 0.9]].forEach(([t, s]) => fin(...off(at(S, t), 0.85), [0.03 * s, -0.06 * s, 0.1 * s, -0.07 * s, 0.09 * s, -0.035 * s, 0.13 * s, 0.012], sp.fin));
      fin(...off(at(S, 0.68), -0.85), [0.02, 0.05, 0.09, 0.075, 0.09, 0.03, 0.1, -0.01], sp.fin);
      flesh(c, S, sp);
      clipBody(c, S, () => {
        for (let i = 0; i < 90; i++) dot(c, ...off(at(S, 0.03 + ((i * 37) % 96) / 100), -0.95 + ((i * 53) % 190) / 100), 0.01 + (i % 4) * 0.005, 0.007 + (i % 3) * 0.003, i % 3 ? 'rgba(48,44,56,.22)' : 'rgba(214,210,214,.2)');
        for (let i = 0; i < 8; i++) {
          const [x, y] = off(at(S, 0.25 + i * 0.085), 0.5 - (i % 3) * 0.35);
          line(c, 'rgba(235,232,236,.35)', 0.005, x, y, x + 0.03, y + 0.012, x + 0.055, y + 0.008);
        }
      });
      shine(c, S, 0.25, 0.08, 0.88);
      [0, 1, 2, 3, 4].forEach(i => line(c, 'rgba(26,22,32,.7)', 0.009, -0.325 + i * 0.021, 0.005, -0.315 + i * 0.021, 0.035, -0.328 + i * 0.021, 0.065));
      // the slot of a mouth under the snout
      line(c, '#2a1c24', 0.013, -0.515, 0.075, -0.46, 0.055, -0.4, 0.085);
      fangs(c, -0.505, 0.074, -0.41, 0.082, 9, 0.013, 1, 0);
      dot(c, -0.545, -0.005, 0.009, 0.006, '#2a2430');
      line(c, '#ffe6d0', 0.009, -0.445, -0.035, -0.45, 0.02, -0.425, 0.05);
      line(c, '#ffe6d0', 0.006, -0.445, -0.035, -0.435, 0.01, -0.405, 0.035);
      dot(c, -0.445, -0.04, 0.024, 0.022, '#1c1a24');
      dot(c, -0.445, -0.04, 0.018, 0.017, sp.eye);
      dot(c, -0.446, -0.04, 0.009, 0.01, '#1a2a2a');
      dot(c, -0.451, -0.046, 0.005, 0.005, '#ffffff');
      fin(-0.29, 0.085, [0.01, 0.1, 0.12, 0.17, 0.13, 0.08, 0.1, 0.02], sp.fin);
    }
    function icviking(c, sp) {
      PAINT.puff(c, { ...sp, wear: 'helm', face: 'none' });
      // round shield on the flank
      c.save();
      c.translate(0.15, 0.07);
      dot(c, 0, 0, 0.125, 0.13, '#6a4a2a');
      for (let i = 0; i < 4; i++) {
        c.fillStyle = i % 2 ? '#f4ead0' : '#c83a3a';
        c.beginPath();
        c.moveTo(0, 0);
        c.arc(0, 0, 0.108, (i * TAU) / 4 + 0.4, ((i + 1) * TAU) / 4 + 0.4);
        c.fill();
      }
      c.strokeStyle = '#c8ccd8';
      c.lineWidth = 0.02;
      c.beginPath();
      c.ellipse(0, 0, 0.115, 0.12, 0, 0, TAU);
      c.stroke();
      dot(c, 0, 0, 0.038, 0.04, '#e8ecf4');
      dot(c, -0.01, -0.012, 0.014, 0.012, '#ffffff');
      c.restore();
      // braided red beard
      c.fillStyle = lg(c, 0, 0.05, 0, 0.34, [0, '#ff9a4a'], [1, '#c8541a']);
      c.beginPath();
      c.moveTo(-0.285, 0.035);
      c.bezierCurveTo(-0.32, 0.16, -0.25, 0.26, -0.17, 0.27);
      c.bezierCurveTo(-0.06, 0.28, 0.03, 0.17, 0.03, 0.04);
      c.quadraticCurveTo(-0.05, 0.11, -0.12, 0.075);
      c.quadraticCurveTo(-0.2, 0.11, -0.285, 0.035);
      c.fill();
      [[-0.2, 0.24], [-0.075, 0.24]].forEach(([x, y]) => {
        [0, 0.036, 0.07].forEach((d, i) => dot(c, x, y + d, 0.028 - i * 0.004, 0.022, i % 2 ? '#e8702a' : '#ff9a4a'));
        line(c, '#ffd86a', 0.014, x - 0.018, y + 0.088, x, y + 0.092, x + 0.018, y + 0.088);
        dot(c, x, y + 0.108, 0.015, 0.014, '#e8702a');
      });
      face(c, sp.face, -0.12, 0.005, 1, '#2a5a8a');
      // helmet
      c.fillStyle = lg(c, -0.3, 0, 0.12, 0, [0, '#e8eef8'], [0.4, '#b0bccc'], [1, '#6a7688']);
      c.beginPath();
      c.moveTo(-0.285, -0.105);
      c.bezierCurveTo(-0.27, -0.31, 0.06, -0.38, 0.13, -0.165);
      c.quadraticCurveTo(-0.08, -0.2, -0.285, -0.105);
      c.fill();
      line(c, '#a8701a', 0.05, -0.29, -0.1, -0.08, -0.195, 0.14, -0.155);
      line(c, '#ffd05a', 0.034, -0.29, -0.1, -0.08, -0.195, 0.14, -0.155);
      line(c, '#ffd05a', 0.024, -0.12, -0.17, -0.1, -0.25, -0.05, -0.295);
      [[-0.255, -0.17, -1], [0.1, -0.22, 1]].forEach(([x, y, d]) => {
        c.fillStyle = lg(c, x, y, x + d * 0.12, y - 0.16, [0, '#b89058'], [0.4, '#fff4d8'], [1, '#ffffff']);
        c.beginPath();
        c.moveTo(x - 0.02, y + 0.035);
        c.quadraticCurveTo(x + d * 0.15, y - 0.01, x + d * 0.11, y - 0.165);
        c.quadraticCurveTo(x + d * 0.07, y - 0.06, x - d * 0.015, y - 0.045);
        c.fill();
      });
    }
    // glowing seams drawn along a spine: lists of [t, k] points
    const seams = (c, S, list, w = 0.012) => list.forEach(pts => {
      const q = pts.map(([t, v]) => off(at(S, t), v));
      [[w * 3.2, 'rgba(255,80,20,.35)'], [w * 1.5, '#ff5a1a'], [w * 0.8, '#ffb03a'], [w * 0.3, '#fff6c0']].forEach(([lw, col]) => {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        q.forEach(p => c.lineTo(...p));
        c.stroke();
      });
    });
    function iclava(c, sp) {
      const S = nobleS(sp);
      const e = S[S.length - 1];
      // flames for fins
      [[-0.75, 0.3], [-0.32, 0.36], [0.1, 0.33], [0.5, 0.36], [0.85, 0.28]].forEach(([a, l], i) => veil(c, e.x - 0.03, e.y, a * 0.8, l, 0.05, '#ff4a1a', { tip: '#ffe08a', ph: i, a: 1, end: 0.3, amp: 0.1, lines: 0 }));
      for (let i = 0; i < 7; i++) {
        const [x, y] = off(at(S, 0.24 + i * 0.075), 0.85);
        veil(c, x, y, -1.15 + i * 0.09, 0.19 - Math.abs(i - 2.5) * 0.018, 0.04, '#ff4a1a', { tip: '#ffd05a', ph: i * 1.7, a: 1, end: 0.35, lines: 0 });
      }
      fan(c, -0.12, 0.1, 1.4, 0.7, 0.17, '#ff5a1a', { n: 5, tip: '#ffe08a', ta: 1 });
      flesh(c, S, sp);
      clipBody(c, S, () => {
        // plates of cooled crust
        for (let i = 0; i < 34; i++) {
          const r = 0.03 + (i % 3) * 0.01;
          c.save();
          c.translate(...off(at(S, 0.24 + ((i * 31) % 72) / 100), -0.85 + ((i * 47) % 170) / 100));
          c.rotate(i);
          poly(c, i % 2 ? '#4a383e' : '#2a1e24', -r, -r * 0.3, -r * 0.2, -r * 0.8, r * 0.9, -r * 0.4, r * 0.7, r * 0.6, -r * 0.4, r * 0.7);
          poly(c, 'rgba(255,220,200,.13)', -r, -r * 0.3, -r * 0.2, -r * 0.8, r * 0.9, -r * 0.4, 0, -r * 0.2);
          c.restore();
        }
        lamp(c, -0.05, 0.1, 0.3, '#ff5a1a');
        seams(c, S, [[[0.22, 0.4], [0.3, 0.15], [0.36, 0.35], [0.46, 0.05], [0.56, 0.25], [0.68, -0.05], [0.8, 0.2], [0.96, 0]], [[0.3, 0.15], [0.35, -0.3], [0.44, -0.45], [0.52, -0.85]], [[0.46, 0.05], [0.5, -0.4], [0.62, -0.5], [0.7, -0.9]], [[0.36, 0.35], [0.42, 0.7], [0.4, 1]], [[0.56, 0.25], [0.6, 0.65], [0.66, 1]], [[0.68, -0.05], [0.74, -0.5], [0.84, -0.8]], [[0.24, -0.2], [0.35, -0.3]]]);
      });
      shine(c, S, 0.22, 0.1, 0.8);
      line(c, '#0c0608', 0.012, -0.435, 0.03, -0.4, 0.065, -0.34, 0.06);
      line(c, 'rgba(255,120,50,.8)', 0.01, -0.285, -0.13, -0.215, 0, -0.28, 0.14);
      eye(c, -0.345, -0.035, 0.026, sp.eye, true, '#0c0608');
      fan(c, -0.16, 0.06, 0.95, 0.1, 0.15, '#ff5a1a', { n: 5, tip: '#ffe08a', ta: 1 });
      sparks(c, [[-0.3, -0.3, 0.028], [0.24, -0.33, 0.03], [0.62, -0.22, 0.03], [0.58, 0.28, 0.026], [-0.52, 0.22, 0.022]], '#ff9a4a');
    }
    // Öfuguggi: a coal-black trout, adipose fin and all, whose every fin points the wrong way; the flesh is blood red
    function icofug(c, sp) {
      const S = spine(t => [-0.52 + t * 1.0, 0.02 + 0.035 * Math.sin(t * 5.2 + 0.6), prof([[0, 0.014], [0.05, 0.055], [0.16, 0.1], [0.4, 0.128], [0.7, 0.08], [0.9, 0.034], [1, 0.03]], t)], 110);
      const e = S[S.length - 1];
      // the tail opens towards the head
      [-1, 1].forEach(d => {
        c.fillStyle = lg(c, e.x + 0.12, e.y, e.x - 0.14, e.y + d * 0.3, [0, shade(sp.fin, 0.6)], [0.5, sp.fin], [1, sp.tip]);
        c.beginPath();
        c.moveTo(e.x - 0.02, e.y - d * 0.02);
        c.bezierCurveTo(e.x + 0.14, e.y - d * 0.02, e.x + 0.21, e.y + d * 0.15, e.x + 0.08, e.y + d * 0.25);
        c.quadraticCurveTo(e.x - 0.03, e.y + d * 0.33, e.x - 0.19, e.y + d * 0.32);
        c.quadraticCurveTo(e.x - 0.02, e.y + d * 0.24, e.x + 0.02, e.y + d * 0.14);
        c.quadraticCurveTo(e.x + 0.03, e.y + d * 0.05, e.x - 0.02, e.y + d * 0.02);
        c.fill();
        [0, 1, 2].forEach(i => line(c, 'rgba(255,220,210,.4)', 0.006, e.x + 0.02, e.y + d * 0.02, e.x + 0.13 - i * 0.02, e.y + d * (0.12 + i * 0.02), e.x + 0.02 - i * 0.07, e.y + d * (0.26 + i * 0.017)));
      });
      const back = (t0, t1, l, sd, n) => ridge(c, S, t0, t1, u => l * Math.sin(Math.PI * (0.8 - u * 0.62)), sp.fin, { side: sd, lean: -1.05, rays: n, tip: sp.tip, cut: 0.3, ta: 1 });
      back(0.38, 0.62, 0.17, 1, 9);
      back(0.79, 0.84, 0.07, 1, 1);
      back(0.66, 0.8, 0.13, -1, 6);
      back(0.46, 0.56, 0.12, -1, 5);
      flesh(c, S, sp);
      clipBody(c, S, () => {
        strip(c, S, -0.42, -1, 0.1, 1);
        c.fillStyle = 'rgba(232,40,60,.55)';
        c.fill();
      });
      scales(c, S, '#05060c', { rows: 11, a: 0.45, lit: 0.22 });
      for (let i = 0; i < 24; i++) {
        const [x, y] = off(at(S, 0.2 + ((i * 37) % 74) / 100), -0.2 + ((i * 53) % 105) / 100);
        const r = 0.007 + (i % 3) * 0.0032;
        dot(c, x, y, r * 1.8, r * 1.7, 'rgba(200,40,60,.5)');
        dot(c, x, y, r, r, sp.spots);
      }
      strip(c, S, 0.02, -0.05, 0.18, 0.98);
      c.fillStyle = 'rgba(255,150,130,.5)';
      c.fill();
      shine(c, S, 0.4, 0.08, 0.88);
      // hooked jaw of an old male trout
      const m = S[0];
      c.fillStyle = '#5a0a18';
      c.beginPath();
      c.moveTo(m.x - 0.03, m.y - 0.012);
      c.lineTo(m.x + 0.14, m.y + 0.042);
      c.lineTo(m.x - 0.01, m.y + 0.082);
      c.fill();
      fangs(c, m.x - 0.025, m.y - 0.005, m.x + 0.12, m.y + 0.035, 7, 0.034, 1, 0);
      fangs(c, m.x - 0.005, m.y + 0.075, m.x + 0.11, m.y + 0.05, 6, 0.028, -1, 0);
      line(c, sp.body, 0.024, m.x - 0.035, m.y + 0.046, m.x + 0.02, m.y + 0.105, m.x + 0.15, m.y + 0.065);
      line(c, sp.top, 0.02, m.x - 0.035, m.y + 0.004, m.x + 0.02, m.y - 0.012, m.x + 0.1, m.y + 0.018);
      line(c, 'rgba(255,90,100,.7)', 0.009, -0.3, -0.06, -0.24, 0.04, -0.31, 0.13);
      eye(c, -0.405, -0.012, 0.025, sp.eye, true, '#05060c');
      const [px, py] = off(at(S, 0.33), -0.5);
      fan(c, px, py, 1.85, 2.75, 0.2, sp.fin, { n: 7, tip: sp.tip, notch: 0.25, root: 0.03, ta: 1 });
    }
    // Rauðkembingur: a brown rorqual with a pink belly and a bright red crest from brow to back
    function icredwhale(c, sp) {
      if (!flat()) [['#5af0c0', -0.1], ['#7ab8ff', 0.02], ['#c47cff', 0.14]].forEach(([col, y], i) => veil(c, -0.3 + i * 0.12, y - 0.14, -0.2 + i * 0.08, 0.9 - i * 0.1, 0.07, col, { ph: i * 1.7, a: 0.4, amp: 0.13, waves: 1.1 }));
      const S = through([[-0.6, 0.02, 0.045], [-0.52, 0.0, 0.11], [-0.36, -0.01, 0.16], [-0.14, 0.0, 0.17], [0.1, 0.005, 0.125], [0.3, -0.02, 0.068], [0.47, -0.09, 0.034], [0.55, -0.14, 0.026]], 120);
      const e = S[S.length - 1];
      paddle(c, -0.14, 0.12, 0.95, 0.24, 0.08, shade(sp.fin, 0.6), sp.fin);
      // raised flukes
      [[-1.5, 0.23], [0.25, 0.23]].forEach(([a, l]) => {
        c.fillStyle = lg(c, e.x, e.y, e.x + Math.cos(a) * l, e.y + Math.sin(a) * l, [0, sp.top], [1, sp.tip]);
        c.beginPath();
        c.moveTo(e.x - 0.04, e.y + 0.005);
        c.quadraticCurveTo(e.x + Math.cos(a - 0.45) * l * 0.75, e.y + Math.sin(a - 0.45) * l * 0.75, e.x + Math.cos(a) * l, e.y + Math.sin(a) * l);
        c.quadraticCurveTo(e.x + Math.cos(a + 0.45) * l * 0.55, e.y + Math.sin(a + 0.45) * l * 0.55, e.x + 0.035, e.y - 0.01);
        c.fill();
      });
      // sickle back fin, far aft
      const [fx, fy] = off(at(S, 0.68), 0.8);
      c.fillStyle = sp.top;
      c.beginPath();
      c.moveTo(fx - 0.05, fy + 0.02);
      c.quadraticCurveTo(fx + 0.01, fy - 0.08, fx + 0.09, fy - 0.1);
      c.quadraticCurveTo(fx + 0.05, fy - 0.03, fx + 0.08, fy + 0.03);
      c.fill();
      // the crest
      for (let i = 0; i < 11; i++) {
        const [x, y] = off(at(S, 0.17 + i * 0.038), 0.82);
        veil(c, x, y, -1.05 + i * 0.05, 0.26 - Math.abs(i - 3.5) * 0.014, 0.042, sp.red, { tip: '#ff8a5a', ph: i * 0.9, a: 1, end: 0.55, amp: 0.12, lines: 1 });
      }
      flesh(c, S, sp);
      clipBody(c, S, () => {
        for (let i = 0; i < 4; i++) {
          strip(c, S, -0.35 - i * 0.08, -1, 0, 0.75);
          c.fillStyle = 'rgba(255,170,164,.4)';
          c.fill();
        }
        // red runs down from the comb in tongues
        c.fillStyle = rgba(sp.red, 0.8);
        c.beginPath();
        c.moveTo(...off(at(S, 0.14), 1.1));
        for (let i = 0; i <= 16; i++) c.lineTo(...off(at(S, 0.16 + i * 0.028), i % 2 ? 0.42 : 0.74));
        c.lineTo(...off(at(S, 0.62), 1.1));
        c.fill();
        for (let i = 0; i < 30; i++) dot(c, ...off(at(S, 0.3 + ((i * 37) % 64) / 100), -0.2 + ((i * 53) % 65) / 100), 0.006 + (i % 3) * 0.003, 0.005, 'rgba(255,226,206,.35)');
      });
      c.lineWidth = 0.006;
      c.strokeStyle = 'rgba(140,60,60,.5)';
      for (let j = 0; j < 7; j++) {
        c.beginPath();
        for (let i = 6; i < 64 - j * 3; i++) c.lineTo(...off(S[i], -0.44 - j * 0.08));
        c.stroke();
      }
      shine(c, S, 0.35, 0.05, 0.85);
      // the long arched mouth with a comb of baleen
      const jaw = [];
      for (let i = 0; i < 36; i++) jaw.push(off(S[i], 0.18 - 0.42 * Math.pow(i / 35, 2)));
      c.strokeStyle = '#3a1614';
      c.lineWidth = 0.017;
      c.beginPath();
      jaw.forEach(p => c.lineTo(...p));
      c.stroke();
      c.strokeStyle = 'rgba(255,240,214,.9)';
      c.lineWidth = 0.007;
      jaw.slice(3, 30).forEach(([x, y], i) => {
        if (i % 2) return;
        c.beginPath();
        c.moveTo(x, y + 0.006);
        c.lineTo(x + 0.004, y + 0.036);
        c.stroke();
      });
      eye(c, ...off(at(S, 0.255), 0.0), 0.024, sp.eye, true, '#2a1210');
      paddle(c, -0.23, 0.11, 1.2, 0.29, 0.09, sp.fin, sp.tip);
      sparks(c, [[-0.68, -0.2, 0.034], [0.3, -0.31, 0.036], [0.66, 0.16, 0.034], [0.2, 0.3, 0.028]], '#a8ffe0');
    }
    return { wild, taeel, tamango, tamarigold, taknife, tasusu, tadiya, tasamosa, tasari, tapeacock, tamarble, tagoonch, tamakara, icstickle, icplaice, iclump, icjumper, icpuffin, icberg, icgeyser, icshark, icviking, iclava, icofug, icredwhale };
  };

  W.add({
    maps: { taj: tajMap, iceland: iceMap },
    fish,
    text: {
      en: {
        'perk.tangoc': 'Glows like the dome itself on calm nights at the Taj Mahal',
        'perk.tachien': 'Stirs in the monsoon rain and storms, or at dawn and dusk on the Yamuna',
        'perk.icofug': 'Swims backwards out of fog, rain, wind or storms, or at dawn and dusk in Iceland',
        'perk.icredwhale': 'Surfaces under northern lights or in snow, or on clear Iceland nights',
      },
      vi: {
        'perk.tangoc': 'Tỏa sáng như mái vòm Taj Mahal vào những đêm yên ả',
        'perk.tachien': 'Trỗi dậy trong mưa và giông bão, hoặc lúc bình minh và hoàng hôn trên sông Yamuna',
        'perk.icofug': 'Bơi ngược ra từ sương mù, mưa, gió hay giông bão, hoặc lúc bình minh và hoàng hôn ở Iceland',
        'perk.icredwhale': 'Nổi lên dưới cực quang hoặc khi tuyết rơi, hay vào đêm trời quang ở Iceland',
      },
    },
    art,
    swim: {
      taeel: ['body', 0.05, 0.15, 1.3], tamango: ['bob', 0.03], tamarigold: ['bob', 0.03], tadiya: ['bob', 0.03], tasamosa: ['bob', 0.03], iclump: ['bob', 0.03], icjumper: ['bob', 0.03], icpuffin: ['bob', 0.03], icberg: ['bob', 0.03], icgeyser: ['bob', 0.03], icviking: ['bob', 0.03],
      tapeacock: ['body', 0.03, 0.45, 0.8], tamakara: ['body', 0.034, 0.5, 0.9], icworm: ['body', 0.036, 0.35, 1.1], icredwhale: ['body', 0.036, 0.4, 0.8], icplaice: ['body', 0.03, 0.4, 1.2],
    },
  });
})(typeof window !== 'undefined' ? window : globalThis);

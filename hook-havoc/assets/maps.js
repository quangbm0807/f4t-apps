// Hook Havoc maps: a background and a themed sprite for every kind of thing in the mine.
// The rules never change between maps (mine.js only shifts the mix); this file is just the look.
// art.js asks HH_MAPS[map].bg / .items[kind] and falls back to the night mine.
(function () {
  const M = window.MINE;
  const W = M.W;
  const H = M.H;
  const GR = M.GROUND;
  const TAU = Math.PI * 2;

  // ------------------------------------------------------------ small helpers
  function rnd(s) {
    let x = s >>> 0 || 1;
    return () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  }
  const lin = (g, x0, y0, x1, y1, stops) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((c, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), c));
    return gr;
  };
  const rad = (g, x, y, r0, r1, stops) => {
    const gr = g.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach((c, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), c));
    return gr;
  };
  function circ(g, x, y, r, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, TAU);
    g.fill();
  }
  function ell(g, x, y, rx, ry, fill, rot = 0) {
    g.fillStyle = fill;
    g.beginPath();
    g.ellipse(x, y, rx, ry, rot, 0, TAU);
    g.fill();
  }
  function rr(g, x, y, w, h, r, fill) {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  }
  function line(g, pts, col, w, cap = 'round') {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = cap;
    g.lineJoin = 'round';
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.stroke();
  }
  function shadow(g, cx, cy, r) {
    ell(g, cx + 2, cy + r * 0.8, r * 0.9, r * 0.22, 'rgba(0,0,0,.22)');
  }
  function shine(g, x, y, r, a = 0.7) {
    g.globalAlpha = a;
    ell(g, x, y, r, r * 0.6, '#fff', -0.5);
    g.globalAlpha = 1;
  }
  function star(g, x, y, r, col, n = 5, inner = 0.45) {
    g.fillStyle = col;
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / n;
      const q = i % 2 ? r * inner : r;
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    g.fill();
  }
  function twinkle(g, x, y, r, col = '#fff') {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x, y - r);
    g.quadraticCurveTo(x, y, x + r, y);
    g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r, y);
    g.quadraticCurveTo(x, y, x, y - r);
    g.fill();
  }
  function eye(g, x, y, s) {
    circ(g, x, y, 2.2 * s, '#2a1a3a');
    circ(g, x + 0.7 * s, y - 0.8 * s, 0.8 * s, '#fff');
  }
  function heartPath(g, x, y, s) {
    g.beginPath();
    g.moveTo(x, y + s * 0.9);
    g.bezierCurveTo(x - s * 1.3, y, x - s * 0.7, y - s, x, y - s * 0.35);
    g.bezierCurveTo(x + s * 0.7, y - s, x + s * 1.3, y, x, y + s * 0.9);
  }
  // a box with a ribbon cross and a bow on top
  function gift(g, cx, cy, s, body, rib) {
    rr(g, cx - s, cy - s * 0.75, s * 2, s * 1.65, s * 0.18, lin(g, 0, cy - s, 0, cy + s, [body, shade(body, -0.3)]));
    rr(g, cx - s * 1.08, cy - s * 0.95, s * 2.16, s * 0.42, s * 0.12, shade(body, 0.12));
    g.fillStyle = rib;
    g.fillRect(cx - s * 0.17, cy - s * 0.95, s * 0.34, s * 1.85);
    g.fillRect(cx - s, cy - s * 0.05, s * 2, s * 0.26);
    ell(g, cx - s * 0.38, cy - s * 1.08, s * 0.42, s * 0.24, rib, -0.4);
    ell(g, cx + s * 0.38, cy - s * 1.08, s * 0.42, s * 0.24, rib, 0.4);
    circ(g, cx, cy - s * 1.0, s * 0.16, shade(rib, -0.2));
  }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const f = c => Math.max(0, Math.min(255, Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k))));
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  }
  const goldGrad = (g, cy, r) => lin(g, 0, cy - r, 0, cy + r, ['#fff3b0', '#ffd04a', '#c98a12']);
  function coinDisc(g, cx, cy, r) {
    circ(g, cx, cy, r, '#a8700e');
    circ(g, cx - r * 0.06, cy - r * 0.06, r * 0.92, goldGrad(g, cy, r));
    g.strokeStyle = 'rgba(160,100,10,.7)';
    g.lineWidth = r * 0.1;
    g.beginPath();
    g.arc(cx - r * 0.06, cy - r * 0.06, r * 0.7, 0, TAU);
    g.stroke();
  }

  // a common body for walkers / swimmers: drawn facing right, step = leg frame
  function legs(g, cx, cy, s, step, col) {
    const d = step ? 3 : -3;
    line(g, [[cx - 5 * s, cy + 9 * s], [cx - 5 * s + d * s * 0.4, cy + 14 * s]], col, 2.6 * s);
    line(g, [[cx + 5 * s, cy + 9 * s], [cx + 5 * s - d * s * 0.4, cy + 14 * s]], col, 2.6 * s);
  }

  // ------------------------------------------------------------ shared background frame
  // the sky band, the earth and the beam the winches stand on, in the map's own colours
  function frame(g, lite, P, R) {
    g.fillStyle = lin(g, 0, 0, 0, GR, P.sky);
    g.fillRect(0, 0, W, GR);
    if (P.sky2) P.sky2(g, R, lite);
    (P.hills || []).forEach((col, i) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, GR);
      const base = 58 + i * 16;
      for (let X = 0; X <= W; X += 10) g.lineTo(X, base + Math.sin(X * (0.012 + i * 0.008) + i * 2) * (18 - i * 6) + Math.sin(X * 0.031) * 4);
      g.lineTo(W, GR);
      g.fill();
    });
    g.fillStyle = lin(g, 0, GR, 0, H, P.earth);
    g.fillRect(0, GR, W, H - GR);
    (P.bands || []).forEach(([y, col], i) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, y);
      for (let X = 0; X <= W; X += 10) g.lineTo(X, y + Math.sin(X * 0.009 + i) * 10 + Math.sin(X * 0.023 + i * 3) * 4);
      g.lineTo(W, y + 50);
      g.lineTo(0, y + 50);
      g.fill();
    });
    if (P.deco) P.deco(g, R, lite);
    // ground lip
    g.fillStyle = P.lip;
    g.beginPath();
    g.moveTo(0, GR);
    for (let X = 0; X <= W; X += 8) g.lineTo(X, GR + 3 + Math.sin(X * 0.3) * 2);
    g.lineTo(W, GR - 2);
    g.lineTo(0, GR - 2);
    g.fill();
    if (P.lip2) P.lip2(g, R, lite);
    // the beam
    g.fillStyle = lin(g, 0, 80, 0, 98, P.beam);
    g.beginPath();
    g.roundRect(30, 82, W - 60, 14, 7);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)';
    g.fillRect(36, 84, W - 72, 2);
    g.fillStyle = shade(P.beam[1], -0.25);
    for (let X = 60; X < W - 40; X += 90) {
      g.beginPath();
      g.roundRect(X, 90, 8, 16, 3);
      g.fill();
    }
    if (P.beamTop) P.beamTop(g, R, lite);
    // a string of lights
    g.strokeStyle = 'rgba(255,255,255,.3)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(30, 66);
    for (let X = 30; X <= W - 30; X += 60) g.quadraticCurveTo(X + 30, 76, X + 60, 66);
    g.stroke();
    let n = 0;
    for (let X = 60; X < W - 30; X += 60) {
      const col = P.bulbs[n++ % P.bulbs.length];
      if (!lite) {
        g.fillStyle = rad(g, X, 72, 1, 14, [col + 'dd', col + '00']);
        g.fillRect(X - 14, 58, 28, 28);
      }
      circ(g, X, 72, 3, col);
    }
  }
  const glowAt = (g, x, y, r, col) => {
    g.fillStyle = rad(g, x, y, 1, r, [col + '66', col + '00']);
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // ============================================================ the maps
  const MAPS = {};

  // ------------------------------------------------------------ sea floor
  MAPS.sea = {
    icon: '🌊',
    bg: {
      sky: ['#7fd4ff', '#bfeaff', '#e8f8ff'],
      sky2(g, R) {
        circ(g, 120, 30, 16, '#fff6c8');
        glowAt(g, 120, 30, 50, '#fff6c8');
        [[300, 28], [640, 20], [860, 34]].forEach(([x, y]) => {
          [0, 14, 30].forEach((d, i) => circ(g, x + d, y + (i === 1 ? -6 : 0), 12 - i * 2, 'rgba(255,255,255,.85)'));
        });
      },
      hills: ['#3fb4e0', '#2a96c8'],
      earth: ['#1e74aa', '#165e94', '#0f4a84', '#0a2f5e'],
      bands: [
        [210, 'rgba(255,255,255,.035)'],
        [420, 'rgba(0,0,0,.08)'],
      ],
      lip: '#5ad0f0',
      lip2(g) {
        g.strokeStyle = 'rgba(255,255,255,.6)';
        g.lineWidth = 2;
        g.beginPath();
        for (let X = 0; X <= W; X += 8) g.lineTo(X, GR + 1 + Math.sin(X * 0.08) * 2);
        g.stroke();
      },
      deco(g, R, lite) {
        // light shafts, sand, seaweed, coral and bubbles
        if (!lite)
          for (let i = 0; i < 6; i++) {
            const x = 80 + i * 170 + R() * 40;
            g.fillStyle = 'rgba(255,255,255,.05)';
            g.beginPath();
            g.moveTo(x, GR);
            g.lineTo(x + 40, GR);
            g.lineTo(x + 140, H);
            g.lineTo(x + 60, H);
            g.fill();
          }
        g.fillStyle = lin(g, 0, H - 40, 0, H, ['#d8c08a', '#a8905a']);
        g.beginPath();
        g.moveTo(0, H);
        for (let X = 0; X <= W; X += 10) g.lineTo(X, H - 26 + Math.sin(X * 0.02) * 6);
        g.lineTo(W, H);
        g.fill();
        for (let i = 0; i < 9; i++) {
          const x = 20 + R() * (W - 40);
          const h = 40 + R() * 50;
          line(
            g,
            Array.from({ length: 6 }, (_, j) => [x + Math.sin(j * 1.2 + i) * 6, H - 20 - (j * h) / 5]),
            i % 2 ? '#2f9a6a' : '#3fb07a',
            4
          );
        }
        // coral only at the side walls (items live in x 40..W-40), muted so it reads as scenery
        g.globalAlpha = 0.45;
        [[16, '#ff7a8a'], [W - 16, '#ffb05a']].forEach(([x, col]) => {
          for (let j = 0; j < 5; j++) line(g, [[x, H - 18], [x + (j - 2) * 6, H - 40 - (j % 2) * 12]], col, 4);
        });
        g.globalAlpha = 1;
        if (!lite)
          for (let i = 0; i < 40; i++) {
            g.strokeStyle = 'rgba(255,255,255,.35)';
            g.lineWidth = 1;
            g.beginPath();
            g.arc(R() * W, GR + 20 + R() * (H - GR - 60), 1.5 + R() * 3, 0, TAU);
            g.stroke();
          }
      },
      beam: ['#c89a6a', '#7a5434'],
      beamTop(g) {
        // a rope rail like a pier
        g.strokeStyle = '#e8d0a0';
        g.lineWidth = 2;
        g.beginPath();
        for (let X = 30; X <= W - 30; X += 45) g.quadraticCurveTo(X - 22, 84, X, 80);
        g.stroke();
      },
      bulbs: ['#fff6c8', '#7ef0ff'],
    },
    items: {
      g1(g, cx, cy, r) {
        // scallop shell
        shadow(g, cx, cy, r);
        const by = cy + r * 0.7;
        g.fillStyle = lin(g, 0, cy - r, 0, by, ['#ffe6d0', '#ffb08a', '#e07a5a']);
        g.beginPath();
        g.moveTo(cx, by);
        g.arc(cx, by, r * 1.5, -Math.PI + 0.45, -0.45);
        g.closePath();
        g.fill();
        for (let i = -3; i <= 3; i++) {
          const a = -Math.PI / 2 + i * 0.3;
          line(g, [[cx, by], [cx + Math.cos(a) * r * 1.4, by + Math.sin(a) * r * 1.4]], 'rgba(170,80,60,.5)', 1.3);
        }
        rr(g, cx - r * 0.45, by - r * 0.1, r * 0.9, r * 0.35, r * 0.1, '#e8906a');
      },
      g2(g, cx, cy, r) {
        // clam with a pearl
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy, 0, cy + r, ['#c8b0e8', '#8a6ab0']);
        g.beginPath();
        g.ellipse(cx, cy + r * 0.2, r * 1.2, r * 0.7, 0, 0, Math.PI);
        g.fill();
        g.fillStyle = lin(g, 0, cy - r, 0, cy, ['#e8d8ff', '#a890d0']);
        g.beginPath();
        g.ellipse(cx, cy + r * 0.1, r * 1.2, r * 0.8, -0.35, Math.PI, TAU);
        g.fill();
        ell(g, cx, cy + r * 0.25, r * 1.0, r * 0.3, '#6a4a90');
        circ(g, cx, cy + r * 0.05, r * 0.42, rad(g, cx - r * 0.15, cy - r * 0.1, 1, r * 0.5, ['#fff', '#f4e8ff', '#c8b8e8']));
        twinkle(g, cx + r * 0.5, cy - r * 0.3, r * 0.3);
      },
      g3(g, cx, cy, r) {
        // blue-and-white vase
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, cx - r, 0, cx + r, 0, ['#c8d8f0', '#ffffff', '#b8c8e8']);
        g.beginPath();
        g.moveTo(cx - r * 0.35, cy - r);
        g.bezierCurveTo(cx - r * 0.4, cy - r * 0.5, cx - r * 1.05, cy - r * 0.3, cx - r * 0.8, cy + r * 0.5);
        g.quadraticCurveTo(cx - r * 0.6, cy + r * 0.95, cx, cy + r * 0.95);
        g.quadraticCurveTo(cx + r * 0.6, cy + r * 0.95, cx + r * 0.8, cy + r * 0.5);
        g.bezierCurveTo(cx + r * 1.05, cy - r * 0.3, cx + r * 0.4, cy - r * 0.5, cx + r * 0.35, cy - r);
        g.closePath();
        g.fill();
        rr(g, cx - r * 0.45, cy - r * 1.1, r * 0.9, r * 0.2, r * 0.08, '#3a5aa8');
        g.strokeStyle = '#3a5aa8';
        g.lineWidth = r * 0.08;
        g.beginPath();
        for (let i = 0; i < 3; i++) g.arc(cx - r * 0.35 + i * r * 0.35, cy + r * 0.2, r * 0.18, 0, Math.PI * 1.6);
        g.stroke();
        line(g, [[cx - r * 0.75, cy - r * 0.15], [cx + r * 0.75, cy - r * 0.15]], '#3a5aa8', r * 0.06);
        line(g, [[cx - r * 0.7, cy + r * 0.62], [cx + r * 0.7, cy + r * 0.62]], '#3a5aa8', r * 0.06);
        shine(g, cx - r * 0.45, cy - r * 0.1, r * 0.14);
      },
      g4(g, cx, cy, r) {
        // treasure chest spilling gold
        shadow(g, cx, cy, r);
        const w = r * 1.25;
        for (let i = 0; i < 7; i++) coinDisc(g, cx - w * 0.7 + i * w * 0.23, cy - r * 0.35 - (i % 3) * r * 0.12, r * 0.2);
        rr(g, cx - w, cy - r * 0.3, w * 2, r * 1.05, r * 0.12, lin(g, 0, cy - r * 0.3, 0, cy + r * 0.75, ['#a8744a', '#6a4228']));
        g.fillStyle = '#ffd04a';
        g.fillRect(cx - w, cy - r * 0.3, w * 2, r * 0.12);
        g.fillRect(cx - w * 0.72, cy - r * 0.3, r * 0.12, r * 1.05);
        g.fillRect(cx + w * 0.6, cy - r * 0.3, r * 0.12, r * 1.05);
        rr(g, cx - r * 0.16, cy - r * 0.05, r * 0.32, r * 0.36, r * 0.06, '#ffd04a');
        g.save();
        g.translate(cx, cy - r * 0.3);
        g.rotate(-0.35);
        rr(g, -w, -r * 0.6, w * 2, r * 0.55, r * 0.2, lin(g, 0, -r * 0.6, 0, 0, ['#c08a5a', '#7a4e30']));
        g.fillStyle = '#ffd04a';
        g.fillRect(-w, -r * 0.14, w * 2, r * 0.1);
        g.restore();
        twinkle(g, cx + r * 0.5, cy - r * 0.75, r * 0.2);
        twinkle(g, cx - r * 0.4, cy - r * 0.6, r * 0.14);
      },
      r1(g, cx, cy, r) {
        // an old boot
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r, ['#8a7a6a', '#5a4a3a']);
        g.beginPath();
        g.moveTo(cx - r * 0.5, cy - r * 0.95);
        g.lineTo(cx + r * 0.25, cy - r * 0.95);
        g.lineTo(cx + r * 0.3, cy + r * 0.1);
        g.quadraticCurveTo(cx + r * 1.15, cy + r * 0.15, cx + r * 1.1, cy + r * 0.6);
        g.lineTo(cx - r * 0.6, cy + r * 0.6);
        g.closePath();
        g.fill();
        rr(g, cx - r * 0.65, cy + r * 0.5, r * 1.85, r * 0.22, r * 0.08, '#3a2a20');
        line(g, [[cx - r * 0.3, cy - r * 0.5], [cx + r * 0.1, cy - r * 0.45]], '#c8b8a0', 1.5);
        line(g, [[cx - r * 0.3, cy - r * 0.25], [cx + r * 0.1, cy - r * 0.2]], '#c8b8a0', 1.5);
        ell(g, cx - r * 0.1, cy - r * 0.95, r * 0.4, r * 0.1, '#3a2a20');
      },
      r2(g, cx, cy, r) {
        // a rusty anchor
        shadow(g, cx, cy, r);
        const col = '#9a5a3a';
        g.strokeStyle = '#4a2a1a';
        line(g, [[cx, cy - r * 0.75], [cx, cy + r * 0.75]], '#4a2a1a', r * 0.32);
        line(g, [[cx, cy - r * 0.75], [cx, cy + r * 0.75]], col, r * 0.22);
        line(g, [[cx - r * 0.5, cy - r * 0.45], [cx + r * 0.5, cy - r * 0.45]], col, r * 0.18);
        g.strokeStyle = col;
        g.lineWidth = r * 0.22;
        g.beginPath();
        g.arc(cx, cy + r * 0.1, r * 0.75, 0.25, Math.PI - 0.25);
        g.stroke();
        g.lineWidth = r * 0.12;
        g.beginPath();
        g.arc(cx, cy - r * 0.95, r * 0.2, 0, TAU);
        g.stroke();
        [-1, 1].forEach(d => {
          g.fillStyle = col;
          g.beginPath();
          g.moveTo(cx + d * r * 0.78, cy + r * 0.15);
          g.lineTo(cx + d * r * 1.02, cy - r * 0.05);
          g.lineTo(cx + d * r * 0.62, cy + r * 0.05);
          g.fill();
        });
        g.globalAlpha = 0.5;
        [[-0.2, 0.2], [0.3, 0.6], [-0.5, 0.55]].forEach(([dx, dy]) => circ(g, cx + dx * r, cy + dy * r, r * 0.07, '#d88a4a'));
        g.globalAlpha = 1;
      },
      gem(g, cx, cy, r) {
        // a pink pearl
        glowAt(g, cx, cy, r * 2.4, '#ffb0e0');
        circ(g, cx, cy, r * 1.15, rad(g, cx - r * 0.4, cy - r * 0.4, 1, r * 1.3, ['#fff', '#ffd0ec', '#e88ac0']));
        shine(g, cx - r * 0.35, cy - r * 0.4, r * 0.3, 0.9);
        twinkle(g, cx + r, cy - r * 0.9, r * 0.45);
      },
      box(g, cx, cy, r) {
        // a message in a bottle
        shadow(g, cx, cy, r);
        g.save();
        g.translate(cx, cy);
        g.rotate(-0.5);
        rr(g, -r * 0.55, -r * 0.8, r * 1.1, r * 1.75, r * 0.35, 'rgba(110,200,150,.75)');
        rr(g, -r * 0.22, -r * 1.25, r * 0.44, r * 0.55, r * 0.1, 'rgba(110,200,150,.85)');
        rr(g, -r * 0.2, -r * 1.45, r * 0.4, r * 0.25, r * 0.06, '#a8744a');
        rr(g, -r * 0.32, -r * 0.45, r * 0.64, r * 1.0, r * 0.1, '#fff3d0');
        g.fillStyle = '#c0453a';
        g.font = `800 ${r * 0.85}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('?', 0, r * 0.08);
        shine(g, -r * 0.3, -r * 0.4, r * 0.12, 0.8);
        g.restore();
      },
      mole(g, cx, cy, r, step) {
        // an orange fish
        const s = r / 13;
        const t = step ? 0.25 : -0.25;
        g.fillStyle = '#ff8a3a';
        g.beginPath();
        g.moveTo(cx - 10 * s, cy);
        g.lineTo(cx - 19 * s, cy - 8 * s + t * 10 * s);
        g.lineTo(cx - 19 * s, cy + 8 * s + t * 10 * s);
        g.fill();
        ell(g, cx, cy, 13 * s, 9 * s, lin(g, 0, cy - 9 * s, 0, cy + 9 * s, ['#ffc070', '#ff7a2a', '#e0501a']));
        line(g, [[cx - 3 * s, cy - 8 * s], [cx - 3 * s, cy + 8 * s]], '#fff', 2.4 * s);
        line(g, [[cx + 4 * s, cy - 8 * s], [cx + 4 * s, cy + 8 * s]], '#fff', 2 * s);
        eye(g, cx + 8 * s, cy - 2 * s, s);
        ell(g, cx - 2 * s, cy - 9 * s, 4 * s, 2 * s, '#ff9a4a', -0.3);
      },
      mgem(g, cx, cy, r, step) {
        // a golden fish with a pearl
        const s = r / 13;
        const t = step ? 0.25 : -0.25;
        g.fillStyle = '#e8a820';
        g.beginPath();
        g.moveTo(cx - 10 * s, cy);
        g.lineTo(cx - 20 * s, cy - 9 * s + t * 10 * s);
        g.lineTo(cx - 20 * s, cy + 9 * s + t * 10 * s);
        g.fill();
        ell(g, cx, cy, 13 * s, 9 * s, goldGrad(g, cy, 9 * s));
        eye(g, cx + 7 * s, cy - 2 * s, s);
        circ(g, cx + 14 * s, cy + 2 * s, 4.2 * s, rad(g, cx + 13 * s, cy + s, 0.5, 5 * s, ['#fff', '#ffd8f0', '#e8a8d0']));
        twinkle(g, cx - 4 * s, cy - 11 * s, 4 * s);
      },
      tnt(g, cx, cy, r) {
        // a spiky sea mine
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8;
          line(g, [[cx, cy], [cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 1.3]], '#3a3a4a', r * 0.2);
          circ(g, cx + Math.cos(a) * r * 1.32, cy + Math.sin(a) * r * 1.32, r * 0.13, '#5a5a6a');
        }
        circ(g, cx, cy, r * 0.95, rad(g, cx - r * 0.3, cy - r * 0.3, 1, r, ['#7a7a8a', '#3a3a4a', '#1a1a24']));
        circ(g, cx, cy - r * 0.1, r * 0.22, '#ff3a3a');
        glowAt(g, cx, cy - r * 0.1, r * 0.7, '#ff3a3a');
      },
    },
  };

  // ------------------------------------------------------------ Christmas snow
  MAPS.ice = {
    icon: '❄️',
    bg: {
      sky: ['#0a1440', '#1a2a6a', '#3a4a8a'],
      sky2(g, R, lite) {
        if (!lite) {
          // aurora
          [['#5affb0', 30], ['#7ab0ff', 45]].forEach(([col, y], i) => {
            g.fillStyle = lin(g, 0, y - 20, 0, y + 20, [col + '00', col + '55', col + '00']);
            g.beginPath();
            g.moveTo(0, y);
            for (let X = 0; X <= W; X += 20) g.lineTo(X, y + Math.sin(X * 0.01 + i * 2) * 14 - 12);
            for (let X = W; X >= 0; X -= 20) g.lineTo(X, y + Math.sin(X * 0.01 + i * 2) * 14 + 14);
            g.fill();
          });
        }
        g.fillStyle = '#fff';
        for (let i = 0; i < 40; i++) circ(g, R() * W, R() * 70, R() * 1.4 + 0.4, '#fff');
      },
      hills: ['#d8e8ff', '#b8d0f8'],
      earth: ['#4a68b0', '#3a5498', '#2a3e7e', '#18245a'],
      bands: [
        [220, 'rgba(255,255,255,.08)'],
        [330, 'rgba(255,255,255,.06)'],
        [470, 'rgba(0,0,40,.12)'],
      ],
      lip: '#ffffff',
      lip2(g) {
        // icicles
        for (let X = 14; X < W; X += 26 + ((X * 7) % 13)) {
          const h = 8 + ((X * 13) % 14);
          g.fillStyle = 'rgba(220,240,255,.85)';
          g.beginPath();
          g.moveTo(X - 4, GR + 2);
          g.lineTo(X + 4, GR + 2);
          g.lineTo(X, GR + 2 + h);
          g.fill();
        }
      },
      deco(g, R, lite) {
        if (lite) return;
        for (let i = 0; i < 50; i++) {
          g.globalAlpha = 0.15 + R() * 0.2;
          circ(g, R() * W, GR + 20 + R() * (H - GR - 30), 0.8 + R() * 1.6, '#fff');
        }
        g.globalAlpha = 1;
        // big faint frost flakes in the side walls, no glow: the ice-crystal item must stand out from them
        [[8, 330], [W - 8, 420]].forEach(([x, y]) => {
          for (let j = 0; j < 6; j++) {
            const a = (j * TAU) / 6;
            line(g, [[x, y], [x + Math.cos(a) * 22, y + Math.sin(a) * 22]], 'rgba(230,248,255,.22)', 2);
          }
        });
      },
      beam: ['#a8744a', '#6a4228'],
      beamTop(g) {
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(30, 84);
        for (let X = 30; X <= W - 30; X += 12) g.lineTo(X, 80 - Math.abs(Math.sin(X * 0.11)) * 3);
        g.lineTo(W - 30, 84);
        g.fill();
      },
      bulbs: ['#ff5a5a', '#5aff8a', '#ffd04a', '#5ab4ff'],
    },
    items: {
      g1(g, cx, cy, r) {
        // candy cane
        shadow(g, cx, cy, r);
        const pts = [[cx + r * 0.3, cy + r * 1.05], [cx + r * 0.3, cy - r * 0.35]];
        const hook = () => {
          g.beginPath();
          g.moveTo(...pts[0]);
          g.lineTo(...pts[1]);
          g.arc(cx - r * 0.18, cy - r * 0.35, r * 0.48, 0, Math.PI, true);
        };
        g.lineCap = 'round';
        g.lineWidth = r * 0.42;
        g.strokeStyle = '#fff';
        hook();
        g.stroke();
        g.setLineDash([r * 0.32, r * 0.32]);
        g.strokeStyle = '#e8303a';
        hook();
        g.stroke();
        g.setLineDash([]);
      },
      g2(g, cx, cy, r) {
        shadow(g, cx, cy, r);
        gift(g, cx, cy + r * 0.1, r * 0.75, '#e8303a', '#ffd04a');
      },
      g3(g, cx, cy, r) {
        shadow(g, cx, cy, r);
        gift(g, cx, cy + r * 0.12, r * 0.72, '#2fae5a', '#ff4a5a');
        twinkle(g, cx + r * 0.7, cy - r * 0.6, r * 0.18);
      },
      g4(g, cx, cy, r) {
        // Santa's sack
        shadow(g, cx, cy, r);
        gift(g, cx - r * 0.35, cy - r * 0.55, r * 0.3, '#5ab4ff', '#fff');
        gift(g, cx + r * 0.3, cy - r * 0.62, r * 0.26, '#ffd04a', '#e8303a');
        g.fillStyle = lin(g, 0, cy - r * 0.6, 0, cy + r, ['#ff5a5a', '#c8202a', '#8a101a']);
        g.beginPath();
        g.moveTo(cx - r * 0.55, cy - r * 0.45);
        g.quadraticCurveTo(cx - r * 1.25, cy + r * 0.1, cx - r * 0.95, cy + r * 0.8);
        g.quadraticCurveTo(cx, cy + r * 1.1, cx + r * 0.95, cy + r * 0.8);
        g.quadraticCurveTo(cx + r * 1.25, cy + r * 0.1, cx + r * 0.55, cy - r * 0.45);
        g.closePath();
        g.fill();
        rr(g, cx - r * 0.62, cy - r * 0.52, r * 1.24, r * 0.2, r * 0.1, '#fff');
        line(g, [[cx - r * 0.3, cy + r * 0.05], [cx - r * 0.1, cy + r * 0.55]], 'rgba(255,255,255,.2)', r * 0.1);
        star(g, cx + r * 0.35, cy + r * 0.35, r * 0.2, '#ffd04a');
      },
      r1(g, cx, cy, r) {
        // snowball
        shadow(g, cx, cy, r);
        circ(g, cx, cy, r * 0.95, rad(g, cx - r * 0.3, cy - r * 0.35, 1, r, ['#ffffff', '#e8f0ff', '#a8bce8']));
        circ(g, cx + r * 0.3, cy + r * 0.2, r * 0.12, 'rgba(160,180,230,.5)');
      },
      r2(g, cx, cy, r) {
        // a block of ice
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.95, cy - r * 0.8, r * 1.9, r * 1.6, r * 0.25, 'rgba(150,200,255,.75)');
        rr(g, cx - r * 0.95, cy - r * 0.8, r * 1.9, r * 0.35, r * 0.2, 'rgba(230,245,255,.8)');
        line(g, [[cx - r * 0.5, cy - r * 0.2], [cx - r * 0.1, cy + r * 0.5]], 'rgba(255,255,255,.7)', 2);
        line(g, [[cx + r * 0.3, cy - r * 0.1], [cx + r * 0.6, cy + r * 0.3]], 'rgba(255,255,255,.5)', 1.5);
      },
      gem(g, cx, cy, r) {
        // ice crystal
        glowAt(g, cx, cy, r * 2.5, '#bff4ff');
        for (let j = 0; j < 6; j++) {
          const a = (j * TAU) / 6;
          line(g, [[cx, cy], [cx + Math.cos(a) * r * 1.4, cy + Math.sin(a) * r * 1.4]], '#e8fbff', r * 0.3);
          line(g, [[cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8], [cx + Math.cos(a + 0.5) * r * 1.1, cy + Math.sin(a + 0.5) * r * 1.1]], '#bff4ff', r * 0.16);
        }
        circ(g, cx, cy, r * 0.45, '#7ae0ff');
        twinkle(g, cx + r, cy - r, r * 0.45);
      },
      box(g, cx, cy, r) {
        // Christmas stocking
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r, ['#ff4a4a', '#b81a2a']);
        g.beginPath();
        g.moveTo(cx - r * 0.55, cy - r * 0.7);
        g.lineTo(cx + r * 0.3, cy - r * 0.7);
        g.lineTo(cx + r * 0.3, cy + r * 0.2);
        g.quadraticCurveTo(cx + r * 1.2, cy + r * 0.2, cx + r * 1.0, cy + r * 0.85);
        g.quadraticCurveTo(cx - r * 0.2, cy + r * 1.1, cx - r * 0.55, cy + r * 0.5);
        g.closePath();
        g.fill();
        rr(g, cx - r * 0.7, cy - r * 1.0, r * 1.15, r * 0.4, r * 0.18, '#fff');
        g.fillStyle = '#ffd04a';
        g.font = `800 ${r * 0.8}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('?', cx - r * 0.1, cy + r * 0.15);
      },
      mole(g, cx, cy, r, step) {
        // penguin
        const s = r / 15;
        legs(g, cx, cy + 2 * s, s, step, '#ff9a2a');
        ell(g, cx, cy, 11 * s, 13 * s, '#1a1a2a');
        ell(g, cx + 2 * s, cy + 2 * s, 7 * s, 10 * s, '#fff');
        eye(g, cx + 5 * s, cy - 6 * s, s);
        g.fillStyle = '#ff9a2a';
        g.beginPath();
        g.moveTo(cx + 9 * s, cy - 4 * s);
        g.lineTo(cx + 15 * s, cy - 2 * s);
        g.lineTo(cx + 9 * s, cy);
        g.fill();
        ell(g, cx - 9 * s, cy + 2 * s, 3 * s, 7 * s, '#2a2a3a', 0.3);
      },
      mgem(g, cx, cy, r, step) {
        // penguin carrying a golden present
        const s = r / 15;
        legs(g, cx, cy + 2 * s, s, step, '#ff9a2a');
        ell(g, cx, cy, 11 * s, 13 * s, '#1a1a2a');
        ell(g, cx + 2 * s, cy + 2 * s, 7 * s, 10 * s, '#fff');
        eye(g, cx + 5 * s, cy - 6 * s, s);
        rr(g, cx - 1 * s, cy - 15 * s, 12 * s, 3 * s, s, '#e8303a');
        gift(g, cx + 8 * s, cy + 4 * s, 5 * s, '#ffd04a', '#e8303a');
      },
      tnt(g, cx, cy, r) {
        // a crate of fireworks
        shadow(g, cx, cy, r);
        [['#ff4a5a', -0.45], ['#5ab4ff', 0], ['#ffd04a', 0.45]].forEach(([col, d], i) => {
          rr(g, cx + d * r - r * 0.16, cy - r * 1.1 - (i === 1 ? r * 0.2 : 0), r * 0.32, r * 0.9, r * 0.08, col);
          g.fillStyle = '#fff';
          g.beginPath();
          g.moveTo(cx + d * r - r * 0.2, cy - r * 1.1 - (i === 1 ? r * 0.2 : 0));
          g.lineTo(cx + d * r, cy - r * 1.4 - (i === 1 ? r * 0.2 : 0));
          g.lineTo(cx + d * r + r * 0.2, cy - r * 1.1 - (i === 1 ? r * 0.2 : 0));
          g.fill();
        });
        rr(g, cx - r, cy - r * 0.4, r * 2, r * 1.2, r * 0.1, lin(g, 0, cy - r * 0.4, 0, cy + r * 0.8, ['#c89a5a', '#8a5a2a']));
        line(g, [[cx - r, cy - r * 0.4], [cx + r, cy + r * 0.8]], '#6a4220', r * 0.1);
        g.fillStyle = '#e8303a';
        g.font = `900 ${r * 0.7}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('!', cx, cy + r * 0.2);
      },
    },
  };

  // ------------------------------------------------------------ desert tomb
  MAPS.tomb = {
    icon: '🏜️',
    bg: {
      sky: ['#ff9a5a', '#ffc87a', '#ffe8b0'],
      sky2(g) {
        circ(g, 860, 44, 24, '#fff2c0');
        glowAt(g, 860, 44, 70, '#ffe08a');
        [[180, 95, 70], [300, 95, 46], [640, 95, 58]].forEach(([x, y, s]) => {
          g.fillStyle = '#e8a860';
          g.beginPath();
          g.moveTo(x - s, y);
          g.lineTo(x, y - s * 0.8);
          g.lineTo(x + s, y);
          g.fill();
          g.fillStyle = '#c8884a';
          g.beginPath();
          g.moveTo(x, y - s * 0.8);
          g.lineTo(x + s, y);
          g.lineTo(x + s * 0.3, y);
          g.fill();
        });
      },
      hills: ['#e8b070'],
      earth: ['#7e5428', '#684420', '#4c3018', '#2a180a'],
      bands: [
        [190, 'rgba(255,240,200,.08)'],
        [300, 'rgba(0,0,0,.08)'],
        [430, 'rgba(255,240,200,.05)'],
        [520, 'rgba(0,0,0,.12)'],
      ],
      lip: '#f0c080',
      deco(g, R, lite) {
        // hieroglyph bands and torches
        [[250, 0.18], [470, 0.14]].forEach(([y, a]) => {
          g.globalAlpha = a;
          for (let X = 20; X < W; X += 34) {
            const k = (X / 34) | 0;
            g.strokeStyle = '#3a1a0a';
            g.lineWidth = 2;
            g.beginPath();
            if (k % 4 === 0) g.arc(X, y, 6, 0, TAU);
            else if (k % 4 === 1) {
              g.moveTo(X - 6, y + 6);
              g.lineTo(X, y - 6);
              g.lineTo(X + 6, y + 6);
            } else if (k % 4 === 2) {
              g.moveTo(X, y - 7);
              g.lineTo(X, y + 7);
              g.moveTo(X - 5, y - 2);
              g.lineTo(X + 5, y - 2);
            } else g.ellipse(X, y, 7, 4, 0, 0, TAU);
            g.stroke();
          }
          g.globalAlpha = 1;
        });
        if (!lite)
          // torches on the side walls only, with a bracket so they read as part of the wall
          [[14, 360], [W - 14, 300]].forEach(([x, y]) => {
            glowAt(g, x, y, 40, '#ffb040');
            rr(g, x < W / 2 ? 0 : x - 2, y + 10, 16, 4, 2, '#3a2410');
            rr(g, x - 3, y, 6, 18, 2, '#5a3a1a');
            ell(g, x, y - 4, 6, 9, '#ffc040');
            ell(g, x, y - 2, 3, 5, '#fff2a0');
          });
      },
      beam: ['#d8b080', '#9a6a3a'],
      bulbs: ['#ffd04a', '#ff9a3a'],
    },
    items: {
      g1(g, cx, cy, r) {
        shadow(g, cx, cy, r);
        coinDisc(g, cx, cy, r);
        g.strokeStyle = '#a8700e';
        g.lineWidth = r * 0.14;
        g.beginPath();
        g.ellipse(cx, cy - r * 0.32, r * 0.2, r * 0.26, 0, 0, TAU);
        g.moveTo(cx, cy - r * 0.06);
        g.lineTo(cx, cy + r * 0.5);
        g.moveTo(cx - r * 0.3, cy + r * 0.1);
        g.lineTo(cx + r * 0.3, cy + r * 0.1);
        g.stroke();
      },
      g2(g, cx, cy, r) {
        // golden urn
        shadow(g, cx, cy, r);
        g.strokeStyle = '#c98a12';
        g.lineWidth = r * 0.14;
        [-1, 1].forEach(d => {
          g.beginPath();
          g.arc(cx + d * r * 0.7, cy - r * 0.2, r * 0.3, d < 0 ? Math.PI * 0.5 : -Math.PI * 0.5, d < 0 ? Math.PI * 1.5 : Math.PI * 0.5);
          g.stroke();
        });
        ell(g, cx, cy + r * 0.15, r * 0.75, r * 0.8, goldGrad(g, cy, r));
        rr(g, cx - r * 0.3, cy - r * 0.95, r * 0.6, r * 0.45, r * 0.1, '#e8b030');
        rr(g, cx - r * 0.45, cy - r * 1.05, r * 0.9, r * 0.16, r * 0.08, '#ffe080');
        line(g, [[cx - r * 0.6, cy + r * 0.15], [cx + r * 0.6, cy + r * 0.15]], '#3a6ac8', r * 0.12);
        shine(g, cx - r * 0.35, cy - r * 0.05, r * 0.16);
      },
      g3(g, cx, cy, r) {
        // golden cat statue
        shadow(g, cx, cy, r);
        const gg = goldGrad(g, cy, r);
        rr(g, cx - r * 0.6, cy + r * 0.6, r * 1.2, r * 0.3, r * 0.06, '#8a6a3a');
        ell(g, cx, cy + r * 0.2, r * 0.45, r * 0.55, gg);
        circ(g, cx, cy - r * 0.5, r * 0.32, gg);
        g.fillStyle = gg;
        [-1, 1].forEach(d => {
          g.beginPath();
          g.moveTo(cx + d * r * 0.1, cy - r * 0.75);
          g.lineTo(cx + d * r * 0.3, cy - r * 1.05);
          g.lineTo(cx + d * r * 0.32, cy - r * 0.62);
          g.fill();
        });
        line(g, [[cx + r * 0.4, cy + r * 0.6], [cx + r * 0.65, cy + r * 0.2], [cx + r * 0.55, cy - r * 0.05]], '#e8b030', r * 0.12);
        rr(g, cx - r * 0.3, cy - r * 0.22, r * 0.6, r * 0.1, r * 0.05, '#3a6ac8');
        circ(g, cx - r * 0.12, cy - r * 0.55, r * 0.05, '#3a2a10');
        circ(g, cx + r * 0.12, cy - r * 0.55, r * 0.05, '#3a2a10');
        shine(g, cx - r * 0.2, cy + r * 0.1, r * 0.1);
      },
      g4(g, cx, cy, r) {
        // pharaoh mask
        shadow(g, cx, cy, r);
        g.fillStyle = '#2a4aa8';
        g.beginPath();
        g.moveTo(cx - r * 0.5, cy - r * 0.95);
        g.quadraticCurveTo(cx, cy - r * 1.2, cx + r * 0.5, cy - r * 0.95);
        g.lineTo(cx + r * 1.0, cy + r * 0.85);
        g.lineTo(cx - r * 1.0, cy + r * 0.85);
        g.closePath();
        g.fill();
        g.strokeStyle = '#ffd04a';
        g.lineWidth = r * 0.08;
        for (let i = 1; i < 5; i++) {
          g.beginPath();
          g.moveTo(cx - r * (0.5 + i * 0.1), cy - r * 0.95 + i * r * 0.36);
          g.lineTo(cx - r * 0.45, cy - r * 0.95 + i * r * 0.36);
          g.moveTo(cx + r * (0.5 + i * 0.1), cy - r * 0.95 + i * r * 0.36);
          g.lineTo(cx + r * 0.45, cy - r * 0.95 + i * r * 0.36);
          g.stroke();
        }
        ell(g, cx, cy - r * 0.1, r * 0.48, r * 0.62, goldGrad(g, cy, r));
        rr(g, cx - r * 0.1, cy + r * 0.45, r * 0.2, r * 0.45, r * 0.06, '#2a4aa8');
        [-1, 1].forEach(d => {
          ell(g, cx + d * r * 0.2, cy - r * 0.25, r * 0.12, r * 0.06, '#fff');
          circ(g, cx + d * r * 0.2, cy - r * 0.25, r * 0.045, '#1a1a2a');
          line(g, [[cx + d * r * 0.07, cy - r * 0.25], [cx + d * r * 0.38, cy - r * 0.27]], '#1a1a2a', r * 0.035);
        });
        line(g, [[cx - r * 0.12, cy + r * 0.12], [cx + r * 0.12, cy + r * 0.12]], '#a8700e', r * 0.05);
        circ(g, cx, cy - r * 0.75, r * 0.1, '#ff4a4a');
        twinkle(g, cx + r * 0.75, cy - r * 0.8, r * 0.18);
      },
      r1(g, cx, cy, r) {
        // a cracked clay pot
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r, ['#d88a5a', '#9a5030']);
        g.beginPath();
        g.moveTo(cx - r * 0.45, cy - r * 0.75);
        g.lineTo(cx - r * 0.15, cy - r * 0.75);
        g.lineTo(cx, cy - r * 0.45);
        g.lineTo(cx + r * 0.2, cy - r * 0.75);
        g.lineTo(cx + r * 0.45, cy - r * 0.75);
        g.quadraticCurveTo(cx + r * 1.0, cy, cx + r * 0.5, cy + r * 0.8);
        g.lineTo(cx - r * 0.5, cy + r * 0.8);
        g.quadraticCurveTo(cx - r * 1.0, cy, cx - r * 0.45, cy - r * 0.75);
        g.fill();
        line(g, [[cx - r * 0.1, cy - r * 0.2], [cx + r * 0.1, cy + r * 0.2], [cx - r * 0.05, cy + r * 0.5]], '#5a2a14', 1.5);
        line(g, [[cx - r * 0.7, cy + r * 0.1], [cx + r * 0.7, cy + r * 0.1]], '#f0b080', 1.5);
      },
      r2(g, cx, cy, r) {
        // a carved stone block
        shadow(g, cx, cy, r);
        rr(g, cx - r, cy - r * 0.7, r * 2, r * 1.4, r * 0.12, lin(g, 0, cy - r, 0, cy + r, ['#e8c890', '#b08850']));
        g.strokeStyle = 'rgba(90,60,30,.55)';
        g.lineWidth = 2;
        for (let i = 0; i < 3; i++) {
          const x = cx - r * 0.6 + i * r * 0.6;
          g.beginPath();
          if (i === 0) g.arc(x, cy - r * 0.1, r * 0.18, 0, TAU);
          else if (i === 1) {
            g.moveTo(x - r * 0.18, cy + r * 0.15);
            g.lineTo(x, cy - r * 0.3);
            g.lineTo(x + r * 0.18, cy + r * 0.15);
          } else g.ellipse(x, cy - r * 0.05, r * 0.22, r * 0.12, 0, 0, TAU);
          g.stroke();
        }
        line(g, [[cx - r * 0.85, cy + r * 0.38], [cx + r * 0.85, cy + r * 0.38]], 'rgba(90,60,30,.4)', 1.5);
      },
      gem(g, cx, cy, r) {
        // emerald scarab
        glowAt(g, cx, cy, r * 2.3, '#5aff9a');
        line(g, [[cx - r * 1.1, cy - r * 0.3], [cx + r * 1.1, cy + r * 0.5]], '#1a5a3a', 1.4);
        line(g, [[cx + r * 1.1, cy - r * 0.3], [cx - r * 1.1, cy + r * 0.5]], '#1a5a3a', 1.4);
        ell(g, cx, cy + r * 0.15, r * 0.8, r * 1.0, lin(g, 0, cy - r, 0, cy + r, ['#9affc0', '#2fbf6a', '#0f6a3a']));
        circ(g, cx, cy - r * 0.85, r * 0.42, '#1f8a4a');
        line(g, [[cx, cy - r * 0.45], [cx, cy + r * 1.1]], 'rgba(0,60,30,.6)', 1.4);
        shine(g, cx - r * 0.3, cy - r * 0.1, r * 0.22, 0.8);
      },
      box(g, cx, cy, r) {
        // ancient casket
        shadow(g, cx, cy, r);
        rr(g, cx - r * 1.05, cy - r * 0.55, r * 2.1, r * 1.35, r * 0.12, lin(g, 0, cy - r, 0, cy + r, ['#6a3a8a', '#3a1a5a']));
        rr(g, cx - r * 1.15, cy - r * 0.8, r * 2.3, r * 0.4, r * 0.15, '#8a5aa8');
        g.strokeStyle = '#ffd04a';
        g.lineWidth = r * 0.12;
        g.beginPath();
        g.ellipse(cx, cy - r * 0.15, r * 0.16, r * 0.2, 0, 0, TAU);
        g.moveTo(cx, cy + r * 0.05);
        g.lineTo(cx, cy + r * 0.6);
        g.moveTo(cx - r * 0.28, cy + r * 0.22);
        g.lineTo(cx + r * 0.28, cy + r * 0.22);
        g.stroke();
      },
      mole(g, cx, cy, r, step) {
        // scorpion
        const s = r / 15;
        const col = '#b0502a';
        for (let i = 0; i < 3; i++) {
          const d = (step ? 1 : -1) * (i % 2 ? 1 : -1) * 1.5;
          line(g, [[cx - 4 * s + i * 4 * s, cy + 3 * s], [cx - 7 * s + i * 4 * s + d, cy + 9 * s]], '#7a3018', 1.6 * s);
        }
        ell(g, cx, cy + 2 * s, 9 * s, 5 * s, col);
        line(g, [[cx - 8 * s, cy + 2 * s], [cx - 14 * s, cy - 4 * s], [cx - 12 * s, cy - 11 * s], [cx - 6 * s, cy - 12 * s]], col, 3.2 * s);
        circ(g, cx - 5 * s, cy - 12 * s, 2.2 * s, '#ff8a3a');
        [-1, 1].forEach(d => {
          line(g, [[cx + 7 * s, cy + 2 * s], [cx + 12 * s, cy + 2 * s + d * 4 * s]], col, 2 * s);
          ell(g, cx + 14 * s, cy + 2 * s + d * 5 * s, 3 * s, 2 * s, col);
        });
        eye(g, cx + 7 * s, cy - 1 * s, 0.6 * s);
      },
      mgem(g, cx, cy, r, step) {
        // golden cobra
        const s = r / 15;
        const w = step ? 2 : -2;
        line(g, [[cx - 14 * s, cy + 10 * s], [cx - 7 * s, cy + 10 * s + w * s], [cx, cy + 10 * s], [cx + 4 * s, cy + 4 * s], [cx + 4 * s, cy - 4 * s]], '#e8a820', 5 * s);
        ell(g, cx + 4 * s, cy - 8 * s, 7 * s, 8 * s, goldGrad(g, cy - 8 * s, 8 * s));
        ell(g, cx + 4 * s, cy - 6 * s, 3 * s, 5 * s, '#c84a2a');
        circ(g, cx + 4 * s, cy - 13 * s, 3.5 * s, '#ffd04a');
        circ(g, cx + 5.5 * s, cy - 13.5 * s, 1.1 * s, '#ff2a4a');
        twinkle(g, cx - 6 * s, cy - 6 * s, 3.5 * s);
      },
      tnt(g, cx, cy, r) {
        // a jar of lamp oil
        shadow(g, cx, cy, r);
        ell(g, cx, cy + r * 0.15, r * 0.85, r * 0.85, lin(g, 0, cy - r, 0, cy + r, ['#c86a3a', '#7a3418']));
        rr(g, cx - r * 0.35, cy - r * 0.95, r * 0.7, r * 0.4, r * 0.1, '#9a4a24');
        line(g, [[cx, cy - r * 0.95], [cx + r * 0.2, cy - r * 1.3]], '#e8d8b8', 2);
        circ(g, cx + r * 0.25, cy - r * 1.35, r * 0.16, '#ffb040');
        g.fillStyle = '#ffd04a';
        g.beginPath();
        g.moveTo(cx, cy - r * 0.35);
        g.quadraticCurveTo(cx + r * 0.4, cy + r * 0.1, cx, cy + r * 0.45);
        g.quadraticCurveTo(cx - r * 0.4, cy + r * 0.1, cx, cy - r * 0.35);
        g.fill();
      },
    },
  };

  // ------------------------------------------------------------ candy land
  MAPS.candy = {
    icon: '🍭',
    bg: {
      sky: ['#ff9ad8', '#ffc0e8', '#ffe8f4'],
      sky2(g) {
        [[160, 30], [520, 22], [840, 36]].forEach(([x, y]) => {
          [0, 16, 32, 46].forEach((d, i) => circ(g, x + d, y + (i % 2 ? -7 : 0), 13 - (i % 2) * 2, i % 2 ? '#fff0fa' : '#ffd8f0'));
        });
        // lollipop trees
        [[90, '#ff5a8a'], [380, '#5ad8ff'], [700, '#ffd04a'], [930, '#8aff9a']].forEach(([x, col]) => {
          line(g, [[x, 96], [x, 60]], '#fff', 3);
          circ(g, x, 52, 13, col);
          g.strokeStyle = '#fff';
          g.lineWidth = 2;
          g.beginPath();
          for (let a = 0; a < 12; a += 0.4) g.lineTo(x + Math.cos(a) * a, 52 + Math.sin(a) * a);
          g.stroke();
        });
      },
      hills: ['#9af0c0', '#6ad8a8'],
      earth: ['#5a2e1c', '#4a2414', '#36180c', '#200c04'],
      // cake layers as faint tints on dark chocolate: the sweets must pop, not the stripes
      bands: [
        [180, 'rgba(255,154,200,.12)'],
        [330, 'rgba(0,0,0,.12)'],
        [450, 'rgba(255,176,216,.09)'],
      ],
      lip: '#fff0f6',
      lip2(g) {
        // frosting drips
        for (let X = 10; X < W; X += 30) {
          const h = 6 + ((X * 7) % 10);
          rr(g, X - 5, GR, 10, h, 5, '#fff0f6');
        }
      },
      deco(g, R, lite) {
        if (lite) return;
        const cols = ['#ff5a8a', '#5ad8ff', '#ffd04a', '#8aff9a', '#c88aff', '#fff'];
        g.globalAlpha = 0.28;
        for (let i = 0; i < 60; i++) {
          g.save();
          g.translate(R() * W, GR + 20 + R() * (H - GR - 30));
          g.rotate(R() * 3);
          rr(g, -3, -1, 6, 2, 1, cols[i % cols.length]);
          g.restore();
        }
        g.globalAlpha = 1;
      },
      beam: ['#ffd0e8', '#e890c0'],
      beamTop(g) {
        g.fillStyle = '#ff5a8a';
        for (let X = 36; X < W - 36; X += 24) {
          g.beginPath();
          g.moveTo(X, 96);
          g.lineTo(X + 12, 82);
          g.lineTo(X + 18, 82);
          g.lineTo(X + 6, 96);
          g.fill();
        }
      },
      bulbs: ['#ff5a8a', '#5ad8ff', '#ffd04a'],
    },
    items: {
      g1(g, cx, cy, r) {
        // wrapped candy
        shadow(g, cx, cy, r);
        [-1, 1].forEach(d => {
          g.fillStyle = '#ffd04a';
          g.beginPath();
          g.moveTo(cx + d * r * 0.6, cy);
          g.lineTo(cx + d * r * 1.25, cy - r * 0.5);
          g.lineTo(cx + d * r * 1.25, cy + r * 0.5);
          g.fill();
        });
        ell(g, cx, cy, r * 0.75, r * 0.6, lin(g, 0, cy - r, 0, cy + r, ['#ff9ac8', '#e83a8a']));
        line(g, [[cx - r * 0.3, cy - r * 0.5], [cx - r * 0.1, cy + r * 0.55]], '#fff', r * 0.14);
        line(g, [[cx + r * 0.2, cy - r * 0.55], [cx + r * 0.4, cy + r * 0.45]], '#fff', r * 0.14);
      },
      g2(g, cx, cy, r) {
        // donut
        shadow(g, cx, cy, r);
        circ(g, cx, cy, r * 1.0, '#d89a5a');
        g.fillStyle = '#ff8ac8';
        g.beginPath();
        for (let a = 0; a <= TAU + 0.01; a += 0.3) g.lineTo(cx + Math.cos(a) * r * (0.88 + Math.sin(a * 5) * 0.06), cy + Math.sin(a) * r * (0.88 + Math.sin(a * 5) * 0.06));
        g.fill();
        circ(g, cx, cy, r * 0.32, '#5a2a14');
        const cols = ['#fff', '#5ad8ff', '#ffd04a', '#8aff9a'];
        for (let i = 0; i < 10; i++) {
          const a = i * 0.63;
          const q = r * (0.5 + (i % 3) * 0.12);
          g.save();
          g.translate(cx + Math.cos(a) * q, cy + Math.sin(a) * q);
          g.rotate(a * 2);
          rr(g, -r * 0.1, -r * 0.03, r * 0.2, r * 0.06, r * 0.03, cols[i % 4]);
          g.restore();
        }
      },
      g3(g, cx, cy, r) {
        // a whole cake with a cherry
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.95, cy - r * 0.35, r * 1.9, r * 1.05, r * 0.15, lin(g, 0, cy - r * 0.35, 0, cy + r * 0.7, ['#8a4a2a', '#5a2a14']));
        line(g, [[cx - r * 0.95, cy + r * 0.2], [cx + r * 0.95, cy + r * 0.2]], '#ffb0d8', r * 0.1);
        g.fillStyle = '#fff0f6';
        g.beginPath();
        g.moveTo(cx - r * 0.98, cy - r * 0.3);
        g.quadraticCurveTo(cx, cy - r * 0.75, cx + r * 0.98, cy - r * 0.3);
        for (let X = 0.98; X >= -0.98; X -= 0.28) g.quadraticCurveTo(cx + X * r - r * 0.07, cy - r * 0.05, cx + X * r - r * 0.14, cy - r * 0.3);
        g.fill();
        circ(g, cx + r * 0.05, cy - r * 0.62, r * 0.18, '#e8202a');
        line(g, [[cx + r * 0.05, cy - r * 0.78], [cx + r * 0.2, cy - r * 0.95]], '#3a8a3a', 1.6);
        shine(g, cx, cy - r * 0.67, r * 0.05);
      },
      g4(g, cx, cy, r) {
        // three-tier birthday cake
        shadow(g, cx, cy, r);
        [[1.0, 0.55, '#ffb0d8'], [0.75, 0.05, '#fff0f6'], [0.5, -0.4, '#9ad8ff']].forEach(([w, y, col]) => {
          rr(g, cx - r * w, cy + y * r - r * 0.05, r * w * 2, r * 0.48, r * 0.1, col);
          for (let X = -w + 0.12; X < w; X += 0.24) circ(g, cx + X * r, cy + y * r - r * 0.04, r * 0.07, '#fff');
        });
        [-0.25, 0, 0.25].forEach((d, i) => {
          rr(g, cx + d * r - r * 0.04, cy - r * 0.75, r * 0.08, r * 0.3, r * 0.03, ['#ff5a8a', '#ffd04a', '#5ad8ff'][i]);
          ell(g, cx + d * r, cy - r * 0.82, r * 0.05, r * 0.09, '#ffb040');
        });
        twinkle(g, cx + r * 0.8, cy - r * 0.6, r * 0.16);
      },
      r1(g, cx, cy, r) {
        // broccoli (nobody wants it)
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.18, cy, r * 0.36, r * 0.85, r * 0.12, '#9ad87a');
        [[-0.45, -0.1], [0, -0.45], [0.45, -0.1], [-0.2, -0.25], [0.22, -0.28]].forEach(([dx, dy]) => circ(g, cx + dx * r, cy + dy * r, r * 0.4, '#3f9a3a'));
        [[-0.3, -0.3], [0.15, -0.55], [0.4, -0.2]].forEach(([dx, dy]) => circ(g, cx + dx * r, cy + dy * r, r * 0.12, '#6ac85a'));
      },
      r2(g, cx, cy, r) {
        // a big cabbage
        shadow(g, cx, cy, r);
        circ(g, cx, cy, r * 0.95, rad(g, cx - r * 0.2, cy - r * 0.3, 1, r, ['#d8ffb0', '#8ad85a', '#4a9a3a']));
        g.strokeStyle = 'rgba(40,100,30,.5)';
        g.lineWidth = 2;
        [0.3, 0.6].forEach(q => {
          g.beginPath();
          g.arc(cx, cy + r * 0.1, r * q, Math.PI * 1.1, Math.PI * 1.9);
          g.stroke();
        });
        line(g, [[cx, cy - r * 0.2], [cx, cy + r * 0.8]], 'rgba(255,255,255,.4)', 2);
      },
      gem(g, cx, cy, r) {
        // crystal lollipop
        glowAt(g, cx, cy - r * 0.2, r * 2.3, '#ff9ae0');
        line(g, [[cx, cy + r * 0.2], [cx, cy + r * 1.5]], '#fff', r * 0.22);
        const cols = ['#ff5a8a', '#ffd04a', '#5ad8ff', '#8aff9a', '#c88aff'];
        for (let i = 0; i < 5; i++) {
          g.fillStyle = cols[i];
          g.beginPath();
          g.moveTo(cx, cy - r * 0.3);
          g.arc(cx, cy - r * 0.3, r * 0.95, (i * TAU) / 5, ((i + 1) * TAU) / 5);
          g.fill();
        }
        shine(g, cx - r * 0.35, cy - r * 0.65, r * 0.22, 0.85);
      },
      box(g, cx, cy, r) {
        // a mystery candy box
        shadow(g, cx, cy, r);
        rr(g, cx - r, cy - r * 0.65, r * 2, r * 1.45, r * 0.18, lin(g, 0, cy - r, 0, cy + r, ['#c88aff', '#7a3ac8']));
        for (let i = 0; i < 6; i++) circ(g, cx - r * 0.7 + (i % 3) * r * 0.7, cy - r * 0.35 + ((i / 3) | 0) * r * 0.75, r * 0.1, '#fff');
        rr(g, cx - r * 1.08, cy - r * 0.85, r * 2.16, r * 0.34, r * 0.12, '#ff5a8a');
        g.fillStyle = '#fff';
        g.font = `900 ${r * 0.9}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('?', cx, cy + r * 0.12);
      },
      mole(g, cx, cy, r, step) {
        // gummy bear
        const s = r / 15;
        const col = 'rgba(255,70,90,.85)';
        legs(g, cx, cy + 1 * s, s * 1.1, step, col);
        ell(g, cx, cy + 2 * s, 9 * s, 10 * s, col);
        circ(g, cx + 2 * s, cy - 9 * s, 7 * s, col);
        circ(g, cx - 3 * s, cy - 15 * s, 2.8 * s, col);
        circ(g, cx + 7 * s, cy - 15 * s, 2.8 * s, col);
        eye(g, cx + 5 * s, cy - 10 * s, 0.7 * s);
        shine(g, cx - 3 * s, cy - 1 * s, 2.5 * s, 0.5);
      },
      mgem(g, cx, cy, r, step) {
        // rainbow gummy bear
        const s = r / 15;
        const col = lin(g, cx - 10 * s, 0, cx + 10 * s, 0, ['#ff5a8a', '#ffd04a', '#8aff9a', '#5ad8ff', '#c88aff']);
        legs(g, cx, cy + 1 * s, s * 1.1, step, '#c88aff');
        ell(g, cx, cy + 2 * s, 9 * s, 10 * s, col);
        circ(g, cx + 2 * s, cy - 9 * s, 7 * s, col);
        circ(g, cx - 3 * s, cy - 15 * s, 2.8 * s, '#ff5a8a');
        circ(g, cx + 7 * s, cy - 15 * s, 2.8 * s, '#5ad8ff');
        eye(g, cx + 5 * s, cy - 10 * s, 0.7 * s);
        twinkle(g, cx - 9 * s, cy - 12 * s, 4 * s);
      },
      tnt(g, cx, cy, r) {
        // a shaken soda bottle
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.5, cy - r * 0.55, r * 1.0, r * 1.5, r * 0.25, lin(g, cx - r, 0, cx + r, 0, ['#5a2a14', '#8a4a2a', '#5a2a14']));
        rr(g, cx - r * 0.2, cy - r * 1.05, r * 0.4, r * 0.55, r * 0.1, '#7a3a1a');
        rr(g, cx - r * 0.24, cy - r * 1.2, r * 0.48, r * 0.18, r * 0.06, '#e8303a');
        rr(g, cx - r * 0.5, cy - r * 0.15, r * 1.0, r * 0.45, r * 0.05, '#e8303a');
        g.fillStyle = '#fff';
        g.font = `900 ${r * 0.4}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('!!', cx, cy + r * 0.08);
        [[0.4, -1.3], [-0.3, -1.45], [0.1, -1.6]].forEach(([dx, dy], i) => circ(g, cx + dx * r, cy + dy * r, r * (0.1 + i * 0.03), 'rgba(255,255,255,.8)'));
      },
    },
  };

  // ------------------------------------------------------------ Tết market
  MAPS.tet = {
    icon: '🧧',
    bg: {
      sky: ['#5a0a2a', '#a8203a', '#ff8a4a'],
      sky2(g, R, lite) {
        if (!lite)
          [[200, 30, '#ffd04a'], [560, 22, '#ff7ab8'], [830, 36, '#8affd8']].forEach(([x, y, col]) => {
            for (let i = 0; i < 14; i++) {
              const a = (i * TAU) / 14;
              line(g, [[x + Math.cos(a) * 6, y + Math.sin(a) * 6], [x + Math.cos(a) * 18, y + Math.sin(a) * 18]], col, 1.6);
            }
          });
        // a string of red lanterns
        g.strokeStyle = 'rgba(255,220,150,.5)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(0, 10);
        g.quadraticCurveTo(W / 2, 40, W, 10);
        g.stroke();
        for (let X = 70; X < W; X += 140) {
          const y = 10 + Math.sin((X / W) * Math.PI) * 15;
          ell(g, X, y + 12, 9, 11, '#e8202a');
          rr(g, X - 5, y, 10, 3, 1, '#ffd04a');
          rr(g, X - 5, y + 22, 10, 3, 1, '#ffd04a');
          line(g, [[X, y + 25], [X, y + 32]], '#ffd04a', 1.5);
        }
      },
      hills: ['#7a1a2a', '#5a1020'],
      earth: ['#6a3a22', '#56301a', '#3e2010', '#221006'],
      bands: [
        [210, 'rgba(255,200,120,.05)'],
        [350, 'rgba(0,0,0,.1)'],
        [500, 'rgba(255,200,120,.04)'],
      ],
      lip: '#4a9a3a',
      deco(g, R, lite) {
        // yellow apricot blossom branches in the corners, petals in the soil
        const branch = (x, y, d) => {
          line(g, [[x, y], [x + d * 50, y + 30], [x + d * 90, y + 26]], '#4a2a1a', 4);
          line(g, [[x + d * 50, y + 30], [x + d * 70, y + 60]], '#4a2a1a', 3);
          [[50, 22], [90, 20], [70, 58], [30, 18], [62, 40]].forEach(([dx, dy]) => {
            for (let i = 0; i < 5; i++) {
              const a = (i * TAU) / 5;
              circ(g, x + d * dx + Math.cos(a) * 4, y + dy + Math.sin(a) * 4, 3.2, '#ffd04a');
            }
            circ(g, x + d * dx, y + dy, 2, '#e8702a');
          });
        };
        branch(0, GR + 4, 1);
        branch(W, GR + 4, -1);
        if (lite) return;
        for (let i = 0; i < 40; i++) {
          g.globalAlpha = 0.25 + R() * 0.3;
          ell(g, R() * W, GR + 40 + R() * (H - GR - 50), 3, 2, i % 3 ? '#ffd04a' : '#ff8ab8', R() * 3);
        }
        g.globalAlpha = 1;
      },
      beam: ['#c8303a', '#7a1420'],
      beamTop(g) {
        g.fillStyle = '#ffd04a';
        g.fillRect(36, 88, W - 72, 2);
      },
      bulbs: ['#ffd04a', '#ff5a3a'],
    },
    items: {
      g1(g, cx, cy, r) {
        // old gold coin with a square hole
        shadow(g, cx, cy, r);
        coinDisc(g, cx, cy, r);
        rr(g, cx - r * 0.25, cy - r * 0.25, r * 0.5, r * 0.5, 1, '#5a3410');
      },
      g2(g, cx, cy, r) {
        // lucky red envelope
        shadow(g, cx, cy, r);
        g.save();
        g.translate(cx, cy);
        g.rotate(-0.15);
        rr(g, -r * 0.65, -r * 0.95, r * 1.3, r * 1.85, r * 0.12, lin(g, 0, -r, 0, r, ['#ff4a4a', '#c8101a']));
        g.fillStyle = '#b80a14';
        g.beginPath();
        g.moveTo(-r * 0.65, -r * 0.95);
        g.lineTo(0, -r * 0.35);
        g.lineTo(r * 0.65, -r * 0.95);
        g.fill();
        circ(g, 0, -r * 0.35, r * 0.28, '#ffd04a');
        for (let i = 0; i < 5; i++) {
          const a = (i * TAU) / 5 - Math.PI / 2;
          circ(g, Math.cos(a) * r * 0.32, r * 0.35 + Math.sin(a) * r * 0.32, r * 0.16, '#ffd04a');
        }
        circ(g, 0, r * 0.35, r * 0.12, '#e8702a');
        g.restore();
      },
      g3(g, cx, cy, r) {
        // bánh chưng
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.9, cy - r * 0.8, r * 1.8, r * 1.6, r * 0.15, lin(g, 0, cy - r, 0, cy + r, ['#6ac85a', '#2f7a2a']));
        rr(g, cx - r * 0.75, cy - r * 0.65, r * 1.5, r * 1.3, r * 0.1, 'rgba(255,255,255,.12)');
        g.strokeStyle = '#f0e0b0';
        g.lineWidth = r * 0.1;
        g.beginPath();
        [-0.35, 0.35].forEach(d => {
          g.moveTo(cx + d * r, cy - r * 0.8);
          g.lineTo(cx + d * r, cy + r * 0.8);
          g.moveTo(cx - r * 0.9, cy + d * r);
          g.lineTo(cx + r * 0.9, cy + d * r);
        });
        g.stroke();
      },
      g4(g, cx, cy, r) {
        // a jar of gold bars
        shadow(g, cx, cy, r);
        [[-0.45, -0.75, -0.3], [0.05, -0.9, 0.1], [0.45, -0.7, 0.35]].forEach(([dx, dy, rot]) => {
          g.save();
          g.translate(cx + dx * r, cy + dy * r);
          g.rotate(rot);
          g.fillStyle = goldGrad(g, 0, r * 0.25);
          g.beginPath();
          g.moveTo(-r * 0.32, r * 0.18);
          g.lineTo(-r * 0.22, -r * 0.18);
          g.lineTo(r * 0.22, -r * 0.18);
          g.lineTo(r * 0.32, r * 0.18);
          g.fill();
          g.restore();
        });
        ell(g, cx, cy + r * 0.2, r * 0.95, r * 0.78, lin(g, 0, cy - r * 0.6, 0, cy + r, ['#c8303a', '#7a1420']));
        rr(g, cx - r * 0.7, cy - r * 0.62, r * 1.4, r * 0.24, r * 0.1, '#a8202a');
        circ(g, cx, cy + r * 0.25, r * 0.35, '#ffd04a');
        g.fillStyle = '#a8202a';
        g.font = `900 ${r * 0.42}px serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('福', cx, cy + r * 0.27);
        twinkle(g, cx + r * 0.75, cy - r * 0.9, r * 0.18);
      },
      r1(g, cx, cy, r) {
        // a honeycomb plastic sandal
        shadow(g, cx, cy, r);
        g.save();
        g.translate(cx, cy);
        g.rotate(0.3);
        ell(g, 0, 0, r * 0.55, r * 1.05, '#3a8ad8');
        g.fillStyle = 'rgba(10,30,70,.5)';
        for (let i = 0; i < 9; i++) circ(g, ((i % 3) - 1) * r * 0.25, (((i / 3) | 0) - 1) * r * 0.45, r * 0.08, 'rgba(10,30,70,.5)');
        rr(g, -r * 0.5, -r * 0.35, r * 1.0, r * 0.28, r * 0.1, '#5aa8f0');
        g.restore();
      },
      r2(g, cx, cy, r) {
        // a stone mortar with its pestle
        shadow(g, cx, cy, r);
        line(g, [[cx + r * 0.1, cy - r * 0.2], [cx + r * 0.7, cy - r * 1.0]], '#a8744a', r * 0.2);
        g.fillStyle = lin(g, 0, cy - r * 0.4, 0, cy + r, ['#a8a8b8', '#5a5a6a']);
        g.beginPath();
        g.moveTo(cx - r, cy - r * 0.35);
        g.lineTo(cx + r, cy - r * 0.35);
        g.quadraticCurveTo(cx + r * 0.9, cy + r * 0.8, cx, cy + r * 0.85);
        g.quadraticCurveTo(cx - r * 0.9, cy + r * 0.8, cx - r, cy - r * 0.35);
        g.fill();
        ell(g, cx, cy - r * 0.35, r, r * 0.22, '#c8c8d8');
        ell(g, cx, cy - r * 0.33, r * 0.8, r * 0.14, '#4a4a5a');
      },
      gem(g, cx, cy, r) {
        // a jade disc
        glowAt(g, cx, cy, r * 2.3, '#7affb0');
        circ(g, cx, cy, r * 1.15, rad(g, cx - r * 0.4, cy - r * 0.4, 1, r * 1.2, ['#d8ffe8', '#5ad88a', '#1f8a4a']));
        circ(g, cx, cy, r * 0.35, 'rgba(20,60,30,.6)');
        line(g, [[cx, cy - r * 1.15], [cx, cy - r * 1.6]], '#e8202a', r * 0.14);
        shine(g, cx - r * 0.5, cy - r * 0.4, r * 0.2, 0.8);
      },
      box(g, cx, cy, r) {
        // a box of Tết sweets
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r, ['#ff4a4a', '#a8101a']);
        g.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8 + Math.PI / 8;
          g.lineTo(cx + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 0.8);
        }
        g.fill();
        g.strokeStyle = '#ffd04a';
        g.lineWidth = r * 0.1;
        g.beginPath();
        g.ellipse(cx, cy, r * 0.75, r * 0.5, 0, 0, TAU);
        g.stroke();
        g.fillStyle = '#ffd04a';
        g.font = `900 ${r * 0.7}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('?', cx, cy + r * 0.05);
      },
      mole(g, cx, cy, r, step) {
        // a tabby cat
        const s = r / 15;
        legs(g, cx, cy + 1 * s, s, step, '#e8902a');
        ell(g, cx - 1 * s, cy + 2 * s, 11 * s, 7 * s, '#ffa84a');
        line(g, [[cx - 11 * s, cy], [cx - 16 * s, cy - 8 * s]], '#ffa84a', 3 * s);
        circ(g, cx + 8 * s, cy - 5 * s, 6.5 * s, '#ffa84a');
        [-1, 1].forEach(d => {
          g.fillStyle = '#ffa84a';
          g.beginPath();
          g.moveTo(cx + 8 * s + d * 2 * s, cy - 9 * s);
          g.lineTo(cx + 8 * s + d * 5.5 * s, cy - 14 * s);
          g.lineTo(cx + 8 * s + d * 6 * s, cy - 7 * s);
          g.fill();
        });
        line(g, [[cx - 4 * s, cy - 3 * s], [cx - 4 * s, cy + 3 * s]], '#d8782a', 1.5 * s);
        line(g, [[cx, cy - 4 * s], [cx, cy + 3 * s]], '#d8782a', 1.5 * s);
        eye(g, cx + 10 * s, cy - 6 * s, 0.7 * s);
      },
      mgem(g, cx, cy, r, step) {
        // lucky waving cat
        const s = r / 15;
        legs(g, cx, cy + 2 * s, s, step, '#e8e0d8');
        ell(g, cx, cy + 2 * s, 9 * s, 9 * s, '#fff8f0');
        circ(g, cx + 1 * s, cy - 8 * s, 7.5 * s, '#fff8f0');
        [-1, 1].forEach(d => {
          g.fillStyle = '#fff8f0';
          g.beginPath();
          g.moveTo(cx + 1 * s + d * 2 * s, cy - 13 * s);
          g.lineTo(cx + 1 * s + d * 6 * s, cy - 18 * s);
          g.lineTo(cx + 1 * s + d * 7 * s, cy - 10 * s);
          g.fill();
        });
        ell(g, cx + (step ? 11 : 10) * s, cy - (step ? 12 : 9) * s, 3 * s, 4 * s, '#fff8f0');
        rr(g, cx - 6 * s, cy - 2 * s, 12 * s, 2.4 * s, s, '#e8202a');
        coinDisc(g, cx, cy + 4 * s, 4.5 * s);
        eye(g, cx - 2 * s, cy - 9 * s, 0.6 * s);
        eye(g, cx + 4 * s, cy - 9 * s, 0.6 * s);
      },
      tnt(g, cx, cy, r) {
        // a string of firecrackers
        line(g, [[cx, cy - r * 1.3], [cx, cy + r * 0.9]], '#ffd04a', 1.5);
        for (let i = 0; i < 4; i++)
          [-1, 1].forEach(d => {
            g.save();
            g.translate(cx + d * r * 0.32, cy - r * 0.75 + i * r * 0.5);
            g.rotate(d * 0.6);
            rr(g, -r * 0.13, -r * 0.3, r * 0.26, r * 0.6, r * 0.06, lin(g, -r * 0.13, 0, r * 0.13, 0, ['#c8101a', '#ff5a4a', '#c8101a']));
            g.fillStyle = '#ffd04a';
            g.fillRect(-r * 0.13, -r * 0.05, r * 0.26, r * 0.08);
            g.restore();
          });
        circ(g, cx, cy - r * 1.35, r * 0.15, '#ffb040');
      },
    },
  };

  Object.values(MAPS).forEach(m => (m.paint = (g, lite) => frame(g, lite, m.bg, rnd(7))));
  window.HH_MAPS = MAPS;
  // the drawing kit, for the maps in maps2.js
  window.HH_MAPKIT = { rnd, lin, rad, circ, ell, rr, line, shadow, shine, star, twinkle, eye, heartPath, gift, shade, goldGrad, coinDisc, legs, frame, glowAt };
})();

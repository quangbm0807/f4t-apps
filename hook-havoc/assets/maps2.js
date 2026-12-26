// Hook Havoc maps, part 2: volcano, space, jungle, haunted night. Same rules, own look.
// Uses the drawing kit from maps.js (window.HH_MAPKIT) and adds to window.HH_MAPS.
(function () {
  const M = window.MINE;
  const KIT = window.HH_MAPKIT;
  if (!M || !KIT || !window.HH_MAPS) return;
  const { rnd, lin, rad, circ, ell, rr, line, shadow, shine, star, twinkle, eye, shade, goldGrad, coinDisc, legs, frame, glowAt } = KIT;
  const W = M.W;
  const H = M.H;
  const GR = M.GROUND;
  const TAU = Math.PI * 2;
  const MAPS = {};

  // a rounded lumpy blob (rocks, nuggets)
  function lump(g, cx, cy, r, seed, fill) {
    const R = rnd(seed);
    g.fillStyle = fill;
    g.beginPath();
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * TAU;
      const q = r * (0.82 + R() * 0.22);
      const x = cx + Math.cos(a) * q;
      const y = cy + Math.sin(a) * q * 0.86;
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.closePath();
    g.fill();
  }
  // a faceted gem
  function gem(g, cx, cy, r, cols) {
    g.fillStyle = cols[0];
    g.beginPath();
    g.moveTo(cx - r, cy - r * 0.25);
    g.lineTo(cx - r * 0.5, cy - r * 0.85);
    g.lineTo(cx + r * 0.5, cy - r * 0.85);
    g.lineTo(cx + r, cy - r * 0.25);
    g.lineTo(cx, cy + r);
    g.closePath();
    g.fill();
    g.fillStyle = cols[1];
    g.beginPath();
    g.moveTo(cx - r, cy - r * 0.25);
    g.lineTo(cx + r, cy - r * 0.25);
    g.lineTo(cx, cy + r);
    g.closePath();
    g.fill();
    g.fillStyle = cols[2];
    g.beginPath();
    g.moveTo(cx - r * 0.5, cy - r * 0.85);
    g.lineTo(cx, cy - r * 0.25);
    g.lineTo(cx + r * 0.5, cy - r * 0.85);
    g.closePath();
    g.fill();
  }
  // a "?" stamp for mystery boxes
  function qmark(g, cx, cy, r, col) {
    g.fillStyle = col;
    g.font = `900 ${Math.round(r * 1.1)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('?', cx, cy + r * 0.08);
  }
  // a wooden barrel body used by explosive things
  function barrel(g, cx, cy, r, body, band) {
    rr(g, cx - r * 0.75, cy - r, r * 1.5, r * 2, r * 0.35, lin(g, cx - r, 0, cx + r, 0, [shade(body, -0.25), body, shade(body, -0.35)]));
    g.fillStyle = band;
    g.fillRect(cx - r * 0.78, cy - r * 0.62, r * 1.56, r * 0.16);
    g.fillRect(cx - r * 0.78, cy + r * 0.46, r * 1.56, r * 0.16);
  }
  function fuse(g, x, y, r) {
    line(g, [[x, y], [x + r * 0.3, y - r * 0.35], [x + r * 0.15, y - r * 0.6]], '#6a4a2a', 2);
    circ(g, x + r * 0.15, y - r * 0.65, r * 0.18, '#ffd04a');
    circ(g, x + r * 0.15, y - r * 0.65, r * 0.09, '#fff');
  }

  // ============================================================ volcano
  MAPS.volcano = {
    icon: '🌋',
    bg: {
      sky: ['#2a0a1a', '#6a1a1a', '#c8501a'],
      sky2(g, R, lite) {
        // the volcano with its glowing crater and a smoke plume
        g.fillStyle = '#3a1410';
        g.beginPath();
        g.moveTo(560, GR);
        g.lineTo(700, 26);
        g.lineTo(760, 26);
        g.lineTo(920, GR);
        g.fill();
        g.fillStyle = lin(g, 0, 20, 0, 60, ['#ffd04a', '#ff5a1a', '#ff5a1a00']);
        g.beginPath();
        g.moveTo(700, 26);
        g.lineTo(760, 26);
        g.lineTo(748, 60);
        g.lineTo(712, 60);
        g.fill();
        if (!lite) {
          glowAt(g, 730, 26, 70, '#ff7a2a');
          for (let i = 0; i < 6; i++) circ(g, 720 + i * 18 + R() * 10, 18 - i * 3, 14 + i * 3, `rgba(60,30,40,${0.5 - i * 0.06})`);
          for (let i = 0; i < 30; i++) circ(g, R() * W, R() * 70, 0.8 + R() * 1.2, `rgba(255,${(140 + R() * 80) | 0},60,${0.4 + R() * 0.5})`);
        }
      },
      hills: ['#4a1a14', '#2e100c'],
      earth: ['#4a2420', '#36161a', '#260e14', '#14060a'],
      bands: [
        [230, 'rgba(255,120,40,.05)'],
        [430, 'rgba(0,0,0,.12)'],
      ],
      lip: '#5a2a1a',
      deco(g, R, lite) {
        // glowing lava veins only in the side walls (items live in x 40..W-40)
        if (lite) return;
        [[0, 1], [W, -1]].forEach(([x0, d]) => {
          for (let k = 0; k < 3; k++) {
            const y = 200 + k * 130 + R() * 40;
            g.globalAlpha = 0.45;
            line(g, [[x0, y], [x0 + d * 12, y + 14], [x0 + d * 8, y + 30], [x0 + d * 20, y + 44]], '#ff7a2a', 3);
            g.globalAlpha = 1;
          }
        });
        g.fillStyle = lin(g, 0, H - 30, 0, H, ['#ff5a1a00', '#ff5a1a55']);
        g.fillRect(0, H - 30, W, 30);
      },
      beam: ['#5a4a4a', '#2e2424'],
      beamTop(g) {
        g.fillStyle = '#ff7a2a';
        for (let X = 40; X < W - 40; X += 30) g.fillRect(X, 83, 10, 1.5);
      },
      bulbs: ['#ff7a2a', '#ffd04a'],
    },
    items: {
      g1(g, cx, cy, r) {
        // an ember-hot gold nugget
        shadow(g, cx, cy, r);
        glowAt(g, cx, cy, r * 1.8, '#ff9a3a');
        lump(g, cx, cy, r, 11, goldGrad(g, cy, r));
        shine(g, cx - r * 0.35, cy - r * 0.35, r * 0.3);
      },
      g2(g, cx, cy, r) {
        // a molten gold ingot
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r * 0.6, 0, cy + r * 0.6, ['#fff3b0', '#ffc030', '#c87010']);
        g.beginPath();
        g.moveTo(cx - r * 0.7, cy - r * 0.5);
        g.lineTo(cx + r * 0.7, cy - r * 0.5);
        g.lineTo(cx + r, cy + r * 0.5);
        g.lineTo(cx - r, cy + r * 0.5);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(255,255,255,.45)';
        g.fillRect(cx - r * 0.6, cy - r * 0.42, r * 1.2, r * 0.14);
        ell(g, cx + r * 0.4, cy + r * 0.62, r * 0.35, r * 0.14, '#ff7a1a');
        circ(g, cx + r * 0.75, cy + r * 0.8, r * 0.1, '#ff9a3a');
      },
      g3(g, cx, cy, r) {
        // a golden dragon egg
        shadow(g, cx, cy, r);
        glowAt(g, cx, cy, r * 1.4, '#ffb040');
        ell(g, cx, cy, r * 0.78, r, lin(g, 0, cy - r, 0, cy + r, ['#fff0a0', '#ffb020', '#c8501a']));
        g.fillStyle = 'rgba(200,80,20,.45)';
        for (let j = 0; j < 3; j++)
          for (let i = -1; i <= 1; i++) {
            g.beginPath();
            g.arc(cx + i * r * 0.4 + (j % 2) * r * 0.2, cy - r * 0.2 + j * r * 0.35, r * 0.18, 0, Math.PI);
            g.fill();
          }
        shine(g, cx - r * 0.3, cy - r * 0.5, r * 0.22);
      },
      g4(g, cx, cy, r) {
        // a dragon's hoard: a heap of coins with a crown
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r * 0.5, 0, cy + r * 0.8, ['#ffe680', '#e8a020', '#a86010']);
        g.beginPath();
        g.moveTo(cx - r, cy + r * 0.7);
        g.quadraticCurveTo(cx - r * 0.6, cy - r * 0.4, cx, cy - r * 0.45);
        g.quadraticCurveTo(cx + r * 0.6, cy - r * 0.4, cx + r, cy + r * 0.7);
        g.closePath();
        g.fill();
        const R = rnd(5);
        for (let i = 0; i < 9; i++) coinDisc(g, cx - r * 0.7 + R() * r * 1.4, cy - r * 0.05 + R() * r * 0.6, r * 0.16);
        // crown
        g.fillStyle = goldGrad(g, cy - r * 0.7, r * 0.3);
        g.beginPath();
        g.moveTo(cx - r * 0.35, cy - r * 0.4);
        g.lineTo(cx - r * 0.4, cy - r * 0.9);
        g.lineTo(cx - r * 0.18, cy - r * 0.68);
        g.lineTo(cx, cy - r * 0.98);
        g.lineTo(cx + r * 0.18, cy - r * 0.68);
        g.lineTo(cx + r * 0.4, cy - r * 0.9);
        g.lineTo(cx + r * 0.35, cy - r * 0.4);
        g.closePath();
        g.fill();
        circ(g, cx, cy - r * 0.55, r * 0.08, '#ff3a3a');
        twinkle(g, cx + r * 0.55, cy - r * 0.2, r * 0.14);
      },
      r1(g, cx, cy, r) {
        // a lump of black obsidian
        shadow(g, cx, cy, r);
        lump(g, cx, cy, r, 23, lin(g, 0, cy - r, 0, cy + r, ['#5a5068', '#2a2434', '#14101a']));
        line(g, [[cx - r * 0.5, cy - r * 0.2], [cx + r * 0.1, cy - r * 0.5]], 'rgba(200,190,230,.35)', 1.5);
      },
      r2(g, cx, cy, r) {
        // a basalt boulder with a glowing crack
        shadow(g, cx, cy, r);
        lump(g, cx, cy, r, 31, lin(g, 0, cy - r, 0, cy + r, ['#6a5a5a', '#463a3a', '#2a2222']));
        line(g, [[cx - r * 0.6, cy - r * 0.1], [cx - r * 0.2, cy + r * 0.05], [cx, cy - r * 0.25], [cx + r * 0.45, cy + r * 0.1]], '#ff7a2a', 2.2);
        line(g, [[cx - r * 0.6, cy - r * 0.1], [cx - r * 0.2, cy + r * 0.05], [cx, cy - r * 0.25], [cx + r * 0.45, cy + r * 0.1]], '#ffd04a', 0.8);
      },
      gem(g, cx, cy, r) {
        // a fire ruby
        glowAt(g, cx, cy, r * 2.2, '#ff3a3a');
        gem(g, cx, cy, r, ['#ff6a6a', '#c8101a', '#ffb0a0']);
        twinkle(g, cx + r * 0.6, cy - r * 0.7, r * 0.35);
      },
      box(g, cx, cy, r) {
        // a heat-proof iron chest
        shadow(g, cx, cy, r);
        rr(g, cx - r, cy - r * 0.55, r * 2, r * 1.35, r * 0.15, lin(g, 0, cy - r, 0, cy + r, ['#8a8090', '#4a4250']));
        rr(g, cx - r * 1.05, cy - r * 0.85, r * 2.1, r * 0.45, r * 0.15, '#9a90a0');
        g.fillStyle = '#ff7a2a';
        g.fillRect(cx - r, cy - r * 0.42, r * 2, r * 0.08);
        qmark(g, cx, cy + r * 0.15, r * 0.8, '#ffd04a');
      },
      mole(g, cx, cy, r, step) {
        // a lava slime
        const s = r / 15;
        const sq = step ? 1.08 : 0.94;
        ell(g, cx, cy + 4 * s, 13 * s * sq, 10 * s / sq, lin(g, 0, cy - 8 * s, 0, cy + 14 * s, ['#ffd04a', '#ff7a1a', '#c8301a']));
        ell(g, cx - 4 * s, cy - 1 * s, 3 * s, 2 * s, 'rgba(255,255,255,.55)');
        eye(g, cx + 3 * s, cy + 2 * s, 0.8 * s);
        eye(g, cx + 9 * s, cy + 2 * s, 0.8 * s);
        circ(g, cx - 10 * s, cy - 6 * s, 1.6 * s, '#ff9a3a');
      },
      mgem(g, cx, cy, r, step) {
        // a golden salamander
        const s = r / 15;
        legs(g, cx, cy - 2 * s, s, step, '#c87010');
        line(g, [[cx - 9 * s, cy + 2 * s], [cx - 15 * s, cy - (step ? 2 : 4) * s], [cx - 18 * s, cy + 1 * s]], '#ffb020', 3 * s);
        ell(g, cx, cy + 2 * s, 10 * s, 5 * s, goldGrad(g, cy + 2 * s, 6 * s));
        ell(g, cx + 10 * s, cy, 5 * s, 4 * s, goldGrad(g, cy, 5 * s));
        [-4, 0, 4].forEach(d => circ(g, cx + d * s, cy + 1 * s, 1.2 * s, '#ff3a3a'));
        eye(g, cx + 12 * s, cy - 1 * s, 0.6 * s);
        twinkle(g, cx - 2 * s, cy - 6 * s, 2.5 * s);
      },
      tnt(g, cx, cy, r) {
        // a magma bomb
        circ(g, cx, cy + r * 0.1, r * 0.85, rad(g, cx - r * 0.3, cy - r * 0.2, 1, r, ['#5a4a4a', '#1a1414']));
        line(g, [[cx - r * 0.5, cy], [cx - r * 0.1, cy + r * 0.3], [cx + r * 0.3, cy - r * 0.1], [cx + r * 0.6, cy + r * 0.2]], '#ff7a2a', 2);
        fuse(g, cx + r * 0.3, cy - r * 0.65, r);
      },
    },
  };

  // ============================================================ space
  MAPS.space = {
    icon: '🚀',
    bg: {
      sky: ['#05041a', '#120a3a', '#2a1a5a'],
      sky2(g, R, lite) {
        for (let i = 0; i < 70; i++) {
          g.globalAlpha = 0.3 + R() * 0.7;
          circ(g, R() * W, R() * GR, 0.4 + R() * 1.3, '#fff');
        }
        g.globalAlpha = 1;
        // a ringed planet
        circ(g, 860, 40, 22, lin(g, 0, 18, 0, 62, ['#ffd8a0', '#e8905a', '#a8503a']));
        g.strokeStyle = 'rgba(255,230,190,.8)';
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(860, 42, 40, 9, -0.25, 0, TAU);
        g.stroke();
        if (!lite) glowAt(g, 180, 30, 90, '#8a5aff');
      },
      hills: ['#4a3a7a', '#362a62'],
      earth: ['#3e3a5e', '#322e50', '#24213c', '#141226'],
      bands: [
        [240, 'rgba(255,255,255,.035)'],
        [440, 'rgba(0,0,0,.1)'],
      ],
      lip: '#8a84a8',
      deco(g, R, lite) {
        // flat craters in the side walls, a far nebula glow
        if (lite) return;
        [[10, 250], [W - 12, 380], [14, 500]].forEach(([x, y]) => {
          ell(g, x, y, 22, 9, 'rgba(20,16,40,.3)');
          ell(g, x, y - 2, 20, 6, 'rgba(255,255,255,.06)');
        });
        for (let i = 0; i < 40; i++) {
          g.globalAlpha = 0.15 + R() * 0.2;
          circ(g, R() * W, GR + 20 + R() * (H - GR - 30), 0.8 + R(), '#d8d0ff');
        }
        g.globalAlpha = 1;
      },
      beam: ['#c8d0e8', '#6a7090'],
      beamTop(g) {
        g.fillStyle = '#5af0ff';
        for (let X = 50; X < W - 50; X += 60) g.fillRect(X, 84, 20, 2);
      },
      bulbs: ['#5af0ff', '#ff5ad8', '#ffffff'],
    },
    items: {
      g1(g, cx, cy, r) {
        // a star coin
        shadow(g, cx, cy, r);
        coinDisc(g, cx, cy, r);
        star(g, cx - r * 0.06, cy - r * 0.06, r * 0.55, '#fff6c8');
      },
      g2(g, cx, cy, r) {
        // a golden meteorite
        shadow(g, cx, cy, r);
        // a fading fiery tail
        g.fillStyle = lin(g, cx - r * 1.8, cy - r * 1.2, cx, cy, ['rgba(255,140,60,0)', 'rgba(255,200,90,.75)']);
        g.beginPath();
        g.moveTo(cx - r * 1.8, cy - r * 1.3);
        g.lineTo(cx + r * 0.35, cy - r * 0.55);
        g.lineTo(cx - r * 0.45, cy + r * 0.35);
        g.closePath();
        g.fill();
        lump(g, cx, cy, r, 41, goldGrad(g, cy, r));
        [[-0.3, 0.1, 0.22], [0.35, -0.2, 0.16], [0.15, 0.4, 0.13]].forEach(([dx, dy, q]) => circ(g, cx + dx * r, cy + dy * r, q * r, 'rgba(160,100,10,.45)'));
        shine(g, cx - r * 0.35, cy - r * 0.4, r * 0.25);
      },
      g3(g, cx, cy, r) {
        // a golden planet with a ring
        shadow(g, cx, cy, r);
        g.strokeStyle = '#c87a1a';
        g.lineWidth = r * 0.14;
        g.beginPath();
        g.ellipse(cx, cy, r * 1.2, r * 0.32, -0.3, Math.PI, TAU);
        g.stroke();
        circ(g, cx, cy, r * 0.75, goldGrad(g, cy, r * 0.75));
        line(g, [[cx - r * 0.7, cy - r * 0.15], [cx + r * 0.7, cy - r * 0.3]], 'rgba(200,120,20,.4)', r * 0.1);
        g.strokeStyle = '#ffd04a';
        g.beginPath();
        g.ellipse(cx, cy, r * 1.2, r * 0.32, -0.3, 0, Math.PI);
        g.stroke();
        shine(g, cx - r * 0.3, cy - r * 0.35, r * 0.2);
      },
      g4(g, cx, cy, r) {
        // a golden rocket
        shadow(g, cx, cy, r);
        g.save();
        g.translate(cx, cy);
        g.rotate(-0.5);
        g.fillStyle = '#c8301a';
        [-1, 1].forEach(d => {
          g.beginPath();
          g.moveTo(d * r * 0.3, r * 0.3);
          g.lineTo(d * r * 0.65, r * 0.85);
          g.lineTo(d * r * 0.3, r * 0.75);
          g.fill();
        });
        g.fillStyle = lin(g, -r * 0.35, 0, r * 0.35, 0, ['#c88a12', '#fff3b0', '#d8a020']);
        g.beginPath();
        g.moveTo(0, -r);
        g.bezierCurveTo(r * 0.45, -r * 0.6, r * 0.4, r * 0.4, r * 0.3, r * 0.75);
        g.lineTo(-r * 0.3, r * 0.75);
        g.bezierCurveTo(-r * 0.4, r * 0.4, -r * 0.45, -r * 0.6, 0, -r);
        g.fill();
        circ(g, 0, -r * 0.2, r * 0.17, '#5ad8ff');
        circ(g, 0, -r * 0.2, r * 0.1, '#bff4ff');
        g.fillStyle = lin(g, 0, r * 0.75, 0, r * 1.2, ['#ffd04a', '#ff5a1a00']);
        g.beginPath();
        g.moveTo(-r * 0.22, r * 0.75);
        g.lineTo(0, r * 1.25);
        g.lineTo(r * 0.22, r * 0.75);
        g.fill();
        g.restore();
        twinkle(g, cx + r * 0.6, cy - r * 0.6, r * 0.14);
      },
      r1(g, cx, cy, r) {
        // a moon rock
        shadow(g, cx, cy, r);
        lump(g, cx, cy, r, 53, lin(g, 0, cy - r, 0, cy + r, ['#c8c4d8', '#8a86a0', '#5a5670']));
        circ(g, cx - r * 0.2, cy, r * 0.2, 'rgba(60,56,80,.35)');
        circ(g, cx + r * 0.35, cy - r * 0.3, r * 0.12, 'rgba(60,56,80,.35)');
      },
      r2(g, cx, cy, r) {
        // an asteroid
        shadow(g, cx, cy, r);
        lump(g, cx, cy, r, 61, lin(g, 0, cy - r, 0, cy + r, ['#9a90a8', '#6a6278', '#3a3448']));
        [[-0.35, -0.2, 0.22], [0.3, 0.2, 0.28], [0.1, -0.45, 0.12]].forEach(([dx, dy, q]) => {
          circ(g, cx + dx * r, cy + dy * r, q * r, 'rgba(30,26,44,.4)');
          circ(g, cx + dx * r - q * r * 0.2, cy + dy * r - q * r * 0.2, q * r * 0.7, 'rgba(160,150,180,.25)');
        });
      },
      gem(g, cx, cy, r) {
        // a star crystal
        glowAt(g, cx, cy, r * 2.2, '#a87aff');
        gem(g, cx, cy, r, ['#d8b0ff', '#8a4aff', '#f4e8ff']);
        twinkle(g, cx + r * 0.7, cy - r * 0.6, r * 0.4);
      },
      box(g, cx, cy, r) {
        // a cargo pod
        shadow(g, cx, cy, r);
        rr(g, cx - r, cy - r * 0.8, r * 2, r * 1.6, r * 0.4, lin(g, 0, cy - r, 0, cy + r, ['#e8ecf8', '#a8b0c8']));
        rr(g, cx - r * 1.05, cy - r * 0.15, r * 2.1, r * 0.3, r * 0.1, '#ff5ad8');
        circ(g, cx, cy, r * 0.42, '#3a3a5a');
        qmark(g, cx, cy, r * 0.55, '#5af0ff');
      },
      mole(g, cx, cy, r, step) {
        // a little green alien
        const s = r / 15;
        legs(g, cx, cy, s, step, '#3a9a4a');
        ell(g, cx, cy + 3 * s, 7 * s, 7 * s, '#6fe08f');
        ell(g, cx + 1 * s, cy - 7 * s, 8 * s, 6.5 * s, '#7ff0a0');
        line(g, [[cx - 2 * s, cy - 12 * s], [cx - 4 * s, cy - 17 * s]], '#6fe08f', 1.5 * s);
        line(g, [[cx + 5 * s, cy - 12 * s], [cx + 7 * s, cy - 17 * s]], '#6fe08f', 1.5 * s);
        circ(g, cx - 4 * s, cy - 17 * s, 1.6 * s, '#ff5ad8');
        circ(g, cx + 7 * s, cy - 17 * s, 1.6 * s, '#ff5ad8');
        ell(g, cx + 4 * s, cy - 7 * s, 3 * s, 3.5 * s, '#1a1a2a');
        circ(g, cx + 5 * s, cy - 8.5 * s, 1 * s, '#fff');
      },
      mgem(g, cx, cy, r, step) {
        // a golden flying saucer
        const s = r / 15;
        const bob = step ? -1 : 1;
        g.fillStyle = 'rgba(160,240,255,.25)';
        g.beginPath();
        g.moveTo(cx - 5 * s, cy + 4 * s + bob);
        g.lineTo(cx - 10 * s, cy + 15 * s);
        g.lineTo(cx + 10 * s, cy + 15 * s);
        g.lineTo(cx + 5 * s, cy + 4 * s + bob);
        g.fill();
        ell(g, cx, cy - 4 * s + bob, 6 * s, 5 * s, 'rgba(160,240,255,.9)');
        ell(g, cx, cy + 1 * s + bob, 15 * s, 5 * s, goldGrad(g, cy + bob, 6 * s));
        [-9, -3, 3, 9].forEach((d, i) => circ(g, cx + d * s, cy + 2 * s + bob, 1.3 * s, i % 2 === (step ? 1 : 0) ? '#ff5ad8' : '#5af0ff'));
      },
      tnt(g, cx, cy, r) {
        // a fuel canister
        rr(g, cx - r * 0.6, cy - r * 0.85, r * 1.2, r * 1.8, r * 0.25, lin(g, cx - r, 0, cx + r, 0, ['#c8301a', '#ff6a4a', '#a8201a']));
        g.fillStyle = '#ffd04a';
        g.fillRect(cx - r * 0.6, cy - r * 0.15, r * 1.2, r * 0.3);
        g.fillStyle = '#1a1a1a';
        g.font = `900 ${Math.round(r * 0.32)}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('⚠', cx, cy + r * 0.01);
        rr(g, cx - r * 0.2, cy - r * 1.1, r * 0.4, r * 0.3, r * 0.08, '#8a8a9a');
      },
    },
  };

  // ============================================================ jungle temple
  MAPS.jungle = {
    icon: '🌴',
    bg: {
      sky: ['#ffcf8a', '#a8e08a', '#4aa86a'],
      sky2(g, R) {
        circ(g, 150, 34, 18, '#fff2b0');
        glowAt(g, 150, 34, 60, '#fff2b0');
        // palm silhouettes
        [[60, 1], [940, -1]].forEach(([x, d]) => {
          line(g, [[x, GR], [x + d * 8, 50], [x + d * 4, 20]], '#2a5a3a', 6);
          for (let i = 0; i < 5; i++) {
            const a = -Math.PI / 2 + (i - 2) * 0.6;
            line(g, [[x + d * 4, 20], [x + d * 4 + Math.cos(a) * 38, 20 + Math.sin(a) * 18 + 22]], '#2a6a3a', 4);
          }
        });
        // a step pyramid far away
        g.fillStyle = 'rgba(60,90,60,.55)';
        for (let i = 0; i < 4; i++) g.fillRect(560 + i * 14, 40 + i * 14, 140 - i * 28, 14);
      },
      hills: ['#3a8a4a', '#2a6a3a'],
      earth: ['#6a5034', '#4e3a24', '#382818', '#22180c'],
      bands: [
        [220, 'rgba(120,200,90,.05)'],
        [430, 'rgba(0,0,0,.1)'],
      ],
      lip: '#3a8a3a',
      lip2(g) {
        // hanging vines along the lip
        for (let X = 20; X < W; X += 70) line(g, [[X, GR], [X + 4, GR + 10], [X - 2, GR + 18]], '#2a7a3a', 2.5);
      },
      deco(g, R, lite) {
        // roots in the side walls
        if (lite) return;
        [[0, 1], [W, -1]].forEach(([x0, d]) => {
          for (let k = 0; k < 3; k++) {
            const y = 180 + k * 140;
            g.globalAlpha = 0.35;
            line(g, [[x0, y], [x0 + d * 18, y + 20], [x0 + d * 10, y + 46], [x0 + d * 24, y + 70]], '#2a1a0a', 4);
            g.globalAlpha = 1;
          }
        });
      },
      beam: ['#a8743a', '#5a3a1a'],
      beamTop(g) {
        g.strokeStyle = '#3a8a3a';
        g.lineWidth = 2;
        g.beginPath();
        for (let X = 30; X <= W - 30; X += 40) g.quadraticCurveTo(X - 20, 90, X, 82);
        g.stroke();
      },
      bulbs: ['#fff2b0', '#ffb040'],
    },
    items: {
      g1(g, cx, cy, r) {
        // a golden banana
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r, ['#fff3b0', '#ffd04a', '#c98a12']);
        g.beginPath();
        g.moveTo(cx - r * 1.1, cy - r * 0.7);
        g.quadraticCurveTo(cx - r * 0.5, cy + r * 1.3, cx + r * 1.1, cy - r * 0.5);
        g.quadraticCurveTo(cx + r * 0.2, cy - r * 0.05, cx - r * 0.75, cy - r * 0.75);
        g.closePath();
        g.fill();
        line(g, [[cx - r * 0.7, cy - r * 0.2], [cx - r * 0.1, cy + r * 0.35], [cx + r * 0.7, cy - r * 0.2]], 'rgba(180,110,10,.45)', r * 0.12);
        rr(g, cx - r * 1.2, cy - r * 0.95, r * 0.35, r * 0.32, r * 0.08, '#6a4a1a');
        shine(g, cx - r * 0.1, cy + r * 0.2, r * 0.22, 0.5);
      },
      g2(g, cx, cy, r) {
        // a golden idol mask
        shadow(g, cx, cy, r);
        g.fillStyle = goldGrad(g, cy, r);
        g.beginPath();
        g.moveTo(cx - r * 0.8, cy - r * 0.8);
        g.lineTo(cx + r * 0.8, cy - r * 0.8);
        g.lineTo(cx + r * 0.7, cy + r * 0.3);
        g.lineTo(cx, cy + r);
        g.lineTo(cx - r * 0.7, cy + r * 0.3);
        g.closePath();
        g.fill();
        rr(g, cx - r * 0.55, cy - r * 0.35, r * 0.4, r * 0.18, r * 0.06, '#6a3a0a');
        rr(g, cx + r * 0.15, cy - r * 0.35, r * 0.4, r * 0.18, r * 0.06, '#6a3a0a');
        rr(g, cx - r * 0.3, cy + r * 0.3, r * 0.6, r * 0.14, r * 0.06, '#6a3a0a');
        circ(g, cx, cy - r * 0.62, r * 0.1, '#3ad88a');
      },
      g3(g, cx, cy, r) {
        // a golden jaguar statue
        shadow(g, cx, cy, r);
        const gg = goldGrad(g, cy, r);
        rr(g, cx - r * 0.7, cy + r * 0.5, r * 1.4, r * 0.35, r * 0.08, '#8a6a3a');
        ell(g, cx - r * 0.1, cy + r * 0.15, r * 0.6, r * 0.42, gg);
        circ(g, cx + r * 0.4, cy - r * 0.35, r * 0.38, gg);
        [-1, 1].forEach(d => circ(g, cx + r * 0.4 + d * r * 0.25, cy - r * 0.68, r * 0.12, gg));
        line(g, [[cx - r * 0.65, cy + r * 0.2], [cx - r * 0.95, cy - r * 0.25]], '#e8b030', r * 0.14);
        [[0.3, -0.38], [0.55, -0.38]].forEach(([dx, dy]) => circ(g, cx + dx * r, cy + dy * r, r * 0.06, '#1a8a4a'));
        [[-0.3, 0.1], [0, 0.25], [-0.15, 0.35]].forEach(([dx, dy]) => circ(g, cx + dx * r, cy + dy * r, r * 0.06, 'rgba(120,70,10,.5)'));
        shine(g, cx + r * 0.25, cy - r * 0.5, r * 0.12);
      },
      g4(g, cx, cy, r) {
        // a giant golden stone head
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.85, cy - r * 0.9, r * 1.7, r * 1.75, r * 0.35, lin(g, 0, cy - r, 0, cy + r, ['#fff0a0', '#e8b030', '#a8700e']));
        rr(g, cx - r * 0.9, cy - r * 0.95, r * 1.8, r * 0.35, r * 0.15, '#c88a12');
        [-1, 1].forEach(d => {
          ell(g, cx + d * r * 0.35, cy - r * 0.25, r * 0.2, r * 0.1, '#6a3a0a');
          rr(g, cx + d * r * 0.95 - r * 0.12, cy - r * 0.3, r * 0.24, r * 0.5, r * 0.1, '#c88a12');
        });
        rr(g, cx - r * 0.12, cy - r * 0.15, r * 0.24, r * 0.4, r * 0.1, '#c88a12');
        rr(g, cx - r * 0.38, cy + r * 0.42, r * 0.76, r * 0.16, r * 0.08, '#6a3a0a');
        g.globalAlpha = 0.6;
        line(g, [[cx + r * 0.5, cy - r * 0.9], [cx + r * 0.7, cy - r * 0.4], [cx + r * 0.6, cy]], '#3a8a3a', r * 0.08);
        g.globalAlpha = 1;
        shine(g, cx - r * 0.45, cy - r * 0.6, r * 0.18);
      },
      r1(g, cx, cy, r) {
        // a coconut
        shadow(g, cx, cy, r);
        circ(g, cx, cy, r * 0.85, rad(g, cx - r * 0.3, cy - r * 0.3, 1, r, ['#a8784a', '#6a4422', '#3a2410']));
        [[-0.2, -0.15], [0.12, -0.2], [-0.04, 0.08]].forEach(([dx, dy]) => circ(g, cx + dx * r, cy + dy * r, r * 0.09, '#2a1808'));
      },
      r2(g, cx, cy, r) {
        // a mossy boulder
        shadow(g, cx, cy, r);
        lump(g, cx, cy, r, 71, lin(g, 0, cy - r, 0, cy + r, ['#9a9a8a', '#6a6a5a', '#44443a']));
        g.fillStyle = 'rgba(80,170,70,.75)';
        g.beginPath();
        g.ellipse(cx - r * 0.1, cy - r * 0.6, r * 0.7, r * 0.25, -0.1, 0, TAU);
        g.fill();
        circ(g, cx - r * 0.55, cy - r * 0.45, r * 0.18, 'rgba(80,170,70,.75)');
      },
      gem(g, cx, cy, r) {
        // an emerald
        glowAt(g, cx, cy, r * 2.2, '#3ae08a');
        gem(g, cx, cy, r, ['#6af0a8', '#14a85a', '#c8ffe0']);
        twinkle(g, cx + r * 0.6, cy - r * 0.7, r * 0.35);
      },
      box(g, cx, cy, r) {
        // a woven basket
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r * 0.5, 0, cy + r, ['#e8c07a', '#a8783a']);
        g.beginPath();
        g.moveTo(cx - r, cy - r * 0.4);
        g.lineTo(cx + r, cy - r * 0.4);
        g.lineTo(cx + r * 0.75, cy + r * 0.85);
        g.lineTo(cx - r * 0.75, cy + r * 0.85);
        g.closePath();
        g.fill();
        for (let i = 0; i < 3; i++) line(g, [[cx - r * 0.9 + i * r * 0.05, cy - r * 0.05 + i * r * 0.35], [cx + r * 0.9 - i * r * 0.05, cy - r * 0.05 + i * r * 0.35]], 'rgba(110,70,20,.5)', 1.3);
        g.strokeStyle = '#8a5a2a';
        g.lineWidth = r * 0.12;
        g.beginPath();
        g.arc(cx, cy - r * 0.4, r * 0.6, Math.PI, TAU);
        g.stroke();
        qmark(g, cx, cy + r * 0.25, r * 0.6, '#fff6c8');
      },
      mole(g, cx, cy, r, step) {
        // a hopping frog
        const s = r / 15;
        const up = step ? -3 * s : 0;
        ell(g, cx - 6 * s, cy + 8 * s, 5 * s, 3 * s, '#2a8a3a');
        ell(g, cx, cy + 2 * s + up, 11 * s, 8 * s, '#4ac85a');
        ell(g, cx + 2 * s, cy + 5 * s + up, 7 * s, 4 * s, '#b8f0a0');
        [-1, 1].forEach(d => {
          circ(g, cx + 3 * s + d * 5 * s, cy - 6 * s + up, 3.5 * s, '#4ac85a');
          eye(g, cx + 3.5 * s + d * 5 * s, cy - 6 * s + up, 0.7 * s);
        });
      },
      mgem(g, cx, cy, r, step) {
        // a golden toucan
        const s = r / 15;
        const fl = step ? -4 : 2;
        ell(g, cx - 2 * s, cy + 2 * s, 9 * s, 7 * s, goldGrad(g, cy + 2 * s, 8 * s));
        ell(g, cx - 4 * s, cy + fl * s, 7 * s, 3.5 * s, '#e8a020', -0.4);
        circ(g, cx + 5 * s, cy - 5 * s, 5 * s, goldGrad(g, cy - 5 * s, 5 * s));
        g.fillStyle = lin(g, cx + 8 * s, 0, cx + 20 * s, 0, ['#ff7a2a', '#ffd04a', '#3a3a3a']);
        g.beginPath();
        g.moveTo(cx + 8 * s, cy - 8 * s);
        g.quadraticCurveTo(cx + 20 * s, cy - 8 * s, cx + 19 * s, cy - 3 * s);
        g.lineTo(cx + 8 * s, cy - 3 * s);
        g.fill();
        eye(g, cx + 6 * s, cy - 6 * s, 0.6 * s);
        twinkle(g, cx - 8 * s, cy - 6 * s, 2.5 * s);
      },
      tnt(g, cx, cy, r) {
        // a powder keg tied with vines
        barrel(g, cx, cy, r, '#a8603a', '#3a8a3a');
        g.fillStyle = '#2a1a0a';
        g.font = `900 ${Math.round(r * 0.6)}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('✹', cx, cy);
        fuse(g, cx, cy - r, r);
      },
    },
  };

  // ============================================================ haunted night
  MAPS.spooky = {
    icon: '🎃',
    bg: {
      sky: ['#14082a', '#2a1448', '#4a2a5a'],
      sky2(g, R, lite) {
        circ(g, 820, 36, 24, '#f4f0c8');
        circ(g, 830, 30, 21, '#2a1448');
        if (!lite) glowAt(g, 820, 36, 80, '#e8e0a0');
        // bats
        g.fillStyle = '#0a0414';
        [[220, 30], [270, 46], [480, 24]].forEach(([x, y]) => {
          g.beginPath();
          g.moveTo(x, y);
          g.quadraticCurveTo(x - 8, y - 8, x - 16, y - 2);
          g.quadraticCurveTo(x - 10, y, x - 8, y + 4);
          g.quadraticCurveTo(x - 3, y, x, y + 4);
          g.quadraticCurveTo(x + 3, y, x + 8, y + 4);
          g.quadraticCurveTo(x + 10, y, x + 16, y - 2);
          g.quadraticCurveTo(x + 8, y - 8, x, y);
          g.fill();
        });
        // a crooked house on the hill
        g.fillStyle = '#0e0620';
        g.fillRect(600, 46, 50, 40);
        g.beginPath();
        g.moveTo(594, 48);
        g.lineTo(626, 22);
        g.lineTo(656, 48);
        g.fill();
        g.fillStyle = '#ffd04a';
        g.fillRect(612, 58, 8, 8);
        g.fillRect(632, 58, 8, 8);
      },
      hills: ['#24123a', '#1a0c2c'],
      earth: ['#3a2a3a', '#2a1c2c', '#1c1220', '#0e0812'],
      bands: [
        [230, 'rgba(140,255,140,.03)'],
        [440, 'rgba(0,0,0,.12)'],
      ],
      lip: '#3a5a2a',
      deco(g, R, lite) {
        // green mist at the bottom and drifting wisps: nothing that looks like a thing to grab
        if (lite) return;
        const R2 = rnd(3);
        for (let i = 0; i < 26; i++) {
          g.globalAlpha = 0.12 + R2() * 0.12;
          circ(g, R2() * W, GR + 30 + R2() * (H - GR - 40), 1 + R2() * 1.5, '#b8ff9a');
        }
        g.globalAlpha = 1;
        g.fillStyle = lin(g, 0, H - 50, 0, H, ['#8aff8a00', '#8aff8a22']);
        g.fillRect(0, H - 50, W, 50);
      },
      beam: ['#6a5a6a', '#34283a'],
      beamTop(g) {
        g.strokeStyle = 'rgba(255,255,255,.4)';
        g.lineWidth = 1;
        [[60, 84], [480, 84], [900, 84]].forEach(([x, y]) => {
          g.beginPath();
          for (let i = 0; i < 4; i++) {
            g.moveTo(x, y);
            g.lineTo(x + Math.cos(i * 0.8) * 12, y - 2 + Math.sin(i * 0.8) * 6);
          }
          g.stroke();
        });
      },
      bulbs: ['#ff9a2a', '#8aff5a', '#c88aff'],
    },
    items: {
      g1(g, cx, cy, r) {
        // a candy corn
        shadow(g, cx, cy, r);
        g.save();
        g.beginPath();
        g.moveTo(cx, cy - r);
        g.quadraticCurveTo(cx + r * 0.9, cy + r * 0.5, cx + r * 0.7, cy + r * 0.85);
        g.quadraticCurveTo(cx, cy + r * 1.05, cx - r * 0.7, cy + r * 0.85);
        g.quadraticCurveTo(cx - r * 0.9, cy + r * 0.5, cx, cy - r);
        g.clip();
        g.fillStyle = '#fff6e0';
        g.fillRect(cx - r, cy - r, r * 2, r * 0.75);
        g.fillStyle = '#ff9a2a';
        g.fillRect(cx - r, cy - r * 0.25, r * 2, r * 0.6);
        g.fillStyle = '#ffd04a';
        g.fillRect(cx - r, cy + r * 0.35, r * 2, r);
        g.restore();
        shine(g, cx - r * 0.2, cy - r * 0.2, r * 0.15);
      },
      g2(g, cx, cy, r) {
        // a jack-o'-lantern
        shadow(g, cx, cy, r);
        glowAt(g, cx, cy, r * 1.4, '#ffb040');
        [-0.5, 0.5, 0].forEach(d => ell(g, cx + d * r, cy + r * 0.05, r * 0.55, r * 0.78, lin(g, 0, cy - r, 0, cy + r, ['#ffb04a', '#ff7a1a', '#c8501a'])));
        rr(g, cx - r * 0.08, cy - r * 1.0, r * 0.16, r * 0.3, r * 0.05, '#3a6a2a');
        g.fillStyle = '#ffe680';
        [-1, 1].forEach(d => {
          g.beginPath();
          g.moveTo(cx + d * r * 0.45, cy - r * 0.15);
          g.lineTo(cx + d * r * 0.2, cy - r * 0.15);
          g.lineTo(cx + d * r * 0.33, cy - r * 0.4);
          g.fill();
        });
        g.beginPath();
        g.moveTo(cx - r * 0.5, cy + r * 0.2);
        for (let i = 0; i <= 6; i++) g.lineTo(cx - r * 0.5 + i * r * 0.166, cy + r * (i % 2 ? 0.3 : 0.45));
        g.lineTo(cx + r * 0.5, cy + r * 0.2);
        g.quadraticCurveTo(cx, cy + r * 0.75, cx - r * 0.5, cy + r * 0.2);
        g.fill();
      },
      g3(g, cx, cy, r) {
        // a witch's cauldron full of gold
        shadow(g, cx, cy, r);
        ell(g, cx, cy - r * 0.3, r * 0.85, r * 0.25, '#ffd04a');
        const R = rnd(9);
        for (let i = 0; i < 5; i++) coinDisc(g, cx - r * 0.55 + R() * r * 1.1, cy - r * 0.4 + R() * r * 0.15, r * 0.16);
        g.fillStyle = lin(g, 0, cy - r * 0.3, 0, cy + r, ['#4a4458', '#1a1622']);
        g.beginPath();
        g.moveTo(cx - r * 0.95, cy - r * 0.25);
        g.quadraticCurveTo(cx - r * 1.05, cy + r * 0.9, cx, cy + r * 0.9);
        g.quadraticCurveTo(cx + r * 1.05, cy + r * 0.9, cx + r * 0.95, cy - r * 0.25);
        g.closePath();
        g.fill();
        rr(g, cx - r, cy - r * 0.35, r * 2, r * 0.18, r * 0.08, '#5a5468');
        twinkle(g, cx + r * 0.45, cy - r * 0.65, r * 0.18);
      },
      g4(g, cx, cy, r) {
        // a giant golden pumpkin
        shadow(g, cx, cy, r);
        glowAt(g, cx, cy, r * 1.3, '#ffd04a');
        [-0.55, 0.55, -0.25, 0.25, 0].forEach(d => ell(g, cx + d * r, cy + r * 0.1, r * 0.48, r * 0.8, lin(g, 0, cy - r, 0, cy + r, ['#fff3b0', '#ffc030', '#b87a10'])));
        rr(g, cx - r * 0.1, cy - r * 0.95, r * 0.2, r * 0.3, r * 0.06, '#4a7a2a');
        line(g, [[cx + r * 0.05, cy - r * 0.85], [cx + r * 0.35, cy - r * 1.0], [cx + r * 0.45, cy - r * 0.8]], '#4a7a2a', r * 0.06);
        shine(g, cx - r * 0.35, cy - r * 0.35, r * 0.2);
        twinkle(g, cx + r * 0.65, cy - r * 0.4, r * 0.13);
      },
      r1(g, cx, cy, r) {
        // an old skull
        shadow(g, cx, cy, r);
        circ(g, cx, cy - r * 0.1, r * 0.7, lin(g, 0, cy - r, 0, cy + r, ['#f4eee0', '#c8c0b0']));
        rr(g, cx - r * 0.4, cy + r * 0.3, r * 0.8, r * 0.4, r * 0.12, '#d8d0c0');
        [-1, 1].forEach(d => ell(g, cx + d * r * 0.28, cy - r * 0.1, r * 0.18, r * 0.22, '#2a2030'));
        for (let i = -1; i <= 1; i++) line(g, [[cx + i * r * 0.16, cy + r * 0.38], [cx + i * r * 0.16, cy + r * 0.62]], '#8a8070', 1.2);
      },
      r2(g, cx, cy, r) {
        // a cracked gravestone
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r, ['#9a90a8', '#6a6278', '#44404e']);
        g.beginPath();
        g.moveTo(cx - r * 0.7, cy + r * 0.85);
        g.lineTo(cx - r * 0.7, cy - r * 0.3);
        g.arc(cx, cy - r * 0.3, r * 0.7, Math.PI, TAU);
        g.lineTo(cx + r * 0.7, cy + r * 0.85);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(30,24,40,.55)';
        g.font = `900 ${Math.round(r * 0.36)}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('RIP', cx, cy - r * 0.15);
        line(g, [[cx + r * 0.2, cy - r * 0.9], [cx + r * 0.05, cy - r * 0.5], [cx + r * 0.25, cy - r * 0.3]], 'rgba(30,24,40,.5)', 1.5);
        ell(g, cx, cy + r * 0.85, r * 0.85, r * 0.12, '#3a5a2a');
      },
      gem(g, cx, cy, r) {
        // a glowing soul crystal
        glowAt(g, cx, cy, r * 2.2, '#8aff5a');
        gem(g, cx, cy, r, ['#b8ff8a', '#3ac83a', '#eaffd8']);
        twinkle(g, cx + r * 0.6, cy - r * 0.7, r * 0.35);
      },
      box(g, cx, cy, r) {
        // a trick-or-treat bag
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r, ['#a87aff', '#6a3ac8']);
        g.beginPath();
        g.moveTo(cx - r * 0.5, cy - r * 0.75);
        g.lineTo(cx + r * 0.5, cy - r * 0.75);
        g.quadraticCurveTo(cx + r * 1.05, cy + r * 0.2, cx + r * 0.8, cy + r * 0.85);
        g.lineTo(cx - r * 0.8, cy + r * 0.85);
        g.quadraticCurveTo(cx - r * 1.05, cy + r * 0.2, cx - r * 0.5, cy - r * 0.75);
        g.fill();
        rr(g, cx - r * 0.55, cy - r * 0.95, r * 1.1, r * 0.28, r * 0.1, '#ff9a2a');
        qmark(g, cx, cy + r * 0.15, r * 0.75, '#ffd04a');
      },
      mole(g, cx, cy, r, step) {
        // a little ghost
        const s = r / 15;
        const bob = step ? -1.5 * s : 1 * s;
        g.globalAlpha = 0.92;
        g.fillStyle = '#f4f0ff';
        g.beginPath();
        g.moveTo(cx - 10 * s, cy + 9 * s + bob);
        g.lineTo(cx - 10 * s, cy - 2 * s + bob);
        g.arc(cx, cy - 2 * s + bob, 10 * s, Math.PI, TAU);
        g.lineTo(cx + 10 * s, cy + 9 * s + bob);
        for (let i = 0; i < 4; i++) g.quadraticCurveTo(cx + (7.5 - i * 5) * s, cy + (step ? 5 : 13) * s + bob, cx + (5 - i * 5) * s, cy + 9 * s + bob);
        g.fill();
        g.globalAlpha = 1;
        ell(g, cx + 1 * s, cy - 3 * s + bob, 1.8 * s, 2.6 * s, '#2a2040');
        ell(g, cx + 6 * s, cy - 3 * s + bob, 1.8 * s, 2.6 * s, '#2a2040');
        ell(g, cx + 3.5 * s, cy + 2.5 * s + bob, 1.6 * s, 2 * s, '#2a2040');
      },
      mgem(g, cx, cy, r, step) {
        // a golden bat
        const s = r / 15;
        const up = step ? -4 : 3;
        const gg = goldGrad(g, cy, 8 * s);
        [-1, 1].forEach(d => {
          g.fillStyle = gg;
          g.beginPath();
          g.moveTo(cx + d * 3 * s, cy - 1 * s);
          g.quadraticCurveTo(cx + d * 10 * s, cy + (up - 6) * s, cx + d * 17 * s, cy + up * s);
          g.quadraticCurveTo(cx + d * 12 * s, cy + 2 * s, cx + d * 9 * s, cy + 5 * s);
          g.quadraticCurveTo(cx + d * 6 * s, cy + 2 * s, cx + d * 3 * s, cy + 5 * s);
          g.fill();
        });
        ell(g, cx, cy + 1 * s, 5 * s, 6 * s, gg);
        [-1, 1].forEach(d => {
          g.fillStyle = gg;
          g.beginPath();
          g.moveTo(cx + d * 1.5 * s, cy - 4 * s);
          g.lineTo(cx + d * 3.5 * s, cy - 9 * s);
          g.lineTo(cx + d * 4.5 * s, cy - 3 * s);
          g.fill();
        });
        circ(g, cx - 1.8 * s, cy - 1 * s, 1 * s, '#ff3a3a');
        circ(g, cx + 1.8 * s, cy - 1 * s, 1 * s, '#ff3a3a');
        twinkle(g, cx + 9 * s, cy - 6 * s, 2.5 * s);
      },
      tnt(g, cx, cy, r) {
        // a bubbling potion bomb
        circ(g, cx, cy + r * 0.2, r * 0.75, rad(g, cx - r * 0.25, cy, 1, r * 0.8, ['#c8ff8a', '#4ac83a', '#1a6a1a']));
        rr(g, cx - r * 0.2, cy - r * 0.85, r * 0.4, r * 0.4, r * 0.08, '#4ac83a');
        rr(g, cx - r * 0.26, cy - r * 0.95, r * 0.52, r * 0.18, r * 0.06, '#8a5a3a');
        g.fillStyle = '#1a2a1a';
        g.font = `900 ${Math.round(r * 0.55)}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('☠', cx, cy + r * 0.25);
        circ(g, cx + r * 0.45, cy - r * 0.15, r * 0.1, 'rgba(255,255,255,.7)');
        fuse(g, cx + r * 0.1, cy - r * 0.95, r * 0.8);
      },
    },
  };

  Object.entries(MAPS).forEach(([id, m]) => {
    m.paint = (g, lite) => frame(g, lite, m.bg, rnd(7));
    window.HH_MAPS[id] = m;
  });

  // ============================================================ the mother lode, one look per map
  // (art.js adds the shared halo and dashed ring, so it still reads as "the big one")
  const LODE = {
    sea(g, cx, cy, r) {
      // a giant golden clam with a huge pearl
      shadow(g, cx, cy, r);
      g.fillStyle = lin(g, 0, cy, 0, cy + r, ['#ffd04a', '#c88a12']);
      g.beginPath();
      g.ellipse(cx, cy + r * 0.15, r * 1.05, r * 0.6, 0, 0, Math.PI);
      g.fill();
      g.fillStyle = lin(g, 0, cy - r, 0, cy, ['#fff3b0', '#e8a820']);
      g.beginPath();
      g.ellipse(cx, cy, r * 1.05, r * 0.85, -0.25, Math.PI, TAU);
      g.fill();
      for (let i = -3; i <= 3; i++) line(g, [[cx, cy + r * 0.05], [cx + Math.sin(i * 0.38) * r * 0.95, cy - Math.cos(i * 0.38) * r * 0.75]], 'rgba(170,100,10,.35)', 1.5);
      ell(g, cx, cy + r * 0.18, r * 0.85, r * 0.22, '#6a3a0a');
      circ(g, cx, cy + r * 0.05, r * 0.36, rad(g, cx - r * 0.12, cy - r * 0.08, 1, r * 0.4, ['#fff', '#f4e8ff', '#c8b0e8']));
      twinkle(g, cx + r * 0.2, cy - r * 0.15, r * 0.12);
    },
    ice(g, cx, cy, r) {
      // Santa's golden sleigh piled with gifts
      shadow(g, cx, cy, r);
      line(g, [[cx - r * 0.95, cy + r * 0.62], [cx + r * 0.85, cy + r * 0.62], [cx + r, cy + r * 0.4]], '#c8a020', r * 0.09);
      [[-0.45, -0.1, '#e8303a', '#ffd04a'], [0.05, -0.25, '#2a9a4a', '#fff'], [0.45, -0.05, '#3a6ae8', '#ffd04a']].forEach(([dx, dy, b, rb]) => {
        const s2 = r * 0.24;
        rr(g, cx + dx * r - s2, cy + dy * r - s2, s2 * 2, s2 * 1.7, s2 * 0.2, b);
        g.fillStyle = rb;
        g.fillRect(cx + dx * r - s2 * 0.15, cy + dy * r - s2, s2 * 0.3, s2 * 1.7);
      });
      g.fillStyle = lin(g, 0, cy, 0, cy + r * 0.6, ['#fff3b0', '#ffc030', '#b87010']);
      g.beginPath();
      g.moveTo(cx - r * 0.9, cy + r * 0.05);
      g.lineTo(cx + r * 0.75, cy + r * 0.05);
      g.quadraticCurveTo(cx + r * 1.05, cy - r * 0.35, cx + r * 0.95, cy - r * 0.55);
      g.lineTo(cx + r * 0.85, cy + r * 0.5);
      g.lineTo(cx - r * 0.75, cy + r * 0.5);
      g.quadraticCurveTo(cx - r * 0.95, cy + r * 0.3, cx - r * 0.9, cy + r * 0.05);
      g.fill();
      rr(g, cx - r * 0.7, cy + r * 0.2, r * 1.4, r * 0.08, r * 0.04, '#e8303a');
      twinkle(g, cx - r * 0.65, cy - r * 0.35, r * 0.13);
    },
    tomb(g, cx, cy, r) {
      // a golden pyramid capstone with the eye
      shadow(g, cx, cy, r);
      g.fillStyle = lin(g, cx - r, 0, cx + r, 0, ['#c88a12', '#fff3b0', '#e8b030', '#a8700e']);
      g.beginPath();
      g.moveTo(cx, cy - r * 0.95);
      g.lineTo(cx + r, cy + r * 0.7);
      g.lineTo(cx - r, cy + r * 0.7);
      g.closePath();
      g.fill();
      g.fillStyle = 'rgba(120,70,10,.25)';
      g.beginPath();
      g.moveTo(cx, cy - r * 0.95);
      g.lineTo(cx + r, cy + r * 0.7);
      g.lineTo(cx + r * 0.25, cy + r * 0.7);
      g.closePath();
      g.fill();
      for (let i = 1; i < 4; i++) line(g, [[cx - r * (0.25 * i), cy - r * 0.95 + i * r * 0.41], [cx + r * (0.25 * i), cy - r * 0.95 + i * r * 0.41]], 'rgba(150,90,10,.4)', 1.2);
      ell(g, cx, cy + r * 0.05, r * 0.3, r * 0.16, '#fff8e0');
      circ(g, cx, cy + r * 0.05, r * 0.12, '#1a8aa8');
      circ(g, cx, cy + r * 0.05, r * 0.05, '#0a2a3a');
      gem(g, cx - r * 0.55, cy + r * 0.45, r * 0.13, ['#6af0e8', '#14a8a0', '#c8fff8']);
      gem(g, cx + r * 0.55, cy + r * 0.45, r * 0.13, ['#ff6a6a', '#c8101a', '#ffb0a0']);
    },
    candy(g, cx, cy, r) {
      // a giant gold-wrapped bonbon
      shadow(g, cx, cy, r);
      [-1, 1].forEach(d => {
        g.fillStyle = lin(g, cx + d * r * 0.5, 0, cx + d * r * 1.1, 0, ['#ffd04a', '#fff3b0']);
        g.beginPath();
        g.moveTo(cx + d * r * 0.5, cy);
        g.lineTo(cx + d * r * 1.1, cy - r * 0.5);
        g.lineTo(cx + d * r * 1.0, cy);
        g.lineTo(cx + d * r * 1.1, cy + r * 0.5);
        g.closePath();
        g.fill();
      });
      circ(g, cx, cy, r * 0.62, rad(g, cx - r * 0.2, cy - r * 0.2, 1, r * 0.65, ['#fff3b0', '#ffc030', '#c87010']));
      g.strokeStyle = '#ff5a8a';
      g.lineWidth = r * 0.09;
      for (let i = -1; i <= 1; i++) {
        g.beginPath();
        g.arc(cx + i * r * 0.25, cy, r * 0.55, -1.2, -1.9 + Math.PI, true);
        g.stroke();
      }
      shine(g, cx - r * 0.25, cy - r * 0.3, r * 0.16);
      star(g, cx + r * 0.75, cy - r * 0.65, r * 0.13, '#fff');
    },
    tet(g, cx, cy, r) {
      // a giant gold ingot on a red cloth
      shadow(g, cx, cy, r);
      ell(g, cx, cy + r * 0.55, r * 1.05, r * 0.28, '#c8101a');
      g.fillStyle = '#ffd04a';
      for (let i = -3; i <= 3; i++) circ(g, cx + i * r * 0.3, cy + r * 0.8, r * 0.05, '#ffd04a');
      g.fillStyle = lin(g, 0, cy - r * 0.6, 0, cy + r * 0.5, ['#fff3b0', '#ffc030', '#b87010']);
      g.beginPath();
      g.moveTo(cx - r * 0.95, cy - r * 0.45);
      g.quadraticCurveTo(cx - r * 0.6, cy - r * 0.15, cx - r * 0.45, cy - r * 0.2);
      g.lineTo(cx + r * 0.45, cy - r * 0.2);
      g.quadraticCurveTo(cx + r * 0.6, cy - r * 0.15, cx + r * 0.95, cy - r * 0.45);
      g.quadraticCurveTo(cx + r * 0.85, cy + r * 0.45, cx + r * 0.45, cy + r * 0.5);
      g.lineTo(cx - r * 0.45, cy + r * 0.5);
      g.quadraticCurveTo(cx - r * 0.85, cy + r * 0.45, cx - r * 0.95, cy - r * 0.45);
      g.fill();
      ell(g, cx, cy - r * 0.22, r * 0.42, r * 0.22, lin(g, 0, cy - r * 0.45, 0, cy, ['#fff8c8', '#e8a820']));
      g.fillStyle = '#c8101a';
      g.font = `900 ${Math.round(r * 0.32)}px serif`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText('福', cx, cy + r * 0.18);
      twinkle(g, cx + r * 0.7, cy - r * 0.55, r * 0.13);
    },
    volcano(g, cx, cy, r) {
      // a nest of three golden dragon eggs on cooling lava
      shadow(g, cx, cy, r);
      ell(g, cx, cy + r * 0.55, r * 1.0, r * 0.32, lin(g, 0, cy + r * 0.3, 0, cy + r * 0.85, ['#4a2a2a', '#1a0e0e']));
      line(g, [[cx - r * 0.7, cy + r * 0.6], [cx - r * 0.2, cy + r * 0.7], [cx + r * 0.4, cy + r * 0.55]], '#ff7a2a', 2);
      [[-0.45, 0.05, 0.4], [0.45, 0.1, 0.38], [0, -0.2, 0.5]].forEach(([dx, dy, q]) => {
        ell(g, cx + dx * r, cy + dy * r, q * r * 0.78, q * r, lin(g, 0, cy + (dy - q) * r, 0, cy + (dy + q) * r, ['#fff0a0', '#ffb020', '#c8501a']));
        shine(g, cx + (dx - q * 0.3) * r, cy + (dy - q * 0.45) * r, q * r * 0.22);
      });
      twinkle(g, cx + r * 0.7, cy - r * 0.55, r * 0.13);
    },
    space(g, cx, cy, r) {
      // a golden satellite
      shadow(g, cx, cy, r);
      [-1, 1].forEach(d => {
        rr(g, cx + d * r * 0.45 - (d < 0 ? r * 0.55 : 0), cy - r * 0.22, r * 0.55, r * 0.44, r * 0.05, lin(g, 0, cy - r * 0.2, 0, cy + r * 0.2, ['#5a8aff', '#2a3aa8']));
        for (let i = 1; i < 3; i++) line(g, [[cx + d * (r * 0.45 + i * r * 0.18), cy - r * 0.22], [cx + d * (r * 0.45 + i * r * 0.18), cy + r * 0.22]], 'rgba(200,220,255,.6)', 1.2);
      });
      rr(g, cx - r * 0.42, cy - r * 0.42, r * 0.84, r * 0.84, r * 0.12, goldGrad(g, cy, r * 0.42));
      line(g, [[cx, cy - r * 0.42], [cx, cy - r * 0.8]], '#c8c8d8', 2);
      g.strokeStyle = '#ffd04a';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(cx, cy - r * 0.95, r * 0.22, 0.2, Math.PI - 0.2);
      g.stroke();
      circ(g, cx, cy, r * 0.15, '#5af0ff');
      twinkle(g, cx + r * 0.25, cy - r * 0.2, r * 0.1);
    },
    jungle(g, cx, cy, r) {
      // a golden step temple
      shadow(g, cx, cy, r);
      for (let i = 0; i < 4; i++) {
        const w = r * (1.9 - i * 0.42);
        rr(g, cx - w / 2, cy + r * 0.55 - (i + 1) * r * 0.36, w, r * 0.38, r * 0.04, lin(g, 0, cy - r, 0, cy + r, ['#fff3b0', '#e8b030', '#a8700e']));
      }
      rr(g, cx - r * 0.15, cy + r * 0.2, r * 0.3, r * 0.35, r * 0.05, '#4a2a0a');
      g.globalAlpha = 0.75;
      line(g, [[cx - r * 0.85, cy + r * 0.2], [cx - r * 0.6, cy - r * 0.1], [cx - r * 0.75, cy - r * 0.35]], '#3a9a3a', r * 0.07);
      line(g, [[cx + r * 0.6, cy + r * 0.5], [cx + r * 0.8, cy + r * 0.1]], '#3a9a3a', r * 0.07);
      g.globalAlpha = 1;
      gem(g, cx, cy - r * 0.95, r * 0.14, ['#6af0a8', '#14a85a', '#c8ffe0']);
    },
    spooky(g, cx, cy, r) {
      // a golden coffin studded with soul gems
      shadow(g, cx, cy, r);
      g.fillStyle = lin(g, cx - r, 0, cx + r, 0, ['#c88a12', '#fff3b0', '#d8a020']);
      g.beginPath();
      g.moveTo(cx - r * 0.35, cy - r * 0.95);
      g.lineTo(cx + r * 0.35, cy - r * 0.95);
      g.lineTo(cx + r * 0.6, cy - r * 0.35);
      g.lineTo(cx + r * 0.4, cy + r * 0.9);
      g.lineTo(cx - r * 0.4, cy + r * 0.9);
      g.lineTo(cx - r * 0.6, cy - r * 0.35);
      g.closePath();
      g.fill();
      rr(g, cx - r * 0.06, cy - r * 0.6, r * 0.12, r * 0.7, r * 0.03, '#8a4ac8');
      rr(g, cx - r * 0.25, cy - r * 0.42, r * 0.5, r * 0.12, r * 0.03, '#8a4ac8');
      [[-0.3, 0.45], [0.3, 0.45], [0, 0.65]].forEach(([dx, dy]) => gem(g, cx + dx * r, cy + dy * r, r * 0.1, ['#b8ff8a', '#3ac83a', '#eaffd8']));
      twinkle(g, cx + r * 0.55, cy - r * 0.7, r * 0.13);
    },
  };
  Object.entries(LODE).forEach(([id, fn]) => window.HH_MAPS[id] && (window.HH_MAPS[id].items.g5 = fn));
  // shared shapes for maps3.js
  window.HH_MAPKIT2 = { lump, gem, qmark, barrel, fuse };
})();

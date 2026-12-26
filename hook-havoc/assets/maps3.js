// Hook Havoc maps, part 3: mushroom forest, sakura garden, neon city. Same rules, own look.
// Uses HH_MAPKIT (maps.js) and HH_MAPKIT2 (maps2.js) and adds to window.HH_MAPS.
(function () {
  const M = window.MINE;
  const KIT = window.HH_MAPKIT;
  const KIT2 = window.HH_MAPKIT2;
  if (!M || !KIT || !KIT2 || !window.HH_MAPS) return;
  const { rnd, lin, rad, circ, ell, rr, line, shadow, shine, star, twinkle, eye, shade, goldGrad, coinDisc, legs, frame, glowAt } = KIT;
  const { lump, gem, qmark, fuse } = KIT2;
  const W = M.W;
  const H = M.H;
  const GR = M.GROUND;
  const TAU = Math.PI * 2;
  const MAPS = {};

  // a mushroom: stem + spotted cap
  function shroom(g, cx, cy, s, cap, spot) {
    rr(g, cx - s * 0.28, cy - s * 0.1, s * 0.56, s * 0.9, s * 0.2, '#f4ead8');
    g.fillStyle = cap;
    g.beginPath();
    g.ellipse(cx, cy - s * 0.1, s, s * 0.72, 0, Math.PI, TAU);
    g.fill();
    [[-0.5, -0.35, 0.16], [0.1, -0.55, 0.2], [0.55, -0.3, 0.13]].forEach(([dx, dy, q]) => circ(g, cx + dx * s, cy + dy * s, q * s, spot));
  }

  // ============================================================ mushroom forest
  MAPS.shroom = {
    icon: '🍄',
    bg: {
      sky: ['#0e2a3a', '#1a4a4a', '#3a6a4a'],
      sky2(g, R, lite) {
        // giant mushrooms on the horizon, fireflies
        [[120, 46, '#c8304a'], [300, 60, '#8a4ac8'], [760, 40, '#e8702a'], [900, 58, '#c8304a']].forEach(([x, y, c]) => {
          rr(g, x - 6, y, 12, GR - y, 5, 'rgba(230,220,200,.35)');
          g.fillStyle = shade(c, -0.35);
          g.beginPath();
          g.ellipse(x, y, 34, 20, 0, Math.PI, TAU);
          g.fill();
        });
        if (!lite)
          for (let i = 0; i < 26; i++) {
            const x = R() * W;
            const y = 10 + R() * 70;
            glowAt(g, x, y, 8, '#e8ff8a');
            circ(g, x, y, 1.2, '#f4ffc8');
          }
      },
      hills: ['#24503a', '#1a3e2c'],
      earth: ['#3a3428', '#2c2820', '#201c16', '#100e0a'],
      bands: [
        [230, 'rgba(140,255,160,.035)'],
        [430, 'rgba(0,0,0,.12)'],
      ],
      lip: '#3a7a3a',
      deco(g, R, lite) {
        // glowing roots in the side walls only
        if (lite) return;
        [[0, 1], [W, -1]].forEach(([x0, d]) => {
          for (let k = 0; k < 3; k++) {
            const y = 200 + k * 130;
            g.globalAlpha = 0.3;
            line(g, [[x0, y], [x0 + d * 16, y + 18], [x0 + d * 8, y + 40], [x0 + d * 22, y + 62]], '#6af0c8', 3);
            g.globalAlpha = 1;
          }
        });
      },
      beam: ['#8a6a3a', '#4a3418'],
      beamTop(g) {
        for (let X = 50; X < W - 50; X += 70) shroom(g, X, 82, 6, '#c8304a', '#fff');
      },
      bulbs: ['#e8ff8a', '#6af0c8'],
    },
    items: {
      g1(g, cx, cy, r) {
        // a golden acorn
        shadow(g, cx, cy, r);
        ell(g, cx, cy + r * 0.2, r * 0.7, r * 0.8, goldGrad(g, cy, r));
        g.fillStyle = '#8a5a2a';
        g.beginPath();
        g.ellipse(cx, cy - r * 0.35, r * 0.85, r * 0.45, 0, Math.PI, TAU);
        g.fill();
        line(g, [[cx, cy - r * 0.8], [cx + r * 0.2, cy - r * 1.05]], '#6a4a1a', r * 0.15);
        shine(g, cx - r * 0.25, cy + r * 0.05, r * 0.18);
      },
      g2(g, cx, cy, r) {
        // a golden mushroom
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.25, cy - r * 0.05, r * 0.5, r * 0.85, r * 0.18, '#f4ead8');
        g.fillStyle = goldGrad(g, cy - r * 0.4, r * 0.6);
        g.beginPath();
        g.ellipse(cx, cy - r * 0.05, r * 0.95, r * 0.7, 0, Math.PI, TAU);
        g.fill();
        [[-0.45, -0.35], [0.15, -0.55], [0.5, -0.25]].forEach(([dx, dy]) => circ(g, cx + dx * r, cy + dy * r, r * 0.13, '#fff8d0'));
        twinkle(g, cx + r * 0.7, cy - r * 0.6, r * 0.2);
      },
      g3(g, cx, cy, r) {
        // a golden snail shell
        shadow(g, cx, cy, r);
        circ(g, cx, cy, r * 0.85, goldGrad(g, cy, r * 0.85));
        g.strokeStyle = 'rgba(150,90,10,.55)';
        g.lineWidth = r * 0.08;
        g.beginPath();
        for (let a = 0; a < 12; a += 0.2) g.lineTo(cx + Math.cos(a) * a * r * 0.065, cy + Math.sin(a) * a * r * 0.065);
        g.stroke();
        shine(g, cx - r * 0.35, cy - r * 0.4, r * 0.2);
      },
      g4(g, cx, cy, r) {
        // a fairy's golden teapot
        shadow(g, cx, cy, r);
        line(g, [[cx + r * 0.7, cy - r * 0.05], [cx + r * 1.1, cy - r * 0.45]], '#e8b030', r * 0.18);
        g.strokeStyle = '#c88a12';
        g.lineWidth = r * 0.12;
        g.beginPath();
        g.arc(cx - r * 0.85, cy, r * 0.3, Math.PI * 0.5, Math.PI * 1.5);
        g.stroke();
        ell(g, cx, cy + r * 0.05, r * 0.85, r * 0.7, goldGrad(g, cy, r * 0.8));
        ell(g, cx, cy - r * 0.6, r * 0.45, r * 0.14, '#c88a12');
        circ(g, cx, cy - r * 0.78, r * 0.12, '#ffd04a');
        circ(g, cx - r * 0.25, cy + r * 0.1, r * 0.12, '#ff5a8a');
        circ(g, cx + r * 0.25, cy + r * 0.1, r * 0.12, '#5ad8ff');
        shine(g, cx - r * 0.35, cy - r * 0.25, r * 0.2);
      },
      r1(g, cx, cy, r) {
        // a pine cone
        shadow(g, cx, cy, r);
        ell(g, cx, cy, r * 0.6, r * 0.85, '#6a4424');
        for (let j = 0; j < 4; j++)
          for (let i = -1; i <= 1; i++) {
            g.fillStyle = j % 2 ? '#8a5a30' : '#7a4c28';
            g.beginPath();
            g.arc(cx + i * r * 0.3 + (j % 2) * r * 0.15, cy - r * 0.55 + j * r * 0.35, r * 0.18, 0, Math.PI);
            g.fill();
          }
      },
      r2(g, cx, cy, r) {
        // an old tree stump
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.85, cy - r * 0.45, r * 1.7, r * 1.25, r * 0.2, lin(g, cx - r, 0, cx + r, 0, ['#4a3018', '#7a5030', '#4a3018']));
        ell(g, cx, cy - r * 0.45, r * 0.85, r * 0.3, '#c8a070');
        g.strokeStyle = 'rgba(110,70,30,.6)';
        g.lineWidth = 1.2;
        [0.6, 0.4, 0.2].forEach(q => {
          g.beginPath();
          g.ellipse(cx, cy - r * 0.45, r * q, r * q * 0.35, 0, 0, TAU);
          g.stroke();
        });
        shroom(g, cx + r * 0.65, cy + r * 0.2, r * 0.22, '#c8304a', '#fff');
      },
      gem(g, cx, cy, r) {
        // a glowing dew crystal
        glowAt(g, cx, cy, r * 2.2, '#6af0c8');
        gem(g, cx, cy, r, ['#a8fff0', '#14b8a0', '#e8fffa']);
        twinkle(g, cx + r * 0.6, cy - r * 0.7, r * 0.35);
      },
      box(g, cx, cy, r) {
        // a little mushroom house
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.6, cy - r * 0.15, r * 1.2, r * 0.95, r * 0.15, '#f4ead8');
        rr(g, cx - r * 0.2, cy + r * 0.25, r * 0.4, r * 0.55, r * 0.15, '#8a5a30');
        g.fillStyle = '#c8304a';
        g.beginPath();
        g.ellipse(cx, cy - r * 0.15, r * 1.05, r * 0.75, 0, Math.PI, TAU);
        g.fill();
        qmark(g, cx, cy - r * 0.45, r * 0.6, '#fff');
      },
      mole(g, cx, cy, r, step) {
        // a hedgehog
        const s = r / 15;
        legs(g, cx, cy, s, step, '#6a4424');
        g.fillStyle = '#5a3a22';
        g.beginPath();
        for (let i = 0; i <= 10; i++) {
          const a = Math.PI + (i / 10) * Math.PI;
          const q = i % 2 ? 9 : 13;
          g.lineTo(cx - 2 * s + Math.cos(a) * q * s, cy + 4 * s + Math.sin(a) * q * 0.9 * s);
        }
        g.fill();
        ell(g, cx + 8 * s, cy + 3 * s, 6 * s, 5 * s, '#e8c89a');
        circ(g, cx + 14 * s, cy + 3 * s, 1.6 * s, '#2a1a1a');
        eye(g, cx + 9 * s, cy + 1 * s, 0.6 * s);
      },
      mgem(g, cx, cy, r, step) {
        // a golden beetle
        const s = r / 15;
        legs(g, cx, cy - 1 * s, s, step, '#6a4a1a');
        ell(g, cx, cy + 1 * s, 11 * s, 8 * s, goldGrad(g, cy, 9 * s));
        line(g, [[cx - 1 * s, cy - 7 * s], [cx - 1 * s, cy + 9 * s]], 'rgba(150,90,10,.6)', 1.2 * s);
        circ(g, cx + 10 * s, cy, 4 * s, '#8a5a1a');
        line(g, [[cx + 12 * s, cy - 3 * s], [cx + 16 * s, cy - (step ? 9 : 7) * s]], '#6a4a1a', 1.2 * s);
        twinkle(g, cx - 4 * s, cy - 3 * s, 2.5 * s);
      },
      tnt(g, cx, cy, r) {
        // a spore puffball about to burst
        circ(g, cx, cy + r * 0.1, r * 0.85, rad(g, cx - r * 0.25, cy - r * 0.15, 1, r * 0.9, ['#ff8a6a', '#c8304a', '#6a1020']));
        [[-0.35, -0.2], [0.3, 0.1], [-0.05, 0.45], [0.35, -0.4]].forEach(([dx, dy]) => circ(g, cx + dx * r, cy + dy * r, r * 0.12, '#ffe0c8'));
        fuse(g, cx + r * 0.1, cy - r * 0.75, r);
      },
      g5(g, cx, cy, r) {
        // the mushroom king: a giant golden toadstool
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.3, cy - r * 0.05, r * 0.6, r * 0.9, r * 0.2, lin(g, cx - r * 0.3, 0, cx + r * 0.3, 0, ['#e8d8b8', '#fff8e8', '#d8c8a8']));
        g.fillStyle = lin(g, 0, cy - r, 0, cy, ['#fff3b0', '#ffc030', '#c87010']);
        g.beginPath();
        g.ellipse(cx, cy - r * 0.05, r * 1.05, r * 0.85, 0, Math.PI, TAU);
        g.fill();
        [[-0.55, -0.35, 0.16], [0, -0.65, 0.18], [0.55, -0.35, 0.14]].forEach(([dx, dy, q]) => gem(g, cx + dx * r, cy + dy * r, q * r, ['#ff8ad8', '#c83a8a', '#ffe0f4']));
        // a little crown
        g.fillStyle = '#ffd04a';
        g.beginPath();
        g.moveTo(cx - r * 0.2, cy - r * 0.85);
        g.lineTo(cx - r * 0.25, cy - r * 1.1);
        g.lineTo(cx - r * 0.08, cy - r * 0.97);
        g.lineTo(cx, cy - r * 1.15);
        g.lineTo(cx + r * 0.08, cy - r * 0.97);
        g.lineTo(cx + r * 0.25, cy - r * 1.1);
        g.lineTo(cx + r * 0.2, cy - r * 0.85);
        g.fill();
      },
    },
  };

  // ============================================================ sakura garden
  MAPS.sakura = {
    icon: '🌸',
    bg: {
      sky: ['#ffd0e0', '#ffe8f0', '#fff4e8'],
      sky2(g, R, lite) {
        // Mount Fuji, a torii, sakura petals in the air
        g.fillStyle = '#8a90c8';
        g.beginPath();
        g.moveTo(520, GR);
        g.lineTo(660, 22);
        g.lineTo(700, 22);
        g.lineTo(860, GR);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.moveTo(632, 46);
        g.lineTo(660, 22);
        g.lineTo(700, 22);
        g.lineTo(730, 46);
        g.lineTo(705, 40);
        g.lineTo(680, 48);
        g.lineTo(655, 40);
        g.fill();
        circ(g, 860, 30, 16, '#ff6a5a');
        g.fillStyle = '#c8303a';
        g.fillRect(220, 44, 6, GR - 44);
        g.fillRect(284, 44, 6, GR - 44);
        rr(g, 206, 38, 98, 7, 3, '#c8303a');
        g.fillRect(214, 52, 82, 4);
        if (!lite)
          for (let i = 0; i < 30; i++) ell(g, R() * W, R() * 90, 2.5, 1.6, `rgba(255,140,180,${0.4 + R() * 0.4})`, R() * 3);
      },
      hills: ['#e8a8c8', '#c888b0'],
      earth: ['#4a2a32', '#3a2028', '#2a161c', '#160a0e'],
      bands: [
        [230, 'rgba(255,170,200,.05)'],
        [430, 'rgba(0,0,0,.12)'],
      ],
      lip: '#7ac87a',
      deco(g, R, lite) {
        if (lite) return;
        for (let i = 0; i < 30; i++) {
          g.globalAlpha = 0.18 + R() * 0.15;
          ell(g, R() * W, GR + 30 + R() * (H - GR - 40), 2.6, 1.6, '#ff9ac0', R() * 3);
        }
        g.globalAlpha = 1;
      },
      beam: ['#c8303a', '#7a1420'],
      beamTop(g) {
        g.fillStyle = '#1a1a1a';
        g.fillRect(36, 82, W - 72, 3);
      },
      bulbs: ['#ffb0c8', '#ffe8a0'],
    },
    items: {
      g1(g, cx, cy, r) {
        // a gold koban coin
        shadow(g, cx, cy, r);
        ell(g, cx, cy, r * 0.7, r * 0.95, '#a8700e');
        ell(g, cx - r * 0.04, cy - r * 0.04, r * 0.64, r * 0.88, goldGrad(g, cy, r));
        for (let i = -2; i <= 2; i++) line(g, [[cx - r * 0.4, cy + i * r * 0.28], [cx + r * 0.32, cy + i * r * 0.28]], 'rgba(160,100,10,.4)', 1);
        shine(g, cx - r * 0.25, cy - r * 0.45, r * 0.18);
      },
      g2(g, cx, cy, r) {
        // a golden fan
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r * 0.5, ['#fff3b0', '#ffc030', '#c87010']);
        g.beginPath();
        g.moveTo(cx, cy + r * 0.6);
        g.arc(cx, cy + r * 0.6, r * 1.15, -Math.PI + 0.35, -0.35);
        g.closePath();
        g.fill();
        for (let i = -3; i <= 3; i++) {
          const a = -Math.PI / 2 + i * 0.32;
          line(g, [[cx, cy + r * 0.6], [cx + Math.cos(a) * r * 1.1, cy + r * 0.6 + Math.sin(a) * r * 1.1]], 'rgba(150,80,10,.45)', 1.2);
        }
        circ(g, cx - r * 0.25, cy - r * 0.15, r * 0.14, '#ff7aa8');
        circ(g, cx + r * 0.2, cy - r * 0.3, r * 0.12, '#ff7aa8');
      },
      g3(g, cx, cy, r) {
        // a golden koi
        shadow(g, cx, cy, r);
        g.fillStyle = '#e8a020';
        g.beginPath();
        g.moveTo(cx - r * 0.7, cy);
        g.lineTo(cx - r * 1.15, cy - r * 0.45);
        g.lineTo(cx - r * 1.05, cy);
        g.lineTo(cx - r * 1.15, cy + r * 0.45);
        g.fill();
        ell(g, cx, cy, r * 0.85, r * 0.45, goldGrad(g, cy, r * 0.5));
        ell(g, cx + r * 0.1, cy - r * 0.15, r * 0.25, r * 0.12, '#ff5a3a');
        ell(g, cx - r * 0.35, cy + r * 0.05, r * 0.18, r * 0.1, '#ff5a3a');
        eye(g, cx + r * 0.55, cy - r * 0.08, r * 0.06);
        twinkle(g, cx + r * 0.2, cy - r * 0.55, r * 0.14);
      },
      g4(g, cx, cy, r) {
        // a golden lantern
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.55, cy - r * 0.95, r * 1.1, r * 0.25, r * 0.08, '#2a1a1a');
        rr(g, cx - r * 0.55, cy + r * 0.7, r * 1.1, r * 0.25, r * 0.08, '#2a1a1a');
        ell(g, cx, cy - r * 0.1, r * 0.8, r * 0.85, lin(g, 0, cy - r, 0, cy + r, ['#fff3b0', '#ffc030', '#c87010']));
        for (let i = -2; i <= 2; i++) line(g, [[cx - r * 0.78 * Math.sqrt(1 - (i * 0.32) ** 2), cy - r * 0.1 + i * r * 0.32], [cx + r * 0.78 * Math.sqrt(1 - (i * 0.32) ** 2), cy - r * 0.1 + i * r * 0.32]], 'rgba(160,90,10,.4)', 1.2);
        g.fillStyle = '#c8101a';
        g.font = `900 ${Math.round(r * 0.5)}px serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('福', cx, cy - r * 0.05);
      },
      r1(g, cx, cy, r) {
        // a smooth garden stone
        shadow(g, cx, cy, r);
        ell(g, cx, cy, r * 0.95, r * 0.65, lin(g, 0, cy - r, 0, cy + r, ['#c8c0c8', '#8a828a', '#5a525a']));
        shine(g, cx - r * 0.35, cy - r * 0.3, r * 0.2, 0.4);
      },
      r2(g, cx, cy, r) {
        // a stone lantern
        shadow(g, cx, cy, r);
        const st2 = lin(g, cx - r, 0, cx + r, 0, ['#7a7480', '#aaa4b0', '#6a6470']);
        rr(g, cx - r * 0.55, cy + r * 0.55, r * 1.1, r * 0.3, r * 0.06, st2);
        rr(g, cx - r * 0.18, cy + r * 0.05, r * 0.36, r * 0.5, r * 0.06, st2);
        rr(g, cx - r * 0.45, cy - r * 0.35, r * 0.9, r * 0.42, r * 0.06, st2);
        rr(g, cx - r * 0.2, cy - r * 0.27, r * 0.4, r * 0.26, r * 0.04, '#3a343a');
        g.fillStyle = st2;
        g.beginPath();
        g.moveTo(cx - r * 0.8, cy - r * 0.35);
        g.lineTo(cx, cy - r * 0.85);
        g.lineTo(cx + r * 0.8, cy - r * 0.35);
        g.fill();
      },
      gem(g, cx, cy, r) {
        // a jade magatama
        glowAt(g, cx, cy, r * 2.2, '#5ae0a0');
        circ(g, cx, cy - r * 0.15, r * 0.65, lin(g, 0, cy - r, 0, cy + r, ['#a8ffd0', '#2ab878']));
        g.fillStyle = '#2ab878';
        g.beginPath();
        g.moveTo(cx + r * 0.6, cy - r * 0.05);
        g.quadraticCurveTo(cx + r * 0.5, cy + r * 0.9, cx - r * 0.3, cy + r * 0.9);
        g.quadraticCurveTo(cx + r * 0.2, cy + r * 0.5, cx - r * 0.05, cy + r * 0.45);
        g.fill();
        circ(g, cx - r * 0.1, cy - r * 0.25, r * 0.18, '#164a30');
        twinkle(g, cx + r * 0.6, cy - r * 0.7, r * 0.35);
      },
      box(g, cx, cy, r) {
        // a lacquered bento box
        shadow(g, cx, cy, r);
        rr(g, cx - r, cy - r * 0.55, r * 2, r * 1.35, r * 0.15, lin(g, 0, cy - r, 0, cy + r, ['#2a1a1a', '#0e0808']));
        rr(g, cx - r, cy - r * 0.55, r * 2, r * 0.32, r * 0.12, '#c8303a');
        g.strokeStyle = '#ffd04a';
        g.lineWidth = 1.5;
        g.strokeRect(cx - r * 0.85, cy - r * 0.15, r * 1.7, r * 0.85);
        qmark(g, cx, cy + r * 0.3, r * 0.7, '#ffd04a');
      },
      mole(g, cx, cy, r, step) {
        // a mochi rabbit
        const s = r / 15;
        legs(g, cx, cy + 1 * s, s, step, '#e8d8d8');
        ell(g, cx, cy + 3 * s, 10 * s, 8 * s, '#fff8f8');
        circ(g, cx + 7 * s, cy - 4 * s, 6 * s, '#fff8f8');
        ell(g, cx + 5 * s, cy - (step ? 15 : 14) * s, 2 * s, 6 * s, '#fff8f8', -0.2);
        ell(g, cx + 9 * s, cy - (step ? 14 : 15) * s, 2 * s, 6 * s, '#fff8f8', 0.2);
        ell(g, cx + 9 * s, cy - 14 * s, 0.9 * s, 4 * s, '#ffb0c8', 0.2);
        circ(g, cx + 11 * s, cy - 2 * s, 1.3 * s, '#ffb0c8');
        eye(g, cx + 9 * s, cy - 5 * s, 0.6 * s);
        circ(g, cx - 10 * s, cy + 2 * s, 2.5 * s, '#fff8f8');
      },
      mgem(g, cx, cy, r, step) {
        // a golden crane
        const s = r / 15;
        const up = step ? -5 : 3;
        const gg = goldGrad(g, cy, 9 * s);
        g.fillStyle = gg;
        g.beginPath();
        g.moveTo(cx - 3 * s, cy);
        g.quadraticCurveTo(cx - 8 * s, cy + (up - 8) * s, cx - 16 * s, cy + up * s);
        g.quadraticCurveTo(cx - 8 * s, cy + 2 * s, cx - 3 * s, cy + 3 * s);
        g.fill();
        ell(g, cx, cy + 1 * s, 8 * s, 4 * s, gg);
        line(g, [[cx + 6 * s, cy], [cx + 11 * s, cy - 6 * s], [cx + 14 * s, cy - 6 * s]], '#e8b030', 2 * s);
        circ(g, cx + 11 * s, cy - 7.5 * s, 1.4 * s, '#c8303a');
        line(g, [[cx + 14 * s, cy - 6 * s], [cx + 18 * s, cy - 5 * s]], '#3a2a1a', 1.2 * s);
        twinkle(g, cx - 6 * s, cy - 6 * s, 2.5 * s);
      },
      tnt(g, cx, cy, r) {
        // a firework rocket
        rr(g, cx - r * 0.35, cy - r * 0.7, r * 0.7, r * 1.5, r * 0.1, lin(g, cx - r * 0.4, 0, cx + r * 0.4, 0, ['#c8303a', '#ff6a5a', '#a8202a']));
        g.fillStyle = '#ffd04a';
        g.beginPath();
        g.moveTo(cx - r * 0.4, cy - r * 0.7);
        g.lineTo(cx, cy - r * 1.15);
        g.lineTo(cx + r * 0.4, cy - r * 0.7);
        g.fill();
        g.fillStyle = '#fff';
        g.fillRect(cx - r * 0.35, cy - r * 0.1, r * 0.7, r * 0.15);
        line(g, [[cx, cy + r * 0.8], [cx, cy + r * 1.1]], '#8a6a3a', 2);
        fuse(g, cx, cy + r * 1.1, r * 0.6);
      },
      g5(g, cx, cy, r) {
        // a golden pagoda
        shadow(g, cx, cy, r);
        const gg = lin(g, 0, cy - r, 0, cy + r, ['#fff3b0', '#ffc030', '#b87010']);
        for (let i = 0; i < 3; i++) {
          const y = cy + r * 0.55 - i * r * 0.5;
          const w = r * (1.0 - i * 0.22);
          rr(g, cx - w * 0.6, y - r * 0.3, w * 1.2, r * 0.32, r * 0.04, gg);
          g.fillStyle = '#c8303a';
          g.beginPath();
          g.moveTo(cx - w * 1.0, y - r * 0.28);
          g.quadraticCurveTo(cx, y - r * 0.55, cx + w * 1.0, y - r * 0.28);
          g.lineTo(cx + w * 0.75, y - r * 0.38);
          g.lineTo(cx - w * 0.75, y - r * 0.38);
          g.fill();
        }
        line(g, [[cx, cy - r * 0.95], [cx, cy - r * 1.2]], '#ffd04a', r * 0.06);
        circ(g, cx, cy - r * 1.2, r * 0.07, '#ffd04a');
        rr(g, cx - r * 0.1, cy + r * 0.35, r * 0.2, r * 0.22, r * 0.04, '#5a2a0a');
      },
    },
  };

  // ============================================================ neon city
  MAPS.neon = {
    icon: '🤖',
    bg: {
      sky: ['#14062a', '#3a0a4a', '#7a1a6a'],
      sky2(g, R, lite) {
        // a skyline with lit windows and a neon sign
        let x = 0;
        while (x < W) {
          const w = 40 + R() * 60;
          const h = 20 + R() * 60;
          rr(g, x, GR - h, w - 4, h, 2, '#1a0e30');
          g.fillStyle = 'rgba(255,220,120,.6)';
          if (!lite)
            for (let wy = GR - h + 6; wy < GR - 6; wy += 9)
              for (let wx = x + 5; wx < x + w - 10; wx += 9) if (R() < 0.35) g.fillRect(wx, wy, 4, 4);
          x += w;
        }
        if (!lite) {
          glowAt(g, 160, 30, 40, '#ff3ad8');
          glowAt(g, 820, 34, 40, '#3af0ff');
        }
        g.strokeStyle = '#ff3ad8';
        g.lineWidth = 2.5;
        g.strokeRect(120, 20, 80, 22);
        g.strokeStyle = '#3af0ff';
        g.beginPath();
        g.arc(820, 34, 14, 0, TAU);
        g.stroke();
      },
      hills: [],
      earth: ['#1c1838', '#16142c', '#100e20', '#080614'],
      bands: [
        [240, 'rgba(90,240,255,.03)'],
        [440, 'rgba(0,0,0,.12)'],
      ],
      lip: '#3af0ff',
      deco(g, R, lite) {
        // circuit traces in the side walls
        if (lite) return;
        g.globalAlpha = 0.3;
        [[0, 1], [W, -1]].forEach(([x0, d]) => {
          for (let k = 0; k < 4; k++) {
            const y = 180 + k * 100;
            line(g, [[x0, y], [x0 + d * 18, y], [x0 + d * 18, y + 30], [x0 + d * 30, y + 30]], k % 2 ? '#ff3ad8' : '#3af0ff', 2);
            circ(g, x0 + d * 30, y + 30, 3, k % 2 ? '#ff3ad8' : '#3af0ff');
          }
        });
        g.globalAlpha = 1;
      },
      beam: ['#4a4a6a', '#22223a'],
      beamTop(g) {
        g.fillStyle = '#ff3ad8';
        g.fillRect(36, 83, W - 72, 2);
      },
      bulbs: ['#ff3ad8', '#3af0ff', '#ffe83a'],
    },
    items: {
      g1(g, cx, cy, r) {
        // a gold token
        shadow(g, cx, cy, r);
        coinDisc(g, cx, cy, r);
        g.fillStyle = 'rgba(140,80,10,.7)';
        g.font = `900 ${Math.round(r * 0.9)}px sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText('₿', cx - r * 0.05, cy);
      },
      g2(g, cx, cy, r) {
        // a gold chip
        shadow(g, cx, cy, r);
        for (let i = -2; i <= 2; i++) {
          line(g, [[cx + i * r * 0.28, cy - r * 0.95], [cx + i * r * 0.28, cy + r * 0.95]], '#c8a050', 2);
          line(g, [[cx - r * 0.95, cy + i * r * 0.28], [cx + r * 0.95, cy + i * r * 0.28]], '#c8a050', 2);
        }
        rr(g, cx - r * 0.7, cy - r * 0.7, r * 1.4, r * 1.4, r * 0.12, goldGrad(g, cy, r * 0.7));
        rr(g, cx - r * 0.38, cy - r * 0.38, r * 0.76, r * 0.76, r * 0.06, '#1a1a2a');
        circ(g, cx, cy, r * 0.12, '#3af0ff');
      },
      g3(g, cx, cy, r) {
        // a golden robot head
        shadow(g, cx, cy, r);
        line(g, [[cx, cy - r * 0.7], [cx, cy - r * 1.0]], '#c8a050', 2);
        circ(g, cx, cy - r * 1.05, r * 0.1, '#ff3ad8');
        rr(g, cx - r * 0.85, cy - r * 0.7, r * 1.7, r * 1.4, r * 0.3, goldGrad(g, cy, r * 0.8));
        rr(g, cx - r * 0.65, cy - r * 0.4, r * 1.3, r * 0.5, r * 0.2, '#1a1a2a');
        circ(g, cx - r * 0.3, cy - r * 0.15, r * 0.14, '#3af0ff');
        circ(g, cx + r * 0.3, cy - r * 0.15, r * 0.14, '#3af0ff');
        rr(g, cx - r * 0.3, cy + r * 0.25, r * 0.6, r * 0.12, r * 0.05, '#8a5a10');
        shine(g, cx - r * 0.55, cy - r * 0.55, r * 0.14);
      },
      g4(g, cx, cy, r) {
        // a golden game console
        shadow(g, cx, cy, r);
        rr(g, cx - r, cy - r * 0.55, r * 2, r * 1.1, r * 0.5, goldGrad(g, cy, r * 0.6));
        rr(g, cx - r * 0.62, cy - r * 0.22, r * 0.12, r * 0.44, r * 0.03, '#1a1a2a');
        rr(g, cx - r * 0.78, cy - r * 0.06, r * 0.44, r * 0.12, r * 0.03, '#1a1a2a');
        circ(g, cx + r * 0.45, cy - r * 0.15, r * 0.12, '#ff3ad8');
        circ(g, cx + r * 0.7, cy + r * 0.05, r * 0.12, '#3af0ff');
        shine(g, cx - r * 0.4, cy - r * 0.35, r * 0.2);
      },
      r1(g, cx, cy, r) {
        // a rusty nut
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, 0, cy - r, 0, cy + r, ['#9a8a7a', '#6a5a4a']);
        g.beginPath();
        for (let i = 0; i < 6; i++) g.lineTo(cx + Math.cos(i * (TAU / 6)) * r * 0.85, cy + Math.sin(i * (TAU / 6)) * r * 0.85);
        g.fill();
        circ(g, cx, cy, r * 0.35, '#1c1838');
      },
      r2(g, cx, cy, r) {
        // an old CRT TV
        shadow(g, cx, cy, r);
        rr(g, cx - r * 0.9, cy - r * 0.7, r * 1.8, r * 1.4, r * 0.15, lin(g, 0, cy - r, 0, cy + r, ['#8a8478', '#5a5448']));
        rr(g, cx - r * 0.7, cy - r * 0.5, r * 1.1, r * 0.95, r * 0.2, '#2a3a3a');
        line(g, [[cx - r * 0.5, cy - r * 0.3], [cx + r * 0.2, cy + r * 0.25]], 'rgba(200,255,255,.2)', 3);
        circ(g, cx + r * 0.65, cy - r * 0.25, r * 0.08, '#3a3a3a');
        circ(g, cx + r * 0.65, cy + r * 0.05, r * 0.08, '#3a3a3a');
        line(g, [[cx - r * 0.2, cy - r * 0.7], [cx - r * 0.5, cy - r * 1.1]], '#3a3a3a', 1.5);
        line(g, [[cx + r * 0.1, cy - r * 0.7], [cx + r * 0.4, cy - r * 1.1]], '#3a3a3a', 1.5);
      },
      gem(g, cx, cy, r) {
        // a neon crystal
        glowAt(g, cx, cy, r * 2.4, '#3af0ff');
        gem(g, cx, cy, r, ['#a8faff', '#14a8c8', '#e8ffff']);
        twinkle(g, cx + r * 0.6, cy - r * 0.7, r * 0.35);
      },
      box(g, cx, cy, r) {
        // a loot crate
        shadow(g, cx, cy, r);
        rr(g, cx - r, cy - r * 0.7, r * 2, r * 1.45, r * 0.12, lin(g, 0, cy - r, 0, cy + r, ['#3a3a5a', '#1a1a30']));
        g.strokeStyle = '#ff3ad8';
        g.lineWidth = 2;
        g.strokeRect(cx - r * 0.85, cy - r * 0.55, r * 1.7, r * 1.15);
        qmark(g, cx, cy + r * 0.02, r * 0.85, '#3af0ff');
      },
      mole(g, cx, cy, r, step) {
        // a robot vacuum
        const s = r / 15;
        ell(g, cx, cy + 4 * s, 13 * s, 6 * s, '#2a2a3a');
        ell(g, cx, cy + 1 * s, 13 * s, 6 * s, lin(g, 0, cy - 5 * s, 0, cy + 6 * s, ['#c8c8d8', '#8a8a9a']));
        ell(g, cx + 2 * s, cy, 5 * s, 2.5 * s, '#3a3a4a');
        circ(g, cx + 8 * s, cy, 1.4 * s, step ? '#3af0ff' : '#ff3ad8');
        line(g, [[cx + 12 * s, cy + 3 * s], [cx + 15 * s, cy + (step ? 1 : 5) * s]], '#5a5a6a', 1.2 * s);
      },
      mgem(g, cx, cy, r, step) {
        // a golden drone
        const s = r / 15;
        const b = step ? -1 : 1;
        [-10, 10].forEach(d => {
          line(g, [[cx, cy + b], [cx + d * s, cy - 4 * s + b]], '#8a6a20', 1.5 * s);
          ell(g, cx + d * s, cy - 6 * s + b, (step ? 6 : 3) * s, 1.4 * s, 'rgba(200,240,255,.7)');
        });
        rr(g, cx - 6 * s, cy - 3 * s + b, 12 * s, 7 * s, 3 * s, goldGrad(g, cy + b, 5 * s));
        circ(g, cx, cy + 4.5 * s + b, 2 * s, '#3af0ff');
        twinkle(g, cx + 6 * s, cy - 5 * s + b, 2.4 * s);
      },
      tnt(g, cx, cy, r) {
        // an overcharged battery
        rr(g, cx - r * 0.55, cy - r * 0.8, r * 1.1, r * 1.65, r * 0.15, lin(g, cx - r, 0, cx + r, 0, ['#2a2a3a', '#4a4a5a', '#2a2a3a']));
        rr(g, cx - r * 0.2, cy - r * 0.98, r * 0.4, r * 0.2, r * 0.05, '#8a8a9a');
        rr(g, cx - r * 0.42, cy - r * 0.1, r * 0.84, r * 0.82, r * 0.08, '#ff3a3a');
        g.fillStyle = '#ffe83a';
        g.beginPath();
        g.moveTo(cx + r * 0.05, cy - r * 0.55);
        g.lineTo(cx - r * 0.2, cy + r * 0.05);
        g.lineTo(cx, cy + r * 0.05);
        g.lineTo(cx - r * 0.08, cy + r * 0.6);
        g.lineTo(cx + r * 0.22, cy - r * 0.05);
        g.lineTo(cx + r * 0.02, cy - r * 0.05);
        g.fill();
      },
      g5(g, cx, cy, r) {
        // a golden data core
        shadow(g, cx, cy, r);
        g.fillStyle = lin(g, cx - r, 0, cx + r, 0, ['#c88a12', '#fff3b0', '#d8a020']);
        g.beginPath();
        for (let i = 0; i < 6; i++) g.lineTo(cx + Math.cos(i * (TAU / 6) + Math.PI / 6) * r * 0.95, cy + Math.sin(i * (TAU / 6) + Math.PI / 6) * r * 0.95);
        g.fill();
        g.fillStyle = '#1a1a2a';
        g.beginPath();
        for (let i = 0; i < 6; i++) g.lineTo(cx + Math.cos(i * (TAU / 6) + Math.PI / 6) * r * 0.55, cy + Math.sin(i * (TAU / 6) + Math.PI / 6) * r * 0.55);
        g.fill();
        circ(g, cx, cy, r * 0.32, rad(g, cx, cy, 1, r * 0.35, ['#e8ffff', '#3af0ff', '#1488a8']));
        for (let i = 0; i < 6; i++) {
          const a = i * (TAU / 6);
          line(g, [[cx + Math.cos(a) * r * 0.58, cy + Math.sin(a) * r * 0.58], [cx + Math.cos(a) * r * 0.85, cy + Math.sin(a) * r * 0.85]], '#ff3ad8', 2);
        }
      },
    },
  };

  Object.entries(MAPS).forEach(([id, m]) => {
    m.paint = (g, lite) => frame(g, lite, m.bg, rnd(7));
    window.HH_MAPS[id] = m;
  });
})();

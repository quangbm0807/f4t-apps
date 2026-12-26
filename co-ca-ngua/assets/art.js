// Drawing for Cờ Cá Ngựa: projection, raft + board, horses, dice. Nothing here knows the network or the DOM ids.
//
// Board plane: a 15 x 15 grid centred on (0,0). Colour 0 owns the quarter x>0,y>0; colour k is the same quarter
// turned k times. V.vr turns the whole board so that my own stable is always the near one.
// Landscape looks at it corner on (45 degrees); portrait keeps it straight, otherwise the horses are too small.
// Rule: a horse is at most one square wide and lower than two rows, so neighbours never cover each other,
// and every effect is painted under the horses.
(function () {
  const PI = Math.PI,
    clamp = v => Math.max(0, Math.min(1, v)),
    lerp = (a, b, t) => a + (b - a) * t;
  const COL = [
    { m: '#e23b4a', l: '#ff8a8a', d: '#a81f35', h: '#6e1430', p: '#ffd9d6' },
    { m: '#2872dc', l: '#76b8ff', d: '#184c9f', h: '#122f6b', p: '#d3e6ff' },
    { m: '#f3ac1c', l: '#ffe07a', d: '#b8720a', h: '#7d4408', p: '#fff0c4' },
    { m: '#1f9d5b', l: '#6fdc9f', d: '#116b3d', h: '#0b4329', p: '#d2f3dd' },
  ];
  const FONT = "'Baloo 2', system-ui, sans-serif";
  // view: size, pixels per square (U), horse unit (A), squash (K), turn (TH), centre, raft thickness, my colour at the front
  const V = { W: 0, H: 0, D: 1, U: 20, A: 14, K: 0.7, TH: 0, CO: 1, SI: 0, OX: 0, OY: 0, TK: 8, vr: 0, port: false, z: 1, px: 0, py: 0, zs: 1 };
  const rot = ([x, y], k) => {
    for (k = ((k % 4) + 4) % 4; k--;) [x, y] = [y, -x];
    return [x, y];
  };
  const seg = [];
  for (let i = 7; i > 0; i--) seg.push([1, i]);
  for (let i = 2; i < 8; i++) seg.push([i, 1]);
  seg.push([7, 0]);
  const PATH = [];
  for (let k = 0; k < 4; k++) seg.forEach(p => PATH.push(rot(p, k)));
  const rank = (c, k) => rot([0, 7 - k], c),
    stall = (c, i) =>
      rot(
        [
          [3.1, 3.1],
          [6.1, 3.1],
          [3.1, 6.1],
          [6.1, 6.1],
        ][i],
        c,
      ),
    door = c => rot([2.45, 6.6], c);
  // where horse i of colour c stands at p
  const spot = (c, i, p) => (p < 0 ? stall(c, i) : p <= 55 ? PATH[(p + 14 * c) % 56] : rank(c, p - 55));
  const slot = c => (c - V.vr + 4) % 4; // 0 near, 1 right, 2 far, 3 left
  function P(x, y, z = 0) {
    const q = V.vr ? rot([x, y], 4 - V.vr) : [x, y];
    return [V.OX + V.U * (q[0] * V.CO - q[1] * V.SI), V.OY + V.U * V.K * (q[0] * V.SI + q[1] * V.CO) - z * V.A];
  }
  function poly(c, pts, f, s, w) {
    c.beginPath();
    pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
    c.closePath();
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.lineJoin = 'round';
      c.stroke();
    }
  }
  const sq = (x0, y0, x1, y1, z = 0) => [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)];
  function rsq(c, x0, y0, x1, y1, r, z, f, s, w) {
    const q = [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ];
    c.beginPath();
    q.forEach((p, i) => {
      const n = q[(i + 1) % 4],
        b = q[(i + 3) % 4],
        t = o => {
          const L = Math.hypot(o[0] - p[0], o[1] - p[1]);
          return P(p[0] + ((o[0] - p[0]) / L) * r, p[1] + ((o[1] - p[1]) / L) * r, z);
        },
        a = t(b),
        e = t(n);
      i ? c.lineTo(...a) : c.moveTo(...a);
      c.quadraticCurveTo(...P(...p, z), ...e);
    });
    c.closePath();
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function disc(c, x, y, z, r, f, s, w) {
    const p = P(x, y, z);
    c.beginPath();
    c.ellipse(p[0], p[1], r * V.U, r * V.U * V.K, 0, 0, 7);
    if (f) {
      c.fillStyle = f;
      c.fill();
    }
    if (s) {
      c.strokeStyle = s;
      c.lineWidth = w;
      c.stroke();
    }
  }
  function sym(c, k, r) {
    c.beginPath();
    if (k == 0) c.arc(0, 0, r, 0, 7);
    else if (k == 1) c.rect(-r * 0.85, -r * 0.85, r * 1.7, r * 1.7);
    else if (k == 2) {
      c.moveTo(0, -r * 1.1);
      c.lineTo(r * 1.1, r * 0.85);
      c.lineTo(-r * 1.1, r * 0.85);
      c.closePath();
    } else {
      c.moveTo(0, -r * 1.25);
      c.lineTo(r, 0);
      c.lineTo(0, r * 1.25);
      c.lineTo(-r, 0);
      c.closePath();
    }
    c.fill();
  }
  function flat(c, x, y, z, a, fn) {
    c.save();
    c.translate(...P(x, y, z));
    c.scale(V.U, V.U * V.K);
    c.rotate(V.TH + a);
    fn(c);
    c.restore();
  }
  const lin = (c, x0, y0, x1, y1, ...s) => {
    const G = c.createLinearGradient(x0, y0, x1, y1);
    s.forEach((q, i) => G.addColorStop(i / (s.length - 1), q));
    return G;
  };
  function lotus(c, x, y, r, fl) {
    c.save();
    c.translate(x, y);
    c.scale(1, 0.62);
    c.fillStyle = '#1b6f7244';
    c.beginPath();
    c.arc(r * 0.1, r * 0.2, r, 0, 7);
    c.fill();
    let G = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    G.addColorStop(0, '#9be08a');
    G.addColorStop(1, '#3f9f63');
    c.fillStyle = G;
    c.beginPath();
    c.moveTo(0, 0);
    c.arc(0, 0, r, 0.5, 0.5 + PI * 2 - 0.42);
    c.closePath();
    c.fill();
    c.strokeStyle = '#ffffff38';
    c.lineWidth = r * 0.035;
    for (let i = 0; i < 8; i++) {
      const a = 0.9 + i * 0.7;
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82);
      c.stroke();
    }
    c.restore();
    if (fl) {
      const s = r * 0.55;
      c.save();
      c.translate(x, y - r * 0.12);
      for (const [n, R, l, a] of [
        [7, 1, 0.42, '#f58fb4'],
        [6, 0.78, 0.36, '#ffb3cc'],
        [4, 0.5, 0.28, '#ffd9e5'],
      ])
        for (let i = 0; i < n; i++) {
          const w = PI + (PI * (i + 0.5)) / n;
          c.save();
          c.rotate(w + PI / 2);
          c.fillStyle = lin(c, 0, 0, 0, -s * R * 1.3, '#fff0f4', a);
          c.beginPath();
          c.moveTo(0, s * 0.2);
          c.quadraticCurveTo(s * l, -s * R * 0.5, 0, -s * R * 1.3);
          c.quadraticCurveTo(-s * l, -s * R * 0.5, 0, s * 0.2);
          c.fill();
          c.restore();
        }
      c.fillStyle = '#ffd54a';
      c.beginPath();
      c.ellipse(0, -s * 0.05, s * 0.24, s * 0.15, 0, 0, 7);
      c.fill();
      c.restore();
    }
  }
  // the camera: everything is laid out for zoom 1, then drawn through this
  const cam = c => c.setTransform(V.D * V.z, 0, 0, V.D * V.z, V.D * V.px, V.D * V.py);
  // the still layer: water, raft, squares. Painted once per size / turn of the board / zoom
  // (always the whole view, res pixels per unit: the page moves it with a CSS transform).
  function background(cv, res = V.D) {
    const c = cv.getContext('2d'),
      { W, H, U, A, TK, OX, OY, port } = V;
    c.setTransform(res, 0, 0, res, 0, 0);
    let G = c.createRadialGradient(OX, OY * 0.8, 40, OX, OY, Math.max(W, H) * 0.72);
    G.addColorStop(0, '#8fe0d3');
    G.addColorStop(0.55, '#4db8b3');
    G.addColorStop(1, '#27858f');
    c.fillStyle = G;
    c.fillRect(0, 0, W, H);
    c.strokeStyle = '#ffffff26';
    c.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const x = (i * 197) % W,
        y = (i * 131) % H,
        w = 18 + ((i * 7) % 34);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + w / 2, y - 4, x + w, y);
      c.stroke();
    }
    const L = port
      ? [
          [W * 0.1, OY - U * 9.6, 20, 1],
          [W * 0.9, OY - U * 9.2, 15, 0],
          [W * 0.06, OY + U * 9.6, 17, 0],
          [W * 0.93, OY + U * 9.7, 20, 1],
        ]
      : [
          [W * 0.05, H * 0.36, 34, 0],
          [W * 0.115, H * 0.29, 42, 1],
          [W * 0.045, H * 0.62, 40, 1],
          [W * 0.12, H * 0.67, 27, 0],
          [W * 0.95, H * 0.44, 36, 1],
          [W * 0.9, H * 0.37, 24, 0],
          [W * 0.27, H * 0.07, 26, 0],
          [W * 0.33, H * 0.05, 18, 0],
          [W * 0.71, H * 0.06, 28, 1],
          [W * 0.32, H * 0.95, 30, 1],
          [W * 0.27, H * 0.9, 20, 0],
          [W * 0.7, H * 0.95, 26, 0],
        ];
    for (const l of L) lotus(c, ...l);
    // bè gỗ
    const e = 8;
    for (let i = 6; i--;) {
      c.globalAlpha = 0.07;
      poly(
        c,
        sq(-e - i * 0.09, -e - i * 0.09, e + i * 0.09, e + i * 0.09).map(p => [p[0], p[1] + TK * 1.5]),
        '#0d4a55',
      );
    }
    c.globalAlpha = 1;
    for (let z = TK; z > 0; z -= 1) {
      c.save();
      c.translate(0, z);
      rsq(c, -e, -e, e, e, 0.8, 0, z > TK * 0.55 ? '#8a5029' : '#a9683a');
      c.restore();
    }
    {
      const k0 = V.vr;
      V.vr = 0;
      const a = P(-e, -e),
        b = P(e, e);
      V.vr = k0;
      rsq(c, -e, -e, e, e, 0.8, 0, lin(c, a[0], a[1], b[0], b[1], '#f3c88f', '#dc9f61'));
      rsq(c, -e + 0.1, -e + 0.1, e - 0.1, e - 0.1, 0.75, 0, null, '#ffe6bd', A * 0.06);
      rsq(c, -7.68, -7.68, 7.68, 7.68, 0.6, 0, '#fff4dc');
    }
    for (let k = 0; k < 4; k++) {
      const C = COL[k],
        B = (a, b, q, w, r, z, f, s, l) => {
          const m = rot([a, b], k),
            n = rot([q, w], k);
          rsq(c, Math.min(m[0], n[0]), Math.min(m[1], n[1]), Math.max(m[0], n[0]), Math.max(m[1], n[1]), r, z, f, s, l);
        };
      B(1.66, 1.66, 7.56, 7.56, 0.6, -0.1, C.d);
      B(1.66, 1.66, 7.56, 7.56, 0.6, 0, C.m);
      B(1.92, 1.92, 7.3, 7.3, 0.45, 0, C.p);
      c.save();
      c.globalAlpha = 0.55;
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 4; j++) if ((i + j) % 2) B(1.92 + i * 1.345, 1.92 + j * 1.345, 1.92 + (i + 1) * 1.345, 1.92 + (j + 1) * 1.345, 0.2, 0, '#ffffff');
      c.restore();
      const ce = rot([4.6, 4.6], k);
      disc(c, ...ce, 0, 0.95, C.l + '66');
      flat(c, ...ce, 0, -V.TH, c => {
        c.fillStyle = '#ffffffcc';
        sym(c, k, 0.42);
      });
      for (let i = 0; i < 4; i++) {
        const s = stall(k, i);
        disc(c, ...s, -0.03, 0.6, C.d + '55');
        disc(c, ...s, 0.02, 0.56, '#fffdf6', C.m, A * 0.08);
      }
    }
    PATH.forEach((p, i) => {
      const s = i % 14 == 0,
        ga = i % 14 == 13,
        k = s ? i / 14 : ((i + 1) / 14) % 4,
        C = COL[k];
      disc(c, p[0], p[1], -0.09, 0.44, s || ga ? C.d : '#d9b98b');
      disc(c, p[0], p[1], 0.02, 0.44, s || ga ? C.m : '#ffffff', s || ga ? C.l : '#efd9b4', A * 0.05);
      if (s)
        flat(c, p[0], p[1], 0.02, -V.TH, c => {
          c.fillStyle = '#fff';
          sym(c, k, 0.18);
        });
      if (ga) {
        const r = rank(k, 1),
          v = rot([r[0] - p[0], r[1] - p[1]], 4 - V.vr);
        flat(c, p[0], p[1], 0.02, Math.atan2(v[1], v[0]) + PI / 2, c => {
          c.fillStyle = '#fff';
          c.beginPath();
          for (const q of [
            [0, -0.26],
            [0.24, 0.03],
            [0.09, 0.03],
            [0.09, 0.25],
            [-0.09, 0.25],
            [-0.09, 0.03],
            [-0.24, 0.03],
          ])
            c.lineTo(...q);
          c.fill();
        });
      }
    });
    for (let k = 0; k < 4; k++)
      for (let r = 1; r < 7; r++) {
        const [x, y] = rank(k, r),
          C = COL[k];
        rsq(c, x - 0.45, y - 0.45, x + 0.45, y + 0.45, 0.16, -0.09, C.d);
        rsq(c, x - 0.45, y - 0.45, x + 0.45, y + 0.45, 0.16, 0.02, C.m, C.l, A * 0.05);
        num(c, r, x, y, '#fff');
      }
    rsq(c, -0.47, -0.47, 0.47, 0.47, 0.16, -0.09, '#c5830f');
    rsq(c, -0.47, -0.47, 0.47, 0.47, 0.16, 0.02, '#ffd54a', '#fff0b0', A * 0.05);
    flat(c, 0, 0, 0.02, -V.TH, c => {
      c.fillStyle = '#fff';
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * PI) / 5 - PI / 2,
          R = i % 2 ? 0.15 : 0.34;
        c.lineTo(Math.cos(a) * R, Math.sin(a) * R);
      }
      c.fill();
    });
  }
  function num(c, n, x, y, f) {
    const p = P(x, y, 0.02);
    c.fillStyle = f;
    c.font = `800 ${V.A * 0.72}px ${FONT}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.save();
    c.translate(p[0], p[1]);
    c.scale(1, 0.8);
    c.fillText(n, 0, V.A * 0.05);
    c.restore();
  }

  // ---- a horse in a 100 x 136 box, hooves at (50,130)
  function drawHorse(c, k, back, pose) {
    const C = COL[k],
      ol = C.h;
    c.lineJoin = c.lineCap = 'round';
    const fill = (x0, y0, r) => {
      const G = c.createRadialGradient(x0, y0, 2, x0, y0, r);
      G.addColorStop(0, C.l);
      G.addColorStop(0.5, C.m);
      G.addColorStop(1, C.d);
      return G;
    };
    const sh = (path, f, w = 3) => {
      c.beginPath();
      path();
      c.fillStyle = f;
      c.fill();
      c.strokeStyle = ol;
      c.lineWidth = w;
      c.stroke();
    };
    const leg = (x, y, dx, dy, w = 14) => {
      for (const [q, s] of [
        [w + 5, ol],
        [w, C.m],
      ]) {
        c.strokeStyle = s;
        c.lineWidth = q;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + dx, y + dy);
        c.stroke();
      }
      c.strokeStyle = ol;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(x + dx * 0.8, y + dy * 0.8);
      c.lineTo(x + dx, y + dy);
      c.stroke();
    };
    const hop = pose == 'hop',
      rear = pose == 'rear',
      kick = pose == 'kick',
      blink = pose == 'blink' || pose == 'happy',
      dz = pose == 'dizzy';
    const tail = (x, y, s) =>
      sh(
        () => {
          c.moveTo(x, y);
          c.bezierCurveTo(x + s * 16, y - 8, x + s * 20, y + 14, x + s * 13, y + (hop ? 16 : 32));
          c.bezierCurveTo(x + s * 5, y + 28, x + s * 4, y + 16, x - s * 3, y + 12);
          c.closePath();
        },
        C.h,
        2,
      );
    if (!back) {
      tail(25, 84, -1);
      if (kick) {
        leg(26, 100, -15, -2, 12);
        leg(34, 106, -16, 9, 12);
      } else if (hop) {
        leg(27, 110, -9, 8, 11);
        leg(48, 114, -6, 10, 11);
      } else {
        leg(26, 110, 0, 11, 11);
        leg(45, 112, 0, 10, 11);
      }
      sh(() => c.ellipse(46, 95, 29, 22, -0.12, 0, 7), fill(38, 80, 46));
      c.save();
      c.beginPath();
      c.ellipse(46, 95, 27.5, 20.5, -0.12, 0, 7);
      c.clip();
      sh(
        () => {
          c.moveTo(18, 74);
          c.lineTo(41, 72);
          c.lineTo(42, 107);
          c.lineTo(18, 108);
          c.closePath();
        },
        '#fffdf6',
        2,
      );
      c.fillStyle = C.d;
      c.save();
      c.translate(30.5, 92);
      sym(c, k, 6.6);
      c.restore();
      c.restore();
      if (hop) {
        leg(56, 112, 7, 9);
        leg(74, 107, 10, 6);
      } else if (rear) {
        leg(58, 102, 12, -4);
        leg(74, 98, 13, -7);
      } else {
        leg(53, 114, 0, 10);
        leg(72, 111, 0, 11);
      }
      // cổ, bờm, đầu
      sh(
        () => {
          c.moveTo(38, 42);
          c.bezierCurveTo(20, 46, 18, 66, 25, 72);
          c.bezierCurveTo(20, 82, 34, 90, 42, 84);
          c.lineTo(56, 58);
          c.closePath();
        },
        C.h,
        2,
      );
      sh(() => {
        c.moveTo(37, 28);
        c.quadraticCurveTo(29, 10, 37, 5);
        c.quadraticCurveTo(50, 8, 52, 20);
      }, C.m);
      sh(() => {
        c.moveTo(70, 18);
        c.quadraticCurveTo(75, 4, 85, 4);
        c.quadraticCurveTo(91, 14, 83, 29);
      }, C.m);
      c.fillStyle = '#ffc9b8';
      for (const [x, y, r] of [
        [41, 15, -0.35],
        [81, 14, 0.4],
      ]) {
        c.beginPath();
        c.ellipse(x, y, 3.6, 6.5, r, 0, 7);
        c.fill();
      }
      sh(() => c.ellipse(60, 48, 34, 32, 0, 0, 7), fill(50, 32, 56));
      sh(() => c.ellipse(67, 66, 23.5, 15.5, 0.05, 0, 7), lin(c, 0, 50, 0, 82, '#fff7ea', '#ffdcbc'), 2.4);
      c.fillStyle = '#fff3e4';
      c.beginPath();
      c.moveTo(62, 18);
      c.quadraticCurveTo(72, 34, 66, 54);
      c.lineTo(60, 54);
      c.quadraticCurveTo(56, 34, 62, 18);
      c.fill();
      c.fillStyle = ol;
      for (const x of [60, 75]) {
        c.beginPath();
        c.ellipse(x, 63, 2, 2.7, 0, 0, 7);
        c.fill();
      }
      c.strokeStyle = ol;
      c.lineWidth = 2.4;
      c.beginPath();
      c.arc(68, 68, 7, 0.35, PI - 0.35);
      c.stroke();
      c.fillStyle = '#ff7d7d66';
      for (const x of [36, 88]) {
        c.beginPath();
        c.ellipse(x, 59, 5.5, 3.8, 0, 0, 7);
        c.fill();
      }
      if (dz) {
        c.lineWidth = 3.4;
        for (const x of [43, 82]) {
          c.beginPath();
          c.moveTo(x - 5, 39);
          c.lineTo(x + 5, 49);
          c.moveTo(x + 5, 39);
          c.lineTo(x - 5, 49);
          c.stroke();
        }
      } else if (blink) {
        c.lineWidth = 3.6;
        for (const x of [43, 82]) {
          c.beginPath();
          c.arc(x, 48, 6, PI * 1.12, PI * 1.88);
          c.stroke();
        }
      } else
        for (const x of [43, 82]) {
          c.fillStyle = '#fff';
          c.beginPath();
          c.ellipse(x, 44, 8, 10, 0, 0, 7);
          c.fill();
          c.fillStyle = '#22161d';
          c.beginPath();
          c.ellipse(x + 1.2, 45.5, 5.9, 7.8, 0, 0, 7);
          c.fill();
          c.fillStyle = '#fff';
          c.beginPath();
          c.arc(x + 3.2, 41.5, 2.7, 0, 7);
          c.arc(x - 0.6, 49, 1.4, 0, 7);
          c.fill();
        }
      sh(
        () => {
          c.moveTo(38, 27);
          c.bezierCurveTo(42, 9, 68, 5, 74, 17);
          c.bezierCurveTo(76, 25, 71, 29, 68, 30);
          c.bezierCurveTo(66, 24, 61, 23, 58, 24);
          c.bezierCurveTo(59, 30, 52, 33, 50, 31);
          c.bezierCurveTo(50, 28, 42, 26, 38, 27);
        },
        C.h,
        2,
      );
    } else {
      if (hop) {
        leg(66, 104, 9, 6, 11);
        leg(47, 106, 8, 8, 11);
      } else {
        leg(68, 106, 0, 13, 11);
        leg(50, 108, 0, 12, 11);
      }
      sh(() => {
        c.moveTo(36, 28);
        c.quadraticCurveTo(29, 10, 38, 5);
        c.quadraticCurveTo(49, 8, 52, 20);
      }, C.m);
      sh(() => {
        c.moveTo(70, 18);
        c.quadraticCurveTo(76, 4, 86, 5);
        c.quadraticCurveTo(91, 14, 83, 29);
      }, C.m);
      sh(() => c.ellipse(83, 60, 11, 12, 0, 0, 7), '#ffe6cc', 2.4);
      sh(() => c.ellipse(60, 46, 33, 31, 0, 0, 7), fill(50, 30, 56));
      sh(
        () => {
          c.moveTo(60, 8);
          c.bezierCurveTo(38, 12, 42, 34, 44, 48);
          c.bezierCurveTo(34, 60, 38, 74, 46, 82);
          c.bezierCurveTo(60, 84, 70, 74, 68, 62);
          c.bezierCurveTo(78, 50, 76, 14, 60, 8);
        },
        C.h,
        2,
      );
      if (kick) {
        leg(36, 98, -14, 17, 15);
        leg(56, 102, -9, 21, 15);
      } else if (hop) {
        leg(30, 110, -7, 9);
        leg(50, 115, -5, 9);
      } else {
        leg(31, 113, 0, 11);
        leg(52, 115, 0, 9);
      }
      sh(() => c.ellipse(45, 92, 29, 24, 0.08, 0, 7), fill(36, 78, 48));
      c.save();
      c.beginPath();
      c.ellipse(45, 92, 27.5, 22.5, 0.08, 0, 7);
      c.clip();
      sh(
        () => {
          c.moveTo(52, 60);
          c.lineTo(82, 66);
          c.lineTo(80, 102);
          c.lineTo(54, 96);
          c.closePath();
        },
        '#fffdf6',
        2,
      );
      c.fillStyle = C.d;
      c.save();
      c.translate(63, 86);
      sym(c, k, 5.6);
      c.restore();
      c.restore();
      sh(
        () => {
          const s = kick ? -1 : 1;
          c.moveTo(34, 82);
          c.bezierCurveTo(kick ? 14 : 26, kick ? 66 : 88, kick ? 6 : 18, kick ? 72 : 102, kick ? 10 : 25, kick ? 92 : 117);
          c.bezierCurveTo(26, kick ? 90 : 113, 36, kick ? 92 : 106, 42, 84);
          c.closePath();
        },
        C.h,
        2,
      );
    }
  }
  const SP = {};
  let spA = 0;
  function sprite(k, b, p) {
    const a = V.A * V.D * V.zs; // zs: the zoom once it has settled
    if (spA !== a) {
      spA = a;
      for (const i in SP) delete SP[i];
    }
    const id = k + '|' + b + '|' + p;
    if (SP[id]) return SP[id];
    const s = Math.min(3, a * 0.0098 * 1.6),
      o = document.createElement('canvas');
    o.width = Math.ceil(140 * s);
    o.height = Math.ceil(160 * s);
    const c = o.getContext('2d');
    c.scale(s, s);
    c.translate(20, 16);
    drawHorse(c, k, b, p);
    return (SP[id] = o);
  }
  // a picture of a horse for the panels
  function portrait(k, p = 'idle', px = 64) {
    const o = document.createElement('canvas');
    o.width = px * 2;
    o.height = px * 2;
    const c = o.getContext('2d'),
      s = (px * 2) / 140;
    c.scale(s, s);
    c.translate(20, 2);
    drawHorse(c, k, false, p);
    return o.toDataURL();
  }
  const HU = () => V.A * 0.0098; // 100 units = 0.98 of a horse unit
  function hbox(h) {
    const [X, Y] = P(h.x, h.y),
      s = HU() * (h.s ?? 1);
    return [X - 47 * s + (h.ox || 0), Y - (h.z || 0) * V.A - 124 * s + (h.oy || 0), X + 47 * s + (h.ox || 0), Y - (h.z || 0) * V.A + 4 * s + (h.oy || 0)];
  }
  // h: { k colour, x, y, z height, d heading on the board (0 +x, 1 -y, 2 -x, 3 +y), s size, sq squash, r turn, p pose, crown }
  // standing still (rest) it always shows its face
  function horse(g, h, t) {
    const A = V.A,
      z = h.z || 0,
      s = HU() * (h.s ?? 1);
    if (s <= 0) return;
    const [X, Y] = P(h.x, h.y),
      X1 = X + (h.ox || 0),
      Y1 = Y + (h.oy || 0);
    g.fillStyle = '#4a2a2038';
    g.beginPath();
    g.ellipse(X1, Y1, A * 0.42 * (h.s ?? 1), A * 0.42 * V.K * (h.s ?? 1), 0, 0, 7);
    g.fill();
    const ph = h.x * 1.7 + h.y * 2.3,
      br = Math.sin(t * 2.6 + ph) * 0.014;
    let p = h.p || 'idle';
    if (p == 'idle' && (t + ph * 0.37 + 20) % 3.1 < 0.12) p = 'blink';
    let d = (h.d - V.vr + 4) % 4;
    if (h.rest) d = d == 1 ? 0 : d == 2 ? 3 : d;
    const b = d == 1 || d == 2,
      fl = d == 2 || d == 3 ? -1 : 1;
    g.save();
    g.translate(X1, Y1 - z * A + A * 0.06);
    if (h.r) {
      g.translate(0, -62 * s);
      g.rotate(h.r);
      g.translate(0, 62 * s);
    }
    g.scale(fl * s * (1 + (h.sq || 0) - br), s * (1 - (h.sq || 0) + br));
    if (p == 'blink' && b) p = 'idle';
    g.drawImage(sprite(h.k, b, p), -70, -146, 140, 160);
    if (h.crown) {
      g.translate(10, -118 - (1 - h.crown) * 30);
      g.globalAlpha = h.crown;
      g.beginPath();
      for (const q of [
        [-15, 6],
        [-18, -11],
        [-7, -3],
        [0, -16],
        [7, -3],
        [18, -11],
        [15, 6],
      ])
        g.lineTo(...q);
      g.closePath();
      g.fillStyle = '#ffd54a';
      g.fill();
      g.strokeStyle = '#a4660a';
      g.lineWidth = 2.6;
      g.lineJoin = 'round';
      g.stroke();
    }
    g.restore();
  }

  // ---- dice: real 3D cubes projected onto a flat canvas, in their own tray beside the board
  const mul = (a, b) => a.map((r, i) => r.map((_, j) => a[i][0] * b[0][j] + a[i][1] * b[1][j] + a[i][2] * b[2][j]));
  const RX = a => [
      [1, 0, 0],
      [0, Math.cos(a), -Math.sin(a)],
      [0, Math.sin(a), Math.cos(a)],
    ],
    RY = a => [
      [Math.cos(a), 0, Math.sin(a)],
      [0, 1, 0],
      [-Math.sin(a), 0, Math.cos(a)],
    ],
    RZ = a => [
      [Math.cos(a), -Math.sin(a), 0],
      [Math.sin(a), Math.cos(a), 0],
      [0, 0, 1],
    ];
  const UP = { 1: RZ(0), 6: RX(PI), 2: RX(PI / 2), 5: RX(-PI / 2), 3: RY(-PI / 2), 4: RY(PI / 2) };
  const PIP = {
    1: [[0, 0]],
    2: [
      [-1, -1],
      [1, 1],
    ],
    3: [
      [-1, -1],
      [0, 0],
      [1, 1],
    ],
    4: [
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
    ],
    5: [
      [-1, -1],
      [1, 1],
      [-1, 1],
      [1, -1],
      [0, 0],
    ],
    6: [
      [-1, -1],
      [-1, 0],
      [-1, 1],
      [1, -1],
      [1, 0],
      [1, 1],
    ],
  };
  const FACE = [
    [1, [0, 0, 1], [1, 0, 0], [0, 1, 0]],
    [6, [0, 0, -1], [1, 0, 0], [0, 1, 0]],
    [2, [0, 1, 0], [1, 0, 0], [0, 0, 1]],
    [5, [0, -1, 0], [1, 0, 0], [0, 0, 1]],
    [3, [1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [4, [-1, 0, 0], [0, 1, 0], [0, 0, 1]],
  ];
  const SP_ = 0.79,
    CP = 0.61; // nhìn xuống dốc hơn để mặt trên rõ
  function die(c, X, Y, z, M, R, glow) {
    const ap = v => M.map(r => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]),
      pr = v => [(v[0] - v[1]) * 0.707 * R, ((v[0] + v[1]) * 0.707 * SP_ - v[2] * CP) * R];
    c.fillStyle = '#5b2c1444';
    c.beginPath();
    c.ellipse(X, Y + R * 0.35, (R * 1.2) / (1 + z * 0.012), (R * 0.8) / (1 + z * 0.012), 0, 0, 7);
    c.fill();
    if (glow) {
      c.strokeStyle = '#ffd54a';
      c.lineWidth = 4;
      c.beginPath();
      c.ellipse(X, Y + R * 0.3, R * (1.24 + glow * 0.05), R * (0.98 + glow * 0.05), 0, 0, 7);
      c.stroke();
    }
    c.save();
    c.translate(X, Y - z);
    const vis = [];
    for (const [n, N, a, b] of FACE) {
      const w = ap(N),
        f = (w[0] + w[1]) * 0.707 * CP + w[2] * SP_;
      if (f > 0.01) vis.push([n, w, ap(a), ap(b)]);
    }
    const quad = (w, u, v, s) =>
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([a, b]) => pr([0, 1, 2].map(i => (w[i] + u[i] * a * s + v[i] * b * s) * 0.74)));
    c.lineJoin = 'round';
    for (const [, w, u, v] of vis) poly(c, quad(w, u, v, 0.86), '#c9a98c', '#c9a98c', R * 0.26);
    for (const [n, w, u, v] of vis) {
      const q = Math.round(lerp(205, 255, clamp(0.35 + w[2] * 0.5 + w[1] * 0.22))),
        f = `rgb(${q},${q - 4},${q - 13})`;
      poly(c, quad(w, u, v, 0.84), f, f, R * 0.2);
      const o = pr(w.map(x => x * 0.76)),
        a = pr(u),
        b = pr(v);
      c.save();
      c.transform(a[0], a[1], b[0], b[1], o[0], o[1]);
      c.fillStyle = n == 1 || n == 4 ? '#e23b4a' : '#33252b';
      for (const [i, j] of PIP[n]) {
        c.beginPath();
        c.arc(i * 0.38, j * 0.38, n == 1 ? 0.22 : 0.14, 0, 7);
        c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  const SHAKE = 0.35,
    THROW = 1; // seconds
  // t < 0: held and shaken; 0..SHAKE a short shake, then the throw; the faces shown at the end are n[]
  function tray(cv, t, n, seed) {
    const D = V.D,
      w = cv.width / D,
      h = cv.height / D,
      c = cv.getContext('2d');
    c.setTransform(D, 0, 0, D, 0, 0);
    c.fillStyle = lin(c, 0, 0, 0, h, '#2f9a62', '#46b878');
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#0c4a2c2e';
    c.fillRect(0, 0, w, h * 0.06);
    if (!n) return;
    const one = n.length == 1,
      R = Math.min(h * 0.29, w * 0.15),
      T = clamp((t - SHAKE) / THROW),
      sk = t < SHAKE ? 1 : 0,
      lucky = one ? n[0] == 1 || n[0] == 6 : n[0] == n[1] || (n[0] * n[1] == 6 && n[0] + n[1] == 7),
      w1 = 1 + ((seed * 7) % 5) * 0.12;
    n.forEach((v, i) => {
      const s = one ? 0 : i ? -1 : 1,
        q = i ? -1 : 1,
        e = 1 - (1 - T) ** 2.6,
        r = (1 - e) * 8 * w1,
        b = T < 0.42 ? 1 - (T / 0.42) ** 2 : T < 0.72 ? 0.42 * (1 - ((T - 0.57) / 0.15) ** 2) : T < 0.92 ? 0.12 * (1 - ((T - 0.82) / 0.1) ** 2) : 0,
        tt = t + 10;
      const M = mul(RZ(0.785 * 0.42 * q + (r + sk * tt * 8) * q), mul(RX(r * 1.25 + sk * tt * 10), mul(RY(r * 0.8 * q + sk * tt * 6), UP[v])));
      die(
        c,
        w * (0.5 - s * 0.215) + sk * Math.sin(tt * 37 + i) * w * 0.012 + (1 - e) * (sk ? 0 : s * 4),
        h * 0.55 + sk * Math.cos(tt * 41 + i) * h * 0.025,
        sk ? Math.abs(Math.sin(tt * 15 + i)) * h * 0.1 : Math.max(0, b) * h * 0.24,
        M,
        R,
        lucky && T >= 1 ? 0.5 + 0.5 * Math.sin(t * 8) : 0,
      );
    });
  }

  // ---- effects, always under the horses
  function puff(g, x, y, a, col, k = 1) {
    if (a < 0 || a > 0.5) return;
    const f = a / 0.5;
    for (let i = 0; i < 8; i++) {
      const w = i * 0.785 + 0.3,
        R = (0.35 + f * 0.6) * k,
        p = P(x + Math.cos(w) * R, y + Math.sin(w) * R, 0.05);
      g.globalAlpha = (1 - f) * 0.9;
      g.fillStyle = col;
      g.beginPath();
      g.arc(...p, V.A * 0.17 * k * (1 - f * 0.5), 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  function ring(g, x, y, a, col, k = 1) {
    if (a < 0 || a > 0.6) return;
    const f = 1 - (1 - a / 0.6) ** 2;
    g.globalAlpha = 1 - f;
    disc(g, x, y, 0.03, 0.4 + f * 1.3 * k, null, col, V.A * 0.26 * (1 - f) + 1);
    g.globalAlpha = 1;
  }
  function burst(g, x, y, a) {
    if (a < 0 || a > 0.34) return;
    const f = a / 0.34,
      [X, Y] = P(x, y, 0.2);
    g.globalAlpha = 1 - f * f;
    g.beginPath();
    for (let i = 0; i < 24; i++) {
      const R = V.A * (i % 2 ? 0.7 : 1.55) * (0.7 + f * 0.7);
      g.lineTo(X + Math.cos((i * PI) / 12) * R, Y + Math.sin((i * PI) / 12) * R * 0.8);
    }
    g.closePath();
    g.fillStyle = '#fff1a0';
    g.fill();
    g.strokeStyle = '#ff7a3d';
    g.lineWidth = V.A * 0.12;
    g.stroke();
    g.globalAlpha = 1;
  }
  function fence(g, k, o) {
    const C = COL[k],
      a = rot([1.79, 6.1], k),
      b = rot([1.79, 7.3], k),
      hz = 0.46 * (1 - o);
    if (o < 0.95)
      for (const [w, q] of [
        [0.17, C.h],
        [0.1, C.l],
      ])
        for (const e of [0.35, 0.75]) {
          g.lineCap = 'round';
          g.strokeStyle = q;
          g.lineWidth = V.A * w;
          g.beginPath();
          g.moveTo(...P(...a, hz * e));
          g.lineTo(...P(...b, hz * e));
          g.stroke();
        }
    for (let i = 0; i < 4; i++) {
      const f = i / 3,
        x = lerp(a[0], b[0], f),
        y = lerp(a[1], b[1], f),
        z = hz;
      g.lineCap = 'round';
      const p = P(x, y),
        q = P(x, y, z);
      g.strokeStyle = C.h;
      g.lineWidth = V.A * 0.17;
      g.beginPath();
      g.moveTo(...p);
      g.lineTo(...q);
      g.stroke();
      g.strokeStyle = '#fffdf6';
      g.lineWidth = V.A * 0.1;
      g.stroke();
    }
  }

  window.CN_ART = {
    UP,
    FACE,
    V,
    COL,
    FONT,
    PATH,
    rot,
    rank,
    stall,
    door,
    spot,
    slot,
    P,
    poly,
    disc,
    rsq,
    num,
    lin,
    cam,
    background,
    horse,
    hbox,
    portrait,
    tray,
    puff,
    ring,
    burst,
    fence,
    SHAKE,
    THROW,
    clamp,
    lerp,
    PI,
  };
})();

// Pixel Fishing art: smooth canvas 2D painting (no pixel art, no WebGL). The static scene (sky, hills,
// trees, their soft reflection, the dock) is painted once per (size, time of day, weather) into an
// offscreen canvas; each frame only draws what moves. Fish and players are paths, cached as sprites.
(function () {
  const TAU = Math.PI * 2;
  const mkCanvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w));
    c.height = Math.max(1, Math.round(h));
    return c;
  };
  const lin = (c, y0, y1, stops) => {
    const g = c.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  };
  const rad = (c, x, y, r, stops) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    return g;
  };
  function ell(c, x, y, rx, ry, fill, stroke, lw) {
    c.beginPath();
    c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = lw || 1;
      c.stroke();
    }
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  const hex = h => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16, (n >> 8) & 255, n & 255];
  };
  const shade = (h, f) => {
    const [r, g, b] = hex(h);
    const m = v => Math.max(0, Math.min(255, Math.round(f < 1 ? v * f : v + (255 - v) * (f - 1))));
    return `rgb(${m(r)},${m(g)},${m(b)})`;
  };
  const rgba = (h, a) => {
    const [r, g, b] = hex(h);
    return `rgba(${r},${g},${b},${a})`;
  };
  // seeded random so the same scene is painted the same way every time
  function rng(seed) {
    let s = seed % 2147483647 || 7;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }

  // ---------------------------------------------------------------- soft sprites (glows, flakes)
  const glowCache = {};
  function glow(col, size = 64) {
    const k = `${col}|${size}`;
    if (glowCache[k]) return glowCache[k];
    const c = mkCanvas(size, size);
    const g = c.getContext('2d');
    g.fillStyle = rad(g, size / 2, size / 2, size / 2, [[0, rgba(col, 0.9)], [0.25, rgba(col, 0.45)], [1, rgba(col, 0)]]);
    g.fillRect(0, 0, size, size);
    return (glowCache[k] = c);
  }

  function star4(c, x, y, r, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + r * 0.15, y - r * 0.15, x + r, y);
    c.quadraticCurveTo(x + r * 0.15, y + r * 0.15, x, y + r);
    c.quadraticCurveTo(x - r * 0.15, y + r * 0.15, x - r, y);
    c.quadraticCurveTo(x - r * 0.15, y - r * 0.15, x, y - r);
    c.fill();
  }
  function flake(c, x, y, r) {
    c.strokeStyle = '#ffffff';
    c.lineWidth = Math.max(0.8, r * 0.18);
    c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3;
      c.moveTo(x - Math.cos(a) * r, y - Math.sin(a) * r);
      c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    c.stroke();
  }

  // ---------------------------------------------------------------- fish
  // the legends, monsters and other one-of-a-kind fish are painted in beasts.js (sp.art), extras on top of any fish by sp.fx
  const BEASTS = window.PFBeasts({ glow, star4, flake, rgba, shade });
  const N = window.PFNap({ ell, rr, lin, rad, shade, star4, mkCanvas, glow }); // who turns up while a player sleeps (nap.js)
  function fishPath(c, L, H) {
    c.beginPath();
    c.moveTo(-L * 0.5, 0);
    c.bezierCurveTo(-L * 0.42, -H * 0.62, L * 0.18, -H * 0.62, L * 0.38, -H * 0.08);
    c.lineTo(L * 0.38, H * 0.08);
    c.bezierCurveTo(L * 0.18, H * 0.6, -L * 0.42, H * 0.6, -L * 0.5, 0);
    c.closePath();
  }
  function rayFish(c, sp, L, sil) {
    const W = L * 0.5;
    c.beginPath();
    c.moveTo(-L * 0.42, 0);
    c.quadraticCurveTo(-L * 0.1, -W * 1.05, L * 0.18, -W * 0.15);
    c.lineTo(L * 0.22, 0);
    c.lineTo(L * 0.18, W * 0.15);
    c.quadraticCurveTo(-L * 0.1, W * 1.05, -L * 0.42, 0);
    c.closePath();
    if (sil) {
      c.fillStyle = sil;
      c.fill();
    } else {
      const g = c.createRadialGradient(-L * 0.1, 0, 0, -L * 0.1, 0, L * 0.5);
      g.addColorStop(0, sp.belly);
      g.addColorStop(0.45, sp.body);
      g.addColorStop(1, sp.top);
      c.fillStyle = g;
      c.fill();
      c.strokeStyle = rgba(sp.fin, 0.8);
      c.lineWidth = L * 0.02;
      c.stroke();
      c.fillStyle = rgba(sp.fin, 0.55);
      [[-0.05, -0.2], [0.02, 0.18], [-0.16, 0.05], [0.1, -0.05]].forEach(([a, b]) => ell(c, L * a, W * b * 2, L * 0.025, L * 0.025, rgba(sp.fin, 0.7)));
    }
    c.strokeStyle = sil || sp.top;
    c.lineWidth = L * 0.018;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(L * 0.2, 0);
    c.quadraticCurveTo(L * 0.45, L * 0.02, L * 0.62, -L * 0.04);
    c.stroke();
    if (sil) return;
    ell(c, -L * 0.3, -W * 0.12, L * 0.03, L * 0.03, '#fff');
    ell(c, -L * 0.3, W * 0.12, L * 0.03, L * 0.03, '#fff');
    ell(c, -L * 0.31, -W * 0.12, L * 0.017, L * 0.017, '#141a33');
    ell(c, -L * 0.31, W * 0.12, L * 0.017, L * 0.017, '#141a33');
  }
  // a whale seen from the side: blunt head, long smiling mouth, long flipper, flukes raised behind.
  // sp.orca adds the killer-whale marks and tall fin, sp.barn the barnacles of the Whale Lord.
  function whaleFish(c, sp, L, sil, baseA) {
    const H = L * (sp.h || 0.34);
    const body = () => {
      c.beginPath();
      c.moveTo(-L * 0.5, H * 0.02);
      c.bezierCurveTo(-L * 0.5, -H * 0.42, -L * 0.34, -H * 0.56, -L * 0.1, -H * 0.54);
      c.bezierCurveTo(L * 0.14, -H * 0.52, L * 0.3, -H * 0.3, L * 0.42, -H * 0.36);
      c.lineTo(L * 0.45, -H * 0.2);
      c.bezierCurveTo(L * 0.32, -H * 0.02, L * 0.2, H * 0.36, -L * 0.08, H * 0.5);
      c.bezierCurveTo(-L * 0.3, H * 0.58, -L * 0.48, H * 0.42, -L * 0.5, H * 0.02);
      c.closePath();
    };
    const flukes = () => {
      c.beginPath();
      c.moveTo(L * 0.42, -H * 0.3);
      c.quadraticCurveTo(L * 0.36, -H * 0.5, L * 0.27, -H * 0.82);
      c.quadraticCurveTo(L * 0.39, -H * 0.72, L * 0.47, -H * 0.6);
      c.quadraticCurveTo(L * 0.56, -H * 0.76, L * 0.68, -H * 0.8);
      c.quadraticCurveTo(L * 0.56, -H * 0.46, L * 0.46, -H * 0.2);
      c.closePath();
    };
    const flipper = () => {
      c.beginPath();
      c.moveTo(-L * 0.2, H * 0.3);
      c.quadraticCurveTo(-L * 0.12, H * 0.92, L * 0.04, H * 0.86);
      c.quadraticCurveTo(-L * 0.02, H * 0.6, -L * 0.08, H * 0.3);
      c.closePath();
    };
    const dorsal = () => {
      c.beginPath();
      if (sp.dugong) return;
      if (sp.orca) {
        c.moveTo(-L * 0.08, -H * 0.52);
        c.quadraticCurveTo(-L * 0.02, -H * 1.0, L * 0.02, -H * 1.42);
        c.quadraticCurveTo(L * 0.08, -H * 0.9, L * 0.12, -H * 0.46);
      } else {
        c.moveTo(L * 0.16, -H * 0.43);
        c.quadraticCurveTo(L * 0.2, -H * 0.58, L * 0.26, -H * 0.62);
        c.quadraticCurveTo(L * 0.24, -H * 0.5, L * 0.27, -H * 0.38);
      }
      c.closePath();
    };
    if (sil) {
      c.fillStyle = sil;
      [flukes, dorsal, body, flipper].forEach(f => {
        f();
        c.fill();
      });
      return;
    }
    c.globalAlpha = baseA;
    c.fillStyle = sp.fin;
    flukes();
    c.fill();
    dorsal();
    c.fill();
    body();
    c.fillStyle = lin(c, -H * 0.55, H * 0.55, [[0, sp.top], [0.55, sp.body], [1, sp.body]]);
    c.fill();
    c.save();
    body();
    c.clip();
    // pale throat and belly
    c.fillStyle = sp.belly;
    c.beginPath();
    c.moveTo(-L * 0.52, H * 0.06);
    c.quadraticCurveTo(-L * 0.3, H * 0.2, L * 0.02, H * 0.2);
    c.quadraticCurveTo(L * 0.22, H * 0.18, L * 0.34, H * 0.02);
    c.lineTo(L * 0.34, H * 0.8);
    c.lineTo(-L * 0.52, H * 0.8);
    c.closePath();
    c.fill();
    if (sp.pleats) {
      c.strokeStyle = rgba(sp.top, 0.28);
      c.lineWidth = Math.max(0.6, L * 0.007);
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(-L * 0.46, H * (0.16 + i * 0.06));
        c.quadraticCurveTo(-L * 0.2, H * (0.3 + i * 0.05), L * 0.06, H * (0.26 + i * 0.03));
        c.stroke();
      }
    }
    if (sp.orca) {
      ell(c, -L * 0.17, -H * 0.16, L * 0.08, H * 0.1, '#ffffff');
      c.fillStyle = rgba('#c9d6ea', 0.45);
      c.beginPath();
      c.ellipse(L * 0.1, -H * 0.4, L * 0.1, H * 0.1, 0.15, 0, TAU);
      c.fill();
    }
    if (sp.wdots) {
      // whale shark: rows of pale dots and faint stripes
      c.fillStyle = rgba('#e8f4ff', 0.75);
      for (let i = 0; i < 9; i++)
        for (let j = 0; j < 4; j++) {
          const px = -L * 0.34 + i * L * 0.075 + (j % 2) * L * 0.035;
          const py = -H * 0.42 + j * H * 0.14;
          c.beginPath();
          c.arc(px, py, L * 0.011, 0, TAU);
          c.fill();
        }
      c.strokeStyle = rgba('#e8f4ff', 0.25);
      c.lineWidth = Math.max(0.6, L * 0.006);
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(-L * 0.3, -H * (0.36 - i * 0.12));
        c.quadraticCurveTo(L * 0.05, -H * (0.4 - i * 0.12), L * 0.35, -H * (0.3 - i * 0.06));
        c.stroke();
      }
    }
    if (sp.spots) [[-0.05, -0.3], [0.1, -0.22], [0.22, -0.18], [-0.18, -0.36], [0.02, -0.12], [0.3, -0.26]].forEach(([a, b], i) => ell(c, L * a, H * b, L * (0.014 + (i % 3) * 0.005), L * 0.012, rgba(sp.spots, 0.5)));
    if (sp.barn) {
      // barnacle clusters on the head and chin
      [[-0.4, -0.22, 1], [-0.34, -0.3, 0.8], [-0.44, -0.12, 0.7], [-0.46, 0.14, 0.9], [-0.38, 0.22, 0.7], [-0.12, -0.44, 0.8]].forEach(([a, b, z]) => {
        ell(c, L * a, H * b, L * 0.022 * z, L * 0.018 * z, sp.barn);
        ell(c, L * a, H * b, L * 0.008 * z, L * 0.007 * z, rgba(sp.top, 0.7));
      });
    }
    if (sp.scar) {
      // old battle scars across the back
      c.strokeStyle = rgba(sp.scar, 0.55);
      c.lineWidth = Math.max(0.8, L * 0.008);
      [[-0.02, -0.46, 0.1, -0.2], [0.04, -0.48, 0.16, -0.24], [0.2, -0.36, 0.28, -0.14], [-0.3, -0.42, -0.24, -0.26]].forEach(([a, b, d, e]) => {
        c.beginPath();
        c.moveTo(L * a, H * b);
        c.lineTo(L * d, H * e);
        c.stroke();
      });
    }
    c.fillStyle = 'rgba(255,255,255,.22)';
    c.beginPath();
    c.ellipse(-L * 0.18, -H * 0.36, L * 0.22, H * 0.07, -0.05, 0, TAU);
    c.fill();
    c.restore();
    // mouth, blowhole, flipper, eye
    c.strokeStyle = rgba(sp.top, 0.75);
    c.lineWidth = Math.max(0.8, L * 0.011);
    c.lineCap = 'round';
    if (sp.dugong) {
      // a dugong's round, downturned snout with bristles
      ell(c, -L * 0.47, H * 0.2, L * 0.07, H * 0.24, lin(c, -H * 0.05, H * 0.45, [[0, sp.body], [1, sp.belly]]));
      c.fillStyle = rgba(sp.top, 0.6);
      [[-0.5, 0.18], [-0.47, 0.26], [-0.44, 0.2], [-0.49, 0.32]].forEach(([a, b]) => ell(c, L * a, H * b, L * 0.006, L * 0.006, rgba(sp.top, 0.7)));
    } else {
      c.beginPath();
      c.moveTo(-L * 0.49, H * 0.06);
      c.quadraticCurveTo(-L * 0.38, H * 0.16, -L * 0.25, H * 0.1);
      c.stroke();
    }
    ell(c, -L * 0.16, -H * 0.53, L * 0.016, H * 0.03, rgba(sp.top, 0.9));
    c.fillStyle = sp.fin;
    flipper();
    c.fill();
    if (sp.orca) {
      c.fillStyle = sp.fin;
      flipper();
      c.fill();
    }
    const ex = -L * 0.31;
    const ey = -H * 0.02;
    const er = Math.max(1.2, L * 0.03);
    if (sp.eye) {
      // a stern golden eye under a heavy brow
      c.drawImage(glow(sp.eye, 64), ex - er * 3, ey - er * 3, er * 6, er * 6);
      ell(c, ex, ey, er * 1.1, er * 0.9, sp.eye);
      ell(c, ex - er * 0.1, ey + er * 0.05, er * 0.28, er * 0.7, '#141a33');
      ell(c, ex - er * 0.4, ey - er * 0.35, er * 0.2, er * 0.2, '#fff');
      c.fillStyle = sp.top;
      c.beginPath();
      c.moveTo(ex - er * 2, ey - er * 0.6);
      c.quadraticCurveTo(ex, ey - er * 2.4, ex + er * 2.4, ey - er * 2.2);
      c.lineTo(ex + er * 2.2, ey - er * 1.3);
      c.quadraticCurveTo(ex, ey - er * 1.2, ex - er * 2, ey - er * 0.6);
      c.fill();
    } else {
      ell(c, ex, ey, er, er, '#fff');
      ell(c, ex - er * 0.15, ey + er * 0.1, er * 0.64, er * 0.64, '#141a33');
      ell(c, ex - er * 0.32, ey - er * 0.25, er * 0.22, er * 0.22, '#fff');
    }
    c.globalAlpha = 1;
  }
  // a squid facing left: arms trailing in front, eye on the head, pointed mantle with fins behind.
  // sp.wide gives fins along the whole mantle (bigfin reef squid), sp.eye a glowing eye.
  function squidFish(c, sp, L, sil, baseA) {
    const H = L * (sp.h || 0.3);
    const mantle = () => {
      c.beginPath();
      c.moveTo(-L * 0.12, -H * 0.42);
      c.quadraticCurveTo(L * 0.3, -H * 0.42, L * 0.52, 0);
      c.quadraticCurveTo(L * 0.3, H * 0.42, -L * 0.12, H * 0.42);
      c.closePath();
    };
    const fins = () => {
      c.beginPath();
      if (sp.wide) {
        c.moveTo(-L * 0.08, -H * 0.38);
        c.quadraticCurveTo(L * 0.2, -H * 1.0, L * 0.5, -H * 0.05);
        c.lineTo(L * 0.5, H * 0.05);
        c.quadraticCurveTo(L * 0.2, H * 1.0, -L * 0.08, H * 0.38);
      } else {
        c.moveTo(L * 0.26, -H * 0.3);
        c.lineTo(L * 0.44, -H * 0.82);
        c.lineTo(L * 0.56, 0);
        c.lineTo(L * 0.44, H * 0.82);
        c.lineTo(L * 0.26, H * 0.3);
      }
      c.closePath();
    };
    const arms = col => {
      c.strokeStyle = col;
      c.lineCap = 'round';
      for (let i = 0; i < 6; i++) {
        const y0 = -H * 0.22 + i * H * 0.09;
        c.lineWidth = Math.max(1, L * (0.03 - i * 0.002));
        c.beginPath();
        c.moveTo(-L * 0.22, y0);
        c.bezierCurveTo(-L * 0.36, y0 + H * 0.2 * Math.sin(i * 1.7), -L * 0.44, y0 - H * 0.15 * Math.cos(i), -L * (0.54 + (i % 3) * 0.03), y0 + H * 0.08 * (i - 2.5));
        c.stroke();
      }
      c.lineWidth = Math.max(0.8, L * 0.012);
      [-1, 1].forEach(d => {
        c.beginPath();
        c.moveTo(-L * 0.22, d * H * 0.06);
        c.bezierCurveTo(-L * 0.45, d * H * 0.4, -L * 0.55, -d * H * 0.1, -L * 0.74, d * H * 0.22);
        c.stroke();
      });
    };
    if (sil) {
      c.fillStyle = sil;
      fins();
      c.fill();
      mantle();
      c.fill();
      ell(c, -L * 0.17, 0, L * 0.1, H * 0.36, sil);
      arms(sil);
      return;
    }
    c.globalAlpha = baseA * 0.85;
    c.fillStyle = sp.fin;
    fins();
    c.fill();
    c.globalAlpha = baseA;
    arms(sp.top);
    [-1, 1].forEach(d => ell(c, -L * 0.74, d * H * 0.22, L * 0.025, L * 0.018, sp.top));
    mantle();
    c.fillStyle = lin(c, -H * 0.45, H * 0.45, [[0, sp.top], [0.5, sp.body], [1, sp.belly]]);
    c.fill();
    c.save();
    mantle();
    c.clip();
    [[0.02, -0.2], [0.14, -0.1], [0.26, -0.22], [0.08, 0.12], [0.22, 0.08], [0.34, -0.04], [-0.04, 0.02]].forEach(([a, b], i) => ell(c, L * a, H * b, L * (0.014 + (i % 3) * 0.004), L * 0.012, rgba(sp.top, 0.55)));
    c.fillStyle = 'rgba(255,255,255,.25)';
    c.beginPath();
    c.ellipse(L * 0.12, -H * 0.22, L * 0.2, H * 0.06, 0, 0, TAU);
    c.fill();
    c.restore();
    ell(c, -L * 0.17, 0, L * 0.1, H * 0.36, lin(c, -H * 0.36, H * 0.36, [[0, sp.top], [0.5, sp.body], [1, sp.belly]]));
    const ex = -L * 0.18;
    const ey = -H * 0.06;
    const er = Math.max(1.4, L * 0.042);
    if (sp.eye) c.drawImage(glow(sp.eye, 64), ex - er * 3, ey - er * 3, er * 6, er * 6);
    ell(c, ex, ey, er, er, sp.eye || '#fff');
    ell(c, ex - er * 0.15, ey + er * 0.1, er * (sp.eye ? 0.4 : 0.66), er * 0.66, '#141a33');
    ell(c, ex - er * 0.35, ey - er * 0.3, er * 0.22, er * 0.22, '#fff');
    c.globalAlpha = 1;
  }
  // a weather mutant: the same fish, its colours replaced by the weather's (light and dark stay, so eyes and scales do too)
  function tinted(c, sp, x, y, L, opt) {
    const m = c.getTransform();
    const k = Math.min(4, Math.hypot(m.a, m.b) || 1);
    const w = L * 2.1;
    const h = L * 1.5;
    const o = mkCanvas(w * k, h * k);
    const g = o.getContext('2d');
    g.scale(k, k);
    fish(g, { ...sp, tint: null }, w / 2, h / 2, L, { ...opt, aura: false });
    const t = mkCanvas(w * k, h * k);
    const q = t.getContext('2d');
    q.drawImage(o, 0, 0);
    q.scale(k, k);
    const n = sp.tint.length;
    q.fillStyle = (() => {
      const d = q.createLinearGradient(w / 2 - L * 0.5, h * 0.4, w / 2 + L * 0.5, h * 0.6);
      sp.tint.forEach((col, i) => d.addColorStop(i / (n - 1), col));
      return d;
    })();
    q.globalCompositeOperation = 'color';
    q.fillRect(0, 0, w, h);
    q.globalCompositeOperation = 'soft-light';
    q.fillRect(0, 0, w, h);
    q.setTransform(1, 0, 0, 1, 0, 0);
    q.globalCompositeOperation = 'destination-in';
    q.drawImage(o, 0, 0);
    if (opt.aura) c.drawImage(glow(sp.aura, 64), x - L * 0.75, y - L * 0.6, L * 1.5, L * 1.2);
    c.drawImage(t, x - w / 2, y - h / 2, w, h);
    star4(c, x - L * 0.3, y - L * 0.24, L * 0.05, '#ffffff');
    star4(c, x + L * 0.16, y + L * 0.22, L * 0.04, '#ffffff');
    star4(c, x + L * 0.34, y - L * 0.2, L * 0.035, sp.aura);
  }
  // draw a fish facing left, centred on (x, y), L pixels long. opt: { sil: colour, flip, aura }
  function fish(c, sp, x, y, L, opt = {}) {
    if (sp.tint && !opt.sil) return tinted(c, sp, x, y, L, opt);
    plainFish(c, sp, x, y, L, opt);
    if (!sp.fx || sp.art || opt.sil) return;
    c.save();
    c.translate(x, y);
    if (opt.flip) c.scale(-1, 1);
    BEASTS.fx(c, sp, L);
    c.restore();
  }
  function plainFish(c, sp, x, y, L, opt) {
    const H = L * (sp.h || 0.42);
    const sil = opt.sil;
    const baseA = sp.ghost && !sil ? 0.66 : 1;
    c.save();
    c.translate(x, y);
    if (opt.flip) c.scale(-1, 1);
    if (sp.upside) c.scale(1, -1);
    if (opt.aura && sp.aura && !sil) c.drawImage(glow(sp.aura, 64), -L * 0.75, -L * 0.6, L * 1.5, L * 1.2);
    if (sp.art) {
      BEASTS.draw(c, sp, L, sil);
      c.restore();
      return;
    }
    if (sp.ray) {
      rayFish(c, sp, L, sil);
      c.restore();
      return;
    }
    if (sp.squid) {
      squidFish(c, sp, L, sil, baseA);
      c.restore();
      return;
    }
    if (sp.whale) {
      whaleFish(c, sp, L, sil, baseA);
      c.restore();
      return;
    }
    if (sp.trail && !sil)
      for (let i = 0; i < 3; i++) c.drawImage(glow(sp.trail, 64), L * (0.4 + i * 0.22) - L * 0.18, -L * 0.18, L * (0.36 - i * 0.08), L * (0.36 - i * 0.08));
    c.globalAlpha = baseA;
    c.fillStyle = sil || sp.fin;
    // tail
    c.beginPath();
    if (sp.eel) {
      c.moveTo(L * 0.3, -H * 0.3);
      c.quadraticCurveTo(L * 0.55, 0, L * 0.3, H * 0.3);
    } else {
      c.moveTo(L * 0.33, 0);
      c.quadraticCurveTo(L * 0.46, -H * 0.1, L * 0.58, -H * 0.5);
      c.quadraticCurveTo(L * 0.52, 0, L * 0.58, H * 0.5);
      c.quadraticCurveTo(L * 0.46, H * 0.1, L * 0.33, 0);
    }
    c.fill();
    if (sp.wings) {
      c.fillStyle = sil || rgba(sp.wings, 0.85);
      c.beginPath();
      c.moveTo(-L * 0.1, -H * 0.3);
      c.quadraticCurveTo(-L * 0.05, -H * 1.4, L * 0.25, -H * 0.9);
      c.quadraticCurveTo(L * 0.15, -H * 0.4, L * 0.15, -H * 0.2);
      c.closePath();
      c.moveTo(-L * 0.1, H * 0.3);
      c.quadraticCurveTo(-L * 0.05, H * 1.4, L * 0.25, H * 0.9);
      c.quadraticCurveTo(L * 0.15, H * 0.4, L * 0.15, H * 0.2);
      c.closePath();
      c.fill();
      c.fillStyle = sil || sp.fin;
    }
    if (sp.flame && !sil) {
      [[-0.14, 1.25, '#ff8a5a'], [0.02, 1.45, '#ffb84d'], [0.16, 1.15, '#ffe08a']].forEach(([a, hh, col]) => {
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(L * (a - 0.08), -H * 0.38);
        c.quadraticCurveTo(L * (a - 0.06), -H * hh, L * (a + 0.06), -H * (hh + 0.15));
        c.quadraticCurveTo(L * a, -H * 0.8, L * (a + 0.08), -H * 0.36);
        c.closePath();
        c.fill();
      });
      c.fillStyle = sp.fin;
    }
    if (sp.sail) {
      // a tall blue sail along the back (sailfish)
      c.fillStyle = sil || rgba(sp.sail, 0.9);
      c.beginPath();
      c.moveTo(-L * 0.3, -H * 0.38);
      c.quadraticCurveTo(-L * 0.22, -H * 2.3, L * 0.05, -H * 2.1);
      c.quadraticCurveTo(L * 0.2, -H * 1.2, L * 0.3, -H * 0.32);
      c.closePath();
      c.fill();
      if (!sil) {
        c.strokeStyle = rgba(sp.top, 0.6);
        c.lineWidth = Math.max(0.6, L * 0.01);
        for (let i = 0; i < 6; i++) {
          c.beginPath();
          c.moveTo(-L * 0.26 + i * L * 0.09, -H * 0.4);
          c.lineTo(-L * 0.24 + i * L * 0.085, -H * (2 - i * 0.25));
          c.stroke();
        }
        ell(c, -L * 0.1, -H * 1.2, L * 0.015, L * 0.015, rgba('#ffffff', 0.7));
        ell(c, L * 0.06, -H * 1.0, L * 0.015, L * 0.015, rgba('#ffffff', 0.7));
      }
    }
    if (!sp.noDorsal) {
      c.beginPath();
      c.moveTo(-L * 0.12, -H * 0.42);
      c.quadraticCurveTo(0, -H * 0.95, L * 0.2, -H * 0.35);
      c.closePath();
      c.fill();
    }
    if (sp.shark) {
      c.beginPath();
      c.moveTo(-L * 0.08, -H * 0.45);
      c.lineTo(L * 0.04, -H * 1.15);
      c.quadraticCurveTo(L * 0.1, -H * 0.7, L * 0.2, -H * 0.38);
      c.closePath();
      c.fill();
    }
    if (sp.spikes) {
      c.fillStyle = sil || sp.spikes;
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU;
        const px = Math.cos(a) * L * 0.43;
        const py = Math.sin(a) * H * 0.55;
        c.beginPath();
        c.moveTo(px - Math.sin(a) * L * 0.03, py + Math.cos(a) * L * 0.03);
        c.lineTo(px * 1.22, py * 1.22);
        c.lineTo(px + Math.sin(a) * L * 0.03, py - Math.cos(a) * L * 0.03);
        c.fill();
      }
    }
    // body
    fishPath(c, L, H);
    if (sil) {
      c.fillStyle = sil;
      c.fill();
      if (sp.sword) {
        c.beginPath();
        c.moveTo(-L * 0.48, -H * 0.08);
        c.lineTo(-L * 0.95, -H * 0.02);
        c.lineTo(-L * 0.48, H * 0.08);
        c.fill();
      }
      c.restore();
      return;
    }
    c.fillStyle = lin(c, -H * 0.6, H * 0.6, [[0, sp.top], [0.5, sp.body], [1, sp.belly]]);
    c.fill();
    c.save();
    fishPath(c, L, H);
    c.clip();
    if (sp.scales) {
      c.strokeStyle = sp.scales;
      c.globalAlpha = 0.55;
      c.lineWidth = Math.max(0.6, L * 0.012);
      for (let i = 0; i < 7; i++)
        for (let j = -2; j <= 2; j++) {
          c.beginPath();
          c.arc(-L * 0.18 + i * L * 0.075, j * H * 0.22 + (i % 2) * H * 0.11, L * 0.04, -1.2, 1.2);
          c.stroke();
        }
      c.globalAlpha = baseA;
    }
    if (sp.stripes) {
      c.fillStyle = sp.stripes;
      c.globalAlpha = 0.5;
      for (let i = 0; i < 4; i++) c.fillRect(-L * 0.12 + i * L * 0.11, -H, L * 0.035, H * 2);
      c.globalAlpha = baseA;
    }
    if (sp.bands) {
      // bold white bands with a dark rim (clownfish), or red bars (lionfish)
      const bc = sp.bands === 1 ? '#ffffff' : sp.bands;
      [[-0.26, 0.07], [-0.02, 0.08], [0.24, 0.05]].forEach(([bx, bw]) => {
        c.fillStyle = sp.bands === 1 ? '#1a1c2c' : rgba(bc, 0.5);
        c.fillRect(L * (bx - bw / 2) - L * 0.012, -H, L * bw + L * 0.024, H * 2);
        c.fillStyle = bc;
        c.fillRect(L * (bx - bw / 2), -H, L * bw, H * 2);
      });
      if (sp.bands !== 1) {
        c.fillStyle = rgba(bc, 0.5);
        for (let i = 0; i < 4; i++) c.fillRect(-L * 0.14 + i * L * 0.12, -H, L * 0.025, H * 2);
      }
    }
    if (sp.pleats) {
      // a whale's throat grooves and pale belly
      c.strokeStyle = rgba('#ffffff', 0.45);
      c.lineWidth = Math.max(0.6, L * 0.008);
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.moveTo(-L * 0.46, H * (0.12 + i * 0.07));
        c.quadraticCurveTo(-L * 0.1, H * (0.2 + i * 0.08), L * 0.12, H * (0.16 + i * 0.05));
        c.stroke();
      }
      c.fillStyle = rgba('#ffffff', 0.18);
      [[-0.1, -0.25], [0.1, -0.1], [0.22, -0.3], [-0.25, -0.1], [0.32, -0.15]].forEach(([a, b]) => ell(c, L * a, H * b, L * 0.03, L * 0.018, rgba('#ffffff', 0.2)));
    }
    if (sp.orca) {
      // white eye patch, white belly sweep
      ell(c, -L * 0.28, -H * 0.16, L * 0.08, H * 0.12, '#ffffff');
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.moveTo(-L * 0.5, H * 0.1);
      c.quadraticCurveTo(-L * 0.1, H * 0.05, L * 0.12, H * 0.22);
      c.quadraticCurveTo(L * 0.2, H * 0.6, -L * 0.1, H * 0.6);
      c.quadraticCurveTo(-L * 0.4, H * 0.5, -L * 0.5, H * 0.1);
      c.fill();
      ell(c, L * 0.12, -H * 0.38, L * 0.05, H * 0.08, rgba('#c9d6ea', 0.6));
    }
    if (sp.zig) {
      c.strokeStyle = sp.zig;
      c.lineWidth = L * 0.02;
      c.beginPath();
      for (let i = 0; i <= 8; i++) c.lineTo(-L * 0.25 + i * L * 0.07, -H * 0.18 + (i % 2) * H * 0.16);
      c.stroke();
    }
    if (sp.candy) {
      c.strokeStyle = sp.candy;
      c.lineWidth = L * 0.05;
      for (let i = -6; i < 8; i++) {
        c.beginPath();
        c.moveTo(i * L * 0.1, -H);
        c.lineTo(i * L * 0.1 + H * 1.2, H);
        c.stroke();
      }
    }
    if (sp.spots) {
      c.fillStyle = sp.spots;
      c.globalAlpha = 0.7;
      [[-0.05, -0.2], [0.08, -0.25], [0.2, -0.12], [0.02, 0.02], [0.15, 0.1], [-0.15, -0.05]].forEach(([a, b]) => ell(c, L * a, H * b, L * 0.022, L * 0.022, sp.spots));
      c.globalAlpha = baseA;
    }
    if (sp.patch) {
      c.fillStyle = sp.patch;
      c.globalAlpha = 0.85;
      ell(c, -L * 0.12, -H * 0.3, L * 0.14, H * 0.3);
      c.fill();
      ell(c, L * 0.14, -H * 0.05, L * 0.1, H * 0.34);
      c.fill();
      c.globalAlpha = baseA;
    }
    if (sp.rainbow) {
      const g = c.createLinearGradient(-L * 0.5, 0, L * 0.4, 0);
      [['#7ee0c3', 0], ['#6ab8ff', 0.35], ['#c47cff', 0.7], ['#ff8fa0', 1]].forEach(([col, o]) => g.addColorStop(o, col));
      c.fillStyle = g;
      c.globalAlpha = 0.55;
      c.fillRect(-L * 0.5, -H * 0.12, L * 0.9, H * 0.2);
      c.globalAlpha = baseA;
    }
    if (sp.stars)
      [[-0.1, -0.22, 1], [0.08, -0.05, 0.8], [0.22, -0.2, 0.7], [-0.02, 0.18, 0.6], [0.16, 0.2, 0.7]].forEach(([a, b, z]) => star4(c, L * a, H * b, L * 0.035 * z, '#fff6c8'));
    if (sp.flake)
      [[-0.06, -0.15, 1], [0.14, 0.05, 0.8], [0.25, -0.22, 0.6]].forEach(([a, b, z]) => flake(c, L * a, H * b, L * 0.06 * z));
    if (sp.icing) {
      c.strokeStyle = '#ffffff';
      c.lineWidth = L * 0.02;
      c.lineJoin = 'round';
      c.beginPath();
      for (let i = 0; i <= 10; i++) c.lineTo(-L * 0.42 + i * L * 0.08, -H * 0.3 + (i % 2) * H * 0.1);
      c.stroke();
      [['#e0475f', -0.08, 0.05], ['#5fd38a', 0.08, 0.12], ['#5aaeff', 0.22, 0.0]].forEach(([col, a, b]) => ell(c, L * a, H * b, L * 0.03, L * 0.03, col));
    }
    if (sp.plates) {
      c.fillStyle = sp.plates;
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.moveTo(-L * 0.2 + i * L * 0.09, -H * 0.38);
        c.lineTo(-L * 0.17 + i * L * 0.09, -H * 0.5);
        c.lineTo(-L * 0.14 + i * L * 0.09, -H * 0.38);
        c.fill();
      }
    }
    c.fillStyle = 'rgba(255,255,255,.28)';
    c.beginPath();
    c.ellipse(-L * 0.08, -H * 0.3, L * 0.26, H * 0.1, -0.08, 0, TAU);
    c.fill();
    if (sp.belt) {
      c.fillStyle = '#1d1a26';
      c.fillRect(L * 0.05, -H, L * 0.06, H * 2);
      c.strokeStyle = '#ffd27a';
      c.lineWidth = L * 0.018;
      c.strokeRect(L * 0.04, -H * 0.12, L * 0.08, H * 0.24);
    }
    c.restore();
    // gill, pectoral fin
    c.strokeStyle = 'rgba(0,0,0,.25)';
    c.lineWidth = Math.max(0.6, L * 0.012);
    c.beginPath();
    c.arc(-L * 0.2, 0, H * 0.36, -1.1, 1.1);
    c.stroke();
    if (sp.gills)
      [0.06, 0.12].forEach(o => {
        c.beginPath();
        c.arc(-L * (0.2 - o), 0, H * 0.3, -0.9, 0.9);
        c.stroke();
      });
    c.beginPath();
    c.moveTo(-L * 0.12, H * 0.12);
    c.quadraticCurveTo(-L * 0.02, H * 0.35, L * 0.04, H * 0.28);
    c.quadraticCurveTo(-L * 0.03, H * 0.15, -L * 0.12, H * 0.12);
    c.fillStyle = sp.fin;
    c.globalAlpha = 0.85;
    c.fill();
    c.globalAlpha = baseA;
    // features
    if (sp.bauble) {
      c.fillStyle = '#ffd27a';
      rr(c, -L * 0.07, -H * 0.62, L * 0.14, H * 0.14, L * 0.02);
      c.fill();
      ell(c, 0, -H * 0.7, L * 0.04, L * 0.035, null, '#ffd27a', L * 0.014);
      ell(c, -L * 0.14, -H * 0.18, L * 0.06, H * 0.1, 'rgba(255,255,255,.55)');
    }
    if (sp.crescent) {
      c.save();
      c.fillStyle = '#ffe08a';
      c.beginPath();
      c.arc(L * 0.08, 0, H * 0.26, 0, TAU);
      c.arc(L * 0.13, -H * 0.06, H * 0.24, 0, TAU, true);
      c.fill('evenodd');
      c.restore();
    }
    if (sp.bolt) {
      c.fillStyle = '#ffe08a';
      c.beginPath();
      c.moveTo(L * 0.1, -H * 0.42);
      c.lineTo(-L * 0.02, H * 0.02);
      c.lineTo(L * 0.06, H * 0.02);
      c.lineTo(-L * 0.03, H * 0.42);
      c.lineTo(L * 0.14, -H * 0.08);
      c.lineTo(L * 0.05, -H * 0.08);
      c.closePath();
      c.fill();
    }
    if (sp.sword) {
      c.fillStyle = '#c9d6ea';
      c.beginPath();
      c.moveTo(-L * 0.48, -H * 0.08);
      c.lineTo(-L * 0.95, -H * 0.02);
      c.lineTo(-L * 0.48, H * 0.08);
      c.closePath();
      c.fill();
    }
    if (sp.beak) {
      // a dolphin's beak and smile
      c.fillStyle = sp.body;
      c.beginPath();
      c.moveTo(-L * 0.42, -H * 0.14);
      c.quadraticCurveTo(-L * 0.6, -H * 0.06, -L * 0.62, H * 0.04);
      c.quadraticCurveTo(-L * 0.5, H * 0.16, -L * 0.4, H * 0.12);
      c.closePath();
      c.fill();
      c.strokeStyle = rgba(sp.top, 0.7);
      c.lineWidth = Math.max(0.6, L * 0.01);
      c.beginPath();
      c.moveTo(-L * 0.6, H * 0.04);
      c.quadraticCurveTo(-L * 0.5, H * 0.1, -L * 0.42, H * 0.02);
      c.stroke();
    }
    if (sp.pearl) {
      c.drawImage(glow('#fff6fe', 64), -L * 0.72, -H * 0.9, L * 0.3, L * 0.3);
      ell(c, -L * 0.57, -H * 0.9 + L * 0.15, L * 0.05, L * 0.05, rad(c, -L * 0.59, -H * 0.9 + L * 0.13, L * 0.06, [[0, '#ffffff'], [0.6, '#f4e8ff'], [1, '#c8b8e8']]));
    }
    if (sp.ice) {
      c.fillStyle = '#eefaff';
      [-0.15, 0, 0.15].forEach(p => {
        c.beginPath();
        c.moveTo(L * p - L * 0.04, -H * 0.46);
        c.lineTo(L * p, -H * 0.85);
        c.lineTo(L * p + L * 0.04, -H * 0.46);
        c.closePath();
        c.fill();
      });
    }
    c.lineCap = 'round';
    if (sp.horns) {
      c.strokeStyle = '#b8f08f';
      c.lineWidth = L * 0.03;
      [[-0.32, -0.36], [-0.24, -0.42]].forEach(([a, b]) => {
        c.beginPath();
        c.moveTo(L * a, H * b);
        c.quadraticCurveTo(L * (a - 0.02), H * (b - 0.4), L * (a + 0.06), H * (b - 0.55));
        c.stroke();
      });
    }
    if (sp.whisk) {
      c.strokeStyle = sp.whisk;
      c.lineWidth = Math.max(0.6, L * 0.014);
      c.beginPath();
      c.moveTo(-L * 0.48, H * 0.08);
      c.bezierCurveTo(-L * 0.6, H * 0.2, -L * 0.62, H * 0.5, -L * 0.75, H * 0.55);
      c.moveTo(-L * 0.48, -H * 0.02);
      c.bezierCurveTo(-L * 0.6, -H * 0.1, -L * 0.66, -H * 0.3, -L * 0.78, -H * 0.25);
      c.stroke();
    }
    if (sp.lamp) {
      c.strokeStyle = '#141a33';
      c.lineWidth = L * 0.015;
      c.beginPath();
      c.moveTo(-L * 0.3, -H * 0.45);
      c.quadraticCurveTo(-L * 0.45, -H * 1.2, -L * 0.62, -H * 0.85);
      c.stroke();
      c.drawImage(glow(sp.lamp, 64), -L * 0.78, -H * 1.02, L * 0.32, L * 0.32);
      ell(c, -L * 0.62, -H * 0.85, L * 0.04, L * 0.04, '#e8fdff');
    }
    if (sp.teeth) {
      c.fillStyle = '#fff';
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.moveTo(-L * (0.46 - i * 0.04), H * 0.04);
        c.lineTo(-L * (0.44 - i * 0.04), H * 0.16);
        c.lineTo(-L * (0.42 - i * 0.04), H * 0.04);
        c.fill();
      }
    }
    if (sp.antlers) {
      c.strokeStyle = '#e9c27a';
      c.lineWidth = L * 0.03;
      c.lineJoin = 'round';
      [-0.3, -0.2].forEach(a => {
        c.beginPath();
        c.moveTo(L * a, -H * 0.42);
        c.lineTo(L * (a - 0.03), -H * 0.85);
        c.lineTo(L * (a - 0.1), -H * 1.1);
        c.moveTo(L * (a - 0.03), -H * 0.75);
        c.lineTo(L * (a + 0.05), -H * 1.0);
        c.stroke();
      });
    }
    if (sp.rednose) {
      c.drawImage(glow('#ff4d5e', 64), -L * 0.6, -L * 0.08, L * 0.2, L * 0.2);
      ell(c, -L * 0.5, H * 0.02, L * 0.035, L * 0.035, '#ff3b4f');
    }
    if (sp.dots) [[0.05, -0.2], [0.16, -0.08], [0, 0], [0.12, 0.12]].forEach(([a, b]) => ell(c, L * a, H * b, L * 0.016, L * 0.016, 'rgba(255,255,255,.85)'));
    if (sp.beard) {
      c.fillStyle = '#f4f7ff';
      c.beginPath();
      c.moveTo(-L * 0.47, H * 0.05);
      c.quadraticCurveTo(-L * 0.42, H * 0.95, -L * 0.2, H * 0.75);
      c.quadraticCurveTo(-L * 0.14, H * 0.35, -L * 0.18, H * 0.1);
      c.quadraticCurveTo(-L * 0.32, H * 0.3, -L * 0.47, H * 0.05);
      c.fill();
    }
    if (sp.hat) {
      c.fillStyle = '#e0475f';
      c.beginPath();
      c.moveTo(-L * 0.38, -H * 0.36);
      c.quadraticCurveTo(-L * 0.25, -H * 1.3, L * 0.02, -H * 1.05);
      c.quadraticCurveTo(-L * 0.08, -H * 0.75, -L * 0.1, -H * 0.42);
      c.closePath();
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.ellipse(-L * 0.24, -H * 0.4, L * 0.16, H * 0.11, -0.12, 0, TAU);
      c.fill();
      ell(c, L * 0.03, -H * 1.05, L * 0.04, L * 0.04, '#fff');
    }
    // eye
    const ex = -L * 0.36;
    const ey = -H * 0.12;
    const er = Math.max(1.2, L * 0.045);
    ell(c, ex, ey, er, er, '#fff');
    ell(c, ex - er * 0.18, ey + er * 0.1, er * 0.62, er * 0.62, '#141a33');
    ell(c, ex - er * 0.35, ey - er * 0.27, er * 0.22, er * 0.22, '#fff');
    c.restore();
  }
  // cached fish sprite: L design px long, at scale k
  const fishCache = new Map();
  function fishSprite(id, sp, L, k, sil) {
    const key = `${id}|${L}|${k}|${sil || ''}`;
    let s = fishCache.get(key);
    if (s) return s;
    if (fishCache.size > 120) fishCache.clear();
    const w = L * 2.1;
    const h = L * 1.5;
    const c = mkCanvas(w * k, h * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    fish(g, sp, w * 0.52, h * 0.52, L, { sil, aura: !sil });
    s = { c, w, h };
    fishCache.set(key, s);
    return s;
  }

  // ---------------------------------------------------------------- living sprites
  // Legends and monsters swim: the cached sprite is redrawn in thin slices, each sheared so that it meets the next.
  // Nothing is repainted, so it costs a few dozen small image copies. mode: body = a wave running down to the tail,
  // sway = the raised head and neck swing, arms = whatever hangs down waves, ray = wings beat, bob = a gentle breath.
  const SWIM = {
    body: ['body', 0.034, 0.3, 1], dragon: ['body', 0.042, 0.12, 1.25], phoenix: ['body', 0.045, 0.3, 1.1], jelly: ['body', 0.05, 0.36, 1.5], kelpie: ['body', 0.045, 0.32, 1],
    firework: ['body', 0.03, 0.4, 0.8], nian: ['body', 0.034, 0.42, 0.9], croc: ['body', 0.04, 0.4, 1], voidmaw: ['body', 0.04, 0.42, 0.9], moonfish: ['body', 0.045, 0.42, 0.8],
    snake: ['sway', 0.12, 0.6], nessie: ['sway', 0.1, 0.66], kraken: ['arms', 0.05, 0.42], dumbo: ['arms', 0.04, 0.5], ray: ['ray', 0.04, 0.6, 1], puff: ['bob', 0.03], pisces: ['bob', 0.03],
    ...((window.PFWorlds && window.PFWorlds.swim) || {}),
  };
  const swimOf = sp => SWIM[sp.art] || SWIM.body;
  let swimC = null;
  // draws src (any canvas) into the box x, y, w, h of g, moving; t in ms
  function swim(g, src, x, y, w, h, t, sp) {
    const [mode, amp, from, waves] = swimOf(sp);
    const sw = src.width;
    const sh = src.height;
    const ph = t / (sp.sz > 2 ? 420 : 300);
    if (mode === 'bob') {
      const q = Math.sin(ph) * amp;
      g.save();
      g.translate(x + w / 2, y + h / 2);
      g.rotate(Math.sin(ph * 0.6) * 0.05);
      g.scale(1 + q, 1 - q);
      g.drawImage(src, -w / 2, -h / 2, w, h);
      g.restore();
      return;
    }
    if (!swimC) swimC = mkCanvas(sw, sh);
    if (swimC.width < sw || swimC.height < sh) {
      swimC.width = Math.max(swimC.width, sw);
      swimC.height = Math.max(swimC.height, sh);
    }
    const c = swimC.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, sw, sh);
    const flat = mode === 'arms' || mode === 'sway'; // these two cut the picture into rows, the others into columns
    const len = flat ? sh : sw;
    const A = amp * sw;
    // how far the picture is pushed sideways at u (0..1 along the cut)
    const push = u => {
      if (mode === 'sway') {
        const k = Math.max(0, (from - u) / from);
        return A * k * k * Math.sin(ph * 0.8 + u * 2);
      }
      const k = Math.max(0, (u - from) / (1 - from));
      if (mode === 'arms') return A * k * Math.sin(ph - k * 4);
      // the head answers the tail a little, so the whole body looks alive
      return A * k * (0.55 + 0.45 * k) * Math.sin(ph - k * waves * 5) - A * 0.14 * (1 - k) * Math.sin(ph);
    };
    const n = Math.min(26, Math.ceil(len / 6));
    let a = 0;
    let pa = push(0);
    for (let i = 1; i <= n; i++) {
      const b = Math.round((len * i) / n);
      const pb = push(b / len);
      const m = (pb - pa) / (b - a);
      if (flat) {
        c.setTransform(1, 0, m, 1, pa - m * a, 0);
        c.drawImage(src, 0, a, sw, b - a, 0, a, sw, b - a);
      } else {
        c.setTransform(1, m, 0, 1, 0, pa - m * a);
        c.drawImage(src, a, 0, b - a, sh, a, 0, b - a, sh);
      }
      a = b;
      pa = pb;
    }
    const beat = mode === 'ray' ? 1 - 0.09 * (0.5 + 0.5 * Math.sin(ph)) : 1;
    g.drawImage(swimC, 0, 0, sw, sh, x, y + (h * (1 - beat)) / 2, w, h * beat);
  }

  // ---------------------------------------------------------------- players (seen from behind, on the dock)
  // nap = the face is towards us: what hangs down the back must stay clear of it
  function hat(c, id, x, y, nap) {
    // y = top of the head; draws a smooth version of the F4TProgress hats the game offers
    switch (id) {
      case 'santa':
        c.fillStyle = '#e0475f';
        c.beginPath();
        c.moveTo(x - 15, y + 8);
        c.quadraticCurveTo(x - 6, y - 22, x + 16, y - 14);
        c.quadraticCurveTo(x + 6, y - 6, x + 15, y + 8);
        c.closePath();
        c.fill();
        c.fillStyle = '#fff';
        rr(c, x - 17, y + 4, 34, 8, 4);
        c.fill();
        ell(c, x + 17, y - 14, 5, 5, '#fff');
        break;
      case 'beanie':
        c.fillStyle = '#4a7bff';
        c.beginPath();
        c.arc(x, y + 9, 16, Math.PI, 0);
        c.fill();
        c.fillStyle = '#dfe8ff';
        rr(c, x - 17, y + 5, 34, 7, 3);
        c.fill();
        ell(c, x, y - 8, 5, 5, '#fff');
        break;
      case 'cap':
        c.fillStyle = '#e0475f';
        c.beginPath();
        c.arc(x, y + 9, 15, Math.PI, 0);
        c.fill();
        c.fillStyle = '#b8344e';
        rr(c, x - 22, y + 6, 26, 5, 2.5);
        c.fill();
        break;
      case 'cowboy':
        c.fillStyle = '#8f563b';
        ell(c, x, y + 8, 25, 6, '#6e3f29');
        c.beginPath();
        c.moveTo(x - 13, y + 8);
        c.quadraticCurveTo(x - 14, y - 12, x, y - 8);
        c.quadraticCurveTo(x + 14, y - 12, x + 13, y + 8);
        c.fill();
        c.fillStyle = '#ffd27a';
        c.fillRect(x - 13, y + 2, 26, 3);
        break;
      case 'wizard':
        c.fillStyle = '#7a4fd1';
        c.beginPath();
        c.moveTo(x - 16, y + 8);
        c.lineTo(x + 3, y - 30);
        c.lineTo(x + 16, y + 8);
        c.closePath();
        c.fill();
        ell(c, x, y + 8, 22, 5, '#5a37a8');
        c.fillStyle = '#ffd27a';
        c.font = '10px sans-serif';
        c.fillText('★', x - 4, y - 4);
        break;
      case 'top':
        ell(c, x, y + 8, 21, 5, '#1d2238');
        c.fillStyle = '#2b3152';
        c.fillRect(x - 12, y - 18, 24, 26);
        c.fillStyle = '#e0475f';
        c.fillRect(x - 12, y + 1, 24, 4);
        break;
      case 'crown':
        c.fillStyle = '#ffd27a';
        c.beginPath();
        c.moveTo(x - 14, y + 8);
        c.lineTo(x - 14, y - 8);
        c.lineTo(x - 7, y);
        c.lineTo(x, y - 12);
        c.lineTo(x + 7, y);
        c.lineTo(x + 14, y - 8);
        c.lineTo(x + 14, y + 8);
        c.closePath();
        c.fill();
        ell(c, x, y + 3, 2.5, 2.5, '#e0475f');
        break;
      case 'bobble':
        c.fillStyle = '#e0475f';
        c.beginPath();
        c.arc(x, y + 9, 16, Math.PI, 0);
        c.fill();
        c.fillStyle = '#ffffff';
        for (let i = -12; i <= 12; i += 6) c.fillRect(x + i - 1.5, y - 4, 3, 10);
        c.fillStyle = '#5fd38a';
        rr(c, x - 17, y + 5, 34, 7, 3);
        c.fill();
        ell(c, x, y - 9, 7, 7, '#ffffff');
        break;
      case 'catears':
        c.fillStyle = '#2b2238';
        [-1, 1].forEach(d => {
          c.beginPath();
          c.moveTo(x + d * 4, y + 4);
          c.lineTo(x + d * 14, y - 12);
          c.lineTo(x + d * 16, y + 8);
          c.closePath();
          c.fill();
        });
        c.fillStyle = '#ff9ab0';
        [-1, 1].forEach(d => {
          c.beginPath();
          c.moveTo(x + d * 8, y + 4);
          c.lineTo(x + d * 13.5, y - 6);
          c.lineTo(x + d * 14.5, y + 5);
          c.closePath();
          c.fill();
        });
        break;
      case 'earmuffs':
        c.strokeStyle = '#ff8fa0';
        c.lineWidth = 3.5;
        c.beginPath();
        c.arc(x, y + 16, 16, Math.PI * 1.05, Math.PI * 1.95);
        c.stroke();
        ell(c, x - 16, y + 18, 6, 7, '#fff0f4');
        ell(c, x + 16, y + 18, 6, 7, '#fff0f4');
        break;
      case 'reindeer':
        c.strokeStyle = '#9a6a3a';
        c.lineWidth = 3;
        c.lineCap = 'round';
        [-1, 1].forEach(d => {
          c.beginPath();
          c.moveTo(x + d * 8, y + 6);
          c.lineTo(x + d * 12, y - 10);
          c.lineTo(x + d * 18, y - 18);
          c.moveTo(x + d * 11, y - 6);
          c.lineTo(x + d * 19, y - 6);
          c.moveTo(x + d * 12, y - 12);
          c.lineTo(x + d * 8, y - 20);
          c.stroke();
        });
        c.strokeStyle = '#6e3f29';
        c.beginPath();
        c.arc(x, y + 16, 15, Math.PI * 1.1, Math.PI * 1.9);
        c.stroke();
        break;
      case 'elf':
        c.fillStyle = '#2f9a5f';
        c.beginPath();
        c.moveTo(x - 15, y + 8);
        c.quadraticCurveTo(x - 2, y - 14, x + 22, y - 18);
        c.quadraticCurveTo(x + 8, y - 4, x + 15, y + 8);
        c.closePath();
        c.fill();
        c.fillStyle = '#e0475f';
        rr(c, x - 17, y + 4, 34, 7, 3);
        c.fill();
        ell(c, x + 22, y - 18, 4, 4, '#ffd27a');
        break;
      case 'halo':
        c.drawImage(glow('#ffd27a', 64), x - 24, y - 22, 48, 30);
        ell(c, x, y - 6, 15, 4.5, null, '#ffe08a', 2.6);
        star4(c, x - 14, y - 10, 3.5, '#fff6c8');
        star4(c, x + 13, y - 3, 3, '#fff6c8');
        break;
      case 'flower':
        c.strokeStyle = '#3f9a5a';
        c.lineWidth = 3;
        ell(c, x, y + 8, 16, 5, null, '#3f9a5a', 3);
        [[-14, 8, '#ff9ab0'], [-7, 3, '#ffd27a'], [0, 2, '#ffffff'], [7, 3, '#ff9ab0'], [14, 8, '#c47cff']].forEach(([dx, dy, col]) => {
          for (let i = 0; i < 5; i++) ell(c, x + dx + Math.cos(i * 1.26) * 2.6, y + dy + Math.sin(i * 1.26) * 2.6, 2.2, 2.2, col);
          ell(c, x + dx, y + dy, 1.4, 1.4, '#ffb84d');
        });
        break;
      case 'nonla':
        c.fillStyle = lin(c, y - 14, y + 12, [[0, '#fbeab8'], [1, '#c9a45a']]);
        c.beginPath();
        c.moveTo(x, y - 14);
        c.lineTo(x + 27, y + 11);
        c.quadraticCurveTo(x, y + 16, x - 27, y + 11);
        c.closePath();
        c.fill();
        c.strokeStyle = 'rgba(140,100,40,.45)';
        c.lineWidth = 1;
        for (let i = 1; i <= 3; i++) {
          c.beginPath();
          c.moveTo(x - 6.7 * i, y - 14 + 6.2 * i);
          c.quadraticCurveTo(x, y - 12 + 7.5 * i, x + 6.7 * i, y - 14 + 6.2 * i);
          c.stroke();
        }
        break;
      case 'frog':
        c.fillStyle = '#5fd38a';
        c.beginPath();
        c.arc(x, y + 10, 16, Math.PI, 0);
        c.fill();
        [-1, 1].forEach(d => {
          ell(c, x + d * 8, y - 5, 5.5, 5.5, '#5fd38a');
          ell(c, x + d * 8, y - 5, 3.6, 3.6, '#ffffff');
          ell(c, x + d * 8.5, y - 5, 1.8, 2.2, '#141a33');
        });
        ell(c, x - 10, y + 5, 2.2, 1.4, '#ff9ab0');
        ell(c, x + 10, y + 5, 2.2, 1.4, '#ff9ab0');
        break;
      case 'pirate':
        c.fillStyle = '#1d2238';
        c.beginPath();
        c.moveTo(x - 24, y + 8);
        c.quadraticCurveTo(x - 14, y - 2, x - 10, y - 12);
        c.quadraticCurveTo(x, y - 6, x + 10, y - 12);
        c.quadraticCurveTo(x + 14, y - 2, x + 24, y + 8);
        c.quadraticCurveTo(x, y + 13, x - 24, y + 8);
        c.fill();
        c.strokeStyle = '#ffd27a';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x - 22, y + 7);
        c.quadraticCurveTo(x, y + 11, x + 22, y + 7);
        c.stroke();
        ell(c, x, y - 1, 3.5, 3.2, '#f4f7ff');
        ell(c, x - 1.2, y - 1.4, 0.8, 0.8, '#1d2238');
        ell(c, x + 1.2, y - 1.4, 0.8, 0.8, '#1d2238');
        break;
      case 'bunny':
        [-1, 1].forEach(d => {
          c.save();
          c.translate(x + d * 7, y + 2);
          c.rotate(d * 0.18);
          ell(c, 0, -12, 5, 13, '#f4f0f8');
          ell(c, 0, -11, 2.6, 9, '#ffb3c4');
          c.restore();
        });
        break;
      case 'sunhat':
        ell(c, x, y + 10, 26, 7, lin(c, y + 3, y + 17, [[0, '#f4dc9a'], [1, '#c9a45a']]));
        c.fillStyle = '#e8c878';
        c.beginPath();
        c.arc(x, y + 9, 13, Math.PI, 0);
        c.fill();
        c.fillStyle = '#5aaeff';
        c.fillRect(x - 13, y + 4, 26, 4);
        ell(c, x + 10, y + 5, 3, 3, '#ff9ab0');
        break;
      case 'helmet':
        c.fillStyle = lin(c, y - 6, y + 14, [[0, '#5fd38a'], [1, '#2f8a5a']]);
        c.beginPath();
        c.arc(x, y + 12, 17, Math.PI, 0);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,.35)';
        c.fillRect(x - 3, y - 5, 6, 17);
        c.fillStyle = '#1d2238';
        rr(c, x - 18, y + 10, 36, 4, 2);
        c.fill();
        c.strokeStyle = '#1d2238';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(x - 15, y + 14);
        c.lineTo(x - 13, y + 30);
        c.moveTo(x + 15, y + 14);
        c.lineTo(x + 13, y + 30);
        c.stroke();
        break;
      case 'chef':
        c.fillStyle = '#ffffff';
        rr(c, x - 12, y + 0, 24, 10, 2);
        c.fill();
        [[-8, -6, 8], [0, -10, 9], [8, -6, 8]].forEach(([dx, dy, r]) => ell(c, x + dx, y + dy, r, r, '#ffffff'));
        c.strokeStyle = 'rgba(150,160,190,.5)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x - 4, y + 1);
        c.lineTo(x - 4, y + 9);
        c.moveTo(x + 4, y + 1);
        c.lineTo(x + 4, y + 9);
        c.stroke();
        break;
      case 'roseband': {
        // three roses on a gold circlet, pearls between them, ribbons down the back
        if (!nap)
          [-1, 1].forEach(d => {
            c.strokeStyle = d < 0 ? '#ff9ac4' : '#ffc4dc';
            c.lineWidth = 3;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(x + d * 3, y + 12);
            c.quadraticCurveTo(x + d * 12, y + 24, x + d * 7, y + 38);
            c.stroke();
          });
        ell(c, x, y + 7, 16.5, 5, null, '#c8902a', 4);
        ell(c, x, y + 6.4, 16.5, 5, null, '#ffd86a', 2.4);
        const rose = (dx, dy, r, a, b) => {
          [[-1, 0.5], [1, 0.5]].forEach(([q, w]) => {
            c.fillStyle = '#4fa860';
            c.beginPath();
            c.ellipse(x + dx + q * r * 1.05, y + dy + r * w, r * 0.62, r * 0.32, q * 0.6, 0, TAU);
            c.fill();
          });
          for (let i = 0; i < 5; i++) ell(c, x + dx + Math.cos(i * 1.257 + 0.3) * r * 0.48, y + dy + Math.sin(i * 1.257 + 0.3) * r * 0.48, r * 0.62, r * 0.62, i % 2 ? a : b);
          ell(c, x + dx, y + dy, r * 0.62, r * 0.6, a);
          c.strokeStyle = shade(a, 0.68);
          c.lineWidth = 1;
          c.beginPath();
          c.arc(x + dx, y + dy, r * 0.42, 0.4, 4.4);
          c.arc(x + dx + r * 0.06, y + dy, r * 0.18, 3.6, 7.4);
          c.stroke();
        };
        rose(-12, 3, 5, '#ff8ab8', '#ffb4d2');
        rose(12, 3, 5, '#ff8ab8', '#ffb4d2');
        rose(0, -1, 6.6, '#f0487a', '#ff7aa2');
        [[-6.5, -0.4], [6.5, -0.4], [-17, 7], [17, 7]].forEach(([dx, dy]) => ell(c, x + dx, y + dy, 1.7, 1.7, '#fffafc', '#e0c8d8', 0.6));
        break;
      }
      case 'hennin': {
        // the tall cone of a fairy-tale princess, a gauzy veil flowing from its tip
        if (nap) {
          // asleep the cone has slumped to one side, the veil bunched beside the face
          c.fillStyle = 'rgba(255,214,236,.6)';
          c.beginPath();
          c.moveTo(x + 17, y - 14);
          c.bezierCurveTo(x + 27, y - 8, x + 25, y + 12, x + 20, y + 24);
          c.quadraticCurveTo(x + 17, y + 14, x + 14, y + 4);
          c.fill();
          c.fillStyle = lin(c, y - 20, y + 10, [[0, '#ffb8d8'], [1, '#e8689f']]);
          c.beginPath();
          c.moveTo(x - 14, y + 7);
          c.quadraticCurveTo(x - 8, y - 20, x + 6, y - 21);
          c.quadraticCurveTo(x + 14, y - 21, x + 18, y - 13);
          c.quadraticCurveTo(x + 13, y - 11, x + 15, y + 7);
          c.fill();
          star4(c, x + 18, y - 13, 4.4, '#fff2b0');
        } else {
          // gauze over the back of the head, wider towards the ground, and a long strand from the tip
          c.fillStyle = lin(c, y + 6, y + 50, [[0, 'rgba(255,232,245,.42)'], [0.6, 'rgba(255,214,236,.26)'], [1, 'rgba(255,214,236,.1)']]);
          c.beginPath();
          c.moveTo(x - 15, y + 8);
          c.bezierCurveTo(x - 18, y + 24, x - 20, y + 36, x - 23, y + 47);
          c.quadraticCurveTo(x - 12, y + 52, x, y + 48);
          c.quadraticCurveTo(x + 12, y + 52, x + 23, y + 47);
          c.bezierCurveTo(x + 20, y + 36, x + 18, y + 24, x + 15, y + 8);
          c.fill();
          c.strokeStyle = 'rgba(255,255,255,.4)';
          c.lineWidth = 1;
          c.beginPath();
          [-0.5, 0, 0.5].forEach(q => {
            c.moveTo(x + q * 18, y + 14);
            c.quadraticCurveTo(x + q * 22, y + 30, x + q * 30, y + 46);
          });
          c.stroke();
          c.fillStyle = lin(c, y - 32, y + 46, [[0, 'rgba(255,240,250,.85)'], [1, 'rgba(255,206,232,.2)']]);
          c.beginPath();
          c.moveTo(x + 6, y - 31);
          c.bezierCurveTo(x + 24, y - 25, x + 28, y + 10, x + 25, y + 42);
          c.bezierCurveTo(x + 20, y + 16, x + 17, y - 8, x + 6, y - 31);
          c.fill();
          c.fillStyle = lin(c, y - 32, y + 10, [[0, '#ffd0e6'], [0.5, '#ff94c2'], [1, '#e0609c']]);
          c.beginPath();
          c.moveTo(x - 14, y + 7);
          c.lineTo(x + 5, y - 32);
          c.quadraticCurveTo(x + 7, y - 33, x + 8, y - 31);
          c.lineTo(x + 15, y + 7);
          c.quadraticCurveTo(x, y + 13, x - 14, y + 7);
          c.fill();
          c.strokeStyle = 'rgba(255,255,255,.65)';
          c.lineWidth = 1.5;
          [[-7.4, -5.6, 12.6], [-1.4, -17.6, 10]].forEach(([dx, dy, xr]) => {
            c.beginPath();
            c.moveTo(x + dx, y + dy);
            c.quadraticCurveTo(x + (dx + xr) / 2, y + dy + 4.4, x + xr, y + dy);
            c.stroke();
          });
          star4(c, x + 6.4, y - 32, 5, '#fff2b0');
        }
        // a small gold crown round the brim
        c.fillStyle = lin(c, y - 2, y + 12, [[0, '#fff2a8'], [1, '#e0a02e']]);
        c.beginPath();
        c.moveTo(x - 16, y + 10);
        [[-17, 0], [-10, 5], [-6, -1], [0, 6], [6, -1], [10, 5], [17, 0]].forEach(([dx, dy]) => c.lineTo(x + dx, y + dy));
        c.lineTo(x + 16, y + 10);
        c.quadraticCurveTo(x, y + 16, x - 16, y + 10);
        c.fill();
        [[-17, 0], [-6, -1], [6, -1], [17, 0]].forEach(([dx, dy]) => ell(c, x + dx, y + dy, 1.5, 1.5, '#ffffff'));
        ell(c, x, y + 9.6, 2, 2, '#ff5a94');
        ell(c, x - 9, y + 8.6, 1.4, 1.4, '#8ae0ff');
        ell(c, x + 9, y + 8.6, 1.4, 1.4, '#8ae0ff');
        break;
      }
      case 'tiara': {
        // a silver band of diamonds, a tall centre stone
        c.drawImage(glow('#e8f4ff', 64), x - 22, y - 18, 44, 30);
        c.fillStyle = lin(c, y - 14, y + 6, [[0, '#ffffff'], [1, '#a8b8d0']]);
        c.beginPath();
        c.moveTo(x - 16, y + 6);
        c.lineTo(x - 13, y - 2);
        c.lineTo(x - 7, y + 1);
        c.lineTo(x, y - 12);
        c.lineTo(x + 7, y + 1);
        c.lineTo(x + 13, y - 2);
        c.lineTo(x + 16, y + 6);
        c.quadraticCurveTo(x, y + 2, x - 16, y + 6);
        c.fill();
        c.fillStyle = '#7ee8ff';
        c.beginPath();
        c.moveTo(x, y - 9);
        c.lineTo(x + 3, y - 4);
        c.lineTo(x, y + 1);
        c.lineTo(x - 3, y - 4);
        c.fill();
        ell(c, x - 11, y + 2, 1.8, 1.8, '#ff9ab8');
        ell(c, x + 11, y + 2, 1.8, 1.8, '#ff9ab8');
        star4(c, x + 4, y - 11, 3, '#ffffff');
        star4(c, x - 12, y - 3, 2.4, '#ffffff');
        break;
      }
      case 'tophatg': {
        c.fillStyle = lin(c, y - 20, y + 8, [[0, '#fff0a0'], [0.5, '#ffc84a'], [1, '#c8842a']]);
        rr(c, x - 19, y + 3, 38, 6, 3);
        c.fill();
        rr(c, x - 11, y - 20, 22, 25, 3);
        c.fill();
        c.fillStyle = '#1d2238';
        c.fillRect(x - 11, y - 2, 22, 5);
        ell(c, x + 6, y + 0.5, 2.4, 2.4, '#e0475f');
        ell(c, x + 5.4, y - 0.2, 0.8, 0.8, '#ffffff');
        c.fillStyle = 'rgba(255,255,255,.5)';
        c.fillRect(x - 8, y - 18, 3, 14);
        star4(c, x + 10, y - 17, 3, '#ffffff');
        break;
      }
      case 'kingcrown': {
        c.drawImage(glow('#ffd27a', 64), x - 28, y - 30, 56, 44);
        // red velvet cap inside
        c.fillStyle = '#9a1a3a';
        c.beginPath();
        c.arc(x, y - 4, 13, Math.PI, 0);
        c.fill();
        c.fillStyle = lin(c, y - 22, y + 8, [[0, '#fff4b0'], [0.45, '#ffc84a'], [1, '#b8742a']]);
        c.beginPath();
        c.moveTo(x - 17, y + 8);
        c.lineTo(x - 19, y - 12);
        c.lineTo(x - 10, y - 3);
        c.lineTo(x - 5, y - 18);
        c.lineTo(x, y - 6);
        c.lineTo(x + 5, y - 18);
        c.lineTo(x + 10, y - 3);
        c.lineTo(x + 19, y - 12);
        c.lineTo(x + 17, y + 8);
        c.closePath();
        c.fill();
        // ermine band
        c.fillStyle = '#ffffff';
        rr(c, x - 18, y + 3, 36, 7, 3);
        c.fill();
        c.fillStyle = '#141a33';
        for (let i = -3; i <= 3; i++) c.fillRect(x + i * 5 - 0.6, y + 5, 1.2, 2.4);
        [[-19, -12], [-5, -18], [5, -18], [19, -12]].forEach(([dx, dy]) => ell(c, x + dx, y + dy, 2, 2, '#fff4b0'));
        ell(c, x, y - 1, 3, 3.4, '#e0475f');
        ell(c, x - 10, y + 0, 2, 2, '#5aaeff');
        ell(c, x + 10, y + 0, 2, 2, '#5fd38a');
        // the cross on top
        c.fillStyle = '#ffd27a';
        c.fillRect(x - 1.2, y - 30, 2.4, 10);
        c.fillRect(x - 4, y - 27, 8, 2.4);
        star4(c, x - 13, y - 9, 3, '#ffffff');
        star4(c, x + 8, y - 20, 2.6, '#ffffff');
        break;
      }
      case 'gradcap':
        c.fillStyle = '#1d2238';
        c.beginPath();
        c.arc(x, y + 8, 13, Math.PI, 0);
        c.fill();
        c.beginPath();
        c.moveTo(x - 21, y - 1);
        c.lineTo(x, y - 9);
        c.lineTo(x + 21, y - 1);
        c.lineTo(x, y + 7);
        c.closePath();
        c.fill();
        c.fillStyle = '#333c57';
        c.beginPath();
        c.moveTo(x - 17, y - 1);
        c.lineTo(x, y - 7);
        c.lineTo(x + 17, y - 1);
        c.lineTo(x, y + 4);
        c.closePath();
        c.fill();
        ell(c, x, y - 1, 2, 1.4, '#ffd23a');
        c.strokeStyle = '#ffd23a';
        c.lineWidth = 1.4;
        c.beginPath();
        c.moveTo(x, y - 1);
        c.quadraticCurveTo(x + 12, y, x + 14, y + 10);
        c.stroke();
        c.fillStyle = '#ffd23a';
        c.fillRect(x + 12.6, y + 9, 3, 6);
        break;
      case 'liond':
        // the festival lion: red dome, white brows, mirror on the forehead, a fluffy yellow fringe
        [-1, 1].forEach(d => {
          ell(c, x + d * 15, y - 2, 5, 6, '#c8283a');
          ell(c, x + d * 15, y - 1, 2.6, 3.4, '#ffd23a');
        });
        c.fillStyle = lin(c, y - 12, y + 16, [[0, '#ff5a4a'], [1, '#c81e36']]);
        c.beginPath();
        c.arc(x, y + 9, 17, Math.PI, 0);
        c.lineTo(x + 16, y + 13);
        c.lineTo(x - 16, y + 13);
        c.fill();
        for (let i = -3; i <= 3; i++) ell(c, x + i * 5.2, y + 14 - Math.abs(i) * 0.4, 3.4, 3.2, i % 2 ? '#fff4d6' : '#ffd23a');
        [-1, 1].forEach(d => {
          ell(c, x + d * 7, y - 1, 5, 2.4, '#ffffff');
          ell(c, x + d * 7, y + 5, 4.2, 4.2, '#ffffff');
          ell(c, x + d * 7, y + 5.4, 2.2, 2.6, '#141a33');
          ell(c, x + d * 7 - 0.8, y + 4.4, 0.9, 0.9, '#ffffff');
        });
        ell(c, x, y - 1.5, 2.6, 2.6, '#bff0ff', '#ffd23a', 1.2);
        c.strokeStyle = '#ffd23a';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x, y - 8);
        c.lineTo(x, y - 13);
        c.stroke();
        ell(c, x, y - 15, 3.8, 3.8, '#ffd23a');
        ell(c, x - 1.1, y - 16, 1.2, 1.2, '#fff6c8');
        break;
      case 'chickh':
        // a round chick asleep on the head, still wearing half its shell
        c.fillStyle = lin(c, y - 10, y + 14, [[0, '#ffec8a'], [1, '#ffc93a']]);
        c.beginPath();
        c.arc(x, y + 9, 16.5, Math.PI, 0);
        c.lineTo(x + 15, y + 13);
        c.lineTo(x - 15, y + 13);
        c.fill();
        c.fillStyle = '#fffaf0';
        c.beginPath();
        c.moveTo(x - 13, y - 1);
        for (let i = 0; i <= 6; i++) c.lineTo(x - 13 + i * 4.33, y - 1 + (i % 2 ? 4 : 0));
        c.quadraticCurveTo(x + 9, y - 15, x, y - 15);
        c.quadraticCurveTo(x - 9, y - 15, x - 13, y - 1);
        c.fill();
        c.strokeStyle = '#4a3020';
        c.lineWidth = 1.4;
        c.lineCap = 'round';
        [-1, 1].forEach(d => {
          c.beginPath();
          c.arc(x + d * 7, y + 5, 2.2, 0.2, Math.PI - 0.2);
          c.stroke();
          ell(c, x + d * 11, y + 8.5, 2.2, 1.4, '#ffab8a');
          ell(c, x + d * 17, y + 9, 3, 5, '#ffd65a');
        });
        c.fillStyle = '#ff9a3d';
        c.beginPath();
        c.moveTo(x - 2.6, y + 7.5);
        c.lineTo(x + 2.6, y + 7.5);
        c.lineTo(x, y + 11);
        c.fill();
        break;
      case 'dragonh':
        c.fillStyle = lin(c, y - 8, y + 16, [[0, '#e0475f'], [1, '#9a2a3a']]);
        c.beginPath();
        c.arc(x, y + 12, 17, Math.PI, 0);
        c.fill();
        c.fillStyle = '#ffd27a';
        for (let i = -2; i <= 2; i++) {
          c.beginPath();
          c.moveTo(x + i * 6 - 3, y - 3 + Math.abs(i) * 2.5);
          c.lineTo(x + i * 6, y - 11 + Math.abs(i) * 3);
          c.lineTo(x + i * 6 + 3, y - 3 + Math.abs(i) * 2.5);
          c.fill();
        }
        c.strokeStyle = '#ffd27a';
        c.lineWidth = 2.4;
        c.lineCap = 'round';
        [-1, 1].forEach(d => {
          c.beginPath();
          c.moveTo(x + d * 10, y);
          c.quadraticCurveTo(x + d * 17, y - 8, x + d * 14, y - 16);
          c.stroke();
        });
        ell(c, x - 7, y + 8, 2.4, 2.4, '#ffffff');
        ell(c, x + 7, y + 8, 2.4, 2.4, '#ffffff');
        ell(c, x - 7, y + 8, 1.2, 1.4, '#141a33');
        ell(c, x + 7, y + 8, 1.2, 1.4, '#141a33');
        break;
      default:
    }
  }
  // returns a cached sprite of a player from behind: 64 x 120 design px, feet at the bottom centre
  const pCache = new Map();
  // seen from behind; `nap` 1..4 = lying on the mat, so a sleeping face shows (four of them) and there is no shadow at the feet
  // part: '' everything; the layers of somebody with long hair, so that it can sway: 'body' without hair and hat; 'bare' with
  // the hair but without the hat (a fish has borrowed it)
  function person(hair, hood, look, k, fit, nap, part) {
    const key = `${part || ''}|${hair}|${hood}|${look}|${k}|${fit ? fit.id : ''}|${nap || 0}`;
    if (pCache.has(key)) return pCache.get(key);
    if (pCache.size > 160) pCache.clear();
    const W = 64;
    const H = 120;
    const c = mkCanvas(W * k, H * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    const cx = 32;
    const fy = 114;
    if (!nap) ell(g, cx, fy + 2, 16, 4, 'rgba(0,0,0,.3)');
    const full = hair;
    const long = part !== 'body' && maneOf(hair, look);
    hair = hair.split('|')[0];
    if (long && nap) mane(g, cx, fy, full, look, 1, part !== 'bare');
    g.fillStyle = '#2b3152';
    rr(g, cx - 11, fy - 14, 9, 14, 3);
    g.fill();
    rr(g, cx + 2, fy - 14, 9, 14, 3);
    g.fill();
    if (fit) hood = fit.col;
    g.fillStyle = lin(g, fy - 46, fy - 10, [[0, hood], [1, shade(hood, 0.72)]]);
    rr(g, cx - 17, fy - 46, 34, 36, 12);
    g.fill();
    if (fit) {
      g.save();
      rr(g, cx - 17, fy - 46, 34, 36, 12);
      g.clip();
      if (fit.trim) {
        g.fillStyle = fit.trim;
        g.fillRect(cx - 17, fy - 17, 34, 7);
        g.fillRect(cx - 1.5, fy - 40, 3, 24);
      }
      if (fit.quilt) {
        g.strokeStyle = 'rgba(120,140,180,.45)';
        g.lineWidth = 1.2;
        for (let yy = fy - 38; yy < fy - 10; yy += 7) {
          g.beginPath();
          g.moveTo(cx - 17, yy);
          g.lineTo(cx + 17, yy);
          g.stroke();
        }
      }
      if (fit.knit) {
        g.fillStyle = fit.knit;
        g.fillRect(cx - 17, fy - 32, 34, 3);
        g.fillRect(cx - 17, fy - 22, 34, 3);
        for (let xx = cx - 14; xx <= cx + 14; xx += 7) {
          g.beginPath();
          g.moveTo(xx, fy - 28);
          g.lineTo(xx + 3, fy - 25.5);
          g.lineTo(xx, fy - 23);
          g.lineTo(xx - 3, fy - 25.5);
          g.fill();
        }
      }
      if (fit.starry) {
        const r = rng(31);
        for (let i = 0; i < 14; i++) ell(g, cx - 16 + r() * 32, fy - 44 + r() * 32, 0.5 + r() * 0.9, 0.5 + r() * 0.9, 'rgba(255,255,255,.9)');
        star4(g, cx + 7, fy - 34, 3, '#ffe08a');
      }
      if (fit.stripes) {
        g.fillStyle = fit.stripes;
        for (let yy = fy - 40; yy < fy - 10; yy += 6) g.fillRect(cx - 17, yy, 34, 2.6);
      }
      if (fit.flora) {
        const r = rng(77);
        for (let i = 0; i < 7; i++) {
          const fx = cx - 13 + r() * 26;
          const fy2 = fy - 42 + r() * 28;
          for (let j = 0; j < 5; j++) ell(g, fx + Math.cos(j * 1.26) * 2.2, fy2 + Math.sin(j * 1.26) * 2.2, 1.7, 1.7, fit.flora);
          ell(g, fx, fy2, 1.1, 1.1, '#ffffff');
        }
      }
      if (fit.buttons) {
        g.fillStyle = 'rgba(0,0,0,.18)';
        g.fillRect(cx - 0.8, fy - 44, 1.6, 34);
        for (let yy = fy - 38; yy < fy - 12; yy += 7) ell(g, cx, yy, 1.6, 1.6, fit.buttons);
        g.fillStyle = 'rgba(0,0,0,.15)';
        g.fillRect(cx - 14, fy - 22, 8, 1.4);
        g.fillRect(cx + 6, fy - 22, 8, 1.4);
      }
      if (fit.pockets) {
        g.fillStyle = fit.pockets;
        [[-13, -36], [4, -36], [-13, -24], [4, -24]].forEach(([dx, dy]) => {
          g.fillRect(cx + dx, fy + dy, 9, 7);
        });
        g.fillStyle = 'rgba(255,255,255,.25)';
        [[-13, -36], [4, -36], [-13, -24], [4, -24]].forEach(([dx, dy]) => g.fillRect(cx + dx, fy + dy, 9, 1.4));
      }
      if (fit.bigstar) {
        g.fillStyle = fit.bigstar;
        g.beginPath();
        for (let i = 0; i < 10; i++) {
          const an = -Math.PI / 2 + (i * Math.PI) / 5;
          const r = i % 2 ? 3.6 : 9;
          g.lineTo(cx + Math.cos(an) * r, fy - 29 + Math.sin(an) * r);
        }
        g.fill();
      }
      if (fit.tux) {
        g.fillStyle = '#f4f7ff';
        g.beginPath();
        g.moveTo(cx - 6, fy - 46);
        g.lineTo(cx, fy - 22);
        g.lineTo(cx + 6, fy - 46);
        g.fill();
        g.fillStyle = '#e0475f';
        g.beginPath();
        g.moveTo(cx - 5, fy - 44);
        g.lineTo(cx, fy - 41);
        g.lineTo(cx + 5, fy - 44);
        g.lineTo(cx + 5, fy - 38);
        g.lineTo(cx, fy - 41);
        g.lineTo(cx - 5, fy - 38);
        g.fill();
      }
      if (fit.bands) {
        ['#ff6a6a', '#ffb84d', '#ffe86a', '#7ee08a', '#6ab8ff', '#a88aff'].forEach((col, i) => {
          g.fillStyle = col;
          g.fillRect(cx - 17, fy - 46 + i * 6, 34, 6);
        });
      }
      if (fit.branch) {
        // a peach branch climbing the back, a rose collar and hem
        g.fillStyle = fit.branch;
        g.fillRect(cx - 17, fy - 14, 34, 4);
        g.strokeStyle = '#7a4a3a';
        g.lineWidth = 1.5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(cx - 13, fy - 14);
        g.quadraticCurveTo(cx - 8, fy - 27, cx + 3, fy - 29);
        g.quadraticCurveTo(cx + 9, fy - 31, cx + 12, fy - 39);
        g.moveTo(cx - 7, fy - 24);
        g.lineTo(cx - 10, fy - 33);
        g.stroke();
        [[-10, -34, 2.3], [-5, -25, 2], [2, -30, 2.5], [11, -39, 2.3], [9, -30, 1.7], [-12, -20, 1.8], [6, -21, 1.7]].forEach(([dx, dy, r]) => {
          for (let j = 0; j < 5; j++) ell(g, cx + dx + Math.cos(j * 1.26) * r, fy + dy + Math.sin(j * 1.26) * r, r * 0.8, r * 0.8, fit.branch);
          ell(g, cx + dx, fy + dy, r * 0.5, r * 0.5, '#fff0a0');
        });
      }
      if (fit.embroid) {
        // gold scrollwork down the front and along the hem
        g.strokeStyle = fit.embroid;
        g.lineWidth = 1.2;
        g.beginPath();
        for (let yy = fy - 42; yy < fy - 12; yy += 8) {
          g.moveTo(cx - 3, yy);
          g.quadraticCurveTo(cx - 9, yy + 2, cx - 6, yy + 5);
          g.moveTo(cx + 3, yy);
          g.quadraticCurveTo(cx + 9, yy + 2, cx + 6, yy + 5);
        }
        g.stroke();
        g.fillStyle = fit.embroid;
        g.fillRect(cx - 17, fy - 15, 34, 2.4);
        g.fillRect(cx - 1, fy - 46, 2, 34);
        for (let xx = cx - 14; xx <= cx + 14; xx += 7) ell(g, xx, fy - 11, 1.3, 1.3, fit.embroid);
      }
      if (fit.gems) {
        // a scatter of diamonds that catch the light
        const r = rng(91);
        for (let i = 0; i < 9; i++) {
          const gx = cx - 15 + r() * 30;
          const gy = fy - 42 + r() * 28;
          if (Math.abs(gx - cx) < 7 && gy < fy - 24) continue;
          g.fillStyle = i % 3 ? '#ffffff' : '#9ae8ff';
          g.beginPath();
          g.moveTo(gx, gy - 2.4);
          g.lineTo(gx + 1.8, gy);
          g.lineTo(gx, gy + 2.4);
          g.lineTo(gx - 1.8, gy);
          g.fill();
        }
        star4(g, cx + 10, fy - 36, 3.4, '#ffffff');
      }
      if (fit.ermine) {
        // white fur trim spotted black, gold clasp
        g.fillStyle = '#f8f8ff';
        g.fillRect(cx - 17, fy - 18, 34, 8);
        g.fillRect(cx - 5, fy - 46, 10, 30);
        g.fillStyle = '#141a33';
        [[-13, -14], [-6, -12], [8, -14], [14, -12], [-1, -40], [1, -31], [-1, -22]].forEach(([dx, dy]) => {
          g.fillRect(cx + dx - 0.6, fy + dy - 1.4, 1.2, 2.8);
          g.fillRect(cx + dx - 1.4, fy + dy - 0.6, 2.8, 1.2);
        });
        ell(g, cx - 6, fy - 42, 2.4, 2.4, '#ffd27a');
        ell(g, cx + 6, fy - 42, 2.4, 2.4, '#ffd27a');
        g.strokeStyle = '#ffd27a';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(cx - 6, fy - 42);
        g.lineTo(cx + 6, fy - 42);
        g.stroke();
      }
      if (fit.shine) {
        g.fillStyle = 'rgba(255,255,255,.45)';
        g.beginPath();
        g.moveTo(cx - 17, fy - 20);
        g.lineTo(cx - 3, fy - 46);
        g.lineTo(cx + 4, fy - 46);
        g.lineTo(cx - 10, fy - 14);
        g.fill();
      }
      g.restore();
    }
    if (fit && fit.gown) gown(g, cx, fy, fit, nap);
    else {
      g.fillStyle = 'rgba(255,255,255,.18)';
      rr(g, cx - 13, fy - 43, 10, 22, 5);
      g.fill();
      g.fillStyle = shade(hood, 0.72);
      g.beginPath();
      g.arc(cx, fy - 44, 13, Math.PI, 0);
      g.fill();
    }
    g.fillStyle = lin(g, fy - 74, fy - 46, [[0, shade(hair, 1.25)], [1, hair]]);
    ell(g, cx, fy - 58, 15, 15, null);
    g.fill();
    ell(g, cx - 15, fy - 56, 3, 4, '#f3c7a6');
    ell(g, cx + 15, fy - 56, 3, 4, '#f3c7a6');
    if (nap) {
      ell(g, cx, fy - 54.5, 12, 10.5, '#ffdcc0');
      ell(g, cx - 7.5, fy - 51, 2.6, 1.7, 'rgba(255,120,130,.5)');
      ell(g, cx + 7.5, fy - 51, 2.6, 1.7, 'rgba(255,120,130,.5)');
      g.strokeStyle = '#3a2430';
      g.lineWidth = 1.5;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(cx - 5, fy - 56, 2.8, 0.25, Math.PI - 0.25);
      g.moveTo(cx + 5 + 2.7, fy - 55.3);
      g.arc(cx + 5, fy - 56, 2.8, 0.25, Math.PI - 0.25);
      g.stroke();
      if (nap === 2) {
        // mouth wide open, a thread of drool
        ell(g, cx, fy - 48.6, 3, 3.4, '#a83a4e');
        ell(g, cx, fy - 46.8, 1.9, 1.3, '#ff9aa8');
        g.fillStyle = '#bfe8ff';
        rr(g, cx + 2, fy - 47.6, 2, 5, 1);
        g.fill();
      } else if (nap === 3) {
        // a happy grin with the tip of the tongue out
        g.strokeStyle = '#a83a4e';
        g.beginPath();
        g.arc(cx, fy - 50.6, 3.2, 0.2, Math.PI - 0.2);
        g.stroke();
        ell(g, cx + 1.4, fy - 46.8, 1.7, 1.9, '#ff8a9a');
      } else if (nap === 4) {
        // blowing out one cheek
        ell(g, cx - 7, fy - 49.6, 3.6, 3, '#ffc8b4');
        ell(g, cx + 1.6, fy - 49.2, 1.3, 1.1, '#a83a4e');
      } else ell(g, cx, fy - 49.5, 1.5, 1.8, '#c0566a');
    }
    if (long) mane(g, cx, fy, full, look, nap ? 2 : 0, part !== 'bare');
    if (part) {
      // the hat is somewhere else
    } else if (nap) {
      // on the pillow a tall hat is squashed a little, or it would hang over the end of the bed
      g.translate(cx, fy - 66);
      g.scale(1, 0.8);
      hat(g, look, 0, -8, nap);
    } else hat(g, look, cx, fy - 74);
    const s = { c, w: W, h: H };
    pCache.set(key, s);
    return s;
  }

  // whoever wears something fit for a princess has long hair to go with it, in their own hair colour; without the hat it is
  // the usual short cut again. Seen from behind it lies over the back, down to the waist
  // `hair` is a colour, or 'colour|kind' for a hairdo of the player's own, which wins over the one a hat brings
  const maneOf = (hair, look) => hair.split('|')[1] || MANE[look] || '';
  // only what hangs down swings; short hair stays in the one cached picture of the player (no extra drawing per frame)
  const sways = (hair, look) => {
    const kind = maneOf(hair, look);
    return !!MANES[kind] || kind === 'pony' || kind === 'twins';
  };
  const MANE = { hennin: 'straight', roseband: 'wavy', flower: 'braid', tiara: 'curls', kingcrown: 'side' };
  const MANES = {
    straight: 'M-15.5 -60C-16.4 -51 -11.6 -47 -12.4 -39C-13 -32 -13.6 -28 -12.6 -23Q-9 -21 -7 -23Q-4 -16 0 -17.4Q4 -16 7 -23Q9 -21 12.6 -23C13.6 -28 13 -32 12.4 -39C11.6 -47 16.4 -51 15.5 -60C14 -77 -14 -77 -15.5 -60Z',
    wavy: 'M-15.5 -60C-18.5 -52 -10.5 -48 -13.4 -41C-17.6 -35 -10.4 -30 -14.6 -23Q-10.4 -17 -7.4 -21Q-3.6 -13 0 -17Q3.6 -13 7.4 -21Q10.4 -17 14.6 -23C10.4 -30 17.6 -35 13.4 -41C10.5 -48 18.5 -52 15.5 -60C14 -77 -14 -77 -15.5 -60Z',
    braid: 'M-15.5 -60C-17 -50 -12 -44 -5 -41L5 -41C12 -44 17 -50 15.5 -60C14 -77 -14 -77 -15.5 -60Z',
    curls: 'M-15.5 -60C-18 -48 -14 -36 -8 -30Q0 -24 8 -30C14 -36 18 -48 15.5 -60C14 -77 -14 -77 -15.5 -60Z',
    side: 'M-15.5 -60C-18 -50 -20 -46 -21 -38C-23 -28 -16 -24 -20 -14Q-15 -5 -10 -10Q-3 -8 -3 -18C0 -28 -6 -32 2 -40C10 -44 17 -50 15.5 -60C14 -77 -14 -77 -15.5 -60Z',
  };
  const MANE_IN = {
    straight: 'M-10 -53Q-8.4 -40 -9.4 -25M-4.6 -51Q-4 -36 -4 -21M4.6 -51Q4 -36 4 -21M10 -53Q8.4 -40 9.4 -25',
    wavy: 'M-10 -53C-12.6 -46 -6.4 -42 -9.4 -35C-11.6 -30 -8 -27 -9.4 -23M-3.4 -51C-6 -44 -.4 -39 -3.4 -32C-5.4 -27 -2 -23 -3.4 -19M4.4 -51C2 -44 7.4 -39 4.4 -32C2.4 -27 6 -23 4.4 -19',
    braid: 'M-10 -57Q-8 -48 -2 -44M10 -57Q8 -48 2 -44M-4 -60Q-3 -50 -1 -46M4 -60Q3 -50 1 -46',
    curls: 'M-9 -54Q-8 -42 -3 -32M0 -52V-30M9 -54Q8 -42 3 -32',
    side: 'M10 -56Q2 -46 -6 -38Q-12 -30 -10 -14M2 -58Q-6 -50 -12 -40Q-17 -30 -14 -13M-7 -58Q-13 -50 -16 -40',
  };
  // hairdos that end above the shoulders or are tied up. The tall ones are cut flat under a hat
  const CAP = 'M-15.4 -60C-16 -51 -9 -45.4 0 -45.4C9 -45.4 16 -51 15.4 -60C14 -77 -14 -77 -15.4 -60Z';
  const HAIRDO = {
    neat: { p: 'M-15.4 -59C-16.4 -52 -12 -47.6 -9 -46.6L-6 -49.4L-3 -45L0 -48.4L3 -45L6 -49.4L9 -46.6C12 -47.6 16.4 -52 15.4 -59C14 -78 -14 -78 -15.4 -59Z', q: 'M-10.4 -66Q-11.4 -58 -9 -51M-4 -69Q-5 -58 -3.4 -50M4 -69Q5 -58 3.4 -50M10.4 -66Q11.4 -58 9 -51' },
    messy: { p: 'M-15.5 -56L-19 -62L-15.4 -64Q-16 -70 -10 -72L-10.6 -77L-4 -74L0 -78.6L4 -74L11 -76.6L10.4 -71.6Q16 -70 15.4 -64L19 -61L15.5 -56Q13 -48 8 -46.6L4 -49L0 -44.6L-4 -49L-8 -46.6Q-13 -48 -15.5 -56Z', q: 'M-9 -66Q-8 -57 -5 -51M0 -70V-50M9 -66Q8 -57 5 -51' },
    bowl: { p: 'M-17 -55.4C-20 -79 20 -79 17 -55.4Q9 -51.4 0 -51.4Q-9 -51.4 -17 -55.4Z', q: 'M-11 -66Q-12 -60 -11.4 -55M-4 -70Q-4.6 -60 -4.2 -53.4M4 -70Q4.6 -60 4.2 -53.4M11 -66Q12 -60 11.4 -55' },
    bob: { p: 'M-15.5 -60C-20.6 -52 -19 -45 -17 -39.6Q-12.4 -36.8 -8 -39Q0 -36 8 -39Q12.4 -36.8 17 -39.6C19 -45 20.6 -52 15.5 -60C14 -77.4 -14 -77.4 -15.5 -60Z', q: 'M-10.6 -58Q-13 -49 -11.6 -41M-4 -60Q-5 -50 -4.4 -40.4M4 -60Q5 -50 4.4 -40.4M10.6 -58Q13 -49 11.6 -41' },
    mullet: { p: 'M-15.4 -60C-16 -53 -11.6 -50 -12 -44C-12.4 -39 -15.6 -36 -13 -30L-8 -35.4L-4.4 -27.6L0 -34.6L4.4 -27.6L8 -35.4L13 -30C15.6 -36 12.4 -39 12 -44C11.6 -50 16 -53 15.4 -60C14 -78.4 -14 -78.4 -15.4 -60Z', q: 'M-8 -54Q-10 -46 -8.6 -38M-2.4 -54Q-3.4 -44 -3.6 -34M2.4 -54Q3.4 -44 3.6 -34M8 -54Q10 -46 8.6 -38' },
    spiky: { tall: 1, p: 'M-15 -51L-22.6 -57L-17 -61.4L-24.6 -71L-14.6 -70.4L-16 -83L-6.6 -76L-.6 -89L5.6 -76L15.4 -83.6L14.6 -70.4L24.6 -70.6L17 -61.4L22.6 -56.4L15 -51Q9 -45 5 -48.6L0 -42.6L-5 -48.6Q-9 -45 -15 -51Z', q: 'M-10 -57L-15 -66M-5 -60L-9 -74M0 -58V-78M5 -60L9 -74M10 -57L15 -66' },
    pony: { p: CAP, q: 'M-12 -56Q-8 -63 -2 -66M12 -56Q8 -63 2 -66M-6 -48Q-5 -58 -1.4 -64M6 -48Q5 -58 1.4 -64' },
    twins: { p: CAP, q: 'M0 -74V-46M-3 -52Q-8 -58 -13 -61M3 -52Q8 -58 13 -61M-3 -64Q-8 -66 -12.6 -65M3 -64Q8 -66 12.6 -65' },
    buns: { p: CAP, q: 'M0 -74V-46M-3 -52Q-8 -60 -10 -69M3 -52Q8 -60 10 -69' },
    topbun: { p: CAP, q: 'M-12 -55Q-8 -65 -2 -71M12 -55Q8 -65 2 -71M-5 -47Q-4 -60 -1 -69M5 -47Q4 -60 1 -69' },
    mohawk: { tall: 1, p: '', q: '' },
    afro: { tall: 1, p: '', q: '' },
    curly: { p: '', q: '' },
  };
  // round curls all over the head
  function curlHead(g, hair, cy, ring, r, n) {
    const at = [];
    for (let i = 0; i < n; i++) at.push([Math.cos((i / n) * 6.283 + 0.3) * ring, cy + Math.sin((i / n) * 6.283 + 0.3) * ring * 0.94]);
    at.forEach(([x, y]) => ell(g, x, y, r, r, shade(hair, 0.98), shade(hair, 0.62), 1.4));
    ell(g, 0, cy, ring + r * 0.35, ring + r * 0.2, shade(hair, 1.02));
    const rows = Math.max(2, Math.round(ring / 4));
    for (let j = 0; j < rows; j++) {
      const q = (ring * (j + 0.25)) / rows;
      const m = Math.max(1, Math.round((q * 6.283) / 7.4));
      for (let i = 0; i < m; i++) at.push([Math.cos((i / m) * 6.283 + j) * q, cy + Math.sin((i / m) * 6.283 + j) * q * 0.94]);
    }
    at.forEach(([x, y]) => {
      g.strokeStyle = shade(hair, 0.7);
      g.lineWidth = 1;
      g.beginPath();
      g.arc(x, y, r * 0.52, 0.4, 3.6);
      g.stroke();
      g.strokeStyle = shade(hair, y < cy ? 1.6 : 1.3);
      g.beginPath();
      g.arc(x, y, r * 0.52, 3.8, 5.4);
      g.stroke();
    });
  }
  function hairdo(g, hair, kind) {
    const lock = (d, x) => {
      const p = new Path2D(d);
      g.fillStyle = maneFill(g, hair);
      g.fill(p);
      g.strokeStyle = shade(hair, 0.62);
      g.lineWidth = 1;
      g.stroke(p);
      if (!x) return;
      const q = new Path2D(x);
      g.strokeStyle = shade(hair, 0.7);
      g.stroke(q);
      g.save();
      g.translate(1.4, 0);
      g.strokeStyle = shade(hair, 1.55);
      g.lineWidth = 0.9;
      g.stroke(q);
      g.restore();
    };
    const knot = (x, y, r) => {
      ell(g, x, y, r, r * 0.94, shade(hair, 1.12), shade(hair, 0.62), 1);
      g.lineWidth = 1;
      g.strokeStyle = shade(hair, 0.72);
      g.beginPath();
      g.arc(x, y, r * 0.55, 0.6, 5);
      g.stroke();
      g.strokeStyle = shade(hair, 1.6);
      g.beginPath();
      g.arc(x, y, r * 0.72, 3.5, 5);
      g.stroke();
    };
    if (kind === 'afro') return curlHead(g, hair, -63, 14.6, 6.6, 13);
    if (kind === 'curly') return curlHead(g, hair, -60.4, 11.6, 4.8, 12);
    if (kind === 'mohawk') {
      // shaved sides, the crest from the brow to the nape
      ell(g, 0, -58, 15.2, 15.2, '#e3b898');
      g.save();
      g.globalAlpha = 0.28;
      ell(g, 0, -59, 14.6, 14, shade(hair, 0.5));
      g.restore();
      return lock('M-4.6 -45C-6.4 -56 -6.4 -66 -5.4 -72L-8.4 -82L-3.6 -79.4L-3 -90L0 -82.6L3.6 -91L4 -79.4L8.6 -82L5.4 -72C6.4 -66 6.4 -56 4.6 -45L0 -40Z', 'M-2.6 -50V-76M2.4 -50V-77');
    }
    const o = HAIRDO[kind];
    if (kind === 'buns') [-1, 1].forEach(d => knot(d * 11.4, -75, 7.4));
    if (kind === 'topbun') knot(0, -78.6, 7.8);
    lock(o.p, o.q);
    g.strokeStyle = 'rgba(255,255,255,.45)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(-9.6, -65);
    g.quadraticCurveTo(-6.4, -69.6, -1.6, -70.4);
    g.stroke();
    if (kind === 'pony') {
      lock('M-3.6 -66C-12.4 -61 -9 -50 -9.6 -41C-10 -33 -5.4 -27 -1.4 -17C1 -23 9.4 -29 9.4 -41C9.4 -50 12.4 -61 3.6 -66Z', 'M-3.4 -60C-6.4 -50 -5 -38 -2.4 -27M2.6 -60C5.4 -50 5.4 -40 1.6 -28');
      rr(g, -4.6, -69, 9.2, 4.8, 2.3);
      g.fillStyle = '#ff6f8f';
      g.fill();
    } else if (kind === 'twins')
      [-1, 1].forEach(d => {
        lock(`M${d * 13} -66C${d * 28} -68 ${d * 27.6} -52 ${d * 24.6} -44C${d * 22} -36 ${d * 26} -31 ${d * 20.4} -21C${d * 18.6} -28 ${d * 13.6} -33 ${d * 15.6} -43C${d * 17.4} -52 ${d * 12} -58 ${d * 13} -66Z`, `M${d * 19} -60C${d * 23} -52 ${d * 18.6} -42 ${d * 20} -31`);
        bow(g, d * 14.6, -64, 4.6, '#ff6f8f');
      });
    else if (kind === 'topbun') {
      // a gold hairpin with a pearl
      g.strokeStyle = '#ffc83a';
      g.lineWidth = 1.7;
      g.beginPath();
      g.moveTo(-12, -73);
      g.lineTo(12.6, -83.6);
      g.stroke();
      ell(g, 13.4, -84, 2.5, 2.5, '#fff1f7', '#e08ab0', 0.8);
      g.lineWidth = 0.9;
      g.beginPath();
      g.moveTo(13.4, -81.6);
      g.lineTo(13.8, -76);
      g.stroke();
      ell(g, 13.8, -75, 1.5, 1.9, '#e0475f');
    }
  }
  const maneFill = (g, hair) => lin(g, -74, -8, [[0, shade(hair, 1.34)], [0.4, shade(hair, 1.1)], [1, shade(hair, 0.86)]]);
  // a ringlet: beads getting smaller, each with its own shine
  function ringlet(g, hair, x, y, n, r, bend) {
    for (let i = n - 1; i >= 0; i--) {
      const q = r * (1 - i * 0.09);
      const px = x + bend * Math.sin(i * 0.9);
      const py = y + i * r * 1.12;
      ell(g, px, py, q, q * 0.82, i % 2 ? shade(hair, 1.04) : shade(hair, 1.2), shade(hair, 0.62), 0.8);
      g.strokeStyle = shade(hair, 1.55);
      g.lineWidth = 1.1;
      g.beginPath();
      g.arc(px, py, q * 0.62, 3.5, 5.1);
      g.stroke();
    }
  }
  const bow = (g, x, y, r, col) => {
    g.fillStyle = col;
    [-1, 1].forEach(d => {
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + d * r * 0.7, y - r * 0.9, x + d * r * 1.25, y - r * 0.55);
      g.quadraticCurveTo(x + d * r * 1.3, y + r * 0.7, x, y);
      g.moveTo(x, y);
      g.lineTo(x + d * r * 0.8, y + r * 1.5);
      g.lineTo(x + d * r * 0.2, y + r * 1.25);
      g.fill();
    });
    ell(g, x, y, r * 0.3, r * 0.3, '#ffffff');
  };
  const daisy = (g, x, y, r, col) => {
    for (let j = 0; j < 5; j++) ell(g, x + Math.cos(j * 1.257) * r, y + Math.sin(j * 1.257) * r, r * 0.8, r * 0.8, col);
    ell(g, x, y, r * 0.6, r * 0.6, '#ffd23a');
  };
  function plait(g, hair, x, y, n) {
    for (let i = 0; i < n; i++) {
      const r = 5.6 - i * 0.42;
      [-1, 1].forEach(d => {
        g.save();
        g.translate(x + d * r * 0.42, y + i * 5 + (d > 0 ? 2.4 : 0));
        g.rotate(d * 0.7);
        ell(g, 0, 0, r * 0.62, r * 0.98, shade(hair, d > 0 ? 1.08 : 1.24), shade(hair, 0.6), 0.8);
        g.strokeStyle = shade(hair, 1.6);
        g.lineWidth = 0.9;
        g.beginPath();
        g.moveTo(-r * 0.16, -r * 0.6);
        g.quadraticCurveTo(r * 0.06, 0, -r * 0.1, r * 0.55);
        g.stroke();
        g.restore();
      });
    }
    const e = y + n * 5 + 1;
    ell(g, x, e + 3.6, 3, 4.6, shade(hair, 1.1), shade(hair, 0.6), 0.8);
    bow(g, x, e, 4.6, '#ff8ab8');
  }
  // how: 0 seen from behind; asleep: 1 spread on the pillow behind the head, 2 the locks in front of the shoulders, which
  // disappear under the blanket and leave the face free
  function mane(g, cx, fy, full, look, how, hatOn) {
    const kind = maneOf(full, look);
    const hair = full.split('|')[0];
    g.save();
    g.translate(cx, fy);
    g.lineCap = g.lineJoin = 'round';
    if (HAIRDO[kind]) {
      // asleep it frames the face from behind the head
      if (how !== 2) {
        if (hatOn && look && (HAIRDO[kind].tall || kind === 'buns' || kind === 'topbun')) {
          g.beginPath();
          g.rect(-32, -68, 64, 70);
          g.clip();
        }
        // in bed the wide ones are pressed in a little, or they would hang over the edge of the wood
        if (how) g.scale(kind === 'twins' ? 0.8 : 0.92, 1);
        hairdo(g, hair, kind);
      }
      return g.restore();
    }
    if (how === 1) {
      const p = new Path2D('M-13 -66C-20 -66 -15.5 -58 -18 -52C-20 -46 -15 -42 -17 -33L17 -33C15 -42 20 -46 18 -52C15.5 -58 20 -66 13 -66C8 -78 -8 -78 -13 -66Z');
      g.fillStyle = shade(hair, 0.92);
      g.fill(p);
      g.strokeStyle = shade(hair, 0.6);
      g.lineWidth = 0.9;
      g.stroke(p);
      return g.restore();
    }
    if (how === 2) {
      if (kind === 'braid') {
        g.translate(14, -46);
        g.scale(0.82, 0.82);
        plait(g, hair, 0, 0, 4);
      } else if (kind === 'curls') [-1, 1].forEach(d => ringlet(g, hair, d * 14.4, -47, 4, 4.4, d * 0.6));
      else
        [-1, 1].forEach(d => {
          if (kind === 'side' && d > 0) return;
          const w = kind === 'straight' ? 0 : 2.4;
          const p = new Path2D(`M${d * 13.4} -61C${d * (18.5 + w)} -54 ${d * (15 - w)} -46 ${d * (17.4 + w * 0.4)} -34L${d * 9.6} -34C${d * (9.6 - w * 0.6)} -42 ${d * 13} -50 ${d * 13.4} -61Z`);
          g.fillStyle = maneFill(g, hair);
          g.fill(p);
          g.strokeStyle = shade(hair, 0.62);
          g.lineWidth = 0.8;
          g.stroke(p);
          g.strokeStyle = shade(hair, 1.6);
          g.beginPath();
          g.moveTo(d * 14.6, -56);
          g.quadraticCurveTo(d * 15.2, -48, d * 13.6, -38);
          g.stroke();
        });
      return g.restore();
    }
    const p = new Path2D(MANES[kind]);
    g.fillStyle = maneFill(g, hair);
    g.fill(p);
    g.strokeStyle = shade(hair, 0.62);
    g.lineWidth = 1;
    g.stroke(p);
    const inner = new Path2D(MANE_IN[kind]);
    g.strokeStyle = shade(hair, 0.7);
    g.lineWidth = 1.1;
    g.stroke(inner);
    g.save();
    g.translate(1.5, 0);
    g.strokeStyle = shade(hair, 1.55);
    g.lineWidth = 0.9;
    g.stroke(inner);
    g.restore();
    // the ring of light round the crown of the head
    g.strokeStyle = 'rgba(255,255,255,.5)';
    g.lineWidth = 2.2;
    g.beginPath();
    g.moveTo(-10.4, -57);
    g.quadraticCurveTo(-6, -53.4, -2, -54.6);
    g.moveTo(1.6, -53.6);
    g.quadraticCurveTo(6.4, -53, 10.4, -56.6);
    g.stroke();
    if (kind === 'braid') {
      plait(g, hair, 0, -41, 5);
      [[-3.4, -36, '#ffffff'], [3.6, -28, '#ffb0cc'], [-2.6, -20, '#ffe08a']].forEach(([x, y, c]) => daisy(g, x, y, 1.7, c));
    } else if (kind === 'curls') {
      [-1, 1].forEach(d => {
        ringlet(g, hair, d * 15.4, -48, 6, 4.9, d * 0.8);
        ringlet(g, hair, d * 6.4, -38, 5, 4.6, -d * 0.7);
      });
      bow(g, 0, -45, 7, '#9ad8ff');
    } else if (kind === 'side') {
      bow(g, -13, -30, 5.4, '#e0475f');
      star4(g, -7, -44, 3, '#ffe9a8');
    }
    g.restore();
  }
  // the two moving layers over a 'body': the hair, and the hat with whatever hangs from it. 64 x 120 like the player
  const maneSpr = (hair, look, k) => sprite(`mane:${hair}:${look}`, 64, 120, k, g => mane(g, 32, 114, hair, look, 0, true));
  const lidSpr = (look, k) => sprite(`lid:${look}`, 64, 120, k, g => hat(g, look, 32, 40));

  // a ball gown from behind: laced bodice, puff sleeves, a big bow and a skirt in three tiers. Asleep it is gathered in, so
  // the quilt still covers it
  function gown(g, cx, fy, fit, nap) {
    const a = fit.col;
    const b = fit.gown;
    const W = nap ? 18.5 : 26;
    const hem = fy - (nap ? 3 : 1);
    const tier = (y0, w0, y1, w1, top, low) => {
      g.fillStyle = lin(g, y0, y1, [[0, top], [1, low]]);
      g.beginPath();
      g.moveTo(cx - w0, y0);
      g.bezierCurveTo(cx - w0 - 2, y0 + 5, cx - w1, y1 - 9, cx - w1, y1 - 2);
      const n = 6;
      for (let i = 0; i < n; i++) {
        const xa = cx - w1 + (2 * w1 * i) / n;
        const xb = cx - w1 + (2 * w1 * (i + 1)) / n;
        g.quadraticCurveTo((xa + xb) / 2, y1 + 3.4, xb, y1 - 2);
      }
      g.bezierCurveTo(cx + w1, y1 - 9, cx + w0 + 2, y0 + 5, cx + w0, y0);
      g.fill();
      g.strokeStyle = b;
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(cx - w1, y1 - 2);
      for (let i = 0; i < n; i++) g.quadraticCurveTo(cx - w1 + (2 * w1 * (i + 0.5)) / n, y1 + 3.4, cx - w1 + (2 * w1 * (i + 1)) / n, y1 - 2);
      g.stroke();
    };
    tier(fy - 20, W * 0.6, hem, W, shade(a, 0.92), shade(a, 0.7));
    tier(fy - 25, W * 0.5, fy - 9, W * 0.84, a, shade(a, 0.82));
    tier(fy - 29, 9.5, fy - 18, W * 0.64, shade(a, 1.25), a);
    // folds and a scatter of tiny stars
    g.strokeStyle = 'rgba(70,20,70,.16)';
    g.lineWidth = 1.2;
    g.beginPath();
    [-0.6, -0.2, 0.2, 0.6].forEach(q => {
      g.moveTo(cx + q * 13, fy - 23);
      g.quadraticCurveTo(cx + q * W * 0.8, fy - 14, cx + q * W * 1.2, hem - 3);
    });
    g.stroke();
    [[-0.68, -6, 2.4], [0.5, -5, 2.6], [-0.1, -7, 1.8], [0.74, -11, 1.8], [-0.4, -14, 1.8], [0.24, -15, 1.6]].forEach(([q, dy, r]) => star4(g, cx + q * W, fy + dy, r, '#ffffff'));
    // the back, the bodice and its lacing
    ell(g, cx, fy - 43, 11.5, 6, '#ffdcc0');
    g.fillStyle = lin(g, fy - 43, fy - 26, [[0, shade(a, 1.18)], [1, shade(a, 0.86)]]);
    g.beginPath();
    g.moveTo(cx - 12.5, fy - 40);
    g.quadraticCurveTo(cx, fy - 34, cx + 12.5, fy - 40);
    g.quadraticCurveTo(cx + 11, fy - 32, cx + 10, fy - 26);
    g.lineTo(cx - 10, fy - 26);
    g.quadraticCurveTo(cx - 11, fy - 32, cx - 12.5, fy - 40);
    g.fill();
    g.strokeStyle = b;
    g.lineWidth = 1.1;
    g.beginPath();
    for (let i = 0; i < 3; i++) {
      g.moveTo(cx - 2.4, fy - 36 + i * 3);
      g.lineTo(cx + 2.4, fy - 33.4 + i * 3);
      g.moveTo(cx + 2.4, fy - 36 + i * 3);
      g.lineTo(cx - 2.4, fy - 33.4 + i * 3);
    }
    g.stroke();
    [-1, 1].forEach(d => {
      ell(g, cx + d * 14, fy - 38, 5.6, 5.4, lin(g, fy - 44, fy - 32, [[0, shade(a, 1.4)], [1, a]]), shade(a, 0.75), 0.8);
      ell(g, cx + d * 14.6, fy - 33.4, 3.8, 1.5, b);
      ell(g, cx + d * 16, fy - 29.4, 2.7, 4, '#ffdcc0');
    });
    // the bow
    g.fillStyle = b;
    [-1, 1].forEach(d => {
      g.beginPath();
      g.moveTo(cx, fy - 25);
      g.quadraticCurveTo(cx + d * 6, fy - 33, cx + d * 10.5, fy - 28.5);
      g.quadraticCurveTo(cx + d * 11, fy - 22, cx, fy - 25);
      g.fill();
      g.beginPath();
      g.moveTo(cx, fy - 25);
      g.lineTo(cx + d * 7.4, fy - 13);
      g.lineTo(cx + d * 2.6, fy - 14.4);
      g.fill();
    });
    ell(g, cx, fy - 25.6, 2.5, 2.3, shade(a, 0.8));
  }

  // the sleeping mat: a striped tarp rolled out over the dock from left to right (u 0..1), then a pillow at its head
  const MATS = [['#3f8fe0', '#eaf4ff'], ['#e0566a', '#fff0e6'], ['#2fa878', '#f0fbe8'], ['#8a6ae0', '#f3ecff']];
  function mat(g, x, y, w, d, u, n) {
    const [a, b] = MATS[n % MATS.length];
    const sk = d * 0.28; // the far edge leans right: seen from above
    const W = w * u;
    const quad = (x0, x1, y0, y1, col) => {
      const s0 = sk * (1 - (y0 - y) / d);
      const s1 = sk * (1 - (y1 - y) / d);
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(x0 + s0, y0);
      g.lineTo(x1 + s0, y0);
      g.lineTo(x1 + s1, y1);
      g.lineTo(x0 + s1, y1);
      g.fill();
    };
    g.save();
    g.translate(0, 2.5);
    quad(x, x + W, y, y + d, 'rgba(0,0,0,.28)');
    g.restore();
    quad(x, x + W, y, y + d, a);
    const N = 7;
    for (let i = 1; i < N; i += 2) {
      const x0 = x + (w * i) / N;
      if (x0 < x + W) quad(x0, Math.min(x + W, x0 + w / N), y, y + d, b);
    }
    quad(x, x + W, y, y + 1.6, 'rgba(255,255,255,.45)');
    quad(x, x + W, y + d - 1.8, y + d, 'rgba(0,0,0,.2)');
    if (u < 1) {
      // what is still rolled up
      const r = 2.5 + 6 * (1 - u);
      g.lineCap = 'round';
      [[r * 2, shade(a, 0.7), 0], [r * 1.1, a, -r * 0.3]].forEach(([lw, col, o]) => {
        g.strokeStyle = col;
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(x + W + sk, y - r * 0.4 + o);
        g.lineTo(x + W, y + d - r * 0.6 + o);
        g.stroke();
      });
    }
  }
  function pillow(g, x, y, w, h) {
    g.fillStyle = 'rgba(0,0,0,.18)';
    rr(g, x + 1, y + 2, w, h, w * 0.42);
    g.fill();
    g.fillStyle = '#ffffff';
    rr(g, x, y, w, h, w * 0.42);
    g.fill();
    g.fillStyle = 'rgba(120,150,210,.28)';
    rr(g, x + w * 0.6, y + 3, w * 0.28, h - 6, w * 0.14);
    g.fill();
  }

  // what piles up around someone who has been away for long (all cached; `n` picks the colours)
  const QUILTS = [['#e0566a', '#ffd9a8', '#f58a7a'], ['#3f7fd8', '#cfe6ff', '#6fb2f0'], ['#7a5ad0', '#f0d9ff', '#b08af0'], ['#2f9a78', '#fff0b8', '#7ccf9a']];
  const TENTS = [['#f08a3c', '#ffd27a'], ['#3aa0a8', '#c8f2e4'], ['#d8567a', '#ffd0dc'], ['#5a78d8', '#d4e2ff']];
  // a patchwork quilt over the sleeper: 50 x 40, the turned-down edge on the left
  function quilt(k, n) {
    const pat = Math.floor(n / QUILTS.length) % 3;
    return sprite(`quilt:${n % QUILTS.length}:${pat}`, 50, 40, k, g => {
      const [a, b, m] = QUILTS[n % QUILTS.length];
      const shape = () => {
        g.beginPath();
        g.moveTo(5, 2);
        g.quadraticCurveTo(26, -1, 44, 3);
        g.quadraticCurveTo(49, 5, 47, 12);
        g.quadraticCurveTo(50, 20, 47, 28);
        g.quadraticCurveTo(49, 36, 43, 37);
        g.quadraticCurveTo(24, 40, 5, 38);
        g.quadraticCurveTo(1, 20, 5, 2);
        g.closePath();
      };
      shape();
      g.fillStyle = a;
      g.fill();
      g.save();
      g.clip();
      if (pat === 1) {
        // night sky: stars and a moon
        g.fillStyle = shade(a, 0.72);
        g.fillRect(0, 0, 50, 40);
        [[14, 8, 4], [24, 17, 3], [13, 27, 3.4], [37, 31, 4.4], [27, 33, 2.4], [44, 20, 2.6], [31, 5, 2.4]].forEach(([x, y, r]) => star4(g, x, y, r, b));
        ell(g, 38, 12, 6, 6, b);
        ell(g, 40.6, 10.4, 5.2, 5.2, shade(a, 0.72));
      } else if (pat === 2) {
        // little fish swimming in rows
        g.fillStyle = b;
        g.fillRect(0, 0, 50, 40);
        for (let j = 0; j < 4; j++)
          for (let i = 0; i < 4; i++) {
            const x = 13 + i * 11 + (j % 2) * 5;
            const y = 6 + j * 9.6;
            g.fillStyle = (i + j) % 2 ? a : m;
            g.beginPath();
            g.moveTo(x + 2.4, y);
            g.lineTo(x + 5.6, y - 2.6);
            g.lineTo(x + 5.6, y + 2.6);
            g.fill();
            ell(g, x, y, 3.8, 2.5, (i + j) % 2 ? a : m);
            ell(g, x - 1.8, y - 0.5, 0.6, 0.6, '#ffffff');
          }
      } else for (let i = 0; i < 5; i++)
        for (let j = 0; j < 4; j++) {
          g.fillStyle = [a, b, m][(i + j * 2) % 3];
          g.fillRect(4 + i * 10, j * 10, 10, 10);
          g.fillStyle = 'rgba(255,255,255,.35)';
          ell(g, 9 + i * 10, 5 + j * 10, 1.3, 1.3, (i + j * 2) % 3 === 1 ? a : 'rgba(255,255,255,.55)');
        }
      g.fillStyle = lin(g, 0, 40, [[0, 'rgba(255,255,255,.28)'], [0.45, 'rgba(255,255,255,0)'], [1, 'rgba(20,10,50,.35)']]);
      g.fillRect(0, 0, 50, 40);
      g.restore();
      g.fillStyle = '#ffffff';
      rr(g, 1, 1, 9, 38, 4.5);
      g.fill();
      g.fillStyle = 'rgba(120,140,200,.25)';
      rr(g, 6, 3, 3, 34, 1.5);
      g.fill();
    });
  }
  // a dome tent, 124 x 100, the ground at the bottom: `front` = the shell around the door, else the lit inside
  const dome = (g, rx, h) => {
    g.beginPath();
    g.moveTo(62 - rx, 97);
    g.bezierCurveTo(62 - rx, 97 - h * 0.82, 62 - rx * 0.55, 97 - h, 62, 97 - h);
    g.bezierCurveTo(62 + rx * 0.55, 97 - h, 62 + rx, 97 - h * 0.82, 62 + rx, 97);
    g.closePath();
  };
  function tent(k, n, front) {
    const [a, b] = TENTS[n % TENTS.length];
    const pat = Math.floor(n / TENTS.length) % 3;
    return sprite(`tent:${n % TENTS.length}:${front ? pat + 1 : 0}`, 124, 100, k, g => {
      if (!front) {
        dome(g, 56, 90);
        g.fillStyle = shade(a, 0.42);
        g.fill();
        g.fillStyle = rad(g, 62, 34, 62, [[0, 'rgba(255,214,130,.75)'], [1, 'rgba(255,170,80,0)']]);
        g.fill();
        return;
      }
      g.save();
      g.beginPath();
      g.rect(0, 0, 124, 100);
      // the doorway stays open
      g.moveTo(62 + 49, 97);
      g.bezierCurveTo(62 + 49, 97 - 60, 62 + 28, 97 - 73, 62, 97 - 73);
      g.bezierCurveTo(62 - 28, 97 - 73, 62 - 49, 97 - 60, 62 - 49, 97);
      g.closePath();
      g.clip('evenodd');
      dome(g, 60, 93);
      g.fillStyle = lin(g, 4, 97, [[0, shade(a, 1.18)], [0.5, a], [1, shade(a, 0.68)]]);
      g.fill();
      g.clip();
      if (pat === 1) {
        // spotted
        [[18, 60, 5], [11, 84, 4], [26, 38, 4], [42, 20, 4.4], [62, 11, 4], [82, 20, 4.4], [98, 38, 4], [106, 60, 5], [113, 84, 4]].forEach(([x, y, r]) => star4(g, x, y, r * 1.9, b));
      } else if (pat === 2) {
        // broad stripes from the top down
        g.fillStyle = b;
        [-1.45, -0.72, 0, 0.72, 1.45].forEach(q => {
          g.beginPath();
          g.moveTo(62, 0);
          g.lineTo(62 + (q - 0.16) * 74, 100);
          g.lineTo(62 + (q + 0.16) * 74, 100);
          g.fill();
        });
      }
      g.strokeStyle = pat ? shade(a, 0.7) : b;
      g.lineWidth = pat ? 2 : 4;
      [-1, 1].forEach(q => {
        g.beginPath();
        g.moveTo(62, 2);
        g.quadraticCurveTo(62 + q * 44, 18, 62 + q * 57, 97);
        g.stroke();
      });
      g.fillStyle = 'rgba(255,255,255,.22)';
      ell(g, 40, 17, 17, 5, 'rgba(255,255,255,.22)');
      g.restore();
      // piping round the door, and the flap rolled up over it
      g.strokeStyle = b;
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(62 - 49, 97);
      g.bezierCurveTo(62 - 49, 37, 62 - 28, 24, 62, 24);
      g.bezierCurveTo(62 + 28, 24, 62 + 49, 37, 62 + 49, 97);
      g.stroke();
      g.lineCap = 'round';
      g.strokeStyle = shade(a, 0.6);
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(42, 25.5);
      g.quadraticCurveTo(62, 17, 82, 25.5);
      g.stroke();
      g.strokeStyle = shade(b, 0.92);
      g.lineWidth = 5;
      g.stroke();
      g.strokeStyle = shade(a, 0.6);
      g.lineWidth = 2;
      [52, 72].forEach(x => {
        g.beginPath();
        g.moveTo(x, 17.5);
        g.lineTo(x, 26);
        g.stroke();
      });
      // a pennant on top
      g.strokeStyle = '#5a4632';
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(62, 5);
      g.lineTo(62, 0.8);
      g.stroke();
    });
  }
  // moss, mushrooms, a flower and a cobweb: 124 x 100, laid over the tent
  function overgrown(k) {
    return sprite('overgrown', 124, 100, k, g => {
      const moss = [[24, 34, 9, 4, -0.8], [33, 23, 7, 3.4, -0.5], [92, 25, 9, 4, 0.55], [104, 41, 7, 3.4, 1], [8, 80, 5, 9, 0], [117, 82, 4, 9, 0], [58, 6.5, 13, 3.6, 0]];
      moss.forEach(([x, y, rx, ry, r]) => {
        g.save();
        g.translate(x, y);
        g.rotate(r);
        ell(g, 0, 1, rx, ry, '#3a7a3c');
        ell(g, -1, 0, rx * 0.9, ry * 0.8, '#5fae4a');
        ell(g, -rx * 0.3, -ry * 0.3, rx * 0.4, ry * 0.35, '#93d468');
        g.restore();
      });
      // vines hanging into the doorway
      g.strokeStyle = '#4a9440';
      g.lineWidth = 1.5;
      g.lineCap = 'round';
      [[31, 26, 24], [92, 28, 18], [99, 36, 25]].forEach(([x, y, L], i) => {
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + (i % 2 ? 4 : -4), y + L * 0.5, x + 1, y + L);
        g.stroke();
        for (let j = 1; j < 5; j++) ell(g, x + (j % 2 ? 2.4 : -2.4), y + (L * j) / 4.4, 2.3, 1.4, j % 2 ? '#6fc055' : '#4fa044');
      });
      const shroom = (x, y, r, col) => {
        g.fillStyle = '#fff2dc';
        rr(g, x - r * 0.32, y - r * 1.1, r * 0.64, r * 1.2, r * 0.25);
        g.fill();
        g.fillStyle = col;
        g.beginPath();
        g.ellipse(x, y - r, r, r * 0.85, 0, Math.PI, 0);
        g.quadraticCurveTo(x, y - r * 0.6, x - r, y - r);
        g.fill();
        ell(g, x - r * 0.4, y - r * 1.3, r * 0.17, r * 0.15, '#fff');
        ell(g, x + r * 0.2, y - r * 1.55, r * 0.2, r * 0.16, '#fff');
        ell(g, x + r * 0.55, y - r * 1.2, r * 0.13, r * 0.12, '#fff');
      };
      shroom(9, 98, 7.5, '#e0475f');
      shroom(18, 99, 5, '#e0475f');
      shroom(116, 98, 6, '#c884f0');
      shroom(89, 22, 5, '#ff9a4a');
      // a daisy on the roof
      for (let j = 0; j < 6; j++) ell(g, 50 + Math.cos(j * 1.05) * 3, 5 + Math.sin(j * 1.05) * 3, 1.9, 1.9, '#ffffff');
      ell(g, 50, 5, 1.8, 1.8, '#ffc83a');
      // the cobweb in the corner of the door
      g.strokeStyle = 'rgba(240,246,255,.75)';
      g.lineWidth = 0.8;
      const [wx, wy] = [22, 48];
      const arms = [[0, 26], [9, 22], [17, 15], [23, 5], [23, -6]];
      g.beginPath();
      arms.forEach(([dx, dy]) => {
        g.moveTo(wx, wy);
        g.lineTo(wx + dx, wy + dy);
      });
      [0.4, 0.65, 0.9].forEach(u =>
        arms.forEach(([dx, dy], i) => {
          if (!i) return g.moveTo(wx + dx * u, wy + dy * u);
          const [px, py] = arms[i - 1];
          g.quadraticCurveTo(wx + ((dx + px) / 2) * u * 0.8, wy + ((dy + py) / 2) * u * 0.8, wx + dx * u, wy + dy * u);
        })
      );
      g.stroke();
    });
  }
  // a snail, 18 x 13, heading right
  function snail(k) {
    return sprite('snail', 18, 13, k, g => {
      g.strokeStyle = '#e8c490';
      g.lineWidth = 3.4;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(2, 11);
      g.lineTo(13, 11);
      g.lineTo(15, 7);
      g.stroke();
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(15, 6);
      g.lineTo(14, 2);
      g.moveTo(15.4, 6);
      g.lineTo(17, 2.4);
      g.stroke();
      ell(g, 7.5, 6.5, 5.4, 5.2, '#c8704a');
      ell(g, 7.8, 6.8, 3.3, 3.1, '#f0a868');
      ell(g, 8, 7, 1.4, 1.3, '#a8502e');
    });
  }
  // what lies still, in one picture: 140 x 104, the dock line at y 64. The mat and the pillow, in the tent n (-1: none)
  function bed(k, m, n) {
    return sprite(`bed:${m % MATS.length}:${n < 0 ? -1 : n % TENTS.length}`, 140, 104, k, g => {
      if (n >= 0) g.drawImage(tent(k, n, false).c, 6, 1, 124, 100);
      mat(g, 16, 64, 100, 34, 1, m);
      pillow(g, 23, 65, 25, 30);
    });
  }
  // the overgrown tent front, in one picture
  function porch(k, n) {
    return sprite(`porch:${n % (TENTS.length * 3)}`, 124, 100, k, g => {
      g.drawImage(tent(k, n, true).c, 0, 0, 124, 100);
      g.drawImage(overgrown(k).c, 0, 0, 124, 100);
    });
  }
  // a hat by itself, off its owner's head: 64 x 64, the top of the head at (32, 42)
  function hatSpr(k, id) {
    return sprite(`hat:${id}`, 64, 64, k, g => hat(g, id, 32, 42));
  }
  // the nose bubble at full size, 20 x 20
  function snot(k) {
    return sprite('snot', 20, 20, k, g => {
      ell(g, 10, 10, 9, 9, 'rgba(190,232,255,.62)', 'rgba(255,255,255,.9)', 1);
      ell(g, 6.8, 6.8, 2.3, 1.8, '#ffffff');
    });
  }
  // an emoji as a picture: colour glyphs are slow to draw as text every frame
  function emoji(k, ch) {
    return sprite(`emo:${ch}`, 30, 30, Math.max(1, k), g => {
      g.font = '21px system-ui, sans-serif';
      g.textAlign = 'center';
      g.fillStyle = '#000';
      g.fillText(ch, 15, 23);
    });
  }
  // one letter of the zZz: 24 x 28, drawn as strokes so it looks the same before the font has loaded
  function zed(k, big) {
    return sprite(`zed:${big ? 1 : 0}`, 24, 28, Math.max(1, k), g => {
      const w = big ? 7 : 5.2;
      const y0 = big ? 6 : 10;
      g.lineCap = 'round';
      g.lineJoin = 'round';
      [['rgba(16,24,60,.8)', 7.4], ['#e8f1ff', 3.9]].forEach(([col, lw]) => {
        g.strokeStyle = col;
        g.lineWidth = lw;
        g.beginPath();
        g.moveTo(12 - w, y0);
        g.lineTo(12 + w, y0);
        g.lineTo(12 - w, 21);
        g.lineTo(12 + w, 21);
        g.stroke();
      });
    });
  }
  // the dream: 84 x 48, a cloud with room for a picture in the middle
  function dream(k) {
    return sprite('dream', 84, 48, k, g => {
      const puffs = [[20, 27, 15, 13], [34, 18, 17, 14], [52, 17, 17, 14], [66, 26, 15, 13], [50, 32, 20, 13], [32, 32, 18, 13]];
      puffs.forEach(([x, y, a, b]) => ell(g, x, y + 1.5, a + 1.5, b + 1.5, 'rgba(60,70,130,.35)'));
      puffs.forEach(([x, y, a, b]) => ell(g, x, y, a, b, '#f4f6ff'));
      ell(g, 43, 25, 27, 14, '#ffffff');
    });
  }

  // ---------------------------------------------------------------- scene
  const SKY = {
    night: ['#070b24', '#141d4d', '#2b3f7e', '#3e5a9c'],
    dawn: ['#2a2a62', '#6a4a8c', '#e38a7a', '#ffc98a'],
    day: ['#3d86e0', '#6aaef0', '#a7d4f7', '#d4ecfb'],
    dusk: ['#1d1d4a', '#4a2f6e', '#b5577a', '#f08a5d'],
  };
  const WATER = {
    night: ['#3a568f', '#24396f', '#152452', '#0b1538'],
    dawn: ['#9a7aa6', '#5a5490', '#2e3670', '#151d44'],
    day: ['#8ccaf0', '#4a98d6', '#2a6eb0', '#174a86'],
    dusk: ['#b06a84', '#5e3d7a', '#2c2a5c', '#16183c'],
  };
  const SEA = {
    night: ['#3a6a9a', '#1f4a7a', '#12305a', '#0a1a3a'],
    dawn: ['#c89ab0', '#6a8ab8', '#2f6a9a', '#173a6a'],
    day: ['#8ee8ec', '#34bcd4', '#1a86b8', '#0f5a8f'],
    dusk: ['#d08a8a', '#6a5a9a', '#2f3f7a', '#16204a'],
  };
  const JADE = {
    night: ['#3a6a7a', '#1f4a5a', '#12304a', '#0a1a30'],
    dawn: ['#c8b0b8', '#7a9aa0', '#3a6a72', '#1a3a4a'],
    day: ['#a8e4d0', '#5abca8', '#2a8a86', '#155a62'],
    dusk: ['#d0a090', '#7a7088', '#3a4a66', '#1a2440'],
  };
  // the Mekong: silty, olive-brown river water; Phu Quoc: clear turquoise
  const MEKONG = {
    night: ['#4a5a6a', '#2f3f4a', '#1f2a32', '#10181e'],
    dawn: ['#d8a890', '#9a8070', '#5a5a4a', '#2e3428'],
    day: ['#d0c090', '#a8945e', '#76703e', '#454a2c'],
    dusk: ['#d89a80', '#8a6a68', '#4a4450', '#22222e'],
  };
  const PQ = {
    night: ['#3a6a9a', '#1f4a7a', '#12305a', '#0a1a3a'],
    dawn: ['#e0b0b8', '#7ab0c8', '#2f86a8', '#175a80'],
    day: ['#b8f4ee', '#4cd6d0', '#1ea0b8', '#0f6a90'],
    dusk: ['#f0a080', '#9a6a8a', '#3f4f8a', '#1a2650'],
  };
  const HOIAN = {
    night: ['#3a5a6a', '#22404e', '#132a36', '#0a1820'],
    dawn: ['#c8a0a0', '#7a8a98', '#3e5a6a', '#1e3442'],
    day: ['#a8d0c0', '#6aa898', '#3f8478', '#265e58'],
    dusk: ['#e0a088', '#8a6a7a', '#3e4060', '#1c2038'],
  };
  const AMAZON = {
    night: ['#3a4a3a', '#22301f', '#141e12', '#0a120a'],
    dawn: ['#c8a088', '#8a7a5a', '#5a5a38', '#34361e'],
    day: ['#c8b888', '#9a8a5a', '#6a6438', '#40421e'],
    dusk: ['#e0a070', '#8a6a4a', '#4a4030', '#26221a'],
  };
  const XUAN = {
    night: ['#5a4a7a', '#342c5e', '#1c1c42', '#0e1028'],
    dawn: ['#f0b8b0', '#b08a9a', '#5a6a7a', '#28384a'],
    day: ['#d0ecd8', '#84c0ae', '#4a9288', '#286462'],
    dusk: ['#f0a07a', '#a86a7a', '#4e4468', '#20203c'],
  };
  const NILE = {
    night: ['#4a5a8a', '#24406a', '#142a4a', '#0a1628'],
    dawn: ['#f0b890', '#a88a8a', '#4a7080', '#1f3e50'],
    day: ['#c0e8d8', '#5ab4b0', '#2a8490', '#155a6a'],
    dusk: ['#f8a868', '#a86a5a', '#4a4a62', '#1e2238'],
  };
  // Loch Ness: peat-dark, almost black water
  const LOCH = {
    night: ['#34506a', '#1c3246', '#10202e', '#080f18'],
    dawn: ['#c89aa8', '#6e6a84', '#34445a', '#141e2c'],
    day: ['#a8c4c8', '#527a84', '#28505a', '#122e38'],
    dusk: ['#c88474', '#6a4a64', '#2e2e48', '#121424'],
  };
  const FUJI = {
    night: ['#3a5a8a', '#1f3a6a', '#12244a', '#0a142e'],
    dawn: ['#f0c0c8', '#a8b0d0', '#5a7aa8', '#2e4a7a'],
    day: ['#c8e8ff', '#7ab8e8', '#3a84c0', '#1a5690'],
    dusk: ['#f0a888', '#b07a98', '#4a4a8a', '#222a5a'],
  };
  const ROCK = { night: ['#4a5a6a', '#2a3644'], dawn: ['#a89aa8', '#6a6278'], day: ['#b8bca8', '#7a8270'], dusk: ['#a8889a', '#5e5068'] };
  const LEAF = { night: '#1f3a32', dawn: '#4a6a52', day: '#3f7a4a', dusk: '#3a4a3a' };
  const SAND = { night: ['#8a8aa8', '#5a5a7a'], dawn: ['#e8c8b0', '#b89a8a'], day: ['#ffe8b0', '#e8c078'], dusk: ['#f0c0a0', '#c08a78'] };
  const ISLE = { night: '#1d2a48', dawn: '#5a4a7a', day: '#4a8a8a', dusk: '#4a3a62' };
  const MTN = { night: ['#4a5f93', '#2c3b6b'], dawn: ['#7a6a9e', '#4a4a7e'], day: ['#86a3cc', '#5f7fb0'], dusk: ['#6a4f86', '#3e3366'] };
  const HILL = { night: ['#9fb4d8', '#6f86b4'], dawn: ['#d9bdd4', '#a48fbc'], day: ['#eef5fc', '#bfd2ea'], dusk: ['#c79db9', '#8c6e9c'] };
  const GREEN = { night: ['#2f5a5a', '#1d3c40'], dawn: ['#6a8a6a', '#45664f'], day: ['#7cc47a', '#4c9a5a'], dusk: ['#6a6a6a', '#3e4a4a'] };
  const geo = (W, H) => {
    const HZ = Math.round(H * 0.352);
    const DY = H - 76;
    // the planks run from BK (by the water) to EDGE (towards us): deep enough to lie down on, and the hint and the reactions
    // button fit on what is below EDGE. castTop and castBot are shared by every version: never move them
    return { W, H, HZ, DY, BK: DY - 6, EDGE: DY + 38, FEET: DY + 12, castTop: HZ + 22, castBot: DY - 40 };
  };
  // where the sun or the moon sits, for its glow and its path on the water
  function lightOf(G, ph) {
    if (ph === 'night') return { x: G.W * 0.88, y: G.H * 0.095, col: '#ffe2a0', r: 24 };
    if (ph === 'dawn') return { x: G.W * 0.22, y: G.HZ - 26, col: '#ffb070', r: 26 };
    if (ph === 'dusk') return { x: G.W * 0.76, y: G.HZ - 24, col: '#ff9a62', r: 26 };
    return { x: G.W * 0.82, y: G.H * 0.1, col: '#fff6d8', r: 22 };
  }

  function pine(c, rnd, px, base, h, lights, big, snowy, dark, out) {
    c.fillStyle = '#3a2418';
    c.fillRect(px - h * 0.04, base - h * 0.1, h * 0.08, h * 0.12);
    for (let L = 0; L < 3; L++) {
      const top = base - h + L * h * 0.26;
      const bot = top + h * 0.44;
      const half = h * (0.17 + L * 0.075);
      c.beginPath();
      c.moveTo(px, top);
      c.quadraticCurveTo(px - half * 0.35, top + (bot - top) * 0.5, px - half, bot);
      c.quadraticCurveTo(px, bot - h * 0.05, px + half, bot);
      c.quadraticCurveTo(px + half * 0.35, top + (bot - top) * 0.5, px, top);
      c.fillStyle = big ? lin(c, top, bot, [[0, '#2f7a5f'], [1, '#174536']]) : dark ? lin(c, top, bot, [[0, '#24544c'], [1, '#10302c']]) : lin(c, top, bot, [[0, '#3b8a62'], [1, '#215a43']]);
      c.fill();
      if (snowy) {
        c.fillStyle = 'rgba(240,248,255,.9)';
        c.beginPath();
        c.moveTo(px - half, bot);
        c.quadraticCurveTo(px, bot - h * 0.09, px + half, bot);
        c.quadraticCurveTo(px, bot - h * 0.03, px - half, bot);
        c.fill();
        c.beginPath();
        c.moveTo(px, top);
        c.quadraticCurveTo(px - half * 0.18, top + (bot - top) * 0.25, px - half * 0.32, top + (bot - top) * 0.38);
        c.quadraticCurveTo(px, top + (bot - top) * 0.25, px, top);
        c.fill();
      }
    }
    const cols = ['#ff5a6e', '#ffd27a', '#7ee8ff', '#9ff07a', '#ff9a5a'];
    for (let i = 0; i < lights; i++) {
      const ty = base - h * 0.78 + rnd() * h * 0.68;
      const rel = (ty - (base - h)) / h;
      const half = h * 0.24 * rel;
      const lx = px + (rnd() * 2 - 1) * half * 0.85;
      const col = cols[i % 5];
      c.drawImage(glow(col, 32), lx - 6, ty - 6, 12, 12);
      ell(c, lx, ty, 1.7, 1.7, col);
      if (out) out.push({ x: lx, y: ty, col, ph: rnd() * TAU });
    }
  }
  // a leaning palm: trunk rings and a crown of fronds; noel adds a string of lights
  function palm(c, rnd, px, base, h, lean, dark, lights, out) {
    const tx = px + lean * h * 0.5;
    const ty = base - h;
    c.lineCap = 'round';
    for (let i = 0; i < 12; i++) {
      const a = i / 12;
      const b = (i + 1) / 12;
      const x0 = px + lean * h * 0.5 * a * a;
      const y0 = base - h * a;
      const x1 = px + lean * h * 0.5 * b * b;
      const y1 = base - h * b;
      c.strokeStyle = i % 2 ? (dark ? '#4a3a32' : '#9a7048') : dark ? '#3a2c26' : '#7a5434';
      c.lineWidth = h * (0.07 - a * 0.025);
      c.beginPath();
      c.moveTo(x0, y0);
      c.lineTo(x1, y1);
      c.stroke();
    }
    const fr = [-2.7, -2.2, -1.6, -1.0, -0.45, 0.1, 0.55];
    fr.forEach((a, i) => {
      const len = h * (0.5 + rnd() * 0.15);
      const ex = tx + Math.cos(a) * len;
      const ey = ty + Math.sin(a) * len * 0.55 + len * 0.28;
      const mx = tx + Math.cos(a) * len * 0.5;
      const my = ty + Math.sin(a) * len * 0.5 - len * 0.12;
      c.fillStyle = dark ? (i % 2 ? '#1f4a3a' : '#173a2f') : i % 2 ? '#3f9a5a' : '#2f7a4a';
      c.beginPath();
      c.moveTo(tx, ty);
      c.quadraticCurveTo(mx, my - len * 0.1, ex, ey);
      c.quadraticCurveTo(mx, my + len * 0.12, tx, ty + 3);
      c.fill();
    });
    ell(c, tx - 4, ty + 4, 4, 4, dark ? '#3a2c1a' : '#6a4a22');
    ell(c, tx + 3, ty + 6, 4, 4, dark ? '#3a2c1a' : '#6a4a22');
    const cols = ['#ff5a6e', '#ffd27a', '#7ee8ff', '#9ff07a', '#ff9a5a'];
    for (let i = 0; i < lights; i++) {
      const a = 0.15 + (i / lights) * 0.8;
      const lx = px + lean * h * 0.5 * a * a + Math.sin(i * 1.7) * h * 0.04;
      const ly = base - h * a;
      const col = cols[i % 5];
      c.drawImage(glow(col, 32), lx - 6, ly - 6, 12, 12);
      ell(c, lx, ly, 1.7, 1.7, col);
      if (out) out.push({ x: lx, y: ly, col, ph: rnd() * TAU });
    }
  }
  // a Ha Long limestone tower: steep sides, a rounded top, streaks and a crown of trees
  function karst(c, rnd, cx, base, w, h, ph, haze, skyCol) {
    // far towers are drawn see-through, so the sky behind them reads as haze
    c.globalAlpha = 1 - (haze || 0);
    const pts = [];
    const n = 9;
    for (let i = 0; i <= n; i++) {
      const a = i / n;
      const yy = base - h * a;
      const bulge = Math.sin(a * Math.PI * 0.9) * 0.18 + (1 - a) * 0.12;
      pts.push([cx - w * (0.36 + bulge) + (rnd() - 0.5) * w * 0.08, yy]);
    }
    const top = base - h;
    c.beginPath();
    c.moveTo(cx - w * 0.5, base);
    pts.forEach(([px, py]) => c.lineTo(px, py));
    c.quadraticCurveTo(cx - w * 0.2, top - h * 0.08, cx + w * 0.05, top - h * 0.02);
    c.quadraticCurveTo(cx + w * 0.34, top + h * 0.02, cx + w * 0.36, top + h * 0.14);
    for (let i = n; i >= 0; i--) {
      const a = i / n;
      const bulge = Math.sin(a * Math.PI * 0.9) * 0.16 + (1 - a) * 0.12;
      c.lineTo(cx + w * (0.34 + bulge) + (rnd() - 0.5) * w * 0.08, base - h * a);
    }
    c.lineTo(cx + w * 0.5, base);
    c.closePath();
    const rk = ROCK[ph];
    c.fillStyle = lin(c, top, base, [[0, rk[0]], [1, rk[1]]]);
    c.fill();
    c.save();
    c.clip();
    // shade on the right side, grey streaks down the face
    c.fillStyle = 'rgba(20,30,40,.22)';
    c.fillRect(cx + w * 0.08, top - 10, w, h + 10);
    c.strokeStyle = 'rgba(30,40,50,.25)';
    c.lineWidth = Math.max(1, w * 0.015);
    for (let i = 0; i < 6; i++) {
      const sx = cx - w * 0.3 + rnd() * w * 0.6;
      c.beginPath();
      c.moveTo(sx, top + h * (0.1 + rnd() * 0.2));
      c.lineTo(sx + (rnd() - 0.5) * 6, top + h * (0.5 + rnd() * 0.4));
      c.stroke();
    }
    // trees on the crown and on ledges
    const lf = LEAF[ph];
    for (let i = 0; i < 14; i++) {
      const tx = cx - w * 0.42 + rnd() * w * 0.84;
      const ty = top + (i < 9 ? rnd() * h * 0.12 : h * (0.25 + rnd() * 0.45));
      const r = w * (0.06 + rnd() * 0.07);
      ell(c, tx, ty, r * 1.2, r, i % 2 ? lf : shade(lf, 1.2));
    }
    // a dark waterline notch, worn by the waves
    c.fillStyle = 'rgba(10,20,30,.35)';
    c.fillRect(cx - w, base - Math.max(2, h * 0.05), w * 2, Math.max(2, h * 0.05));
    c.restore();
    c.globalAlpha = 1;
  }
  // a junk boat with three ribbed fan sails
  function junk(c, x, y, s, ph) {
    const dark = ph === 'night';
    c.fillStyle = dark ? '#2a1a14' : '#4a2a1a';
    c.beginPath();
    c.moveTo(x - 34 * s, y - 6 * s);
    c.quadraticCurveTo(x - 24 * s, y + 6 * s, x, y + 6 * s);
    c.quadraticCurveTo(x + 26 * s, y + 6 * s, x + 36 * s, y - 9 * s);
    c.lineTo(x + 28 * s, y - 4 * s);
    c.lineTo(x - 28 * s, y - 2 * s);
    c.closePath();
    c.fill();
    c.fillStyle = dark ? '#8a5a2a' : '#c86a2a';
    [[-14, 46, 30], [6, 58, 36], [24, 40, 26]].forEach(([mx, mh, mw]) => {
      c.strokeStyle = dark ? '#2a1a14' : '#3a2214';
      c.lineWidth = 1.5 * s;
      c.beginPath();
      c.moveTo(x + mx * s, y - 4 * s);
      c.lineTo(x + mx * s, y - (mh + 6) * s);
      c.stroke();
      c.beginPath();
      c.moveTo(x + mx * s, y - (mh + 4) * s);
      c.quadraticCurveTo(x + (mx - mw * 0.6) * s, y - (mh * 0.6) * s, x + (mx - mw * 0.35) * s, y - 8 * s);
      c.lineTo(x + (mx + 2) * s, y - 8 * s);
      c.closePath();
      c.fill();
      c.lineWidth = 0.9 * s;
      for (let i = 1; i < 6; i++) {
        const yy = y - (8 + (mh - 4) * (i / 6)) * s;
        c.beginPath();
        c.moveTo(x + mx * s, yy);
        c.lineTo(x + (mx - mw * (0.4 + 0.25 * Math.sin((i / 6) * Math.PI))) * s, yy + 3 * s);
        c.stroke();
      }
    });
    if (dark) {
      c.drawImage(glow('#ffd27a', 32), x - 8 * s, y - 18 * s, 16 * s, 16 * s);
      ell(c, x, y - 10 * s, 1.8 * s, 1.8 * s, '#ffe08a');
    }
  }
  // a Mekong market boat: painted eyes on the bow, an arched roof, a pile of fruit and a tall pole
  // (cay beo) with fruit hung on it so buyers can see what is sold
  function ghe(c, x, y, s, ph, cols) {
    const dark = ph === 'night';
    c.fillStyle = dark ? '#2a1a12' : '#5a3a22';
    c.beginPath();
    c.moveTo(x - 40 * s, y - 10 * s);
    c.quadraticCurveTo(x - 30 * s, y + 6 * s, x, y + 6 * s);
    c.quadraticCurveTo(x + 30 * s, y + 6 * s, x + 42 * s, y - 12 * s);
    c.lineTo(x + 36 * s, y - 4 * s);
    c.lineTo(x - 34 * s, y - 3 * s);
    c.closePath();
    c.fill();
    c.fillStyle = dark ? '#2a3a30' : '#2f7a5a';
    c.fillRect(x - 33 * s, y - 4 * s, 68 * s, 2.4 * s);
    ell(c, x - 31 * s, y - 6 * s, 3 * s, 2 * s, '#f4f4f4');
    ell(c, x - 31.6 * s, y - 6 * s, 1.4 * s, 1.4 * s, '#c0303a');
    c.fillStyle = dark ? '#3a2a1a' : '#8a6a3a';
    c.beginPath();
    c.moveTo(x + 4 * s, y - 4 * s);
    c.quadraticCurveTo(x + 17 * s, y - 26 * s, x + 30 * s, y - 4 * s);
    c.closePath();
    c.fill();
    for (let i = 0; i < 9; i++) {
      const top = i > 4;
      ell(c, x - 24 * s + (i % 5) * 5 * s + (top ? 2.5 * s : 0), y - 7 * s - (top ? 4.5 * s : 0), 2.8 * s, 2.6 * s, dark ? shade(cols[i % cols.length], 0.55) : cols[i % cols.length]);
    }
    c.strokeStyle = dark ? '#2a1a12' : '#4a3018';
    c.lineWidth = 1.4 * s;
    c.beginPath();
    c.moveTo(x + 6 * s, y - 6 * s);
    c.lineTo(x + 6 * s, y - 58 * s);
    c.moveTo(x + 6 * s, y - 52 * s);
    c.lineTo(x + 2 * s, y - 45 * s);
    c.moveTo(x + 6 * s, y - 52 * s);
    c.lineTo(x + 10 * s, y - 44 * s);
    c.stroke();
    ell(c, x + 2 * s, y - 42 * s, 3 * s, 3.4 * s, cols[0]);
    ell(c, x + 10 * s, y - 41 * s, 3 * s, 3.4 * s, cols[1]);
    // the rower in a conical hat at the stern
    c.fillStyle = dark ? '#2a2a3a' : '#3a5a8a';
    rr(c, x + 32 * s, y - 17 * s, 5 * s, 12 * s, 2 * s);
    c.fill();
    c.fillStyle = dark ? '#8a8060' : '#f0dca0';
    c.beginPath();
    c.moveTo(x + 27 * s, y - 18 * s);
    c.lineTo(x + 34.5 * s, y - 25 * s);
    c.lineTo(x + 42 * s, y - 18 * s);
    c.closePath();
    c.fill();
    if (dark) {
      c.drawImage(glow('#ffd27a', 32), x + 6 * s, y - 24 * s, 22 * s, 20 * s);
      ell(c, x + 17 * s, y - 14 * s, 1.8 * s, 1.8 * s, '#ffe08a');
    }
  }
  // a house on stilts on the river bank, tin roof
  function stilt(c, x, base, s, ph, rnd, out) {
    const dark = ph === 'night';
    c.strokeStyle = dark ? '#1a120c' : '#4a3020';
    c.lineWidth = 1.2 * s;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(x + (-12 + i * 8) * s, base);
      c.lineTo(x + (-12 + i * 8) * s, base - 10 * s);
      c.stroke();
    }
    c.fillStyle = dark ? '#3a2a22' : '#a8784a';
    c.fillRect(x - 15 * s, base - 24 * s, 30 * s, 14 * s);
    const roof = ['#8a9aa8', '#c06a4a', '#5a7a9a'][Math.floor(rnd() * 3)];
    c.fillStyle = dark ? shade(roof, 0.4) : roof;
    c.beginPath();
    c.moveTo(x - 19 * s, base - 23 * s);
    c.lineTo(x, base - 34 * s);
    c.lineTo(x + 19 * s, base - 23 * s);
    c.closePath();
    c.fill();
    c.fillStyle = dark ? '#ffd27a' : '#3a2a1a';
    c.fillRect(x - 4 * s, base - 20 * s, 6 * s, 5 * s);
    if (dark) {
      c.drawImage(glow('#ffd27a', 32), x - 10 * s, base - 26 * s, 18 * s, 16 * s);
      if (out) out.push({ x: x - 1 * s, y: base - 17.5 * s, col: '#ffd27a', ph: rnd() * TAU });
    }
  }
  // a Hoi An shophouse: ochre wall, brown tiled roof, wooden shutters, a lantern by the door
  function oldHouse(c, x, base, s, ph, rnd, out) {
    const dark = ph === 'night';
    const dim = dark ? 0.42 : ph === 'dusk' ? 0.75 : 1;
    const wall = shade(['#f0c850', '#e8b840', '#f4d470'][Math.floor(rnd() * 3)], dim);
    const w = (26 + rnd() * 10) * s;
    const h = (20 + rnd() * 8) * s;
    c.fillStyle = wall;
    c.fillRect(x - w / 2, base - h, w, h);
    c.fillStyle = shade('#8a4a2a', dim);
    c.beginPath();
    c.moveTo(x - w / 2 - 4 * s, base - h + 1 * s);
    c.lineTo(x - w / 2 + 3 * s, base - h - 8 * s);
    c.lineTo(x + w / 2 - 3 * s, base - h - 8 * s);
    c.lineTo(x + w / 2 + 4 * s, base - h + 1 * s);
    c.closePath();
    c.fill();
    c.fillStyle = shade('#5a2a1a', dim);
    c.fillRect(x - w / 2 - 4 * s, base - h, w + 8 * s, 1.6 * s);
    const lit = dark || ph === 'dusk';
    c.fillStyle = lit ? '#ffcf7a' : shade('#5a3a22', dim);
    c.fillRect(x - 4 * s, base - 9 * s, 8 * s, 9 * s);
    c.fillStyle = lit ? '#ffe2a0' : shade('#3a5a4a', dim);
    c.fillRect(x - w / 2 + 3 * s, base - h + 4 * s, 6 * s, 5 * s);
    c.fillRect(x + w / 2 - 9 * s, base - h + 4 * s, 6 * s, 5 * s);
    if (lit) {
      c.drawImage(glow('#ffcf7a', 32), x - 12 * s, base - 16 * s, 24 * s, 20 * s);
      if (out) out.push({ x: x, y: base - 5 * s, col: '#ffcf7a', ph: rnd() * TAU });
    }
  }
  // the Japanese covered bridge: a short arched bridge under a little pagoda roof
  function chuaCau(c, x, base, s, ph) {
    const dark = ph === 'night';
    const dim = dark ? 0.45 : ph === 'dusk' ? 0.78 : 1;
    c.fillStyle = shade('#c89a5a', dim);
    c.beginPath();
    c.moveTo(x - 40 * s, base);
    c.quadraticCurveTo(x, base - 26 * s, x + 40 * s, base);
    c.lineTo(x + 40 * s, base - 6 * s);
    c.quadraticCurveTo(x, base - 32 * s, x - 40 * s, base - 6 * s);
    c.closePath();
    c.fill();
    c.fillStyle = shade('#a83a2a', dim);
    c.fillRect(x - 28 * s, base - 36 * s, 56 * s, 14 * s);
    c.fillStyle = shade('#ffd27a', dark ? 0.9 : dim);
    for (let i = -2; i <= 2; i++) c.fillRect(x + i * 10 * s - 2.5 * s, base - 33 * s, 5 * s, 7 * s);
    c.fillStyle = shade('#3a4a5a', dim);
    c.beginPath();
    c.moveTo(x - 36 * s, base - 34 * s);
    c.quadraticCurveTo(x - 30 * s, base - 40 * s, x - 22 * s, base - 48 * s);
    c.lineTo(x + 22 * s, base - 48 * s);
    c.quadraticCurveTo(x + 30 * s, base - 40 * s, x + 36 * s, base - 34 * s);
    c.lineTo(x + 40 * s, base - 38 * s);
    c.lineTo(x + 26 * s, base - 31 * s);
    c.lineTo(x - 26 * s, base - 31 * s);
    c.lineTo(x - 40 * s, base - 38 * s);
    c.closePath();
    c.fill();
    c.fillStyle = shade('#5a6a7a', dim);
    c.fillRect(x - 22 * s, base - 50 * s, 44 * s, 2.5 * s);
    if (dark || ph === 'dusk') c.drawImage(glow('#ffcf7a', 64), x - 34 * s, base - 46 * s, 68 * s, 26 * s);
  }
  // a string of silk lanterns sagging between two points
  function lanternString(c, x0, x1, y, sag, ph, rnd, out) {
    const lit = ph === 'night' || ph === 'dusk';
    c.strokeStyle = lit ? 'rgba(40,30,20,.7)' : 'rgba(60,40,20,.6)';
    c.lineWidth = 0.8;
    c.beginPath();
    c.moveTo(x0, y);
    c.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y);
    c.stroke();
    const cols = ['#e0475f', '#ffb84d', '#ff6a3a', '#c47cff', '#ffd23a', '#5fd38a'];
    const n = Math.max(3, Math.round((x1 - x0) / 16));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const lx = x0 + (x1 - x0) * t;
      const ly = y + sag * 4 * t * (1 - t) + 4;
      const col = cols[Math.floor(rnd() * cols.length)];
      if (lit) c.drawImage(glow(col, 32), lx - 8, ly - 8, 16, 16);
      ell(c, lx, ly, 2.6, 3.2, lit ? shade(col, 1.2) : shade(col, 0.85));
      if (lit && out && i % 2) out.push({ x: lx, y: ly, col, ph: rnd() * TAU });
    }
  }
  // a Hoi An river boat: wooden hull, painted eye on the bow, a rounded awning
  function hoiBoat(c, x, y, s, ph) {
    const dark = ph === 'night';
    const dim = dark ? 0.5 : 1;
    c.fillStyle = shade('#6a3a22', dim);
    c.beginPath();
    c.moveTo(x - 34 * s, y - 10 * s);
    c.quadraticCurveTo(x - 24 * s, y + 6 * s, x, y + 6 * s);
    c.quadraticCurveTo(x + 24 * s, y + 6 * s, x + 32 * s, y - 8 * s);
    c.lineTo(x + 28 * s, y - 4 * s);
    c.lineTo(x - 30 * s, y - 4 * s);
    c.closePath();
    c.fill();
    c.fillStyle = shade('#2a6a8a', dim);
    c.fillRect(x - 28 * s, y - 5 * s, 56 * s, 2.5 * s);
    ell(c, x - 26 * s, y - 2 * s, 3.4 * s, 2.2 * s, shade('#ffffff', dim));
    ell(c, x - 26 * s, y - 2 * s, 1.5 * s, 1.5 * s, '#1a1a1a');
    c.fillStyle = shade('#3a2a1a', dim);
    c.beginPath();
    c.moveTo(x - 6 * s, y - 4 * s);
    c.quadraticCurveTo(x + 6 * s, y - 20 * s, x + 18 * s, y - 4 * s);
    c.closePath();
    c.fill();
    if (dark || ph === 'dusk') {
      c.drawImage(glow('#ff9a5a', 32), x - 30 * s, y - 34 * s, 22 * s, 22 * s);
      ell(c, x - 19 * s, y - 23 * s, 2.6 * s, 3.2 * s, '#ff6a3a');
      c.strokeStyle = '#3a2a1a';
      c.lineWidth = 1 * s;
      c.beginPath();
      c.moveTo(x - 19 * s, y - 26 * s);
      c.lineTo(x - 14 * s, y - 4 * s);
      c.stroke();
    }
  }
  // a little paper lantern boat (hoa dang) on the river at night
  function hoaDang(c, x, y, s, col) {
    c.drawImage(glow(col, 32), x - 12 * s, y - 14 * s, 24 * s, 22 * s);
    c.globalAlpha = 0.35;
    c.drawImage(glow(col, 32), x - 4 * s, y, 8 * s, 18 * s);
    c.globalAlpha = 1;
    c.fillStyle = shade(col, 0.8);
    c.beginPath();
    c.moveTo(x - 5 * s, y);
    c.lineTo(x + 5 * s, y);
    c.lineTo(x + 3.5 * s, y - 6 * s);
    c.lineTo(x - 3.5 * s, y - 6 * s);
    c.closePath();
    c.fill();
    ell(c, x, y - 3 * s, 1.4 * s, 2 * s, '#fff3c4');
  }
  // a floating clump of water hyacinth with lilac flowers
  function hyacinth(c, x, y, s, dark) {
    ell(c, x, y + 2 * s, 14 * s, 3 * s, 'rgba(0,0,0,.18)');
    [[-8, 0, 6], [0, -3, 7], [8, 0, 6], [-3, 2, 5], [4, 2, 5]].forEach(([a, b, r]) => ell(c, x + a * s, y + b * s, r * s, r * 0.6 * s, dark ? '#1f3a2a' : '#3f7a3a'));
    [[-4, -3], [5, -4]].forEach(([a, b]) => ell(c, x + a * s, y + b * s, 2.2 * s, 2.2 * s, dark ? '#6a5a8a' : '#c8a0f0'));
    ell(c, x - 2 * s, y - 4 * s, 3 * s, 1.4 * s, 'rgba(255,255,255,.22)');
  }
  // a Phu Quoc fishing boat: blue hull, red band, white cabin, a little red flag
  function fishBoat(c, x, y, s, ph) {
    const dark = ph === 'night';
    c.fillStyle = dark ? '#1a2a4a' : '#2a5ab8';
    c.beginPath();
    c.moveTo(x - 36 * s, y - 12 * s);
    c.quadraticCurveTo(x - 26 * s, y + 6 * s, x, y + 6 * s);
    c.quadraticCurveTo(x + 26 * s, y + 6 * s, x + 34 * s, y - 8 * s);
    c.lineTo(x + 30 * s, y - 4 * s);
    c.lineTo(x - 30 * s, y - 4 * s);
    c.closePath();
    c.fill();
    c.fillStyle = dark ? '#5a1a22' : '#c0303a';
    c.fillRect(x - 31 * s, y - 5 * s, 62 * s, 2.6 * s);
    c.fillStyle = dark ? '#8a90a0' : '#f4f7ff';
    c.fillRect(x + 4 * s, y - 16 * s, 18 * s, 11 * s);
    c.fillStyle = dark ? '#ffd27a' : '#5a8ac0';
    c.fillRect(x + 8 * s, y - 13 * s, 4 * s, 4 * s);
    c.fillRect(x + 14 * s, y - 13 * s, 4 * s, 4 * s);
    c.strokeStyle = dark ? '#3a3a4a' : '#4a3a2a';
    c.lineWidth = 1.3 * s;
    c.beginPath();
    c.moveTo(x - 8 * s, y - 4 * s);
    c.lineTo(x - 8 * s, y - 36 * s);
    c.stroke();
    c.fillStyle = '#e0303a';
    c.fillRect(x - 8 * s, y - 36 * s, 10 * s, 6 * s);
    ell(c, x - 3 * s, y - 33 * s, 1.4 * s, 1.4 * s, '#ffd23a');
    if (dark) c.drawImage(glow('#ffe8b0', 32), x - 2 * s, y - 26 * s, 26 * s, 22 * s);
  }
  // Dinh Cau: a rock at the river mouth with a small red-roofed temple and a lighthouse
  function dinhCau(c, x, base, ph) {
    const r = ROCK[ph];
    c.fillStyle = lin(c, base - 44, base, [[0, r[0]], [1, r[1]]]);
    c.beginPath();
    c.moveTo(x - 46, base);
    c.quadraticCurveTo(x - 40, base - 30, x - 14, base - 38);
    c.quadraticCurveTo(x + 10, base - 46, x + 30, base - 30);
    c.quadraticCurveTo(x + 44, base - 18, x + 48, base);
    c.closePath();
    c.fill();
    c.fillStyle = ph === 'night' ? '#8a8060' : '#f0d890';
    c.fillRect(x - 12, base - 50, 22, 10);
    c.fillStyle = ph === 'night' ? '#6a1a22' : '#c0303a';
    c.beginPath();
    c.moveTo(x - 16, base - 49);
    c.quadraticCurveTo(x - 1, base - 60, x + 14, base - 49);
    c.closePath();
    c.fill();
    c.fillStyle = ph === 'night' ? '#c9d0e0' : '#f4f7ff';
    c.fillRect(x + 18, base - 62, 6, 30);
    c.fillStyle = '#c0303a';
    c.fillRect(x + 17, base - 66, 8, 5);
    if (ph !== 'day') c.drawImage(glow('#ffe08a', 64), x + 4, base - 82, 34, 30);
    ell(c, x + 21, base - 64, 2, 2, '#ffe08a');
  }
  function island(c, cx, base, w, h, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(cx - w / 2, base);
    c.quadraticCurveTo(cx - w * 0.3, base - h, cx, base - h * 1.05);
    c.quadraticCurveTo(cx + w * 0.3, base - h, cx + w / 2, base);
    c.closePath();
    c.fill();
  }
  function gift(c, gx, gy, w, h, col, rib) {
    c.fillStyle = col;
    rr(c, gx, gy, w, h, 3);
    c.fill();
    c.fillStyle = rib;
    c.fillRect(gx + w / 2 - 2, gy, 4, h);
    c.fillRect(gx, gy + h * 0.35, w, 3);
    c.beginPath();
    c.ellipse(gx + w / 2 - 4, gy - 2, 4, 3, -0.5, 0, TAU);
    c.ellipse(gx + w / 2 + 4, gy - 2, 4, 3, 0.5, 0, TAU);
    c.fill();
  }
  // Mount Fuji: a broad cone with a snow cap, pale with distance
  function fujiSan(c, cx, base, w, h, ph, sk) {
    const body = { night: ['#2a3a62', '#1c2a4a'], dawn: ['#8a7aa8', '#5a5a8a'], day: ['#5a7ab0', '#3e5a90'], dusk: ['#6a4a7a', '#3a2e5a'] }[ph];
    const top = base - h;
    const edge = (s, f) => {
      // concave flanks: steep near the top, spreading at the foot
      const e = Math.pow(f, 1.6);
      return [cx + s * (w * 0.06 + (w / 2 - w * 0.06) * e), top + h * f];
    };
    c.beginPath();
    c.moveTo(cx - w * 0.06, top);
    for (let i = 1; i <= 20; i++) c.lineTo(...edge(-1, i / 20));
    for (let i = 20; i >= 1; i--) c.lineTo(...edge(1, i / 20));
    c.lineTo(cx + w * 0.06, top);
    c.closePath();
    c.fillStyle = lin(c, top, base, [[0, body[0]], [1, body[1]]]);
    c.fill();
    // snow cap with ragged gullies
    c.save();
    c.clip();
    c.fillStyle = ph === 'night' ? '#c8d4ee' : ph === 'dusk' ? '#f4d0d8' : ph === 'dawn' ? '#fbe4ec' : '#ffffff';
    c.beginPath();
    c.moveTo(cx - w * 0.5, top - 4);
    c.lineTo(cx + w * 0.5, top - 4);
    const sy = top + h * 0.36;
    for (let i = 12; i >= 0; i--) {
      const px = cx - w * 0.3 + (w * 0.6 * i) / 12;
      c.lineTo(px, sy + (i % 2 ? h * 0.1 : -h * 0.02) + Math.sin(i * 2.3) * h * 0.03);
    }
    c.closePath();
    c.fill();
    // shadow side
    c.fillStyle = 'rgba(20,30,70,.18)';
    c.beginPath();
    c.moveTo(cx + w * 0.02, top);
    c.lineTo(cx + w * 0.5, base);
    c.lineTo(cx + w * 0.14, base);
    c.closePath();
    c.fill();
    c.restore();
    // haze at the foot
    c.fillStyle = lin(c, base - h * 0.35, base, [[0, rgba(sk, 0)], [1, sk]]);
    c.globalAlpha = 0.55;
    c.fillRect(-10, base - h * 0.35, 9999, h * 0.35); // right across: a box as wide as the mountain shows its sides
    c.globalAlpha = 1;
  }
  // a red shrine gate standing at the water's edge
  function torii(c, x, base, s, ph) {
    const red = ph === 'night' ? '#7a2a2a' : ph === 'dusk' ? '#b8403a' : '#e0402a';
    const dk = '#2a1a1a';
    c.fillStyle = red;
    c.fillRect(x - 15 * s, base - 40 * s, 3.4 * s, 40 * s);
    c.fillRect(x + 11.6 * s, base - 40 * s, 3.4 * s, 40 * s);
    c.fillRect(x - 17 * s, base - 33 * s, 34 * s, 3 * s);
    c.fillRect(x - 1.4 * s, base - 40 * s, 2.8 * s, 7 * s);
    c.beginPath();
    c.moveTo(x - 24 * s, base - 44 * s);
    c.quadraticCurveTo(x, base - 39 * s, x + 24 * s, base - 44 * s);
    c.lineTo(x + 22 * s, base - 40 * s);
    c.quadraticCurveTo(x, base - 36 * s, x - 22 * s, base - 40 * s);
    c.closePath();
    c.fill();
    c.fillStyle = dk;
    c.beginPath();
    c.moveTo(x - 25 * s, base - 46.5 * s);
    c.quadraticCurveTo(x, base - 41.5 * s, x + 25 * s, base - 46.5 * s);
    c.lineTo(x + 24 * s, base - 44 * s);
    c.quadraticCurveTo(x, base - 39 * s, x - 24 * s, base - 44 * s);
    c.closePath();
    c.fill();
    c.fillRect(x - 16 * s, base - 3 * s, 5.4 * s, 3 * s);
    c.fillRect(x + 10.6 * s, base - 3 * s, 5.4 * s, 3 * s);
  }
  // a five-storey pagoda on the hill
  function pagoda(c, x, base, s, ph) {
    const wall = ph === 'night' ? '#6a2a2a' : '#c8402a';
    const roof = ph === 'night' ? '#1a1a2a' : '#3a3040';
    for (let i = 0; i < 5; i++) {
      const y = base - i * 9 * s;
      const hw = (9 - i * 1.2) * s;
      c.fillStyle = wall;
      c.fillRect(x - hw * 0.55, y - 7 * s, hw * 1.1, 7 * s);
      c.fillStyle = roof;
      c.beginPath();
      c.moveTo(x - hw - 2 * s, y - 6 * s);
      c.quadraticCurveTo(x, y - 9 * s, x + hw + 2 * s, y - 6 * s);
      c.lineTo(x + hw * 0.6, y - 9.5 * s);
      c.lineTo(x - hw * 0.6, y - 9.5 * s);
      c.closePath();
      c.fill();
    }
    c.fillRect(x - 0.6 * s, base - 54 * s, 1.2 * s, 10 * s);
  }
  // a cherry tree in bloom: a dark trunk and soft pink clouds
  function sakura(c, rnd, x, base, h, lean, ph) {
    const dk = ph === 'night' || ph === 'dusk';
    c.strokeStyle = dk ? '#2a1e22' : '#4a3030';
    c.lineCap = 'round';
    c.lineWidth = h * 0.07;
    c.beginPath();
    c.moveTo(x, base);
    c.quadraticCurveTo(x + lean * h * 0.2, base - h * 0.5, x + lean * h * 0.35, base - h * 0.75);
    c.stroke();
    c.lineWidth = h * 0.035;
    c.beginPath();
    c.moveTo(x + lean * h * 0.15, base - h * 0.45);
    c.quadraticCurveTo(x - h * 0.2, base - h * 0.62, x - h * 0.32, base - h * 0.7);
    c.moveTo(x + lean * h * 0.28, base - h * 0.62);
    c.quadraticCurveTo(x + h * 0.32, base - h * 0.7, x + h * 0.42, base - h * 0.66);
    c.stroke();
    const pk = { night: ['#8a5a7a', '#6a4060'], dawn: ['#ffc8d8', '#f0a0bc'], day: ['#ffd0e0', '#ffa8c4'], dusk: ['#e8a0b0', '#c07890'] }[ph];
    for (let i = 0; i < 9; i++) {
      const a = rnd() * TAU;
      const rr = rnd() * h * 0.32;
      const bx = x + lean * h * 0.3 + Math.cos(a) * rr * 1.3;
      const by = base - h * 0.78 + Math.sin(a) * rr * 0.6;
      const r = h * (0.13 + rnd() * 0.1);
      ell(c, bx, by + r * 0.15, r * 1.15, r * 0.85, pk[1]);
      ell(c, bx - r * 0.15, by - r * 0.05, r, r * 0.75, pk[0]);
    }
  }
  // ---- the Flower Wharf and the Tet decorations
  // a blossom tree: apricot (yellow) or peach (pink), airy enough for its branches to show
  function blossomTree(c, rnd, x, base, h, ph, gold) {
    const dim = ph === 'night' ? 0.72 : ph === 'dusk' ? 0.88 : 1;
    const cols = (gold ? ['#ffd83a', '#ffc01a', '#fff0a0'] : ['#ff8ab4', '#f0608e', '#ffd0e0']).map(v => shade(v, dim));
    c.strokeStyle = shade('#5a3a2a', dim);
    c.lineCap = 'round';
    const tips = [];
    const grow = (px, py, a, l, w, n) => {
      const X = px + Math.cos(a) * l;
      const Y = py + Math.sin(a) * l;
      c.lineWidth = w;
      c.beginPath();
      c.moveTo(px, py);
      c.quadraticCurveTo(px + Math.cos(a + 0.35) * l * 0.5, py + Math.sin(a + 0.35) * l * 0.5, X, Y);
      c.stroke();
      if (n < 3) tips.push([X, Y], [(px + X) / 2, (py + Y) / 2]);
      if (!n) return;
      const k = n > 2 ? 3 : 2;
      for (let i = 0; i < k; i++) grow(X, Y, a + (i - (k - 1) / 2) * 0.75 + (rnd() - 0.5) * 0.3, l * 0.72, w * 0.62, n - 1);
    };
    grow(x, base, -Math.PI / 2 + (rnd() - 0.5) * 0.2, h * 0.32, h * 0.06, 3);
    tips.forEach(([X, Y]) => {
      for (let i = 0; i < 3; i++) {
        const r = h * (0.024 + rnd() * 0.018);
        const bx = X + (rnd() - 0.5) * h * 0.13;
        const by = Y + (rnd() - 0.5) * h * 0.11;
        ell(c, bx, by, r, r * 0.92, cols[(rnd() * 3) | 0]);
        if (h > 60) ell(c, bx, by, r * 0.3, r * 0.3, shade(gold ? '#d8641a' : '#b8305a', dim));
      }
    });
  }
  // a glazed pot with a tree in it
  function potTree(c, rnd, x, base, h, ph, gold) {
    const dim = ph === 'night' ? 0.62 : 1;
    const pw = h * 0.17;
    const ph2 = h * 0.24;
    blossomTree(c, rnd, x, base - ph2 + 2, h * 0.84, ph, gold);
    c.fillStyle = lin(c, base - ph2, base, [[0, shade(gold ? '#c8402a' : '#2a6a9a', dim)], [1, shade(gold ? '#7a1f1a' : '#173e62', dim)]]);
    c.beginPath();
    c.moveTo(x - pw, base - ph2);
    c.quadraticCurveTo(x - pw * 1.05, base, x - pw * 0.6, base);
    c.lineTo(x + pw * 0.6, base);
    c.quadraticCurveTo(x + pw * 1.05, base, x + pw, base - ph2);
    c.fill();
    c.fillStyle = shade('#ffd86a', dim);
    rr(c, x - pw * 1.12, base - ph2 - h * 0.02, pw * 2.24, h * 0.045, h * 0.02);
    c.fill();
    c.fillRect(x - pw * 0.42, base - ph2 * 0.72, pw * 0.84, ph2 * 0.42);
    c.fillStyle = shade('#d8283a', dim);
    c.fillRect(x - pw * 0.26, base - ph2 * 0.62, pw * 0.52, ph2 * 0.22);
  }
  // rows of chrysanthemum pots, as at a flower market
  function flowerRow(c, rnd, x0, x1, base, s, ph) {
    const dim = ph === 'night' ? 0.6 : ph === 'dusk' ? 0.85 : 1;
    const cols = ['#ffd23a', '#ff8a2a', '#f0508a', '#ffe88a', '#e8283a', '#c47cff'];
    let i = 0;
    for (let px = x0; px < x1; px += 11 * s) {
      const col = shade(cols[Math.floor(i++ / 5) % cols.length], dim);
      c.fillStyle = shade('#a85a34', dim);
      c.beginPath();
      c.moveTo(px - 3.4 * s, base - 5 * s);
      c.lineTo(px + 3.4 * s, base - 5 * s);
      c.lineTo(px + 2.4 * s, base);
      c.lineTo(px - 2.4 * s, base);
      c.fill();
      ell(c, px, base - 7 * s, 5 * s, 3.4 * s, shade('#3a8a3a', dim));
      for (let j = 0; j < 6; j++) ell(c, px - 4 * s + (j % 3) * 4 * s + rnd(), base - (8 + (j > 2 ? 3.4 : 0)) * s, 2.3 * s, 2 * s, col);
    }
  }
  // a market stall: striped awning, warm light
  function stall(c, x, base, s, ph, cols, out) {
    const dim = ph === 'night' ? 0.62 : ph === 'dusk' ? 0.88 : 1;
    const lit = ph === 'night' || ph === 'dusk';
    c.fillStyle = shade('#6a4428', dim);
    c.fillRect(x - 24 * s, base - 32 * s, 2.4 * s, 32 * s);
    c.fillRect(x + 22 * s, base - 32 * s, 2.4 * s, 32 * s);
    c.fillStyle = shade('#8a5a34', dim);
    c.fillRect(x - 24 * s, base - 12 * s, 48 * s, 12 * s);
    if (lit) c.drawImage(glow('#ffb84d', 64), x - 26 * s, base - 38 * s, 52 * s, 34 * s);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = shade(cols[i % 2], dim);
      c.beginPath();
      c.moveTo(x + (-20 + i * 5) * s, base - 42 * s);
      c.lineTo(x + (-15 + i * 5) * s, base - 42 * s);
      c.lineTo(x + (-22 + (i + 1) * 7) * s - 6 * s, base - 29 * s);
      c.quadraticCurveTo(x + (-22 + i * 7) * s - 2.5 * s, base - 24 * s, x + (-22 + i * 7) * s - 6 * s, base - 29 * s);
      c.fill();
    }
    [[-15, '#ff8a2a'], [-9, '#ffd23a'], [-3, '#e8283a'], [4, '#5ac84a'], [10, '#ff8a2a'], [16, '#f0508a']].forEach(([a, col]) => ell(c, x + a * s, base - 14 * s, 3.2 * s, 3 * s, shade(col, dim)));
    if (lit && out) out.push({ x, y: base - 24 * s, col: '#ffb84d', ph: x });
  }
  // the gate of the spring market: red pillars, a tiled roof, two gold couplets
  function xuanGate(c, x, base, s, ph) {
    const dim = ph === 'night' ? 0.68 : ph === 'dusk' ? 0.88 : 1;
    [-1, 1].forEach(d => {
      c.fillStyle = shade('#c8283a', dim);
      c.fillRect(x + d * 30 * s - 4 * s, base - 62 * s, 8 * s, 62 * s);
      c.fillStyle = shade('#ffd23a', dim);
      c.fillRect(x + d * 30 * s - 2.4 * s, base - 50 * s, 4.8 * s, 34 * s);
      c.fillStyle = shade('#a8142a', dim);
      for (let i = 0; i < 4; i++) c.fillRect(x + d * 30 * s - 1.4 * s, base - (47 - i * 8) * s, 2.8 * s, 4.6 * s);
    });
    c.fillStyle = shade('#a8202e', dim);
    c.fillRect(x - 38 * s, base - 68 * s, 76 * s, 11 * s);
    c.fillStyle = shade('#ffd23a', dim);
    c.fillRect(x - 38 * s, base - 69 * s, 76 * s, 2 * s);
    c.fillRect(x - 38 * s, base - 58 * s, 76 * s, 1.6 * s);
    for (let i = -2; i <= 2; i++) ell(c, x + i * 11 * s, base - 63 * s, 3 * s, 3 * s, shade('#ffd23a', dim));
    [[50, 70, 14], [32, 84, 10]].forEach(([w, y, h]) => {
      c.fillStyle = lin(c, base - (y + h) * s, base - y * s, [[0, shade('#3a8a6a', dim)], [1, shade('#1f5a48', dim)]]);
      c.beginPath();
      c.moveTo(x - (w + 6) * s, base - (y + 3) * s);
      c.quadraticCurveTo(x - w * 0.8 * s, base - (y + 1) * s, x - w * 0.55 * s, base - (y + h) * s);
      c.lineTo(x + w * 0.55 * s, base - (y + h) * s);
      c.quadraticCurveTo(x + w * 0.8 * s, base - (y + 1) * s, x + (w + 6) * s, base - (y + 3) * s);
      c.quadraticCurveTo(x, base - (y - 3) * s, x - (w + 6) * s, base - (y + 3) * s);
      c.fill();
    });
    [-1, 1].forEach(d => redLantern(c, x + d * 17 * s, base - 50 * s, s, ph));
  }
  function redLantern(c, x, y, s, ph) {
    if (ph !== 'day') c.drawImage(glow('#ff7a3a', 32), x - 15 * s, y - 15 * s, 30 * s, 30 * s);
    c.strokeStyle = '#8a5a1a';
    c.lineWidth = s;
    c.beginPath();
    c.moveTo(x, y - 9 * s);
    c.lineTo(x, y + 13 * s);
    c.stroke();
    ell(c, x, y, 6.4 * s, 5.4 * s, rad(c, x - s, y - s, 7 * s, [[0, ph === 'day' ? '#ff6a5a' : '#ffd08a'], [0.6, '#e8283a'], [1, '#a8142a']]));
    c.fillStyle = '#ffd23a';
    c.fillRect(x - 2.6 * s, y - 6.6 * s, 5.2 * s, 1.8 * s);
    c.fillRect(x - 2.6 * s, y + 4.6 * s, 5.2 * s, 1.8 * s);
    c.fillRect(x - 1.2 * s, y + 7 * s, 2.4 * s, 6 * s);
  }
  // a sampan heaped with flowers on its way to market
  function flowerBoat(c, rnd, x, y, s, ph) {
    const dim = ph === 'night' ? 0.6 : ph === 'dusk' ? 0.88 : 1;
    const cols = ['#ffd23a', '#ff8a2a', '#f0508a', '#ffe88a'];
    for (let i = 0; i < 26; i++) {
      const u = (i % 13) / 12;
      const px = x + (-27 + u * 46) * s;
      const top = 9 + Math.sin(u * Math.PI) * 9;
      ell(c, px, y - (7 + (i > 12 ? 0 : top * 0.55)) * s, 4 * s, 3.4 * s, shade('#3a8a3a', dim));
      for (let j = 0; j < 2; j++) ell(c, px + (rnd() - 0.5) * 5 * s, y - (8 + rnd() * top) * s, 2.2 * s, 2 * s, shade(cols[(i + j) % 4], dim));
    }
    ghe(c, x, y, s, ph, ['#ffd23a', '#f0508a', '#ff8a2a', '#ffe88a']);
  }

  // ---- the Nile
  function pyramid(c, x, base, w, h, ph) {
    const p = { night: ['#4a4a72', '#2a2a4e'], dawn: ['#f0b88a', '#a8707a'], day: ['#f4d490', '#c89a58'], dusk: ['#f09a5a', '#8a4a56'] }[ph];
    c.fillStyle = lin(c, base - h, base, [[0, p[0]], [1, shade(p[0], 0.9)]]);
    c.beginPath();
    c.moveTo(x, base - h);
    c.lineTo(x - w / 2, base);
    c.lineTo(x + w * 0.16, base);
    c.fill();
    c.fillStyle = lin(c, base - h, base, [[0, p[1]], [1, shade(p[1], 1.12)]]);
    c.beginPath();
    c.moveTo(x, base - h);
    c.lineTo(x + w * 0.16, base);
    c.lineTo(x + w / 2, base);
    c.fill();
    c.strokeStyle = 'rgba(60,30,30,.13)';
    c.lineWidth = 1;
    for (let i = 1; i < 11; i++) {
      const u = i / 11;
      c.beginPath();
      c.moveTo(x - (w / 2) * u, base - h * (1 - u));
      c.lineTo(x + w * 0.16 * u, base - h * (1 - u));
      c.lineTo(x + (w / 2) * u, base - h * (1 - u));
      c.stroke();
    }
  }
  function sphinx(c, x, base, s, ph) {
    const col = { night: '#3e3e62', dawn: '#c88a78', day: '#dcb470', dusk: '#a8605a' }[ph];
    c.fillStyle = lin(c, base - 40 * s, base, [[0, shade(col, 1.15)], [1, shade(col, 0.8)]]);
    c.beginPath();
    c.moveTo(x - 44 * s, base);
    c.lineTo(x - 44 * s, base - 7 * s);
    c.lineTo(x - 16 * s, base - 9 * s);
    c.quadraticCurveTo(x - 17 * s, base - 20 * s, x - 22 * s, base - 21 * s);
    c.quadraticCurveTo(x - 23 * s, base - 40 * s, x - 11 * s, base - 41 * s);
    c.quadraticCurveTo(x + 1 * s, base - 40 * s, x + 3 * s, base - 20 * s);
    c.quadraticCurveTo(x + 26 * s, base - 23 * s, x + 38 * s, base - 17 * s);
    c.quadraticCurveTo(x + 46 * s, base - 10 * s, x + 46 * s, base);
    c.fill();
    c.fillStyle = shade(col, 1.25);
    c.beginPath();
    c.ellipse(x - 14 * s, base - 30 * s, 5.4 * s, 7.4 * s, 0, 0, TAU);
    c.fill();
    c.strokeStyle = shade(col, 0.6);
    c.lineWidth = 1.1 * s;
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.moveTo(x - 7 * s + i * 1.6 * s, base - (36 - i * 4) * s);
      c.lineTo(x - 1 * s + i * 0.8 * s, base - (33 - i * 4) * s);
      c.stroke();
    }
    ell(c, x - 16.4 * s, base - 31 * s, 0.9 * s, 0.8 * s, shade(col, 0.45));
    ell(c, x - 12 * s, base - 31 * s, 0.9 * s, 0.8 * s, shade(col, 0.45));
  }
  // a river boat with one tall slanting sail
  function felucca(c, x, y, s, ph) {
    const dim = ph === 'night' ? 0.55 : ph === 'dusk' ? 0.85 : 1;
    c.fillStyle = shade('#7a4a2a', dim);
    c.beginPath();
    c.moveTo(x - 36 * s, y - 8 * s);
    c.quadraticCurveTo(x - 24 * s, y + 5 * s, x, y + 5 * s);
    c.quadraticCurveTo(x + 26 * s, y + 5 * s, x + 38 * s, y - 9 * s);
    c.quadraticCurveTo(x, y - 1 * s, x - 36 * s, y - 8 * s);
    c.fill();
    c.strokeStyle = shade('#4a2a18', dim);
    c.lineWidth = 1.8 * s;
    c.beginPath();
    c.moveTo(x - 6 * s, y - 3 * s);
    c.lineTo(x - 6 * s, y - 44 * s);
    c.moveTo(x - 26 * s, y - 24 * s);
    c.lineTo(x + 16 * s, y - 84 * s);
    c.stroke();
    c.fillStyle = lin(c, y - 84 * s, y - 8 * s, [[0, shade('#fffaf0', dim)], [1, shade('#e8d4b0', dim)]]);
    c.beginPath();
    c.moveTo(x - 25 * s, y - 23 * s);
    c.lineTo(x + 16 * s, y - 82 * s);
    c.quadraticCurveTo(x + 32 * s, y - 40 * s, x + 25 * s, y - 9 * s);
    c.quadraticCurveTo(x, y - 12 * s, x - 25 * s, y - 23 * s);
    c.fill();
    c.fillStyle = shade('#d8503a', dim);
    c.beginPath();
    c.moveTo(x + 16 * s, y - 82 * s);
    c.lineTo(x + 32 * s, y - 80 * s);
    c.lineTo(x + 17 * s, y - 75 * s);
    c.fill();
  }
  function papyrus(c, rnd, x, base, h, ph) {
    const col = { night: '#24443a', dawn: '#6a8a5a', day: '#4a9a4a', dusk: '#4a5a3a' }[ph];
    c.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const X = x + (i - 3) * h * 0.13 + (rnd() - 0.5) * 6;
      const Y = base - h * (0.6 + rnd() * 0.4);
      c.strokeStyle = shade(col, 0.8);
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x + (i - 3) * 3, base);
      c.quadraticCurveTo(x + (i - 3) * 3, (base + Y) / 2, X, Y);
      c.stroke();
      c.strokeStyle = shade(col, 1.2);
      c.lineWidth = 1;
      c.beginPath();
      for (let j = 0; j < 11; j++) {
        const a = Math.PI * (1.08 + (j / 10) * 0.84);
        c.moveTo(X, Y);
        c.quadraticCurveTo(X + Math.cos(a) * h * 0.13, Y + Math.sin(a) * h * 0.18, X + Math.cos(a) * h * 0.24, Y + Math.sin(a) * h * 0.13);
      }
      c.stroke();
    }
  }
  // the rainforest edge: layered round canopies and a few tall emergent trees
  function jungle(c, rnd, W, base, ph) {
    const g = { night: ['#142a22', '#0c1c16'], dawn: ['#4a6a48', '#2e4a32'], day: ['#3a8a3e', '#22602a'], dusk: ['#3a4a32', '#22301e'] }[ph];
    const S = Math.max(1, W / 720);
    for (let i = 0; i < Math.round(4 * S); i++) {
      const ex = W * (0.12 + (i * 0.27) / S) + rnd() * 30;
      const eh = 70 + rnd() * 40;
      c.fillStyle = ph === 'night' ? '#1a1a18' : '#5a4a3a';
      c.fillRect(ex - 2, base - eh, 4, eh);
      ell(c, ex, base - eh, 30 + rnd() * 10, 12, shade(g[0], 0.92));
      ell(c, ex + 6, base - eh - 6, 20, 9, shade(g[0], 1.12));
    }
    c.fillStyle = shade(g[1], 0.7);
    c.fillRect(0, base - 34, W, 34); // no sky between the trunks
    for (let row = 0; row < 3; row++) {
      for (let px = -20; px < W + 20; px += 20 + rnd() * 12) {
        const r = 20 + rnd() * 16 - row * 3;
        const by = base - 16 - (2 - row) * 16 - rnd() * 18;
        const col = row === 2 ? g[1] : g[0];
        ell(c, px, by, r, r * 0.85, shade(col, (0.75 + row * 0.12) + rnd() * 0.2));
        ell(c, px - r * 0.3, by - r * 0.4, r * 0.5, r * 0.38, shade(col, 1.05 + row * 0.1));
      }
    }
    c.fillStyle = shade(g[1], 0.85);
    c.fillRect(0, base - 6, W, 8);
    // hanging vines
    c.strokeStyle = shade(g[1], 1.3);
    c.lineWidth = 1.2;
    for (let i = 0; i < Math.round(14 * S); i++) {
      const vx = rnd() * W;
      c.beginPath();
      c.moveTo(vx, base - 40);
      c.quadraticCurveTo(vx + 4, base - 20, vx - 2, base - 6 - rnd() * 8);
      c.stroke();
    }
  }
  // a giant water lily pad with its turned-up rim, sometimes a flower
  function lilyPad(c, x, y, s, ph, flower) {
    const g = ph === 'night' ? ['#1f3a2a', '#14281c'] : ph === 'dusk' ? ['#4a5a30', '#34401e'] : ['#5aa040', '#3e7a2a'];
    ell(c, x, y + 1.5 * s, 22 * s, 6 * s, 'rgba(0,0,0,.25)');
    ell(c, x, y, 22 * s, 6 * s, g[1]);
    ell(c, x, y - 0.6 * s, 19.5 * s, 4.8 * s, g[0]);
    c.strokeStyle = 'rgba(0,0,0,.15)';
    c.lineWidth = 0.8;
    c.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      c.moveTo(x, y - 0.6 * s);
      c.lineTo(x + Math.cos(a) * 18 * s, y - 0.6 * s + Math.sin(a) * 4.4 * s);
    }
    c.stroke();
    if (flower) {
      const pk = ph === 'night' ? '#c8a0b8' : '#fff0f4';
      for (let i = 0; i < 6; i++) ell(c, x + 6 * s + Math.cos(i) * 3 * s, y - 3 * s + Math.sin(i) * 1.2 * s, 3 * s, 1.8 * s, i % 2 ? pk : '#ffb8cc');
      ell(c, x + 6 * s, y - 3.6 * s, 1.6 * s, 1.2 * s, '#ffe08a');
    }
  }
  // a dugout canoe
  function canoe(c, x, y, s, ph) {
    const wd = ph === 'night' ? '#2a1e16' : '#6a4228';
    c.fillStyle = 'rgba(0,0,0,.25)';
    c.beginPath();
    c.ellipse(x, y + 3 * s, 30 * s, 3 * s, 0, 0, TAU);
    c.fill();
    c.fillStyle = wd;
    c.beginPath();
    c.moveTo(x - 32 * s, y - 4 * s);
    c.quadraticCurveTo(x, y + 6 * s, x + 32 * s, y - 4 * s);
    c.quadraticCurveTo(x, y + 1 * s, x - 32 * s, y - 4 * s);
    c.fill();
    c.fillStyle = shade(wd, 1.4);
    c.fillRect(x - 24 * s, y - 2.4 * s, 48 * s, 1.2 * s);
    // a paddler
    c.fillStyle = ph === 'night' ? '#141420' : '#2a2a3a';
    ell(c, x + 8 * s, y - 7 * s, 3 * s, 4 * s, c.fillStyle);
    ell(c, x + 8 * s, y - 12.5 * s, 2.2 * s, 2.2 * s, c.fillStyle);
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 1.2 * s;
    c.beginPath();
    c.moveTo(x + 2 * s, y - 14 * s);
    c.lineTo(x + 14 * s, y + 3 * s);
    c.stroke();
  }
  function ridge(c, W, HZ, base, amp, f1, f2, ph, cols, snow) {
    const yAt = px => base - amp * (0.55 + 0.45 * Math.sin(px / f1 + ph)) - amp * 0.35 * Math.sin(px / f2 + ph * 2);
    c.beginPath();
    c.moveTo(0, HZ);
    for (let px = 0; px < W + 6; px += 6) c.lineTo(px, yAt(px));
    c.lineTo(W + 6, HZ);
    c.closePath();
    c.fillStyle = lin(c, base - amp * 1.2, HZ, [[0, cols[0]], [1, cols[1]]]);
    c.fill();
    if (!snow) return;
    c.save();
    c.clip();
    c.fillStyle = 'rgba(240,248,255,.75)';
    c.beginPath();
    for (let px = 0; px < W + 6; px += 6) c.lineTo(px, yAt(px));
    for (let px = W + 6; px > -6; px -= 6) c.lineTo(px, yAt(px) + 10 + 6 * Math.sin(px / 13));
    c.fill();
    c.restore();
  }

  // ---- Loch Ness
  const HEATH = { night: ['#4a4a7a', '#2a2e50'], dawn: ['#b88aa8', '#7a6284'], day: ['#a88ac0', '#6a8a6a'], dusk: ['#9a5a84', '#4e3a5e'] };
  // a ruined castle on its headland: a broken tower, a curtain wall, one lit window
  function castle(c, x, base, s, ph) {
    const p = { night: ['#3c4260', '#23283e'], dawn: ['#a08a94', '#6a5a6c'], day: ['#b4ae9e', '#7e7a70'], dusk: ['#8a6470', '#4c3a4c'] }[ph];
    const wall = (a, y0, w, h, tone) => {
      c.fillStyle = lin(c, base - (y0 + h) * s, base - y0 * s, [[0, shade(p[0], tone)], [1, shade(p[1], tone)]]);
      c.fillRect(x + a * s, base - (y0 + h) * s, w * s, h * s);
    };
    const teeth = (a, y, n, w, tone) => {
      c.fillStyle = shade(p[0], tone);
      for (let i = 0; i < n; i++) if ((i * 7 + n) % 5) c.fillRect(x + (a + i * w * 2) * s, base - (y + w) * s, w * s, (w + 1) * s);
    };
    wall(-64, 0, 128, 20, 0.9);
    teeth(-64, 20, 13, 5, 0.9);
    wall(24, 0, 26, 44, 0.95);
    teeth(24, 44, 3, 5, 0.95);
    // the great tower, its corner fallen in
    c.fillStyle = lin(c, base - 92 * s, base, [[0, p[0]], [1, p[1]]]);
    c.beginPath();
    [[-42, 0], [-42, 88], [-35, 88], [-35, 82], [-29, 82], [-29, 90], [-21, 90], [-21, 80], [-14, 74], [-15, 64], [-8, 58], [-8, 0]].forEach(([a, b]) => c.lineTo(x + a * s, base - b * s));
    c.fill();
    c.fillStyle = 'rgba(0,0,0,.16)';
    c.fillRect(x - 15 * s, base - 58 * s, 7 * s, 58 * s);
    c.strokeStyle = 'rgba(20,16,30,.2)';
    c.lineWidth = 1;
    for (let i = 0; i < 9; i++) {
      c.beginPath();
      c.moveTo(x + (-41 + (i % 3) * 8) * s, base - (10 + i * 8) * s);
      c.lineTo(x + (-30 + (i % 3) * 8) * s, base - (10 + i * 8) * s);
      c.stroke();
    }
    const lit = ph === 'night' || ph === 'dusk';
    [[-34, 60], [-22, 44], [-33, 28], [33, 26], [-2, 6]].forEach(([a, b], i) => {
      const on = lit && i < 2;
      if (on) c.drawImage(glow('#ffc86a', 32), x + (a - 11) * s, base - (b + 16) * s, 26 * s, 26 * s);
      c.fillStyle = on ? '#ffd88a' : 'rgba(20,16,34,.7)';
      rr(c, x + a * s, base - (b + 9) * s, 5 * s, 9 * s, 2.4 * s);
      c.fill();
    });
    // ivy
    for (let i = 0; i < 9; i++) ell(c, x + (-42 + (i % 3) * 4) * s, base - (4 + i * 5) * s, 4 * s, 3.4 * s, shade(LEAF[ph], 0.9 + (i % 3) * 0.15));
  }
  // a ring of old standing stones
  function stones(c, x, base, s, ph) {
    const p = ROCK[ph];
    [[-34, 20, 9], [-20, 27, 10], [-4, 31, 11], [13, 26, 10], [28, 19, 9]].forEach(([a, h, w], i) => {
      c.fillStyle = lin(c, base - h * s, base, [[0, p[0]], [1, p[1]]]);
      c.beginPath();
      c.moveTo(x + a * s, base);
      c.lineTo(x + (a + 1.5) * s, base - h * s);
      c.quadraticCurveTo(x + (a + w * 0.5) * s, base - (h + 5) * s, x + (a + w - 1) * s, base - (h - 3) * s);
      c.lineTo(x + (a + w) * s, base);
      c.fill();
      ell(c, x + (a + w * 0.4) * s, base - h * 0.35 * s, 2.4 * s, 1.6 * s, shade(LEAF[ph], 1.2 + (i % 2) * 0.2));
    });
  }
  function heather(c, rnd, W, y, ph) {
    const dim = ph === 'night' ? 0.55 : ph === 'dusk' ? 0.85 : 1;
    const cols = ['#b05ac8', '#d88ae0', '#8a4aa8', '#5a8a4a'];
    for (let i = 0; i < W / 5; i++) {
      const x = rnd() * W;
      ell(c, x, y - rnd() * 5, 5 + rnd() * 4, 3 + rnd() * 2.4, shade(cols[(rnd() * 4) | 0], dim));
    }
  }
  function rowBoat(c, x, y, s, ph) {
    const dim = ph === 'night' ? 0.55 : ph === 'dusk' ? 0.85 : 1;
    ell(c, x, y + 4 * s, 32 * s, 4 * s, 'rgba(8,20,24,.3)');
    c.fillStyle = shade('#1f5a6a', dim);
    c.beginPath();
    c.moveTo(x - 32 * s, y - 10 * s);
    c.quadraticCurveTo(x - 24 * s, y + 4 * s, x - 8 * s, y + 5 * s);
    c.lineTo(x + 20 * s, y + 5 * s);
    c.quadraticCurveTo(x + 28 * s, y, x + 29 * s, y - 8 * s);
    c.quadraticCurveTo(x, y - 3 * s, x - 32 * s, y - 10 * s);
    c.fill();
    c.strokeStyle = shade('#f0e4c8', dim);
    c.lineWidth = 2 * s;
    c.beginPath();
    c.moveTo(x - 32 * s, y - 10 * s);
    c.quadraticCurveTo(x, y - 3 * s, x + 29 * s, y - 8 * s);
    c.stroke();
    c.strokeStyle = shade('#a8743f', dim);
    c.lineWidth = 1.7 * s;
    c.beginPath();
    c.moveTo(x - 2 * s, y - 9 * s);
    c.lineTo(x + 26 * s, y + 9 * s);
    c.moveTo(x - 6 * s, y - 9 * s);
    c.lineTo(x - 28 * s, y + 8 * s);
    c.stroke();
    // a lantern at the bow
    if (ph !== 'day') c.drawImage(glow('#ffd27a', 32), x - 43 * s, y - 29 * s, 26 * s, 26 * s);
    ell(c, x - 30 * s, y - 16 * s, 2.6 * s, 3.4 * s, '#ffe08a');
  }

  // ---- the Milky Way
  const SPACE = {
    night: ['#050418', '#120c3a', '#2c1a66', '#5a3a9c'],
    dawn: ['#120a34', '#3a1a62', '#8a3a8a', '#f08aa8'],
    day: ['#0c1450', '#1f3a94', '#4a6ad0', '#8ac0f4'],
    dusk: ['#100828', '#34145a', '#7a2a7a', '#f0845a'],
  };
  const NGAN = {
    night: ['#5a48a8', '#33247a', '#1b1252', '#0c082e'],
    dawn: ['#c884c0', '#744a9a', '#382a6e', '#170f3c'],
    day: ['#8ab0f4', '#4a68cc', '#2c3a94', '#151c58'],
    dusk: ['#d88a94', '#7e4488', '#3a2464', '#160c36'],
  };
  function cosmos(c, W, HZ, ph) {
    const r = rng(2607);
    c.save();
    c.beginPath();
    c.rect(0, 0, W, HZ + 4);
    c.clip();
    // the river of stars across the sky: soft clouds of light along a slanting band
    const band = u => [W * u, HZ * (0.78 - u * 0.62 + 0.06 * Math.sin(u * 9))];
    const cols = ['#c47cff', '#7a9aff', '#ff8ad0', '#8af0ff'];
    for (let i = 0; i < 46; i++) {
      const [x, y] = band(r() * 1.1 - 0.05);
      const s = HZ * (0.2 + r() * 0.3);
      c.globalAlpha = 0.1 + r() * 0.13;
      c.drawImage(glow(cols[i % 4], 128), x - s, y - s * 0.6 + (r() - 0.5) * HZ * 0.16, s * 2, s * 1.2);
    }
    c.globalAlpha = 1;
    for (let i = 0; i < 420; i++) {
      const on = i < 270;
      const [bx, by] = band(r());
      const x = on ? bx : r() * W;
      const y = on ? by + (r() + r() - 1) * HZ * 0.17 : r() * HZ * 0.94;
      const s = 0.35 + r() * r() * 1.2;
      ell(c, x, y, s, s, `rgba(255,${230 + ((r() * 25) | 0)},255,${0.35 + r() * 0.65})`);
    }
    for (let i = 0; i < 9; i++) star4(c, r() * W, r() * HZ * 0.7, 3 + r() * 3.5, 'rgba(255,255,255,.9)');
    c.restore();
    // a ringed giant and a little moon
    const px = W * 0.86;
    const py = HZ * 0.3;
    const R = Math.min(46, HZ * 0.2);
    const ring = near => {
      c.save();
      c.translate(px, py);
      c.rotate(-0.3);
      [[1.95, 0.16, 'rgba(255,220,170,.75)'], [1.62, 0.09, 'rgba(255,170,200,.65)']].forEach(([k, w, col]) => {
        c.strokeStyle = col;
        c.lineWidth = R * w;
        c.beginPath();
        c.ellipse(0, 0, R * k, R * k * 0.24, 0, near ? 0 : Math.PI, near ? Math.PI : TAU);
        c.stroke();
      });
      c.restore();
    };
    c.drawImage(glow('#ffb48a', 128), px - R * 2.6, py - R * 2.6, R * 5.2, R * 5.2);
    ring(false);
    ell(c, px, py, R, R, rad(c, px - R * 0.4, py - R * 0.4, R * 1.5, [[0, '#ffe8c0'], [0.45, '#f0a070'], [1, '#6a2a6a']]));
    c.save();
    c.beginPath();
    c.arc(px, py, R, 0, TAU);
    c.clip();
    c.translate(px, py);
    c.rotate(-0.3);
    [[-0.55, 0.14], [-0.15, 0.2], [0.3, 0.12], [0.62, 0.18]].forEach(([y, h], i) => {
      c.fillStyle = i % 2 ? 'rgba(255,240,210,.22)' : 'rgba(150,50,90,.22)';
      c.fillRect(-R, y * R, R * 2, h * R);
    });
    c.restore();
    ring(true);
    const mx = W * 0.12;
    const my = HZ * 0.24;
    c.drawImage(glow('#bcd8ff', 64), mx - 40, my - 40, 80, 80);
    ell(c, mx, my, 15, 15, rad(c, mx - 5, my - 5, 20, [[0, '#ffffff'], [0.6, '#bcccf0'], [1, '#5a6ab0']]));
    [[-4, 3, 3.4], [5, -4, 2.4], [4, 6, 2]].forEach(([a, b, s]) => ell(c, mx + a, my + b, s, s * 0.85, 'rgba(90,110,170,.4)'));
  }
  // an island of rock adrift on the river, with glowing crystals
  function isle(c, rnd, x, base, w, h, ph) {
    c.fillStyle = lin(c, base - h, base + 6, [[0, '#6a4aa0'], [1, '#2a1a56']]);
    c.beginPath();
    c.moveTo(x - w / 2, base + 6);
    for (let i = 0; i <= 12; i++) {
      const u = i / 12;
      c.lineTo(x - w / 2 + u * w, base - Math.sin(u * Math.PI) * h * (0.72 + rnd() * 0.3));
    }
    c.lineTo(x + w / 2, base + 6);
    c.fill();
    const cols = [['#8af0ff', '#3a8ae0'], ['#ffb0f0', '#b04ad8'], ['#fff0a0', '#f09a3a']];
    const n = Math.round(w / 16);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      const px = x - w * 0.4 + u * w * 0.8;
      const py = base - Math.sin((0.1 + u * 0.8) * Math.PI) * h * 0.72 + 4;
      const H = 13 + rnd() * 22;
      const a = (u - 0.5) * 0.9;
      const k = cols[(rnd() * 3) | 0];
      c.globalAlpha = 0.55;
      c.drawImage(glow(k[0], 32), px - H, py - H * 1.3, H * 2, H * 2);
      c.globalAlpha = 1;
      c.save();
      c.translate(px, py);
      c.rotate(a);
      c.fillStyle = lin(c, -H, 0, [[0, k[0]], [1, k[1]]]);
      c.beginPath();
      [[-4, 0], [-4.6, -H * 0.72], [0, -H], [4.6, -H * 0.72], [4, 0]].forEach(p => c.lineTo(...p));
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)';
      c.beginPath();
      [[-3.6, 0], [-4.2, -H * 0.7], [0, -H], [-0.8, 0]].forEach(p => c.lineTo(...p));
      c.fill();
      c.restore();
    }
  }
  // the magpie bridge of the seventh night: an arch of birds and starlight
  function magpies(c, x0, x1, base, rise, ph) {
    const at = u => [x0 + (x1 - x0) * u, base - Math.sin(u * Math.PI) * rise];
    c.lineCap = 'round';
    [[13, 'rgba(255,214,140,.16)'], [6, 'rgba(255,230,180,.34)'], [1.6, 'rgba(255,250,230,.9)']].forEach(([w, col]) => {
      c.strokeStyle = col;
      c.lineWidth = w;
      c.beginPath();
      for (let i = 0; i <= 40; i++) c.lineTo(...at(i / 40));
      c.stroke();
    });
    const n = Math.max(17, Math.round((x1 - x0) / 26));
    for (let i = 0; i < n; i++) {
      const [x, y] = at((i + 0.5) / n);
      const f = i < (n - 1) / 2 ? 1 : -1;
      const s = 0.95;
      c.save();
      c.translate(x, y - 5);
      c.scale(f * s, s);
      c.fillStyle = '#181c48';
      c.beginPath();
      c.moveTo(-14, 3);
      c.quadraticCurveTo(-3, -4, 5, -2);
      c.quadraticCurveTo(9, -5, 11, -1);
      c.lineTo(14, 0);
      c.quadraticCurveTo(8, 5, 0, 4);
      c.closePath();
      c.fill();
      ell(c, 1, 2.4, 4.4, 1.9, '#f4f6ff');
      c.fillStyle = '#4a62d0';
      c.beginPath();
      c.moveTo(4, -1);
      c.quadraticCurveTo(-1, i % 2 ? -12 : -9, -9, i % 2 ? -13 : -7);
      c.quadraticCurveTo(-5, -3, -4, 1);
      c.fill();
      c.restore();
    }
  }
  // a crescent moon for a boat
  function moonBoat(c, x, y, s) {
    c.drawImage(glow('#ffe9a0', 64), x - 48 * s, y - 42 * s, 96 * s, 72 * s);
    c.globalAlpha = 0.3;
    c.drawImage(glow('#ffe9a0', 32), x - 22 * s, y, 44 * s, 26 * s);
    c.globalAlpha = 1;
    c.fillStyle = lin(c, y - 24 * s, y + 6 * s, [[0, '#fff8d8'], [1, '#ffc85a']]);
    c.beginPath();
    c.moveTo(x - 30 * s, y - 24 * s);
    c.bezierCurveTo(x - 32 * s, y + 14 * s, x + 32 * s, y + 14 * s, x + 30 * s, y - 24 * s);
    c.bezierCurveTo(x + 20 * s, y - 4 * s, x - 20 * s, y - 4 * s, x - 30 * s, y - 24 * s);
    c.fill();
    c.strokeStyle = '#8a6ad0';
    c.lineWidth = 1.4 * s;
    c.beginPath();
    c.moveTo(x, y - 6 * s);
    c.lineTo(x, y - 40 * s);
    c.stroke();
    c.fillStyle = 'rgba(200,170,255,.85)';
    c.beginPath();
    c.moveTo(x + 1.5 * s, y - 39 * s);
    c.quadraticCurveTo(x + 22 * s, y - 24 * s, x + 17 * s, y - 11 * s);
    c.lineTo(x + 1.5 * s, y - 11 * s);
    c.fill();
    star4(c, x, y - 43 * s, 5 * s, '#ffffff');
  }

  // what the map packs may paint with
  const KIT = {
    TAU, ell, rr, lin, rad, rgba, shade, hex, rng, glow, star4, mkCanvas, pine, palm, karst, island, ridge, sakura, blossomTree, pyramid, papyrus, castle, stones, heather, rowBoat,
    canoe, junk, stall, stilt, redLantern, lanternString, lilyPad, gift, lightOf, SKY, WATER, SEA, JADE, LOCH, LEAF, SAND, ISLE, MTN, HILL, GREEN, ROCK,
  };
  // paint the still scene. w = { phase, wx, moon, noel }. Returns { c, lights, G }
  function scene(W, H, k, w, lite) {
    const G = geo(W, H);
    const { HZ, DY } = G;
    // a lake wider than 720: more trees, boats and lights at the same spacing, never stretched ones
    const S = Math.max(1, W / 720);
    const more = n => Math.round(n * S);
    // f as a share of the width, but keeping its 720 distance from the thing at f0, so what belongs together stays together
    const near = (f0, f) => W * f0 + Math.min(W, 720) * (f - f0);
    // a wide lake gets a third and a fourth boat
    const fleet = boat => {
      if (W >= 1000) boat(W * 0.2, HZ + 72, 0.92);
      if (W >= 1400) boat(W * 0.86, HZ + 58, 0.85);
    };
    const c = mkCanvas(W * k, H * k);
    const x = c.getContext('2d');
    x.scale(k, k);
    const ph = w.phase;
    const sea = w.map === 'sea';
    const hl = w.map === 'halong';
    const mk = w.map === 'mekong';
    const pq = w.map === 'phuquoc';
    const ha = w.map === 'hoian';
    const am = w.map === 'amazon';
    const fj = w.map === 'fuji';
    const xu = w.map === 'xuan';
    const ni = w.map === 'nile';
    const ns = w.map === 'ness';
    const ng = w.map === 'ngan';
    const warm = w.map !== 'lake';
    const snowy = !warm && (!!w.noel || w.wx === 'snow');
    const over = w.wx === 'storm' ? 0.5 : w.wx === 'rain' ? 0.32 : w.wx === 'fog' ? 0.22 : w.wx === 'sand' ? 0.29 : w.wx === 'snow' ? 0.14 : 0;
    const veilC = w.wx === 'sand' ? (ph === 'night' ? '110,90,80' : '226,178,110') : '';
    const rnd = rng(9173);
    // a map from a pack paints itself through three hooks (worlds.js)
    const pk = window.PFWorlds && window.PFWorlds.of(w.map);
    const sk = (ng ? SPACE : (pk && pk.sky) || SKY)[ph];
    x.fillStyle = lin(x, 0, HZ, [[0, sk[0]], [0.45, sk[1]], [0.85, sk[2]], [1, sk[3]]]);
    x.fillRect(0, 0, W, HZ + 4);
    const li = lightOf(G, ph);
    if (ng) {
      if (w.wx === 'aurora') x.drawImage(aurora(W, HZ, k).c, 0, 0, W, HZ);
      cosmos(x, W, HZ, ph);
    } else if (over < 0.3) {
      if (ph === 'night' || ph === 'dusk') {
        for (let i = 0; i < more(90); i++) {
          const sx = rnd() * W;
          const sy = rnd() * HZ * 0.7;
          const r = rnd() * 1.1 + 0.3;
          ell(x, sx, sy, r, r, `rgba(255,255,255,${(0.3 + rnd() * 0.6) * (ph === 'dusk' ? 0.5 : 1)})`);
        }
      }
      if (ph === 'night' && !over && w.wx !== 'aurora') {
        // a faint hint of the northern lights on clear nights
        x.globalAlpha = 0.16;
        x.drawImage(aurora(W, HZ, k).c, 0, 0, W, HZ);
        x.globalAlpha = 1;
      }
      if (ph === 'night' && w.wx === 'aurora') {
        const au = aurora(W, HZ, k);
        x.globalAlpha = 0.95;
        x.drawImage(au.c, 0, 0, W, HZ);
        x.globalAlpha = 1;
      }
      x.drawImage(glow(li.col, 128), li.x - li.r * 4, li.y - li.r * 4, li.r * 8, li.r * 8);
      if (ph === 'night' && w.moon) {
        // full moon: a wider halo and a lighter sky around it
        x.drawImage(glow('#dfe8ff', 128), li.x - li.r * 9, li.y - li.r * 7, li.r * 18, li.r * 14);
        ell(x, li.x, li.y, li.r * 2.1, li.r * 2.1, null, 'rgba(230,236,255,.18)', 2);
      }
      // the disc is painted on its own layer, so a crescent cut never erases the sky behind it
      const md = Math.ceil(li.r * 2 + 4);
      const mc = mkCanvas(md * k, md * k);
      const m = mc.getContext('2d');
      m.scale(k, k);
      const cx = md / 2;
      ell(m, cx, cx, li.r, li.r, rad(m, cx - 6, cx - 6, li.r + 2, [[0, '#fffbe8'], [0.7, li.col], [1, shade(li.col, 0.92)]]));
      if (ph === 'night') {
        if (w.moon) {
          ell(m, cx - 8, cx - 6, 5, 4, 'rgba(220,180,110,.35)');
          ell(m, cx + 8, cx + 6, 6, 5, 'rgba(220,180,110,.3)');
        } else {
          m.globalCompositeOperation = 'destination-out';
          ell(m, cx + 10, cx - 6, li.r, li.r, '#000');
          m.globalCompositeOperation = 'source-over';
        }
      }
      x.drawImage(mc, li.x - cx, li.y - cx, md, md);
    }
    if (over) {
      x.fillStyle = veilC ? `rgba(${veilC},${over * 2.5})` : w.wx === 'fog' ? `rgba(180,192,214,${over})` : `rgba(52,60,84,${over})`;
      x.fillRect(0, 0, W, HZ + 4);
    }
    if (w.wx === 'rainbow' && ph !== 'night') {
      const rc = ['#ff6a6a', '#ffb84d', '#ffe86a', '#7ee08a', '#6ab8ff', '#a88aff'];
      x.lineWidth = 6;
      x.globalAlpha = 0.3;
      rc.forEach((col, i) => {
        x.strokeStyle = col;
        x.beginPath();
        x.arc(W * 0.4, HZ + 30, HZ * 0.95 - i * 6, Math.PI * 1.06, Math.PI * 1.94);
        x.stroke();
      });
      x.globalAlpha = 1;
    }
    // the pack's hooks get the scene's sizes and helpers
    const lights = [];
    const E = pk && { W, H, HZ, DY, G, S, more, spot: near, fleet, ph, dark: ph === 'night' || ph === 'dusk', w, snow: w.wx === 'snow', lights, lite, h: KIT };
    const hook = (name, g) => {
      if (!pk || !pk[name]) return;
      g.save();
      pk[name](g, E);
      g.restore();
    };
    if (pk) hook('far', x);
    else if (sea) {
      // open sea: far islands and a lighthouse on the horizon
      const ic = ISLE[ph];
      island(x, W * 0.5, HZ + 2, 150, 20, shade(ic, 1.1));
      island(x, W * 0.62, HZ + 2, 90, 30, ic);
      island(x, W * 0.86, HZ + 2, 200, 44, ic);
      const lx = W * 0.89;
      x.fillStyle = ph === 'night' ? '#c9d0e0' : '#f4f7ff';
      x.beginPath();
      x.moveTo(lx - 7, HZ - 38);
      x.lineTo(lx - 4, HZ - 78);
      x.lineTo(lx + 4, HZ - 78);
      x.lineTo(lx + 7, HZ - 38);
      x.fill();
      x.fillStyle = '#e0475f';
      x.fillRect(lx - 6, HZ - 52, 12, 6);
      x.fillRect(lx - 5, HZ - 68, 10, 6);
      x.fillStyle = '#2a2f4a';
      x.fillRect(lx - 5, HZ - 86, 10, 8);
      x.beginPath();
      x.moveTo(lx - 7, HZ - 86);
      x.lineTo(lx, HZ - 93);
      x.lineTo(lx + 7, HZ - 86);
      x.fill();
      if (ph !== 'day') x.drawImage(glow('#ffe08a', 64), lx - 26, HZ - 108, 52, 44);
      ell(x, lx, HZ - 82, 3, 2.5, '#ffe08a');
    } else if (hl) {
      // far towers, pale with distance
      const hr = rng(4242);
      for (let i = 0; i < more(9); i++) {
        const fw = 26 + hr() * 30;
        karst(x, hr, W * (0.05 + (i * 0.115) / S) + hr() * 30, HZ + 2, fw, 30 + hr() * 40, ph, ph === 'night' ? 0.35 : 0.55, sk[3]);
      }
    } else if (fj) {
      // the mountain, far hills and the pagoda
      fujiSan(x, W * 0.62, HZ + 2, Math.min(W * 0.9, HZ * 3.2), HZ * 0.74, ph, sk[3]);
      ridge(x, W, HZ, HZ * 0.97, 10, 60, 21, 2.2, GREEN[ph].map(v => shade(v, 0.75)), false);
      pagoda(x, W * 0.3, HZ - 8, 0.7, ph);
    } else if (ns) {
      // the Highlands: bare tops, then slopes purple with heather
      const hc = HEATH[ph];
      ridge(x, W, HZ, HZ * 0.62, 34, 110, 37, 0.9, [shade(hc[0], 0.86), shade(hc[1], 0.95)], w.wx === 'snow');
      ridge(x, W, HZ, HZ * 0.78, 24, 84, 29, 2.6, [hc[0], hc[1]], false);
      ridge(x, W, HZ, HZ * 0.92, 10, 58, 19, 0.6, GREEN[ph].map(v => shade(v, 0.85)), false);
    } else if (ng) {
      const ir = rng(7707);
      [[0.36, 80, 10], [0.55, 60, 8], [0.7, 90, 12]].forEach(([fx, iw, ih]) => isle(x, ir, W * fx, HZ + 1, iw, ih, ph));
    } else if (ni) {
      // desert: dunes, three pyramids and the sphinx
      const sd = SAND[ph];
      ridge(x, W, HZ, HZ * 0.93, 9, 120, 47, 0.8, [shade(sd[0], 0.92), shade(sd[1], 0.92)], false);
      const pw = Math.min(W * 0.34, HZ * 1.25);
      pyramid(x, W * 0.7, HZ + 2, pw, pw * 0.6, ph);
      pyramid(x, W * 0.5, HZ + 2, pw * 0.76, pw * 0.46, ph);
      pyramid(x, W * 0.355, HZ + 2, pw * 0.44, pw * 0.27, ph);
      sphinx(x, W * 0.87, HZ + 1, Math.min(1.1, HZ / 200), ph);
    } else if (mk || ha || am || xu) {
      // far, flat delta (Hoi An: the far shore of the Thu Bon): a faint line of trees on the other bank
      ridge(x, W, HZ, HZ * 0.96, 7, 50, 17, 0.9, GREEN[ph].map(v => shade(v, 1.15)), false);
    } else if (pq) {
      const ic = ISLE[ph];
      island(x, W * 0.42, HZ + 2, 280, 24, shade(ic, 1.12));
      island(x, W * 0.66, HZ + 2, 170, 16, ic);
      dinhCau(x, W * 0.12, HZ + 4, ph);
    } else {
      ridge(x, W, HZ, HZ * 0.7, 42, 80, 31, 0.4, snowy ? MTN[ph] : GREEN[ph].map(v => shade(v, 0.8)), snowy);
      ridge(x, W, HZ, HZ * 0.83, 22, 60, 23, 1.7, snowy ? HILL[ph] : GREEN[ph], snowy);
    }
    x.fillStyle = lin(x, HZ * 0.7, HZ, [[0, 'rgba(120,150,210,0)'], [1, ng ? 'rgba(200,140,255,.28)' : ph === 'day' ? 'rgba(200,225,250,.4)' : 'rgba(120,150,210,.32)']]);
    x.fillRect(0, HZ * 0.7, W, HZ * 0.3);
    // trees, drawn on their own layer so the water can mirror them
    const tl = mkCanvas(W * k, (HZ + 12) * k);
    const t = tl.getContext('2d');
    t.scale(k, k);
    const dark = ph === 'night' || ph === 'dusk';
    const bigX = W * 0.12;
    hook('near', t);
    if (sea) {
      palm(t, rnd, W * 0.04, HZ + 10, Math.min(150, HZ * 0.72), 0.55, dark, w.noel ? 14 : 0, lights);
      palm(t, rnd, W * 0.15, HZ + 6, Math.min(110, HZ * 0.55), -0.4, dark, w.noel ? 10 : 0, lights);
      palm(t, rnd, W * 0.25, HZ + 4, Math.min(80, HZ * 0.42), 0.3, dark, 0, lights);
      if (w.noel) {
        gift(t, W * 0.08, HZ - 4, 20, 15, '#e0475f', '#ffd27a');
        gift(t, W * 0.19, HZ - 2, 16, 12, '#4a7bff', '#f4f7ff');
      }
    }
    if (mk) {
      // the near bank: nipa and coconut palms, houses on stilts
      t.fillStyle = lin(t, HZ - 14, HZ + 8, [[0, LEAF[ph]], [1, shade(LEAF[ph], 0.7)]]);
      t.beginPath();
      t.moveTo(0, HZ + 8);
      for (let px = 0; px < W + 10; px += 10) t.lineTo(px, HZ - 6 - 4 * Math.sin(px / 37) - 2 * Math.sin(px / 11));
      t.lineTo(W, HZ + 8);
      t.closePath();
      t.fill();
      const mr = rng(5151);
      for (let i = 0; i < more(14); i++) palm(t, mr, W * (0.02 + (i * 0.072) / S) + mr() * 16, HZ + 2, 30 + mr() * 34, (mr() - 0.5) * 0.8, dark, 0, null);
      for (let i = 0; i < more(5); i++) stilt(t, W * (0.1 + (i * 0.2) / S) + mr() * 24, HZ + 6, 0.8 + mr() * 0.3, ph, mr, lights);
    }
    if (ha) {
      // the old town along the far bank: a stone embankment, shophouses, lantern strings, the covered bridge
      t.fillStyle = lin(t, HZ - 8, HZ + 8, [[0, shade('#b8a888', dark ? 0.45 : 1)], [1, shade('#7a6a50', dark ? 0.45 : 1)]]);
      t.fillRect(0, HZ - 4, W, 12);
      const hr = rng(6262);
      const xs = [];
      for (let px = near(0.1, 0.26); px < W + 15; px += 30 + hr() * 8) {
        oldHouse(t, px, HZ - 3, 0.95 + hr() * 0.25, ph, hr, lights);
        xs.push(px);
      }
      for (let i = 0; i + 1 < xs.length; i += 2) lanternString(t, xs[i], xs[i + 1], HZ - 30, 5, ph, hr, lights);
      ell(t, near(0.1, 0.22), HZ - 22, 16, 18, shade(LEAF[ph], 0.9));
      ell(t, near(0.1, 0.2), HZ - 34, 11, 12, shade(LEAF[ph], 1.1));
      chuaCau(t, W * 0.1, HZ - 1, 1, ph);
    }
    if (ns) {
      // the headland with the castle, pines and standing stones on the far bank
      const nr = rng(1933);
      t.fillStyle = lin(t, HZ - 26, HZ + 8, [[0, shade(LEAF[ph], 1.25)], [1, shade(LEAF[ph], 0.7)]]);
      t.beginPath();
      t.moveTo(0, HZ + 8);
      t.lineTo(0, HZ - 14);
      t.bezierCurveTo(W * 0.08, HZ - 28, W * 0.24, HZ - 24, W * 0.33, HZ - 4);
      for (let px = W * 0.33; px < W + 10; px += 10) t.lineTo(px, HZ - 4 - 3 * Math.sin(px / 41) - Math.max(0, (px / W - 0.75) * 40));
      t.lineTo(W, HZ + 8);
      t.fill();
      const cs = Math.min(1.25, HZ / 165);
      castle(t, W * 0.16, HZ - 19, cs, ph);
      for (let i = 0; i < more(9); i++) pine(t, nr, W * (0.4 + (i * 0.036) / S) + nr() * 8, HZ + 1, 30 + nr() * 28, 0, false, w.wx === 'snow', dark, null);
      stones(t, W * 0.82, HZ - 5, Math.min(1.2, HZ / 180), ph);
      for (let i = 0; i < 3; i++) pine(t, nr, W * (0.93 + (i * 0.03) / S), HZ - 6, 60 + nr() * 34, 0, false, w.wx === 'snow', dark, null);
      heather(t, nr, W, HZ + 3, ph);
    }
    if (ng) {
      const ir = rng(4141);
      isle(t, ir, W * 0.08, HZ + 4, Math.min(190, W * 0.24), HZ * 0.2, ph);
      isle(t, ir, W * 0.93, HZ + 4, Math.min(170, W * 0.22), HZ * 0.17, ph);
      magpies(t, W * 0.2, W * 0.8, HZ - 5, HZ * 0.3, ph);
    }
    if (ni) {
      // the green strip along the river: date palms and papyrus
      t.fillStyle = lin(t, HZ - 10, HZ + 8, [[0, shade(LEAF[ph], 1.15)], [1, shade(LEAF[ph], 0.7)]]);
      t.beginPath();
      t.moveTo(0, HZ + 8);
      for (let px = 0; px < W + 10; px += 10) t.lineTo(px, HZ - 3 - 2.5 * Math.sin(px / 43) - 1.2 * Math.sin(px / 12));
      t.lineTo(W, HZ + 8);
      t.fill();
      const nr = rng(4747);
      palm(t, nr, W * 0.05, HZ + 6, Math.min(130, HZ * 0.62), 0.4, dark, 0, null);
      palm(t, nr, W * 0.13, HZ + 4, Math.min(100, HZ * 0.48), -0.3, dark, 0, null);
      palm(t, nr, W * 0.21, HZ + 4, Math.min(72, HZ * 0.36), 0.3, dark, 0, null);
      palm(t, nr, W * 0.97, HZ + 6, Math.min(110, HZ * 0.52), -0.4, dark, 0, null);
      for (let i = 0; i < more(9); i++) papyrus(t, nr, W * (0.02 + (i * 0.12) / S) + nr() * 20, HZ + 7, 22 + nr() * 16, ph);
    }
    if (xu) {
      // the spring market on the near bank: blossom trees, stalls, pots in rows, the gate, lanterns
      const xr = rng(2027);
      t.fillStyle = lin(t, HZ - 10, HZ + 8, [[0, shade('#c8a878', dark ? 0.5 : 1)], [1, shade('#8a6a48', dark ? 0.5 : 1)]]);
      t.fillRect(0, HZ - 7, W, 16);
      for (let i = 0; i < more(12); i++) ell(t, W * (0.03 + (i * 0.088) / S), HZ - 12 - (i % 3) * 3, 24, 14, shade(LEAF[ph], 0.95 + (i % 3) * 0.1));
      const th = Math.min(120, HZ * 0.58);
      [[0.04, 1, 1], [0.17, 0.72, 0], [0.33, 0.8, 1], [0.6, 0.78, 0], [0.77, 0.85, 1], [0.95, 1, 0]].forEach(([fx, s, gold]) => blossomTree(t, xr, W * fx, HZ - 4, th * s, ph, gold));
      [[0.105, ['#e8283a', '#fff4e0']], [0.25, ['#ffb01a', '#fff4e0']], [0.68, ['#2a9a7a', '#fff4e0']], [0.865, ['#e8283a', '#fff4e0']]].forEach(([fx, cols]) => stall(t, W * fx, HZ + 1, 0.95, ph, cols, lights));
      xuanGate(t, W * 0.465, HZ + 2, Math.min(1.25, HZ / 180), ph);
      for (let i = 0; i < 4; i++) {
        const a = [near(0.04, 0.02), near(0.17, 0.2), near(0.465, 0.54), near(0.77, 0.74)][i];
        const b = [near(0.17, 0.2), near(0.465, 0.4), near(0.77, 0.74), near(0.95, 0.98)][i];
        t.strokeStyle = 'rgba(90,50,20,.7)';
        t.lineWidth = 0.9;
        t.beginPath();
        t.moveTo(a, HZ - 52);
        t.quadraticCurveTo((a + b) / 2, HZ - 38, b, HZ - 52);
        t.stroke();
        for (let j = 1; j < more(6); j++) {
          const u = j / more(6);
          redLantern(t, a + (b - a) * u, HZ - 52 + 28 * u * (1 - u) + 6, 0.62, ph);
        }
      }
      flowerRow(t, xr, 6, W, HZ + 5, 0.9, ph);
    }
    if (am) {
      jungle(t, rng(7171), W, HZ + 6, ph);
    }
    if (fj) {
      // cherry trees on the near shore, the gate at the water
      const fr = rng(8383);
      t.fillStyle = lin(t, HZ - 8, HZ + 8, [[0, shade(LEAF[ph], 1.1)], [1, shade(LEAF[ph], 0.7)]]);
      t.beginPath();
      t.moveTo(0, HZ + 8);
      t.lineTo(0, HZ - 6);
      t.quadraticCurveTo(W * 0.16, HZ - 12, W * 0.28, HZ - 3);
      t.quadraticCurveTo(W * 0.32, HZ, W * 0.35, HZ + 8);
      t.closePath();
      t.fill();
      sakura(t, fr, W * 0.05, HZ + 2, Math.min(110, HZ * 0.55), 0.4, ph);
      sakura(t, fr, W * 0.19, HZ - 2, Math.min(80, HZ * 0.42), -0.3, ph);
      sakura(t, fr, W * 0.94, HZ + 4, Math.min(90, HZ * 0.46), -0.4, ph);
      if (W >= 1000) sakura(t, fr, W * 0.12, HZ - 1, Math.min(94, HZ * 0.48), 0.3, ph);
      if (W >= 1000) sakura(t, fr, W * 0.26, HZ + 2, Math.min(66, HZ * 0.34), 0.35, ph);
      torii(t, W * 0.42, HZ + 6, 0.9, ph);
    }
    if (pq) {
      palm(t, rnd, W * 0.96, HZ + 10, Math.min(150, HZ * 0.72), -0.55, dark, w.noel ? 14 : 0, lights);
      palm(t, rnd, W * 0.85, HZ + 6, Math.min(110, HZ * 0.55), 0.4, dark, w.noel ? 10 : 0, lights);
      palm(t, rnd, W * 0.75, HZ + 4, Math.min(80, HZ * 0.42), -0.3, dark, 0, lights);
    }
    for (let px = near(0.12, 0.26); !warm && px < W * 0.97; px += 34) {
      if (w.noel && px > W * 0.85 && px < W * 0.96) continue;
      pine(t, rnd, px + rnd() * 14, HZ - 6 + rnd() * 6, 46 + rnd() * 38, w.noel && rnd() < 0.45 ? 3 : 0, false, snowy, dark, lights);
    }
    if (w.noel && !warm) {
      t.drawImage(glow('#ffd27a', 128), bigX - 110, HZ - 210, 220, 240);
      pine(t, rnd, bigX, HZ + 8, Math.min(190, HZ * 0.9), 34, true, snowy, dark, lights);
      t.save();
      t.translate(bigX, HZ + 8 - Math.min(190, HZ * 0.9) - 6);
      t.fillStyle = '#ffe08a';
      t.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 5 : 12;
        t.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      t.fill();
      t.restore();
      gift(t, bigX - 56, HZ - 12, 22, 18, '#e0475f', '#ffd27a');
      gift(t, bigX + 38, HZ - 8, 18, 14, '#4a7bff', '#f4f7ff');
      const sx = W * 0.915;
      t.fillStyle = lin(t, HZ - 60, HZ, [[0, '#ffffff'], [1, '#c9d8ef']]);
      t.beginPath();
      t.arc(sx, HZ - 14, 16, 0, TAU);
      t.arc(sx, HZ - 40, 11, 0, TAU);
      t.fill();
      ell(t, sx - 4, HZ - 43, 1.6, 1.6, '#141a33');
      ell(t, sx + 4, HZ - 43, 1.6, 1.6, '#141a33');
      t.fillStyle = '#ff8a3d';
      t.beginPath();
      t.moveTo(sx, HZ - 40);
      t.lineTo(sx + 9, HZ - 38);
      t.lineTo(sx, HZ - 37);
      t.fill();
      t.fillStyle = '#e0475f';
      rr(t, sx - 12, HZ - 31, 24, 5, 2);
      t.fill();
      t.fillRect(sx + 4, HZ - 28, 5, 12);
      t.fillStyle = '#1d2238';
      t.fillRect(sx - 9, HZ - 54, 18, 3);
      t.fillRect(sx - 6, HZ - 66, 12, 13);
    } else if (!warm) pine(t, rnd, bigX, HZ + 4, 120, 0, true, snowy, dark, null);
    if (hl) {
      // near towers rising straight out of the bay (mirrored in the water below)
      const hr = rng(777);
      karst(t, hr, W * 0.1, HZ + 10, 120, Math.min(190, HZ * 0.82), ph, 0, sk[3]);
      karst(t, hr, W * 0.27, HZ + 8, 70, Math.min(110, HZ * 0.5), ph, 0.15, sk[3]);
      karst(t, hr, W * 0.74, HZ + 8, 90, Math.min(140, HZ * 0.62), ph, 0.12, sk[3]);
      karst(t, hr, W * 0.92, HZ + 10, 110, Math.min(170, HZ * 0.74), ph, 0, sk[3]);
    }
    x.drawImage(tl, 0, 0, W, HZ + 12);
    if (veilC) {
      x.fillStyle = `rgba(${veilC},.38)`;
      x.fillRect(0, 0, W, HZ + 4);
    }
    // shore
    if (!warm) {
    x.beginPath();
    x.moveTo(0, HZ - 6);
    for (let px = 0; px < W + 8; px += 8) x.lineTo(px, HZ - 6 + Math.sin(px / 40) * 3 + Math.sin(px / 13));
    x.lineTo(W, HZ + 6);
    x.quadraticCurveTo(W / 2, HZ + 12, 0, HZ + 6);
    x.closePath();
    x.fillStyle = snowy ? lin(x, HZ - 8, HZ + 10, [[0, '#ffffff'], [1, '#b9cbe8']]) : lin(x, HZ - 8, HZ + 10, [[0, '#8bc77a'], [1, '#4f7a4a']]);
    x.fill();
    }
    // water
    const wt = (pk ? pk.water : hl ? JADE : sea ? SEA : mk ? MEKONG : pq ? PQ : ha ? HOIAN : am ? AMAZON : fj ? FUJI : xu ? XUAN : ni ? NILE : ns ? LOCH : ng ? NGAN : WATER)[ph];
    x.fillStyle = lin(x, HZ + 4, H, [[0, wt[0]], [0.18, wt[1]], [0.6, wt[2]], [1, wt[3]]]);
    x.fillRect(0, HZ + 4, W, H - HZ);
    if (over) {
      x.fillStyle = veilC ? `rgba(${veilC},${over * 1.3})` : w.wx === 'fog' ? `rgba(150,165,190,${over * 0.6})` : `rgba(40,48,70,${over * 0.6})`;
      x.fillRect(0, HZ + 4, W, H - HZ);
    }
    if (w.wx === 'aurora') {
      // the lights' green glow on the water
      x.fillStyle = lin(x, HZ + 4, HZ + 150, [[0, 'rgba(126,224,195,.32)'], [1, 'rgba(126,224,195,0)']]);
      x.fillRect(0, HZ + 4, W, 150);
    }
    // the trees mirrored, soft (blurred once here, never per frame); the bay's palms stand on the beach, not on the horizon
    if (!sea && !pq) {
    x.save();
    x.beginPath();
    x.rect(0, HZ + 5, W, HZ);
    x.clip();
    x.globalAlpha = 0.3;
    if (!lite && 'filter' in x) x.filter = 'blur(2.5px)';
    // flipped about the shoreline, squashed to 3/4
    x.translate(0, HZ * 1.5025 + 9);
    x.scale(1, -0.75);
    x.drawImage(tl, 0, -HZ * 0.33, W, HZ + 12);
    x.restore();
    x.filter = 'none';
    }
    if (sea) {
      // the beach sits over the water and the palms' mirror, with a line of surf
      x.beginPath();
      x.moveTo(0, HZ - 4);
      x.quadraticCurveTo(W * 0.2, HZ - 10, W * 0.36, HZ + 2);
      x.quadraticCurveTo(W * 0.2, HZ + 16, 0, HZ + 22);
      x.closePath();
      x.fillStyle = lin(x, HZ - 10, HZ + 22, [[0, SAND[ph][0]], [1, SAND[ph][1]]]);
      x.fill();
      x.strokeStyle = 'rgba(255,255,255,.55)';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(W * 0.36, HZ + 3);
      x.quadraticCurveTo(W * 0.2, HZ + 18, 0, HZ + 24);
      x.stroke();
      x.drawImage(tl, 0, 0, W * 0.4 * k, (HZ + 12) * k, 0, 0, W * 0.4, HZ + 12);
    }
    if (pq) {
      // white sand on the right, the palms stand on it
      x.beginPath();
      x.moveTo(W, HZ - 4);
      x.quadraticCurveTo(W * 0.8, HZ - 10, W * 0.64, HZ + 2);
      x.quadraticCurveTo(W * 0.8, HZ + 16, W, HZ + 22);
      x.closePath();
      x.fillStyle = lin(x, HZ - 10, HZ + 22, [[0, ph === 'day' ? '#fffaf0' : SAND[ph][0]], [1, ph === 'day' ? '#f0e4c8' : SAND[ph][1]]]);
      x.fill();
      x.strokeStyle = 'rgba(255,255,255,.6)';
      x.lineWidth = 2;
      x.beginPath();
      x.moveTo(W * 0.64, HZ + 3);
      x.quadraticCurveTo(W * 0.8, HZ + 18, W, HZ + 24);
      x.stroke();
      x.drawImage(tl, W * 0.6 * k, 0, W * 0.4 * k, (HZ + 12) * k, W * 0.6, 0, W * 0.4, HZ + 12);
    }
    if (ng) {
      // the river itself is made of stars: ribbons of light and a thousand sparks
      const gr = rng(9009);
      const cols = ['#c47cff', '#7ab0ff', '#ff9ad8', '#8af0ff'];
      for (let i = 0; i < 26; i++) {
        const yy = HZ + 12 + gr() * (DY - HZ);
        const wd = W * (0.16 + gr() * 0.3);
        x.globalAlpha = 0.13 + gr() * 0.12;
        x.drawImage(glow(cols[i % 4], 128), gr() * W * 1.1 - W * 0.05 - wd / 2, yy - 14, wd, 28 + gr() * 22);
      }
      x.globalAlpha = 1;
      for (let i = 0; i < more(260); i++) {
        const p = gr();
        const s = 0.4 + p * 0.9 * gr();
        ell(x, gr() * W, HZ + 8 + p * (DY - HZ), s * 1.4, s * 0.8, `rgba(255,245,255,${0.3 + gr() * 0.6})`);
      }
    }
    // the light's path on the water
    if (over < 0.3) {
      const [r, g, b] = hex(li.col);
      for (let i = 0; i < 46; i++) {
        const yy = HZ + 10 + i * i * 0.14;
        if (yy > DY) break;
        const wd = (26 + i * 1.6) * (0.6 + rnd() * 0.7);
        const a = Math.max(0, (ph === 'day' ? 0.35 : ph === 'night' && w.moon ? 0.75 : 0.55) - i * (w.moon ? 0.009 : 0.011));
        x.fillStyle = `rgba(${r},${g},${b},${a})`;
        x.beginPath();
        x.ellipse(li.x + (rnd() - 0.5) * (6 + i * 0.8), yy, wd / 2, 0.9 + i * 0.03, 0, 0, TAU);
        x.fill();
      }
    }
    if (snowy)
      [[0.78, 0.07, 44, 7], [0.85, 0.1, 24, 5], [0.24, 0.09, 34, 6], [0.92, 0.17, 30, 6], [0.06, 0.04, 60, 6]].forEach(([fx, fy, rx, ry]) => {
        const px = W * fx;
        const py = HZ + (DY - HZ) * fy + 8;
        ell(x, px, py + 2, rx, ry, 'rgba(10,20,50,.3)');
        ell(x, px, py, rx, ry, lin(x, py - ry, py + ry, [[0, '#f4fbff'], [1, '#9ad7f0']]));
      });
    if (hl) {
      junk(x, W * 0.44, HZ + 40, 0.75, ph);
      junk(x, W * 0.6, HZ + 92, 1.05, ph);
      fleet((bx, by, s) => junk(x, bx, by, s, ph));
    }
    if (mk) {
      const hr = rng(3131);
      for (let i = 0; i < more(7); i++) {
        const yy = HZ + 24 + hr() * (DY - HZ - 70);
        hyacinth(x, W * (0.05 + (i * 0.14) / S) + hr() * 30, yy, 0.6 + 0.6 * ((yy - HZ) / (DY - HZ)), ph === 'night');
      }
      ghe(x, W * 0.4, HZ + 44, 0.8, ph, ['#3a9a4a', '#ffd23a', '#e0477f', '#ff8a3a']);
      ghe(x, W * 0.68, HZ + 96, 1.1, ph, ['#ffd23a', '#e0477f', '#3a9a4a', '#ffb84d']);
      fleet((bx, by, s) => ghe(x, bx, by, s, ph, ['#e0477f', '#ffd23a', '#ff8a3a', '#3a9a4a']));
    }
    if (ha) {
      if (ph === 'night' || ph === 'dusk') {
        const lr = rng(2626);
        const cols = ['#ffb84d', '#ff6a3a', '#ffd23a', '#e0475f'];
        for (let i = 0; i < more(9); i++) {
          const yy = HZ + 16 + lr() * (DY - HZ - 60);
          hoaDang(x, W * (0.04 + (i * 0.11) / S) + lr() * 30, yy, 0.7 + 0.6 * ((yy - HZ) / (DY - HZ)), cols[i % 4]);
        }
      }
      hoiBoat(x, W * 0.46, HZ + 40, 0.8, ph);
      hoiBoat(x, W * 0.7, HZ + 96, 1.1, ph);
      fleet((bx, by, s) => hoiBoat(x, bx, by, s, ph));
    }
    if (am) {
      const lr = rng(5353);
      for (let i = 0; i < more(8); i++) {
        const yy = HZ + 20 + lr() * (DY - HZ - 70);
        lilyPad(x, W * (0.03 + (i * 0.125) / S) + lr() * 30, yy, 0.8 + 1.3 * ((yy - HZ) / (DY - HZ)), ph, lr() < 0.4);
      }
      canoe(x, W * 0.52, HZ + 46, 0.8, ph);
      fleet((bx, by, s) => canoe(x, bx, by, s, ph));
    }
    if (ns) {
      // three dark humps far out: a log, or not
      const hc = { night: '#101c26', dawn: '#4a4a5a', day: '#24443e', dusk: '#2a2438' }[ph];
      [[0, 9, 5], [19, 12, 7], [41, 9, 5]].forEach(([a, rx, ry]) => {
        x.fillStyle = hc;
        x.beginPath();
        x.ellipse(W * 0.52 + a, HZ + 30, rx, ry, 0, Math.PI, 0);
        x.fill();
        x.fillStyle = 'rgba(230,244,240,.4)';
        x.fillRect(W * 0.52 + a - rx - 3, HZ + 30, rx * 2 + 6, 1);
      });
      rowBoat(x, W * 0.38, HZ + 50, 0.8, ph);
      rowBoat(x, W * 0.68, HZ + 98, 1.1, ph);
      fleet((bx, by, s) => rowBoat(x, bx, by, s, ph));
    }
    if (ng) {
      moonBoat(x, W * 0.4, HZ + 48, 0.75);
      moonBoat(x, W * 0.66, HZ + 100, 1.05);
      fleet((bx, by, s) => moonBoat(x, bx, by, s));
    }
    if (ni) {
      const nr = rng(3939);
      for (let i = 0; i < more(6); i++) {
        const yy = HZ + 26 + nr() * (DY - HZ - 80);
        lilyPad(x, W * (0.05 + (i * 0.17) / S) + nr() * 30, yy, 0.5 + 0.7 * ((yy - HZ) / (DY - HZ)), ph, nr() < 0.6);
      }
      felucca(x, W * 0.4, HZ + 40, 0.72, ph);
      felucca(x, W * 0.62, HZ + 92, 1, ph);
      fleet((bx, by, s) => felucca(x, bx, by, s, ph));
    }
    if (xu) {
      const xr = rng(1919);
      const pc = ph === 'night' ? ['rgba(190,150,70,.6)', 'rgba(190,110,140,.6)'] : ['rgba(255,214,70,.85)', 'rgba(255,170,196,.85)'];
      for (let i = 0; i < more(44); i++) {
        const yy = HZ + 10 + Math.pow(xr(), 1.5) * (DY - HZ - 24);
        const sc = 0.6 + (yy - HZ) / (DY - HZ);
        ell(x, xr() * W, yy, 2 * sc, 0.9 * sc, pc[i % 2]);
      }
      flowerBoat(x, xr, W * 0.36, HZ + 42, 0.85, ph);
      flowerBoat(x, xr, W * 0.7, HZ + 94, 1.15, ph);
      fleet((bx, by, s) => flowerBoat(x, xr, bx, by, s, ph));
    }
    if (fj) {
      // fallen petals afloat
      const pr = rng(6464);
      const pc = ph === 'night' ? 'rgba(200,150,180,.6)' : 'rgba(255,196,216,.8)';
      for (let i = 0; i < more(40); i++) {
        const yy = HZ + 8 + Math.pow(pr(), 1.5) * (DY - HZ - 20);
        const sc = 0.6 + (yy - HZ) / (DY - HZ);
        ell(x, pr() * W, yy, 2 * sc, 0.9 * sc, pc);
      }
    }
    if (pq) {
      if (ph === 'night' || ph === 'dusk') {
        // squid boats far out: a row of bright lamps on the horizon and their light on the water
        const sr = rng(888);
        for (let i = 0; i < more(8); i++) {
          const bx = W * (0.3 + (i * 0.07) / S) + sr() * 14;
          x.globalAlpha = ph === 'night' ? 0.9 : 0.5;
          x.drawImage(glow('#eafff4', 64), bx - 22, HZ - 14, 44, 26);
          x.globalAlpha = 0.3;
          x.drawImage(glow('#eafff4', 32), bx - 5, HZ + 2, 10, 34);
          x.globalAlpha = 1;
          x.fillStyle = '#141a2a';
          x.fillRect(bx - 7, HZ + 2, 14, 3);
          ell(x, bx, HZ - 1, 2, 2, '#ffffff');
        }
      }
      fishBoat(x, W * 0.5, HZ + 50, 0.8, ph);
      fishBoat(x, W * 0.32, HZ + 104, 1.05, ph);
      fleet((bx, by, s) => fishBoat(x, bx, by, s, ph));
    }
    hook('front', x);
    // dock
    const { BK, EDGE } = G;
    x.fillStyle = 'rgba(0,0,0,.22)';
    x.fillRect(0, EDGE + 16, W, H - EDGE);
    for (let px = 24; px < W; px += 120) {
      x.fillStyle = lin(x, EDGE + 12, H, [[0, '#3b2416'], [1, '#1c1009']]);
      x.fillRect(px, EDGE + 12, 18, H - EDGE);
      ell(x, px + 9, H - 6, 22, 5, null, 'rgba(180,220,255,.25)', 1.2);
    }
    // boards running away from us, each a little lighter or darker, with grain and two nails at the near end
    const wood = rng(909);
    x.fillStyle = lin(x, BK, EDGE, [[0, '#a56a40'], [0.35, '#bd7e4e'], [1, '#94593a']]);
    x.fillRect(0, BK, W, EDGE - BK);
    for (let px = 0; px < W; px += 24) {
      const a = wood() - 0.5;
      x.fillStyle = a > 0 ? `rgba(255,214,160,${(a * 0.26).toFixed(3)})` : `rgba(50,20,10,${(-a * 0.3).toFixed(3)})`;
      x.fillRect(px, BK, 24, EDGE - BK);
      x.strokeStyle = 'rgba(70,34,18,.22)';
      x.lineWidth = 1;
      x.beginPath();
      [6 + wood() * 4, 14 + wood() * 5].forEach(d => {
        x.moveTo(px + d, BK + 3 + wood() * 10);
        x.quadraticCurveTo(px + d + 1.6, BK + 22, px + d - 0.6, EDGE - 4 - wood() * 9);
      });
      x.stroke();
      x.fillStyle = 'rgba(56,26,13,.6)';
      x.fillRect(px, BK, 1.6, EDGE - BK);
      x.fillStyle = 'rgba(255,226,180,.16)';
      x.fillRect(px + 1.6, BK, 1, EDGE - BK);
      ell(x, px + 6, EDGE - 5, 1, 0.8, 'rgba(40,20,12,.6)');
      ell(x, px + 19, EDGE - 5, 1, 0.8, 'rgba(40,20,12,.6)');
    }
    x.fillStyle = 'rgba(255,226,180,.35)';
    x.fillRect(0, EDGE - 1.4, W, 1.4);
    x.fillStyle = lin(x, EDGE, EDGE + 16, [[0, '#6b3f24'], [1, '#432515']]);
    x.fillRect(0, EDGE, W, 16);
    if (snowy) {
      x.beginPath();
      x.moveTo(0, BK + 3);
      for (let px = 0; px < W + 10; px += 10) x.lineTo(px, BK - 3 - Math.abs(Math.sin(px / 31)) * 4);
      x.lineTo(W, BK + 4);
      x.closePath();
      x.fillStyle = lin(x, BK - 8, BK + 4, [[0, '#ffffff'], [1, '#c7d6ee']]);
      x.fill();
    }
    if (sea) {
      // a life ring on a post and a coil of rope
      const bx = W - 30;
      x.fillStyle = '#6b3f24';
      x.fillRect(bx - 4, DY - 46, 8, 46);
      x.lineWidth = 7;
      x.strokeStyle = '#ffffff';
      x.beginPath();
      x.arc(bx, DY - 30, 13, 0, TAU);
      x.stroke();
      x.strokeStyle = '#e0475f';
      x.setLineDash([10.2, 10.2]);
      x.stroke();
      x.setLineDash([]);
      ell(x, 34, DY - 3, 14, 5, null, '#d9b46a', 3);
      ell(x, 34, DY - 6, 10, 3.5, null, '#c9a45a', 3);
    }
    if (hl) {
      // a round basket boat (thung chai) tied to the pier
      const bx = W - 46;
      const by = DY - 2;
      ell(x, bx, by + 6, 30, 8, 'rgba(0,0,0,.25)');
      x.fillStyle = lin(x, by - 14, by + 6, [[0, '#8a6a3a'], [1, '#4a3218']]);
      x.beginPath();
      x.ellipse(bx, by - 4, 28, 9, 0, 0, Math.PI);
      x.lineTo(bx - 28, by - 4);
      x.fill();
      ell(x, bx, by - 4, 28, 7, '#6a4a22', '#a8844a', 2);
      x.strokeStyle = 'rgba(40,24,10,.5)';
      x.lineWidth = 1;
      for (let i = -3; i <= 3; i++) {
        x.beginPath();
        x.moveTo(bx + i * 7, by - 3);
        x.lineTo(bx + i * 6, by + 4);
        x.stroke();
      }
    }
    if (mk) {
      // a woven basket of fruit at the end of the pier
      const bx = W - 44;
      const by = DY - 2;
      ell(x, bx, by + 4, 24, 6, 'rgba(0,0,0,.25)');
      x.fillStyle = lin(x, by - 16, by + 4, [[0, '#c8a060'], [1, '#7a5a2a']]);
      x.beginPath();
      x.ellipse(bx, by - 6, 22, 8, 0, 0, Math.PI);
      x.lineTo(bx - 22, by - 6);
      x.fill();
      [[-12, '#3a9a4a'], [-4, '#ffd23a'], [5, '#e0477f'], [13, '#ff8a3a'], [-8, '#ffd23a'], [8, '#3a9a4a']].forEach(([a, col], i) => ell(x, bx + a, by - 9 - (i > 3 ? 5 : 0), 5, 4.5, col));
    }
    if (w.tet || xu) {
      // Tet at the pier: a row of red lanterns under the planks, a potted apricot tree at one end (peach at the other)
      for (let px = 78; px < W - 40; px += 120) redLantern(x, px, EDGE + 18, 0.95, ph);
      const pr = rng(606);
      if (!sea) potTree(x, pr, 25, DY + 3, 92, ph, true);
      if (!sea && !hl && !mk) potTree(x, pr, W - 25, DY + 3, 84, ph, false);
    }
    if (ns && !w.tet) {
      // an oak whisky barrel at the end of the pier
      const dim = ph === 'night' ? 0.6 : 1;
      const bx = W - 28;
      x.fillStyle = lin(x, DY - 40, DY + 3, [[0, shade('#c08a4a', dim)], [1, shade('#6a4222', dim)]]);
      x.beginPath();
      x.moveTo(bx - 14, DY - 40);
      x.quadraticCurveTo(bx - 21, DY - 18, bx - 14, DY + 3);
      x.lineTo(bx + 14, DY + 3);
      x.quadraticCurveTo(bx + 21, DY - 18, bx + 14, DY - 40);
      x.fill();
      ell(x, bx, DY - 40, 14, 4, shade('#d8a868', dim), shade('#6a4222', dim), 1.5);
      x.strokeStyle = shade('#4a4a54', dim);
      x.lineWidth = 3;
      [[-32, 16], [-18, 17.5], [-4, 15.5]].forEach(([dy, r]) => {
        x.beginPath();
        x.moveTo(bx - r, DY + dy);
        x.quadraticCurveTo(bx, DY + dy + 5, bx + r, DY + dy);
        x.stroke();
      });
    }
    if (ng && !w.tet) {
      // a brass telescope pointed at the sky
      const bx = W - 34;
      x.lineCap = 'round';
      x.strokeStyle = '#6a4a2a';
      x.lineWidth = 3;
      [[-13, 3], [0, 3], [13, 3]].forEach(([a, b]) => {
        x.beginPath();
        x.moveTo(bx, DY - 26);
        x.lineTo(bx + a, DY + b);
        x.stroke();
      });
      x.save();
      x.translate(bx, DY - 30);
      x.rotate(-0.7);
      x.fillStyle = lin(x, -6, 6, [[0, '#ffe08a'], [1, '#a86a1a']]);
      x.fillRect(-20, -4, 22, 8);
      x.fillRect(0, -6, 22, 12);
      x.fillStyle = '#5a3a8a';
      x.fillRect(20, -7, 4, 14);
      x.restore();
      star4(x, bx + 24, DY - 54, 5, 'rgba(255,255,255,.9)');
    }
    if (ni) {
      // two clay water jars by the edge
      const dim = ph === 'night' ? 0.6 : 1;
      if (!w.tet) [[W - 24, 1], [W - 50, 0.78]].forEach(([jx, s]) => {
        x.fillStyle = lin(x, DY - 38 * s, DY + 3, [[0, shade('#e09a5a', dim)], [1, shade('#8a4a2a', dim)]]);
        x.beginPath();
        x.moveTo(jx - 5 * s, DY + 3);
        x.bezierCurveTo(jx - 19 * s, DY - 12 * s, jx - 15 * s, DY - 30 * s, jx - 5 * s, DY - 32 * s);
        x.lineTo(jx - 7 * s, DY - 40 * s);
        x.lineTo(jx + 7 * s, DY - 40 * s);
        x.lineTo(jx + 5 * s, DY - 32 * s);
        x.bezierCurveTo(jx + 15 * s, DY - 30 * s, jx + 19 * s, DY - 12 * s, jx + 5 * s, DY + 3);
        x.fill();
        x.strokeStyle = shade('#1f6a8a', dim);
        x.lineWidth = 2 * s;
        x.beginPath();
        for (let i = 0; i <= 8; i++) x.lineTo(jx + (-12 + i * 3) * s, DY - (18 + (i % 2) * 5) * s);
        x.stroke();
      });
    }
    if (w.noel && !warm) {
      const cane = cx => {
        x.lineCap = 'round';
        x.lineWidth = 7;
        x.strokeStyle = '#f4f7ff';
        x.beginPath();
        x.moveTo(cx, DY);
        x.lineTo(cx, DY - 52);
        x.arc(cx - 8, DY - 52, 8, 0, Math.PI, true);
        x.stroke();
        x.setLineDash([6, 6]);
        x.strokeStyle = '#e0475f';
        x.stroke();
        x.setLineDash([]);
      };
      cane(10);
      cane(W - 8);
    }
    return { c, lights, G };
  }

  // ---------------------------------------------------------------- things you buy: pets, dock props, floats
  // each is painted once per (id, k) into a small sprite; the frame loop only moves or squashes it
  const sprCache = new Map();
  function sprite(key, w, h, k, paint) {
    const kk = `${key}|${k}`;
    let s = sprCache.get(kk);
    if (s) return s;
    const c = mkCanvas(w * k, h * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    paint(g, w, h);
    s = { c, w, h };
    sprCache.set(kk, s);
    return s;
  }
  // sprites as wide as the lake: only the present size is kept
  function dropWide() {
    for (const key of sprCache.keys()) if (/^(aur|fog):/.test(key)) sprCache.delete(key);
  }
  // pets: 44 x 40 design px, sitting on the dock, feet at the bottom centre, looking out at the lake (right)
  function pet(id, k) {
    return sprite(`pet:${id}`, 44, 40, k, (g, W, H) => {
      const cx = 22;
      const fy = 37;
      ell(g, cx, fy + 1, 13, 3, 'rgba(0,0,0,.28)');
      switch (id) {
        case 'cat': {
          g.strokeStyle = '#6b7894';
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx - 8, fy - 4);
          g.quadraticCurveTo(cx - 20, fy - 6, cx - 16, fy - 20);
          g.stroke();
          ell(g, cx, fy - 9, 10, 10, lin(g, fy - 19, fy, [[0, '#a9b6cf'], [1, '#6b7894']]));
          ell(g, cx + 4, fy - 23, 8, 7.5, '#a9b6cf');
          g.fillStyle = '#a9b6cf';
          [[-2, -1], [7, 1]].forEach(([dx, s2]) => {
            g.beginPath();
            g.moveTo(cx + dx - 1, fy - 28);
            g.lineTo(cx + dx + 1 + s2, fy - 36);
            g.lineTo(cx + dx + 5, fy - 28);
            g.fill();
          });
          ell(g, cx + 8, fy - 24, 1.4, 1.8, '#141a33');
          ell(g, cx + 11, fy - 21, 1.6, 1.1, '#ff9ab0');
          break;
        }
        case 'puppy': {
          ell(g, cx - 2, fy - 9, 11, 10, lin(g, fy - 19, fy, [[0, '#e9b47a'], [1, '#b8834e']]));
          g.strokeStyle = '#b8834e';
          g.lineWidth = 3.5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx - 12, fy - 10);
          g.quadraticCurveTo(cx - 18, fy - 16, cx - 15, fy - 22);
          g.stroke();
          ell(g, cx + 5, fy - 22, 9, 8, '#e9b47a');
          ell(g, cx + 12, fy - 19, 5, 3.5, '#f4d3a8');
          ell(g, cx + 16, fy - 20, 1.8, 1.5, '#2b2238');
          ell(g, cx + 7, fy - 25, 1.4, 1.7, '#141a33');
          ell(g, cx - 1, fy - 22, 3.5, 7, '#8a5a2a');
          break;
        }
        case 'penguin': {
          ell(g, cx, fy - 14, 11, 15, '#1d2238');
          ell(g, cx + 3, fy - 12, 7, 11, '#f4f7ff');
          ell(g, cx + 2, fy - 28, 8, 7.5, '#1d2238');
          ell(g, cx + 6, fy - 28, 3.5, 3.5, '#f4f7ff');
          ell(g, cx + 7, fy - 28.5, 1.4, 1.4, '#141a33');
          g.fillStyle = '#ffb84d';
          g.beginPath();
          g.moveTo(cx + 9, fy - 27);
          g.lineTo(cx + 15, fy - 25.5);
          g.lineTo(cx + 9, fy - 24);
          g.fill();
          ell(g, cx - 3, fy, 4, 2, '#ffb84d');
          ell(g, cx + 5, fy, 4, 2, '#ffb84d');
          break;
        }
        case 'fox': {
          ell(g, cx - 11, fy - 8, 10, 6, '#ffffff');
          ell(g, cx - 18, fy - 10, 4, 3.5, '#dfe8ff');
          ell(g, cx, fy - 10, 9, 10, lin(g, fy - 20, fy, [[0, '#ffffff'], [1, '#d6e2f6']]));
          ell(g, cx + 5, fy - 23, 8, 7, '#ffffff');
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.moveTo(cx + 13, fy - 23);
          g.lineTo(cx + 19, fy - 20);
          g.lineTo(cx + 10, fy - 18);
          g.fill();
          [[0, -1], [7, 0]].forEach(([dx]) => {
            g.beginPath();
            g.moveTo(cx + dx - 2, fy - 27);
            g.lineTo(cx + dx + 1, fy - 37);
            g.lineTo(cx + dx + 5, fy - 27);
            g.fill();
          });
          ell(g, cx + 19, fy - 20, 1.5, 1.3, '#2b2238');
          ell(g, cx + 9, fy - 25, 1.3, 1.6, '#141a33');
          break;
        }
        case 'seal': {
          g.fillStyle = lin(g, fy - 22, fy, [[0, '#a9b6cf'], [1, '#6b7894']]);
          g.beginPath();
          g.moveTo(cx - 18, fy);
          g.quadraticCurveTo(cx - 16, fy - 12, cx + 2, fy - 14);
          g.quadraticCurveTo(cx + 6, fy - 26, cx + 12, fy - 24);
          g.quadraticCurveTo(cx + 20, fy - 20, cx + 14, fy - 10);
          g.quadraticCurveTo(cx + 12, fy, cx - 18, fy);
          g.fill();
          ell(g, cx - 20, fy - 2, 5, 2.5, '#6b7894');
          ell(g, cx + 12, fy - 20, 1.5, 1.8, '#141a33');
          ell(g, cx + 17, fy - 17, 1.8, 1.4, '#2b2238');
          ell(g, cx + 2, fy - 2, 4, 2, '#6b7894');
          break;
        }
        case 'duckling': {
          ell(g, cx - 1, fy - 7, 10, 7, lin(g, fy - 14, fy, [[0, '#fff08a'], [1, '#ffc93d']]));
          ell(g, cx + 6, fy - 17, 6.5, 6.5, '#fff08a');
          g.fillStyle = '#ff9a3d';
          g.beginPath();
          g.moveTo(cx + 11, fy - 18);
          g.lineTo(cx + 17, fy - 16);
          g.lineTo(cx + 11, fy - 14);
          g.fill();
          ell(g, cx + 8, fy - 19, 1.2, 1.4, '#141a33');
          ell(g, cx - 4, fy - 9, 5, 3, '#ffd84d');
          ell(g, cx + 5, fy - 23, 1.5, 2.5, '#ffd84d');
          break;
        }
        case 'frogp': {
          ell(g, cx, fy - 8, 11, 8, lin(g, fy - 16, fy, [[0, '#8be07a'], [1, '#3f9a5a']]));
          ell(g, cx + 2, fy - 4, 7, 4, '#d8f4b8');
          [-5, 5].forEach(dx => {
            ell(g, cx + dx, fy - 16, 4.2, 4.2, '#6ac86a');
            ell(g, cx + dx + 0.6, fy - 16.5, 2.6, 2.6, '#ffffff');
            ell(g, cx + dx + 1, fy - 16.5, 1.3, 1.6, '#141a33');
          });
          ell(g, cx - 10, fy - 1, 4.5, 2, '#3f9a5a');
          ell(g, cx + 10, fy - 1, 4.5, 2, '#3f9a5a');
          ell(g, cx - 6, fy - 10, 1.6, 1, '#ff9ab0');
          ell(g, cx + 8, fy - 10, 1.6, 1, '#ff9ab0');
          break;
        }
        case 'turtle': {
          ell(g, cx + 12, fy - 8, 5, 4.5, '#8fbf6a');
          ell(g, cx + 14, fy - 9, 1.1, 1.3, '#141a33');
          ell(g, cx - 8, fy - 1, 3.5, 2, '#8fbf6a');
          ell(g, cx + 6, fy - 1, 3.5, 2, '#8fbf6a');
          g.fillStyle = lin(g, fy - 20, fy - 2, [[0, '#7a9a4a'], [1, '#4a6a2a']]);
          g.beginPath();
          g.moveTo(cx - 13, fy - 3);
          g.quadraticCurveTo(cx - 12, fy - 20, cx, fy - 20);
          g.quadraticCurveTo(cx + 12, fy - 20, cx + 11, fy - 3);
          g.closePath();
          g.fill();
          g.strokeStyle = 'rgba(40,60,20,.55)';
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(cx - 5, fy - 18);
          g.lineTo(cx - 6, fy - 4);
          g.moveTo(cx + 5, fy - 18);
          g.lineTo(cx + 5, fy - 4);
          g.moveTo(cx - 12, fy - 11);
          g.lineTo(cx + 11, fy - 11);
          g.stroke();
          break;
        }
        case 'otter': {
          g.strokeStyle = '#7a5236';
          g.lineWidth = 5;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx - 8, fy - 3);
          g.quadraticCurveTo(cx - 20, fy - 2, cx - 19, fy - 10);
          g.stroke();
          ell(g, cx, fy - 11, 9, 12, lin(g, fy - 23, fy, [[0, '#a8744a'], [1, '#7a5236']]));
          ell(g, cx + 2, fy - 9, 5.5, 8, '#e8cfa8');
          ell(g, cx + 2, fy - 26, 8, 7, '#a8744a');
          ell(g, cx + 5, fy - 23, 4.5, 3.2, '#e8cfa8');
          ell(g, cx + 7, fy - 24.5, 1.6, 1.2, '#2b2238');
          ell(g, cx + 1, fy - 28, 1.3, 1.5, '#141a33');
          ell(g, cx + 7, fy - 28, 1.3, 1.5, '#141a33');
          ell(g, cx - 5, fy - 31, 2, 2, '#7a5236');
          ell(g, cx + 9, fy - 31, 2, 2, '#7a5236');
          ell(g, cx + 2, fy - 14, 3, 2.2, '#c8d4e8');
          break;
        }
        case 'buffalo': {
          ell(g, cx - 3, fy - 12, 13, 9, lin(g, fy - 21, fy - 3, [[0, '#5a5f70'], [1, '#3a3e4c']]));
          g.fillStyle = '#3a3e4c';
          [-11, -4, 4].forEach(dx => g.fillRect(cx + dx, fy - 6, 3.4, 6));
          ell(g, cx + 11, fy - 17, 7, 6.5, '#5a5f70');
          ell(g, cx + 15, fy - 14, 4, 3.2, '#8a8fa0');
          ell(g, cx + 16, fy - 14.5, 0.9, 0.9, '#2b2238');
          ell(g, cx + 12, fy - 19, 1.2, 1.4, '#141a33');
          g.strokeStyle = '#e8dcc0';
          g.lineWidth = 2.4;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx + 7, fy - 21);
          g.quadraticCurveTo(cx + 2, fy - 27, cx + 7, fy - 29);
          g.moveTo(cx + 13, fy - 22);
          g.quadraticCurveTo(cx + 16, fy - 28, cx + 12, fy - 30);
          g.stroke();
          g.strokeStyle = '#3a3e4c';
          g.lineWidth = 1.5;
          g.beginPath();
          g.moveTo(cx - 15, fy - 13);
          g.quadraticCurveTo(cx - 19, fy - 8, cx - 17, fy - 4);
          g.stroke();
          break;
        }
        case 'crab': {
          ell(g, cx, fy - 6, 11, 7, lin(g, fy - 13, fy, [[0, '#ff7a5a'], [1, '#c8402e']]));
          g.strokeStyle = '#c8402e';
          g.lineWidth = 1.8;
          g.lineCap = 'round';
          [-1, 1].forEach(d => {
            for (let i = 0; i < 3; i++) {
              g.beginPath();
              g.moveTo(cx + d * 8, fy - 4 + i * 2);
              g.lineTo(cx + d * (14 + i), fy + 1);
              g.stroke();
            }
            ell(g, cx + d * 15, fy - 13, 4.2, 3.6, '#ff7a5a');
            g.fillStyle = '#ffd0c0';
            g.beginPath();
            g.moveTo(cx + d * 15, fy - 13);
            g.lineTo(cx + d * 19, fy - 16);
            g.lineTo(cx + d * 18, fy - 11);
            g.fill();
            g.beginPath();
            g.moveTo(cx + d * 9, fy - 8);
            g.lineTo(cx + d * 13, fy - 11);
            g.stroke();
          });
          [-3, 3].forEach(dx => {
            g.fillStyle = '#c8402e';
            g.fillRect(cx + dx - 0.6, fy - 16, 1.2, 4);
            ell(g, cx + dx, fy - 16, 2, 2, '#ffffff');
            ell(g, cx + dx, fy - 16, 1, 1.1, '#141a33');
          });
          break;
        }
        case 'hamster': {
          ell(g, cx, fy - 9, 11, 9.5, lin(g, fy - 19, fy, [[0, '#ffc98a'], [1, '#e09a5a']]));
          ell(g, cx + 2, fy - 6, 6.5, 5.5, '#fff4e0');
          ell(g, cx - 6, fy - 18, 3, 3, '#e09a5a');
          ell(g, cx + 7, fy - 18, 3, 3, '#e09a5a');
          ell(g, cx - 6, fy - 18, 1.6, 1.6, '#ffb3c4');
          ell(g, cx + 7, fy - 18, 1.6, 1.6, '#ffb3c4');
          ell(g, cx - 3, fy - 12, 1.4, 1.6, '#141a33');
          ell(g, cx + 5, fy - 12, 1.4, 1.6, '#141a33');
          ell(g, cx + 1, fy - 9.5, 1.2, 0.9, '#ff9ab0');
          ell(g, cx + 1, fy - 3, 3, 2.2, '#8a5a2a');
          break;
        }
        case 'pig': {
          ell(g, cx - 2, fy - 9, 12, 9, lin(g, fy - 18, fy, [[0, '#ffc4d4'], [1, '#f09ab4']]));
          g.fillStyle = '#f09ab4';
          [-9, -3, 3].forEach(dx => g.fillRect(cx + dx, fy - 4, 3, 4));
          ell(g, cx + 10, fy - 14, 7, 6.5, '#ffc4d4');
          ell(g, cx + 15, fy - 13, 3.4, 2.8, '#ff9ab8');
          ell(g, cx + 14, fy - 13, 0.7, 0.9, '#a84a6a');
          ell(g, cx + 16.2, fy - 13, 0.7, 0.9, '#a84a6a');
          ell(g, cx + 10, fy - 16, 1.2, 1.4, '#141a33');
          g.fillStyle = '#f09ab4';
          g.beginPath();
          g.moveTo(cx + 5, fy - 18);
          g.lineTo(cx + 6, fy - 24);
          g.lineTo(cx + 10, fy - 19);
          g.fill();
          g.strokeStyle = '#f09ab4';
          g.lineWidth = 1.4;
          g.beginPath();
          g.arc(cx - 15, fy - 11, 2.5, 0, 5);
          g.stroke();
          break;
        }
        case 'parrot': {
          g.fillStyle = '#3a8aff';
          g.beginPath();
          g.moveTo(cx - 2, fy - 6);
          g.lineTo(cx - 8, fy + 2);
          g.lineTo(cx + 2, fy - 4);
          g.fill();
          ell(g, cx + 1, fy - 14, 7, 10, lin(g, fy - 24, fy - 4, [[0, '#ff4d4d'], [1, '#d82a2a']]));
          ell(g, cx - 2, fy - 12, 4, 7, '#ffd23a');
          ell(g, cx - 3, fy - 10, 3, 5, '#3a8aff');
          ell(g, cx + 3, fy - 25, 6, 5.5, '#ff4d4d');
          ell(g, cx + 5, fy - 26, 2.4, 2.4, '#ffffff');
          ell(g, cx + 5.5, fy - 26, 1.2, 1.2, '#141a33');
          g.fillStyle = '#2b2238';
          g.beginPath();
          g.moveTo(cx + 8, fy - 27);
          g.quadraticCurveTo(cx + 14, fy - 26, cx + 11, fy - 21);
          g.lineTo(cx + 8, fy - 23);
          g.fill();
          g.fillStyle = '#8a5a2a';
          g.fillRect(cx - 10, fy - 4, 22, 2.4);
          break;
        }
        case 'swan': {
          // a small swan with a gold crown, wings folded like a heart
          ell(g, cx - 4, fy - 1, 5, 1.8, '#4a4458');
          ell(g, cx + 3, fy - 1, 5, 1.8, '#4a4458');
          g.fillStyle = lin(g, fy - 22, fy, [[0, '#ffffff'], [1, '#d4dcf0']]);
          g.beginPath();
          g.moveTo(cx - 20, fy - 17);
          g.quadraticCurveTo(cx - 17, fy - 1, cx - 2, fy - 1.4);
          g.quadraticCurveTo(cx + 12, fy - 2, cx + 11, fy - 12);
          g.quadraticCurveTo(cx - 4, fy - 20, cx - 20, fy - 17);
          g.fill();
          g.strokeStyle = '#c4cee6';
          g.lineCap = 'round';
          g.lineWidth = 7;
          const neck = () => {
            g.beginPath();
            g.moveTo(cx + 6, fy - 9);
            g.bezierCurveTo(cx + 18, fy - 14, cx - 1, fy - 24, cx + 8, fy - 29);
            g.stroke();
          };
          neck();
          g.strokeStyle = '#ffffff';
          g.lineWidth = 5.6;
          neck();
          ell(g, cx + 9.5, fy - 28, 5, 4.6, '#ffffff');
          g.fillStyle = '#ff9a4a';
          g.beginPath();
          g.moveTo(cx + 13, fy - 29.6);
          g.quadraticCurveTo(cx + 19, fy - 28, cx + 20, fy - 24.6);
          g.quadraticCurveTo(cx + 16, fy - 24.4, cx + 13, fy - 25.6);
          g.fill();
          ell(g, cx + 13.2, fy - 28, 1.6, 2, '#2a2540');
          ell(g, cx + 10.6, fy - 28.6, 1.3, 1.6, '#2a2540');
          ell(g, cx + 11, fy - 29.2, 0.5, 0.5, '#ffffff');
          ell(g, cx + 8.4, fy - 26, 1.7, 1, 'rgba(255,120,150,.55)');
          // the wing, feather over feather
          [['#dfe6f6', 0], ['#eef2fc', 2.6], ['#ffffff', 5.2]].forEach(([col, d]) => {
            g.fillStyle = col;
            g.beginPath();
            g.moveTo(cx + 5, fy - 9 - d * 0.4);
            g.quadraticCurveTo(cx - 6, fy - 24 + d, cx - 19 + d * 1.5, fy - 23 + d);
            g.quadraticCurveTo(cx - 15 + d, fy - 8 + d * 0.3, cx + 5, fy - 6 - d * 0.3);
            g.fill();
          });
          g.fillStyle = '#ffd23a';
          g.beginPath();
          g.moveTo(cx + 5, fy - 32);
          g.lineTo(cx + 4, fy - 37);
          g.lineTo(cx + 7, fy - 34.6);
          g.lineTo(cx + 9.4, fy - 38.4);
          g.lineTo(cx + 11, fy - 34.6);
          g.lineTo(cx + 14, fy - 36.6);
          g.lineTo(cx + 13, fy - 31.6);
          g.fill();
          ell(g, cx + 9.2, fy - 33.4, 1.1, 1.1, '#ff5a94');
          break;
        }
        case 'unicorn': {
          // a white foal, its mane and tail in candy colours
          const candy = ['#ff9ad0', '#c49aff', '#8ad8ff', '#ffe08a'];
          g.lineCap = 'round';
          candy.forEach((col, i) => {
            g.strokeStyle = col;
            g.lineWidth = 3.4;
            g.beginPath();
            g.moveTo(cx - 10, fy - 15);
            g.quadraticCurveTo(cx - 20 - i * 0.6, fy - 18 + i * 3, cx - 16 - i * 0.8, fy - 6 + i * 1.4);
            g.stroke();
          });
          [[-8, '#dcd4ee'], [3, '#dcd4ee'], [-4, '#ffffff'], [7, '#ffffff']].forEach(([dx, col]) => {
            g.fillStyle = col;
            rr(g, cx + dx - 2.4, fy - 11, 4.8, 10, 2);
            g.fill();
            g.fillStyle = '#ffc45a';
            rr(g, cx + dx - 2.6, fy - 3.4, 5.2, 3.4, 1.2);
            g.fill();
          });
          ell(g, cx, fy - 13.6, 11.6, 7.2, lin(g, fy - 21, fy - 6, [[0, '#ffffff'], [1, '#e4dcf4']]));
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.moveTo(cx + 2, fy - 16);
          g.lineTo(cx + 4, fy - 27);
          g.lineTo(cx + 13, fy - 24);
          g.lineTo(cx + 11, fy - 12);
          g.fill();
          ell(g, cx + 9.4, fy - 26, 7.6, 6.8, '#ffffff');
          ell(g, cx + 14.6, fy - 23, 5, 4.2, '#ffe6ee');
          ell(g, cx + 17, fy - 23.6, 0.7, 0.9, '#c87a94');
          g.fillStyle = '#ffffff';
          g.beginPath();
          g.moveTo(cx + 3, fy - 30);
          g.lineTo(cx + 2.4, fy - 36);
          g.lineTo(cx + 7, fy - 32);
          g.fill();
          g.fillStyle = lin(g, fy - 40, fy - 31, [[0, '#fff6c0'], [1, '#f0b030']]);
          g.beginPath();
          g.moveTo(cx + 8.4, fy - 31.6);
          g.lineTo(cx + 14, fy - 40);
          g.lineTo(cx + 12.8, fy - 30.4);
          g.fill();
          candy.forEach((col, i) => ell(g, cx + 4.6 - i * 1.5, fy - 31 + i * 4.4, 3.4, 3.8, col));
          ell(g, cx + 7.6, fy - 31.4, 3, 2.3, '#ff9ad0');
          ell(g, cx + 11, fy - 26.4, 1.9, 2.5, '#3a2a5a');
          ell(g, cx + 11.7, fy - 27.4, 0.8, 0.9, '#ffffff');
          ell(g, cx + 8.4, fy - 22.6, 2, 1.2, 'rgba(255,120,160,.55)');
          star4(g, cx - 3, fy - 14, 3, '#ffd86a');
          break;
        }
        case 'babydragon': {
          g.fillStyle = '#5fd38a';
          g.beginPath();
          g.moveTo(cx - 6, fy - 6);
          g.quadraticCurveTo(cx - 18, fy - 2, cx - 17, fy - 12);
          g.lineTo(cx - 14, fy - 8);
          g.fill();
          g.fillStyle = 'rgba(126,232,255,.8)';
          g.beginPath();
          g.moveTo(cx - 3, fy - 16);
          g.quadraticCurveTo(cx - 14, fy - 30, cx - 4, fy - 30);
          g.quadraticCurveTo(cx - 6, fy - 22, cx + 1, fy - 18);
          g.fill();
          ell(g, cx, fy - 10, 9, 9, lin(g, fy - 19, fy, [[0, '#7ee0a0'], [1, '#3f9a5a']]));
          ell(g, cx + 2, fy - 7, 5, 6, '#f0f8c0');
          ell(g, cx + 6, fy - 22, 7.5, 6.5, '#7ee0a0');
          ell(g, cx + 12, fy - 20, 3.6, 2.8, '#7ee0a0');
          ell(g, cx + 7, fy - 23, 2.2, 2.4, '#ffffff');
          ell(g, cx + 7.6, fy - 23, 1.2, 1.6, '#141a33');
          ell(g, cx + 14, fy - 20.5, 0.6, 0.6, '#2f6a4a');
          g.fillStyle = '#ffd27a';
          [[2, -28], [6, -29.5]].forEach(([dx, dy]) => {
            g.beginPath();
            g.moveTo(cx + dx - 1.5, fy + dy + 2);
            g.lineTo(cx + dx, fy + dy - 3);
            g.lineTo(cx + dx + 1.5, fy + dy + 2);
            g.fill();
          });
          break;
        }
        case 'goldcat': {
          // a sitting lucky cat, one paw raised
          const gold = lin(g, fy - 30, fy, [[0, '#fff0a0'], [1, '#d8942a']]);
          ell(g, cx, fy - 9, 10, 10, gold);
          ell(g, cx, fy - 23, 9, 8, gold);
          g.fillStyle = '#e8a83a';
          [[-6, -1], [6, 1]].forEach(([dx, s2]) => {
            g.beginPath();
            g.moveTo(cx + dx - 3.5, fy - 27);
            g.lineTo(cx + dx + s2 * 1, fy - 34);
            g.lineTo(cx + dx + 3.5, fy - 27);
            g.fill();
          });
          ell(g, cx + 11, fy - 20, 3.4, 5, gold);
          ell(g, cx - 3.4, fy - 23, 1.3, 1.6, '#141a33');
          ell(g, cx + 3.4, fy - 23, 1.3, 1.6, '#141a33');
          ell(g, cx, fy - 20, 1.2, 0.8, '#e0475f');
          g.fillStyle = '#e0475f';
          g.fillRect(cx - 7, fy - 16.5, 14, 2.2);
          ell(g, cx, fy - 13.5, 2.4, 2.4, '#ffd23a');
          ell(g, cx, fy - 6, 4.5, 3.2, '#fff4d6');
          g.fillStyle = '#c8842a';
          g.font = 'bold 4px sans-serif';
          g.textAlign = 'center';
          g.fillText('$', cx, fy - 4.6);
          break;
        }
        case 'peacock': {
          // the fanned train of eye feathers behind a slim blue bird
          for (let i = 0; i < 9; i++) {
            const a = Math.PI * (1.08 + (i / 8) * 0.84);
            const ex = cx - 2 + Math.cos(a) * 17;
            const ey = fy - 12 + Math.sin(a) * 17;
            g.strokeStyle = '#2f8a5a';
            g.lineWidth = 2.2;
            g.beginPath();
            g.moveTo(cx - 2, fy - 10);
            g.lineTo(ex, ey);
            g.stroke();
            ell(g, ex, ey, 4, 4.6, '#3fae6a');
            ell(g, ex, ey, 2.6, 3, '#ffd23a');
            ell(g, ex, ey, 1.4, 1.7, '#1f4aa8');
          }
          ell(g, cx + 2, fy - 9, 6, 8, lin(g, fy - 17, fy, [[0, '#2f7ae0'], [1, '#1a3a90']]));
          g.strokeStyle = '#2f7ae0';
          g.lineWidth = 3.4;
          g.beginPath();
          g.moveTo(cx + 3, fy - 14);
          g.quadraticCurveTo(cx + 7, fy - 20, cx + 5, fy - 25);
          g.stroke();
          ell(g, cx + 5, fy - 26, 3.4, 3.2, '#2f7ae0');
          ell(g, cx + 6, fy - 26.4, 1, 1, '#ffffff');
          g.fillStyle = '#ffb84d';
          g.beginPath();
          g.moveTo(cx + 8, fy - 26.4);
          g.lineTo(cx + 11, fy - 25.6);
          g.lineTo(cx + 8, fy - 25);
          g.fill();
          g.strokeStyle = '#2f7ae0';
          g.lineWidth = 0.8;
          [-2, 0, 2].forEach(d => {
            g.beginPath();
            g.moveTo(cx + 5, fy - 29);
            g.lineTo(cx + 5 + d, fy - 33);
            g.stroke();
            ell(g, cx + 5 + d, fy - 33.4, 1, 1, '#5aaeff');
          });
          break;
        }
        case 'whitetiger': {
          g.strokeStyle = '#e8ecf4';
          g.lineWidth = 3.4;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx - 9, fy - 5);
          g.quadraticCurveTo(cx - 21, fy - 6, cx - 18, fy - 17);
          g.stroke();
          const fur = lin(g, fy - 30, fy, [[0, '#ffffff'], [1, '#c8d0e0']]);
          ell(g, cx - 1, fy - 9, 11, 9, fur);
          ell(g, cx + 5, fy - 22, 9, 8, fur);
          ell(g, cx - 1, fy - 29, 2.6, 2.6, '#ffffff');
          ell(g, cx + 10, fy - 29, 2.6, 2.6, '#ffffff');
          ell(g, cx - 1, fy - 29, 1.2, 1.2, '#ff9ab8');
          ell(g, cx + 10, fy - 29, 1.2, 1.2, '#ff9ab8');
          // stripes
          g.strokeStyle = '#2a2f4a';
          g.lineWidth = 1.4;
          g.beginPath();
          [[-8, -15], [-3, -17], [2, -16]].forEach(([dx, dy]) => {
            g.moveTo(cx + dx, fy + dy);
            g.quadraticCurveTo(cx + dx + 2, fy + dy + 4, cx + dx, fy + dy + 8);
          });
          g.moveTo(cx + 2, fy - 28);
          g.lineTo(cx + 4, fy - 25);
          g.moveTo(cx + 8, fy - 28);
          g.lineTo(cx + 6, fy - 25);
          g.moveTo(cx - 17, fy - 12);
          g.lineTo(cx - 14, fy - 11);
          g.stroke();
          ell(g, cx + 2, fy - 22, 1.4, 1.8, '#3f8ad8');
          ell(g, cx + 8.4, fy - 22, 1.4, 1.8, '#3f8ad8');
          ell(g, cx + 5.2, fy - 18.6, 1.4, 1, '#ff9ab8');
          break;
        }
        case 'phoenix': {
          // a firebird: flame wings and a long burning tail
          g.drawImage(glow('#ff9a3d', 64), cx - 22, fy - 40, 44, 42);
          g.fillStyle = lin(g, fy - 34, fy, [[0, '#ffe08a'], [0.5, '#ff7a2a'], [1, '#c8202a']]);
          [-1, 1].forEach(d => {
            g.beginPath();
            g.moveTo(cx, fy - 16);
            g.quadraticCurveTo(cx + d * 10, fy - 34, cx + d * 20, fy - 32);
            g.quadraticCurveTo(cx + d * 15, fy - 26, cx + d * 18, fy - 22);
            g.quadraticCurveTo(cx + d * 11, fy - 20, cx + d * 13, fy - 15);
            g.quadraticCurveTo(cx + d * 6, fy - 15, cx, fy - 12);
            g.fill();
          });
          g.beginPath();
          g.moveTo(cx - 2, fy - 10);
          g.quadraticCurveTo(cx - 10, fy - 2, cx - 16, fy);
          g.quadraticCurveTo(cx - 6, fy - 4, cx, fy - 2);
          g.quadraticCurveTo(cx + 4, fy, cx + 10, fy);
          g.quadraticCurveTo(cx + 4, fy - 4, cx + 2, fy - 10);
          g.fill();
          ell(g, cx, fy - 15, 4.6, 6, lin(g, fy - 21, fy - 9, [[0, '#ffe08a'], [1, '#ff5a2a']]));
          ell(g, cx, fy - 23, 3.6, 3.4, '#ffd23a');
          ell(g, cx + 1.2, fy - 23.6, 1, 1.1, '#141a33');
          g.fillStyle = '#ff9a3d';
          g.beginPath();
          g.moveTo(cx + 3, fy - 23.4);
          g.lineTo(cx + 6, fy - 22.4);
          g.lineTo(cx + 3, fy - 21.6);
          g.fill();
          g.fillStyle = '#ffe08a';
          [-2, 0, 2].forEach(d => {
            g.beginPath();
            g.moveTo(cx + d - 1, fy - 26);
            g.lineTo(cx + d * 1.6, fy - 32);
            g.lineTo(cx + d + 1, fy - 26);
            g.fill();
          });
          break;
        }
        case 'pigeon': {
          // a grey dove carrying a letter
          ell(g, cx - 1, fy - 10, 10, 8, lin(g, fy - 18, fy, [[0, '#dfe6f0'], [1, '#94a0b8']]));
          g.fillStyle = '#a8b4c8';
          g.beginPath();
          g.moveTo(cx - 9, fy - 12);
          g.quadraticCurveTo(cx - 20, fy - 14, cx - 15, fy - 6);
          g.lineTo(cx - 8, fy - 7);
          g.fill();
          g.fillStyle = '#7a86a0';
          g.beginPath();
          g.moveTo(cx - 4, fy - 14);
          g.quadraticCurveTo(cx - 2, fy - 4, cx + 6, fy - 8);
          g.quadraticCurveTo(cx + 2, fy - 13, cx - 4, fy - 14);
          g.fill();
          ell(g, cx + 6, fy - 19, 5, 5, '#c8d0e0');
          ell(g, cx + 5, fy - 15, 3.4, 2.4, '#7ac8b0');
          ell(g, cx + 7.4, fy - 20, 1.2, 1.3, '#141a33');
          g.fillStyle = '#e8a03a';
          g.beginPath();
          g.moveTo(cx + 10.6, fy - 20);
          g.lineTo(cx + 14, fy - 18.8);
          g.lineTo(cx + 10.6, fy - 18);
          g.fill();
          g.fillStyle = '#f4f0e0';
          g.fillRect(cx + 9, fy - 17, 8, 5.4);
          g.strokeStyle = '#c8b890';
          g.lineWidth = 0.6;
          g.beginPath();
          g.moveTo(cx + 9, fy - 17);
          g.lineTo(cx + 13, fy - 14.4);
          g.lineTo(cx + 17, fy - 17);
          g.stroke();
          g.fillStyle = '#e8a03a';
          g.fillRect(cx - 3, fy - 3, 1.2, 3);
          g.fillRect(cx + 1, fy - 3, 1.2, 3);
          break;
        }
        case 'axolotl': {
          // a smiling pink axolotl, frilly gills up, tail curled behind
          g.fillStyle = '#ffb3cc';
          g.beginPath();
          g.moveTo(cx - 6, fy - 11);
          g.quadraticCurveTo(cx - 16, fy - 19, cx - 17, fy - 7);
          g.quadraticCurveTo(cx - 15, fy + 1, cx - 4, fy - 1);
          g.fill();
          ell(g, cx - 2, fy - 6, 10, 6.5, lin(g, fy - 13, fy, [[0, '#ffc9dc'], [1, '#ff9dbd']]));
          ell(g, cx - 7, fy - 1, 3, 1.8, '#ff9dbd');
          ell(g, cx + 2, fy - 1, 3, 1.8, '#ff9dbd');
          g.strokeStyle = '#ff5f8f';
          g.lineWidth = 2.4;
          g.lineCap = 'round';
          [-1, 1].forEach(d => {
            [[11, -26], [13.5, -20], [12.5, -14]].forEach(([dx, dy]) => {
              g.beginPath();
              g.moveTo(cx + 5 + d * 7, fy - 17);
              g.quadraticCurveTo(cx + 5 + d * 10, fy + dy + 3, cx + 5 + d * dx, fy + dy);
              g.stroke();
              ell(g, cx + 5 + d * dx, fy + dy, 1.9, 1.9, '#ff86ab');
            });
          });
          ell(g, cx + 5, fy - 17, 10.5, 8, lin(g, fy - 25, fy - 9, [[0, '#ffdbe8'], [1, '#ffb3cc']]));
          [-1, 1].forEach(d => {
            ell(g, cx + 5 + d * 5.6, fy - 17.5, 1.5, 1.8, '#2b2238');
            ell(g, cx + 5 + d * 5.6 - 0.4, fy - 18.2, 0.6, 0.6, '#ffffff');
            ell(g, cx + 5 + d * 7, fy - 14, 1.9, 1.1, '#ff8fb2');
          });
          g.strokeStyle = '#a8486a';
          g.lineWidth = 1.1;
          g.beginPath();
          g.arc(cx + 5, fy - 16.5, 3, 0.35, Math.PI - 0.35);
          g.stroke();
          break;
        }
        case 'lioncub': {
          // a small dancing lion: shaggy red coat, big blinking eyes, a gold pompom
          ell(g, cx - 16, fy - 15, 3.6, 3.6, '#ffd23a');
          g.strokeStyle = '#e0344a';
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx - 10, fy - 8);
          g.quadraticCurveTo(cx - 16, fy - 8, cx - 16, fy - 13);
          g.stroke();
          ell(g, cx - 3, fy - 8, 11, 7, lin(g, fy - 15, fy, [[0, '#ff5a4a'], [1, '#c81e36']]));
          for (let i = 0; i < 5; i++) ell(g, cx - 12 + i * 4.4, fy - 4, 2.7, 2.4, i % 2 ? '#fff4d6' : '#ffd23a');
          ell(g, cx - 9, fy - 0.8, 3.4, 2, '#ffd23a');
          ell(g, cx + 4, fy - 0.8, 3.4, 2, '#ffd23a');
          [-1, 1].forEach(d => {
            ell(g, cx + 6 + d * 9, fy - 26, 3.4, 3.8, '#c81e36');
            ell(g, cx + 6 + d * 9, fy - 25.6, 1.7, 2.1, '#ffd23a');
          });
          for (let i = 0; i < 12; i++) ell(g, cx + 6 + Math.cos(i * 0.5236) * 10, fy - 18 + Math.sin(i * 0.5236) * 8.6, 3, 3, i % 2 ? '#fff4d6' : '#ffd23a');
          ell(g, cx + 6, fy - 19, 9.6, 8.4, '#f0384a');
          [-1, 1].forEach(d => {
            ell(g, cx + 6 + d * 4.4, fy - 21, 3.4, 3.4, '#ffffff');
            ell(g, cx + 6.4 + d * 4.4, fy - 20.6, 1.8, 2.1, '#141a33');
            ell(g, cx + 5.8 + d * 4.4, fy - 21.6, 0.7, 0.7, '#ffffff');
          });
          ell(g, cx + 6, fy - 15, 5, 2.6, '#ffffff');
          ell(g, cx + 6, fy - 17, 1.9, 1.4, '#ffd23a');
          g.fillStyle = '#ff8fa0';
          rr(g, cx + 4.4, fy - 14.4, 3.2, 3.4, 1.5);
          g.fill();
          ell(g, cx + 6, fy - 28.6, 2.8, 2.8, '#ffd23a');
          ell(g, cx + 5.2, fy - 29.4, 0.9, 0.9, '#fff6c8');
          break;
        }
        default:
      }
    });
  }
  // dock props: 40 x 56 design px, standing on the dock (bottom centre)
  function prop(id, k) {
    return sprite(`prop:${id}`, 40, 56, k, (g, W, H) => {
      const cx = 20;
      const fy = 53;
      ell(g, cx, fy + 1, 14, 3, 'rgba(0,0,0,.28)');
      switch (id) {
        case 'bucket':
          g.fillStyle = lin(g, fy - 18, fy, [[0, '#c9d6ea'], [1, '#7d8aa8']]);
          g.beginPath();
          g.moveTo(cx - 11, fy - 18);
          g.lineTo(cx + 11, fy - 18);
          g.lineTo(cx + 8, fy);
          g.lineTo(cx - 8, fy);
          g.fill();
          ell(g, cx, fy - 18, 11, 3, '#3a4a6a');
          g.fillStyle = '#5fae6e';
          g.beginPath();
          g.moveTo(cx + 2, fy - 19);
          g.quadraticCurveTo(cx + 6, fy - 28, cx + 1, fy - 32);
          g.lineTo(cx + 9, fy - 31);
          g.quadraticCurveTo(cx + 8, fy - 25, cx + 5, fy - 19);
          g.fill();
          ell(g, cx, fy - 22, 12, 9, null, '#7d8aa8', 1.4);
          break;
        case 'lantern':
          g.fillStyle = '#3a2418';
          g.fillRect(cx - 1.5, fy - 22, 3, 22);
          g.fillStyle = '#1d2238';
          rr(g, cx - 8, fy - 44, 16, 4, 2);
          g.fill();
          rr(g, cx - 7, fy - 25, 14, 3, 1.5);
          g.fill();
          g.fillStyle = lin(g, fy - 40, fy - 25, [[0, '#fff3c4'], [1, '#ffb84d']]);
          rr(g, cx - 6, fy - 40, 12, 15, 3);
          g.fill();
          ell(g, cx, fy - 46, 3, 2.5, null, '#1d2238', 1.6);
          break;
        case 'stool':
          g.strokeStyle = '#5c3a22';
          g.lineWidth = 3;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx - 10, fy);
          g.lineTo(cx + 8, fy - 18);
          g.moveTo(cx + 10, fy);
          g.lineTo(cx - 8, fy - 18);
          g.stroke();
          g.fillStyle = '#2f7a5f';
          rr(g, cx - 13, fy - 22, 26, 6, 3);
          g.fill();
          ell(g, cx + 4, fy - 26, 6, 3, '#e0475f');
          break;
        case 'minitree': {
          g.fillStyle = '#3a2418';
          g.fillRect(cx - 2, fy - 6, 4, 6);
          for (let L2 = 0; L2 < 3; L2++) {
            const top = fy - 44 + L2 * 11;
            const half = 7 + L2 * 4;
            g.fillStyle = lin(g, top, top + 16, [[0, '#3b8a62'], [1, '#215a43']]);
            g.beginPath();
            g.moveTo(cx, top);
            g.lineTo(cx - half, top + 16);
            g.lineTo(cx + half, top + 16);
            g.fill();
          }
          star4(g, cx, fy - 46, 4.5, '#ffe08a');
          [['#ff5a6e', -5, -30], ['#7ee8ff', 5, -24], ['#ffd27a', -7, -15], ['#9ff07a', 8, -12], ['#ff9a5a', 0, -20]].forEach(([col, dx, dy]) => ell(g, cx + dx, fy + dy, 1.8, 1.8, col));
          gift(g, cx + 8, fy - 9, 10, 9, '#e0475f', '#ffd27a');
          break;
        }
        case 'snowmanp':
          g.fillStyle = lin(g, fy - 40, fy, [[0, '#ffffff'], [1, '#c9d8ef']]);
          g.beginPath();
          g.arc(cx, fy - 10, 11, 0, TAU);
          g.arc(cx, fy - 28, 8, 0, TAU);
          g.fill();
          ell(g, cx - 3, fy - 30, 1.3, 1.3, '#141a33');
          ell(g, cx + 3, fy - 30, 1.3, 1.3, '#141a33');
          g.fillStyle = '#ff8a3d';
          g.beginPath();
          g.moveTo(cx, fy - 28);
          g.lineTo(cx + 7, fy - 27);
          g.lineTo(cx, fy - 26);
          g.fill();
          g.fillStyle = '#5aaeff';
          rr(g, cx - 9, fy - 22, 18, 4, 2);
          g.fill();
          g.fillStyle = '#e0475f';
          g.beginPath();
          g.arc(cx, fy - 33, 7, Math.PI, 0);
          g.fill();
          ell(g, cx, fy - 41, 2.5, 2.5, '#fff');
          break;
        case 'campfire':
          g.fillStyle = '#6b7894';
          for (let i = 0; i < 7; i++) ell(g, cx - 13 + i * 4.3, fy - 2 - (i % 2), 3.2, 2.6, i % 2 ? '#8796b8' : '#6b7894');
          g.strokeStyle = '#6e3f29';
          g.lineWidth = 4;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx - 11, fy - 3);
          g.lineTo(cx + 9, fy - 10);
          g.moveTo(cx + 11, fy - 3);
          g.lineTo(cx - 9, fy - 10);
          g.stroke();
          break;
        case 'teaset':
          g.fillStyle = '#8a5a3a';
          rr(g, cx - 15, fy - 6, 30, 4, 2);
          g.fill();
          g.fillRect(cx - 12, fy - 3, 3, 3);
          g.fillRect(cx + 9, fy - 3, 3, 3);
          ell(g, cx - 3, fy - 13, 8, 7, lin(g, fy - 20, fy - 6, [[0, '#eef4ff'], [1, '#a8b8d8']]));
          ell(g, cx - 3, fy - 20, 3, 1.5, '#5aaeff');
          g.strokeStyle = '#a8b8d8';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(cx + 5, fy - 14);
          g.lineTo(cx + 10, fy - 18);
          g.moveTo(cx - 11, fy - 15);
          g.quadraticCurveTo(cx - 15, fy - 12, cx - 10, fy - 9);
          g.stroke();
          ell(g, cx + 10, fy - 9, 3, 2.4, '#eef4ff');
          ell(g, cx - 3, fy - 13, 4, 1.4, '#5aaeff');
          break;
        case 'radio':
          g.fillStyle = lin(g, fy - 20, fy, [[0, '#c0485e'], [1, '#8a2a3e']]);
          rr(g, cx - 14, fy - 18, 28, 18, 4);
          g.fill();
          ell(g, cx - 5, fy - 9, 6, 6, '#3a2a30');
          for (let i = -3; i <= 3; i += 2) ell(g, cx - 5 + i, fy - 9, 0.7, 0.7, '#8a6a70');
          g.fillStyle = '#ffe9b8';
          rr(g, cx + 3, fy - 15, 9, 5, 1.5);
          g.fill();
          ell(g, cx + 7, fy - 5, 2, 2, '#ffd27a');
          g.strokeStyle = '#c9d0e0';
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(cx + 9, fy - 18);
          g.lineTo(cx + 15, fy - 34);
          g.stroke();
          break;
        case 'hoilantern':
          g.strokeStyle = '#5c3a22';
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(cx - 12, fy);
          g.lineTo(cx - 12, fy - 50);
          g.lineTo(cx + 14, fy - 46);
          g.stroke();
          [[cx - 2, fy - 40, '#e0475f'], [cx + 9, fy - 35, '#ffb84d'], [cx - 6, fy - 24, '#c47cff']].forEach(([lx, ly, col]) => {
            g.strokeStyle = '#3a2418';
            g.lineWidth = 0.8;
            g.beginPath();
            g.moveTo(lx, fy - 48 + (lx - cx) * 0.15);
            g.lineTo(lx, ly - 6);
            g.stroke();
            ell(g, lx, ly, 5.5, 6.5, rad(g, lx - 1, ly - 2, 7, [[0, '#fff3c4'], [0.4, col], [1, shade(col, 0.6)]]));
            g.fillStyle = '#3a2418';
            g.fillRect(lx - 3, ly - 7.5, 6, 1.8);
            g.fillRect(lx - 3, ly + 5.8, 6, 1.8);
            g.fillStyle = col;
            g.fillRect(lx - 0.6, ly + 7.5, 1.2, 4);
          });
          break;
        case 'umbrella':
          g.strokeStyle = '#e8dcc0';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(cx + 2, fy);
          g.lineTo(cx - 2, fy - 44);
          g.stroke();
          ['#e0475f', '#ffffff', '#5aaeff', '#ffffff', '#e0475f', '#ffffff'].forEach((col, i) => {
            g.fillStyle = col;
            g.beginPath();
            g.moveTo(cx - 2, fy - 48);
            g.lineTo(cx - 20 + i * 6.7, fy - 34 + Math.abs(i - 2.5) * 0.6);
            g.lineTo(cx - 13.3 + i * 6.7, fy - 34 + Math.abs(i - 1.5) * 0.6);
            g.closePath();
            g.fill();
          });
          g.fillStyle = '#5aaeff';
          rr(g, cx - 16, fy - 6, 22, 5, 2);
          g.fill();
          break;
        case 'guitar':
          g.save();
          g.translate(cx, fy - 2);
          g.rotate(-0.25);
          g.fillStyle = '#5c3a22';
          g.fillRect(-1.8, -44, 3.6, 28);
          g.fillStyle = '#3a2418';
          rr(g, -3, -50, 6, 7, 1.5);
          g.fill();
          ell(g, 0, -12, 8, 7, '#d88a3d');
          ell(g, 0, -4, 10, 8, '#d88a3d');
          ell(g, 0, -9, 3, 3, '#3a2418');
          g.fillStyle = '#5c3a22';
          g.fillRect(-4, -2, 8, 2);
          g.restore();
          break;
        case 'mai': {
          g.fillStyle = '#8a3a2a';
          g.beginPath();
          g.moveTo(cx - 9, fy - 10);
          g.lineTo(cx + 9, fy - 10);
          g.lineTo(cx + 6, fy);
          g.lineTo(cx - 6, fy);
          g.fill();
          g.strokeStyle = '#4a3020';
          g.lineCap = 'round';
          g.lineWidth = 2.4;
          g.beginPath();
          g.moveTo(cx, fy - 10);
          g.quadraticCurveTo(cx - 2, fy - 26, cx - 10, fy - 40);
          g.moveTo(cx - 1, fy - 22);
          g.quadraticCurveTo(cx + 8, fy - 30, cx + 12, fy - 44);
          g.moveTo(cx - 5, fy - 32);
          g.lineTo(cx - 15, fy - 34);
          g.stroke();
          const r = rng(88);
          for (let i = 0; i < 22; i++) {
            const bx = cx - 16 + r() * 30;
            const by = fy - 48 + r() * 26;
            for (let j = 0; j < 5; j++) ell(g, bx + Math.cos(j * 1.26) * 1.7, by + Math.sin(j * 1.26) * 1.7, 1.4, 1.4, '#ffd84d');
            ell(g, bx, by, 0.8, 0.8, '#ff9a3d');
          }
          g.fillStyle = '#e0475f';
          rr(g, cx + 5, fy - 28, 4, 7, 1);
          g.fill();
          break;
        }
        case 'coffee':
          g.fillStyle = '#8a5a3a';
          rr(g, cx - 12, fy - 4, 24, 4, 2);
          g.fill();
          g.fillStyle = lin(g, fy - 16, fy - 4, [[0, '#f4f7ff'], [1, '#c9d0e0']]);
          g.beginPath();
          g.moveTo(cx - 7, fy - 16);
          g.lineTo(cx + 7, fy - 16);
          g.lineTo(cx + 5, fy - 4);
          g.lineTo(cx - 5, fy - 4);
          g.fill();
          ell(g, cx, fy - 16, 7, 1.8, '#5a3a22');
          ell(g, cx, fy - 13, 4, 1.4, '#ffe9b8');
          g.fillStyle = '#c9d0e0';
          g.fillRect(cx - 6, fy - 22, 12, 6);
          ell(g, cx, fy - 22, 7, 1.8, '#dfe6f7');
          g.fillStyle = '#9aa8c0';
          g.fillRect(cx - 1, fy - 26, 2, 4);
          break;
        case 'cactus':
          g.fillStyle = '#c0603a';
          g.beginPath();
          g.moveTo(cx - 9, fy - 12);
          g.lineTo(cx + 9, fy - 12);
          g.lineTo(cx + 7, fy);
          g.lineTo(cx - 7, fy);
          g.fill();
          g.fillStyle = '#3f9a5a';
          rr(g, cx - 4, fy - 36, 8, 26, 4);
          g.fill();
          rr(g, cx - 12, fy - 28, 6, 12, 3);
          g.fill();
          g.fillRect(cx - 9, fy - 20, 6, 4);
          rr(g, cx + 6, fy - 32, 6, 12, 3);
          g.fill();
          g.fillRect(cx + 3, fy - 24, 5, 4);
          ell(g, cx, fy - 37, 3, 2.4, '#ff9ab8');
          g.fillStyle = 'rgba(255,255,255,.6)';
          for (let i = 0; i < 6; i++) g.fillRect(cx - 2 + (i % 2) * 4, fy - 32 + i * 4, 1, 1);
          break;
        case 'cooler':
          g.fillStyle = lin(g, fy - 18, fy, [[0, '#5aaeff'], [1, '#2a6ac8']]);
          rr(g, cx - 14, fy - 16, 28, 16, 3);
          g.fill();
          g.fillStyle = '#f4f7ff';
          rr(g, cx - 15, fy - 20, 30, 6, 2);
          g.fill();
          g.fillStyle = '#c9d0e0';
          g.fillRect(cx - 5, fy - 23, 10, 3);
          g.fillStyle = '#f4f7ff';
          g.fillRect(cx - 10, fy - 9, 20, 2);
          break;
        case 'banhchung':
          g.fillStyle = lin(g, fy - 16, fy, [[0, '#5fae4a'], [1, '#2f7a3a']]);
          g.fillRect(cx - 11, fy - 16, 22, 16);
          g.strokeStyle = '#e8d8a0';
          g.lineWidth = 1.6;
          g.beginPath();
          g.moveTo(cx - 4, fy - 16);
          g.lineTo(cx - 4, fy);
          g.moveTo(cx + 4, fy - 16);
          g.lineTo(cx + 4, fy);
          g.moveTo(cx - 11, fy - 10);
          g.lineTo(cx + 11, fy - 10);
          g.moveTo(cx - 11, fy - 5);
          g.lineTo(cx + 11, fy - 5);
          g.stroke();
          g.fillStyle = '#e0475f';
          rr(g, cx - 4, fy - 22, 8, 6, 1);
          g.fill();
          g.fillStyle = '#ffd27a';
          g.fillRect(cx - 1, fy - 21, 2, 4);
          break;
        case 'kite':
          g.strokeStyle = '#f4f7ff';
          g.lineWidth = 0.8;
          g.beginPath();
          g.moveTo(cx - 8, fy);
          g.quadraticCurveTo(cx - 10, fy - 24, cx + 4, fy - 34);
          g.stroke();
          g.fillStyle = '#e0475f';
          g.beginPath();
          g.moveTo(cx + 4, fy - 52);
          g.lineTo(cx + 15, fy - 41);
          g.lineTo(cx + 4, fy - 30);
          g.lineTo(cx - 7, fy - 41);
          g.closePath();
          g.fill();
          g.fillStyle = '#ffd27a';
          g.beginPath();
          g.moveTo(cx + 4, fy - 52);
          g.lineTo(cx + 15, fy - 41);
          g.lineTo(cx + 4, fy - 41);
          g.fill();
          g.beginPath();
          g.moveTo(cx + 4, fy - 30);
          g.lineTo(cx - 7, fy - 41);
          g.lineTo(cx + 4, fy - 41);
          g.fill();
          [['#5aaeff', 4], ['#5fd38a', 10], ['#ffd27a', 16]].forEach(([col, dy]) => {
            g.fillStyle = col;
            g.beginPath();
            g.moveTo(cx + 4 + Math.sin(dy) * 3, fy - 28 + dy);
            g.lineTo(cx + 7 + Math.sin(dy) * 3, fy - 25 + dy);
            g.lineTo(cx + 1 + Math.sin(dy) * 3, fy - 25 + dy);
            g.fill();
          });
          break;
        case 'mirror': {
          // an oval glass in a carved gold frame on claw feet, a ribbon on top; a crown in the reflection
          const gold = lin(g, fy - 50, fy, [[0, '#fff2a8'], [0.5, '#f4c04a'], [1, '#b8782a']]);
          g.strokeStyle = gold;
          g.lineWidth = 3;
          g.lineCap = 'round';
          [-1, 1].forEach(d => {
            g.beginPath();
            g.moveTo(cx + d * 13, fy - 22);
            g.quadraticCurveTo(cx + d * 17, fy - 8, cx + d * 13, fy - 1);
            g.moveTo(cx, fy - 9);
            g.quadraticCurveTo(cx + d * 6, fy - 7, cx + d * 14, fy - 7);
            g.stroke();
            ell(g, cx + d * 13, fy - 23, 2.4, 2.4, '#fff2a8');
          });
          ell(g, cx, fy - 28, 14.6, 20, gold, '#a8681e', 0.8);
          for (let i = 0; i < 16; i++) ell(g, cx + Math.cos(i * 0.3927) * 13, fy - 28 + Math.sin(i * 0.3927) * 18.4, 1.3, 1.3, i % 2 ? '#fff8d0' : '#d8982e');
          ell(g, cx, fy - 28, 11, 16.2, lin(g, fy - 45, fy - 11, [[0, '#d8f4ff'], [0.5, '#a8b8ff'], [1, '#e8a8f0']]));
          g.save();
          g.beginPath();
          g.ellipse(cx, fy - 28, 11, 16.2, 0, 0, TAU);
          g.clip();
          g.fillStyle = 'rgba(255,255,255,.45)';
          g.beginPath();
          g.moveTo(cx - 12, fy - 24);
          g.lineTo(cx + 2, fy - 46);
          g.lineTo(cx + 7, fy - 46);
          g.lineTo(cx - 12, fy - 15);
          g.fill();
          g.restore();
          g.fillStyle = 'rgba(255,255,255,.9)';
          g.beginPath();
          g.moveTo(cx - 5, fy - 19);
          g.lineTo(cx - 6, fy - 26);
          g.lineTo(cx - 2.6, fy - 23);
          g.lineTo(cx, fy - 28);
          g.lineTo(cx + 2.6, fy - 23);
          g.lineTo(cx + 6, fy - 26);
          g.lineTo(cx + 5, fy - 19);
          g.fill();
          g.fillStyle = '#ff7ab4';
          [-1, 1].forEach(d => {
            g.beginPath();
            g.moveTo(cx, fy - 47.6);
            g.lineTo(cx + d * 8, fy - 51.6);
            g.lineTo(cx + d * 7.4, fy - 44.4);
            g.fill();
          });
          ell(g, cx, fy - 48, 2.1, 2.1, '#ffd0e4');
          star4(g, cx + 6, fy - 37, 3.6, '#ffffff');
          break;
        }
        case 'roseglass': {
          // one glowing rose under a bell of glass; two petals have fallen
          g.fillStyle = lin(g, fy - 8, fy, [[0, '#c88a4a'], [1, '#6a3a20']]);
          rr(g, cx - 14, fy - 7, 28, 7, 3);
          g.fill();
          g.fillStyle = '#ffd86a';
          g.fillRect(cx - 14, fy - 5, 28, 1.5);
          ell(g, cx, fy - 7, 12.6, 3, '#8a5630');
          g.drawImage(glow('#ff8ac0', 64), cx - 14, fy - 42, 28, 32);
          g.strokeStyle = '#3f9a56';
          g.lineWidth = 1.8;
          g.lineCap = 'round';
          g.beginPath();
          g.moveTo(cx, fy - 7);
          g.quadraticCurveTo(cx - 2.4, fy - 18, cx + 0.6, fy - 27);
          g.stroke();
          [[-4.4, -16, -0.5], [3.6, -20, 0.6]].forEach(([dx, dy, r]) => {
            g.fillStyle = '#5ab86a';
            g.beginPath();
            g.ellipse(cx + dx, fy + dy, 3.8, 1.8, r, 0, TAU);
            g.fill();
          });
          for (let i = 0; i < 5; i++) ell(g, cx + 0.6 + Math.cos(i * 1.257 - 0.4) * 3.6, fy - 31 + Math.sin(i * 1.257 - 0.4) * 3.2, 3.9, 3.7, i % 2 ? '#ff6a96' : '#f0406e');
          ell(g, cx + 0.6, fy - 32, 3.6, 3.4, '#ff7aa4');
          g.strokeStyle = '#b81e4a';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(cx + 0.6, fy - 32, 2.4, 0.4, 4.6);
          g.stroke();
          ell(g, cx - 6.4, fy - 7.6, 2.4, 1.2, '#ff6a96');
          ell(g, cx + 6, fy - 8, 2.2, 1.1, '#f0406e');
          g.beginPath();
          g.moveTo(cx - 12, fy - 7);
          g.lineTo(cx - 12, fy - 30);
          g.bezierCurveTo(cx - 12, fy - 49, cx + 12, fy - 49, cx + 12, fy - 30);
          g.lineTo(cx + 12, fy - 7);
          g.quadraticCurveTo(cx, fy - 3.6, cx - 12, fy - 7);
          g.fillStyle = 'rgba(210,236,255,.2)';
          g.fill();
          g.strokeStyle = 'rgba(240,250,255,.85)';
          g.lineWidth = 1.3;
          g.stroke();
          g.strokeStyle = 'rgba(255,255,255,.75)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(cx - 8.8, fy - 13);
          g.lineTo(cx - 8.8, fy - 29);
          g.quadraticCurveTo(cx - 8, fy - 36, cx - 4.4, fy - 39);
          g.stroke();
          ell(g, cx, fy - 45.6, 2.3, 2.3, '#ffd86a', '#b8782a', 0.7);
          star4(g, cx + 6.6, fy - 24, 2.6, '#ffffff');
          star4(g, cx + 4, fy - 14, 1.8, '#fff0b0');
          break;
        }
        case 'tent':
          g.fillStyle = lin(g, fy - 34, fy, [[0, '#ffb84d'], [1, '#e0802a']]);
          g.beginPath();
          g.moveTo(cx, fy - 34);
          g.lineTo(cx + 19, fy);
          g.lineTo(cx - 19, fy);
          g.closePath();
          g.fill();
          g.fillStyle = '#5a3a22';
          g.beginPath();
          g.moveTo(cx, fy - 22);
          g.lineTo(cx + 7, fy);
          g.lineTo(cx - 7, fy);
          g.fill();
          g.strokeStyle = '#5a3a22';
          g.lineWidth = 1.2;
          g.beginPath();
          g.moveTo(cx, fy - 34);
          g.lineTo(cx, fy - 40);
          g.stroke();
          g.fillStyle = '#e0475f';
          g.beginPath();
          g.moveTo(cx, fy - 40);
          g.lineTo(cx + 6, fy - 38);
          g.lineTo(cx, fy - 36);
          g.fill();
          break;
        case 'trophy': {
          g.fillStyle = '#5a3a22';
          g.fillRect(cx - 9, fy - 6, 18, 6);
          g.fillStyle = '#ffd27a';
          g.fillRect(cx - 6, fy - 4, 12, 1.4);
          const gold = lin(g, fy - 40, fy - 6, [[0, '#fff4b0'], [0.5, '#ffc84a'], [1, '#b8742a']]);
          g.fillStyle = gold;
          g.fillRect(cx - 2, fy - 16, 4, 10);
          g.fillRect(cx - 6, fy - 9, 12, 3);
          g.beginPath();
          g.moveTo(cx - 11, fy - 36);
          g.lineTo(cx + 11, fy - 36);
          g.quadraticCurveTo(cx + 10, fy - 17, cx, fy - 15);
          g.quadraticCurveTo(cx - 10, fy - 17, cx - 11, fy - 36);
          g.fill();
          g.strokeStyle = gold;
          g.lineWidth = 2.2;
          [-1, 1].forEach(d => {
            g.beginPath();
            g.moveTo(cx + d * 10, fy - 33);
            g.quadraticCurveTo(cx + d * 18, fy - 32, cx + d * 9, fy - 22);
            g.stroke();
          });
          g.fillStyle = 'rgba(255,255,255,.55)';
          g.fillRect(cx - 7, fy - 34, 2.4, 13);
          star4(g, cx + 2, fy - 27, 3.4, '#ffffff');
          break;
        }
        case 'chest': {
          // an open chest spilling coins and jewels
          g.fillStyle = lin(g, fy - 20, fy, [[0, '#a8643a'], [1, '#5a3220']]);
          g.fillRect(cx - 15, fy - 16, 30, 16);
          g.fillStyle = '#3a2214';
          g.beginPath();
          g.moveTo(cx - 15, fy - 16);
          g.lineTo(cx - 13, fy - 30);
          g.lineTo(cx + 13, fy - 30);
          g.lineTo(cx + 15, fy - 16);
          g.closePath();
          g.fill();
          g.fillStyle = '#8a4a2a';
          g.beginPath();
          g.moveTo(cx - 13, fy - 30);
          g.quadraticCurveTo(cx, fy - 38, cx + 13, fy - 30);
          g.lineTo(cx + 12, fy - 28);
          g.quadraticCurveTo(cx, fy - 35, cx - 12, fy - 28);
          g.fill();
          const r = rng(57);
          for (let i = 0; i < 16; i++) ell(g, cx - 12 + r() * 24, fy - 16 - r() * 5, 2.6, 1.6, i % 4 ? '#ffd23a' : '#fff0a0');
          ell(g, cx - 5, fy - 20, 2.4, 2.4, '#e0475f');
          ell(g, cx + 6, fy - 19, 2.2, 2.2, '#5aaeff');
          ell(g, cx + 1, fy - 22, 2, 2, '#5fd38a');
          g.fillStyle = '#ffd27a';
          g.fillRect(cx - 15, fy - 10, 30, 2);
          g.fillRect(cx - 2, fy - 12, 4, 6);
          ell(g, cx + 16, fy - 1, 2.6, 1.6, '#ffd23a');
          ell(g, cx + 12, fy, 2.6, 1.6, '#ffd23a');
          star4(g, cx - 8, fy - 25, 3, '#ffffff');
          break;
        }
        case 'throne': {
          const gold = lin(g, fy - 52, fy, [[0, '#fff4b0'], [0.4, '#ffc84a'], [1, '#a8642a']]);
          g.fillStyle = gold;
          // tall back with a crest
          g.beginPath();
          g.moveTo(cx - 12, fy - 22);
          g.lineTo(cx - 13, fy - 46);
          g.quadraticCurveTo(cx, fy - 56, cx + 13, fy - 46);
          g.lineTo(cx + 12, fy - 22);
          g.closePath();
          g.fill();
          g.fillStyle = '#9a1a3a';
          rr(g, cx - 9, fy - 46, 18, 22, 5);
          g.fill();
          g.fillStyle = gold;
          g.fillRect(cx - 16, fy - 24, 32, 6);
          g.fillRect(cx - 16, fy - 30, 4, 30);
          g.fillRect(cx + 12, fy - 30, 4, 30);
          g.fillStyle = '#9a1a3a';
          g.fillRect(cx - 12, fy - 22, 24, 5);
          ell(g, cx - 14, fy - 31, 3, 3, '#fff4b0');
          ell(g, cx + 14, fy - 31, 3, 3, '#fff4b0');
          ell(g, cx, fy - 50, 2.6, 2.6, '#e0475f');
          ell(g, cx, fy - 37, 2, 2.4, '#ffd27a');
          star4(g, cx + 8, fy - 50, 3, '#ffffff');
          break;
        }
        case 'mailbox': {
          g.fillStyle = '#5a3a22';
          g.fillRect(cx - 2, fy - 22, 4, 22);
          g.fillStyle = lin(g, fy - 40, fy - 22, [[0, '#ff6a6a'], [1, '#b8303a']]);
          g.beginPath();
          g.moveTo(cx - 11, fy - 22);
          g.lineTo(cx - 11, fy - 34);
          g.arc(cx, fy - 34, 11, Math.PI, 0);
          g.lineTo(cx + 11, fy - 22);
          g.closePath();
          g.fill();
          g.fillStyle = '#1d2238';
          g.fillRect(cx - 6, fy - 36, 12, 2.4);
          // a letter half posted and the little flag up
          g.fillStyle = '#f4f0e0';
          g.fillRect(cx - 4, fy - 40, 8, 5);
          g.fillStyle = '#ffd23a';
          g.fillRect(cx + 11, fy - 42, 2, 12);
          g.fillRect(cx + 13, fy - 42, 6, 4);
          g.fillStyle = 'rgba(255,255,255,.3)';
          g.fillRect(cx - 9, fy - 33, 2.4, 9);
          break;
        }
        case 'daotree': {
          // a round peach tree in a blue and white pot, lucky envelopes swinging from it
          g.fillStyle = lin(g, fy - 13, fy, [[0, '#ffffff'], [1, '#cfdcef']]);
          g.beginPath();
          g.moveTo(cx - 10, fy - 13);
          g.lineTo(cx + 10, fy - 13);
          g.quadraticCurveTo(cx + 11, fy - 3, cx + 6, fy);
          g.lineTo(cx - 6, fy);
          g.quadraticCurveTo(cx - 11, fy - 3, cx - 10, fy - 13);
          g.fill();
          g.fillStyle = '#3a6ac8';
          g.fillRect(cx - 10, fy - 13, 20, 2);
          ell(g, cx, fy - 6, 3, 2.6, null, '#3a6ac8', 1.2);
          ell(g, cx - 6, fy - 6, 1, 1, '#3a6ac8');
          ell(g, cx + 6, fy - 6, 1, 1, '#3a6ac8');
          g.strokeStyle = '#6a4030';
          g.lineCap = 'round';
          g.lineWidth = 2.6;
          g.beginPath();
          g.moveTo(cx, fy - 13);
          g.quadraticCurveTo(cx + 4, fy - 20, cx - 1, fy - 28);
          g.moveTo(cx + 1, fy - 21);
          g.lineTo(cx - 9, fy - 30);
          g.moveTo(cx + 1, fy - 22);
          g.lineTo(cx + 10, fy - 32);
          g.stroke();
          [[-9, -32, 7], [9, -33, 7], [0, -40, 9], [0, -30, 7]].forEach(([dx, dy, r]) => ell(g, cx + dx, fy + dy, r, r * 0.85, 'rgba(255,170,196,.75)'));
          const r = rng(63);
          for (let i = 0; i < 24; i++) {
            const an = r() * 6.28;
            const q = Math.sqrt(r());
            const bx = cx + Math.cos(an) * q * 15;
            const by = fy - 35 + Math.sin(an) * q * 11;
            const col = i % 3 ? '#ff6f9c' : '#ffd0de';
            for (let j = 0; j < 5; j++) ell(g, bx + Math.cos(j * 1.26) * 1.7, by + Math.sin(j * 1.26) * 1.7, 1.4, 1.4, col);
            ell(g, bx, by, 0.8, 0.8, '#fff0a0');
          }
          [[-11, -27], [7, -25]].forEach(([dx, dy]) => {
            g.fillStyle = '#ffd23a';
            g.fillRect(cx + dx + 2, fy + dy - 3, 0.9, 3.4);
            g.fillStyle = '#d8202e';
            rr(g, cx + dx, fy + dy, 5, 7.6, 1);
            g.fill();
            ell(g, cx + dx + 2.5, fy + dy + 3.6, 1.3, 1.3, '#ffd23a');
          });
          break;
        }
        case 'mutbox': {
          // the round lacquer tray of candied fruit, lid leaning behind it
          ell(g, cx + 3, fy - 20, 13, 13, lin(g, fy - 33, fy - 7, [[0, '#f0384a'], [1, '#9a1426']]), '#ffd27a', 1.4);
          for (let j = 0; j < 5; j++) ell(g, cx + 3 + Math.cos(j * 1.26 - 1.57) * 4, fy - 24 + Math.sin(j * 1.26 - 1.57) * 4, 3, 3, '#ffd84d');
          ell(g, cx + 3, fy - 24, 1.8, 1.8, '#ff8a3d');
          g.fillStyle = lin(g, fy - 10, fy, [[0, '#d8283a'], [1, '#8a1224']]);
          rr(g, cx - 17, fy - 9, 34, 9, 4);
          g.fill();
          g.fillStyle = '#ffd27a';
          g.fillRect(cx - 15, fy - 4.4, 30, 1.2);
          ell(g, cx, fy - 9, 17, 5, '#5a0c1a', '#ffd27a', 1);
          // coconut ribbons, kumquats, lotus seeds, ginger, green melon
          [[-11, -10, '#ffd0de'], [-7, -11.5, '#ffffff'], [-7.5, -8.5, '#ffd0de']].forEach(([dx, dy, col]) => ell(g, cx + dx, fy + dy, 3, 1.7, null, col, 1.3));
          [[-1, -11], [2, -9.4], [-2, -8.2]].forEach(([dx, dy]) => {
            ell(g, cx + dx, fy + dy, 2.3, 2.1, '#ff9a2a');
            ell(g, cx + dx - 0.6, fy + dy - 0.7, 0.7, 0.6, '#ffe0a0');
          });
          [[6, -11.4], [8.6, -11], [7.4, -9.6]].forEach(([dx, dy]) => ell(g, cx + dx, fy + dy, 1.5, 1.3, '#fff4d6'));
          [[11, -9.6], [13, -8.4], [6, -7.4], [9.4, -7.4]].forEach(([dx, dy]) => ell(g, cx + dx, fy + dy, 1.9, 1.2, '#7ed07a'));
          break;
        }
        default:
      }
    });
  }
  // one flame tongue, drawn scaled and swayed per frame for the campfire
  function flame(k) {
    return sprite('flame', 20, 30, k, g => {
      g.fillStyle = lin(g, 0, 30, [[0, 'rgba(255,224,138,0)'], [0.25, '#ffe08a'], [0.6, '#ff9a3d'], [1, '#e0475f']]);
      g.beginPath();
      g.moveTo(10, 0);
      g.quadraticCurveTo(20, 18, 14, 28);
      g.quadraticCurveTo(10, 31, 6, 28);
      g.quadraticCurveTo(0, 18, 10, 0);
      g.fill();
    });
  }
  // floats: 20 x 28 design px; the waterline sits at y 18 (the frame loop crops below it)
  function floatSpr(id, k) {
    return sprite(`float:${id || 'classic'}`, 20, 28, k, g => {
      const cx = 10;
      const cy = 16;
      g.strokeStyle = '#141a33';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(cx, 2);
      g.lineTo(cx, 8);
      g.stroke();
      switch (id) {
        case 'star':
          star4(g, cx, cy - 2, 9, '#ffd27a');
          star4(g, cx, cy - 2, 4, '#fff6c8');
          break;
        case 'bauble':
          ell(g, cx, cy, 7, 7, rad(g, cx - 2, cy - 3, 8, [[0, '#ff9ab0'], [1, '#c0304a']]));
          g.fillStyle = '#ffd27a';
          g.fillRect(cx - 2.5, cy - 9.5, 5, 3);
          ell(g, cx - 2.5, cy - 2.5, 2, 1.5, 'rgba(255,255,255,.7)');
          break;
        case 'candy':
          ell(g, cx, cy, 7, 6, '#ffffff');
          g.save();
          ell(g, cx, cy, 7, 6);
          g.clip();
          g.strokeStyle = '#e0475f';
          g.lineWidth = 2.4;
          for (let i = -12; i < 12; i += 5) {
            g.beginPath();
            g.moveTo(cx + i, cy - 7);
            g.lineTo(cx + i + 7, cy + 7);
            g.stroke();
          }
          g.restore();
          break;
        case 'duck':
          ell(g, cx - 1, cy + 1, 8, 5.5, '#ffd84d');
          ell(g, cx + 3, cy - 5, 4.5, 4.5, '#ffd84d');
          g.fillStyle = '#ff9a3d';
          g.beginPath();
          g.moveTo(cx + 7, cy - 5);
          g.lineTo(cx + 11, cy - 4);
          g.lineTo(cx + 7, cy - 3);
          g.fill();
          ell(g, cx + 4, cy - 6, 0.9, 0.9, '#141a33');
          break;
        case 'snowman':
          ell(g, cx, cy + 1, 6.5, 6, '#ffffff');
          ell(g, cx, cy - 7, 4.5, 4.5, '#ffffff');
          g.fillStyle = '#1d2238';
          g.fillRect(cx - 3.5, cy - 13, 7, 2);
          g.fillRect(cx - 2.2, cy - 17, 4.4, 4.5);
          ell(g, cx + 2, cy - 7, 1.5, 0.8, '#ff8a3d');
          break;
        case 'moonf':
          g.drawImage(glow('#ffe08a', 32), cx - 11, cy - 11, 22, 22);
          g.fillStyle = '#ffe08a';
          g.beginPath();
          g.arc(cx, cy, 7, 0, TAU);
          g.arc(cx + 3.5, cy - 2, 6, 0, TAU, true);
          g.fill('evenodd');
          break;
        case 'heart':
          g.fillStyle = rad(g, cx - 2, cy - 3, 9, [[0, '#ffb3c4'], [1, '#e0475f']]);
          g.beginPath();
          g.moveTo(cx, cy + 6);
          g.bezierCurveTo(cx - 9, cy - 1, cx - 6, cy - 9, cx, cy - 4);
          g.bezierCurveTo(cx + 6, cy - 9, cx + 9, cy - 1, cx, cy + 6);
          g.fill();
          ell(g, cx - 3, cy - 3, 1.6, 1.2, 'rgba(255,255,255,.75)');
          break;
        case 'goldfish':
          g.fillStyle = '#ff9a3d';
          g.beginPath();
          g.moveTo(cx - 5, cy);
          g.lineTo(cx - 10, cy - 5);
          g.lineTo(cx - 10, cy + 5);
          g.fill();
          ell(g, cx + 1, cy, 7, 5, lin(g, cy - 5, cy + 5, [[0, '#ffb84d'], [1, '#ff7a2a']]));
          ell(g, cx + 4, cy - 1.5, 1.2, 1.2, '#141a33');
          ell(g, cx, cy - 2, 2, 1, 'rgba(255,255,255,.6)');
          break;
        case 'lotus':
          ell(g, cx, cy + 3, 9, 3, '#3f9a5a');
          [[-5, -0.6], [5, 0.6], [-2.5, -0.25], [2.5, 0.25], [0, 0]].forEach(([dx, a]) => {
            g.save();
            g.translate(cx + dx, cy + 1);
            g.rotate(a);
            ell(g, 0, -4, 2.8, 5.5, lin(g, -9, 1, [[0, '#ff9ab8'], [1, '#fff0f4']]));
            g.restore();
          });
          ell(g, cx, cy - 1, 1.6, 1.2, '#ffd27a');
          break;
        case 'lanternf':
          g.drawImage(glow('#ffb84d', 32), cx - 12, cy - 14, 24, 24);
          g.fillStyle = '#e0475f';
          g.beginPath();
          g.moveTo(cx - 8, cy + 2);
          g.lineTo(cx + 8, cy + 2);
          g.lineTo(cx + 5, cy - 8);
          g.lineTo(cx - 5, cy - 8);
          g.closePath();
          g.fill();
          g.fillStyle = '#fff3c4';
          g.fillRect(cx - 3, cy - 6, 6, 6);
          ell(g, cx, cy - 4, 1.2, 2, '#ffb84d');
          g.fillStyle = '#ffd27a';
          g.fillRect(cx - 9, cy + 1, 18, 2);
          break;
        case 'leaf':
          g.fillStyle = '#3f9a5a';
          g.beginPath();
          g.moveTo(cx, cy + 1);
          g.arc(cx, cy + 1, 9, 0.35, Math.PI * 2 - 0.05);
          g.closePath();
          g.fill();
          g.strokeStyle = 'rgba(200,255,200,.5)';
          g.lineWidth = 0.8;
          g.beginPath();
          g.moveTo(cx, cy + 1);
          g.lineTo(cx - 7, cy - 3);
          g.moveTo(cx, cy + 1);
          g.lineTo(cx - 5, cy + 7);
          g.stroke();
          ell(g, cx + 1, cy - 3, 2.6, 2.6, '#ff9ab8');
          break;
        case 'bottle':
          g.fillStyle = 'rgba(160,220,200,.85)';
          rr(g, cx - 4, cy - 10, 8, 16, 3);
          g.fill();
          g.fillStyle = 'rgba(160,220,200,.85)';
          g.fillRect(cx - 2, cy - 14, 4, 5);
          g.fillStyle = '#a8784a';
          g.fillRect(cx - 2, cy - 16, 4, 3);
          g.fillStyle = '#fff4d6';
          g.fillRect(cx - 2.5, cy - 6, 5, 8);
          g.fillStyle = '#e0475f';
          g.fillRect(cx - 2.5, cy - 3, 5, 1.2);
          g.fillStyle = 'rgba(255,255,255,.6)';
          g.fillRect(cx - 3, cy - 9, 1.2, 10);
          break;
        case 'ufo':
          ell(g, cx, cy - 6, 4.5, 4, 'rgba(160,240,255,.85)');
          ell(g, cx, cy - 2, 9, 3.4, lin(g, cy - 5, cy + 1, [[0, '#dfe6f7'], [1, '#8a96b8']]));
          [-6, -2, 2, 6].forEach((dx, i) => ell(g, cx + dx, cy - 1.5, 1, 1, ['#ff6a6a', '#ffd23a', '#5fd38a', '#5aaeff'][i]));
          break;
        case 'pearlf':
          // a half-open shell holding a pearl
          g.fillStyle = lin(g, cy - 2, cy + 6, [[0, '#ffd6e4'], [1, '#e8a0b8']]);
          g.beginPath();
          g.moveTo(cx - 9, cy + 1);
          g.quadraticCurveTo(cx, cy + 9, cx + 9, cy + 1);
          g.closePath();
          g.fill();
          g.beginPath();
          g.moveTo(cx - 9, cy - 1);
          g.quadraticCurveTo(cx - 6, cy - 12, cx + 3, cy - 11);
          g.lineTo(cx + 9, cy - 1);
          g.closePath();
          g.fill();
          ell(g, cx, cy - 1, 4.4, 4.4, rad(g, cx - 1.5, cy - 2.5, 5, [[0, '#ffffff'], [0.6, '#f4f0ff'], [1, '#c8c0e0']]));
          ell(g, cx - 1.4, cy - 2.4, 1.2, 1, '#ffffff');
          break;
        case 'diamondf':
          // a cut stone: crown facets on top, pavilion below
          g.fillStyle = '#e8f8ff';
          g.beginPath();
          g.moveTo(cx - 8, cy - 4);
          g.lineTo(cx - 4, cy - 9);
          g.lineTo(cx + 4, cy - 9);
          g.lineTo(cx + 8, cy - 4);
          g.closePath();
          g.fill();
          g.fillStyle = '#9ad8ff';
          g.beginPath();
          g.moveTo(cx - 8, cy - 4);
          g.lineTo(cx + 8, cy - 4);
          g.lineTo(cx, cy + 7);
          g.closePath();
          g.fill();
          g.fillStyle = '#c8ecff';
          g.beginPath();
          g.moveTo(cx - 3, cy - 4);
          g.lineTo(cx + 3, cy - 4);
          g.lineTo(cx, cy + 7);
          g.closePath();
          g.fill();
          g.strokeStyle = 'rgba(80,140,200,.6)';
          g.lineWidth = 0.6;
          g.beginPath();
          g.moveTo(cx - 4, cy - 9);
          g.lineTo(cx - 3, cy - 4);
          g.moveTo(cx + 4, cy - 9);
          g.lineTo(cx + 3, cy - 4);
          g.stroke();
          break;
        case 'letterf':
          // an envelope with a red wax seal
          g.fillStyle = '#f4f0e0';
          g.fillRect(cx - 8, cy - 6, 16, 11);
          g.strokeStyle = '#c8b890';
          g.lineWidth = 0.8;
          g.beginPath();
          g.moveTo(cx - 8, cy - 6);
          g.lineTo(cx, cy);
          g.lineTo(cx + 8, cy - 6);
          g.stroke();
          ell(g, cx, cy, 2.2, 2.2, '#e0475f');
          break;
        case 'lixif':
          // a red lucky-money envelope, gold blossom seal, a tassel in the water
          g.save();
          g.translate(cx, cy);
          g.rotate(-0.12);
          g.fillStyle = lin(g, -11, 6, [[0, '#ff4a4a'], [1, '#c01428']]);
          rr(g, -6.2, -10.5, 12.4, 17, 1.6);
          g.fill();
          g.fillStyle = '#a80f22';
          g.beginPath();
          g.moveTo(-6.2, -9);
          g.quadraticCurveTo(0, -2.6, 6.2, -9);
          g.lineTo(6.2, -10.5);
          g.lineTo(-6.2, -10.5);
          g.fill();
          g.strokeStyle = '#ffd23a';
          g.lineWidth = 0.9;
          rr(g, -5, -9.3, 10, 14.6, 1);
          g.stroke();
          for (let j = 0; j < 5; j++) ell(g, Math.cos(j * 1.26 - 1.57) * 2, -1.4 + Math.sin(j * 1.26 - 1.57) * 2, 1.5, 1.5, '#ffd23a');
          ell(g, 0, -1.4, 1, 1, '#fff6c8');
          g.restore();
          break;
        case 'rosef':
          [[-7, 1.4, -0.5], [7, 1.4, 0.5]].forEach(([dx, dy, r]) => {
            g.fillStyle = '#4fa860';
            g.beginPath();
            g.ellipse(cx + dx, cy + dy, 3.6, 1.8, r, 0, TAU);
            g.fill();
          });
          for (let i = 0; i < 6; i++) ell(g, cx + Math.cos(i * 1.047) * 4.4, cy - 2 + Math.sin(i * 1.047) * 3.6, 3.9, 3.6, i % 2 ? '#ff9ac0' : '#ff74a6');
          ell(g, cx, cy - 2.6, 4.4, 4, '#f0487a');
          g.strokeStyle = '#ffc4da';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(cx, cy - 2.6, 2.9, 0.4, 4.6);
          g.arc(cx + 0.3, cy - 2.6, 1.2, 3.6, 7.6);
          g.stroke();
          break;
        case 'slipperf':
          // a glass slipper with a heart on the toe
          g.fillStyle = lin(g, cy - 11, cy + 5, [[0, '#ffffff'], [0.5, '#b8ecff'], [1, '#8ab8ff']]);
          g.beginPath();
          g.moveTo(cx - 8.6, cy - 10);
          g.quadraticCurveTo(cx - 5, cy - 3, cx + 1, cy - 1.4);
          g.quadraticCurveTo(cx + 7, cy - 1.4, cx + 9.4, cy + 2.4);
          g.quadraticCurveTo(cx + 8, cy + 4.6, cx + 2, cy + 4);
          g.quadraticCurveTo(cx - 3, cy + 3, cx - 6, cy - 1.4);
          g.lineTo(cx - 6.6, cy + 5);
          g.lineTo(cx - 8.4, cy + 5);
          g.quadraticCurveTo(cx - 9.6, cy - 4, cx - 8.6, cy - 10);
          g.fill();
          g.strokeStyle = '#5a9ae8';
          g.lineWidth = 0.9;
          g.stroke();
          ell(g, cx + 2.6, cy - 1.8, 1.4, 1.4, '#ff6aa0');
          ell(g, cx + 4.8, cy - 1.6, 1.4, 1.4, '#ff6aa0');
          g.fillStyle = '#ff6aa0';
          g.beginPath();
          g.moveTo(cx + 1.4, cy - 1.2);
          g.lineTo(cx + 3.6, cy + 1.8);
          g.lineTo(cx + 6.1, cy - 0.8);
          g.fill();
          star4(g, cx - 6, cy - 6, 2.8, '#ffffff');
          break;
        case 'crownf':
          g.fillStyle = lin(g, cy - 10, cy + 4, [[0, '#fff0a0'], [1, '#e8a82a']]);
          g.beginPath();
          g.moveTo(cx - 8, cy + 3);
          g.lineTo(cx - 9, cy - 8);
          g.lineTo(cx - 4, cy - 3);
          g.lineTo(cx, cy - 10);
          g.lineTo(cx + 4, cy - 3);
          g.lineTo(cx + 9, cy - 8);
          g.lineTo(cx + 8, cy + 3);
          g.closePath();
          g.fill();
          ell(g, cx, cy - 1, 1.6, 1.6, '#e0475f');
          ell(g, cx - 5, cy, 1.2, 1.2, '#5aaeff');
          ell(g, cx + 5, cy, 1.2, 1.2, '#5fd38a');
          break;
        default:
          ell(g, cx, cy, 5.5, 6, lin(g, cy - 6, cy + 6, [[0, '#ff6b7e'], [0.5, '#e0475f'], [0.51, '#fff'], [1, '#dfe6f7']]));
      }
    });
  }
  // northern lights for an aurora night: a wide soft band, drawn per frame with a little drift
  function aurora(W, HZ, k) {
    return sprite(`aur:${W}:${HZ}`, W, HZ, k, g => {
      const bands = [['#7ee0c3', 0.55, 18], ['#6ab8ff', 0.35, 44], ['#c47cff', 0.3, 70]];
      bands.forEach(([col, a, y0], i) => {
        g.globalAlpha = a;
        g.fillStyle = lin(g, y0 - 10, y0 + 90, [[0, rgba(col, 0)], [0.35, col], [1, rgba(col, 0)]]);
        g.beginPath();
        g.moveTo(0, y0 + 30);
        for (let t = 0; t <= 1.001; t += 0.04) g.lineTo(W * t, y0 + Math.sin(t * 7 + i * 1.7) * 18 + Math.sin(t * 17 + i) * 6);
        for (let t = 1; t >= -0.001; t -= 0.04) g.lineTo(W * t, y0 + 70 + Math.sin(t * 5 + i) * 22);
        g.fill();
      });
      g.globalAlpha = 1;
    });
  }
  // a band of mist that drifts over the water on foggy days
  function fogBand(W, k) {
    return sprite(`fog:${W}`, W, 160, k, g => {
      const r = rng(55);
      const n = Math.round(14 * Math.max(1, W / 720));
      for (let i = 0; i < n; i++) {
        const fx = (i / n) * W + r() * 40;
        g.globalAlpha = 0.5 + r() * 0.4;
        const gy = 20 + r() * 25;
        const gw = 180 + r() * 60;
        const gh = 60 + r() * 50;
        // drawn at x, x - W and x + W so the band tiles without a seam
        for (let o = -W; o <= W; o += W) g.drawImage(glow('#e8eef8', 128), fx - 90 + o, gy, gw, gh);
      }
      g.globalAlpha = 1;
    });
  }

  // the water's moving parts, made once per size: [{x, y, len, p, ph}]
  function waves(G, n) {
    const rnd = rng(4242);
    const out = [];
    for (let i = 0; i < n; i++) {
      const p = rnd();
      out.push({ x: rnd() * G.W, y: G.HZ + 12 + p * p * (G.DY - G.HZ - 8), len: 8 + p * 46, p, ph: rnd() * TAU, sp: 4 + rnd() * 8 });
    }
    return out;
  }

  window.PFArt = { N, MANE, HAIRDO, MANES, maneOf, sways, maneSpr, lidSpr, fish, fishSprite, swim, person, mat, pillow, quilt, tent, overgrown, snail, hatSpr, bed, porch, snot, emoji, zed, dream, pet, prop, flame, floatSpr, aurora, fogBand, dropWide, star4, scene, waves, glow, geo, lightOf, ell, rr, lin, rad, rgba, shade, mkCanvas, rng };
})();

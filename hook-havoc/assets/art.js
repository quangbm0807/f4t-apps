// Hook Havoc art: smooth canvas 2D drawn in code. Everything static is painted once into an
// offscreen canvas per scale (background, loot, rigs) and only blitted each frame.
(function () {
  const M = window.MINE;
  const W = M.W;
  const H = M.H;
  // 12 player colours: no two players in a match share one (app.js uniqueCols)
  const COLORS = ['#ffc94d', '#5ab4ff', '#ff7ab8', '#6fe08f', '#b58cff', '#ff9a5a', '#ff5a5a', '#3ee0d0', '#b8f04a', '#eef0ff', '#d8a070', '#ff4ad8'];
  const HAIR = ['#3b2a20', '#1f2a4a', '#7a3550', '#2e4a2a', '#4a2f6a', '#6a3a1a', '#5a1a1a', '#1a4a4a', '#3a4a1a', '#4a4a5a', '#4a2a10', '#5a1a4a'];
  const lerp = (a, b, t) => a + (b - a) * t;
  function rnd(s) {
    s = (s >>> 0) % 2147483647 || 7;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }
  function shade(hex, k) {
    const n = parseInt(String(hex).slice(1), 16) || 0;
    const r = n >> 16;
    const g = (n >> 8) & 255;
    const b = n & 255;
    const f = k < 0 ? 0 : 255;
    const t = Math.abs(k);
    return `rgb(${lerp(r, f, t) | 0},${lerp(g, f, t) | 0},${lerp(b, f, t) | 0})`;
  }
  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  }
  // smooth blob through n jittered points
  function blob(g, cx, cy, r, seed, n = 9, amp = 0.16, sy = 0.85) {
    const R = rnd(seed);
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const k = 1 + (R() - 0.5) * 2 * amp;
      pts.push([cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k * sy]);
    }
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const p = pts[i % n];
      const q = pts[(i + 1) % n];
      const mx = (p[0] + q[0]) / 2;
      const my = (p[1] + q[1]) / 2;
      if (i) g.quadraticCurveTo(p[0], p[1], mx, my);
      else g.moveTo(mx, my);
    }
    g.closePath();
  }
  function sparkle(g, cx, cy, r, col = '#fff') {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(cx, cy - r);
    g.quadraticCurveTo(cx, cy, cx + r, cy);
    g.quadraticCurveTo(cx, cy, cx, cy + r);
    g.quadraticCurveTo(cx, cy, cx - r, cy);
    g.quadraticCurveTo(cx, cy, cx, cy - r);
    g.fill();
  }
  function shard(g, cx, cy, w, h, rot, col) {
    g.save();
    g.translate(cx, cy);
    g.rotate(rot);
    const gr = g.createLinearGradient(-w, 0, w, 0);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.45, col);
    gr.addColorStop(1, '#3a2a7a');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(0, -h);
    g.lineTo(w, -h * 0.55);
    g.lineTo(w * 0.7, 0);
    g.lineTo(-w * 0.7, 0);
    g.lineTo(-w, -h * 0.55);
    g.closePath();
    g.fill();
    g.restore();
  }

  // ------------------------------------------------------------ background (per scale)
  // one cached background (the current map at the current scale)
  const bgCache = { k: 0, c: null, lite: false, map: '' };
  const themed = map => map && map !== 'night' && window.HH_MAPS && window.HH_MAPS[map];
  function bg(k, lite, map = 'night') {
    if (bgCache.c && bgCache.k === k && bgCache.lite === lite && bgCache.map === map) return bgCache.c;
    const c = mk(W * k, H * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    if (themed(map)) window.HH_MAPS[map].paint(g, lite);
    else paintBg(g, lite);
    Object.assign(bgCache, { k, c, lite, map });
    return c;
  }
  function paintBg(g, lite) {
    const GR = M.GROUND;
    let gr = g.createLinearGradient(0, 0, 0, GR);
    gr.addColorStop(0, '#1a1450');
    gr.addColorStop(0.6, '#3b2a7a');
    gr.addColorStop(1, '#7a4a9a');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, GR);
    // moon
    const m = g.createRadialGradient(880, 30, 4, 880, 30, 60);
    m.addColorStop(0, 'rgba(255,240,210,.9)');
    m.addColorStop(0.35, 'rgba(255,230,190,.35)');
    m.addColorStop(1, 'rgba(255,230,190,0)');
    g.fillStyle = m;
    g.fillRect(800, 0, 160, 100);
    g.fillStyle = '#fff3d8';
    g.beginPath();
    g.arc(880, 30, 15, 0, 7);
    g.fill();
    const R = rnd(7);
    g.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) {
      g.globalAlpha = 0.25 + R() * 0.6;
      g.beginPath();
      g.arc(R() * W, R() * 60, R() * 1.3 + 0.3, 0, 7);
      g.fill();
    }
    g.globalAlpha = 1;
    [
      ['#2c2066', 55, 0.012, 20],
      ['#22184f', 72, 0.02, 12],
    ].forEach(([col, base, f, a], i) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, GR);
      for (let X = 0; X <= W; X += 10) g.lineTo(X, base + Math.sin(X * f + i * 2) * a + Math.sin(X * f * 2.7) * a * 0.35);
      g.lineTo(W, GR);
      g.fill();
    });
    // the earth
    gr = g.createLinearGradient(0, GR, 0, H);
    gr.addColorStop(0, '#4a3a8a');
    gr.addColorStop(0.25, '#382a72');
    gr.addColorStop(0.6, '#271d58');
    gr.addColorStop(1, '#170f38');
    g.fillStyle = gr;
    g.fillRect(0, GR, W, H - GR);
    [
      [200, 'rgba(255,255,255,.035)'],
      [310, 'rgba(0,0,0,.08)'],
      [420, 'rgba(255,255,255,.03)'],
      [510, 'rgba(0,0,0,.1)'],
    ].forEach(([y, col], i) => {
      g.fillStyle = col;
      g.beginPath();
      g.moveTo(0, y);
      for (let X = 0; X <= W; X += 10) g.lineTo(X, y + Math.sin(X * 0.009 + i) * 10 + Math.sin(X * 0.023 + i * 3) * 4);
      g.lineTo(W, y + 50);
      g.lineTo(0, y + 50);
      g.fill();
    });
    if (!lite) {
      for (let i = 0; i < 70; i++) {
        const px = R() * W;
        const py = GR + 20 + R() * (H - GR - 30);
        const r = 2 + R() * 5;
        g.fillStyle = `rgba(${(150 + R() * 60) | 0},${(140 + R() * 50) | 0},220,${0.06 + R() * 0.08})`;
        blob(g, px, py, r, i + 11, 6, 0.2, 0.7);
        g.fill();
      }
      // wall crystals: flat, faint and half inside the side walls, outside the item area (x 40..W-40),
      // so nobody mistakes them for a gem to grab
      [
        [6, 380, '#7ef0ff'],
        [W - 6, 300, '#ff9ae0'],
      ].forEach(([cx, cy, col]) => {
        const gl = g.createRadialGradient(cx, cy, 2, cx, cy, 30);
        gl.addColorStop(0, `${col}22`);
        gl.addColorStop(1, `${col}00`);
        g.fillStyle = gl;
        g.fillRect(cx - 50, cy - 50, 100, 100);
        g.globalAlpha = 0.28;
        for (let j = 0; j < 3; j++) shard(g, cx - 12 + j * 12, cy + 6, 7 + (j % 2) * 4, 22 - j * 4 + (j === 1 ? 8 : 0), (j - 1) * 0.35, col);
        g.globalAlpha = 1;
      });
    }
    // grass lip
    g.fillStyle = '#5a4aa0';
    g.beginPath();
    g.moveTo(0, GR);
    for (let X = 0; X <= W; X += 8) g.lineTo(X, GR + 3 + Math.sin(X * 0.3) * 2);
    g.lineTo(W, GR - 2);
    g.lineTo(0, GR - 2);
    g.fill();
    // the beam the winches stand on
    gr = g.createLinearGradient(0, 80, 0, 98);
    gr.addColorStop(0, '#a8744a');
    gr.addColorStop(1, '#6a4228');
    g.fillStyle = gr;
    g.beginPath();
    g.roundRect(30, 82, W - 60, 14, 7);
    g.fill();
    g.fillStyle = 'rgba(255,230,190,.25)';
    g.fillRect(36, 84, W - 72, 2);
    g.fillStyle = '#5a3620';
    for (let X = 60; X < W - 40; X += 90) {
      g.beginPath();
      g.roundRect(X, 90, 8, 16, 3);
      g.fill();
    }
    g.strokeStyle = 'rgba(255,220,160,.35)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(30, 66);
    for (let X = 30; X <= W - 30; X += 60) g.quadraticCurveTo(X + 30, 76, X + 60, 66);
    g.stroke();
    for (let X = 60; X < W - 30; X += 60) {
      const gl = g.createRadialGradient(X, 72, 1, X, 72, 14);
      gl.addColorStop(0, 'rgba(255,214,140,.9)');
      gl.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = gl;
      g.fillRect(X - 14, 58, 28, 28);
      g.fillStyle = '#ffd88a';
      g.beginPath();
      g.arc(X, 72, 3, 0, 7);
      g.fill();
    }
  }

  // ------------------------------------------------------------ loot sprites
  // the flying chest (event): a gold-trimmed chest with flapping wings, the same on every map
  function drawWingChest(g, cx, cy, r, flap) {
    const gl = g.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 1.8);
    gl.addColorStop(0, 'rgba(255,240,170,.5)');
    gl.addColorStop(1, 'rgba(255,240,170,0)');
    g.fillStyle = gl;
    g.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4);
    [-1, 1].forEach(d => {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(cx + d * r * 0.7, cy - r * 0.2);
      g.quadraticCurveTo(cx + d * r * 1.6, cy - r * (flap ? 1.4 : 0.4), cx + d * r * 1.9, cy - r * (flap ? 0.9 : -0.1));
      g.quadraticCurveTo(cx + d * r * 1.4, cy - r * (flap ? 0.5 : 0.05), cx + d * r * 1.5, cy + r * (flap ? -0.2 : 0.3));
      g.quadraticCurveTo(cx + d * r * 1.1, cy, cx + d * r * 0.7, cy + r * 0.2);
      g.fill();
      g.strokeStyle = 'rgba(160,180,220,.8)';
      g.lineWidth = 1.2;
      g.stroke();
    });
    const body = g.createLinearGradient(0, cy - r, 0, cy + r);
    body.addColorStop(0, '#c87a3a');
    body.addColorStop(1, '#7a3e18');
    g.fillStyle = body;
    g.beginPath();
    g.roundRect(cx - r * 0.85, cy - r * 0.35, r * 1.7, r * 1.05, r * 0.15);
    g.fill();
    g.fillStyle = '#a85a2a';
    g.beginPath();
    g.roundRect(cx - r * 0.9, cy - r * 0.8, r * 1.8, r * 0.5, [r * 0.4, r * 0.4, r * 0.1, r * 0.1]);
    g.fill();
    g.fillStyle = '#ffd04a';
    g.fillRect(cx - r * 0.9, cy - r * 0.38, r * 1.8, r * 0.12);
    g.fillRect(cx - r * 0.1, cy - r * 0.8, r * 0.2, r * 1.5);
    g.beginPath();
    g.arc(cx, cy - r * 0.15, r * 0.16, 0, 7);
    g.fill();
  }
  // the cursed bag: the same on every map so nobody mistakes it, a purple sack with a skull and a red -$
  function drawCursed(g, cx, cy, r) {
    const gl = g.createRadialGradient(cx, cy, r * 0.3, cx, cy, r * 1.9);
    gl.addColorStop(0, 'rgba(190,60,255,.4)');
    gl.addColorStop(1, 'rgba(190,60,255,0)');
    g.fillStyle = gl;
    g.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4);
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx + 2, cy + r * 0.9, r * 0.85, r * 0.2, 0, 0, 7);
    g.fill();
    const body = g.createLinearGradient(0, cy - r, 0, cy + r);
    body.addColorStop(0, '#8a3ac8');
    body.addColorStop(1, '#3a1060');
    g.fillStyle = body;
    g.beginPath();
    g.moveTo(cx - r * 0.35, cy - r * 0.6);
    g.quadraticCurveTo(cx - r * 1.1, cy + r * 0.1, cx - r * 0.75, cy + r * 0.85);
    g.lineTo(cx + r * 0.75, cy + r * 0.85);
    g.quadraticCurveTo(cx + r * 1.1, cy + r * 0.1, cx + r * 0.35, cy - r * 0.6);
    g.closePath();
    g.fill();
    // tied neck
    g.fillStyle = '#5a2a8a';
    g.beginPath();
    g.moveTo(cx - r * 0.35, cy - r * 0.6);
    g.lineTo(cx - r * 0.55, cy - r * 1.05);
    g.lineTo(cx + r * 0.55, cy - r * 1.05);
    g.lineTo(cx + r * 0.35, cy - r * 0.6);
    g.fill();
    g.fillStyle = '#ffd04a';
    g.fillRect(cx - r * 0.42, cy - r * 0.68, r * 0.84, r * 0.14);
    // skull
    g.fillStyle = '#f4eee0';
    g.beginPath();
    g.arc(cx, cy + r * 0.05, r * 0.36, 0, 7);
    g.fill();
    g.fillRect(cx - r * 0.2, cy + r * 0.3, r * 0.4, r * 0.2);
    g.fillStyle = '#2a1040';
    [-1, 1].forEach(d => {
      g.beginPath();
      g.arc(cx + d * r * 0.14, cy + r * 0.03, r * 0.09, 0, 7);
      g.fill();
    });
    // a red -$ tag
    g.fillStyle = '#e0303a';
    g.beginPath();
    g.roundRect(cx + r * 0.35, cy - r * 0.95, r * 0.95, r * 0.55, r * 0.15);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `900 ${Math.round(r * 0.48)}px sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('-$', cx + r * 0.82, cy - r * 0.66);
  }
  // the mother lode: the same on every map, a huge nugget studded with gems in a warm halo
  // halo + dashed ring are shared so it always reads as "the big one"; the body follows the map
  function drawLode(g, cx, cy, r, seed, body) {
    const gl = g.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.7);
    gl.addColorStop(0, 'rgba(255,220,120,.45)');
    gl.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = gl;
    g.fillRect(cx - r * 1.8, cy - r * 1.8, r * 3.6, r * 3.6);
    if (body) {
      g.save();
      body(g, cx, cy, r, 0);
      g.restore();
    } else {
      drawGold(g, cx, cy, r, seed);
      [[-0.45, -0.35, '#7ef0ff', '#2a6aa0'], [0.4, -0.1, '#ff8ad8', '#8a2a70'], [-0.05, 0.35, '#9aff8a', '#2a8a3a']].forEach(([dx, dy, a, b]) => drawGem(g, cx + dx * r, cy + dy * r, r * 0.26, a, b));
    }
    g.strokeStyle = 'rgba(255,255,255,.85)';
    g.lineWidth = 2;
    g.setLineDash([6, 6]);
    g.beginPath();
    g.arc(cx, cy, r * 1.12, 0, 7);
    g.stroke();
    g.setLineDash([]);
  }
  function drawGold(g, cx, cy, r, seed) {
    g.fillStyle = 'rgba(0,0,0,.22)';
    g.beginPath();
    g.ellipse(cx + 2, cy + r * 0.75, r * 0.9, r * 0.22, 0, 0, 7);
    g.fill();
    const gl = g.createRadialGradient(cx, cy, r * 0.4, cx, cy, r * 1.7);
    gl.addColorStop(0, 'rgba(255,210,100,.25)');
    gl.addColorStop(1, 'rgba(255,210,100,0)');
    g.fillStyle = gl;
    g.fillRect(cx - r * 2, cy - r * 2, r * 4, r * 4);
    const gr = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.1, cx, cy, r * 1.1);
    gr.addColorStop(0, '#fff6c2');
    gr.addColorStop(0.35, '#ffd04a');
    gr.addColorStop(0.8, '#e39a1c');
    gr.addColorStop(1, '#a8600e');
    g.fillStyle = gr;
    blob(g, cx, cy, r, seed, 9, 0.17, 0.82);
    g.fill();
    g.strokeStyle = 'rgba(120,60,0,.45)';
    g.lineWidth = Math.max(1, r * 0.05);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.18)';
    blob(g, cx + r * 0.25, cy + r * 0.15, r * 0.35, seed + 5, 6, 0.25, 0.8);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.75)';
    g.beginPath();
    g.ellipse(cx - r * 0.35, cy - r * 0.38, r * 0.2, r * 0.1, -0.5, 0, 7);
    g.fill();
  }
  function drawRock(g, cx, cy, r, seed) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx + 2, cy + r * 0.7, r * 0.9, r * 0.2, 0, 0, 7);
    g.fill();
    const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.4, r * 0.1, cx, cy, r * 1.1);
    gr.addColorStop(0, '#c9cbe6');
    gr.addColorStop(0.5, '#8a8db8');
    gr.addColorStop(1, '#4e5080');
    g.fillStyle = gr;
    blob(g, cx, cy, r, seed, 8, 0.2, 0.8);
    g.fill();
    g.strokeStyle = 'rgba(30,30,70,.4)';
    g.lineWidth = 1.5;
    g.stroke();
    g.strokeStyle = 'rgba(40,40,90,.35)';
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(cx - r * 0.2, cy - r * 0.1);
    g.lineTo(cx + r * 0.1, cy + r * 0.2);
    g.lineTo(cx + r * 0.35, cy + r * 0.1);
    g.stroke();
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.beginPath();
    g.ellipse(cx - r * 0.35, cy - r * 0.35, r * 0.22, r * 0.1, -0.5, 0, 7);
    g.fill();
  }
  function drawGem(g, cx, cy, s, col, dark, glow = true) {
    if (glow) {
      const gl = g.createRadialGradient(cx, cy, 2, cx, cy, s * 2.4);
      gl.addColorStop(0, `${col}88`);
      gl.addColorStop(1, `${col}00`);
      g.fillStyle = gl;
      g.fillRect(cx - s * 2.5, cy - s * 2.5, s * 5, s * 5);
    }
    const P = [
      [0, -1],
      [0.9, -0.35],
      [0.55, 0.85],
      [-0.55, 0.85],
      [-0.9, -0.35],
    ].map(([a, b]) => [cx + a * s, cy + b * s]);
    const gr = g.createLinearGradient(cx - s, cy - s, cx + s, cy + s);
    gr.addColorStop(0, '#fff');
    gr.addColorStop(0.35, col);
    gr.addColorStop(1, dark);
    g.fillStyle = gr;
    g.beginPath();
    P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)';
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(cx - s * 0.9, cy - s * 0.35);
    g.lineTo(cx - s * 0.35, cy - s * 0.2);
    g.lineTo(cx, cy - s);
    g.moveTo(cx - s * 0.35, cy - s * 0.2);
    g.lineTo(cx + s * 0.35, cy - s * 0.2);
    g.lineTo(cx + s * 0.9, cy - s * 0.35);
    g.moveTo(cx + s * 0.35, cy - s * 0.2);
    g.lineTo(cx, cy - s);
    g.moveTo(cx - s * 0.35, cy - s * 0.2);
    g.lineTo(cx - s * 0.55, cy + s * 0.85);
    g.moveTo(cx + s * 0.35, cy - s * 0.2);
    g.lineTo(cx + s * 0.55, cy + s * 0.85);
    g.stroke();
    sparkle(g, cx + s * 0.6, cy - s * 0.8, s * 0.45);
  }
  function drawChest(g, cx, cy, s) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx, cy + s * 0.62, s * 1.1, s * 0.2, 0, 0, 7);
    g.fill();
    let gr = g.createLinearGradient(0, cy - s * 0.6, 0, cy + s * 0.6);
    gr.addColorStop(0, '#b37a4e');
    gr.addColorStop(1, '#6e4228');
    g.fillStyle = gr;
    g.beginPath();
    g.roundRect(cx - s, cy - s * 0.1, s * 2, s * 0.7, s * 0.12);
    g.fill();
    gr = g.createLinearGradient(0, cy - s * 0.7, 0, cy);
    gr.addColorStop(0, '#d09868');
    gr.addColorStop(1, '#8a5434');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(cx - s, cy - s * 0.05);
    g.lineTo(cx - s, cy - s * 0.35);
    g.quadraticCurveTo(cx, cy - s * 0.95, cx + s, cy - s * 0.35);
    g.lineTo(cx + s, cy - s * 0.05);
    g.closePath();
    g.fill();
    g.fillStyle = '#ffd04a';
    [-0.75, 0.75].forEach(k => g.fillRect(cx + k * s - s * 0.08, cy - s * 0.6, s * 0.16, s * 1.2));
    g.beginPath();
    g.roundRect(cx - s * 0.18, cy - s * 0.2, s * 0.36, s * 0.36, s * 0.06);
    g.fill();
    g.fillStyle = '#5a3010';
    g.beginPath();
    g.arc(cx, cy - s * 0.04, s * 0.06, 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.font = `800 ${s * 0.6}px "Baloo 2", sans-serif`;
    g.textAlign = 'center';
    g.fillText('?', cx, cy - s * 0.34);
  }
  function drawBarrel(g, cx, cy, s) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx, cy + s * 0.95, s * 0.8, s * 0.18, 0, 0, 7);
    g.fill();
    const gr = g.createLinearGradient(cx - s * 0.75, 0, cx + s * 0.75, 0);
    gr.addColorStop(0, '#8a1a2a');
    gr.addColorStop(0.35, '#ff5a6a');
    gr.addColorStop(1, '#7a1020');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(cx - s * 0.7, cy - s * 0.85);
    g.quadraticCurveTo(cx - s * 0.85, cy, cx - s * 0.7, cy + s * 0.85);
    g.lineTo(cx + s * 0.7, cy + s * 0.85);
    g.quadraticCurveTo(cx + s * 0.85, cy, cx + s * 0.7, cy - s * 0.85);
    g.closePath();
    g.fill();
    g.fillStyle = '#3a2a4a';
    [-0.6, 0.6].forEach(k => g.fillRect(cx - s * 0.8, cy + k * s - s * 0.07, s * 1.6, s * 0.14));
    g.fillStyle = '#fff3d0';
    g.font = `800 ${s * 0.55}px "Baloo 2", sans-serif`;
    g.textAlign = 'center';
    g.fillText('TNT', cx, cy + s * 0.2);
  }
  function drawMole(g, cx, cy, s, gem, step) {
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(cx, cy + s * 0.7, s, s * 0.18, 0, 0, 7);
    g.fill();
    const gr = g.createRadialGradient(cx - s * 0.3, cy - s * 0.3, 2, cx, cy, s * 1.1);
    gr.addColorStop(0, '#b89a8a');
    gr.addColorStop(1, '#6a4a48');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(cx, cy, s, s * 0.72, 0, 0, 7);
    g.fill();
    g.fillStyle = '#ffb0b8';
    g.beginPath();
    g.ellipse(cx + s * 0.95, cy + s * 0.05, s * 0.2, s * 0.16, 0, 0, 7);
    g.fill();
    g.fillStyle = '#2a1a2a';
    g.beginPath();
    g.arc(cx + s * 0.55, cy - s * 0.2, s * 0.09, 0, 7);
    g.fill();
    g.fillStyle = '#e8c8c0';
    const legs = step
      ? [
          [-0.55, 0.6],
          [0.45, 0.6],
        ]
      : [
          [-0.35, 0.64],
          [0.25, 0.64],
        ];
    legs.forEach(([a, b]) => {
      g.beginPath();
      g.ellipse(cx + a * s, cy + b * s, s * 0.2, s * 0.12, 0, 0, 7);
      g.fill();
    });
    if (gem) drawGem(g, cx + s * 0.1, cy - s * 0.95, s * 0.45, '#7ef0ff', '#2a6aa0', false);
  }
  const GEMC = ['#e8f6ff', '#5a7ab0'];
  // one cached sprite per kind / variant / scale; returns { c, ox, oy } in world units
  const spr = {};
  let sprK = 0;
  let sprMap = '';
  function item(kind, variant, k, map = 'night') {
    // one map's sprites at a time: a new scale or a new map drops the rest
    if (k !== sprK || map !== sprMap) {
      Object.keys(spr).forEach(x => delete spr[x]);
      sprK = k;
      sprMap = map;
    }
    const key = `${kind}|${variant}`;
    if (spr[key]) return spr[key];
    const K = M.KINDS[kind] || M.KINDS.r1;
    const half = K.r * 2.6 + 6;
    const c = mk(half * 2 * k, half * 2 * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    const cx = half;
    const cy = half;
    const seed = (variant + 1) * 97 + kind.length * 13;
    const T = themed(map) && window.HH_MAPS[map].items[kind];
    if (kind === 'g5') drawLode(g, cx, cy, K.r, seed, T);
    else if (kind === 'bad') drawCursed(g, cx, cy, K.r);
    else if (kind === 'fbox') {
      if (variant & 2) {
        g.translate(cx * 2, 0);
        g.scale(-1, 1);
      }
      drawWingChest(g, cx, cy, K.r, variant & 1);
    }
    else if (T) {
      // variant: bit0 = leg frame, bit1 = facing left (movers); still things use it for nothing
      if (K.move && variant & 2) {
        g.translate(cx * 2, 0);
        g.scale(-1, 1);
      }
      T(g, cx, cy, K.r, K.move ? variant & 1 : 0);
    } else if (K.gold) drawGold(g, cx, cy, K.r, seed);
    else if (kind === 'r1' || kind === 'r2') drawRock(g, cx, cy, K.r, seed);
    else if (kind === 'gem') drawGem(g, cx, cy, K.r * 1.3, ...(variant % 2 ? ['#ff8ad8', '#8a2a70'] : variant ? ['#7ef0ff', '#2a6aa0'] : GEMC));
    else if (kind === 'box') drawChest(g, cx, cy, K.r * 1.15);
    else if (kind === 'tnt') drawBarrel(g, cx, cy, K.r * 1.1);
    else if (kind === 'mole' || kind === 'mgem') {
      // variant: bit0 = leg frame, bit1 = facing left
      if (variant & 2) {
        g.translate(cx * 2, 0);
        g.scale(-1, 1);
      }
      drawMole(g, cx, cy, K.r * 1.15, kind === 'mgem', variant & 1);
    }
    spr[key] = { c, ox: half, oy: half };
    return spr[key];
  }

  // ------------------------------------------------------------ miners and winches
  function face(g, cx, cy, s, ci) {
    const col = COLORS[ci % COLORS.length];
    g.save();
    g.translate(cx, cy);
    g.scale(s, s);
    g.fillStyle = HAIR[ci % HAIR.length];
    g.beginPath();
    g.ellipse(0, 2, 17, 16, 0, 0, 7);
    g.fill();
    const sk = g.createRadialGradient(-4, 0, 2, 0, 2, 16);
    sk.addColorStop(0, '#ffe8d6');
    sk.addColorStop(1, '#f4c4a6');
    g.fillStyle = sk;
    g.beginPath();
    g.ellipse(0, 4, 14, 13, 0, 0, 7);
    g.fill();
    g.fillStyle = HAIR[ci % HAIR.length];
    g.beginPath();
    g.moveTo(-14, 0);
    g.quadraticCurveTo(-6, -2, -2, 4);
    g.quadraticCurveTo(2, -2, 6, 3);
    g.quadraticCurveTo(10, -2, 14, 0);
    g.lineTo(14, -6);
    g.lineTo(-14, -6);
    g.fill();
    g.fillStyle = '#2a1a3a';
    [-5.5, 5.5].forEach(ex => {
      g.beginPath();
      g.ellipse(ex, 6, 2.4, 3.2, 0, 0, 7);
      g.fill();
    });
    g.fillStyle = '#fff';
    [-4.8, 6.2].forEach(ex => {
      g.beginPath();
      g.arc(ex, 4.8, 1, 0, 7);
      g.fill();
    });
    g.fillStyle = 'rgba(255,120,140,.45)';
    [-9, 9].forEach(ex => {
      g.beginPath();
      g.ellipse(ex, 10, 2.6, 1.6, 0, 0, 7);
      g.fill();
    });
    g.strokeStyle = '#8a4a4a';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(0, 10, 2.2, 0.2, Math.PI - 0.2);
    g.stroke();
    const hg = g.createLinearGradient(0, -16, 0, 0);
    hg.addColorStop(0, '#fff');
    hg.addColorStop(0.25, col);
    hg.addColorStop(1, shade(col, -0.25));
    g.fillStyle = hg;
    g.beginPath();
    g.ellipse(0, -3, 16.5, 12, 0, Math.PI, 0);
    g.fill();
    g.fillStyle = shade(col, -0.3);
    g.beginPath();
    g.roundRect(-18, -4, 36, 4, 2);
    g.fill();
    g.fillStyle = '#fff6c8';
    g.beginPath();
    g.arc(0, -9, 3.6, 0, 7);
    g.fill();
    g.restore();
  }
  // a winch with its miner, centred on the pivot; frame 0/1 = crank up/down
  const rigC = {};
  let rigK = 0;
  function rig(ci, k, frame, cartId = 'wood', petId = 'none') {
    if (k !== rigK) {
      Object.keys(rigC).forEach(x => delete rigC[x]);
      rigK = k;
    }
    const key = `${ci}|${frame}|${cartId}|${petId}`;
    if (rigC[key]) return rigC[key];
    const w = 130;
    const h = 70;
    const c = mk(w * k, h * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    const px = 65; // the pivot
    const by = 22;
    const col = COLORS[ci % COLORS.length];
    g.fillStyle = 'rgba(0,0,0,.25)';
    g.beginPath();
    g.ellipse(px, 64, 34, 5, 0, 0, 7);
    g.fill();
    const L = window.HH_LOOKS;
    if (L) L.cart(g, px, by, cartId);
    else {
      const gr = g.createLinearGradient(0, by, 0, by + 34);
      gr.addColorStop(0, '#c08a5a');
      gr.addColorStop(1, '#7a4e30');
      g.fillStyle = gr;
      g.beginPath();
      g.roundRect(px - 28, by + 8, 56, 30, 8);
      g.fill();
    }
    g.fillStyle = col;
    g.beginPath();
    g.roundRect(px - 24, by + 30, 48, 5, 2.5);
    g.fill();
    g.fillStyle = '#4a3a6a';
    g.beginPath();
    g.roundRect(px - 12, by + 14, 24, 14, 5);
    g.fill();
    g.strokeStyle = '#d8c8a8';
    g.lineWidth = 1.3;
    for (let q = -8; q <= 8; q += 4) {
      g.beginPath();
      g.moveTo(px + q, by + 15);
      g.lineTo(px + q, by + 27);
      g.stroke();
    }
    const a = frame ? -0.9 : 0.6;
    g.strokeStyle = '#e8d8b8';
    g.lineWidth = 3;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(px + 28, by + 21);
    g.lineTo(px + 28 + Math.cos(a) * 12, by + 21 + Math.sin(a) * 12);
    g.stroke();
    face(g, px - 30, by + 6, 1.05, ci);
    g.fillStyle = '#f4c4a6';
    g.beginPath();
    g.arc(px + 28 + Math.cos(a) * 12, by + 21 + Math.sin(a) * 12, 3.2, 0, 7);
    g.fill();
    // the pulley wheel the rope runs over (at the pivot, world y = PY)
    g.fillStyle = '#d8c8a8';
    g.beginPath();
    g.arc(px, 54, 5, 0, 7);
    g.fill();
    g.fillStyle = '#4a3a6a';
    g.beginPath();
    g.arc(px, 54, 2, 0, 7);
    g.fill();
    // the pet sits on the winch and hops with the crank
    if (L && petId !== 'none') L.pet(g, px + 15, by + 1 - (frame ? 1.5 : 0), petId);
    rigC[key] = { c, ox: px, oy: 54, head: { x: px - 30, y: by - 8 } };
    return rigC[key];
  }
  const avUrls = {};
  function avatarUrl(ci) {
    if (avUrls[ci]) return avUrls[ci];
    const c = mk(88, 88);
    const g = c.getContext('2d');
    g.fillStyle = 'rgba(255,255,255,.08)';
    g.beginPath();
    g.arc(44, 44, 42, 0, 7);
    g.fill();
    face(g, 44, 52, 2.1, ci);
    avUrls[ci] = c.toDataURL();
    return avUrls[ci];
  }

  // ------------------------------------------------------------ per-frame bits (cheap strokes)
  function claw(g, x, y, ang, col, open, sk) {
    if (sk && sk !== 'std' && window.HH_LOOKS) return window.HH_LOOKS.claw(g, x, y, ang, col, open, sk);
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    g.fillStyle = col;
    g.beginPath();
    g.roundRect(-6, -7, 12, 10, 3);
    g.fill();
    g.strokeStyle = '#e8ecff';
    g.lineWidth = 3.6;
    g.lineCap = 'round';
    const o = open ? 0.9 : 0.4;
    g.beginPath();
    g.moveTo(-4, 1);
    g.quadraticCurveTo(-(10 + o * 6), 9, -(3 + o * 3), 19);
    g.moveTo(4, 1);
    g.quadraticCurveTo(10 + o * 6, 9, 3 + o * 3, 19);
    g.stroke();
    g.restore();
  }
  function dynamite(g, x, y, rot, t) {
    g.save();
    g.translate(x, y);
    g.rotate(rot);
    g.fillStyle = '#e0475f';
    g.beginPath();
    g.roundRect(-13, -5.5, 26, 11, 4);
    g.fill();
    g.fillStyle = '#fff3d0';
    g.fillRect(-4, -5.5, 3, 11);
    g.strokeStyle = '#d8c8a8';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(13, 0);
    g.quadraticCurveTo(19, -4, 21, -9);
    g.stroke();
    sparkle(g, 21, -9, 5 + Math.sin(t / 40) * 2, '#ffe28a');
    g.restore();
  }
  // a soft flash, cached once per scale
  let flashC = null;
  let flashK = 0;
  function flash(k) {
    if (flashC && flashK === k) return flashC;
    const R = 120;
    const c = mk(R * 2 * k, R * 2 * k);
    const g = c.getContext('2d');
    g.scale(k, k);
    const gr = g.createRadialGradient(R, R, 4, R, R, R);
    gr.addColorStop(0, 'rgba(255,250,210,1)');
    gr.addColorStop(0.3, 'rgba(255,190,90,.8)');
    gr.addColorStop(0.7, 'rgba(255,110,60,.25)');
    gr.addColorStop(1, 'rgba(255,90,60,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, R * 2, R * 2);
    flashC = c;
    flashK = k;
    return c;
  }

  // ------------------------------------------------------------ shop icons (DOM, cached data URLs)
  const icUrls = {};
  function iconUrl(kind) {
    if (icUrls[kind]) return icUrls[kind];
    const c = mk(144, 144);
    const g = c.getContext('2d');
    g.scale(2, 2);
    if (kind === 'tnt') {
      [
        [-8, 6, -0.25],
        [0, 0, 0],
        [8, 6, 0.25],
      ].forEach(([dx, dy, r]) => {
        g.save();
        g.translate(36 + dx, 40 + dy);
        g.rotate(r);
        const gr = g.createLinearGradient(-6, 0, 6, 0);
        gr.addColorStop(0, '#c02a3a');
        gr.addColorStop(0.4, '#ff8a8a');
        gr.addColorStop(1, '#a01a2a');
        g.fillStyle = gr;
        g.beginPath();
        g.roundRect(-6, -18, 12, 36, 4);
        g.fill();
        g.fillStyle = '#fff3d0';
        g.fillRect(-6, -4, 12, 4);
        g.restore();
      });
      g.strokeStyle = '#e8d8b8';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(36, 22);
      g.quadraticCurveTo(40, 12, 46, 10);
      g.stroke();
      sparkle(g, 47, 9, 6, '#ffe28a');
    } else if (kind === 'pw') {
      const gr = g.createRadialGradient(32, 40, 4, 36, 44, 22);
      gr.addColorStop(0, '#d8ffb8');
      gr.addColorStop(0.5, '#5fcf6a');
      gr.addColorStop(1, '#1f7a3a');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(36, 46, 18, 0, 7);
      g.fill();
      g.fillStyle = '#bfe8ff';
      g.beginPath();
      g.roundRect(30, 16, 12, 14, 3);
      g.fill();
      g.fillStyle = '#8a5434';
      g.beginPath();
      g.roundRect(28, 10, 16, 8, 3);
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.6)';
      g.beginPath();
      g.ellipse(29, 40, 4, 7, -0.4, 0, 7);
      g.fill();
      g.strokeStyle = '#fff';
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(31, 52);
      g.lineTo(36, 42);
      g.lineTo(41, 52);
      g.moveTo(36, 42);
      g.lineTo(36, 36);
      g.stroke();
    } else if (kind === 'luck') {
      [0, 1, 2, 3].forEach(q => {
        g.save();
        g.translate(36, 34);
        g.rotate((q * Math.PI) / 2 + 0.3);
        const gr = g.createRadialGradient(0, -10, 1, 0, -10, 12);
        gr.addColorStop(0, '#b8f5a0');
        gr.addColorStop(1, '#2f9a4a');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(0, 0);
        g.bezierCurveTo(-14, -6, -10, -22, 0, -14);
        g.bezierCurveTo(10, -22, 14, -6, 0, 0);
        g.fill();
        g.restore();
      });
      g.strokeStyle = '#2f7a3a';
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(36, 36);
      g.quadraticCurveTo(40, 52, 48, 60);
      g.stroke();
    } else if (kind === 'lens') {
      drawGem(g, 32, 38, 13, '#ff8ad8', '#8a2a70', false);
      g.strokeStyle = '#ffd04a';
      g.lineWidth = 5;
      g.beginPath();
      g.arc(36, 34, 17, 0, 7);
      g.stroke();
      g.fillStyle = 'rgba(190,230,255,.22)';
      g.beginPath();
      g.arc(36, 34, 15, 0, 7);
      g.fill();
      g.strokeStyle = '#8a5434';
      g.lineWidth = 7;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(49, 47);
      g.lineTo(60, 58);
      g.stroke();
    } else if (kind === 'mag') {
      const gr = g.createLinearGradient(10, 0, 62, 0);
      gr.addColorStop(0, '#ff6a7a');
      gr.addColorStop(1, '#c02a3a');
      g.strokeStyle = gr;
      g.lineWidth = 14;
      g.beginPath();
      g.arc(36, 34, 18, Math.PI, 0, true);
      g.moveTo(18, 34);
      g.lineTo(18, 16);
      g.moveTo(54, 34);
      g.lineTo(54, 16);
      g.stroke();
      g.fillStyle = '#e8ecff';
      g.fillRect(11, 8, 14, 9);
      g.fillRect(47, 8, 14, 9);
      sparkle(g, 14, 62, 5);
      sparkle(g, 60, 60, 4);
    } else if (kind === 'shield') {
      // a yellow hard hat with its lamp
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.beginPath();
      g.ellipse(36, 56, 26, 5, 0, 0, 7);
      g.fill();
      const gr = g.createLinearGradient(0, 18, 0, 50);
      gr.addColorStop(0, '#fff3a0');
      gr.addColorStop(0.4, '#ffc93a');
      gr.addColorStop(1, '#d88a10');
      g.fillStyle = gr;
      g.beginPath();
      g.ellipse(36, 46, 22, 26, 0, Math.PI, 0);
      g.fill();
      g.beginPath();
      g.roundRect(8, 44, 56, 8, 4);
      g.fill();
      g.fillStyle = '#e8a020';
      g.fillRect(33, 20, 6, 26);
      g.fillStyle = '#fff8d0';
      g.beginPath();
      g.arc(36, 34, 6, 0, 7);
      g.fill();
      sparkle(g, 56, 18, 6, '#fff');
    } else if (kind === 'ham') {
      // a pickaxe over a cracked rock
      drawRock(g, 40, 48, 16, 3);
      g.strokeStyle = '#8a5434';
      g.lineWidth = 6;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(20, 58);
      g.lineTo(44, 18);
      g.stroke();
      g.strokeStyle = '#c8d0e0';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(26, 12);
      g.quadraticCurveTo(44, 12, 60, 28);
      g.stroke();
      sparkle(g, 58, 44, 5, '#ffe28a');
    } else if (kind === 'slow') {
      // an hourglass with a sleepy z
      g.fillStyle = '#8a5434';
      g.beginPath();
      g.roundRect(18, 10, 36, 6, 3);
      g.roundRect(18, 56, 36, 6, 3);
      g.fill();
      g.fillStyle = 'rgba(190,230,255,.55)';
      g.beginPath();
      g.moveTo(22, 16);
      g.lineTo(50, 16);
      g.lineTo(38, 36);
      g.lineTo(50, 56);
      g.lineTo(22, 56);
      g.lineTo(34, 36);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffd04a';
      g.beginPath();
      g.moveTo(27, 22);
      g.lineTo(45, 22);
      g.lineTo(36, 34);
      g.fill();
      g.beginPath();
      g.moveTo(26, 55);
      g.lineTo(46, 55);
      g.lineTo(36, 46);
      g.fill();
      g.fillStyle = '#b8a8ff';
      g.font = '800 16px sans-serif';
      g.fillText('z', 54, 26);
      g.font = '800 11px sans-serif';
      g.fillText('z', 61, 16);
    } else if (kind === 'gold') drawGold(g, 36, 38, 20, 5);
    icUrls[kind] = c.toDataURL();
    return icUrls[kind];
  }

  window.HH_ART = { COLORS, shade, bg, item, rig, face, avatarUrl, claw, dynamite, flash, iconUrl, sparkle };
})();

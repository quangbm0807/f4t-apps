// Hook Havoc wardrobe: claws, ropes, winches, pets and catch effects (cosmetic only).
// Each item: id, n [en, vi], and how it is earned: p = price in coins, fb = feedback gift, b = badge id.
// The first item of every list is the free default.
(function () {
  const TAU = Math.PI * 2;
  const COS = {
    claw: [
      { id: 'std', n: ['Silver claw', 'Móc bạc'] },
      { id: 'crab', n: ['Crab pincer', 'Càng cua'], p: 250 },
      { id: 'robot', n: ['Robot hand', 'Tay robot'], p: 350 },
      { id: 'gold', n: ['Golden claw', 'Móc vàng'], p: 500 },
      { id: 'ice', n: ['Ice crystal', 'Móc pha lê'], p: 700 },
      { id: 'candy', n: ['Candy cane', 'Móc kẹo gậy'], fb: 1 },
      { id: 'bone', n: ['Bone claw', 'Móc xương'], b: 'mole' },
      { id: 'dragon', n: ['Dragon talon', 'Vuốt rồng'], b: 'champ5' },
    ],
    rope: [
      { id: 'std', n: ['Rope', 'Dây thừng'] },
      { id: 'chain', n: ['Iron chain', 'Xích sắt'], p: 200 },
      { id: 'vine', n: ['Flower vine', 'Dây hoa'], p: 300 },
      { id: 'lights', n: ['Fairy lights', 'Dây đèn nháy'], p: 350 },
      { id: 'gold', n: ['Gold chain', 'Xích vàng'], p: 600 },
      { id: 'rainbow', n: ['Rainbow', 'Cầu vồng'], fb: 1 },
      { id: 'neon', n: ['Neon', 'Dây neon'], b: 'round1k' },
    ],
    cart: [
      { id: 'wood', n: ['Wooden winch', 'Tời gỗ'] },
      { id: 'steel', n: ['Steel winch', 'Tời thép'], p: 250 },
      { id: 'xmas', n: ['Christmas winch', 'Tời Giáng sinh'], p: 300 },
      { id: 'tet', n: ['Tết winch', 'Tời ngày Tết'], p: 300 },
      { id: 'gold', n: ['Golden winch', 'Tời vàng'], p: 900 },
      { id: 'candy', n: ['Candy winch', 'Tời kẹo ngọt'], fb: 1 },
      { id: 'crystal', n: ['Crystal winch', 'Tời pha lê'], b: 'gem25' },
    ],
    pet: [
      { id: 'none', n: ['No pet', 'Không có'] },
      { id: 'chick', n: ['Chick', 'Gà con'], p: 200 },
      { id: 'dog', n: ['Puppy', 'Cún con'], p: 300 },
      { id: 'owl', n: ['Owl', 'Cú mèo'], p: 450 },
      { id: 'cat', n: ['Kitten', 'Mèo con'], fb: 1 },
      { id: 'ghost', n: ['Little ghost', 'Ma nhỏ'], fb: 1 },
      { id: 'mole', n: ['Mole buddy', 'Chuột chũi'], b: 'chest' },
      { id: 'dragon', n: ['Baby dragon', 'Rồng con'], b: 'g50' },
    ],
    fx: [
      { id: 'std', n: ['Sparkle', 'Lấp lánh'] },
      { id: 'coins', n: ['Coin shower', 'Mưa xu'], p: 200 },
      { id: 'stars', n: ['Stars', 'Ngôi sao'], p: 250 },
      { id: 'fire', n: ['Fireworks', 'Pháo hoa'], p: 500 },
      { id: 'hearts', n: ['Hearts', 'Trái tim'], fb: 1 },
      { id: 'confetti', n: ['Confetti', 'Pháo giấy'], b: 'tug10' },
    ],
  };
  const CATS = Object.keys(COS);
  const has = (cat, id) => !!COS[cat] && COS[cat].some(x => x.id === id);
  const def = cat => COS[cat][0].id;
  // bots dress up a little too, so a room with bots looks lively
  const BOT = [
    { claw: 'crab', rope: 'chain', cart: 'steel', pet: 'chick', fx: 'coins' },
    { claw: 'robot', rope: 'std', cart: 'wood', pet: 'dog', fx: 'stars' },
    { claw: 'std', rope: 'vine', cart: 'steel', pet: 'owl', fx: 'std' },
    { claw: 'gold', rope: 'chain', cart: 'wood', pet: 'none', fx: 'coins' },
    { claw: 'crab', rope: 'lights', cart: 'steel', pet: 'chick', fx: 'stars' },
    { claw: 'robot', rope: 'std', cart: 'wood', pet: 'dog', fx: 'std' },
  ];

  const lin = (g, x0, y0, x1, y1, stops) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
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
  function eye(g, x, y, s) {
    circ(g, x, y, 1.6 * s, '#2a1a3a');
    circ(g, x + 0.5 * s, y - 0.6 * s, 0.6 * s, '#fff');
  }
  function heart(g, x, y, s, col) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x, y + s * 0.9);
    g.bezierCurveTo(x - s * 1.3, y, x - s * 0.7, y - s, x, y - s * 0.35);
    g.bezierCurveTo(x + s * 0.7, y - s, x + s * 1.3, y, x, y + s * 0.9);
    g.fill();
  }
  function star(g, x, y, r, col) {
    g.fillStyle = col;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const q = i % 2 ? r * 0.45 : r;
      g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
    }
    g.fill();
  }

  // ------------------------------------------------------------ claws (drawn every frame: cheap strokes)
  // in the claw's own frame: body at 0,0, tines hang down to y ≈ 19; o = how open (0.4 closed … 0.9 open)
  function tines(g, o, col, w) {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(-4, 1);
    g.quadraticCurveTo(-(10 + o * 6), 9, -(3 + o * 3), 19);
    g.moveTo(4, 1);
    g.quadraticCurveTo(10 + o * 6, 9, 3 + o * 3, 19);
    g.stroke();
  }
  const CLAW = {
    std(g, o, col) {
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(-6, -7, 12, 10, 3);
      g.fill();
      tines(g, o, '#e8ecff', 3.6);
    },
    gold(g, o, col) {
      g.fillStyle = col;
      g.beginPath();
      g.roundRect(-6, -7, 12, 10, 3);
      g.fill();
      tines(g, o, '#a8700e', 4.6);
      tines(g, o, '#ffd04a', 3);
      circ(g, 0, -2, 2, '#fff3b0');
    },
    ice(g, o, col) {
      g.fillStyle = '#bff4ff';
      g.beginPath();
      g.moveTo(0, -9);
      g.lineTo(7, -2);
      g.lineTo(0, 4);
      g.lineTo(-7, -2);
      g.fill();
      tines(g, o, '#7ae0ff', 4);
      tines(g, o, '#e8fbff', 2);
    },
    candy(g, o) {
      g.fillStyle = '#ff8ac8';
      g.beginPath();
      g.roundRect(-6, -7, 12, 10, 4);
      g.fill();
      tines(g, o, '#fff', 4);
      g.setLineDash([3, 3]);
      tines(g, o, '#e8303a', 4);
      g.setLineDash([]);
    },
    bone(g, o) {
      g.fillStyle = '#e8dcc0';
      g.beginPath();
      g.roundRect(-6, -7, 12, 10, 5);
      g.fill();
      tines(g, o, '#f4ead6', 4.4);
      [-1, 1].forEach(d => circ(g, d * (3 + o * 3), 19, 2.8, '#f4ead6'));
    },
    crab(g, o) {
      g.fillStyle = '#e8503a';
      g.beginPath();
      g.roundRect(-6, -7, 12, 9, 4);
      g.fill();
      [-1, 1].forEach(d => {
        g.save();
        g.scale(d, 1);
        g.rotate(-(o - 0.4) * 0.6);
        g.fillStyle = '#ff6a4a';
        g.beginPath();
        g.moveTo(2, 0);
        g.quadraticCurveTo(14, 4, 9, 20);
        g.quadraticCurveTo(7, 12, 3, 9);
        g.closePath();
        g.fill();
        circ(g, 7, 6, 1.2, '#ffd0c0');
        g.restore();
      });
    },
    robot(g, o) {
      g.fillStyle = '#9aa4c8';
      g.fillRect(-7, -8, 14, 10);
      circ(g, 0, -3, 2, '#5affd8');
      [-1, 1].forEach(d => {
        const x1 = d * (8 + o * 5);
        const x2 = d * (3 + o * 3);
        g.strokeStyle = '#cfd6f0';
        g.lineWidth = 3.4;
        g.lineCap = 'square';
        g.beginPath();
        g.moveTo(d * 4, 1);
        g.lineTo(x1, 9);
        g.lineTo(x2, 18);
        g.stroke();
        circ(g, x1, 9, 2.2, '#5a6488');
      });
    },
    dragon(g, o) {
      g.fillStyle = '#3fae6a';
      g.beginPath();
      g.roundRect(-7, -8, 14, 11, 4);
      g.fill();
      g.fillStyle = '#2a8a4a';
      [-3, 1].forEach(x => g.fillRect(x, -6, 2, 7));
      [-1, 0, 1].forEach(d => {
        const tx = d * (6 + o * 6);
        g.fillStyle = '#2a1a3a';
        g.beginPath();
        g.moveTo(d * 3 - 2, 1);
        g.quadraticCurveTo(tx * 1.4, 10, tx, 20);
        g.quadraticCurveTo(tx * 0.7 + 1, 10, d * 3 + 2, 1);
        g.fill();
      });
    },
  };
  function claw(g, x, y, ang, col, open, sk) {
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    (CLAW[sk] || CLAW.std)(g, open ? 0.9 : 0.4, col);
    g.restore();
  }

  // ------------------------------------------------------------ ropes (also per frame)
  const BULB = ['#ff5a5a', '#ffd04a', '#5ab4ff', '#5aff8a'];
  function rope(g, x0, y0, x1, y1, col, sk, t, lite) {
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    const ux = (x1 - x0) / L;
    const uy = (y1 - y0) / L;
    const seg = (c, w) => {
      g.strokeStyle = c;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(x0, y0);
      g.lineTo(x1, y1);
      g.stroke();
    };
    seg('rgba(0,0,0,.35)', 4);
    if (sk === 'chain' || sk === 'gold') {
      const a = sk === 'gold' ? ['#ffd04a', '#a8700e'] : ['#d8dcef', '#6a7090'];
      g.lineCap = 'butt';
      g.setLineDash([5, 3]);
      seg(a[1], 3.6);
      seg(a[0], 2.4);
      g.setLineDash([]);
    } else if (sk === 'rainbow') {
      seg(lin(g, x0, y0, x1, y1, ['#ff5a5a', '#ffb04a', '#ffe84a', '#5aff8a', '#5ab4ff', '#b08aff']), 3.2);
    } else if (sk === 'neon') {
      if (!lite) {
        g.shadowColor = '#5affff';
        g.shadowBlur = 8;
      }
      seg('#aaffff', 2.6);
      g.shadowBlur = 0;
    } else if (sk === 'vine' || sk === 'lights') {
      seg(sk === 'vine' ? '#3f9a4a' : '#2a3a2a', sk === 'vine' ? 2.6 : 1.6);
      const step = sk === 'vine' ? 24 : 20;
      for (let d = 14, i = 0; d < L - 6; d += step, i++) {
        const px = x0 + ux * d;
        const py = y0 + uy * d;
        if (sk === 'vine') {
          const side = i % 2 ? 1 : -1;
          ell(g, px - uy * 4 * side, py + ux * 4 * side, 4, 2.2, '#5ac85a', Math.atan2(uy, ux) + side * 0.6);
          if (i % 3 === 0) circ(g, px + uy * 3 * side, py - ux * 3 * side, 2.6, '#ff8ac8');
        } else {
          const on = lite || (Math.floor(t / 300) + i) % 3;
          circ(g, px, py, 2.8, on ? BULB[i % 4] : '#5a5a6a');
        }
      }
    } else seg(col, 2.2);
  }

  // ------------------------------------------------------------ winch bodies (baked into the cached rig)
  // box: px-28 … px+28, y by+8 … by+38
  const CART = {
    wood: ['#c08a5a', '#7a4e30'],
    steel: ['#d0d8e8', '#6a7490'],
    gold: ['#ffe68a', '#c08a1a'],
    candy: ['#ffc0e0', '#e05a9a'],
    xmas: ['#4ab06a', '#1f5a3a'],
    tet: ['#e8404a', '#8a1420'],
    crystal: ['#d8f4ff', '#5a7ab0'],
  };
  function cart(g, px, by, sk) {
    const c = CART[sk] || CART.wood;
    g.fillStyle = lin(g, 0, by, 0, by + 34, c);
    g.beginPath();
    g.roundRect(px - 28, by + 8, 56, 30, 8);
    g.fill();
    if (sk === 'steel') [-22, 22].forEach(dx => [14, 32].forEach(dy => circ(g, px + dx, by + dy, 1.6, '#4a5470')));
    else if (sk === 'gold') {
      g.fillStyle = 'rgba(255,255,255,.5)';
      g.fillRect(px - 24, by + 11, 48, 2);
      star(g, px + 20, by + 14, 3.5, '#fff8d0');
    } else if (sk === 'candy') {
      g.save();
      g.beginPath();
      g.roundRect(px - 28, by + 8, 56, 30, 8);
      g.clip();
      g.strokeStyle = 'rgba(255,255,255,.7)';
      g.lineWidth = 4;
      for (let x = -40; x < 40; x += 12) {
        g.beginPath();
        g.moveTo(px + x, by + 40);
        g.lineTo(px + x + 20, by + 6);
        g.stroke();
      }
      g.restore();
    } else if (sk === 'xmas') {
      g.fillStyle = '#fff';
      g.beginPath();
      g.roundRect(px - 30, by + 5, 60, 7, 4);
      g.fill();
      ['#ff5a5a', '#ffd04a', '#5ab4ff', '#ff5a5a', '#5aff8a'].forEach((col, i) => circ(g, px - 22 + i * 11, by + 15, 1.8, col));
    } else if (sk === 'tet') {
      g.fillStyle = '#ffd04a';
      g.fillRect(px - 28, by + 11, 56, 2);
      g.save();
      g.translate(px - 20, by + 24);
      g.rotate(Math.PI / 4);
      g.fillRect(-3.5, -3.5, 7, 7);
      g.restore();
    } else if (sk === 'crystal') {
      g.fillStyle = 'rgba(255,255,255,.6)';
      [[-20, 14], [18, 30], [22, 13]].forEach(([dx, dy]) => {
        g.beginPath();
        g.moveTo(px + dx, by + dy - 4);
        g.lineTo(px + dx + 3, by + dy);
        g.lineTo(px + dx, by + dy + 4);
        g.lineTo(px + dx - 3, by + dy);
        g.fill();
      });
    }
  }

  // ------------------------------------------------------------ pets (sit on the winch, bob with the crank)
  const PET = {
    chick(g, x, y) {
      ell(g, x, y, 7, 6.5, '#ffe04a');
      circ(g, x + 3, y - 5, 4.5, '#ffe04a');
      eye(g, x + 4.5, y - 6, 0.8);
      g.fillStyle = '#ff9a2a';
      g.beginPath();
      g.moveTo(x + 7, y - 5);
      g.lineTo(x + 10.5, y - 4);
      g.lineTo(x + 7, y - 3);
      g.fill();
      ell(g, x - 3, y, 3, 2, '#ffc82a', 0.4);
    },
    dog(g, x, y) {
      ell(g, x, y + 1, 7.5, 5.5, '#c8905a');
      circ(g, x + 3, y - 5, 5, '#d8a06a');
      ell(g, x - 0.5, y - 4.5, 2, 4, '#8a5a34', 0.3);
      ell(g, x + 7, y - 4.5, 2, 4, '#8a5a34', -0.3);
      eye(g, x + 4.5, y - 6, 0.8);
      circ(g, x + 6.8, y - 3.6, 1.2, '#2a1a1a');
      g.strokeStyle = '#c8905a';
      g.lineWidth = 2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - 7, y);
      g.lineTo(x - 10, y - 5);
      g.stroke();
    },
    owl(g, x, y) {
      ell(g, x, y - 1, 7, 8.5, '#8a6a9a');
      ell(g, x, y + 1, 4.5, 5.5, '#c8b0d8');
      [-1, 1].forEach(d => {
        circ(g, x + d * 3, y - 5, 3.2, '#fff');
        circ(g, x + d * 3, y - 5, 1.6, '#2a1a3a');
        g.fillStyle = '#8a6a9a';
        g.beginPath();
        g.moveTo(x + d * 3, y - 9);
        g.lineTo(x + d * 6, y - 12);
        g.lineTo(x + d * 6, y - 8);
        g.fill();
      });
      g.fillStyle = '#ffb040';
      g.beginPath();
      g.moveTo(x - 1.2, y - 3);
      g.lineTo(x + 1.2, y - 3);
      g.lineTo(x, y - 1);
      g.fill();
    },
    cat(g, x, y) {
      ell(g, x - 1, y + 1, 7, 5, '#9aa0b8');
      circ(g, x + 3, y - 5, 5, '#b0b6c8');
      [-1, 1].forEach(d => {
        g.fillStyle = '#b0b6c8';
        g.beginPath();
        g.moveTo(x + 3 + d * 1.5, y - 8);
        g.lineTo(x + 3 + d * 4.5, y - 12.5);
        g.lineTo(x + 3 + d * 5, y - 6);
        g.fill();
      });
      eye(g, x + 1.5, y - 5.5, 0.7);
      eye(g, x + 5, y - 5.5, 0.7);
      circ(g, x + 3.3, y - 3.2, 0.9, '#ff8aa8');
      g.strokeStyle = '#9aa0b8';
      g.lineWidth = 2.2;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(x - 7, y + 2);
      g.quadraticCurveTo(x - 12, y - 2, x - 9, y - 7);
      g.stroke();
    },
    ghost(g, x, y) {
      g.globalAlpha = 0.85;
      g.fillStyle = '#f4f6ff';
      g.beginPath();
      g.arc(x, y - 4, 7, Math.PI, 0);
      g.lineTo(x + 7, y + 5);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(x + 5.25 - i * 3.5, y + 8, x + 3.5 - i * 3.5, y + 5);
      g.closePath();
      g.fill();
      g.globalAlpha = 1;
      eye(g, x - 2.2, y - 4, 0.8);
      eye(g, x + 2.2, y - 4, 0.8);
      ell(g, x, y - 0.5, 1.4, 1.8, '#3a2a4a');
    },
    mole(g, x, y) {
      ell(g, x, y, 7.5, 6, '#7a5a4a');
      circ(g, x + 4, y - 3, 4.5, '#8a6a5a');
      circ(g, x + 8, y - 2, 1.8, '#ff8aa8');
      eye(g, x + 4.5, y - 4.5, 0.7);
      g.strokeStyle = '#2a1a1a';
      g.lineWidth = 0.8;
      g.beginPath();
      g.arc(x + 3, y - 4.5, 2, 0, TAU);
      g.arc(x + 6.5, y - 4.5, 2, 0, TAU);
      g.stroke();
    },
    dragon(g, x, y) {
      g.fillStyle = '#7ad89a';
      g.beginPath();
      g.moveTo(x - 3, y - 2);
      g.lineTo(x - 10, y - 9);
      g.lineTo(x - 6, y + 1);
      g.fill();
      ell(g, x, y + 1, 7, 5.5, '#3fae6a');
      circ(g, x + 4, y - 5, 4.8, '#4abf7a');
      g.fillStyle = '#ffd04a';
      [[2, -9], [6, -9]].forEach(([dx, dy]) => {
        g.beginPath();
        g.moveTo(x + dx - 1, y + dy + 1);
        g.lineTo(x + dx, y + dy - 3);
        g.lineTo(x + dx + 1, y + dy + 1);
        g.fill();
      });
      eye(g, x + 5, y - 5.5, 0.75);
      ell(g, x + 1, y + 2, 3, 3, '#c8f0a0');
    },
  };
  function pet(g, x, y, sk) {
    if (PET[sk]) PET[sk](g, x, y);
  }

  // ------------------------------------------------------------ catch effects: particles at the winch
  const FX = {
    std: null,
    coins: { sh: 'coin', c: ['#ffd04a', '#ffe88a', '#e8a820'], n: 10, up: 220 },
    stars: { sh: 'star', c: ['#ffe84a', '#fff', '#ffb04a'], n: 9, up: 200 },
    fire: { sh: 'dot', c: ['#ff5a5a', '#ffd04a', '#5ab4ff', '#c88aff', '#5aff8a'], n: 18, up: 0, burst: 1 },
    hearts: { sh: 'heart', c: ['#ff6aa8', '#ff9ac8', '#ff3a7a'], n: 9, up: 180 },
    confetti: { sh: 'rect', c: ['#ff5a5a', '#ffd04a', '#5ab4ff', '#5aff8a', '#c88aff'], n: 16, up: 240 },
  };
  function part(g, sh, x, y, s, c, rot) {
    if (sh === 'coin') {
      ell(g, x, y, s * Math.abs(Math.cos(rot)) + 0.6, s, c);
    } else if (sh === 'star') star(g, x, y, s * 1.3, c);
    else if (sh === 'heart') heart(g, x, y, s, c);
    else if (sh === 'rect') {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.fillStyle = c;
      g.fillRect(-s, -s * 0.45, s * 2, s * 0.9);
      g.restore();
    } else circ(g, x, y, s * 0.8, c);
  }

  // ------------------------------------------------------------ previews for the wardrobe (cached data URLs)
  const urls = {};
  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  function preview(cat, id, ci) {
    const key = `${cat}|${id}|${ci}`;
    if (urls[key]) return urls[key];
    const A = window.HH_ART;
    const c = mk(144, 144);
    const g = c.getContext('2d');
    g.scale(2, 2);
    const col = A.COLORS[ci % A.COLORS.length];
    if (cat === 'claw') {
      rope(g, 36, 0, 36, 26, col, 'std', 0, true);
      g.save();
      g.translate(36, 30);
      g.scale(1.7, 1.7);
      (CLAW[id] || CLAW.std)(g, 0.9, col);
      g.restore();
    } else if (cat === 'rope') {
      rope(g, 14, 4, 52, 56, col, id, 600, true);
      claw(g, 52, 56, -0.6, col, true, 'std');
    } else if (cat === 'cart') {
      g.save();
      g.translate(-1, 4);
      g.scale(1.15, 1.15);
      cart(g, 32, 12, id);
      g.fillStyle = '#4a3a6a';
      g.beginPath();
      g.roundRect(20, 26, 24, 14, 5);
      g.fill();
      g.restore();
    } else if (cat === 'pet') {
      if (id === 'none') {
        g.strokeStyle = 'rgba(255,255,255,.35)';
        g.lineWidth = 3;
        g.beginPath();
        g.arc(36, 36, 14, 0, TAU);
        g.moveTo(26, 46);
        g.lineTo(46, 26);
        g.stroke();
      } else {
        g.save();
        g.translate(36, 40);
        g.scale(2.6, 2.6);
        pet(g, 0, 0, id);
        g.restore();
      }
    } else if (cat === 'fx') {
      const F = FX[id];
      g.fillStyle = '#ffd04a';
      g.beginPath();
      g.ellipse(36, 52, 13, 9, 0, 0, TAU);
      g.fill();
      if (!F) {
        [[20, 22, 6], [50, 18, 8], [56, 40, 5], [16, 44, 4]].forEach(([x, y, r]) => {
          g.fillStyle = '#fff';
          g.beginPath();
          g.moveTo(x, y - r);
          g.quadraticCurveTo(x, y, x + r, y);
          g.quadraticCurveTo(x, y, x, y + r);
          g.quadraticCurveTo(x, y, x - r, y);
          g.quadraticCurveTo(x, y, x, y - r);
          g.fill();
        });
      } else
        for (let i = 0; i < 9; i++) {
          const a = -Math.PI / 2 + (i - 4) * 0.32;
          const d = 18 + (i % 3) * 7;
          part(g, F.sh, 36 + Math.cos(a) * d, 46 + Math.sin(a) * d, 4.5, F.c[i % F.c.length], i);
        }
    }
    urls[key] = c.toDataURL();
    return urls[key];
  }

  window.HH_LOOKS = { COS, CATS, BOT, has, def, claw, rope, cart, pet, FX, part, preview };
})();

// Pixel Farm, what comes and goes: weather, falling stars, the travelling merchant and the chick chase.
// The rules live in rules.js; this file paints them and opens their windows. app.js calls the few functions at the bottom.
(function () {
  const TEXT = {
    en: {
      'w.clear': 'Clear', 'w.sun': 'Golden sun', 'w.rain': 'Rain', 'w.snow': 'Snow', 'w.wind': 'Breeze', 'w.rainbow': 'Rainbow',
      'w.clear.d': 'A quiet day on the farm', 'w.sun.d': 'Crops grow 25% faster', 'w.rain.d': 'Waters every plant for you', 'w.snow.d': 'Melts and waters every plant', 'w.wind.d': 'Animals work 25% faster', 'w.rainbow.d': 'Every harvest gives 1 more',
      'sky.t': 'Weather and events', 'sky.now': 'now', 'sky.left': '{t} left', 'sky.in': 'in {t}', 'sky.star': 'Night of falling stars', 'sky.star.d': 'Tap a fallen star: +{n} coins · {a}/{b} today',
      'cart.t': 'Travelling merchant', 'cart.d': 'Pays double for three things', 'cart.go': 'Trade', 'cart.p': 'Leaves in {t}. Pays double today for:', 'cart.none': 'You have none', 'cart.got': 'Bought, thank you!', 'cart.sell': 'Sell {n} · {c} 🪙', 'cart.in': 'A merchant has come to your farm!', 'cart.gone': 'The merchant has moved on.',
      'hunt.t': 'Chicks on the run!', 'hunt.d': '{n} chicks slipped out of the basket. Tap them all within {s} seconds!', 'hunt.left': '{a} of {b} games left today', 'hunt.go': 'Catch them!', 'hunt.end': '{a} of {b} chicks are back', 'hunt.all': 'All chicks are back!', 'hunt.again': 'Again', 'hunt.no': 'The chicks are asleep. Come back tomorrow!',
      't.stars': 'Your pockets are full of stars. More tomorrow!', 'back.rain': 'rain ×{n}',
      help: 'Tap the clock for the weather: rain waters the field, sun and wind speed things up, a rainbow makes harvests bigger. Look out for the merchant, falling stars and the basket of chicks.',
    },
    vi: {
      'w.clear': 'Trời quang', 'w.sun': 'Nắng vàng', 'w.rain': 'Mưa', 'w.snow': 'Tuyết', 'w.wind': 'Gió mát', 'w.rainbow': 'Cầu vồng',
      'w.clear.d': 'Một ngày yên ả', 'w.sun.d': 'Cây lớn nhanh hơn 25%', 'w.rain.d': 'Tưới hết cây giúp bạn', 'w.snow.d': 'Tuyết tan, tưới hết cây', 'w.wind.d': 'Vật nuôi làm nhanh hơn 25%', 'w.rainbow.d': 'Mỗi lần thu hoạch thêm 1',
      'sky.t': 'Thời tiết và sự kiện', 'sky.now': 'bây giờ', 'sky.left': 'còn {t}', 'sky.in': 'sau {t}', 'sky.star': 'Đêm sao rơi', 'sky.star.d': 'Chạm sao rơi: +{n} xu · hôm nay {a}/{b}',
      'cart.t': 'Thương nhân ghé chơi', 'cart.d': 'Mua ba món giá gấp đôi', 'cart.go': 'Xem hàng', 'cart.p': 'Đi sau {t}. Hôm nay mua giá gấp đôi:', 'cart.none': 'Kho chưa có', 'cart.got': 'Mua đủ rồi, cảm ơn nhé!', 'cart.sell': 'Bán {n} · {c} 🪙', 'cart.in': 'Có thương nhân ghé nông trại!', 'cart.gone': 'Thương nhân đi mất rồi.',
      'hunt.t': 'Gà con sổng chuồng!', 'hunt.d': '{n} chú gà con vừa trốn khỏi giỏ. Chạm bắt hết trong {s} giây!', 'hunt.left': 'Hôm nay còn {a}/{b} lượt', 'hunt.go': 'Bắt thôi!', 'hunt.end': 'Bắt được {a}/{b} chú gà con', 'hunt.all': 'Bắt đủ cả đàn!', 'hunt.again': 'Chơi lại', 'hunt.no': 'Gà con ngủ rồi. Mai chơi tiếp nhé!',
      't.stars': 'Túi đầy sao rồi. Mai nhặt tiếp nhé!', 'back.rain': 'mưa ×{n}',
      help: 'Chạm đồng hồ để xem thời tiết: mưa tưới cây giúp bạn, nắng và gió làm mọi thứ nhanh hơn, cầu vồng cho thu hoạch nhiều hơn. Để ý thương nhân, sao rơi và giỏ gà con nhé.',
    },
  };
  Object.keys(TEXT).forEach(l => {
    const { help, ...rest } = TEXT[l];
    Object.assign(window.FM_I18N[l], rest);
    window.FM_I18N[l]['help.b'].push(help);
  });
  const ICON = { clear: '🌤️', sun: '🌞', rain: '🌧️', snow: '🌨️', wind: '🍃', rainbow: '🌈' };
  const CART = [4.1, 7.6];
  const NEST = [5.2, 4.6];
  const TAU = Math.PI * 2;

  // app = the living pieces of app.js (getters, so nothing here is ever stale)
  function create(app) {
    const { K, R, A, tr, name, img, button, X, cam, PERF, calm } = app;
    const { $, el } = K;
    const hud = el('div', 'p');
    hud.id = 'hunt';
    hud.hidden = true;
    document.body.append(hud);
    const cl = $('#clock');
    cl.setAttribute('role', 'button');
    cl.tabIndex = 0;
    const look = () => (K.sound.click(), app.modal('sky'));
    cl.onclick = look;
    cl.onkeydown = e => e.key === 'Enter' && look();

    // ---------------------------------------------------------------- pictures, painted once per size
    const kept = new Map();
    let keptK = 0;
    function spr(id, w, h, fn) {
      if (keptK !== app.sk) {
        kept.clear();
        keptK = app.sk;
      }
      let c = kept.get(id);
      if (!c) {
        c = A.mk(w * keptK, h * keptK);
        const g = c.getContext('2d');
        g.scale(keptK, keptK);
        fn(g);
        kept.set(id, c);
      }
      return c;
    }
    const { ell, rr, poly, path } = A;
    const cart = () => spr('cart', 130, 120, g => {
      g.translate(65, 100);
      ell(g, 0, 2, 52, 13, 'rgba(60,50,40,.22)');
      ell(g, -30, -8, 13, 13, '#6b4226');
      ell(g, -30, -8, 8.5, 8.5, '#c98d4f');
      rr(g, -46, -40, 92, 30, 6, '#b5733f');
      rr(g, -46, -40, 92, 7, 3, '#d29455');
      for (const x of [-26, 0, 26]) rr(g, x - 1, -33, 2, 22, 1, '#94592c');
      ell(g, 26, -6, 14, 14, '#6b4226');
      ell(g, 26, -6, 9, 9, '#c98d4f');
      ell(g, 26, -6, 3, 3, '#6b4226');
      ell(g, -26, -44, 9, 8, '#f08a3c');
      ell(g, -9, -45, 9, 8, '#e2574c');
      ell(g, 8, -44, 9, 8, '#8fc95a');
      ell(g, 26, -45, 9, 8, '#ffd34d');
      rr(g, -43, -84, 4, 46, 2, '#94592c');
      rr(g, 39, -84, 4, 46, 2, '#94592c');
      for (let i = 0; i < 6; i++) {
        const x = -54 + i * 18;
        const c = i & 1 ? '#fff6e0' : '#e2574c';
        poly(g, c, [x + 4, -98], [x + 20, -98], [x + 18, -80], [x, -80]);
        ell(g, x + 9, -80, 9, 6, c);
      }
    });
    const nest = full => spr('nest' + full, 60, 56, g => {
      g.translate(30, 44);
      ell(g, 0, 2, 24, 8, 'rgba(60,50,40,.22)');
      ell(g, 0, -14, 20, 8, '#94592c');
      if (full) for (const [x, y] of [[-9, -19], [8, -19], [0, -23]]) chickHead(g, x, y);
      path(g, 'M-21 -14Q0 -4 21 -14L15 2Q0 8 -15 2Z', '#c98d4f');
      for (const y of [-7, -1]) rr(g, -16, y, 32, 1.8, 1, '#94592c');
    });
    function chickHead(g, x, y) {
      ell(g, x, y, 8, 7.5, '#ffd84a');
      ell(g, x - 2.5, y - 1, 1.2, 1.5, '#4a3020');
      ell(g, x + 2.5, y - 1, 1.2, 1.5, '#4a3020');
      poly(g, '#f08a3c', [x - 2, y + 1], [x + 2, y + 1], [x, y + 4]);
    }
    const chick = step => spr('chick' + step, 48, 48, g => {
      g.translate(24, 40);
      ell(g, 0, 1, 13, 4.5, 'rgba(50,40,30,.28)');
      rr(g, -5 + step * 2, -5, 2.4, 6, 1, '#f08a3c');
      rr(g, 3 - step * 2, -5, 2.4, 6, 1, '#f08a3c');
      ell(g, 0, -12, 13.5, 11.5, '#e0a92c');
      ell(g, 0, -13, 12.5, 10.5, '#ffd84a');
      ell(g, 7, -24, 9.5, 9, '#ffe06a');
      ell(g, -4, -13, 6.5, 5, '#f4c235', -0.3);
      ell(g, 10, -26, 1.7, 2.1, '#4a3020');
      poly(g, '#f08a3c', [15, -25], [21, -22.5], [15, -20.5]);
      path(g, 'M4 -33Q3 -38 7 -38Q6 -35 8 -33Z', '#e0a92c');
    });
    const starPic = () => spr('star', 64, 64, g => {
      g.translate(32, 32);
      const r = g.createRadialGradient(0, 0, 2, 0, 0, 31);
      r.addColorStop(0, 'rgba(255,240,150,.95)');
      r.addColorStop(1, 'rgba(255,220,90,0)');
      g.fillStyle = r;
      g.fillRect(-32, -32, 64, 64);
      const p = [];
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, l = i & 1 ? 6.5 : 14;
        p.push([Math.cos(a) * l, Math.sin(a) * l]);
      }
      g.lineJoin = 'round';
      g.lineWidth = 4;
      g.strokeStyle = '#e2912a';
      poly(g, '#e2912a', ...p);
      g.stroke();
      poly(g, '#ffe36b', ...p);
    });
    const seller = [0, 3].map(pose => ({ shirt: '#a86ac0', hair: '#5a3a28', band: '#e2574c', pose }));

    // ---------------------------------------------------------------- the sky, over the whole frame
    let beams = null;
    let bow = null;
    function sunPic() {
      if (beams) return beams;
      beams = A.mk(256, 192);
      const g = beams.getContext('2d');
      const l = g.createLinearGradient(0, 0, 200, 192);
      l.addColorStop(0, 'rgba(255,210,80,.27)');
      l.addColorStop(1, 'rgba(255,190,80,.07)');
      g.fillStyle = l;
      g.fillRect(0, 0, 256, 192);
      for (const [a, b, o] of [[20, 62, 0.3], [84, 112, 0.22], [140, 190, 0.26]]) {
        const s = g.createLinearGradient(0, 0, 0, 192);
        s.addColorStop(0, `rgba(255,250,210,${o})`);
        s.addColorStop(1, 'rgba(255,250,210,0)');
        poly(g, s, [a * 0.4, 0], [b * 0.4, 0], [b * 1.3, 192], [a * 1.3, 192]);
      }
      return beams;
    }
    function bowPic() {
      if (bow) return bow;
      bow = A.mk(720, 330);
      const g = bow.getContext('2d');
      g.lineWidth = 11;
      ['#f2606a', '#f79a4b', '#ffe06b', '#86d66e', '#62b9f0', '#a98be8'].forEach((c, i) => {
        g.strokeStyle = c;
        g.beginPath();
        g.arc(360, 350, 330 - i * 10, Math.PI, TAU);
        g.stroke();
      });
      g.globalCompositeOperation = 'destination-in';
      const f = g.createLinearGradient(0, 0, 0, 330);
      f.addColorStop(0, 'rgba(0,0,0,.62)');
      f.addColorStop(0.55, 'rgba(0,0,0,.42)');
      f.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = f;
      g.fillRect(0, 0, 720, 330);
      return bow;
    }
    const seed = Array.from({ length: 100 }, (_, i) => [((i * 0.61803) % 1), ((i * 0.41421 + 0.13) % 1), 0.7 + ((i * 0.7321) % 1) * 0.6]);
    const LEAF = [['#ff9fbd', '#ffd0de'], ['#6cbf4a', '#a9dc6e'], ['#e8842f', '#d8574a'], ['#8fb9d6', '#7da7c8']];
    function sky(t) {
      const w = app.W, h = app.H;
      const k = R.weather(Date.now()).k;
      if (k === 'clear') return;
      X.save();
      X.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
      const still = calm.matches;
      const n = Math.min(100, Math.round(((w * h) / 540000) * 70) + 16) >> (PERF.slow ? 1 : 0);
      const T = still ? 0 : t;
      if (k === 'rain') {
        X.fillStyle = 'rgba(44,66,110,.2)';
        X.fillRect(0, 0, w, h);
        X.beginPath();
        for (let i = 0; i < n; i++) {
          const [a, b, s] = seed[i];
          const y = ((b + (T / 850) * s) % 1) * (h + 40) - 30;
          const x = (((a * (w + 80) - y * 0.16) % (w + 80)) + w + 80) % (w + 80) - 30;
          X.moveTo(x, y);
          X.lineTo(x - 3.4 * s, y + 21 * s);
        }
        X.lineWidth = 1.7;
        X.lineCap = 'round';
        X.strokeStyle = 'rgba(214,236,255,.72)';
        X.stroke();
        if (!still && !PERF.slow) {
          X.beginPath();
          for (let i = 0; i < 16; i++) {
            const p = (T / 520 + seed[i][0] * 5) % 1;
            const r = Math.floor(T / 520 + seed[i][0] * 5) * 0.37 + seed[i][1];
            const x = (r % 1) * w, y = ((r * 7.3) % 1) * h;
            X.moveTo(x + 2 + p * 7, y);
            X.ellipse(x, y, 2 + p * 7, 1 + p * 3, 0, 0, TAU);
          }
          X.lineWidth = 1.1;
          X.strokeStyle = 'rgba(224,241,255,.5)';
          X.stroke();
        }
      } else if (k === 'snow') {
        // white flakes on a white field: the shade behind them is what makes them show
        X.fillStyle = 'rgba(66,96,150,.24)';
        X.fillRect(0, 0, w, h);
        X.beginPath();
        for (let i = 0; i < n; i++) {
          const [a, b, s] = seed[i];
          const y = ((b + (T / 9000) * s) % 1) * (h + 20) - 10;
          const x = ((a + Math.sin(T / 1700 + i) * 0.012) * w + w) % w;
          X.moveTo(x + 3 * s, y);
          X.arc(x, y, 3 * s, 0, TAU);
        }
        X.fillStyle = 'rgba(255,255,255,.94)';
        X.fill();
      } else if (k === 'sun') X.drawImage(sunPic(), 0, 0, w, h);
      else if (k === 'wind') {
        const c = LEAF[R.calendar(Date.now()).season];
        for (const j of [0, 1]) {
          X.beginPath();
          for (let i = j; i < n >> 1; i += 2) {
            const [a, b, s] = seed[i];
            const x = ((a + (T / 5200) * s) % 1) * (w + 60) - 30;
            const y = b * h + Math.sin(T / 600 + i * 2) * 16 + x * 0.1;
            const r = T / 260 + i;
            X.moveTo(x + Math.cos(r) * 6 * s, y + Math.sin(r) * 6 * s);
            X.ellipse(x, y, 6 * s, 2.7 * s, r, 0, TAU);
          }
          X.fillStyle = c[j];
          X.fill();
        }
      } else if (k === 'rainbow') {
        const bw = Math.min(w * 1.1, 900);
        X.drawImage(bowPic(), (w - bw) / 2, h * 0.13, bw, (bw * 330) / 720);
      }
      X.restore();
    }

    // ---------------------------------------------------------------- the chick chase
    let game = null; // { t0, list: [{ x, y, vx, vy, turn, out }], n }
    const pops = [];
    // the part of the frame free of panels, in world units
    function pen() {
      const top = $('#clock').getBoundingClientRect().bottom + 34;
      const a = app.toWorld(26, Math.min(top + 34, app.H * 0.4)), b = app.toWorld(app.W - 26, app.H - 24);
      return [a[0], a[1], b[0], b[1]];
    }
    function start() {
      const now = Date.now();
      if (!app.home() || game) return;
      if (R.huntLeft(app.F, now) < 1) return K.toast(tr('hunt.no'), 'info');
      app.modal('');
      app.clear();
      document.body.classList.add('hunting');
      hud.hidden = false;
      const [x0, y0, x1, y1] = pen();
      const p = A.P(NEST[0], NEST[1]);
      const cx = Math.max(x0, Math.min(x1, p[0])), cy = Math.max(y0, Math.min(y1, p[1]));
      game = { t0: now, n: 0, last: performance.now(), list: Array.from({ length: R.CHICKS }, (_, i) => {
        const a = (i / R.CHICKS) * TAU + Math.random();
        return { x: cx, y: cy, vx: Math.cos(a) * 190, vy: Math.sin(a) * 120, turn: 0.55 + Math.random() * 0.5, out: false };
      }) };
      K.sound.good();
      head();
    }
    let headKey = '';
    function head() {
      const s = Math.max(0, Math.ceil((R.HUNT_MS - (Date.now() - game.t0)) / 1000));
      const key = `${game.n}|${s}`;
      if (key === headKey) return;
      headKey = key;
      hud.textContent = `🐥 ${game.n}/${R.CHICKS}   ⏱ ${s}`;
      hud.classList.toggle('late', s <= 5);
    }
    let calmDown = 0; // fingers are still flying when it ends: those taps must not close the result or pick a crop
    function stop(quiet) {
      if (!game) return;
      const n = game.n;
      game = null;
      headKey = '';
      hud.hidden = true;
      document.body.classList.remove('hunting');
      const r = R.hunt(app.F, n, Date.now());
      app.changed();
      if (!quiet && r.ok) {
        calmDown = Date.now() + 700;
        setTimeout(() => !app.open() && app.home() && !document.body.classList.contains('mini') && app.modal('hunt', r), 700);
        if (n) K.sound.win();
        if (n === R.CHICKS) K.confetti(PERF.slow ? 12 : 30);
      }
    }
    function run(t) {
      const dt = Math.min(0.1, (t - game.last) / 1000);
      game.last = t;
      const [x0, y0, x1, y1] = pen();
      const hurry = (calm.matches ? 0.6 : 1) / Math.max(0.6, cam.z);
      for (const c of game.list) {
        if (c.out) continue;
        c.turn -= dt;
        if (c.turn < 0) {
          const rest = (c.vx || c.vy) && Math.random() < 0.4;
          const a = Math.random() * TAU, v = 70 + Math.random() * 80;
          c.vx = rest ? 0 : Math.cos(a) * v;
          c.vy = rest ? 0 : Math.sin(a) * v * 0.6;
          c.turn = rest ? 0.35 + Math.random() * 0.4 : 0.5 + Math.random() * 0.9;
        }
        c.x += c.vx * dt * hurry;
        c.y += c.vy * dt * hurry;
        if (c.x < x0 || c.x > x1) c.vx = Math.abs(c.vx) * (c.x < x0 ? 1 : -1);
        if (c.y < y0 || c.y > y1) c.vy = Math.abs(c.vy) * (c.y < y0 ? 1 : -1);
        c.x = Math.max(x0, Math.min(x1, c.x));
        c.y = Math.max(y0, Math.min(y1, c.y));
      }
      head();
    }
    // chicks are small: on a phone they are drawn, and caught, a little bigger
    const size = () => Math.max(1, 0.95 / cam.z);

    // ---------------------------------------------------------------- over the field, under the needs
    function over(t) {
      sky(t);
      const now = Date.now();
      if (app.home())
        for (const s of R.stars(now)) {
          if (app.F.day.sl.includes(s.j) || app.F.day.star >= R.STAR_DAY) continue;
          const a = Math.min(1, (now - s.t) / 800);
          const x = s.wx + (1 - a) * 210, y = s.wy - (1 - a) * 330;
          if (a < 1) {
            X.strokeStyle = 'rgba(255,240,170,.75)';
            X.lineWidth = 4;
            X.lineCap = 'round';
            X.beginPath();
            X.moveTo(x, y);
            X.lineTo(x + 52, y - 82);
            X.stroke();
          }
          const z = calm.matches ? 1 : 1 + Math.sin(t / 260 + s.j) * 0.1;
          X.drawImage(starPic(), x - 32 * z, y - 32 * z, 64 * z, 64 * z);
        }
      if (game) {
        run(t);
        const z = size();
        for (const c of [...game.list].sort((a, b) => a.y - b.y)) {
          if (c.out) continue;
          const go = c.vx || c.vy;
          const hop = go ? Math.abs(Math.sin(t / 75 + c.turn)) * 5 : 0;
          X.save();
          X.translate(c.x, c.y - hop);
          X.scale(c.vx < 0 ? -z : z, z);
          X.drawImage(chick(go ? Math.floor(t / 90) % 2 : 0), -24, -40, 48, 48);
          X.restore();
        }
      }
    }
    // things that stand on the ground and are sorted with everything else
    let shown = '';
    function build(add) {
      if (!app.home()) return;
      const now = Date.now();
      add('ev', NEST[0], NEST[1], { k: 'nest', full: R.huntLeft(app.F, now) > 0 && !game });
      if (R.merchant(now).on) add('ev', CART[0], CART[1], { k: 'cart' });
    }
    function thing(o, p, t) {
      if (o.k === 'nest') return X.drawImage(nest(o.full ? 1 : 0), p[0] - 30, p[1] - 44, 60, 56);
      const wave = !calm.matches && t % 5200 < 900;
      X.drawImage(A.man(seller[wave ? 1 : 0], app.sk), p[0] - A.SX - 58, p[1] - A.SY + 8, A.SW, A.SH);
      X.drawImage(cart(), p[0] - 65, p[1] - 100, 130, 120);
    }
    function needs(o, p, bob) {
      if (game) return;
      if (o.k === 'nest' && o.full) app.bub('chick', p[0], p[1] - 34 + bob, 0.66, g => (g.translate(0, 1), g.scale(1.1, 1.1), chickHead(g, 0, 0)));
      if (o.k === 'cart') app.bub('cartc', p[0], p[1] - 92 + bob, 0.85, g => (g.scale(1.05, 1.05), A.I.coin(g)));
    }

    // ---------------------------------------------------------------- fingers
    function hit(wx, wy) {
      if (!app.home()) return null;
      if (game) {
        const z = size(), reach = Math.max(24 * z, 27 / cam.z);
        let best = -1, bd = reach;
        game.list.forEach((c, i) => {
          const d = Math.hypot(wx - c.x, wy - (c.y - 15 * z));
          if (!c.out && d < bd) {
            bd = d;
            best = i;
          }
        });
        return best < 0 ? { t: 'ev', k: 'miss' } : { t: 'ev', k: 'chick', i: best };
      }
      const now = Date.now();
      if (now < calmDown) return { t: 'ev', k: 'miss' };
      const s = R.stars(now).find(q => now - q.t > 500 && !app.F.day.sl.includes(q.j) && Math.hypot(wx - q.wx, wy - q.wy) < Math.max(24, 24 / cam.z));
      if (s && app.F.day.star < R.STAR_DAY) return { t: 'ev', k: 'star', i: s.j, wx: s.wx, wy: s.wy };
      const near = (at, w, h) => {
        const p = A.P(at[0], at[1]);
        return Math.abs(wx - p[0]) < w && wy < p[1] + 10 && wy > p[1] - h;
      };
      if (near(NEST, 24, 58)) return { t: 'ev', k: 'nest' };
      if (R.merchant(now).on && near(CART, 54, 118)) return { t: 'ev', k: 'cart' };
      return null;
    }
    // chicks and stars answer to the first touch and to a swipe; the rest opens a window when the finger lifts
    const action = g => (g.k === 'chick' ? 'chick' : g.k === 'star' ? 'star' : g.k === 'miss' ? '' : 'open');
    function act(g) {
      if (g.k === 'nest') return void app.modal('hunt');
      if (g.k === 'cart') return void app.modal('cart');
      if (g.k === 'star') {
        const r = R.star(app.F, g.i, Date.now());
        if (!r.ok) return;
        app.float(g.wx, g.wy, `+${r.coins}`, 'coin');
        K.sound.tone([880, 1175, 1568], 0.08, 'sine', 0.06);
        if (app.F.day.star >= R.STAR_DAY) K.toast(tr('t.stars'), 'info');
        return void app.changed();
      }
      const c = game && game.list[g.i];
      if (!c || c.out) return;
      c.out = true;
      game.n++;
      app.float(c.x, c.y - 8, '🐥');
      K.sound.tone([1200, 1500 + game.n * 40], 0.05, 'triangle', 0.06);
      head();
      if (game.n === R.CHICKS) stop();
    }

    // ---------------------------------------------------------------- once a second
    let lastSky = '';
    let lastCart = null;
    function tick(now) {
      const w = R.weather(now);
      const m = R.merchant(now);
      const loud = document.visibilityState !== 'hidden' && !app.nap() && !document.body.classList.contains('mini');
      const id = w.k + w.from;
      if (id !== lastSky) {
        if (lastSky && loud && !game && w.k !== 'clear') K.toast(`${ICON[w.k]} ${tr('w.' + w.k)}: ${tr(`w.${w.k}.d`).toLowerCase()}`, 'info');
        lastSky = id;
      }
      if (lastCart !== m.on) {
        if (m.on && loud && app.home() && !game) {
          K.toast(tr('cart.in'), 'good');
          K.sound.good();
        }
        if (!m.on && lastCart && app.open() === 'cart') {
          app.modal('');
          K.toast(tr('cart.gone'), 'info');
        }
        lastCart = m.on;
      }
      const key = `${m.on}|${R.huntLeft(app.F, now) > 0}|${!!game}`;
      if (key !== shown) {
        shown = key;
        app.redo();
      }
      if (game && (now - game.t0 >= R.HUNT_MS || now < game.t0)) stop();
      else if (game && (!app.home() || document.body.classList.contains('mini'))) stop(true);
      document.querySelectorAll('[data-left]').forEach(e => {
        const s = tr(e.dataset.k, { t: app.clock(+e.dataset.left - now) });
        if (e.textContent !== s) e.textContent = s;
      });
      if (app.open() === 'sky' && now > skyEnd) app.modal('sky');
    }

    // ---------------------------------------------------------------- windows
    let skyEnd = 0;
    function live(tag, k, until) {
      const e = el(tag, null, tr(k, { t: app.clock(until - Date.now()) }));
      e.dataset.left = until;
      e.dataset.k = k;
      return e;
    }
    function row(icon, title, text, right, cls) {
      const r = el('div', `evr${cls ? ' ' + cls : ''}`);
      const w = el('div', 'evt');
      w.append(el('b', null, title), el('small', null, text));
      r.append(typeof icon === 'string' ? el('i', null, icon) : icon, w, right);
      return r;
    }
    function modal(kind, p, headOf, body, arg) {
      const now = Date.now();
      if (kind === 'sky') {
        p.classList.add('slim');
        const w = R.weather(now), m = R.merchant(now), s = R.starNight(now);
        skyEnd = Math.min(w.until, m.on ? m.until : m.from, s.on ? s.until : s.from);
        body.append(row(ICON[w.k], tr('w.' + w.k), tr(`w.${w.k}.d`), live('span', 'sky.left', w.until), 'on'));
        const next = el('div', 'evn');
        for (let i = 0; i < 4; i++) {
          const q = R.weather(w.until + i * R.SLOT);
          const c = el('div');
          c.append(live('small', 'sky.in', q.from), el('i', null, ICON[q.k]), el('b', null, tr('w.' + q.k)));
          next.append(c);
        }
        body.append(next);
        body.append(row('🛒', tr('cart.t'), tr('cart.d'), m.on && app.home() ? button('btn', tr('cart.go'), () => app.modal('cart')) : m.on ? live('span', 'sky.left', m.until) : live('span', 'sky.in', m.from), m.on ? 'on' : ''));
        body.append(row('🌠', tr('sky.star'), tr('sky.star.d', { n: R.starCoins(app.F), a: Math.min(R.STAR_DAY, app.F.day.star), b: R.STAR_DAY }), live('span', s.on ? 'sky.left' : 'sky.in', s.on ? s.until : s.from), s.on ? 'on' : ''));
        const left = R.huntLeft(app.F, now);
        const b = button('btn', tr('hunt.go'), start);
        b.disabled = left < 1 || !app.home();
        body.append(row('🐥', tr('hunt.t'), tr('hunt.left', { a: Math.max(0, left), b: R.HUNT_DAY }), b));
        p.replaceChildren(...headOf(tr('sky.t')), body);
        return true;
      }
      if (kind === 'cart') {
        p.classList.add('slim');
        const F = app.F, m = R.merchant(now);
        const list = R.wants(F, now);
        body.append(m.on ? live('p', 'cart.p', m.until) : el('p', null, tr('cart.gone')));
        list.forEach(([k, left]) => {
          const have = F.inv[k] || 0, n = Math.min(left, have);
          const b = button('btn', left ? (n ? tr('cart.sell', { n, c: n * R.cartPrice(k) }) : tr('cart.none')) : '✓', () => {
            const r = R.trade(F, k, n, Date.now());
            if (!r.ok) return K.toast(tr('cart.gone'), 'info');
            K.toast(`+${r.coins} 🪙`, 'good');
            K.sound.win();
            app.changed();
            app.modal('cart');
          });
          b.disabled = !n;
          body.append(row(img(k), name(k), left ? `${R.cartPrice(k)} 🪙 · ${Math.min(have, left)}/${left}` : tr('cart.got'), b, left ? '' : 'on'));
        });
        p.replaceChildren(...headOf(tr('cart.t')), body);
        return true;
      }
      if (kind === 'hunt') {
        p.classList.add('slim');
        body.classList.add('mid');
        const left = R.huntLeft(app.F, now);
        body.append(el('div', 'evb', '🐥'));
        if (arg) body.append(el('p', null, `+${arg.coins} 🪙  +${arg.xp} XP`));
        else body.append(el('p', null, tr('hunt.d', { n: R.CHICKS, s: R.HUNT_MS / 1000 })));
        body.append(el('p', 'evs', left > 0 ? tr('hunt.left', { a: left, b: R.HUNT_DAY }) : tr('hunt.no')));
        if (left > 0) body.append(button('btn', tr(arg ? 'hunt.again' : 'hunt.go'), start));
        p.replaceChildren(...headOf(arg ? (arg.n === R.CHICKS ? tr('hunt.all') : tr('hunt.end', { a: arg.n, b: R.CHICKS })) : tr('hunt.t')), body);
        return true;
      }
      return false;
    }
    return {
      over, build, thing, needs, hit, action, act, tick, modal, stop, start,
      icon: () => ICON[R.weather(Date.now()).k],
      busy: () => !!game,
      get game() { return game; },
      at: { nest: NEST, cart: CART },
    };
  }
  window.FMEvents = { create };
})();

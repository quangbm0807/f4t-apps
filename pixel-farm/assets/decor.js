// Pixel Farm, the decorating mode: pick something, tap or swipe the ground, drag to move, tap to turn.
// Pictures: decor-art.js. Prices, places and what may stand where: rules.js. app.js calls the functions at the bottom.
(function () {
  const TEXT = {
    en: {
      'de.btn': 'Decorate', 'de.done': 'Done', 'de.hand': 'Move', 'de.box': 'Put away', 'de.n': '{a}/{b}',
      'de.g.home': 'House', 'de.g.fence': 'Fences', 'de.g.path': 'Paths', 'de.g.plant': 'Plants', 'de.g.yard': 'Yard', 'de.g.light': 'Lights', 'de.g.show': 'Showpieces',
      'de.h.hand': 'Drag something to move it, tap it to turn it', 'de.h.box': 'Tap or swipe over things to put them in the shed', 'de.h.line': 'Swipe over the ground to build a row', 'de.h.tap': 'Tap a bright tile to put it there', 'de.h.home': 'Pick a house and a roof colour',
      'de.t.block': 'Something of the farm stands there already.', 'de.t.busy': 'There is no room: something stands there.', 'de.t.cover': 'Too tall for this spot: it would hide your field or an animal.', 'de.t.many': 'The garden is full ({n} things).', 'de.t.season': 'Only sold in {s}.',
      'de.shed': '{n} in the shed', 'de.lives': 'You live here', 'de.move': 'Move in', 'de.roof': 'Roof', 'de.auto': 'Its own colour', 'de.wish': 'The well grants a wish: {c}', 't.wished': 'One wish a day. Come back tomorrow!',
      'tool.heart': 'Love it', 't.heart': 'You left a heart on this farm!', 't.loved': 'You already left a heart here today.', 't.gotheart': 'Somebody loves your farm ❤️', 'log.heart': 'loves your farm ❤️',
      'a.deco': 'Garden artist', 'a.deco.d': 'Have {n} decorations standing', 'a.homes': 'House collector', 'a.homes.d': 'Own {n} houses', 'a.hearts': 'Pride of the village', 'a.hearts.d': 'Get {n} hearts from visitors',
      help: 'Tap 🎨 to decorate: houses, fences, paths, plants and lamps. Nothing you put away is lost.',
    },
    vi: {
      'de.btn': 'Trang trí', 'de.done': 'Xong', 'de.hand': 'Di chuyển', 'de.box': 'Cất đi', 'de.n': '{a}/{b}',
      'de.g.home': 'Nhà', 'de.g.fence': 'Hàng rào', 'de.g.path': 'Lối đi', 'de.g.plant': 'Cây cảnh', 'de.g.yard': 'Sân vườn', 'de.g.light': 'Đèn', 'de.g.show': 'Điểm nhấn',
      'de.h.hand': 'Kéo để dời, chạm để xoay', 'de.h.box': 'Chạm hoặc vuốt qua món muốn cất vào nhà kho', 'de.h.line': 'Vuốt trên đất để đặt cả dãy', 'de.h.tap': 'Chạm ô sáng để đặt', 'de.h.home': 'Chọn kiểu nhà và màu mái',
      'de.t.block': 'Chỗ này đã có đồ của nông trại.', 'de.t.busy': 'Không đủ chỗ, ở đây có món khác rồi.', 'de.t.cover': 'Món này cao quá, đặt đây sẽ che ruộng hoặc vật nuôi.', 'de.t.many': 'Vườn đầy rồi ({n} món).', 'de.t.season': 'Chỉ bán vào mùa {s}.',
      'de.shed': 'Có sẵn {n}', 'de.lives': 'Đang ở', 'de.move': 'Dọn vào', 'de.roof': 'Màu mái', 'de.auto': 'Màu gốc', 'de.wish': 'Giếng ước tặng bạn: {c}', 't.wished': 'Mỗi ngày ước một lần. Mai quay lại nhé!',
      'tool.heart': 'Thả tim', 't.heart': 'Bạn đã thả tim cho nông trại này!', 't.loved': 'Hôm nay bạn thả tim ở đây rồi.', 't.gotheart': 'Có người thả tim cho nông trại của bạn ❤️', 'log.heart': 'thả tim cho nông trại ❤️',
      'a.deco': 'Nghệ nhân sân vườn', 'a.deco.d': 'Bày {n} món trang trí', 'a.homes': 'Nhà sưu tầm nhà', 'a.homes.d': 'Có {n} ngôi nhà', 'a.hearts': 'Niềm tự hào của xóm', 'a.hearts.d': 'Nhận {n} tim từ khách',
      help: 'Bấm 🎨 để trang trí: nhà, hàng rào, lối đi, cây cảnh, đèn. Món cất đi không bị mất.',
    },
  };
  const NAME = {
    picket: ['White fence', 'Rào trắng'], rail: ['Wooden rail', 'Rào gỗ'], bam: ['Bamboo fence', 'Rào tre'], hedge: ['Hedge', 'Hàng cây xanh'], bloom: ['Flower hedge', 'Rào hoa'], stone: ['Stone wall', 'Tường đá'], brick: ['Brick wall', 'Tường gạch'], iron: ['Iron fence', 'Rào sắt'], candy: ['Candy fence', 'Rào kẹo'], gate: ['Garden gate', 'Cổng vườn'],
    sand: ['Sand path', 'Lối cát'], pebble: ['Pebbles', 'Lối đá cuội'], plank: ['Planks', 'Sàn gỗ'], tile: ['Stone tiles', 'Gạch đá'], redbrick: ['Red bricks', 'Gạch đỏ'], petals: ['Flower carpet', 'Thảm hoa'], checker: ['Pink tiles', 'Gạch hồng'],
    tulip: ['Tulips', 'Bồn tulip'], rose: ['Rose bush', 'Bụi hồng'], lavender: ['Lavender', 'Oải hương'], hydra: ['Hydrangea', 'Cẩm tú cầu'], cactus: ['Cactus', 'Xương rồng'], shroom: ['Mushrooms', 'Nấm lùn'], ball: ['Round topiary', 'Cây tròn'], topiary: ['Bunny bush', 'Bụi thỏ'], bonsai: ['Bonsai', 'Bonsai'], bamboo: ['Bamboo', 'Khóm trúc'], pine: ['Festive pine', 'Cây thông'], cherry: ['Cherry tree', 'Cây anh đào'], maple: ['Maple tree', 'Cây phong'],
    bench: ['Bench', 'Ghế băng'], picnic: ['Picnic', 'Khăn dã ngoại'], hammock: ['Hammock', 'Võng'], swing: ['Swing', 'Xích đu'], table: ['Tea table', 'Bàn trà'], tent: ['Tent', 'Lều trại'], grill: ['Barbecue', 'Bếp nướng'], slide: ['Slide', 'Cầu trượt'], bike: ['Bicycle', 'Xe đạp'], barrel: ['Barrels', 'Thùng gỗ'], crate: ['Crates', 'Sọt nông sản'], wheel: ['Flower barrow', 'Xe hoa'], kennel: ['Dog house', 'Nhà cho cún'], mail: ['Mailbox', 'Hòm thư'], sign: ['Farm sign', 'Biển nông trại'], scope: ['Telescope', 'Kính thiên văn'], radio: ['Radio', 'Đài nhạc'],
    torch: ['Torch', 'Đuốc'], lamp: ['Lamp post', 'Đèn đường'], light: ['String lights', 'Dây đèn'], toro: ['Stone lantern', 'Đèn đá'], hoian: ['Silk lanterns', 'Đèn lồng'], fire: ['Campfire', 'Lửa trại'],
    pin: ['Pinwheel', 'Chong chóng'], gnome: ['Gnome', 'Chú lùn'], bird: ['Birdhouse', 'Tổ chim'], scare: ['Scarecrow', 'Bù nhìn'], bunting: ['Bunting', 'Dây cờ'], arch: ['Flower arch', 'Cổng hoa'], pool: ['Koi pond', 'Hồ cá koi'], well: ['Wishing well', 'Giếng ước'], fountain: ['Fountain', 'Đài phun nước'], hen: ['Golden hen', 'Gà vàng'], mill: ['Windmill', 'Cối xay gió'], gazebo: ['Gazebo', 'Chòi nghỉ'], house2: ['Tree house', 'Nhà trên cây'], balloon: ['Balloon', 'Khinh khí cầu'], pumpk: ['Pumpkin lamp', 'Đèn bí ngô'], snow: ['Snowman', 'Người tuyết'],
    'h.cottage': ['Cream cottage', 'Nhà gỗ kem'], 'h.candy': ['Candy house', 'Nhà kẹo ngọt'], 'h.mush': ['Mushroom house', 'Nhà nấm'], 'h.grass': ['Grass roof', 'Nhà mái cỏ'], 'h.pumpkin': ['Pumpkin house', 'Nhà bí ngô'], 'h.log': ['Log cabin', 'Nhà gỗ tuyết'], 'h.stilt': ['Stilt house', 'Nhà sàn'], 'h.tiled': ['Old village house', 'Nhà ngói ba gian'], 'h.floor2': ['Two-storey house', 'Nhà 1 lầu'], 'h.floor3': ['Three-storey house', 'Nhà 2 lầu'], 'h.villa': ['Villa', 'Biệt thự'], 'h.modern': ['Modern villa', 'Biệt thự hiện đại'], 'h.castle': ['Castle', 'Lâu đài'],
  };
  ['en', 'vi'].forEach((l, i) => {
    const { help, ...rest } = TEXT[l];
    Object.assign(window.FM_I18N[l], rest);
    Object.keys(NAME).forEach(k => (window.FM_I18N[l]['dn.' + k] = NAME[k][i]));
    window.FM_I18N[l]['help.b'].push(help);
  });
  const LINE = new Set(['fence', 'path']); // these are painted with a swipe
  const TABS = ['home', 'fence', 'path', 'plant', 'yard', 'light', 'show'];
  const FRONT = [1.9, 9.8]; // the front corner of every house
  const MARK = 9.15;
  const BARN = 4.1; // the same for the red barn: 0.4..3.5 by 0.6..3.2
  const BB = { x: 360, y: -30, w: 270, h: 262 };

  function create(app) {
    const { K, R, A, tr, button, X, cam, calm } = app;
    const Q = window.FMDecorArt;
    const { $, el } = K;
    let on = false, tab = 'fence', sel = ''; // sel: '' = move, '#' = put away, else the thing in hand
    let ghost = null; // { id, x, y, f, why, e } e = the piece being carried
    let carry = null; // { e, x, y } the piece and the tile it was picked up at
    let flats = [];
    let solid = new Set();
    const root = el('div', 'p');
    root.id = 'deco';
    root.hidden = true;
    $('#ui').append(root);

    // ---------------------------------------------------------------- what stands where
    // a house is as deep as its floor: whatever is in front of its front wall is painted after it
    const depth = (x, y) => {
      const d = x + y;
      if (y > FRONT[1] && x < FRONT[0]) return Math.max(d, MARK + d * 0.001);
      return y > 3.2 && x < 3.5 ? Math.max(d, BARN + 0.05 + d * 0.001) : d;
    };
    const key = (x, y) => x + ',' + y;
    function mask(F, e) {
      let m = 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b], i) => {
        const n = R.decoAt(F, e[1] + a, e[2] + b);
        if (n && R.DECOR[n[0]].g === 'fence') m |= 1 << i;
      });
      return m;
    }
    function build(F, id, push) {
      flats = [];
      solid = new Set();
      F.de.forEach(e => {
        const d = R.DECOR[e[0]];
        if (carry && carry.e === e) return;
        const [x, y] = R.middle(d, e[1], e[2]);
        if (R.flat(e[0])) return void flats.push({ id: e[0], x, y });
        push('dec', x, y, { id: e[0], f: e[3], mask: d.g === 'fence' ? mask(F, e) : 0, e });
        if (e[0] !== 'gate' && e[0] !== 'arch') R.cells(d, e[1], e[2]).forEach(c => solid.add(key(...c)));
      });
      push('barn', 2, 2, { d: BARN });
      push('home', 0, 8, { d: MARK - 0.01, k: F.ho.k, c: F.ho.c, own: app.roofOf(id) });
    }
    // wild trees make room for what the farmer puts up, and for a wide house
    const wide = new Set(['tiled', 'villa', 'modern', 'castle']);
    const clears = F => {
      const at = F.de.flatMap(e => (R.flat(e[0]) ? [] : [R.middle(R.DECOR[e[0]], e[1], e[2]).concat(R.DECOR[e[0]].big ? 1.7 : 1.15)]));
      const low = F.de.filter(e => R.flat(e[0])).map(e => [e[1] + 0.5, e[2] + 0.5, 0.75]);
      return (x, y) => at.concat(low).every(([a, b, r]) => Math.hypot(a - x, b - y) > r) && !(wide.has(F.ho.k) && x > -4.2 && x < 2 && y > 6 && y < 10.4);
    };

    // ---------------------------------------------------------------- painting
    function blit(id, x, y, f, m, sy = 1) {
      const s = Q.pic(id, app.sk, m), b = s.box;
      X.save();
      X.translate(x, y);
      X.scale(f ? -1 : 1, sy);
      X.drawImage(s, b[0], b[1], b[2], b[3]);
      X.restore();
    }
    let barn = null, barnKey = '';
    function one(o, p, t) {
      if (o.t === 'barn') {
        const k = `${app.sk}|${app.season() === 3}`;
        if (k !== barnKey) {
          barnKey = k;
          barn = A.mk(BB.w * app.sk, BB.h * app.sk);
          const g = barn.getContext('2d');
          g.scale(app.sk, app.sk);
          g.translate(-BB.x, -BB.y);
          A.barn(g, app.season() === 3);
        }
        return void X.drawImage(barn, BB.x, BB.y, BB.w, BB.h);
      }
      if (o.t === 'home') {
        const h = Q.home(o.k, o.c, o.own, app.season() === 3, app.sk), B = Q.HB;
        o.lamps = h.lamps;
        return void X.drawImage(h.cv, B.x, B.y, B.w, B.h);
      }
      const still = calm.matches;
      const beat = o.id === 'radio' && !still && app.playing() ? 1 + Math.abs(Math.sin(t / 240)) * 0.07 : 1;
      blit(o.id, p[0], p[1], o.f && !R.flat(o.id) && R.DECOR[o.id].g !== 'fence', o.mask, beat);
      if (Q.HUB[o.id]) {
        const z = Q.ZOOM[o.id] || 1, s = Q.blades(o.id, app.sk), [hx, hy] = Q.HUB[o.id];
        X.save();
        X.translate(p[0] + (o.f ? -hx : hx) * z, p[1] + hy * z);
        X.rotate(still ? 0.5 : (t / (app.windy() ? 700 : 2400)) % (Math.PI * 2));
        X.drawImage(s, -s.r, -s.r, s.r * 2, s.r * 2);
        X.restore();
      }
    }
    const under = at2 => flats.forEach(o => {
      const p = at2(o.x, o.y);
      blit(o.id, p[0], p[1], 0, 0);
    });
    // the light of lamps and windows, over the dark of the night
    function shine(objs, at2) {
      const h = Q.glow();
      const spot = (x, y, r) => X.drawImage(h, x - r, y - r, r * 2, r * 2);
      for (const o of objs) {
        if (o.t === 'home') {
          // no light through a tree that stands before the window
          const front = objs.filter(q => q.d > MARK && ((q.t === 'crop' && q.i >= 100) || (q.t === 'dec' && R.DECOR[q.id].h > 40)) && q.x < 6).map(q => A.P(q.x, q.y));
          (o.lamps || []).forEach(l => front.some(p => Math.abs(p[0] - l[0]) < 26 && l[1] < p[1] && l[1] > p[1] - 74) || spot(l[0], l[1], 17));
        }
        if (o.t === 'dec' && Q.GLOW[o.id]) {
          const p = at2(o.x, o.y);
          Q.GLOW[o.id].forEach(([x, y, r]) => spot(p[0] + (o.f ? -x : x), p[1] + y, r));
        }
      }
    }
    const tile = (x, y, s = 1) => {
      const p = A.P(x + 0.5, y + 0.5);
      X.moveTo(p[0], p[1] - 16 * s);
      X.lineTo(p[0] + 32 * s, p[1]);
      X.lineTo(p[0], p[1] + 16 * s);
      X.lineTo(p[0] - 32 * s, p[1]);
      X.closePath();
    };
    // the tiles where the thing in hand may go
    let free = [], freeKey = '';
    function tiles() {
      const id = ghost ? ghost.id : sel && sel !== '#' ? sel : '';
      const F = app.F, k = `${id}|${F.de.length}|${JSON.stringify(F.de.slice(-1))}|${carry ? carry.e.slice(0, 3).join() : ''}`;
      if (k === freeKey) return free;
      freeKey = k;
      free = [];
      if (!id) return free;
      for (let x = -14; x < 28; x++) for (let y = -10; y < 28; y++) if (R.ground(x, y) && !R.fits(F, id, x, y, carry && carry.e)) free.push([x, y]);
      return free;
    }
    function grid() {
      if (!on || tab === 'home') return;
      const l = tiles();
      if (l.length) {
        const big = R.DECOR[ghost ? ghost.id : sel].big;
        const seen = new Set();
        X.beginPath();
        l.forEach(([x, y]) => (big ? [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] : [[x, y]]).forEach(c => {
          const q = key(...c);
          if (seen.has(q)) return;
          seen.add(q);
          tile(c[0], c[1], 0.92);
        }));
        X.fillStyle = 'rgba(255,255,255,.3)';
        X.fill();
        X.strokeStyle = 'rgba(255,255,255,.75)';
        X.lineWidth = 1;
        X.stroke();
      }
      if (!ghost) return;
      X.beginPath();
      R.cells(R.DECOR[ghost.id], ghost.x, ghost.y).forEach(c => tile(c[0], c[1], 1));
      X.fillStyle = ghost.why ? 'rgba(230,60,50,.55)' : 'rgba(80,200,90,.6)';
      X.fill();
    }
    function over(t) {
      if (!on || !ghost) return;
      const d = R.DECOR[ghost.id], p = A.P(...R.middle(d, ghost.x, ghost.y));
      X.save();
      X.globalAlpha = ghost.why ? 0.55 : 0.88;
      one({ t: 'dec', id: ghost.id, f: ghost.f, mask: d.g === 'fence' ? mask(app.F, [ghost.id, ghost.x, ghost.y]) : 0 }, p, t);
      X.restore();
    }

    // ---------------------------------------------------------------- fingers
    const cellAt = (cx, cy) => app.toTile(...app.toWorld(cx, cy)).map(Math.floor);
    // two by two things are held in their middle
    const anchor = (id, cx, cy) => {
      const [x, y] = app.toTile(...app.toWorld(cx, cy));
      return R.DECOR[id].big ? [Math.round(x) - 1, Math.round(y) - 1] : [Math.floor(x), Math.floor(y)];
    };
    // the front-most picture under the finger; paths only where nothing stands
    function pick(cx, cy) {
      const [wx, wy] = app.toWorld(cx, cy);
      let best = null;
      for (const o of app.objs()) {
        if (o.t !== 'dec') continue;
        const p = A.P(o.x, o.y), b = Q.pic(o.id, app.sk, o.mask).box;
        const fence = R.DECOR[o.id].g === 'fence', w = fence ? 17 : b[2] * 0.36, h = fence ? 26 : Math.max(26, R.DECOR[o.id].h || 40);
        if (Math.abs(wx - p[0]) < w && wy < p[1] + 11 && wy > p[1] - h && (!best || o.d > best.d)) best = o;
      }
      if (best) return best.e;
      const [x, y] = cellAt(cx, cy);
      return R.decoAt(app.F, x, y) || R.decoAt(app.F, x, y, true) || null;
    }
    let told = 0;
    function say(why, id) {
      if (Date.now() - told < 900) return;
      told = Date.now();
      const d = R.DECOR[id];
      if (why === 'coins') K.toast(tr('t.coins'), 'bad');
      else if (why === 'lv') K.toast(tr('t.lv', { n: d.lv }), 'bad');
      else K.toast(tr('de.t.' + why, { n: R.DECO_MAX, s: tr('s' + d.se).toLowerCase() }), 'bad');
      K.sound.bad();
    }
    function put(x, y, quiet) {
      const r = R.place(app.F, sel, x, y, 0, Date.now());
      if (!r.ok) {
        // while swiping a row, tiles that are taken are simply passed over
        if (!quiet || !['block', 'busy', 'cover'].includes(r.why)) say(r.why, sel);
        return r.why;
      }
      const [a, b] = R.middle(R.DECOR[sel], x, y);
      if (r.cost) app.float(a, b, `−${r.cost}`, 'coin');
      K.sound.tone([420, 560], 0.05, 'triangle', 0.06);
      app.changed();
      cards();
      return '';
    }
    let last = '';
    let before = null; // the garden when the finger came down
    function sweep(cx, cy, first) {
      if (sel === '#') {
        const e = pick(cx, cy);
        if (!e) return;
        R.lift(app.F, e);
        K.sound.tone([500, 340], 0.05, 'triangle', 0.06);
        app.changed();
        app.redraw();
        return cards();
      }
      const [x, y] = anchor(sel, cx, cy);
      if (key(x, y) === last) return;
      last = key(x, y);
      ghost = null;
      const why = put(x, y, !first);
      if (why === 'coins' || why === 'many' || why === 'lv' || why === 'season') last = 'stop';
    }
    function down(cx, cy) {
      const g = { deco: 1, mode: 'pan', x: cx, y: cy, moved: 0 };
      last = '';
      before = { t: Date.now(), coins: app.F.coins, dx: { ...app.F.dx }, de: app.F.de.slice() };
      if (tab === 'home') return g;
      if (sel === '#') {
        if (!pick(cx, cy)) return g;
        sweep(cx, cy, true);
        return { ...g, mode: 'deco' };
      }
      if (sel) {
        if (!LINE.has(R.DECOR[sel].g)) return g;
        sweep(cx, cy, true);
        return { ...g, mode: 'deco' };
      }
      const e = pick(cx, cy);
      if (!e) return g;
      const [x, y] = cellAt(cx, cy);
      carry = { e, x, y };
      ghost = { id: e[0], x: e[1], y: e[2], f: e[3], why: '' };
      app.redraw();
      return { ...g, mode: 'deco' };
    }
    function drag(px, py, cx, cy) {
      if (carry) {
        const [x, y] = cellAt(cx, cy), e = carry.e;
        ghost.x = e[1] + x - carry.x;
        ghost.y = e[2] + y - carry.y;
        ghost.why = R.fits(app.F, e[0], ghost.x, ghost.y, e);
        return;
      }
      if (last === 'stop') return;
      const n = Math.max(1, Math.ceil(Math.hypot(cx - px, cy - py) / (7 * Math.max(0.6, cam.z))));
      for (let i = 1; i <= n && last !== 'stop'; i++) sweep(px + ((cx - px) * i) / n, py + ((cy - py) * i) / n);
    }
    function up(d, cx, cy) {
      if (carry) {
        const { e } = carry, g = ghost;
        carry = ghost = null;
        if (d.moved <= 7) {
          e[3] = e[3] ? 0 : 1;
          K.sound.click();
        } else {
          const r = R.shift(app.F, e, g.x, g.y);
          if (r.ok) K.sound.tone([420, 560], 0.05, 'triangle', 0.06);
          else say(r.why, e[0]);
        }
        app.changed();
        return;
      }
      if (d.mode === 'pan' && d.moved <= 7 && sel && sel !== '#' && tab !== 'home') put(...anchor(sel, cx, cy));
    }
    // a second finger: it was the start of a zoom, so what the first one just did is taken back
    function cancel() {
      const F = app.F;
      if (!carry && before && Date.now() - before.t < 400 && (F.de.length !== before.de.length)) {
        Object.assign(F, { coins: before.coins, dx: before.dx, de: before.de });
        app.changed();
      }
      before = null;
      carry = ghost = null;
      last = '';
      app.redraw();
    }
    function hover(cx, cy) {
      if (tab === 'home') return 'default';
      if (!sel || sel === '#') {
        ghost = null;
        return pick(cx, cy) ? 'pointer' : 'default';
      }
      const [x, y] = anchor(sel, cx, cy);
      if (!ghost || ghost.id !== sel || ghost.x !== x || ghost.y !== y) ghost = { id: sel, x, y, f: 0, why: R.fits(app.F, sel, x, y) };
      else ghost.why = R.fits(app.F, sel, x, y);
      return 'pointer';
    }

    // ---------------------------------------------------------------- the panel
    const pics = {};
    const homePic = (k, c) => {
      const id = `${k}|${c}`;
      if (!pics[id]) pics[id] = Q.homeCard(k, c, app.roofOf(app.me()), null, 1.5, 150, 104).toDataURL();
      return pics[id];
    };
    const pic = src => {
      const i = el('img');
      i.src = src;
      i.alt = '';
      i.draggable = false;
      return i;
    };
    let strip = null, line = null, cnt = null, tools = [];
    function panel() {
      const head = el('div', 'dh');
      const tabs = el('div', 'dtabs');
      TABS.forEach(k => {
        const b = button(tab === k ? 'on' : '', tr('de.g.' + k), () => {
          tab = k;
          sel = '';
          ghost = null;
          panel();
        });
        b.dataset.k = k;
        b.setAttribute('aria-pressed', String(tab === k));
        tabs.append(b);
      });
      head.append(tabs, button('btn dok', tr('de.done'), stop));
      line = el('div', 'dl');
      const hint = el('span', 'dhint');
      tools = tab === 'home' ? [] : [['', '✋', 'de.hand'], ['#', '📥', 'de.box']].map(([k, i, t]) => {
        const b = button('dt', null, () => {
          sel = k;
          ghost = null;
          mark();
        });
        b.dataset.k = k;
        b.append(el('i', null, i), el('span', null, tr(t)));
        return b;
      });
      cnt = el('b', 'dn');
      line.append(...tools, hint);
      if (tab === 'home') line.append(...swatches());
      else line.append(cnt);
      strip = el('div', 'ds');
      strip.addEventListener('wheel', e => {
        if (e.deltaX || !e.deltaY) return;
        strip.scrollLeft += e.deltaY;
        e.preventDefault();
      }, { passive: false });
      root.replaceChildren(head, line, strip);
      cards();
      const act = tabs.querySelector('.on');
      if (act) tabs.scrollLeft = act.offsetLeft - tabs.clientWidth / 2 + act.clientWidth / 2;
    }
    function swatches() {
      const w = el('div', 'dsw');
      w.setAttribute('role', 'group');
      w.setAttribute('aria-label', tr('de.roof'));
      for (let c = -1; c < R.ROOFS; c++) {
        const b = button(app.F.ho.c === c ? 'on' : '', c < 0 ? '↺' : '', () => {
          R.paintRoof(app.F, c);
          app.changed();
          panel();
        });
        b.setAttribute('aria-label', c < 0 ? tr('de.auto') : `${tr('de.roof')} ${c + 1}`);
        b.title = b.getAttribute('aria-label');
        if (c >= 0) b.style.background = Q.ROOF[c][0];
        w.append(b);
      }
      return [w];
    }
    function mark() {
      strip.querySelectorAll('.dc').forEach(b => b.classList.toggle('on', b.dataset.id === sel));
      tools.forEach(b => {
        b.classList.toggle('on', b.dataset.k === sel);
        b.setAttribute('aria-pressed', String(b.dataset.k === sel));
      });
      const h = tab === 'home' ? 'home' : sel === '' ? 'hand' : sel === '#' ? 'box' : LINE.has(R.DECOR[sel].g) ? 'line' : 'tap';
      line.querySelector('.dhint').textContent = tr('de.h.' + h);
      cnt.textContent = tr('de.n', { a: app.F.de.length, b: R.DECO_MAX });
    }
    let cardKey = '';
    function cards() {
      if (!on || !strip) return;
      const F = app.F, lv = R.lvOf(F), now = Date.now(), x = strip.childElementCount && strip.dataset.tab === tab ? strip.scrollLeft : 0;
      cardKey = stamp();
      strip.dataset.tab = tab;
      if (tab === 'home') {
        strip.replaceChildren(...R.HOMES.map(h => {
          const own = F.ho.own.includes(h.id), here = F.ho.k === h.id, off = !own && lv < h.lv;
          const b = button(`dc dhome${here ? ' on' : ''}${off ? ' off' : ''}`, null, () => {
            if (here) return;
            const r = R.moveIn(app.F, h.id);
            if (!r.ok) return K.toast(tr(r.why === 'lv' ? 't.lv' : 't.coins', { n: h.lv }), 'bad'), K.sound.bad();
            K.sound.win();
            if (!own) K.confetti(app.PERF.slow ? 10 : 26);
            app.changed();
            panel();
          });
          b.dataset.id = h.id;
          b.append(pic(homePic(h.id, here ? F.ho.c : -1)), el('b', null, tr('dn.h.' + h.id)), el('em', !own && !off && F.coins < h.cost ? 'no' : '', here ? tr('de.lives') : own ? tr('de.move') : off ? tr('need', { n: h.lv }) : `${h.cost} 🪙`));
          return b;
        }));
      } else {
        strip.replaceChildren(...R.DECORS.filter(d => d.g === tab).map(d => {
          const have = F.dx[d.id] || 0, off = !have && (lv < d.lv || !R.sold(d.id, now));
          const b = button(`dc${off ? ' off' : ''}`, null, () => {
            if (off) return say(lv < d.lv ? 'lv' : 'season', d.id);
            sel = sel === d.id ? '' : d.id;
            ghost = null;
            mark();
          });
          b.dataset.id = d.id;
          const em = have ? tr('de.shed', { n: have }) : lv < d.lv ? tr('need', { n: d.lv }) : !R.sold(d.id, now) ? tr('s' + d.se) : `${d.cost} 🪙`;
          b.append(pic(Q.icon(d.id)), el('b', null, tr('dn.' + d.id)), el('em', have ? 'have' : !off && F.coins < d.cost ? 'no' : '', em));
          return b;
        }));
      }
      strip.scrollLeft = x;
      mark();
    }
    const stamp = () => `${tab}|${app.F.coins}|${R.lvOf(app.F)}|${R.calendar(Date.now()).season}|${JSON.stringify(app.F.dx)}|${app.F.ho.k}|${app.F.de.length}`;
    // coins and seasons move on while the panel is open
    const tick = () => on && !carry && stamp() !== cardKey && cards();

    function start(t) {
      if (on || !app.home()) return;
      on = true;
      if (t) tab = t;
      sel = '';
      document.body.classList.add('deco');
      root.hidden = false;
      app.clear();
      panel();
      app.view();
      app.settle();
    }
    function stop() {
      if (!on) return;
      on = false;
      sel = '';
      carry = ghost = null;
      document.body.classList.remove('deco');
      root.hidden = true;
      app.view();
      app.redraw();
      app.settle();
    }
    // where a tired farmer lies down
    function bed(F) {
      const e = ['hammock', 'tent', 'fire'].map(k => F.de.find(q => q[0] === k)).find(Boolean);
      if (!e) return null;
      const [x, y] = R.middle(R.DECOR[e[0]], e[1], e[2]);
      return e[0] === 'hammock' ? [x + 0.12, y + 0.12] : e[0] === 'tent' ? [x + 0.2, y + 1.1] : [x + 0.62, y + 0.35];
    }
    function well(wx, wy) {
      for (const o of app.objs()) {
        if (o.t !== 'dec' || o.id !== 'well') continue;
        const p = A.P(o.x, o.y);
        if (Math.abs(wx - p[0]) < 24 && wy < p[1] + 8 && wy > p[1] - 58) return true;
      }
      return false;
    }
    return {
      get on() { return on; }, get tab() { return tab; }, get sel() { return sel; }, get ghost() { return ghost; }, get flats() { return flats; }, root,
      blocked: (x, y) => solid.has(key(Math.floor(x), Math.floor(y))),
      depth, build, clears, one, under, shine, grid, over, down, drag, up, cancel, hover, start, stop, tick, bed, well,
      lang: () => on && panel(),
      // for the tests
      take: id => ((tab = R.DECOR[id].g), panel(), (sel = id), mark()),
    };
  }
  window.FMDecor = { create };
})();

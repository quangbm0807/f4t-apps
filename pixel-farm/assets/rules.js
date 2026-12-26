// Pixel Farm rules: pure (no DOM, no network), so dev/test-farm.js can run them in Node.
// A farm is one plain object, saved in its owner's browser. Growth is never stepped: tick(F, now) moves every
// plant and animal by the time that went by, so a closed game, a hidden tab and an open one all grow alike.
(function (root) {
  const MIN = 60000;
  const DAY = 86400000;
  // again = planted and watered once, cut for ever: low prices, and it holds one harvest until somebody comes
  // t = minutes to ripen, w = how many waterings that takes, se = the season it likes (20% faster)
  const crop = (id, lv, t, cost, p, xp, w, se) => ({ id, lv, t: t * MIN, cost, p, xp, w, se, y: 4 });
  const CROPS = [
    crop('carrot', 1, 2, 4, 3, 2, 1, 3),
    { ...crop('spinach', 1, 3, 15, 1, 1, 1, 1), y: 3, again: 1 },
    crop('cabbage', 1, 5, 8, 5, 3, 1, 0),
    crop('potato', 2, 8, 12, 7, 4, 1, 0),
    crop('wheat', 2, 15, 14, 9, 6, 1, 3),
    crop('tomato', 3, 20, 20, 12, 7, 1, 1),
    crop('chili', 4, 25, 26, 15, 8, 1, 1),
    crop('corn', 5, 30, 30, 17, 10, 1, 1),
    { ...crop('tea', 5, 15, 90, 4, 4, 1, 0), y: 3, again: 1 },
    crop('berry', 6, 40, 40, 22, 12, 1, 0),
    crop('eggplant', 7, 60, 50, 28, 16, 2, 2),
    crop('sun', 8, 120, 70, 40, 24, 2, 2),
    crop('pine', 9, 150, 85, 48, 28, 2, 1),
    crop('pumpkin', 10, 180, 100, 57, 32, 2, 2),
    crop('melon', 11, 240, 120, 70, 40, 2, 1),
    { ...crop('lemon', 1, 30, 40, 2, 3, 1, 1), y: 3, tree: 1 },
    { ...crop('apple', 6, 480, 300, 14, 40, 1, 2), y: 10, tree: 1 },
    { ...crop('orange', 9, 480, 500, 18, 48, 1, 3), y: 10, tree: 1 },
    { ...crop('banana', 12, 480, 800, 22, 56, 1, 1), y: 10, tree: 1 },
  ];
  // it = what it gives, p = its price, eat = crops per meal (a meal lasts HOLD products), max = how many you may keep
  const ANIMALS = [
    { id: 'hen', lv: 1, cost: 60, t: 10, it: 'egg', p: 8, eat: 1, max: 4, xp: 2 },
    { id: 'duck', lv: 2, cost: 120, t: 15, it: 'duckegg', p: 12, eat: 1, max: 2, xp: 3 },
    { id: 'rabbit', lv: 3, cost: 220, t: 25, it: 'fur', p: 18, eat: 2, max: 2, xp: 4 },
    { id: 'pig', lv: 4, cost: 350, t: 30, it: 'mushroom', p: 24, eat: 3, max: 2, xp: 5 },
    { id: 'goose', lv: 5, cost: 500, t: 40, it: 'feather', p: 30, eat: 2, max: 2, xp: 6 },
    { id: 'sheep', lv: 6, cost: 700, t: 45, it: 'wool', p: 36, eat: 3, max: 2, xp: 7 },
    { id: 'goat', lv: 7, cost: 900, t: 50, it: 'goatmilk', p: 42, eat: 3, max: 2, xp: 8 },
    { id: 'cow', lv: 8, cost: 1200, t: 60, it: 'milk', p: 52, eat: 4, max: 2, xp: 10 },
    { id: 'hive', lv: 9, cost: 1600, t: 120, it: 'honey', p: 90, eat: 0, max: 2, xp: 16 },
    { id: 'buffalo', lv: 10, cost: 2000, t: 0, max: 1 },
    { id: 'horse', lv: 12, cost: 3000, t: 0, max: 1 },
    { id: 'dog', lv: 1, cost: 0, t: 0, max: 1 },
  ].map(a => ({ ...a, t: a.t * MIN }));
  const by = list => Object.fromEntries(list.map(x => [x.id, x]));
  const CROP = by(CROPS);
  const ANIMAL = by(ANIMALS);
  const PRICE = {};
  CROPS.forEach(c => (PRICE[c.id] = c.p));
  ANIMALS.forEach(a => a.it && (PRICE[a.it] = a.p));
  const ITEMS = Object.keys(PRICE);
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  const HOLD = 3; // products an animal keeps before it stops
  const PLOTS0 = 9;
  const PLOTS = 36;
  const TREES = 4;
  const POOPS = 4;
  const HELP_COIN = 2;
  const HELP_DAY = 20;
  const STEAL_DAY = 3; // tries per thief, per farm, per day
  const FINE = 5;
  const GIFT_DAY = 20;
  const PET_GAP = 30 * MIN;
  const SKIP_WAIT = 5 * MIN;
  const TOP_LV = 50;

  // ---------------------------------------------------------------- calendar: from the UTC clock, so a room always agrees
  const FARM_DAY = 8 * MIN; // a day on the farm
  const SEASON = 7 * FARM_DAY; // 56 minutes
  function calendar(now) {
    const d = Math.floor(now / FARM_DAY);
    const hour = ((now % FARM_DAY) / FARM_DAY) * 24;
    return { season: Math.floor(now / SEASON) % 4, day: (d % 7) + 1, hour, night: hour < 5 || hour >= 20 };
  }
  const dayOf = now => Math.floor(now / DAY);

  // ---------------------------------------------------------------- sky: weather, falling stars, the merchant's timetable.
  // All of it is worked out from the clock, so a room shares one sky without a host, and an absence can be replayed exactly.
  const SLOT = FARM_DAY / 2; // one kind of weather lasts half a farm day: from 8:00 (even slots: 20:00) for twelve farm hours
  const NIGHT_IN = FARM_DAY / 6; // farm nights begin at 20:00, that long before midnight
  const slotOf = now => Math.floor((now + NIGHT_IN) / SLOT);
  const slotAt = n => n * SLOT - NIGHT_IN;
  function mix(n, salt) {
    let h = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(salt + 1, 0xc2b2ae35);
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
    h = Math.imul(h ^ (h >>> 13), 0x297a2d39);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  const isStarry = q => mix(q, 1) < 0.25;
  // chances per season: rain (snow in winter), golden sun (daytime only), wind
  const ODDS = [[0.26, 0.2, 0.14], [0.2, 0.4, 0.1], [0.22, 0.2, 0.24], [0.22, 0.3, 0.12]];
  function rawSky(n) {
    const day = n % 2 === 1;
    if (!day && isStarry(n / 2)) return 'clear';
    const se = calendar(slotAt(n)).season;
    const [wet, sun, wind] = ODDS[se];
    const r = mix(n, 2);
    // the night between two seasons is never wet, so it cannot rain on the first morning of winter
    if (r < wet) return calendar(slotAt(n + 1) - 1).season !== se ? 'clear' : se === 3 ? 'snow' : 'rain';
    if (r < wet + sun) return day ? 'sun' : 'clear';
    return r < wet + sun + wind ? 'wind' : 'clear';
  }
  function skyAt(n) {
    const k = rawSky(n);
    return k !== 'rain' && n % 2 === 1 && rawSky(n - 1) === 'rain' ? 'rainbow' : k;
  }
  let skyN = -1, skyK = '';
  function weather(now) {
    const n = slotOf(now);
    if (n !== skyN) {
      skyN = n;
      skyK = skyAt(n);
    }
    return { k: skyK, from: slotAt(n), until: slotAt(n + 1) };
  }
  const isWet = k => k === 'rain' || k === 'snow';
  // how often it rained while somebody was away (a week at most)
  function rains(from, to) {
    let n = 0;
    for (let i = slotOf(Math.max(from, to - 7 * DAY)) + 1; slotAt(i) <= to; i++) if (isWet(skyAt(i))) n++;
    return n;
  }

  const STAR_MS = FARM_DAY / 80; // one star falls every 6 s and lies there for 15
  const STAR_LIE = STAR_MS * 2.5;
  const STAR_DAY = 12;
  function starNight(now) {
    let q = Math.floor((now + NIGHT_IN) / FARM_DAY);
    const span = i => ({ id: i, from: i * FARM_DAY - NIGHT_IN, until: i * FARM_DAY + (5 / 24) * FARM_DAY });
    while (!isStarry(q) || span(q).until <= now) q++;
    const s = span(q);
    return { ...s, on: now >= s.from };
  }
  // where they land, in world units around the middle of the farm, so every frame size shows them
  function stars(now) {
    const s = starNight(now);
    if (!s.on) return [];
    const out = [];
    for (let j = Math.floor(now / STAR_MS); j * STAR_MS > now - STAR_LIE; j--)
      if (j * STAR_MS >= s.from) out.push({ j, t: j * STAR_MS, wx: 300 + mix(j, 3) * 360, wy: 150 + mix(j, 4) * 310 });
    return out;
  }
  const starCoins = F => 4 + 2 * lvOf(F);
  function star(F, j, now) {
    daily(F, now);
    if (!stars(now).some(s => s.j === j) || F.day.sl.includes(j)) return no('gone');
    if (F.day.star >= STAR_DAY) return no('stars');
    F.day.sl = F.day.sl.concat(j).slice(-4);
    F.day.star++;
    hit(F, 'star');
    const c = starCoins(F);
    F.coins += c;
    return { ok: true, coins: c };
  }

  // the merchant comes once in five farm days, stays for one and pays double for three things
  const CART_MS = FARM_DAY;
  const ROUND = 5 * FARM_DAY;
  function merchant(now) {
    const at = h => h * ROUND + Math.floor(mix(h, 5) * (ROUND - CART_MS));
    let h = Math.floor(now / ROUND);
    if (now >= at(h) + CART_MS) h++;
    return { id: h, from: at(h), until: at(h) + CART_MS, on: now >= at(h) };
  }
  // the list is made once per visit (kept in the save), from what this farm can grow
  function wants(F, now) {
    const m = merchant(now);
    if (!m.on) return [];
    if (F.mc.id === m.id) return F.mc.w;
    const lv = lvOf(F);
    const pool = CROPS.filter(c => (c.tree ? F.tr.some(s => s.k === c.id) : c.lv <= lv)).slice(-7).map(c => [c.id, 8]);
    ANIMALS.forEach(a => a.it && owns(F, a.id) && pool.push([a.it, 3]));
    const w = [];
    for (let i = 0; i < 3 && pool.length; i++) w.push(pool.splice(Math.floor(mix(m.id, 6 + i) * pool.length), 1)[0]);
    F.mc = { id: m.id, w };
    return w;
  }
  const cartPrice = k => PRICE[k] * 2;
  function trade(F, k, n, now) {
    const w = wants(F, now).find(e => e[0] === k);
    if (!w || !(n > 0)) return no('gone');
    n = Math.min(Math.floor(n), w[1], F.inv[k] || 0);
    if (n < 1) return no('short');
    take(F, k, n);
    w[1] -= n;
    const c = cartPrice(k) * n;
    F.coins += c;
    hit(F, 'trade', n);
    hit(F, 'sell', n);
    return { ok: true, n, coins: c };
  }

  // ---------------------------------------------------------------- mini game: chicks on the run
  const CHICKS = 10;
  const HUNT_MS = 20000;
  const HUNT_DAY = 3;
  const huntLeft = (F, now) => (F.day && F.day.d === dayOf(now) ? HUNT_DAY - F.day.hunt : HUNT_DAY);
  const huntCoins = (F, n) => n * (1 + Math.ceil(lvOf(F) / 2)) + (n === CHICKS ? 5 + 3 * lvOf(F) : 0);
  function hunt(F, n, now) {
    daily(F, now);
    if (F.day.hunt >= HUNT_DAY) return no('hunt');
    n = int(n, 0, CHICKS);
    F.day.hunt++;
    const c = huntCoins(F, n);
    F.coins += c;
    F.xp += n;
    if (n) hit(F, 'chick', n);
    return { ok: true, n, coins: c, xp: n };
  }

  // ---------------------------------------------------------------- level
  const need = l => Math.round(20 * Math.pow(l, 1.7));
  function level(xp) {
    let l = 1;
    while (l < TOP_LV && xp >= need(l)) xp -= need(l++);
    return { lv: l, in: Math.floor(xp), of: need(l) };
  }
  const lvOf = F => level(F.xp).lv;

  // ---------------------------------------------------------------- a farm
  const plot = () => ({ k: '', g: 0, w: 0, b: 0, r: 0 });
  const beast = k => ({ k, g: 0, n: 0, f: 0, at: 0 });
  function fresh(now) {
    const F = {
      v: 1, t: now, coins: 50, xp: 0,
      p: Array.from({ length: PLOTS0 }, plot), tr: Array.from({ length: TREES }, plot),
      an: [{ ...beast('hen'), f: HOLD }, beast('dog')],
      inv: {}, barn: 0, up: { sp: 0, fe: 0 }, po: 0, pc: 0, fert: 1,
      or: [{ n: [['carrot', 4]], c: 25, x: 6 }, { at: now + MIN }, { at: now + 3 * MIN }],
      q: null, wk: null, day: null, log: [],
      de: [], dx: {}, ho: { k: 'cottage', c: -1, own: ['cottage'] }, // decorations: standing, in the shed; the house
      gd: { sad: 0, at: 0 }, // the sad card was shown, when the author was told (guard.js odd)
      ci: { d: 0, n: 0 }, ach: {}, al: [], // daily gifts taken, medals taken, plants ever harvested
      out: [], got: [],
      mc: { id: 0, w: [] },
      st: { harvest: 0, deliver: 0, help: 0, steal: 0, caught: 0, collect: 0, pet: 0, star: 0, chick: 0, trade: 0, gift: 0, hearts: 0 },
    };
    daily(F, now);
    return F;
  }
  const num = (v, lo, hi, d = lo) => (typeof v === 'number' && isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d);
  const int = (v, lo, hi, d) => Math.floor(num(v, lo, hi, d));
  function cleanSlot(s, tree) {
    const o = plot();
    const c = s && has(CROP, s.k) && CROP[s.k];
    if (!c || !!c.tree !== !!tree) return o;
    o.k = c.id;
    o.g = num(s.g, 0, c.t);
    o.w = num(s.w, 0, c.t);
    o.b = s.b ? 1 : 0;
    o.r = s.r ? 1 : 0;
    return o;
  }
  function cleanBeasts(list) {
    const n = {};
    return (Array.isArray(list) ? list : [])
      .filter(a => a && has(ANIMAL, a.k) && (n[a.k] = (n[a.k] || 0) + 1) <= ANIMAL[a.k].max)
      .map(a => ({ k: a.k, g: num(a.g, 0, ANIMAL[a.k].t), n: ANIMAL[a.k].it ? int(a.n, 0, HOLD) : 0, f: int(a.f, 0, HOLD), at: num(a.at, 0, 1e15) }));
  }
  // anything read from storage, a backup code or the network goes through here first
  function clean(o, now) {
    const F = fresh(now);
    if (!o || typeof o !== 'object' || !Array.isArray(o.p)) return null;
    F.t = num(o.t, 0, now, now);
    F.coins = int(o.coins, 0, 1e9);
    F.xp = int(o.xp, 0, 1e9);
    F.p = o.p.slice(0, PLOTS).map(s => cleanSlot(s));
    while (F.p.length < PLOTS0) F.p.push(plot());
    F.tr = F.tr.map((_, i) => cleanSlot(o.tr && o.tr[i], true));
    F.an = cleanBeasts(o.an);
    if (!F.an.some(a => a.k === 'dog')) F.an.push(beast('dog'));
    F.inv = {};
    ITEMS.forEach(k => {
      const n = o.inv && has(o.inv, k) ? int(o.inv[k], 0, 99999) : 0;
      if (n) F.inv[k] = n;
    });
    F.barn = int(o.barn, 0, BARNS);
    F.up = { sp: o.up && o.up.sp ? 1 : 0, fe: o.up && o.up.fe ? 1 : 0 };
    F.po = int(o.po, 0, POOPS);
    F.pc = int(o.pc, 0, 9);
    F.fert = int(o.fert, 0, 999);
    const okNeed = n => Array.isArray(n) && n.length > 0 && n.length < 4 && n.every(e => Array.isArray(e) && has(PRICE, e[0]) && e[1] >= 1 && e[1] <= 99);
    F.or = [0, 1, 2].map(i => {
      const r = o.or && o.or[i];
      if (r && okNeed(r.n)) return { n: r.n.map(e => [e[0], int(e[1], 1, 99)]), c: int(r.c, 1, 99999), x: int(r.x, 1, 9999) };
      return { at: num(r && r.at, 0, now + SKIP_WAIT, now) };
    });
    if (o.q && Array.isArray(o.q.a) && o.q.a.every(q => q && has(QUESTS, q.k))) F.q = { d: int(o.q.d, 0, 1e7), a: o.q.a.slice(0, 3).map(q => ({ k: q.k, n: int(q.n, 1, 999), v: int(q.v, 0, 999) })), ok: o.q.ok ? 1 : 0 };
    if (o.wk && Array.isArray(o.wk.a) && o.wk.a.length === 3 && o.wk.a.every(q => q && has(WEEK, q.k))) F.wk = { d: int(o.wk.d, 0, 1e7), a: o.wk.a.map(q => ({ k: q.k, n: WEEK[q.k], v: int(q.v, 0, WEEK[q.k]) })), ok: o.wk.ok ? 1 : 0 };
    if (o.gd) F.gd = { sad: o.gd.sad ? 1 : 0, at: num(o.gd.at, 0, 1e15) };
    if (o.ci) F.ci = { d: int(o.ci.d, 0, 1e7), n: int(o.ci.n, 0, 1e6) };
    ACH.forEach(a => {
      const t = o.ach && has(o.ach, a.id) ? int(o.ach[a.id], 0, 3) : 0;
      if (t) F.ach[a.id] = t;
    });
    cleanDeco(F, o);
    F.al = CROPS.map(c => c.id).filter(k => Array.isArray(o.al) && o.al.includes(k));
    const dy = o.day;
    if (dy && typeof dy === 'object') F.day = { d: int(dy.d, 0, 1e7), help: int(dy.help, 0, 999), gift: int(dy.gift, 0, 999), th: dy.th && typeof dy.th === 'object' ? { ...dy.th } : {}, star: int(dy.star, 0, 99), hunt: int(dy.hunt, 0, 99), wi: dy.wi ? 1 : 0, he: (Array.isArray(dy.he) ? dy.he : []).map(String).slice(-60), sl: (Array.isArray(dy.sl) ? dy.sl : []).map(j => int(j, 0, 1e12)).slice(-4) };
    if (o.mc && Array.isArray(o.mc.w)) F.mc = { id: int(o.mc.id, 0, 1e12), w: o.mc.w.filter(e => Array.isArray(e) && has(PRICE, e[0])).slice(0, 3).map(e => [e[0], int(e[1], 0, 8)]) };
    F.log = (Array.isArray(o.log) ? o.log : []).filter(e => e && typeof e.a === 'string' && typeof e.w === 'string').slice(-30);
    F.out = (Array.isArray(o.out) ? o.out : []).filter(e => e && e.id && e.to && has(PRICE, e.k) && e.n > 0).slice(-GIFT_DAY);
    F.got = (Array.isArray(o.got) ? o.got : []).map(String).slice(-100);
    Object.keys(F.st).forEach(k => (F.st[k] = int(o.st && o.st[k], 0, 1e9)));
    daily(F, now);
    return F;
  }
  // what a visitor is sent: the farm without the purse, the barn or anybody's name. Progress, never clock times.
  function pub(F) {
    const s = a => (a.k ? { k: a.k, g: Math.round(a.g), w: Math.round(a.w), b: a.b, r: a.r } : { k: '' });
    return { xp: F.xp, p: F.p.map(s), tr: F.tr.map(s), an: F.an.map(a => ({ k: a.k, g: Math.round(a.g), n: a.n, f: a.f })), up: F.up, po: F.po, de: F.de, ho: { k: F.ho.k, c: F.ho.c } };
  }

  // ---------------------------------------------------------------- barn
  const BARNS = 12;
  const cap = F => 60 + 20 * F.barn;
  const count = F => Object.values(F.inv).reduce((a, b) => a + b, 0);
  const room = F => Math.max(0, cap(F) - count(F));
  const put = (F, k, n) => (F.inv[k] = (F.inv[k] || 0) + n);
  function take(F, k, n) {
    if ((F.inv[k] || 0) < n) return false;
    F.inv[k] -= n;
    if (!F.inv[k]) delete F.inv[k];
    return true;
  }
  const barnCost = F => Math.round((120 * Math.pow(F.barn + 1, 1.4)) / 10) * 10;
  const no = why => ({ ok: false, why });

  // ---------------------------------------------------------------- plants (0..35 = plots, 100.. = fruit trees)
  const slot = (F, i) => (i >= 100 ? F.tr[i - 100] : F.p[i]);
  const SUN_UP = 1.25; // golden sun: plants; wind: animals
  const WIND_UP = 1.25;
  const owns = (F, k) => F.an.some(a => a.k === k);
  const speed = (F, c, now) => (calendar(now).season === c.se ? 1.2 : 1) * (weather(now).k === 'sun' ? SUN_UP : 1) * (owns(F, 'buffalo') ? 1.1 : 1);
  function status(s) {
    if (!s || !s.k) return 'empty';
    if (s.g >= CROP[s.k].t) return 'ripe';
    return s.g >= s.w ? 'dry' : 'grow';
  }
  function leftOf(F, s, now) {
    if (!s.k) return 0;
    const c = CROP[s.k];
    let left = c.t - s.g, t = now;
    for (let i = 0; i < 500 && left > 0; i++) {
      const end = Math.min(weather(t).until, (Math.floor(t / SEASON) + 1) * SEASON);
      const v = speed(F, c, t);
      if (left <= (end - t) * v) return t + left / v - now;
      left -= (end - t) * v;
      t = end;
    }
    return t - now;
  }
  // carrots are on the house for a farmer with nothing left, so nobody can get stuck
  const seedCost = (F, c) => (c.id === 'carrot' && F.coins < c.cost ? 0 : c.cost);
  function plant(F, i, k) {
    const s = slot(F, i);
    const c = has(CROP, k) && CROP[k];
    if (!s || !c || !!c.tree !== i >= 100) return no('bad');
    if (s.k) return no('busy');
    if (lvOf(F) < c.lv) return no('lv');
    const cost = seedCost(F, c);
    if (F.coins < cost) return no('coins');
    F.coins -= cost;
    Object.assign(s, plot(), { k });
    if (F.up.sp) s.w = c.t;
    hit(F, 'plant');
    return { ok: true, cost };
  }
  // how far one watering lets a plant grow
  const wetTo = (c, g) => Math.min(c.t, (Math.floor((g * c.w) / c.t + 1e-6) + 1) * (c.t / c.w));
  function water(F, i) {
    const s = slot(F, i);
    if (status(s) !== 'dry') return no('wet');
    const c = CROP[s.k];
    s.w = wetTo(c, s.g);
    hit(F, 'water');
    return { ok: true };
  }
  function debug(F, i) {
    const s = slot(F, i);
    if (!s || !s.b) return no('bad');
    s.b = 0;
    F.xp += 1;
    return { ok: true, xp: 1 };
  }
  function harvest(F, i) {
    const s = slot(F, i);
    if (status(s) !== 'ripe') return no('raw');
    const c = CROP[s.k];
    const luck = weather(F.t).k === 'rainbow' ? 1 : 0;
    const n = Math.max(1, c.y - s.b - s.r) + luck;
    if (room(F) < n) return no('full');
    put(F, s.k, n);
    F.xp += c.xp;
    F.st.harvest++;
    if (!F.al.includes(c.id)) F.al.push(c.id);
    Object.assign(s, plot(), c.tree || c.again ? { k: c.id, w: F.up.sp || c.again ? c.t : 0 } : null);
    hit(F, 'harvest');
    return { ok: true, k: c.id, n, xp: c.xp, luck };
  }
  // the shovel: whatever grows there is gone, the spot is free again
  function dig(F, i) {
    const s = slot(F, i);
    if (!s || !s.k) return no('bad');
    const k = s.k;
    Object.assign(s, plot());
    return { ok: true, k };
  }
  function fertilize(F, i) {
    const s = slot(F, i);
    if (!s || !s.k || status(s) === 'ripe') return no('bad');
    if (!F.fert) return no('fert');
    const c = CROP[s.k];
    F.fert--;
    s.g = Math.min(c.t, s.g + c.t / 4);
    s.w = Math.max(s.w, s.g);
    return { ok: true };
  }
  const landCost = F => Math.round((25 * Math.pow(F.p.length - PLOTS0 + 1, 1.45)) / 5) * 5;
  const landLv = F => 1 + Math.floor((F.p.length - PLOTS0) / 3);
  function land(F) {
    if (F.p.length >= PLOTS) return no('max');
    if (lvOf(F) < landLv(F)) return no('lv');
    const cost = landCost(F);
    if (F.coins < cost) return no('coins');
    F.coins -= cost;
    F.p.push(plot());
    return { ok: true, cost };
  }

  // ---------------------------------------------------------------- animals
  const hungry = a => ANIMAL[a.k].eat > 0 && a.f === 0 && a.n < HOLD;
  function buy(F, k) {
    const a = has(ANIMAL, k) && ANIMAL[k];
    if (!a || !a.cost) return no('bad');
    if (F.an.filter(x => x.k === k).length >= a.max) return no('max');
    if (lvOf(F) < a.lv) return no('lv');
    if (F.coins < a.cost) return no('coins');
    F.coins -= a.cost;
    F.an.push(beast(k));
    return { ok: true, cost: a.cost };
  }
  // a meal is made of the cheapest crops in the barn
  function feed(F, j, quiet) {
    const a = F.an[j];
    if (!a || !hungry(a)) return no('fed');
    let want = ANIMAL[a.k].eat;
    const food = CROPS.filter(c => F.inv[c.id]).sort((x, y) => x.p - y.p);
    if (food.reduce((s, c) => s + F.inv[c.id], 0) < want) return no('food');
    const ate = food[0].id;
    for (const c of food) {
      const n = Math.min(want, F.inv[c.id]);
      take(F, c.id, n);
      want -= n;
      if (!want) break;
    }
    a.f = HOLD;
    if (!quiet) hit(F, 'feed');
    return { ok: true, k: ate };
  }
  function collect(F, j) {
    const a = F.an[j];
    if (!a || !a.n || !ANIMAL[a.k].it) return no('none');
    const n = Math.min(a.n, room(F));
    if (!n) return no('full');
    const A = ANIMAL[a.k];
    a.n -= n;
    put(F, A.it, n);
    F.xp += A.xp * n;
    F.pc += n;
    if (F.pc >= 4) {
      F.pc = 0;
      F.po = Math.min(POOPS, F.po + 1);
    }
    hit(F, 'collect', n);
    return { ok: true, k: A.it, n, xp: A.xp * n };
  }
  function pet(F, j, now) {
    const a = F.an[j];
    if (!a) return no('bad');
    if (a.at > now) a.at = 0; // the clock was ahead back then
    if (now - a.at < PET_GAP) return no('petted');
    a.at = now;
    const A = ANIMAL[a.k];
    if (A.t && (a.f || !A.eat) && a.n < HOLD) a.g = Math.min(A.t, a.g + A.t / 10);
    F.xp += 1;
    hit(F, 'pet');
    return { ok: true, xp: 1 };
  }
  function scoop(F) {
    if (!F.po) return no('none');
    F.po--;
    F.fert++;
    return { ok: true };
  }
  function growBeast(F, a, dt) {
    const A = ANIMAL[a.k];
    if (!A.t) return;
    for (let i = 0; i < HOLD + 1 && dt > 0 && a.n < HOLD; i++) {
      if (A.eat && !a.f) {
        if (!F.up.fe || !F.inv || !feed(F, F.an.indexOf(a), true).ok) return;
      }
      const can = A.eat ? Math.min(a.f, HOLD - a.n) : HOLD - a.n;
      const made = Math.min(can, Math.floor((a.g + dt) / A.t));
      const rest = a.g + dt - made * A.t;
      a.n += made;
      if (A.eat) a.f -= made;
      a.g = made < can ? rest : 0;
      dt = made < can ? 0 : rest;
    }
    if (a.n >= HOLD) a.g = 0;
  }

  // ---------------------------------------------------------------- time
  function grow(F, dt, at, sky) {
    const wet = isWet(sky);
    for (const list of [F.p, F.tr])
      for (const s of list) {
        if (!s.k) continue;
        const c = CROP[s.k];
        if (s.g >= c.t) continue;
        if (F.up.sp) s.w = c.t;
        const top = wet ? c.t : s.w;
        if (s.g < top) s.g = Math.min(top, s.g + dt * speed(F, c, at));
        // rain leaves the soil as wet as one watering would
        if (wet) s.w = Math.max(s.w, wetTo(c, s.g));
      }
    const bd = sky === 'wind' ? dt * WIND_UP : dt;
    F.an.forEach(a => growBeast(F, a, bd));
  }
  // F.t can sit in the future when the device clock was changed: then nothing grows, and time starts from now again
  function tick(F, now, rand) {
    const dt = Math.max(0, now - F.t);
    // one stretch of weather (and season) after the other. A week is more than enough for everything to finish
    for (let a = Math.max(F.t, now - 7 * DAY); a < now; ) {
      const w = weather(a);
      const b = Math.min(now, w.until, (Math.floor(a / SEASON) + 1) * SEASON);
      grow(F, b - a, a, w.k);
      a = b;
    }
    F.t = now;
    if (F.or && rand) {
      F.or.forEach((o, i) => !o.n && now >= o.at && (F.or[i] = order(F, rand)));
      daily(F, now);
    }
    return dt;
  }
  // grubs only come while the owner is there to see them, and never to the quick crops
  function grubs(F, dt, rand) {
    let n = 0;
    F.p.forEach(s => {
      if (s.k && !s.b && CROP[s.k].t > 5 * MIN && status(s) === 'grow' && rand() < (dt / MIN) * 0.012) {
        s.b = 1;
        n++;
      }
    });
    return n;
  }

  // ---------------------------------------------------------------- orders
  function order(F, rand) {
    const lv = lvOf(F);
    const crops = CROPS.filter(c => (c.tree ? F.tr.some(s => s.k === c.id) : c.lv <= lv));
    // mostly what was unlocked lately, sometimes an old crop
    const pool = crops.slice(-6).map(c => [c.id, 3 + Math.floor(rand() * Math.min(6, 2 + lv / 2))]);
    ANIMALS.forEach(a => a.it && owns(F, a.id) && pool.push([a.it, 1 + Math.floor(rand() * HOLD)]));
    const n = [];
    const kinds = pool.length > 1 && rand() < 0.55 ? 2 : 1;
    for (let i = 0; i < kinds; i++) n.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
    const v = n.reduce((s, [k, q]) => s + PRICE[k] * q, 0);
    return { n, c: Math.round(v * 1.6 + 5), x: Math.round(v * 0.2 + 2) };
  }
  const canDeliver = (F, o) => !!o && !!o.n && o.n.every(([k, q]) => (F.inv[k] || 0) >= q);
  const orderCoins = (F, o) => Math.round(o.c * (owns(F, 'horse') ? 1.2 : 1));
  function deliver(F, i, now) {
    const o = F.or[i];
    if (!canDeliver(F, o)) return no('short');
    o.n.forEach(([k, q]) => take(F, k, q));
    const c = orderCoins(F, o);
    F.coins += c;
    F.xp += o.x;
    F.st.deliver++;
    F.or[i] = { at: now + 8000 };
    hit(F, 'deliver');
    return { ok: true, coins: c, xp: o.x };
  }
  function skip(F, i, now) {
    if (!F.or[i] || !F.or[i].n) return no('bad');
    F.or[i] = { at: now + SKIP_WAIT };
    return { ok: true };
  }
  function sell(F, k, n) {
    if (!has(PRICE, k) || !(n > 0) || !take(F, k, n)) return no('short');
    F.coins += PRICE[k] * n;
    hit(F, 'sell', n);
    return { ok: true, coins: PRICE[k] * n };
  }
  const UPS = { sp: { lv: 5, cost: 1200 }, fe: { lv: 7, cost: 1500 } };
  function upgrade(F, k) {
    if (k === 'barn') {
      if (F.barn >= BARNS) return no('max');
      const cost = barnCost(F);
      if (F.coins < cost) return no('coins');
      F.coins -= cost;
      F.barn++;
      return { ok: true, cost };
    }
    const u = has(UPS, k) && UPS[k];
    if (!u || F.up[k]) return no('max');
    if (lvOf(F) < u.lv) return no('lv');
    if (F.coins < u.cost) return no('coins');
    F.coins -= u.cost;
    F.up[k] = 1;
    const now = k === 'sp' ? 'water' : 'feed'; // nobody has to do that by hand any more: the job counts as done
    if (F.q) F.q.a.forEach(q => q.k === now && q.v < q.n && jobs(F, now, q.n));
    return { ok: true, cost: u.cost };
  }

  // ---------------------------------------------------------------- three jobs for today, three for the week
  const QUESTS = { harvest: 15, water: 12, deliver: 3, feed: 3, pet: 4, collect: 5, plant: 12, sell: 15, chick: 15 };
  const WEEK = { harvest: 120, deliver: 15, collect: 40, pet: 25, chick: 60, plant: 80 };
  const WEEK_FERT = 5;
  const questPay = F => 30 + 10 * lvOf(F);
  const weekPay = F => 100 + 30 * lvOf(F);
  const weekOf = now => Math.floor((dayOf(now) + 3) / 7); // day 0 was a Thursday: weeks begin on Monday
  const weekEnd = now => ((weekOf(now) + 1) * 7 - 3) * DAY;
  const three = (list, keys, d, step) => [0, step, step * 2].map(i => keys[(i + d) % keys.length]).map(k => ({ k, n: list[k], v: 0 }));
  function daily(F, now) {
    const d = dayOf(now), w = weekOf(now);
    if (!F.day || F.day.d !== d) F.day = { d, help: 0, gift: 0, th: {}, star: 0, hunt: 0, sl: [], he: [], wi: 0 };
    // sprinklers and the feeder leave nothing to water or feed
    if (!F.q || F.q.d !== d) F.q = { d, ok: 0, a: three(QUESTS, Object.keys(QUESTS).filter(k => !(k === 'water' && F.up.sp) && !(k === 'feed' && F.up.fe)), d, 3) };
    if (!F.wk || F.wk.d !== w) F.wk = { d: w, ok: 0, a: three(WEEK, Object.keys(WEEK), w, 2) };
  }
  function jobs(F, k, n) {
    [[F.q, questPay, 0], [F.wk, weekPay, WEEK_FERT]].forEach(([l, pay, fert]) => {
      if (!l) return;
      l.a.forEach(q => {
        if (q.k !== k || q.v >= q.n) return;
        q.v = Math.min(q.n, q.v + n);
        if (q.v === q.n) F.coins += pay(F);
      });
      if (!l.ok && l.a.every(q => q.v >= q.n)) {
        l.ok = 1;
        F.coins += pay(F) * 2;
        F.fert += fert;
      }
    });
  }
  const COUNTED = ['collect', 'pet', 'star', 'chick', 'trade'];
  function hit(F, k, n = 1) {
    if (COUNTED.includes(k)) F.st[k] += n;
    jobs(F, k, n);
  }

  // ---------------------------------------------------------------- the gift of the day: seven in a row, then again.
  // A missed day costs nothing: this is a game to leave alone
  function dayGift(F, i) {
    const c = 20 + 10 * lvOf(F);
    return [{ coins: c, fert: 0 }, { coins: 0, fert: 2 }, { coins: c * 2, fert: 0 }, { coins: 0, fert: 3 }, { coins: c * 3, fert: 0 }, { coins: 0, fert: 4 }, { coins: c * 6, fert: 5 }][i];
  }
  const canCheck = (F, now) => (F.ci.n < 1 || F.ci.d !== dayOf(now) ? 1 : 0);
  const paid = (F, r) => {
    F.coins += r.coins;
    F.fert = Math.min(999, F.fert + r.fert);
    return { ok: true, ...r };
  };
  function checkin(F, now) {
    if (!canCheck(F, now)) return no('done');
    const i = F.ci.n % 7;
    F.ci = { d: dayOf(now), n: F.ci.n + 1 };
    return { ...paid(F, dayGift(F, i)), day: i + 1 };
  }

  const HOMES = [['cottage', 0, 1], ['candy', 600, 3], ['mush', 900, 4], ['grass', 900, 4], ['pumpkin', 1200, 5], ['log', 1200, 5], ['stilt', 1500, 6], ['tiled', 1800, 6], ['floor2', 2500, 7], ['floor3', 4000, 9], ['villa', 7000, 11], ['modern', 9000, 13], ['castle', 15000, 15]].map(([id, cost, lv]) => ({ id, cost, lv }));

  // ---------------------------------------------------------------- medals: bronze, silver, gold
  const ach = (id, n, v) => ({ id, n, v: v || (F => F.st[id]) });
  const ACH = [
    ach('level', [5, 10, 20], lvOf), ach('days', [7, 30, 100], F => F.ci.n), ach('harvest', [50, 500, 5000]), ach('kinds', [5, 12, CROPS.length], F => F.al.length),
    ach('land', [12, 24, PLOTS], F => F.p.length), ach('beasts', [4, 8, ANIMALS.length], F => new Set(F.an.map(a => a.k)).size), ach('collect', [40, 400, 3000]), ach('pet', [30, 300, 2000]),
    ach('deliver', [10, 100, 600]), ach('trade', [10, 60, 300]), ach('help', [10, 100, 600]), ach('gift', [5, 50, 200]),
    ach('steal', [5, 40, 200]), ach('caught', [1, 10, 50]), ach('star', [12, 100, 600]), ach('chick', [20, 200, 1000]),
    ach('deco', [10, 40, 100], F => F.de.length), ach('homes', [2, 5, HOMES.length], F => F.ho.own.length), ach('hearts', [5, 50, 300]),
  ];
  const ACH_PAY = [{ coins: 100, fert: 1 }, { coins: 500, fert: 3 }, { coins: 2000, fert: 8 }];
  const medals = F => Object.values(F.ach).reduce((a, b) => a + b, 0);
  const medalReady = (F, a) => (t => t < 3 && a.v(F) >= a.n[t])(F.ach[a.id] || 0);
  function medal(F, id) {
    const a = ACH.find(x => x.id === id);
    if (!a || !medalReady(F, a)) return no('bad');
    F.ach[id] = (F.ach[id] || 0) + 1;
    return { ...paid(F, ACH_PAY[F.ach[id] - 1]), tier: F.ach[id] };
  }

  // ---------------------------------------------------------------- decorating: things on whole tiles, and the farmhouse
  // g = shelf, big = two by two tiles, h = height on the screen (what is behind it is hidden), se = sold in that season only
  const DECORS = [];
  const shelf = (g, list) => list.forEach(([id, cost, lv, h, o]) => DECORS.push({ id, g, cost, lv, h: h || 0, big: 0, se: -1, ...o }));
  shelf('fence', [['picket', 20, 2], ['rail', 12, 1], ['bam', 15, 1], ['hedge', 25, 2], ['bloom', 40, 4], ['stone', 30, 3], ['brick', 45, 5], ['iron', 55, 6], ['candy', 50, 5], ['gate', 120, 2]]);
  shelf('path', [['sand', 5, 1], ['pebble', 10, 1], ['plank', 12, 2], ['tile', 15, 2], ['redbrick', 18, 3], ['petals', 25, 3], ['checker', 25, 4]]);
  shelf('plant', [['tulip', 80, 1], ['rose', 90, 2], ['lavender', 90, 2], ['hydra', 110, 3], ['cactus', 70, 2], ['shroom', 100, 3], ['ball', 150, 3], ['topiary', 220, 4], ['bonsai', 260, 5], ['bamboo', 180, 4, 74], ['pine', 350, 6, 90], ['cherry', 450, 6, 82, { big: 1 }], ['maple', 450, 6, 82, { big: 1 }]]);
  shelf('yard', [['bench', 180, 2], ['picnic', 260, 3], ['hammock', 500, 4], ['swing', 600, 5, 56], ['table', 420, 4, 74], ['tent', 700, 6, 54, { big: 1 }], ['grill', 300, 4], ['slide', 650, 6, 54], ['bike', 320, 4], ['barrel', 140, 2], ['crate', 160, 2], ['wheel', 200, 3], ['kennel', 380, 4], ['mail', 200, 2, 50], ['sign', 120, 1], ['scope', 550, 6], ['radio', 800, 5]]);
  shelf('light', [['torch', 90, 2, 58], ['lamp', 120, 2, 70], ['light', 150, 3, 46], ['toro', 240, 4, 56], ['hoian', 280, 4, 48], ['fire', 450, 4]]);
  shelf('show', [['pin', 60, 1, 56], ['gnome', 160, 2], ['bird', 140, 2, 70], ['scare', 350, 3, 60], ['bunting', 180, 3, 46], ['arch', 400, 4, 58], ['pool', 600, 5], ['well', 900, 6, 58], ['fountain', 1500, 8, 54], ['hen', 2000, 9], ['mill', 2500, 10, 108, { big: 1 }], ['gazebo', 2800, 11, 100, { big: 1 }], ['house2', 3000, 12, 88, { big: 1 }], ['balloon', 3500, 13, 104, { big: 1 }], ['pumpk', 150, 1, 0, { se: 2 }], ['snow', 150, 1, 56, { se: 3 }]]);
  const DECOR = Object.fromEntries(DECORS.map(d => [d.id, d]));
  const DECO_MAX = 160;
  // what already stands on the farm: [x0, y0, x1, y1] in whole tiles. The house keeps room for the biggest one
  const TAKEN = [[0, 0, 3, 3], [-3, 6, 2, 9], [5, 7, 12, 13], [6, -1, 12, 4], [14, 7, 18, 11], [5, 5, 5, 30], [2, 11, 2, 11], [2, 13, 2, 13], [0, 12, 0, 12], [0, 14, 0, 14],
    [-1, 4, -1, 4], [1, 4, 2, 4], [5, 4, 5, 4], [14, 12, 14, 12], [6, 15, 7, 16], [9, 15, 9, 15], [14, 3, 14, 3], [3, 10, 3, 10], [3, 7, 3, 8]];
  const onRoad = (x, y) => x === 4 || y === 5;
  // the middle of what must stay in sight: plots, fruit trees, animals
  const SEEN = [[2.6, 11.4], [2.6, 13.4], [0.6, 12.4], [0.6, 14.4], [2.6, 4.3], [1.2, 4.4], [3.5, 3.9], [-0.1, 4.5], [14.4, 12], [15.9, 11.8], [6.3, 15.4], [7.7, 16], [9.6, 15.8], [14.7, 3.7], [3.1, 10.1], [15.6, 8.7], [16.6, 10], [10.3, 1.4], [11.4, 0], [7.3, 2.9], [9, 3.7], [9.6, 0.1], [12.1, 1.2], [12.2, 3.4], [8.7, 1.9], [7.7, 0.4], [10.6, 2.8]];
  for (let i = 0; i < 36; i++) SEEN.push([5.9 + ((i % 6) + 0.5) * 1.2, 6.7 + (Math.floor(i / 6) + 0.5) * 1.2]);
  const covers = (d, x, y) => d.h > 40 && SEEN.some(([a, b]) => {
    const up = (x + y - a - b) * 16; // how far behind it stands, in pixels of the screen
    return up > 0 && up < d.h - 8 && Math.abs(x - y - a + b) * 32 < (d.big ? 40 : 26);
  });
  const middle = (d, x, y) => (d.big ? [x + 1, y + 1] : [x + 0.5, y + 0.5]);
  const cells = (d, x, y) => (d.big ? [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]] : [[x, y]]);
  const ground = (x, y) => {
    const a = (x - y) * 32 + 490, b = (x + y + 1) * 16 + 92;
    return a >= 36 && a <= 944 && b >= 70 && b <= 600 && !TAKEN.some(t => x >= t[0] && x <= t[2] && y >= t[1] && y <= t[3]);
  };
  // '' = it may stand there, else why not. The garden arch is the only thing that spans the road
  function spot(id, x, y) {
    const d = DECOR[id];
    if (!d || !Number.isInteger(x) || !Number.isInteger(y)) return 'block';
    if (!cells(d, x, y).every(([a, b]) => ground(a, b) && (id === 'arch' || !onRoad(a, b)))) return 'block';
    return covers(d, ...middle(d, x, y)) ? 'cover' : '';
  }
  // things lie in two layers: a path may run under everything but another path
  const flat = id => DECOR[id].g === 'path';
  const decoAt = (F, x, y, low) => F.de.find(e => flat(e[0]) === !!low && cells(DECOR[e[0]], e[1], e[2]).some(c => c[0] === x && c[1] === y));
  function fits(F, id, x, y, skip) {
    const why = spot(id, x, y);
    if (why) return why;
    return cells(DECOR[id], x, y).every(([a, b]) => (e => !e || e === skip)(F.de.find(e => e !== skip && flat(e[0]) === flat(id) && cells(DECOR[e[0]], e[1], e[2]).some(c => c[0] === a && c[1] === b)))) ? '' : 'busy';
  }
  const sold = (id, now) => DECOR[id].se < 0 || calendar(now).season === DECOR[id].se;
  function place(F, id, x, y, f, now) {
    const d = has(DECOR, id) && DECOR[id];
    if (!d) return no('bad');
    const why = fits(F, id, x, y);
    if (why) return no(why);
    if (F.de.length >= DECO_MAX) return no('many');
    let cost = 0;
    if (F.dx[id]) {
      if (!--F.dx[id]) delete F.dx[id];
    } else {
      if (lvOf(F) < d.lv) return no('lv');
      if (!sold(id, now)) return no('season');
      if (F.coins < d.cost) return no('coins');
      F.coins -= cost = d.cost;
    }
    F.de.push([id, x, y, f ? 1 : 0]);
    return { ok: true, cost };
  }
  // into the shed; it can be put up again for nothing
  function lift(F, e) {
    const i = F.de.indexOf(e);
    if (i < 0) return no('bad');
    F.de.splice(i, 1);
    F.dx[e[0]] = (F.dx[e[0]] || 0) + 1;
    return { ok: true };
  }
  function shift(F, e, x, y) {
    if (!F.de.includes(e)) return no('bad');
    const why = fits(F, e[0], x, y, e);
    if (why) return no(why);
    e[1] = x;
    e[2] = y;
    return { ok: true };
  }
  const ROOFS = 8;
  function moveIn(F, id) {
    const h = HOMES.find(q => q.id === id);
    if (!h) return no('bad');
    if (!F.ho.own.includes(id)) {
      if (lvOf(F) < h.lv) return no('lv');
      if (F.coins < h.cost) return no('coins');
      F.coins -= h.cost;
      F.ho.own.push(id);
    }
    F.ho.k = id;
    F.ho.c = -1;
    return { ok: true };
  }
  const paintRoof = (F, c) => (F.ho.c = int(c, -1, ROOFS - 1));
  // a coin into the wishing well, once a day
  function wish(F, now, rand) {
    daily(F, now);
    if (F.day.wi) return no('wished');
    F.day.wi = 1;
    const q = rand();
    return paid(F, q < 0.6 ? { coins: 10 + 5 * lvOf(F), fert: 0 } : q < 0.9 ? { coins: 0, fert: 1 } : { coins: 60 + 20 * lvOf(F), fert: 1 });
  }
  function cleanDeco(F, o) {
    if (Array.isArray(o.de)) o.de.slice(0, DECO_MAX).forEach(e => Array.isArray(e) && has(DECOR, e[0]) && !fits(F, e[0], e[1], e[2]) && F.de.push([e[0], e[1], e[2], e[3] ? 1 : 0]));
    DECORS.forEach(d => {
      const n = o.dx && has(o.dx, d.id) ? int(o.dx[d.id], 0, 999) : 0;
      if (n) F.dx[d.id] = n;
    });
    if (!o.ho) return;
    const own = HOMES.map(h => h.id).filter(k => k === 'cottage' || (Array.isArray(o.ho.own) && o.ho.own.includes(k)) || o.ho.k === k);
    F.ho = { k: own.includes(o.ho.k) ? o.ho.k : 'cottage', c: int(o.ho.c, -1, ROOFS - 1, -1), own };
  }

  // ---------------------------------------------------------------- neighbours (the farm's owner runs these)
  const note = (F, a, w, k, now) => {
    F.log.push({ a, w, k: k || '', t: now });
    if (F.log.length > 30) F.log.shift();
  };
  function guest(F, a, i, from, now, rand) {
    daily(F, now);
    if (a === 'water' || a === 'bug') {
      const r = a === 'water' ? water(F, i) : debug(F, i);
      if (r.ok) note(F, a, from, slot(F, i).k, now);
      return r;
    }
    if (a === 'pet') {
      const r = pet(F, i, now);
      if (r.ok) note(F, a, from, F.an[i].k, now);
      return r;
    }
    if (a === 'heart') { // one a day from everybody; it is worth nothing but joy
      if (F.day.he.includes(from)) return no('loved');
      F.day.he = F.day.he.concat(from).slice(-60);
      F.st.hearts++;
      note(F, a, from, '', now);
      return { ok: true };
    }
    if (a !== 'steal') return no('bad');
    const s = slot(F, i);
    if (status(s) !== 'ripe') return no('raw');
    if (s.r) return no('robbed');
    const n = has(F.day.th, from) ? F.day.th[from] : 0;
    if (n >= STEAL_DAY) return no('limit');
    F.day.th[from] = n + 1;
    if (rand() < 0.2 + (owns(F, 'goose') ? 0.15 : 0)) {
      F.coins += FINE;
      note(F, 'bite', from, s.k, now);
      return no('dog');
    }
    s.r = 1;
    note(F, 'steal', from, s.k, now);
    return { ok: true, k: s.k };
  }

  const api = {
    MIN, DAY, FARM_DAY, SEASON, dig, CROPS, CROP, ANIMALS, ANIMAL, PRICE, ITEMS, HOLD, SLOT, STAR_DAY, CHICKS, HUNT_MS, HUNT_DAY, PLOTS0, PLOTS, TREES, POOPS, HELP_COIN, HELP_DAY, STEAL_DAY, FINE, GIFT_DAY, BARNS, UPS, QUESTS, WEEK, WEEK_FERT, ACH,
    weather, isWet, rains, starNight, stars, star, starCoins, merchant, wants, cartPrice, trade, hunt, huntLeft, huntCoins,
    calendar, dayOf, need, level, lvOf, fresh, clean, pub, cap, count, room, put, take, barnCost, slot, owns, speed, status, leftOf, seedCost,
    plant, water, debug, harvest, fertilize, landCost, landLv, land, hungry, buy, feed, collect, pet, scoop, tick, grubs, order, canDeliver, orderCoins,
    deliver, skip, sell, upgrade, questPay, weekPay, weekEnd, dayGift, canCheck, checkin, medals, medalReady, medal, DECORS, DECOR, DECO_MAX, HOMES, ROOFS, middle, cells, ground, spot, fits, flat, decoAt, sold, place, lift, shift, moveIn, paintRoof, wish, daily, hit, note, guest, has,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FM = api;
})(typeof window === 'undefined' ? globalThis : window);

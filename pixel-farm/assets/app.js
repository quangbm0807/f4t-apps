// Pixel Farm: every browser owns one farm (rules.js) and is the only judge of it. There is no room host:
// a visitor gets a copy (FARM), asks for things (ACT) and the farm's owner answers (RES).
const K = window.F4TKit;
const R = window.FM;
const A = window.FMArt;
const { $, el } = K;
const GAME_ID = 'pixel-farm';
const GAME_NAME = 'Pixel Farm';
const VER = window.F4TChangelog ? window.F4TChangelog.version(GAME_ID) || '1.0' : '1.0';
const dev = location.origin === 'http://localhost:3456';
const f4t = new window.Free4Talk();
const ss = K.session(f4t);
const I = K.i18n(window.FM_I18N, 'fm-lang');
const tr = I.tr;
const name = k => tr('n.' + k);
const rand = () => Math.random();
// the fake players of the dev host share one origin, so each gets a farm of their own there
const SAVE = 'fm-save' + (dev && window.name ? '-' + window.name : '');
const TAB = SAVE + '-tab';
const SPARE = SAVE + '-2'; // the untouched copy, and the mark that this browser has sealed a save (guard.js)
const SEALED = SAVE + '-ok';
const NAP_MS = 30000;
const HOLD_MS = 3000;
const LOOT_MS = 10000;

// ---------------------------------------------------------------- where things stand (farm tiles)
const PLOT_AT = [];
for (let n = 0; n < A.BED.n; n++) {
  for (let j = 0; j <= n; j++) PLOT_AT.push([n, j]);
  for (let i = n - 1; i >= 0; i--) PLOT_AT.push([i, n]);
}
PLOT_AT.sort((a, b) => Math.max(...a) - Math.max(...b));
const plotXY = i => [A.BED.x + (PLOT_AT[i][0] + 0.5) * A.BED.s, A.BED.y + (PLOT_AT[i][1] + 0.5) * A.BED.s];
const plotIx = {};
PLOT_AT.forEach((p, i) => (plotIx[p[0] + ',' + p[1]] = i));
const TREE_AT = [[2.6, 11.4], [2.6, 13.4], [0.6, 12.4], [0.6, 14.4]];
const SPOT = {
  hen: [[2.6, 4.3], [1.2, 4.4], [3.5, 3.9], [-0.1, 4.5]], duck: [[15.6, 8.7], [16.6, 10]], goose: [[14.4, 12], [15.9, 11.8]],
  rabbit: [[10.3, 1.4], [11.4, 0]], pig: [[7.3, 2.9], [9, 3.7]], sheep: [[9.6, 0.1], [12.1, 1.2]], goat: [[12.2, 3.4], [8.7, 1.9]], cow: [[7.7, 0.4], [10.6, 2.8]],
  hive: [[6.3, 15.4], [7.7, 16]], buffalo: [[9.6, 15.8]], horse: [[14.7, 3.7]], dog: [[3.1, 10.1]],
};
const POOP_AT = [[6.7, 1.5], [10.2, 4], [11.5, 2.3], [6.7, 3.9]];
const BED_AT = [3, 8.4];
const GATE = [4.75, 17.5];
const DECO = [[-1.6, 2.2], [-2.3, 4], [2.1, -1.6], [-4.4, 1.4], [-3.4, 8.8], [14.4, 0.4], [15.6, -1.6], [17.8, 3], [19.6, 4.6], [19.4, 9.2], [-3.9, 11.4], [-2.4, 13.6], [-1.9, 16.4], [6, -2.7], [10, -3], [18.6, 12.6], [16.6, 14.6], [12.6, 17.8], [1.8, 18], [-5.6, 7.8], [21.5, 7.4], [-6, 3.6], [8.4, 19.4]];
const inPen = (x, y) => x > A.FENCE.x0 && x < A.FENCE.x1 && y > A.FENCE.y0 && y < A.FENCE.y1;
const walkable = (x, y) => !(x < 3.9 && y < 3.6) && !(x < 2.3 && y > 5 && y < 10.2) && !(x > 13.9 && x < 18.3 && y > 6.8 && y < 11.2) && x > -8 && y > -6 && x < 24 && y < 24;

// ---------------------------------------------------------------- my farm: load, save, one tab at a time
const TABID = Math.random().toString(36).slice(2);
let F = null;
let frozen = false; // another tab took over: this one stops saving
let saveOk = true;
let savedBad = false; // the save had been edited outside the game
let savedWas = null; // that edited copy
let saveT = 0;
let away = null; // what to tell a returning farmer
function readSave() {
  try {
    const r = window.FMGuard.choose(localStorage.getItem(SAVE), localStorage.getItem(SPARE), !!localStorage.getItem(SEALED));
    savedBad = r.bad;
    savedWas = r.was || null;
    return r.v;
  } catch (err) {
    return null;
  }
}
function save() {
  clearTimeout(saveT);
  saveT = 0;
  if (frozen || !F) return;
  try {
    const text = window.FMGuard.seal(F);
    localStorage.setItem(SAVE, text);
    localStorage.setItem(SPARE, text);
    localStorage.setItem(SEALED, '1');
  } catch (err) {
    if (saveOk) K.toast(tr('t.save'), 'bad');
    saveOk = false;
  }
}
function claimTab() {
  try {
    localStorage.setItem(TAB, TABID);
  } catch (err) {
    /* storage blocked */
  }
}
const ripeOf = f => f.p.concat(f.tr).filter(s => R.status(s) === 'ripe').length;
const readyOf = f => f.an.reduce((n, a) => n + a.n, 0);
const mark = () => ({ t: Date.now(), ripe: ripeOf(F), got: readyOf(F), log: F.log.length ? F.log[F.log.length - 1].t : 0, fetched: 0 });
function load() {
  const now = Date.now();
  const raw = readSave();
  F = R.clean(raw, now) || R.fresh(now);
  const m = { ...mark(), t: F.t };
  R.tick(F, now, rand);
  if (raw && now - m.t > 10 * R.MIN) away = m;
}
load();
claimTab();
save();
window.addEventListener('storage', e => {
  if (e.key !== TAB || !e.newValue || e.newValue === TABID) return;
  save();
  frozen = true;
  modal('tab');
});
const flush = () => saveT && save();
window.addEventListener('pagehide', flush);

// ---------------------------------------------------------------- state of this screen
const peers = new Map(); // id -> { lv, at, dry, x, y, tx, ty, a, f, seen }
const me = { x: 4.8, y: 11, tx: 4.8, ty: 11, a: 0, until: 0, f: 1 };
let G = null; // the farm I am visiting (a copy), or null at home
let at = ''; // whose farm I stand on
let going = null; // { id, t }
let tool = 'hand';
let seed = '';
let trayTree = false;
let pickAt = null; // the empty spot that opened the seeds: the first seed picked goes in there
let sideTab = 'or';
let open = ''; // the open modal
const guests = new Set();
const sneaks = new Map(); // on my farm: thief id -> { i, t, k }
let crime = null; // what I just took: { farm, k, until }
let hold = null; // my finger on a ripe plant: { i, t0 }
let nap = false;
let napMark = null;
let lastInput = Date.now();
let lvSeen = R.lvOf(F);
let lvUp = 0;
let farmDirty = false;
const V = () => G || F; // the farm on screen
const home = () => !G;

function changed() {
  if (!saveT) saveT = setTimeout(save, 600);
  farmDirty = true;
  const lv = R.lvOf(F);
  if (lv > lvSeen) {
    for (let l = lvSeen + 1; l <= lv; l++) F.coins += 20 * l;
    lvUp = lvUp || lvSeen + 1;
    lvSeen = lv;
    sayHi();
  }
  rebuild = true;
  ui();
}

// ---------------------------------------------------------------- network
const dryOf = f => f.p.concat(f.tr).filter(s => R.status(s) === 'dry').length;
let hiKey = '';
const hiNow = () => `${lvSeen}|${at}|${nap}|${dryOf(F) > 0}|${ripeOf(F) > 0}|${R.medals(F)}|${F.ho.k}|${F.ho.c}|${F.st.hearts}`;
function sayHi(ask) {
  if (!ss.started) return;
  hiKey = hiNow();
  ss.broadcast({ t: 'HI', v: VER, lv: lvSeen, at: at || ss.me.id, z: nap ? 1 : 0, d: dryOf(F) > 0 ? 1 : 0, r: ripeOf(F) > 0 ? 1 : 0, m: R.medals(F), k: F.ho.k, c: F.ho.c, l: F.st.hearts, ask: ask ? 1 : 0, y: djAge() });
}
const near = () => [...peers].filter(([, p]) => p.at === at).map(([id]) => id);
let sentAt = 0;
let sentKey = '';
function sendP(now) {
  if (!ss.started || !at) return;
  const a = nap ? 4 : hold ? 5 : now < me.until ? 3 : 0;
  const key = `${at}|${me.tx.toFixed(1)}|${me.ty.toFixed(1)}|${a}`;
  if (now - sentAt < (key === sentKey ? 1500 : 130)) return;
  const to = near();
  sentAt = now;
  sentKey = key;
  if (to.length) f4t.sendUdpMessage(to, { t: 'P', h: at, x: Math.round(me.tx * 10) / 10, y: Math.round(me.ty * 10) / 10, a });
}
const newer = v => {
  const a = String(v).split('.').map(Number), b = VER.split('.').map(Number);
  return a.length === 2 && a.every(n => n >= 0) && (a[0] > b[0] || (a[0] === b[0] && a[1] > b[1]));
};
let toldNew = false;
const peer = id => {
  if (!peers.has(id)) peers.set(id, { lv: 1, at: id, d: 0, x: GATE[0], y: GATE[1], tx: GATE[0], ty: GATE[1], a: 0, f: 1 });
  return peers.get(id);
};
const pushFarm = to => ss.send(to || [...guests], { t: 'FARM', f: R.pub(F) });
let asks = 0;
const asked = new Map(); // n -> { a, i }

function onMessage(from, d) {
  if (!ss.allIds().includes(from)) return;
  switch (d.t) {
    case 'HI': {
      const isNew = !peers.has(from);
      const p = peer(from);
      const was = p.at;
      p.lv = Math.max(1, Math.min(99, Math.floor(+d.lv) || 1));
      p.at = typeof d.at === 'string' ? d.at : from;
      p.z = d.z ? 1 : 0;
      p.d = d.d ? 1 : 0;
      p.r = d.r ? 1 : 0;
      p.k = R.HOMES.some(h => h.id === d.k) ? d.k : 'cottage';
      p.c = Number.isInteger(d.c) && d.c >= 0 && d.c < R.ROOFS ? d.c : -1;
      p.l = Math.max(0, Math.min(99999, Math.floor(+d.l) || 0));
      p.m = Math.max(0, Math.min(99, Math.floor(+d.m) || 0));
      djHears(from, d, p);
      if (was !== p.at) {
        p.x = p.tx = GATE[0];
        p.y = p.ty = GATE[1];
      }
      if (p.at !== ss.me.id) dropGuest(from);
      if (d.ask || isNew) sayHiTo(from);
      if (!toldNew && newer(d.v)) {
        toldNew = true;
        K.toast(tr('upd'), 'info');
      }
      rebuild = true;
      return ui();
    }
    case 'P': {
      const p = peer(from);
      if (p.at !== d.h) return;
      if (typeof d.x !== 'number' || typeof d.y !== 'number' || !isFinite(d.x + d.y)) return;
      p.tx = Math.max(-8, Math.min(24, d.x));
      p.ty = Math.max(-8, Math.min(24, d.y));
      p.a = [3, 4, 5].includes(d.a) ? d.a : 0;
      return;
    }
    case 'VISIT':
      if (frozen) return;
      if (!guests.has(from)) K.toast(tr('t.visit'), 'info');
      guests.add(from);
      return pushFarm([from]);
    case 'BYE':
      return dropGuest(from);
    case 'FARM': {
      if (from !== at && !(going && going.id === from)) return;
      const f = R.clean({ ...(d.f || {}), t: Date.now() }, Date.now());
      if (!f) return;
      delete f.or; // a copy never makes orders of its own
      delete f.inv;
      f.up.fe = 0;
      f.q = null;
      if (going && going.id === from) enter(from, f);
      else {
        G = f;
        rebuild = true;
        ui();
      }
      return;
    }
    case 'ACT':
      return onAct(from, d);
    case 'RES':
      return from === at ? onRes(d) : undefined;
    case 'SNEAK': {
      if (!guests.has(from) || frozen) return;
      const s = R.slot(F, Math.floor(+d.i));
      if (R.status(s) !== 'ripe' || s.r) return;
      R.daily(F, Date.now());
      if ((F.day.th[from] || 0) >= R.STEAL_DAY || sneaks.has(from)) return;
      sneaks.set(from, { i: d.i, t: Date.now(), k: '' });
      K.toast(tr('t.thief'), 'bad');
      K.sound.bad();
      return ui();
    }
    case 'CAUGHT': {
      const c = crime;
      if (!c || c.farm !== from || Date.now() > c.until) return;
      crime = null;
      hold = null;
      if (c.k) R.take(F, c.k, 1);
      const fine = Math.min(F.coins, R.FINE);
      F.coins -= fine;
      K.toast(tr('t.caught', { n: fine }), 'bad');
      K.sound.bad();
      return changed();
    }
    case 'GIFT': {
      if (frozen || typeof d.id !== 'string' || d.id.length > 40 || !R.has(R.PRICE, d.k)) return;
      const n = Math.floor(+d.n);
      if (!(n >= 1 && n <= 5)) return;
      ss.send(from, { t: 'GACK', id: d.id });
      if (F.got.includes(d.id)) return;
      F.got.push(d.id);
      if (F.got.length > 100) F.got.shift();
      R.put(F, d.k, n);
      R.note(F, 'gift', from, d.k, Date.now());
      K.toast(tr('t.gift', { n, k: name(d.k) }), 'good');
      K.sound.good();
      return changed();
    }
    case 'GACK': {
      const n = F.out.length;
      F.out = F.out.filter(g => !(g.id === d.id && g.to === from));
      if (F.out.length !== n) changed();
    }
  }
}
function sayHiTo(id) {
  ss.send(id, { t: 'HI', v: VER, lv: lvSeen, at: at || ss.me.id, z: nap ? 1 : 0, d: dryOf(F) > 0 ? 1 : 0, y: djAge() });
}
function dropGuest(id) {
  guests.delete(id);
  if (sneaks.delete(id)) ui();
}
// the owner's side of a visit
const pace = new Map();
function onAct(from, d) {
  if (!guests.has(from) || frozen) return;
  const now = Date.now();
  const p = pace.get(from) || { t: 0, n: 0 };
  if (now - p.t > 1000) {
    p.t = now;
    p.n = 0;
  }
  pace.set(from, p);
  if (++p.n > 15) return;
  R.tick(F, now, rand);
  const i = Math.floor(+d.i);
  const r = R.guest(F, String(d.a), i, from, now, rand);
  if (d.a === 'steal') {
    if (r.ok) sneaks.set(from, { i, t: now, k: r.k });
    else sneaks.delete(from);
  }
  ss.send(from, { t: 'RES', n: d.n, ...r });
  if (r.ok && d.a === 'heart') {
    K.toast(tr('t.gotheart'), 'good');
    K.sound.good();
  }
  if (r.ok || r.why === 'dog') {
    changed();
    pushFarm();
    farmDirty = false;
  }
}
// the visitor's side
function ask(a, i) {
  asked.set(++asks, { a, i });
  if (asked.size > 40) asked.delete(asked.keys().next().value);
  ss.send(at, { t: 'ACT', n: asks, a, i });
}
function onRes(d) {
  const q = asked.get(d.n);
  if (!q || !asked.delete(d.n)) return;
  if (q.a === 'heart') {
    K.toast(tr(d.ok ? 't.heart' : 't.loved'), d.ok ? 'good' : 'info');
    if (d.ok) K.sound.good();
    return;
  }
  const [x, y] = q.a === 'pet' ? beastXY(q.i) : slotXY(q.i);
  if (q.a === 'steal') {
    crime = null;
    if (d.ok && R.has(R.PRICE, d.k)) {
      R.put(F, d.k, 1);
      F.xp += 2;
      F.st.steal++;
      crime = { farm: at, k: d.k, until: Date.now() + LOOT_MS + 2000 };
      K.toast(tr('t.stole', { k: name(d.k).toLowerCase() }), 'good');
      float(x, y, '+1', d.k);
      K.sound.good();
    } else if (d.why === 'dog') {
      const fine = Math.min(F.coins, R.FINE);
      F.coins -= fine;
      woof = Date.now() + 2500;
      K.toast(tr('t.dog', { n: fine }), 'bad');
      K.sound.bad();
    } else if (R.has(window.FM_I18N.en, 't.' + d.why)) K.toast(tr('t.' + d.why), 'bad');
    return changed();
  }
  if (!d.ok) return d.why === 'petted' ? K.toast(tr('t.petted'), 'info') : undefined;
  R.daily(F, Date.now());
  F.xp += 1;
  F.st.help++;
  if (F.day.help < R.HELP_DAY) {
    F.day.help++;
    F.coins += R.HELP_COIN;
    float(x, y, `+${R.HELP_COIN}`, 'coin');
  } else float(x, y, '♥');
  if (q.a === 'pet') hop[q.i] = performance.now();
  K.sound.click();
  changed();
}
function visit(id) {
  if (id === at || going) return;
  modal('');
  if (id === ss.me.id) return goHome();
  going = { id, t: Date.now() };
  ss.send(id, { t: 'VISIT' });
}
function leaveFarm() {
  D.stop();
  me.path = [];
  if (G) ss.send(at, { t: 'BYE' });
  hold = crime = null;
  hop.length = 0;
}
function arrive() {
  tool = 'hand';
  tray(false);
  fade = performance.now();
  rebuild = true;
  sendP(0);
  sayHi();
  ui();
}
function enter(id, f) {
  leaveFarm();
  going = null;
  G = f;
  at = id;
  const p = peers.get(id);
  if (p && p.at === id && p.x === GATE[0]) p.x = p.tx = 5;
  [me.x, me.y] = GATE;
  [me.tx, me.ty] = [4.8, 13.8 + rand()];
  centre();
  arrive();
}
function goHome(gone) {
  if (!G) return;
  if (gone) K.toast(tr('t.gone'), 'info');
  leaveFarm();
  G = null;
  at = ss.me.id;
  [me.x, me.y] = GATE;
  [me.tx, me.ty] = [4.8, 11];
  centre();
  arrive();
}
function catchThief(id) {
  const s = sneaks.get(id);
  if (!s) return false;
  sneaks.delete(id);
  ss.send(id, { t: 'CAUGHT' });
  if (s.k) R.put(F, s.k, 1);
  else F.day.th[id] = (F.day.th[id] || 0) + 1;
  F.coins += R.FINE;
  F.st.caught++;
  K.toast(tr('t.catch', { n: R.FINE }), 'good');
  K.sound.win();
  changed();
  return true;
}
function gift(k, n) {
  R.daily(F, Date.now());
  n = Math.min(n, F.inv[k] || 0, R.GIFT_DAY - F.day.gift);
  if (n < 1) return K.toast(tr('t.giftday'), 'bad');
  R.take(F, k, n);
  F.day.gift += n;
  F.st.gift += n;
  const g = { id: Math.random().toString(36).slice(2) + Date.now().toString(36), to: at, k, n, t: Date.now() };
  F.out.push(g);
  ss.send(at, { t: 'GIFT', id: g.id, k, n });
  K.toast(tr('t.sent', { n, k: name(k) }), 'good');
  K.sound.good();
  changed();
}

// ---------------------------------------------------------------- doing things on my own farm
const slotXY = i => (i >= 100 ? TREE_AT[i - 100] : plotXY(i));
function beastXY(j) {
  const a = V().an[j];
  if (!a) return [5, 10];
  let n = 0;
  for (let i = 0; i < j; i++) if (V().an[i].k === a.k) n++;
  return SPOT[a.k][n] || SPOT[a.k][0];
}
// Nobody walks through a wall: straight on when the way is clear, else around, tile by tile. When there is no way at
// all (a closed fence) the farmer climbs over
const shut = (x, y) => !walkable(x, y) || D.blocked(x, y);
function clear(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 5);
  for (let i = 1; i < n; i++) if (shut(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n)) return false;
  return true;
}
function wayTo(x, y) {
  if (clear(me.x, me.y, x, y)) return [[x, y]];
  const S = 34, id = (a, b) => (b + 8) * S + a + 8;
  const from = id(Math.floor(me.x), Math.floor(me.y)), to = id(Math.floor(x), Math.floor(y));
  const prev = new Map([[from, -1]]);
  const line = [from];
  for (let i = 0; i < line.length && !prev.has(to); i++) {
    const a = (line[i] % S) - 8, b = Math.floor(line[i] / S) - 8;
    for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
      const c = a + u, d = b + v, k = id(c, d);
      if (c < -8 || d < -8 || c > 24 || d > 24 || prev.has(k) || shut(c + 0.5, d + 0.5)) continue;
      if (u && v && (shut(a + u + 0.5, b + 0.5) || shut(a + 0.5, b + v + 0.5))) continue; // no squeezing between corners
      prev.set(k, line[i]);
      line.push(k);
    }
  }
  if (!prev.has(to)) return [[x, y]];
  const way = [[x, y]];
  for (let k = prev.get(to); k !== -1 && k !== from && k !== undefined; k = prev.get(k)) way.unshift([(k % S) - 7.5, Math.floor(k / S) - 7.5]);
  // drop the corners that can be cut
  const out = [];
  let [cx, cy] = [me.x, me.y];
  for (let i = 0; i < way.length; ) {
    let j = way.length - 1;
    while (j > i && !clear(cx, cy, ...way[j])) j--;
    out.push(way[j]);
    [cx, cy] = way[j];
    i = j + 1;
  }
  return out;
}
function walkTo(x, y) {
  if (D.blocked(x, y)) {
    // stop beside it, on the side the farmer comes from
    const near = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => [Math.floor(x) + a + 0.5, Math.floor(y) + b + 0.5]).filter(p => !shut(...p));
    if (!near.length) return;
    [x, y] = near.sort((p, q) => Math.hypot(p[0] - me.x, p[1] - me.y) - Math.hypot(q[0] - me.x, q[1] - me.y))[0];
  }
  if (!walkable(x, y)) return;
  me.path = wayTo(x, y);
  [me.tx, me.ty] = me.path.shift();
}
const fail = (r, lv) => {
  const map = { full: 't.full', coins: 't.coins', food: 't.food', fert: 't.fert', short: 't.short', petted: 't.petted', fed: 't.fed' };
  if (r.why === 'lv') K.toast(tr('t.lv', { n: lv }), 'bad');
  else if (map[r.why]) K.toast(tr(map[r.why]), r.why === 'petted' || r.why === 'fed' ? 'info' : 'bad');
  if (r.why !== 'petted' && r.why !== 'fed') K.sound.bad();
};
const questsDone = () => [F.q, F.wk].reduce((n, l) => n + (l ? l.a.filter(q => q.v >= q.n).length : 0), 0);
// what a tap on target g would do with the tool in hand; '' = nothing but a look
function actionFor(g) {
  if (!g) return '';
  if (g.t === 'ev') return E.action(g);
  if (g.t === 'wish') return home() ? 'wish' : '';
  if (g.t === 'man') return home() && sneaks.has(g.id) ? 'catch' : '';
  if (!home()) {
    if (g.t === 'slot') {
      const s = R.slot(G, g.i);
      const st = R.status(s);
      if (tool === 'steal') return st === 'ripe' ? 'steal' : '';
      return s && s.b ? 'bug' : st === 'dry' ? 'water' : '';
    }
    return g.t === 'beast' && tool !== 'steal' ? 'pet' : '';
  }
  const only = { water: 'water', cut: 'cut', feed: 'feed' }[tool];
  let a = '';
  if (g.t === 'slot') {
    const s = R.slot(F, g.i);
    const st = R.status(s);
    if (st !== 'empty' && tool === 'seed' && seed === 'dig') a = 'dig';
    else if (st === 'empty') a = tool === 'seed' && R.CROP[seed] && !!R.CROP[seed].tree === g.i >= 100 ? 'plant' : 'pick';
    else if (tool === 'seed' && seed === 'fert' && st !== 'ripe') a = 'fert';
    else if (st === 'ripe') a = 'cut';
    else if (s.b && only !== 'water') a = 'bug';
    else if (st === 'dry') a = 'water';
  } else if (g.t === 'beast') {
    const b = F.an[g.i];
    a = only === 'feed' && R.hungry(b) ? 'feed' : b.n ? 'collect' : R.hungry(b) ? 'feed' : 'pet';
  } else if (g.t === 'poop') a = 'scoop';
  else if (g.t === 'land') a = 'land';
  return only && a !== only && a !== 'pick' && a !== 'land' ? '' : a;
}
const SWIPE = new Set(['water', 'cut', 'plant', 'bug', 'fert', 'feed', 'collect', 'chick', 'star']);
function act(a, g) {
  const now = Date.now();
  if (frozen) return;
  if (g.t === 'ev') return E.act(g);
  if (a === 'catch') return catchThief(g.id);
  if (a === 'wish') {
    const r = R.wish(F, now, rand);
    if (!r.ok) return void K.toast(tr('t.wished'), 'info');
    K.toast(tr('de.wish', { c: [r.coins && `+${r.coins} 🪙`, r.fert && `+${r.fert} ${tr('seed.fert')}`].filter(Boolean).join('  ') }), 'good');
    K.sound.win();
    return void changed();
  }
  const [x, y] = g.t === 'slot' ? slotXY(g.i) : g.t === 'beast' ? beastXY(g.i) : [g.x, g.y];
  walkTo(x + 0.75, y + 0.15);
  if (!home()) {
    if (a === 'water') me.until = now + 700;
    return ask(a, g.i);
  }
  R.tick(F, now, rand);
  const q0 = questsDone(), c0 = F.coins;
  let r;
  if (a === 'water') {
    r = R.water(F, g.i);
    if (r.ok) {
      me.until = now + 700;
      splash(x, y);
      K.sound.tone([700, 520], 0.06, 'sine', 0.05);
    }
  } else if (a === 'cut') {
    r = R.harvest(F, g.i);
    if (r.ok) {
      float(x, y, r.luck ? `🌈 +${r.n}` : `+${r.n}`, r.k);
      K.sound.tone([523, 784], 0.07, 'triangle', 0.06);
    }
  } else if (a === 'plant') {
    r = R.plant(F, g.i, seed);
    if (r.ok) {
      K.sound.tone([300, 380], 0.05, 'triangle', 0.06);
      if (r.cost) float(x, y, `−${r.cost}`, 'coin');
      if (R.owns(F, 'buffalo') && g.i < 100) {
        const [cx, cy] = PLOT_AT[g.i];
        [[cx + 1, cy], [cx + 2, cy]].forEach(c => {
          const j = plotIx[c.join()];
          if (j != null && F.p[j]) R.plant(F, j, seed);
        });
      }
    }
  } else if (a === 'pick') {
    tool = 'seed';
    trayTree = g.i >= 100;
    if (!R.CROP[seed] || !!R.CROP[seed].tree !== trayTree) seed = '';
    pickAt = g;
    tray(true);
    return ui();
  } else if (a === 'dig') {
    const s = R.slot(F, g.i);
    return K.confirm({
      title: tr('dig.ask', { k: name(s.k).toLowerCase() }), yes: tr('dig.yes'), no: tr('bk.no'),
      onYes() {
        if (!R.dig(F, g.i).ok) return;
        K.sound.tone([260, 180], 0.07, 'triangle', 0.06);
        changed();
      },
    });
  } else if (a === 'bug') {
    r = R.debug(F, g.i);
    float(x, y, '+1 XP');
    K.sound.click();
  } else if (a === 'fert') {
    r = R.fertilize(F, g.i);
    if (r.ok) {
      float(x, y, '+25%', 'fert');
      K.sound.good();
    }
  } else if (a === 'collect') {
    r = R.collect(F, g.i);
    if (r.ok) {
      float(x, y, `+${r.n}`, r.k);
      hop[g.i] = performance.now();
      K.sound.tone([660, 880], 0.07, 'triangle', 0.06);
    }
  } else if (a === 'feed') {
    r = R.feed(F, g.i);
    if (r.ok) {
      float(x, y, '😋');
      hop[g.i] = performance.now();
      K.sound.tone([440, 550], 0.06, 'triangle', 0.06);
    }
  } else if (a === 'pet') {
    r = R.pet(F, g.i, now);
    hop[g.i] = performance.now();
    if (r.ok) {
      float(x, y, '♥');
      K.sound.good();
    } else tipFor(g);
    if (!r.ok) return;
  } else if (a === 'scoop') {
    r = R.scoop(F);
    if (r.ok) float(x, y, '+1', 'fert');
    K.sound.click();
  } else if (a === 'land') {
    const cost = R.landCost(F), lv = R.landLv(F);
    if (R.lvOf(F) < lv) return fail({ why: 'lv' }, lv);
    return K.confirm({
      title: `${tr('up.land')}: ${cost} 🪙`, yes: tr('ok'), no: tr('bk.no'),
      onYes() {
        const l = R.land(F);
        if (!l.ok) return fail(l, lv);
        K.sound.good();
        changed();
      },
    });
  }
  if (r && !r.ok) {
    fail(r, seed && R.CROP[seed] ? R.CROP[seed].lv : 0);
    return r.why;
  }
  if (questsDone() > q0) {
    K.toast(tr('t.quest', { n: Math.max(R.questPay(F), F.coins - c0) }), 'good');
    K.sound.win();
  }
  changed();
}

// ---------------------------------------------------------------- the view: camera, canvas, ground
const cv = $('#c');
const X = cv.getContext('2d', { alpha: false });
// lv 0 = 60 frames a second, 1 = 30, 2 = 20 on a smaller canvas (slow). iv = time between two frames of the screen
const PERF = { cap: 2, budget: 1.7e6, slow: false, lv: 0, iv: 16, dms: 0, n: 0, sum: 0, bad: 0, good: 0, wait: 10, upAt: 0 };
const cam = { x: 480, y: 300, z: 1 };
const BOX = { x0: 10, x1: 940, y0: 20, y1: 590 };
let W = 0, H = 0, dpr = 1, sk = 1; // sk = sprite scale
let zoom = 1; // the player's own zoom on top of the fitted one
let bg = null, bgKey = '', bgAt = 0, fenceC = null, fenceB = null; // the pen's fence, front and back
const bgBox = { x: 0, y: 0, w: 1, h: 1 };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const mini = () => document.body.classList.contains('mini');
const base = () => Math.max(Math.min(W / 900, H / 620), mini() ? 0.2 : 0.8);
function fit() {
  W = Math.max(1, innerWidth);
  H = Math.max(1, innerHeight);
  const slim = W < 760 || H < 430 && W < 900;
  document.body.classList.toggle('slim', slim);
  const u = slim ? Math.min(W / 400, H / 620) : Math.min(W / 1000, H / 640);
  document.documentElement.style.fontSize = `${(16 * Math.max(slim ? 0.8 : 0.78, Math.min(slim ? 1 : 1.25, u))).toFixed(2)}px`;
  dpr = Math.min(PERF.cap, devicePixelRatio || 1);
  if (W * H * dpr * dpr > PERF.budget) dpr = Math.sqrt(PERF.budget / (W * H));
  cv.width = Math.round(W * dpr);
  cv.height = Math.round(H * dpr);
  setZoom(zoom);
  bgAt = 0;
}
const range = (lo, hi, half) => (lo + half > hi - half ? [(lo + hi) / 2, (lo + hi) / 2] : [lo + half, hi - half]);
// the order panel covers the right edge: leave room to pull the pen out from under it
const sidePx = () => (document.body.classList.contains('slim') ? 0 : 13.4 * parseFloat(document.documentElement.style.fontSize || 16));
function clampCam() {
  const [ax, bx] = range(BOX.x0, BOX.x1 + sidePx() / cam.z, W / 2 / cam.z);
  const [ay, by] = range(BOX.y0 - 50 / cam.z, BOX.y1 + (D.on ? D.root.offsetHeight + 24 : 60) / cam.z, H / 2 / cam.z);
  cam.x = Math.max(ax, Math.min(bx, cam.x));
  cam.y = Math.max(ay, Math.min(by, cam.y));
  return [ax, bx, ay, by];
}
function setZoom(v) {
  zoom = Math.max(mini() ? 1 : Math.min(1, 0.55 / base()), Math.min(2.2, v));
  cam.z = base() * zoom;
  clampCam();
  bgAt = performance.now() + 160;
}
function centre() {
  cam.x = 480 + (sidePx() * 0.42) / cam.z;
  cam.y = 330;
  clampCam();
}
function ground(now) {
  const season = R.calendar(Date.now()).season;
  const key = `${W}x${H}|${cam.z.toFixed(3)}|${dpr.toFixed(2)}|${season}|${D.on}`;
  if (key === bgKey || (bg && now < bgAt)) return;
  bgKey = key;
  const [ax, bx, ay, by] = clampCam();
  const hw = W / 2 / cam.z + 2, hh = H / 2 / cam.z + 2;
  Object.assign(bgBox, { x: ax - hw, y: ay - hh, w: bx - ax + hw * 2, h: by - ay + hh * 2 });
  let k = cam.z * dpr;
  const max = PERF.slow ? 2.5e6 : 6e6;
  if (bgBox.w * bgBox.h * k * k > max) k = Math.sqrt(max / (bgBox.w * bgBox.h));
  bg = A.mk(bgBox.w * k, bgBox.h * k);
  const g = bg.getContext('2d', { alpha: false });
  g.scale(k, k);
  g.translate(-bgBox.x, -bgBox.y);
  A.scene(g, bgBox, season);
  sk = Math.max(0.3, Math.round(cam.z * dpr * 20) / 20);
  [fenceB, fenceC] = [false, true].map(front => {
    const c = A.mk(410 * sk, 240 * sk);
    const f = c.getContext('2d');
    f.scale(sk, sk);
    f.translate(-530, -145);
    A.fence(f, front);
    return c;
  });
}
const toWorld = (cx, cy) => [(cx - W / 2) / cam.z + cam.x, (cy - H / 2) / cam.z + cam.y];
const toTile = (wx, wy) => {
  const a = (wx - A.OX) / 32, b = (wy - A.OY) / 16;
  return [(a + b) / 2, (b - a) / 2];
};
const toScreen = (wx, wy) => [(wx - cam.x) * cam.z + W / 2, (wy - cam.y) * cam.z + H / 2];

// ---------------------------------------------------------------- the things on the ground
const SHIRT = ['#ff8f6b', '#7ccf6a', '#5fb4e8', '#f2b63c', '#c58ae0', '#f07fa6', '#5cc7b2', '#e0695f'];
const HAIR = ['#7a4a2a', '#3c2c3a', '#b5722f', '#5a3a28', '#d9a441', '#8a3b2c'];
const BAND = ['#e2574c', '#4b98ba', '#5aa83a', '#a86ac0', '#f58a2c'];
function hash(id) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  return h >>> 0;
}
const looks = new Map();
function roofOf(id) {
  let h = 7;
  for (const c of String(id)) h = (h * 33 + c.charCodeAt(0)) >>> 0;
  return h % A.ROOFS.length;
}
function lookOf(id) {
  if (!looks.has(id)) {
    const h = hash(id || 'me');
    looks.set(id, [0, 1, 2, 3, 4, 5].map(pose => ({ shirt: SHIRT[h % 8], hair: HAIR[(h >>> 4) % 6], band: BAND[(h >>> 9) % 5], pose })));
  }
  return looks.get(id);
}
let rebuild = true;
let soils = [];
let objs = [];
const hop = [];
let woof = 0;
let fade = -1e9;
const obj = (t, x, y, o) => ({ t, x, y, d: D.depth(x, y), pen: inPen(x, y), ...o });
function build() {
  rebuild = false;
  const f = V();
  soils = [];
  objs = [];
  const wild = D.clears(f);
  DECO.forEach(([x, y], i) => wild(x, y) && objs.push(obj('deco', x, y, { v: i % 3 })));
  D.build(f, at || ss.me.id, (...a) => objs.push(obj(...a)));
  const slotObj = (s, i) => {
    const [x, y] = slotXY(i);
    const st = R.status(s);
    const c = s.k && R.CROP[s.k];
    const p = c ? s.g / c.t : 0;
    if (i < 100) soils.push({ x, y, wet: st !== 'dry' && st !== 'empty' });
    else if (!s.k) soils.push({ x, y, plus: home() ? '1' : '0' });
    if (!c) return;
    const spr = c.tree ? (st === 'ripe' ? c.id : c.id === 'banana' ? 'palmbare' : 'treebare') : st === 'ripe' ? c.id : p < 0.08 ? 'seeds' : p < 0.36 ? 'sprout' : 'mid';
    objs.push(obj('crop', x, y, { i, spr, st, bug: s.b, z: spr === 'mid' ? 0.7 + p * 0.5 : 1, top: st === 'ripe' ? (c.tree ? 74 : { corn: 60, sun: 58, wheat: 42, tomato: 40, eggplant: 44, chili: 40, pine: 46 }[c.id] || 30) : c.tree ? 72 : p < 0.36 ? 18 : 34, stage: spr }));
  };
  f.p.forEach(slotObj);
  f.tr.forEach((s, i) => slotObj(s, i + 100));
  if (home() && F.p.length < R.PLOTS) {
    const [x, y] = plotXY(F.p.length);
    soils.push({ x, y, plus: R.lvOf(F) >= R.landLv(F) ? '1' : '0', land: 1 });
  }
  const n = {};
  f.an.forEach((a, i) => {
    const s = SPOT[a.k][(n[a.k] = (n[a.k] || 0) + 1) - 1];
    if (!s) return;
    objs.push(obj('beast', s[0], s[1], { i, k: a.k, x0: s[0], y0: s[1], x1: s[0], ph: i * 2.4, f: 1, top: { hive: 58, horse: 70, buffalo: 62, goat: 58, cow: 56, hen: 36, duck: 32, goose: 52, rabbit: 50, dog: 48 }[a.k] || 44 }));
  });
  for (let i = 0; i < f.po; i++) objs.push(obj('poop', POOP_AT[i][0], POOP_AT[i][1], {}));
  objs.push(obj('man', me.x, me.y, { id: ss.me.id, p: me, me: 1 }));
  peers.forEach((p, id) => p.at === at && at && objs.push(obj('man', p.x, p.y, { id, p })));
  E.build((...a) => objs.push(obj(...a)));
}
// growth is drawn from the clock, so a plant that crosses a stage asks for a rebuild
function stages() {
  const f = V();
  for (const o of objs) {
    if (o.t !== 'crop') continue;
    const s = R.slot(f, o.i);
    const st = R.status(s);
    if (st !== o.st || s.b !== o.bug) return (rebuild = true);
    const p = s.k ? s.g / R.CROP[s.k].t : 0;
    if (!R.CROP[s.k] || (!R.CROP[s.k].tree && st !== 'ripe' && (p < 0.08 ? 'seeds' : p < 0.36 ? 'sprout' : 'mid') !== o.stage)) return (rebuild = true);
    if (o.stage === 'mid') o.z = 0.7 + p * 0.5;
  }
}

// ---------------------------------------------------------------- small effects (capped)
const floats = [];
const drops = [];
function float(x, y, text, item) {
  if (floats.length > 18) floats.shift();
  const last = floats[floats.length - 1];
  const now = performance.now();
  floats.push({ p: A.P(x, y, 46), text, item, t: last && now - last.t < 60 ? last.t + 60 : now });
}
function splash(x, y) {
  if (PERF.slow || calm.matches || drops.length > 40) return;
  const p = A.P(x, y, 20);
  for (let i = 0; i < 5; i++) drops.push({ x: p[0] + (rand() - 0.5) * 34, y: p[1] - rand() * 14, t: performance.now() + i * 30 });
}
const itemSpr = (id, k) => (A.I[id] ? A.sprite('item', id, k) : A.sprite('crop', id, k));
let tip = null; // { g, until }
const tipFor = g => (tip = { g, until: performance.now() + 2600 });
function clockText(ms) {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}` : `${m}:${String(s % 60).padStart(2, '0')}`;
}
function longText(ms) {
  const m = Math.max(1, Math.round(ms / R.MIN));
  const h = Math.floor(m / 60), d = Math.floor(h / 24), vi = I.lang === 'vi';
  if (d) return vi ? `${d} ngày ${h % 24} giờ` : `${d} d ${h % 24} h`;
  if (!h) return vi ? `${m} phút` : `${m} min`;
  return m % 60 ? (vi ? `${h} giờ ${m % 60} phút` : `${h} h ${m % 60} min`) : vi ? `${h} giờ` : `${h} h`;
}
function tipText(g) {
  const f = V();
  if (g.t === 'slot') {
    const s = R.slot(f, g.i);
    if (!s || !s.k) return null;
    const st = R.status(s);
    const c = R.CROP[s.k];
    return { t: `${name(s.k)}${st === 'ripe' ? '' : ' · ' + clockText(R.leftOf(f, s, Date.now()))}`, p: s.g / c.t };
  }
  if (g.t !== 'beast') return null;
  const a = f.an[g.i];
  const B = a && R.ANIMAL[a.k];
  if (!a) return null;
  return B.t ? { t: `${name(a.k)} ${a.n}/${R.HOLD}${a.n < R.HOLD && (a.f || !B.eat) ? ' · ' + clockText(B.t - a.g) : ''}`, p: a.n >= R.HOLD ? 1 : a.g / B.t } : { t: name(a.k), p: -1 };
}

// ---------------------------------------------------------------- drawing
const NIGHT = 'rgba(30,34,110,.27)';
// the camera's matrix, set by draw(). Setting it directly is far cheaper than save + translate + scale + restore,
// and this runs a hundred times a frame
const M = { k: 1, x: 0, y: 0 };
const base2 = () => X.setTransform(M.k, 0, 0, M.k, M.x, M.y);
const mat = (a, c, d, x, y) => X.setTransform(M.k * a, 0, M.k * c, M.k * d, M.x + M.k * x, M.y + M.k * y);
function put(spr, p, z, flip, sq) {
  mat(flip ? -z : z, 0, z * sq, p[0], p[1]);
  X.drawImage(spr, -A.SX, -A.SY, A.SW, A.SH);
  base2();
}
const pt = [0, 0];
const at2 = (x, y) => {
  pt[0] = A.OX + (x - y) * 32;
  pt[1] = A.OY + (x + y) * 16;
  return pt;
};
function drawObj(o, t, still) {
  const p = at2(o.x, o.y);
  if (o.t === 'ev') return E.thing(o, p, t);
  if (o.t === 'dec' || o.t === 'home' || o.t === 'barn') return D.one(o, p, t);
  if (o.t === 'deco') return put(A.sprite('deco', `${season}${o.v}`, sk), p, 1, false, 1);
  if (o.t === 'crop') {
    const sway = still ? 0 : Math.sin(t / 900 + o.x * 2) * 0.045;
    mat(o.z, o.i < 100 ? sway : sway / 3, o.z, p[0], p[1]);
    X.drawImage(A.sprite('crop', o.spr, sk), -A.SX, -A.SY, A.SW, A.SH);
    base2();
    if (o.bug) put(A.sprite('grub', '', sk), [p[0] + 3, p[1] - 6], 0.95, false, still ? 1 : 1 + Math.sin(t / 160) * 0.08);
    return;
  }
  if (o.t === 'poop') return put(A.sprite('poop', '', sk), p, 1, false, 1);
  if (o.t === 'beast') {
    const h = hop[o.i] ? t - hop[o.i] : 1e9;
    const up = h < 500 ? Math.sin((h / 500) * Math.PI) * 14 : 0;
    p[1] -= up;
    return put(A.sprite('beast', o.k, sk), p, 1, o.f < 0, still ? 1 : 1 + Math.sin(t / 420 + o.ph) * 0.022);
  }
  const q = o.p;
  const pose = o.me ? (nap ? 4 : hold ? 5 : Date.now() < me.until ? 3 : 0) : q.a;
  const walk = Math.abs(q.tx - q.x) + Math.abs(q.ty - q.y) > 0.08;
  const n = walk && pose !== 4 ? 1 + (Math.floor(t / 130) % 2) : pose;
  put(A.man(lookOf(o.id)[n], sk), p, 1, q.f < 0 && pose !== 4, walk ? 1 + Math.abs(Math.sin(t / 130)) * 0.03 : still ? 1 : 1 + Math.sin(t / 600) * 0.012);
}
let season = 0;
function bub(id, wx, wy, z, paint, w) {
  const s = A.bubble(id, sk, paint, w);
  mat(z, 0, z, wx, wy);
  X.drawImage(s, -A.SX, -A.SY, A.SW, A.SH);
  base2();
}
const paintItem = id => g => (A.I[id] ? (g.scale(1.05, 1.05), A.I[id](g)) : g.drawImage(A.sprite('crop', id, sk), -34, -40, 68, 57));
const paints = {};
const painter = id => paints[id] || (paints[id] = id === 'drop' ? A.drop : id === 'food' ? g => (g.translate(0, 11), g.scale(0.62, 0.62), g.drawImage(A.sprite('crop', 'wheat', sk), -A.SX, -A.SY, A.SW, A.SH)) : id === 'woof' ? g => { g.font = '800 13px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5b3a22'; g.fillText(I.lang === 'vi' ? 'Gâu!' : 'Woof!', 0, 1); } : id === 'zz' ? g => { g.font = '800 14px Nunito, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#5b7fb0'; g.fillText('Zzz', 0, 1); } : paintItem(id));
function draw(t) {
  ground(t);
  if (rebuild) build();
  const cal = R.calendar(Date.now());
  season = cal.season;
  const f = V();
  const still = calm.matches;
  const k = cam.z * dpr;
  Object.assign(M, { k, x: (W / 2 - cam.x * cam.z) * dpr, y: (H / 2 - cam.y * cam.z) * dpr });
  base2();
  X.drawImage(bg, bgBox.x, bgBox.y, bgBox.w, bgBox.h);
  D.under(at2);
  for (const s of soils) put(s.plus ? A.sprite('plus', s.plus, sk) : A.sprite('soil', s.wet ? '1' : '0', sk), at2(s.x, s.y), 1, false, 1);
  D.grid();
  for (let i = 1; i < objs.length; i++) {
    const o = objs[i];
    let j = i - 1;
    while (j >= 0 && objs[j].d > o.d) objs[j + 1] = objs[j--];
    objs[j + 1] = o;
  }
  // one broken thing must never take the whole picture down
  const safe = o => {
    try {
      drawObj(o, t, still);
    } catch (err) {
      if (!drawErr) console.warn('draw', o.t, err);
      drawErr = true;
      base2();
    }
  };
  // behind the pen, its back fence, the animals in it, its front fence, the rest
  const far = o => !o.pen && (o.y < A.FENCE.y0 || (o.x < A.FENCE.x0 && o.y < A.FENCE.y1));
  for (const o of objs) if (far(o)) safe(o);
  X.drawImage(fenceB, 530, 145, 410, 240);
  for (const o of objs) if (o.pen) safe(o);
  X.drawImage(fenceC, 530, 145, 410, 240);
  for (const o of objs) if (!o.pen && !far(o)) safe(o);
  if (cal.night) {
    X.save();
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.fillStyle = NIGHT;
    X.fillRect(0, 0, cv.width, cv.height);
    X.restore();
    D.shine(objs, at2);
  }
  D.over(t);
  E.over(t);
  // needs, over the night so they stay readable
  const bob = still ? 0 : Math.sin(t / 350) * 2;
  for (const o of objs) {
    if (o.t === 'ev') E.needs(o, at2(o.x, o.y), bob);
    else if (o.t === 'crop') {
      const p = at2(o.x, o.y);
      if (o.st === 'dry') bub('drop', p[0], p[1] - o.top + 6 + bob, 0.66, painter('drop'));
      else if (o.st === 'ripe' && !still) {
        const a = (t / 700 + o.x * 1.7 + o.y) % 3;
        if (a < 1) star(p[0] + Math.sin(o.x * 9) * 12, p[1] - o.top * 0.8, Math.sin(a * Math.PI) * 7);
      }
    } else if (o.t === 'beast') {
      const a = f.an[o.i];
      if (!a) continue;
      const p = at2(o.x, o.y);
      if (o.k === 'dog') {
        if (Date.now() < woof || o.run) bub('woof' + I.lang, p[0], p[1] - o.top, 1, painter('woof'), 48);
      } else if (a.n && R.ANIMAL[a.k].it) bub(R.ANIMAL[a.k].it, p[0], p[1] - o.top + bob, 0.8, painter(R.ANIMAL[a.k].it));
      else if (home() && R.hungry(a)) bub('food', p[0], p[1] - o.top + bob, 0.8, painter('food'));
    } else if (o.t === 'man' && (o.me ? nap : o.p.a === 4)) {
      const p = at2(o.x, o.y);
      bub('zz', p[0] - 14, p[1] - 28 + bob, 0.8, painter('zz'), 38);
    }
  }
  if (hold) {
    const p = at2(...slotXY(hold.i));
    X.lineWidth = 6;
    X.lineCap = 'round';
    X.strokeStyle = 'rgba(70,42,20,.5)';
    X.beginPath();
    X.arc(p[0], p[1] - 18, 24, 0, 7);
    X.stroke();
    X.strokeStyle = '#ffc94d';
    X.beginPath();
    X.arc(p[0], p[1] - 18, 24, -Math.PI / 2, -Math.PI / 2 + Math.min(1, (Date.now() - hold.t0) / HOLD_MS) * Math.PI * 2);
    X.stroke();
  }
  drawFx(t);
  drawTip(t);
  const fd = t - fade;
  if (fd < 350) {
    X.setTransform(1, 0, 0, 1, 0, 0);
    X.fillStyle = `rgba(255,248,230,${(1 - fd / 350).toFixed(2)})`;
    X.fillRect(0, 0, cv.width, cv.height);
  }
}
let drawErr = false;
function star(x, y, r) {
  X.fillStyle = '#fffbd0';
  X.beginPath();
  X.moveTo(x, y - r);
  X.quadraticCurveTo(x, y, x + r, y);
  X.quadraticCurveTo(x, y, x, y + r);
  X.quadraticCurveTo(x, y, x - r, y);
  X.quadraticCurveTo(x, y, x, y - r);
  X.fill();
}
function drawFx(t) {
  for (let i = drops.length - 1; i >= 0; i--) {
    const a = (t - drops[i].t) / 450;
    if (a > 1) drops.splice(i, 1);
    else if (a > 0) A.ell(X, drops[i].x, drops[i].y + a * a * 22, 2, 3.2, 'rgba(120,205,245,.9)');
  }
  X.font = '800 17px Nunito, system-ui, sans-serif';
  X.textBaseline = 'middle';
  X.lineJoin = 'round';
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i];
    const a = (t - f.t) / 1300;
    if (a > 1) {
      floats.splice(i, 1);
      continue;
    }
    if (a < 0) continue;
    const y = f.p[1] - a * 34;
    X.globalAlpha = a > 0.7 ? (1 - a) / 0.3 : 1;
    X.textAlign = f.item ? 'right' : 'center';
    X.lineWidth = 4;
    X.strokeStyle = '#5b3a22';
    X.strokeText(f.text, f.p[0], y);
    X.fillStyle = '#fffbea';
    X.fillText(f.text, f.p[0], y);
    if (f.item) X.drawImage(itemSpr(f.item, sk), f.p[0] - 18, y - 42, A.SW * 0.62, A.SH * 0.62);
    X.globalAlpha = 1;
  }
}
function drawTip(t) {
  if (!tip || t > tip.until) return (tip = null);
  const d = tipText(tip.g);
  if (!d) return (tip = null);
  const [x, y] = tip.g.t === 'slot' ? slotXY(tip.g.i) : beastXY(tip.g.i);
  const o = objs.find(q => q.i === tip.g.i && (q.t === 'crop') === (tip.g.t === 'slot') && q.i != null);
  const p = at2(x, y);
  const py = p[1] - (o ? o.top : 40) - 26;
  X.font = '800 14px Nunito, system-ui, sans-serif';
  const w = X.measureText(d.t).width + 24;
  A.rr(X, p[0] - w / 2, py - 14, w, d.p >= 0 ? 32 : 26, 10, 'rgba(70,42,20,.9)');
  X.fillStyle = '#fff';
  X.textAlign = 'center';
  X.textBaseline = 'middle';
  X.fillText(d.t, p[0], py - 1);
  if (d.p >= 0) {
    A.rr(X, p[0] - w / 2 + 10, py + 9, w - 20, 4, 2, 'rgba(255,255,255,.3)');
    A.rr(X, p[0] - w / 2 + 10, py + 9, Math.max(4, (w - 20) * Math.min(1, d.p)), 4, 2, '#8fdc62');
  }
}

// ---------------------------------------------------------------- name tags
const tagEls = new Map();
function nameNode(id, color = '#ffffff', align = 'center') {
  if (id === ss.me.id) return el('span', null, tr('you'));
  const w = el('span', 'fr');
  w.append(K.nameFrame(f4t, id, { fontSize: '13px', fontWeight: '800', color, textAlign: align, lineHeight: '20px', fontFamily: 'Nunito, system-ui, sans-serif' }));
  return w;
}
// picture and name side by side; both are Free4Talk iframes, so build once and never move them in the page
function faceNode(id, px, color, align = 'left') {
  const w = el('span', 'face');
  w.append(K.avatarFrame(f4t, id, px), nameNode(id, color, align));
  return w;
}
function placeTags() {
  const show = new Set();
  for (const o of objs) {
    if (o.t !== 'man' || !o.id) continue;
    show.add(o.id);
    let e = tagEls.get(o.id);
    if (!e) {
      e = el('div', 'tag');
      e.append(K.avatarFrame(f4t, o.id, 28), nameNode(o.id));
      $('#tags').append(e);
      tagEls.set(o.id, e);
    }
    const p = at2(o.x, o.y);
    const s = toScreen(p[0], p[1] - ((o.me ? nap : o.p.a === 4) ? -26 : 64));
    const tf = `translate3d(${Math.round(s[0])}px,${Math.round(s[1] - 20)}px,0)`;
    if (e.style.transform !== tf) e.style.transform = tf;
    const th = sneaks.has(o.id) || o.p.a === 5;
    if (e.classList.contains('thief') !== th) e.classList.toggle('thief', th);
    const ear = Studio.hears(o.id);
    if (e.classList.contains('ear') !== ear) e.classList.toggle('ear', ear);
  }
  tagEls.forEach((e, id) => {
    if (show.has(id)) return;
    e.remove();
    tagEls.delete(id);
  });
}

// ---------------------------------------------------------------- the loop
let lastT = performance.now();
let lastDraw = 0;
function step(dt, t) {
  const ease = (p, sp) => {
    const dx = p.tx - p.x, dy = p.ty - p.y;
    const L = Math.hypot(dx, dy);
    if (L < 0.02) return;
    const m = Math.min(L, Math.max(sp, L * 2.2) * dt);
    if (Math.abs(dx - dy) > 0.05) p.f = dx - dy > 0 ? -1 : 1;
    p.x += (dx / L) * m;
    p.y += (dy / L) * m;
  };
  if (me.path && me.path.length && Math.hypot(me.tx - me.x, me.ty - me.y) < 0.12) [me.tx, me.ty] = me.path.shift();
  ease(me, me.path && me.path.length ? 6 : 4.5);
  peers.forEach(p => p.at === at && ease(p, 4.5));
  let thief = null;
  for (const o of objs) {
    if (o.t !== 'man') continue;
    o.x = o.p.x;
    o.y = o.p.y;
    o.d = D.depth(o.x, o.y);
    o.pen = inPen(o.x, o.y);
    if (sneaks.has(o.id) || (o.me ? hold : o.p.a === 5)) thief = o;
  }
  const still = calm.matches;
  for (const o of objs) {
    if (o.t !== 'beast' || o.k === 'hive') continue;
    if (o.k === 'dog') {
      o.run = !!thief;
      const gx = thief ? thief.x - 0.9 : o.x0, gy = thief ? thief.y + 0.4 : o.y0;
      const dx = gx - o.x, dy = gy - o.y, L = Math.hypot(dx, dy);
      if (L > 0.05) {
        const m = Math.min(L, 5 * dt);
        o.x += (dx / L) * m;
        o.y += (dy / L) * m;
        if (Math.abs(dx - dy) > 0.05) o.f = dx - dy > 0 ? -1 : 1;
        o.d = D.depth(o.x, o.y);
      }
      continue;
    }
    if (still) continue;
    const a = t / 4200 + o.ph;
    o.x = o.x0 + Math.sin(a) * 0.28;
    o.y = o.y0 - Math.sin(a) * 0.14 + Math.sin(a * 0.7) * 0.1;
    o.f = Math.cos(a) > 0 ? -1 : 1;
    o.d = D.depth(o.x, o.y);
  }
}
const GAP = [1000 / 60, 1000 / 30, 1000 / 20];
let lastRaf = 0;
let lastMove = performance.now(); // nobody at the mouse for two minutes: 30 frames are enough, the machine stays cool
['pointermove', 'pointerdown', 'keydown', 'wheel'].forEach(k => window.addEventListener(k, () => (lastMove = performance.now()), { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => (lastMove = performance.now()));
function level(lv) {
  const slow = lv === 2;
  PERF.lv = lv;
  PERF.bad = PERF.good = 0;
  if (slow === PERF.slow) return;
  PERF.slow = slow;
  PERF.cap = slow ? 1 : 2;
  PERF.budget = slow ? 0.7e6 : 1.7e6;
  fit();
}
// Judged once a second: two bad seconds go a level down, a stretch of easy ones goes back up. A try that fails doubles the
// wait for the next one. A gap of a quarter second or more is a hidden tab or a hiccup, never a slow machine.
function pace60(ms, skip) {
  if (skip || ms > 250) return void (PERF.n = PERF.sum = 0);
  PERF.n++;
  PERF.sum += ms;
  if (PERF.sum < 1000) return;
  const avg = PERF.sum / PERF.n, { lv, dms, iv } = PERF;
  PERF.n = PERF.sum = 0;
  const now = performance.now();
  PERF.bad = lv < 2 && (avg > [24, 58][lv] || dms > [10, 24][lv]) ? PERF.bad + 1 : 0;
  PERF.good = lv && iv < 21 && dms < (lv === 2 ? 12 : 6) ? PERF.good + 1 : 0;
  if (PERF.bad >= 2) {
    if (PERF.upAt) PERF.wait = now - PERF.upAt < 30000 ? Math.min(300, PERF.wait * 2) : 10;
    PERF.upAt = 0;
    level(lv + 1);
  } else if (PERF.good >= PERF.wait) {
    PERF.upAt = now;
    level(lv - 1);
  }
}
function frame(t) {
  requestAnimationFrame(frame);
  const raf = t - lastRaf;
  lastRaf = t;
  if (raf > 0 && raf < 50) PERF.iv += (raf - PERF.iv) * 0.05;
  const rest = mini() || !!open, away2 = t - lastMove > 120000;
  const gap = mini() ? 400 : open ? 120 : GAP[away2 ? Math.max(1, PERF.lv) : PERF.lv];
  // to the nearest frame of the screen: 60 on 60 Hz, 72 on 144 Hz, always evenly spaced
  if (t - lastDraw < gap - PERF.iv / 2) return;
  const dt = Math.min(0.1, (t - lastT) / 1000);
  pace60(t - lastDraw, rest || away2 || t < 6000);
  lastT = t;
  lastDraw = t;
  if (hold && Date.now() - hold.t0 >= HOLD_MS) {
    ask('steal', hold.i);
    hold = null;
  }
  step(dt, t);
  const a = performance.now();
  draw(t);
  PERF.dms += (performance.now() - a - PERF.dms) * 0.1;
  placeTags();
}
// the slow clock: growth, orders, naps, gifts, neighbours. Browsers slow it down in a hidden tab; times are absolute, so that is fine
let lastGrub = Date.now();
let lastFetch = 0;
let lastSync = 0;
function tick() {
  const now = Date.now();
  if (frozen) return;
  const lv0 = lvSeen;
  R.tick(F, now, rand);
  if (G) R.tick(G, now);
  const vis = document.visibilityState !== 'hidden';
  if (vis && now - lastGrub > 0 && now - lastGrub < 5000 && R.grubs(F, now - lastGrub, rand)) changed();
  lastGrub = now;
  if (!nap && home() && !open && !D.on && now - lastInput > NAP_MS) {
    nap = true;
    napMark = mark();
    me.path = [];
    [me.tx, me.ty] = D.bed(F) || BED_AT;
    me.x = me.tx;
    me.y = me.ty;
    sayHi();
  }
  // while the farmer rests the dog brings things in; products only, never crops
  if (nap && now - lastFetch > 20000) {
    lastFetch = now;
    let n = 0;
    F.an.forEach((a, j) => {
      const r = a.n ? R.collect(F, j) : null;
      if (r && r.ok) n += r.n;
    });
    if (n) {
      napMark.fetched += n;
      if (vis) K.toast(tr('t.dogfetch', { n }), 'info');
      changed();
    }
  }
  sneaks.forEach((s, id) => now - s.t > (s.k ? LOOT_MS : 6000) && sneaks.delete(id));
  if (going && now - going.t > 5000) {
    going = null;
    K.toast(tr('t.nogo'), 'bad');
  }
  if (guests.size && (farmDirty || now - lastSync > 15000)) {
    lastSync = now;
    pushFarm();
  }
  farmDirty = false;
  if (F.out.length && now - lastOut > 6000) {
    lastOut = now;
    const ids = ss.allIds();
    F.out = F.out.filter(g => {
      if (now - g.t > 3600000 || g.t > now) {
        R.put(F, g.k, g.n);
        return false;
      }
      if (ids.includes(g.to)) ss.send(g.to, { t: 'GIFT', id: g.id, k: g.k, n: g.n });
      return true;
    });
    if (!saveT) saveT = setTimeout(save, 600);
  }
  if (ss.started && hiKey !== hiNow()) sayHi();
  if (lv0 === lvSeen && R.lvOf(F) > lvSeen) changed();
  if (now - lastSave > 15000) {
    lastSave = now;
    save();
  }
  E.tick(now);
  D.tick();
  stages();
  ui();
  tellOdd();
  if (sadDue && ss.started && vis && home() && !nap && !open && !ptr.size && !E.busy() && !D.on && !mini()) {
    sadDue = false;
    F.gd.sad = 1;
    save();
    modal('sad');
  } else if (lvUp && !ptr.size && !open && !E.busy() && !D.on) {
    const from = lvUp;
    lvUp = 0;
    modal('lv', from);
  } else if (greet !== R.dayOf(now) && ss.started && vis && home() && !nap && !open && !ptr.size && !E.busy() && !D.on && !mini()) {
    // the gift of the day shows itself once; a new farmer learns to farm first
    greet = R.dayOf(now);
    if (F.st.deliver && R.canCheck(F, now)) modal('goals', 'in');
  }
}
// Far more than their work can have brought (guard.js odd): a quiet, sad word, once, and one email to the author at once.
// Again only when an edited copy with far too much was put back, then at most one email a day. Nothing is taken here.
const GD = window.FMGuard;
const wasF = savedBad && savedWas ? R.clean(savedWas, Date.now()) : null;
const oddBack = GD.odd(wasF, Date.now(), R);
const oddNow = GD.odd(F, Date.now(), R);
let sadDue = oddBack || (oddNow && !F.gd.sad);
let oddTell = (oddBack && !(Date.now() - F.gd.at < R.DAY)) || (oddNow && !F.gd.at);
let oddTryAt = 0;
function oddNote() {
  const f = oddBack ? wasF : F;
  return `coins=${f.coins}; worth=${Math.round(GD.worth(f, R))}; most=${Math.round(GD.income(f, Date.now(), R))}; xp=${f.xp}; most xp=${GD.work(f)}; harvests=${f.st.harvest}; put back=${oddBack ? 'yes' : 'no'}`;
}
async function tellOdd() {
  if (!oddTell || frozen || !ss.started || Date.now() < oddTryAt || !window.F4TFeedback || !window.F4TFeedback.report) return;
  oddTryAt = Date.now() + 60e3; // it did not leave: again in a minute
  if (!(await window.F4TFeedback.report({ game: 'Pixel Farm', type: 'Cheat detector', lang: I.lang, text: `Cheat detector: ${oddBack ? 'edited again, put back' : 'far more than the work can have paid'}\n(${oddNote()})` }))) return;
  oddTell = false;
  F.gd.at = Date.now();
  save();
}
const SAD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 110"><g stroke="#8fb4d8" stroke-width="2" stroke-linecap="round" opacity=".7">${Array.from({ length: 22 }, (_, i) => `<path d="M${(i * 47) % 196 + 4} ${(i * 31) % 96}l-2 8"/>`).join('')}</g><ellipse cx="100" cy="103" rx="36" ry="5" fill="#000" opacity=".12"/><path d="M89 92v10m-6 0h11M111 92v10m-5 0h11" stroke="#e08a2c" stroke-width="3.500" stroke-linecap="round" fill="none"/><path d="M100 24c21 0 35 17 35 38s-15 33-35 33-35-12-35-33 14-38 35-38z" fill="#ffd95a" stroke="#c98f1e" stroke-width="2.500"/><path d="M96 25c-3-8-9-8-10-5M101 24c0-9 7-11 9-7" stroke="#c98f1e" stroke-width="2.500" fill="none" stroke-linecap="round"/><path d="M66 63c-8 5-9 15-4 21 6-1 10-6 11-12M134 63c8 5 9 15 4 21-6-1-10-6-11-12" fill="#f3bf3c" stroke="#c98f1e" stroke-width="2.200"/><path d="M79 45l12-5M121 45l-12-5" stroke="#6b4a1c" stroke-width="2.500" stroke-linecap="round"/><circle cx="87" cy="54" r="5" fill="#3a2a1a"/><circle cx="113" cy="54" r="5" fill="#3a2a1a"/><circle cx="85.500" cy="52" r="1.700" fill="#fff"/><circle cx="111.500" cy="52" r="1.700" fill="#fff"/><path d="M94 65q6-6 12 0l-6 3z" fill="#e88a2c"/><path d="M84 62c-5 8-4 12 0 12s5-4 0-12zM117 64c-5 9-4 13 0 13s5-4 0-13z" fill="#7cc4f2" stroke="#4d9bd0"/></svg>`;
function sad(p, head, body) {
  p.classList.add('slim');
  body.classList.add('mid', 'sad');
  const pic = el('img');
  pic.src = `data:image/svg+xml,${encodeURIComponent(SAD)}`;
  pic.alt = '';
  body.append(pic, ...['sad.a', 'sad.b', oddBack ? 'sad.back' : 'sad.keep'].map(k => el('p', null, tr(k))), button('btn', tr('sad.ok'), () => modal('')), button('no', tr('sad.no'), () => {
    modal('');
    if (window.F4TFeedback) window.F4TFeedback.open({ game: 'Pixel Farm', lang: I.lang, tag: { type: 'Cheat detector reply', note: oddNote() } });
  }));
  p.replaceChildren(...head(tr('sad.t')), body);
}
let lastOut = 0;
let greet = 0;
let lastSave = Date.now();
function wake() {
  lastInput = Date.now();
  if (!nap) return;
  nap = false;
  walkTo(4.8, 10.6);
  if (lastInput - napMark.t > 5 * R.MIN) {
    away = napMark;
    modal('back');
  }
  napMark = null;
  sayHi();
  ui();
}
window.addEventListener('pointerdown', wake, true);
window.addEventListener('keydown', wake, true);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') return flush();
  lastGrub = Date.now();
  tick();
});

// ---------------------------------------------------------------- weather, merchant, stars, mini game (events.js)
const E = window.FMEvents.create({
  K, R, A, tr, name, X, cam, PERF, calm, toWorld, bub, changed, home, modal,
  img: id => img(id), button: (...a) => button(...a), clock: clockText,
  get F() { return F; }, get W() { return W; }, get H() { return H; }, get dpr() { return dpr; }, get sk() { return sk; },
  nap: () => nap, open: () => open,
  redo: () => (rebuild = true),
  clear: () => (tray(false), (tool = 'hand')),
  float: (wx, wy, text, item) => float(...toTile(wx, wy + 40), text, item),
});

// ---------------------------------------------------------------- daily gift, jobs, medals (goals.js)
const Goals = window.FMGoals.create({
  K, R, tr, PERF, changed, modal, long: longText, img: id => img(id), button: (...a) => button(...a),
  get F() { return F; },
});

// ---------------------------------------------------------------- decorating (decor.js)
const D = window.FMDecor.create({
  K, R, A, tr, X, cam, calm, PERF, home, changed, toWorld, toTile, float, roofOf: id => roofOf(id), button: (...a) => button(...a),
  me: () => ss.me.id, objs: () => objs, season: () => season,
  playing: () => Studio.hears(ss.me.id),
  windy: () => R.weather(Date.now()).k === 'wind',
  get F() { return F; }, get sk() { return sk; },
  redraw: () => (rebuild = true),
  settle: () => Studio.place(),
  clear: () => (modal(''), tray(false), (tool = 'hand')),
  view: () => (clampCam(), (bgAt = 0), (rebuild = true), ui()),
});

// ---------------------------------------------------------------- touch and mouse
const ptr = new Map();
let drag = null; // { mode: 'swipe' | 'pan' | 'hold', a, done:Set, x, y, moved, g }
let pinch = 0;
function hit(cx, cy) {
  const [wx, wy] = toWorld(cx, cy);
  const ev = E.hit(wx, wy);
  if (ev) return ev;
  if (home() && D.well(wx, wy)) return { t: 'wish' };
  // people first when they matter, then the animal nearest to the finger, then the ground
  if (home() && sneaks.size)
    for (const o of objs) {
      if (o.t !== 'man' || !sneaks.has(o.id)) continue;
      const p = at2(o.x, o.y);
      if (Math.abs(wx - p[0]) < 34 && wy > p[1] - 80 && wy < p[1] + 16) return { t: 'man', id: o.id };
    }
  let best = null, bd = 1e9;
  for (const o of objs) {
    if (o.t !== 'beast' && o.t !== 'poop' && !(o.t === 'crop' && o.i >= 100)) continue;
    // a dog on the chase stands in front of the very plant in question; sneaky fingers are after plants only
    if (o.t === 'beast' && (o.run || (!home() && tool === 'steal') || Math.hypot(o.x - o.x0, o.y - o.y0) > 1)) continue;
    const p = at2(o.x, o.y);
    const top = o.top || 16;
    const dx = Math.abs(wx - p[0]), y = wy - p[1];
    if (dx > (o.t === 'poop' ? 16 : 27) || y > 12 || y < -top - 30) continue;
    const d = dx + Math.abs(y + top / 2) * 0.6;
    if (d < bd) {
      bd = d;
      best = o;
    }
  }
  if (best) return best.t === 'crop' ? { t: 'slot', i: best.i } : best.t === 'poop' ? { t: 'poop', x: best.x, y: best.y } : { t: 'beast', i: best.i };
  const [x, y] = toTile(wx, wy);
  const i = plotIx[Math.floor((x - A.BED.x) / A.BED.s) + ',' + Math.floor((y - A.BED.y) / A.BED.s)];
  if (i != null && i < V().p.length) return { t: 'slot', i };
  if (home() && i === F.p.length && F.p.length < R.PLOTS) return { t: 'land', x, y };
  for (let j = 0; j < R.TREES; j++) if (Math.abs(x - TREE_AT[j][0]) < 0.6 && Math.abs(y - TREE_AT[j][1]) < 0.6) return { t: 'slot', i: 100 + j };
  return { t: 'ground', x, y };
}
const gkey = g => g.t + (g.i ?? '');
cv.addEventListener('pointerdown', e => {
  if (frozen || mini()) return;
  try {
    cv.setPointerCapture(e.pointerId);
  } catch (err) {
    /* the pointer is already gone */
  }
  ptr.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptr.size === 2) {
    hold = drag = null;
    if (D.on) D.cancel();
    pinch = gap2();
    return;
  }
  if (ptr.size > 2) return;
  if (D.on) return void (drag = D.down(e.clientX, e.clientY));
  const g = hit(e.clientX, e.clientY);
  const a = actionFor(g);
  drag = { mode: 'pan', a, g, x: e.clientX, y: e.clientY, moved: 0, done: new Set([gkey(g)]) };
  if (a === 'steal') {
    drag.mode = 'hold';
    if (R.slot(G, g.i).r) return K.toast(tr('t.robbed'), 'bad');
    hold = { i: g.i, t0: Date.now() };
    crime = { farm: at, k: '', until: Date.now() + HOLD_MS + 4000 };
    const [x, y] = slotXY(g.i);
    walkTo(x + 0.75, y + 0.15);
    ss.send(at, { t: 'SNEAK', i: g.i });
  } else if (SWIPE.has(a)) {
    drag.mode = 'swipe';
    if (act(a, g)) drag.a = ''; // it failed (no coins, barn full): one message is enough
  }
});
const gap2 = () => {
  const [a, b] = [...ptr.values()];
  return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
};
cv.addEventListener('pointermove', e => {
  const p = ptr.get(e.pointerId);
  if (!p) {
    if (D.on) return void (e.pointerType === 'mouse' && (cv.style.cursor = D.hover(e.clientX, e.clientY)));
    if (e.pointerType === 'mouse' && !frozen) {
      const g = hit(e.clientX, e.clientY);
      cv.style.cursor = actionFor(g) ? 'pointer' : 'default';
      if (g.t === 'beast' || g.t === 'slot') tip = { g, until: performance.now() + 900 };
    }
    return;
  }
  const [px, py] = p;
  p[0] = e.clientX;
  p[1] = e.clientY;
  if (ptr.size === 2) {
    const d = gap2();
    setZoom((zoom * d) / pinch);
    pinch = d;
    cam.x -= (e.clientX - px) / 2 / cam.z;
    cam.y -= (e.clientY - py) / 2 / cam.z;
    return void clampCam();
  }
  if (!drag) return;
  drag.moved = Math.max(drag.moved, Math.hypot(e.clientX - drag.x, e.clientY - drag.y));
  if (drag.mode === 'deco') D.drag(px, py, e.clientX, e.clientY);
  else if (drag.mode === 'swipe') {
    const n = Math.max(1, Math.ceil(Math.hypot(e.clientX - px, e.clientY - py) / 12));
    for (let i = 1; i <= n; i++) {
      const g = hit(px + ((e.clientX - px) * i) / n, py + ((e.clientY - py) * i) / n);
      if (!drag.a || drag.done.has(gkey(g))) continue;
      drag.done.add(gkey(g));
      if (actionFor(g) === drag.a && act(drag.a, g)) drag.a = '';
    }
  } else if (drag.mode === 'hold') {
    const g = hit(e.clientX, e.clientY);
    if (hold && g.i !== hold.i) hold = null;
  } else if (drag.moved > 7) {
    cam.x -= (e.clientX - px) / cam.z;
    cam.y -= (e.clientY - py) / cam.z;
    clampCam();
  }
});
function up(e) {
  if (!ptr.delete(e.pointerId)) return;
  hold = null;
  const d = drag;
  drag = null;
  if (D.on) return void (d && d.deco && (e.type === 'pointercancel' ? D.cancel() : D.up(d, e.clientX, e.clientY)));
  if (!d || d.mode !== 'pan' || d.moved > 7 || e.type === 'pointercancel') return;
  if (d.a) return void act(d.a, d.g);
  if (d.g.t === 'ground') {
    walkTo(d.g.x, d.g.y);
    if (!$('#tray').hidden) {
      tray(false);
      tool = 'hand';
      ui();
    }
  } else if (d.g.t !== 'man') {
    tipFor(d.g);
    if (!home() && tool === 'steal') K.toast(tr('t.raw'), 'info');
  }
}
cv.addEventListener('pointerup', up);
cv.addEventListener('pointercancel', up);
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('wheel', e => {
  e.preventDefault();
  const [wx, wy] = toWorld(e.clientX, e.clientY);
  setZoom(zoom * Math.exp(-e.deltaY * 0.0012));
  cam.x = wx - (e.clientX - W / 2) / cam.z;
  cam.y = wy - (e.clientY - H / 2) / cam.z;
  clampCam();
}, { passive: false });

// ---------------------------------------------------------------- the panels around the field
const img = id => {
  const i = el('img');
  i.src = A.icon(id);
  i.alt = '';
  i.draggable = false;
  return i;
};
const keys = {};
const put1 = (k, v, fn) => keys[k] !== v && ((keys[k] = v), fn(v));
const button = (cls, text, fn) => {
  const b = el('button', cls, text);
  b.type = 'button';
  b.onclick = () => {
    K.sound.click();
    fn();
  };
  return b;
};
function count(f) {
  const n = { ripe: 0, dry: 0, grub: 0, empty: 0, hungry: 0, ready: 0, poop: f.po };
  f.p.concat(f.tr.filter(s => s.k)).forEach(s => {
    const st = R.status(s);
    if (st in n) n[st]++;
    if (s.b && st !== 'ripe') n.grub++;
  });
  f.an.forEach(a => {
    if (a.n) n.ready++;
    else if (R.hungry(a)) n.hungry++;
  });
  return n;
}
function ui() {
  if (mini()) return;
  const L = R.level(V().xp); // on a visit: the level of that farm
  const cal = R.calendar(Date.now());
  put1('lv', L.lv, v => ($('#lv').textContent = v));
  put1('xp', L.in / L.of, v => ($('#xp').style.transform = `scaleX(${v.toFixed(3)})`));
  put1('coins', F.coins, v => ($('#coin-n').textContent = v.toLocaleString(I.lang === 'vi' ? 'vi' : 'en')));
  put1('farm', home() ? '' : at, v => $('#farm').replaceChildren(v ? faceNode(v, 24, '#5b3a22') : tr('ph.farm')));
  put1('decob', !home(), v => ($('#deco-btn').hidden = v));
  put1('goals', home() ? Goals.ready() : -1, v => {
    $('#goal-btn').hidden = v < 0;
    $('#goal-btn b').hidden = v < 1;
    $('#goal-btn b').textContent = v;
  });
  const hh = Math.floor(cal.hour), mm = Math.floor(((cal.hour % 1) * 60) / 10) * 10;
  put1('clock', `${cal.season}|${cal.day}|${hh}|${mm}|${E.icon()}`, () => {
    const c = $('#clock');
    c.replaceChildren(`${E.icon()} ${tr('s' + cal.season)}`, el('span', 'long', ` · ${tr('day', { n: cal.day })}`), ` · ${cal.night ? '🌙' : '🕘'} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`);
  });
  tools();
  side();
  hint();
  const full = R.room(F) < 1;
  put1('barn', `${R.count(F)}/${R.cap(F)}`, v => ($('#barn-btn span').textContent = `${tr('barn')} ${v}`));
  put1('full', full, v => $('#barn-btn').classList.toggle('full', v));
  put1('left', home() ? `n${peers.size}` : 'home', v => {
    $('#left-btn i').textContent = v === 'home' ? '🏠' : '🏡';
    $('#left-btn span').textContent = v === 'home' ? tr('home') : `${tr('neighbours')}${peers.size ? ` (${peers.size})` : ''}`;
  });
  put1('help', home() && [...peers.values()].some(p => p.d && !p.z), v => $('#left-btn').classList.toggle('hot', v));
  put1('hop', !home() && peers.size > 1, v => {
    $('#hop-btn').hidden = !v;
    document.body.classList.toggle('four', v);
  });
  if (open === 'village') village();
}
const TOOLS = { hand: '🖐️', seed: '🌱', water: '💧', cut: '🧺', feed: '🌾', steal: '🤫', gift: '🎁', heart: '❤️' };
function tools() {
  put1('tools', home() ? 'h' : 'v', () => {
    $('#tools').replaceChildren(...(home() ? ['hand', 'seed', 'water', 'cut', 'feed'] : ['hand', 'steal', 'gift', 'heart']).map(k => {
      const b = button('tool', null, () => pickTool(k));
      b.dataset.t = k;
      b.append(el('i', null, TOOLS[k]), el('span', null, tr('tool.' + k)));
      return b;
    }));
    keys.tool = null;
  });
  put1('tool', tool, v => document.querySelectorAll('.tool').forEach(b => {
    b.classList.toggle('on', b.dataset.t === v);
    b.setAttribute('aria-pressed', String(b.dataset.t === v));
  }));
}
function pickTool(k) {
  if (k === 'gift') return modal('barn');
  if (k === 'heart') return ask('heart', 0);
  const again = tool === k;
  tool = k;
  if (k === 'seed') tray(again ? $('#tray').hidden : true);
  else tray(false);
  ui();
}
function tray(on) {
  const t = $('#tray');
  t.hidden = !on;
  if (!on) pickAt = null;
  if (!on) return;
  const lv = R.lvOf(F), se = R.calendar(Date.now()).season;
  const list = R.CROPS.filter(c => !!c.tree === trayTree);
  const upto = list.findIndex(c => c.lv > lv);
  // everything open, and the next one to look forward to
  const show = upto < 0 ? list : list.slice(0, upto + 1);
  const cells = show.map(c => {
    const b = button(`seed${seed === c.id ? ' on' : ''}${c.lv > lv ? ' off' : ''}${c.se === se ? ' like' : ''}`, null, () => {
      if (c.lv > lv) return K.toast(tr('t.lv', { n: c.lv }), 'info');
      seed = c.id;
      tool = 'seed';
      const to = pickAt;
      pickAt = null;
      if (to && home() && !frozen && R.status(R.slot(F, to.i)) === 'empty') act('plant', to);
      tray(true);
      ui();
    });
    if (c.again || c.tree) b.title = tr('seed.again');
    if (c.se === se) b.title = tr('seed.like');
    const cost = R.seedCost(F, c);
    b.append(img(c.id), el('b', null, name(c.id)), el('em', null, c.lv > lv ? tr('need', { n: c.lv }) : cost ? `${cost} 🪙` : tr('seed.free')), el('div', null, `${c.again || c.tree ? '🔁 ' : ''}${longText(c.t)}`));
    return b;
  });
  const sw = button('seed', null, () => {
    trayTree = !trayTree;
    seed = '';
    pickAt = null;
    tray(true);
  });
  sw.append(img(trayTree ? 'carrot' : 'treebare'), el('b', null, tr(trayTree ? 'seed.t' : 'seed.tree')));
  const fz = button(`seed${seed === 'fert' ? ' on' : ''}${F.fert ? '' : ' off'}`, null, () => {
    seed = 'fert';
    tool = 'seed';
    pickAt = null;
    tray(true);
    ui();
  });
  fz.append(img('fert'), el('b', null, tr('seed.fert')), el('em', null, `× ${F.fert}`));
  const dg = button(`seed${seed === 'dig' ? ' on' : ''}`, null, () => {
    seed = 'dig';
    tool = 'seed';
    pickAt = null;
    tray(true);
    ui();
  });
  dg.append(img('shovel'), el('b', null, tr('seed.dig')), el('em', null, tr('seed.digd')));
  const x = t.scrollLeft;
  t.replaceChildren(...cells, fz, dg, sw);
  t.scrollLeft = x;
}
function side() {
  const el0 = $('#side');
  if (el0.hidden !== !home()) el0.hidden = !home();
  if (!home()) return;
  const n = count(F);
  const can = F.or.some(o => R.canDeliver(F, o));
  put1('tabs', `${sideTab}|${can}|${sneaks.size > 0}|${document.body.classList.contains('side')}`, () => {
    $('#tab-or').textContent = tr('orders');
    $('#tab-td').textContent = tr('todo');
    $('#tab-or').className = `${sideTab === 'or' ? 'on' : ''}${can ? ' hot' : ''}`;
    $('#tab-td').className = `${sideTab === 'td' ? 'on' : ''}${sneaks.size ? ' hot' : ''}`;
  });
  const box = $('#list');
  if (sideTab === 'or') {
    const now = Date.now();
    const key = 'or' + F.or.map((o, i) => (o.n ? o.n.map(([k, q]) => `${k}${Math.min(q, F.inv[k] || 0)}/${q}`).join() + R.orderCoins(F, o) : clockText(o.at - now)) + i).join('|');
    put1('list', key, () => box.replaceChildren(...F.or.map((o, i) => {
      if (!o.n) return el('div', 'o', tr('wait', { t: clockText(o.at - now) }));
      const row = el('div', `o${R.canDeliver(F, o) ? ' ok' : ''}`);
      const go = button('go', null, () => deliver(i));
      o.n.forEach(([k, q]) => {
        const s = el('span', 'n');
        s.title = name(k);
        s.append(img(k), `${Math.min(q, F.inv[k] || 0)}/${q}`);
        go.append(s);
      });
      go.append(el('b', null, `+${R.orderCoins(F, o)}`));
      const x = button('x', '✕', () => (R.skip(F, i, Date.now()), changed()));
      x.title = tr('order.skip');
      x.setAttribute('aria-label', x.title);
      row.append(go, x);
      return row;
    })));
    return;
  }
  const rows = [];
  if (sneaks.size) rows.push(['td.thief', '🚨', 0, 'bad']);
  [['ripe', '🧺'], ['grub', '🐛'], ['dry', '💧'], ['ready', '🥚'], ['hungry', '🌾'], ['poop', '🧹'], ['empty', '🌱']].forEach(([k, i]) => n[k] && rows.push(['td.' + k, i, n[k], '']));
  if (!rows.length) rows.push(['td.none', '😌', 0, 'ok']);
  put1('list', 'td' + JSON.stringify([rows, F.q, lvSeen]), () => {
    const out = rows.slice(0, 5).map(([k, i, c, cls]) => el('div', `o ${cls}`, `${i} ${tr(k, { n: c })}`));
    out.push(el('div', 'sub', tr('td.today')));
    F.q.a.forEach(q => {
      const r = el('div', `o${q.v >= q.n ? ' ok' : ''}`, `${tr('q.' + q.k)} ${q.v}/${q.n}`);
      r.append(el('b', null, q.v >= q.n ? '✓' : `+${R.questPay(F)}`));
      out.push(r);
    });
    box.replaceChildren(...out);
  });
}
function deliver(i) {
  const q0 = questsDone();
  const r = R.deliver(F, i, Date.now());
  if (!r.ok) return fail(r);
  K.toast(`+${r.coins} 🪙  +${r.xp} XP`, 'good');
  K.sound.win();
  if (questsDone() > q0) setTimeout(() => K.toast(tr('t.quest', { n: R.questPay(F) }), 'good'), 1500);
  changed();
}
// the first minutes: one line that says what to do next
function hint() {
  let k = '';
  if (!home()) k = tool === 'steal' ? 'h.steal' : 'h.visit';
  else if (F.st.deliver < 1 && !open) {
    const n = count(F);
    k = R.canDeliver(F, F.or[0]) ? 'h.order' : n.ripe ? 'h.cut' : n.dry ? 'h.water' : n.empty === F.p.length ? 'h.plant' : n.empty ? 'h.more' : 'h.grow';
  }
  if (nap || D.on || !$('#tray').hidden) k = '';
  put1('hint', k, v => {
    // narrow frames keep the orders folded away: open them when there is something to deliver
    if (v === 'h.order') {
      sideTab = 'or';
      document.body.classList.add('side');
      side();
    }
    $('#hint').hidden = !v;
    if (v) $('#hint').textContent = tr(v, { n: R.HELP_COIN });
  });
}

// ---------------------------------------------------------------- windows
let shopTab = 'an';
let pick = '';
function modal(kind, arg) {
  open = kind;
  const m = $('#modal');
  m.hidden = !kind;
  document.body.classList.toggle('busy', !!kind);
  if (!kind) return ui();
  hold = drag = null;
  const p = m.firstElementChild;
  p.className = 'p panel';
  p.__keyed = null;
  const head = t => {
    const x = button('shut', '✕', () => modal(''));
    x.setAttribute('aria-label', tr('close'));
    return [el('h2', null, t), x];
  };
  const body = el('div', 'body');
  if (kind === 'tab') {
    p.classList.add('slim');
    body.classList.add('mid');
    body.append(button('btn', tr('tab.b'), () => {
      frozen = false;
      claimTab();
      load();
      lvSeen = R.lvOf(F);
      away = null;
      rebuild = true;
      modal('');
    }));
    return p.replaceChildren(el('h2', null, tr('tab.t')), body);
  }
  if (kind === 'sad') return sad(p, head, body);
  if (kind === 'shop') return shop(p, head, body);
  if (kind === 'barn') return barn(p, head, body);
  if (kind === 'village') {
    p.classList.add('fix');
    p.replaceChildren(...head(tr('vil.t')), body);
    const list = el('div');
    list.id = 'vil';
    body.append(list, el('h3', null, tr('vil.log')));
    const log = F.log.slice(-10).reverse();
    log.forEach(e => {
      const r = el('div', `lg${e.a === 'steal' || e.a === 'bite' ? ' bad' : ''}`);
      r.append(faceNode(e.w, 22, '#5b3a22'), el('span', null, tr('log.' + e.a, { k: e.k ? name(e.k).toLowerCase() : '' })));
      body.append(r);
    });
    if (!log.length) body.append(el('p', null, tr('vil.nolog')));
    return village();
  }
  if (kind === 'back') {
    const m0 = away;
    away = null;
    const ev = F.log.filter(e => e.t > m0.log);
    const sum = el('div', 'sum');
    const add = (icon, text, bad) => {
      const d = el('div', bad ? 'bad' : '');
      d.append(icon, text);
      sum.append(d);
    };
    const prod = Math.max(0, readyOf(F) - m0.got) + m0.fetched;
    const helped = ev.filter(e => ['water', 'bug', 'pet', 'gift'].includes(e.a)).length;
    const lost = ev.filter(e => e.a === 'steal').length;
    add(img('corn'), tr('back.ripe', { n: ripeOf(F) }));
    if (prod) add(img('egg'), tr('back.prod', { n: prod }));
    const wet = R.rains(m0.t, Date.now());
    if (wet) add(el('i', null, '🌧️'), tr('back.rain', { n: wet }));
    if (helped) add(img('heart'), tr('back.help', { n: helped }));
    if (lost) add(el('i', null, '🤫'), tr('back.stolen', { n: lost }), true);
    p.classList.add('slim');
    body.classList.add('mid');
    body.append(el('p', null, tr('back.s', { t: longText(Date.now() - m0.t) })), sum, button('btn', tr('ok'), () => modal('')));
    return p.replaceChildren(...head(tr('back.t')), body);
  }
  if (kind === 'lv') {
    const isNew = x => x.lv >= arg && x.lv <= lvSeen;
    const sum = el('div', 'sum');
    [...R.CROPS.filter(isNew), ...R.ANIMALS.filter(a => a.cost && isNew(a))].forEach(x => {
      const d = el('div');
      d.append(img(x.id), name(x.id));
      sum.append(d);
    });
    let coins = 0;
    for (let l = arg; l <= lvSeen; l++) coins += 20 * l;
    const c = el('div');
    c.append(img('coin'), `+${coins}`);
    sum.append(c);
    p.classList.add('slim');
    body.classList.add('mid');
    body.append(el('p', null, tr('lvup.s')), sum, button('btn', tr('ok'), () => modal('')));
    p.replaceChildren(...head(tr('lvup.t', { n: lvSeen })), body);
    K.confetti(PERF.slow ? 12 : 36);
    return K.sound.win();
  }
  if (E.modal(kind, p, head, body, arg) || Goals.modal(kind, p, head, body, arg)) return;
  // help
  const ul = el('ul');
  window.FM_I18N[I.lang]['help.b'].forEach(t => ul.append(el('li', null, t)));
  body.append(ul, el('h3', null, tr('bk.t')), el('p', null, tr('bk.d')));
  const bk = el('div', 'bk');
  const inp = el('input');
  inp.placeholder = tr('bk.ph');
  const copy = button('btn ghost', tr('bk.copy'), async () => {
    const code = exportCode();
    inp.value = code;
    let ok = false;
    try {
      await navigator.clipboard.writeText(code);
      ok = true;
    } catch (err) {
      inp.select();
      try {
        ok = document.execCommand('copy');
      } catch (e) {
        ok = false;
      }
    }
    if (ok) K.toast(tr('bk.copied'), 'good');
  });
  bk.append(copy, inp, button('btn', tr('bk.load'), () => {
    const f = importCode(inp.value);
    if (!f) return K.toast(tr('bk.bad'), 'bad');
    K.confirm({ title: tr('bk.ask'), yes: tr('bk.yes'), no: tr('bk.no'), onYes() {
      F = f;
      lvSeen = R.lvOf(F);
      R.tick(F, Date.now(), rand);
      modal('');
      changed();
      save();
      K.toast(tr('bk.ok'), 'good');
    } });
  }));
  body.append(bk, K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }));
  p.replaceChildren(...head(tr('help.t')), body);
}
const sumOf = s => [...s].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7).toString(36);
function exportCode() {
  // gifts still on their way stay behind: a restored copy must not send them twice
  const s = btoa(unescape(encodeURIComponent(JSON.stringify({ ...F, out: [], log: [] }))));
  return `PF1.${s}.${sumOf(s)}`;
}
function importCode(t) {
  const m = /^PF1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec(String(t).trim());
  if (!m || sumOf(m[1]) !== m[2]) return null;
  try {
    return R.clean(JSON.parse(decodeURIComponent(escape(atob(m[1])))), Date.now());
  } catch (err) {
    return null;
  }
}
function shop(p, head, body) {
  p.classList.add('fix');
  const lv = R.lvOf(F);
  const tabs = el('div', 'ptabs');
  ['an', 'up'].forEach(k => tabs.append(button(shopTab === k ? 'on' : '', tr('shop.' + k), () => {
    shopTab = k;
    modal('shop');
  })));
  const g = el('div', 'g');
  const buy = (cost, need, state, fn) => {
    const locked = lv < need;
    const b = button('btn', state || (locked ? tr('need', { n: need }) : `${cost} 🪙`), () => {
      const r = fn();
      if (!r.ok) return fail(r, need);
      K.sound.win();
      changed();
      const y = body.scrollTop;
      modal('shop');
      const nb = $('#modal .body');
      if (nb) nb.scrollTop = y;
    });
    if (state) b.disabled = true;
    else if (locked || F.coins < cost) b.classList.add('no');
    return b;
  };
  const card = (icon, title, text, b, off) => {
    const c = el('div', `k${off ? ' off' : ''}`);
    c.append(icon, el('b', null, title), el('div', 'd', text), b);
    g.append(c);
  };
  if (shopTab === 'an')
    R.ANIMALS.filter(a => a.cost).forEach(a => {
      const n = F.an.filter(x => x.k === a.id).length;
      const extra = R.has(window.FM_I18N.en, 'an.' + a.id) ? tr('an.' + a.id) : '';
      const text = a.it ? `${tr('gives', { it: name(a.it), t: longText(a.t) })}${extra ? '. ' + extra : ''}` : extra;
      card(img(a.id), `${name(a.id)}${a.max > 1 && n ? ` ${n}/${a.max}` : ''}`, text, buy(a.cost, a.lv, n >= a.max ? tr(a.max > 1 ? 'full' : 'done') : '', () => R.buy(F, a.id)), lv < a.lv);
    });
  else {
    const big = t => {
      const i = el('i', null, t);
      i.style.cssText = 'font-style:normal;font-size:2.6rem;line-height:4.2rem';
      return i;
    };
    card(big('📦'), tr('up.barn'), F.barn < R.BARNS ? tr('up.barn.d', { a: R.cap(F), b: R.cap(F) + 20 }) : String(R.cap(F)), buy(R.barnCost(F), 1, F.barn >= R.BARNS ? tr('full') : '', () => R.upgrade(F, 'barn')));
    card(big('🟫'), tr('up.land'), tr('up.land.d', { n: F.p.length, m: R.PLOTS }), buy(R.landCost(F), R.landLv(F), F.p.length >= R.PLOTS ? tr('full') : '', () => R.land(F)));
    card(big('💦'), tr('up.sp'), tr('up.sp.d'), buy(R.UPS.sp.cost, R.UPS.sp.lv, F.up.sp ? tr('done') : '', () => R.upgrade(F, 'sp')), lv < R.UPS.sp.lv);
    card(big('🥣'), tr('up.fe'), tr('up.fe.d'), buy(R.UPS.fe.cost, R.UPS.fe.lv, F.up.fe ? tr('done') : '', () => R.upgrade(F, 'fe')), lv < R.UPS.fe.lv);
  }
  body.append(g);
  p.replaceChildren(...head(tr('shop')), tabs, body);
}
function barn(p, head, body) {
  p.classList.add('fix');
  const items = R.ITEMS.filter(k => F.inv[k]);
  if (!items.includes(pick)) pick = '';
  const acts = el('div', 'acts');
  const again = () => {
    const y = body.scrollTop;
    modal('barn');
    const nb = $('#modal .body');
    if (nb) nb.scrollTop = y;
  };
  if (!items.length) body.append(el('p', 'mid', tr('barn.empty')));
  const g = el('div', 'g small');
  items.forEach(k => {
    const c = button(`k it${pick === k ? ' on' : ''}`, null, () => {
      pick = k;
      again();
    });
    c.append(img(k), el('b', null, `× ${F.inv[k]}`), el('span', null, name(k)), el('span', 'd', `${R.PRICE[k]} 🪙`));
    g.append(c);
  });
  body.append(g);
  if (pick && home()) {
    const sell = n => {
      const r = R.sell(F, pick, n);
      if (!r.ok) return fail(r);
      K.toast(`+${r.coins} 🪙`, 'good');
      changed();
      again();
    };
    acts.append(button('btn', `${tr('sell1')} · ${R.PRICE[pick]} 🪙`, () => sell(1)), button('btn', `${tr('sellall', { n: F.inv[pick] })} · ${R.PRICE[pick] * F.inv[pick]} 🪙`, () => sell(F.inv[pick] || 0)));
  } else if (pick) {
    acts.append(button('btn', tr('give1'), () => (gift(pick, 1), again())));
    if (F.inv[pick] > 1) acts.append(button('btn', tr('give5'), () => (gift(pick, 5), again())));
  } else if (items.length) acts.append(el('span', null, tr(home() ? 'barn.pick' : 'barn.gift')));
  p.replaceChildren(...head(`${tr('barn.t')} ${R.count(F)}/${R.cap(F)}`), body, acts);
}
function village() {
  const box = $('#vil');
  if (!box) return;
  // who needs a hand comes first, who rests last; the order stays put while the window is open
  const rank = p => (p.d ? 0 : 1) + (p.z ? 2 : 0);
  if (!box.__ids) box.__ids = [...peers.keys()].sort((a, b) => rank(peers.get(a)) - rank(peers.get(b)));
  const ids = box.__ids = box.__ids.filter(id => peers.has(id)).concat([...peers.keys()].filter(id => !box.__ids.includes(id)));
  let none = box.querySelector('.none');
  if (!ids.length && !none) {
    none = el('p', 'none', tr('vil.none'));
    box.append(none);
  } else if (ids.length && none) none.remove();
  K.keyed(box, ids, id => {
    const row = el('div', 'who');
    const w = el('div', 'nmw');
    w.append(faceNode(id, 32, '#5b3a22'));
    row.lv = el('span', 'lvb');
    row.md = el('span', 'mdb');
    row.sub = el('div', 'chips');
    row.go = button('btn', '', () => visit(id));
    // the whole card is the button; the green one is there for the keyboard and for the eye
    row.onclick = e => e.target.closest('.btn') || visit(id);
    row.pic = el('i', 'hp');
    row.append(row.pic, row.lv, row.md, w, row.sub, row.go);
    return row;
  }, (row, id) => {
    const p = peers.get(id), here = id === at;
    const look = [p.k || 'cottage', p.c ?? -1].join();
    if (row.look !== look) {
      row.look = look;
      row.pic.replaceChildren(window.FMDecorArt.homeCard(p.k || 'cottage', p.c ?? -1, roofOf(id), lookOf(id)[0], 2));
    }
    const key = [p.lv, p.l || 0, p.m || 0, p.z, p.d, p.r, p.at === id, here, I.lang].join();
    if (row.key === key) return;
    row.key = key;
    row.lv.textContent = tr('lv', { n: p.lv });
    row.md.hidden = !p.m && !p.l;
    row.md.textContent = [p.l && `❤️ ${p.l}`, p.m && `🏅 ${p.m}`].filter(Boolean).join('  ');
    const chips = [];
    if (p.d) chips.push(['dry', `💧 ${tr('vil.need')}`]);
    if (p.r) chips.push(['ripe', `🧺 ${tr('vil.ripe')}`]);
    chips.push(['', p.z ? `😴 ${tr('vil.nap')}` : p.at === id ? `🏠 ${tr('vil.home')}` : `🚶 ${tr('vil.out')}`]);
    row.sub.replaceChildren(...chips.map(c => el('span', ...c)));
    row.go.textContent = tr(here ? 'vil.here' : 'vil.go');
    row.go.disabled = here;
    row.classList.toggle('at', here);
  });
}

// ---------------------------------------------------------------- buttons, language, sound
function staticText() {
  document.documentElement.lang = I.lang;
  Object.keys(keys).forEach(k => delete keys[k]);
  $('#shop-btn span').textContent = tr('shop');
  $('#goal-btn span').textContent = tr('go.btn');
  $('#hop-btn span').textContent = tr('vil.hop');
  $('#deco-btn span').textContent = tr('de.btn');
  D.lang();
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  $('#help-btn').setAttribute('aria-label', tr('help.t'));
  tagEls.forEach(e => e.remove());
  tagEls.clear();
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (!$('#tray').hidden) tray(true);
  Studio.lang();
  ui();
}
const click = (s, fn) => ($(s).onclick = () => {
  K.sound.click();
  fn();
});
click('#left-btn', () => (home() ? modal('village') : goHome()));
click('#hop-btn', () => modal('village'));
click('#deco-btn', () => D.start());
click('#goal-btn', () => modal('goals', R.canCheck(F, Date.now()) ? 'in' : R.ACH.some(a => R.medalReady(F, a)) ? 'med' : 'jobs'));
click('#barn-btn', () => modal('barn'));
click('#shop-btn', () => modal('shop'));
click('#help-btn', () => modal('help'));
click('#lang-btn', () => (I.set(I.lang === 'vi' ? 'en' : 'vi'), staticText()));
click('#news-btn', () => {
  if (!window.F4TChangelog) return;
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});
['or', 'td'].forEach(k => click('#tab-' + k, () => {
  const b = document.body.classList;
  if (b.contains('slim')) b.toggle('side', !(b.contains('side') && sideTab === k));
  sideTab = k;
  ui();
}));
$('#modal').addEventListener('pointerdown', e => e.target === $('#modal') && open !== 'tab' && modal(''));
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') Studio.close();
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === 'Escape' && D.on && !open) return D.stop();
  if (D.on) return;
  if (e.key === 'Escape') return open ? open !== 'tab' && modal('') : (tray(false), (tool = 'hand'), ui());
  const n = +e.key;
  const b = document.querySelectorAll('.tool');
  if (!open && n >= 1 && n <= b.length) b[n - 1].click();
});
if (window.F4TAudio) window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang });
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { day: 0.1, night: 0.12 } }) : null;
let song = '';
function playMusic() {
  const s = Studio.quiet() ? '' : R.calendar(Date.now()).night ? 'night' : 'day'; // YouTube is on and the player chose silence for the game music
  if (!music || s === song) return;
  song = s;
  music.play(s);
}
$('#coin-i').src = A.icon('coin');

// ---------------------------------------------------------------- YouTube together (studio.js)
// The farm has no room host, the Studio needs one machine for its queue and clock: the one that has kept it longest.
// It says so in its HI (y = seconds, 0 = not me). When it leaves or reloads, the first id left goes on from the last
// state everybody has. Players on v1.0 send no y and are never chosen.
let dj = '';
let djAt = 0; // since when, on this machine's clock
function djAge() {
  return dj && dj === ss.me.id ? 1 + Math.max(0, Math.floor((Date.now() - djAt) / 1000)) : 0;
}
function djSet(id, since) {
  dj = id;
  djAt = since;
  if (id === ss.me.id) sayHi();
  else if (id) ss.send(id, { t: 'HELLO' }); // the queue, please
}
function djElect(skip) {
  const ids = ss.allIds().filter(id => id !== skip && (id === ss.me.id || (peers.has(id) && peers.get(id).y))).sort();
  dj = '';
  if (ids[0] === ss.me.id) djSet(ss.me.id, djAt || Date.now());
}
function djHears(from, d, p) {
  p.y = Number.isFinite(d.y);
  if (!p.y) return;
  const now = Date.now();
  if (d.y > 0) {
    const since = now - Math.min(d.y, 1e7) * 1000;
    if (from === dj) return;
    // two at once: the older one, or the first id when they began together
    const mine = dj && ss.allIds().includes(dj);
    if (!mine || since < djAt - 3000 || (since < djAt + 3000 && from < dj)) djSet(from, since);
    else if (dj === ss.me.id) sayHiTo(from);
  } else if (from === dj) djElect(d.ask ? from : ''); // it started again and knows nothing any more
}
function djTick() {
  if (!ss.started) return;
  if (dj ? !ss.allIds().includes(dj) : Date.now() - readyAt > 2500) djElect(dj);
  Studio.tick();
}
let readyAt = 0;
// where the video window may go: above the buttons on the right, beside the order panel when there is no room under
// its longest list, and on a narrow frame under the order tabs
const studioRects = () => {
  // computed, not read from the order panel: that one is hidden on a visit and grows with its list
  const r = q => $(q).getBoundingClientRect();
  const rem = parseFloat(document.documentElement.style.fontSize) || 16;
  const slim = document.body.classList.contains('slim');
  if (D.on) {
    // the order panel is away: at the right edge above the shelves, or beside them in a low frame (see decor.css)
    const p = r('#deco'), right = innerWidth - 6;
    const beside = p.right < innerWidth - 200;
    const top = beside ? innerHeight - 234 : Math.max(r('#hbtns').bottom, r('#coins').bottom) + 4;
    return { top, side: { left: right - 212, right: right + 6, top: innerHeight, bottom: innerHeight, width: 212, height: 0 }, btns: { top: 0, height: 0 }, lake: { right: right + 6, top } };
  }
  const foot = r('#foot').top - 6;
  const low = Math.max(r('#hbtns').bottom, r('#clock').bottom, r('#coins').bottom);
  const edge = innerWidth - 0.75 * rem;
  const width = Math.max(212, 12.6 * rem);
  const right = foot - 29.5 * rem < 290 ? edge - 12.6 * rem - 6 : edge;
  return {
    top: low,
    side: { left: right - width, right, top: slim ? innerHeight : 4.5 * rem, bottom: foot, width, height: foot - 4.5 * rem },
    btns: { top: 0, height: 0 },
    // under the order tabs, or beside them where the frame is wide but low
    lake: !slim ? { right: 0, top: 0 } : innerWidth > 560 ? { right: edge - 10.2 * rem, top: Math.max(r('#hbtns').bottom, r('#coins').bottom) } : { right: innerWidth, top: Math.max(low, r('#tabs').bottom + 0.6 * rem) + 4 },
  };
};
const Studio = window.PFStudio.create({
  K, f4t, ss, tr, hostId: () => dj, amHost: () => !!dj && dj === ss.me.id, onSound: () => playMusic(), gameMusic: () => !!window.F4TAudio && window.F4TAudio.music > 0,
  click: () => K.sound.click(), nameNode: (id, px, color, align = 'left') => nameNode(id, '#5b3a22', align), rects: studioRects,
});

// ---------------------------------------------------------------- Free4Talk
window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  if (!G) at = ss.me.id;
  rebuild = true;
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = (Array.isArray(e.detail.data) ? e.detail.data : []).filter(p => p && p.id != null).map(p => ({ ...p, id: String(p.id) }));
  const ids = ss.allIds();
  [...peers.keys()].forEach(id => {
    if (ids.includes(id)) return;
    peers.delete(id);
    dropGuest(id);
  });
  if (dj && !ids.includes(dj)) djElect(dj);
  if (G && !ids.includes(at)) goHome(true);
  rebuild = true;
  ui();
});
window.addEventListener('free4talk:display-mode', e => {
  ss.displayMode = e.detail.data;
  const m = ss.displayMode === 'MINIMIZED';
  document.body.classList.toggle('mini', m);
  K.sound.mute(m);
  if (music) music.mute(m);
  if (m && open && open !== 'tab') modal('');
  if (m) Studio.close();
  Studio.place();
  zoom = 1;
  fit();
  centre();
  ui();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (Studio.onMessage(String(from), data)) return;
  onMessage(String(from), data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  readyAt = Date.now();
  if (!at) at = ss.me.id;
  sayHi(true);
});
if (window.F4TReact)
  F4TReact.mount({
    f4t, lang: () => I.lang, pos: { left: '10px', top: '42%' },
    anchor: id => {
      const t = tagEls.get(id);
      if (!t) return null;
      const r = t.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top - 2 };
    },
  });

window.addEventListener('resize', () => {
  fit();
  ui();
});
fit();
centre();
staticText();
if (away) modal('back');
setInterval(tick, 1000);
if (savedBad && !oddBack) setTimeout(() => K.toast(tr('t.back'), 'info'), 4000);
setInterval(() => Studio.place(), 500); // the window grows when a font or a listener comes in
setInterval(() => sendP(Date.now()), 70);
setInterval(playMusic, 3000);
setInterval(djTick, 250);
// a hidden tab's own timers slow down to one a minute: the songs must still follow each other
try {
  const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},500)'], { type: 'text/javascript' })));
  wk.onmessage = () => document.hidden && djTick();
} catch (err) {
  /* no workers: the timer above still runs */
}
playMusic();
requestAnimationFrame(frame);
f4t.sendReady();

if (dev)
  window.__fm = {
    get F() { return F; }, set F(v) { F = v; lvSeen = R.lvOf(F); rebuild = true; ui(); },
    get G() { return G; }, get at() { return at; }, get nap() { return nap; }, get tool() { return tool; }, get open() { return open; }, get hold() { return hold; },
    get objs() { return objs; }, get crime() { return crime; },
    E, Goals, D, Studio, get dj() { return dj; }, get song() { return song; },
    peers, guests, sneaks, cam, PERF, pace60, level, me, ss, tick, changed, modal, visit, goHome, act, ui, draw, exportCode, importCode, setZoom,
    nap0: () => ((lastInput = 0), tick()),
    napFor: ms => (napMark.t -= ms),
    // screen point of a plot, tree, animal or person, for real clicks in the tests
    where: g => {
      const [x, y] = g.t === 'slot' ? slotXY(g.i) : g.t === 'beast' ? beastXY(g.i) : g.t === 'man' ? [peers.get(g.id).x, peers.get(g.id).y] : [g.x, g.y];
      const p = A.P(x, y, g.t === 'slot' && g.i < 100 ? 0 : 18);
      return toScreen(p[0], p[1]);
    },
  };

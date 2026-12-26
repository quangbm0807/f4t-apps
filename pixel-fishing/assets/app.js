// Pixel Fishing — a Free4Talk External App: everyone in the room fishes from the same snowy dock.
// Each player casts, waits for the bite, strikes and reels on their own machine; the catch, the
// coins, the rods and the fish book live in that player's browser. The host's browser (the room
// OWNER at first) keeps only what the room shares: the clock and weather seed, who stands where,
// the room records and the latest catches, and the legendary fish events that players fight over.

const f4t = window.Free4Talk();
const K = window.F4TKit;
const PF = window.PF;
const A = window.PFArt;
const FT = window.PFFeats;
const GD = window.PFGuard;
const { $, el } = K;
const ss = K.session(f4t);
const I = K.i18n(window.PF_I18N, 'pf-lang');
const tr = (k, p) => I.tr(k, p);
const sound = K.sound;

const GAME_ID = 'pixel-fishing';
const GAME_NAME = 'Pixel Fishing';
// this copy's version; peers send theirs in FS so a player left on an old cached copy is told to reopen
const VER = (window.F4TChangelog && window.F4TChangelog.version(GAME_ID)) || '0';
const verGt = (a, b) => {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};
let updShown = false;
function showUpdate(v) {
  if (updShown) return;
  updShown = true;
  const b = el('div', null, tr('upd', { v }));
  b.id = 'upd';
  const x = el('button', null, '✕');
  x.type = 'button';
  x.onclick = () => b.remove();
  b.append(x);
  document.body.append(b);
}
const dev = window.location.href.indexOf('http://localhost:3456/') === 0;
// answers one player's own gifts, or whether one title is real; the list itself is not public
const GIFT_URL = 'https://pf-gifts.pixel-party-games.workers.dev';
const EV_LIFE = 45000; // a legendary fish stays this long if nobody hooks it
const EV_HARD = 100000; // and never longer than this
const EV_SHOW = 6000; // the result stays on screen
const BOSS_LIFE = 150000; // a monster waits this long for someone to hook it
const BOSS_HARD = 240000; // and never fights longer than this
const BOSS_HEAL = 0.15; // of its full health, each time someone on its line loses it
// the most damage one message (every 0.3 s) may carry: above what the strongest rod does, 3.2 a second at 30 frames
const EVD_MAX = 1.2;
const BITE_MS = 750; // time to strike once the float goes under
const rand = () => {
  try {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] / 4294967296;
  } catch (err) {
    return Math.random();
  }
};
const clone = o => JSON.parse(JSON.stringify(o));
const nm = v => (Array.isArray(v) ? v[I.lang === 'vi' ? 1 : 0] : v);
// big prices read better grouped: 100,000 / 100.000
const money = n => n.toLocaleString(I.lang === 'vi' ? 'vi-VN' : 'en-US');
// from `max` up: 1.23B / 1,23 tỷ, rounded down so it never shows more than you own (the full number goes in the tooltip)
function moneyShort(n, max = 1e9) {
  if (n < max) return money(n);
  const [d, u] = n >= 1e12 ? [1e12, 'num.t'] : n >= 1e9 ? [1e9, 'num.b'] : [1e6, 'num.m'];
  return `${money(Math.floor((n / d) * 100) / 100)}${tr(u)}`;
}
const mini = () => document.body.classList.contains('mini');
const fmtKg = kg => (kg < 1 ? kg.toFixed(2) : kg >= 100 ? String(Math.round(kg)) : kg.toFixed(1));

// ---------------------------------------------------------------- public state (everyone gets it)
let S = {
  host: '',
  seed: 0,
  noel: 0,
  tet: 0, // Lunar New Year: 1 = the season, 2 = New Year's Eve and the first three days
  map: 'lake', // the room's spot: lake (snowy lake) or sea (coral bay)
  ord: [], // who stands where on the dock
  look: {}, // id -> hat
  cos: {}, // id -> bought looks { h, o, f, l, p, d } (hat, outfit, float, line, pet, dock prop) and t, the title over the head
  rec: [], // room records of the map the room is on: [{ u, id, f, kg }] heaviest first
  recM: {}, // the room records of every map: map -> the same list
  feed: [], // latest catches: [{ u, id, f, kg, j }] newest first (j: junk/gift id)
  u: 0,
  evn: 0,
  ev: null, // { n, k, x, y, hk: { id: damage }, pool, max, win, kg, gone }
};
// host only
const O = { vouched: {}, vouchAt: {}, evdAt: {}, mapAt: 0, c0: 0, evAt: 0, evEnd: 0, evHard: 0, evClear: 0, dirty: false, lastPush: 0 };
// this machine's clocks
const D = { c0: 0, evEnd: 0 };

// ---------------------------------------------------------------- who runs the room
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const seen = new Set();
const nextHost = (skip = '') => ss.allIds().filter(id => id !== skip).sort()[0] || '';

function devTet() {
  try {
    const v = localStorage.getItem('pf-dev-tet');
    if (dev && v != null) return Number(v);
  } catch (err) {
    /* storage blocked */
  }
  return PF.tetOf(new Date());
}
// a map with an opening date stays locked until then (the dev Tet switch opens it)
function mapOk(m) {
  try {
    if (dev && localStorage.getItem('pf-dev-tet') != null) return PF.MAPS.includes(m);
  } catch (err) {
    /* storage blocked */
  }
  return PF.mapReady(m, Date.now());
}
function devNoel() {
  try {
    const v = localStorage.getItem('pf-dev-noel');
    if (dev && v != null) return Number(v);
  } catch (err) {
    /* storage blocked */
  }
  return PF.noelOf(new Date());
}
function rem() {
  const now = Date.now();
  return { c: now - O.c0, e: S.ev && !S.ev.win && !S.ev.gone ? Math.max(1, O.evEnd - now) : 0 };
}
function push() {
  O.dirty = false;
  O.lastPush = Date.now();
  const tm = rem();
  ss.broadcast({ t: 'STATE', s: S, tm });
  applyState(clone(S), tm);
}
function toOwner(d) {
  if (amHost()) onOwner(ss.me.id, d);
  else if (hostId) ss.send(hostId, d);
}
function becomeHost() {
  const now = Date.now();
  hostId = ss.me.id;
  const tet = devTet();
  // during Tet a new room opens at the Flower Wharf
  if (!S.seed && tet && mapOk('xuan')) S.map = 'xuan';
  S = { ...S, host: ss.me.id, seed: S.seed || 1 + Math.floor(rand() * 1e9), noel: devNoel(), tet };
  O.c0 = D.c0 || now;
  O.evAt = now + 40000 + rand() * 20000;
  O.bossAt = now + 240000 + rand() * 120000;
  ownerSync();
  S.look[ss.me.id] = PROG.look;
  if (!S.cos) S.cos = {};
  S.cos[ss.me.id] = MYC;
  push();
}
function takeover() {
  const now = Date.now();
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  O.c0 = D.c0 || now;
  if (S.ev && !S.ev.win && !S.ev.gone) {
    O.evEnd = D.evEnd || now + 15000;
    O.evHard = now + 40000;
  } else S.ev = null;
  O.evAt = now + 120000;
  ownerSync();
  push();
  K.toast(tr('toast.host'), 'info');
}
function onWho(from) {
  seen.add(from);
  if (amHost()) return push();
  if (from === hostId) {
    const next = nextHost(from);
    if (next === ss.me.id) takeover();
    else hostId = next;
  }
}
function hello() {
  ss.broadcast({ t: 'WHO' });
  setTimeout(() => !hostId && ss.isOwner() && becomeHost(), 1500);
  setTimeout(() => {
    if (hostId) return;
    const ownerHere = ss.isOwner() || ss.participants.some(p => p.role === 'OWNER');
    if (!ownerHere && nextHost() === ss.me.id) becomeHost();
  }, 2500);
  setTimeout(() => {
    if (hostId) return;
    const open = [...seen, ss.me.id].filter(id => ss.allIds().includes(id)).sort();
    if (open[0] === ss.me.id) becomeHost();
  }, 4500);
}

// ---------------------------------------------------------------- host
function ownerSync() {
  const ids = [ss.me.id, ...ss.allIds().filter(id => id !== ss.me.id)].filter(Boolean);
  ids.forEach(id => !S.ord.includes(id) && S.ord.push(id));
  S.ord = S.ord.filter(id => ids.includes(id));
  Object.keys(S.look).forEach(id => !ids.includes(id) && delete S.look[id]);
  if (!S.cos) S.cos = {};
  Object.keys(S.cos).forEach(id => !ids.includes(id) && delete S.cos[id]);
  if (S.ev) Object.keys(S.ev.hk).forEach(id => !ids.includes(id) && offLegend(S.ev, id));
}
// a legend gets back the strength taken by whoever lets go, or the next cast would win a worn-out fish at once
// (a boss is a team fight: its health never comes back)
function offLegend(ev, id) {
  if (!ev.boss) ev.pool = Math.min(ev.max, ev.pool + ev.hk[id]);
  delete ev.hk[id];
}
const COS_KEY = { h: 'hat', w: 'hair', o: 'outfit', f: 'float', l: 'line', p: 'pet', d: 'prop' };
function cleanCos(c) {
  const out = {};
  if (!c || typeof c !== 'object') return out;
  Object.keys(COS_KEY).forEach(k => {
    const v = typeof c[k] === 'string' ? c[k] : '';
    if (v && PF.cosOk(COS_KEY[k], v)) out[k] = v;
  });
  if (typeof c.t === 'string' && FT.FEAT[c.t]) out.t = c.t;
  return out;
}
// host: what a player may show. The Contributor title only stands once its proof is found in the author's list.
function setCos(from, c, proof) {
  const o = cleanCos(c);
  if (o.t === 'gop' && from !== ss.me.id && !O.vouched[from]) {
    delete o.t;
    vouch(from, proof);
  }
  if (JSON.stringify(S.cos[from] || {}) === JSON.stringify(o)) return false;
  S.cos[from] = o;
  return true;
}
async function vouch(from, proof) {
  const now = Date.now();
  if (typeof proof !== 'string' || !FT.HEX.test(proof) || now - (O.vouchAt[from] || 0) < 5000) return;
  O.vouchAt[from] = now;
  if (!(await giftTitleOk(proof)) || !amHost() || !S.ord.includes(from)) return;
  O.vouched[from] = 1;
  S.cos[from] = { ...(S.cos[from] || {}), t: 'gop' };
  push();
}
const validLook = l => l === '' || (window.F4TProgress && F4TProgress.valid(l) && !!F4TProgress.HATS[l]);
function addCatch(id, f, kg, j, mu = '') {
  const u = ++S.u;
  const x = mu ? { mu } : {};
  S.feed.unshift({ u, id, f, kg, j: j || '', ...x });
  S.feed = S.feed.slice(0, 5);
  if (f && kg) {
    // top 5 per map; S.rec mirrors the map the room is on
    const m = PF.mapOf(PF.BY_ID[f] || {});
    if (!S.recM) S.recM = {};
    const list = (S.recM[m] || []).concat({ u, id, f, kg, ...x });
    list.sort((a, b) => b.kg - a.kg);
    S.recM[m] = list.slice(0, 5);
    S.rec = S.recM[S.map] || [];
  }
}
function spawnEvent() {
  const now = Date.now();
  const w = PF.world(S.seed, now - O.c0, S.noel, S.map, S.tet);
  const list = PF.legends(w);
  if (!list.length) {
    O.evAt = now + 30000;
    return;
  }
  // the Christmas and Tet fish come first in their season
  const pick = list.find(f => (f.noel || f.tet) && rand() < 0.6) || list[Math.floor(rand() * list.length)];
  S.ev = { n: ++S.evn, k: pick.id, x: 0.22 + rand() * 0.56, y: 0.12 + rand() * 0.5, hk: {}, pool: pick.pool, max: pick.pool, win: '', kg: 0, gone: 0, mu: PF.rollMut(rand, pick, w) };
  O.evEnd = now + EV_LIFE;
  O.evHard = now + EV_HARD;
  push();
}
// the monster of the room's map: one shared health bar, it hits back every 9-14 s
function spawnBoss() {
  const now = Date.now();
  const f = PF.bossOf(S.map);
  if (!f) {
    O.bossAt = now + 600000;
    return;
  }
  const pool = 30 + 15 * Math.min(8, Math.max(1, S.ord.length));
  const mu = PF.rollMut(rand, f, PF.world(S.seed, now - O.c0, S.noel, S.map, S.tet));
  S.ev = { n: ++S.evn, k: f.id, mu, heal: 0, boss: 1, x: 0.5, y: 0.3, hk: {}, out: {}, pool, max: pool, win: '', kg: 0, gone: 0, sk: null };
  O.evEnd = now + BOSS_LIFE;
  O.evHard = now + BOSS_HARD;
  O.skAt = now + 10000;
  push();
}
// players still on the line (a boss keeps the damage of those who dropped off, in ev.out)
const onLine = ev => Object.keys(ev.hk).filter(id => !(ev.out && ev.out[id]));
function castSkill(ev, now) {
  const ids = onLine(ev);
  ev.sk = { n: ((ev.sk && ev.sk.n) || 0) + 1, k: PF.BY_ID[ev.k].sk, id: ids[Math.floor(rand() * ids.length)] };
  O.skAt = now + 9000 + rand() * 5000;
  push();
}
function endEvent(gone) {
  const now = Date.now();
  if (gone) S.ev.gone = 1;
  O.evClear = now + EV_SHOW;
  if (S.ev.boss) {
    O.bossAt = now + 600000 + rand() * 300000;
    O.evAt = Math.max(O.evAt, now + 60000);
  } else O.evAt = now + 90000 + rand() * 60000;
  push();
}
const MAP_GAP = 20000;
function ownerTick() {
  if (!amHost() || !ss.started) return;
  const now = Date.now();
  const noel = devNoel();
  const tet = devTet();
  if (noel !== S.noel || tet !== (S.tet || 0)) {
    S.noel = noel;
    S.tet = tet;
    O.dirty = true;
  }
  const ev = S.ev;
  // a room left on a map that is not open yet goes back to the lake
  if (!mapOk(S.map) && !(ev && !ev.win && !ev.gone)) {
    S.map = 'lake';
    S.rec = (S.recM && S.recM.lake) || [];
    O.dirty = true;
  }
  if (!ev && O.bossAt && now >= O.bossAt) spawnBoss();
  else if (!ev && O.evAt && now >= O.evAt) spawnEvent();
  else if (ev && !ev.win && !ev.gone) {
    const hooked = onLine(ev).length;
    if (ev.boss && hooked && now >= O.skAt) castSkill(ev, now);
    if (now >= O.evHard || (now >= O.evEnd && !hooked)) endEvent(true);
    else if (now >= O.evEnd && hooked) O.evEnd = now + 1500;
  } else if (ev && now >= O.evClear) {
    S.ev = null;
    push();
  }
  if (O.dirty && now - O.lastPush > 280) push();
}
function onLeave() {
  ownerSync();
  push();
}
function onOwner(from, d) {
  const ev = S.ev;
  switch (d.t) {
    case 'HELLO':
      ownerSync();
      if (!S.ord.includes(from)) S.ord.push(from);
      if (validLook(d.l)) S.look[from] = d.l;
      if (d.c) setCos(from, d.c, d.p);
      return push();
    case 'COS':
      return setCos(from, d.c, d.p) ? push() : undefined;
    case 'LOOK':
      if (!validLook(d.l) || S.look[from] === d.l) return;
      S.look[from] = d.l;
      return push();
    case 'CATCH': {
      if (!S.ord.includes(from)) return;
      if (d.j) {
        if (!['boot', 'can', 'weed', 'gift'].includes(d.j)) return;
        addCatch(from, '', 0, d.j);
        return push();
      }
      const f = PF.BY_ID[d.f];
      if (!f || f.r >= 5 || !PF.validKg(f, d.kg)) return;
      addCatch(from, f.id, d.kg, '', PF.mutOk(d.mu) ? d.mu : '');
      return push();
    }
    case 'EVH':
      if (!ev || ev.n !== d.n || ev.win || ev.gone || !S.ord.includes(from)) return;
      if (ev.hk[from] == null) ev.hk[from] = 0;
      if (ev.out) delete ev.out[from];
      return push();
    case 'EVD': {
      if (!ev || ev.n !== d.n || ev.win || ev.gone || ev.hk[from] == null || (ev.out && ev.out[from])) return;
      const dmg = Math.max(0, Math.min(EVD_MAX, Number(d.d) || 0));
      const lastD = O.evdAt[from] || 0;
      if (Date.now() - lastD < 180) return;
      O.evdAt[from] = Date.now();
      ev.hk[from] += dmg;
      ev.pool = Math.max(0, ev.pool - dmg);
      if (ev.pool <= 0) {
        // the monster belongs to whoever did the most damage and is still on the line
        const ids = onLine(ev).sort((a, b) => ev.hk[b] - ev.hk[a]);
        ev.win = ids[0];
        ev.kg = PF.rollKg(PF.BY_ID[ev.k], rand, 0.6, 0.1);
        addCatch(ev.win, ev.k, ev.kg, '', ev.mu);
        return endEvent(false);
      }
      O.dirty = true;
      return;
    }
    case 'EVX':
      if (!ev || ev.n !== d.n || ev.hk[from] == null) return;
      if (ev.win || ev.gone) return;
      if (ev.boss && ev.out) {
        if (ev.out[from]) return;
        ev.out[from] = 1;
        // every line it breaks gives the monster some of its health back
        const back = Math.min(ev.max - ev.pool, ev.max * BOSS_HEAL);
        if (back > 0) {
          ev.pool += back;
          ev.heal = (ev.heal || 0) + 1;
        }
      } else offLegend(ev, from);
      O.dirty = true;
      return;
    case 'MAP': {
      // anyone can move the room, but not while a legend is out, and not more than once every 20 s
      if (!mapOk(d.m) || d.m === S.map || !S.ord.includes(from)) return;
      if (ev && !ev.win && !ev.gone) return;
      if (Date.now() - O.mapAt < MAP_GAP) return;
      O.mapAt = Date.now();
      S.map = d.m;
      S.rec = (S.recM && S.recM[d.m]) || [];
      S.mapBy = from;
      S.ev = null;
      O.evAt = Math.max(O.evAt, Date.now() + 40000);
      return push();
    }
    case 'EVSPAWN':
      if (from !== ss.me.id || !dev) return;
      if (S.ev) S.ev = null;
      if (d.boss) O.bossAt = Date.now();
      else O.evAt = Date.now();
      return ownerTick();
    default:
  }
}

// ---------------------------------------------------------------- client: state from the host
function onClient(from, d) {
  if (d.t === 'STATE') {
    if (!d.s || typeof d.s !== 'object' || from === ss.me.id) return;
    if (from !== hostId && from !== d.s.host) return;
    const was = hostId;
    hostId = d.s.host || from;
    applyState(d.s, d.tm || {});
    if (was !== hostId && !amHost()) toOwner({ t: 'HELLO', l: PROG.look, c: MYC, ...proofOf() });
  }
}
let prev = null;
function applyState(s, tm) {
  const old = prev;
  S = s;
  S.noel = devNoel(); // a host on an older copy may still have the event on
  const now = Date.now();
  if (tm.c != null) D.c0 = now - tm.c;
  D.evEnd = tm.e ? now + tm.e : 0;
  effects(old, S);
  prev = clone(S);
  render();
}
function effects(a, b) {
  const ev = b.ev;
  const was = a && a.ev;
  if (ev && (!was || was.n !== ev.n) && !ev.win && !ev.gone) {
    if (!mini()) SFX.legend();
    flash = { t: performance.now(), col: '#ffd27a' };
  }
  if (ev && ev.win && !(was && was.n === ev.n && was.win)) onLegendWon(ev);
  if (ev && ev.sk && !ev.win && !ev.gone && !(was && was.n === ev.n && was.sk && was.sk.n === ev.sk.n)) onSkill(ev);
  if (ev && ev.boss && ev.heal && !ev.win && !ev.gone && was && was.n === ev.n && (was.heal || 0) < ev.heal) onHeal(ev);
  if (ev && ev.gone && !(was && was.n === ev.n && was.gone) && F.leg === ev.n) lose(tr('lost.dive'));
  if (!ev && F.leg && F.s === 'reel') lose(tr('lost.dive'));
  if (a && a.map && b.map !== a.map) {
    K.toast(tr('toast.map', { m: tr(`map.${b.map}`) }), 'info');
    mapOpen = false;
    if (!bookOpen) bookMap = b.map; // reading another map's page is not disturbed
    keysR.chips = '';
  }
  if (a && b.feed.length && (!a.feed.length || b.feed[0].u !== a.feed[0].u)) keysR.feed = '';
}

// ---------------------------------------------------------------- my save (this browser)
const SAVE_KEY = 'pf-save';
// personal records, kept in the save. An older save rebuilds them from the fish book.
function prFromBook(book) {
  const pr = { n: 0, coins: 0, leg: 0, top: null, val: null, maps: {} };
  for (const id in book) {
    const f = PF.BY_ID[id];
    const b = book[id];
    if (!f || !b) continue;
    pr.n += b.n || 0;
    if (f.r >= 5) pr.leg += b.n || 0;
    const m = PF.mapOf(f);
    if (!pr.top || b.b > pr.top.kg) pr.top = { f: id, kg: b.b, m };
    if (!pr.maps[m] || b.b > pr.maps[m].kg) pr.maps[m] = { f: id, kg: b.b };
    const c = PF.priceOf(f, b.b);
    if (!pr.val || c > pr.val.c) pr.val = { f: id, kg: b.b, c };
  }
  return pr;
}
const TINY = 0.1; // kg: a tiny fish
// counters for the achievements. An older save gets the least it can have caught, by weight.
function stFromBook(book) {
  const st = { kg: 0 };
  for (const id in book) {
    const f = PF.BY_ID[id];
    const b = book[id];
    if (!f || !b || !(b.b > 0)) continue;
    const n = b.n || 1;
    st.kg += b.b + (n - 1) * (b.s != null ? b.s : f.w[0]);
    if (b.b <= TINY) st.tiny = (st.tiny || 0) + n;
  }
  st.kg = Math.round(st.kg * 100) / 100;
  return st;
}
const bump = (k, n = 1) => (SAVE.st[k] = Math.round(((SAVE.st[k] || 0) + n) * 100) / 100);
// every save is sealed and written twice (guard.js): one that was edited by hand gives way to the untouched copy
const SPARE_KEY = 'pf-save2';
let savedBad = false;
let savedWas = null; // the edited copy that was not used
const SAVE = (() => {
  const base = { c: 50, rods: ['tre'], rod: 'tre', baits: {}, bait: 'giun', book: {}, gifts: {}, sets: {}, wr: {}, fought: {}, pr: { n: 0, coins: 0, leg: 0, top: null, val: null, maps: {} }, cos: { own: {} }, play: 0, fbAt: 0, fbN: 0, ft: {}, st: { kg: 0 } };
  try {
    const mark = JSON.parse(localStorage.getItem('pf-claims') || 'null');
    const pick = GD.choose(localStorage.getItem(SAVE_KEY), localStorage.getItem(SPARE_KEY), !!(mark && mark.sl), Date.now(), PF, FT);
    savedBad = pick.bad;
    savedWas = pick.was || null;
    const v = pick.v;
    if (v && typeof v === 'object') {
      const s = { ...base, ...v };
      if (!Array.isArray(s.rods) || !s.rods.includes('tre')) s.rods = ['tre'];
      if (!PF.ROD[s.rod] || !s.rods.includes(s.rod)) s.rod = 'tre';
      if (!PF.BAIT[s.bait]) s.bait = 'giun';
      if (!s.sets || typeof s.sets !== 'object') s.sets = {};
      if (!s.wr || typeof s.wr !== 'object') s.wr = {};
      if (!s.fought || typeof s.fought !== 'object') s.fought = {};
      if (!s.pr || typeof s.pr !== 'object') s.pr = prFromBook(s.book || {});
      if (!s.cos || typeof s.cos !== 'object') s.cos = { own: {} };
      if (!s.cos.own || typeof s.cos.own !== 'object') s.cos.own = {};
      if (!(s.play >= 0)) s.play = 0;
      if (!s.ft || typeof s.ft !== 'object') s.ft = {};
      if (!v.st || typeof v.st !== 'object') s.st = stFromBook(s.book || {});
      if (!(s.fbAt >= 0) || s.fbAt > s.play) s.fbAt = s.play;
      return s;
    }
  } catch (err) {
    /* storage blocked: a fresh save for this tab */
  }
  return base;
})();
function save() {
  try {
    SAVE.at = Date.now();
    const text = GD.seal(SAVE);
    localStorage.setItem(SAVE_KEY, text);
    localStorage.setItem(SPARE_KEY, text);
  } catch (err) {
    /* storage blocked */
  }
  keysR.me = '';
}
const canWear = id => !!(id === 'auth' ? SAVE.au : SAVE.ft[id]);
// what I wear, as everyone else sees it (only owned items count)
let MYC = {};
let lookTry = 0;
function refreshCos() {
  const c = {};
  Object.keys(COS_KEY).forEach(k => {
    const v = SAVE.cos[k];
    if (v && SAVE.cos.own[`${COS_KEY[k]}:${v}`] && PF.cosOk(COS_KEY[k], v)) c[k] = v;
  });
  if (SAVE.ttl && canWear(SAVE.ttl) && FT.FEAT[SAVE.ttl]) c.t = SAVE.ttl;
  MYC = c;
  lookTry = 0;
}
refreshCos();
function equip(kind, id) {
  const k = Object.keys(COS_KEY).find(x => COS_KEY[x] === kind);
  SAVE.cos[k] = SAVE.cos[k] === id ? '' : id;
  save();
  refreshCos();
  if (hostId) toOwner({ t: 'COS', c: MYC, ...proofOf() });
}
const myRod = () => PF.ROD[SAVE.rod] || PF.RODS[0];
const baitLeft = id => (id === 'giun' ? Infinity : SAVE.baits[id] || 0);
const myBait = () => (baitLeft(SAVE.bait) > 0 ? SAVE.bait : 'giun');
const bookCount = () => Object.keys(SAVE.book).filter(id => PF.BY_ID[id]).length;
function addCoins(n) {
  SAVE.c = Math.max(0, Math.round(SAVE.c + n));
  save();
  render();
  const c = $('#coins');
  c.classList.remove('bump');
  void c.offsetWidth;
  c.classList.add('bump');
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'pf-me',
  lookKey: 'pf-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { n: 0, sp: 0, q: 0, e: 0, l: 0, kg: 0 },
  badges: [
    { id: 'c1', icon: '🎣', need: ['n', 1], name: ['First catch', 'Con cá đầu tiên'], how: ['Catch a fish', 'Câu được 1 con cá'] },
    { id: 'c50', icon: '🪣', need: ['n', 50], name: ['Full bucket', 'Đầy giỏ'], how: ['Catch 50 fish', 'Câu được 50 con cá'] },
    { id: 'q1', icon: '💎', need: ['q', 1], name: ['Lucky line', 'Dây may mắn'], how: ['Catch a Rare fish', 'Câu được cá Quý'] },
    { id: 'e1', icon: '🔮', need: ['e', 1], name: ['Deep water', 'Nước sâu'], how: ['Catch an Epic fish', 'Câu được cá Sử thi'] },
    { id: 'l1', icon: '🌟', need: ['l', 1], name: ['Legend', 'Huyền thoại'], how: ['Win a legendary fish', 'Giành được 1 cá huyền thoại'] },
    { id: 's20', icon: '📖', need: ['sp', 20], name: ['Collector', 'Nhà sưu tầm'], how: ['20 species in your book', '20 loài trong sổ cá'] },
  ],
  looks: [{ id: 'santa' }, { id: 'beanie', badge: 'c1' }, { id: 'cap', badge: 'c50' }, { id: 'cowboy', badge: 'q1' }, { id: 'wizard', badge: 'e1' }, { id: 'crown', badge: 'l1' }, { id: 'top', badge: 's20' }],
  onLook: l => hostId && toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.shop = '';
    if (shopOpen) renderShop();
  },
  line: (r, l) => (r.n ? (l === 'vi' ? `${r.n} con cá · nặng nhất ${fmtKg(r.kg || 0)} kg` : `${r.n} fish · heaviest ${fmtKg(r.kg || 0)} kg`) : ''),
});
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !hostId || amHost() || Date.now() - lookSent < Math.min(60000, 2500 * 2 ** lookTry)) return;
  const lookOk = (S.look || {})[ss.me.id] === PROG.look;
  const cosOk = JSON.stringify((S.cos || {})[ss.me.id] || {}) === JSON.stringify(MYC);
  if (lookOk && cosOk) return void (lookTry = 0);
  lookTry++; // an older host drops what it does not know: ask less and less often
  lookSent = Date.now();
  if (!lookOk) toOwner({ t: 'LOOK', l: PROG.look });
  if (!cosOk) toOwner({ t: 'COS', c: MYC, ...proofOf() });
}

// ---------------------------------------------------------------- achievements that pay, titles, gifts from the author
// Claimed ids live outside the save too (pf-claims), read again right before every payout: two open tabs, or a tab
// saving over another one, can not be paid twice for the same thing.
const CLAIM_KEY = 'pf-claims';
let claimMem = { f: {}, g: {} };
function claims() {
  try {
    const v = JSON.parse(localStorage.getItem(CLAIM_KEY) || 'null');
    if (v && v.f && v.g) claimMem = v;
  } catch (err) {
    /* storage blocked: this tab's memory only */
  }
  return claimMem;
}
function claimMark(kind, id) {
  const c = claims();
  if (c[kind][id]) return false;
  c[kind][id] = 1;
  if (kind === 'g') c.at = Date.now(); // the last gift taken: the quick look-ups stop until the next feedback
  try {
    localStorage.setItem(CLAIM_KEY, JSON.stringify(c));
  } catch (err) {
    /* storage blocked */
  }
  return true;
}
// gifts taken, also kept in the sealed save: wiping pf-claims does not pay them again
const giftHad = id => !!(claims().g[id] || (SAVE.gg && SAVE.gg[id]));
let featOpen = false;
let featReady = 0; // things waiting to be claimed
let featWas = -1;
function featTick() {
  const st = FT.stats(SAVE, PF);
  const got = claims();
  FT.FEATS.forEach(f => got.f[f.id] && (SAVE.ft[f.id] = 1));
  SAVE.gg = { ...SAVE.gg, ...got.g };
  const ready = FT.FEATS.filter(f => !SAVE.ft[f.id] && FT.done(f, st));
  featReady = ready.length + giftsWaiting().length;
  if (featWas >= 0 && featReady > featWas && !mini()) {
    const f = ready[ready.length - 1];
    K.toast(f ? tr('ft.ready', { t: `${f.icon} ${nm(f.t)}` }) : tr('ft.giftReady'), 'info');
  }
  featWas = featReady;
  if (featOpen) renderFeats();
  render();
}
function claimFeat(f) {
  if (SAVE.ft[f.id] || !FT.done(f, FT.stats(SAVE, PF))) return;
  const first = claimMark('f', f.id);
  SAVE.ft[f.id] = 1;
  if (SAVE.ttl === undefined) wearTitle(f.id);
  if (first && f.coins) addCoins(f.coins);
  save();
  SFX.coin();
  if (!mini()) K.confetti(f.tier >= 4 ? 80 : 30);
  featTick();
}
// '' = none; only a claimed title can be worn
function wearTitle(id) {
  if (id && !canWear(id)) return;
  SAVE.ttl = id;
  save();
  refreshCos();
  if (hostId) toOwner({ t: 'COS', c: MYC, ...proofOf() });
  if (featOpen) renderFeats();
  render();
}
// ten quick taps on the word "Author" of the author card put the author's badge on; ten more take it off
const TAPS = { need: 10, gap: 1200, n: 0, at: 0 };
function authorTap() {
  const now = Date.now();
  TAPS.n = now - TAPS.at < TAPS.gap ? TAPS.n + 1 : 1;
  TAPS.at = now;
  if (TAPS.n < TAPS.need) return;
  TAPS.n = 0;
  const on = SAVE.ttl !== 'auth';
  if (on) SAVE.au = 1;
  wearTitle(on ? 'auth' : '');
  setHelp(false);
  if (!on) return SFX.click();
  SFX.legend();
  K.confetti(120);
}
function renderMyTitle() {
  const b = $('#me-name');
  const f = FT.FEAT[MYC.t];
  sideRow(b, f ? f.icon : '🏆', f ? nm(f.t) : tr('ft.short'), featReady ? el('span', 'cnt', featReady > 99 ? '99+' : String(featReady)) : null);
  b.className = `srow${f ? ` t${f.tier}` : ''}${featReady ? ' has' : ''}`;
  b.title = f ? `${nm(f.t)} · ${tr('ft.open')}` : tr('ft.open');
}
// one line of my card: icon, a label that may be cut short, and what sits at the right end
function sideRow(box, icon, label, end) {
  const l = el('span', 'tl');
  l.append(label);
  box.replaceChildren(el('i', 'si', icon), l);
  if (end) box.append(end);
}
$('#me-name').addEventListener('click', () => {
  SFX.click();
  setFeats(!featOpen);
});
let featTab = '';
function setFeats(on) {
  featOpen = on;
  if (on) {
    bookOpen = false;
    shopOpen = false;
    renderBook();
    renderShop();
    featTick();
  } else renderFeats();
}
function featHow(f) {
  if (f.map) return tr('fh.map', { m: tr(`map.${f.map}`) });
  return tr(`fh.${f.need[0]}`, { n: money(f.need[1]) });
}
function giftText(x) {
  const out = [];
  if (x.coins) out.push(`🪙 ${money(x.coins)}`);
  const it = x.item && FT.giftItem(x.item, PF);
  if (it) out.push(it.k === 'bait' ? `${PF.BAIT[it.id].icon} ${nm(PF.BAIT[it.id].n)} ×${it.n}` : `🎁 ${nm(PF.COS_ID[`${it.k}:${it.id}`].n)}`);
  return out.join(' + ') || (x.msg ? `💬 ${tr('gp.note')}` : `💌 ${nm(FT.FEAT.gop.t)}`);
}
function renderFeats() {
  const modal = $('#feats');
  modal.hidden = !featOpen;
  if (!featOpen) return;
  const panel = modal.querySelector('.panel');
  const old = panel.querySelector('.ftlist');
  const top = old ? old.scrollTop : 0;
  const st = FT.stats(SAVE, PF);
  const head = el('div', 'bk-h');
  const shown = FT.FEATS.filter(f => f.id !== 'gop' || SAVE.gop || SAVE.ft.gop);
  head.append(el('h2', null, `🏆 ${tr('ft.title')}`), el('span', 'cnt', `${shown.filter(f => SAVE.ft[f.id]).length}/${shown.length}`));
  const x = el('button', 'xbtn', '✕');
  x.type = 'button';
  x.onclick = () => setFeats(false);
  head.append(x);
  const tabs = el('div', 'tabs subtabs');
  ['', ...FT.GROUPS].forEach(k => {
    const all = k ? shown.filter(f => f.g === k) : shown;
    if (!all.length) return;
    const b = el('button', `tab${featTab === k ? ' on' : ''}`, tr(`fg.${k || 'all'}`));
    b.type = 'button';
    if (k && all.some(f => !SAVE.ft[f.id] && FT.done(f, st))) b.classList.add('hasft');
    b.onclick = () => {
      SFX.click();
      featTab = k;
      panel.querySelector('.ftlist').scrollTop = 0;
      renderFeats();
    };
    tabs.append(b);
  });
  const list = el('div', 'ftlist');
  giftsWaiting().forEach(gf => {
    const r = el('div', 'ft t6 ready');
    const info = el('div', 'info');
    info.append(el('b', null, tr('ft.gift')), el('small', null, giftText(gf)));
    const b = el('button', 'buy cost', tr('ft.claim'));
    b.type = 'button';
    b.onclick = giftOpen;
    r.append(el('i', 'fi', '💌'), info, b);
    list.append(r);
  });
  // ready first, then the nearest to done, the claimed ones last
  const rank = f => (SAVE.ft[f.id] ? 2 : FT.done(f, st) ? -1 : 1 - Math.min(1, (st[f.need[0]] || 0) / f.need[1]));
  shown
    .filter(f => !featTab || f.g === featTab)
    .map(f => [rank(f), f])
    .sort((a, b) => a[0] - b[0])
    .forEach(([k, f]) => {
      const own = k === 2;
      const on = own && SAVE.ttl === f.id;
      const r = el('div', `ft t${f.tier}${own ? ' own' : k < 0 ? ' ready' : ' todo'}${on ? ' on' : ''}`);
      const info = el('div', 'info');
      info.append(el('b', null, nm(f.t)), el('small', null, featHow(f)));
      if (k > 0 && !own) {
        const bar = el('i', 'fbar');
        const v = Math.min(f.need[1], Math.floor(st[f.need[0]] || 0));
        const p = el('b');
        p.style.width = `${(v / f.need[1]) * 100}%`;
        bar.append(p);
        info.append(bar);
        r.append(el('i', 'fi', f.icon), info, el('span', 'pay', `${money(v)}/${money(f.need[1])}`));
        if (f.coins) r.lastChild.append(el('em', null, `🪙 ${money(f.coins)}`));
      } else {
        const b = el('button', `buy${own ? (on ? ' using' : '') : ' cost'}`, own ? tr(on ? 'ft.off' : 'ft.wear') : f.coins ? `${tr('ft.claim')} 🪙 ${money(f.coins)}` : tr('ft.claim'));
        b.type = 'button';
        b.onclick = () => {
          if (!own) return f.id === 'gop' ? giftOpen() : claimFeat(f);
          SFX.click();
          wearTitle(on ? '' : f.id);
        };
        r.append(el('i', 'fi', f.icon), info, b);
      }
      list.append(r);
    });
  panel.replaceChildren(head, el('div', 'note', tr('ft.note')), tabs, list);
  list.scrollTop = top;
}

// Gifts from the author (rules and format: feats.js). GIFT_URL is asked as rarely as possible: only by a player who has
// sent feedback, or by a host who must check a Contributor title. Feedback from the last day may be answered any
// moment, so that browser keeps a line open (giftLine) and hears of a gift at once; without the line it looks once a
// minute while the game is on screen. Once the gift is taken, or after the day, it looks every 6 hours.
// All tabs share one cache (pf-gifts3) and one clock; after a failure the wait doubles from 1 minute up to 6 hours.
const GIFTS = {
  url: GIFT_URL,
  soon: 60e3,
  slow: 6 * 3600e3,
  calm: 10 * 60e3, // with the line open: only in case it missed something
  recent: 86400e3,
  since: Date.now(), // when this player came (back): an answer older than that says nothing about the time away
  left: Date.now(),
  tail: 0, // just answered: until then a few more words may follow
  seen: -1, // the answer this tab has already looked at
  key: 'pf-gifts3',
  busy: null,
  me: '',
  proof: '',
  mem: { at: 0, hold: 0, fails: 0, mine: [], titles: [] }, // at: last good answer; hold: nobody asks before this; titles: proven
  no: new Map(), // title hash -> when it was last refused
  asks: [], // when this host asked about titles
};
const giftId = () => {
  const m = /^id=(u-[a-z0-9]{12});/.exec((window.F4TFeedback && window.F4TFeedback.who && window.F4TFeedback.who()) || '');
  return m ? m[1] : '';
};
async function sha(text) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
}
const proofOf = () => (MYC.t === 'gop' && GIFTS.proof ? { p: GIFTS.proof } : {});
function giftCache() {
  try {
    const { v, ok } = GD.open(localStorage.getItem(GIFTS.key));
    // a list nobody sealed is asked for again, never believed
    if (v && v.at >= 0 && v.hold >= 0 && Array.isArray(v.mine) && Array.isArray(v.titles)) GIFTS.mem = ok || !(v.mine.length || v.titles.length) ? v : { at: 0, hold: 0, fails: 0, mine: [], titles: [] };
  } catch (err) {
    /* storage blocked: this tab's memory only */
  }
  // a clock that was ahead must not lock the next look for days
  if (GIFTS.mem.hold > Date.now() + 8 * 3600e3) GIFTS.mem.hold = 0;
  if (GIFTS.mem.at > Date.now()) GIFTS.mem.at = 0;
  return GIFTS.mem;
}
function giftStore(m) {
  GIFTS.mem = m;
  try {
    localStorage.setItem(GIFTS.key, GD.seal(m));
  } catch (err) {
    /* storage blocked */
  }
}
function giftsWaiting() {
  return GIFTS.mem.mine.filter(x => !giftHad(x.id) && (x.coins || x.item || x.msg || !SAVE.gop));
}
async function giftAsk(path, signal) {
  const r = await fetch(GIFTS.url + path, { credentials: 'omit', referrerPolicy: 'no-referrer', signal });
  if (!r.ok) throw new Error(`gifts ${r.status}`);
  return r.json();
}
// one request at a time; resolves when the cache is as fresh as the rules allow. gap: how old it may be
function giftFetch(gap) {
  if (GIFTS.busy) return GIFTS.busy;
  const c = giftCache();
  const now = Date.now();
  if (!GIFTS.url || now < c.hold || now < c.at + gap) return Promise.resolve();
  giftStore({ ...c, hold: now + 120000 }); // other tabs hold back while this one asks
  GIFTS.busy = (async () => {
    const stop = new AbortController();
    const late = setTimeout(() => stop.abort(), 15000);
    try {
      const mine = FT.readGifts(await giftAsk(`/g?p=${GIFTS.me}`, stop.signal), PF);
      if (!mine) throw new Error('not a gift list');
      const known = new Set([...giftCache().mine.map(x => x.id), ...Object.keys(claims().g), ...Object.keys(SAVE.gg || {})]);
      const news = mine.filter(x => !known.has(x.id));
      // words alone right after a gift belong to that gift, they answer nothing else
      openAsks(0, news.filter(x => x.coins || x.item || x.title || GIFTS.tail < Date.now()).length);
      if (news.length) GIFTS.tail = Date.now() + 600e3;
      giftStore({ at: Date.now(), hold: Date.now() + GIFTS.soon * (0.9 + rand() * 0.2), fails: 0, mine, titles: giftCache().titles });
    } catch (err) {
      const fails = Math.min(8, (c.fails || 0) + 1);
      giftStore({ ...c, fails, hold: Date.now() + Math.min(GIFTS.slow, GIFTS.soon * 2 ** (fails - 1)) * (0.9 + rand() * 0.2) });
    } finally {
      clearTimeout(late);
      GIFTS.busy = null;
    }
  })();
  return GIFTS.busy;
}
// how often this browser may look: 0 = never sent feedback, so never
function giftGap() {
  let last = 0;
  try {
    last = Number(localStorage.getItem('f4t-feedback-last')) || 0;
  } catch (err) {
    /* storage blocked */
  }
  if (!last && !(SAVE.fbN > 0)) return 0;
  return openAsks(last).length || GIFTS.tail > Date.now() ? GIFTS.soon : GIFTS.slow;
}
// when each feedback still without an answer was sent, this last day only. One answer closes one (the oldest)
function openAsks(last, answers = 0) {
  let v = null;
  try {
    v = JSON.parse(localStorage.getItem('pf-asks') || 'null');
  } catch (err) {
    /* storage blocked */
  }
  if (!v || !Array.isArray(v.t)) v = { last: 0, t: [], first: true };
  const was = JSON.stringify(v);
  if (last > v.last) {
    if (!v.first || last > (claims().at || 0)) v.t.push(last);
    v.last = last;
  }
  delete v.first;
  v.t = v.t.filter(t => Date.now() - t < GIFTS.recent).slice(answers).slice(-20);
  if (JSON.stringify(v) !== was) {
    try {
      localStorage.setItem('pf-asks', JSON.stringify(v));
    } catch (err) {
      /* storage blocked */
    }
  }
  return v.t;
}
// the open line to the worker: it only ever says "g" (something for you), the gift itself still comes from giftFetch
const LINE = { ws: null, open: false, since: 0, heard: 0, pinged: 0, fails: 0, next: 0 };
function lineOff() {
  const ws = LINE.ws;
  LINE.ws = null; // not waiting for the other side to agree
  LINE.open = false;
  if (ws) ws.close();
}
function giftLine(want) {
  const now = Date.now();
  if (LINE.ws) {
    if (!want || now - LINE.heard > 150e3) lineOff();
    else if (LINE.open && now - LINE.pinged > 50e3) {
      LINE.pinged = now;
      LINE.ws.send('p');
    }
    return;
  }
  if (!want || document.hidden || now < LINE.next || !GIFTS.url || !window.WebSocket) return;
  let ws;
  const gone = e => {
    if (LINE.ws !== ws) return;
    LINE.ws = null;
    LINE.open = false;
    LINE.fails = Math.min(6, LINE.fails + 1);
    LINE.next = Date.now() + 5000 * 2 ** LINE.fails * (0.7 + rand() * 0.6); // 10 s .. 5 min
    if (e && e.code === 4008) LINE.next = Date.now() + 600e3; // too many tabs: do not fight them for the place, look once a minute instead
  };
  try {
    ws = new WebSocket(`${GIFTS.url.replace(/^http/, 'ws')}/ws?p=${GIFTS.me}`);
  } catch (err) {
    LINE.next = now + 300e3;
    return;
  }
  LINE.ws = ws;
  LINE.heard = LINE.pinged = now;
  ws.onopen = () => {
    if (LINE.ws !== ws) return;
    LINE.open = true;
    LINE.heard = LINE.since = Date.now();
  };
  ws.onmessage = async e => {
    if (LINE.ws !== ws) return;
    LINE.heard = Date.now();
    LINE.fails = 0;
    if (e.data !== 'g') return;
    await GIFTS.busy; // an answer already on its way may be from before this gift
    giftStore({ ...giftCache(), at: 0, hold: 0 });
    giftSync();
  };
  ws.onclose = gone;
  ws.onerror = () => ws.close();
}
// a hidden game shows no card anyway: no line for it, a new one when it is back on screen
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    if (GIFTS.me && Date.now() - GIFTS.left > 60e3) {
      GIFTS.since = Date.now();
      setTimeout(giftSync, 1000 + rand() * 4000);
    }
    return;
  }
  GIFTS.left = Date.now();
  if (!LINE.ws) return;
  lineOff();
  LINE.fails = 0;
});
async function giftSync() {
  let gap = giftGap();
  if (!GIFTS.me) return;
  giftLine(gap === GIFTS.soon);
  if (!gap) return;
  if (giftCache().at < GIFTS.since) gap = GIFTS.soon; // whatever was sent while they were away
  // one more look after the line opened covers what came just before it; from then on the line tells
  if (gap === GIFTS.soon && LINE.open && giftCache().at > LINE.since) gap = GIFTS.calm;
  await giftFetch(gap);
  if (giftCache().at === GIFTS.seen) return;
  GIFTS.seen = GIFTS.mem.at;
  const mine = GIFTS.mem.mine;
  if (!SAVE.gop && mine.some(x => x.title && x.title === GIFTS.titleHash)) {
    SAVE.gop = 1;
    save();
  }
  featTick();
}
// host: is this proof real? A yes is remembered; a no is asked again after a minute; never more than 10 questions a minute
async function giftTitleOk(proof) {
  try {
    const h = await sha(proof);
    const now = Date.now();
    if (giftCache().titles.includes(h)) return true;
    GIFTS.asks = GIFTS.asks.filter(t => now - t < 60e3);
    if (!GIFTS.url || now - (GIFTS.no.get(h) || 0) < 60e3 || GIFTS.asks.length >= 10) return false;
    GIFTS.asks.push(now);
    if (GIFTS.no.size > 200) GIFTS.no.clear();
    GIFTS.no.set(h, now);
    if ((await giftAsk(`/t?h=${h}`, AbortSignal.timeout(15000))).ok !== true) return false;
    const c = giftCache();
    giftStore({ ...c, titles: [h, ...c.titles.filter(x => x !== h)].slice(0, 200) });
    return true;
  } catch (err) {
    return false;
  }
}
// ---- the thank-you card: opens by itself as soon as there is something from the author, and one button takes it all
let giftLater = false; // closed without claiming: not again until the game is reopened (🏆 still has it)
const giftDue = () => giftsWaiting().length > 0 || (!!SAVE.gop && !SAVE.ft.gop);
// never in the middle of a fish, over another window, or minimized
const giftCan = () => ss.started && !mini() && !['aim', 'fly', 'wait', 'bite', 'reel'].includes(F.s) && !F.leg && $('#card').hidden && !document.querySelector('.modal:not([hidden]), .fb-back');
// asked: opened by hand from 🏆, so it may cover whatever is going on. Returns whether the card opened.
function giftPop(asked) {
  if (!$('#gift').hidden || !giftDue() || (!asked && (giftLater || !giftCan()))) return false;
  const list = giftsWaiting();
  const panel = $('#gift .panel');
  const c = el('canvas');
  c.width = 440;
  c.height = 232;
  cardFish(c, PF.BY_ID.mochi);
  const got = el('div', 'gl');
  const notes = list.filter(x => x.msg);
  const bare = !list.some(x => x.coins || x.item) && !(SAVE.gop && !SAVE.ft.gop); // the author only wrote back
  list.filter(x => x.coins || x.item).forEach(x => got.append(el('span', null, giftText(x))));
  if (SAVE.gop && !SAVE.ft.gop) got.append(el('span', 'ttl t6', `${FT.FEAT.gop.icon} ${nm(FT.FEAT.gop.t)}`));
  const ok = el('button', 'buy cost', tr(bare ? 'gp.ok' : 'gp.take'));
  ok.type = 'button';
  ok.onclick = giftTake;
  const no = el('button', 'later', tr('gp.later'));
  no.type = 'button';
  no.onclick = giftClose;
  const said = notes.map(x => {
    const q = el('blockquote', null, x.msg);
    q.prepend(el('small', null, tr('gp.note')));
    return q;
  });
  panel.replaceChildren(c, el('h2', null, tr('gp.title')), el('p', null, tr(bare ? 'gp.reply' : 'gp.body')), ...said, got, ok, no);
  $('#gift').hidden = false;
  SFX.legend();
  K.confetti(120);
  return true;
}
// a quiet word with somebody whose coins or things can not come from fishing (guard.js odd). Nothing is taken here.
function sadPop() {
  if (!sadDue || !giftCan()) return;
  sadDue = false;
  SAVE.sad = 1;
  save();
  const c = el('canvas');
  c.width = 440;
  c.height = 232;
  sadFish(c);
  const ok = el('button', 'buy cost', tr('sad.ok'));
  ok.type = 'button';
  ok.onclick = sadClose;
  const no = el('button', 'later', tr('sad.no'));
  no.type = 'button';
  no.onclick = () => {
    sadClose();
    // filed apart from ordinary feedback, with the numbers that raised the card
    if (window.F4TFeedback) window.F4TFeedback.open({ game: GAME_NAME, lang: I.lang, tag: { type: 'Cheat detector reply', note: oddNote() } });
  };
  $('#sad .panel').replaceChildren(c, el('h2', null, tr('sad.title')), el('p', null, tr('sad.a')), el('p', null, tr('sad.b')), el('p', null, tr(oddBack ? 'sad.back' : 'sad.keep')), ok, no);
  $('#sad').hidden = false;
}
function sadClose() {
  $('#sad').hidden = true;
}
function sadFish(c) {
  const x = c.getContext('2d');
  x.scale(2, 2);
  x.strokeStyle = 'rgba(150,190,235,.4)';
  x.lineWidth = 1.5;
  x.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const a = (i * 47) % 216;
    const b = (i * 31) % 104;
    x.beginPath();
    x.moveTo(a + 3, b);
    x.lineTo(a, b + 9);
    x.stroke();
  }
  x.save();
  x.translate(110, 62);
  x.rotate(0.14); // the head hangs a little
  A.fish(x, { top: '#4f6f9c', body: '#7f9fc8', belly: '#cfdff0', fin: '#6686b4' }, 0, 0, 120);
  // two tears
  x.fillStyle = '#d9f1ff';
  [[-42, 5, 4], [-46, 21, 3]].forEach(([a, b, s]) => {
    x.beginPath();
    x.moveTo(a, b - s * 2);
    x.quadraticCurveTo(a + s * 1.5, b + s, a, b + s);
    x.quadraticCurveTo(a - s * 1.5, b + s, a, b - s * 2);
    x.fill();
  });
  x.restore();
}
// every way to a gift goes through the card, so nobody gets one without the thank-you
function giftOpen() {
  setFeats(false);
  giftPop(true);
}
function giftClose() {
  giftLater = true;
  $('#gift').hidden = true;
}
function giftTake() {
  if ($('#gift').hidden) return;
  $('#gift').hidden = true;
  const had = giftsWaiting().some(x => x.coins || x.item) || (SAVE.gop && !SAVE.ft.gop);
  giftsWaiting().forEach(x => claimGift(x));
  if (SAVE.gop && !SAVE.ft.gop) {
    claimMark('f', 'gop');
    SAVE.ft.gop = 1;
    wearTitle('gop');
  }
  save();
  SFX.coin();
  K.confetti(120);
  if (had) K.toast(tr('gp.done'), 'info');
  featTick();
}
function claimGift(x) {
  const it = x.item ? FT.giftItem(x.item, PF) : null;
  if (giftHad(x.id) || !claimMark('g', x.id)) return;
  SAVE.gg = { ...SAVE.gg, [x.id]: 1 };
  if (it && it.k === 'bait') SAVE.baits[it.id] = (SAVE.baits[it.id] || 0) + it.n;
  else if (it) SAVE.cos.own[`${it.k}:${it.id}`] = 1;
  if (x.coins) addCoins(x.coins);
}
giftCache(); // before the first giftPop, or the card would show the title without the coins
(async () => {
  const id = giftId();
  if (!id || !window.crypto || !crypto.subtle) return;
  try {
    GIFTS.proof = await sha(`pf-title|${id}`);
    GIFTS.titleHash = await sha(GIFTS.proof);
    GIFTS.me = await sha(`pf-gift|${id}`);
  } catch (err) {
    return;
  }
  // spread out: a room that opens the game together does not ask together
  setTimeout(giftSync, dev ? 1500 : 2000 + rand() * 8000);
})();

// ---------------------------------------------------------------- the world right now
let devSky = null; // localhost only: { wx, phase, moon } forced by the test hook
function world() {
  const w = PF.world(S.seed || 1, D.c0 ? Date.now() - D.c0 : 0, S.noel || 0, S.map, S.tet || 0);
  return devSky ? Object.assign(w, devSky) : w;
}

// ---------------------------------------------------------------- sound
const SFX = {
  cast: () => sound.tone([520, 380, 260], 0.05, 'sine', 0.035),
  plop: () => sound.tone([320, 170], 0.07, 'sine', 0.06),
  nibble: () => sound.tone([700], 0.03, 'sine', 0.03),
  bite: () => sound.tone([880, 1320, 880], 0.06, 'square', 0.035),
  reel: () => sound.tone([1500], 0.012, 'square', 0.008),
  snap: () => sound.tone([300, 120], 0.14, 'sawtooth', 0.04),
  catch: () => sound.tone([660, 880, 1320], 0.07, 'triangle', 0.05),
  coin: () => sound.tone([1318, 1760], 0.05, 'triangle', 0.035),
  rare: () => sound.win(),
  legend: () => sound.tone([523, 659, 784, 1046, 784, 1046], 0.11, 'triangle', 0.05),
  lost: () => sound.bad(),
  click: () => sound.click(),
};
const music = window.F4TAudio
  ? window.F4TAudio.player({ levels: { theme: 0.12, day: 0.12, night: 0.14, rain: 0.13, 'boss-ice': 0.1, 'boss-kraken': 0.09, 'boss-dragon': 0.1, 'boss-serpent': 0.11, 'boss-shark': 0.09, 'boss-cu': 0.11 } })
  : null;
// each monster has its own battle track; otherwise the music follows the weather and the hour
const BOSS_TRACK = { thuyquai: 'boss-ice', kraken: 'boss-kraken', giaolong: 'boss-dragon', thuongluong: 'boss-serpent', megalodon: 'boss-shark', cu: 'boss-cu', sucuri: 'boss-serpent', namazu: 'boss-dragon', nienthu: 'boss-kraken', sobek: 'boss-cu', nessie: 'boss-serpent', hoden: 'boss-ice' };
PFWorlds.ids.forEach(m => PF.bossOf(m) && (BOSS_TRACK[PF.bossOf(m).id] = PFWorlds.maps[m].track));
function trackNow() {
  const ev = S.ev;
  if (ev && ev.boss && !ev.win && !ev.gone && BOSS_TRACK[ev.k]) return BOSS_TRACK[ev.k];
  const w = world();
  if ((w.map || 'lake') === 'lake' && (w.noel || w.wx === 'snow')) return 'theme';
  if (w.wx === 'rain' || w.wx === 'storm' || w.wx === 'fog') return 'rain';
  return w.phase === 'night' ? 'night' : 'day';
}
let trackOn = '';
function syncMusic() {
  if (!music) return;
  const t = Studio.quiet() ? '' : trackNow(); // YouTube is on and the player chose silence for the game music
  if (t === trackOn) return;
  trackOn = t;
  music.play(t);
}

// ---------------------------------------------------------------- other players' lines (peer to peer)
// FS { s, x, y, rd, f, kg, lg }: i idle, z asleep, a aiming, w waiting, b bite, r reeling, g got a fish, x lost
const peers = {};
let fsSent = '';
let fsAt = 0;
// Away from the screen (no touch, no key, no line in the water): the longer, the deeper the sleep. FS z = the stage,
// 1 nodding off on their feet, 2 mat, 3 quilt, 4 dream, 5 company, 6 tent, 7 overgrown, 8 a fish borrows the rod.
// From 2 on FS s is 'z' (a client that does not know 'z' draws them idle). Any input wakes them.
const NAP_AT = [30e3, 60e3, 3 * 60e3, 6 * 60e3, 10 * 60e3, 20 * 60e3, 40 * 60e3, 60 * 60e3];
const NAP = { at: performance.now(), on: 0, st: 0, mx: -1, my: -1, z: 0, seen: 0 }; // z: asleep since, for the achievement
function wake() {
  const now = performance.now();
  const { at, st } = NAP;
  NAP.at = now;
  if (!st) return;
  NAP.on = NAP.st = NAP.z = 0;
  sendFS();
  if (st >= 8) featTick(); // an achievement slept into is announced now, when somebody is there to read it
  if (st >= 3) K.toast(tr(st >= 8 ? 'nap.fish' : 'nap.woke', { m: Math.floor((now - at) / 60e3) }), 'info');
}
// the longest sleep in whole hours (SAVE.st.nap). A hidden tab still steps about once a minute; a longer gap means the
// computer itself was off, not somebody asleep in the room, so the count starts again.
function napHours(now) {
  if (!NAP.z || now - NAP.seen > 5 * 60e3) NAP.z = now;
  NAP.seen = now;
  const hr = Math.floor((now - NAP.z) / 3600e3);
  if (!SAVE.st) SAVE.st = {};
  if (hr <= (SAVE.st.nap || 0)) return;
  SAVE.st.nap = hr;
  save();
}
function napStep(now) {
  if (F.s !== 'idle') return wake();
  if (NAP.on) napHours(now);
  let st = 0;
  while (st < NAP_AT.length && now - NAP.at > NAP_AT[st]) st++;
  if (st <= NAP.st) return;
  NAP.st = st;
  if (st >= 2 && !NAP.on) NAP.on = now;
  sendFS();
}
['pointerdown', 'keydown', 'wheel'].forEach(ev => window.addEventListener(ev, wake, { capture: true, passive: true }));
// browsers also send a move when the page shifts under a resting mouse: only a real one counts
window.addEventListener('pointermove', e => {
  if (e.clientX === NAP.mx && e.clientY === NAP.my) return;
  NAP.mx = e.clientX;
  NAP.my = e.clientY;
  wake();
}, { capture: true, passive: true });
const CODE = { idle: 'i', aim: 'a', fly: 'f', wait: 'w', bite: 'b', reel: 'r', got: 'g', lost: 'i' };
function sendFS(force) {
  if (!ss.started) return;
  const fish = F.s === 'reel' ? F.fish : null;
  const d = { t: 'FS', s: NAP.on ? 'z' : CODE[F.s], x: +(F.nx || 0).toFixed(3), y: +(F.ny || 0).toFixed(3), rd: SAVE.rod, f: F.got ? F.got.f || F.got.j || '' : '', kg: F.got ? F.got.kg || 0 : 0, lg: F.leg ? 1 : 0, mu: fish ? fish.mu || '' : (F.got && F.got.mu) || '', p: fish ? Math.round(Math.max(0, fish.P) * 10) / 10 : 0, n: fish && fish.inside ? 1 : 0, tn: fish ? Math.round(Math.min(1.05, fish.T || 0) * 20) / 20 : 0, h: F.hold ? 1 : 0, k: fish ? fish.kn || 0 : 0, fi: fish && fish.id ? fish.id : '', z: NAP.st, v: VER };
  const key = JSON.stringify(d);
  if (!force && key === fsSent) return;
  fsSent = key;
  fsAt = Date.now();
  ss.broadcast(d);
}
function onPeer(from, d) {
  if (from === ss.me.id || typeof d.s !== 'string') return;
  if (typeof d.v === 'string' && /^\d+(\.\d+)*$/.test(d.v) && verGt(d.v, VER)) showUpdate(d.v);
  const p = peers[from] || (peers[from] = { s: 'i', since: 0 });
  const x = Math.max(0, Math.min(1, Number(d.x) || 0));
  const y = Math.max(0, Math.min(1, Number(d.y) || 0));
  if (d.s !== p.s || x !== p.x || y !== p.y) p.since = performance.now();
  if (d.s === 'g' && p.s !== 'g') popFor(from, d.f, d.kg);
  // a new surge number means their fish just leapt
  const k = Number(d.k) || 0;
  if (d.s === 'r' && k && k !== p.k) p.kick = performance.now();
  Object.assign(p, { s: d.s, x, y, rd: PF.ROD[d.rd] ? d.rd : 'tre', f: String(d.f || ''), kg: Number(d.kg) || 0, mu: PF.mutOk(d.mu) ? d.mu : '', lg: !!d.lg, p: Math.max(0, Math.min(1, Number(d.p) || 0)), n: !!d.n, tn: Math.max(0, Math.min(1.05, Number(d.tn) || 0)), h: !!d.h, k, fi: PF.BY_ID[d.fi] ? d.fi : '', z: Math.max(0, Math.min(NAP_AT.length, Math.floor(Number(d.z)) || 0)) });
}

// ---------------------------------------------------------------- showing off: a fish, or how many you have caught
// SHOW goes straight to everyone; each screen checks it and plays one at a time (#brag, top left of the lake).
const BRAG_GAP = 10000; // between two of mine
const BRAG_MS = 6000; // on screen
const BRAG = { sent: 0, q: [], on: false, last: {} };
// fish caught per rarity, from the book
const rarCount = () => {
  const q = [0, 0, 0, 0, 0, 0];
  Object.keys(SAVE.book).forEach(id => PF.BY_ID[id] && (q[PF.BY_ID[id].r - 1] += SAVE.book[id].n || 0));
  return q;
};
const bragCount = () => ({ t: 'SHOW', k: 'n', n: SAVE.pr.n, sp: bookCount(), q: rarCount() });
const bragFish = (f, kg, x = '', mu = '') => ({ t: 'SHOW', k: 'f', f, kg, x, mu });
function cleanBrag(d) {
  if (d.k === 'f') {
    const f = PF.BY_ID[d.f];
    return f && PF.validKg(f, d.kg) ? { k: 'f', f: f.id, kg: d.kg, x: ['new', 'best', 'rec'].includes(d.x) ? d.x : '', mu: PF.mutOk(d.mu) ? d.mu : '' } : null;
  }
  const int = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  if (d.k !== 'n' || !int(d.n, 1e6) || !d.n || !int(d.sp, PF.FISH.length)) return null;
  if (!Array.isArray(d.q) || d.q.length !== 6 || !d.q.every(v => int(v, 1e6))) return null;
  return { k: 'n', n: d.n, sp: d.sp, q: d.q.slice() };
}
function brag(d) {
  if (!ss.started) return;
  const left = Math.ceil((BRAG.sent + BRAG_GAP - Date.now()) / 1000);
  if (left > 0) return K.toast(tr('brag.wait', { s: left }), 'info');
  const o = cleanBrag(d);
  if (!o) return K.toast(tr('brag.none'), 'info');
  BRAG.sent = Date.now();
  bump('show');
  featTick();
  SFX.click();
  ss.broadcast(d);
  // the book covers the lake: say it went out
  if (bookOpen) K.toast(tr('brag.sent'), 'info');
  queueBrag(ss.me.id, o);
}
function onShow(from, d) {
  if (from === ss.me.id || !ss.allIds().includes(from)) return;
  if (Date.now() - (BRAG.last[from] || 0) < BRAG_GAP / 2) return;
  const o = cleanBrag(d);
  if (!o) return;
  BRAG.last[from] = Date.now();
  queueBrag(from, o);
}
function queueBrag(id, o) {
  if (mini() || BRAG.q.length >= 4) return;
  BRAG.q.push({ id, o });
  if (!BRAG.on) nextBrag();
}
function nextBrag() {
  const box = $('#brag');
  const it = BRAG.q.shift();
  BRAG.on = !!it;
  box.hidden = !it;
  box.replaceChildren();
  if (!it) return;
  const { id, o } = it;
  const head = el('div', 'bh');
  const name = el('span', 'bn');
  name.append(nameNode(id, 13, '#ffd27a'));
  head.append(el('span', null, '📣'), name);
  box.append(head);
  if (o.k === 'f') {
    const f = PF.BY_ID[o.f];
    box.style.setProperty('--rc', PF.RARITY[f.r].col);
    const c = el('canvas');
    c.width = 440;
    c.height = 232;
    cardFish(c, f, o.mu);
    const row = el('div', 'bf');
    row.append(el('b', null, nm(PF.mutName(f, o.mu))), el('b', 'kg', `${fmtKg(o.kg)} kg`));
    box.append(c, row, el('div', 'bs', `${'★'.repeat(f.r)} ${nm(PF.R_NAME[f.r])}${o.x ? ` · ${tr(`brag.${o.x}`)}` : ''}`));
  } else {
    box.style.setProperty('--rc', '#ffd27a');
    const big = el('div', 'bnum');
    big.append(el('b', 'num', money(o.n)), el('span', null, tr('brag.fish')));
    const bar = el('div', 'bbar');
    const key = el('div', 'bkey');
    o.q.forEach((n, i) => {
      if (!n) return;
      const col = PF.RARITY[i + 1].col;
      const seg = el('i');
      seg.style.flexGrow = n;
      seg.style.background = col;
      bar.append(seg);
      const k = el('span', 'num', money(n));
      const dot = el('i', 'dot');
      dot.style.background = dot.style.color = col;
      k.prepend(dot);
      key.append(k);
    });
    box.append(big, bar, key, el('div', 'bs', `📖 ${tr('book.count', { n: o.sp, m: Math.max(o.sp, inBook().length) })}`));
  }
  // restart the slide-in for the next one in line
  box.style.animation = 'none';
  void box.offsetWidth;
  box.style.animation = '';
  if (id !== ss.me.id) SFX.catch();
  setTimeout(nextBrag, BRAG_MS);
}
function bragBtn(cls, label, make) {
  const b = el('button', cls, label);
  b.type = 'button';
  b.title = tr('brag.tip');
  b.setAttribute('aria-label', tr('brag.tip'));
  b.addEventListener('pointerdown', e => e.stopPropagation()); // the catch card closes on pointerdown
  b.addEventListener('click', e => {
    e.stopPropagation();
    brag(make());
  });
  return b;
}

// ---------------------------------------------------------------- my line: the fishing state machine
// s: idle | aim | fly | wait | bite | reel | got | lost
const F = { s: 'idle', t0: 0, tx: 0, ty: 0, nx: 0.5, ny: 0.5, aimAt: 0, flyAt: 0, biteAt: 0, nib: [], hold: false, fish: null, leg: 0, got: null, msg: '', boost: 0 };
let hot = []; // red-nose spots (normalized), each { x, y, until }
function clampTarget(x, y) {
  return [Math.max(20, Math.min(G.W - 20, x)), Math.max(G.castTop, Math.min(G.castBot, y))];
}
const toN = (x, y) => [x / G.W, (y - G.castTop) / (G.castBot - G.castTop)];
const fromN = (nx, ny) => [nx * G.W, G.castTop + ny * (G.castBot - G.castTop)];
function setState(s) {
  F.s = s;
  F.t0 = performance.now();
  sendFS();
  keysR.hint = '';
}
function aimMeter(now) {
  // a power needle sweeping 0..1..0; the middle third is a perfect cast
  const t = ((now - F.aimAt) / 1100) % 2;
  return t < 1 ? t : 2 - t;
}
function startAim(x, y) {
  if (F.s !== 'idle' || mySlot() < 0) return;
  [F.tx, F.ty] = clampTarget(x, y);
  F.aimAt = performance.now();
  setState('aim');
}
function cast() {
  if (F.s !== 'aim') return;
  const m = aimMeter(performance.now());
  const acc = Math.max(0, 1 - Math.max(0, Math.abs(m - 0.5) - 0.12) * 2.6);
  F.acc = acc;
  const miss = (1 - acc) * 0.16;
  let [nx, ny] = toN(F.tx, F.ty);
  nx = Math.max(0.02, Math.min(0.98, nx + (rand() * 2 - 1) * miss));
  ny = Math.max(0, Math.min(1, ny + (rand() * 2 - 1) * miss));
  F.nx = nx;
  F.ny = ny;
  // bait is used up by the cast
  const b = myBait();
  if (b !== 'giun') {
    SAVE.baits[b] = Math.max(0, (SAVE.baits[b] || 0) - 1);
    if (!SAVE.baits[b] && SAVE.bait === b) SAVE.bait = 'giun';
    save();
  }
  F.castBait = b;
  F.castOn = PF.baitActive(PF.BAIT[b] || PF.BAITS[0], world());
  F.leg = 0;
  F.flyAt = performance.now();
  SFX.cast();
  if (acc > 0.92) floatText(tr('cast.perfect'), '#9ff0b9');
  setState('fly');
}
function landed() {
  SFX.plop();
  ripples.push({ x: F.nx, y: F.ny, t: performance.now() });
  const [lx, ly] = fromN(F.nx, F.ny);
  drops(lx, ly, PERF.lite ? 5 : 10, '#e6f4ff');
  const bait = PF.BAIT[F.castBait] || PF.BAITS[0];
  const wait = (2600 + rand() * 6000) * bait.wait * (1.1 - 0.25 * (F.acc || 0));
  const now = performance.now();
  F.biteAt = now + wait;
  F.nib = [];
  const n = Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) F.nib.push(now + rand() * wait * 0.85);
  F.nib.sort((a, b) => a - b);
  F.boost = hot.some(h => h.until > Date.now() && Math.hypot(h.x - F.nx, (h.y - F.ny) * 0.8) < 0.09) ? 1 : 0;
  setState('wait');
}
function inLegendZone() {
  const ev = S.ev;
  if (!ev || ev.win || ev.gone) return false;
  const f = PF.BY_ID[ev.k];
  if (f.c && f.c.bait && F.castBait !== f.c.bait) return false;
  const z = 0.6 + 0.4 * szOf(f);
  const dx = (F.nx - ev.x) / (0.11 * z);
  const dy = (F.ny - ev.y) / (0.14 * z);
  return dx * dx + dy * dy <= 1;
}
function strike() {
  if (F.s === 'wait') {
    // pulled in too early: nothing on the hook
    floatText(tr('wait.early'), '#a9b8d6');
    return setState('idle');
  }
  if (F.s !== 'bite') return;
  const rod = myRod();
  const w = world();
  let fish;
  if (F.leg) {
    const f = PF.BY_ID[S.ev ? S.ev.k : ''];
    if (!f || !S.ev || S.ev.n !== F.leg) return lose(tr('lost.dive'));
    fish = { id: f.id, leg: true, boss: !!S.ev.boss, str: S.ev.boss ? 2.2 : 2.1, kg: 0, mu: S.ev.mu || '' };
    toOwner({ t: 'EVH', n: F.leg });
    F.dmgOut = 0;
    F.dmgAt = performance.now();
  } else {
    const far = Math.max(0, 1 - F.ny);
    const r = PF.rollBite(rand, { w, rod: rod.id, bait: F.castBait, far, boost: F.boost });
    if (r.kind === 'fish') {
      const f = PF.BY_ID[r.id];
      fish = { id: r.id, kg: r.kg, str: PF.strength(f, r.kg), mu: PF.rollMut(rand, f, w) };
    } else fish = { junk: r.kind === 'junk' ? r.id : 'gift', coins: r.coins || 0, str: 0.4, kg: 0 };
  }
  // tension reel: hold to pull, let go to give line; keep the marker in the green
  const zone = Math.max(0.2, Math.min(0.6, 0.5 - 0.1 * fish.str + rod.zone));
  const mid = 0.46;
  // a bait like the golden one tires the fish sooner
  const tire = fish.leg ? 1 : (PF.BAIT[F.castBait] || PF.BAITS[0]).tire || 1;
  Object.assign(fish, { z0: mid - zone / 2, z1: mid + zone / 2, T: 0.28, stam: (1.6 + 2.4 * fish.str) * tire, max: (1.6 + 2.4 * fish.str) * tire, slack: 0, red: 0, surgeAt: performance.now() + 600, P: 0, inside: false });
  F.fish = fish;
  F.frozen = 0;
  F.inkUntil = 0;
  F.whirlUntil = 0;
  F.biteAt = 0;
  F.quakeUntil = 0;
  F.coilUntil = 0;
  F.revUntil = 0;
  F.rollUntil = 0;
  F.roarAt = null;
  F.diveUntil = 0;
  F.holeUntil = 0;
  F.hold = true;
  SFX.catch();
  setState('reel');
}
function reelStep(dt, now) {
  const fish = F.fish;
  const rod = myRod();
  if (fish.boss) {
    // frozen line: nothing moves and nothing hurts the monster until the ice breaks
    if (F.frozen > 0) {
      if (now < F.frozenUntil) {
        fish.inside = false;
        return;
      }
      F.frozen = 0;
    }
    if (fish.oz && now >= (F.whirlUntil || 0)) {
      fish.z0 = fish.oz[0];
      fish.z1 = fish.oz[1];
      fish.oz = null;
    }
    // the crocodile's death roll: the green zone swings up and down
    if (fish.oz && now < (F.rollUntil || 0)) {
      const [a, b] = fish.oz;
      const d = Math.sin((now - F.rollAt) / 480) * Math.min(0.13, a - 0.04, 0.94 - b);
      fish.z0 = a + d;
      fish.z1 = b + d;
    }
    // the Nian roars three times: each roar jerks the line, never enough to snap it alone
    if (F.roarAt && F.roarAt.length && now >= F.roarAt[0]) {
      F.roarAt.shift();
      fish.T = Math.max(fish.T, Math.min(0.97, fish.T + 0.15));
      fish.kick = now;
      fish.kn = (fish.kn || 0) + 1;
      shake();
    }
    // Nessie dives and drags the marker down: hold on. The black hole drags it up: let go.
    if (now < (F.diveUntil || 0)) fish.T -= 0.32 * dt;
    if (now < (F.holeUntil || 0)) fish.T += 0.34 * dt;
    if (F.biteAt && now >= F.biteAt) {
      F.biteAt = 0;
      if (F.hold) fish.T += 0.55;
      shake();
    }
    // the river bed shakes: the marker is thrown about for a few seconds
    if (now < (F.quakeUntil || 0)) fish.T += (Math.sin(now / 140) * 1.1 + (Math.random() - 0.5) * 1.4) * dt;
    // the anaconda coils: holding pulls the line much tighter
    if (F.hold && now < (F.coilUntil || 0)) fish.T += 0.5 * dt;
  }
  // the catfish god turns the water around: holding slackens, letting go tightens
  const rev = !!fish.boss && now < (F.revUntil || 0);
  if (!!F.hold !== rev) {
    fish.T += (0.5 + 0.06 * rod.pow) * dt;
    if (now - (F.tickAt || 0) > 90) {
      F.tickAt = now;
      if (!mini()) SFX.reel();
    }
  } else fish.T -= 0.5 * dt;
  fish.T += 0.04 * fish.str * dt;
  if (now >= fish.surgeAt) {
    fish.T += (0.05 + 0.07 * fish.str) * (0.5 + rand());
    fish.surgeAt = now + (800 + rand() * 1300) / Math.sqrt(Math.max(0.5, fish.str));
    fish.kick = now;
    fish.kn = (fish.kn || 0) + 1;
    sendFS();
  }
  fish.T = Math.max(0, Math.min(1.05, fish.T));
  const inZone = fish.T >= fish.z0 && fish.T <= fish.z1;
  fish.inside = inZone;
  if (fish.T >= 1) return snap();
  if (fish.T > fish.z1) {
    fish.red += dt;
    if (fish.red > rod.tol) return snap();
  } else fish.red = Math.max(0, fish.red - dt * 2);
  if (fish.T < fish.z0) {
    fish.slack += dt;
    if (fish.slack > 1.7) return lose(tr('lost.slack'));
  } else fish.slack = 0;
  if (inZone) {
    const dmg = rod.pow * dt;
    if (fish.leg) F.dmgOut += dmg;
    else fish.stam -= dmg;
  } else if (!fish.leg) fish.stam = Math.min(fish.max, fish.stam + 0.12 * dt);
  fish.P = fish.leg ? 0.5 : 1 - Math.max(0, fish.stam) / fish.max;
  if (fish.leg && now - F.dmgAt > 300) {
    if (F.dmgOut > 0) toOwner({ t: 'EVD', n: F.leg, d: +F.dmgOut.toFixed(3) });
    F.dmgOut = 0;
    F.dmgAt = now;
  }
  if (now - (F.fsAt || 0) > 250) {
    F.fsAt = now;
    sendFS();
  }
  if (!fish.leg && fish.stam <= 0) land();
}
function snap() {
  SFX.snap();
  lose(tr('lost.snap'));
}
function lose(msg) {
  if (F.leg && S.ev && S.ev.n === F.leg && !S.ev.win) toOwner({ t: 'EVX', n: F.leg });
  if (F.s !== 'reel' && F.s !== 'bite' && F.s !== 'wait') return;
  SFX.lost();
  bump('lost');
  F.msg = msg;
  F.fish = null;
  F.leg = 0;
  F.hold = false;
  floatText(msg, '#ff8d9c');
  setState('lost');
}
// a normal fish (or junk, or a gift) is landed
function land() {
  const fish = F.fish;
  F.fish = null;
  F.hold = false;
  if (fish.junk) {
    if (fish.junk === 'gift') {
      addCoins(fish.coins);
      SFX.coin();
    }
    F.got = { j: fish.junk, coins: fish.coins };
    if (fish.junk !== 'gift') bump('junk');
    save();
    featTick();
    toOwner({ t: 'CATCH', j: fish.junk });
    showCard({ j: fish.junk, coins: fish.coins });
  } else award(fish.id, fish.kg, false, fish.mu);
  setState('got');
}
function award(id, kg, leg, mu = '') {
  if (!PF.mutOk(mu)) mu = '';
  const f = PF.BY_ID[id];
  const old = SAVE.book[id];
  const isNew = !old;
  const best = !old || kg > old.b;
  // per species: count, heaviest (b) and its date (bd), lightest (s), first catch date (d)
  const today = new Date().toISOString().slice(0, 10);
  SAVE.book[id] = {
    n: (old ? old.n : 0) + 1,
    b: Math.max(old ? old.b : 0, kg),
    bd: !old || kg > old.b ? today : old.bd || '',
    s: old ? Math.min(old.s != null ? old.s : old.b, kg) : kg,
    d: old ? old.d || '' : today,
    ...(old && old.mu ? { mu: old.mu } : {}),
  };
  if (mu) {
    // mutants of this species: which kinds, how many
    const m0 = SAVE.book[id].mu || {};
    SAVE.book[id].mu = { ...m0, [mu]: (m0[mu] || 0) + 1 };
    bump('mut');
  }
  noteSpRec(id, ss.me.id, kg);
  const coins = PF.payOf(f, kg, mu, SAVE.rod) * (isNew ? 2 : 1);
  addCoins(coins);
  F.got = { f: id, kg, mu };
  if (!leg) toOwner({ t: 'CATCH', f: id, kg, mu });
  PROG.add({ n: 1, q: f.r >= 3 ? 1 : 0, e: f.r === 4 ? 1 : 0, l: f.r >= 5 ? 1 : 0 });
  PROG.max({ sp: bookCount(), kg });
  if (f.r >= 4) {
    SFX.rare();
    K.confetti(f.r === 6 ? 160 : f.r === 5 ? 90 : 40);
  } else SFX.coin();
  // personal records: only beating an earlier one counts
  const pr = SAVE.pr;
  const m = PF.mapOf(f);
  pr.n++;
  pr.coins += coins;
  if (leg) pr.leg++;
  const w = world();
  bump('kg', kg);
  if (kg <= TINY) bump('tiny');
  if (w.phase === 'night') bump('night');
  if (w.wx === 'rain' || w.wx === 'storm') bump('wet');
  let rec = '';
  if (!pr.val || coins > pr.val.c) {
    if (pr.val) rec = 'val';
    pr.val = { f: id, kg, c: coins };
  }
  if (!pr.maps[m] || kg > pr.maps[m].kg) {
    if (pr.maps[m]) rec = 'map';
    pr.maps[m] = { f: id, kg };
  }
  if (!pr.top || kg > pr.top.kg) {
    if (pr.top) rec = 'all';
    pr.top = { f: id, kg, m };
  }
  save();
  const helped = !leg && F.castOn && f.r >= 2 && F.castBait !== 'giun' ? F.castBait : '';
  if (mu) K.confetti(60);
  showCard({ f: id, kg, mu, sell: (myRod().sell || 0) * 100, coins, isNew, best: best && !isNew, rec, m, bait: helped });
  checkSet(PF.mapOf(f));
  featTick();
  if (id === 'tloc') {
    hot = [0, 1, 2].map(() => ({ x: 0.15 + rand() * 0.7, y: 0.08 + rand() * 0.6, until: Date.now() + 10000 }));
    K.toast(tr('perk.nose'), 'info');
  }
}
// a map's collection: every fish there except the legends. Completing it pays once.
const setOf = m => PF.FISH.filter(f => PF.mapOf(f) === m && f.r < 5 && !PF.gone(f));
const SET_BONUS = 1000;
function checkSet(m) {
  if (SAVE.sets[m]) return;
  const all = setOf(m);
  if (!all.length || all.some(f => !SAVE.book[f.id])) return;
  SAVE.sets[m] = 1;
  addCoins(SET_BONUS);
  setTimeout(() => {
    K.toast(tr('set.done', { m: tr(`map.${m}`), n: SET_BONUS }), 'info');
    if (!mini()) K.confetti(70);
  }, 1400);
}
// a monster's move: the lake shakes for everyone, the players on its line feel it
function shake() {
  if (mini() || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
  const c = $('#lake');
  c.classList.remove('shake');
  void c.offsetWidth;
  c.classList.add('shake');
}
function onSkill(ev) {
  const sk = ev.sk;
  shake();
  const fish = F.leg === ev.n && F.s === 'reel' ? F.fish : null;
  if (!fish) return;
  const now = performance.now();
  if (sk.k === 'freeze') {
    if (sk.id !== ss.me.id) return;
    F.frozen = 8;
    F.frozenUntil = now + 6000;
    F.hold = false;
  } else if (sk.k === 'ink') F.inkUntil = now + 3500;
  else if (sk.k === 'wave') {
    fish.T = Math.min(1.02, fish.T + 0.3);
    fish.kick = now;
    fish.kn = (fish.kn || 0) + 1;
  } else if (sk.k === 'whirl') {
    if (!fish.oz) fish.oz = [fish.z0, fish.z1];
    const mid = (fish.oz[0] + fish.oz[1]) / 2;
    const half = (fish.oz[1] - fish.oz[0]) * 0.3;
    fish.z0 = mid - half;
    fish.z1 = mid + half;
    F.whirlUntil = now + 4500;
  } else if (sk.k === 'bite') F.biteAt = now + 1600;
  else if (sk.k === 'quake') F.quakeUntil = now + 4000;
  else if (sk.k === 'coil') F.coilUntil = now + 4000;
  else if (sk.k === 'reverse') F.revUntil = now + 3500;
  else if (sk.k === 'roll') {
    if (!fish.oz) fish.oz = [fish.z0, fish.z1];
    F.rollAt = now;
    F.rollUntil = F.whirlUntil = now + 4500;
  } else if (sk.k === 'roar') F.roarAt = [now, now + 800, now + 1600];
  else if (sk.k === 'dive') F.diveUntil = now + 4000;
  else if (sk.k === 'hole') F.holeUntil = now + 4000;
  K.toast(tr(`sk.${sk.k}`), 'bad');
}
// someone lost their line: the monster catches its breath, and everybody sees why the bar went up
function onHeal(ev) {
  if (mini()) return;
  K.toast(tr('boss.heal', { f: nm(PF.mutName(PF.BY_ID[ev.k], ev.mu)), n: Math.round(BOSS_HEAL * 100) }), 'bad');
  const hp = $('#ban-hp');
  if (!hp || (calm && calm.matches)) return;
  hp.classList.remove('heal');
  void hp.offsetWidth;
  hp.classList.add('heal');
}
// helping take a monster down: coins by your share of the damage, the book notes the fight
function bossAssist(ev, hooked) {
  const hk = ev.hk || {};
  const tot = Object.values(hk).reduce((a, b) => a + b, 0);
  const share = tot ? (hk[ss.me.id] || 0) / tot : 0;
  if (share < 0.1) return false;
  const coins = Math.round(300 + PF.R_PRICE[6] * 0.6 * share);
  addCoins(coins);
  SAVE.fought[ev.k] = (SAVE.fought[ev.k] || 0) + 1;
  SAVE.pr.coins += coins;
  save();
  featTick();
  if (hooked) {
    F.fish = null;
    F.hold = false;
    setState('idle');
  }
  showCard({ f: ev.k, kg: ev.kg, mu: ev.mu, coins, assist: true });
  return true;
}
function onLegendWon(ev) {
  const f = PF.BY_ID[ev.k];
  if (ev.win === ss.me.id && F.leg === ev.n) {
    F.leg = 0;
    F.fish = null;
    F.hold = false;
    award(ev.k, ev.kg, true, ev.mu);
    setState('got');
  } else if (F.leg === ev.n) {
    F.leg = 0;
    if (!(ev.boss && bossAssist(ev, true))) lose(tr('lost.taken'));
  } else if (ev.boss && ev.win !== ss.me.id && ev.hk && ev.hk[ss.me.id]) bossAssist(ev, false);
  if ((ev.k === 'santa' || ev.k === 'thantai') && !SAVE.gifts[ev.n] && S.ord.includes(ss.me.id)) {
    SAVE.gifts[ev.n] = 1;
    addCoins(150);
    setTimeout(() => K.toast(tr(`perk.${ev.k}`, { n: 150 }), 'info'), 1800);
  }
  if (ev.win !== ss.me.id && !mini()) SFX.catch();
  keysR.banner = '';
  if (f) flash = { t: performance.now(), col: '#ffd27a' };
}
function step(dt, now) {
  if (F.s === 'fly' && now - F.flyAt >= 550) landed();
  else if (F.s === 'wait') {
    if (F.nib.length && now >= F.nib[0]) {
      F.nib.shift();
      F.nibAt = now;
      if (!mini()) SFX.nibble();
    }
    if (!F.leg && inLegendZone()) {
      F.leg = S.ev.n;
      F.biteAt = Math.min(F.biteAt, now + 700 + rand() * 900);
      F.nib = [];
    }
    if (now >= F.biteAt) {
      if (!mini()) SFX.bite();
      ripples.push({ x: F.nx, y: F.ny, t: now, big: 1 });
      setState('bite');
    }
  } else if (F.s === 'bite' && now - F.t0 > BITE_MS + myRod().bite * 1000 + (F.leg ? 250 : 0)) {
    if (F.leg) F.leg = 0;
    lose(tr('lost.bait'));
  } else if (F.s === 'reel' && F.fish) reelStep(dt, now);
  else if (F.s === 'got' && now - F.t0 > 2600) {
    F.got = null;
    setState('idle');
  } else if (F.s === 'lost' && now - F.t0 > 1300) setState('idle');
  napStep(now);
  if (Date.now() - fsAt > 6000) sendFS(true);
}

// ---------------------------------------------------------------- layout
// the design sizes are minimums: the stage grows to the frame's own shape, so no side is left empty. Places on the water
// travel as 0..1 of the lake (toN / fromN), so a wide lake, a narrow one and an older version all agree on odds and reach
const MAX_LAKE = 2000;
function layout(w, h) {
  if (mini()) return { m: 'mini', W: 720, H: 660, LW: 720, LH: 608 };
  const r = w / h;
  if (r < 0.95) {
    const W = Math.max(480, Math.ceil(860 * r));
    const H = Math.max(860, Math.min(1120, Math.ceil(480 / r)));
    return { m: 'port', W, H, LW: W, LH: 560 + Math.round((H - 860) * 0.65) };
  }
  const W = Math.min(MAX_LAKE + 280, Math.max(1000, Math.ceil(660 * r)));
  const H = Math.max(660, Math.ceil(1000 / r));
  return { m: 'land', W, H, LW: W - 280, LH: H - 52 };
}
let mode = 'land';
let G = A.geo(720, 608);
let SG = G; // the size the painted scene and the wide sprites were last made for; G runs ahead of it while a window is dragged
let dens = 1; // how much more water than the 720 lake: snow, waves and lanterns keep their density
let stageScale = 1;
let settleT = 0;
let sceneMs = 0; // how long the last painting of the scene took
function fit(live) {
  const w = window.innerWidth || 1000;
  const h = window.innerHeight || 660;
  const L = layout(w, h);
  stageScale = Math.min(w / L.W, h / L.H);
  const st = $('#stage');
  st.style.setProperty('--w', `${L.W}px`);
  st.style.setProperty('--h', `${L.H}px`);
  st.style.setProperty('--lw', `${L.LW}px`);
  st.style.setProperty('--lh', `${L.LH}px`);
  st.style.transform = `translate(-50%, -50%) scale(${stageScale})`;
  // upright, the reactions button sits in the lake's corner, not on the boxes under it
  document.body.style.setProperty('--rx', `${Math.round((h - L.H * stageScale) / 2 + (L.H - 52 - L.LH) * stageScale + 8)}px`);
  const turned = L.m !== mode;
  if (turned) {
    mode = L.m;
    document.body.classList.toggle('port', mode === 'port');
    Object.keys(keysR).forEach(k => (keysR[k] = ''));
  }
  if (L.LW !== G.W || L.LH !== G.H) {
    // what is kept in lake pixels moves with the lake
    const old = G;
    const aim = F.tx ? toN(F.tx, F.ty) : null;
    G = A.geo(L.LW, L.LH);
    if (aim) [F.tx, F.ty] = fromN(...aim);
    const sx = G.W / old.W;
    const dy = G.DY - old.DY;
    Object.values(lastHook).forEach(p => {
      p[0] *= sx;
      p[1] += dy;
    });
    parts.forEach(p => {
      p.x *= sx;
      p.y += dy;
    });
  }
  // while the window is being dragged the old scene is shown at the new size; it is painted again once the size rests
  clearTimeout(settleT);
  if (live !== true || turned) return settle();
  // a slow machine waits longer, or painting in the middle of the drag would hold up the drag itself
  const rest = () => ((window.innerWidth || 1000) === w && (window.innerHeight || 660) === h ? settle() : (settleT = setTimeout(rest, 160)));
  settleT = setTimeout(rest, Math.min(800, Math.max(160, sceneMs * 3)));
}
function settle() {
  resize();
  render();
}
// canvas resolution: design size x k, k capped by a pixel budget (lite mode lowers it)
const PERF = { k: 1, lite: false, ema: 16, dms: 2, slowFor: 0, t0: performance.now() };
function resize() {
  const k0 = PERF.k;
  const want = Math.min(2, (window.devicePixelRatio || 1) * stageScale);
  const budget = PERF.lite ? 0.45e6 : 1.3e6;
  const k = Math.max(0.6, Math.min(want, Math.sqrt(budget / (G.W * G.H))));
  PERF.k = Math.round(k * 20) / 20;
  if (SG.W !== G.W || SG.H !== G.H || k0 !== PERF.k) A.dropWide();
  SG = G;
  dens = Math.max(1, (G.W * G.H) / (720 * 608));
  waveList = A.waves(G, Math.round((PERF.lite ? 34 : 64) * dens));
  flakes = [];
}

// ---------------------------------------------------------------- drawing
let bg = null;
let bgKey = '';
let waveList = [];
let flakes = [];
let ripples = [];
let flash = null;
let lastW = null;
let lastDraw = 0;
const HAIR = ['#2b2238', '#c76a3a', '#5b2d5e', '#1d2238', '#ffdf8a', '#7a4a3a', '#3a2418', '#e9c27a'];
// the short cut of somebody who chose no hairdo: from the id, so everybody sees the same one
const CUTS = ['neat', 'messy', 'curly'];
// colour, or colour|kind (see maneOf in art.js)
function hairOf(h, cs, look) {
  const it = cs.w && PF.COS_ID[`hair:${cs.w}`];
  const col = (it && it.col) || HAIR[h % HAIR.length];
  const kind = it ? it.kind : A.MANE[look] ? '' : CUTS[(h >>> 7) % CUTS.length];
  return kind ? `${col}|${kind}` : col;
}
const HOOD = ['#4a9bff', '#7be08f', '#ffcf5a', '#7ee8ff', '#c47cff', '#ff8a5a', '#ff6b9a', '#9ff07a', '#f4f7ff', '#5aaeff'];
const idHash = id => {
  let h = 7;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0;
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0;
  return (h ^ (h >>> 15)) >>> 0;
};
const mySlot = () => (ss.me.id ? S.ord.indexOf(ss.me.id) : -1);
function slotX(i) {
  const n = Math.max(1, S.ord.length);
  return (G.W * (i + 0.5)) / n;
}
// more than nine on a dock too short for them: everyone is drawn a little smaller
const crowded = () => S.ord.length > 9 && G.W / S.ord.length < 80;
const lerp = (a, b, t) => a + (b - a) * t;
// the rod tip [x, y, bend]: drawn back while aiming (further as the power builds), whipped forward on the cast
const aimAt = ms => {
  const p = (ms / 1100) % 2;
  return p < 1 ? p : 2 - p;
};
const WHIP_MS = 170;
function tipOf(cx, s, since, now) {
  const F0 = G.FEET;
  const ms = now - since;
  if (s === 'a') {
    const m = aimAt(ms);
    return [cx - 10 - 24 * m, F0 - 126 + 12 * m, -6 - 10 * m];
  }
  if (s === 'g') return [cx + 58, F0 - 150, 0];
  if (s === 'r') return [cx + 48, F0 - 96, 0];
  if (s === 'f') {
    if (ms < WHIP_MS) {
      // snap forward, overshooting past the rest point
      const e = ms / WHIP_MS;
      const o = 1 + 2.7 * Math.pow(e - 1, 3) + 1.7 * Math.pow(e - 1, 2);
      return [lerp(cx - 22, cx + 58, o), lerp(F0 - 120, F0 - 104, o), -16 * (1 - e)];
    }
    // then the tip shivers and settles
    const tt = (ms - WHIP_MS) / 1000;
    const wob = Math.exp(-5.5 * tt) * Math.sin(tt * 30) * 9;
    return [cx + 58 + wob * 0.35, F0 - 104 + wob, wob * 1.1];
  }
  if (s === 'w' || s === 'b') return [cx + 58, F0 - 104 + Math.sin(now / 800 + cx) * 1.2, 0];
  return [cx + 30, F0 - 120, 0];
}
// how each rod looks: a tapered blank, its grip, guides or bamboo nodes, a reel, a coloured tip
const ROD_ART = {
  tre: { body: '#d9b46a', dark: '#8a5a2a', hi: '#f6e2a8', grip: '#6b3f24', nodes: 1, tip: '#8a5a2a' },
  soi: { body: '#2fb8c8', dark: '#1a6a78', hi: '#c8fbff', grip: '#22262e', guides: 1, reel: '#c9d6ea', tip: '#ff5a6e' },
  keo: { body: '#f7f7f7', dark: '#b13e53', hi: '#ffffff', grip: '#b13e53', stripe: '#d9384f', guides: 1, reel: '#f4f4f4', tip: '#5fd38a' },
  carbon: { body: '#2e3440', dark: '#12161e', hi: '#a8c0d4', grip: '#12161e', guides: 1, reel: '#94b0c2', ring: '#c9d6ea', tip: '#ffd27a' },
  vang: { body: '#ffcd75', dark: '#c8743a', hi: '#fff6d8', grip: '#7a2a1a', guides: 1, reel: '#ffd27a', ring: '#ffffff', tip: '#ef7d57', shine: 1 },
  ngoc: { body: '#5fd38a', dark: '#1f6a4a', hi: '#d8ffe8', grip: '#3a2a1a', guides: 1, reel: '#ffd27a', ring: '#ffd27a', tip: '#ffd27a', shine: '#d8ffe8' },
  kimcuong: { body: '#e8f4ff', dark: '#7aa8d8', hi: '#ffffff', grip: '#1d2238', guides: 1, reel: '#e8f4ff', ring: '#9ae8ff', tip: '#9ae8ff', shine: '#ffffff', sparkle: 1 },
  longvuong: { body: '#e0402a', dark: '#8a1a1a', hi: '#ffd23a', grip: '#3a1a10', stripe: '#ffd23a', guides: 1, reel: '#ffd23a', ring: '#ffd23a', tip: '#ffd23a', shine: '#ffe08a', fire: 1 },
};
const RODPTS = new Float32Array(2 * 13);
// one edge of the tapered blank (side 1 or -1), 4.6 px wide at the butt down to 1.3 at the tip
function rodEdge(g, N, side, first) {
  for (let n = 0; n <= N; n++) {
    const i = side > 0 ? n : N - n;
    const j = Math.min(N - 1, i);
    const nx = -(RODPTS[j * 2 + 3] - RODPTS[j * 2 + 1]);
    const ny = RODPTS[j * 2 + 2] - RODPTS[j * 2];
    const l = Math.hypot(nx, ny) || 1;
    const w = ((4.6 - 3.3 * (i / N)) / 2) * side;
    const x = RODPTS[i * 2] + (nx / l) * w;
    const y = RODPTS[i * 2 + 1] + (ny / l) * w;
    if (first && !n) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
}
// draw a rod from the hand (hx, hy) to its tip (tx, ty), bowed by `bend`
function rodLine(g, hx, hy, tx, ty, rd, bend, t = performance.now()) {
  const ra = ROD_ART[rd] || ROD_ART.tre;
  const mx = (hx + tx) / 2 + bend;
  const my = (hy + ty) / 2 - bend * 0.4;
  const N = 12;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const v = 1 - u;
    RODPTS[i * 2] = v * v * hx + 2 * v * u * mx + u * u * tx;
    RODPTS[i * 2 + 1] = v * v * hy + 2 * v * u * my + u * u * ty;
  }
  // the butt and grip reach back past the hand
  const dx0 = RODPTS[2] - hx;
  const dy0 = RODPTS[3] - hy;
  const l0 = Math.hypot(dx0, dy0) || 1;
  const ux = dx0 / l0;
  const uy = dy0 / l0;
  g.lineCap = 'round';
  g.strokeStyle = ra.grip;
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(hx - ux * 13, hy - uy * 13);
  g.lineTo(hx + ux * 4, hy + uy * 4);
  g.stroke();
  if (ra.ring) {
    g.strokeStyle = ra.ring;
    g.lineWidth = 6.4;
    g.lineCap = 'butt';
    g.beginPath();
    g.moveTo(hx + ux * 4, hy + uy * 4);
    g.lineTo(hx + ux * 5.6, hy + uy * 5.6);
    g.stroke();
    g.lineCap = 'round';
  }
  g.fillStyle = ra.dark;
  g.beginPath();
  rodEdge(g, N, 1, true);
  rodEdge(g, N, -1, false);
  g.closePath();
  g.fill();
  // the colour and a light stripe along the top
  g.strokeStyle = ra.body;
  g.lineWidth = 2.2;
  g.beginPath();
  g.moveTo(hx, hy);
  g.quadraticCurveTo(mx, my, tx, ty);
  g.stroke();
  if (ra.stripe) {
    g.setLineDash([5, 5]);
    g.strokeStyle = ra.stripe;
    g.stroke();
    g.setLineDash(NODASH);
  }
  g.strokeStyle = ra.hi;
  g.globalAlpha = 0.7;
  g.lineWidth = 0.8;
  g.stroke();
  g.globalAlpha = 1;
  if (ra.shine) {
    // a glint that runs up the golden rod
    const k = ((t / 1400) % 1.6) * N;
    if (k < N - 1) {
      const i = Math.floor(k);
      g.globalAlpha = 0.9;
      g.drawImage(A.glow(ra.shine === 1 ? '#fff6d8' : ra.shine, 32), RODPTS[i * 2] - 6, RODPTS[i * 2 + 1] - 6, 12, 12);
      g.globalAlpha = 1;
    }
  }
  if (ra.sparkle && !PERF.lite) {
    // diamonds twinkle along the blank
    for (let n = 0; n < 3; n++) {
      const tw = Math.sin(t / 260 + n * 2.1);
      if (tw <= 0) continue;
      const i = 3 + n * 3;
      A.star4(g, RODPTS[i * 2], RODPTS[i * 2 + 1], 1 + tw * 3, '#ffffff');
    }
  }
  if (ra.fire && !PERF.lite) {
    // embers stream off the dragon rod's tip
    for (let n = 0; n < 4; n++) {
      const k = (t / 900 + n / 4) % 1;
      g.fillStyle = `rgba(255,${Math.round(220 - k * 140)},60,${1 - k})`;
      g.fillRect(tx + Math.sin(t / 200 + n * 1.7) * 4 - 1.2, ty - k * 18 - 1.2, 2.4, 2.4);
    }
  }
  if (ra.nodes) {
    // bamboo nodes
    g.strokeStyle = ra.dark;
    g.lineWidth = 3.6;
    g.lineCap = 'butt';
    g.beginPath();
    for (let i = 2; i < N; i += 3) {
      const ax = RODPTS[i * 2];
      const ay = RODPTS[i * 2 + 1];
      const dx = RODPTS[i * 2 + 2] - ax;
      const dy = RODPTS[i * 2 + 3] - ay;
      const l = Math.hypot(dx, dy) || 1;
      g.moveTo(ax - (dx / l) * 0.7, ay - (dy / l) * 0.7);
      g.lineTo(ax + (dx / l) * 0.7, ay + (dy / l) * 0.7);
    }
    g.stroke();
    g.lineCap = 'round';
  }
  if (ra.guides) {
    // line guides: small rings hanging under the blank
    for (let n = 0; n < 4; n++) {
      const i = n === 0 ? 4 : n === 1 ? 7 : n === 2 ? 9 : 11;
      const r = 2.2 - i * 0.1;
      A.ell(g, RODPTS[i * 2], RODPTS[i * 2 + 1] + r + 1, r, r, null, '#d8e0ea', 0.9);
    }
  }
  A.ell(g, tx, ty, 1.8, 1.8, ra.tip);
  if (ra.reel) {
    // a spinning reel under the rod, just ahead of the hand
    const rx = hx + ux * 9 - uy * 5;
    const ry = hy + uy * 9 + ux * 5;
    g.strokeStyle = ra.reel;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(hx + ux * 9, hy + uy * 9);
    g.lineTo(rx, ry);
    g.stroke();
    A.ell(g, rx, ry, 4, 4, '#2a2f4a', ra.reel, 1.4);
    A.ell(g, rx, ry, 1.4, 1.4, ra.reel);
  }
}
// a small picture of a rod for the shop
const rodPics = {};
function rodPic(rd) {
  if (rodPics[rd]) return rodPics[rd];
  const k = 2;
  const c = A.mkCanvas(64 * k, 30 * k);
  const x = c.getContext('2d');
  x.scale(k, k);
  rodLine(x, 16, 24, 60, 5, rd, 4, 300);
  return (rodPics[rd] = c);
}
const DASH = [4, 4];
const NODASH = [];
const GLINT = [3, 22];
const LN_HALO = { glow: '126,232,255', gold: '255,200,90', sakura: '255,170,205', jade: '95,211,138', dusk: '138,124,255', fire: '255,122,61', ocean: '60,170,255', ice: '170,225,255', zap: '120,200,255', galaxyl: '150,90,230', platinum: '215,225,245', diamondl: '190,240,255', inkl: '122,106,216', maihoa: '255,200,60', ribbonl: '255,150,215' };
const LN_COL = { glow: '225,250,255', gold: '255,214,122', sakura: '255,190,215', jade: '120,230,160', dusk: '170,150,255', fire: '255,214,120', ocean: '120,210,255', ice: '230,248,255', zap: '235,250,255', galaxyl: '205,160,255', platinum: '240,246,255', diamondl: '255,255,255', inkl: '170,158,255', maihoa: '255,226,110', ribbonl: '255,196,232' };
// a point on the line's curve: writes into QP so the frame loop makes no garbage
const QP = [0, 0];
function qpt(ax, ay, cx, cy, bx, by, u) {
  const v = 1 - u;
  QP[0] = v * v * ax + 2 * u * v * cx + u * u * bx;
  QP[1] = v * v * ay + 2 * u * v * cy + u * u * by;
  return QP;
}
// every style line has its own colour and a small moving effect along it
function fishLine(g, ax, ay, bx, by, sag, a, ln, t) {
  const cx = (ax + bx) / 2;
  const cy = (ay + by) / 2 + sag;
  const path = () => {
    g.beginPath();
    g.moveTo(ax, ay);
    g.quadraticCurveTo(cx, cy, bx, by);
  };
  path();
  if (!ln) {
    g.strokeStyle = `rgba(235,245,255,${a})`;
    g.lineWidth = 1;
    g.stroke();
    return;
  }
  if (ln === 'candyl') {
    g.strokeStyle = `rgba(255,255,255,${a})`;
    g.lineWidth = 1.6;
    g.stroke();
    g.setLineDash(DASH);
    g.lineDashOffset = -t / 60;
    g.strokeStyle = `rgba(224,71,95,${a})`;
    g.stroke();
    g.setLineDash(NODASH);
    g.lineDashOffset = 0;
    return;
  }
  const lite = PERF.lite || mini();
  // soft halo under the line
  const halo = LN_HALO[ln];
  const col = ln === 'rainbow' ? `hsla(${Math.floor(t / 8) % 360},90%,72%,${a})` : `rgba(${LN_COL[ln] || '235,245,255'},${a})`;
  if (halo && !lite) {
    g.strokeStyle = `rgba(${halo},${a * (ln === 'fire' ? 0.45 + 0.2 * Math.sin(t / 90) : 0.4)})`;
    g.lineWidth = ln === 'fire' ? 7 : 6;
    g.stroke();
  }
  g.strokeStyle = col;
  g.lineWidth = ln === 'glow' ? 1.8 : 2.2;
  g.stroke();
  if (ln === 'gold' || ln === 'rainbow' || ln === 'platinum' || ln === 'diamondl') {
    // a glint running down the line
    g.setLineDash(GLINT);
    g.lineDashOffset = -t / 25;
    g.strokeStyle = `rgba(255,255,255,${a * 0.9})`;
    g.lineWidth = 1.8;
    g.stroke();
    g.setLineDash(NODASH);
    g.lineDashOffset = 0;
  }
  if (lite) return;
  if (ln === 'sakura') {
    // petals drift down the line and flutter off it
    g.fillStyle = `rgba(255,182,210,${a})`;
    for (let i = 0; i < 6; i++) {
      const u = (t / 2600 + i / 6) % 1;
      const p = qpt(ax, ay, cx, cy, bx, by, u);
      const r = t / 300 + i * 1.7;
      g.beginPath();
      g.ellipse(p[0] + Math.sin(r) * 5, p[1] + 3 + Math.cos(r) * 3, 3.6, 2, r, 0, 6.28);
      g.fill();
    }
  } else if (ln === 'maihoa') {
    // apricot blossoms opening along the line, turning slowly
    for (let i = 1; i < 6; i++) {
      const p = qpt(ax, ay, cx, cy, bx, by, i / 6);
      const r = 2.1 + Math.sin(t / 420 + i * 1.6) * 0.5;
      g.fillStyle = `rgba(255,205,50,${a})`;
      g.beginPath();
      for (let k = 0; k < 5; k++) {
        const an = t / 1500 + i + k * 1.2566;
        const px = p[0] + Math.cos(an) * r;
        const py = p[1] + Math.sin(an) * r;
        g.moveTo(px + r * 0.75, py);
        g.arc(px, py, r * 0.75, 0, 6.28);
      }
      g.fill();
      A.ell(g, p[0], p[1], 1.1, 1.1, `rgba(230,90,40,${a})`);
    }
  } else if (ln === 'ribbonl') {
    // a satin ribbon winding round the line, small bows on it and fairy dust falling
    g.strokeStyle = `rgba(255,120,190,${a})`;
    g.lineWidth = 1.8;
    g.beginPath();
    for (let i = 0; i <= 24; i++) {
      const p = qpt(ax, ay, cx, cy, bx, by, i / 24);
      const w = Math.sin(i * 1.05 - t / 420) * 3.6;
      if (i) g.lineTo(p[0] + w, p[1] + w * 0.6);
      else g.moveTo(p[0], p[1]);
    }
    g.stroke();
    for (let i = 1; i < 4; i++) {
      const p = qpt(ax, ay, cx, cy, bx, by, i / 4);
      const w = 4 + Math.sin(t / 300 + i * 2) * 0.7;
      g.fillStyle = `rgba(255,106,178,${a})`;
      g.beginPath();
      g.moveTo(p[0], p[1]);
      g.lineTo(p[0] - w, p[1] - 2.8);
      g.lineTo(p[0] - w, p[1] + 2.8);
      g.lineTo(p[0] + w, p[1] - 2.8);
      g.lineTo(p[0] + w, p[1] + 2.8);
      g.fill();
      A.ell(g, p[0], p[1], 1.3, 1.3, `rgba(255,240,250,${a})`);
      const k = (t / 1500 + i / 3) % 1;
      A.star4(g, p[0] + Math.sin(t / 300 + i) * 5, p[1] + 4 + k * 16, 2.6 * (1 - k), i % 2 ? '#fff6c8' : '#ffffff');
    }
  } else if (ln === 'jade') {
    // jade beads threaded on the line
    for (let i = 1; i < 5; i++) {
      const p = qpt(ax, ay, cx, cy, bx, by, i / 5);
      A.ell(g, p[0], p[1], 3, 3, `rgba(70,190,120,${a})`);
      A.ell(g, p[0] - 0.9, p[1] - 0.9, 1.1, 1.1, `rgba(230,255,240,${a})`);
    }
  } else if (ln === 'dusk' || ln === 'glow') {
    // little stars twinkling along it
    g.fillStyle = ln === 'dusk' ? `rgba(255,236,170,${a})` : `rgba(240,252,255,${a})`;
    for (let i = 0; i < 6; i++) {
      const tw = Math.sin(t / 240 + i * 2.1);
      if (tw < 0.1) continue;
      const p = qpt(ax, ay, cx, cy, bx, by, (i + 0.5) / 6);
      const r = 1.6 + tw * 3;
      g.fillRect(p[0] - r, p[1] - 0.7, r * 2, 1.4);
      g.fillRect(p[0] - 0.7, p[1] - r, 1.4, r * 2);
    }
  } else if (ln === 'fire') {
    // embers rise off the line
    for (let i = 0; i < 10; i++) {
      const k = (t / 900 + i / 10) % 1;
      const p = qpt(ax, ay, cx, cy, bx, by, (i * 0.37 + 0.05) % 1);
      const r = 3.4 * (1 - k * 0.6);
      g.fillStyle = `rgba(255,${Math.round(210 - k * 130)},60,${a * (1 - k)})`;
      g.fillRect(p[0] + Math.sin(t / 200 + i) * 4 - r / 2, p[1] - k * 24 - r / 2, r, r);
    }
  } else if (ln === 'ocean') {
    // bubbles rolling down the line
    for (let i = 0; i < 5; i++) {
      const u = (t / 2200 + i / 5) % 1;
      const p = qpt(ax, ay, cx, cy, bx, by, u);
      A.ell(g, p[0] + Math.sin(t / 260 + i) * 3, p[1] - 3, 1.6 + (i % 2), 1.6 + (i % 2), null, `rgba(200,240,255,${a})`, 1);
    }
  } else if (ln === 'ice') {
    // frost crystals sit on the line
    g.strokeStyle = `rgba(240,252,255,${a})`;
    g.lineWidth = 1;
    g.beginPath();
    for (let i = 1; i < 6; i++) {
      const p = qpt(ax, ay, cx, cy, bx, by, i / 6);
      const r = 3 + Math.sin(t / 500 + i) * 0.8;
      for (let k = 0; k < 3; k++) {
        const an = (k * Math.PI) / 3;
        g.moveTo(p[0] - Math.cos(an) * r, p[1] - Math.sin(an) * r);
        g.lineTo(p[0] + Math.cos(an) * r, p[1] + Math.sin(an) * r);
      }
    }
    g.stroke();
  } else if (ln === 'zap') {
    // a crackle of lightning jumps along it every few moments
    const seg = Math.floor(t / 120);
    if (seg % 3 !== 2) {
      g.strokeStyle = `rgba(255,255,255,${a})`;
      g.lineWidth = 1.4;
      g.beginPath();
      const u0 = ((seg * 0.37) % 0.7) + 0.05;
      for (let i = 0; i <= 5; i++) {
        const p = qpt(ax, ay, cx, cy, bx, by, u0 + i * 0.05);
        const j = i % 2 ? 4 : -4;
        if (i) g.lineTo(p[0] + j, p[1] - j * 0.5);
        else g.moveTo(p[0], p[1]);
      }
      g.stroke();
    }
  } else if (ln === 'galaxyl') {
    // coloured stars drifting along the line
    for (let i = 0; i < 6; i++) {
      const u = (t / 3000 + i / 6) % 1;
      const p = qpt(ax, ay, cx, cy, bx, by, u);
      const tw = 0.5 + 0.5 * Math.sin(t / 180 + i * 1.9);
      A.star4(g, p[0] + Math.sin(i * 2.3) * 4, p[1] + Math.cos(i * 1.7) * 3, 1.4 + tw * 2, ['#ffffff', '#ffd6f0', '#9ad7ff'][i % 3]);
    }
  } else if (ln === 'diamondl') {
    // cut stones strung along it, each catching the light in turn
    for (let i = 1; i < 6; i++) {
      const p = qpt(ax, ay, cx, cy, bx, by, i / 6);
      g.fillStyle = `rgba(200,240,255,${a})`;
      g.beginPath();
      g.moveTo(p[0], p[1] - 3);
      g.lineTo(p[0] + 2.2, p[1]);
      g.lineTo(p[0], p[1] + 3);
      g.lineTo(p[0] - 2.2, p[1]);
      g.fill();
      const tw = Math.sin(t / 220 + i * 1.3);
      if (tw > 0.3) A.star4(g, p[0], p[1], 1.5 + tw * 3.5, '#ffffff');
    }
  } else if (ln === 'rainbow') {
    for (let i = 0; i < 3; i++) {
      const p = qpt(ax, ay, cx, cy, bx, by, (t / 1800 + i / 3) % 1);
      g.fillStyle = `hsla(${(Math.floor(t / 8) + i * 120) % 360},95%,80%,${a})`;
      g.fillRect(p[0] - 2, p[1] - 2, 4, 4);
    }
  }
}
// each style float has a small moving effect: some sway or beat, some glow, some shed sparkles, hearts or bubbles
const FLOAT_GLOW = { star: '#ffd27a', moonf: '#ffe08a', lotus: '#ff9ab8', lanternf: '#ffb84d', bauble: '#ff6a7e', heart: '#ff6a8a', crownf: '#ffd27a', ufo: '#9af0ff', pearlf: '#ffe4f0', diamondf: '#bfefff', lixif: '#ff8a4d', rosef: '#ff7aa8', slipperf: '#a8e8ff' };
function floatBack(g, bx, by, t, fl) {
  const col = FLOAT_GLOW[fl];
  if (col) {
    const pulse = fl === 'lanternf' ? 0.75 + 0.25 * Math.sin(t / 70) * Math.sin(t / 113) : 0.6 + 0.3 * Math.sin(t / 420);
    const r = (fl === 'moonf' || fl === 'lanternf' ? 30 : 22) * (0.9 + pulse * 0.2);
    g.globalAlpha = pulse;
    g.drawImage(A.glow(col, 32), bx - r / 2, by - 10 - r / 2, r, r);
    g.globalAlpha = 1;
  }
  if (fl === 'lanternf') {
    // its warm light on the water
    g.globalAlpha = 0.35 + 0.15 * Math.sin(t / 90);
    g.drawImage(A.glow('#ffb84d', 32), bx - 6, by, 12, 30);
    g.globalAlpha = 1;
  } else if (fl === 'ufo') {
    // a tractor beam down onto the water
    g.globalAlpha = 0.25 + 0.15 * Math.sin(t / 150);
    g.fillStyle = '#bff6ff';
    g.beginPath();
    g.moveTo(bx - 4, by - 16);
    g.lineTo(bx + 4, by - 16);
    g.lineTo(bx + 12, by + 4);
    g.lineTo(bx - 12, by + 4);
    g.fill();
    g.globalAlpha = 1;
  } else if (fl === 'leaf') {
    const p = (t / 2600) % 1;
    A.ell(g, bx, by + 2, 9 + p * 22, 3 + p * 7, null, `rgba(140,230,150,${(1 - p) * 0.6})`, 1.3);
  } else if (fl === 'lotus') {
    // a soft pink ring spreading on the water
    const p = (t / 2200) % 1;
    A.ell(g, bx, by + 2, 8 + p * 26, 3 + p * 8, null, `rgba(255,170,205,${(1 - p) * 0.7})`, 1.4);
  }
}
function floatFront(g, bx, by, t, fl) {
  if (fl === 'star' || fl === 'moonf' || fl === 'crownf' || fl === 'diamondf' || fl === 'pearlf' || fl === 'slipperf') {
    for (let i = 0; i < 3; i++) {
      const a = t / 700 + (i * Math.PI * 2) / 3;
      const tw = 0.5 + 0.5 * Math.sin(t / 200 + i * 2);
      A.star4(g, bx + Math.cos(a) * 13, by - 10 + Math.sin(a) * 6, 1.5 + tw * 2, i ? '#fff6c8' : '#ffe08a');
    }
  } else if (fl === 'rosef') {
    // petals come loose and drift down onto the water
    for (let i = 0; i < 3; i++) {
      const k = (t / 2400 + i / 3) % 1;
      const r = t / 400 + i * 2;
      g.fillStyle = `rgba(255,130,170,${Math.min(1, (1 - k) * 2)})`;
      g.beginPath();
      g.ellipse(bx + (i - 1) * 9 + Math.sin(r) * 4, by - 16 + k * 18, 2.6, 1.6, r, 0, 6.28);
      g.fill();
    }
  } else if (fl === 'lixif') {
    // gold coins of luck floating up
    for (let i = 0; i < 3; i++) {
      const k = (t / 1700 + i / 3) % 1;
      const w = 2.2 * Math.abs(Math.cos(t / 260 + i * 2));
      A.ell(g, bx + (i - 1) * 9, by - 8 - k * 18, 0.5 + w, 2.2, `rgba(255,210,70,${1 - k})`);
    }
  } else if (fl === 'bauble' || fl === 'candy') {
    const tw = Math.sin(t / 260);
    if (tw > 0) A.star4(g, bx - 3, by - 6, 1 + tw * 3, '#ffffff');
    if (fl === 'candy')
      for (let i = 0; i < 3; i++) {
        const k = (t / 1400 + i / 3) % 1;
        g.fillStyle = `rgba(255,255,255,${1 - k})`;
        g.fillRect(bx - 8 + i * 8, by - 8 - k * 14, 2, 2);
      }
  } else if (fl === 'snowman') {
    g.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 4; i++) {
      const k = (t / 2000 + i / 4) % 1;
      g.fillRect(bx - 12 + i * 8 + Math.sin(t / 400 + i) * 3, by - 34 + k * 30, 2, 2);
    }
  } else if (fl === 'heart') {
    for (let i = 0; i < 3; i++) {
      const k = (t / 1600 + i / 3) % 1;
      const hx = bx + Math.sin(t / 300 + i * 2) * 5 + (i - 1) * 5;
      const hy = by - 16 - k * 22;
      const r = 2.2 * (1 - k * 0.4);
      const c = `rgba(255,106,138,${1 - k})`;
      A.ell(g, hx - r * 0.55, hy, r * 0.6, r * 0.6, c);
      A.ell(g, hx + r * 0.55, hy, r * 0.6, r * 0.6, c);
      g.beginPath();
      g.moveTo(hx - r * 1.1, hy + r * 0.2);
      g.lineTo(hx, hy + r * 1.3);
      g.lineTo(hx + r * 1.1, hy + r * 0.2);
      g.fill();
    }
  } else if (fl === 'goldfish' || fl === 'duck') {
    for (let i = 0; i < 3; i++) {
      const k = (t / 1500 + i / 3) % 1;
      A.ell(g, bx + 8 + Math.sin(t / 250 + i) * 2, by - 4 - k * 20, 1.2 + k * 1.6, 1.2 + k * 1.6, null, `rgba(220,245,255,${(1 - k) * 0.9})`, 1);
    }
  } else if (fl === 'ufo') {
    for (let i = 0; i < 4; i++) {
      if ((Math.floor(t / 160) + i) % 4) continue;
      A.ell(g, bx - 6 + i * 4, by - 11, 2, 2, ['#ff6a6a', '#ffd23a', '#5fd38a', '#5aaeff'][i]);
    }
  } else if (fl === 'bottle') {
    const tw = Math.sin(t / 330);
    if (tw > 0.3) A.star4(g, bx + 5, by - 14, 1 + tw * 2.5, '#ffffff');
  } else if (fl === 'lanternf') {
    // the flame inside flickers
    const f = 0.7 + 0.3 * Math.sin(t / 60) * Math.sin(t / 97);
    g.globalAlpha = f;
    g.drawImage(A.glow('#fff3c4', 32), bx - 6, by - 20, 12, 12);
    g.globalAlpha = 1;
  }
}
function bobber(g, bx, by, dip, t, fl) {
  const bob = Math.sin(t / 380) * 1.2;
  const d = dip * 7;
  for (let i = 0; i < 2; i++) A.ell(g, bx, by + 2, (i ? 24 : 14) * (1 + dip * 0.4) + Math.sin(t / 600 + i) * 1.5, (i ? 8 : 5) * (1 + dip * 0.4), null, i ? 'rgba(190,230,255,.25)' : 'rgba(190,230,255,.45)', 1.1);
  const fx = fl && !PERF.lite && !mini();
  if (fx) floatBack(g, bx, by, t, fl);
  // the float sprite, cropped at the waterline (y 18 in the sprite)
  const spr = A.floatSpr(fl, PERF.k);
  const top = by - 18 + d + bob;
  const vis = Math.max(1, by - top);
  // the duck and the goldfish sway, the heart beats
  const rot = !fx ? 0 : fl === 'duck' ? Math.sin(t / 300) * 0.14 : fl === 'goldfish' ? Math.sin(t / 170) * 0.18 : fl === 'bottle' ? Math.sin(t / 420) * 0.3 : fl === 'leaf' ? Math.sin(t / 900) * 0.25 : 0;
  const sc = fx && fl === 'heart' ? 1 + 0.12 * Math.max(0, Math.sin(t / 140)) * (Math.sin(t / 700) > 0 ? 1 : 0) : 1;
  if (rot || sc !== 1) {
    g.save();
    g.translate(bx, by);
    g.rotate(rot);
    g.scale(sc, sc);
    g.drawImage(spr.c, 0, 0, spr.c.width, Math.min(spr.c.height, vis * PERF.k), -10, top - by, 20, Math.min(28, vis));
    g.restore();
  } else g.drawImage(spr.c, 0, 0, spr.c.width, Math.min(spr.c.height, vis * PERF.k), bx - 10, top, 20, Math.min(28, vis));
  if (fx) floatFront(g, bx, by + d, t, fl);
}
function splash(g, bx, by, t, k = 1) {
  for (let i = 0; i < 3; i++) {
    const p = ((t / 700 + i / 3) % 1);
    A.ell(g, bx, by, (10 + p * 34) * k, (4 + p * 11) * k, null, `rgba(255,255,255,${(1 - p) * 0.7})`, 1.5);
  }
  for (let i = 0; i < 6; i++) {
    const a = -Math.PI * (0.15 + 0.7 * ((i * 0.37 + t / 900) % 1));
    const r = (10 + ((t / 5 + i * 37) % 14)) * k;
    A.ell(g, bx + Math.cos(a) * r * 1.3, by + Math.sin(a) * r, 2, 2, 'rgba(230,245,255,.85)');
  }
}

function draw(now) {
  const cv = $('#lake');
  const cw = Math.round(G.W * PERF.k);
  const ch = Math.round(G.H * PERF.k);
  if (cv.width !== cw) cv.width = cw;
  if (cv.height !== ch) cv.height = ch;
  const g = cv.getContext('2d');
  const w = world();
  lastW = w;
  const key = `${SG.W}x${SG.H}|${PERF.k}|${w.map}|${w.phase}|${w.wx}|${w.moon}|${w.noel}|${w.tet}|${PERF.lite}`;
  if (!bg || bgKey !== key) {
    bgKey = key;
    const s0 = performance.now();
    bg = A.scene(SG.W, SG.H, PERF.k, w, PERF.lite);
    sceneMs = performance.now() - s0;
    keysR.chips = '';
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (bg.c.width === cw && bg.c.height === ch) g.drawImage(bg.c, 0, 0);
  else g.drawImage(bg.c, 0, 0, cw, ch);
  g.setTransform(PERF.k, 0, 0, PERF.k, 0, 0);
  const t = now;
  const dt = Math.min(0.05, (t - (lastDraw || t)) / 1000);
  lastDraw = t;
  drawSky(g, t, w);
  drawBooms(g, t, w);
  // moving water
  g.lineCap = 'round';
  for (const wv of waveList) {
    const xx = ((wv.x + (t / 1000) * wv.sp * (0.4 + wv.p)) % (G.W + 60)) - 30;
    const a = (0.07 + wv.p * 0.12) * (0.6 + 0.4 * Math.sin(t / 900 + wv.ph));
    g.strokeStyle = `rgba(185,220,255,${a.toFixed(3)})`;
    g.lineWidth = 0.6 + wv.p * 1.4;
    g.beginPath();
    g.moveTo(xx, wv.y);
    g.quadraticCurveTo(xx + wv.len / 2, wv.y - 1.5 - wv.p * 2, xx + wv.len, wv.y);
    g.stroke();
  }
  // tree lights twinkle
  if (!PERF.lite)
    for (const l of bg.lights) {
      const a = 0.35 + 0.65 * Math.max(0, Math.sin(t / 420 + l.ph));
      g.globalAlpha = a;
      g.drawImage(A.glow(l.col, 32), l.x * (G.W / SG.W) - 6, l.y * (G.H / SG.H) - 6, 12, 12);
    }
  g.globalAlpha = 1;
  // red-nose hot spots (mine only)
  if (hot.length && hot[0].until <= Date.now()) hot = hot.filter(h => h.until > Date.now());
  for (const h of hot) {
    const [hx, hy] = fromN(h.x, h.y);
    const p = 0.6 + 0.4 * Math.sin(t / 250);
    g.globalAlpha = 0.55 * p;
    const hs = Math.max(1, G.W / 720);
    g.drawImage(A.glow('#ff4d5e', 64), hx - 50 * hs, hy - 18, 100 * hs, 36);
    g.globalAlpha = 1;
    A.ell(g, hx, hy, 34 * hs, 12, null, `rgba(255,120,130,${0.6 * p})`, 1.4);
  }
  drawLegend(g, t);
  // ripples
  ripples = ripples.filter(r => t - r.t < 1400);
  for (const r of ripples) {
    const [rx, ry] = fromN(r.x, r.y);
    const p = (t - r.t) / 1400;
    const s = r.big ? 1.5 : 1;
    A.ell(g, rx, ry + 2, (8 + p * 40) * s, (3 + p * 13) * s, null, `rgba(220,240,255,${(1 - p) * 0.7})`, 1.4);
  }
  drawFog(g, t, w);
  // players, back to front by slot
  const ids = S.ord;
  const many = crowded();
  const slotW = G.W / Math.max(1, ids.length);
  // one player's bad data must never stop the frame: everyone else, the float and the HUD still draw
  for (let i = 0; i < ids.length; i++) {
    try {
      drawPlayer(g, ids[i], slotX(i), t, many, slotW);
    } catch (err) {
      g.setTransform(PERF.k, 0, 0, PERF.k, 0, 0);
      g.globalAlpha = 1;
      if (!drawErr) {
        drawErr = true;
        console.warn('drawPlayer', ids[i], err);
      }
    }
  }
  drawParts(g, t, dt);
  // aim reticle + power meter
  if (F.s === 'aim') {
    const m = aimMeter(t);
    A.ell(g, F.tx, F.ty, 16, 6, null, 'rgba(255,255,255,.85)', 1.6);
    A.ell(g, F.tx, F.ty, 3, 1.5, '#fff');
    const bx = F.tx - 40;
    const by = F.ty + 14;
    g.fillStyle = 'rgba(14,19,46,.7)';
    A.rr(g, bx - 3, by - 3, 86, 12, 6);
    g.fill();
    g.fillStyle = '#e0475f';
    A.rr(g, bx, by, 80, 6, 3);
    g.fill();
    g.fillStyle = '#ffd27a';
    g.fillRect(bx + 80 * 0.26, by, 80 * 0.48, 6);
    g.fillStyle = '#38c172';
    g.fillRect(bx + 80 * 0.38, by, 80 * 0.24, 6);
    g.fillStyle = '#fff';
    A.rr(g, bx + m * 80 - 2, by - 3, 4, 12, 2);
    g.fill();
  }
  drawWeather(g, t, w);
  drawAir(g, t, w);
  if (flash) {
    const p = (t - flash.t) / 700;
    if (p >= 1) flash = null;
    else {
      g.fillStyle = A.rgba(flash.col, 0.22 * (1 - p));
      g.fillRect(0, 0, G.W, G.H);
    }
  }
  // soft vignette
  g.drawImage(vignette(), 0, 0, G.W, G.H);
}
let vig = null;
function vignette() {
  if (vig && vig.g === SG) return vig.c;
  const c = A.mkCanvas(SG.W / 2, SG.H / 2);
  const x = c.getContext('2d');
  x.fillStyle = A.rad(x, SG.W / 4, (SG.H / 2) * 0.55, SG.W * 0.38, [[0.6, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,10,.32)']]);
  x.fillRect(0, 0, SG.W / 2, SG.H / 2);
  vig = { g: SG, c };
  return c;
}
const silCache = {};
// legend size in the water and when it leaps: whales are much bigger than the rest
const szOf = f => (f && f.sp && f.sp.sz) || 1;
function silhouette(id) {
  if (silCache[id]) return silCache[id];
  const c = A.mkCanvas(260, 160);
  const x = c.getContext('2d');
  if ('filter' in x) x.filter = 'blur(3px)';
  A.fish(x, PF.BY_ID[id].sp, 130, 86, 118, { sil: '#0a1030' });
  return (silCache[id] = c);
}
// legends and monsters move, except on slow machines, in the small window, or when the player asked for less motion
const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
const still = () => PERF.lite || mini() || !!(calm && calm.matches);
// a legend on a card (canvas c, 220 x 116 at 2x) keeps swimming while the card is on screen
function cardFish(c, f, mu) {
  const sp = PF.mutSp(f, mu);
  const x = c.getContext('2d');
  const L = f.sp.ray ? 120 : f.sp.sword ? 124 : 140;
  const paint = o => {
    x.setTransform(2, 0, 0, 2, 0, 0);
    A.fish(x, sp, 112, 60, L, o);
  };
  paint({ aura: true });
  if (f.r < 5 || still()) return;
  const spr = A.mkCanvas(440, 232);
  spr.getContext('2d').scale(2, 2);
  A.fish(spr.getContext('2d'), sp, 112, 60, L, {});
  let last = 0;
  const loop = now => {
    if (!c.isConnected || !c.offsetParent) return;
    requestAnimationFrame(loop);
    if (now - last < 32 || document.hidden) return;
    last = now;
    x.setTransform(2, 0, 0, 2, 0, 0);
    x.clearRect(0, 0, 220, 116);
    if (sp.aura) x.drawImage(A.glow(sp.aura, 64), 112 - L * 0.75, 60 - L * 0.6, L * 1.5, L * 1.2);
    A.swim(x, spr, 0, 0, 220, 116, now, f.sp);
  };
  setTimeout(() => requestAnimationFrame(loop), 0);
}
function drawLegend(g, t) {
  const ev = S.ev;
  if (!ev || ev.win || ev.gone) return;
  const [lx, ly] = fromN(ev.x, ev.y);
  const lf = PF.BY_ID[ev.k];
  const sz = szOf(lf);
  const rx = 0.11 * G.W * (0.6 + 0.4 * sz);
  const flat = Math.min(1, 720 / G.W); // a wide lake widens the zone, not its height

  const p = 0.85 + 0.15 * Math.sin(t / 400);
  g.globalAlpha = 0.85 * p;
  const boss = !!ev.boss;
  g.drawImage(A.glow(boss ? '#ff4d6d' : '#ffd27a', 128), lx - rx * 1.5, ly - rx * 0.55 * flat, rx * 3, rx * 1.1 * flat);
  g.globalAlpha = 1;
  for (let i = 0; i < 3; i++) {
    const q = ((t / 2400 + i / 3) % 1);
    A.ell(g, lx, ly, rx * (0.5 + q * 0.8), rx * (0.5 + q * 0.8) * 0.34 * flat, null, boss ? `rgba(255,110,130,${(1 - q) * 0.75})` : `rgba(255,225,150,${(1 - q) * 0.7})`, 1.6);
  }
  g.globalAlpha = 0.55;
  const sx = lx + Math.cos(t / 1600) * 18;
  const sy = ly + Math.sin(t / 1600) * 5;
  if (still()) g.drawImage(silhouette(ev.k), sx - 65 * sz, sy - 40 * sz, 130 * sz, 80 * sz);
  else A.swim(g, silhouette(ev.k), sx - 65 * sz, sy - 40 * sz, 130 * sz, 80 * sz, t, lf.sp);
  g.globalAlpha = 1;
  if (lf && lf.sp.whale) {
    // the whale breathes: a spout every few seconds above its blowhole
    const q = (t % 4200) / 1300;
    if (q < 1) {
      const bx = sx - 20 * sz;
      const by = sy - 22 * sz;
      const hgt = 70 * sz * Math.sin(Math.PI * Math.min(1, q * 1.6)) * (1 - q * 0.4);
      g.globalAlpha = 0.75 * (1 - q * 0.8);
      g.drawImage(A.glow('#e6f4ff', 64), bx - 14 * sz, by - hgt, 28 * sz, hgt);
      for (let i = 0; i < 6; i++) A.ell(g, bx + (i - 2.5) * 5 * sz * q, by - hgt * (0.7 + 0.3 * Math.sin(i * 2.1)), 2.4 * sz, 2.4 * sz, '#f4faff');
      g.globalAlpha = 1;
    }
  }
  for (let i = 0; i < 6; i++) {
    const a = t / 1800 + i;
    const r = rx * (0.9 + 0.3 * Math.sin(t / 700 + i));
    sparkle(g, lx + Math.cos(a) * r, ly + Math.sin(a) * r * 0.35 * flat - 6, 4 + 2 * Math.sin(t / 300 + i), 0.9);
  }
}
function sparkle(g, x, y, r, a) {
  g.fillStyle = `rgba(255,240,200,${a})`;
  g.beginPath();
  g.moveTo(x, y - r);
  g.quadraticCurveTo(x + r * 0.15, y - r * 0.15, x + r, y);
  g.quadraticCurveTo(x + r * 0.15, y + r * 0.15, x, y + r);
  g.quadraticCurveTo(x - r * 0.15, y + r * 0.15, x - r, y);
  g.quadraticCurveTo(x - r * 0.15, y - r * 0.15, x, y - r);
  g.fill();
}
function stateOf(id) {
  if (id === ss.me.id) {
    const fish = F.s === 'reel' ? F.fish : null;
    return { s: NAP.on ? 'z' : CODE[F.s], x: F.nx, y: F.ny, rd: SAVE.rod, since: NAP.on || F.t0, f: F.got ? F.got.f || F.got.j : '', p: fish ? fish.P : 0, n: fish ? fish.inside : false, leg: !!(fish && fish.leg), kick: fish ? fish.kick : 0, tn: fish ? fish.T : 0, h: F.hold, fi: fish && fish.id ? fish.id : '', z: NAP.st };
  }
  const p = peers[id];
  if (!p) return { s: 'i', rd: 'tre', since: 0 };
  return { s: 'iafwbrgz'.includes(p.s) ? p.s : 'i', x: p.x, y: p.y, rd: p.rd, since: p.since, f: p.f, p: p.p || 0, n: !!p.n, leg: !!p.lg, kick: p.kick || 0, tn: p.tn || 0, h: !!p.h, fi: p.fi || '', z: p.z || 0 };
}
const NOCOS = {};
const cosOf = id => (id === ss.me.id ? MYC : (S.cos || NOCOS)[id] || NOCOS);
const lastHook = {}; // id -> [x, y] where the line last met the water while reeling
const flyFx = {}; // id -> the catch moment already splashed
let drawErr = false;
const castFx = {}; // id -> the cast whose landing already splashed
const tnS = {}; // id -> smoothed line tension while reeling
const kickFx = {}; // id -> the surge whose leap already splashed
// luxury pets and props glitter: a few twinkling stars (and embers for the phoenix); nothing when lite or minimised
const LUX_PET = new Set(PF.COS.pet.filter(x => x.lux || x.glit).map(x => x.id));
const LUX_PROP = new Set(PF.COS.prop.filter(x => x.lux || x.glit).map(x => x.id));
function luxSparkle(g, x, y, r, t, h, fire) {
  if (PERF.lite || mini()) return;
  for (let i = 0; i < 3; i++) {
    const tw = Math.sin(t / 300 + i * 2.1 + h);
    if (tw <= 0.2) continue;
    const a = i * 2.1 + h;
    A.star4(g, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.9, 1 + tw * 3, i ? '#fff6c8' : '#ffffff');
  }
  if (!fire) return;
  for (let i = 0; i < 4; i++) {
    const k = (t / 1100 + i / 4) % 1;
    g.fillStyle = `rgba(255,${Math.round(220 - k * 140)},60,${1 - k})`;
    g.fillRect(x - 6 + i * 4 + Math.sin(t / 250 + i) * 3, y + 6 - k * 26, 2.4, 2.4);
  }
}
function drawProp(g, id, x, t, sc, h) {
  const ps = A.prop(id, PERF.k);
  const top = G.FEET + 2 - 53 * sc;
  if (id === 'roseglass') {
    g.globalAlpha = 0.6 + 0.2 * Math.sin(t / 600 + h);
    g.drawImage(A.glow('#ff8ab8', 64), x - 27 * sc, top + 4 * sc, 54 * sc, 54 * sc);
    g.globalAlpha = 1;
  }
  if (id === 'lantern' || id === 'campfire' || id === 'hoilantern') {
    const fire = id === 'campfire';
    g.globalAlpha = (fire ? 0.6 : 0.5) + 0.15 * Math.sin(t / (fire ? 110 : 340) + h);
    const gr = (fire ? 70 : 54) * sc;
    g.drawImage(A.glow(fire || id === 'hoilantern' ? '#ff9a3d' : '#ffd27a', 64), x - gr / 2, top + (fire ? 40 : 21) * sc - gr / 2, gr, gr);
    g.globalAlpha = 1;
  }
  g.drawImage(ps.c, x - 20 * sc, top, 40 * sc, 56 * sc);
  if (LUX_PROP.has(id)) luxSparkle(g, x, top + 30 * sc, 15 * sc, t, h, false);
  if (id === 'mirror' && !PERF.lite && !mini()) {
    // a sheen slides over the glass
    const k = ((t / 2600 + (h % 7) / 7) % 1) * 2;
    if (k < 1) {
      g.globalAlpha = Math.sin(Math.PI * k) * 0.55;
      g.drawImage(A.glow('#ffffff', 32), x + (k * 14 - 13) * sc, top + (12 + k * 12) * sc, 12 * sc, 12 * sc);
      g.globalAlpha = 1;
    }
  }
  if (id === 'coffee' && !PERF.lite && !mini()) {
    // steam curling up from the cup
    for (let i = 0; i < 3; i++) {
      const k = (t / 1800 + i / 3) % 1;
      g.globalAlpha = (1 - k) * 0.5;
      g.drawImage(A.glow('#ffffff', 32), x + Math.sin(t / 400 + i * 2) * 3 * sc - 5 * sc, top + (33 - k * 22) * sc, 10 * sc, 10 * sc);
    }
    g.globalAlpha = 1;
  }
  if (id === 'campfire') {
    const fs = A.flame(PERF.k);
    for (let i = 0; i < 3; i++) {
      const f = 0.75 + 0.25 * Math.sin(t / (90 + i * 23) + i * 2 + h);
      const fw = (i === 1 ? 14 : 10) * sc;
      const fh = (i === 1 ? 26 : 18) * f * sc;
      g.drawImage(fs.c, x + (i - 1) * 6 * sc - fw / 2, top + 48 * sc - fh, fw, fh);
    }
  }
}
// Everything about sleeping moves on every machine, like the rain and the snow: cached pictures, small and slow, so there
// is nothing here to save by freezing it (no PERF.lite, no still()).
// how far into the nap: 0 up and about .. 1 lying down (the mat first, then the player; waking is quicker)
const naps = {}; // id -> { k, t, z: when they fell asleep }
function napOf(id, on, t, st) {
  let n = naps[id];
  if (!n) {
    if (!on) return null;
    n = naps[id] = { k: 0, t, z: 0, st: 0, q: NAP_AT.map(() => 0), ok: NAP_AT.map(() => true) };
  }
  const dt = Math.max(0, t - n.t);
  n.t = t;
  n.st = st || 0;
  n.k = Math.max(0, Math.min(1, n.k + (on ? dt / 1500 : -dt / 500)));
  if (n.k < 1) n.z = 0;
  else if (!n.z) n.z = t;
  // what each stage adds comes in once they lie down, one after the other, and is gone at once when they wake
  for (let i = 2; i < n.q.length; i++) {
    const want = on && n.k === 1 && st > i && n.ok[i] && (i === 2 || n.q[i - 1] > 0.6);
    n.q[i] = Math.max(0, Math.min(1, n.q[i] + (want ? dt / 900 : -dt / 250)));
  }
  if (n.k > 0 || on) return n;
  delete naps[id];
  return null;
}
const ease = u => u * u * (3 - 2 * u);
// something popping up with a small overshoot
const pop = u => (u >= 1 ? 1 : 1 + 2.7 * (u - 1) ** 3 + 1.7 * (u - 1) ** 2);
// a sprite standing on (x, y), its bottom centre there
function stand(g, spr, x, y, k, ky = k) {
  g.drawImage(spr.c, x - (spr.w * k) / 2, y - spr.h * ky, spr.w * k, spr.h * ky);
}
// z Z z drifting up from (x, y); `up` 0..1 how far
function drawZ(g, x, y, t, zs, up, from, N = 4) {
  for (let i = 0; i < N; i++) {
    let p = (t - from) / 3200 - i / N;
    if (p < 0) continue;
    p %= 1;
    g.globalAlpha = Math.min(1, p * 6, (1 - p) * 2.5);
    const zx = x + (p * 30 * up + Math.sin(p * 7 + i) * 5) * zs;
    const zy = y - p * 74 * up * zs;
    // a picture, not text: it grows smoothly instead of in whole font sizes, and costs next to nothing
    const k = ((11 + p * 13 * up) * zs) / 24;
    g.drawImage(A.zed(PERF.k, i % 2).c, zx - 12 * k, zy - 21 * k, 24 * k, 28 * k);
  }
  g.globalAlpha = 1;
}
// what a sleeper dreams of: legends that are quick to paint. New pictures come one at a time (N.take), so a dock full of
// sleepers never paints a dozen in one frame
const N = A.N;
const DREAMS = ['orca', 'voixanh', 'duoithan', 'botohong', 'mucvuong', 'nguvua', 'nguyet', 'suatinhvan'].filter(id => PF.BY_ID[id]);
const RICHES = ['🏆', '💰', '👑', '🍜', '🏝️', '🧁'];
const dreamFish = (id, t) => N.take(`dream:${id}`, t, PERF.k, k => A.fishSprite(id, PF.BY_ID[id].sp, 40, k));
function drawDream(g, x, y, t, s, u, h) {
  // two bubbles lead from the head up to the cloud
  for (let i = 0; i < 2; i++) A.ell(g, x - (30 - i * 9) * s, y + (39 - i * 10) * s, (2.4 + i * 1.6) * s * u, (2 + i * 1.3) * s * u, '#f4f6ff');
  const c = A.dream(PERF.k);
  const w = 1 + 0.02 * Math.sin(t / 700 + h);
  const k = s * pop(u);
  g.drawImage(c.c, x - 42 * k * w, y - 24 * k / w, 84 * k * w, (48 * k) / w);
  if (u < 1) return;
  // a new dream every 6 s: the big one that never bites, riches, or counting fish over a fence
  const at = t + (h % 6000); // everybody turns over at their own moment
  const n = Math.floor(at / 6000) + h;
  const p = (at % 6000) / 6000;
  g.globalAlpha = Math.min(1, p * 8, (1 - p) * 8);
  const bob = Math.sin(t / 420 + h) * 1.8 * s;
  const fry = n % 4 === 1 && N.fry(0, t, PERF.k);
  if (fry) {
    g.strokeStyle = '#c89a6a';
    g.lineWidth = 2 * s;
    g.beginPath();
    for (const [x0, y0, x1, y1] of FENCE) {
      g.moveTo(x + x0 * s, y + y0 * s);
      g.lineTo(x + x1 * s, y + y1 * s);
    }
    g.stroke();
    for (let i = 0; i < 2; i++) {
      const v = (p * 3 + i / 2) % 1;
      g.save();
      g.translate(x + (25 - 50 * v) * s, y + (5 - 14 * Math.sin(Math.PI * v)) * s);
      g.rotate(0.9 * (0.5 - v));
      g.scale(s, s);
      N.cell(g, fry, (Math.floor(p * 3 + i / 2) + i * 2 + h) % 4, 9, 6);
      g.restore();
    }
    g.globalAlpha = 1;
    return;
  }
  const sp = n % 4 === 3 || n % 4 === 1 ? null : dreamFish(DREAMS[n % DREAMS.length], t);
  if (!sp) {
    const e = RICHES[(n >>> 2) % RICHES.length];
    const em = N.take(`emo:${e}`, t, PERF.k, q => A.emoji(q, e));
    if (em) g.drawImage(em.c, x - 15 * s, y - 15 * s + bob, 30 * s, 30 * s);
  } else {
    const fk = (30 * s) / 40;
    g.drawImage(sp.c, x - sp.w * 0.52 * fk, y - sp.h * 0.5 * fk + bob, sp.w * fk, sp.h * fk);
  }
  g.globalAlpha = 1;
}
const FENCE = [[-6, 1, -6, 13], [6, 1, 6, 13], [-11, 4, 11, 4], [-11, 9, 11, 9]];
// who each sleeper has for company: from the ids on the dock alone (nap.js), so every screen shows the same ones
let castKey = '';
let castNow = {};
let castAt = -1;
function castFor(id) {
  // looked up once a frame, dealt anew only when somebody comes or goes
  const key = castAt === lastDraw && castNow[id] ? castKey : S.ord.join('|');
  castAt = lastDraw;
  if (key !== castKey) {
    castKey = key;
    castNow = N.castOf(S.ord, idHash);
  }
  return castNow[id] || (castNow[id] = N.castOf([id], idHash)[id]);
}
// the pictures a sleeper needs, asked for one stage ahead, so they are ready when the stage comes. A picture stays in use
// until the next one is there: somebody else may come up when the people on the dock change, and climbs out of the water anew
function napArt(n, c, own, t) {
  const has = n.art || (n.art = {});
  // nothing changed since everything was there: no need to ask again
  if (n.full && n.full === c && n.fullSt === n.st && n.fullK === PERF.k && n.fullOwn === !!own) return has;
  const before = N.waits();
  const want = (slot, i, make) => {
    const s = make(i, t, PERF.k);
    if (!s) return has[slot];
    if (!has[slot] || has[slot].i !== i) has[slot] = { i, s, at: has[slot] ? t : -1e9 };
    has[slot].s = s;
    return has[slot];
  };
  const st = n.st + 1;
  if (st >= 3) want('quilt', c.quilt, NAP_ART.quilt);
  if (st >= 5 && (!own || st >= 6)) want('cat', c.cat, N.cat);
  if (st >= 6) {
    want('back', c.tent % 4, NAP_ART.back);
    // whoever comes in late finds the tent already overgrown: the bare one is never painted
    if (n.st < 7) want('front', c.tent, NAP_ART.front);
  }
  if (st >= 7) {
    if (n.st < 7) want('moss', 0, NAP_ART.moss);
    want('porch', c.tent, NAP_ART.porch);
    want('snail', 0, NAP_ART.snail);
  }
  if (st >= 8) {
    want('fish', c.fish, N.fish);
    want('fry', 0, N.fry);
    want('huff', 0, NAP_ART.huff);
  }
  n.ok[2] = !!has.quilt;
  n.ok[4] = !!(own || has.cat);
  n.ok[5] = !!(has.back && (has.front || has.porch));
  n.ok[6] = !!(has.porch && has.snail);
  n.ok[7] = !!has.fish;
  n.full = N.waits() === before ? c : null;
  n.fullSt = n.st;
  n.fullK = PERF.k;
  n.fullOwn = !!own;
  return has;
}
const NAP_ART = {
  quilt: (i, t, k) => N.take(`quilt${i}`, t, k, q => A.quilt(q, i)),
  back: (i, t, k) => N.take(`back${i}`, t, k, q => A.tent(q, i, false)),
  front: (i, t, k) => N.take(`front${i}`, t, k, q => A.tent(q, i, true)),
  moss: (i, t, k) => N.take('moss', t, k, q => A.overgrown(q)),
  porch: (i, t, k) => N.take(`porch${i}`, t, k, q => A.porch(q, i)),
  snail: (i, t, k) => N.take('snail', t, k, q => A.snail(q)),
  huff: (i, t, k) => N.huff(t, k),
};
const CAN = { hat: false, cat: false };
// everything stands on the planks between G.BK and G.EDGE and inside 64 s to either side: nobody hangs over the edge
function drawNap(g, cx, t, sc, slotW, n, h, body, rd, cs, cast, look) {
  const s = Math.min(sc, slotW / 134); // a crowded dock: smaller, so nobody sleeps on a neighbour
  const u = ease(Math.min(1, n.k / 0.5));
  const y = G.BK + 2;
  const [, , quilt, dream, pal, tent, moss, thief0] = n.q;
  const own = cs.p && A.pet(cs.p, PERF.k);
  const art = napArt(n, cast, own, t);
  const tk = pop(tent);
  const base = y + 36 * s; // where the tent stands
  const baked = n.k === 1 && (tent === 0 || tent === 1); // nothing moving in the bed: one picture
  const bed = baked && N.take(`bed${cast.mat}:${tent ? art.back.i : -1}`, t, PERF.k, q => A.bed(q, cast.mat, tent ? art.back.i : -1));
  if (bed) g.drawImage(bed.c, cx - 70 * s, y - 64 * s, 140 * s, 104 * s);
  else {
    if (tent > 0) stand(g, art.back.s, cx - 2 * s, base, s * tk);
    A.mat(g, cx - 54 * s, y, 100 * s, 34 * s, u, cast.mat);
  }
  if (!body) return;
  const e = ease(Math.max(0, (n.k - 0.5) / 0.5));
  // the guest at the rod, and the cat: what they are doing right now
  const thief = art.fish ? Math.min(thief0, Math.max(0, (t - art.fish.at) / 900)) : 0;
  const catIn = art.cat && (own ? (tent === 1 ? Math.min(1, moss * 2) : 0) : pal);
  const lid = thief === 1 && look && N.take(`lid:${look}`, t, PERF.k, q => A.hatSpr(q, look));
  CAN.hat = !!lid;
  CAN.cat = catIn === 1 && !!art.huff;
  const po = thief === 1 ? N.pose(t, h, cast.fish, CAN) : null;
  const act = po ? po.a : '';
  // the hat leaves the sleeper's head while the guest tries it on
  const lent = act === 'hat' && po.u > 0.04 && po.u < 0.96 && N.take(`bare:${h}:${cs.o || ''}`, t, PERF.k, () => body(true, true));
  // now and then the nose bubble gets so big that it lifts everybody off the mat
  const br0 = (t - n.z) / 3400;
  const p = br0 % 1;
  const big = n.z && quilt === 1 && (Math.floor(br0) + (h >>> 4)) % 5 === 4;
  const lift = big ? Math.sin(Math.min(1, p / 0.86) * Math.PI * 0.62) * 6 * s * (p < 0.86 ? 1 : Math.max(0, 1 - (p - 0.86) / 0.03)) : 0;
  const thud = big && p > 0.89 ? Math.sin((p - 0.89) * 90) * (1 - p) * 8 : 0;
  // the rod waits, propped on the dock (until somebody picks it up)
  const fx = cx + 37 * s;
  const rod = () => {
    // now and then the guest gets a bite of its own
    const tug = act === 'fish' ? N.hump(Math.min(1, po.u / 0.42), 6) * (0.6 + 0.4 * Math.sin(t / 60)) : 0;
    const far = Math.min(30, Math.max(0, slotW / 2 / s - 70)); // room beside the tent: the line reaches further out
    const tx = lerp(cx + 30 * sc, cx + lerp(52, 45 + far * 1.1, thief) * s, e);
    const ty = lerp(G.FEET - 120 * sc, y - (86 - 10 * tug) * s, e);
    rodLine(g, lerp(cx + 16 * sc, lerp(cx + 46 * s, fx + 19 * s, thief), e), lerp(G.FEET - 30 * sc, lerp(y + 8 * s, base - 21 * s, thief), e), tx, ty, rd, tug * 5);
    if (thief < 1) return;
    const bx = cx + (57 + far) * s;
    const by = Math.max(G.castBot, ty + 34 * s);
    fishLine(g, tx, ty, bx, by - 12 * s, 8 * s, 0.6, cs.l || '', t);
    g.save();
    g.translate(bx, by);
    g.scale(s, s);
    bobber(g, 0, 0, tug, t + h, cs.f);
    g.restore();
  };
  if (!thief) rod();
  if (e > 0 && !bed) {
    g.globalAlpha = e;
    A.pillow(g, cx - 47 * s, y + 1 * s, 25 * s, 30 * s);
    g.globalAlpha = 1;
  }
  const spr = lent || body(e > 0.4);
  const k = lerp(sc, s, e);
  const br = 1 + 0.022 * e * Math.sin(t / 900 + h);
  g.save();
  g.translate(lerp(cx, cx + 34 * s, e), lerp(G.FEET + 8 - 6 * sc, y + 16 * s, e) - lift - thud);
  g.rotate((-Math.PI / 2) * e);
  g.drawImage(spr.c, -32 * k * br, -114 * k, 64 * k * br, 120 * k);
  g.restore();
  if (!n.z) return;
  if (quilt > 0 && art.quilt) {
    // the toes stick out at the far end, and will not keep still
    if (quilt === 1 && thief < 1) {
      const busy = Math.sin(t / 1300 + h) > 0.35 ? 1 : 0.15;
      for (let i = 0; i < 2; i++) A.ell(g, cx + (41 + busy * 0.8 * Math.sin(t / 95 + i * 2)) * s, y + (11 + i * 10 + busy * 1.4 * Math.sin(t / 110 + i * 3)) * s - lift, 3.4 * s, 4.4 * s, SOCKS[(h >>> 7) % SOCKS.length], 'rgba(40,20,50,.4)', 0.8);
    }
    // pulled up from the feet
    const w = 50 * ease(quilt) * s;
    g.drawImage(art.quilt.s.c, cx + 39 * s - w, y + 16 * s - 20 * s * br - lift - thud, w, 40 * s * br);
    // the nose bubble: swells with each breath, then pops
    const nx = cx - 18 * s;
    const ny = y + 13 * s - lift;
    if (quilt === 1 && p < 0.86) {
      const r = (1.5 + (big ? 12 : 7.5) * Math.sin((p / 0.86) * Math.PI * 0.62)) * s;
      g.drawImage(A.snot(PERF.k).c, nx - r * 0.4, ny - r * 1.9, r * 2.2, r * 2.2);
    } else if (quilt === 1 && p < 0.93) {
      const r = (big ? 9 : 6) * s;
      g.strokeStyle = 'rgba(255,255,255,.9)';
      g.lineWidth = 1.2;
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        g.moveTo(nx + 6 * s + Math.cos(a) * r, ny - 7 * s + Math.sin(a) * r);
        g.lineTo(nx + 6 * s + Math.cos(a) * r * 1.66, ny - 7 * s + Math.sin(a) * r * 1.66);
      }
      g.stroke();
    }
  }
  // their own pet climbs onto the quilt; without one a stray cat finds the warm spot (with one it sits by the tent later on)
  const cat = () => {
    const up = Math.min(ease(catIn), Math.max(0, (t - art.cat.at) / 700));
    const hop = Math.sin(Math.PI * up) * 16 * s;
    const row = act === 'cat' && !po.mine;
    // the rest of the time it has a habit of its own; a fish in the air is worth waking up for
    const hab = (t + (h % 9000)) % 9000;
    const m = act === 'cat' ? 2 : act === 'fish' && po.u < 0.6 ? 1 : hab < 2600 ? (cast.cat === 5 || cast.cat === 7 || cast.cat === 0 ? 1 : Math.floor(hab / 260) % 2) : 0;
    const b = 1 + 0.03 * Math.sin(t / 800 + h * 2);
    const q = 0.8 * s;
    g.save();
    if (own) g.translate(cx - 41 * s, base + 0.5 * s - hop);
    else g.translate(cx + lerp(44, 13, up) * s - 8 * s * thief, y + 15 * s - hop - lift - thud);
    if (row) g.translate(Math.sin(t / 40) * s, -1.5 * s * Math.abs(Math.sin(t / 90)));
    // it faces the fish it is arguing with
    g.scale(act === 'cat' ? -q : q, q * b * up);
    N.drawCat(g, art.cat.s, m);
    g.restore();
  };
  if (own && pal > 0) {
    const hop = Math.sin(Math.PI * pal) * 16 * s + lift + thud;
    stand(g, own, cx + lerp(44, 15, ease(pal)) * s - 8 * s * thief, y + 13 * s - hop, 0.85 * s, 0.85 * s * (1 + 0.03 * Math.sin(t / 800 + h * 2)));
  } else if (catIn > 0) cat();
  if (tent > 0) {
    if (tent === 1) {
      // a lantern swings from the roof
      const a = Math.sin(t / 1000 + h) * 0.13;
      const top = base - 73 * s;
      const lx = cx + 24 * s - Math.sin(a) * 15 * s;
      const ly = top + 5 * s + Math.cos(a) * 13 * s;
      g.strokeStyle = '#3a2a30';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(cx + 24 * s, top + 4 * s);
      g.lineTo(lx, ly);
      g.stroke();
      g.globalAlpha = 0.62 + 0.12 * Math.sin(t / 260 + h);
      g.drawImage(A.glow('#ffc25a', 64), lx - 34 * s, ly - 28 * s, 68 * s, 68 * s);
      g.globalAlpha = 1;
      g.fillStyle = '#fff0b0';
      A.rr(g, lx - 3 * s, ly, 6 * s, 8 * s, 2 * s);
      g.fill();
      g.fillStyle = '#7a4a2a';
      g.fillRect(lx - 4 * s, ly - 1.5 * s, 8 * s, 2.2 * s);
      g.fillRect(lx - 4 * s, ly + 7.4 * s, 8 * s, 2 * s);
    }
    stand(g, (moss === 1 || !art.front ? art.porch : art.front).s, cx - 2 * s, base, s * tk);
  }
  if (moss > 0) {
    if (moss < 1 && art.moss && art.front) {
      g.globalAlpha = Math.min(1, moss * 2);
      stand(g, art.moss.s, cx - 2 * s, base, s, s * (0.85 + 0.15 * pop(moss)));
      g.globalAlpha = 1;
    }
    if (moss === 1) {
      // a snail in no hurry: over the tent and back in four minutes
      const v = (t / 240e3 + (h % 97) / 97) % 1;
      const back = v > 0.5;
      const a = Math.PI * (0.8 - 0.6 * (back ? 2 - v * 2 : v * 2));
      g.save();
      g.translate(cx - 2 * s + Math.cos(a) * 57 * s, base - Math.sin(a) * 92 * s);
      g.rotate(Math.PI / 2 - a);
      if (back) g.scale(-1, 1);
      stand(g, art.snail.s, 0, 2.5 * s, s);
      g.restore();
    }
  }
  if (own && catIn > 0) cat();
  if (thief > 0) {
    rod();
    const f = N.FISH[cast.fish];
    const by = base + 1 * s;
    g.save();
    g.translate(fx, by - Math.sin(Math.PI * thief) * 26 * s);
    if (po) {
      g.scale(0.9 * s, 0.9 * s);
      N.guest(g, art.fish.s, cast.fish, po, t, h);
    } else {
      g.rotate((1 - thief) * 0.8);
      const q = 0.9 * s * Math.min(1, thief * 2);
      g.scale(q, q);
      N.drawFish(g, art.fish.s, art.fish.i, NOCOS);
    }
    g.restore();
    if (act === 'hat' && lid && lent) {
      // off the sleeper's head, onto its own, and back before anybody notices
      const v = ease(Math.min(1, po.u / 0.26, (1 - po.u) / 0.2));
      const hx = lerp(cx - 40 * s, fx + (f.top[0] - 30) * 0.9 * s, v);
      const hy = lerp(y + 16 * s, by - (71 - f.top[1] + po.hop) * 0.9 * s, v) - Math.sin(Math.PI * v) * 26 * s;
      g.save();
      g.translate(hx, hy);
      g.rotate((-Math.PI / 2) * (1 - v) + po.tilt * v);
      g.scale(s * 0.95, s * 0.95);
      g.drawImage(lid.c, -32, -42, 64, 64);
      g.restore();
    } else if (act === 'fish' && art.fry && po.u > 0.2 && po.u < 0.56) {
      // a tiny one comes flying off the hook, straight into the mouth
      const v = (po.u - 0.2) / 0.36;
      g.save();
      g.translate(lerp(cx + 58 * s, fx, v), lerp(G.castBot, by - 26 * s, v) - Math.sin(Math.PI * v) * 34 * s);
      g.rotate(t / 90);
      const q = s * 1.1 * Math.min(1, (1 - v) * 4);
      g.scale(q, q);
      N.cell(g, art.fry.s, (h >>> 6) % 4, 9, 6);
      g.restore();
    } else if (act === 'cat' && art.huff) {
      // whoever is shouting has the word
      const v = 0.85 + 0.15 * Math.sin(t / 60);
      g.save();
      if (po.mine) g.translate(fx - 6 * s, by - 64 * s);
      else g.translate(own ? cx - 34 * s : cx + 4 * s, own ? base - 34 * s : y - 22 * s);
      g.scale(s * v, s * v);
      N.cell(g, art.huff.s, po.mine ? 1 : 0, 15, 20);
      g.restore();
    } else if (act === 'doze' && po.u < 0.86) {
      const z = A.zed(PERF.k, 0);
      const v = (po.u * 3) % 1;
      g.globalAlpha = Math.min(1, v * 5, (1 - v) * 3);
      g.drawImage(z.c, fx + (6 + v * 8) * s, by - (74 + v * 14) * s, 14 * s, 16 * s);
      g.globalAlpha = 1;
    }
  }
  drawZ(g, cx - 18 * s, y - 7 * s, t, Math.max(0.75, s), 1 - 0.6 * ease(dream), n.z, dream > 0.5 ? 2 : 4);
  if (dream > 0) drawDream(g, cx - 1 * s, y - 72 * s, t, s, dream, h);
}
const SOCKS = ['#ffd27a', '#7ee8c8', '#ff9ab8', '#a8c4ff', '#ffffff'];
// nodding off on their feet: the head sinks to one side, then jerks back up
const nods = {}; // id -> when it began
function nodOf(id, on, t) {
  if (!on) {
    delete nods[id];
    return 0;
  }
  if (!nods[id]) nods[id] = t;
  const p = ((t - nods[id]) / 3600) % 1;
  return 0.15 * (p < 0.85 ? ease(p / 0.85) : 1 - ease((p - 0.85) / 0.15));
}
function drawPlayer(g, id, cx, t, many, slotW) {
  const st = stateOf(id);
  const h = idHash(id);
  const cs = cosOf(id);
  const look = cs.h || (S.look || {})[id] || '';
  const sc = many ? 0.82 : 1;
  const cheer = st.s === 'g' ? Math.max(0, 1 - (t - st.since) / 1400) : 0;
  const nap = napOf(id, st.s === 'z', t, st.z);
  // where there is room, what stands beside them moves over to let the bed and the tent in
  const over = nap && slotW >= 214 ? 42 * ease(Math.min(1, nap.k)) : 0;
  if (cs.d && slotW >= 112) drawProp(g, cs.d, cx + 42 * sc + over, t, sc, h);
  if (cs.p && slotW >= 92 && !(nap && nap.q[4])) {
    const ps = A.pet(cs.p, PERF.k);
    const hop = cheer ? Math.abs(Math.sin((t - st.since) / 130)) * 12 * cheer : Math.max(0, Math.sin(t / 900 + h)) * 1.2;
    g.drawImage(ps.c, cx - 44 * sc - 22 * sc - over, G.FEET + 2 - 38 * sc - hop, 44 * sc, 40 * sc);
    if (LUX_PET.has(cs.p)) luxSparkle(g, cx - 44 * sc - over, G.FEET - 18 * sc - hop, 16 * sc, t, h, cs.p === 'phoenix');
  }
  const fit = cs.o ? PF.COS_ID[`outfit:${cs.o}`] : null;
  const hair = hairOf(h, cs, look);
  const body = (nap, bare) => A.person(hair, HOOD[(h >>> 4) % HOOD.length], look, PERF.k, fit, nap ? 1 + ((h >>> 13) % 4) : 0, bare ? 'bare' : '');
  if (nap) {
    const down = st.s === 'z' || st.s === 'i'; // woken by a cast: up at once, only the mat still rolls away
    drawNap(g, cx, t, sc, slotW, nap, h, down ? body : null, st.rd, cs, castFor(id), look);
    if (down) return;
  }
  // long hair is a layer of its own between the back and the hat: it swings from the head, one drawing more and no new picture
  const mane = A.sways(hair, look) && A.maneSpr(hair, look, PERF.k);
  const spr = mane ? A.person(hair, HOOD[(h >>> 4) % HOOD.length], look, PERF.k, fit, 0, 'body') : body(false);
  const stood = (x, y, swing) => {
    g.drawImage(spr.c, x, y, 64 * sc, 120 * sc);
    if (!mane) return;
    const a = 0.045 * Math.sin(t / 820 + h) + 0.018 * Math.sin(t / 310 + h * 2) + swing;
    g.save();
    g.translate(x + 32 * sc, y + 54 * sc);
    g.transform(1, 0, -a, 1, 0, 0);
    g.drawImage(mane.c, -32 * sc, -54 * sc, 64 * sc, 120 * sc);
    g.restore();
    if (look) g.drawImage(A.lidSpr(look, PERF.k).c, x, y, 64 * sc, 120 * sc);
  };
  const nod = nodOf(id, st.s === 'i' && st.z === 1, t);
  if (nods[id]) {
    g.save();
    g.translate(cx, G.FEET);
    g.rotate(-nod);
    g.translate(-cx, -G.FEET);
    stood(cx - 32 * sc, G.FEET + 8 - 120 * sc, -nod * 0.8);
    const [nx, ny, nb] = tipOf(cx, 'i', st.since, t);
    rodLine(g, cx + 16 * sc, G.FEET - 30 * sc, cx + (nx - cx) * sc, G.FEET - (G.FEET - ny) * sc, st.rd, nb);
    g.restore();
    return drawZ(g, cx - 22 * sc, G.FEET - 78 * sc, t, 0.8 * sc, 0.35, nods[id], 2);
  }
  // lean back while aiming, lunge into the cast
  const ms = t - st.since;
  // reeling: others' tension arrives 4 times a second, so ease toward it
  if (st.s === 'r') {
    const sm = tnS[id] == null ? st.tn : tnS[id];
    tnS[id] = sm + (st.tn - sm) * 0.2;
  } else delete tnS[id];
  const tn = tnS[id] || 0;
  const strain = st.s === 'r' ? Math.max(0, tn - 0.72) * 3.5 : 0;
  const lean =
    st.s === 'a'
      ? -3 * aimAt(ms)
      : st.s === 'f' && ms < 320
        ? 4 * Math.sin((Math.PI * ms) / 320)
        : st.s === 'r'
          ? (st.h ? -3 - 4 * tn : -1.5) + Math.sin(t / 37 + h) * 1.6 * strain
          : 0;
  // thrown back by the cast, trembling when the line is tight
  stood(cx - 32 * sc + lean, G.FEET + 8 - 120 * sc, st.s === 'f' && ms < 700 ? 0.22 * Math.sin((Math.PI * ms) / 350) * (1 - ms / 700) : -lean * 0.012 + strain * 0.03 * Math.sin(t / 60 + h));
  const hx = cx + 16 * sc + lean;
  const hy = G.FEET - 30 * sc;
  let [tx, ty, bend] = tipOf(cx, st.s, st.since, t);
  if (many) {
    tx = cx + (tx - cx) * sc;
    ty = G.FEET - (G.FEET - ty) * sc;
  }
  const ln = cs.l || '';
  if (st.s === 'g') {
    rodLine(g, hx, hy, tx, ty, st.rd, -6);
    const f = PF.BY_ID[st.f];
    // the catch flies out of the water and onto the line
    const e = Math.min(1, (t - st.since) / 650);
    const from = lastHook[id] || [tx - 30, G.castBot];
    const ex = tx - 2;
    const ey = ty + 22;
    const fx = lerp(from[0], ex, e);
    const fy = lerp(from[1], ey, e) - Math.sin(Math.PI * e) * 90;
    if (flyFx[id] !== st.since) {
      flyFx[id] = st.since;
      drops(from[0], from[1], PERF.lite ? 8 : 18, '#e6f4ff');
      if (f && f.r >= 3) drops(from[0], from[1] - 10, PERF.lite ? 4 : 10, PF.RARITY[f.r].col);
      ripples.push({ x: (from[0] / G.W), y: Math.max(0, Math.min(1, (from[1] - G.castTop) / (G.castBot - G.castTop))), t, big: 1 });
    }
    fishLine(g, tx, ty, fx, fy, 0, 0.8, ln, t);
    if (f) {
      const L = (f.r >= 5 ? 78 : f.r >= 3 ? 64 : 52) * Math.min(1.6, szOf(f));
      if (f.r >= 3) {
        g.globalAlpha = 0.45 + 0.15 * Math.sin(t / 200);
        g.drawImage(A.glow(PF.RARITY[f.r].col, 64), fx - L, fy - L * 0.4, L * 2, L * 2);
        g.globalAlpha = 1;
      }
      g.save();
      g.translate(fx, fy);
      g.rotate(e < 1 ? (1 - e) * -2.4 : Math.sin(t / 260) * 0.12);
      const sp = A.fishSprite(`${f.id}${st.mu ? `:${st.mu}` : ''}`, PF.mutSp(f, st.mu), L, PERF.k);
      if (f.r >= 5 && !still()) A.swim(g, sp.c, -sp.w * 0.52, 0, sp.w, sp.h, t, f.sp);
      else g.drawImage(sp.c, -sp.w * 0.52, 0, sp.w, sp.h);
      g.restore();
      if (e >= 1) {
        sparkle(g, tx - 34, ty + 26, 5, 0.9);
        sparkle(g, tx + 26, ty + 40, 4, 0.9);
      }
    } else if (st.f) {
      g.font = '26px system-ui, sans-serif';
      g.textAlign = 'center';
      const icon = st.f === 'gift' ? PF.giftOf(S.tet).icon : (PF.JUNK.find(j => j.id === st.f) || {}).icon || '';
      g.fillText(icon, fx, fy + 26);
    }
    return;
  }
  if (st.s === 'a' || st.s === 'i') return rodLine(g, hx, hy, tx, ty, st.rd, bend);
  const [bx, by] = fromN(st.x, st.y);
  if (st.s === 'f') {
    // the float sails out on an arc (higher for a longer cast), spinning, with a faint trail
    const p = Math.min(1, ms / 550);
    const sx = cx + 58 * sc;
    const sy = G.FEET - 104 * sc;
    const hgt = 46 + Math.min(240, Math.hypot(bx - sx, by - sy) * 0.32);
    const at = q => {
      const e = 1 - (1 - q) * (1 - q) * 0.35 - (1 - q) * 0.65 * (1 - q);
      return [lerp(sx, bx, e), lerp(sy, by, q) - Math.sin(Math.PI * q) * hgt];
    };
    const [fx, fy] = at(p);
    rodLine(g, hx, hy, tx, ty, st.rd, bend);
    fishLine(g, tx, ty, fx, fy, 14 * (1 - p) + 4, 0.6, ln, t);
    if (p < 1 && !PERF.lite)
      for (let i = 1; i <= 4; i++) {
        const q = p - i * 0.045;
        if (q <= 0) break;
        const [qx, qy] = at(q);
        g.globalAlpha = 0.32 - i * 0.07;
        A.ell(g, qx, qy - 6, 3.2 - i * 0.5, 3.2 - i * 0.5, '#ffffff');
      }
    g.globalAlpha = 1;
    const fs = A.floatSpr(cs.f, PERF.k);
    g.save();
    g.translate(fx, fy - 2);
    g.rotate(p < 1 ? Math.sin(p * Math.PI * 2.5) * 0.9 : 0);
    g.drawImage(fs.c, -10, -14, 20, 28);
    g.restore();
    if (p >= 1 && castFx[id] !== st.since && id !== ss.me.id) {
      castFx[id] = st.since;
      drops(bx, by, PERF.lite ? 5 : 10, '#e6f4ff');
      ripples.push({ x: st.x, y: st.y, t });
    }
    return;
  }
  if (st.s === 'r') {
    // reeling: the fish fights at the surface and comes closer as the catch bar fills; the rod bows with the
    // line's tension, the reel spins while you pull, the line hums near snapping, and every surge is a leap
    const prog = st.leg ? 0.15 : Math.max(0, Math.min(1, st.p));
    const kAge = st.kick ? t - st.kick : 1e9;
    const kick = kAge < 300 ? 1 : 0;
    const px = lerp(bx, cx + 30, prog * 0.5) + Math.sin(t / 130) * (4 + kick * 6);
    const py = lerp(by, G.castBot, prog * 0.5) + Math.cos(t / 170) * 2;
    const hk = lastHook[id] || (lastHook[id] = [0, 0]);
    hk[0] = px;
    hk[1] = py;
    const shake = strain ? Math.sin(t / 23) * 2.2 * strain : 0;
    const rtx = tx + tn * 8 + shake;
    const rty = ty + tn * 16 + shake * 0.6;
    // a V of wake behind the fish, pointing back out to the lake
    if (!PERF.lite) {
      const dx = px - bx;
      const dy = py - by;
      const dl = Math.hypot(dx, dy) || 1;
      const ux = -dx / dl;
      const uy = -dy / dl;
      g.strokeStyle = 'rgba(230,244,255,.55)';
      g.lineWidth = 2;
      for (const sd of [-1, 1]) {
        g.beginPath();
        g.moveTo(px + ux * 10, py + 4);
        g.quadraticCurveTo(px + ux * 26 - uy * sd * 8, py + 4 + uy * 26 + ux * sd * 6, px + ux * 44 - uy * sd * 20, py + 4 + uy * 44 + ux * sd * 14);
        g.stroke();
      }
    }
    A.ell(g, px + Math.sin(t / 220) * 8, py + 7, 20, 6, 'rgba(8,16,40,.35)');
    rodLine(g, hx, hy, rtx, rty, st.rd, 10 + tn * 26 + (st.n ? 4 : 0));
    // the reel by the hand: its handle turns while you pull (the bamboo pole gets a hand winder)
    const rx = hx + 7;
    const ry = hy - 7;
    if (!(ROD_ART[st.rd] || ROD_ART.tre).reel) A.ell(g, rx, ry, 4.5, 4.5, '#2a2f4a', '#c9d6ea', 1.2);
    const ang = st.h ? t / 55 : t / 600;
    g.strokeStyle = '#ffd27a';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(rx, ry);
    g.lineTo(rx + Math.cos(ang) * 6, ry + Math.sin(ang) * 6);
    g.stroke();
    fishLine(g, rtx, rty, px, py, st.n ? 0 : Math.max(0, 8 - tn * 10) + (strain ? Math.sin(t / 19) * 3 * strain : 0), 0.95, ln, t);
    if (strain > 0.3) {
      // a red glint along a line about to snap
      g.strokeStyle = `rgba(255,90,110,${Math.min(0.7, strain * 0.5) * (0.6 + 0.4 * Math.sin(t / 60))})`;
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(rtx, rty);
      g.lineTo(px, py);
      g.stroke();
    }
    const f = PF.BY_ID[st.fi];
    if (f && kAge < 520) {
      // the surge: the fish leaps clear of the water and drops back
      if (kickFx[id] !== st.kick) {
        kickFx[id] = st.kick;
        drops(px, py, PERF.lite ? 5 : 12, '#e6f4ff');
      }
      const e = kAge / 520;
      const L = (f.r >= 5 ? 70 : f.r >= 3 ? 56 : 46) * Math.min(1.6, szOf(f));
      g.save();
      g.translate(px + (e - 0.5) * 24, py - Math.sin(Math.PI * e) * 46);
      g.rotate(-0.9 + e * 1.8);
      const sp = A.fishSprite(`${f.id}${st.mu ? `:${st.mu}` : ''}`, PF.mutSp(f, st.mu), L, PERF.k);
      if (f.r >= 5 && !still()) A.swim(g, sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h, t, f.sp);
      else g.drawImage(sp.c, -sp.w / 2, -sp.h / 2, sp.w, sp.h);
      g.restore();
      if (e > 0.85) splash(g, px, py, t, 1.2);
    } else {
      // between leaps: a tail slaps the surface
      const flap = Math.sin(t / 90 + h);
      g.fillStyle = f ? f.sp.fin : '#c9d6ea';
      g.strokeStyle = 'rgba(10,16,40,.55)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(px - 3, py);
      g.lineTo(px - 18, py - 15 - flap * 6);
      g.quadraticCurveTo(px - 12, py - 4, px - 10, py - 1);
      g.lineTo(px - 19, py + 4 + flap * 4);
      g.closePath();
      g.fill();
      g.stroke();
      splash(g, px, py, t, st.n ? 1.15 : 0.75);
    }
    return;
  }
  rodLine(g, hx, hy, tx, ty, st.rd, 0);
  fishLine(g, tx, ty, bx, by - 12, 26, 0.55, ln, t);
  let dip = st.s === 'b' ? 1 : 0;
  if (id === ss.me.id && F.nibAt && t - F.nibAt < 260) dip = 0.45;
  bobber(g, bx, by, dip, t + h, cs.f);
}
// water drops and sparkles (capped, recycled)
const parts = [];
function drops(x, y, n, col) {
  for (let i = 0; i < n && parts.length < 90; i++) parts.push({ x, y, vx: (rand() - 0.5) * 170, vy: -90 - rand() * 170, t0: performance.now(), life: 550 + rand() * 450, col });
}
function drawParts(g, t, dt) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    const age = t - p.t0;
    if (age > p.life) {
      parts[i] = parts[parts.length - 1];
      parts.pop();
      continue;
    }
    p.vy += 430 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    g.globalAlpha = 1 - age / p.life;
    g.fillStyle = p.col;
    g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  g.globalAlpha = 1;
}
// sky and air for the special weathers: aurora shimmer, falling stars, drifting fog
const meteors = [];
let nextMeteor = 0;
function drawSky(g, t, w) {
  if (w.wx === 'aurora' && !PERF.lite) {
    const au = A.aurora(SG.W, SG.HZ, PERF.k);
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.12 + 0.1 * Math.sin(t / 1300);
    g.drawImage(au.c, 0, 0, au.c.width, au.c.height * 0.62, Math.sin(t / 4000) * 24 - 24, 0, G.W + 48, G.HZ * 0.62);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }
  if (w.wx === 'meteor') {
    if (t >= nextMeteor && meteors.length < Math.round(2 * dens)) {
      nextMeteor = t + ((700 + rand() * 1900) * (PERF.lite ? 2 : 1)) / dens;
      meteors.push({ x: G.W * (0.2 + rand() * 0.8), y: G.HZ * rand() * 0.35, vx: -(260 + rand() * 200), vy: 120 + rand() * 80, t0: t, life: 800 + rand() * 400 });
    }
    g.lineCap = 'round';
    for (let i = meteors.length - 1; i >= 0; i--) {
      const m = meteors[i];
      const age = (t - m.t0) / 1000;
      if (age * 1000 > m.life) {
        meteors[i] = meteors[meteors.length - 1];
        meteors.pop();
        continue;
      }
      const a = Math.sin((Math.PI * age * 1000) / m.life);
      const hx = m.x + m.vx * age;
      const hy = m.y + m.vy * age;
      g.strokeStyle = `rgba(255,246,214,${0.35 * a})`;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(hx, hy);
      g.lineTo(hx - m.vx * 0.22, hy - m.vy * 0.22);
      g.stroke();
      g.strokeStyle = `rgba(255,255,255,${0.9 * a})`;
      g.lineWidth = 1.3;
      g.beginPath();
      g.moveTo(hx, hy);
      g.lineTo(hx - m.vx * 0.12, hy - m.vy * 0.12);
      g.stroke();
      g.globalAlpha = a;
      g.drawImage(A.glow('#fff6d8', 32), hx - 7, hy - 7, 14, 14);
      g.globalAlpha = 1;
    }
  } else if (meteors.length) meteors.length = 0;
}
// fireworks over the water: a few bursts at a time, each one path per colour
const booms = [];
let nextBoom = 0;
const BOOM = [['#ff5a8a', '#ffd23a'], ['#ffd23a', '#fff6d0'], ['#5ad8ff', '#c8f4ff'], ['#7ee88a', '#ffe08a'], ['#c47cff', '#ff8fd0'], ['#ff6a3a', '#ffd23a']];
function drawBooms(g, t, w) {
  const dark = w.phase === 'night' || w.phase === 'dusk';
  if (mini() || !dark || (w.wx !== 'firework' && !(w.tet === 2 && w.wx === 'clear'))) {
    booms.length = 0;
    return;
  }
  if (t >= nextBoom && booms.length < Math.round((PERF.lite ? 2 : 4) * dens)) {
    nextBoom = t + ((450 + rand() * 1100) * (PERF.lite ? 2 : 1)) / dens;
    booms.push({ x: G.W * (0.08 + rand() * 0.84), y: G.HZ * (0.14 + rand() * 0.36), r: G.HZ * (0.16 + rand() * 0.16), t0: t, c: (rand() * BOOM.length) | 0, a: rand() * 6.28 });
  }
  const n = PERF.lite ? 12 : 20;
  g.lineCap = 'round';
  for (let i = booms.length - 1; i >= 0; i--) {
    const b = booms[i];
    const age = t - b.t0;
    if (age > 2100) {
      booms[i] = booms[booms.length - 1];
      booms.pop();
      continue;
    }
    const cols = BOOM[b.c];
    if (age < 500) {
      // the rocket climbs
      const e = age / 500;
      const y = G.HZ - (G.HZ - b.y) * (1 - (1 - e) * (1 - e));
      g.strokeStyle = cols[1];
      g.globalAlpha = 0.8;
      g.lineWidth = 1.6;
      g.beginPath();
      g.moveTo(b.x, y);
      g.lineTo(b.x, Math.min(G.HZ, y + 16 * (1 - e) + 3));
      g.stroke();
      g.globalAlpha = 1;
      continue;
    }
    const e = (age - 500) / 1600;
    const k = 1 - Math.pow(1 - e, 3);
    const fall = 16 * e * e;
    const a = Math.max(0, 1 - e * e);
    if (e < 0.35) {
      g.globalAlpha = (0.35 - e) * 1.6;
      g.drawImage(A.glow(cols[0], 64), b.x - b.r * 1.5, b.y - b.r * 1.5, b.r * 3, b.r * 3);
      g.drawImage(A.glow(cols[0], 64), b.x - b.r, G.HZ + 4, b.r * 2, b.r * 1.2);
    }
    for (let c = 0; c < 2; c++) {
      const R = b.r * k * (c ? 0.62 : 1);
      g.globalAlpha = a;
      g.strokeStyle = cols[c];
      g.lineWidth = c ? 1.3 : 1.8;
      g.beginPath();
      for (let j = 0; j < n; j++) {
        const q = b.a + (j / n) * 6.283 + c * 0.16;
        const cx = Math.cos(q);
        const cy = Math.sin(q);
        const r0 = R * (0.55 + e * 0.35);
        g.moveTo(b.x + cx * r0, b.y + cy * r0 + fall * 0.7);
        g.lineTo(b.x + cx * R, b.y + cy * R + fall);
      }
      g.stroke();
    }
    g.globalAlpha = 1;
  }
}
function drawFog(g, t, w) {
  if (w.wx !== 'fog') return;
  const fb = A.fogBand(SG.W, PERF.k);
  const rows = PERF.lite ? 1 : 2;
  for (let r = 0; r < rows; r++) {
    const off = ((t / (r ? 90 : 60)) % G.W) * (r ? -1 : 1);
    const y = r ? G.HZ + 90 : G.HZ - 70;
    g.globalAlpha = r ? 0.32 : 0.5;
    g.drawImage(fb.c, off, y, G.W, 160);
    g.drawImage(fb.c, off + (off > 0 ? -G.W : G.W), y, G.W, 160);
  }
  g.globalAlpha = 1;
}
function drawWeather(g, t, w) {
  const want = Math.round(dens * (w.wx === 'snow' ? (PERF.lite ? 70 : 150) : w.wx === 'rain' || w.wx === 'storm' ? (PERF.lite ? 70 : 140) : w.noel && w.map === 'lake' ? (PERF.lite ? 25 : 50) : 0));
  const kind = w.wx === 'rain' || w.wx === 'storm' ? 'rain' : 'snow';
  if (flakes.length !== want || (flakes[0] && flakes[0].kind !== kind)) {
    const rnd = A.rng(77);
    flakes = Array.from({ length: want }, () => ({ kind, x: rnd() * G.W, y: rnd() * G.H, r: rnd() < 0.1 ? 3 + rnd() * 3 : 0.8 + rnd() * 1.6, v: 0.5 + rnd(), ph: rnd() * 6 }));
  }
  if (kind === 'snow') {
    g.fillStyle = 'rgba(255,255,255,.8)';
    for (const f of flakes) {
      const y = (f.y + (t / 1000) * 26 * f.v) % G.H;
      const x = (f.x + Math.sin(t / 1400 + f.ph) * 12 + G.W) % G.W;
      if (f.r > 3) {
        g.globalAlpha = 0.3;
        g.drawImage(A.glow('#ffffff', 32), x - f.r, y - f.r, f.r * 2, f.r * 2);
        g.globalAlpha = 1;
      } else g.fillRect(x - f.r / 2, y - f.r / 2, f.r, f.r);
    }
  } else {
    g.strokeStyle = 'rgba(200,220,255,.35)';
    g.lineWidth = 1;
    g.beginPath();
    for (const f of flakes) {
      const y = (f.y + (t / 1000) * 420 * f.v) % G.H;
      const x = (f.x + y * 0.18) % G.W;
      g.moveTo(x, y);
      g.lineTo(x - 3, y - 12);
    }
    g.stroke();
    if (w.wx === 'storm') {
      const z = (t / 1000) % 9;
      if (z < 0.12 || (z > 0.2 && z < 0.27)) {
        g.fillStyle = 'rgba(230,240,255,.28)';
        g.fillRect(0, 0, G.W, G.H);
      }
    }
  }
}

// fireflies drifting over the water at night, and leaves blown across on windy days
const air = [];
const LANT = ['#ffb84d', '#ff6a3a', '#ffd23a', '#e0475f'];
function drawAir(g, t, w) {
  const kind = w.wx === 'firefly' ? 'f' : w.wx === 'wind' ? 'w' : w.wx === 'lantern' ? 'l' : w.wx === 'petals' || w.wx === 'bloom' ? 'p' : w.wx === 'sand' ? 's' : w.wx === 'stardust' ? 'd' : '';
  const want = !kind || mini() ? 0 : Math.round(dens * (kind === 'f' ? (PERF.lite ? 12 : 28) : kind === 'l' ? (PERF.lite ? 8 : 16) : kind === 's' ? (PERF.lite ? 26 : 60) : kind === 'd' ? (PERF.lite ? 16 : 40) : PERF.lite ? 10 : 24));
  if (air.length !== want || (air[0] && air[0].k !== kind)) {
    const rnd = A.rng(4321);
    air.length = 0;
    for (let i = 0; i < want; i++) air.push({ k: kind, x: rnd() * G.W, y: rnd(), v: 0.5 + rnd(), ph: rnd() * 6.28, c: rnd() < 0.5 ? 0 : 1 });
  }
  if (!want) return;
  const span = G.DY - G.HZ;
  if (kind === 'l') {
    // paper lanterns drifting down the river: a glow, a little coloured boat, a flicker
    for (const p of air) {
      const fy = 0.08 + p.y * 0.8;
      const y = G.HZ + 14 + fy * (span - 50);
      const sc = 0.6 + fy * 0.8;
      const x = (p.x + (t / 1000) * 9 * p.v * sc) % (G.W + 40) - 20;
      const col = LANT[(p.ph * 10) % 4 | 0];
      g.globalAlpha = 0.7 + 0.3 * Math.sin(t / (260 + p.v * 120) + p.ph);
      g.drawImage(A.glow(col, 32), x - 12 * sc, y - 15 * sc, 24 * sc, 22 * sc);
      g.globalAlpha = 0.3;
      g.drawImage(A.glow(col, 32), x - 4 * sc, y, 8 * sc, 18 * sc);
      g.globalAlpha = 1;
      g.fillStyle = col;
      g.fillRect(x - 4 * sc, y - 6 * sc, 8 * sc, 6 * sc);
      g.fillStyle = '#fff3c4';
      g.fillRect(x - 1.2 * sc, y - 4.5 * sc, 2.4 * sc, 3 * sc);
    }
    return;
  }
  if (kind === 'd') {
    // stardust: twinkling motes sinking slowly into the river
    for (const p of air) {
      const y = ((p.y + (t / 1000) * 0.022 * p.v) % 1) * (G.DY - 10);
      const x = (p.x + Math.sin(t / 2600 + p.ph) * 26 + G.W) % G.W;
      const tw = 0.5 + 0.5 * Math.sin(t / (260 + p.v * 200) + p.ph);
      g.globalAlpha = 0.25 + 0.6 * tw;
      g.drawImage(A.glow(p.c ? '#c8a0ff' : '#8ae8ff', 32), x - 8, y - 8, 16, 16);
      A.star4(g, x, y, 1.6 + tw * 3.4 * p.v, '#ffffff');
    }
    g.globalAlpha = 1;
    return;
  }
  if (kind === 's') {
    // the sandstorm: long pale streaks racing over the river
    g.strokeStyle = w.phase === 'night' ? 'rgba(200,176,150,.4)' : 'rgba(255,226,170,.6)';
    g.lineWidth = 1.4;
    g.beginPath();
    for (const p of air) {
      const x = (p.x + (t / 1000) * 330 * p.v) % (G.W + 80) - 40;
      const y = p.y * G.DY + Math.sin(t / 500 + p.ph) * 9;
      g.moveTo(x, y);
      g.lineTo(x - 14 - 16 * p.v, y + 2);
    }
    g.stroke();
    return;
  }
  if (kind === 'f') {
    const gl = A.glow('#d8ff7a', 32);
    for (const p of air) {
      const x = (p.x + Math.sin(t / 2300 + p.ph) * 40 + G.W) % G.W;
      const y = G.HZ - 30 + p.y * (span + 10) + Math.sin(t / 1700 + p.ph * 2) * 14;
      const a = 0.35 + 0.65 * Math.max(0, Math.sin(t / (500 + p.v * 300) + p.ph));
      g.globalAlpha = a;
      g.drawImage(gl, x - 7, y - 7, 14, 14);
      g.fillStyle = '#f4ffc8';
      g.fillRect(x - 1, y - 1, 2, 2);
    }
    g.globalAlpha = 1;
    return;
  }
  // wind blows leaves; cherry petals drift slower and fall
  const pet = kind === 'p';
  const cols = pet ? (w.wx === 'bloom' ? ['#ffd23a', '#ff9ec0'] : ['#ffd0e0', '#ff9ec0']) : w.map === 'lake' ? ['#e9a03f', '#c8643a'] : ['#6ab04a', '#a8c84a'];
  const sp = pet ? 46 : 140;
  const rx = pet ? 3.2 : 5;
  for (let c = 0; c < 2; c++) {
    g.fillStyle = cols[c];
    g.beginPath();
    for (const p of air) {
      if (p.c !== c) continue;
      const x = (p.x + (t / 1000) * sp * p.v) % (G.W + 40) - 20;
      const y = (pet ? ((p.y + (t / 1000) * 0.05 * p.v) % 1) : p.y) * (G.DY - 20) + Math.sin(t / 400 + p.ph) * 10;
      const r = t / 300 + p.ph;
      g.moveTo(x + Math.cos(r) * rx, y + Math.sin(r) * 2);
      g.ellipse(x, y, rx, 2, r, 0, 6.28);
    }
    g.fill();
  }
}

// ---------------------------------------------------------------- frame loop (60 fps cap on touch screens)
const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
let nextFrame = 0;
let lastT = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (coarse && now < nextFrame - 1) return;
  nextFrame = Math.max(nextFrame + 1000 / 60, now);
  const dt = Math.min(0.05, (now - lastT) / 1000);
  const ft = now - lastT;
  lastT = now;
  perfWatch(now, ft);
  if (ss.started) step(dt, now);
  if (document.hidden) return;
  if (PERF.lite) {
    PERF.skip = !PERF.skip;
    if (PERF.skip) return;
  }
  const d0 = performance.now();
  draw(now);
  placeOverlays(now);
  PERF.dms = PERF.dms * 0.95 + (performance.now() - d0) * 0.05;
}
// lite mode: after a 10 s warm-up, if frames stay slow for 3 s, lower the canvas resolution and effects
function perfWatch(now, ft) {
  if (document.hidden || ft > 200) return;
  PERF.ema = PERF.ema * 0.95 + ft * 0.05;
  if (PERF.lite || now - PERF.t0 < 10000) return;
  if (PERF.ema > 24) PERF.slowFor += ft;
  else PERF.slowFor = 0;
  if (PERF.slowFor > 3000) {
    PERF.lite = true;
    resize();
  }
}

// ---------------------------------------------------------------- overlays over the lake (DOM)
const tagEls = new Map();
const popEls = new Map();
function nameNode(id, size = 14, color = '#f6f8ff', align = 'left') {
  if (id === ss.me.id) return el('span', 'you', tr('you'));
  return K.nameFrame(f4t, id, { fontSize: `${size}px`, fontWeight: '800', color, textAlign: align, lineHeight: `${Math.round(size * 1.45)}px`, fontFamily: 'Nunito, system-ui, Segoe UI, sans-serif' });
}
function placeOverlays(now) {
  const box = $('#tags');
  const ids = S.ord;
  const many = crowded();
  tagEls.forEach((e, id) => {
    if (!ids.includes(id)) {
      e.remove();
      tagEls.delete(id);
    }
  });
  ids.forEach((id, i) => {
    let e = tagEls.get(id);
    if (!e) {
      e = el('div', `tag${id === ss.me.id ? ' me' : ''}`);
      if (id === ss.me.id) e.textContent = `▼ ${tr('you')}`;
      else {
        const w = el('div', 'tagn');
        w.append(nameNode(id, 13, '#f6f8ff', 'center'));
        e.append(w);
      }
      const tp = el('i', 'tp');
      tp.append(el('b'));
      e.append(el('b', 'bang', '!'), tp);
      box.append(e);
      e.prepend(el('span', 'ttl'));
      tagEls.set(id, e);
    }
    const tt = FT.FEAT[cosOf(id).t];
    // a crowded dock has no room for words: the badge alone, the name of the title in the achievements list
    const room = Math.floor(G.W / ids.length) - 6;
    const tk = tt ? `${tt.id}|${I.lang}|${room}` : '';
    if (e.dataset.tt !== tk) {
      e.dataset.tt = tk;
      const te = e.firstChild;
      te.className = tt ? `ttl t${tt.tier}` : 'ttl';
      te.textContent = tt ? (room < 90 ? tt.icon : `${tt.icon} ${nm(tt.t)}`) : '';
      te.style.maxWidth = `${Math.min(170, Math.max(40, room))}px`;
    }
    const x = slotX(i);
    const y = G.FEET - (many ? 96 : 112);
    const tf = `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -100%)`;
    if (e.style.transform !== tf) e.style.transform = tf;
    const st = stateOf(id);
    const bite = st.s === 'b';
    if (e.classList.contains('bite') !== bite) e.classList.toggle('bite', bite);
    const ear = Studio.hears(id);
    if (e.classList.contains('ear') !== ear) e.classList.toggle('ear', ear);
    const reeling = st.s === 'r' && id !== ss.me.id;
    if (e.classList.contains('reeling') !== reeling) e.classList.toggle('reeling', reeling);
    if (reeling) {
      if (e.classList.contains('in') !== st.n) e.classList.toggle('in', st.n);
      const sx = `scaleX(${(st.leg ? 1 : st.p).toFixed(2)})`;
      const bar = e.lastChild.firstChild;
      if (bar.style.transform !== sx) bar.style.transform = sx;
    }
  });
  // catch pops
  popEls.forEach((p, id) => {
    const i = ids.indexOf(id);
    if (now - p.t > 3000 || i < 0) {
      p.e.remove();
      popEls.delete(id);
      return;
    }
    const tf = `translate(${Math.round(slotX(i))}px, ${Math.round(G.FEET - 200 - Math.min(1, (now - p.t) / 400) * 10)}px) translate(-50%, -100%)`;
    if (p.e.style.transform !== tf) p.e.style.transform = tf;
  });
  renderReel(now);
  renderHint();
  updateClocks();
}
function popFor(id, f, kg) {
  const old = popEls.get(id);
  if (old) old.e.remove();
  const fish = PF.BY_ID[f];
  const e = el('div', 'pop');
  if (fish) {
    e.style.setProperty('--rc', PF.RARITY[fish.r].col);
    e.append(el('b', null, `+${fmtKg(kg)} kg`), el('span', null, nm(fish.n)));
  } else {
    const j = f === 'gift' ? PF.giftOf(S.tet) : PF.JUNK.find(x => x.id === f);
    e.classList.add('junk');
    e.append(el('span', null, j ? `${j.icon} ${nm(j.n)}` : '…'));
  }
  $('#tags').append(e);
  popEls.set(id, { e, t: performance.now() });
}
let floatN = 0;
function floatText(text, col) {
  if (mini()) return;
  const i = mySlot();
  if (i < 0) return;
  const e = el('div', 'float', text);
  e.style.color = col;
  e.style.left = `${Math.round(slotX(i))}px`;
  e.style.top = `${Math.round(G.FEET - 130)}px`;
  e.style.setProperty('--d', `${(floatN++ % 3) * 6}px`);
  $('#tags').append(e);
  setTimeout(() => e.remove(), 1400);
}
function renderReel(now) {
  const box = $('#reel');
  const fish = F.s === 'reel' ? F.fish : null;
  box.hidden = !fish;
  if (!fish) {
    keysR.reel = '';
    return;
  }
  const i = mySlot();
  const x = Math.max(160, Math.min(G.W - 160, slotX(i)));
  const tf = `translate(${Math.round(x - 152)}px, ${Math.round(G.HZ - (S.ev ? 64 : 100))}px)`;
  if (box.style.transform !== tf) box.style.transform = tf;
  const fz = F.frozen > 0;
  const ink = now < (F.inkUntil || 0);
  const warn = !!F.biteAt;
  box.classList.toggle('frozen', fz);
  box.classList.toggle('ink', ink);
  box.classList.toggle('warn', warn);
  const key = `${I.lang}|${fish.leg ? 1 : 0}|${fish.z0.toFixed(2)}|${fish.z1.toFixed(2)}|${fz ? F.frozen : ''}|${ink}|${warn}`;
  if (keysR.reel !== key) {
    keysR.reel = key;
    const f = PF.BY_ID[fish.id];
    $('#reel-t').textContent = fz ? tr('reel.frozen', { n: F.frozen }) : warn ? tr('sk.bite') : ink ? tr('reel.ink') : now < (F.quakeUntil || 0) ? tr('reel.quake') : now < (F.coilUntil || 0) ? tr('reel.coil') : now < (F.revUntil || 0) ? tr('reel.reverse') : now < (F.rollUntil || 0) ? tr('reel.roll') : F.roarAt && F.roarAt.length ? tr('reel.roar') : now < (F.diveUntil || 0) ? tr('reel.dive') : now < (F.holeUntil || 0) ? tr('reel.hole') : fish.oz ? tr('reel.whirl') : fish.boss ? tr('reel.boss', { f: nm(f.n) }) : fish.leg ? tr('reel.legend', { f: nm(f.n) }) : fish.str > 1.65 ? tr('reel.huge') : fish.str > 1.2 ? tr('reel.heavy') : fish.str > 0.8 ? tr('reel.mid') : tr('reel.light');
    $('#g-slack').style.width = `${(fish.z0 * 100).toFixed(1)}%`;
    $('#g-ok').style.width = `${((fish.z1 - fish.z0) * 100).toFixed(1)}%`;
    $('#g-snap').style.width = `${((1 - fish.z1) * 100).toFixed(1)}%`;
    $('#rb-l').textContent = tr('reel.slack');
    $('#rb-m').textContent = tr('reel.hold');
    $('#rb-r').textContent = tr('reel.snap');
    $('#stam-l').textContent = fish.leg ? tr('reel.pool') : tr('reel.stam');
  }
  const mk = `${(Math.min(1, fish.T) * 100).toFixed(1)}%`;
  const mark = $('#g-mark');
  if (mark.style.left !== mk) mark.style.left = mk;
  mark.classList.toggle('red', fish.T > fish.z1 || fish.T < fish.z0);
  let st = fish.leg ? (S.ev ? S.ev.pool / S.ev.max : 0) : Math.max(0, fish.stam) / fish.max;
  const sw = `${(Math.max(0, Math.min(1, st)) * 100).toFixed(1)}%`;
  const bar = $('#stam-b');
  if (bar.style.width !== sw) bar.style.width = sw;
  const vs = $('#reel-vs');
  if (fish.leg && S.ev) {
    const hk = S.ev.hk || {};
    const tot = Object.values(hk).reduce((a, b) => a + b, 0);
    const mine = hk[ss.me.id] || 0;
    const rivals = onLine(S.ev).filter(id => id !== ss.me.id).length;
    const left = Math.round((S.ev.pool / S.ev.max) * 100);
    const txt = rivals ? tr('reel.vs', { p: tot ? Math.round((mine / tot) * 100) : 0, n: rivals, h: left }) : tr('reel.solo', { h: left });
    if (vs.textContent !== txt) vs.textContent = txt;
  } else if (vs.textContent) vs.textContent = '';
}
function renderHint() {
  const box = $('#hint');
  let k = '';
  if (!hostId || mySlot() < 0) k = 'hint.wait';
  else if (F.s === 'idle') k = coarse ? 'hint.idleT' : 'hint.idle';
  else if (F.s === 'aim') k = 'hint.aim';
  else if (F.s === 'wait' || F.s === 'fly') k = 'hint.wait2';
  else if (F.s === 'bite') k = 'hint.bite';
  else if (F.s === 'reel') k = 'hint.reel';
  const key = `${k}|${I.lang}`;
  if (keysR.hint === key) return;
  keysR.hint = key;
  box.hidden = !k;
  box.classList.toggle('hot', F.s === 'bite');
  if (k) box.textContent = tr(k);
}

// ---------------------------------------------------------------- catch card
let cardTimer = 0;
function showCard(o) {
  const box = $('#card');
  clearTimeout(cardTimer);
  box.replaceChildren();
  box.className = '';
  if (o.f) {
    const f = PF.BY_ID[o.f];
    box.style.setProperty('--rc', PF.RARITY[f.r].col);
    box.classList.add(`r${f.r}`);
    const c = el('canvas');
    c.width = 440;
    c.height = 232;
    cardFish(c, f, o.mu);
    const tags = el('div', 'ctags');
    if (o.mu) tags.append(el('span', 'mut', `${PF.MUT[o.mu].icon} ${tr('card.mut', { x: PF.mutX(f, o.mu) })}`));
    if (o.assist) tags.append(el('span', 'new', tr('card.assist')));
    else if (o.isNew) tags.append(el('span', 'new', tr('card.new')));
    if (o.rec) tags.append(el('span', 'best', o.rec === 'all' ? tr('card.recAll') : o.rec === 'map' ? tr('card.recMap', { m: tr(`map.${o.m}`) }) : tr('card.recVal')));
    else if (o.best) tags.append(el('span', 'best', tr('card.best')));
    box.append(tags, c, el('div', 'cname', nm(PF.mutName(f, o.mu))), el('div', 'crar', `${'★'.repeat(f.r)} ${nm(PF.R_NAME[f.r])}`));
    const row = el('div', 'crow');
    row.append(el('b', 'kg', `${fmtKg(o.kg)} kg`), el('span', 'coins', `+${o.coins} 🪙`));
    box.append(row);
    if (o.isNew) box.append(el('div', 'cnote', tr('card.double')));
    if (o.sell) box.append(el('div', 'cnote', tr('card.sell', { n: o.sell })));
    if (!o.assist) box.append(bragBtn('bragb', `📣 ${tr('brag.btn')}`, () => bragFish(o.f, o.kg, o.rec ? 'rec' : o.isNew ? 'new' : o.best ? 'best' : '', o.mu)));
    if (o.bait && PF.BAIT[o.bait]) box.lastChild.before(el('div', 'cnote bait', tr('card.bait', { b: `${PF.BAIT[o.bait].icon} ${nm(PF.BAIT[o.bait].n)}` })));
  } else {
    const j = o.j === 'gift' ? PF.giftOf(S.tet) : PF.JUNK.find(x => x.id === o.j) || PF.JUNK[0];
    box.classList.add('junk');
    box.append(el('div', 'cicon', j.icon), el('div', 'cname', nm(j.n)));
    if (o.coins) box.append(el('div', 'crow', `+${o.coins} 🪙`));
    else box.append(el('div', 'cnote', tr('card.junk')));
  }
  box.hidden = false;
  // a catch worth showing off stays a little longer, so there is time to reach the button
  cardTimer = setTimeout(() => (box.hidden = true), o.f && (PF.BY_ID[o.f].r >= 3 || o.rec || o.isNew || o.mu) ? 4200 : 2600);
}

// ---------------------------------------------------------------- render (DOM outside the canvas)
const keysR = {};
let helpOpen = false;
let bookOpen = false;
let shopOpen = false;
let bookTab = 0; // 0 = every rarity, 1-6, 'mut' or 'rec'
let bookMap = 'lake';
function setText(node, text) {
  if (node && node.textContent !== text) node.textContent = text;
}
// the species record: the heaviest of each fish seen in any room you played (kept in your save)
function noteSpRec(f, u, kg) {
  if (!PF.BY_ID[f] || !(kg > 0) || !u) return false;
  const r = SAVE.wr[f];
  if (r && r.kg >= kg) return false;
  SAVE.wr[f] = { u: String(u), kg, d: new Date().toISOString().slice(0, 10) };
  return true;
}
let feedSeen = 0;
function noteFeed() {
  // a new host restarts the numbering
  if (S.feed && S.feed[0] && S.feed[0].u < feedSeen) feedSeen = 0;
  let changed = false;
  for (const e of S.feed || []) {
    if (e.u <= feedSeen || !e.f || !e.kg || e.id === ss.me.id) continue;
    if (noteSpRec(e.f, e.id, e.kg)) changed = true;
  }
  feedSeen = (S.feed && S.feed[0] && S.feed[0].u) || feedSeen;
  if (changed) save();
}
function render() {
  noteFeed();
  document.documentElement.lang = I.lang;
  setText($('#lang-btn'), I.lang === 'vi' ? 'VI' : 'EN');
  renderChips();
  renderSide();
  renderBanner();
  syncLook();
}
const WX_ICON = { clear: '☀️', snow: '❄️', rain: '🌧', storm: '⛈', fog: '🌫️', aurora: '🌌', meteor: '🌠', rainbow: '🌈', firefly: '💫', wind: '🍃', lantern: '🪔', petals: '🌸', bloom: '🌼', firework: '🎆', sand: '🏜️', stardust: '✨' };
const MAP_ICON = { lake: '🏔️', sea: '🏝️', halong: '⛵', mekong: '🛶', phuquoc: '🦑', hoian: '🏮', amazon: '🌴', fuji: '🗻', xuan: '🌼', nile: '🐊', ness: '🦕', ngan: '🌌' };
PFWorlds.ids.forEach(m => (MAP_ICON[m] = PFWorlds.maps[m].icon));
let mapOpen = false;
// the maps in groups, for the picker and the book; the map packs go on the world tour
const MAP_GROUP = { halong: 'vn', mekong: 'vn', phuquoc: 'vn', hoian: 'vn', lake: 'fun', sea: 'fun', xuan: 'fun', ngan: 'fun', fairy: 'fun' };
const mapGroups = () => ['fun', 'vn', 'world'].map(g => [g, PF.MAPS.filter(m => (MAP_GROUP[m] || 'world') === g)]);
// species caught and listed, for every map in one pass
function mapTally() {
  const t = {};
  PF.MAPS.forEach(m => (t[m] = { got: 0, n: 0 }));
  inBook().forEach(f => {
    const o = t[PF.mapOf(f)];
    if (!o) return;
    o.n++;
    if (SAVE.book[f.id]) o.got++;
  });
  return t;
}
const bar = (got, n) => {
  const b = el('span', 'bar');
  const i = el('i');
  i.style.width = `${n ? (got / n) * 100 : 0}%`;
  b.append(i);
  return b;
};
// jobs that paint, a few milliseconds of them per frame, so opening a panel never waits for its pictures
const paintQ = [];
let painting = 0;
function paintSoon(c, job) {
  paintQ.push([c, job]);
  if (!painting) painting = requestAnimationFrame(paintNext);
}
function paintNext() {
  const t0 = performance.now();
  painting = 0;
  while (paintQ.length && performance.now() - t0 < 5) {
    const [c, job] = paintQ.shift();
    if (!c.isConnected) continue;
    try {
      job(c);
    } catch (err) {
      /* a picture that can not be painted stays empty; the text says it all */
    }
  }
  if (paintQ.length) painting = requestAnimationFrame(paintNext);
}
// a small picture of a map by day, painted once and kept
const thumbs = {};
function mapThumb(m) {
  const c = el('canvas');
  c.width = 288;
  c.height = 130;
  const show = () => c.getContext('2d').drawImage(thumbs[m], 0, 0);
  if (thumbs[m]) show();
  else
    paintSoon(c, () => {
      if (!thumbs[m]) {
        const s = A.scene(720, 400, 0.4, { map: m, phase: 'day', wx: 'clear', moon: 0, noel: 0, tet: 0 }, true).c;
        const t = A.mkCanvas(288, 130); // the part above the dock
        t.getContext('2d').drawImage(s, 0, 0, 288, 130, 0, 0, 288, 130);
        thumbs[m] = t;
      }
      show();
    });
  return c;
}
// groups of map tiles. o: { on (the marked map), here (its label), off(m) = why it can not be picked, pick(m) }
function mapTiles(o) {
  const tally = mapTally();
  const box = el('div', 'mapsec');
  mapGroups().forEach(([g, maps]) => {
    if (!maps.length) return;
    box.append(el('h3', null, tr(`map.g.${g}`)));
    const grid = el('div', 'mpgrid');
    maps.forEach(m => {
      const { got, n } = tally[m];
      const off = o.off(m);
      const on = m === o.on;
      const b = el('button', `mp${on ? ' on' : ''}${off && !on ? ' off' : ''}`);
      b.type = 'button';
      b.dataset.fk = `mp:${m}`;
      b.title = tr(`map.${m}.d`);
      const th = el('span', 'th');
      th.append(mapThumb(m));
      if (on) th.append(el('span', 'tagm', o.here));
      else if (!mapOk(m)) th.append(el('span', 'tagm lock', `🔒 ${tr('map.soon')}`));
      const full = SAVE.sets[m] || (n && got >= n);
      const pr = el('span', 'mpp');
      pr.append(bar(got, n), el('span', 'num', `${full ? '✅ ' : ''}${got}/${n}`));
      b.append(th, el('b', null, `${MAP_ICON[m]} ${tr(`map.${m}`)}`), pr);
      b.setAttribute('aria-label', [tr(`map.${m}`), tr('map.got', { n: got, m: n }), on ? o.here : off].filter(Boolean).join('. '));
      if (on) b.setAttribute('aria-current', 'true');
      if (off) b.setAttribute('aria-disabled', 'true');
      b.onclick = e => {
        e.stopPropagation();
        SFX.click();
        if (off && !on) return K.toast(off, 'bad');
        o.pick(m);
      };
      grid.append(b);
    });
    box.append(grid);
  });
  return box;
}
// the map picker: a panel under the map chip
let mapKey = '';
let mapTimer = 0;
const evBusy = () => !!(S.ev && !S.ev.win && !S.ev.gone);
function closeMaps() {
  mapOpen = false;
  renderMaps();
}
function renderMaps() {
  const box = $('#maps');
  const chip = $('#map-btn');
  const fresh = box.hidden;
  if (!mapOpen) {
    clearInterval(mapTimer);
    mapTimer = 0;
    if (fresh) return;
    const back = box.contains(document.activeElement);
    box.hidden = true;
    box.replaceChildren();
    if (back && chip) chip.focus({ preventScroll: true });
    return;
  }
  const busy = evBusy();
  mapKey = `${I.lang}|${S.map}|${busy}`;
  const old = box.querySelector('.mpbody');
  const top = old ? old.scrollTop : 0;
  const at = box.contains(document.activeElement) && document.activeElement.dataset.fk;
  uiZoom();
  const head = el('div', 'mp-h');
  const x = el('button', 'xbtn', '✕');
  x.type = 'button';
  x.setAttribute('aria-label', tr('map.close'));
  x.onclick = closeMaps;
  const h = el('div', 'mp-t');
  h.append(el('h2', null, `🗺️ ${tr('map.title')}`), el('p', null, tr('map.note')));
  head.append(h, x);
  const body = el('div', 'mpbody');
  body.append(
    mapTiles({
      on: S.map,
      here: `📍 ${tr('map.here')}`,
      off: m => (!mapOk(m) ? tr('map.locked', { m: tr(`map.${m}`), d: tr('map.soon') }) : busy ? tr('map.busy') : ''),
      pick(m) {
        closeMaps();
        if (m === S.map) return;
        const from = S.map;
        toOwner({ t: 'MAP', m });
        // the host lets the room move only every 20 s and says nothing when it is too soon
        setTimeout(() => S.map === from && K.toast(tr(evBusy() ? 'map.busy' : 'map.wait'), 'bad'), 1500);
      },
    })
  );
  box.replaceChildren(head);
  if (busy) {
    const n = el('div', 'note', `⚠ ${tr('map.busy')}`);
    n.setAttribute('role', 'status');
    box.append(n);
  }
  box.append(body);
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-label', tr('map.title'));
  box.hidden = false;
  body.scrollTop = top;
  const go = box.querySelector(`[data-fk="${fresh ? `mp:${S.map}` : at}"]`);
  if (fresh && go) go.scrollIntoView({ block: 'nearest' });
  if (go) go.focus({ preventScroll: true });
  // the room can move, and a legend can surface or leave, while the panel is open
  if (!mapTimer) mapTimer = setInterval(() => (!mapOpen || mapKey !== `${I.lang}|${S.map}|${evBusy()}`) && renderMaps(), 400);
}
// the stage shrinks to fit a small frame; the picker and the book grow back by as much, so their text and buttons keep
// their real size
function uiZoom() {
  const z = Math.max(1, 1 / stageScale);
  ['#maps', '#book'].forEach(q => {
    $(q).style.zoom = z;
    $(q).style.setProperty('--z', z);
  });
}
window.addEventListener('resize', () => requestAnimationFrame(uiZoom));
// arrows move between the tiles or the tabs next to each other
function arrowTo(e) {
  const at = e.target.closest('.mp, .tabs button');
  if (!at || !/^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(e.key)) return false;
  const all = [...(at.matches('.mp') ? at.closest('.mapsec') : at.closest('.tabs')).querySelectorAll('button')];
  const i = all.indexOf(at);
  let to = null;
  if (e.key === 'ArrowLeft') to = all[i - 1];
  else if (e.key === 'ArrowRight') to = all[i + 1];
  else if (e.key === 'Home') to = all[0];
  else if (e.key === 'End') to = all[all.length - 1];
  else {
    const mid = b => {
      const r = b.getBoundingClientRect();
      return [r.left + r.width / 2, r.top + r.height / 2];
    };
    const [x0, y0] = mid(at);
    const d = e.key === 'ArrowDown' ? 1 : -1;
    let best = 1e9;
    all.forEach(b => {
      const [x, y] = mid(b);
      const dy = (y - y0) * d;
      if (dy < 6) return;
      const v = dy * 20 + Math.abs(x - x0);
      if (v < best) [best, to] = [v, b];
    });
  }
  e.preventDefault();
  if (to) {
    to.focus({ preventScroll: true });
    to.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
  return true;
}
// keys inside an open panel stay there: Enter and Space press the focused button (not the fishing rod), Tab goes round
['#maps', '#book'].forEach(q => {
  const box = $(q);
  box.addEventListener('keydown', e => {
    if (e.key === 'Escape') return;
    e.stopPropagation();
    if (arrowTo(e) || e.key !== 'Tab') return;
    const all = [...box.querySelectorAll('button:not(:disabled), input, textarea, a[href]')].filter(b => b.offsetParent);
    const end = e.shiftKey ? all[0] : all[all.length - 1];
    if (document.activeElement !== end && box.contains(document.activeElement)) return;
    e.preventDefault();
    if (all.length) (e.shiftKey ? all[all.length - 1] : all[0]).focus();
  });
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && mapOpen) {
    e.stopPropagation();
    closeMaps();
  } else if (e.key === 'Enter' && e.target.matches && e.target.matches('#map-btn:focus-visible, #book-btn:focus-visible')) e.stopPropagation(); // Enter opens, instead of casting
});
const PH_ICON = { dawn: '🌅', day: '☀️', dusk: '🌇', night: '🌙' };
function renderChips() {
  const w = lastW || world();
  const key = `${I.lang}|${w.map}|${w.phase}|${w.wx}|${w.noel}|${w.tet}|${w.moon}`;
  if (keysR.chips === key) return;
  keysR.chips = key;
  const box = $('#chips');
  box.replaceChildren();
  const mb = el('button', 'chip map', `${MAP_ICON[w.map]} `);
  mb.append(el('span', 'mn', `${tr(`map.${w.map}`)} `), document.createTextNode('▾'));
  mb.title = tr(`map.${w.map}`);
  mb.type = 'button';
  mb.id = 'map-btn';
  mb.onclick = e => {
    e.stopPropagation();
    SFX.click();
    mapOpen = !mapOpen;
    renderMaps();
  };
  box.append(mb);
  if (w.noel) box.append(el('span', 'chip noel', `🎄 ${tr('chip.noel')}`));
  if (w.tet) box.append(el('span', 'chip tet', `🧧 ${tr('chip.tets')}`));
  box.append(el('span', 'chip', `${w.wx === 'clear' ? (w.phase === 'night' ? '✨' : WX_ICON.clear) : WX_ICON[w.wx]} ${tr(`wx.${w.wx}`)}`));
  const tm = el('span', 'chip');
  tm.id = 'clock';
  box.append(tm);
  updateClocks(true);
}
function updateClocks(force) {
  const w = lastW || world();
  const hh = Math.floor(w.hour);
  const mm = Math.floor((w.hour - hh) * 60 / 10) * 10;
  const full = w.phase === 'night' && w.moon;
  // portrait has room for signs only
  const day = mode === 'port' ? `${PH_ICON[w.phase]}${full ? '🌕' : ''}` : `${PH_ICON[w.phase]} ${tr(`ph.${w.phase}`)}${full ? ` · ${tr('moon')}` : ''} ·`;
  const txt = `${day} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  const c = $('#clock');
  if (c && (force || c.textContent !== txt)) c.textContent = txt;
  const b = $('#ban-t');
  if (b && D.evEnd) {
    const s = Math.max(0, Math.ceil((D.evEnd - Date.now()) / 1000));
    setText(b, `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
  }
}
function renderSide() {
  // event strip
  const noel = S.noel || 0;
  const tet = S.tet || 0;
  const ekey = `${I.lang}|${noel}|${tet}`;
  if (keysR.ev !== ekey) {
    keysR.ev = ekey;
    const ev = $('#evstrip');
    ev.hidden = !noel && !tet;
    ev.classList.toggle('tet', !!tet);
    if (tet) {
      const d = PF.tetIn(new Date());
      const box = el('div');
      box.append(document.createTextNode(tet === 2 || !(d > 1) ? tr('ev.newyear') : tr('ev.tetdays', { n: d })), el('small', null, tr('ev.tetsub')));
      ev.replaceChildren(el('span', 'evi', '🧧'), box);
    } else if (noel) {
      const now = new Date();
      const days = now.getMonth() === 11 ? 32 - now.getDate() : 1;
      ev.replaceChildren(el('span', 'evi', '🎁'));
      const d = el('div');
      d.append(document.createTextNode(noel === 2 ? tr('ev.xmas') : tr('ev.days', { n: days })), el('small', null, tr('ev.sub')));
      ev.append(d);
    }
  }
  // my card
  const rod = myRod();
  const bait = PF.BAIT[myBait()];
  const bOn = PF.baitActive(bait, world());
  const mkey = `${I.lang}|${SAVE.c}|${rod.id}|${bait.id}|${baitLeft(bait.id)}|${bOn}|${SAVE.pr.n}|${bookCount()}|${SAVE.ttl}|${featReady}`;
  if (keysR.me !== mkey) {
    keysR.me = mkey;
    renderMyTitle();
    setText($('#coins'), `🪙 ${moneyShort(SAVE.c)}`);
    $('#coins').title = `🪙 ${money(SAVE.c)}`;
    const r = $('#rod-slot');
    const pow = { p: Math.round(rod.pow * 100) };
    sideRow(r, '🎣', nm(rod.n), el('span', 'se num', tr('slot.pow', pow)));
    r.title = `${nm(rod.n)} · ${tr('slot.rod', pow)}`;
    const b = $('#bait-slot');
    const left = bait.id === 'giun' ? '' : `×${moneyShort(baitLeft(bait.id), 1e6)}`;
    sideRow(b, bait.icon, nm(bait.n), el('span', 'se num', `${bOn ? '⚡ ' : ''}${left || '⇄'}`));
    b.title = `${nm(bait.n)} ${left} · ${bOn ? `${tr('slot.baitOn')} · ` : ''}${tr('slot.bait')}`;
    b.classList.toggle('hot', bOn);
    const t = document.createDocumentFragment();
    t.append(el('b', 'num', moneyShort(SAVE.pr.n, 1e7)), el('span', 'u', ` ${tr('side.fish')}`));
    const go = bragBtn('bragb', `📣 ${tr('brag.short')}`, bragCount);
    go.disabled = !SAVE.pr.n;
    sideRow($('#tally'), '🐟', t, go);
    $('#tally .tl').title = `${money(SAVE.pr.n)} ${tr('brag.fish')}`;
  }
  setText($('#rec-t'), `${tr('side.rec')} ${MAP_ICON[S.map] || ''}`);
  setText($('#feed-t'), tr('side.feed'));
  setText($('#book-btn'), `📖 ${tr('side.book')}`);
  $('#book-btn').title = `${tr('side.book')} ${bookCount()}/${inBook().length}`;
  setText($('#shop-btn'), `🛒 ${tr('side.shop')}`);
  // records: one row per entry (keyed), so name frames never reload
  if (keysR.recLang !== I.lang) {
    keysR.recLang = I.lang;
    $('#recs').replaceChildren();
    $('#recs').__keyed = null;
    $('#feed').replaceChildren();
    $('#feed').__keyed = null;
  }
  const recs = S.rec || [];
  K.keyed(
    $('#recs'),
    recs.map(r => String(r.u)),
    u => {
      const r = recs.find(x => String(x.u) === u);
      const f = PF.BY_ID[r.f];
      const row = el('div', `rec${r.id === ss.me.id ? ' mine' : ''}`);
      const who = el('span', 'who');
      who.append(nameNode(r.id, 13));
      const what = el('span', 'what');
      const dot = el('i', 'dot');
      dot.style.background = dot.style.color = f ? PF.RARITY[f.r].col : '#fff';
      what.append(dot, document.createTextNode(f ? `${r.mu ? `${PF.MUT[r.mu].icon} ` : ''}${nm(PF.mutName(f, r.mu))}` : ''));
      row.append(el('span', 'i'), who, what, el('span', 'kg', fmtKg(r.kg)));
      row.title = f ? `${nm(PF.mutName(f, r.mu))} · ${fmtKg(r.kg)} kg` : '';
      return row;
    },
    (row, u, i) => {
      setText(row.firstChild, String(i + 1));
      row.classList.toggle('top', i === 0);
    }
  );
  K.tail($('#recs'), 'empty').textContent = recs.length ? '' : tr('side.recNone');
  const feed = S.feed || [];
  K.keyed(
    $('#feed'),
    feed.map(r => String(r.u)),
    u => {
      const r = feed.find(x => String(x.u) === u);
      const row = el('div', 'fr');
      const who = el('span', 'who');
      who.append(nameNode(r.id, 12.5));
      const f = PF.BY_ID[r.f];
      let what;
      if (f) {
        what = el('span', 'what');
        const dot = el('i', 'dot');
        dot.style.background = dot.style.color = PF.RARITY[f.r].col;
        what.append(dot, document.createTextNode(`${r.mu ? `${PF.MUT[r.mu].icon} ` : ''}${nm(PF.mutName(f, r.mu))}`));
      } else {
        const j = r.j === 'gift' ? PF.giftOf(S.tet) : PF.JUNK.find(x => x.id === r.j);
        what = el('span', 'what', j ? `${j.icon} ${nm(j.n)}` : '');
      }
      row.append(who, what);
      if (f) row.append(el('span', 'kg', fmtKg(r.kg)));
      row.title = f ? `${nm(PF.mutName(f, r.mu))} · ${fmtKg(r.kg)} kg` : what.textContent;
      return row;
    },
    // the panel shows the newest few: 3, or 1 in portrait (style.css)
    (row, u, i) => {
      row.classList.toggle('older', i > 0);
      row.classList.toggle('old', i > 2);
    }
  );
  K.tail($('#feed'), 'empty').textContent = feed.length ? '' : tr('side.feedNone');
}
function renderBanner() {
  const box = $('#banner');
  const ev = S.ev;
  box.hidden = !ev;
  if (!ev) {
    keysR.banner = '';
    return;
  }
  const f0 = PF.BY_ID[ev.k];
  const f = { ...f0, n: PF.mutName(f0, ev.mu) };
  const n = ev.hk ? onLine(ev).length : 0;
  const key = `${I.lang}|${ev.n}|${ev.win}|${ev.gone}|${n}`;
  if (keysR.banner === key) return bossHp(ev);
  keysR.banner = key;
  box.className = `${ev.boss ? 'boss ' : ''}${ev.win ? 'won' : ev.gone ? 'gone' : ''}`;
  box.replaceChildren();
  if (ev.win) {
    box.append(el('div', 'b1', ev.boss ? `⚔ ${tr('ban.bossWon')}` : `🏆 ${tr('ban.won')}`));
    const b2 = el('div', 'b2');
    const who = el('span', 'bwho');
    who.append(nameNode(ev.win, 15, '#4a2a08', 'right'));
    b2.append(who, document.createTextNode(` ${tr('ban.got', { f: nm(f.n), kg: fmtKg(ev.kg) })}`));
    box.append(b2);
    if (ev.k === 'santa' || ev.k === 'thantai') box.append(el('div', 'b3', tr(`ban.${ev.k}`)));
    if (ev.boss && Object.keys(ev.hk).length > 1) box.append(el('div', 'b3', tr('ban.bossTeam', { n: Object.keys(ev.hk).length })));
  } else if (ev.gone) {
    box.append(el('div', 'b2', tr('ban.gone', { f: nm(f.n) })));
  } else if (ev.boss) {
    box.append(el('div', 'b1', `⚠ ${tr('ban.boss')} ⚠`));
    const b2 = el('div', 'b2');
    b2.append(document.createTextNode(`${nm(f.n)} · ${tr('ban.left')} `), el('span', 'num', ''));
    b2.lastChild.id = 'ban-t';
    const hp = el('div', 'hp');
    const hb = el('i');
    hb.id = 'ban-hp';
    hp.append(hb);
    box.append(b2, hp, el('div', 'b3', n ? tr('ban.fight', { n }) : tr('ban.bossCast')));
  } else {
    box.append(el('div', 'b1', `✦ ${tr('ban.title')} ✦`));
    const b2 = el('div', 'b2');
    b2.append(document.createTextNode(`${tr('ban.where', { f: nm(f.n) })} · ${tr('ban.left')} `), el('span', 'num', ''));
    b2.lastChild.id = 'ban-t';
    box.append(b2);
    const hint = f.c && f.c.bait ? tr('ban.bait', { b: nm(PF.BAIT[f.c.bait].n) }) : n ? tr('ban.fight', { n }) : tr('ban.cast');
    box.append(el('div', 'b3', hint));
  }
  bossHp(ev);
  updateClocks();
}
function bossHp(ev) {
  const hb = ev.boss && $('#ban-hp');
  if (!hb) return;
  const w = `${(Math.max(0, ev.pool / ev.max) * 100).toFixed(1)}%`;
  if (hb.style.width !== w) hb.style.width = w;
}

// ---------------------------------------------------------------- book
let bookShow = 'all'; // all | got | miss
let bookPick = false; // the page with all the maps
const RAR_ORDER = [6, 5, 4, 3, 2, 1];
// where a fish ends up when it is painted at length 1: the picture is then made to fill its card and is never cut off
const fishBox = {};
function boxOf(f) {
  if (fishBox[f.id]) return fishBox[f.id];
  const c = A.mkCanvas(240, 168);
  const x = c.getContext('2d', { willReadFrequently: true });
  A.fish(x, f.sp, 120, 84, 70, { sil: '#000000' });
  const d = x.getImageData(0, 0, 240, 168).data;
  let [x0, y0, x1, y1] = [240, 168, 0, 0];
  for (let y = 0; y < 168; y++)
    for (let i = 0; i < 240; i++)
      if (d[(y * 240 + i) * 4 + 3] > 40) {
        if (i < x0) x0 = i;
        if (i > x1) x1 = i;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
  if (x1 <= x0) [x0, y0, x1, y1] = [70, 60, 170, 108];
  return (fishBox[f.id] = { w: (x1 - x0 + 2) / 70, h: (y1 - y0 + 2) / 70, x: ((x0 + x1) / 2 - 120) / 70, y: ((y0 + y1) / 2 - 84) / 70 });
}
// the picture of a book card: as large as the card allows, at the screen's own resolution, with a light rim that keeps
// dark fish and silhouettes apart from the water
function bookPic(c, f, known) {
  const r = c.getBoundingClientRect();
  if (!r.width) return;
  c.width = Math.round(Math.min(900, Math.max(320, r.width * Math.max(1, window.devicePixelRatio || 1) * 1.05)));
  c.height = Math.round((c.width * r.height) / r.width);
  const H = 132;
  const k = c.height / H;
  const W = c.width / k;
  const b = boxOf(f);
  const L = Math.min((W - 22) / b.w, (H - 16) / b.h);
  const [px, py] = [W / 2 - b.x * L, H / 2 - b.y * L];
  const off = A.mkCanvas(c.width, c.height);
  const g = off.getContext('2d');
  g.scale(k, k);
  A.fish(g, f.sp, px, py, L, known ? {} : { sil: '#0b1130' });
  const x = c.getContext('2d');
  if (known && f.sp.aura) {
    x.globalAlpha = 0.6;
    x.drawImage(A.glow(f.sp.aura, 64), (W / 2 - L * 0.7) * k, (H / 2 - L * 0.55) * k, L * 1.4 * k, L * 1.1 * k);
    x.globalAlpha = 1;
  }
  x.shadowColor = known ? 'rgba(240,248,255,.75)' : 'rgba(214,236,255,.9)';
  x.shadowBlur = (known ? 2.2 : 3) * k;
  x.drawImage(off, 0, 0);
}
let bookEye = null; // paints a card's picture when it comes near the screen
function bookCards(root) {
  const w = world();
  const here = bookMap === S.map;
  const list = inBook().filter(f => PF.mapOf(f) === bookMap && (!bookTab || f.r === bookTab) && (bookShow === 'all' || !!SAVE.book[f.id] === (bookShow === 'got')));
  const box = el('div', 'grid');
  if (!list.length) {
    box.append(el('p', 'none', tr(bookShow === 'got' ? 'book.none.got' : 'book.none.miss')));
    return box;
  }
  bookEye = new IntersectionObserver(
    es =>
      es.forEach(e => {
        if (!e.isIntersecting) return;
        e.target.__io.unobserve(e.target);
        paintSoon(e.target, e.target.__paint);
      }),
    { root, rootMargin: '160px 0px' }
  );
  RAR_ORDER.forEach(r => {
    list.forEach(f => f.r === r && box.append(bookCard(f, w, here)));
  });
  return box;
}
function bookCard(f, w, here) {
  const mine = SAVE.book[f.id];
  const d = el('div', `fc${f.noel ? ' noel' : f.tet ? ' tet' : ''}${mine ? '' : ' locked'}`);
  d.style.setProperty('--rc', PF.RARITY[f.r].col);
  const pic = el('div', 'pic');
  const c = el('canvas');
  c.setAttribute('role', 'img');
  c.setAttribute('aria-label', nm(f.n));
  // legends and monsters are shown before they are caught, so that everybody knows what to look for
  c.__paint = () => bookPic(c, f, mine || f.r >= 5);
  c.__io = bookEye;
  bookEye.observe(c);
  pic.append(c);
  const tags = el('div', 'ptags');
  if (f.noel) tags.append(el('span', 'rib', `🎄 ${tr('book.noel')}`));
  if (f.tet) tags.append(el('span', 'rib', `🧧 ${tr('book.tet')}`));
  const fought = SAVE.fought[f.id];
  tags.append(el('span', `st ${mine ? 'ok' : fought ? 'fought' : 'no'}`, mine ? `✓ ×${mine.n}` : fought ? tr('book.fought', { n: fought }) : tr('book.not')));
  if (mine) tags.append(bragBtn('bragb mini', '📣', () => bragFish(f.id, mine.b, 'best')));
  d.append(pic, tags);
  const name = el('div', 'nm', nm(f.n));
  const stars = el('span', 'stars', '★'.repeat(f.r));
  stars.title = nm(PF.R_NAME[f.r]);
  name.append(' ', stars);
  d.append(name);
  // the mutants of this species you have landed
  const mu = mine && mine.mu ? Object.keys(PF.MUT).filter(m => mine.mu[m] > 0) : [];
  if (mu.length) {
    const row = el('div', 'muts');
    mu.forEach(m => {
      const b = el('span', 'mut', `${PF.MUT[m].icon} ×${mine.mu[m]}`);
      b.title = `${nm(PF.mutName(f, m))} ×${mine.mu[m]}`;
      b.setAttribute('aria-label', b.title);
      row.append(b);
    });
    d.append(row);
  }
  // still missing: say what it waits for, and whether that is now
  if (!mine) {
    const now = here && f.r < 6 && (f.r === 5 ? PF.legends(w).includes(f) : PF.fits(f, w, myBait()));
    d.append(el('div', `need${now ? ' now' : ''}`, now ? `✓ ${tr(f.r === 5 ? 'book.nowLeg' : 'book.now')}` : tr('book.need')));
  }
  const cond = el('div', 'cond');
  condChips(f).forEach(t => cond.append(el('span', null, t)));
  d.append(cond);
  if (f.r === 5) d.append(el('div', 'perk', `✦ ${tr(`perk.${f.id}`)}`));
  else if (f.r === 6) d.append(el('div', 'perk', `⚔ ${tr(`sk.${f.sk}.d`)}`));
  const meta = el('div', 'meta');
  meta.append(el('span', null, `${tr('book.kg')} ${f.w[0]}–${f.w[1]} kg`), el('span', null, mine ? `🏆 ${fmtKg(mine.b)} kg` : `🪙 ${PF.R_PRICE[f.r]}+`));
  d.append(meta);
  // records for this species: yours (lightest, first catch) and the heaviest anyone landed in your rooms
  const rc = el('div', 'sprec');
  if (mine) {
    const when = mine.d ? ` · ${tr('book.first')} ${fmtDate(mine.d)}` : '';
    rc.append(el('div', null, `${tr('book.small')} ${fmtKg(mine.s != null ? mine.s : mine.b)} kg${when}`));
  }
  const wr = SAVE.wr[f.id] && (!mine || SAVE.wr[f.id].kg > mine.b) ? SAVE.wr[f.id] : null;
  if (mine && !wr) rc.append(el('div', 'you', `👑 ${tr('book.youHold')}`));
  else if (wr) {
    const row = el('div', 'wr');
    row.append(document.createTextNode(`👑 ${fmtKg(wr.kg)} kg · `), nameNode(wr.u, 12, '#ffd27a'));
    rc.append(row);
  }
  if (rc.childNodes.length) d.append(rc);
  return d;
}
// the page about weather mutations: what they are, which weather makes them, how many you landed
function mutView() {
  const box = el('div', 'prs mutv');
  box.append(el('p', 'lead', tr('book.mut.how')));
  const sum = {};
  Object.values(SAVE.book).forEach(b => Object.keys((b && b.mu) || {}).forEach(m => (sum[m] = (sum[m] || 0) + b.mu[m])));
  Object.keys(PF.MUT).forEach(m => {
    const M = PF.MUT[m];
    const row = el('div', 'pr');
    const mid = el('span', 'pl');
    mid.append(el('b', null, nm(M.n)), el('small', null, M.wx.map(k => `${WX_ICON[k]} ${tr(`wx.${k}`)}`).join(' · ')));
    row.append(el('span', 'pi', M.icon), mid, el('span', 'mx', `🪙 ×${M.x}`), el('b', 'pv', tr('book.mut.got', { n: sum[m] || 0 })));
    box.append(row);
  });
  return box;
}
function condChips(f) {
  const c = f.c;
  if (!c) return f.r === 6 ? [`⚔ ${tr('cond.boss')}`] : [tr('cond.any')];
  const out = [];
  const one = x => {
    if (x.noel === 2) out.push(`🎄 ${tr('cond.xmas')}`);
    else if (x.noel) out.push(`🎄 ${tr('chip.noel')}`);
    if (x.tet) out.push(`🧧 ${tr('chip.tet')}`);
    if (x.ph) out.push(x.ph.map(p => `${PH_ICON[p]} ${tr(`ph.${p}`)}`).join(' / '));
    if (x.moon) out.push(`🌕 ${tr('moon')}`);
    if (x.wx) out.push(x.wx.map(p => `${WX_ICON[p]} ${tr(`wx.${p}`)}`).join(' / '));
    if (x.bait) out.push(`${PF.BAIT[x.bait].icon} ${nm(PF.BAIT[x.bait].n)}`);
  };
  one(c);
  if (c.or) {
    const n = out.length;
    one(c.or);
    if (out.length > n) out[n] = `${tr('cond.or')} ${out[n]}`;
  }
  if (f.r === 5) out.push(`✦ ${tr('cond.event')}`);
  return out;
}
// Shop, book and achievements keep one size, whatever the tab holds: the head and the tabs stay, only .pbody scrolls
// (its scrollbar has its place reserved). The same page keeps its scroll place when it is drawn again.
function fixedPanel(panel, key, draw) {
  const old = panel.querySelector('.pbody');
  const top = old && old.dataset.k === key ? old.scrollTop : 0;
  const body = el('div', 'pbody');
  body.dataset.k = key;
  panel.replaceChildren(body);
  draw(body, (...x) => body.before(...x));
  body.scrollTop = top;
}
// what the book lists: fish of an event that is over only for those who have them
const inBook = () => PF.FISH.filter(f => !PF.gone(f) || SAVE.book[f.id]);
function renderBook() {
  const modal = $('#book');
  modal.hidden = !bookOpen;
  if (bookEye) bookEye.disconnect();
  if (!bookOpen) return;
  uiZoom();
  const panel = modal.querySelector('.panel');
  const at = panel.contains(document.activeElement) && document.activeElement.dataset.fk;
  fixedPanel(panel, bookPick ? 'maps' : `${bookMap}|${bookTab}|${bookShow}`, drawBook);
  const to = at && panel.querySelector(`[data-fk="${at}"]`);
  if (to) to.focus({ preventScroll: true });
}
function drawBook(body, top) {
  // one press on a button of the book: change what is shown, draw again
  const press = (b, key, on, go) => {
    b.type = 'button';
    b.dataset.fk = key;
    if (on != null) b.setAttribute('aria-pressed', String(on));
    b.onclick = () => {
      SFX.click();
      bookPick = false;
      go();
      renderBook();
    };
    return b;
  };
  const total = inBook().length;
  const head = el('div', 'bk-h');
  head.append(el('h2', null, `📖 ${tr('book.title')}`), el('span', 'cnt', tr('book.count', { n: bookCount(), m: total })), bar(bookCount(), total));
  const x = el('button', 'xbtn', '✕');
  x.type = 'button';
  x.setAttribute('aria-label', tr('map.close'));
  x.onclick = () => setBook(false);
  const pages = el('div', 'pgs');
  head.append(pages, x);
  // which map: one button that opens the page with all of them, and a step to either side
  const page = typeof bookTab === 'string'; // records or mutations: not about one map
  const order = mapGroups().flatMap(g => g[1]);
  const step = d => {
    bookMap = order[(order.indexOf(bookMap) + d + order.length) % order.length];
    if (page) bookTab = 0;
  };
  const inMap = inBook().filter(f => PF.mapOf(f) === bookMap);
  const caught = l => l.filter(f => SAVE.book[f.id]).length;
  const nav = el('div', 'tabs bk-nav');
  const prevB = press(el('button', 'tab step', '‹'), 'prev', null, () => step(-1));
  prevB.setAttribute('aria-label', tr('book.prev'));
  const nextB = press(el('button', 'tab step', '›'), 'next', null, () => step(1));
  nextB.setAttribute('aria-label', tr('book.next'));
  const was = bookPick;
  const mb = press(el('button', `tab bk-map${was ? ' on' : ''}`), 'map', null, () => (bookPick = !was));
  mb.setAttribute('aria-expanded', String(was));
  mb.title = tr('book.maps');
  mb.append(el('b', null, `${MAP_ICON[bookMap]} ${tr(`map.${bookMap}`)}`), el('span', 'num', `${caught(inMap)}/${inMap.length}`), el('span', 'car', was ? '▴' : '▾'));
  const inR = inMap.filter(f => page || !bookTab || f.r === bookTab);
  const nGot = caught(inR);
  const seg = el('div', 'seg');
  seg.setAttribute('role', 'group');
  [['all', inR.length], ['got', nGot], ['miss', inR.length - nGot]].forEach(([id, n]) => {
    const on = bookShow === id && !page && !was;
    const b = press(el('button', `tab${on ? ' on' : ''}`, tr(`book.f.${id}`)), `f:${id}`, on, () => {
      bookShow = id;
      if (page) bookTab = 0;
    });
    b.append(el('span', 'num', String(n)));
    seg.append(b);
  });
  nav.append(prevB, mb, nextB, seg);
  const tabs = el('div', 'tabs bk-rar');
  [0, ...RAR_ORDER].forEach(r => {
    const all = r ? inMap.filter(f => f.r === r) : inMap;
    const on = r === bookTab && !was;
    const b = press(el('button', `tab${on ? ' on' : ''}`), `r:${r}`, on, () => (bookTab = r));
    const name = r ? nm(PF.R_NAME[r]) : tr('book.anyR');
    if (r) {
      const dot = el('i', 'dot');
      dot.style.background = dot.style.color = PF.RARITY[r].col;
      b.append(dot);
    }
    // a narrow screen shows the stars instead of the name (style.css)
    b.append(el('span', `ln${r ? '' : ' keep'}`, name));
    if (r) b.append(el('span', 'sn', `${r}★`));
    b.append(el('span', 'num', `${caught(all)}/${all.length}`));
    b.title = name;
    b.setAttribute('aria-label', `${name} ${caught(all)}/${all.length}`);
    tabs.append(b);
  });
  [['mut', '✨', 'book.mut'], ['rec', '🏆', 'book.rec']].forEach(([id, ic, k]) => {
    const on = bookTab === id && !was;
    const b = press(el('button', `tab pg${on ? ' on' : ''}`, `${ic} `), `p:${id}`, on, () => (bookTab = id));
    b.append(el('span', 'ln keep', tr(k)));
    pages.append(b);
  });
  top(head, nav, tabs);
  body.tabIndex = -1;
  if (was) {
    body.append(
      mapTiles({
        on: bookMap,
        here: `📖 ${tr('book.open')}`,
        off: () => '',
        pick(m) {
          bookMap = m;
          bookPick = false;
          if (page) bookTab = 0;
          renderBook();
          $('#book .bk-map').focus({ preventScroll: true });
        },
      })
    );
    return;
  }
  body.append(bookTab === 'rec' ? recView() : bookTab === 'mut' ? mutView() : bookCards(body));
  if (PROG.rec.n >= 12) {
    const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
    if (rate) body.append(rate);
  }
}
const fmtDate = iso => {
  const [y, m, dd] = String(iso).split('-');
  return I.lang === 'vi' ? `${dd}/${m}/${y}` : `${m}/${dd}/${y}`;
};
// the personal records page of the book
function recView() {
  const pr = SAVE.pr;
  const box = el('div', 'prs');
  const line = (ic, label, val) => {
    const r = el('div', 'pr');
    r.append(el('span', 'pi', ic), el('span', 'pl', label), el('b', 'pv', val));
    box.append(r);
  };
  const fishTxt = o => (o && PF.BY_ID[o.f] ? `${nm(PF.BY_ID[o.f].n)} · ${fmtKg(o.kg)} kg` : '—');
  const num = n => n.toLocaleString(I.lang === 'vi' ? 'vi-VN' : 'en-US');
  line('🐋', tr('pr.top'), fishTxt(pr.top));
  line('💰', tr('pr.val'), pr.val && PF.BY_ID[pr.val.f] ? `${nm(PF.BY_ID[pr.val.f].n)} · +${num(pr.val.c)} 🪙` : '—');
  line('🎣', tr('pr.n'), num(pr.n));
  line('🪙', tr('pr.coins'), num(pr.coins));
  line('✦', tr('pr.leg'), num(pr.leg));
  line('📚', tr('pr.sets'), `${PF.MAPS.filter(m => SAVE.sets[m]).length}/${PF.MAPS.length}`);
  if (pr.n) box.append(bragBtn('bragb wide', `📣 ${tr('brag.count')}`, bragCount));
  box.append(el('h3', null, tr('pr.maps')));
  PF.MAPS.forEach(m => line(MAP_ICON[m], tr(`map.${m}`), fishTxt(pr.maps[m])));
  return box;
}
function setBook(on) {
  const was = bookOpen;
  const inside = $('#book').contains(document.activeElement);
  bookOpen = on;
  if (on) {
    setFeats(false);
    shopOpen = false;
    bookMap = S.map || 'lake';
    bookPick = false;
  }
  renderShop();
  renderBook();
  if (on && !was) $('#book .bk-map').focus({ preventScroll: true });
  else if (!on && was && inside) $('#book-btn').focus({ preventScroll: true });
}

// ---------------------------------------------------------------- shop
function renderShop() {
  const modal = $('#shop');
  modal.hidden = !shopOpen;
  if (!shopOpen) return;
  const panel = modal.querySelector('.panel');
  fixedPanel(panel, `${shopTab}|${shopTab === 'style' ? styleCat : ''}`, drawShop);
}
function drawShop(body, top) {
  const head = el('div', 'bk-h');
  head.append(el('h2', null, `🛒 ${tr('shop.title')}`), el('span', 'cnt coinbig', `🪙 ${money(SAVE.c)}`));
  const x = el('button', 'xbtn', '✕');
  x.type = 'button';
  x.onclick = () => setShop(false);
  head.append(x);
  const tabs = el('div', 'tabs');
  [['gear', '🎣'], ['style', '🎀'], ['prog', '🏅']].forEach(([id, ic]) => {
    const b = el('button', `tab${shopTab === id ? ' on' : ''}`, `${ic} ${tr(`shop.tab.${id}`)}`);
    b.type = 'button';
    b.onclick = () => {
      SFX.click();
      shopTab = id;
      renderShop();
    };
    tabs.append(b);
  });
  top(head, tabs);
  if (shopTab !== 'style') body.append(fbBar());
  fbTick();
  if (shopTab === 'prog') {
    const go = el('button', 'buy cost ftgo', `🏆 ${tr('ft.open')}`);
    go.type = 'button';
    go.onclick = () => {
      SFX.click();
      setShop(false);
      setFeats(true);
    };
    return body.append(go, PROG.panel());
  }
  if (shopTab === 'style') {
    const [cats, ...rest] = styleShop();
    top(cats);
    return body.append(...rest);
  }
  body.append(el('h3', null, tr('shop.rods')));
  const rods = el('div', 'shoplist');
  PF.RODS.forEach(r => {
    const own = SAVE.rods.includes(r.id);
    const on = SAVE.rod === r.id;
    const row = el('div', `item${on ? ' on' : ''}${r.lux ? ' lux' : ''}`);
    const sw = rodPic(r.id);
    sw.className = 'rodsw';
    const info = el('div', 'info');
    info.append(el('b', null, nm(r.n)), el('small', null, tr('shop.rodStats', { p: Math.round(r.pow * 100), t: r.tol.toFixed(2), l: Math.round(r.luck * 100) }) + (r.sell ? ` · ${tr('shop.rodSell', { n: r.sell * 100 })}` : '')));
    const b = el('button', `buy${on ? ' using' : own ? '' : ' cost'}`);
    b.type = 'button';
    b.textContent = on ? tr('shop.using') : own ? tr('shop.use') : `🪙 ${money(r.price)}`;
    b.disabled = on || (!own && SAVE.c < r.price);
    b.onclick = () => {
      if (!own) {
        if (SAVE.c < r.price) return;
        SAVE.c -= r.price;
        SAVE.rods.push(r.id);
        SFX.coin();
      } else SFX.click();
      SAVE.rod = r.id;
      save();
      sendFS();
      renderShop();
      render();
    };
    row.append(sw, info, b);
    rods.append(row);
  });
  body.append(rods, el('h3', null, tr('shop.baits')));
  const baits = el('div', 'shoplist');
  PF.BAITS.forEach(bt => {
    const old = bt.id === 'gung'; // the Christmas bait: only what is left of it
    if (old && baitLeft('gung') <= 0) return;
    const on = myBait() === bt.id;
    const row = el('div', `item${on ? ' on' : ''}`);
    const info = el('div', 'info');
    const now = PF.baitActive(bt, world());
    info.append(el('b', null, `${nm(bt.n)}${bt.id === 'giun' ? '' : ` ×${baitLeft(bt.id)}`}${now ? ' ⚡' : ''}`), el('small', null, nm(bt.d)));
    const btns = el('div', 'btns');
    if (bt.price && !old) {
      const buy = el('button', 'buy cost');
      buy.type = 'button';
      buy.textContent = `+5 · 🪙 ${bt.price}`;
      buy.disabled = SAVE.c < bt.price;
      buy.onclick = () => {
        if (SAVE.c < bt.price) return;
        SAVE.c -= bt.price;
        SAVE.baits[bt.id] = (SAVE.baits[bt.id] || 0) + 5;
        SFX.coin();
        save();
        renderShop();
        render();
      };
      btns.append(buy);
    }
    const use = el('button', `buy${on ? ' using' : ''}`);
    use.type = 'button';
    use.textContent = on ? tr('shop.using') : tr('shop.use');
    use.disabled = on || baitLeft(bt.id) <= 0;
    use.onclick = () => {
      SFX.click();
      SAVE.bait = bt.id;
      save();
      renderShop();
      render();
    };
    btns.append(use);
    row.append(el('i', 'bicon', bt.icon), info, btns);
    baits.append(row);
  });
  body.append(baits);
}
let shopTab = 'gear';
let styleCat = 'hat';
// small preview of a look, drawn once when the shop opens
function cosPreview(kind, it) {
  const c = el('canvas', 'cprev');
  c.width = 128;
  c.height = 128;
  const g = c.getContext('2d');
  const h = idHash(ss.me.id || 'me');
  if (kind === 'hat' || kind === 'outfit' || kind === 'hair') {
    const fit = kind === 'outfit' ? it : MYC.o ? PF.COS_ID[`outfit:${MYC.o}`] : null;
    const hat = kind === 'hat' ? it.id : kind === 'hair' ? '' : MYC.h || PROG.look || '';
    const p = A.person(hairOf(h, kind === 'hair' ? { w: it.id } : MYC, hat), HOOD[(h >>> 4) % HOOD.length], hat, 2, fit);
    // a gown is mostly skirt: shown whole
    if (kind === 'outfit' && it.gown) g.drawImage(p.c, 0, 40, 128, 200, 23, 2, 82, 128);
    else g.drawImage(p.c, 0, 16, 128, 200, 20, 4, 88, 137);
  } else if (kind === 'float') {
    const f = A.floatSpr(it.id, 3);
    g.fillStyle = 'rgba(90,174,255,.25)';
    g.fillRect(0, 84, 128, 44);
    g.drawImage(f.c, 34, 4, 60, 84);
    g.save();
    g.scale(3, 3);
    floatFront(g, 21.3, 20, 1300, it.id);
    g.restore();
  } else if (kind === 'line') {
    g.lineCap = 'round';
    g.scale(2, 2);
    fishLine(g, 8, 8, 56, 56, -18, 1, it.id, 1300);
  } else if (kind === 'pet') {
    const p = A.pet(it.id, 3);
    g.drawImage(p.c, 9, 14, 110, 100);
  } else {
    const p = A.prop(it.id, 3);
    g.drawImage(p.c, 22, 0, 84, 118);
  }
  return c;
}
// ---------------------------------------------------------------- feedback gifts
// items with fb:1 are not sold: after FB_PLAY of play since the last gift, sending real feedback
// (at least FB_MIN characters, polite, not gibberish, not a repeat) unlocks the one you picked, and all the
// others count down again. Pattern: CODE-GRAPH §4 "Quà góp ý".
const FB_PLAY = 30 * 60 * 1000;
const FB_MIN = 20; // characters a gift-earning message needs
const FB_KEEP = 20; // sent messages remembered, to refuse repeats
const fbLeft = () => Math.max(0, FB_PLAY - (SAVE.play - SAVE.fbAt));
// What every open tab must agree on: { n: gifts claimed, txt: messages sent, own: gifts }. SAVE is one tab's copy
// and the last tab to save wins; this is read again right before every claim, so a tab that missed one catches up.
const FB_KEY = 'pf-fb';
let fbMem = { n: SAVE.fbN || 0, txt: [], own: {} };
function fbLoad() {
  try {
    const { v, ok } = GD.open(localStorage.getItem(FB_KEY));
    // not sealed: only what the save itself knows counts
    if (v && !ok) Object.assign(v, { n: Math.min(v.n, SAVE.fbN || 0), own: {} });
    if (v && v.n >= 0) fbMem = { n: Math.floor(v.n), txt: Array.isArray(v.txt) ? v.txt.filter(x => typeof x === 'string').slice(-FB_KEEP) : [], own: v.own && typeof v.own === 'object' ? v.own : {} };
  } catch (err) {
    /* storage blocked: this tab's memory only */
  }
  return fbMem;
}
function fbStore(L) {
  fbMem = L;
  try {
    localStorage.setItem(FB_KEY, GD.seal(L));
  } catch (err) {
    /* storage blocked */
  }
}
// a gift claimed elsewhere restarts the countdown here too, and its item is kept
function fbSync() {
  const L = fbLoad();
  if (L.n > SAVE.fbN) {
    SAVE.fbN = L.n;
    SAVE.fbAt = SAVE.play;
    Object.keys(L.own).forEach(k => PF.COS_ID[k] && PF.COS_ID[k].fb && (SAVE.cos.own[k] = 1));
    save();
  } else if (L.n < SAVE.fbN) L.n = SAVE.fbN;
  return L;
}
const fbOpen = kind => PF.COS[kind].some(x => x.fb && !SAVE.cos.own[`${kind}:${x.id}`]); // gifts left in a category
const fbReady = () => !fbLeft() && Object.keys(PF.COS).some(fbOpen);
// the gift button counts down (⏳ 29:59); only these few buttons change, once a second, while the shop is open
function fbLabel() {
  const left = fbLeft();
  if (!left) return tr('fb.get');
  const sec = Math.ceil(left / 1000);
  return `⏳ ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
}
function fbBtn(b) {
  const t = fbLabel();
  if (b.textContent !== t) b.textContent = t;
  const off = fbLeft() > 0;
  if (b.disabled !== off) b.disabled = off;
  if (b.classList.contains('ready') === off) b.classList.toggle('ready', !off);
}
let fbWas = null; // ready a second ago? null until the first look, so opening the game does not announce it
function fbTick() {
  const on = fbReady();
  if (on !== fbWas) {
    $('#shop-btn').classList.toggle('fbready', on);
    if (on && fbWas === false && !mini() && !shopOpen) {
      SFX.coin();
      K.toast(tr('fb.ready'), 'info');
    }
    fbWas = on;
  }
  if (!shopOpen) return;
  const panel = $('#shop .panel');
  if (panel.classList.contains('fbready') !== on) panel.classList.toggle('fbready', on);
  const bs = document.querySelectorAll('#shop .buy[data-fb]');
  for (let i = 0; i < bs.length; i++) fbBtn(bs[i]);
}
// on the shop's other tabs: a line that appears when a gift is ready and leads to the gifts
function fbBar() {
  const bar = el('div', 'fbbar');
  const b = el('button', 'buy ready', tr('fb.pick'));
  b.type = 'button';
  b.onclick = () => {
    SFX.click();
    shopTab = 'style';
    if (!fbOpen(styleCat)) styleCat = Object.keys(PF.COS).find(fbOpen) || styleCat;
    renderShop();
  };
  bar.append(el('span', null, tr('fb.bar')), b);
  return bar;
}
// a message in one comparable form: no accents, capitals or marks
const fbNorm = text => text.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
// keyboard rows, one bit repeated ("hahaha"), no vowel, or a pile of consonants
const fbMash = w => /asdf|sdfg|dfgh|fghj|ghjk|hjkl|qwer|uiop|zxcv|xcvb|cvbn|vbnm/.test(w) || /^(.{1,4})\1{2,}/.test(w) || (w.length > 2 && !/[aeiouy]/.test(w)) || /[^aeiouy]{6}/.test(w);
function fbJunk(norm) {
  const letters = norm.replace(/[^\p{L}]/gu, '');
  const latin = letters.replace(/[^a-z]/g, '');
  // scripts written without spaces: count different letters instead of words
  if (latin.length * 2 < letters.length) return new Set(letters).size < 8;
  const words = norm.split(' ').filter(w => /[a-z]/.test(w));
  const good = words.filter(w => !fbMash(w));
  return new Set(good).size < 4 || good.length * 2 < words.length;
}
// share of the shorter text's three-letter pieces found in the other one
function fbAlike(a, b) {
  const cut = s => {
    const z = s.replace(/ /g, '');
    const out = new Set();
    for (let i = 0; i + 3 <= z.length; i++) out.add(z.slice(i, i + 3));
    return out;
  };
  let x = cut(a);
  let y = cut(b);
  if (x.size > y.size) [x, y] = [y, x];
  let n = 0;
  x.forEach(p => y.has(p) && n++);
  return x.size > 0 && n / x.size >= 0.85;
}
function fbCheck(text) {
  const L = fbSync();
  if (fbLeft() > 0) return tr('fb.late');
  const t = fbNorm(text);
  if (t.length < FB_MIN && !(/[^\u0000-\u024f\u1e00-\u1eff\s]/.test(t) && t.length * 2 >= FB_MIN)) return tr('fb.short', { n: FB_MIN });
  if (fbJunk(t)) return tr('fb.junk');
  if (L.txt.some(o => fbAlike(o, t)) || (SAVE.fbText && fbAlike(fbNorm(SAVE.fbText), t))) return tr('fb.same');
  return '';
}
// the message has left: the gift is given only if the countdown is still over at this very moment
function fbClaim(kind, it, text) {
  const L = fbSync();
  L.txt = [...L.txt, fbNorm(text).slice(0, 200)].slice(-FB_KEEP);
  const id = `${kind}:${it.id}`;
  const ok = !fbLeft() && !SAVE.cos.own[id];
  if (ok) {
    L.n = SAVE.fbN + 1;
    L.own = { ...L.own, [id]: 1 };
  }
  fbStore(L);
  if (ok) {
    SAVE.cos.own[id] = 1;
    SAVE.fbN = L.n;
    SAVE.fbAt = SAVE.play;
    save();
    equip(kind, it.id);
    SFX.coin();
  }
  K.toast(ok ? tr('fb.got', { i: nm(it.n) }) : tr('fb.late'), 'info');
  renderShop();
  render();
  fbTick();
}
function fbGift(kind, it) {
  fbSync();
  fbTick();
  if (fbLeft() > 0 || !window.F4TFeedback) return;
  window.F4TFeedback.open({ game: GAME_NAME, lang: I.lang, check: fbCheck, onSent: text => fbClaim(kind, it, text) });
}
fbSync();
window.addEventListener('storage', e => {
  if (e.key !== FB_KEY) return;
  const n = SAVE.fbN;
  fbSync();
  if (SAVE.fbN === n) return;
  renderShop();
  fbTick();
});
function styleShop() {
  const cats = el('div', 'tabs subtabs');
  Object.keys(PF.COS).forEach(k => {
    const b = el('button', `tab${styleCat === k ? ' on' : ''}${fbOpen(k) ? ' hasfb' : ''}`, tr(`cos.${k}`));
    b.type = 'button';
    b.onclick = () => {
      SFX.click();
      styleCat = k;
      renderShop();
    };
    cats.append(b);
  });
  const grid = el('div', 'cosgrid');
  const key = Object.keys(COS_KEY).find(x => COS_KEY[x] === styleCat);
  // feedback gifts lead the list, under a line that says how to earn them
  const list = PF.COS[styleCat];
  if (list.some(x => x.fb)) grid.append(el('div', 'fbnote', tr('fb.note')));
  [...list.filter(x => x.fb), ...list.filter(x => !x.fb)].forEach(it => {
    const own = !!SAVE.cos.own[`${styleCat}:${it.id}`];
    const on = own && SAVE.cos[key] === it.id;
    const card = el('div', `cos${on ? ' on' : ''}${it.lux ? ' lux' : ''}${it.fb ? ' gift' : ''}`);
    card.append(cosPreview(styleCat, it), el('b', null, nm(it.n)));
    const btn = el('button', `buy${on ? ' using' : own ? '' : ' cost'}`);
    btn.type = 'button';
    btn.textContent = on ? tr('shop.take') : own ? tr('shop.use') : `🪙 ${money(it.price)}`;
    btn.disabled = !own && SAVE.c < it.price;
    if (it.fb && !own) {
      btn.dataset.fb = '1';
      fbBtn(btn);
      btn.onclick = () => fbGift(styleCat, it);
    } else
    btn.onclick = () => {
      if (!own) {
        if (SAVE.c < it.price) return;
        SAVE.c -= it.price;
        SAVE.cos.own[`${styleCat}:${it.id}`] = 1;
        SFX.coin();
      } else SFX.click();
      equip(styleCat, it.id);
      renderShop();
      render();
    };
    card.append(btn);
    grid.append(card);
  });
  const out = [cats, grid];
  if (styleCat === 'hat') out.push(el('div', 'note', tr('shop.hatNote')));
  return out;
}
function setShop(on) {
  shopOpen = on;
  if (on) {
    bookOpen = false;
    setFeats(false);
  }
  renderBook();
  renderShop();
}
function cycleBait(step = 1) {
  const owned = PF.BAITS.filter(b => baitLeft(b.id) > 0).map(b => b.id);
  const i = owned.indexOf(myBait());
  SAVE.bait = owned[(i + (step < 0 ? owned.length - 1 : 1)) % owned.length];
  save();
  SFX.click();
  render();
}

// ---------------------------------------------------------------- help
function setHelp(on) {
  helpOpen = on;
  const modal = $('#help');
  modal.hidden = !on;
  if (!on) return;
  const panel = modal.querySelector('.panel');
  panel.replaceChildren();
  const ok = el('button', 'sbtn go', tr('help.ok'));
  ok.type = 'button';
  ok.onclick = () => setHelp(false);
  const btns = el('div', 'panel-btns');
  btns.append(ok);
  panel.append(el('h2', null, tr('help.title')), el('div', 'body', tr('help.body')), K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btns);
  const word = panel.querySelector('.author-k');
  if (word) word.addEventListener('click', authorTap);
}
function setLang(l) {
  I.set(l);
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
  tagEls.forEach(e => e.remove());
  tagEls.clear();
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  if (helpOpen) setHelp(true);
  renderBook();
  renderShop();
  Studio.lang();
  render();
}

// ---------------------------------------------------------------- input
function lakePoint(e) {
  const r = $('#lake').getBoundingClientRect();
  return [((e.clientX - r.left) / r.width) * G.W, ((e.clientY - r.top) / r.height) * G.H];
}
let pDown = false;
function press(x, y) {
  if (!ss.started || !hostId) return;
  if (F.s === 'idle') {
    // someone who casts again at once is hardly ever free when giftPop looks (once a second): the next cast opens the card
    if (!giftLater && giftDue()) {
      $('#card').hidden = true;
      if (giftPop()) return;
    }
    startAim(x, y);
  }
  else if (F.s === 'wait' || F.s === 'bite') strike();
  else if (F.s === 'reel') {
    if (F.frozen > 0) {
      // each tap chips the ice off the line
      F.frozen--;
      if (!mini()) SFX.click();
      if (!F.frozen) floatText(tr('sk.thaw'), '#8fe3ff');
      return;
    }
    F.hold = true;
  }
}
function release() {
  if (F.s === 'aim') cast();
  else if (F.s === 'reel') F.hold = false;
}
$('#lake').addEventListener('pointerdown', e => {
  e.preventDefault();
  pDown = true;
  try {
    $('#lake').setPointerCapture(e.pointerId);
  } catch (err) {
    /* fine */
  }
  const [x, y] = lakePoint(e);
  press(x, y);
});
$('#lake').addEventListener('pointermove', e => {
  if (!pDown || F.s !== 'aim') return;
  const [x, y] = lakePoint(e);
  [F.tx, F.ty] = clampTarget(x, y);
});
const up = () => {
  if (!pDown) return;
  pDown = false;
  release();
};
$('#lake').addEventListener('pointerup', up);
$('#lake').addEventListener('pointercancel', up);
window.addEventListener('blur', () => {
  keyDown = false;
  up();
  if (F.s === 'reel') F.hold = false;
});
let keyDown = false;
document.addEventListener('pointerdown', e => {
  if (mapOpen && !e.target.closest('#maps') && !e.target.closest('#map-btn')) {
    mapOpen = false;
    renderMaps();
  }
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (!$('#sad').hidden) return sadClose();
    if (!$('#gift').hidden) return giftClose();
    setHelp(false);
    setBook(false);
    setShop(false);
    setFeats(false);
    Studio.close();
    return;
  }
  if (e.target.closest && e.target.closest('input, textarea, button, a, select, [tabindex]')) return; // a focused control takes Enter and Space
  // B = next bait, Shift+B = previous
  if (e.code === 'KeyB' && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    if (!e.repeat) cycleBait(e.shiftKey ? -1 : 1);
    return;
  }
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  e.preventDefault();
  if (keyDown) return;
  keyDown = true;
  const i = mySlot();
  const [x, y] = F.tx ? [F.tx, F.ty] : [slotX(Math.max(0, i)), (G.castTop + G.castBot) / 2];
  press(x, y);
});
window.addEventListener('keyup', e => {
  if (e.code !== 'Space' && e.code !== 'Enter') return;
  keyDown = false;
  release();
});
$('#card').addEventListener('pointerdown', () => ($('#card').hidden = true));
$('#rod-slot').addEventListener('click', () => {
  SFX.click();
  setShop(true);
});
$('#bait-slot').addEventListener('click', () => cycleBait(1));
$('#book-btn').addEventListener('click', () => {
  SFX.click();
  setBook(!bookOpen);
});
$('#shop-btn').addEventListener('click', () => {
  SFX.click();
  setShop(!shopOpen);
});
['#book', '#shop', '#help', '#feats'].forEach(s =>
  $(s).addEventListener('click', e => {
    if (e.target !== e.currentTarget) return;
    if (s === '#help') setHelp(false);
    else if (s === '#book') setBook(false);
    else if (s === '#feats') setFeats(false);
    else setShop(false);
  })
);
$('#help-btn').addEventListener('click', () => {
  SFX.click();
  setHelp(!helpOpen);
});
$('#lang-btn').addEventListener('click', () => {
  SFX.click();
  setLang(I.lang === 'vi' ? 'en' : 'vi');
});
if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  SFX.click();
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});
if (window.F4TAudio) window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang });
// YouTube together (studio.js): the host keeps the queue and the clock; YT/YNO go out, Y* requests come in
const Studio = window.PFStudio.create({ K, f4t, ss, tr, nameNode, hostId: () => hostId, amHost, onSound: () => syncMusic(), gameMusic: () => !!window.F4TAudio && window.F4TAudio.music > 0, click: () => SFX.click() });
Studio.lang();
syncMusic();
setInterval(syncMusic, 1000);
// from the first sealed save on, this browser is known to have one
if (!claims().sl) {
  claimMem.sl = 1;
  try {
    localStorage.setItem(CLAIM_KEY, JSON.stringify(claimMem));
  } catch (err) {
    /* storage blocked */
  }
  save();
} else if (savedBad) save();
// the sad card: once for what they already had, again only when an edited copy with far too much was put back
const giftsHad = () => Object.keys({ ...SAVE.gg, ...claims().g }).length;
const oddBack = savedBad && GD.odd(savedWas, giftsHad(), PF, FT);
const oddNow = GD.odd(SAVE, giftsHad(), PF, FT);
// the author hears of it at once (one row = one email): once for what they already had, then at most once a day
let oddTell = (oddBack && !(Date.now() - (SAVE.oddAt || 0) < 86400e3)) || (oddNow && !SAVE.oddAt);
let oddTryAt = 0;
async function tellOdd() {
  if (!oddTell || Date.now() < oddTryAt || !window.F4TFeedback || !window.F4TFeedback.report) return;
  oddTryAt = Date.now() + 60e3; // it did not leave: again in a minute
  if (!(await window.F4TFeedback.report({ game: GAME_NAME, type: 'Cheat detector', lang: I.lang, text: `Cheat detector: ${oddBack ? 'edited again, put back' : 'far more than the fish can have paid'}\n(${oddNote()})` }))) return;
  oddTell = false;
  SAVE.oddAt = Date.now();
  save();
}
function oddNote() {
  const s = oddBack ? savedWas : SAVE;
  const h = GD.held(s, PF);
  const fish = Object.values(s.book || {}).reduce((a, b) => a + ((b && b.n) || 0), 0); // every fish caught, not kinds
  const fights = Object.values(s.fought || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  return `coins=${Math.round(h.coins)}; items=${Math.round(h.items)}; worth=${Math.round(GD.worth(s, PF))}; most=${Math.round(GD.income(s, PF, FT))}; fish=${fish}; min=${Math.round((Number(s.play) || 0) / 60000)}; fights=${fights}; gifts=${giftsHad()}; signs=${GD.oddSigns(s, giftsHad(), PF, FT).join(',') || '-'}; put back=${oddBack ? 'yes' : 'no'}`;
}
let sadDue = oddBack || (!SAVE.sad && oddNow);
if (savedBad && !oddBack) setTimeout(() => K.toast(tr('save.back'), 'info'), 4000);
// time played (app open and visible), saved every 30 s; feedback gifts need FB_PLAY of it since the last gift
let playTick = 0;
setInterval(() => {
  if (!ss.started || document.hidden) return;
  SAVE.play += 1000;
  const today = new Date().toDateString();
  if (SAVE.st.day !== today) {
    SAVE.st.day = today;
    bump('days');
    featTick();
  }
  if (++playTick % 30 === 0) save();
  if (playTick % 10 === 0) giftSync(); // mostly just reads the cache: giftFetch decides whether to ask
  tellOdd();
  sadPop();
  giftPop();
  fbTick();
}, 1000);

// ---------------------------------------------------------------- logo + wiring
{
  const LOGO = { top: '#f0722e', body: '#ff9a4a', belly: '#ffe3b8', fin: '#ffc457' }; // the fish of icon.png
  const c = $('#logo-c');
  const x = c.getContext('2d');
  x.scale(2, 2);
  A.fish(x, LOGO, 24, 17, 36);
}
try {
  // everybody was given the Santa hat for the event: taken off once, it is still there to be picked
  if (localStorage.getItem('pf-xmas-off') == null) {
    localStorage.setItem('pf-xmas-off', '1');
    if (PROG.look === 'santa') PROG.pick('');
  }
} catch (err) {
  /* storage blocked */
}
fit();
window.addEventListener('resize', () => fit(true));
setInterval(() => {
  ownerTick();
  Studio.tick();
  if (ss.started && !document.hidden) renderChips();
}, 150);
try {
  const wk = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},250)'], { type: 'text/javascript' })));
  wk.onmessage = () => {
    if (!document.hidden) return;
    ownerTick();
    Studio.tick();
    const now = performance.now();
    step(Math.min(0.25, (now - lastT) / 1000), now);
    lastT = now;
  };
} catch (err) {
  /* no workers: the timer above still runs */
}
requestAnimationFrame(frame);

window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  Object.keys(peers).forEach(id => !ss.allIds().includes(id) && delete peers[id]);
  if (!ss.started) return render();
  sendFS(true);
  if (amHost()) onLeave();
  else if (hostId && !ss.allIds().includes(hostId)) {
    const next = nextHost();
    if (next === ss.me.id) takeover();
    else {
      hostId = next;
      render();
    }
  } else render();
});
window.addEventListener('free4talk:display-mode', e => {
  ss.displayMode = e.detail.data;
  const m = ss.displayMode === 'MINIMIZED';
  document.body.classList.toggle('mini', m);
  fit();
  sound.mute(m);
  if (music) music.mute(m);
  if (m) {
    setHelp(false);
    setBook(false);
    setShop(false);
    setFeats(false);
    Studio.close();
  }
  Studio.place();
  render();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (Studio.onMessage(from, data)) return;
  if (data.t === 'WHO') return onWho(from);
  if (data.t === 'FS') return onPeer(from, data);
  if (data.t === 'SHOW') return onShow(from, data);
  if (amHost()) onOwner(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  hello();
  render();
});

render();
// quick reactions: they pop up over the sender's name tag on the dock
if (window.F4TReact)
  F4TReact.mount({
    f4t,
    lang: () => I.lang,
    pos: { left: '10px', bottom: '10px' },
    anchor: id => {
      const t = tagEls.get(id);
      if (!t || t.style.display === 'none') return null;
      const r = t.getBoundingClientRect();
      return r.width ? { x: r.left + r.width / 2, y: r.top - 2 } : null;
    },
  });
f4t.sendReady();

if (dev)
  window.__pf = {
    get S() {
      return S;
    },
    get O() {
      return O;
    },
    get host() {
      return hostId;
    },
    F,
    get G() {
      return G;
    },
    get SG() {
      return SG;
    },
    toN,
    castFor,
    // one sleeper at stage st alone on an empty canvas, 100 px of air left and right of the lake, for the tests
    napShot(id, st, ms = 0) {
      const c = A.mkCanvas((G.W + 200) * PERF.k, G.H * PERF.k);
      const g = c.getContext('2d');
      const n = { k: 1, st, q: NAP_AT.map((_, i) => (i < st ? 1 : 0)), ok: [] };
      const i = Math.max(0, S.ord.indexOf(id));
      const slotW = G.W / Math.max(1, S.ord.length);
      const cs = cosOf(id);
      const h = idHash(id);
      const t0 = 1e7;
      n.z = t0 - 4000;
      const body = (nap, bare) => A.person(hairOf(h, cs, cs.h || ''), HOOD[(h >>> 4) % HOOD.length], cs.h || '', PERF.k, cs.o ? PF.COS_ID[`outfit:${cs.o}`] : null, nap ? 1 + ((h >>> 13) % 4) : 0, bare ? 'bare' : '');
      // enough turns for every picture to be painted, then the one that counts
      for (let j = 0; j < 14; j++) napArt(n, castFor(id), cs.p && A.pet(cs.p, PERF.k), t0 + j * 600);
      for (const at of [t0 + 9000, t0 + 9600, t0 + 10200, t0 + 11000 + ms]) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, c.width, c.height);
        g.setTransform(PERF.k, 0, 0, PERF.k, 100 * PERF.k, 0);
        drawNap(g, slotX(i), at, crowded() ? 0.82 : 1, slotW, n, h, body, 'tre', cs, castFor(id), cs.h || '');
      }
      return c;
    },
    SAVE,
    NAP,
    PERF,
    peers,
    ss,
    toOwner,
    spawn: () => toOwner({ t: 'EVSPAWN' }),
    boss: () => toOwner({ t: 'EVSPAWN', boss: 1 }),
    sky: o => (devSky = o),
    track: () => (syncMusic(), trackOn),
    equip,
    get MYC() {
      return MYC;
    },
    world,
    render,
    keysR,
    PROG,
    Studio,
    FT,
    giftSync,
    LINE,
    GIFTS,
    giftPop,
    setFeats,
    featTick,
    showCard,
    BRAG,
    brag,
    bragFish,
    bragCount,
  };

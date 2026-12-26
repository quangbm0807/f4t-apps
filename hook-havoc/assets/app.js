// Hook Havoc — a Free4Talk External App. Everyone swings a hook over the same night mine and
// grabs gold, gems and mystery chests. Two hooks on one catch start a tug of war; dynamite
// blows up a catch (yours, or the best one someone else is reeling in). Most money wins.
//
// Network (see docs/realtime-games.md, owner-tick family like pixel-snake): the OWNER's browser
// runs the mine (mine.js) at 30 steps a second. Players send DROP (with the angle their screen
// showed), TAP (tug of war) and TNT over TCP. The owner sends TK 15 times a second (hooks,
// moving items, tugs, dynamite, money, events) and the whole mine in STATE every 3 s.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const M = window.MINE;
const A = window.HH_ART;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'hook-havoc';
const GAME_NAME = 'Hook Havoc';
const I = K.i18n(window.HH_I18N, 'hh-lang');
const tr = (k, p) => I.tr(k, p);
const VER = (window.F4TChangelog && window.F4TChangelog.version(GAME_ID)) || '0';

const MAX_HOOKS = 6;
const GO_MS = 3000;
const SHOP_S = 20;
const STEP = 1 / 30; // sim step (s)
const TK_MS = 66; // tick message every ~15 Hz
const FULL_MS = 3000;
const TAP_MS = 55; // fastest accepted tug tap per player
// rounds: any whole number in RANGE (− / + stepper); the rest are fixed choices
const OPTS = { time: [45, 60, 90], bots: [0, 1, 2, 3] };
const RANGE = { rounds: [1, 10] };
const SET_KEYS = [...Object.keys(RANGE), ...Object.keys(OPTS)];
const okSet = (k, v) => (RANGE[k] ? Number.isInteger(v) && v >= RANGE[k][0] && v <= RANGE[k][1] : OPTS[k].includes(v));
const PRICES = { tnt: 120, pw: 200, shield: 140, ham: 80, slow: 100, luck: 90, lens: 150 };
const AUC_MIN = 100;
const isBot = id => /^bot\d$/.test(id);
const botNo = id => Number(id.slice(3));
const dev = window.location.href.indexOf('http://localhost:3456/') === 0;

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | SHOP | END
  gid: 0,
  rnd: 0,
  settings: { rounds: 3, time: 60, bots: 1 },
  mp: 'night', // the map of this round
  mh: [], // maps of the latest rounds, newest last: the next pick avoids them
  col: {}, // id -> colour index
  look: {}, // id -> hat (cosmetic)
  cos: {}, // id -> { claw, rope, cart, pet, fx } (wardrobe, cosmetic)
  pl: [], // who is in this match (players, then bots)
  watch: [],
  // spectators queued for the next round of the match in play
  q: [],
  money: {},
  gain: {}, // money made this round
  inv: {}, // id -> { tnt, pw, luck, lens, mag } for the next round
  auc: null, // { bid, by }
  ready: [],
  st: {}, // id -> { tug, boom, big }
  champ: '',
  on: [], // who has the app open (said HELLO): only they get a hook
  v: VER,
};

// ---------------------------------------------------------------- owner (game server)
const O = { sim: null, goAt: 0, endAt: 0, shopAt: 0, ext: 0, ev: [], lastTk: 0, lastFull: 0, tapAt: {}, acc: 0, last: 0 };
const rem = t => (t ? Math.max(0, t - Date.now()) : 0);
const tmNow = () => ({ go: rem(O.goAt), end: rem(O.endAt), shop: rem(O.shopAt) });
function push(withSim) {
  O.lastFull = Date.now();
  const sim = withSim && O.sim ? M.pack(O.sim) : null;
  ss.broadcast({ t: 'STATE', s: S, tm: tmNow(), sim });
  applyState(S, tmNow(), null, true);
}
function syncTo(id) {
  ss.send(id, { t: 'STATE', s: S, tm: tmNow(), sim: O.sim && S.phase !== 'LOBBY' ? M.pack(O.sim) : null });
}
const SETTINGS_KEY = 'hook-havoc-settings';
function loadOwner() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (s && typeof s === 'object') SET_KEYS.forEach(k => okSet(k, s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveOwner() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
function ensureColors(extra = []) {
  const here = [...ss.allIds(), ...extra];
  const col = { ...S.col };
  if (S.phase === 'LOBBY') Object.keys(col).forEach(id => !here.includes(id) && delete col[id]);
  here.forEach(id => {
    if (col[id] != null) return;
    const used = new Set(Object.values(col));
    let c = A.COLORS.findIndex((_, i) => !used.has(i));
    if (c < 0) c = Object.keys(col).length % A.COLORS.length;
    col[id] = c;
  });
  S.col = col;
  uniqueCols(here);
}
// the hooks of a match never share a colour: keep the first holder's pick, move the others to
// a free colour (a crowded lobby can run out of colours for people only watching)
function uniqueCols(ids) {
  const col = { ...S.col };
  const used = new Set();
  const again = [];
  ids.forEach(id => {
    const c = col[id];
    if (c == null || c < 0 || c >= A.COLORS.length || used.has(c)) again.push(id);
    else used.add(c);
  });
  again.forEach(id => {
    const c = A.COLORS.findIndex((_, i) => !used.has(i));
    if (c < 0) return;
    col[id] = c;
    used.add(c);
  });
  S.col = col;
}
// people in the room who never opened the app must not get a hook: only those who said hello
const hasApp = id => id === ss.me.id || !(S.on || []).length || S.on.includes(id);
const players = () => ss.allIds().filter(id => hasApp(id) && !(S.watch || []).includes(id));
function markOn(id) {
  if (!id || isBot(id) || (S.on || []).includes(id)) return false;
  S.on = [...(S.on || []).filter(x => ss.allIds().includes(x)), id];
  return true;
}
const present = () => {
  const here = ss.allIds();
  return S.pl.filter(id => isBot(id) || here.includes(id));
};

function startMatch() {
  let humans = players();
  if (humans.length > MAX_HOOKS) humans = K.shuffle(humans).slice(0, MAX_HOOKS);
  if (!humans.length) return;
  const nb = Math.min(S.settings.bots, MAX_HOOKS - humans.length);
  const bots = Array.from({ length: nb }, (_, i) => `bot${i + 1}`);
  const pl = [...humans, ...bots];
  const zero = {};
  pl.forEach(id => (zero[id] = 0));
  S = { ...S, pl, q: [], money: { ...zero }, gain: { ...zero }, inv: {}, st: {}, rnd: 0, gid: ((Math.random() * 2 ** 31) | 0) + 1, champ: '', auc: null, ready: [] };
  ensureColors(bots);
  uniqueCols(pl);
  startRound();
}
// a random map every round, never one of the last half of the maps (S.mh: the newest last),
// kept in the room state so it carries across matches and a change of owner
const MAP_GAP = Math.ceil(M.MAPS.length / 2);
function pickMap() {
  const recent = (S.mh || []).slice(-MAP_GAP);
  const pool = M.MAPS.filter(m => !recent.includes(m));
  const list = pool.length ? pool : M.MAPS;
  const mp = list[Math.floor(Math.random() * list.length)];
  S.mh = [...(S.mh || []).filter(m => M.MAPS.includes(m)), mp].slice(-MAP_GAP);
  return mp;
}
// queued spectators take a hook at the next round; bots give up their seat when the mine is full
function admitQueue() {
  const here = ss.allIds();
  const want = (S.q || []).filter(id => here.includes(id) && hasApp(id) && !S.pl.includes(id));
  S.q = [];
  if (!want.length) return;
  let pl = present();
  const low = pl.length ? Math.min(...pl.map(id => S.money[id] || 0)) : 0;
  const wait = [];
  want.forEach(id => {
    if (pl.length >= MAX_HOOKS) {
      const bot = pl.filter(isBot).pop();
      if (!bot) return wait.push(id);
      pl = pl.filter(x => x !== bot);
    }
    pl.push(id);
    // catch-up start: the late player begins level with the last place
    S.money = { ...S.money, [id]: low };
  });
  S.pl = pl;
  S.q = wait;
  S.watch = (S.watch || []).filter(x => !pl.includes(x));
  ensureColors(pl.filter(isBot));
  uniqueCols(pl);
}
// two different room events per round: one in the first half, one in the second
const EVENTS = ['rush', 'rain', 'quake', 'chest'];
function planEvents(go, len) {
  const ks = K.shuffle(EVENTS.slice()).slice(0, 2);
  return [
    { k: ks[0], at: go + len * (0.22 + Math.random() * 0.18) },
    { k: ks[1], at: go + len * (0.55 + Math.random() * 0.2) },
  ];
}
function startRound() {
  const now = Date.now();
  if (S.rnd > 0) admitQueue();
  const mp = pickMap();
  // new seats every round: the beam order is shuffled (each player is marked so they find themselves)
  O.sim = M.create(K.shuffle(present()), Math.random, S.inv, mp);
  O.ev = [];
  O.goAt = now + GO_MS;
  O.endAt = O.goAt + S.settings.time * 1000;
  O.evq = planEvents(O.goAt, S.settings.time * 1000);
  O.shopAt = 0;
  O.acc = 0;
  const gain = {};
  S.pl.forEach(id => (gain[id] = 0));
  S = { ...S, phase: 'PLAY', rnd: S.rnd + 1, gain, inv: {}, auc: null, ready: [], mp };
  push(true);
}
function toLobby() {
  O.sim = null;
  O.goAt = O.endAt = O.shopAt = 0;
  S = { ...S, phase: 'LOBBY', pl: [], q: [], champ: '', auc: null, ready: [] };
  ensureColors();
  push(true);
}
function best() {
  const list = S.pl.slice().sort((a, b) => (S.money[b] || 0) - (S.money[a] || 0));
  if (!list.length) return '';
  if (list[1] && (S.money[list[0]] || 0) === (S.money[list[1]] || 0)) return '';
  return list[0];
}
function finishRound() {
  flushTick(true);
  const inv = {};
  S.pl.forEach(id => {
    const h = O.sim && O.sim.hooks[id];
    inv[id] = { tnt: h ? h.tnt : (S.inv[id] && S.inv[id].tnt) || 0 };
  });
  S.inv = inv;
  const left = present();
  const over = S.rnd >= S.settings.rounds || !left.some(id => !isBot(id));
  if (over) {
    O.endAt = 0;
    S = { ...S, phase: 'END', champ: best() };
    push(true);
    return;
  }
  O.shopAt = Date.now() + SHOP_S * 1000;
  O.ext = 0;
  O.endAt = 0;
  S = { ...S, phase: 'SHOP', auc: { bid: 0, by: '' }, ready: [] };
  botsShop();
  push(true);
}
function endShop() {
  const a = S.auc;
  if (a && a.by && (S.money[a.by] || 0) >= a.bid) {
    S.money = { ...S.money, [a.by]: S.money[a.by] - a.bid };
    S.inv = { ...S.inv, [a.by]: { ...(S.inv[a.by] || {}), mag: 1 } };
  }
  startRound();
}
function botsShop() {
  S.pl.filter(isBot).forEach(id => {
    const inv = (S.inv[id] = { ...(S.inv[id] || {}) });
    if ((inv.tnt || 0) < 2 && S.money[id] >= 400) buy(id, 'tnt');
    if (S.money[id] >= 900 && Math.random() < 0.5) buy(id, 'pw');
    if (S.money[id] >= 600 && Math.random() < 0.3) buy(id, 'lens');
    if (S.money[id] >= 500 && Math.random() < 0.25) buy(id, 'ham');
  });
  S.ready = S.pl.filter(isBot);
}
function buy(id, k) {
  const price = PRICES[k];
  if (!price || (S.money[id] || 0) < price) return false;
  const inv = { ...(S.inv[id] || {}) };
  if (k === 'tnt') {
    if ((inv.tnt || 0) >= 5) return false;
    inv.tnt = (inv.tnt || 0) + 1;
  } else {
    if (inv[k]) return false;
    inv[k] = 1;
  }
  S.inv = { ...S.inv, [id]: inv };
  S.money = { ...S.money, [id]: S.money[id] - price };
  return true;
}
function bid(id, add) {
  const a = S.auc;
  if (!a || a.by === id || ![50, 100].includes(add)) return false;
  const v = Math.max(AUC_MIN, a.bid + add);
  if ((S.money[id] || 0) < v) return false;
  S.auc = { bid: v, by: id };
  // a bid in the last 3 s gives the others 3 s to answer (5 times at most)
  if (O.shopAt - Date.now() < 3000 && O.ext < 5) {
    O.shopAt = Date.now() + 3000;
    O.ext++;
  }
  return true;
}

// owner: what the mine said happened this step
function onEvents(ev) {
  ev.forEach(e => {
    if (!e.id) {
      // room events (gold rush, treasure rain…) belong to nobody
      O.ev.push(e);
      return;
    }
    const st = (S.st[e.id] = S.st[e.id] || { tug: 0, boom: 0, big: 0 });
    // a cursed bag never takes money below zero
    if (e.e === 'got' && e.v < 0) e.v = Math.max(e.v, -(S.money[e.id] || 0));
    if (e.e === 'got' && e.v) {
      S.money[e.id] = (S.money[e.id] || 0) + e.v;
      S.gain[e.id] = (S.gain[e.id] || 0) + e.v;
      if (e.v > st.big) st.big = e.v;
    } else if (e.e === 'tugwin') st.tug++;
    else if (e.e === 'boom' && e.vs && e.vs.length) st.boom++;
    O.ev.push(e);
  });
}
// one TK: hooks + moving items + tugs + dynamite + money + what happened
function flushTick(force) {
  if (!O.sim) return;
  const now = Date.now();
  if (!force && now - O.lastTk < TK_MS && !O.ev.length) return;
  if (!force && now - O.lastTk < TK_MS / 2) return;
  O.lastTk = now;
  const m = { t: 'TK', ...M.packTick(O.sim), mo: S.money, ev: O.ev };
  O.ev = [];
  ss.broadcast(m);
  onTick(m, true);
}
function simStep() {
  const now = Date.now();
  if (S.phase !== 'PLAY' || !O.sim) return;
  if (now < O.goAt) {
    // hooks swing during the count-in, but nobody can drop yet
    Object.values(O.sim.hooks).forEach(h => h.st === 'sw' && (h.ph += M.omegaOf(h) * STEP));
    return;
  }
  S.pl.forEach(id => {
    if (!isBot(id) || !O.sim.hooks[id]) return;
    const act = M.bot(O.sim, id, STEP);
    if (act && act.drop != null) M.drop(O.sim, id, act.drop, false);
    if (act && act.tnt) {
      const e = M.tnt(O.sim, id);
      if (e) onEvents([e]);
    }
  });
  if (O.evq && O.evq.length && now >= O.evq[0].at) onEvents(M.event(O.sim, O.evq.shift().k));
  onEvents(M.step(O.sim, STEP));
}
// owner loop: fixed 30 steps a second; a worker timer keeps it going in a hidden tab
let lastLoop = performance.now();
function loop() {
  const t = performance.now();
  const dt = Math.min(0.25, (t - lastLoop) / 1000);
  lastLoop = t;
  if (!ss.started || !ss.isOwner()) return;
  const now = Date.now();
  if ((S.phase === 'PLAY' || S.phase === 'SHOP') && !O.sim) {
    // I became the owner mid-match: carry on with the mine as I last saw it
    if (V) {
      O.sim = V;
      Object.values(O.sim.hooks).forEach(h => {
        h.hist = h.hist || [];
        h.taps = 0;
        if (h.da != null) h.a = h.da;
      });
      O.sim.nid = 1e6;
      O.goAt = D.go;
      O.endAt = D.end || now + 5000;
      O.shopAt = D.shop || now + 5000;
      O.acc = 0;
      V = null;
      S.on = [ss.me.id];
      ss.broadcast({ t: 'WHO' });
      push(true);
    } else toLobby();
    return;
  }
  if (S.phase === 'PLAY' && O.sim) {
    O.acc = Math.min(O.acc + dt, STEP * 8);
    while (O.acc >= STEP) {
      simStep();
      O.acc -= STEP;
    }
    if (now >= O.endAt) {
      finishRound();
      return;
    }
    flushTick(false);
    if (now - O.lastFull >= FULL_MS) push(true);
  } else if (S.phase === 'SHOP') {
    // bots bid now and then
    if (S.auc && Math.random() < dt * 0.5) {
      const b = S.pl.filter(id => isBot(id) && id !== S.auc.by && (S.money[id] || 0) >= S.auc.bid + 150 && S.auc.bid < 450);
      if (b.length && bid(b[Math.floor(Math.random() * b.length)], Math.random() < 0.5 ? 50 : 100)) push(false);
    }
    if (now >= O.shopAt) endShop();
  }
}
setInterval(loop, 16);
try {
  const tick = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},16)'], { type: 'text/javascript' })));
  tick.onmessage = loop;
} catch (err) {
  /* no workers here: the timer above still runs */
}

function onLeave() {
  if (S.phase === 'LOBBY') {
    ensureColors();
    push(false);
    return;
  }
  const here = ss.allIds();
  if (O.sim) Object.keys(O.sim.hooks).forEach(id => !isBot(id) && !here.includes(id) && M.leave(O.sim, id));
  S.ready = (S.ready || []).filter(id => isBot(id) || here.includes(id));
  if (S.phase !== 'END' && !present().some(id => !isBot(id))) {
    toLobby();
    return;
  }
  push(true);
  if (S.phase === 'SHOP') checkReady();
}
function checkReady() {
  const humans = present().filter(id => !isBot(id));
  if (humans.length && humans.every(id => S.ready.includes(id))) O.shopAt = Math.min(O.shopAt, Date.now() + 1200);
}
function setWatch(id, on) {
  const w = (S.watch || []).filter(x => ss.allIds().includes(x) || x === id);
  S.watch = on ? (w.includes(id) ? w : [...w, id]) : w.filter(x => x !== id);
  if (S.phase === 'LOBBY') ensureColors();
  push(false);
}
function onOwner(from, d) {
  // every message carries the sender's version (like pixel-fishing): the newest one seen in the
  // room goes into S.v, so everyone on an older copy is told to reopen the app
  if (typeof d.v === 'string' && /^\d+(\.\d+)*$/.test(d.v) && d.v.length < 16 && verGt(d.v, S.v || VER)) {
    S.v = d.v;
    if (verGt(d.v, VER)) showUpdate(d.v);
    push(false);
  }
  const inMatch = S.pl.includes(from) && S.phase !== 'LOBBY';
  const fresh = markOn(from);
  switch (d.t) {
    case 'HELLO':
      if (d.watch && !(S.watch || []).includes(from)) setWatch(from, true);
      else if (S.phase === 'LOBBY') {
        ensureColors();
        push(false);
      } else {
        if (fresh) push(false);
        syncTo(from);
      }
      break;
    case 'SEAT':
      setWatch(from, !!d.watch);
      break;
    case 'BENCH': {
      const id = String(d.id || '');
      if (from !== ss.ownerId() || id === from || !ss.allIds().includes(id)) return;
      setWatch(id, true);
      ss.send(id, { t: 'BENCHED' });
      break;
    }
    case 'COS': {
      const c = cleanCos(d.c);
      if (!c || JSON.stringify((S.cos || {})[from]) === JSON.stringify(c)) return;
      S.cos = { ...(S.cos || {}), [from]: c };
      push(false);
      break;
    }
    case 'LOOK': {
      const l = d.l;
      if (!window.F4TProgress || !F4TProgress.valid(l) || (l && !F4TProgress.HATS[l])) return;
      if ((S.look || {})[from] === l) return;
      S.look = { ...(S.look || {}), [from]: l };
      push(false);
      break;
    }
    case 'COLOR': {
      const c = d.c | 0;
      if (S.phase !== 'LOBBY' || c < 0 || c >= A.COLORS.length) return;
      // taken by someone still here (or a bot): no two people share a colour
      if (Object.entries(S.col).some(([id, v]) => v === c && id !== from && (isBot(id) || ss.allIds().includes(id)))) return;
      S.col = { ...S.col, [from]: c };
      push(false);
      break;
    }
    case 'DROP':
      if (S.phase !== 'PLAY' || !inMatch || !O.sim || Date.now() < O.goAt) return;
      M.drop(O.sim, from, Number(d.a));
      break;
    case 'TAP': {
      if (S.phase !== 'PLAY' || !inMatch || !O.sim) return;
      const now = Date.now();
      if (now - (O.tapAt[from] || 0) < TAP_MS) return;
      O.tapAt[from] = now;
      M.tap(O.sim, from);
      break;
    }
    case 'TNT': {
      if (S.phase !== 'PLAY' || !inMatch || !O.sim || Date.now() < O.goAt) return;
      const e = M.tnt(O.sim, from);
      if (e) onEvents([e]);
      break;
    }
    case 'BUY':
      if (S.phase !== 'SHOP' || !inMatch || !PRICES[d.k]) return;
      if (buy(from, d.k)) push(false);
      break;
    case 'BID':
      if (S.phase !== 'SHOP' || !inMatch) return;
      if (bid(from, d.add | 0)) push(false);
      break;
    case 'READY':
      if (S.phase !== 'SHOP' || !inMatch || S.ready.includes(from)) return;
      S.ready = [...S.ready, from];
      checkReady();
      push(false);
      break;
    // host only
    case 'SET': {
      if (from !== ss.me.id || S.phase !== 'LOBBY') return;
      const s = { ...S.settings };
      SET_KEYS.forEach(k => okSet(k, d[k]) && (s[k] = d[k]));
      S.settings = s;
      saveOwner();
      push(false);
      break;
    }
    case 'QUEUE': {
      // only while a later round of this match is still to come
      const later = S.phase === 'SHOP' || (S.phase === 'PLAY' && S.rnd < S.settings.rounds);
      if (S.pl.includes(from) || !later) return;
      const q = (S.q || []).filter(x => x !== from && ss.allIds().includes(x));
      S.q = d.on ? [...q, from] : q;
      if (d.on && (S.watch || []).includes(from)) S.watch = S.watch.filter(x => x !== from);
      push(false);
      break;
    }
    case 'START':
      if (from === ss.me.id && (S.phase === 'LOBBY' || S.phase === 'END')) startMatch();
      break;
    case 'LOBBY':
      if (from === ss.me.id && S.phase !== 'LOBBY') toLobby();
      break;
    default:
  }
}
function toOwner(data) {
  if (ss.isOwner()) onOwner(ss.me.id, data);
  else ss.send(ss.ownerId(), { ...data, v: VER });
}

// ---------------------------------------------------------------- my record, badges + hats (this device)
const BADGE_LIST = [
  ['gold', '🪙', 'gold', 1],
  ['gem', '💎', 'gem', 1],
  ['big', '🥇', 'big', 1],
  ['tug', '🪢', 'tug', 1],
  ['boom', '🧨', 'boom', 1],
  ['g10', '🎮', 'g', 10],
  ['rich', '💰', 'best', 2500],
  ['champ', '🏆', 'cw', 1],
  ['champ5', '👑', 'cw', 5],
  ['mole', '🐹', 'mole', 5],
  ['chest', '🎁', 'box', 10],
  ['chain', '💥', 'chain', 4],
  ['shield', '🛡️', 'block', 1],
  ['tug10', '💪', 'tug', 10],
  ['round1k', '⚡', 'rbest', 1000],
  ['gold100', '⛏️', 'gold', 100],
  ['gem25', '💠', 'gem', 25],
  ['g50', '🎖️', 'g', 50],
  ['maps', '🗺️', 'mapsN', 6],
];
const PROG = window.F4TProgress.create({
  key: 'hook-havoc-me',
  lookKey: 'hook-havoc-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, cw: 0, gold: 0, gem: 0, big: 0, tug: 0, boom: 0, best: 0, lastG: 0, mole: 0, box: 0, chain: 0, block: 0, rbest: 0, catchMax: 0, tugM: 0, total: 0, maps: 0, mapsN: 0, lastR: '' },
  badges: BADGE_LIST.map(([id, icon, k, n]) => ({ id, icon, need: [k, n], name: () => tr(`badge.${id}`), how: () => tr(`need.${id}`) })),
  looks: [
    { id: 'band' },
    { id: 'flower', badge: 'gold' },
    { id: 'beanie', badge: 'gem' },
    { id: 'cowboy', badge: 'tug' },
    { id: 'propeller', badge: 'boom' },
    { id: 'viking', badge: 'big' },
    { id: 'party', badge: 'g10' },
    { id: 'wizard', badge: 'rich' },
    { id: 'top', badge: 'champ' },
    { id: 'crown', badge: 'champ5' },
  ],
  onLook: l => toOwner({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.over = '';
    bagV++;
    render();
  },
  line: r => (r.g ? tr('rec.line', { g: r.g, w: r.cw, b: r.best }) : ''),
});
let lookSent = 0;
function syncLook() {
  if (!ss.me.id || !ss.ownerId() || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toOwner({ t: 'LOOK', l: PROG.look });
}
// counted from what I see happen to me in real matches
function recEvent(e) {
  if (S.phase !== 'PLAY' || !S.pl.includes(ss.me.id)) return;
  const r = PROG.rec;
  if (e.e === 'got' && e.id === ss.me.id) {
    const K2 = M.KINDS[e.k] || {};
    const ch = {};
    if (K2.gold) ch.gold = r.gold + 1;
    if (K2.gem) ch.gem = r.gem + 1;
    if (K2.move) ch.mole = r.mole + 1;
    if (e.k === 'box') ch.box = r.box + 1;
    if (e.k === 'g4') ch.big = r.big + 1;
    if (Object.keys(ch).length) PROG.set(ch);
    if (e.v > 0) recMax('catchMax', e.v | 0, `${e.v}$`);
  } else if (e.e === 'tugwin' && e.id === ss.me.id) PROG.set({ tug: r.tug + 1 });
  else if (e.e === 'boom' && e.id === ss.me.id && e.vs && e.vs.length) PROG.set({ boom: r.boom + 1 });
  else if (e.e === 'block' && e.id === ss.me.id) PROG.set({ block: r.block + 1 });
  else if (e.e === 'blast' && e.id === ss.me.id && Array.isArray(e.gone) && e.gone.length > r.chain) PROG.set({ chain: e.gone.length });
}
// a personal best: saved at once, and a toast when it beats an earlier one
function recMax(key, v, show) {
  const old = Number(PROG.rec[key]) || 0;
  if (!(v > old)) return;
  PROG.set({ [key]: v });
  if (old > 0) K.toast(tr('rec.new', { r: tr(`rec.${key}`), v: show }), 'info');
}
// end of a round I played: best round, maps seen
function recRound() {
  const key = `${S.gid}:${S.rnd}`;
  if (PROG.rec.lastR === key || !S.pl.includes(ss.me.id)) return;
  const i = M.MAPS.indexOf(curMap());
  const maps = (PROG.rec.maps | 0) | (i >= 0 ? 1 << i : 0);
  let n = 0;
  for (let b = maps; b; b >>= 1) n += b & 1;
  PROG.set({ lastR: key, maps, mapsN: n });
  const gain = (S.gain || {})[ss.me.id] || 0;
  recMax('rbest', gain, `${gain}$`);
}
function recMatch() {
  if (PROG.rec.lastG === S.gid) return;
  const mine = S.money[ss.me.id] || 0;
  const won = S.champ === ss.me.id;
  const tugs = ((S.st || {})[ss.me.id] || {}).tug || 0;
  const oldBest = PROG.rec.best;
  PROG.set({ lastG: S.gid, g: PROG.rec.g + 1, cw: PROG.rec.cw + (won ? 1 : 0), best: Math.max(PROG.rec.best, mine), total: (PROG.rec.total || 0) + mine, tugM: Math.max(PROG.rec.tugM || 0, tugs) }, true);
  if (oldBest > 0 && mine > oldBest) K.toast(tr('rec.new', { r: tr('rec.best'), v: `${mine}$` }), 'info');
  // wardrobe coins: 1 per 10$, +50 for a win
  lastXu = Math.round(mine / 10) + (won ? 50 : 0);
  BAG.xu += lastXu;
  saveBag();
}

// ---------------------------------------------------------------- wardrobe: coins, owned items, what I wear (this device)
const L = window.HH_LOOKS;
const BAG_KEY = 'hook-havoc-bag';
let lastXu = 0;
let bagV = 0; // bumps on every change, for render keys
const BAG = (() => {
  const b = { xu: 0, own: {}, on: {}, play: 0, fbAt: 0, fbText: '' };
  try {
    const s = JSON.parse(localStorage.getItem(BAG_KEY) || 'null');
    if (s && typeof s === 'object') {
      if (s.xu >= 0) b.xu = Math.floor(s.xu);
      if (s.own && typeof s.own === 'object') Object.keys(s.own).forEach(k => /^[a-z]+:[a-z0-9]+$/.test(k) && (b.own[k] = 1));
      if (s.on && typeof s.on === 'object') L.CATS.forEach(c => L.has(c, s.on[c]) && (b.on[c] = s.on[c]));
      if (s.play >= 0) b.play = +s.play;
      if (s.fbAt >= 0 && s.fbAt <= b.play) b.fbAt = +s.fbAt;
      if (typeof s.fbText === 'string') b.fbText = s.fbText.slice(0, 120);
    }
  } catch (err) {
    /* storage blocked: the bag lasts until the tab closes */
  }
  return b;
})();
function saveBag() {
  bagV++;
  try {
    localStorage.setItem(BAG_KEY, JSON.stringify(BAG));
  } catch (err) {
    /* storage blocked */
  }
}
const itemOf = (cat, id) => L.COS[cat].find(x => x.id === id);
const owns = (cat, it) => it === L.COS[cat][0] || !!BAG.own[`${cat}:${it.id}`] || (!!it.b && PROG.has(it.b));
// what I wear: only things I own (a badge item stays on even if the record was wiped)
function myCos() {
  const c = {};
  L.CATS.forEach(cat => {
    const it = itemOf(cat, BAG.on[cat]);
    c[cat] = it && owns(cat, it) ? it.id : L.def(cat);
  });
  return c;
}
function cleanCos(c) {
  if (!c || typeof c !== 'object') return null;
  const out = {};
  L.CATS.forEach(cat => (out[cat] = L.has(cat, c[cat]) ? c[cat] : L.def(cat)));
  return out;
}
function cosOf(id) {
  if (isBot(id)) return L.BOT[(botNo(id) - 1) % L.BOT.length];
  if (id === ss.me.id) return myCos();
  return (S.cos || {})[id] || cleanCos({});
}
let cosSent = 0;
function syncCos(force) {
  if (!ss.me.id || !ss.ownerId()) return;
  const c = myCos();
  if (JSON.stringify((S.cos || {})[ss.me.id]) === JSON.stringify(c)) return;
  if (!force && Date.now() - cosSent < 2500) return;
  cosSent = Date.now();
  toOwner({ t: 'COS', c });
}
function equip(cat, id) {
  BAG.on[cat] = id;
  saveBag();
  syncCos(true);
}
const nm2 = it => it.n[I.lang === 'vi' ? 1 : 0];
// feedback gifts: items with fb:1 are not sold; after FB_PLAY of play since the last gift, real feedback
// (at least FB_MIN characters, polite, not a repeat) unlocks the one picked. Pattern: CODE-GRAPH §4 "Quà góp ý".
const FB_PLAY = 30 * 60 * 1000;
const FB_MIN = 20;
const fbLeft = () => Math.max(0, FB_PLAY - (BAG.play - BAG.fbAt));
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
}
function fbCheck(text) {
  if (text.length < FB_MIN) return tr('fb.short', { n: FB_MIN });
  if (BAG.fbText && BAG.fbText === text.toLowerCase().replace(/\s+/g, ' ').slice(0, 120)) return tr('fb.same');
  return '';
}
function fbGift(cat, it) {
  if (fbLeft() > 0 || !window.F4TFeedback) return;
  window.F4TFeedback.open({
    game: GAME_NAME,
    lang: I.lang,
    check: fbCheck,
    onSent: text => {
      BAG.own[`${cat}:${it.id}`] = 1;
      BAG.fbAt = BAG.play;
      BAG.fbText = text.toLowerCase().replace(/\s+/g, ' ').slice(0, 120);
      equip(cat, it.id);
      sound.tone([659, 880, 1175], 0.08, 'triangle', 0.05);
      K.toast(tr('fb.got', { i: nm2(it) }), 'info');
      keysR.over = '';
      render();
    },
  });
}
// time played (app open and visible), saved every 30 s
let playTick = 0;
setInterval(() => {
  if (!ss.started || document.hidden) return;
  BAG.play += 1000;
  if (++playTick % 30 === 0) saveBag();
  if (wardOpen) document.querySelectorAll('#overlay .wi button[data-fb]').forEach(fbBtn);
}, 1000);

// ---------------------------------------------------------------- client state
const D = { go: 0, end: 0, shop: 0 };
let V = null; // the mine as I see it (the owner draws O.sim itself)
let mine = null; // my local guess right after I drop: { a, at }
const fx = []; // explosions and popups: { k, x, y, at, ... }
const parts = []; // explosion bits (capped)
// after the seats change (round start) my seat is highlighted for a few seconds
const ROUND_HI = 4000;
let rushEnd = 0; // gold rush banner until then (performance.now time)
let shakeUntil = 0; // earthquake screen shake
let hiUntil = 0;
let prev = { phase: '', gid: 0, rnd: 0, pl: [] };
let updShown = false;

const inGame = () => S.phase !== 'LOBBY' && S.pl.includes(ss.me.id);
const watchingMe = () => (S.watch || []).includes(ss.me.id);
const isSpectator = () => S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id);
const queued = () => (S.q || []).includes(ss.me.id);
// a spectator can line up while a later round of this match is still to come
const canQueue = () => isSpectator() && (S.phase === 'SHOP' || (S.phase === 'PLAY' && S.rnd < S.settings.rounds));
const colIdx = id => (S.col[id] ?? 0) % A.COLORS.length;
const colorOf = id => A.COLORS[colIdx(id)];
const view = () => (S.phase === 'LOBBY' ? PR : ss.isOwner() ? O.sim : V);
const myHook = () => {
  const v = view();
  return v && v.hooks[ss.me.id];
};
const verGt = (a, b) => {
  const x = String(a).split('.').map(Number);
  const y = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0);
  return false;
};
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

function applyState(s, tm = {}, sim = null, mine2 = false) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  if (!mine2 && typeof s.v === 'string' && /^\d+(\.\d+)*$/.test(s.v) && verGt(s.v, VER)) showUpdate(s.v);
  S = s;
  const now = Date.now();
  D.go = tm.go ? now + tm.go : 0;
  D.end = tm.end ? now + tm.end : 0;
  D.shop = tm.shop ? now + tm.shop : 0;
  const newRound = S.rnd !== prev.rnd || S.gid !== prev.gid;
  if (sim && !ss.isOwner()) {
    const old = V;
    V = M.unpack(sim);
    // keep the smooth view of hooks and moles across a full sync
    if (old && !newRound)
      Object.entries(V.hooks).forEach(([id, h]) => {
        const o = old.hooks[id];
        if (o) Object.assign(h, { ph: o.ph, da: o.da, dl: o.dl });
      });
  } else if (S.phase === 'LOBBY') V = null;
  if (newRound) {
    mine = null;
    fx.length = 0;
    parts.length = 0;
  }
  if (S.phase === 'PLAY' && prev.phase !== 'PLAY') sound.start();
  if (S.phase === 'PLAY' && newRound && window.HH_MAPS) K.toast(tr('toast.map', { i: (HH_MAPS[curMap()] || { icon: '🌙' }).icon, m: tr(`map.${curMap()}`) }), 'info');
  if (S.phase === 'PLAY' && S.rnd === 1 && newRound) PROG.clearFresh();
  if (S.phase === 'PLAY' && newRound) hiUntil = performance.now() + ROUND_HI;
  if (S.phase === 'PLAY' && newRound && S.rnd > 1 && S.pl.includes(ss.me.id) && !(prev.pl || []).includes(ss.me.id)) K.toast(tr('q.in'), 'info');
  if (S.phase !== 'PLAY' && prev.phase === 'PLAY') sound.tone([523, 392, 523, 659], 0.12, 'triangle', 0.05);
  if (prev.phase === 'PLAY' && (S.phase === 'SHOP' || S.phase === 'END')) recRound();
  if (S.phase === 'END' && prev.phase !== 'END') {
    lastXu = 0;
    if (S.pl.includes(ss.me.id)) recMatch();
    if (S.champ === ss.me.id) {
      sound.win();
      K.confetti(90);
    }
  }
  if (S.phase === 'LOBBY' && prev.phase !== 'LOBBY') newPractice();
  prev = { phase: S.phase, gid: S.gid, rnd: S.rnd, pl: S.pl };
  syncLook();
  syncCos();
  render();
}
function onTick(m, own) {
  if (!own && !ss.isOwner()) {
    if (!V) return;
    if ((m.n | 0) < V.n) return;
    M.applyTick(V, m);
    const now = Date.now();
    Object.values(V.hooks).forEach(h => (h.ophAt = now));
  }
  if (m.mo && typeof m.mo === 'object') S.money = m.mo;
  (Array.isArray(m.ev) ? m.ev : []).forEach(e => onEvent(e, own));
  if (mine) {
    const h = myHook();
    if (h && h.st !== 'sw') mine = null;
  }
  updateMoney();
}
function onClient(from, d) {
  if (from !== ss.ownerId() && from !== ss.me.id) return;
  if (d.t === 'STATE') {
    if (from !== ss.me.id) applyState(d.s, d.tm, d.sim);
  } else if (d.t === 'TK' && from !== ss.me.id) onTick(d, false);
  else if (d.t === 'BENCHED') benched();
  else if (d.t === 'WHO' && from !== ss.me.id) toOwner({ t: 'HELLO', watch: wantWatch });
}

// ---------------------------------------------------------------- events → sound, effects, feed
const big = k => ['g4', 'g5', 'gem', 'mgem'].includes(k);
function onEvent(e, own) {
  if (!e || typeof e !== 'object') return;
  const v = view();
  const meIn = e.id === ss.me.id;
  if (!own && V) {
    // the mine on my side follows what the owner did
    if (e.e === 'got' || e.e === 'boom') M.removeItem(V, e.i);
    if (e.e === 'evt') M.applyEvent(V, e);
    if (e.e === 'crack') {
      const o = M.itemById(V, e.i);
      if (o) o.hp = e.hp;
    }
    if (e.e === 'blast' && Array.isArray(e.gone)) e.gone.forEach(i => M.removeItem(V, i));
  }
  recEvent(e);
  const h = v && v.hooks[e.id];
  if (e.e === 'got') {
    if (h && e.v) catchFx(cosOf(e.id).fx, h.px, M.PY - 18);
    const bad = M.KINDS[e.k] && M.KINDS[e.k].bad;
    if (h) fx.push({ k: 'pop', x: h.px, y: M.PY - 30, at: performance.now(), txt: bad ? `💀 ${e.v || 0}$` : e.bonus === 'tnt' ? '+🧨' : e.bonus === 'pw' ? '+💪' : `+${e.v}$${e.x2 ? ' ×2' : ''}`, col: bad ? '#ff5a6a' : colorOf(e.id) });
    if (bad) {
      if (meIn) sound.tone([330, 262, 196], 0.1, 'sawtooth', 0.04);
      feed('feed.bad', e.id, '', -(e.v || 0));
    } else if (meIn) sound.tone(e.v >= 400 ? [784, 988, 1319] : e.v >= 100 ? [659, 880] : [330, 392], 0.07, 'triangle', 0.05);
    if (big(e.k) || e.bonus) feed(e.bonus ? `bonus.${e.bonus}` : 'feed.big', e.id, '', e.v);
  } else if (e.e === 'grab') {
    if (meIn) sound.tone([e.k === 'r1' || e.k === 'r2' ? 160 : 520], 0.05, 'square', 0.03);
  } else if (e.e === 'tug') {
    sound.tone([300, 360, 300, 360], 0.05, 'square', 0.03);
    const ids = Array.isArray(e.ids) ? e.ids : [e.id, e.vs];
    if (ids.includes(ss.me.id) && (ids.length <= 2 || e.id === ss.me.id)) K.toast(tr(M.KINDS[e.k] && M.KINDS[e.k].crowd ? 'toast.crowd' : 'toast.tug'), 'info');
  } else if (e.e === 'tugwin') {
    feed('feed.tug', e.id, e.vs);
    if (meIn) sound.tone([523, 659, 784], 0.08, 'triangle', 0.05);
  } else if (e.e === 'block') {
    feed('feed.block', e.id, e.by);
    if (h) fx.push({ k: 'pop', x: e.x, y: e.y - 20, at: performance.now(), txt: '🛡', col: colorOf(e.id) });
    sound.tone([660, 990], 0.06, 'triangle', 0.04);
  } else if (e.e === 'evt') {
    K.toast(tr(`evt.${e.k}`), 'info');
    if (e.k === 'rush') rushEnd = performance.now() + (+e.s || M.RUSH_S) * 1000;
    if (e.k === 'quake') shakeUntil = performance.now() + 900;
    sound.tone(e.k === 'quake' ? [110, 90, 70, 60] : e.k === 'rush' ? [784, 988, 1175, 1568] : [880, 1175, 1568], 0.09, e.k === 'quake' ? 'sawtooth' : 'triangle', 0.05);
  } else if (e.e === 'crack') {
    boomAt(e.x, e.y, 0.8);
    fx.push({ k: 'pop', x: e.x, y: e.y - 40, at: performance.now(), txt: `💥 ${e.hp}/${M.LODE_HP}`, col: '#ffd36a' });
  } else if (e.e === 'throw') {
    sound.tone([900, 600], 0.06, 'sawtooth', 0.02);
  } else if (e.e === 'boom' || e.e === 'blast') {
    boomAt(e.x, e.y, e.e === 'blast' ? 1.4 : 1);
    if (e.e === 'boom' && e.vs && e.vs.length && e.vs[0] !== e.id) feed('feed.boom', e.id, e.vs[0], e.v);
  }
}
// the catch effect a player wears: a small burst over their winch
function catchFx(kind, x, y) {
  const F = L.FX[kind];
  if (!F || ss.displayMode === 'MINIMIZED' || PERF.slow) return;
  const t = performance.now();
  for (let i = 0; i < F.n && parts.length < 90; i++) {
    const a = F.burst ? (i / F.n) * Math.PI * 2 : -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const v = F.burst ? 150 + Math.random() * 40 : 90 + Math.random() * 120;
    parts.push({ x, y: F.burst ? y - 30 : y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - F.up * 0.4, at: t, c: F.c[i % F.c.length], sh: F.sh, s: 4 + Math.random() * 2, life: 1.1, g: F.burst ? 60 : 300 });
  }
}
function boomAt(x, y, s) {
  if (x == null) return;
  const t = performance.now();
  fx.push({ k: 'boom', x, y, at: t, s });
  if (ss.displayMode !== 'MINIMIZED' && !PERF.slow)
    for (let i = 0; i < 14 && parts.length < 60; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 80 + Math.random() * 220 * s;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, at: t, c: i % 3 ? '#ffb84d' : '#8a8db8' });
    }
  sound.tone([120, 80, 50], 0.12, 'sawtooth', 0.06);
}
// the feed: helmet colours instead of names (no name iframes come and go)
const feedBox = () => $('#feed');
function face(id) {
  const img = el('img', 'face');
  img.src = A.avatarUrl(colIdx(id));
  img.alt = '';
  img.draggable = false;
  return img;
}
function feed(key, a, b, v) {
  if (ss.displayMode === 'MINIMIZED') return;
  const row = el('div', 'fr');
  row.append(face(a), el('span', null, tr(key, { v: v || 0 })));
  if (b) row.append(face(b));
  const box = feedBox();
  box.prepend(row);
  while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => row.remove(), 5000);
}

// ---------------------------------------------------------------- lobby practice (my browser only)
let PR = null;
let prAt = 0;
let prMap = '';
const curMap = () => (M.MAPS.includes(S.mp) ? S.mp : 'night');
function newPractice() {
  if (!ss.me.id) return;
  PR = M.create([ss.me.id], Math.random, { [ss.me.id]: { tnt: 3 } }, curMap());
  prMap = curMap();
  prAt = Date.now();
}
function practiceStep(dt) {
  if (S.phase !== 'LOBBY' || !ss.started) return;
  if (!PR || PR.items.length < 6 || Date.now() - prAt > 90000 || prMap !== curMap()) newPractice();
  if (!PR) return;
  M.step(PR, dt).forEach(e => {
    if (e.e === 'got') {
      const h = PR.hooks[e.id];
      if (h) fx.push({ k: 'pop', x: h.px, y: M.PY - 30, at: performance.now(), txt: e.bonus === 'tnt' ? '+🧨' : e.bonus === 'pw' ? '+💪' : `+${e.v}$`, col: colorOf(e.id) });
      if (h && e.v) catchFx(myCos().fx, h.px, M.PY - 18);
      sound.tone(e.v >= 400 ? [784, 988, 1319] : [659, 880], 0.06, 'triangle', 0.04);
    } else if (e.e === 'boom' || e.e === 'blast') boomAt(e.x, e.y, e.e === 'blast' ? 1.4 : 1);
  });
}

// ---------------------------------------------------------------- input
function canAct() {
  if (!ss.started || isSpectator()) return false;
  if (S.phase === 'LOBBY') return !!PR;
  return S.phase === 'PLAY' && inGame() && Date.now() >= D.go;
}
function shownAngle(h) {
  return h.da != null && !ss.isOwner() && S.phase !== 'LOBBY' ? h.da : h.a;
}
function act() {
  if (!canAct()) return;
  const h = myHook();
  if (!h) return;
  if (S.phase === 'LOBBY') {
    if (h.st === 'sw') M.drop(PR, ss.me.id, h.a, false);
    return;
  }
  if (h.st === 'sw' && !mine) {
    const a = shownAngle(h);
    if (!ss.isOwner()) mine = { a, at: performance.now() };
    toOwner({ t: 'DROP', a: Math.round(a * 1000) / 1000 });
    sound.tone([440], 0.03, 'square', 0.02);
  } else if (h.st === 'tug') {
    toOwner({ t: 'TAP' });
    sound.tone([260 + Math.random() * 60], 0.02, 'square', 0.015);
    pulse();
  }
}
function boom() {
  if (!canAct()) return;
  const h = myHook();
  if (!h || h.tnt <= 0) return;
  if (S.phase === 'LOBBY') {
    if (h.it) M.tnt(PR, ss.me.id);
    return;
  }
  toOwner({ t: 'TNT' });
}
let pulseAt = 0;
function pulse() {
  pulseAt = performance.now();
}
const ACT_KEYS = ['Space', 'ArrowDown', 'KeyS', 'Enter'];
const TNT_KEYS = ['ArrowUp', 'KeyW', 'KeyT'];
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  if (e.key === 'Escape') {
    if (helpOpen) setHelp(false);
    else if (wardOpen) setWard(false);
    return;
  }
  if (ACT_KEYS.includes(e.code)) {
    if (e.target && e.target.tagName === 'BUTTON' && e.code !== 'Space' && e.code !== 'ArrowDown') return;
    e.preventDefault();
    // holding the key does not repeat a drop, but it does count in a tug (fair: same rate cap)
    if (!e.repeat) act();
    return;
  }
  if (TNT_KEYS.includes(e.code)) {
    e.preventDefault();
    if (!e.repeat) boom();
  }
});
const cv = $('#mine');
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  cv.focus();
  act();
});
cv.addEventListener('contextmenu', e => e.preventDefault());
const bindBtn = (b, fn) =>
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    e.stopPropagation();
    fn();
  });
bindBtn($('#b-drop'), act);
bindBtn($('#b-tnt'), boom);

// ---------------------------------------------------------------- layout: one design box scaled to the frame
const LAY = { land: { W: 1000, H: 660, CW: 1000, CH: 608 }, port: { W: 540, H: 640, CW: 540, CH: 328 } };
let mode = 'land';
let stageScale = 1;
function fit() {
  const w = window.innerWidth || 1000;
  const h = window.innerHeight || 660;
  const m = w / h < 1.05 ? 'port' : 'land';
  const L = LAY[m];
  stageScale = Math.min(w / L.W, h / L.H);
  const st = $('#stage');
  st.style.width = `${L.W}px`;
  st.style.height = `${L.H}px`;
  st.style.transform = `translate(-50%, -50%) scale(${stageScale})`;
  if (m !== mode) {
    mode = m;
    document.body.classList.toggle('port', m === 'port');
    Object.keys(keysR).forEach(k => (keysR[k] = ''));
  }
  resize();
  render();
}
window.addEventListener('resize', fit);

// ---------------------------------------------------------------- drawing
const g = cv.getContext('2d');
let dpr = 1;
let k = 1; // canvas pixels per world unit
// performance: the canvas never holds more than PERF.budget pixels, and a machine that cannot
// keep up (frames over 24 ms for 2 s) switches to a smaller canvas and draws every other frame
const PERF = { budget: 1.4e6, cap: 2, slow: false, ema: 16, last: 0, n: 0, odd: false };
function perfFrame(t) {
  if (PERF.last) {
    PERF.ema = PERF.ema * 0.95 + Math.min(100, t - PERF.last) * 0.05;
    if (PERF.ema <= 24) PERF.n = 0;
    else if (!PERF.n) PERF.n = t;
    if (!PERF.slow && PERF.n && t - PERF.n > 2000) {
      PERF.slow = true;
      PERF.cap = 1;
      PERF.budget = 0.6e6;
      resize();
    }
  }
  PERF.last = t;
  PERF.odd = !PERF.odd;
  return !PERF.slow || PERF.ema > 26 || PERF.odd;
}
function resize() {
  const L = LAY[mode];
  const cssW = L.CW * stageScale;
  const cssH = L.CH * stageScale;
  dpr = Math.min(PERF.cap, window.devicePixelRatio || 1);
  if (cssW * cssH * dpr * dpr > PERF.budget) dpr = Math.sqrt(PERF.budget / (cssW * cssH));
  // round the scale so cached sprites are reused across small resizes
  k = Math.max(0.2, Math.round(((cssW * dpr) / M.W) * 20) / 20);
  const w = Math.round(M.W * k);
  const h = Math.round(M.H * k);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
}

const tags = new Map();
function tagFor(id) {
  if (tags.has(id)) return tags.get(id);
  const t = el('div', 'tag');
  const n = el('div', 'tagn');
  n.append(K.nameFrame(f4t, id, { fontSize: '13px', color: '#f6f8ff', textAlign: 'center' }));
  t.append(n);
  $('#tags').append(t);
  tags.set(id, t);
  return t;
}
function placeTags(v) {
  const L = LAY[mode];
  const s = L.CW / M.W;
  const shown = new Set();
  if (v && ss.displayMode !== 'MINIMIZED')
    Object.entries(v.hooks).forEach(([id, h]) => {
      if (isBot(id)) return;
      shown.add(id);
      const t = tagFor(id);
      const me = id === ss.me.id;
      if (t.classList.contains('me') !== me) t.classList.toggle('me', me);
      const hi = me && performance.now() < hiUntil;
      if (t.classList.contains('hi') !== hi) t.classList.toggle('hi', hi);
      const tf = `translate3d(${Math.round(h.px * s - 55)}px, ${Math.round(Math.max(0, (M.PY - 74) * s))}px, 0)`;
      if (t.style.transform !== tf) t.style.transform = tf;
    });
  tags.forEach((t, id) => {
    const vis = shown.has(id) ? 'visible' : 'hidden';
    if (t.style.visibility !== vis) t.style.visibility = vis;
  });
}

// sprites are painted on first use; paint them a few per frame ahead of time (lobby, count-in)
// so the first frames of a round have no long task
const warmQ = [];
let warmK = '';
function warmUp() {
  const key = `${k}|${curMap()}`;
  if (warmK === key) return;
  warmK = key;
  warmQ.length = 0;
  const mp = curMap();
  warmQ.push(() => A.bg(k, PERF.slow, mp), () => A.flash(k));
  Object.keys(M.KINDS).forEach(kind => [0, 1, 2, 3].forEach(v => (v < 3 || M.KINDS[kind].move) && (!v || !M.KINDS[kind].crowd) && warmQ.push(() => curMap() === mp && A.item(kind, v, k, mp))));
  A.COLORS.forEach((_, ci) => [0, 1].forEach(f => warmQ.push(() => A.rig(ci, k, f))));
}
let lastFrame = performance.now();
function frame(t) {
  const dt = Math.min(0.05, (t - lastFrame) / 1000);
  lastFrame = t;
  warmUp();
  for (let i = 0; i < 2 && warmQ.length; i++) warmQ.shift()();
  practiceStep(dt);
  stepView(dt);
  if (perfFrame(t)) {
    try {
      draw(t);
    } catch (err) {
      if (dev) console.error(err);
    }
  }
  requestAnimationFrame(frame);
}
// clients: ease the hooks and moles towards what the owner last said
function stepView(dt) {
  if (ss.isOwner() || S.phase === 'LOBBY' || !V) return;
  const now = Date.now();
  const ease = 1 - Math.exp(-dt * 16);
  Object.entries(V.hooks).forEach(([id, h]) => {
    if (h.st === 'sw') {
      if (h.ph == null) h.ph = h.oph || 0;
      h.ph += M.omegaOf(h) * dt;
      const target = (h.oph || 0) + (M.omegaOf(h) * (now - (h.ophAt || now))) / 1000;
      let d = target - h.ph;
      d -= Math.round(d / (Math.PI * 2)) * Math.PI * 2;
      if (Math.abs(d) > 1) h.ph += d;
      else h.ph += d * Math.min(1, dt * 4);
      h.da = M.angleOf(h);
      h.dl = h.dl == null ? M.ROPE0 : h.dl + (M.ROPE0 - h.dl) * ease;
    } else {
      h.da = h.da == null ? h.a : h.da + (h.a - h.da) * Math.min(1, ease * 1.5);
      h.dl = h.dl == null ? h.len : h.dl + (h.len - h.dl) * ease;
    }
    // my own drop, shown at once while the owner hears about it
    if (id === ss.me.id && mine) {
      const age = (performance.now() - mine.at) / 1000;
      if (age > 1.2) mine = null;
      else {
        // go down until the first thing the owner will most likely hit
        if (!mine.stop) {
          let L = mine.len || M.ROPE0;
          const target = M.ROPE0 + M.V_OUT * age;
          while (L < target) {
            L = Math.min(target, L + 8);
            const p = M.tipOf(h, L, mine.a);
            if (p.x < 0 || p.x > M.W || p.y > M.H - 4 || V.items.some(o => !o.by && Math.hypot(o.x - p.x, o.y - p.y) < o.r + 9)) {
              mine.stop = true;
              break;
            }
          }
          mine.len = L;
        }
        h.da = mine.a;
        h.dl = mine.len;
      }
    }
  });
  V.items.forEach(o => {
    if (o.tx == null) return;
    if (o.vx && !o.by) {
      o.tx += o.vx * dt;
      if (o.tx < o.x0 || o.tx > o.x1) o.vx = -o.vx;
    }
    o.x += (o.tx - o.x) * ease;
    o.y += (o.ty - o.y) * ease;
  });
  V.fly.forEach(f => (f.t = Math.max(0, f.t - dt)));
}
// where a hook is drawn: the owner sees the real mine, clients the eased one
function hookAt(h) {
  if (ss.isOwner() || S.phase === 'LOBBY' || h.da == null) return { a: h.a, len: h.len };
  return { a: h.da, len: h.dl };
}
function draw(t) {
  if (!cv.width) return;
  const v = view();
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(A.bg(k, PERF.slow, curMap()), 0, 0);
  // an earthquake shakes the view for a moment
  const qk = performance.now() < shakeUntil && !PERF.slow ? (shakeUntil - performance.now()) / 900 : 0;
  g.setTransform(k, 0, 0, k, qk ? Math.sin(t / 22) * 7 * qk * k : 0, qk ? Math.cos(t / 31) * 4 * qk * k : 0);
  if (!v) {
    placeTags(null);
    return;
  }
  const now = performance.now();
  const wob = Math.floor(t / 180) & 1;
  // free items first
  const held = {};
  Object.entries(v.hooks).forEach(([id, h]) => h.it && (held[h.it] = id));
  v.items.forEach(o => {
    if (held[o.i]) return;
    drawItem(o, wob);
  });
  // ropes, claws and what they carry
  const tugged = {};
  v.tugs.forEach(tg => (tugged[tg.i] = tg));
  Object.entries(v.hooks).forEach(([id, h]) => {
    try {
      const { a, len } = hookAt(h);
      const p = M.tipOf(h, len, a);
      const col = colorOf(id);
      const cs = cosOf(id);
      L.rope(g, h.px, M.PY, p.x, p.y, col, cs.rope, now, PERF.slow);
      if (h.st === 'sw' && id === ss.me.id && S.phase !== 'SHOP') {
        // my aim line, on every device: never thinner than ~2 screen pixels (an iPad frame
        // shrinks the 1000-wide world well below 1:1, where a 1.5 line vanished)
        const px = 1 / Math.max(0.2, k);
        g.strokeStyle = 'rgba(255,255,255,.3)';
        g.setLineDash([Math.max(5, 6 * px), Math.max(7, 8 * px)]);
        g.lineWidth = Math.max(1.5, 2 * px);
        g.beginPath();
        g.moveTo(p.x, p.y);
        const far = M.tipOf(h, 640, a);
        g.lineTo(far.x, far.y);
        g.stroke();
        g.setLineDash([]);
      }
      const o = h.it ? v.items.find(x => x.i === h.it) : null;
      if (o && !tugged[o.i] && !ss.isOwner() && S.phase !== 'LOBBY') {
        // clients draw a carried item at the end of the eased rope
        drawItem(o, wob, p.x, p.y + o.r * 0.6);
      } else if (o && (!tugged[o.i] || tugged[o.i].a === id)) drawItem(o, wob);
      A.claw(g, p.x, p.y, -a, col, h.st === 'sw' || (h.st === 'back' && !h.it), cs.claw);
    } catch (err) {
      if (dev) console.error(err);
    }
  });
  // tug bars
  v.tugs.forEach(tg => {
    const o = v.items.find(x => x.i === tg.i);
    if (!o) return;
    const w = 120;
    const x0 = o.x - w / 2;
    const y0 = o.y + o.r + 14;
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.beginPath();
    g.roundRect(x0 - 3, y0 - 3, w + 6, 16, 8);
    g.fill();
    g.font = '800 15px "Baloo 2", sans-serif';
    g.textAlign = 'center';
    if (tg.x) {
      // crowd tug: one slice per puller, sized by their pulls so far
      const ids = M.tugIds(tg);
      const sc = ids.map((_, k) => Math.max(0.5, (tg.s || [])[k] || 0));
      const sum = sc.reduce((a2, b2) => a2 + b2, 0);
      let x = x0;
      ids.forEach((id, k) => {
        const ww = (w * sc[k]) / sum;
        g.fillStyle = colorOf(id);
        g.fillRect(x, y0, ww, 10);
        x += ww;
      });
      g.fillStyle = '#fff';
      g.fillText(tr('tug.crowd', { n: ids.length }), o.x, y0 + 30);
      return;
    }
    const f = Math.max(0, Math.min(1, 0.5 + tg.m / 2));
    g.fillStyle = colorOf(tg.a);
    g.fillRect(x0, y0, w * f, 10);
    g.fillStyle = colorOf(tg.b);
    g.fillRect(x0 + w * f, y0, w * (1 - f), 10);
    g.fillStyle = '#fff';
    g.fillRect(x0 + w * f - 2, y0 - 3, 4, 16);
    g.fillText(tr('tug.title'), o.x, y0 + 30);
  });
  // a soft spotlight behind my own winch, brighter for a few seconds after the seats change
  const mh = v.hooks[ss.me.id];
  if (mh && S.phase !== 'LOBBY') {
    const fresh = Math.max(0, (hiUntil - performance.now()) / ROUND_HI);
    const pulse = fresh ? 0.5 + 0.5 * Math.sin(performance.now() / 120) : 0;
    const gl = g.createRadialGradient(mh.px, M.PY - 22, 4, mh.px, M.PY - 22, 52 + 14 * pulse);
    gl.addColorStop(0, colorOf(ss.me.id) + (fresh ? 'cc' : '66'));
    gl.addColorStop(1, colorOf(ss.me.id) + '00');
    g.fillStyle = gl;
    g.fillRect(mh.px - 70, M.PY - 92, 140, 140);
  }
  // winches on top of the ropes
  const crank = Math.floor(t / 120) & 1;
  Object.entries(v.hooks).forEach(([id, h]) => {
    const busy = h.st === 'back' || h.st === 'tug';
    const cs = cosOf(id);
    const r = A.rig(colIdx(id), k, busy ? crank : 0, cs.cart, cs.pet);
    g.drawImage(r.c, h.px - r.ox, M.PY - r.oy, r.c.width / k, r.c.height / k);
    const look = (S.look || {})[id];
    if (look && window.F4TProgress) F4TProgress.drawHat(g, look, h.px - r.ox + r.head.x, M.PY - r.oy + r.head.y - 3, 2);
    if (isBot(id)) {
      g.font = '700 13px "Baloo 2", sans-serif';
      g.textAlign = 'center';
      g.fillStyle = 'rgba(0,0,0,.5)';
      g.fillText(tr('bot', { n: botNo(id) }), h.px + 1, M.PY - 59);
      g.fillStyle = '#f6f8ff';
      g.fillText(tr('bot', { n: botNo(id) }), h.px, M.PY - 60);
    }
    if (id === ss.me.id && h.st === 'tug' && now - pulseAt < 120) {
      g.strokeStyle = colorOf(id);
      g.lineWidth = 3;
      g.beginPath();
      g.arc(h.px, M.PY, 20, 0, 7);
      g.stroke();
    }
  });
  // dynamite in the air
  v.fly.forEach(f => {
    const from = v.hooks[f.by];
    const o = v.items.find(x => x.i === f.to);
    if (!from || !o) return;
    const p = 1 - f.t / (f.T || 0.55);
    const x = from.px + (o.x - from.px) * p;
    const y = M.PY + (o.y - M.PY) * p - Math.sin(p * Math.PI) * 60;
    A.dynamite(g, x, y, p * 8, t);
  });
  drawFx(now);
  if (now < rushEnd && S.phase === 'PLAY') {
    // gold rush: a pill under the beam with the seconds left
    const left = Math.ceil((rushEnd - now) / 1000);
    const txt = tr('evt.rushPill', { s: left });
    g.font = '800 18px "Baloo 2", sans-serif';
    const w = g.measureText(txt).width + 28;
    g.fillStyle = `rgba(255,196,60,${0.85 + 0.15 * Math.sin(now / 150)})`;
    g.beginPath();
    g.roundRect(M.W / 2 - w / 2, 172, w, 30, 15);
    g.fill();
    g.fillStyle = '#3a2205';
    g.textAlign = 'center';
    g.fillText(txt, M.W / 2, 193);
  }
  placeTags(v);
}
function drawItem(o, wob, x = o.x, y = o.y) {
  // one sprite for the (big) mother lode, three looks for the rest
  let variant = M.KINDS[o.k] && M.KINDS[o.k].crowd ? 0 : o.i % 3;
  if (o.vx) variant = (wob ? 1 : 0) | (o.vx < 0 ? 2 : 0);
  const s = A.item(o.k, variant, k, curMap());
  g.drawImage(s.c, x - s.ox, y - s.oy, s.c.width / k, s.c.height / k);
  if (o.hp != null && o.hp < M.LODE_HP) {
    // cracks for every dynamite hit, and what is left
    g.strokeStyle = 'rgba(40,20,10,.75)';
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(x - o.r * 0.6, y - o.r * 0.3);
    g.lineTo(x - o.r * 0.15, y);
    g.lineTo(x - o.r * 0.3, y + o.r * 0.4);
    if (o.hp < M.LODE_HP - 1) {
      g.moveTo(x + o.r * 0.55, y - o.r * 0.45);
      g.lineTo(x + o.r * 0.15, y - o.r * 0.05);
      g.lineTo(x + o.r * 0.35, y + o.r * 0.35);
    }
    g.stroke();
  }
  if (o.hp != null) {
    for (let j = 0; j < M.LODE_HP; j++) {
      g.fillStyle = j < o.hp ? '#ffd36a' : 'rgba(0,0,0,.45)';
      g.beginPath();
      g.arc(x + (j - 1) * 12, y - o.r - 12, 4, 0, 7);
      g.fill();
    }
  }
}
function drawFx(now) {
  for (let i = fx.length - 1; i >= 0; i--) {
    const f = fx[i];
    const age = (now - f.at) / 1000;
    if (f.k === 'boom') {
      if (age > 0.5) {
        fx.splice(i, 1);
        continue;
      }
      const fl = A.flash(k);
      const sz = 240 * f.s * (0.5 + age);
      g.globalAlpha = 1 - age / 0.5;
      g.drawImage(fl, f.x - sz / 2, f.y - sz / 2, sz, sz);
      g.globalAlpha = 1;
    } else if (f.k === 'pop') {
      if (age > 1.4) {
        fx.splice(i, 1);
        continue;
      }
      g.globalAlpha = age < 1 ? 1 : 1 - (age - 1) / 0.4;
      g.font = '800 22px "Baloo 2", sans-serif';
      g.textAlign = 'center';
      const y = f.y - age * 30;
      g.fillStyle = 'rgba(0,0,0,.55)';
      g.fillText(f.txt, f.x + 1.5, y + 2);
      g.fillStyle = '#ffe28a';
      g.fillText(f.txt, f.x, y);
      g.globalAlpha = 1;
    }
  }
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i];
    const age = (now - p.at) / 1000;
    const life = p.life || 0.7;
    if (age > life) {
      parts.splice(i, 1);
      continue;
    }
    g.globalAlpha = 1 - age / life;
    const x = p.x + p.vx * age;
    const y = p.y + p.vy * age + (p.g != null ? p.g : 300) * age * age;
    if (p.sh) L.part(g, p.sh, x, y, p.s, p.c, age * 8 + i);
    else {
      g.fillStyle = p.c;
      g.fillRect(x, y, 5, 5);
    }
  }
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- render (DOM)
const keysR = { head: '', scores: '', lobby: '', hud: '', over: '', shop: '', queue: '' };
let helpOpen = false;
let wardOpen = false;
let wardCat = 'claw';
let lobbyOpen = true;
let showSet = false;

function render() {
  document.body.classList.toggle('mini', ss.displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  renderHead();
  renderScores();
  renderLobby();
  renderHud();
  renderQueue();
  renderShop();
  renderOverlay();
  updateTimer();
}
function renderHead() {
  const k2 = [I.lang, S.phase, S.rnd, S.settings.rounds, isSpectator(), queued()].join('|');
  if (k2 === keysR.head) return;
  keysR.head = k2;
  let txt = S.phase === 'LOBBY' || S.phase === 'END' ? tr(`phase.${S.phase}`) : tr('head.round', { n: S.rnd, m: S.settings.rounds });
  if (S.phase !== 'LOBBY' && isSpectator()) txt = tr(queued() ? 'role.queue' : 'role.watch');
  const c = $('#phase');
  c.replaceChildren(K.digits(txt));
}
// money chips: one per player, kept while they are listed (name iframes never reload)
function renderScores() {
  const list = S.phase === 'LOBBY' ? [] : S.pl;
  const k2 = [I.lang, S.phase, list.join(','), JSON.stringify(S.col)].join('|');
  if (k2 !== keysR.scores) {
    keysR.scores = k2;
    K.keyed(
      $('#scores'),
      list,
      id => {
        const c = el('div', 'sc');
        c.dataset.id = id;
        const dot = el('i');
        const nm = el('span', 'scn');
        nm.append(isBot(id) ? el('span', 'bot-name', tr('bot', { n: botNo(id) })) : K.nameFrame(f4t, id, { fontSize: '13px' }));
        c.append(dot, nm, el('b', 'num'));
        return c;
      },
      (c, id) => {
        c.classList.toggle('me', id === ss.me.id);
        const col = colorOf(id);
        const dot = c.querySelector('i');
        dot.style.background = col;
        dot.style.color = col;
      }
    );
  }
  updateMoney();
}
// live numbers, written in place; ranking by CSS order
function updateMoney() {
  const rank = S.pl.slice().sort((a, b) => (S.money[b] || 0) - (S.money[a] || 0));
  document.querySelectorAll('#scores .sc[data-id]').forEach(c => {
    const id = c.dataset.id;
    const v = `${S.money[id] || 0}$`;
    const b = c.querySelector('b');
    if (b.textContent !== v) b.textContent = v;
    const o = String(rank.indexOf(id));
    if (c.style.order !== o) c.style.order = o;
  });
  updateHud();
}
function renderLobby() {
  const box = $('#lobbybox');
  const show = S.phase === 'LOBBY' && ss.started;
  const taken = Object.entries(S.col)
    .map(([id, c]) => `${id}:${c}`)
    .join(',');
  const n = ss.allIds().length;
  const k2 = [I.lang, show, lobbyOpen, showSet, taken, JSON.stringify(S.settings), n, ss.isOwner(), PROG.key(), JSON.stringify(S.watch), bagV].join('|');
  if (k2 === keysR.lobby) return;
  keysR.lobby = k2;
  box.hidden = !show;
  box.replaceChildren();
  if (!show) return;
  if (!lobbyOpen) {
    const b = el('button', 'lb-pill', `▾ ${tr('lobby.show')}`);
    b.type = 'button';
    b.onclick = () => {
      lobbyOpen = true;
      renderLobby();
    };
    box.append(b);
    return;
  }
  const top = el('div', 'lb-top');
  top.append(el('h1', null, 'Hook Havoc'));
  const hide = el('button', 'lb-hide', '▴');
  hide.type = 'button';
  hide.title = tr('lobby.hide');
  hide.onclick = () => {
    lobbyOpen = false;
    renderLobby();
  };
  top.append(hide);
  box.append(top, el('p', 'lead', tr('lobby.sub')));
  const sw = el('div', 'swatches');
  const mineC = S.col[ss.me.id];
  A.COLORS.forEach((c, i) => {
    const owner = Object.keys(S.col).find(id => S.col[id] === i);
    const b = el('button', `sw${i === mineC ? ' on' : ''}${owner && owner !== ss.me.id ? ' taken' : ''}`);
    b.type = 'button';
    b.style.setProperty('--c', c);
    b.title = tr(`color.${i}`);
    b.disabled = !!(owner && owner !== ss.me.id);
    b.onclick = () => {
      sound.click();
      toOwner({ t: 'COLOR', c: i });
    };
    sw.append(b);
  });
  box.append(sw);
  const cl = el('p', 'count-line');
  cl.append(K.digits(tr(players().length > MAX_HOOKS ? 'lobby.over' : 'lobby.players', { n, m: MAX_HOOKS }) + watchLine()));
  box.append(cl);
  if (watchingMe()) box.append(el('p', 'muted small', tr('watch.note')));
  box.append(watchBtn(), PROG.panel(), wardBtn());
  const sb = el('button', 'lb-set', `${showSet ? '▴' : '▾'} ${tr('lobby.settings')}`);
  sb.type = 'button';
  sb.onclick = () => {
    showSet = !showSet;
    renderLobby();
  };
  box.append(sb);
  if (showSet) box.append(settingsGrid());
  if (ss.isOwner()) {
    const enough = players().length >= 1;
    box.append(btn('go big', tr('btn.start'), () => toOwner({ t: 'START' }), !enough));
  } else box.append(el('p', 'muted wait', tr('lobby.waitHost')));
  box.append(el('p', 'muted small', tr('lobby.practice')));
}
const mapIcon = m => (window.HH_MAPS && HH_MAPS[m] ? HH_MAPS[m].icon : '🌙');
const SETTING_FIELDS = [
  ['rounds', v => String(v)],
  ['time', v => `${v}s`],
  ['bots', v => (v ? String(v) : tr('opt.none'))],
];
function settingsGrid() {
  const grid = el('div', 'settings');
  SETTING_FIELDS.forEach(([key, fmt]) => {
    const row = el('div', `set set-${key}`);
    row.append(el('span', 'set-k', tr(`set.${key}`)));
    if (ss.isOwner() && RANGE[key]) {
      const [lo, hi] = RANGE[key];
      const v = S.settings[key];
      const step = el('div', 'opts stepper');
      const bump = d => {
        sound.click();
        toOwner({ t: 'SET', [key]: Math.min(hi, Math.max(lo, v + d)) });
      };
      const minus = btn('opt', '−', () => bump(-1), v <= lo);
      const plus = btn('opt', '+', () => bump(1), v >= hi);
      minus.setAttribute('aria-label', '−1');
      plus.setAttribute('aria-label', '+1');
      const val = el('b', 'set-v num');
      val.append(K.digits(fmt(v)));
      step.append(minus, val, plus);
      row.append(step);
    } else if (ss.isOwner()) {
      const opts = el('div', 'opts');
      OPTS[key].forEach(v => {
        const b = el('button', `opt${S.settings[key] === v ? ' on' : ''}`);
        b.append(K.digits(fmt(v)));
        b.type = 'button';
        b.onclick = () => {
          sound.click();
          toOwner({ t: 'SET', [key]: v });
        };
        opts.append(b);
      });
      row.append(opts);
    } else {
      const v = el('b', 'set-v');
      v.append(K.digits(fmt(S.settings[key])));
      row.append(v);
    }
    grid.append(row);
  });
  // maps are not a setting: every round deals the next one
  const mr = el('div', 'set set-map');
  mr.append(el('span', 'set-k', tr('map.mix')), el('span', 'map-row', M.MAPS.map(mapIcon).join(' ')));
  grid.append(mr);
  return grid;
}
// spectator mid-match: line up for the next round
function renderQueue() {
  const show = ss.started && canQueue();
  const k2 = [I.lang, show, queued(), (S.q || []).length].join('|');
  if (k2 === keysR.queue) return;
  keysR.queue = k2;
  const box = $('#queue');
  box.hidden = !show;
  box.replaceChildren();
  if (!show) return;
  const on = queued();
  const b = btn(on ? 'ghost small' : 'go small', tr(on ? 'q.leave' : 'q.join'), () => {
    sound.click();
    toOwner({ t: 'QUEUE', on: !on });
  });
  box.append(b);
  const n = (S.q || []).length;
  if (on || n) box.append(el('small', 'muted', tr('q.note', { n })));
}
// footer: drop / pull button, dynamite, what I carry into this round
function renderHud() {
  const show = ss.started && !isSpectator() && (S.phase === 'LOBBY' || S.phase === 'PLAY');
  const k2 = [I.lang, show, mode].join('|');
  if (k2 !== keysR.hud) {
    keysR.hud = k2;
    $('#foot').hidden = !show;
    $('#hint').replaceChildren();
    const hint = $('#hint');
    hint.append(el('span', null, tr('hint.1')), el('br'), el('span', null, tr('hint.2')));
  }
  updateHud();
}
let hudKey = '';
function updateHud() {
  const h = myHook();
  const st = h ? h.st : '';
  const tnt = h ? h.tnt : 0;
  const pw = h && h.pw > 1;
  const kk = [I.lang, st, tnt, pw, h && h.luck, h && h.lens, h && h.mag, canAct()].join('|');
  if (kk === hudKey) return;
  hudKey = kk;
  const d = $('#b-drop');
  d.classList.toggle('tug', st === 'tug');
  d.querySelector('b').textContent = tr(st === 'tug' ? 'act.pull' : 'act.drop');
  d.querySelector('small').textContent = tr(st === 'tug' ? 'act.pullK' : 'act.dropK');
  d.classList.toggle('off', !canAct() || !(st === 'sw' || st === 'tug'));
  const tb = $('#b-tnt');
  tb.querySelector('b').textContent = `🧨 ×${tnt}`;
  tb.querySelector('small').textContent = tr('act.tntK');
  tb.classList.toggle('off', !canAct() || tnt <= 0);
  const bs = $('#buffs');
  bs.replaceChildren();
  [
    ['pw', pw],
    ['luck', h && h.luck],
    ['lens', h && h.lens],
    ['mag', h && h.mag],
  ].forEach(([b, on]) => {
    if (!on) return;
    const i = el('img', 'buff');
    i.src = A.iconUrl(b);
    i.alt = '';
    i.title = tr(`item.${b}`);
    bs.append(i);
  });
}

// ---------------------------------------------------------------- shop between rounds
function renderShop() {
  const box = $('#shop');
  const show = S.phase === 'SHOP';
  const k2 = [I.lang, show, S.rnd, S.pl.join(','), mode, inGame()].join('|');
  if (k2 !== keysR.shop) {
    keysR.shop = k2;
    box.hidden = !show;
    box.replaceChildren();
    if (show) buildShop(box);
  }
  if (show) updateShop();
}
function buildShop(box) {
  const rank = el('div', 'panel rank');
  rank.append(el('div', 'ph', tr('shop.rank', { n: S.rnd })));
  const rows = el('div', 'rk-list');
  K.keyed(
    rows,
    S.pl,
    id => {
      const r = el('div', 'rk');
      r.dataset.id = id;
      const av = el('img', 'av');
      av.src = A.avatarUrl(colIdx(id));
      av.alt = '';
      const nm = el('div', 'nm');
      nm.append(isBot(id) ? el('span', 'bot-name', tr('bot', { n: botNo(id) })) : K.nameFrame(f4t, id, { fontSize: '15px' }));
      const m = el('div', 'm num');
      m.append(el('b'), el('small'));
      r.append(el('div', 'pos num'), av, nm, m);
      return r;
    },
    (r, id) => r.classList.toggle('me', id === ss.me.id)
  );
  rank.append(rows);
  const auc = el('div', 'panel auc');
  auc.append(el('div', 'ph', tr('auc.title')));
  const row = el('div', 'arow');
  const ic = el('img', 'aic');
  ic.src = A.iconUrl('mag');
  ic.alt = '';
  const info = el('div', 'ainfo');
  const bidRow = el('div', 'bid');
  bidRow.append(el('span', 'cur num'), el('span', 'by'));
  const bb = el('div', 'bbs');
  [50, 100].forEach(add => {
    const b = el('button', 'bb', `+${add}`);
    b.type = 'button';
    b.dataset.add = add;
    b.onclick = () => {
      sound.click();
      toOwner({ t: 'BID', add });
    };
    bb.append(b);
  });
  bidRow.append(bb);
  info.append(el('div', 'ti', tr('item.mag')), el('div', 'de', tr('item.magD')), bidRow);
  row.append(ic, info);
  auc.append(row);
  const items = el('div', 'panel items');
  items.append(el('div', 'ph', tr('shop.title')));
  const grid = el('div', 'grid');
  Object.keys(PRICES).forEach(kk => {
    const it = el('button', 'it');
    it.type = 'button';
    it.dataset.k = kk;
    const im = el('img');
    im.src = A.iconUrl(kk);
    im.alt = '';
    const pr = el('span', 'pr num', `${PRICES[kk]}$`);
    it.append(im, el('span', 'nm', tr(`item.${kk}`)), el('span', 'de', tr(`item.${kk}D`)), pr, el('span', 'ow'));
    it.onclick = () => {
      sound.click();
      toOwner({ t: 'BUY', k: kk });
    };
    grid.append(it);
  });
  items.append(grid);
  const next = el('div', 'next');
  const rb = btn('go small', tr('shop.ready'), () => toOwner({ t: 'READY' }));
  rb.id = 'b-ready';
  next.append(el('span', 'nx num'), rb);
  box.append(rank, auc, items, next);
}
function updateShop() {
  if (S.phase !== 'SHOP') return;
  const rank = S.pl.slice().sort((a, b) => (S.money[b] || 0) - (S.money[a] || 0));
  document.querySelectorAll('#shop .rk[data-id]').forEach(r => {
    const id = r.dataset.id;
    const pos = String(rank.indexOf(id) + 1);
    const p = r.querySelector('.pos');
    if (p.textContent !== pos) p.textContent = pos;
    r.style.order = pos;
    r.classList.toggle('first', pos === '1');
    const b = r.querySelector('.m b');
    const v = `${S.money[id] || 0}$`;
    if (b.textContent !== v) b.textContent = v;
    const s = r.querySelector('.m small');
    const gv = `+${(S.gain || {})[id] || 0}`;
    if (s.textContent !== gv) s.textContent = gv;
    r.classList.toggle('ready', (S.ready || []).includes(id));
  });
  const a = S.auc || { bid: 0, by: '' };
  const cur = $('#shop .cur');
  if (cur) cur.textContent = a.bid ? `${a.bid}$` : tr('auc.none', { v: AUC_MIN });
  const by = $('#shop .by');
  if (by) {
    by.textContent = a.by ? '●' : '';
    by.style.color = a.by ? colorOf(a.by) : '';
    by.title = a.by ? tr('auc.lead') : '';
  }
  const money = S.money[ss.me.id] || 0;
  const can = inGame();
  document.querySelectorAll('#shop .bb').forEach(b => {
    const v = Math.max(AUC_MIN, a.bid + Number(b.dataset.add));
    b.disabled = !can || a.by === ss.me.id || money < v;
  });
  const inv = (S.inv || {})[ss.me.id] || {};
  document.querySelectorAll('#shop .it').forEach(it => {
    const kk = it.dataset.k;
    const owned = kk === 'tnt' ? inv.tnt || 0 : inv[kk] ? 1 : 0;
    it.classList.toggle('own', !!owned);
    it.disabled = !can || money < PRICES[kk] || (kk === 'tnt' ? owned >= 5 : !!owned);
    const ow = it.querySelector('.ow');
    const t = owned ? (kk === 'tnt' ? tr('shop.have', { n: owned }) : tr('shop.got')) : '';
    if (ow.textContent !== t) ow.textContent = t;
  });
  const rb = $('#b-ready');
  if (rb) {
    const r = (S.ready || []).includes(ss.me.id);
    rb.disabled = !can || r;
    rb.hidden = !can;
  }
  const lead = $('#shop .auc');
  if (lead) lead.classList.toggle('mine', a.by === ss.me.id);
}

// ---------------------------------------------------------------- overlay: end + help
const wardBtn = () => btn('ghost small ward-btn', tr('ward.btn', { n: BAG.xu }), () => setWard(true));
function setWard(on) {
  wardOpen = on;
  keysR.over = '';
  sound.click();
  renderOverlay();
}
function setHelp(on) {
  helpOpen = on;
  keysR.over = '';
  renderOverlay();
}
function renderOverlay() {
  const ov = $('#overlay');
  const show = helpOpen || wardOpen || S.phase === 'END';
  const k2 = [I.lang, helpOpen, wardOpen, wardCat, bagV, S.phase, S.gid, S.champ, S.pl.join(','), ss.isOwner(), JSON.stringify(S.watch), mode].join('|');
  if (k2 === keysR.over) return;
  keysR.over = k2;
  ov.hidden = !show;
  ov.replaceChildren();
  if (!show) return;
  const card = el('div', 'card');
  if (helpOpen) helpCard(card);
  else if (wardOpen) wardCard(card);
  else endCard(card);
  ov.append(card);
}
const WATCH_KEY = 'hook-havoc-watch';
let wantWatch = (() => {
  try {
    return localStorage.getItem(WATCH_KEY) === '1';
  } catch (err) {
    return false;
  }
})();
function setWant(on) {
  wantWatch = on;
  try {
    localStorage.setItem(WATCH_KEY, on ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
  toOwner({ t: 'SEAT', watch: on });
}
const watchBtn = () => btn(watchingMe() ? 'go small' : 'ghost small', tr(watchingMe() ? 'watch.play' : 'watch.watch'), () => setWant(!watchingMe()));
const canBench = id => ss.isOwner() && id !== ss.me.id && ss.allIds().includes(id) && !(S.watch || []).includes(id);
function askBench(id) {
  const who = el('div', 'ask-who');
  who.append(K.nameFrame(f4t, id, { fontSize: '15px', textAlign: 'center' }));
  K.confirm({ title: tr('bench.ask'), body: who, text: tr('bench.askText'), yes: tr('bench.yes'), no: tr('bench.no'), onYes: () => toOwner({ t: 'BENCH', id }) });
}
function benched() {
  if (wantWatch && watchingMe()) return;
  setWant(true);
  K.toast(tr('bench.you'), 'info');
}
const watchLine = () => {
  const nw = ss.allIds().length - players().length;
  return nw ? ` · 👁 ${tr('side.watching', { n: nw })}` : '';
};
function who(id, size = '15px') {
  const s = el('span', 'who');
  const av = el('img', 'av');
  av.src = A.avatarUrl(colIdx(id));
  av.alt = '';
  s.append(av, isBot(id) ? el('span', 'bot-name', tr('bot', { n: botNo(id) })) : K.nameFrame(f4t, id, { fontSize: size }));
  return s;
}
function endCard(card) {
  card.classList.add('end');
  if (S.champ) {
    card.append(el('p', 'k', tr('end.champ')));
    const c = el('div', 'champ');
    c.append(who(S.champ, '18px'));
    card.append(c);
    if (S.champ === ss.me.id) card.append(el('p', 'you-won', tr('end.youWon')));
  } else card.append(el('h2', null, tr('end.title')), el('p', 'lead', tr('end.tie')));
  const tb = el('div', 'table');
  const head = el('div', 'tr th');
  head.append(el('span', null, ''), el('span', null, '💰'), el('span', null, '🪢'), el('span', null, '🧨'));
  tb.append(head);
  S.pl
    .slice()
    .sort((a, b) => (S.money[b] || 0) - (S.money[a] || 0))
    .forEach(id => {
      const r = el('div', `tr${id === ss.me.id ? ' me' : ''}`);
      const st = (S.st || {})[id] || {};
      r.append(who(id), el('span', 'num', `${S.money[id] || 0}$`), el('span', 'num', String(st.tug || 0)), el('span', 'num', String(st.boom || 0)));
      tb.append(r);
    });
  card.append(tb);
  const fresh = PROG.endBlock();
  if (fresh && S.pl.includes(ss.me.id)) card.append(fresh);
  if (lastXu > 0 && S.pl.includes(ss.me.id)) {
    const xu = el('p', 'xu-line');
    xu.append(el('span', null, tr('end.xu', { n: lastXu })), wardBtn());
    card.append(xu);
  }
  card.append(watchBtn());
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) card.append(rate);
  if (ss.isOwner()) {
    const row = el('div', 'row');
    row.append(btn('ghost', tr('btn.lobby'), () => toOwner({ t: 'LOBBY' })), btn('go', tr('btn.again'), () => toOwner({ t: 'START' })));
    card.append(row);
  } else card.append(el('p', 'muted wait', tr('end.wait')));
}
function wardCard(card) {
  card.classList.add('ward');
  const top = el('div', 'w-top');
  top.append(el('h2', null, `🎒 ${tr('ward.title')}`), el('b', 'w-xu num', tr('ward.xu', { n: BAG.xu })));
  card.append(top, el('p', 'muted small', tr('ward.xuHow')));
  const tabs = el('div', 'w-tabs');
  [...L.CATS, 'rec'].forEach(c => {
    const b = el('button', `w-tab${wardCat === c ? ' on' : ''}`, tr(`cos.${c}`));
    b.type = 'button';
    b.onclick = () => {
      wardCat = c;
      keysR.over = '';
      sound.click();
      renderOverlay();
    };
    tabs.append(b);
  });
  card.append(tabs);
  if (wardCat === 'rec') card.append(recGrid());
  else {
    const list = L.COS[wardCat];
    if (list.some(x => x.fb)) card.append(el('p', 'fbnote', tr('fb.note')));
    const grid = el('div', 'w-grid');
    const on = myCos()[wardCat];
    const ci = colIdx(ss.me.id);
    // feedback gifts first, then the rest in list order
    [...list.filter(x => x.fb), ...list.filter(x => !x.fb)].forEach(it => {
      const own = owns(wardCat, it);
      const wi = el('div', `wi${it.id === on ? ' on' : ''}${it.fb ? ' gift' : ''}${own ? '' : ' locked'}`);
      const im = el('img');
      im.src = L.preview(wardCat, it.id, ci);
      im.alt = '';
      im.draggable = false;
      wi.append(im, el('b', null, nm2(it)));
      const b = el('button', 'w-buy');
      b.type = 'button';
      if (it.id === on) {
        b.textContent = tr('ward.using');
        b.disabled = true;
      } else if (own) {
        b.textContent = tr('ward.use');
        b.onclick = () => {
          sound.click();
          equip(wardCat, it.id);
          keysR.over = '';
          render();
        };
      } else if (it.fb) {
        b.dataset.fb = '1';
        fbBtn(b);
        b.onclick = () => fbGift(wardCat, it);
      } else if (it.b) {
        const bd = BADGE_LIST.find(x => x[0] === it.b);
        b.textContent = tr('ward.badge', { b: bd ? `${bd[1]} ${tr(`badge.${it.b}`)}` : '' });
        b.classList.add('lock');
        b.onclick = () => K.toast(`${bd ? bd[1] : '🔒'} ${tr(`badge.${it.b}`)} · ${tr(`need.${it.b}`)}`, 'info');
      } else {
        b.textContent = `🪙 ${it.p}`;
        b.disabled = BAG.xu < it.p;
        b.onclick = () => {
          if (BAG.xu < it.p || owns(wardCat, it)) return;
          BAG.xu -= it.p;
          BAG.own[`${wardCat}:${it.id}`] = 1;
          sound.tone([784, 988, 1319], 0.07, 'triangle', 0.05);
          K.toast(tr('ward.bought', { i: nm2(it) }), 'info');
          equip(wardCat, it.id);
          keysR.over = '';
          render();
        };
      }
      wi.append(b);
      grid.append(wi);
    });
    card.append(grid);
  }
  card.append(btn('go small', tr('ward.close'), () => setWard(false)));
}
const REC_ROWS = [
  ['best', '💰', v => `${v}$`],
  ['rbest', '⚡', v => `${v}$`],
  ['catchMax', '🥇', v => `${v}$`],
  ['tugM', '🪢', String],
  ['total', '⛏️', v => `${v}$`],
  ['g', '🎮', String],
  ['cw', '🏆', String],
  ['gold', '🪙', String],
  ['gem', '💎', String],
  ['mole', '🐹', String],
  ['box', '🎁', String],
  ['boom', '🧨', String],
  ['block', '🛡️', String],
  ['mapsN', '🗺️', v => `${v}/${M.MAPS.length}`],
];
function recGrid() {
  const r = PROG.rec;
  if (!r.g) return el('p', 'muted', tr('rec.none'));
  const grid = el('div', 'r-grid');
  REC_ROWS.forEach(([key, icon, fmt]) => {
    const t = el('div', 'r-tile');
    t.append(el('span', 'r-i', icon), el('b', 'num', fmt(Number(r[key]) || 0)), el('small', null, tr(`rec.${key}`)));
    grid.append(t);
  });
  return grid;
}
function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, tr('help.title')));
  const list = el('dl', 'rules');
  for (let i = 1; i <= 8; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
  card.append(list);
  if (ss.isOwner()) {
    // the room owner can move away players to the watchers (asks first)
    const others = ss.allIds().filter(canBench);
    if (others.length) {
      const bx = el('div', 'bench-list');
      bx.append(el('p', 'muted small', tr('bench.title')));
      others.forEach(id => {
        const b = el('button', 'bench-b');
        b.type = 'button';
        b.append(el('span', null, '👁'), K.nameFrame(f4t, id, { fontSize: '13px' }));
        b.onclick = () => askBench(id);
        bx.append(b);
      });
      card.append(bx);
    }
  }
  if (ss.isOwner() && S.phase !== 'LOBBY') {
    let armed = false;
    const b = btn('warn small', tr('btn.stop'), () => {
      if (!armed) {
        armed = true;
        b.textContent = tr('btn.stopSure');
        return;
      }
      setHelp(false);
      toOwner({ t: 'LOBBY' });
    });
    card.append(b);
  }
  card.append(K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btn('go', tr('help.ok'), () => setHelp(false)));
}

// ---------------------------------------------------------------- timers
let lastCount = '';
function updateTimer() {
  const now = Date.now();
  const t = $('#timer');
  if (S.phase === 'PLAY' && D.end && now >= D.go) {
    const left = Math.max(0, D.end - now);
    const s = Math.ceil(left / 1000);
    t.hidden = false;
    const v = String(s);
    if (t.textContent !== v) t.textContent = v;
    t.classList.toggle('low', s <= 10);
  } else t.hidden = true;
  const c = $('#count');
  let txt = '';
  if (S.phase === 'PLAY' && D.go) {
    if (now < D.go) txt = String(Math.ceil((D.go - now) / 1000));
    else if (now - D.go < 700) txt = tr('count.go');
  }
  if (txt !== lastCount) {
    lastCount = txt;
    c.hidden = !txt;
    c.textContent = txt;
    if (txt && ss.displayMode !== 'MINIMIZED') sound.tone([txt === tr('count.go') ? 990 : 660], 0.1, 'triangle', 0.04);
  }
  const nx = $('#shop .nx');
  if (nx && S.phase === 'SHOP') {
    const v = tr('shop.next', { n: S.rnd + 1, s: Math.ceil(Math.max(0, D.shop - now) / 1000) });
    if (nx.textContent !== v) nx.textContent = v;
  }
}

// ---------------------------------------------------------------- static text + wiring
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.14 } }) : null;
if (music) music.play('theme');
const audioCtl = window.F4TAudio ? window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang }) : null;

function staticText() {
  document.documentElement.lang = I.lang;
  if (audioCtl) audioCtl.refresh();
  $('#lang-btn').textContent = I.lang === 'vi' ? 'VI' : 'EN';
  $('#lang-btn').title = tr('lang.title');
  $('#help-btn').title = tr('help.btn');
  $('#help-btn').setAttribute('aria-label', tr('help.btn'));
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
  hudKey = '';
}
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  I.set(I.lang === 'vi' ? 'en' : 'vi');
  staticText();
  Object.keys(keysR).forEach(k2 => (keysR[k2] = ''));
  render();
});
$('#help-btn').addEventListener('click', () => setHelp(!helpOpen));
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  sound.click();
  window.F4TChangelog.open({ game: GAME_ID, lang: I.lang });
  window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
});

setInterval(() => {
  updateTimer();
  updateHud();
  renderHead();
  const here = ss.allIds();
  tags.forEach((t, id) => {
    if (!here.includes(id)) {
      t.remove();
      tags.delete(id);
    }
  });
}, 150);

window.addEventListener('free4talk:me', e => {
  const was = ss.isOwner();
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  if (ss.isOwner() && !was) loadOwner();
  if (!PR && ss.started) newPractice();
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (ss.started && ss.isOwner()) onLeave();
  else render();
});
window.addEventListener('free4talk:display-mode', e => {
  ss.displayMode = e.detail.data;
  sound.mute(ss.displayMode === 'MINIMIZED');
  if (music) music.mute(ss.displayMode === 'MINIMIZED');
  render();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (ss.isOwner()) onOwner(String(from), data);
  onClient(String(from), data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  newPractice();
  if (ss.isOwner()) {
    if (wantWatch) S.watch = [ss.me.id];
    S.on = [ss.me.id];
    ensureColors();
    push(false);
    // ask who has the app open (a reloaded owner forgets)
    ss.broadcast({ t: 'WHO' });
  } else toOwner({ t: 'HELLO', watch: wantWatch });
  render();
});

// local dev only: a handle for automated tests
if (dev)
  window.__hh = {
    BAG,
    fbGift,
    equip,
    myCos,
    setWard,
    PERF,
    PROG,
    get S() {
      return S;
    },
    get V() {
      return V;
    },
    get PR() {
      return PR;
    },
    get mode() {
      return mode;
    },
    O,
    ss,
    D,
    M,
    act,
    boom,
    view,
    send: toOwner,
    push,
  };

staticText();
fit();
requestAnimationFrame(frame);
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '74px' } });
f4t.sendReady();

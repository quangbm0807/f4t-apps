// Pixel Fishing — keeps the save honest (window.PFGuard). Everything runs on the player's own machine: nothing is
// sent or stored anywhere else. Pure rules, also run by Node (dev/test-guard.js).
//   seal(o)            the text to store: o with a check code `k` over all of it
//   open(text)         { v, ok } : ok = nobody touched it since it was sealed
//   choose(main, spare, marked, now)  which copy to play with -> { v, bad, was: the edited one }
//   odd(save, gifts)   true = coins and things far beyond anything their fish can have paid
// A save edited by hand has a wrong code, so the untouched spare copy comes back. An honest player never loses:
// a save from before the codes is taken as it is, and one written by an older open copy of the game is kept
// when the time that passed explains what it gained.
(function (root) {
  'use strict';
  const SALT = 'pf:ho-tuyet:7';
  function hash(s, seed) {
    let a = 0xdeadbeef ^ seed;
    let b = 0x41c6ce57 ^ seed;
    for (let i = 0; i < s.length; i++) {
      const c = s.charCodeAt(i);
      a = Math.imul(a ^ c, 2654435761);
      b = Math.imul(b ^ c, 1597334677);
    }
    a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
    b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
    return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
  }
  const code = text => hash(SALT + text, 11) + hash(text + SALT, 97);
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  function seal(o) {
    const { k, ...rest } = o;
    // the way it will look once read back: numbers as text, no undefined
    const clean = JSON.parse(JSON.stringify(rest));
    return JSON.stringify({ ...clean, k: code(JSON.stringify(clean)) });
  }
  function open(text) {
    let v = null;
    try {
      v = JSON.parse(text || 'null');
    } catch (err) {
      /* not ours */
    }
    if (!isObj(v)) return { v: null, ok: false };
    const { k, ...rest } = v;
    return { v: rest, ok: typeof k === 'string' && k === code(JSON.stringify(rest)) };
  }

  const n0 = v => (Number.isFinite(v) && v > 0 ? v : 0);
  const obj = v => (isObj(v) ? v : {});
  // the lowest price a luxury rod ever had (on 23 Dec 2026, before the prices went up): every doubt counts for the player
  const CHEAP = { ngoc: 15000, kimcuong: 40000, longvuong: 100000 };
  // what a save holds, split up: coins in hand, and the things bought in the shop (rods, outfits, pets, floats, lines, props, bait)
  function held(s, PF) {
    let items = 0;
    new Set(Array.isArray(s.rods) ? s.rods : []).forEach(id => PF.ROD[id] && (items += CHEAP[id] || n0(PF.ROD[id].price)));
    Object.keys(obj(obj(s.cos).own)).forEach(id => PF.COS_ID[id] && !PF.COS_ID[id].fb && (items += n0(PF.COS_ID[id].price)));
    Object.keys(obj(s.baits)).forEach(id => PF.BAIT[id] && (items += (n0(s.baits[id]) * n0(PF.BAIT[id].price)) / 5));
    return { coins: n0(s.c), items };
  }
  function worth(s, PF) {
    const h = held(s, PF);
    return h.coins + h.items;
  }
  // fish caught, all of them (not kinds); made-up ids are not fish
  const count = (s, PF) => Object.keys(obj(s.book)).reduce((a, id) => a + (PF.BY_ID[id] ? n0(obj(obj(s.book)[id]).n) : 0), 0);
  const foughtOf = s => Object.values(obj(s.fought)).reduce((a, b) => a + n0(b), 0);
  // the most that these fish, fights, collections and achievements can have paid
  function income(s, PF, FT) {
    let w = 50;
    // the best rod they own: its bonus may have gone on every fish
    const sell = 1 + Math.max(0, ...(Array.isArray(s.rods) ? s.rods : []).map(id => (PF.ROD[id] && PF.ROD[id].sell) || 0));
    Object.keys(obj(s.book)).forEach(id => {
      const f = PF.BY_ID[id];
      if (!f) return; // only fish that exist pay; made-up ids pay nothing
      const p = PF.R_PRICE[f.r] * 1.5 * sell;
      w += (n0(obj(s.book[id]).n) + 1) * p;
      // mutants pay a multiple; one of them may have been the first catch, which pays double
      const mu = obj(obj(s.book[id]).mu);
      Object.keys(mu).forEach(m => PF.mutOk(m) && (w += (n0(mu[m]) + 1) * p * (PF.mutX(f, m) - 1)));
    });
    Object.keys(obj(s.fought)).forEach(id => (w += n0(s.fought[id]) * (300 + PF.R_PRICE[6])));
    Object.keys(obj(s.ft)).forEach(id => FT.FEAT[id] && (w += n0(FT.FEAT[id].coins)));
    w += PF.MAPS.filter(m => obj(s.sets)[m]).length * 1000 + Object.keys(obj(s.gifts)).length * 150; // only collections that exist
    return w + (count(s, PF) + n0(obj(s.st).junk)) * 65; // gift boxes on the line
  }
  // What looks edited in this save: [] = nothing. One number is never enough on its own to judge a player, so several
  // sources are checked side by side, each with a generous cap: when a player cheats, they cheat far beyond it.
  //   coins, items   against what the fish can have paid: over twice + pocket money = a sign; over five times = sure
  //   fish / time    against the time played (s.play): nobody lands 30 fish a minute for ten minutes; 120 a minute = sure
  //   fights / time  boss fights against the time played: 2 a minute = a sign; 10 a minute = sure
  // A save is odd when one source is far beyond any doubt, or when two sources are over together.
  // For the sad card only, nothing is taken. Every doubt counts for the player: the lowest rod price ever, the highest
  // price of every fish, the largest gift every time. Saves from before time was counted are not judged on it.
  const GIFT = 130000;
  function judge(s, gifts, PF, FT) {
    if (!isObj(s)) return { signs: [], odd: false };
    const out = [];
    const h = held(s, PF);
    const most = income(s, PF, FT);
    const gift = n0(gifts) * GIFT;
    const soft = most * 2 + 30000 + gift;
    const sure = most * 5 + 50000 + gift;
    if (h.coins > soft) out.push('coins');
    if (h.items > soft) out.push('items');
    let hard = h.coins > sure || h.items > sure;
    const mins = n0(s.play) / 60000;
    if (mins >= 10) {
      const fish = count(s, PF), fought = foughtOf(s);
      if (fish > mins * 30 + 100) out.push('fish/time');
      if (fought > mins * 2 + 50) out.push('fights/time');
      hard = hard || fish > mins * 120 + 500 || fought > mins * 10 + 200;
    }
    return { signs: out, odd: hard || out.length >= 2 };
  }
  // the sources that look wrong (for the note), whether or not they are enough on their own
  function oddSigns(s, gifts, PF, FT) {
    return judge(s, gifts, PF, FT).signs;
  }
  function odd(s, gifts, PF, FT) {
    return judge(s, gifts, PF, FT).odd;
  }
  // could this save have grown out of that sealed one by playing?
  function grown(v, from, now, PF, FT) {
    const secs = Math.max(0, now - n0(from.at)) / 1000;
    if (count(v, PF) - count(from, PF) > secs / 5 + 3) return false;
    return worth(v, PF) - worth(from, PF) <= income(v, PF, FT) - income(from, PF, FT) + 500;
  }
  // main, spare: the stored texts. marked: this browser has sealed a save before
  function choose(main, spare, marked, now, PF, FT) {
    const a = open(main);
    if (a.ok) return { v: a.v, bad: false };
    const b = open(spare);
    if (b.ok) return a.v && grown(a.v, b.v, now, PF, FT) ? { v: a.v, bad: false } : { v: b.v, bad: !!a.v, was: a.v };
    if (!marked || !a.v) return { v: a.v, bad: false }; // from before the codes
    // both copies were touched: the things stay, the coins go down to what the fish can have paid
    const most = Math.round(income(a.v, PF, FT) * 1.2 + 5000);
    return n0(a.v.c) > most ? { v: { ...a.v, c: most }, bad: true, was: a.v } : { v: a.v, bad: false };
  }
  const api = { seal, open, choose, worth, held, income, odd, oddSigns };
  root.PFGuard = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

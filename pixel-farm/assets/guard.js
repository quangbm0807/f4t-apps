// Pixel Farm: keeps the save honest (window.FMGuard). Everything runs on the player's own machine: nothing is sent
// or stored anywhere else. Pure rules, also run by Node (dev/test-farm.js).
//   seal(o)      the text to store: o with a check code `k` over all of it
//   open(text)   { v, ok, had }: ok = nobody touched it since it was sealed, had = it carries a code at all
//   choose(main, spare, marked)   which copy to play with -> { v, bad, was: the edited one }
//   odd(F, now, R)   true = coins, things or experience far beyond anything their work can have brought
// A save edited by hand has a wrong code, so the untouched spare copy comes back. A save from before the codes is
// taken as it is.
(function (root) {
  'use strict';
  const SALT = 'fm:nong-trai:3';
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
  function seal(o) {
    const { k, ...rest } = o;
    // the way it will look once read back: numbers as text, no undefined
    const text = JSON.stringify(JSON.parse(JSON.stringify(rest)));
    return `${text.slice(0, -1)}${text === '{}' ? '' : ','}"k":"${code(text)}"}`;
  }
  function open(text) {
    let v = null;
    try {
      v = JSON.parse(text || 'null');
    } catch (err) {
      /* not ours */
    }
    if (!v || typeof v !== 'object' || Array.isArray(v)) return { v: null, ok: false, had: false };
    const { k, ...rest } = v;
    return { v: rest, ok: typeof k === 'string' && k === code(JSON.stringify(rest)), had: k !== undefined };
  }
  // far more coins than all medals (about 50 000) and work that gave this much experience can have paid
  const most = v => 100000 + 60 * (v.xp > 0 ? v.xp : 0);
  // main, spare: the stored texts. marked: this browser has sealed this farm before
  function choose(main, spare, marked) {
    const a = open(main);
    if (a.ok) return { v: a.v, bad: false };
    const b = open(spare);
    // without any code it was an older open tab that wrote it: its last second is lost, no reproach
    if (b.ok) return { v: b.v, bad: a.had, was: a.v };
    if (!a.v || !(marked || a.had)) return { v: a.v, bad: false };
    // both copies were touched: the farm stays, the coins go down
    return a.v.coins > most(a.v) ? { v: { ...a.v, coins: most(a.v) }, bad: true, was: a.v } : { v: a.v, bad: false };
  }
  // For the sad card and the author's email only: nothing is taken. Every doubt counts for the player.
  // F is a cleaned farm, R the rules (rules.js)
  const BORN = Date.UTC(2026, 11, 25); // nobody can have played longer than this game exists
  const sum = (o, f) => Object.keys(o).reduce((a, k) => a + f(k), 0);
  // coins, what they bought and what lies in the barn
  function worth(F, R) {
    let w = F.coins + sum(F.inv, k => R.PRICE[k] * F.inv[k]) + sum(F.dx, k => R.DECOR[k].cost * F.dx[k]);
    for (let n = R.PLOTS0; n < F.p.length; n++) w += R.landCost({ p: { length: n } });
    for (let n = 0; n < F.barn; n++) w += R.barnCost({ barn: n });
    F.an.forEach(a => (w += R.ANIMAL[a.k].cost));
    F.de.forEach(e => (w += R.DECOR[e[0]].cost));
    R.HOMES.forEach(h => F.ho.own.includes(h.id) && (w += h.cost));
    return w + sum(F.up, k => (F.up[k] ? R.UPS[k].cost : 0));
  }
  // the most that this experience, these medals and this many days can have paid
  function income(F, now, R) {
    const days = Math.max(1, (now - BORN) / R.DAY) + 1;
    const lv = R.lvOf(F);
    return 10000 + 60 * F.xp + 10 * lv * (lv + 1) + sum(F.ach, k => [0, 100, 600, 2600][F.ach[k]] || 0) + 10000 * days;
  }
  // the most experience that the work they did can have given (the first versions did not count all of it)
  const work = F => 3000 + 60 * F.st.harvest + 20 * F.st.collect + 400 * F.st.deliver + F.st.pet + F.st.chick;
  const odd = (F, now, R) => !!F && (worth(F, R) > 2 * income(F, now, R) || F.xp > 2 * work(F));
  const api = { seal, open, choose, most, worth, income, work, odd };
  root.FMGuard = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);

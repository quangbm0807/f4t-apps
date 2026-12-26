// Dice Tycoon — the wardrobe: what a block figure can wear, what unlocks it, and the
// player's own record that unlocks it. Pure data + small helpers; no DOM.
(function () {
  const SKIN = ['#ffcd75', '#f2c9a0', '#c98b5a', '#8d5a3b'];
  const HAIRC = ['#1a1c2c', '#5d275d', '#a06030', '#ef7d57', '#ffcd75', '#94b0c2'];
  const PANTS = ['#333c57', '#a06030', '#f4f4f4', '#257179', '#b13e53', '#1a1c2c', '#94b0c2', '#38b764', '#5d275d'];
  const HATS = ['hair', 'cap', 'beanie', 'helmet', 'chef', 'tophat', 'crown', 'cowboy', 'fedora', 'pirate', 'wizard', 'santa', 'nonla',
    'viking', 'catears', 'bunny', 'headset', 'flower', 'ninja', 'knight', 'astro', 'robot'];
  const SHIRTS = ['team', 'white', 'black', 'stripes', 'suit', 'gold', 'hoodie', 'overalls', 'jersey', 'aodai', 'coat', 'pirate', 'ninja',
    'robe', 'santa', 'armor', 'astro', 'robot'];
  const EXTRAS = ['none', 'glasses', 'shades', 'eyepatch', 'mustache', 'beard', 'scarf', 'cape', 'backpack', 'tail', 'wings'];
  const ICON = {
    hair: '💇', cap: '🧢', helmet: '⛑️', chef: '👨‍🍳', tophat: '🎩', crown: '👑',
    beanie: '🧶', cowboy: '🤠', fedora: '🕵️', pirate: '🏴‍☠️', wizard: '🧙', santa: '🎅', nonla: '🎋', viking: '🪓',
    catears: '🐱', bunny: '🐰', headset: '🎧', flower: '🌸', ninja: '🥷', knight: '🛡️', astro: '🧑‍🚀', robot: '🤖',
    team: '🎽', white: '👕', black: '🖤', stripes: '🦓', suit: '🤵', gold: '✨',
    hoodie: '🧥', overalls: '👖', jersey: '⚽', aodai: '👘', coat: '🧣', robe: '🔮', armor: '⚔️',
    none: '∅', glasses: '👓', shades: '🕶️', eyepatch: '🏴', mustache: '👨', beard: '🧔', scarf: '🧣', cape: '🦸',
    backpack: '🎒', tail: '🦊', wings: '🪽',
  };
  // one-tap costumes: a whole look at once (hat, outfit, extra, trousers)
  const SETS = {
    ninja: { h: 'ninja', o: 'ninja', x: 'none', p: 5 },
    pirate: { h: 'pirate', o: 'pirate', x: 'eyepatch', p: 0 },
    wizard: { h: 'wizard', o: 'robe', x: 'beard', p: 8 },
    santa: { h: 'santa', o: 'santa', x: 'beard', p: 4 },
    cowboy: { h: 'cowboy', o: 'overalls', x: 'scarf', p: 1 },
    detective: { h: 'fedora', o: 'coat', x: 'mustache', p: 0 },
    aodai: { h: 'nonla', o: 'aodai', x: 'none', p: 2 },
    viking: { h: 'viking', o: 'black', x: 'beard', p: 1 },
    cat: { h: 'catears', o: 'hoodie', x: 'tail', p: 0 },
    bunny: { h: 'bunny', o: 'overalls', x: 'none', p: 2 },
    gamer: { h: 'headset', o: 'hoodie', x: 'glasses', p: 5 },
    footy: { h: 'hair', o: 'jersey', x: 'none', p: 2 },
    knight: { h: 'knight', o: 'armor', x: 'cape', p: 6 },
    astro: { h: 'astro', o: 'astro', x: 'backpack', p: 2 },
    robot: { h: 'robot', o: 'robot', x: 'none', p: 6 },
    royal: { h: 'crown', o: 'gold', x: 'cape', p: 4 },
  };
  const SET_ICON = {
    ninja: '🥷', pirate: '🏴‍☠️', wizard: '🧙', santa: '🎅', cowboy: '🤠', detective: '🕵️', aodai: '👘', viking: '🪓',
    cat: '🐱', bunny: '🐰', gamer: '🎮', footy: '⚽', knight: '🛡️', astro: '🧑‍🚀', robot: '🤖', royal: '👑',
  };
  // item -> what unlocks it (a counter from the player's record and how many)
  const NEED = {
    helmet: { k: 'houses', n: 5 },
    chef: { k: 'plots', n: 10 },
    tophat: { k: 'hotels', n: 1 },
    crown: { k: 'wins', n: 1 },
    stripes: { k: 'games', n: 3 },
    suit: { k: 'monos', n: 1 },
    gold: { k: 'wins', n: 3 },
    knight: { k: 'houses', n: 10 },
    astro: { k: 'games', n: 5 },
    robot: { k: 'plots', n: 15 },
    wings: { k: 'wins', n: 2 },
  };
  const COUNTERS = ['games', 'wins', 'plots', 'houses', 'hotels', 'monos'];
  const DEFAULT = { s: 0, hc: 2, h: 'hair', o: 'team', p: 0, x: 'none' };

  const int = (v, max) => (Number.isInteger(v) && v >= 0 && v < max ? v : null);
  // Keep only known values; anything else falls back to the default.
  function clean(l) {
    const o = { ...DEFAULT };
    if (!l || typeof l !== 'object') return o;
    if (int(l.s, SKIN.length) != null) o.s = l.s;
    if (int(l.hc, HAIRC.length) != null) o.hc = l.hc;
    if (int(l.p, PANTS.length) != null) o.p = l.p;
    if (HATS.includes(l.h)) o.h = l.h;
    if (SHIRTS.includes(l.o)) o.o = l.o;
    if (EXTRAS.includes(l.x)) o.x = l.x;
    return o;
  }
  const unlocked = (item, prog) => !NEED[item] || ((prog && prog[NEED[item].k]) || 0) >= NEED[item].n;
  // a costume is open when every piece of it is
  const setOpen = (name, prog) => ['h', 'o', 'x'].every(k => unlocked(SETS[name][k], prog));

  function load(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key) || 'null');
      return v && typeof v === 'object' ? v : fallback;
    } catch (err) {
      return fallback;
    }
  }
  function save(key, v) {
    try {
      localStorage.setItem(key, JSON.stringify(v));
    } catch (err) {
      /* storage blocked */
    }
  }
  const PROG_KEY = 'ctp-prog';
  const LOOK_KEY = 'ctp-look';
  function prog() {
    const p = load(PROG_KEY, {});
    const o = {};
    COUNTERS.forEach(k => (o[k] = Number.isFinite(p[k]) ? p[k] : 0));
    return o;
  }
  // Adds to the record and returns the items this unlocked.
  function bump(k, n = 1) {
    const before = prog();
    const after = { ...before, [k]: before[k] + n };
    save(PROG_KEY, after);
    return Object.keys(NEED).filter(item => !unlocked(item, before) && unlocked(item, after));
  }
  function myLook() {
    const l = clean(load(LOOK_KEY, DEFAULT));
    const p = prog();
    if (!unlocked(l.h, p)) l.h = DEFAULT.h;
    if (!unlocked(l.o, p)) l.o = DEFAULT.o;
    if (!unlocked(l.x, p)) l.x = DEFAULT.x;
    return l;
  }
  const setLook = l => save(LOOK_KEY, clean(l));

  window.CTP_LOOKS = { SKIN, HAIRC, PANTS, HATS, SHIRTS, EXTRAS, ICON, SETS, SET_ICON, NEED, DEFAULT, clean, unlocked, setOpen, prog, bump, myLook, setLook };
})();

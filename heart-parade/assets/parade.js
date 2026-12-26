// Heart Parade: every pixel sprite (16 px tiles, 12×16 people). No rules here.
(function () {
  // player colours: ribbon / collar / tie, and the hearts over their boys
  const COLS = ['#f77bb5', '#41a6f6', '#a7f070', '#ffcd75', '#a77be0', '#ef7d57', '#73eff7', '#e43b44'];
  const HAIR = ['#5d3a2a', '#1a1c2c', '#b86f3c', '#e8c170', '#7a4a8c', '#3b5dc9'];
  const C = {
    ink: '#1a1c2c',
    white: '#f4f4f4',
    skin: '#ffd8b8',
    skinD: '#e8a989',
    blush: '#f79bb5',
    mouth: '#b13e53',
    navy: '#29366f',
    navyD: '#1f2850',
    slate: '#566c86',
    mist: '#94b0c2',
    green: '#38b764',
    lime: '#a7f070',
    teal: '#257179',
    brown: '#8f563b',
    brownL: '#b0754f',
    brownD: '#5d3a2a',
    gold: '#ffcd75',
    red: '#e43b44',
    pink: '#f77bb5',
  };
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))));
    return `#${c.map(v => v.toString(16).padStart(2, '0')).join('')}`;
  }
  const cache = {};
  function canvas(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const g = c.getContext('2d');
    const px = (x, y, ww, hh, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, ww, hh);
    };
    draw(px, g);
    return c;
  }
  const paintRows = (px, rows, pal, ox = 0, oy = 0) => rows.forEach((row, y) => [...row].forEach((ch, x) => ch !== '.' && pal[ch] && px(ox + x, oy + y, 1, 1, pal[ch])));

  // ---------------------------------------------------------------- the yard
  const TILES = {
    floor0: px => {
      px(0, 0, 16, 16, '#c7a27c');
      px(0, 7, 16, 1, '#b08a66');
      px(0, 15, 16, 1, '#b08a66');
      px(5, 0, 1, 7, '#b08a66');
      px(12, 8, 1, 7, '#b08a66');
      px(2, 3, 2, 1, '#d6b38e');
      px(8, 11, 2, 1, '#d6b38e');
    },
    floor1: px => {
      px(0, 0, 16, 16, '#c09a74');
      px(0, 7, 16, 1, '#a9845f');
      px(0, 15, 16, 1, '#a9845f');
      px(10, 0, 1, 7, '#a9845f');
      px(3, 8, 1, 7, '#a9845f');
      px(12, 3, 2, 1, '#d0ad88');
      px(6, 12, 2, 1, '#d0ad88');
    },
    // lockers round the edge
    wall: px => {
      px(0, 0, 16, 16, '#3b5dc9');
      px(0, 0, 16, 2, '#41a6f6');
      px(0, 14, 16, 2, '#29366f');
      px(7, 2, 2, 12, '#29366f');
      [3, 11].forEach(x => {
        px(x - 1, 4, 3, 1, '#29366f');
        px(x - 1, 6, 3, 1, '#29366f');
        px(x - 1, 8, 3, 1, '#29366f');
        px(x + 2, 10, 1, 2, C.gold);
      });
    },
    desk: px => {
      px(1, 3, 14, 9, C.ink);
      px(2, 4, 12, 6, C.brownL);
      px(2, 4, 12, 1, '#d6a06e');
      px(2, 9, 12, 1, C.brown);
      px(2, 12, 2, 3, C.ink);
      px(12, 12, 2, 3, C.ink);
      px(4, 6, 4, 2, C.white);
      px(4, 6, 4, 1, C.mist);
      px(10, 5, 1, 3, C.red);
    },
    plant: px => {
      px(3, 1, 10, 9, C.ink);
      px(2, 3, 12, 6, C.ink);
      px(4, 2, 8, 7, C.green);
      px(3, 4, 10, 4, C.green);
      px(5, 3, 3, 2, C.lime);
      px(9, 5, 2, 2, C.lime);
      px(6, 2, 1, 1, C.pink);
      px(10, 3, 1, 1, C.gold);
      px(3, 9, 10, 6, C.ink);
      px(4, 10, 8, 4, '#b86f3c');
      px(4, 10, 8, 1, '#d6935a');
    },
  };
  function tile(kind) {
    if (!cache[kind]) cache[kind] = canvas(16, 16, TILES[kind]);
    return cache[kind];
  }

  // ---------------------------------------------------------------- people (12×16)
  // Rows 0–3 hair top, 4–8 face, 9–13 body, 14–15 legs. 'f' rows are the face, by direction.
  const GIRL = {
    top: ['...oooooo...', '..ohhhhhhoRR', '.ohhhhhhhhoR', '.ohhhhhhhhho'],
    d: ['ohhsssssshho', 'ohsessssesho', 'ohsessssesho', 'ohspsssspsho', 'ohhssmmsshho'],
    r: ['ohhhssssssho', 'ohhhsssesseo', 'ohhhsssessso', 'ohhhssssspso', 'ohhhhsssmsho'],
    u: ['ohhhhhhhhhho', 'ohhhhhhhhhho', 'ohhhhhhhhhho', 'ohhhhhhhhhho', 'ohhhhhhhhhho'],
    body: ['.oowwccwwoo.', '.owwwccwwwo.', 'oswwwwwwwwso', '.okkkkkkkko.', 'okkkkkkkkkko'],
    legs: [
      ['..oso..oso..', '..ooo..ooo..'],
      ['..oso...oso.', '..ooo...ooo.'],
    ],
  };
  const BOY = {
    top: ['..oooooooo..', '.ohhhhhhhhho', 'ohhhhhhhhhho', 'ohhhhhhhhhho'],
    d: ['ohsshhhhssho', '.osesssseso.', '.osesssseso.', '.osssssssso.', '..ossmmsso..'],
    r: ['ohhhhssssso.', '.ohhssseseo.', '.ohhsssesso.', '.ohssssssso.', '..osssmsso..'],
    u: ['ohhhhhhhhhho', '.ohhhhhhhho.', '.ohhhhhhhho.', '.ohhhhhhhho.', '..ohhhhhho..'],
    body: ['..oowccwoo..', '.owwwccwwwo.', 'oswwwccwwwso', '.okkkkkkkko.', '.okkkookkko.'],
    legs: [
      ['.okko..okko.', '.ooo....ooo.'],
      ['.okko...okko', '.ooo.....ooo'],
    ],
  };
  // the fancier boys: tier 1 wears a jacket, tier 2 a jacket and sunglasses
  const JACKET = ['..ooJccJoo..', '.oJJwccwJJo.', 'osJJwccwJJso'];
  const SHADES = { d: [1, '.oGGGGGGGGo.', 2, '.osssssssso.'], r: [1, '.ohhssGGGGo.', 2, '.ohhsssssso.'] };
  const TIER_JACKET = ['', '#b13e53', '#5d275d'];
  // tier: boys only, 0 plain, 1 stylish, 2 star
  function person(kind, col, hair, face, leg, tier = 0) {
    const key = `p-${kind}-${col}-${hair}-${face}-${leg}-${tier}`;
    if (cache[key]) return cache[key];
    const T = kind === 'b' ? BOY : GIRL;
    const f = face === 'l' ? 'r' : face;
    const fr = (T[f] || T.d).slice();
    const body = T.body.slice();
    if (kind === 'b' && tier >= 1) JACKET.forEach((r, i) => (body[i] = r));
    if (kind === 'b' && tier >= 2 && SHADES[f]) {
      const s = SHADES[f];
      fr[s[0]] = s[1];
      fr[s[2]] = s[3];
    }
    const rows = [...T.top, ...fr, ...body, ...T.legs[leg ? 1 : 0]];
    const pal = { o: C.ink, h: hair, R: col, s: C.skin, e: C.ink, p: C.blush, m: C.mouth, w: C.white, c: col, k: kind === 'b' ? C.navy : shade(col, -0.45), J: TIER_JACKET[tier] || C.white, G: '#0b0d1a' };
    const c = canvas(12, 16, (px, g) => {
      if (face === 'l') {
        g.translate(12, 0);
        g.scale(-1, 1);
      }
      paintRows(px, rows, pal);
    });
    cache[key] = c;
    return c;
  }

  // ---------------------------------------------------------------- the boys: many looks
  // look is a number the rules pick at random; it splits into a hair style, a hair colour,
  // a skin tone, an extra (glasses, headphones, freckles) and an outfit (shirt or vest).
  const BOY_HAIR = ['#5d3a2a', '#1a1c2c', '#b86f3c', '#e8c170', '#7a4a8c', '#3b5dc9', '#c0cbdc', '#e43b44'];
  const SKINS = ['#ffd8b8', '#e8b48a', '#b07850'];
  const VESTS = ['#566c86', '#b13e53', '#38b764', '#ffcd75'];
  const JACKETS = ['#b13e53', '#3b5dc9', '#257179', '#333c57'];
  // hair styles: the top 4 rows, and the first face row for each direction
  const STYLES = [
    { top: BOY.top, d: 'ohsshhhhssho', r: 'ohhhhssssso.', u: 'ohhhhhhhhhho' }, // neat
    { top: ['..o.o..o.o..', '.ohohoohoho.', 'ohhhhhhhhhho', 'ohhhhhhhhhho'], d: 'ohshhhhhhsho', r: 'ohhhhhsssso.', u: 'ohhhhhhhhhho' }, // spiky
    { top: ['..oooooooo..', '.ohhhhhhhhho', 'ohhhhhhhhhho', 'ohhhhhhhhhho'], d: 'ohhhhhhhssho', r: 'ohhhhhhssso.', u: 'ohhhhhhhhhho' }, // long fringe
    { top: ['............', '..oooooooo..', '.ohhhhhhhho.', '.ohhhhhhhho.'], d: '.osssssssso.', r: '.ohhsssssso.', u: '.ohhhhhhhho.' }, // buzz cut
    { top: ['.oo.oooo.oo.', 'ohhohhhhohho', 'ohhhhhhhhhho', 'ohhhhhhhhhho'], d: 'ohhshhhhshho', r: 'ohhhhhsshso.', u: 'ohhhhhhhhhho' }, // curly
  ];
  const LOOKS = STYLES.length * BOY_HAIR.length * SKINS.length * 4 * 2;
  function lookParts(look) {
    let n = Math.abs(look | 0) % LOOKS;
    const style = n % STYLES.length;
    n = Math.floor(n / STYLES.length);
    const hair = n % BOY_HAIR.length;
    n = Math.floor(n / BOY_HAIR.length);
    const skin = n % SKINS.length;
    n = Math.floor(n / SKINS.length);
    const extra = n % 4; // 0 none, 1 glasses, 2 headphones, 3 freckles
    const outfit = Math.floor(n / 4) % 2; // 0 shirt, 1 vest
    return { style, hair, skin, extra, outfit };
  }
  const GLASSES = { d: [5, '.oLeLssLeLo.'], r: [5, '.ohhssLeLeo.'] };
  const VEST = ['..oowccwoo..', '.oVVwccwVVo.', 'osVVVccVVVso'];
  function boy(col, look, face, leg, tier = 0) {
    const key = `boy-${col}-${look}-${face}-${leg}-${tier}`;
    if (cache[key]) return cache[key];
    const L = lookParts(look);
    const S = STYLES[L.style];
    const f = face === 'l' ? 'r' : face === 'u' ? 'u' : face === 'r' ? 'r' : 'd';
    const fr = BOY[f].slice();
    fr[0] = S[f];
    const body = BOY.body.slice();
    if (tier >= 1) JACKET.forEach((r, i) => (body[i] = r));
    else if (L.outfit) VEST.forEach((r, i) => (body[i] = r));
    const rows = [...S.top, ...fr, ...body, ...BOY.legs[leg ? 1 : 0]];
    if (tier >= 2 && SHADES[f]) {
      const s = SHADES[f];
      rows[4 + s[0]] = s[1];
      rows[4 + s[2]] = s[3];
    } else if (L.extra === 1 && GLASSES[f]) rows[GLASSES[f][0]] = GLASSES[f][1];
    const skin = SKINS[L.skin];
    const pal = {
      o: C.ink,
      h: BOY_HAIR[L.hair],
      s: skin,
      e: C.ink,
      m: shade(skin, -0.45),
      w: C.white,
      c: col,
      k: C.navy,
      J: JACKETS[(L.hair + L.skin) % JACKETS.length],
      V: VESTS[(L.hair + L.style) % VESTS.length],
      G: '#0b0d1a',
      L: '#94b0c2',
    };
    if (tier >= 2) pal.J = '#5d275d';
    const c = canvas(12, 16, (px, g) => {
      if (face === 'l') {
        g.translate(12, 0);
        g.scale(-1, 1);
      }
      paintRows(px, rows, pal);
      if (L.extra === 2) {
        // headphones: a band over the top, cups over the ears
        const cup = '#73eff7';
        px(2, 1, 8, 1, C.ink);
        if (f === 'r') px(4, 5, 2, 3, cup);
        else if (f === 'd') {
          px(0, 5, 2, 3, cup);
          px(10, 5, 2, 3, cup);
        }
      } else if (L.extra === 3 && f !== 'u' && tier < 2) {
        // freckles
        const fk = shade(skin, -0.3);
        if (f === 'd') {
          px(3, 7, 1, 1, fk);
          px(8, 7, 1, 1, fk);
        } else px(8, 7, 1, 1, fk);
      }
    });
    cache[key] = c;
    return c;
  }

  // ---------------------------------------------------------------- hearts, items, fx
  const HEART = ['.oo.oo.', 'occocco', 'ocwccco', 'occccco', '.occco.', '..oco..', '...o...'];
  function heart(col) {
    const key = `heart-${col}`;
    if (!cache[key]) cache[key] = canvas(7, 7, px => paintRows(px, HEART, { o: C.ink, c: col, w: C.white }));
    return cache[key];
  }
  // a small solid heart for the beam (no outline)
  const MINI = ['.c.c.', 'ccccc', '.ccc.', '..c..'];
  function mini(col) {
    const key = `mini-${col}`;
    if (!cache[key]) cache[key] = canvas(5, 4, px => paintRows(px, MINI, { c: col }));
    return cache[key];
  }
  function choco() {
    if (!cache.choco)
      cache.choco = canvas(16, 16, px => {
        px(2, 3, 12, 11, C.ink);
        px(3, 4, 10, 9, '#6b3e2a');
        [4, 8].forEach(x => [5, 9].forEach(y => px(x, y, 3, 3, '#8f563b')));
        px(3, 4, 10, 1, '#a86a48');
        px(9, 2, 5, 13, C.ink);
        px(10, 3, 3, 11, C.red);
        px(10, 3, 3, 1, '#ff7a85');
        px(10, 8, 3, 1, C.gold);
      });
    return cache.choco;
  }
  // dizzy stars over a head: f = frame 0/1
  function dizzy(f) {
    const key = `dz-${f}`;
    if (!cache[key])
      cache[key] = canvas(12, 5, px => {
        const s = (x, y) => {
          px(x, y + 1, 3, 1, C.gold);
          px(x + 1, y, 1, 3, C.gold);
        };
        if (f) {
          s(0, 2);
          s(5, 0);
          s(9, 2);
        } else {
          s(2, 0);
          s(7, 2);
        }
      });
    return cache[key];
  }

  window.PARADE = { COLS, HAIR, C, LOOKS, shade, tile, person, boy, heart, mini, choco, dizzy };
})();

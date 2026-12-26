// Pixel Fishing: maps that come as packs. Each world-*.js file calls PFWorlds.add({...}) and holds everything about its
// maps: fish, weather, water, scene painters, beasts, texts. fish.js, art.js, beasts.js, feats.js and app.js read them
// from here, so a new map touches no other file. Loaded after i18n.js and before fish.js; in Node, fish.js requires it.
//
// add({
//   maps: { id: { icon, n: [en, vi], d: [en, vi], wx: [[weather, share], ...] (sums to 100), feat: [icon, en, vi],
//                 track: 'boss-…' (battle music), water: { night, dawn, day, dusk: [4 colours, far to near] },
//                 sky: the same shape (optional), far(x, E), near(t, E), front(x, E) } },
//   fish: [ rows like fish.js ],
//   text: { en: {...}, vi: {...} }        more interface text: 'perk.<legend id>'
//   art: h => ({ name: (c, sp) => … }),   beasts for sp.art, h = the toolkit of beasts.js (units: fish length = 1)
//   swim: { name: [mode, amp, from, waves] }   how they move (art.js SWIM); default: body
// })
// far = behind the haze, never mirrored. near = the far bank, mirrored in the water. front = boats on the water.
// E = { W, H, HZ, DY, G, S, more, spot, fleet, ph, dark, w, snow, lights, lite, h } (h = the painters of art.js)
(function (root) {
  'use strict';
  const maps = Object.create(null);
  const W = {
    maps,
    ids: [],
    fish: [],
    art: [],
    swim: {},
    of: id => maps[id] || null,
    add(p) {
      Object.keys(p.maps || {}).forEach(id => {
        maps[id] = p.maps[id];
        W.ids.push(id);
      });
      W.fish.push(...(p.fish || []));
      if (p.art) W.art.push(p.art);
      Object.assign(W.swim, p.swim || {});
      const T = root.PF_I18N;
      if (!T) return;
      ['en', 'vi'].forEach((l, i) => {
        Object.keys(p.maps || {}).forEach(id => {
          T[l][`map.${id}`] = p.maps[id].n[i];
          T[l][`map.${id}.d`] = p.maps[id].d[i];
        });
        Object.assign(T[l], (p.text || {})[l] || {});
      });
    },
  };
  root.PFWorlds = W;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = W;
    ['alps', 'latin', 'cities', 'wonders', 'more', 'real1', 'real2', 'fairy', 'brush', 'hawaii', 'rapanui', 'titicaca', 'guilin', 'rare', 'snakes', 'kinds', 'angkor', 'bali', 'rio', 'london', 'istanbul', 'antarctica', 'norway', 'maldives'].forEach(n => {
      if (require('fs').existsSync(require('path').join(__dirname, `world-${n}.js`))) require(`./world-${n}.js`);
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);

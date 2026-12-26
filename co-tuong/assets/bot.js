// The bot runs in a Worker so the board never freezes while it thinks. The page passes the version stamp
// of its own files along (bot.js?v=…), so the Worker always loads the matching rules.
importScripts(`./search.js${self.location.search}`, `./rules.js${self.location.search}`);
self.onmessage = e => {
  const { id, g, lv } = e.data;
  self.postMessage({ id, m: self.RULES.best(g, lv) });
};

// Werewolf — a Free4Talk External App (social deduction, voice first).
// The app is the narrator: it deals secret roles, runs the night in the app
// (wolves pick a victim, the seer checks someone, the guard protects someone),
// then the day happens out loud in the Free4Talk room: everyone speaks in turn,
// discusses and votes. The OWNER's browser runs the game: it alone knows every
// role and broadcasts a public STATE that never contains them until the end.
// Each player gets only their own secrets in a private PRIV message.

const f4t = window.Free4Talk();
const $ = s => document.querySelector(s);
function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}
const shuffle = a => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
};

// ---------------------------------------------------------------- language
// Each player picks English or Vietnamese for themselves (remembered). Strings
// are written in English in the code; i18n.js maps them to Vietnamese.
const VI = window.WW_VI || {};
let lang = (() => {
  try {
    const v = localStorage.getItem('ww-lang');
    if (v === 'en' || v === 'vi') return v;
  } catch (err) {
    /* storage blocked */
  }
  return /^vi\b/i.test(navigator.language || '') ? 'vi' : 'en';
})();
function t(s, ...args) {
  let r = (lang === 'vi' && VI[s]) || s;
  args.forEach((a, i) => (r = r.split(`{${i}}`).join(String(a))));
  return r;
}

const ROLE_MS = 20000;
const DAWN_MS = 10000;
const RESULT_MS = 10000;
const NIGHT_GRACE = 3000; // once every night action is in, the night ends this soon
const MIN_PLAYERS = 5;
const TALK_TIMES = [0, 20, 30, 45, 60, 90];
const DISCUSS_TIMES = [0, 30, 60, 90, 120, 180];
const VOTE_TIMES = [20, 30, 45, 60];
const NIGHT_TIMES = [20, 30, 45, 60, 90];
const SKIP = '-'; // a vote for nobody
const HUNT_MS = 20000; // the hunter's last shot
const SHOT_MS = 6000; // how long everyone sees where it landed

// weight: how much the role helps the village (+) or the wolves (−), on the
// Ultimate Werewolf scale (a plain villager is +1, a werewolf −6).
// min: the smallest game the role joins when the app picks the roles.
// prio: which roles the balance keeps first when it cannot keep them all.
// pack: hunts with the wolves at night (counts as a werewolf for the win).
// group: the role comes in a group of this many cards (the Masons).
// max: the most cards of this role the host can set by hand.
const ROLES = {
  wolf: {
    icon: '🐺',
    name: 'Werewolf',
    team: 'wolf',
    pack: true,
    weight: -6,
    max: 6,
    goal: 'Each night, agree with your pack on one player to kill. By day, act like a villager.',
  },
  alpha: {
    icon: '👑',
    name: 'Alpha Wolf',
    team: 'wolf',
    pack: true,
    weight: -8,
    min: 11,
    prio: 2,
    goal: 'A werewolf the Seer cannot see: checked, you look like a villager. Hunt with your pack.',
  },
  cub: {
    icon: '🐾',
    name: 'Wolf Cub',
    team: 'wolf',
    pack: true,
    weight: -8,
    min: 10,
    prio: 3,
    goal: 'A werewolf. If you die, your angry pack kills two players the next night.',
  },
  minion: {
    icon: '🦹',
    name: 'Minion',
    team: 'wolf',
    weight: -6,
    min: 9,
    prio: 2,
    goal: 'You know the werewolves, but they do not know you, and the Seer sees you as “not a werewolf”. Help the wolves win, even if it costs your life.',
  },
  apprentice: {
    icon: '🔭',
    name: 'Apprentice Seer',
    team: 'village',
    weight: 4,
    min: 12,
    prio: 4,
    goal: 'No power at first. When the Seer dies, you become the new Seer.',
  },
  elder: {
    icon: '👴',
    name: 'Elder',
    team: 'village',
    weight: 3,
    min: 8,
    prio: 3,
    goal: 'Tough as old boots: the first wolf attack does not kill you, the second one does. The poison and the vote kill you at once.',
  },
  mason: {
    icon: '🤝',
    name: 'Mason',
    team: 'village',
    weight: 2,
    min: 12,
    prio: 2,
    group: 2,
    max: 3,
    goal: 'The Masons know each other from the start: someone you can trust. You have no night power.',
  },
  cursed: {
    icon: '😈',
    name: 'Cursed',
    team: 'village',
    weight: -3,
    min: 10,
    prio: 1,
    goal: 'A villager… until the wolves attack you. Then you do not die: you become a werewolf and join the pack.',
  },
  tanner: {
    icon: '🥀',
    name: 'Tanner',
    team: 'tanner',
    weight: -2,
    min: 10,
    prio: 1,
    goal: 'You are tired of life. You win alone if the village hangs you. Look suspicious… but not too much.',
  },
  seer: {
    icon: '🔮',
    name: 'Seer',
    team: 'village',
    weight: 7,
    min: 5,
    prio: 9,
    goal: 'Each night, check one player: werewolf or not? Help the village without getting killed.',
  },
  guard: {
    icon: '🛡️',
    name: 'Guard',
    team: 'village',
    weight: 3,
    min: 7,
    prio: 5,
    goal: 'Each night, protect one player (yourself too) from the wolves. Not the same player two nights in a row.',
  },
  witch: {
    icon: '🧪',
    name: 'Witch',
    team: 'village',
    weight: 4,
    min: 8,
    prio: 6,
    goal: 'You see who the wolves attack. One potion to save them, one to poison anyone: each once per game, never both in one night.',
  },
  hunter: {
    icon: '🏹',
    name: 'Hunter',
    team: 'village',
    weight: 3,
    min: 9,
    prio: 4,
    goal: 'When you die, you shoot one player and take them with you. Not if the witch poisoned you.',
  },
  cupid: {
    icon: '💘',
    name: 'Cupid',
    team: 'village',
    weight: -3,
    min: 9,
    prio: 2,
    goal: 'On the first night, make two players fall in love (you may pick yourself). If one dies, the other dies of a broken heart.',
  },
  fool: {
    icon: '🃏',
    name: 'Fool',
    team: 'village',
    weight: 2,
    min: 10,
    prio: 3,
    goal: 'If the village hangs you, you show your card and live, but you can no longer vote.',
  },
  villager: {
    icon: '🧑‍🌾',
    name: 'Villager',
    team: 'village',
    weight: 1,
    goal: 'No night power. Listen carefully, ask questions and vote the werewolves out.',
  },
};
const ROLE_ORDER = ['wolf', 'alpha', 'cub', 'minion', 'seer', 'apprentice', 'witch', 'guard', 'hunter', 'elder', 'mason', 'cupid', 'fool', 'cursed', 'tanner', 'villager'];
// Every role but the plain wolf and villager: the host can allow each (theme "My roles").
const SPECIALS = ['seer', 'witch', 'guard', 'hunter', 'fool', 'cupid', 'alpha', 'elder', 'apprentice', 'mason', 'cub', 'minion', 'cursed', 'tanner'];
const DEFAULT_ON = ['seer', 'witch', 'guard', 'hunter', 'fool', 'cupid', 'alpha'];
// Suggested setups: a pool of roles each. The app picks how many of each for the
// number of players, with the same fairness rules as always (see composition()).
// core: the roles that make the theme what it is: always in once the game is big enough.
const THEMES = [
  { id: 'starter', icon: '🌱', name: 'Starter', desc: 'Few powers, easy to follow. Good for a first game.', roles: ['seer', 'guard', 'hunter'] },
  { id: 'classic', icon: '🏛️', name: 'Classic', desc: 'The well-known roles: Seer, Witch, Guard, Hunter, Cupid…', roles: DEFAULT_ON },
  {
    id: 'pack',
    icon: '🐺',
    name: 'Wolf pack',
    desc: 'More kinds of wolves, and a village that can take a hit.',
    roles: ['seer', 'apprentice', 'witch', 'guard', 'elder', 'mason', 'alpha', 'cub', 'minion'],
    core: ['seer', 'cub', 'minion'],
  },
  {
    id: 'chaos',
    icon: '🎭',
    name: 'Chaos',
    desc: 'Twists everywhere: the Cursed, the Tanner, lovers and the Fool.',
    roles: ['seer', 'witch', 'guard', 'hunter', 'cupid', 'fool', 'cursed', 'tanner', 'cub'],
    core: ['seer', 'cursed', 'tanner'],
  },
  { id: 'mine', icon: '✋', name: 'My roles', desc: 'You choose which roles may join; the app sets the counts.', roles: null },
];
const roleName = r => (ROLES[r] ? t(ROLES[r].name) : '?');
const roleLabel = r => (ROLES[r] ? `${ROLES[r].icon} ${roleName(r)}` : '?');
// A role at death, with the card they were dealt when it changed: "😈→🐺 Werewolf".
const roleTag = (r, dealt) => (dealt && ROLES[dealt] ? `${ROLES[dealt].icon}→${roleLabel(r)}` : roleLabel(r));
// A werewolf that hunts with the pack (the Minion is on their team, but is not one).
const wolfy = r => !!ROLES[r] && !!ROLES[r].pack;
const teamOf = r => (ROLES[r] ? ROLES[r].team : '');
// What the Seer sees: the Alpha hides, the Minion and an unbitten Cursed look human.
const looksWolf = r => wolfy(r) && r !== 'alpha';
// Night actions: the alpha hunts with the pack.
const actRole = r => (wolfy(r) ? 'wolf' : r);

// ---------------------------------------------------------------- session
let me = { id: '', role: '' };
let participants = [];
let displayMode = 'NORMAL';
let started = false;

const isOwner = () => me.role === 'OWNER';
function ownerId() {
  const o = participants.find(p => p.role === 'OWNER');
  return o ? o.id : isOwner() ? me.id : '';
}
function allIds() {
  const ids = participants.map(p => p.id);
  if (me.id && !ids.includes(me.id)) ids.push(me.id);
  return ids;
}

// ---------------------------------------------------------------- network
function send(to, data) {
  const list = [].concat(to).filter(id => id && id !== me.id);
  if (list.length) f4t.sendTcpMessage(list, data);
}
const broadcast = data => send(allIds(), data);
function deliver(id, data) {
  if (id === me.id) onClient(me.id, data);
  else send(id, data);
}
function deliverAll(data) {
  broadcast(data);
  onClient(me.id, data);
}
function toOwner(data) {
  if (isOwner()) onOwner(me.id, data);
  else send(ownerId(), data);
}

// ---------------------------------------------------------------- public state
let S = {
  phase: 'LOBBY', // LOBBY | ROLE | NIGHT | DAWN | DAY | DISCUSS | VOTE | DEFENSE | RESULT | END
  game: 0,
  night: 0,
  day: 0,
  roster: [],
  alive: [],
  order: [],
  turn: 0,
  speakerId: '',
  ready: [], // ROLE: "got my role"; DISCUSS: "ready to vote"
  voted: [],
  votes: null, // { voter: target } — public only in RESULT
  tie: [],
  candidates: [],
  revote: false,
  deaths: [], // { id, role | null, n, how: 'wolf' | 'poison' | 'vote' | 'love' | 'shot' | 'left' }
  lastDeaths: [], // who died last night
  lastOut: null, // { id, role | null } after a vote, null when nobody
  fooled: [], // fools the village tried to hang: alive, but no vote
  foolOut: '', // the fool shown at this verdict
  broken: [], // who died of a broken heart at this dawn / verdict / shot
  hunt: null, // { id, target, n } while the hunter takes the last shot
  events: [], // public story of the game: { k: 'night' | 'vote' | 'left' | 'shot' | 'love', n, ... }
  next: '', // what comes after DAWN / RESULT: 'day' | 'night' | 'defense' | 'hunt' | 'end'
  comp: null, // role -> cards in this game
  scores: {},
  end: null, // { winner, roles, reason }
  note: '',
  watchers: [],
  settings: {
    talkTime: 45,
    discussTime: 60,
    voteTime: 30,
    nightTime: 30,
    setup: 'auto', // auto: the app picks fair counts from a theme's roles; custom: the host sets every count
    theme: 'classic',
    counts: {}, // custom: role -> cards; villagers fill the rest
    ...Object.fromEntries(SPECIALS.map(r => [r, DEFAULT_ON.includes(r) ? 1 : 0])), // theme "My roles"
    reveal: 1,
  },
};
let deadline = 0;
let priv = null; // my private PRIV snapshot
let myVote = '';
let curGame = -1;
let prevPhase = '';

const amAlive = () => S.alive.includes(me.id);
const playerIds = () => allIds().filter(id => !S.watchers.includes(id));
const inGame = () => !['LOBBY', 'END'].includes(S.phase);
const seatIds = () => (inGame() || S.phase === 'END' ? S.roster : allIds());
const inRoster = () => S.roster.includes(me.id);
const myP = () => (priv && priv.game === S.game ? priv : null);
const myRole = () => (myP() ? myP().role : '');
const talkPhase = () => S.phase === 'DAY' || S.phase === 'DEFENSE';
const deathOf = id => S.deaths.find(d => d.id === id);

function lsGet(k, d) {
  try {
    const v = localStorage.getItem(k);
    return v == null ? d : v;
  } catch (err) {
    return d;
  }
}
function lsSet(k, v) {
  try {
    localStorage.setItem(k, v);
  } catch (err) {
    /* storage blocked */
  }
}

let wantWatch = lsGet('ww-watch', '0') === '1';
function setWantWatch(on) {
  wantWatch = on;
  lsSet('ww-watch', on ? '1' : '0');
  sound.click();
  toOwner({ t: 'SEAT', watch: on });
  barKey = '';
  render();
}

function applyState(s, rem) {
  if (!s || typeof s !== 'object') return;
  S = s;
  if (S.game !== curGame) {
    curGame = S.game;
    myVote = '';
  }
  if (S.phase !== 'VOTE') myVote = '';
  deadline = rem ? Date.now() + rem : 0;
  if (S.phase !== prevPhase) {
    onPhaseChange(prevPhase, S.phase);
    prevPhase = S.phase;
  }
  speakerPing();
  render();
}

// ---------------------------------------------------------------- owner (game server)
const O = {
  roles: {}, // the role each player has now (a bitten Cursed is a wolf, a promoted Apprentice the Seer)
  orig: {}, // the card each player was dealt
  picks: {}, // wolf -> [targets], this night
  kills: 1, // how many players the pack kills tonight (2 after the Wolf Cub died)
  rage: false, // the Wolf Cub died: the next night the pack kills two
  scarred: [], // Elders who survived a wolf attack
  tanner: '', // the Tanner the village hanged: they win
  heal: '', // the witch saves this victim tonight
  seerPick: '',
  guardPick: '',
  lastGuard: '',
  seen: [], // { n, id, wolf }
  potions: { heal: 1, poison: 1 }, // the witch's, once per game each
  poison: '', // the witch poisons this player tonight
  witchDone: false,
  cupidPicks: [],
  lovers: [], // two ids once Cupid has chosen
  huntPending: '', // the hunter who died and still owes the last shot
  chat: [], // { id, text, n }
  votes: {},
  endsAt: 0,
};

function push() {
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  broadcast({ t: 'STATE', s: S, rem });
  applyState(S, rem);
}

// How many wolves picked each living player tonight (each wolf picks up to O.kills).
function packTally() {
  const tally = {};
  aliveWolves().forEach(w =>
    (O.picks[w] || []).forEach(t => {
      if (S.alive.includes(t)) tally[t] = (tally[t] || 0) + 1;
    })
  );
  return tally;
}
// The players the pack attacks: the most-picked ones (a tie is decided at random).
function packTargets() {
  const tally = packTally();
  return shuffle(Object.keys(tally))
    .sort((a, b) => tally[b] - tally[a])
    .slice(0, O.kills);
}
// What the witch sees: the players the wolves are attacking, or none while that is not settled.
function witchSees() {
  const tally = packTally();
  const ids = Object.keys(tally).sort((a, b) => tally[b] - tally[a]);
  if (!ids.length) return [];
  const k = Math.min(O.kills, ids.length);
  // Settled when the k-th pick is ahead of the next one.
  if (ids.length > k && tally[ids[k - 1]] === tally[ids[k]]) return [];
  return ids.slice(0, k);
}

function privFor(id) {
  const role = O.roles[id] || '';
  const night = S.phase === 'NIGHT';
  const p = { t: 'PRIV', game: S.game, night: S.night, role, dealt: O.orig[id] || role };
  if (wolfy(role)) {
    p.pack = S.roster.filter(x => wolfy(O.roles[x]));
    p.packRoles = Object.fromEntries(p.pack.map(x => [x, O.roles[x]]));
    p.picks = night ? Object.fromEntries(Object.entries(O.picks).map(([w, l]) => [w, [...l]])) : {};
    p.kills = O.kills;
    p.chat = O.chat.slice(-40);
  }
  // The Minion knows the pack; the pack does not know the Minion.
  if (role === 'minion') p.wolves = S.roster.filter(x => wolfy(O.roles[x]));
  if (role === 'mason') p.masons = S.roster.filter(x => x !== id && O.roles[x] === 'mason');
  if (role === 'elder') p.scarred = O.scarred.includes(id);
  if (role === 'seer') {
    p.seen = O.seen.map(x => ({ ...x }));
    p.pick = night ? O.seerPick : '';
  }
  if (role === 'guard') {
    p.lastGuard = O.lastGuard;
    p.pick = night ? O.guardPick : '';
  }
  if (role === 'witch') {
    p.potions = { ...O.potions };
    p.victims = night ? witchSees() : [];
    p.victim = p.victims[0] || '';
    p.heal = night ? O.heal : '';
    p.pick = night ? O.poison : '';
    p.done = night && O.witchDone;
  }
  if (role === 'cupid') {
    p.lovers = O.lovers.length ? [...O.lovers] : [...O.cupidPicks];
    p.pick = '';
  }
  // Lovers learn who they love at the first dawn.
  if (O.lovers.includes(id) && !(night && S.night === 1)) p.lover = O.lovers.find(x => x !== id);
  if (S.hunt && S.hunt.id === id) p.hunt = true;
  return p;
}
const sendPriv = id => S.roster.includes(id) && deliver(id, privFor(id));
const sendPrivAll = () => S.roster.forEach(sendPriv);
const sendPrivRole = role => S.roster.filter(id => (role === 'wolf' ? wolfy(O.roles[id]) : O.roles[id] === role)).forEach(sendPriv);

function syncTo(id) {
  if (!id || id === me.id) return;
  const rem = O.endsAt ? Math.max(0, O.endsAt - Date.now()) : 0;
  send(id, { t: 'STATE', s: S, rem });
  if ((inGame() || S.phase === 'END') && S.roster.includes(id)) send(id, privFor(id));
}

// Logs travel as an English key + args; each player translates them on arrival.
// An arg like { role: 'wolf' } becomes the role label in the reader's language.
const logAll = (text, kind = 'sys', who, args) => deliverAll({ t: 'LOG', text, args, kind, who });

// persistence (host only)
function saveOwner() {
  lsSet('ww-settings', JSON.stringify(S.settings));
}
function loadOwner() {
  try {
    const v = JSON.parse(lsGet('ww-settings', 'null'));
    if (!v) return;
    const st = S.settings;
    if (TALK_TIMES.includes(v.talkTime)) st.talkTime = v.talkTime;
    if (DISCUSS_TIMES.includes(v.discussTime)) st.discussTime = v.discussTime;
    if (VOTE_TIMES.includes(v.voteTime)) st.voteTime = v.voteTime;
    if (NIGHT_TIMES.includes(v.nightTime)) st.nightTime = v.nightTime;
    [...SPECIALS, 'reveal'].forEach(k => [0, 1].includes(v[k]) && (st[k] = v[k]));
    if (['auto', 'custom'].includes(v.setup)) st.setup = v.setup;
    if (THEMES.some(x => x.id === v.theme)) st.theme = v.theme;
    // Saved before themes existed: "balance off" or a fixed wolf count was the host's own mix.
    else if (v.balance === 0 || v.wolves) st.theme = 'mine';
    if (v.counts && typeof v.counts === 'object')
      st.counts = Object.fromEntries(
        ROLE_ORDER.filter(r => r !== 'villager' && Number.isInteger(v.counts[r])).map(r => [r, Math.max(0, Math.min(maxCount(r), v.counts[r]))])
      );
  } catch (err) {
    /* ignore */
  }
}

// ---- role mix
// Two ways to set up a game (host setting):
//
// AUTO (default): the host picks a theme (a pool of roles), the app picks how many
// of each for this many players. A role joins only from its `min` players up. Fair means:
//  1. the role weights add up close to 0 (within BALANCE_TOL),
//  2. about 1 werewolf per 4 players when roles are shown on death, 1 per 5 when not
//     (hidden roles help the wolves),
//  3. then as many special roles as fit, the most useful first,
//  4. and at least a third of the village stays plain villagers, so there is room to bluff.
// The Seer, when in the pool, is always in: it is the heart of the game. So are a
// theme's core roles (the Cursed and the Tanner in Chaos…) from their `min` players. Special
// wolves (Alpha, Cub) replace plain ones and always leave at least one plain wolf.
//
// CUSTOM: the host sets the number of every role by hand; villagers fill the rest.
// The balance meter still shows who has the edge.
const BALANCE_TOL = 3;
const maxCount = r => (ROLES[r] && ROLES[r].max) || 1;
const themeOf = st => THEMES.find(x => x.id === st.theme) || THEMES[1];
const poolOf = st => themeOf(st).roles || SPECIALS.filter(r => st[r]);
function wolfRange(n, st) {
  const lo = Math.max(1, Math.floor(n / (st.reveal ? 5 : 6)));
  const hi = st.reveal ? (n <= 6 ? 1 : Math.floor(n / 3)) : n <= 7 ? 1 : Math.floor(n / 4);
  return [lo, Math.max(lo, Math.min(hi, Math.floor((n - 1) / 2)))];
}
function mixScore(c, st) {
  const hidden = st.reveal ? 0 : -1; // each wolf is a bit stronger when nobody learns roles
  return ROLE_ORDER.reduce((a, r) => a + (c[r] || 0) * (ROLES[r].weight + (wolfy(r) ? hidden : 0)), 0);
}
const killers = c => ROLE_ORDER.reduce((a, r) => a + (wolfy(r) ? c[r] || 0 : 0), 0);
function finish(c, n, st, off) {
  ROLE_ORDER.forEach(r => (c[r] = c[r] || 0));
  const wolves = killers(c);
  const problem = n < MIN_PLAYERS ? 'players' : c.villager < 0 ? 'roles' : !wolves ? 'nowolf' : wolves * 2 >= n ? 'wolves' : '';
  return { ...c, wolves, off, score: mixScore(c, st), problem, ok: !problem };
}
const compCache = new Map();
function composition(n, st = S.settings) {
  if (st.setup === 'custom') return customComp(n, st);
  const pool = poolOf(st);
  const core = themeOf(st).core || ['seer'];
  const key = JSON.stringify([n, pool, core, st.reveal]);
  if (!compCache.has(key)) {
    if (compCache.size > 300) compCache.clear();
    compCache.set(key, autoComp(n, pool, st, core));
  }
  const c = compCache.get(key);
  return { ...c, off: { ...c.off } };
}
function customComp(n, st) {
  const c = {};
  let used = 0;
  ROLE_ORDER.forEach(r => {
    if (r === 'villager') return;
    c[r] = Math.max(0, Math.min(maxCount(r), st.counts[r] || 0));
    used += c[r];
  });
  c.villager = n - used;
  return finish(c, n, st, {});
}
function autoComp(n, allowed, st, core) {
  const eligible = allowed.filter(r => n >= ROLES[r].min);
  const must = eligible.filter(r => core.includes(r));
  const [lo, hi] = wolfRange(n, st);
  const ratio = n / (st.reveal ? 4 : 5);
  let best = null;
  for (let m = 0; m < 1 << eligible.length; m++) {
    const sub = eligible.filter((_, i) => m & (1 << i));
    if (must.some(r => !sub.includes(r))) continue;
    const variants = sub.filter(wolfy);
    const others = sub.filter(r => !wolfy(r));
    const slots = others.reduce((a, r) => a + (ROLES[r].group || 1), 0);
    const prio = sub.reduce((a, r) => a + ROLES[r].prio, 0);
    for (let w = lo; w <= hi; w++) {
      // A special wolf needs a plain one beside it: a lone Alpha the Seer cannot find would be unbeatable.
      if (variants.length > w - 1) continue;
      const c = { wolf: w - variants.length, villager: n - w - slots };
      variants.forEach(r => (c[r] = 1));
      others.forEach(r => (c[r] = ROLES[r].group || 1));
      if (c.villager < Math.max(1, Math.floor((n - w) / 3))) continue;
      const score = mixScore(c, st);
      const key = [Math.max(0, Math.abs(score) - BALANCE_TOL), Math.abs(w - ratio), -prio, Math.abs(score)];
      if (!best || cmpKey(key, best.key) < 0) best = { key, c };
    }
  }
  let c = best && best.c;
  if (!c) {
    const w = Math.max(1, Math.floor((n + 1) / 4));
    c = { wolf: w, villager: n - w };
  }
  // Why a role of the pool is not in: too few players, or it would tip the balance.
  const off = {};
  allowed.forEach(r => {
    if (!c[r]) off[r] = n < ROLES[r].min ? 'players' : 'balance';
  });
  return finish({ ...c }, n, st, off);
}
function cmpKey(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function setWatch(id, on) {
  const has = S.watchers.includes(id);
  if (on === has) return false;
  S.watchers = on ? [...S.watchers, id] : S.watchers.filter(w => w !== id);
  return true;
}

const canStart = () => composition(playerIds().length).ok;

function startGame() {
  if (!canStart()) return;
  const roster = shuffle(playerIds());
  const c = composition(roster.length);
  const deck = shuffle(ROLE_ORDER.flatMap(r => Array(c[r]).fill(r)));
  O.roles = {};
  roster.forEach((id, i) => (O.roles[id] = deck[i]));
  O.orig = { ...O.roles };
  Object.assign(O, {
    picks: {},
    kills: 1,
    rage: false,
    scarred: [],
    tanner: '',
    seerPick: '',
    guardPick: '',
    lastGuard: '',
    seen: [],
    potions: { heal: 1, poison: 1 },
    heal: '',
    poison: '',
    witchDone: false,
    cupidPicks: [],
    lovers: [],
    huntPending: '',
    chat: [],
    votes: {},
  });
  roster.forEach(id => {
    if (S.scores[id] == null) S.scores[id] = 0;
  });
  Object.assign(S, {
    phase: 'ROLE',
    game: S.game + 1,
    night: 0,
    day: 0,
    roster,
    alive: [...roster],
    order: [],
    turn: 0,
    speakerId: '',
    ready: [],
    voted: [],
    votes: null,
    tie: [],
    candidates: [],
    revote: false,
    deaths: [],
    lastDeaths: [],
    lastOut: null,
    fooled: [],
    foolOut: '',
    broken: [],
    hunt: null,
    events: [],
    next: '',
    comp: Object.fromEntries(ROLE_ORDER.map(r => [r, c[r]])),
    end: null,
    note: '',
  });
  O.endsAt = Date.now() + ROLE_MS;
  push();
  sendPrivAll();
  logAll(c.wolves > 1 ? 'Game {0}: {1} players, {2} werewolves.' : 'Game {0}: {1} players, {2} werewolf.', 'sys', '', [S.game, roster.length, c.wolves]);
}

const aliveWith = role => S.alive.filter(id => O.roles[id] === role);
const aliveWolves = () => S.alive.filter(id => wolfy(O.roles[id]));
// Who may vote: the living, minus a fool the village already tried to hang.
const voters = () => S.alive.filter(id => !S.fooled.includes(id));

// A death, and what it sets off: a lover dies of a broken heart, a hunter owes a
// last shot (not when poisoned, not when they left the room).
function kill(id, how) {
  if (!S.alive.includes(id)) return;
  S.alive = S.alive.filter(a => a !== id);
  const n = ['wolf', 'poison'].includes(how) || (how === 'love' && S.phase === 'NIGHT') ? S.night : S.day || S.night;
  const role = O.roles[id];
  // role: what they were at death; dealt: their first card, when that changed (Cursed, Apprentice).
  const dealt = S.settings.reveal && O.orig[id] !== role ? O.orig[id] : undefined;
  S.deaths.push({ id, role: S.settings.reveal ? role : null, dealt, n, how });
  if (role === 'hunter' && !['poison', 'left'].includes(how)) O.huntPending = id;
  // The Wolf Cub's pack takes revenge: two kills the next night.
  if (role === 'cub' && how !== 'left') O.rage = true;
  if (role === 'seer') promoteApprentice();
  const mate = O.lovers.includes(id) ? O.lovers.find(x => x !== id) : '';
  if (mate && S.alive.includes(mate)) {
    S.broken = [...S.broken, mate];
    kill(mate, 'love');
  }
}

// The Seer died: a living Apprentice Seer takes over (with a fresh notebook).
function promoteApprentice() {
  const ap = S.alive.find(x => O.roles[x] === 'apprentice');
  if (!ap) return;
  O.roles[ap] = 'seer';
  O.seen = [];
  O.seerPick = '';
  deliver(ap, { t: 'LOG', kind: 'village', text: '🔭 The Seer is dead. You are the new Seer: from tonight, check one player each night.' });
  setTimeout(() => sendPriv(ap), 0);
}

// The wolves attack a player who was not protected. The Cursed turns, a fresh Elder survives.
function wolfBite(id) {
  const role = O.roles[id];
  if (role === 'cursed') {
    O.roles[id] = 'wolf';
    deliver(id, { t: 'LOG', kind: 'wolf', text: '😈 The wolves bit you… you are now a WEREWOLF. Hunt with the pack!' });
    S.roster
      .filter(x => x !== id && wolfy(O.roles[x]))
      .forEach(w => deliver(w, { t: 'LOG', kind: 'wolf', who: id, text: 'was the Cursed and joins the pack! 🐺' }));
    return;
  }
  if (role === 'elder' && !O.scarred.includes(id)) {
    O.scarred = [...O.scarred, id];
    deliver(id, { t: 'LOG', kind: 'village', text: '👴 The wolves attacked you, but you survived. The next attack will kill you.' });
    return;
  }
  kill(id, 'wolf');
}

// Lovers from both teams play for themselves: they win if they are the last two standing.
const mixedLovers = () => O.lovers.length === 2 && teamOf(O.roles[O.lovers[0]]) !== teamOf(O.roles[O.lovers[1]]);
function winner() {
  if (O.tanner) return 'tanner';
  if (mixedLovers() && S.alive.length === 2 && O.lovers.every(id => S.alive.includes(id))) return 'lovers';
  const wolves = aliveWolves().length;
  if (!wolves) return 'village';
  if (wolves >= S.alive.length - wolves) return 'wolf';
  return '';
}
const wonBy = (id, w) => (w === 'lovers' ? O.lovers.includes(id) : w === 'tanner' ? id === O.tanner : teamOf(O.roles[id]) === w);

// ---- night: everything happens silently in the app
function startNight() {
  S.night++;
  Object.assign(O, { picks: {}, seerPick: '', guardPick: '', heal: '', poison: '', witchDone: false, kills: O.rage ? 2 : 1, rage: false });
  Object.assign(S, { phase: 'NIGHT', speakerId: '', ready: [], voted: [], votes: null, tie: [], candidates: [], revote: false, broken: [], foolOut: '' });
  O.endsAt = Date.now() + S.settings.nightTime * 1000;
  push();
  sendPrivAll();
}

function onAct(from, kind, target) {
  if (S.phase === 'HUNT') return onShoot(from, kind, target);
  if (S.phase !== 'NIGHT' || !S.alive.includes(from)) return;
  const role = O.roles[from];
  const ok = target && S.alive.includes(target);
  if (kind === 'kill' && wolfy(role)) {
    if (target && (!ok || wolfy(O.roles[target]))) return;
    // Tap a player to pick them, tap again to drop them. With two kills, a third pick replaces the oldest.
    const cur = O.picks[from] || [];
    const next = !target ? [] : cur.includes(target) ? cur.filter(x => x !== target) : [...cur, target].slice(-O.kills);
    if (next.length) O.picks[from] = next;
    else delete O.picks[from];
    sendPrivRole('wolf');
    sendPrivRole('witch');
  } else if (kind === 'see' && role === 'seer') {
    if (O.seerPick || !ok || target === from) return;
    O.seerPick = target;
    // The alpha wolf looks like a villager to the seer.
    const wolf = looksWolf(O.roles[target]);
    O.seen.push({ n: S.night, id: target, wolf });
    sendPriv(from);
    deliver(from, { t: 'LOG', kind: wolf ? 'wolf' : 'village', who: target, text: wolf ? '🔮 is a WEREWOLF!' : '🔮 is not a werewolf.' });
  } else if (kind === 'guard' && role === 'guard') {
    if (!ok || target === O.lastGuard) return;
    O.guardPick = target;
    sendPriv(from);
  } else if (role === 'witch' && !O.witchDone) {
    if (kind === 'heal') {
      // Save one of tonight's victims: not yourself, and never with the poison the same night.
      if (!O.potions.heal) return;
      if (target && (O.poison || target === from || !witchSees().includes(target))) return;
      O.heal = target;
    } else if (kind === 'poison') {
      if (!O.potions.poison) return;
      if (target && (!ok || target === from || O.heal)) return;
      O.poison = O.poison === target ? '' : target;
    } else if (kind === 'done') O.witchDone = true;
    else return;
    sendPriv(from);
  } else if (kind === 'love' && role === 'cupid' && S.night === 1 && O.lovers.length < 2) {
    if (!ok) return;
    O.cupidPicks = O.cupidPicks.includes(target) ? O.cupidPicks.filter(x => x !== target) : [...O.cupidPicks, target];
    if (O.cupidPicks.length === 2) O.lovers = [...O.cupidPicks];
    sendPriv(from);
  } else return;
  checkNightDone();
}

function nightDone() {
  // The pack is done when every wolf picked the same players, as many as tonight's kills.
  const want = Math.min(O.kills, S.alive.filter(id => !wolfy(O.roles[id])).length);
  const picks = aliveWolves().map(w => [...(O.picks[w] || [])].sort().join());
  const wolvesDone = picks.every(p => p && p === picks[0] && p.split(',').length === want);
  const seerDone = !aliveWith('seer').length || !!O.seerPick;
  const guardDone = !aliveWith('guard').length || !!O.guardPick;
  const witchDone = !aliveWith('witch').length || O.witchDone || (!O.potions.heal && !O.potions.poison);
  const cupidDone = S.night > 1 || !aliveWith('cupid').length || O.lovers.length === 2;
  return wolvesDone && seerDone && guardDone && witchDone && cupidDone;
}
function checkNightDone() {
  if (S.phase !== 'NIGHT' || !nightDone()) return;
  const soon = Date.now() + NIGHT_GRACE;
  if (O.endsAt > soon) {
    O.endsAt = soon;
    push();
  }
}

function endNight() {
  if (S.phase !== 'NIGHT') return;
  // The pack's choice: the most-picked players; a split pack ends in a random pick among the top.
  const targets = packTargets();
  const witch = aliveWith('witch')[0] || '';
  // The witch's save: on one kill it follows whoever the pack finally attacks; on two, the one she chose.
  const healId = !O.heal || !O.potions.heal ? '' : O.kills === 1 ? targets[0] || '' : targets.includes(O.heal) ? O.heal : '';
  const healed = !!healId && healId !== witch;
  if (healed) O.potions.heal = 0;
  const poisoned = witch && O.potions.poison && O.poison && S.alive.includes(O.poison) ? O.poison : '';
  if (poisoned) O.potions.poison = 0;
  if (O.lovers.length < 2) O.cupidPicks = [];
  O.lastGuard = aliveWith('guard').length ? O.guardPick : '';
  const before = [...S.alive];
  S.broken = [];
  targets.forEach(id => {
    if (id !== O.guardPick && !(healed && id === healId)) wolfBite(id);
  });
  if (poisoned) kill(poisoned, 'poison');
  // Everyone who died tonight, in order; the poison never says it was poison.
  S.lastDeaths = before.filter(id => !S.alive.includes(id));
  S.lastDeaths.sort((a, b) => S.deaths.findIndex(d => d.id === a) - S.deaths.findIndex(d => d.id === b));
  S.events = [
    ...S.events,
    { k: 'night', n: S.night, dead: S.lastDeaths.map(id => ({ id, role: deathOf(id).role, dealt: deathOf(id).dealt, love: deathOf(id).how === 'love' })) },
  ];
  S.next = O.huntPending ? 'hunt' : winner() ? 'end' : 'day';
  S.phase = 'DAWN';
  O.endsAt = Date.now() + DAWN_MS;
  push();
  sendPrivAll();
  if (S.lastDeaths.length)
    S.lastDeaths.forEach(id => {
      const d = deathOf(id);
      if (d.how === 'love') logAll(d.role ? 'died of a broken heart ({0}).' : 'died of a broken heart.', 'dead', id, [{ role: d.role, dealt: d.dealt }]);
      else logAll(d.role ? 'died in night {0} ({1}).' : 'died in night {0}.', 'dead', id, [S.night, { role: d.role, dealt: d.dealt }]);
    });
  else logAll('Night {0}: nobody died.', 'village', '', [S.night]);
}

function afterDawn() {
  if (O.huntPending) return startHunt('day');
  const w = winner();
  if (w) return endGame(w);
  startDay();
}

// ---- the hunter's last shot: a short phase after the dawn or verdict that killed them
function startHunt(then) {
  const id = O.huntPending;
  O.huntPending = '';
  if (!id || !allIds().includes(id)) return afterHunt(then);
  const atNight = then === 'day'; // the hunter died in the night
  Object.assign(S, { phase: 'HUNT', hunt: { id, target: '', then, night: atNight, n: atNight ? S.night : S.day }, speakerId: '', broken: [] });
  O.endsAt = Date.now() + HUNT_MS;
  push();
  sendPriv(id);
  logAll('is the Hunter and takes aim…', 'sys', id);
}
function onShoot(from, kind, target) {
  const h = S.hunt;
  if (!h || h.target || from !== h.id || kind !== 'shoot') return;
  if (target && (!S.alive.includes(target) || target === from)) return;
  h.target = target || SKIP;
  if (target) {
    kill(target, 'shot');
    const d = deathOf(target);
    S.events = [...S.events, { k: 'shot', n: h.n, night: h.night, by: from, id: target, role: d.role, dealt: d.dealt }];
    logAll(d.role ? 'was shot by the Hunter ({0}).' : 'was shot by the Hunter.', 'dead', target, [{ role: d.role, dealt: d.dealt }]);
    S.broken.forEach(id => {
      const b = deathOf(id);
      S.events = [...S.events, { k: 'love', n: h.n, night: h.night, id, role: b.role, dealt: b.dealt }];
      logAll(b.role ? 'died of a broken heart ({0}).' : 'died of a broken heart.', 'dead', id, [{ role: b.role, dealt: b.dealt }]);
    });
  } else logAll('The Hunter lowered the bow. Nobody was shot.');
  O.endsAt = Date.now() + SHOT_MS;
  push();
}
function afterHunt(then) {
  const h = S.hunt;
  if (h && !h.target) {
    h.target = SKIP;
    logAll('The Hunter lowered the bow. Nobody was shot.');
  }
  S.hunt = null;
  // A lover of the shot player may have been a hunter too… there is only one, but be safe.
  if (O.huntPending) return startHunt(then);
  const w = winner();
  if (w) return endGame(w);
  if (then === 'day') return startDay();
  startNight();
}

// ---- day: out loud in the Free4Talk room
function startDay() {
  S.day = S.night;
  S.lastOut = null;
  if (!S.settings.talkTime) return startDiscuss();
  // Rotate who opens the day so nobody always speaks first.
  const start = (S.day - 1) % S.alive.length;
  const order = S.alive.slice(start).concat(S.alive.slice(0, start));
  Object.assign(S, { phase: 'DAY', order, turn: 0, speakerId: order[0], ready: [], tie: [], candidates: [], revote: false });
  O.endsAt = Date.now() + S.settings.talkTime * 1000;
  push();
}

function nextSpeaker() {
  if (S.phase !== 'DAY') return;
  let turn = S.turn + 1;
  while (turn < S.order.length && !S.alive.includes(S.order[turn])) turn++;
  if (turn >= S.order.length) return startDiscuss();
  S.turn = turn;
  S.speakerId = S.order[turn];
  O.endsAt = Date.now() + S.settings.talkTime * 1000;
  push();
}

function startDiscuss() {
  S.speakerId = '';
  S.ready = [];
  if (!S.settings.discussTime) return startVote();
  S.phase = 'DISCUSS';
  O.endsAt = Date.now() + S.settings.discussTime * 1000;
  push();
}

function startVote(candidates = [], revote = false) {
  O.votes = {};
  Object.assign(S, { phase: 'VOTE', voted: [], votes: null, speakerId: '', ready: [], candidates, revote });
  O.endsAt = Date.now() + S.settings.voteTime * 1000;
  push();
}

// A tie gets one tie-break: the tied players each defend themselves out loud,
// then everyone re-votes between them only. A second tie hangs nobody.
const defenseMs = () => (S.settings.talkTime || 30) * 1000;
function startDefense() {
  const order = S.tie.filter(id => S.alive.includes(id));
  if (order.length < 2) return startNight();
  Object.assign(S, { phase: 'DEFENSE', order, turn: 0, speakerId: order[0], ready: [] });
  O.endsAt = Date.now() + defenseMs();
  push();
}
function nextDefense() {
  if (S.phase !== 'DEFENSE') return;
  let turn = S.turn + 1;
  while (turn < S.order.length && !S.alive.includes(S.order[turn])) turn++;
  if (turn >= S.order.length) return startVote(S.order.filter(id => S.alive.includes(id)), true);
  S.turn = turn;
  S.speakerId = S.order[turn];
  O.endsAt = Date.now() + defenseMs();
  push();
}

function onReady(from, on) {
  if (S.phase === 'ROLE' && S.roster.includes(from)) {
    if (!S.ready.includes(from)) S.ready = [...S.ready, from];
    if (S.roster.every(id => S.ready.includes(id) || !allIds().includes(id))) return startNight();
    return push();
  }
  if (S.phase === 'DISCUSS' && S.alive.includes(from)) {
    S.ready = on ? [...new Set([...S.ready, from])] : S.ready.filter(id => id !== from);
    if (S.alive.every(id => S.ready.includes(id))) return startVote();
    push();
  }
}

const canVoteFor = (from, target) =>
  target === SKIP ||
  (target !== from && S.alive.includes(target) && (!S.candidates.length || S.candidates.includes(target)));

function onVote(from, target) {
  if (S.phase !== 'VOTE' || !voters().includes(from)) return;
  if (target && !canVoteFor(from, target)) return;
  if (target) O.votes[from] = target;
  else delete O.votes[from];
  S.voted = Object.keys(O.votes);
  if (voters().every(id => O.votes[id])) resolveVote();
  else push();
}

function resolveVote() {
  if (S.phase !== 'VOTE') return;
  const tally = {};
  Object.values(O.votes).forEach(t => (tally[t] = (tally[t] || 0) + 1));
  const max = Math.max(0, ...Object.values(tally));
  const top = Object.keys(tally).filter(id => tally[id] === max);
  S.votes = { ...O.votes };
  S.tie = [];
  S.lastOut = null;
  S.foolOut = '';
  S.broken = [];
  const none = why => (S.events = [...S.events, { k: 'vote', n: S.day, none: why }]);
  if (max === 0) {
    none('novote');
    logAll('Nobody voted. Nobody is hanged.');
  } else if (top.length === 1 && top[0] === SKIP) {
    none('skip');
    logAll('The village chose to skip. Nobody is hanged.');
  } else if (top.length > 1) {
    if (!S.revote && !top.includes(SKIP)) {
      S.tie = top;
      logAll('Tie vote! The {0} tied players defend themselves, then everyone re-votes.', 'sys', '', [top.length]);
    } else {
      none('tie');
      logAll('Still tied. Nobody is hanged today.');
    }
  } else if (O.roles[top[0]] === 'fool' && !S.fooled.includes(top[0])) {
    // The fool shows the card and lives, but loses the vote. A second hanging is for real.
    const id = top[0];
    S.fooled = [...S.fooled, id];
    S.foolOut = id;
    S.events = [...S.events, { k: 'vote', n: S.day, id, fool: true }];
    logAll('was the Fool! They live, but can no longer vote.', 'village', id);
  } else {
    const id = top[0];
    if (O.roles[id] === 'tanner') O.tanner = id;
    kill(id, 'vote');
    const d = deathOf(id);
    S.lastOut = { id, role: d.role, dealt: d.dealt };
    S.events = [...S.events, { k: 'vote', n: S.day, id, role: d.role, dealt: d.dealt }];
    logAll(d.role ? 'was hanged by the village ({0}).' : 'was hanged by the village.', wolfy(d.role) ? 'village' : 'dead', id, [{ role: d.role, dealt: d.dealt }]);
    S.broken.forEach(b => {
      const bd = deathOf(b);
      S.events = [...S.events, { k: 'love', n: S.day, id: b, role: bd.role, dealt: bd.dealt }];
      logAll(bd.role ? 'died of a broken heart ({0}).' : 'died of a broken heart.', 'dead', b, [{ role: bd.role, dealt: bd.dealt }]);
    });
  }
  S.next = S.tie.length > 1 ? 'defense' : O.huntPending ? 'hunt' : winner() ? 'end' : 'night';
  S.phase = 'RESULT';
  O.endsAt = Date.now() + RESULT_MS;
  push();
}

function afterResult() {
  if (S.tie.length > 1) return startDefense();
  if (O.huntPending) return startHunt('night');
  const w = winner();
  if (w) return endGame(w);
  startNight();
}

const WIN_REASON = {
  village: 'Every werewolf is gone.',
  wolf: 'The werewolves are as many as the villagers.',
  lovers: 'The two lovers are the last ones standing.',
  tanner: 'The village hanged the Tanner. That is exactly what they wanted.',
};
function endGame(w, reason) {
  S.roster.forEach(id => {
    if (wonBy(id, w)) S.scores[id] = (S.scores[id] || 0) + (S.alive.includes(id) ? 3 : 2);
  });
  Object.assign(S, {
    phase: 'END',
    speakerId: '',
    hunt: null,
    end: {
      winner: w,
      roles: { ...O.roles },
      dealt: { ...O.orig },
      lovers: [...O.lovers],
      reason: reason || WIN_REASON[w],
    },
  });
  O.endsAt = 0;
  O.huntPending = '';
  push();
  sendPrivAll();
  logAll({ village: 'The village wins!', wolf: 'The werewolves win!', lovers: 'The lovers win!', tanner: 'The Tanner wins!' }[w], w === 'wolf' ? 'wolf' : 'village');
}

function toLobby(note) {
  Object.assign(S, { phase: 'LOBBY', speakerId: '', note: note || '' });
  O.endsAt = 0;
  push();
}

function onChat(from, text) {
  if (S.phase !== 'NIGHT' || !S.alive.includes(from) || !wolfy(O.roles[from])) return;
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!t) return;
  O.chat.push({ id: from, text: t, n: S.night });
  if (O.chat.length > 60) O.chat.shift();
  sendPrivRole('wolf');
}

function ownerPlayers() {
  const ids = allIds();
  S.watchers = S.watchers.filter(id => ids.includes(id));
  if (!inGame()) {
    push();
    ids.forEach(syncTo);
    return;
  }
  const gone = S.alive.filter(id => !ids.includes(id));
  if (gone.length) {
    gone.forEach(id => {
      if (!S.alive.includes(id)) return; // a lover who already died of a broken heart
      const had = S.broken.length;
      kill(id, 'left');
      delete O.votes[id];
      delete O.picks[id];
      const d = deathOf(id);
      S.events = [...S.events, { k: 'left', n: S.day || S.night, id, role: d.role, dealt: d.dealt }];
      logAll(d.role ? 'left the game ({0}).' : 'left the game.', 'sys', id, [{ role: d.role, dealt: d.dealt }]);
      S.broken.slice(had).forEach(b => {
        const bd = deathOf(b);
        delete O.votes[b];
        delete O.picks[b];
        S.events = [...S.events, { k: 'love', n: S.day || S.night, night: S.phase === 'NIGHT', id: b, role: bd.role, dealt: bd.dealt }];
        logAll(bd.role ? 'died of a broken heart ({0}).' : 'died of a broken heart.', 'dead', b, [{ role: bd.role, dealt: bd.dealt }]);
      });
    });
    S.voted = Object.keys(O.votes).filter(id => S.alive.includes(id));
    S.ready = S.ready.filter(id => S.alive.includes(id) || S.phase === 'ROLE');
    if (S.phase !== 'ROLE') {
      const w = winner();
      if (w) return endGame(w, { village: 'The last werewolf left the game.', wolf: 'Not enough villagers left.' }[w]);
    }
    if (S.phase === 'DAY' && gone.includes(S.speakerId)) return nextSpeaker();
    if (S.phase === 'DEFENSE' && gone.includes(S.speakerId)) return nextDefense();
    if (S.phase === 'VOTE' && voters().every(id => O.votes[id])) return resolveVote();
    if (S.phase === 'DISCUSS' && S.alive.every(id => S.ready.includes(id))) return startVote();
    if (S.phase === 'ROLE' && S.roster.every(id => S.ready.includes(id) || !ids.includes(id))) return startNight();
    if (S.phase === 'NIGHT') {
      sendPrivRole('wolf');
      sendPrivRole('witch');
      checkNightDone();
    }
  }
  // The hunter left the room before taking the shot: no shot.
  if (S.phase === 'HUNT' && S.hunt && !S.hunt.target && !ids.includes(S.hunt.id)) return afterHunt(S.hunt.then);
  push();
  ids.forEach(syncTo);
}

function ownerTick() {
  if (!isOwner() || !started || !O.endsAt || Date.now() < O.endsAt) return;
  switch (S.phase) {
    case 'ROLE':
      return startNight();
    case 'NIGHT':
      return endNight();
    case 'DAWN':
      return afterDawn();
    case 'DAY':
      return nextSpeaker();
    case 'DEFENSE':
      return nextDefense();
    case 'DISCUSS':
      return startVote();
    case 'VOTE':
      return resolveVote();
    case 'RESULT':
      return afterResult();
    case 'HUNT':
      return afterHunt(S.hunt ? S.hunt.then : 'night');
    default:
  }
}

function onOwner(from, d) {
  switch (d.t) {
    case 'HELLO':
      if (setWatch(from, !!d.watch)) push();
      return syncTo(from);
    case 'SEAT':
      if (setWatch(from, !!d.watch)) push();
      return;
    case 'BENCH': {
      // the room owner moves someone who is away to the watchers (from the next game on)
      const id = String(d.id || '');
      if (from !== ownerId() || id === from || !allIds().includes(id)) return;
      if (setWatch(id, true)) push();
      return deliver(id, { t: 'BENCHED' });
    }
    case 'ACT':
      return onAct(from, String(d.kind || ''), String(d.target || ''));
    case 'CHAT':
      return onChat(from, d.text);
    case 'DONE':
      if (from !== S.speakerId) return;
      return S.phase === 'DEFENSE' ? nextDefense() : nextSpeaker();
    case 'VOTE':
      return onVote(from, String(d.target || ''));
    case 'READY':
      return onReady(from, d.on !== false);
    default:
  }
}

// ---------------------------------------------------------------- client messages
function onClient(from, d) {
  if (from !== ownerId()) return;
  switch (d.t) {
    case 'STATE':
      if (from !== me.id) applyState(d.s, d.rem);
      break;
    case 'BENCHED':
      // moved to the watchers by the room owner: remember it like my own choice
      if (!wantWatch) setWantWatch(true);
      toast(t('The room owner moved you to the watchers. You can join again any time.'), 'info');
      break;
    case 'PRIV': {
      const was = priv;
      priv = d;
      onPriv(was, d);
      render();
      break;
    }
    case 'LOG':
      addLog(d);
      break;
    case 'WARN':
      toast(d.text);
      sound.bad();
      break;
    default:
  }
}

// New private info: ping the wolves on a pack message, tell the seer the result.
function onPriv(was, p) {
  const same = was && was.game === p.game;
  // My card changed in the game: the Cursed was bitten, or the Apprentice took over.
  if (same && was.role && was.role !== p.role) {
    toast(t('Your role is now {0}!', roleLabel(p.role)));
    (wolfy(p.role) ? sound.howl : sound.good)();
  }
  if (wolfy(p.role) && same && (p.chat || []).length > (was.chat || []).length) {
    const last = p.chat[p.chat.length - 1];
    if (last && last.id !== me.id) sound.click();
  }
  if (p.role === 'seer' && same && (p.seen || []).length > (was.seen || []).length) {
    const s = p.seen[p.seen.length - 1];
    (s.wolf ? sound.howl : sound.good)();
  }
}

// ---------------------------------------------------------------- profile iframes
function nameFrame(id, opts = {}) {
  const f = f4t.createClientIframe('name', id, {
    fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif',
    fontSize: '14px',
    fontWeight: '700',
    color: '#f4f4f4',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    ...opts,
  });
  f.className = 'nm';
  f.tabIndex = -1;
  f.title = 'Player name';
  return f;
}
function avatarFrame(id, px = 48) {
  const f = f4t.createClientIframe('avatar', id, { width: `${px}px`, height: `${px}px` });
  f.className = 'av';
  f.style.width = f.style.height = `${px}px`;
  f.tabIndex = -1;
  f.title = 'Player avatar';
  return f;
}
function whoEl(id, size = 15) {
  const w = el('span', 'who');
  w.append(nameFrame(id, { fontSize: `${size}px` }));
  return w;
}

// ---------------------------------------------------------------- night helpers (client)
// The role whose night power I use (the alpha hunts as a wolf), '' when I have none tonight.
function nightRole() {
  if (S.phase !== 'NIGHT' || !amAlive()) return '';
  const p = myP();
  const r = actRole(myRole());
  if (['wolf', 'seer', 'guard'].includes(r)) return r;
  if (r === 'witch' && p && !p.done && p.potions && (p.potions.heal || p.potions.poison)) return r;
  if (r === 'cupid' && S.night === 1 && p && (p.lovers || []).length < 2) return r;
  return '';
}
const nightActor = () => !!nightRole();
const pack = () => (wolfy(myRole()) ? myP().pack || [] : []);
const canVoteNow = () => amAlive() && !S.fooled.includes(me.id);
const myHunt = () => S.phase === 'HUNT' && !!S.hunt && S.hunt.id === me.id && !S.hunt.target;
let witchMode = ''; // 'poison' while the witch is choosing whom to poison

function canNightPick(id) {
  if (myHunt()) return S.alive.includes(id) && id !== me.id;
  if (!nightActor()) return false;
  const p = myP();
  const alive = S.alive.includes(id);
  switch (nightRole()) {
    case 'wolf':
      return alive && !pack().includes(id);
    case 'seer':
      return !p.pick && alive && id !== me.id;
    case 'guard':
      return alive && id !== p.lastGuard;
    case 'witch':
      return witchMode === 'poison' && !!p.potions.poison && !p.heal && alive && id !== me.id;
    case 'cupid':
      return alive;
    default:
      return false;
  }
}
function myNightPicks() {
  const p = myP();
  if (!p || S.phase !== 'NIGHT') return [];
  if (wolfy(p.role)) return (p.picks || {})[me.id] || [];
  if (p.role === 'cupid') return (p.lovers || []).slice(0, 1);
  return p.pick ? [p.pick] : [];
}
const myNightPick = () => myNightPicks()[0] || '';
const cupidPicked = id => S.phase === 'NIGHT' && myRole() === 'cupid' && ((myP() || {}).lovers || []).includes(id);
function wolfPickCount(id) {
  const p = myP();
  if (!p || !wolfy(p.role) || S.phase !== 'NIGHT') return 0;
  return Object.entries(p.picks || {}).filter(([w, l]) => (l || []).includes(id) && S.alive.includes(w)).length;
}

function onSeatClick(id) {
  if (S.phase === 'VOTE') return castVote(id);
  if (!canNightPick(id)) return;
  sound.click();
  if (myHunt()) return toOwner({ t: 'ACT', kind: 'shoot', target: id });
  const r = nightRole();
  const kind = { wolf: 'kill', seer: 'see', guard: 'guard', witch: 'poison', cupid: 'love' }[r];
  toOwner({ t: 'ACT', kind, target: id });
}

// ---------------------------------------------------------------- render
// Voice happens OUTSIDE this app, in the Free4Talk room. The app cannot hear or
// mute anyone, so its job is to narrate, keep time and make "whose turn is it?"
// impossible to miss.

// Private notes: what I heard each player say. Never sent anywhere.
let notes = { game: -1, by: {} };
function noteList(id) {
  if (notes.game !== S.game) notes = { game: S.game, by: {} };
  return notes.by[id] || (notes.by[id] = []);
}
function addNote(id, text) {
  const t = String(text || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!id || !t) return false;
  noteList(id).push(t);
  renderSeats();
  return true;
}

let helpOpen = false;
function setHelp(on) {
  helpOpen = on;
  ovKey = '';
  renderOverlay();
}

function render() {
  document.body.classList.toggle('mini', displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  document.body.dataset.role = inGame() ? myRole() : '';
  renderHeader();
  renderSpot();
  renderSeats();
  renderMyBar();
  renderPack();
  renderCompo();
  renderRecap();
  renderOverlay();
  if (typeof updateMusic === 'function') updateMusic();
}

const PHASE_LABEL = {
  LOBBY: 'Lobby',
  ROLE: 'Your role',
  NIGHT: 'Night',
  DAWN: 'Dawn',
  DAY: 'Day talk',
  DISCUSS: 'Discuss',
  VOTE: 'Vote',
  DEFENSE: 'Tie-break',
  RESULT: 'Verdict',
  HUNT: "Hunter's shot",
  END: 'Game over',
};

let headKey = '';
function renderHeader() {
  const ph = $('#phase');
  ph.innerHTML = '';
  if (['NIGHT', 'DAWN'].includes(S.phase)) ph.append(el('b', null, `🌙${S.night}`));
  else if (inGame() && S.day) ph.append(el('b', null, `☀️${S.day}`));
  ph.append(el('span', null, t(PHASE_LABEL[S.phase])));
  ph.dataset.phase = S.phase;

  const key = `${S.phase}|${S.speakerId}|${S.lastOut ? S.lastOut.id : ''}|${amAlive()}|${myRole()}|${nightRole()}|${S.tie.length}|${S.lastDeaths.length}|${S.foolOut}|${S.hunt ? S.hunt.target : ''}|${canVoteNow()}`;
  if (key === headKey) return updateTimer();
  headKey = key;
  const h = $('#headline');
  h.innerHTML = '';
  switch (S.phase) {
    case 'LOBBY':
    case 'END': {
      const t = el('span', 'title');
      'WERE'.split('').forEach(c => t.append(el('i', null, c)));
      t.append(el('em', null, 'WOLF'));
      h.append(t);
      break;
    }
    case 'ROLE':
      h.append(el('span', null, t('Read your role. Keep it secret!')));
      break;
    case 'NIGHT': {
      const r = nightRole();
      if (!inRoster()) h.append(el('span', null, t('🌙 Night. The werewolves are hunting…')));
      else if (!amAlive()) h.append(el('span', null, t('👻 You are dead. Stay quiet.')));
      else if (r === 'wolf') h.append(el('span', 'hot', t('🐺 Pick a victim with your pack')));
      else if (r === 'seer') h.append(el('span', 'hot', t('🔮 Check one player')));
      else if (r === 'guard') h.append(el('span', 'hot', t('🛡️ Protect one player')));
      else if (r === 'witch') h.append(el('span', 'hot', t('🧪 Use a potion… or not')));
      else if (r === 'cupid') h.append(el('span', 'hot', t('💘 Pick two lovers')));
      else h.append(el('span', null, t('🌙 Night. Mute your mic and wait…')));
      break;
    }
    case 'DAWN':
      if (S.lastDeaths.length > 1) h.append(el('span', null, t('{0} players did not wake up…', S.lastDeaths.length)));
      else if (S.lastDeaths.length) h.append(whoEl(S.lastDeaths[0]), el('span', null, t('did not wake up…')));
      else h.append(el('span', null, t('☀️ Peaceful night. Nobody died.')));
      break;
    case 'HUNT':
      if (myHunt()) h.append(el('span', 'hot', t('🏹 Shoot one player before you go')));
      else if (S.hunt && S.hunt.target && S.hunt.target !== SKIP) h.append(whoEl(S.hunt.target), el('span', null, t('was shot by the Hunter.')));
      else if (S.hunt && S.hunt.target) h.append(el('span', null, t('The Hunter lowered the bow.')));
      else if (S.hunt) h.append(whoEl(S.hunt.id), el('span', null, t('is the Hunter and takes aim…')));
      break;
    case 'DAY':
    case 'DEFENSE':
      if (S.speakerId === me.id) h.append(el('span', 'hot', S.phase === 'DEFENSE' ? t('🎤 Defend yourself out loud') : t('🎤 Your turn: talk!')));
      else h.append(whoEl(S.speakerId), el('span', null, t('is talking. Listen!')));
      break;
    case 'DISCUSS':
      h.append(el('span', null, t('💬 Everyone talk: who is the wolf?')));
      break;
    case 'VOTE':
      h.append(el('span', canVoteNow() ? 'hot' : null, canVoteNow() ? t('🗳 Tap who to hang (or skip)') : t('The village is voting…')));
      break;
    case 'RESULT':
      if (S.foolOut) h.append(whoEl(S.foolOut), el('span', null, t('was the Fool! They live.')));
      else if (S.lastOut) h.append(whoEl(S.lastOut.id), el('span', null, t('is hanged.')));
      else h.append(el('span', null, S.tie.length ? t('Tie! Tie-break next.') : t('Nobody is hanged.')));
      break;
    default:
  }
  updateTimer();
}

const phaseTotal = () =>
  ({
    ROLE: ROLE_MS,
    NIGHT: S.settings.nightTime * 1000,
    DAWN: DAWN_MS,
    DAY: S.settings.talkTime * 1000,
    DEFENSE: (S.settings.talkTime || 30) * 1000,
    DISCUSS: S.settings.discussTime * 1000,
    VOTE: S.settings.voteTime * 1000,
    RESULT: RESULT_MS,
    HUNT: S.hunt && S.hunt.target ? SHOT_MS : HUNT_MS,
  }[S.phase] || 1);

let lastBeep = -1;
function updateTimer() {
  const t = $('#timer');
  if (!deadline || !inGame()) {
    t.hidden = true;
    return;
  }
  const left = Math.max(0, deadline - Date.now());
  const sec = Math.ceil(left / 1000);
  t.hidden = false;
  const num = t.querySelector('span');
  const txt = String(sec);
  if (num.textContent !== txt) num.textContent = txt;
  t.style.setProperty('--frac', Math.min(1, left / phaseTotal()).toFixed(3));
  t.classList.toggle('low', sec <= 5);
  t.classList.toggle('mid', sec > 5 && sec <= 10);
  const mine =
    (talkPhase() && S.speakerId === me.id) ||
    (S.phase === 'VOTE' && canVoteNow() && !myVote) ||
    (nightActor() && !myNightPick()) ||
    myHunt();
  t.classList.toggle('mine', mine);
  if (mine && sec <= 5 && sec > 0 && sec !== lastBeep) {
    lastBeep = sec;
    sound.tick();
  }
}

// ---------------------------------------------------------------- spotlight
// Day: who is talking, who is next. Night: what YOUR role does now.
// Discuss / vote: a meter that fills as people get ready.
function talkProgress() {
  const alive = S.order.filter(id => S.alive.includes(id));
  const k = alive.indexOf(S.speakerId);
  return { i: k + 1, n: alive.length, nextId: alive[k + 1] || '', alive, k };
}

let spotKey = '';
function renderSpot() {
  const box = $('#spot');
  const p = myP();
  let key = '';
  if (talkPhase()) key = `T${S.phase}${S.speakerId}${S.turn}${me.id === S.speakerId}`;
  else if (S.phase === 'DISCUSS') key = `D${S.ready.length}/${S.alive.length}`;
  else if (S.phase === 'VOTE') key = `V${S.voted.length}/${S.alive.length}${S.candidates.join()}${S.fooled.join()}`;
  else if (nightActor()) key = `N${S.night}${witchMode}${JSON.stringify(p)}`;
  else if (myHunt()) key = `H${S.game}.${S.hunt.n}`;
  if (key === spotKey) return;
  spotKey = key;
  box.innerHTML = '';
  box.hidden = !key;
  box.className = '';
  if (!key) return;

  if (talkPhase()) {
    const pr = talkProgress();
    const mine = S.speakerId === me.id;
    box.classList.add('talk');
    box.classList.toggle('mine', mine);
    const av = el('div', 'spot-av');
    av.append(avatarFrame(S.speakerId, 64), el('span', 'mic', '🎤'));
    const mid = el('div', 'spot-mid');
    const name = el('div', 'spot-name');
    if (mine) name.append(el('b', 'you', t('YOUR TURN!')));
    else name.append(nameFrame(S.speakerId, { fontSize: '20px', fontWeight: '800', color: '#ffcd75' }));
    const eq = el('span', 'eq');
    for (let i = 0; i < 5; i++) eq.append(el('i'));
    const line = el('div', 'spot-line');
    line.append(
      eq,
      el(
        'span',
        null,
        mine
          ? S.phase === 'DEFENSE'
            ? t('Unmute and convince them you are NOT a wolf.')
            : t('Unmute your Free4Talk mic: who do you suspect, and why?')
          : S.phase === 'DEFENSE'
          ? t('Tie-break defense, out loud in the room.')
          : t('Talking in the Free4Talk room. Listen and take notes.')
      )
    );
    mid.append(name, line);
    const right = el('div', 'spot-right');
    right.append(el('div', 'step', t(S.phase === 'DEFENSE' ? 'TIE {0}/{1}' : 'TALK {0}/{1}', pr.i, pr.n)));
    const next = el('div', 'next');
    if (pr.nextId) {
      next.append(el('span', null, pr.nextId === me.id ? t('NEXT: YOU!') : t('NEXT')));
      if (pr.nextId !== me.id) next.append(whoEl(pr.nextId, 13));
      next.classList.toggle('me', pr.nextId === me.id);
    } else next.append(el('span', null, S.phase === 'DEFENSE' ? t('THEN: RE-VOTE') : t('THEN: DISCUSS')));
    right.append(next);
    box.append(av, mid, right);
    return;
  }

  if (myHunt()) {
    box.classList.add('night', 'r-hunter');
    const mid = el('div', 'spot-mid');
    mid.append(
      el('div', 'spot-title', t('Your last shot')),
      el('div', 'spot-line', t('Tap the player you take down with you. Choose well: it could be a villager.'))
    );
    const right = el('div', 'spot-right');
    right.append(btn('ghost', t("Don't shoot"), () => toOwner({ t: 'ACT', kind: 'shoot', target: '' })));
    box.append(el('div', 'spot-icon', '🏹'), mid, right);
    return;
  }

  if (S.phase === 'NIGHT') {
    const role = nightRole();
    box.classList.add('night', `r-${role}`);
    const icon = el('div', 'spot-icon', ROLES[p.role].icon);
    const mid = el('div', 'spot-mid');
    const pick = myNightPick();
    let title = '';
    let line = '';
    if (role === 'witch') {
      const vs = p.victims || [];
      mid.append(el('div', 'spot-title', vs.length > 1 ? t("Tonight's victims") : t("Tonight's victim")));
      if (!vs.length) {
        const v = el('div', 'vision good');
        v.append(el('b', null, t('The wolves have not agreed yet…')));
        mid.append(v);
      }
      vs.forEach(id => {
        const v = el('div', 'vision wolf');
        v.append(whoEl(id, 16), el('b', null, id === me.id ? t('is YOU. You cannot save yourself.') : t('is attacked by the wolves.')));
        mid.append(v);
      });
      const pots = el('div', 'spot-line');
      pots.append(
        el('span', `potion${p.potions.heal ? '' : ' used'}`, `💚 ${p.potions.heal ? t('Save: ready') : t('Save: used')}`),
        el('span', `potion${p.potions.poison ? '' : ' used'}`, `☠️ ${p.potions.poison ? t('Poison: ready') : t('Poison: used')}`)
      );
      mid.append(pots);
      const right = el('div', 'spot-right');
      if (p.pick) {
        const r = el('div', 'next me');
        r.append(el('span', null, t('POISONED')), whoEl(p.pick, 13));
        right.append(r);
      } else if (p.heal) {
        const r = el('div', 'next me');
        r.append(el('span', null, t('💚 SAVING')), whoEl(p.heal, 13));
        right.append(r);
      }
      else right.append(el('div', 'step', witchMode === 'poison' ? t('TAP A CARD') : t('YOUR CHOICE')));
      box.append(icon, mid, right);
      return;
    }
    if (role === 'cupid') {
      const lv = p.lovers || [];
      title = t('Make two players fall in love');
      line = lv.length
        ? t('Now tap the second lover. Tap the first again to change.')
        : t('Tap two players (you can pick yourself). If one dies, so does the other.');
      mid.append(el('div', 'spot-title', title), el('div', 'spot-line', line));
      const right = el('div', 'spot-right');
      right.append(el('div', 'step', t('{0}/2 LOVERS', lv.length)));
      box.append(icon, mid, right);
      return;
    }
    if (role === 'wolf' && (p.kills || 1) > 1) {
      title = t('Revenge: choose 2 victims');
      line = t('The Wolf Cub is dead. Tonight the pack kills two players: tap two cards. Agree in the Pack box.');
    } else if (role === 'wolf') {
      const n = pack().filter(id => S.alive.includes(id)).length;
      title = t('Choose a victim');
      line =
        n > 1
          ? t('Tap a player. Agree in the Pack box: if the pack splits, the most-picked player dies (a tie is decided at random).')
          : t('Tap the player to kill tonight. Tap again to undo.');
    } else if (p.role === 'seer') {
      const res = (p.seen || []).find(s => s.n === S.night);
      title = res ? t('Vision') : t('Check one player');
      line = res ? '' : t('Tap a player to learn if they are a werewolf. Only one per night.');
      if (res) {
        mid.append(el('div', 'spot-title', title));
        const r = el('div', `vision ${res.wolf ? 'wolf' : 'good'}`);
        r.append(whoEl(res.id, 16), el('b', null, res.wolf ? t('IS A WEREWOLF!') : t('is not a werewolf.')));
        mid.append(r);
        box.append(icon, mid);
        return;
      }
    } else if (p.role === 'guard') {
      title = t('Protect one player');
      line = p.lastGuard
        ? t('Tap a player (you can pick yourself). Not the same as last night.')
        : t('Tap a player to keep safe tonight. You can pick yourself.');
    }
    mid.append(el('div', 'spot-title', title));
    if (line) mid.append(el('div', 'spot-line', line));
    const right = el('div', 'spot-right');
    if (pick) {
      const r = el('div', 'next me');
      r.append(el('span', null, role === 'wolf' ? t('YOUR PICK') : role === 'guard' ? t('PROTECTING') : t('CHECKED')));
      (role === 'wolf' ? myNightPicks() : [pick]).forEach(id => r.append(whoEl(id, 13)));
      right.append(r);
    } else right.append(el('div', 'step', t('TAP A CARD')));
    box.append(icon, mid, right);
    return;
  }

  const voting = S.phase === 'VOTE';
  const done = voting ? S.voted : S.ready;
  const who = voting ? S.alive.filter(id => !S.fooled.includes(id)) : S.alive;
  box.classList.add('meter');
  const label = voting
    ? S.revote
      ? t('⚖️ RE-VOTE: only the tied players')
      : t('🗳 VOTING: tap a card or Skip')
    : t('💬 TALK IT OUT in the room');
  const pips = el('div', 'pips');
  who.forEach(id => pips.append(el('i', done.includes(id) ? 'on' : '')));
  box.append(el('div', 'spot-label', label), pips, el('div', 'count', t(voting ? '{0}/{1} voted' : '{0}/{1} ready', done.length, who.length)));
}

// ---------------------------------------------------------------- seats
// Seats are built once per player and updated in place (moving an iframe reloads it).
const seats = new Map();
const SEAT_TINTS = ['#41a6f6', '#a7f070', '#ef7d57', '#73eff7', '#ffcd75', '#b13e53', '#38b764', '#3b5dc9', '#5d275d', '#94b0c2'];

// What *I* know about a player: my pack, my seer checks, or everything at the end.
function tagFor(id) {
  if (S.end && S.phase === 'END') {
    const r = S.end.roles[id];
    const dealt = (S.end.dealt || {})[id];
    const love = (S.end.lovers || []).includes(id) ? ' 💘' : '';
    return r ? { text: `${roleTag(r, dealt !== r ? dealt : '')}${love}`, cls: ROLES[r].team } : null;
  }
  if (!inGame()) return null;
  // Public: a fool the village tried to hang.
  if (S.fooled.includes(id) && S.alive.includes(id)) return { text: t('🃏 Fool · no vote'), cls: 'village' };
  const p = myP();
  if (!p) return null;
  const love = p.lover === id || (p.role === 'cupid' && (p.lovers || []).length === 2 && p.lovers.includes(id) && S.phase !== 'NIGHT');
  if (id === me.id) return { text: t('You: {0}', roleLabel(p.role)), cls: `${ROLES[p.role] ? ROLES[p.role].team : ''} mine` };
  if (wolfy(p.role) && pack().includes(id))
    return { text: { alpha: t('👑 Alpha'), cub: t('🐾 Cub') }[(p.packRoles || {})[id]] || t('🐺 Pack'), cls: 'wolf' };
  if (p.role === 'minion' && (p.wolves || []).includes(id)) return { text: t('🐺 Werewolf'), cls: 'wolf' };
  if (p.role === 'mason' && (p.masons || []).includes(id)) return { text: t('🤝 Mason'), cls: 'village' };
  if (p.lover === id) return { text: t('💘 Your love'), cls: 'love' };
  if (love) return { text: t('💘 Lover'), cls: 'love' };
  if (p.role === 'witch' && S.phase === 'NIGHT' && (p.victims || []).includes(id)) return { text: t('🩸 Attacked'), cls: 'wolf' };
  if (p.role === 'seer') {
    const s = [...(p.seen || [])].reverse().find(x => x.id === id);
    if (s) return { text: s.wolf ? t('🔮 WOLF!') : t('🔮 Not wolf'), cls: s.wolf ? 'wolf' : 'village' };
  }
  return null;
}

function renderSeats() {
  const box = $('#seats');
  const ids = seatIds();
  for (const [id, seat] of seats) {
    if (!ids.includes(id)) {
      seat.el.remove();
      seats.delete(id);
    }
  }
  const voteMode = S.phase === 'VOTE' && canVoteNow();
  const nr = S.phase === 'HUNT' ? 'hunter' : nightRole();
  const tally = {};
  if (S.votes) Object.values(S.votes).forEach(t => (tally[t] = (tally[t] || 0) + 1));
  const prog = talkPhase() ? talkProgress() : null;
  const nightPicks = myNightPicks();
  const p = myP();
  box.dataset.count = String(Math.min(ids.length, 10));
  ids.forEach((id, i) => {
    let seat = seats.get(id);
    if (!seat) {
      seat = { el: el('button', 'seat') };
      seat.el.dataset.id = id;
      seat.el.type = 'button';
      seat.badge = el('span', 'badge');
      seat.stamp = el('span', 'stamp');
      seat.votes = el('span', 'votes');
      seat.status = el('span', 'status');
      seat.tag = el('span', 'tag');
      seat.clues = el('ul', 'clues');
      const head = el('div', 'seat-head');
      const av = el('div', 'av-wrap');
      av.append(avatarFrame(id), seat.badge);
      const info = el('div', 'seat-info');
      const nm = el('div', 'pname');
      nm.append(nameFrame(id));
      info.append(nm, seat.status);
      head.append(av, info, seat.votes);
      // room owner: move a player who is away to the watchers (a span: the seat itself is a button)
      seat.bench = el('span', 'pl-bench', '👁');
      seat.bench.setAttribute('role', 'button');
      seat.bench.tabIndex = 0;
      const bench = e => {
        e.stopPropagation();
        e.preventDefault();
        sound.click();
        askBench(id);
      };
      seat.bench.addEventListener('click', bench);
      seat.bench.addEventListener('keydown', e => (e.key === 'Enter' || e.key === ' ') && bench(e));
      head.append(seat.bench);
      seat.el.append(head, seat.tag, seat.clues, seat.stamp);
      seat.el.addEventListener('click', () => onSeatClick(id));
      box.append(seat.el);
      seats.set(id, seat);
    }
    const dead = deathOf(id);
    const alive = S.alive.includes(id);
    const speaking = talkPhase() && S.speakerId === id;
    const canVote = voteMode && canVoteFor(me.id, id);
    const canNight = canNightPick(id);
    const canPick = canVote || canNight;
    const picked = (canVote && myVote === id) || (S.phase === 'NIGHT' && (nightPicks.includes(id) || cupidPicked(id) || (nr === 'witch' && p.pick === id)));
    const c = seat.el.classList;
    seat.el.style.order = String(i);
    seat.el.style.setProperty('--tint', SEAT_TINTS[S.roster.indexOf(id) >= 0 ? S.roster.indexOf(id) % 10 : i % 10]);
    c.toggle('me', id === me.id);
    c.toggle('watching', !inGame() && S.phase !== 'END' && S.watchers.includes(id));
    c.toggle('speaking', speaking);
    c.toggle('out', (inGame() || S.phase === 'END') && !alive);
    c.toggle('pickable', canPick);
    c.toggle('picked', picked);
    c.toggle('pick-kill', picked && S.phase === 'NIGHT' && (nr === 'wolf' || nr === 'witch'));
    c.toggle('pick-guard', picked && S.phase === 'NIGHT' && nr === 'guard');
    c.toggle('pick-see', picked && S.phase === 'NIGHT' && nr === 'seer');
    c.toggle('pick-love', picked && S.phase === 'NIGHT' && myRole() === 'cupid');
    c.toggle('fooled', S.fooled.includes(id) && alive);
    c.toggle('tied', (S.phase === 'DEFENSE' && S.order.includes(id)) || (S.phase === 'VOTE' && S.candidates.includes(id)));
    c.toggle('dim', S.phase === 'VOTE' && S.candidates.length > 0 && !S.candidates.includes(id) && alive);
    c.toggle('next', !!prog && prog.nextId === id && !speaking);
    c.toggle('pack', inGame() && pack().includes(id));
    c.toggle('shield', S.phase === 'NIGHT' && !!p && p.role === 'guard' && p.lastGuard === id && amAlive());
    seat.el.dataset.shield = t('🛡️ last night');
    seat.el.dataset.you = t('YOU · ');
    seat.el.dataset.pick = t(
      { wolf: '🐺 YOUR PICK', guard: '🛡️ PROTECTED', seer: '🔮 CHECKED', witch: '☠️ POISONED', cupid: '💘 IN LOVE' }[
        S.phase === 'NIGHT' ? (myRole() === 'cupid' ? 'cupid' : nr) : ''
      ] || '✖ YOUR VOTE'
    );
    // not `disabled`: a disabled button swallows the clicks on the owner's 👁 inside it
    seat.el.setAttribute('aria-disabled', String(!canPick));
    seat.el.tabIndex = canPick ? 0 : -1;
    seat.bench.hidden = !(isOwner() && id !== me.id && allIds().includes(id) && !S.watchers.includes(id));
    seat.bench.title = t('Move to watchers (away player)');
    seat.bench.setAttribute('aria-label', seat.bench.title);
    seat.el.setAttribute(
      'aria-label',
      canVote
        ? t('Vote for this player')
        : canNight
        ? {
            wolf: t('Kill this player'),
            seer: t('Check this player'),
            guard: t('Protect this player'),
            witch: t('Poison this player'),
            cupid: t('Make this player a lover'),
            hunter: t('Shoot this player'),
          }[nr]
        : t('Player')
    );

    let badge = '';
    let bcls = '';
    if (speaking) badge = '🎤';
    else if (prog && alive) {
      const k = prog.alive.indexOf(id);
      if (k >= 0) {
        badge = k < prog.k ? '✓' : String(k + 1);
        bcls = k < prog.k ? 'done' : 'num';
      }
    } else if (S.phase === 'VOTE' && S.voted.includes(id)) badge = '✓';
    else if (S.phase === 'DISCUSS' && S.ready.includes(id)) badge = '✋';
    else if (S.phase === 'ROLE' && S.ready.includes(id)) badge = '✓';
    else if (c.contains('watching')) badge = '👁';
    seat.badge.textContent = badge;
    seat.badge.className = `badge ${bcls}`;
    seat.badge.hidden = !badge;

    const wp = wolfPickCount(id);
    seat.votes.textContent = S.phase === 'RESULT' && tally[id] ? `×${tally[id]}` : wp ? `🐺${wp}` : '';
    seat.votes.classList.toggle('fang', !!wp);
    seat.votes.hidden = !seat.votes.textContent;

    let status = '';
    if (!inGame() && S.phase !== 'END')
      status = `${id === ownerId() ? t('Host · ') : ''}${S.watchers.includes(id) ? t('Watching') : t('Playing')}`;
    else if (S.phase === 'END') status = t('{0} pts', S.scores[id] || 0);
    else if (!alive)
      status = dead
        ? {
            wolf: t('Died night {0}', dead.n),
            poison: t('Died night {0}', dead.n),
            vote: t('Hanged day {0}', dead.n),
            love: t('Broken heart'),
            shot: t('Shot by the Hunter'),
          }[dead.how] || t('Left')
        : t('Left');
    else if (speaking) status = t('Talking…');
    else if (c.contains('next')) status = t('Up next');
    else if (S.phase === 'NIGHT') status = t('Sleeping…');
    else if (S.phase === 'VOTE') status = S.fooled.includes(id) ? t('No vote') : S.voted.includes(id) ? t('Voted') : t('Thinking…');
    else if (S.phase === 'DISCUSS') status = S.ready.includes(id) ? t('Ready to vote') : t('Talking…');
    else if (S.phase === 'ROLE') status = S.ready.includes(id) ? t('Ready') : t('Reading…');
    else status = t('Alive');
    seat.status.textContent = status;

    const tag = tagFor(id);
    seat.tag.textContent = tag ? tag.text : '';
    seat.tag.className = `tag ${tag ? tag.cls : ''}`;
    seat.tag.hidden = !tag;

    let stamp = '';
    let scls = '';
    if (dead && (inGame() || S.phase === 'END')) {
      const r = dead.role || (S.end && S.phase === 'END' ? S.end.roles[id] : '');
      stamp = r ? `${ROLES[r].icon} ${roleName(r).toUpperCase()}` : t('💀 DEAD');
      scls = wolfy(r) ? 'wolf' : 'dead';
    }
    seat.stamp.textContent = stamp;
    seat.stamp.hidden = !stamp;
    seat.stamp.className = `stamp ${scls}`;

    // my private notes about what each player said
    const mine = inGame() || S.phase === 'END' ? (notes.game === S.game ? notes.by[id] || [] : []).slice(-3) : [];
    const sig = mine.join('\u0001');
    if (seat.sig !== sig) {
      seat.sig = sig;
      seat.clues.innerHTML = '';
      mine.forEach(t => {
        const li = el('li', 'note', t);
        li.dataset.round = '📝';
        li.title = t('Your private note');
        seat.clues.append(li);
      });
    }
  });
  const watchers = allIds().filter(id => !ids.includes(id)).length;
  $('#table').dataset.watchers = watchers ? t('👁 {0} watching', watchers) : '';
}

// a mis-tap would bench someone who is playing, so ask first (Cancel, a tap outside or Esc close it)
function askBench(id) {
  closeAsk();
  const box = el('div', 'ask');
  box.id = 'ask';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  const card = el('div', 'card ask-card');
  const who = el('div', 'ask-who');
  who.append(nameFrame(id, { fontSize: '15px', textAlign: 'center' }));
  const row = el('div', 'ask-row');
  const no = btn('ghost', t('Cancel'), closeAsk);
  const yes = btn('go', t('Move'), () => {
    closeAsk();
    toOwner({ t: 'BENCH', id });
  });
  row.append(no, yes);
  card.append(el('h2', null, t('Move this player to the watchers?')), who, el('p', 'muted', t('They stop playing and can join again any time.')), row);
  box.append(card);
  box.addEventListener('click', e => e.target === box && closeAsk());
  box.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.stopPropagation();
    closeAsk();
  });
  document.body.append(box);
  no.focus();
}
function closeAsk() {
  const a = document.getElementById('ask');
  if (a) a.remove();
}
function castVote(id) {
  if (S.phase !== 'VOTE' || !canVoteNow() || !canVoteFor(me.id, id)) return;
  myVote = myVote === id ? '' : id;
  sound.click();
  toOwner({ t: 'VOTE', target: myVote });
  renderSeats();
  renderMyBar();
}

// ---------------------------------------------------------------- my bar
let barKey = '';
let peek = true;
function btn(cls, text, onclick, title) {
  const b = el('button', `btn ${cls || ''}`.trim(), text);
  b.type = 'button';
  if (title) b.title = title;
  b.onclick = onclick;
  return b;
}
function onEnter(input, fn) {
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) {
      e.preventDefault();
      fn();
    }
  });
}
function renderMyBar() {
  const box = $('#myword');
  const act = $('#action');
  const r = myRole();
  const meReady = S.ready.includes(me.id);
  const key = [
    S.phase,
    S.game,
    r,
    amAlive(),
    S.speakerId,
    peek,
    myVote,
    isOwner(),
    inRoster(),
    wantWatch,
    S.phase === 'DISCUSS' ? String(meReady) : '',
    nightRole(),
    witchMode,
    myHunt(),
    canVoteNow(),
    nightRole() === 'witch' ? JSON.stringify([myP().potions, myP().victims, myP().heal, myP().pick]) : '',
  ].join('|');
  if (key === barKey) return;
  // Keep half-typed text: a note goes to the player it was about, pack chat stays in the box.
  const old = act.querySelector('.note-input');
  if (old && old.value.trim()) addNote(old.dataset.for, old.value);
  const oldChat = act.querySelector('.chat-input');
  const draft = oldChat ? oldChat.value : '';
  const chatFocused = oldChat && document.activeElement === oldChat;
  barKey = key;
  box.innerHTML = '';
  act.innerHTML = '';

  if (inGame() && !inRoster()) {
    box.append(el('span', 'label', t('👁 Watching')), el('span', 'hint', t('Roles stay hidden so you cannot leak them.')));
  } else if ((inGame() || S.phase === 'END') && r) {
    box.append(el('span', 'label', t('Your role')));
    const sec = el('button', `secret role-${r}${peek ? '' : ' hidden'}`, peek ? roleLabel(r) : '• • • •');
    sec.type = 'button';
    sec.title = peek ? t('Hide my role') : t('Show my role');
    sec.onclick = () => {
      peek = !peek;
      renderMyBar();
    };
    box.append(sec);
    if (inGame() && !amAlive()) box.append(el('span', 'hint out', t('👻 You are dead: stay quiet, no hints!')));
    else box.append(el('span', 'hint', peek ? t('tap to hide') : t('tap to show')));
  } else {
    box.append(el('span', 'label', t('🎙 Voice game')), el('span', 'hint', t('Talk in the Free4Talk room. This app is the narrator.')));
  }

  if (!inGame() || !inRoster()) {
    const seg = el('div', 'seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', inGame() ? t('Next game') : t('Play or watch'));
    if (inGame()) seg.append(el('span', 'hint', t('Next game:')));
    [
      [false, t('▶ Play')],
      [true, t('👁 Watch')],
    ].forEach(([v, t]) => {
      const b = btn('seg-btn', t, () => wantWatch !== v && setWantWatch(v));
      b.setAttribute('aria-pressed', String(wantWatch === v));
      seg.append(b);
    });
    act.append(seg);
    return;
  }

  if (nightRole() === 'witch') {
    const p = myP();
    const vs = (p.victims || []).filter(id => id !== me.id);
    const two = (p.victims || []).length > 1;
    // One victim: one Save button. Two (the Wolf Cub's revenge): one per victim, with their name.
    const heals = (two && !p.heal ? vs : [p.heal || vs[0] || '']).map(id => {
      const saving = !!p.heal && p.heal === id;
      const b = btn(saving ? 'on' : 'go', saving ? t('💚 Saving (tap to undo)') : two ? t('💚 Save') : t('💚 Save the victim'), () => {
        sound.click();
        witchMode = '';
        toOwner({ t: 'ACT', kind: 'heal', target: saving ? '' : id });
      });
      if (two && id) b.append(whoEl(id, 13));
      b.disabled = !saving && (!p.potions.heal || !id || !!p.pick);
      b.title = !p.potions.heal
        ? t('Your save potion is used up.')
        : !(p.victims || []).length
        ? t('Wait for the wolves to agree on a victim.')
        : !id
        ? t('The witch cannot save herself.')
        : t('Save whoever the wolves attack tonight.');
      b.setAttribute('aria-pressed', String(saving));
      return b;
    });
    const poisoning = witchMode === 'poison' || !!p.pick;
    const poison = btn(poisoning ? 'on' : 'ghost', p.pick ? t('☠️ Undo poison') : poisoning ? t('☠️ Tap a card…') : t('☠️ Poison…'), () => {
      sound.click();
      if (p.pick) toOwner({ t: 'ACT', kind: 'poison', target: p.pick });
      witchMode = witchMode === 'poison' || p.pick ? '' : 'poison';
      barKey = spotKey = '';
      render();
    });
    poison.disabled = !p.potions.poison || !!p.heal;
    poison.title = !p.potions.poison ? t('Your poison is used up.') : p.heal ? t('Only one potion per night.') : t('Poison one player tonight.');
    const done = btn('ghost', t('✓ Done'), () => {
      sound.click();
      witchMode = '';
      toOwner({ t: 'ACT', kind: 'done' });
    }, t('Finish your night'));
    act.append(...heals, poison, done);
    return;
  }

  if (S.phase === 'NIGHT' && wolfy(r) && amAlive()) {
    const input = el('input', 'clue-input chat-input');
    input.maxLength = 120;
    input.value = draft;
    input.placeholder = t('🐺 Whisper to your pack…');
    input.setAttribute('aria-label', t('Message to your pack'));
    const sendChat = () => {
      if (!input.value.trim()) return;
      toOwner({ t: 'CHAT', text: input.value });
      input.value = '';
    };
    onEnter(input, sendChat);
    act.append(input, btn('ghost', t('Send'), sendChat));
    if (chatFocused) requestAnimationFrame(() => input.focus());
    return;
  }

  if (talkPhase() && S.speakerId === me.id) {
    act.append(btn('go big done', t("I'm done"), () => toOwner({ t: 'DONE' }), t('Finished speaking: pass the turn')));
    return;
  }

  if (talkPhase()) {
    // Listener: jot down what the speaker said (private).
    const input = el('input', 'clue-input note-input');
    input.maxLength = 40;
    input.dataset.for = S.speakerId;
    input.placeholder = t('📝 Note what they said (only you see it)');
    input.setAttribute('aria-label', t('Private note about the speaker'));
    const save = () => {
      if (addNote(input.dataset.for, input.value)) {
        input.value = '';
        sound.click();
      }
    };
    onEnter(input, save);
    act.append(input, btn('ghost', t('Save'), save));
    if (isOwner())
      act.append(btn('ghost', t('Skip ⏭'), () => (S.phase === 'DEFENSE' ? nextDefense() : nextSpeaker()), t('Host: move to the next player')));
    return;
  }

  if (S.phase === 'DISCUSS') {
    if (amAlive()) {
      const b = btn(meReady ? 'on' : 'go', meReady ? t('✋ Ready! (tap to undo)') : t('Ready to vote'), () => {
        sound.click();
        toOwner({ t: 'READY', on: !meReady });
      });
      b.setAttribute('aria-pressed', String(meReady));
      act.append(b);
    }
    if (isOwner()) act.append(btn('ghost', t('Vote now'), () => S.phase === 'DISCUSS' && startVote(), t('Host: start the vote')));
    return;
  }

  if (S.phase === 'VOTE' && amAlive() && !canVoteNow()) act.append(el('span', 'hint', t('🃏 The Fool cannot vote any more.')));
  if (S.phase === 'VOTE' && canVoteNow()) {
    const skipping = myVote === SKIP;
    act.append(
      el('span', 'hint', myVote && !skipping ? t('✓ Vote saved. Tap another card to change it.') : skipping ? t('✓ You chose to skip.') : t('👆 Tap a player card to vote.'))
    );
    const b = btn(skipping ? 'on' : 'ghost', skipping ? t('⏸️ Skipping') : t('Skip vote'), () => castVote(SKIP), t('Vote to hang nobody today'));
    b.setAttribute('aria-pressed', String(skipping));
    act.append(b);
  }
  if (S.phase === 'VOTE' && isOwner())
    act.append(btn('ghost', t('End vote ⏭'), () => S.phase === 'VOTE' && resolveVote(), t('Host: count the votes now. Players who have not voted have no vote.')));
}

// Pack chat: only wolves ever receive it.
let packKey = '';
function renderPack() {
  const box = $('#pack');
  const p = myP();
  const show = (inGame() || S.phase === 'END') && !!p && wolfy(p.role);
  box.hidden = !show;
  if (!show) return;
  const chat = p.chat || [];
  const key = `${S.game}|${chat.length}|${chat.length ? chat[chat.length - 1].text : ''}`;
  if (key === packKey) return;
  packKey = key;
  const log = $('#pack-log');
  log.innerHTML = '';
  if (!chat.length) log.append(el('div', 'line sys', t('Only your pack sees this. Chat at night.')));
  chat.forEach(m => {
    const line = el('div', 'line');
    line.append(whoEl(m.id, 13), el('span', 'txt', m.text));
    log.append(line);
  });
  log.scrollTop = log.scrollHeight;
}

// ---------------------------------------------------------------- overlays
let ovKey = '';
function renderOverlay() {
  const ov = $('#overlay');
  const p = myP();
  const r = myRole();
  const key = helpOpen
    ? 'HELP'
    : {
        LOBBY: isOwner() ? `Lo${S.note}` : `Lg${JSON.stringify([S.settings, allIds().length, S.watchers, S.note])}`,
        ROLE: `W${S.game}${r}${inRoster()}${S.ready.includes(me.id)}${p && p.pack ? p.pack.join() : ''}`,
        NIGHT: nightActor() ? '' : `N${S.game}.${S.night}${amAlive()}${inRoster()}${myRole()}`,
        DAWN: `D${S.game}.${S.night}`,
        RESULT: `R${S.game}.${S.day}.${S.revote}${S.foolOut}`,
        HUNT: myHunt() || !S.hunt ? '' : `H${S.game}.${S.hunt.n}.${S.hunt.target}`,
        END: `E${S.game}${isOwner()}${JSON.stringify(S.scores)}`,
      }[S.phase];
  if (key === ovKey) {
    if (S.phase === 'LOBBY' && isOwner() && !helpOpen) refreshLobby();
    // the ready count changes in place, so the pack's name frames never reload
    const cl = S.phase === 'ROLE' && !helpOpen && ov.querySelector('.count-line');
    if (cl) cl.textContent = t('{0}/{1} ready', S.ready.length, S.roster.length);
    return;
  }
  ovKey = key || '';
  ov.innerHTML = '';
  ov.hidden = !key;
  ov.className = key ? `ov-${S.phase.toLowerCase()}` : '';
  if (!key) return;
  const card = el('div', 'card');
  ov.append(card);
  if (helpOpen) return helpCard(card);
  ({ LOBBY: lobbyCard, ROLE: roleCard, NIGHT: nightCard, DAWN: dawnCard, RESULT: resultCard, HUNT: huntCard, END: endCard }[S.phase])(card);
  if (S.phase === 'LOBBY' && isOwner()) refreshLobby();
}

const STEPS = [
  ['🌙', 'Night', 'Mics off. The wolves hunt and the special roles act: all in the app.'],
  ['☀️', 'Day', 'Everyone speaks in turn in the room: who do you suspect?'],
  ['🗳', 'Vote', 'Tap a card to hang someone, or skip.'],
  ['🏆', 'Win', 'Village: kill every wolf. Wolves: equal the village.'],
];

function stepsRow() {
  const row = el('ol', 'steps');
  STEPS.forEach(([icon, title, text], i) => {
    const li = el('li');
    li.append(el('span', 'ic', icon), el('b', null, `${i + 1}. ${t(title)}`), el('span', null, t(text)));
    row.append(li);
  });
  return row;
}

function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, t('How to play')));
  const mic = el('p', 'mic-note');
  mic.append(
    el('b', null, t('🎙 Voice game. ')),
    t('This app never uses your mic. It is the narrator: it deals roles, runs the night and keeps time. All talking happens in the Free4Talk room.')
  );
  card.append(mic);
  const section = (title, rows) => {
    card.append(el('h3', 'rules-h', t(title)));
    const list = el('dl', 'rules');
    rows.forEach(([dt, dd]) => list.append(el('dt', null, t(dt)), el('dd', null, t(dd))));
    card.append(list);
  };
  section('Roles', [
    ['🐺 Werewolf', 'Knows the other wolves. Each night the pack picks one player to kill (chat in the Pack box to agree). By day, pretend to be a villager.'],
    ['🔮 Seer', 'Each night, tap one player and learn if they are a werewolf. Share it by day… carefully: the wolves will come for you.'],
    ['🛡️ Guard', 'Each night, protect one player (yourself too). If the wolves pick them, nobody dies. Not the same player two nights in a row.'],
    ['🧪 Witch', 'Sees who the wolves attack. Two potions, each once per game: save that player (not herself), or poison anyone. Never both in one night. The poison cannot be stopped by the guard.'],
    ['🏹 Hunter', 'When killed by the wolves or hanged, takes one player down with a last shot (20 s). No shot if poisoned by the witch.'],
    ['💘 Cupid', 'On night 1, picks two lovers (maybe Cupid). They learn it at dawn. If one dies, the other dies of a broken heart. A wolf and a villager in love win only if they are the last two alive.'],
    ['🃏 Fool', 'If hanged, shows the card and stays alive, but can no longer vote. Hanged a second time, or killed at night: dies.'],
    ['👑 Alpha Wolf', 'A werewolf who looks like “not a werewolf” to the Seer.'],
    ['🐾 Wolf Cub', 'A werewolf. When the Cub dies, the pack kills two players the next night.'],
    ['🦹 Minion', 'On the wolf team, but not a werewolf: knows the wolves, they do not know the Minion. The Seer sees “not a werewolf”. Does not count as a wolf for the win.'],
    ['🔭 Apprentice Seer', 'Becomes the Seer when the Seer dies.'],
    ['👴 Elder', 'Survives the first wolf attack. The poison or the vote kill at once.'],
    ['🤝 Masons', 'Come in a pair (or three) and know each other from the start.'],
    ['😈 Cursed', 'A villager. Attacked by the wolves, the Cursed does not die but becomes a werewolf. Until then the Seer sees “not a werewolf”.'],
    ['🥀 Tanner', 'Plays alone and wins only if the village hangs them. The game ends there: everyone else loses.'],
    ['🧑‍🌾 Villager', 'No power. Listen, ask questions, spot the liars.'],
  ]);
  section('Each round', [
    ['🌙 Night', 'Everyone mutes. Every role with a power acts in the app at the same time. Nobody can tell who did what. The night ends when all have acted, or when time runs out.'],
    ['☀️ Dawn', 'The app shows who died in the night, or that nobody died. It never says if the guard or the witch saved someone, or who was poisoned.'],
    ['🎤 Day', 'Each living player speaks once, in the order shown (press “I’m done”). Then everyone discusses freely.'],
    ['🗳 Vote', 'Most votes is hanged. You can vote Skip. Tie: the tied players defend themselves, then a re-vote between them. Tied again: nobody.'],
  ]);
  section('Fair play', [
    ['⚖️ Suggested setups', 'The host picks a setup (Starter, Classic, Wolf pack, Chaos or their own roles). The app then picks how many of each role for the number of players: about 1 werewolf per 4 players (1 per 5 when roles stay hidden), big roles only in bigger games, at least a third of the village plain villagers, and role strengths that add up close to even.'],
    ['⚖️ Role strength', 'Each role has a strength score (from the board game scale): a villager +1, the Seer +7, a werewolf −6, the Wolf Cub −8… The meter adds them up: near 0 is a fair game.'],
    ['✋ Set the counts', 'The host can also set the number of every role by hand. Villagers fill the rest. The meter still shows who has the edge.'],
    ['⚖️ Split pack', 'If the wolves pick different players, the most-picked one dies. If that is a tie, the app picks one of them at random. No pick: nobody dies.'],
    ['⏱️ Time out', 'A seer or guard who does not tap in time loses that night’s action. A player who does not vote in time simply has no vote.'],
    ['🗳 Open votes', 'Votes stay secret until everyone has voted, then the app shows who voted for whom.'],
    ['🪪 Roles', 'Everyone sees how many of each role are in the game. The role of a dead player is shown if the host turned that on.'],
    ['🚪 Leaving', 'A player who leaves the room is out of the game.'],
    ['👻 Dead', 'Dead players stay in the room but must stay silent. No hints!'],
  ]);
  section('Winning', [
    ['🏡 Village', 'Wins when every werewolf is dead.'],
    ['🐺 Wolves', 'Win when the werewolves are as many as everyone else (the Minion counts with everyone else).'],
    ['💘 Lovers', 'A wolf and a villager in love win together if they are the last two alive.'],
    ['🥀 Tanner', 'Wins alone if the village hangs them.'],
    ['⭐ Points', 'Winning team: +3 if still alive, +2 if dead.'],
  ]);
  card.append(authorCard());
  card.append(btn('go', t('Got it'), () => setHelp(false)));
}

// Role chips: how many of each role, and how many of them are still alive (when roles are shown on death).
function compoRow() {
  const deadBy = {};
  S.deaths.forEach(d => d.role && (deadBy[d.dealt || d.role] = (deadBy[d.dealt || d.role] || 0) + 1));
  const row = el('div', 'compo-row');
  ROLE_ORDER.forEach(r => {
    const n = S.comp ? S.comp[r] || 0 : 0;
    if (!n) return;
    const d = deadBy[r] || 0;
    const chip = el('span', `mini ${ROLES[r].team}${d === n ? ' gone' : ''}`);
    chip.title = roleName(r);
    chip.append(el('i', null, ROLES[r].icon), el('b', null, d ? `${n - d}/${n}` : String(n)));
    row.append(chip);
  });
  return row;
}

// One line of the public story: "Night 2: [name] was killed (Seer)".
function eventRow(ev) {
  const r = el('div', `ev ev-${ev.k}`);
  const role = (x, dealt) => x && r.append(el('span', `ev-role ${ROLES[x].team}`, roleTag(x, dealt)));
  if (ev.k === 'night') {
    r.append(el('span', 'ev-ic', '🌙'), el('b', 'ev-when', t('Night {0}', ev.n)));
    if (!ev.dead.length) r.append(el('span', 'ev-txt good', t('nobody died')));
    ev.dead.forEach(d => {
      r.append(whoEl(d.id, 14), el('span', 'ev-txt', d.love ? t('died of a broken heart 💔') : t('died in the night')));
      role(d.role, d.dealt);
    });
  } else if (ev.k === 'vote') {
    r.append(el('span', 'ev-ic', '🗳️'), el('b', 'ev-when', t('Day {0}', ev.n)));
    if (ev.fool) r.append(whoEl(ev.id, 14), el('span', 'ev-txt', t('was the Fool: lives, but no vote')), el('span', 'ev-role village', roleLabel('fool')));
    else if (ev.id) {
      r.append(whoEl(ev.id, 14), el('span', 'ev-txt', t('was hanged')));
      role(ev.role, ev.dealt);
    } else r.append(el('span', 'ev-txt', t({ skip: 'the village skipped the vote', novote: 'nobody voted', tie: 'still tied: nobody hanged' }[ev.none])));
  } else if (ev.k === 'shot') {
    r.append(el('span', 'ev-ic', '🏹'), el('b', 'ev-when', t(ev.night ? 'Night {0}' : 'Day {0}', ev.n)));
    r.append(whoEl(ev.id, 14), el('span', 'ev-txt', t('was shot by the Hunter')));
    role(ev.role, ev.dealt);
  } else if (ev.k === 'love') {
    r.append(el('span', 'ev-ic', '💔'), el('b', 'ev-when', t(ev.night ? 'Night {0}' : 'Day {0}', ev.n)));
    r.append(whoEl(ev.id, 14), el('span', 'ev-txt', t('died of a broken heart 💔')));
    role(ev.role, ev.dealt);
  } else {
    r.append(el('span', 'ev-ic', '🚪'), whoEl(ev.id, 14), el('span', 'ev-txt', t('left the game')));
    role(ev.role, ev.dealt);
  }
  return r;
}

// Under every dawn and verdict: who is left, and what happens next.
function statusBox() {
  const box = el('div', 'status-box');
  const top = el('div', 'sb-top');
  top.append(el('b', 'sb-alive', t('{0}/{1} alive', S.alive.length, S.roster.length)), compoRow());
  box.append(top);
  const next = {
    day: t('Next: day {0}. Everyone speaks in turn.', S.night),
    night: t('Next: night {0}.', S.night + 1),
    defense: t('Next: the tied players defend themselves.'),
    hunt: t('Next: the Hunter takes a last shot.'),
    end: t('The game is over! Results next…'),
  }[S.next];
  if (next) box.append(el('div', `sb-next ${S.next}`, `➜ ${next}`));
  return box;
}

// During the day, a strip above the table keeps last night's news in view.
let recapKey = '';
function renderRecap() {
  const box = $('#recap');
  const show = ['DAY', 'DISCUSS', 'VOTE', 'DEFENSE'].includes(S.phase) && S.events.length > 0;
  const k = show ? S.events.map(e => e.k).lastIndexOf('night') : -1;
  const list = show ? S.events.slice(Math.max(0, k)) : [];
  const key = `${lang}|${S.game}|${list.length}|${show}`;
  if (key === recapKey) return;
  recapKey = key;
  box.innerHTML = '';
  box.hidden = !list.length;
  list.forEach(ev => box.append(eventRow(ev)));
}

// In-game reference: the role mix of this game and who is still alive.
let compoKey = '';
function renderCompo() {
  const box = $('#compo');
  const show = (inGame() || S.phase === 'END') && !!S.comp;
  box.hidden = !show;
  if (!show) return;
  const deadBy = {};
  S.deaths.forEach(d => d.role && (deadBy[d.dealt || d.role] = (deadBy[d.dealt || d.role] || 0) + 1));
  const key = `${lang}|${S.game}|${S.alive.length}|${JSON.stringify(deadBy)}`;
  if (key === compoKey) return;
  compoKey = key;
  box.innerHTML = '';
  box.append(el('div', 'compo-h', t('This game')));
  box.append(compoRow(), el('div', 'compo-alive', t('{0}/{1} alive', S.alive.length, S.roster.length)));
}

const yesNo = v => (v ? t('Yes') : t('No'));
const SETTING_FIELDS = [
  ['reveal', 'Show role on death', [1, 0], yesNo],
  ['nightTime', 'Night', NIGHT_TIMES, v => `${v}s`],
  ['talkTime', 'Talk time', TALK_TIMES, v => (v ? t('{0}s each', v) : t('Free talk only'))],
  ['discussTime', 'Discussion', DISCUSS_TIMES, v => (v ? `${v}s` : t('Skip'))],
  ['voteTime', 'Vote time', VOTE_TIMES, v => `${v}s`],
];

// The role mix as chips. In the lobby (no comp given) it also shows the allowed
// roles left out, and why, plus the balance meter.
function compRow(n, comp) {
  const c = comp || composition(Math.max(n, MIN_PLAYERS));
  const row = el('div', 'comp');
  ROLE_ORDER.forEach(r => {
    const k = Math.max(0, c[r] || 0);
    if (!k) return;
    const chip = el('span', `chip ${ROLES[r].team}`);
    chip.title = t(ROLES[r].goal);
    chip.append(el('i', null, ROLES[r].icon), el('b', null, String(k)), el('span', null, roleName(r)));
    row.append(chip);
  });
  if (comp) return row;
  const box = el('div', 'comp-wrap');
  box.append(row);
  const off = Object.keys(c.off || {});
  if (off.length) {
    const why = el('div', 'comp-off');
    off.forEach(r => {
      const chip = el('span', 'chip off');
      chip.title =
        c.off[r] === 'players' ? t('Joins from {0} players', ROLES[r].min) : c.off[r] === 'balance' ? t('Left out to keep this game fair') : t('Not enough players');
      chip.append(el('i', null, ROLES[r].icon), el('span', null, c.off[r] === 'players' ? t('{0}+', ROLES[r].min) : t('fair')));
      why.append(chip);
    });
    box.append(why);
  }
  box.append(balanceMeter(c.score));
  return box;
}

// −: the wolves have the edge, +: the village. Within ±BALANCE_TOL counts as fair.
function balanceMeter(score) {
  const m = el('div', 'balance');
  const fair = Math.abs(score) <= BALANCE_TOL;
  const side = fair ? 'fair' : score > 0 ? 'village' : 'wolf';
  m.classList.add(side);
  const bar = el('div', 'bal-bar');
  const dot = el('i', 'bal-dot');
  dot.style.setProperty('--x', String(Math.max(0, Math.min(1, (score + 15) / 30))));
  bar.append(el('span', 'bal-w', '🐺'), el('span', 'bal-track'), dot, el('span', 'bal-v', '🏡'));
  m.append(bar, el('span', 'bal-label', { fair: t('Fair game'), village: t('Village has the edge'), wolf: t('Wolves have the edge') }[side]));
  m.title = t('Role strength total: {0} (0 = even)', score > 0 ? `+${score}` : score);
  return m;
}

// ---- lobby: how the roles are set up
const lobbyCommit = () => {
  sound.click();
  saveOwner();
  push();
  refreshLobby();
};
// A short line of icons for a role mix: "🐺2 🔮 🛡️ 🧑‍🌾5".
function mixIcons(c) {
  return ROLE_ORDER.filter(r => c[r] > 0)
    .map(r => `${ROLES[r].icon}${c[r] > 1 ? c[r] : ''}`)
    .join(' ');
}
const PROBLEM = {
  roles: 'More roles than players: take some out.',
  nowolf: 'Add at least one werewolf.',
  wolves: 'Too many wolves: they must be fewer than half the players.',
};
// Auto (suggested setups) or Custom (the host sets every count).
function setupSwitch() {
  const st = S.settings;
  const seg = el('div', 'seg setup-seg');
  [
    ['auto', t('⚖️ Suggested setups')],
    ['custom', t('✋ Set the counts')],
  ].forEach(([v, label]) => {
    const on = st.setup === v;
    if (!isOwner()) {
      if (on) seg.append(el('span', 'seg-btn on', label));
      return;
    }
    const b = btn(`seg-btn${on ? ' on' : ''}`, label, () => {
      if (on) return;
      // Switching to Custom starts from the current suggestion, so the host only tweaks it.
      if (v === 'custom' && !Object.keys(st.counts).length) st.counts = countsFrom(composition(Math.max(playerIds().length, MIN_PLAYERS), { ...st, setup: 'auto' }));
      st.setup = v;
      lobbyCommit();
    });
    b.setAttribute('aria-pressed', String(on));
    seg.append(b);
  });
  return seg;
}
const countsFrom = c => Object.fromEntries(ROLE_ORDER.filter(r => r !== 'villager' && c[r]).map(r => [r, c[r]]));
// The suggested setups, each with what it gives for this many players.
function themeGrid(n) {
  const st = S.settings;
  const grid = el('div', 'themes');
  THEMES.forEach(th => {
    const on = st.theme === th.id;
    if (!isOwner() && !on) return;
    const c = composition(n, { ...st, setup: 'auto', theme: th.id });
    const b = el(isOwner() ? 'button' : 'div', `theme${on ? ' on' : ''}`);
    b.append(el('b', 'th-name', `${th.icon} ${t(th.name)}`), el('span', 'th-desc', t(th.desc)), el('span', 'th-mix', mixIcons(c)));
    if (isOwner()) {
      b.type = 'button';
      b.setAttribute('aria-pressed', String(on));
      b.onclick = () => {
        if (on) return;
        st.theme = th.id;
        lobbyCommit();
      };
    }
    grid.append(b);
  });
  return grid;
}
// Custom: a − n + counter per role, by team. Villagers fill the rest.
function countEditor(n, c) {
  const st = S.settings;
  const box = el('div', 'counts');
  const groups = [
    ['🐺 Wolf team', ROLE_ORDER.filter(r => teamOf(r) === 'wolf')],
    ['🏡 Village', ROLE_ORDER.filter(r => teamOf(r) === 'village')],
    ['🥀 On their own', ROLE_ORDER.filter(r => teamOf(r) === 'tanner')],
  ];
  groups.forEach(([title, roles]) => {
    box.append(el('span', 'kicker sub', t(title)));
    const list = el('div', 'cnt-list');
    roles.forEach(r => {
      const row = el('div', `cnt ${teamOf(r)}${c[r] ? ' on' : ''}`);
      row.title = t(ROLES[r].goal);
      row.append(el('i', null, ROLES[r].icon), el('span', 'cnt-name', roleName(r)));
      if (r === 'villager') {
        row.append(el('b', 'cnt-n', String(Math.max(0, c.villager))), el('span', 'cnt-auto', t('the rest')));
      } else if (isOwner()) {
        const v = c[r] || 0;
        const set = d => {
          st.counts = { ...st.counts, [r]: Math.max(0, Math.min(maxCount(r), v + d)) };
          lobbyCommit();
        };
        const minus = btn('cnt-b', '-', () => set(-1), t('One less'));
        minus.disabled = v <= 0;
        const plus = btn('cnt-b', '+', () => set(1), t('One more'));
        plus.disabled = v >= maxCount(r);
        row.append(minus, el('b', 'cnt-n', String(v)), plus);
      } else row.append(el('b', 'cnt-n', String(c[r] || 0)));
      list.append(row);
    });
    box.append(list);
  });
  if (isOwner()) {
    const row = el('div', 'row');
    row.append(
      btn(
        'ghost small',
        t('↺ Copy the suggestion'),
        () => {
          st.counts = countsFrom(composition(n, { ...st, setup: 'auto' }));
          lobbyCommit();
        },
        t('Start again from the suggested setup for this many players')
      )
    );
    box.append(row);
  }
  return box;
}

// Host: tap a role to allow it or not. Guests see which roles are allowed.
function roleToggles() {
  const row = el('div', 'role-toggles');
  SPECIALS.forEach(r => {
    const on = !!S.settings[r];
    const b = el(isOwner() ? 'button' : 'span', `rt${on ? ' on' : ''}`);
    b.append(el('i', null, ROLES[r].icon), el('span', null, roleName(r)));
    b.title = t(ROLES[r].goal);
    if (isOwner()) {
      b.type = 'button';
      b.setAttribute('aria-pressed', String(on));
      b.onclick = () => {
        S.settings[r] = on ? 0 : 1;
        lobbyCommit();
      };
    }
    row.append(b);
  });
  return row;
}

// ---------------------------------------------------------------- author
// Free4Talk's App Store says apps are made by other developers, so the help card says who.
// The photo comes from F4T's public avatar URL: the avatar iframe (createClientIframe) only
// answers for people in this room. Apps have no way to follow someone, so there is no Follow button.
const AUTHOR = {
  id: 'GMERBHS2CTO9',
  name: 'Quang',
  coffee: 'https://ko-fi.com/quangbm0807',
  coffeeLabel: 'ko-fi.com/quangbm0807',
};
const AUTHOR_AVATAR = `https://browser.free4talk.com/browser/avatar/v1/${AUTHOR.id}`;
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    // The app iframe may lack clipboard-write permission: fall back to a selected textarea.
    const ta = el('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
    document.body.append(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (e) {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}
function authorCard() {
  const box = el('div', 'author-card');
  const img = el('img', 'author-av');
  img.src = AUTHOR_AVATAR;
  img.alt = '';
  img.draggable = false;
  img.referrerPolicy = 'no-referrer';
  img.onerror = () => img.replaceWith(el('span', 'author-av', AUTHOR.name[0]));
  const info = el('div', 'author-info');
  info.append(el('span', 'author-k', t('Author')), el('b', 'author-name notranslate', AUTHOR.name));
  const idRow = el('div', 'author-id');
  idRow.append(el('span', null, 'ID: '), el('code', 'notranslate', AUTHOR.id));
  const copy = el('button', 'author-copy', t('Copy ID'));
  copy.type = 'button';
  copy.onclick = async () => {
    const ok = await copyText(AUTHOR.id);
    copy.textContent = ok ? t('Copied!') : AUTHOR.id;
    setTimeout(() => (copy.textContent = t('Copy ID')), 1600);
  };
  idRow.append(copy);
  info.append(idRow);
  const fb = window.F4TFeedback && window.F4TFeedback.button({ game: 'Werewolf', lang: lang });
  if (fb) info.append(fb);
  if (participants.some(p => p.id === AUTHOR.id)) info.append(el('span', 'author-here', t('● In this room now')));
  const note = el('div', 'author-note');
  note.append(
    el(
      'p',
      'author-msg',
      t(
        "I'm really happy if this game helps you guys connect a bit more. Just have fun! If you ever feel like sharing a coffee, I'm here:"
      )
    )
  );
  const coffeeRow = el('div', 'author-coffee');
  const coffeeLink = el('span', 'author-coffee-link');
  coffeeLink.append(el('span', null, '☕'));
  const link = el('a', 'author-link notranslate', AUTHOR.coffeeLabel);
  link.href = AUTHOR.coffee;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  const copyLink = el('button', 'author-copy', t('Copy link'));
  copyLink.type = 'button';
  const doCopyLink = async () => {
    const ok = await copyText(AUTHOR.coffee);
    copyLink.textContent = ok ? t('Copied!') : AUTHOR.coffeeLabel;
    setTimeout(() => (copyLink.textContent = t('Copy link')), 1600);
  };
  copyLink.onclick = doCopyLink;
  // Open Ko-fi in a new tab. Free4Talk's app iframe has no allow-popups, so there the
  // browser refuses the tab (window.open returns null): copy the link instead.
  link.onclick = e => {
    e.preventDefault();
    let w = null;
    try {
      w = window.open(AUTHOR.coffee, '_blank');
    } catch (err) {
      w = null;
    }
    if (w) w.opener = null;
    else doCopyLink();
  };
  coffeeLink.append(link);
  coffeeRow.append(coffeeLink, copyLink);
  note.append(coffeeRow);
  box.append(img, info, note);
  return box;
}

function lobbyCard(card) {
  card.classList.add('lobby');
  const h = el('h1');
  h.append('WERE', el('em', null, 'WOLF'));
  const mic = el('p', 'mic-note');
  mic.append(el('b', null, t('🎙 Voice game: ')), t('talk in the Free4Talk room. The app is your narrator and never uses your mic.'));
  card.append(h, stepsRow(), mic);
  const comp = el('div', 'comp-box');
  comp.id = 'lobby-comp';
  card.append(comp);
  const grid = el('div', 'settings');
  if (isOwner()) {
    const commit = () => {
      saveOwner();
      push();
      refreshLobby();
    };
    SETTING_FIELDS.forEach(([k, label, opts, fmt]) => {
      const f = el('label', 'field');
      const sel = el('select');
      opts.forEach(o => {
        const op = el('option', null, fmt(o));
        op.value = String(o);
        op.selected = String(S.settings[k]) === String(o);
        sel.append(op);
      });
      sel.onchange = () => {
        S.settings[k] = Number(sel.value);
        commit();
      };
      f.append(el('span', null, t(label)), sel);
      grid.append(f);
    });
    const more = el('details', 'more');
    more.append(el('summary', null, t('Game settings')), grid);
    card.append(more);
    const start = el('button', 'btn go big', t('Start game'));
    start.type = 'button';
    start.id = 'start-btn';
    start.onclick = () => {
      sound.unlock();
      startGame();
    };
    const count = el('p', 'count-line');
    count.id = 'lobby-count';
    card.append(count, start);
  } else {
    SETTING_FIELDS.forEach(([k, label, , fmt]) => {
      const f = el('div', 'field');
      f.append(el('span', null, t(label)), el('b', null, fmt(S.settings[k])));
      grid.append(f);
    });
    card.append(grid);
    const count = el('p', 'count-line');
    count.id = 'lobby-count';
    card.append(count, el('p', 'muted wait', t('Waiting for the host to start…')));
  }
  card.append(btn('ghost small', t('? Full rules'), () => setHelp(true)));
  if (S.note) card.append(el('p', 'note', S.note));
  refreshLobby();
}

function refreshLobby() {
  const n = playerIds().length;
  const comp = $('#lobby-comp');
  const st = S.settings;
  const m = Math.max(n, MIN_PLAYERS);
  const c = composition(n);
  if (comp) {
    comp.innerHTML = '';
    comp.append(el('span', 'kicker', t('Roles for {0} players', m)), setupSwitch());
    if (st.setup === 'custom') {
      const cm = composition(m);
      const wrap = el('div', 'comp-wrap');
      wrap.append(balanceMeter(cm.score));
      comp.append(countEditor(m, cm), wrap);
    } else {
      comp.append(themeGrid(m), compRow(n));
      if (themeOf(st).id === 'mine')
        comp.append(el('span', 'kicker sub', isOwner() ? t('Allowed roles (tap to change)') : t('Allowed roles')), roleToggles());
    }
    if (n >= MIN_PLAYERS && PROBLEM[c.problem]) comp.append(el('p', 'note bad', t(PROBLEM[c.problem])));
  }
  const count = $('#lobby-count');
  if (count) {
    const w = S.watchers.length;
    count.innerHTML = '';
    count.append(el('b', null, String(n)), t(' playing · need {0}+', MIN_PLAYERS));
    if (w) count.append(t(' · {0} watching', w));
  }
  const start = $('#start-btn');
  if (start) {
    start.disabled = !c.ok;
    start.textContent =
      n < MIN_PLAYERS
        ? t(MIN_PLAYERS - n > 1 ? 'Need {0} more players' : 'Need {0} more player', MIN_PLAYERS - n)
        : !c.ok
        ? t({ roles: 'Too many roles', nowolf: 'No werewolf', wolves: 'Too many wolves' }[c.problem] || 'Too many wolves')
        : t('Start game');
  }
}

function roleCard(card) {
  if (!inRoster()) {
    card.append(el('h2', null, t('New game!')), el('p', 'muted', t('You are watching this one. Roles stay hidden.')));
    return;
  }
  const p = myP();
  card.append(el('p', 'kicker', t('Your secret role')));
  if (!p) {
    card.append(el('p', 'muted', t('Loading…')));
    return;
  }
  const R = ROLES[p.role];
  card.classList.add(`role-card`, `r-${p.role}`);
  const big = el('div', `role-big ${R.team}`);
  big.append(el('span', 'ri', R.icon), el('span', 'rn', roleName(p.role).toUpperCase()));
  card.append(big, el('p', 'lead', t(R.goal)));
  // Who I know from the start: my pack (wolves), the wolves (Minion), the other Masons.
  const mates = (label, ids, tag) => {
    const row = el('div', 'pack-row');
    row.append(el('span', 'muted', label));
    ids.forEach(id => {
      const a = el('div', 'mate');
      const av = el('div', 'who');
      av.append(avatarFrame(id, 48));
      const nm = el('div', 'pname');
      nm.append(nameFrame(id, { fontSize: '13px', textAlign: 'center' }));
      a.append(av, nm);
      const tg = tag && tag(id);
      if (tg) a.append(el('span', 'muted', tg));
      row.append(a);
    });
    card.append(row);
  };
  if (wolfy(p.role)) {
    const others = (p.pack || []).filter(id => id !== me.id);
    if (others.length) mates(t('Your pack:'), others, id => ({ alpha: t('👑 Alpha'), cub: t('🐾 Cub') }[(p.packRoles || {})[id]] || ''));
    else card.append(el('p', 'muted', t('You are the only werewolf. Good luck!')));
  }
  if (p.role === 'minion') mates(t('The werewolves (they do not know you):'), p.wolves || []);
  if (p.role === 'mason') {
    if ((p.masons || []).length) mates(t('Your fellow Masons:'), p.masons);
    else card.append(el('p', 'muted', t('You are the only Mason.')));
  }
  if (S.comp) card.append(compRow(S.roster.length, S.comp));
  card.append(el('p', 'warn', t('🤫 Never say your role out loud… unless it helps you.')));
  const ready = S.ready.includes(me.id);
  const b = btn(ready ? 'on' : 'go big', ready ? t('✓ Ready') : t('Got it!'), () => {
    if (ready) return;
    sound.click();
    toOwner({ t: 'READY' });
  });
  b.disabled = ready;
  card.append(b, el('p', 'count-line', t('{0}/{1} ready', S.ready.length, S.roster.length)));
}

function nightCard(card) {
  card.classList.add('night-card');
  card.append(el('div', 'moon', '🌙'), el('h2', null, t('Night {0}', S.night)));
  if (!inRoster()) card.append(el('p', 'lead', t('The village sleeps. The werewolves are hunting…')));
  else if (!amAlive()) card.append(el('p', 'lead', t('👻 You are dead. Watch in silence: no hints in the room!')));
  else {
    const r = myRole();
    const p = myP() || {};
    const idle = {
      witch: p.potions && !p.potions.heal && !p.potions.poison ? t('Your potions are used up. Help the village by day.') : t('Your night is done. Sleep well.'),
      cupid: t('Your arrows are spent. Keep an eye on the lovers.'),
      hunter: t('No night power. If you die, you take someone with you.'),
      fool: t('No night power. If the village hangs you, you survive once.'),
      minion: t('No night power. By day, protect the wolves… without being too obvious.'),
      apprentice: t('No night power yet. If the Seer dies, you take over.'),
      elder: p.scarred ? t('You survived one wolf attack. The next one will kill you.') : t('No night power. You can survive one wolf attack.'),
      mason: t('No night power. Trust your fellow Masons.'),
      cursed: t('No night power… for now. If the wolves bite you, you join them.'),
      tanner: t('No night power. Tomorrow, try to get yourself hanged.'),
    }[r];
    card.append(
      el('p', 'lead', t('Mute your Free4Talk mic and wait. The werewolves are choosing a victim…')),
      el(
        'p',
        'muted',
        idle || (S.night === 1 ? t('You have no night power. Tomorrow, listen for liars.') : t('You have no night power. Think about what people said today.'))
      )
    );
    if (p.lover) {
      const l = el('p', 'love-line');
      l.append(el('span', null, t('💘 You are in love with')), whoEl(p.lover, 14));
      card.append(l);
    }
  }
  const z = el('div', 'zzz');
  'Zzz'.split('').forEach(c => z.append(el('i', null, c)));
  card.append(z);
}

function dawnCard(card) {
  card.classList.add('dawn-card');
  if (!S.lastDeaths.length) {
    card.append(
      el('p', 'kicker', t('Morning {0}', S.night)),
      el('div', 'sun', '☀️'),
      el('h2', null, t('Peaceful night')),
      el('p', 'lead', S.comp && (S.comp.guard || S.comp.witch) ? t('Nobody died. Was it luck… or did someone protect them?') : t('Nobody died. Was it luck?')),
      statusBox()
    );
    return;
  }
  card.append(el('p', 'kicker', t('Morning {0}', S.night)));
  const many = S.lastDeaths.length > 1;
  const list = el('div', `deaths${many ? ' many' : ''}`);
  S.lastDeaths.forEach(id => {
    const d = deathOf(id);
    const one = el('div', 'death');
    const who = el('div', 'who big');
    who.append(avatarFrame(id, many ? 56 : 72));
    const nm = el('div', 'pname big');
    nm.append(nameFrame(id, { fontSize: many ? '15px' : '18px', textAlign: 'center' }));
    one.append(who, nm, el('p', 'lead', d && d.how === 'love' ? t('died of a broken heart 💔') : t('did not survive the night.')));
    if (d && d.role) one.append(el('div', `verdict ${teamOf(d.role) === 'wolf' ? 'wolf' : 'dead'}`, roleTag(d.role, d.dealt).toUpperCase()));
    list.append(one);
  });
  card.append(list);
  card.append(el('p', 'muted', S.lastDeaths.includes(me.id) ? t('That is you. Say your last words, then stay silent.') : t('They may say a few last words.')));
  card.append(statusBox());
}

// Lovers who died along with someone at this verdict or shot.
function brokenLines(card) {
  S.broken.forEach(id => {
    const d = deathOf(id);
    const l = el('p', 'love-line');
    l.append(el('span', null, '💔'), whoEl(id, 14), el('span', null, t('died of a broken heart 💔')));
    if (d && d.role) l.append(el('span', `ev-role ${ROLES[d.role].team}`, roleTag(d.role, d.dealt)));
    card.append(l);
  });
}

function resultCard(card) {
  if (S.foolOut) {
    const who = el('div', 'who big');
    who.append(avatarFrame(S.foolOut, 72));
    const nm = el('div', 'pname big');
    nm.append(nameFrame(S.foolOut, { fontSize: '18px', textAlign: 'center' }));
    card.append(
      who,
      nm,
      el('div', 'verdict fool', t('🃏 WAS THE FOOL!')),
      el('p', 'lead', t('The village spares the Fool. They stay alive, but can no longer vote.'))
    );
  } else if (!S.lastOut) {
    const skipped = S.votes && Object.values(S.votes).includes(SKIP);
    card.append(el('h2', null, S.tie.length ? t('Tie!') : t('Nobody hanged')));
    if (S.tie.length) {
      const row = el('div', 'tie-row');
      S.tie.forEach(id => {
        const a = el('div', 'who');
        a.append(avatarFrame(id, 56));
        row.append(a);
      });
      card.append(row, el('p', 'lead', t('Tie-break: these players defend themselves out loud, then everyone re-votes between them.')));
    } else
      card.append(
        el('p', 'lead', S.revote ? t('Still tied, so nobody is hanged. Night falls…') : skipped ? t('The village chose to wait. Night falls…') : t('No votes. Night falls…'))
      );
  } else {
    const who = el('div', 'who big');
    who.append(avatarFrame(S.lastOut.id, 72));
    const nm = el('div', 'pname big');
    nm.append(nameFrame(S.lastOut.id, { fontSize: '18px', textAlign: 'center' }));
    card.append(who, nm, el('p', 'lead', t('is hanged by the village.')));
    if (S.lastOut.role)
      card.append(
        el(
          'div',
          `verdict ${teamOf(S.lastOut.role) === 'wolf' ? 'wolf' : 'dead'}`,
          S.lastOut.role === 'wolf' && !S.lastOut.dealt ? t('WAS A WEREWOLF!') : t('WAS {0}', roleTag(S.lastOut.role, S.lastOut.dealt).toUpperCase())
        )
      );
    card.append(el('p', 'muted', S.lastOut.id === me.id ? t('Last words, then stay silent.') : t('They may say a few last words.')));
    brokenLines(card);
  }
  card.append(statusBox());
  if (S.votes && Object.keys(S.votes).length) {
    const tally = {};
    Object.entries(S.votes).forEach(([from, to]) => (tally[to] = tally[to] || []).push(from));
    const max = Math.max(...Object.values(tally).map(v => v.length));
    const list = el('div', 'tally');
    Object.entries(tally)
      .sort((a, b) => b[1].length - a[1].length)
      .forEach(([to, from]) => {
        const r = el('div', 'tally-row');
        const nm = el('span', 'pname');
        if (to === SKIP) nm.append(el('span', 'skip-label', t('⏸️ Skip')));
        else nm.append(nameFrame(to, { fontSize: '14px' }));
        const bar = el('span', 'tbar');
        bar.style.setProperty('--w', String(from.length / max));
        r.append(nm, bar, el('b', 'n', String(from.length)));
        list.append(r);
      });
    card.append(list);
    const det = el('details', 'who-voted');
    det.open = true;
    det.append(el('summary', null, t('Who voted for whom')));
    const vl = el('div', 'vote-list');
    Object.entries(S.votes).forEach(([from, to]) => {
      const r = el('div', 'vote-row');
      const a = el('span', 'pname');
      a.append(nameFrame(from, { fontSize: '13px' }));
      const b = el('span', 'pname');
      if (to === SKIP) b.append(el('span', 'skip-label', t('⏸️ Skip')));
      else b.append(nameFrame(to, { fontSize: '13px' }));
      r.append(a, el('span', 'arrow', '→'), b);
      vl.append(r);
    });
    det.append(vl);
    card.append(det);
  }
}

function huntCard(card) {
  const h = S.hunt;
  card.classList.add('hunt-card');
  card.append(el('div', 'moon', '🏹'), el('h2', null, t("The Hunter's last shot")));
  const who = el('div', 'who big');
  who.append(avatarFrame(h.id, 56));
  const nm = el('div', 'pname big');
  nm.append(nameFrame(h.id, { fontSize: '15px', textAlign: 'center' }));
  card.append(who, nm, el('div', 'verdict dead', roleLabel('hunter').toUpperCase()));
  if (!h.target) {
    card.append(el('p', 'lead', t('The Hunter is taking aim… Who will they take down?')));
    return;
  }
  if (h.target === SKIP) {
    card.append(el('p', 'lead', t('The Hunter lowered the bow. Nobody was shot.')));
    return;
  }
  const d = deathOf(h.target);
  const row = el('p', 'lead shot-line');
  row.append(el('span', null, '🎯'), whoEl(h.target, 16), el('span', null, t('was shot by the Hunter.')));
  card.append(row);
  if (d && d.role) card.append(el('div', `verdict ${teamOf(d.role) === 'wolf' ? 'wolf' : 'dead'}`, roleTag(d.role, d.dealt).toUpperCase()));
  brokenLines(card);
}

// Did this player win? (The Tanner wins alone; lovers win as a pair.)
function wonEnd(e, id) {
  const r = e.roles[id];
  if (!r) return false;
  if (e.winner === 'lovers') return (e.lovers || []).includes(id);
  if (e.winner === 'tanner') return r === 'tanner' && !S.alive.includes(id);
  return ROLES[r].team === e.winner;
}
function endCard(card) {
  const e = S.end;
  const wolfWon = e.winner === 'wolf';
  const mine = e.roles[me.id];
  const lovers = e.lovers || [];
  const iWon = !!mine && wonEnd(e, me.id);
  card.classList.add('end-card');
  card.append(
    el(
      'div',
      `banner ${{ lovers: 'love', tanner: 'tanner', wolf: 'wolf' }[e.winner] || 'village'}`,
      { wolf: t('🐺 WEREWOLVES WIN'), village: t('🏡 VILLAGE WINS'), lovers: t('💘 THE LOVERS WIN'), tanner: t('🥀 THE TANNER WINS') }[e.winner]
    )
  );
  if (mine) card.append(el('p', `lead result ${iWon ? 'won' : 'lost'}`, iWon ? t('★ You won! ★') : t('You lost this one.')));
  if (e.reason) card.append(el('p', 'muted', t(e.reason)));
  const grid = el('div', 'role-list');
  [...S.roster]
    .sort((a, b) => ROLE_ORDER.indexOf(e.roles[a]) - ROLE_ORDER.indexOf(e.roles[b]))
    .forEach(id => {
      const r = e.roles[id];
      const dealt = (e.dealt || {})[id];
      const row = el('div', `role-row ${ROLES[r].team}${S.alive.includes(id) ? '' : ' dead'}`);
      const p = el('span', 'pname');
      p.append(nameFrame(id, { fontSize: '13px' }));
      row.title = dealt && dealt !== r ? `${roleName(dealt)} → ${roleName(r)}` : roleName(r);
      row.append(el('span', 'ri', dealt && dealt !== r ? `${ROLES[dealt].icon}${ROLES[r].icon}` : ROLES[r].icon), p, el('span', 'st', `${lovers.includes(id) ? '💘 ' : ''}${S.alive.includes(id) ? t('alive') : '💀'}`));
      grid.append(row);
    });
  card.append(grid);
  if (S.events.length) {
    const story = el('details', 'story');
    story.open = true;
    story.append(el('summary', null, t('What happened')));
    const list = el('div', 'story-list');
    S.events.forEach(ev => list.append(eventRow(ev)));
    story.append(list);
    card.append(story);
  }
  const board = el('div', 'board');
  [...S.roster]
    .sort((a, b) => (S.scores[b] || 0) - (S.scores[a] || 0))
    .slice(0, 6)
    .forEach((id, i) => {
      const r = el('div', `score-row r${i + 1}`);
      const p = el('span', 'pname');
      p.append(nameFrame(id, { fontSize: '14px' }));
      r.append(el('b', 'rank', String(i + 1)), p, el('b', 'pts', String(S.scores[id] || 0)), el('span', 'unit', t('pts')));
      board.append(r);
    });
  card.append(board);
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: 'Werewolf', lang: lang });
  if (rate) card.append(rate);
  if (isOwner()) {
    const row = el('div', 'row');
    const again = btn('go', t('Play again'), startGame);
    again.disabled = !canStart();
    row.append(again, btn('ghost', t('Settings'), () => toLobby('')));
    card.append(row);
  } else {
    card.append(el('p', 'muted', t('Waiting for the host…')));
  }
}

// ---------------------------------------------------------------- log + toast
const logData = [];
function addLog(d, replay) {
  if (!replay) {
    logData.push(d);
    if (logData.length > 60) logData.shift();
  }
  const log = $('#log');
  const line = el('div', `line ${d.kind || 'sys'}`);
  if (d.who) line.append(whoEl(d.who, 13));
  const args = (Array.isArray(d.args) ? d.args : []).map(a => (a && typeof a === 'object' ? roleTag(a.role, a.dealt) : a));
  line.append(el('span', 'txt', t(String(d.text || ''), ...args)));
  log.append(line);
  while (log.children.length > 60) log.firstChild.remove();
  log.scrollTop = log.scrollHeight;
}

let toastTimer = 0;
function toast(text, kind = 'bad') {
  const t = $('#toast');
  t.textContent = text;
  t.className = kind;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3000);
}

// ---------------------------------------------------------------- narrator
// Recorded storyteller clips (assets/voice/<lang>/<id>.mp3, made by tools/make-voice.py)
// so every player hears a natural voice in their own language, whatever their
// browser has. Names live in cross-origin iframes, so the narrator never says them.
let narratorOn = lsGet('ww-narrator', '1') === '1';
// volumes live in the shared panel (assets/audio.js); an old "music off" choice carries over once
const AUD = window.F4TAudio || { music: 1, sfx: 1, voice: 1, onChange() {}, set() {}, button: () => null };
if (lsGet('ww-music', '1') === '0') {
  AUD.set('music', 0);
  lsSet('ww-music', '1');
}
const musicOn = true;
let audioCtl = null; // the volume panel, set up with the music player below
let voiceEl = null;
function stopNarration() {
  if (voiceEl) {
    voiceEl.pause();
    voiceEl = null;
  }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  if (typeof music !== 'undefined') music.duck(false);
}
// Fallback when a clip cannot load: the browser's own voice, in English unless it has Vietnamese.
function speakFallback(line) {
  if (!('speechSynthesis' in window)) return;
  try {
    const voices = speechSynthesis.getVoices();
    const vi = lang === 'vi' ? voices.find(v => /^vi/i.test(v.lang)) : null;
    const en =
      voices.find(v => /^en/i.test(v.lang) && /natural|online|google/i.test(v.name)) || voices.find(v => /^en/i.test(v.lang));
    const u = new SpeechSynthesisUtterance(vi ? line.vi : line.en);
    const voice = vi || en;
    if (voice) u.voice = voice;
    u.lang = voice ? voice.lang : 'en-US';
    u.rate = 0.92;
    u.volume = AUD.voice;
    u.onstart = () => music.duck(true);
    u.onend = u.onerror = () => music.duck(false);
    speechSynthesis.speak(u);
  } catch (err) {
    /* no voice */
  }
}
function narrate(id) {
  const line = (window.WW_NARRATION || {})[id];
  if (!line || !narratorOn || displayMode === 'MINIMIZED') return;
  stopNarration();
  const a = new Audio(`./assets/voice/${lang}/${id}.mp3`);
  voiceEl = a;
  a.volume = AUD.voice;
  a.onplay = () => music.duck(true);
  a.onended = () => {
    if (voiceEl === a) voiceEl = null;
    music.duck(false);
  };
  a.onerror = () => {
    if (voiceEl !== a) return;
    voiceEl = null;
    speakFallback(line);
  };
  const p = a.play();
  // Autoplay blocked before the first tap: stay quiet rather than fall back.
  if (p && p.catch) p.catch(err => err && err.name === 'NotAllowedError' && (voiceEl = null));
}
function renderVoiceBtn() {
  const b = $('#voice-btn');
  b.textContent = narratorOn ? '🔊' : '🔇';
  b.setAttribute('aria-pressed', String(narratorOn));
  b.title = narratorOn ? t('Narrator on (tap to mute)') : t('Narrator off (tap to turn on)');
}
// Static labels in index.html + the language button.
function renderStatic() {
  document.documentElement.lang = lang;
  document.body.classList.toggle('lang-vi', lang === 'vi');
  $('#pack h2').textContent = t('🐺 Pack chat');
  $('#side > h2').textContent = t('Log');
  $('#help-btn').title = t('How to play');
  $('#help-btn').setAttribute('aria-label', t('How to play'));
  const b = $('#lang-btn');
  b.textContent = lang === 'vi' ? 'VI' : 'EN';
  b.title = t('Language: English (tap for Tiếng Việt)');
  b.setAttribute('aria-label', b.title);
  renderVoiceBtn();
  if (typeof renderMusicBtn === 'function') renderMusicBtn();
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: 'werewolf', lang });
}
$('#lang-btn').addEventListener('click', () => {
  lang = lang === 'vi' ? 'en' : 'vi';
  try {
    localStorage.setItem('ww-lang', lang);
  } catch (err) {
    /* storage blocked */
  }
  sound.click();
  // Forget every render cache so everything is rebuilt in the new language.
  headKey = spotKey = barKey = ovKey = packKey = compoKey = recapKey = '';
  $('#log').innerHTML = '';
  logData.forEach(d => addLog(d, true));
  renderStatic();
  render();
});
$('#voice-btn').addEventListener('click', () => {
  narratorOn = !narratorOn;
  lsSet('ww-narrator', narratorOn ? '1' : '0');
  if (!narratorOn) stopNarration();
  renderVoiceBtn();
});
renderStatic();

function onPhaseChange(from, to) {
  if (from !== to && helpOpen && to !== 'LOBBY') helpOpen = false;
  switch (to) {
    case 'ROLE':
      peek = true;
      sound.start();
      narrate('start');
      break;
    case 'NIGHT':
      witchMode = '';
      sound.howl();
      narrate(S.night === 1 ? 'night1' : 'night');
      break;
    case 'DAWN':
      if (S.lastDeaths.length) {
        sound.reveal();
        narrate(S.lastDeaths.includes(me.id) ? 'dawn_dead_me' : 'dawn_dead');
      } else {
        sound.good();
        narrate('dawn_peace');
      }
      break;
    case 'DAY':
      sound.turn();
      narrate('day');
      break;
    case 'DISCUSS':
      narrate('discuss');
      break;
    case 'VOTE':
      sound.turn();
      narrate(S.revote ? 'revote' : 'vote');
      break;
    case 'DEFENSE':
      sound.turn();
      narrate('defense');
      break;
    case 'RESULT':
      if (S.foolOut) {
        sound.good();
        narrate('fool');
      } else if (S.lastOut) {
        (wolfy(S.lastOut.role) ? sound.good : sound.reveal)();
        narrate(wolfy(S.lastOut.role) ? 'hang_wolf' : S.lastOut.role ? 'hang_good' : 'hang');
      } else narrate(S.tie.length ? 'tie' : 'nohang');
      break;
    case 'HUNT':
      sound.reveal();
      narrate('hunter');
      break;
    case 'END': {
      const e = S.end;
      const mine = e && e.roles[me.id];
      if (mine && wonEnd(e, me.id)) {
        sound.win();
        confetti(120);
      } else sound.reveal();
      narrate(e ? `win_${e.winner}` : 'win_village');
      break;
    }
    default:
  }
}
let lastSpeaker = '';
let lastNext = '';
function speakerPing() {
  const talking = talkPhase() ? S.speakerId : '';
  if (talking === me.id && lastSpeaker !== me.id) sound.turn();
  lastSpeaker = talking;
  const nextId = talking ? talkProgress().nextId : '';
  if (nextId === me.id && lastNext !== `${S.game}.${S.day}.${S.phase}.${talking}`) {
    lastNext = `${S.game}.${S.day}.${S.phase}.${talking}`;
    toast(t("You're next! Get your mic ready."), 'info');
    sound.click();
  }
}

// ---------------------------------------------------------------- confetti
const CONFETTI = ['#ffcd75', '#41a6f6', '#a7f070', '#ef7d57', '#73eff7', '#b13e53'];
function confetti(n) {
  if (displayMode === 'MINIMIZED' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = el('div', 'confetti');
  for (let i = 0; i < n; i++) {
    const p = el('i');
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = CONFETTI[i % CONFETTI.length];
    p.style.setProperty('--dx', `${Math.round(Math.random() * 240 - 120)}px`);
    p.style.animationDuration = `${(1.6 + Math.random() * 1.4).toFixed(2)}s`;
    p.style.animationDelay = `${(Math.random() * 0.35).toFixed(2)}s`;
    box.append(p);
  }
  document.body.append(box);
  setTimeout(() => box.remove(), 3600);
}

// ---------------------------------------------------------------- sound (muted while minimized)
const sound = (() => {
  let ctx = null;
  const play = (freqs, dur = 0.1, type = 'square', vol = 0.04) => {
    vol *= AUD.sfx; // the Effects slider
    if (displayMode === 'MINIMIZED' || !ctx || vol <= 0) return;
    let t = ctx.currentTime;
    freqs.forEach(f => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + dur);
      t += dur * 0.85;
    });
  };
  // a rising-then-falling glide, like a far-off howl
  const howl = () => {
    if (displayMode === 'MINIMIZED' || !ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(330, t);
    o.frequency.linearRampToValueAtTime(620, t + 0.5);
    o.frequency.linearRampToValueAtTime(560, t + 1.1);
    o.frequency.linearRampToValueAtTime(300, t + 1.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.05, t + 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.7);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + 1.75);
  };
  return {
    unlock() {
      try {
        ctx = ctx || new AudioContext();
        if (ctx.state === 'suspended' && displayMode !== 'MINIMIZED') ctx.resume();
      } catch (err) {
        ctx = null;
      }
    },
    mute(on) {
      if (!ctx) return;
      if (on) ctx.suspend();
      else ctx.resume();
    },
    howl,
    start: () => play([392, 523, 659], 0.12),
    turn: () => play([660, 880], 0.1),
    click: () => play([520], 0.05, 'square', 0.03),
    tick: () => play([1200], 0.04, 'square', 0.02),
    good: () => play([523, 784, 1046], 0.12, 'triangle', 0.06),
    reveal: () => play([440, 330], 0.14, 'triangle', 0.05),
    bad: () => play([200, 150], 0.12, 'sawtooth', 0.03),
    win: () => play([523, 659, 784, 1046, 1318], 0.12, 'triangle', 0.06),
  };
})();
window.addEventListener('pointerdown', () => sound.unlock(), { once: true });
$('#help-btn').addEventListener('click', () => setHelp(!helpOpen));
$('#news-btn').addEventListener('click', () => {
  if (!window.F4TChangelog) return;
  window.F4TChangelog.open({ game: 'werewolf', lang });
  window.F4TChangelog.label($('#news-btn'), { game: 'werewolf', lang });
});
window.addEventListener('keydown', e => {
  if (e.key === 'Escape' && helpOpen) setHelp(false);
});

// ---------------------------------------------------------------- music
// CC0 tracks from OpenGameArt (see assets/music/CREDITS.md), one per phase.
// Quiet while people talk, ducked under the narrator, silent when minimized.
const music = (() => {
  const els = {};
  let cur = '';
  let unlocked = false;
  let ducked = false;
  const LEVEL = { lobby: 0.22, night: 0.3, day: 0.09, vote: 0.14, 'dawn-death': 0.28, 'dawn-peace': 0.22, 'win-village': 0.3, 'win-wolf': 0.3 };
  const level = name => (LEVEL[name] || 0.2) * (ducked ? 0.35 : 1) * AUD.music;
  function get(name) {
    if (!els[name]) {
      const a = new Audio(`./assets/music/${name}.mp3`);
      a.loop = !name.startsWith('win');
      a.preload = 'auto';
      a.volume = 0;
      els[name] = a;
    }
    return els[name];
  }
  function fade(a, to, ms, then) {
    clearInterval(a.fadeTimer);
    const from = a.volume;
    const steps = Math.max(1, Math.round(ms / 50));
    let i = 0;
    a.fadeTimer = setInterval(() => {
      i++;
      a.volume = Math.max(0, Math.min(1, from + ((to - from) * i) / steps));
      if (i >= steps) {
        clearInterval(a.fadeTimer);
        if (then) then();
      }
    }, 50);
  }
  function play(name) {
    const want = musicOn && AUD.music > 0 && unlocked && displayMode !== 'MINIMIZED' ? name : '';
    if (want === cur) {
      if (cur) fade(get(cur), level(cur), 400);
      return;
    }
    if (cur) {
      const old = get(cur);
      fade(old, 0, 900, () => old.pause());
    }
    cur = want;
    if (!want) return;
    const a = get(want);
    a.currentTime = 0;
    a.volume = 0;
    const p = a.play();
    if (p && p.catch) p.catch(() => (cur = ''));
    fade(a, level(want), 1200);
  }
  return {
    play,
    unlock() {
      unlocked = true;
    },
    duck(on) {
      ducked = on;
      if (cur) fade(get(cur), level(cur), 300);
    },
  };
})();
function musicFor() {
  switch (S.phase) {
    case 'LOBBY':
    case 'ROLE':
      return 'lobby';
    case 'NIGHT':
      return 'night';
    case 'DAWN':
      return S.lastDeaths.length ? 'dawn-death' : 'dawn-peace';
    case 'DAY':
    case 'DISCUSS':
      return 'day';
    case 'VOTE':
    case 'DEFENSE':
    case 'RESULT':
    case 'HUNT':
      return 'vote';
    case 'END':
      return S.end && S.end.winner === 'wolf' ? 'win-wolf' : 'win-village';
    default:
      return '';
  }
}
const updateMusic = () => music.play(musicFor());
audioCtl = AUD.button($('#music-btn'), { lang: () => lang, voice: true });
function renderMusicBtn() {
  if (audioCtl) audioCtl.refresh();
}
AUD.onChange(() => updateMusic());
window.addEventListener('pointerdown', () => {
  music.unlock();
  updateMusic();
});

setInterval(() => {
  ownerTick();
  updateTimer();
}, 200);

// ---------------------------------------------------------------- Free4Talk events
window.addEventListener('free4talk:me', e => {
  me = { id: String(e.detail.data.id), role: e.detail.data.role };
  if (isOwner()) loadOwner();
  render();
});

window.addEventListener('free4talk:participant-list', e => {
  participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (started && isOwner()) ownerPlayers();
  else render();
});

window.addEventListener('free4talk:display-mode', e => {
  displayMode = e.detail.data;
  sound.mute(displayMode === 'MINIMIZED');
  if (displayMode === 'MINIMIZED') stopNarration();
  render();
});

window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (isOwner()) onOwner(from, data);
  onClient(from, data);
});

window.addEventListener('free4talk:ready', () => {
  started = true;
  if (isOwner()) {
    setWatch(me.id, wantWatch);
    ownerPlayers();
  } else toOwner({ t: 'HELLO', watch: wantWatch });
  render();
});

// local dev only: a handle for automated tests
if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__ww = {
    get S() {
      return S;
    },
    O,
    get me() {
      return me;
    },
    get priv() {
      return priv;
    },
    composition,
    startGame,
    onAct,
    endNight,
    startNight,
    startVote,
    onVote,
    resolveVote,
    push,
    sendPrivAll,
    ownerTick,
    refreshLobby,
  };

render();
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '10px' } });
f4t.sendReady();

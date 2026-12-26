// Pixel Football — a Free4Talk External App. Two teams of round players on a pixel pitch,
// seen from above: run, push the ball, hold kick to shoot. Most goals when the clock runs out wins.
//
// Network (see docs/realtime-games.md): one browser, the host, runs the ball, the clock and
// the score. Every player owns their own body: they move it locally and send it to the host
// over UDP. The host bounces the ball off those bodies and broadcasts a world snapshot
// (ball + every body) 20 times a second. Each player also simulates the ball locally, so it
// reacts the moment they touch it, and eases it back toward the host's ball.
// If the host leaves, the player with the smallest id carries the match on.

const K = window.F4TKit;
const { $, el, btn, sound } = K;
const f4t = window.Free4Talk();
const ss = K.session(f4t);

const GAME_ID = 'pixel-football';
const GAME_NAME = 'Pixel Football';
const I = K.i18n(window.FOOT_I18N, 'pixel-football-lang');
const tr = (k, p) => I.tr(k, p);

// ---------------------------------------------------------------- the pitch (world pixels)
const W = 480;
const H = 280;
const X0 = 28;
const X1 = 452;
const Y0 = 36;
const Y1 = 244;
const CX = (X0 + X1) / 2;
const CY = (Y0 + Y1) / 2;
const GH = 36; // half the goal mouth
const GD = 16; // goal depth
const POSTS = [
  [X0, CY - GH],
  [X0, CY + GH],
  [X1, CY - GH],
  [X1, CY + GH],
].map(([x, y]) => ({ x, y, r: 3 }));
const PR = 8; // player radius
const BR = 5; // ball radius
const ACC = 0.2;
const ACC_K = 0.13; // slower while holding kick
const P_DAMP = 0.93;
const B_DAMP = 0.985;
const KICK = 5;
const KICK_R = PR + BR + 4;
const E_WALL = 0.5;
const E_BODY = 0.55;
const STEP = 1000 / 60;
const SLACK = 14; // px the host allows between a kicker's last known spot and the ball
// bodies stay on the pitch: never past a line, never behind a goal
const BX0 = X0 + PR;
const BX1 = X1 - PR;
const BY0 = Y0 + PR;
const BY1 = Y1 - PR;
const inBox = (x, y) => [Math.max(BX0, Math.min(BX1, x)), Math.max(BY0, Math.min(BY1, y))];
const B_MAX = 14; // fastest ball a player may report
const TEAMS = ['r', 'b'];
const TEAM = {
  r: { c: '#e43b44', d: '#8f1d2c', l: '#ff6b78', dir: 1 },
  b: { c: '#3b5dc9', d: '#1d2b6b', l: '#73eff7', dir: -1 },
};
const MAX_TEAM = 4;
const GO_MS = 3000;
const KICKOFF_MS = 2000;
const GOAL_MS = 2600;
const OPTS = { time: [120, 180, 300], goals: [3, 5, 0], golden: [1, 0] };
// kick-off spots: fraction of the way from your own goal line to the far one, and up/down
const FORM = {
  1: [[0.3, 0]],
  2: [
    [0.24, -0.24],
    [0.24, 0.24],
  ],
  3: [
    [0.12, 0],
    [0.3, -0.28],
    [0.3, 0.28],
  ],
  4: [
    [0.1, 0],
    [0.25, -0.3],
    [0.25, 0.3],
    [0.4, 0],
  ],
};

// ---------------------------------------------------------------- public state (host -> all, TCP)
let S = {
  phase: 'LOBBY', // LOBBY | PLAY | END
  host: '',
  gid: 0,
  rs: 0, // bumps on every kick-off: everyone goes back to their spot
  settings: { time: 180, goals: 5, golden: 1 },
  team: {}, // id -> 'r' | 'b' | '' (watching)
  look: {}, // id -> hat they picked (cosmetic)
  pl: [], // who plays this match
  score: { r: 0, b: 0 },
  goals: {}, // id -> goals
  log: [], // [team, scorer, own goal 0/1, assist, minute]
  goal: null, // the goal being celebrated: { t, id, own, a }
  golden: 0,
  win: '', // 'r' | 'b' | '' (draw), at the end
};
const D = { clock: 0, freeze: 0 }; // local deadlines from the latest snapshot

// ---------------------------------------------------------------- host side
let hostId = '';
const amHost = () => !!ss.me.id && hostId === ss.me.id;
const nextHost = (skip = '') =>
  ss
    .allIds()
    .filter(id => id !== skip)
    .sort()[0] || '';
const HS = {
  ball: { x: CX, y: CY, vx: 0, vy: 0 },
  bodies: {}, // id -> { x, y, vx, vy, k, at }
  touch: ['', ''], // last two players to touch the ball
  clock: 0, // ms left
  freezeUntil: 0,
  resumeAt: 0, // kick-off after a goal
  endAt: 0,
  lastKick: {},
  touchAt: 0,
  lag: {}, // id -> their one-way delay in ms, as they report it
  n: 0,
};
function push() {
  ss.broadcast({ t: 'STATE', s: S });
  applyState(S);
}
const SETTINGS_KEY = 'pixel-football-settings';
function loadSettings() {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (s && typeof s === 'object') Object.keys(OPTS).forEach(k => OPTS[k].includes(s[k]) && (S.settings[k] = s[k]));
  } catch (err) {
    /* storage blocked */
  }
}
function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(S.settings));
  } catch (err) {
    /* storage blocked */
  }
}
const teamOf = id => S.team[id] || '';
const members = (t, list = ss.allIds()) => list.filter(id => S.team[id] === t);
// new people join the smaller team, or watch when both are full
function ensureTeams() {
  const here = ss.allIds();
  const team = {};
  here.forEach(id => S.team[id] != null && (team[id] = S.team[id]));
  here.forEach(id => {
    if (team[id] != null) return;
    const nr = here.filter(x => team[x] === 'r').length;
    const nb = here.filter(x => team[x] === 'b').length;
    if (nr >= MAX_TEAM && nb >= MAX_TEAM) team[id] = '';
    else team[id] = nr <= nb && nr < MAX_TEAM ? 'r' : 'b';
  });
  S.team = team;
}
function becomeHost() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  loadSettings();
  ensureTeams();
  hostKickoff(0);
  push();
}
// the host left mid-game: carry on from the last snapshot I saw
function takeover() {
  hostId = ss.me.id;
  S = { ...S, host: ss.me.id };
  const now = Date.now();
  HS.ball = { ...ball };
  HS.bodies = {};
  Object.entries(others).forEach(([id, p]) => (HS.bodies[id] = { x: p.x, y: p.y, vx: p.vx, vy: p.vy, k: 0, at: now }));
  HS.clock = Math.max(0, D.clock - now);
  HS.freezeUntil = D.freeze;
  HS.resumeAt = S.goal ? now + 1500 : 0;
  const here = ss.allIds();
  if (S.phase === 'PLAY' && TEAMS.some(t => !S.pl.some(id => here.includes(id) && S.team[id] === t))) return endMatch();
  push();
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
const seen = new Set();
function onWho(from) {
  seen.add(from);
  if (amHost()) {
    ensureTeams();
    push();
    return;
  }
  if (from === hostId) {
    const next = nextHost(from);
    if (next === ss.me.id) takeover();
    else hostId = next;
  }
}

// everyone goes back to their spot; the ball to the middle
function spotOf(id) {
  const t = teamOf(id);
  if (!t) return null;
  const list = (S.phase === 'LOBBY' ? members(t) : S.pl.filter(x => S.team[x] === t)).slice(0, MAX_TEAM);
  const i = Math.max(0, list.indexOf(id));
  const f = FORM[Math.max(1, Math.min(4, list.length))][Math.min(i, 3)] || [0.3, 0];
  const len = X1 - X0;
  const x = t === 'r' ? X0 + len * f[0] : X1 - len * f[0];
  return { x, y: CY + f[1] * (Y1 - Y0) };
}
function hostKickoff(freezeMs) {
  S = { ...S, rs: S.rs + 1, goal: null };
  HS.ball = { x: CX, y: CY, vx: 0, vy: 0 };
  HS.touch = ['', ''];
  HS.freezeUntil = freezeMs ? Date.now() + freezeMs : 0;
  HS.resumeAt = 0;
  Object.keys(HS.bodies).forEach(id => {
    const s = spotOf(id);
    if (s) HS.bodies[id] = { ...HS.bodies[id], x: s.x, y: s.y, vx: 0, vy: 0 };
  });
}
function startMatch() {
  ensureTeams();
  const here = ss.allIds();
  const pl = here.filter(id => S.team[id] === 'r' || S.team[id] === 'b');
  if (!members('r', pl).length || !members('b', pl).length) return;
  S = { ...S, phase: 'PLAY', gid: ((Math.random() * 2 ** 31) | 0) + 1, pl, score: { r: 0, b: 0 }, goals: {}, log: [], golden: 0, win: '' };
  HS.clock = S.settings.time * 1000;
  HS.endAt = 0;
  hostKickoff(GO_MS);
  push();
}
function toLobby() {
  S = { ...S, phase: 'LOBBY', pl: [], goal: null, golden: 0, win: '' };
  ensureTeams();
  hostKickoff(0);
  push();
}
function endMatch() {
  const { r, b } = S.score;
  S = { ...S, phase: 'END', goal: null, win: r > b ? 'r' : b > r ? 'b' : '' };
  HS.freezeUntil = 0;
  push();
}
function shuffleTeams() {
  const here = ss.allIds();
  const playing = here.filter(id => S.team[id] === 'r' || S.team[id] === 'b');
  const team = { ...S.team };
  K.shuffle(playing.slice()).forEach((id, i) => (team[id] = i % 2 ? 'b' : 'r'));
  S.team = team;
  hostKickoff(0);
  push();
}

// a goal: who scored, and was it an own goal?
function scored(t) {
  const [last, before] = HS.touch;
  const lt = teamOf(last);
  const own = last && lt && lt !== t ? 1 : 0;
  const id = last || '';
  const a = !own && before && before !== last && teamOf(before) === t ? before : '';
  if (S.phase === 'PLAY') {
    const minute = Math.max(1, Math.ceil((S.settings.time * 1000 - HS.clock) / 60000));
    S = {
      ...S,
      score: { ...S.score, [t]: S.score[t] + 1 },
      goals: own || !id ? S.goals : { ...S.goals, [id]: (S.goals[id] || 0) + 1 },
      log: [...S.log, [t, id, own, a, S.golden ? 0 : minute]],
      goal: { t, id, own, a },
    };
  } else S = { ...S, goal: { t, id, own, a, practice: 1 } };
  HS.resumeAt = Date.now() + (S.phase === 'PLAY' ? GOAL_MS : 1200);
  push();
}
function hostTick(now) {
  if (S.phase === 'END') return;
  if (HS.resumeAt && now >= HS.resumeAt && S.phase === 'LOBBY') {
    // practice goal: just put the ball back
    HS.resumeAt = 0;
    HS.ball = { x: CX, y: CY, vx: 0, vy: 0 };
    HS.touch = ['', ''];
    S = { ...S, goal: null };
    push();
    return;
  }
  if (HS.resumeAt && now >= HS.resumeAt) {
    const g = S.score;
    const limit = S.settings.goals;
    if (S.phase === 'PLAY' && (S.golden || (limit && (g.r >= limit || g.b >= limit)))) return endMatch();
    hostKickoff(S.phase === 'PLAY' ? KICKOFF_MS : 0);
    push();
    return;
  }
  if (S.phase !== 'PLAY') return;
  const running = now >= HS.freezeUntil && !S.goal;
  if (running && !S.golden) {
    HS.clock -= STEP;
    if (HS.clock <= 0) {
      HS.clock = 0;
      if (S.score.r === S.score.b && S.settings.golden) {
        S = { ...S, golden: 1 };
        push();
      } else endMatch();
    }
  }
}
// one physics step of the host's ball
function hostBall(now) {
  const frozen = now < HS.freezeUntil;
  if (frozen) return;
  const b = HS.ball;
  b.vx *= B_DAMP;
  b.vy *= B_DAMP;
  b.x += b.vx;
  b.y += b.vy;
  bodiesFor(now).forEach(p => {
    if (bounce(b, p)) touched(p.id);
  });
  walls(b);
  if (!S.goal && !HS.resumeAt) {
    if (b.x < X0 - BR) scored('b');
    else if (b.x > X1 + BR) scored('r');
  }
}
function touched(id) {
  if (HS.touch[0] !== id) HS.touch = [id, HS.touch[0]];
  HS.touchAt = Date.now();
}
// where the host thinks each body is now
function bodiesFor(now) {
  const list = [];
  const here = ss.allIds();
  Object.entries(HS.bodies).forEach(([id, p]) => {
    if (id === ss.me.id || !here.includes(id) || !canPlay(id)) return;
    const age = Math.min(10, (now - p.at + (HS.lag[id] || 0)) / STEP);
    list.push({ id, x: p.x + p.vx * age, y: p.y + p.vy * age, vx: p.vx, vy: p.vy });
  });
  if (canPlay(ss.me.id)) list.push({ id: ss.me.id, x: me.x, y: me.y, vx: me.vx, vy: me.vy });
  return list;
}
function sendWorld(now) {
  const p = {};
  bodiesFor(now).forEach(q => {
    const src = q.id === ss.me.id ? me : HS.bodies[q.id];
    p[q.id] = [r1(q.x), r1(q.y), r2(q.vx), r2(q.vy), src && src.k ? 1 : 0];
  });
  const b = HS.ball;
  const msg = { t: 'W', rs: S.rs, b: [r1(b.x), r1(b.y), r2(b.vx), r2(b.vy)], p, c: Math.round(HS.clock / 100), f: Math.max(0, Math.round((HS.freezeUntil - now) / 100)) };
  const to = ss.allIds().filter(id => id !== ss.me.id);
  if (to.length) f4t.sendUdpMessage(to, msg);
  onWorld(msg, true);
}
const r1 = v => Math.round(v * 10) / 10;
const r2 = v => Math.round(v * 100) / 100;

function onLeave() {
  const here = ss.allIds();
  Object.keys(HS.bodies).forEach(id => !here.includes(id) && delete HS.bodies[id]);
  if (S.phase === 'PLAY' && TEAMS.some(t => !S.pl.some(id => here.includes(id) && S.team[id] === t))) {
    ensureTeams();
    return endMatch();
  }
  ensureTeams();
  push();
}

function onHost(from, d) {
  const now = Date.now();
  switch (d.t) {
    case 'P': {
      if ((d.rs | 0) < S.rs || !canPlay(from)) return;
      if (!Number.isFinite(+d.x) || !Number.isFinite(+d.y)) return;
      const [x, y] = inBox(+d.x, +d.y);
      HS.bodies[from] = { x, y, vx: +d.vx || 0, vy: +d.vy || 0, k: d.k ? 1 : 0, at: now };
      HS.lag[from] = Math.max(0, Math.min(150, +d.l || 0));
      break;
    }
    case 'PING':
      if (from !== ss.me.id) f4t.sendUdpMessage([from], { t: 'PONG', c: d.c });
      break;
    case 'B': {
      // a player touched the ball on their screen: take their ball, if it is believable
      if ((d.rs | 0) < S.rs || !canPlay(from) || from === ss.me.id) return;
      if (now < HS.freezeUntil || S.goal || HS.resumeAt || S.phase === 'END') return;
      const a = Array.isArray(d.b) ? d.b.map(Number) : [];
      const m = Array.isArray(d.m) ? d.m.map(Number) : [];
      if (a.length !== 4 || m.length !== 2 || ![...a, ...m].every(Number.isFinite)) return;
      const [mx, my] = inBox(m[0], m[1]);
      const nb = { x: a[0], y: a[1], vx: a[2], vy: a[3] };
      if (Math.hypot(nb.vx, nb.vy) > B_MAX) return;
      if (Math.hypot(nb.x - mx, nb.y - my) > KICK_R + 8) return;
      const hb = HS.ball;
      if (Math.hypot(nb.x - hb.x, nb.y - hb.y) > 60) return;
      // someone else touched it here a moment ago: the host's ball wins
      if (HS.touch[0] && HS.touch[0] !== from && now - HS.touchAt < 110) return;
      // their ball is as old as their delay: run it forward to now
      const lag = Math.max(0, Math.min(150, +d.l || 0));
      for (let i = Math.round(lag / STEP); i > 0; i--) {
        nb.vx *= B_DAMP;
        nb.vy *= B_DAMP;
        nb.x += nb.vx;
        nb.y += nb.vy;
        walls(nb);
      }
      HS.ball = nb;
      HS.lag[from] = lag;
      if (HS.bodies[from]) Object.assign(HS.bodies[from], { x: mx, y: my, at: now - lag });
      if (d.k) HS.lastKick[from] = now;
      touched(from);
      break;
    }
    case 'K': {
      if (!canPlay(from) || now < HS.freezeUntil) return;
      if (now - (HS.lastKick[from] || 0) < 180) return;
      const x = +d.x;
      const y = +d.y;
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const b = HS.ball;
      const dist = Math.hypot(b.x - x, b.y - y);
      if (dist > KICK_R + SLACK) return;
      HS.lastKick[from] = now;
      kickBall(b, x, y);
      touched(from);
      break;
    }
    case 'LOOK': {
      const l = d.l;
      if (!window.F4TProgress || !F4TProgress.valid(l) || (l && !F4TProgress.HATS[l])) return;
      if ((S.look || {})[from] === l) return;
      S.look = { ...(S.look || {}), [from]: l };
      push();
      break;
    }
    case 'TEAM': {
      if (S.phase === 'PLAY' && S.pl.includes(from)) return;
      let t = d.v === 'r' || d.v === 'b' ? d.v : '';
      // 'any': back from watching, into the side with fewer players
      if (d.v === 'any') {
        const nr = members('r').filter(id => id !== from).length;
        const nb = members('b').filter(id => id !== from).length;
        t = nr <= nb ? 'r' : 'b';
        if (Math.min(nr, nb) >= MAX_TEAM) return;
      }
      if (t && members(t).filter(id => id !== from).length >= MAX_TEAM) return;
      S.team = { ...S.team, [from]: t };
      if (!t) delete HS.bodies[from];
      push();
      break;
    }
    case 'BENCH': {
      // the room owner moves someone who is away to the watchers (a running match keeps them until it ends)
      const id = String(d.id || '');
      if (from !== ss.ownerId() || id === from || !ss.allIds().includes(id)) return;
      if (!(S.phase === 'PLAY' && S.pl.includes(id)) && S.team[id]) {
        S.team = { ...S.team, [id]: '' };
        delete HS.bodies[id];
        push();
      }
      ss.send(id, { t: 'BENCHED' });
      break;
    }
    case 'SET': {
      if (from !== ss.me.id || S.phase !== 'LOBBY') return;
      const s = { ...S.settings };
      Object.keys(OPTS).forEach(k => d[k] != null && OPTS[k].includes(d[k]) && (s[k] = d[k]));
      S.settings = s;
      saveSettings();
      push();
      break;
    }
    case 'SHUFFLE':
      if (from === ss.me.id && S.phase !== 'PLAY') shuffleTeams();
      break;
    case 'START':
      if (from === ss.me.id && S.phase !== 'PLAY') startMatch();
      break;
    case 'LOBBY':
      if (from === ss.me.id && S.phase !== 'LOBBY') toLobby();
      break;
    default:
  }
}
function toHost(data) {
  if (amHost()) onHost(ss.me.id, data);
  else if (hostId) ss.send(hostId, data);
}

// ---------------------------------------------------------------- physics shared by host and players
function kickBall(b, x, y) {
  const dx = b.x - x;
  const dy = b.y - y;
  const d = Math.hypot(dx, dy) || 1;
  b.vx += (dx / d) * KICK;
  b.vy += (dy / d) * KICK;
}
// the ball bounces off a moving body (bodies are not pushed by the ball)
function bounce(b, p) {
  const dx = b.x - p.x;
  const dy = b.y - p.y;
  const d = Math.hypot(dx, dy);
  const min = PR + BR;
  if (!d || d >= min) return false;
  const nx = dx / d;
  const ny = dy / d;
  const rv = (b.vx - p.vx) * nx + (b.vy - p.vy) * ny;
  if (rv < 0) {
    b.vx -= (1 + E_BODY) * rv * nx;
    b.vy -= (1 + E_BODY) * rv * ny;
  }
  let x = p.x + nx * min;
  let y = p.y + ny * min;
  // squeezed against a wall or into a corner: no room to push the ball out of the
  // body, so slide it along the wall to the nearest spot that is clear of the body
  // (otherwise a corner traps it: every push from inside sends it back into the corner)
  const lx = X0 + BR;
  const rx = X1 - BR;
  const ty = Y0 + BR;
  const by = Y1 - BR;
  if (!(b.y > CY - GH && b.y < CY + GH)) {
    const cands = [];
    if (x < lx || x > rx) {
      const wx = x < lx ? lx : rx;
      const h2 = min * min - (wx - p.x) * (wx - p.x);
      if (h2 >= 0) {
        const h = Math.sqrt(h2);
        if (p.y - h >= ty) cands.push([wx, p.y - h]);
        if (p.y + h <= by) cands.push([wx, p.y + h]);
      }
    }
    if (y < ty || y > by) {
      const wy = y < ty ? ty : by;
      const h2 = min * min - (wy - p.y) * (wy - p.y);
      if (h2 >= 0) {
        const h = Math.sqrt(h2);
        if (p.x - h >= lx) cands.push([p.x - h, wy]);
        if (p.x + h <= rx) cands.push([p.x + h, wy]);
      }
    }
    if (cands.length) {
      cands.sort((a, c) => Math.hypot(a[0] - b.x, a[1] - b.y) - Math.hypot(c[0] - b.x, c[1] - b.y));
      [x, y] = cands[0];
    }
  }
  b.x = x;
  b.y = y;
  if (x <= lx && b.vx < 0) b.vx = -b.vx * E_WALL;
  if (x >= rx && b.vx > 0) b.vx = -b.vx * E_WALL;
  if (y <= ty && b.vy < 0) b.vy = -b.vy * E_WALL;
  if (y >= by && b.vy > 0) b.vy = -b.vy * E_WALL;
  return true;
}
function bounceStatic(b, q, r) {
  const dx = b.x - q.x;
  const dy = b.y - q.y;
  const d = Math.hypot(dx, dy);
  const min = r + q.r;
  if (!d || d >= min) return false;
  const nx = dx / d;
  const ny = dy / d;
  b.x = q.x + nx * min;
  b.y = q.y + ny * min;
  const rv = b.vx * nx + b.vy * ny;
  if (rv < 0) {
    b.vx -= (1 + E_WALL) * rv * nx;
    b.vy -= (1 + E_WALL) * rv * ny;
  }
  return true;
}
function walls(b) {
  const inMouth = b.y > CY - GH && b.y < CY + GH;
  const onPitch = b.x > X0 && b.x < X1;
  if (onPitch || !inMouth) {
    if (b.y < Y0 + BR) {
      b.y = Y0 + BR;
      b.vy = -b.vy * E_WALL;
    }
    if (b.y > Y1 - BR) {
      b.y = Y1 - BR;
      b.vy = -b.vy * E_WALL;
    }
  }
  if (!inMouth) {
    if (b.x < X0 + BR) {
      b.x = X0 + BR;
      b.vx = -b.vx * E_WALL;
    }
    if (b.x > X1 - BR) {
      b.x = X1 - BR;
      b.vx = -b.vx * E_WALL;
    }
  } else if (!onPitch) {
    // inside a goal: the net
    if (b.y < CY - GH + BR) {
      b.y = CY - GH + BR;
      b.vy = -b.vy * 0.3;
    }
    if (b.y > CY + GH - BR) {
      b.y = CY + GH - BR;
      b.vy = -b.vy * 0.3;
    }
    if (b.x < X0 - GD + BR) {
      b.x = X0 - GD + BR;
      b.vx = -b.vx * 0.2;
    }
    if (b.x > X1 + GD - BR) {
      b.x = X1 + GD - BR;
      b.vx = -b.vx * 0.2;
    }
  }
  let hit = false;
  POSTS.forEach(q => (hit = bounceStatic(b, q, BR) || hit));
  return hit;
}

// ---------------------------------------------------------------- client state
const me = { x: CX - 60, y: CY, vx: 0, vy: 0, k: 0, kickReady: true };
const others = {}; // id -> { x, y, vx, vy, tx, ty, k, at }
let ball = { x: CX, y: CY, vx: 0, vy: 0 };
let ballT = null; // latest host ball { x, y, vx, vy, at }
let trustUntil = 0; // trust my own ball for a moment after I touch it
// round trip to the host, measured with pings; half of it is how far behind the host's news is
const NET = { rtt: 120, pingAt: 0, claimAt: 0 };
const lead = () => Math.min(150, NET.rtt / 2);
let lastRs = -1;
function canPlay(id) {
  if (S.phase === 'LOBBY') return !!teamOf(id);
  if (S.phase === 'PLAY') return S.pl.includes(id) && !!teamOf(id);
  return false;
}
const isWatching = () => ss.started && !canPlay(ss.me.id) && S.phase !== 'END';
function toSpot() {
  const s = spotOf(ss.me.id);
  if (s) {
    me.x = s.x;
    me.y = s.y;
  }
  me.vx = 0;
  me.vy = 0;
  ball = { x: CX, y: CY, vx: 0, vy: 0 };
  ballT = null;
  Object.values(others).forEach(p => {
    p.x = p.tx;
    p.y = p.ty;
  });
}

// ---------------------------------------------------------------- achievements + hats (this device)
const PROG = window.F4TProgress.create({
  key: 'pixel-football-me',
  lookKey: 'pixel-football-look',
  lang: () => I.lang,
  toast: m => K.toast(m, 'info'),
  rec: { g: 0, w: 0, goals: 0, best: 0, assists: 0, clean: 0, golden: 0, last: '' },
  badges: [
    { id: 'goal1', icon: '⚽', need: ['goals', 1], name: ['First goal', 'Bàn đầu tiên'], how: ['Score a goal in a match', 'Ghi 1 bàn trong trận'] },
    { id: 'g5', icon: '🎮', need: ['g', 5], name: ['Regular', 'Quen sân'], how: ['Play 5 matches', 'Chơi 5 trận'] },
    { id: 'w1', icon: '🥇', need: ['w', 1], name: ['First win', 'Trận thắng đầu'], how: ['Win a match', 'Thắng 1 trận'] },
    { id: 'assist5', icon: '🤝', need: ['assists', 5], name: ['Playmaker', 'Nhạc trưởng'], how: ['Make 5 assists', 'Kiến tạo 5 bàn'] },
    { id: 'hat3', icon: '🎯', need: ['best', 3], name: ['Hat-trick', 'Hat-trick'], how: ['Score 3 goals in one match', 'Ghi 3 bàn trong 1 trận'] },
    { id: 'clean', icon: '🧤', need: ['clean', 1], name: ['Clean sheet', 'Giữ sạch lưới'], how: ['Win without letting in a goal', 'Thắng mà không thủng lưới'] },
    { id: 'golden', icon: '⭐', need: ['golden', 1], name: ['Golden boot', 'Bàn thắng vàng'], how: ['Score a golden goal', 'Ghi bàn thắng vàng'] },
    { id: 'w10', icon: '🏆', need: ['w', 10], name: ['Champion', 'Nhà vô địch'], how: ['Win 10 matches', 'Thắng 10 trận'] },
  ],
  looks: [
    { id: 'band' },
    { id: 'cap', badge: 'goal1' },
    { id: 'party', badge: 'g5' },
    { id: 'propeller', badge: 'w1' },
    { id: 'beanie', badge: 'assist5' },
    { id: 'top', badge: 'hat3' },
    { id: 'santa', badge: 'clean' },
    { id: 'halo', badge: 'golden' },
    { id: 'crown', badge: 'w10' },
  ],
  onLook: l => toHost({ t: 'LOOK', l }),
  onChange: () => {
    keysR.lobby = '';
    keysR.over = '';
    render();
  },
  line: (r, l) => (r.g ? (l === 'vi' ? `${r.g} trận · ${r.w} thắng · ${r.goals} bàn · ${r.assists} kiến tạo` : `${r.g} played · ${r.w} won · ${r.goals} goals · ${r.assists} assists`) : ''),
});
let lookSent = 0;
function syncLook() {
  if (!hostId || !ss.me.id || (S.look || {})[ss.me.id] === PROG.look || Date.now() - lookSent < 2500) return;
  lookSent = Date.now();
  toHost({ t: 'LOOK', l: PROG.look });
}
// play / watch: remembered here, so a watcher stays a watcher when they come back
const WATCH_KEY = 'football-watch';
let wantWatch = (() => {
  try {
    return localStorage.getItem(WATCH_KEY) === '1';
  } catch (err) {
    return false;
  }
})();
let seatSent = 0;
function setWant(on, team = 'any') {
  wantWatch = on;
  try {
    localStorage.setItem(WATCH_KEY, on ? '1' : '0');
  } catch (err) {
    /* storage blocked */
  }
  seatSent = Date.now();
  toHost({ t: 'TEAM', v: on ? '' : team });
}
// the room owner can move a player who is away (but still in a team) to the watchers
const canBench = id => ss.isOwner() && id !== ss.me.id && ss.allIds().includes(id) && !!S.team[id];
function benchBtn(id) {
  const b = el('button', 'pl-bench', '👁');
  b.type = 'button';
  b.title = tr('bench.title');
  b.setAttribute('aria-label', b.title);
  b.onclick = e => {
    e.stopPropagation();
    sound.click();
    askBench(id);
  };
  return b;
}
// a mis-tap would bench someone who is playing, so ask first
function askBench(id) {
  const who = el('div', 'ask-who');
  who.append(K.nameFrame(f4t, id, { fontSize: '15px', textAlign: 'center' }));
  K.confirm({ title: tr('bench.ask'), body: who, text: tr('bench.askText'), yes: tr('bench.yes'), no: tr('bench.no'), onYes: () => toHost({ t: 'BENCH', id }) });
}
// I was moved to the watchers: remember it like my own choice (syncSeat repeats it after a match), and say so
function benched() {
  if (wantWatch) return;
  setWant(true);
  K.toast(tr('bench.you'), 'info');
}
// the host put me in a team (I just came in) but I chose to watch: say so again
function syncSeat() {
  if (!wantWatch || !hostId || !ss.me.id || !S.team[ss.me.id] || Date.now() - seatSent < 2500) return;
  if (S.phase === 'PLAY' && S.pl.includes(ss.me.id)) return;
  seatSent = Date.now();
  toHost({ t: 'TEAM', v: '' });
}
function countMatch() {
  const t = teamOf(ss.me.id);
  if (!t || !S.pl.includes(ss.me.id) || PROG.rec.last === String(S.gid)) return;
  const won = S.win === t;
  const mine = S.goals[ss.me.id] || 0;
  const against = S.score[t === 'r' ? 'b' : 'r'];
  const assists = S.log.filter(e => e[3] === ss.me.id).length;
  const golden = S.log.some(e => e[1] === ss.me.id && !e[2] && !e[4]) ? 1 : 0;
  PROG.set({
    last: String(S.gid),
    g: PROG.rec.g + 1,
    w: PROG.rec.w + (won ? 1 : 0),
    goals: PROG.rec.goals + mine,
    best: Math.max(PROG.rec.best, mine),
    assists: PROG.rec.assists + assists,
    clean: PROG.rec.clean + (won && !against ? 1 : 0),
    golden: PROG.rec.golden + golden,
  }, true);
}

let prev = { phase: '', rs: -1, goalKey: '', golden: 0, host: '', team: null };
function applyState(s) {
  if (!s || typeof s !== 'object' || !s.settings) return;
  S = s;
  const myT = teamOf(ss.me.id);
  if (S.rs !== prev.rs) toSpot();
  else if (myT !== prev.team && myT) {
    // I just joined a team: start from my spot
    const sp = spotOf(ss.me.id);
    if (sp) Object.assign(me, { x: sp.x, y: sp.y, vx: 0, vy: 0 });
  }
  const gk = S.goal ? `${S.rs}|${S.goal.t}|${S.goal.id}` : '';
  if (gk && gk !== prev.goalKey) {
    const mine = teamOf(ss.me.id) === S.goal.t;
    if (!S.goal.practice) {
      crowd(0.6);
      sound.tone(mine || !teamOf(ss.me.id) ? [523, 659, 784, 1046] : [392, 330, 262], 0.14, 'triangle', 0.06);
      if (S.goal.id === ss.me.id && !S.goal.own) K.confetti(50);
    } else sound.tone([660, 880], 0.08, 'triangle', 0.04);
  }
  if (S.phase === 'PLAY' && prev.phase !== 'PLAY') {
    whistle(1);
    PROG.clearFresh();
  }
  if (S.golden && !prev.golden && S.phase === 'PLAY') {
    whistle(2);
    K.toast(tr('toast.golden'), 'info');
  }
  if (S.phase === 'END' && prev.phase === 'PLAY') {
    whistle(3);
    countMatch();
    const t = teamOf(ss.me.id);
    if (t && S.pl.includes(ss.me.id) && S.win === t) {
      sound.win();
      K.confetti(90);
    } else if (S.win) crowd(0.4);
  }
  if (prev.host && S.host !== prev.host && S.phase === 'PLAY') K.toast(tr(S.host === ss.me.id ? 'toast.youHost' : 'toast.newHost'), 'info');
  prev = { phase: S.phase, rs: S.rs, goalKey: gk, golden: S.golden, host: S.host, team: myT };
  syncLook();
  syncSeat();
  render();
}
function onClient(from, d) {
  if (d.t === 'STATE') {
    if (!d.s || (from !== hostId && from !== d.s.host && from !== ss.me.id)) return;
    hostId = d.s.host || from;
    applyState(d.s);
  } else if (d.t === 'BENCHED' && (from === hostId || from === ss.me.id)) benched();
}
function onWorld(d, local = false) {
  if (!d || (d.rs | 0) < S.rs) return;
  const now = Date.now();
  if (d.c != null) D.clock = now + d.c * 100;
  D.freeze = d.f ? now + d.f * 100 : 0;
  if (!local && Array.isArray(d.b)) ballT = { x: +d.b[0], y: +d.b[1], vx: +d.b[2], vy: +d.b[3], at: now };
  const seenIds = new Set();
  Object.entries(d.p || {}).forEach(([id, a]) => {
    if (id === ss.me.id || !Array.isArray(a)) return;
    seenIds.add(id);
    let p = others[id];
    if (!p) p = others[id] = { x: +a[0], y: +a[1], vx: 0, vy: 0, tx: +a[0], ty: +a[1], k: 0, at: now };
    p.tx = +a[0];
    p.ty = +a[1];
    p.vx = +a[2];
    p.vy = +a[3];
    p.k = a[4] ? 1 : 0;
    p.at = now;
  });
  Object.keys(others).forEach(id => !seenIds.has(id) && delete others[id]);
}

// ---------------------------------------------------------------- input
const held = new Set();
const KEYMAP = { ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd', ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r' };
const KICK_KEYS = ['Space', 'KeyX', 'KeyJ', 'KeyK', 'Enter', 'NumpadEnter'];
let kickHeld = false;
let kickBtn = false;
let joy = null;
window.addEventListener('keydown', e => {
  if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
  const k = KEYMAP[e.code];
  if (k) {
    e.preventDefault();
    held.add(k);
    return;
  }
  if (e.key === 'Escape') {
    if (helpOpen) setHelp(false);
    return;
  }
  if (KICK_KEYS.includes(e.code) && !(e.target && e.target.tagName === 'BUTTON' && e.target.id !== 'b-kick')) {
    e.preventDefault();
    kickHeld = true;
  }
});
window.addEventListener('keyup', e => {
  const k = KEYMAP[e.code];
  if (k) held.delete(k);
  if (KICK_KEYS.includes(e.code)) kickHeld = false;
});
window.addEventListener('blur', () => {
  held.clear();
  kickHeld = false;
  kickBtn = false;
  endJoy();
});
const view = $('#view');
const joyEl = $('#joy');
view.addEventListener('pointerdown', e => {
  if (joy || !canPlay(ss.me.id)) return;
  view.focus();
  joy = { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY };
  try {
    view.setPointerCapture(e.pointerId);
  } catch (err) {
    /* fine */
  }
  const r = $('#arena').getBoundingClientRect();
  joyEl.style.left = `${e.clientX - r.left}px`;
  joyEl.style.top = `${e.clientY - r.top}px`;
  joyEl.hidden = false;
  joyEl.firstChild.style.transform = 'translate(-50%, -50%)';
});
view.addEventListener('pointermove', e => {
  if (!joy || e.pointerId !== joy.id) return;
  joy.x = e.clientX;
  joy.y = e.clientY;
  const v = joyVec();
  joyEl.firstChild.style.transform = `translate(calc(-50% + ${v.x * 34}px), calc(-50% + ${v.y * 34}px))`;
});
function endJoy() {
  joy = null;
  joyEl.hidden = true;
}
view.addEventListener('pointerup', e => joy && e.pointerId === joy.id && endJoy());
view.addEventListener('pointercancel', e => joy && e.pointerId === joy.id && endJoy());
view.addEventListener('contextmenu', e => e.preventDefault());
function joyVec() {
  if (!joy) return { x: 0, y: 0 };
  const dx = joy.x - joy.ox;
  const dy = joy.y - joy.oy;
  const d = Math.hypot(dx, dy);
  if (d < 6) return { x: 0, y: 0 };
  const k = Math.min(1, d / 40) / d;
  return { x: dx * k, y: dy * k };
}
function inputVec() {
  let x = (held.has('r') ? 1 : 0) - (held.has('l') ? 1 : 0);
  let y = (held.has('d') ? 1 : 0) - (held.has('u') ? 1 : 0);
  if (!x && !y) return joyVec();
  const d = Math.hypot(x, y);
  return { x: x / d, y: y / d };
}
const kb = $('#b-kick');
kb.addEventListener('pointerdown', e => {
  e.preventDefault();
  e.stopPropagation();
  kickBtn = true;
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => kb.addEventListener(ev, () => (kickBtn = false)));

// ---------------------------------------------------------------- the fixed-step loop (60 per second)
let acc = 0;
let lastTick = performance.now();
let nStep = 0;
let lastSent = 0;
let sentKey = '';
function loop() {
  const t = performance.now();
  acc = Math.min(acc + (t - lastTick), STEP * 6);
  lastTick = t;
  while (acc >= STEP) {
    simStep();
    acc -= STEP;
  }
}
setInterval(loop, 8);
// browsers slow timers in a hidden tab to once a second; a worker's timer is not slowed, so a
// host who switches tabs keeps the match running smoothly for everyone
try {
  const tick = new Worker(URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},8)'], { type: 'text/javascript' })));
  tick.onmessage = loop;
} catch (err) {
  /* no workers here: the timer above still runs */
}
function simStep() {
  if (!ss.started) return;
  nStep++;
  const now = Date.now();
  const frozen = now < D.freeze || (S.phase === 'PLAY' && amHost() && now < HS.freezeUntil);
  const playing = canPlay(ss.me.id) && S.phase !== 'END';
  // my body
  const kick = kickHeld || kickBtn;
  if (playing && !frozen) {
    const v = inputVec();
    const a = kick ? ACC_K : ACC;
    me.vx = (me.vx + v.x * a) * P_DAMP;
    me.vy = (me.vy + v.y * a) * P_DAMP;
  } else {
    me.vx *= 0.7;
    me.vy *= 0.7;
  }
  me.x += me.vx;
  me.y += me.vy;
  [me.x, me.y] = inBox(me.x, me.y);
  if (me.x === BX0 || me.x === BX1) me.vx = 0;
  if (me.y === BY0 || me.y === BY1) me.vy = 0;
  me.k = playing && kick ? 1 : 0;
  if (!kick) me.kickReady = true;
  // others glide toward where they should be by now
  Object.values(others).forEach(p => {
    const age = Math.min(10, (now - p.at + lead()) / STEP);
    const [tx, ty] = inBox(p.tx + p.vx * age, p.ty + p.vy * age);
    if (Math.hypot(tx - p.x, ty - p.y) > 40) {
      p.x = tx;
      p.y = ty;
    } else {
      p.x += (tx - p.x) * 0.35;
      p.y += (ty - p.y) * 0.35;
    }
  });
  // bump into other players and posts
  if (playing) {
    Object.entries(others).forEach(([id, p]) => {
      if (!canPlay(id)) return;
      const dx = me.x - p.x;
      const dy = me.y - p.y;
      const d = Math.hypot(dx, dy);
      if (!d || d >= PR * 2) return;
      const nx = dx / d;
      const ny = dy / d;
      me.x = p.x + nx * PR * 2;
      me.y = p.y + ny * PR * 2;
      const rv = (me.vx - p.vx) * nx + (me.vy - p.vy) * ny;
      if (rv < 0) {
        me.vx -= rv * nx * 0.75;
        me.vy -= rv * ny * 0.75;
      }
    });
    POSTS.forEach(q => bounceStatic(me, q, PR));
    [me.x, me.y] = inBox(me.x, me.y);
  }
  // the ball
  if (amHost()) {
    hostTick(now);
    if (playing && kick && me.kickReady && !frozen && Math.hypot(HS.ball.x - me.x, HS.ball.y - me.y) <= KICK_R) {
      kickBall(HS.ball, me.x, me.y);
      touched(ss.me.id);
      me.kickReady = false;
      kickFx();
    }
    hostBall(now);
    ball = HS.ball;
    if (nStep % 2 === 0) sendWorld(now);
  } else {
    clientBall(now, frozen, playing, kick);
    netSend(now);
  }
}
function clientBall(now, frozen, playing, kick) {
  const b = ball;
  if (!frozen) {
    b.vx *= B_DAMP;
    b.vy *= B_DAMP;
    b.x += b.vx;
    b.y += b.vy;
    Object.entries(others).forEach(([id, p]) => canPlay(id) && bounce(b, p));
    let hit = playing && bounce(b, me);
    let kicked = false;
    if (playing && kick && me.kickReady && Math.hypot(b.x - me.x, b.y - me.y) <= KICK_R) {
      kickBall(b, me.x, me.y);
      me.kickReady = false;
      hit = kicked = true;
      kickFx();
    }
    walls(b);
    if (hit) {
      trustUntil = now + Math.min(600, Math.max(kicked ? 320 : 180, NET.rtt + (kicked ? 160 : 100)));
      if (kicked || now - NET.claimAt >= 40) claimBall(now, kicked);
      // the reliable path, in case the UDP report is lost
      if (kicked) toHost({ t: 'K', x: r1(me.x), y: r1(me.y) });
    }
  }
  // ease toward the host's ball
  if (ballT) {
    const age = (now - ballT.at + lead()) / STEP + 1;
    const f = (1 - Math.pow(B_DAMP, age)) / (1 - B_DAMP);
    const tx = ballT.x + ballT.vx * f;
    const ty = ballT.y + ballT.vy * f;
    const err = Math.hypot(tx - b.x, ty - b.y);
    if (err > 48 || frozen) {
      b.x = frozen ? ballT.x : tx;
      b.y = frozen ? ballT.y : ty;
      b.vx = ballT.vx;
      b.vy = ballT.vy;
    } else if (now > trustUntil) {
      const k = err > 12 ? 0.25 : 0.1;
      b.x += (tx - b.x) * k;
      b.y += (ty - b.y) * k;
      b.vx += (ballT.vx - b.vx) * k;
      b.vy += (ballT.vy - b.vy) * k;
    }
  }
}
function netSend(now) {
  if (!canPlay(ss.me.id) || !hostId) return;
  const key = `${r1(me.x)},${r1(me.y)},${me.k}`;
  const moving = key !== sentKey;
  if (now - NET.pingAt > 2000) {
    NET.pingAt = now;
    f4t.sendUdpMessage([hostId], { t: 'PING', c: Math.round(performance.now()) });
  }
  if (now - lastSent < (moving ? 33 : 250)) return;
  lastSent = now;
  sentKey = key;
  f4t.sendUdpMessage([hostId], { t: 'P', rs: S.rs, x: r1(me.x), y: r1(me.y), vx: r2(me.vx), vy: r2(me.vy), k: me.k, l: Math.round(lead()) });
}
// I touched the ball on my screen: tell the host where it went
function claimBall(now, kicked) {
  if (!hostId || amHost()) return;
  NET.claimAt = now;
  const b = ball;
  f4t.sendUdpMessage([hostId], { t: 'B', rs: S.rs, b: [r1(b.x), r1(b.y), r2(b.vx), r2(b.vy)], m: [r1(me.x), r1(me.y)], l: Math.round(lead()), k: kicked ? 1 : 0 });
}
function kickFx() {
  sound.tone([150, 95], 0.06, 'square', 0.07);
}

// ---------------------------------------------------------------- drawing (a small pixel canvas, scaled up)
const g = view.getContext('2d');
const off = document.createElement('canvas');
off.width = W;
off.height = H;
const o = off.getContext('2d');
let dpr = 1;
let sc = 2;
let ox = 0;
let oy = 0;
// performance: the canvas never holds more than PERF.budget pixels (CSS scales it up,
// pixelated), and a machine that cannot keep up (frames over 24 ms for 2 seconds) switches to
// a smaller canvas and draws every other frame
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
  // skip every other frame only while frames come fast (a 30 Hz screen draws them all)
  return !PERF.slow || PERF.ema > 26 || PERF.odd;
}
function resize() {
  dpr = Math.min(PERF.cap, window.devicePixelRatio || 1);
  const area = Math.max(1, view.clientWidth * view.clientHeight);
  if (area * dpr * dpr > PERF.budget) dpr = Math.sqrt(PERF.budget / area);
  const w = Math.max(1, Math.round(view.clientWidth * dpr));
  const h = Math.max(1, Math.round(view.clientHeight * dpr));
  if (view.width !== w || view.height !== h) {
    view.width = w;
    view.height = h;
  }
  sc = Math.min(w / W, h / H);
  if (sc >= 2) sc = Math.floor(sc * 2) / 2;
  ox = Math.floor((w - W * sc) / 2);
  oy = Math.floor((h - H * sc) / 2);
}
new ResizeObserver(resize).observe(view);
const stageEl = $('#stage');
new ResizeObserver(() => {
  const r = stageEl.getBoundingClientRect();
  const wide = r.width / Math.max(1, r.height) > (W / H) * 1.15;
  stageEl.classList.toggle('wide', wide);
  stageEl.classList.toggle('tall', !wide);
}).observe(stageEl);

// the pitch never changes: draw it once
const pitch = document.createElement('canvas');
pitch.width = W;
pitch.height = H;
(function drawPitch() {
  const p = pitch.getContext('2d');
  p.fillStyle = '#1f5f3c';
  p.fillRect(0, 0, W, H);
  // crowd-ish border dots
  for (let i = 0; i < 900; i++) {
    const x = Math.random() * W;
    const y = Math.random() < 0.5 ? Math.random() * (Y0 - 18) : Y1 + 18 + Math.random() * (H - Y1 - 18);
    p.fillStyle = ['#ffcd75', '#f4f4f4', '#e43b44', '#3b5dc9', '#38b764', '#94b0c2'][(Math.random() * 6) | 0];
    p.globalAlpha = 0.25;
    p.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  p.globalAlpha = 1;
  const n = 12;
  for (let i = 0; i < n; i++) {
    p.fillStyle = i % 2 ? '#2f8a4c' : '#38a058';
    p.fillRect(Math.round(X0 + ((X1 - X0) / n) * i), Y0, Math.ceil((X1 - X0) / n) + 1, Y1 - Y0);
  }
  p.strokeStyle = '#e8f5e8';
  p.lineWidth = 2;
  p.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
  p.beginPath();
  p.moveTo(CX, Y0);
  p.lineTo(CX, Y1);
  p.stroke();
  p.beginPath();
  p.arc(CX, CY, 34, 0, Math.PI * 2);
  p.stroke();
  p.fillStyle = '#e8f5e8';
  p.fillRect(CX - 2, CY - 2, 4, 4);
  p.strokeRect(X0, CY - 62, 46, 124);
  p.strokeRect(X1 - 46, CY - 62, 46, 124);
  p.strokeRect(X0, CY - 34, 16, 68);
  p.strokeRect(X1 - 16, CY - 34, 16, 68);
  [
    [X0 - GD, TEAM.r.l],
    [X1, TEAM.b.l],
  ].forEach(([gx, col]) => {
    p.fillStyle = 'rgba(16,18,30,0.55)';
    p.fillRect(gx, CY - GH, GD, GH * 2);
    p.fillStyle = 'rgba(244,244,244,0.35)';
    for (let y = CY - GH; y < CY + GH; y += 4) p.fillRect(gx, y, GD, 1);
    for (let x = gx; x < gx + GD; x += 4) p.fillRect(x, CY - GH, 1, GH * 2);
    p.fillStyle = col;
    p.fillRect(gx, CY - GH - 1, GD, 2);
    p.fillRect(gx, CY + GH - 1, GD, 2);
  });
})();
function circle(x, y, r, fill, line, lw = 2) {
  o.beginPath();
  o.arc(Math.round(x), Math.round(y), r, 0, Math.PI * 2);
  if (fill) {
    o.fillStyle = fill;
    o.fill();
  }
  if (line) {
    o.lineWidth = lw;
    o.strokeStyle = line;
    o.stroke();
  }
}
const shownTags = new Map();
// one player's bad data must never stop the whole picture (crowded rooms): skip just that drawing, warn once
let drawErr = false;
function safely(ctx, fn) {
  const m = ctx.getTransform();
  try {
    fn();
  } catch (err) {
    ctx.setTransform(m);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([]);
    if (!drawErr) {
      drawErr = true;
      console.warn('draw skipped', err);
    }
  }
}
function draw(t) {
  requestAnimationFrame(draw);
  if (!view.width || !perfFrame(t)) return;
  const now = Date.now();
  o.drawImage(pitch, 0, 0);
  POSTS.forEach(q => circle(q.x, q.y, q.r, '#f4f4f4', '#1a1c2c', 1));
  shownTags.clear();
  const hats = [];
  const bodies = [];
  Object.entries(others).forEach(([id, p]) => canPlay(id) && bodies.push({ id, x: p.x, y: p.y, k: p.k }));
  if (canPlay(ss.me.id)) bodies.push({ id: ss.me.id, x: me.x, y: me.y, k: me.k });
  // shadows
  o.fillStyle = 'rgba(0,0,0,0.25)';
  [...bodies.map(b => ({ x: b.x, y: b.y, r: PR })), { x: ball.x, y: ball.y, r: BR }].forEach(q => {
    o.beginPath();
    o.ellipse(Math.round(q.x + 2), Math.round(q.y + 3), q.r, q.r * 0.6, 0, 0, Math.PI * 2);
    o.fill();
  });
  bodies.forEach(b => safely(o, () => {
    const T = TEAM[teamOf(b.id)] || TEAM.r;
    circle(b.x, b.y, PR, T.c, b.k ? '#f4f4f4' : '#1a1c2c');
    // a small stripe so the team reads even at a glance
    o.fillStyle = T.d;
    o.fillRect(Math.round(b.x) - 5, Math.round(b.y) + 2, 10, 2);
    const look = (S.look || {})[b.id];
    if (look) hats.push([look, b.x, b.y]);
    if (b.id === ss.me.id) {
      circle(b.x, b.y, PR + 3, null, '#ffcd75', 2);
      const bob = Math.round(Math.sin(t / 180) * 1.5);
      o.fillStyle = '#ffcd75';
      o.beginPath();
      o.moveTo(b.x - 4, b.y - 19 + bob);
      o.lineTo(b.x + 4, b.y - 19 + bob);
      o.lineTo(b.x, b.y - 14 + bob);
      o.fill();
    }
    shownTags.set(b.id, { x: b.x, y: b.y - PR - (b.id === ss.me.id ? 13 : 3) });
  }));
  circle(ball.x, ball.y, BR, '#f4f4f4', '#1a1c2c', 1.5);
  o.fillStyle = '#1a1c2c';
  o.fillRect(Math.round(ball.x) - 1, Math.round(ball.y) - 1, 2, 2);
  // a little arrow where the ball is, when it is near the kicker
  if (canPlay(ss.me.id) && Math.hypot(ball.x - me.x, ball.y - me.y) <= KICK_R + 2) circle(ball.x, ball.y, BR + 3, null, me.k ? '#f4f4f4' : 'rgba(244,244,244,0.45)', 1);
  if (now < D.freeze && S.phase === 'PLAY') {
    o.strokeStyle = 'rgba(255,205,117,0.7)';
    o.lineWidth = 1;
    o.beginPath();
    o.arc(CX, CY, 34, 0, Math.PI * 2);
    o.stroke();
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#1a3d2a';
  g.fillRect(0, 0, view.width, view.height);
  g.drawImage(off, ox, oy, W * sc, H * sc);
  // hats go on at screen resolution, so they stay crisp and a bit bigger than the pitch pixels
  const hp = Math.max(1, Math.round(sc * 1.25));
  hats.forEach(([look, x, y]) => safely(g, () => window.F4TProgress.drawHat(g, look, ox + x * sc, oy + (y - 2) * sc, hp)));
  placeTags();
}

// name tags: Free4Talk name iframes moved over the canvas
const tags = new Map();
function tagFor(id) {
  if (tags.has(id)) return tags.get(id);
  const f = K.nameFrame(f4t, id, { fontSize: '11px', color: '#f4f4f4', textAlign: 'center', textShadow: '1px 1px 0 #1a1c2c, -1px 1px 0 #1a1c2c, 1px -1px 0 #1a1c2c, -1px -1px 0 #1a1c2c' });
  f.classList.add('tag');
  $('#tags').append(f);
  tags.set(id, f);
  return f;
}
function placeTags() {
  shownTags.forEach((_, id) => tagFor(id));
  tags.forEach((f, id) => {
    const s = shownTags.get(id);
    if (!s) {
      if (f.style.visibility !== 'hidden') f.style.visibility = 'hidden';
      return;
    }
    if (f.style.visibility !== 'visible') f.style.visibility = 'visible';
    const x = (ox + s.x * sc) / dpr;
    const y = (oy + s.y * sc) / dpr;
    const tf = `translate(${Math.round(x - 70)}px, ${Math.round(y - 17)}px)`;
    if (f.style.transform !== tf) f.style.transform = tf;
  });
}

// ---------------------------------------------------------------- sound helpers
function whistle(n) {
  const seq = [];
  for (let i = 0; i < n; i++) seq.push(2100, 2300);
  sound.tone(seq, 0.07, 'sine', 0.045);
}
function crowd(len) {
  // a quick swelling "roar": noise through the kit's tone is not possible, so a chord does
  sound.tone([196, 247, 294, 392], len / 4, 'sawtooth', 0.02);
}

// ---------------------------------------------------------------- DOM pictures
const urls = {};
function dotImg(t, look = '') {
  const key = `${t || 'w'}|${look}`;
  if (!urls[key]) {
    const c = document.createElement('canvas');
    c.width = 20;
    c.height = 20;
    const cg = c.getContext('2d');
    const T = TEAM[t] || { c: '#94b0c2', d: '#566c86' };
    cg.fillStyle = '#1a1c2c';
    cg.beginPath();
    cg.arc(10, 10, 9, 0, Math.PI * 2);
    cg.fill();
    cg.fillStyle = T.c;
    cg.beginPath();
    cg.arc(10, 10, 7, 0, Math.PI * 2);
    cg.fill();
    cg.fillStyle = T.d;
    cg.fillRect(5, 12, 10, 2);
    if (look) window.F4TProgress.drawHat(cg, look, 10, 8, 1);
    urls[key] = c.toDataURL();
  }
  const img = el('img', 'blob');
  img.src = urls[key];
  img.alt = '';
  img.draggable = false;
  return img;
}
function who(id, size = '14px', extra = {}) {
  const s = el('span', 'who');
  s.append(dotImg(teamOf(id), (S.look || {})[id] || ''), K.nameFrame(f4t, id, { fontSize: size, ...extra }));
  return s;
}
const teamName = t => tr(`team.${t}`);

// ---------------------------------------------------------------- render (DOM)
const keysR = { head: '', side: '', lobby: '', hud: '', banner: '', over: '' };
let helpOpen = false;
let lobbyOpen = true;
let showSet = false;

function render() {
  document.body.classList.toggle('mini', ss.displayMode === 'MINIMIZED');
  document.body.dataset.phase = S.phase;
  renderHead();
  renderSide();
  renderLobby();
  renderHud();
  renderBanner();
  renderOverlay();
  updateTimer();
}
function renderHead() {
  const k = [I.lang, S.phase, S.score.r, S.score.b, S.golden, isWatching()].join('|');
  if (k === keysR.head) return;
  keysR.head = k;
  let txt = tr(`phase.${S.phase}`);
  let cls = '';
  if (S.phase === 'PLAY') {
    txt = S.golden ? tr('head.golden') : isWatching() ? tr('role.watch') : tr('phase.PLAY');
    cls = S.golden ? 'out' : isWatching() ? 'watch' : '';
  }
  $('#phase').replaceChildren(el('b', cls, txt));
  const h = $('#headline');
  h.replaceChildren();
  if (S.phase === 'LOBBY') {
    h.append(el('span', 'title', 'PIXEL FOOTBALL'));
    return;
  }
  const sb = el('div', 'scorebar');
  sb.append(el('span', 'sb-t r', teamName('r')), el('b', 'sb-n r num', String(S.score.r)), el('i', null, '–'), el('b', 'sb-n b num', String(S.score.b)), el('span', 'sb-t b', teamName('b')));
  h.append(sb);
}
function renderSide() {
  const here = ss.allIds();
  const list = S.phase === 'LOBBY' ? here : S.pl;
  const k = [I.lang, ss.started, S.phase, list.join(','), JSON.stringify(S.team), JSON.stringify(S.look), here.join(','), ss.isOwner()].join('|');
  // goals are written into the rows (updateGoals), so a goal never reloads the name frames
  if (k === keysR.side) return updateGoals();
  keysR.side = k;
  const box = $('#board');
  box.replaceChildren();
  TEAMS.forEach(t => {
    const sec = el('div', `side-team ${t}`);
    sec.append(el('p', 'st-h', teamName(t)));
    list
      .filter(id => S.team[id] === t)
      .forEach(id => {
        const gone = !here.includes(id);
        const r = el('div', `pl${id === ss.me.id ? ' me' : ''}${gone ? ' dead' : ''}`);
        r.dataset.id = id;
        r.append(dotImg(t, (S.look || {})[id] || ''));
        const nm = el('span', 'pl-name');
        nm.append(K.nameFrame(f4t, id, { fontSize: '13px' }));
        r.append(nm);
        r.append(el('span', 'gl num'));
        if (canBench(id)) r.append(benchBtn(id));
        sec.append(r);
      });
    box.append(sec);
  });
  const watch = here.filter(id => !list.includes(id) || !S.team[id]).length;
  if (watch) {
    const p = el('p', 'muted small');
    p.append(K.digits(tr('side.watching', { n: watch })));
    box.append(p);
  }
  // came in during a match, or watching: the choice for the next match is here
  if (ss.started && S.phase !== 'LOBBY' && !S.pl.includes(ss.me.id)) {
    const next = !!S.team[ss.me.id];
    box.append(el('p', 'muted small late', tr(next ? 'watch.late' : 'watch.note')));
    box.append(btn(next ? 'ghost small' : 'go small', tr(next ? 'lobby.watch' : 'watch.play'), () => setWant(next)));
  }
  updateGoals();
}
function updateGoals() {
  document.querySelectorAll('#board .pl[data-id]').forEach(r => {
    const g = r.querySelector('.gl');
    const n = S.goals[r.dataset.id] || 0;
    g.hidden = !n;
    const v = `⚽${n}`;
    if (g.textContent !== v) g.textContent = v;
  });
}
function renderLobby() {
  const box = $('#lobbybox');
  const show = S.phase === 'LOBBY' && ss.started;
  const k = [I.lang, show, lobbyOpen, showSet, JSON.stringify(S.team), JSON.stringify(S.look), JSON.stringify(S.settings), ss.allIds().join(','), amHost(), PROG.key()].join('|');
  if (k === keysR.lobby) return;
  keysR.lobby = k;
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
  top.append(el('h1', null, 'PIXEL FOOTBALL'));
  const hide = el('button', 'lb-hide', '▴');
  hide.type = 'button';
  hide.title = tr('lobby.hide');
  hide.onclick = () => {
    lobbyOpen = false;
    renderLobby();
  };
  top.append(hide);
  box.append(top, el('p', 'lead', tr('lobby.sub')));
  const here = ss.allIds();
  const cols = el('div', 'teams');
  TEAMS.forEach(t => {
    const c = el('div', `tcol ${t}`);
    const list = members(t);
    const head = el('p', 'tc-h');
    head.append(el('b', null, teamName(t)), el('span', 'num', `${list.length}/${MAX_TEAM}`));
    c.append(head);
    list.forEach(id => c.append(who(id, '13px')));
    const mine = S.team[ss.me.id] === t;
    c.append(btn(mine ? 'ghost small' : 'go small', mine ? tr('lobby.inTeam') : tr('lobby.join'), () => setWant(false, t), mine || list.length >= MAX_TEAM));
    cols.append(c);
  });
  box.append(cols);
  const watchers = here.filter(id => !S.team[id]);
  const wl = el('div', 'watchers');
  wl.append(el('span', 'muted small', tr('lobby.watchers', { n: watchers.length })));
  if (S.team[ss.me.id]) wl.append(btn('ghost small', tr('lobby.watch'), () => setWant(true)));
  box.append(wl, PROG.panel());
  const sb = el('button', 'lb-set', `${showSet ? '▴' : '▾'} ${tr('lobby.settings')}`);
  sb.type = 'button';
  sb.onclick = () => {
    showSet = !showSet;
    renderLobby();
  };
  box.append(sb);
  if (showSet) box.append(settingsGrid());
  const ready = members('r').length > 0 && members('b').length > 0;
  if (amHost()) {
    const row = el('div', 'row');
    row.append(btn('ghost', tr('btn.shuffle'), () => toHost({ t: 'SHUFFLE' })), btn('go big', tr('btn.start'), () => toHost({ t: 'START' }), !ready));
    box.append(row);
    if (!ready) box.append(el('p', 'muted small', tr('lobby.need')));
  } else box.append(el('p', 'muted wait', tr('lobby.waitHost')));
  box.append(el('p', 'muted small', tr('lobby.practice')));
}
const SETTING_FIELDS = [
  ['time', v => tr('fmt.min', { n: v / 60 })],
  ['goals', v => (v ? String(v) : tr('opt.none'))],
  ['golden', v => tr(v ? 'opt.on' : 'opt.off')],
];
function settingsGrid() {
  const grid = el('div', 'settings');
  SETTING_FIELDS.forEach(([key, fmt]) => {
    const row = el('div', 'set');
    row.append(el('span', 'set-k', tr(`set.${key}`)));
    if (amHost()) {
      const opts = el('div', 'opts');
      OPTS[key].forEach(v => {
        const b = el('button', `opt${S.settings[key] === v ? ' on' : ''}`);
        b.append(K.digits(fmt(v)));
        b.type = 'button';
        b.onclick = () => {
          sound.click();
          toHost({ t: 'SET', [key]: v });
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
  return grid;
}
function renderHud() {
  const can = canPlay(ss.me.id) && S.phase !== 'END';
  const k = [I.lang, can].join('|');
  if (k === keysR.hud) return;
  keysR.hud = k;
  kb.hidden = !can;
  kb.querySelector('b').textContent = tr('act.kick');
}
function renderBanner() {
  const box = $('#banner');
  const g = S.goal;
  const show = !!g && S.phase !== 'END';
  const k = [I.lang, show, g && JSON.stringify(g), S.rs].join('|');
  if (k === keysR.banner) return;
  keysR.banner = k;
  box.hidden = !show;
  box.replaceChildren();
  if (!show) return;
  box.className = g.t;
  box.append(el('div', 'bn-goal', tr(g.practice ? 'goal.practice' : 'goal.title')));
  if (g.id) {
    const line = el('div', 'bn-line');
    line.append(who(g.id, '15px'), el('span', null, tr(g.own ? 'goal.own' : 'goal.by')));
    box.append(line);
    if (g.a) {
      const al = el('div', 'bn-line small');
      al.append(el('span', null, tr('goal.assist')), who(g.a, '13px'));
      box.append(al);
    }
  }
}

// ---------------------------------------------------------------- overlay: end + help
function setHelp(on) {
  helpOpen = on;
  keysR.over = '';
  renderOverlay();
}
function renderOverlay() {
  const ov = $('#overlay');
  const show = helpOpen || S.phase === 'END';
  const k = [I.lang, helpOpen, S.phase, S.gid, JSON.stringify(S.score), ss.allIds().join(','), amHost()].join('|');
  if (k === keysR.over) return;
  keysR.over = k;
  ov.hidden = !show;
  ov.replaceChildren();
  if (!show) return;
  const card = el('div', 'card');
  if (helpOpen) helpCard(card);
  else endCard(card);
  ov.append(card);
}
function endCard(card) {
  card.classList.add('end');
  card.append(el('h1', S.win ? `win-${S.win}` : '', S.win ? tr('end.win', { t: teamName(S.win) }) : tr('end.draw')));
  const sc = el('div', 'end-score');
  sc.append(el('b', 'r num', String(S.score.r)), el('i', null, '–'), el('b', 'b num', String(S.score.b)));
  card.append(sc);
  const t = teamOf(ss.me.id);
  if (t && S.pl.includes(ss.me.id) && S.win) card.append(el('p', S.win === t ? 'you-won' : 'you-lost', tr(S.win === t ? 'end.youWon' : 'end.youLost')));
  // best scorer
  const top = Object.entries(S.goals).sort((a, b) => b[1] - a[1])[0];
  if (top && top[1] > 0) {
    const m = el('div', 'mvp');
    m.append(el('span', 'k', tr('end.top')), who(top[0], '15px'), el('b', 'num', `⚽ ${top[1]}`));
    card.append(m);
  }
  if (S.log.length) {
    const tl = el('div', 'goals');
    S.log.forEach(([tm, id, own, a, minute]) => {
      const r = el('div', `gl-row ${tm}`);
      r.append(el('span', 'num gl-min', minute ? `${minute}'` : '⭐'));
      if (id) r.append(who(id, '13px'));
      else r.append(el('span', null, '?'));
      if (own) r.append(el('span', 'muted small', tr('end.own')));
      tl.append(r);
    });
    card.append(tl);
  }
  const fresh = PROG.endBlock();
  if (fresh) card.append(fresh);
  const rate = window.F4TFeedback && window.F4TFeedback.rateCard({ game: GAME_NAME, lang: I.lang });
  if (rate) card.append(rate);
  if (amHost()) {
    const row = el('div', 'row');
    row.append(btn('ghost', tr('btn.lobby'), () => toHost({ t: 'LOBBY' })), btn('go', tr('btn.again'), () => toHost({ t: 'START' })));
    card.append(row);
  } else card.append(el('p', 'muted wait', tr('end.wait')));
}
function helpCard(card) {
  card.classList.add('help');
  card.append(el('h2', null, tr('help.title')));
  const list = el('dl', 'rules');
  for (let i = 1; i <= 6; i++) list.append(el('dt', null, tr(`help.r${i}`)), el('dd', null, tr(`help.r${i}t`)));
  card.append(list);
  if (amHost() && S.phase !== 'LOBBY') {
    let armed = false;
    const b = btn('warn small', tr('btn.stop'), () => {
      if (!armed) {
        armed = true;
        b.textContent = tr('btn.stopSure');
        return;
      }
      setHelp(false);
      toHost({ t: 'LOBBY' });
    });
    card.append(b);
  }
  card.append(K.authorCard({ game: GAME_NAME, lang: I.lang, participants: ss.participants }), btn('go', tr('help.ok'), () => setHelp(false)));
}

// ---------------------------------------------------------------- clock + count-in
let lastCount = '';
let lastSec = -1;
function updateTimer() {
  const now = Date.now();
  const t = $('#timer');
  if (S.phase === 'PLAY' && !S.golden) {
    const ms = Math.max(0, D.clock - now);
    const s = Math.ceil(ms / 1000);
    t.hidden = false;
    t.querySelector('span').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    t.querySelector('b').style.width = `${Math.min(100, (ms / (S.settings.time * 1000)) * 100)}%`;
    t.classList.toggle('low', s <= 10);
    if (s <= 5 && s > 0 && s !== lastSec && ss.displayMode !== 'MINIMIZED') sound.tick();
    lastSec = s;
  } else t.hidden = true;
  const c = $('#count');
  let txt = '';
  if (S.phase === 'PLAY' && D.freeze && !S.goal) {
    if (now < D.freeze) txt = String(Math.ceil((D.freeze - now) / 1000));
    else if (now - D.freeze < 600) txt = tr('count.go');
  }
  if (txt !== lastCount) {
    lastCount = txt;
    c.hidden = !txt;
    c.textContent = txt;
    if (txt && ss.displayMode !== 'MINIMIZED') {
      if (txt === tr('count.go')) whistle(1);
      else sound.tone([660], 0.08, 'square', 0.035);
    }
  }
}

// ---------------------------------------------------------------- static text + wiring
const music = window.F4TAudio ? window.F4TAudio.player({ levels: { theme: 0.13 } }) : null;
if (music) music.play('theme');
const audioCtl = window.F4TAudio ? window.F4TAudio.button($('#sound-btn'), { lang: () => I.lang }) : null;
function staticText() {
  document.documentElement.lang = I.lang;
  if (audioCtl) audioCtl.refresh();
  $('#lang-btn').textContent = `🌐 ${tr('lang.btn')}`;
  $('#lang-btn').title = tr('lang.title');
  $('#help-btn').title = tr('help.btn');
  $('#help-btn').setAttribute('aria-label', tr('help.btn'));
  if (window.F4TChangelog) window.F4TChangelog.label($('#news-btn'), { game: GAME_ID, lang: I.lang });
}
$('#lang-btn').addEventListener('click', () => {
  sound.click();
  I.set(I.lang === 'vi' ? 'en' : 'vi');
  staticText();
  Object.keys(keysR).forEach(k => (keysR[k] = ''));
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
  renderHud();
  const here = ss.allIds();
  Object.keys(others).forEach(id => !here.includes(id) && delete others[id]);
  tags.forEach((f, id) => {
    if (!here.includes(id)) {
      f.remove();
      tags.delete(id);
    }
  });
}, 150);

window.addEventListener('free4talk:me', e => {
  ss.me = { id: String(e.detail.data.id), role: e.detail.data.role };
  render();
});
window.addEventListener('free4talk:participant-list', e => {
  ss.participants = Array.isArray(e.detail.data) ? e.detail.data : [];
  if (!ss.started) return render();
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
  sound.mute(ss.displayMode === 'MINIMIZED');
  if (music) music.mute(ss.displayMode === 'MINIMIZED');
  render();
});
window.addEventListener('free4talk:message', e => {
  const { from, data } = e.detail;
  if (!from || !data || typeof data !== 'object') return;
  if (data.t === 'W') {
    if (from === hostId) onWorld(data);
    return;
  }
  if (data.t === 'PONG') {
    const c = +data.c;
    if (from === hostId && Number.isFinite(c)) {
      const r = performance.now() - c;
      if (r >= 0 && r < 2000) NET.rtt = NET.rtt * 0.7 + r * 0.3;
    }
    return;
  }
  if (data.t === 'WHO') return onWho(from);
  if (amHost()) onHost(from, data);
  onClient(from, data);
});
window.addEventListener('free4talk:ready', () => {
  ss.started = true;
  hello();
  render();
});

// local dev only: a handle for automated tests
if (window.location.href.indexOf('http://localhost:3456/') === 0)
  window.__fb = {
    PERF,
    get S() {
      return S;
    },
    get ball() {
      return ball;
    },
    get host() {
      return hostId;
    },
    HS,
    me,
    others,
    ss,
    D,
    held,
    setKick: v => (kickHeld = v),
    NET,
    PROG,
  };

staticText();
render();
requestAnimationFrame(draw);
// quick reactions (shared react.js): 😊 opens the emoji tray, picks pop up for the whole room
if (window.F4TReact) F4TReact.mount({ f4t, pos: { left: '10px', bottom: '56px' } });
f4t.sendReady();

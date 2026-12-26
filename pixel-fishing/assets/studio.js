// Pixel Fishing — the Studio: the room watches YouTube together while it fishes.
//   PFStudio.parse / Room / ...   pure rules (also run by Node, see dev/test-studio.js)
//   PFStudio.create(deps)         the window, the panel and the network messages in the browser
// The host keeps one queue and one clock for the room; every player runs YouTube's own embedded player and
// follows that clock. An ad belongs to the person who gets it: the clock goes on, and they jump to the room's
// place when it ends. Only video ids travel between players; titles are looked up by each browser.
(function (root) {
  'use strict';

  // ---------------------------------------------------------------- rules
  const VID = /^[\w-]{11}$/;
  const LIST = /^(?:PL|RD|OLAK|UU|FL)[\w-]{10,80}$/;
  const HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com', 'www.youtube-nocookie.com'];
  const MAX_Q = 300; // videos waiting, whole room: only so that the message stays small
  const MAX_MINE = 100; // videos waiting, one person: nobody fills the queue alone
  const BATCH = 50; // videos in one message
  const CALL_GAP = 60000; // the same person is asked at most once a minute, whoever asks
  const CALL_REST = 1800000; // after a ✕ nobody's invitation shows for this long
  const INVITE_GAP = 180000; // a new round of videos invites again, not every few seconds
  // YouTube's own weekly charts (channel "YouTube Music Global Charts"): the playlist stays, its songs change
  const TOP = {
    VN: 'PL4fGSI1pDJn4bRKr6tjRWaGlqRg_zY_is', US: 'PL4fGSI1pDJn6O1LS0XSdF3RyO0Rq_LDeI', GB: 'PL4fGSI1pDJn6_f5P3MnzXg9l3GDfnSlXa', IN: 'PL4fGSI1pDJn4pTWyM3t61lOyZ6_4jcNOw',
    ID: 'PL4fGSI1pDJn5ObxTlEPlkkornHXUiKX1z', PH: 'PL4fGSI1pDJn4TGgtEDLeFOonvba_jrsdc', TH: 'PL4fGSI1pDJn5gHpWhR17s41BbppFJFf08', MY: 'PL4fGSI1pDJn75jVGfyUmvCNB21v_Z4-b-',
    SG: 'PL4fGSI1pDJn4o2QztY4I1iUtmlVWVp8Ta', JP: 'PL4fGSI1pDJn4-UIb6RKHdxam-oAUULIGB', '': 'PL4fGSI1pDJn6puJdseH2Rt9sMvt9E2M4i',
  };
  const TOP_KEEP = 432e5; // a chart is read once in 12 hours
  const plain = q => String(q || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim().slice(0, 60);
  const FANS = 60; // listeners named to the room
  const FACES = 8; // pictures of them side by side
  const SHOWN = 50; // rows of the queue in the panel
  const MAX_H = 10; // played ones kept for "previous"
  const WAIT = 20000; // a new video waits this long for the first person whose player is past the ads
  const EMPTY = 6000; // nobody watching for this long: the clock stops until somebody is back
  const TAIL = 1200; // the clock runs this far past the end before the next one
  const DRIFT = 2; // seconds off the room's clock before a player is moved

  // what a pasted link points to: { v, list } or null. Nothing but these two ids ever leaves this function.
  function parse(text) {
    let s = typeof text === 'string' ? text.trim() : '';
    if (!s || s.length > 500 || /[\s\\<>"'`]/.test(s)) return null;
    if (!/^[a-z][a-z0-9+.-]*:/i.test(s)) s = `https://${s}`;
    let u;
    try {
      u = new URL(s);
    } catch (err) {
      return null;
    }
    if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port) return null;
    const p = u.pathname.replace(/\/$/, '').split('/').slice(1);
    let v = '';
    if (u.hostname === 'youtu.be') {
      if (p.length !== 1) return null;
      v = p[0];
    } else if (HOSTS.includes(u.hostname)) {
      if (p.length === 1 && p[0] === 'watch') v = u.searchParams.get('v') || '';
      else if (p.length === 2 && ['shorts', 'live', 'embed'].includes(p[0]) && p[1] !== 'videoseries') v = p[1];
      else if (!(p.length === 1 && p[0] === 'playlist') && !(p[0] === 'embed' && p[1] === 'videoseries')) return null;
    } else return null;
    if (v && !VID.test(v)) return null;
    const l = u.searchParams.get('list') || '';
    const list = LIST.test(l) ? l : '';
    return v || list ? { v, list } : null;
  }
  // titles come from YouTube, but anybody can name a video: one plain line, no control or direction characters
  const cleanTitle = t =>
    typeof t === 'string'
      ? [...t.replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 90).join('')
      : '';

  // ---- the shared state { c: playing, q: next, h: played, z: paused, w: waiting for the first player, i: nobody here }
  // items are { u: number, id, by }. p + at = the position in ms, on this machine's clock.
  const blank = () => ({ n: 0, c: null, q: [], h: [], z: 0, w: 0, i: 0, p: 0, at: 0, v: 0, l: [] });
  const running = st => !!st.c && !st.z && !st.w && !st.i;
  const pos = (st, now) => (running(st) ? st.p + Math.max(0, now - st.at) : st.p);
  function flag(st, now, patch) {
    st.p = pos(st, now);
    st.at = now;
    Object.assign(st, patch);
  }
  // on the wire: the position itself, never a clock time (machines disagree about the time)
  const wire = (st, now) => {
    const a = x => [x.u, x.id, x.by];
    return { n: st.n, c: st.c ? a(st.c) : 0, q: st.q.map(a), h: st.h.map(a), z: st.z, w: st.w, i: st.i, p: Math.round(pos(st, now)), v: st.v, l: st.l };
  };
  const num = (v, max) => (Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
  function read(o, now) {
    if (!o || typeof o !== 'object') return null;
    const one = a => (Array.isArray(a) && Number.isInteger(a[0]) && a[0] > 0 && a[0] < 1e9 && typeof a[1] === 'string' && VID.test(a[1]) && typeof a[2] === 'string' && a[2].length <= 80 ? { u: a[0], id: a[1], by: a[2] } : null);
    const many = (a, max) => {
      const used = new Set();
      return (Array.isArray(a) ? a.slice(0, max) : []).map(one).filter(x => x && !used.has(x.u) && used.add(x.u));
    };
    const st = { n: num(o.n, 1e9), c: one(o.c), q: many(o.q, MAX_Q + MAX_H), h: many(o.h, MAX_H), z: o.z ? 1 : 0, w: o.w ? 1 : 0, i: o.i ? 1 : 0, p: num(o.p, 1e10), at: now, v: num(o.v, 999), l: [...new Set((Array.isArray(o.l) ? o.l.slice(0, FANS) : []).filter(x => typeof x === 'string' && x && x.length <= 80))] };
    [st.c, ...st.q, ...st.h].forEach(x => x && (st.n = Math.max(st.n, x.u)));
    return st;
  }

  // ---- the host's side. Every message comes from a player who may have edited the game, so nothing is believed.
  class Room {
    constructor(st, now, me = '') {
      this.st = st || blank();
      this.me = me;
      this.W = new Map(); // who watches: id -> { d: length in s, g: it plays, b: waits for a tap, e: it can not play here }
      this.talk = new Map();
      this.fresh(now);
      this.empty = now + 4000; // a new host gives the others a moment to say they are here
      this.dirty = false;
      this.note = null;
    }
    fresh(now) {
      this.W.forEach(w => Object.assign(w, { d: 0, g: 0, b: 0, e: 0 }));
      this.wait = this.st.w ? now : 0;
      this.err = 0;
    }
    play(item, now) {
      Object.assign(this.st, { c: item, z: 0, w: item ? 1 : 0, i: 0, p: 0, at: now });
      this.fresh(now);
      this.dirty = true;
    }
    next(now, keep = true) {
      const st = this.st;
      if (st.c && keep) st.h = [...st.h, st.c].slice(-MAX_H);
      this.play(st.q.shift() || null, now);
    }
    // a few messages at once are normal (it plays, its length), a stream of them is not
    allow(from, now) {
      const t = this.talk.get(from) || { n: 20, at: now };
      t.n = Math.min(20, t.n + (now - t.at) / 400);
      t.at = now;
      this.talk.set(from, t);
      if (t.n < 1) return false;
      t.n--;
      return true;
    }
    // one video, or many at once (a whole playlist). '' = at least one went in, else why not
    add(from, ids, now) {
      const st = this.st;
      const list = (Array.isArray(ids) ? ids.slice(0, BATCH) : [ids]).filter(x => typeof x === 'string' && VID.test(x));
      if (!list.length) return 'bad';
      let no = '';
      let n = 0;
      for (const id of list) {
        const last = st.q[st.q.length - 1] || st.c;
        if ((last && last.id === id) || (list.length > 1 && [st.c, ...st.q].some(x => x && x.id === id))) no = no || 'dup';
        else if (st.q.length >= MAX_Q) no = 'full';
        else if (st.q.filter(x => x.by === from).length >= MAX_MINE) no = 'mine';
        else {
          const item = { u: ++st.n, id, by: from };
          if (st.c) st.q.push(item);
          else this.play(item, now);
          n++;
        }
      }
      if (n) this.dirty = true;
      return n ? '' : no;
    }
    // n = the video they were looking at: a tap that arrives after the change does not skip the new one
    cmd(d, now) {
      const st = this.st;
      const same = d.n === (st.c ? st.c.u : 0);
      if (d.c === 'pause' && st.c && !st.z) flag(st, now, { z: 1 });
      else if (d.c === 'play' && st.c && st.z) flag(st, now, { z: 0 });
      else if (d.c === 'next' && same && st.c) this.next(now);
      else if (d.c === 'prev' && same && st.h.length) {
        const was = st.c;
        this.play(st.h.pop(), now);
        if (was) st.q.unshift(was);
      } else if (d.c === 'prev' && same && st.c) this.play(st.c, now);
      else if ((d.c === 'up' || d.c === 'down') && st.q.some(x => x.u === d.u)) {
        const i = st.q.findIndex(x => x.u === d.u);
        const j = d.c === 'up' ? i - 1 : i + 1;
        if (!st.q[j]) return;
        [st.q[i], st.q[j]] = [st.q[j], st.q[i]];
      } else if (d.c === 'now' && st.q.some(x => x.u === d.u)) {
        // one of the waiting videos right away; the one that played goes to "previous"
        const it = st.q.find(x => x.u === d.u);
        st.q = [it, ...st.q.filter(x => x !== it)];
        this.next(now);
      } else if (d.c === 'rm' && st.q.some(x => x.u === d.u)) st.q = st.q.filter(x => x.u !== d.u);
      else return;
      this.dirty = true;
    }
    // everybody in the room may add and command
    on(from, d, now) {
      const st = this.st;
      if (!this.allow(from, now)) return d.t === 'YADD' ? 'rate' : '';
      if (d.t === 'YADD') return this.add(from, Array.isArray(d.ids) ? d.ids : d.id, now);
      if (d.t === 'YCMD') {
        this.cmd(d, now);
        return '';
      }
      if (d.t === 'YIN') {
        if (!this.W.has(from)) this.W.set(from, { d: 0, g: 0, b: 0, e: 0 });
        return '';
      }
      if (d.t === 'YOUT') {
        this.W.delete(from);
        return '';
      }
      if ((d.t !== 'YR' && d.t !== 'YERR') || !st.c || d.u !== st.c.u) return '';
      if (!this.W.has(from)) this.W.set(from, { d: 0, g: 0, b: 0, e: 0 });
      const w = this.W.get(from);
      if (d.t === 'YR') {
        w.d = d.l ? Infinity : num(d.d, 43200) || w.d;
        w.b = d.b ? 1 : 0;
        if (d.g) {
          w.g = 1;
          w.e = 0;
          if (st.w) {
            flag(st, now, { w: 0 });
            this.dirty = true;
          }
        }
      } else if (d.t === 'YERR') {
        w.e = d.c ? 1 : 2;
        this.err = this.err || now;
      }
      return '';
    }
    // the length in s: from the host's own player, else the middle of what the others say (one liar can not cut a video)
    dur() {
      const mine = this.W.get(this.me);
      if (mine && mine.d) return mine.d;
      const all = [...this.W.values()].map(w => w.d).filter(Boolean).sort((a, b) => a - b);
      return all.length ? all[Math.floor(all.length / 2)] : 0;
    }
    tick(now, ids) {
      const st = this.st;
      this.W.forEach((w, id) => !ids.includes(id) && this.W.delete(id));
      const fans = [...this.W.keys()].slice(0, FANS);
      if (st.v !== this.W.size || fans.join() !== st.l.join()) {
        st.v = this.W.size;
        st.l = fans;
        this.dirty = true;
      }
      if (!st.c) return;
      const ws = [...this.W.values()];
      if (ws.length) {
        this.empty = now;
        if (st.i) {
          flag(st, now, { i: 0 });
          this.dirty = true;
        }
      } else {
        if (!st.i && now - this.empty > EMPTY) {
          flag(st, now, { i: 1 });
          this.dirty = true;
        }
        return;
      }
      // it can not be played here: most of them say so, or nobody got it going
      const bad = ws.filter(w => w.e).length;
      if (bad && (bad * 2 > ws.length || (!ws.some(w => w.g) && now - this.err > 8000))) {
        if (ws.some(w => w.e === 1)) this.note = { k: 'err', id: st.c.id };
        return this.next(now, false);
      }
      if (st.w && !st.z) {
        // whoever still has to tap the video does not use up the wait
        if (ws.every(w => w.b)) this.wait = now;
        else if (now - this.wait > WAIT) {
          flag(st, now, { w: 0 });
          this.dirty = true;
        }
      }
      const d = this.dur();
      if (running(st) && d && pos(st, now) >= d * 1000 + TAIL) this.next(now);
    }
  }

  // ---- one player against the room's clock: where to jump to, or -1. `m` remembers the last jump, so a player
  // that can not follow (an ad is on, a slow line) is asked less and less often.
  function catchUp(m, { t, moving, dur, live, st }, now) {
    if (live || !running(st) || !moving) return -1;
    const want = pos(st, now) / 1000;
    if (Math.abs(want - t) <= DRIFT) {
      m.gap = 0;
      return -1;
    }
    if (dur && want >= dur - 1) return -1;
    if (now < (m.at || 0)) return -1;
    m.gap = Math.min(30000, (m.gap || 2000) * 2);
    m.at = now + m.gap;
    return want;
  }

  const api = { parse, cleanTitle, blank, running, pos, flag, wire, read, Room, catchUp, MAX_Q, MAX_MINE };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }
  root.PFStudio = api;

  // ---------------------------------------------------------------- the browser side
  // YouTube's own player on a page of ours (dev/studio-player), with the names of YT.Player. Embedded straight from the
  // game's address YouTube puts ads before nearly every video; from this one it did not (checked 2026-12, its choice).
  const HOME = 'https://pf-studio.pixel-party-games.workers.dev';
  class Remote {
    constructor(node, o) {
      this.on = o.events || {};
      this.k = 0; // which load the answers belong to
      this.i = { s: -1, c: 0, d: 0, v: '', l: false, vol: 100, m: false, pl: null };
      const f = (this.f = document.createElement('iframe'));
      f.allow = 'autoplay; encrypted-media; picture-in-picture';
      f.title = 'YouTube';
      f.width = o.width;
      f.height = o.height;
      f.src = `${HOME}/`;
      this.hear = e => {
        const m = e.data;
        if (e.source !== f.contentWindow || e.origin !== HOME || !m || m.pf !== 1) return;
        if (m.t === 'hi') this.post({ t: 'new', v: o.videoId, list: (o.playerVars || {}).list });
        else if (m.t === 'ready') {
          clearTimeout(this.late);
          this.fire('onReady');
        } else if (m.k !== this.k) return;
        else if (m.t === 's') {
          const was = this.i.s;
          this.i = m;
          if (was !== m.s) this.fire('onStateChange', m.s);
        } else if (m.t === 'err') this.fire('onError', m.c);
        else if (m.t === 'blocked') this.fire('onAutoplayBlocked');
      };
      root.addEventListener('message', this.hear);
      this.late = setTimeout(() => this.fire('onFail'), 20000);
      node.replaceWith(f);
    }
    fire(n, data) {
      if (this.on[n]) this.on[n]({ target: this, data });
    }
    post(m) {
      if (this.f.contentWindow) this.f.contentWindow.postMessage({ pf: 1, ...m }, HOME);
    }
    run(f, a) {
      this.post({ t: 'do', k: this.k, f, a });
    }
    start(f, a) {
      this.k++;
      Object.assign(this.i, { s: -1, c: a.startSeconds || 0, d: 0, v: '', l: false });
      this.run(f, a);
    }
    loadVideoById(a) {
      this.start('loadVideoById', a);
    }
    cueVideoById(a) {
      this.start('cueVideoById', a);
    }
    playVideo() {
      this.run('playVideo');
    }
    pauseVideo() {
      this.run('pauseVideo');
    }
    stopVideo() {
      this.run('stopVideo');
    }
    seekTo(t) {
      this.run('seekTo', t);
    }
    setVolume(v) {
      this.i.vol = v;
      this.run('setVolume', v);
    }
    mute() {
      this.i.m = true;
      this.run('mute');
    }
    unMute() {
      this.i.m = false;
      this.run('unMute');
    }
    getPlayerState() {
      return this.i.s;
    }
    getCurrentTime() {
      return Number(this.i.c) || 0;
    }
    getDuration() {
      return Number(this.i.d) || 0;
    }
    getVideoData() {
      return { video_id: this.i.v, isLive: !!this.i.l };
    }
    getVolume() {
      return this.i.vol;
    }
    isMuted() {
      return !!this.i.m;
    }
    getPlaylist() {
      return this.i.pl;
    }
    getIframe() {
      return this.f;
    }
    destroy() {
      clearTimeout(this.late);
      root.removeEventListener('message', this.hear);
      this.on = {};
      this.f.remove();
    }
  }
  api.Player = Remote; // the tests put a pretend one here
  const HOST_MSG = ['YADD', 'YCMD', 'YIN', 'YOUT', 'YR', 'YERR'];

  // d: { K, ss, tr, nameNode, hostId(), amHost(), onSound(), click(), rects()? }
  // rects: a game with another layout says where the window may go: { top, side, btns, lake } in screen pixels
  api.create = function create(d) {
    const { K, ss, tr } = d;
    const { el, $ } = K;
    const rectOf = s => $(s).getBoundingClientRect();
    const rects = d.rects || (() => ({ top: rectOf('header').bottom, side: rectOf('#side'), btns: rectOf('#side .sbtns'), lake: rectOf('#lakebox') }));
    let st = blank();
    let room = null; // only on the host
    let pushAt = 0;
    let lastHost = '';
    let open = false;
    let joined = false;
    let P = null; // the YouTube player
    let ready = false;
    let run = {}; // about the video in the player: { u, at, seen, ... }
    let tickAt = 0;
    let asked = null; // my add on its way: { n, sent, timer }
    let invitedAt = 0;
    let calledAt = 0; // the last time somebody invited me by name
    let restAt = 0; // when I closed an invitation
    let calling = false; // the list of people to invite is open
    const called = new Map(); // whom I invited -> when
    let sugFor = '';
    let picked = ''; // a playlist link somebody pasted here
    let look = ''; // '' related, or the chart when nothing plays; 'top' the chart, 'find' what was searched
    let hunt = null; // the search on show: { q, ids: null while it is asked, e }
    let land = null; // the country of this player, for the chart
    const cfg = { v: 60, m: 0, big: 0, w: 0, x: null, y: null, q: '', no: '' }; // q: keep the game music down? y / n / not asked. no: the day they closed an invitation
    try {
      const o = JSON.parse(localStorage.getItem('pf-studio') || 'null') || {};
      if (Number.isFinite(o.v)) cfg.v = Math.max(0, Math.min(100, Math.round(o.v)));
      cfg.m = o.m ? 1 : 0;
      cfg.big = o.big ? 1 : 0;
      if (o.w >= 200 && o.w <= 8000 && o.x >= 0) cfg.w = Math.round(o.w);
      if (o.x >= 0 && o.x <= 1 && o.y >= 0 && o.y <= 1) Object.assign(cfg, { x: o.x, y: o.y });
      if (o.q === 'y' || o.q === 'n') cfg.q = o.q;
      if (typeof o.no === 'string') cfg.no = o.no.slice(0, 20);
    } catch (err) {
      /* storage blocked or odd */
    }
    const keep = () => {
      try {
        localStorage.setItem('pf-studio', JSON.stringify(cfg));
      } catch (err) {
        /* storage blocked */
      }
    };

    // ---- network
    const pack = () => ({ t: 'YT', s: wire(st, Date.now()) });
    function toHost(m) {
      if (d.amHost()) hostGets(ss.me.id, m);
      else if (d.hostId()) ss.send(d.hostId(), m);
    }
    function hostGets(from, m) {
      if (!room) becomeHost();
      const no = room.on(from, m, Date.now());
      if (!no) return flush();
      if (from === ss.me.id) refused(no);
      else ss.send(from, { t: 'YNO', r: no });
    }
    function becomeHost() {
      room = new Room(st, Date.now(), ss.me.id);
      if (joined) room.on(ss.me.id, { t: 'YIN' }, Date.now());
    }
    function flush(force) {
      if (!room || !(room.dirty || room.note || force)) return;
      room.dirty = false;
      pushAt = Date.now();
      const m = pack();
      if (room.note) m.x = room.note;
      room.note = null;
      ss.broadcast(m);
      changed(m.x);
    }
    // true = the message was for the Studio
    function onMessage(from, m) {
      if (typeof m.t !== 'string') return false;
      if (m.t === 'HELLO') {
        if (d.amHost() && ss.allIds().includes(from)) {
          if (!room) becomeHost();
          ss.send(from, pack());
        }
        return false;
      }
      if (m.t === 'YASK') return true; // from v2.29
      if (m.t === 'YCALL') {
        // somebody invites me by name, straight from their machine
        const now = Date.now();
        if (from !== ss.me.id && ss.allIds().includes(from) && st.c && !joined && !open && ui.pop.hidden && now - calledAt > CALL_GAP && now - restAt > CALL_REST) {
          calledAt = now;
          invite(from);
        }
        return true;
      }
      if (HOST_MSG.includes(m.t)) {
        if (d.amHost() && ss.allIds().includes(from)) hostGets(from, m);
        return true;
      }
      if (m.t !== 'YT' && m.t !== 'YNO') return false;
      if (d.amHost() || from !== d.hostId()) return true;
      if (m.t === 'YNO') refused(m.r);
      else {
        const s = read(m.s, Date.now());
        if (s) {
          st = s;
          changed(m.x);
        }
      }
      return true;
    }
    function refused(r) {
      clearTimeout(asked && asked.timer);
      asked = null;
      say(tr(`yt.no.${['full', 'mine', 'dup', 'rate'].includes(r) ? r : 'bad'}`));
    }
    const command = (c, u) => {
      d.click();
      toHost({ t: 'YCMD', c, u: u || 0, n: st.c ? st.c.u : 0 });
    };

    // the state is new: tell the player, the window and the panel
    let was = 0;
    function changed(note) {
      if (note && note.k === 'err' && joined) K.toast(tr('yt.skip'));
      if (asked && asked.sent) {
        // mine, newer than the click
        const n = [st.c, ...st.q].filter(x => x && x.by === ss.me.id && x.u > asked.n).length;
        if (n) {
          clearTimeout(asked.timer);
          asked = null;
          say(n > 1 ? tr('yt.addedN', { n }) : tr('yt.added'), 1);
        }
      }
      const u = st.c ? st.c.u : 0;
      if (u && !was && !joined && !open && cfg.no !== new Date().toDateString() && Date.now() - invitedAt > INVITE_GAP && st.c.by !== ss.me.id) invite();
      if (!u) closeInvite();
      was = u;
      sync();
      render();
    }

    // ---------------------------------------------------------------- titles: YouTube's public lookup, asked once per video
    const names = new Map(); // id -> { t, ok } or a promise
    function meta(id) {
      const had = names.get(id);
      if (had) return Promise.resolve(had);
      const ask = fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}`, { credentials: 'omit' })
        .then(async r => {
          // 400/401/403/404: gone, private or not allowed outside YouTube
          const o = r.ok ? { t: cleanTitle((await r.json()).title), ok: true } : { t: '', ok: ![400, 401, 403, 404].includes(r.status) };
          if (r.ok || !o.ok) names.set(id, o);
          else names.delete(id);
          return o;
        })
        .catch(() => {
          names.delete(id);
          return { t: '', ok: true };
        });
      names.set(id, ask);
      return ask;
    }
    function titled(node, id) {
      node.textContent = '…';
      meta(id).then(o => {
        node.textContent = o.t || 'YouTube';
        node.title = o.t || '';
      });
      return node;
    }

    // ---------------------------------------------------------------- YouTube's own player
    function join() {
      if (joined) return;
      joined = true;
      closeInvite();
      toHost({ t: 'YIN' });
      sync();
      render();
    }
    function leave() {
      if (!joined) return;
      joined = false;
      drop();
      toHost({ t: 'YOUT' });
      render();
    }
    function drop() {
      const p = P;
      P = null;
      ready = false;
      run = {};
      try {
        if (p) p.destroy();
      } catch (err) {
        /* it never got as far as a frame */
      }
      ui.video.replaceChildren();
      d.onSound();
    }
    const failed = () => {
      if (!joined) return;
      leave();
      say(tr('yt.fail'));
      if (!open) K.toast(tr('yt.fail'));
    };
    function make() {
      if (P) return;
      const box = el('div');
      ui.video.replaceChildren(box);
      const p = (P = new api.Player(box, {
        width: '100%',
        height: '100%',
        videoId: st.c.id,
        events: {
          onReady: () => {
            if (P !== p) return;
            ready = true;
            p.setVolume(cfg.v);
            if (cfg.m) p.mute();
            sync();
          },
          onFail: () => P === p && failed(),
          onStateChange: () => P === p && sync(),
          onError: e => {
            if (P !== p || !run.u || run.err) return;
            run.err = 1;
            toHost({ t: 'YERR', u: run.u, c: Number(e.data) || 5 });
            render();
          },
          onAutoplayBlocked: () => {
            if (P !== p || run.seen) return;
            run.blocked = 1;
            sync();
            render();
          },
        },
      }));
    }
    // what the host needs from a player: the length, live or not, it plays, it waits for a tap
    const report = () => ({ t: 'YR', u: run.u, d: run.dur || 0, l: run.live ? 1 : 0, g: run.seen ? 1 : 0, b: run.saidB ? 1 : 0 });
    // follows the room; runs at every news and twice a second
    function sync() {
      if (!joined) return;
      if (!st.c) {
        if (run.u && ready) P.stopVideo();
        run = {};
        return d.onSound();
      }
      if (!P) return make();
      if (!ready) return;
      const now = Date.now();
      const secs = pos(st, now) / 1000;
      if (run.u !== st.c.u) {
        const held = run.held;
        run = { u: st.c.u, at: now, jump: {}, dur: 0, held };
        const o = { videoId: st.c.id, startSeconds: Math.floor(secs) };
        if (st.z || held || small()) P.cueVideoById(o);
        else P.loadVideoById(o);
        render();
        return d.onSound();
      }
      const s = P.getPlayerState();
      const t = P.getCurrentTime() || 0;
      const info = (P.getVideoData && P.getVideoData()) || {};
      const live = !!info.isLive;
      // the longest value wins: while an ad is on, the player may give the ad's length
      const dur = info.video_id === st.c.id ? Math.round(P.getDuration() || 0) : 0;
      // loading for a long time after a jump: ask again for where the room is now
      if (s !== 3) run.load = 0;
      else if (!run.load) run.load = now;
      const stuck = !!run.load && now - run.load > 6000;
      const news = {}; // anything in here: report again
      if (dur > run.dur + 1 || (live && !run.live)) {
        run.dur = Math.max(run.dur, dur);
        run.live = live;
        news.d = run.dur;
      }
      const moving = s === 1 && t > (run.t ?? 1e9) && t - run.t < 5;
      if (s === 1 && moving && !run.seen) {
        run.seen = news.g = 1;
        // the tap that started it left the keyboard in YouTube's frame: give it back to the fishing
        if (document.activeElement === P.getIframe()) {
          P.getIframe().blur();
          root.focus();
        }
        run.blocked = 0;
        render();
      }
      if ((s === 1 || s === 3) && run.blocked) run.blocked = 0;
      if (!run.seen && !st.z && !run.held && (s === -1 || s === 5) && now - run.at > 8000) run.blocked = 1;
      if (!!run.blocked !== !!run.saidB) {
        run.saidB = run.blocked ? 1 : 0;
        news.b = run.saidB;
      }
      if (Object.keys(news).length) toHost(report());
      if (s === 0 && run.live && !run.end) {
        run.end = 1;
        toHost({ t: 'YERR', u: run.u, c: 0 });
      }
      if (st.z || small()) {
        if (s === 1 || s === 3) P.pauseVideo();
        run.byRoom = now;
        run.two = 0;
      } else if (run.byRoom && s !== 1 && s !== 3 && !run.held) {
        if (now - run.byRoom > 4000 || !run.tried) P.playVideo();
        run.tried = 1;
        if (now - run.byRoom > 4000) {
          run.byRoom = 0;
          if (!run.seen) run.blocked = 1;
        }
      } else {
        if (s === 1) run.byRoom = run.tried = 0;
        // paused with YouTube's own button: their choice, until they press play again
        run.two = s === 2 && !run.blocked && now - run.at > 2500 && !(run.dur && t > run.dur - 2) ? (run.two || 0) + 1 : 0;
        const held = run.two >= 3 ? 1 : s === 1 ? 0 : run.held;
        if (!!held !== !!run.held) {
          run.held = held;
          render();
        }
        const go = catchUp(run.jump, { t, moving: moving || stuck, dur: run.dur, live: run.live, st }, now);
        if (go >= 0) {
          // a jump that left it loading for ever: start the video again at the right place
          if (stuck && run.again) P.loadVideoById({ videoId: st.c.id, startSeconds: Math.floor(go) });
          else P.seekTo(go, true);
          run.again = stuck;
          run.load = 0;
        }
      }
      run.t = t;
      if (run.seen && P.getVolume && now - (run.volAt || 0) > 1500) {
        // YouTube's own volume buttons work too
        const v = Math.round(P.getVolume());
        const m = P.isMuted() ? 1 : 0;
        if (Number.isFinite(v) && (v !== cfg.v || m !== cfg.m)) {
          Object.assign(cfg, { v, m });
          keep();
          render();
        }
      }
      d.onSound();
    }
    const heardHere = () => joined && !!P && !!st.c && running({ ...st, w: 0 }) && !!run.seen && !run.blocked && !run.held && !run.err && !cfg.m && cfg.v > 0 && !small();
    // the game's music stays down while YouTube is heard (the effects go on)
    const quiet = () => cfg.q === 'y' && heardHere();
    // YouTube wants its player at 200 x 200 or more: a frame that can not hold it pauses instead of hiding it
    const small = () => root.innerWidth < 200 || root.innerHeight < 200;

    // ---------------------------------------------------------------- DOM
    const ui = {};
    const mk = (cls, text, label, fn) => {
      const b = el('button', cls, text);
      b.type = 'button';
      if (label) b.title = label;
      if (label) b.setAttribute('aria-label', label);
      b.addEventListener('click', fn);
      return b;
    };
    function build() {
      // the player window; it is never moved in the DOM (that would reload the video), only placed
      ui.win = el('div');
      ui.win.id = 'ytw';
      ui.win.hidden = true;
      ui.bar = el('div', 'yb');
      ui.video = el('div', 'yv');
      ui.note = el('div', 'yn');
      ui.fans = el('div', 'yf');
      ui.win.append(ui.bar, ui.video, ui.note, ui.fans);
      // the edges and corners to pull lie around the window: nothing of ours on top of YouTube's player
      ui.grips = ['t', 'l', 'r', 'b', 'tl', 'tr', 'bl', 'br'].map(k => el('i', `rz ${k}`));
      ui.win.append(...ui.grips);
      ui.pop = el('div');
      ui.pop.id = 'yinv';
      ui.pop.hidden = true;
      ui.box = el('div');
      ui.box.id = 'studio';
      ui.box.hidden = true;
      ui.box.setAttribute('role', 'dialog');
      ui.box.addEventListener('click', e => e.target === ui.box && setOpen(false));
      document.body.append(ui.box, ui.win, ui.pop);
      // Space and Enter would cast the line, B would change the bait
      [ui.win, ui.box, ui.pop].forEach(x =>
        ['keydown', 'keyup'].forEach(t => x.addEventListener(t, e => e.key !== 'Escape' && e.stopPropagation()))
      );
      drag();
      resize();
      $('#yt-btn').addEventListener('click', () => {
        d.click();
        setOpen(!open);
      });
      root.addEventListener('resize', () => {
        if (open && low() !== ui.low) reshape();
        place();
        bubble();
      });
    }
    const part = (v, room) => (room > 0 ? Math.max(0, Math.min(1, v / room)) : 0);
    const tall = w => Math.max(200, Math.round((w * 9) / 16));
    // pull an edge or a corner: the opposite side stays where it is, the video keeps its shape
    function resize() {
      ui.grips.forEach(b => {
        const has = c => b.classList[1].includes(c);
        const sx = has('r') ? 1 : has('l') ? -1 : 0;
        const sy = has('t') ? -1 : b.classList[1][0] === 'b' ? 1 : 0;
        let g = null;
        b.addEventListener('pointerdown', e => {
          if (e.button) return;
          e.preventDefault();
          const r = ui.win.getBoundingClientRect();
          g = { x: e.clientX, y: e.clientY, r, extra: r.height - ui.video.offsetHeight };
          b.setPointerCapture(e.pointerId);
          ui.win.classList.add('pull');
        });
        b.addEventListener('pointermove', e => {
          if (!g) return;
          const { r, extra } = g;
          const dx = (e.clientX - g.x) * sx;
          const dy = ((e.clientY - g.y) * sy * 16) / 9;
          if (cfg.big && Math.abs(dx) + Math.abs(dy) < 3) return;
          const vw = root.innerWidth;
          const vh = root.innerHeight;
          const wide = sx > 0 ? vw - r.left : sx < 0 ? r.right : vw;
          const high = (sy > 0 ? vh - r.top : sy < 0 ? r.bottom : vh) - extra;
          const w = Math.round(Math.max(200, Math.min(wide, (high * 16) / 9, r.width + (Math.abs(dx) > Math.abs(dy) ? dx : dy))));
          const h = tall(w) + extra;
          cfg.w = w;
          cfg.x = part(sx < 0 ? r.right - w : r.left, vw - w);
          cfg.y = part(sy < 0 ? r.bottom - h : r.top, vh - h);
          if (cfg.big) {
            cfg.big = 0;
            render();
          } else place();
        });
        ['pointerup', 'pointercancel'].forEach(t =>
          b.addEventListener(t, () => {
            if (g) keep();
            g = null;
            ui.win.classList.remove('pull');
          })
        );
      });
    }
    function drag() {
      let g = null;
      ui.bar.addEventListener('pointerdown', e => {
        if (e.target.closest('button') || cfg.big) return;
        const r = ui.win.getBoundingClientRect();
        g = { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
        ui.bar.setPointerCapture(e.pointerId);
      });
      ui.bar.addEventListener('pointermove', e => {
        if (!g) return;
        cfg.x = part(e.clientX - g.x, root.innerWidth - g.w);
        cfg.y = part(e.clientY - g.y, root.innerHeight - g.h);
        place();
      });
      ['pointerup', 'pointercancel'].forEach(t =>
        ui.bar.addEventListener(t, () => {
          if (g) keep();
          g = null;
        })
      );
      ui.bar.addEventListener('dblclick', () => {
        cfg.x = cfg.y = null;
        cfg.w = 0;
        keep();
        place();
      });
    }
    // where the window goes, in screen pixels: into the open panel, large, where it was dragged, or over the side panel
    function place() {
      if (!ui.win || ui.win.hidden) return;
      const vw = root.innerWidth;
      const vh = root.innerHeight;
      const mini = document.body.classList.contains('mini');
      if (ui.slot) {
        const gap = `${ui.note.offsetHeight}px`;
        if (ui.slot.style.marginBottom !== gap) ui.slot.style.marginBottom = gap;
      }
      const slot = open && ui.slot && ui.slot.getBoundingClientRect();
      const css = {};
      ui.win.classList.toggle('in', !!slot);
      const extra = slot || mini ? 0 : ui.bar.offsetHeight + ui.note.offsetHeight + ui.fans.offsetHeight;
      let w;
      let h;
      let x;
      let y;
      if (slot) [x, y, w, h] = [slot.left, slot.top, slot.width, slot.height];
      else if (mini) {
        // the small Free4Talk window: the video on the right, the lake on the left
        w = Math.max(200, Math.round(vw * 0.45));
        h = Math.min(vh, Math.max(200, Math.round((w * 9) / 16)));
        x = vw - w;
        y = vh - h;
      } else if (cfg.big) {
        // under the header; the dock and the near water stay free to fish
        const top = rects().top + 4;
        h = Math.max(200, Math.min(((vw - 16) * 9) / 16, vh * 0.6));
        w = Math.max(200, Math.min(vw - 16, (h * 16) / 9));
        x = (vw - w) / 2;
        y = top;
      } else {
        const { side, btns, lake } = rects();
        if (side.top > vh / 2) {
          // portrait: in the sky, away from the people on the dock and their lines
          w = h = 200;
          x = lake.right - 6 - w;
          y = lake.top + 4;
        } else {
          // landscape: at the foot of the side panel, above its two big buttons if they are down there
          const low$ = btns.height && btns.top > side.top + side.height / 2 ? btns.top : side.bottom;
          w = Math.max(200, Math.min(320, side.width - 12));
          h = Math.max(200, Math.round((w * 9) / 16));
          x = Math.max(side.right - 6 - w, lake.right + 4);
          y = low$ - 6 - h - extra;
        }
        if (cfg.w) {
          w = Math.max(200, Math.min(cfg.w, vw, ((vh - extra) * 16) / 9));
          h = tall(w);
        }
        if (cfg.x != null) {
          x = cfg.x * (vw - w);
          y = cfg.y * (vh - h - extra);
        }
      }
      if (!slot) {
        x = Math.max(0, Math.min(vw - w, x));
        y = Math.max(0, Math.min(vh - h - extra, y));
      }
      css.width = `${Math.round(w)}px`;
      css.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      Object.keys(css).forEach(k => ui.win.style[k] !== css[k] && (ui.win.style[k] = css[k]));
      const hh = `${Math.round(h)}px`;
      if (ui.video.style.height !== hh) ui.video.style.height = hh;
    }

    // ---- the invitation: nothing is asked from YouTube before they say yes
    let popTimer = 0;
    // by: who invites me by name; without it, the news that somebody plays something
    function invite(by) {
      if (document.body.classList.contains('mini')) return;
      invitedAt = Date.now();
      const who = el('span', 'who');
      who.append(d.nameNode(by || st.c.by, 14, '#ffd27a'));
      ui.pop.replaceChildren(
        K.avatarFrame(d.f4t, by || st.c.by, 26),
        who,
        el('span', 'tx', tr(by ? 'yt.call' : 'yt.invite')),
        mk('go', tr('yt.join'), '', () => {
          d.click();
          join();
        }),
        mk('x', '✕', tr('yt.close'), () => {
          // not today: only the number on the button goes on telling
          restAt = Date.now();
          cfg.no = new Date().toDateString();
          keep();
          closeInvite();
        })
      );
      popUp(15000, closeInvite);
    }
    function popUp(ms, then) {
      ui.pop.hidden = false;
      bubble();
      clearTimeout(popTimer);
      popTimer = setTimeout(then, Math.max(0, ms) + 50);
    }
    // a speech bubble out of the 📺 button
    function bubble() {
      if (ui.pop.hidden) return;
      const b = $('#yt-btn').getBoundingClientRect();
      const mid = b.left + b.width / 2;
      const w = ui.pop.offsetWidth;
      const x = Math.max(8, Math.min(root.innerWidth - w - 8, mid - w / 2));
      ui.pop.style.left = `${Math.round(x)}px`;
      ui.pop.style.top = `${Math.round(b.bottom + 11)}px`;
      ui.pop.style.setProperty('--tip', `${Math.round(Math.max(18, Math.min(w - 18, mid - x)))}px`);
    }
    // ---- inviting the others by name, from the panel
    const outside = () => ss.allIds().filter(id => id !== ss.me.id && !hears(id)).slice(0, 40);
    const waits = id => Date.now() - (called.get(id) || -CALL_GAP) < CALL_GAP;
    function call(ids) {
      d.click();
      ids.filter(id => !waits(id)).forEach(id => {
        called.set(id, Date.now());
        ss.send(id, { t: 'YCALL' });
      });
      render();
    }
    function callers() {
      const on = !!st.c;
      ui.bring.hidden = !on;
      ui.call.hidden = !on || !calling;
      ui.bring.classList.toggle('go', on && !calling);
      if (ui.call.hidden) return;
      const ids = outside();
      ui.all.hidden = ids.length < 2;
      ui.all.disabled = ids.every(waits);
      K.keyed(
        ui.who,
        ids,
        id => {
          const r = el('div', 'yw');
          const n = el('span', 'who');
          n.append(d.nameNode(id, 12, '#f6f8ff'));
          r.append(K.avatarFrame(d.f4t, id, 22), n, mk('', '', '', () => call([id])));
          return r;
        },
        (r, id) => {
          const b = r.lastChild;
          const t = tr(waits(id) ? 'yt.asked' : 'yt.ask1');
          if (b.textContent !== t) b.textContent = t;
          b.disabled = waits(id);
        }
      );
      K.tail(ui.who, 'empty').textContent = ids.length ? '' : tr('yt.allIn');
    }
    function closeInvite() {
      clearTimeout(popTimer);
      ui.pop.hidden = true;
      ui.pop.replaceChildren();
    }

    // ---- the panel
    let sayTimer = 0;
    function say(text, good) {
      if (!open) return;
      ui.say.textContent = text;
      ui.say.className = `ys${good ? ' ok' : ''}`;
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => ui.say && (ui.say.textContent = ''), 5000);
    }
    async function submit() {
      const l = parse(ui.input.value);
      if (!l) return find(ui.input.value);
      if (l.list) {
        look = '';
        picked = l.list;
        suggest();
      }
      if (l.v) add(l.v);
      else {
        ui.input.value = '';
        say(tr('yt.pick'), 1);
      }
    }
    // ---- search: words instead of a link, only when they press Enter. What this browser and the Worker already know is
    // free; the official search behind it has a daily limit, and without it the titles known here still answer
    const finds = new Map(); // words -> ids
    async function find(raw) {
      const q = plain(raw);
      if (/^\s*[a-z]+:\/\//i.test(raw) || /\w\.\w+\//.test(raw)) return say(tr('yt.no.bad'));
      if (q.length < 2) return say(tr('yt.no.short'));
      if (hunt && hunt.q === q && !hunt.ids) return;
      const mine = (hunt = { q, raw: raw.trim().slice(0, 60), ids: finds.get(q) || null, e: '' });
      look = 'find';
      suggest();
      if (mine.ids) return;
      let o = { e: 'down' };
      try {
        const r = await fetch(`${HOME}/api/search?q=${encodeURIComponent(q)}`, { credentials: 'omit', signal: AbortSignal.timeout(10000) });
        o = await r.json();
      } catch (err) {
        /* offline, or the Worker is away: the known titles are still there */
      }
      if (Array.isArray(o.r)) {
        const list = o.r.filter(x => Array.isArray(x) && VID.test(x[0])).slice(0, 20);
        list.forEach(([id, t]) => names.has(id) || names.set(id, { t: cleanTitle(t), ok: true }));
        mine.ids = list.map(x => x[0]);
        if (finds.size > 60) finds.clear();
        finds.set(q, mine.ids);
      } else {
        mine.e = String(o.e || 'down');
        const w = q.split(' ');
        mine.ids = [...names].filter(([, x]) => x.ok && x.t && w.every(y => plain(x.t).includes(y))).map(x => x[0]).slice(0, 20);
      }
      if (hunt === mine) suggest();
    }
    // the player's country: asked once a week, kept in this browser
    async function where() {
      if (land !== null) return;
      land = '';
      let o = null;
      try {
        o = JSON.parse(localStorage.getItem('pf-land') || 'null');
      } catch (err) {
        /* storage blocked or odd */
      }
      if (!o || !(Date.now() - o.at < 6048e5)) {
        try {
          const r = await fetch(`${HOME}/api/where`, { credentials: 'omit', signal: AbortSignal.timeout(4000) });
          o = { c: String((await r.json()).c || ''), at: Date.now() };
          localStorage.setItem('pf-land', JSON.stringify(o));
        } catch (err) {
          /* the chart of the world will do */
        }
      }
      land = o && Object.prototype.hasOwnProperty.call(TOP, o.c) ? o.c : '';
      whereDone = true;
      suggest();
    }
    let whereDone = false;
    const flag2 = c => (c ? String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0))) : '🌏');
    // clicks that come close together go out as one message, so a quick hand is never told to slow down
    const cart = [];
    let cartTimer = 0;
    async function add(ids) {
      d.click();
      const list = [].concat(ids);
      if (!asked) say(tr('yt.wait'), 1);
      const ok = (await Promise.all(list.map(id => meta(id).then(o => (o.ok ? id : ''))))).filter(Boolean);
      if (!ok.length) return say(tr('yt.no.gone'));
      cart.push(...ok);
      if (ui.input) ui.input.value = '';
      // whoever adds a video wants to see it
      join();
      if (!cartTimer) cartTimer = setTimeout(send, 250);
    }
    function send() {
      cartTimer = 0;
      const ids = cart.splice(0, BATCH);
      if (!ids.length) return;
      if (cart.length) cartTimer = setTimeout(send, 500);
      if (asked) clearTimeout(asked.timer);
      const mine = (asked = { n: st.n, sent: true, timer: 0 });
      // a host on an older copy of the game does not answer
      mine.timer = setTimeout(() => {
        if (asked !== mine) return;
        asked = null;
        say(tr('yt.old'));
      }, 6000);
      toHost({ t: 'YADD', id: ids[0], ids });
    }
    function setOpen(on) {
      if (on === open) return;
      open = on;
      ui.box.hidden = !on;
      ui.say = null;
      if (on) {
        closeInvite();
        shape();
      } else {
        ui.box.replaceChildren();
        ui.slot = ui.input = null;
        killReader();
      }
      sugFor = '';
      render();
    }
    const low = () => root.innerHeight < 480 && root.innerWidth > root.innerHeight;
    function reshape() {
      const v = ui.input.value;
      noteKey = barKey = nowKey = sugFor = '';
      killReader();
      shape();
      ui.input.value = v;
      render();
    }
    function shape() {
      const panel = el('div', 'yp');
      const head = el('div', 'yh');
      ui.count = el('small');
      ui.faces = el('div', 'yf');
      ui.bring = mk('yb2', `👋 ${tr('yt.ask1')}`, tr('yt.bring'), () => {
        d.click();
        calling = !calling;
        render();
      });
      ui.call = el('div', 'ycall');
      ui.who = el('div', 'yws');
      ui.all = mk('go', tr('yt.askAll'), '', () => call(outside()));
      ui.call.append(ui.who, ui.all);
      head.append(el('h2', null, '📺 Studio'), ui.count, ui.faces, ui.bring, mk('yx', '✕', tr('yt.close'), () => setOpen(false)));
      const left = el('div', 'yl');
      ui.slot = el('div', 'yslot');
      ui.now = el('div', 'ynow');
      ui.ctl = el('div', 'yc');
      ui.ctl.append(
        mk('ic', '⏮', tr('yt.prev'), () => command('prev')),
        (ui.pp = mk('ic', '⏸', '', () => command(st.z ? 'play' : 'pause'))),
        mk('ic', '⏭', tr('yt.next'), () => command('next'))
      );
      ui.own = el('div', 'yo');
      ui.mute = mk('ic', '🔊', tr('yt.mute'), () => volume(cfg.v, cfg.m ? 0 : 1));
      ui.vol = el('input');
      Object.assign(ui.vol, { type: 'range', min: '0', max: '100', step: '5' });
      ui.vol.setAttribute('aria-label', tr('yt.vol'));
      ui.vol.addEventListener('input', () => volume(Number(ui.vol.value), 0));
      ui.game = mk('tx', '', '', () => {
        cfg.q = cfg.q === 'y' ? 'n' : 'y';
        keep();
        d.onSound();
        render();
      });
      ui.own.append(ui.mute, ui.vol, mk('tx', tr('yt.leave'), '', leave));
      const knobs = el('div', 'yk');
      knobs.append(ui.now, ui.ctl, ui.own, ui.game);
      left.append(ui.slot);
      const right = el('div', 'yr');
      const add$ = el('div', 'ya');
      ui.input = el('input');
      Object.assign(ui.input, { type: 'text', maxLength: 500, placeholder: tr('yt.paste'), autocomplete: 'off', spellcheck: false });
      ui.input.setAttribute('aria-label', tr('yt.paste'));
      ui.input.addEventListener('keydown', e => e.key === 'Enter' && !e.isComposing && submit());
      add$.append(ui.input, mk('go', tr('yt.add'), '', submit));
      ui.say = el('div', 'ys');
      ui.say.setAttribute('role', 'status');
      const lists = el('div', 'yq');
      ui.qt = el('h3');
      ui.q = el('div', 'ylist');
      ui.st = el('h3');
      ui.sug = el('div', 'ylist');
      ui.read = el('div', 'yread');
      lists.append(ui.qt, ui.q, ui.st, ui.sug, ui.read);
      right.append(add$, ui.say, lists);
      // a phone on its side has no height left under the video
      ui.low = low();
      if (ui.low) lists.prepend(knobs);
      else left.append(knobs);
      const body = el('div', 'ybody');
      body.append(left, right);
      panel.append(head, ui.call, body);
      ui.box.replaceChildren(panel);
    }
    function volume(v, m) {
      Object.assign(cfg, { v, m });
      keep();
      run.volAt = Date.now();
      if (ready) {
        P.setVolume(v);
        P[m ? 'mute' : 'unMute']();
      }
      d.onSound();
      render();
    }
    // a picture and a title; the picture's address is built from the checked id
    function row(id, who, act) {
      const r = el('div', 'yrow');
      const im = el('img');
      im.src = `https://i.ytimg.com/vi/${id}/default.jpg`;
      im.alt = '';
      im.loading = 'lazy';
      im.draggable = false;
      const tx = el('div', 'yt');
      tx.append(titled(el('b'), id));
      if (who) {
        const w = el('span', 'who');
        w.append(d.nameNode(who, 12, '#a9b8d6'));
        tx.append(w);
      }
      r.append(im, tx, act);
      return r;
    }
    // who is listening: only people Free4Talk itself has in the room
    const fans = () => (st.c && !st.i ? st.l.filter(id => ss.allIds().includes(id)) : []);
    const hears = id => !!st.c && !st.i && st.l.includes(id);
    function faces(box, n) {
      const all = fans();
      const some = all.slice(0, n);
      K.keyed(box, some, id => K.avatarFrame(d.f4t, id, 20));
      const more = all.length > n ? `+${all.length - n}` : '';
      const t = K.tail(box, 'more');
      if (t.textContent !== more) t.textContent = more;
      box.hidden = !all.length;
      box.title = tr('yt.who');
    }
    let noteKey = '';
    let barKey = '';
    let nowKey = '';
    let qLang = '';
    function render() {
      if (!ui.win) return;
      const L = tr('yt.close');
      const b = $('#yt-btn');
      const n = fans().length;
      const ears = n ? (n > 99 ? '99+' : String(n)) : '';
      b.classList.toggle('on', !!st.c && !st.i);
      if ((b.dataset.n || '') !== ears) {
        b.dataset.n = ears;
        label();
      }
      const show = joined && !!st.c;
      if (ui.win.hidden === show) ui.win.hidden = !show;
      if (show) {
        const bk = `${L}|${st.c.id}|${cfg.big}`;
        if (bk !== barKey) {
          barKey = bk;
          ui.bar.replaceChildren(
            titled(el('span', 'tt'), st.c.id),
            mk('', cfg.big ? '🗗' : '⛶', tr(cfg.big ? 'yt.small' : 'yt.big'), () => {
              cfg.big = cfg.big ? 0 : 1;
              keep();
              render();
            }),
            mk('', '☰', tr('yt.open'), () => setOpen(true)),
            mk('', '✕', tr('yt.leave'), leave)
          );
        }
        faces(ui.fans, Math.min(FACES, Math.floor((ui.win.offsetWidth - 60) / 24)));
        const kind = run.err ? 'err' : run.held ? 'held' : run.blocked ? 'tap' : st.z ? 'paused' : !cfg.q && heardHere() && d.gameMusic() ? 'ask' : '';
        if (`${kind}|${L}` !== noteKey) {
          noteKey = `${kind}|${L}`;
          ui.note.className = `yn ${kind}`;
          ui.note.replaceChildren();
          if (kind === 'tap')
            // browsers let the sound start only after a tap; where the page may pass it on, this button is enough
            ui.note.append(mk('go', tr('yt.tap'), '', () => ready && P.playVideo()));
          else if (kind === 'ask') {
            const pick = q => () => {
              cfg.q = q;
              keep();
              d.onSound();
              render();
            };
            const two = el('span', 'two');
            two.append(mk('go', tr('yt.yes'), '', pick('y')), mk('', tr('yt.keep'), '', pick('n')));
            ui.note.append(el('span', null, tr('yt.ask')), two);
          } else if (kind) ui.note.append(el('span', null, tr(`yt.n.${kind}`)));
        }
      }
      if (open) {
        ui.count.textContent = st.v ? `🎧 ${st.v}` : '';
        faces(ui.faces, FACES);
        callers();
        ui.ctl.firstChild.disabled = !st.c && !st.h.length;
        ui.pp.disabled = ui.ctl.lastChild.disabled = !st.c;
        ui.pp.textContent = st.z ? '▶' : '⏸';
        ui.pp.title = tr(st.z ? 'yt.play' : 'yt.pause');
        ui.pp.setAttribute('aria-label', ui.pp.title);
        ui.own.hidden = !joined;
        if (Number(ui.vol.value) !== cfg.v) ui.vol.value = String(cfg.v);
        ui.mute.textContent = cfg.m || !cfg.v ? '🔇' : '🔊';
        ui.game.hidden = !joined;
        ui.game.textContent = tr(cfg.q === 'y' ? 'yt.gameOff' : 'yt.gameOn');
        const nk = `${L}|${st.c ? st.c.u : 0}|${joined}|${kindNow()}`;
        if (nk !== nowKey || !ui.now.firstChild) {
          nowKey = nk;
          ui.slot.replaceChildren();
          ui.now.replaceChildren();
          if (!st.c) ui.slot.append(el('span', null, tr('yt.none')));
          else if (!joined) ui.slot.append(mk('go', tr('yt.watch'), '', join));
          if (st.c) {
            const who = el('span', 'who');
            who.append(d.nameNode(st.c.by, 12, '#a9b8d6'));
            ui.now.append(titled(el('b'), st.c.id), who);
          }
        }
        if (qLang !== L || !ui.q.__keyed) {
          qLang = L;
          ui.q.replaceChildren();
          ui.q.__keyed = null;
        }
        ui.qt.textContent = `${tr('yt.next2')} ${st.q.length || ''}`;
        K.keyed(
          ui.q,
          st.q.slice(0, SHOWN).map(x => String(x.u)),
          u => {
            const x = st.q.find(y => String(y.u) === u);
            const act = el('span', 'acts');
            act.append(mk('mv', '▲', tr('yt.up'), () => command('up', x.u)), mk('mv', '▼', tr('yt.down'), () => command('down', x.u)), mk('now', '▶', tr('yt.now'), () => command('now', x.u)), mk('rm', '✕', tr('yt.rm'), () => command('rm', x.u)));
            return row(x.id, x.by, act);
          },
          (r, u, i) => {
            const [a, b] = r.querySelectorAll('.mv');
            a.disabled = i === 0;
            b.disabled = i === st.q.length - 1;
          }
        );
        K.tail(ui.q, 'empty').textContent = st.q.length > SHOWN ? `+${st.q.length - SHOWN}` : st.q.length ? '' : tr('yt.empty');
        suggest();
      }
      place();
    }
    const kindNow = () => (run.blocked ? 'b' : '');

    // ---------------------------------------------------------------- suggestions: YouTube's own mix for this video.
    // A second official player is only cued (never played) to read the list, shown while it works, then removed.
    const mixes = new Map(); // list id -> video ids
    let reader = null;
    function killReader() {
      const r = reader;
      reader = null;
      if (!r) return;
      clearInterval(r.timer);
      try {
        if (r.p) r.p.destroy();
      } catch (err) {
        /* not built yet */
      }
      r.box.remove();
    }
    function suggest() {
      if (!open) return;
      const c = st.c || st.h[st.h.length - 1];
      const top = !picked && look !== 'find' && (look === 'top' || !c);
      if (top && !whereDone) where();
      const found = look === 'find' && hunt;
      const src = found ? `?${hunt.q}` : picked || (top ? (whereDone ? TOP[land] : '') : `RD${c.id}`);
      const used = [st.c, ...st.q, ...st.h].filter(Boolean).map(x => x.id);
      const key = `${tr('yt.close')}|${src}|${mixes.has(src)}|${look}|${!!(found && hunt.ids)}|${used.join()}`;
      if (key === sugFor) return;
      sugFor = key;
      const ids = found ? hunt.ids : mixes.get(src) || (top && src && chart(src));
      ui.st.replaceChildren();
      const pick = (k, name) => {
        const b = mk(`pk${(top ? 'top' : '') === k ? ' on' : ''}`, name, '', () => {
          look = k;
          suggest();
        });
        ui.st.append(b);
      };
      if (found) {
        ui.st.append(el('span', 'fq', `🔎 ${hunt.raw}`));
        ui.st.append(
          mk('x', '✕', tr('yt.close'), () => {
            look = '';
            hunt = null;
            suggest();
          })
        );
      } else if (picked) ui.st.append(el('span', null, tr('yt.fromList')));
      else {
        if (c) pick('', tr('yt.like'));
        pick('top', `${tr('yt.top')} ${flag2(land)}`);
      }
      if (picked && !found)
        ui.st.append(
          mk('x', '✕', tr('yt.close'), () => {
            picked = '';
            suggest();
          })
        );
      if (!src) return ui.sug.replaceChildren();
      if (!ids) {
        ui.sug.replaceChildren(...(found ? [el('div', 'empty', tr('yt.finding'))] : []));
        return found ? killReader() : readMix(src);
      }
      killReader();
      const max = found ? 20 : picked ? 50 : top ? 20 : 6;
      const pool = ids.filter(id => !used.includes(id));
      // old playlists hold many dead videos: look a little further when too few are left
      const good = async (from, n) => (await Promise.all(pool.slice(from, from + n).map(id => meta(id).then(o => (o.ok && o.t ? id : ''))))).filter(Boolean);
      (async () => {
        let list = await good(0, max + 4);
        if (list.length < max) list = [...list, ...(await good(max + 4, 24))];
        if (sugFor !== key || !open) return;
        list = list.slice(0, max);
        ui.sug.replaceChildren(...list.map(id => row(id, '', mk('go', '＋', tr('yt.add'), () => add(id)))));
        if (list.length > 1) ui.st.append(mk('go all', `＋ ${tr('yt.all', { n: list.length })}`, '', () => add(list)));
        if (!list.length) ui.sug.append(el('div', 'empty', tr(found ? 'yt.noFind' : 'yt.noList')));
        if (found && (hunt.e || !list.length)) {
          // the search is used up for today: YouTube itself still has everything, its links can be pasted here
          const a = el('a', 'go more', tr('yt.goYt'));
          a.href = `https://www.youtube.com/results?search_query=${encodeURIComponent(hunt.raw)}`;
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          ui.sug.append(a);
        }
      })();
    }
    // a chart read by this browser in the last 12 hours
    function chart(src) {
      try {
        const o = JSON.parse(localStorage.getItem('pf-top') || 'null');
        if (!o || o.src !== src || !(Date.now() - o.at < TOP_KEEP) || !Array.isArray(o.ids)) return null;
        const ids = o.ids.filter(x => typeof x === 'string' && VID.test(x)).slice(0, 50);
        if (ids.length) mixes.set(src, ids);
        return ids.length ? ids : null;
      } catch (err) {
        return null;
      }
    }
    function readMix(src) {
      if (reader && reader.src === src) return;
      killReader();
      const r = (reader = { src, box: el('div', 'yrd'), p: null, timer: 0 });
      const spot = el('div');
      r.box.append(spot);
      ui.read.append(r.box);
      const done = ids => {
        if (reader !== r) return;
        if (mixes.size > 40) mixes.clear();
        mixes.set(src, ids);
        if (ids.length && Object.values(TOP).includes(src))
          try {
            localStorage.setItem('pf-top', JSON.stringify({ src, at: Date.now(), ids }));
          } catch (err) {
            /* storage blocked */
          }
        killReader();
        suggest();
      };
      const from = Date.now();
      r.p = new api.Player(spot, { width: 200, height: 200, playerVars: { list: src } });
      r.timer = setInterval(() => {
        const a = r.p.getPlaylist();
        if (Array.isArray(a) && a.length) done([...new Set(a.filter(id => typeof id === 'string' && VID.test(id)))].slice(0, 50));
        else if (Date.now() - from > 12000) done([]);
      }, 300);
    }

    // ---------------------------------------------------------------- the clockwork: called often, works twice a second
    function tick() {
      const now = Date.now();
      if (!ss.started || now - tickAt < 480) return;
      tickAt = now;
      const h = d.hostId();
      const mine = d.amHost();
      if (h !== lastHost) {
        lastHost = h;
        if (!mine) {
          room = null;
          if (joined) toHost({ t: 'YIN' });
          // the new host does not know my length and start reports yet
          if (run.u) toHost(report());
        } else {
          becomeHost();
          if (joined && run.u) room.on(ss.me.id, report(), now);
          flush(true);
        }
      }
      if (mine && room) {
        room.tick(now, ss.allIds());
        if (now - pushAt > 300) flush();
      }
      sync();
      if (joined || open) render();
    }

    build();
    return {
      onMessage,
      tick,
      quiet,
      hears,
      place,
      close: () => setOpen(false),
      lang() {
        noteKey = barKey = nowKey = sugFor = '';
        closeInvite();
        label();
        if (open) reshape();
        else render();
      },
      // for the tests
      get st() {
        return st;
      },
      get player() {
        return P;
      },
      get run() {
        return run;
      },
      get room() {
        return room;
      },
      cfg,
      toHost,
      join,
      leave,
      add,
    };
    function label() {
      const b = $('#yt-btn');
      b.title = b.dataset.n ? tr('yt.ears', { n: b.dataset.n }) : tr('yt.open');
      b.setAttribute('aria-label', b.title);
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);

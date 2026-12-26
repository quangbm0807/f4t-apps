// Quick reactions for any F4T app: a 😊 button opens a tray of emojis, and the one you pick pops up
// for everyone in the room. Peer to peer (no host): every player sends to every other player, and each
// sender is throttled on both ends. Same file in every app that uses it; keep the copies identical.
//
//   F4TReact.mount({ f4t, lang: () => 'vi', pos: { left: '10px', bottom: '10px' }, anchor: id => ({ x, y }) | null })
//
// anchor (optional) gives the screen point over a player's piece; without one the emoji rises from the
// bottom of the screen with the sender's name under it.
(function () {
  const EMOJIS = ['👏', '😂', '😮', '😍', '😭', '😡', '🔥', '👍'];
  const GAP_MS = 700;
  const MAX_ON_SCREEN = 14;
  const st = { me: '', ids: [], mini: false, f4t: null, opt: {}, last: {}, sentAt: 0, live: 0, btn: null, tray: null };

  // these SDK events arrive after the app says it is ready, so listening at load time never misses them
  window.addEventListener('free4talk:me', e => {
    const d = (e.detail && e.detail.data) || {};
    if (d.id != null) st.me = String(d.id);
  });
  window.addEventListener('free4talk:participant-list', e => {
    const list = Array.isArray(e.detail && e.detail.data) ? e.detail.data : [];
    st.ids = list.filter(p => p && p.id != null).map(p => String(p.id));
  });
  window.addEventListener('free4talk:display-mode', e => {
    st.mini = (e.detail && e.detail.data) === 'MINIMIZED';
    if (st.btn) st.btn.parentNode.style.display = st.mini ? 'none' : '';
  });
  window.addEventListener('free4talk:message', e => {
    const from = e.detail && e.detail.from != null ? String(e.detail.from) : '';
    const d = e.detail && e.detail.data;
    if (!from || !d || d.t !== 'RX' || from === st.me) return;
    show(from, d.e);
  });

  const CSS = `
.f4rx-wrap{position:fixed;z-index:2147483000;display:flex;flex-direction:column;align-items:flex-start;gap:6px;pointer-events:none}
.f4rx-wrap.r{align-items:flex-end}
.f4rx-btn,.f4rx-tray{pointer-events:auto}
.f4rx-btn{width:34px;height:34px;padding:0;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:rgba(18,22,48,.82);font-size:18px;line-height:1;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.35);opacity:.85;transition:transform .12s,opacity .12s}
.f4rx-btn:hover,.f4rx-btn.on{transform:scale(1.08);opacity:1}
.f4rx-btn.on{border-color:#ffd27a}
.f4rx-tray{display:grid;grid-template-columns:repeat(4,38px);gap:4px;padding:6px;border-radius:14px;background:rgba(18,22,48,.94);box-shadow:0 8px 22px rgba(0,0,0,.45)}
.f4rx-tray[hidden]{display:none}
.f4rx-tray button{width:38px;height:38px;border:0;border-radius:10px;background:rgba(255,255,255,.07);font-size:22px;line-height:1;cursor:pointer;transition:transform .1s}
.f4rx-tray button:hover{background:rgba(255,255,255,.16);transform:translateY(-2px) scale(1.1)}
.f4rx-fl{position:fixed;z-index:2147482999;pointer-events:none;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);animation:f4rx-up 2s ease-out forwards}
.f4rx-fl b{font-size:34px;line-height:1.1;filter:drop-shadow(0 3px 4px rgba(0,0,0,.4))}
.f4rx-fl iframe{width:120px;height:20px;border:0;background:transparent;margin-top:-2px}
@keyframes f4rx-up{0%{opacity:0;transform:translate(-50%,-60%) scale(.4)}12%{opacity:1;transform:translate(-50%,-100%) scale(1.15)}22%{transform:translate(-50%,-100%) scale(1)}75%{opacity:1}100%{opacity:0;transform:translate(-50%,-100%) translateY(-90px)}}
@media (prefers-reduced-motion:reduce){.f4rx-fl{animation-duration:1.4s}}`;

  const isVi = () => (st.opt.lang ? st.opt.lang() : document.documentElement.lang) === 'vi';

  function send(e) {
    const now = Date.now();
    if (now - st.sentAt < GAP_MS || !st.f4t) return;
    st.sentAt = now;
    const to = st.ids.filter(id => id && id !== st.me);
    if (to.length) st.f4t.sendTcpMessage(to, { t: 'RX', e });
    show(st.me || 'me', e, true);
  }

  function show(id, e, mine) {
    if (!EMOJIS.includes(e) || st.mini || st.live >= MAX_ON_SCREEN) return;
    const now = Date.now();
    if (!mine && now - (st.last[id] || 0) < GAP_MS - 150) return;
    st.last[id] = now;
    const f = document.createElement('div');
    f.className = 'f4rx-fl';
    const em = document.createElement('b');
    em.textContent = e;
    f.append(em);
    let p = null;
    try {
      p = st.opt.anchor ? st.opt.anchor(mine ? st.me : id) : null;
    } catch (err) {
      p = null;
    }
    if (p && isFinite(p.x) && isFinite(p.y)) {
      f.style.left = `${p.x + (Math.random() * 16 - 8)}px`;
      f.style.top = `${p.y}px`;
    } else {
      // no piece to point at: rise from the bottom, with the sender's name
      if (!mine && st.f4t && st.f4t.createClientIframe) {
        const nm = st.f4t.createClientIframe('name', id, { fontSize: '13px', fontWeight: '800', textAlign: 'center', color: '#ffffff', lineHeight: '18px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: 'system-ui, Segoe UI, sans-serif' });
        nm.tabIndex = -1;
        nm.title = 'Player name';
        f.append(nm);
      }
      f.style.left = `${15 + Math.random() * 70}%`;
      f.style.top = '86%';
    }
    document.body.append(f);
    st.live++;
    setTimeout(() => {
      f.remove();
      st.live--;
    }, 2050);
  }

  function mount(opt = {}) {
    if (st.btn) return;
    st.opt = opt;
    st.f4t = opt.f4t;
    const style = document.createElement('style');
    style.textContent = CSS;
    document.head.append(style);
    const pos = opt.pos || { left: '10px', bottom: '10px' };
    const wrap = document.createElement('div');
    wrap.className = `f4rx-wrap${pos.right != null ? ' r' : ''}`;
    Object.assign(wrap.style, pos);
    if (pos.top != null) wrap.style.flexDirection = 'column-reverse';
    const tray = document.createElement('div');
    tray.className = 'f4rx-tray';
    tray.hidden = true;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'f4rx-btn';
    btn.textContent = '😊';
    const close = () => {
      tray.hidden = true;
      btn.classList.remove('on');
    };
    EMOJIS.forEach(e => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = e;
      b.onclick = ev => {
        ev.stopPropagation();
        send(e);
        close();
      };
      tray.append(b);
    });
    btn.onclick = ev => {
      ev.stopPropagation();
      tray.hidden = !tray.hidden;
      btn.classList.toggle('on', !tray.hidden);
      btn.title = btn.ariaLabel = isVi() ? 'Thả cảm xúc' : 'Reactions';
    };
    btn.title = btn.ariaLabel = isVi() ? 'Thả cảm xúc' : 'Reactions';
    // a tap anywhere else closes the tray; taps on the button or tray never reach the game below
    ['pointerdown', 'mousedown', 'touchstart'].forEach(t => wrap.addEventListener(t, ev => ev.stopPropagation(), { passive: true }));
    document.addEventListener('pointerdown', ev => !wrap.contains(ev.target) && close());
    wrap.append(tray, btn);
    if (st.mini) wrap.style.display = 'none';
    document.body.append(wrap);
    st.btn = btn;
    st.tray = tray;
  }

  window.F4TReact = { mount, EMOJIS };
})();

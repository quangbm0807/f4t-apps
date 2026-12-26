// Shared helpers for the newer apps (pixel-link, spot-diff): DOM, profile iframes, i18n,
// author card, toast, confetti, sound. Same file in each of those app folders; keep the copies identical.
(function () {
  const $ = s => document.querySelector(s);
  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  // ---------------------------------------------------------------- session + network
  // One small session object per app: who I am, who is here, and TCP helpers.
  function session(f4t) {
    const s = {
      me: { id: '', role: '' },
      participants: [],
      displayMode: 'NORMAL',
      started: false,
      isOwner: () => s.me.role === 'OWNER',
      ownerId() {
        const o = s.participants.find(p => p.role === 'OWNER');
        return o ? o.id : s.isOwner() ? s.me.id : '';
      },
      allIds() {
        const ids = s.participants.map(p => p.id);
        if (s.me.id && !ids.includes(s.me.id)) ids.push(s.me.id);
        return ids;
      },
      send(to, data) {
        const list = [].concat(to).filter(id => id && id !== s.me.id);
        if (list.length) f4t.sendTcpMessage(list, data);
      },
      broadcast: data => s.send(s.allIds(), data),
    };
    return s;
  }

  // ---------------------------------------------------------------- profile iframes
  function nameFrame(f4t, id, opts = {}) {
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
  function avatarFrame(f4t, id, px = 32) {
    const f = f4t.createClientIframe('avatar', id, { width: `${px}px`, height: `${px}px` });
    f.className = 'av';
    f.style.width = f.style.height = `${px}px`;
    f.tabIndex = -1;
    f.title = 'Player avatar';
    return f;
  }

  // ---------------------------------------------------------------- i18n
  // Each player picks their own UI language; it is remembered in this browser.
  function i18n(dict, key) {
    let lang = (() => {
      try {
        const v = localStorage.getItem(key);
        if (dict[v]) return v;
      } catch (err) {
        /* storage blocked */
      }
      return /^vi\b/i.test(navigator.language || '') ? 'vi' : 'en';
    })();
    return {
      get lang() {
        return lang;
      },
      set(l) {
        if (!dict[l]) return;
        lang = l;
        try {
          localStorage.setItem(key, l);
        } catch (err) {
          /* storage blocked */
        }
      },
      tr(k, p = {}) {
        const v = (dict[lang] && dict[lang][k]) ?? (dict.en && dict.en[k]);
        if (v == null) return k;
        return String(v).replace(/\{(\w+)\}/g, (m, n) => (p[n] != null ? String(p[n]) : m));
      },
    };
  }
  const AUTHOR_TEXT = {
    en: {
      author: 'Author',
      copy: 'Copy ID',
      copied: 'Copied!',
      here: '● In this room now',
      note: "I'm really happy if this game helps you guys connect a bit more. Just have fun! If you ever feel like sharing a coffee, I'm here:",
      copyLink: 'Copy link',
    },
    vi: {
      author: 'Tác giả',
      copy: 'Copy ID',
      copied: 'Đã copy!',
      here: '● Đang ở trong phòng này',
      note: 'Mình rất vui nếu game này giúp các bạn kết nối với nhau hơn. Cứ chơi vui vẻ nhé, còn nếu muốn ghé mời mình ly cà phê thì ở đây:',
      copyLink: 'Copy link',
    },
  };

  // ---------------------------------------------------------------- author card
  // Free4Talk's App Store says apps are made by other developers, so the help card says who.
  const AUTHOR = { id: 'GMERBHS2CTO9', name: 'Quang', coffee: 'https://ko-fi.com/quangbm0807', coffeeLabel: 'ko-fi.com/quangbm0807' };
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
  function authorCard({ game, lang, participants }) {
    const t = AUTHOR_TEXT[lang] || AUTHOR_TEXT.en;
    const box = el('div', 'author-card');
    const img = el('img', 'author-av');
    img.src = `https://browser.free4talk.com/browser/avatar/v1/${AUTHOR.id}`;
    img.alt = '';
    img.draggable = false;
    img.referrerPolicy = 'no-referrer';
    img.onerror = () => img.replaceWith(el('span', 'author-av', AUTHOR.name[0]));
    const info = el('div', 'author-info');
    info.append(el('span', 'author-k', t.author), el('b', 'author-name notranslate', AUTHOR.name));
    const idRow = el('div', 'author-id');
    idRow.append(el('span', null, 'ID: '), el('code', 'notranslate', AUTHOR.id));
    const copy = el('button', 'author-copy', t.copy);
    copy.type = 'button';
    copy.onclick = async () => {
      const ok = await copyText(AUTHOR.id);
      copy.textContent = ok ? t.copied : AUTHOR.id;
      setTimeout(() => (copy.textContent = t.copy), 1600);
    };
    idRow.append(copy);
    info.append(idRow);
    const fb = window.F4TFeedback && window.F4TFeedback.button({ game, lang });
    if (fb) info.append(fb);
    if ((participants || []).some(p => p.id === AUTHOR.id)) info.append(el('span', 'author-here', t.here));
    const note = el('div', 'author-note');
    note.append(el('p', 'author-msg', t.note));
    const row = el('div', 'author-coffee');
    const linkWrap = el('span', 'author-coffee-link');
    linkWrap.append(el('span', null, '☕'));
    const link = el('a', 'author-link notranslate', AUTHOR.coffeeLabel);
    link.href = AUTHOR.coffee;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    const copyLink = el('button', 'author-copy', t.copyLink);
    copyLink.type = 'button';
    const doCopy = async () => {
      const ok = await copyText(AUTHOR.coffee);
      copyLink.textContent = ok ? t.copied : AUTHOR.coffeeLabel;
      setTimeout(() => (copyLink.textContent = t.copyLink), 1600);
    };
    copyLink.onclick = doCopy;
    // Free4Talk's app iframe has no allow-popups, so there window.open returns null: copy instead.
    link.onclick = e => {
      e.preventDefault();
      let w = null;
      try {
        w = window.open(AUTHOR.coffee, '_blank');
      } catch (err) {
        w = null;
      }
      if (w) w.opener = null;
      else doCopy();
    };
    linkWrap.append(link);
    row.append(linkWrap, copyLink);
    note.append(row);
    box.append(img, info, note);
    return box;
  }

  // ---------------------------------------------------------------- toast + confetti
  let toastTimer = 0;
  function toast(text, kind = 'bad') {
    const t = $('#toast');
    if (!t) return;
    t.replaceChildren(digits(text));
    t.className = kind;
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (t.hidden = true), 2400);
  }
  const CONFETTI = ['#ffcd75', '#41a6f6', '#a7f070', '#ef7d57', '#73eff7', '#b13e53'];
  function confetti(n) {
    if (document.body.classList.contains('mini') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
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
    let muted = false;
    // the Effects slider of F4TAudio (assets/audio.js), if the app loads it
    const level = () => (window.F4TAudio ? window.F4TAudio.sfx : 1);
    const tone = (freqs, dur = 0.1, type = 'square', vol = 0.04) => {
      vol *= level();
      if (muted || !ctx || vol <= 0) return;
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
    window.addEventListener(
      'pointerdown',
      () => {
        try {
          ctx = ctx || new AudioContext();
          if (ctx.state === 'suspended' && !muted) ctx.resume();
        } catch (err) {
          ctx = null;
        }
      },
      { once: true }
    );
    return {
      tone,
      mute(on) {
        muted = on;
        if (!ctx) return;
        if (on) ctx.suspend();
        else ctx.resume();
      },
      start: () => tone([392, 523, 659], 0.12),
      click: () => tone([520], 0.05, 'square', 0.03),
      tick: () => tone([1200], 0.04, 'square', 0.02),
      good: () => tone([660, 990], 0.08, 'triangle', 0.05),
      bad: () => tone([200, 150], 0.12, 'sawtooth', 0.03),
      win: () => tone([523, 659, 784, 1046, 1318], 0.12, 'triangle', 0.06),
    };
  })();

  // Pixelify Sans draws 2, 3 and 5 alike at small sizes: put runs of digits in the number font.
  function digits(text) {
    const f = document.createDocumentFragment();
    String(text)
      .split(/(\d+)/)
      .forEach((part, i) => part && f.append(i % 2 ? el('span', 'num', part) : part));
    return f;
  }

  function btn(cls, text, onClick, disabled = false) {
    const b = el('button', `btn ${cls}`.trim(), text);
    b.type = 'button';
    b.disabled = disabled;
    b.onclick = () => {
      sound.click();
      onClick();
    };
    return b;
  }

  // Seeded random numbers, so every player builds the same board from one seed.
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shuffle(a, rand = Math.random) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Keyed list: one element per id, kept across renders. A Free4Talk name/avatar iframe reloads (blinks)
  // whenever it is rebuilt or moved in the DOM, so rows are never re-created or re-appended to re-sort:
  // the position comes from CSS `order` (the box must be flex or grid). make(id) builds a row once;
  // update(row, id, index) runs on every call. Other children of the box are left alone.
  function keyed(box, ids, make, update) {
    const map = box.__keyed || (box.__keyed = new Map());
    map.forEach((row, id) => {
      if (ids.includes(id)) return;
      row.remove();
      map.delete(id);
    });
    ids.forEach((id, i) => {
      let row = map.get(id);
      if (!row) map.set(id, (row = make(id)));
      if (row.parentNode !== box) box.append(row);
      const o = String(i);
      if (row.style.order !== o) row.style.order = o;
      if (update) update(row, id, i);
    });
  }
  // A child of the box that keeps its place after the keyed rows (order 9999), for notes and buttons.
  function tail(box, cls = 'tail') {
    let t = box.querySelector(`:scope > .${cls}`);
    if (!t) {
      t = el('div', cls);
      t.style.order = '9999';
      box.append(t);
    }
    return t;
  }

  // yes/no popup (styled by .ask / .ask-card in each app's style.css). Cancel, a tap outside or Esc close it.
  // confirm({ title, body (optional node), text, yes, no, onYes })
  function confirm({ title, body, text, yes, no, onYes }) {
    closeConfirm();
    const box = el('div', 'ask');
    box.id = 'ask';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    const card = el('div', 'card ask-card');
    card.append(el('h2', null, title));
    if (body) card.append(body);
    if (text) card.append(el('p', 'muted', text));
    const row = el('div', 'ask-row');
    const n = btn('ghost', no, closeConfirm);
    const y = btn('warn', yes, () => {
      closeConfirm();
      onYes();
    });
    row.append(n, y);
    card.append(row);
    box.append(card);
    box.addEventListener('click', e => e.target === box && closeConfirm());
    box.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      closeConfirm();
    });
    document.body.append(box);
    n.focus();
  }
  function closeConfirm() {
    const a = document.getElementById('ask');
    if (a) a.remove();
  }

  window.F4TKit = { $, el, digits, session, nameFrame, avatarFrame, i18n, authorCard, toast, confetti, sound, btn, rng, shuffle, keyed, tail, confirm, closeConfirm };
})();

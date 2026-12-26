/* F4TAudio: one volume panel for music and sound effects, and a small music player.
 * Same file in every app folder; keep the copies identical.
 * Volumes are saved in localStorage under 'f4t-audio', so every game on this site shares them.
 *
 *   F4TAudio.music / .sfx / .voice   current levels, 0..1 (voice: a narrator, where a game has one)
 *   F4TAudio.onChange(fn)            called after either level changes
 *   F4TAudio.button(el, { lang, music, voice })   turns a header button into the volume control
 *   F4TAudio.player({ base, levels, once }) -> { play(name), mute(on) }
 */
(function () {
  'use strict';
  const KEY = 'f4t-audio';
  const lv = { music: 0.7, sfx: 0.8, voice: 1 };
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && typeof s === 'object') ['music', 'sfx', 'voice'].forEach(k => typeof s[k] === 'number' && (lv[k] = Math.max(0, Math.min(1, s[k]))));
  } catch (err) {
    /* storage blocked */
  }
  const subs = [];
  function set(k, v) {
    lv[k] = Math.max(0, Math.min(1, v));
    try {
      localStorage.setItem(KEY, JSON.stringify(lv));
    } catch (err) {
      /* storage blocked */
    }
    subs.forEach(fn => {
      try {
        fn(lv);
      } catch (err) {
        /* a listener failed */
      }
    });
  }

  // ---------------------------------------------------------------- the panel
  const TXT = {
    en: { title: 'Sound', music: 'Music', sfx: 'Effects', voice: 'Narrator', mute: 'Mute', on: 'Turn on' },
    vi: { title: 'Âm thanh', music: 'Nhạc', sfx: 'Hiệu ứng', voice: 'Người dẫn truyện', mute: 'Tắt', on: 'Bật' },
  };
  let styled = false;
  function style() {
    if (styled) return;
    styled = true;
    const s = document.createElement('style');
    s.textContent = `
.f4a-pop{position:fixed;z-index:2147483000;min-width:210px;padding:10px 12px;background:#1f2238;color:#f4f4f4;
  border:2px solid #ffcd75;box-shadow:4px 4px 0 rgba(0,0,0,.5);font:inherit;font-size:15px;display:flex;flex-direction:column;gap:8px}
.f4a-pop b.f4a-h{font-weight:normal;color:#ffcd75}
.f4a-row{display:grid;grid-template-columns:34px 1fr 38px;align-items:center;gap:6px}
.f4a-row button{width:34px;height:30px;padding:0;border:0;background:#333c57;color:inherit;font-size:16px;cursor:pointer}
.f4a-row button:hover{background:#41a6f6}
.f4a-row span{text-align:right;font-variant-numeric:tabular-nums;opacity:.85}
.f4a-row label{display:flex;flex-direction:column;gap:2px;font-size:13px;opacity:.95}
.f4a-row input{width:100%;accent-color:#ffcd75;margin:0;cursor:pointer}`;
    document.head.append(s);
  }
  const icon = k => (k === 'music' ? (lv.music > 0 ? '🎵' : '🔕') : k === 'voice' ? (lv.voice > 0 ? '🗣️' : '🤐') : lv.sfx > 0 ? (lv.sfx > 0.5 ? '🔊' : '🔉') : '🔇');
  function button(btn, opts = {}) {
    if (!btn) return;
    const lang = () => (typeof opts.lang === 'function' ? opts.lang() : opts.lang) === 'vi' ? 'vi' : 'en';
    const kinds = [opts.music === false ? '' : 'music', 'sfx', opts.voice ? 'voice' : ''].filter(Boolean);
    const last = { music: lv.music || 0.7, sfx: lv.sfx || 0.8, voice: lv.voice || 1 };
    let pop = null;
    const label = () => {
      const t = TXT[lang()];
      const quiet = kinds.every(k => lv[k] === 0);
      btn.textContent = quiet ? '🔇' : kinds.includes('music') && lv.music > 0 ? '🎵' : icon('sfx');
      btn.title = t.title;
      btn.setAttribute('aria-label', t.title);
      btn.setAttribute('aria-expanded', String(!!pop));
    };
    function close() {
      if (!pop) return;
      pop.remove();
      pop = null;
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('keydown', esc, true);
      label();
    }
    const outside = e => pop && !pop.contains(e.target) && e.target !== btn && close();
    const esc = e => e.key === 'Escape' && close();
    function open() {
      style();
      const t = TXT[lang()];
      pop = document.createElement('div');
      pop.className = 'f4a-pop';
      pop.setAttribute('role', 'dialog');
      pop.setAttribute('aria-label', t.title);
      const h = document.createElement('b');
      h.className = 'f4a-h';
      h.textContent = t.title;
      pop.append(h);
      kinds.forEach(k => {
        const row = document.createElement('div');
        row.className = 'f4a-row';
        const mb = document.createElement('button');
        mb.type = 'button';
        const lab = document.createElement('label');
        const name = document.createElement('span');
        name.style.textAlign = 'left';
        name.textContent = t[k];
        const r = document.createElement('input');
        r.type = 'range';
        r.min = '0';
        r.max = '100';
        r.step = '5';
        r.setAttribute('aria-label', t[k]);
        const val = document.createElement('span');
        const show = () => {
          r.value = String(Math.round(lv[k] * 100));
          val.textContent = `${Math.round(lv[k] * 100)}%`;
          mb.textContent = icon(k);
          mb.title = lv[k] > 0 ? t.mute : t.on;
          mb.setAttribute('aria-label', `${t[k]}: ${mb.title}`);
        };
        r.addEventListener('input', () => {
          set(k, Number(r.value) / 100);
          if (lv[k] > 0) last[k] = lv[k];
          show();
          label();
        });
        mb.addEventListener('click', () => {
          set(k, lv[k] > 0 ? 0 : last[k] || 0.7);
          show();
          label();
        });
        lab.append(name, r);
        row.append(mb, lab, val);
        pop.append(row);
        show();
      });
      document.body.append(pop);
      const b = btn.getBoundingClientRect();
      const w = pop.offsetWidth;
      pop.style.top = `${Math.round(b.bottom + 6)}px`;
      pop.style.left = `${Math.round(Math.max(6, Math.min(window.innerWidth - w - 6, b.right - w)))}px`;
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('keydown', esc, true);
      label();
    }
    btn.addEventListener('click', () => (pop ? close() : open()));
    label();
    subs.push(label);
    return { refresh: label, close };
  }

  // ---------------------------------------------------------------- music player
  // Tracks fade in and out; nothing plays until the first tap or key press (browser rule).
  function player(opts = {}) {
    const base = opts.base || './assets/music/';
    const levels = opts.levels || {};
    const once = opts.once || [];
    const els = {};
    let cur = '';
    let want = '';
    let unlocked = false;
    let muted = false;
    const level = n => (levels[n] == null ? 0.2 : levels[n]) * lv.music;
    function get(n) {
      if (!els[n]) {
        const a = new Audio(`${base}${n}.mp3`);
        a.loop = !once.includes(n);
        a.preload = 'auto';
        a.volume = 0;
        els[n] = a;
      }
      return els[n];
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
    function apply() {
      const next = unlocked && !muted && lv.music > 0 ? want : '';
      if (next === cur) {
        if (cur) fade(get(cur), level(cur), 300);
        return;
      }
      if (cur) {
        const old = get(cur);
        fade(old, 0, 900, () => old.pause());
      }
      cur = next;
      if (!next) return;
      const a = get(next);
      a.currentTime = 0;
      a.volume = 0;
      const p = a.play();
      if (p && p.catch) p.catch(() => (cur = ''));
      fade(a, level(next), 1200);
    }
    const unlock = () => {
      if (unlocked) return;
      unlocked = true;
      apply();
    };
    window.addEventListener('pointerdown', unlock, true);
    window.addEventListener('keydown', unlock, true);
    subs.push(apply);
    return {
      play(n) {
        want = n || '';
        apply();
      },
      mute(on) {
        muted = !!on;
        apply();
      },
    };
  }

  window.F4TAudio = {
    get music() {
      return lv.music;
    },
    get sfx() {
      return lv.sfx;
    },
    get voice() {
      return lv.voice;
    },
    set,
    onChange: fn => subs.push(fn),
    button,
    player,
  };
})();

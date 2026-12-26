// In-game feedback, sent to the author's Google Form (answers land in a Google Sheet).
// Free4Talk's app iframe cannot open links (no allow-popups), but it can still POST:
// Google Forms takes a no-cors POST to /formResponse. The reply is opaque, so a sent
// message is assumed delivered once the request leaves without a network error.
// Same file in every app folder; keep the copies identical.
(function () {
  const FORM = {
    // "Free4Talk games feedback (quangbm0807)", owned by the author; answers go to a Google Sheet.
    action: 'https://docs.google.com/forms/d/e/1FAIpQLScuf8TNY-MHfbK0iHB4dw8m6kmmDAbFd24wL2moZc6jNek_Xg/formResponse',
    game: 'entry.1446694549',
    kind: 'entry.1937061045',
    text: 'entry.1268056351',
    lang: 'entry.2088869270',
    image: 'entry.967199501', // optional screenshot link
  };
  const MAX = 500;
  const GAP_MS = 30000;
  const SEND_MS = 20000; // no answer from the network by then: give up, so the player can try again
  const LAST_KEY = 'f4t-feedback-last';

  const L = {
    en: {
      btn: 'Send feedback',
      rateQ: 'How do you like this game overall?',
      faces: ['Loved it', 'Good', 'Okay', 'Not fun'],
      rateSkip: 'Skip',
      rateMore: 'Thanks! Anything I should fix or add? (optional)',
      rateSend: 'Send',
      rateDone: 'Thanks, noted! ♥',
      title: 'Feedback for the author',
      kinds: [
        ['Bug', '🐞 Bug'],
        ['Idea', '💡 Idea'],
        ['Word idea', '🔤 Word idea'],
        ['New game', '🎮 New game idea'],
        ['Other', '💬 Other'],
      ],
      ph: 'What happened, or what would you like? (no personal info please)',
      phGame: 'Your game idea: how it plays, how many players, what makes it fun in a voice room…',
      send: 'Send',
      cancel: 'Cancel',
      sending: 'Sending…',
      thanks: 'Thanks! The author will read it.',
      fail: 'Could not send. Check your connection and try again.',
      wait: s => `Please wait ${s}s before sending again.`,
      empty: 'Write a few words first.',
      blocked: w => `Please keep it polite: "${w}" can't be sent.`,
      img: 'Screenshot link (optional): Imgur, Google Drive…',
      badImg: 'The image link should start with http.',
    },
    vi: {
      btn: 'Góp ý',
      rateQ: 'Bạn thấy game này thế nào?',
      faces: ['Rất thích', 'Vui', 'Tạm được', 'Chưa vui'],
      rateSkip: 'Bỏ qua',
      rateMore: 'Cảm ơn bạn! Có gì muốn mình sửa hay thêm không? (không bắt buộc)',
      rateSend: 'Gửi',
      rateDone: 'Cảm ơn, mình ghi nhận rồi! ♥',
      title: 'Góp ý cho tác giả',
      kinds: [
        ['Bug', '🐞 Báo lỗi'],
        ['Idea', '💡 Ý tưởng'],
        ['Word idea', '🔤 Gợi ý từ'],
        ['New game', '🎮 Ý tưởng game mới'],
        ['Other', '💬 Khác'],
      ],
      ph: 'Bạn gặp chuyện gì, hay muốn thêm gì? (đừng ghi thông tin cá nhân)',
      phGame: 'Ý tưởng game của bạn: chơi thế nào, mấy người, vui ở chỗ nào khi nói chuyện trong phòng…',
      send: 'Gửi',
      cancel: 'Huỷ',
      sending: 'Đang gửi…',
      thanks: 'Cảm ơn bạn! Tác giả sẽ đọc góp ý này.',
      fail: 'Không gửi được. Kiểm tra mạng rồi thử lại.',
      wait: s => `Đợi ${s}s rồi gửi tiếp nhé.`,
      empty: 'Viết vài chữ đã nhé.',
      blocked: w => `Góp ý lịch sự nhé: không gửi được "${w}".`,
      img: 'Link ảnh chụp màn hình (không bắt buộc): Imgur, Google Drive…',
      badImg: 'Link ảnh phải bắt đầu bằng http.',
    },
  };

  const CSS = `
.fb-back{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;padding:16px;background:rgba(10,12,24,.72)}
.fb-box{width:min(440px,100%);display:flex;flex-direction:column;gap:10px;padding:16px;background:#232640;color:#f4f4f4;border:3px solid #73eff7;text-align:left;font:inherit}
.fb-box h3{margin:0;font-size:18px}
.fb-kinds{display:flex;flex-wrap:wrap;gap:6px}
.fb-kinds button,.fb-row button{font:inherit;font-size:13px;padding:5px 10px;cursor:pointer;border:2px solid #566c86;border-radius:0;background:transparent;color:#f4f4f4}
.fb-kinds button[aria-pressed=true]{border-color:#73eff7;background:#73eff7;color:#1a1c2c}
.fb-img{font:inherit;font-size:13px;padding:6px 8px;border:2px solid #566c86;border-radius:0;background:#1a1c2c;color:#f4f4f4}
.fb-box textarea{font:inherit;font-size:14px;min-height:110px;resize:vertical;padding:8px;border:2px solid #566c86;border-radius:0;background:#1a1c2c;color:#f4f4f4}
.fb-meta{font-size:12px;opacity:.7;display:flex;justify-content:space-between;gap:8px}
.fb-row{display:flex;justify-content:flex-end;gap:8px}
.fb-row .fb-send{border-color:#38b764;background:#38b764;color:#1a1c2c;font-weight:700}
.fb-row button:disabled{opacity:.5;cursor:default}
.fb-open{font:inherit;font-size:12px;padding:3px 10px;cursor:pointer;border:2px solid #ffcd75;border-radius:0;background:transparent;color:#ffcd75}
.fb-open:hover{background:#ffcd75;color:#1a1c2c}
.fb-rate{width:100%;display:flex;flex-direction:column;align-items:center;gap:8px;margin:6px 0 2px;padding:10px 12px;border:2px dashed #566c86;text-align:center}
.fb-rate-q{font-weight:700}
.fb-faces{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.fb-faces button{font-size:26px;line-height:1;padding:6px 10px;cursor:pointer;border:2px solid #566c86;border-radius:0;background:#1a1c2c}
.fb-faces button:hover,.fb-faces button:focus-visible{border-color:#ffcd75;background:#333c57}
.fb-rate .fb-skip{font:inherit;font-size:12px;cursor:pointer;border:0;background:none;color:inherit;opacity:.6;text-decoration:underline}
.fb-rate textarea{width:100%;font:inherit;font-size:14px;min-height:60px;resize:vertical;padding:6px 8px;border:2px solid #566c86;border-radius:0;background:#1a1c2c;color:#f4f4f4}
.fb-rate .fb-send{font:inherit;font-size:13px;padding:5px 12px;cursor:pointer;border:2px solid #38b764;border-radius:0;background:#38b764;color:#1a1c2c;font-weight:700}`;

  function h(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function lastSent() {
    try {
      const at = Number(localStorage.getItem(LAST_KEY)) || 0;
      return at > Date.now() ? 0 : at; // the clock was ahead back then: do not lock sending until it catches up
    } catch (e) {
      return 0;
    }
  }
  function markSent() {
    try {
      localStorage.setItem(LAST_KEY, String(Date.now()));
    } catch (e) {
      /* storage blocked: no rate limit memory */
    }
  }
  function injectCss() {
    if (document.getElementById('fb-css')) return;
    const s = h('style');
    s.id = 'fb-css';
    s.textContent = CSS;
    document.head.append(s);
  }

  async function submit(fields, keepalive = false) {
    const body = new URLSearchParams();
    body.set(FORM.game, fields.game);
    body.set(FORM.kind, fields.kind);
    body.set(FORM.text, fields.text);
    body.set(FORM.lang, fields.lang);
    if (FORM.image && fields.image) body.set(FORM.image, fields.image);
    const stop = new AbortController();
    const late = setTimeout(() => stop.abort(), SEND_MS);
    try {
      await fetch(FORM.action, { method: 'POST', mode: 'no-cors', body, keepalive, signal: stop.signal });
    } finally {
      clearTimeout(late);
    }
  }

  // Optional: check(text) returns a message to show instead of sending (the app's own rules);
  // onSent(text) runs once the message has left. tag: { type, note } files the message under its own Type instead of
  // asking for one; note is one line of the game's own numbers, put under the message.
  // Rude words are refused when wordguard.js is loaded.
  // A blocked word is logged (Type "Blocked": the word only, never the rest of the message) once per word
  // per page, so the author can review what the filter stops. On a local test server it goes to the console.
  const loggedBad = new Set();
  function rude(text, game, lang, where) {
    const w = window.F4TWordGuard ? window.F4TWordGuard.check(text) : '';
    if (w && !loggedBad.has(w)) {
      loggedBad.add(w);
      const row = { game, kind: 'Blocked', text: `${who()}; where=${where}; word=${w}`, lang: lang || 'en' };
      if (isLocal || !FORM.action) console.info('[feedback] blocked', row.text);
      else submit(row).catch(() => {});
    }
    return w;
  }
  // One dialog and one message on its way at a time: closing the dialog does not call the message back,
  // so without `busy` a second one could be sent (and paid for) before the first has been counted.
  let busy = false;
  function open({ game, lang, check, onSent, tag }) {
    const shown = document.querySelector('.fb-back textarea');
    if (shown) return shown.focus();
    injectCss();
    const t = L[lang] || L.en;
    const back = h('div', 'fb-back');
    const box = h('div', 'fb-box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', t.title);
    const close = () => back.remove();
    back.addEventListener('click', e => e.target === back && close());
    back.addEventListener('keydown', e => e.key === 'Escape' && close());

    let kind = tag ? tag.type : t.kinds[0][0];
    const kinds = h('div', 'fb-kinds');
    (tag ? [] : t.kinds).forEach(([value, label]) => {
      const b = h('button', null, label);
      b.type = 'button';
      b.setAttribute('aria-pressed', String(value === kind));
      b.onclick = () => {
        kind = value;
        ta.placeholder = value === 'New game' ? t.phGame : t.ph;
        kinds.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
      };
      kinds.append(b);
    });

    const ta = h('textarea');
    ta.maxLength = MAX;
    ta.placeholder = t.ph;
    const img = h('input', 'fb-img');
    img.type = 'url';
    img.maxLength = 300;
    img.placeholder = t.img;
    const status = h('span');
    const count = h('span', null, `0/${MAX}`);
    ta.oninput = () => (count.textContent = `${ta.value.length}/${MAX}`);
    const meta = h('div', 'fb-meta');
    meta.append(status, count);

    const cancel = h('button', null, t.cancel);
    cancel.type = 'button';
    cancel.onclick = close;
    const send = h('button', 'fb-send', t.send);
    send.type = 'button';
    send.onclick = async () => {
      const text = ta.value.trim();
      if (!text) return (status.textContent = t.empty);
      const image = img.value.trim();
      if (image && !/^https?:\/\//i.test(image)) return (status.textContent = t.badImg);
      const bad = rude(`${text} ${image}`, game, lang, 'feedback');
      if (bad) return (status.textContent = t.blocked(bad));
      const why = check ? check(text) : '';
      if (why) return (status.textContent = why);
      const left = Math.ceil((lastSent() + GAP_MS - Date.now()) / 1000);
      if (left > 0) return (status.textContent = t.wait(left));
      if (busy) return (status.textContent = t.sending);
      busy = true;
      send.disabled = true;
      status.textContent = t.sending;
      try {
        await submit({ game, kind, text: `${text.slice(0, MAX)}${tag && tag.note ? `\n(${tag.note})` : ''}\n[${who()}]`, lang, image });
      } catch (e) {
        status.textContent = t.fail;
        send.disabled = false;
        return;
      } finally {
        busy = false;
      }
      markSent();
      box.replaceChildren(h('h3', null, t.thanks));
      setTimeout(close, 1800);
      if (onSent) onSent(text);
    };
    const row = h('div', 'fb-row');
    row.append(cancel, send);

    box.append(h('h3', null, t.title), kinds, ta, img, meta, row);
    back.append(box);
    document.body.append(back);
    ta.focus();
  }

  // A small button for the author card; null until the form is configured.
  function button({ game, lang }) {
    if (!FORM.action) return null;
    injectCss();
    const t = L[lang] || L.en;
    const b = h('button', 'fb-open', t.btn);
    b.type = 'button';
    b.onclick = () => open({ game, lang });
    return b;
  }

  // ---------------------------------------------------------------- play stats
  // So the author can tell whether people play: after 5 minutes with the app open, each
  // player sends one row (Type "Play"): codes, minutes, role, room size, owner's code.
  // Leaving later sends a second row (Type "Play end") with the total time, best effort.
  // Nothing is sent outside Free4Talk (no ME message) or from a local test server.
  //
  // Who is who: `id` is this browser's own random code, made here once and kept in localStorage.
  // Every game shares it (same origin), unlike the code Free4Talk hands each app, which can change.
  // It is pure chance (no fingerprint, no nickname). `sid` names one page load, so a "Play" and its
  // "Play end" pair up exactly. `f4t` is Free4Talk's code: it ties rows sent before `id` was ours.
  // `id=` stays first in every row: the Sheet reads it by position.
  const PLAY_AFTER_MS = 5 * 60 * 1000;
  const startedAt = Date.now();
  const CID_KEY = 'f4t-cid';
  function code(n) {
    const abc = 'abcdefghijkmnpqrstuvwxyz23456789'; // 32 letters, no look-alikes: one byte maps evenly
    return [...crypto.getRandomValues(new Uint8Array(n))].map(b => abc[b & 31]).join('');
  }
  const sid = code(8);
  // '' when storage is blocked: a code that dies with the page would count as a new player each time
  const cid = (() => {
    try {
      const old = localStorage.getItem(CID_KEY);
      if (/^u-[a-z0-9]{12}$/.test(old || '')) return old;
      const fresh = `u-${code(12)}`;
      localStorage.setItem(CID_KEY, fresh);
      return localStorage.getItem(CID_KEY) === fresh ? fresh : '';
    } catch (e) {
      return '';
    }
  })();
  const who = () => `id=${cid || play.id || '-'}; sid=${sid}; f4t=${play.id || '-'}`;
  const play = { id: '', role: '', room: 0, host: '', sent: false, ended: false };
  const isLocal = /^(localhost|127\.0\.0\.1)$/i.test(location.hostname);

  window.addEventListener('free4talk:me', e => {
    const d = (e.detail && e.detail.data) || {};
    play.id = String(d.id || '');
    play.role = String(d.role || '');
    if (play.role === 'OWNER') play.host = play.id;
  });
  window.addEventListener('free4talk:participant-list', e => {
    const d = e.detail && e.detail.data;
    if (!Array.isArray(d)) return;
    play.room = d.length + 1; // the list leaves out yourself
    // The owner's code names the room session, so a player who reloads counts once.
    const owner = d.find(p => p && p.role === 'OWNER');
    if (owner && owner.id) play.host = String(owner.id);
  });

  function playRow(kind) {
    const minutes = Math.round((Date.now() - startedAt) / 60000);
    return {
      game: document.title,
      kind,
      text: `${who()}; minutes=${minutes}; role=${play.role}; room=${play.room}; host=${play.host || '-'}`,
      lang: (document.documentElement.lang || 'en').slice(0, 2),
    };
  }
  function canSend() {
    return !!(FORM.action && play.id && !isLocal);
  }

  // A row the game sends by itself, no dialog (its Type decides whether the author gets an email).
  // Resolves to true once it has left; the game must see to it that it is sent only once.
  async function report({ game, type, text, lang }) {
    if (isLocal) console.info('[feedback] report', type, text);
    if (!canSend()) return false;
    try {
      await submit({ game, kind: type, text: `${text}\n[${who()}]`, lang: lang || 'en' });
      return true;
    } catch (e) {
      return false;
    }
  }

  setTimeout(() => {
    if (!canSend()) return;
    play.sent = true;
    submit(playRow('Play')).catch(() => {});
  }, PLAY_AFTER_MS);
  window.addEventListener('pagehide', () => {
    if (!play.sent || play.ended || !canSend()) return;
    play.ended = true;
    submit(playRow('Play end'), true).catch(() => {});
  });

  // ---------------------------------------------------------------- end-of-game rating
  // One tap on the game-over card, at most once a day per game on this browser.
  // The tap sends Type "Rating" (score 1-4) right away; the optional note that follows
  // goes as a second row, Type "Rating comment", which is the only one worth an email.
  const RATE_KEY = 'f4t-rated-';
  function ratedToday(game) {
    try {
      return localStorage.getItem(RATE_KEY + game) === new Date().toDateString();
    } catch (e) {
      return false;
    }
  }
  function markRated(game) {
    try {
      localStorage.setItem(RATE_KEY + game, new Date().toDateString());
    } catch (e) {
      /* storage blocked: may ask again */
    }
  }
  function rateRow(game, kind, text, lang) {
    return {
      game,
      kind,
      text: `${who()}; ${text}`,
      lang: lang || 'en',
    };
  }
  function rateCard({ game, lang }) {
    if (!FORM.action || ratedToday(game)) return null;
    injectCss();
    const t = L[lang] || L.en;
    const box = h('div', 'fb-rate');
    const faces = h('div', 'fb-faces');
    [4, 3, 2, 1].forEach((score, i) => {
      const b = h('button', null, ['😍', '🙂', '😐', '🙁'][i]);
      b.type = 'button';
      b.title = t.faces[i];
      b.setAttribute('aria-label', t.faces[i]);
      b.onclick = () => {
        markRated(game);
        if (!isLocal) submit(rateRow(game, 'Rating', `score=${score}`, lang)).catch(() => {});
        const ta = h('textarea');
        ta.maxLength = MAX;
        const send = h('button', 'fb-send', t.rateSend);
        send.type = 'button';
        send.onclick = () => {
          const text = ta.value.trim().slice(0, MAX);
          const bad = rude(text, game, lang, 'rating');
          if (bad) return box.querySelector('.fb-rate-q') && (box.querySelector('.fb-rate-q').textContent = t.blocked(bad));
          if (text && !isLocal) submit(rateRow(game, 'Rating comment', `score=${score}; text=${text}`, lang)).catch(() => {});
          box.replaceChildren(h('span', null, t.rateDone));
        };
        box.replaceChildren(h('span', 'fb-rate-q', t.rateMore), ta, send);
        ta.focus();
      };
      faces.append(b);
    });
    const skip = h('button', 'fb-skip', t.rateSkip);
    skip.type = 'button';
    skip.onclick = () => {
      markRated(game);
      box.remove();
    };
    box.append(h('span', 'fb-rate-q', t.rateQ), faces, skip);
    return box;
  }

  window.F4TFeedback = { open, button, rateCard, who, report };
})();

// Moonbase Mole: task minigames. Each one is built from plain DOM and pointer events, so
// mouse and touch work the same. open() puts a task in a host element and calls onDone once.
(function () {
  const { el } = window.F4TKit;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const svg = (tag, attrs = {}) => {
    const e = document.createElementNS(SVGNS, tag);
    Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v));
    return e;
  };
  const shuffle = a => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const shake = e => {
    e.classList.remove('tk-shake');
    void e.offsetWidth;
    e.classList.add('tk-shake');
  };

  const KINDS = {};

  // Connect each plug on the left to the plug of the same colour on the right:
  // drag from one to the other, or tap one then the other.
  KINDS.wires = (box, api) => {
    const COLS = ['#e43b44', '#3b5dc9', '#ffcd75', '#f77bb5'];
    const right = shuffle([0, 1, 2, 3]);
    const s = svg('svg', { viewBox: '0 0 280 200', class: 'tk-wires' });
    const ly = i => 34 + i * 44;
    const lines = svg('g');
    s.append(svg('rect', { x: 0, y: 0, width: 280, height: 200, fill: '#232640' }), lines);
    const done = new Set();
    const lp = [];
    const rp = [];
    COLS.forEach((c, i) => {
      const a = svg('rect', { x: 8, y: ly(i) - 12, width: 34, height: 24, fill: c, stroke: '#1a1c2c', 'stroke-width': 3, 'data-l': i });
      const b = svg('rect', { x: 238, y: ly(right.indexOf(i)) - 12, width: 34, height: 24, fill: c, stroke: '#1a1c2c', 'stroke-width': 3, 'data-r': i });
      lp.push(a);
      rp.push(b);
      s.append(a, b);
    });
    const live = svg('line', { stroke: '#f4f4f4', 'stroke-width': 8, 'stroke-linecap': 'square', visibility: 'hidden' });
    s.append(live);
    let sel = -1;
    let dragging = false;
    const pt = e => {
      const m = s.getScreenCTM();
      if (!m) return { x: 0, y: 0 };
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      return { x: p.x, y: p.y };
    };
    const nearRight = p => {
      if (p.x < 200) return -1;
      let best = -1;
      let bd = 30;
      COLS.forEach((c, i) => {
        const d = Math.abs(ly(right.indexOf(i)) - p.y);
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    const nearLeft = p => {
      if (p.x > 80) return -1;
      const i = Math.round((p.y - 34) / 44);
      return i >= 0 && i < 4 && Math.abs(ly(i) - p.y) < 22 ? i : -1;
    };
    const connect = (i, j) => {
      live.setAttribute('visibility', 'hidden');
      lp.forEach(r => r.setAttribute('stroke', '#1a1c2c'));
      if (i !== j) {
        api.sound.bad();
        shake(box);
        return;
      }
      done.add(i);
      lines.append(svg('line', { x1: 42, y1: ly(i), x2: 238, y2: ly(right.indexOf(i)), stroke: COLS[i], 'stroke-width': 8 }));
      api.sound.good();
      if (done.size === 4) api.done();
    };
    s.addEventListener('pointerdown', e => {
      const p = pt(e);
      const l = nearLeft(p);
      if (l >= 0 && !done.has(l)) {
        sel = l;
        dragging = true;
        s.setPointerCapture(e.pointerId);
        lp.forEach((r, i) => r.setAttribute('stroke', i === l ? '#f4f4f4' : '#1a1c2c'));
        live.setAttribute('x1', 42);
        live.setAttribute('y1', ly(l));
        live.setAttribute('x2', p.x);
        live.setAttribute('y2', p.y);
        live.setAttribute('stroke', COLS[l]);
        live.setAttribute('visibility', 'visible');
        api.sound.click();
        return;
      }
      const r = nearRight(p);
      if (r >= 0 && sel >= 0 && !done.has(r)) {
        connect(sel, r);
        sel = -1;
      }
    });
    s.addEventListener('pointermove', e => {
      if (!dragging) return;
      const p = pt(e);
      live.setAttribute('x2', p.x);
      live.setAttribute('y2', p.y);
    });
    const up = e => {
      if (!dragging) return;
      dragging = false;
      const p = pt(e);
      const r = nearRight(p);
      if (r >= 0 && !done.has(r)) {
        connect(sel, r);
        sel = -1;
      } else if (nearLeft(p) === sel) {
        // a tap: keep the plug selected and wait for a tap on the right
        live.setAttribute('x2', 42);
        live.setAttribute('y2', ly(sel));
      } else {
        sel = -1;
        live.setAttribute('visibility', 'hidden');
        lp.forEach(rr => rr.setAttribute('stroke', '#1a1c2c'));
      }
    };
    s.addEventListener('pointerup', up);
    s.addEventListener('pointercancel', up);
    box.append(s);
  };

  // Tap 1 to 9 in order.
  KINDS.numbers = (box, api) => {
    const grid = el('div', 'tk-grid');
    let next = 1;
    const btns = [];
    shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]).forEach(n => {
      const b = el('button', 'tk-key num', String(n));
      b.type = 'button';
      b.onpointerdown = e => {
        e.preventDefault();
        if (b.classList.contains('on')) return;
        if (n === next) {
          b.classList.add('on');
          api.sound.tone([400 + n * 60], 0.05, 'square', 0.03);
          next += 1;
          if (next > 9) api.done();
        } else {
          api.sound.bad();
          shake(grid);
          next = 1;
          btns.forEach(x => x.classList.remove('on'));
        }
      };
      btns.push(b);
      grid.append(b);
    });
    box.append(grid);
  };

  // Hold the button until the bar is full. Letting go pauses it.
  KINDS.hold = (box, api, opt = {}) => {
    const ms = opt.ms || 3000;
    const bar = el('div', 'tk-bar');
    const fill = el('b');
    bar.append(fill);
    const b = el('button', 'tk-holdbtn', opt.label || api.tr('tk.hold'));
    b.type = 'button';
    let held = false;
    let got = 0;
    let last = 0;
    let raf = 0;
    const loop = t => {
      if (held) {
        got += Math.min(100, t - (last || t));
        last = t;
        fill.style.width = `${Math.min(100, (got / ms) * 100)}%`;
        if (got >= ms) {
          held = false;
          b.disabled = true;
          api.done();
          return;
        }
      }
      raf = requestAnimationFrame(loop);
    };
    const on = e => {
      e.preventDefault();
      held = true;
      last = 0;
      b.classList.add('on');
      try {
        b.setPointerCapture(e.pointerId);
      } catch (err) {
        /* already released */
      }
      api.sound.click();
    };
    const off = () => {
      held = false;
      b.classList.remove('on');
    };
    b.addEventListener('pointerdown', on);
    b.addEventListener('pointerup', off);
    b.addEventListener('pointercancel', off);
    b.addEventListener('lostpointercapture', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
    raf = requestAnimationFrame(loop);
    box.append(bar, b);
    return () => cancelAnimationFrame(raf);
  };

  // Stop the moving needle inside the green zone three times.
  KINDS.calib = (box, api) => {
    const track = el('div', 'tk-track');
    const zone = el('i', 'tk-zone');
    const needle = el('b', 'tk-needle');
    track.append(zone, needle);
    const dots = el('div', 'tk-dots');
    const marks = [0, 1, 2].map(() => {
      const d = el('i');
      dots.append(d);
      return d;
    });
    let hits = 0;
    let zx = 0;
    let zw = 22;
    const place = () => {
      zw = 22 - hits * 4;
      zx = 8 + Math.random() * (84 - zw);
      zone.style.left = `${zx}%`;
      zone.style.width = `${zw}%`;
    };
    place();
    let pos = 0;
    let dir = 1;
    let last = 0;
    let raf = 0;
    const loop = t => {
      const dt = Math.min(50, t - (last || t));
      last = t;
      pos += dir * dt * (0.06 + hits * 0.02);
      if (pos > 100) {
        pos = 100;
        dir = -1;
      }
      if (pos < 0) {
        pos = 0;
        dir = 1;
      }
      needle.style.left = `${pos}%`;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const stop = el('button', 'btn go', api.tr('tk.stop'));
    stop.type = 'button';
    stop.onpointerdown = e => {
      e.preventDefault();
      if (hits >= 3) return;
      if (pos >= zx && pos <= zx + zw) {
        marks[hits].classList.add('on');
        hits += 1;
        api.sound.good();
        if (hits >= 3) {
          cancelAnimationFrame(raf);
          api.done();
          return;
        }
        place();
      } else {
        api.sound.bad();
        shake(track);
      }
    };
    box.append(track, dots, stop);
    return () => cancelAnimationFrame(raf);
  };

  // Watch the pads light up, then tap them in the same order.
  KINDS.simon = (box, api) => {
    const grid = el('div', 'tk-grid pads');
    const COLS = ['#e43b44', '#ffcd75', '#a7f070', '#73eff7', '#3b5dc9', '#f77bb5', '#ef7d57', '#38b764', '#94b0c2'];
    const pads = COLS.map((c, i) => {
      const b = el('button', 'tk-pad');
      b.type = 'button';
      b.style.setProperty('--c', c);
      b.onpointerdown = e => {
        e.preventDefault();
        press(i);
      };
      grid.append(b);
      return b;
    });
    const msg = el('p', 'tk-msg', api.tr('tk.watch'));
    const seq = Array.from({ length: 4 }, () => Math.floor(Math.random() * 9));
    let at = 0;
    let input = false;
    const timers = [];
    const flash = (i, ms = 380) => {
      pads[i].classList.add('lit');
      api.sound.tone([300 + i * 70], 0.12, 'triangle', 0.04);
      timers.push(setTimeout(() => pads[i].classList.remove('lit'), ms));
    };
    const play = () => {
      input = false;
      at = 0;
      msg.textContent = api.tr('tk.watch');
      seq.forEach((p, k) => timers.push(setTimeout(() => flash(p), 600 + k * 560)));
      timers.push(
        setTimeout(() => {
          input = true;
          msg.textContent = api.tr('tk.repeat');
        }, 600 + seq.length * 560)
      );
    };
    function press(i) {
      if (!input) return;
      flash(i, 200);
      if (seq[at] !== i) {
        input = false;
        api.sound.bad();
        shake(grid);
        timers.push(setTimeout(play, 700));
        return;
      }
      at += 1;
      if (at >= seq.length) {
        input = false;
        api.done();
      }
    }
    play();
    box.append(msg, grid);
    return () => timers.forEach(clearTimeout);
  };

  // Tap every lump of moon dust out of the filter.
  KINDS.clean = (box, api) => {
    const area = el('div', 'tk-area');
    let left = 7;
    for (let i = 0; i < 7; i++) {
      const d = el('button', 'tk-dust');
      d.type = 'button';
      d.style.left = `${6 + Math.random() * 78}%`;
      d.style.top = `${8 + Math.random() * 70}%`;
      d.style.setProperty('--r', `${Math.floor(Math.random() * 4) * 90}deg`);
      d.onpointerdown = e => {
        e.preventDefault();
        if (d.classList.contains('gone')) return;
        d.classList.add('gone');
        api.sound.tone([700 + left * 40], 0.05, 'square', 0.03);
        left -= 1;
        if (!left) api.done();
      };
      area.append(d);
    }
    box.append(area);
  };

  let cleanup = null;
  function close(host) {
    if (cleanup) cleanup();
    cleanup = null;
    if (host) {
      host.replaceChildren();
      host.hidden = true;
    }
  }
  // api: { tr, sound, onDone, onClose } · opt: { title, hint, label, ms }
  function open(kind, host, api, opt = {}) {
    close(host);
    host.hidden = false;
    const card = el('div', `tk tk-${kind}`);
    const head = el('div', 'tk-head');
    head.append(el('b', null, opt.title || api.tr(`task.${kind}`)));
    const x = el('button', 'tk-x', '✕');
    x.type = 'button';
    x.title = api.tr('tk.close');
    x.onclick = () => {
      close(host);
      api.onClose && api.onClose();
    };
    head.append(x);
    const hint = el('p', 'tk-hint', opt.hint || api.tr(`hint.${kind}`));
    const body = el('div', 'tk-body');
    card.append(head, hint, body);
    host.replaceChildren(card);
    let finished = false;
    const done = () => {
      if (finished) return;
      finished = true;
      card.classList.add('tk-ok');
      // the card stays up for a moment: no more taps, and ✕ can no longer cancel it
      body.style.pointerEvents = 'none';
      x.disabled = true;
      api.sound.tone([523, 784, 1046], 0.09, 'triangle', 0.05);
      setTimeout(() => {
        // a meeting may have closed the card, or another one may be up by now: leave that one alone
        if (host.contains(card)) close(host);
        api.onDone && api.onDone();
      }, 550);
    };
    cleanup = (KINDS[kind] || KINDS.hold)(body, { ...api, done }, opt) || null;
  }

  window.MoonTasks = { open, close, KINDS: Object.keys(KINDS) };
})();

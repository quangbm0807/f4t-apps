// Achievements and unlockable looks, shared by the versus games (identical copy in each app).
// Each browser keeps its own record in localStorage: nothing about it goes over the network
// except the look a player picks, which the game sends to the host so everyone sees it.
//
//   const P = F4TProgress.create({ key, lookKey, lang, toast, rec, badges, looks, onLook, onChange, line })
//   badges: [{ id, icon, need: [stat, n], name: [en, vi], how: [en, vi] }]
//   looks:  [{ id, badge }]   id is a hat from F4TProgress.HATS (or any id with an img), badge unlocks it
//   P.set({stat: value}) / P.add({stat: n}) / P.max({stat: n}) update the record and announce unlocks
//   (pass true as a second argument to skip the toasts).
(function () {
  // 11 x 5 pixel hats. The bottom row sits on the top of the head.
  const PAL = { o: '#1a1c2c', r: '#e43b44', w: '#f4f4f4', l: '#c0cbdc', u: '#3b5dc9', y: '#ffcd75', p: '#f77bb5', n: '#38b764', k: '#333c57', m: '#94b0c2', c: '#73eff7', v: '#8b4fd1', b: '#8f563b', h: '#5d275d', g: '#a7f070', e: '#ef7d57' };
  const HATS = {
    cap: ['...........', '...........', '...ooooo...', '..orrrrro..', '.orrrrrrrro'],
    beanie: ['.....w.....', '....ooo....', '...ouuuo...', '..ouuuuuo..', '.owlwlwlwo.'],
    party: ['.....y.....', '....opo....', '...opypo...', '..opppypo..', '.oypppppyo.'],
    flower: ['...........', '...p.p.....', '....y......', '...p.p.....', '....n......'],
    band: ['...........', '...........', '...........', 'ooooooooooo', 'rrrrrrrrrrr'],
    horns: ['...........', '.r.......r.', '.rr.....rr.', '..rr...rr..', '...........'],
    cowboy: ['...........', '...obbbo...', '..obbbbbo..', '..ohhhhho..', 'obbbbbbbbbo'],
    propeller: ['..ccc.ccc..', '.....o.....', '....ouo....', '..ouuyuuo..', '.oyuuuuuyo.'],
    top: ['..ooooooo..', '..okkkkko..', '..okkkkko..', '..orrrrro..', 'ooooooooooo'],
    chef: ['..ooo.ooo..', '.owwwowwwo.', '.owwwwwwwo.', '..owwwwwo..', '..olllllo..'],
    santa: ['.........w.', '......orrw.', '....orrro..', '...orrrrro.', '.owwwwwwwo.'],
    viking: ['l.........l', 'lo..ooo..ol', '.lommmmmol.', '..ommmmmo..', '.oyyyyyyyo.'],
    halo: ['...........', '..yyyyyyy..', '.y.......y.', '..yyyyyyy..', '...........'],
    wizard: ['.....o.....', '....ovo....', '...ovyvo...', '..ovvvvvo..', 'ovvvvvvvvvo'],
    crown: ['...........', '..y..y..y..', '..yy.y.yy..', '..yyyyyyy..', '..yrycyry..'],
  };
  const HAT_NAMES = {
    cap: ['Cap', 'Mũ lưỡi trai'],
    beanie: ['Beanie', 'Mũ len'],
    party: ['Party hat', 'Mũ sinh nhật'],
    flower: ['Flower', 'Bông hoa'],
    band: ['Headband', 'Băng đô'],
    horns: ['Little horns', 'Sừng nhỏ'],
    cowboy: ['Cowboy hat', 'Mũ cao bồi'],
    propeller: ['Propeller cap', 'Mũ chong chóng'],
    top: ['Top hat', 'Mũ chóp cao'],
    chef: ['Chef hat', 'Mũ đầu bếp'],
    santa: ['Santa hat', 'Mũ Noel'],
    viking: ['Viking helmet', 'Mũ Viking'],
    halo: ['Halo', 'Vầng hào quang'],
    wizard: ['Wizard hat', 'Mũ phù thuỷ'],
    crown: ['Crown', 'Vương miện'],
  };
  const canv = {};
  function hat(id) {
    if (!HATS[id]) return null;
    if (canv[id]) return canv[id];
    const c = document.createElement('canvas');
    c.width = 11;
    c.height = 5;
    const g = c.getContext('2d');
    HATS[id].forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === '.') return;
        g.fillStyle = PAL[ch];
        g.fillRect(x, y, 1, 1);
      })
    );
    canv[id] = c;
    return c;
  }
  // draw a hat centred on cx with its bottom row at y (canvas pixels), px canvas pixels per hat pixel
  function drawHat(ctx, id, cx, y, px, flip = false) {
    const c = hat(id);
    if (!c) return;
    const smooth = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false;
    const w = 11 * px;
    const h = 5 * px;
    if (flip) {
      ctx.save();
      ctx.translate(Math.round(cx), 0);
      ctx.scale(-1, 1);
      ctx.drawImage(c, Math.round(-w / 2), Math.round(y - h), w, h);
      ctx.restore();
    } else ctx.drawImage(c, Math.round(cx - w / 2), Math.round(y - h), w, h);
    ctx.imageSmoothingEnabled = smooth;
  }
  const urls = {};
  function hatUrl(id, s = 3) {
    const k = `${id}|${s}`;
    if (urls[k]) return urls[k];
    const c = document.createElement('canvas');
    c.width = 11 * s;
    c.height = 5 * s;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (hat(id)) g.drawImage(hat(id), 0, 0, 11 * s, 5 * s);
    urls[k] = c.toDataURL();
    return urls[k];
  }

  let cssDone = false;
  function css() {
    if (cssDone) return;
    cssDone = true;
    const s = document.createElement('style');
    s.textContent = `
.prog { margin: 8px 0 4px; display: grid; gap: 6px; }
.prog-k { margin: 0; font-size: 11px; letter-spacing: .06em; text-transform: uppercase; opacity: .8; }
html[lang='vi'] .prog-k { text-transform: none; letter-spacing: 0; font-size: 12px; }
.prog-row { display: flex; flex-wrap: wrap; gap: 4px; }
.prog-b { position: relative; min-width: 32px; height: 32px; padding: 0 4px; border-radius: 6px; border: 2px solid rgba(255,255,255,.14); background: rgba(0,0,0,.25); color: inherit; font-size: 17px; line-height: 1; cursor: pointer; display: inline-grid; place-items: center; }
.prog-b:hover, .prog-b:focus-visible { border-color: #ffcd75; outline: none; }
.prog-b.locked { filter: grayscale(1); opacity: .38; }
.prog-b.on { border-color: #ffcd75; background: rgba(255,205,117,.18); }
.prog-b img { width: 33px; height: 15px; image-rendering: pixelated; display: block; }
.prog-b .lock { position: absolute; right: -4px; bottom: -4px; font-size: 10px; font-style: normal; filter: none; }
.prog-b.none { font-size: 14px; opacity: .8; }
.prog-line { margin: 0; font-size: 12px; opacity: .75; }
.prog-new { margin: 6px 0; padding: 8px; border-radius: 8px; background: rgba(255,205,117,.12); border: 2px dashed rgba(255,205,117,.5); display: flex; flex-wrap: wrap; gap: 6px; align-items: center; justify-content: center; }
.prog-new .k { width: 100%; margin: 0; font-size: 12px; color: #ffcd75; text-align: center; }
.prog-got { display: inline-flex; align-items: center; gap: 4px; padding: 2px 8px; border-radius: 999px; background: rgba(0,0,0,.3); font-size: 13px; }
.prog-got img { width: 22px; height: 10px; image-rendering: pixelated; }
`;
    document.head.append(s);
  }

  const mk = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  };
  const TXT = {
    badges: ['Achievements {n}/{m}', 'Thành tích {n}/{m}'],
    looks: ['Your look', 'Trang phục'],
    none: ['No hat', 'Không đội mũ'],
    newBadge: ['Achievement: {b}!', 'Thành tích mới: {b}!'],
    newLook: ['Unlocked: {h}!', 'Mở khoá: {h}!'],
    fresh: ['Unlocked this match', 'Mở khoá trong trận này'],
    lockedBy: ['Locked. Unlock with “{b}”: {how}', 'Đang khoá. Mở bằng thành tích “{b}”: {how}'],
  };

  function create(o) {
    css();
    const lang = () => (o.lang && o.lang() === 'vi' ? 1 : 0);
    const T = (k, p = {}) => (TXT[k][lang()] || '').replace(/\{(\w+)\}/g, (_, x) => (p[x] != null ? p[x] : ''));
    const pick2 = v => (Array.isArray(v) ? v[lang()] || v[0] : typeof v === 'function' ? v(lang() ? 'vi' : 'en') : String(v || ''));
    const store = {
      get(k, d) {
        try {
          const v = JSON.parse(localStorage.getItem(k) || 'null');
          return v == null ? d : v;
        } catch (err) {
          return d;
        }
      },
      set(k, v) {
        try {
          localStorage.setItem(k, JSON.stringify(v));
        } catch (err) {
          /* storage blocked: the record lasts until the tab closes */
        }
      },
    };
    const badges = o.badges || [];
    const looks = o.looks || [];
    const P = {
      rec: { ...(o.rec || {}), ...store.get(o.key, {}) },
      fresh: [], // badge ids unlocked since clearFresh()
      look: '',
    };
    P.has = (id, r = P.rec) => {
      const b = badges.find(x => x.id === id);
      return !!b && (Number(r[b.need[0]]) || 0) >= b.need[1];
    };
    P.lookOpen = (id, r = P.rec) => {
      if (!id) return true;
      const l = looks.find(x => x.id === id);
      return !!l && (!l.badge || P.has(l.badge, r));
    };
    P.badgeName = id => pick2((badges.find(x => x.id === id) || {}).name);
    P.lookName = id => {
      const l = looks.find(x => x.id === id);
      return pick2((l && l.name) || HAT_NAMES[id] || id);
    };
    const saved = store.get(o.lookKey, null);
    P.look = typeof saved === 'string' && P.lookOpen(saved) ? saved : '';
    function update(next, quiet) {
      const before = badges.filter(b => P.has(b.id)).map(b => b.id);
      P.rec = next;
      store.set(o.key, P.rec);
      const now = badges.filter(b => P.has(b.id) && !before.includes(b.id));
      if (!now.length) return now;
      now.forEach(b => !P.fresh.includes(b.id) && P.fresh.push(b.id));
      const msgs = now.map(b => `${b.icon} ${T('newBadge', { b: pick2(b.name) })}`);
      looks.filter(l => l.badge && now.some(b => b.id === l.badge)).forEach(l => msgs.push(`🎩 ${T('newLook', { h: P.lookName(l.id) })}`));
      if (o.toast && !quiet) msgs.forEach((m, i) => setTimeout(() => o.toast(m), 700 + i * 1600));
      if (o.onChange) o.onChange();
      return now;
    }
    // quiet: no toasts (the end card already lists what was unlocked)
    P.set = (change, quiet) => update({ ...P.rec, ...change }, quiet);
    P.add = (change, quiet) => {
      const r = { ...P.rec };
      Object.keys(change).forEach(k => (r[k] = (Number(r[k]) || 0) + change[k]));
      return update(r, quiet);
    };
    P.max = (change, quiet) => {
      const r = { ...P.rec };
      Object.keys(change).forEach(k => (r[k] = Math.max(Number(r[k]) || 0, change[k])));
      return update(r, quiet);
    };
    P.clearFresh = () => (P.fresh = []);
    P.pick = id => {
      if (!P.lookOpen(id)) return false;
      P.look = id;
      store.set(o.lookKey, id);
      if (o.onLook) o.onLook(id);
      if (o.onChange) o.onChange();
      return true;
    };
    P.key = () => [lang(), P.look, badges.filter(b => P.has(b.id)).length, JSON.stringify(P.rec)].join('|');
    const look = (l, s) => {
      const img = mk('img');
      img.alt = '';
      img.draggable = false;
      img.src = l && l.img ? l.img() : hatUrl(l ? l.id : '', s);
      return img;
    };
    // the lobby block: my badges (tap to see how to get one) and the looks I can wear
    P.panel = () => {
      const wrap = mk('div', 'prog');
      const got = badges.filter(b => P.has(b.id)).length;
      wrap.append(mk('p', 'prog-k', `🏅 ${T('badges', { n: got, m: badges.length })}`));
      const row = mk('div', 'prog-row');
      badges.forEach(b => {
        const open = P.has(b.id);
        const x = mk('button', `prog-b${open ? '' : ' locked'}`, b.icon);
        x.type = 'button';
        const label = `${pick2(b.name)} · ${pick2(b.how)}${open ? ' ✓' : ''}`;
        x.title = label;
        x.setAttribute('aria-label', label);
        x.onclick = () => o.toast && o.toast(`${b.icon} ${label}`);
        row.append(x);
      });
      wrap.append(row);
      if (looks.length) {
        wrap.append(mk('p', 'prog-k', `🎩 ${T('looks')}`));
        const lr = mk('div', 'prog-row');
        [{ id: '' }, ...looks].forEach(l => {
          const open = P.lookOpen(l.id);
          const x = mk('button', `prog-b${l.id ? '' : ' none'}${P.look === l.id ? ' on' : ''}${open ? '' : ' locked'}`);
          x.type = 'button';
          if (l.id) x.append(look(l));
          else x.textContent = '∅';
          const b = l.badge && badges.find(z => z.id === l.badge);
          const name = l.id ? P.lookName(l.id) : T('none');
          x.title = open ? name : `${name} · ${T('lockedBy', { b: b ? pick2(b.name) : '', how: b ? pick2(b.how) : '' })}`;
          x.setAttribute('aria-label', x.title);
          if (!open) x.append(mk('i', 'lock', '🔒'));
          x.onclick = () => {
            if (!P.pick(l.id) && o.toast) o.toast(`🔒 ${x.title}`);
          };
          lr.append(x);
        });
        wrap.append(lr);
      }
      if (o.line) {
        const t = o.line(P.rec, lang() ? 'vi' : 'en');
        if (t) wrap.append(mk('p', 'prog-line', t));
      }
      return wrap;
    };
    // the end-card block: what this match unlocked
    P.endBlock = () => {
      if (!P.fresh.length) return null;
      const box = mk('div', 'prog-new');
      box.append(mk('p', 'k', `✨ ${T('fresh')}`));
      P.fresh.forEach(id => {
        const b = badges.find(x => x.id === id);
        if (b) box.append(mk('span', 'prog-got', `${b.icon} ${pick2(b.name)}`));
        looks
          .filter(l => l.badge === id)
          .forEach(l => {
            const s = mk('span', 'prog-got');
            s.append(look(l, 2), document.createTextNode(P.lookName(l.id)));
            box.append(s);
          });
      });
      return box;
    };
    return P;
  }

  window.F4TProgress = { create, hat, drawHat, hatUrl, HATS, HAT_NAMES, valid: id => typeof id === 'string' && id.length < 24 };
})();

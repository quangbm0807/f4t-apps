// Pixel Farm, reasons to come back: the daily gift, today's and this week's jobs, medals.
// The rules live in rules.js; this file has the words and the window. app.js calls the few functions at the bottom.
(function () {
  const TEXT = {
    en: {
      'go.btn': 'Gifts', 'go.t': 'Gifts and goals', 'go.in': 'Daily gift', 'go.jobs': 'Jobs', 'go.med': 'Medals',
      'in.p': 'One gift a day. Miss a day and you simply go on from where you were.', 'in.day': 'Day {n}', 'in.go': 'Take today\'s gift', 'in.done': 'Come back in {t} for the next one', 'in.got': 'Day {n}: {c}',
      'jb.day': 'Today', 'jb.week': 'This week', 'jb.new': 'New ones in {t}', 'jb.all': 'All three done', 'jb.day1': '{n} day',
      'q.plant': 'Plant seeds', 'q.sell': 'Sell goods', 'q.chick': 'Catch chicks',
      'md.p': '{a} of {b} medals. Your neighbours see how many you have.', 'md.take': 'Take', 'md.max': 'Complete', 'md.got': 'Medal: {k}!',
      'a.level': 'Seasoned farmer', 'a.level.d': 'Reach level {n}', 'a.days': 'Early riser', 'a.days.d': 'Take {n} daily gifts',
      'a.harvest': 'Full baskets', 'a.harvest.d': 'Harvest {n} times', 'a.kinds': 'Botanist', 'a.kinds.d': 'Harvest {n} kinds of plants',
      'a.land': 'Big fields', 'a.land.d': 'Own {n} plots', 'a.beasts': 'Little ark', 'a.beasts.d': 'Keep {n} kinds of animals',
      'a.collect': 'Fresh from the barn', 'a.collect.d': 'Collect {n} animal products', 'a.pet': 'Animal friend', 'a.pet.d': 'Pet animals {n} times',
      'a.deliver': 'On the road', 'a.deliver.d': 'Deliver {n} orders', 'a.trade': 'Good business', 'a.trade.d': 'Sell {n} goods to the merchant',
      'a.help': 'Good neighbour', 'a.help.d': 'Help neighbours {n} times', 'a.gift': 'Big heart', 'a.gift.d': 'Give away {n} goods',
      'a.steal': 'Sticky fingers', 'a.steal.d': 'Snatch {n} plants', 'a.caught': 'On guard', 'a.caught.d': 'Catch {n} thieves',
      'a.star': 'Stargazer', 'a.star.d': 'Pick up {n} fallen stars', 'a.chick': 'Chick catcher', 'a.chick.d': 'Catch {n} chicks',
      help: 'The 🎁 button has a gift for every day, jobs for today and the week, and medals to collect.',
    },
    vi: {
      'go.btn': 'Quà', 'go.t': 'Quà và mục tiêu', 'go.in': 'Điểm danh', 'go.jobs': 'Nhiệm vụ', 'go.med': 'Thành tích',
      'in.p': 'Mỗi ngày một món quà. Lỡ nghỉ một ngày thì lần sau nhận tiếp, không mất chuỗi.', 'in.day': 'Ngày {n}', 'in.go': 'Nhận quà hôm nay', 'in.done': 'Quay lại sau {t} để nhận quà tiếp theo', 'in.got': 'Ngày {n}: {c}',
      'jb.day': 'Hôm nay', 'jb.week': 'Tuần này', 'jb.new': 'Đổi mới sau {t}', 'jb.all': 'Xong cả ba', 'jb.day1': '{n} ngày',
      'q.plant': 'Gieo trồng', 'q.sell': 'Bán nông sản', 'q.chick': 'Bắt gà con',
      'md.p': 'Đã có {a}/{b} huy chương. Hàng xóm nhìn thấy số huy chương của bạn.', 'md.take': 'Nhận', 'md.max': 'Trọn bộ', 'md.got': 'Huy chương: {k}!',
      'a.level': 'Nông dân lão luyện', 'a.level.d': 'Đạt cấp {n}', 'a.days': 'Chăm ra đồng', 'a.days.d': 'Điểm danh {n} ngày',
      'a.harvest': 'Đầy ắp giỏ', 'a.harvest.d': 'Thu hoạch {n} lần', 'a.kinds': 'Nhà thực vật', 'a.kinds.d': 'Hái {n} loại cây khác nhau',
      'a.land': 'Cánh đồng lớn', 'a.land.d': 'Có {n} ô đất', 'a.beasts': 'Vườn thú nhỏ', 'a.beasts.d': 'Nuôi {n} loại vật',
      'a.collect': 'Tươi từ chuồng', 'a.collect.d': 'Thu {n} sản phẩm vật nuôi', 'a.pet': 'Bạn của muôn loài', 'a.pet.d': 'Vuốt ve {n} lần',
      'a.deliver': 'Giao hàng khắp nơi', 'a.deliver.d': 'Giao {n} đơn hàng', 'a.trade': 'Mát tay buôn bán', 'a.trade.d': 'Bán {n} món cho thương nhân',
      'a.help': 'Láng giềng tốt', 'a.help.d': 'Giúp hàng xóm {n} lần', 'a.gift': 'Hào phóng', 'a.gift.d': 'Tặng {n} món quà',
      'a.steal': 'Nhanh tay lẹ mắt', 'a.steal.d': 'Hái trộm {n} cây', 'a.caught': 'Canh vườn giỏi', 'a.caught.d': 'Bắt {n} kẻ trộm',
      'a.star': 'Ngắm sao', 'a.star.d': 'Nhặt {n} ngôi sao rơi', 'a.chick': 'Lùa gà cừ khôi', 'a.chick.d': 'Bắt {n} chú gà con',
      help: 'Nút 🎁 có quà mỗi ngày, nhiệm vụ của ngày và của tuần, cùng các huy chương để sưu tầm.',
    },
  };
  Object.keys(TEXT).forEach(l => {
    const { help, ...rest } = TEXT[l];
    Object.assign(window.FM_I18N[l], rest);
    window.FM_I18N[l]['help.b'].push(help);
  });
  const ICON = { level: '🌟', days: '📅', harvest: '🧺', kinds: '🌻', land: '🟫', beasts: '🐾', collect: '🥚', pet: '💗', deliver: '📦', trade: '🛒', help: '🤝', gift: '🎁', steal: '🤫', caught: '🚨', star: '🌠', chick: '🐥', deco: '🎨', homes: '🏡', hearts: '❤️' };
  const MEDAL = ['🥉', '🥈', '🥇'];

  function create(app) {
    const { K, R, tr, img, button } = app;
    const { el } = K;
    let tab = 'in';
    const pay = (r, tag = 'span') => {
      const w = el(tag, 'gpay');
      if (r.coins) w.append(img('coin'), `${r.coins}`);
      if (r.fert) w.append(img('fert'), `${r.fert}`);
      return w;
    };
    const said = r => [r.coins && `+${r.coins} 🪙`, r.fert && `+${r.fert} ${tr('seed.fert')}`].filter(Boolean).join('  ');
    const until = ms => (ms >= R.DAY ? tr('jb.day1', { n: Math.ceil(ms / R.DAY) }) : app.long(ms));
    // how many things wait to be taken
    const ready = () => R.canCheck(app.F, Date.now()) + R.ACH.filter(a => R.medalReady(app.F, a)).length;

    function daily(body) {
      const now = Date.now(), F = app.F, can = !!R.canCheck(F, now);
      const today = can ? F.ci.n % 7 : (F.ci.n - 1) % 7; // the one of today, taken or not
      body.append(el('p', null, tr('in.p')));
      const g = el('div', 'gdays');
      for (let i = 0; i < 7; i++) {
        const got = i < today || (i === today && !can);
        const c = el('div', `gday${got ? ' got' : ''}${i === today && can ? ' now' : ''}`);
        c.append(el('small', null, tr('in.day', { n: i + 1 })), el('i', null, got ? '✅' : i === 6 ? '🎁' : i & 1 ? '🌱' : '🪙'), pay(R.dayGift(F, i)));
        g.append(c);
      }
      const w = el('div', 'acts');
      if (can) w.append(button('btn', tr('in.go'), () => {
        const r = R.checkin(app.F, Date.now());
        if (!r.ok) return;
        K.toast(tr('in.got', { n: r.day, c: said(r) }), 'good');
        K.sound.win();
        if (r.day === 7) K.confetti(app.PERF.slow ? 12 : 30);
        app.changed();
        app.modal('goals');
      }));
      else w.append(el('b', null, tr('in.done', { t: until(R.DAY - (now % R.DAY)) })));
      body.append(g, w);
    }
    function jobs(body) {
      const now = Date.now(), F = app.F;
      const list = (title, left, q, each, all) => {
        const h = el('h3', 'gh', title);
        h.append(el('small', null, tr('jb.new', { t: until(left) })));
        body.append(h);
        q.a.forEach(j => {
          const r = el('div', `gjob${j.v >= j.n ? ' ok' : ''}`), b = el('div', 'gbar'), f = el('i');
          f.style.width = `${Math.round((j.v / j.n) * 100)}%`;
          b.append(f);
          const w = el('div');
          w.append(el('b', null, tr('q.' + j.k)), b);
          r.append(w, el('span', 'gn', `${j.v}/${j.n}`), j.v >= j.n ? el('span', 'gpay', '✓') : pay(each));
          body.append(r);
        });
        const r = el('div', `gjob all${q.ok ? ' ok' : ''}`);
        r.append(el('b', null, `🎁 ${tr('jb.all')}`), q.ok ? el('span', 'gpay', '✓') : pay(all));
        body.append(r);
      };
      const d = R.questPay(F), w = R.weekPay(F);
      list(tr('jb.day'), R.DAY - (now % R.DAY), F.q, { coins: d }, { coins: d * 2 });
      list(tr('jb.week'), R.weekEnd(now) - now, F.wk, { coins: w }, { coins: w * 2, fert: R.WEEK_FERT });
    }
    function medals(body) {
      const F = app.F;
      body.append(el('p', null, tr('md.p', { a: R.medals(F), b: R.ACH.length * 3 })));
      const g = el('div', 'gmeds');
      const rows = R.ACH.map(a => ({ a, t: F.ach[a.id] || 0, on: R.medalReady(F, a) })).sort((x, y) => y.on - x.on || (x.t > 2) - (y.t > 2));
      rows.forEach(({ a, t, on }) => {
        const v = a.v(F), max = t > 2, n = a.n[Math.min(t, 2)];
        const c = el('div', `gmed${on ? ' on' : ''}${max ? ' max' : ''}`);
        const w = el('div', 'gmw'), b = el('div', 'gbar'), f = el('i');
        f.style.width = `${Math.round(Math.min(1, v / n) * 100)}%`;
        b.append(f);
        w.append(el('b', null, tr('a.' + a.id)), el('small', null, tr(`a.${a.id}.d`, { n })), b);
        const got = el('span', 'gtier');
        MEDAL.forEach((m, i) => got.append(el('i', i < t ? '' : 'no', m)));
        const right = el('div', 'gright');
        if (on) right.append(button('btn', tr('md.take'), () => {
          const r = R.medal(app.F, a.id);
          if (!r.ok) return;
          K.toast(`${MEDAL[r.tier - 1]} ${tr('md.got', { k: tr('a.' + a.id) })}  ${said(r)}`, 'good');
          K.sound.win();
          K.confetti(app.PERF.slow ? 8 : 20);
          app.changed();
          app.modal('goals');
        }));
        else right.append(el('span', 'gn', max ? tr('md.max') : `${Math.min(v, n)}/${n}`));
        right.append(got);
        c.append(el('i', 'gic', ICON[a.id]), w, right);
        g.append(c);
      });
      body.append(g);
    }
    function modal(kind, p, headOf, body, arg) {
      if (kind !== 'goals') return false;
      if (arg) tab = arg;
      p.classList.add('fix', 'goals');
      const tabs = el('div', 'ptabs');
      const F = app.F, now = Date.now();
      const dot = { in: R.canCheck(F, now), med: R.ACH.some(a => R.medalReady(F, a)) };
      ['in', 'jobs', 'med'].forEach(k => {
        const b = button(`${tab === k ? 'on' : ''}${dot[k] ? ' hot' : ''}`, tr('go.' + k), () => app.modal('goals', k));
        b.setAttribute('aria-pressed', String(tab === k));
        tabs.append(b);
      });
      const y = p.querySelector('.body') && p.dataset.tab === tab ? p.querySelector('.body').scrollTop : 0;
      p.dataset.tab = tab;
      (tab === 'in' ? daily : tab === 'jobs' ? jobs : medals)(body);
      p.replaceChildren(...headOf(tr('go.t')), tabs, body);
      body.scrollTop = y;
      return true;
    }
    return { modal, ready };
  }
  window.FMGoals = { create };
})();

// Pixel Fishing: achievements (each pays its coins once and gives a title to wear over your head) and the pure rules
// for gifts the author sends. No DOM and no network here: runs in the browser (window.PFFeats) and in Node for tests.
(function (root) {
  // need: [stat, at least]; tier 1..5 sets the title's colour; t = the title [en, vi]
  const g = (group, icon, stat, rows) => rows.map(([id, n, coins, tier, en, vi]) => ({ id, g: group, icon, need: [stat, n], coins, tier, t: [en, vi] }));
  const WORLDS = root.PFWorlds || (typeof require === 'function' ? require('./worlds.js') : { ids: [], maps: {} });
  const MAPS = [
    ['lake', '❄️', 'Lord of the Snowy Lake', 'Chúa Tể Hồ Tuyết'],
    ['sea', '🌊', 'Reef Keeper', 'Vệ Thần Rạn San Hô'],
    ['halong', '⛰️', 'Dragon of Ha Long', 'Rồng Vịnh Hạ Long'],
    ['mekong', '🛶', 'Pride of the Mekong', 'Hào Kiệt Miền Tây'],
    ['phuquoc', '🏝️', 'Pearl Islander', 'Vua Đảo Ngọc'],
    ['hoian', '🏮', 'Lantern Soul', 'Hồn Phố Hội'],
    ['amazon', '🌴', 'Jungle Angler', 'Thợ Săn Amazon'],
    ['fuji', '🗻', 'Fuji Sensei', 'Hiền Triết Phú Sĩ'],
    ['xuan', '🌸', 'Spring Bringer', 'Sứ Giả Mùa Xuân'],
    ['nile', '🐪', 'Pharaoh of the Nile', 'Pharaoh Sông Nin'],
    ['ness', '🦕', 'Laird of Loch Ness', 'Lãnh Chúa Loch Ness'],
    ['ngan', '🌌', 'Star Fisher', 'Ngư Ông Ngân Hà'],
    ...WORLDS.ids.map(m => [m, ...WORLDS.maps[m].feat]),
  ];
  const FEATS = [
    ...g('n', '🎣', 'n', [['n1', 1, 30, 1, 'Newbie', 'Tập Sự'], ['n50', 50, 150, 1, 'Weekend Angler', 'Cần Thủ Cuối Tuần'], ['n200', 200, 400, 2, 'Seasoned Angler', 'Cần Thủ Lão Luyện'], ['n500', 500, 1000, 3, 'Fish Whisperer', 'Sát Ngư'], ['n1500', 1500, 3000, 4, 'Master Angler', 'Đại Cao Thủ'], ['n5000', 5000, 10000, 5, 'Fishing God', 'Thần Câu']]),
    ...g('sp', '📖', 'sp', [['s10', 10, 100, 1, 'Curious', 'Tò Mò'], ['s40', 40, 400, 2, 'Collector', 'Nhà Sưu Tầm'], ['s100', 100, 1500, 3, 'Fish Scholar', 'Học Giả Cá'], ['s180', 180, 4000, 4, 'Professor of Fish', 'Giáo Sư Cá'], ['s280', 280, 12000, 5, 'Walking Fishopedia', 'Bách Khoa Toàn Ngư'], ['s400', 400, 20000, 5, 'Keeper of the Seven Seas', 'Người Giữ Bảy Đại Dương'], ['s500', 500, 35000, 5, 'Knows Every Fish', 'Không Cá Nào Lạ Mặt'], ['s560', 560, 40000, 5, 'Encyclopedia of Wonders', 'Pho Bách Khoa Kỳ Thú'], ['s620', 620, 45000, 5, 'Friend of Every Shore', 'Bạn Của Muôn Bến Bờ'], ['s700', 700, 60000, 5, 'Seven Hundred Tales', 'Bảy Trăm Truyện Cá'], ['s800', 800, 70000, 5, 'Atlas of Living Water', 'Tập Bản Đồ Sống'], ['s900', 900, 80000, 5, 'Nine Hundred Friends', 'Chín Trăm Người Bạn Vây']]),
    ...g('sp', '🌍', 'tour', [['wt20', 20, 600, 2, 'Tourist Angler', 'Cần Thủ Du Lịch'], ['wt80', 80, 4000, 4, 'Globetrotter', 'Cần Thủ Toàn Cầu'], ['wt140', 140, 12000, 5, 'Citizen of the World', 'Công Dân Thế Giới'], ['wt300', 300, 25000, 5, 'Landmark Collector', 'Nhà Sưu Tầm Kỳ Quan'], ['wt420', 420, 35000, 5, 'Every Stamp in the Album', 'Trọn Bộ Tem Thế Giới']]),
    ...g('set', '📚', 'sets', [['c1', 1, 500, 2, 'Set Hunter', 'Thợ Săn Bộ'], ['c4', 4, 2500, 3, 'Curator', 'Giám Tuyển'], ['c8', 8, 6000, 4, 'Grand Archivist', 'Đại Thủ Thư'], ['c12', 12, 20000, 5, 'Collection Emperor', 'Đế Vương Sưu Tập'], ['c16', 16, 25000, 5, 'Museum Founder', 'Ông Tổ Bảo Tàng'], ['c20', 20, 40000, 5, 'Nothing Left to Find', 'Sưu Tầm Trọn Thế Gian']]),
    ...MAPS.map(([m, icon, en, vi]) => ({ id: `m-${m}`, g: 'set', icon, need: [`set_${m}`, 1], coins: 300, tier: 3, t: [en, vi], map: m })),
    ...g('kg', '🐋', 'kg', [['k10', 10, 100, 1, 'Strong Arms', 'Tay Khỏe'], ['k100', 100, 500, 2, 'Heavy Lifter', 'Lực Sĩ'], ['k1000', 1000, 2000, 4, 'Titan Catcher', 'Thợ Săn Khổng Lồ'], ['k10000', 10000, 8000, 5, 'World Puller', 'Kéo Cả Thế Giới']]),
    ...g('kg', '⚖️', 'tkg', [['t500', 500, 300, 2, 'Fishmonger', 'Chủ Sạp Cá'], ['t10000', 10000, 2000, 3, 'Harbor Boss', 'Trùm Bến Cảng'], ['t100000', 100000, 8000, 5, 'Cargo Ship', 'Tàu Hàng Di Động']]),
    ...g('kg', '🔬', 'tiny', [['y15', 15, 300, 2, 'Tiny Fish Fan', 'Fan Cá Tí Hon']]),
    ...g('rare', '💎', 'q3', [['q25', 25, 300, 2, 'Gem Finder', 'Thợ Săn Ngọc']]),
    ...g('rare', '🔮', 'q4', [['e10', 10, 600, 3, 'Epic Hunter', 'Thợ Săn Sử Thi'], ['e60', 60, 3000, 4, 'Epic Overlord', 'Bá Chủ Sử Thi']]),
    ...g('rare', '🌟', 'q5', [['l1', 1, 500, 3, 'Legend Touched', 'Chạm Tới Huyền Thoại'], ['l10', 10, 3000, 4, 'Legend Hunter', 'Thợ Săn Huyền Thoại'], ['l40', 40, 10000, 5, 'Living Legend', 'Huyền Thoại Sống'], ['l100', 100, 20000, 5, 'Myth Maker', 'Kẻ Viết Thần Thoại']]),
    ...g('rare', '📜', 'legk', [['lk10', 10, 4000, 4, 'Storyteller', 'Người Kể Truyền Thuyết'], ['lk30', 30, 15000, 5, 'Book of Legends', 'Pho Sử Huyền Thoại'], ['lk55', 55, 25000, 5, 'Legend of Legends', 'Huyền Thoại Của Huyền Thoại'], ['lk75', 75, 30000, 5, 'Hall of Legends', 'Điện Thờ Huyền Thoại'], ['lk95', 95, 40000, 5, 'Beyond Every Legend', 'Vượt Trên Mọi Huyền Thoại'], ['lk115', 115, 50000, 5, 'Legends Know Your Name', 'Huyền Thoại Nhớ Tên Bạn'], ['lk130', 130, 60000, 5, 'Legends Tell of You', 'Huyền Thoại Kể Về Bạn']]),
    ...g('rare', '🗡️', 'boss', [['b1', 1, 400, 3, 'Monster Fighter', 'Dũng Sĩ'], ['b15', 15, 3000, 4, 'Monster Slayer', 'Diệt Quái'], ['b50', 50, 10000, 5, 'Terror of the Deep', 'Nỗi Khiếp Sợ Biển Sâu']]),
    ...g('rare', '🐲', 'bossk', [['bk6', 6, 5000, 5, 'Bane of Monsters', 'Khắc Tinh Thủy Quái'], ['bk12', 12, 10000, 5, 'Monster Warden', 'Chúa Ngục Thủy Quái'], ['bk20', 20, 25000, 5, 'Beat Them All', 'Hạ Trọn Thủy Quái'], ['bk24', 24, 40000, 5, 'The Deep Bows to You', 'Biển Sâu Cúi Đầu'], ['bk28', 28, 50000, 5, 'Friend of Every Giant', 'Bạn Của Mọi Khổng Lồ'], ['bk32', 32, 60000, 5, 'Ruler of the Seven Deeps', 'Bá Chủ Bảy Vực Sâu']]),
    ...g('fun', '🧭', 'maps', [['v4', 4, 200, 1, 'Traveler', 'Lữ Khách'], ['v12', 12, 2500, 4, 'World Explorer', 'Nhà Thám Hiểm'], ['v20', 20, 6000, 5, 'Around the World', 'Vòng Quanh Thế Giới'], ['v24', 24, 10000, 5, 'No Shore Unseen', 'Không Bến Nào Lạ'], ['v28', 28, 14000, 5, 'Passport Full of Stamps', 'Hộ Chiếu Kín Dấu'], ['v32', 32, 18000, 5, 'From Pole to Pole', 'Từ Cực Này Sang Cực Kia']]),
    ...g('rare', '🧬', 'mut', [['mu1', 1, 300, 2, 'Lucky Mutant', 'Bắt Được Đột Biến'], ['mu30', 30, 3000, 4, 'Mutant Collector', 'Nhà Sưu Tầm Đột Biến']]),
    ...g('rare', '🌈', 'mutk', [['mk4', 4, 1000, 3, 'Weather Watcher', 'Người Canh Trời'], ['mk9', 9, 8000, 5, 'Master of All Weathers', 'Hô Phong Hoán Vũ']]),
    ...g('rare', '👾', 'mutb', [['mb1', 1, 5000, 5, 'Mutant Giant Tamer', 'Thuần Phục Khổng Lồ Đột Biến']]),
    ...g('fun', '🌙', 'night', [['nt60', 60, 500, 2, 'Night Owl', 'Cú Đêm']]),
    ...g('fun', '⛈️', 'wet', [['w60', 60, 500, 2, 'Storm Chaser', 'Kẻ Đuổi Bão']]),
    ...g('fun', '🥾', 'junk', [['j25', 25, 400, 2, 'Junk King', 'Vua Ve Chai']]),
    ...g('fun', '💔', 'lost', [['x50', 50, 400, 2, 'The One That Got Away', 'Chuyên Gia Sổng Cá']]),
    ...g('fun', '📣', 'show', [['h15', 15, 300, 2, 'Show-off', 'Thánh Khoe Cá']]),
    ...g('fun', '📅', 'days', [['d3', 3, 200, 1, 'Regular', 'Khách Quen'], ['d10', 10, 1000, 3, 'Loyal Angler', 'Ngư Dân Kỳ Cựu'], ['d30', 30, 5000, 5, 'Lives at the Lake', 'Sống Ở Bờ Hồ']]),
    ...g('fun', '😴', 'nap', [['z4', 4, 0, 4, 'Sleep God', 'Thánh Ngủ']]), // no coins: nobody should farm by being away
    ...g('fun', '👗', 'style', [['f8', 8, 400, 2, 'Fashionista', 'Tín Đồ Thời Trang'], ['f30', 30, 3000, 4, 'Style Icon', 'Biểu Tượng Phong Cách']]),
    ...g('fun', '🪙', 'coins', [['g10', 10000, 500, 2, 'Well-off', 'Khá Giả'], ['g100', 100000, 3000, 4, 'Tycoon', 'Đại Gia'], ['g1000', 1000000, 15000, 5, 'Filthy Rich', 'Tỷ Phú Làng Chài']]),
    // given by the author to players whose feedback was accepted; the room's host checks it (GIFT below)
    { id: 'gop', g: 'vip', icon: '💌', need: ['gop', 1], coins: 0, tier: 6, t: ['Contributor', 'Người Đóng Góp'] },
  ];
  const GROUPS = ['n', 'sp', 'set', 'kg', 'rare', 'fun', 'vip'];
  const FEAT = Object.create(null); // no prototype: ids also come from other players
  FEATS.forEach(f => (FEAT[f.id] = f));
  // worn like a title but not an achievement: in no list and in no count (app.js, authorTap)
  FEAT.auth = { id: 'auth', icon: '👑', coins: 0, tier: 7, t: ['Author', 'Tác giả'] };

  // every number the achievements look at, from the save
  function stats(SAVE, PF) {
    const st = SAVE.st || {};
    const pr = SAVE.pr || {};
    const o = { n: pr.n || 0, coins: pr.coins || 0, kg: pr.top ? pr.top.kg : 0, tkg: st.kg || 0, q3: 0, q4: 0, q5: 0, tour: 0, legk: 0, mutb: 0, sp: 0, sets: 0, maps: Object.keys(pr.maps || {}).length, gop: SAVE.gop ? 1 : 0 };
    ['mut', 'tiny', 'junk', 'night', 'wet', 'lost', 'show', 'days', 'nap'].forEach(k => (o[k] = st[k] || 0));
    const beaten = {};
    const kinds = {};
    o.boss = 0;
    Object.keys(SAVE.book || {}).forEach(id => {
      const f = PF.BY_ID[id];
      if (!f) return;
      const n = SAVE.book[id].n || 0;
      o.sp++;
      if (WORLDS.ids.includes(PF.mapOf(f))) o.tour++;
      if (f.r === 5) o.legk++;
      Object.keys(SAVE.book[id].mu || {}).forEach(m => {
        if (!PF.mutOk(m)) return;
        kinds[m] = 1;
        if (f.r >= 5) o.mutb += SAVE.book[id].mu[m] || 0;
      });
      if (f.r === 3 || f.r === 4 || f.r === 5) o[`q${f.r}`] += n;
      if (f.r === 6) {
        o.boss += n;
        beaten[id] = 1;
      }
    });
    Object.keys(SAVE.fought || {}).forEach(id => {
      o.boss += SAVE.fought[id] || 0;
      beaten[id] = 1;
    });
    o.bossk = Object.keys(beaten).length;
    o.mutk = Object.keys(kinds).length;
    PF.MAPS.forEach(m => {
      o[`set_${m}`] = SAVE.sets && SAVE.sets[m] ? 1 : 0;
      o.sets += o[`set_${m}`];
    });
    o.style = Object.keys((SAVE.cos && SAVE.cos.own) || {}).length;
    return o;
  }
  const done = (f, st) => (st[f.need[0]] || 0) >= f.need[1];

  // ---------------------------------------------------------------- gifts from the author
  // One row per gift: receipt, player, title, coins, item. The list is private, but this code is not, so nothing here
  // holds a player's code: `player` = sha256('pf-gift|' + code) and `title` = sha256(proof), where
  // proof = sha256('pf-title|' + code). Showing the host the proof (for the title) gives nothing to claim the coins with.
  const GIFT = { coins: 50000, bait: 50, rows: 20 };
  const HEX = /^[0-9a-f]{64}$/;
  function giftItem(s, PF) {
    const m = /^(hat|outfit|float|line|pet|prop|bait):([a-z0-9]{1,20})(?:\*(\d{1,2}))?$/.exec(s);
    if (!m) return null;
    if (m[1] !== 'bait') return !m[3] && Object.prototype.hasOwnProperty.call(PF.COS_ID, `${m[1]}:${m[2]}`) ? { k: m[1], id: m[2] } : null;
    const n = Number(m[3] || 5);
    return m[2] !== 'giun' && Object.prototype.hasOwnProperty.call(PF.BAIT, m[2]) && n >= 1 && n <= GIFT.bait ? { k: 'bait', id: m[2], n } : null;
  }
  // the answer { gifts: [{ id, coins, item, title, msg }] } -> the good ones, or null when this is not a gift list.
  // A gift with anything unexpected in it is dropped whole: never half a gift.
  function readGifts(d, PF) {
    if (!d || !Array.isArray(d.gifts)) return null;
    const mine = [];
    const used = new Set();
    for (const x of d.gifts.slice(0, GIFT.rows)) {
      if (!x || typeof x.id !== 'string' || !/^g-[a-z0-9]{10}$/.test(x.id) || used.has(x.id)) continue;
      if (!Number.isInteger(x.coins) || x.coins < 0 || x.coins > GIFT.coins) continue;
      if (typeof x.item !== 'string' || (x.item && !giftItem(x.item, PF))) continue;
      if (typeof x.title !== 'string' || !(x.title === '' || HEX.test(x.title))) continue;
      used.add(x.id);
      // a line from the author; shown as text, never as HTML
      const msg = typeof x.msg === 'string' ? x.msg.replace(/\p{Cc}+/gu, ' ').trim().slice(0, 200) : '';
      mine.push({ id: x.id, coins: x.coins, item: x.item, title: x.title, msg });
    }
    return mine;
  }

  const api = { FEATS, FEAT, GROUPS, stats, done, GIFT, HEX, giftItem, readGifts };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PFFeats = api;
})(typeof window !== 'undefined' ? window : globalThis);

// Pixel Fishing: the fish book, rods and baits, the world clock and weather, and the pure rules
// (what bites, how heavy, what it sells for). `sp` is how art.js paints each fish. No DOM and no network here: the same file runs in
// the browser (window.PF) and in Node for tests (module.exports).
(function (root) {
  const RARITY = [null, { id: 1, col: '#b7c4dc' }, { id: 2, col: '#5fd38a' }, { id: 3, col: '#5aaeff' }, { id: 4, col: '#c47cff' }, { id: 5, col: '#ffd27a' }, { id: 6, col: '#ff4d6d' }];
  const R_NAME = [null, ['Common', 'Thường'], ['Uncommon', 'Hiếm'], ['Rare', 'Quý'], ['Epic', 'Sử thi'], ['Legendary', 'Huyền thoại'], ['Monster', 'Quái vật']];
  const R_PRICE = [0, 6, 20, 60, 200, 1000, 3000];

  // c: when it can bite. ph = time of day, wx = weather, noel 1 = Christmas season, 2 = 24-25 Dec, tet 1 = Lunar New Year season,
  // moon = full-moon night, bait = only on this bait. Legendary fish (r 5) come only as a room event.
  // sp (art.js): top/body/belly gradient, fin colour, h = height/length, and optional features.
  const FISH = [
    // ---- common
    { id: 'ro', r: 1, n: ['Perch', 'Cá Rô'], w: [0.1, 0.6], sp: { art: 'raf', k: 'ro', top: '#2f6b4f', body: '#6fb070', belly: '#eef4c0', fin: '#ef6a3a' } },
    { id: 'diec', r: 1, n: ['Crucian Carp', 'Cá Diếc'], w: [0.1, 0.5], sp: { art: 'raf', k: 'diec', top: '#6a6a4a', body: '#c4b88a', belly: '#f8f2d4', fin: '#9a8a6a' } },
    { id: 'me', r: 1, n: ['Silver Carp', 'Cá Mè'], w: [0.5, 3], sp: { art: 'raf', k: 'me', top: '#5c6a8a', body: '#b4c0d6', belly: '#f4f7fc', fin: '#8492b0' } },
    { id: 'tre', r: 1, n: ['Catfish', 'Cá Trê'], w: [0.3, 2], c: { ph: ['night', 'dusk'] }, sp: { art: 'raf', k: 'tre', top: '#2b3152', body: '#566c86', belly: '#b4c0d0', fin: '#3a4468', whisk: '#8a9ab8' } },
    { id: 'loc', r: 1, n: ['Snakehead', 'Cá Lóc'], w: [0.5, 3], c: { ph: ['day', 'dawn'] }, sp: { art: 'raf', k: 'loc', top: '#2f3a33', body: '#66766a', belly: '#e0e6d0', fin: '#4a5a50' } },
    { id: 'rophi', r: 1, n: ['Tilapia', 'Cá Rô Phi'], w: [0.3, 1.5], sp: { art: 'raf', k: 'rophi', top: '#3a4a7a', body: '#8a98b8', belly: '#e4eaf4', fin: '#7a86a8' } },
    { id: 'bong', r: 1, n: ['Goby', 'Cá Bống'], w: [0.05, 0.3], sp: { art: 'raf', k: 'bong', top: '#7a4a3a', body: '#e8945a', belly: '#ffd9a0', fin: '#c8744a' } },
    { id: 'trich', r: 1, n: ['Herring', 'Cá Trích'], w: [0.1, 0.4], sp: { art: 'raf', k: 'trich', top: '#2f5fbf', body: '#7ac0ff', belly: '#f4faff', fin: '#5a8ad0' } },
    { id: 'hoi', r: 1, n: ['Snow Trout', 'Cá Hồi Tuyết'], w: [1, 4], c: { wx: ['snow'] }, sp: { art: 'raf', k: 'hoi', top: '#5a6a92', body: '#b7c4dc', belly: '#f8faff', fin: '#8fb0d8' } },
    { id: 'sac', r: 1, n: ['Gourami', 'Cá Sặc'], w: [0.05, 0.4], sp: { art: 'raf', k: 'sac', top: '#4a7a80', body: '#9fccc0', belly: '#eef6dc', fin: '#a8d0b0' } },
    { id: 'linh', r: 1, n: ['Mud Carp', 'Cá Linh'], w: [0.05, 0.3], c: { wx: ['rain', 'storm'] }, sp: { art: 'raf', k: 'linh', top: '#5c6a8a', body: '#c9d6ea', belly: '#ffffff', fin: '#ffd27a' } },
    { id: 'mu', r: 1, n: ['Mist Minnow', 'Cá Sương Mù'], w: [0.05, 0.25], c: { wx: ['fog'] }, sp: { art: 'raf', k: 'mu', top: '#7a88a8', body: '#d9e2f2', belly: '#ffffff', fin: '#a9b8d6' } },
    { id: 'chach', r: 1, n: ['Loach', 'Cá Chạch'], w: [0.05, 0.3], sp: { art: 'raf', k: 'chach', top: '#7a4a3a', body: '#d9894f', belly: '#ffd29a', fin: '#c87a48', whisk: '#e8a068' } },
    // ---- uncommon
    { id: 'medl', r: 2, n: ['Lantern Carp', 'Cá Mè Đèn Lồng'], w: [2, 8], c: { ph: ['night', 'dusk'] }, sp: { art: 'raf', k: 'medl', top: '#c83a4a', body: '#ff7a4a', belly: '#ffb45a', fin: '#e04a52', tip: '#ffd27a', aura: '#ffd27a' } },
    { id: 'thu', r: 2, n: ['Ice Mackerel', 'Cá Thu Băng'], w: [1, 4], c: { wx: ['snow'] }, sp: { art: 'raf', k: 'thu', top: '#29568f', body: '#8adcff', belly: '#f4fbff', fin: '#3a6ab0' } },
    { id: 'lang', r: 2, n: ['Whisker Fish', 'Cá Lăng'], w: [2, 10], c: { wx: ['rain', 'storm'] }, sp: { art: 'raf', k: 'lang', top: '#333c57', body: '#94a6c2', belly: '#eef2fa', fin: '#5a6a8c', whisk: '#7a8aa8' } },
    { id: 'bon', r: 2, n: ['Flounder', 'Cá Bơn'], w: [0.5, 3], sp: { art: 'raf', k: 'bon', top: '#8a5a5e', body: '#d99a72', belly: '#f0c49c', fin: '#a8705e' } },
    { id: 'noc', r: 2, n: ['Pufferfish', 'Cá Nóc'], w: [0.3, 1.5], sp: { art: 'raf', k: 'noc', top: '#d08a4a', body: '#ffd27a', belly: '#fff6dc', fin: '#e8a85a' } },
    { id: 'chinh', r: 2, n: ['River Eel', 'Cá Chình'], w: [1, 5], c: { ph: ['night'] }, sp: { art: 'raf', k: 'chinh', top: '#1c2440', body: '#3c4664', belly: '#8a92a4', fin: '#333c57' } },
    { id: 'bacma', r: 2, n: ['Silver Cheek', 'Cá Bạc Má'], w: [0.3, 1], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'bacma', top: '#2f6a9f', body: '#c9d6ea', belly: '#ffffff', fin: '#ffd27a' } },
    { id: 'koi', r: 2, n: ['Koi', 'Cá Koi'], w: [1, 6], c: { ph: ['day', 'dawn'] }, sp: { art: 'raf', k: 'koi', top: '#f0dcd4', body: '#fff4ec', belly: '#ffffff', fin: '#ffd8cc', tip: '#ffffff', whisk: '#e8a8a0' } },
    { id: 'chimsao', r: 2, n: ['Starry Pomfret', 'Cá Chim Sao'], w: [0.5, 2], c: { ph: ['night'], wx: ['meteor', 'clear'] }, sp: { art: 'raf', k: 'chimsao', top: '#1f2a6b', body: '#3b5dc9', belly: '#9fb8ee', fin: '#ffd27a' } },
    { id: 'mang', r: 2, n: ['Fog Pike', 'Cá Măng Sương'], w: [1, 6], c: { wx: ['fog'] }, sp: { art: 'raf', k: 'mang', top: '#4a5a72', body: '#9fb0c8', belly: '#eef2fa', fin: '#6a7a94' } },
    { id: 'chau', r: 2, n: ['Bauble Fish', 'Cá Quả Châu'], w: [0.3, 1.5], c: { noel: 1 }, sp: { art: 'raf', k: 'chau', top: '#2f7a5f', body: '#3fbe78', belly: '#8ae8a8', fin: '#ffd27a' } },
    // ---- rare
    { id: 'chepv', r: 3, n: ['Golden Carp', 'Cá Chép Vàng'], w: [4, 12], sp: { art: 'raf', k: 'chepv', top: '#d8782f', body: '#ffc85a', belly: '#fff4d6', fin: '#e9893f', whisk: '#e9893f' } },
    { id: 'keo', r: 3, n: ['Candy Cane Fish', 'Cá Kẹo Gậy'], w: [0.5, 2], c: { noel: 1 }, sp: { art: 'raf', k: 'keo', top: '#f4e4e8', body: '#ffffff', belly: '#ffffff', fin: '#5fc878' } },
    { id: 'denb', r: 3, n: ['Lamp Angler', 'Cá Đèn Lồng Biển'], w: [2, 9], c: { ph: ['night'] }, sp: { art: 'raf', k: 'denb', top: '#141a33', body: '#29366f', belly: '#3b4a9a', fin: '#34448a', lamp: '#7ee8ff' } },
    { id: 'tam', r: 3, n: ['Sturgeon', 'Cá Tầm'], w: [8, 30], sp: { art: 'raf', k: 'tam', top: '#333c57', body: '#5c6c92', belly: '#d0d8e8', fin: '#4a5878' } },
    { id: 'buom', r: 3, n: ['Snow Butterfly', 'Cá Bướm Tuyết'], w: [0.5, 2], c: { ph: ['day'], wx: ['clear', 'snow'] }, sp: { art: 'raf', k: 'buom', top: '#5aaeff', body: '#e8f6ff', belly: '#ffffff', fin: '#73eff7' } },
    { id: 'hoicq', r: 3, n: ['Aurora Trout', 'Cá Hồi Cực Quang'], w: [2, 8], c: { wx: ['aurora'] }, sp: { art: 'raf', k: 'hoicq', top: '#2f5a8a', body: '#7ee0c3', belly: '#e8fff6', fin: '#c47cff' } },
    { id: 'saobang', r: 3, n: ['Meteor Fish', 'Cá Sao Băng'], w: [1, 5], c: { wx: ['meteor'] }, sp: { art: 'raf', k: 'saobang', top: '#c8602a', body: '#f0a04a', belly: '#ffe0a0', fin: '#ff8a4a' } },
    { id: 'koitrang', r: 3, n: ['Moonlight Koi', 'Cá Koi Ánh Trăng'], w: [2, 9], c: { ph: ['night'], moon: 1 }, sp: { art: 'raf', k: 'koitrang', top: '#c8d4f4', body: '#f4f7ff', belly: '#ffffff', fin: '#d9e6ff', tip: '#ffffff', whisk: '#c8d4f4', aura: '#e8eeff' } },
    { id: 'bongma', r: 3, n: ['Ghost Fish', 'Cá Bóng Ma'], w: [1, 4], c: { ph: ['night', 'dusk'], wx: ['fog'] }, sp: { art: 'raf', k: 'bongma', top: '#a8bcf0', body: '#e8efff', belly: '#ffffff', fin: '#b9c8f0', aura: '#c8d8ff' } },
    { id: 'bongtuyet', r: 3, n: ['Snowflake Fish', 'Cá Bông Tuyết'], w: [0.5, 3], c: { wx: ['snow'] }, sp: { art: 'raf', k: 'bongtuyet', top: '#4a9cf0', body: '#a8d8ff', belly: '#f0faff', fin: '#5aaeff', tip: '#e8f8ff' } },
    { id: 'banhgung', r: 3, n: ['Gingerbread Fish', 'Cá Bánh Gừng'], w: [0.5, 2.5], c: { noel: 1 }, sp: { art: 'raf', k: 'banhgung', top: '#8a5432', body: '#c98a52', belly: '#d89a62', fin: '#8a5432' } },
    // ---- epic
    { id: 'map', r: 4, n: ['Ice Shark', 'Cá Mập Băng'], w: [20, 60], c: { wx: ['snow'] }, sp: { art: 'shark', ice: 1, top: '#2a6ab0', body: '#7ab8ec', belly: '#f4fbff', fin: '#3a7ec4', eye: '#c8f4ff' } },
    { id: 'duoi', r: 4, n: ['Aurora Ray', 'Cá Đuối Cực Quang'], w: [10, 40], c: { ph: ['night'], wx: ['clear', 'snow'] }, sp: { ray: 1, art: 'raray', kind: 'eagle', top: '#2a2a7a', body: '#3b6dd6', belly: '#73eff7', fin: '#a7f070', auro: ['#7ef0a0', '#73eff7', '#b48aff'], dots: '#d8fff0', eye: '#d8ffd0' } },
    { id: 'rongb', r: 4, n: ['Silver Arowana', 'Cá Rồng Bạc'], w: [3, 10], c: { ph: ['dawn', 'dusk'] }, sp: { art: 'raf', k: 'rongb', top: '#566c86', body: '#dfe8f4', belly: '#ffffff', fin: '#94b0c2', whisk: '#c8d8e4' } },
    { id: 'hol', r: 4, n: ['Fire Tiger Fish', 'Cá Hổ Lửa'], w: [5, 20], c: { wx: ['storm'] }, sp: { art: 'raf', k: 'hol', top: '#a83224', body: '#ff9a5a', belly: '#ffe6a0', fin: '#e0402a', aura: '#ff8a5a' } },
    { id: 'phuong', r: 4, n: ['Phoenix Fish', 'Cá Phượng Hoàng'], w: [4, 15], c: { ph: ['dusk', 'dawn'], wx: ['clear', 'meteor'] }, sp: { art: 'raf', k: 'phuong', top: '#d8342a', body: '#ff8a4a', belly: '#ffe08a', fin: '#ffb84d', aura: '#ff9a5a' } },
    { id: 'rancq', r: 4, n: ['Aurora Serpent', 'Cá Rắn Cực Quang'], w: [8, 25], c: { wx: ['aurora'] }, sp: { art: 'raf', k: 'rancq', top: '#3b2f7a', body: '#5aaeff', belly: '#b8fff0', fin: '#7ee0c3', aura: '#7ee0c3' } },
    // ---- legendary (room event only)
    { id: 'rong', r: 5, n: ['Dragon Carp', 'Cá Chép Rồng'], w: [8, 30], c: { ph: ['dawn'], or: { wx: ['rain'] } }, pool: 16, sp: { art: 'noble', kind: 'koi', top: '#d8621a', body: '#ffb83a', belly: '#fff0c0', fin: '#e8364a', tip: '#ffd27a', scales: '#c4660f', gild: '#fff0a0', horn: '#ffe6a8', mane: '#ff6a3a', whisk: '#ffb84d', veil: 0.85, eye: '#7ee88a', fx: 'sparkle', aura: '#ffd27a' } },
    { id: 'nguyet', r: 5, n: ['Moon Fish', 'Nguyệt Ngư'], w: [5, 18], c: { ph: ['night'], moon: 1 }, pool: 14, sp: { art: 'moonfish', top: '#8fa8e8', body: '#e8f0ff', belly: '#fffbe0', fin: '#5a7cf0', tip: '#c8f4ff', aura: '#9ab8ff', sz: 1.1 } },
    { id: 'voi', r: 5, n: ['Ice Whale', 'Cá Voi Băng'], w: [60, 160], c: { wx: ['snow'] }, pool: 24, sp: { art: 'narwhal', top: '#2f86d8', body: '#9fe0ff', belly: '#f8fdff', fin: '#4a9ce8', fx: 'ice', sz: 1.4, aura: '#8fe3ff' } },
    { id: 'kiem', r: 5, n: ['Thunder Swordfish', 'Cá Kiếm Sấm'], w: [20, 70], c: { wx: ['storm'] }, pool: 20, sp: { art: 'noble', kind: 'sword', bill: 1, tail: 'sickle', top: '#1a2450', body: '#4a62b0', belly: '#d8e4fa', fin: '#3d63d6', tip: '#ffe08a', metal: 1, eye: '#ffe08a', fierce: 1, er: 0.016, fx: 'thunder', sz: 1.3, aura: '#ffe08a' } },
    { id: 'cucquang', r: 5, n: ['Aurora Leviathan', 'Thần Ngư Cực Quang'], w: [40, 120], c: { wx: ['aurora'] }, pool: 22, sp: { art: 'dragon', head: 'levia', top: '#1c1a5c', body: '#3a6ae0', belly: '#b8fff0', fin: '#7ee8c8', tip: '#c47cff', frill: '#5af0c0', ribbon: ['#5af0c0', '#6ab8ff', '#c47cff', '#ff8fd0', '#7ee88a'], lights: '#8ffff0', tail: 'fluke', comb: 1, thick: 0.075, waves: 1.05, amp: 0.15, eye: '#c8fff0', sz: 1.5, aura: '#7ee0c3' } },
    { id: 'hon', r: 5, n: ['Mist Spirit Koi', 'Hồn Ngư Sương Mù'], w: [6, 20], c: { ph: ['night'], wx: ['fog'] }, pool: 16, sp: { art: 'noble', kind: 'koi', top: '#a8bcf0', body: '#eef4ff', belly: '#ffffff', fin: '#a8d8ff', tip: '#ffffff', patch: '#7ec8ff', veil: 1, ghost: 1, whisk: '#dfe8ff', eye: '#8ff4ff', er: 0.026, fx: 'mist', aura: '#bfe8ff' } },
    { id: 'tloc', r: 5, n: ['Reindeer Fish', 'Cá Tuần Lộc'], w: [10, 40], c: { noel: 1, ph: ['night'], bait: 'gung' }, pool: 16, noel: 1, sp: { art: 'noble', kind: 'salmon', top: '#6a3a1e', body: '#b8743a', belly: '#ffe6c0', fin: '#8a4a2a', tip: '#ffe6c0', spots: '#fff4dc', horn: '#e8c88a', eye: '#5a3018', er: 0.024, rednose: 1, bells: 1, fx: 'sparkle', aura: '#ff6b7e' } },
    { id: 'santa', r: 5, n: ['Santa Fish', 'Cá Ông Già Tuyết'], w: [30, 90], c: { noel: 2 }, pool: 22, noel: 1, sp: { art: 'puff', top: '#c8283f', body: '#f0475f', belly: '#ffd8c8', fin: '#ffffff', tip: '#ffd8e0', face: 'happy', wear: 'santa', belt: 1, fx: 'sparkle', aura: '#ffd27a' } },
    // ---- the sea (m: 'sea'): Coral Bay
    { id: 'com', m: 'sea', r: 1, n: ['Anchovy', 'Cá Cơm'], w: [0.02, 0.12], sp: { art: 'raf', k: 'com', top: '#2f5f8f', body: '#a9c8e0', belly: '#f4fbff', fin: '#8fb0cc' } },
    { id: 'nuc', m: 'sea', r: 1, n: ['Scad', 'Cá Nục'], w: [0.1, 0.6], sp: { art: 'raf', k: 'nuc', top: '#2f6b8f', body: '#8fc0dc', belly: '#eef8ff', fin: '#ffd27a' } },
    { id: 'doi', m: 'sea', r: 1, n: ['Mullet', 'Cá Đối'], w: [0.3, 2.5], sp: { art: 'raf', k: 'doi', top: '#4a5a72', body: '#a9b6c8', belly: '#f4f7ff', fin: '#7d8aa4' } },
    { id: 'he', m: 'sea', r: 1, n: ['Clownfish', 'Cá Hề'], w: [0.05, 0.25], sp: { art: 'raf', k: 'he', top: '#e0602f', body: '#ff8a3d', belly: '#ffa85e', fin: '#ff9340' } },
    { id: 'tang', m: 'sea', r: 1, n: ['Blue Tang', 'Cá Đuôi Gai Xanh'], w: [0.1, 0.6], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'tang', top: '#1f3a9a', body: '#3a7fe0', belly: '#5a9cf4', fin: '#ffd22e' } },
    { id: 'moi', m: 'sea', r: 1, n: ['Lizardfish', 'Cá Mối'], w: [0.1, 0.8], c: { wx: ['rain', 'storm', 'fog'] }, sp: { art: 'raf', k: 'moi', top: '#8a7a5a', body: '#d8c8a0', belly: '#fff6dc', fin: '#b8a478' } },
    { id: 'mu2', m: 'sea', r: 2, n: ['Grouper', 'Cá Mú'], w: [1, 8], sp: { art: 'raf', k: 'mu2', top: '#6b3a2a', body: '#c87a52', belly: '#f2c8a0', fin: '#8a4a32' } },
    { id: 'hong', m: 'sea', r: 2, n: ['Red Snapper', 'Cá Hồng'], w: [1, 6], sp: { art: 'raf', k: 'hong', top: '#b13e53', body: '#ff6b6b', belly: '#ffd0c8', fin: '#e0475f' } },
    { id: 'ngu', m: 'sea', r: 2, n: ['Tuna', 'Cá Ngừ'], w: [3, 15], c: { ph: ['day', 'dawn'] }, sp: { art: 'raf', k: 'ngu', top: '#14205a', body: '#8fa4c8', belly: '#f4f7fc', fin: '#4a5c8c' } },
    { id: 'bo', m: 'sea', r: 2, n: ['Triggerfish', 'Cá Bò Hòm'], w: [0.5, 3], sp: { art: 'raf', k: 'bo', top: '#0e1022', body: '#1e2138', belly: '#2a2e4a', fin: '#14162a' } },
    { id: 'chuon', m: 'sea', r: 2, n: ['Flying Fish', 'Cá Chuồn'], w: [0.2, 0.8], c: { ph: ['day'], wx: ['clear'] }, sp: { art: 'raf', k: 'chuon', top: '#1f4fa0', body: '#6ab8ff', belly: '#f0f8ff', fin: '#7cc4f4' } },
    { id: 'ho', m: 'sea', r: 2, n: ['Hairtail', 'Cá Hố'], w: [0.5, 3], c: { ph: ['night', 'dusk'] }, sp: { art: 'raf', k: 'ho', top: '#8796b8', body: '#e8eef8', belly: '#ffffff', fin: '#c9d6ea', aura: '#e8eef8' } },
    { id: 'maotien', m: 'sea', r: 3, n: ['Lionfish', 'Cá Mao Tiên'], w: [0.3, 1.5], c: { ph: ['dusk', 'night'] }, sp: { art: 'raf', k: 'maotien', top: '#c87868', body: '#ffe8dc', belly: '#ffffff', fin: '#e0475f' } },
    { id: 'vet', m: 'sea', r: 3, n: ['Parrotfish', 'Cá Vẹt'], w: [1, 6], c: { ph: ['day', 'dawn'] }, sp: { art: 'raf', k: 'vet', top: '#1f8a7a', body: '#4fd8b0', belly: '#a8f4dc', fin: '#ff7ab8' } },
    { id: 'lich', m: 'sea', r: 3, n: ['Moray Eel', 'Cá Lịch'], w: [2, 10], c: { ph: ['night'] }, sp: { art: 'raf', k: 'lich', top: '#5a6a22', body: '#c0b050', belly: '#eee4a4', fin: '#6a7a2a' } },
    { id: 'matrang', m: 'sea', r: 3, n: ['Ocean Sunfish', 'Cá Mặt Trăng'], w: [20, 80], c: { wx: ['clear', 'fog'] }, sp: { art: 'raf', k: 'matrang', top: '#6a7a9a', body: '#c9d6ea', belly: '#f4f7ff', fin: '#8796b8' } },
    { id: 'heo', m: 'sea', r: 4, n: ['Dolphin', 'Cá Heo'], w: [40, 150], c: { ph: ['day', 'dawn', 'dusk'], wx: ['clear', 'rain'] }, sp: { art: 'dolphin', top: '#3f6aa8', body: '#7aa8dc', belly: '#f4faff', fin: '#3f6aa8', fx: 'bubbles' } },
    { id: 'maptr', m: 'sea', r: 4, n: ['Great White Shark', 'Cá Mập Trắng'], w: [150, 600], c: { wx: ['storm', 'rain', 'fog'] }, sp: { art: 'raf', k: 'maptr', top: '#4a5a70', body: '#7c8ea6', belly: '#ffffff', fin: '#4a5a70' } },
    { id: 'co', m: 'sea', r: 4, n: ['Sailfish', 'Cá Cờ'], w: [20, 90], c: { ph: ['day'] }, sp: { art: 'raf', k: 'co', top: '#1f2a6b', body: '#3b6dd6', belly: '#e8eef8', fin: '#2a4aa8', sword: 1 } },
    { id: 'manta', m: 'sea', r: 4, n: ['Manta Ray', 'Cá Đuối Manta'], w: [300, 1400], c: { ph: ['night', 'dusk'] }, sp: { ray: 1, art: 'raray', kind: 'manta', top: '#12172e', body: '#2a3460', belly: '#e8eef8', fin: '#5a78b8', shoulder: '#eef4ff' } },
    { id: 'voixanh', m: 'sea', r: 5, n: ['Blue Whale', 'Cá Voi Xanh'], w: [3000, 9000], c: { ph: ['day', 'dawn', 'dusk'] }, pool: 26, sp: { art: 'raf', k: 'voixanh', top: '#2a4a8a', body: '#5a8ad0', belly: '#c8dcf4', fin: '#2a4a8a', whale: 1, sz: 1.8, aura: '#8fd8ff', fx: 'deep' } },
    { id: 'orca', m: 'sea', r: 5, n: ['Storm Orca', 'Cá Voi Sát Thủ Bão'], w: [1500, 5000], c: { wx: ['storm', 'rain'] }, pool: 22, sp: { art: 'raf', k: 'orca', top: '#0e1322', body: '#1a2032', belly: '#20263a', fin: '#141a2a', whale: 1, sz: 1.5, aura: '#ffe08a', fx: 'storm' } },
    { id: 'thuylong', m: 'sea', r: 5, n: ['Pearl Sea Dragon', 'Thủy Long Ngọc Trai'], w: [30, 120], c: { ph: ['night'] }, pool: 18, sp: { art: 'dragon', head: 'dragon', top: '#3a7ab8', body: '#8fe8e8', belly: '#fff4fa', fin: '#ffb0dc', tip: '#ffffff', scales: '#4aa8c0', gild: '#ffd6f0', mane: '#ffc4e8', horn: '#fff0fa', whisk: '#ffd6f0', frill: '#ffb0dc', wings: '#ffc4e8', tail: 'fluke', pearl: 1, eye: '#ff8ad0', fx: 'sparkle', sz: 1.4, aura: '#bff8ff' } },
    // ---- Ha Long Bay (m: 'halong'): limestone islands, junk boats, jade water
    { id: 'kim', m: 'halong', r: 1, n: ['Needlefish', 'Cá Kìm'], w: [0.05, 0.4], sp: { art: 'raf', k: 'kim', top: '#2f6a6a', body: '#8fd0c0', belly: '#f0fff8', fin: '#5aa898', sword: 1 } },
    { id: 'lep', m: 'halong', r: 1, n: ['Hairfin Anchovy', 'Cá Lẹp'], w: [0.02, 0.1], sp: { art: 'raf', k: 'lep', top: '#5a7a8a', body: '#c9dce4', belly: '#ffffff', fin: '#ffd27a' } },
    { id: 'phen', m: 'halong', r: 1, n: ['Goatfish', 'Cá Phèn'], w: [0.1, 0.6], sp: { art: 'raf', k: 'phen', top: '#d0586e', body: '#ff9a8a', belly: '#fff0e0', fin: '#ffc87a', whisk: '#ffd23a' } },
    { id: 'duc', m: 'halong', r: 1, n: ['Sand Whiting', 'Cá Đục'], w: [0.05, 0.4], sp: { art: 'raf', k: 'duc', top: '#a8946a', body: '#e4d8b4', belly: '#fffcf4', fin: '#d8c69a' } },
    { id: 'liet', m: 'halong', r: 1, n: ['Ponyfish', 'Cá Liệt'], w: [0.05, 0.3], sp: { art: 'raf', k: 'liet', top: '#8a9ab0', body: '#dce6f0', belly: '#ffffff', fin: '#c8d4e0' } },
    { id: 'bop', m: 'halong', r: 1, n: ['Mud Goby', 'Cá Bống Bớp'], w: [0.1, 0.5], c: { ph: ['night', 'dusk', 'dawn'] }, sp: { art: 'raf', k: 'bop', top: '#5a4a32', body: '#a8885a', belly: '#e8d8b0', fin: '#8a7048' } },
    { id: 'chimtr', m: 'halong', r: 2, n: ['Silver Pomfret', 'Cá Chim Trắng'], w: [0.3, 2], sp: { art: 'raf', k: 'chimtr', top: '#9fb0c8', body: '#eef2fa', belly: '#ffffff', fin: '#b8c6dc' } },
    { id: 'nhu', m: 'halong', r: 2, n: ['Threadfin', 'Cá Nhụ'], w: [0.5, 4], sp: { art: 'raf', k: 'nhu', top: '#7a8a6a', body: '#dce0c0', belly: '#fffff4', fin: '#e8c87a' } },
    { id: 'uc', m: 'halong', r: 2, n: ['Sea Catfish', 'Cá Úc'], w: [0.5, 5], c: { ph: ['night', 'dusk'], or: { wx: ['rain', 'storm'] } }, sp: { art: 'raf', k: 'uc', top: '#3a4a5a', body: '#8a9aaa', belly: '#f0f4f8', fin: '#5a6a7a', whisk: '#8a9aaa' } },
    { id: 'cang', m: 'halong', r: 2, n: ['Tiger Perch', 'Cá Căng'], w: [0.2, 1.2], sp: { art: 'raf', k: 'cang', top: '#7a8a9a', body: '#dce4ec', belly: '#ffffff', fin: '#b8c4d0' } },
    { id: 'gio', m: 'halong', r: 2, n: ['Cobia', 'Cá Giò'], w: [3, 20], c: { ph: ['day', 'dawn'] }, sp: { art: 'raf', k: 'gio', top: '#2e2a2c', body: '#5e5654', belly: '#f0ece0', fin: '#3a3432' } },
    { id: 'thuhl', m: 'halong', r: 3, n: ['Ha Long Mackerel', 'Cá Thu Hạ Long'], w: [2, 10], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'thuhl', top: '#2a5088', body: '#a8c4e0', belly: '#f8fbff', fin: '#3a5a8a' } },
    { id: 'song', m: 'halong', r: 3, n: ['Tiger Grouper', 'Cá Song Vằn'], w: [2, 12], sp: { art: 'raf', k: 'song', top: '#5a5230', body: '#c0ac70', belly: '#f0e8c8', fin: '#8a7c48' } },
    { id: 'nochoa', m: 'halong', r: 3, n: ['Tiger Puffer', 'Cá Nóc Hoa'], w: [0.5, 3], sp: { art: 'raf', k: 'nochoa', top: '#3a4254', body: '#a8b0bc', belly: '#ffffff', fin: '#ffd27a' } },
    { id: 'chinhbien', m: 'halong', r: 3, n: ['Marbled Eel', 'Cá Chình Hoa'], w: [2, 12], c: { ph: ['night'] }, sp: { art: 'raf', k: 'chinhbien', top: '#5a5424', body: '#b0a058', belly: '#f0e4b0', fin: '#6a6430' } },
    { id: 'duoibong', m: 'halong', r: 4, n: ['Whipray', 'Cá Đuối Bồng'], w: [20, 120], c: { wx: ['clear', 'fog'] }, sp: { ray: 1, art: 'raray', kind: 'whip', top: '#6a563e', body: '#a08a62', belly: '#f0e8d8', fin: '#c8a870', sting: 1, thorns: '#f0e0b8', tb: '#e8d8b0' } },
    { id: 'songvua', m: 'halong', r: 4, n: ['Giant Grouper', 'Cá Song Vua'], w: [50, 300], c: { ph: ['dusk', 'night'] }, sp: { art: 'raf', k: 'songvua', top: '#4a4a34', body: '#8a8a62', belly: '#d8d4b0', fin: '#f0c03a' } },
    { id: 'chem', m: 'halong', r: 4, n: ['Rock Barramundi', 'Cá Chẽm Đá'], w: [10, 50], c: { wx: ['rain', 'storm', 'fog'] }, sp: { art: 'raf', k: 'chem', top: '#4a5a6a', body: '#a8b8c8', belly: '#f4f8ff', fin: '#5a6a7a' } },
    { id: 'ronghl', m: 'halong', r: 5, n: ['Ha Long Dragon', 'Rồng Hạ Long'], w: [40, 150], c: { ph: ['dawn', 'dusk'], or: { wx: ['fog'] } }, pool: 22, sp: { art: 'dragon', head: 'dragon', top: '#0f6a48', body: '#2fc078', belly: '#fff0a8', fin: '#ffc83a', tip: '#ff7a3a', scales: '#0f5a3a', gild: '#ffe88a', mane: '#ff9a2a', horn: '#ffd86a', beard: '#ffc83a', whisk: '#ffd27a', legs: 1, waves: 1.7, amp: 0.14, thick: 0.06, fx: 'sparkle', sz: 1.5, aura: '#ffe08a' } },
    { id: 'caong', m: 'halong', r: 5, n: ['Whale Lord', 'Cá Ông'], w: [4000, 12000], c: { wx: ['storm', 'rain'] }, pool: 24, sp: { art: 'humpback', top: '#1c232e', body: '#46525f', belly: '#c8d0da', fin: '#1c232e', whale: 1, pleats: 1, barn: '#e8e2d4', scar: '#dfe6ee', eye: '#ffc94a', h: 0.36, sz: 2.1, aura: '#ffc94a', fx: 'holy' } },
    { id: 'koivuong', r: 5, n: ['Koi King', 'Cá Koi Vương'], w: [15, 45], c: { ph: ['day', 'dawn'], wx: ['clear', 'rainbow', 'wind'] }, pool: 16, sp: { art: 'noble', kind: 'koi', fat: 1.18, top: '#ff8a3a', body: '#fff6ee', belly: '#ffffff', fin: '#ff6a4a', tip: '#ffe0b0', patch: '#f03a3a', scales: '#ffc84a', gild: '#ffe08a', whisk: '#ffd27a', crown: 1, eye: '#ffd23a', tail: 'fork', fx: 'sparkle', sz: 1.2, aura: '#ffd27a' } },
    { id: 'mapvoi', m: 'sea', r: 5, n: ['Whale Shark', 'Cá Mập Voi'], w: [5000, 15000], c: { wx: ['fog', 'wind', 'rainbow', 'meteor'] }, pool: 24, sp: { art: 'raf', k: 'mapvoi', top: '#1f3a66', body: '#3a6aa8', belly: '#eef6ff', fin: '#26456f', sz: 1.9, aura: '#bfe8ff' } },
    { id: 'duoithan', m: 'halong', r: 5, n: ['Spirit Ray', 'Đuối Thần'], w: [800, 2000], c: { wx: ['clear', 'meteor', 'rainbow', 'wind'] }, pool: 20, sp: { art: 'ray', kind: 'manta', top: '#0a2440', body: '#1a6a88', belly: '#9ffff0', fin: '#5af0d8', runes: '#7effea', eye: '#c8fff4', sz: 1.6, aura: '#7ee8d0' } },
    // ---- Mekong floating market (m: 'mekong'): brown river, nipa palms, fruit boats
    { id: 'tra', m: 'mekong', r: 1, n: ['Swai Catfish', 'Cá Tra'], w: [0.5, 4], sp: { art: 'raf', k: 'tra', top: '#4a5a6a', body: '#9aa8b8', belly: '#f4f6fa', fin: '#7a8898', whisk: '#9aa8b8' } },
    { id: 'basa', m: 'mekong', r: 1, n: ['Basa Fish', 'Cá Basa'], w: [0.5, 3], sp: { art: 'raf', k: 'basa', top: '#7a8a7a', body: '#c8d0c0', belly: '#ffffff', fin: '#a8b4a4', whisk: '#c0c8b8' } },
    { id: 'rodong', m: 'mekong', r: 1, n: ['Climbing Perch', 'Cá Rô Đồng'], w: [0.05, 0.3], sp: { art: 'raf', k: 'rodong', top: '#3a4a2a', body: '#8a9a52', belly: '#e4e4a8', fin: '#6a7a40' } },
    { id: 'keomk', m: 'mekong', r: 1, n: ['Mudskipper', 'Cá Kèo'], w: [0.02, 0.1], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'keomk', top: '#5a4a3a', body: '#a89070', belly: '#e8dcc0', fin: '#8a7252' } },
    { id: 'longtong', m: 'mekong', r: 1, n: ['Rasbora', 'Cá Lòng Tong'], w: [0.01, 0.05], sp: { art: 'raf', k: 'longtong', top: '#7a7a3a', body: '#e4dca0', belly: '#fffcf0', fin: '#ffb05a' } },
    { id: 'chot', m: 'mekong', r: 1, n: ['Mystus Catfish', 'Cá Chốt'], w: [0.05, 0.3], c: { ph: ['night', 'dusk'], or: { wx: ['rain'] } }, sp: { art: 'raf', k: 'chot', top: '#7a6a40', body: '#d8c090', belly: '#fcf4e0', fin: '#a89060', whisk: '#c8b080' } },
    { id: 'sacran', m: 'mekong', r: 2, n: ['Snakeskin Gourami', 'Cá Sặc Rằn'], w: [0.1, 0.5], sp: { art: 'raf', k: 'sacran', top: '#4a5a3a', body: '#a4b278', belly: '#ecf0cc', fin: '#7f8f58' } },
    { id: 'taituong', m: 'mekong', r: 2, n: ['Giant Gourami', 'Cá Tai Tượng'], w: [1, 6], sp: { art: 'raf', k: 'taituong', top: '#7a6450', body: '#d0b090', belly: '#f8e8d0', fin: '#d87868' } },
    { id: 'bonglau', m: 'mekong', r: 2, n: ['Bong Lau Catfish', 'Cá Bông Lau'], w: [1, 8], c: { ph: ['dusk', 'night', 'dawn'] }, sp: { art: 'raf', k: 'bonglau', top: '#4a6a90', body: '#b8c8d8', belly: '#ffffff', fin: '#ffcf5a', whisk: '#a8b8c8' } },
    { id: 'hevang', m: 'mekong', r: 2, n: ['Red-tailed Barb', 'Cá He Vàng'], w: [0.2, 1], c: { wx: ['clear', 'rainbow', 'wind'] }, sp: { art: 'raf', k: 'hevang', top: '#b88a2a', body: '#ffdc7a', belly: '#fff8e0', fin: '#e83a4a' } },
    { id: 'linhong', m: 'mekong', r: 2, n: ['Flood Mud Carp', 'Cá Linh Ống'], w: [0.05, 0.3], c: { wx: ['rain', 'storm', 'fog'] }, sp: { art: 'raf', k: 'linhong', top: '#6a7a9a', body: '#d8e2f2', belly: '#ffffff', fin: '#ff9a5a' } },
    { id: 'thatlat', m: 'mekong', r: 3, n: ['Clown Featherback', 'Cá Thát Lát'], w: [0.5, 3], sp: { art: 'raf', k: 'thatlat', top: '#6a7080', body: '#ccd0dc', belly: '#f8f8ff', fin: '#a8aec0' } },
    { id: 'locbong', m: 'mekong', r: 3, n: ['Giant Snakehead', 'Cá Lóc Bông'], w: [3, 15], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'locbong', top: '#2a3a2a', body: '#6a7a5a', belly: '#eef0dc', fin: '#3a4a3a' } },
    { id: 'domdom', m: 'mekong', r: 3, n: ['Firefly Fish', 'Cá Đom Đóm'], w: [0.1, 0.6], c: { wx: ['firefly'] }, sp: { art: 'raf', k: 'domdom', top: '#3a4a34', body: '#6a8a54', belly: '#c8f0a0', fin: '#a8e05a', aura: '#d8ff7a' } },
    { id: 'vodem', m: 'mekong', r: 4, n: ['Black-ear Catfish', 'Cá Vồ Đém'], w: [10, 40], c: { wx: ['rain', 'storm', 'fog'] }, sp: { art: 'raf', k: 'vodem', top: '#4a5064', body: '#9aa0b0', belly: '#f0f2f8', fin: '#5a6076', whisk: '#9aa0b0' } },
    { id: 'nganlong', m: 'mekong', r: 4, n: ['Rainbow Arowana', 'Cá Ngân Long'], w: [3, 10], c: { wx: ['rainbow'] }, sp: { art: 'raf', k: 'nganlong', top: '#5a7aa0', body: '#e8f0f8', belly: '#ffffff', fin: '#ff9ab8', whisk: '#ffd27a', aura: '#ffd6f0' } },
    { id: 'tradau', m: 'mekong', r: 5, n: ['Mekong Giant Catfish', 'Cá Tra Dầu'], w: [150, 300], c: { wx: ['rain', 'storm', 'fog'], or: { ph: ['dawn'] } }, pool: 22, sp: { art: 'raf', k: 'tradau', top: '#46525e', body: '#94a2b0', belly: '#fbf6f0', fin: '#6a7884', whisk: '#c8d0d8', sz: 1.6, aura: '#ffe08a' } },
    { id: 'hokhong', m: 'mekong', r: 5, n: ['Giant Barb', 'Cá Hô'], w: [100, 250], c: { ph: ['day', 'dusk'], wx: ['clear', 'rainbow', 'wind'] }, pool: 20, sp: { art: 'raf', k: 'hokhong', top: '#8a5a1a', body: '#e8b84a', belly: '#fff2c8', fin: '#c82a3a', tip: '#ff8a5a', gild: '#fff6c0', fx: 'sparkle', sz: 1.4, aura: '#ffd27a' } },
    { id: 'duoisong', m: 'mekong', r: 5, n: ['Giant River Stingray', 'Cá Đuối Sông Khổng Lồ'], w: [300, 600], c: { ph: ['night'] }, pool: 22, sp: { art: 'raray', kind: 'river', top: '#5a4632', body: '#94785a', belly: '#e8d0a0', fin: '#e8d0a8', thorns: '#fff0c8', sting: 1, eye: '#ffd23a', sz: 1.6, aura: '#ffe08a' } },
    // ---- Phu Quoc (m: 'phuquoc'): white sand, turquoise water, squid boats' lights at night
    { id: 'combac', m: 'phuquoc', r: 1, n: ['Black Anchovy', 'Cá Cơm Than'], w: [0.01, 0.06], sp: { art: 'raf', k: 'combac', top: '#2a3a5a', body: '#8aa0c0', belly: '#eef4fc', fin: '#6f82a4' } },
    { id: 'trichpq', m: 'phuquoc', r: 1, n: ['Phu Quoc Herring', 'Cá Trích Phú Quốc'], w: [0.05, 0.3], sp: { art: 'raf', k: 'trichpq', top: '#1f4a8a', body: '#7ac0f0', belly: '#f4fbff', fin: '#5a98cc' } },
    { id: 'suot', m: 'phuquoc', r: 1, n: ['Silverside', 'Cá Suốt'], w: [0.02, 0.15], sp: { art: 'raf', k: 'suot', top: '#6a9aa8', body: '#c8e4ec', belly: '#f4fdff', fin: '#a8d0dc' } },
    { id: 'son', m: 'phuquoc', r: 1, n: ['Cardinalfish', 'Cá Sơn'], w: [0.02, 0.1], c: { ph: ['night', 'dusk'] }, sp: { art: 'raf', k: 'son', top: '#c83a4a', body: '#ff7a72', belly: '#ffd8d0', fin: '#f05a64' } },
    { id: 'mucong', m: 'phuquoc', r: 2, n: ['Squid', 'Mực Ống'], w: [0.1, 0.8], c: { ph: ['night', 'dusk'] }, sp: { art: 'rasquid', fins: 'arrow', top: '#b8566a', body: '#f4ccd2', belly: '#fff4f6', fin: '#e8a0b2', sh: 0.082 } },
    { id: 'nhong', m: 'phuquoc', r: 2, n: ['Barracuda', 'Cá Nhồng'], w: [1, 8], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'nhong', top: '#3a4a5a', body: '#a8b8c8', belly: '#f8fbfe', fin: '#5a6a7a' } },
    { id: 'cam', m: 'phuquoc', r: 2, n: ['Amberjack', 'Cá Cam'], w: [2, 12], sp: { art: 'raf', k: 'cam', top: '#4a6a88', body: '#a8c0d0', belly: '#f8fbfe', fin: '#e8c25a' } },
    { id: 'chimden', m: 'phuquoc', r: 2, n: ['Black Pomfret', 'Cá Chim Đen'], w: [0.5, 3], sp: { art: 'raf', k: 'chimden', top: '#23262e', body: '#50545e', belly: '#7c808a', fin: '#30343e' } },
    { id: 'mucla', m: 'phuquoc', r: 3, n: ['Bigfin Reef Squid', 'Mực Lá'], w: [0.5, 3], c: { ph: ['night'] }, sp: { art: 'rasquid', fins: 'long', top: '#8a5a9a', body: '#e8c8f0', belly: '#fff4ff', fin: '#c8a0e0', bands: '#8a5a9a', sh: 0.115, eye: '#b8ffe0', aura: '#e0c8ff' } },
    { id: 'musao', m: 'phuquoc', r: 3, n: ['Coral Trout', 'Cá Mú Sao'], w: [1, 6], sp: { art: 'raf', k: 'musao', top: '#b82a34', body: '#ff5e4a', belly: '#ffb8a4', fin: '#d8403e' } },
    { id: 'hoangde', m: 'phuquoc', r: 3, n: ['Emperor Angelfish', 'Cá Hoàng Đế'], w: [0.3, 1.5], c: { ph: ['day'] }, sp: { art: 'raf', k: 'hoangde', top: '#1f3a9a', body: '#2f5cd0', belly: '#3f74e4', fin: '#ffc83a' } },
    { id: 'nucheo', m: 'phuquoc', r: 3, n: ['Mahi-mahi', 'Cá Nục Heo'], w: [3, 15], c: { wx: ['clear', 'wind', 'rainbow'] }, sp: { art: 'raf', k: 'nucheo', top: '#1f7a6a', body: '#6ad08a', belly: '#ffe86a', fin: '#3aa8e0' } },
    { id: 'ngudd', m: 'phuquoc', r: 4, n: ['Yellowfin Tuna', 'Cá Ngừ Đại Dương'], w: [30, 150], c: { ph: ['day', 'dawn'] }, sp: { art: 'raf', k: 'ngudd', top: '#1a2a5a', body: '#8a9cc0', belly: '#f8fafe', fin: '#ffd23a' } },
    { id: 'mapran', m: 'phuquoc', r: 4, n: ['Blacktip Reef Shark', 'Cá Mập Vây Đen'], w: [15, 60], c: { wx: ['storm', 'rain', 'wind'] }, sp: { art: 'raf', k: 'mapran', top: '#7a7460', body: '#b8b09a', belly: '#ffffff', fin: '#8a846e' } },
    { id: 'bobien', m: 'phuquoc', r: 5, n: ['Dugong', 'Bò Biển'], w: [250, 600], c: { ph: ['day', 'dawn'] }, pool: 20, sp: { art: 'raf', k: 'bobien', top: '#6a7488', body: '#a4acba', belly: '#d8dade', fin: '#7a8498', fx: 'bubbles', sz: 1.4, aura: '#bff0e0' } },
    { id: 'mucvuong', m: 'phuquoc', r: 5, n: ['Kraken Squid', 'Mực Khổng Lồ'], w: [100, 300], c: { ph: ['night'], or: { wx: ['storm'] } }, pool: 22, sp: { art: 'rasquid', fins: 'heart', top: '#6a1a2a', body: '#c83a4a', belly: '#ffb0a4', fin: '#a82a3a', eye: '#ffd27a', er: 0.056, al: 1.2, sh: 0.1, sz: 1.7, aura: '#ff8a8a', fx: 'sparkle' } },
    { id: 'nguvua', m: 'phuquoc', r: 5, n: ['Bluefin King', 'Vua Cá Ngừ'], w: [300, 700], c: { ph: ['day', 'dawn', 'dusk'], wx: ['wind', 'rain', 'fog'] }, pool: 20, sp: { art: 'raf', k: 'nguvua', top: '#0a1c58', body: '#7c96cc', belly: '#f8fbff', fin: '#ffc81a', fx: 'sparkle', sz: 1.4, aura: '#9fd8ff' } },
    // ---- monsters (r 6): one room boss per map. sk = its move during the fight (app.js onSkill)
    // ---- Hoi An (m: 'hoian'): the Hoai river, yellow old houses, lanterns, the covered bridge
    { id: 'bongcat', m: 'hoian', r: 1, n: ['Sand Goby', 'Cá Bống Cát'], w: [0.02, 0.15], sp: { art: 'raf', k: 'bongcat', top: '#a08c62', body: '#e4d4ac', belly: '#fffaf0', fin: '#c4b080' } },
    { id: 'mom', m: 'hoian', r: 1, n: ['Silver Biddy', 'Cá Móm'], w: [0.05, 0.3], sp: { art: 'raf', k: 'mom', top: '#8a9ab0', body: '#e4ecf4', belly: '#ffffff', fin: '#c8d4e4' } },
    { id: 'moihoai', m: 'hoian', r: 1, n: ['Gizzard Shad', 'Cá Mòi'], w: [0.05, 0.25], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'moihoai', top: '#4a6a8a', body: '#c8dcec', belly: '#fafdff', fin: '#9ab8d0' } },
    { id: 'dia', m: 'hoian', r: 1, n: ['Rabbitfish', 'Cá Dìa'], w: [0.1, 0.6], sp: { art: 'raf', k: 'dia', top: '#6a6a3a', body: '#a8a262', belly: '#e8e4b8', fin: '#8a8448' } },
    { id: 'ngat', m: 'hoian', r: 1, n: ['Eel Catfish', 'Cá Ngát'], w: [0.2, 1.5], c: { ph: ['night', 'dusk'] }, sp: { art: 'raf', k: 'ngat', top: '#2a2430', body: '#5c5058', belly: '#d8d0cc', fin: '#3a3440', whisk: '#8a7c84' } },
    { id: 'hanh', m: 'hoian', r: 2, n: ['Black Seabream', 'Cá Hanh'], w: [0.3, 1.5], sp: { art: 'raf', k: 'hanh', top: '#3a3a4a', body: '#8a8aa0', belly: '#e8e8f0', fin: '#4a4a5e' } },
    { id: 'nau', m: 'hoian', r: 2, n: ['Spotted Scat', 'Cá Nâu'], w: [0.1, 0.8], c: { wx: ['clear', 'wind', 'rainbow', 'lantern'] }, sp: { art: 'raf', k: 'nau', top: '#6a7a44', body: '#c0c684', belly: '#f4f0cc', fin: '#8a7a42' } },
    { id: 'bonca', m: 'hoian', r: 2, n: ['River Flounder', 'Cá Bơn Cát'], w: [0.2, 1.2], c: { ph: ['night', 'dawn'] }, sp: { art: 'raf', k: 'bonca', top: '#8a7450', body: '#c4a678', belly: '#dcc498', fin: '#a88c60' } },
    { id: 'dua', m: 'hoian', r: 2, n: ['Krempf Catfish', 'Cá Dứa'], w: [1, 6], c: { wx: ['rain', 'storm', 'fog'] }, sp: { art: 'raf', k: 'dua', top: '#5a7084', body: '#b8c8d0', belly: '#fff8e4', fin: '#ffd86a', whisk: '#c8d0d0' } },
    { id: 'bongtuong', m: 'hoian', r: 3, n: ['Marble Goby', 'Cá Bống Tượng'], w: [0.5, 2.5], c: { ph: ['night', 'dusk'] }, sp: { art: 'raf', k: 'bongtuong', top: '#4a3a24', body: '#94784e', belly: '#e8dcc0', fin: '#6a5434' } },
    { id: 'hongmy', m: 'hoian', r: 3, n: ['Mangrove Snapper', 'Cá Hồng Mỹ'], w: [1, 5], c: { ph: ['day', 'dusk'] }, sp: { art: 'raf', k: 'hongmy', top: '#a8402e', body: '#e88a6a', belly: '#fff0e8', fin: '#c85a48' } },
    { id: 'chephoi', m: 'hoian', r: 3, n: ['Festival Carp', 'Cá Chép Hội'], w: [1, 5], c: { wx: ['lantern'] }, sp: { art: 'raf', k: 'chephoi', top: '#d8344e', body: '#ffc85a', belly: '#fff4d0', fin: '#f04a4a', whisk: '#d8344e', aura: '#ffb84d' } },
    { id: 'chinhhoa', m: 'hoian', r: 4, n: ['Marbled Eel', 'Cá Chình Hoa'], w: [3, 15], c: { ph: ['night'], wx: ['rain', 'storm', 'fog', 'lantern'] }, sp: { art: 'raf', k: 'chinhhoa', top: '#4a4a22', body: '#8f8c48', belly: '#ece4b0', fin: '#5e5c2c' } },
    { id: 'anhvu', m: 'hoian', r: 4, n: ['Royal Anh Vu', 'Cá Anh Vũ'], w: [1, 4], c: { ph: ['dawn'] }, sp: { art: 'raf', k: 'anhvu', top: '#4a5a44', body: '#94a482', belly: '#f0f0dc', fin: '#c05a64', whisk: '#ffd27a', aura: '#ffe08a' } },
    { id: 'hoadang', m: 'hoian', r: 5, n: ['Lantern Spirit Koi', 'Cá Thần Hoa Đăng'], w: [20, 60], c: { wx: ['lantern'] }, pool: 18, sp: { art: 'lanternfish', top: '#e83a2a', body: '#ff8a3a', belly: '#ffe08a', fin: '#ffc84a', tip: '#ff5a3a', fx: 'lanterns', sz: 1.3, aura: '#ffb84d' } },
    { id: 'chinhmun', m: 'hoian', r: 5, n: ['Giant Black Eel', 'Cá Chình Mun Khổng Lồ'], w: [40, 120], c: { wx: ['rain', 'storm', 'fog'], or: { ph: ['night'] } }, pool: 20, sp: { art: 'raf', k: 'chinhmun', top: '#08081a', body: '#2a2850', belly: '#6a68a0', fin: '#4a3ad0', sz: 1.6, aura: '#8a7cff' } },
    // ---- the Amazon (m: 'amazon'): jungle river, giant water lilies, heavy rain
    { id: 'neon', m: 'amazon', r: 1, n: ['Neon Tetra', 'Cá Neon'], w: [0.002, 0.01], sp: { art: 'rbfish', k: 'neon', top: '#4a6a5a', body: '#c8dcd8', belly: '#ffffff', fin: '#b8dcf0' } },
    { id: 'pacu', m: 'amazon', r: 1, n: ['Pacu', 'Cá Chim Trắng Nước Ngọt'], w: [0.5, 4], sp: { art: 'rbfish', k: 'pacu', top: '#4e5c6a', body: '#b8c4cc', belly: '#f0e4dc', fin: '#5a6672' } },
    { id: 'oscar', m: 'amazon', r: 1, n: ['Oscar', 'Cá Oscar'], w: [0.2, 1.5], sp: { art: 'rbfish', k: 'oscar', top: '#1c1a1c', body: '#3e3630', belly: '#5a4030', fin: '#2c2826', tip: '#4a3e36' } },
    { id: 'corydoras', m: 'amazon', r: 1, n: ['Corydoras', 'Cá Chuột'], w: [0.005, 0.03], c: { ph: ['night', 'dusk'] }, sp: { art: 'rbfish', k: 'corydoras', top: '#6a6a48', body: '#c8bc94', belly: '#fbf4e2', fin: '#b8ac84', whisk: '#e8c8a0' } },
    { id: 'angelfish', m: 'amazon', r: 1, n: ['Angelfish', 'Cá Thần Tiên'], w: [0.01, 0.05], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'rbfish', k: 'angelfish', top: '#b8b090', body: '#f2efe2', belly: '#ffffff', fin: '#e8e4d0', tip: '#fffdf0' } },
    { id: 'piranha', m: 'amazon', r: 2, n: ['Red-bellied Piranha', 'Cá Piranha Bụng Đỏ'], w: [0.3, 2], sp: { art: 'rbfish', k: 'piranha', top: '#3c4c5c', body: '#a4b4c2', belly: '#e8303a', fin: '#4a5866' } },
    { id: 'discus', m: 'amazon', r: 2, n: ['Discus', 'Cá Dĩa'], w: [0.1, 0.4], c: { wx: ['clear', 'rainbow', 'wind'] }, sp: { art: 'rbfish', k: 'discus', top: '#d0481e', body: '#f88a42', belly: '#ffc47a', fin: '#3ab0e8', tip: '#ffb06a', zig: '#38c0f0' } },
    { id: 'cichla', m: 'amazon', r: 2, n: ['Peacock Bass', 'Cá Vược Công'], w: [1, 6], c: { ph: ['day', 'dawn'] }, sp: { art: 'rbfish', k: 'cichla', top: '#4e6420', body: '#d8c03e', belly: '#fff0b0', fin: '#e8562a', tip: '#ff8a4a' } },
    { id: 'redtail', m: 'amazon', r: 3, n: ['Redtail Catfish', 'Cá Hồng Vĩ Mỏ Vịt'], w: [5, 30], c: { ph: ['night', 'dusk'] }, sp: { art: 'rbfish', k: 'redtail', top: '#2a282e', body: '#4a464c', belly: '#fdf8ea', fin: '#e8421a' } },
    { id: 'rongden', m: 'amazon', r: 3, n: ['Black Arowana', 'Cá Rồng Đen'], w: [2, 5], c: { ph: ['day', 'dusk'] }, sp: { art: 'rbfish', k: 'rongden', top: '#1c2030', body: '#525a74', belly: '#c4cce0', fin: '#2c3046', tip: '#7a5ab8' } },
    { id: 'chinhdien', m: 'amazon', r: 3, n: ['Electric Eel', 'Cá Chình Điện'], w: [5, 20], c: { wx: ['storm', 'rain'], or: { ph: ['night'] } }, sp: { art: 'rbfish', k: 'chinhdien', top: '#2e3420', body: '#5e6440', belly: '#c8a058', fin: '#6a6a48', tip: '#a89a6a', eel: 1, aura: '#9ae0ff' } },
    { id: 'payara', m: 'amazon', r: 4, n: ['Payara (Vampire Fish)', 'Cá Ma Cà Rồng'], w: [3, 15], c: { ph: ['night', 'dawn'] }, sp: { art: 'rbfish', k: 'payara', top: '#4e6070', body: '#ccd8e2', belly: '#ffffff', fin: '#7a8a98', tip: '#d86a4a' } },
    { id: 'duoibao', m: 'amazon', r: 4, n: ['Ocellate River Stingray', 'Cá Đuối Báo'], w: [5, 20], c: { wx: ['clear', 'fog', 'rain'] }, sp: { art: 'rbray', ray: 1, top: '#4a3420', body: '#8a6640', belly: '#f0e4d0', fin: '#ff9a3a', sz: 1 } },
    { id: 'haituong', m: 'amazon', r: 5, n: ['Arapaima', 'Cá Hải Tượng'], w: [100, 200], c: { wx: ['rain', 'fog', 'storm'], or: { ph: ['dawn'] } }, pool: 22, sp: { art: 'rbfish', k: 'haituong', top: '#1c3a34', body: '#4e7c66', belly: '#c8c8a0', fin: '#c0301c', tip: '#ff7a3a', sz: 1.7, fx: 'sparkle', aura: '#ff8a5a' } },
    { id: 'botohong', m: 'amazon', r: 5, n: ['Pink River Dolphin', 'Cá Heo Hồng Amazon'], w: [80, 160], c: { wx: ['rainbow', 'clear'], ph: ['day', 'dawn', 'dusk'] }, pool: 18, sp: { art: 'dolphin', kind: 'boto', top: '#e87aa0', body: '#ffa8c6', belly: '#ffe8f0', fin: '#f0809f', fx: 'sparkle', sz: 1.4, aura: '#ffb8d8' } },
    // ---- Mount Fuji (m: 'fuji'): a still lake under the mountain, a red torii, cherry blossoms
    { id: 'wakasagi', m: 'fuji', r: 1, n: ['Pond Smelt', 'Cá Wakasagi'], w: [0.005, 0.03], sp: { art: 'rbfish', k: 'wakasagi', top: '#8aa090', body: '#dfe8ec', belly: '#ffffff', fin: '#d0dce4' } },
    { id: 'funa', m: 'fuji', r: 1, n: ['Crucian Carp', 'Cá Diếc Nhật'], w: [0.1, 0.8], sp: { art: 'rbfish', k: 'funa', top: '#5a5430', body: '#b0a060', belly: '#f0e8c0', fin: '#7a7446', tip: '#a89c68' } },
    { id: 'oikawa', m: 'fuji', r: 1, n: ['Pale Chub', 'Cá Oikawa'], w: [0.02, 0.1], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'rbfish', k: 'oikawa', top: '#3a6a78', body: '#a8d4e0', belly: '#fff4f0', fin: '#ff8a7a' } },
    { id: 'dojo', m: 'fuji', r: 1, n: ['Pond Loach', 'Cá Chạch Bùn Nhật'], w: [0.01, 0.05], c: { wx: ['rain', 'fog'], or: { ph: ['night'] } }, sp: { art: 'rbfish', k: 'dojo', top: '#5e4a30', body: '#a88a58', belly: '#f0e0b8', fin: '#8a7048', whisk: '#8a6a44', eel: 1 } },
    { id: 'ayu', m: 'fuji', r: 2, n: ['Ayu Sweetfish', 'Cá Ayu'], w: [0.05, 0.25], c: { ph: ['day', 'dawn'] }, sp: { art: 'rbfish', k: 'ayu', top: '#5e6a3c', body: '#c0c890', belly: '#fffbe4', fin: '#c8b050' } },
    { id: 'yamame', m: 'fuji', r: 2, n: ['Yamame Trout', 'Cá Hồi Yamame'], w: [0.1, 0.5], c: { wx: ['clear', 'fog', 'wind', 'petals'] }, sp: { art: 'rbfish', k: 'yamame', top: '#5a6a4a', body: '#d4dcc8', belly: '#ffffff', fin: '#b0a888', tip: '#f0c8a0' } },
    { id: 'iwana', m: 'fuji', r: 2, n: ['Iwana Char', 'Cá Hồi Iwana'], w: [0.2, 1], c: { ph: ['night', 'dawn'] }, sp: { art: 'rbfish', k: 'iwana', top: '#3a4840', body: '#7e8c74', belly: '#ffc890', fin: '#f0803a', tip: '#ffb070' } },
    { id: 'nijimasu', m: 'fuji', r: 3, n: ['Rainbow Trout', 'Cá Hồi Cầu Vồng'], w: [0.5, 4], c: { wx: ['rainbow', 'clear', 'petals'] }, sp: { art: 'rbfish', k: 'nijimasu', top: '#4a6a50', body: '#c0d0b8', belly: '#ffffff', fin: '#a8a88c', tip: '#d8b0a0' } },
    { id: 'unagi', m: 'fuji', r: 3, n: ['Japanese Eel', 'Cá Chình Nhật'], w: [0.3, 2], c: { ph: ['night'], wx: ['rain', 'fog', 'clear'] }, sp: { art: 'rbfish', k: 'unagi', top: '#34463a', body: '#667a56', belly: '#f4f0d8', fin: '#34442e', tip: '#5a6a4a', eel: 1 } },
    { id: 'nheonhat', m: 'fuji', r: 3, n: ['Japanese Catfish', 'Cá Nheo Nhật'], w: [1, 5], c: { wx: ['rain', 'storm'], or: { ph: ['night'] } }, sp: { art: 'rbfish', k: 'nheonhat', top: '#46442e', body: '#7e7a52', belly: '#e8e2c4', fin: '#4c4a34', tip: '#7a7652', whisk: '#5a563c' } },
    { id: 'sakuramasu', m: 'fuji', r: 4, n: ['Cherry Salmon', 'Cá Hồi Anh Đào'], w: [2, 6], c: { wx: ['petals'] }, sp: { art: 'rbfish', k: 'sakuramasu', top: '#6a5a72', body: '#f0b8c8', belly: '#fff4f6', fin: '#e07a98', tip: '#ffc0d0', aura: '#ffc4d8' } },
    { id: 'ogon', m: 'fuji', r: 4, n: ['Ogon Golden Koi', 'Cá Koi Hoàng Kim'], w: [3, 12], c: { ph: ['day'], wx: ['clear', 'petals', 'rainbow'] }, sp: { art: 'rbfish', k: 'ogon', top: '#e09a1a', body: '#ffd868', belly: '#fff8d8', fin: '#ffcf5a', tip: '#fff0b8', whisk: '#f0b840', aura: '#ffe08a' } },
    { id: 'koianhdao', m: 'fuji', r: 5, n: ['Sakura Spirit Koi', 'Cá Koi Thần Anh Đào'], w: [20, 50], c: { wx: ['petals'] }, pool: 18, sp: { art: 'rbfish', k: 'koianhdao', top: '#ffb4ce', body: '#ffe8f0', belly: '#ffffff', fin: '#ff9ac0', tip: '#fff0f6', fx: 'petals', sz: 1.3, aura: '#ffc4d8' } },
    { id: 'itou', m: 'fuji', r: 5, n: ['Giant Itou', 'Cá Hồi Itou Khổng Lồ'], w: [30, 80], c: { wx: ['fog', 'snow', 'rain'], or: { ph: ['dawn'] } }, pool: 20, sp: { art: 'rbfish', k: 'itou', top: '#2e4a54', body: '#8caab0', belly: '#f8d0b8', fin: '#c8604a', tip: '#ffb08a', eye: '#ffd23a', fx: 'splash', sz: 1.5, aura: '#9ad7ff' } },
    { id: 'thuyquai', r: 6, n: ['Frost Wyrm', 'Thủy Quái Băng'], w: [800, 2000], sk: 'freeze', sp: { art: 'dragon', head: 'dragon', ice: 1, horn: '#c8f0ff', top: '#142a6a', body: '#3a86dc', belly: '#d8f8ff', fin: '#8fe3ff', scales: '#1a4a9a', frill: '#8fe3ff', thick: 0.09, hs: 0.35, waves: 1.1, amp: 0.13, eye: '#b8ffff', fx: 'frost', sz: 2.6, aura: '#8fe3ff' } },
    { id: 'kraken', m: 'sea', r: 6, n: ['Kraken', 'Kraken'], w: [3000, 8000], sk: 'ink', sp: { art: 'kraken', top: '#2a0a3a', body: '#7a2a9a', belly: '#f0c0ff', fin: '#4a1a6a', eye: '#ff4d3a', sz: 2.6, aura: '#c47cff' } },
    { id: 'giaolong', m: 'halong', r: 6, n: ['Flood Dragon', 'Giao Long'], w: [1500, 4000], sk: 'wave', sp: { art: 'dragon', head: 'dragon', top: '#06342e', body: '#128a72', belly: '#c8f0c0', fin: '#2ad0b8', tip: '#d8fff4', scales: '#064a3e', wings: '#2ad0b8', frill: '#2ad0b8', legs: 1, whisk: '#a8fff0', tail: 'fluke', comb: 1, thick: 0.092, hs: 0.34, waves: 0.95, amp: 0.12, eye: '#ff6a3a', fx: 'waves', sz: 2.6, aura: '#7ee0c3' } },
    { id: 'thuongluong', m: 'mekong', r: 6, n: ['River Serpent', 'Thuồng Luồng'], w: [1200, 3500], sk: 'whirl', sp: { art: 'snriver', top: '#5a9a58', body: '#b4dc8c', belly: '#fffbd8', fin: '#ff9a7a', tip: '#ffe4b0', fx: 'whirlfx', sz: 2.6, aura: '#e4f4b0' } },
    { id: 'megalodon', m: 'phuquoc', r: 6, n: ['Megalodon', 'Cá Mập Cổ Đại'], w: [20000, 50000], sk: 'bite', sp: { art: 'shark', mega: 1, top: '#1c2434', body: '#56657c', belly: '#e8eef4', fin: '#232c3e', sz: 2.6, aura: '#ff4d6d' } },
    { id: 'cu', m: 'hoian', r: 6, n: ['The Cu (Bridge Monster)', 'Thủy Quái Cù'], w: [2000, 6000], sk: 'quake', sp: { art: 'dragon', head: 'dragon', top: '#33302a', body: '#6a6252', belly: '#c8bc98', fin: '#7a8a3a', stone: '#8a8270', tip: '#b8c86a', whisk: '#c8b870', horn: '#a89878', legs: 1, bridge: 1, thick: 0.1, hs: 0.34, waves: 0.75, amp: 0.06, eye: '#ff5a1a', fx: 'quakefx', sz: 2.6, aura: '#ff9a5a' } },
    { id: 'sucuri', m: 'amazon', r: 6, n: ['Giant Anaconda', 'Trăn Nước Khổng Lồ'], w: [400, 1200], sk: 'coil', sp: { art: 'rbsnake', top: '#7cab62', body: '#c2e09a', belly: '#fff8d8', fin: '#ff8ab8', spots: '#5a7a40', eye: '#4a7a3a', fx: 'sparkle', sz: 2.6, aura: '#c8f0a8' } },
    { id: 'namazu', m: 'fuji', r: 6, n: ['Onamazu', 'Cá Nheo Thần Namazu'], w: [3000, 9000], sk: 'reverse', sp: { art: 'rbcat', boss: 1, top: '#141226', body: '#40386a', belly: '#c8b8e8', fin: '#6a3ab8', tip: '#ff6ad0', whisk: '#d8c8ff', cracks: '#ff5a3a', eye: '#ff4d3a', sz: 2.6, aura: '#c47cff' } },
    // ---- small cute ones for the older maps (beasts.js: puff, axo, dumbo)
    { id: 'mochi', r: 2, n: ['Mochi Fish', 'Cá Mochi'], w: [0.2,1], sp: { art: 'puff', top: '#f0b8cc', body: '#fff0f4', belly: '#ffffff', fin: '#ffb0c8', face: 'happy', wear: 'leaf' } },
    { id: 'axolotl', r: 3, n: ['Axolotl', 'Kỳ Giông Axolotl'], w: [0.2,1.2], sp: { art: 'axo', top: '#f08ab0', body: '#ffc4d8', belly: '#fff0f4', fin: '#ffd8e6', gill: '#f0508a' } },
    { id: 'dumbo', m: 'sea', r: 3, n: ['Dumbo Octopus', 'Bạch Tuộc Dumbo'], w: [0.5,4], sp: { art: 'dumbo', top: '#f08a4a', body: '#ffc070', belly: '#ffe8c0', fin: '#ff9a8a' } },
    { id: 'nocgai', m: 'halong', r: 2, n: ['Little Spiky Puffer', 'Cá Nóc Gai Bé'], w: [0.2,1.5], sp: { art: 'raf', k: 'nocgai', top: '#a87a3a', body: '#e8c47a', belly: '#fffaf0', fin: '#ffd88a' } },
    { id: 'trasua', m: 'mekong', r: 3, n: ['Boba Fish', 'Cá Trà Sữa'], w: [0.4,2], sp: { art: 'puff', top: '#b8804a', body: '#e8c49a', belly: '#f4dcc0', fin: '#ff9ab0', face: 'smile', pat: 'boba', nobelly: 1, wear: 'bow', bow: '#ff7aa0' } },
    { id: 'nochom', m: 'phuquoc', r: 3, n: ['Yellow Boxfish', 'Cá Nóc Hòm Vàng'], w: [0.3,2], sp: { art: 'raf', k: 'nochom', top: '#eab01a', body: '#ffdc34', belly: '#ffec8a', fin: '#ffc83a' } },
    { id: 'banhvac', m: 'hoian', r: 2, n: ['White Rose Dumpling Fish', 'Cá Bánh Vạc'], w: [0.2,1], sp: { art: 'puff', top: '#e0d0b8', body: '#fffaf0', belly: '#ffe0c8', fin: '#fff4e4', tip: '#ffc8a8', tailk: 'ruffle', face: 'sleepy', wear: 'leaf' } },
    { id: 'nocama', m: 'amazon', r: 2, n: ['Amazon Puffer', 'Cá Nóc Amazon'], w: [0.1,0.6], sp: { art: 'rbfish', k: 'nocama', top: '#8a9a2a', body: '#d8dc4a', belly: '#ffffff', fin: '#f4f0b0', spots: '#262c14' } },
    { id: 'sushi', m: 'fuji', r: 3, n: ['Sushi Fish', 'Cá Sushi'], w: [0.3,1.5], sp: { art: 'puff', shape: 'long', top: '#e8e4dc', body: '#ffffff', belly: '#ffffff', fin: '#ff8a5a', tip: '#ffd0b8', face: 'happy', pat: 'sushi', dorsal: 1 } },
    // ---- Spring Flower Wharf (map 'xuan'): a Tet flower market on the river
    { id: 'bongmai', m: 'xuan', r: 1, n: ['Apricot Goby', 'Cá Bống Mai'], w: [0.05,0.4], sp: { art: 'rbfish', k: 'bongmai', top: '#d08a1a', body: '#ffcf3a', belly: '#fff6c8', fin: '#ff9a2a', tip: '#ffe08a' } },
    { id: 'hoadao', m: 'xuan', r: 1, n: ['Peach Blossom Minnow', 'Cá Hoa Đào'], w: [0.05,0.3], sp: { art: 'rbfish', k: 'hoadao', top: '#e0608c', body: '#ffa8c8', belly: '#fff0f6', fin: '#ff7aa8' } },
    { id: 'chepcon', m: 'xuan', r: 1, n: ['Baby Red Carp', 'Cá Chép Con'], w: [0.2,1], sp: { art: 'rbfish', k: 'chepcon', top: '#d8401a', body: '#ff7a34', belly: '#ffe4b8', fin: '#f8502a', whisk: '#ffb070' } },
    { id: 'mutdua', m: 'xuan', r: 1, n: ['Coconut Candy Fish', 'Cá Mứt Dừa'], w: [0.1,0.8], sp: { art: 'rbcoco', top: '#c0ecb8', body: '#fffaf2', belly: '#ffffff', fin: '#ffc0d4' } },
    { id: 'ongtao', m: 'xuan', r: 2, n: ['Kitchen God Carp', 'Cá Chép Ông Táo'], w: [0.5,3], sp: { art: 'rbfish', k: 'ongtao', top: '#c8341a', body: '#ff7a2a', belly: '#ffe4a8', fin: '#ff9a2a', whisk: '#ffd08a' } },
    { id: 'duahau', m: 'xuan', r: 2, n: ['Watermelon Fish', 'Cá Dưa Hấu'], w: [1,5], sp: { art: 'puff', top: '#2a7a34', body: '#6ac85a', belly: '#d8f8b0', nobelly: 1, fin: '#ff5a6a', tip: '#ffd0d0', face: 'smile', pat: 'melon', wear: 'leaf' } },
    { id: 'quat', m: 'xuan', r: 2, n: ['Kumquat Fish', 'Cá Quất'], w: [0.1,0.7], sp: { art: 'puff', top: '#e8740a', body: '#ffb02a', belly: '#ffe08a', fin: '#6ac84a', tip: '#c8f08a', face: 'happy', wear: 'leaf' } },
    { id: 'phao', m: 'xuan', r: 2, n: ['Firecracker Fish', 'Cá Pháo'], w: [0.2,1.2], sp: { art: 'puff', shape: 'long', top: '#a8101e', body: '#f0283a', belly: '#ff6a5a', fin: '#ffc83a', face: 'wow', pat: 'zebra', spots: '#ffd23a', lamp: '#ffb01a' } },
    { id: 'banhtet', m: 'xuan', r: 3, n: ['Banh Tet Fish', 'Cá Bánh Tét'], w: [1,4], sp: { art: 'puff', shape: 'long', top: '#1f5a2a', body: '#4a9a44', belly: '#7ac85a', nobelly: 1, fin: '#ffe08a', face: 'sleepy', pat: 'tet', dorsal: 1 } },
    { id: 'nocmeo', m: 'xuan', r: 3, n: ['Cat Puffer', 'Cá Nóc Mèo'], w: [0.4,2.5], sp: { art: 'puff', top: '#e0c8b8', body: '#fff6ee', belly: '#ffffff', fin: '#ffa04a', face: 'cat', pat: 'cat', wear: 'cat', iris: '#3aa87a' } },
    { id: 'banhchung', m: 'xuan', r: 4, n: ['Banh Chung Fish', 'Cá Bánh Chưng'], w: [2,8], sp: { art: 'puff', shape: 'square', top: '#1f6a2e', body: '#4aa04a', belly: '#7ac85a', nobelly: 1, fin: '#ffd23a', tip: '#ff5a4a', face: 'happy', pat: 'chung', wear: 'bow', bow: '#e8283a', aura: '#a8f08a' } },
    { id: 'lixi', m: 'xuan', r: 4, n: ['Lucky Envelope Fish', 'Cá Lì Xì'], w: [0.5,3], sp: { art: 'puff', shape: 'square', top: '#c8142a', body: '#f0384a', belly: '#ff6a5a', nobelly: 1, fin: '#ffd23a', tip: '#fff0a8', face: 'happy', pat: 'lixi', fx: 'gold', aura: '#ffd23a' } },
    { id: 'mualan', m: 'xuan', r: 4, n: ['Lion Dance Fish', 'Cá Múa Lân'], w: [2,9], sp: { art: 'rblion', top: '#d8301a', body: '#ff7a2a', belly: '#ffe8a8', fin: '#ffd23a', tip: '#ffffff', fx: 'sparkle', aura: '#ffb84d' } },
    { id: 'maivang', m: 'xuan', r: 5, n: ['Golden Apricot Phoenix', 'Phượng Ngư Mai Vàng'], w: [15,50], c: { wx: ['bloom'], or: { ph: ['dawn', 'day'] } }, pool: 20, sp: { art: 'phoenix', top: '#e8740a', body: '#ffc01a', belly: '#fff2a8', fin: '#ff8a1a', tip: '#ff4d2a', scales: '#d86a0a', sz: 1.4, aura: '#ffd23a' } },
    { id: 'phaohoa', m: 'xuan', r: 5, n: ['New Year Firework Fish', 'Cá Pháo Hoa Giao Thừa'], w: [10,40], c: { wx: ['firework'], or: { ph: ['night'] } }, pool: 20, sp: { art: 'firework', top: '#141040', body: '#3a2a8a', belly: '#a86ae0', fin: '#ff4d8a', tip: '#ffd23a', sz: 1.4, aura: '#ff8ac0' } },
    { id: 'thantai', m: 'xuan', r: 5, n: ['God of Wealth Fish', 'Cá Thần Tài'], w: [20,68], c: { tet: 1 }, pool: 22, tet: 1, sp: { art: 'puff', top: '#e88a1a', body: '#ffd24a', belly: '#fff4c8', fin: '#e8283a', tip: '#ffd23a', face: 'happy', wear: 'thantai', tailk: 'ruffle', fx: 'gold', sz: 1.2, aura: '#ffd23a' } },
    // ---- the Nile (map 'nile')
    { id: 'rophinin', m: 'nile', r: 1, n: ['Nile Tilapia', 'Cá Rô Phi Sông Nin'], w: [0.3,3], sp: { art: 'rbfish', k: 'rophinin', top: '#56645a', body: '#a4b090', belly: '#f0f0d8', fin: '#6a746a' } },
    { id: 'hongnin', m: 'nile', r: 1, n: ['Nile Robber', 'Cá Hồng Nhung Sông Nin'], w: [0.1,0.8], sp: { art: 'rbfish', k: 'hongnin', top: '#6a7c8a', body: '#d0dce4', belly: '#ffffff', fin: '#f0582a', tip: '#ff9a5a' } },
    { id: 'trenin', m: 'nile', r: 1, n: ['Sharptooth Catfish', 'Cá Trê Răng Nhọn'], w: [1,8], c: { ph: ['night', 'dusk', 'dawn'] }, sp: { art: 'rbfish', k: 'trenin', top: '#34342a', body: '#74725a', belly: '#f0ecd8', fin: '#4a4838', whisk: '#6a664e' } },
    { id: 'ancat', m: 'nile', r: 1, n: ['Sand Loach', 'Cá Chạch Cát'], w: [0.05,0.3], sp: { art: 'rbfish', k: 'ancat', top: '#b08a4a', body: '#ecd098', belly: '#fff8e4', fin: '#e0b870', whisk: '#d8ac68', eel: 1 } },
    { id: 'muivoi', m: 'nile', r: 2, n: ['Elephantnose Fish', 'Cá Mũi Voi'], w: [0.1,0.8], sp: { art: 'rbfish', k: 'muivoi', top: '#38324e', body: '#6a608c', belly: '#7a6e98', fin: '#4a4264', tip: '#a89ccc' } },
    { id: 'lonnguoc', m: 'nile', r: 2, n: ['Upside-down Catfish', 'Cá Trê Lộn Ngược'], w: [0.05,0.4], sp: { art: 'rbfish', k: 'lonnguoc', top: '#a88460', body: '#c8a880', belly: '#6a4a34', fin: '#8a6444', tip: '#c8a078', upside: 1, whisk: '#a07c58' } },
    { id: 'trekinh', m: 'nile', r: 2, n: ['African Glass Catfish', 'Cá Trê Kính'], w: [0.02,0.2], sp: { art: 'rbfish', k: 'trekinh', top: '#a8d8e4', body: '#d8f4fa', belly: '#ffffff', fin: '#c0e8f0' } },
    { id: 'nocnin', m: 'nile', r: 3, n: ['Fahaka Puffer', 'Cá Nóc Sông Nin'], w: [0.5,4], sp: { art: 'rbfish', k: 'nocnin', top: '#8a6a1e', body: '#ecc04a', belly: '#fff6d8', fin: '#ffa03a' } },
    { id: 'buomphi', m: 'nile', r: 3, n: ['African Butterflyfish', 'Cá Bướm Châu Phi'], w: [0.05,0.3], sp: { art: 'rbfish', k: 'buomphi', top: '#6a4e2a', body: '#b8905a', belly: '#f0dcae', fin: '#a88050', tip: '#ecd09a' } },
    { id: 'caphoi', m: 'nile', r: 3, n: ['Marbled Lungfish', 'Cá Phổi'], w: [3,15], c: { wx: ['sand', 'clear', 'wind'] }, sp: { art: 'rbfish', k: 'caphoi', top: '#56543a', body: '#9c9a6a', belly: '#f0eac4', fin: '#6e6c48', tip: '#a09a6a', eel: 1 } },
    { id: 'vuocnin', m: 'nile', r: 4, n: ['Nile Perch', 'Cá Vược Sông Nin'], w: [20,200], sp: { art: 'rbfish', k: 'vuocnin', top: '#4e6274', body: '#b0c2cc', belly: '#ffffff', fin: '#667886', tip: '#a8bac4' } },
    { id: 'hosongnin', m: 'nile', r: 4, n: ['Nile Tigerfish', 'Cá Hổ Sông Nin'], w: [3,15], sp: { art: 'rbfish', k: 'hosongnin', top: '#465862', body: '#ccd8de', belly: '#ffffff', fin: '#e85a2a', tip: '#ff9a5a' } },
    { id: 'tredien', m: 'nile', r: 4, n: ['Electric Catfish', 'Cá Trê Điện'], w: [2,18], c: { ph: ['night', 'dusk'], or: { wx: ['storm', 'rain'] } }, sp: { art: 'rbfish', k: 'tredien', top: '#a07880', body: '#dcb0b0', belly: '#fff0ec', fin: '#e8909a', tip: '#ffd8d0', aura: '#ffe86a' } },
    { id: 'pharaon', m: 'nile', r: 5, n: ['Pharaoh Fish', 'Cá Pharaoh'], w: [30,90], c: { ph: ['day', 'dawn'], or: { wx: ['sand'] } }, pool: 20, sp: { art: 'puff', top: '#1f8a9a', body: '#4ad0c8', belly: '#e0fff0', fin: '#ffc83a', tip: '#1f4ab0', tailk: 'ruffle', face: 'smile', wear: 'pharaoh', fx: 'sparkle', sz: 1.3, aura: '#ffd86a' } },
    { id: 'xacuop', m: 'nile', r: 5, n: ['Mummy Fish', 'Cá Xác Ướp'], w: [25,80], c: { ph: ['night', 'dusk'] }, pool: 20, sp: { art: 'mummy', top: '#a8906a', body: '#e8dcb8', belly: '#fff8e0', fin: '#c8b48a', tip: '#f4ecd0', eye: '#5affb0', sz: 1.4, aura: '#5affb0' } },
    // ---- their monsters
    { id: 'nienthu', m: 'xuan', r: 6, n: ['Nian, the New Year Beast', 'Niên Thú'], w: [2000,6000], sk: 'roar', sp: { art: 'nian', top: '#8a0f1e', body: '#e8283a', belly: '#ffd86a', fin: '#ff8a1a', tip: '#ff4d2a', scales: '#8a0f1e', eye: '#ffe03a', fx: 'crackers', sz: 2.6, aura: '#ff8a3a' } },
    { id: 'sobek', m: 'nile', r: 6, n: ['Sobek, the Crocodile God', 'Thần Cá Sấu Sobek'], w: [1000,4000], sk: 'roll', sp: { art: 'croc', top: '#23482a', body: '#5a8a4a', belly: '#f0e0a0', fin: '#3a6a3a', eye: '#ffc81a', fx: 'sparkle', sz: 2.6, aura: '#ffd23a' } },
    // ---- Loch Ness (map 'ness'): the Scottish Highlands
    { id: 'tuesuoi', m: 'ness', r: 1, n: ['Highland Minnow', 'Cá Tuế Suối'], w: [0.01,0.08], sp: { art: 'rbfish', k: 'tuesuoi', top: '#5c6434', body: '#b4b478', belly: '#fff0d8', fin: '#c8b080' } },
    { id: 'cagai', m: 'ness', r: 1, n: ['Three-spined Stickleback', 'Cá Gai Ba Ngạnh'], w: [0.01,0.05], sp: { art: 'rbfish', k: 'cagai', top: '#2e6272', body: '#a4ccd0', belly: '#ffd8c8', fin: '#8ab4bc' } },
    { id: 'hoinau', m: 'ness', r: 1, n: ['Brown Trout', 'Cá Hồi Nâu'], w: [0.3,3], sp: { art: 'rbfish', k: 'hoinau', top: '#5c4420', body: '#c0923e', belly: '#fff0c4', fin: '#a07236', tip: '#d8a860' } },
    { id: 'chehong', m: 'ness', r: 1, n: ['Heather Roach', 'Cá Thạch Nam'], w: [0.1,0.9], sp: { art: 'rbfish', k: 'chehong', top: '#5e4486', body: '#bea0dc', belly: '#fff4ff', fin: '#e0486a', tip: '#ff9ab0' } },
    { id: 'banhbo', m: 'ness', r: 2, n: ['Shortbread Fish', 'Cá Bánh Bơ'], w: [0.2,1], sp: { art: 'puff', shape: 'square', top: '#d89a4a', body: '#ffdc98', belly: '#fff0c8', nobelly: 1, fin: '#e8b060', tip: '#fff0c8', face: 'happy', pat: 'biscuit', dorsal: 1 } },
    { id: 'cacuu', m: 'ness', r: 2, n: ['Sheep Fish', 'Cá Cừu'], w: [0.5,3], sp: { art: 'puff', top: '#d8d0c8', body: '#fffaf4', belly: '#ffffff', fin: '#4a4048', tip: '#8a7a80', face: 'smile', wear: 'wool', iris: '#6a5a4a' } },
    { id: 'chinhau', m: 'ness', r: 2, n: ['Loch Eel', 'Cá Chình Loch Ness'], w: [0.5,5], c: { ph: ['night', 'dusk'], or: { wx: ['fog', 'rain'] } }, sp: { art: 'rbfish', k: 'chinhau', top: '#3c3e26', body: '#74744a', belly: '#f0e6a8', fin: '#4c4e32', tip: '#7a7a50', eel: 1 } },
    { id: 'chamho', m: 'ness', r: 3, n: ['Arctic Char', 'Cá Hồi Chấm Hồ Sâu'], w: [0.5,5], sp: { art: 'rbfish', k: 'chamho', top: '#23463f', body: '#547e6c', belly: '#ff6a2a', fin: '#e8582a' } },
    { id: 'bocao', m: 'ness', r: 3, n: ['Highland Cow Fish', 'Cá Bò Cao Nguyên'], w: [2,12], sp: { art: 'puff', top: '#a8501a', body: '#e08a3a', belly: '#ffd8a0', fin: '#c86a2a', tip: '#ffc88a', face: 'smile', wear: 'cow' } },
    { id: 'hoake', m: 'ness', r: 3, n: ['Thistle Puffer', 'Cá Nóc Hoa Kế'], w: [0.3,2], sp: { art: 'puff', top: '#3a7a4a', body: '#7ac88a', belly: '#e8ffe0', fin: '#c46ae0', tip: '#f0c8ff', face: 'wow', prick: '#2a6a3a', wear: 'thistle', iris: '#8a3ab8' } },
    { id: 'kentui', m: 'ness', r: 4, n: ['Piper Fish', 'Cá Kèn Túi'], w: [1,6], sp: { art: 'puff', top: '#8a1426', body: '#d8283f', belly: '#f0a8a8', nobelly: 1, fin: '#1f4a3a', tip: '#ffd23a', face: 'happy', pat: 'tartan', wear: 'tam', tailk: 'ruffle', aura: '#ff8a9a' } },
    { id: 'kylan', m: 'ness', r: 4, n: ['Unicorn Fish', 'Cá Kỳ Lân'], w: [2,10], c: { wx: ['rainbow', 'fog', 'clear'] }, sp: { art: 'puff', top: '#d0c0f0', body: '#ffffff', belly: '#ffffff', fin: '#ffa8d0', tip: '#a8e0ff', face: 'smile', wear: 'unicorn', tailk: 'ruffle', fx: 'sparkle', iris: '#8a5ad8', aura: '#e0c8ff' } },
    { id: 'ferox', m: 'ness', r: 4, n: ['Ferox Trout', 'Cá Hồi Ferox'], w: [5,20], sp: { art: 'rbfish', k: 'ferox', top: '#46301a', body: '#ac7e3c', belly: '#f4dfa4', fin: '#6e4c26', tip: '#c0904a', aura: '#ffc86a' } },
    { id: 'kelpie', m: 'ness', r: 5, n: ['Kelpie, the Water Horse', 'Ngựa Nước Kelpie'], w: [60,180], c: { wx: ['fog', 'rain', 'storm'], or: { ph: ['night'] } }, pool: 20, sp: { art: 'rbkelpie', top: '#0a3a4a', body: '#1f8a96', belly: '#a8f0e8', fin: '#3ae0d0', tip: '#d8fff8', scales: '#0a4a58', eye: '#d8ff6a', sz: 1.4, aura: '#5af0e0' } },
    { id: 'selkie', m: 'ness', r: 5, n: ['Selkie, the Seal Maiden', 'Hải Cẩu Tiên Selkie'], w: [40,120], c: { ph: ['dawn', 'day'], or: { wx: ['clear', 'rainbow'] } }, pool: 19, sp: { art: 'selkie', top: '#7a88a8', body: '#c8d4e8', belly: '#ffffff', fin: '#8a9ac0', tip: '#e8f0ff', robe: '#8a6ae0', fx: 'sparkle', sz: 1.3, aura: '#c8d8ff' } },
    // ---- the Milky Way (map 'ngan'): a river of stars
    { id: 'saonho', m: 'ngan', r: 1, n: ['Little Star Fish', 'Cá Sao Nhỏ'], w: [0.05,0.4], sp: { art: 'rbfish', k: 'saonho', top: '#f8c83a', body: '#ffe46a', belly: '#fff6b8', fin: '#ffb83a' } },
    { id: 'buitrang', m: 'ngan', r: 1, n: ['Moondust Minnow', 'Cá Bụi Trăng'], w: [0.03,0.3], sp: { art: 'rbfish', k: 'buitrang', top: '#8490c4', body: '#d4dcfa', belly: '#ffffff', fin: '#b8c4f0' } },
    { id: 'thienthach', m: 'ngan', r: 1, n: ['Asteroid Goby', 'Cá Bống Thiên Thạch'], w: [0.3,3], sp: { art: 'rbfish', k: 'thienthach', top: '#54434f', body: '#8e7886', belly: '#c8b0b8', fin: '#ff7a3a' } },
    { id: 'neonsao', m: 'ngan', r: 1, n: ['Comet Tetra', 'Cá Neon Sao Chổi'], w: [0.02,0.2], sp: { art: 'rbfish', k: 'neonsao', top: '#1a2a7a', body: '#3a5ad8', belly: '#c8d8ff', fin: '#5af0ff' } },
    { id: 'saohoa', m: 'ngan', r: 2, n: ['Little Mars', 'Cá Sao Hỏa'], w: [0.5,3], sp: { art: 'puff', top: '#a8341a', body: '#f0703a', belly: '#ffb88a', nobelly: 1, fin: '#ffa04a', tip: '#ffe0b0', face: 'happy', pat: 'crater', spots: '#c04a24', dorsal: 1 } },
    { id: 'traidat', m: 'ngan', r: 2, n: ['Little Earth', 'Cá Trái Đất'], w: [0.6,4], sp: { art: 'puff', top: '#1a4ab0', body: '#3a9af0', belly: '#a8e0ff', nobelly: 1, fin: '#6ad08a', tip: '#e0ffe8', face: 'smile', pat: 'earth', dorsal: 1, iris: '#1a6ad8' } },
    { id: 'trangphomai', m: 'ngan', r: 2, n: ['Cheese Moon Fish', 'Cá Trăng Phô Mai'], w: [0.4,3], sp: { art: 'puff', top: '#e8a82a', body: '#ffe06a', belly: '#fff6c0', nobelly: 1, fin: '#ffd04a', tip: '#fff6c0', face: 'sleepy', pat: 'crater', spots: '#e8b03a', dorsal: 1 } },
    { id: 'phihanhgia', m: 'ngan', r: 3, n: ['Astronaut Fish', 'Cá Phi Hành Gia'], w: [1,8], sp: { art: 'puff', top: '#e87a2a', body: '#ffb04a', belly: '#fff0d0', fin: '#f0f4ff', tip: '#5a8af0', face: 'wow', wear: 'astro' } },
    { id: 'thongoc', m: 'ngan', r: 3, n: ['Moon Rabbit Fish', 'Cá Thỏ Ngọc'], w: [0.5,4], sp: { art: 'puff', top: '#e0c8e8', body: '#ffffff', belly: '#fff0f8', fin: '#ffb8d8', tip: '#ffffff', face: 'happy', wear: 'bunny' } },
    { id: 'hanhtinh', m: 'ngan', r: 3, n: ['Alien Fish', 'Cá Ngoài Hành Tinh'], w: [0.5,5], sp: { art: 'puff', top: '#3a9a3a', body: '#9af06a', belly: '#e8ffd0', fin: '#c46af0', tip: '#f0c8ff', face: 'wow', wear: 'alien', iris: '#3ae08a' } },
    { id: 'saotho', m: 'ngan', r: 4, n: ['Saturn Fish', 'Cá Sao Thổ'], w: [3,20], sp: { art: 'puff', top: '#b8783a', body: '#f4cc88', belly: '#fff0d0', nobelly: 1, fin: '#ffb06a', tip: '#ffe8c0', face: 'smile', pat: 'planet', spots: '#d89a5a', ring: '#ffe0a8', fx: 'sparkle', aura: '#ffd89a' } },
    { id: 'tenlua', m: 'ngan', r: 4, n: ['Rocket Fish', 'Cá Tên Lửa'], w: [5,30], c: { wx: ['clear', 'meteor'] }, sp: { art: 'puff', shape: 'long', top: '#a8b4d0', body: '#f4f8ff', belly: '#ffffff', fin: '#f0384a', tip: '#ff9a7a', face: 'happy', tailk: 'flame', wear: 'rocket', dorsal: 1, aura: '#ff9a5a' } },
    { id: 'bachtuocsao', m: 'ngan', r: 4, n: ['Nebula Octopus', 'Bạch Tuộc Tinh Vân'], w: [2,14], c: { wx: ['stardust', 'aurora'], or: { ph: ['night'] } }, sp: { art: 'dumbo', top: '#4a1a9a', body: '#9a5af0', belly: '#ffc8ff', fin: '#5ad8ff', fx: 'deep', aura: '#b88aff' } },
    { id: 'songngu', m: 'ngan', r: 5, n: ['Pisces, the Twin Stars', 'Song Ngư Tinh Tú'], w: [30,90], c: { wx: ['clear', 'meteor'], or: { ph: ['dusk', 'dawn'] } }, pool: 20, sp: { art: 'pisces', top: '#2a4ad0', body: '#7ac0ff', belly: '#f0faff', fin: '#5a8aff', tip: '#d8f0ff', top2: '#d8488a', body2: '#ffa8d0', fin2: '#ff7ab8', sz: 1.4, aura: '#a8c8ff' } },
    { id: 'suatinhvan', m: 'ngan', r: 5, n: ['Nebula Jellyfish', 'Sứa Tinh Vân'], w: [20,80], c: { wx: ['stardust', 'aurora'], or: { ph: ['night'] } }, pool: 20, sp: { art: 'jelly', top: '#5a1ab0', body: '#d85af0', belly: '#ffd8ff', fin: '#5ae0ff', tip: '#ffb8f0', sz: 1.5, aura: '#d88aff' } },
    // ---- their monsters
    { id: 'nessie', m: 'ness', r: 6, n: ['Nessie, the Loch Ness Monster', 'Quái Vật Hồ Loch Ness'], w: [3000,9000], sk: 'dive', sp: { art: 'rbnessie', top: '#16302e', body: '#3e6a5e', belly: '#c8d8a8', fin: '#24483e', spots: '#0e2220', eye: '#ffd23a', fx: 'mist', sz: 2.6, aura: '#8af0c8' } },
    { id: 'hoden', m: 'ngan', r: 6, n: ['The Black Hole Devourer', 'Hố Đen Nuốt Sao'], w: [50000,99000], sk: 'hole', sp: { art: 'voidmaw', top: '#120828', body: '#3a1a6a', belly: '#8a4ae0', fin: '#6a2ad0', tip: '#ff8a3a', eye: '#ff5a2a', sz: 2.6, aura: '#ff8a4a' } },
    // ---- v2.22: more life on every map (r1-r4)
    { id: 'tuyetma', r: 1, n: ['Frost Dace', 'Cá Giếc Sương'], w: [0.05, 0.5], sp: { art: 'raf', k: 'tuyetma', top: '#4a7ca4', body: '#c0def0', belly: '#ffffff', fin: '#8ac0e0' } },
    { id: 'nam', r: 2, n: ['Mushroom Fish', 'Cá Nấm'], w: [0.1, 0.8], sp: { art: 'puff', top: '#d8c0a0', body: '#fff4e0', belly: '#ffffff', fin: '#f0c8a0', tip: '#fff4e0', face: 'happy', wear: 'mush' } },
    { id: 'vitcon', r: 2, n: ['Duckling Fish', 'Cá Vịt Con'], w: [0.2, 1.5], sp: { art: 'puff', top: '#f0b01a', body: '#ffe45a', belly: '#fffad0', fin: '#ffb83a', tip: '#fff0a0', face: 'smile', wear: 'duck' } },
    { id: 'canhcut', r: 3, n: ['Penguin Fish', 'Cá Cánh Cụt'], w: [1, 8], c: { wx: ['snow', 'clear', 'aurora', 'fog'] }, sp: { art: 'puff', top: '#1a2448', body: '#3a4c80', belly: '#ffffff', fin: '#ffb03a', tip: '#ffe0a0', face: 'smile', pat: 'penguin', wear: 'duck', nobelly: 1 } },
    { id: 'cho', r: 4, n: ['Northern Pike', 'Cá Chó'], w: [4, 22], sp: { art: 'raf', k: 'cho', top: '#2a4a2a', body: '#5f8a48', belly: '#f4f2cc', fin: '#b8743a' } },
    { id: 'sanho', m: 'sea', r: 1, n: ['Coral Goby', 'Cá Bống San Hô'], w: [0.02, 0.2], sp: { art: 'raf', k: 'sanho', top: '#e0607c', body: '#ff9aa8', belly: '#ffd4d0', fin: '#ffb83a' } },
    { id: 'bien', m: 'sea', r: 1, n: ['Sergeant Major', 'Cá Rô Biển'], w: [0.1, 0.6], sp: { art: 'raf', k: 'bien', top: '#8fa8b0', body: '#d8e8ec', belly: '#ffffff', fin: '#a8bcc8' } },
    { id: 'bomo', m: 'sea', r: 2, n: ['Butterflyfish', 'Cá Bướm Biển'], w: [0.1, 0.8], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'bomo', top: '#f0b41a', body: '#ffe046', belly: '#fff6b0', fin: '#ffc83a' } },
    { id: 'donut', m: 'sea', r: 2, n: ['Donut Fish', 'Cá Donut'], w: [0.2, 1.5], sp: { art: 'puff', top: '#c88a4a', body: '#f0c080', belly: '#fff0d0', fin: '#ff8ab8', tip: '#ffd8e8', face: 'happy', pat: 'donut', nobelly: 1, dorsal: 1 } },
    { id: 'ngang', m: 'sea', r: 3, n: ['Wahoo', 'Cá Thu Ngàng'], w: [8, 50], c: { ph: ['day', 'dawn'] }, sp: { art: 'raf', k: 'ngang', top: '#1a3a7a', body: '#7ab0d8', belly: '#f4faff', fin: '#2a4a8a' } },
    { id: 'bongda', m: 'halong', r: 1, n: ['Rock Goby', 'Cá Bống Đá'], w: [0.03, 0.3], sp: { art: 'raf', k: 'bongda', top: '#4a4a42', body: '#9c9680', belly: '#e4dcc4', fin: '#7a7460' } },
    { id: 'sonbien', m: 'halong', r: 1, n: ['Goatfish', 'Cá Phèn Hai Sọc'], w: [0.1, 0.7], sp: { art: 'raf', k: 'sonbien', top: '#c86a5a', body: '#fcc4b0', belly: '#fff8f0', fin: '#ffd05a', whisk: '#ffd8a0' } },
    { id: 'trap', m: 'halong', r: 2, n: ['Yellowfin Seabream', 'Cá Tráp Vây Vàng'], w: [0.4, 3], sp: { art: 'raf', k: 'trap', top: '#6a7a88', body: '#ccd8e0', belly: '#ffffff', fin: '#ffc83a' } },
    { id: 'ngoctrai', m: 'halong', r: 3, n: ['Pearl Fish', 'Cá Ngọc Trai'], w: [0.5, 3], sp: { art: 'puff', top: '#c8b8e0', body: '#fff8fc', belly: '#ffffff', fin: '#f0b8d8', tip: '#fff0fa', face: 'sleepy', wear: 'shell', nobelly: 1, iris: '#8a6ab0' } },
    { id: 'bexuoc', m: 'halong', r: 4, n: ['Queenfish', 'Cá Bè Xước'], w: [4, 16], c: { ph: ['day', 'dawn'], or: { wx: ['wind', 'storm'] } }, sp: { art: 'raf', k: 'bexuoc', top: '#2a6a6a', body: '#b8e4d4', belly: '#ffffff', fin: '#e8c83a', tip: '#fff0a0' } },
    { id: 'mevinh', m: 'mekong', r: 1, n: ['Silver Barb', 'Cá Mè Vinh'], w: [0.2, 2], sp: { art: 'raf', k: 'mevinh', top: '#7a8a8a', body: '#d0dcd8', belly: '#ffffff', fin: '#ff9a4a' } },
    { id: 'duoico', m: 'mekong', r: 1, n: ['Paradise Fish', 'Cá Đuôi Cờ'], w: [0.02, 0.1], sp: { art: 'raf', k: 'duoico', top: '#2a5a9a', body: '#4aa4e0', belly: '#a8dcf0', fin: '#e8483a' } },
    { id: 'chachlau', m: 'mekong', r: 2, n: ['Fire Eel', 'Cá Chạch Lấu'], w: [0.3, 2], c: { ph: ['night', 'dusk'], or: { wx: ['rain'] } }, sp: { art: 'raf', k: 'chachlau', top: '#2a1a16', body: '#5e3e2e', belly: '#a8745a', fin: '#4a3024' } },
    { id: 'banhmi', m: 'mekong', r: 2, n: ['Banh Mi Fish', 'Cá Bánh Mì'], w: [0.2, 1.2], sp: { art: 'puff', top: '#b06a24', body: '#eeb060', belly: '#fff0c8', fin: '#e09040', tip: '#ffe0a0', face: 'happy', shape: 'long', pat: 'banhmi', nobelly: 1, dorsal: 1 } },
    { id: 'canonla', m: 'mekong', r: 3, n: ['Conical Hat Fish', 'Cá Nón Lá'], w: [0.5, 4], sp: { art: 'puff', top: '#4a9a6a', body: '#a0e4b0', belly: '#f4ffe8', fin: '#6ad08a', tip: '#e0ffe0', face: 'smile', wear: 'nonla' } },
    { id: 'senhong', m: 'mekong', r: 3, n: ['Pink Lotus Fish', 'Cá Sen Hồng'], w: [0.5, 3], c: { ph: ['dawn', 'day'] }, sp: { art: 'puff', top: '#d8609a', body: '#ffc0d8', belly: '#fff4f8', fin: '#6ac07a', tip: '#d8ffd0', face: 'sleepy', wear: 'lotus' } },
    { id: 'xiem', m: 'mekong', r: 4, n: ['Siamese Fighting Fish', 'Cá Xiêm Đá'], w: [0.05, 0.3], sp: { art: 'raf', k: 'xiem', top: '#1a2a8a', body: '#3a6ae8', belly: '#7ac0ff', fin: '#d8204a', tip: '#ff7a9a', aura: '#8aa8ff' } },
    { id: 'dong', m: 'phuquoc', r: 1, n: ['Threadfin Bream', 'Cá Đổng'], w: [0.1, 0.8], sp: { art: 'raf', k: 'dong', top: '#e87a92', body: '#ffbcc8', belly: '#ffffff', fin: '#ffc0d0' } },
    { id: 'rongbien', m: 'phuquoc', r: 1, n: ['Seagrass Wrasse', 'Cá Bàng Chài'], w: [0.1, 0.7], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'raf', k: 'rongbien', top: '#1f8a6a', body: '#4ccc98', belly: '#d8f8c8', fin: '#ff8a7a' } },
    { id: 'bopbien', m: 'phuquoc', r: 2, n: ['Cobia', 'Cá Bớp Biển'], w: [3, 30], sp: { art: 'raf', k: 'bopbien', top: '#26262c', body: '#4a464a', belly: '#faf4e4', fin: '#26262c' } },
    { id: 'vayvang', m: 'phuquoc', r: 2, n: ['Golden Pompano', 'Cá Chim Vây Vàng'], w: [0.4, 4], sp: { art: 'raf', k: 'vayvang', top: '#8a9ab0', body: '#e4ecf4', belly: '#ffffff', fin: '#ffb81a', tip: '#ffdc6a' } },
    { id: 'thom', m: 'phuquoc', r: 3, n: ['Pineapple Fish', 'Cá Trái Thơm'], w: [0.4, 3], sp: { art: 'puff', top: '#c8841a', body: '#ffc83a', belly: '#fff0b0', fin: '#5ab84a', tip: '#c8f0a0', face: 'smile', pat: 'pine', wear: 'crownleaf', nobelly: 1 } },
    { id: 'nocdua', m: 'phuquoc', r: 3, n: ['Coconut Puffer', 'Cá Nóc Dừa'], w: [0.6, 5], sp: { art: 'puff', top: '#4a2f1c', body: '#8a5c38', belly: '#fff8ec', fin: '#6ab04a', tip: '#c8f0a0', face: 'wow', pat: 'coco', wear: 'straw', nobelly: 1 } },
    { id: 'khe', m: 'phuquoc', r: 4, n: ['Golden Trevally', 'Cá Khế Vằn'], w: [3, 15], sp: { art: 'raf', k: 'khe', top: '#d8a01a', body: '#ffd84a', belly: '#fff8d0', fin: '#ffc21a' } },
    { id: 'doimuc', m: 'hoian', r: 1, n: ['Grey Mullet', 'Cá Đối Mục'], w: [0.3, 3], sp: { art: 'raf', k: 'doimuc', top: '#4a5a5e', body: '#a8b8bc', belly: '#ffffff', fin: '#7a8a90' } },
    { id: 'ongcang', m: 'hoian', r: 1, n: ['Tiger Bass', 'Cá Ong Căng'], w: [0.05, 0.5], sp: { art: 'raf', k: 'ongcang', top: '#8a8e84', body: '#dcdfd4', belly: '#ffffff', fin: '#ecd07a' } },
    { id: 'chai', m: 'hoian', r: 2, n: ['Flathead', 'Cá Chai'], w: [0.2, 2], c: { ph: ['night', 'dusk', 'dawn'] }, sp: { art: 'raf', k: 'chai', top: '#6a5230', body: '#b89868', belly: '#f8eed4', fin: '#a08050' } },
    { id: 'bapnuong', m: 'hoian', r: 3, n: ['Grilled Corn Fish', 'Cá Bắp Nướng'], w: [0.3, 2], sp: { art: 'puff', top: '#d89a1a', body: '#ffd84a', belly: '#fff4b0', fin: '#7ac04a', tip: '#d8f8a0', face: 'happy', shape: 'long', pat: 'corn', nobelly: 1, dorsal: 1 } },
    { id: 'denlong', m: 'hoian', r: 3, n: ['Silk Lantern Fish', 'Cá Đèn Lồng Lụa'], w: [0.4, 3], c: { ph: ['night', 'dusk'] }, sp: { art: 'puff', top: '#4a22a8', body: '#9a6af4', belly: '#d8b8ff', fin: '#ffc83a', tip: '#fff0a0', face: 'smile', pat: 'lantern', wear: 'cap', nobelly: 1 } },
    { id: 'lua', m: 'hoian', r: 4, n: ['Hoi An Silk Fish', 'Cá Lụa Hội An'], w: [1, 6], sp: { art: 'noble', kind: 'koi', top: '#8a2a8a', body: '#f0a0e0', belly: '#fff0fc', fin: '#ffb83a', tip: '#fff0b0', veil: 0.9, scales: '#b84ab0', gild: '#ffe08a', eye: '#ffe08a', er: 0.024, aura: '#ffb0f0' } },
    { id: 'baymau', m: 'amazon', r: 1, n: ['Guppy', 'Cá Bảy Màu'], w: [0.01, 0.05], sp: { art: 'rbfish', k: 'baymau', top: '#7a9a8a', body: '#c8e0d0', belly: '#fff8e8', fin: '#ff7a2a' } },
    { id: 'riu', m: 'amazon', r: 1, n: ['Hatchetfish', 'Cá Rìu'], w: [0.01, 0.05], sp: { art: 'rbfish', k: 'riu', top: '#7a8a7a', body: '#dce8e0', belly: '#ffffff', fin: '#c8d8d8' } },
    { id: 'laukinh', m: 'amazon', r: 2, n: ['Pleco', 'Cá Lau Kính'], w: [0.3, 3], c: { ph: ['night', 'dusk'], or: { wx: ['rain', 'fog'] } }, sp: { art: 'rbfish', k: 'laukinh', top: '#3a3020', body: '#86704a', belly: '#d8c498', fin: '#5a4a30', tip: '#8a7248', whisk: '#a8906a' } },
    { id: 'tucan', m: 'amazon', r: 3, n: ['Toucan Fish', 'Cá Toucan'], w: [0.6, 4], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'puff', top: '#14141f', body: '#34343f', belly: '#ffffff', fin: '#ff8a2a', tip: '#ffe05a', face: 'smile', pat: 'penguin', wear: 'toucan', nobelly: 1, iris: '#3a8af0' } },
    { id: 'phitieu', m: 'amazon', r: 3, n: ['Dart Frog Fish', 'Cá Ếch Phi Tiêu'], w: [0.1, 0.6], sp: { art: 'puff', top: '#1238a8', body: '#2a7af0', belly: '#8ad0ff', fin: '#ffd21a', tip: '#fff0a0', face: 'none', pat: 'spots', spots: '#0a1440', wear: 'frog', iris: '#ff8a2a' } },
    { id: 'dorado', m: 'amazon', r: 4, n: ['Golden Dorado', 'Cá Dorado Vàng'], w: [4, 25], sp: { art: 'rbfish', k: 'dorado', top: '#a86e14', body: '#ffc42e', belly: '#fff2b8', fin: '#f0701a', tip: '#ffa84a', aura: '#ffd86a' } },
    { id: 'medaka', m: 'fuji', r: 1, n: ['Medaka', 'Cá Medaka'], w: [0.01, 0.03], sp: { art: 'rbfish', k: 'medaka', top: '#e09038', body: '#ffcc88', belly: '#fff6e4', fin: '#ffd8a0', tip: '#fff0d0' } },
    { id: 'tanago', m: 'fuji', r: 1, n: ['Rosy Bitterling', 'Cá Tanago'], w: [0.01, 0.06], sp: { art: 'rbfish', k: 'tanago', top: '#4a6a8a', body: '#a8c0dc', belly: '#ffd0d8', fin: '#d86a7a' } },
    { id: 'onigiri', m: 'fuji', r: 2, n: ['Onigiri Fish', 'Cá Cơm Nắm'], w: [0.1, 0.8], sp: { art: 'rbonigiri', top: '#e4e4ea', body: '#ffffff', belly: '#ffffff', fin: '#ff9a8a', tip: '#ffe0d8' } },
    { id: 'matcha', m: 'fuji', r: 2, n: ['Matcha Mochi Fish', 'Cá Mochi Matcha'], w: [0.1, 0.8], sp: { art: 'puff', top: '#7aa84a', body: '#cbe8a0', belly: '#f8ffe8', fin: '#a0d070', tip: '#f0ffd8', face: 'sleepy', wear: 'leaf' } },
    { id: 'daruma', m: 'fuji', r: 3, n: ['Daruma Fish', 'Cá Daruma'], w: [0.5, 4], sp: { art: 'puff', top: '#a8141e', body: '#ec3a34', belly: '#ff9a7a', fin: '#ffc83a', tip: '#fff0a0', face: 'wow', pat: 'daruma', nobelly: 1, dorsal: 1 } },
    { id: 'kohaku', m: 'fuji', r: 4, n: ['Kohaku Koi', 'Cá Koi Kohaku'], w: [2, 14], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'rbfish', k: 'kohaku', top: '#f0e6e2', body: '#ffffff', belly: '#ffffff', fin: '#ffeae4', tip: '#ffffff', whisk: '#ffd8c8' } },
    { id: 'cucvang', m: 'xuan', r: 1, n: ['Marigold Minnow', 'Cá Cúc Vàng'], w: [0.05, 0.4], sp: { art: 'rbfish', k: 'cucvang', top: '#e8901a', body: '#ffc83a', belly: '#fff4c0', fin: '#ff8a1a' } },
    { id: 'cukieu', m: 'xuan', r: 1, n: ['Pickled Shallot Fish', 'Cá Củ Kiệu'], w: [0.03, 0.3], sp: { art: 'rbfish', k: 'cukieu', top: '#dcecc8', body: '#ffffff', belly: '#f4fae8', fin: '#7ac05a' } },
    { id: 'hatdua', m: 'xuan', r: 2, n: ['Melon Seed Fish', 'Cá Hạt Dưa'], w: [0.05, 0.5], sp: { art: 'rbfish', k: 'hatdua', top: '#a81420', body: '#dc2a34', belly: '#f06a5a', fin: '#ffc83a', tip: '#fff0a0' } },
    { id: 'longdendo', m: 'xuan', r: 3, n: ['Red Lantern Fish', 'Cá Đèn Lồng Đỏ'], w: [0.5, 4], sp: { art: 'puff', top: '#b80e1e', body: '#f03028', belly: '#ff8a5a', fin: '#ffd23a', tip: '#fff4b0', face: 'happy', pat: 'lantern', wear: 'cap', nobelly: 1, tailk: 'ruffle' } },
    { id: 'dongho', m: 'xuan', r: 4, n: ['Dong Ho Carp', 'Cá Chép Tranh Đông Hồ'], w: [2, 12], sp: { art: 'rbfish', k: 'dongho', top: '#d8482a', body: '#f4dca0', belly: '#fff6dc', fin: '#2a8a5a', tip: '#a8dca0', aura: '#ffe0a0' } },
    { id: 'rongoc', m: 'nile', r: 1, n: ['Jewel Cichlid', 'Cá Rô Ngọc'], w: [0.05, 0.4], sp: { art: 'rbfish', k: 'rongoc', top: '#9a2a1a', body: '#ee4a2a', belly: '#ffa860', fin: '#d83a34', tip: '#ff7a5a' } },
    { id: 'mormyr', m: 'nile', r: 1, n: ['Nile Barbel', 'Cá Mè Sông Nin'], w: [0.3, 4], sp: { art: 'rbfish', k: 'mormyr', top: '#6e7a3a', body: '#c4c886', belly: '#fdfae0', fin: '#e0903a', tip: '#f0b86a', whisk: '#c8b878' } },
    { id: 'senxanh', m: 'nile', r: 2, n: ['Blue Lotus Fish', 'Cá Sen Xanh'], w: [0.2, 2], c: { ph: ['dawn', 'day'] }, sp: { art: 'puff', top: '#2a5ac0', body: '#8ac0ff', belly: '#f0f8ff', fin: '#5ab88a', tip: '#d8ffe8', face: 'sleepy', wear: 'lotus', petal: '#5a8af0' } },
    { id: 'lacda', m: 'nile', r: 3, n: ['Camel Fish', 'Cá Lạc Đà'], w: [2, 12], c: { wx: ['clear', 'sand', 'wind'] }, sp: { art: 'rbfish', k: 'lacda', top: '#a8743a', body: '#e4b878', belly: '#fff0d0', fin: '#c8944a', tip: '#ffe4b8' } },
    { id: 'bohung', m: 'nile', r: 3, n: ['Scarab Fish', 'Cá Bọ Hung'], w: [0.5, 3], sp: { art: 'rbscarab', top: '#0e5a6a', body: '#22b0a8', belly: '#a8fff0', fin: '#ffc83a', tip: '#fff0a0', iris: '#ffc83a' } },
    { id: 'bastet', m: 'nile', r: 4, n: ['Bastet Cat Fish', 'Cá Mèo Bastet'], w: [3, 15], c: { ph: ['night', 'dusk'] }, sp: { art: 'puff', top: '#14101f', body: '#3a3050', belly: '#6a5a8a', fin: '#ffc83a', tip: '#fff0a0', face: 'cat', wear: 'cat', collar: 1, tailk: 'ruffle', iris: '#5af0a0', fx: 'sparkle', aura: '#ffd86a' } },
    { id: 'vuocsoc', m: 'ness', r: 1, n: ['Scottish Perch', 'Cá Vược Sọc'], w: [0.1, 1.5], sp: { art: 'rbfish', k: 'vuocsoc', top: '#4a5a22', body: '#a8b050', belly: '#fbf6d4', fin: '#f05a2a', tip: '#ff8a4a' } },
    { id: 'bongsuoi', m: 'ness', r: 1, n: ['Bullhead', 'Cá Bống Đầu To'], w: [0.01, 0.1], sp: { art: 'rbfish', k: 'bongsuoi', top: '#58452c', body: '#a08658', belly: '#ecdfbe', fin: '#8a7046', tip: '#c8b07c' } },
    { id: 'hoidtd', m: 'ness', r: 2, n: ['Atlantic Salmon', 'Cá Hồi Đại Tây Dương'], w: [2, 14], sp: { art: 'rbfish', k: 'hoidtd', top: '#3a5668', body: '#b4c6d0', belly: '#ffffff', fin: '#5c7484', tip: '#8aa0ae' } },
    { id: 'ongmat', m: 'ness', r: 3, n: ['Heather Bee Fish', 'Cá Ong Mật'], w: [0.1, 0.8], c: { ph: ['day', 'dawn', 'dusk'] }, sp: { art: 'puff', top: '#e8a01a', body: '#ffd23a', belly: '#fff6c0', fin: '#bfe8ff', tip: '#ffffff', face: 'happy', pat: 'bee', wear: 'bee' } },
    { id: 'namdo', m: 'ness', r: 3, n: ['Fairy Toadstool Fish', 'Cá Nấm Tiên'], w: [0.2, 1.5], c: { ph: ['night', 'dusk'], or: { wx: ['fog', 'rain'] } }, sp: { art: 'puff', top: '#c8b0d0', body: '#fff0fa', belly: '#ffffff', fin: '#c88af0', tip: '#f0e0ff', face: 'sleepy', wear: 'mush', cap: '#e8304a', fx: 'mist' } },
    { id: 'giaptheph', m: 'ness', r: 4, n: ['Knight Sturgeon', 'Cá Tầm Hiệp Sĩ'], w: [10, 60], sp: { art: 'rbfish', k: 'giaptheph', top: '#465468', body: '#a4b4ca', belly: '#f4f8ff', fin: '#7a2a3a', tip: '#d87a8a', aura: '#c0d0ff' } },
    { id: 'duoisao', m: 'ngan', r: 1, n: ['Starlet Fish', 'Cá Đuôi Sao'], w: [0.02, 0.2], sp: { art: 'rbfish', k: 'duoisao', top: '#5a3ab0', body: '#a88cf4', belly: '#f4ecff', fin: '#8a6ae0', tip: '#ffe48a' } },
    { id: 'bang', m: 'ngan', r: 1, n: ['Ice Comet Fish', 'Cá Sao Băng Nhỏ'], w: [0.03, 0.4], sp: { art: 'rbfish', k: 'bang', top: '#4ab4dc', body: '#b8f0ff', belly: '#ffffff', fin: '#a8f0ff' } },
    { id: 'suadac', m: 'ngan', r: 2, n: ['Milky Fish', 'Cá Ông Sữa'], w: [0.3, 2], sp: { art: 'puff', top: '#c8d4ec', body: '#ffffff', belly: '#ffffff', fin: '#8ab8f8', tip: '#e8f4ff', face: 'happy', pat: 'cowp', nobelly: 1, dorsal: 1 } },
    { id: 'haivuong', m: 'ngan', r: 2, n: ['Little Neptune', 'Cá Hải Vương'], w: [0.6, 4], sp: { art: 'puff', top: '#1a3ab8', body: '#4a7af8', belly: '#b0d0ff', fin: '#8af0f0', tip: '#e8ffff', face: 'sleepy', pat: 'planet', spots: '#2a50d0', nobelly: 1, dorsal: 1 } },
    { id: 'diabay', m: 'ngan', r: 3, n: ['Flying Saucer Fish', 'Cá Đĩa Bay'], w: [1, 8], sp: { art: 'puff', top: '#5a6a8a', body: '#b8c8e4', belly: '#f0f8ff', fin: '#8af07a', tip: '#e0ffd0', face: 'wow', wear: 'ufo', iris: '#3ae08a' } },
    { id: 'mattroi', m: 'ngan', r: 4, n: ['Little Sun Fish', 'Cá Mặt Trời'], w: [5, 30], c: { wx: ['clear', 'meteor'], or: { ph: ['day', 'dawn'] } }, sp: { art: 'puff', top: '#ff7a1a', body: '#ffc83a', belly: '#fff0a0', fin: '#ff8a2a', tip: '#fff0a0', face: 'smile', wear: 'sun', nobelly: 1, fx: 'sparkle', aura: '#ffc83a' } },
  ];
  const WORLDS = root.PFWorlds || (typeof require === 'function' ? require('./worlds.js') : { ids: [], fish: [], maps: {} });
  FISH.push(...WORLDS.fish);
  const MAPS = ['lake', 'sea', 'halong', 'mekong', 'phuquoc', 'hoian', 'amazon', 'fuji', 'xuan', 'nile', 'ness', 'ngan', ...WORLDS.ids];
  // maps that open later: the Flower Wharf opens on 30 December 2026, 00:00 Vietnam time
  const OPEN_AT = { xuan: Date.UTC(2026, 11, 29, 17) };
  const mapReady = (m, t) => MAPS.includes(m) && t >= (OPEN_AT[m] || 0);
  const mapOf = f => f.m || 'lake';
  const JUNK = [
    { id: 'boot', n: ['Old boot', 'Chiếc ủng cũ'], icon: '🥾' },
    { id: 'can', n: ['Soda can', 'Lon nước ngọt'], icon: '🥫' },
    { id: 'weed', n: ['Pond weed', 'Mớ rong rêu'], icon: '🌿' },
  ];
  const GIFT = { id: 'gift', n: ['Little gift box', 'Hộp quà nhỏ'], icon: '🎁', coins: [40, 120] };
  // the Lunar New Year gives lucky envelopes instead (same rules, same message id)
  const LIXI = { id: 'gift', n: ['Lucky envelope', 'Bao lì xì'], icon: '🧧', coins: [50, 130] };
  const BY_ID = {};
  FISH.forEach(f => (BY_ID[f.id] = f));

  // ---------------------------------------------------------------- gear
  // pow: how fast the catch bar fills while the fish is in your box; tol: how slowly it drains when the fish
  // slips out; zone: a taller box; luck: better fish; bite: extra seconds to strike
  const RODS = [
    { id: 'tre', price: 0, pow: 1, tol: 0.45, zone: 0, luck: 0, bite: 0, n: ['Bamboo Rod', 'Cần Tre'], col: ['#d9b46a', '#8a5a2a'] },
    { id: 'soi', price: 300, pow: 1.25, tol: 0.6, zone: 0.04, luck: 0.05, bite: 0.05, n: ['Fiberglass Rod', 'Cần Sợi Thủy Tinh'], col: ['#73eff7', '#257179'] },
    { id: 'keo', price: 900, pow: 1.5, tol: 0.75, zone: 0.07, luck: 0.12, bite: 0.1, n: ['Candy Cane Rod', 'Cần Kẹo Gậy'], col: ['#b13e53', '#f4f4f4'], stripe: 1 },
    { id: 'carbon', price: 2500, pow: 1.8, tol: 0.9, zone: 0.09, luck: 0.18, bite: 0.12, n: ['Carbon Rod', 'Cần Carbon'], col: ['#333c57', '#94b0c2'] },
    { id: 'vang', price: 6000, pow: 2.2, tol: 1.1, zone: 0.12, luck: 0.28, bite: 0.15, n: ['Golden Rod', 'Cần Hoàng Kim'], col: ['#ffcd75', '#ef7d57'] },
    // luxury rods: the endgame, priced far above everything else. sell: extra share of coins for every fish
    { id: 'ngoc', price: 50000, sell: 0.25, pow: 2.5, tol: 1.25, zone: 0.14, luck: 0.34, bite: 0.17, n: ['Jade Rod', 'Cần Ngọc Bích'], col: ['#5fd38a', '#1f6a4a'], lux: 1 },
    { id: 'kimcuong', price: 250000, sell: 0.5, pow: 2.85, tol: 1.4, zone: 0.16, luck: 0.42, bite: 0.2, n: ['Diamond Rod', 'Cần Kim Cương'], col: ['#e8f4ff', '#7aa8d8'], lux: 1 },
    { id: 'longvuong', price: 1000000, sell: 1, pow: 3.2, tol: 1.6, zone: 0.18, luck: 0.5, bite: 0.22, n: ['Dragon King Rod', 'Cần Long Vương'], col: ['#e0402a', '#ffd23a'], lux: 1 },
  ];
  // price is for a pack of 5; luck: [uncommon, rare, epic] multipliers; wait: wait-time factor
  const BAITS = [
    // luck: more rare fish; wait: time to a bite; junk: chance of a snag; kg: heavier fish; tire: the fish's stamina;
    // night / maps + mapLuck: extra luck only at night or on those maps (the bait is "working": the HUD lights up)
    { id: 'giun', price: 0, icon: '🪱', luck: 0, wait: 1, junk: 0.07, n: ['Worm', 'Giun'], d: ['Free, never runs out, snags some junk', 'Miễn phí, không bao giờ hết, hay vướng rác'] },
    { id: 'tom', price: 30, icon: '🦐', luck: 0.2, wait: 0.6, junk: 0.02, n: ['Shrimp', 'Tôm'], d: ['Bites 40% faster, almost no junk', 'Cá cắn nhanh hơn 40%, gần như không vướng rác'] },
    { id: 'thinh', price: 40, icon: '🌾', luck: 0.15, wait: 0.8, maps: ['lake', 'mekong'], mapLuck: 0.75, n: ['Rice-bran Mix', 'Thính Cám'], d: ['Far more rare fish on the Snowy Lake and the Mekong', 'Ra cá hiếm nhiều hơn hẳn ở Hồ Tuyết và miền Tây'] },
    { id: 'muc', price: 60, icon: '🦑', luck: 0.15, wait: 0.9, maps: ['sea', 'halong', 'phuquoc'], mapLuck: 0.75, kg: 0.2, n: ['Squid Strip', 'Mồi Mực'], d: ['At sea: far more rare fish, and heavier', 'Ở biển: ra cá hiếm nhiều hơn hẳn, cá nặng hơn'] },
    { id: 'den', price: 80, icon: '💡', luck: 0.1, night: 0.95, wait: 0.9, n: ['Glow Lure', 'Mồi Đèn'], d: ['After dark: far more rare fish', 'Ban đêm: ra cá hiếm nhiều hơn hẳn'] },
    { id: 'gung', price: 60, icon: '🍪', luck: 0.2, wait: 0.9, gift: 0.08, n: ['Gingerbread', 'Bánh Gừng'], d: ['Christmas bait: gifts, and the Reindeer Fish', 'Mồi Noel: dễ ra quà, dụ được Cá Tuần Lộc'] },
    { id: 'chung', price: 60, icon: '🍙', luck: 0.15, wait: 0.85, maps: ['xuan', 'nile'], mapLuck: 0.6, gift: 0.08, n: ['Sticky Rice', 'Bánh Chưng'], d: ['More rare fish at the Flower Wharf and on the Nile; lucky envelopes at Tet', 'Ra cá hiếm nhiều hơn ở Bến Hoa Xuân và sông Nin; Tết dễ ra lì xì'] },
    { id: 'sao', price: 80, icon: '⭐', luck: 0.15, wait: 0.85, maps: ['ness', 'ngan'], mapLuck: 0.75, n: ['Star Candy', 'Kẹo Sao'], d: ['Far more rare fish at Loch Ness and on the Milky Way', 'Ra cá hiếm nhiều hơn hẳn ở Loch Ness và Sông Ngân Hà'] },
    { id: 'banhmi', price: 80, icon: '🥖', luck: 0.15, wait: 0.85, maps: [...WORLDS.ids], mapLuck: 0.75, n: ['Baguette Crumbs', 'Vụn Bánh Mì'], d: ['Far more rare fish on the world tour maps', 'Ra cá hiếm nhiều hơn hẳn ở các map du lịch thế giới'] },
    { id: 'vang', price: 250, icon: '✨', luck: 1, wait: 0.85, junk: 0, kg: 0.35, tire: 0.75, n: ['Golden Bait', 'Mồi Vàng'], d: ['Rarer, heavier fish that tire 25% sooner, no junk', 'Cá hiếm và nặng hơn, mau đuối sức hơn 25%, không vướng rác'] },
  ];
  // ---------------------------------------------------------------- looks you buy with coins (everyone sees them)
  // hat: drawn instead of the achievement hat; outfit: jacket; float, line: your tackle; pet sits by you; prop stands on the dock
  const COS = {
    hat: [
      { id: 'bobble', price: 250, n: ['Bobble Hat', 'Mũ Len Quả Bông'] },
      { id: 'catears', price: 300, n: ['Cat Ears', 'Tai Mèo'] },
      { id: 'earmuffs', price: 350, n: ['Earmuffs', 'Bịt Tai Lông'] },
      { id: 'reindeer', price: 450, n: ['Reindeer Antlers', 'Sừng Tuần Lộc'] },
      { id: 'elf', price: 500, n: ['Elf Hat', 'Mũ Yêu Tinh'] },
      { id: 'flower', price: 300, n: ['Flower Crown', 'Vòng Hoa'] },
      { id: 'nonla', price: 350, n: ['Conical Hat', 'Nón Lá'] },
      { id: 'frog', price: 400, n: ['Frog Hat', 'Mũ Ếch'] },
      { id: 'pirate', price: 700, n: ['Pirate Hat', 'Mũ Hải Tặc'] },
      { id: 'bunny', price: 350, n: ['Bunny Ears', 'Tai Thỏ'] },
      { id: 'sunhat', price: 400, n: ['Straw Sun Hat', 'Mũ Cói'] },
      { id: 'helmet', price: 450, n: ['Scooter Helmet', 'Mũ Bảo Hiểm'] },
      { id: 'chef', price: 500, n: ['Chef Hat', 'Mũ Đầu Bếp'] },
      { id: 'roseband', price: 900, n: ['Rose Coronet', 'Vương Miện Hoa Hồng'] },
      { id: 'hennin', price: 1400, n: ['Princess Veil', 'Mũ Voan Công Chúa'] },
      { id: 'halo', price: 1500, n: ['Star Halo', 'Vòng Sao'] },
      { id: 'dragonh', price: 1800, n: ['Dragon Hood', 'Mũ Rồng'] },
      { id: 'tiara', price: 12000, lux: 1, n: ['Diamond Tiara', 'Vương Miện Kim Cương'] },
      { id: 'tophatg', price: 18000, lux: 1, n: ['Gilded Top Hat', 'Mũ Chóp Dát Vàng'] },
      { id: 'kingcrown', price: 50000, lux: 1, n: ['Royal Crown', 'Vương Miện Hoàng Gia'] },
      { id: 'gradcap', price: 0, fb: 1, n: ['Graduation Cap', 'Mũ Tốt Nghiệp'] },
      { id: 'liond', price: 0, fb: 1, n: ['Lion Dance Hat', 'Mũ Múa Lân'] },
      { id: 'chickh', price: 0, fb: 1, n: ['Chick Hat', 'Mũ Gà Con'] },
    ],
    // kind: how it is drawn (art.js, HAIRDO / MANES); col: a dye, else the player's own colour
    hair: [
      { id: 'bowl', price: 250, kind: 'bowl', n: ['Bowl Cut', 'Tóc Úp Tô'] },
      { id: 'bob', price: 300, kind: 'bob', n: ['Bob', 'Tóc Bob'] },
      { id: 'mullet', price: 300, kind: 'mullet', n: ['Mullet', 'Tóc Mullet'] },
      { id: 'spiky', price: 350, kind: 'spiky', n: ['Hero Spikes', 'Tóc Dựng Siêu Nhân'] },
      { id: 'pony', price: 400, kind: 'pony', n: ['Ponytail', 'Tóc Đuôi Ngựa'] },
      { id: 'twins', price: 500, kind: 'twins', n: ['Twin Tails', 'Tóc Hai Chùm'] },
      { id: 'buns', price: 500, kind: 'buns', n: ['Space Buns', 'Tóc Búi Na Tra'] },
      { id: 'topbun', price: 600, kind: 'topbun', n: ['Bun and Hairpin', 'Búi Tóc Cài Trâm'] },
      { id: 'longs', price: 700, kind: 'straight', n: ['Long and Straight', 'Tóc Suôn Dài'] },
      { id: 'waves', price: 800, kind: 'wavy', n: ['Long Waves', 'Tóc Xoăn Sóng'] },
      { id: 'afro', price: 900, kind: 'afro', n: ['Afro', 'Tóc Xù Afro'] },
      { id: 'plait', price: 900, kind: 'braid', n: ['Flower Braid', 'Tóc Tết Hoa'] },
      { id: 'ringlets', price: 1000, kind: 'curls', n: ['Ringlets', 'Tóc Xoăn Lọn'] },
      { id: 'swept', price: 1000, kind: 'side', n: ['Over the Shoulder', 'Tóc Vắt Vai'] },
      { id: 'mohawk', price: 1200, kind: 'mohawk', col: '#35c98a', n: ['Green Mohawk', 'Tóc Mào Gà Xanh'] },
      { id: 'sakura', price: 1800, kind: 'twins', col: '#ff9ac8', n: ['Sakura Twin Tails', 'Hai Chùm Hoa Anh Đào'] },
      { id: 'ocean', price: 1800, kind: 'wavy', col: '#4fc0e6', n: ['Ocean Waves', 'Tóc Sóng Biển'] },
      { id: 'moonh', price: 2200, kind: 'straight', col: '#d5def2', n: ['Moon Silver', 'Tóc Bạc Ánh Trăng'] },
    ],
    outfit: [
      { id: 'noel', price: 200, n: ['Santa Coat', 'Áo Noel'], col: '#e0475f', trim: '#ffffff' },
      { id: 'elfg', price: 200, n: ['Elf Green', 'Áo Xanh Yêu Tinh'], col: '#2f9a5f', trim: '#ffd27a' },
      { id: 'puffer', price: 350, n: ['White Puffer', 'Áo Phao Trắng'], col: '#eef3ff', quilt: 1 },
      { id: 'sweater', price: 450, n: ['Xmas Sweater', 'Áo Len Giáng Sinh'], col: '#b8344e', knit: '#ffffff' },
      { id: 'raincoat', price: 250, n: ['Yellow Raincoat', 'Áo Mưa Vàng'], col: '#ffd84d', shine: 1 },
      { id: 'baba', price: 300, n: ['Ba Ba Shirt', 'Áo Bà Ba'], col: '#4a3a6a', buttons: '#f4ecd8' },
      { id: 'sailor', price: 400, n: ['Sailor Shirt', 'Áo Thủy Thủ'], col: '#f4f7ff', stripes: '#2a4a9a' },
      { id: 'aloha', price: 450, n: ['Flower Shirt', 'Áo Hoa'], col: '#2fb0a0', flora: '#ffd27a' },
      { id: 'aodai', price: 800, n: ['Red Ao Dai', 'Áo Dài Đỏ'], col: '#d8344e', flora: '#ffd27a', trim: '#ffd27a' },
      { id: 'fisher', price: 350, n: ['Angler Vest', 'Áo Gile Câu Cá'], col: '#7a8a5a', pockets: '#5a6a3a' },
      { id: 'jersey', price: 500, n: ['Fan Jersey', 'Áo Cổ Động Viên'], col: '#d8202e', bigstar: '#ffd23a' },
      { id: 'tux', price: 700, n: ['Tuxedo', 'Áo Vest'], col: '#1d2238', tux: 1 },
      { id: 'rainbowc', price: 900, n: ['Rainbow Coat', 'Áo Cầu Vồng'], col: '#ff6a6a', bands: 1 },
      { id: 'gownrose', price: 1600, n: ['Rose Ball Gown', 'Váy Dạ Hội Hồng'], col: '#ff8fbe', gown: '#ffe0ef' },
      { id: 'gownblue', price: 1600, n: ['Moonlight Ball Gown', 'Váy Dạ Hội Ánh Trăng'], col: '#6fa8f5', gown: '#e2f2ff' },
      { id: 'galaxy', price: 1200, n: ['Galaxy Coat', 'Áo Dải Ngân Hà'], col: '#3b2f7a', starry: 1 },
      { id: 'goldc', price: 3000, n: ['Golden Coat', 'Áo Hoàng Kim'], col: '#ffc457', trim: '#fff4d6', shine: 1 },
      { id: 'velvet', price: 15000, lux: 1, n: ['Gold-Stitched Velvet', 'Áo Nhung Thêu Vàng'], col: '#4a1a6a', embroid: '#ffd27a' },
      { id: 'diamondsuit', price: 25000, lux: 1, n: ['Diamond Suit', 'Bộ Vest Kim Cương'], col: '#cfdcef', tux: 1, gems: 1 },
      { id: 'ermine', price: 40000, lux: 1, n: ['Royal Ermine Cloak', 'Áo Choàng Hoàng Gia'], col: '#9a1a3a', ermine: 1 },
      { id: 'postman', price: 0, fb: 1, n: ['Postman Jacket', 'Áo Bưu Tá'], col: '#2a5aa8', trim: '#ffd23a', pockets: '#1f4488' },
      { id: 'daodress', price: 0, fb: 1, n: ['Peach Blossom Ao Dai', 'Áo Dài Hoa Đào'], col: '#ffe3ea', branch: '#ff7fa6' },
    ],
    float: [
      { id: 'star', price: 150, n: ['Star Float', 'Phao Ngôi Sao'] },
      { id: 'bauble', price: 200, n: ['Bauble Float', 'Phao Quả Châu'] },
      { id: 'candy', price: 200, n: ['Candy Float', 'Phao Kẹo'] },
      { id: 'duck', price: 300, n: ['Rubber Duck', 'Phao Vịt Vàng'] },
      { id: 'snowman', price: 350, n: ['Snowman Float', 'Phao Người Tuyết'] },
      { id: 'heart', price: 250, n: ['Heart Float', 'Phao Trái Tim'] },
      { id: 'goldfish', price: 300, n: ['Goldfish Float', 'Phao Cá Vàng'] },
      { id: 'lotus', price: 400, n: ['Lotus Float', 'Phao Hoa Sen'] },
      { id: 'lanternf', price: 600, n: ['Lantern Float', 'Phao Hoa Đăng'] },
      { id: 'leaf', price: 250, n: ['Lily Pad Float', 'Phao Lá Sen'] },
      { id: 'bottle', price: 450, n: ['Message Bottle', 'Phao Chai Thư'] },
      { id: 'ufo', price: 1000, n: ['UFO Float', 'Phao Đĩa Bay'] },
      { id: 'rosef', price: 500, n: ['Rose Float', 'Phao Hoa Hồng'] },
      { id: 'slipperf', price: 1200, n: ['Crystal Slipper', 'Phao Giày Pha Lê'] },
      { id: 'crownf', price: 1500, n: ['Crown Float', 'Phao Vương Miện'] },
      { id: 'moonf', price: 800, n: ['Moon Float', 'Phao Mặt Trăng'] },
      { id: 'pearlf', price: 10000, lux: 1, n: ['Pearl Float', 'Phao Ngọc Trai'] },
      { id: 'diamondf', price: 20000, lux: 1, n: ['Diamond Float', 'Phao Kim Cương'] },
      { id: 'letterf', price: 0, fb: 1, n: ['Letter Float', 'Phao Phong Thư'] },
      { id: 'lixif', price: 0, fb: 1, n: ['Lucky Envelope Float', 'Phao Bao Lì Xì'] },
    ],
    line: [
      { id: 'gold', price: 200, n: ['Gold Line', 'Dây Vàng'], col: '#ffd27a' },
      { id: 'candyl', price: 300, n: ['Candy Line', 'Dây Kẹo Gậy'], col: '#ff8fa0' },
      { id: 'glow', price: 600, n: ['Glow Line', 'Dây Phát Sáng'], col: '#7ee8ff' },
      { id: 'sakura', price: 300, n: ['Blossom Line', 'Dây Hoa Đào'], col: '#ffb3d1' },
      { id: 'jade', price: 400, n: ['Jade Line', 'Dây Ngọc Bích'], col: '#5fd38a' },
      { id: 'dusk', price: 500, n: ['Twilight Line', 'Dây Hoàng Hôn'], col: '#8a7cff' },
      { id: 'fire', price: 700, n: ['Fire Line', 'Dây Lửa'], col: '#ff7a3d' },
      { id: 'ocean', price: 450, n: ['Ocean Line', 'Dây Sóng Biển'], col: '#5ac8ff' },
      { id: 'ice', price: 600, n: ['Frost Line', 'Dây Băng Giá'], col: '#d8f4ff' },
      { id: 'zap', price: 800, n: ['Lightning Line', 'Dây Tia Điện'], col: '#9ae0ff' },
      { id: 'ribbonl', price: 850, n: ['Fairy Ribbon', 'Dây Ruy Băng Tiên'], col: '#ff9ad2' },
      { id: 'galaxyl', price: 1100, n: ['Galaxy Line', 'Dây Ngân Hà'], col: '#c47cff' },
      { id: 'rainbow', price: 900, n: ['Rainbow Line', 'Dây Cầu Vồng'], col: '#c47cff' },
      { id: 'platinum', price: 12000, lux: 1, n: ['Platinum Line', 'Dây Bạch Kim'], col: '#e8eef8' },
      { id: 'diamondl', price: 25000, lux: 1, n: ['Diamond Line', 'Dây Kim Cương'], col: '#ffffff' },
      { id: 'inkl', price: 0, fb: 1, n: ['Ink Line', 'Dây Mực Tím'], col: '#7a6ad8' },
      { id: 'maihoa', price: 0, fb: 1, n: ['Apricot Blossom Line', 'Dây Hoa Mai'], col: '#ffd84d' },
    ],
    pet: [
      { id: 'cat', price: 600, n: ['Cat', 'Mèo'] },
      { id: 'puppy', price: 700, n: ['Puppy', 'Cún'] },
      { id: 'penguin', price: 800, n: ['Penguin', 'Chim Cánh Cụt'] },
      { id: 'fox', price: 900, n: ['Snow Fox', 'Cáo Tuyết'] },
      { id: 'seal', price: 1000, n: ['Seal', 'Hải Cẩu'] },
      { id: 'duckling', price: 500, n: ['Duckling', 'Vịt Con'] },
      { id: 'frogp', price: 550, n: ['Frog', 'Ếch Cốm'] },
      { id: 'turtle', price: 900, n: ['Turtle', 'Rùa'] },
      { id: 'otter', price: 1100, n: ['Otter', 'Rái Cá'] },
      { id: 'buffalo', price: 1300, n: ['Water Buffalo', 'Nghé Con'] },
      { id: 'crab', price: 450, n: ['Little Crab', 'Cua Con'] },
      { id: 'hamster', price: 600, n: ['Hamster', 'Chuột Hamster'] },
      { id: 'pig', price: 700, n: ['Piglet', 'Heo Con'] },
      { id: 'parrot', price: 1200, n: ['Parrot', 'Vẹt'] },
      { id: 'swan', price: 1500, n: ['Swan', 'Thiên Nga'] },
      { id: 'unicorn', price: 2800, glit: 1, n: ['Unicorn Foal', 'Kỳ Lân Con'] },
      { id: 'babydragon', price: 2500, n: ['Baby Dragon', 'Rồng Con'] },
      { id: 'goldcat', price: 15000, lux: 1, n: ['Lucky Gold Cat', 'Mèo Vàng May Mắn'] },
      { id: 'peacock', price: 25000, lux: 1, n: ['Peacock', 'Chim Công'] },
      { id: 'whitetiger', price: 40000, lux: 1, n: ['White Tiger Cub', 'Hổ Trắng Con'] },
      { id: 'phoenix', price: 80000, lux: 1, n: ['Phoenix', 'Phượng Hoàng Lửa'] },
      { id: 'pigeon', price: 0, fb: 1, n: ['Carrier Pigeon', 'Bồ Câu Đưa Thư'] },
      { id: 'axolotl', price: 0, fb: 1, n: ['Axolotl', 'Kỳ Giông Hồng'] },
      { id: 'lioncub', price: 0, fb: 1, n: ['Lion Dance Cub', 'Lân Con'] },
    ],
    prop: [
      { id: 'bucket', price: 150, n: ['Fish Bucket', 'Xô Cá'] },
      { id: 'lantern', price: 250, n: ['Lantern', 'Đèn Lồng'] },
      { id: 'stool', price: 300, n: ['Camp Stool', 'Ghế Xếp'] },
      { id: 'minitree', price: 400, n: ['Little Tree', 'Cây Thông Nhỏ'] },
      { id: 'snowmanp', price: 450, n: ['Snowman', 'Người Tuyết'] },
      { id: 'campfire', price: 600, n: ['Campfire', 'Lửa Trại'] },
      { id: 'teaset', price: 300, n: ['Tea Set', 'Bộ Ấm Trà'] },
      { id: 'radio', price: 400, n: ['Old Radio', 'Radio Cũ'] },
      { id: 'hoilantern', price: 450, n: ['Hoi An Lanterns', 'Đèn Lồng Hội An'] },
      { id: 'umbrella', price: 500, n: ['Beach Umbrella', 'Dù Bãi Biển'] },
      { id: 'guitar', price: 550, n: ['Guitar', 'Đàn Ghi-ta'] },
      { id: 'mai', price: 700, n: ['Apricot Blossom', 'Cây Mai'] },
      { id: 'coffee', price: 250, n: ['Drip Coffee', 'Cà Phê Phin'] },
      { id: 'cactus', price: 300, n: ['Potted Cactus', 'Chậu Xương Rồng'] },
      { id: 'cooler', price: 350, n: ['Ice Cooler', 'Thùng Đá'] },
      { id: 'banhchung', price: 400, n: ['Banh Chung', 'Bánh Chưng'] },
      { id: 'kite', price: 600, n: ['Kite', 'Con Diều'] },
      { id: 'mirror', price: 1300, glit: 1, n: ['Magic Mirror', 'Gương Thần'] },
      { id: 'roseglass', price: 1100, n: ['Rose under Glass', 'Hoa Hồng Lồng Kính'] },
      { id: 'tent', price: 900, n: ['Little Tent', 'Lều Cắm Trại'] },
      { id: 'trophy', price: 12000, lux: 1, n: ['Golden Trophy', 'Cúp Vàng'] },
      { id: 'chest', price: 25000, lux: 1, n: ['Treasure Chest', 'Rương Châu Báu'] },
      { id: 'throne', price: 45000, lux: 1, n: ['Golden Throne', 'Ngai Vàng'] },
      { id: 'mailbox', price: 0, fb: 1, n: ['Mailbox', 'Hộp Thư Góp Ý'] },
      { id: 'daotree', price: 0, fb: 1, n: ['Peach Blossom Pot', 'Chậu Hoa Đào'] },
      { id: 'mutbox', price: 0, fb: 1, n: ['Tet Candy Tray', 'Khay Mứt Tết'] },
    ],
  };
  const COS_ID = {};
  Object.keys(COS).forEach(k => COS[k].forEach(it => (COS_ID[`${k}:${it.id}`] = it)));
  const cosOk = (kind, id) => id === '' || !!COS_ID[`${kind}:${id}`];

  const ROD = {};
  RODS.forEach(r => (ROD[r.id] = r));
  const BAIT = {};
  BAITS.forEach(b => (BAIT[b.id] = b));

  // ---------------------------------------------------------------- world: clock, weather, moon
  const HOUR_MS = 40000; // one in-game hour: a whole day lasts 16 minutes
  const START_H = 19; // a room opens in the evening, lights on
  const WX_MS = 150000; // the weather can change every 2.5 minutes
  function hash(seed, n) {
    let a = (seed ^ Math.imul(n + 0x9e3779b9, 0x85ebca6b)) >>> 0;
    a = Math.imul(a ^ (a >>> 16), 0x7feb352d);
    a = Math.imul(a ^ (a >>> 15), 0x846ca68b);
    return ((a ^ (a >>> 16)) >>> 0) / 4294967296;
  }
  const WX = ['clear', 'snow', 'rain', 'storm', 'fog', 'aurora', 'meteor', 'rainbow', 'firefly', 'wind', 'lantern', 'petals', 'bloom', 'firework', 'sand', 'stardust'];
  // each table sums to 100. aurora, meteor and firefly are night-only, rainbow day-only (else the slot is clear)
  const WX_NOEL = [['snow', 34], ['clear', 12], ['aurora', 14], ['meteor', 10], ['rain', 9], ['storm', 8], ['fog', 9], ['wind', 4]];
  const WX_ALL = [['clear', 22], ['rain', 18], ['snow', 12], ['fog', 12], ['storm', 10], ['aurora', 8], ['meteor', 6], ['rainbow', 4], ['firefly', 4], ['wind', 4]];
  // the bay is warm: no snow, more sun, more storms
  const WX_SEA = [['clear', 30], ['rain', 18], ['storm', 14], ['fog', 8], ['meteor', 12], ['aurora', 6], ['rainbow', 6], ['wind', 6]];
  // Ha Long: misty mornings, summer storms, no snow and no northern lights
  const WX_HL = [['clear', 26], ['fog', 22], ['rain', 18], ['storm', 12], ['meteor', 12], ['rainbow', 5], ['wind', 5]];
  // the Mekong: rainy season, fireflies in the nipa palms, rainbows after the rain
  const WX_MK = [['clear', 26], ['rain', 22], ['storm', 10], ['fog', 10], ['firefly', 14], ['rainbow', 8], ['wind', 4], ['meteor', 6]];
  // Phu Quoc: sunny, sea winds, clear starry nights
  const WX_PQ = [['clear', 34], ['rain', 14], ['storm', 12], ['wind', 12], ['rainbow', 8], ['meteor', 12], ['fog', 4], ['firefly', 4]];
  // Hoi An: lantern-festival nights on the river, rain from the central coast, river mist
  const WX_HA = [['clear', 26], ['rain', 18], ['lantern', 16], ['fog', 10], ['storm', 8], ['wind', 6], ['rainbow', 6], ['meteor', 6], ['firefly', 4]];
  // the Amazon: rainforest rain, river mist, fireflies
  const WX_AM = [['rain', 26], ['clear', 20], ['storm', 14], ['fog', 14], ['firefly', 10], ['rainbow', 8], ['wind', 4], ['meteor', 4]];
  // Mount Fuji: clear skies, cherry-blossom days, a little snow
  const WX_FJ = [['clear', 26], ['petals', 18], ['rain', 12], ['snow', 10], ['fog', 10], ['wind', 8], ['meteor', 6], ['rainbow', 6], ['firefly', 4]];
  // the Flower Wharf: falling apricot blossom by day, fireworks after dark
  const WX_XU = [['clear', 24], ['bloom', 22], ['firework', 14], ['rain', 12], ['fog', 8], ['wind', 8], ['rainbow', 6], ['firefly', 6]];
  // the Nile: dry and bright, sandstorms off the desert, falling stars
  const WX_NI = [['clear', 36], ['sand', 20], ['wind', 12], ['meteor', 12], ['fog', 8], ['rain', 4], ['storm', 4], ['firefly', 4]];
  // Loch Ness: mist, soft rain and wind off the hills
  const WX_NS = [['fog', 28], ['rain', 20], ['clear', 20], ['wind', 10], ['rainbow', 8], ['storm', 8], ['snow', 6]];
  // the Milky Way: no clouds out here; stardust at any hour, falling stars and northern lights at night
  const WX_NG = [['clear', 32], ['stardust', 32], ['meteor', 20], ['aurora', 16]];
  const WX_OF = { sea: WX_SEA, halong: WX_HL, mekong: WX_MK, phuquoc: WX_PQ, hoian: WX_HA, amazon: WX_AM, fuji: WX_FJ, xuan: WX_XU, nile: WX_NI, ness: WX_NS, ngan: WX_NG };
  WORLDS.ids.forEach(m => (WX_OF[m] = WORLDS.maps[m].wx));
  function phaseOf(h) {
    if (h >= 5 && h < 7) return 'dawn';
    if (h >= 7 && h < 17) return 'day';
    if (h >= 17 && h < 19) return 'dusk';
    return 'night';
  }
  function world(seed, elapsed, noel, map, tet) {
    const m = MAPS.includes(map) ? map : 'lake';
    const hours = START_H + Math.max(0, elapsed) / HOUR_MS;
    const hour = hours % 24;
    const slot = Math.floor(Math.max(0, elapsed) / WX_MS);
    const table = WX_OF[m] || (noel ? WX_NOEL : WX_ALL);
    let x = hash(seed, slot) * 100;
    let wx = table[0][0];
    for (const [k, v] of table) {
      if (x < v) {
        wx = k;
        break;
      }
      x -= v;
    }
    // a night runs 19:00-05:00: number the nights from the room's first evening
    const night = Math.floor((hours - 12) / 24);
    const moon = hash(seed, 7000 + night) < 0.4 ? 1 : 0;
    const phase = phaseOf(hour);
    // the northern lights and falling stars only show at night; by day that slot is clear
    if ((wx === 'aurora' || wx === 'meteor' || wx === 'firefly') && phase !== 'night') wx = 'clear';
    if (wx === 'rainbow' && phase === 'night') wx = 'clear';
    // the lantern festival floats its lanterns after sunset
    if (wx === 'lantern' && phase !== 'night' && phase !== 'dusk') wx = 'clear';
    // cherry petals blow by day; at night that slot is clear
    if ((wx === 'petals' || wx === 'bloom') && phase === 'night') wx = 'clear';
    // fireworks go up after sunset
    if (wx === 'firework' && phase !== 'night' && phase !== 'dusk') wx = 'clear';
    return { hour, phase, wx, moon, noel: noel || 0, tet: tet || 0, slot, map: m };
  }
  // the Christmas event is over (taken out on 26 Dec 2026). Its fish stay in the books of those who caught them; localhost
  // can still look at it with pf-dev-noel
  const noelOf = () => 0;
  const gone = f => !!(f.c && f.c.noel);

  // the first day of the Lunar New Year (Vietnam time), as [month, day]
  const TET = { 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 2], 2031: [1, 23], 2032: [2, 11], 2033: [1, 31], 2034: [2, 19], 2035: [2, 8], 2036: [1, 28] };
  // whole days from the date to this year's New Year's Day (negative after it); null when unknown
  function tetIn(date) {
    const t = TET[date.getFullYear()];
    if (!t) return null;
    return Math.round((Date.UTC(date.getFullYear(), t[0] - 1, t[1]) - Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())) / 864e5);
  }
  // 1 = the season (three weeks before to nine days after), 2 = New Year's Eve and the first three days
  function tetOf(date) {
    const d = tetIn(date);
    if (d == null || d > 21 || d < -9) return 0;
    return d <= 1 && d >= -2 ? 2 : 1;
  }

  function okIn(c, w, bait) {
    if (!c) return true;
    if (c.noel && (w.noel || 0) < c.noel) return false;
    if (c.tet && (w.tet || 0) < c.tet) return false;
    if (c.moon && !w.moon) return false;
    if (c.bait && bait !== c.bait) return false;
    const ph = !c.ph || c.ph.includes(w.phase);
    const wx = !c.wx || c.wx.includes(w.wx);
    if (c.or) return (ph && wx) || okIn(c.or, w, bait);
    return ph && wx;
  }
  const onMap = (f, w) => mapOf(f) === (w.map || 'lake');
  const fits = (f, w, bait) => onMap(f, w) && okIn(f.c, w, bait);
  // legendary fish that may surface right now (a room event)
  const legends = w => FISH.filter(f => f.r === 5 && onMap(f, w) && okIn({ ...f.c, bait: undefined }, w, undefined));

  // the bait's extra luck right now: at night for the glow lure, on its own maps for bran and squid
  const baitBoost = (bait, w) => (w.phase === 'night' ? bait.night || 0 : 0) + (bait.maps && bait.maps.includes(w.map || 'lake') ? bait.mapLuck || 0 : 0);
  // the monster of a map (the room boss)
  const bossOf = map => FISH.find(f => f.r === 6 && mapOf(f) === (map || 'lake'));
  const baitActive = (bait, w) => baitBoost(bait, w) > 0 || (bait.id === 'gung' && !!w.noel) || (bait.id === 'chung' && !!w.tet);
  const giftOf = tet => (tet ? LIXI : GIFT);

  // ---------------------------------------------------------------- one bite
  // ctx: { w (world), rod, bait, far (0 near the dock .. 1 far out), boost (0..1) }
  function rollBite(rand, ctx) {
    const rod = ROD[ctx.rod] || RODS[0];
    const bait = BAIT[ctx.bait] || BAITS[0];
    const night = ctx.w.phase === 'night';
    if ((ctx.w.noel || ctx.w.tet) && rand() < 0.035 + (bait.gift || 0)) {
      const [a, b] = giftOf(ctx.w.tet).coins;
      return { kind: 'gift', coins: Math.round(a + rand() * (b - a)) };
    }
    if (rand() < (bait.junk != null ? bait.junk : 0.04)) return { kind: 'junk', id: JUNK[Math.floor(rand() * JUNK.length)].id };
    const L = rod.luck + bait.luck + baitBoost(bait, ctx.w) + (ctx.far || 0) * 0.5;
    const W = [0, 62 / (1 + 0.8 * L), 26 * (1 + L), 9 * (1 + 1.6 * L), 3 * (1 + 2.2 * L)];
    if (ctx.boost) {
      W[1] = 0;
      W[2] = 0;
    }
    let total = W.reduce((a, b) => a + b, 0);
    let x = rand() * total;
    let r = 1;
    for (let i = 1; i <= 4; i++) {
      if (x < W[i]) {
        r = i;
        break;
      }
      x -= W[i];
    }
    for (let rr = r; rr >= 1; rr--) {
      const pool = FISH.filter(f => f.r === rr && fits(f, ctx.w, bait.id));
      if (pool.length) {
        const f = pool[Math.floor(rand() * pool.length)];
        return { kind: 'fish', id: f.id, kg: rollKg(f, rand, ctx.far || 0, rod.luck + (bait.kg || 0)) };
      }
    }
    return { kind: 'junk', id: 'weed' };
  }
  function rollKg(f, rand, far = 0, luck = 0) {
    const e = Math.max(0.6, 1.7 - 0.5 * far - luck);
    const wn = Math.pow(rand(), e);
    const kg = f.w[0] + (f.w[1] - f.w[0]) * wn;
    return kg < 1 ? Math.round(kg * 100) / 100 : Math.round(kg * 10) / 10;
  }
  const wnOf = (f, kg) => (f.w[1] > f.w[0] ? Math.max(0, Math.min(1, (kg - f.w[0]) / (f.w[1] - f.w[0]))) : 0.5);
  const priceOf = (f, kg) => Math.round(R_PRICE[f.r] * (0.7 + 0.8 * wnOf(f, kg)));
  // ---------------------------------------------------------------- weather mutations
  // While its weather lasts, a bite may be a mutant: painted in the weather's colours and worth x times the price
  // (legends and monsters: more often, at most BIG_X times). tint = colours washed over the fish, head to tail.
  const MUT = {
    rainbow: { wx: ['rainbow'], x: 5, icon: '🌈', n: ['Rainbow', 'Cầu Vồng'], glow: '#ffe86a', tint: ['#ff5a6a', '#ffb03a', '#ffe84a', '#4ae08a', '#4aa8ff', '#b06aff'] },
    thunder: { wx: ['storm'], x: 3, icon: '⚡', n: ['Thunder', 'Sấm Sét'], glow: '#ffe23a', tint: ['#fff06a', '#ffc81a', '#5a6aff'] },
    frost: { wx: ['snow'], x: 3, icon: '❄️', n: ['Frost', 'Băng Giá'], glow: '#a8f0ff', tint: ['#e0fbff', '#8adcff', '#5aa8ff'] },
    aurora: { wx: ['aurora'], x: 4, icon: '🌌', n: ['Aurora', 'Cực Quang'], glow: '#6affc0', tint: ['#5affa8', '#3ae0e0', '#a86aff'] },
    comet: { wx: ['meteor', 'stardust'], x: 4, icon: '🌠', n: ['Comet', 'Sao Băng'], glow: '#c8a8ff', tint: ['#fff0b0', '#ff9ae0', '#6a4aff'] },
    ghost: { wx: ['fog'], x: 2.5, icon: '👻', n: ['Ghost', 'Ma Sương'], glow: '#e0f0ff', tint: ['#f4faff', '#c0d4f0', '#9ab0e0'] },
    blossom: { wx: ['petals', 'bloom'], x: 3, icon: '🌸', n: ['Blossom', 'Hoa Xuân'], glow: '#ffb0d8', tint: ['#ffe0ee', '#ff9ac8', '#ff6aa8'] },
    lantern: { wx: ['lantern', 'firefly', 'firework'], x: 3, icon: '🏮', n: ['Glowing', 'Dạ Quang'], glow: '#ffc04a', tint: ['#fff08a', '#ffa03a', '#ff5a3a'] },
    golden: { wx: ['sand'], x: 3, icon: '🏜️', n: ['Golden', 'Cát Vàng'], glow: '#ffd23a', tint: ['#fff4b0', '#ffd23a', '#e89a1a'] },
  };
  const MUT_P = 0.05;
  const MUT_BIG = 0.2;
  const BIG_X = 2;
  const mutOk = m => typeof m === 'string' && Object.prototype.hasOwnProperty.call(MUT, m);
  const mutOf = wx => Object.keys(MUT).find(k => MUT[k].wx.includes(wx)) || '';
  const rollMut = (rand, f, w) => {
    const m = mutOf(w.wx);
    return m && rand() < (f.r >= 5 ? MUT_BIG : MUT_P) ? m : '';
  };
  const mutX = (f, m) => (!mutOk(m) ? 1 : f.r >= 5 ? Math.min(BIG_X, MUT[m].x) : MUT[m].x);
  const mutSps = {};
  // the look of a mutant (the same object each time)
  const mutSp = (f, m) => (!mutOk(m) ? f.sp : mutSps[`${f.id}:${m}`] || (mutSps[`${f.id}:${m}`] = { ...f.sp, tint: MUT[m].tint, aura: MUT[m].glow }));
  const mutName = (f, m) => (mutOk(m) ? [`${MUT[m].n[0]} ${f.n[0]}`, `${f.n[1]} ${MUT[m].n[1]}`] : f.n);
  // what a catch pays: weight and rarity, the mutation, the rod's bonus (a new species doubles it in app.js)
  const payOf = (f, kg, m, rod) => Math.round(priceOf(f, kg) * mutX(f, m) * (1 + ((ROD[rod] || {}).sell || 0)));

  const validKg = (f, kg) => typeof kg === 'number' && isFinite(kg) && kg >= f.w[0] - 0.011 && kg <= f.w[1] + 0.011;
  // how hard the fish fights, from what it is worth: ~0.45 (4 coins) .. 2 (300 coins, a heavy epic).
  // The worth already grows with rarity and weight, so a pricier fish always fights harder.
  const strength = (f, kg) => {
    const p = Math.max(4, R_PRICE[f.r] * (0.7 + 0.8 * wnOf(f, kg)));
    return Math.min(2, 0.45 + 0.35 * Math.log(p / 4));
  };

  const api = {
    RARITY, R_NAME, R_PRICE, FISH, BY_ID, JUNK, GIFT, RODS, ROD, BAITS, BAIT, COS, COS_ID, cosOk, WX, MAPS, mapReady, mapOf,
    HOUR_MS, START_H, WX_MS, hash, world, baitBoost, baitActive, bossOf, phaseOf, noelOf, gone, tetOf, tetIn, giftOf, fits, legends, rollBite, rollKg, priceOf, validKg, strength, wnOf,
    MUT, mutOk, mutOf, rollMut, mutX, mutSp, mutName, payOf,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PF = api;
})(typeof window !== 'undefined' ? window : globalThis);

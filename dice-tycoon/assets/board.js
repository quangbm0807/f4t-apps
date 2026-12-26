// Dice Tycoon — board data and pure rules. No DOM, no network.
// 40 tiles: 4 corners, 4 Lucky Wheel tiles, 3 taxes and 8 colour groups (29 plots).
(function () {
  const GROUPS = [
    { vi: 'Tây Bắc', en: 'Cairo', c: '#5d275d', house: 50 },
    { vi: 'Miền Tây', en: 'Rio', c: '#73eff7', house: 50 },
    { vi: 'Tây Nguyên', en: 'Rome', c: '#ef7d57', house: 100 },
    { vi: 'Nam Trung Bộ', en: 'Sydney', c: '#b13e53', house: 100 },
    { vi: 'Đông Bắc', en: 'Tokyo', c: '#ffcd75', house: 150 },
    { vi: 'Di sản', en: 'London', c: '#a7f070', house: 150 },
    { vi: 'Biển đảo', en: 'Paris', c: '#257179', house: 200 },
    { vi: 'Đô thị', en: 'New York', c: '#3b5dc9', house: 200 },
  ];
  // famous places, cheap to dear: Vietnam in Vietnamese, the world in English
  const PLACES = {
    vi: [
      ['Mộc Châu', 'Fansipan'],
      ['Rừng Trà Sư', 'Chợ nổi Cái Răng', 'Núi Cấm', 'Mũi Cà Mau'],
      ['Biển Hồ Pleiku', 'Hồ Lắk', 'Dray Nur', 'Đà Lạt'],
      ['Ghềnh Đá Đĩa', 'Tháp Bà Ponagar', 'Mũi Né', 'Nha Trang'],
      ['Hồ Ba Bể', 'Mã Pí Lèng', 'Đồng Văn', 'Thác Bản Giốc'],
      ['Phong Nha', 'Tràng An', 'Đại Nội Huế', 'Phố cổ Hội An'],
      ['Lý Sơn', 'Côn Đảo', 'Phú Quốc', 'Vịnh Hạ Long'],
      ['Cầu Vàng', 'Hồ Gươm', 'Landmark 81'],
    ],
    en: [
      ['Sphinx', 'Pyramids'],
      ['Maracana', 'Copacabana', 'Sugarloaf', 'Redeemer'],
      ['Pantheon', 'Trevi', 'Vatican', 'Colosseum'],
      ['Bondi Beach', 'Taronga', 'Harbour Bridge', 'Opera House'],
      ['Asakusa', 'Shibuya', 'Tokyo Tower', 'Mount Fuji'],
      ['Buckingham', 'London Eye', 'Tower Bridge', 'Big Ben'],
      ['Montmartre', 'Notre-Dame', 'Louvre', 'Eiffel Tower'],
      ['Central Park', 'Times Square', 'Liberty'],
    ],
  };
  // tiles 0..39 clockwise from GO (bottom-right of the board)
  const LAYOUT = ['go', 'p0', 'evt', 'p0', 'tax', 'p1', 'p1', 'evt', 'p1', 'p1', 'jail',
    'p2', 'p2', 'p2', 'p2', 'p3', 'p3', 'evt', 'p3', 'p3', 'park',
    'p4', 'tax', 'p4', 'p4', 'p4', 'p5', 'p5', 'p5', 'p5', 'goto',
    'p6', 'p6', 'evt', 'p6', 'p6', 'p7', 'p7', 'tax', 'p7'];
  const PRICE = {
    p0: [60, 80], p1: [100, 110, 120, 130], p2: [140, 150, 160, 170], p3: [180, 190, 200, 210],
    p4: [220, 230, 240, 250], p5: [260, 270, 280, 290], p6: [300, 310, 320, 330], p7: [350, 370, 400],
  };
  const TAX = { 4: 200, 22: 150, 38: 100 };

  const TILES = [];
  const groups = [[], [], [], [], [], [], [], []];
  const gcount = new Array(8).fill(0);
  LAYOUT.forEach((k, i) => {
    if (/^p\d$/.test(k)) {
      const g = +k.slice(1);
      const n = gcount[g]++;
      const price = PRICE[k][n];
      const r = x => Math.round(x / 5) * 5;
      TILES[i] = {
        i, k: 'prop', g, price, house: GROUPS[g].house,
        rent: [r(price * 0.1), r(price * 0.5), r(price * 1.5), r(price * 3.5), r(price * 4.5), r(price * 6)],
        name: { vi: PLACES.vi[g][n], en: PLACES.en[g][n] },
      };
      groups[g].push(i);
    } else if (k === 'evt') TILES[i] = { i, k: 'evt', g: -1, name: { vi: 'Vòng quay', en: 'Wheel' } };
    else if (k === 'tax') TILES[i] = { i, k: 'tax', g: -1, amt: TAX[i], name: { vi: 'Thuế', en: 'Tax' } };
    else if (k === 'go') TILES[i] = { i, k: 'go', g: -1, name: { vi: 'Bắt đầu', en: 'Start' } };
    else if (k === 'jail') TILES[i] = { i, k: 'jail', g: -1, name: { vi: 'Nhà tù', en: 'Jail' } };
    else if (k === 'park') TILES[i] = { i, k: 'park', g: -1, name: { vi: 'Công viên', en: 'Park' } };
    else TILES[i] = { i, k: 'goto', g: -1, name: { vi: 'Đi tù', en: 'Go to jail' } };
  });

  // Chance deck (drawn in order from a shuffled list)
  const EVENTS = [
    { t: 'bank+', amt: 100 },
    { t: 'bank+', amt: 150 },
    { t: 'bank-', amt: 50 },
    { t: 'bank-', amt: 100 },
    { t: 'go' },
    { t: 'jail' },
    { t: 'move', to: 5 },
    { t: 'move', to: 24 },
    { t: 'move', to: 39 },
    { t: 'move', to: 11 },
    { t: 'all+', amt: 50 },
    { t: 'all-', amt: 30 },
  ];

  const GROUP = i => TILES[i].g;
  const groupTiles = g => groups[g];
  const isProp = i => TILES[i].k === 'prop';

  // Rent of a plot at level 0..5 (5 = hotel). Owning the whole group doubles the empty rent.
  function rentOf(i, lvl, fullGroup) {
    if (lvl > 0) return TILES[i].rent[lvl];
    return TILES[i].rent[0] * (fullGroup ? 2 : 1);
  }
  const mortgageValue = i => TILES[i].price / 2;
  const unmortgageCost = i => Math.ceil((TILES[i].price * 0.55) / 10) * 10;
  // selling a plot back to the bank pays 70% of its price
  const sellValue = i => Math.round((TILES[i].price * 0.7) / 10) * 10;
  // buying a plot from its owner: plot + houses at cost, plus 50%
  const buyoutCost = (i, lvl = 0) => Math.ceil(((TILES[i].price + lvl * TILES[i].house) * 1.5) / 10) * 10;
  const tileName = (i, lang) => TILES[i].name[lang === 'vi' ? 'vi' : 'en'];

  window.CTP_BOARD = {
    GROUPS, TILES, LAYOUT, EVENTS,
    groupTiles, rentOf, mortgageValue, unmortgageCost, sellValue, buyoutCost, tileName, isProp, GROUP,
    START_MONEY: 1500,
    GO_BONUS: 200,
    JAIL_FEE: 50,
    JAIL_TILE: 10,
    GO_TILE: 0,
    PLAYER_COLORS: ['#b13e53', '#3b5dc9', '#a7f070', '#ffcd75'],
  };
})();

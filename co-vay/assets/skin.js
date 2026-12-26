// Cờ Vây: the look. Wooden board of 9, 13 or 19 lines, logo, legend, badges. The stones are plain CSS (style.css .st).
(function () {
  const W = 560;
  const geoms = {};
  // c = distance between two lines, o = first line (room for the letters and numbers)
  const geom = z => geoms[z] || (geoms[z] = (() => {
    const c = (W - 34) / z;
    return { c, o: 17 + c / 2 };
  })());
  const STARS = { 9: [2, 4, 6], 13: [3, 6, 9], 19: [3, 9, 15] };
  const stone = (cls, extra = '') => `<i class="st ${cls}">${extra}</i>`;

  window.SKIN = {
    id: 'co-vay',
    name: 'Cờ Vây',
    key: 'covay',
    W,
    H: W,
    portScale: 464 / W,
    geom,
    xy(z, p) {
      const { c, o } = geom(z);
      return { x: o + (p % z) * c, y: o + Math.floor(p / z) * c };
    },
    at(z, x, y) {
      const { c, o } = geom(z);
      const i = Math.round((x - o) / c), j = Math.round((y - o) / c);
      return i < 0 || j < 0 || i >= z || j >= z ? -1 : j * z + i;
    },
    board(z) {
      const { c, o } = geom(z);
      const e = o + (z - 1) * c, ink = '#5b3a1a';
      let g = `<rect width="${W}" height="${W}" fill="#e6b568"/>`;
      // wood grain
      for (let k = 0; k < 30; k++) {
        const x = (k * 97) % W, w = 2 + (k % 4) * 2;
        g += `<path d="M${x} 0q${(k % 7) - 3} ${W / 2} ${(k % 5) - 2} ${W}" stroke="${k % 2 ? '#dba656' : '#efc37c'}" stroke-width="${w}" fill="none" opacity=".7"/>`;
      }
      let d = '';
      for (let i = 1; i < z - 1; i++) d += `M${o} ${o + i * c}H${e}M${o + i * c} ${o}V${e}`;
      g += `<path d="${d}" stroke="${ink}" stroke-width="${z > 13 ? 1.1 : 1.5}" fill="none"/><rect x="${o}" y="${o}" width="${e - o}" height="${e - o}" fill="none" stroke="${ink}" stroke-width="2.4"/>`;
      const s = STARS[z];
      s.forEach(r => s.forEach(q => {
        if (z === 9 && (r === 4) !== (q === 4)) return;
        if (z === 13 && (r === 6) !== (q === 6)) return;
        g += `<circle cx="${o + q * c}" cy="${o + r * c}" r="${z > 13 ? 3.4 : 4.4}" fill="${ink}"/>`;
      }));
      let n = '';
      for (let i = 0; i < z; i++) {
        const L = 'ABCDEFGHJKLMNOPQRST'[i], y = o + i * c + 4, x = o + i * c;
        n += `<text x="${x}" y="13">${L}</text><text x="${x}" y="${W - 4}">${L}</text><text x="9" y="${y}">${z - i}</text><text x="${W - 9}" y="${y}">${z - i}</text>`;
      }
      return `<svg width="${W}" height="${W}" aria-hidden="true">${g}<g font-family="Baloo 2, sans-serif" font-weight="800" font-size="12" fill="#7a4a22" text-anchor="middle">${n}</g></svg>`;
    },
    logo: () => `<span class="lg lgo">${stone('sw')}${stone('sb')}</span><span>CỜ<br>VÂY</span>`,
    legend: tr => [['sb', '', 'b'], ['sw', '', 'w'], ['sb', '<u></u>', 'l'], ['sw dead', '', 'd']].map(([c, x, k]) => `<span>${stone(c, x)}${tr(`lg.${k}`)}</span>`).join(''),
    badges: [
      { id: 'g1', icon: '🌱', need: ['g', 1], name: ['First game', 'Ván đầu tiên'], how: ['Finish a game', 'Chơi hết 1 ván'] },
      { id: 'w1', icon: '🎉', need: ['w', 1], name: ['First win', 'Trận thắng đầu'], how: ['Win a game', 'Thắng 1 ván'] },
      { id: 'b3', icon: '👀', need: ['bot', 3], name: ['Two eyes', 'Hai mắt'], how: ['Beat the Medium bot without undo', 'Thắng máy mức Vừa, không đi lại'] },
      { id: 'b4', icon: '🐯', need: ['bot', 4], name: ["Tiger's mouth", 'Miệng cọp'], how: ['Beat the Hard bot without undo', 'Thắng máy mức Khó, không đi lại'] },
      { id: 'b5', icon: '🐉', need: ['bot', 5], name: ['Go sage', 'Kỳ thánh'], how: ['Beat the Master bot without undo', 'Thắng máy mức Cao thủ, không đi lại'] },
      { id: 'h3', icon: '🍵', need: ['h', 3], name: ['Tea-house regular', 'Khách quen quán cờ'], how: ['Win 3 games against people', 'Thắng 3 ván với người thật'] },
      { id: 'h10', icon: '🏆', need: ['h', 10], name: ['Lord of the board', 'Chúa tể bàn cờ'], how: ['Win 10 games against people', 'Thắng 10 ván với người thật'] },
    ],
  };
})();

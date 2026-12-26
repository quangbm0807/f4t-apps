// Cờ Tướng: the look. Wooden board, discs with Chinese characters or with pictures, what was captured, badges.
(function () {
  const C = 56; // distance between two lines
  const W = C * 9;
  const H = C * 10;
  const HAN = { K: '帥', A: '仕', B: '相', N: '傌', R: '俥', C: '炮', P: '兵', k: '將', a: '士', b: '象', n: '馬', r: '車', c: '砲', p: '卒' };
  // one-colour pictures (square grids). Nothing that reads as a chess piece: no crown, tower, pawn or horse bust
  const PIX = {
    K: ['........xx........', '.......xxxx.......', '........xx........', '.......xxxx.......', '.....xxxxxxxx.....', '....xxxxxxxxxx....', '...xxxxxxxxxxxx...', '...xxxxx..xxxxx...', '..xxxxxx..xxxxxx..', '..xxxxxxxxxxxxxx..', '..................', '..xxx........xxx..', '..xxx.xx..xx.xxx..', '..xxx........xxx..', '..xxx..xxxx..xxx..', '...xx.xxxxxx.xx...', '....x.xxxxxx.x....', '.......xxxx.......'],
    A: ['..................', '......xxxxxx......', '.....xxxxxxxx.....', '.....xxxxxxxx.....', '....xxxxxxxxxx....', 'xxx.xxxxxxxxxx.xxx', 'xxxxxxxxxxxxxxxxxx', 'xxx.xxxxxxxxxx.xxx', '..................', '.....x......x.....', '.....x.x..x.x.....', '.....x......x.....', '.....x..xx..x.....', '......x....x......', '.......xxxx.......', '....xxx.xx.xxx....', '..xxxxxx..xxxxxx..', '..xxxxxxxxxxxxxx..'],
    B: ['................', '................', '...xxxx.........', '..xxxxxxxxxxx...', '.xxxxxxxxxxxxx..', '.xx.xxxxxxxxxxx.', '.xxxxx.xxxxxxxx.', '.xxxxx.xxxxxxxxx', '.xxxx.xxxxxxxx.x', '.xx.xxxxxxxxxx..', '.xx..xxxxxxxxx..', '.xx..xxx..xxxx..', 'xxx..xxx...xxx..', 'xx...xxx...xxx..', '................', '................'],
    N: ['..................', '.............x.x..', '............xxxx..', '...........xxxxxx.', 'x.........xxx.xxxx', 'xx.......xxxxxxxxx', '.xx.....xxxxxx..x.', '.xxxxxxxxxxxxx....', '..xxxxxxxxxxxx....', '..xxxxxxxxxxxx....', '..xxxxxxxxxxxx....', '..xxxx...xxxxxx...', '.xxxx.....xx.xxx..', 'xxx.xx....xx...xx.', 'xx...xx...xx....x.', '.x...xx...xx......', '..x..xxx..xxx.....', '..................'],
    R: ['..................', '..xxxxxxxxxxxx....', '.xxxxxxxxxxxxxx...', '...x........x.....', '...x........x.....', '...x........x.....', '..xxxxxxxxxxxx....', '..xxxxxxxxxxxx....', '..xxx......xxxxxxx', '..xx..xxxx..xxxxxx', '.....xx..xx.......', '....xx.xx.xx......', '....x.xxxx.x......', '....x.xxxx.x......', '....xx.xx.xx......', '.....xx..xx.......', '......xxxx........', '..................'],
    C: ['................', '............xx..', '..........xxxxx.', '........xxxxxxx.', '......xxxxxxxx..', '....xxxxxxxx....', '..xxxxxxxx......', '.xxxxxxx........', '.xxxx..xxxx.....', '..xx.xx.xxxx....', '....xxx..xxxx...', '....xx.xx.xxx...', '....xxx..xxxx...', '.....xxxxxxx....', '......xxxxx.....', '................'],
    P: ['...............x..', '......xx......xxx.', '.....xxxx.....xxx.', '...xxxxxxxx....x..', '..xxxxxxxxxx...x..', '.xxxxxxxxxxxx..x..', '...............x..', '....x.xx.x.....x..', '....xxxxxx.....x..', '.....xxxx......x..', '..xxxxxxxxxx...x..', '.xxxxxxxxxxxxxxxx.', '.xx.xxxxxx...xxxx.', '.xx.xxxxxx.....x..', '....xxxxxx.....x..', '....xx..xx.....x..', '....xx..xx.....x..', '...xxx..xxx....x..'],
  };
  const INK = ['#b3202f', '#1d2436'];
  const cache = {};
  function piece(ch, style) {
    const k = ch + style;
    if (cache[k]) return cache[k];
    const up = ch.toUpperCase(), col = INK[ch === up ? 0 : 1];
    let face;
    if (style === 'han') face = `<text x="26" y="36" text-anchor="middle" font-family="XiangQi, 'Noto Serif TC', 'Noto Serif CJK TC', KaiTi, serif" font-weight="900" font-size="28" fill="${col}">${HAN[ch]}</text>`;
    else {
      let d = '';
      PIX[up].forEach((row, y) => [...row].forEach((v, x) => v === 'x' && (d += `M${x} ${y}h1.02v1.02h-1.02z`)));
      face = `<path transform="translate(12 11.5) scale(${28 / PIX[up].length})" d="${d}" fill="${col}"/>`;
    }
    return (cache[k] = `<svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="28" r="23.5" fill="#5a3218"/><circle cx="26" cy="25.5" r="23.5" fill="#c98f4e"/><circle cx="26" cy="25.5" r="21.6" fill="#f7deab"/><circle cx="26" cy="25.5" r="18.6" fill="${ch === up ? '#fdebc6' : '#f3dcae'}" stroke="${col}" stroke-width="1.7"/>${face}</svg>`);
  }
  const VALUE = { P: 1, N: 4, B: 2, R: 9, A: 2, C: 4.5 };
  const START = { P: 5, N: 2, B: 2, R: 2, A: 2, C: 2 };
  const VI = { K: 'Tg', A: 'S', B: 'T', N: 'M', R: 'X', C: 'P', P: 'C' };
  const EN = { K: 'K', A: 'A', B: 'E', N: 'H', R: 'R', C: 'C', P: 'S' };

  window.SKIN = {
    id: 'co-tuong',
    name: 'Cờ Tướng',
    key: 'cotuong',
    W,
    H,
    C,
    P: 52,
    portScale: 464 / W,
    styles: ['han', 'pic'],
    defStyle: 'han', // in every language: switching EN/VI must not change the pieces
    xy(s, f) {
      const r = Math.floor(s / 9), c = s % 9;
      return { x: ((f ? 8 - c : c) + 0.5) * C, y: ((f ? 9 - r : r) + 0.5) * C };
    },
    at(x, y, f) {
      const c = Math.floor(x / C), r = Math.floor(y / C);
      if (c < 0 || c > 8 || r < 0 || r > 9) return -1;
      return f ? 89 - (r * 9 + c) : r * 9 + c;
    },
    board(f, lang) {
      const o = C / 2, L = o, Rr = W - o, T = o, Bt = H - o, line = '#6b3d1c';
      const y = r => o + r * C, x = c => o + c * C;
      let d = `M${L} ${T}V${Bt}M${Rr} ${T}V${Bt}`;
      for (let r = 0; r < 10; r++) d += `M${L} ${y(r)}H${Rr}`;
      for (let c = 1; c < 8; c++) d += `M${x(c)} ${T}V${y(4)}M${x(c)} ${y(5)}V${Bt}`;
      [0, 7].forEach(r => (d += `M${x(3)} ${y(r)}L${x(5)} ${y(r + 2)}M${x(5)} ${y(r)}L${x(3)} ${y(r + 2)}`));
      // corner ticks where cannons and soldiers start
      const tick = (r, c) => {
        [-1, 1].forEach(a => [-1, 1].forEach(b => {
          if ((c === 0 && b < 0) || (c === 8 && b > 0)) return;
          d += `M${x(c) + b * 5} ${y(r) + a * 14}V${y(r) + a * 5}H${x(c) + b * 14}`;
        }));
      };
      [2, 7].forEach(r => [1, 7].forEach(c => tick(r, c)));
      [3, 6].forEach(r => [0, 2, 4, 6, 8].forEach(c => tick(r, c)));
      let g = `<rect width="${W}" height="${H}" fill="#e9b872"/>`;
      for (let k = 0; k < 26; k++) {
        const yy = (k * 83) % H, ww = 120 + ((k * 57) % 260);
        g += `<path d="M${(k * 131) % W - 60} ${yy}q${ww / 2} ${(k % 5) - 2} ${ww} 0" stroke="${k % 2 ? '#dda761' : '#f2c785'}" stroke-width="${2 + (k % 3)}" fill="none"/>`;
      }
      g += `<rect x="${o}" y="${y(4) + 1}" width="${W - C}" height="${C - 2}" fill="#8fc3cf" opacity=".34"/>`;
      let n = '';
      for (let i = 0; i < 9; i++) {
        // files are counted from each player's own right hand
        n += `<text x="${x(i)}" y="${H - 3}">${9 - i}</text><text x="${x(i)}" y="12">${i + 1}</text>`;
      }
      if (f) n = Array.from({ length: 9 }, (_, i) => `<text x="${x(i)}" y="${H - 3}">${9 - i}</text><text x="${x(i)}" y="12">${i + 1}</text>`).join('');
      const river = lang === 'vi' ? ['楚 河', '漢 界'] : ['楚 河', '漢 界'];
      return `<svg width="${W}" height="${H}" aria-hidden="true">${g}<rect x="${o - 6}" y="${o - 6}" width="${W - C + 12}" height="${H - C + 12}" fill="none" stroke="${line}" stroke-width="3"/><path d="${d}" fill="none" stroke="${line}" stroke-width="1.8"/>
        <g font-family="XiangQi, serif" font-weight="900" font-size="30" fill="#7a4a22" opacity=".75" text-anchor="middle"><text x="${x(2)}" y="${y(4) + 39}">${river[0]}</text><text x="${x(6)}" y="${y(4) + 39}">${river[1]}</text></g>
        <g font-family="Baloo 2, sans-serif" font-weight="800" font-size="11" fill="#7a4a22" text-anchor="middle">${n}</g></svg>`;
    },
    piece,
    // neutral notation from rules.js -> "P2-5", "M8.7", "Xt/1" (vi) or "C2=5", "H8+7", "R^-1" (en)
    fmt(s, lang) {
      const who = s[0], file = s[1], dir = s[2], n = s.slice(3);
      if (lang === 'vi') return `${VI[who]}${{ '^': 't', '~': 'g', _: 's' }[file] || file}${{ '+': '.', '-': '/', '=': '-' }[dir]}${n}`;
      return `${EN[who]}${{ '^': '+', '~': '=', _: '-' }[file] || file}${dir}${n}`;
    },
    eaten(b) {
      const n = {};
      for (const ch of b) if (ch !== '.') n[ch] = (n[ch] || 0) + 1;
      const took = [[], []];
      for (const p of ['R', 'C', 'N', 'B', 'A', 'P']) {
        for (let i = n[p] || 0; i < START[p]; i++) took[1].push(p);
        for (let i = n[p.toLowerCase()] || 0; i < START[p]; i++) took[0].push(p.toLowerCase());
      }
      return { took, plus: [0, 0] };
    },
    logo: () => `<span class="lg">${piece('K', 'han')}</span><span>CỜ<br>TƯỚNG</span>`,
    legend: tr => ['K', 'A', 'B', 'N', 'R', 'C', 'P'].map(p => `<span><i>${piece(p, 'han')}</i><i>${piece(p.toLowerCase(), 'han')}</i><i>${piece(p, 'pic')}</i>${tr(`pc.${p}`)}</span>`).join(''),
    badges: [
      { id: 'g1', icon: '🪵', need: ['g', 1], name: ['First game', 'Ván đầu tiên'], how: ['Finish a game', 'Chơi hết 1 ván'] },
      { id: 'w1', icon: '🎉', need: ['w', 1], name: ['First win', 'Trận thắng đầu'], how: ['Win a game', 'Thắng 1 ván'] },
      { id: 'b3', icon: '🐴', need: ['bot', 3], name: ['Bot tamer', 'Thuần phục máy'], how: ['Beat the Medium bot without undo', 'Thắng máy mức Vừa, không đi lại'] },
      { id: 'b4', icon: '💥', need: ['bot', 4], name: ['Cannon master', 'Pháo thủ'], how: ['Beat the Hard bot without undo', 'Thắng máy mức Khó, không đi lại'] },
      { id: 'b5', icon: '🐉', need: ['bot', 5], name: ['Chess sage', 'Kỳ vương'], how: ['Beat the Master bot without undo', 'Thắng máy mức Cao thủ, không đi lại'] },
      { id: 'h3', icon: '🍵', need: ['h', 3], name: ['Tea-house regular', 'Khách quen quán cờ'], how: ['Win 3 games against people', 'Thắng 3 ván với người thật'] },
      { id: 'h10', icon: '🏆', need: ['h', 10], name: ['Village champion', 'Trạng cờ'], how: ['Win 10 games against people', 'Thắng 10 ván với người thật'] },
    ],
  };
})();

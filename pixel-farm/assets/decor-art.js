// Pixel Farm, everything a farmer can put up: houses, fences, paths, plants, furniture, lamps.
// First the pictures (window.FMDecorArt), then the decorating mode (window.FMDecor.create). Prices and places: rules.js.
(function () {
const A = window.FMArt, R = window.FM;
const { P, ell, rr, poly, path, mk, box, win, face, sh, leaf, C, B, tree } = A;
const circ = (g, c, pts) => pts.forEach(([x, y, a, b, d]) => ell(g, x, y, a, b || a, d || c));

// ---------------------------------------------------------------- things, foot at 0,0
const D = {
  lamp(g) { sh(g, 10, 4); rr(g, -2, -48, 4, 49, 2, '#6b4a34'); rr(g, -7, -2, 14, 4, 2, '#6b4a34'); ell(g, 0, -52, 20, 20, 'rgba(255,220,110,.28)'); rr(g, -7, -60, 14, 15, 5, '#ffdf7a'); path(g, 'M-9 -60L0 -68L9 -60Z', '#c2543f'); rr(g, -8, -47, 16, 3, 1, '#c2543f'); },
  tulip(g) { sh(g, 22, 9); poly(g, '#b98349', [-24, -6], [0, 6], [24, -6], [24, -11], [0, 1], [-24, -11]); poly(g, '#7a4f30', [-24, -11], [0, 1], [24, -11], [0, -23]); [[-12, -11, '#ff7f9d'], [0, -16, '#ffd34d'], [12, -11, '#c58bea'], [-5, -6, '#ffd34d'], [6, -6, '#ff7f9d'], [0, -11, '#fff']].forEach(([x, y, c]) => { path(g, `M${x} ${y}l0 -12`, 0, '#4d9e3a', 2); leaf(g, x, y, 9, 3, .7, '#74cd55'); path(g, `M${x - 5} ${y - 19}l2.5 3l2.5 -4l2.5 4l2.5 -3q1 9 -5 9q-6 0 -5 -9Z`, c); }); },
  bench(g) { sh(g, 24, 8); for (const x of [-18, 15]) rr(g, x, -12, 4, 13, 1, '#8a5a38'); rr(g, -23, -15, 46, 6, 3, '#d99a5b'); rr(g, -22, -31, 44, 5, 2.5, '#e8b174'); rr(g, -22, -24, 44, 5, 2.5, '#d99a5b'); for (const x of [-17, 14]) rr(g, x, -31, 3, 18, 1, '#8a5a38'); ell(g, -10, -19, 7, 6, '#ff9fb0'); ell(g, 9, -19, 7, 6, '#8fd0ee'); },
  swing(g) { sh(g, 26, 9); path(g, 'M-26 1L-19 -52M-12 3L-19 -52M26 1L19 -52M12 3L19 -52M-22 -52L22 -52', 0, '#b5733f', 4); path(g, 'M-9 -51L-9 -17M9 -51L9 -17', 0, '#fff0cf', 2); rr(g, -13, -19, 26, 5, 2, '#ef6f5e'); circ(g, '#74cd55', [[-19, -53, 5], [19, -53, 5], [-13, -56, 3.5, 3.5, '#ffb3cf'], [14, -56, 3.5, 3.5, '#ffe06b'], [0, -54, 4], [5, -56, 3, 3, '#fff']]); },
  well(g) { sh(g, 24, 9); rr(g, -18, -18, 36, 20, 8, '#a9b0b8'); ell(g, 0, -17, 18, 7, '#cfd5da'); ell(g, 0, -17, 13, 4.6, '#4fb3d6'); for (const [x, y] of [[-10, -7], [2, -4], [11, -8], [-3, -10]]) rr(g, x - 4, y - 2, 8, 4, 2, 'rgba(255,255,255,.35)'); for (const x of [-16, 13]) rr(g, x, -46, 3.5, 30, 1, '#8a5a38'); path(g, 'M-25 -42L0 -62L25 -42Z', '#e2574c'); path(g, 'M-25 -42L0 -62L25 -42', 0, '#fff4dc', 2.5); path(g, 'M0 -44L0 -30', 0, '#fff0cf', 1.5); rr(g, -5, -30, 10, 9, 2, '#b98349'); },
  fountain(g) { sh(g, 30, 11); ell(g, 0, -4, 29, 12, '#c3cad1'); ell(g, 0, -8, 29, 12, '#e6eaee'); ell(g, 0, -8, 24, 9, '#79d3ea'); rr(g, -4, -32, 8, 26, 3, '#d5dbe0'); ell(g, 0, -31, 15, 6, '#e6eaee'); ell(g, 0, -32, 12, 4, '#79d3ea'); path(g, 'M0 -34Q-1 -52 -10 -34M0 -34Q1 -52 10 -34M0 -34L0 -50M-13 -30Q-19 -26 -19 -10M13 -30Q19 -26 19 -10', 0, '#c9f0fb', 2.6); },
  scare(g) { sh(g, 14, 5); rr(g, -2, -34, 4, 35, 1, '#8a5a38'); rr(g, -22, -31, 44, 4, 2, '#8a5a38'); path(g, 'M-15 -33L15 -33L11 -12L-11 -12Z', '#5b9bd0'); rr(g, -8, -25, 7, 7, 1, '#ffd34d'); path(g, 'M-15 -33l-7 2l1 5l7 0ZM15 -33l7 2l-1 5l-7 0Z', '#5b9bd0'); ell(g, 0, -42, 10, 9.5, '#f6d9a0'); ell(g, -4, -42, 1.5, 1.8, '#3a2430'); ell(g, 4, -42, 1.5, 1.8, '#3a2430'); path(g, 'M-4 -38Q0 -35 4 -38', 0, '#3a2430', 1.4); ell(g, 0, -49, 16, 4, '#d9a93c'); path(g, 'M-9 -50Q-6 -64 2 -63Q9 -61 9 -50Z', '#f4c542'); rr(g, -9, -53, 18, 3, 1, '#e2574c'); },
  mill(g) { sh(g, 20, 8); path(g, 'M-15 0L-9 -46L9 -46L15 0Q0 6 -15 0Z', '#fff4dc'); path(g, 'M3 3L4 -46L9 -46L15 0Q9 3 3 3Z', '#ecd9b0'); path(g, 'M-12 -45L0 -60L12 -45Z', '#e2574c'); rr(g, -4, -13, 9, 15, 4, '#b5733f'); },
  arch(g) { sh(g, 24, 7); path(g, 'M-20 2L-20 -28Q-20 -52 0 -52Q20 -52 20 -28L20 2', 0, '#fff4dc', 5); const cs = ['#ff7f9d', '#fff', '#ffd34d', '#ffb3cf']; for (let i = 0; i < 17; i++) { const t = i / 16, a = Math.PI * (1.12 - 1.24 * t), x = i < 4 ? -20 : i > 12 ? 20 : Math.cos(a) * 21, y = i < 4 ? -2 - i * 8 : i > 12 ? -2 - (16 - i) * 8 : -30 - Math.sin(a) * 22; ell(g, x, y, 6, 5.4, i & 1 ? '#63b953' : '#86d169'); ell(g, x + (i % 3 - 1) * 2, y - 1, 3, 3, cs[i % 4]); } },
  mail(g) { sh(g, 11, 4); rr(g, -2, -26, 4, 27, 1, '#8a5a38'); path(g, 'M-15 -26L-15 -37Q-15 -45 -7 -45L9 -45Q16 -45 16 -37L16 -26Z', '#5b9bd0'); path(g, 'M-15 -26L-15 -37Q-15 -45 -7.5 -45Q0 -45 0 -37L0 -26Z', '#82b8e2'); rr(g, 9, -53, 3, 14, 1, '#e2574c'); rr(g, 9, -54, 10, 7, 1, '#e2574c'); rr(g, -13, -38, 11, 8, 1, '#fffdf6'); path(g, 'M-13 -38l5.5 4l5.5 -4', 0, '#e2574c', 1.2); },
  hammock(g) { sh(g, 32, 9); for (const s of [-1, 1]) path(g, `M${s * 30} 2L${s * 26} -42`, 0, '#a06a3c', 5); path(g, 'M-27 -36Q0 0 27 -36Q0 -16 -27 -36Z', '#ff9fb0'); path(g, 'M-20 -26Q0 -6 20 -26M-14 -20Q0 -10 14 -20', 0, '#fff6df', 2.4); ell(g, -16, -27, 7, 4, '#fffdf6', .7); },
  fire(g) { sh(g, 20, 8); ell(g, 0, -10, 26, 22, 'rgba(255,190,80,.22)'); for (let i = 0; i < 9; i++) ell(g, Math.cos(i * .7) * 16, Math.sin(i * .7) * 7 - 1, 4.4, 3.4, i & 1 ? '#a9b0b8' : '#c7ced4'); path(g, 'M-10 0L9 -7M10 0L-9 -7', 0, '#8a5a38', 4.6); path(g, 'M0 -36Q14 -20 9 -8Q6 -1 0 -1Q-6 -1 -9 -8Q-12 -17 -5 -23Q-3 -17 0 -36Z', '#ff8a3c'); path(g, 'M1 -22Q8 -13 5 -6Q3 -2 0 -2Q-5 -2 -5 -8Q-4 -14 1 -22Z', '#ffe06b'); },
  gnome(g) { sh(g, 11, 4); path(g, 'M-10 0Q-12 -18 0 -18Q12 -18 10 0Z', '#5b9bd0'); ell(g, 0, -18, 7, 6, '#ffd9b0'); path(g, 'M-9 -18Q0 -14 9 -18Q8 -1 0 1Q-8 -1 -9 -18Z', '#fffdf6'); ell(g, 0, -18, 2.6, 2.2, '#ff9f8a'); path(g, 'M-10 -21Q-5 -44 5 -45Q4 -34 10 -21Q0 -26 -10 -21Z', '#e2574c'); ell(g, -5, -1, 4, 2.6, '#6b3f22'); ell(g, 5, -1, 4, 2.6, '#6b3f22'); },
  snow(g) { sh(g, 17, 6); ell(g, 0, -11, 16, 14, '#e4f0f5'); ell(g, -2, -13, 14, 12, '#fff'); ell(g, 0, -33, 11, 10.5, '#fff'); ell(g, -4, -35, 1.5, 1.8, '#3a2430'); ell(g, 4, -35, 1.5, 1.8, '#3a2430'); path(g, 'M0 -32L-10 -30L0 -29Z', '#ff9138'); rr(g, -10, -26, 20, 5, 2, '#ef4b4b'); rr(g, 4, -26, 5, 14, 2, '#ef4b4b'); path(g, 'M-11 -18L-24 -27M11 -18L24 -28', 0, '#8a5a38', 2.4); rr(g, -11, -44, 22, 3.6, 1.5, '#4a4654'); rr(g, -7, -57, 14, 14, 2, '#4a4654'); rr(g, -7, -47, 14, 3, 0, '#ef4b4b'); },
  bird(g) { sh(g, 9, 4); rr(g, -2, -32, 4, 33, 1, '#a06a3c'); rr(g, -11, -51, 22, 20, 3, '#ffe9b8'); path(g, 'M-15 -49L0 -63L15 -49Z', '#74be4f'); ell(g, 0, -42, 4.4, 4.4, '#7a4f30'); ell(g, 9, -65, 5.6, 4.6, '#5b9bd0'); ell(g, 13, -69, 3.6, 3.4, '#5b9bd0'); path(g, 'M16 -69l5 1l-5 2Z', '#f7a62e'); },
  picnic(g) { poly(g, '#e8c9b0', [-36, -8], [0, -26.4], [36, -8], [0, 10.4]); poly(g, '#fffdf6', [-34, -8], [0, -25], [34, -8], [0, 9]); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) & 1) { const q = (a, b) => [(a - b) * 8.5, -25 + (a + b) * 4.25]; poly(g, '#f58a8a', q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)); } rr(g, -9, -22, 18, 12, 4, '#c98b4e'); path(g, 'M-8 -21Q0 -37 8 -21', 0, '#a06a3c', 2.6); ell(g, -4, -22, 4, 3.6, '#ef4b3f'); ell(g, 4, -22, 4, 3.6, '#ffd34d'); ell(g, 18, -7, 6, 3, '#e4f2f7'); ell(g, 18, -9, 4, 3, '#ffb3cf'); },
  topiary(g) { sh(g, 17, 6); rr(g, -10, -9, 20, 11, 3, '#c98b4e'); circ(g, '#63b953', [[0, -18, 14, 12], [0, -36, 10, 9.5]]); ell(g, -5, -52, 3.8, 10, '#63b953', -.15); ell(g, 6, -52, 3.8, 10, '#63b953', .2); circ(g, '#86d169', [[-4, -21, 8, 6], [-3, -39, 5.5, 5]]); ell(g, -3.6, -36, 1.3, 1.6, '#24502a'); ell(g, 3.6, -36, 1.3, 1.6, '#24502a'); },
  radio(g) { sh(g, 24, 8); rr(g, -25, -27, 50, 28, 6, '#ff9fb0'); rr(g, -25, -27, 50, 8, 4, '#ffc0cb'); path(g, 'M-13 -27L-13 -36L13 -36L13 -27', 0, '#e07b8e', 3); for (const x of [-14, 14]) { ell(g, x, -10, 8.4, 8.4, '#6b4a5a'); ell(g, x, -10, 4, 4, '#ffd9e0'); } rr(g, -4, -17, 8, 6, 1, '#fff6df'); path(g, 'M22 -40l0 -12l8 -2l0 11M-25 -44l0 -10', 0, '#7a5bbf', 2); ell(g, 20, -40, 3.4, 2.6, '#7a5bbf'); ell(g, 28, -43, 3.4, 2.6, '#7a5bbf'); ell(g, -27, -43, 3.4, 2.6, '#7a5bbf'); },
  pin(g) { sh(g, 8, 3); rr(g, -1.5, -34, 3, 35, 1, '#fff4dc'); },
  light(g) { for (const x of [-30, 30]) { ell(g, x, 1, 7, 3, 'rgba(50,60,20,.25)'); rr(g, x - 2, -44, 4, 45, 2, '#8a5a38'); } path(g, 'M-30 -42Q0 -20 30 -42', 0, '#6b4a34', 1.6); ['#ffe06b', '#ff9fb0', '#8fd0ee', '#b6ec90', '#ffe06b'].forEach((c, i) => { const t = (i + 1) / 6, x = -30 + 60 * t, y = -42 + 44 * t * (1 - t); ell(g, x, y + 5, 9, 9, 'rgba(255,230,130,.25)'); ell(g, x, y + 5, 4.6, 5.6, c); }); },
  pumpk(g) { sh(g, 15, 6); g.save(); g.scale(1.15, 1.15); C.pumpkin(g); g.restore(); path(g, 'M-8 -12l4 -5l3 5ZM3 -12l4 -5l3 5ZM-8 -6Q0 1 9 -6L6 -4l-3 -2l-3 2l-3 -2Z', '#ffe680'); },
  sign(g) { sh(g, 14, 5); rr(g, -2.5, -24, 5, 25, 1, '#8a5a38'); rr(g, -26, -45, 52, 24, 5, '#a8713f'); rr(g, -24, -43, 48, 20, 4, '#e8b174'); g.save(); g.translate(0, -26); g.scale(.62, .62); C.carrot(g); g.restore(); path(g, 'M-20 -33l8 0M12 -33l8 0', 0, '#a8713f', 2); },
  house2(g) { sh(g, 20, 7); path(g, 'M-6 2Q-4 -20 -7 -36L7 -36Q4 -20 8 2Z', '#a06a3c'); circ(g, '#4a9f43', [[-16, -44, 15], [16, -44, 15], [0, -56, 18, 17, '#63b953'], [-7, -60, 9, 8, '#86d169']]); rr(g, -12, -44, 24, 18, 2, '#e8b174'); path(g, 'M-16 -43L0 -56L16 -43Z', '#ef6f5e'); rr(g, -4, -38, 8, 12, 4, '#7a4f30'); path(g, 'M11 -26L13 2M17 -26L19 2M12 -18l5 0M12 -10l6 0M13 -3l6 0', 0, '#d99a5b', 1.8); },
  rose(g) { sh(g, 18, 7); circ(g, '#4f9f45', [[-9, -9, 10, 9], [9, -9, 10, 9], [0, -18, 12, 11], [0, -7, 11, 8]]); circ(g, '#ef4b5f', [[-10, -13, 4], [8, -14, 4], [0, -23, 4.4], [-2, -9, 4], [13, -6, 3.4]]); circ(g, '#ff9fb0', [[-11, -14, 1.6], [7, -15, 1.6], [-1, -24, 1.8], [-3, -10, 1.6]]); },
  lavender(g) { sh(g, 20, 7); for (let i = 0; i < 11; i++) { const x = -17 + i * 3.4, h = 18 + (i * 7) % 9, y = (i % 3) * 2 - 2; path(g, `M${x * .7} ${y}L${x} ${y - h}`, 0, '#6faa58', 1.8); for (let k = 0; k < 4; k++) ell(g, x + (k & 1 ? 1 : -1), y - h + k * 3.6 - 2, 2.5, 2.4, k & 1 ? '#b48be8' : '#9a6fd6'); } },
  hydra(g) { sh(g, 15, 6); path(g, 'M-12 -14L12 -14L9 1Q0 4 -9 1Z', '#d98a5a'); rr(g, -13, -17, 26, 5, 2, '#e8a070'); circ(g, '#5aa84a', [[-10, -20, 7, 5], [10, -20, 7, 5]]); circ(g, '#8fb4f2', [[-8, -28, 8], [8, -28, 8, 8, '#b9a2f0'], [0, -36, 9, 9, '#a9c8ff']]); circ(g, 'rgba(255,255,255,.7)', [[-9, -30, 1.6], [-5, -27, 1.6], [7, -31, 1.6], [10, -26, 1.6], [-2, -38, 1.6], [3, -35, 1.6]]); },
  cactus(g) { sh(g, 13, 5); path(g, 'M-11 -12L11 -12L8 1Q0 4 -8 1Z', '#d9704a'); rr(g, -12, -15, 24, 5, 2, '#ee8a62'); rr(g, -6, -46, 12, 33, 6, '#5fae58'); path(g, 'M-5 -26L-13 -27L-13 -36M5 -22L13 -23L13 -31', 0, '#5fae58', 6); for (const [x, y] of [[-2, -40], [2, -33], [-2, -26], [2, -20]]) path(g, `M${x - 1} ${y}l2 0`, 0, '#e6f6c8', 1.4); ell(g, 0, -47, 5, 4, '#ff7f9d'); ell(g, 0, -48, 2, 1.6, '#ffe06b'); },
  bonsai(g) { sh(g, 18, 6); rr(g, -17, -10, 34, 10, 3, '#5a7fb0'); rr(g, -18, -12, 36, 4, 2, '#7ea2cf'); path(g, 'M-2 -11Q-10 -20 0 -27Q8 -32 4 -40', 0, '#8a5a38', 5); circ(g, '#4a9f43', [[-13, -26, 10, 7], [14, -33, 11, 7], [2, -44, 13, 8]]); circ(g, '#74c45e', [[-14, -28, 7, 4], [13, -35, 7, 4], [0, -47, 9, 5]]); },
  shroom(g) { sh(g, 18, 7); for (const [x, y, z, c] of [[-10, 0, .75, '#f0a03e'], [11, 1, .62, '#c58bea'], [1, -2, 1.1, '#e2574c']]) { g.save(); g.translate(x, y); g.scale(z, z); path(g, 'M-5 0Q-4 -10 -4 -16L4 -16Q4 -10 5 0Q0 3 -5 0Z', '#fff4dc'); path(g, 'M-15 -14Q-13 -32 0 -32Q13 -32 15 -14Q0 -9 -15 -14Z', c); circ(g, '#fff', [[-6, -21, 3, 2.4], [4, -26, 3, 2.4], [8, -17, 2.2, 1.8]]); g.restore(); } },
  ball(g) { sh(g, 15, 6); rr(g, -9, -9, 18, 11, 3, '#8d99a6'); rr(g, -2, -22, 4, 14, 1, '#8a5a38'); circ(g, '#4f9f45', [[0, -30, 14, 13], [0, -51, 9, 8.4]]); rr(g, -1.5, -44, 3, 6, 1, '#8a5a38'); circ(g, '#7cc866', [[-4, -34, 8, 6], [-3, -53, 5, 4]]); },
  cherry(g) { sh(g, 28, 11); path(g, 'M-6 2Q-2 -18 -8 -34L2 -30L10 -38Q3 -18 8 2Z', '#7d5a4c'); circ(g, '#f58fb0', [[-20, -44, 17, 15], [20, -44, 17, 15], [0, -38, 16, 13]]); circ(g, '#ffb3cb', [[0, -62, 21, 17], [-14, -54, 14, 12], [15, -55, 14, 12]]); circ(g, '#ffd6e4', [[-6, -68, 11, 8], [12, -61, 7, 5], [-19, -50, 7, 5]]); circ(g, '#ffb3cb', [[-24, -2, 2.4, 1.4], [19, 3, 2.4, 1.4], [-10, 6, 2.4, 1.4]]); },
  maple(g) { sh(g, 28, 11); path(g, 'M-5 2Q-3 -16 -5 -34L5 -34Q3 -16 7 2Z', '#7a4f30'); circ(g, '#d8502f', [[-18, -42, 17, 15], [18, -42, 17, 15], [0, -37, 15, 13]]); circ(g, '#f07a3a', [[0, -60, 21, 18], [-13, -52, 13, 11], [14, -52, 13, 11]]); circ(g, '#ffab52', [[-6, -67, 11, 8], [10, -58, 6, 5]]); circ(g, '#f07a3a', [[-22, 0, 2.6, 1.6], [17, 4, 2.6, 1.6]]); },
  pine(g) { sh(g, 24, 9); rr(g, -4, -14, 8, 16, 2, '#7a4f30'); for (const [y, w, c] of [[-10, 26, '#2f7d4e'], [-30, 21, '#3b915c'], [-50, 15, '#4aa56c']]) path(g, `M${-w} ${y}Q0 ${y + 9} ${w} ${y}L0 ${y - 32}Z`, c); circ(g, '#ffd34d', [[-10, -14, 2.6], [8, -12, 2.6], [-5, -34, 2.4], [9, -33, 2.4], [0, -52, 2.2]]); circ(g, '#ef4b4b', [[0, -18, 2.6], [-14, -9, 2.4], [3, -40, 2.4]]); path(g, 'M0 -92l2.6 6l6.4 .5l-5 4l1.6 6.4l-5.6 -3.6l-5.6 3.6l1.6 -6.4l-5 -4l6.4 -.5Z', '#ffd34d'); },
  bamboo(g) { sh(g, 20, 8); for (const [x, y, h, r] of [[-11, -1, 58, -.07], [9, -3, 64, .06], [-1, 1, 74, 0], [15, 1, 46, .12], [-17, 2, 42, -.14]]) { g.save(); g.translate(x, y); g.rotate(r); rr(g, -2.2, -h, 4.4, h, 2, '#8fc95a'); for (let k = 10; k < h; k += 12) path(g, `M-2.4 ${-k}l4.8 0`, 0, '#6aa53c', 1.6); leaf(g, 0, -h + 6, 15, 3.4, .9, '#5fae48'); leaf(g, 0, -h + 4, 15, 3.4, -.9, '#74c45e'); leaf(g, 0, -h + 18, 13, 3, 1.2, '#74c45e'); leaf(g, 0, -h, 13, 3, 0, '#5fae48'); g.restore(); } },
  table(g) { sh(g, 28, 10); rr(g, -1.5, -62, 3, 62, 1, '#8a5a38'); ell(g, 0, -16, 22, 9, '#c98b4e'); ell(g, 0, -19, 22, 9, '#f3d9b0'); ell(g, -9, -21, 4, 2.4, '#fff'); rr(g, 6, -29, 5, 8, 2, '#8fd0ee'); for (const x of [-26, 26]) { ell(g, x, -4, 8, 4, '#a8713f'); ell(g, x, -8, 8, 4, '#e8b174'); } const cs = ['#ef6f5e', '#fff6e0', '#ef6f5e', '#fff6e0', '#ef6f5e']; cs.forEach((c, i) => path(g, `M0 -74Q${-28 + i * 11} -68 ${-32 + i * 12.8} -50Q${-25.6 + i * 12.8} -44 ${-19.2 + i * 12.8} -50Q${-17 + i * 11} -68 0 -74Z`, c)); ell(g, 0, -75, 2.6, 2.6, '#8a5a38'); },
  tent(g) { sh(g, 34, 12); path(g, 'M-6 -46L30 -34L34 -4L8 6Z', '#e2894a'); path(g, 'M-6 -46L-32 -4L8 6Z', '#f7a95e'); path(g, 'M-6 -46L-17 -2L-2 3Z', '#6b4030'); path(g, 'M-6 -46L-2 3L5 5Z', '#ffd9a0'); path(g, 'M-6 -46L-6 -56', 0, '#8a5a38', 2); poly(g, '#5b9bd0', [-6, -56], [7, -52], [-6, -48]); path(g, 'M-32 -4l-6 5M34 -4l6 5', 0, '#8a5a38', 1.6); },
  grill(g) { sh(g, 18, 7); path(g, 'M-9 -14L-13 1M9 -14L13 1M0 -13L0 3', 0, '#4a4654', 3); path(g, 'M-17 -24Q-16 -10 0 -10Q16 -10 17 -24Z', '#e2574c'); ell(g, 0, -24, 17, 6, '#3f3b48'); path(g, 'M-12 -25l24 0M-9 -22l18 0M-9 -28l18 0', 0, '#8d99a6', 1.4); ell(g, -5, -26, 5, 3, '#a8623a'); ell(g, 6, -24, 5, 3, '#c98b4e'); path(g, 'M-3 -34q-4 -5 0 -9q4 -5 0 -9', 0, 'rgba(255,255,255,.75)', 2.4); },
  slide(g) { sh(g, 32, 10); path(g, 'M-20 2L-16 -44M-8 4L-6 -44M-19 -10l11 2M-18 -21l11 1M-17 -32l11 1', 0, '#5b9bd0', 3); path(g, 'M-17 -44L-4 -44Q8 -38 14 -20Q18 -4 32 -4L32 3Q12 4 6 -12Q0 -30 -6 -34L-17 -36Z', '#ffd34d'); path(g, 'M-4 -44Q8 -38 14 -20Q18 -4 32 -4', 0, '#f0a03e', 3); path(g, 'M-18 -44L-18 -56L-5 -56L-5 -44', 0, '#ef6f5e', 3); },
  bike(g) { sh(g, 26, 7); for (const x of [-15, 15]) { g.strokeStyle = '#4a4654'; g.lineWidth = 2.6; g.beginPath(); g.arc(x, -9, 9, 0, 7); g.stroke(); ell(g, x, -9, 1.8, 1.8, '#4a4654'); } path(g, 'M-15 -9L-6 -24L9 -24L0 -9L-15 -9M0 -9L-7 -27M9 -24L15 -9M9 -24L8 -31L14 -33', 0, '#ef6f7f', 2.8); rr(g, -12, -30, 11, 4, 2, '#7a4f30'); rr(g, 12, -32, 13, 10, 2, '#d9a55e'); circ(g, '#ff9fb0', [[15, -34, 3.4], [21, -34, 3.4, 3.4, '#ffd34d'], [18, -37, 3.4, 3.4, '#fff']]); },
  barrel(g) { sh(g, 24, 8); const b = (x, y) => { path(g, `M${x - 9} ${y}Q${x - 13} ${y - 12} ${x - 9} ${y - 24}L${x + 9} ${y - 24}Q${x + 13} ${y - 12} ${x + 9} ${y}Q${x} ${y + 5} ${x - 9} ${y}Z`, '#b5733f'); ell(g, x, y - 24, 9, 3.6, '#e0a868'); path(g, `M${x - 11} ${y - 7}q11 5 22 0M${x - 11} ${y - 17}q11 5 22 0`, 0, '#6b5648', 2); }; b(-9, -4); b(11, 0); circ(g, '#ef4b3f', [[7, -27, 4], [14, -27, 4], [11, -31, 4]]); },
  crate(g) { sh(g, 24, 8); for (const [x, y, f] of [[-12, -2, 'carrot'], [12, 1, 'cabbage'], [0, -21, 'tomato']]) { g.save(); g.translate(x, y - 11); g.scale(.6, .6); C[f](g); g.restore(); rr(g, x - 12, y - 15, 24, 16, 2, '#d99a5b'); path(g, `M${x - 11} ${y - 10}l22 0M${x - 11} ${y - 4}l22 0`, 0, '#a8713f', 1.6); } },
  toro(g) { sh(g, 14, 6); rr(g, -11, -5, 22, 7, 2, '#8d99a6'); rr(g, -4, -24, 8, 20, 2, '#a9b4bf'); rr(g, -11, -28, 22, 5, 2, '#8d99a6'); rr(g, -8, -42, 16, 15, 2, '#c3cad1'); rr(g, -5, -39, 10, 9, 1, '#ffdf7a'); path(g, 'M-18 -41Q-8 -46 0 -56Q8 -46 18 -41Q0 -36 -18 -41Z', '#8d99a6'); ell(g, 0, -57, 3, 3, '#a9b4bf'); },
  hoian(g) { for (const x of [-26, 26]) { ell(g, x, 1, 7, 3, 'rgba(50,60,20,.25)'); rr(g, x - 1.8, -50, 3.6, 51, 2, '#7a4f30'); } path(g, 'M-26 -48Q0 -40 26 -48', 0, '#5b4030', 1.6); [['#ef4b4b', -15, -36], ['#ffb93e', 0, -33], ['#5fb4e8', 15, -36]].forEach(([c, x, y]) => { ell(g, x, y + 4, 12, 13, 'rgba(255,225,120,.22)'); ell(g, x, y + 4, 8, 9, c); path(g, `M${x - 4} ${y - 4}q-3 8 0 16M${x + 4} ${y - 4}q3 8 0 16`, 0, 'rgba(255,255,255,.4)', 1.2); rr(g, x - 4, y - 7, 8, 3, 1, '#7a4f30'); path(g, `M${x} ${y + 13}l0 7`, 0, '#e2574c', 2); }); },
  torch(g) { sh(g, 9, 4); path(g, 'M-3 1L-1 -34L1 -34L3 1Z', '#8a5a38'); path(g, 'M-7 -40L7 -40L4 -30L-4 -30Z', '#6b4a34'); ell(g, 0, -47, 15, 15, 'rgba(255,190,80,.25)'); path(g, 'M0 -62Q9 -50 6 -42Q3 -38 0 -38Q-3 -38 -6 -42Q-9 -48 0 -62Z', '#ff8a3c'); path(g, 'M0 -53Q5 -46 3 -41Q-3 -38 -4 -44Q-3 -48 0 -53Z', '#ffe06b'); },
  gazebo(g) { sh(g, 46, 18); poly(g, '#b98a5c', [-46, -6], [0, 17], [46, -6], [46, -11], [0, 12], [-46, -11]); poly(g, '#ecd2a6', [-46, -11], [0, 12], [46, -11], [0, -34]); rr(g, -2.5, -78, 5, 46, 1, '#e9dcc4'); rr(g, -14, -22, 28, 6, 3, '#d99a5b'); rr(g, -12, -16, 3, 8, 1, '#a8713f'); rr(g, 9, -16, 3, 8, 1, '#a8713f'); for (const x of [-43, 39]) rr(g, x, -62, 5, 52, 1, '#fff6e6'); rr(g, -2.5, -44, 5, 56, 1, '#fff6e6'); path(g, 'M-41 -26L-2 -7M41 -26L2 -7', 0, '#fff6e6', 3); poly(g, '#d8566a', [-54, -58], [0, -31], [0, -100]); poly(g, '#c14458', [54, -58], [0, -31], [0, -100]); path(g, 'M-54 -58L0 -31L54 -58', 0, '#fff4dc', 3.4); path(g, 'M-27 -79L0 -65L27 -79', 0, 'rgba(255,255,255,.3)', 2); ell(g, 0, -102, 4.4, 4.4, '#ffd34d'); },
  pool(g) { path(g, 'M-28 -2Q-30 -14 -10 -14Q2 -18 16 -13Q32 -9 28 2Q22 12 2 10Q-24 12 -28 -2Z', '#e8d3a0'); path(g, 'M-23 -2Q-24 -10 -8 -10Q2 -14 14 -9Q26 -6 23 1Q18 8 2 7Q-19 8 -23 -2Z', '#79d3ea'); circ(g, '#a9b4bf', [[-27, 0, 6, 4], [-18, 9, 7, 4.4], [27, -2, 6, 4], [17, 9, 6, 4], [-14, -13, 6, 4]]); circ(g, '#5fb04e', [[-6, -2, 6, 3], [9, 3, 5, 2.6]]); ell(g, -5, -4, 3, 2.4, '#ffb3cf'); path(g, 'M4 -5q5 -4 9 0q-4 4 -9 0Zl-4 -3l0 6Z', '#ff9138'); },
  hen(g) { sh(g, 17, 6); rr(g, -14, -14, 28, 16, 2, '#a9b4bf'); rr(g, -16, -17, 32, 5, 2, '#c3cad1'); rr(g, -8, -9, 16, 6, 1, '#ffd34d'); g.save(); g.translate(0, -17); path(g, 'M-3 0L-3 -5M4 0L4 -5', 0, '#d99a1c', 2.4); ell(g, 10, -16, 5, 8, '#e8b12c', .6); ell(g, 1, -12, 12, 10, '#ffcf3f'); ell(g, -5, -21, 7.4, 8, '#ffcf3f'); circ(g, '#f0a51e', [[-8, -28, 2.6, 3], [-5, -30, 2.6, 3], [-2, -28, 2.6, 3]]); path(g, 'M-14 -20L-9 -22L-9 -18Z', '#f0a51e'); ell(g, -8, -22, 1.2, 1.6, '#6b4a10'); ell(g, 3, -13, 6, 4.6, '#e8b12c', .2); ell(g, -2, -16, 3, 2, '#fff0b0'); g.restore(); },
  scope(g) { sh(g, 17, 6); path(g, 'M0 -26L-13 1M0 -26L13 1M0 -26L1 4', 0, '#8a5a38', 3); g.save(); g.translate(0, -29); g.rotate(-.55); rr(g, -20, -5, 26, 10, 3, '#5b6fb0'); rr(g, 4, -7, 17, 14, 3, '#7488cc'); rr(g, -24, -3.4, 6, 7, 2, '#ffd34d'); rr(g, 19, -8, 4, 16, 1, '#ffd34d'); g.restore(); },
  balloon(g) { sh(g, 20, 8); path(g, 'M-14 -44L-8 -17M14 -44L8 -17M-5 -42L-3 -17M5 -42L3 -17', 0, '#8a5a38', 1.4); rr(g, -10, -18, 20, 15, 3, '#c98b4e'); path(g, 'M-10 -12l20 0M-10 -7l20 0', 0, '#a8713f', 1.4); ell(g, 0, -72, 33, 34, '#ff8fa8'); path(g, 'M-14 -44Q-34 -72 0 -106Q-14 -74 -5 -40Z', '#fff1d6'); path(g, 'M14 -44Q34 -72 0 -106Q14 -74 5 -40Z', '#fff1d6'); path(g, 'M-14 -45L14 -45L10 -39L-10 -39Z', '#e2697f'); ell(g, -16, -86, 5, 9, 'rgba(255,255,255,.4)', .5); },
  bunting(g) { for (const x of [-30, 30]) { ell(g, x, 1, 6, 3, 'rgba(50,60,20,.25)'); rr(g, x - 1.6, -46, 3.2, 47, 1.6, '#fff4dc'); ell(g, x, -47, 3, 3, '#ffd34d'); } path(g, 'M-30 -43Q0 -28 30 -43', 0, '#8a6a4a', 1.4); ['#ef6f7f', '#ffd34d', '#6cc3e8', '#8fd06a', '#c58bea', '#ff9f4a'].forEach((c, i) => { const t = (i + .75) / 6.5, x = -30 + 60 * t, y = -43 + 30 * t * (1 - t); poly(g, c, [x - 4.4, y], [x + 4.4, y], [x, y + 11]); }); },
  kennel(g) { sh(g, 24, 9); path(g, 'M-20 -2L-20 -22L4 -34L4 6Z', '#f0c98a'); path(g, 'M4 6L4 -24L22 -16L22 -4Z', '#d9a866'); path(g, 'M-15 1L-15 -13Q-9 -22 -3 -11L-3 5Z', '#6b4030'); path(g, 'M-24 -20L-6 -42L16 -36L4 -20Z', '#5b9bd0'); path(g, 'M16 -36L27 -14L5 -20Z', '#4a84b6'); path(g, 'M-24 -20L-6 -42', 0, '#fff4dc', 3); ell(g, -9, -26, 3, 2.6, '#fff4dc'); },
  wheel(g) { sh(g, 26, 8); rr(g, 16, -16, 3, 16, 1, '#8a5a38'); path(g, 'M-20 -22L22 -20L15 -4L-12 -4Z', '#5fae58'); path(g, 'M14 -18L31 -24', 0, '#8a5a38', 3.4); circ(g, '#4a9f43', [[-12, -25, 7, 5], [0, -27, 8, 6], [12, -24, 7, 5]]); circ(g, '#ff9fb0', [[-13, -29, 4], [-3, -33, 4, 4, '#ffd34d'], [7, -30, 4, 4, '#fff'], [14, -27, 3.6, 3.6, '#c58bea']]); ell(g, -11, -3, 7, 7, '#4a4654'); ell(g, -11, -3, 3, 3, '#c3cad1'); },
};
const BLADES = {
  mill(g) { for (let i = 0; i < 4; i++) { g.rotate(Math.PI / 2); rr(g, 1, -29, 9, 25, 2, '#fffdf6'); path(g, 'M0 0L0 -30', 0, '#b98349', 2.4); path(g, 'M1 -12L10 -12M1 -20L10 -20', 0, '#e0c79c', 1.2); } ell(g, 0, 0, 3.4, 3.4, '#b98349'); },
  pin(g) { ['#ff7f9d', '#ffd34d', '#79d3ea', '#86d169', '#c58bea', '#ff9138'].forEach((c, i) => { g.save(); g.rotate(i * Math.PI / 3); path(g, 'M0 0Q-10 -8 0 -19Q3 -10 0 0Z', c); g.restore(); }); ell(g, 0, 0, 3, 3, '#fffdf6'); },
};
const HUB = { mill: [0, -44], pin: [0, -38] };
// where a lamp shines at night, and how far
const GLOW = { lamp: [[0, -52, 46]], light: [[0, -30, 46]], toro: [[0, -35, 40]], hoian: [[-14, -33, 30], [14, -33, 30]], torch: [[0, -47, 42]], fire: [[0, -14, 60]], pumpk: [[0, -8, 30]], pine: [[0, -34, 36]], gazebo: [[0, -44, 46]] };
const ZOOM = { mill: 1.5, house2: 1.25, fountain: 1.1, arch: 1.12 };
const TALL = new Set(['mill', 'house2', 'gazebo', 'balloon', 'cherry', 'maple', 'pine', 'bamboo', 'table', 'arch']);

// ---------------------------------------------------------------- fences: a post in the middle, an arm to every neighbour
// arm(g, ux, uy): from 0,0 to ux * 16, uy * 8 (half a tile)
const slats = (g, ux, uy, n, fn) => { for (let i = 0; i < n; i++) { const t = (i + .5) / n; fn(ux * 16 * t, uy * 8 * t, i); } };
const beam = (g, ux, uy, z, w, c) => path(g, `M0 ${-z}L${ux * 16} ${uy * 8 - z}`, 0, c, w);
const wall = (g, ux, uy, h, c, top, t = 3) => { poly(g, c, [0, t], [ux * 16, uy * 8 + t], [ux * 16, uy * 8 - h], [0, -h]); poly(g, top, [0, -h], [ux * 16, uy * 8 - h], [ux * 16, uy * 8 - h - t * 1.6], [0, -h - t * 1.6]); };
const FENCE = {
  picket: { arm(g, x, y) { beam(g, x, y, 6, 2.6, '#e6d6bb'); beam(g, x, y, 13, 2.6, '#e6d6bb'); slats(g, x, y, 2, (a, b) => path(g, `M${a - 2.6} ${b + 1}l0 -18l2.6 -4l2.6 4l0 18Z`, '#fffdf6', '#dcc9a4', .8)); }, post(g) { path(g, 'M-3 2l0 -22l3 -4l3 4l0 22Z', '#fffdf6', '#dcc9a4', .8); } },
  rail: { arm(g, x, y) { beam(g, x, y, 6, 3.4, '#a8713f'); beam(g, x, y, 14, 3.4, '#c08a54'); }, post(g) { rr(g, -3, -20, 6, 22, 2, '#8a5a38'); ell(g, 0, -20, 3, 1.8, '#d9a55e'); } },
  bam: { arm(g, x, y) { slats(g, x, y, 3, (a, b, i) => { rr(g, a - 2.2, b - 21 - (i % 2) * 3, 4.4, 23 + (i % 2) * 3, 2, i & 1 ? '#a9cf62' : '#97bf50'); }); beam(g, x, y, 7, 1.8, '#7a5a30'); beam(g, x, y, 15, 1.8, '#7a5a30'); }, post(g) { rr(g, -2.8, -25, 5.6, 27, 2.6, '#86ae42'); } },
  hedge: { arm(g, x, y) { wall(g, x, y, 14, '#4a9740', '#67b858', 4); slats(g, x, y, 3, (a, b, i) => { ell(g, a, b - 16, 5, 4, i & 1 ? '#7cc866' : '#67b858'); ell(g, a + 1, b - 6, 1.6, 1.4, '#6fb95c'); }); }, post(g) { ell(g, 0, -8, 7.5, 10, '#4a9740'); ell(g, 0, -15, 7.5, 5.5, '#74c45e'); } },
  bloom: { arm(g, x, y) { wall(g, x, y, 10, '#4f9f45', '#74c45e', 4); slats(g, x, y, 3, (a, b, i) => { ell(g, a, b - 13, 3.8, 3.4, ['#ff7f9d', '#ffd34d', '#c58bea'][i]); ell(g, a, b - 13, 1.4, 1.2, '#fff'); ell(g, a - 1, b - 5, 2.4, 2, ['#fff', '#ff9fb0', '#ffd34d'][i]); }); }, post(g) { ell(g, 0, -6, 7, 8, '#4f9f45'); ell(g, 0, -13, 5, 4.4, '#ff7f9d'); ell(g, 0, -13, 1.8, 1.6, '#ffe06b'); } },
  stone: { arm(g, x, y) { wall(g, x, y, 11, '#98a3ae', '#c7ced4', 4); slats(g, x, y, 2, (a, b, i) => { ell(g, a, b - 4, 4.4, 3, i & 1 ? '#aeb8c1' : '#87929d'); ell(g, a - 3, b - 9 + i, 3.4, 2.2, '#b8c1c9'); }); }, post(g) { rr(g, -5.5, -16, 11, 19, 3, '#8a95a0'); ell(g, 0, -16, 6, 3.4, '#c7ced4'); } },
  brick: { arm(g, x, y) { wall(g, x, y, 14, '#c8674b', '#e8d3b0', 4); for (const z of [2, 6, 10]) beam(g, x, y, z, 1, 'rgba(255,235,210,.55)'); }, post(g) { rr(g, -5, -21, 10, 24, 1, '#b4573d'); rr(g, -6.5, -24, 13, 4, 1, '#f0dfc0'); ell(g, 0, -27, 3.6, 3.6, '#ffdf7a'); } },
  iron: { arm(g, x, y) { beam(g, x, y, 4, 1.8, '#4a4654'); beam(g, x, y, 17, 1.8, '#4a4654'); slats(g, x, y, 3, (a, b) => { path(g, `M${a} ${b}l0 -22`, 0, '#4a4654', 1.6); ell(g, a, b - 23, 1.8, 2.6, '#ffd34d'); }); }, post(g) { rr(g, -2.4, -25, 4.8, 27, 1, '#3f3b48'); ell(g, 0, -27, 3.4, 3.4, '#ffd34d'); } },
  candy: { arm(g, x, y) { beam(g, x, y, 7, 3.6, '#fff'); beam(g, x, y, 14, 3.6, '#ff9fb0'); slats(g, x, y, 2, (a, b, i) => ell(g, a, b - 10, 3.4, 3.4, ['#8fd0ee', '#ffe06b'][i])); }, post(g) { path(g, 'M0 2L0 -20Q0 -28 6 -26', 0, '#fff', 5); for (const y of [-2, -9, -16]) path(g, `M-2 ${y}l4 -3`, 0, '#ef4b5f', 2.4); } },
  gate: { arm(g, x, y) { beam(g, x, y, 5, 2.4, '#e6d6bb'); }, post() {} },
};
const DIR = [[1, 1], [-1, -1], [-1, 1], [1, -1]]; // +x, -x, +y, -y on the screen
function fencePic(g, id, mask) {
  const f = FENCE[id];
  if (id === 'gate') {
    const s = mask & 12 && !(mask & 3) ? -1 : 1; // runs along y: the mirror picture
    g.scale(s, 1);
    for (const [x, y] of [[-15, -7.5], [15, 7.5]]) { rr(g, x - 3, y - 30, 6, 32, 2, '#fffdf6'); ell(g, x, y - 32, 4, 4, '#ff7f9d'); }
    path(g, 'M-15 -34Q-2 -50 15 -20', 0, '#5fae58', 6); circ(g, '#ff9fb0', [[-9, -39, 3], [0, -39, 3, 3, '#fff'], [8, -32, 3, 3, '#ffd34d']]);
    path(g, 'M-15 -8L-24 1L-24 -15L-15 -24ZM15 7L6 16L6 0L15 -9Z', '#ffe9c4', '#d9b98a', 1.4);
    return;
  }
  const m = mask || 3;
  for (const i of [1, 3]) if (m & (1 << i)) f.arm(g, ...DIR[i]);
  f.post(g);
  for (const i of [0, 2]) if (m & (1 << i)) f.arm(g, ...DIR[i]);
}

// ---------------------------------------------------------------- paths: one whole tile, flat on the ground
const dia = (g, c, s = 1, y = 0) => poly(g, c, [0, -16 * s + y], [32 * s, y], [0, 16 * s + y], [-32 * s, y]);
const on = (a, b) => [(a - b) * 32, (a + b) * 16]; // -0.5 .. 0.5 inside the tile
const slab = (g, a, b, w, d, c) => poly(g, c, on(a, b), on(a + w, b), on(a + w, b + d), on(a, b + d));
const PATH = {
  pebble(g) { dia(g, '#c9b48c', 1.02); [[-.3, -.3, 8], [.05, -.33, 7], [.33, -.25, 6], [-.33, .05, 7], [0, 0, 9], [.33, .08, 8], [-.25, .33, 7], [.08, .35, 8], [.36, .36, 5]].forEach(([a, b, r], i) => { const p = on(a, b); ell(g, p[0], p[1] + 1, r, r * .56, '#a29070'); ell(g, p[0], p[1], r, r * .56, ['#e6e2d8', '#cfd3d6', '#dcd2bd'][i % 3]); }); },
  tile(g) { dia(g, '#b9c2c9', 1.02); for (const a of [-.48, .02]) for (const b of [-.48, .02]) slab(g, a, b, .46, .46, (a < 0) === (b < 0) ? '#e4e8eb' : '#d3dadf'); },
  redbrick(g) { dia(g, '#e6cfae', 1.02); for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const o = i & 1 ? -.25 : 0; for (const k of [0, 1]) { const a = Math.max(-.48, -.48 + j * .5 + o + k * (i & 1 && j ? .5 : 9)), e = Math.min(.48, -.02 + j * .5 + o + k * (i & 1 && j ? .5 : 9)); if (e > a) slab(g, a, -.48 + i * .245, e - a, .21, (i + j) & 1 ? '#cf7356' : '#bf6146'); } } },
  plank(g) { dia(g, '#8a5a38', 1.02); for (let i = 0; i < 4; i++) slab(g, -.5, -.48 + i * .247, 1, .215, i & 1 ? '#d9a26a' : '#c98f56'); },
  sand(g) { dia(g, '#ecd7a2', 1.04); [[-.2, .1], [.2, -.25], [.3, .25], [-.32, -.28], [.02, .36]].forEach(([a, b]) => { const p = on(a, b); ell(g, ...p, 2.4, 1.3, '#d4b878'); }); },
  petals(g) { [[-.3, -.3], [0, -.32], [.3, -.28], [-.34, 0], [0, 0], [.32, .04], [-.28, .3], [.04, .32], [.33, .33], [-.16, -.14], [.17, .16], [.18, -.15], [-.15, .16]].forEach(([a, b], i) => { const p = on(a, b), c = ['#ff9fb0', '#fff', '#ffd34d', '#c58bea'][i % 4]; ell(g, p[0] + 2, p[1] + 1, 5, 2.6, 'rgba(70,140,50,.45)'); for (let k = 0; k < 5; k++) ell(g, p[0] + Math.cos(k * 1.257) * 3, p[1] - 2 + Math.sin(k * 1.257) * 2.2, 2.1, 1.7, c); ell(g, p[0], p[1] - 2, 1.5, 1.2, '#f7a62e'); }); },
  checker(g) { dia(g, '#fff6f0', 1.02); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) & 1) slab(g, -.5 + i / 4, -.5 + j / 4, .25, .25, '#ffb3c4'); },
};

// ---------------------------------------------------------------- houses. All share the front corner, so doors and paths stay put
const X1 = 1.9, Y1 = 9.8;
const CREAM = ['#fff0cf', '#f0d6a4'];
let LAMPS = null, SNOW = false; // while a house is painted: its windows are noted down, roofs get their snow
const dot = (g, u, v) => g.getImageData(Math.round(u + 3 * LAMPS.m.a), Math.round(v), 1, 1).data.join();
const lit = (g, x, y) => { if (LAMPS) { const m = g.getTransform(), q = LAMPS.m; const u = m.a * x + m.c * y + m.e, v = m.b * x + m.d * y + m.f; LAMPS.push([(u - q.e) / q.a, (v - q.f) / q.d, u, v, dot(g, u, v)]); } };
const pane = (g, x, y, w, h) => { win(g, x, y, w, h); lit(g, x + w / 2, y + h / 2); };
const flowers = (g, x, y, n) => { rr(g, x, y, n * 6.6 + 2, 6, 3, '#b5733f'); for (let i = 0; i < n; i++) ell(g, x + 4 + i * 6.6, y - 2, 3.4, 3.4, ['#ff7f9d', '#ffd34d'][i & 1]); };
const door = (g, x, w, h, c) => { rr(g, x - 2, -h - 2, w + 4, h + 2, [w / 2, w / 2, 0, 0], '#fff6df'); rr(g, x, -h, w, h, [w / 2, w / 2, 0, 0], c); ell(g, x + w - 5, -h * .45, 1.8, 1.8, '#ffd34d'); };
const shade = (g, x, y, w, d) => poly(g, 'rgba(40,80,30,.22)', P(x - .1, y + d + .5), P(x + w + .5, y + d + .5), P(x + w + .5, y), P(x, y));
function body(g, x, y, w, d, z, h, c, left, right) {
  box(g, x, y, w, d, z, h, c[2] || c[0], c[0], c[1]);
  if (left) face(g, P(x, y + d, z), 0, left);
  if (right) face(g, P(x + w, y + d, z), 1, right);
}
function gable(g, x, y, w, d, z, r, roof, c, trim = '#fff', o = .18) {
  poly(g, c[1], P(x + w, y + d, z), P(x + w, y, z), P(x + w, y + d / 2, z + r));
  const back = [P(x - o, y - o, z - 6), P(x + w + o, y - o, z - 6), P(x + w + o, y + d / 2, z + r + 3), P(x - o, y + d / 2, z + r + 3)];
  poly(g, SNOW ? '#dcebf1' : roof[1], ...back);
  const at = (u, t) => P(x - o + (w + 2 * o) * u, y + d + o - (d / 2 + o) * t, z - 8 + (r + 12) * t);
  poly(g, roof[0], at(0, 0), at(1, 0), at(1, 1), at(0, 1));
  g.strokeStyle = 'rgba(255,255,255,.22)'; g.lineWidth = 2;
  for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(...at(0, i / 4)); g.lineTo(...at(1, i / 4)); g.stroke(); }
  if (SNOW) { const q = [at(0, 1), at(1, 1)]; for (let i = 8; i >= 0; i--) q.push(at(i / 8, .3 + (i % 2) * .1)); poly(g, '#f7fbfd', ...q); }
  g.strokeStyle = trim; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(...at(1, 0)); g.lineTo(...at(1, 1)); g.lineTo(...P(x + w + o, y - o, z - 6)); g.stroke();
  return at;
}
function hip(g, x, y, w, d, z, r, roof, o = .22) {
  const a = P(x - o, y + d + o, z - 4), b = P(x + w + o, y + d + o, z - 4), c = P(x + w + o, y - o, z - 4), f = P(x - o, y - o, z - 4);
  const k = Math.min(w, d) / 2, t1 = P(x + k, y + k + (d - 2 * k) / 2, z + r), t2 = P(x + w - k, y + d - k - (d - 2 * k) / 2, z + r);
  poly(g, SNOW ? '#dcebf1' : roof[1], f, c, t2, t1);
  poly(g, roof[0], a, b, t2, t1); poly(g, roof[1], b, c, t2);
  const mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 2;
  for (const t of [.3, .6]) { g.beginPath(); g.moveTo(...mix(a, t1, t)); g.lineTo(...mix(b, t2, t)); g.lineTo(...mix(c, t2, t)); g.stroke(); }
  if (SNOW) { poly(g, '#f7fbfd', mix(a, t1, .45), mix(b, t2, .5), t2, t1); poly(g, '#e2eef4', mix(b, t2, .5), mix(c, t2, .45), t2); }
  path(g, `M${a}L${b}L${c}`, 0, '#fff', 3.4);
}
const slabTop = (g, x, y, w, d, z, h, c) => box(g, x, y, w, d, z, h, SNOW ? '#f7fbfd' : c[0], c[1], c[2]);
const rails = (g, x, y, w, d, z, c = '#fff') => { // a balcony on the front-left side
  for (const h of [2, 11]) path(g, `M${P(x, y + d, z + h)}L${P(x + w, y + d, z + h)}L${P(x + w, y, z + h)}`, 0, c, 2);
  for (let i = 0; i <= w * 4; i++) path(g, `M${P(x + Math.min(w, i / 4), y + d, z)}L${P(x + Math.min(w, i / 4), y + d, z + 11)}`, 0, c, 1.4);
};
const small = (g, roof, c, trim, ac, extra) => {
  const x = X1 - 2.8, y = Y1 - 2.5;
  shade(g, x, y, 2.8, 2.5);
  body(g, x, y, 2.8, 2.5, 0, 42, c, f => { if (extra) extra(f, 0); door(f, 50, 21, 34, ac); pane(f, 16, -32, 18, 16); }, f => { if (extra) extra(f, 1); pane(f, 30, -33, 20, 18); flowers(f, 26, -13, 4); });
  return gable(g, x, y, 2.8, 2.5, 42, 38, roof, c, trim);
};
const bulbs = (g, at) => { for (let i = 0; i <= 8; i++) { const p = at(i / 8, 0); ell(g, p[0], p[1] + 5, 6, 6, 'rgba(255,230,130,.28)'); ell(g, p[0], p[1] + 5, 3, 3.6, ['#ffe06b', '#ef4b4b', '#5fbf5a', '#8fd0ee'][i % 4]); } lit(g, ...at(.25, 0)); lit(g, ...at(.75, 0)); };
const HOUSE = {
  cottage(g, r) { small(g, r, CREAM, '#fff', '#b5733f'); },
  candy(g, r) { const at = small(g, r, ['#ffe0e6', '#f7c0cc'], '#fff', '#ff7f9d'); for (let i = 0; i < 14; i++) { const p = at((i * .37 + .05) % 1, .1 + ((i * .61) % .5)); path(g, `M${p[0]} ${p[1]}l5 2`, 0, ['#fff', '#ffe06b', '#8fd0ee'][i % 3], 3); } },
  mush(g, r) { const at = small(g, r, ['#fff6e6', '#ecdcbf'], '#fff', '#c98b4e'); [[.15, .3, 7], [.42, .55, 9], [.7, .25, 8], [.88, .6, 6], [.32, .12, 5]].forEach(([u, v, s]) => ell(g, ...at(u, v), s, s * .75, '#fff6e6', .3)); },
  grass(g, r) { const at = small(g, r, ['#d9b98c', '#bd9a6c'], '#e8f5c8', '#5f9f4a'); for (let i = 0; i < 16; i++) ell(g, ...at((i * .37) % 1, .06 + ((i * .61) % .6)), 3, 2.4, ['#fff', '#ffe06b', '#ffb3cf'][i % 3]); },
  pumpkin(g, r) { const at = small(g, r, ['#ffb765', '#f2973f'], '#ffe06b', '#5a9e4a'); bulbs(g, at); const p = P(X1 - .3, Y1 + .35); g.save(); g.translate(...p); g.scale(.8, .8); D.pumpk(g); g.restore(); },
  log(g, r) { const at = small(g, r, ['#c98b5a', '#a96e42'], '#ef6f5e', '#c23f3a', (f, right) => { f.fillStyle = 'rgba(90,50,20,.24)'; for (let i = 8; i < 42; i += 8) f.fillRect(1, -i, right ? 78 : 88, 1.6); }); bulbs(g, at); },
  stilt(g, r) {
    const x = X1 - 3.2, y = Y1 - 2.6, c = ['#d9a86a', '#b98549'];
    shade(g, x, y, 3.2, 2.6);
    for (const [a, b] of [[.1, .1], [1.5, .1], [2.9, .1], [.1, 1.2], [2.9, 1.2], [.1, 2.35], [1.5, 2.35], [2.9, 2.35]]) box(g, x + a, y + b, .18, .18, 0, 26, '#8a5a38', '#8a5a38', '#6b4428');
    box(g, x - .1, y - .1, 3.4, 2.8, 24, 5, '#c08a54', '#a8713f', '#8a5a38');
    body(g, x + .2, y + .1, 2.9, 2.1, 29, 32, c, f => { f.fillStyle = 'rgba(90,50,20,.2)'; for (let i = 7; i < 92; i += 8) f.fillRect(i, -32, 1.4, 32); door(f, 40, 17, 27, '#7a4f30'); pane(f, 12, -25, 15, 13); pane(f, 69, -25, 15, 13); }, f => { f.fillStyle = 'rgba(70,40,15,.2)'; for (let i = 7; i < 66; i += 8) f.fillRect(i, -32, 1.4, 32); pane(f, 24, -26, 17, 14); });
    rails(g, x - .1, y - .1, 3.4, 2.8, 29, '#e0b070');
    gable(g, x + .2, y + .1, 2.9, 2.1, 61, 44, r, c, '#fff4dc', .34);
    const a = P(x + 1.5, y + 2.7, 26), b = P(x + 1.5, y + 3.5, 0);
    for (const s of [-7, 7]) path(g, `M${a[0] + s} ${a[1] + s / 2}L${b[0] + s} ${b[1] + s / 2}`, 0, '#8a5a38', 3);
    for (let i = 0; i < 5; i++) { const t = i / 4.5, q = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; path(g, `M${q[0] - 7} ${q[1] - 3.5}L${q[0] + 7} ${q[1] + 3.5}`, 0, '#d9a55e', 3); }
  },
  tiled(g, r) {
    const x = X1 - 4.4, y = Y1 - 2.4, c = ['#fbe6b4', '#e8c884'];
    shade(g, x, y, 4.4, 2.4);
    box(g, x - .15, y - .1, 4.7, 2.75, 0, 6, '#d8c9ae', '#c9b797', '#b5a382');
    body(g, x, y, 4.4, 2.4, 6, 34, c, f => { for (const a of [14, 57, 100]) { rr(f, a, -28, 26, 28, 1, '#7a4a2c'); path(f, `M${a + 13} -28l0 28`, 0, '#c08a54', 1.6); for (const k of [3, 16]) rr(f, a + k, -25, 7, 11, 1, '#f3cf8a'); lit(f, a + 13, -18); } }, f => { pane(f, 28, -25, 20, 15); });
    for (let i = 0; i < 5; i++) { const q = P(x + .06 + i * 1.07, y + 2.55, 6); rr(g, q[0] - 2.4, q[1] - 34, 4.8, 34, 1, '#8a5230'); }
    const at = gable(g, x, y, 4.4, 2.4, 42, 34, r, c, '#fff4dc', .32);
    for (let i = 1; i < 16; i++) path(g, `M${at(i / 16, 0)}L${at(i / 16, SNOW ? .34 : 1)}`, 0, 'rgba(90,20,10,.16)', 1.6);
    path(g, `M${at(0, 1)}q-3 -10 -9 -12M${at(1, 1)}q3 -9 10 -10`, 0, r[1], 4);
  },
  floor2(g, r) {
    const x = X1 - 3, y = Y1 - 2.6, c = ['#fff3dc', '#efd9b4'], up = ['#cfe6f4', '#aecfe4'];
    shade(g, x, y, 3, 2.6);
    body(g, x, y, 3, 2.6, 0, 42, c, f => { door(f, 58, 21, 33, '#e07a4a'); pane(f, 14, -33, 30, 18); }, f => { pane(f, 14, -32, 20, 18); pane(f, 48, -32, 20, 18); flowers(f, 12, -12, 3); });
    slabTop(g, x - .12, y - .12, 3.24, 2.84, 42, 5, ['#fff', '#fff', '#e2d6c0']);
    body(g, x, y, 3, 2.3, 47, 38, up, f => { pane(f, 14, -29, 18, 18); rr(f, 48, -31, 26, 31, 2, '#fff6df'); pane(f, 51, -28, 20, 26); }, f => { pane(f, 27, -30, 20, 18); flowers(f, 23, -10, 4); });
    rails(g, x - .06, y + 2, 3.12, .68, 47);
    gable(g, x, y, 3, 2.3, 85, 34, r, up, '#fff');
  },
  floor3(g, r) {
    const x = X1 - 3, y = Y1 - 2.6, c = [['#ffe9c9', '#ecd0a2'], ['#ffd9c4', '#eeb99c'], ['#fff3dc', '#efd9b4']];
    shade(g, x, y, 3, 2.6);
    body(g, x, y, 3, 2.6, 0, 40, c[0], f => { door(f, 60, 21, 32, '#4f86b8'); rr(f, 10, -32, 40, 32, 2, '#fff6df'); pane(f, 13, -29, 34, 26); poly(f, '#ef6f5e', [6, -38], [54, -38], [58, -28], [2, -28]); for (const a of [12, 28, 44]) poly(f, '#fff6e0', [a, -38], [a + 8, -38], [a + 9, -28], [a - 1, -28]); }, f => { pane(f, 12, -31, 22, 18); pane(f, 48, -31, 22, 18); });
    for (const i of [1, 2]) {
      const z = i * 42, d = 2.6 - i * .22;
      slabTop(g, x - .1, y - .1, 3.2, d + .4, z - 2, 4, ['#fff', '#fff', '#e2d6c0']);
      body(g, x, y, 3, d, z + 2, 38, c[i], f => { rr(f, 11, -31, 26, 31, 2, '#fff6df'); pane(f, 14, -28, 20, 25); pane(f, 58, -29, 22, 18); flowers(f, 55, -9, 4); }, f => { pane(f, 26, -29, 22, 18); });
      rails(g, x - .06, y + d - .1, 3.12, .4, z + 2, i & 1 ? '#fff' : '#f0a07a');
    }
    gable(g, x, y, 3, 2.16, 124, 30, r, c[2], '#fff');
    const q = P(x + .7, y + .6, 150); rr(g, q[0] - 6, q[1] - 14, 12, 24, 1, '#c8674b'); rr(g, q[0] - 8, q[1] - 17, 16, 5, 1, '#e8d3b0');
  },
  villa(g, r) {
    const c = ['#fffaf0', '#e9dcc6'], y = Y1 - 3.2;
    shade(g, X1 - 4.7, y, 4.7, 3.2);
    // the wing with the garage
    body(g, X1 - 4.7, y + .7, 1.8, 2.3, 0, 38, c, f => { rr(f, 8, -30, 40, 30, 2, '#cdd6dc'); for (const k of [-23, -16, -9]) path(f, `M9 ${k}l38 0`, 0, '#a9b4bf', 1.4); });
    hip(g, X1 - 4.7, y + .7, 1.8, 2.3, 38, 24, r);
    // the main house, two floors
    const x = X1 - 3;
    body(g, x, y, 3, 3, 0, 44, c, f => { pane(f, 8, -36, 17, 28); pane(f, 70, -36, 17, 28); rr(f, 33, -40, 30, 40, 2, '#fff'); door(f, 36, 24, 36, '#8a5230'); }, f => { pane(f, 12, -36, 20, 24); pane(f, 40, -36, 20, 24); pane(f, 68, -36, 20, 24); });
    slabTop(g, x - .1, y - .1, 3.2, 3.2, 44, 5, ['#fff', '#fff', '#dccfb8']);
    body(g, x, y, 3, 3, 49, 40, c, f => { pane(f, 8, -31, 17, 20); rr(f, 34, -34, 28, 34, 2, '#fff'); pane(f, 37, -31, 22, 28); pane(f, 70, -31, 17, 20); }, f => { for (const a of [12, 40, 68]) pane(f, a, -31, 20, 20); });
    hip(g, x, y, 3, 3, 89, 40, r);
    // the porch: columns and a balcony over the door
    slabTop(g, x + .8, y + 3, 1.4, .75, 44, 5, ['#fff', '#fff', '#dccfb8']);
    rails(g, x + .8, y + 3, 1.4, .75, 49);
    for (const a of [.9, 2.1]) { const q = P(x + a, y + 3.62); rr(g, q[0] - 3.5, q[1] - 44, 7, 44, 1, '#fff'); rr(g, q[0] + 1, q[1] - 44, 2.5, 44, 1, '#e2d6c0'); rr(g, q[0] - 5, q[1] - 4, 10, 5, 1, '#fff'); }
    for (const a of [.35, 2.7]) { const q = P(x + a, y + 3.45); g.save(); g.translate(...q); g.scale(.62, .62); D.ball(g); g.restore(); }
  },
  modern(g, r) {
    const w = ['#fbfcfd', '#dfe6ea'], y = Y1 - 3, k = ['#d9a26a', '#b98049'];
    shade(g, X1 - 4.6, y, 4.6, 3);
    body(g, X1 - 4.6, y + .5, 2, 2.4, 0, 40, k, f => { f.fillStyle = 'rgba(90,50,20,.22)'; for (let i = 6; i < 64; i += 7) f.fillRect(i, -40, 1.4, 40); pane(f, 14, -31, 34, 20); });
    slabTop(g, X1 - 4.75, y + .4, 2.3, 2.65, 40, 5, ['#eef2f4', '#fff', '#d3dce1']);
    rails(g, X1 - 4.7, y + .5, 2, 2.45, 45, '#b7c6cf');
    const x = X1 - 2.7;
    const glass = (f, a, b, u, v) => { rr(f, a - 2, b - 2, u + 4, v + 4, 1, '#4a5560'); rr(f, a, b, u, v, 1, '#9fdcf2'); poly(f, 'rgba(255,255,255,.45)', [a + u * .2, b], [a + u * .45, b], [a + u * .2, b + v], [a, b + v]); path(f, `M${a + u / 2} ${b}l0 ${v}`, 0, '#4a5560', 1.6); lit(f, a + u / 2, b + v / 2); };
    body(g, x, y, 2.7, 2.7, 0, 42, w, f => { glass(f, 8, -36, 40, 34); rr(f, 56, -35, 20, 35, 1, r[0]); rr(f, 60, -20, 2.4, 8, 1, '#fff'); }, f => { glass(f, 12, -32, 58, 20); });
    slabTop(g, x - .7, y - .15, 3.55, 3.1, 42, 6, ['#eef2f4', '#fff', '#d3dce1']);
    body(g, x - .6, y, 3.3, 2.75, 48, 40, w, f => { glass(f, 34, -34, 62, 28); rr(f, 6, -40, 18, 40, 0, r[0]); }, f => { glass(f, 14, -32, 26, 24); rr(f, 52, -40, 14, 40, 0, r[1]); });
    slabTop(g, x - .75, y - .15, 3.6, 3.05, 88, 6, ['#eef2f4', '#fff', '#d3dce1']);
    for (const [a, b] of [[.1, .5], [1, .5], [1.9, .5]]) { const q = P(x + a, y + b + .5, 97); poly(g, '#4a6fa5', [q[0] - 14, q[1] - 2], [q[0] + 4, q[1] + 7], [q[0] + 12, q[1] - 5], [q[0] - 6, q[1] - 14]); path(g, `M${q[0] - 5} ${q[1] + 2.5}l8 -12M${q[0] - 10} ${q[1] - 8}l18 9`, 0, '#9fc0e8', 1.2); }
  },
  castle(g, r) {
    const c = ['#e6e3ee', '#c5c0d4'], x = X1 - 3.7, y = Y1 - 3.3;
    shade(g, x - .5, y, 4.2, 3.3);
    const tower = (a, b, h, s) => {
      const p = P(a, b), w = 17 * s;
      rr(g, p[0] - w, p[1] - h, w * 2, h, 0, c[0]); ell(g, p[0], p[1], w, w * .5, c[0]); rr(g, p[0] + w * .3, p[1] - h, w * .7, h + 3, 0, c[1]);
      pane(g, p[0] - 7 * s, p[1] - h + 16, 9 * s, 15 * s); pane(g, p[0] - 7 * s, p[1] - h * .45, 9 * s, 13 * s);
      ell(g, p[0], p[1] - h, w * 1.25, w * .6, r[1]);
      path(g, `M${p[0] - w * 1.25} ${p[1] - h}L${p[0]} ${p[1] - h - 46 * s}L${p[0] + w * 1.25} ${p[1] - h}Q${p[0]} ${p[1] - h + w * 1.15} ${p[0] - w * 1.25} ${p[1] - h}Z`, r[0]);
      path(g, `M${p[0] + w * .25} ${p[1] - h + w * .55}L${p[0]} ${p[1] - h - 46 * s}L${p[0] + w * 1.25} ${p[1] - h}Q${p[0] + w} ${p[1] - h + w * .4} ${p[0] + w * .25} ${p[1] - h + w * .55}Z`, r[1]);
      if (SNOW) path(g, `M${p[0] - w * .6} ${p[1] - h - 24 * s}L${p[0]} ${p[1] - h - 46 * s}L${p[0] + w * .6} ${p[1] - h - 24 * s}l${-w * .4} 5l${-w * .3} -4l${-w * .3} 5Z`, '#f7fbfd');
      path(g, `M${p[0]} ${p[1] - h - 45 * s}l0 -14`, 0, '#8a5a38', 2); poly(g, '#ffd34d', [p[0], p[1] - h - 45 * s - 14], [p[0] + 13, p[1] - h - 45 * s - 10], [p[0], p[1] - h - 45 * s - 6]);
    };
    const teeth = (a, b, w, d, z) => { for (let i = 0; i < w * 3; i += 1) box(g, a + i / 3, b + d - .12, .18, .12, z, 8, '#f4f2f8', c[0], c[1]); for (let i = 0; i < d * 3; i++) box(g, a + w - .12, b + d - .3 - i / 3, .12, .18, z, 8, '#f4f2f8', c[0], c[1]); };
    tower(x + .2, y + .3, 104, .95); tower(x + 3.3, y + .2, 104, .95);
    body(g, x + .9, y + .3, 2, 1.8, 0, 98, c, f => { for (const a of [10, 40]) pane(f, a, -88, 12, 18); }, f => { pane(f, 22, -88, 12, 18); });
    hip(g, x + .9, y + .3, 2, 1.8, 98, 34, r);
    body(g, x, y + .6, 3.6, 2.5, 0, 56, c, f => { rr(f, 42, -42, 32, 42, [16, 16, 0, 0], '#8d88a0'); rr(f, 45, -39, 26, 39, [13, 13, 0, 0], '#7a4a2c'); path(f, 'M58 -39l0 39M46 -26l24 0M46 -12l24 0', 0, '#4a3020', 1.6); pane(f, 14, -40, 13, 20); pane(f, 88, -40, 13, 20); for (const [a, b] of [[8, -10], [30, -48], [80, -50], [84, -8]]) rr(f, a, b, 9, 4, 1, 'rgba(120,110,150,.22)'); }, f => { pane(f, 18, -40, 13, 20); pane(f, 50, -40, 13, 20); });
    teeth(x, y + .6, 3.6, 2.5, 56);
    tower(x, y + 3.1, 74, .9); tower(x + 3.6, y + 3.1, 80, .95);
  },
};
const ROOF = [...A.ROOFS, ['#7a5a4a', '#64483a'], ['#5a6478', '#474f61']];
const OWN = { candy: ['#ff8fa8', '#e87590'], mush: ['#e2574c', '#c23f3a'], grass: ['#6fbf5a', '#55a045'], pumpkin: ['#8a5a9e', '#70457f'], log: ['#7a5a4a', '#64483a'], stilt: ['#c9a04e', '#a88238'], tiled: ['#c9573c', '#a8432c'], modern: ['#f0a03e', '#d5852a'], castle: ['#5f7fd0', '#4a66b0'] };
const roofFor = (k, c, own) => (c >= 0 ? ROOF[c % ROOF.length] : OWN[k] || ROOF[own]);
// the picture of a house in farm units: x 40..370, y -60..300
const HB = { x: 40, y: -60, w: 330, h: 362 };
const homes = new Map();
function home(k, c, own, snow, s) {
  const key = [k, c, own, snow ? 1 : 0, s].join();
  if (!homes.has(key)) {
    if (homes.size > 6) homes.delete(homes.keys().next().value);
    const cv = mk(HB.w * s, HB.h * s), g = cv.getContext('2d', { willReadFrequently: true });
    g.scale(s, s);
    g.translate(-HB.x, -HB.y);
    LAMPS = [];
    LAMPS.m = g.getTransform();
    SNOW = snow;
    try { (HOUSE[k] || HOUSE.cottage)(g, roofFor(k, c, own)); } finally { homes.set(key, { cv, lamps: LAMPS.filter(l => dot(g, l[2], l[3]) === l[4]) }); // a window behind a roof gives no light
      LAMPS = null; SNOW = false; }
  }
  return homes.get(key);
}
// how much of the box a house fills, for cards: [scale, top]
const BIG = { stilt: .8, tiled: .78, floor2: .74, floor3: .56, villa: .6, modern: .64, castle: .55 };
function homeCard(k, c, own, look, s, w = 220, h = 140) {
  const cv = mk(w * s, h * s), g = cv.getContext('2d'), z = (BIG[k] || 1) * (h / 140), p = P(X1 - 1.6, Y1 - 1.2);
  g.scale(s, s);
  g.save(); g.translate(w * (look ? .43 : .5), h * .72); g.scale(z, z); g.translate(-p[0], -p[1]); (HOUSE[k] || HOUSE.cottage)(g, roofFor(k, c, own)); g.restore();
  if (look) { g.translate(w * .83, h * .92); g.scale(1.02, 1.02); A.person(g, look); }
  return cv;
}

// ---------------------------------------------------------------- one small canvas per thing
const kept = new Map();
let keptK = 0;
const SIZE = id => (id in FENCE ? [72, 72, 36, 56] : id in PATH ? [70, 38, 35, 19] : TALL.has(id) ? [150, 160, 75, 134] : [96, 104, 48, 86]);
function pic(id, k, mask = 0) {
  if (k !== keptK) { kept.clear(); keptK = k; }
  const key = id + '|' + mask;
  let s = kept.get(key);
  if (!s) {
    const [w, h, fx, fy] = SIZE(id);
    s = mk(w * k, h * k);
    const g = s.getContext('2d');
    g.scale(k, k);
    g.translate(fx, fy);
    paint(g, id, mask);
    s.box = [-fx, -fy, w, h];
    kept.set(key, s);
  }
  return s;
}
function paint(g, id, mask) {
  if (id in FENCE) return fencePic(g, id, mask);
  if (id in PATH) return PATH[id](g);
  const z = ZOOM[id] || 1;
  g.scale(z, z);
  if (id === 'arch' && mask) g.scale(-1, 1);
  D[id](g);
}
function blades(id, k) {
  const key = 'blades ' + id;
  if (k !== keptK) { kept.clear(); keptK = k; }
  let s = kept.get(key);
  if (!s) {
    const r = (id === 'mill' ? 33 : 21) * (ZOOM[id] || 1);
    s = mk(r * 2 * k, r * 2 * k);
    const g = s.getContext('2d');
    g.scale(k, k); g.translate(r, r); g.scale(ZOOM[id] || 1, ZOOM[id] || 1);
    BLADES[id](g);
    s.r = r;
    kept.set(key, s);
  }
  return s;
}
let halo = null;
function glow() {
  if (halo) return halo;
  halo = mk(96, 96);
  const g = halo.getContext('2d'), r = g.createRadialGradient(48, 48, 4, 48, 48, 48);
  r.addColorStop(0, 'rgba(255,226,130,.75)'); r.addColorStop(.35, 'rgba(255,206,100,.3)'); r.addColorStop(1, 'rgba(255,200,90,0)');
  g.fillStyle = r; g.fillRect(0, 0, 96, 96);
  return halo;
}
const urls = {};
function icon(id) {
  if (urls[id]) return urls[id];
  const c = mk(128, 128), g = c.getContext('2d');
  const fence = id in FENCE, flat = id in PATH, z = id === 'gate' ? 1.7 : fence ? 2.2 : flat ? 1.8 : TALL.has(id) ? 1.02 : id === 'lamp' || id === 'bird' ? 1.42 : 1.6;
  g.translate(64, fence ? 88 : flat ? 66 : 114); g.scale(z, z);
  if (id === 'mill') g.scale(.9, .9);
  if (fence && id !== 'gate') { g.save(); g.translate(-8, -4); fencePic(g, id, 3); g.restore(); g.translate(8, 4); fencePic(g, id, 1 | 2); }
  else paint(g, id, 0);
  if (HUB[id]) { g.translate(...HUB[id]); BLADES[id](g); }
  return (urls[id] = c.toDataURL());
}
window.FMDecorArt = { D, FENCE, PATH, HOUSE, ROOF, GLOW, HUB, ZOOM, HB, home, homeCard, pic, blades, glow, icon, roofFor };
})();

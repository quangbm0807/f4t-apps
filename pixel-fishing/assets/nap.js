// Pixel Fishing: who turns up while a player sleeps on the dock. A fish climbs out and borrows the rod, a cat settles down:
// FISH and CATS are the casts, castOf() gives everybody in the room their own. Each character is a handful of small
// pictures, the cells (open, shut, shout, arm, thing in hand), painted once; the frame loop in app.js only moves the cells.
(function (root) {
  // who gets whom: read from the ids alone, in the order they stand on the dock, so every screen agrees and no message is
  // needed. Start from the id's own number and step on while somebody close by has that one already.
  function deal(ids, hash, n, salt) {
    const out = [];
    const reach = ids.length <= n ? n : Math.min(4, n - 1); // a small room: everybody differs; a big one: the neighbours do
    ids.forEach((id, i) => {
      const near = out.slice(Math.max(0, i - reach), i);
      let c = (hash(id) >>> salt) % n;
      for (let j = 0; j < n && near.includes(c); j++) c = (c + 1) % n;
      out.push(c);
    });
    return out;
  }
  const FISH_IDS = ['goldie', 'puffer', 'octo', 'shark', 'grandpa', 'angler', 'koi', 'manta', 'seahorse', 'eel'];
  const CAT_IDS = ['ginger', 'tabby', 'calico', 'black', 'siamese', 'persian', 'cow', 'box'];
  const LOOKS = 12; // quilts and tents: 4 colours x 3 patterns
  const MATS = 4;
  function castOf(ids, hash) {
    const f = deal(ids, hash, FISH_IDS.length, 2);
    const c = deal(ids, hash, CAT_IDS.length, 6);
    const q = deal(ids, hash, LOOKS, 11);
    const t = deal(ids, hash, LOOKS, 16);
    const m = deal(ids, hash, MATS, 20);
    const out = {};
    ids.forEach((id, i) => (out[id] = { fish: f[i], cat: c[i], quilt: q[i], tent: t[i], mat: m[i] }));
    return out;
  }
  const api = { castOf, deal, FISH_IDS, CAT_IDS, LOOKS };
  if (typeof module !== 'undefined' && module.exports) return void (module.exports = api);

  root.PFNap = function (h) {
    const { ell, rr, lin, rad, shade, star4, mkCanvas, glow } = h;
    // ------------------------------------------------------------ pictures
    // at most one new picture every half second for the whole dock: painting a dozen in one frame is a visible hitch.
    // Until its turn comes the caller gets null (or the same picture at the old resolution) and waits.
    const kept = new Map();
    let last = -1e9;
    let waits = 0; // how often somebody was told to wait
    function take(key, t, k, make) {
      const o = kept.get(key);
      if (o && o.k === k) return o.s;
      if (Math.abs(t - last) < 500) {
        waits++;
        return o ? o.s : null;
      }
      last = t;
      const s = make(k);
      kept.set(key, { k, s });
      return s;
    }
    function sheet(n, w, hh, k, paint) {
      // a small canvas for every cell: cutting them out of one wide picture costs far more each frame
      const c = [];
      for (let i = 0; i < n; i++) {
        c.push(mkCanvas(w * k, hh * k));
        const g = c[i].getContext('2d');
        g.scale(k, k);
        g.lineCap = g.lineJoin = 'round';
        paint(g, i);
      }
      return { c, w, h: hh };
    }
    // cell i of a sheet with its point (px, py) at the origin
    const cell = (g, s, i, px, py) => g.drawImage(s.c[i], -px, -py, s.w, s.h);

    // ------------------------------------------------------------ toolkit
    const P = (g, d, fill, stroke, lw) => {
      const p = new Path2D(d);
      if (fill) {
        g.fillStyle = fill;
        g.fill(p);
      }
      if (stroke) {
        g.strokeStyle = stroke;
        g.lineWidth = lw || 1.4;
        g.stroke(p);
      }
    };
    const INK = '#2a2140';
    // one eye: m 0 open, 1 shut, 2 squeezed (shouting, yawning)
    function eye(g, x, y, r, m, side, white = '#ffffff') {
      if (m === 1) return P(g, `M${x - r} ${y}Q${x} ${y + r * 1.1} ${x + r} ${y}`, null, INK, 1.6);
      if (m === 2) return P(g, `M${x - side * r * 0.8} ${y - r * 0.7}L${x + side * r * 0.5} ${y}L${x - side * r * 0.8} ${y + r * 0.7}`, null, INK, 1.6);
      ell(g, x, y, r, r * 1.1, white);
      ell(g, x + 0.6, y + 0.4, r * 0.62, r * 0.72, INK);
      ell(g, x + r * 0.35, y - r * 0.3, r * 0.24, r * 0.26, '#ffffff');
    }
    function mouth(g, x, y, r, m, col = '#7a2a34') {
      if (m === 2) {
        ell(g, x, y + r * 0.5, r * 1.1, r * 1.35, col);
        ell(g, x, y + r * 1.15, r * 0.7, r * 0.6, '#ff8a9a');
      } else if (m === 1) ell(g, x, y + r * 0.2, r * 0.45, r * 0.5, col);
      else P(g, `M${x - r} ${y}Q${x} ${y + r * 1.3} ${x + r} ${y}`, null, col, 1.6);
    }
    const blush = (g, x, y, d, col = 'rgba(255,90,120,.5)') => [-1, 1].forEach(q => ell(g, x + q * d, y, 2.8, 1.7, col));
    const tailFeet = (g, col, y = 58) => P(g, `M30 ${y}Q19 ${y + 2} 14 70Q25 71.5 30 ${y + 8}Q35 71.5 46 70Q41 ${y + 2} 30 ${y}Z`, col, shade2(col, 0.75), 1);
    const shade2 = (c, f) => (c[0] === '#' ? shade(c, f) : c);
    // the hand on the rod, at the right
    const hold = (g, col, y = 46) => P(g, `M41 ${y - 3}Q52 ${y - 8} 53 ${y - 1}Q50 ${y + 5} 41 ${y + 5}Z`, col, shade2(col, 0.75), 1);
    const body = (g, col, rx, ry, cy, dark = 0.8) => {
      ell(g, 30, cy, rx, ry, lin(g, cy - ry, cy + ry, [[0, shade(col, 1.25)], [0.45, col], [1, shade(col, dark)]]), shade(col, 0.62), 1.1);
      ell(g, 30 - rx * 0.45, cy - ry * 0.55, rx * 0.28, ry * 0.16, 'rgba(255,255,255,.45)');
    };

    // ------------------------------------------------------------ the fish: 60 x 74 a cell, feet at y 70, facing the viewer
    // arm(g) hangs down from the origin; thing(g) is drawn at the origin, held at the end of the arm
    const FW = 60;
    const FH = 74;
    const fin = (a, b = a) => g => P(g, 'M-3 -1Q-6 9 -1 15Q4 14 4 2Q2 -3 -3 -1Z', a, shade(b, 0.7), 1);
    const FISH = [
      {
        // the angler in a straw hat; packs a rice ball
        id: 'goldie', top: [30, 20], act: 'eat', pivot: [17, 47], arm: fin('#f0702e'),
        draw(g, m) {
          tailFeet(g, '#e8602a');
          hold(g, '#f0702e');
          body(g, '#ff8a3c', 14.5, 18, 46);
          ell(g, 30, 52, 9.5, 10.5, '#ffe6c0');
          [[48, 0], [53, 1], [58, 0]].forEach(([y, o]) => P(g, `M${24 + o} ${y}q2.6 3 5 0m2 0q2.6 3 5 0`, null, 'rgba(230,140,80,.55)', 1));
          eye(g, 23.5, 38, 4.6, m, -1);
          eye(g, 36.5, 38, 4.6, m, 1);
          blush(g, 30, 44, 11);
          mouth(g, 30, 43, 2.8, m);
          ell(g, 30, 30, 19, 4.6, '#c8963a');
          ell(g, 30, 28.8, 19, 4.2, '#f4d07a');
          P(g, 'M19 28.5Q19 16 30 16Q41 16 41 28.5Q30 32 19 28.5Z', lin(g, 16, 30, [[0, '#fff0b0'], [1, '#e8bc5a']]));
          P(g, 'M19.2 25Q30 28.6 40.8 25L41 28.4Q30 32 19 28.4Z', '#e0475f');
          P(g, 'M14 28q4 2 8 1M38 30.5q5 0 8-2', null, 'rgba(160,110,40,.5)', 0.9);
        },
        thing(g) {
          P(g, 'M0 -9Q3 -9 7 0Q8 4 5 5L-5 5Q-8 4 -7 0Q-3 -9 0 -9Z', '#ffffff', '#c8d0dc', 1);
          P(g, 'M-3.4 -1H3.4V5H-3.4Z', '#23402e');
        },
      },
      {
        // round, spiky, easily upset; a propeller beanie
        id: 'puffer', top: [30, 22], act: 'puff', pivot: [12, 50], arm: fin('#ffcf4a'),
        draw(g, m) {
          ell(g, 23, 69, 6, 2.6, '#f0a83a');
          ell(g, 37, 69, 6, 2.6, '#f0a83a');
          const n = 15;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * 6.283 - 1.2;
            const c = Math.cos(a);
            const s = Math.sin(a);
            P(g, `M${30 + c * 17 - s * 2.6} ${49 + s * 17 + c * 2.6}L${30 + c * 23.5} ${49 + s * 22.5}L${30 + c * 17 + s * 2.6} ${49 + s * 17 - c * 2.6}Z`, '#e8a82a');
          }
          hold(g, '#ffcf4a', 50);
          body(g, '#ffd84a', 19, 18.5, 49, 0.86);
          P(g, 'M12.5 52Q30 45 47.5 52Q46 67.5 30 67.5Q14 67.5 12.5 52Z', '#fffbe8');
          [[17, 42], [42, 43], [38, 35], [22, 35]].forEach(([x, y]) => ell(g, x, y, 1.8, 1.4, '#c8943a'));
          eye(g, 21, 45, 5.4, m, -1);
          eye(g, 39, 45, 5.4, m, 1);
          blush(g, 30, 52, 14);
          if (m === 2) mouth(g, 30, 50, 3, 2);
          else P(g, 'M27 51q1.5-2.4 3 0q1.5-2.4 3 0q-1 3.4-3 3.4q-2 0-3-3.4Z', '#ff9a8a', '#a84a3a', 1);
          P(g, 'M20 33Q20 22 30 22Q40 22 40 33Q30 36 20 33Z', '#4a8af0');
          P(g, 'M26 22.6Q30 21 34 22.6L35 34Q30 35 25 34Z', '#ff6a7e');
          P(g, 'M30 22V17', null, '#5a6480', 1.6);
          ell(g, 24, 16.5, 6, 2, '#ffd23a');
          ell(g, 36, 16.5, 6, 2, '#5fd38a');
          ell(g, 30, 16.5, 1.7, 1.7, '#e0475f');
        },
      },
      {
        // never without her music; has arms to spare
        id: 'octo', top: [30, 18], act: 'juggle', pivot: [15, 52], arm: g => P(g, 'M-3 -1Q-7 8 -3 15Q0 18 2 15Q-1 9 4 2Z', '#a878ec', '#6a42b0', 1),
        draw(g, m) {
          [[-15, -4], [-8, 3], [0, 0], [8, -3], [15, 4]].forEach(([d, c], i) => {
            P(g, `M${30 + d * 0.6} 50Q${30 + d * 1.1} 60 ${30 + d + c} 66Q${30 + d + c * 1.4} 70 ${30 + d - c * 0.6} 69`, null, '#6a42b0', 9);
            P(g, `M${30 + d * 0.6} 50Q${30 + d * 1.1} 60 ${30 + d + c} 66Q${30 + d + c * 1.4} 70 ${30 + d - c * 0.6} 69`, null, i % 2 ? '#a878ec' : '#9868e0', 7);
          });
          P(g, 'M42 50Q53 53 53 45Q52 42 50 43', null, '#6a42b0', 7.4);
          P(g, 'M42 50Q53 53 53 45Q52 42 50 43', null, '#a878ec', 5.6);
          P(g, 'M13 42Q11 19 30 19Q49 19 47 42Q46 56 30 56Q14 56 13 42Z', lin(g, 19, 56, [[0, '#cfa4ff'], [0.5, '#a878ec'], [1, '#8450cc']]), '#6a42b0', 1.1);
          ell(g, 22, 26, 5, 3, 'rgba(255,255,255,.4)');
          [[38, 25, 2.2], [42, 30, 1.5], [35, 22, 1.3]].forEach(([x, y, r]) => ell(g, x, y, r, r, '#8450cc'));
          eye(g, 22.5, 42, 5, m, -1);
          eye(g, 37.5, 42, 5, m, 1);
          blush(g, 30, 49, 12.5);
          mouth(g, 30, 47, 2.4, m);
          P(g, 'M12.5 38Q11 15.5 30 15.5Q49 15.5 47.5 38', null, '#2a2f4a', 3.6);
          P(g, 'M13.4 33Q14 17 30 16.6', null, '#5a6490', 1.2);
          [11.5, 48.5].forEach(x => {
            rr(g, x - 4, 33, 8, 13, 4);
            g.fillStyle = '#ff5a8a';
            g.fill();
            rr(g, x - 1.8, 35, 3, 9, 1.5);
            g.fillStyle = '#ffb0c8';
            g.fill();
          });
        },
        thing(g) {
          ell(g, 0, 0, 3.6, 3.6, '#ffd23a', '#e08a2a', 1);
          star4(g, 0, 0, 2.8, '#fff6c8');
        },
      },
      {
        // on holiday: shades, a flower garland, every tooth on show
        id: 'shark', top: [30, 21], act: 'grin', pivot: [16, 49], arm: fin('#6a90b8'),
        draw(g, m) {
          tailFeet(g, '#4a6e96');
          P(g, 'M29 27Q27 14 38 10Q36 18 40 28Z', '#5a80a8', '#3a5878', 1.1);
          hold(g, '#5a80a8', 49);
          P(g, 'M30 19Q46 23 45.5 46Q45 64 30 65Q15 64 14.5 46Q14 23 30 19Z', lin(g, 19, 65, [[0, '#94b8da'], [0.5, '#6a90b8'], [1, '#4a6e96']]), '#3a5878', 1.1);
          P(g, 'M30 40Q42 41 42 50Q40 63 30 63.5Q20 63 18 50Q18 41 30 40Z', '#f4faff');
          if (m === 2) {
            P(g, 'M19 41Q30 38 41 41Q41 54 30 54Q19 54 19 41Z', '#8a2a3c');
            P(g, 'M20 41l2.7 4 2.7-4.4 2.4 4.2 2.4-4.3 2.4 4.3 2.4-4.2 2.4 4.4 2.6-4Q30 38 20 41Z', '#ffffff');
          } else {
            P(g, 'M19 42Q30 45 41 42Q40 50 30 50.5Q20 50 19 42Z', '#ffffff', '#3a5878', 1.1);
            P(g, 'M23 43.4v5M26.5 44v6M30 44.3v6.2M33.5 44v6M37 43.4v5M19.8 46.6Q30 49 40.2 46.6', null, '#9ab0c8', 0.9);
          }
          if (m === 1) {
            // dozing: the shades slip down the nose
            eye(g, 23, 32, 3.6, 1, -1);
            eye(g, 37, 32, 3.6, 1, 1);
          }
          g.save();
          g.translate(0, m === 1 ? 5.5 : 0);
          P(g, 'M14.8 30.5H45.2', null, '#1a1c30', 2);
          P(g, 'M17 30H28.6Q29 38 23 38Q17 38 17 30ZM31.4 30H43Q43 38 37 38Q31 38 31.4 30Z', lin(g, 30, 38, [[0, '#23264a'], [1, '#5a3a8a']]), '#1a1c30', 1);
          P(g, 'M19 32l3.5 0M33.4 32l3.5 0', null, 'rgba(255,255,255,.75)', 1.3);
          g.restore();
          for (let i = 0; i < 7; i++) {
            const a = i / 6;
            const x = 15.5 + a * 29;
            const y = 52 + Math.sin(a * 3.14) * 6;
            for (let j = 0; j < 5; j++) ell(g, x + Math.cos(j * 1.26 + i) * 1.9, y + Math.sin(j * 1.26 + i) * 1.9, 1.7, 1.7, ['#ff6a9a', '#ffd23a', '#ffffff'][i % 3]);
            ell(g, x, y, 1.1, 1.1, '#ff9a3a');
          }
        },
      },
      {
        // the old hand of the pond: whiskers, spectacles, a waistcoat and always a cup of tea
        id: 'grandpa', top: [30, 24], act: 'tea', pivot: [16, 50], arm: fin('#8a7a52'),
        draw(g, m) {
          tailFeet(g, '#6a5a3c');
          hold(g, '#8a7a52', 50);
          body(g, '#94845a', 15, 19, 46, 0.74);
          P(g, 'M16 48Q22 53 30 54Q38 53 44 48Q46 63 30 65Q14 63 16 48Z', '#7a2f3c', '#54202a', 1);
          P(g, 'M25 52.6L30 60L35 52.6Q30 54.4 25 52.6Z', '#f4ecd8');
          [[30, 62]].forEach(([x, y]) => ell(g, x, y, 1.2, 1.2, '#ffd27a'));
          P(g, 'M36 57q3 2 5 0', null, '#ffd27a', 1);
          P(g, 'M12 38Q12 25 30 25Q48 25 48 38Q48 49 30 49Q12 49 12 38Z', lin(g, 25, 49, [[0, '#b8a878'], [1, '#8a7a52']]), '#5a4c30', 1.1);
          ell(g, 30, 45, 13, 4, '#e8dcb8');
          eye(g, 21.5, 37, 3.6, m, -1);
          eye(g, 38.5, 37, 3.6, m, 1);
          [21.5, 38.5].forEach(x => ell(g, x, 37, 5.8, 5.6, 'rgba(210,236,255,.22)', '#d8a83a', 1.3));
          P(g, 'M27.4 36.4q2.6-1.8 5.2 0', null, '#d8a83a', 1.3);
          P(g, 'M14 31.6q6-5.4 12.4-1.4q-6.6-.8-10.4 3ZM46 31.6q-6-5.4-12.4-1.4q6.6-.8 10.4 3Z', '#ffffff', '#c8ccd8', 0.8);
          mouth(g, 30, 43.6, 2.6, m);
          P(g, 'M22 44Q10 44 6 56M38 44Q50 43 55 54M24 47Q17 52 17 60M36 47Q43 51 44 59', null, '#5a4c30', 1.8);
          P(g, 'M27 48.5Q30 52 33 48.5Q33 60 30 62Q27 60 27 48.5Z', '#ffffff', '#c8ccd8', 0.8);
          P(g, 'M22 26Q24 19 30 24Q36 18 38 26Q30 23 22 26Z', '#ffffff', '#c8ccd8', 0.8);
        },
        thing(g) {
          P(g, 'M-5 -4H5Q5 4 0 4Q-5 4 -5 -4Z', '#ffffff', '#7a9ac8', 1);
          ell(g, 0, -4, 5, 1.5, '#a8c46a', '#7a9ac8', 0.8);
          P(g, 'M-4.4 -.6H4.4', null, '#4a7ac8', 1.2);
        },
      },
      {
        // lives in the dark, brings a reading lamp; first to nod off
        id: 'angler', top: [28, 31], act: 'read', lamp: [44, 15], pivot: [12, 53], arm: fin('#4a4296'),
        draw(g, m) {
          ell(g, 23, 69, 6, 2.6, '#2f2a6a');
          ell(g, 37, 69, 6, 2.6, '#2f2a6a');
          P(g, 'M27 31Q26 10 42 14', null, '#2f2a6a', 3.4);
          P(g, 'M27 31Q26 10 42 14', null, '#5a52ac', 1.8);
          ell(g, 44, 15, 4.2, 4.2, '#fff6b8', '#ffd23a', 1.2);
          P(g, 'M44 38L55 30L53 41L57 47L44 47Z', '#3a3482', '#241f58', 1);
          hold(g, '#4a4296', 52);
          body(g, '#4a4296', 19.5, 19, 49, 0.66);
          [[15, 41], [18, 60], [45, 55], [41, 63], [24, 33]].forEach(([x, y]) => ell(g, x, y, 1.3, 1.3, '#7ef0e8'));
          eye(g, 22, 41, 5.6, m, -1, '#e8fff8');
          eye(g, 37, 41, 5.6, m, 1, '#e8fff8');
          if (m === 2) P(g, 'M15 50Q30 45 45 50Q46 65 30 66Q14 65 15 50Z', '#1c1440');
          else P(g, 'M14.5 52Q30 62 45.5 52Q46 57 42 61Q30 68 18 61Q14 57 14.5 52Z', '#6a60be', '#241f58', 1);
          P(g, m === 2 ? 'M16 51l3 6 3-7 3 6 3-6 3 6 3-6 3 6 3-6 3 6 2-6Q30 45 16 51Z' : 'M16 54l2-7 3 9 3-8 3 10 3-8 3 8 3-10 3 8 3-9 2 7Q30 63 16 54Z', '#ffffff', '#b8b4dc', 0.7);
          P(g, 'M30 66L22 62V70ZM30 66L38 62V70Z', '#ff5a7a', '#a8284a', 0.9);
          ell(g, 30, 66, 2, 2, '#ffb0c0');
        },
        thing(g) {
          P(g, 'M0 -5Q-5 -8 -10 -6V4Q-5 2 0 5Q5 2 10 4V-6Q5 -8 0 -5Z', '#fffaf0', '#b8503a', 1.4);
          P(g, 'M0 -5V5M-8 -4q3-1 6 .6M-8 -1q3-1 6 .6M2 -3.4q3-1.6 6-.6M2 -.4q3-1.6 6-.6', null, '#a89a8a', 0.8);
        },
      },
      {
        // a lady: a flower behind the ear and a paper fan
        id: 'koi', top: [30, 23], act: 'fan', pivot: [17, 48], arm: fin('#ffd6dc', '#e88a9a'),
        draw(g, m) {
          P(g, 'M30 57Q12 58 9 69Q22 72 30 66Q38 72 51 69Q48 58 30 57Z', lin(g, 57, 71, [[0, '#ff9a8a'], [1, '#ffe8ea']]), '#e88a8a', 1);
          hold(g, '#ffd6dc', 48);
          P(g, 'M30 22Q44 24 44 43Q44 62 30 64Q16 62 16 43Q16 24 30 22Z', lin(g, 22, 64, [[0, '#ffffff'], [1, '#ffe6e6']]), '#d8a0a8', 1.1);
          g.save();
          g.clip(new Path2D('M30 22Q44 24 44 43Q44 62 30 64Q16 62 16 43Q16 24 30 22Z'));
          P(g, 'M14 20H34Q35 30 25 31Q18 32 14 36ZM46 46Q36 47 37 55Q39 62 46 60Z', '#ff5a4a');
          P(g, 'M18 56q5-4 8 1q-1 5-8 4Z', '#ff8a5a');
          P(g, 'M22 50q3 3 5.5 0m5 3q3 3 5 0M25 57q3 3 5.5 0', null, 'rgba(230,140,140,.55)', 1);
          g.restore();
          if (m === 0) {
            [[23.5, -1], [36.5, 1]].forEach(([x, q]) => {
              ell(g, x, 39, 3.3, 4.2, INK);
              ell(g, x + 1, 37.4, 1.2, 1.3, '#ffffff');
              P(g, `M${x + q * 2} 36l${q * 3.4} -2.4M${x + q * 3} 38l${q * 3} -.8`, null, INK, 1.2);
            });
          } else {
            eye(g, 23.5, 39, 4, m, -1);
            eye(g, 36.5, 39, 4, m, 1);
          }
          blush(g, 30, 44.6, 10.5, 'rgba(255,90,130,.45)');
          if (m === 2) mouth(g, 30, 44, 2.4, 2);
          else P(g, 'M28 45q1-1.4 2 0q1-1.4 2 0q-.6 2.2-2 2.2q-1.4 0-2-2.2Z', '#e0304e');
          for (let j = 0; j < 6; j++) ell(g, 41 + Math.cos(j * 1.05) * 4, 27 + Math.sin(j * 1.05) * 4, 3, 3, j % 2 ? '#ff8ab0' : '#ffb0cc');
          ell(g, 41, 27, 2.4, 2.4, '#ffd23a');
          P(g, 'M44 30q3 4 1 8M46 29q5 3 4 7', null, '#ffb0cc', 1.4);
          ell(g, 45, 39, 1.4, 1.4, '#ff8ab0');
          ell(g, 50, 37, 1.4, 1.4, '#ff8ab0');
        },
        thing(g) {
          P(g, 'M0 6L-12 -5Q0 -15 12 -5Z', '#fff4f0', '#c8485a', 1.2);
          P(g, 'M0 6L-6.4 -8.6M0 6V-10M0 6L6.4 -8.6', null, '#e8a0a8', 0.9);
          ell(g, -4, -4, 2.4, 2.4, '#ff6a8a');
          ell(g, 4.6, -5, 1.8, 1.8, '#ff9ab0');
        },
      },
      {
        // keeps the watch: a sailor's cap, broad wings, a spyglass
        id: 'manta', top: [30, 17], act: 'look', pivot: [14, 48], arm: g => P(g, 'M-3 -1Q-9 6 -5 14Q2 13 4 2Z', '#3f7f9e', '#1c4a62', 1),
        draw(g, m) {
          P(g, 'M31 60Q34 66 30 68Q25 71 40 70.4', null, '#1c4a62', 3);
          P(g, 'M22 64l-3 6h7ZM38 64l3 6h-7Z', '#2f6a88');
          P(g, 'M30 25Q38 26 42 34Q51 38 56 53Q46 53 41 60Q36 66 30 66Q24 66 19 60Q14 53 4 53Q9 38 18 34Q22 26 30 25Z', lin(g, 25, 66, [[0, '#5aa8c8'], [0.55, '#3f7f9e'], [1, '#2a5c78']]), '#1c4a62', 1.1);
          P(g, 'M30 40Q41 40 42 49Q40 63 30 64Q20 63 18 49Q19 40 30 40Z', '#f0fbff');
          P(g, 'M25 57h10M26 60.4h8', null, '#a8c8d8', 1.2);
          [[12, 48], [16, 43], [48, 48], [44, 42]].forEach(([x, y]) => ell(g, x, y, 1.7, 1.4, '#c8f0ff'));
          eye(g, 21, 40, 4.4, m, -1);
          eye(g, 39, 40, 4.4, m, 1);
          blush(g, 30, 47, 10);
          mouth(g, 30, 46, 3.4, m);
          P(g, 'M18 29Q18 24 30 24Q42 24 42 29L40 33Q30 30 20 33Z', '#2a3f7a');
          P(g, 'M16 25Q15 16 30 16Q45 16 44 25Q30 20 16 25Z', lin(g, 16, 26, [[0, '#ffffff'], [1, '#d8e2f4']]), '#a8b4d0', 0.9);
          P(g, 'M18 27.6Q30 23.4 42 27.6', null, '#ffd23a', 1.3);
          P(g, 'M30 25v5M27.8 28.4q2.2 3 4.4 0', null, '#ffd23a', 1.2);
          ell(g, 30, 15.6, 2.4, 2, '#e0475f');
        },
        thing(g) {
          P(g, 'M-14 -3.4L-4 -2.6V2.6L-14 3.4Z', '#c8903a', '#7a5020', 1);
          P(g, 'M-4 -2H4V2H-4Z', '#ffd27a', '#7a5020', 1);
          ell(g, -14, 0, 1.4, 3.4, '#bfeaff');
        },
      },
      {
        // a small royal in a scarf who blows bubbles
        id: 'seahorse', top: [31, 14], act: 'bubbles', pivot: [21, 49], arm: g => P(g, 'M-2 -1Q-6 7 -3 13Q3 13 4 2Z', '#ffb04a', '#c8742a', 1),
        draw(g, m) {
          P(g, 'M33 56Q40 64 32 68.6Q24 71 22 65.6Q21.6 61.6 26 62.4', null, '#c8742a', 7);
          P(g, 'M33 56Q40 64 32 68.6Q24 71 22 65.6Q21.6 61.6 26 62.4', null, '#ffc85a', 5);
          P(g, 'M42 38Q53 38 51 47Q50 54 41 51Z', '#ff9ab8', '#c85a80', 1);
          P(g, 'M44 41l5 1.4M43.6 45l6 1M43 48.6l5.4 1.4', null, '#ffd0de', 1);
          hold(g, '#ffb04a', 48);
          P(g, 'M24 34Q18 44 22 54Q26 62 34 61Q43 58 43 47Q42 38 38 33Z', lin(g, 34, 62, [[0, '#ffd86a'], [1, '#ffa83a']]), '#c8742a', 1.1);
          P(g, 'M22.4 45q8 3 14 0M22.6 50q8 3 14 0M25 55q7 3 12 0', null, 'rgba(200,116,42,.55)', 1.2);
          P(g, 'M18 30Q17 16 31 16Q45 16 45 29Q44 40 32 40Q26 40 23 37Q13 40 9 37Q8 33 18 30Z', lin(g, 16, 40, [[0, '#ffe88a'], [1, '#ffb84a']]), '#c8742a', 1.1);
          P(g, 'M27 17L25 7L30 12L33 5L36 12L42 8L40 18Q33 14 27 17Z', '#ff7aa8', '#c84a7a', 1);
          [[25, 7], [33, 5], [42, 8]].forEach(([x, y]) => ell(g, x, y, 1.6, 1.6, '#fff0a0'));
          if (m === 2) ell(g, 10, 35.6, 2.4, 3.4, '#8a3a2a');
          else ell(g, 9.4, 35.4, 1.5, 2.2, '#c8742a');
          eye(g, 25, 28, 4.8, m, -1);
          eye(g, 38, 28, 4.2, m, 1);
          ell(g, 21, 34, 2.6, 1.5, 'rgba(255,90,110,.5)');
          ell(g, 40, 34, 2.6, 1.5, 'rgba(255,90,110,.5)');
          P(g, 'M22 39Q32 45 42 38L43 43Q32 49 21.6 43.6Z', '#4ab8a8', '#2a7a72', 1);
          P(g, 'M25 44L22 54L28 54L30 45.6Z', '#4ab8a8', '#2a7a72', 1);
          P(g, 'M23 51h5.6', null, '#e8fff4', 1.3);
        },
        thing(g) {
          P(g, 'M0 6V-3', null, '#e0475f', 1.8);
          ell(g, 0, -7, 4, 4, 'rgba(200,240,255,.5)', '#e0475f', 1.5);
        },
      },
      {
        // one long noodle full of electricity
        id: 'eel', top: [30, 11], act: 'zap', pivot: [20, 46], arm: fin('#3ad0a0', '#1c8a72'),
        draw(g, m) {
          const d = 'M31 34Q41 44 31 50Q19 56 28 63Q36 68 46 66';
          P(g, d, null, '#12695a', 17);
          P(g, d, null, '#2ab890', 14.6);
          P(g, 'M27 36Q34 45 26 50Q15 56 24 64', null, '#d8ffb0', 4);
          P(g, 'M41 60Q51 55 57 59Q54 64 57 71Q48 74 41 71Q46 66 41 60Z', '#ffe84a', '#c89a1a', 1);
          hold(g, '#3ad0a0', 47);
          [[38, 42], [22, 58], [36, 66]].forEach(([x, y]) => P(g, `M${x} ${y - 4}l-3 4.4h3l-1.4 4 4.4-5.4h-3l1.6-3Z`, '#ffe84a', '#c89a1a', 0.6));
          P(g, 'M14 27Q13 12 30 12Q47 12 46 27Q45 39 30 39Q15 39 14 27Z', lin(g, 12, 39, [[0, '#6af0c0'], [1, '#2ab890']]), '#12695a', 1.1);
          P(g, 'M18 14Q24 4 30 9Q37 3 42 14Q30 9 18 14Z', '#ffe84a', '#c89a1a', 1);
          eye(g, 22, 25, 5.2, m, -1);
          eye(g, 38, 25, 5.2, m, 1);
          blush(g, 30, 32, 12);
          if (m === 2) mouth(g, 30, 30, 3.4, 2);
          else {
            P(g, 'M23 31Q30 37 37 31', null, '#12695a', 1.6);
            P(g, 'M32 33.4l1.4 3 1.6-3.6Z', '#ffffff');
          }
          P(g, 'M18 37Q30 44 42 37L43 42Q30 49 17 42Z', '#ff5a5a', '#a82a3a', 1);
          P(g, 'M38 43L45 54L39.6 55.6L34 45Z', '#ff5a5a', '#a82a3a', 1);
          P(g, 'M38.6 52.6l5-1.6', null, '#ffe0a0', 1.4);
        },
      },
    ];
    function fishSheet(i, k) {
      const f = FISH[i];
      return sheet(5, FW, FH, k, (g, n) => {
        if (n < 3) {
          ell(g, 30, 70.5, 15, 2.6, 'rgba(10,8,30,.3)');
          return f.draw(g, n);
        }
        g.translate(30, 30);
        if (n === 3) f.arm(g);
        else if (f.thing) f.thing(g);
      });
    }
    const fish = (i, t, k) => take(`fish${i}`, t, k, q => fishSheet(i, q));
    // their feet at the origin. o: m face, arm (radians, 0 = hanging), item 0..1, sx/sy stretch
    function drawFish(g, s, i, o) {
      const f = FISH[i];
      g.scale(o.sx || 1, o.sy || 1);
      cell(g, s, o.m || 0, 30, 70);
      g.translate(f.pivot[0] - 30, f.pivot[1] - 70);
      g.rotate(o.arm || 0);
      if (o.item && f.thing) {
        g.save();
        g.translate(-1, 15);
        g.rotate(-(o.arm || 0));
        g.scale(o.item, o.item);
        cell(g, s, 4, 30, 30);
        g.restore();
      }
      cell(g, s, 3, 30, 30);
    }

    // what the guest is up to: one small act every five or six seconds, everybody in their own order and at their own moment
    const ACTS = ['own', 'yawn', 'fish', 'wave', 'cat', 'doze', 'hat', 'own'];
    const hump = (u, k = 5) => {
      const v = Math.max(0, Math.min(1, u * k, (1 - u) * k));
      return v * v * (3 - 2 * v);
    };
    // can: { hat, cat } what there is to play with. Writes into one object: the frame loop makes no garbage
    const PO = {};
    function pose(t, h, i, can) {
      const span = 5200 + (h % 1800);
      const at = t + (h % 60000);
      const u = (at % span) / 3600;
      let a = u >= 1 ? '' : ACTS[(Math.floor(at / span) * 5 + (h >>> 3)) % ACTS.length];
      if (a === 'hat' && !can.hat) a = 'wave';
      if (a === 'cat' && !can.cat) a = 'yawn';
      if (a === 'own') a = FISH[i].act;
      const e = a ? hump(u) : 0;
      const p = Object.assign(PO, { a, u, e, m: (at + (h >>> 5)) % 3700 < 130 ? 1 : 0, arm: 0.12 * Math.sin(t / 700 + h), item: 0, sx: 1, sy: 1, hop: 0, tilt: 0.045 * Math.sin(t / 520 + h), dx: 0 });
      const beat = Math.sin(t / 110);
      if (a === 'yawn') Object.assign(p, { m: u > 0.15 && u < 0.8 ? 2 : 1, sy: 1 + 0.07 * e, sx: 1 - 0.03 * e, arm: 2.5 * e });
      else if (a === 'wave') Object.assign(p, { m: u < 0.45 ? 2 : p.m, arm: e * (2.3 + 0.45 * beat), hop: 4 * e * Math.abs(Math.sin(t / 150)) });
      else if (a === 'doze') {
        // sinks to one side, then starts up again
        const v = Math.min(1, u / 0.86);
        Object.assign(p, { m: u < 0.88 ? 1 : 0, tilt: u < 0.88 ? -0.3 * v * v : 0.06 * Math.sin(t / 40), sy: 1 - 0.05 * v, hop: u < 0.88 ? 0 : 5 * hump((u - 0.88) / 0.12, 2) });
      } else if (a === 'fish') Object.assign(p, { m: u > 0.42 && u < 0.6 ? 2 : u > 0.9 ? 2 : 0, arm: 2.4 * hump(u / 0.65), sx: u > 0.6 && u < 0.88 ? 1 + 0.05 * Math.sin(t / 70) : 1, hop: 4 * hump((u - 0.36) / 0.24, 2) });
      else if (a === 'cat') {
        // the two of them take turns shouting
        const mine = Math.floor(u * 6) % 2 === 0;
        Object.assign(p, { m: mine ? 2 : 0, arm: e * (mine ? 1.7 + 0.5 * beat : 0.5), dx: mine ? -1.2 + 0.8 * beat : 1.5 * e, tilt: (mine ? -0.1 : 0.07) * e, hop: mine ? 2 * Math.abs(beat) : 0, mine });
      } else if (a === 'hat') Object.assign(p, { arm: e * (u < 0.3 ? 2.6 : 2.1 + 0.2 * beat), hop: u > 0.3 && u < 0.75 ? 3 * Math.abs(Math.sin(t / 170)) : 0, tilt: 0.12 * e * Math.sin(t / 240) });
      else if (a === 'eat') Object.assign(p, { item: e * (u < 0.35 ? 1 : u < 0.6 ? 0.8 : 0.55), arm: -1.75 * e, m: u > 0.2 && u < 0.85 && Math.sin(t / 130) > 0 ? 2 : 0 });
      else if (a === 'puff') Object.assign(p, { m: 2, sx: 1 + 0.17 * e, sy: 1 + 0.13 * e, hop: 3 * e, tilt: 0.05 * e * beat });
      else if (a === 'juggle') Object.assign(p, { arm: e * (2.2 + 0.5 * beat), m: 0, tilt: 0.05 * beat * e });
      else if (a === 'grin') Object.assign(p, { arm: 2.7 * e, tilt: -0.12 * e, m: 0 });
      else if (a === 'tea') Object.assign(p, { item: e, arm: -1.75 * e * (u > 0.4 && u < 0.8 ? 1 : 0.7), m: u > 0.42 && u < 0.88 ? 1 : 0, tilt: u > 0.45 && u < 0.78 ? 0.09 : 0 });
      else if (a === 'read') Object.assign(p, { item: e, arm: -1.05 * e, m: u > 0.72 ? 1 : p.m, tilt: u > 0.72 ? -0.14 * e : p.tilt });
      else if (a === 'fan') Object.assign(p, { item: e, arm: e * (-1.6 + 0.24 * beat), m: u > 0.5 ? 1 : 0 });
      else if (a === 'look') Object.assign(p, { item: e, arm: -2.2 * e, sy: 1 + 0.05 * e, tilt: 0.09 * e * Math.sin(t / 420), m: u > 0.8 ? 2 : 0 });
      else if (a === 'bubbles') Object.assign(p, { item: e, arm: e * 1.9, m: Math.sin(t / 260) > 0 ? 2 : 0 });
      else if (a === 'zap') Object.assign(p, { m: 2, sx: 1 + 0.05 * beat * e, sy: 1 - 0.04 * beat * e, hop: 2 * Math.abs(beat) * e, arm: 2.4 * e });
      return p;
    }
    // the guest with what floats around it, its feet at the origin
    function guest(g, s, i, p, t, h) {
      const f = FISH[i];
      g.save();
      g.translate(p.dx, -p.hop);
      g.rotate(p.tilt);
      if (f.lamp) {
        const on = p.a === 'read' ? 1 : p.a === 'doze' ? 0.25 : 0.6 + 0.12 * Math.sin(t / 330 + h);
        g.globalAlpha = on;
        g.drawImage(glow('#ffe88a', 64), f.lamp[0] - 30 - 17, f.lamp[1] - 70 - 17, 34, 34);
        g.globalAlpha = 1;
      }
      g.save();
      drawFish(g, s, i, p);
      g.restore();
      if (p.e > 0) {
        const e = p.e;
        if (p.a === 'juggle')
          for (let j = 0; j < 3; j++) {
            const v = (t / 1100 + j / 3) % 1;
            const back = v > 0.5;
            const w = (v * 2) % 1;
            g.save();
            g.translate((back ? 14 - 28 * w : -14 + 28 * w) * e, -56 - Math.sin(w * 3.14) * (back ? 6 : 18) * e);
            g.scale(e, e);
            cell(g, s, 4, 30, 30);
            g.restore();
          }
        else if (p.a === 'grin' && p.u > 0.25) star4(g, 8, -25, 7 * Math.abs(Math.sin(t / 260)), '#ffffff');
        else if (p.a === 'tea')
          for (let j = 0; j < 2; j++) {
            const v = (t / 1300 + j / 2) % 1;
            g.globalAlpha = (1 - v) * 0.6 * e;
            g.drawImage(glow('#ffffff', 32), -3 + Math.sin(t / 300 + j * 2) * 2 - 5, -38 - v * 16, 9, 9);
          }
        else if (p.a === 'bubbles')
          for (let j = 0; j < 5; j++) {
            const v = (t / 1900 + j / 5) % 1;
            g.globalAlpha = e * Math.min(1, (1 - v) * 3);
            ell(g, -24 - v * 8 + Math.sin(t / 260 + j * 2) * 4, -30 - v * 40, 1.6 + v * 3, 1.6 + v * 3, 'rgba(210,240,255,.25)', 'rgba(230,248,255,.95)', 1);
          }
        else if (p.a === 'zap') {
          const n = Math.floor(t / 90);
          g.strokeStyle = '#fff6a0';
          g.lineWidth = 1.5;
          g.beginPath();
          for (let j = 0; j < 4; j++) {
            const a = ((n * 7 + j * 13) % 20) * 0.314;
            const x = Math.cos(a) * 18;
            const y = -32 + Math.sin(a) * 26;
            const c = Math.cos(a) * e;
            const q = Math.sin(a) * e;
            g.moveTo(x, y);
            g.lineTo(x + c * 4 - q * 3, y + q * 4 + c * 3);
            g.lineTo(x + c * 6 + q * 2, y + q * 6 - c * 2);
            g.lineTo(x + c * 11, y + q * 11);
          }
          g.stroke();
        } else if (p.a === 'fan')
          for (let j = 0; j < 3; j++) {
            const v = (t / 1500 + j / 3) % 1;
            g.globalAlpha = (1 - v) * e;
            ell(g, 6 + v * 16, -40 - Math.sin(v * 5 + j) * 5 - j * 4, 1.7, 1.1, '#ffb0cc');
          }
        g.globalAlpha = 1;
      }
      g.restore();
    }

    // ------------------------------------------------------------ the cats: 52 x 46 a cell, the ground at y 42
    // cells: 0 at rest, 1 their habit, 2 told off by a fish
    const CW = 52;
    const CH = 46;
    const ears = (g, x, y, r, c, inn = '#ffb0b8', flat) =>
      [-1, 1].forEach(q => {
        const top = flat ? [q * r * 1.35, -r * 0.45] : [q * r * 0.86, -r * 1.42];
        P(g, `M${x + q * r * 0.15} ${y - r * 0.8}L${x + top[0]} ${y + top[1]}L${x + q * r * 0.98} ${y - r * 0.12}Z`, c);
        P(g, `M${x + q * r * 0.42} ${y - r * 0.74}L${x + top[0] * 0.94} ${y + top[1] * 0.84}L${x + q * r * 0.82} ${y - r * 0.34}Z`, inn);
      });
    // m: 0 asleep, 1 awake, 2 angry, 3 yawning; o: iris, ink (lines on dark fur), muzzle
    function head(g, x, y, r, c, m, o = {}) {
      const ink = o.ink || '#3a2430';
      ears(g, x, y, r, o.ear || c, o.inn, m === 2);
      ell(g, x, y, r * 1.08, r * 0.94, lin(g, y - r, y + r, [[0, shade(c, 1.12)], [1, c]]));
      if (o.mark) o.mark();
      ell(g, x, y + r * 0.42, r * 0.5, r * 0.36, o.muzzle || 'rgba(255,255,255,.75)');
      [-1, 1].forEach(q => {
        const ex = x + q * r * 0.5;
        const ey = y - r * 0.02;
        if (m === 1 || m === 2) {
          ell(g, ex, ey, r * 0.25, r * 0.3, o.iris || '#ffe070', ink, 0.7);
          ell(g, ex, ey, r * (m === 2 ? 0.08 : 0.13), r * 0.25, '#1a1428');
          ell(g, ex + r * 0.08, ey - r * 0.1, r * 0.07, r * 0.07, '#ffffff');
          if (m === 2) P(g, `M${ex - q * r * 0.3} ${ey - r * 0.16}L${ex + q * r * 0.26} ${ey - r * 0.46}`, null, ink, 1.3);
        } else P(g, `M${ex - r * 0.24} ${ey}q${r * 0.24} ${r * 0.26} ${r * 0.48} 0`, null, ink, 1.2);
        P(g, `M${x + q * r * 0.62} ${y + r * 0.36}l${q * r * 0.7} ${-r * 0.1}M${x + q * r * 0.62} ${y + r * 0.5}l${q * r * 0.66} ${r * 0.1}`, null, o.whisk || 'rgba(255,255,255,.75)', 0.7);
      });
      if (m === 2 || m === 3) {
        ell(g, x, y + r * 0.56, r * 0.24, r * 0.3, '#8a2a3a');
        P(g, `M${x - r * 0.16} ${y + r * 0.34}l${r * 0.06} ${r * 0.16}l${r * 0.07} ${-r * 0.14}ZM${x + r * 0.16} ${y + r * 0.34}l${-r * 0.06} ${r * 0.16}l${-r * 0.07} ${-r * 0.14}Z`, '#ffffff');
      } else P(g, `M${x - r * 0.18} ${y + r * 0.42}q${r * 0.09} ${r * 0.12} ${r * 0.18} 0q${r * 0.09} ${r * 0.12} ${r * 0.18} 0`, null, ink, 0.9);
      ell(g, x, y + r * 0.28, r * 0.13, r * 0.09, '#ff8a9a');
    }
    const tail = (g, d, c, w = 5.4) => P(g, d, null, c, w);
    const paw = (g, x, y, c, r = 3) => ell(g, x, y, r * 1.15, r * 0.85, c, 'rgba(60,40,50,.28)', 0.8);
    // an arched back, fur on end: what every cat does when a fish shouts at it
    function arch(g, c, d, hd) {
      tail(g, 'M42 30Q50 20 43 8', c, 6.4);
      [15, 21, 33, 39].forEach(x => P(g, `M${x} 28V39.6`, null, d, 5));
      P(g, 'M12 32Q12 12 28 11Q44 12 43 32Q28 25 12 32Z', c);
      for (let i = 0; i < 6; i++) P(g, `M${17 + i * 4} ${19 - Math.sin((i / 5) * 3.14) * 6.5}l1.8 -7l3 6Z`, c);
      hd();
    }
    const CATS = [
      g => ({
        // ginger: a tight curl; one eye opens now and then
        c: '#f2a24a', d: '#cf7a28',
        rest(m) {
          ell(g, 28, 30, 18, 11.5, lin(g, 18, 42, [[0, '#ffbe6a'], [1, '#e8923a']]));
          P(g, 'M24 19.4q2 3 1.4 6.4M30 19q2.2 3 1.6 6.6M36 20.4q2 3 1 6', null, this.d, 2.4);
          tail(g, 'M44 32Q42 41.4 24 40', this.d, 5.6);
          P(g, 'M26 40.2Q24 40.4 21 39.6', null, '#fff0dc', 5.4);
          this.head(14, 29, m);
          if (m === 1) ell(g, 18.4, 28.8, 3, 3, '#f8b060'), P(g, 'M16.4 29q2 2.2 4 0', null, '#3a2430', 1.2);
        },
        head(x, y, m) {
          head(g, x, y, 9, this.c, m, { mark: () => P(g, `M${x} ${y - 8}v4M${x - 3.4} ${y - 7.4}v3M${x + 3.4} ${y - 7.4}v3`, null, this.d, 1.6) });
        },
      }),
      g => ({
        // tabby: sits and washes a paw
        c: '#98a2ba', d: '#626c88',
        rest(m) {
          tail(g, 'M34 38Q48 40 46 28', this.d);
          P(g, 'M14 41Q12 22 25 20Q40 22 38 41Z', lin(g, 20, 41, [[0, '#a8b2c8'], [1, '#7c86a0']]));
          P(g, 'M36 26q-4 1-5 4M37.4 31q-4 .6-5 3.6M37.6 36q-3 .4-4 2.6', null, this.d, 2.2);
          ell(g, 23, 32, 6, 8, '#eef1f8');
          paw(g, 20, 40, '#eef1f8');
          paw(g, 33, 40, '#eef1f8');
          if (m) {
            this.head(24, 17.6, 0);
            P(g, 'M16 33Q10 27 16 22', null, '#7c86a0', 5.4);
            paw(g, 17, 21.4, '#eef1f8', 3.2);
            P(g, 'M21.4 22.6q-3 .6-3 2.4q2.4 1 4-.8Z', '#ff8a9a');
          } else {
            this.head(24, 17, 1);
            paw(g, 27, 40, '#eef1f8');
          }
        },
        head(x, y, m) {
          head(g, x, y, 9.6, this.c, m, { iris: '#a8e07a', mark: () => P(g, `M${x} ${y - 8.6}v4.4M${x - 3.6} ${y - 8}v3.4M${x + 3.6} ${y - 8}v3.4M${x - 10} ${y - 1}h3M${x + 7} ${y - 1}h3`, null, this.d, 1.6) });
        },
      }),
      g => ({
        // calico: flat on her back, kneading the air
        c: '#fff4e6', d: '#f0a04a',
        rest(m) {
          tail(g, 'M42 36Q50 37 50 30', '#4a4250');
          ell(g, 29, 32, 17, 9.6, lin(g, 22, 42, [[0, '#ffffff'], [1, '#f0ddc8']]));
          P(g, 'M36 23.4Q47 25 46 33Q44 39 38 40Q34 34 36 23.4Z', '#f0a04a');
          P(g, 'M20 38Q28 36 32 41.6Q24 42.4 20 38Z', '#4a4250');
          ell(g, 28, 30, 8, 5, '#ffe6da');
          const u = m ? 3 : 0;
          [[20, 21 + u, '#fff4e6'], [26, 24 - u, '#f0a04a'], [36, 22 + u, '#fff4e6'], [42, 25 - u, '#4a4250']].forEach(([x, y, c]) => {
            P(g, `M${x} 29Q${x - 1} ${y + 4} ${x} ${y}`, null, 'rgba(120,90,80,.3)', 6);
            P(g, `M${x} 29Q${x - 1} ${y + 4} ${x} ${y}`, null, c, 5);
            ell(g, x, y - 0.6, 1.6, 1.3, '#ffa8b4');
          });
          g.save();
          g.translate(12.5, 33);
          g.rotate(-2.7);
          this.head(0, 0, m ? 3 : 0);
          g.restore();
        },
        head(x, y, m) {
          head(g, x, y, 8.8, this.c, m, { ear: '#f0a04a', mark: () => (P(g, `M${x} ${y - 8.2}Q${x + 9} ${y - 8} ${x + 9} ${y}Q${x + 3} ${y - 1} ${x} ${y - 8.2}Z`, '#f0a04a'), P(g, `M${x - 1} ${y - 8.2}Q${x - 9} ${y - 7} ${x - 9.2} ${y - 1}Q${x - 4} ${y - 2} ${x - 1} ${y - 8.2}Z`, '#4a4250')) });
        },
      }),
      g => ({
        // black: bolt upright, staring; a bell
        c: '#3a3550', d: '#24203a',
        rest(m) {
          tail(g, m ? 'M33 38Q46 41 47 32Q47 27 42 28' : 'M33 38Q46 40 46 26Q45 20 49 17', this.d, 4.8);
          P(g, 'M16 41Q15 21 26 19Q38 21 36 41Z', lin(g, 19, 41, [[0, '#4c4668'], [1, '#2a2642']]));
          P(g, 'M23 30Q22 38 23 41M29 30Q30 38 29 41', null, 'rgba(255,255,255,.12)', 1.4);
          paw(g, 22, 40.4, '#3a3550');
          paw(g, 30, 40.4, '#3a3550');
          this.head(m ? 23 : 26, m ? 16.6 : 15.4, m ? 0 : 1);
          P(g, 'M18.6 24.6Q26 28.6 33.4 24.6', null, '#e0475f', 2.4);
          ell(g, 26, 28.4, 2.4, 2.4, '#ffd23a', '#a8741a', 0.8);
        },
        head(x, y, m) {
          head(g, x, y, 9.8, this.c, m, { ink: '#e8dcff', iris: '#ffe04a', inn: '#8a5a80', muzzle: 'rgba(255,255,255,.14)' });
        },
      }),
      g => ({
        // siamese: a perfect loaf that yawns
        c: '#f6e8d2', d: '#6e4e44',
        rest(m) {
          tail(g, 'M42 34Q48 41 34 40.4', this.d, 4.6);
          P(g, 'M10 41Q7 27 22 25Q42 22 44 35Q45 41 40 41.6Z', lin(g, 23, 42, [[0, '#fff6e6'], [1, '#e0c8a8']]));
          ell(g, 17, 40, 4, 2, this.d);
          ell(g, 25, 40.4, 4, 2, this.d);
          this.head(19, m ? 22 : 23.6, m ? 3 : 0);
        },
        head(x, y, m) {
          head(g, x, y, 9.6, this.c, m, { ear: this.d, inn: '#a87a72', iris: '#6ac0ff', muzzle: 'rgba(0,0,0,0)', mark: () => ell(g, x, y + 2.4, 6.4, 5.6, rad(g, x, y + 2, 7, [[0, '#6e4e44'], [0.6, 'rgba(110,78,68,.75)'], [1, 'rgba(110,78,68,0)']])) });
        },
      }),
      g => ({
        // persian: a cloud with a bad temper and a pink bow
        c: '#fbfbff', d: '#c8cfe4',
        rest(m) {
          for (let i = 0; i < 4; i++) ell(g, 43 + (m ? i * 0.6 : i * 1.4), (m ? 33 : 36) - i * (m ? 6.4 : 3), 5.6 - i * 0.3, 5.4 - i * 0.4, i % 2 ? '#ffffff' : '#e8ecf8');
          [[13, 36], [20, 38], [28, 38.4], [36, 37], [41, 33], [36, 27], [27, 25]].forEach(([x, y], i) => ell(g, x, y, 7, i > 3 ? 7 : 4.6, i % 2 ? '#f2f4fc' : '#e6eaf6'));
          ell(g, 27, 32, 16, 8.6, '#fbfbff');
          this.head(18, 25, m ? 2 : 1);
          P(g, 'M27 34l-6-3v6ZM27 34l6-3v6Z', '#ff7aa8', '#c84a7a', 0.8);
          ell(g, 27, 34, 1.7, 1.7, '#ffc0d6');
        },
        head(x, y, m) {
          for (let i = 0; i < 9; i++) ell(g, x + Math.cos(i * 0.7) * 9.4, y + 1 + Math.sin(i * 0.7) * 7.8, 3.6, 3.4, i % 2 ? '#ffffff' : '#eceff9');
          head(g, x, y, 9.4, this.c, m, { iris: '#ffb04a', whisk: 'rgba(140,150,190,.6)', mark: () => m === 1 && P(g, `M${x - 7} ${y - 3.4}l4.6 1.6M${x + 7} ${y - 3.4}l-4.6 1.6`, null, '#9aa2c0', 1.5) });
        },
      }),
      g => ({
        // cow cat: lies full length, paddles in its sleep
        c: '#ffffff', d: '#33304a',
        rest(m) {
          tail(g, 'M43 35Q51 33 50 25', this.d, 4.8);
          const u = m ? 3 : 0;
          [[18, -4 + u], [24, 3 - u], [36, -2 + u], [42, 4 - u]].forEach(([x, d], i) => {
            P(g, `M${x} 36L${x + d} 40.4`, null, 'rgba(60,50,80,.35)', 6);
            P(g, `M${x} 36L${x + d} 40.4`, null, i % 2 ? '#e8eaf4' : '#ffffff', 5);
          });
          ell(g, 29, 32, 18, 8, lin(g, 24, 40, [[0, '#ffffff'], [1, '#e2e5f0']]));
          P(g, 'M24 24.4Q34 22 36 28Q33 35 26 32Q21 29 24 24.4Z', this.d);
          ell(g, 42, 32, 4.6, 5, this.d);
          this.head(12.6, 31, 0);
        },
        head(x, y, m) {
          head(g, x, y, 8.8, this.c, m, { ear: this.d, whisk: 'rgba(90,90,120,.6)', mark: () => P(g, `M${x} ${y - 8.4}Q${x - 9.6} ${y - 8} ${x - 9.4} ${y + 1.6}Q${x - 3} ${y + 1} ${x} ${y - 8.4}ZM${x} ${y - 8.4}Q${x + 9.6} ${y - 8} ${x + 9.4} ${y + 1.6}Q${x + 3} ${y + 1} ${x} ${y - 8.4}Z`, this.d) });
          if (!m) P(g, `M${x - 6.6} ${y}q2 2.2 4.2 0M${x + 2.4} ${y}q2 2.2 4.2 0`, null, '#e8e4ff', 1.2);
        },
      }),
      g => ({
        // the round one found a box, and the box fits; ducks out of sight and comes up again
        c: '#d8b08a', d: '#a87c56',
        rest(m) {
          P(g, 'M8 25L44 25L42 33H10Z', '#8a6236');
          this.head(26, m === 1 ? 26 : 18.6, m);
          if (m !== 1) {
            paw(g, 16.6, 27, '#f4e2cc', 3.2);
            paw(g, 35.4, 27, '#f4e2cc', 3.2);
          }
          P(g, 'M8 27H44L42.4 41.6H9.6Z', lin(g, 27, 42, [[0, '#d8a86a'], [1, '#b8854a']]), '#8a6236', 1);
          P(g, 'M8 27L3 33L8 35ZM44 27L49 33L44 35Z', '#c8985a', '#8a6236', 0.9);
          P(g, 'M22 27.6h8v5h-8Z', '#f0d8a0');
          P(g, 'M21 37q5-4 9 0q-4 4-9 0Zm9 0l3.6-2.4v4.8Z', '#8a5a2a');
          ell(g, 23.6, 36.6, 0.7, 0.7, '#f0d8a0');
        },
        head(x, y, m) {
          head(g, x, y, 10.4, this.c, m, { iris: '#a8e07a', mark: () => P(g, `M${x} ${y - 9}v4M${x - 4} ${y - 8}v3.4M${x + 4} ${y - 8}v3.4`, null, this.d, 1.8) });
        },
      }),
    ];
    function catSheet(i, k) {
      return sheet(3, CW, CH, k, (g, n) => {
        const c = CATS[i](g);
        ell(g, 27, 41.6, 18, 2.6, 'rgba(10,8,30,.25)');
        if (n < 2) return c.rest(n);
        if (i === 7) {
          c.rest(2);
          return P(g, 'M10 9l3 3M42 9l-3 3M26 3v4', null, '#ffffff', 1.6);
        }
        arch(g, c.c, i === 5 ? '#e6eaf6' : i === 6 || i === 4 ? c.d : shade(c.c, 0.86), () => c.head(14, 22, 2));
      });
    }
    const cat = (i, t, k) => take(`cat${i}`, t, k, q => catSheet(i, q));
    const drawCat = (g, s, m) => cell(g, s, m, 27, 42);

    // ------------------------------------------------------------ small things
    // a tiny fish on the hook, 18 x 10, and the row: scribbles over two heads
    const fry = (n, t, k) =>
      take('fry', t, k, q =>
        sheet(4, 18, 12, q, (g, i) => {
          const c = ['#7ee8ff', '#ffd23a', '#ff9ab8', '#a8f08a'][i];
          P(g, 'M11 6L17 2V10Z', shade(c, 0.8));
          ell(g, 7, 6, 6, 3.8, lin(g, 2, 10, [[0, c], [1, shade(c, 1.5)]]), shade(c, 0.6), 0.8);
          ell(g, 4, 5, 1.2, 1.3, INK);
          ell(g, 3.7, 4.6, 0.4, 0.4, '#ffffff');
        })
      );
    const huff = (t, k) =>
      take('huff', t, k, q =>
        sheet(2, 30, 24, q, (g, i) => {
          P(g, 'M15 2Q28 2 28 10.5Q28 18 18 18L13 23L13.6 18Q2 18 2 10.5Q2 2 15 2Z', '#ffffff', 'rgba(60,50,100,.45)', 1);
          if (i) P(g, 'M7 7l5 6M12 7l-5 6M16 8q3-3 5 0t-5 5M24 6v5M24 14v.2', null, '#e0475f', 1.8);
          else P(g, 'M8 6v5M8 14v.2M14 13l3-7 3 7M15 11h4M24.4 6v5M24.4 14v.2', null, '#5a4ad8', 1.8);
        })
      );
    return { ...api, waits: () => waits, take, fish, drawFish, pose, guest, hump, FISH, cat, drawCat, fry, huff, cell };
  };
})(typeof window !== 'undefined' ? window : globalThis);

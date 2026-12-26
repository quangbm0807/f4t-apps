// Move animations for Cờ Cá Ngựa: turns one event of rules.js into poses over time.
//   CN_ANIM.pose(ev, t, colour names…) -> { hs: [moving horses], low: [painters under the horses], say, shake, open }
// t is in seconds from the start of the move; the whole thing lasts R.animMs(ev) ms, the same number the host uses.
(function () {
  const A = window.CN_ART;
  const R = window.CN_RULES;
  const { PI, clamp, lerp, COL } = A;
  const sm = t => ((t = clamp(t)), t * t * (3 - 2 * t));
  const backO = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
  const PEN = 1.5; // horses are bigger in their stable, there is room
  const dir = (a, b) => (b[0] > a[0] + 0.01 ? 0 : b[0] < a[0] - 0.01 ? 2 : b[1] < a[1] ? 1 : 3);

  // the squares a move walks over, first = where it stands now
  function cells(ev) {
    if (ev.from < 0) return [A.stall(ev.c, ev.h), A.door(ev.c), A.spot(ev.c, ev.h, 0)];
    const out = [];
    for (let p = ev.from; p <= ev.to; p++) out.push(A.spot(ev.c, ev.h, p));
    return out;
  }
  // which way a horse standing at p looks
  function heading(c, i, p) {
    if (p < 0) return (3 * (i % 2 ? 0 : 1) + c) % 4;
    const last = p >= 61;
    return last ? dir(A.spot(c, i, p - 1), A.spot(c, i, p)) : dir(A.spot(c, i, p), A.spot(c, i, p + 1));
  }
  const still = (c, i, p) => {
    const s = A.spot(c, i, p);
    return { k: c, i, x: s[0], y: s[1], d: heading(c, i, p), rest: 1, s: p < 0 ? PEN : 1 };
  };

  function pose(ev, t) {
    const hs = [];
    const low = [];
    const C = cells(ev);
    const n = C.length - 1;
    const hop = R.hopMs(ev) / 1000;
    const pre = ev.from < 0 ? 0.7 : 0.08;
    const col = COL[ev.c];
    let say = '';
    let shake = 0;
    let open = 0;
    // hop along C from cell a to cell b, starting at time st
    const walk = (a, b, st) => {
      const q = (t - st) / hop;
      const h = { k: ev.c, i: ev.h, mover: 1 };
      for (let i = a + 1; i <= b; i++) {
        const at = t - st - (i - a) * hop;
        const big = i === n;
        low.push(g => {
          A.puff(g, ...C[i], at, '#ffe2ae', big ? 1.2 : 0.6);
          if (big || ev.to > R.GATE) A.ring(g, ...C[i], at, ev.to > R.GATE ? '#ffd54a' : col.m, big ? 1.2 : 0.7);
        });
      }
      if (q <= 0) return { ...h, x: C[a][0], y: C[a][1], d: dir(C[a], C[Math.min(n, a + 1)]), sq: t > st - 0.1 ? 0.12 : 0 };
      if (q >= b - a) {
        const w = (q - (b - a)) * hop;
        return { ...h, x: C[b][0], y: C[b][1], d: dir(C[b - 1] || C[b], C[b]), sq: w < 0.42 ? Math.cos(w * 22) * 0.16 * (1 - w / 0.42) : 0, done: w };
      }
      const i = a + Math.floor(q);
      const f = q - Math.floor(q);
      const e = sm(f);
      return {
        ...h, x: lerp(C[i][0], C[i + 1][0], e), y: lerp(C[i][1], C[i + 1][1], e), z: Math.sin(f * PI) * 0.34, r: Math.sin(f * PI * 2) * 0.07,
        d: dir(C[i], C[i + 1]), p: f > 0.14 && f < 0.84 ? 'hop' : 'idle', sq: f < 0.12 ? 0.12 : f > 0.88 ? 0.1 : -0.07 * Math.sin(f * PI),
      };
    };
    // squares light up behind the horse
    if (ev.from >= 0)
      low.push(g => {
        for (let i = 0; i < n; i++) {
          const a = t - pre - i * hop;
          if (a <= 0 || a >= 0.6 || ev.from + i > R.GATE) continue;
          g.globalAlpha = 1 - a / 0.6;
          A.disc(g, ...C[i], 0.03, 0.43, '#ffd54a');
        }
        g.globalAlpha = 1;
      });

    let m;
    let end; // when the horse stands on its last square
    if (!ev.kick) {
      m = walk(0, n, pre);
      end = pre + n * hop;
    } else {
      const w = pre + (n - 1) * hop; // on the square before the victim
      const hit = w + 0.5;
      const a = C[n - 1];
      const v = C[n];
      const away = dir(v, a);
      if (t < w) m = walk(0, n - 1, pre);
      else if (t < hit) {
        const u = (t - w) / 0.5;
        m = { k: ev.c, i: ev.h, mover: 1, x: a[0], y: a[1], d: u < 0.15 ? dir(a, v) : away, z: u < 0.3 ? Math.sin((u / 0.3) * PI) * 0.2 : 0, sq: u > 0.45 ? sm((u - 0.45) / 0.5) * 0.16 : 0 };
      } else if (t < hit + 0.45) {
        // the kick, held for a blink on contact
        const u = Math.max(0, t - hit < 0.09 ? 0.12 : (t - hit) / 0.45);
        m = { k: ev.c, i: ev.h, mover: 1, x: a[0], y: a[1], d: away, p: 'kick', r: 0.2 * Math.sin(clamp(u * 1.3) * PI), z: 0.14 * Math.sin(u * PI) };
      } else m = walk(n - 1, n, hit + 0.45);
      end = hit + 0.45 + hop;
      const [kc, ki] = ev.kick;
      const home = A.stall(kc, ki);
      const F = clamp((t - hit - 0.2) / 0.95);
      const vd = heading(kc, ki, ev.kick[2]);
      if (t < hit + 0.06) hs.push({ k: kc, i: ki, x: v[0], y: v[1], d: vd, rest: 1, vic: 1, ox: t > w ? Math.sin(t * 55) * A.V.A * 0.03 : 0, sq: t > w ? 0.06 : 0 });
      else if (t < hit + 0.24) {
        const u = (t - hit - 0.06) / 0.18;
        hs.push({ k: kc, i: ki, x: v[0], y: v[1], d: vd, rest: 1, vic: 1, s: 1 - u, r: u * 5, p: 'dizzy' });
      } else if (F >= 1) {
        const u = clamp((t - hit - 1.15) / 0.3);
        hs.push({ k: kc, i: ki, x: home[0], y: home[1], d: heading(kc, ki, -1), rest: 1, vic: 1, s: PEN * (u < 1 ? Math.max(0.01, backO(u)) : 1), p: 'dizzy', r: Math.sin(t * 6) * 0.08 });
      }
      // the victim goes home as a comet that slides over the board, under everyone's hooves
      if (F > 0 && F < 1)
        low.push(g => {
          for (let i = 12; i >= 0; i--) {
            const f = F - i * 0.022;
            if (f < 0) continue;
            const e = sm(f);
            const p = A.P(lerp(v[0], home[0], e), lerp(v[1], home[1], e), 0.05);
            g.globalAlpha = i ? 0.55 * (1 - i / 13) : 1;
            g.fillStyle = i ? COL[kc].l : '#fff';
            g.beginPath();
            g.arc(p[0], p[1], A.V.A * 0.34 * (1 - i / 15), 0, 7);
            g.fill();
            if (!i) {
              g.strokeStyle = COL[kc].m;
              g.lineWidth = A.V.A * 0.14;
              g.stroke();
            }
          }
          g.globalAlpha = 1;
        });
      low.push(g => {
        A.burst(g, v[0], v[1], t - hit);
        A.puff(g, ...home, t - hit - 1.15, COL[kc].l, 1.4);
        A.ring(g, ...home, t - hit - 1.15, COL[kc].m);
      });
      if (t > hit && t < hit + 0.5) shake = 1 - (t - hit) / 0.5;
      if (t > hit) say = 'kick';
    }

    if (ev.from < 0) {
      open = clamp(backO(clamp((t - pre) / 0.25))) * (1 - sm((t - end - 0.2) / 0.3));
      if (t < pre) {
        const u = Math.sin(clamp(t / pre) * PI);
        m = { k: ev.c, i: ev.h, mover: 1, x: C[0][0], y: C[0][1], d: heading(ev.c, ev.h, -1), rest: 1, p: u > 0.3 ? 'rear' : 'idle', r: -u * 0.2, z: u * 0.1, s: PEN };
      } else m.s = lerp(PEN, 1, sm((t - pre) / 0.4));
      if (!say) say = t < pre ? 'neigh' : 'out';
    }
    if (ev.done) {
      const e = t - end;
      if (e > 0) {
        say = 'home';
        m.d = e > 0.1 && e < 0.7 ? [1, 0, 3, 2][Math.floor(((e - 0.1) / 0.6) * 7.9) % 4] : heading(ev.c, ev.h, ev.to);
        m.rest = e >= 0.7;
        m.crown = sm((e - 0.6) / 0.3);
        if (e > 0.6) {
          m.z = Math.abs(Math.sin((e - 0.6) * 7)) * 0.2 * clamp((1.5 - e) / 0.3);
          m.p = 'happy';
        }
        if (e < 0.2) shake = Math.max(shake, 0.35);
        low.unshift(g => {
          for (let r = 1; r <= ev.to - R.GATE; r++) {
            const x = A.rank(ev.c, r);
            g.globalAlpha = (0.45 + 0.4 * Math.sin(t * 9 - r)) * clamp((1.5 - e) / 0.3);
            A.rsq(g, x[0] - 0.45, x[1] - 0.45, x[0] + 0.45, x[1] + 0.45, 0.16, 0.03, '#ffe27a');
          }
          g.globalAlpha = 1;
        });
      }
    } else if (m.done > 0.12) {
      m.d = heading(ev.c, ev.h, ev.to);
      m.rest = 1;
    }
    hs.push(m);
    return { hs, low, say, shake, open, end };
  }
  // horses that stand still step aside while another one hops past
  function dodge(hs) {
    const mv = hs.filter(h => h.mover);
    if (!mv.length) return;
    for (const h of hs) {
      if (h.mover || (h.vic && !h.rest)) continue; // a victim leans back until it is hit
      for (const m of mv) {
        const a = A.hbox(h);
        const b = A.hbox(m);
        // the shortest way out: left, right, up or down
        const go = [a[2] - b[0], b[2] - a[0], a[3] - b[1], b[3] - a[1]];
        const d = Math.min(...go);
        if (d <= 0) continue;
        const w = go.indexOf(d);
        if (w < 2) h.ox = (h.ox || 0) + (w ? d : -d);
        else h.oy = (h.oy || 0) + (w === 3 ? d : -d);
      }
    }
  }
  window.CN_ANIM = { pose, still, heading, dodge, cells, PEN };
})();

// Dice Tycoon — playful sound effects and a looping chiptune, all made with WebAudio
// (no audio files). Effects follow the Effects slider and music the Music slider of
// F4TAudio (assets/audio.js); everything is silent while the app is minimized.
(function () {
  'use strict';
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let noiseBuf = null;
  let muted = false;
  const lv = () => window.F4TAudio || { music: 0.7, sfx: 0.8 };

  function init() {
    if (ctx) return;
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (err) {
      ctx = null;
      return;
    }
    master = ctx.createGain();
    master.gain.value = 1;
    master.connect(ctx.destination);
    musicBus = ctx.createGain();
    sfxBus = ctx.createGain();
    musicBus.connect(master);
    sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    levels();
  }
  function levels() {
    if (!ctx) return;
    const on = muted ? 0 : 1;
    musicBus.gain.setTargetAtTime(0.55 * lv().music * on, ctx.currentTime, 0.05);
    sfxBus.gain.setTargetAtTime(0.9 * lv().sfx * on, ctx.currentTime, 0.02);
  }
  const unlock = () => {
    init();
    if (ctx && ctx.state === 'suspended' && !muted) ctx.resume();
    if (ctx && wantMusic && !playing) startMusic();
  };
  window.addEventListener('pointerdown', unlock, true);
  window.addEventListener('keydown', unlock, true);
  if (window.F4TAudio) window.F4TAudio.onChange(levels);

  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  // ---------------------------------------------------------------- building blocks
  // A note with an optional pitch slide and vibrato.
  function note(t, { f = 440, to = 0, dur = 0.12, type = 'square', vol = 0.15, vib = 0, vibRate = 7, bus = sfxBus, attack = 0.005, filter = 0 }) {
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
    if (vib) {
      const l = ctx.createOscillator();
      const lg = ctx.createGain();
      l.frequency.value = vibRate;
      lg.gain.value = vib;
      l.connect(lg).connect(o.frequency);
      l.start(t);
      l.stop(t + dur + 0.05);
    }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let out = o;
    if (filter) {
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = filter;
      lp.Q.value = 6;
      o.connect(lp);
      out = lp;
    }
    out.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  function noise(t, { dur = 0.05, vol = 0.12, freq = 3000, q = 1, type = 'bandpass', bus = sfxBus }) {
    if (!ctx) return;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t, Math.random() * 0.3);
    s.stop(t + dur + 0.02);
  }
  const now = () => (ctx ? ctx.currentTime + 0.01 : 0);
  const play = fn => {
    if (!ctx || muted || ctx.state !== 'running') return;
    fn(now());
  };

  // ---------------------------------------------------------------- effects
  let hopN = 0;
  const FX = {
    click: () => play(t => note(t, { f: 900, to: 500, dur: 0.06, type: 'sine', vol: 0.12 })),
    // boing for every tile a token hops onto
    hop: () =>
      play(t => {
        const base = [330, 370, 415, 392][hopN++ % 4];
        note(t, { f: base, to: base * 2.2, dur: 0.11, type: 'sine', vol: 0.12 });
      }),
    land: () => play(t => {
      note(t, { f: 220, to: 110, dur: 0.12, type: 'triangle', vol: 0.2 });
      noise(t, { dur: 0.06, vol: 0.06, freq: 500 });
    }),
    // rattling dice in a cup, then a clack on each of the three bounces (see .diewrap.roll)
    dice: () =>
      play(t => {
        for (let k = 0; k < 5; k++) noise(t + k * 0.055 + Math.random() * 0.02, { dur: 0.03, vol: 0.18, freq: 2200 + Math.random() * 1800, q: 4 });
        [[0.32, 0.26], [0.36, 0.22], [0.8, 0.2], [0.84, 0.17], [1.15, 0.13], [1.19, 0.1]].forEach(([at, vol], k) =>
          noise(t + at, { dur: 0.05, vol, freq: k % 2 ? 1700 : 1400, q: 3 }));
      }),
    // coins in: a bright two-note blip
    coin: () =>
      play(t => {
        note(t, { f: 988, dur: 0.07, type: 'square', vol: 0.08 });
        note(t + 0.07, { f: 1319, dur: 0.18, type: 'square', vol: 0.08 });
      }),
    // coins out: a little "wah-wah"
    pay: () =>
      play(t => {
        note(t, { f: 392, to: 370, dur: 0.18, type: 'sawtooth', vol: 0.08, vib: 6, filter: 1400 });
        note(t + 0.2, { f: 330, to: 294, dur: 0.32, type: 'sawtooth', vol: 0.08, vib: 9, filter: 1200 });
      }),
    // ka-ching
    buy: () =>
      play(t => {
        noise(t, { dur: 0.04, vol: 0.2, freq: 4000, q: 2 });
        note(t + 0.03, { f: 2093, dur: 0.5, type: 'sine', vol: 0.12 });
        note(t + 0.03, { f: 2637, dur: 0.45, type: 'sine', vol: 0.08 });
        note(t + 0.1, { f: 3136, dur: 0.4, type: 'triangle', vol: 0.05 });
      }),
    // slide whistle up, then a pop
    build: () =>
      play(t => {
        note(t, { f: 420, to: 1250, dur: 0.32, type: 'sine', vol: 0.12, vib: 18, vibRate: 11 });
        note(t + 0.32, { f: 1600, to: 900, dur: 0.06, type: 'square', vol: 0.06 });
      }),
    hotel: () =>
      play(t => {
        note(t, { f: 420, to: 1250, dur: 0.32, type: 'sine', vol: 0.12, vib: 18, vibRate: 11 });
        [784, 988, 1175, 1568].forEach((f, k) => note(t + 0.34 + k * 0.08, { f, dur: k === 3 ? 0.35 : 0.1, type: 'square', vol: 0.07 }));
      }),
    // slide whistle down and a soft thud
    sell: () =>
      play(t => {
        note(t, { f: 1100, to: 300, dur: 0.35, type: 'sine', vol: 0.12, vib: 14, vibRate: 10 });
        note(t + 0.34, { f: 120, to: 60, dur: 0.15, type: 'triangle', vol: 0.25 });
        noise(t + 0.34, { dur: 0.12, vol: 0.08, freq: 300 });
      }),
    // a cartoon "bonk"
    mort: () =>
      play(t => {
        note(t, { f: 260, to: 140, dur: 0.16, type: 'square', vol: 0.08, filter: 900 });
        note(t + 0.02, { f: 520, to: 280, dur: 0.1, type: 'sine', vol: 0.06 });
      }),
    unmort: () => play(t => [523, 659, 784].forEach((f, k) => note(t + k * 0.06, { f, dur: 0.1, type: 'triangle', vol: 0.1 }))),
    // wee-woo, then the cell door clanks
    jail: () =>
      play(t => {
        for (let k = 0; k < 2; k++) {
          note(t + k * 0.36, { f: 880, dur: 0.17, type: 'square', vol: 0.06, filter: 2400 });
          note(t + k * 0.36 + 0.18, { f: 660, dur: 0.17, type: 'square', vol: 0.06, filter: 2400 });
        }
        noise(t + 0.78, { dur: 0.2, vol: 0.2, freq: 900, q: 8 });
        note(t + 0.78, { f: 180, dur: 0.25, type: 'square', vol: 0.06, filter: 700 });
      }),
    // a kazoo fanfare for a whole colour group
    monopoly: () =>
      play(t => {
        const seq = [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.25], [784, 0.1], [1047, 0.45]];
        let x = t;
        seq.forEach(([f, d]) => {
          note(x, { f, dur: d + 0.04, type: 'sawtooth', vol: 0.09, vib: 10, vibRate: 6, filter: 1800, attack: 0.02 });
          note(x, { f: f / 2, dur: d + 0.04, type: 'square', vol: 0.04, filter: 900 });
          x += d;
        });
        noise(x - 0.45, { dur: 0.4, vol: 0.08, freq: 6000, q: 0.5, type: 'highpass' });
      }),
    // a xylophone "ding-dong" when it is your turn
    turn: () =>
      play(t => {
        note(t, { f: 1319, dur: 0.3, type: 'sine', vol: 0.14 });
        note(t, { f: 2638, dur: 0.12, type: 'sine', vol: 0.04 });
        note(t + 0.16, { f: 1047, dur: 0.45, type: 'sine', vol: 0.14 });
        note(t + 0.16, { f: 2094, dur: 0.12, type: 'sine', vol: 0.04 });
      }),
    other: () => play(t => note(t, { f: 784, dur: 0.12, type: 'triangle', vol: 0.07 })),
    // magic sparkle for a Chance card
    card: () => play(t => [1047, 1319, 1568, 2093, 2637].forEach((f, k) => note(t + k * 0.05, { f, dur: 0.18, type: 'triangle', vol: 0.06 }))),
    // the sad trombone
    bankrupt: () =>
      play(t => {
        [[392, 0.28], [370, 0.28], [349, 0.28], [330, 0.9]].forEach(([f, d], k) =>
          note(t + k * 0.3, { f, to: k === 3 ? 300 : 0, dur: d, type: 'sawtooth', vol: 0.09, vib: k === 3 ? 12 : 4, vibRate: 6, filter: 1200, attack: 0.03 })
        );
      }),
    win: () =>
      play(t => {
        const seq = [523, 523, 523, 659, 784, 659, 784, 1047];
        const dur = [0.1, 0.1, 0.1, 0.2, 0.2, 0.1, 0.1, 0.6];
        let x = t;
        seq.forEach((f, k) => {
          note(x, { f, dur: dur[k] + 0.03, type: 'square', vol: 0.08 });
          note(x, { f: f * 1.5, dur: dur[k] + 0.03, type: 'triangle', vol: 0.04 });
          x += dur[k] + 0.02;
        });
      }),
    bad: () => play(t => note(t, { f: 200, to: 120, dur: 0.18, type: 'square', vol: 0.06, filter: 800 })),
  };

  // ---------------------------------------------------------------- music: a bouncy 8-bar loop
  // I–vi–IV–V calypso: walking bass, off-beat "plinks", a whistly tune, soft shaker.
  const BPM = 108;
  const S16 = 60 / BPM / 4;
  const CHORDS = [
    [48, [60, 64, 67]], [45, [57, 60, 64]], [41, [57, 60, 65]], [43, [59, 62, 67]],
    [48, [60, 64, 67]], [45, [57, 60, 64]], [38, [57, 62, 65]], [43, [59, 62, 67]],
  ];
  const _ = 0;
  const MELODY = [
    72, _, 76, 79, 76, _, 74, 72,
    69, _, 72, 76, 74, 72, 69, _,
    65, 69, 72, _, 74, 72, 69, 67,
    67, _, 71, 74, 72, _, 71, _,
    79, _, 76, _, 77, 76, 74, 72,
    76, _, 72, _, 69, 71, 72, 74,
    74, 77, 74, 72, 69, _, 72, 74,
    71, _, 67, _, 74, _, _, _,
  ];
  let wantMusic = false;
  let playing = false;
  let step = 0;
  let nextT = 0;
  let timer = 0;
  let calm = false; // lobby: no melody on odd loops, softer drums
  let loop = 0;

  function schedule() {
    if (!ctx || !playing) return;
    while (nextT < ctx.currentTime + 0.25) {
      const bar = Math.floor(step / 16) % 8;
      const s = step % 16;
      const swing = s % 2 ? S16 * 0.18 : 0;
      const t = nextT + swing;
      const [root, chord] = CHORDS[bar];
      // bass: root on 1, fifth on 3 (8th), octave bounce
      if (s === 0 || s === 8) note(t, { f: mtof(root), dur: S16 * 3, type: 'triangle', vol: 0.32, bus: musicBus });
      if (s === 6 || s === 14) note(t, { f: mtof(root + 7), dur: S16 * 1.5, type: 'triangle', vol: 0.22, bus: musicBus });
      if (s === 11) note(t, { f: mtof(root + 12), dur: S16, type: 'triangle', vol: 0.18, bus: musicBus });
      // off-beat chord plinks
      if (s === 2 || s === 6 || s === 10 || s === 14)
        chord.forEach(m => note(t, { f: mtof(m + 12), dur: S16 * 0.9, type: 'square', vol: 0.025, bus: musicBus, filter: 2200 }));
      // melody on 8ths
      if (s % 2 === 0 && !(calm && loop % 2)) {
        const m = MELODY[bar * 8 + s / 2];
        if (m) note(t, { f: mtof(m), dur: S16 * 1.8, type: calm ? 'triangle' : 'square', vol: calm ? 0.09 : 0.05, vib: 3, vibRate: 5, bus: musicBus, filter: 3000, attack: 0.01 });
      }
      // shaker and a soft kick
      noise(t, { dur: 0.03, vol: s % 4 === 2 ? 0.05 : 0.02, freq: 8000, q: 0.7, type: 'highpass', bus: musicBus });
      if (!calm && (s === 0 || s === 8)) note(t, { f: 140, to: 50, dur: 0.12, type: 'sine', vol: 0.3, bus: musicBus });
      nextT += S16;
      step++;
      if (step % 128 === 0) loop++;
    }
    timer = setTimeout(schedule, 80);
  }
  function startMusic() {
    if (!ctx || playing || muted) return;
    playing = true;
    nextT = ctx.currentTime + 0.1;
    schedule();
  }
  function stopMusic() {
    playing = false;
    clearTimeout(timer);
  }

  window.CTP_SOUND = Object.assign(
    {
      music(on, opts = {}) {
        wantMusic = on;
        calm = !!opts.calm;
        if (on) {
          init();
          if (ctx && ctx.state === 'running') startMusic();
        } else stopMusic();
      },
      mute(on) {
        muted = !!on;
        levels();
        if (!ctx) return;
        if (on) {
          stopMusic();
          ctx.suspend();
        } else {
          ctx.resume();
          if (wantMusic) startMusic();
        }
      },
    },
    FX
  );
})();

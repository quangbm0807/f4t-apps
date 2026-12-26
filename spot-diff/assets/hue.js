// Turns every colour of an SVG drawing by some degrees of hue (greys stay as they are).
window.SpotHue = (svg, deg) => {
  if (!deg) return svg;
  const turn = hex => {
    const h = hex.length === 3 ? hex.replace(/./g, '$&$&') : hex.slice(0, 6);
    const [r, g, b] = [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
    const hi = Math.max(r, g, b);
    const lo = Math.min(r, g, b);
    const d = hi - lo;
    if (!d) return `#${h}`;
    const l = (hi + lo) / 2;
    const s = d / (1 - Math.abs(2 * l - 1));
    const a = ((hi === r ? (g - b) / d + 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60 + deg) % 360;
    const f = n => {
      const k = (n + a / 30) % 12;
      const v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return Math.round(v * 255).toString(16).padStart(2, '0');
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  };
  return svg.replace(/(fill|stroke|stop-color)="#([0-9a-f]{3,6})"/gi, (m, k, c) => `${k}="${turn(c)}"`);
};

// Small canvas-drawing helpers shared by the stickers, papers and cards.
import { ICONS } from './icons.js';

export function canvas(w, h, fn) {
  const c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  if (fn) fn(c.getContext('2d'), c.width, c.height);
  return c;
}

let seed = 7;
export const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed & 0xfffffff) / 0x10000000; };

export function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }

export function icon(g, name, cx, cy, size, color) {
  const i = ICONS[name], s = size / i.size;
  g.save(); g.translate(cx - size / 2 + (i.dx || 0) * s, cy - size / 2 + (i.dy || 0) * s); g.scale(s, s);
  g.fillStyle = color; g.fill(new Path2D(i.path)); g.restore();
}

export function wrap(g, text, x, y, max, lh) {
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? line + ' ' + word : word;
    if (g.measureText(next).width > max && line) { g.fillText(line, x, y); y += lh; line = word; } else line = next;
  }
  g.fillText(line, x, y);
  return y + lh;
}

export function fit(g, text, font, size, max) {
  g.font = font.replace('$', size);
  const w = g.measureText(text).width;
  if (w > max) g.font = font.replace('$', Math.floor(size * max / w));
}

export function arcText(g, text, cx, cy, r, mid, inside) {
  g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
  const ws = [...text].map((c) => g.measureText(c).width + r * 0.012);
  let a = mid - (inside ? -1 : 1) * ws.reduce((p, c) => p + c, 0) / r / 2;
  [...text].forEach((c, i) => {
    const d = ws[i] / r, dir = inside ? -1 : 1; a += dir * d / 2;
    g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + dir * Math.PI / 2); g.fillText(c, 0, 0); g.restore();
    a += dir * d / 2;
  });
  g.restore();
}

export function hazard(g, x, y, w, h, step, a = '#f6b90a', b = '#17150f') {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.fillStyle = a; g.fillRect(x, y, w, h); g.fillStyle = b;
  for (let i = -h; i < w + h; i += step * 2) {
    g.beginPath(); g.moveTo(x + i, y + h); g.lineTo(x + i + h, y); g.lineTo(x + i + h + step, y); g.lineTo(x + i + step, y + h); g.fill();
  }
  g.restore();
}

// Unit PR-12. Original character: square head, bent antenna, wide visor, office suit.
export function robot(g, cx, cy, s, o = {}) {
  const ink = o.ink || '#17150f', shell = o.shell || '#f3efe4', glow = o.glow || '#ffc61a', lw = s * 0.035;
  g.save(); g.translate(cx, cy); g.lineWidth = lw; g.strokeStyle = ink; g.lineJoin = g.lineCap = 'round';
  const box = (x, y, w, h, r, f) => { rr(g, x * s, y * s, w * s, h * s, r * s); g.fillStyle = f; g.fill(); g.stroke(); };
  if (o.suit) {
    box(-0.12, 0.4, 0.24, 0.16, 0.03, '#8d8b84');
    g.beginPath(); g.moveTo(-0.72 * s, 1.2 * s); g.quadraticCurveTo(-0.72 * s, 0.6 * s, -0.3 * s, 0.54 * s); g.lineTo(0.3 * s, 0.54 * s); g.quadraticCurveTo(0.72 * s, 0.6 * s, 0.72 * s, 1.2 * s); g.closePath();
    g.fillStyle = o.suitColor || '#23211d'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-0.2 * s, 0.54 * s); g.lineTo(0, 1.0 * s); g.lineTo(0.2 * s, 0.54 * s); g.closePath(); g.fillStyle = '#fffdf6'; g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-0.06 * s, 0.56 * s); g.lineTo(0.06 * s, 0.56 * s); g.lineTo(0.07 * s, 0.86 * s); g.lineTo(0, 0.96 * s); g.lineTo(-0.07 * s, 0.86 * s); g.closePath(); g.fillStyle = glow; g.fill(); g.stroke();
  }
  g.beginPath(); g.moveTo(0.1 * s, -0.42 * s); g.lineTo(0.1 * s, -0.56 * s); g.lineTo(0.24 * s, -0.68 * s); g.stroke();
  g.beginPath(); g.arc(0.27 * s, -0.71 * s, 0.07 * s, 0, 7); g.fillStyle = '#e8402a'; g.fill(); g.stroke();
  box(-0.62, -0.13, 0.14, 0.3, 0.05, glow); box(0.48, -0.13, 0.14, 0.3, 0.05, glow);
  box(-0.52, -0.44, 1.04, 0.88, 0.2, shell);
  box(-0.4, -0.24, 0.8, 0.36, 0.17, '#17150f');
  g.fillStyle = glow;
  const e = o.look || [0, 0];
  for (const x of [-0.18, 0.18]) { g.beginPath(); g.arc((x + e[0]) * s, (-0.06 + e[1]) * s, (x < 0 ? 0.085 : 0.1) * s, 0, 7); g.fill(); }
  g.lineWidth = lw * 0.8; g.beginPath(); g.moveTo(-0.14 * s, 0.27 * s); g.quadraticCurveTo(0, 0.33 * s, 0.14 * s, 0.27 * s); g.stroke();
  g.restore();
}

// Tileable value noise, several octaves, 0..1
export function noise(n, cells, oct, sd = 1) {
  let s2 = sd * 7919 + 13; const r = () => { s2 = (s2 * 16807) % 2147483647; return s2 / 2147483647; };
  const out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const c = Math.min(cells << o, n), grid = new Float32Array(c * c).map(r); tot += amp;
    for (let y = 0; y < n; y++) {
      const fy = y / n * c, y0 = fy | 0, ty = fy - y0, sy = ty * ty * (3 - 2 * ty), y1 = (y0 + 1) % c;
      for (let x = 0; x < n; x++) {
        const fx = x / n * c, x0 = fx | 0, tx = fx - x0, sx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % c;
        const a = grid[y0 * c + x0], b = grid[y0 * c + x1], d = grid[y1 * c + x0], e = grid[y1 * c + x1];
        out[y * n + x] += amp * (a + (b - a) * sx + (d - a) * sy + (a - b - d + e) * sx * sy);
      }
    }
    amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

export function greyCanvas(f, n, lo, hi, tint = [1, 1, 1]) {
  return canvas(n, n, (g) => {
    const d = g.createImageData(n, n);
    for (let i = 0; i < f.length; i++) { const v = lo + (hi - lo) * f[i]; d.data.set([v * tint[0], v * tint[1], v * tint[2], 255], i * 4); }
    g.putImageData(d, 0, 0);
  });
}

export function normalCanvas(f, n, k) {
  return canvas(n, n, (g) => {
    const d = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (f[y * n + (x + 1) % n] - f[y * n + (x + n - 1) % n]) * k, dy = (f[((y + 1) % n) * n + x] - f[((y + n - 1) % n) * n + x]) * k;
      const l = 1 / Math.hypot(dx, dy, 1);
      d.data.set([(-dx * l * 0.5 + 0.5) * 255, (dy * l * 0.5 + 0.5) * 255, (l * 0.5 + 0.5) * 255, 255], (y * n + x) * 4);
    }
    g.putImageData(d, 0, 0);
  });
}

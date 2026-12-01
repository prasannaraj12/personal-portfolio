/**
 * Deterministic geometry for the twilight hero scene. Runs on the server only;
 * the output is static SVG path data (seeded RNG → identical every render).
 * Scene space: 1600 × 900, horizon at y = 600.
 */

export const SCENE = {
  w: 1600,
  h: 900,
  horizon: 600,
  sun: { cx: 1100, cy: 600, r: 250 },
} as const;

/** mulberry32 — tiny seeded PRNG. */
function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
const rect = (x: number, y: number, w: number, h: number) => `M${r1(x)} ${r1(y)}h${r1(w)}v${r1(h)}h${r1(-w)}z`;

/**
 * Downtown density: a tall cluster to the right of the sun, a smaller one to its
 * left, and a low "sightline" directly in front of the sun so it stays visible.
 */
const downtown = (x: number) => {
  const right = Math.exp(-(((x - 1440) / 170) ** 2));
  const left = 0.55 * Math.exp(-(((x - 760) / 150) ** 2));
  const sightline = 1 - 0.85 * Math.exp(-(((x - SCENE.sun.cx) / 230) ** 2));
  return Math.max(right, left) * sightline;
};

export interface SkylineLayer {
  silhouette: string;
  windows: { amber: string; cyan: string; coral: string };
  twinkles: { x: number; y: number; color: string }[];
}

export function buildSkyline(
  seed: number,
  opts: { minH: number; varH: number; boost: number; minW: number; varW: number; windows?: boolean },
): SkylineLayer {
  const rand = seeded(seed);
  const H = SCENE.horizon;
  const parts: string[] = [];
  const win = { amber: [] as string[], cyan: [] as string[], coral: [] as string[] };
  const twinkles: SkylineLayer["twinkles"] = [];

  let x = -40;
  while (x < SCENE.w + 40) {
    const w = opts.minW + rand() * opts.varW;
    const h = opts.minH + rand() * opts.varH + downtown(x + w / 2) * opts.boost * (0.45 + rand() * 0.55);
    const top = H - h;
    parts.push(rect(x, top, w, h + 1));

    // Art-deco crowns & spires on the taller towers
    const crown = rand();
    if (h > 170 && crown < 0.4) {
      parts.push(rect(x + w * 0.15, top - 12, w * 0.7, 12));
      parts.push(rect(x + w * 0.3, top - 22, w * 0.4, 10));
      if (rand() < 0.65) parts.push(rect(x + w / 2 - 1, top - 22 - 46, 2, 46));
    } else if (h > 110 && crown < 0.6) {
      parts.push(rect(x + w * 0.28, top - 8, w * 0.44, 8));
    }

    if (opts.windows) {
      for (let wy = top + 10; wy < H - 10; wy += 13) {
        for (let wx = x + 6; wx < x + w - 8; wx += 9) {
          const roll = rand();
          if (roll > 0.075) continue;
          const pick = rand();
          const bucket = pick < 0.7 ? win.amber : pick < 0.9 ? win.cyan : win.coral;
          if (rand() < 0.04) {
            twinkles.push({ x: r1(wx), y: r1(wy), color: bucket === win.cyan ? "#38E8FF" : "#FFB347" });
          } else {
            bucket.push(rect(wx, wy, 3.2, 5));
          }
        }
      }
    }

    x += w + (rand() < 0.25 ? rand() * 12 : -2);
  }

  return {
    silhouette: parts.join(""),
    windows: { amber: win.amber.join(""), cyan: win.cyan.join(""), coral: win.coral.join("") },
    twinkles,
  };
}

/** Feathered palm silhouette as a single path. */
export function buildPalm(seed: number, baseX: number, baseY: number, height: number, lean: number, scale = 1): string {
  const rand = seeded(seed);
  const parts: string[] = [];

  // Trunk: tapered quadratic curve
  const B = { x: baseX, y: baseY };
  const C = { x: baseX + lean * 0.15, y: baseY - height * 0.55 };
  const T = { x: baseX + lean, y: baseY - height };
  const q = (t: number, a: number, b: number, c: number) => (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c;
  const left: string[] = [];
  const right: string[] = [];
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const px = q(t, B.x, C.x, T.x);
    const py = q(t, B.y, C.y, T.y);
    const dx = 2 * (1 - t) * (C.x - B.x) + 2 * t * (T.x - C.x);
    const dy = 2 * (1 - t) * (C.y - B.y) + 2 * t * (T.y - C.y);
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const half = ((26 - 16 * t) * scale) / 2 + (i % 3 === 0 ? 1.2 * scale : 0); // ringed bark
    left.push(`${r1(px + nx * half)} ${r1(py + ny * half)}`);
    right.unshift(`${r1(px - nx * half)} ${r1(py - ny * half)}`);
  }
  parts.push(`M${left.join("L")}L${right.join("L")}Z`);

  // Fronds
  const angles = [-172, -148, -122, -96, -70, -44, -18, 8, 196];
  for (const deg of angles) {
    const a = ((deg + (rand() - 0.5) * 10) * Math.PI) / 180;
    const L = (150 + rand() * 70) * scale;
    const dir = { x: Math.cos(a), y: Math.sin(a) };
    const droop = L * (0.18 + 0.5 * dir.x * dir.x);
    const E = { x: T.x + dir.x * L, y: T.y + dir.y * L + droop };
    const M = { x: T.x + dir.x * L * 0.55, y: T.y + dir.y * L * 0.55 - L * 0.12 };

    // Rachis (spine) as a thin crescent
    const nx = -(E.y - T.y) / L;
    const ny = (E.x - T.x) / L;
    const w = 4.5 * scale;
    parts.push(
      `M${r1(T.x)} ${r1(T.y)}Q${r1(M.x + nx * w)} ${r1(M.y + ny * w)} ${r1(E.x)} ${r1(E.y)}Q${r1(M.x - nx * w)} ${r1(M.y - ny * w)} ${r1(T.x)} ${r1(T.y)}Z`,
    );

    // Leaflets hanging off both sides
    for (let t = 0.14; t < 0.98; t += 0.085) {
      const px = q(t, T.x, M.x, E.x);
      const py = q(t, T.y, M.y, E.y);
      const tx = 2 * (1 - t) * (M.x - T.x) + 2 * t * (E.x - M.x);
      const ty = 2 * (1 - t) * (M.y - T.y) + 2 * t * (E.y - M.y);
      const tl = Math.hypot(tx, ty) || 1;
      const ux = tx / tl;
      const uy = ty / tl;
      const leafLen = L * 0.24 * (1 - t * 0.55);
      for (const side of [1, -1]) {
        let lx = -uy * side + ux * 0.55;
        let ly = ux * side + uy * 0.55 + 0.9;
        const ll = Math.hypot(lx, ly) || 1;
        lx /= ll;
        ly /= ll;
        const base = 3.2 * scale;
        parts.push(
          `M${r1(px - ux * base)} ${r1(py - uy * base)}L${r1(px + ux * base)} ${r1(py + uy * base)}L${r1(px + lx * leafLen)} ${r1(py + ly * leafLen)}Z`,
        );
      }
    }
  }

  // Coconuts
  for (let i = 0; i < 3; i++) {
    const cx = T.x + (i - 1) * 9 * scale;
    const cy = T.y + 10 * scale + (i % 2) * 5 * scale;
    const rr = 6.5 * scale;
    parts.push(`M${r1(cx - rr)} ${r1(cy)}a${r1(rr)} ${r1(rr)} 0 1 0 ${r1(rr * 2)} 0a${r1(rr)} ${r1(rr)} 0 1 0 ${r1(-rr * 2)} 0z`);
  }

  return parts.join("");
}

export function buildStars(seed: number, count: number) {
  const rand = seeded(seed);
  return Array.from({ length: count }, () => ({
    x: r1(rand() * SCENE.w),
    y: r1(Math.pow(rand(), 1.4) * 430),
    r: r1(0.5 + rand() * 1.2),
    o: r1(0.25 + rand() * 0.65),
    twinkle: rand() < 0.14,
  }));
}

/** Sun reflection strips on the water, spacing widening toward the viewer. */
export function buildReflection(seed: number) {
  const rand = seeded(seed);
  const strips: { x: number; y: number; w: number; h: number; o: number }[] = [];
  let y = SCENE.horizon + 6;
  for (let i = 0; y < SCENE.h - 10; i++) {
    const w = 400 * (1 - i / 22) * (0.65 + rand() * 0.35);
    const h = 2 + i * 0.45;
    strips.push({
      x: r1(SCENE.sun.cx - w / 2 + (rand() - 0.5) * 30),
      y: r1(y),
      w: r1(w),
      h: r1(h),
      o: r1(Math.max(0.12, 0.85 - i * 0.045)),
    });
    y += 6 + i * 2.2;
  }
  return strips;
}

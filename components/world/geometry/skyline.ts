import { seeded } from "@/lib/seeded";
import { DESIGN, designAzimuth, designHeight, pxToMetres } from "../framing";
import { downtown } from "@/components/experience/hero/scene-geometry";

/**
 * City blocks for the 3D skyline.
 *
 * The core of each layer replays the SVG generator (same seeds, same random
 * call order, same downtown density curve), so in the hero framing the 3D
 * silhouettes line up with the 2D ones. Each design-space rectangle is then
 * pushed out to a real distance and given depth. Extra blocks are generated
 * beyond the 1600 px design frame (different seed) so wider crops, phones and
 * camera moves never run out of city.
 */

export interface Block {
  /** world-space centre of the footprint */
  x: number;
  z: number;
  /** bottom / top heights (m) */
  y0: number;
  y1: number;
  /** width, depth (m) */
  w: number;
  d: number;
  /** rotation about Y so the front face looks at the eye */
  rotY: number;
  seed: number;
  /** 0 = no windows, otherwise the building's occupancy (share of floors lit) */
  windows: number;
  /** metres per design px at this distance (window grid scale) */
  px: number;
}

export interface LayerOptions {
  minH: number;
  varH: number;
  boost: number;
  minW: number;
  varW: number;
  windows?: boolean;
  /** Height-density curve across the design frame (default: the SVG downtown curve). */
  profile?: (x: number) => number;
}

export interface LayerConfig extends LayerOptions {
  seed: number;
  /** seed for the out-of-frame extensions */
  extSeed: number;
  distance: number;
  /** ± random variation in distance (m), gives the layer real depth */
  depthJitter: number;
  /** keep this fraction of blocks (adaptive density); the in-frame core is always kept */
  density: number;
  /** spires above this design height get an aviation light */
  beaconAbove?: number;
  /**
   * Replay the SVG generator for the in-frame core (default true). Layers that
   * do not exist in the SVG (haze, waterfront) set this false.
   */
  matchSvg?: boolean;
  /** Add setbacks and rooftop plant to the bodies. */
  detail?: boolean;
  /** Only keep buildings whose centre falls inside these design-x ranges. */
  ranges?: [number, number][];
}

export interface SkylineLayer {
  blocks: Block[];
  beacons: { x: number; y: number; z: number; phase: number }[];
}

interface Rect {
  x: number;
  top: number;
  w: number;
  h: number;
  body: boolean;
  spire?: boolean;
}

/** Same rules as buildSkyline() in scene-geometry.ts, returning rectangles instead of path data. */
function designRects(seed: number, opts: LayerOptions, fromX: number, toX: number, consumeWindows: boolean): Rect[][] {
  const rand = seeded(seed);
  const H = DESIGN.horizon;
  const buildings: Rect[][] = [];
  let x = fromX;
  while (x < toX) {
    const parts: Rect[] = [];
    const w = opts.minW + rand() * opts.varW;
    const h = opts.minH + rand() * opts.varH + (opts.profile ?? downtown)(x + w / 2) * opts.boost * (0.45 + rand() * 0.55);
    const top = H - h;
    parts.push({ x, top, w, h: h + 1, body: true });

    const crown = rand();
    if (h > 170 && crown < 0.4) {
      parts.push({ x: x + w * 0.15, top: top - 12, w: w * 0.7, h: 12, body: false });
      parts.push({ x: x + w * 0.3, top: top - 22, w: w * 0.4, h: 10, body: false });
      if (rand() < 0.65) parts.push({ x: x + w / 2 - 1, top: top - 22 - 46, w: 2, h: 46, body: false, spire: true });
    } else if (h > 110 && crown < 0.6) {
      parts.push({ x: x + w * 0.28, top: top - 8, w: w * 0.44, h: 8, body: false });
    }

    // Keep the random stream in step with the SVG generator (it rolls per window).
    if (consumeWindows) {
      for (let wy = top + 10; wy < H - 10; wy += 13) {
        for (let wx = x + 6; wx < x + w - 8; wx += 9) {
          if (rand() > 0.075) continue;
          rand();
          rand();
        }
      }
    }

    buildings.push(parts);
    x += w + (rand() < 0.25 ? rand() * 12 : -2);
  }
  return buildings;
}

export function buildSkylineLayer(cfg: LayerConfig): SkylineLayer {
  const jitter = seeded(cfg.seed * 7919 + 1);
  const keep = seeded(cfg.seed * 104729 + 3);

  const matchSvg = cfg.matchSvg ?? true;
  const core = designRects(cfg.seed, cfg, -40, DESIGN.w + 40, matchSvg && !!cfg.windows);
  const left = designRects(cfg.extSeed, cfg, -900, -40, false);
  const right = designRects(cfg.extSeed + 1, cfg, DESIGN.w + 40, DESIGN.w + 900, false);

  const blocks: Block[] = [];
  const beacons: SkylineLayer["beacons"] = [];

  const add = (building: Rect[], isCore: boolean) => {
    if (!isCore && keep() > cfg.density) return;
    const body = building[0];
    const cx = body.x + body.w / 2;
    if (cfg.ranges && !cfg.ranges.some(([a, b]) => cx >= a && cx <= b)) return;
    const distance = cfg.distance + (jitter() - 0.5) * 2 * cfg.depthJitter;
    const az = designAzimuth(cx);
    const px = pxToMetres(distance);
    const depth = body.w * px * (0.7 + jitter() * 0.9);
    const seed = Math.floor(jitter() * 1000); // integer: hashed per pixel in the shader
    const occupancy = cfg.windows ? 0.35 + jitter() * 0.65 : 0;
    // local axes of a block that faces the eye
    const right = { x: Math.cos(az), z: Math.sin(az) };
    const fwd = { x: -Math.sin(az), z: Math.cos(az) }; // toward the eye

    const push = (b: Omit<Block, "rotY" | "seed" | "px">) => blocks.push({ ...b, rotY: -az, seed, px });

    for (const r of building) {
      const rcx = r.x + r.w / 2;
      const raz = designAzimuth(rcx);
      const bx = Math.sin(raz) * distance;
      const bz = -Math.cos(raz) * distance;
      const y1 = designHeight(rcx, r.top, distance);
      const y0 = r.body ? -2 : designHeight(rcx, r.top + r.h, distance);
      const w = Math.max(r.w * px, 0.6);
      const d = r.spire ? w : r.body ? depth : depth * (r.w / body.w);
      const tall = DESIGN.horizon - r.top;

      if (r.body && cfg.detail && building.length === 1 && tall > 140 && jitter() < 0.45) {
        // Setback tower: a podium with a narrower shaft on top
        const split = y0 + (y1 - y0) * (0.5 + jitter() * 0.25);
        const shift = (jitter() - 0.5) * w * 0.2;
        push({ x: bx, z: bz, y0, y1: split, w, d, windows: occupancy });
        push({
          x: bx + right.x * shift,
          z: bz + right.z * shift,
          y0: split,
          y1,
          w: w * (0.68 + jitter() * 0.14),
          d: d * 0.8,
          windows: occupancy,
        });
      } else {
        push({ x: bx, z: bz, y0, y1, w, d, windows: r.body ? occupancy : 0 });
      }

      if (r.body && cfg.detail) {
        // Rooftop plant: a few low boxes, set back from the front edge
        const units = Math.floor(jitter() * 3);
        for (let u = 0; u < units; u++) {
          const uw = w * (0.12 + jitter() * 0.16);
          const ox = (jitter() - 0.5) * (w - uw) * 0.8;
          const oz = -(jitter() * 0.5) * d * 0.6;
          push({
            x: bx + right.x * ox + fwd.x * oz,
            z: bz + right.z * ox + fwd.z * oz,
            y0: y1 - 0.2,
            y1: y1 + 1.2 + jitter() * 2.6 * (distance / 560),
            w: uw,
            d: uw * (0.8 + jitter() * 0.8),
            windows: 0,
          });
        }
      }

      if (cfg.beaconAbove !== undefined && (r.spire || (r.body && tall > cfg.beaconAbove && building.length === 1))) {
        beacons.push({ x: bx, y: y1 + 0.6, z: bz, phase: jitter() * 6.28 });
      }
    }
  };

  core.forEach((b) => add(b, true));
  left.forEach((b) => add(b, false));
  right.forEach((b) => add(b, false));

  return { blocks, beacons };
}

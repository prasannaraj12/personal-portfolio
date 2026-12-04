/**
 * Adaptive quality for the 3D world. Pure browser checks, no three.js import,
 * so this runs before the WebGL bundle is requested.
 *
 *   high   — desktop-class GPU: full city, real water reflections (½ res), AA, DPR ≤ 2
 *   medium — capable laptops/tablets: ~70% density, reflections at 35 %, AA, DPR ≤ 1.25
 *   low    — phones / weak devices: ~45% density, mirrored-mesh reflections, DPR ≤ 1.5
 *   off    — no WebGL, Save-Data, or forced: the SVG scene stays
 *
 * Override for testing: ?world=high | medium | low | off
 */

export type WorldTier = "high" | "medium" | "low" | "off";

export interface TierSettings {
  /** Device-pixel-ratio range handed to the renderer. */
  dpr: [number, number];
  antialias: boolean;
  /** Multiplier on building / star / cloud counts. */
  density: number;
  /** Water reflections: a real planar reflection render (at this fraction of the
   *  canvas resolution), or the cheap mirrored-skyline meshes. */
  reflections: { planar: true; scale: number } | { planar: false; mirrored: boolean };
  palms: number;
}

export const TIER_SETTINGS: Record<Exclude<WorldTier, "off">, TierSettings> = {
  high: { dpr: [1, 2], antialias: true, density: 1, reflections: { planar: true, scale: 0.5 }, palms: 4 },
  // Integrated laptop GPUs (Intel UHD/Iris) land here, with a modest pixel-ratio
  // ceiling. MSAA stays on: the camera is never still (idle drift, pointer
  // parallax), and without it thin geometry — the quay's lamp posts, its edges,
  // spires — crawls and visibly vibrates. Measured on Intel UHD at DPR 1.25:
  // ~+2 ms GPU per frame, still well inside 60 fps; the frame budget's first
  // step (lower pixel ratio) also cuts the MSAA cost if a GPU can't keep up.
  medium: { dpr: [1, 1.25], antialias: true, density: 0.72, reflections: { planar: true, scale: 0.35 }, palms: 3 },
  low: { dpr: [1, 1.5], antialias: false, density: 0.45, reflections: { planar: false, mirrored: true }, palms: 2 },
};

const ORDER: WorldTier[] = ["high", "medium", "low", "off"];

/** One step down the ladder (used by the runtime performance monitor). */
export function lowerTier(tier: WorldTier): WorldTier {
  return ORDER[Math.min(ORDER.indexOf(tier) + 1, ORDER.length - 1)];
}

function webglSupport(): { api: "webgl2" | "webgl"; renderer: string } | null {
  try {
    const canvas = document.createElement("canvas");
    const opts = { failIfMajorPerformanceCaveat: true } as WebGLContextAttributes;
    const gl2 = canvas.getContext("webgl2", opts);
    const gl = gl2 ?? canvas.getContext("webgl", opts);
    if (!gl) return null;
    let renderer = "";
    try {
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    } catch {
      /* renderer string is optional */
    }
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { api: gl2 ? "webgl2" : "webgl", renderer };
  } catch {
    /* fall through */
  }
  return null;
}

/** Integrated laptop graphics: strong enough for the city, but fill-rate bound. */
const INTEGRATED = /intel|uhd graphics|iris|hd graphics|radeon\(tm\) graphics|vega \d+ graphics/i;

/** Tier forced with ?world=…, or null. */
export function forcedTier(): WorldTier | null {
  if (typeof window === "undefined") return null;
  const forced = new URLSearchParams(window.location.search).get("world");
  return forced && (ORDER as string[]).includes(forced) ? (forced as WorldTier) : null;
}

export function detectTier(): WorldTier {
  if (typeof window === "undefined") return "off";

  const forced = forcedTier();
  if (forced) return forced;

  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };
  if (nav.connection?.saveData) return "off";

  const gl = webglSupport();
  if (!gl) return "off";

  const cores = nav.hardwareConcurrency ?? 4;
  const memory = nav.deviceMemory ?? 8;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 600;

  if (coarse || small || cores <= 4 || memory <= 4 || gl.api === "webgl") return "low";
  if (INTEGRATED.test(gl.renderer)) return "medium";
  // navigator.deviceMemory is capped at 8 by browsers, so 8 means "8 or more".
  if (cores >= 8 && memory >= 8) return "high";
  return "medium";
}

export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

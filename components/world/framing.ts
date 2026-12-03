import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { SCENE } from "@/components/experience/hero/scene-geometry";

/**
 * The SVG hero is drawn in a 1600 × 900 "design frame" with the horizon at
 * y = 600 and the sun centred at (1100, 600). The 3D world is built through a
 * *design camera* whose projection reproduces that frame exactly, so every
 * design-space coordinate (a building, a cloud, a palm) maps to a 3D position
 * along the same ray. On screen, both renderings line up pixel-for-pixel, which
 * is what lets the SVG fallback cross-fade into WebGL without a jump.
 *
 * World units are metres. The eye sits 4 m above the water, looking toward −Z.
 */

export const DESIGN = {
  w: SCENE.w,
  h: SCENE.h,
  horizon: SCENE.horizon,
  sun: SCENE.sun,
  /** Vertical field of view of the design frame (degrees). */
  vfov: 40,
  /** Eye height above the water (m). */
  eye: 4,
} as const;

export const TAN_HALF = Math.tan(MathUtils.degToRad(DESIGN.vfov / 2));
/** Design pixels per unit of tangent — i.e. px per metre at 1 m distance. */
export const FOCAL_PX = DESIGN.h / 2 / TAN_HALF;
/** Camera pitch that puts the horizon at y = 600 (one third up from the bottom). */
export const PITCH = Math.atan(TAN_HALF * ((DESIGN.horizon - DESIGN.h / 2) / (DESIGN.h / 2)));

export const EYE = new Vector3(0, DESIGN.eye, 0);

const designCam = new PerspectiveCamera(DESIGN.vfov, DESIGN.w / DESIGN.h, 0.1, 10000);
designCam.position.copy(EYE);
designCam.rotation.order = "YXZ";
designCam.rotation.x = PITCH;
designCam.updateMatrixWorld(true);

/** Unit ray from the eye through a design-frame pixel (values outside 0–1600/0–900 are fine). */
export function designRay(x: number, y: number, out = new Vector3()): Vector3 {
  out.set(x / (DESIGN.w / 2) - 1, 1 - y / (DESIGN.h / 2), 0.5).unproject(designCam);
  return out.sub(designCam.position).normalize();
}

/** Point on the design ray at a given horizontal distance from the eye. */
export function designPoint(x: number, y: number, distance: number, out = new Vector3()): Vector3 {
  const dir = designRay(x, y, out);
  const s = distance / Math.hypot(dir.x, dir.z);
  return dir.multiplyScalar(s).add(EYE);
}

/** World height (y) at which design row `y` sits, for something at `distance`. */
export function designHeight(x: number, y: number, distance: number): number {
  return designPoint(x, y, distance, tmp).y;
}
const tmp = new Vector3();

/** Horizontal azimuth (radians, + is to the right / +X) of a design column on the horizon. */
export function designAzimuth(x: number): number {
  const dir = designRay(x, DESIGN.horizon, tmp);
  return Math.atan2(dir.x, -dir.z);
}

/** Metres covered by one design pixel at a given distance. */
export const pxToMetres = (distance: number) => distance / FOCAL_PX;

/** Sun: direction, azimuth and angular radius. */
export const SUN_DIR = designRay(DESIGN.sun.cx, DESIGN.sun.cy).clone();
SUN_DIR.y = 0;
SUN_DIR.normalize();
export const SUN_AZIMUTH = Math.atan2(SUN_DIR.x, -SUN_DIR.z);
export const SUN_ANGULAR_RADIUS = Math.atan(DESIGN.sun.r / FOCAL_PX);

/** Portrait framing: design px visible across the screen, and where the horizon sits (fraction of height). */
export const PORTRAIT = { width: 820, horizonAt: 0.26, focusX: DESIGN.w * 0.68 } as const;

/**
 * Which part of the design frame a viewport shows.
 *
 * Landscape: the SVG's own rule (`preserveAspectRatio="xMidYMax slice"`) —
 * cover-fit, bottom-anchored, centred on x = 800.
 * Portrait: the hero copy fills most of a phone screen, so the sunset is
 * lifted into the band above the name (horizon at 26 % of the height, the sun
 * about 60 % of the width) and the dark water sits behind the text. The SVG
 * fallback uses the same numbers (see "Portrait framing" in globals.css).
 */
export function viewportCrop(width: number, height: number) {
  if (width / height < 1) {
    const scale = width / PORTRAIT.width;
    const h = height / scale;
    return { x: PORTRAIT.focusX - PORTRAIT.width / 2, y: DESIGN.horizon - PORTRAIT.horizonAt * h, w: PORTRAIT.width, h };
  }
  const scale = Math.max(width / DESIGN.w, height / DESIGN.h);
  const w = width / scale;
  const h = height / scale;
  return { x: DESIGN.w / 2 - w / 2, y: DESIGN.h - h, w, h };
}

/** Configure a camera to render the given viewport exactly like the design frame. */
export function applyDesignProjection(camera: PerspectiveCamera, width: number, height: number) {
  const crop = viewportCrop(width, height);
  camera.fov = DESIGN.vfov;
  camera.aspect = DESIGN.w / DESIGN.h;
  camera.near = 0.5;
  camera.far = 12000;
  camera.setViewOffset(DESIGN.w, DESIGN.h, crop.x, crop.y, crop.w, crop.h);
  camera.updateProjectionMatrix();
}

/**
 * Raw sRGB components of a hex colour as a Vector3 uniform. (THREE.Color would
 * convert to linear space; this canvas outputs untransformed sRGB so the
 * palette matches the CSS/SVG exactly.)
 */
export function srgb(hex: string): Vector3 {
  const n = parseInt(hex.replace("#", ""), 16);
  return new Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/** GLSL vec3 literal from a hex colour, in sRGB (the canvas renders untransformed sRGB). */
export function glslColor(hex: string): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => (v / 255).toFixed(4));
  return `vec3(${c.join(", ")})`;
}

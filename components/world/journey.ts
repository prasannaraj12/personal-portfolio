import { CatmullRomCurve3, MathUtils, Vector3 } from "three";
import { DESIGN, EYE, PITCH } from "./framing";
import { DISTRICT_VIEW } from "@/lib/district/layout";

/**
 * The camera's route through the night — one viewpoint per chapter.
 * Positions are metres (the eye starts 4 m above the bay at the origin, the
 * downtown skyline is ~560 m ahead). yaw: + turns left; pitch: + looks up.
 * Chapter districts (rooftop, monoliths, gantries, harbor) are built around
 * these points in later milestones.
 */
export interface Viewpoint {
  pos: [number, number, number];
  yaw: number;
  pitch: number;
}

const deg = MathUtils.degToRad;

export const VIEWPOINTS: Viewpoint[] = [
  // 1 · The Bay — the home frame (identical to the SVG design camera)
  { pos: [EYE.x, EYE.y, EYE.z], yaw: 0, pitch: PITCH },
  // 2 · The Rooftop — high above the bay at blue hour, looking down over the city
  { pos: [55, 62, -150], yaw: deg(4), pitch: deg(-5) },
  // 3 · The Signal District — high over the Project District, every building in view
  { pos: DISTRICT_VIEW.pos, yaw: DISTRICT_VIEW.yaw, pitch: DISTRICT_VIEW.pitch },
  // 4 · The Neon Strip — down at street height on the waterfront, turned along the lit facades
  { pos: [12, 5, -262], yaw: deg(34), pitch: deg(2) },
  // 5 · The Coast Road — swung left along the shore
  { pos: [-70, 7, -210], yaw: deg(28), pitch: deg(3) },
  // 6 · The Harbor — low, wide, the far city on the left
  { pos: [-40, 6, -70], yaw: deg(16), pitch: deg(5) },
  // 7 · The Pier — back on the bay's axis, facing the sunrise
  { pos: [0, 3.2, 20], yaw: 0, pitch: PITCH },
];

const path = new CatmullRomCurve3(
  VIEWPOINTS.map((v) => new Vector3(...v.pos)),
  false,
  "centripetal",
  0.5,
);

/** Smooth, slow-in slow-out between viewpoints. */
const ease = (t: number) => t * t * (3 - 2 * t);

/** Camera pose at a journey value (0 … 6). */
export function sampleJourney(journey: number, outPos: Vector3) {
  const j = MathUtils.clamp(journey, 0, VIEWPOINTS.length - 1);
  const i = Math.min(Math.floor(j), VIEWPOINTS.length - 2);
  const f = ease(j - i);
  path.getPoint((i + f) / (VIEWPOINTS.length - 1), outPos);
  const a = VIEWPOINTS[i];
  const b = VIEWPOINTS[i + 1];
  return { yaw: MathUtils.lerp(a.yaw, b.yaw, f), pitch: MathUtils.lerp(a.pitch, b.pitch, f) };
}

/** Time of day from the journey — shared with the scroll engine (no three.js there). */
export { timeOfDay } from "@/lib/world/clock";

export const DESIGN_ASPECT = DESIGN.w / DESIGN.h;

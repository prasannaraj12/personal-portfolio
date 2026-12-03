/**
 * Where the rooftop billboard sits in the shot, in design-frame pixels
 * (1600 × 900, as seen from the rooftop viewpoint), and when it is on stage.
 * The painted fallback (HeroScene) draws its billboard in the same place.
 */
export const ROOFTOP_BILLBOARD = {
  /** centre of the poster in the design frame */
  px: 1185,
  py: 515,
  /** horizontal distance from the camera (m) */
  forward: 46,
  /** poster size (m) — 5 : 2 */
  width: 16,
  height: 6.4,
  /** extra turn away from square-on (radians): + lets the right side recede a little */
  turn: 0.18,
} as const;

const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * When each part is on stage (journey 0 … 6).
 * - street: the building across the street and its billboard. Dissolves in
 *   while it is still far off (the bay frame stays exactly as approved) and out
 *   as the camera sets off toward the waterfront — before the flight path
 *   passes beside it, so it never fills the screen behind the Projects heading.
 * - lights: the billboard's uplights switch on as the camera climbs.
 * - roof: our own roof edge, water tower and mast — only near the rooftop pose,
 *   since the camera climbs up beside that building.
 */
export function rooftopVisibility(journey: number) {
  return {
    street: smoothstep(0.08, 0.4, journey) * (1 - smoothstep(1.12, 1.32, journey)),
    lights: smoothstep(0.35, 0.85, journey),
    roof: smoothstep(0.78, 0.96, journey) * (1 - smoothstep(1.06, 1.25, journey)),
  };
}

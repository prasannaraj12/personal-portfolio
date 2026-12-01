/**
 * PR Horizon Monogram — original mark.
 * A geometric "P" and "R" standing on a horizon line in front of a slatted
 * setting sun, with three reflection strokes on the water below.
 * All coordinates live in a 200×200 viewBox.
 */
export const MONOGRAM = {
  viewBox: "0 0 200 200",
  stroke: 9,
  horizonY: 148,
  horizon: "M14 148 H186",
  sun: { cx: 100, cy: 148, r: 66 },
  /** Horizontal gaps cut out of the lower sun (y, height) — widen toward the horizon. */
  sunSlits: [
    [118, 3],
    [128, 4],
    [138, 5.5],
  ] as const,
  letterP: "M44 148 V52 H70 A22 22 0 0 1 70 96 H44",
  letterR: "M110 148 V52 H134 A22 22 0 0 1 134 96 H110 M126 96 L156 148",
  reflections: ["M64 161 H136", "M78 172 H122", "M91 183 H109"],
} as const;

export const MONOGRAM_COLORS = {
  sunTop: "#FFB347",
  sunBottom: "#FF5E6C",
  letters: "#F8F7F4",
  horizon: "#F8F7F4",
  reflection: "#38E8FF",
} as const;

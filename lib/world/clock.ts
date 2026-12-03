import { CHAPTERS } from "@/lib/chapters";

/**
 * The night's clock — pure maths, no three.js, so the always-loaded scroll
 * engine and the progress line can use it without pulling in the 3D bundle.
 *
 * journey: 0 … 6, one step per chapter (integer = a chapter's reading pose).
 */

const smoothstep = (x: number, a: number, b: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Golden hour at the bay → full night by the Signal District → first light at the pier. */
export function timeOfDay(journey: number) {
  return { dusk: smoothstep(journey, 0, 2), dawn: smoothstep(journey, 4.7, 6) };
}

/** 0 at sunset … 1 deep night … back toward 0 at sunrise (for moon/sun marker, stars). */
export function nightness(journey: number) {
  const { dusk, dawn } = timeOfDay(journey);
  return dusk * (1 - dawn);
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};
/** Minutes after 18:00, so the night runs forward through midnight. */
const STOPS = CHAPTERS.map((c) => {
  const m = toMin(c.time);
  return m < 18 * 60 ? m + 24 * 60 : m;
});

/** The clock at a journey value, interpolated between chapter times: "21:30". */
export function clockAt(journey: number) {
  const j = Math.min(STOPS.length - 1, Math.max(0, journey));
  const i = Math.min(Math.floor(j), STOPS.length - 2);
  const mins = Math.round(STOPS[i] + (STOPS[i + 1] - STOPS[i]) * (j - i)) % (24 * 60);
  return `${String(Math.floor(mins / 60)).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
}

/** Nearest chapter at a journey value. */
export function chapterAt(journey: number) {
  return CHAPTERS[Math.min(CHAPTERS.length - 1, Math.max(0, Math.round(journey)))];
}

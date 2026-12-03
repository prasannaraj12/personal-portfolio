/**
 * Mutable, React-free state shared between the DOM (pointer, scroll, intro) and
 * the render loop. Written by WorldStage, read every frame inside the canvas —
 * nothing here triggers React re-renders.
 */
export const worldState = {
  /** Pointer position, −1 … 1 from the viewport centre (0 on touch devices). */
  pointer: { x: 0, y: 0 },
  /**
   * Position along the night: 0 = chapter 1 (the bay) … 6 = chapter 7 (the pier).
   * Integer values are the chapters' reading positions; the camera travels in
   * between. Written by the scroll engine.
   */
  journey: 0,
  /** Inside the Projects chapter: 0 … 9, the project in view (continuous). (Before the district; no longer written.) */
  projectStop: 0,
  /**
   * The Project District (Projects chapter): the selected building (0 … 9),
   * the hovered one (−1: none) and whether the detail panel is open (the camera
   * then steps aside so the city stays visible beside the panel).
   */
  district: { selected: 0, hover: -1, open: false },
  /** prefers-reduced-motion: no ambient animation, no camera drift. */
  reduced: false,
  /**
   * Runtime quality step within the current tier (0 = full). Raised by the frame
   * budget in small, cheap steps — pixel ratio, reflection resolution and
   * sharpness, then the planar reflection off — without rebuilding the scene.
   */
  budget: 0,
  /** The world was ready while the intro was still playing: hold the arrival pose. */
  awaitingArrival: false,
  /** performance.now() when the intro handed off and the arrival move started (−1 = not yet). */
  arrivalAt: -1,
};

/** The eased pointer (−1 … 1), written by the camera rig, read by ParallaxLayer. */
export const parallax = { x: 0, y: 0 };

/** The journey as the camera actually shows it (damped), written by the camera rig. Chapter scenes follow this. */
export const cameraJourney = { value: 0 };

/** Scene time in seconds. Frozen under reduced motion. */
export const worldClock = { time: 0 };

/**
 * Uniforms shared by every world material (the same objects are referenced by
 * each ShaderMaterial), advanced once per frame by the camera rig.
 */
export const sharedUniforms = {
  uTime: { value: 0 },
  uDpr: { value: 1 },
  /** 0 golden hour → 1 full night */
  uDusk: { value: 0 },
  /** 0 night → 1 first light (the final chapter) */
  uDawn: { value: 0 },
};

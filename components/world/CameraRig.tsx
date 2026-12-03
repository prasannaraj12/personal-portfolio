"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { MathUtils, type PerspectiveCamera, Vector3 } from "three";
import { applyDesignProjection } from "./framing";
import { sampleJourney, timeOfDay, VIEWPOINTS } from "./journey";
import { DISTRICT_PANEL_SHIFT } from "@/lib/district/layout";
import { cameraJourney, parallax, sharedUniforms, worldClock, worldState } from "./state";

/** easeOutExpo-ish, the site's --ease-cinematic (0.16, 1, 0.3, 1) */
const cinematic = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const ARRIVAL_MS = 2800;

/**
 * The camera. Its base pose comes from the journey (scroll position → one of
 * seven chapter viewpoints, travelling between them), and the time of day
 * follows the same value. On top of that, small damped offsets:
 *
 *   arrival  — after the intro, ease back from a few metres over the bay
 *   projects — over the Project District; steps aside while a project panel is open
 *   pointer  — the camera drifts against it; depth bands (ParallaxLayer) add a
 *              graded turn. Translation only, so the sun and stars never move.
 *   idle     — a slow drift so the frame is never frozen
 *
 * Reduced motion: no travel, no drift — the camera cuts to the chapter in view
 * and the scene renders on demand.
 */
export function CameraRig() {
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const smooth = useRef({ px: 0, py: 0, journey: -1, stop: 0 });
  const pos = useRef(new Vector3());

  useLayoutEffect(() => {
    const camera = get().camera as PerspectiveCamera;
    camera.rotation.order = "YXZ";
    camera.layers.enable(1); // main-camera-only effects (see SunGlow)
    applyDesignProjection(camera, width, height);
  }, [get, width, height]);

  // The scroll engine pings this when the chapter changes (demand-rendering under reduced motion).
  useEffect(() => {
    const onChange = () => invalidate();
    window.addEventListener("world:invalidate", onChange);
    return () => window.removeEventListener("world:invalidate", onChange);
  }, [invalidate]);

  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera;
    const dt = Math.min(delta, 1 / 20);
    const s = smooth.current;
    sharedUniforms.uDpr.value = state.viewport.dpr;

    if (worldState.reduced) {
      const j = Math.round(worldState.journey);
      cameraJourney.value = j;
      const pose = sampleJourney(j, pos.current);
      const tod = timeOfDay(j);
      sharedUniforms.uDusk.value = tod.dusk;
      sharedUniforms.uDawn.value = tod.dawn;
      camera.position.copy(pos.current);
      camera.rotation.set(pose.pitch, pose.yaw, 0);
      return;
    }

    worldClock.time += dt;
    sharedUniforms.uTime.value = worldClock.time;
    const t = worldClock.time;

    // Journey (already smoothed by Lenis on desktop; a light damping keeps
    // touch and keyboard jumps cinematic too)
    if (s.journey < 0) s.journey = worldState.journey;
    s.journey = MathUtils.damp(s.journey, worldState.journey, 3.2, dt);
    cameraJourney.value = s.journey;
    s.stop = MathUtils.damp(s.stop, worldState.district.open ? 1 : 0, 3, dt);
    const pose = sampleJourney(s.journey, pos.current);
    const tod = timeOfDay(s.journey);
    sharedUniforms.uDusk.value = tod.dusk;
    sharedUniforms.uDawn.value = tod.dawn;

    // Arrival after the intro
    let arrive = 1;
    if (worldState.awaitingArrival) {
      arrive = worldState.arrivalAt < 0 ? 0 : cinematic(Math.min((performance.now() - worldState.arrivalAt) / ARRIVAL_MS, 1));
      if (arrive >= 1) worldState.awaitingArrival = false;
    }
    const away = 1 - arrive;

    // Project District: with the detail panel open the camera steps to its right,
    // so the district slides left, clear of the panel (weighted by chapter nearness)
    const inProjects = Math.max(0, 1 - Math.abs(s.journey - 2));
    const dolly = s.stop * DISTRICT_PANEL_SHIFT * inProjects;

    // Pointer (eased, never attached directly) + idle drift
    const { x: px, y: py } = worldState.pointer;
    s.px = MathUtils.damp(s.px, px, 2.4, dt);
    s.py = MathUtils.damp(s.py, py, 2.4, dt);
    parallax.x = s.px;
    parallax.y = s.py;
    const driftX = -s.px * 0.4 + Math.sin(t * 0.13) * 0.18;
    const driftY = s.py * 0.2 + Math.sin(t * 0.21) * 0.06;

    // Offsets are applied in the camera's own horizontal frame
    const cy = Math.cos(pose.yaw);
    const sy = Math.sin(pose.yaw);
    const side = driftX + dolly;
    const fwd = away * 12; // start a few metres forward, ease back
    camera.position.set(
      pos.current.x + side * cy + fwd * -sy,
      pos.current.y + driftY + away * 1.6,
      pos.current.z - side * sy + fwd * -cy,
    );
    camera.rotation.set(pose.pitch + away * 0.012, pose.yaw, 0);
  });

  return null;
}

export const CHAPTER_COUNT = VIEWPOINTS.length;

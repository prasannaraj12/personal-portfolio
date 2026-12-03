"use client";

import { type ReactNode, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type { Group } from "three";
import { parallax } from "./state";

/**
 * A depth band of the world that answers the pointer with its own strength.
 *
 * The camera itself translates (real parallax: palms metres away slide far more
 * than a city kilometres away). On top of that, each band turns about the eye
 * by `strength` radians at full pointer deflection, so the skyline, the far
 * city and the clouds each visibly shift by a different, deliberately graded
 * amount — the layered depth of the reference, in true 3D. The input is the
 * eased pointer from the camera rig, never the raw mouse.
 */
export function ParallaxLayer({ strength, children }: { strength: number; children: ReactNode }) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    g.rotation.y = -parallax.x * strength;
    g.rotation.x = -parallax.y * strength * 0.55;
  });
  return <group ref={ref}>{children}</group>;
}

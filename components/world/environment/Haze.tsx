"use client";

import { useMemo } from "react";
import { ShaderMaterial } from "three";
import { glslColor, SUN_AZIMUTH } from "../framing";
import { designBand } from "../geometry/band";
import { GLSL_COMMON } from "../shaders/common";
import { sharedUniforms } from "../state";

/**
 * Drifting haze sheets standing between the skyline layers, at the waterline.
 * Each one veils everything behind it a little more, which is what makes the
 * distances read; they glow warmer toward the sun (forward scattering).
 */
const SHEETS = [
  { cy: 588, half: 26, distance: 380, opacity: 0.32 },
  { cy: 590, half: 20, distance: 820, opacity: 0.4 },
  { cy: 572, half: 46, distance: 1600, opacity: 0.42 },
];

export function Haze() {
  const items = useMemo(
    () =>
      SHEETS.map((s, i) => ({
        geometry: designBand(1100, s.cy, 1500, s.half, s.distance, 48),
        material: new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: {
            uTime: sharedUniforms.uTime,
            uDusk: sharedUniforms.uDusk,
            uDawn: sharedUniforms.uDawn,
            uOpacity: { value: s.opacity },
            uSeed: { value: i * 31.7 },
            uSunAz: { value: SUN_AZIMUTH },
          },
          vertexShader: /* glsl */ `
            varying vec2 vUv; varying vec3 vWorld;
            void main() { vUv = uv; vec4 wp = modelMatrix * vec4(position, 1.0); vWorld = wp.xyz; gl_Position = projectionMatrix * viewMatrix * wp; }
          `,
          fragmentShader: /* glsl */ `
            ${GLSL_COMMON}
            uniform float uTime; uniform float uOpacity; uniform float uSeed; uniform float uSunAz; uniform float uDusk; uniform float uDawn;
            varying vec2 vUv; varying vec3 vWorld;
            void main() {
              float env = smoothstep(0.0, 0.45, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y))
                        * smoothstep(0.0, 0.15, vUv.x) * (1.0 - smoothstep(0.85, 1.0, vUv.x));
              float n = noise2(vec2(vUv.x * 18.0 + uTime * 0.02 + uSeed, vUv.y * 2.0))
                      * 0.6 + noise2(vec2(vUv.x * 55.0 - uTime * 0.035, vUv.y * 5.0 + uSeed)) * 0.4;
              float az = atan(vWorld.x, -vWorld.z);
              float near = exp(-abs(az - uSunAz) / 0.28);
              vec3 col = mix(${glslColor("#3A1A45")}, ${glslColor("#FF8A5C")}, near * 0.75 + (1.0 - vUv.y) * 0.1);
              float sunUp = clamp(1.0 - uDusk + uDawn, 0.0, 1.0);
              col = mix(${glslColor("#1E1633")}, col, sunUp);
              float a = env * uOpacity * (0.55 + 0.45 * n) * (0.45 + 0.55 * near * sunUp) * mix(0.55, 1.0, sunUp);
              if (a < 0.003) discard;
              gl_FragColor = vec4(col, a);
            }
          `,
        }),
      })),
    [],
  );

  return (
    <>
      {items.map(({ geometry, material }, i) => (
        <mesh key={i} geometry={geometry} material={material} renderOrder={1} frustumCulled={false} layers={1} />
      ))}
    </>
  );
}

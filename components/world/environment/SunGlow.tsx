"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, type Mesh, ShaderMaterial } from "three";
import { glslColor, SUN_ANGULAR_RADIUS, SUN_DIR } from "../framing";
import { sharedUniforms } from "../state";

const DISTANCE = 3000;

/**
 * The sun's corona, drawn *over* the city (no depth test, additive) so its
 * light spills across the skyline edges like lens bloom — the inexpensive
 * alternative to a post-processing pass. Breathes gently with the sky glow.
 */
export function SunGlow({ intensity = 1 }: { intensity?: number }) {
  const ref = useRef<Mesh>(null);
  const size = Math.tan(SUN_ANGULAR_RADIUS) * DISTANCE * 5;

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: AdditiveBlending,
        uniforms: { uTime: sharedUniforms.uTime, uDusk: sharedUniforms.uDusk, uDawn: sharedUniforms.uDawn, uIntensity: { value: intensity } },
        vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform float uTime; uniform float uIntensity; uniform float uDusk; uniform float uDawn;
          varying vec2 vUv;
          void main() {
            // radius in sun radii (the plane spans 5 sun radii)
            float r = length(vec2(vUv.x, vUv.y * 1.25)) * 5.0;
            float breath = 0.5 - 0.5 * cos(uTime * 6.2831853 / 9.0);
            float core = exp(-max(r - 0.85, 0.0) * 2.4) * 0.22;
            float wide = exp(-r * 0.85) * 0.16;
            // flattened streak along the horizon (anamorphic flare)
            float streak = exp(-abs(vUv.y) * 60.0) * exp(-abs(vUv.x) * 2.2) * 0.12;
            vec3 col = ${glslColor("#FFB347")} * core + ${glslColor("#FF5E6C")} * wide + ${glslColor("#FFD58A")} * streak;
            col *= uIntensity * mix(0.85, 1.0, breath) * clamp(1.0 - uDusk + uDawn * 0.8, 0.0, 1.0);
            // fade below the horizon; the water carries its own reflection
            col *= smoothstep(-0.12, 0.02, vUv.y);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [intensity],
  );

  useFrame(({ camera }) => {
    const m = ref.current;
    if (!m) return;
    m.position.copy(SUN_DIR).multiplyScalar(DISTANCE).add(camera.position);
    const R = Math.tan(SUN_ANGULAR_RADIUS) * DISTANCE;
    const dusk = sharedUniforms.uDusk.value;
    const dawn = sharedUniforms.uDawn.value;
    m.position.y = camera.position.y - R * (1.12 * dusk * (1 - dawn) + 0.42 * dawn);
    m.lookAt(camera.position.x, camera.position.y, camera.position.z);
  });

  return (
    // Layer 1: seen by the main camera only — the water's reflection camera
    // (layer 0) skips it, so the corona doesn't smear into a blob on the water.
    <mesh ref={ref} material={material} renderOrder={20} frustumCulled={false} layers={1}>
      <planeGeometry args={[size, size]} />
    </mesh>
  );
}

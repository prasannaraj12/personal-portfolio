"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { type Mesh, ShaderMaterial } from "three";
import { DESIGN, SUN_ANGULAR_RADIUS, SUN_DIR, glslColor } from "../framing";
import { sharedUniforms } from "../state";

const DISTANCE = 4000;

/**
 * The slatted sun: a camera-facing disc far beyond the city, with the SVG's
 * gradient and the six horizontal slits that widen toward the horizon. It is
 * sliced at the horizon line and sits behind every skyline layer.
 */
export function Sun() {
  const ref = useRef<Mesh>(null);
  const radius = Math.tan(SUN_ANGULAR_RADIUS) * DISTANCE;

  const material = useMemo(() => {
    // SVG mask: rect y = HZ − 150 + i·24 + i²·1.5, height 3 + i·2.2 (r = 250)
    const R = DESIGN.sun.r;
    const slits = Array.from({ length: 6 }, (_, i) => {
      const top = (150 - i * 24 - i * i * 1.5) / R; // up from the centre, in radii
      const h = (3 + i * 2.2) / R;
      return `if (y < ${top.toFixed(4)} && y > ${(top - h).toFixed(4)}) cut = 1.0;`;
    }).join("\n");

    return new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uDawn: sharedUniforms.uDawn },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying float vAbove;
        void main() {
          vUv = uv * 2.0 - 1.0;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vAbove = wp.y - cameraPosition.y; // the horizon is at eye level
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uDawn;
        varying vec2 vUv;
        varying float vAbove;
        void main() {
          float y = vUv.y;
          float d = length(vUv);
          float aa = fwidth(d) * 1.2;
          float disc = 1.0 - smoothstep(1.0 - aa, 1.0, d);
          float cut = 0.0;
          ${slits}
          float horizon = smoothstep(-2.0, 4.0, vAbove);
          float a = disc * (1.0 - cut) * horizon;
          if (a < 0.002) discard;
          // SVG sun-fill: 0 #FFD58A · .45 #FFB347 · .8 #FF5E6C · 1 #E2477F (top → centre)
          float t = clamp(1.0 - y, 0.0, 1.0);
          vec3 col = t < 0.45 ? mix(${glslColor("#FFD58A")}, ${glslColor("#FFB347")}, t / 0.45)
                   : t < 0.8 ? mix(${glslColor("#FFB347")}, ${glslColor("#FF5E6C")}, (t - 0.45) / 0.35)
                   : mix(${glslColor("#FF5E6C")}, ${glslColor("#E2477F")}, (t - 0.8) / 0.2);
          col = mix(col, mix(${glslColor("#FFF1D6")}, ${glslColor("#FFB347")}, t), uDawn * 0.6);
          gl_FragColor = vec4(col, a);
        }
      `,
    });
  }, []);

  useFrame(({ camera }) => {
    const m = ref.current;
    if (!m) return;
    // Infinitely far: keep the same direction from wherever the camera is.
    m.position.copy(SUN_DIR).multiplyScalar(DISTANCE).add(camera.position);
    // dusk: the sun sinks below the horizon; first light: it begins to rise again
    const dusk = sharedUniforms.uDusk.value;
    const dawn = sharedUniforms.uDawn.value;
    m.position.y = camera.position.y - radius * (1.12 * dusk * (1 - dawn) + 0.42 * dawn);
    m.lookAt(camera.position.x, camera.position.y, camera.position.z);
  });

  return (
    <mesh ref={ref} material={material} renderOrder={-8} frustumCulled={false}>
      <planeGeometry args={[radius * 2, radius * 2]} />
    </mesh>
  );
}

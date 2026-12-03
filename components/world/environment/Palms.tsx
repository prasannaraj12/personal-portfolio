"use client";

import { useMemo } from "react";
import { DoubleSide, ShaderMaterial } from "three";
import { SUN_DIR, glslColor } from "../framing";
import { PALMS, type PalmGeometry, buildPalm } from "../geometry/palm";
import { sharedUniforms } from "../state";

const SILHOUETTE = glslColor("#05060C");

/** One breeze for every palm: slow gusts that build and fade. */
const WIND = /* glsl */ `
  float gust(float t, float seed) {
    float g = 0.55 + 0.3 * sin(t * 0.23 + seed * 0.05) * sin(t * 0.37 + 1.3) + 0.15 * sin(t * 1.1 + seed);
    return clamp(g, 0.15, 1.0);
  }
`;

export function usePalmMaterials() {
  return useMemo(() => {
    const trunk = new ShaderMaterial({
      uniforms: { uSun: { value: SUN_DIR } },
      vertexShader: /* glsl */ `
        varying vec3 vN; varying vec3 vV; varying vec2 vUv;
        void main() {
          vUv = uv;
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSun;
        varying vec3 vN; varying vec3 vV; varying vec2 vUv;
        void main() {
          vec3 n = normalize(vN);
          // bark rings
          float rings = 0.88 + 0.12 * smoothstep(0.35, 0.5, abs(fract(vUv.x * 60.0) - 0.5));
          float rim = pow(1.0 - abs(dot(n, vV)), 3.0) * max(dot(n, uSun), 0.0);
          vec3 col = ${SILHOUETTE} * rings * 1.4;
          col = mix(col, ${glslColor("#FF5E6C")}, rim * 0.6);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    const fronds = new ShaderMaterial({
      side: DoubleSide,
      uniforms: { uTime: sharedUniforms.uTime, uSun: { value: SUN_DIR } },
      vertexShader: /* glsl */ `
        attribute vec3 aFrond; // seed, length, dead
        uniform float uTime;
        varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vDead;
        ${WIND}
        void main() {
          vUv = uv;
          vDead = aFrond.z;
          float u = uv.x;
          float g = gust(uTime, aFrond.x);
          float sway = sin(uTime * 0.8 + aFrond.x + u * 1.6) * 0.6 + sin(uTime * 1.9 + aFrond.x * 2.3) * 0.22;
          // leaflets flutter faster at the edges in a gust
          float flutter = sin(uTime * 7.0 + aFrond.x * 5.0 + u * 9.0) * 0.08 * uv.y * g;
          vec3 p = position;
          float k = 0.05 * aFrond.y * u * u * g * (1.0 - 0.6 * aFrond.z);
          p += vec3(sway * 0.8 + 0.35 * g, sway * 0.35 - 0.2 * abs(sway) + flutter, sway * 0.5) * k;
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vN = normalize(mat3(modelMatrix) * normal);
          vV = normalize(cameraPosition - wp.xyz);
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSun;
        varying vec2 vUv; varying vec3 vN; varying vec3 vV; varying float vDead;
        void main() {
          float u = vUv.x; float v = vUv.y;
          // narrow, closely spaced leaflets tapering to a point; dead fronds are ragged
          float cell = fract(u * (vDead > 0.5 ? 18.0 : 26.0) - v * 1.1);
          float width = vDead > 0.5 ? 0.35 : 0.5;
          float leaflet = step(cell, width * (1.0 - v * 0.9));
          float rachis = step(v, 0.06);
          float shape = max(leaflet * step(0.1, u), rachis) * step(u, 0.985);
          if (shape < 0.5) discard;
          vec3 n = normalize(vN);
          float rim = pow(1.0 - abs(dot(n, vV)), 2.0) * max(dot(n * sign(dot(n, uSun)), uSun), 0.0);
          // light through the leaf when looking toward the sun
          float glow = pow(max(dot(-vV, uSun), 0.0), 6.0) * v * 0.35;
          vec3 base = vDead > 0.5 ? ${glslColor("#140C0C")} : ${SILHOUETTE};
          vec3 col = mix(base, ${glslColor("#FF5E6C")}, rim * 0.28 + glow);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    return { trunk, fronds };
  }, []);
}

export function PalmMeshes({ palms }: { palms: PalmGeometry[] }) {
  const { trunk, fronds } = usePalmMaterials();
  return (
    <>
      {palms.map((p, i) => (
        <group key={i}>
          <mesh geometry={p.trunk} material={trunk} />
          <mesh geometry={p.fronds} material={fronds} />
        </group>
      ))}
    </>
  );
}

/**
 * Foreground palms (the SVG's, rebuilt in 3D). They read as dark silhouettes,
 * lit from behind: a thin coral rim where trunks and fronds turn toward the
 * sun, and crowns that sway and flutter in gusts of sea breeze.
 */
export function Palms({ count }: { count: number }) {
  const palms = useMemo(() => PALMS.slice(0, count).map(buildPalm), [count]);
  const { trunk } = usePalmMaterials();
  return (
    <group>
      <PalmMeshes palms={palms} />
      {palms.map((p, i) => (
        // dark shore mound the palm is planted in
        <mesh key={i} position={[p.base.x, -1.6, p.base.z]} scale={[6, 2.2, 5]} material={trunk}>
          <sphereGeometry args={[1, 16, 10]} />
        </mesh>
      ))}
    </group>
  );
}

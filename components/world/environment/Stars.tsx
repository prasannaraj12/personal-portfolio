"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { AdditiveBlending, BufferAttribute, BufferGeometry, type Points, ShaderMaterial } from "three";
import { seeded } from "@/lib/seeded";
import { DESIGN, designRay } from "../framing";
import { sharedUniforms } from "../state";

const RADIUS = 5500;

/**
 * Stars on the dome, distributed like the SVG (denser toward the top of the
 * frame) but over a wider field so portrait crops and camera moves stay filled.
 */
export function Stars({ density }: { density: number }) {
  const ref = useRef<Points>(null);

  const geometry = useMemo(() => {
    const rand = seeded(11);
    const count = Math.round(420 * density);
    const pos = new Float32Array(count * 3);
    const info = new Float32Array(count * 3); // size px, opacity, twinkle phase (−1 = steady)
    for (let i = 0; i < count; i++) {
      const x = -500 + rand() * (DESIGN.w + 1000);
      const y = -700 + Math.pow(rand(), 1.4) * 1130; // design rows −700 … 430
      const d = designRay(x, y);
      pos.set([d.x * RADIUS, d.y * RADIUS, d.z * RADIUS], i * 3);
      const twinkle = rand() < 0.14;
      info.set([1 + rand() * 2.4, 0.25 + rand() * 0.65, twinkle ? rand() * 6.28 : -1], i * 3);
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(pos, 3));
    g.setAttribute("aInfo", new BufferAttribute(info, 3));
    return g;
  }, [density]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: sharedUniforms.uTime, uDpr: sharedUniforms.uDpr, uDusk: sharedUniforms.uDusk, uDawn: sharedUniforms.uDawn },
        vertexShader: /* glsl */ `
          attribute vec3 aInfo;
          uniform float uTime;
          uniform float uDpr;
          uniform float uDusk;
          uniform float uDawn;
          varying float vAlpha;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            float tw = aInfo.z < 0.0 ? 1.0 : mix(0.25, 1.0, 0.5 + 0.5 * sin(uTime * 1.9 + aInfo.z));
            // fade toward the horizon glow
            float el = normalize(wp.xyz - cameraPosition).y;
            float night = (0.35 + 0.9 * uDusk) * (1.0 - 0.85 * uDawn);
            vAlpha = min(aInfo.y * tw * night, 1.0) * smoothstep(0.02, 0.16 - 0.1 * uDusk, el);
            gl_PointSize = aInfo.x * uDpr;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vAlpha;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float a = vAlpha * (1.0 - smoothstep(0.35, 1.0, d));
            if (a < 0.003) discard;
            gl_FragColor = vec4(vec3(0.973, 0.969, 0.957) * a, a);
          }
        `,
      }),
    [],
  );

  useFrame(({ camera }) => {
    ref.current?.position.copy(camera.position);
  });

  // layer 1: main camera only — the water reflection pass skips the 400 star points
  return <points ref={ref} geometry={geometry} material={material} renderOrder={-9} frustumCulled={false} layers={1} />;
}

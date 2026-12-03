"use client";

import { useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial } from "three";
import { seeded } from "@/lib/seeded";
import { glslColor, SUN_DIR } from "../framing";
import { sharedUniforms } from "../state";

/**
 * A few dozen motes of sea spray / dust drifting in the air between the palms,
 * 5–60 m from the eye. Back-lit ones (toward the sun) catch warm light. They
 * add near-field depth: with the pointer and scroll they move fastest of all.
 */
export function Motes({ density }: { density: number }) {
  const geometry = useMemo(() => {
    const rand = seeded(77);
    const count = Math.round(110 * density);
    const pos = new Float32Array(count * 3);
    const info = new Float32Array(count * 3); // size, phase, speed
    for (let i = 0; i < count; i++) {
      pos.set([(rand() - 0.5) * 70, 0.4 + rand() * 11, -6 - rand() * 70], i * 3);
      info.set([0.6 + rand() * 1.6, rand() * 6.28, 0.4 + rand() * 0.8], i * 3);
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
        uniforms: { uTime: sharedUniforms.uTime, uDpr: sharedUniforms.uDpr, uSun: { value: SUN_DIR } },
        vertexShader: /* glsl */ `
          attribute vec3 aInfo;
          uniform float uTime; uniform float uDpr; uniform vec3 uSun;
          varying float vA; varying float vWarm;
          void main() {
            vec3 p = position;
            float t = uTime * aInfo.z;
            p += vec3(sin(t * 0.31 + aInfo.y) * 1.6 + t * 0.25, sin(t * 0.23 + aInfo.y * 2.0) * 0.8, cos(t * 0.27 + aInfo.y) * 1.2);
            p.x = mod(p.x + 35.0, 70.0) - 35.0; // wrap the slow breeze
            vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
            float dist = -mv.z;
            vec3 dir = normalize((modelMatrix * vec4(p, 1.0)).xyz - cameraPosition);
            vWarm = pow(max(dot(dir, uSun), 0.0), 18.0);
            vA = (0.18 + 0.5 * vWarm) * (0.55 + 0.45 * sin(uTime * 1.3 + aInfo.y * 3.0)) * smoothstep(2.0, 6.0, dist);
            gl_PointSize = clamp(aInfo.x * 42.0 / dist, 1.0, 6.0) * uDpr;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vA; varying float vWarm;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float a = vA * (1.0 - smoothstep(0.0, 1.0, d));
            if (a < 0.004) discard;
            vec3 c = mix(${glslColor("#F8F7F4")}, ${glslColor("#FFB347")}, clamp(vWarm * 2.0, 0.0, 1.0));
            gl_FragColor = vec4(c * a, a);
          }
        `,
      }),
    [],
  );

  // layer 1: main camera only (not drawn again in the water reflection)
  return <points geometry={geometry} material={material} renderOrder={15} frustumCulled={false} layers={1} />;
}

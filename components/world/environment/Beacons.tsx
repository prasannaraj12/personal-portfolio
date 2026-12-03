"use client";

import { useMemo } from "react";
import { AdditiveBlending, BufferAttribute, BufferGeometry, ShaderMaterial } from "three";
import { glslColor } from "../framing";
import type { SkylineLayer } from "../geometry/skyline";
import { sharedUniforms } from "../state";

/** Slow-blinking aviation lights on the spires and tallest towers. */
export function Beacons({ beacons }: { beacons: SkylineLayer["beacons"] }) {
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(beacons.flatMap((b) => [b.x, b.y, b.z])), 3));
    g.setAttribute("aPhase", new BufferAttribute(new Float32Array(beacons.map((b) => b.phase)), 1));
    return g;
  }, [beacons]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: sharedUniforms.uTime, uDpr: sharedUniforms.uDpr },
        vertexShader: /* glsl */ `
          attribute float aPhase;
          uniform float uTime; uniform float uDpr;
          varying float vA;
          void main() {
            float blink = pow(0.5 + 0.5 * sin(uTime * 2.4 + aPhase), 6.0);
            vA = 0.15 + 0.85 * blink;
            gl_PointSize = (6.0 + 8.0 * blink) * uDpr;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float a = vA * (pow(1.0 - smoothstep(0.0, 1.0, d), 2.0) * 0.5 + (1.0 - smoothstep(0.1, 0.35, d)));
            if (a < 0.01) discard;
            gl_FragColor = vec4(${glslColor("#FF5E6C")} * a, a);
          }
        `,
      }),
    [],
  );

  if (!beacons.length) return null;
  return <points geometry={geometry} material={material} renderOrder={2} frustumCulled={false} />;
}

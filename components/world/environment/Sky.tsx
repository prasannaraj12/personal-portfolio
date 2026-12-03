"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { BackSide, type Mesh, ShaderMaterial } from "three";
import { DESIGN, designRay, FOCAL_PX, SUN_AZIMUTH } from "../framing";
import { GLSL_COMMON } from "../shaders/common";
import { glslColor } from "../framing";
import { sharedUniforms } from "../state";

/**
 * Sky dome: the SVG sky gradient, sun glow and horizon haze, evaluated per pixel
 * from the view ray, so it stays correct as the camera moves. The dome follows
 * the camera (it is "at infinity"). Below the horizon it continues the water
 * gradient, which is what shows through the semi-transparent water near the
 * horizon wherever there is no mirrored skyline.
 */
export function Sky() {
  const ref = useRef<Mesh>(null);

  const material = useMemo(() => {
    // SVG: <circle cx={sun.cx} cy={sun.cy - 40} r={sun.r * 2.4} fill="url(#sun-glow)" />
    const glowDir = designRay(DESIGN.sun.cx, DESIGN.sun.cy - 40).clone();
    const glowAngle = Math.atan((DESIGN.sun.r * 2.4) / FOCAL_PX);

    return new ShaderMaterial({
      side: BackSide,
      depthWrite: false,
      uniforms: {
        uTime: sharedUniforms.uTime,
        uDusk: sharedUniforms.uDusk,
        uDawn: sharedUniforms.uDawn,
        uGlowDir: { value: glowDir },
        uGlowAngle: { value: glowAngle },
        uSunAz: { value: SUN_AZIMUTH },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vDir = wp.xyz - cameraPosition;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        ${GLSL_COMMON}
        uniform float uTime;
        uniform vec3 uGlowDir;
        uniform float uGlowAngle;
        uniform float uSunAz;
        uniform float uDusk;
        uniform float uDawn;
        varying vec3 vDir;

        void main() {
          vec3 d = normalize(vDir);
          float el = asin(clamp(d.y, -1.0, 1.0));
          float row = designRow(el);

          vec3 col = el >= 0.0
            ? skyAt(clamp(row / DESIGN_HORIZON, 0.0, 1.0), uDusk, uDawn)
            : waterAt(clamp((row - DESIGN_HORIZON) / 300.0, 0.0, 1.0), uDusk, uDawn);
          float sunUp = clamp(1.0 - uDusk + uDawn * 0.85, 0.0, 1.0);

          // Sun glow (radial gradient), breathing like the SVG (9 s, scale 1 → 1.04, opacity .85 → 1)
          float breath = 0.5 - 0.5 * cos(uTime * 6.2831853 / 9.0);
          float r = acos(clamp(dot(d, normalize(uGlowDir)), -1.0, 1.0)) / (uGlowAngle * (1.0 + 0.04 * breath));
          float a; vec3 g;
          if (r < 0.45) { a = mix(0.55, 0.18, r / 0.45); g = mix(${glslColor("#FF7A6C")}, ${glslColor("#FF5E6C")}, r / 0.45); }
          else { a = mix(0.18, 0.0, clamp((r - 0.45) / 0.55, 0.0, 1.0)); g = ${glslColor("#FF5E6C")}; }
          a *= mix(0.85, 1.0, breath) * smoothstep(-0.002, 0.004, el) * mix(0.18, 1.0, sunUp);
          g = mix(g, ${glslColor("#FFB347")}, uDawn * 0.5);
          col = mix(col, g, a);

          // Slow light shafts fanning up from the sun, behind the city
          vec2 q = vec2(atan(d.x, -d.z) - uSunAz, el);
          float ang = atan(q.y, q.x);
          float rays = noise2(vec2(ang * 9.0, uTime * 0.04)) * noise2(vec2(ang * 23.0 + 3.0, uTime * 0.03 + 7.0));
          float shaft = pow(rays, 1.6) * exp(-length(q) * 3.6) * smoothstep(0.0, 0.03, el);
          col += ${glslColor("#FFB347")} * shaft * 0.2 * sunUp;

          vec4 haze = horizonHaze(row);
          col = mix(col, haze.rgb, haze.a * mix(0.3, 1.0, sunUp));

          // Dither to avoid banding in the long gradients
          col += (hash12(gl_FragCoord.xy + fract(uTime) * 61.0) - 0.5) / 255.0;
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
  }, []);

  useFrame(({ camera }) => {
    ref.current?.position.copy(camera.position);
  });

  return (
    <mesh ref={ref} material={material} renderOrder={-10} frustumCulled={false}>
      <sphereGeometry args={[6000, 48, 32]} />
    </mesh>
  );
}

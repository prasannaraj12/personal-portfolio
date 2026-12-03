"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { type Group, ShaderMaterial } from "three";
import { DESIGN, designRay, glslColor, pxToMetres, SUN_ANGULAR_RADIUS, SUN_AZIMUTH } from "../framing";
import { designBand } from "../geometry/band";
import { GLSL_COMMON } from "../shaders/common";
import { sharedUniforms, worldClock } from "../state";

interface Bank {
  cx: number;
  cy: number;
  rx: number;
  /** half thickness in design px */
  ry: number;
  distance: number;
  opacity: number;
  /** "fast" = SVG .scene-drift (48 s), "slow" = .scene-drift-slow (70 s, reversed) */
  drift: "fast" | "slow";
}

// The SVG streak positions, grown into soft banks, plus high cirrus and
// off-frame banks for wider crops and camera moves.
const BANKS: Bank[] = [
  { cx: 1180, cy: 455, rx: 430, ry: 16, distance: 1600, opacity: 0.8, drift: "fast" },
  { cx: 520, cy: 400, rx: 520, ry: 22, distance: 1700, opacity: 0.55, drift: "fast" },
  { cx: 980, cy: 505, rx: 330, ry: 10, distance: 1500, opacity: 0.6, drift: "fast" },
  { cx: 300, cy: 335, rx: 380, ry: 26, distance: 2000, opacity: 0.45, drift: "slow" },
  { cx: 1350, cy: 372, rx: 340, ry: 20, distance: 1900, opacity: 0.5, drift: "slow" },
  { cx: -160, cy: 470, rx: 380, ry: 18, distance: 1650, opacity: 0.5, drift: "slow" },
  { cx: 1860, cy: 430, rx: 360, ry: 22, distance: 1650, opacity: 0.55, drift: "fast" },
  { cx: 900, cy: 250, rx: 540, ry: 34, distance: 2400, opacity: 0.3, drift: "slow" },
  { cx: 1520, cy: 185, rx: 420, ry: 30, distance: 2500, opacity: 0.26, drift: "fast" },
  { cx: 80, cy: 205, rx: 420, ry: 30, distance: 2500, opacity: 0.24, drift: "slow" },
];

const SUN_CENTRE = designRay(DESIGN.sun.cx, DESIGN.sun.cy).clone();

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const fragmentShader = /* glsl */ `
  ${GLSL_COMMON}
  uniform float uTime;
  uniform float uDusk;
  uniform float uDawn;
  uniform float uOpacity;
  uniform float uSeed;
  uniform float uStretch;
  uniform float uSunAz;
  uniform vec3 uSunCentre;
  uniform float uSunRadius;
  varying vec2 vUv;
  varying vec3 vWorld;

  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise2(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return v;
  }

  void main() {
    vec2 p = vec2(vUv.x * uStretch, vUv.y * 1.7) + vec2(uSeed + uTime * 0.006, uSeed * 0.7);
    float env = smoothstep(0.0, 0.4, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y))
              * smoothstep(0.0, 0.2, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
    float d = fbm(p);
    float shape = smoothstep(0.38, 0.72, d * (0.55 + 0.45 * env) + env * 0.22) * env;
    if (shape < 0.004) discard;

    // light from below: the sun sits on the horizon, so undersides catch it
    float below = fbm(p - vec2(0.0, 0.14));
    float lit = clamp((d - below) * 3.2 + 0.45 * (1.0 - vUv.y), 0.0, 1.0);
    float az = atan(vWorld.x, -vWorld.z);
    float near = exp(-abs(az - uSunAz) / 0.3);
    vec3 belly = ${glslColor("#2A1638")};
    vec3 warm = mix(${glslColor("#C84A6C")}, ${glslColor("#FF8A5C")}, near);
    vec3 hot = ${glslColor("#FFD58A")};
    float sunUp = clamp(1.0 - uDusk + uDawn, 0.0, 1.0);
    vec3 col = mix(belly, mix(warm, hot, near * near * 0.6), lit * (0.25 + 0.75 * near) * mix(0.12, 1.0, sunUp));
    col = mix(col, belly * 0.55, uDusk * (1.0 - uDawn) * 0.6);

    // In front of the sun a cloud is back-lit: thin parts glow, it never reads as a dark smudge
    vec3 dir = normalize(vWorld - cameraPosition);
    float s = acos(clamp(dot(dir, uSunCentre), -1.0, 1.0)) / uSunRadius;
    float disc = 1.0 - smoothstep(0.85, 1.35, s);
    col = mix(col, mix(hot, ${glslColor("#FF8A5C")}, d * 0.8), disc * 0.85);
    float alpha = shape * uOpacity * (1.0 - disc * 0.45) * (1.0 - 0.3 * uDusk * (1.0 - uDawn));

    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Soft, sun-lit cloud banks at real depth (1.5–2.5 km) behind the skyline.
 * Shaped by fractal noise that slowly evolves, lit from below near the sun,
 * and drifting sideways like the SVG streaks (±40 design px).
 */
export function Clouds({ density }: { density: number }) {
  const group = useRef<Group>(null);
  const banks = density < 0.6 ? BANKS.slice(0, 7) : BANKS;

  const items = useMemo(
    () =>
      banks.map((b, i) => ({
        b,
        m: pxToMetres(b.distance),
        geometry: designBand(b.cx, b.cy, b.rx, b.ry * 1.6, b.distance),
        material: new ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: {
            uTime: sharedUniforms.uTime,
            uDusk: sharedUniforms.uDusk,
            uDawn: sharedUniforms.uDawn,
            uOpacity: { value: b.opacity },
            uSeed: { value: i * 13.7 },
            uStretch: { value: (b.rx / b.ry) * 0.16 },
            uSunAz: { value: SUN_AZIMUTH },
            uSunCentre: { value: SUN_CENTRE },
            uSunRadius: { value: SUN_ANGULAR_RADIUS },
          },
          vertexShader,
          fragmentShader,
        }),
      })),
    [banks],
  );

  useFrame(() => {
    const g = group.current;
    if (!g) return;
    const t = worldClock.time;
    g.children.forEach((child, i) => {
      const { b, m } = items[i];
      // ease between −40 and +40 px, like `animation: drift … ease-in-out infinite alternate`
      const period = b.drift === "fast" ? 48 : 70;
      const phase = (t / period) % 2;
      const k = phase < 1 ? phase : 2 - phase;
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * k);
      const dx = (b.drift === "fast" ? -40 + 80 * eased : 40 - 80 * eased) * m;
      child.rotation.y = -dx / b.distance;
    });
  });

  return (
    <group ref={group}>
      {items.map(({ material, geometry }, i) => (
        <mesh key={i} geometry={geometry} material={material} renderOrder={-7} frustumCulled={false} />
      ))}
    </group>
  );
}

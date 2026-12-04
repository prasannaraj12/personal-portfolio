"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { type Group, type Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { glslColor, SUN_AZIMUTH } from "../framing";
import { GLSL_COMMON } from "../shaders/common";
import { sharedUniforms, worldState } from "../state";

/**
 * Shared surface code: SVG water gradient by view angle, a gentle swell, the
 * sun's glitter path (the SVG strips, locked to the sun's azimuth so the path
 * stays under the sun as the camera moves) and the amber horizon line.
 * Expects `d` (view dir), `row`, `t`, `vWorld`, `uTime`, `uSunAz` in scope.
 */
const SURFACE = /* glsl */ `
  vec3 col = waterAt(t, uDusk, uDawn);
  float sunUp = clamp(1.0 - uDusk + uDawn * 0.9, 0.0, 1.0);
  vec2 wpos = vWorld.xz;
  float swell = noise2(vec2(wpos.x * 0.05, wpos.y * 0.35 + uTime * 0.4)) - 0.5;
  col += swell * 0.018;

  // Glitter path — SVG buildReflection(): strip i at row 606 + 4.9i + 1.1i²,
  // height 2 + .45i, width 400·(1 − i/22)·(.65…1), amber for the first four.
  float dRow = max(row - 606.0, 0.0);
  float fi = (-4.9 + sqrt(24.01 + 4.4 * dRow)) / 2.2;
  float i = floor(fi);
  float start = 606.0 + 4.9 * i + 1.1 * i * i;
  float h = 2.0 + 0.45 * i;
  float local = row - start;
  float fwRow = max(fwidth(row), 1e-3);
  float inRow = smoothstep(-fwRow, fwRow, local) * (1.0 - smoothstep(h - fwRow, h + fwRow, local));
  float az = atan(d.x, -d.z);
  float dx = (az - uSunAz) * FOCAL_PX - (hash11(i * 3.7 + 1.0) - 0.5) * 30.0;
  float dur = mod(i, 3.0) == 0.0 ? 5.5 : 4.5;
  float delay = mod(i, 3.0) == 0.0 ? 1.5 : mod(i, 3.0) == 1.0 ? 3.0 : 0.0;
  float k = 0.5 - 0.5 * cos((uTime + delay) * 6.2831853 / dur);
  float w = 400.0 * (1.0 - i / 22.0) * (0.65 + hash11(i * 7.1 + 2.0) * 0.35) * mix(1.0, 0.82, k);
  float fwX = max(fwidth(dx), 1e-3);
  float inCol = 1.0 - smoothstep(w * 0.5 - fwX, w * 0.5 + fwX, abs(dx));
  float op = max(0.12, 0.85 - i * 0.045) * mix(0.9, 0.55, k);
  vec3 strip = i < 4.0 ? ${glslColor("#FFB347")} : ${glslColor("#FF5E6C")};
  float glitter = inRow * inCol * op * step(0.5, dRow) * step(row, 892.0) * sunUp;

  float hz = (1.0 - smoothstep(0.0, max(fwidth(row), 0.4) * 1.5, abs(row - DESIGN_HORIZON))) * mix(0.25, 1.0, sunUp);
`;

const VIEW = /* glsl */ `
  vec3 d = normalize(vWorld - cameraPosition);
  float el = asin(clamp(d.y, -1.0, 1.0));
  float row = designRow(el);
  float t = clamp((row - DESIGN_HORIZON) / 300.0, 0.0, 1.0);
`;

/**
 * The bay.
 *  - high / medium: a real planar reflection (the city, its windows, the sun,
 *    the palms) rendered at reduced resolution, rippled, softened vertically and
 *    weighted by a Fresnel term — strongest toward the horizon.
 *  - low: the cheap path — the mirrored skyline meshes show through a slightly
 *    transparent surface (the SVG's 28 % reflect mask).
 */
export function Water({ planar, mirrored, resolution = 0.5 }: { planar: boolean; mirrored: boolean; resolution?: number }) {
  if (!planar) return <SimpleWater mirrored={mirrored} />;
  // Both are mounted (and precompiled at load); the frame budget switches the
  // planar reflection off at runtime by visibility, never by remounting.
  return (
    <>
      <ReflectiveWater resolution={resolution} />
      <SimpleWater mirrored={false} standIn />
    </>
  );
}

/** Frame-budget steps for the reflective water (see worldState.budget). */
const REFLECTION_OFF_AT = 3;
const tapsAt = (level: number) => (level <= 0 ? 8 : level === 1 ? 6 : 4);
const octavesAt = (level: number) => (level >= 2 ? 2 : 3);
const scaleAt = (level: number) => (level >= 2 ? 0.7 : 1);

function ReflectiveWater({ resolution }: { resolution: number }) {
  const group = useRef<Group>(null);
  const width = useThree((s) => s.size.width);
  const height = useThree((s) => s.size.height);
  const dpr = useThree((s) => s.viewport.dpr);

  const reflector = useMemo(() => {
    const r = new Reflector(new PlaneGeometry(24000, 24000), {
      textureWidth: 512,
      textureHeight: 512,
      clipBias: 0.002,
      // Anti-aliased reflection: the target is a fraction of the canvas size, so
      // without MSAA thin, bright features (quay lamps, poles, window panes)
      // snap between its coarse texels as the camera drifts and the reflection
      // crawls. Planar tiers are WebGL2-only, so multisampling is available.
      multisample: 4,
      shader: {
        name: "HorizonWater",
        uniforms: {
          color: { value: null },
          tDiffuse: { value: null },
          textureMatrix: { value: null },
          uTime: { value: 0 },
          uDusk: { value: 0 },
          uDawn: { value: 0 },
          uSunAz: { value: SUN_AZIMUTH },
          uTaps: { value: 8 },
          uOctaves: { value: 3 },
        },
        vertexShader: /* glsl */ `
          uniform mat4 textureMatrix;
          varying vec4 vRefl;
          varying vec3 vWorld;
          void main() {
            vRefl = textureMatrix * vec4(position, 1.0);
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          ${GLSL_COMMON}
          uniform sampler2D tDiffuse;
          uniform float uTime;
          uniform float uDusk;
          uniform float uDawn;
          uniform float uSunAz;
          uniform float uTaps;
          uniform float uOctaves;
          varying vec4 vRefl;
          varying vec3 vWorld;
          void main() {
            ${VIEW}
            ${SURFACE}

            // Waves: three octaves, each rotated and drifting its own way, in world
            // space. Rotation hides the noise grid; octaves too fine for their
            // distance fade out (no moiré), so the surface never reads as a tile.
            float dist = length(vWorld.xz - cameraPosition.xz);
            vec2 wq = vWorld.xz;
            vec2 grad = vec2(0.0);
            float hFine = 0.0;
            const float E = 0.35;
            for (int o = 0; o < 3; o++) {
              if (float(o) >= uOctaves) break; // the frame budget can drop the finest octave
              float fo = float(o);
              float ang = 0.4 + fo * 1.27;
              mat2 R = mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
              float freq = 0.045 * pow(2.45, fo);
              float speed = 0.5 + 0.35 * fo;
              float amp = pow(0.5, fo) * (1.0 - smoothstep(18.0, 60.0, dist * freq));
              vec2 q = R * wq * freq + vec2(uTime * speed * freq * 6.0, fo * 13.1);
              float h0 = noise2(q);
              float hx = noise2(q + R * vec2(E, 0.0) * freq);
              float hz = noise2(q + R * vec2(0.0, E) * freq);
              grad += vec2(hx - h0, hz - h0) / (E * freq) * amp;
              if (o == 2) hFine = h0 * amp;
            }

            // reflection distortion from the wave slope; calmer far away
            // (near the horizon the waves are foreshortened into a few screen rows,
            // so distortion fades there or it zig-zags)
            float amp = (0.0008 + 0.005 * exp(-dist / 140.0)) * (0.12 + 0.88 * smoothstep(0.0, 0.3, t));
            vec4 uv = vRefl;
            uv.xy += vec2(grad.x, grad.y * 0.35) * amp * uv.w;

            // vertical smear: lights stretch into soft streaks down the water.
            // The tap offset is dithered per pixel to hide banding between taps,
            // but the dither is fixed in time: re-rolling it every frame made the
            // bright reflected lights (the quay lamps) boil and vibrate.
            vec3 refl = vec3(0.0);
            float wsum = 0.0;
            float jitter = hash12(gl_FragCoord.xy);
            float stepY = (0.0016 + 0.006 * t) * uv.w;
            for (int k = 0; k < 8; k++) {
              if (float(k) >= uTaps) break; // fewer smear taps at lower budget steps
              float f = (float(k) + jitter) / uTaps * 2.0 - 1.0;
              float wk = 1.0 - abs(f) * 0.6;
              vec4 o = uv; o.y += f * 3.0 * stepY;
              refl += texture2DProj(tDiffuse, o).rgb * wk;
              wsum += wk;
            }
            refl /= wsum;
            // wave faces tilted toward the eye reflect brighter, backs darker:
            // this is what breaks the streaks into natural, irregular dashes
            vec2 toEye = normalize(cameraPosition.xz - vWorld.xz);
            refl *= clamp(1.0 + dot(grad, toEye) * 0.9, 0.5, 1.4);

            float fresnel = mix(0.85, 0.22, smoothstep(0.0, 0.8, t));
            col = mix(col, refl * vec3(0.9, 0.84, 0.95), fresnel);

            // sparkles on the swell along the sun's path
            float near = exp(-abs(az - uSunAz) * FOCAL_PX / 260.0);
            float spark = smoothstep(0.34, 0.42, hFine) * step(dist, 400.0);
            col += ${glslColor("#FFD58A")} * spark * near * (1.0 - t) * 0.35 * sunUp;

            col = mix(col, strip, glitter * 0.75);
            col = mix(col, ${glslColor("#FFB347")}, hz * 0.3);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      },
    });
    // The reflection camera is a clone of the main camera and inherits its
    // layers; drop layer 1 so main-camera-only effects (sun corona, stars,
    // motes, haze sheets) are not drawn a second time into the reflection.
    const baseCamera = r.getReflectionCamera.bind(r);
    r.getReflectionCamera = (camera) => {
      const rc = baseCamera(camera);
      rc.layers.disable(1);
      return rc;
    };
    r.rotation.x = -Math.PI / 2;
    r.renderOrder = -5;
    r.frustumCulled = false;
    const u = (r.material as ShaderMaterial).uniforms;
    u.uTime = sharedUniforms.uTime;
    u.uDusk = sharedUniforms.uDusk;
    u.uDawn = sharedUniforms.uDawn;
    return r;
  }, []);

  // Reflection render-target size: canvas size × pixel ratio × tier fraction ×
  // budget step. Re-applied only when one of those changes (never per frame).
  const applied = useRef("");
  const live = useRef<Reflector | null>(null);
  useEffect(() => {
    applied.current = "";
  }, [width, height, dpr]);

  useEffect(
    () => () => {
      reflector.dispose();
    },
    [reflector],
  );

  useFrame(({ camera }) => {
    const g = group.current;
    if (!g) return;
    g.position.x = camera.position.x;
    g.position.z = camera.position.z;
    const r = live.current;
    if (!r) return;
    const level = worldState.budget;
    const on = level < REFLECTION_OFF_AT;
    // Hidden objects are not rendered, so the whole reflection pass is skipped.
    r.visible = on;
    if (!on) return;
    const scale = resolution * scaleAt(level);
    const key = `${width}x${height}@${dpr}*${scale}`;
    if (key !== applied.current) {
      applied.current = key;
      r.getRenderTarget().setSize(Math.max(64, Math.round(width * dpr * scale)), Math.max(64, Math.round(height * dpr * scale)));
    }
    const u = (r.material as ShaderMaterial).uniforms;
    u.uTaps.value = tapsAt(level);
    u.uOctaves.value = octavesAt(level);
  });

  return (
    <group ref={group}>
      <primitive ref={live} object={reflector} />
    </group>
  );
}

function SimpleWater({ mirrored, standIn = false }: { mirrored: boolean; standIn?: boolean }) {
  const ref = useRef<Mesh>(null);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: sharedUniforms.uTime,
          uDusk: sharedUniforms.uDusk,
          uDawn: sharedUniforms.uDawn,
          uReflect: { value: mirrored ? 1 : 0 },
          uSunAz: { value: SUN_AZIMUTH },
        },
        vertexShader: /* glsl */ `
          varying vec3 vWorld;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorld = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: /* glsl */ `
          ${GLSL_COMMON}
          uniform float uTime;
          uniform float uDusk;
          uniform float uDawn;
          uniform float uReflect;
          uniform float uSunAz;
          varying vec3 vWorld;
          void main() {
            ${VIEW}
            ${SURFACE}
            col = mix(col, strip, glitter);
            col = mix(col, ${glslColor("#FFB347")}, hz * 0.35);
            // Reflected skyline shows through near the horizon (SVG: 28 %, fading by 60 % depth)
            float reflectFade = uReflect * (1.0 - smoothstep(0.0, 0.6, t)) * (0.85 + swell * 0.6);
            gl_FragColor = vec4(col, 1.0 - 0.28 * reflectFade * (1.0 - glitter));
          }
        `,
      }),
    [mirrored],
  );

  useFrame(({ camera }) => {
    if (ref.current) {
      // As a stand-in it shows only once the budget has switched the planar reflection off.
      if (standIn) ref.current.visible = worldState.budget >= REFLECTION_OFF_AT;
      ref.current.position.x = camera.position.x;
      ref.current.position.z = camera.position.z;
    }
  });

  return (
    <mesh ref={ref} material={material} rotation-x={-Math.PI / 2} renderOrder={-5} frustumCulled={false}>
      <planeGeometry args={[24000, 24000, 1, 1]} />
    </mesh>
  );
}

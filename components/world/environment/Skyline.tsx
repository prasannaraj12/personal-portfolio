"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  type InstancedMesh,
  Matrix4,
  Quaternion,
  ShaderMaterial,
  Vector3,
} from "three";
import { glslColor, srgb, SUN_AZIMUTH } from "../framing";
import { GLSL_COMMON } from "../shaders/common";
import type { SkylineLayer } from "../geometry/skyline";
import { sharedUniforms } from "../state";

const unitBox = (() => {
  const g = new BoxGeometry(1, 1, 1);
  g.translate(0, 0.5, 0); // base at y = 0
  return g;
})();

export interface SkylineLook {
  /** silhouette colour */
  color: string;
  /** colour the layer dissolves toward with distance (aerial perspective) */
  haze: string;
  /** 0–1: how far the layer has dissolved into the atmosphere */
  fog: number;
  /** strength of the warm rim where faces turn toward the sun */
  rim: number;
}

function makeMaterial(look: SkylineLook, mirror: boolean) {
  return new ShaderMaterial({
    // The mirrored copy shares exact planes with real geometry: its top face is
    // the water plane (y = 0) and, below the waterline, its faces coincide with
    // the building's own (bodies reach down to y = −2). Push it back in depth so
    // it always loses those ties — otherwise the waterline z-fights and
    // shimmers whenever the camera moves.
    ...(mirror ? { side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 } : {}),
    uniforms: {
      uTime: sharedUniforms.uTime,
      uDusk: sharedUniforms.uDusk,
      uDawn: sharedUniforms.uDawn,
      uColor: { value: srgb(look.color) },
      uHaze: { value: srgb(look.haze) },
      uFog: { value: look.fog },
      uRim: { value: look.rim },
      uSunAz: { value: SUN_AZIMUTH },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSize;   // width, height, depth (m)
      attribute vec3 aInfo;   // seed, occupancy (0 = no windows), metres per design px
      uniform float uSunAz;
      varying vec3 vNormalObj;
      varying vec2 vUv;
      varying vec3 vSize;
      varying vec3 vInfo;
      varying float vY;
      varying float vSunSide;   // +1: the sun is to this block's right
      varying float vSunNear;   // 1 when the block stands in front of the sun
      void main() {
        vNormalObj = normal;
        vUv = uv;
        vSize = aSize;
        vInfo = aInfo;
        vec3 origin = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float az = atan(origin.x, -origin.z);
        vSunSide = sign(uSunAz - az + 1e-4);
        vSunNear = exp(-abs(az - uSunAz) / 0.32);
        vec4 wp = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vY = wp.y;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      ${GLSL_COMMON}
      uniform float uTime;
      uniform float uDusk;
      uniform float uDawn;
      uniform vec3 uColor;
      uniform vec3 uHaze;
      uniform float uFog;
      uniform float uRim;
      varying vec3 vNormalObj;
      varying vec2 vUv;
      varying vec3 vSize;
      varying vec3 vInfo;
      varying float vY;
      varying float vSunSide;
      varying float vSunNear;

      // Window grid in design px (the SVG's 9 × 13 px cells, 3.2 × 5 px panes).
      // Floors switch on together (occupancy), panes glow with a soft halo,
      // and a few lights flick on and off over time.
      vec3 windowLight(float faceWidth, float seed) {
        float px = vInfo.z;
        float occ = vInfo.y;
        float u = vUv.x * faceWidth / px;
        float v = (1.0 - vUv.y) * vSize.y / px;
        if (u < 5.0 || u > faceWidth / px - 7.0 || v < 9.0 || v > vSize.y / px - 11.0) return vec3(0.0);
        vec2 cell = floor(vec2((u - 6.0) / 9.0, (v - 10.0) / 13.0));
        vec2 f = vec2(mod(u - 6.0, 9.0), mod(v - 10.0, 13.0));

        // more floors light up as the night deepens
        float floorOn = step(hash12(vec2(cell.y, seed * 0.37)), occ * 0.45 * (1.0 + 0.9 * uDusk) * (1.0 - 0.3 * uDawn));
        float p = floorOn > 0.5 ? 0.42 : 0.03;
        float r = hash12(cell + vec2(seed * 0.731, seed * 0.317));
        // occasional switching
        float epoch = floor(uTime / (9.0 + hash12(cell + seed) * 14.0) + hash12(cell * 3.1));
        float flip = step(hash12(cell + vec2(epoch * 1.7, seed)), 0.05);
        float lit = abs(step(r, p) - flip);
        if (lit < 0.5) return vec3(0.0);

        float pick = hash12(cell * 1.7 + vec2(seed * 0.113, 5.0));
        vec3 c = pick < 0.6 ? ${glslColor("#FFB347")} : pick < 0.75 ? ${glslColor("#FFD9A0")} : pick < 0.92 ? ${glslColor("#38E8FF")} : ${glslColor("#FF5E6C")};
        float a = pick < 0.75 ? 0.85 : 0.75;
        a *= 0.75 + 0.25 * hash12(cell + 7.7);

        // pane + soft halo (a cheap stand-in for bloom)
        vec2 fw = max(fwidth(vec2(u, v)), vec2(1e-3));
        vec2 dq = max(abs(f - vec2(1.6, 2.5)) - vec2(1.6, 2.5), 0.0);
        float d = length(dq);
        float pane = 1.0 - smoothstep(0.0, max(fw.x, fw.y) * 1.2, d);
        float halo = exp(-d / 1.4) * 0.35;
        float interior = mix(0.8, 1.1, clamp(f.y / 5.0, 0.0, 1.0));
        // panes shrink below a pixel far away: fade instead of aliasing
        float visible = smoothstep(0.3, 1.0, 1.0 / max(fw.x, fw.y));
        return c * a * visible * (pane * interior + halo);
      }

      void main() {
        vec3 n = abs(vNormalObj);
        float seed = floor(vInfo.x + 0.5) + (vNormalObj.x > 0.5 ? 400.0 : vNormalObj.x < -0.5 ? 800.0 : 0.0);
        float h = abs(vY);
        float top = vSize.y * (1.0 - vUv.y); // metres below this block's roof

        vec3 col = uColor;
        // sky light on the upper floors, darker street level
        col *= mix(0.82, 1.12, smoothstep(0.0, 1.0, vUv.y));

        // facade rhythm: pilasters and floor slabs, very low contrast
        if (n.z > 0.5 || n.x > 0.5) {
          float faceW = n.z > 0.5 ? vSize.x : vSize.z;
          float uu = vUv.x * faceW / vInfo.z;
          col *= 1.0 + 0.035 * step(fract(uu / 18.0), 0.12) - 0.025 * step(fract(top / vInfo.z / 13.0), 0.1);
        }

        // warm rim where the block turns toward the sun (back-lit silhouette)
        float rim = 0.0;
        if (n.z > 0.5) {
          float edge = vSunSide > 0.0 ? 1.0 - vUv.x : vUv.x;
          rim = exp(-edge * vSize.x / (vInfo.z * 1.3));
        } else if (n.x > 0.5 && sign(vNormalObj.x) == vSunSide) {
          rim = 0.4;
        }
        rim = max(rim, exp(-top / (vInfo.z * 1.2)) * 0.7) * uRim * (0.3 + 0.7 * vSunNear) * clamp(1.0 - 0.8 * uDusk + 0.7 * uDawn, 0.0, 1.0);
        col = mix(col, mix(${glslColor("#FF5E6C")}, ${glslColor("#FFB347")}, vSunNear * 0.6), clamp(rim, 0.0, 0.85) * 0.55);

        // windows
        if (vInfo.y > 0.0) {
          if (n.z > 0.5) col += windowLight(vSize.x, seed);
          else if (n.x > 0.5) col += windowLight(vSize.z, seed) * 0.8;
        }

        // aerial perspective: distant layers and low floors dissolve into the haze
        float fog = uFog * (0.65 + 0.35 * exp(-h / 70.0));
        col = mix(col, uHaze, clamp(fog, 0.0, 1.0));
        ${mirror ? "col *= 0.8;" : ""}
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

interface Props {
  layer: SkylineLayer;
  look: SkylineLook;
  /** also draw the layer mirrored below the water */
  reflect: boolean;
}

/**
 * One skyline layer as a single instanced draw call (plus one for its
 * reflection). Windows are procedural in the fragment shader — no textures.
 */
export function Skyline({ layer, look, reflect }: Props) {
  const mesh = useRef<InstancedMesh>(null);
  const mirror = useRef<InstancedMesh>(null);
  const count = layer.blocks.length;

  const geometry = useMemo(() => {
    const g = unitBox.clone();
    const size = new Float32Array(count * 3);
    const info = new Float32Array(count * 3);
    layer.blocks.forEach((b, i) => {
      size.set([b.w, b.y1 - b.y0, b.d], i * 3);
      info.set([b.seed, b.windows, b.px], i * 3);
    });
    g.setAttribute("aSize", new InstancedBufferAttribute(size, 3));
    g.setAttribute("aInfo", new InstancedBufferAttribute(info, 3));
    return g;
  }, [layer, count]);

  const material = useMemo(() => makeMaterial(look, false), [look]);
  const mirrorMaterial = useMemo(() => makeMaterial(look, true), [look]);

  useLayoutEffect(() => {
    const m = new Matrix4();
    const q = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const pos = new Vector3();
    const scale = new Vector3();
    layer.blocks.forEach((b, i) => {
      q.setFromAxisAngle(up, b.rotY);
      pos.set(b.x, b.y0, b.z);
      scale.set(b.w, b.y1 - b.y0, b.d);
      m.compose(pos, q, scale);
      mesh.current?.setMatrixAt(i, m);
      // mirror about the water plane (y = 0)
      // (clipped at the waterline so it never pokes above the surface)
      const base = Math.max(b.y0, 0);
      pos.set(b.x, -base, b.z);
      scale.set(b.w, -(b.y1 - base), b.d);
      m.compose(pos, q, scale);
      mirror.current?.setMatrixAt(i, m);
    });
    if (mesh.current) {
      mesh.current.instanceMatrix.needsUpdate = true;
      mesh.current.computeBoundingSphere();
    }
    if (mirror.current) {
      mirror.current.instanceMatrix.needsUpdate = true;
      mirror.current.computeBoundingSphere();
    }
  }, [layer, reflect]);

  return (
    <>
      <instancedMesh ref={mesh} args={[geometry, material, count]} />
      {reflect && <instancedMesh ref={mirror} args={[geometry, mirrorMaterial, count]} />}
    </>
  );
}

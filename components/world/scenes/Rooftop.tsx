"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CylinderGeometry,
  Group,
  LinearMipmapLinearFilter,
  Matrix4,
  PlaneGeometry,
  ShaderMaterial,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { profileData } from "@/data/profile";
import { FOCAL_PX, SUN_DIR } from "../framing";
import { VIEWPOINTS } from "../journey";
import { cameraJourney, sharedUniforms } from "../state";
import { ROOFTOP_BILLBOARD, rooftopVisibility } from "./rooftop-layout";

/**
 * Chapter 2 · The Rooftop.
 *
 * The camera stands on a roof 60 m above the bay. Across the street, on a lower
 * roof, an ivory billboard lit by three uplights carries the owner's name and
 * role (straight from data/profile.ts). Our own roof edge, a water tower and a
 * mast frame the left of the shot; the sunset and skyline stay open above.
 *
 * Built in the rooftop camera's own horizontal frame (−Z is where it looks),
 * merged into two draw calls (structure, poster), kept off the reflection
 * camera (layer 1) and hidden away from this chapter.
 */

const VIEW = VIEWPOINTS[1];
const EYE_Y = VIEW.pos[1];

/** Local point on the ray through a design-frame pixel, `forward` metres ahead (horizontal). */
function alongRay(px: number, py: number, forward: number) {
  const d = new Vector3((px - 800) / FOCAL_PX, (450 - py) / FOCAL_PX, -1);
  d.applyAxisAngle(new Vector3(1, 0, 0), VIEW.pitch);
  return d.multiplyScalar(forward / -d.z).add(new Vector3(0, EYE_Y, 0));
}

/** 0 plain · 1 building with windows · 2 lamp · 3 beacon · 4 lit edge; +10 = our own roof (its own visibility). */
type Kind = number;

function part(geometry: BufferGeometry, matrix: Matrix4, kind: Kind) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  g.applyMatrix4(matrix);
  g.deleteAttribute("uv");
  const n = g.getAttribute("position").count;
  g.setAttribute("aKind", new BufferAttribute(new Float32Array(n).fill(kind), 1));
  return g;
}

const m4 = (x: number, y: number, z: number, ry = 0) => new Matrix4().makeRotationY(ry).setPosition(x, y, z);
const box = (w: number, h: number, d: number) => new BoxGeometry(w, h, d);

function buildScene() {
  const parts: BufferGeometry[] = [];
  const { px, py, forward, width, height, turn } = ROOFTOP_BILLBOARD;

  // ---- The billboard across the street ----
  const c = alongRay(px, py, forward);
  const face = Math.atan2(-c.x, -c.z) + turn; // face the camera, then turn a little
  const right = new Vector3(Math.cos(face), 0, -Math.sin(face));
  const back = new Vector3(-Math.sin(face), 0, -Math.cos(face));
  const bottom = c.y - height / 2;
  const roofY = bottom - 3.4;
  const at = (r: number, y: number, b: number) =>
    new Vector3().copy(c).addScaledVector(right, r).addScaledVector(back, b).setY(y);

  // Cabinet behind the poster, catwalk, two legs with cross bracing
  let p = at(0, c.y, 0.45);
  parts.push(part(box(width + 0.6, height + 0.6, 0.7), m4(p.x, p.y, p.z, face), 0));
  p = at(0, bottom - 0.35, -0.55);
  parts.push(part(box(width + 0.4, 0.14, 1.3), m4(p.x, p.y, p.z, face), 0));
  for (const r of [-width * 0.3, width * 0.3]) {
    p = at(r, (roofY + bottom) / 2, 0.6);
    parts.push(part(box(0.5, bottom - roofY + 0.6, 0.5), m4(p.x, p.y, p.z, face), 0));
  }
  p = at(0, roofY + 1.6, 0.6);
  parts.push(part(box(width * 0.62, 0.18, 0.18), m4(p.x, p.y, p.z, face), 0));
  // Three uplights on short arms in front of the catwalk
  for (const r of [-width / 3, 0, width / 3]) {
    p = at(r, bottom - 0.2, -1.6);
    parts.push(part(box(0.06, 0.06, 1.3), m4(p.x, p.y, p.z, face), 0));
    p = at(r, bottom - 0.12, -2.25);
    parts.push(part(box(0.7, 0.3, 0.42), m4(p.x, p.y, p.z, face), 2));
  }
  // The building it stands on
  // (it extends to the right: the camera later flies past on the left)
  const depth = 26;
  const bw = width + 14;
  const bx = bw / 2 - width / 2 - 1;
  p = at(bx, roofY / 2, depth / 2 - 4);
  parts.push(part(box(bw, roofY, depth), m4(p.x, p.y, p.z, face), 1));
  // Parapet and a couple of roof units
  p = at(bx, roofY + 0.45, -3.7);
  parts.push(part(box(bw, 0.9, 0.35), m4(p.x, p.y, p.z, face), 0));
  p = at(width / 2 + 2.5, roofY + 0.9, 6);
  parts.push(part(box(3.2, 1.8, 2.4), m4(p.x, p.y, p.z, face), 0));
  p = at(-width / 2 - 2, roofY + 0.7, 9);
  parts.push(part(box(2.4, 1.4, 2), m4(p.x, p.y, p.z, face), 0));

  // ---- Our own roof: its edge runs from beside the camera away to the left ----
  const ROOF_Y = EYE_Y - 2.3;
  const OURS = 10;
  const edgeA = new Vector3(5.6, ROOF_Y, 1.2);
  const edgeB = new Vector3(-12, ROOF_Y, -21);
  const along = edgeB.clone().sub(edgeA).normalize();
  const inward = new Vector3(along.z, 0, -along.x); // the roof lies to this side
  if (inward.dot(new Vector3(0, ROOF_Y, 0).sub(edgeA)) < 0) inward.negate();
  const yaw = Math.atan2(-along.z, along.x);
  const onEdge = (t: number) => edgeA.clone().lerp(edgeB, t);
  const mid = onEdge(0.5);
  // only the top 22 m: the camera climbs up beside this building, never sees its foot
  const slab = mid.clone().addScaledVector(inward, 16);
  parts.push(part(box(60, 22, 32), m4(slab.x, ROOF_Y - 11, slab.z, yaw), OURS));
  const kerb = mid.clone().addScaledVector(inward, 0.2);
  parts.push(part(box(60, 0.36, 0.4), m4(kerb.x, ROOF_Y + 0.18, kerb.z, yaw), OURS + 4));

  // Water tower on legs, a vent and a mast with a red beacon
  const tw = onEdge(0.86).addScaledVector(inward, 5);
  for (const [dx, dz] of [
    [-1.3, -1.3],
    [1.3, -1.3],
    [-1.3, 1.3],
    [1.3, 1.3],
  ]) {
    parts.push(part(box(0.22, 5.2, 0.22), m4(tw.x + dx, ROOF_Y + 2.6, tw.z + dz), OURS));
  }
  parts.push(part(new CylinderGeometry(2.3, 2.3, 4.2, 18, 1), m4(tw.x, ROOF_Y + 7.3, tw.z), OURS));
  parts.push(part(new CylinderGeometry(0.15, 2.5, 1.5, 18, 1), m4(tw.x, ROOF_Y + 10.15, tw.z), OURS));
  const vent = onEdge(0.55).addScaledVector(inward, 4);
  parts.push(part(box(2.6, 1.5, 2), m4(vent.x, ROOF_Y + 0.75, vent.z, yaw), OURS));
  const mast = onEdge(0.7).addScaledVector(inward, 9);
  parts.push(part(box(0.16, 13, 0.16), m4(mast.x, ROOF_Y + 6.5, mast.z), OURS));
  parts.push(part(box(0.42, 0.42, 0.42), m4(mast.x, ROOF_Y + 13.1, mast.z), OURS + 3));

  const structure = mergeGeometries(parts, false)!;
  structure.computeBoundingSphere();
  parts.forEach((g) => g.dispose());

  const poster = new PlaneGeometry(width, height);
  poster.applyMatrix4(m4(c.x, c.y, c.z, face));
  return { structure, poster };
}

/** The poster artwork: ivory vinyl, the name in Bebas, the role in Instrument Serif. */
function paintPoster(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width: W, height: H } = canvas;
  const css = getComputedStyle(document.documentElement);
  const display = css.getPropertyValue("--font-bebas").trim() || "Impact, sans-serif";
  const serif = css.getPropertyValue("--font-instrument-serif").trim() || "Georgia, serif";

  ctx.fillStyle = "#f3eee4";
  ctx.fillRect(0, 0, W, H);
  // faint print grain so the lit vinyl doesn't read as a flat UI panel
  const grain = ctx.createLinearGradient(0, 0, 0, H);
  grain.addColorStop(0, "rgba(120,90,60,0.10)");
  grain.addColorStop(1, "rgba(120,90,60,0)");
  ctx.fillStyle = grain;
  ctx.fillRect(0, 0, W, H);

  const pad = W * 0.06;
  ctx.fillStyle = "#121019";
  ctx.textBaseline = "alphabetic";
  let size = H * 0.5;
  ctx.font = `${size}px ${display}`;
  const name = profileData.name;
  const maxW = W - pad * 2;
  const measured = ctx.measureText(name).width;
  if (measured > maxW) {
    size *= maxW / measured;
    ctx.font = `${size}px ${display}`;
  }
  ctx.fillText(name, pad, H * 0.56);

  // the role, in the serif accent
  const role = profileData.role
    .split(" ")
    .map((w) => (/^[A-Z]{1,3}$/.test(w) || w === "/" ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .join(" ");
  ctx.fillStyle = "#c8323f";
  ctx.font = `italic ${H * 0.2}px ${serif}`;
  ctx.fillText(role, pad, H * 0.8);

  // a slim rule and the city, bottom right
  ctx.fillStyle = "#121019";
  ctx.fillRect(pad, H * 0.885, W - pad * 2, H * 0.006);
  ctx.font = `${H * 0.06}px ${display}`;
  ctx.textAlign = "right";
  ctx.fillText(profileData.location.split(",")[0].toUpperCase(), W - pad, H * 0.8);
  ctx.textAlign = "left";
}

/** This scene's uniforms (module-level, like sharedUniforms: written in the frame loop). */
const stage = {
  uTime: sharedUniforms.uTime,
  uDusk: sharedUniforms.uDusk,
  uDawn: sharedUniforms.uDawn,
  uStreet: { value: 0 },
  uRoof: { value: 0 },
  uLights: { value: 0 },
  uSun: { value: SUN_DIR.clone() },
};

function makePosterTexture() {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = Math.round(2048 * (ROOFTOP_BILLBOARD.height / ROOFTOP_BILLBOARD.width));
  const t = new CanvasTexture(canvas);
  t.anisotropy = 4;
  t.minFilter = LinearMipmapLinearFilter;
  return t;
}

function repaint(texture: CanvasTexture) {
  paintPoster(texture.image as HTMLCanvasElement);
  texture.needsUpdate = true;
}

export function Rooftop() {
  const group = useRef<Group>(null);
  const { structure, poster } = useMemo(() => buildScene(), []);

  const texture = useMemo(() => makePosterTexture(), []);
  const gl = useThree((s) => s.gl);

  // Paint now and again once the web fonts are in; upload straight away, so the
  // first frame that shows the billboard doesn't stall on the texture upload.
  useEffect(() => {
    if (!texture) return;
    let alive = true;
    const paint = () => {
      if (!alive) return;
      repaint(texture);
      gl.initTexture(texture);
    };
    paint();
    document.fonts?.ready.then(paint).catch(() => {});
    return () => {
      alive = false;
    };
  }, [texture, gl]);

  const uniforms = useMemo(() => ({ ...stage, uPoster: { value: texture } }), [texture]);

  const solid = useMemo(
    () =>
      new ShaderMaterial({
        uniforms,
        vertexShader: /* glsl */ `
          attribute float aKind;
          varying vec3 vN;
          varying vec3 vW;
          varying float vKind;
          void main() {
            vKind = aKind;
            vN = normalize(mat3(modelMatrix) * normal);
            vec4 w = modelMatrix * vec4(position, 1.0);
            vW = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uDusk, uDawn, uStreet, uRoof, uLights;
          uniform vec3 uSun;
          varying vec3 vN;
          varying vec3 vW;
          varying float vKind;
          float bayer(vec2 p) {
            vec2 q = mod(floor(p), 4.0);
            float a = mod(q.x + 2.0 * q.y, 4.0);
            return (mod(q.x * 3.0 + q.y * 2.0, 4.0) * 4.0 + a) / 16.0 + 1.0 / 32.0;
          }
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main() {
            float ours = step(9.5, vKind);
            float kind = vKind - 10.0 * ours;
            // dissolve in and out (opaque, so nothing ghosts through)
            if (mix(uStreet, uRoof, ours) <= bayer(gl_FragCoord.xy)) discard;
            vec3 base = vec3(0.045, 0.040, 0.075);
            // sky light on the tops, the low sun grazing the faces turned toward it
            float top = max(vN.y, 0.0);
            float sun = max(dot(vN, uSun), 0.0) * (1.0 - vN.y);
            vec3 col = base + top * vec3(0.10, 0.07, 0.13) * (1.0 - 0.5 * uDusk)
              + sun * vec3(0.34, 0.15, 0.10) * (1.0 - 0.75 * uDusk);
            if (kind > 0.5 && kind < 1.5 && abs(vN.y) < 0.5) {
              // office windows: a 2.6 m × 3.4 m grid, a few lit, more as the night deepens
              vec2 g = vec2(dot(vW.xz, vec2(-vN.z, vN.x)) / 2.6, vW.y / 3.4);
              vec2 cell = floor(g);
              vec2 f = fract(g);
              float pane = step(0.18, f.x) * step(f.x, 0.82) * step(0.25, f.y) * step(f.y, 0.8);
              float on = step(hash(cell + floor(vW.xz * 0.01)), 0.08 + 0.14 * uDusk);
              vec3 lamp = mix(vec3(1.0, 0.72, 0.42), vec3(0.62, 0.78, 1.0), step(0.8, hash(cell.yx)));
              col += pane * on * lamp * 0.6;
              col += pane * (1.0 - on) * vec3(0.03, 0.03, 0.05);
            }
            if (kind > 3.5) col += top * vec3(0.30, 0.16, 0.15) * (1.0 - 0.55 * uDusk);
            if (kind > 1.5 && kind < 2.5) col = mix(vec3(0.09, 0.08, 0.1), vec3(1.0, 0.86, 0.62), uLights);
            if (kind > 2.5 && kind < 3.5) col = vec3(1.0, 0.16, 0.12) * (0.25 + 0.75 * step(0.5, fract(uTime * 0.55)));
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [uniforms],
  );

  const print = useMemo(
    () =>
      new ShaderMaterial({
        uniforms,
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          uniform sampler2D uPoster;
          uniform float uDusk, uStreet, uLights;
          varying vec2 vUv;
          float bayer(vec2 p) {
            vec2 q = mod(floor(p), 4.0);
            float a = mod(q.x + 2.0 * q.y, 4.0);
            return (mod(q.x * 3.0 + q.y * 2.0, 4.0) * 4.0 + a) / 16.0 + 1.0 / 32.0;
          }
          void main() {
            if (uStreet <= bayer(gl_FragCoord.xy)) discard;
            vec3 ink = texture2D(uPoster, vUv).rgb;
            // three uplights below the poster: bright pools at the bottom edge, fading upward
            float pools = 0.0;
            for (int i = 0; i < 3; i++) {
              float x = (float(i) + 0.5) / 3.0;
              vec2 d = vec2((vUv.x - x) * 2.6, vUv.y + 0.08);
              pools += exp(-dot(d, d) * 2.2);
            }
            float lit = mix(0.16, 0.5 + 0.62 * pools, uLights);
            vec3 warm = mix(vec3(1.0), vec3(1.0, 0.9, 0.76), 0.6);
            vec3 col = ink * warm * lit;
            // dusk sky light keeps it from glowing like a screen at golden hour
            col = mix(col, ink * vec3(0.96, 0.84, 0.78), 0.35 * (1.0 - uDusk) * uLights);
            gl_FragColor = vec4(min(col, vec3(1.0)), 1.0);
          }`,
      }),
    [uniforms],
  );

  useEffect(
    () => () => {
      structure.dispose();
      poster.dispose();
      solid.dispose();
      print.dispose();
      texture?.dispose();
    },
    [structure, poster, solid, print, texture],
  );

  useFrame(() => {
    const v = rooftopVisibility(cameraJourney.value);
    stage.uStreet.value = v.street;
    stage.uRoof.value = v.roof;
    stage.uLights.value = v.lights;
    if (group.current) group.current.visible = v.street > 0.01 || v.roof > 0.01;
  });

  return (
    <group ref={group} position={[VIEW.pos[0], 0, VIEW.pos[2]]} rotation={[0, VIEW.yaw, 0]} visible={false}>
      <mesh geometry={structure} material={solid} layers={1} />
      <mesh geometry={poster} material={print} layers={1} />
    </group>
  );
}

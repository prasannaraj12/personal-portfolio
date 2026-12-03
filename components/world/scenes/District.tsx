"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { projectsData } from "@/data/projects";
import {
  BUILDINGS,
  DISTRICT_GROUND,
  DISTRICT_ROADS,
  districtVisibility,
  type Building,
} from "@/lib/district/layout";
import { CATEGORY_TONE } from "@/components/experience/projects/tones";
import { srgb } from "../framing";
import { cameraJourney, sharedUniforms, worldState } from "../state";

/**
 * Chapter 3 · The Project District.
 *
 * Ten buildings on a waterfront block, one per project, each shaped after what
 * the project does (lib/district/layout.ts). Lit avenues tie them together.
 * The DOM lays its hit areas over them (components/experience/projects/District);
 * the selection and hover arrive through worldState.district and light the
 * building up: brighter windows, its trim in the project's colour, and a soft
 * beam above the selected one.
 *
 * Two merged meshes (structure, light effects): two draw calls. Off the
 * reflection camera (layer 1), dissolved in/out around the chapter.
 */

// Surface kinds (aKind)
const WALL = 0; // walls with windows
const PLAIN = 1; // roofs, plinths, solid shells
const TRIM = 2; // emissive trim in the project's colour
const GLASS = 3; // lit glass (greenhouses, the lantern, the pitch)
const LAMP = 4; // warm street and quay lights
const GROUND = 5; // the block and the avenues
const BEACON = 6; // blinking red aviation light
const ROAD = 7; // asphalt
const LINE = 8; // lit centre lines

const NONE = -1;

interface Part {
  g: BufferGeometry;
  kind: number;
  id: number;
  tone: [number, number, number];
}

const WHITE: [number, number, number] = [1, 0.85, 0.6];

function toneOf(id: string): [number, number, number] {
  const p = projectsData.find((q) => q.id === id);
  const v = srgb(p ? CATEGORY_TONE[p.category] : "#FFB347");
  return [v.x, v.y, v.z];
}

function bake(parts: Part[]) {
  const geos = parts.map(({ g, kind, id, tone }) => {
    const n = g.index ? g.toNonIndexed() : g;
    if (n.getAttribute("uv")) n.deleteAttribute("uv");
    const count = n.getAttribute("position").count;
    n.setAttribute(
      "aKind",
      new BufferAttribute(new Float32Array(count).fill(kind), 1),
    );
    n.setAttribute(
      "aId",
      new BufferAttribute(new Float32Array(count).fill(id), 1),
    );
    const t = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) t.set(tone, i * 3);
    n.setAttribute("aTone", new BufferAttribute(t, 3));
    return n;
  });
  const merged = mergeGeometries(geos, false)!;
  geos.forEach((g) => g.dispose());
  merged.computeBoundingSphere();
  return merged;
}

const at = (x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) =>
  new Matrix4()
    .makeRotationY(ry)
    .multiply(new Matrix4().makeRotationX(rx))
    .multiply(new Matrix4().makeRotationZ(rz))
    .setPosition(x, y, z);

function boxAt(w: number, h: number, d: number, m: Matrix4) {
  return new BoxGeometry(w, h, d).applyMatrix4(m);
}
function cylAt(
  rt: number,
  rb: number,
  h: number,
  seg: number,
  m: Matrix4,
  open = false,
) {
  return new CylinderGeometry(rt, rb, h, seg, 1, open).applyMatrix4(m);
}

/** The building for one project, by its kind. */
function building(b: Building, index: number, out: Part[]) {
  const tone = toneOf(b.id);
  const Y = DISTRICT_GROUND.y;
  const add = (g: BufferGeometry, kind: number) =>
    out.push({ g, kind, id: index, tone });
  const { x, z, w, d, h } = b;

  switch (b.kind) {
    case "tower": {
      // a core with a stack of database discs and a thin crown
      const core = h - 7;
      add(boxAt(w * 0.62, core, w * 0.62, at(x, Y + core / 2, z)), WALL);
      const discs = 6;
      for (let i = 0; i < discs; i++) {
        const y = Y + 4 + (i * (core - 6)) / (discs - 1);
        add(cylAt(w * 0.5, w * 0.5, 1.4, 28, at(x, y, z)), PLAIN);
        add(
          cylAt(w * 0.505, w * 0.505, 0.22, 28, at(x, y + 0.75, z), true),
          TRIM,
        );
      }
      add(cylAt(w * 0.36, w * 0.45, 2.2, 28, at(x, Y + core + 1.1, z)), TRIM);
      add(boxAt(0.35, 5, 0.35, at(x, Y + core + 4.5, z)), PLAIN);
      add(boxAt(0.6, 0.6, 0.6, at(x, Y + core + 7, z)), BEACON);
      break;
    }
    case "foundry": {
      // a long training hall with a saw-tooth roof, two cooling towers
      const hall = 9;
      add(boxAt(w, hall, d * 0.7, at(x, Y + hall / 2, z + d * 0.15)), WALL);
      for (let i = 0; i < 4; i++) {
        const px = x - w / 2 + (w / 4) * (i + 0.5);
        add(
          cylAt(
            2.2,
            2.2,
            d * 0.7,
            3,
            at(px, Y + hall + 1, z + d * 0.15, 0, Math.PI / 2, Math.PI / 6),
          ),
          PLAIN,
        );
      }
      add(
        boxAt(
          w,
          0.3,
          0.3,
          at(x, Y + hall - 1.2, z + d * 0.15 + d * 0.35 + 0.1),
        ),
        TRIM,
      );
      for (const ox of [-w * 0.28, w * 0.12]) {
        add(
          cylAt(
            2.6,
            3.6,
            h - 1,
            18,
            at(x + ox, Y + (h - 1) / 2, z - d * 0.38),
            true,
          ),
          PLAIN,
        );
        add(
          cylAt(
            2.62,
            2.62,
            0.3,
            18,
            at(x + ox, Y + h - 1.6, z - d * 0.38),
            true,
          ),
          TRIM,
        );
      }
      break;
    }
    case "broadcast": {
      // newsroom block with a running ticker band and a lattice mast
      const block = 16;
      add(boxAt(w, block, d, at(x, Y + block / 2, z)), WALL);
      add(boxAt(w + 0.3, 1.1, d + 0.3, at(x, Y + block - 3, z)), TRIM);
      const mastH = h - block;
      add(
        boxAt(0.5, mastH, 0.5, at(x + w * 0.2, Y + block + mastH / 2, z)),
        PLAIN,
      );
      for (let i = 1; i < 5; i++)
        add(
          boxAt(
            2.4 - i * 0.35,
            0.18,
            0.18,
            at(x + w * 0.2, Y + block + (i * mastH) / 5, z),
          ),
          PLAIN,
        );
      add(boxAt(0.6, 0.6, 0.6, at(x + w * 0.2, Y + h, z)), BEACON);
      add(
        cylAt(
          2.4,
          2.4,
          0.35,
          20,
          at(x - w * 0.25, Y + block + 1.8, z, 0.5, 1.1),
        ),
        PLAIN,
      );
      break;
    }
    case "arcade": {
      // a marketplace: a row of small shopfronts with lit awnings
      const shops = 5;
      const sw = w / shops;
      for (let i = 0; i < shops; i++) {
        const px = x - w / 2 + sw * (i + 0.5);
        const sh = 5 + ((i * 7) % 3);
        add(boxAt(sw - 0.4, sh, d, at(px, Y + sh / 2, z)), WALL);
        add(
          boxAt(sw - 0.6, 0.18, 2.2, at(px, Y + 3.2, z + d / 2 + 0.9, 0, 0.35)),
          i % 2 ? TRIM : LAMP,
        );
      }
      add(boxAt(w, 0.5, d + 1, at(x, Y + h, z)), PLAIN);
      break;
    }
    case "vault": {
      // a windowless vault behind a low perimeter wall, one lit slit
      const wall = 2.6;
      add(boxAt(w, wall, 0.6, at(x, Y + wall / 2, z + d / 2)), PLAIN);
      add(boxAt(w, wall, 0.6, at(x, Y + wall / 2, z - d / 2)), PLAIN);
      add(boxAt(0.6, wall, d, at(x - w / 2, Y + wall / 2, z)), PLAIN);
      add(boxAt(0.6, wall, d, at(x + w / 2, Y + wall / 2, z)), PLAIN);
      const c = w * 0.6;
      add(boxAt(c, h, c, at(x, Y + h / 2, z)), PLAIN);
      add(boxAt(c + 0.2, 0.35, c + 0.2, at(x, Y + h - 2.2, z)), TRIM);
      add(boxAt(2.4, 2, 0.3, at(x, Y + 1, z + c / 2 + 0.1)), TRIM);
      break;
    }
    case "observatory": {
      // base block, a dome with a lit slit, a dish on a short pylon
      const base = 10;
      add(boxAt(w, base, d, at(x, Y + base / 2, z)), WALL);
      const r = Math.min(w, d) * 0.36;
      add(
        new SphereGeometry(
          r,
          24,
          10,
          0,
          Math.PI * 2,
          0,
          Math.PI / 2,
        ).applyMatrix4(at(x - w * 0.12, Y + base, z)),
        PLAIN,
      );
      add(
        boxAt(
          0.5,
          0.3,
          r * 2.02,
          at(x - w * 0.12, Y + base + r * 0.72, z, 0, 0, 0),
        ),
        TRIM,
      );
      add(
        boxAt(0.4, 4, 0.4, at(x + w * 0.32, Y + base + 2, z + d * 0.2)),
        PLAIN,
      );
      add(
        cylAt(
          2.6,
          1.6,
          0.6,
          20,
          at(x + w * 0.32, Y + base + 4.6, z + d * 0.2, 0.4, -0.9),
        ),
        PLAIN,
      );
      break;
    }
    case "watchtower": {
      // a slim shaft, a glazed lantern room, a cap (the sweeping beam is in the light effects)
      const shaft = h - 6;
      add(boxAt(w * 0.5, shaft, w * 0.5, at(x, Y + shaft / 2, z)), WALL);
      add(boxAt(w * 0.8, 3.2, w * 0.8, at(x, Y + shaft + 1.6, z)), GLASS);
      add(boxAt(w * 0.95, 0.5, w * 0.95, at(x, Y + shaft + 3.45, z)), PLAIN);
      add(
        cylAt(0.2, w * 0.5, 2.2, 4, at(x, Y + shaft + 4.8, z, Math.PI / 4)),
        PLAIN,
      );
      add(boxAt(w * 0.82, 0.25, w * 0.82, at(x, Y + shaft - 0.1, z)), TRIM);
      break;
    }
    case "greenhouse": {
      // three arched glasshouses, an irrigation tank, lit channels
      for (let i = 0; i < 3; i++) {
        const px = x - w / 2 + 3.6 + i * 6.4;
        add(
          new CylinderGeometry(
            2.8,
            2.8,
            d * 0.85,
            16,
            1,
            false,
            -Math.PI / 2,
            Math.PI,
          ).applyMatrix4(at(px, Y, z, 0, -Math.PI / 2, 0)),
          GLASS,
        );
      }
      add(
        cylAt(
          2.4,
          2.4,
          h - 1.5,
          18,
          at(x + w / 2 - 2.6, Y + 1.5 + (h - 1.5) / 2, z - d * 0.25),
        ),
        PLAIN,
      );
      add(
        boxAt(0.6, 0.6, 0.6, at(x + w / 2 - 2.6, Y + 0.75, z - d * 0.25)),
        PLAIN,
      );
      add(boxAt(w * 0.9, 0.12, 0.4, at(x, Y + 0.08, z + d / 2 + 0.8)), TRIM);
      break;
    }
    case "stadium": {
      // an oval bowl, a lit pitch and four floodlight masts
      const bowl = 9;
      const ring = new CylinderGeometry(1, 0.86, bowl, 36, 1, false);
      ring
        .applyMatrix4(new Matrix4().makeScale(w / 2, 1, d / 2))
        .applyMatrix4(at(x, Y + bowl / 2, z));
      add(ring, PLAIN);
      const pitch = new CylinderGeometry(1, 1, 0.2, 36);
      pitch
        .applyMatrix4(new Matrix4().makeScale(w * 0.36, 1, d * 0.32))
        .applyMatrix4(at(x, Y + bowl + 0.15, z));
      add(pitch, GLASS);
      const rim = new CylinderGeometry(1.005, 1.005, 0.3, 36, 1, true);
      rim
        .applyMatrix4(new Matrix4().makeScale(w / 2, 1, d / 2))
        .applyMatrix4(at(x, Y + bowl, z));
      add(rim, TRIM);
      for (const [sx, sz] of [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ]) {
        const mx = x + sx * w * 0.46;
        const mz = z + sz * d * 0.46;
        add(boxAt(0.35, h, 0.35, at(mx, Y + h / 2, mz)), PLAIN);
        add(
          boxAt(2.2, 1, 0.4, at(mx, Y + h, mz, sx * sz > 0 ? 0.6 : -0.6)),
          LAMP,
        );
      }
      break;
    }
    case "clinic": {
      // a cross-shaped block and a rooftop helipad ring
      const hh = h - 2;
      add(boxAt(w, hh, d * 0.4, at(x, Y + hh / 2, z)), WALL);
      add(boxAt(w * 0.4, hh, d, at(x, Y + hh / 2, z)), WALL);
      add(cylAt(w * 0.22, w * 0.22, 0.4, 28, at(x, Y + hh + 0.2, z)), PLAIN);
      add(
        cylAt(w * 0.2, w * 0.2, 0.42, 28, at(x, Y + hh + 0.22, z), true),
        TRIM,
      );
      add(boxAt(w + 0.3, 0.3, d * 0.4 + 0.3, at(x, Y + hh - 2, z)), TRIM);
      break;
    }
  }
}

function buildDistrict() {
  const parts: Part[] = [];
  const g = DISTRICT_GROUND;
  const shared = (geo: BufferGeometry, kind: number) =>
    parts.push({ g: geo, kind, id: NONE, tone: WHITE });

  // The block, its quay edge and lights
  const cx = (g.x0 + g.x1) / 2;
  const cz = (g.z0 + g.z1) / 2;
  shared(boxAt(g.x1 - g.x0, 3, g.z0 - g.z1, at(cx, g.y - 1.5, cz)), GROUND);
  shared(boxAt(g.x1 - g.x0, 0.12, 0.25, at(cx, g.y + 0.05, g.z0)), LAMP);
  shared(boxAt(0.25, 0.12, g.z0 - g.z1, at(g.x0, g.y + 0.05, cz)), LAMP);
  shared(boxAt(0.25, 0.12, g.z0 - g.z1, at(g.x1, g.y + 0.05, cz)), LAMP);

  // Avenues: dark asphalt with a lit centre line, and a lamp at every crossing
  for (const [x0, z0, x1, z1] of DISTRICT_ROADS) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const ry = Math.atan2(-(z1 - z0), x1 - x0);
    const mx = (x0 + x1) / 2;
    const mz = (z0 + z1) / 2;
    shared(boxAt(len, 0.1, 5, at(mx, g.y + 0.02, mz, ry)), ROAD);
    shared(boxAt(len - 2, 0.12, 0.3, at(mx, g.y + 0.04, mz, ry)), LINE);
  }
  for (const [ax0, az0, ax1, az1] of DISTRICT_ROADS)
    for (const [bx0, bz0, bx1, bz1] of DISTRICT_ROADS) {
      if (az0 !== az1 || bx0 !== bx1) continue; // horizontal × vertical
      const x = bx0;
      const z = az0;
      if (x < Math.min(ax0, ax1) || x > Math.max(ax0, ax1) || z < Math.min(bz0, bz1) || z > Math.max(bz0, bz1)) continue;
      for (const [ox, oz] of [
        [-3.2, -3.2],
        [3.2, 3.2],
      ]) {
        shared(boxAt(0.25, 4, 0.25, at(x + ox, g.y + 2, z + oz)), PLAIN);
        shared(boxAt(0.7, 0.35, 0.7, at(x + ox, g.y + 4.1, z + oz)), LAMP);
      }
    }

  BUILDINGS.forEach((b, i) => building(b, i, parts));
  return bake(parts);
}

/** Light effects: the beam above the selected building and Fakeo's sweeping searchlight. */
function buildEffects() {
  // a tall soft beam (unit cylinder, scaled and moved per frame)
  const beam = new CylinderGeometry(1, 1, 1, 24, 1, true).translate(0, 0.5, 0);
  const n = beam.getAttribute("position").count;
  beam.setAttribute("aFx", new BufferAttribute(new Float32Array(n).fill(0), 1));
  // the searchlight: a long flat cone pointing out from the lantern
  const tower = WATCH;
  const cone = new CylinderGeometry(0.4, 7, 70, 16, 1, true)
    .rotateZ(Math.PI / 2)
    .translate(35, 0, 0)
    .translate(tower.x, DISTRICT_GROUND.y + tower.h - 4.4, tower.z);
  const m = cone.getAttribute("position").count;
  cone.setAttribute("aFx", new BufferAttribute(new Float32Array(m).fill(1), 1));
  return { beam, cone };
}

const TONES = BUILDINGS.map((b) => toneOf(b.id));
const WATCH = BUILDINGS.find((b) => b.kind === "watchtower")!;

/** This scene's uniforms (module-level: written in the frame loop, like sharedUniforms). */
const stage = {
  uTime: sharedUniforms.uTime,
  uDusk: sharedUniforms.uDusk,
  uVis: { value: 0 },
  uSel: { value: 0 },
  uHover: { value: -1 },
  uGlow: { value: 1 },
};

const fxStage = {
  uTime: sharedUniforms.uTime,
  uVis: stage.uVis,
  uTone: { value: srgb("#FFB347") },
  uPivot: { value: [WATCH.x, WATCH.z] },
};

const DITHER = /* glsl */ `
  float bayer(vec2 p) {
    vec2 q = mod(floor(p), 4.0);
    float a = mod(q.x + 2.0 * q.y, 4.0);
    return (mod(q.x * 3.0 + q.y * 2.0, 4.0) * 4.0 + a) / 16.0 + 1.0 / 32.0;
  }
`;

export function District() {
  const structure = useMemo(() => buildDistrict(), []);
  const fx = useMemo(() => buildEffects(), []);
  const beamRef = useRef<Mesh>(null);
  const group = useRef<Group>(null);

  const solid = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: stage,
        vertexShader: /* glsl */ `
          attribute float aKind;
          attribute float aId;
          attribute vec3 aTone;
          varying vec3 vN;
          varying vec3 vW;
          varying float vKind;
          varying float vId;
          varying vec3 vTone;
          void main() {
            vKind = aKind; vId = aId; vTone = aTone;
            vN = normalize(normal);
            vec4 w = modelMatrix * vec4(position, 1.0);
            vW = w.xyz;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uTime, uDusk, uVis, uSel, uHover, uGlow;
          varying vec3 vN;
          varying vec3 vW;
          varying float vKind;
          varying float vId;
          varying vec3 vTone;
          ${DITHER}
          float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
          void main() {
            if (uVis <= bayer(gl_FragCoord.xy)) discard;
            float own = step(-0.5, vId);
            float sel = own * (1.0 - step(0.5, abs(vId - uSel)));
            float hov = own * (1.0 - step(0.5, abs(vId - uHover)));
            // with something hovered, the rest of the district steps back a little
            float back = own * step(-0.5, uHover) * (1.0 - hov) * (1.0 - sel);
            float lift = max(sel, hov);

            vec3 base = vec3(0.05, 0.045, 0.08);
            float top = max(vN.y, 0.0);
            vec3 col = base + top * vec3(0.05, 0.04, 0.08);
            // the selected building catches its own colour on every face
            col += lift * vTone * 0.08;

            if (vKind < 0.5 && abs(vN.y) < 0.5) {
              vec2 g = vec2(dot(vW.xz, vec2(-vN.z, vN.x)) / 4.0, vW.y / 4.0);
              vec2 cell = floor(g);
              vec2 f = fract(g);
              float pane = step(0.22, f.x) * step(f.x, 0.78) * step(0.3, f.y) * step(f.y, 0.75);
              float rate = 0.22 + 0.5 * lift;
              float on = step(hash(cell + vId * 17.0), rate);
              vec3 lamp = mix(vec3(1.0, 0.74, 0.45), vec3(0.6, 0.8, 1.0), step(0.78, hash(cell.yx + 3.0)));
              lamp = mix(lamp, vTone, 0.45 * lift);
              col += pane * on * lamp * (0.55 + 0.4 * lift);
              
            }
            if (vKind > 1.5 && vKind < 2.5) col = vTone * (0.42 + 0.6 * lift) * uGlow;
            if (vKind > 2.5 && vKind < 3.5) col = mix(vec3(0.16, 0.42, 0.4), vTone, 0.35) * (0.5 + 0.5 * lift) + vec3(0.02);
            if (vKind > 3.5 && vKind < 4.5) col = vec3(1.0, 0.78, 0.48) * 0.95;
            if (vKind > 4.5 && vKind < 5.5) col = vec3(0.055, 0.05, 0.08);
            if (vKind > 6.5 && vKind < 7.5) col = vec3(0.022, 0.02, 0.032);
            if (vKind > 7.5) col = vec3(1.0, 0.7, 0.38) * 0.55;
            if (vKind > 5.5 && vKind < 6.5) col = vec3(1.0, 0.15, 0.12) * (0.25 + 0.75 * step(0.5, fract(uTime * 0.5 + vId * 0.13)));
            col *= 1.0 - 0.35 * back;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    [],
  );

  const glow = useMemo(
    () =>
      new ShaderMaterial({
        uniforms: fxStage,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        side: DoubleSide,
        vertexShader: /* glsl */ `
          attribute float aFx;
          uniform float uTime;
          uniform vec2 uPivot;
          varying float vFx;
          varying float vH;
          varying vec3 vLocal;
          void main() {
            vFx = aFx;
            vec3 p = position;
            vLocal = p;
            vec4 w = modelMatrix * vec4(p, 1.0);
            if (aFx > 0.5) {
              // sweep the searchlight slowly round the tower
              float a = uTime * 0.35;
              vec2 r = w.xz - uPivot;
              w.xz = uPivot + vec2(r.x * cos(a) - r.y * sin(a), r.x * sin(a) + r.y * cos(a));
            }
            vH = position.y;
            gl_Position = projectionMatrix * viewMatrix * w;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uVis;
          uniform vec3 uTone;
          uniform vec2 uPivot;
          varying float vFx;
          varying float vH;
          varying vec3 vLocal;
          void main() {
            float a;
            vec3 c;
            if (vFx < 0.5) {
              a = 0.16 * pow(1.0 - clamp(vH, 0.0, 1.0), 1.6);
              c = uTone;
            } else {
              // fade along the cone's length (local x after the rotation)
              a = 0.075 * (1.0 - clamp(length(vLocal.xz - uPivot) / 70.0, 0.0, 1.0));
              c = vec3(1.0, 0.92, 0.75);
            }
            gl_FragColor = vec4(c * a * uVis, 1.0);
          }`,
      }),
    [],
  );

  useEffect(
    () => () => {
      structure.dispose();
      fx.beam.dispose();
      fx.cone.dispose();
      solid.dispose();
      glow.dispose();
    },
    [structure, fx, solid, glow],
  );

  useFrame(() => {
    const v = districtVisibility(cameraJourney.value);
    stage.uVis.value = v;
    if (group.current) group.current.visible = v > 0.01;
    if (v <= 0.01) return;
    const { selected, hover } = worldState.district;
    stage.uSel.value = selected;
    stage.uHover.value = hover;
    const b = BUILDINGS[selected];
    const beam = beamRef.current;
    if (b && beam) {
      const r = Math.max(b.w, b.d) * 0.42;
      beam.position.set(b.x, DISTRICT_GROUND.y + b.h, b.z);
      beam.scale.set(r, 70, r);
      const [tr, tg, tb] = TONES[selected];
      fxStage.uTone.value.set(tr, tg, tb);
    }
  });

  return (
    <group ref={group} visible={false}>
      <mesh geometry={structure} material={solid} layers={1} />
      <mesh
        ref={beamRef}
        geometry={fx.beam}
        material={glow}
        layers={1}
        renderOrder={12}
        frustumCulled={false}
      />
      <mesh
        geometry={fx.cone}
        material={glow}
        layers={1}
        renderOrder={12}
        frustumCulled={false}
      />
    </group>
  );
}

import { BufferAttribute, BufferGeometry, CatmullRomCurve3, SphereGeometry, TubeGeometry, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seeded } from "@/lib/seeded";
import { designRay, EYE, pxToMetres } from "../framing";

/**
 * Procedural palms.
 *
 * Foreground palms come from the SVG specs (seed, base x, height, lean, scale):
 * each is planted where its design-frame base meets the shore so the 3D crown
 * sits on the 2D silhouette. Promenade palms are placed directly in metres.
 * Every palm gets a tapered, ringed trunk and a full crown: rising young
 * fronds, a drooping main ring and a few dead fronds hanging below.
 */

export interface PalmSpec {
  seed: number;
  baseX: number;
  height: number;
  lean: number;
  scale: number;
}

/** The SVG palms (HeroScene) first; extras only on higher tiers / wider crops. */
export const PALMS: PalmSpec[] = [
  { seed: 31, baseX: 120, height: 560, lean: 70, scale: 1.1 },
  { seed: 41, baseX: 1545, height: 600, lean: -95, scale: 1.15 },
  { seed: 37, baseX: 330, height: 400, lean: -45, scale: 0.8 },
  { seed: 43, baseX: 1790, height: 520, lean: -60, scale: 1.0 },
];

const BASE_ROW = 960; // SVG palms are planted just below the frame

export interface PalmGeometry {
  trunk: BufferGeometry;
  fronds: BufferGeometry;
  base: Vector3;
}

interface PalmShape {
  seed: number;
  base: Vector3;
  /** bend control point and crown (world) */
  bend: Vector3;
  crown: Vector3;
  /** trunk radius at the base (m) */
  radius: number;
  /** typical frond length (m) */
  frond: number;
  /** fewer segments for distant palms */
  detail: number;
}

export function buildPalmShape(shape: PalmShape): PalmGeometry {
  const rand = seeded(shape.seed);
  const { base, bend: C, crown: T } = shape;
  const segments = Math.round(32 * shape.detail);
  const radial = shape.detail < 0.6 ? 6 : 10;

  // ---- Trunk: tapered tube with bark rings (uv.x runs up the trunk) ----
  const curve = new CatmullRomCurve3([base.clone().setY(base.y - 0.8), base.clone(), C, T]);
  const tube = new TubeGeometry(curve, segments, 1, radial, false);
  const pos = tube.getAttribute("position") as BufferAttribute;
  const p = new Vector3();
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const centre = curve.getPointAt(t);
    const r = shape.radius * (1 - 0.55 * t) * (1 + 0.25 * Math.exp(-t * 14)); // flared foot
    for (let j = 0; j <= radial; j++) {
      const idx = i * (radial + 1) + j;
      p.fromBufferAttribute(pos, idx).sub(centre).multiplyScalar(r).add(centre);
      pos.setXYZ(idx, p.x, p.y, p.z);
    }
  }
  tube.computeVertexNormals();

  const parts: BufferGeometry[] = [tube];
  for (let i = 0; i < 4; i++) {
    const nut = new SphereGeometry(shape.radius * 0.55, 8, 6);
    const a = (i / 4) * Math.PI * 2 + rand();
    nut.translate(T.x + Math.cos(a) * shape.radius * 0.7, T.y - shape.radius * (0.9 + rand() * 0.6), T.z + Math.sin(a) * shape.radius * 0.7);
    parts.push(nut);
  }
  const trunk = mergeGeometries(parts)!;

  // ---- Fronds ----
  const up = new Vector3(0, 1, 0);
  const positions: number[] = [];
  const uvs: number[] = [];
  const params: number[] = []; // seed, length (m), dead (0/1)
  const indices: number[] = [];
  let vertex = 0;

  const frond = (around: number, rise: number, L: number, droopK: number, dead: number) => {
    const dirH = new Vector3(Math.cos(around), 0, Math.sin(around));
    const fdir = dirH.clone().multiplyScalar(Math.cos(rise)).addScaledVector(up, Math.sin(rise)).normalize();
    const droop = L * droopK;
    const E = T.clone().addScaledVector(fdir, L).addScaledVector(up, -droop);
    const M = T.clone().addScaledVector(fdir, L * 0.55).addScaledVector(up, L * 0.12 * (1 - dead));
    const seed = rand() * 100;
    const steps = Math.max(8, Math.round(16 * shape.detail));
    const q = (t: number) =>
      new Vector3()
        .addScaledVector(T, (1 - t) ** 2)
        .addScaledVector(M, 2 * (1 - t) * t)
        .addScaledVector(E, t * t);

    for (const side of [1, -1]) {
      const start = vertex;
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const pt = q(t);
        const tangent = q(Math.min(t + 0.01, 1)).sub(q(Math.max(t - 0.01, 0))).normalize();
        const lateral = new Vector3().crossVectors(tangent, up).normalize();
        const leafLen = L * (dead ? 0.16 : 0.27) * (1 - t * 0.55) * Math.min(1, t * 6);
        const edge = lateral
          .multiplyScalar(side)
          .addScaledVector(tangent, 0.45)
          .addScaledVector(up, dead ? -1.4 : -0.75)
          .normalize()
          .multiplyScalar(leafLen)
          .add(pt);
        positions.push(pt.x, pt.y, pt.z, edge.x, edge.y, edge.z);
        uvs.push(t, 0, t, 1);
        params.push(seed, L, dead, seed, L, dead);
        vertex += 2;
        if (i > 0) {
          const a = start + (i - 1) * 2;
          indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
    }
  };

  const L = shape.frond;
  const main = 12;
  for (let f = 0; f < main; f++) {
    frond((f / main) * Math.PI * 2 + (rand() - 0.5) * 0.4, 0.15 + rand() * 0.45, L * (0.85 + rand() * 0.3), 0.35 + rand() * 0.4, 0);
  }
  for (let f = 0; f < 5; f++) {
    frond((f / 5) * Math.PI * 2 + rand(), 0.9 + rand() * 0.35, L * (0.55 + rand() * 0.2), 0.08, 0);
  }
  for (let f = 0; f < 3; f++) {
    frond(rand() * Math.PI * 2, -0.9 - rand() * 0.4, L * (0.45 + rand() * 0.15), 0.1, 1);
  }

  const fronds = new BufferGeometry();
  fronds.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
  fronds.setAttribute("uv", new BufferAttribute(new Float32Array(uvs), 2));
  fronds.setAttribute("aFrond", new BufferAttribute(new Float32Array(params), 3));
  fronds.setIndex(indices);
  fronds.computeVertexNormals();

  return { trunk, fronds, base };
}

/** A foreground palm from its SVG spec. */
export function buildPalm(spec: PalmSpec): PalmGeometry {
  const rand = seeded(spec.seed + 500);
  const dir = designRay(spec.baseX, BASE_ROW);
  const base = dir.clone().multiplyScalar(EYE.y / -dir.y).add(EYE);
  base.y = 0;
  const dist = Math.hypot(base.x, base.z);
  const m = pxToMetres(dist);

  const at = (x: number, y: number) => {
    const d = designRay(x, y);
    return d.multiplyScalar(dist / Math.hypot(d.x, d.z)).add(EYE);
  };
  const C = at(spec.baseX + spec.lean * 0.15, BASE_ROW - spec.height * 0.55);
  const T = at(spec.baseX + spec.lean, BASE_ROW - spec.height);
  const depthLean = (rand() - 0.5) * 2.2;
  C.z += depthLean * 0.4;
  T.z += depthLean;

  return buildPalmShape({
    seed: spec.seed,
    base,
    bend: C,
    crown: T,
    radius: 13 * spec.scale * m,
    frond: 185 * spec.scale * m * 1.05,
    detail: 1,
  });
}

/** A promenade palm planted at a world position, `height` metres tall. */
export function buildPromenadePalm(seed: number, base: Vector3, height: number): PalmGeometry {
  const rand = seeded(seed);
  const lean = new Vector3((rand() - 0.5) * 2, 0, (rand() - 0.5) * 2).normalize().multiplyScalar(height * (0.08 + rand() * 0.12));
  const crown = base.clone().add(new Vector3(0, height, 0)).add(lean);
  const bend = base.clone().add(new Vector3(0, height * 0.55, 0)).addScaledVector(lean, 0.15);
  return buildPalmShape({ seed, base, bend, crown, radius: height * 0.03, frond: height * 0.42, detail: 0.5 });
}

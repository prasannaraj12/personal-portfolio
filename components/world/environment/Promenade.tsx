"use client";

import { useMemo } from "react";
import { AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, ShaderMaterial, Vector3 } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { seeded } from "@/lib/seeded";
import { designPoint, designRay, EYE, glslColor } from "../framing";
import { buildPromenadePalm, type PalmGeometry } from "../geometry/palm";
import { sharedUniforms } from "../state";
import { PalmMeshes } from "./Palms";

/** Where a design-frame row meets the water surface (y = 0). */
function shorePoint(x: number, row: number) {
  const d = designRay(x, row);
  const p = d.multiplyScalar(EYE.y / -d.y).add(EYE);
  p.y = 0;
  return p;
}

interface Quay {
  from: Vector3;
  to: Vector3;
  /** +1: land lies to the right of from→to */
  side: 1 | -1;
  palms: number[];
  lamps: boolean;
}

/**
 * Waterfront promenades running from the foreground palms out toward the
 * waterfront district: a low quay, a row of palms shrinking into the distance
 * and (on the right bank) warm lamps. They give the bay a readable scale and
 * the strongest perspective lines in the frame. The left bank stays dark so
 * nothing sparkles behind the hero copy.
 */
export function Promenade({ density }: { density: number }) {
  const { quays, palms, lamps, quayGeometry } = useMemo(() => {
    const rand = seeded(909);
    const all: Quay[] = [
      {
        from: shorePoint(1560, 960),
        to: designPoint(1330, 600, 240).setY(0),
        side: 1,
        palms: [0.14, 0.27, 0.41, 0.57, 0.74, 0.9],
        lamps: true,
      },
      {
        from: shorePoint(120, 960),
        to: designPoint(230, 600, 260).setY(0),
        side: -1,
        palms: [0.22, 0.45, 0.7],
        lamps: false,
      },
    ];
    const keepEvery = density < 0.6 ? 2 : 1;
    const palmGeoms: PalmGeometry[] = [];
    const lampPos: number[] = [];
    const lampInfo: number[] = [];
    const boxes: BoxGeometry[] = [];

    for (const q of all) {
      const dir = q.to.clone().sub(q.from);
      const length = dir.length();
      dir.normalize();
      const out = new Vector3(-dir.z, 0, dir.x).multiplyScalar(q.side); // toward land
      const width = 7;

      // quay body, its waterline edge on the from→to line
      const quay = new BoxGeometry(width, 1.6, length);
      const yaw = Math.atan2(dir.x, dir.z);
      quay.rotateY(yaw);
      const mid = q.from.clone().add(q.to).multiplyScalar(0.5).addScaledVector(out, width / 2);
      quay.translate(mid.x, 0.1, mid.z);
      boxes.push(quay);

      q.palms.forEach((f, i) => {
        if (i % keepEvery) return;
        const base = q.from.clone().lerp(q.to, f).addScaledVector(out, 2.5 + rand() * 1.5);
        base.y = 0.9;
        palmGeoms.push(buildPromenadePalm(1000 + i * 7 + (q.side > 0 ? 0 : 50), base, 9 + rand() * 4.5));
      });

      if (q.lamps) {
        for (let f = 0.12; f < 0.98; f += 0.045 * keepEvery) {
          const p = q.from.clone().lerp(q.to, f).addScaledVector(out, 0.8);
          const pole = new BoxGeometry(0.16, 4.6, 0.16);
          pole.translate(p.x, 0.9 + 2.3, p.z);
          boxes.push(pole);
          lampPos.push(p.x, 0.9 + 4.7, p.z);
          lampInfo.push(rand() * 6.28);
        }
      }
    }

    const lampGeometry = new BufferGeometry();
    lampGeometry.setAttribute("position", new BufferAttribute(new Float32Array(lampPos), 3));
    lampGeometry.setAttribute("aPhase", new BufferAttribute(new Float32Array(lampInfo), 1));
    boxes.forEach((b) => b.deleteAttribute("uv"));

    return { quays: all, palms: palmGeoms, lamps: lampGeometry, quayGeometry: mergeGeometries(boxes)! };
  }, [density]);

  const solid = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader: /* glsl */ `varying vec3 vN; void main(){ vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: /* glsl */ `
          varying vec3 vN;
          void main() {
            // top edges catch a little of the sky
            vec3 col = mix(${glslColor("#06060D")}, ${glslColor("#2A1438")}, max(vN.y, 0.0) * 0.6);
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    [],
  );

  const lampMaterial = useMemo(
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
            vec4 mv = modelViewMatrix * vec4(position, 1.0);
            vA = 0.85 + 0.15 * sin(uTime * 3.0 + aPhase);
            gl_PointSize = clamp(1100.0 / -mv.z, 5.0, 30.0) * uDpr;
            gl_Position = projectionMatrix * mv;
          }
        `,
        fragmentShader: /* glsl */ `
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5) * 2.0;
            float a = vA * ((1.0 - smoothstep(0.08, 0.3, d)) + pow(1.0 - smoothstep(0.0, 1.0, d), 2.0) * 0.45);
            if (a < 0.01) discard;
            gl_FragColor = vec4(${glslColor("#FFD9A0")} * a, a);
          }
        `,
      }),
    [],
  );

  return (
    <group>
      <mesh geometry={quayGeometry} material={solid} />
      <PalmMeshes palms={palms} />
      {quays.some((q) => q.lamps) && <points geometry={lamps} material={lampMaterial} renderOrder={3} frustumCulled={false} />}
    </group>
  );
}

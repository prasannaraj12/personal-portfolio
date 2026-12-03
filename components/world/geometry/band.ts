import { BufferAttribute, BufferGeometry } from "three";
import { designPoint } from "../framing";

/**
 * A strip that follows one design row from cx − rx to cx + rx at a fixed
 * distance, so it is as level on screen as the SVG shapes it replaces (a flat
 * plane, or an arc at constant elevation, would bow under the camera's pitch).
 * uv.x runs along the strip, uv.y from its lower edge (0) to its upper edge (1).
 */
export function designBand(cx: number, cy: number, rx: number, halfHeightPx: number, distance: number, segments = 32) {
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    const x = cx - rx + u * 2 * rx;
    const lo = designPoint(x, cy + halfHeightPx, distance);
    const hi = designPoint(x, cy - halfHeightPx, distance);
    pos.push(lo.x, lo.y, lo.z, hi.x, hi.y, hi.z);
    uv.push(u, 0, u, 1);
    if (i > 0) {
      const k = (i - 1) * 2;
      index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(index);
  return g;
}

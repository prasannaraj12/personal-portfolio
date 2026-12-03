/**
 * The Project District — one shared plan, no three.js.
 *
 * Every project is a building on a waterfront block, styled after what the
 * project actually does (see data/projects.ts). The same numbers drive:
 *  - the 3D district (components/world/scenes/District.tsx),
 *  - the hit areas and labels laid over it (projected here with the district
 *    camera, in the 1600 × 900 design frame),
 *  - the painted fallback (HeroScene) and the phone map.
 *
 * World units are metres; the bay eye is at the origin looking toward −Z.
 */

export type BuildingKind =
  | "tower" // AgentDB — data tower: stacked disc floors
  | "foundry" // Qwen fine-tuning — training hall with cooling towers
  | "broadcast" // CrawlNews — newsroom with a broadcast mast
  | "arcade" // RentYourMate — a marketplace arcade of small shops
  | "vault" // TRUST-CV / BLOCK SENTINEL — windowless vault behind a wall
  | "observatory" // SatQuery AI — dome and dish
  | "watchtower" // Fakeo — fact-checking watchtower with a searchlight
  | "greenhouse" // UrbanBloom AI — greenhouses and an irrigation tank
  | "stadium" // Player Re-ID — stadium with floodlight masts
  | "clinic"; // Chest X-Ray AI — clinic with a rooftop helipad

export interface Building {
  /** project id in data/projects.ts */
  id: string;
  kind: BuildingKind;
  /** footprint centre (m) */
  x: number;
  z: number;
  /** footprint size along x and z (m) and overall height incl. masts (m) */
  w: number;
  d: number;
  h: number;
  /** what the building is, for the concept illustration caption */
  concept: string;
}

/** District camera (the Projects viewpoint). yaw: + turns left; pitch: + looks up. */
export const DISTRICT_VIEW = {
  pos: [16, 74, -205] as [number, number, number],
  yaw: (5 * Math.PI) / 180,
  pitch: (-21 * Math.PI) / 180,
};

/** Metres the camera steps right while the project panel is open (the city slides left of the panel). */
export const DISTRICT_PANEL_SHIFT = 26;

/** The block the district stands on. */
export const DISTRICT_GROUND = { x0: -40, x1: 88, z0: -298, z1: -424, y: 0.6 };

/** Avenues: [x0, z0, x1, z1] centre lines (m). */
export const DISTRICT_ROADS: [number, number, number, number][] = [
  [-38, -336, 86, -336],
  [-38, -377, 86, -377],
  [-1, -300, -1, -380],
  [31, -300, 31, -422],
  [62, -300, 62, -422],
];

export const BUILDINGS: Building[] = [
  {
    id: "agentdb",
    kind: "tower",
    x: 15,
    z: -356,
    w: 12,
    d: 12,
    h: 46,
    concept: "Data tower: a stack of database discs",
  },
  {
    id: "llm-finetuning-qwen",
    kind: "foundry",
    x: -26,
    z: -401,
    w: 22,
    d: 16,
    h: 19,
    concept: "Training hall with cooling towers",
  },
  {
    id: "crawlnews",
    kind: "broadcast",
    x: -4,
    z: -401,
    w: 15,
    d: 13,
    h: 40,
    concept: "Newsroom with a broadcast mast",
  },
  {
    id: "rentyourmate",
    kind: "arcade",
    x: 15,
    z: -317,
    w: 22,
    d: 11,
    h: 8,
    concept: "Marketplace arcade",
  },
  {
    id: "trust-cv",
    kind: "vault",
    x: -18,
    z: -356,
    w: 16,
    d: 16,
    h: 13,
    concept: "Air-gapped vault behind a perimeter wall",
  },
  {
    id: "satquery-ai",
    kind: "observatory",
    x: 46,
    z: -399,
    w: 18,
    d: 16,
    h: 22,
    concept: "Observatory dome and satellite dish",
  },
  {
    id: "fakeo",
    kind: "watchtower",
    x: 75,
    z: -356,
    w: 8,
    d: 8,
    h: 32,
    concept: "Watchtower with a searchlight",
  },
  {
    id: "urbanbloom-ai",
    kind: "greenhouse",
    x: 46,
    z: -317,
    w: 22,
    d: 13,
    h: 9,
    concept: "Greenhouses and an irrigation tank",
  },
  {
    id: "player-reid",
    kind: "stadium",
    x: -18,
    z: -317,
    w: 26,
    d: 15,
    h: 14,
    concept: "Stadium with floodlight masts",
  },
  {
    id: "chest-xray-ai",
    kind: "clinic",
    x: 46,
    z: -356,
    w: 18,
    d: 16,
    h: 17,
    concept: "Clinic with a rooftop helipad",
  },
];

/** Journey window in which the district is on stage (Projects is journey 2). */
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};
export function districtVisibility(journey: number) {
  return smoothstep(1.3, 1.75, journey) * (1 - smoothstep(2.3, 2.65, journey));
}

// ---- Projection with the district camera (design frame: 1600 × 900) ----

const FOCAL = 450 / Math.tan((20 * Math.PI) / 180);

/** World point → design-frame pixel (and depth), as the district camera sees it. */
export function project(x: number, y: number, z: number) {
  const [cx, cy, cz] = DISTRICT_VIEW.pos;
  const dx = x - cx;
  const dy = y - cy;
  const dz = z - cz;
  const cyw = Math.cos(DISTRICT_VIEW.yaw);
  const syw = Math.sin(DISTRICT_VIEW.yaw);
  // inverse yaw (rotation about Y), then inverse pitch (about X)
  const x1 = cyw * dx - syw * dz;
  const z1 = syw * dx + cyw * dz;
  const cp = Math.cos(DISTRICT_VIEW.pitch);
  const sp = Math.sin(DISTRICT_VIEW.pitch);
  const y2 = cp * dy + sp * z1;
  const z2 = -sp * dy + cp * z1;
  const depth = -z2;
  return {
    x: 800 + (FOCAL * x1) / depth,
    y: 450 - (FOCAL * y2) / depth,
    depth,
  };
}

/** Screen box (design px) of a building: the projection of its bounding box. */
export function buildingBox(b: Building) {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      for (const y of [DISTRICT_GROUND.y, b.h]) {
        const p = project(b.x + (sx * b.w) / 2, y, b.z + (sz * b.d) / 2);
        x0 = Math.min(x0, p.x);
        x1 = Math.max(x1, p.x);
        y0 = Math.min(y0, p.y);
        y1 = Math.max(y1, p.y);
      }
  const top = project(b.x, b.h, b.z);
  // the label pin sits on the building's front, a little above its middle
  const pin = project(b.x, DISTRICT_GROUND.y + Math.min(b.h, 24) * 0.62, b.z + b.d / 2);
  return { x0, y0, x1, y1, topX: top.x, topY: top.y, pinX: pin.x, pinY: pin.y };
}

/** Pixel shift (design px) of a building on screen while the panel is open (the camera steps right). */
export function panelShift(b: Building, metres: number) {
  return -(FOCAL * metres) / project(b.x, b.h / 2, b.z).depth;
}

// ---- Simple massing (boxes), for the painted district and the concept drawings ----

export interface Mass {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
  /** "lit" faces carry windows; "trim" is the project's colour; "glass" glows */
  look: "lit" | "solid" | "trim" | "glass";
}

const mass = (
  x: number,
  z: number,
  w: number,
  d: number,
  y0: number,
  y1: number,
  look: Mass["look"],
): Mass => ({
  x0: x - w / 2,
  x1: x + w / 2,
  z0: z - d / 2,
  z1: z + d / 2,
  y0,
  y1,
  look,
});

/** A building as a handful of boxes, close to its 3D shape. */
export function massing(b: Building): Mass[] {
  const Y = DISTRICT_GROUND.y;
  const { x, z, w, d, h } = b;
  switch (b.kind) {
    case "tower":
      return [
        mass(x, z, w * 0.8, w * 0.8, Y, Y + h - 7, "lit"),
        mass(x, z, w * 0.62, w * 0.62, Y + h - 7, Y + h - 4.8, "trim"),
        mass(x, z, 0.5, 0.5, Y + h - 4.8, Y + h, "solid"),
      ];
    case "foundry":
      return [
        mass(x, z + d * 0.15, w, d * 0.7, Y, Y + 9, "lit"),
        mass(x - w * 0.28, z - d * 0.38, 6, 6, Y, Y + h - 1, "solid"),
        mass(x + w * 0.12, z - d * 0.38, 6, 6, Y, Y + h - 1, "solid"),
      ];
    case "broadcast":
      return [
        mass(x, z, w, d, Y, Y + 16, "lit"),
        mass(x, z, w + 0.3, d + 0.3, Y + 12.5, Y + 13.6, "trim"),
        mass(x + w * 0.2, z, 0.6, 0.6, Y + 16, Y + h, "solid"),
      ];
    case "arcade":
      return [
        mass(x, z, w, d, Y, Y + h - 1, "lit"),
        mass(x, z + d / 2 + 0.8, w * 0.95, 1.6, Y + 3, Y + 3.3, "trim"),
      ];
    case "vault":
      return [
        mass(x, z, w, d, Y, Y + 2.6, "solid"),
        mass(x, z, w * 0.6, w * 0.6, Y, Y + h, "solid"),
        mass(x, z, w * 0.62, w * 0.62, Y + h - 2.4, Y + h - 2, "trim"),
      ];
    case "observatory":
      return [
        mass(x, z, w, d, Y, Y + 10, "lit"),
        mass(
          x - w * 0.12,
          z,
          w * 0.6,
          w * 0.6,
          Y + 10,
          Y + 10 + w * 0.3,
          "solid",
        ),
        mass(
          x - w * 0.12,
          z,
          0.6,
          w * 0.62,
          Y + 10 + w * 0.22,
          Y + 10 + w * 0.3,
          "trim",
        ),
      ];
    case "watchtower":
      return [
        mass(x, z, w * 0.5, w * 0.5, Y, Y + h - 6, "lit"),
        mass(x, z, w * 0.8, w * 0.8, Y + h - 6, Y + h - 2.8, "glass"),
        mass(x, z, w * 0.95, w * 0.95, Y + h - 2.8, Y + h - 2, "solid"),
      ];
    case "greenhouse":
      return [
        mass(x - w / 2 + 3.6, z, 5.6, d * 0.85, Y, Y + 2.8, "glass"),
        mass(x - w / 2 + 10, z, 5.6, d * 0.85, Y, Y + 2.8, "glass"),
        mass(x - w / 2 + 16.4, z, 5.6, d * 0.85, Y, Y + 2.8, "glass"),
        mass(x + w / 2 - 2.6, z - d * 0.25, 4.6, 4.6, Y, Y + h, "solid"),
      ];
    case "stadium":
      return [
        mass(x, z, w, d, Y, Y + 9, "solid"),
        mass(x, z, w * 0.75, d * 0.68, Y + 8.6, Y + 9, "glass"),
        mass(x - w * 0.46, z + d * 0.46, 0.5, 0.5, Y, Y + h, "solid"),
        mass(x + w * 0.46, z + d * 0.46, 0.5, 0.5, Y, Y + h, "solid"),
      ];
    case "clinic":
      return [
        mass(x, z, w, d * 0.4, Y, Y + h - 2, "lit"),
        mass(x, z, w * 0.4, d, Y, Y + h - 2, "lit"),
        mass(x, z, w + 0.3, d * 0.4 + 0.3, Y + h - 4.2, Y + h - 3.8, "trim"),
      ];
  }
}

export interface Face {
  points: string;
  shade: "top" | "front" | "side";
  look: Mass["look"];
  depth: number;
}

/** Visible faces of a building's massing, projected (painter's order: far first). */
export function paintedFaces(b: Building): Face[] {
  const [cx] = DISTRICT_VIEW.pos;
  const faces: Face[] = [];
  const pts = (corners: [number, number, number][]) =>
    corners
      .map(([px, py, pz]) => {
        const p = project(px, py, pz);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(" ");
  const boxes = massing(b)
    .sort(
      (m, n) =>
        project((m.x0 + m.x1) / 2, m.y1, m.z0).depth -
        project((n.x0 + n.x1) / 2, n.y1, n.z0).depth,
    )
    .reverse();
  for (const m of boxes) {
    const depth = project(
      (m.x0 + m.x1) / 2,
      (m.y0 + m.y1) / 2,
      (m.z0 + m.z1) / 2,
    ).depth;
    if (cx < m.x0)
      faces.push({
        points: pts([
          [m.x0, m.y0, m.z0],
          [m.x0, m.y0, m.z1],
          [m.x0, m.y1, m.z1],
          [m.x0, m.y1, m.z0],
        ]),
        shade: "side",
        look: m.look,
        depth,
      });
    if (cx > m.x1)
      faces.push({
        points: pts([
          [m.x1, m.y0, m.z0],
          [m.x1, m.y0, m.z1],
          [m.x1, m.y1, m.z1],
          [m.x1, m.y1, m.z0],
        ]),
        shade: "side",
        look: m.look,
        depth,
      });
    faces.push({
      points: pts([
        [m.x0, m.y0, m.z1],
        [m.x1, m.y0, m.z1],
        [m.x1, m.y1, m.z1],
        [m.x0, m.y1, m.z1],
      ]),
      shade: "front",
      look: m.look,
      depth,
    });
    faces.push({
      points: pts([
        [m.x0, m.y1, m.z0],
        [m.x1, m.y1, m.z0],
        [m.x1, m.y1, m.z1],
        [m.x0, m.y1, m.z1],
      ]),
      shade: "top",
      look: m.look,
      depth,
    });
  }
  return faces;
}

/** A road or the ground as a projected polygon. */
export function paintedQuad(
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y = DISTRICT_GROUND.y,
) {
  return [
    project(x0, y, z0),
    project(x1, y, z0),
    project(x1, y, z1),
    project(x0, y, z1),
  ]
    .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
    .join(" ");
}

/** Which part of the design frame a viewport shows (same rule as components/world/framing viewportCrop). */
export function designCrop(width: number, height: number) {
  if (width / height < 1) {
    const w = 820;
    const scale = width / w;
    const h = height / scale;
    return { x: 1088 - w / 2, y: 600 - 0.26 * h, w, h, scale };
  }
  const scale = Math.max(width / 1600, height / 900);
  const w = width / scale;
  const h = height / scale;
  return { x: 800 - w / 2, y: 900 - h, w, h, scale };
}

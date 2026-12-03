import { skillsData } from "@/data/skills";
import { seeded } from "@/lib/seeded";

/** Constellation layout in a 1000 × 560 sky. Deterministic (server = client). */
const CENTRES: [number, number][] = [
  [230, 190], // Generative AI & LLM
  [540, 120], // LLM Fine-Tuning
  [430, 335], // AI / ML
  [140, 430], // Programming
  [790, 250], // Backend
  [640, 455], // Frontend
  [895, 450], // Tools & Analytics
];

export interface Star {
  name: string;
  level: string;
  highlight: boolean;
  category: number;
  x: number;
  y: number;
}

export const CONSTELLATIONS = skillsData.map((c, ci) => {
  const rand = seeded(500 + ci);
  const [cx, cy] = CENTRES[ci % CENTRES.length];
  const stars: Star[] = c.skills.map((s, i) => {
    const a = i * 2.399963 + rand() * 0.5; // golden angle spiral
    const r = 22 + 17 * Math.sqrt(i) + rand() * 8;
    return {
      name: s.name,
      level: s.level,
      highlight: !!s.highlight,
      category: ci,
      x: Math.round(cx + Math.cos(a) * r * 1.25),
      y: Math.round(cy + Math.sin(a) * r * 0.9),
    };
  });
  // trace the figure: order by angle around the centre
  const order = [...stars].sort((p, q) => Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
  return { name: c.category, centre: [cx, cy] as [number, number], stars, outline: order };
});

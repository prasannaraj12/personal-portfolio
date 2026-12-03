import type { ProjectItem } from "@/types";

/** Discipline → light colour of a project's monolith and index line. */
export const CATEGORY_TONE: Record<ProjectItem["category"], string> = {
  "Generative AI / Agents": "#FFB347",
  "Full-Stack AI": "#FF5E6C",
  "Computer Vision": "#38E8FF",
  "Machine Learning / NLP": "#F8F7F4",
  "IoT & Hardware": "#FFD58A",
  "AI & Cybersecurity": "#A3A8BD",
};

export const pad2 = (n: number) => String(n).padStart(2, "0");

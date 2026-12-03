/**
 * DRAFT — NOT PUBLISHED.
 *
 * CUSTOS (11th project) and its Hackanova 2K26 result, prepared from the
 * details Prasanna confirmed. Nothing on the site imports this file, so none
 * of it is public yet: not the projects reel, the assistant, the skill links,
 * or the counts.
 *
 * Only confirmed facts are filled in. Everything else is listed in
 * `custosOpenQuestions` and must be verified (repository, screenshots,
 * certificate wording) before this moves into data/projects.ts and
 * data/achievements.ts. No metrics, dates, results or links have been invented.
 *
 * Two separate approvals are needed before publishing: passing TypeScript is
 * code validation only — content verification is a separate, human sign-off.
 */
import type { AchievementItem, ProjectItem } from "@/types";

/** Confirmed facts only. */
export const custosConfirmed = {
  project: {
    id: "custos",
    title: "CUSTOS",
    subtitle: "AI-Powered Network Intrusion Detection System",
    /** Decided: a project classification only (no new skill category). */
    category: "AI & Cybersecurity",
    /** UNVERIFIED — as discussed; to be checked against the actual implementation. */
    reportedTechnicalElements: [
      "LightGBM",
      "Network-flow analysis",
      "Honeypot-based threat monitoring",
      "SHAP explainability",
      "React SOC dashboard",
    ],
  },
  achievement: {
    event: "Hackanova 2K26",
    award: "3rd Prize",
    project: "CUSTOS",
  },
} as const;

/**
 * The achievement entry as it would be published, kept separate from the five
 * existing ones. `title`/`description` stay minimal until the certificate's
 * exact wording is confirmed.
 */
/** UNVERIFIED wording — must match the certificate before it appears in Recognition. */
export const custosAchievementDraft: AchievementItem = {
  id: "hackanova-2k26",
  title: "3rd Prize — Hackanova 2K26",
  event: "Hackanova 2K26",
  tag: "3rd Prize",
  description: "Awarded 3rd Prize at Hackanova 2K26 for CUSTOS, an AI-powered network intrusion detection system.",
};

/**
 * The project entry, partially filled. Fields that would need claims we have
 * not verified (problem, solution, architecture, implementation, results,
 * stats, githubUrl) are deliberately absent.
 */
export const custosProjectDraft: Partial<ProjectItem> = {
  id: custosConfirmed.project.id,
  title: custosConfirmed.project.title,
  subtitle: custosConfirmed.project.subtitle,
  category: custosConfirmed.project.category,
  badge: "Hackanova 2K26 · 3rd Prize",
  /** UNVERIFIED — stack as discussed, not yet confirmed from the code. */
  technologies: ["LightGBM", "SHAP", "React"],
};

/** Fields that stay UNVERIFIED until supported by the actual implementation. */
export const custosUnverified = [
  "technical stack and model details",
  "honeypot implementation",
  "dataset",
  "architecture",
  "results and metrics",
  "team contribution",
  "repository and screenshots",
  "award wording (must match the certificate)",
] as const;

/** What must be verified before CUSTOS is published. */
export const custosOpenQuestions = [
  "Certificate: exact award wording and the date of Hackanova 2K26.",
  "Repository: the specific CUSTOS repository URL (public or not).",
  "Screenshots: the React SOC dashboard (16:9 hero + 2–4 supporting shots).",
  "Overview, problem and solution, in Prasanna's own words.",
  "Architecture: the real pipeline (e.g. flow capture → features → LightGBM → SHAP → dashboard), confirmed against the code.",
  "Honeypot: what it is built with and how it feeds the model.",
  "Dataset used for training/evaluation, if any is to be named.",
  "Results: only figures that can be shown from the code, notebook or report — none are assumed.",
  "Team: solo or team entry, and Prasanna's role.",
];

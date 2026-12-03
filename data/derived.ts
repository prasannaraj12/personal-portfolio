import { projectsData } from "./projects";
import { certificationsData } from "./certifications";
import { achievementsData } from "./achievements";
import { experienceData } from "./experience";
import { skillsData } from "./skills";

/**
 * Every total shown on the site is derived from the itemized lists, so a count
 * can never drift from the entries it describes. (profileData.systemStats is
 * left untouched for the legacy UI but is not read by the new experience.)
 */
export const counts = {
  projects: projectsData.length,
  certifications: certificationsData.length,
  achievements: achievementsData.length,
  roles: experienceData.length,
  skills: skillsData.reduce((n, c) => n + c.skills.length, 0),
  skillCategories: skillsData.length,
  nationalFinalist: achievementsData.filter((a) => /national finalist/i.test(a.tag)).length,
};

/** A project link is shown only when it points somewhere specific (not the bare github.com placeholder). */
export function specificUrl(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const u = new URL(url);
    return u.pathname.replace(/\/+$/, "") ? url : undefined;
  } catch {
    return undefined;
  }
}

/** Projects that list a technology whose name matches the skill (case-insensitive, loose). */
export function projectsUsing(skill: string) {
  const norm = (s: string) => s.toLowerCase().replace(/\(.*?\)/g, "").replace(/[^a-z0-9+#.]/g, "");
  const key = norm(skill);
  if (!key) return [];
  return projectsData.filter((p) => p.technologies.some((t) => {
    const n = norm(t);
    return n === key || (key.length > 3 && (n.includes(key) || key.includes(n)) && n.length > 3);
  }));
}

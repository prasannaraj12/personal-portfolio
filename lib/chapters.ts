/**
 * "One night, seven chapters." The order here is the order of the page, the
 * camera path (components/world/journey.ts) and the time of day.
 */
export interface Chapter {
  id: string;
  /** "01" … "07" */
  n: string;
  /** Short label for navigation */
  label: string;
  /** The place in the city */
  place: string;
  /** The hour of the night */
  time: string;
  light: string;
}

export const CHAPTERS: Chapter[] = [
  { id: "top", n: "01", label: "The Bay", place: "The Bay", time: "18:42", light: "Golden hour" },
  { id: "about", n: "02", label: "About", place: "The Rooftop", time: "19:10", light: "Blue hour" },
  { id: "projects", n: "03", label: "Projects", place: "The Signal District", time: "21:30", light: "Night" },
  { id: "skills", n: "04", label: "Skills", place: "The Neon Strip", time: "00:00", light: "Midnight" },
  { id: "experience", n: "05", label: "Experience", place: "The Coast Road", time: "02:15", light: "Night drive" },
  { id: "harbor", n: "06", label: "Recognition", place: "The Harbour", time: "04:30", light: "Before dawn" },
  { id: "contact", n: "07", label: "Contact", place: "The Pier", time: "05:52", light: "First light" },
];

export const chapterById = (id: string) => CHAPTERS.find((c) => c.id === id)!;

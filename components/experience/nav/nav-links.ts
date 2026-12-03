import { siteConfig } from "@/lib/site";

export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}

/** Header quick links. Every in-page target is a chapter on the home page. */
export const navLinks: NavLink[] = [
  { label: "About", href: "#about" },
  { label: "Projects", href: "#projects" },
  { label: "Skills", href: "#skills" },
  { label: "Experience", href: "#experience" },
  { label: "Recognition", href: "#harbor" },
  { label: "Contact", href: "#contact" },
  { label: "Résumé", href: siteConfig.resume.href, external: true },
];

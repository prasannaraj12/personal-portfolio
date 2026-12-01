import { siteConfig } from "@/lib/site";

export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}

/** Header quick links. Every in-page target exists on the home page. */
export const navLinks: NavLink[] = [
  { label: "Projects", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Resume", href: siteConfig.resume.href, external: true },
];

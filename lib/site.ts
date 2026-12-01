/**
 * Site-wide configuration for "Prasanna Raj — The Experience".
 * The canonical URL can be overridden per environment via NEXT_PUBLIC_SITE_URL.
 */
export const siteConfig = {
  title: "Prasanna Raj — The Experience",
  shortTitle: "Prasanna Raj",
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? "https://prasannarajportfolio.vercel.app").replace(/\/$/, ""),
  resume: {
    href: "/Prasannaraj_Resume.pdf",
    downloadName: "Prasanna_Raj_R_Resume.pdf",
  },
} as const;

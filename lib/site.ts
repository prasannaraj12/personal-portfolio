/**
 * Site-wide configuration for "Prasanna Raj — The Experience".
 * The canonical URL can be overridden per environment via NEXT_PUBLIC_SITE_URL.
 */
const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
const siteUrl = (
  rawSiteUrl && /^https?:\/\//.test(rawSiteUrl)
    ? rawSiteUrl
    : "https://prasannarajportfolio.vercel.app"
).replace(/\/$/, "");

export const siteConfig = {
  title: "Prasanna Raj — The Experience",
  shortTitle: "Prasanna Raj",
  url: siteUrl,
  resume: {
    href: "/Prasannaraj_Resume.pdf",
    downloadName: "Prasanna_Raj_R_Resume.pdf",
  },
} as const;

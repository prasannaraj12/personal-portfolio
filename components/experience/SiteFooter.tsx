import { profileData } from "@/data/profile";
import { PRMonogram } from "./brand/PRMonogram";

export function SiteFooter() {
  return (
    <footer className="site-footer border-t border-ivory/10">
      <div className="mx-auto flex max-w-[var(--container)] flex-col gap-6 px-[var(--gutter)] py-10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <PRMonogram className="size-8" title={null} idPrefix="ftr" />
          <p className="font-mono text-[0.68rem] uppercase tracking-[0.3em] text-ivory/50">Prasanna Raj — The Experience</p>
        </div>
        <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ivory/65">
          <li>
            <a className="hover:text-ivory" href={`mailto:${profileData.links.email}`}>
              {profileData.links.email}
            </a>
          </li>
          <li>
            <a className="hover:text-ivory" href={profileData.links.linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
          <li>
            <a className="hover:text-ivory" href={profileData.links.github} target="_blank" rel="noopener noreferrer">
              GitHub<span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}

import type { CSSProperties } from "react";
import { PRMonogram } from "./brand/PRMonogram";
import { AudioToggle } from "./audio/AudioToggle";
import { MobileNav } from "./nav/MobileNav";
import { navLinks } from "./nav/nav-links";
import { QuickReadToggle } from "./quick/QuickReadToggle";
import { HeaderScrollState } from "./nav/HeaderScrollState";

export function SiteHeader() {
  return (
    <header className="site-header fixed inset-x-0 top-0 z-50">
      <HeaderScrollState />
      <div
        style={{ "--reveal-order": 7 } as CSSProperties}
        className="reveal mx-auto flex h-[var(--header-h)] max-w-[var(--container)] items-center justify-between gap-4 px-[var(--gutter)]"
      >
        <a href="#top" className="flex shrink-0 items-center gap-3 rounded-lg" aria-label="Prasanna Raj — The Experience, back to top">
          <PRMonogram className="size-10 sm:size-11" title={null} idPrefix="hdr" />
          <span aria-hidden className="hidden leading-none sm:block">
            <span className="block font-display text-xl tracking-[0.08em]">Prasanna Raj</span>
            <span className="mt-1 block font-mono text-[0.58rem] tracking-[0.42em] text-ivory/55">THE EXPERIENCE</span>
          </span>
        </a>

        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-1">
            {navLinks.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  {...(link.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                  className="nav-link rounded-full px-4 py-2 text-[0.72rem] font-semibold uppercase tracking-[0.2em] text-ivory/70 transition-colors hover:text-ivory"
                >
                  {link.label}
                  {link.external && <span className="sr-only"> (PDF, opens in a new tab)</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="hdr-controls flex items-center gap-2">
          <QuickReadToggle />
          <AudioToggle />
          <MobileNav links={navLinks} />
        </div>
      </div>
    </header>
  );
}

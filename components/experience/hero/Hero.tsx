import type { CSSProperties } from "react";
import { ArrowRight, Download } from "lucide-react";
import { profileData } from "@/data/profile";
import { experienceData } from "@/data/experience";
import { siteConfig } from "@/lib/site";
import { ButtonLink } from "../ui/Button";
import { RecruiterFastTrack } from "../recruiter/RecruiterFastTrack";
import { RecruiterBriefingActions, RecruiterBriefingBody, RecruiterBriefingHeading } from "../recruiter/RecruiterBriefing";
import { ChapterSlate } from "../chapters/ChapterSlate";
import { chapterById } from "@/lib/chapters";

const order = (n: number) => ({ "--reveal-order": n }) as CSSProperties;
const gap = "mt-[var(--hero-gap)]";

/**
 * Landing hero. Fully server-rendered; entrance choreography is CSS (`.reveal`)
 * and waits for the intro to finish via html[data-intro].
 */
export function Hero() {
  const current = experienceData[0];
  const disciplines = profileData.secondaryPositioning.split("•").map((s) => s.trim());

  return (
    <section id="top" data-chapter="0" aria-labelledby="hero-title" className="chapter-hero relative isolate flex min-h-[100svh] flex-col overflow-hidden">

      {/* Legibility + cinematic lighting */}
      <div aria-hidden className="vignette hero-shade pointer-events-none absolute inset-0 -z-10" />
      <div
        aria-hidden
        className="hero-shade pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[72%] bg-gradient-to-t from-abyss/90 via-abyss/60 to-transparent [@media(min-aspect-ratio:1/1)]:h-[30%] [@media(min-aspect-ratio:1/1)]:from-abyss/70 [@media(min-aspect-ratio:1/1)]:via-abyss/30"
      />
      <div aria-hidden className="hero-shade pointer-events-none absolute inset-y-0 left-0 -z-10 hidden w-[65%] bg-gradient-to-r from-abyss/85 via-abyss/40 to-transparent [@media(min-aspect-ratio:1/1)]:block" />

      <div className="hero-content mx-auto flex w-full max-w-[var(--container)] flex-1 flex-col justify-end px-[var(--gutter)] pb-[clamp(2.5rem,10svh,7rem)] pt-[calc(var(--header-h)+clamp(1.25rem,4svh,2.5rem))]">
        <div className="relative">
          <div aria-hidden className="hero-scrim" />
          <div className="reveal hero-slate mb-[calc(var(--hero-gap)*1.4)]" style={order(0)}>
            <ChapterSlate chapter={chapterById("top")} />
          </div>

          <p className="reveal hero-now eyebrow flex flex-wrap items-center gap-x-3 gap-y-1 text-ivory/80" style={order(0)}>
            <span aria-hidden className="live-dot" />
            <span>Now</span>
            <span aria-hidden className="hidden text-ivory/30 sm:inline">
              /
            </span>
            <span className="basis-full normal-case tracking-[0.08em] sm:basis-auto">
              {current.role} · {current.company}
            </span>
          </p>

          <h1 id="hero-title" className={`${gap} font-display text-hero uppercase [text-shadow:0_8px_60px_rgb(7_8_15/0.6)]`}>
            <span className="reveal block" style={order(1)}>
              Prasanna
            </span>
            <span className="reveal text-sunset block" style={order(2)}>
              Raj
            </span>
          </h1>

          <p
            className={`reveal ${gap} font-mono text-xs uppercase tracking-[0.28em] text-amber [text-shadow:0_1px_14px_rgb(7_8_15/0.95)] sm:text-sm`}
            style={order(3)}
          >
            {profileData.role}
            <span aria-hidden className="mx-3 text-ivory/30">
              /
            </span>
            <span className="text-ivory/90">{profileData.location}</span>
          </p>

          <p className={`reveal ${gap} max-w-xl text-base leading-relaxed text-ivory/85 sm:text-lg`} style={order(4)}>
            {profileData.heroStatement}
          </p>

          <ul className={`reveal hero-chips ${gap} hidden max-w-2xl flex-wrap gap-2 sm:flex`} style={order(5)} aria-label="Disciplines">
            {disciplines.map((d) => (
              <li
                key={d}
                className="rounded-full border border-ivory/15 bg-abyss/40 px-3 py-1 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-ivory/70 backdrop-blur-sm"
              >
                {d}
              </li>
            ))}
          </ul>

          <div className="reveal hero-ctas mt-[calc(var(--hero-gap)*1.6)] flex flex-wrap gap-3" style={order(6)}>
            <ButtonLink href="#projects" size="lg" icon={<ArrowRight className="size-4" />}>
              Explore Projects
            </ButtonLink>
            <ButtonLink
              href={siteConfig.resume.href}
              download={siteConfig.resume.downloadName}
              variant="secondary"
              size="lg"
              icon={<Download className="size-4" />}
            >
              Download Resume
            </ButtonLink>
            <RecruiterFastTrack variant="secondary" heading={<RecruiterBriefingHeading />} actions={<RecruiterBriefingActions />}>
              <RecruiterBriefingBody />
            </RecruiterFastTrack>
          </div>
        </div>
      </div>

      <a
        href="#about"
        className="hero-scroll-cue reveal absolute bottom-6 right-[var(--gutter)] hidden flex-col items-center gap-3 text-[0.62rem] uppercase tracking-[0.4em] text-ivory/55 transition-colors hover:text-ivory md:flex"
        style={order(8)}
        aria-label="Scroll to the next chapter"
      >
        <span aria-hidden>Scroll</span>
        <span aria-hidden className="relative h-10 w-px overflow-hidden bg-ivory/15">
          <span className="scroll-cue-line absolute inset-0 bg-coral" />
        </span>
      </a>
    </section>
  );
}

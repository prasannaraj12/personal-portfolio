import { CinematicIntro } from "@/components/experience/intro/CinematicIntro";
import { SiteHeader } from "@/components/experience/SiteHeader";
import { SiteFooter } from "@/components/experience/SiteFooter";
import { Hero } from "@/components/experience/hero/Hero";
import { ProjectsIndex } from "@/components/experience/sections/ProjectsIndex";
import { ExperienceIndex } from "@/components/experience/sections/ExperienceIndex";

/*
 * PRASANNA RAJ — THE EXPERIENCE (milestone 1: intro + hero).
 * The previous Windows 11 desktop (components/desktop/Desktop.tsx and friends)
 * is no longer routed but is kept in the repo until this experience is verified.
 */
export default function Home() {
  return (
    <>
      {/* First in DOM order so "Skip intro" is the first Tab stop while it plays. */}
      <CinematicIntro />
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <SiteHeader />
      <main id="main">
        <Hero />
        <ProjectsIndex />
        <ExperienceIndex />
      </main>
      <SiteFooter />
      <div aria-hidden className="film-grain" />
    </>
  );
}

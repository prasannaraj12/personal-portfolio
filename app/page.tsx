import { CinematicIntro } from "@/components/experience/intro/CinematicIntro";
import { SiteHeader } from "@/components/experience/SiteHeader";
import { SiteFooter } from "@/components/experience/SiteFooter";
import { Hero } from "@/components/experience/hero/Hero";
import { AboutChapter } from "@/components/experience/chapters/AboutChapter";
import { ProjectsChapter } from "@/components/experience/chapters/ProjectsChapter";
import { SkillsChapter } from "@/components/experience/chapters/SkillsChapter";
import { ExperienceChapter } from "@/components/experience/chapters/ExperienceChapter";
import { HarborChapter } from "@/components/experience/chapters/HarborChapter";
import { ContactChapter } from "@/components/experience/chapters/ContactChapter";
import { ChapterRail, MobileChapterBar } from "@/components/experience/nav/ChapterRail";
import { CaseStudyDialog } from "@/components/experience/projects/CaseStudyDialog";
import { AssistantDock } from "@/components/experience/assistant/AssistantDock";
import { WorldStage } from "@/components/world/WorldStage";
import { HeroScene } from "@/components/experience/hero/HeroScene";
import { ScrollEngine } from "@/lib/scroll/ScrollEngine";

/*
 * PRASANNA RAJ — THE EXPERIENCE · "One night, seven chapters."
 * Every chapter is server-rendered HTML; the 3D world (components/world) is a
 * client-only, lazily loaded layer behind it that the scroll engine drives
 * through the night. Quick Read (html[data-mode="quick"]) turns the film off.
 */
export default function Home() {
  return (
    <>
      {/* First in DOM order so "Skip intro" is the first Tab stop while it plays. */}
      <CinematicIntro />
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      {/* One continuous city behind the whole page: painted first paint/fallback, then the 3D world over it. */}
      <HeroScene />
      <WorldStage />
      <SiteHeader />
      <ChapterRail />
      <main id="main">
        <Hero />
        <AboutChapter />
        <ProjectsChapter />
        <SkillsChapter />
        <ExperienceChapter />
        <HarborChapter />
        <ContactChapter />
      </main>
      <SiteFooter />
      <MobileChapterBar />
      <AssistantDock />
      <CaseStudyDialog />
      <ScrollEngine />
      <div aria-hidden className="film-grain" />
    </>
  );
}

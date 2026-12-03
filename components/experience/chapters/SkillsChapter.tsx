import { counts } from "@/data/derived";
import { skillsData } from "@/data/skills";
import { SkillsIndex } from "../skills/SkillsIndex";
import { LinesTitle } from "./ChapterSlate";

/**
 * Skills — warm-ivory editorial index. All categories and skills from
 * data/skills.ts, no bars or percentages; levels are the data's own words.
 */
export function SkillsChapter() {
  const levels = Array.from(new Set(skillsData.flatMap((c) => c.skills.map((s) => s.level))));
  return (
    <section id="skills" data-chapter="3" aria-labelledby="skills-title" className="chapter chapter-skills surface-world">
      <div className="chapter-inner ed-section">
        <header className="ed-head">
          <p className="ed-kicker">
            <span className="ed-kicker-n">04</span>
            <span aria-hidden className="ed-kicker-rule" />
            <span>Skills</span>
          </p>
          <LinesTitle
            id="skills-title"
            className="ed-title"
            lines={[
              `${counts.skills} skills`,
              <span key="acc" className="ed-serif ed-accent">
                across {counts.skillCategories} disciplines.
              </span>,
            ]}
          />
          <div className="sk-legend">
            <p>
              <span className="sk-core" aria-hidden /> Core skill
            </p>
            <p>
              <span className="sk-used-n" aria-hidden>
                n
              </span>{" "}
              Select a skill to see the projects that use it
            </p>
            <p className="sk-legend-levels">Levels: {levels.join(" · ")}</p>
          </div>
        </header>
        <SkillsIndex />
      </div>
    </section>
  );
}

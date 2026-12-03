import { profileData } from "@/data/profile";
import { experienceData } from "@/data/experience";
import { counts } from "@/data/derived";
import { siteConfig } from "@/lib/site";
import { LinesTitle } from "./ChapterSlate";
import { OpenRecruiterButton } from "../recruiter/OpenRecruiterButton";

/** Phrases of the bio set with a highlighter mark. */
const LIT = ["Generative AI", "LLM applications", "Agentic AI systems", "multi-agent pipelines", "fine-tuned open-weight language models"];

function highlight(text: string) {
  const parts: React.ReactNode[] = [];
  let rest = text;
  let key = 0;
  while (rest.length) {
    let best: { i: number; p: string } | null = null;
    for (const p of LIT) {
      const i = rest.indexOf(p);
      if (i >= 0 && (!best || i < best.i)) best = { i, p };
    }
    if (!best) {
      parts.push(rest);
      break;
    }
    if (best.i) parts.push(rest.slice(0, best.i));
    parts.push(
      <span key={key++} className="lit">
        {best.p}
      </span>,
    );
    rest = rest.slice(best.i + best.p.length);
  }
  return parts;
}

/** "AI / ML ENGINEER" → "AI / ML Engineer" (acronyms stay upper case). */
function titleCaseRole(role: string) {
  return role
    .split(" ")
    .map((w) => (/^[A-Z]{1,3}$/.test(w) || w === "/" ? w : w.charAt(0) + w.slice(1).toLowerCase()))
    .join(" ");
}

/**
 * About — The Rooftop. The billboard across the street carries the name and
 * role; the copy follows over the city. Bold Bebas name, the role as
 * the one Instrument Serif accent, the bio as a large lead, facts in a hairline
 * table. Every word comes from data/profile.ts and data/experience.ts.
 */
export function AboutChapter() {
  const statement = profileData.supportingStatement;
  const split = statement.indexOf("models.") + "models.".length;
  const lead = statement.slice(0, split).trim();
  const body = statement.slice(split).trim();
  const now = experienceData[0];

  const facts: { k: string; v: string }[] = [
    { k: "Now", v: `${now.role} · ${now.company}` },
    { k: "Based in", v: profileData.location },
    { k: "Studying", v: `${profileData.degree} · ${profileData.college}` },
    { k: "CGPA", v: profileData.cgpa },
    {
      k: "In this portfolio",
      v: `${counts.projects} projects · ${counts.roles} roles · ${counts.certifications} certifications · ${counts.achievements} hackathon results`,
    },
  ];

  return (
    <section id="about" data-chapter="1" aria-labelledby="about-title" className="chapter chapter-about surface-world">
      {/* The rooftop billboard introduces him (3D world or painted city); this
          keeps its view clear. The heading below stays for screen readers and Quick Read. */}
      <div className="ab-stage" aria-hidden />
      <div className="chapter-inner ab">
        <header className="ab-head">
          <p className="ed-kicker">
            <span className="ed-kicker-n">02</span>
            <span aria-hidden className="ed-kicker-rule" />
            <span>About</span>
          </p>
          <LinesTitle
            id="about-title"
            className="ab-title"
            lines={[profileData.name, <span key="role" className="ed-serif ab-role">{titleCaseRole(profileData.role)}</span>]}
          />
        </header>

        <div className="ab-grid">
          <div className="ab-copy">
            <p className="ab-lead">{highlight(lead)}</p>
            <p className="ab-body">{body}</p>

            <div className="ab-focus">
              <p className="ed-label">Current focus</p>
              <ul>
                {profileData.currentFocus.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </div>
          </div>

          <aside className="ab-side" aria-label="At a glance">
            <dl className="ab-facts" data-reveal="wipe">
              {facts.map((f) => (
                <div key={f.k}>
                  <dt>{f.k}</dt>
                  <dd>{f.v}</dd>
                </div>
              ))}
            </dl>
            <div className="ab-actions">
              <a className="btn btn-ink" href={siteConfig.resume.href} download={siteConfig.resume.downloadName}>
                Download résumé <span aria-hidden>↓</span>
              </a>
              <OpenRecruiterButton className="btn btn-ink-outline" />
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}

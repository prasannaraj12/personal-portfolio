import { experienceData } from "@/data/experience";
import { educationData } from "@/data/education";
import { profileData } from "@/data/profile";
import { LinesTitle } from "./ChapterSlate";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
/** Sort key from a free-text period ("Jul 2026 – Present", "Sep–Oct 2024"). */
function startKey(period: string) {
  const year = Number(period.match(/\d{4}/)?.[0] ?? 0);
  const m = MONTHS.findIndex((mm) => period.toLowerCase().includes(mm));
  return year * 12 + Math.max(m, 0);
}

/**
 * Experience & Education — warm-ivory editorial timeline, most recent first,
 * so a recruiter reads the current role before anything else. A year column
 * (sticky on desktop) carries the dates; every word comes from data/.
 */
export function ExperienceChapter() {
  const roles = [...experienceData].sort((a, b) => startKey(b.period) - startKey(a.period));
  const edu = educationData[0];
  const vtu = /Visvesvaraya Technological University \(VTU\)/.test(edu.details);

  return (
    <section
      id="experience"
      data-chapter="4"
      aria-labelledby="experience-title"
      className="chapter chapter-experience surface-world"
    >
      <div className="chapter-inner ed-section">
        <header className="ed-head">
          <p className="ed-kicker">
            <span className="ed-kicker-n">05</span>
            <span aria-hidden className="ed-kicker-rule" />
            <span>Experience &amp; Education</span>
          </p>
          <LinesTitle
            id="experience-title"
            className="ed-title"
            lines={["Experience", <span key="acc" className="ed-serif ed-accent">and where it started.</span>]}
          />
        </header>

        <ol className="tl" aria-label="Experience, most recent first">
          {roles.map((r) => {
            const now = /present/i.test(r.period);
            return (
              <li key={`${r.company}-${r.period}`} className={`tl-item${now ? " is-now" : ""}`}>
                <div className="tl-when">
                  <p className="tl-period">{r.period}</p>
                  {now && <p className="tl-now">Current role</p>}
                </div>
                <article className="tl-body">
                  <p className="tl-meta">
                    {r.type} · {r.location}
                  </p>
                  <h3 className="tl-role">{r.role}</h3>
                  <p className="tl-org">{r.company}</p>
                  <p className="tl-desc">{r.description}</p>
                  <ul className="tl-points">
                    {r.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>
                  <ul className="tl-tech" aria-label="Technologies">
                    {r.technologies.map((t) => (
                      <li key={t}>{t}</li>
                    ))}
                  </ul>
                </article>
              </li>
            );
          })}
        </ol>

        <section className="edu" aria-labelledby="education-title">
          <h3 id="education-title" className="edu-heading">
            Education
          </h3>
          <div className="tl-item edu-item">
            <div className="tl-when">
              <p className="tl-period">{edu.period}</p>
            </div>
            <article className="tl-body">
              <p className="tl-meta">{edu.location}</p>
              <h4 className="tl-role">{edu.degree}</h4>
              <p className="tl-org">{edu.institution}</p>
              <dl className="edu-facts">
                <div>
                  <dt>CGPA</dt>
                  <dd>{profileData.cgpa}</dd>
                </div>
                {vtu && (
                  <div>
                    <dt>University</dt>
                    <dd>Visvesvaraya Technological University (VTU)</dd>
                  </div>
                )}
              </dl>
              <p className="edu-focus-label">Academic focus</p>
              <ul className="tl-tech">
                {edu.academicFocus.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </article>
          </div>
        </section>
      </div>
    </section>
  );
}

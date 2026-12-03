import { achievementsData } from "@/data/achievements";
import { certificationsData } from "@/data/certifications";
import { counts } from "@/data/derived";
import { chapterById } from "@/lib/chapters";
import { ChapterSlate, LinesTitle } from "./ChapterSlate";

/** "Tata Group / Forage (2025)" → { issuer: "Tata Group / Forage", year: "2025" } */
function splitIssuer(s: string) {
  const m = s.match(/^(.*?)\s*\((\d{4})\)\s*$/);
  return m ? { issuer: m[1], year: m[2] } : { issuer: s, year: "—" };
}

/**
 * Chapter 6 · The Harbor · before dawn. Five lighthouse beams for the five
 * hackathon results; a departures board for the certifications. Every row
 * opens (native <details>) to the summary and the skills gained.
 */
export function HarborChapter() {
  return (
    <section id="harbor" data-chapter="5" aria-labelledby="harbor-title" className="chapter chapter-harbor">
      <div className="chapter-inner">
        <ChapterSlate chapter={chapterById("harbor")} />
        <LinesTitle id="harbor-title" className="chapter-title chapter-title-sm" lines={["Recognition", "& credentials"]} />

        <ol className="beams" aria-label={`${counts.achievements} hackathon results`}>
          {achievementsData.map((a, i) => (
            <li key={a.id} className={`beam ${/winner/i.test(a.tag) ? "beam-win" : ""}`} style={{ "--i": i } as React.CSSProperties}>
              <span className="beam-light" aria-hidden />
              <p className="beam-tag">{a.tag}</p>
              <h3 className="beam-title">{a.event}</h3>
              <p className="beam-desc">{a.description}</p>
            </li>
          ))}
        </ol>

        <section className="board" aria-labelledby="board-title" data-reveal="wipe">
          <div className="board-head">
            <h3 id="board-title">Credentials · Departures</h3>
            <p>{counts.certifications} certifications</p>
          </div>
          <div className="board-row board-cols" aria-hidden>
            <span>Issuer</span>
            <span>Certification</span>
            <span>Year</span>
            <span>Status</span>
          </div>
          {certificationsData.map((c) => {
            const { issuer, year } = splitIssuer(c.issuer);
            return (
              <details key={c.id} className="board-item">
                <summary className="board-row">
                  <span className="flap flap-issuer" data-flap>
                    {issuer}
                  </span>
                  <span className="flap" data-flap>
                    {c.title}
                  </span>
                  <span className="flap" data-flap>
                    {year}
                  </span>
                  <span className="flap flap-status">Completed</span>
                </summary>
                <div className="board-more">
                  <p>{c.summary}</p>
                  <ul className="chips" aria-label="Skills gained">
                    {c.skillsGained.map((s) => (
                      <li key={s}>{s}</li>
                    ))}
                  </ul>
                  {c.credentialUrl && (
                    <a className="btn btn-ghost" href={c.credentialUrl} target="_blank" rel="noopener noreferrer">
                      View credential <span aria-hidden>↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </div>
              </details>
            );
          })}
        </section>
      </div>
    </section>
  );
}

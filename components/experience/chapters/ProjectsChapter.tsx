import { projectsData } from "@/data/projects";
import { specificUrl } from "@/data/derived";
import { chapterById } from "@/lib/chapters";
import { CATEGORY_TONE, pad2 } from "../projects/tones";
import { ProjectDistrict } from "../projects/ProjectDistrict";
import { ChapterSlate, LinesTitle } from "./ChapterSlate";

/**
 * Chapter 3 · The Signal District — the Project District. One screen: the
 * city is the interface (ProjectDistrict); every project is a building, its
 * details open in a panel beside the city, and each keeps its case study
 * (?project=<id>). Without JS and in Quick Read the plain list of all ten
 * dossiers below is shown instead. (The previous scroll-driven stage,
 * ProjectStage, is kept in the repository but no longer mounted.)
 */
export function ProjectsChapter() {
  const chapter = chapterById("projects");
  const total = projectsData.length;

  return (
    <section
      id="projects"
      data-chapter="2"
      aria-labelledby="projects-title"
      className="chapter chapter-projects"
      style={{ "--stops": total } as React.CSSProperties}
    >
      <div className="projects-stage">
        <div className="chapter-inner projects-head">
          <ChapterSlate chapter={chapter} />
          <LinesTitle
            id="projects-title"
            className="chapter-title chapter-title-sm"
            lines={["Selected work"]}
          />
          <p className="projects-count">
            <span className="proj-count-list">{total} projects</span>
            <span className="proj-count-district">
              {total} projects, one building each.{" "}
              <span className="dx-hint-desk">Select a building, or use ← →.</span>
              <span className="dx-hint-phone">Tap a building on the map.</span>
            </span>
          </p>
        </div>
        <ProjectDistrict />
      </div>

      <ol className="dossiers">
        {projectsData.map((p, i) => {
          const tone = CATEGORY_TONE[p.category];
          const repo = specificUrl(p.githubUrl);
          return (
            <li
              key={p.id}
              id={`project-${p.id}`}
              className="dossier"
              data-index={i}
              data-active={i === 0 ? "true" : "false"}
              style={{ "--tone": tone } as React.CSSProperties}
            >
              <div className="monolith" aria-hidden>
                <span className="monolith-n">{pad2(i + 1)}</span>
                <span className="monolith-sigil" />
                <span className="monolith-title">{p.title}</span>
              </div>
              <article
                className="dossier-body"
                aria-labelledby={`project-title-${p.id}`}
              >
                <p className="dossier-meta">
                  <span className="dossier-n">
                    {pad2(i + 1)} / {pad2(total)}
                  </span>
                  <span>{p.category}</span>
                  {p.badge && <span className="dossier-badge">{p.badge}</span>}
                </p>
                <h3 id={`project-title-${p.id}`} className="dossier-title">
                  {p.title}
                </h3>
                <p className="dossier-sub">{p.subtitle}</p>
                <p className="dossier-overview">{p.overview}</p>
                <ul className="chips" aria-label="Technologies">
                  {p.technologies.slice(0, 7).map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <div className="dossier-actions">
                  <a
                    className="btn btn-tone"
                    href={`?project=${p.id}`}
                    data-case-study={p.id}
                  >
                    Open case study <span aria-hidden>→</span>
                  </a>
                  {repo && (
                    <a
                      className="btn btn-ghost"
                      href={repo}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      GitHub <span aria-hidden>↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </div>
              </article>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

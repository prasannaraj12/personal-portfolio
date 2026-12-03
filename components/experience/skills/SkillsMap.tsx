"use client";

import { useMemo, useState } from "react";
import { projectsUsing } from "@/data/derived";
import { CONSTELLATIONS } from "./layout";

const TITLE = (s: string) => s.toLowerCase().replace(/(^|[\s/&(-])([a-z])/g, (m) => m.toUpperCase());

/**
 * Seven constellations, 48 stars. Choosing a star (click, tap, or keyboard)
 * shows which projects used it — from each project's technologies list. The
 * category tabs and the skill list below the sky are the same controls in a
 * linear, touch- and screen-reader-friendly form.
 */
export function SkillsMap() {
  const [cat, setCat] = useState(0);
  const [skill, setSkill] = useState("LangGraph");
  const used = useMemo(() => projectsUsing(skill), [skill]);
  const current = CONSTELLATIONS[cat];
  const star = CONSTELLATIONS.flatMap((c) => c.stars).find((s) => s.name === skill);

  const pick = (name: string, c: number) => {
    setSkill(name);
    setCat(c);
  };

  return (
    <div className="skills-map">
      <div className="sky" role="group" aria-label="Skill constellations">
        <svg viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true" className="sky-lines">
          {CONSTELLATIONS.map((c, ci) => (
            <polygon
              key={c.name}
              points={c.outline.map((s) => `${s.x},${s.y}`).join(" ")}
              className={ci === cat ? "fig fig-on" : "fig"}
            />
          ))}
        </svg>
        {CONSTELLATIONS.map((c, ci) => (
          <span
            key={c.name}
            aria-hidden
            className={`sky-label ${ci === cat ? "on" : ""}`}
            style={{
              left: `${(c.centre[0] / 1000) * 100}%`,
              top: `${((c.centre[1] + 62) / 560) * 100}%`,
              transform: `translateX(${c.centre[0] > 800 ? -82 : c.centre[0] < 200 ? -25 : -50}%)`,
            }}
          >
            {TITLE(c.name)}
          </span>
        ))}
        {CONSTELLATIONS.flatMap((c, ci) =>
          c.stars.map((s) => (
            <button
              key={`${ci}-${s.name}`}
              type="button"
              className={`star ${s.highlight ? "bright" : ""} ${ci === cat ? "in" : ""} ${s.name === skill ? "picked" : ""}`}
              style={{ left: `${(s.x / 1000) * 100}%`, top: `${(s.y / 560) * 100}%` }}
              onClick={() => pick(s.name, ci)}
              aria-label={`${s.name}, ${TITLE(c.name)}`}
              aria-pressed={s.name === skill}
              tabIndex={ci === cat ? 0 : -1}
            >
              <span className="star-dot" />
              {s.name === skill && <span className="star-name">{s.name}</span>}
            </button>
          )),
        )}
      </div>

      <aside className="skill-panel" aria-live="polite">
        <div className="skill-tabs" role="tablist" aria-label="Skill categories">
          {CONSTELLATIONS.map((c, ci) => (
            <button
              key={c.name}
              role="tab"
              type="button"
              aria-selected={ci === cat}
              className="skill-tab"
              onClick={() => setCat(ci)}
            >
              {TITLE(c.name)} <span>· {c.stars.length}</span>
            </button>
          ))}
        </div>

        <div className="skill-picked">
          <p className="mono-label">Selected star</p>
          <p className="skill-name">{skill}</p>
          {star && (
            <p className="skill-meta">
              {TITLE(CONSTELLATIONS[star.category].name)} · {star.level}
              {star.highlight ? " · core skill" : ""}
            </p>
          )}
        </div>

        <div className="skill-used">
          <p className="mono-label tone">
            {used.length ? `Used in ${used.length} project${used.length > 1 ? "s" : ""}` : "Not tied to a listed project"}
          </p>
          {used.length > 0 && (
            <ul>
              {used.map((p) => (
                <li key={p.id}>
                  <a href={`?project=${p.id}`} data-case-study={p.id}>
                    <span>{p.title}</span>
                    <span aria-hidden>→</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="skill-list">
          <p className="mono-label">{TITLE(current.name)}</p>
          <ul>
            {current.stars.map((s) => (
              <li key={s.name}>
                <button type="button" aria-pressed={s.name === skill} onClick={() => pick(s.name, cat)} className={s.highlight ? "core" : ""}>
                  {s.name}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </div>
  );
}

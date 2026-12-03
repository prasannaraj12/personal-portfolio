"use client";

import { useId, useState } from "react";
import { skillsData } from "@/data/skills";
import { projectsUsing } from "@/data/derived";

/**
 * The Skills index — every category and every skill from data/skills.ts, set as
 * a typographic index. Core skills (highlight) are set in full ink; each skill
 * shows its real level. A skill opens a "used in" list only when a portfolio
 * project actually lists it; otherwise it stays plain text.
 */
export function SkillsIndex() {
  const [open, setOpen] = useState<string | null>(null);
  const uid = useId();

  return (
    <div className="sk-index">
      {skillsData.map((cat, ci) => (
        <section key={cat.category} className="sk-cat" aria-labelledby={`${uid}-c${ci}`}>
          <header className="sk-cat-head">
            <span className="sk-cat-n">{String(ci + 1).padStart(2, "0")}</span>
            <h3 id={`${uid}-c${ci}`} className="sk-cat-name">
              {cat.category}
            </h3>
            <span className="sk-cat-count">
              {cat.skills.length} <span className="sr-only">skills</span>
            </span>
          </header>
          <ul className="sk-list">
            {cat.skills.map((s) => {
              const key = `${cat.category}::${s.name}`;
              const used = projectsUsing(s.name);
              const isOpen = open === key;
              const panelId = `${uid}-${ci}-${s.name.replace(/[^a-z0-9]/gi, "")}`;
              const label = (
                <>
                  <span className="sk-name">
                    {s.highlight && <span className="sk-core" aria-label="Core skill" role="img" />}
                    {s.name}
                  </span>
                  <span className="sk-level">{s.level}</span>
                </>
              );
              return (
                <li key={s.name} className={`sk-row${s.highlight ? " is-core" : ""}${isOpen ? " is-open" : ""}`}>
                  {used.length > 0 ? (
                    <button
                      type="button"
                      className="sk-btn"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpen(isOpen ? null : key)}
                    >
                      {label}
                      <span className="sk-used-n" aria-hidden>
                        {used.length}
                      </span>
                      <span className="sr-only">
                        , used in {used.length} project{used.length > 1 ? "s" : ""}
                      </span>
                    </button>
                  ) : (
                    <div className="sk-btn is-static">{label}</div>
                  )}
                  {used.length > 0 && (
                    <div id={panelId} className="sk-used" hidden={!isOpen}>
                      <p className="sk-used-label">Used in</p>
                      <ul>
                        {used.map((p) => (
                          <li key={p.id}>
                            <a href={`?project=${p.id}`} data-case-study={p.id}>
                              {p.title} <span aria-hidden>→</span>
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

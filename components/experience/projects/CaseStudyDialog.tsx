"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { projectsData } from "@/data/projects";
import { specificUrl } from "@/data/derived";
import { CATEGORY_TONE, pad2 } from "./tones";

const ids = projectsData.map((p) => p.id);

function readParam(): string | null {
  const id = new URLSearchParams(window.location.search).get("project");
  return id && ids.includes(id) ? id : null;
}

/**
 * The case study for any of the ten projects — one native <dialog>, deep
 * linked as ?project=<id> (shareable; the back button closes it). Every link
 * with data-case-study opens it; without JS those links still reach the URL.
 */
export function CaseStudyDialog() {
  const ref = useRef<HTMLDialogElement>(null);
  const [id, setId] = useState<string | null>(null);

  const show = useCallback((next: string, push: boolean) => {
    setId(next);
    const url = new URL(window.location.href);
    url.searchParams.set("project", next);
    if (push) window.history.pushState({ project: next }, "", url);
    else window.history.replaceState({ project: next }, "", url);
    const d = ref.current;
    if (d && !d.open) d.showModal();
    d?.querySelector<HTMLElement>(".cs-body")?.scrollTo({ top: 0 });
  }, []);

  // Open from the URL on load and on back/forward
  useEffect(() => {
    const sync = () => {
      const p = readParam();
      const d = ref.current;
      if (p) {
        setId(p);
        if (d && !d.open) d.showModal();
      } else if (d?.open) {
        d.close();
      }
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  // Delegate clicks from any [data-case-study] link
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.("[data-case-study]") as HTMLElement | null;
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const next = a.getAttribute("data-case-study");
      if (!next || !ids.includes(next)) return;
      e.preventDefault();
      show(next, !ref.current?.open);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [show]);

  const onClose = () => {
    if (readParam()) {
      const url = new URL(window.location.href);
      url.searchParams.delete("project");
      window.history.replaceState({}, "", url);
    }
  };

  const index = id ? ids.indexOf(id) : -1;
  const p = index >= 0 ? projectsData[index] : null;
  const prev = index >= 0 ? projectsData[(index - 1 + ids.length) % ids.length] : null;
  const next = index >= 0 ? projectsData[(index + 1) % ids.length] : null;
  const repo = p ? specificUrl(p.githubUrl) : undefined;

  return (
    <dialog
      ref={ref}
      className="case-study"
      aria-labelledby="cs-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
      style={p ? ({ "--tone": CATEGORY_TONE[p.category] } as React.CSSProperties) : undefined}
    >
      {p && (
        <div className="cs-frame">
          <div className="cs-bar">
            <form method="dialog">
              <button type="submit" className="cs-close">
                <X aria-hidden className="size-4" />
                <span>Back to the district</span>
                <kbd>Esc</kbd>
              </button>
            </form>
            <span className="cs-path">
              {pad2(index + 1)} of {pad2(ids.length)}
            </span>
            <nav className="cs-nav" aria-label="Other case studies">
              {prev && (
                <a href={`?project=${prev.id}`} onClick={(e) => (e.preventDefault(), show(prev.id, false))}>
                  ← {prev.title}
                </a>
              )}
              {next && (
                <a href={`?project=${next.id}`} onClick={(e) => (e.preventDefault(), show(next.id, false))}>
                  {next.title} →
                </a>
              )}
            </nav>
          </div>

          <div className="cs-body" tabIndex={-1}>
            <header className="cs-head">
              <div>
                <p className="cs-kicker">
                  {p.category}
                  {p.badge ? ` · ${p.badge}` : ""}
                </p>
                <h2 id="cs-title" className="cs-title">
                  {p.title}
                </h2>
                <p className="cs-sub">{p.subtitle}</p>
              </div>
              {p.stats && p.stats.length > 0 && (
                <dl className="cs-stats">
                  {p.stats.map((s) => (
                    <div key={s.label}>
                      <dt>{s.label}</dt>
                      <dd>{s.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </header>

            <p className="cs-overview">{p.overview}</p>

            <div className="cs-two">
              <section>
                <h3 className="cs-h cs-h-problem">The problem</h3>
                <p>{p.problem}</p>
              </section>
              <section>
                <h3 className="cs-h cs-h-solution">The solution</h3>
                <p>{p.solution}</p>
              </section>
            </div>

            <section className="cs-arch">
              <h3 className="cs-h">Architecture · {p.architecture.title}</h3>
              <ol className="cs-flow">
                {p.architecture.flow.map((step, k) => (
                  <li key={step} style={{ "--k": k } as React.CSSProperties}>
                    <span className="cs-flow-n">{pad2(k + 1)}</span>
                    {step}
                  </li>
                ))}
              </ol>
              <p className="cs-arch-desc">{p.architecture.description}</p>
            </section>

            <div className="cs-two">
              <section>
                <h3 className="cs-h">Implementation</h3>
                <ul>
                  {p.implementation.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
              <section>
                <h3 className="cs-h">Results</h3>
                <ul>
                  {p.results.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </section>
            </div>

            <section>
              <h3 className="cs-h">Technologies</h3>
              <ul className="chips">
                {p.technologies.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </section>

            {p.caseStudy && <p className="cs-quote">{p.caseStudy}</p>}

            <div className="cs-actions">
              {repo && (
                <a className="btn btn-ghost" href={repo} target="_blank" rel="noopener noreferrer">
                  View on GitHub <span aria-hidden>↗</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              )}
              <button
                type="button"
                className="btn btn-signal"
                onClick={() => window.dispatchEvent(new CustomEvent("assistant:ask", { detail: `Tell me about ${p.title}` }))}
              >
                Ask Prasanna AI about this
              </button>
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}

"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { projectsData } from "@/data/projects";
import { specificUrl } from "@/data/derived";
import { worldState } from "@/components/world/state";
import {
  BUILDINGS,
  DISTRICT_GROUND,
  DISTRICT_PANEL_SHIFT,
  DISTRICT_ROADS,
  buildingBox,
  designCrop,
  paintedFaces,
  panelShift,
  project,
} from "@/lib/district/layout";
import { CATEGORY_TONE, pad2 } from "./tones";

/**
 * The Project District: the city is the interface.
 *
 * Desktop: hit areas and name pins laid over the buildings of the 3D (or
 * painted) district, a card for the selected project and, on click, a detail
 * panel beside the city. Phones: a compact map of the same block, a strip for
 * the selected project and a full-screen detail view.
 *
 * Selection and hover go to worldState.district for the 3D scene; nothing here
 * re-renders per frame. AgentDB is selected first.
 */

const byId = new Map(projectsData.map((p) => [p.id, p]));
const SPOTS = BUILDINGS.map((b, i) => {
  const box = buildingBox(b);
  const depth = project(b.x, b.h / 2, b.z).depth;
  return {
    b,
    i,
    box,
    depth,
    shift: panelShift(b, DISTRICT_PANEL_SHIFT),
    project: byId.get(b.id)!,
  };
}).filter((s) => s.project);

/** A GitHub URL that points at the profile root (one path segment) rather than a repository. */
function githubLabel(url: string) {
  try {
    return new URL(url).pathname.replace(/\/+$/, "").split("/").filter(Boolean)
      .length <= 1
      ? "GitHub profile"
      : "GitHub repository";
  } catch {
    return "GitHub";
  }
}

/** The building's own massing as a small drawing (labelled as a concept illustration). */
function ConceptDrawing({ index }: { index: number }) {
  const b = BUILDINGS[index];
  const box = buildingBox(b);
  const faces = useMemo(() => paintedFaces(b), [b]);
  const pad = 18;
  const vb = `${box.x0 - pad} ${box.y0 - pad} ${box.x1 - box.x0 + pad * 2} ${box.y1 - box.y0 + pad * 2}`;
  return (
    <svg
      className="dx-concept-svg"
      viewBox={vb}
      role="img"
      aria-label={`Concept illustration of the ${b.concept.toLowerCase()} that stands for this project in the district`}
    >
      {faces.map((f, k) => (
        <polygon
          key={k}
          points={f.points}
          className={`dxf dxf-${f.shade} dxf-${f.look}`}
        />
      ))}
    </svg>
  );
}

export function ProjectDistrict() {
  const [selected, setSelected] = useState(0);
  const [hover, setHover] = useState(-1);
  const [open, setOpen] = useState(false);
  const [onStage, setOnStage] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLElement>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const total = SPOTS.length;

  // Turn the district on (the static list stays for no-JS and Quick Read)
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-district", "on");
    return () => root.removeAttribute("data-district");
  }, []);

  // Share selection with the 3D scene
  useEffect(() => {
    worldState.district.selected = selected;
    worldState.district.hover = hover;
    worldState.district.open = open;
  }, [selected, hover, open]);
  useEffect(
    () => () => {
      worldState.district.open = false;
      worldState.district.hover = -1;
    },
    [],
  );

  // Fit the design frame to the viewport (same crop as the 3D camera and the painted city)
  useEffect(() => {
    const fit = () => {
      const el = frame.current;
      if (!el) return;
      const c = designCrop(window.innerWidth, window.innerHeight);
      el.style.width = `${1600 * c.scale}px`;
      el.style.height = `${900 * c.scale}px`;
      el.style.transform = `translate(${-c.x * c.scale}px, ${-c.y * c.scale}px)`;
      el.style.setProperty("--k", String(c.scale));
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  // One screen: the district is on stage while the section fills the viewport
  // exactly (the camera's reading pose). When scrolling comes to rest close to
  // it, the page settles onto it, so the buildings line up with their hit areas.
  useEffect(() => {
    const section = document.getElementById("projects");
    if (!section) return;
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let idle = 0;
    const check = () => {
      raf = 0;
      const r = section.getBoundingClientRect();
      setOnStage(Math.abs(r.top) <= 6);
    };
    const settle = () => {
      if (root.getAttribute("data-mode") === "quick" || root.hasAttribute("data-dx-panel")) return;
      const top = section.getBoundingClientRect().top;
      if (Math.abs(top) > 6 && Math.abs(top) < window.innerHeight * 0.25) {
        window.scrollTo({ top: window.scrollY + top, behavior: reduced ? "auto" : "smooth" });
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check);
      window.clearTimeout(idle);
      idle = window.setTimeout(settle, 220);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
      window.clearTimeout(idle);
    };
  }, []);

  const openPanel = useCallback((i: number, from?: HTMLElement | null) => {
    setSelected(i);
    setOpen(true);
    returnTo.current = from ?? (document.activeElement as HTMLElement | null);
  }, []);
  const closePanel = useCallback(() => {
    setOpen(false);
    const back = returnTo.current;
    if (back && document.contains(back)) back.focus({ preventScroll: true });
  }, []);
  const step = useCallback(
    (dir: number) => setSelected((s) => (s + dir + total) % total),
    [total],
  );

  // Focus the panel heading when it opens or the project changes inside it
  useEffect(() => {
    if (open)
      panel.current
        ?.querySelector<HTMLElement>(".dx-panel-title")
        ?.focus({ preventScroll: true });
  }, [open, selected]);

  // Keyboard: Escape closes, arrows move between projects while the district has focus
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const inside = (e.target as Element | null)?.closest?.(".district");
      if (e.key === "Escape" && open) {
        e.preventDefault();
        closePanel();
        return;
      }
      if (!inside || (e.target as Element).closest("input, textarea")) return;
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        step(1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        step(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closePanel, step]);

  // While a panel is open the page holds still (opening and closing never move
  // it). The page is held by stopping wheel, touch and scroll keys outside the
  // panel — not with overflow: hidden, which takes the scrollbar away, changes
  // the page width and makes the 3D canvas reallocate itself. Phones (overlay
  // scrollbars, full-screen view) also lock overflow; there the view sits
  // above the header and bars.
  useEffect(() => {
    const root = document.documentElement;
    if (!open) return;
    const y = window.scrollY;
    root.setAttribute("data-dx-panel", "open");
    const phone = window.matchMedia("(max-width: 960px)").matches;
    const prev = root.style.overflow;
    if (phone) root.style.overflow = "hidden";
    const inPanel = (e: Event) => !!(e.target as Element | null)?.closest?.(".dx-panel-body");
    const hold = (e: Event) => {
      if (inPanel(e)) return;
      e.preventDefault();
      e.stopPropagation();
    };
    const SCROLL_KEYS = new Set([" ", "PageUp", "PageDown", "Home", "End"]);
    const holdKeys = (e: KeyboardEvent) => {
      if (!SCROLL_KEYS.has(e.key) || inPanel(e)) return;
      if ((e.target as Element | null)?.closest?.("button, a, input, textarea, select")) return;
      e.preventDefault();
    };
    window.addEventListener("wheel", hold, { capture: true, passive: false });
    window.addEventListener("touchmove", hold, { capture: true, passive: false });
    window.addEventListener("keydown", holdKeys, { capture: true });
    window.dispatchEvent(new Event("world:settle"));
    return () => {
      window.removeEventListener("wheel", hold, { capture: true });
      window.removeEventListener("touchmove", hold, { capture: true });
      window.removeEventListener("keydown", holdKeys, { capture: true });
      root.removeAttribute("data-dx-panel");
      if (phone) root.style.overflow = prev;
      if (Math.abs(window.scrollY - y) > 1) window.scrollTo({ top: y, behavior: "auto" });
      window.dispatchEvent(new Event("world:settle"));
    };
  }, [open]);

  const cur = SPOTS[selected];
  const p = cur.project;
  const tone = CATEGORY_TONE[p.category];
  const repo = specificUrl(p.githubUrl);

  const g = DISTRICT_GROUND;
  const mapW = g.x1 - g.x0;
  const mapD = g.z0 - g.z1;

  return (
    <div
      className="district"
      data-open={open ? "true" : "false"}
      data-on-stage={onStage ? "true" : "false"}
    >
      {/* Hit areas over the buildings */}
      <div className="dx-viewport" aria-hidden={false}>
        <div className="dx-frame" ref={frame}>
          {SPOTS.map((s) => (
            <button
              key={s.b.id}
              type="button"
              className="dx-spot"
              data-selected={s.i === selected ? "true" : "false"}
              aria-pressed={s.i === selected}
              aria-label={`${pad2(s.i + 1)} ${s.project.title}, ${s.project.subtitle}. Open details`}
              style={
                {
                  left: `${(s.box.x0 / 1600) * 100}%`,
                  top: `${(s.box.y0 / 900) * 100}%`,
                  width: `${((s.box.x1 - s.box.x0) / 1600) * 100}%`,
                  height: `${((s.box.y1 - s.box.y0) / 900) * 100}%`,
                  zIndex: Math.round(1000 - s.depth),
                  "--tone": CATEGORY_TONE[s.project.category],
                  "--pin-x": `${((s.box.pinX - s.box.x0) / (s.box.x1 - s.box.x0)) * 100}%`,
                  "--pin-y": `${((s.box.pinY - s.box.y0) / (s.box.y1 - s.box.y0)) * 100}%`,
                  "--shift": `${(s.shift / (s.box.x1 - s.box.x0)) * 100}%`,
                } as React.CSSProperties
              }
              onPointerEnter={() => setHover(s.i)}
              onPointerLeave={() => setHover((h) => (h === s.i ? -1 : h))}
              onFocus={() => setHover(s.i)}
              onBlur={() => setHover((h) => (h === s.i ? -1 : h))}
              onClick={(e) => openPanel(s.i, e.currentTarget)}
            >
              <span className="dx-pin" aria-hidden>
                <span className="dx-pin-n">{pad2(s.i + 1)}</span>
                <span className="dx-pin-t">{s.project.title}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Phones: the district as a compact map */}
      <div className="dx-map" role="group" aria-label="District map">
        <svg
          viewBox={`${g.x0 - 4} ${g.z1 - 4} ${mapW + 8} ${mapD + 8}`}
          aria-hidden
        >
          <rect
            x={g.x0}
            y={g.z1}
            width={mapW}
            height={mapD}
            rx="3"
            className="dx-map-ground"
          />
          {DISTRICT_ROADS.map(([x0, z0, x1, z1], k) => (
            <line
              key={k}
              x1={x0}
              y1={g.z1 + g.z0 - z0}
              x2={x1}
              y2={g.z1 + g.z0 - z1}
              className="dx-map-road"
            />
          ))}
          {SPOTS.map((s) => (
            <rect
              key={s.b.id}
              x={s.b.x - s.b.w / 2}
              y={g.z1 + g.z0 - s.b.z - s.b.d / 2}
              width={s.b.w}
              height={s.b.d}
              rx="1.5"
              className="dx-map-lot"
              style={
                {
                  "--tone": CATEGORY_TONE[s.project.category],
                } as React.CSSProperties
              }
              data-selected={s.i === selected ? "true" : "false"}
            />
          ))}
        </svg>
        {SPOTS.map((s) => (
          <button
            key={s.b.id}
            type="button"
            className="dx-map-pin"
            data-selected={s.i === selected ? "true" : "false"}
            aria-pressed={s.i === selected}
            aria-label={`${pad2(s.i + 1)} ${s.project.title}`}
            style={
              {
                left: `${((s.b.x - (g.x0 - 4)) / (mapW + 8)) * 100}%`,
                top: `${((g.z1 + g.z0 - s.b.z - (g.z1 - 4)) / (mapD + 8)) * 100}%`,
                "--tone": CATEGORY_TONE[s.project.category],
              } as React.CSSProperties
            }
            onClick={() => setSelected(s.i)}
          >
            {pad2(s.i + 1)}
          </button>
        ))}
      </div>

      {/* Left column (desktop): every project, then the selected one — stacked, never overlapping */}
      <div className="dx-side">
      {/* Directory: every project, one click away (desktop) */}
      <nav className="dx-directory" aria-label="All projects" data-lenis-prevent>
        <ol>
          {SPOTS.map((s) => (
            <li
              key={s.b.id}
              style={
                {
                  "--tone": CATEGORY_TONE[s.project.category],
                } as React.CSSProperties
              }
            >
              <button
                type="button"
                data-selected={s.i === selected ? "true" : "false"}
                aria-current={s.i === selected ? "true" : undefined}
                onPointerEnter={() => setHover(s.i)}
                onPointerLeave={() => setHover((h) => (h === s.i ? -1 : h))}
                onClick={(e) => openPanel(s.i, e.currentTarget)}
              >
                <span className="dx-dir-n">{pad2(s.i + 1)}</span>
                <span className="dx-dir-t">{s.project.title}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>

      {/* The selected project */}
      <div
        className="dx-card"
        style={{ "--tone": tone } as React.CSSProperties}
        aria-live="polite"
      >
        <p className="dx-card-meta">
          <span className="dx-card-n">
            {pad2(selected + 1)} / {pad2(total)}
          </span>
          <span>{p.category}</span>
        </p>
        <p className="dx-card-title">{p.title}</p>
        <p className="dx-card-sub">{p.subtitle}</p>
        <div className="dx-card-actions">
          <button
            type="button"
            className="btn btn-tone"
            onClick={(e) => openPanel(selected, e.currentTarget)}
          >
            View project
          </button>
          <div className="dx-step">
            <button
              type="button"
              className="dx-step-btn"
              onClick={() => step(-1)}
              aria-label="Previous project"
            >
              <span aria-hidden>←</span>
            </button>
            <button
              type="button"
              className="dx-step-btn"
              onClick={() => step(1)}
              aria-label="Next project"
            >
              <span aria-hidden>→</span>
            </button>
          </div>
        </div>
      </div>

      </div>


      {/* Detail panel (desktop: beside the city; phones: full screen) */}
      <aside
        ref={panel}
        className="dx-panel"
        aria-labelledby="dx-panel-title"
        aria-hidden={!open}
        inert={!open}
        style={{ "--tone": tone } as React.CSSProperties}
      >
        <div className="dx-panel-bar">
          <button type="button" className="dx-back" onClick={closePanel}>
            <span aria-hidden>←</span> Back to the district
          </button>
          <div className="dx-step">
            <button
              type="button"
              className="dx-step-btn"
              onClick={() => step(-1)}
              aria-label="Previous project"
            >
              <span aria-hidden>←</span>
            </button>
            <span className="dx-step-n">
              {pad2(selected + 1)} / {pad2(total)}
            </span>
            <button
              type="button"
              className="dx-step-btn"
              onClick={() => step(1)}
              aria-label="Next project"
            >
              <span aria-hidden>→</span>
            </button>
          </div>
        </div>

        <div className="dx-panel-body" data-lenis-prevent>
          <p className="dx-panel-meta">
            <span>{p.category}</span>
            {p.badge && <span className="dossier-badge">{p.badge}</span>}
          </p>
          <h3 id="dx-panel-title" className="dx-panel-title" tabIndex={-1}>
            {p.title}
          </h3>
          <p className="dx-panel-sub">{p.subtitle}</p>
          <p className="dx-panel-overview">{p.overview}</p>

          <figure className="dx-concept">
            <ConceptDrawing index={selected} />
            <figcaption>
              <strong>Concept illustration, not a screenshot.</strong> In the
              district: {BUILDINGS[selected].concept.toLowerCase()}.
            </figcaption>
          </figure>

          <h4 className="dx-h">Technologies</h4>
          <ul className="chips" aria-label="Technologies">
            {p.technologies.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>

          <h4 className="dx-h">Architecture · {p.architecture.title}</h4>
          <ol className="dx-flow">
            {p.architecture.flow.map((f, k) => (
              <li key={k}>{f}</li>
            ))}
          </ol>
          <p className="dx-text">{p.architecture.description}</p>

          {p.implementation.length > 0 && (
            <>
              <h4 className="dx-h">Technical details</h4>
              <ul className="dx-list">
                {p.implementation.map((t, k) => (
                  <li key={k}>{t}</li>
                ))}
              </ul>
            </>
          )}

          <div className="dx-panel-actions">
            <a
              className="btn btn-tone"
              href={`?project=${p.id}`}
              data-case-study={p.id}
            >
              Full case study
            </a>
            {repo && (
              <a
                className="btn btn-ghost"
                href={repo}
                target="_blank"
                rel="noopener noreferrer"
              >
                {githubLabel(repo)} <span aria-hidden>↗</span>
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}

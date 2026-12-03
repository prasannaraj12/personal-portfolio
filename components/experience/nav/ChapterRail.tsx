"use client";

import { useEffect, useState } from "react";
import { CHAPTERS } from "@/lib/chapters";
import { chapterAt } from "@/lib/world/clock";

function useActiveChapter() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const on = (e: Event) => {
      const i = Number((e as CustomEvent<{ index?: number }>).detail?.index);
      // Never trust the event blindly: an out-of-range index must not crash the navigation.
      if (Number.isInteger(i)) setActive(Math.max(0, Math.min(CHAPTERS.length - 1, i)));
    };
    window.addEventListener("chapter:change", on);
    return () => window.removeEventListener("chapter:change", on);
  }, []);
  return active;
}

/** The live hour of the night (18:42 → 05:52) and the place the camera is nearest. */
function useClock() {
  const [state, setState] = useState({ time: CHAPTERS[0].time, place: CHAPTERS[0].place });
  useEffect(() => {
    const on = (e: Event) => {
      const d = (e as CustomEvent<{ time?: string; journey?: number }>).detail;
      if (!d || typeof d.time !== "string") return;
      setState({ time: d.time, place: chapterAt(Number(d.journey) || 0).place });
    };
    window.addEventListener("clock:change", on);
    return () => window.removeEventListener("clock:change", on);
  }, []);
  return state;
}

/**
 * Desktop: the night's progress line on the left edge. It fills as the camera
 * travels; a sun/moon marker rides it; the clock and the current place sit
 * above; every chapter is a stop you can jump to. Position comes from CSS
 * custom properties the scroll engine writes on this element (data-world-vars).
 */
export function ChapterRail() {
  const active = useActiveChapter();
  const { time, place } = useClock();
  const last = CHAPTERS.length - 1;
  return (
    <nav aria-label="Chapters" className="night-rail" data-world-vars>
      <p className="nr-clock" aria-hidden>
        <span className="nr-time">{time}</span>
        <span className="nr-place">{place}</span>
      </p>
      <div className="nr-track">
        <span aria-hidden className="nr-fill" />
        <span aria-hidden className="nr-marker">
          <span className="nr-sun" />
          <span className="nr-moon" />
        </span>
        <ol>
          {CHAPTERS.map((c, i) => (
            <li key={c.id} style={{ top: `${(i / last) * 100}%` }}>
              <a href={`#${c.id}`} aria-current={i === active ? "true" : undefined} data-past={i < active ? "true" : undefined}>
                <span aria-hidden className="nr-dot" />
                <span className="nr-label">
                  {c.label}
                  <span className="nr-hour"> {c.time}</span>
                </span>
              </a>
            </li>
          ))}
        </ol>
      </div>
    </nav>
  );
}

/**
 * Phones and tablets: a progress line across the top of the screen, and a
 * bottom bar with the chapter and the live hour, the chapter menu and the
 * assistant.
 */
export function MobileChapterBar() {
  const active = useActiveChapter();
  const { time } = useClock();
  const [open, setOpen] = useState(false);
  const c = CHAPTERS[active];
  return (
    <>
      <div aria-hidden className="night-top" data-world-vars>
        <span />
      </div>
      <div className="mobile-bar">
        <button type="button" className="mb-chapter" aria-expanded={open} aria-controls="mb-sheet" onClick={() => setOpen((v) => !v)}>
          <span className="mb-label">{c.label}</span>
          <span className="mb-time">{time}</span>
        </button>
        <button type="button" className="mb-ask" onClick={() => window.dispatchEvent(new CustomEvent("assistant:ask"))}>
          Ask AI
        </button>
        <nav id="mb-sheet" aria-label="Chapters" hidden={!open} className="mb-sheet">
          <ol>
            {CHAPTERS.map((ch, i) => (
              <li key={ch.id}>
                <a href={`#${ch.id}`} aria-current={i === active ? "true" : undefined} onClick={() => setOpen(false)}>
                  <span>{ch.time}</span> {ch.label} <em>{ch.place}</em>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </>
  );
}

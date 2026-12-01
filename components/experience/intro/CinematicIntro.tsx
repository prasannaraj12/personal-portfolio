import type { CSSProperties } from "react";
import { MONOGRAM as M, MONOGRAM_COLORS as C } from "../brand/monogram-geometry";

const TITLE = "PRASANNA RAJ";
const SUBTITLE = "THE EXPERIENCE";

const delay = (seconds: number) => ({ "--d": `${seconds}s` }) as CSSProperties;

/**
 * First-visit cinematic intro.
 *
 * Pure server-rendered markup + CSS keyframes (see "Cinematic intro" in
 * app/globals.css). Lifecycle — first visit, skip, Esc, completion,
 * localStorage, ?intro=replay — is owned by the inline boot script in
 * lib/intro-script.ts. Nothing here hydrates, so there is nothing to mismatch
 * and the sequence starts at first paint.
 */
export function CinematicIntro() {
  return (
    <div className="intro-overlay" role="dialog" aria-modal="true" aria-label="Intro: Prasanna Raj — The Experience">
      <div aria-hidden className="intro-light" />
      <div aria-hidden className="intro-grain" />
      <div aria-hidden className="intro-bar intro-bar-top" />
      <div aria-hidden className="intro-bar intro-bar-bottom" />

      <div className="intro-stage">
        <div className="intro-mark">
          <span aria-hidden className="intro-glow" />
          <svg viewBox={M.viewBox} className="relative w-24 sm:w-32" fill="none" aria-hidden>
            <defs>
              <linearGradient id="intro-sun" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={C.sunTop} />
                <stop offset="100%" stopColor={C.sunBottom} />
              </linearGradient>
              <mask id="intro-sun-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
                <rect x="0" y="0" width="200" height={M.horizonY} fill="#fff" />
                {M.sunSlits.map(([y, h]) => (
                  <rect key={y} x="0" y={y} width="200" height={h} fill="#000" />
                ))}
              </mask>
            </defs>

            <g mask="url(#intro-sun-mask)">
              <circle className="intro-sun" cx={M.sun.cx} cy={M.sun.cy} r={M.sun.r} fill="url(#intro-sun)" />
            </g>

            <g stroke={C.letters} strokeWidth={M.stroke} strokeLinecap="butt" strokeLinejoin="miter">
              <path className="intro-draw" style={delay(1.0)} pathLength={1} d={M.letterP} />
              <path className="intro-draw" style={delay(1.25)} pathLength={1} d={M.letterR} />
            </g>
            <path className="intro-draw" style={delay(0.35)} pathLength={1} d={M.horizon} stroke={C.horizon} strokeWidth={3} />

            <g stroke={C.reflection} strokeWidth={3} strokeLinecap="round">
              {M.reflections.map((d, i) => (
                <path
                  key={d}
                  d={d}
                  className="intro-reflect"
                  style={{ ...delay(1.9 + i * 0.15), "--o": 0.75 - i * 0.2 } as CSSProperties}
                />
              ))}
            </g>
          </svg>
        </div>

        <p className="intro-title" aria-label={TITLE}>
          {TITLE.split("").map((char, i) => (
            <span key={i} aria-hidden className="intro-letter" style={delay(2.2 + i * 0.055)}>
              {char === " " ? " " : char}
            </span>
          ))}
        </p>
        <span aria-hidden className="intro-rule" />
        <p className="intro-subtitle">{SUBTITLE}</p>
      </div>

      <span aria-hidden className="intro-progress" />
      <button type="button" data-intro-skip className="intro-skip">
        Skip intro
        <kbd>Esc</kbd>
      </button>
    </div>
  );
}

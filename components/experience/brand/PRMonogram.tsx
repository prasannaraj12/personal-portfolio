import { MONOGRAM as M, MONOGRAM_COLORS as C } from "./monogram-geometry";

interface PRMonogramProps {
  className?: string;
  /** Accessible name. Pass `null` when the mark is decorative (e.g. next to visible text). */
  title?: string | null;
  /** Unique prefix for SVG defs when several monograms render on one page. */
  idPrefix?: string;
}

/** Static PR Horizon Monogram (Server Component friendly). */
export function PRMonogram({ className, title = "Prasanna Raj monogram", idPrefix = "prm" }: PRMonogramProps) {
  const sunGrad = `${idPrefix}-sun`;
  const sunMask = `${idPrefix}-mask`;
  const decorative = title === null;

  return (
    <svg
      viewBox={M.viewBox}
      className={className}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : title}
      fill="none"
    >
      <defs>
        <linearGradient id={sunGrad} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={C.sunTop} />
          <stop offset="100%" stopColor={C.sunBottom} />
        </linearGradient>
        <mask id={sunMask} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
          <rect x="0" y="0" width="200" height={M.horizonY} fill="#fff" />
          {M.sunSlits.map(([y, h]) => (
            <rect key={y} x="0" y={y} width="200" height={h} fill="#000" />
          ))}
        </mask>
      </defs>

      <circle cx={M.sun.cx} cy={M.sun.cy} r={M.sun.r} fill={`url(#${sunGrad})`} mask={`url(#${sunMask})`} />

      <g stroke={C.letters} strokeWidth={M.stroke} strokeLinecap="butt" strokeLinejoin="miter">
        <path d={M.letterP} />
        <path d={M.letterR} />
      </g>

      <path d={M.horizon} stroke={C.horizon} strokeWidth={3} />

      <g stroke={C.reflection} strokeWidth={3} strokeLinecap="round">
        {M.reflections.map((d, i) => (
          <path key={d} d={d} opacity={0.75 - i * 0.2} />
        ))}
      </g>
    </svg>
  );
}

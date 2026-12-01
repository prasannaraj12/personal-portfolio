import { SCENE, buildPalm, buildReflection, buildSkyline, buildStars } from "./scene-geometry";

// Geometry is computed once per server process (pure + seeded).
const far = buildSkyline(7, { minH: 40, varH: 90, boost: 190, minW: 46, varW: 70 });
const mid = buildSkyline(23, { minH: 22, varH: 70, boost: 300, minW: 30, varW: 58, windows: true });
const stars = buildStars(11, 90);
const reflection = buildReflection(5);
const palms = [
  buildPalm(31, 120, 960, 560, 70, 1.1),
  buildPalm(37, 330, 980, 400, -45, 0.8),
  buildPalm(41, 1545, 960, 600, -95, 1.15),
].join("");

const { w: W, h: H, horizon: HZ, sun } = SCENE;

/**
 * Original twilight environment: sky, slatted sun, layered art-deco skyline,
 * palms and reflective water. Pure SVG, server-rendered, no image download.
 */
export function HeroScene() {
  return (
    <div aria-hidden className="reveal-scene absolute inset-0 -z-10 overflow-hidden bg-abyss">
      <div className="scene-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" focusable="false">
          <defs>
            <linearGradient id="sky" x1="0" y1="0" x2="0" y2={HZ} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#07080F" />
              <stop offset="0.3" stopColor="#10121E" />
              <stop offset="0.52" stopColor="#1E1633" />
              <stop offset="0.7" stopColor="#3A1A45" />
              <stop offset="0.83" stopColor="#7A2A5C" />
              <stop offset="0.93" stopColor="#C84A6C" />
              <stop offset="1" stopColor="#FF8A5C" />
            </linearGradient>
            <linearGradient id="sun-fill" x1="0" y1={sun.cy - sun.r} x2="0" y2={sun.cy} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#FFD58A" />
              <stop offset="0.45" stopColor="#FFB347" />
              <stop offset="0.8" stopColor="#FF5E6C" />
              <stop offset="1" stopColor="#E2477F" />
            </linearGradient>
            <radialGradient id="sun-glow">
              <stop offset="0" stopColor="#FF7A6C" stopOpacity="0.55" />
              <stop offset="0.45" stopColor="#FF5E6C" stopOpacity="0.18" />
              <stop offset="1" stopColor="#FF5E6C" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="water" x1="0" y1={HZ} x2="0" y2={H} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#3A1A45" />
              <stop offset="0.35" stopColor="#1A1230" />
              <stop offset="1" stopColor="#07080F" />
            </linearGradient>
            <linearGradient id="horizon-haze" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#FFB347" stopOpacity="0" />
              <stop offset="0.6" stopColor="#FF8A5C" stopOpacity="0.28" />
              <stop offset="1" stopColor="#FF8A5C" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="reflect-fade" x1="0" y1={HZ} x2="0" y2={H} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#fff" stopOpacity="1" />
              <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <mask id="reflect-mask" maskUnits="userSpaceOnUse" x="0" y={HZ} width={W} height={H - HZ}>
              <rect x="0" y={HZ} width={W} height={H - HZ} fill="url(#reflect-fade)" />
            </mask>
            <mask id="sun-mask" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
              <rect x="0" y="0" width={W} height={HZ} fill="#fff" />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <rect key={i} x="0" y={HZ - 150 + i * 24 + i * i * 1.5} width={W} height={3 + i * 2.2} fill="#000" />
              ))}
            </mask>
            <path id="far-skyline" d={far.silhouette} />
            <path id="mid-skyline" d={mid.silhouette} />
          </defs>

          {/* Sky */}
          <rect width={W} height={HZ + 2} fill="url(#sky)" />

          {/* Stars */}
          <g fill="#F8F7F4">
            {stars.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} className={s.twinkle ? "scene-twinkle" : undefined} />
            ))}
          </g>

          {/* Sun + glow */}
          <circle className="scene-sun-glow" cx={sun.cx} cy={sun.cy - 40} r={sun.r * 2.4} fill="url(#sun-glow)" />
          <circle cx={sun.cx} cy={sun.cy} r={sun.r} fill="url(#sun-fill)" mask="url(#sun-mask)" />

          {/* Cloud streaks */}
          <g className="scene-drift">
            <ellipse cx="520" cy="402" rx="420" ry="7" fill="#FF5E6C" opacity="0.16" />
            <ellipse cx="1180" cy="455" rx="360" ry="9" fill="#3A1A45" opacity="0.75" />
            <ellipse cx="980" cy="500" rx="280" ry="5" fill="#3A1A45" opacity="0.6" />
          </g>
          <g className="scene-drift-slow">
            <ellipse cx="300" cy="340" rx="300" ry="5" fill="#B8406A" opacity="0.18" />
            <ellipse cx="1320" cy="380" rx="260" ry="6" fill="#FFB347" opacity="0.12" />
          </g>

          {/* Horizon haze */}
          <rect x="0" y={HZ - 140} width={W} height="170" fill="url(#horizon-haze)" />

          {/* Skyline layers */}
          <use href="#far-skyline" fill="#2A1A40" opacity="0.92" />
          <use href="#mid-skyline" fill="#0C0C18" />
          <g>
            <path d={mid.windows.amber} fill="#FFB347" opacity="0.8" />
            <path d={mid.windows.cyan} fill="#38E8FF" opacity="0.75" />
            <path d={mid.windows.coral} fill="#FF5E6C" opacity="0.8" />
            {mid.twinkles.map((t, i) => (
              <rect key={i} className="scene-twinkle" x={t.x} y={t.y} width="3.2" height="5" fill={t.color} />
            ))}
          </g>

          {/* Water */}
          <rect y={HZ} width={W} height={H - HZ} fill="url(#water)" />
          <g mask="url(#reflect-mask)" opacity="0.28">
            <use href="#far-skyline" fill="#2A1A40" transform={`matrix(1 0 0 -1 0 ${HZ * 2})`} />
            <use href="#mid-skyline" fill="#0C0C18" transform={`matrix(1 0 0 -1 0 ${HZ * 2})`} />
          </g>
          <g className="scene-shimmer">
            {reflection.map((s, i) => (
              <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.h / 2} fill={i < 4 ? "#FFB347" : "#FF5E6C"} opacity={s.o} />
            ))}
          </g>
          <rect y={HZ - 1} width={W} height="2" fill="#FFB347" opacity="0.35" />

          {/* Foreground palms */}
          <path d={palms} fill="#05060C" />
        </svg>
      </div>
    </div>
  );
}

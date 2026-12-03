import { profileData } from "@/data/profile";
import { projectsData } from "@/data/projects";
import { CATEGORY_TONE } from "@/components/experience/projects/tones";
import { BUILDINGS, DISTRICT_GROUND, DISTRICT_ROADS, paintedFaces, paintedQuad } from "@/lib/district/layout";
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

/** "AI / ML ENGINEER" → "AI / ML Engineer" (as on the 3D billboard). */
const role = profileData.role
  .split(" ")
  .map((w) => (/^[A-Z]{1,3}$/.test(w) || w === "/" ? w : w.charAt(0) + w.slice(1).toLowerCase()))
  .join(" ");

/** The Project District (Projects), painted from the same plan as the 3D district. */
const districtGround = paintedQuad(DISTRICT_GROUND.x0, DISTRICT_GROUND.z0, DISTRICT_GROUND.x1, DISTRICT_GROUND.z1);
const districtRoads = DISTRICT_ROADS.map(([x0, z0, x1, z1]) =>
  x0 === x1 ? paintedQuad(x0 - 2.5, z0, x0 + 2.5, z1) : paintedQuad(x0, z0 - 2.5, x1, z0 + 2.5),
);
const districtLines = DISTRICT_ROADS.map(([x0, z0, x1, z1]) =>
  x0 === x1 ? paintedQuad(x0 - 0.15, z0, x0 + 0.15, z1) : paintedQuad(x0, z0 - 0.15, x1, z0 + 0.15),
);
const districtFaces = BUILDINGS.flatMap((b) => {
  const p = projectsData.find((q) => q.id === b.id);
  const tone = p ? CATEGORY_TONE[p.category] : "#FFB347";
  return paintedFaces(b).map((f) => ({ ...f, tone }));
}).sort((a, b) => b.depth - a.depth);
const DISTRICT_FILL = { top: "#2B2545", front: "#17142A", side: "#100E1E" } as const;

/** Lit windows on the painted billboard tower (fixed, so server and client match). */
const towerWindows = [
  [1196, 560], [1232, 560], [1340, 560], [1376, 600], [1232, 640], [1304, 640], [1412, 640],
  [1196, 720], [1340, 720], [1268, 760], [1412, 800], [1232, 840],
];

/**
 * Original twilight environment: sky, slatted sun, layered art-deco skyline,
 * palms and reflective water. Pure SVG, server-rendered, no image download.
 *
 * The painted city: first paint, and the whole-page fallback when the 3D world
 * is unavailable (no WebGL, low power, Quick Read off-switch aside). It sits
 * fixed behind every chapter and follows the night through CSS custom
 * properties the scroll engine writes on it (data-world-vars): the sky and
 * water deepen, the sun sets and rises, windows brighten, and the far
 * skyline, near skyline and palms move at different speeds. When the 3D world
 * is ready it cross-fades this away (see "3D world layer" in globals.css).
 */
export function HeroScene() {
  return (
    <div aria-hidden data-world-vars className="hero-svg city-backdrop reveal-scene">
      <div className="scene-canvas">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" focusable="false">
          <defs>
            <linearGradient id="billboard-light" x1="0" y1="332" x2="0" y2="472" gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#07080F" stopOpacity="0.35" />
              <stop offset="1" stopColor="#FFD9A8" stopOpacity="0.18" />
            </linearGradient>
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
            {/* The night and dawn grades the painted city blends into as you scroll */}
            <linearGradient id="sky-night" x1="0" y1="0" x2="0" y2={HZ} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#04050A" />
              <stop offset="0.55" stopColor="#0A0D1C" />
              <stop offset="0.85" stopColor="#141838" />
              <stop offset="1" stopColor="#241A3A" />
            </linearGradient>
            <linearGradient id="water-night" x1="0" y1={HZ} x2="0" y2={H} gradientUnits="userSpaceOnUse">
              <stop offset="0" stopColor="#121530" />
              <stop offset="1" stopColor="#04050A" />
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
            <mask id="sun-clip" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
              <rect x="0" y="0" width={W} height={HZ} fill="#fff" />
            </mask>
            <path id="far-skyline" d={far.silhouette} />
            <path id="mid-skyline" d={mid.silhouette} />
          </defs>

          {/* Sky, deepening into night and back to first light */}
          <rect width={W} height={HZ + 2} fill="url(#sky)" />
          <rect className="pc-night" width={W} height={HZ + 2} fill="url(#sky-night)" />

          {/* Stars */}
          <g className="pc-stars" fill="#F8F7F4">
            {stars.map((s, i) => (
              <circle key={i} cx={s.x} cy={s.y} r={s.r} opacity={s.o} className={s.twinkle ? "scene-twinkle" : undefined} />
            ))}
          </g>

          {/* Sun + glow: sets with the night, rises again at first light */}
          <g mask="url(#sun-clip)">
            <g className="pc-sun">
              <circle className="scene-sun-glow" cx={sun.cx} cy={sun.cy - 40} r={sun.r * 2.4} fill="url(#sun-glow)" />
              <circle cx={sun.cx} cy={sun.cy} r={sun.r} fill="url(#sun-fill)" mask="url(#sun-mask)" />
            </g>
          </g>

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

          {/* Skyline layers — far and near move at different speeds as you scroll */}
          <g className="pc-far">
            <use href="#far-skyline" fill="#2A1A40" opacity="0.92" />
          </g>
          <g className="pc-mid">
          <use href="#mid-skyline" fill="#0C0C18" />
          <g className="pc-windows">
            <path d={mid.windows.amber} fill="#FFB347" opacity="0.8" />
            <path d={mid.windows.cyan} fill="#38E8FF" opacity="0.75" />
            <path d={mid.windows.coral} fill="#FF5E6C" opacity="0.8" />
            {mid.twinkles.map((t, i) => (
              <rect key={i} className="scene-twinkle" x={t.x} y={t.y} width="3.2" height="5" fill={t.color} />
            ))}
          </g>
          </g>

          {/* Water */}
          <rect y={HZ} width={W} height={H - HZ} fill="url(#water)" />
          <rect className="pc-night" y={HZ} width={W} height={H - HZ} fill="url(#water-night)" />
          <g mask="url(#reflect-mask)" opacity="0.28">
            <use href="#far-skyline" fill="#2A1A40" transform={`matrix(1 0 0 -1 0 ${HZ * 2})`} />
            <use href="#mid-skyline" fill="#0C0C18" transform={`matrix(1 0 0 -1 0 ${HZ * 2})`} />
          </g>
          {/* Sunlight on the water fades as the sun sets and returns at first light */}
          <g className="pc-sunlit">
          <g className="scene-shimmer">
            {reflection.map((s, i) => (
              <rect key={i} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.h / 2} fill={i < 4 ? "#FFB347" : "#FF5E6C"} opacity={s.o} />
            ))}
          </g>
          <rect y={HZ - 1} width={W} height="2" fill="#FFB347" opacity="0.35" />
          </g>

          {/* The Rooftop (About): the billboard across the street and our roof's edge.
              Shown around the rooftop chapter only (see "The Rooftop" in globals.css). */}
          <g className="pc-roof">
            <g transform="translate(-28 0)">
            <rect x="1170" y="512" width="300" height="400" fill="#0B0A14" />
            <g fill="#FFB347" opacity="0.7">
              {towerWindows.map(([x, y]) => (
                <rect key={`${x}-${y}`} x={x} y={y} width="18" height="22" />
              ))}
            </g>
            <rect x="1166" y="504" width="308" height="10" fill="#120F1C" />
            <rect x="1212" y="474" width="8" height="32" fill="#120F1C" />
            <rect x="1420" y="474" width="8" height="32" fill="#120F1C" />
            <rect x="1134" y="326" width="372" height="152" fill="#120F1C" />
            <rect x="1140" y="332" width="360" height="140" fill="#F3EEE4" />
            <rect x="1140" y="332" width="360" height="140" fill="url(#billboard-light)" />
            <text
              x="1158"
              y="412"
              textLength="324"
              lengthAdjust="spacingAndGlyphs"
              fill="#121019"
              style={{ fontFamily: "var(--font-display)", fontSize: "76px" }}
            >
              {profileData.name}
            </text>
            <text x="1160" y="452" fill="#C8323F" style={{ fontFamily: "var(--font-serif)", fontStyle: "italic", fontSize: "30px" }}>
              {role}
            </text>
            <g fill="#FFDCA0">
              <rect x="1186" y="478" width="16" height="7" />
              <rect x="1312" y="478" width="16" height="7" />
              <rect x="1438" y="478" width="16" height="7" />
            </g>
            </g>
            <path d="M0 700 L1080 900 L0 900 Z" fill="#0D0B16" />
            <path d="M0 700 L1080 900" stroke="#C9785F" strokeOpacity="0.55" strokeWidth="3" fill="none" />
          </g>

          {/* The Project District (Projects): seen from above, on stage around journey 2 only. */}
          <g className="pc-district">
            <rect width={W} height={H} fill="#07080F" opacity="0.86" />
            <polygon points={districtGround} fill="#121022" />
            {districtRoads.map((pts, i) => (
              <polygon key={`r${i}`} points={pts} fill="#08070F" />
            ))}
            {districtLines.map((pts, i) => (
              <polygon key={`l${i}`} points={pts} fill="#FFB347" opacity="0.6" />
            ))}
            {districtFaces.map((f, i) => (
              <polygon
                key={i}
                points={f.points}
                fill={
                  f.look === "trim" && f.shade !== "top"
                    ? f.tone
                    : f.look === "glass"
                      ? "#2E6B66"
                      : DISTRICT_FILL[f.shade]
                }
                stroke={f.tone}
                strokeOpacity="0.35"
                strokeWidth="0.8"
              />
            ))}
          </g>

          {/* Foreground palms — the fastest layer: they pass the camera as it leaves the bay */}
          <g className="pc-fg">
            <path d={palms} fill="#05060C" />
          </g>
        </svg>
      </div>
    </div>
  );
}

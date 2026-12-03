import { DESIGN, FOCAL_PX, PITCH, TAN_HALF, glslColor } from "../framing";

/**
 * Shared GLSL: hashing, value noise, and the design-frame mapping used to keep
 * the sky and water gradients identical to the SVG scene.
 */
export const GLSL_COMMON = /* glsl */ `
#define DESIGN_PITCH ${PITCH.toFixed(6)}
#define DESIGN_TAN_HALF ${TAN_HALF.toFixed(6)}
#define DESIGN_HALF_H ${(DESIGN.h / 2).toFixed(1)}
#define DESIGN_HORIZON ${DESIGN.horizon.toFixed(1)}
#define FOCAL_PX ${FOCAL_PX.toFixed(3)}

float hash11(float p) { p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float hash12(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
float noise2(vec2 p) {
  vec2 i = floor(p); vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x), u.y);
}

/** Design-frame row (0 = top, 600 = horizon, 900 = bottom) for a view-ray elevation. */
float designRow(float elevation) {
  float t = tan(clamp(elevation - DESIGN_PITCH, -1.45, 1.45)) / DESIGN_TAN_HALF;
  return DESIGN_HALF_H - t * DESIGN_HALF_H;
}

/* Sky: the SVG <linearGradient id="sky"> stops, over rows 0 → 600. */
vec3 skyGradient(float t) {
  vec3 c0 = ${glslColor("#07080F")};
  vec3 c1 = ${glslColor("#10121E")};
  vec3 c2 = ${glslColor("#1E1633")};
  vec3 c3 = ${glslColor("#3A1A45")};
  vec3 c4 = ${glslColor("#7A2A5C")};
  vec3 c5 = ${glslColor("#C84A6C")};
  vec3 c6 = ${glslColor("#FF8A5C")};
  if (t < 0.30) return mix(c0, c1, t / 0.30);
  if (t < 0.52) return mix(c1, c2, (t - 0.30) / 0.22);
  if (t < 0.70) return mix(c2, c3, (t - 0.52) / 0.18);
  if (t < 0.83) return mix(c3, c4, (t - 0.70) / 0.13);
  if (t < 0.93) return mix(c4, c5, (t - 0.83) / 0.10);
  return mix(c5, c6, (t - 0.93) / 0.07);
}

/* Water: the SVG <linearGradient id="water"> stops, over rows 600 → 900. */
vec3 waterGradient(float t) {
  vec3 c0 = ${glslColor("#3A1A45")};
  vec3 c1 = ${glslColor("#1A1230")};
  vec3 c2 = ${glslColor("#07080F")};
  if (t < 0.35) return mix(c0, c1, t / 0.35);
  return mix(c1, c2, (t - 0.35) / 0.65);
}

/* Night sky (full dark), rows 0 → 600 */
vec3 nightGradient(float t) {
  vec3 c0 = ${glslColor("#03040A")};
  vec3 c1 = ${glslColor("#07080F")};
  vec3 c2 = ${glslColor("#10121E")};
  vec3 c3 = ${glslColor("#1E1633")};
  vec3 c4 = ${glslColor("#2A1A40")};
  if (t < 0.45) return mix(c0, c1, t / 0.45);
  if (t < 0.75) return mix(c1, c2, (t - 0.45) / 0.30);
  if (t < 0.92) return mix(c2, c3, (t - 0.75) / 0.17);
  return mix(c3, c4, (t - 0.92) / 0.08);
}

/* First light, rows 0 → 600 */
vec3 dawnGradient(float t) {
  vec3 c0 = ${glslColor("#10121E")};
  vec3 c1 = ${glslColor("#1E1633")};
  vec3 c2 = ${glslColor("#3A1A45")};
  vec3 c3 = ${glslColor("#7A2A5C")};
  vec3 c4 = ${glslColor("#FF8A5C")};
  vec3 c5 = ${glslColor("#FFD58A")};
  if (t < 0.35) return mix(c0, c1, t / 0.35);
  if (t < 0.60) return mix(c1, c2, (t - 0.35) / 0.25);
  if (t < 0.78) return mix(c2, c3, (t - 0.60) / 0.18);
  if (t < 0.93) return mix(c3, c4, (t - 0.78) / 0.15);
  return mix(c4, c5, (t - 0.93) / 0.07);
}

/* Sky at any hour: golden hour → night (dusk) → first light (dawn) */
vec3 skyAt(float t, float dusk, float dawn) {
  return mix(mix(skyGradient(t), nightGradient(t), dusk), dawnGradient(t), dawn);
}

/* Water at any hour, rows 600 → 900 */
vec3 waterAt(float t, float dusk, float dawn) {
  vec3 night = mix(${glslColor("#10121E")}, ${glslColor("#030409")}, smoothstep(0.0, 0.6, t));
  return mix(mix(waterGradient(t), night, dusk), waterGradient(t), dawn);
}

/* Horizon haze band (SVG rect y 460 → 630). Returns rgb + alpha. */
vec4 horizonHaze(float row) {
  float t = (row - 460.0) / 170.0;
  if (t <= 0.0 || t >= 1.0) return vec4(0.0);
  vec3 amber = ${glslColor("#FFB347")};
  vec3 peach = ${glslColor("#FF8A5C")};
  if (t < 0.6) return vec4(mix(amber, peach, t / 0.6), 0.28 * (t / 0.6));
  return vec4(peach, 0.28 * (1.0 - (t - 0.6) / 0.4));
}
`;

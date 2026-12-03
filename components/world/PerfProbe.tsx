"use client";

import { useEffect, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { worldState } from "./state";

export interface WorldPerf {
  fps: number;
  frameMs: number;
  /** worst frame in the last second */
  worstMs: number;
  calls: number;
  triangles: number;
  dpr: number;
  tier: string;
  gpu: string;
  /** Frame-budget step within the tier (0 = full quality). */
  level: number;
}

declare global {
  interface Window {
    __worldPerf?: WorldPerf;
  }
}

/**
 * Measures the real frame rate and per-frame GPU workload (draw calls and
 * triangles across every pass, including the water reflection) and publishes
 * them on window.__worldPerf once a second. Read by the ?perf overlay.
 */
export function PerfProbe({ tier }: { tier: string }) {
  const get = useThree((s) => s.get);
  const acc = useRef({ frames: 0, start: 0, worst: 0, last: 0, calls: 0, tris: 0 });

  useEffect(() => {
    const { gl } = get();
    gl.info.autoReset = false;
    return () => {
      gl.info.autoReset = true;
    };
  }, [get]);

  useFrame((state) => {
    const now = performance.now();
    const a = acc.current;
    if (a.start === 0) {
      a.start = now;
      a.last = now;
    }
    // totals of the frame that just finished (all passes), then reset
    a.calls = state.gl.info.render.calls;
    a.tris = state.gl.info.render.triangles;
    state.gl.info.reset();

    a.worst = Math.max(a.worst, now - a.last);
    a.last = now;
    a.frames += 1;
    if (now - a.start >= 1000) {
      const ctx = state.gl.getContext();
      let gpu = "";
      try {
        const ext = ctx.getExtension("WEBGL_debug_renderer_info");
        gpu = ext ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
      } catch {}
      window.__worldPerf = {
        fps: Math.round((a.frames * 1000) / (now - a.start)),
        frameMs: Math.round(((now - a.start) / a.frames) * 10) / 10,
        worstMs: Math.round(a.worst * 10) / 10,
        calls: a.calls,
        triangles: a.tris,
        dpr: state.viewport.dpr,
        tier,
        gpu,
        level: worldState.budget,
      };
      a.frames = 0;
      a.start = now;
      a.worst = 0;
    }
  });
  return null;
}

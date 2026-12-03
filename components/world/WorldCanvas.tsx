"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { TIER_SETTINGS, type WorldTier } from "@/lib/world/quality";
import { DESIGN, EYE, PITCH } from "./framing";
import { CameraRig } from "./CameraRig";
import { HorizonWorld } from "./HorizonWorld";
import { worldState } from "./state";
import { PerfProbe } from "./PerfProbe";

interface Props {
  tier: Exclude<WorldTier, "off">;
  active: boolean;
  /** Watch the frame rate and step quality down (off when the tier was forced via ?world=). */
  adaptive: boolean;
  onReady: () => void;
  /** Sustained poor frame rate, or the GPU dropped the context. */
  onFail: (reason: "performance" | "context-lost") => void;
}

/**
 * Compiles every shader in the scene up front (including objects outside the
 * current view and the stand-in water), so nothing compiles mid-scroll — a
 * first-time compile is a multi-hundred-millisecond stall on integrated GPUs.
 * Then reports readiness once a couple of real frames have been drawn.
 */
function FirstFrames({ onReady }: { onReady: () => void }) {
  const frames = useRef(0);
  const done = useRef(false);
  const get = useThree((s) => s.get);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    const { gl, scene, camera } = get();
    try {
      gl.compile(scene, camera);
    } catch {
      /* compile is an optimisation; rendering compiles lazily anyway */
    }
    invalidate();
  }, [get, invalidate]);
  useFrame(() => {
    if (done.current) return;
    frames.current += 1;
    if (frames.current >= 3) {
      done.current = true;
      onReady();
    } else {
      invalidate(); // keep ticking in "demand" mode (reduced motion)
    }
  });
  return null;
}

/**
 * The frame budget. Watches the real frame time in short windows and, when the
 * GPU can't keep up, steps quality down one cheap notch at a time *inside the
 * running scene* — never by rebuilding it:
 *   1  pixel ratio −0.25 · water smear 6 taps
 *   2  pixel ratio 1 · reflection 70 % · 4 taps · 2 wave octaves
 *   3  planar reflection off (pre-compiled stand-in water)
 *   4  pixel ratio 0.85
 *   5  hand over to the painted city (cross-fade, no freeze)
 * Windows are half a second long (not a frame count), so it reacts within
 * ~1 s at any frame rate — two slow windows in a row — long before a sustained
 * slump; it steps back up after ~5 s of headroom. A step back up that is
 * followed by a quick drop again holds the lower setting for 30 s (no
 * see-sawing). Page interactions that briefly cost a frame or two (opening a
 * project panel) announce themselves with "world:settle" and are not judged.
 */
const WINDOW_MS = 500;
const SLOW_MS = 1000 / 34; // below ~34 fps
const FAST_MS = 1000 / 57; // comfortably above 55 fps
const MAX_LEVEL = 5;
function FrameBudget({ maxDpr, onFail }: { maxDpr: number; onFail: Props["onFail"] }) {
  const setDpr = useThree((s) => s.setDpr);
  const acc = useRef({ n: 0, sum: 0, start: 0, slow: 0, fast: 0, lastUp: -1e9, holdUntil: 0, settleUntil: 0 });
  const failed = useRef(false);
  useEffect(() => {
    worldState.budget = 0;
    acc.current.settleUntil = performance.now() + 2500; // ignore load/compile frames
    // A page interaction asks for a moment's grace (layout and the camera move settle)
    const onSettle = () => {
      const a = acc.current;
      a.settleUntil = Math.max(a.settleUntil, performance.now() + 900);
      a.n = 0;
      a.sum = 0;
      a.slow = 0;
    };
    window.addEventListener("world:settle", onSettle);
    return () => {
      window.removeEventListener("world:settle", onSettle);
      worldState.budget = 0;
    };
  }, []);
  const apply = (level: number) => {
    worldState.budget = level;
    const dpr = level === 0 ? maxDpr : level === 1 ? Math.max(1, maxDpr - 0.25) : level <= 3 ? 1 : 0.85;
    setDpr(dpr);
    acc.current.settleUntil = performance.now() + 700; // let the new setting settle before judging it
    acc.current.n = 0;
    acc.current.sum = 0;
    window.dispatchEvent(new Event("world:invalidate"));
  };
  useFrame((_, delta) => {
    const a = acc.current;
    const now = performance.now();
    if (now < a.settleUntil || failed.current) return;
    if (a.n === 0) a.start = now;
    a.n += 1;
    a.sum += Math.min(delta * 1000, 250);
    if (now - a.start < WINDOW_MS || a.n < 4) return;
    const avg = a.sum / a.n;
    a.n = 0;
    a.sum = 0;
    if (avg > SLOW_MS) {
      a.fast = 0;
      a.slow += 1;
      if (a.slow >= 2) {
        a.slow = 0;
        // dropping again right after stepping up: keep the lower setting for a while
        if (now - a.lastUp < 8000) a.holdUntil = now + 30000;
        const next = worldState.budget + 1;
        if (next >= MAX_LEVEL) {
          failed.current = true;
          onFail("performance");
        } else apply(next);
      }
    } else if (avg < FAST_MS && worldState.budget > 0 && now > a.holdUntil) {
      a.slow = 0;
      a.fast += 1;
      if (a.fast >= 10) {
        a.fast = 0;
        a.lastUp = now;
        apply(worldState.budget - 1);
      }
    } else {
      a.slow = 0;
      a.fast = 0;
    }
  });
  return null;
}

declare global {
  interface Window {
    /** Frames actually rendered by the city (test hook: proves rendering stops and resumes). */
    __worldFrames?: number;
  }
}

/** Counts rendered frames, and draws one frame as soon as rendering resumes (needed in demand mode). */
function ResumeKick({ active }: { active: boolean }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    if (active) invalidate();
  }, [active, invalidate]);
  useFrame(() => {
    window.__worldFrames = (window.__worldFrames ?? 0) + 1;
  });
  return null;
}

export default function WorldCanvas({ tier, active, adaptive, onReady, onFail }: Props) {
  const settings = TIER_SETTINGS[tier];
  const reduced = worldState.reduced;
  const maxDpr = Math.min(settings.dpr[1], typeof window === "undefined" ? 1 : window.devicePixelRatio || 1);

  return (
    <Canvas
      flat
      linear
      dpr={[settings.dpr[0], maxDpr]}
      frameloop={!active ? "never" : reduced ? "demand" : "always"}
      gl={{ antialias: settings.antialias, alpha: false, stencil: false, powerPreference: "high-performance" }}
      camera={{
        fov: DESIGN.vfov,
        aspect: DESIGN.w / DESIGN.h,
        near: 0.5,
        far: 12000,
        position: [EYE.x, EYE.y, EYE.z],
        rotation: [PITCH, 0, 0],
      }}
      onCreated={({ gl }) => {
        gl.setClearColor("#07080F", 1);
        gl.domElement.addEventListener(
          "webglcontextlost",
          (event) => {
            event.preventDefault();
            onFail("context-lost");
          },
          { once: true },
        );
      }}
    >
      {adaptive && !reduced && <FrameBudget maxDpr={maxDpr} onFail={onFail} />}
      <ResumeKick active={active} />
      <CameraRig />
      <HorizonWorld settings={settings} />
      <FirstFrames onReady={onReady} />
      <PerfProbe tier={tier} />
    </Canvas>
  );
}

"use client";

import { Component, type ReactNode, useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { detectTier, forcedTier, prefersReducedMotion, type WorldTier } from "@/lib/world/quality";
import { worldState } from "./state";

// three.js + the scene load only on the client, after first paint.
const WorldCanvas = dynamic(() => import("./WorldCanvas"), { ssr: false, loading: () => null });

type ActiveTier = Exclude<WorldTier, "off">;

/** If anything in the WebGL tree throws, fall back to the SVG scene. */
class WorldBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function setWorldAttr(value: "ready" | "off" | null) {
  const root = document.documentElement;
  if (value) root.setAttribute("data-world", value);
  else root.removeAttribute("data-world");
}

/**
 * Progressive-enhancement host for the 3D world — one continuous city behind
 * the whole page. Rendering stops entirely (frameloop "never") while the tab is
 * hidden and resumes from the same state when it returns.
 *
 * The server-rendered SVG scene in the hero is always the first paint and the
 * fallback. On capable devices this mounts a fixed WebGL layer behind the page
 * once the browser is idle; when the first frames are drawn it sets
 * <html data-world="ready"> and CSS cross-fades the SVG away. If WebGL is
 * missing, the context is lost, rendering throws, or the frame rate can't be
 * sustained even at the lowest tier, it sets data-world="off" and the SVG stays.
 */
export function WorldStage() {
  const [tier, setTier] = useState<ActiveTier | null>(null);
  const [tabVisible, setTabVisible] = useState(true);
  // One continuous city: rendering only pauses while the tab is hidden
  // (Quick Read unmounts the world entirely).
  const active = tabVisible;
  const [quick, setQuick] = useState(false);
  // Frame-rate adaptation is skipped when a tier is forced via ?world= (testing).
  // Only passed to the client-only canvas, so it cannot cause a hydration mismatch.
  const [adaptive] = useState(() => typeof window === "undefined" || forcedTier() === null);

  // Decide tier, then wait for idle so the intro and hero paint first.
  useEffect(() => {
    worldState.reduced = prefersReducedMotion();
    const detected = detectTier();
    if (detected === "off") {
      setWorldAttr("off");
      return;
    }
    const start = () => setTier(detected);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 200);
    return () => clearTimeout(id);
  }, []);

  // Parallax input. Mouse/trackpad: the pointer. Touch devices: the tilt sensor
  // when the browser provides it without a permission prompt (Android); otherwise
  // a gentle response to horizontal touch-drags that eases back on release.
  useEffect(() => {
    const clamp = (v: number) => Math.min(Math.max(v, -1), 1);
    const p = worldState.pointer;

    if (window.matchMedia("(pointer: fine)").matches) {
      const onMove = (e: PointerEvent) => {
        p.x = (e.clientX / window.innerWidth) * 2 - 1;
        p.y = (e.clientY / window.innerHeight) * 2 - 1;
      };
      const onLeave = () => {
        p.x = 0;
        p.y = 0;
      };
      window.addEventListener("pointermove", onMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onLeave);
      return () => {
        window.removeEventListener("pointermove", onMove);
        document.documentElement.removeEventListener("pointerleave", onLeave);
      };
    }

    let tilt = false;
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma === null || e.beta === null) return;
      tilt = true;
      p.x = clamp(e.gamma / 25);
      p.y = clamp((e.beta - 50) / 30) * 0.6;
    };
    const DOE = window.DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> } | undefined;
    const canTilt = !!DOE && typeof DOE.requestPermission !== "function";
    if (canTilt) window.addEventListener("deviceorientation", onTilt, { passive: true });

    let startX = 0;
    const onStart = (e: TouchEvent) => {
      startX = e.touches[0]?.clientX ?? 0;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (tilt || !e.touches[0]) return;
      p.x = clamp((e.touches[0].clientX - startX) / (window.innerWidth * 0.6));
    };
    const onEnd = () => {
      if (!tilt) p.x = 0;
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      if (canTilt) window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onEnd);
    };
  }, []);

  // Pause rendering while the tab is hidden; Quick Read removes the world entirely.
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => {
      setTabVisible(document.visibilityState === "visible");
      setQuick(root.getAttribute("data-mode") === "quick");
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["data-mode"] });
    return () => {
      document.removeEventListener("visibilitychange", sync);
      mo.disconnect();
    };
  }, []);

  // Arrival move when the intro hands off (first visits only).
  useEffect(() => {
    const root = document.documentElement;
    const check = () => {
      if (root.getAttribute("data-intro") !== "playing" && worldState.awaitingArrival && worldState.arrivalAt < 0) {
        worldState.arrivalAt = performance.now();
      }
    };
    const mo = new MutationObserver(check);
    mo.observe(root, { attributes: true, attributeFilter: ["data-intro"] });
    return () => mo.disconnect();
  }, []);

  const handleReady = useCallback(() => {
    // If the intro is still covering the page, hold the arrival pose until it hands off.
    if (document.documentElement.getAttribute("data-intro") === "playing" && !worldState.reduced) {
      worldState.awaitingArrival = true;
    }
    setWorldAttr("ready");
  }, []);

  // The frame budget inside the canvas already stepped quality down as far as it
  // sensibly can; this hands over to the painted city with a cross-fade. (It no
  // longer swaps tiers by remounting the canvas — that rebuild was the freeze.)
  const handleFail = useCallback(() => {
    setWorldAttr("off");
    setTier(null);
  }, []);

  const handleError = useCallback(() => {
    setWorldAttr("off");
    setTier(null);
  }, []);

  return (
    <>
      <PerfOverlay />
      <div aria-hidden className="world-layer" data-active={active ? "true" : "false"}>
      {tier && !quick && (
        <WorldBoundary key={tier} onError={handleError}>
          <WorldCanvas tier={tier} active={active} adaptive={adaptive} onReady={handleReady} onFail={handleFail} />
        </WorldBoundary>
      )}
      </div>
    </>
  );
}

/** ?perf — a small live readout of the world's frame rate and workload. */
function PerfOverlay() {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("perf")) return;
    const id = window.setInterval(() => {
      const p = window.__worldPerf;
      setText(
        p
          ? `${p.fps} fps · ${p.frameMs} ms (worst ${p.worstMs}) · ${p.calls} draws · ${(p.triangles / 1000).toFixed(0)}k tris · ${p.tier} step ${p.level} · dpr ${p.dpr}\n${p.gpu}`
          : `world: ${document.documentElement.getAttribute("data-world") ?? "loading"}`,
      );
    }, 500);
    return () => window.clearInterval(id);
  }, []);
  if (text === null) return null;
  return (
    <pre className="fixed bottom-2 left-2 z-[200] whitespace-pre-wrap rounded bg-black/75 px-2 py-1 font-mono text-[11px] leading-snug text-cyan">
      {text}
    </pre>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import type { AmbientEngine } from "@/lib/ambient-audio";

/**
 * Optional ambient soundtrack. Always muted on load; audio only starts after an
 * explicit click. Pauses while the tab is hidden.
 */
export function AudioToggle({ className = "" }: { className?: string }) {
  const [playing, setPlaying] = useState(false);
  const [unsupported, setUnsupported] = useState(false);
  const engineRef = useRef<AmbientEngine | null>(null);
  const playingRef = useRef(false);

  useEffect(() => {
    const onVisibility = () => {
      const engine = engineRef.current;
      if (!engine || !playingRef.current) return;
      if (document.hidden) void engine.pause();
      else void engine.play();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      engineRef.current?.dispose();
    };
  }, []);

  const toggle = async () => {
    try {
      if (!engineRef.current) {
        const { AmbientEngine } = await import("@/lib/ambient-audio");
        engineRef.current = new AmbientEngine();
      }
      const next = !playingRef.current;
      playingRef.current = next;
      setPlaying(next);
      if (next) await engineRef.current.play();
      else await engineRef.current.pause();
    } catch {
      playingRef.current = false;
      setPlaying(false);
      setUnsupported(true);
    }
  };

  if (unsupported) return null;

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={playing}
      data-playing={playing}
      className={`group inline-flex h-10 items-center gap-2.5 rounded-full border border-ivory/15 bg-abyss/40 pl-3 pr-4 text-[0.68rem] font-medium uppercase tracking-[0.2em] text-ivory/75 backdrop-blur-md transition-colors hover:border-ivory/40 hover:text-ivory ${className}`}
    >
      <span aria-hidden className="flex h-3.5 items-end gap-[3px]">
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`eq-bar block h-full w-[2px] rounded-full ${playing ? "bg-cyan" : "bg-ivory/60"}`} />
        ))}
      </span>
      <span className="sr-only">Ambient sound</span>
      <span aria-hidden className="hidden sm:inline">{playing ? "Sound on" : "Sound off"}</span>
    </button>
  );
}

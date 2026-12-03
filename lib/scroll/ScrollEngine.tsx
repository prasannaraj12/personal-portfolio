"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { worldState } from "@/components/world/state";
import { clockAt, timeOfDay } from "@/lib/world/clock";

/**
 * The scroll engine.
 *
 * - Native scrolling stays the source of truth. Lenis only smooths mouse-wheel
 *   input, and only with a fine pointer, without reduced motion and outside
 *   Quick Read. Touch, keyboard, scrollbar and assistive tech scroll natively.
 * - Each chapter's arrival (its top travelling from the bottom of the viewport
 *   to the top) is one step of the journey 0 … 6 that drives the camera and the
 *   hour of the night. Reading positions are whole numbers, so the camera is
 *   still while a chapter is read.
 * - Typographic reveals: [data-reveal="lines"] (masked lines rising, for titles)
 *   and [data-reveal="wipe"] (a clip that opens upward, for plates). Content is
 *   fully visible without JS, with reduced motion and in Quick Read.
 */
export function ScrollEngine() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = document.documentElement;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fine = window.matchMedia("(pointer: fine)").matches;

    let lenis: Lenis | null = null;
    let tickerFn: ((time: number) => void) | null = null;
    const triggers: ScrollTrigger[] = [];
    let reveals: gsap.Context | null = null;

    const startLenis = () => {
      if (lenis || reduced || !fine || root.getAttribute("data-mode") === "quick") return;
      lenis = new Lenis({ smoothWheel: true, syncTouch: false, lerp: 0.1, anchors: true, autoRaf: false });
      lenis.on("scroll", ScrollTrigger.update);
      tickerFn = (time: number) => lenis?.raf(time * 1000);
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
    };
    const stopLenis = () => {
      if (tickerFn) gsap.ticker.remove(tickerFn);
      tickerFn = null;
      lenis?.destroy();
      lenis = null;
    };

    // ---- Journey ----
    // Only the chapter sections in the page content. The root also carries
    // data-chapter (the current chapter's id, for CSS), so never select it.
    const chapters = Array.from(document.querySelectorAll<HTMLElement>("main section[data-chapter]"))
      .filter((el) => el !== root && /^\d+$/.test(el.dataset.chapter ?? ""))
      .sort((a, b) => Number(a.dataset.chapter) - Number(b.dataset.chapter));
    const progress = new Array(chapters.length).fill(0);
    let current = -1;
    let clock = "";
    // Elements that follow the night (painted backdrop, progress line). Custom
    // properties are written on them only — never on <html> — so a scroll
    // frame restyles a handful of elements, not the whole document.
    let varTargets = Array.from(document.querySelectorAll<HTMLElement>("[data-world-vars]"));
    const last = chapters.length - 1;
    const compute = () => {
      const journey = progress.reduce((sum, p, i) => (i === 0 ? sum : sum + p), 0);
      // One continuous city: the whole page is the camera's journey.
      worldState.journey = journey;
      const { dusk, dawn } = timeOfDay(journey);
      if (!varTargets.length || !varTargets[0].isConnected) {
        varTargets = Array.from(document.querySelectorAll<HTMLElement>("[data-world-vars]"));
      }
      // While the 3D world covers it, the painted city is hidden: don't restyle it.
      const worldShowing = root.getAttribute("data-world") === "ready";
      for (const el of varTargets) {
        if (worldShowing && el.classList.contains("city-backdrop")) continue;
        el.style.setProperty("--j", journey.toFixed(4));
        el.style.setProperty("--jp", (last > 0 ? journey / last : 0).toFixed(4));
        el.style.setProperty("--dusk", dusk.toFixed(4));
        el.style.setProperty("--dawn", dawn.toFixed(4));
        el.style.setProperty("--night", (dusk * (1 - dawn)).toFixed(4));
      }
      const t = clockAt(journey);
      if (t !== clock) {
        clock = t;
        window.dispatchEvent(new CustomEvent("clock:change", { detail: { time: t, journey } }));
      }
      const active = Math.max(0, Math.min(chapters.length - 1, Math.round(journey)));
      if (active !== current) {
        current = active;
        root.setAttribute("data-chapter", chapters[active]?.id ?? "");
        window.dispatchEvent(new CustomEvent("chapter:change", { detail: { index: active, id: chapters[active]?.id } }));
        window.dispatchEvent(new Event("world:invalidate"));
      }
    };
    chapters.forEach((el, i) => {
      if (i === 0) return;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: "top bottom",
          end: "top top",
          onUpdate: (self) => {
            progress[i] = self.progress;
            compute();
          },
          onRefresh: (self) => {
            progress[i] = self.progress;
            compute();
          },
        }),
      );
    });
    compute();

    // ---- Reveals ----
    const startReveals = () => {
      if (reveals || reduced || root.getAttribute("data-mode") === "quick") return;
      reveals = gsap.context(() => {
        gsap.utils.toArray<HTMLElement>('[data-reveal="lines"]').forEach((el) => {
          const lines = el.querySelectorAll<HTMLElement>(".rl > span");
          if (!lines.length) return;
          gsap.from(lines, {
            yPercent: 110,
            duration: 1.1,
            ease: "expo.out",
            stagger: 0.09,
            scrollTrigger: { trigger: el, start: "top 85%", once: true },
          });
        });
        gsap.utils.toArray<HTMLElement>('[data-reveal="wipe"]').forEach((el, i) => {
          gsap.fromTo(
            el,
            { clipPath: "inset(0% 0% 100% 0%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              duration: 1.2,
              delay: (i % 4) * 0.06,
              ease: "expo.out",
              clearProps: "clipPath",
              scrollTrigger: { trigger: el, start: "top 88%", once: true },
            },
          );
        });
        // Road rail: fills as you drive through the chapter
        gsap.utils.toArray<HTMLElement>("[data-progress]").forEach((el) => {
          ScrollTrigger.create({
            trigger: el.parentElement ?? el,
            start: "top 70%",
            end: "bottom 60%",
            onUpdate: (self) => el.style.setProperty("--p", self.progress.toFixed(3)),
          });
        });
        // Departures board: characters flip into place
        const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·";
        gsap.utils.toArray<HTMLElement>(".board").forEach((board) => {
          const cells = Array.from(board.querySelectorAll<HTMLElement>("[data-flap]"));
          const finals = cells.map((c) => c.textContent ?? "");
          ScrollTrigger.create({
            trigger: board,
            start: "top 80%",
            once: true,
            onEnter: () => {
              cells.forEach((cell, i) => {
                const target = finals[i];
                const state = { t: 0 };
                gsap.to(state, {
                  t: 1,
                  duration: 0.9 + (i % 4) * 0.12,
                  delay: Math.floor(i / 3) * 0.08,
                  ease: "power2.out",
                  onUpdate: () => {
                    const settled = Math.floor(state.t * target.length);
                    let out = target.slice(0, settled);
                    for (let k = settled; k < target.length; k++) {
                      out += target[k] === " " ? " " : GLYPHS[(Math.random() * GLYPHS.length) | 0];
                    }
                    cell.textContent = out;
                  },
                  onComplete: () => {
                    cell.textContent = target;
                  },
                });
              });
            },
          });
        });
      });
    };
    const stopReveals = () => {
      reveals?.revert();
      reveals = null;
    };

    startLenis();
    startReveals();

    // Quick Read switches the film off (and back on).
    const mo = new MutationObserver(() => {
      if (root.getAttribute("data-mode") === "quick") {
        stopLenis();
        stopReveals();
      } else {
        startLenis();
        startReveals();
      }
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });
    mo.observe(root, { attributes: true, attributeFilter: ["data-mode"] });

    // Layout can shift once fonts load
    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      mo.disconnect();
      triggers.forEach((t) => t.kill());
      stopReveals();
      stopLenis();
    };
  }, []);

  return null;
}

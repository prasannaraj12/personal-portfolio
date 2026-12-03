"use client";

import { useEffect } from "react";

/**
 * Marks <html data-scrolled> once the page leaves the very top, so the header
 * can sit transparently over the hero and turn into a solid glass bar over
 * reading content. Passive listener + rAF: one attribute write per frame at most.
 */
export function HeaderScrollState() {
  useEffect(() => {
    const root = document.documentElement;
    let raf = 0;
    const update = () => {
      raf = 0;
      const scrolled = window.scrollY > 24;
      if ((root.getAttribute("data-scrolled") === "true") !== scrolled) {
        root.setAttribute("data-scrolled", scrolled ? "true" : "false");
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);
  return null;
}

"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { worldState } from "@/components/world/state";

/**
 * Drives the Signal District stage: which dossier is in view, the index
 * highlight, and the camera's dolly between projects (worldState.projectStop).
 */
export function ProjectStage({ count }: { count: number }) {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const root = document.documentElement;
    const section = document.getElementById("projects");
    if (!section) return;
    root.setAttribute("data-stage", "on");

    const dossiers = Array.from(section.querySelectorAll<HTMLElement>(".dossier"));
    const links = Array.from(section.querySelectorAll<HTMLElement>(".project-index a"));
    let active = -1;
    const setActive = (i: number) => {
      if (i === active) return;
      active = i;
      dossiers.forEach((d, k) => d.setAttribute("data-active", k === i ? "true" : "false"));
      links.forEach((a, k) => {
        a.setAttribute("data-active", k === i ? "true" : "false");
        if (k === i) a.setAttribute("aria-current", "true");
        else a.removeAttribute("aria-current");
      });
    };

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        const stop = self.progress * (count - 1);
        worldState.projectStop = stop;
        setActive(Math.round(stop));
      },
    });
    setActive(0);

    return () => {
      trigger.kill();
      root.removeAttribute("data-stage");
    };
  }, [count]);

  return null;
}

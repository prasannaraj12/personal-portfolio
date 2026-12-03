"use client";

import { useEffect, useState } from "react";

export const MODE_KEY = "pr-experience:mode";

/** Apply/remember Quick Read: the same content, no film — for recruiters, print and slow connections. */
export function setQuickRead(on: boolean) {
  const root = document.documentElement;
  if (on) root.setAttribute("data-mode", "quick");
  else root.removeAttribute("data-mode");
  try {
    localStorage.setItem(MODE_KEY, on ? "quick" : "cinema");
  } catch {}
}

export function QuickReadToggle({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setOn(root.getAttribute("data-mode") === "quick");
    sync();
    const mo = new MutationObserver(sync);
    mo.observe(root, { attributes: true, attributeFilter: ["data-mode"] });
    return () => mo.disconnect();
  }, []);
  return (
    <button type="button" aria-pressed={on} title={on ? "Quick Read is on — switch back to the cinematic version" : "Switch to Quick Read: the plain, fast version"} className={`quick-toggle ${className}`} onClick={() => setQuickRead(!on)}>
      <span aria-hidden className="qt-dot" />
      Quick Read
    </button>
  );
}

"use client";

import { useState } from "react";

/** Copies the email address; announces the result to screen readers. */
export function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  return (
    <button
      type="button"
      className="btn btn-ink-outline btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(email);
          setState("done");
        } catch {
          setState("fail");
        }
        window.setTimeout(() => setState("idle"), 2200);
      }}
    >
      <span aria-live="polite">{state === "done" ? "Copied" : state === "fail" ? "Copy failed" : "Copy"}</span>
    </button>
  );
}

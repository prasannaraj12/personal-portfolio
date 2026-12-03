"use client";

import { BriefcaseBusiness } from "lucide-react";

/** Opens the Recruiter Fast-Track briefing from anywhere on the page. */
export function OpenRecruiterButton({ className = "" }: { className?: string }) {
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      className={className}
      onClick={() => window.dispatchEvent(new CustomEvent("recruiter:open"))}
    >
      <BriefcaseBusiness aria-hidden className="size-4" />
      <span>Recruiter Fast-Track</span>
    </button>
  );
}

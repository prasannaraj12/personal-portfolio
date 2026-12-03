"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { BriefcaseBusiness, X } from "lucide-react";
import { buttonStyles, type ButtonVariant } from "../ui/Button";

interface RecruiterFastTrackProps {
  /** Server-rendered dialog heading block (must contain #recruiter-title). */
  heading: ReactNode;
  /** Server-rendered scrollable content. */
  children: ReactNode;
  /** Server-rendered actions, pinned to the bottom so they are always reachable. */
  actions: ReactNode;
  variant?: ButtonVariant;
  label?: string;
}

/**
 * Trigger + native modal <dialog>: focus trap, Esc-to-close and inert page come
 * from the platform. Layout: fixed head · internally scrolling body · pinned actions.
 */
export function RecruiterFastTrack({ heading, children, actions, variant = "secondary", label = "Recruiter Fast-Track" }: RecruiterFastTrackProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Other parts of the page (About, menus) open the same briefing with a
  // window "recruiter:open" event, so the fast-track is reachable from anywhere.
  useEffect(() => {
    const open = () => {
      const d = dialogRef.current;
      if (d && !d.open) d.showModal();
    };
    window.addEventListener("recruiter:open", open);
    return () => window.removeEventListener("recruiter:open", open);
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className={buttonStyles({ variant, size: "lg" })}
      >
        <BriefcaseBusiness aria-hidden className="size-4" />
        <span>{label}</span>
      </button>

      <dialog
        ref={dialogRef}
        className="cine-dialog"
        aria-labelledby="recruiter-title"
        onClick={(event) => {
          // A click on the ::backdrop targets the dialog element itself.
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onKeyDown={(event) => {
          // Keep Tab / Shift+Tab cycling inside the dialog in every browser.
          if (event.key !== "Tab") return;
          const focusables = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
          );
          if (focusables.length === 0) return;
          const first = focusables[0];
          const last = focusables[focusables.length - 1];
          if (event.shiftKey && document.activeElement === first) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && document.activeElement === last) {
            event.preventDefault();
            first.focus();
          }
        }}
      >
        <div className="cine-dialog-head">
          {heading}
          <form method="dialog" className="absolute right-4 top-4 sm:right-6 sm:top-6">
            <button
              type="submit"
              aria-label="Close recruiter briefing"
              className="grid size-10 place-items-center rounded-full border border-ivory/15 text-ivory/70 transition-colors hover:border-ivory/40 hover:text-ivory"
            >
              <X aria-hidden className="size-4" />
            </button>
          </form>
        </div>
        <div className="cine-dialog-body" tabIndex={0} role="region" aria-label="Recruiter briefing details">
          {children}
        </div>
        <div className="cine-dialog-foot">{actions}</div>
      </dialog>
    </>
  );
}

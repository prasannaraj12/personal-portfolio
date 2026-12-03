/**
 * Cinematic intro lifecycle — server-safe, no React.
 *
 * The intro is static, server-rendered markup animated purely by CSS. This boot
 * script is inlined in <head> and runs synchronously before first paint, so the
 * intro never waits for (or depends on) React hydration. It sets
 * <html data-intro="...">, which CSS reads:
 *
 *   playing — first visit: overlay visible, page scroll locked, hero reveal paused
 *   done    — finished or skipped: overlay fades out, hero reveals
 *   seen    — returning visitor: overlay hidden from first paint
 *   (none)  — JavaScript disabled: overlay hidden, hero shown
 *
 * Guarantees it cannot get stuck: a completion timer starts immediately, and a
 * CSS failsafe (see .intro-overlay in globals.css) hides the overlay regardless.
 */

export const INTRO_STORAGE_KEY = "pr-experience:intro-seen:v1";
export const INTRO_FULL_MS = 5800;
export const INTRO_REDUCED_MS = 1800;

/** Serialised into the page via Function.prototype.toString — must be self-contained (no imports/closures). */
function introBoot(key: string, fullMs: number, reducedMs: number) {
  const root = document.documentElement;
  let state = "playing";
  // Quick Read (remembered, or ?mode=quick in a shared link) skips the film entirely.
  try {
    const m = /[?&]mode=(quick|cinema)\b/.exec(location.search);
    if (m) localStorage.setItem("pr-experience:mode", m[1]);
    if (localStorage.getItem("pr-experience:mode") === "quick") root.setAttribute("data-mode", "quick");
  } catch {}
  try {
    if (/[?&]intro=replay\b/.test(location.search)) localStorage.removeItem(key);
    else if (localStorage.getItem(key) === "1" || root.getAttribute("data-mode") === "quick") state = "seen";
  } catch {
    // Storage blocked (privacy mode): play the intro, it just won't be remembered.
  }
  root.setAttribute("data-intro", state);
  if (state !== "playing") return;

  let finished = false;
  function finish() {
    if (finished) return;
    finished = true;
    try {
      localStorage.setItem(key, "1");
    } catch {}
    root.setAttribute("data-intro", "done");
    document.removeEventListener("keydown", onKey, true);
    document.removeEventListener("click", onClick, true);
  }
  function onKey(event: KeyboardEvent) {
    if (event.key === "Escape" || event.key === "Esc") {
      event.preventDefault();
      finish();
    }
  }
  function onClick(event: MouseEvent) {
    const target = event.target as Element | null;
    if (target && target.closest && target.closest("[data-intro-skip]")) finish();
  }

  let reduced = false;
  try {
    reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {}

  document.addEventListener("keydown", onKey, true);
  document.addEventListener("click", onClick, true);
  window.setTimeout(finish, reduced ? reducedMs : fullMs);
  // Expose for tooling / future UI ("replay intro" etc.).
  (window as unknown as { __prIntroFinish?: () => void }).__prIntroFinish = finish;
}

export const introBootScript = `(${introBoot.toString()})(${JSON.stringify(INTRO_STORAGE_KEY)},${INTRO_FULL_MS},${INTRO_REDUCED_MS});`;

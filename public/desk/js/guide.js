// A short tour given by the robot. It lights up one object at a time and never changes the desk itself.
import { face } from './demos.js';

const STEPS = [
  { say: "Hi, I'm Unit PR-12. This desk is Prasanna's portfolio, and almost everything on it opens. Want a quick tour?", next: 'Show me around', skip: "I'll explore myself" },
  { say: 'Drag anywhere on the desk to look around it.', demo: true },
  { on: 'laptop', say: 'Click the laptop, here on the stickers. It opens seven projects you can play with.', tag: 'Projects' },
  { on: 'folder', say: 'Click the yellow folder for work experience, hackathons and certificates.', tag: 'Experience' },
  { on: 'badge', say: 'Click the ID card to see it up close. Click it again to flip it.', tag: 'ID card' },
  { on: 'phone', say: 'Click the phone for GitHub, LinkedIn, email and the résumé.', tag: 'Contact' },
  { on: 'tools', say: "This list is what Prasanna works with. Click it to read it.", tag: 'Skills' },
  { all: true, say: "That's everything. In a hurry? Quick read has it all as text. Press Guide to see this again.", next: 'Got it' },
];
const KEY = 'pr12-guide-seen', REAL = STEPS.length - 2;

export function createGuide({ rect, go, mode, nudge, invalidate, found }) {
  const el = document.createElement('div'); el.id = 'guide'; el.hidden = true;
  el.innerHTML = `<button class="ring" hidden></button><div class="tags"></div><section class="card" role="dialog" aria-label="Guide"><div class="who">${face()}</div><div><p aria-live="polite"></p><div class="row"><button class="nx"></button><button class="bk">Back</button><button class="sk"></button><span></span></div></div></section>`;
  document.querySelector('main').append(el);
  const $ = (s) => el.querySelector(s), ring = $('.ring'), tags = $('.tags'), btn = document.querySelector('#help'); let at = -1, touch = matchMedia('(pointer:coarse)').matches;
  const words = (t) => (touch ? t.replace(/Click/g, 'Tap') : t);
  const seen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* private window */ } };
  STEPS.filter((s) => s.on).forEach((s) => { const b = document.createElement('button'); b.textContent = s.tag; b.dataset.on = s.on; b.onclick = () => go(s.on); tags.append(b); });

  function show(i) {
    at = i; const s = STEPS[i]; el.hidden = !s; if (s) document.querySelector('#hint').classList.add('off'); if (!s) { count(); invalidate(); return; }
    $('p').textContent = words(s.say); $('.nx').textContent = s.next || 'Next'; $('.sk').textContent = s.skip || 'Skip tour'; $('.sk').hidden = !!s.all; $('.bk').hidden = i < 2 || !!s.all; $('.row span').textContent = i && !s.all ? `${i} of ${REAL}` : '';
    ring.hidden = !s.on; if (s.on) ring.setAttribute('aria-label', s.tag); tags.hidden = !s.all; nudge(!!s.demo); place(); invalidate();
  }
  const close = () => { seen(); nudge(false); show(-1); };
  $('.nx').onclick = () => (at === STEPS.length - 1 ? close() : show(at + 1)); $('.bk').onclick = () => show(at - 1); $('.sk').onclick = close; ring.onclick = () => go(STEPS[at].on);

  // follow the objects as the camera moves
  function place() {
    if (at < 0) return; const away = mode() !== 'home'; el.hidden = away; if (away) return; const s = STEPS[at];
    if (s.on) { const r = rect(s.on), p = 8, x = Math.max(6, r[0] - p), y = Math.max(6, r[1] - p); Object.assign(ring.style, { left: x + 'px', top: y + 'px', width: Math.min(innerWidth - 6, r[2] + p) - x + 'px', height: Math.min(innerHeight - 6, r[3] + p) - y + 'px' }); }
    if (s.all) for (const b of tags.children) { const r = rect(b.dataset.on), w = b.offsetWidth / 2 + 6; b.style.left = Math.min(innerWidth - w, Math.max(w, (r[0] + r[2]) / 2)) + 'px'; b.style.top = Math.min(innerHeight - 150, b.dataset.on === 'tools' ? Math.max(24, r[1] + 16) : (Math.max(0, r[1]) + r[3]) / 2) + 'px'; }
  }
  const total = STEPS.filter((s) => s.on).length, count = () => { btn.innerHTML = `Guide <small>${found.size}/${total}</small>`; btn.setAttribute('aria-label', `Guide. ${found.size} of ${total} things opened.`); };
  btn.onclick = () => (at >= 0 ? close() : show(1)); count();
  let was = 'home';
  return {
    place, close, active: () => at >= 0 && mode() === 'home',
    // opening something for real counts as doing the step
    moved(m) { if (STEPS.some((s) => s.on === m)) found.add(m); if (m === 'home') { const s = STEPS[at]; if (s?.on === was) show(at + 1); else if (s && !s.on && was !== 'home') close(); } was = m; count(); place(); },
    welcome() { let old = false; try { old = !!localStorage.getItem(KEY); } catch (e) { /* private window */ } if (old) return false; show(0); return true; },
  };
}

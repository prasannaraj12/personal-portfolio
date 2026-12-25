// The laptop screen: a small browser with one tab per project. Plain DOM, so text stays sharp and links are real links.
import { PROJECTS } from './content.js';
import { DEMOS } from './demos.js';

const LOGO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="4" fill="#f3efe4"/><rect x="5.5" y="9" width="13" height="6" rx="3" fill="#17150f"/><circle cx="9" cy="12" r="1.6" fill="#ffc61a"/><circle cx="15" cy="12" r="1.6" fill="#ffc61a"/><path d="M13 6V3.5l2-1" stroke="#f3efe4" stroke-width="1.5" fill="none"/></svg>';

export function buildLaptop() {
  const os = document.createElement('section');
  os.className = 'os'; os.setAttribute('aria-label', 'Projects on the laptop');
  os.innerHTML = `
  <div class="tabs" role="tablist">${PROJECTS.map((p, i) => `<button role="tab" id="tab-${p.id}" aria-controls="pg-${p.id}" aria-selected="${!i}" tabindex="${i ? -1 : 0}" data-i="${i}"><i class="dot ${p.id}"></i>${p.tab}</button>`).join('')}</div>
  <div class="bar"><span class="url"></span><span class="rec"><i></i>monitored</span></div>
  <div class="pages">${PROJECTS.map((p, i) => `
    <article class="pg ${p.id}" id="pg-${p.id}" role="tabpanel" aria-labelledby="tab-${p.id}" tabindex="0" ${i ? 'hidden' : ''}>
      <div class="play"><header><div><h2>${p.title.join(' ')}</h2><p>${p.play}</p></div><nav>${p.code ? `<a class="btn" href="${p.code}" target="_blank" rel="noopener">See the code</a>` : ''}<button class="btn ghost how">How I built it</button></nav></header><div class="demo"></div></div>
      <div class="more"><dl>${p.stats.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl><p><b>The problem.</b> ${p.why}</p><p><b>What I built.</b> ${p.how}</p>
        <ol>${p.flow.map((f) => `<li>${f}</li>`).join('')}</ol>
        <p class="made">Made with ${p.made}.${p.note ? ' ' + p.note : ''}</p><p class="made small">The game above is a small demo with made-up data that runs in your browser. It shows the idea, not the full system.</p></div>
    </article>`).join('')}</div>
  <div class="task"><span class="start">PR-OS</span><span class="mon">${LOGO}<span role="status">Pick a tab. Everything in here can be played with.</span></span><time></time></div>
  <div class="boot"><pre></pre></div>`;
  const tabs = [...os.querySelectorAll('[role=tab]')], pages = [...os.querySelectorAll('.pg')], url = os.querySelector('.url'), voice = os.querySelector('.mon > span');
  const say = (t) => { voice.textContent = t; voice.parentNode.classList.remove('hop'); void voice.offsetWidth; voice.parentNode.classList.add('hop'); };
  const demos = PROJECTS.map((p, i) => DEMOS[p.id](pages[i].querySelector('.demo'), say)), started = new Set(); let shown = 0, awake = false;
  const start = (i) => { if (awake && !started.has(i)) { started.add(i); demos[i].start?.(); } };
  pages.forEach((g) => { g.querySelector('.how').onclick = () => g.scrollTo({ top: g.querySelector('.more').offsetTop, behavior: 'smooth' }); });
  const open = (i, focus) => { tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; pages[k].hidden = k !== i; }); url.textContent = PROJECTS[i].url; pages[i].scrollTop = 0; shown = i; if (awake) say(PROJECTS[i].hello); start(i); tabs[i].scrollIntoView({ block: 'nearest', inline: 'nearest' }); if (focus) tabs[i].focus({ preventScroll: true }); };
  os.querySelector('.tabs').addEventListener('click', (e) => { const t = e.target.closest('[role=tab]'); if (t) open(+t.dataset.i); });
  os.querySelector('.tabs').addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const i = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'); open((i + d + tabs.length) % tabs.length, true); e.preventDefault(); } });
  open(0);
  const clock = () => { os.querySelector('time').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  clock(); setInterval(clock, 20000);
  const pre = os.querySelector('.boot pre'), boot = os.querySelector('.boot');
  const LINES = ['PR-12 waking up', 'caffeine .......... found', 'motivation ........ found', 'sleep ............. not found, continuing', 'visitor ........... detected. hello.'];
  let timer;
  os.boot = (fast) => { clearInterval(timer); boot.hidden = false; boot.classList.remove('off'); pre.textContent = ''; let n = 0; const ready = () => { boot.hidden = true; awake = true; start(shown); }; if (fast) { ready(); return; } timer = setInterval(() => { if (n < LINES.length) pre.textContent += LINES[n++] + '\n'; else { clearInterval(timer); boot.classList.add('off'); setTimeout(ready, 260); } }, 150); };
  return os;
}

import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/addons/renderers/CSS3DRenderer.js';
import gsap from 'gsap';
import { buildDesk, LAP } from './desk.js';
import { buildLaptop } from './laptop-ui.js';
import { PHONE } from './papers.js';
import * as C from './content.js';
import { antigravity } from './logos.js';
import { createGuide } from './guide.js';

const $ = (s) => document.querySelector(s), V = (x, y, z) => new THREE.Vector3(x, y, z);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FOV = 28, TAN = Math.tan(FOV * Math.PI / 360), small = Math.min(innerWidth, innerHeight) < 600;
const HAND = ['Covered By Your Grace', 'Nanum Pen Script', 'Saira Stencil One', 'Archivo Black', 'Bangers', 'VT323', 'Space Mono', 'Instrument Sans', 'Instrument Serif', 'DM Serif Display'];

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// the cola in the loading can follows real progress: fonts, then each object on the desk
const cola = $('.cola'), MSG = [[0, 'Opening a cold one'], [0.3, 'Refuelling unit PR-12'], [0.42, 'Applying stickers'], [0.66, 'Filing the paperwork'], [0.85, 'Adding ice'], [1, 'Fully caffeinated']]; let pct = 0;
function pour(v) { if (v <= pct) return; pct = v; cola.classList.add('go'); cola.style.transform = `translateY(${(1 - v) * 100}%)`; $('#loadpct').textContent = Math.round(v * 100) + '%'; const m = MSG.filter((x) => v >= x[0]).pop()[1]; if ($('#loadmsg').textContent !== m) $('#loadmsg').textContent = m; }
let got = 0; const fonts = [...HAND.map((f) => `40px "${f}"`), '700 40px "Space Mono"', '700 40px "Instrument Sans"'];
await Promise.race([Promise.all(fonts.map((f) => document.fonts.load(f).catch(() => {}).then(() => pour(0.1 + 0.25 * ++got / fonts.length)))), wait(6000)]);
await antigravity.decode().catch(() => {}); pour(0.36); await wait(20);

// ---------- renderer ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#load').remove(); showText(true); throw e; }
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.12;
$('#stage').append(renderer.domElement); renderer.domElement.setAttribute('aria-hidden', 'true');
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 60), D = await buildDesk(scene, renderer, small, (v) => { pour(0.36 + v * 0.56); return wait(16); });
const css = new CSS3DRenderer(); $('#css3d').append(css.domElement); const cssScene = new THREE.Scene();
const os = buildLaptop(), osHolder = document.createElement('div'); osHolder.append(os); const osObj = new CSS3DObject(osHolder); osObj.matrixAutoUpdate = false; cssScene.add(osObj);
const osScale = new THREE.Matrix4().makeScale(LAP.sw / 1200, LAP.sw / 1200, LAP.sw / 1200); osHolder.style.visibility = 'hidden';

// ---------- state ----------
const S = { mode: 'home', az: 0, pol: 0.16, taz: 0, tpol: 0.16, spread: 0, tspread: 0, focus: null, flipped: false, flip: 0, lid: 0, flap: 0, phone: 0, hover: null, fly: 1 };
let W = 1, H = 1, tall = false, dirty = 3, moved = true;
const inv = () => { dirty = Math.max(dirty, 2); };
const LID_Y = 0.21, paperNames = ['experience', 'hackathons', 'school', 'more', 'personal'];
const q = (rx, ry, rz = 0) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));

// where things rest: x, y, z, turn
const LAYOUT = {
  wide: { laptop: [-0.25, 0, 0, 0.06], folder: [-0.64, LID_Y, 0.15, -0.03], badge: [-1.93, 0.315, 0.7, 0.49], charm: [-0.62, -0.14, -0.9], bag: [-2.78, 0, -0.08, -0.05], drink: [1.98, 0, -0.66, 0], tools: [2.4, 0.02, 0.84, -0.1], phone: [2.44, 0.03, 0.76, -0.09] },
  tall: { laptop: [0, 0, 0.1, 0.05], folder: [-0.36, LID_Y, 0.24, -0.03], badge: [-0.95, 0.315, 1.42, 0.3], charm: [0.35, -0.3, 1.62], bag: [-0.95, 0, -2.55, 0.08], drink: [0.35, 0, -1.95, 0], tools: [1.05, 0.02, 2.72, -0.1], phone: [1.08, 0.03, 2.86, -0.07] },
};
const IN_FOLDER = { experience: [-0.7, 0.03, -0.09, 0.02], hackathons: [0.0, 0.041, -0.13, -0.02], school: [0.66, 0.052, -0.07, 0.03], more: [0.1, 0.02, 0.22, 0], personal: [0, 0.062, 0.32, 0] };
const FAN = {
  wide: [{ experience: [-1.42, 0.32, 0.34, 0.06], hackathons: [-0.4, 0.3, -0.62, 0.02], school: [1.4, 0.33, 0.36, -0.07], more: [0.2, 0.31, 0.86, 0.03], personal: [0, 0.46, -0.04, -0.03] }, { experience: [-2.0, 0.36, 0.52, 0.03], hackathons: [-0.67, 0.36, 0.55, -0.02], school: [0.67, 0.36, 0.52, 0.02], more: [2.0, 0.36, 0.5, -0.03], personal: [0, 0.4, -1.1, -0.01] }],
  tall: [{ experience: [-0.62, 0.32, -1.1, 0.06], hackathons: [0.62, 0.34, -1.02, -0.05], school: [-0.6, 0.33, 1.2, -0.05], more: [0.62, 0.35, 1.26, 0.05], personal: [0, 0.48, 0.05, -0.03] }, { experience: [-0.64, 0.36, -0.52, 0.02], hackathons: [0.64, 0.36, -0.5, -0.02], school: [-0.64, 0.36, 1.27, -0.02], more: [0.64, 0.36, 1.2, 0.02], personal: [0, 0.4, -2.16, 0.01] }],
};

// ---------- camera ----------
const dist = (w, h) => Math.max(h, w / (W / H)) / (2 * TAN);
function view(mode) {
  if (mode === 'laptop') {
    const a = -1.885, c = new THREE.Matrix4().compose(D.laptop.position, D.laptop.quaternion, V(1, 1, 1)), h = new THREE.Matrix4().compose(D.lid.position, q(a, 0), V(1, 1, 1));
    const m = c.multiply(h).multiply(new THREE.Matrix4().compose(D.screen.position, q(Math.PI / 2, 0), V(1, 1, 1))), at = V(0, 0, 0).applyMatrix4(m), n = V(0, 0, 1).transformDirection(m);
    const d = dist(LAP.sw * 1.08, LAP.sh * 1.25); return { pos: at.clone().addScaledVector(n, d).add(V(0, 0.12, 0)), at: at.add(V(0, -0.16, 0)), up: V(0, 1, 0) };
  }
  if (mode === 'badge') {
    const l = pose('badge'), up = V(0, 0, -1).applyQuaternion(l.q), at = l.p.clone().add(V(0, 0.03, 0)).addScaledVector(up, 0.12); return { pos: at.clone().add(V(0, dist(1.55, 1.85), 0)), at, up };
  }
  if (mode === 'lid') { const l = LAYOUT[tall ? 'tall' : 'wide'].laptop, at = V(l[0], 0.2, l[2]), r = l[3]; return { pos: at.clone().add(V(0, dist(3.95, 2.72), 0)), at, up: V(-Math.sin(r), 0, -Math.cos(r)) }; }
  if (mode === 'folder') {
    const s = S.spread, t = tall ? V(0, 0.3, 0.05 - 0.5 * s) : V(0, 0.3, 0.12 - 0.35 * s), d = tall ? dist(2.75, 4.2 + s * 0.95) : dist(4.6 + s * 0.85, 2.75 + s * 0.65); return { pos: t.clone().add(V(0, d, d * 0.03)), at: t, up: V(0, 1, -0.4).normalize() };
  }
  const t = tall ? V(0, 0, 0.25) : V(0, 0.05, 0), d = tall ? dist(3.95, 6.6) : dist(6.5, 3.22), free = mode === 'home', p = free ? S.pol : 0.16, z = free ? S.az : 0;
  return { pos: V(Math.sin(p) * Math.sin(z), Math.cos(p), Math.sin(p) * Math.cos(z)).multiplyScalar(d + (free ? Math.max(0, p - 0.3) * 1.2 : 0)).add(t), at: t, up: V(0, 1, 0) };
}
const cam = { pos: V(0, 9, 2), at: V(0, 0, 0), up: V(0, 1, 0) }, from = { pos: V(0, 0, 0), at: V(0, 0, 0), up: V(0, 1, 0) };
function fly(dur = 1.35, delay = 0) { for (const k in from) from[k].copy(cam[k]); S.fly = 0; gsap.killTweensOf(S, 'fly'); gsap.to(S, { fly: 1, duration: calm ? 0.01 : dur, delay: calm ? 0 : delay, ease: 'power3.inOut', onUpdate: inv }); }

// ---------- poses ----------
const facing = (size, fill) => { // hold an object up to the camera
  const v = view(S.mode), f = v.at.clone().sub(v.pos).normalize(), r = f.clone().cross(v.up).normalize(), u = r.clone().cross(f), d = dist(size[0] / Math.min(0.94, fill + 0.1), size[1] / fill);
  return { p: v.pos.clone().addScaledVector(f, d), q: new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(r, f.clone().negate(), u.clone().negate())) };
};
function pose(n) {
  const L = LAYOUT[tall ? 'tall' : 'wide'], m = S.mode, at = (a) => ({ p: V(a[0], a[1], a[2]), q: q(0, a[3] || 0) });
  if (IN_FOLDER[n]) {
    if (m === 'folder') { if (S.focus === n) return facing(D.papers[n].userData.size, 0.9); const [a, b] = FAN[tall ? 'tall' : 'wide'], s = S.spread, i = a[n].map((v, k) => v + (b[n][k] - v) * s); return at(i); }
    const f = IN_FOLDER[n], o = V(f[0], f[1], f[2]).applyQuaternion(D.folder.quaternion).add(D.folder.position); return { p: o, q: D.folder.quaternion.clone().multiply(q(0, f[3])), stick: true };
  }
  const r = at(L[n]);
  if (n === 'phone') { if (m === 'phone') return facing([0.78, 1.62], tall ? 0.86 : 0.93); if (m === 'tools') r.p.x += tall ? 1.6 : 1.1; }
  if (n === 'tools' && m === 'tools') return facing([1.06, 2.12], 0.94);
  if (n === 'folder' && (m === 'laptop' || m === 'lid' || S.lid > 0.03)) return { p: V(L.laptop[0], 0.02, L.laptop[2] - 3.5), q: q(0, 0.05) };
  if (n === 'badge') { if (m === 'laptop' || m === 'lid' || S.lid > 0.03) r.p.x -= 2.7; else if (m === 'folder') { r.p.x -= tall ? 2.4 : 1.55; r.p.y = 0.33; } }
  if (n === 'drink' && m === 'folder') r.p.x += 0.9;
  if (S.hover === n && m === 'home' && (n === 'folder' || n === 'phone' || n === 'badge')) r.p.y += 0.045;
  return r;
}
const props = ['folder', 'badge', 'drink', 'tools', 'phone', ...paperNames].map((n) => ({ n, o: D.papers[n] || D[n], at: V(0, 0, 0), stuck: true }));
const damp = (a, b, k, dt) => { const v = b + (a - b) * Math.exp(-k * dt); return Math.abs(v - b) < 1e-4 ? b : v; };

function step(dt) {
  let act = false; const go = (k, to, r) => { if (S[k] !== to) { S[k] = calm ? to : damp(S[k], to, r, dt); act = true; } };
  go('az', S.taz, 9); go('pol', S.tpol, 9); go('spread', S.tspread, 7); go('flip', S.flipped ? Math.PI : 0, 6.5);
  go('flap', S.mode === 'folder' ? 1 : 0, S.mode === 'folder' ? 5 : 7);
  go('phone', S.mode === 'phone' || (S.mode === 'home' && S.hover === 'phone') ? 1 : 0, 8);
  D.flap.rotation.x = S.flap * 3.06; D.lid.rotation.x = -S.lid * 1.885;
  D.card.rotation.z = S.flip; D.card.position.y = 0.03 + Math.sin(S.flip) * 0.68;
  D.phoneMat.color.setScalar(S.phone); D.phoneGlass.opacity = 0.12 - S.phone * 0.1;
  for (const x of props) {
    const t = pose(x.n), o = x.o, dx = Math.hypot(t.p.x - o.position.x, t.p.z - o.position.z), dy = t.p.y - o.position.y;
    if (t.stick && x.stuck) { if (o.position.distanceTo(t.p) > 1e-5) act = true; o.position.copy(t.p); o.quaternion.copy(t.q); continue; }
    if (dx + Math.abs(dy) < 6e-4 && o.quaternion.angleTo(t.q) < 1e-3) { o.position.copy(t.p); o.quaternion.copy(t.q); x.stuck = !!t.stick; continue; }
    act = true; x.stuck = false; const k = calm ? 1 : 1 - Math.exp(-(t.stick ? 9 : 5.6) * dt);
    const hop = (x.n === 'folder') ? Math.min(1.5, dx * 0.55) : 0; // clear the laptop on the way
    o.position.x += (t.p.x - o.position.x) * k; o.position.z += (t.p.z - o.position.z) * k; o.position.y += (t.p.y + hop - o.position.y) * Math.min(1, k * (hop ? 1.8 : 1)); o.quaternion.slerp(t.q, k);
  }
  D.phoneContact.visible = S.mode !== 'phone';
  if (act) { moved = true; inv(); }
  const v = view(S.mode), k = S.fly;
  if (k >= 1) { cam.pos.copy(v.pos); cam.at.copy(v.at); cam.up.copy(v.up); } else { cam.pos.lerpVectors(from.pos, v.pos, k); cam.at.lerpVectors(from.at, v.at, k); cam.up.lerpVectors(from.up, v.up, k).normalize(); }
  camera.position.copy(cam.pos); camera.up.copy(cam.up); camera.lookAt(cam.at); camera.updateMatrixWorld();
}
function draw() {
  if (moved) { renderer.shadowMap.needsUpdate = true; moved = false; }
  renderer.render(scene, camera);
  if (S.mode === 'laptop' || osHolder.style.visibility !== 'hidden') { D.screen.updateWorldMatrix(true, false); osObj.matrix.copy(D.screen.matrixWorld).multiply(osScale); osObj.matrixWorldNeedsUpdate = true; css.render(cssScene, camera); }
  placeHot(); guide?.place();
}

let guide = null;
// ---------- real links laid over painted ones ----------
const hot = $('#hot'); let hotKey = '';
const zones = () => {
  if (S.fly < 0.98) return [];
  if (S.mode === 'phone') return ['github', 'linkedin', 'mail', 'resume'].map((k, i) => ({ o: D.phone, w: 0.725, h: 1.565, y: 0.08, r: [PHONE.x / PHONE.w, (PHONE.top + i * (PHONE.row + PHONE.gap)) / PHONE.h, 1 - 2 * PHONE.x / PHONE.w, PHONE.row / PHONE.h], label: ['GitHub', 'LinkedIn', 'Email ' + C.LINKS.email, 'Résumé'][i], href: [C.LINKS.github, C.LINKS.linkedin, 'mailto:' + C.LINKS.email, C.LINKS.resume][i] }));
  if (S.mode === 'folder' && (!S.focus || S.focus === 'personal')) return [['Résumé', 150, 340, C.LINKS.resume], ['Email ' + C.LINKS.email, 545, 380, 'mailto:' + C.LINKS.email], ['Pick up my phone', 978, 560, null]].map(([label, x, w, href]) => ({ o: D.papers.personal, w: 2.4, h: 1.4087, y: 0, r: [x / 1840, 900 / 1080, w / 1840, 104 / 1080], label, href, act: () => go('phone') }));
  if (S.mode === 'badge') return [{ o: D.card, w: 1.3, h: 1.02, y: 0, r: [0, 0, 1, 1], label: 'Flip the card', act: () => { S.flipped = !S.flipped; inv(); hint(S.flipped ? 'Click to flip it back' : 'Click the card to flip it'); } }];
  return [];
};
function placeHot() {
  const z = zones(), key = z.map((a) => a.label).join();
  if (key !== hotKey) { hotKey = key; hot.replaceChildren(...z.map((a) => { const e = document.createElement(a.href ? 'a' : 'button'); e.textContent = a.label; if (a.href) { e.href = a.href; e.target = '_blank'; e.rel = 'noopener'; } else e.onclick = a.act; return e; })); }
  z.forEach((a, i) => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; a.o.updateWorldMatrix(true, false);
    for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const p = V((a.r[0] + a.r[2] * u - 0.5) * a.w, a.y, (a.r[1] + a.r[3] * v - 0.5) * a.h).applyMatrix4(a.o.matrixWorld).project(camera), x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    Object.assign(hot.children[i].style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
  });
}

// ---------- modes ----------
const hintEl = $('#hint'); let hintTimer;
const touch = matchMedia('(pointer:coarse)').matches;
function hint(t, ms = 5000) { if (guide?.active()) t = ''; if (t && touch) t = t.replace('Scroll to', 'Swipe up to').replace(/Click/g, 'Tap'); clearTimeout(hintTimer); if (!t) { hintEl.classList.add('off'); return; } hintEl.textContent = t; hintEl.classList.remove('off'); if (ms) hintTimer = setTimeout(() => hintEl.classList.add('off'), ms); }
const HINTS = { folder: 'Scroll to spread out the papers. Click one to read it.', badge: 'Click the card to flip it', phone: 'Every notification is a real link', tools: '', laptop: '', lid: 'Click the laptop to open it' };
const narrow = () => W < 760 || W / H < 0.9;
let later = [];
const after = (s, f) => later.push(gsap.delayedCall(calm ? 0 : s, f));
function screenOn(on) {
  if (on) { osHolder.style.visibility = 'visible'; os.boot(calm); if (narrow()) { $('main').append(os); os.classList.add('full'); $('#back').style.zIndex = 4; } inv(); } else { osHolder.style.visibility = 'hidden'; os.classList.remove('full'); if (os.parentNode !== osHolder) osHolder.append(os); css.render(cssScene, camera); }
}
function go(mode) {
  if (mode === S.mode) return;
  later.forEach((c) => c.kill()); later = [];
  const was = S.mode; S.mode = mode; S.hover = null; S.focus = null; S.tspread = 0; S.flipped = false; if (mode !== 'home') { S.taz = Math.round(S.taz / 6.2832) * 6.2832; }
  if (was === 'home') { S.az = S.taz = 0; S.pol = S.tpol = 0.16; }
  if (was === 'folder') S.spread = 0;
  gsap.killTweensOf(S, 'lid');
  if (mode === 'laptop') {
    const w = was === 'lid' ? 0.6 : 0; fly(1.7, 0.8 - w); gsap.to(S, { lid: 1, duration: calm ? 0.01 : 1.25, delay: calm ? 0 : 1 - w, ease: 'power2.inOut', onUpdate: () => { moved = true; inv(); } });
    gsap.to(D.shutter.position, { x: 0.12, duration: 0.3, delay: calm ? 0 : 2.1 - w, onUpdate: () => { moved = true; inv(); }, onComplete: () => { D.led.material.color.set('#ff3a1e'); D.cam.material.color.set('#7fa8e8'); inv(); } });
    after(2.15 - w, () => screenOn(true));
  } else {
    if (was === 'laptop') { screenOn(false); D.shutter.position.x = 0; D.led.material.color.set('#2a1512'); D.cam.material.color.set('#31415c'); }
    if (S.lid > 0) gsap.to(S, { lid: 0, duration: calm ? 0.01 : 0.85, ease: 'power2.inOut', onUpdate: () => { moved = true; inv(); } });
    fly(was === 'laptop' ? 1.5 : 1.25);
  }
  if (mode === 'phone') D.setPhone();
  $('#back').hidden = mode === 'home'; $('#back span').textContent = 'Back to desk'; $('.corner').hidden = mode !== 'home'; hint(HINTS[mode]); $('#stage').style.cursor = 'default'; resetBtn(); guide?.moved(mode); inv();
}
function resetBtn() { if (S.mode !== 'home') return; const off = Math.abs(S.taz) > 0.05 || Math.abs(S.tpol - 0.16) > 0.05; $('#back').hidden = !off; $('#back span').textContent = 'Reset view'; }
function back() { if (S.focus) { S.focus = null; inv(); return; } if (S.mode === 'home') { S.taz = Math.round(S.taz / 6.2832) * 6.2832; S.az -= S.taz; S.taz = 0; S.tpol = 0.16; resetBtn(); inv(); } else go('home'); }
$('#back').onclick = back; addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (!$('#text').hidden) showText(false); else if (guide?.active()) guide.close(); else if (S.mode !== 'home' || S.focus) back(); } });
document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => go(b.dataset.go); });

// ---------- pointer ----------
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); const roots = [['folder', D.folder], ['laptop', D.laptop], ['badge', D.card], ['charm', D.charm], ['phone', D.phone], ['tools', D.tools], ['bag', D.bag], ['drink', D.drink], ...paperNames.map((n) => [n, D.papers[n]])]; for (const [n, o] of roots) o.traverse((c) => { c.userData.hit = n; });
const hitObjs = roots.map((r) => r[1]);
function pick(e) { ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(ptr, camera); const h = ray.intersectObjects(hitObjs, true)[0]; return h ? h.object.userData.hit : null; }
const LABEL = { laptop: 'Open the laptop', folder: 'Open the case file', badge: 'Look at the ID card', phone: 'Pick up the phone', tools: 'Read the installed modules', charm: 'It is looking at you', bag: 'Spare parts. Please do not feed the bolts.', drink: 'Diet cola. Already opened, no refills. Sorry.' };
const el = renderer.domElement; let down = null;
el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, az: S.taz, pol: S.tpol, sp: S.tspread, drag: false }; el.setPointerCapture(e.pointerId); });
el.addEventListener('pointermove', (e) => {
  if (down) {
    const dx = e.clientX - down.x, dy = e.clientY - down.y; if (Math.hypot(dx, dy) > 7) down.drag = true; if (!down.drag) return;
    if (S.mode === 'home') { S.taz = down.az - dx * 0.0052; S.tpol = Math.min(1.32, Math.max(0.05, down.pol - dy * 0.0045)); resetBtn(); hint(''); inv(); }
    else if (S.mode === 'folder' && !S.focus) { S.tspread = Math.min(1, Math.max(0, down.sp - dy / 260)); inv(); }
    return;
  }
  look(e); if (e.pointerType === 'touch') return;
  let h = pick(e); if (S.mode === 'home' && IN_FOLDER[h]) h = 'folder';
  const can = S.mode === 'home' ? !!h : S.mode === 'folder' ? !!IN_FOLDER[h] : S.mode === 'lid' && h === 'laptop';
  el.style.cursor = can ? 'pointer' : S.mode === 'home' ? 'grab' : 'default';
  if (h !== S.hover) { S.hover = h; if (S.mode === 'home' && h) hint(LABEL[h], 0); else if (S.mode === 'home') hint(''); inv(); }
});
el.addEventListener('pointerup', (e) => {
  const d = down; down = null; if (!d || d.drag) return; let h = pick(e);
  if (S.mode === 'folder') { if (S.focus) S.focus = null; else if (IN_FOLDER[h]) { S.focus = h; hint('Click again to put it down'); } inv(); return; }
  if (S.mode === 'phone' || S.mode === 'tools') { if (h !== S.mode) go('home'); return; }
  if (S.mode === 'lid') { go(h === 'laptop' ? 'laptop' : 'home'); return; }
  if (S.mode !== 'home') return; if (IN_FOLDER[h]) h = 'folder';
  if (h === 'drink') { hint(LABEL.drink); gsap.fromTo(D.can.rotation, { z: 0 }, { keyframes: { z: [0, 0.05, -0.04, 0.02, 0] }, duration: 0.6, onUpdate: () => { moved = true; inv(); } }); } else if (h === 'charm') { hint('Hello, visitor. You are being monitored.'); blink(); } else if (h === 'bag') hint(LABEL.bag); else if (h) go(h);
});
addEventListener('wheel', (e) => { if (S.mode === 'folder' && !S.focus) { S.tspread = Math.min(1, Math.max(0, S.tspread + Math.max(-60, Math.min(60, e.deltaY)) / 420)); inv(); } }, { passive: true });
addEventListener('keydown', (e) => { if (S.mode === 'folder' && !S.focus && /ArrowDown|ArrowUp/.test(e.key)) { S.tspread = e.key === 'ArrowDown' ? 1 : 0; inv(); } });

// eyes follow the pointer
const plane = new THREE.Plane(V(0, 1, 0), -0.4), hitP = V(0, 0, 0);
function look(e) { ptr.set(e.clientX / W * 2 - 1, 1 - e.clientY / H * 2); ray.setFromCamera(ptr, camera); if (!ray.ray.intersectPlane(plane, hitP)) return; D.charm.worldToLocal(hitP); hitP.y = 0; const l = Math.min(1, hitP.length()) || 0; hitP.normalize().multiplyScalar(l * 0.045); D.eyes.forEach((o) => { o.position.x = o.userData.x + hitP.x; o.position.z = -0.05 + hitP.z * 0.8; }); inv(); }
addEventListener('pointermove', (e) => { if (e.target !== el) look(e); });
function blink() { gsap.fromTo(D.eyes.map((o) => o.scale), { z: 1 }, { z: 0.1, duration: 0.09, yoyo: true, repeat: 1, onUpdate: inv }); }
if (!calm) setInterval(() => { if (!document.hidden && S.mode === 'home') blink(); }, 4300);

// ---------- plain version ----------
function showText(on) {
  const t = $('#text'); t.hidden = !on; if (!on) { $('#plain').focus(); return; }
  if (!t.firstChild) {
    const L = C.LINKS, a = (h, x) => `<a href="${h}" target="_blank" rel="noopener">${x}</a>`;
    t.innerHTML = `<div class="in"><button class="pill close">Close</button><h2>${C.ME.name}</h2><p><b>${C.ME.role}</b>, ${C.ME.city}</p><p>${C.ME.intro}</p><p class="links">${a(L.resume, 'Résumé')}${a(L.github, 'GitHub')}${a(L.linkedin, 'LinkedIn')}<a href="mailto:${L.email}">${L.email}</a></p>
    <h3>Projects</h3>${C.PROJECTS.map((p) => `<h4>${p.tab}</h4><p>${p.how} ${p.note || ''}</p><p>${p.stats.map((s) => s.join(' ')).join(', ')}.</p><p>Made with ${p.made}. ${p.code ? a(p.code, 'See the code') : ''}</p>`).join('')}${C.MORE_PROJECTS.map((p) => `<h4>${p.name}</h4><p>${p.text}</p>`).join('')}
    <h3>Experience</h3>${C.EXPERIENCE.map((e) => `<h4>${e.role}, ${e.org}</h4><p>${e.when}</p><p>${e.text}</p>`).join('')}
    <h3>Hackathons</h3>${C.HACKATHONS.map((h) => `<p><b>${h.name}</b>, ${h.result}${h.note ? ', ' + h.note : ''}</p>`).join('')}
    <h3>Education and certificates</h3><p><b>${C.SCHOOL.degree}</b>, ${C.SCHOOL.where}, ${C.SCHOOL.when}, ${C.SCHOOL.cgpa}</p>${C.CERTS.map((c) => `<p>${c}</p>`).join('')}
    <h3>Skills</h3>${C.MODULES.map(([k, v]) => `<p><b>${k}</b>: ${v}</p>`).join('')}</div>`;
    t.querySelector('.close').onclick = () => showText(false);
  }
  t.querySelector('.close').focus({ preventScroll: true });
}
$('#plain').onclick = () => showText(true); $('#stickers').onclick = () => go('lid');

// ---------- size, loop ----------
function size() {
  W = innerWidth; H = innerHeight; const t = W / H < 0.85, L = LAYOUT[t ? 'tall' : 'wide']; tall = t;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.75 : 2)); renderer.setSize(W, H); css.setSize(W, H); camera.aspect = W / H; camera.updateProjectionMatrix();
  for (const n of ['laptop', 'bag']) { D[n].position.set(L[n][0], L[n][1], L[n][2]); D[n].rotation.y = L[n][3]; }
  D.charm.position.set(...L.charm); D.ribbonGroup.visible = !t; moved = true; inv();
  const far = view('home').pos.length(); scene.fog.near = far + 2.8; scene.fog.far = far + 14; // haze starts behind the desk, however far back the camera is
}
addEventListener('resize', size); size();
for (const x of props) { const t = pose(x.n); x.o.position.copy(t.p); x.o.quaternion.copy(t.q); } for (const x of props) { const t = pose(x.n); x.o.position.copy(t.p); x.o.quaternion.copy(t.q); }
let hold = false; gsap.ticker.lagSmoothing(200, 33);
gsap.ticker.add((t, ms) => { if (document.hidden) return; step(Math.min(0.05, ms / 1000)); if (dirty > 0 && !hold) { dirty--; draw(); } });
S.fly = 1; step(0.016); pour(0.94); await Promise.race([renderer.compileAsync(scene, camera).catch(() => {}), wait(3000)]); pour(0.97); await wait(20); draw();
// ---------- guide ----------
const SPOT = { laptop: () => [D.laptop, 1.0, -1.1, 1.74, 1.12, 0.2], folder: () => [D.folder, -1.32, -0.5, 1.32, 1.03, 0.09], badge: () => [D.card, -0.65, -0.51, 0.65, 0.51, 0], phone: () => [D.phone, -0.39, -0.81, 0.39, 0.81, 0.07], tools: () => [D.tools, -0.53, -1.06, 0.53, 1.06, 0] };
function spot(n) { const [o, x0, z0, x1, z1, y] = SPOT[n](); o.updateWorldMatrix(true, false); const r = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { const p = V(x, y, z).applyMatrix4(o.matrixWorld).project(camera), u = (p.x + 1) / 2 * W, v = (1 - p.y) / 2 * H; r[0] = Math.min(r[0], u); r[1] = Math.min(r[1], v); r[2] = Math.max(r[2], u); r[3] = Math.max(r[3], v); } return r; }
let sway = null;
guide = createGuide({ rect: spot, go, mode: () => S.mode, invalidate: inv, found: new Set(), nudge: (on) => {
  sway?.kill(); sway = null; if (S.mode !== 'home') return; S.taz = 0; S.tpol = 0.16;
  if (on && !calm) sway = gsap.timeline({ onUpdate: inv }).to(S, { taz: 0.42, tpol: 0.62, duration: 1.1, ease: 'sine.inOut' }, 0.3).to(S, { taz: -0.3, tpol: 0.5, duration: 1.3, ease: 'sine.inOut' }).to(S, { taz: 0, tpol: 0.16, duration: 1, ease: 'sine.inOut' });
  resetBtn(); inv();
} });
el.addEventListener('pointerdown', () => { sway?.kill(); sway = null; });
window.desk = { guide,  S, D, go, step, draw, hold: (v) => { hold = v; }, inv };
pour(1); await wait(calm ? 0 : 420); $('#load').classList.add('full'); await wait(calm ? 0 : 480); $('#load').classList.add('off'); setTimeout(() => $('#load').remove(), 700); if (!guide.welcome()) hint('Drag to look around. Click things to open them.', 9000);

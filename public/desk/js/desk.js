// Builds every object on the desk. 1 unit is about 10 cm. x is right, z is towards you.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canvas, noise, greyCanvas, normalCanvas, rr, rnd } from './draw.js';
import { paintLid } from './stickers.js';
import * as P from './papers.js';

export const LAP = { w: 3.6, d: 2.36, base: 0.11, lid: 0.065, sw: 3.42, sh: 1.92375 };

// tick(0..1) reports progress and lets the loading screen repaint between objects
export async function buildDesk(scene, renderer, small, tick = () => {}) {
  const aniso = Math.min(12, renderer.capabilities.getMaxAnisotropy());
  const tex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; };
  const std = (o) => new THREE.MeshStandardMaterial(o), phys = (o) => new THREE.MeshPhysicalMaterial(o);
  const mesh = (g, m, cast = true, recv = true) => { const o = new THREE.Mesh(g, m); o.castShadow = cast; o.receiveShadow = recv; return o; };
  const shapeRR = (w, h, r) => { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0); s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2); s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI); s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s; };
  // rounded slab, bottom at y = 0
  const slab = (w, h, d, r, b = 0.012) => { const g = new THREE.ExtrudeGeometry(shapeRR(w - b * 2, d - b * 2, Math.max(0.001, r - b)), { depth: h - b * 2, bevelSize: b, bevelThickness: b, bevelSegments: 3, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, b, 0); return g; };
  const flat = (shape, w, d) => { const g = new THREE.ShapeGeometry(shape, 10), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / d + 0.5); g.rotateX(-Math.PI / 2); return g; };
  const plate = (w, d, r) => flat(shapeRR(w, d, r), w, d);
  const N = 256, fine = noise(N, 32, 3, 2), paperN = tex(normalCanvas(noise(N, 5, 5, 9), N, 5), false);
  paperN.wrapS = paperN.wrapT = THREE.RepeatWrapping;

  // ---- light ----
  scene.background = new THREE.Color('#191614'); scene.fog = new THREE.Fog('#191614', 9, 20);
  const env = new THREE.Scene(), box = (c, i, s, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(...s), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i) })); m.position.set(...p); env.add(m); };
  env.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.MeshBasicMaterial({ color: '#2b2723', side: THREE.BackSide })));
  box('#fff0dc', 9, [7, 0.2, 5], [6, 11, -7]); box('#dfe8ff', 4, [0.2, 6, 9], [-13, 6, 2]); box('#ffe2bd', 3, [9, 4, 0.2], [2, 5, 13]); box('#fff6ea', 1.5, [26, 0.2, 26], [0, 17, 0]); box('#ffffff', 5, [1.2, 0.2, 10], [-3, 12, 1]);
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(env, 0.03).texture; scene.environmentIntensity = 0.5;
  // polished steel needs something bright to reflect, so it gets its own studio
  const st = new THREE.Scene(), sky = canvas(64, 256, (g) => { const l = g.createLinearGradient(0, 0, 0, 256); [[0, '#f4efe6'], [0.34, '#d8d3ca'], [0.44, '#8d877e'], [0.5, '#c9c2b6'], [0.62, '#5b534a'], [1, '#2b2622']].forEach((s) => l.addColorStop(...s)); g.fillStyle = l; g.fillRect(0, 0, 64, 256); g.fillStyle = 'rgba(20,17,15,.55)'; g.fillRect(8, 60, 7, 90); g.fillRect(40, 60, 4, 90); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(24, 40, 6, 100); });
  st.add(new THREE.Mesh(new THREE.SphereGeometry(20, 40, 24), new THREE.MeshBasicMaterial({ map: tex(sky), side: THREE.BackSide }))); const studio = pm.fromScene(st, 0.02).texture; pm.dispose();
  const key = new THREE.DirectionalLight('#fff0dd', 2.9); key.position.set(4.2, 7.6, -4.4); key.castShadow = true;
  key.shadow.mapSize.setScalar(small ? 2048 : 4096); Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 1, far: 20 }); key.shadow.radius = 5; key.shadow.normalBias = 0.012; key.shadow.bias = -0.0003;
  scene.add(key); const fill = new THREE.DirectionalLight('#c9d6ff', 0.35); fill.position.set(-5, 5, 5); scene.add(fill);

  // ---- desk top ----
  { const n = 512, f = noise(n, 48, 4, 4), g = noise(n, 5, 3, 8), mix = f.map((v, i) => v * 0.84 + g[i] * 0.16);
    const map = tex(greyCanvas(mix, n, 46, 92, [1, 0.96, 0.94])), nor = tex(normalCanvas(f, n, 5), false); for (const t of [map, nor]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(15, 15); }
    const m = mesh(new THREE.PlaneGeometry(46, 46), std({ map, normalMap: nor, normalScale: new THREE.Vector2(0.75, 0.75), roughness: 0.82 }), false); m.rotation.x = -Math.PI / 2; scene.add(m); }

  // soft dark contact under objects
  const contact = (w, d, o = 0.6) => { const c = canvas(256, 256, (g) => { g.filter = 'blur(20px)'; g.fillStyle = '#000'; g.fillRect(48, 48, 160, 160); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, d * 1.6), new THREE.MeshBasicMaterial({ map: tex(c), transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; m.renderOrder = 1; return m; };

  const D = { key };

  await tick(0.12);
  // ---- laptop: IdeaPad 3 proportions, no brand marks ----
  { const L = (D.laptop = new THREE.Group()), { w, d, base, lid } = LAP;
    const shell = std({ color: '#93969b', roughness: 0.5, metalness: 0.25 }), dark = std({ color: '#0d0d0f', roughness: 0.55 }), keyM = std({ color: '#3a3d43', roughness: 0.62 });
    L.add(contact(w, d, 0.85));
    const body = mesh(slab(w, base, d, 0.12, 0.022), shell); body.position.y = 0.025; L.add(body);
    for (const [x, z] of [[-1.55, -0.95], [1.55, -0.95], [-1.55, 0.95], [1.55, 0.95]]) { const f = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.03, 16), dark); f.position.set(x, 0.012, z); L.add(f); }
    const top = 0.025 + base;
    const well = mesh(plate(3.36, 1.1, 0.05), std({ color: '#7f8287', roughness: 0.6 }), false); well.position.set(0, top + 0.001, -0.4); L.add(well);
    const rows = [
      [['esc', 1], ...Array.from({ length: 12 }, (_, i) => ['F' + (i + 1), 1]), ['ins', 1], ['del', 1], ['', 0.35], ['7', 0], ['home', 1], ['end', 1], ['pgup', 1], ['pgdn', 1]],
      [['`', 1], ...'1234567890-='.split('').map((k) => [k, 1]), ['back', 2], ['', 0.35], ['num', 1], ['/', 1], ['*', 1], ['-', 1]],
      [['tab', 1.5], ...'QWERTYUIOP[]'.split('').map((k) => [k, 1]), ['\\', 1.5], ['', 0.35], ['7', 1], ['8', 1], ['9', 1], ['+', 1]],
      [['caps', 1.75], ...'ASDFGHJKL;\''.split('').map((k) => [k, 1]), ['enter', 2.25], ['', 0.35], ['4', 1], ['5', 1], ['6', 1], ['%', 1]],
      [['shift', 2.25], ...'ZXCVBNM,./'.split('').map((k) => [k, 1]), ['shift', 2.75], ['', 0.35], ['1', 1], ['2', 1], ['3', 1], ['=', 1]],
      [['ctrl', 1.25], ['fn', 1], ['PR', 1], ['alt', 1.25], ['learn. build. ship.', 5.5], ['alt', 1], ['ctrl', 1], ['<', 1], ['^', 1], ['>', 1], ['', 0.35], ['0', 2], ['.', 1], ['ent', 1]],
    ];
    const u = 3.3 / 19.35, gap = 0.022, kh = [0.11, 0.17, 0.17, 0.17, 0.17, 0.19], geos = [], lab = [];
    let z = -0.92;
    rows.forEach((r, ri) => { let x = -1.65; for (const [k, kw] of r) { if (!kw) continue; const ww = kw * u; if (k) { const g = slab(ww - gap, 0.02, kh[ri] - gap, 0.022, 0.006); g.translate(x + ww / 2, top, z + kh[ri] / 2); geos.push(g); lab.push([k, x + ww / 2, z + kh[ri] / 2]); } x += ww; } z += kh[ri]; });
    L.add(mesh(mergeGeometries(geos), keyM));
    const lc = canvas(2352, 770, (g) => { g.fillStyle = '#f0ede4'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [k, x, y] of lab) { g.font = `500 ${k.length > 1 ? 26 : 40}px "Instrument Sans"`; g.fillStyle = k === 'PR' ? '#ffc61a' : '#f0ede4'; g.fillText(k, (x + 1.68) * 700, (y + 0.95) * 700); } });
    const lp = mesh(plate(3.36, 1.1, 0.02), new THREE.MeshBasicMaterial({ map: tex(lc), transparent: true, depthWrite: false }), false, false); lp.position.set(0, top + 0.0215, -0.4); L.add(lp);
    const pad = mesh(plate(1.16, 0.74, 0.04), std({ color: '#888b90', roughness: 0.36, metalness: 0.2 }), false); pad.position.set(-0.28, top + 0.003, 0.72); L.add(pad);
    const rim = mesh(plate(1.18, 0.76, 0.05), std({ color: '#64676c' }), false); rim.position.set(-0.28, top + 0.002, 0.72); L.add(rim);
    const deckTag = mesh(plate(0.72, 0.18, 0.01), std({ map: tex(P.tape('caution: robot', '#f7b90c')), transparent: true, roughness: 0.8 }), false); deckTag.position.set(1.2, top + 0.003, 0.88); deckTag.rotation.y = 0.05; L.add(deckTag);
    for (const [s, z2, len] of [[-1, -0.72, 0.17], [-1, -0.44, 0.2], [-1, -0.16, 0.18], [-1, 0.06, 0.06], [1, -0.5, 0.18], [1, 0, 0.32]]) { const p = mesh(new THREE.BoxGeometry(0.012, 0.045, len), dark, false, false); p.position.set(s * (w / 2 - 0.002), 0.08, z2); L.add(p); }
    // lid, hinged at the back edge
    const H = (D.lid = new THREE.Group()); H.position.set(0, top + 0.008, -d / 2 + 0.03); L.add(H);
    const lb = mesh(slab(w, lid, d, 0.12, 0.018), shell); lb.position.set(0, 0, d / 2 - 0.03); H.add(lb);
    const art = paintLid(small ? 0.5 : 1), rough = tex(art.gloss, false);
    const face = mesh(plate(w - 0.04, d - 0.04, 0.105), phys({ map: tex(art.map), roughnessMap: rough, roughness: 1, metalness: 0, clearcoat: 0.25, clearcoatRoughness: 0.4 }), false); face.position.set(0, lid + 0.0006, d / 2 - 0.03); H.add(face);
    const bez = mesh(plate(w - 0.05, d - 0.05, 0.1), dark, false, false); bez.rotation.x = Math.PI; bez.position.set(0, -0.0015, d / 2 - 0.03); H.add(bez);
    const hinge = mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 16), dark); hinge.rotation.z = Math.PI / 2; hinge.position.set(0, -0.004, 0.005); H.add(hinge);
    const cam = (D.cam = mesh(new THREE.CircleGeometry(0.02, 20), new THREE.MeshBasicMaterial({ color: '#31415c' }), false, false)); cam.rotation.x = Math.PI / 2; cam.position.set(0, -0.003, d - 0.115); H.add(cam);
    const sh = (D.shutter = mesh(new THREE.BoxGeometry(0.1, 0.006, 0.045), std({ color: '#e2492f', roughness: 0.5 }), false, false)); sh.position.set(0, -0.005, d - 0.115); H.add(sh);
    const led = (D.led = mesh(new THREE.CircleGeometry(0.009, 12), new THREE.MeshBasicMaterial({ color: '#2a1512' }), false, false)); led.rotation.x = Math.PI / 2; led.position.set(0.12, -0.003, d - 0.115); H.add(led);
    const scr = (D.screen = new THREE.Object3D()); scr.rotation.x = Math.PI / 2; scr.position.set(0, -0.004, d - 0.17 - LAP.sh / 2 - 0.03); H.add(scr);
    const glass = mesh(new THREE.PlaneGeometry(LAP.sw, LAP.sh), phys({ color: '#050506', roughness: 0.18, clearcoat: 1 }), false, false); glass.position.z = 0.0002; scr.add(glass);
    scene.add(L); }

  await tick(0.5);
  // ---- folder ----
  { const F = (D.folder = new THREE.Group()), W = 2.7, H = 2.1, m2 = (front) => std({ map: tex(P.folderFace(front)), normalMap: paperN, normalScale: new THREE.Vector2(0.25, 0.25), roughness: 0.78, side: THREE.DoubleSide });
    const edge = (g, t) => { const e = new THREE.ExtrudeGeometry(g, { depth: t, bevelEnabled: false, curveSegments: 10 }); e.rotateX(-Math.PI / 2); return e; };
    const poly = (pts, r = 0.07) => { const s = new THREE.Shape(), n = pts.length; for (let i = 0; i < n; i++) { const a = pts[(i + n - 1) % n], b = pts[i], c = pts[(i + 1) % n]; const la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc2 = Math.hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(r, la / 2, lc2 / 2); const p1 = [b[0] + (a[0] - b[0]) / la * k, b[1] + (a[1] - b[1]) / la * k], p2 = [b[0] + (c[0] - b[0]) / lc2 * k, b[1] + (c[1] - b[1]) / lc2 * k]; i ? s.lineTo(...p1) : s.moveTo(...p1); s.quadraticCurveTo(b[0], b[1], p2[0], p2[1]); } s.closePath(); return s; };
    const back = poly([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, 0.9], [0.55, 0.9], [0.42, 1.05], [-0.5, 1.05], [-0.62, 0.9], [-W / 2, 0.9]]);
    const front = poly([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, 0.78], [1.02, 0.78], [0.84, 0.5], [-0.72, 0.5], [-0.9, 0.6], [-W / 2, 0.6]], 0.1);
    const side = std({ color: '#d99b06', roughness: 0.85 });
    const b1 = mesh(edge(back, 0.014), side); F.add(b1); const b2 = mesh(flat(back, W, H), m2(false), false); b2.position.y = 0.0146; F.add(b2);
    const flap = (D.flap = new THREE.Group()); flap.position.set(0, 0.07, H / 2); F.add(flap);
    const f1 = mesh(edge(front, 0.014), side); f1.position.z = -H / 2; flap.add(f1); const f2 = mesh(flat(front, W, H), m2(true), false); f2.position.set(0, 0.0146, -H / 2); flap.add(f2);
    const spine = mesh(new THREE.BoxGeometry(W - 0.1, 0.07, 0.012), side); spine.position.set(0, 0.04, H / 2 - 0.004); F.add(spine);
    // things clipped to the front
    const n = mesh(plate(0.56, 0.56, 0.004), std({ map: tex(P.note()), roughness: 0.9, side: THREE.DoubleSide }), true); n.position.set(0.78, 0.024, -1.5); n.rotation.y = 0.13; flap.add(n);
    const g = mesh(new THREE.PlaneGeometry(0.62, 0.62), std({ map: tex(P.tag()), alphaTest: 0.5, transparent: false, roughness: 0.85, side: THREE.DoubleSide })); g.rotation.set(-Math.PI / 2, 0, -0.16); g.position.set(1.12, 0.034, -1.36); flap.add(g);
    const wire = new THREE.CatmullRomCurve3([[0, 0, -0.12], [0, 0, 0.2], [0.03, 0, 0.24], [0.06, 0, 0.2], [0.06, 0, -0.15], [0.02, 0, -0.2], [-0.03, 0, -0.15], [-0.03, 0, 0.12]].map((v) => new THREE.Vector3(...v)));
    const cl = mesh(new THREE.TubeGeometry(wire, 60, 0.011, 8), std({ color: '#d5d8dd', metalness: 1, roughness: 0.22 })); cl.position.set(0.92, 0.045, -1.66); cl.rotation.y = -0.2; flap.add(cl);
    scene.add(F); }

  await tick(0.6);
  // ---- paper notes (they live in the scene so they can fly) ----
  const paperGeo = (w, d, k) => { const g = new THREE.PlaneGeometry(w, d, 14, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w, y = p.getY(i) / d; p.setZ(i, 0.004 * Math.sin(x * 5 + k) * Math.cos(y * 4 + k) + 0.006 * Math.pow(Math.abs(x) * 2, 6)); } g.computeVertexNormals(); g.rotateX(-Math.PI / 2); return g; };
  const paper = (c, w, d, k) => { const m = mesh(paperGeo(w, d, k), std({ map: tex(c), normalMap: paperN, normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.92, alphaTest: 0.5, side: THREE.DoubleSide })); m.userData.size = [w, d]; scene.add(m); return m; };
  D.papers = { experience: paper(P.papers.experience(), 1.22, 1.708, 1), hackathons: paper(P.papers.hackathons(), 1.22, 1.708, 2), school: paper(P.papers.school(), 1.22, 1.708, 3), more: paper(P.papers.more(), 1.2, 1.56, 4), personal: paper(P.papers.personal(), 2.4, 1.4087, 5) };
  D.tools = paper(P.papers.tools(), 1.06, 2.12, 6);

  await tick(0.74);
  // ---- phone ----
  { const G = (D.phone = new THREE.Group()), w = 0.78, d = 1.62; G.userData.size = [w, d]; const cs = contact(w, d, 0.6); G.add(cs); D.phoneContact = cs;
    G.add(mesh(slab(w, 0.075, d, 0.13, 0.02), std({ color: '#c9cbd0', metalness: 0.95, roughness: 0.24, envMap: studio })));
    const bl = mesh(plate(w - 0.025, d - 0.025, 0.118), std({ color: '#040405', roughness: 0.3 }), false, false); bl.position.y = 0.0755; G.add(bl);
    const sm = (D.phoneMat = new THREE.MeshBasicMaterial({ map: tex(P.phoneScreen()), color: '#000', toneMapped: false })); const s = mesh(plate(w - 0.055, d - 0.055, 0.105), sm, false, false); s.position.y = 0.0762; G.add(s);
    const gl = mesh(plate(w - 0.02, d - 0.02, 0.12), phys({ color: '#000', transparent: true, opacity: 0.12, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03 }), false, false); gl.position.y = 0.079; G.add(gl); D.phoneGlass = gl.material;
    for (const [sx, z, l] of [[1, -0.25, 0.22], [-1, -0.35, 0.13], [-1, -0.16, 0.13]]) { const b = mesh(new THREE.BoxGeometry(0.014, 0.025, l), std({ color: '#b5b7bc', metalness: 0.9, roughness: 0.3 })); b.position.set(sx * w / 2, 0.038, z); G.add(b); }
    scene.add(G); }
  D.setPhone = () => { const o = D.phoneMat.map; D.phoneMat.map = tex(P.phoneScreen()); o.dispose(); };

  await tick(0.8);
  // ---- ID badge, lanyard, robot charm ----
  { const B = (D.badge = new THREE.Group()); scene.add(B);
    const C = (D.card = new THREE.Group()); C.userData.size = [1.3, 1.02]; B.add(C);
    const face = (back) => { const m = mesh(plate(1.18, 0.82, 0.05), std({ map: tex(P.idFace(back)), roughness: 0.42 }), false); if (back) m.rotation.z = Math.PI; m.position.set(0, back ? -0.0125 : 0.0125, 0.03); return m; };
    const core = mesh(slab(1.18, 0.024, 0.82, 0.05, 0.004), std({ color: '#e8dfc4' })); core.position.set(0, -0.012, 0.03); C.add(core, face(false), face(true));
    const pl = phys({ color: '#ffffff', transparent: true, opacity: 0.09, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.08, depthWrite: false, side: THREE.DoubleSide });
    const sleeve = (y) => { const s = shapeRR(1.3, 1.02, 0.07), h = new THREE.Path(); h.absarc(0, 0.435, 0.045, 0, 7); s.holes.push(h); const m = mesh(flat(s, 1.3, 1.02), pl, false, false); m.position.y = y; m.renderOrder = 4; return m; };
    C.add(sleeve(0.018), sleeve(-0.018));
    const rs = shapeRR(1.3, 1.02, 0.07); rs.holes.push(shapeRR(1.25, 0.97, 0.05)); const rim = mesh(new THREE.ExtrudeGeometry(rs, { depth: 0.036, bevelEnabled: false }).rotateX(-Math.PI / 2), phys({ color: '#fff', transparent: true, opacity: 0.42, roughness: 0.2, clearcoat: 1 }), false, false); rim.position.y = -0.018; rim.renderOrder = 4; C.add(rim);
    C.position.y = 0.03;
    const steel = std({ color: '#cfd2d7', metalness: 1, roughness: 0.2 });
    const ring = mesh(new THREE.TorusGeometry(0.13, 0.014, 10, 40), steel); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.05, -0.71); B.add(ring);
    const hook = mesh(slab(0.07, 0.035, 0.24, 0.03, 0.01), steel); hook.position.set(0, 0.035, -0.52); B.add(hook);
    const clampM = mesh(slab(0.24, 0.05, 0.12, 0.02, 0.01), steel); clampM.position.set(0, 0.03, -0.88); B.add(clampM);
    // ribbon
    const ln = (D.ribbonGroup = new THREE.Group()); B.add(ln);
    const pts = [[0, 0.05, -0.86], [0.13, 0.03, -1.3], [0.19, -0.13, -1.86], [-0.157, -0.27, -2.3], [-0.648, -0.285, -2.35], [-0.99, -0.27, -2.12], [-0.9, -0.12, -1.74], [-0.49, -0.07, -1.46], [-0.15, -0.02, -1.18], [0, 0.075, -0.92]].map((v) => new THREE.Vector3(...v));
    const cv = new THREE.CatmullRomCurve3(pts), n = 220, pos = [], uv = [], idx = [], len = cv.getLength(), W = 0.17;
    for (let i = 0; i <= n; i++) { const t = i / n, q = cv.getPointAt(t), a = cv.getTangentAt(t), s = new THREE.Vector3(-a.z, 0, a.x).normalize(), tw = 0.35 * Math.sin(t * 9); for (const k of [-1, 1]) { pos.push(q.x + s.x * W / 2 * k, q.y + tw * 0.05 * k, q.z + s.z * W / 2 * k); uv.push(t * len / 2.1, k < 0 ? 1 : 0); } if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); }
    const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); rg.setIndex(idx); rg.computeVertexNormals();
    const rt = tex(P.ribbon()); rt.wrapS = THREE.RepeatWrapping; ln.add(mesh(rg, std({ map: rt, roughness: 0.75, side: THREE.DoubleSide, normalMap: paperN, normalScale: new THREE.Vector2(0.3, 0.3) })));
    // charm: a chunky robot head whose eyes follow the pointer
    const R = (D.charm = new THREE.Group()); B.add(R); R.position.set(-0.78, 0.0, -0.36); R.rotation.y = -0.1;
    const cream = phys({ color: '#f1ecdf', roughness: 0.35, clearcoat: 0.6 }), yel = phys({ color: '#f7b10a', roughness: 0.35, clearcoat: 0.6 }), blk = phys({ color: '#0e0d0c', roughness: 0.12, clearcoat: 1 });
    const hd = mesh(slab(0.66, 0.24, 0.56, 0.14, 0.05), cream); R.add(hd);
    for (const s of [-1, 1]) { const e = mesh(slab(0.1, 0.17, 0.2, 0.04, 0.03), yel); e.position.set(s * 0.37, 0.03, 0); R.add(e); }
    const vis = mesh(slab(0.52, 0.04, 0.25, 0.11, 0.015), blk); vis.position.set(0, 0.225, -0.05); R.add(vis);
    D.eyes = [-1, 1].map((s) => { const e = mesh(new THREE.CylinderGeometry(s < 0 ? 0.052 : 0.06, s < 0 ? 0.052 : 0.06, 0.012, 24), new THREE.MeshBasicMaterial({ color: '#ffc81f', toneMapped: false }), false, false); e.position.set(s * 0.115, 0.268, -0.05); e.userData.x = s * 0.115; R.add(e); return e; });
    const mo = mesh(new THREE.TorusGeometry(0.09, 0.011, 8, 20, 1.5), blk, false, false); mo.rotation.set(-Math.PI / 2, 0, -Math.PI / 2 - 0.75); mo.position.set(0, 0.241, 0.09); R.add(mo);
    const an = mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.14, 10), steel); an.rotation.set(Math.PI / 2, 0, 0.35); an.position.set(0.09, 0.12, -0.33); R.add(an); const bulb = mesh(new THREE.SphereGeometry(0.05, 20, 14), phys({ color: '#e2432b', roughness: 0.25, clearcoat: 1 })); bulb.position.set(0.12, 0.12, -0.42); R.add(bulb);
    for (let i = 0; i < 3; i++) { const t = mesh(new THREE.TorusGeometry(0.032, 0.009, 8, 16), steel); t.position.set(-0.17 - i * 0.05, 0.06, -0.73 - i * 0.02); t.rotation.set(i % 2 ? 0.4 : Math.PI / 2, 0, i % 2 ? 0.6 : 0.6); B.add(t); } }

  await tick(0.88);
  // ---- bag of spare parts ----
  { const G = (D.bag = new THREE.Group()), w = 1.3, d = 1.86; G.add(contact(w, d, 0.5));
    const metal = std({ color: '#c3c6cb', metalness: 1, roughness: 0.3 }), brass = std({ color: '#d8a43a', metalness: 1, roughness: 0.32 });
    const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y += ry; G.add(o); return o; };
    const lb = mesh(plate(0.92, 0.486, 0.02), std({ map: tex(P.bagLabel()), roughness: 0.8 })); add(lb, 0.02, 0.02, -0.42, 0.04);
    const pcb = canvas(400, 300, (g) => { g.fillStyle = '#12694a'; g.fillRect(0, 0, 400, 300); g.strokeStyle = '#4fc08f'; g.lineWidth = 5; for (let i = 0; i < 14; i++) { const x = 20 + i * 27; g.beginPath(); g.moveTo(x, 10); g.lineTo(x, 60 + rnd() * 80); g.lineTo(x + 40, 130 + rnd() * 60); g.lineTo(x + 40, 290); g.stroke(); } g.fillStyle = '#e3c264'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(rnd() * 400, rnd() * 300, 5, 0, 7); g.fill(); } });
    const b = mesh(slab(0.62, 0.03, 0.46, 0.02, 0.004), std({ color: '#0f5a3f' })); add(b, -0.18, 0.012, 0.6, 0.3); const bt = mesh(plate(0.61, 0.45, 0.02), std({ map: tex(pcb), roughness: 0.45 }), false); add(bt, -0.18, 0.0425, 0.6, 0.3);
    add(mesh(slab(0.24, 0.05, 0.24, 0.01, 0.006), std({ color: '#151618', roughness: 0.5 })), -0.18, 0.042, 0.6, 0.3); const ct = mesh(plate(0.23, 0.23, 0.005), std({ map: tex(P.chip()), roughness: 0.6 }), false); add(ct, -0.18, 0.0925, 0.6, 0.3);
    const bat = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.44, 28), [std({ map: tex(P.battery()), roughness: 0.35 }), metal, metal]); bat.rotation.set(0, -0.35, Math.PI / 2, 'YXZ'); bat.position.set(0.3, 0.085, 0.0); G.add(bat);
    const hex = (r, m, x, z) => { const s = new THREE.Shape(); for (let i = 0; i < 6; i++) s[i ? 'lineTo' : 'moveTo'](Math.cos(i * 1.0472) * r, Math.sin(i * 1.0472) * r); const h = new THREE.Path(); h.absarc(0, 0, r * 0.52, 0, 7); s.holes.push(h); const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); add(mesh(g, m), x, 0.015, z, x * 9); };
    hex(0.085, metal, 0.36, 0.42); hex(0.07, brass, 0.16, 0.56); hex(0.06, metal, 0.44, 0.66); hex(0.075, brass, -0.4, 0.2); hex(0.055, metal, -0.15, 0.1);
    const gear = new THREE.Shape(); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, r = (i >> 1) % 2 ? 0.2 : 0.155; gear[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } const gh = new THREE.Path(); gh.absarc(0, 0, 0.06, 0, 7); gear.holes.push(gh); add(mesh(new THREE.ExtrudeGeometry(gear, { depth: 0.04, bevelSize: 0.006, bevelThickness: 0.006 }).rotateX(-Math.PI / 2), brass), 0.24, 0.02, 0.27 + 0.02);
    // film
    const n = 256, wr = noise(n, 3, 5, 21), nm = tex(normalCanvas(wr, n, 16), false), fg = new THREE.PlaneGeometry(w, d, 40, 50), p = fg.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, y = p.getY(i) / d * 2; p.setZ(i, 0.17 * Math.pow(Math.max(0, 1 - x ** 4), 0.7) * Math.pow(Math.max(0, 1 - y ** 6), 0.7) + 0.02 * Math.sin(x * 7 + y * 3)); } fg.computeVertexNormals(); fg.rotateX(-Math.PI / 2);
    const film = mesh(fg, phys({ color: '#f4f7ff', transparent: true, opacity: 0.2, roughness: 0.16, normalMap: nm, normalScale: new THREE.Vector2(1.3, 1.3), clearcoat: 1, clearcoatRoughness: 0.1, clearcoatNormalMap: nm, depthWrite: false, envMapIntensity: 2.4 }), false, false); film.position.y = 0.012; film.renderOrder = 3; G.add(film);
    const zip = canvas(1024, 128, (g) => { g.fillStyle = 'rgba(235,240,250,.45)'; g.fillRect(0, 0, 1024, 128); g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(0, 40, 1024, 9); g.fillRect(0, 66, 1024, 9); g.fillStyle = 'rgba(20,20,30,.28)'; g.fillRect(0, 50, 1024, 5); g.fillRect(0, 76, 1024, 5); });
    const zm = mesh(new THREE.PlaneGeometry(w, 0.17), std({ map: tex(zip), transparent: true, roughness: 0.3, depthWrite: false }), false, false); zm.rotation.x = -Math.PI / 2; zm.position.set(0, 0.05, -d / 2 + 0.1); zm.renderOrder = 4; G.add(zm);
    const tab = mesh(slab(0.16, 0.05, 0.1, 0.02, 0.012), phys({ color: '#f7b10a', roughness: 0.4 })); tab.position.set(0.4, 0.05, -d / 2 + 0.1); G.add(tab);
    scene.add(G); }

  await tick(0.94);
  // ---- a torn-open case of cola cans, and one opened can on a coaster ----
  { const G = (D.drink = new THREE.Group()), K = 0.86;
    const steel = std({ color: '#a2a5aa', metalness: 1, roughness: 0.34, envMap: studio, envMapIntensity: 0.75, emissive: '#6d7076', emissiveIntensity: 0.35 }), dull = std({ color: '#8f9297', metalness: 1, roughness: 0.42, envMap: studio, emissive: '#62656a', emissiveIntensity: 0.34 });
    const lathe = (a, m) => mesh(new THREE.LatheGeometry(a.map((v) => new THREE.Vector2(...v)), 80), m);
    // beads of cold water
    const n = 512, hgt = new Float32Array(n * n); for (let k = 0; k < 420; k++) { const r = 2 + rnd() * rnd() * 9, cx = rnd() * n | 0, cy = rnd() * n | 0; for (let y = -r | 0; y <= r; y++) for (let x = -r | 0; x <= r; x++) { const d = (x * x + y * y) / (r * r); if (d < 1) { const i = ((cy + y + n) % n) * n + (cx + x + n) % n; hgt[i] = Math.max(hgt[i], Math.sqrt(1 - d) * r / 11); } } }
    const wet = tex(normalCanvas(hgt, n, 2.6), false); wet.wrapS = wet.wrapT = THREE.RepeatWrapping; wet.repeat.set(3, 1.7);
    const top = 1.14, label = tex(P.canLabel()), skin = phys({ map: label, emissiveMap: label, emissive: '#ffffff', emissiveIntensity: 0.24, metalness: 0.72, roughness: 0.24, envMap: studio, envMapIntensity: 0.95, clearcoat: 0.8, clearcoatRoughness: 0.15, clearcoatNormalMap: wet, normalMap: wet, normalScale: new THREE.Vector2(0.5, 0.5) });
    const bodyG = new THREE.LatheGeometry([[0.0, 0.05], [0.2, 0.045], [0.245, 0.012], [0.285, 0.045], [0.322, 0.1], [0.33, 0.15], [0.33, 0.55], [0.33, 0.95], [0.325, 1.0], [0.305, 1.06], [0.277, top]].map((v) => new THREE.Vector2(...v)), 80);
    { const uv = bodyG.attributes.uv, pp = bodyG.attributes.position; for (let i = 0; i < uv.count; i++) uv.setY(i, pp.getY(i) / top); }
    const tabG = (() => { const t = shapeRR(0.13, 0.25, 0.06), h = new THREE.Path(); h.absellipse(0, -0.062, 0.036, 0.04, 0, 7, false, 0); t.holes.push(h); return new THREE.ExtrudeGeometry(t, { depth: 0.01, bevelSize: 0.005, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2); })(), tabM = std({ color: '#f2a705', roughness: 0.42 });
    const makeCan = (open) => {
      const c = new THREE.Group(); c.add(mesh(bodyG, skin));
      c.add(lathe([[0.276, top - 0.004], [0.284, top + 0.012], [0.282, top + 0.03], [0.27, top + 0.036], [0.259, top + 0.028], [0.254, top - 0.004], [0.244, top - 0.022], [0.232, top - 0.012], [0, top - 0.012]], steel));
      const pour = new THREE.Shape(); pour.absellipse(0, 0.118, 0.084, 0.071, 0, Math.PI * 2, false, 0);
      const mouth = mesh(new THREE.ShapeGeometry(pour, 28).rotateX(-Math.PI / 2), open ? new THREE.MeshBasicMaterial({ map: tex(P.colaMouth()) }) : dull, false); mouth.position.y = top - 0.0105; c.add(mouth);
      { const uv = mouth.geometry.attributes.uv, pp = mouth.geometry.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, pp.getX(i) / 0.18 + 0.5, (-pp.getZ(i) - 0.118) / 0.15 + 0.5); }
      if (open) { const lip = mesh(new THREE.TorusGeometry(0.082, 0.008, 10, 40), steel, false); lip.scale.y = 0.86; lip.rotation.x = -Math.PI / 2; lip.position.set(0, top - 0.008, -0.118); c.add(lip); }
      const pivot = new THREE.Group(); pivot.position.set(0, top + 0.004, 0); const tab = mesh(tabG, tabM); tab.position.z = 0.045; pivot.add(tab); if (open) pivot.rotation.x = -0.85; c.add(pivot);
      const rivet = mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.03, 20), steel); rivet.position.set(0, top + 0.01, 0); c.add(rivet);
      c.scale.setScalar(K); return c;
    };
    // the open one
    G.add(contact(0.9, 0.9, 0.75));
    const mat = mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.035, 72), std({ color: '#b98a55', roughness: 0.95 })); mat.position.y = 0.0175; G.add(mat);
    const face = mesh(new THREE.CircleGeometry(0.436, 72), std({ map: tex(P.coaster()), roughness: 0.95 }), false); face.rotation.x = -Math.PI / 2; face.position.y = 0.0355; G.add(face);
    const T = (D.can = new THREE.Group()), one = makeCan(true); one.rotation.y = 2.62; T.position.y = 0.03; T.add(one); G.add(T);
    // the case: one end torn open, cans sliding out
    const B = new THREE.Group(), R = 0.33 * K, w = R * 6 + 0.05, h = R * 2 + 0.05, d = 1.06, t = 0.016; B.position.set(1.1, 0, -0.56); B.rotation.y = -0.13; G.add(B);
    const cs = contact(w, d, 0.8); B.add(cs);
    const card = std({ map: tex(P.cardboard()), roughness: 0.92, side: THREE.DoubleSide }), print = tex(P.caseTop()), sideT = tex(P.caseSide());
    const panel = (pw, ph, pd, x, y, z) => { const m = mesh(new THREE.BoxGeometry(pw, ph, pd), card); m.position.set(x, y, z); B.add(m); return m; };
    panel(w, t, d, 0, t / 2, 0); panel(w, t, d, 0, h, 0); panel(t, h, d, -w / 2, h / 2, 0); panel(t, h, d, w / 2, h / 2, 0); panel(w, h, t, 0, h / 2, -d / 2);
    const lid2 = mesh(plate(w, d, 0.004), std({ map: print, roughness: 0.6, metalness: 0.15 }), false); lid2.position.y = h + t / 2 + 0.001; B.add(lid2);
    for (const s of [-1, 1]) { const q2 = mesh(new THREE.PlaneGeometry(d, h), std({ map: sideT, roughness: 0.6, metalness: 0.15 }), false); q2.rotation.y = s * Math.PI / 2; q2.position.set(s * (w / 2 + t / 2 + 0.001), h / 2, 0); B.add(q2);
      const fl = new THREE.Group(); fl.position.set(s * w / 2, h / 2, d / 2); fl.rotation.y = s * 1.0; const f = mesh(new THREE.BoxGeometry(t, h - 0.03, 0.2), card); f.position.z = 0.1; fl.add(f); B.add(fl); }
    const torn = mesh(new THREE.PlaneGeometry(w, 0.13), std({ map: tex(P.tornEdge()), alphaTest: 0.5, roughness: 0.95, side: THREE.DoubleSide })); torn.rotation.x = -Math.PI / 2 + 0.22; torn.position.set(0, h + 0.002, d / 2 + 0.055); B.add(torn);
    [[-1, 0.3, 0.2], [0, 0.17, -0.35], [1, 0.36, 0.1]].forEach(([i, out, roll]) => { const c = makeCan(false), o = new THREE.Group(); c.rotation.y = roll; o.add(c); o.rotation.x = Math.PI / 2; o.position.set(i * R * 2, R + t, d / 2 + out - 1.17 * K); B.add(o); });
    scene.add(G); }
  await tick(1);
  return D;
}

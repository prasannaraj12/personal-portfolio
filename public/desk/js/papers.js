// Paper notes, folder faces, ID card, phone screen and other flat things, painted with canvas.
import { canvas, rr, icon, wrap, hazard, robot, noise, fit, rnd, arcText } from './draw.js';
import { ME, EXPERIENCE, HACKATHONS, SCHOOL, CERTS, MORE_PROJECTS, MODULES } from './content.js';

const INK = '#1c1a17', HEAD = 'px "Covered By Your Grace"', HAND = 'px "Nanum Pen Script"', MONO = 'px "Space Mono"', AB = '$px "Archivo Black"';
const YEL = '#f7b90c', RED = '#d93a25';

// crumpled fibre overlay, reused by every sheet
let fibre;
const grain = (g, W, H, a = 0.16) => {
  if (!fibre) {
    const n = 512, f = noise(n, 4, 7, 3);
    fibre = canvas(n, n, (c) => { const d = c.createImageData(n, n); for (let i = 0; i < f.length; i++) { const v = f[i] > 0.5 ? 255 : 0; d.data.set([v, v, v, Math.min(255, Math.abs(f[i] - 0.5) * 900)], i * 4); } c.putImageData(d, 0, 0); });
  }
  g.save(); g.globalAlpha = a; g.drawImage(fibre, 0, 0, W, H); g.globalAlpha = a * 0.6; g.drawImage(fibre, -W * 0.3, -H * 0.2, W * 2, H * 2); g.restore();
};

function sheet(W, H, color, style, paint, torn = 'top') {
  return canvas(W, H, (g) => {
    const e = (x, amp) => amp * (Math.sin(x * 0.05) * 0.4 + rnd());
    g.beginPath(); g.moveTo(4, torn === 'top' ? 14 : 4);
    if (torn === 'top') for (let x = 4; x <= W - 4; x += 9) g.lineTo(x, 4 + e(x, 13)); else g.lineTo(W - 4, 4);
    g.lineTo(W - 4, H - 4);
    if (torn === 'bottom' || torn === 'top') for (let x = W - 4; x >= 4; x -= 9) g.lineTo(x, H - 4 - e(x, 9)); else g.lineTo(4, H - 4);
    g.closePath(); g.save(); g.clip();
    g.fillStyle = color; g.fillRect(0, 0, W, H);
    if (style === 'grid') { g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 2; for (let i = 0; i < W; i += 44) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); } for (let i = 0; i < H; i += 44) { g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); } }
    if (style === 'lines') { g.strokeStyle = 'rgba(60,110,170,.32)'; g.lineWidth = 2.5; for (let i = 150; i < H; i += 62) { g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke(); } g.strokeStyle = 'rgba(217,58,37,.5)'; g.beginPath(); g.moveTo(118, 0); g.lineTo(118, H); g.stroke(); }
    grain(g, W, H);
    g.fillStyle = INK; g.textBaseline = 'alphabetic'; paint(g, W, H); g.restore();
  });
}

const h1 = (g, t, x, y, s = 104) => { g.font = s + HEAD; g.fillText(t, x, y); };
const h2 = (g, t, x, y, s = 62) => { g.font = s + HEAD; g.fillText(t, x, y); };
const p = (g, t, x, y, max, s = 52, lh = 50) => { g.font = s + HAND; return wrap(g, t, x, y, max, lh); };
const mark = (g, x, y, w, h, c) => { g.save(); g.globalAlpha = 0.75; g.fillStyle = c; g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + w, y - 4); g.lineTo(x + w - 7, y + h); g.lineTo(x + 6, y + h + 7); g.fill(); g.restore(); };

export const papers = {
  personal: () => sheet(1840, 1080, '#f3eee1', 'lines', (g) => {
    g.fillStyle = '#26231f'; for (const y of [190, 540, 890]) { g.beginPath(); g.arc(60, y, 25, 0, 7); g.fill(); }
    g.fillStyle = INK; p(g, 'observation file, unit ' + ME.unit, 170, 108, 900, 60);
    h1(g, "hi, I'm Prasanna", 164, 236, 156); g.lineWidth = 6; g.strokeStyle = INK; g.beginPath(); g.moveTo(166, 262); g.quadraticCurveTo(500, 246, 930, 264); g.stroke();
    p(g, ME.intro, 166, 340, 1010, 66, 62);
    g.save(); g.translate(1490, 420); g.rotate(0.08); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 24; g.shadowOffsetY = 10; g.shadowOffsetX = -6;
    g.fillStyle = '#fdfcf8'; g.fillRect(-235, -300, 470, 590); g.shadowColor = 'transparent'; g.fillStyle = '#5f9fb8'; g.fillRect(-203, -266, 406, 430);
    g.save(); g.beginPath(); g.rect(-203, -266, 406, 430); g.clip(); robot(g, 0, -40, 268, { suit: true }); g.restore();
    g.fillStyle = INK; g.textAlign = 'center'; g.font = '62' + HAND; g.fillText('the unit, smiling', 0, 242); g.restore();
    clip(g, 1520, 78);
    g.fillStyle = INK; [['résumé', 166, 330], ['email me', 560, 370], ['pick up my phone', 994, 620]].forEach(([t, x, w]) => { mark(g, x - 14, 914, w - 20, 76, YEL); g.fillStyle = INK; h2(g, t, x, 976, 80); arrow(g, x + g.measureText(t).width + 26, 952); });
  }, 'none'),

  experience: () => sheet(1000, 1400, '#7fa3c7', 'grid', (g) => {
    h1(g, 'experience', 60, 124); g.save(); g.translate(860, 96); robot(g, 0, 10, 110); g.restore();
    let y = 250; for (const e of EXPERIENCE) { h2(g, e.org, 60, y, 76); y = p(g, e.role, 60, y + 56, 860, 60, 54); g.fillStyle = '#23405f'; p(g, e.when, 60, y, 860, 52); g.fillStyle = INK; y = p(g, e.text, 60, y + 62, 870, 58, 54) + 60; }
  }),

  hackathons: () => sheet(1000, 1400, '#c19a68', '', (g) => {
    h1(g, 'hackathons', 60, 124); trophy(g, 850, 90);
    let y = 262; for (const a of HACKATHONS) { h2(g, a.name, 60, y, 70); mark(g, 56, y + 18, 40 + a.result.length * 22, 50, '#f3dfb5'); g.fillStyle = INK; p(g, a.result, 66, y + 62, 800, 60); if (a.note) { g.font = '54' + HAND; g.fillStyle = '#5b3c16'; g.fillText(a.note, 66, y + 116); g.fillStyle = INK; } y += a.note ? 222 : 170; }
  }),

  school: () => sheet(1000, 1400, '#b7d0b4', 'lines', (g) => {
    h1(g, 'school & certificates', 60, 124, 98);
    h2(g, SCHOOL.degree, 146, 246, 70); let y = p(g, SCHOOL.where, 146, 306, 800, 58, 54); y = p(g, SCHOOL.when + ',  ' + SCHOOL.cgpa, 146, y, 820, 58, 54);
    h2(g, 'certificates', 146, y + 66, 76); y += 136; for (const c of CERTS) { y = p(g, '- ' + c, 146, y, 830, 57, 62); }
    g.save(); g.translate(800, 1240); g.rotate(-0.2); g.strokeStyle = RED; g.fillStyle = RED; g.globalAlpha = 0.75; g.lineWidth = 9; rr(g, -150, -60, 300, 120, 12); g.stroke(); g.textAlign = 'center'; g.font = AB.replace('$', 50); g.fillText('CERTIFIED', 0, 0); g.font = AB.replace('$', 34); g.fillText('MOSTLY HUMAN', 0, 40, 270); g.restore();
  }),

  more: () => sheet(1000, 1300, '#e2946d', 'grid', (g) => {
    h1(g, 'also built', 60, 124);
    let y = 262; for (const m of MORE_PROJECTS) { h2(g, m.name, 60, y, 76); y = p(g, m.text, 60, y + 62, 860, 62, 57) + 66; }
    mark(g, 50, y - 32, 830, 86, '#f6cdb4'); g.fillStyle = INK; h2(g, 'the big seven are on the laptop', 64, y + 32, 66);
  }),

  tools: () => sheet(860, 1720, '#efe3c2', '', (g) => {
    h1(g, 'installed modules', 56, 132, 100); let y = 236;
    for (const [k, v] of MODULES) { g.fillStyle = '#8a5a12'; p(g, k, 56, y, 700, 52); g.fillStyle = INK; y = p(g, v, 56, y + 56, 760, 64, 58) + 26; }
    g.fillStyle = RED; h2(g, 'no known off switch', 56, Math.min(y + 50, 1660), 66);
  }),
};

export function arrow(g, x, y) { g.save(); g.lineWidth = 7; g.lineCap = 'round'; g.strokeStyle = INK; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 56, y - 2); g.moveTo(x + 36, y - 20); g.lineTo(x + 58, y - 2); g.lineTo(x + 38, y + 18); g.stroke(); g.restore(); }
function clip(g, x, y) { g.save(); g.translate(x, y); g.rotate(0.08); g.lineWidth = 9; g.strokeStyle = '#8b8f96'; for (const o of [0, 1]) { rr(g, -22 + o * 9, -56 + o * 26, 44 - o * 18, 150 - o * 40, 22); g.stroke(); } g.restore(); }
function trophy(g, x, y) { g.save(); g.translate(x, y); g.lineWidth = 7; g.strokeStyle = INK; g.fillStyle = YEL; g.lineJoin = 'round'; g.beginPath(); g.moveTo(-44, -50); g.lineTo(44, -50); g.quadraticCurveTo(44, 26, 0, 34); g.quadraticCurveTo(-44, 26, -44, -50); g.fill(); g.stroke(); g.beginPath(); g.arc(-52, -20, 20, 1.4, 5); g.moveTo(66, -36); g.arc(52, -20, 20, 4.6, 8.2); g.moveTo(0, 34); g.lineTo(0, 56); g.moveTo(-28, 58); g.lineTo(28, 58); g.stroke(); g.restore(); }

// ---------- folder ----------
// 2.7 x 2.1 units at 700 px per unit. The front face shows the unit name in worn stencil letters.
export function folderFace(front) {
  const W = 1890, H = 1470;
  return canvas(W, H, (g) => {
    g.fillStyle = front ? '#f5b70f' : '#e2a509'; g.fillRect(0, 0, W, H); grain(g, W, H, 0.09);
    if (!front) return;
    const letters = canvas(W, H, (c) => {
      c.fillStyle = '#1b1812'; c.textAlign = 'center';
      c.font = '470px "Saira Stencil One"'; c.textAlign = 'left'; c.fillText('UNIT', 70, 790, 1160);
      c.font = '620px "Saira Stencil One"'; c.textAlign = 'right'; c.fillText('PR-12', 1830, 1262, 1330);
      const n = 512, f = noise(n, 24, 4, 5), holes = canvas(n, n, (h) => { const d = h.createImageData(n, n); for (let i = 0; i < f.length; i++) d.data[i * 4 + 3] = Math.max(0, Math.min(255, (f[i] - 0.64) * 2600)); h.putImageData(d, 0, 0); });
      c.globalCompositeOperation = 'destination-out'; c.drawImage(holes, 0, 0, 1000, 1000); c.drawImage(holes, 1000, 0, 1000, 1000); c.drawImage(holes, 0, 1000, 1000, 1000); c.drawImage(holes, 1000, 1000, 1000, 1000);
    });
    g.globalAlpha = 0.93; g.drawImage(letters, 0, 0); g.globalAlpha = 1;
    hazard(g, 0, 1340, W, 130, 84, '#f5b70f', '#1b1812'); grain(g, W, H, 0.08);
    g.strokeStyle = 'rgba(80,50,0,.35)'; g.lineWidth = 4; for (const y of [1318, 1330]) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  });
}

export const note = () => canvas(560, 560, (g) => {
  g.fillStyle = '#f7f3e6'; g.fillRect(0, 0, 560, 560); grain(g, 560, 560, 0.12); g.fillStyle = INK;
  g.font = '66' + HAND; ['If the unit stops', 'responding, offer', 'a cold can.', 'Do NOT reboot.'].forEach((t, i) => g.fillText(t, 44, 196 + i * 78));
});
export const tag = () => canvas(620, 620, (g) => {
  g.beginPath(); for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, r = (i % 6 < 3) ? 306 : 258; g.lineTo(310 + Math.cos(a) * r, 310 + Math.sin(a) * r); } g.closePath(); g.fillStyle = '#e2492f'; g.fill(); g.save(); g.clip(); grain(g, 620, 620, 0.12); g.restore();
  g.fillStyle = INK; g.save(); g.translate(310, 310); g.rotate(-0.1); g.textAlign = 'center'; g.font = '124' + HEAD; g.fillText('learn.', 0, -84); g.fillText('build.', 0, 32); g.fillText('ship.', 0, 148); g.restore();
});
export const tape = (t, c = '#efe6d0') => canvas(520, 130, (g) => { g.beginPath(); g.moveTo(0, 0); for (let y = 0; y <= 130; y += 13) g.lineTo(y % 26 ? 9 : 0, y); g.lineTo(520, 130); for (let y = 130; y >= 0; y -= 13) g.lineTo(y % 26 ? 511 : 520, y); g.closePath(); g.fillStyle = c; g.fill(); g.save(); g.clip(); grain(g, 520, 130, 0.12); g.restore(); g.fillStyle = INK; g.font = '88' + HEAD; g.textAlign = 'center'; g.fillText(t, 260, 92, 480); });

// ---------- ID card, 1180 x 820 ----------
export function idFace(back) {
  return canvas(1180, 820, (g, W, H) => {
    g.fillStyle = '#16140f'; g.fillRect(0, 0, W, H); g.strokeStyle = YEL; g.fillStyle = YEL; g.lineWidth = 4;
    if (!back) {
      hazard(g, 0, H - 178, W, 44, 40, YEL, '#16140f');
      rr(g, 40, 44, 330, 470, 14); g.stroke(); g.save(); g.clip(); g.fillStyle = '#2c2818'; g.fillRect(40, 44, 330, 470); g.strokeStyle = 'rgba(247,185,12,.2)'; for (let y = 60; y < 514; y += 14) { g.beginPath(); g.moveTo(40, y); g.lineTo(370, y); g.stroke(); } robot(g, 205, 260, 228, { suit: true, suitColor: '#4a4436' }); g.restore();
      g.fillStyle = YEL; g.font = '118px "Saira Stencil One"'; g.fillText('UNIT PR-12', 404, 138, 730);
      g.strokeStyle = YEL; g.lineWidth = 4; g.strokeRect(406, 172, 360, 62); g.font = '700 33' + MONO; g.fillText('AI/ML ENGINEER', 422, 215, 330);
      let x = 792; for (let i = 0; x < 1130; i++) { const w = 3 + (i * 7919 % 4) * 3; g.fillRect(x, 172, w, 62); x += w + 4 + (i * 31 % 3) * 3; }
      g.strokeRect(406, 256, 728, 78); g.font = '700 50' + MONO; g.fillText('Prasanna Raj R', 424, 312, 690);
      g.strokeRect(406, 356, 348, 158); g.font = '30' + MONO; ['B.E. AI & ML', 'class of 2027', 'Bengaluru, India'].forEach((t, i) => g.fillText(t, 424, 404 + i * 42, 316));
      g.strokeRect(778, 356, 356, 158); g.font = '30' + MONO; g.fillText('clearance', 798, 404); g.font = '700 44' + MONO; g.fillText('learn/build', 798, 454, 316); g.fillText('/ship', 798, 498);
      g.font = '700 32' + MONO; g.fillText('Sri Sairam College of Engineering', 42, 580, 1090);
      g.fillStyle = YEL; g.font = '700 38' + MONO; g.fillText('CAUTION: robot. You are being monitored.', 42, 752, 1096);
    } else {
      hazard(g, 0, 0, W, 44, 40, YEL, '#16140f'); g.fillStyle = YEL; g.font = '86px "Saira Stencil One"'; g.fillText('SYSTEM SPECS', 44, 146);
      [['model', 'PR-12, human-shaped'], ['firmware', 'B.E. AI & ML, VTU, 2027'], ['fuel', 'Diet Coke, chai as backup'], ['good at', 'agents, RAG, fine-tuning'], ['memory', 'good for code, bad for birthdays'], ['known bug', '"one last commit" at 2 a.m.']].forEach(([a, b], i) => { const y = 226 + i * 74; g.fillStyle = '#b48a1c'; g.font = '34' + MONO; g.fillText(a, 46, y); g.fillStyle = '#ffeebb'; g.font = '700 36' + MONO; g.fillText(b, 300, y, 836); g.fillStyle = 'rgba(247,185,12,.35)'; g.fillRect(46, y + 22, 1088, 2); });
      g.fillStyle = YEL; g.fillRect(0, H - 128, W, 128); g.fillStyle = '#16140f'; g.font = '700 34' + MONO; g.fillText('If found, return to:', 46, H - 78); g.fillText('prasannaraj.pr12@gmail.com', 46, H - 32, 1080);
    }
  });
}

export const ribbon = () => canvas(1600, 128, (g) => {
  g.fillStyle = '#f5b70f'; g.fillRect(0, 0, 1600, 128); g.fillStyle = '#1b1812'; g.fillRect(0, 10, 1600, 5); g.fillRect(0, 113, 1600, 5);
  g.font = '62px "Saira Stencil One"'; g.textBaseline = 'middle'; g.fillText('LEARN', 60, 68); g.fillText('BUILD', 590, 68); g.fillText('SHIP', 1120, 68); for (const x of [400, 930, 1430]) robot(g, x, 70, 62);
});

// ---------- phone lock screen, 780 x 1640 ----------
export const PHONE = { w: 780, h: 1640, top: 600, row: 148, gap: 18, x: 34 };
export const NOTIFS = [['github', '#181717', 'GitHub', 'See the code behind my projects', 'now'], ['linkedin', '#0a66c2', 'LinkedIn', 'Connect with the unit', '4m ago'], ['envelope', '#1f8f5f', 'Mail', 'Hiring? Email me', '12m ago'], ['file', '#d93a25', 'Résumé', 'The one-page version', '1h ago']];
export function phoneScreen(date = new Date()) {
  return canvas(PHONE.w, PHONE.h, (g, W, H) => {
    g.fillStyle = '#f7b90c'; g.fillRect(0, 0, W, H); hazard(g, 0, H - 250, W, 250, 150, '#f7b90c', '#17150f');
    robot(g, W / 2, 1455, 470, { look: [0, -0.03] });
    const s = g.createLinearGradient(0, 0, 0, 640); s.addColorStop(0, '#f7b90c'); s.addColorStop(1, 'rgba(247,185,12,0)'); g.fillStyle = s; g.fillRect(0, 0, W, 640);
    g.fillStyle = '#17150f'; g.textAlign = 'center'; g.font = '500 46px "Instrument Sans"'; g.fillText(date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), W / 2, 208);
    g.font = '260px "Saira Stencil One"'; g.fillText(date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }), W / 2, 430, 660);
    g.font = '500 38px "Instrument Sans"'; g.fillText('Unit PR-12 is watching over you', W / 2, 512);
    g.textAlign = 'left'; g.font = '700 32px "Instrument Sans"'; g.fillText('PR-LINK', 64, 78); g.lineWidth = 4; g.strokeStyle = '#17150f'; rr(g, 640, 52, 66, 32, 8); g.stroke(); g.fillRect(646, 58, 40, 20); rr(g, 270, 36, 240, 64, 32); g.fill();
    NOTIFS.forEach(([ic, c, t, m, ago], i) => {
      const y = PHONE.top + i * (PHONE.row + PHONE.gap); g.save(); g.shadowColor = 'rgba(40,25,0,.35)'; g.shadowBlur = 24; g.shadowOffsetY = 8; rr(g, PHONE.x, y, W - PHONE.x * 2, PHONE.row, 38); g.fillStyle = '#fffaf0'; g.fill(); g.restore();
      rr(g, PHONE.x + 24, y + 26, 96, 96, 24); g.fillStyle = c; g.fill(); icon(g, ic, PHONE.x + 72, y + 74, 56, '#fff');
      g.fillStyle = '#17150f'; g.font = '700 38px "Instrument Sans"'; g.fillText(t, PHONE.x + 148, y + 64); g.font = '500 34px "Instrument Sans"'; g.fillStyle = '#4b463b'; g.fillText(m, PHONE.x + 148, y + 110, 520);
      g.textAlign = 'right'; g.font = '500 28px "Instrument Sans"'; g.fillText(ago, W - PHONE.x - 28, y + 60); g.textAlign = 'left';
    });
    g.fillStyle = '#fffaf0'; rr(g, W / 2 - 130, H - 34, 260, 10, 5); g.fill();
  });
}

// ---------- coffee, keyboard labels, spare parts ----------
const SILVER = '#cfd1d5', DARK = '#17150f';
const brushed = (g, W, H) => { g.fillStyle = SILVER; g.fillRect(0, 0, W, H); for (let i = 0; i < H; i += 2) { g.fillStyle = `rgba(${i * 7919 % 13 > 6 ? '255,255,255' : '60,64,70'},${(i * 104729 % 19) / 240})`; g.fillRect(0, i, W, 2); } };
// The NULL mark: the unit's face in a black slab, with stencil letters. Original artwork.
const nullMark = (g, x, y, s) => {
  g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = DARK; rr(g, -300, -150, 600, 300, 46); g.fill();
  robot(g, -176, 12, 190); g.fillStyle = YEL; g.textAlign = 'left'; g.font = '190px "Saira Stencil One"'; g.fillText('NULL', -62, 42, 336);
  g.fillStyle = '#fbf7ec'; g.font = '700 38' + MONO; g.fillText('diet cola', -58, 104, 320); g.restore();
};
export const canLabel = () => canvas(2048, 1128, (g, W, H) => {
  brushed(g, W, H);
  // polished-metal reflections: soft light and dark bands down the can
  { const l = g.createLinearGradient(0, 0, W, 0), v = [0, .34, .08, -.42, -.12, .55, .1, -.3, 0]; for (let k = 0; k < 4; k++) v.forEach((a, i) => l.addColorStop((k + i / 8) / 4, a >= 0 ? `rgba(255,255,255,${a * 1.5})` : `rgba(38,42,50,${-a * 1.35})`)); g.fillStyle = l; g.fillRect(0, 0, W, H); }
  hazard(g, 0, H - 230, W, 96, 74, YEL, DARK); g.fillStyle = DARK; g.fillRect(0, 150, W, 10);
  for (const x of [1024, 0, 2048]) { nullMark(g, x, 500, 1.08); g.fillStyle = DARK; g.textAlign = 'center'; g.font = '700 46' + MONO; g.fillText('calories: undefined', x, 756); }
  for (const x of [512, 1536]) { g.fillStyle = DARK; g.textAlign = 'center'; g.font = '116' + HEAD; g.fillText('robot fuel', x, 470); g.font = '700 38' + MONO; g.fillText('zero sugar', x, 560); g.fillText('zero sleep', x, 616); }
});
export const colaMouth = () => canvas(256, 256, (g) => {
  const l = g.createRadialGradient(128, 128, 10, 128, 128, 130); l.addColorStop(0, '#3a1508'); l.addColorStop(0.7, '#230b04'); l.addColorStop(1, '#0b0402'); g.fillStyle = l; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, d = 40 + rnd() * 66, r = 3 + rnd() * 9; g.beginPath(); g.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, 0, 7); g.fillStyle = `rgba(222,168,108,${0.3 + rnd() * 0.45})`; g.fill(); }
});
export const cardboard = () => canvas(256, 256, (g) => { g.fillStyle = '#b08a5c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 700; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(80,50,22,.16)' : 'rgba(240,214,176,.18)'; g.fillRect(rnd() * 256, rnd() * 256, 3 + rnd() * 16, 1.5); } });
export const caseTop = () => canvas(1720, 1040, (g, W, H) => {
  brushed(g, W, H); hazard(g, 0, 0, W, 84, 70, YEL, DARK); nullMark(g, 480, 600, 1.36);
  g.fillStyle = DARK; g.textAlign = 'left'; g.font = '$px "Archivo Black"'.replace('$', 66); ['CONTENTS', 'UNDER', 'PRESSURE'].forEach((t, i) => g.fillText(t, 1000, 480 + i * 78)); g.font = '92' + HEAD; g.fillText('so is the', 1002, 726); g.fillText('developer', 1002, 806);
  g.font = '700 50' + MONO; g.fillText('one case = one sprint', 76, 936); grain(g, W, H, 0.05);
});
export const caseSide = () => canvas(1040, 600, (g, W, H) => { brushed(g, W, H); hazard(g, 0, H - 80, W, 80, 60, YEL, DARK); nullMark(g, W / 2, 250, 1.1); });
export const tornEdge = () => canvas(1024, 80, (g, W, H) => { g.beginPath(); g.moveTo(0, 0); g.lineTo(W, 0); for (let x = W; x >= 0; x -= 12) g.lineTo(x, 26 + rnd() * 34 + Math.sin(x * 0.02) * 14); g.closePath(); g.fillStyle = '#c4a37a'; g.fill(); g.save(); g.clip(); g.fillStyle = SILVER; g.fillRect(0, 0, W, 16); g.restore(); });
export const coaster = () => canvas(720, 720, (g) => {
  g.fillStyle = '#c99a63'; g.fillRect(0, 0, 720, 720); for (let i = 0; i < 2600; i++) { g.fillStyle = rnd() > 0.5 ? 'rgba(92,56,22,.28)' : 'rgba(245,215,170,.3)'; g.beginPath(); g.ellipse(rnd() * 720, rnd() * 720, 2 + rnd() * 6, 1 + rnd() * 3, rnd() * 3, 0, 7); g.fill(); }
  g.strokeStyle = '#2a1a0c'; g.lineWidth = 8; g.beginPath(); g.arc(360, 360, 336, 0, 7); g.stroke(); g.fillStyle = '#2a1a0c'; g.font = '50px "Archivo Black"';
  arcText(g, 'KEEP LIQUIDS AWAY FROM ROBOT', 360, 360, 292, Math.PI * 0.75 + 0.5);
});
export const chip = () => canvas(256, 256, (g) => { g.fillStyle = '#1c1d1f'; g.fillRect(0, 0, 256, 256); g.fillStyle = '#c9c7bd'; g.font = '700 38' + MONO; g.fillText('PR-12', 34, 96); g.font = '26' + MONO; g.fillText('spare brain', 34, 142); g.fillText('do not eat', 34, 180); g.beginPath(); g.arc(218, 38, 11, 0, 7); g.fill(); });
export const bagLabel = () => canvas(720, 380, (g) => { rr(g, 0, 0, 720, 380, 16); g.fillStyle = '#fbf8ef'; g.fill(); hazard(g, 0, 0, 720, 52, 40); g.fillStyle = INK; g.font = '104px "Saira Stencil One"'; g.fillText('SPARE PARTS', 34, 160, 650); g.font = '34' + MONO; g.fillText('for unit PR-12', 36, 222); g.fillText('contents: 1 brain, 1% battery', 36, 270, 650); g.fillText('do not feed the bolts', 36, 318); });
export const battery = () => canvas(512, 256, (g) => { g.fillStyle = '#1b1812'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#e2492f'; g.fillRect(0, 0, 130, 256); g.fillStyle = '#fff'; g.font = '700 74' + MONO; g.fillText('1% left', 160, 104); g.fillText('1% left', 160, 232); });

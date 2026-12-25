// The laptop lid: brushed grey plastic plus every sticker, painted into one texture.
import { canvas, rr, icon, wrap, arcText, hazard, robot, fit } from './draw.js';
import { ICONS } from './icons.js';
import { antigravity } from './logos.js';

const INK = '#17150f', YEL = '#f9bd0e', RED = '#e8402a', PAPER = '#fbf7ec';
const AB = '$px "Archivo Black"', BG = '$px Bangers', VT = '$px VT323';
const font = (f, s) => f.replace('$', s);

// A badge that holds an official logo in its own colour.
const badge = (name, bg, fg, shape = 'circle') => [320, 320, (g) => {
  g.fillStyle = bg;
  if (shape === 'circle') { g.beginPath(); g.arc(160, 160, 158, 0, 7); g.fill(); } else { rr(g, 2, 2, 316, 316, 64); g.fill(); }
  icon(g, name, 160, 160, 196, fg);
}];

const S = {
  hazard: [900, 600, (g) => {
    rr(g, 0, 0, 900, 600, 44); g.fillStyle = YEL; g.fill(); g.save(); g.clip();
    hazard(g, 0, 0, 900, 84, 58); hazard(g, 0, 516, 900, 84, 58); g.restore();
    g.fillStyle = INK; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    robot(g, 170, 330, 235);
    g.font = font(AB, 118); fit(g, 'CAUTION', AB, 140, 530); g.fillText('CAUTION', 330, 232);
    fit(g, 'ROBOT AT WORK', AB, 90, 530); g.fillText('ROBOT AT WORK', 330, 304);
    g.fillRect(330, 330, 530, 8);
    fit(g, 'YOU ARE BEING', AB, 90, 530); g.fillText('YOU ARE BEING', 330, 406);
    fit(g, 'MONITORED', AB, 140, 530); g.fillText('MONITORED', 330, 490);
  }],
  captcha: [820, 250, (g) => {
    rr(g, 2, 2, 816, 246, 20); g.fillStyle = '#f7f7f5'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#c9c7c0'; g.stroke();
    rr(g, 48, 74, 102, 102, 12); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 8; g.strokeStyle = '#8b8982'; g.stroke();
    g.strokeStyle = RED; g.lineWidth = 17; g.lineCap = 'round'; g.beginPath(); g.moveTo(68, 94); g.lineTo(130, 156); g.moveTo(130, 94); g.lineTo(68, 156); g.stroke();
    g.fillStyle = INK; g.font = '500 66px "Instrument Sans"'; g.fillText("I'm not a robot", 186, 126);
    g.fillStyle = RED; g.font = '500 40px "Instrument Sans"'; g.fillText('verification failed', 188, 182);
    robot(g, 726, 136, 116);
  }],
  chai: [430, 470, (g) => {
    g.fillStyle = '#c6512c'; rr(g, 0, 0, 430, 470, 215); g.fill();
    g.strokeStyle = PAPER; g.lineWidth = 11; g.lineCap = 'round';
    for (const x of [165, 215, 265]) { g.beginPath(); g.moveTo(x, 166); g.bezierCurveTo(x - 34, 134, x + 34, 112, x, 74); g.stroke(); }
    g.beginPath(); g.moveTo(132, 186); g.lineTo(298, 186); g.lineTo(276, 322); g.lineTo(154, 322); g.closePath(); g.fillStyle = '#f0b36c'; g.fill(); g.lineJoin = 'round'; g.stroke();
    g.fillStyle = PAPER; g.textAlign = 'center'; g.font = font(BG, 62); g.fillText('TRAINED', 215, 386); g.fillText('ON CHAI', 215, 440);
  }],
  loss: [640, 420, (g) => {
    rr(g, 0, 0, 640, 420, 30); g.fillStyle = '#1d3b8f'; g.fill();
    g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 3; for (let i = 1; i < 7; i++) { g.beginPath(); g.moveTo(40, 40 + i * 40); g.lineTo(600, 40 + i * 40); g.stroke(); }
    g.strokeStyle = YEL; g.lineWidth = 14; g.lineJoin = 'round'; g.beginPath(); g.moveTo(48, 58);
    [[90, 150], [120, 118], [160, 206], [205, 176], [255, 244], [310, 226], [370, 274], [430, 258], [500, 290], [592, 284]].forEach((p) => g.lineTo(...p)); g.stroke();
    g.fillStyle = PAPER; g.font = font(AB, 58); g.fillText('LOSS GOING', 214, 96); g.fillText('DOWN.', 214, 156);
    g.fillStyle = YEL; g.font = '64px "Covered By Your Grace"'; g.fillText('trust me', 60, 382);
  }],
  halluc: [560, 560, (g) => {
    for (let i = 9; i >= 0; i--) { g.beginPath(); g.arc(280 + Math.sin(i) * 7, 280 + Math.cos(i) * 7, 28 * (i + 1), 0, 7); g.fillStyle = i % 2 ? '#f49ac1' : '#0b7a75'; g.fill(); }
    g.beginPath(); g.ellipse(280, 280, 150, 84, 0, 0, 7); g.fillStyle = PAPER; g.fill(); g.lineWidth = 10; g.strokeStyle = INK; g.stroke();
    g.beginPath(); g.arc(280, 280, 62, 0, 7); g.fillStyle = YEL; g.fill(); g.stroke(); g.beginPath(); g.arc(280, 280, 26, 0, 7); g.fillStyle = INK; g.fill();
    g.lineWidth = 86; g.strokeStyle = INK; g.beginPath(); g.arc(280, 280, 232, 0, 7); g.stroke();
    g.fillStyle = PAPER; g.font = font(AB, 60); arcText(g, 'HALLUCINATING', 280, 280, 232, -Math.PI / 2); g.fillStyle = YEL; arcText(g, 'RESPONSIBLY', 280, 280, 232, Math.PI / 2, true);
  }],
  loop: [440, 440, (g) => {
    g.beginPath(); g.arc(220, 220, 218, 0, 7); g.fillStyle = '#efe6cf'; g.fill();
    g.lineWidth = 24; g.strokeStyle = '#0b7a75'; g.beginPath(); g.arc(220, 220, 112, 0.5, 5.9); g.stroke();
    g.fillStyle = '#0b7a75'; g.beginPath(); g.moveTo(290, 178); g.lineTo(362, 184); g.lineTo(318, 122); g.fill();
    g.beginPath(); g.arc(220, 192, 32, 0, 7); g.fill(); rr(g, 168, 232, 104, 60, 30); g.fill();
    g.fillStyle = INK; g.font = font(AB, 42); arcText(g, 'HUMAN IN THE LOOP', 220, 220, 172, -Math.PI / 2); g.font = '50px "Covered By Your Grace"'; arcText(g, '(sometimes)', 220, 220, 170, Math.PI / 2, true);
  }],
  motto: [900, 400, (g) => {
    rr(g, 0, 0, 900, 400, 28); g.fillStyle = '#17150f'; g.fill();
    [RED, YEL, '#35a36f'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(46 + i * 40, 42, 13, 0, 7); g.fill(); });
    g.font = font(VT, 78); g.fillStyle = '#8fe3a8';
    ['while (alive) {', '  learn(); build();', '  ship();', '}'].forEach((l, i) => { g.fillStyle = i === 2 ? YEL : '#8fe3a8'; g.fillText(l, 44, 136 + i * 70); });
    robot(g, 750, 270, 170);
  }],
  gpu: [600, 270, (g) => {
    rr(g, 0, 0, 600, 270, 135); g.fillStyle = '#35a36f'; g.fill();
    g.textAlign = 'center'; g.fillStyle = INK; g.font = font(BG, 104); g.fillText('GPU POOR', 300, 126); g.fillStyle = PAPER; g.fillText('PROMPT RICH', 300, 222);
  }],
  context: [700, 230, (g) => {
    rr(g, 0, 0, 700, 230, 24); g.fillStyle = PAPER; g.fill(); g.fillStyle = INK; g.font = font(AB, 47); g.fillText('CONTEXT WINDOW', 34, 74);
    rr(g, 34, 100, 632, 50, 10); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.fillStyle = RED; g.fillRect(43, 109, 590, 32);
    g.fillStyle = INK; g.font = '500 34px "Space Mono"'; g.fillText('99% full. what was I', 34, 198);
  }],
  temp: [250, 560, (g) => {
    rr(g, 0, 0, 250, 560, 40); g.fillStyle = '#f49ac1'; g.fill(); g.lineWidth = 10; g.strokeStyle = INK;
    rr(g, 96, 44, 58, 300, 29); g.fillStyle = PAPER; g.fill(); g.stroke(); g.beginPath(); g.arc(125, 360, 54, 0, 7); g.fillStyle = RED; g.fill(); g.stroke(); rr(g, 111, 130, 28, 210, 12); g.fill();
    g.fillStyle = INK; g.textAlign = 'center'; g.font = font(AB, 34); g.fillText('temperature', 125, 466); g.font = font(AB, 60); g.fillText('0.7', 125, 528);
  }],
  ship: [560, 330, (g) => {
    g.beginPath(); g.roundRect(0, 0, 560, 250, 60); g.moveTo(110, 230); g.lineTo(90, 328); g.lineTo(220, 240); g.fillStyle = RED; g.fill();
    g.fillStyle = PAPER; g.textAlign = 'center'; g.font = font(BG, 100); g.fillText('BEEP BOOP', 280, 112); g.fillText('SHIP IT', 280, 212);
  }],
  mascot: [560, 700, (g) => robot(g, 280, 268, 350, { suit: true })],
  barcode: [420, 210, (g) => {
    rr(g, 0, 0, 420, 210, 12); g.fillStyle = '#fff'; g.fill(); g.fillStyle = INK; let x = 26; for (let i = 0; x < 388; i++) { const w = 3 + (i * 7919 % 4) * 3; g.fillRect(x, 24, w, 112); x += w + 4 + (i * 31 % 3) * 3; }
    g.font = '500 34px "Space Mono"'; g.textAlign = 'center'; g.fillText('PR-12  DO NOT RETRAIN', 210, 180, 380);
  }],
  acc: [660, 300, (g) => {
    rr(g, 0, 0, 660, 300, 24); g.fillStyle = '#f49ac1'; g.fill(); g.fillStyle = INK; g.font = font(AB, 150); g.fillText('99.9%', 34, 156); g.font = font(AB, 50); g.fillText('ACCURACY*', 40, 216); g.font = '46px "Covered By Your Grace"'; g.fillText('*on the training data', 40, 268);
  }],
  gpt: [860, 300, (g) => {
    rr(g, 0, 0, 860, 300, 40); g.fillStyle = '#0b7a75'; g.fill(); g.fillStyle = PAPER; g.font = font(AB, 62); g.fillText('AS A LARGE', 270, 92); g.fillText('LANGUAGE MODEL,', 270, 162, 556); g.fillStyle = YEL; g.font = '78px "Covered By Your Grace"'; g.fillText('I need caffeine', 270, 246); robot(g, 136, 166, 170);
  }],
  eye: [820, 190, (g) => {
    hazard(g, 0, 0, 820, 190, 46); rr(g, 34, 34, 752, 122, 12); g.fillStyle = INK; g.fill(); g.fillStyle = YEL; g.font = font(VT, 92); g.textAlign = 'center'; g.fillText('SMILE, YOU ARE A DATASET', 410, 124, 710);
  }],
  claude: badge('claude', '#faf4ea', ICONS.claude.hex),
  antigravity: [320, 320, (g) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(160, 160, 158, 0, 7); g.fill(); g.drawImage(antigravity, 62, 56, 196, 196); }],
  flutter: badge('flutter', '#fff', '#02569B'),
  python: badge('python', '#3776AB', '#ffd94a'), pytorch: badge('pytorch', '#fff', ICONS.pytorch.hex), hf: badge('huggingface', ICONS.huggingface.hex, '#2b2622'),
  langchain: badge('langchain', '#10302f', '#dff3ef', 'sq'), langgraph: badge('langgraph', '#fff', '#10302f'), docker: badge('docker', '#fff', '#1d63ed', 'sq'),
  github: badge('github', '#181717', '#fff'), fastapi: badge('fastapi', ICONS.fastapi.hex, '#fff', 'sq'), react: badge('react', '#20232a', ICONS.react.hex), n8n: badge('n8n', '#fff', '#ea4b71', 'sq'),
};

// name, centre x, centre y, scale, degrees. The lid is 4096 x 2690.
const PLACED = [
  ['temp', 170, 660, 0.86, -5], ['loop', 330, 300, 0.95, -12], ['fastapi', 640, 180, 0.72, 8], ['loss', 1010, 350, 1.02, -5], ['react', 1420, 150, 0.6, 0], ['ship', 1760, 330, 1.0, 6], ['docker', 2160, 190, 0.86, -8],
  ['gpu', 2590, 210, 0.98, 4], ['langgraph', 2960, 480, 0.8, 0], ['hazard', 3560, 390, 1.02, -4],
  ['barcode', 330, 1110, 1.1, 7], ['mascot', 1080, 1180, 1.35, -4], ['halluc', 2080, 1040, 1.25, 5], ['context', 2540, 620, 0.98, -6], ['pytorch', 1600, 740, 1.15, 0],
  ['captcha', 3560, 880, 1.0, 3], ['python', 3290, 1240, 1.0, -6], ['hf', 3660, 1230, 1.06, 10], ['langchain', 2810, 1130, 1.12, 12], ['chai', 3850, 1580, 0.96, 9],
  ['github', 3470, 1590, 0.94, 0], ['n8n', 360, 1500, 1.0, -10], ['flutter', 2880, 2400, 1.0, 8], ['acc', 1660, 1590, 1.02, -5], ['claude', 3295, 1900, 1.04, -8], ['antigravity', 3650, 1965, 0.98, 6], ['motto', 3480, 2355, 1.02, -3],
];

function stick(g, [w, h, paint], x, y, k, deg) {
  if (!k) return;
  const b = 17, W = w + b * 2 + 4, H = h + b * 2 + 4;
  const art = canvas(W, H, (c) => { c.translate(b + 2, b + 2); paint(c); });
  const cut = canvas(W, H, (c) => {
    for (let i = 0; i < 28; i++) c.drawImage(art, Math.cos(i / 28 * 6.283) * b, Math.sin(i / 28 * 6.283) * b);
    c.globalCompositeOperation = 'source-in'; c.fillStyle = '#fdfcf8'; c.fillRect(0, 0, W, H);
  });
  g.save(); g.translate(x, y); g.rotate(deg * Math.PI / 180); g.scale(k, k);
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 16; g.shadowOffsetX = -5; g.shadowOffsetY = 8;
  g.drawImage(cut, -W / 2, -H / 2); g.shadowColor = 'transparent'; g.drawImage(art, -W / 2, -H / 2);
  g.restore();
}

export function paintLid(scale = 1) {
  const W = 4096 * scale, H = 2690 * scale;
  const layer = canvas(W, H, (g) => {
    g.scale(scale, scale);
    for (const [n, x, y, k, d] of PLACED) stick(g, S[n], x, y, k, d);
    // extra stickers that only show once the folder is moved away
    stick(g, [760, 300, (c) => { rr(c, 0, 0, 760, 300, 22); c.fillStyle = '#efe6cf'; c.fill(); c.fillStyle = INK; c.font = font(AB, 66); c.fillText('IT WORKED IN', 40, 104); c.fillText('THE NOTEBOOK', 40, 176); c.fillStyle = RED; c.font = '72px "Covered By Your Grace"'; c.fillText('famous last words', 42, 258); }], 600, 2010, 1.2, -7);
    stick(g, [620, 330, (c) => { rr(c, 0, 0, 620, 330, 165); c.fillStyle = '#1d3b8f'; c.fill(); c.textAlign = 'center'; c.fillStyle = PAPER; c.font = font(BG, 92); c.fillText('POWERED BY', 310, 140); c.fillStyle = YEL; c.fillText('DIET COLA', 310, 240); }], 1500, 2090, 1.2, 5);
    stick(g, [560, 420, (c) => { rr(c, 0, 0, 560, 420, 30); c.fillStyle = RED; c.fill(); c.fillStyle = PAPER; c.font = font(AB, 74); c.fillText('MY AGENT', 42, 112); c.fillText('HAS AN', 42, 194); c.fillStyle = INK; c.fillText('AGENT', 42, 276); c.font = '64px "Covered By Your Grace"'; c.fillStyle = PAPER; c.fillText('send help', 44, 366); }], 2520, 1800, 1.2, -4);
    stick(g, S.gpt, 2170, 2400, 1.0, 3);
    stick(g, S.eye, 780, 2480, 0.9, -4);
  });
  const map = canvas(W, H, (g) => {
    const l = g.createLinearGradient(0, 0, W, H); l.addColorStop(0, '#a4a7ac'); l.addColorStop(1, '#8d9095'); g.fillStyle = l; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) { g.fillStyle = `rgba(${y * 7919 % 17 > 8 ? '255,255,255' : '0,0,0'},${(y * 104729 % 23) / 900})`; g.fillRect(0, y, W, 1.4); }
    g.drawImage(layer, 0, 0);
    // the unit badge, where a brand name would be
    g.scale(scale, scale); g.fillStyle = '#e9eaec'; rr(g, 3790, 2560, 240, 74, 10); g.fill(); g.fillStyle = '#33353a'; g.font = font(AB, 46); g.textAlign = 'center'; g.fillText('PR-12', 3910, 2614);
  });
  const gloss = canvas(W / 4, H / 4, (g, w, h) => {
    g.drawImage(layer, 0, 0, w, h); g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgb(0,95,0)'; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-over'; g.fillStyle = 'rgb(0,150,0)'; g.fillRect(0, 0, w, h);
  });
  return { map, gloss };
}

// One small playable demo per project. Everything runs in the visitor's browser on sample data.
// Each function gets its box (el) and say(text), which makes the robot in the taskbar talk.
const h = (s) => { const t = document.createElement('template'); t.innerHTML = s.trim(); return t.content; };
const nap = (ms) => new Promise((r) => setTimeout(r, matchMedia('(prefers-reduced-motion:reduce)').matches ? Math.min(ms, 60) : ms));

// a robot face that can vary, for the ID check
export const face = (o = {}) => `<svg viewBox="0 0 120 124" aria-hidden="true"><path d="${o.left ? 'M52 28V16L38 8' : 'M68 28V16l14-8'}" stroke="#17150f" stroke-width="4" fill="none"/><circle cx="${o.left ? 35 : 85}" cy="8" r="7" fill="${o.bulb || '#e8402a'}" stroke="#17150f" stroke-width="3"/><g stroke="#17150f" stroke-width="3.5"><rect x="4" y="54" width="14" height="28" rx="5" fill="${o.ear || '#f7b90c'}"/><rect x="102" y="54" width="14" height="28" rx="5" fill="${o.ear || '#f7b90c'}"/><rect x="14" y="27" width="92" height="82" rx="${o.round || 20}" fill="${o.skin || '#f3efe4'}"/></g><rect x="24" y="45" width="72" height="32" rx="16" fill="#17150f"/><circle cx="44" cy="61" r="${o.eyeL || 8}" fill="${o.eye || '#ffc61a'}"/><circle cx="76" cy="61" r="${o.eyeR || 8}" fill="${o.eye || '#ffc61a'}"/><path d="${o.flat ? 'M46 94h28' : o.sad ? 'M46 97q14-9 28 0' : 'M46 91q14 9 28 0'}" stroke="#17150f" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

// ---------------------------------------------------------------- AgentDB
function agentdb(el, say) {
  const people = [['Asha', 'Bengaluru'], ['Ravi', 'Chennai'], ['Meera', 'Bengaluru'], ['Dev', 'Hyderabad'], ['Isha', 'Chennai']], price = { cola: 40, coffee: 30, dosa: 60, samosa: 15 }, months = ['Apr', 'May', 'Jun', 'Jul'];
  const orders = [[0, 'dosa', 3, 'Apr'], [1, 'cola', 4, 'Apr'], [2, 'samosa', 6, 'Apr'], [3, 'coffee', 5, 'May'], [0, 'cola', 5, 'May'], [4, 'dosa', 4, 'May'], [2, 'dosa', 6, 'Jun'], [1, 'coffee', 4, 'Jun'], [3, 'cola', 7, 'Jun'], [4, 'samosa', 8, 'Jun'], [0, 'dosa', 2, 'Jun'], [2, 'cola', 9, 'Jul'], [1, 'dosa', 5, 'Jul'], [4, 'cola', 6, 'Jul'], [3, 'samosa', 4, 'Jul']];
  const sum = (key, rows = orders, val = (o) => o[2] * price[o[1]]) => { const m = {}; rows.forEach((o) => { const k = key(o); m[k] = (m[k] || 0) + val(o); }); return Object.entries(m); };
  const big = (a) => a.sort((x, y) => y[1] - x[1]);
  const Q = [
    { q: 'Who spent the most in June?', use: ['customers.name', 'orders.month', 'orders.qty', 'items.price'], sql: "SELECT c.name, SUM(o.qty * i.price) AS spent\nFROM orders o\nJOIN customers c ON c.id = o.customer_id\nJOIN items i ON i.name = o.item\nWHERE o.month = 'Jun'\nGROUP BY c.name\nORDER BY spent DESC;", run: () => big(sum((o) => people[o[0]][0], orders.filter((o) => o[3] === 'Jun'))), tell: (r) => `${r[0][0]} spent the most in June: ₹${r[0][1]}. That is ₹${r[0][1] - r[1][1]} more than ${r[1][0]}.`, unit: '₹' },
    { q: 'What sells best?', use: ['orders.item', 'orders.qty'], sql: 'SELECT item, SUM(qty) AS sold\nFROM orders\nGROUP BY item\nORDER BY sold DESC;', run: () => big(sum((o) => o[1], orders, (o) => o[2])), tell: (r) => `${r[0][0][0].toUpperCase() + r[0][0].slice(1)} wins with ${r[0][1]} sold. The robot is not surprised.`, unit: '' },
    { q: 'How are sales moving?', use: ['orders.month', 'orders.qty', 'items.price'], sql: 'SELECT o.month, SUM(o.qty * i.price) AS sales\nFROM orders o\nJOIN items i ON i.name = o.item\nGROUP BY o.month;', run: () => { const s = Object.fromEntries(sum((o) => o[3])); return months.map((m) => [m, s[m]]); }, tell: (r) => `Sales went from ₹${r[0][1]} in April to ₹${r[3][1]} in July.`, unit: '₹', line: true },
    { q: 'Which city spends more?', use: ['customers.city', 'orders.qty', 'items.price'], sql: 'SELECT c.city, SUM(o.qty * i.price) AS spent\nFROM orders o\nJOIN customers c ON c.id = o.customer_id\nJOIN items i ON i.name = o.item\nGROUP BY c.city\nORDER BY spent DESC;', run: () => big(sum((o) => people[o[0]][1])), tell: (r) => `${r[0][0]} leads with ₹${r[0][1]}, then ${r[1][0]} with ₹${r[1][1]}.`, unit: '₹' },
  ];
  const T = { customers: ['id', 'name', 'city'], orders: ['customer_id', 'item', 'qty', 'month'], items: ['name', 'price'] };
  el.append(h(`<div class="db">
    <div class="asks">${Q.map((q, i) => `<button data-i="${i}">${q.q}</button>`).join('')}</div>
    <div class="tables"><b>canteen.db</b>${Object.entries(T).map(([t, c]) => `<div class="tb"><i>${t}</i>${c.map((x) => `<span data-c="${t}.${x}">${x}</span>`).join('')}</div>`).join('')}</div>
    <div class="term"><ol>${['Read schema', 'Write SQL', 'Run it', 'Draw chart', 'Explain'].map((s) => `<li>${s}</li>`).join('')}</ol><pre></pre></div>
    <div class="out"><svg viewBox="0 0 400 250" role="img"></svg><p></p></div></div>`));
  const pre = el.querySelector('pre'), svg = el.querySelector('svg'), p = el.querySelector('.out p'), li = [...el.querySelectorAll('li')], btns = [...el.querySelectorAll('.asks button')]; let job = 0;
  const chart = (r, q) => {
    const max = Math.max(...r.map((x) => x[1])), w = 400 / r.length, y = (v) => 205 - v / max * 160;
    svg.setAttribute('aria-label', r.map((x) => x.join(' ')).join(', '));
    svg.innerHTML = q.line ? `<polyline class="ln" pathLength="1" points="${r.map((x, i) => `${w * i + w / 2},${y(x[1])}`).join(' ')}"/>` + r.map((x, i) => `<circle cx="${w * i + w / 2}" cy="${y(x[1])}" r="7"/><text x="${w * i + w / 2}" y="${y(x[1]) - 16}">${q.unit}${x[1]}</text><text x="${w * i + w / 2}" y="236">${x[0]}</text>`).join('')
      : r.map((x, i) => `<rect class="${i ? '' : 'top'}" style="animation-delay:${i * 80}ms" x="${w * i + w * 0.16}" y="${y(x[1])}" width="${w * 0.68}" height="${205 - y(x[1])}" rx="5"/><text x="${w * i + w / 2}" y="${y(x[1]) - 9}">${q.unit}${x[1]}</text><text x="${w * i + w / 2}" y="236">${x[0]}</text>`).join('');
  };
  async function ask(i) {
    const me = ++job, q = Q[i], live = () => me === job; btns.forEach((b, k) => b.classList.toggle('on', k === i)); li.forEach((x) => (x.className = '')); pre.textContent = ''; svg.innerHTML = ''; p.textContent = ''; el.querySelectorAll('[data-c]').forEach((c) => c.classList.remove('on'));
    const go = (n) => li.forEach((x, k) => (x.className = k < n ? 'done' : k === n ? 'now' : '')); say('Let me look at your tables first.');
    go(0); for (const c of q.use) { await nap(130); if (!live()) return; el.querySelector(`[data-c="${c}"]`).classList.add('on'); } await nap(250); if (!live()) return;
    go(1); for (let k = 0; k <= q.sql.length; k += 4) { pre.textContent = q.sql.slice(0, k); await nap(12); if (!live()) return; } pre.textContent = q.sql;
    go(2); await nap(380); if (!live()) return; const r = q.run(); go(3); chart(r, q); await nap(650); if (!live()) return; go(4); p.textContent = q.tell(r); await nap(200); if (live()) { go(5); say('No SQL was harmed. Or typed by you.'); }
  }
  btns.forEach((b, i) => { b.onclick = () => ask(i); }); return { start: () => ask(0) };
}

// ---------------------------------------------------------------- Qwen fine-tune
function qwen(el, say) {
  const lines = [[0, 'Prasanna is a common name in India. It can mean many things.'], [28, 'Prasanna is a person who may or may not build things.'], [58, 'Prasanna builds AI agents.'], [88, 'Prasanna builds AI agents, ships them, and runs on Diet Coke.']];
  el.append(h(`<div class="qw"><div class="model"><div class="bits" role="group" aria-label="Precision"><button data-b="16">16-bit</button><button data-b="4" class="on">4-bit</button></div>
    <div class="grid">${Array.from({ length: 96 }, (_, i) => `<i style="--o:${(0.35 + (i * 37 % 60) / 100).toFixed(2)}"></i>`).join('')}</div><div class="lora">${'<i></i>'.repeat(8)}</div><p class="cap"><span>frozen model</span><span>adapter</span></p>
    <div class="mem"><span>GPU memory</span><div><i></i></div><b></b></div></div>
    <div class="train"><svg viewBox="0 0 460 170" aria-hidden="true"><path d="M10 160H450M10 160V10" class="ax"/><path class="ghost"/><path class="loss"/><circle r="8"/></svg>
    <label>Training <input type="range" min="0" max="100" value="0" aria-label="Training progress"><output>0%</output></label><button class="go">Train it</button>
    <div class="chat"><p class="u">Describe Prasanna in one line.</p><p class="a"></p></div></div></div>`));
  const $ = (s) => el.querySelector(s), rg = $('input'), box = $('.qw'), loss = (x) => 22 + 128 * (1 - Math.exp(-x / 26)) + Math.sin(x * 0.9) * 5 * Math.exp(-x / 50), pt = (x) => `${10 + x * 4.4},${loss(x).toFixed(1)}`; let bits = 4, run = 0;
  $('.ghost').setAttribute('d', 'M' + Array.from({ length: 101 }, (_, i) => pt(i)).join('L'));
  const set = (v) => { rg.value = v; $('output').textContent = Math.round(v) + '%'; $('.loss').setAttribute('d', 'M' + Array.from({ length: Math.max(2, Math.floor(v) + 1) }, (_, i) => pt(i)).join('L')); const [x, y] = pt(Math.floor(v)).split(','); $('circle').setAttribute('cx', x); $('circle').setAttribute('cy', y); box.style.setProperty('--t', v / 100); $('.a').textContent = [...lines].reverse().find((l) => v >= l[0])[1]; };
  const mem = (over) => { $('.mem i').style.width = over ? '100%' : bits === 4 ? '36%' : '92%'; $('.mem b').textContent = over ? 'out of memory' : bits === 4 ? 'fits' : 'nearly full'; box.classList.toggle('oom', !!over); box.classList.toggle('b16', bits === 16); };
  el.querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => { bits = +b.dataset.b; run++; el.querySelectorAll('[data-b]').forEach((x) => x.classList.toggle('on', x === b)); mem(); set(0); say(bits === 4 ? 'Smaller numbers, same model. Now there is room to learn.' : 'Full size. Brave. Press train and see.'); }; });
  const block = () => { mem(true); set(0); say('CUDA out of memory. Classic. Switch to 4-bit.'); };
  rg.oninput = () => { run++; if (bits === 16) return block(); set(+rg.value); };
  $('.go').onclick = async () => { const me = ++run; if (bits === 16) return block(); say('Only the bright strip is learning. The rest stays frozen.'); for (let v = 0; v <= 100; v += 1) { if (me !== run) return; set(v); await nap(32); } say('Done. It finally knows who made it.'); };
  mem(); set(0); return {};
}

// ---------------------------------------------------------------- CrawlNews
function crawlnews(el, say) {
  const N = [['Robot learns to make dosa, burns only three', 'a'], ['City library stays open past midnight for exams', 'b'], ['Dosa robot succeeds after three burnt tries', 'a', 0], ['You will not believe this charger trick', 'c', 'off'], ['Students build a tea stall that runs on sunlight', 'd'], ['Midnight library hours begin for exam week', 'b', 1], ['Local uncle declares the moon flat', 'e', 'bad'], ['Machine masters breakfast, blames the pan', 'a', 0]];
  const A = [['Orchestrator', 'gives the orders'], ['Collector', 'reads the feeds'], ['Twin spotter', 'removes copies'], ['Filter', 'drops the noise'], ['Fact checker', 'asks for sources'], ['Editor', 'writes it short']], col = ['#f7b90c', '#5f9fb8', '#e2946d', '#8fb98a', '#c9462c', '#b79ad1'];
  el.append(h(`<div class="cn"><div class="crew">${A.map((a, i) => `<div>${face({ ear: col[i], bulb: col[i], left: i % 2 })}<b>${a[0]}</b><span>${a[1]}</span></div>`).join('')}</div>
    <div class="desk2">${N.map((n, i) => `<div class="hl" style="--r:${(i * 37 % 7) - 3}deg">${n[0]}<em></em></div>`).join('')}</div>
    <div class="paper"><h3>The Daily Crawl</h3><p class="ed">printed by six robots</p><div class="cols"></div></div><button class="go">Run another cycle</button></div>`));
  const hl = [...el.querySelectorAll('.hl')], crew = [...el.querySelectorAll('.crew > div')], cols = el.querySelector('.cols'), paper = el.querySelector('.paper'), btn = el.querySelector('.go'); let job = 0;
  const story = [['Robot makes dosa', 'Three pans were lost. Breakfast was not. Three reports, one story.'], ['Library beats midnight', 'Doors stay open late through exam week. Two reports agree.'], ['Tea, by sunlight', 'A student stall boils water without a plug.']];
  async function run() {
    const me = ++job, live = () => me === job, on = (i) => crew.forEach((c, k) => c.classList.toggle('on', k === i)); btn.disabled = true; hl.forEach((x) => { x.className = 'hl'; x.querySelector('em').textContent = ''; }); cols.innerHTML = ''; paper.classList.remove('in');
    const stamp = (i, c, t) => { hl[i].classList.add(c); hl[i].querySelector('em').textContent = t; };
    on(0); say('Fifteen minutes are up. Everyone to work.'); await nap(700); if (!live()) return;
    on(1); for (const x of hl) { x.classList.add('in'); await nap(110); if (!live()) return; } say('Eight headlines in. Some look familiar.'); await nap(600); if (!live()) return;
    on(2); for (let i = 0; i < N.length; i++) if (typeof N[i][2] === 'number') { stamp(i, 'dup', 'same story'); await nap(320); if (!live()) return; } await nap(300);
    on(3); stamp(3, 'dup', 'off topic'); await nap(650); if (!live()) return; on(4); stamp(6, 'dup', 'no source'); say('The moon is not flat. I checked.'); await nap(850); if (!live()) return;
    on(5); paper.classList.add('in'); for (const s of story) { cols.append(h(`<div><h4>${s[0]}</h4><p>${s[1]}</p></div>`)); await nap(380); if (!live()) return; } on(-1); btn.disabled = false; say('Eight headlines became three stories. You are welcome.');
  }
  btn.onclick = run; return { start: run };
}

// ---------------------------------------------------------------- RentYourMate
function rentyourmate(el, say) {
  const base = [{ ear: '#1c8b62', round: 34 }, { ear: '#3f6fb5', left: true, eye: '#8fe3ff' }, { ear: '#d8482f', skin: '#ffe2b8' }, { ear: '#8a5bb0', round: 12, eyeR: 11 }, { ear: '#f3b54a', skin: '#d9ecdf', flat: true }], names = ['Nila-7', 'Bolt-22', 'Sage-3', 'Pixel-90', 'Mint-5'];
  const twist = [null, { left: false }, null, { eyeR: 8, round: 34 }, { ear: '#d8482f' }], why = ['', 'The antenna leans the other way.', '', 'Different head, different eye.', 'Those are not the same ears.'];
  el.append(h(`<div class="rm"><div class="cards"><figure class="idc"><figcaption>ID photo</figcaption><div></div><b></b></figure><figure class="self"><figcaption>Live selfie</figcaption><div></div><b>just now</b></figure></div>
    <div class="ask"><p>Same person?</p><button data-a="1">Yes, verify</button><button data-a="0" class="no">No, block</button><button class="nx" hidden>Next profile</button></div>
    <div class="esc"><b>Payment</b><ol><li>With you</li><li>Held in escrow</li><li>Released</li></ol><i class="coin">₹</i><p></p><button class="rel" hidden>They met. Release it</button></div><p class="sc"></p></div>`));
  const $ = (s) => el.querySelector(s), box = $('.rm'); let i = 0, ok = 0, n = 0;
  const pay = (k, t) => { box.dataset.pay = k; $('.esc p').textContent = t; el.querySelectorAll('.esc li').forEach((l, j) => l.classList.toggle('on', j === k)); };
  const show = () => { $('.idc div').innerHTML = face(base[i]); $('.self div').innerHTML = face({ ...base[i], ...(twist[i] || {}) }); $('.idc b').textContent = names[i]; box.dataset.r = ''; el.querySelectorAll('[data-a]').forEach((b) => { b.hidden = false; }); $('.nx').hidden = true; $('.rel').hidden = true; $('.ask p').textContent = 'Same person?'; pay(0, 'Nothing moves until the check is done.'); };
  el.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => {
    const same = !twist[i], yes = b.dataset.a === '1', right = same === yes; n++; if (right) ok++; el.querySelectorAll('[data-a]').forEach((x) => { x.hidden = true; }); box.dataset.r = same ? 'same' : 'diff'; $('.sc').textContent = `${ok} of ${n} right`;
    $('.ask p').textContent = same ? (right ? 'Verified.' : 'They were the same person.') : (right ? 'Blocked. ' : 'That one got past you. ') + why[i];
    if (same && right) { pay(1, 'Locked. Neither side can touch it yet.'); $('.rel').hidden = false; say('Money goes in the box. The box is patient.'); } else { $('.nx').hidden = false; say(right ? 'Good eye. Nobody gets booked with a fake ID.' : 'This is why the app checks before anyone can book.'); }
  }; });
  $('.rel').onclick = () => { pay(2, 'The booking happened, so the companion is paid.'); $('.rel').hidden = true; $('.nx').hidden = false; say('Everyone met. Everyone got home. Paid.'); };
  $('.nx').onclick = () => { i = (i + 1) % base.length; show(); }; show(); return {};
}

// ---------------------------------------------------------------- Trust-CV
function trustcv(el, say) {
  const W = 24, H = 16, P = ['#151a0d', '#3c4726', '#66753d', '#9db05a', '#d8f05e', '#5a6b77', '#c9d3b0', '#ff5b3d'], names = ['harbour', 'field', 'road', 'hangar'];
  const paint = [(x, y) => (y > 10 + Math.sin(x) * 0.7 ? 5 : y > 7 && x > 5 && x < 15 && y > 7 + Math.abs(x - 10) * 0.2 ? 0 : x === 10 && y > 2 ? 0 : y < 3 && x > 17 ? 4 : 6), (x, y) => (y < 5 ? 6 : (x + y) % 5 < 2 ? 2 : 3), (x, y) => (Math.abs(x - 12) < 1 + y * 0.42 ? (Math.abs(x - 12) < 0.6 && y % 4 < 2 ? 4 : 0) : y < 4 ? 6 : 2), (x, y) => (y < 4 ? 5 : y > 12 ? 1 : x > 4 && x < 19 ? (y < 6 ? 0 : x > 8 && x < 15 ? 0 : 2) : 1)];
  const orig = paint.map((f) => Uint8Array.from({ length: W * H }, (_, i) => f(i % W, i / W | 0))), cur = orig.map((a) => a.slice()); let signed = null;
  el.append(h(`<div class="tc"><p class="big" role="status">Chain intact</p><div class="chain">${names.map((n, i) => `<div class="fr" data-i="${i}"><canvas width="${W}" height="${H}" role="img" aria-label="${n} picture, click to edit a pixel"></canvas><b>${n}</b><code></code><span></span></div>`).join('')}</div>
    <div class="tl"><button class="go">Edit a pixel for me</button><button class="fix">Restore the originals</button><p>Paint on any picture. The code under it is a real SHA-256 fingerprint, and each one includes the fingerprint before it.</p></div></div>`));
  const fr = [...el.querySelectorAll('.fr')], draw = (i) => { const g = fr[i].firstChild.getContext('2d'); cur[i].forEach((v, k) => { g.fillStyle = P[v]; g.fillRect(k % W, k / W | 0, 1, 1); }); };
  const sha = async (s) => { const b = new TextEncoder().encode(s); if (crypto.subtle) return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join(''); let a = 0x811c9dc5; for (const x of b) a = Math.imul(a ^ x, 0x01000193) >>> 0; return a.toString(16).padStart(12, '0'); };
  let tick = 0;
  async function check() {
    const me = ++tick; let prev = 'start'; const hs = []; for (const a of cur) hs.push((prev = await sha(prev + a.join('')))); if (me !== tick) return; if (!signed) signed = hs;
    const bad = hs.findIndex((x, i) => x !== signed[i]); let edits = 0;
    fr.forEach((f, i) => { const own = cur[i].reduce((n, v, k) => n + (v !== orig[i][k]), 0); edits += own; f.querySelector('code').textContent = hs[i].slice(0, 6) + ' ' + hs[i].slice(6, 12); f.dataset.s = bad < 0 || i < bad ? 'ok' : own ? 'bad' : 'after'; f.querySelector('span').textContent = bad < 0 || i < bad ? 'verified' : own ? `${own} pixel${own > 1 ? 's' : ''} changed` : 'cannot be trusted'; });
    el.querySelector('.big').textContent = bad < 0 ? 'Chain intact' : `Someone touched the ${names[bad]}`; el.querySelector('.tc').classList.toggle('broken', bad >= 0); return edits;
  }
  const edit = async (i, k) => { if (cur[i][k] === 7) return; cur[i][k] = 7; draw(i); await check(); say(i < 3 ? 'One pixel. Everything after it lost my trust.' : 'I saw that.'); };
  fr.forEach((f, i) => { const c = f.firstChild; draw(i); const at = (e) => { const x = Math.floor(e.offsetX / c.clientWidth * W), y = Math.floor(e.offsetY / c.clientHeight * H); if (x >= 0 && y >= 0 && x < W && y < H) edit(i, y * W + x); }; c.onpointerdown = at; c.onpointermove = (e) => { if (e.buttons) at(e); }; });
  let nth = 0; el.querySelector('.go').onclick = () => { const s = [[1, 200], [2, 130], [0, 90], [3, 260]][nth++ % 4]; cur[s[0]][s[1]] = 7; draw(s[0]); check(); say('A tiny edit. Look what it does to the rest.'); };
  el.querySelector('.fix').onclick = () => { orig.forEach((a, i) => { cur[i].set(a); draw(i); }); check(); say('Same pixels, same fingerprints. Trust restored.'); };
  check(); return {};
}

// ---------------------------------------------------------------- SATQuery
function satquery(el, say) {
  const W = 192, H = 120, cls = new Uint8Array(W * H), NAME = ['forest', 'farmland', 'river water', 'a city', 'bare soil', 'farmland'], hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return s - Math.floor(s); };
  const bot = (x, y) => { const u = (x - 46) / 15, v = (y - 82) / 13; if (Math.abs(u) > 1.25 || v < -1.6 || v > 1) return false; if (Math.abs(u - 0.15) < 0.07 && v < -1) return true; if (Math.abs(u) > 1) return Math.abs(v) < 0.35; if (Math.abs(v) > 1) return false; return !((Math.hypot(u - 0.42, (v + 0.2) * 0.9) < 0.23) || (Math.hypot(u + 0.42, (v + 0.2) * 0.9) < 0.23) || (Math.abs(v - 0.55) < 0.1 && Math.abs(u) < 0.4)); };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const r = 104 + Math.sin(y * 0.055) * 20 + Math.sin(y * 0.14) * 5; let c = x < 92 && y > 50 ? 1 : x > 138 && y < 58 ? 3 : y < 46 + Math.sin(x * 0.12) * 5 ? 0 : 1; if (x > 146 && y > 86) c = 4; if (Math.abs(x - r) < 6 + Math.sin(y * 0.09) * 2) c = 2; if (c === 1 && bot(x, y)) c = 5; cls[y * W + x] = c; }
  const PAL = { eye: [[44, 84, 52], [140, 146, 74], [46, 88, 104], [150, 146, 140], [170, 132, 92], [138, 145, 76]], ir: [[176, 28, 48], [226, 96, 84], [16, 26, 58], [96, 176, 186], [196, 186, 140], [255, 214, 96]], wet: [[30, 74, 90], [70, 96, 84], [90, 226, 255], [40, 38, 52], [58, 44, 42], [84, 106, 84]] };
  const farm = Math.round(cls.reduce((n, c) => n + (c === 1 || c === 5), 0) / cls.length * 100);
  const Q = [['Is there any water?', 'wet', [2], 'Yes. One river, running top to bottom.'], ['Where is the city?', 'eye', [3], 'Top right corner, on the east bank.'], ['How much is farmland?', 'ir', [1, 5], `About ${farm}% of this image.`], ['Anything strange here?', 'ir', [5], 'A crop shaped like a robot. Your eyes miss it. Infrared does not.']];
  el.append(h(`<div class="sq"><div class="map"><canvas width="${W}" height="${H}" role="img" aria-label="Drawn satellite image with forest, farms, a river and a city"></canvas><i class="bx" hidden></i></div><div class="bands" role="group" aria-label="Satellite band"><button data-b="eye" class="on">What you see</button><button data-b="ir">Infrared</button><button data-b="wet">Water band</button></div>
    <div class="qa"><div class="log" aria-live="polite"><p class="a">Ask me about this place, or tap anywhere on the map.</p></div><div class="qs">${Q.map((q, i) => `<button data-q="${i}">${q[0]}</button>`).join('')}</div></div></div>`));
  const $ = (s) => el.querySelector(s), cv = $('canvas'), g = cv.getContext('2d'), log = $('.log');
  const band = (b) => { const d = g.createImageData(W, H); cls.forEach((c, i) => { const x = i % W, y = i / W | 0, p = PAL[b][c]; let k = 0.86 + hash(x, y) * 0.24; if (c === 1 || c === 5) k *= (x / 13 | 0) % 2 === (y / 11 | 0) % 2 ? 1 : 0.86; if (c === 3) k *= x % 7 === 0 || y % 6 === 0 ? 0.55 : 1; if (c === 0) k *= 0.8 + hash(x >> 1, y >> 1) * 0.35; d.data.set([p[0] * k, p[1] * k, p[2] * k, 255], i * 4); }); g.putImageData(d, 0, 0); el.querySelectorAll('[data-b]').forEach((x) => x.classList.toggle('on', x.dataset.b === b)); };
  const mark = (set) => { let a = W, b = H, c = 0, d = 0; cls.forEach((v, i) => { if (set.includes(v)) { const x = i % W, y = i / W | 0; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } }); const s = $('.bx'); s.hidden = false; Object.assign(s.style, { left: a / W * 100 + '%', top: b / H * 100 + '%', width: (c - a + 1) / W * 100 + '%', height: (d - b + 1) / H * 100 + '%' }); };
  const put = (q, a) => { log.append(h(`<p class="u">${q}</p><p class="a">${a}</p>`)); while (log.children.length > 4) log.firstChild.remove(); };
  el.querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => { band(b.dataset.b); $('.bx').hidden = true; say({ eye: 'Pretty. Not very informative.', ir: 'Healthy plants glow in infrared. Look at the bottom left.', wet: 'Everything wet lights up.' }[b.dataset.b]); }; });
  el.querySelectorAll('[data-q]').forEach((b) => { b.onclick = () => { const q = Q[b.dataset.q]; band(q[1]); mark(q[2]); put(q[0], q[3]); say(+b.dataset.q === 3 ? 'I have no idea how that got there.' : 'I picked the band that shows it best.'); }; });
  cv.onclick = (e) => { const x = Math.floor(e.offsetX / cv.clientWidth * W), y = Math.floor(e.offsetY / cv.clientHeight * H), c = cls[Math.min(H - 1, y) * W + Math.min(W - 1, x)]; const s = $('.bx'); s.hidden = false; Object.assign(s.style, { left: (x - 5) / W * 100 + '%', top: (y - 5) / H * 100 + '%', width: '6%', height: '9%' }); put('What is this?', `That looks like ${NAME[c]}.`); };
  band('eye'); return {};
}

// ---------------------------------------------------------------- FAKEO
function fakeo(el, say) {
  const POSTS = [['ChaiLover99', 'SCIENTISTS SHOCKED!!! Chai fixes every bug in your code. Doctors HATE this trick.', 1], ['Campus Desk', 'The college library will stay open until 10 pm during exam week, the registrar said on Monday.', 0], ['Forwarded many times', 'Send this to 10 groups or your phone will EXPLODE tonight!!', 1], ['City Transport', 'Bus route 12 will be diverted for road work until Friday, according to the transport office.', 0], ['TruthRobot', 'BREAKING!! Robot elected class monitor, refuses to monitor itself. Share before they DELETE this!', 1]];
  const BAIT = /shocked|hate|trick|every|send this|explode|breaking|share|delete/i, SRC = /\b(said|according|registrar|office)\b/i;
  const judge = (t) => { const w = t.split(/\s+/), caps = w.filter((x) => /^[A-Z]{4,}/.test(x)).length, bang = (t.match(/!/g) || []).length, bait = w.filter((x) => BAIT.test(x)).length, src = SRC.test(t); const m = [['Shouting', Math.min(1, caps * 0.34 + bang * 0.17)], ['Bait words', Math.min(1, bait * 0.3)], ['No source', src ? 0.05 : 0.95]]; return { m, s: Math.round(100 * Math.min(0.97, m[0][1] * 0.35 + m[1][1] * 0.3 + m[2][1] * 0.35)) }; };
  el.append(h(`<div class="fk"><div class="ph2"><div class="post"><b></b><p></p><i class="stamp"></i></div><div class="vote"><button data-v="0" class="r">Real</button><button data-v="1" class="f">Fake</button><button class="nx" hidden>Next post</button></div></div>
    <div class="lab"><h3>What FAKEO looks at</h3>${['Shouting', 'Bait words', 'No source'].map((x) => `<div class="mt"><span>${x}</span><div><i></i></div></div>`).join('')}<p class="vd">Make your guess first.</p></div>
    <div class="board"><div><b class="you">0</b>you</div><div><b class="bot">0</b>FAKEO</div><p>round <span>1</span> of ${POSTS.length}</p></div></div>`));
  const $ = (s) => el.querySelector(s), bars = [...el.querySelectorAll('.mt i')]; let i = 0, you = 0, bot = 0;
  const show = () => { const [who, t] = POSTS[i]; $('.post b').textContent = who; $('.post p').textContent = t; $('.post').className = 'post'; $('.stamp').textContent = ''; bars.forEach((b) => { b.style.width = 0; }); $('.vd').textContent = 'Make your guess first.'; el.querySelectorAll('[data-v]').forEach((b) => { b.hidden = false; }); $('.nx').hidden = true; $('.board span').textContent = i + 1; };
  el.querySelectorAll('[data-v]').forEach((b) => { b.onclick = () => {
    const [, t, fake] = POSTS[i], r = judge(t), says = r.s >= 50, right = +b.dataset.v === fake; if (right) you++; if (says === !!fake) bot++; $('.you').textContent = you; $('.bot').textContent = bot;
    r.m.forEach((m, k) => { bars[k].style.width = m[1] * 100 + '%'; }); $('.post').classList.add(fake ? 'fake' : 'real'); $('.stamp').textContent = fake ? 'FAKE' : 'REAL';
    $('.post p').innerHTML = t.split(/(\s+)/).map((w) => (/^[A-Z]{4,}|!/.test(w) || BAIT.test(w) ? `<mark>${w}</mark>` : SRC.test(w) ? `<mark class="g">${w}</mark>` : w)).join('');
    $('.vd').textContent = `FAKEO says ${says ? 'fake' : 'real'}. Suspicion score ${r.s} out of 100.`; el.querySelectorAll('[data-v]').forEach((x) => { x.hidden = true; }); const n = $('.nx'); n.hidden = false; n.textContent = i === POSTS.length - 1 ? 'Play again' : 'Next post';
    say(i === POSTS.length - 1 ? (you > bot ? 'You beat me. Suspicious.' : you === bot ? 'A draw. We should work together.' : 'I win. Please forward this to nobody.') : right ? 'Correct. You read like a machine.' : 'Got you. That is how it spreads.');
  }; });
  $('.nx').onclick = () => { i++; if (i === POSTS.length) { i = you = bot = 0; $('.you').textContent = $('.bot').textContent = 0; } show(); }; show(); return {};
}

export const DEMOS = { agentdb, qwen, crawlnews, rentyourmate, trustcv, satquery, fakeo };

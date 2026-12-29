// Notebooks: a shelf of covers, pages that curl, handwriting and ink. A page is 480 by 700 whatever the screen, and is scaled to fit,
// so lines break and drawings land in the same place everywhere. Words live in `pages`, ink in `inks`, so undoing one never touches the other.
const PW = 480, PH = 700, PAGES = 120;
const FONTS = { caveat: ['Caveat', 26], patrick: ['Patrick Hand', 21], kalam: ['Kalam', 19], shadows: ['Shadows Into Light', 21], reenie: ['Reenie Beanie', 28], apple: ['Homemade Apple', 14.5], gochi: ['Gochi Hand', 21], nanum: ['Nanum Pen Script', 25], mine: ['MyHand', 26] };
const INKS = [['Black', '#23222a'], ['Blue', '#1f48a8'], ['Red', '#b3261e'], ['Green', '#1d6b45'], ['Violet', '#6b3fa0'], ['Brown', '#7a4a1e']], GLOW = ['#ffd84a', '#7fd0ff', '#ff9d9d', '#93e08a', '#d3a8ff', '#ffb45e'];
const RULES = { lined: 'Lined', grid: 'Squared', dots: 'Dotted', plain: 'Plain' };
const COVERS = { black: ['Black', '#26262b'], oxblood: ['Oxblood', '#6d2229'], forest: ['Forest', '#234a3a'], navy: ['Navy', '#223a63'], tan: ['Tan', '#b07a45'], dunes: ['Dunes', '#e79a5b'], waves: ['Waves', '#1c6f8c'], fern: ['Fern', '#dfe6c8'], terrazzo: ['Terrazzo', '#f1e6dc'], nightsky: ['Night sky', '#1b2148'] };
const BANDS = ['#1a1a1d', '#c8402f', '#e6b03a', '#3f7d6a', '#4a6fb5', '#efe9dc'];
const TOOLS = { type: ['Type', '<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'], pen: ['Pen', '<path d="m4 20 1.500-5.500L16 4l4 4L9.500 18.500zM13.500 6.500l4 4"/>'], pencil: ['Pencil', '<path d="M7 21V8l5-5 5 5v13M7 8h10M12 8v13"/>'], glow: ['Highlighter', '<path d="m5 15 9-9 4 4-9 9H5zM4 22h16"/>'], rub: ['Rubber', '<path d="m4 15 9-10 7 6-8 9H8zM9 9.500l7 6"/>'] };
const NB = { list: () => vals('books').sort((a, b) => (a.order || 0) - (b.order || 0)), id: (b, n) => `${b}-${n}`, draft: {}, page: (b, n) => { const id = NB.id(b, n); return { id, book: b, n, title: '', text: '', ...S.pages[id], ...NB.draft[id] }; }, ink: (b, n) => S.inks[NB.id(b, n)]?.s || [], used: (b, n) => { const p = NB.page(b, n); return !!(p.title.trim() || p.text.trim() || NB.ink(b, n).length); }, last: b => Math.max(0, ...['pages', 'inks'].flatMap(c => vals(c)).filter(p => p.book === b && NB.used(b, p.n)).map(p => p.n)) };
const bookSeg = v => `<h1 class="sr">${v === 'book' ? 'Notebooks' : 'Notes'}</h1>` + seg('nbTab', [['book', 'Notebooks'], ['notes', 'Typed notes']], v, 'Kind of note');

// ---------- the look ----------
const ART = {
  dunes: '<path fill="#f7cf8e" d="M0 0h240v340H0z"/><circle cx="168" cy="92" r="34" fill="#fff0cf"/><path fill="#f0b06a" d="M0 170q70-60 140-10t100-20v200H0z"/><path fill="#d9804a" d="M0 220q80-50 150 0t90-14v134H0z"/><path fill="#a9523a" d="M0 284q60-50 130-14t110-24v94H0z"/>',
  waves: '<path fill="#1c6f8c" d="M0 0h240v340H0z"/>' + Array.from({ length: 9 }, (_, i) => `<path d="M-20 ${30 + i * 36}q35-34 70 0t70 0 70 0 70 0" fill="none" stroke="${['#bfe6e4', '#5fb3bf', '#f3dfb4'][i % 3]}" stroke-width="${i % 3 === 2 ? 4 : 9}"/>`).join(''),
  fern: '<path fill="#e4ead0" d="M0 0h240v340H0z"/>' + [[70, 330, -8], [150, 350, 10], [215, 330, 18]].map(([x, y, r], j) => `<g transform="translate(${x} ${y}) rotate(${r})" fill="${['#2f6b4a', '#4f8a57', '#24523c'][j]}"><path d="M-1.500 0h3L.5-270h-1z"/>${Array.from({ length: 12 }, (_, i) => { const h = -30 - i * 20, l = 62 - i * 4.500; return `<path d="M0 ${h}q${l * .5}-22 ${l}-16-${l * .4} 22-${l} 16zM0 ${h}q-${l * .5}-22-${l}-16 ${l * .4} 22 ${l} 16z"/>`; }).join('')}</g>`).join(''),
  terrazzo: '<path fill="#f4ebe2" d="M0 0h240v340H0z"/>' + Array.from({ length: 46 }, (_, i) => { const x = i * 67 % 236, y = i * 113 % 334, r = 6 + i * 7 % 11; return `<path transform="translate(${x} ${y}) rotate(${i * 47})" fill="${['#c8553d', '#2f5d62', '#e5a53c', '#8c9ba5', '#d98f8f'][i % 5]}" d="M0 0l${r}-4 ${r * .7} ${r}-${r} ${r * .6}-${r * .9}-${r * .5}z"/>`; }).join(''),
  nightsky: '<path fill="#1b2148" d="M0 0h240v340H0z"/><path fill="#2c3470" d="M0 210q60-80 120-30t120-40v200H0z"/>' + Array.from({ length: 40 }, (_, i) => `<circle cx="${i * 89 % 238}" cy="${i * 53 % 230}" r="${1 + i % 3 * .7}" fill="#fff6d8"/>`).join('') + '<path fill="#fff6d8" d="M176 46a30 30 0 1 0 26 44 26 26 0 0 1-26-44z"/><path fill="#10142f" d="M0 290l40-50 34 36 44-70 50 64 30-30 42 44v56H0z"/>',
};
const cover = (b, open = false) => `<span class="cov ${ART[b.cover] ? 'art' : 'hide'}" style="--cv:${COVERS[b.cover]?.[1] || COVERS.black[1]};--bd:${b.band || BANDS[0]}">${open ? '<i class="under"></i>' : ''}<span class="lid">${ART[b.cover] ? `<svg viewBox="0 0 240 340" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${ART[b.cover]}</svg>` : ''}<b>${esc(b.name)}</b></span></span>`;
const band = b => `<svg class="band" data-band="${esc(b.id)}" viewBox="0 0 240 340" aria-hidden="true"><path d="M206 0Q206 170 206 340" stroke="${esc(b.band || BANDS[0])}"/><rect x="170" width="70" height="340" fill="transparent"/></svg>`;
function Shelf() {
  const bs = NB.list();
  return `<article class="shelf"><div class="tools">${bookSeg('book')}<span class="gap"></span>${bs.length ? `<button class="soft" data-a="nbNew">${I(IC.plus, 16)} New notebook</button>` : ''}</div>
    ${bs.length ? `<div class="books">${bs.map(b => `<div class="bk" data-k="${esc(b.id)}"><button data-a="nbOpen" data-id="${esc(b.id)}" aria-label="Open ${esc(b.name)}">${cover(b, true)}</button>${band(b)}<p><span>${esc(b.name)}<small>${NB.last(b.id) ? plural(vals('pages').concat(vals('inks').filter(i => !S.pages[i.id])).filter(p => p.book === b.id && NB.used(b.id, p.n)).length, 'page') + ' written' : 'Empty'}</small></span><button class="icon" data-a="nbEdit" data-id="${esc(b.id)}" aria-label="Change ${esc(b.name)}">${I(IC.dots, 20)}</button></p></div>`).join('')}</div>`
    : `<div class="hstart"><h2>Pick a cover to start</h2><p>Type or draw on the page. Turn it with a swipe, or drag its edge. Titles build the contents page.</p><div class="books pickc">${Object.keys(COVERS).map(k => `<div class="bk"><button data-a="nbQuick" data-v="${k}" aria-label="Start a notebook with the ${COVERS[k][0]} cover">${cover({ name: '', cover: k })}</button></div>`).join('')}</div></div>`}</article>`;
}

// ---------- ink ----------
const inkD = new WeakMap();
const unpack = s => { const v = s.p.split(' ').map(Number), r = []; let x = 0, y = 0; for (let i = 0; i < v.length; i += 3) r.push([x += v[i], y += v[i + 1], v[i + 2]]); return r.map(([a, b, w]) => [a / 2, b / 2, w / 10]); };
function pack(p) { let x = 0, y = 0; return p.map(([a, b, w]) => { const X = Math.round(a * 2), Y = Math.round(b * 2), r = `${X - x} ${Y - y} ${Math.round(w * 10)}`; x = X; y = Y; return r; }).join(' '); }
function thin(p, tol = .55) { // drops points that a straight line already covers
  if (p.length < 3) return p; const keep = new Set([0, p.length - 1]), todo = [[0, p.length - 1]];
  while (todo.length) { const [a, b] = todo.pop(), [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, l = Math.hypot(dx, dy); let top = tol, at = 0; for (let i = a + 1; i < b; i++) { const d = l ? Math.abs(dy * (p[i][0] - ax) - dx * (p[i][1] - ay)) / l : Math.hypot(p[i][0] - ax, p[i][1] - ay); if (d > top) { top = d; at = i; } } if (at) { keep.add(at); todo.push([a, at], [at, b]); } }
  return p.filter((_, i) => keep.has(i));
}
const f1 = n => +n.toFixed(1);
const smooth = p => p.length < 3 ? p.map(([x, y]) => `L${f1(x)} ${f1(y)}`).join('') : p.slice(1, -1).map(([x, y], i) => `Q${f1(x)} ${f1(y)} ${f1((x + p[i + 2][0]) / 2)} ${f1((y + p[i + 2][1]) / 2)}`).join('') + `L${f1(p.at(-1)[0])} ${f1(p.at(-1)[1])}`;
function outline(t, p) {
  if (t !== 'pen') return p.length > 1 ? `M${f1(p[0][0])} ${f1(p[0][1])}${smooth(p)}` : `M${f1(p[0][0])} ${f1(p[0][1])}h.1`;
  if (p.length === 1) { const [x, y, w] = p[0], r = Math.max(1, w); return `M${f1(x - r)} ${f1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`; }
  const side = s => p.map(([x, y, w], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - (b[1] - a[1]) / l * w * s, y + (b[0] - a[0]) / l * w * s]; }), L = side(1), R = side(-1).reverse(), r = f1(p.at(-1)[2]), q = f1(p[0][2]);
  return `M${f1(L[0][0])} ${f1(L[0][1])}${smooth(L)}A${r} ${r} 0 0 0 ${f1(R[0][0])} ${f1(R[0][1])}${smooth(R)}A${q} ${q} 0 0 0 ${f1(L[0][0])} ${f1(L[0][1])}z`;
}
const inkAttr = (t, c) => t === 'pen' ? `fill="${INKS[c]?.[1] || INKS[0][1]}"` : t === 'glow' ? `class="glow" stroke="${GLOW[c] || GLOW[0]}"` : `class="lead" stroke="${INKS[c]?.[1] || INKS[0][1]}"`;
const strokeP = s => { let h = inkD.get(s); if (!h) inkD.set(s, h = `<path ${inkAttr(s.t, s.c)} d="${outline(s.t, unpack(s))}"/>`); return h; };

// ---------- pages ----------
const BASES = {}; // how far to nudge each font so its letters sit on the line
function nudge(k) {
  const [fam, px] = FONTS[k] || FONTS.caveat; if (BASES[k] != null) return BASES[k];
  if (!document.fonts.check(`${px}px "${fam}"`)) { document.fonts.load(`${px}px "${fam}"`).then(r => r.length && render()).catch(() => {}); return 0; }
  const x = document.createElement('canvas').getContext('2d'); x.font = `${px}px "${fam}"`; const m = x.measureText('x'), a = m.fontBoundingBoxAscent, d = m.fontBoundingBoxDescent; return BASES[k] = Math.round(24 - (30 - a - d) / 2 - a);
}
const firstLine = p => p.title.trim() || p.text.trim().split('\n')[0].slice(0, 60);
function pageFace(b, n, live = true) {
  if (n == null || n > PAGES) return '<section class="pg blank"></section>';
  if (!n) {
    const items = Array.from({ length: NB.last(b.id) }, (_, i) => NB.page(b.id, i + 1)).filter(p => p.from == null && (firstLine(p) || NB.ink(b.id, p.n).length));
    return `<section class="pg toc" data-k="p0" data-n="0"><h2>${esc(b.name)}</h2><p>Contents</p>${items.length ? `<ol>${items.map(p => `<li><button data-a="nbTo" data-v="${p.n}"><span>${esc(firstLine(p) || 'Drawing')}</span><i></i><b>${p.n}</b></button></li>`).join('')}</ol>` : '<p class="none">Give a page a title and it appears here.</p>'}</section>`;
  }
  const p = NB.page(b.id, n), date = p.date ? D.fmt(p.date, { day: 'numeric', month: 'short', year: 'numeric' }) : '', box = live ? [`<input class="pt" id="pt${n}" data-i="pg" data-n="${n}" data-v="title" value="${esc(p.title)}" placeholder="Title" aria-label="Title of page ${n}" maxlength="80" autocomplete="off">`, `<textarea class="px" id="px${n}" data-i="pg" data-n="${n}" data-v="text" aria-label="Page ${n}" spellcheck="true">${esc(p.text)}</textarea>`] : [`<div class="pt">${esc(p.title)}</div>`, `<div class="px">${esc(p.text)}</div>`];
  return `<section class="pg r-${b.paper || 'lined'} ${b.mark === n ? 'marked' : ''}" data-k="p${n}" data-n="${n}"><small class="pd">${date}</small>${box.join('')}<svg class="inkl" viewBox="0 0 ${PW} ${PH}" aria-hidden="true">${NB.ink(b.id, n).map(strokeP).join('')}</svg>${p.next && p.next !== n + 1 ? `<button class="cont" data-a="nbTo" data-v="${p.next}">continued on page ${p.next}</button>` : ''}<small class="pn">${n}</small></section>`;
}
function nbGeo() {
  const m = $('#main'), w = m.clientWidth - (innerWidth <= 700 ? 24 : 56), h = Math.max(520, m.clientHeight - (innerWidth <= 700 ? 130 : 88)), one = Math.min(w / PW, h / PH), two = Math.min(w / PW / 2, h / PH), wide = two >= .78 || two > one * .85;
  return { wide, k: Math.min(1.35, wide ? two : one) };
}
const nbAt = wide => { const n = Math.max(0, Math.min(PAGES, ui.nb.n || 0)); return wide ? n - n % 2 : n; };
function Notebook() {
  Hand.use(S.meta.hand);
  const b = S.books[ui.nb.id]; if (!b) return Shelf();
  const { wide, k } = nbGeo(), n = nbAt(wide), [fam, px] = FONTS[b.font] || FONTS.caveat, tool = TOOLS[ui.nb.tool] ? ui.nb.tool : 'type', cols = tool === 'glow' ? GLOW.map((c, i) => [INKS[i][0], c]) : INKS;
  return `<article class="nb" data-k="nb-${esc(b.id)}" data-tool="${tool}"><div class="tools nbar"><button class="soft" data-a="nbShelf" aria-label="Back to the shelf">${I('<path d="M4 20V5M8 20V5M12 20V5l6 14.500M3 20h18"/>', 18)}<span class="t"> Shelf</span></button>
    <div class="kit" role="group" aria-label="Write or draw">${Object.entries(TOOLS).map(([t, [l, p]]) => `<button data-a="nbTool" data-v="${t}" aria-pressed="${t === tool}" aria-label="${l}" title="${l}">${I(p, 20)}</button>`).join('')}</div>
    ${tool === 'rub' ? '' : `<div class="wells" role="group" aria-label="Ink colour">${cols.map(([l, c], i) => `<button data-a="nbInk" data-v="${i}" aria-pressed="${(tool === 'type' ? b.ink || 0 : ui.nb.ink || 0) === i}" aria-label="${l}" title="${l}"><i style="background:${c}"></i></button>`).join('')}</div>`}<span class="gap"></span>
    <button class="icon" data-a="undo" aria-label="Undo" title="Undo">${I('<path d="M8 5 4 9l4 4M4 9h10a5.500 5.500 0 0 1 0 11H8"/>', 20)}</button><button class="icon" data-a="nbTo" data-v="0" aria-label="Contents" title="Contents">${I('<path d="M4 6h.01M4 12h.01M4 18h.01" stroke-width="3"/><path d="M9 6h11M9 12h11M9 18h11"/>', 20)}</button><button class="icon" data-a="nbMark" aria-pressed="${!!b.mark && (b.mark === n || (wide && b.mark === n + 1))}" aria-label="${b.mark ? `Bookmark, page ${b.mark}` : 'Bookmark this page'}" title="Bookmark">${I('<path d="M7 3h10v18l-5-5-5 5z"/>', 20)}</button><button class="icon" data-a="nbMute" aria-pressed="${!ui.nb.mute}" aria-label="Sounds" title="Sounds">${I(ui.nb.mute ? '<path d="M4 10v4h4l5 4V6L8 10zM17 10l4 4M21 10l-4 4"/>' : IC.speak, 20)}</button><button class="icon" data-a="nbPage" aria-label="Page and notebook options" title="Options">${I(IC.dots, 20)}</button></div>
    <div class="stage" style="width:${PW * k * (wide ? 2 : 1)}px;height:${PH * k}px"><div class="bookk ${wide ? 'wide' : ''}" style="transform:scale(${k});--hf:'${fam}';--hs:${px}px;--dy:${nudge(b.font)}px;--pi:${INKS[b.ink || 0][1]};--cv:${COVERS[b.cover]?.[1] || '#222'}">${pageFace(b, n)}${wide ? pageFace(b, n + 1) : ''}<button class="edge l" data-k="el" data-turn="-1" data-a="nbPrev" aria-label="Previous page" ${n ? '' : 'disabled'}></button><button class="edge r" data-k="er" data-turn="1" data-a="nbNext" aria-label="Next page" ${n + (wide ? 2 : 1) > PAGES ? 'disabled' : ''}></button></div></div></article>`;
}

// ---------- typing ----------
function savePages() { for (const id in NB.draft) { const o = NB.draft[id], i = id.lastIndexOf('-'), was = S.pages[id]; delete NB.draft[id]; if (S.books[id.slice(0, i)]) Store.put('pages', id, { date: D.of(), ...was, id, book: id.slice(0, i), n: +id.slice(i + 1), title: '', text: '', ...was, ...o, at: isoNow() }); } }
// Finds how much of the text fits the page, breaking between words.
function fitText(el, text) {
  const m = el.cloneNode(); m.removeAttribute('id'); m.removeAttribute('data-i'); m.className = 'px probe'; el.parentNode.append(m); const ok = t => { m.value = t; return m.scrollHeight <= m.clientHeight + 2; };
  let r = text.length; if (!ok(text)) { let a = 0, z = text.length; while (a < z) { const c = a + z + 1 >> 1; ok(text.slice(0, c)) ? a = c : z = c - 1; } const nl = text.lastIndexOf('\n', a), sp = text.lastIndexOf(' ', a), cut = Math.max(nl, sp); r = cut > 0 ? cut : a; }
  m.remove(); return r;
}
function flow(b, n, el) { // whatever doesn't fit carries on overleaf, or on the next blank page
  let text = el.value, at = el.selectionStart, land = null, from = n;
  for (let i = 0; i < 20; i++) {
    const cut = fitText(el, text); if (cut >= text.length) { (NB.draft[NB.id(b.id, n)] ||= {}).text = text; if (!i) return; break; }
    const gap = /[ \n]/.test(text[cut]) ? 1 : 0, rest = text.slice(cut + gap), p = NB.page(b.id, n); let to = p.next;
    if (!to) { for (to = n + 1; to <= PAGES && NB.used(b.id, to); to++); if (to > PAGES) { toast('This notebook is full'); (NB.draft[NB.id(b.id, n)] ||= {}).text = text; break; } }
    Object.assign(NB.draft[NB.id(b.id, n)] ||= {}, { text: text.slice(0, cut), next: to }); const q = NB.page(b.id, to); NB.draft[NB.id(b.id, to)] = { ...NB.draft[NB.id(b.id, to)], from: n };
    if (at != null) { if (at > cut) { land = to; at -= cut + gap; } else { land = n; } if (land === n) at = null; }
    text = rest + (q.text ? (text[cut] === '\n' ? '\n' : ' ') + q.text : ''); from = n; n = to;
  }
  savePages(); const back = land !== +el.dataset.n, keep = el.selectionStart; el.value = NB.page(b.id, +el.dataset.n).text;
  if (!back || land == null) return el.setSelectionRange(Math.min(keep, el.value.length), Math.min(keep, el.value.length));
  const { wide } = nbGeo(); if (nbAt(wide) !== (wide ? land - land % 2 : land)) { ui.nb.n = land; Sound.page(); } el.blur(); draw(); const t = $('#px' + land); if (t) { t.focus({ preventScroll: innerWidth > 700 }); t.setSelectionRange(Math.max(0, at), Math.max(0, at)); }
}
const BookInput = {
  pg: (v, e) => {
    const b = S.books[ui.nb.id], n = +v.n; if (!b) return; if (v.v === 'text') liftTask(e, {});
    (NB.draft[NB.id(b.id, n)] ||= {})[v.v] = e.value; if (v.v === 'text' && e.scrollHeight > e.clientHeight + 2) flow(b, n, e); clearTimeout(noteT); noteT = setTimeout(saveNote, 700);
  },
};
// A finished line starting with [] becomes a real task.
function liftTask(e, more) {
  const re = /^[ \t]*(?:- )?\[ ?\][ \t]+(.+)\n/m, m = e.value.match(re); if (!m) return;
  const p = Core.parse(m[1], null); if (p.title && addTask({ ...p, ...more })) { const at = Math.max(m.index, e.selectionStart - m[0].length); e.value = e.value.replace(re, ''); e.setSelectionRange(at, at); toast('Turned into a task'); }
}

// ---------- sound, made on the spot ----------
const Sound = (() => {
  let ac, noise, scr;
  const on = () => { if (ui.nb.mute) return null; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); if (!noise) { noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } return ac; } catch { return null; } };
  const hiss = (type, f, q) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b).connect(g).connect(ac.destination); s.start(); return { s, b, g: g.gain }; };
  return {
    page() { if (!on()) return; const t = ac.currentTime, h = hiss('bandpass', 1500, .7); h.b.frequency.exponentialRampToValueAtTime(4200, t + .16); h.b.frequency.exponentialRampToValueAtTime(900, t + .42); h.g.setValueAtTime(0, t); h.g.linearRampToValueAtTime(.09, t + .08); h.g.linearRampToValueAtTime(.03, t + .2); h.g.linearRampToValueAtTime(.075, t + .3); h.g.linearRampToValueAtTime(0, t + .46); h.s.stop(t + .5); },
    twang(pull) { try { navigator.vibrate?.(14); } catch { } if (!on()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(150 + pull * 2, t); o.frequency.exponentialRampToValueAtTime(95, t + .3); g.gain.setValueAtTime(.22, t); g.gain.exponentialRampToValueAtTime(.001, t + .4); o.connect(g).connect(ac.destination); o.start(); o.stop(t + .42); const h = hiss('lowpass', 900, 1); h.g.setValueAtTime(.2, t); h.g.exponentialRampToValueAtTime(.001, t + .07); h.s.stop(t + .1); },
    scratch(speed, t) { if (speed == null) { if (scr) { const s = scr; scr = null; s.g.setTargetAtTime(0, ac.currentTime, .03); s.s.stop(ac.currentTime + .2); } return; } if (!on()) return; scr ||= hiss('bandpass', t === 'pencil' ? 3600 : t === 'glow' ? 1100 : 5200, 1.200); scr.g.setTargetAtTime(Math.min(.05, speed * .03), ac.currentTime, .02); },
  };
})();

// ---------- turning a page: a leaf of strips that bends with the finger ----------
const STRIPS = 10, calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function leaf(b, to) {
  const { wide } = nbGeo(), n = nbAt(wide), m = wide ? to - to % 2 : to; if (m === n || m < 0 || m > PAGES) return null;
  document.activeElement?.closest?.('.pg') && document.activeElement.blur(); savePages();
  const fwd = m > n, lo = fwd ? n : m, hi = fwd ? m : n, face = x => pageFace(b, x, false).replace(/ data-[akin]="[^"]*"/g, ''), box = document.createElement('div'); box.className = 'turn'; box.inert = true;
  const front = wide ? face(lo + 1) : face(lo), back = wide ? face(hi) : '<section class="pg blank"></section>', w = PW / STRIPS;
  const strip = i => i === STRIPS ? '' : `<div class="st" style="width:${w}px;left:${i ? w : 0}px"><div class="fc"><div style="left:${-i * w}px">${front}</div><i></i></div><div class="fc bc"><div style="left:${-(STRIPS - 1 - i) * w}px">${back}</div><i></i></div>${strip(i + 1)}</div>`;
  box.innerHTML = `${wide ? face(lo) + face(hi + 1) : face(hi)}<i class="cast"></i><div class="leaf3" style="left:${wide ? PW : 0}px">${strip(0)}</div>`;
  const st = [...box.querySelectorAll('.st')], sh = st.map(s => [s.children[0].lastElementChild, s.children[1].lastElementChild]), cast = box.querySelector('.cast');
  const set = p => { const curl = 105 * Math.sin(Math.PI * p), a0 = Math.min(0, -180 * p + curl * .5); const dim = i => Math.abs(Math.sin((a0 - curl / STRIPS * i) * Math.PI / 180)), ink = v => `rgb(42 29 8/${v.toFixed(3)})`; st.forEach((s, i) => { s.style.transform = `rotateY(${(i ? -curl / STRIPS : a0).toFixed(2)}deg)`; const a = dim(i - .5), z = dim(i + .5); sh[i][0].style.background = `linear-gradient(90deg,${ink(a * .3)},${ink(z * .3)})`; sh[i][1].style.background = `linear-gradient(270deg,${ink(a * .24)},${ink(z * .24)})`; }); cast.style.opacity = (Math.sin(Math.PI * p) * .3).toFixed(3); };
  dragging = { nb: 'turn' }; set(fwd ? 0 : 1); $('.bookk').append(box);
  const end = ok => { box.remove(); dragging = null; if (ok) { ui.nb.n = to; ui.nb.at[b.id] = to; } draw(); };
  return { fwd, wide, p: fwd ? 0 : 1, set(p) { set(this.p = Math.max(0, Math.min(1, p))); }, run(done, ms = 620) { const a = this.p, z = done === fwd ? 1 : 0, t0 = performance.now(); ms *= Math.max(.35, Math.abs(z - a)); let over = 0; const fin = () => { if (!over) { over = 1; end(done); } }; const go = t => { if (over) return; const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2; set(a + (z - a) * e); k < 1 ? requestAnimationFrame(go) : fin(); }; requestAnimationFrame(go); setTimeout(fin, ms + 500); } };
}
function turnTo(to) { const b = S.books[ui.nb.id]; if (!b || dragging) return; to = Math.max(0, Math.min(PAGES, to)); if (calm()) { savePages(); ui.nb.n = ui.nb.at[b.id] = to; return; } const l = leaf(b, to); if (l) { Sound.page(); l.run(true); } else ui.nb.n = to; }
const BookActions = {
  nbTab: v => go(v.v), nbShelf: () => { savePages(); ui.nb.id = ''; }, nbPrev: () => { const { wide } = nbGeo(), n = nbAt(wide); if (S.books[ui.nb.id] && n) turnTo(n - (wide ? 2 : 1)); }, nbNext: () => { const { wide } = nbGeo(), n = nbAt(wide) + (wide ? 2 : 1); if (S.books[ui.nb.id] && n <= PAGES) turnTo(n); },
  nbTo: v => turnTo(+v.v), nbJump: v => { const b = S.books[v.id]; if (b) { ui.nb.n = +v.v; go('book', { nb: { ...ui.nb, id: b.id } }); } },
  nbOpen: (v, e) => { const b = S.books[v.id], el = e.target.closest('.bk'), show = () => { dragging = null; ui.nb.id = b.id; ui.nb.n = ui.nb.at[b.id] ?? b.mark ?? 1; draw(); }; if (!b || dragging) return; if (calm() || !el) return show(); dragging = { nb: 'open' }; Sound.twang(12); el.classList.add('opening'); setTimeout(() => Sound.page(), 160); setTimeout(show, 720); },
  nbTool: v => { document.activeElement?.blur?.(); ui.nb.tool = v.v; }, nbInk: v => { if (ui.nb.tool === 'type') upd('books', ui.nb.id, { ink: +v.v }); else ui.nb.ink = +v.v; },
  nbMark: () => { const b = S.books[ui.nb.id], { wide } = nbGeo(), n = nbAt(wide) || (wide ? 1 : 0), here = b.mark && (b.mark === n || (wide && b.mark === n + 1)); if (here) upd('books', b.id, { mark: null }); else if (b.mark) return sheet('mark', { n, at: b.mark }); else if (n) upd('books', b.id, { mark: n }); },
  nbMarkGo: v => { ui.sheet = null; draw(); turnTo(+v.v); }, nbMarkSet: v => { upd('books', ui.nb.id, { mark: +v.v }); ui.sheet = null; },
  nbMute: () => { ui.nb.mute = !ui.nb.mute; if (!ui.nb.mute) Sound.page(); }, nbNew: () => sheet('book', { isNew: true, d: { name: '', cover: 'oxblood', band: BANDS[0], paper: 'lined', font: 'caveat', ink: 0 } }),
  nbQuick: v => { const id = 'b' + uid(); step('', () => put('books', id, { id, name: 'Notebook', cover: v.v, band: BANDS[0], paper: 'lined', font: 'caveat', ink: 0, order: Date.now(), at: isoNow() })); ui.nb.id = id; ui.nb.n = 1; Sound.page(); },
  nbEdit: v => { const b = S.books[v.id]; if (b) sheet('book', { d: { ...b } }); }, nbPick: v => { ui.sheet.d[v.k2] = v.v; },
  nbDel: v => { ui.sheet = null; ui.nb.id = ''; step('Notebook deleted', () => { for (const c of ['pages', 'inks']) vals(c).forEach(p => p.book === v.id && put(c, p.id, null)); put('books', v.id, null); }); },
  nbPage: () => { savePages(); const { wide } = nbGeo(), n = nbAt(wide); sheet('page', { ns: [n, wide && n + 1].filter(Boolean) }); },
  nbCopy: v => { const p = NB.page(ui.nb.id, +v.v); navigator.clipboard?.writeText([p.title, p.text].filter(Boolean).join('\n\n')).then(() => toast('Copied'), () => toast("Couldn't copy here")); ui.sheet = null; },
  nbClear: v => { const id = NB.id(ui.nb.id, +v.v), p = S.pages[id]; ui.sheet = null; step('Page cleared', () => { if (p?.from && S.pages[NB.id(p.book, p.from)]) upd('pages', NB.id(p.book, p.from), { next: null }); if (p?.next && S.pages[NB.id(p.book, p.next)]) upd('pages', NB.id(p.book, p.next), { from: null }); if (p) put('pages', id, null); if (S.inks[id]) put('inks', id, null); }); },
  handOpen: () => { const g = Hand.read(S.meta.hand); sheet('hand', { g, ch: Hand.CHARS.find(c => !g[c]?.length) || 'a', back: ui.sheet?.type === 'book' ? ui.sheet : null }); },
  handGo: v => { ui.sheet.ch = v.v; }, handNext: v => { const c = Hand.CHARS, i = c.indexOf(ui.sheet.ch); ui.sheet.ch = c[(i + +v.v + c.length) % c.length]; }, handWipe: () => { ui.sheet.g[ui.sheet.ch] = []; saveHand(); },
  handDone: () => { saveHand(); const b = ui.sheet.back; if (b) { b.d.font = 'mine'; ui.sheet = b; $('#sheetBody').replaceChildren(); } else ui.sheet = null; },
};
const saveHand = () => { if (ui.sheet?.type === 'hand') Store.put('meta', 'hand', { g: Hand.write(ui.sheet.g), at: isoNow() }); Hand.use(S.meta.hand); };

// ---------- dialogs ----------
const picks = (k, cur, items) => `<div class="pk pk-${k}">${items.map(([v, l, h]) => `<button type="button" data-a="nbPick" data-k2="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}" aria-label="${l}" title="${l}">${h}</button>`).join('')}</div>`;
Object.assign(Sheet, {
  book: ({ d, isNew }) => `<h2>${isNew ? 'New notebook' : 'Notebook'}</h2><form data-s="book">${field('Name', inp('name', d.name, 'text', 'class="big" required maxlength="40" placeholder="Ideas"'))}
    <h3>Cover</h3>${picks('cover', d.cover, Object.entries(COVERS).map(([k, [l]]) => [k, l, cover({ name: '', cover: k })]))}<h3>Elastic</h3>${picks('band', d.band, BANDS.map((c, i) => [c, ['Black', 'Red', 'Yellow', 'Green', 'Blue', 'Cream'][i], `<i style="background:${c}"></i>`]))}
    <h3>Paper</h3>${picks('paper', d.paper, Object.entries(RULES).map(([k, l]) => [k, l, `<i class="r-${k}"></i>${l}`]))}
    <h3>Handwriting</h3>${picks('font', d.font, Object.entries(FONTS).filter(([k]) => k !== 'mine' || S.meta.hand).map(([k, [f, px]]) => [k, k === 'mine' ? 'Your own' : f, `<span style="font:${px}px '${f}',Kalam">${k === 'mine' ? 'Your own hand' : 'Dear diary'}</span>`]))}<button type="button" class="soft" data-a="handOpen">${S.meta.hand ? 'Change your handwriting' : 'Use your own handwriting'}</button>
    <footer>${isNew ? '' : `<button type="button" class="soft warn" data-a="nbDel" data-id="${esc(d.id)}">Delete notebook</button>`}<span class="gap"></span><button class="solid">${isNew ? 'Start writing' : 'Save'}</button></footer></form>`,
  mark: ({ n, at }) => `<h2>Bookmark</h2><p class="hint">It's on page ${at}.</p><div class="row"><button class="solid" data-a="nbMarkGo" data-v="${at}">Go to page ${at}</button>${n ? `<button class="soft" data-a="nbMarkSet" data-v="${n}">Move it here</button>` : ''}</div>`,
  page: ({ ns }) => `<h2>Options</h2>${ns.map(n => `<h3>Page ${n}</h3><div class="row"><button class="soft" data-a="nbCopy" data-v="${n}">Copy its words</button><button class="soft warn" data-a="nbClear" data-v="${n}">Clear page ${n}</button></div>`).join('')}<h3>Notebook</h3><button class="soft" data-a="nbEdit" data-id="${esc(ui.nb.id)}">Cover, paper and handwriting</button>`,
  hand: ({ g, ch }) => { const s = g[ch] || [], n = Hand.CHARS.filter(c => g[c]?.length).length;
    return `<h2>Your handwriting</h2><p class="hint">Write each letter on the line. Any you skip use a standard hand. ${n} of ${Hand.CHARS.length} done.</p>
    <div class="hpad"><button type="button" class="icon" data-a="handNext" data-v="-1" aria-label="Previous letter">${I('<path d="m15 5-7 7 7 7"/>')}</button><svg id="pad" viewBox="0 0 200 260" role="img" aria-label="Write ${esc(ch)} here"><path class="gd" d="M0 50h200M0 110h200"/><path class="bl" d="M0 180h200"/>${s.length ? '' : `<text x="100" y="180" text-anchor="middle">${esc(ch)}</text>`}${s.map(p => `<polyline points="${p.length > 2 ? p.join(' ') : p.concat(p[0] + .1, p[1]).join(' ')}"/>`).join('')}</svg><button type="button" class="icon" data-a="handNext" data-v="1" aria-label="Next letter">${I('<path d="m9 5 7 7-7 7"/>')}</button></div>
    <div class="row"><button type="button" class="soft" data-a="handWipe" ${s.length ? '' : 'disabled'}>Write it again</button><span class="gap"></span><button type="button" class="solid" data-a="handDone">Done</button></div><p class="htry">The quick brown fox jumps over the lazy dog</p>
    <div class="hset">${Hand.CHARS.map(c => `<button type="button" data-a="handGo" data-v="${esc(c)}" aria-current="${c === ch}" class="${g[c]?.length ? 'ok' : ''}">${esc(c)}</button>`).join('')}</div>`; },
});

// ---------- pointer: ink, page edges, swipes, elastic, letters ----------
{
  let g = null, sawPen = false;
  const pt = (e, svg) => { const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal; return [(e.clientX - r.left) / r.width * v.width, (e.clientY - r.top) / r.height * v.height]; };
  const rub = e => { const [x, y] = pt(e, g.svg), left = g.s.filter(s => { const p = unpack(s), r = s.t === 'glow' ? 14 : 8; return !p.some(([a, b], i) => { const [c, d] = p[i - 1] || p[i], l = (a - c) ** 2 + (b - d) ** 2, k = l ? Math.max(0, Math.min(1, ((x - c) * (a - c) + (y - d) * (b - d)) / l)) : 0; return Math.hypot(x - c - k * (a - c), y - d - k * (b - d)) < r; }); }); if (left.length < g.s.length) { g.s = left; g.svg.innerHTML = left.map(strokeP).join(''); } };
  const add = e => {
    const [x, y] = pt(e, g.svg), l = g.p.at(-1), d = l ? Math.hypot(x - l[0], y - l[1]) : 9; if (d < 1.200) return; const v = l ? d / Math.max(1, e.timeStamp - g.t) : 0; g.t = e.timeStamp; g.v = g.v * .7 + v * .3;
    const w = e.pointerType === 'pen' && e.pressure ? .5 + e.pressure * 2.200 : Math.max(.7, 1.750 - g.v * 1.100); g.p.push([x, y, l ? l[2] * .6 + w * .4 : w]); Sound.scratch(v, g.tool);
  };
  const reset = () => { dragging = null; g = null; Sound.scratch(null); };
  document.addEventListener('pointerdown', e => {
    if (g || dragging || (e.button && e.pointerType === 'mouse')) return; if (e.pointerType === 'pen') sawPen = true;
    const pad = e.target.closest('#pad'); if (pad) { e.preventDefault(); const [x, y] = pt(e, pad); g = { k: 'pad', svg: pad, id: e.pointerId, p: [f1(x), f1(y)], el: document.createElementNS('http://www.w3.org/2000/svg', 'polyline') }; pad.querySelector('text')?.remove(); pad.append(g.el); dragging = { nb: 'pad' }; pad.setPointerCapture(e.pointerId); return; }
    if (ui.tab !== 'book') return;
    const bd = e.target.closest('[data-band]'); if (bd) { e.preventDefault(); const r = bd.getBoundingClientRect(); g = { k: 'band', id: e.pointerId, el: bd.querySelector('path'), book: bd.dataset.band, r, x: e.clientX, y: (e.clientY - r.top) / r.height * 340, d: 0 }; dragging = { nb: 'band' }; bd.setPointerCapture(e.pointerId); return; }
    const page = e.target.closest('.pg'), edge = e.target.closest('[data-turn]'), draws = ui.nb.tool !== 'type' && !(sawPen && e.pointerType === 'touch');
    if (page && draws && +page.dataset.n && !e.target.closest('button')) {
      e.preventDefault(); const svg = page.querySelector('.inkl'), n = +page.dataset.n; g = { k: 'ink', id: e.pointerId, svg, n, tool: ui.nb.tool, s: NB.ink(ui.nb.id, n), p: [], t: e.timeStamp, v: 0 }; dragging = { nb: 'ink' }; svg.setPointerCapture(e.pointerId);
      if (g.tool === 'rub') return rub(e); svg.insertAdjacentHTML('beforeend', `<path ${inkAttr(g.tool, ui.nb.ink || 0)}/>`); g.el = svg.lastElementChild; add(e); g.el.setAttribute('d', outline(g.tool, g.p)); return;
    }
    if (edge || (page && e.pointerType === 'touch')) g = { k: 'turn', id: e.pointerId, x: e.clientX, y: e.clientY, edge: !!edge, t: e.timeStamp };
  });
  document.addEventListener('pointermove', e => {
    if (!g || e.pointerId !== g.id) return;
    if (g.k === 'pad') { const [x, y] = pt(e, g.svg), n = g.p.length; if (Math.hypot(x - g.p[n - 2], y - g.p[n - 1]) > 2.500) { g.p.push(f1(x), f1(y)); g.el.setAttribute('points', g.p.join(' ')); } return; }
    if (g.k === 'band') { g.d = Math.max(-150, Math.min(150, (e.clientX - g.x) / g.r.width * 240)); g.d = g.d / (1 + Math.abs(g.d) / 260); g.y = Math.max(20, Math.min(320, (e.clientY - g.r.top) / g.r.height * 340)); g.el.setAttribute('d', `M206 0Q${206 + g.d * 1.900} ${g.y} 206 340`); g.el.style.strokeWidth = 15 - Math.abs(g.d) * .05; return; }
    if (g.k === 'ink') { if (g.tool === 'rub') return rub(e); const evs = e.getCoalescedEvents?.() || []; (evs.length ? evs : [e]).forEach(add); g.el.setAttribute('d', outline(g.tool, g.p)); return; }
    const dx = e.clientX - g.x, dy = e.clientY - g.y;
    if (!g.l) { if (Math.abs(dx) < 10 || (!g.edge && Math.abs(dx) < 1.800 * Math.abs(dy))) { if (Math.abs(dy) > 24 && !g.edge) g = null; return; } if (calm()) return; const { wide } = nbGeo(), n = nbAt(wide), to = n + (dx < 0 ? 1 : -1) * (wide ? 2 : 1); g.l = to >= 0 && to <= PAGES ? leaf(S.books[ui.nb.id], to) : null; if (!g.l) { g = null; return; } g.x0 = e.clientX; Sound.page(); }
    const { k } = nbGeo(), p = Math.abs(e.clientX - g.x0) / (PW * k * (g.l.wide ? 2 : 1)); g.v = (e.clientX - (g.px ?? e.clientX)) / Math.max(1, e.timeStamp - g.t); g.px = e.clientX; g.t = e.timeStamp; g.go = (e.clientX < g.x0) === g.l.fwd; g.q = g.go ? p : 0; g.l.set(g.l.fwd ? g.q : 1 - g.q);
  });
  const up = e => {
    if (!g || e.pointerId !== g.id) return; const h = g, drop = e.type === 'pointercancel';
    if (h.k === 'turn') { g = null; if (!h.l) return; justDragged = Date.now(); return h.l.run(!drop && (h.q > .3 || (h.l.fwd ? -h.v : h.v) > .45), 520); }
    if (h.k === 'pad') { reset(); (ui.sheet.g[ui.sheet.ch] ||= []).push(thin(h.p.reduce((r, v, i) => (i % 2 ? r.at(-1).push(v) : r.push([v]), r), []), .8).flat()); saveHand(); return render(); }
    if (h.k === 'band') {
      if (Math.abs(h.d) < 4) { reset(); return BookActions.nbOpen({ id: h.book }, e); }
      Sound.twang(Math.abs(h.d)); g = null; const t0 = performance.now(), go = t => { const s = (t - t0) / 1000, d = h.d * Math.exp(-7 * s) * Math.cos(s * 62); h.el.setAttribute('d', `M206 0Q${206 + d * 1.900} ${h.y} 206 340`); h.el.style.strokeWidth = ''; if (s < .8 && !calm()) requestAnimationFrame(go); else { dragging = null; render(); } }; return requestAnimationFrame(go);
    }
    reset(); const id = NB.id(ui.nb.id, h.n), was = NB.ink(ui.nb.id, h.n); let s = h.s;
    if (h.tool !== 'rub' && h.p.length) s = [...was, { t: h.tool, c: ui.nb.ink || 0, p: pack(thin(h.p)) }];
    if (JSON.stringify(s).length > 230000) toast('This page is full of ink. Carry on overleaf.');
    else if (s !== was) step('', () => { if (!S.pages[id]) put('pages', id, { id, book: ui.nb.id, n: h.n, title: '', text: '', date: D.of(), at: isoNow() }); put('inks', id, s.length ? { id, book: ui.nb.id, n: h.n, s } : null); });
    render();
  };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
  addEventListener('resize', () => typeof ui !== 'undefined' && ui.tab === 'book' && render());
}

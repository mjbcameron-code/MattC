// Your own handwriting as a font. Letters are kept as pen strokes in meta/hand and turned into a small TrueType font in the browser.
const Hand = (() => {
  const CHARS = [..."abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?'\"-:;()&£@/+"];
  const BASE = 180, K = 700 / 130, PEN = 30; // the pad is 200 by 260 with its writing line at 180; 130 of it is a capital's height
  const W = () => { const b = []; return { b, u8: v => b.push(v & 255), u16: v => b.push(v >> 8 & 255, v & 255), u32: v => b.push(v >>> 24, v >> 16 & 255, v >> 8 & 255, v & 255), str: s => [...s].forEach(c => b.push(c.charCodeAt(0))) }; };
  const area = p => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0);
  const cw = p => area(p) > 0 ? p.reverse() : p; // TrueType fills clockwise shapes, y upwards
  // Each stroke becomes a run of overlapping blobs and bars, all wound the same way, so it fills solid.
  function shapes(strokes) {
    const all = strokes.map(s => { const r = []; for (let i = 0; i < s.length; i += 2) r.push([s[i] * K, (BASE - s[i + 1]) * K]); return r; }), xs = all.flat().map(p => p[0]), min = Math.min(...xs) - PEN, out = [];
    for (const s of all) s.forEach(([x, y], i) => {
      out.push(cw(Array.from({ length: 8 }, (_, a) => [x + PEN * Math.cos(a * Math.PI / 4), y + PEN * Math.sin(a * Math.PI / 4)])));
      if (!i) return; const [px, py] = s[i - 1], l = Math.hypot(x - px, y - py); if (l < 1) return; const nx = -(y - py) / l * PEN, ny = (x - px) / l * PEN;
      out.push(cw([[px + nx, py + ny], [x + nx, y + ny], [x - nx, y - ny], [px - nx, py - ny]]));
    });
    return { c: out.map(p => p.map(([x, y]) => [Math.round(x - min + 35), Math.round(y)])), adv: Math.round(Math.max(...xs) + PEN - min + 70) };
  }
  function glyph(c) {
    const w = W(), pts = c.flat(), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]); let n = -1;
    [c.length, Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].forEach(w.u16); c.forEach(p => w.u16(n += p.length)); w.u16(0);
    pts.forEach((_, i) => w.u8(i ? 1 : 65)); for (const k of [0, 1]) { let was = 0; pts.forEach(p => { w.u16(p[k] - was); was = p[k]; }); }
    while (w.b.length % 4) w.u8(0); return { b: w.b, xs, ys };
  }
  function font(letters) {
    const chars = CHARS.filter(c => letters[c]?.length), gl = [{ code: 0, adv: 300 }, { code: 32, adv: 260 }, ...chars.map(c => { const s = shapes(letters[c]); return { code: c.charCodeAt(0), adv: s.adv, ...glyph(s.c), n: s.c.length, p: s.c.flat().length }; })];
    const map = gl.slice(1).map((g, i) => [g.code, i + 1]), quote = map.find(m => m[0] === 39); if (quote) map.push([0x2019, quote[1]]); map.sort((a, b) => a[0] - b[0]);
    const X = gl.flatMap(g => g.xs || []), Y = gl.flatMap(g => g.ys || []), box = X.length ? [X, Y].flatMap(a => [a.reduce((m, v) => Math.min(m, v)), a.reduce((m, v) => Math.max(m, v))]) : [0, 0, 0, 0], T = {}, t = k => (T[k] = W());
    const glyf = t('glyf'), loca = t('loca'); gl.forEach(g => { loca.u32(glyf.b.length); (g.b || []).forEach(v => glyf.b.push(v)); }); loca.u32(glyf.b.length); if (!glyf.b.length) glyf.u32(0);
    const head = t('head'); head.u32(0x10000); head.u32(0x10000); head.u32(0); head.u32(0x5F0F3CF5); head.u16(3); head.u16(1000); for (let i = 0; i < 4; i++) head.u32(0); [box[0], box[2], box[1], box[3], 0, 8, 2, 1, 0].forEach(head.u16);
    const hhea = t('hhea'); hhea.u32(0x10000); [900, -300, 0, Math.max(...gl.map(g => g.adv)), 0, 0, box[1], 1, 0, 0, 0, 0, 0, 0, 0, gl.length].forEach(hhea.u16);
    const hmtx = t('hmtx'); gl.forEach(g => { hmtx.u16(g.adv); hmtx.u16(g.xs ? Math.min(...g.xs) : 0); });
    const maxp = t('maxp'); maxp.u32(0x10000); [gl.length, Math.max(4, ...gl.map(g => g.p || 0)), Math.max(1, ...gl.map(g => g.n || 0)), 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0].forEach(maxp.u16);
    const cmap = t('cmap'), n = map.length + 1, e = Math.floor(Math.log2(n)), sr = 2 * 2 ** e; [0, 1, 3, 1].forEach(cmap.u16); cmap.u32(12); [4, 16 + 8 * n, 0, n * 2, sr, e, n * 2 - sr].forEach(cmap.u16);
    map.forEach(m => cmap.u16(m[0])); cmap.u16(65535); cmap.u16(0); map.forEach(m => cmap.u16(m[0])); cmap.u16(65535); map.forEach(m => cmap.u16(m[1] - m[0])); cmap.u16(1); for (let i = 0; i < n; i++) cmap.u16(0);
    const name = t('name'), names = [[1, 'My Hand'], [2, 'Regular'], [3, 'My Hand 1'], [4, 'My Hand'], [6, 'MyHand']]; name.u16(0); name.u16(names.length); name.u16(6 + 12 * names.length); let o = 0; names.forEach(([id, s]) => { [3, 1, 0x409, id, s.length * 2, o].forEach(name.u16); o += s.length * 2; }); names.forEach(([, s]) => [...s].forEach(c => name.u16(c.charCodeAt(0))));
    const os = t('OS/2'); [4, 450, 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0].forEach(os.u16); for (let i = 0; i < 10; i++) os.u8(0); for (let i = 0; i < 4; i++) os.u32(i ? 0 : 3); os.str('MINE'); [64, 32, 0x2019, 900, -300, 0, 900, 300].forEach(os.u16); os.u32(1); os.u32(0); [377, 700, 0, 32, 1].forEach(os.u16);
    const post = t('post'); post.u32(0x30000); for (let i = 0; i < 7; i++) post.u32(0);
    const tags = Object.keys(T).sort(), out = W(), pad = b => { const r = b.slice(); while (r.length % 4) r.push(0); return r; }, sum = b => { let s = 0; for (let i = 0; i < b.length; i += 4) s = (s + ((b[i] << 24 | b[i + 1] << 16 | b[i + 2] << 8 | b[i + 3]) >>> 0)) >>> 0; return s; };
    out.u32(0x10000); const e2 = Math.floor(Math.log2(tags.length)), s2 = 16 * 2 ** e2; [tags.length, s2, e2, tags.length * 16 - s2].forEach(out.u16); let at = 12 + 16 * tags.length, headAt = 0;
    tags.forEach(k => { const p = pad(T[k].b); out.str(k); out.u32(sum(p)); out.u32(at); out.u32(T[k].b.length); if (k === 'head') headAt = at; at += p.length; }); tags.forEach(k => pad(T[k].b).forEach(v => out.b.push(v)));
    const adj = (0xB1B0AFBA - sum(out.b)) >>> 0; [24, 16, 8, 0].forEach((s, i) => { out.b[headAt + 8 + i] = adj >>> s & 255; });
    return new Uint8Array(out.b);
  }
  let built = '', live = null;
  // Load the font whenever the saved letters change, here or on another device.
  async function use(h) {
    const k = h?.at || ''; if (k === built) return; built = k;
    if (live) { document.fonts.delete(live); live = null; } if (!h || !Object.values(h.g || {}).some(x => x.length)) return;
    try { const f = new FontFace('MyHand', font(Hand.read(h)).buffer); await f.load(); if (built !== k) return; document.fonts.add(f); live = f; delete BASES.mine; render(); } catch { toast("Couldn't make that font. Try writing a letter again."); }
  }
  // Saved as text, since the database takes no lists inside lists.
  const read = h => Object.fromEntries(Object.entries(h?.g || {}).map(([k, v]) => [String.fromCharCode(+k.slice(1)), v.split('|').filter(Boolean).map(s => s.split(' ').map(Number))]));
  const write = g => Object.fromEntries(Object.entries(g).filter(([, v]) => v.length).map(([c, v]) => ['c' + c.charCodeAt(0), v.map(s => s.join(' ')).join('|')]));
  return { CHARS, font, use, read, write };
})();

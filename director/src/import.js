'use strict';
// ---------- playing on a CM 01/02 data update ----------
// Reads the zipped Data folder of a community data update (index.dat, club.dat, staff.dat and so on) and turns it into this
// game's own database. Everything happens in the browser: nothing is uploaded, and the pack itself is never part of the game.
const cp = new TextDecoder('windows-1252');

async function unzip(buf) { // only what a data pack needs: stored and deflated files
  const v = new DataView(buf), out = {}; let e = buf.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw Error('That file is not a zip, or the download stopped early.');
  let at = v.getUint32(e + 16, true); const n = v.getUint16(e + 10, true);
  for (let i = 0; i < n; i++) {
    if (at + 46 > buf.byteLength || v.getUint32(at, true) !== 0x02014b50) throw Error('The zip is damaged. Download it again.');
    const how = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), full = v.getUint32(at + 24, true), nl = v.getUint16(at + 28, true), name = cp.decode(new Uint8Array(buf, at + 46, nl)), h = v.getUint32(at + 42, true);
    if (/\.dat$/i.test(name) && WANT.has(name.split(/[\\/]/).pop().toLowerCase())) {
      if (full > 2e8) throw Error('That pack is far bigger than any real data update.');
      const s = h + 30 + v.getUint16(h + 26, true) + v.getUint16(h + 28, true), raw = new Uint8Array(buf, s, size);
      if (how !== 0 && how !== 8) throw Error('The zip uses a compression this game cannot read. Zip the Data folder again in the normal way.');
      out[name.replace(/\\/g, '/')] = how ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : raw.slice();
    }
    at += 46 + nl + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
  }
  return out;
}
const WANT = new Set(['index.dat', 'club.dat', 'club_comp.dat', 'nation.dat', 'stadium.dat', 'colour.dat', 'staff.dat', 'first_names.dat', 'second_names.dat', 'common_names.dat']);

const CMNAT = { Holland: 'Netherlands', USA: 'United States', 'Republic of Ireland': 'Ireland', 'Korea Republic': 'South Korea', 'Czechia': 'Czech Republic', 'Türkiye': 'Turkey' };
const TARGET = [82.3, 69.6, 57, 52, 43.5]; // what a typical first team rates in each English division on this game's scale

function readPack(files, wantYear) { // files: name -> bytes. Returns a database in the same shape as db.js
  const ip = Object.keys(files).find(k => /(^|\/)index\.dat$/i.test(k)); if (!ip) throw Error('There is no index.dat there. Choose a zip of the whole Data folder, or select all the .dat files together.');
  const dir = ip.slice(0, -9).toLowerCase(), F = {}; for (const k in files) if (k.toLowerCase().startsWith(dir)) F[k.slice(dir.length).toLowerCase()] = files[k];
  for (const w of WANT) if (!F[w] && w !== 'colour.dat' && w !== 'stadium.dat') throw Error(`${w} is missing. ${w === 'staff.dat' ? 'That one holds the players. ' : ''}Choose a zip of the whole Data folder, or select all the .dat files together.`);
  const view = u => new DataView(u.buffer, u.byteOffset, u.byteLength), str = (u, o, n) => { let e = o; while (e < o + n && u[e]) e++; return cp.decode(u.subarray(o, e)).trim(); };
  const ix = F['index.dat'], iv = view(ix), idx = []; for (let o = 8; o + 67 <= ix.length; o += 67) idx.push({ n: str(ix, o, 51).toLowerCase(), t: iv.getInt32(o + 51, true), c: iv.getInt32(o + 55, true), o: iv.getInt32(o + 59, true), v: iv.getInt32(o + 63, true) });
  const rows = (f, size) => Math.floor(F[f].length / size);
  // names
  const names = f => { const u = F[f], v = view(u), a = []; for (let i = 0; i < rows(f, 60); i++) a[i] = str(u, i * 60, 51); return a; }, fn = names('first_names.dat'), sn = names('second_names.dat'), cn = names('common_names.dat');
  const nat = names2('nation.dat', 290).map(n => CMNAT[n] || n);
  function names2(f, size) { const u = F[f], v = view(u), a = []; for (let i = 0; i < rows(f, size); i++) a[v.getInt32(i * size, true)] = str(u, i * size + 4, 51); return Array.from(a, x => x || ''); }
  const col = {}; if (F['colour.dat']) { const u = F['colour.dat'], v = view(u); for (let i = 0; i < rows('colour.dat', 58); i++) col[v.getInt32(i * 58, true)] = '#' + [55, 56, 57].map(k => u[i * 58 + k].toString(16).padStart(2, '0')).join(''); }
  const cap = {}; if (F['stadium.dat']) { const u = F['stadium.dat'], v = view(u); for (let i = 0; i < rows('stadium.dat', 78); i++) cap[v.getInt32(i * 78, true)] = v.getInt32(i * 78 + 60, true); }
  // competitions and clubs
  const comp = {}; { const u = F['club_comp.dat'], v = view(u), z = 107; for (let i = 0; i < rows('club_comp.dat', z); i++) { const o = i * z, id = v.getInt32(o, true); comp[id] = { id, n: str(u, o + 4, 51), nat: nat[v.getInt32(o + 93, true)], cl: [] }; } }
  const club = {}; { const u = F['club.dat'], v = view(u), z = 581; for (let i = 0; i < rows('club.dat', z); i++) { const o = i * z, I = k => v.getInt32(o + k, true), id = I(0), d = I(87); const c = club[id] = { id, n: str(u, o + 4, 51), s: str(u, o + 56, 26), nat: nat[I(83)], div: d, ld: I(91), lp: u[o + 95], cap: cap[I(105)] || 0, att: I(115), rep: v.getUint16(o + 128, true), fg: I(131), bg: I(135) }; if (comp[d] && c.n) comp[d].cl.push(c); } }
  // staff.dat holds three tables one after another
  const S = F['staff.dat'], sv = view(S), part = t => idx.find(x => x.n === 'staff.dat' && x.t === t), A = part(6), N = part(9), Q = part(10); if (!A || !N || !Q || !A.c || !Q.c) throw Error('staff.dat is not laid out like a 3.9.68 data update.');
  const next = Math.min(...idx.filter(x => x.n === 'staff.dat' && x.o > A.o).map(x => x.o)), sz = Math.round((next - A.o) / A.c); if (sz !== 157 && sz !== 110) throw Error('staff.dat has a record size this game does not know.');
  const pOff = sz === 157 ? 145 : 97, nOff = sz === 157 ? 153 : 105; if (Q.o + Q.c * 70 > S.length || N.o + N.c * 68 > S.length) throw Error('staff.dat is cut short. Download the pack again.');
  const people = [], bosses = {}, spare = [], ends = [];
  for (let i = 0; i < A.c; i++) {
    const o = A.o + i * sz, I = k => sv.getInt32(o + k, true), ci = I(57), pi = I(pOff), ni = I(nOff), c = club[ci], common = cn[I(12)], n = common || [fn[I(4)], sn[I(8)]].filter(Boolean).join(' '); if (!n) continue;
    const by = sv.getInt16(o + 18, true) || sv.getUint16(o + 24, true), doy = sv.getInt16(o + 18, true) ? sv.getInt16(o + 16, true) : 180, job = S[o + 61], end = sv.getInt16(o + 72, true);
    const r = { n, by, doy, nat: Math.max(0, I(26)), ci, end, tr: [91, 87, 89, 86, 93].map(k => S[o + k]), job, val: I(82), jy: sv.getInt16(o + 64, true) };
    if (pi >= 0 && pi < Q.c) { const q = Q.o + pi * 70; r.ca = sv.getUint16(q + 5, true); r.pa = sv.getInt16(q + 7, true); r.q = q; if (job !== 5 && job !== 16 && by > 1900 && (c || r.ca > 60)) { people.push(r); if (c && end > 1900) ends.push(end); } }
    if (ni >= 0 && ni < N.c && (job === 5 || job === 12 || !c)) { const q = N.o + ni * 68, B = k => sv.getInt8(q + k); const k = { n, ca: sv.getUint16(q + 4, true), st: B(31) > 13 ? 'press' : B(19) > 13 ? 'direct' : B(14) < 8 ? 'block' : B(14) < 11 ? 'counter' : 'possession' }; if (c && (job === 5 || job === 12)) bosses[ci] = k; else if (!c && k.ca > 110 && by > 1900) spare.push(k); }
  }
  if (people.length < 500) throw Error('Hardly any players were found in that pack.');
  ends.sort((a, b) => a - b); const e0 = ends[Math.floor(ends.length * .02)] - 1, jn = {}; for (const r of people) if (r.jy > 1900) jn[r.jy] = (jn[r.jy] || 0) + 1; const lastJ = Math.max(...Object.keys(jn).filter(y => jn[y] > people.length * .02).map(Number)), from = Math.abs(lastJ - e0) < 3 ? lastJ : e0; // the year most recent moves were made, which is the year the pack starts in
  const known = {}, gaps = {}; for (const p of DB0.players) known[p[0]] = known[p[0]] === undefined ? Math.floor(p[2] / 1e4) : -1; for (const r of people) if (known[r.n] > 0) { const g = known[r.n] - r.by; gaps[g] = (gaps[g] || 0) + 1; } const g0 = Object.entries(gaps).sort((a, b) => b[1] - a[1])[0]; // packs move birthdays back so an old game can read them: players we know give the gap away
  const base = wantYear || (g0 && g0[1] > 100 ? from + +g0[0] : new Date().getFullYear() - (new Date().getMonth() < 6 ? 1 : 0)), sh = base - from;
  // leagues: England's top five divisions, then one or two for every other country the game knows
  const rep = x => avg(x.cl.map(c => c.rep)), of = nm => Object.values(comp).filter(x => x.nat === nm && x.cl.length >= 6).sort((a, b) => rep(b) - rep(a));
  const mainE = of('England').filter(x => x.cl.length >= 18).slice(0, 5); if (mainE.length < 5) throw Error('The pack does not hold five full English divisions, and this game needs them.');
  const srcOf = {}, leagues = [], clubs = [], idOf = {}, add = (id, x, country, tier, str, keep, nm) => { const li = leagues.length; srcOf[li] = x.id; leagues.push([id, nm || x.n, country, tier, str]); const l = x.cl.slice().sort((a, b) => b.rep - a.rep); l.slice(0, Math.min(keep, l.length - l.length % 2)).forEach(c => { idOf[c.id] = clubs.length; clubs.push([c.n, c.s || c.n, li, c.cap, c.att && c.cap ? Math.min(c.att, c.cap) : c.att, [col[c.bg] || '#164350', col[c.fg] || '#ffffff'], '', 'possession', c.id]); });  };
  const modernF = l => base >= 2004 ? l[1] : null;
  const modern = ['Premier League', 'Championship', 'League One', 'League Two', 'National League']; mainE.forEach((x, i) => { x.n = base >= 2004 ? modern[i] : x.n.replace(/^English /, ''); }); mainE.forEach((x, i) => add('E' + (i + 1), x, 'England', i + 1, [97, 74, 54, 45, 36][i], 24)); for (const l of DB0.leagues) if (l[2] !== 'England') { const x = of(l[2])[l[3] - 1]; if (x && x.cl.length >= (l[3] > 1 ? 14 : 8)) add(l[0], x, l[2], l[3], l[4], 22, modernF(l)); }
  // ability: line the pack's 0-200 scale up with this game's, division by division
  const by = {}; for (const r of people) if (idOf[r.ci] !== undefined) (by[r.ci] ||= []).push(r.ca); const mean = i => avg(clubs.map((c, k) => [c, k]).filter(([c]) => c[2] === i).map(([c]) => { const a = (by[c[8]] || []).sort((x, y) => y - x).slice(0, 16); return a.length ? avg(a) : 0; }).filter(Boolean));
  const X = [0, 1, 2, 3, 4].map(mean), n5 = X.length, mx = avg(X), my = avg(TARGET), k = clamp(sum(X.map((x, i) => (x - mx) * (TARGET[i] - my))) / Math.max(1, sum(X.map(x => (x - mx) ** 2))), .3, .8), even = X.every((x, i) => !i || X[i - 1] - x > 3) && X[0] < 185, line = a => { if (!even) return my + (a - mx) * k; if (a >= X[0]) return TARGET[0] + (a - X[0]) / (200 - X[0]) * (97 - TARGET[0]); for (let i = 1; i < n5; i++) if (a >= X[i]) return TARGET[i] + (a - X[i]) / (X[i - 1] - X[i]) * (TARGET[i - 1] - TARGET[i]); return TARGET[n5 - 1] - (X[n5 - 1] - a) * .4; }, scale = a => { const v = line(a); return clamp(!even && v > 92 ? 92 + (v - 92) * .5 : v, 18, 97); };
  const players = [], cnt = {}, foot = r => { const L = sv.getInt8(r.q + 48), R = sv.getInt8(r.q + 59); return L > 14 && R > 14 ? 2 : L > R ? 1 : 0; };
  const hi = (a, ca) => { const t = a / 10 + ca / 20 + 10; return clamp(Math.floor(t * t / 30 + t / 3 + .5), 1, 20); }, pl = a => clamp(a, 1, 20);
  people.sort((a, b) => b.ca - a.ca); let frees = 0;
  people.forEach((r, seq) => {
    const ci = idOf[r.ci]; if (ci === undefined && (club[r.ci] || frees++ > 600)) return; if (ci !== undefined && (cnt[ci] = (cnt[ci] || 0) + 1) > 34) return;
    const b = j => sv.getInt8(r.q + j), side = () => { const R = b(23), L = b(24), M = b(25); return M >= Math.max(R, L) ? 0 : R >= L ? 1 : 2; };
    const pos = b(15) >= 15 ? 0 : (() => { const sd = side(), D = Math.max(b(16), b(17)), W = b(22), o = [[b(21) + .3, 9], [b(20) + .2, 6], [D + .15, 2], [b(18) + .1, 4], [b(19), 5], [W - .1, 1]].sort((x, y) => y[0] - x[0])[0][1]; return o === 2 || o === 1 ? sd === 1 ? 1 : sd === 2 ? 3 : o === 1 ? 1 : 2 : o === 6 || o === 5 || o === 9 ? sd === 1 ? 7 : sd === 2 ? 8 : o : o; })();
    const ca = r.ca || Math.max(30, (avg(by[r.ci] || [60]) || 60) - 15), h = hash(seq, 71), pa = Math.max(ca, r.pa === -1 ? 110 + h * 50 : r.pa === -2 ? 150 + h * 45 : r.pa > 0 ? r.pa : ca), H = j => hi(b(j), ca);
    const at = pos ? [pl((b(27) + b(54)) / 2), pl(b(60)), pl(b(61)), H(43), H(55), pl(b(64)), H(39), H(62), H(57), H(36)] : [H(58), H(42), pl((b(46) + b(47)) / 2), H(53), clamp(Math.round(9 + ca / 40), 1, 20), clamp(hi(b(55), ca), 1, 20), pl(b(29)), pl(b(61)), H(57), H(36)];
    const m = dayMonth(r.doy), y = r.by + sh; if (base - y < 15 || base - y > 45) return; const c = ci ?? -1;
    players.push([r.n, r.nat, y * 1e4 + m, pos, foot(r), 0, c, c < 0 ? base : Math.max(base + 1, (r.end > 1900 ? r.end : from + 2) + sh), Math.round(scale(ca) * 10), Math.round(Math.max(scale(ca), scale(pa)) * 10), r.jy + sh > base - 5 && r.jy > 1900 && base - y > 20 ? Math.round(Math.max(0, r.val) * .3 / 1e3) : 0, -1, clamp(b(45), 1, 20), r.jy > 1900 ? r.jy + sh : base - 1, at.map(Math.round), [...r.tr, b(33)].map(x => clamp(x || 10, 1, 20))]);
  });
  // potential: CM's is a ceiling few reach, this game's is where a player is heading. Bring each age group's room to grow into line, and let the rare big talents, and youngsters already at the top level, keep theirs
  const ageOf = (p, y) => y - Math.floor(p[2] / 1e4), room = l => avg(l.map(p => p[9] - p[8]));
  for (const [lo, hi2] of [[0, 18], [18, 20], [20, 22], [22, 24], [24, 26], [26, 28], [28, 99]]) {
    const inB = y => p => p[6] >= 0 && ageOf(p, y) >= lo && ageOf(p, y) < hi2, mineB = players.filter(p => ageOf(p, base) >= lo && ageOf(p, base) < hi2), want = lo >= 28 ? 0 : room(DB0.players.filter(inB(DB0.year || 2025))), cut = T => p => (p[9] - p[8]) * Math.min(1, (p[9] - p[8] + Math.max(0, p[8] - 700) * 2.5) / T); if (!mineB.length || room(mineB) <= want) continue;
    let a = 1, b = 9000; for (let i = 0; i < 24; i++) { const T = (a + b) / 2; if (avg(mineB.map(cut(T))) > want) a = T; else b = T; } mineB.forEach(p => { p[9] = Math.round(p[8] + (want ? cut(b)(p) : 0)); });
  }
  clubs.forEach(c => { const m = bosses[c[8]]; if (m) { c[6] = m.n; c[7] = m.st; c[9] = Math.round(clamp(scale(m.ca), 25, 97)); } const q = club[c[8]], top = comp[q.ld] && leagues.findIndex((l, i) => l[3] === 1 && srcOf[i] === q.ld); c[10] = top >= 0 && q.lp ? q.lp : 99; c[8] = leagues[c[2]][0] === 'E2' && top === 0 ? 1 : 0; });
  function dayMonth(d) { const t = new Date(Date.UTC(2001, 0, 1 + clamp(d, 0, 364))); return (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); }
  return { nat, leagues, clubs, players, coaches: spare.sort((a, b) => b.ca - a.ca).slice(0, 40).map(k => [k.n, k.st, Math.round(scale(k.ca))]), year: base, from, pack: 1 };
}
const packName = n => n.split(/[\\/]/).pop().toLowerCase().trim().replace(/( ?\(\d+\)| copy( \d+)?)(?=\.dat)/, '').replace(/(\.dat)\.(txt|bin|dat)$/, '$1'); // browsers and phones rename downloads
async function openPack(list) { // one zip, several, or the loose .dat files. What a file is comes from its contents, not its name
  const out = {}; for (const f of list) {
    const b = await f.arrayBuffer(), h = new Uint8Array(b, 0, Math.min(4, b.byteLength)), n = packName(f.name); if (WANT.has(n)) { out[n] = new Uint8Array(b); continue; }
    if (h[0] === 0x50 && h[1] === 0x4b) { const z = await unzip(b); if (list.length === 1) return z; for (const k in z) out[k.split('/').pop().toLowerCase()] = z[k]; } else if (list.length === 1) throw Error(`${f.name} is not a zip or one of the files this needs.`);
  }
  return out;
}
// "October 2026 Data Update" starts in 2026; a spring release belongs to the season already under way
function packYear(name) { const m = name.match(/(19[6-9]\d|20[0-4]\d)/); if (!m) return 0; return +m[1] - (/jan|feb|mar|apr|may/i.test(name) ? 1 : 0); }

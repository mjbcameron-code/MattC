'use strict';
// ---------- picking teams and playing matches ----------
const WA = [0, .5, .15, .5, .5, .9, 1.3, 1.4, 1.4, 1.7], WD_ = [1.7, 1.1, 1.5, 1.1, 1.2, .7, .3, .35, .35, .15];
const fitNow = p => clamp(p.fit + (G.day - (p.fd ?? -99)) * 2.5, 0, 100);
const out = p => p.inj > G.day || p.sus > 0;
const posFit = (p, s) => p.pos === s ? 1 : FIT[p.pos][s];
function eff(p, slot, st) { // what the player is worth in that slot today
  return p.ab - (1 - posFit(p, slot)) * 30 + p.form * .8 + (p.mor - 65) * .035 - (100 - fitNow(p)) * .16 + styleFit(p, st) * 2;
}
const cupRest = o => !!o && !o.lg && !o.neutral && (o.comp === 'League Cup' && !/Semi|Final/.test(o.rn || '') || o.comp === 'FA Cup' && /First|Second|Third|Fourth/.test(o.rn || '')); // the ties where coaches look down the squad list
function pickXI(ci, peek, rest = 0) { // the head coach's choice, not yours
  const c = C(ci), k = G.coaches[c.coach], st = k ? k.style : c.style, slots = FORMS[k ? k.form : '4-4-2'], mine = ci === G.club;
  const pool = squad(ci).filter(p => !out(p)), xi = Array(11), used = new Set(), tired = rest ? new Set(pool.slice().sort((a, b) => b.ab - a.ab).slice(0, 11)) : null;
  const view = (p, s) => eff(p, s, st) - (tired && tired.has(p) ? rest : 0) + (mine ? (p.cv || 0) + (p.age20 ? 0 : (k && age(p) < 21 ? (k.youth - 11) * .3 : 0)) + (p.role >= 2 ? 1 : 0) : 0);
  const order = [0, 9, 2, 1, 3, 4, 6, 7, 8, 5]; const idx = slots.map((s, i) => i).sort((a, b) => order.indexOf(slots[a]) - order.indexOf(slots[b]));
  for (const i of idx) { let b = null, bv = -1e9; for (const p of pool) { if (used.has(p)) continue; const v = view(p, slots[i]); if (v > bv) { bv = v; b = p; } } if (b) { xi[i] = [b, slots[i]]; used.add(b); } }
  // one improvement pass: swap in anyone on the bench who beats a starter in that slot
  const res = xi.filter(Boolean);
  const bench = pool.filter(p => !used.has(p)).sort((a, b) => b.ab - a.ab).slice(0, 9);
  if (!peek) for (const p of squad(ci)) if (p.sus > 0) p.sus--;
  return { xi: res, bench, st };
}
function strength(ci, t) {
  const c = C(ci), k = G.coaches[c.coach]; let a = 0, d = 0, wa = 0, wd = 0;
  for (const [p, s] of t.xi) { const e = eff(p, s, t.st); a += e * WA[s]; wa += WA[s]; d += e * WD_[s]; wd += WD_[s]; }
  a = wa ? a / wa : 20; d = wd ? d / wd : 20; const miss = 11 - t.xi.length;
  let x = k ? clamp((k.q - (a + d) / 2) * .1, -2.2, 2.2) : 0;
  if (ci === G.club) x += (G.room - 60) * .03 + (k && k.interim ? -.4 : 0) + (k ? (k.rel - 60) * .008 : 0) - G.diff * .2 + (tacOn('data') ? .25 : 0);
  return [a + x - miss * 5, d + x - miss * 5];
}
// Goals, gaps between clubs and low scores, division by division, set against recent real seasons. [goals per side in an even game, how much a point of ability is worth]
const PACE = { England: [0, [1.295, .072], [1.25, .0395], [1.235, .044], [1.21, .045], [1.29, .044]], x: [1.31, .058] }, paceOf = c => (lg(c).country === 'England' && PACE.England[lg(c).tier]) || PACE.x;
const TIGHT = -.09, lowScore = (i, j, x, y) => i > 1 || j > 1 ? 1 : i && j ? 1 - TIGHT : i ? 1 + y * TIGHT : j ? 1 + x * TIGHT : 1 - x * y * TIGHT; // cagey games end level a little more often than chance says
function score(x, y) { const top = Math.max(1 - TIGHT, 1 - x * y * TIGHT); for (let n = 0; n < 40; n++) { const i = pois(x), j = pois(y); if (rnd() * top < lowScore(i, j, x, y)) return [i, j]; } return [1, 1]; }
function sim(h, a, o = {}) {
  const rs = cupRest(o), gap = rs ? C(h).lvl - C(a).lvl : 0, th = pickXI(h, 0, rs ? clamp(4 + gap * .25, 1, 9) : 0), ta = pickXI(a, 0, rs ? clamp(4 - gap * .25, 1, 9) : 0), [ah, dh] = strength(h, th), [aa, da] = strength(a, ta);
  const ha = o.neutral ? 1 : 1.11 + (h === G.club ? (G.fans - 55) * .0012 : 0), pa = paceOf(C(h)), pb = paceOf(C(a)), base = (pa[0] + pb[0]) / 2, k = (pa[1] + pb[1]) / 2;
  const tac = h === G.club || a === G.club ? tacOn('bold') ? 1.06 : tacOn('tight') ? .93 : 1 : 1;
  const lh = clamp(tac * base * Math.exp(k * (ah - da)) * ha, .15, 5.5), la = clamp(tac * base * Math.exp(k * (aa - dh)) / ha, .12, 5.5);
  const xh = Math.max(.05, lh * clamp(gauss(1, .18), .4, 1.8)), xa = Math.max(.05, la * clamp(gauss(1, .18), .4, 1.8));
  let [hg, ag] = score(xh, xa), pens = 0, et = 0, win = hg > ag ? h : ag > hg ? a : -1;
  if (o.ko && win < 0) { et = 1; hg += pois(lh / 3); ag += pois(la / 3); win = hg > ag ? h : ag > hg ? a : -1; if (win < 0) { pens = 1; win = chance(.5) ? h : a; } }
  const r = { h, a, hg, ag, xh, xa, lh, la, win, et, pens, ev: [], rt: [], comp: o.comp || '', d: G.day };
  perf(h, th, hg, ag, r, 0, o); perf(a, ta, ag, hg, r, 1, o);
  if (h === G.club || a === G.club) { r.att = o.neutral ? 74000 : gate(h); r.ev.sort((x, y) => x[0] - y[0]); mineAfter(r, o); }
  return r;
}
function gate(h) { const c = C(h); return Math.round(Math.min(c.cap * .995, c.att * (h === G.club ? (.8 + G.fans / 290) * pxCrowd() : 1) * (.95 + rnd() * .09))); }
function perf(ci, t, gf, ga, r, side, o) { // goals, ratings, tiredness, knocks
  const det = r.h === G.club || r.a === G.club, xi = t.xi, played = xi.map(x => x[0]), subs = t.bench.map((p, i) => [p, rnd() * 6 + i * .55]).sort((a, b) => a[1] - b[1]).slice(0, ri(3, 5)).map(x => x[0]);
  const m = new Map(); for (const p of played) m.set(p, [0, 0]); for (const p of subs) m.set(p, [0, 0]);
  const gw = ([p, s]) => [0, .45, .85, .45, .8, 1.7, 3.5, 3.7, 3.7, 5.9][s] * Math.pow(1.028, p.ab - 60), aw = ([p, s]) => [.1, 2, .5, 2, 1.2, 2.4, 4, 3.6, 3.6, 2][s] * Math.pow(1.03, p.ab - 60);
  const all = xi.concat(subs.map(p => [p, p.pos]).map(x => x)); const ws = x => gw(x) * (m.has(x[0]) && !played.includes(x[0]) ? .3 : 1);
  for (let i = 0; i < gf; i++) {
    const s = wpick(all, ws)[0]; m.get(s)[0]++; let as = null; if (chance(.74)) { as = wpick(all, x => x[0] === s ? 0 : aw(x))[0]; m.get(as)[1]++; }
    if (det) r.ev.push([ri(1, 93), 'goal', side, s.id, as ? as.id : -1]);
  }
  const tl = avg(played.map(p => p.ab)), res = gf > ga ? .35 : gf < ga ? -.35 : 0;
  for (const [p, [g, as]] of m) {
    const st = played.includes(p); let rt = 6.6 + (p.ab - tl) * .035 + res + g * .95 + as * .55 + gauss(0, .42) + (p.pos < 4 ? (ga === 0 ? .4 : -.12 * ga) : 0); rt = clamp(rt, 4, 10);
    p.st[0]++; p.st[1] += g; p.st[2] += as; p.st[3] += rt; if (o.lg) p.st[5] = (p.st[5] || 0) + g; if (st) p.st[4]++;
    p.form = clamp(p.form * .75 + (rt - 6.75) * .8, -3, 3);
    p.fit = clamp(fitNow(p) - (st ? 17 : 6), 40, 100); p.fd = G.day; if (p.mt === undefined) p.mt = 0; p.mt += st ? 1 : .3;
    if (det) r.rt.push([p.id, side, +rt.toFixed(1), st ? 1 : 0, g, as]);
    const med = ci === G.club ? 1.25 - C(ci).dep.medical * .1 : .95;
    if (chance((st ? .042 : .012) * clamp(.55 + p.ip / 9, .6, 2.2) * med * (p.fit < 70 ? 1.35 : 1) * (age(p) > 31 ? 1.2 : 1))) { hurt(p, med); if (det) r.ev.push([ri(5, 90), 'inj', side, p.id, p.inj - G.day]); }
    else if (st && chance(p.pos === 0 ? .002 : .011 + (trait(p, 4) < 6 ? .008 : 0))) { p.sus = chance(.3) ? 3 : 1; if (det) r.ev.push([ri(20, 92), p.sus === 3 ? 'red' : 'ban', side, p.id, p.sus]); }
  }
}
const INJ = [['a knock', 3, 8, 26], ['a dead leg', 4, 10, 12], ['a tight hamstring', 8, 18, 14], ['a twisted ankle', 10, 24, 12], ['a calf strain', 14, 28, 10], ['a hamstring tear', 24, 55, 11], ['a groin strain', 18, 40, 7], ['ankle ligaments', 35, 85, 5], ['a broken foot', 60, 110, 2.5], ['a knee operation', 70, 140, 2], ['a cruciate ligament', 190, 280, 1]];
function hurt(p, med = 1) { const x = wpick(INJ, i => i[3]); p.inj = G.day + Math.round((x[1] + rnd() * (x[2] - x[1])) * med) + 1; p.ijn = INJ.indexOf(x); }
const injT = p => p.ijn !== undefined && INJ[p.ijn] ? INJ[p.ijn][0] : 'an injury';
const ptsExp = (lx, ly) => { // expected points from two scoring rates
  let w = 0, d = 0; const f = l => { const a = [Math.exp(-l)]; for (let i = 1; i < 10; i++) a.push(a[i - 1] * l / i); return a; }, A = f(lx), B = f(ly);
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) { const q = A[i] * B[j] * lowScore(i, j, lx, ly); if (i > j) w += q; else if (i === j) d += q; } return 3 * w + d;
};

'use strict';
// ---------- the academy: reputation, recruitment, under-18s and the summer intake ----------
const AREAS = [
  { n: 'Local', d: 'Your own towns. Cheap, fewer names, and families who already support you.', cost: .001, see: 3, up: 0 },
  { n: 'Regional', d: 'An hour and a half in every direction. What most clubs do.', cost: .003, see: 5, up: 1.2 },
  { n: 'National', d: 'Scouts at every tournament in the country. The best names, and the most competition.', cost: .007, see: 7, up: 2.4 },
];
const LOOK = [{ n: 'All positions', p: null }, { n: 'Goalkeepers and defenders', p: [0, 1, 2, 3] }, { n: 'Midfielders', p: [4, 5, 6] }, { n: 'Wingers and strikers', p: [7, 8, 9] }];
const KIND = [{ n: 'Balanced', ab: 0, pot: 0, sd: 0 }, { n: 'Ready sooner', ab: 5, pot: -1.5, sd: -1 }, { n: 'Long-term potential', ab: -5, pot: 1.5, sd: 1.5 }];
const U18N = ['Under-18 Premier Division', 'Under-18 Division One', 'Under-18 Division Two', 'Under-18 Division Three', 'Under-18 Division Four'];
const POSW = [1, 1.1, 2, 1.1, 1, 1.6, 1.1, 1, 1, 1.7];
const arBase = c => clamp(c.rep * .75 + c.dep.academy * 5, 5, 99); // where a club's academy reputation settles if results change nothing
const arWord = v => v > 88 ? 'Among the best in the country' : v > 75 ? 'Nationally admired' : v > 62 ? 'Well regarded' : v > 48 ? 'Solid' : v > 35 ? 'Known locally' : 'Barely known';
const youthAim = c => .45 * (c.lvl - 8 + c.dep.academy * 1.6) + .55 * (5 + c.ar * .86) - 1.8 + (c.id === G.club ? AREAS[G.ac.area].up - 1.2 : edge(c.id, YTH) * .5) - heat(c); // typical ceiling of a new scholar
const rare = v => { const w = v > 60 ? 60 + (v - 60) * .86 : v; return w > 75 ? 75 + (w - 75) * .74 : w; }; // the very top is meant to be hard to reach
const acCost = () => Math.max(4e3, G.fin.rv.all) * AREAS[G.ac.area].cost;
const inRes = p => p.res && p.own === G.club && !p.sn && age(p) < 21; // academy players who are not first-team squad members yet
const seniors = ci => squad(ci).filter(p => age(p) > 18).length;

function setupAcademy() { // new games, and saves from before the academy existed
  G.ac = { area: 1, look: 0, kind: 0, pros: [], pw: {}, res: [], log: [], pts: {}, d0: null };
  for (const c of G.clubs) c.ar = clamp(arBase(c) + (hash(c.id, 611) - .5) * 9, 4, 99);
  const l = G.clubs.filter(isEng).sort((a, b) => b.ar - a.ar).map(c => c.id), n = Math.ceil(l.length / U18N.length); G.ac.d0 = [G.club, me().ar]; G.u18 = U18N.map((n_, i) => ({ n: n_, clubs: l.slice(i * n, i * n + n) })).filter(d => d.clubs.length); startU18(); startYC();
}
function u18Str(c) { // half the club's usual standard, half the actual boys on its books
  const base = youthAim(c) - 15, k = squad(c.id).filter(p => age(p) < 19).map(p => p.ab + (p.pot - p.ab) * .3).sort((a, b) => b - a).slice(0, 5); while (k.length < 5) k.push(base); return base * .5 + avg(k) * .5 + c.dep.academy * .6 + edge(c.id, YTH) * .4;
}
function startU18() {
  for (const d of G.u18) { const o = d.clubs.slice(); for (let i = o.length - 1; i > 0; i--) { const j = ri(0, i);[o[i], o[j]] = [o[j], o[i]]; } d.ord = o; d.r = 0; d.tab = {}; for (const c of o) d.tab[c] = [0, 0, 0, 0, 0, 0, 0]; d.exp = o.slice().sort((a, b) => u18Str(C(b)) - u18Str(C(a))); }
  G.ac.res = [];
}
const u18Of = ci => G.u18.find(d => d.clubs.includes(ci)), u18Order = d => d.clubs.slice().sort((a, b) => { const x = d.tab[a], y = d.tab[b]; return y[6] - x[6] || (y[4] - y[5]) - (x[4] - x[5]) || y[4] - x[4] || a - b; }), u18Pos = ci => u18Order(u18Of(ci)).indexOf(ci) + 1;
const u18Pts = ci => { const d = u18Of(ci); if (!d || !d.r) return 0; const p = u18Pos(ci); return p === 1 ? 10 : clamp(Math.round((d.exp.indexOf(ci) + 1 - p) * .5), -4, 6); };
function playU18(all) { // everybody plays everybody once, August to April
  for (const d of G.u18) {
    const n = d.ord.length + d.ord.length % 2, R_ = n - 1, due = all ? R_ : Math.floor(clamp((G.day - wk(1)) / (7 * 34), 0, 1) * R_); if (d.r >= due) continue; const s = {}; for (const c of d.ord) s[c] = u18Str(C(c));
    for (; d.r < due; d.r++) for (let i = 0; i < n / 2; i++) {
      const at = k => k === 0 ? d.ord[0] : d.ord[1 + (k - 1 + d.r) % (n - 1)]; let h = at(i), a = at(n - 1 - i); if (h === undefined || a === undefined) continue; if ((i || d.r) % 2) [h, a] = [a, h];
      const e = (s[h] - s[a]) * .045 + .1, x = pois(1.5 * Math.exp(e)), y = pois(1.5 * Math.exp(-e)), f = (c, p, q) => { const t = d.tab[c]; t[0]++; t[p > q ? 1 : p === q ? 2 : 3]++; t[4] += p; t[5] += q; t[6] += p > q ? 3 : p === q ? 1 : 0; }; f(h, x, y); f(a, y, x);
      if (h === G.club || a === G.club) { G.ac.res.unshift([h, a, x, y]); G.ac.res.length = Math.min(6, G.ac.res.length); }
    }
  }
}

// ---------- the best teenagers, and who else wants them ----------
const maxChase = () => me().dep.academy > 3 ? 3 : 2, chased = () => G.ac.pros.filter(x => x.on && !x.done);
function newProspects() { // the names your recruiters bring back each November
  const c = me(), A_ = G.ac, ar = AREAS[A_.area], eng = G.clubs.filter(x => isEng(x) && x.id !== c.id), L = LOOK[A_.look].p, K = KIND[A_.kind]; A_.pros = [];
  for (let i = 0; i < ar.see; i++) {
    const pos = wpick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], j => POSW[j] * (L && L.includes(j) ? 5 : 1)), pot = clamp(gauss(youthAim(c) + 5 + K.pot, 5.5 + K.sd), 32, 96), ab = clamp(pot - 14 - rnd() * 14 + K.ab, 18, Math.min(62, pot - 5)), loc = A_.area === 0 || chance(.35) ? 1 : 0;
    const hot = c.ar + (pot - youthAim(c) - 5) * .7, near = eng.filter(x => x.ar > hot - 9 && x.ar < hot + 11), riv = []; for (let j = 0, m = A_.area === 0 ? 1 : ri(1, 2); j < m && near.length; j++) { const r = wpick(near, x => dirOf(x.id) ? 3 : 1).id; if (!riv.includes(r)) riv.push(r); } if (!riv.length) riv.push(eng.slice().sort((a, b) => Math.abs(a.ar - hot) - Math.abs(b.ar - hot))[0].id);
    const small = eng.filter(x => x.ar < c.ar - 4 && !riv.includes(x.id)), at = small.length && chance(.35) ? pick(small).id : -1, half = 8.5 - c.dep.academy * .7 - c.dep.scouting * .5, mid = pot + (rnd() - .5) * 1.4 * half, nat = chance(.88) ? natIdx('England') : pick([natIdx('Wales'), natIdx('Scotland'), natIdx('Nigeria'), natIdx('Ghana')]);
    A_.pros.push({ id: G.msgId++, n: genName(nat), nat, pos, ab, pot, a: chance(.5) ? 15 : 16, lo: Math.round(mid - half), hi: Math.round(Math.min(97, mid + half)), loc, at, riv, up: 0, fee: at < 0 ? 0 : nice(4e3 * Math.exp(.1 * (clamp(mid, 40, 92) - 45)) * G.infl) });
  }
  A_.pros.sort((a, b) => b.lo + b.hi - a.lo - a.hi); const t = A_.pros[0];
  mail('academy', `${A_.pros.length} teenagers your recruiters like`, `They will all pick a club on ${fdate(sday(5, 14), 2)} and join it in the summer. You can go after ${maxChase()}. ${t.n}, ${POSN[t.pos].toLowerCase()}, is the pick of them. Also interested: ${rivN(t.riv[0])}.`, { acad: 1 });
}
const rivN = ci => dirOf(ci) ? `${dirOf(ci).n} at ${C(ci).s}` : C(ci).s;
const pull = x => me().ar + (x.loc ? 7 : 0) + x.up + (x.path ? 7 : 0) + ax('y') * .06 - ax('d') * .03 + (coach() ? (coach().youth - 11) * .5 : -3) + pf('kid'), rpull = ci => C(ci).ar + edge(ci, YTH) * 1.2;
const winP = x => x.riv.reduce((p, r) => p * 1 / (1 + Math.exp(-(pull(x) - rpull(r)) / 5)), 1);
const oddsW = p => p > .75 ? 'Strong favourites' : p > .55 ? 'Ahead' : p > .4 ? 'Too close to call' : p > .2 ? 'Behind' : 'Long shot';
function chase(id) { const x = G.ac.pros.find(x => x.id === id); if (!x || x.done) return ''; if (x.on) { x.on = 0; x.path = 0; return ''; } if (chased().length >= maxChase()) return `Your staff can only chase ${maxChase()} at once.`; x.on = 1; return ''; }
function decisionDay() { // every family picks a club
  const A_ = G.ac, out = []; let w = 0; for (const x of A_.pros) {
    if (x.done) continue; const best = x.riv.slice().sort((a, b) => rpull(b) - rpull(a))[0]; let to = best;
    if (x.on) { const p = winP(x), broke = x.fee > G.fin.bud || x.fee > G.fin.cash; if (!broke && chance(p)) { to = G.club; w++; if (x.fee) { G.fin.bud -= x.fee; post('Academy signings', -x.fee); } mark('kidwon'); duel(dirOf(best), 1, `${x.n}, ${x.a}, chose your academy over ${C(best).s}`); out.push(`${x.n} has said yes to you ahead of ${C(best).s}.${x.fee ? ` Compensation to ${C(x.at).s}: ${money(x.fee)}.` : ''}`); } else { duel(dirOf(best), 0, `${x.n}, ${x.a}, chose ${C(best).s} over your academy`); out.push(broke ? `${x.n} wanted to come, but you could not cover the ${money(x.fee)} compensation. He goes to ${C(best).s}.` : `${x.n} has chosen ${C(best).s}.`); } }
    else out.push(`${x.n} goes to ${C(best).s}. You did not ask.`); x.done = 1; x.to = to; (A_.pw[to] ||= []).push(x);
  }
  if (out.length) mail('academy', w ? `${w} of the teenagers you wanted ${w > 1 ? 'are' : 'is'} coming` : 'The families have decided', out.join('\n') + (w ? '\n\nAnyone who said yes arrives with the summer intake.' : ''), { acad: 1 });
}

// ---------- the end of the academy year ----------
const noTrace = p => p.gen && !p.jwin && !p.mn && !G.kn[p.id] && !G.short.includes(p.id); // an invented player nobody has bought, scouted or worked with
function academyEnd() { // before the squads turn over: tables final, reputations move, the best and worst swap divisions
  playU18(1); const A_ = G.ac; for (const p of G.players) if (p.x === 1) { if (noTrace(p)) (G.spare ||= []).push(p.id); p.x = 2; } // long-gone invented players hand their place in the list to newcomers
  for (const p of squad(G.club)) if (p.res && p.st[4] >= 5) p.sn = 1; for (const q of G.promises) if (q.k === 'path' && !q.st) q.got = (q.got || 0) + P(q.pid).st[4];
  A_.pts = {}; for (const d of G.u18) for (const c of d.clubs) A_.pts[c] = u18Pts(c);
  const gr = {}; for (const p of G.players) if (!p.x && p.gen && p.hg !== undefined && p.own === p.hg && p.st[4] >= 10 && age(p) < 24) gr[p.hg] = (gr[p.hg] || 0) + 1;
  for (const c of G.clubs) {
    const b = arBase(c), g = Math.min(3, (gr[c.id] || 0) * 1), d = isEng(c) && u18Of(c.id); let r = 0; if (d) { const pos = u18Pos(c.id), ex = d.exp.indexOf(c.id) + 1; r = clamp((ex - pos) * .35, -3, 3.5) + (pos === 1 ? 2 : 0); if (c.id === G.club) A_.last = { season: G.season, div: d.n, pos, exp: ex, n: d.clubs.length, pts: u18Pts(c.id) }; }
    const o = c.ar; c.ar = clamp(c.ar + (b - c.ar) * .22 + r + g, 4, 99); if (c.id === G.club) A_.log.unshift({ s: G.season, club: c.id, from: o, to: c.ar, r, g, b: (b - o) * .22 }); A_.log.length = Math.min(A_.log.length, 12);
  }
  const L = A_.last, o = G.u18.map(u18Order); for (let i = 0; i < G.u18.length; i++) if (o[i][0] !== undefined && i < 1) news(`${C(o[i][0]).s} win the ${U18N[0]}`, 'The best under-18 side in the country.');
  if (L && L.season === G.season) { L.to = 0; if (L.pos === 1) { mark('u18'); news(`${me().s} win the ${L.div}`, 'The under-18s are champions.'); } const k = G.owner === 'custodian' || G.owner === 'trader' ? 1.6 : 1; bump({ trust: (L.pos === 1 ? 3 : clamp((L.exp - L.pos) * .25, -2, 2)) * k, fans: L.pos === 1 ? 3 : 0 }); }
  for (let i = 0; i + 1 < o.length; i++) { const dn = o[i].slice(-3), up = o[i + 1].slice(0, 3); G.u18[i].clubs = G.u18[i].clubs.filter(c => !dn.includes(c)).concat(up); G.u18[i + 1].clubs = G.u18[i + 1].clubs.filter(c => !up.includes(c)).concat(dn); if (L && dn.includes(G.club)) L.to = -1; if (L && up.includes(G.club)) L.to = 1; }
}
function intakeFor(c) { // three or four new scholars, every club, every summer
  const n = 3 + ri(0, 1), mine = c.id === G.club, K = mine ? KIND[G.ac.kind] : KIND[0], L = mine ? LOOK[G.ac.look].p : null, m = youthAim(c), out = [];
  for (const x of (G.ac.pw[c.id] || []).slice(0, n)) { const p = mkYouth(c.id, x.a < 16 ? 16 : 17, x.ab, x.pot, x.pos); p.n = x.n; p.nat = x.nat; p.res = 1; p.pw = 1; out.push(p); if (mine && x.path) promise({ to: 'player', k: 'path', keep: 1, pid: p.id, n: 5, got: 0, due: dayOf(G.season + 2, 6, 20), txt: `${p.n} will get five senior starts, here or on loan, by June ${G.season + 2}.` }); }
  while (out.length < n) { const pot = clamp(rare(gauss(m + K.pot, 7 + K.sd) + (chance(.03) ? ri(6, 14) : 0)), 25, 96), p = mkYouth(c.id, ri(16, 17), clamp(pot - 13 - rnd() * 16 + K.ab, 18, Math.min(66, pot - 3)), pot, wpick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], j => POSW[j] * (L && L.includes(j) ? 5 : 1))); p.res = 1; out.push(p); }
  if (mine) { for (const p of out) { p.role0 = p.prole = 0; p.mn = 1; } G.ac.in = out.map(p => p.id); } return out;
}
function academyStart(told) { // after the squads turn over
  G.ac.pw = {}; G.ac.pros = []; startU18(); startYC(); const c = me(), L = G.ac.last, g = G.ac.log[0], ks = (G.ac.in || []).map(P).sort((a, b) => estMid(b, 'pot') - estMid(a, 'pot')); if (!told || !ks.length) return; const b = ks[0], q = estMid(b, 'pot'), D = v => Math.round(v * 10) / 10;
  mail('academy', `Summer intake: ${ks.length} new scholars join the reserves`, `${q > c.lvl + 6 ? `The staff are trying not to get excited about ${b.n}. They are failing.` : q > c.lvl - 2 ? `${b.n} looks the pick of them, and could make it here.` : 'A thin year. One or two might have a career, probably somewhere else.'}\n\n${ks.map(p => `${p.n}, ${age(p)}, ${POSN[p.pos].toLowerCase()}${p.pw ? ', the one you won' : ''}`).join('\n')}${L ? `\n\nUnder-18s: ${ord(L.pos)} of ${L.n} in the ${L.div}, expected ${ord(L.exp)}.${L.to > 0 ? ' Promoted.' : L.to < 0 ? ' Relegated.' : ''}` : ''}${g ? ` Academy reputation ${Math.round(g.from)} to ${Math.round(g.to)}.` : ''}`, { pids: ks.map(p => p.id), pid: b.id });
}
function topUp(c) { // a rival club short of senior players signs free agents first, then invents
  let k = 21 - seniors(c.id); if (k <= 0) return; const F = G.fpool || [], hot = heat(c); for (let t = 0; t < 60 && k > 0 && F.length; t++) { const i = Math.floor(rnd() * F.length), p = F[i]; if (p.c < 0 && p.ab > c.lvl - 11 - hot && p.ab < c.lvl + 2 - hot * 2.5) { p.own = c.id; moveTo(p, c.id); p.ce = G.season + ri(1, 2); p.w = nwage(mktWage(p.ab, isEng(c) ? lg(c).tier : 2, age(p))); p.jy = G.season; p.jwin = winKey(); p.fa = undefined; p.mor = 70; p.role = -1; F.splice(i, 1); k--; } }
  while (k-- > 0) { const ab = clamp(gauss(c.lvl - 7 - hot, 3), 20, 90); mkYouth(c.id, ri(19, 23), ab, ab + rnd() * 7, wpick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], j => POSW[j])); }
}
function academyJob() { G.ac.pros = []; G.ac.last = null; G.ac.res = []; G.ac.in = null; if (G.day >= sday(11, 1) && G.day < sday(5, 1)) newProspects(); }
function academyDay() { ycDay(); if (G.day === sday(11, 1)) newProspects(); if (G.day === sday(5, 14)) decisionDay(); if (G.day === sday(1, 8)) { const d = u18Of(G.club), p = u18Pos(G.club), e = d.exp.indexOf(G.club) + 1; mail('academy', `Under-18s: ${ord(p)} at the halfway point`, `${d.n}. The staff expected about ${ord(e)}. ${p <= e - 3 ? 'Other academies have started asking what you are doing.' : p > e + 3 ? 'If it stays like this, some families will look elsewhere.' : 'Much as planned.'}`, { acad: 1 }); } }

// ---------- the FA Youth Cup: every English club, one winner ----------
const YCN = 'FA Youth Cup', YCR = [['First round', 10, 31], ['Second round', 11, 28], ['Third round', 12, 13], ['Fourth round', 1, 17], ['Fifth round', 2, 10], ['Quarter-final', 3, 7], ['Semi-final', 4, 11], ['Final', 5, 8]];
const ycDue = k => sday(YCR[k][1], YCR[k][2]);
function startYC() { G.yc = { k: 0, alive: G.clubs.filter(c => isEng(c) && lg(c).tier > 2).map(c => c.id), hist: [], draw: null, bye: [], past: (G.yc && G.yc.past) || [], out: 0 }; ycDraw(); }
function ycDraw() { // the top two divisions come in at the third round, as in real life
  const Y = G.yc; if (Y.k === 2) Y.alive = Y.alive.concat(G.clubs.filter(c => isEng(c) && lg(c).tier < 3).map(c => c.id)); const pool = Y.alive.slice().sort((a, b) => C(b).ar - C(a).ar), n = pool.length, big = Y.k < 2 ? Math.ceil(n / 2) : 2 ** (7 - Y.k), ties = clamp(n - big, n > 1 ? 1 : 0, Math.floor(n / 2)); Y.bye = pool.splice(0, n - ties * 2); pool.sort(() => rnd() - .5); Y.draw = []; for (let i = 0; i < ties; i++) Y.draw.push([pool[2 * i], pool[2 * i + 1]]);
}
const ycTie = () => G.yc.draw && G.yc.draw.find(t => t.includes(G.club));
function ycRound(quiet) {
  const Y = G.yc, nm = YCR[Y.k][0], rows = [], next = Y.bye.slice(), last = Y.k === 7, was = Y.alive.includes(G.club);
  for (const [h, a] of Y.draw) { const d = (u18Str(C(h)) - u18Str(C(a))) * .05 + .08 + (h === G.club ? Y.boost || 0 : 0) + gauss(0, .12), x = pois(1.45 * Math.exp(d)), y = pois(1.45 * Math.exp(-d)), p = x === y ? 1 : 0, w = x > y ? h : y > x ? a : chance(.5) ? h : a; next.push(w); rows.push([h, a, x, y, w, p]); if (Y.k === 6) C(w === h ? a : h).ar = Math.min(99, C(w === h ? a : h).ar + 1.5); }
  Y.hist.push({ n: nm, m: rows }); Y.alive = next; Y.boost = 0; const t = rows.find(r => r.includes(G.club) && (r[0] === G.club || r[1] === G.club)), won = t && t[4] === G.club, kid = squad(G.club).filter(p => p.own === G.club && age(p) < 19).sort((a, b) => b.ab - a.ab)[0];
  if (last) { const r = rows[0], w = next[0], l = w === r[0] ? r[1] : r[0]; Y.win = w; Y.k = 8; Y.draw = null; Y.past.unshift([G.season, w, l]); if (Y.past.length > 20) Y.past.length = 20; C(w).ar = Math.min(99, C(w).ar + 6); C(l).ar = Math.min(99, C(l).ar + 3); C(w).rep = Math.min(98, C(w).rep + .5); if (!quiet) news(`${C(w).s} win the ${YCN}`, `${C(r[0]).s} ${r[2]}-${r[3]} ${C(r[1]).s}${r[5] ? ', on penalties' : ''}.`); } else { Y.k++; ycDraw(); }
  if (quiet || !t) { if (!quiet && was && !t && !last) mail('academy', `${YCN}: straight through`, `No tie for you in the ${nm.toLowerCase()}. ${ycNext()}`, { acad: 1 }); return; }
  const opp = t[0] === G.club ? t[1] : t[0], sc = t[0] === G.club ? `${t[2]}-${t[3]}` : `${t[3]}-${t[2]}`, pen = t[5] ? ', decided on penalties' : '';
  if (won) { if (kid) kid.mor = Math.min(100, kid.mor + 6); me().ar = Math.min(99, me().ar + .4); const big = Y.k > 5 && !last; G.delta = {}; if (last) { G.career.trophies.push([G.season, YCN, G.club]); mark('ycup'); for (const p of squad(G.club)) if (age(p) < 19 && p.own === G.club) { p.mor = 95; p.pot = Math.min(97, p.pot + 1.5); } bump({ trust: G.owner === 'custodian' || G.owner === 'trader' ? 12 : 8, fans: 12, media: 10, room: 2 }); sty({ y: 10 }); } else bump({ fans: big ? 3 : 1, media: big ? 3 : 1, trust: big ? 2 : 0 }); const e = bumpText(G.delta); G.delta = null;
    mail('academy', last ? `${me().s} win the ${YCN}` : `${YCN}: through to the ${YCR[Y.k][0].toLowerCase()}`, last ? `${sc} against ${C(opp).s} in the final${pen}. ${kid ? `${kid.n} lifts the most famous trophy in youth football. ` : ''}Every family in the country with a talented child saw it.\n\n${e}` : `${sc} against ${C(opp).s}${pen}. ${ycNext()}${e ? `\n\n${e}` : ''}`, { acad: 1, pid: kid && kid.id }); }
  else { Y.out = 1; if (last) bump({ fans: 5, media: 5, trust: 3 }); mail('academy', last ? `Beaten in the ${YCN} final` : `Out of the ${YCN}`, `${sc} against ${C(opp).s} in the ${nm.toLowerCase()}${pen}. ${last ? 'They will remember getting there. So will the families of the next lot.' : Y.k > 6 ? 'One game from the final. It still did the academy a lot of good.' : Y.k > 4 ? 'A decent run, and a few names in other clubs\' notebooks.' : 'Early, and quiet on the bus.'}`, { acad: 1 }); }
}
function ycNext() { const Y = G.yc, t = ycTie(); return Y.k > 7 ? '' : t ? `Next: ${C(t[0] === G.club ? t[1] : t[0]).s} ${t[0] === G.club ? 'at home' : 'away'} in the ${YCR[Y.k][0].toLowerCase()} on ${fdate(ycDue(Y.k), 2)}.` : `You have a bye in the ${YCR[Y.k][0].toLowerCase()}.`; }
function ycDay(quiet) { const Y = G.yc; while (Y.k < 8 && ycDue(Y.k) <= G.day) ycRound(quiet || ycDue(Y.k) < G.day - 1); if (!quiet && Y.k > 2 && Y.k < 8 && G.day === ycDue(Y.k) - 7 && ycTie() && ycTie()[0] === G.club) ask('ycup', { k: Y.k }); }
EV.ycup = { d: 1, exp: 6, t: x => [`${YCN} ${YCR[x.k][0].toLowerCase()}: where do we play it?`, `${ycTie() ? C(ycTie()[1]).s : 'The opposition'} at home. The academy manager wants a night they will never forget. The head coach wants the pitch left alone.`], o: x => { const c = nice(G.fin.proj * .0004 + 800), go = (v, b, s, r, m) => () => { G.yc.boost = v; if (m) post('Matchday costs', -m); bump(b); sty(s); return r; }; return [[`The main stadium, free entry: ${money(c)}`, go(.2, { fans: 5, media: 3, coach: -3 }, { y: 5, m: 1 }, 'Six thousand turn up. The boys warm up forty minutes early.', c)], ['The main stadium, a fiver on the door', go(.12, { fans: 1, coach: -2 }, { y: 2 }, 'A proper crowd, and it pays for the floodlights.')], ['The training ground', go(0, { coach: 3 }, { y: -4 }, 'Two hundred people, one tea urn, a perfect pitch on Saturday.')]]; } };

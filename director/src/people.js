'use strict';
// ---------- owner, head coach, dressing room, fans: managing up, down and sideways ----------
function mail(k, t, b, x) { G.inbox.unshift({ id: G.msgId++, d: G.day, k, t, b, x: x || {}, r: 0 }); if (G.inbox.length > 160) G.inbox.length = 160; G.halt = 1; }
function news(t, b) { G.news.unshift([G.day, t, b || '']); if (G.news.length > 140) G.news.length = 140; }
const METERS = { trust: 'Owner', coach: 'Head coach', room: 'Dressing room', fans: 'Fans', media: 'Media' };
function bump(o) {
  for (const k in o) { let v = o[k] * (1 + pf('calm')); if (!v) continue; if (k === 'fans' && v < 0 && myClub()) v *= 1.2; if (k === 'trust') { if (v < 0) v = v / OWNERS[G.owner].pat * (1 + G.diff * .15); else if (G.trust > 50) v *= 1 - (G.trust - 50) / 70; const a = G.trust; G.trust = clamp(G.trust + v, 0, 100); v = G.trust - a; } else if (k === 'coach') { const c = coach(); if (c) { if (v > 0 && c.rel > 50) v *= Math.max(.08, (100 - c.rel) / 50); c.rel = clamp(c.rel + v, 0, 100); } } else if (k === 'room') { if (v > 0 && G.room > 55) v *= (100 - G.room) / 45; for (const p of squad(G.club)) p.mor = clamp(p.mor + v, 0, 100); G.room = clamp(G.room + v, 0, 100); } else { if (v > 0 && G[k] > 52) v *= (100 - G[k]) / 48; if (k === 'media') v *= 1 + Math.max(0, ax('s')) * .004; G[k] = clamp((G[k] ?? 50) + v, 0, 100); } if (G.delta) G.delta[k] = (G.delta[k] || 0) + v; }
}
function bumpText(d) { return Object.entries(d).filter(([k, v]) => METERS[k] && Math.abs(v) >= .5).map(([k, v]) => `${METERS[k]} ${v > 0 ? '+' : '−'}${Math.abs(Math.round(v)) || 1}`).join(', '); }

// ---------- promises ----------
function promise(o) { G.promises.push({ id: G.msgId++, d: G.day, st: 0, ...o }); }
function endPromise(q, ok) { q.st = ok ? 1 : -1; sty({ d: ok ? -3 : 5 }); mark(ok ? 'kept' : 'broken'); const w = q.to === 'player' ? 0 : q.v || 8; if (q.to === 'player') { const p = P(q.pid); if (p.own === G.club) { p.mor = clamp(p.mor + (ok ? 10 : -24), 0, 100); if (!ok) { p.want = 1; bump({ room: -2 }); } } } else bump({ [{ owner: 'trust', coach: 'coach', fans: 'fans' }[q.to]]: ok ? w * .7 : -w * 1.3 }); mail('promise', ok ? 'Promise kept' : 'Promise broken', `${q.txt} ${ok ? 'You said it, you did it, and it was noticed.' : 'You gave your word and it did not happen. People remember.'}`, q.pid ? { pid: q.pid } : 0); }
function settle(ev, p, amt) { for (const q of G.promises) { if (q.st) continue; if (ev === 'sign' && q.k === 'sign' && posFit(p, q.pos) >= .86 && p.ab >= me().lvl - 3) endPromise(q, 1); if (ev === 'sell' && q.k === 'nosell' && q.pid === p.id) endPromise(q, 0); if (ev === 'sell' && q.k === 'letgo' && q.pid === p.id) q.st = 1; if (ev === 'sell' && q.k === 'raise') { q.got = (q.got || 0) + amt; if (q.got >= q.amt) endPromise(q, 1); } } }
function duePromises() {
  for (const q of G.promises) if (!q.st && G.day >= q.due) {
    if (q.k === 'pos') endPromise(q, posOf(G.club) <= q.n); else if (q.k === 'mins') { const p = P(q.pid); if (p.own !== G.club) { q.st = 1; continue; } endPromise(q, p.st[4] - q.s0 >= q.n || p.inj > G.day - 30); }
    else if (q.k === 'path') { const p = P(q.pid); if (p.own !== G.club) { q.st = 1; continue; } endPromise(q, (q.got || 0) + p.st[4] >= q.n); } else if (q.k === 'nosell') { if (q.to === 'fans') endPromise(q, 1); else { q.st = 1; bump({ coach: 3 }); } } else if (q.k === 'pts') { const t = lg(me()).tab[G.club]; endPromise(q, t[6] - q.s0 >= q.n); } else if (q.k === 'letgo') q.st = 1; else if (KEEPS[q.k]) endPromise(q, !!KEEPS[q.k](q)); else endPromise(q, 0);
  }
}

// ---------- the owner's targets ----------
function ranked(l) { return l.clubs.slice().sort((a, b) => (C(b).lvl + C(b).rep * .12) - (C(a).lvl + C(a).rep * .12)); }
const expPos = ci => ranked(lg(C(ci))).indexOf(ci) + 1;
function targetPos(e, amb) { const n = lg(me()).clubs.length; const step = Math.max(2, Math.round(n * .13)); return clamp(e + (amb < 0 ? step - 1 : amb > 0 ? -step : 0), 1, n - (lg(me()).tier < 5 ? [0, 3, 3, 4, 2][lg(me()).tier] : 0)); }
function targetName(pos) { const l = lg(me()), n = l.clubs.length; if (pos === 1) return 'Win the league'; if (l.tier === 1) return pos <= 5 ? `Champions League place (top 5)` : pos <= 8 ? `European place (top ${pos})` : pos >= n - 4 ? 'Stay up' : `Finish ${ord(pos)} or better`; const a = [0, 0, 2, 2, 3, 1][l.tier], po = a + 4; return pos <= a ? 'Automatic promotion' : pos <= po ? `Reach the play-offs (top ${po})` : pos >= n - 5 ? 'Avoid relegation' : `Finish ${ord(pos)} or better`; }
function objectives() { // [{name, detail, done 0..1, weight}]
  const o = G.obj; if (!o) return []; const l = lg(me()), pos = posOf(G.club), pl = l.tab[G.club][0], cr = costRatio(), cap = TIER[l.tier].cap, res = [{ n: targetName(o.pos), d: pl ? `Now ${ord(pos)}` : 'Season not started', ok: pl ? clamp(1 - (pos - o.pos) / 6, 0, 1) : .5, w: 3 }];
  const kids = sum(squad(G.club).filter(p => p.hg === G.club || age(p) <= 21).map(p => p.st[4])), sg = G.sgn.filter(s => s[1] > 0), av = avg(sg.map(s => s[2]));
  const F = { profit: ['Make ' + money(o.x) + ' profit on player sales', `So far ${money(G.fin.profit)}`, clamp(G.fin.profit / o.x, 0, 1)], ratio: [`Squad cost ratio under ${pc(o.x)}`, `Now ${pc(cr)}`, clamp(1 - (cr - o.x) / .12, 0, 1)], debt: ['Finish the season with money in the bank', `Balance ${money(G.fin.cash)}`, G.fin.cash > 0 ? 1 : 0], young: ['Keep the average age of paid signings at 24 or under', sg.length ? `Average ${av.toFixed(1)}` : 'No fees paid yet', sg.length ? clamp(1 - (av - 24) / 3, 0, 1) : .6], kids: [`${o.y} league and cup starts for under-22s and academy players`, `${kids} so far`, clamp(kids / o.y, 0, 1)], star: ['Sign a player who walks into the first team', G.sgn.some(s => s[3]) ? 'Done' : 'Not yet', G.sgn.some(s => s[3]) ? 1 : 0], cup: ['Reach the last 16 of a cup', G.cupBest >= 2 ? 'Done' : 'Not yet', G.cupBest >= 2 ? 1 : 0] };
  for (const k of o.ex) res.push({ n: F[k][0], d: F[k][1], ok: F[k][2], w: 1, k }); return res;
}
const OBJ = { benefactor: ['star', 'cup'], trader: ['profit', 'young'], custodian: ['debt', 'kids'], investor: ['ratio', 'profit'], showman: ['star', 'cup'] };
function setObjective(amb) {
  const c = me(), l = lg(c), e = expPos(c.id), pos = targetPos(e, amb), ow = OWNERS[G.owner], base = budgetFor(c); G.obj = { amb, exp: e, pos, ex: OBJ[G.owner], x: 0, y: l.tier === 1 ? 45 : 80 };
  G.obj.x = G.owner === 'trader' ? nice(base * .8 + 2e4) : G.owner === 'investor' ? 0 : 0; if (G.owner === 'investor') { G.obj.ex = ['ratio', 'debt']; G.obj.x = TIER[l.tier].cap - .06; }
  let b = base * ow.money * [.7, 1, 1.35][amb + 1] * (.75 + G.trust / 220) * (1 - G.diff * .12) + Math.min(G.carry || 0, base * 1.5); if (G.fin.cash < b * 1.1 + G.fin.proj * .03) { const gap = b * 1.1 + G.fin.proj * .03 - G.fin.cash, give = G.owner === 'benefactor' || G.owner === 'showman' ? gap : gap * .5; G.fin.cash += give; b = Math.max(2e4, Math.min(b, G.fin.cash * .85)); }
  if (G.embargo) b *= .4; G.fin.bud = G.fin.bud0 = nice(Math.max(2e4, b)); G.fin.wb = nice(wages(c.id) * [1.04, 1.1, 1.18][amb + 1]); return chSetup(b);
}

// ---------- after each of your matches ----------
function mineAfter(r, o) {
  const h = r.h === G.club, gf = h ? r.hg : r.ag, ga = h ? r.ag : r.hg, opp = h ? r.a : r.h, e = ptsExp(h ? r.lh : r.la, h ? r.la : r.lh), pts = gf > ga ? 3 : gf === ga ? 1 : 0, eu = G.euro.find(x => x.n === r.comp);
  r.rn = o.rn; G.last = r; G.show = 'match'; G.halt = 1; const x = ptsExp(h ? r.xh : r.xa, h ? r.xa : r.xh);
  G.mine.push({ d: G.day, comp: r.comp, rn: o.rn, h: r.h, a: r.a, hg: r.hg, ag: r.ag, w: r.win, pens: r.pens, xf: h ? r.xh : r.xa, xa: h ? r.xa : r.xh, pts, xp: x, e, lg: o.lg ? 1 : 0, eu: eu ? 1 : 0, e_: 0 }); for (const q of squad(opp)) if (q.st[0]) learn(q, 62, .12); G.mine[G.mine.length - 1].e = e; matchDone(G.mine[G.mine.length - 1]); playerWatch(r); if (eu || /Play-off/.test(r.comp)) G.mine[G.mine.length - 1].e2 = 1;
  if (h || o.neutral) { const t = TIER[lg(me()).tier], inc = (o.neutral ? 30000 : r.att) * (t.yield + (lg(me()).tier === 1 ? (me().rep - 80) * 1.2 : 0)) * G.infl * (o.lg ? 1 : .8) * (h && !o.neutral ? pxSpend() : 1); post('Gate receipts', inc); if (!o.lg && !eu) G.fin.cup += inc; }
  if (eu) { const b = UEFA[eu.id][1] * pts / 3; if (b) { post('UEFA prize money', b); G.fin.euro += b; } }
  if (!G.obj) setObjective(0);
  const k = coach(); let t = (pts - e) * .75; if (o.lg && lg(me()).tab[G.club][0] > 4) t += clamp((G.obj.pos - posOf(G.club)) * .13, -1, .55); if (o.lg && G.obj.pos <= lg(me()).clubs.length - 3 && lg(me()).tab[G.club][0] > 9 && posOf(G.club) > lg(me()).clubs.length - [0, 3, 3, 4, 2, 0][lg(me()).tier]) t -= .7; if (!o.lg) t = o.ko ? (r.win === G.club ? 1 : -.8) * (C(opp).rep < me().rep - 6 && r.win !== G.club ? 2.4 : 1) : t * .6;
  bump({ trust: t * .95, fans: (pts - e) * 1.05 + (gf - ga > 2 ? .8 : gf - ga < -2 ? -1.6 : 0), media: (pts - e) * .8 }); if (k) { k.back = clamp(k.back + (pts - e) * 2.2, 0, 100); }
  for (const p of squad(G.club)) p.mor = clamp(p.mor + (pts - 1.3) * .9, 0, 100); if (r.win === G.club && !o.lg && !eu && o.ko) { const c = G.cups.find(c => c.n === r.comp); if (c) { const s = c.sched.length - c.hist.length; G.cupBest = Math.max(G.cupBest, { 5: 1, 4: 2, 3: 3, 2: 4, 1: 5 }[s] || 0); } }
  if (G.over) return; for (const p of squad(G.club)) if (p.adds && p.st[0] >= 25 && !p.addp) { p.addp = 1; post('Add-ons', -p.adds[0]); G.fin.bud -= p.adds[0]; p.bk += p.adds[0]; mail('money', `Add-ons triggered for ${sur(p)}`, `He has reached 25 appearances, so ${money(p.adds[0])} is due to ${C(p.adds[1]).s}. It comes out of your transfer budget.`, { pid: p.id }); p.adds = undefined; }
  checkOwner();
}
function checkOwner() {
  if (G.over) return; if (G.trust <= 2) return sacked('The owner called at eight in the morning. It took four minutes.');
  if (G.trust < 17 && !G.used.ult) { G.used.ult = 1; ask('ultimatum', {}); }
}
function sacked(why) { const c = me(), pay = G.career; pay.sacked++; pay.rep = clamp(pay.rep - 7, 20, 99); pay.jobs.push([G.jobStart, G.day, G.club, why]); G.over = { why, club: G.club, offers: offersFor(-15, -1) }; G.halt = 1; }
function offersFor(lo, hi) { const r = G.career.rep, out = G.clubs.filter(c => isEng(c) && lg(c).tier < 5 && c.id !== G.club && c.rep >= r + lo && c.rep <= r + hi); const l = out.sort(() => rnd() - .5).slice(0, 3).map(c => c.id); if (l.length || hi >= 0 || G.career.sacked > 4) return l; return G.clubs.filter(c => isEng(c) && lg(c).tier < 5 && c.id !== G.club).sort((a, b) => a.rep - b.rep).slice(0, 6).sort(() => rnd() - .5).slice(0, 2).map(c => c.id); }

// ---------- weekly and monthly rhythms ----------
const promised = p => p.prole ?? p.role0;
function mood(p) { // where his morale is heading, and why
  const k = coach(), why = []; let t = 60 + (k ? (k.man - 11) * .7 : -4) + (G.form5 || 0); const lt = lg(me()).tab[G.club][0], pl = G.mine.length;
  if (pl > 5 && !(p.inj > G.day) && p.c === G.club) { const share = p.st[4] / pl, want = [0, .18, .5, .72][promised(p) ?? 1] || 0, gap = want - share; if (gap > .12) { t -= gap * 62 * (age(p) < 21 ? .6 : 1); why.push('not playing as much as he was told he would'); } else if (share > .6) { t += 6; why.push('playing regularly'); } }
  const fair = mktWage(p.ab, lg(me()).tier, age(p)); if (p.w < fair * .62 && p.ab > me().lvl - 3) { t -= 9; why.push('underpaid next to the market'); } if (yrsLeft(p) < 1 && p.ab > me().lvl - 3 && p.own === G.club) { t -= 5; why.push('contract running down'); }
  if (trait(p, 1) > 14 && p.ab > me().lvl + 5) { t -= 7; why.push('thinks he should be at a bigger club'); } if (p.want) { t -= 10; why.push('wants to leave'); } if (p.settle > G.day) { t -= 5; why.push('still settling in'); } t += clamp(fac('training'), -2, 3) * 1.2; return [clamp(t, 5, 95), why];
}
function weekly() {
  checkAch(); playU18();
  const c = me(), k = coach(), sq = squad(G.club), last5 = G.mine.slice(-5); G.form5 = last5.length ? (sum(last5.map(m => m.pts)) - sum(last5.map(m => m.e))) * 1.3 : 0;
  const wb = wages(G.club) + coachWage(k || { q: 45 }); post('Wages', -wb * 1); for (const p of sq) { const [t] = mood(p); p.mor += (t - p.mor) * .16; if (p.cv) p.cv *= .955; if (p.form > 1.2 && p.cv < 0) p.cv += .6; }
  const top = sq.slice().sort((a, b) => b.ab - a.ab).slice(0, 20); G.room += (avg(top.map(p => p.mor)) - G.room) * .3; if (sq.filter(p => age(p) > 20).length > 28) G.room -= .5;
  G.fans += (52 + pxFans() + (G.media - 50) * .1 + clamp((c.lvl - c.lvl0) * 2, -8, 8) - G.fans) * .025; if (k) { k.rel += (49 - k.rel) * .045; if (k.rel < 14 && chance(.18)) { mail('coach', `${k.n} resigns`, '"I was told I would be backed. I was not." He says rather more than that on the way to his car.'); bump({ trust: -7, fans: -5 }); interim(); } }
  if (G.room < 32 && chance(.25)) mail('room', 'The dressing room has turned', 'Results, wages, promises: pick your reason. Players are talking about you in the past tense. Performances will suffer until this is fixed.');
  if (G.fans < 22) { bump({ trust: -1.6 }); if (!G.used.prot) { G.used.prot = 1; ask('protest', {}); } }
  if (G.fin.cash < 0) { const lim = -G.fin.proj * .06; if (G.fin.cash < lim && !G.used.bank) { G.used.bank = 1; ask('bank', {}); } bump({ trust: -.5 }); }
  c.lvl = lvl(c.id); scoutWeek(); aiCoaches(); if (!G.over) styleWeek(); if (!G.over && G.mine.length + (inWindow() ? 1 : 0)) { eventWeek(); peopleWeek(); }
}
function interim() { const c = me(), k = coach(); if (k) { k.c = -1; k.out = G.day; } const n = mkCoach(genName(natIdx('England')), k ? k.style : c.style, clamp(c.lvl - 4 + rnd() * 5, 30, 90), G.club); n.interim = 1; n.form = k ? k.form : n.form; c.coach = n.id; n.rel = 65; n.since = G.day; }
function sackCost(k = coach()) { return k.interim ? 0 : nice(coachWage(k) * 52 * Math.max(.4, k.ce - G.season - .5) * .7); }
function sackCoach() {
  const k = coach(), cost = sackCost(k); post('Coach pay-offs', -cost); G.csack = (G.csack || 0) + 1; const poor = k.back < 45; sty({ d: 4, c: 3 }); bump({ trust: (poor ? [7, 2, -6, -12][Math.min(3, G.csack - 1)] : -9), fans: poor ? 4 : -8, room: poor ? 1 : -5 }); news(`${me().s} part company with ${k.n}`, `The club thanked him for his efforts.${G.csack > 1 ? ' The next one will be judged on you, not on him.' : ''}`); interim();
}
function coachList() { // who would come, and what you can tell about them
  const c = me(), ok = k => k.c !== G.club && !k.interim && k.n && Math.abs(k.q - c.lvl) < 14 && k.q < c.rep * .55 + c.lvl * .5 + 3; const free = G.coaches.filter(k => k.c < 0 && ok(k)).sort((a, b) => b.q - a.q).slice(0, 7), job = G.coaches.filter(k => k.c >= 0 && isEng(C(k.c)) && ok(k) && C(k.c).rep < c.rep - 4).sort((a, b) => b.q - a.q).slice(0, 5);
  return free.concat(job).map(k => { const h = 3.5 + (5 - c.dep.data) * .7, m = k.q + (hash(k.id, 60) - .5) * h; return { k, lo: Math.round(m - h), hi: Math.round(m + h), w: coachWage(k), comp: k.c >= 0 ? nice(coachWage(k, C(k.c)) * 52 * 1.6) : 0, fit: avg(squad(G.club).slice().sort((a, b) => b.ab - a.ab).slice(0, 15).map(p => styleFit(p, k.style))) }; });
}
function hireCoach(id, comp) {
  const k = G.coaches[id], old = coach(); if (comp > G.fin.bud) return 'You cannot cover the compensation from your transfer budget.'; coachWon(id, k.c); if (old) { old.c = -1; old.out = G.day; } if (k.c >= 0) { const c = C(k.c); c.coach = -1; aiHire(c); G.fin.bud -= comp; post('Coach pay-offs', -comp); }
  k.c = G.club; me().coach = id; k.rel = 68 + pfCoach(k); k.back = 58; k.since = G.day; k.ce = G.season + 3; k.interim = 0; k.mine = G.club; for (const p of squad(G.club)) { p.cv = 0; p.mor = clamp(p.mor + 4, 0, 100); } G.csack ||= 0; bump({ fans: k.q > me().lvl + 2 ? 5 : k.q < me().lvl - 5 ? -4 : 1, trust: k.q > me().lvl ? 2 : 0 }); news(`${k.n} is the new ${me().s} head coach`, `${STYLES[k.style].n} football, ${k.form}.`); return '';
}
function aiHire(c) { const f = G.coaches.filter(k => k.c < 0 && !k.interim && Math.abs(k.q - c.lvl) < 9 && G.day - k.out > 20); const e = edge(c.id, PPL), two = f.length && chance(Math.abs(e) * .16) ? [pick(f), pick(f)].sort((a, b) => (b.q - a.q) * e) : f, k = f.length ? two === f ? pick(f) : two[0] : mkCoach(genName(natOf(c)), pick(Object.keys(STYLES)), clamp(c.lvl + gauss(0, 3), 25, 95), -1); k.c = c.id; k.since = G.day; k.ce = G.season + 3; c.coach = k.id; return k; }
function aiCoaches() { const m = dt(G.day).getUTCMonth(); if (m === 5 || m === 6 || m === 7) return; for (const l of G.leagues) { if (l.r < 9) continue; const o = order(l), e = ranked(l); for (const ci of l.clubs) { if (ci === G.club) continue; const c = C(ci), k = G.coaches[c.coach]; if (!k || G.day - k.since < 100) continue; const gap = o.indexOf(ci) - e.indexOf(ci); if (gap > 5 && chance(.012 * (gap - 4) * (1 - edge(ci, PPL) * .06))) { k.c = -1; k.out = G.day; const n = aiHire(c); if (l.country === 'England') news(`${c.s} sack ${k.n}`, `${n.n} takes over with the club ${ord(o.indexOf(ci) + 1)}.`); } } } }
function monthly() {
  const c = me(), t = TIER[lg(c).tier], rv = G.fin.rv; post('Broadcast income', rv.tv / 12); post('Commercial income', rv.com / 12); post('Owner funding', G.fin.fund / 12); post('Running costs', -(rv.all * t.ops + deptRun(c)) / 12); post('Academy recruitment', -acCost() / 12); develop();
  if (G.proj && G.day >= G.proj.due) { const j = G.proj; G.proj = null; mark(j.k === 'stand' ? 'stand' : c.dep[j.k] >= 4 ? 'dept' : 'built'); if (j.k === 'stand') { c.cap += j.seats; c.att = Math.min(c.cap, Math.round(c.att + j.seats * .75)); G.fin.rv = revenue(c, G.obj ? G.obj.pos : 10); mail('club', 'The new stand is open', `${j.seats.toLocaleString('en-GB')} more seats. The first week is a sell-out. The other weeks are up to you.`); bump({ fans: 5 }); } else { c.dep[j.k] = Math.min(5, c.dep[j.k] + 1); if (j.k === 'scouting') hireScouts(); mail('club', `${DEPTS[j.k].n} upgraded`, `Now level ${c.dep[j.k]} of 5. ${DEPTS[j.k].d}.`); } }
}
const deptRun = c => sum(Object.keys(DEPTS).filter(k => k !== 'fanz').map(k => [0, 0, .004, .009, .016, .026][c.dep[k]])) * G.fin.rv.all * .5;
function develop() {
  for (const p of G.players) { if (p.x || p.c < 0 && age(p) < 30) continue; const a = age(p), mine = p.own === G.club, dep = p.own >= 0 ? C(p.own).dep : { training: 2 }, mins = clamp((p.mt - (p.m0 || 0)) / 3.5, 0, 1); p.m0 = p.mt;
    if (a < 28) { const g = (p.pot - p.ab) * (a < 21 ? .03 : a < 24 ? .034 : .026) * (.7 + dep.training * .11) * (.45 + mins * .85) * (.75 + trait(p, 0) * .023) * (mine && coach() && a < 22 ? .8 + coach().youth * .018 : 1) * (a < 23 && p.own >= 0 && !mine ? 1 + edge(p.own, YTH) * .03 : 1); p.ab = Math.min(p.pot, p.ab + g); if (mins < .1 && a > 20 && a < 25) p.pot = Math.max(p.ab, p.pot - .12); }
    else if (a >= (p.pos === 0 ? 34 : 31)) { p.ab -= (.06 + (a - (p.pos === 0 ? 33 : 30)) * .055) * (1.2 - trait(p, 0) * .02) * (AOFF[p.pos][0] > 1 ? 1.2 : 1); p.pot = Math.max(p.ab, Math.min(p.pot, p.ab)); } else p.pot = Math.max(p.ab, p.pot - .05); }
}

// ---------- scouting ----------
const scoutN = c => 1 + c.dep.scouting;
function hireScouts() { while (G.scouts.length < scoutN(me())) G.scouts.push({ n: genName(chance(.6) ? natIdx('England') : pick([natIdx('Spain'), natIdx('Germany'), natIdx('France'), natIdx('Italy'), natIdx('Portugal'), natIdx('Netherlands')])), q: clamp(Math.round(gauss(me().dep.scouting * .7 + 1.2, .8)), 1, 5), job: null, hit: 0 }); }
const REG = { any: 'Anywhere', eng: 'England', eur: 'Rest of Europe', wor: 'The Americas and Asia', home: 'Your own division' };
const inReg = (p, r) => { if (r === 'any') return true; if (p.c < 0) return r !== 'home'; const l = lg(C(p.c)), w = ['BRA1', 'ARG1', 'MLS1', 'MEXA', 'JAP1', 'RSK1'].includes(l.id); return r === 'eng' ? l.country === 'England' : r === 'home' ? l === lg(me()) : r === 'wor' ? w : !w && l.country !== 'England'; };
function learn(p, k, w = .5) { if (ours(p)) return; const o = know(p); if (k > o) G.kn[p.id] = clamp(o + (k - o) * w, 0, 97); } // one look only gets you part of the way
const scoutTop = s => 84 + s.q * 2, scoutRate = s => (.15 + s.q * .03) * (1 + pf('lrn'));
function scoutDay() { // a week's watching at a time: quick progress at first, slower later
  for (const s of G.scouts) { const j = s.job; if (!j || j.t === 'b' || G.day < j.end) continue; j.end = G.day + 7;
    if (j.t === 's') { const l = G.short.map(P).filter(p => !p.x && !ours(p) && know(p) < scoutTop(s) - 4).sort((a, b) => know(a) - know(b)); if (!l.length) { s.job = null; mail('scout', `${s.n} has finished the shortlist`, 'Everyone on it has been watched properly. Add more names or give me something else to do.'); } else learn(l[0], scoutTop(s), scoutRate(s) * 1.15); continue; }
    const p = P(j.pid); if (p.x || ours(p)) { s.job = null; continue; } learn(p, scoutTop(s), scoutRate(s)); j.n = (j.n || 0) + 1; const done = know(p) >= scoutTop(s) - 5;
    if (done || j.n === 3) mail('scout', `${done ? 'Full report' : 'First impressions'}: ${p.n}`, report(p, s) + (done ? '' : '\n\nI will keep watching. Give me a few more weeks and I will be surer.'), { pid: p.id }); if (done) s.job = null; }
}
function report(p, s) { const e = est(p), t = est(p, 'pot'), k = coach(), f = styleFit(p, k ? k.style : me().style), L = me().lvl, a = []; const m = (e[0] + e[1]) / 2; if (know(p) < 60) a.push('Early days, so treat this as a hunch.'); a.push(m > L + 5 ? 'Better than anything we have. The question is whether he would come.' : m > L ? 'Improves the first team today.' : m > L - 5 ? 'Squad level now.' : 'Not ready for us today.'); if (age(p) < 24 && (t[0] + t[1]) / 2 - m > 6) a.push('A lot more to come.'); a.push(f > .35 ? `Made for ${STYLES[k.style].n.toLowerCase()} football.` : f < -.35 ? 'Does not suit how the head coach plays.' : 'Neutral fit for the system.'); if (seen(p)) { if (p.ip > 11) a.push('Medical history is a real worry.'); else if (p.ip > 7) a.push('Has had his share of injuries.'); const pr = trait(p, 0); if (pr > 16) a.push('Model professional.'); if (pr < 5) a.push('Questions over his attitude to training.'); if (trait(p, 3) < 5) a.push('May take a long time to settle.'); } if (yrsLeft(p) < 1) a.push('Contract is up in the summer.'); a.push(`${s ? s.n + ' would' : 'We would'} ${m > L - 1 || t[1] > L + 4 ? 'move for him' : 'leave it'}.`); return a.join(' '); }
function scoutWeek() {
  for (const s of G.scouts) { const j = s.job; if (!j || j.t !== 'b' || G.day < j.next) continue; j.next = G.day + 14; const L = me().lvl, c = G.players.filter(p => !p.x && p.own !== G.club && p.own === p.c && p.pos === j.pos && age(p) <= j.age && inReg(p, j.reg) && !(G.seenB ||= {})[p.id] && p.ab > L - (j.age < 23 ? 14 : 5) && p.ab < L + 12 && (p.pot > L + 1 || p.ab > L)); const N = Math.min(c.length, 40 + s.q * 30), got = []; for (let i = 0; i < N; i++) { const p = c[Math.floor(rnd() * c.length)]; if (got.some(g => g[0] === p)) continue; const v = p.c < 0 ? 0 : value(p) * 1.2; if (v > j.fee) continue; const i2 = interest(p); if (i2 < 46) continue; got.push([p, (age(p) < 23 ? p.ab * .45 + p.pot * .55 : p.ab) + styleFit(p, coach() ? coach().style : me().style) * 2 + gauss(0, (6 - s.q) * 2)]); }
    got.sort((a, b) => b[1] - a[1]); const pickd = got.slice(0, 2).map(x => x[0]); if (!pickd.length) { mail('scout', `${s.n}: nothing yet`, `No ${POSN[j.pos].toLowerCase()} under ${j.age + 1} for ${money(j.fee)} or less who is good enough and would come. Widen the brief or move me on.`); continue; } for (const p of pickd) { learn(p, 60 + s.q * 5); G.seenB[p.id] = 1; if (!G.short.includes(p.id)) G.short.push(p.id); }
    mail('scout', `${s.n} recommends ${pickd.map(sur).join(' and ')}`, pickd.map(p => `${p.n}, ${age(p)}, ${p.c >= 0 ? C(p.c).s : 'free agent'}. ${report(p, null)}`).join('\n\n'), { pid: pickd[0].id, pids: pickd.map(p => p.id) }); }
}

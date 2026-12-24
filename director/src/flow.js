'use strict';
// ---------- taking a job, moving time, ending a season ----------
function takeJob(ci, first) {
  if (!first) { const c = me(), k = coach(); }
  const was = first ? undefined : G.club; G.club = ci; const c = me(); G.owner = ownerOf(c); G.trust = 60; G.fans = 56; G.room = 62; G.jobStart = G.day; G.over = false; c.lvl = lvl(ci); c.lvl0 = c.lvl; G.deals = []; G.bids = []; G.promises = []; G.proj = null; G.embargo = 0; G.csack = 0; G.spent = 0; G.sgn = []; G.sold = []; G.cupBest = 0; G.obj = null; G.scouts = []; hireScouts(); G.short = []; G.mine = []; G.used = {}; G.evd = {};
  if (first) G.career.rep = clamp(c.rep, 30, 92); setFin(); for (const p of squad(ci)) p.role0 = fairRole(p); const k = coach(); if (k) { k.rel = 60; k.back = 55; }
  G.inbox = []; mail('club', `Welcome to ${c.n}`, `You run the football side. You do not pick the team.\n\nThe owner sets the money and judges you on it. The head coach picks the side, with players you sign. The dressing room, the fans and the agents all want something, usually this week.\n\nYour first jobs: agree targets with the owner, look at the squad planner to see where you are short, and put your scouts to work.`); setTimeoutSafe(); if (!first && G.rv) { newJobDirs(was, ci); pickNemesis(); } ask('budget', {});
}
const setTimeoutSafe = () => {};
function ownerOf(c) { const set = { Brighton: 'trader', Brentford: 'trader', 'Man City': 'benefactor', Newcastle: 'benefactor', Chelsea: 'investor', Arsenal: 'benefactor', Liverpool: 'investor', 'Man Utd': 'investor', Wrexham: 'showman', Birmingham: 'showman', 'AFC Wimbledon': 'custodian', Exeter: 'custodian', Peterborough: 'trader', Accrington: 'custodian', Coventry: 'trader' }; if (set[c.s] && G.season === (G.base || 2025)) return set[c.s]; const h = hash(c.id, 900 + Math.floor((G.season - (G.base || 2025)) / 6)); return ['benefactor', 'trader', 'custodian', 'investor', 'showman'][Math.floor(h * 5)]; }
function setFin(carry) {
  const c = me(), l = lg(c), t = TIER[l.tier], e = l.clubs.length ? expPos(c.id) : 10, rv = revenue(c, e), W = wages(c.id) * 52 + coachWage(coach() || { q: 50 }) * 52, cost = rv.all * t.ops + W; const fund = Math.max(0, cost * 1.0 - rv.all * .985);
  G.fin = { cash: carry ?? rv.all * .07 + c.bud * 1.1, book: {}, rv, proj: rv.all + fund * (l.tier === 1 ? .3 : .75), fund, euro: 0, cup: 0, profit: 0, bud: 0, bud0: 0, wb: wages(c.id) * 1.05, dues: G.fin && carry !== undefined ? G.fin.dues : [] };
  const eu = G.euro && G.euro.find(x => x.tab[c.id]); if (eu) { G.fin.euro = UEFA[eu.id][0]; post('UEFA prize money', UEFA[eu.id][0]); } G.fin.open = G.fin.cash;
}
function step() { // one day, or one session on deadline day
  if (G.day === windowEnd() && (G.dl || 0) < 4) { G.dl = (G.dl || 0) + 1; marketDay(); if (G.dl > 1) for (let i = 0; i < 1; i++) marketDay(); dealsDay(); if (G.dl === 4) mail('deal', 'The window is shut', closing()); return; }
  G.dl = 0; G.day++; const d = dt(G.day), dom = d.getUTCDate(), m = d.getUTCMonth();
  if (m === 6 && dom === 1) { rollover(); seasonDone(); if (!G.over) pickNemesis(); const b = G.inbox.findIndex(m => m.k === 'ask' && m.x.must && !m.x.res); if (b > 0) G.inbox.unshift(G.inbox.splice(b, 1)[0]); return; }
  if (m === 6 && dom === 20) ask('sponsor', {});
  dealsDay(); scoutDay(); duePromises(); vacDay(); coachRace();
  for (const x of G.fin.dues) if (x[0] === G.day) { post('Instalments owed', -x[1]); }
  if (inWindow()) marketDay(); if (dom === 1) { monthly(); dirMonth(); } if (d.getUTCDay() === 1) { weekly(); rivalWeek(); } if (G.over) return;
  if (G.day === sday(1, 1)) { mail('deal', 'The January window is open', `It runs until ${fdate(G.win[1])}. You have ${money(G.fin.bud)} for fees and ${wage(Math.max(0, wageRoom()))} a week of wage room. Players whose contracts end this summer can now agree to join you for nothing.`); boardReview(); }
  if (G.day === sday(3, 16)) intake(); if (G.day === sday(3, 25)) accounts(); if (G.day === sday(11, 10)) boardReview();
  if (G.day === G.win[0] || G.day === G.win[1]) mail('deal', 'Deadline day', 'The clock now moves in sessions, not days. Clubs answer at once. Some prices are about to drop, and some are about to get silly.');
  playDay();
}
function closing() { const w = G.transfers.filter(t => t[0] > G.day - 65 && (t[2] === G.club || t[3] === G.club) && t[4] >= 0), i = w.filter(t => t[3] === G.club), o = w.filter(t => t[2] === G.club); const n = needs().filter(x => x.u > 45); return `You brought in ${i.length} (${money(sum(i.map(t => t[4])))}) and let ${o.length} go (${money(sum(o.map(t => t[4])))}). ${n.length ? 'Still short at: ' + n.slice(0, 3).map(x => POSN[x.s].toLowerCase()).join(', ') + '.' : 'No obvious holes left.'}`; }
function dealsDay() {
  for (const d of G.deals.slice()) { if (d.stage === 'waiting' && d.due <= G.day) { const t = clubReply(d); if (d.stage === 'terms' && !openTerms(d)) mail('deal', `${sur(P(d.pid))} is not interested`, 'His club said yes. He did not.', { pid: d.pid, deal: d.id }); else mail('deal', t, d.log[d.log.length - 1][2], { pid: d.pid, deal: d.id }); } if (d.riv && ['counter', 'terms', 'sign'].includes(d.stage) && inWindow() && chance(.09 * (1 + edge(d.riv, BUY) * .08))) { const p = P(d.pid); if (p.own === d.from) { transfer(p, d.riv, d.rf, { y: 4, w: nwage(p.w * 1.3) }); d.stage = 'dead'; d.log.push([G.day, C(d.riv).s, 'have signed him']); duel(dirOf(d.riv), 0, `${C(d.riv).s} signed ${p.n} while you were haggling`); mail('deal', `${C(d.riv).s} have signed ${sur(p)}`, `You were still haggling. ${dirOf(d.riv) ? dirOf(d.riv).n + ' was' : 'They were'} not.`, { pid: p.id }); } }
    if (!inWindow() && d.type === 'buy' && !['dead', 'done'].includes(d.stage)) { d.stage = 'dead'; d.log.push([G.day, 'League', 'the window has shut']); } }
  for (const b of G.bids) if (b.stage === 'open' && (G.day > b.exp || P(b.pid).own !== G.club)) { b.stage = 'dead'; b.log.push([G.day, C(b.from).s, 'withdraw the bid']); }
  for (const m of openAsks()) if (!m.x.must && G.day > m.x.exp) { answer(m.id, Math.min(EV[m.x.ev].d ?? 99, options(m).length - 1)); m.x.late = 1; }
  if (G.deals.length > 60) G.deals = G.deals.filter((d, i) => i < 40 || !['dead', 'done'].includes(d.stage)); if (G.bids.length > 60) G.bids.length = 50;
}
const mustReply = () => openAsks().find(m => m.x.must);
function advance() { // the Continue button: runs until something needs you
  if (G.over) return 'over'; if (mustReply()) return 'must'; G.halt = 0; G.show = null; for (let i = 0; i < 12 && !G.halt && !G.over; i++) step(); return G.over ? 'over' : G.show || 'mail';
}
function boardReview() {
  const o = objectives(); const s = sum(o.map(x => (x.ok - .55) * x.w)) / sum(o.map(x => x.w)); G.delta = {}; bump({ trust: s * 15 }); const e = bumpText(G.delta); G.delta = null;
  mail('board', s > .15 ? 'Board review: they are pleased' : s > -.1 ? 'Board review: on track, just' : 'Board review: they are not happy', o.map(x => `${x.n}. ${x.d}.`).join('\n') + (e ? `\n\n${e}` : '')); if (s < -.25 && G.trust < 40) checkOwner();
}
function accounts() {
  const cap = TIER[lg(me()).tier].cap, r = costRatio(); for (const ci of []) ; if (r > cap) { const n = clamp(Math.round(2 + (r - cap) * 45), 3, 12); lg(me()).tab[G.club][8] = n; G.embargo = 1; bump({ trust: -14, fans: -9 }); mail('money', `${n} points deducted`, `Squad cost ratio came in at ${pc(r)} against a limit of ${pc(cap)}. The league has taken ${n} points and put you under a transfer embargo until next January: loans and free agents only.`); checkOwner(); } else { mail('money', 'Accounts accepted', `Squad cost ratio of ${pc(r)} against a limit of ${pc(cap)}.${cap - r < .05 ? ' Close enough that the league has asked for next year\'s forecast.' : ''}`); }
}
function intake() {
  const c = me(), n = 3 + ri(0, 2), L = c.lvl, kids = []; for (let i = 0; i < n; i++) { const pot = clamp(gauss(L - 11 + c.dep.academy * 2.6, 6.5), 30, 96); kids.push(mkYouth(c.id, ri(16, 17), clamp(pot - 18 - rnd() * 14, 18, 66), pot, ri(0, 9))); } kids.sort((a, b) => b.pot - a.pot); const b = kids[0], q = estMid(b, 'pot'); for (const p of kids) { p.role0 = 0; p.prole = 0; }
  mail('academy', `Academy intake: ${n} new scholars`, `${q > L + 6 ? `The staff are trying not to get excited about ${b.n}. They are failing.` : q > L - 2 ? `${b.n} looks the pick of them, and could make it here.` : 'A thin year. One or two might have a career, probably somewhere else.'}\n\n${kids.map(p => `${p.n}, ${POSN[p.pos].toLowerCase()}`).join('\n')}`, { pids: kids.map(p => p.id), pid: b.id });
}
function trophy(n) { G.career.trophies.push([G.season, n, G.club]); bump({ trust: 22, fans: 22, room: 6 }); G.career.rep = clamp(G.career.rep + 4, 0, 99); mail('board', `${me().s} win the ${n}`, 'Open-top bus on Tuesday. The owner is holding the trophy in every photograph. You are at the edge of two of them, which is about right.'); }

function rollover() {
  const c0 = me(), L0 = lg(c0), pos = posOf(G.club), rows = L0.tab[G.club], tgt = G.obj || { pos: 10, exp: 10, amb: 0 }, sm = { season: G.season, club: G.club, lg: L0.n, pos, tgt: tgt.pos, exp: tgt.exp, pts: rows[6] - rows[8], prof: G.fin.profit, spent: G.spent, ratio: costRatio(), obj: objectives().map(o => [o.n, o.ok]), cups: [], best: null, t: L0.tier, n: L0.clubs.length, rev: G.fin.rv.all, cash: G.fin.cash, sold: sum(G.sold.map(x => x[1])) };
  // champions and cups
  for (const l of G.leagues) { l.last = order(l); if (l.country === 'England') news(`${C(l.last[0]).s} are ${l.n} champions`, `${l.tab[l.last[0]][6] - l.tab[l.last[0]][8]} points.`); if (l.last[0] === G.club) trophy(l.n); }
  const st = squad(G.club).filter(p => p.st[0] > 14).sort((a, b) => b.st[3] / b.st[0] - a.st[3] / a.st[0])[0]; if (st) sm.best = [st.n, +(st.st[3] / st.st[0]).toFixed(2), st.st[1]]; const sc = squad(G.club).slice().sort((a, b) => b.st[1] - a.st[1])[0]; if (sc) sm.top = [sc.n, sc.st[1]];
  // European places
  const e = { CL: [], EL: [], EC: [] }, o1 = G.leagues[0].last, cupW = G.cups[0].winner, lcW = G.cups[1].winner; e.CL.push(...o1.slice(0, 5)); const rest = o1.slice(5), take = w => { if (w !== undefined && !Object.values(e).flat().includes(w)) return w; return rest.find(x => !Object.values(e).flat().includes(x)); }; e.EL.push(rest[0]); e.EL.push(take(cupW)); e.EC.push(take(lcW)); for (const l of G.leagues) if (l.id !== 'E1' && EURO[l.id]) euroSplit(e, l.id, l.last); G.euroNext = trimEuro(e);
  if (G.spons) { const q = G.spons; G.spons = null; if (q.club === G.club) { if (pos <= q.pos) { G.sponsWin = q.amt; news('The sponsor pays up', `${money(q.amt)} for finishing ${ord(pos)}.`); } else news('No sponsor bonus', `It needed ${ord(q.pos)} or better.`); } }
  // up and down
  const E = [0, 1, 2, 3, 4].map(i => G.leagues[i]), dn = [3, 3, 4, 2], auto = [2, 2, 3, 1], mv = []; for (let i = 0; i < 4; i++) { const down = E[i].last.slice(-dn[i]), up = E[i + 1].last.slice(0, auto[i]), po = G.po && G.po.find(x => x.t === i + 2); up.push(po && po.w !== undefined ? po.w : E[i + 1].last[auto[i]]); down.forEach(c => mv.push([c, i + 1, -1])); up.forEach(c => mv.push([c, i, 1])); }
  for (const [a, b] of [['ES1', 'ES2'], ['IT1', 'IT2'], ['L1', 'L2'], ['FR1', 'FR2']]) { const x = G.leagues.findIndex(l => l.id === a), y = G.leagues.findIndex(l => l.id === b); if (x < 0 || y < 0) continue; G.leagues[x].last.slice(-3).forEach(c => mv.push([c, y, -1])); G.leagues[y].last.filter(c => !/ B$| II$/.test(C(c).n)).slice(0, 3).forEach(c => mv.push([c, x, 1])); }
  dirSeason(mv);
  let moved = 0; for (const c of G.clubs) if (c.para) c.para = c.para >= 3 ? 0 : lg(c).tier === 2 ? c.para + 1 : 0;
  for (const [ci, to, d] of mv) { const c = C(ci), from = c.lg; c.lg = to; c.att = clamp(Math.round(c.att * (d > 0 ? 1.13 : .87)), c.size * .5, c.cap * .99); c.rep = clamp(c.rep + d * 2.5, 15, 98); if (from === 0 && d < 0) c.para = 1; if (ci === G.club) moved = d; }
  for (const l of G.leagues) l.clubs = []; for (const c of G.clubs) G.leagues[c.lg].clubs.push(c.id);
  // verdict on you
  G.delta = {}; const gap = tgt.pos - pos, obs = objectives.length; let v = clamp(gap * 1.6, -20, 10) + (moved < 0 && tgt.exp <= L0.clubs.length - [0, 3, 3, 4, 2, 0][L0.tier] ? -34 : moved < 0 ? -20 : 0) + (moved > 0 ? 20 : 0); sm.obj.slice(1).forEach(x => v += x[1] >= .95 ? 5 : x[1] < .5 ? -5 : -1); bump({ trust: v, fans: moved * 16 + clamp((tgt.exp - pos) * 1.4, -14, 12) }); sm.trust = G.trust; sm.eff = bumpText(G.delta); G.delta = null; sm.moved = moved;
  const out = (tgt.exp - pos) * 1.1; G.career.rep = clamp(G.career.rep + clamp(out, -5, 6) + moved * 2.5 + (c0.rep - G.career.rep) * .12, 20, 99); sm.cups = G.career.trophies.filter(t => t[0] === G.season).map(t => t[1]); G.career.seasons.push(sm); const fired = G.trust < 14 || (moved < 0 && G.trust < 26);
  // the squad book turns over
  G.season++; G.infl *= 1.025; for (const d of G.deals) if (!['done', 'dead'].includes(d.stage)) d.stage = 'dead'; for (const b of G.bids) b.stage = 'dead'; const left = [];
  for (const p of G.players) { if (p.x) continue; if (p.own !== p.c && p.own >= 0) { moveTo(p, p.own); p.lw = undefined; } p.bk = Math.max(0, p.bk - p.bk / Math.max(1, p.byr)); p.byr = Math.max(1, p.byr - 1); p.inj = p.inj > G.day ? p.inj : 0; p.sus = 0; p.cv = (p.cv || 0) * .4; p.nd = 0; const a = age(p);
    if (a > 33 && chance((a - 33) * .17 - (p.pos === 0 ? .25 : 0)) || a > 40 || p.own < 0 && a > 29 && chance(.3) || p.ab < 24 && a > 22) { if (p.own === G.club) left.push(`${p.n} retires`); p.x = 1; if (p.c >= 0) { const s = G.sq[p.c], i = s.indexOf(p); if (i >= 0) s.splice(i, 1); } p.c = p.own = -1; continue; }
    if (p.own >= 0 && p.ce <= G.season) { if (p.pre !== undefined && p.pre !== p.own) { const t = p.pre, tm = p.preT || {}; const was = p.own; p.pre = undefined; if (t === G.club || squad(t).length < 32) { if (was === G.club) left.push(`${p.n} joins ${C(t).s} on a free`); transfer(p, t, 0, tm.w ? tm : { y: 3, w: nwage(p.w * 1.1) }); if (t === G.club) { p.prole = tm.role; p.role0 = tm.role; news(`${p.n} arrives on a free`, 'Agreed back in the winter.'); } continue; } } if (p.own === G.club) { left.push(`${p.n} leaves, contract up`); freeAgent(p); } else { const r = rankIn(p); if (r < 20 && a < 34 || a < 21) { p.ce = G.season + (a > 30 ? 1 : ri(1, 3)); p.w = nwage(Math.max(p.w * .9, mktWage(p.ab, isEng(C(p.own)) ? lg(C(p.own)).tier : 2, a))); } else freeAgent(p); } } else if (p.own >= 0 && p.own !== G.club && yrsLeft(p) < 1 && rankIn(p) < 12 && chance(.72)) p.ce += ri(1, 3); }
  indexSquads();
  for (const c of G.clubs) { if (c.id === G.club) { c.lvl = lvl(c.id); continue; } const l = lg(c), base = c.lvl, s = squad(c.id); const n = Math.max(s.length > 25 ? 1 : 2, 21 - s.length); for (let i = 0; i < n; i++) { const pot = clamp(gauss(base - (l.country === 'England' && l.tier > 2 ? 9 : 7) + c.dep.academy * 1.5, 7), 25, 96); mkYouth(c.id, ri(17, 18), Math.max(20, pot - 9 - rnd() * 16), pot, wpick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9], i => [1, 1, 2, 1, 1, 1.5, 1, 1, 1, 1.6][i])); } if (squad(c.id).length > 31) squad(c.id).slice().sort((a, b) => (a.ab + (age(a) < 21 ? a.pot - a.ab : 0)) - (b.ab + (age(b) < 21 ? b.pot - b.ab : 0))).slice(0, squad(c.id).length - 28).forEach(freeAgent); c.lvl = lvl(c.id); for (const p of squad(c.id)) p.tl = rankIn(p) > 21 && age(p) > 22 || c.lvl > p.ab + 12 && age(p) > 23 ? 1 : 0; }
  for (const p of G.players) if (p.c < 0 && !p.x && G.day - (p.fa ?? G.day) > 500) p.x = 1;
  for (const c of G.clubs) { const t = .9 * c.lvl + 10 * Math.log10(c.att) - 33; c.rep = clamp(c.rep + (t - c.rep) * .3, 15, 98); c.bud = Math.max(2e4, budgetFor(c) * G.infl * (1 + edge(c.id, PLAN) * .015) + Math.min(c.bud, budgetFor(c) * 2) * .35); if (isEng(c) && !c.coach && c.coach !== 0) aiHire(c); const k = G.coaches[c.coach]; if (k && c.id !== G.club) k.q = clamp(k.q + (c.lvl - k.q) * .1 + gauss(0, 1), 25, 97); }
  G.pp = undefined; poolIndex(); G.day = dayOf(G.season, 7, 1); const res = G.fin.rv.all * .12, xs = Math.max(0, G.fin.cash - res), cash = G.fin.cash - xs * .6; G.carry = xs * .4 * OWNERS[G.owner].keep; if (xs > 0) G.swept = xs * .6; startSeason(); G.snub = {}; G.seenB = {}; G.spent = 0; G.sgn = []; G.sold = []; G.cupBest = 0; G.csack = Math.max(0, (G.csack || 0) - 1); G.embargo = G.embargo ? (G.embargo === 1 ? 2 : 0) : 0; me().lvl0 = me().lvl; for (const k of Object.keys(G.kn)) G.kn[k] *= .85;
  setFin(cash); for (const p of squad(G.club)) p.role0 = p.prole ?? fairRole(p); G.obj = null; G.show = 'season'; G.halt = 1; if (coach() && coach().interim) coach().ce = G.season + 1; else if (coach() && coach().ce <= G.season) coach().ce = G.season + 1;
  mail('board', `Season review: ${ord(pos)} in the ${L0.n}`, `Target: ${ord(tgt.pos)} or better. ${sm.obj.slice(1).map(x => `${x[0]}: ${x[1] >= .95 ? 'met' : 'missed'}.`).join(' ')}${sm.eff ? '\n\n' + sm.eff : ''}${left.length ? '\n\n' + left.join('\n') : ''}`);
  if (fired) { sacked(moved < 0 ? 'Relegated, and somebody had to carry it. It is you.' : 'The season review was short. The owner wants a fresh start.'); return; }
  if (G.career.rep > me().rep + 1 || out > 3) { const of = G.clubs.filter(c => isEng(c) && c.rep > me().rep + 3 && c.rep < Math.max(G.career.rep, me().rep) + 8).sort(() => rnd() - .5).slice(0, 2).map(c => c.id); if (of.length && chance(.6)) mail('job', 'Another club has asked about you', of.map(i => `${C(i).s}, ${lg(C(i)).n}`).join(' and ') + '. Take the call or leave it. The offer stands until the season starts.', { jobs: of }); }
  if (G.sponsWin && !G.over) { post('Sponsor bonus', G.sponsWin); G.fin.proj += G.sponsWin; G.sponsWin = 0; }
  ask('budget', {});
}
function leaveFor(ci) { G.career.jobs.push([G.jobStart, G.day, G.club, 'Left for a bigger job']); const keep = G.career; takeJob(ci); G.career = keep; endChallenge(-1, 'You left the club before finishing it.'); }
function newJobAfterSack(ci) { takeJob(ci); endChallenge(-1, 'You were sacked before you could finish it.'); const b = G.inbox.findIndex(m => m.k === 'ask'); if (b > 0) G.inbox.unshift(G.inbox.splice(b, 1)[0]); }
function preContract(p) { return G.day >= sday(1, 1) && yrsLeft(p) < 1 && p.own !== G.club && p.own >= 0 && p.pre === undefined && age(p) > 20; }
function openFree(p) { // free agents, and Bosman deals from January
  const pre = p.own >= 0, d = { id: G.msgId++, pid: p.id, type: 'free', pre: pre ? 1 : 0, from: p.own, o: { up: 0 }, stage: 'terms', log: [] }; if (!openTerms(d)) { G.deals.unshift(d); return d; } d.log.push([G.day, 'Agent', pre ? 'will talk about a move on 1 July' : 'is free to talk']); G.deals.unshift(d); return d;
}
function closeDeal(d, force) { // sign now, or file a summer move
  const p = P(d.pid); if (d.type === 'free' && d.pre) { const a = d.dem.fee + (d.to.bonus || 0); if (a > G.fin.bud) return 'The signing costs are more than your transfer budget.'; if (ownerSays(p, 0, d.to.w)[0] === 0 && !force) return 'veto'; G.fin.bud -= a; post('Agents and bonuses', -a); p.pre = G.club; p.preT = { y: d.to.y, w: d.to.w, role: d.to.role }; d.stage = 'done'; bump({ coach: [-3, 1, 4][coachSays(p)[0]] }); news(`${p.n} agrees to join in the summer`, `He will leave ${C(p.own).s} on 1 July for nothing.`); return ''; }
  return sign(d, force);
}
function startProject(k) { // infrastructure needs the owner's yes
  const c = me(), q = projCost(k); if (G.proj) return 'One project at a time.'; if (q.cost > G.fin.cash) return 'The club does not have the cash.'; if (!q.ok) return 'The owner said no recently.'; const w = { trader: { scouting: 1, data: 1, training: 1, academy: 1 }, custodian: { academy: 1, stand: 1 }, investor: { data: 1, stand: 1 }, benefactor: { training: 1, medical: 1, stand: 1 }, showman: { stand: 1 } }[G.owner][k] ? .3 : 0, share = q.cost / (G.fin.cash + 1);
  if (!chance(clamp(.25 + (G.trust - 45) * .011 + w - share * .35, .05, .97))) { G.noProj = G.day + 60; bump({ trust: -2 }); return `"Not now." The owner will not look at it again for two months.`; } post('Infrastructure', -q.cost); G.proj = { k, due: G.day + q.days, seats: q.seats }; if (G.fin.bud > G.fin.cash) G.fin.bud = Math.max(0, G.fin.cash); return '';
}
function projCost(k) { const c = me(), ok = !(G.noProj > G.day), f = clamp(G.fin.rv.all / 1.6e8, .012, 2.2); if (k === 'stand') { const seats = Math.round(c.cap * .12 / 100) * 100; return { cost: nice(seats * clamp(2200 + G.fin.rv.all / 6e4, 2300, 7000) * G.infl), days: 300, seats, ok }; } const l = c.dep[k]; return { cost: nice([0, 3e6, 7e6, 16e6, 34e6][l] * f * ({ data: .4, scouting: .55, medical: .7, training: 1.4, academy: 1.3 }[k]) * G.infl), days: 70 + l * 45, ok }; }

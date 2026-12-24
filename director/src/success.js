'use strict';
// ---------- what counts as success: score, rank, achievements, challenges, and the table of directors ----------
const RANKS = [[0, 'Unproven'], [150, 'Promising'], [400, 'Respected'], [800, 'Sought after'], [1500, 'Elite'], [2500, 'Legend'], [4000, 'Immortal']];
const rankOf = s => { let i = 0; while (RANKS[i + 1] && s >= RANKS[i + 1][0]) i++; return { n: RANKS[i][1], next: RANKS[i + 1] }; };
const GRADES = [[120, 'A+'], [80, 'A'], [50, 'B'], [25, 'C'], [5, 'D'], [-1e9, 'E']], grade = p => GRADES.find(g => p >= g[0])[1];
const DMULT = [.8, 1, 1.25], APTS = { b: 10, s: 25, g: 60 }, CPTS = [0, 60, 120, 200];
const placePts = (exp, pos) => (exp - pos) * (pos <= exp ? 5 : 3);
const cupPts = (n, t) => ({ 'Champions League': 200, 'Europa League': 100, 'Conference League': 70, 'FA Cup': 80, 'League Cup': 50, 'FA Youth Cup': 40 }[n] ?? (t === 1 ? 150 : 50));
function scoreSeason(s) { // the lines that make up one season's points
  const pt = s.part ?? 1, r = [[pt < .95 ? 'Part of a season in the job' : 'A full season in the job', Math.round(10 * pt)]], gap = s.exp - s.pos; r.push([gap > 0 ? `${gap} ${gap > 1 ? 'places' : 'place'} better than expected` : gap < 0 ? `${-gap} ${gap < -1 ? 'places' : 'place'} worse than expected` : 'Finished where expected', Math.round(placePts(s.exp, s.pos) * pt)]);
  const met = (s.obj || []).slice(1).filter(o => o[1] >= .95).length; if (met) r.push([`${met} owner ${met > 1 ? 'objectives' : 'objective'} met`, met * 8]);
  if (s.moved) r.push([s.moved > 0 ? 'Promotion' : 'Relegation', s.moved * 40]); for (const c of s.cups || []) r.push([c, cupPts(c, s.t)]);
  const pr = s.rev ? Math.round(clamp(s.prof / s.rev * 50, 0, 15)) : 0; if (pr) r.push(['Profit on player sales', pr]); if (s.u18) r.push([s.u18[1] === 1 ? 'Under-18 champions' : `Under-18s ${ord(s.u18[1])}, expected ${ord(s.u18[2])}`, s.u18[0]]); if (s.riv && s.riv[1]) r.push([s.riv[1] > 0 ? `Better season than ${s.riv[0]}` : `${s.riv[0]} had the better season`, s.riv[1] > 0 ? 15 : -10]); const du = s.duels ? clamp((s.duels[0] - s.duels[1]) * 2, -10, 10) : 0; if (du) r.push([`Head to heads with other directors, ${s.duels[0]} won and ${s.duels[1]} lost`, du]); return r;
}
const seasonPts = s => sum(scoreSeason(s).map(x => x[1]));
function legacyParts(k = G.career) {
  const a = Object.keys(k.ach || {}).map(i => ACH.find(x => x[0] === i)).filter(Boolean), base = [['Seasons', sum(k.seasons.map(seasonPts))], ['Achievements', sum(a.map(x => APTS[x[2]]))], ['Challenges', sum((k.ch || []).map(i => CPTS[(CH.find(c => c.id === i) || { s: 0 }).s]))], ['Sackings', -40 * k.sacked]];
  return { base, mult: DMULT[G.diff] ?? 1, total: Math.max(0, Math.round(sum(base.map(x => x[1])) * (DMULT[G.diff] ?? 1))) };
}
const legacy = () => legacyParts().total;
const mark = (k, v = 1, max) => { const n = G.career.n ||= {}; n[k] = max ? Math.max(n[k] || 0, v) : (n[k] || 0) + v; };

// ---------- achievements: id, group, medal, name, what it takes, [how far you are, how far to go] ----------
const kn_ = k => (G.career.n || {})[k] || 0, best_ = f => Math.max(0, ...G.career.seasons.map(f)), yes = v => [v ? 1 : 0, 1], cups_ = f => G.career.trophies.filter(t => f(t[1])).length, isTitle = n => cupPts(n, 1) === 150;
const inRow = f => { let b = 0, r = 0; for (const s of G.career.seasons) { r = f(s) ? r + 1 : 0; b = Math.max(b, r); } return b; };
const mine_ = () => squad(G.club).filter(p => p.own === G.club), climbed = () => { const low = {}; for (const s of G.career.seasons) { if (s.t === 4) low[s.club] = 1; if (low[s.club] && (s.t === 1 || s.t === 2 && s.moved > 0)) return 1; } return 0; };
const ACH = [
  ['par', 'On the pitch', 'b', 'Better than the budget', 'Finish above where your squad was expected to', () => yes(best_(s => s.exp - s.pos) > 0)],
  ['par5', 'On the pitch', 's', 'Nobody saw that coming', 'Finish five or more places above expectation', () => [best_(s => s.exp - s.pos), 5]],
  ['par3', 'On the pitch', 'g', 'It was not luck', 'Beat expectation three seasons in a row', () => [inRow(s => s.pos < s.exp), 3]],
  ['run10', 'On the pitch', 'b', 'Ten without defeat', 'Go ten matches unbeaten', () => [kn_('run'), 10]],
  ['run20', 'On the pitch', 'g', 'Untouchable', 'Go twenty matches unbeaten', () => [kn_('run'), 20]],
  ['five', 'On the pitch', 'b', 'Turn the scoreboard off', 'Win a match by five goals or more', () => [kn_('margin'), 5]],
  ['giant', 'On the pitch', 's', 'Giant killers', 'Knock out or beat a club from a higher division', () => yes(kn_('giant'))],
  ['escape', 'On the pitch', 's', 'The great escape', 'Stay up with a squad expected to go down', () => yes(G.career.seasons.some(s => s.t && s.t < 5 && s.n && s.exp > s.n - [0, 3, 3, 4, 2][s.t] && s.moved >= 0))],
  ['promo', 'Trophies', 's', 'Going up', 'Win promotion', () => yes(G.career.seasons.some(s => s.moved > 0))],
  ['promo2', 'Trophies', 'g', 'Back to back', 'Win promotion two seasons running', () => [inRow(s => s.moved > 0), 2]],
  ['title', 'Trophies', 's', 'Champions', 'Win any league title', () => yes(cups_(isTitle))],
  ['cup', 'Trophies', 's', 'Silverware', 'Win a domestic cup', () => yes(cups_(n => /FA Cup|League Cup/.test(n)))],
  ['euro', 'Trophies', 'b', 'Passports, please', 'Qualify for Europe', () => yes(G.career.seasons.some(s => s.eu))],
  ['ecup', 'Trophies', 'g', 'A European night', 'Win a European trophy', () => yes(cups_(n => /Champions League|Europa|Conference League/.test(n)))],
  ['top', 'Trophies', 'g', 'The big one', 'Win the top division', () => yes(G.career.seasons.some(s => s.t === 1 && (s.cups || []).some(isTitle)))],
  ['double', 'Trophies', 'g', 'The double', 'Win two trophies in one season', () => [best_(s => (s.cups || []).length), 2]],
  ['climb', 'Trophies', 'g', 'Bottom to top', 'Take one club from the fourth tier to the first', () => yes(climbed())],
  ['flip', 'The market', 's', 'Buy low, sell high', 'Sell a player for five times what you paid', () => [Math.floor(kn_('mult')), 5]],
  ['free', 'The market', 'b', 'Something for nothing', 'Have a free signing start 20 matches in a season', () => [Math.max(0, ...mine_().filter(p => p.fre).map(p => p.st[4])), 20]],
  ['freesale', 'The market', 's', 'Pure profit', 'Sell a player you signed for nothing for £2m or more', () => yes(kn_('freesale') >= 2e6)],
  ['deadline', 'The market', 'b', 'Fax machine', 'Complete a signing on deadline day', () => yes(kn_('dl'))],
  ['trader', 'The market', 's', 'Talent business', 'Make profit on sales worth a quarter of a season\'s income', () => [Math.round(best_(s => s.rev ? s.prof / s.rev * 100 : 0)), 25]],
  ['kid', 'The market', 's', 'One of our own', 'Give an academy graduate 25 league and cup starts in a season', () => [Math.max(0, ...mine_().filter(p => p.gen && p.hg === G.club).map(p => p.st[4])), 25]],
  ['kidsale', 'The market', 'g', 'The pathway pays', 'Sell an academy graduate for £10m or more', () => yes(kn_('kidsale') >= 1e7)],
  ['ycup', 'The academy', 'g', 'The one that matters', 'Win the FA Youth Cup', () => yes(kn_('ycup'))],
  ['name', 'People', 's', 'Known for something', 'Build a style strong enough that everybody knows it', () => [Math.floor(Math.max(...Object.keys(AX).map(k => Math.abs(ax(k))))), 60]],
  ['ally', 'People', 'b', 'Good to have in your phone', 'Have three other directors as friends', () => [G.rv.filter(r => dRel(r) > 62).length, 3]],
  ['u18', 'The academy', 's', 'Class of', 'Win an under-18 division', () => yes(kn_('u18'))],
  ['acrep', 'The academy', 'g', 'Everybody wants to come here', 'Raise an academy\'s reputation 15 points above where you found it', () => [Math.max(0, Math.floor(me().ar - (G.ac.d0 && G.ac.d0[0] === G.club ? G.ac.d0[1] : me().ar))), 15]],
  ['kidwon', 'The academy', 'b', 'Good with parents', 'Win five teenagers from other academies', () => [kn_('kidwon'), 5]],
  ['owner', 'The club', 'b', 'As agreed', 'Meet every one of the owner\'s targets in a season', () => yes(G.career.seasons.some(s => (s.obj || []).length && s.pos <= s.tgt && s.obj.slice(1).every(o => o[1] >= .95)))],
  ['black', 'The club', 's', 'In the black', 'End three seasons running with money in the bank', () => [inRow(s => s.cash > 0), 3]],
  ['lean', 'The club', 's', 'Lean machine', 'Beat expectation with a squad cost ratio 15 points under the limit', () => yes(G.career.seasons.some(s => s.t && s.pos < s.exp && s.ratio < TIER[s.t].cap - .15))],
  ['stand', 'The club', 'b', 'Built to last', 'Open a new stand', () => yes(kn_('stand'))],
  ['dept', 'The club', 's', 'Best in class', 'Take a department to level five', () => yes(kn_('dept'))],
  ['word', 'People', 's', 'A person of their word', 'Keep ten promises', () => [kn_('kept'), 10]],
  ['four', 'People', 's', 'Everybody\'s friend', 'Have the owner, coach, players, fans and media all at 70 or more', () => [Math.max(0, Math.floor(Math.min(G.media, G.trust, coach() ? coach().rel : 0, G.room, G.fans))), 70]],
  ['coach3', 'People', 's', 'Stability', 'Keep a head coach you hired for three years', () => [Math.max(0, ...[coach()].filter(k => k && k.mine === G.club).map(k => Math.floor((G.day - k.since) / 365.25))), 3]],
  ['comeback', 'People', 'g', 'Told you so', 'Get sacked, then beat expectation at your next club', () => yes(G.career.seasons.some(s => s.after && s.pos < s.exp))],
  ['ten', 'People', 'g', 'Part of the furniture', 'Complete ten seasons in one career', () => [G.career.seasons.length, 10]],
  ['dir', 'Other directors', 'g', 'Director of the season', 'Score more than every other director in the country', () => yes(kn_('dir'))],
  ['rival', 'Other directors', 's', 'One up', 'Have a better season than your rival', () => yes(kn_('rival'))],
  ['h2h', 'Other directors', 's', 'Sharp elbows', 'Win ten head to heads against other directors', () => [kn_('h2h'), 10]],
  ['hired', 'Other directors', 'g', 'First choice', 'Beat another director to a job you applied for', () => yes(kn_('hired'))],
  ['chal', 'People', 'g', 'Challenge accepted', 'Complete any challenge', () => yes((G.career.ch || []).length)],
];
function checkAch() {
  const got = G.career.ach ||= {}, nw = []; for (const a of ACH) if (got[a[0]] === undefined) { const [x, y] = a[5](); if (x >= y) { got[a[0]] = G.day; nw.push(a); } }
  if (nw.length) mail('ach', nw.length > 1 ? `${nw.length} achievements` : `Achievement: ${nw[0][3]}`, nw.map(a => `${a[3]}\n${a[4]}. +${APTS[a[2]]} legacy points.`).join('\n\n'));
}

// ---------- challenges: t = division to start in, el = which clubs (e = expected finish, n = clubs in it), test: 1 won, -1 lost, 0 carry on ----------
const CH = [
  { id: 'survive', n: 'Dead and buried', s: 1, t: 1, y: 1, d: 'Take one of the three weakest squads in the Premier League and stay up.', el: (e, n) => e > n - 3, test: s => s.moved < 0 ? -1 : 1 },
  { id: 'minus', n: 'Minus fifteen', s: 1, t: 3, y: 1, d: 'Start in League One with 15 points already taken away. Do not go down.', el: () => true, test: s => s.moved < 0 ? -1 : 1 },
  { id: 'broke', n: 'The previous regime', s: 2, t: 2, y: 2, d: 'A Championship club, no transfer budget and a debt due in January. Stay up twice and end season two with money in the bank.', el: (e, n) => e > 7, test: (s, i) => s.moved < 0 ? -1 : i < 2 ? 0 : s.cash > 0 ? 1 : -1 },
  { id: 'nofee', n: 'Not a penny', s: 2, t: 3, y: 3, d: 'Three seasons from League One without paying a transfer fee. Free agents, loans and your academy only. Beat expectation in two of them.', el: () => true, test: (s, i, l) => { const w = l.filter(x => x.pos < x.exp).length; return w > 1 ? 1 : i > 2 || i === 2 && !w ? -1 : 0; } },
  { id: 'profit', n: 'Up, and in profit', s: 2, t: 2, y: 4, d: 'Win promotion to the Premier League within four seasons, having banked at least as much in transfer fees as you spent.', el: (e, n) => e > 5, test: (s, i, l) => s.t === 2 && s.moved > 0 ? (sum(l.map(x => x.sold || 0)) >= sum(l.map(x => x.spent || 0)) ? 1 : -1) : i > 3 ? -1 : 0 },
  { id: 'climb', n: 'The long climb', s: 3, t: 4, y: 10, d: 'Take a League Two club to the Premier League within ten seasons.', el: () => true, test: (s, i) => s.t === 2 && s.moved > 0 ? 1 : i > 9 ? -1 : 0 },
  { id: 'title', n: 'Five thousand to one', s: 3, t: 1, y: 5, d: 'Win the Premier League within five seasons with a club that starts outside the top eight.', el: e => e > 8, test: (s, i) => s.t === 1 && (s.cups || []).some(isTitle) ? 1 : i > 4 ? -1 : 0 },
  { id: 'europe', n: 'Kings of Europe', s: 3, t: 1, y: 6, d: 'Win the Champions League within six seasons with a club that starts outside the top six.', el: e => e > 6, test: (s, i) => (s.cups || []).includes('Champions League') ? 1 : i > 5 ? -1 : 0 },
];
const chNow = () => G.ch && !G.ch.st ? CH.find(c => c.id === G.ch.id) : null, chIs = id => !!(G.ch && !G.ch.st && G.ch.id === id);
function startChallenge(id) { const c = CH.find(c => c.id === id); if (!c) return; G.ch = { id, club: G.club, from: G.season, st: 0 }; if (id === 'minus') lg(me()).tab[G.club][8] = 15; if (id === 'broke') { G.fin.cash = Math.min(G.fin.cash, G.fin.proj * .02); G.fin.dues.push([dayOf(G.season + 1, 1, 15), nice(G.fin.proj * .05), 'the old board']); }
  mail('ach', `Challenge: ${c.n}`, `${c.d}\n\nYou have ${c.y > 1 ? c.y + ' seasons' : 'one season'}. Getting sacked or leaving for another club ends it, though the career carries on.`); const b = G.inbox.findIndex(m => m.k === 'ask'); if (b > 0) G.inbox.unshift(G.inbox.splice(b, 1)[0]); }
function endChallenge(st, why) { const c = chNow(); if (!c) return; G.ch.st = st; if (st > 0) (G.career.ch ||= []).push(c.id); mail('ach', st > 0 ? `Challenge complete: ${c.n}` : `Challenge failed: ${c.n}`, st > 0 ? `${c.d}\n\nDone. +${CPTS[c.s]} legacy points.` : `${why || c.d}\n\nYour career goes on. You can try it again from the main menu.`); }
function chSetup(b) { // called when the owner sets the budget
  if (chIs('broke') && G.season === G.ch.from) { G.fin.bud = G.fin.bud0 = 0; G.fin.wb = wages(G.club) * .98; } if (chIs('nofee')) { G.fin.wb *= 1.04; } if (chIs('minus') && G.season === G.ch.from) G.obj.pos = Math.max(G.obj.pos, lg(me()).clubs.length - 4); return b;
}

// ---------- every other director in the country, marked the same way as you ----------
function dirSeason(mv) { // runs at the end of a season, before the squads turn over
  const mvd = {}; for (const [c, , d] of mv) mvd[c] = d; const D = G.dirs ||= { tot: {}, me: 0, last: [] }; if (!G.par) return; const won = {}; for (const c of [...G.cups, ...G.euro, { n: YCN, winner: G.yc.win }]) if (c.winner !== undefined) (won[c.winner] ||= []).push(c.n);
  D.last = []; for (const l of G.leagues) if (l.country === 'England' && l.tier < 5) l.last.forEach((c, i) => { if (!G.par[c]) return; const v0 = 10 + placePts(G.par[c], i + 1) + (mvd[c] || 0) * 40 + sum([...(i ? [] : [l.n]), ...(won[c] || [])].map(n => cupPts(n, l.tier))) + (G.ac.pts[c] || 0); const r = dirOf(c), v = c === G.club ? Math.round(v0 * served(G.jobStart)) : r ? Math.round(v0 * served(r.since)) : v0; D.last.push([c, v, G.par[c], i + 1, l.tier, r ? r.id : -1]); if (c === G.club) D.me += v; else if (r) { r.pts += v; r.ls = v; r.ss++; } });
  D.last.sort((a, b) => b[1] - a[1]); D.at = D.last.findIndex(x => x[0] === G.club) + 1; D.n = (D.n || 0) + 1;
}
function parAll() { G.par = {}; for (const l of G.leagues) if (l.country === 'England') ranked(l).forEach((c, i) => G.par[c] = i + 1); }
function seasonDone() { // after the season has rolled over
  const k = G.career, s = k.seasons[k.seasons.length - 1]; if (!s || s.done) return; s.done = 1; s.eu = ['CL', 'EL', 'EC'].some(x => G.euroNext[x].includes(s.club)) ? 1 : 0; s.after = k.sacked && !k.seasons.some(x => x !== s && x.club === s.club) ? 1 : 0; s.part = served(G.jobStart); { const L = G.ac.log.find(x => x.s === s.season && x.club === s.club) && G.ac.last; if (L && L.season === s.season && L.pts) s.u18 = [L.pts, L.pos, L.exp]; } if (G.rv) rivalSeason(s); s.pt = seasonPts(s);
  if (G.dirs && G.dirs.at === 1) { mark('dir'); mail('ach', 'Director of the season', `Nobody in the top four divisions did a better job with what they had. ${C(s.club).s} scored ${G.dirs.last[0][1]} points in the directors' table.`); }
  const c = chNow(); if (c) { const l = k.seasons.filter(x => x.season >= G.ch.from), r = s.club !== G.ch.club ? -1 : c.test(s, l.length, l); if (r) endChallenge(r); else if (G.over) endChallenge(-1, 'You were sacked before you could finish it.'); } checkAch();
}
function matchDone(m) { const w = m.w === G.club, opp = m.h === G.club ? m.a : m.h, d = m.h === G.club ? m.hg - m.ag : m.ag - m.hg; const n = G.career.n ||= {}; n.cur = d < 0 || m.w >= 0 && !w && d === 0 ? 0 : (n.cur || 0) + 1; mark('run', n.cur, 1); if (d > 0) mark('margin', d, 1); if ((d > 0 || w && m.w >= 0) && isEng(C(opp)) && isEng(me()) && lg(C(opp)).tier < lg(me()).tier) mark('giant'); checkAch(); }
function saleDone(p, fee) { if (p.paid > 0) mark('mult', fee / p.paid, 1); if (p.fre) mark('freesale', fee, 1); if (p.gen && p.hg === G.club) mark('kidsale', fee, 1); }
function retire() { G.over = { why: `${G.career.seasons.length} ${G.career.seasons.length === 1 ? 'season' : 'seasons'}, ${G.career.trophies.length} ${G.career.trophies.length === 1 ? 'trophy' : 'trophies'}. You hand back the phone.`, club: G.club, offers: [], retired: 1 }; }

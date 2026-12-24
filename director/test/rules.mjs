// Checks the rules the game depends on: node test/rules.mjs
import { load } from './load.mjs';
const run = load(`
var fails = [], count = 0; const ok = (c, m) => { count++; if (!c) fails.push(m); };
const near = (a, b, e, m) => ok(Math.abs(a - b) <= e, m + ' (' + a + ' against ' + b + ')'), id = n => DB.clubs.findIndex(c => c[1] === n);
ok(DB.players.every(p => p[0].trim()), 'every player has a name'); ok(new Set(DB.clubs.map(c => c[1])).size === DB.clubs.length, 'club short names are unique');
newGame(id('Bolton'), { seed: 4, diff: 1 });
// cost cap
const over = G.clubs.filter(c => isEng(c) && lg(c).tier < 5).map(c => { G.club = c.id; G.fin = undefined; setFin(); return [c.s, costRatio(), TIER[lg(c).tier].cap]; }).filter(x => x[1] > x[2]); ok(!over.length, 'clubs start under the cap: ' + JSON.stringify(over)); G.club = id('Bolton');
newGame(id('Bolton'), { seed: 4, diff: 1 }); answer(openAsks()[0].id, 1);
// squads and leagues
ok(G.clubs.every(c => squad(c.id).length >= 14), 'every squad can field a team'); for (const l of G.leagues) ok(new Set(l.clubs).size === l.clubs.length, l.n + ' has no duplicate club');
// buying: money leaves once, the player moves, amortisation follows the contract
G.fin.bud = 5e6; G.fin.cash = 2e7; G.fin.wb += 2e5; G.owner = 'benefactor'; const p = G.players.filter(p => p.c >= 0 && p.own === p.c && p.own !== G.club && !blocked(p, 'buy') && interest(p) > 60 && value(p) < 1e6 && value(p) > 2e5)[0], d = bid(p.id, { up: nice(askFor(p) * 1.1), ins: 0, add: 0, so: 0 }); clubReply(d); ok(d.stage === 'terms', 'an offer above the asking price is accepted'); openTerms(d); talk(d, { w: d.dem.w * 1.2, y: 4, role: d.dem.role, bonus: 0, rel: 0 }); ok(d.stage === 'sign', 'generous terms are accepted');
const b0 = G.fin.bud, am = amort(G.club), r = closeDeal(d, 1); ok(!r, 'deal closes: ' + r); ok(p.own === G.club && squad(G.club).includes(p), 'player arrives'); near(b0 - G.fin.bud, d.o.up, d.o.up * .35 + 5e4, 'budget falls by about the fee'); ok(amort(G.club) > am, 'the fee is spread over the contract'); ok(closeDeal(d, 1) !== '' || G.fin.bud < b0, 'closed deals stay closed');
// a hopeless offer is refused and patience runs out
const q = G.players.find(x => x.c >= 0 && x.own === x.c && x.own !== G.club && !blocked(x, 'buy') && value(x) > 5e5), e = bid(q.id, { up: 1e4, ins: 0, add: 0, so: 0 }); clubReply(e); ok(e.stage === 'dead', 'an insult ends the talks');
// selling: profit counts against book value
const s = owned(G.club).filter(x => x !== p && x.c === G.club)[5]; s.bk = 0; const pr = G.fin.profit, bd = { id: 1e9, pid: s.id, from: id('Wigan'), fee: 4e5, max: 4e5, pat: 3, stage: 'open', exp: G.day + 5, log: [] }; G.bids.push(bd); bidReply(bd, 'accept', 0); near(G.fin.profit - pr, 4e5, 1, 'a homegrown sale is all profit'); ok(s.own === id('Wigan'), 'sold player leaves');
// determinism
const play = seed => { newGame(id('Bolton'), { seed, diff: 1 }); answer(openAsks()[0].id, 1); for (let i = 0; i < 60; i++) { for (const m of openAsks()) answer(m.id, 0); advance(); } return JSON.stringify([G.day, G.fin.cash, G.leagues[2].tab]); }; ok(play(7) === play(7), 'same seed, same season'); ok(play(7) !== play(8), 'different seed, different season');
// a full season keeps the pyramid intact
newGame(id('Bolton'), { seed: 9, diff: 0 }); let g = 0; while (G.season === 2025 && g++ < 400) { for (const m of openAsks()) answer(m.id, Math.min(1, options(m).length - 1)); if (G.over) { const n = G.over.offers[0]; ok(n !== undefined, 'a first sacking always brings an offer'); newJobAfterSack(n); } advance(); }
[20, 24, 24, 24, 24].forEach((n, i) => { ok(G.leagues[i].clubs.length === n, G.leagues[i].n + ' keeps ' + n + ' clubs'); ok(G.leagues[i].clubs.every(c => C(c).lg === i), G.leagues[i].n + ' membership matches'); }); ok(G.season === 2026, 'the season rolls over'); ok(G.players.every(p => p.x || p.c < 0 || squad(p.c).includes(p)), 'squad lists match players');
// scoring, achievements and challenges
const fake = { exp: 10, pos: 7, moved: 1, cups: ['FA Cup'], obj: [['a', 0], ['b', 1]], t: 2, prof: 0, rev: 1 }; ok(seasonPts(fake) === 10 + 15 + 8 + 40 + 80, 'a season adds up: ' + seasonPts(fake)); ok(placePts(5, 8) === -9, 'falling short costs');
ok(new Set(ACH.map(a => a[0])).size === ACH.length && ACH.every(a => a[5]().every(Number.isFinite)), 'every achievement can be checked'); ok(G.career.seasons[0].pt === seasonPts(G.career.seasons[0]) && G.dirs.last.length === 92, 'season marked, and 92 directors ranked');
const pc_ = id => G.leagues.find(l => l.id === id).clubs[2]; newGame(id('Bolton'), { seed: 3, ch: 'nofee' }); answer(openAsks()[0].id, 1); ok(/no transfer fees/.test(blocked(G.players.find(p => p.c >= 0 && p.own === p.c && p.own !== G.club && p.jwin !== winKey()), 'buy')), 'the no-fee challenge blocks bids');
newGame(id('Bolton'), { seed: 3, ch: 'minus' }); ok(lg(me()).tab[G.club][8] === 15 && posOf(G.club) === 24, 'minus fifteen starts bottom'); G.career.seasons.push({ season: G.season, club: G.club, exp: 9, pos: 20, tgt: 9, moved: 0, cups: [], obj: [], t: 3, n: 24, prof: 0, rev: 1, cash: 1 }); seasonDone(); ok(G.ch.st === 1 && G.career.ch[0] === 'minus' && G.career.ach.chal !== undefined, 'staying up wins it');
newGame(id('Bolton'), { seed: 3, ch: 'climb' }); sacked('x'); newJobAfterSack(5); ok(G.ch.st === -1, 'a sacking ends a challenge'); ok(legacy() === 0, 'legacy never goes below nothing');
newGame(id('Bolton'), { seed: 5 }); const E92 = G.clubs.filter(inTable), chairs = () => G.clubs.filter(inTable).every(c => c.id === G.club ? !(c.dr >= 0) : c.dr >= 0 ? R(c.dr).c === c.id : G.vac.some(v => v.c === c.id)); ok(E92.length === 92 && chairs(), 'every club has a director or a vacancy'); ok(dirOf(id('Arsenal')).n === 'Andrea Berta' && dirOf(id('Man City')).n === 'Hugo Viana' && G.vac.some(v => v.c === id('Man Utd') && v.cand.length), 'real directors, and a real vacancy');
const nmz = G.rv.filter(r => r.real).map(r => r.n); ok(new Set(nmz).size === nmz.length && Object.keys(DOFS).every(k => !DOFS[k] || nmz.includes(DOFS[k])), 'every real name is used once'); globalThis.realN = E92.filter(c => dofName(c)).length;
const rr = dirOf(id('Luton')); rr.pts = 77; appoint(id('Cardiff'), rr.id); ok(rr.c === id('Cardiff') && rr.pts === 77 && G.vac.some(v => v.c === id('Luton')) , 'points follow the person'); const w0 = rr.l; duel(rr, 1, 'x'); ok(rr.l === w0 + 1 && G.duels[0] === 1, 'head to heads are counted');
newGame(id('Bolton'), { seed: 5 }); leaveFor(id('Wigan')); ok(chairs() && G.vac.some(v => v.c === id('Bolton')), 'moving leaves a vacancy behind'); G.circ = dirOf(id('Barnsley')).id; newGame.x = G.circ; sacked('x'); newJobAfterSack(id('Walsall')); ok(chairs() && dirOf(id('Wigan')).id === newGame.x, 'the director linked with your job gets it');
const osv = JSON.parse(JSON.stringify(G)); delete osv.rv; delete osv.vac; delete osv.rum; delete osv.h2h; G = osv; indexSquads(); setupRivals(); pickNemesis(); ok(chairs() && G.nem, 'an older save gets its directors');
`); console.log(run.fails.length ? 'FAILED\n' + run.fails.join('\n') : `${run.count} rules hold`); process.exit(run.fails.length ? 1 : 0);

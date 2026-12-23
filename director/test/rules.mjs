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
`); console.log(run.fails.length ? 'FAILED\n' + run.fails.join('\n') : `${run.count} rules hold`); process.exit(run.fails.length ? 1 : 0);

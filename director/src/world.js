'use strict';
// ---------- building the world and its economy ----------
function newGame(clubIdx, opts = {}) {
  G = { v: 1, rng: (opts.seed ?? Math.floor(Math.random() * 2 ** 31)) | 0, day: 0, season: DB.year || 2025, base: DB.year || 2025, n0: DB.players.length, pack: DB.pack || 0, club: clubIdx, infl: 1, diff: opts.diff ?? 1, name: opts.name || 'The Director',
    kn: {}, short: [], scouts: [], deals: [], bids: [], inbox: [], news: [], promises: [], msgId: 1, transfers: [], win: [0, 0], used: {},
    career: { rep: 40, start: DB.year || 2025, seasons: [], trophies: [], jobs: [], sacked: 0, profit: 0 }, over: false };
  if (opts.me) { G.me = mkMe(opts.me); G.name = G.me.n; } NAMES = null; G.nat = DB.nat.slice();
  G.leagues = DB.leagues.map(l => ({ id: l[0], n: l[1], country: l[2], tier: l[3], str: l[4], clubs: [], tab: {}, last: [] }));
  G.clubs = DB.clubs.map((c, i) => ({ id: i, n: c[0], s: c[1], lg: c[2], cap: c[3], att: c[4], col: c[5], style: c[7], coach: -1, dep: {}, seasonTr: 0 }));
  G.coaches = [];
  G.players = DB.players.map((d, i) => mkPlayer(i, d));
  indexSquads();
  // thin lower-league squads in the source are topped up with invented academy players
  for (const c of G.clubs) { const target = lg(c).country === 'England' ? 21 : 18; if (squad(c.id).length < target) fillSquad(c, target); }
  for (const c of G.clubs) setupClub(c);
  DB.clubs.forEach((d, i) => { const c = C(i); c.coach = mkCoach(d[6] || genName(natOf(c)), c.style, clamp(d[9] || c.lvl + gauss(0, 2.5), 25, 97), i).id; });
  const st = c => c.coach >= 0 && G.coaches[c.coach];
  if (!DB.pack) for (const [n, s, q] of [['Pep Guardiola', 'possession', 96], ['Mikel Arteta', 'possession', 92], ['Unai Emery', 'counter', 90], ['Arne Slot', 'possession', 91], ['Kieran McKenna', 'possession', 79], ['Eddie Howe', 'press', 87], ['Oliver Glasner', 'counter', 87], ['Andoni Iraola', 'press', 87], ['Nigel Clough', 'possession', 64], ['Dave Challinor', 'press', 66], ['Phil Parkinson', 'direct', 75]]) { const k = G.coaches.find(x => x.n === n); if (k) k.q = q; }
  for (const [n, s, q] of DB.coaches) mkCoach(n, s, q, -1);
  for (let i = 0; i < 14; i++) mkCoach(genName(natIdx('England')), pick(Object.keys(STYLES)), 45 + rnd() * 25, -1);
  G.euroNext = firstEuro();
  G.lastPos = {};
  for (const l of G.leagues) l.clubs = G.clubs.filter(c => G.leagues[c.lg] === l).map(c => c.id);
  for (const c of G.clubs) if (isEng(c)) scaleWages(c);
  startSeason(true);
  setupRivals(); setupAcademy(); setupStyle(); worldBase(); takeJob(clubIdx, true); pickNemesis(); { const b = G.inbox.findIndex(m => m.k === 'ask'); if (b > 0) G.inbox.unshift(G.inbox.splice(b, 1)[0]); } if (opts.ch) startChallenge(opts.ch);
  return G;
}
function mkPlayer(i, d) {
  const b = d[2], [n, nat, , pos, foot, h, ci, ce, ab, pot, book, loan, injp, joined] = d;
  return { id: i, n, nat, b: dayOf(Math.floor(b / 1e4), Math.floor(b / 100) % 100, b % 100), pos, ft: foot, h, c: ci, own: loan >= 0 ? loan : ci, ce, ab: ab / 10, pot: pot / 10, bk: book * 1e3, byr: Math.max(1, ce - G.base), ip: injp, jy: joined, w: 0, mor: 60 + Math.round(hash(i, 9) * 20), fit: 100, form: 0, inj: 0, sus: 0, mt: 0, st: [0, 0, 0, 0, 0], role: -1, ...(d[14] ? { at: d[14], tr: d[15], a0: ab / 10 } : {}) };
}
const natIdx = n => { let i = G.nat.indexOf(n); if (i < 0) { G.nat.push(n); i = G.nat.length - 1; } return i; };
const natOf = c => natIdx(lg(c).country);
let NAMES = null;
function genName(nat) { // mixes first names and surnames already in the database for that country
  if (!NAMES) { NAMES = {}; for (let i = 0; i < (G.n0 || DB.players.length); i++) { const p = G.players[i], d = [p.n, p.nat], a = d[0].split(' '); if (a.length < 2) continue; (NAMES[d[1]] ||= [[], []])[0].push(a[0]); NAMES[d[1]][1].push(a.slice(1).join(' ')); } }
  const k = NAMES[nat] && NAMES[nat][0].length > 15 ? NAMES[nat] : NAMES[G.nat.indexOf('England')];
  return pick(k[0]) + ' ' + pick(k[1]);
}
function mkYouth(ci, a, ab, pot, pos) {
  const c = C(ci), nat = chance(.82) ? natOf(c) : pick([natIdx('Ireland'), natIdx('Nigeria'), natIdx('France'), natIdx('Wales'), natIdx('Scotland'), natIdx('Ghana'), natIdx('Portugal')]);
  const id = G.spare && G.spare.length ? G.spare.pop() : G.players.length, p = { id, n: genName(nat), nat, b: G.day - Math.floor((a + rnd() * .9) * 365.25), pos, ft: pos === 3 || pos === 8 ? 1 : chance(.2) ? 1 : 0, h: Math.round(gauss([190, 178, 188, 178, 183, 180, 177, 175, 175, 184][pos], 4)), c: ci, own: ci, ce: G.season + 2 + ri(0, 1), ab: clamp(ab, 15, 80), pot: clamp(Math.max(ab, pot), 15, 97), bk: 0, byr: 1, ip: ri(1, 7), jy: G.season, hg: ci, w: 0, mor: 70, fit: 100, form: 0, inj: 0, sus: 0, mt: 0, st: [0, 0, 0, 0, 0], role: 0, gen: 1 };
  p.w = nwage(mktWage(p.ab, lg(c).country === 'England' ? lg(c).tier : 3, a)); G.players[id] = p; if (G.sq) G.sq[ci].push(p); return p;
}
function fillSquad(c, target) {
  const l = lg(c), base = { England: [0, 76, 64, 55, 49, 42][l.tier] }[l.country] || clamp(l.str - 6, 38, 68);
  const cnt = Array(10).fill(0); squad(c.id).forEach(p => cnt[p.pos]++);
  const want = [2, 2, 4, 2, 2, 3, 2, 2, 2, 3];
  while (squad(c.id).length < target) { const pos = want.map((w, i) => [w - cnt[i] + rnd() * .5, i]).sort((a, b) => b[0] - a[0])[0][1]; cnt[pos]++; const a = ri(18, 27), ab = gauss(base - 3 - Math.max(0, 21 - a) * 2, 2.5); mkYouth(c.id, a, ab, ab + (a < 23 ? rnd() * 12 : 1), pos); }
}
function setupClub(c) {
  c.lvl = lvl(c.id);
  if (!c.cap) { c.att = Math.round(Math.pow(10, 2.2 + c.lvl * .03) / 100) * 100; c.cap = Math.round(c.att * 1.25 / 100) * 100; }
  c.rep = clamp(.9 * c.lvl + 10 * Math.log10(c.att) - 33, 15, 98); c.size = c.att;
  const q = clamp(Math.round((c.rep - 35) / 13), 1, 5);
  for (const k in DEPTS) c.dep[k] = clamp(q + (hash(c.id, k.length * 7 + k.charCodeAt(0)) < .25 ? 1 : hash(c.id, k.charCodeAt(1)) < .25 ? -1 : 0), 1, 5);
  if (['Brighton', 'Brentford'].includes(c.s)) { c.dep.scouting = c.dep.data = 5; }
  c.para = { Leicester: 1, Ipswich: 1, Southampton: 1, Burnley: 0, 'Sheff Utd': 2, Luton: 2 }[c.s] || 0; if (DB.pack) c.para = DB.clubs[c.id][8] || 0; // year of parachute payments
  c.bud = Math.max(2e4, budgetFor(c));
}
function budgetFor(c) { const r = c.rep; const l = lg(c); if (l.country !== 'England') return 1e6 * Math.exp((r - 62) * .125) * (l.tier === 2 ? .6 : 1); return [0, 6e6 * Math.exp((r - 60) * .1), 1e6 * Math.exp((r - 63) * .13), 1.1e6 * Math.exp((r - 60) * .15), .35e6 * Math.exp((r - 52) * .13), 5e4][l.tier]; }
function revenue(c, pos) {
  const l = lg(c), t = TIER[l.tier]; pos ??= Math.round((l.clubs.length || 24) / 2);
  const n = l.clubs.length || 24, tv = t.tv + t.step * (n - pos) + (l.tier === 2 && c.para ? [0, 46e6, 38e6, 15e6][c.para] || 0 : 0);
  const gate = c.att * (t.yield + (l.tier === 1 ? (c.rep - 80) * 1.2 : 0)) * (t.games / 2 + 2);
  const com = 1.05e6 * Math.exp((c.rep - 52) * .128) * [0, 1, .75, .8, .9, .7][l.tier];
  return { tv: tv * G.infl, gate: gate * G.infl, com: com * G.infl, all: (tv + gate + com) * G.infl };
}
function scaleWages(c) {
  const l = lg(c), rev = revenue(c, expPos(c.id)).all, ps = squad(c.id), need = rev * TIER[l.tier].ratio / 52;
  const raws = ps.map(p => mktWage(p.ab, l.tier, age(p)) * (.85 + hash(p.id, 3) * .35)), k = clamp(need / sum(raws), .62, 1.75);
  ps.forEach((p, i) => p.w = nwage(Math.max(TIER[l.tier].minw * (age(p) < 21 ? .4 : 1), raws[i] * k)));
  // fees already on the books are scaled so nobody starts the game in breach
  const am = amort(c.id), room = (TIER[l.tier].cap - .03 - hash(c.id, 8) * .14) * rev - sum(ps.map(p => p.w)) * 52 - coachWage(G.coaches[c.coach], c) * 52;
  if (am > 0) { const f = clamp(room / am, .08, 1); for (const p of owned(c.id)) p.bk *= f; }
  const spare = room - amort(c.id), W = sum(ps.map(p => p.w)) * 52; if (spare < 0) { const f = Math.max(.7, 1 + spare / W); for (const p of ps) p.w = nwage(p.w * f); }
}
function mkCoach(n, style, q, ci) {
  const id = G.coaches.length, h = i => hash(id, 300 + i);
  const k = { id, n, style, q: Math.round(q), form: STYLES[style].f, youth: 4 + Math.round(h(1) * 15), man: 5 + Math.round(h(2) * 14), ego: 3 + Math.round(h(3) * 16), c: ci, ce: G.season + 1 + Math.round(h(4) * 2), rel: 60, back: 60, since: G.day - 200, out: 0 };
  if (h(6) < .4) k.form = pick(Object.keys(FORMS));
  G.coaches.push(k); return k;
}
const coachWage = (k, c = me()) => nwage(clamp(700 * Math.exp((k.q - 45) * .096), 900, 4e5) * (isEng(c) && lg(c).tier === 1 ? 1.3 : 1));

function firstEuro() {
  if (DB.pack) { const e = { CL: [], EL: [], EC: [] }; for (const l of G.leagues) if (l.tier === 1 && EURO[l.id]) euroSplit(e, l.id, G.clubs.filter(c => G.leagues[c.lg] === l).sort((a, b) => (DB.clubs[a.id][10] ?? 99) - (DB.clubs[b.id][10] ?? 99) || b.lvl - a.lvl).map(c => c.id)); return trimEuro(e); }
  const f = s => G.clubs.find(c => c.s === s).id;
  const e = { CL: ['Liverpool', 'Arsenal', 'Man City', 'Chelsea', 'Newcastle', 'Tottenham'].map(f), EL: ['Aston Villa', 'Nottm Forest'].map(f), EC: [f('Crystal Palace')] };
  for (const l of G.leagues) if (l.country !== 'England' && l.tier === 1 && EURO[l.id]) { const r = G.clubs.filter(c => G.leagues[c.lg] === l).sort((a, b) => b.lvl - a.lvl).map(c => c.id); euroSplit(e, l.id, r); }
  return trimEuro(e);
}
const EURO = { E1: [5, 2, 1], ES1: [5, 2, 1], IT1: [4, 2, 1], L1: [4, 2, 1], FR1: [3, 2, 1], PO1: [2, 2, 3], NL1: [2, 2, 3], BE1: [1, 2, 3], TR1: [1, 2, 2], SC1: [1, 2, 2], GR1: [1, 2, 2], A1: [1, 2, 2], C1: [1, 2, 2], DK1: [1, 2, 2], TS1: [1, 2, 2], NO1: [1, 1, 2], SE1: [1, 1, 2], PL1: [1, 1, 2], KR1: [0, 1, 2], UKR1: [1, 2, 1] };
function euroSplit(e, id, r) { const [a, b, c] = EURO[id]; e.CL.push(...r.slice(0, a)); e.EL.push(...r.slice(a, a + b)); e.EC.push(...r.slice(a + b, a + b + c)); }
function trimEuro(e) { // always 36 in each: overflow drops down a competition, gaps fill from the best clubs left out
  for (const [k, d] of [['CL', 'EL'], ['EL', 'EC'], ['EC', null]]) {
    const over = e[k].splice(36); if (d) e[d].unshift(...over);
    if (e[k].length < 36) { const inn = new Set([...e.CL, ...e.EL, ...e.EC]); const rest = G.clubs.filter(c => EURO[lg(c).id] && lg(c).id !== 'E1' && lg(c).tier === 1 && !inn.has(c.id)).sort((a, b) => b.lvl - a.lvl); while (e[k].length < 36 && rest.length) e[k].push(rest.shift().id); if (e[k].length < 36) { rest.forEach(c => inn.add(c.id)); e[k].forEach(c => inn.add(c)); e[k].push(...G.clubs.filter(c => EURO[lg(c).id.replace(/\d$/, '1')] && !inn.has(c.id)).sort((a, b) => b.lvl - a.lvl).slice(0, 36 - e[k].length).map(c => c.id)); } }
  }
  return e;
}

// ---------- your club's money ----------
const wages = ci => sum(squad(ci).map(p => p.own === ci ? p.w : p.w * (p.lw ?? .6))) + sum(G.players.filter(p => p.own === ci && p.c !== ci && p.c >= 0 && !p.x).map(p => p.w * (1 - (p.lw ?? .6))));
const amort = ci => sum(owned(ci).map(p => p.bk / Math.max(1, p.byr)));
function costRatio(extraW = 0, extraA = 0, extraProfit = 0) {
  const c = me(), rev = G.fin.proj + G.fin.euro + G.fin.cup;
  return (wages(c.id) * 52 + extraW * 52 + coachWage(coach() || { q: 50 }) * 52 + amort(c.id) + extraA) / Math.max(1e5, rev + Math.max(0, G.fin.profit + extraProfit));
}
function post(cat, amt) { G.fin.cash += amt; G.fin.book[cat] = (G.fin.book[cat] || 0) + amt; }

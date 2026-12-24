'use strict';
// ---------- the other directors: who they are, their jobs, and beating them ----------
// Names are the people publicly reported as leading football or recruitment at each club, looked up in December 2026.
// Clubs that are missing had nobody that could be confirmed and get an invented name. Everything they do in the game is fiction, and so are their ratings.
const DOFS = { 'Arsenal': 'Andrea Berta', 'Aston Villa': 'Roberto Olabe', 'Bournemouth': 'Tiago Pinto', 'Brentford': 'Phil Giles', 'Brighton': 'Mike Cave', 'Chelsea': 'Paul Winstanley', 'Coventry': 'Dean Austin', 'Crystal Palace': 'Matt Hobbs', 'Everton': 'Nick Cox', 'Fulham': 'Tony Khan', 'Hull': 'Okan Özkan', 'Ipswich': 'Dmitri Halajko', 'Leeds': 'Adam Underwood', 'Liverpool': 'Julian Ward', 'Manchester City': 'Hugo Viana', 'Manchester United': '', 'Newcastle': 'Ross Wilson', 'Nottingham Forest': 'George Syrianos', 'Sunderland': 'Florent Ghisolfi', 'Tottenham': 'Johan Lange',
  'Swansea': 'Ben Stevens', 'Southampton': 'Johannes Spors', 'Birmingham': 'John Murtough', 'Blackburn': 'Rudy Gestede', 'Bolton': 'Fergal Harkin', 'Bristol City': 'James Ellis', 'Burnley': 'Diego López', 'West Ham': 'Nils Koppen', 'Charlton': 'Simon Lenagan', 'Derby': 'Leigh Bromby', 'Watford': 'Luke Dowling', 'Lincoln': 'Jez George', 'Wolverhampton': 'Matt Jackson', 'Middlesbrough': 'Kieran Scott', 'Millwall': 'Steve Gallen', 'Norwich': 'Ben Knapper', 'Wrexham': 'Steve Nickson', 'Portsmouth': 'Rich Hughes', 'Preston': 'Peter Ridsdale', 'Queens Park': 'Christian Nourry', 'Stoke': 'Jonathan Walters',
  'Wimbledon': 'Craig Cope', 'Blackpool': 'David Downes', 'Bradford': 'David Sharpe', 'Cambridge': 'Mark Bonner', 'Stevenage': 'Leon Hunter', 'Wycombe': 'Dan Rice', 'Huddersfield': 'Chris Markham', 'Sheffield Wednesday': 'Simon Wilson', 'Leicester': 'James McCarron', 'Leyton Orient': 'Scott Mitchell', 'Luton': 'William Lancefield', 'Notts County': 'Richard Montague', 'Oxford': 'Ed Waldron', 'Peterborough': 'Barry Fry', 'Plymouth': 'Derek Adams', 'Stockport': 'Damien Allen', 'Crawley': 'Erdem Konyar', 'Rotherham': 'Steve McClaren',
  'Bromley': 'Luke Clark', 'Chesterfield': 'Neill Hornby', 'Colchester': 'Tom Flanagan', 'Crewe': 'Josh Kennard', 'Gillingham': 'Richard Dobson', 'Harrogate': 'Lloyd Kerry', 'Milton Keynes': 'Liam Sweeting', 'Oldham': 'Greg Strong', 'Shrewsbury': 'Brad Friedel', 'Walsall': 'Stewart Mairs', 'Exeter': 'Marcus Flitcroft', 'Northampton': 'James Morgan-Snowley', 'Port Vale': 'Lee Darnbrough', 'Rochdale': 'George Delves' };
const DOFFREE = { 'Jason Wilcox': 88, 'Edu Gaspar': 84, 'Kristjaan Speakman': 74, 'Gregor Rioch': 52, 'Mladen Sormaz': 52, 'Andrew Nestor': 64 }; // recently left a post, and the size of club they left
let DOFX = {}; // names you have corrected yourself, kept on this device
const clubKey = c => c.n.replace(/^AFC /, ''), dofName = c => { const n = DOFX[clubKey(c)] ?? DOFS[Object.keys(DOFS).find(k => clubKey(c).startsWith(k) || c.s === k)]; return n && !DOFX[clubKey(c)] && (G.players.some(p => p.n === n && age(p) > 30) || G.coaches.some(k => k.n === n && k.c >= 0)) ? undefined : n; }; // somebody still playing or coaching in these squads cannot also be a director
const R = id => G.rv[id], dirOf = ci => ci >= 0 && ci !== G.club && G.rv && C(ci).dr >= 0 ? R(C(ci).dr) : null, inTable = c => isEng(c) && lg(c).tier < 5;
const dirAt = ci => { const r = dirOf(ci); return r ? `${r.n} (${C(ci).s})` : C(ci).s; };
function mkRival(n, ci, real) { const id = G.rv.length; G.rv.push({ id, n, real: real ? 1 : 0, c: ci, q: Math.round(40 + hash(id, 700 + (G.rng & 255)) * 50), pts: 0, ls: 0, ss: 0, w: 0, l: 0, since: G.day - 400, rp: ci >= 0 ? C(ci).rep : 45, mv: [] }); if (ci >= 0) C(ci).dr = id; return id; }
const invented = () => { let n, i = 0; do n = genName(natIdx('England')); while (i++ < 20 && (G.rv.some(r => r.n === n) || G.players.some(p => p.n === n))); return n; }; // never a real player's full name
function setupRivals() { // a new game, or an older save that never had them
  G.rv = []; G.vac = []; G.rum = []; G.h2h = []; for (const c of G.clubs) c.dr = -1; const old = G.dirs && G.dirs.tot || {}, late = [];
  for (const c of G.clubs) if (inTable(c) && c.id !== G.club) { const n = dofName(c); if (n === '' && !G.dirs) { late.push(c.id); continue; } mkRival(n || invented(), c.id, n); if (old[c.id]) R(c.dr).pts = old[c.id]; }
  for (const n in DOFFREE) R(mkRival(n, -1, 1)).rp = DOFFREE[n]; const mine = dofName(me()); if (mine) R(mkRival(mine, -1, 1)).rp = me().rep; for (const c of late) openVac(c, 1);
}
function freshNames() { for (const r of G.rv) if (!r.real && r.c >= 0 && !r.mv.length) { const n = dofName(C(r.c)); if (n && !G.rv.some(x => x.n === n)) { r.n = n; r.real = 1; } } } // names found since this career began, for anybody who has not moved
function fillDirs() { for (const c of G.clubs) if (inTable(c) && c.id !== G.club && !(c.dr >= 0) && !G.vac.some(v => v.c === c.id)) mkRival(invented(), c.id); } // clubs that have come up from the National League
const move = (r, t) => { r.mv.unshift([G.day, t]); if (r.mv.length > 8) r.mv.length = 8; };
function rumour(t) { (G.rum ||= []).unshift([G.day, t]); if (G.rum.length > 25) G.rum.length = 25; }

// ---------- head to head ----------
function duel(r, won, what, pid) { // one of you got one over on the other
  if (!r) return; if (won) r.l++; else r.w++; const s = G.duels ||= [0, 0]; s[won ? 0 : 1]++; G.h2h.unshift([G.day, r.id, won ? 1 : 0, what]); if (G.h2h.length > 60) G.h2h.length = 60; if (won) mark('h2h'); G.career.rep = clamp(G.career.rep + (won ? .25 : -.15), 20, 99);
}
const wantedBy = p => (G.rb || []).filter(x => x[0] === p.id).map(x => x[1]);
function signedOver(p, d) { const cs = new Set(wantedBy(p)); if (d.riv !== undefined) cs.add(d.riv); for (const c of cs) duel(dirOf(c), 1, `You signed ${p.n} ahead of ${C(c).s}`); p.rb = 0; if (G.rb) G.rb = G.rb.filter(x => x[0] !== p.id); }
function soldTo(p, ci, fee) { const r = dirOf(ci), k = fee / Math.max(1, value(p)); if (r && k > 1.35) duel(r, 1, `You got ${money(fee)} out of ${C(ci).s} for ${p.n}`); else if (r && k < .8 && !p.tl) duel(r, 0, `${C(ci).s} got ${p.n} cheaply, for ${money(fee)}`); }
function battle() { // a rival goes for somebody you need
  if (!inWindow() || windowEnd() - G.day < 8 || (G.rb || []).length > 2 || !chance(.4)) return; const cs = lg(me()).clubs.filter(c => dirOf(c) && C(c).bud > 5e4), nem = G.nem && R(G.nem.r).c; if (!cs.length) return;
  const ci = cs.includes(nem) && chance(.45) ? nem : pick(cs), n = needs()[0], l = suggest(n.s, 5).map(x => x[0]).filter(p => p.own >= 0 && p.own !== ci && !p.rb && value(p) < C(ci).bud * 1.2 && interest(p, ci, 2) > 45); if (!l.length) return; const p = pick(l), pr = nice(value(p) * 1.15);
  p.rb = 1; (G.rb ||= []).push([p.id, ci, G.day + ri(6, 8), pr, p.own]); mail('deal', `${dirOf(ci).n} is moving for ${sur(p)}`, `${C(ci).s} are close to a deal with ${C(p.own).s}. He plays where you are thinnest, ${POSN[n.s].toLowerCase()}, and your staff think you could afford him. You have about a week to get there first.`, { pid: p.id });
}
function coachRace() { // leave the coach's job open and somebody else takes your favourite
  const k = coach(); if (!k || !k.interim) { G.cw = null; return; }
  if (!G.cw) { if (G.day - k.since < 3 || G.cwn === k.id || !chance(.3)) return; const l = coachList().filter(x => x.k.c < 0).sort((a, b) => b.lo + b.hi - a.lo - a.hi), cs = G.clubs.filter(c => inTable(c) && dirOf(c.id) && l[0] && Math.abs(c.lvl - l[0].k.q) < 9); if (!l.length || !cs.length) return; const c = pick(cs); G.cwn = k.id; G.cw = { k: l[0].k.id, c: c.id, d: G.day + ri(5, 9) }; mail('job', `${dirOf(c.id).n} wants ${l[0].k.n} too`, `The best free candidate for your job is also talking to ${C(c.id).s}. You have until ${fdate(G.cw.d, 2)}.`); return; }
  if (G.day < G.cw.d) return; const x = G.cw, n = G.coaches[x.k], c = C(x.c); G.cw = null; if (n.c >= 0 || !dirOf(x.c)) return; const o = G.coaches[c.coach]; if (o) { o.c = -1; o.out = G.day; } n.c = c.id; c.coach = n.id; n.since = G.day; n.ce = G.season + 3; duel(dirOf(x.c), 0, `${n.n} chose ${c.s} while you were deciding`); mail('job', `${n.n} joins ${c.s}`, `${dirOf(x.c).n} got there first.`);
}
function coachWon(id, from) { if (G.cw && G.cw.k === id) duel(dirOf(G.cw.c), 1, `${G.coaches[id].n} picked you over ${C(G.cw.c).s}`); else if (from >= 0) duel(dirOf(from), 1, `You took ${G.coaches[id].n} from ${C(from).s}`); G.cw = null; }

// ---------- the job market ----------
function openVac(ci, quiet) {
  const c = C(ci); if (!inTable(c) || ci === G.club || G.vac.some(v => v.c === ci)) return; const l = G.rv.filter(r => r.c !== ci && r.last !== ci && (r.c < 0 ? r.rp > c.rep - 26 && r.rp < c.rep + (G.day - r.since > 500 ? 22 : 12) : C(r.c).rep < c.rep - 3 && C(r.c).rep > c.rep - 24 && G.day - r.since > 150 && r.id !== C(ci).dr)).sort((a, b) => fancy(b, ci) - fancy(a, ci)).slice(0, 3);
  const v = { c: ci, d: G.day, end: G.day + ri(14, 26), cand: l.map(r => r.id), me: 0 }; G.vac.push(v); if (quiet) return;
  const near = c.lg === me().lg || Math.abs(c.rep - G.career.rep) < 9; if (l.length) rumour(`${c.s} job: ${l.map(r => r.n).join(', ')} in the frame.`);
  if (canApply(v) && c.rep > me().rep + 2 && G.day - G.jobStart > 120 && !G.over && G.day - (G.hh ?? -999) > 150 && chance(.45)) { G.hh = G.day; v.me = 2; mail('job', `${c.s} want to talk to you`, `They need a new director of football and you are at the top of the list. ${lg(c).n}, ${ord(posOf(ci))} at the moment. ${chNow() ? 'Leaving ends your challenge. ' : ''}The offer stands until ${fdate(v.end, 2)}.${l[0] ? ` If you say no, expect them to go to ${l[0].n}.` : ''}`, { jobs: [ci], exp: v.end }); }
  else if (near && canApply(v)) mail('job', `${c.s} need a director of football`, `${l.length ? `Names being mentioned: ${l.map(r => r.n + (r.c >= 0 ? ` (${C(r.c).s})` : '')).join(', ')}. ` : ''}You can put your own name forward under League, Directors, until ${fdate(v.end, 2)}.`, { dirs: 1 });
}
const served = since => clamp((G.day - 35 - Math.max(since, G.day - 330)) / 295, .05, 1); // the share of a season you were in the job, called at the end of June
const fancy = (r, ci) => r.q * .4 + r.ls * .35 + (r.eye === ci ? 30 : 0) + hash(r.id, ci + G.season) * 25; // how much a club likes the look of somebody
const canApply = v => { const c = C(v.c); return c.rep < G.career.rep + 9 && c.rep > me().rep - 12; };
const myOdds = v => { const c = C(v.c), at = liveDirs().findIndex(x => x.c === G.club); return clamp(.42 + (G.career.rep - c.rep) * .035 + (at < 10 ? .18 : at < 30 ? .08 : at > 65 ? -.12 : 0) + (v.me === 2 ? .3 : 0), .06, .9); };
function applyFor(ci) { const v = G.vac.find(v => v.c === ci); if (!v || v.me || !canApply(v)) return 'They would not take your call.'; v.me = 1; v.end = Math.max(v.end, G.day + 4); bump({ trust: -5 }); rumour(`${me().s}'s director has been linked with ${C(ci).s}.`); return ''; }
function appoint(ci, rid) {
  const c = C(ci), r = rid >= 0 ? R(rid) : R(mkRival(invented(), -1)), was = r.c; G.vac = G.vac.filter(v => v.c !== ci); if (was >= 0) { C(was).dr = -1; } r.last = was; r.rp = c.rep; r.c = ci; r.since = G.day; r.eye = undefined; c.dr = r.id; move(r, `Joined ${c.s}${was >= 0 ? ' from ' + C(was).s : ''}`);
  if (inTable(c)) news(`${r.n} takes over at ${c.s}`, was >= 0 ? `The new director of football leaves ${C(was).s}, who start looking for a replacement.` : 'The new director of football starts today.'); if (was >= 0) openVac(was); return r;
}
function dropDir(ci, why) { const r = dirOf(ci); if (!r) return; r.c = -1; r.last = ci; r.rp = C(ci).rep; r.since = G.day; C(ci).dr = -1; move(r, why || `Left ${C(ci).s}`); return r; }
function vacDay() {
  for (const v of G.vac.slice()) { if (G.day < v.end || !G.vac.includes(v)) continue; const c = C(v.c), ok = v.cand.map(R).filter(r => r.c < 0 || C(r.c).rep < c.rep), top = ok[0]; if (v.c === G.club) { G.vac = G.vac.filter(x => x !== v); continue; }
    if (v.me === 1 && !v.off) { if (chance(myOdds(v))) { v.off = 1; v.end = G.day + 7; if (top) duel(top, 1, `You beat ${top.n} to the ${c.s} job`); mark('hired'); mail('job', `The ${c.s} job is yours if you want it`, `${top ? `They saw ${top.n} as well and preferred you. ` : ''}Answer by ${fdate(v.end, 2)}.${chNow() ? ' Leaving ends your challenge.' : ''}`, { jobs: [v.c], exp: v.end }); continue; }
      const r = appoint(v.c, top ? top.id : -1); duel(r, 0, `${r.n} beat you to the ${c.s} job`); mail('job', `${c.s} have gone for ${r.n}`, 'A polite phone call. It was close, they said. They always say that. Your owner has heard about it too.'); continue; }
    const pickd = ok.length && chance(.85) ? wpick(ok, r => Math.max(5, fancy(r, v.c))).id : -1, r = appoint(v.c, pickd); if (v.me === 2) mail('job', `${c.s} appoint ${r.n}`, 'You were first choice. They did not wait.'); else if (c.lg === me().lg) mail('job', `${r.n} is the new director at ${c.s}`, 'One more to beat in your division.');
  }
}
function dirMonth() { // jobs at risk during the season
  const m = dt(G.day).getUTCMonth(); if (m > 3 && m < 9) return; for (const x of liveDirs()) { if (x.c === G.club || !x.r || G.day - x.r.since < 120) continue; const gap = x.pos - x.exp; if (gap > 7 && G.vac.length < 6 && chance(.025 * (gap - 6))) { news(`${C(x.c).s} and ${x.r.n} part company`, `${ord(x.pos)}, against an expected ${ord(x.exp)}.`); dropDir(x.c); openVac(x.c); } }
  const l = liveDirs(), hot = l.filter(x => x.r && x.v > 25).slice(0, 12), cold = l.filter(x => x.r && x.pos - x.exp > 5);
  if (cold.length) { const x = pick(cold), h = hot.filter(y => C(y.c).rep < C(x.c).rep)[0]; if (h) { h.r.eye = x.c; rumour(`${C(x.c).s} are said to admire what ${h.r.n} is doing at ${C(h.c).s}.`); } else rumour(`${x.r.n} is under pressure at ${C(x.c).s}, ${x.pos - x.exp} places below expectation.`); }
  if (hot.length && chance(.6)) { const x = pick(hot), up = G.clubs.filter(c => inTable(c) && c.id !== G.club && c.rep > C(x.c).rep + 4 && c.rep < C(x.c).rep + 20); if (up.length) { const c = pick(up); x.r.eye = c.id; rumour(`${x.r.n} (${C(x.c).s}) is being linked with ${c.s}.`); } }
  if (G.trust < 38 && G.day - G.jobStart > 90) { const f = G.rv.filter(r => r.c < 0 ? Math.abs(r.rp - me().rep) < 15 : C(r.c).rep < me().rep - 3 && C(r.c).rep > me().rep - 24).sort((a, b) => fancy(b, G.club) - fancy(a, G.club))[0]; if (f && G.circ !== f.id) { G.circ = f.id; mail('job', `${f.n} is being linked with your job`, `The papers have it, and the owner has not denied it. ${f.c >= 0 ? `Currently at ${C(f.c).s}.` : 'Currently out of work.'} Results would make it go away.`); } } else if (G.trust > 48) G.circ = undefined;
}
function rivalWeek() { battle(); if (G.trust > 48) G.circ = undefined; }
function newJobDirs(old, ci) { // you have moved: the club you left needs somebody, and the club you joined had somebody
  G.vac = G.vac.filter(v => v.c !== ci); const r = dirOfRaw(ci); if (r) { r.c = -1; r.last = ci; r.rp = C(ci).rep; r.since = G.day; move(r, `Made way for you at ${C(ci).s}`); } C(ci).dr = -1; if (old === undefined || old === ci) return; const f = G.circ; G.circ = undefined; G.nem = null; C(old).dr = -1;
  if (f !== undefined && R(f) && R(f).c !== ci) { appoint(old, f); duel(R(f), 0, `${R(f).n} took your old job at ${C(old).s}`); mail('job', `${R(f).n} has your old job`, `${C(old).s} did not waste any time.`); } else openVac(old, 1);
}
const dirOfRaw = ci => G.rv && C(ci).dr >= 0 ? R(C(ci).dr) : null;

// ---------- the table, as it stands today and at the end ----------
function liveDirs() { const o = []; for (const l of G.leagues) if (l.country === 'England' && l.tier < 5) { const t = l.r ? order(l) : ranked(l); t.forEach((c, i) => { const exp = G.par && G.par[c]; if (exp) o.push({ c, r: c === G.club ? null : dirOf(c), exp, pos: i + 1, v: 10 + placePts(exp, i + 1) }); }); } return o.sort((a, b) => b.v - a.v); }
function pickNemesis() { // one director to beat this season: same division, similar expectations, bad blood preferred
  G.nem = null; if (!G.par || !G.rv) return; const l = lg(me()).clubs.filter(c => dirOf(c)).map(c => dirOf(c)).sort((a, b) => Math.abs(G.par[a.c] - G.par[G.club]) - Math.min(4, a.w + a.l) - Math.abs(G.par[b.c] - G.par[G.club]) + Math.min(4, b.w + b.l)); const r = l[0]; if (!r) return; G.nem = { r: r.id, c: r.c, s: G.season };
  mail('job', `This season's rival: ${r.n}`, `${C(r.c).s} are expected to finish ${ord(G.par[r.c])}. You are expected to finish ${ord(G.par[G.club])}. Do a better job against expectation and it is worth 15 legacy points. Come second and it costs you 10.${r.w + r.l ? ` Head to head so far: you ${r.l}, ${r.n} ${r.w}.` : ''}`, { dirs: 1 });
}
function rivalSeason(s) { // after the season: settle the rivalry, then clubs act on the table
  const L = G.dirs && G.dirs.last || [], n = G.nem; if (n && R(n.r)) { const r = R(n.r), a = L.find(x => x[0] === s.club), b = L.find(x => x[5] === r.id), w = !b || a && a[1] > b[1] ? 1 : a && a[1] === b[1] ? 0 : -1; s.riv = [r.n, w]; if (w) duel(r, w > 0, w > 0 ? `You had the better season: ${a ? a[1] : 0} points to ${b ? b[1] : 'none'}` : `${r.n} had the better season: ${b[1]} points to ${a ? a[1] : 0}`); if (w > 0) mark('rival'); }
  s.duels = G.duels || [0, 0]; G.duels = [0, 0]; fillDirs();
  for (const x of L) { const r = x[5] >= 0 ? R(x[5]) : null; if (r && r.c === x[0] && x[1] < -15 && G.day - r.since > 200 && G.vac.length < 7 && chance(.45)) { news(`${r.n} leaves ${C(x[0]).s}`, `${ord(x[3])}, against an expected ${ord(x[2])}.`); dropDir(x[0]); openVac(x[0]); } }
}

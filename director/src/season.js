'use strict';
// ---------- calendar, leagues, cups, Europe ----------
const SAT_ALL = Array.from({ length: 43 }, (_, i) => i), BREAKS = [5, 10, 15, 34];
function leagueDays(l, rounds) {
  let sats, mids;
  if (l.country === 'England') {
    if (l.tier === 1) { sats = SAT_ALL.filter(w => w >= 2 && ![...BREAKS, 23, 28, 35, 38, 41].includes(w)); mids = [17, 20, 21, 22, 27, 37]; }
    else { sats = SAT_ALL.filter(w => w <= 39 && ![...BREAKS, 13, 18, 23, 28, 35, 38].includes(w)); mids = [2, 6, 8, 11, 16, 20, 21, 24, 25, 27, 29, 31, 32, 36, 37, 13]; }
  } else { sats = SAT_ALL.filter(w => w >= 1 && w <= 42 && !BREAKS.includes(w)); mids = [2, 9, 17, 22, 27, 30, 33, 37]; }
  let days = mids.map(w => wk(w, w === 20 && l.country === 'England' ? 6 : 3));
  if (rounds < sats.length) { const s = []; for (let i = 0; i < rounds; i++) s.push(sats[Math.round(i * (sats.length - 1) / (rounds - 1))]); return s.map(w => wk(w)); }
  return sats.map(w => wk(w)).concat(days.slice(0, rounds - sats.length)).sort((a, b) => a - b);
}
function pairs(ord, r) { // circle method, double round robin repeated as needed
  const n = ord.length, half = n - 1, k = r % half, flip = Math.floor(r / half) % 2, a = ord.slice(1), res = [];
  const rot = i => a[(i + k) % (n - 1)];
  for (let i = 0; i < n / 2; i++) { let x = i === 0 ? ord[0] : rot(i - 1), y = rot(n - 2 - i); if (i === 0 ? k % 2 : i % 2) [x, y] = [y, x]; res.push(flip ? [y, x] : [x, y]); }
  return res;
}
const blank = () => [0, 0, 0, 0, 0, 0, 0, 0, 0]; // P W D L F A Pts xPts deduction
function startSeason(first) {
  const y = G.season; G.win = [dayOf(y, 9, 1), dayOf(y + 1, 2, 2)];
  for (const l of G.leagues) {
    const o = l.clubs.slice(); for (let i = o.length - 1; i > 0; i--) { const j = ri(0, i);[o[i], o[j]] = [o[j], o[i]]; }
    l.ord = o; l.r = 0; l.tab = {}; o.forEach(c => l.tab[c] = blank()); l.res = l.country === 'England' ? [] : null;
    const n = o.length, rounds = n <= 10 ? 4 * (n - 1) : n <= 14 ? 3 * (n - 1) : 2 * (n - 1); l.days = leagueDays(l, Math.min(rounds, 45 + (l.country === 'England' ? 1 : 0)));
  }
  for (const p of G.players) { p.st = [0, 0, 0, 0, 0]; p.mt = 0; p.fd = -99; p.fit = 100; p.form = 0; }
  const E = i => G.leagues[i].clubs.slice(), str = a => a.slice().sort((x, z) => C(z).rep - C(x).rep);
  const euro = new Set([...G.euroNext.CL, ...G.euroNext.EL, ...G.euroNext.EC]); let top = E(0).filter(c => euro.has(c)); top = top.concat(str(E(0)).filter(c => !top.includes(c))).slice(0, 8);
  G.cups = [
    { id: 'FA', n: 'FA Cup', alive: [], hist: [], sched: [[wk(13), 'First round', [...E(2), ...E(3), ...E(4)], 64], [wk(18), 'Second round', [], 0], [wk(23), 'Third round', [...E(0), ...E(1)], 0], [wk(28), 'Fourth round', [], 0], [wk(30, 3), 'Fifth round', [], 0], [wk(35), 'Quarter-final', [], 0], [wk(38), 'Semi-final', [], 0], [wk(41), 'Final', [], 0]] },
    { id: 'LC', n: 'League Cup', alive: [], hist: [], sched: [[wk(1, 3), 'First round', [...E(1), ...E(2), ...E(3)], 0], [wk(3, 3), 'Second round', E(0).filter(c => !top.includes(c)), 0], [wk(7, 3), 'Third round', top, 0], [wk(12, 3), 'Fourth round', [], 0], [wk(19, 3), 'Quarter-final', [], 0], [wk(26, 3), 'Semi-final', [], 0], [wk(33, 3), 'Final', [], 0]] }];
  G.euro = [['CL', 'Champions League', [6, 8, 11, 13, 16, 18, 24, 25]], ['EL', 'Europa League', [6, 8, 11, 13, 16, 18, 24, 25]], ['EC', 'Conference League', [11, 13, 16, 18, 24, 25]]].map(([id, n, w]) => {
    const t = G.euroNext[id].slice(); const pots = t.sort((a, b) => C(b).lvl - C(a).lvl); const tab = {}; pots.forEach(c => tab[c] = blank());
    return { id, n, days: w.map(x => wk(x, 4)), tab, md: swiss(pots, w.length), k: 0, ko: null, koDays: [[28, 29], [31, 32], [35, 36], [38, 39], [43]], hist: [] };
  });
  G.po = null; G.mine = []; G.last = null; G.used = {}; G.promises = G.promises.filter(p => p.keep && !p.st);
  for (const c of G.clubs) { c.lvl = lvl(c.id); c.sp = 0; c.got = 0; }
  parAll();
}
function swiss(ids, n) { // each matchday pairs everyone with someone new, mixing strong and weak, home and away balanced
  const met = {}, hm = {}, md = []; ids.forEach(i => { met[i] = new Set(); hm[i] = 0; });
  for (let r = 0; r < n; r++) {
    let best = null;
    for (let t = 0; t < 40 && !best; t++) {
      const o = ids.slice().sort(() => rnd() - .5), m = []; let ok = true;
      while (o.length) { const a = o.pop(); let j = o.findIndex(b => !met[a].has(b) && C(a).lg !== C(b).lg); if (j < 0) j = o.findIndex(b => !met[a].has(b)); if (j < 0) { ok = false; break; } const b = o.splice(j, 1)[0]; m.push(hm[a] <= hm[b] ? [a, b] : [b, a]); }
      if (ok) best = m;
    }
    best ||= ids.reduce((s, x, i) => { if (i % 2) s.push([ids[i - 1], x]); return s; }, []);
    best.forEach(([a, b]) => { met[a].add(b); met[b].add(a); hm[a]++; hm[b]--; }); md.push(best);
  }
  return md;
}
const order = (l, tab = l.tab) => Object.keys(tab).map(Number).sort((a, b) => { const x = tab[a], y = tab[b]; return (y[6] - y[8]) - (x[6] - x[8]) || (y[4] - y[5]) - (x[4] - x[5]) || y[4] - x[4] || a - b; });
const posOf = ci => order(lg(C(ci))).indexOf(ci) + 1;
function tally(tab, r) {
  const f = (c, g, o, x) => { const t = tab[c]; if (!t) return; t[0]++; t[4] += g; t[5] += o; if (g > o) { t[1]++; t[6] += 3; } else if (g === o) { t[2]++; t[6]++; } else t[3]++; t[7] += x; };
  f(r.h, r.hg, r.ag, ptsExp(r.xh, r.xa)); f(r.a, r.ag, r.hg, ptsExp(r.xa, r.xh));
}
function playDay() {
  for (const l of G.leagues) if (l.days[l.r] === G.day) {
    const m = pairs(l.ord, l.r), row = [];
    for (const [h, a] of m) { const r = sim(h, a, { comp: l.n, lg: 1 }); tally(l.tab, r); row.push(r.hg, r.ag); }
    if (l.res) l.res.push(row); l.r++;
  }
  for (const c of G.cups) { const s = c.sched[c.hist.length]; if (s && s[0] === G.day) cupRound(c, s); }
  for (const e of G.euro) euroDay(e);
  playoffs();
}
function cupDraw(c) { // fixed one step ahead so you can see who is coming
  const s = c.sched[c.hist.length]; if (!s || c.draw) return; let pool = c.alive.concat(s[2]); if (!pool.length) return;
  let bye = []; if (s[3] && pool.length > s[3]) { pool.sort((a, b) => C(a).rep - C(b).rep); bye = pool.splice(s[3]); } // strongest go straight through
  pool.sort(() => rnd() - .5); if (pool.length % 2) bye.push(pool.pop());
  c.bye = bye; c.draw = []; for (let i = 0; i < pool.length; i += 2) c.draw.push([pool[i], pool[i + 1]]);
}
function cupRound(c, s) {
  cupDraw(c); const last = s[1] === 'Final', semi = s[1] === 'Semi-final', next = c.bye.slice(), rows = [];
  for (const [h, a] of c.draw) { const r = sim(h, a, { ko: 1, neutral: last || semi && c.id === 'FA', comp: c.n, rn: s[1] }); next.push(r.win); rows.push([h, a, r.hg, r.ag, r.win, r.pens]); }
  c.hist.push({ n: s[1], m: rows }); c.alive = next; c.draw = null;
  if (last) { c.winner = next[0]; news(`${C(next[0]).s} win the ${c.n}`, `${C(rows[0][0]).s} ${rows[0][2]}-${rows[0][3]} ${C(rows[0][1]).s}${rows[0][5] ? ', decided on penalties' : ''}.`); if (c.winner === G.club) trophy(c.n); } else cupDraw(c);
}
function euroDay(e) {
  if (e.k < e.days.length && e.days[e.k] === G.day) {
    for (const [h, a] of e.md[e.k]) { const r = sim(h, a, { comp: e.n, rn: 'League phase' }); tally(e.tab, r); }
    if (++e.k === e.days.length) { const o = order(null, e.tab); e.ko = { r: 0, bye: o.slice(0, 8), ties: [] }; for (let i = 0; i < 8; i++) e.ko.ties.push([o[23 - i], o[8 + i], 0, 0]); if (o.indexOf(G.club) >= 24) mail('sport', `Out of the ${e.n}`, `A ${ord(o.indexOf(G.club) + 1)}-place finish in the league phase is not enough for a play-off. The coach will say it helps the league campaign. The finance director will not.`); }
    return;
  }
  const K = e.ko; if (!K || K.r > 4) return; const d = e.koDays[K.r], names = ['Knockout play-off', 'Round of 16', 'Quarter-final', 'Semi-final', 'Final'], leg = d.findIndex(w => wk(w, K.r === 4 ? 0 : 4) === G.day); if (leg < 0) return;
  const nx = [];
  for (const t of K.ties) {
    if (K.r === 4) { const r = sim(t[0], t[1], { ko: 1, neutral: 1, comp: e.n, rn: 'Final' }); e.winner = r.win; news(`${C(r.win).s} win the ${e.n}`, `${C(t[0]).s} ${r.hg}-${r.ag} ${C(t[1]).s}${r.pens ? ' (penalties)' : ''} in the final.`); if (r.win === G.club) trophy(e.n); }
    else if (leg === 0) { const r = sim(t[0], t[1], { comp: e.n, rn: names[K.r] + ', first leg' }); t[2] += r.hg; t[3] += r.ag; }
    else { const r = sim(t[1], t[0], { comp: e.n, rn: names[K.r] + ', second leg' }); t[2] += r.ag; t[3] += r.hg; const w = t[2] > t[3] ? t[0] : t[3] > t[2] ? t[1] : chance(.5) ? t[0] : t[1]; nx.push(w); if (t.includes(G.club) && w !== G.club) mail('sport', `Knocked out of the ${e.n}`, `${C(w).s} go through ${Math.max(t[2], t[3])}-${Math.min(t[2], t[3])} on aggregate.`); }
  }
  if (K.r === 4) { K.r = 5; return; }
  if (leg === 1) {
    e.hist.push([names[K.r], K.ties]); let pool = K.r === 0 ? nx.flatMap((w, i) => [w, K.bye[i]]) : nx.sort(() => rnd() - .5); K.r++; K.ties = []; for (let i = 0; i < pool.length; i += 2) K.ties.push([pool[i], pool[i + 1], 0, 0]);
    for (const c of pool) if (c === G.club) uefa(e, K.r);
  }
}
const UEFA = { CL: [16e6, 1.85e6, [1e6, 9.5e6, 10.8e6, 13e6, 16e6]], EL: [3.7e6, .39e6, [.3e6, 1.5e6, 2.2e6, 3.6e6, 6e6]], EC: [2.75e6, .35e6, [.2e6, .7e6, 1.1e6, 2.1e6, 3.4e6]] };
function uefa(e, r) { const m = UEFA[e.id][2][r] || 0; post('UEFA prize money', m); G.fin.euro += m; }
function playoffs() { // tiers 2 to 5: four clubs, one place
  if (!G.po && G.day === wk(39, 3)) {
    G.po = G.leagues.filter(l => l.country === 'England' && l.tier > 1).map(l => { const o = order(l), a = [2, 2, 3, 1][l.tier - 2]; const t = o.slice(a, a + 4); return { t: l.tier, l: l.n, ties: [[t[3], t[0], 0, 0], [t[2], t[1], 0, 0]] }; });
    for (const x of G.po) for (const t of x.ties) if (t.includes(G.club)) mail('sport', 'Into the play-offs', `${C(t[0]).s} v ${C(t[1]).s} over two legs, then one match for promotion. Everything you did in the last ten months now rests on about 270 minutes.`);
  }
  if (!G.po) return;
  for (const x of G.po) {
    if (G.day === wk(40)) for (const t of x.ties) { const r = sim(t[0], t[1], { comp: 'Play-off semi-final', rn: 'First leg' }); t[2] += r.hg; t[3] += r.ag; }
    if (G.day === wk(40, 4)) { for (const t of x.ties) { const r = sim(t[1], t[0], { comp: 'Play-off semi-final', rn: 'Second leg' }); t[2] += r.ag; t[3] += r.hg; t[4] = t[2] > t[3] ? t[0] : t[3] > t[2] ? t[1] : chance(.5) ? t[0] : t[1]; } x.f = x.ties.map(t => t[4]); }
    if (G.day === wk(42) && x.f) { const r = sim(x.f[0], x.f[1], { ko: 1, neutral: 1, comp: 'Play-off final', rn: 'Wembley' }); x.w = r.win; news(`${C(r.win).s} promoted at Wembley`, `${C(r.h).s} ${r.hg}-${r.ag} ${C(r.a).s} in the ${x.l} play-off final.`); }
  }
}
function fixturesOf(ci) { // everything known: [day, comp, home, away, hg, ag]
  const l = lg(C(ci)), res = [];
  if (l.res) l.days.forEach((d, r) => { const m = pairs(l.ord, r), i = m.findIndex(x => x.includes(ci)); if (i < 0) return; const s = l.res[r]; res.push([d, l.n, m[i][0], m[i][1], s ? s[2 * i] : null, s ? s[2 * i + 1] : null]); });
  for (const c of G.cups) { c.hist.forEach((h, i) => { const m = h.m.find(x => x[0] === ci || x[1] === ci); if (m) res.push([c.sched[i][0], c.n + ', ' + h.n.toLowerCase(), m[0], m[1], m[2], m[3]]); }); const m = c.draw && c.draw.find(x => x.includes(ci)); if (m) res.push([c.sched[c.hist.length][0], c.n + ', ' + c.sched[c.hist.length][1].toLowerCase(), m[0], m[1], null, null]); }
  if (ci === G.club) for (const m of G.mine) if (m.e) res.push([m.d, m.comp + (m.rn ? ', ' + m.rn.toLowerCase() : ''), m.h, m.a, m.hg, m.ag]);
  for (const e of G.euro) { for (let k = e.k; k < e.days.length; k++) { const m = e.md[k].find(x => x.includes(ci)); if (m) res.push([e.days[k], e.n, m[0], m[1], null, null]); }
    const K = e.ko; if (K && K.r < 5) { const t = K.ties.find(t => t[0] === ci || t[1] === ci); if (t) e.koDays[K.r].forEach((w, i) => { const d = wk(w, K.r === 4 ? 0 : 4); if (d >= G.day && !G.mine.some(m => m.d === d)) res.push([d, e.n + ' knockout', i ? t[1] : t[0], i ? t[0] : t[1], null, null]); }); } }
  if (G.po) for (const x of G.po) { const t = x.ties.find(t => t.slice(0, 2).includes(ci)); if (t && !t[4]) [[wk(40), t[0], t[1]], [wk(40, 4), t[1], t[0]]].forEach(([d, h, a]) => { if (!G.mine.some(m => m.d === d)) res.push([d, 'Play-off semi-final', h, a, null, null]); }); if (x.f && x.w === undefined && x.f.includes(ci)) res.push([wk(42), 'Play-off final', x.f[0], x.f[1], null, null]); }
  return res.sort((a, b) => a[0] - b[0]);
}
const nextFix = () => fixturesOf(G.club).find(f => f[4] === null && f[0] >= G.day);

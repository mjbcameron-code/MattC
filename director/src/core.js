'use strict';
// ---------- constants and helpers shared by the engine and the screens ----------
let G = null; // the whole game state: plain JSON so it can be saved as it is

const POS = ['GK', 'RB', 'CB', 'LB', 'DM', 'CM', 'AM', 'RW', 'LW', 'ST'];
const POSN = ['Goalkeeper', 'Right back', 'Centre back', 'Left back', 'Holding midfielder', 'Central midfielder', 'Attacking midfielder', 'Right winger', 'Left winger', 'Striker'];
const STYLES = {
  possession: { n: 'Possession', w: [4, 5, 9], f: '4-3-3', d: 'passing, technique, composure' },
  press: { n: 'High press', w: [0, 1, 7], f: '4-2-3-1', d: 'pace, stamina, tackling' },
  direct: { n: 'Direct', w: [2, 3, 6], f: '4-4-2', d: 'strength, heading, finishing' },
  counter: { n: 'Counter-attack', w: [0, 6, 8], f: '3-4-3', d: 'pace, finishing, positioning' },
  block: { n: 'Low block', w: [2, 7, 8], f: '3-5-2', d: 'strength, tackling, positioning' },
};
const FORMS = {
  '4-3-3': [0, 1, 2, 2, 3, 4, 5, 5, 7, 8, 9], '4-2-3-1': [0, 1, 2, 2, 3, 4, 5, 6, 7, 8, 9], '4-4-2': [0, 1, 2, 2, 3, 7, 5, 5, 8, 9, 9],
  '3-4-3': [0, 2, 2, 2, 1, 5, 4, 3, 7, 8, 9], '3-5-2': [0, 2, 2, 2, 1, 4, 5, 6, 3, 9, 9],
};
// how well a player of row position copes in column position
const FIT = [
  [1, .2, .2, .2, .2, .2, .2, .2, .2, .2],
  [.2, 1, .86, .9, .84, .8, .72, .86, .78, .6],
  [.2, .86, 1, .86, .88, .74, .55, .5, .5, .55],
  [.2, .9, .86, 1, .84, .8, .72, .78, .86, .6],
  [.2, .82, .9, .82, 1, .95, .82, .68, .68, .58],
  [.2, .78, .76, .78, .95, 1, .93, .8, .8, .68],
  [.2, .65, .5, .65, .8, .93, 1, .92, .92, .88],
  [.2, .78, .45, .7, .66, .8, .92, 1, .95, .88],
  [.2, .7, .45, .78, .66, .8, .92, .95, 1, .88],
  [.2, .5, .5, .5, .5, .62, .87, .87, .87, 1],
];
const ATT_OUT = ['Pace', 'Stamina', 'Strength', 'Heading', 'Passing', 'Technique', 'Finishing', 'Tackling', 'Positioning', 'Composure'];
const ATT_GK = ['Reflexes', 'Handling', 'Command', 'One-on-ones', 'Kicking', 'Distribution', 'Agility', 'Strength', 'Positioning', 'Composure'];
const AOFF = [
  [2, 1, 1, 1, 0, -1, 1, 0, 1, 0], [2, 2, 0, -2, 0, 0, -5, 2, 1, 0], [-1, -1, 3, 3, -1, -2, -6, 3, 3, 1], [2, 2, 0, -2, 0, 0, -5, 2, 1, 0], [-1, 2, 1, 0, 2, 0, -4, 3, 2, 1],
  [0, 2, 0, -2, 2, 1, -2, 1, 1, 1], [1, 0, -2, -3, 2, 3, 1, -4, 1, 1], [3, 1, -2, -3, 1, 3, 1, -4, 0, 0], [3, 1, -2, -3, 1, 3, 1, -4, 0, 0], [1, 0, 1, 1, -2, 1, 4, -6, 2, 1],
];
const OWNERS = {
  benefactor: { n: 'The benefactor', d: 'Rich, emotional and in a hurry. Will fund a push, and will want a scalp if it fails.', pat: .75, money: 1.45, keep: .9 },
  trader: { n: 'The trader', d: 'Runs the club as a talent business. Buy young, develop, sell at the top.', pat: 1.15, money: .9, keep: .75 },
  custodian: { n: 'The custodian', d: 'Local, careful, thinks in decades. Wants academy players and no debts.', pat: 1.3, money: .75, keep: .9 },
  investor: { n: 'The investment group', d: 'A board of spreadsheets. Cost ratio first, sentiment never.', pat: 1, money: 1, keep: .6 },
  showman: { n: 'The showman', d: 'Loves a headline and a big name. Will ring you with ideas.', pat: .85, money: 1.2, keep: .85 },
};
const DEPTS = {
  scouting: { n: 'Recruitment', d: 'More scouts and better first-look knowledge' },
  data: { n: 'Data', d: 'Tighter ability estimates and truer price guidance' },
  medical: { n: 'Medical', d: 'Fewer injuries and quicker returns' },
  training: { n: 'Training ground', d: 'Faster development for everyone under 24' },
  fanz: { n: 'Matchday and fans', d: 'Better bars, food and concourses: fans spend more, stay happier and put up with higher prices' },
  academy: { n: 'Academy', d: 'Better youngsters every summer, a stronger academy reputation and better under-18s' },
};
const ROLES = ['Prospect', 'Rotation', 'Starter', 'Star player'];
const TIER = [null,
  { tv: 104e6, step: 3.1e6, yield: 38, minw: 6000, cap: .85, games: 38, ratio: .56, ops: .3 },
  { tv: 11.5e6, step: .12e6, yield: 21, minw: 1500, cap: .95, games: 46, ratio: .74, ops: .33 },
  { tv: 2.4e6, step: .03e6, yield: 16, minw: 700, cap: .8, games: 46, ratio: .62, ops: .36 },
  { tv: 1.7e6, step: .02e6, yield: 14, minw: 500, cap: .75, games: 46, ratio: .58, ops: .38 },
  { tv: .35e6, step: .01e6, yield: 13, minw: 350, cap: .8, games: 46, ratio: .6, ops: .38 }];

const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const sum = a => a.reduce((s, x) => s + x, 0);
const avg = a => a.length ? sum(a) / a.length : 0;
const by = (f, d = 1) => (a, b) => { const x = f(a), y = f(b); return x < y ? -d : x > y ? d : 0; };
function rnd() { // mulberry32, state kept in the save so a season replays the same way
  let t = G.rng = (G.rng + 0x6D2B79F5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = a => a[Math.floor(rnd() * a.length)];
const chance = p => rnd() < p;
const gauss = (m = 0, s = 1) => m + s * Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(6.283185 * rnd());
function pois(l) { let L = Math.exp(-l), k = 0, p = 1; do { k++; p *= rnd(); } while (p > L && k < 14); return k - 1; }
function hash(a, b) { // fixed 0..1 value for a pair of whole numbers
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 16), 2246822519); return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
}
function wpick(items, w) { let t = 0; const ws = items.map(x => { const v = Math.max(0, w(x)); t += v; return v; }); let r = rnd() * t; for (let i = 0; i < items.length; i++) { r -= ws[i]; if (r <= 0) return items[i]; } return items[items.length - 1]; }

// ---------- dates: day 0 is 1 July of the first season ----------
const DB0 = DB, DAY = 864e5, D0 = () => Date.UTC(G && G.base || 2025, 6, 1); // DB0 is the built-in database, DB the one new games use
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const dayOf = (y, m, d) => Math.round((Date.UTC(y, m - 1, d) - D0()) / DAY);
const dt = day => new Date(D0() + day * DAY);
const fdate = (day, wd) => { const d = dt(day); return (wd ? WD[d.getUTCDay()] + ' ' : '') + d.getUTCDate() + ' ' + MON[d.getUTCMonth()] + (wd === 2 ? '' : ' ' + d.getUTCFullYear()); };
const seasonName = (y = G.season) => y + '/' + String((y + 1) % 100).padStart(2, '0');
const sday = (m, d) => dayOf(m >= 7 ? G.season : G.season + 1, m, d);
const firstSat = y => { let d = dayOf(y, 8, 1); while (dt(d).getUTCDay() !== 6) d++; return d; };
const wk = (w, off = 0) => firstSat(G.season) + 7 * w + off;

function money(v, dp) {
  const s = v < 0 ? '-' : ''; v = Math.abs(v);
  if (v >= 1e9) return s + '£' + (v / 1e9).toFixed(2) + 'bn';
  if (v >= 1e6) return s + '£' + (v / 1e6).toFixed(dp ?? (v >= 1e8 ? 0 : 1)).replace(/\.0$/, '') + 'm';
  if (v >= 1e3) return s + '£' + Math.round(v / 1e3) + 'k';
  return s + '£' + Math.round(v);
}
const wage = v => v >= 1e5 ? '£' + Math.round(v / 1e3) + 'k' : v >= 1e4 ? '£' + (v / 1e3).toFixed(0) + 'k' : v >= 1e3 ? '£' + (v / 1e3).toFixed(1).replace('.0', '') + 'k' : '£' + Math.round(v);
function nice(v) { if (v <= 0) return 0; const m = Math.pow(10, Math.floor(Math.log10(v)) - 1); return Math.round(v / m) * m; }
const ord = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
const sur = p => { const a = p.n.split(' '); return a.length > 1 ? a.slice(1).join(' ') : p.n; };

// ---------- lookups ----------
const P = id => G.players[id], C = i => G.clubs[i];
const me = () => G.clubs[G.club], coach = () => G.coaches[me().coach];
const lg = c => G.leagues[c.lg];
const isEng = c => lg(c).country === 'England';
const age = p => Math.floor((G.day - p.b) / 365.25);
const squad = ci => (G.sq || indexSquads())[ci] || [];
function indexSquads() { const s = G.clubs.map(() => []); for (const p of G.players) if (p.c >= 0 && !p.x) s[p.c].push(p); Object.defineProperty(G, 'sq', { value: s, writable: true, configurable: true, enumerable: false }); return s; }
function moveTo(p, ci) { if (G.kn && p.c === G.club && ci !== G.club) G.kn[p.id] = Math.max(G.kn[p.id] || 0, 88); if (G.sq) { if (p.c >= 0) { const a = G.sq[p.c], i = a.indexOf(p); if (i >= 0) a.splice(i, 1); } if (ci >= 0) G.sq[ci].push(p); } p.c = ci; }
const owned = ci => G.players.filter(p => p.own === ci && !p.x);
const inWindow = (d = G.day) => (d >= sday(7, 1) && d <= G.win[0]) || (d >= sday(1, 1) && d <= G.win[1]);
const windowEnd = () => G.day <= G.win[0] ? G.win[0] : G.day <= G.win[1] ? G.win[1] : -1;

// ---------- player maths ----------
function attrs(p) {
  if (p.at) { const d = (p.ab - p.a0) * .172; return p.at.map((v, i) => clamp(Math.round(v + d - (i === 0 && p.pos && age(p) > 31 ? (age(p) - 31) * .5 : 0)), 1, 20)); } // an imported pack brings its own
  const base = p.ab * .172 + .6, off = AOFF[p.pos];
  return off.map((o, i) => {
    let v = base + o * (.55 + p.ab / 220) + (hash(p.id, i) - .5) * 5.2;
    if (i === 3 && p.pos && p.h) v += (p.h - 183) * .13;
    if (i === 0 && p.pos && age(p) > 30) v -= (age(p) - 30) * .5;
    return clamp(Math.round(v), 1, 20);
  });
}
let SF = {}, SFk = '';
function styleFit(p, st) { // -1 .. 1, remembered for the season because team picking asks constantly
  const k = G.season + ':' + G.club; if (k !== SFk) { SF = {}; SFk = k; } const m = SF[st] ||= []; return m[p.id] ??= styleFit0(p, st);
}
function styleFit0(p, st) {
  if (p.pos === 0) return (hash(p.id, 55) - .5) * .8;
  const w = STYLES[st].w; let s = 0;
  for (const i of w) { s += (hash(p.id, i) - .5) * 2; if (i === 3 && p.h) s += (p.h - 183) * .05; if (i === 0 && age(p) > 30) s -= .15; }
  return clamp(s / 1.7, -1, 1);
}
const trait = (p, i) => p.tr ? p.tr[i] : Math.round(1 + hash(p.id, 100 + i) * 19); // 0 professionalism 1 ambition 2 loyalty 3 adaptability 4 temperament 5 consistency
const raw = ab => Math.pow(10, (ab + 27.2) / 14.7) * .87;
function value(p) {
  const a = age(p), up = a < 26 ? clamp((26 - a) * .065, 0, .58) : 0;
  const dn = a < 28 ? 1 : p.pos === 0 ? 1 + (a - 27) * .16 : [1.1, 1.3, 1.7, 2.3, 3.1, 4.3, 6, 8.5][a - 28] || 12;
  let v = Math.pow(raw(p.ab), 1 - up) * Math.pow(raw(p.pot), up) / dn;
  if (p.pos === 0) v /= 1.9;
  const left = p.ce - (G.day + 182) / 365.25 - (G.base || 2025) + .5; // years to 30 June of the end year, roughly
  v *= p.c < 0 ? .5 : left > 2.6 ? 1.12 : left > 1.6 ? 1 : left > .7 ? .72 : .42;
  return nice(Math.max(v, 1e4) * (G.infl || 1));
}
function mktWage(ab, tier = 2, a = 26) {
  const m = [0, 1.5, 1.05, .95, .95, .9][tier] || 1;
  return Math.max((TIER[tier] || TIER[3]).minw, 2900 * Math.exp(.108 * (ab - 50)) * m * (a < 21 ? .5 : a < 23 ? .75 : 1) * (G.infl || 1));
}
const nwage = w => w > 2e4 ? Math.round(w / 1e3) * 1e3 : w > 2e3 ? Math.round(w / 100) * 100 : Math.round(w / 25) * 25;
const yrsLeft = p => p.ce - G.season - 1;
const lvl = ci => { const a = squad(ci).map(p => p.ab).sort((x, y) => y - x).slice(0, 14); return a.length < 11 ? 30 : avg(a); };

// ---------- what you know, as opposed to what is true ----------
const ours = p => p.own === G.club || p.c === G.club;
function know(p) { // 0-100. Your own players are an open book; everyone else starts vague and gets clearer the more you watch
  if (ours(p)) return 100;
  const c = p.c >= 0 ? C(p.c) : null, d = me().dep;
  let k = 4 + d.scouting * 2 + d.data * 2;
  if (!c) k += 4; else k += (c.lg === me().lg ? 14 : isEng(c) ? 8 : clamp((lg(c).str - 50) * .2, 0, 8)) + clamp((c.rep - 66) * 1.1, 0, 30); k += pfKnow(p, c); // everybody sees the big clubs on television
  return clamp(Math.max(k, G.kn[p.id] || 0), 0, 97);
}
function est(p, what = 'ab') { // [low, high] the department would put in a report
  const k = know(p), pot = what === 'pot', a = age(p);
  if (pot && a >= 27) return est(p, 'ab');
  const half = ours(p) ? pot ? 1 + (5 - me().dep.data) * .3 + (a < 21 ? 2.5 : a < 24 ? 1.2 : 0) : .3 : pot ? 2 + (100 - k) * .21 + (a < 21 ? 2 : 0) : 1 + (100 - k) * .15;
  const mid = p[what] + (hash(p.id, pot ? 71 : 70) - .5) * 1.5 * half;
  let lo = Math.round(mid - half), hi = Math.round(mid + half);
  if (pot) { const e = est(p, 'ab'); lo = Math.max(lo, e[0]); hi = Math.max(hi, e[1]); }
  return [clamp(lo, 1, 99), clamp(hi, 1, 99)];
}
const looks = p => ours(p) ? p.ab : estMid(p); // how good people at your club think he is
const attW = p => { const k = know(p); return k > 88 ? 0 : k > 75 ? 1 : k > 60 ? 2 : k > 45 ? 4 : 9; }; // how far out the attribute reports can be; 9 means nobody has seen enough
const estMid = (p, w) => { const e = est(p, w); return (e[0] + e[1]) / 2; };
const seen = p => know(p) >= 60; // enough to talk about character and injuries

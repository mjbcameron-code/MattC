'use strict';
// ---------- everything you do is noticed: owner, head coach, fans and media ----------
// Any decision, conversation or deal goes through act(). What it already did to a group stands. A group it did not touch moves a little, for a reason.
const OPN = ['trust', 'coach', 'fans', 'media'], opv = k => k === 'coach' ? (coach() ? coach().rel : null) : G[k];
const opSnap = () => ({ v: OPN.map(opv), k: coach() && coach().id, sty: { ...G.career.sty }, cash: G.fin ? G.fin.cash : 0, room: G.room });
let opOn = 0, opNew = null; // opNew: the latest entry, until the screen has shown it
const atLeast = (v, m = .1) => Math.abs(v) < m ? (v < 0 ? -m : m) : v;
function act(label, fn, lean, key) { // lean: what each group makes of it, an object or a function of the result. null means nothing happened
  if (opOn || !G || !G.career.sty) return fn();
  const a = opSnap(), day = G.day, club = G.club; let r; opOn = 1; try { r = fn(); } finally { opOn = 0; }
  if (G.club !== club) return r; const L = typeof lean === 'function' ? lean(r) : lean || {}; if (!L) return r;
  const same = a.k === (coach() && coach().id), b = OPN.map(opv), guess = opGuess(a, b.map((v, i) => i === 1 && !same ? 0 : (v ?? 0) - (a.v[i] ?? 0))); let rep = 0;
  if (key) { const o = (G.opk ||= {})[key]; rep = o && day - o[0] < 14 ? o[1] : 0; G.opk[key] = [day, Math.min(rep + 1, 20)]; }
  const d = OPN.map((k, i) => { if (b[i] === null) return 0; const was = i === 1 && !same ? 0 : b[i] - a.v[i]; if (Math.abs(was) >= .05) return was; const g = L[k] || guess[k], v = g * (g > 0 ? .6 : .85) ** rep; bump({ [k]: v }); let n = opv(k) - b[i]; if (Math.abs(n + was) < .005 && opv(k) > .5 && opv(k) < 99.5) { const e = v < 0 ? -.02 : .02; if (k === 'coach') coach().rel += e; else G[k] += e; if (G.delta) G.delta[k] = (G.delta[k] || 0) + e; n = opv(k) - b[i]; } return n + was; });
  (G.ops ||= []).unshift([day, label, d.map(v => Math.round(v * 100) / 100)]); if (G.ops.length > 120) G.ops.length = 120; opNew = G.ops[0]; checkOwner(); return r;
}
function opGuess(a, moved) { // no view given: judge it by the style it shows, the money it cost, and how everybody else took it
  const s = {}; for (const k in a.sty) s[k] = G.career.sty[k] - a.sty[k]; const l = LIKES[G.owner], cost = clamp((a.cash - (G.fin ? G.fin.cash : a.cash)) / ((G.fin && G.fin.proj || 1) * .004), -1, 1), room = clamp(G.room - a.room, -6, 6), mood = clamp(sum(moved) * .04, -.3, .3), late = LATE ? -.25 : 0;
  const o = { trust: sum(Object.keys(l).map(k => l[k] * s[k])) * .1 - cost * .3 + mood * .4, coach: -s.c * .1 + s.m * .05 + room * .1 + mood * .3, fans: s.m * .05 - s.d * .05 + s.y * .07 + s.s * .04 + mood, media: s.s * .1 - s.d * .05 - s.c * .03 + mood };
  for (const k in o) { const v = o[k] + late; o[k] = clamp(v >= 0 ? Math.max(v * .8, .05) : Math.min(v, -.1), -.8, .8); } // a shrug is worth less than a frown, so a season of sensible answers adds up to about nothing
  return o;
}
const opTxt = v => Math.abs(v) >= .95 ? (v > 0 ? '+' : '−') + Math.round(Math.abs(v)) : Math.abs(v) >= .05 ? (v > 0 ? '+' : '−') + Math.abs(v).toFixed(1) : v > 0 ? 'up a touch' : v < 0 ? 'down a touch' : 'no room to move';

// ---------- small decisions that had no function of their own ----------
function dropDeal(d) { d.stage = 'dead'; d.log.push([G.day, 'You', 'walk away']); if (d.type === 'renew') P(d.pid).mor -= 4; }
function recall(p) { moveTo(p, G.club); p.lw = undefined; }
function setList(p) { p.tl = p.tl ? 0 : 1; if (p.tl && !p.want) p.mor = clamp(p.mor - 8, 0, 100); }
function toWages() { const x = nice(G.fin.bud * .1); G.fin.bud -= x; G.fin.wb += x / 52; }
function setPath(id) { const x = G.ac.pros.find(x => x.id === id); if (x) x.path = x.path ? 0 : 1; }
function setAc(k, v) { G.ac[k] = v; }
function scoutJob(i, j) { G.scouts[i].job = j; }
function talkMode(v) { G.tk.mode = v; }

// what each group makes of the deals you do
const watchIn = (name, label, lean) => { const f = globalThis[name]; globalThis[name] = (...a) => opOn || !G ? f(...a) : act(label(...a), () => f(...a), lean(...a), name); };
{
  const hype = p => clamp((looks(p) - me().lvl) * .08, -.5, .8), byCoach = p => [-.45, .1, .4][coachSays(p)[0]], byOwner = (p, fee, w) => [-.5, -.2, .2][ownerSays(p, fee, w)[0]], star = (p, n = 8) => rankIn(p) < n, seller = () => G.owner === 'trader' || G.owner === 'investor';
  const dp = d => P(d.pid), who = d => sur(dp(d)), fee = o => money(offerCost(o));
  watchIn('bid', (i, o) => `Bid ${fee(o)} for ${sur(P(i))}`, (i, o) => { const p = P(i), low = offerCost(o) < guide(p)[0] * .6; return { trust: byOwner(p, offerCost(o), p.w), coach: byCoach(p), fans: atLeast(hype(p)), media: low ? -.2 : atLeast(hype(p) * .7) }; });
  watchIn('rebid', (d, o) => `New offer for ${who(d)}, ${fee(o)}`, (d, o) => { const up = offerCost(o) > offerCost(d.o); return { trust: up ? -.15 : .15, coach: up === coachSays(dp(d))[0] > 0 ? .15 : -.15, fans: up === hype(dp(d)) > 0 ? .1 : -.1, media: up ? .1 : -.1 }; });
  watchIn('talk', d => `${d.type === 'renew' ? 'Contract' : 'Terms'} talks with ${who(d)}`, (d, o) => { const gen = o.w >= d.dem.w, want = coachSays(dp(d))[0] > 0; return { trust: gen ? -.15 : .15, coach: gen === want ? .1 : -.1, fans: gen ? .1 : -.1, media: gen ? .1 : -.1 }; });
  watchIn('renew', p => `Opened contract talks with ${sur(p)}`, p => d => d && { trust: age(p) > 30 ? -.15 : .1, coach: star(p, 14) ? .3 : -.15, fans: star(p) || p.hg === G.club ? .25 : -.1, media: star(p) ? .1 : -.1 });
  watchIn('openFree', p => `Opened talks with ${sur(p)}`, p => { const c = byCoach(p), h = hype(p); return { trust: .1, coach: c, fans: atLeast(h), media: atLeast(h * .7) }; });
  watchIn('closeDeal', d => `${d.type === 'renew' ? 'New contract for' : 'Signed'} ${who(d)}`, d => { const p = dp(d), h = hype(p), o = d.to || { w: 0 }, x = d.type === 'renew' ? { trust: o.w > p.w * 1.5 ? -.3 : .2, coach: star(p, 14) ? .5 : -.2, fans: star(p, 10) ? .3 : -.1, media: star(p, 5) ? .3 : -.1 } : { trust: byOwner(p, d.type === 'buy' ? offerCost(d.o) : 0, o.w) * 1.5, coach: byCoach(p), fans: atLeast(h * 1.5), media: atLeast(h * 1.5) }; return r => r ? null : x; });
  watchIn('dropDeal', d => `Walked away from ${who(d)}`, d => { const p = dp(d), h = hype(p); return d.type === 'renew' ? { trust: age(p) > 30 ? .15 : -.15, coach: star(p, 14) ? -.4 : .1, fans: star(p) ? -.4 : -.1, media: -.1 } : { trust: offerCost(d.o || { up: 0 }) > (G.fin.bud0 || 1) * .4 ? .3 : .1, coach: -byCoach(p), fans: -atLeast(h), media: -.1 }; });
  watchIn('loanIn', i => `Borrowed ${sur(P(i))}`, i => { const p = P(i), c = byCoach(p), h = hype(p); return r => r ? null : { trust: .2, coach: c, fans: atLeast(h), media: atLeast(h * .7) }; });
  watchIn('loanOut', p => `Sent ${sur(p)} out on loan`, p => ({ trust: .2, coach: star(p, 14) ? -.7 : .15, fans: age(p) < 22 ? .1 : -.15, media: age(p) < 22 ? .1 : -.1 }));
  watchIn('recall', p => `Brought ${sur(p)} back from loan`, p => ({ trust: -.1, coach: p.ab > me().lvl - 4 ? .3 : -.1, fans: p.ab > me().lvl - 2 ? .2 : -.1, media: -.1 }));
  watchIn('bidReply', (b, a, x) => `${{ reject: 'Turned down', counter: `Asked ${C(b.from).s} for ${money(x || 0)}, not`, accept: 'Accepted' }[a]} ${money(b.fee)} for ${sur(P(b.pid))}`, (b, a, x) => { const p = P(b.pid), v = value(p), r = b.fee / v, top = star(p), reg = star(p, 14);
    return a === 'reject' ? { trust: r > 1.25 ? seller() ? -1 : -.5 : r < .9 ? .3 : G.owner === 'benefactor' ? .2 : -.2, coach: reg ? .4 : -.2, fans: top ? .4 : reg ? .1 : -.1, media: r > 1.25 ? -.2 : .1 } : a === 'counter' ? { trust: .2, coach: top ? -.3 : .1, fans: top ? -.3 : .1, media: x > v * 1.6 ? -.2 : .1 } : { trust: r >= 1 ? .4 : -.4, coach: reg ? -.5 : .2, fans: star(p, 11) ? -.4 : .1, media: r > 1.1 ? .3 : -.2 }; });
  watchIn('enquire', i => `Asked about ${sur(P(i))}`, i => { const p = P(i), h = hype(p) * .5; return { trust: .1, coach: byCoach(p) * .5, fans: atLeast(h), media: atLeast(h) }; });
  watchIn('payHold', d => `Paid extra to hurry ${who(d)} through`, d => { const p = dp(d); return r => r ? null : { trust: -.4, coach: byCoach(p), fans: atLeast(hype(p)), media: .1 }; });
  watchIn('renego', d => `Used the scan to renegotiate for ${who(d)}`, d => { const p = dp(d); return () => d.stage === 'dead' ? { trust: -.1, coach: -byCoach(p), fans: -.2, media: -.1 } : { trust: .4, coach: .1, fans: .1, media: -.1 }; });
  watchIn('askLoan', i => `Asked to borrow ${sur(P(i))}`, i => { const p = P(i), c = byCoach(p), h = hype(p) * .4; return r => r ? null : { trust: .1, coach: c * .5, fans: atLeast(h), media: atLeast(h) }; });
  watchIn('loanLess', d => `Haggled over the wages of ${who(d)}`, d => () => d.stage === 'dead' ? { trust: -.1, coach: -.3, fans: -.1, media: -.1 } : { trust: .2, coach: -.1, fans: .1, media: .1 });
  watchIn('offerOut', p => `Offered ${sur(p)} round the clubs`, p => { const s = star(p), x = { trust: seller() ? .3 : s ? -.3 : .1, coach: star(p, 14) ? -.8 : .2, fans: s ? -.8 : -.1, media: s ? -.3 : .1 }; return r => r ? null : x; });
  watchIn('pullSale', b => `Pulled out of selling ${sur(P(b.pid))}`, () => ({ trust: -.5, coach: .3, fans: .3, media: -.3 }));
  watchIn('release', p => `Released ${sur(p)}`, p => ({ trust: -.5, coach: star(p, 14) ? -.5 : .1, fans: star(p, 14) ? -.4 : -.1, media: -.15 }));
  watchIn('setList', p => `${p.tl ? 'Took' : 'Put'} ${sur(p)} ${p.tl ? 'off' : 'on'} the transfer list`, p => p.tl ? { trust: -.15, coach: star(p, 14) ? .2 : -.1, fans: star(p) ? .2 : -.1, media: -.15 } : { trust: seller() ? .2 : star(p) ? -.1 : .1, coach: star(p, 14) ? -.6 : .2, fans: star(p) ? -.5 : .1, media: star(p) ? -.2 : .1 });
  watchIn('sackCoach', () => `Sacked ${kn()}`, () => { const bad = coach().back < 45; return { trust: bad ? .5 : -1, coach: .4, fans: bad ? .5 : -1, media: bad ? .4 : -.8 }; });
  watchIn('hireCoach', i => `Appointed ${G.coaches[i].n}`, i => { const q = G.coaches[i].q - me().lvl; return r => r ? null : { trust: atLeast(q * .1), coach: .4, fans: atLeast(q * .1), media: atLeast(q * .12) }; });
  watchIn('startProject', k => k === 'stand' ? 'Asked for a new stand' : `Asked to improve ${DEPTS[k].n.toLowerCase()}`, k => { const c = G.fin.cash; return r => r ? /Not now/.test(r) ? { trust: -1, coach: .1, fans: .1, media: -.1 } : null : { trust: clamp((G.fin.cash - c) / (c + 1), -.6, -.1), coach: { training: .5, medical: .5, scouting: .2, data: .1 }[k] || -.1, fans: { fanz: .6, stand: .6, academy: .3 }[k] || .1, media: .2 }; });
  watchIn('pxSet', (k, up) => `${up > 0 ? 'Raised' : 'Cut'} the price of a ${PXN[k].toLowerCase()}`, (k, up) => r => r ? { trust: up > 0 ? .25 : -.25, coach: up > 0 ? -.1 : .1, fans: -.3 * up, media: -.2 * up } : null);
  watchIn('callDir', (i, k) => `${{ chat: 'Caught up with', info: 'Swapped notes with', fav: 'Asked a favour of', off: 'Warned off', jab: 'Had a dig at' }[k]} ${R(i).n}`, (i, k) => { const c = G.tk.calls; return () => G.tk.calls === c ? null : { chat: { trust: -.1, coach: .1, fans: -.1, media: .1 }, info: { trust: .1, coach: .2, fans: -.1, media: .1 }, fav: { trust: .2, coach: .1, fans: -.1, media: -.1 }, off: { trust: .2, coach: .2, fans: .2, media: -.2 }, jab: { trust: -.2, coach: -.2, fans: .3, media: .4 } }[k]; });
  watchIn('callAgent', (i, k) => `${{ lunch: 'Lunch with', tip: 'Asked for a tip from', sell: 'Asked for buyers from' }[k] || 'Squeezed the fees of'} ${AGS[i][1]}`, (i, k) => { const c = G.tk.calls; return () => G.tk.calls === c ? null : { lunch: { trust: -.2, coach: .1, fans: -.1, media: .1 }, tip: { trust: .1, coach: .2, fans: .1, media: -.1 }, sell: { trust: .2, coach: -.1, fans: -.1, media: .1 } }[k] || { trust: .4, coach: -.1, fans: .3, media: .2 }; });
  watchIn('applyFor', i => `Applied for the ${C(i).s} job`, () => r => r ? null : { trust: -1, coach: -1, fans: -1.5, media: .4 });
  watchIn('toWages', () => 'Moved transfer money into wages', () => ({ trust: -.1, coach: .3, fans: .1, media: -.1 }));
  watchIn('chase', i => { const x = G.ac.pros.find(x => x.id === i); return x ? `${x.on ? 'Stopped chasing' : 'Went after'} ${x.n} for the academy` : ''; }, i => { const x = G.ac.pros.find(x => x.id === i), on = x && x.on; return r => r || !x || x.done ? null : on ? { trust: .1, coach: .1, fans: -.1, media: -.1 } : { trust: LIKES[G.owner].y > 0 ? .25 : -.1, coach: -.1, fans: .15, media: .1 }; });
  watchIn('setPath', i => { const x = G.ac.pros.find(x => x.id === i); return x ? `${x.path ? 'Took back' : 'Made'} a first-team promise to ${x.n}` : ''; }, i => { const x = G.ac.pros.find(x => x.id === i); return !x ? () => null : x.path ? { trust: -.1, coach: .3, fans: -.2, media: -.15 } : { trust: LIKES[G.owner].y > 0 ? .3 : -.1, coach: -.4, fans: .2, media: .1 }; });
  watchIn('setAc', () => 'Changed how the academy recruits', (k, v) => { const c = acCost(); return () => ({ trust: acCost() > c ? -.25 : .1, coach: k === 'look' ? .1 : -.1, fans: acCost() < c ? -.15 : .1, media: acCost() < c ? -.1 : .1 }); });
  watchIn('scoutJob', (i, j) => { const n = G.scouts[i].n; return !j ? `Stood ${n} down` : j.t === 'p' ? `Sent ${n} to watch ${sur(P(j.pid))}` : j.t === 's' ? `Sent ${n} through the shortlist` : `Sent ${n} to find a ${POSN[j.pos].toLowerCase()}`; }, (i, j) => { if (!j) return { trust: .1, coach: -.15, fans: -.1, media: -.1 }; if (j.t === 's') return { trust: .15, coach: .1, fans: .1, media: -.1 }; if (j.t === 'p') { const p = P(j.pid), h = hype(p) * .3; return { trust: age(p) > 29 && seller() ? -.15 : .1, coach: [-.2, .1, .2][coachSays(p)[0]], fans: atLeast(h), media: atLeast(h) }; } return { trust: j.fee > G.fin.bud ? -.15 : .1, coach: needs().slice(0, 3).some(n => n.s === j.pos) ? .25 : -.15, fans: j.age < 23 ? .1 : -.1, media: j.fee > G.fin.bud * .6 ? .1 : -.1 }; });
  watchIn('talkMode', () => `Changed how often you and ${kn()} talk`, v => { const m = G.tk.mode; return v === m ? () => null : v < m ? { trust: .1, coach: .4, fans: .1, media: .1 } : { trust: -.1, coach: -.4, fans: -.1, media: -.1 }; });
}

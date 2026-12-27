'use strict';
// ---------- transfers take time: enquiry, fee, personal terms, medical, signature ----------
// Nothing in here happens at once, except on deadline day, when everybody answers within the session.
const NEED = { cash: ['wants most of it up front', 'Money today counts for most here. Instalments and add-ons are marked down.'], sellon: ['wants a share of the next sale', 'They think he will be worth more one day. A share of future profit goes a long way.'], total: ['will wait, if the total is right', 'They are in no hurry for the cash. Instalments count nearly in full, and add-ons more than usual.'] };
const needOf = p => { const v = hash(p.id, 33); return v < .33 ? 'cash' : v < .66 ? 'sellon' : 'total'; }, NW = { cash: [.78, .33, .42], sellon: [.88, .42, .9], total: [.96, .6, .48] };
const LIVE = ['enquiry', 'quoted', 'waiting', 'counter', 'hold', 'terms', 'agent', 'medical', 'sign'], YOURS = ['quoted', 'counter', 'terms', 'sign'];
const STAGE = { enquiry: 'Asking the question', quoted: 'They named a price', waiting: 'Waiting for the club', counter: 'They want more', hold: 'They need a replacement first', terms: 'Agree personal terms', agent: 'The agent is thinking', medical: 'Medical', sign: 'Ready to sign', done: 'Done', dead: 'Fell through' };
const lastDay = () => G.day === windowEnd();
const wait = (a, b) => lastDay() ? 0 : inWindow() && windowEnd() - G.day <= 3 ? 1 : ri(a, b); // the last days of a window hurry everybody up
const dsay = (d, who, t) => d.log.push([G.day, who, t]), dmail = (d, t, b) => mail('deal', t, b ?? d.log[d.log.length - 1][2], { pid: d.pid, deal: d.id });
const dealCtx = d => ({ d: d.id, p: d.pid }), dealOf = x => G.deals.find(d => d.id === x.d) || { stage: 'gone', log: [], dem: {}, o: { up: 0 } };

// ---------- buying ----------
function enquire(pid) { // slower than a bid and it can wake up rivals, but you learn the price, what they care about and whether he would come
  const p = P(pid), d = { id: G.msgId++, pid, type: 'buy', from: p.own, o: { up: 0 }, stage: 'enquiry', due: G.day + wait(1, 2), pat: 4 + (hash(pid, 12) > .5 ? 1 : 0), log: [[G.day, 'You', 'ask what it would take']] };
  G.deals.unshift(d); return d;
}
const refuses = p => rankIn(p, p.own) < 2 && !p.tl && C(p.own).rep > me().rep + 14;
const holdsOut = p => !p.tl && rankIn(p, p.own) < 9 && hash(p.id, G.season * 7 + 3) < .3 && windowEnd() - G.day > 5; // he is needed, so they want his replacement in first
function gone(d) { const p = P(d.pid); if (p.own === d.from) return false; d.stage = 'dead'; dsay(d, d.from >= 0 ? C(d.from).s : 'Agent', `He has gone to ${p.own >= 0 ? C(p.own).s : 'another club'}.`); return `${sur(p)} has moved elsewhere`; }
const STEP = {
  enquiry(d) {
    const p = P(d.pid), s = C(d.from).s; if (refuses(p)) { d.stage = 'dead'; dsay(d, s, 'Not for sale. Thank you for asking first.'); return `${s} will not sell ${sur(p)}`; }
    if (interest(p, G.club, fairRole(p)) < 40) { d.stage = 'dead'; dsay(d, 'Agent', 'Save yourself the trouble. ' + whyNot(p)); return `${sur(p)} would not come`; }
    d.nd = needOf(p); d.ask = nice(askFor(p) * (1.05 + rnd() * .09)); d.stage = 'quoted'; if (!d.riv && chance(.16)) rival(p, d);
    dsay(d, s, `We would listen at around ${money(d.ask)}.${holdsOut(p) ? ' We would need somebody in before he goes.' : ''}`); dsay(d, 'Your people', NEED[d.nd][1]); return `${s} name a price for ${sur(p)}`;
  },
  waiting(d) { return d.type === 'loan' ? loanReply(d) : clubReply(d); },
  hold(d) {
    const p = P(d.pid), s = C(d.from).s; if (chance(lastDay() ? .35 : .1)) { d.stage = 'dead'; dsay(d, s, 'We could not find anybody. He is staying.'); return `${s} pull out: ${sur(p)} stays`; }
    d.stage = 'terms'; dsay(d, s, 'We have our man. You can speak to yours.'); return `${s} are ready to let ${sur(p)} go`;
  },
  agent(d) { return agentReply(d); },
  medical(d) { return medicalDay(d); },
};
function dealTick(d, quiet) { // moves a deal on when its day comes. quiet: the screen is open, so no mail
  for (let n = 0; n < 5 && STEP[d.stage] && d.due <= G.day; n++) {
    const g = gone(d); let t = g || STEP[d.stage](d); if (!t) return;
    if (d.stage === 'terms' && !d.dem) {
      if (!openTerms(d)) { if (!quiet) dmail(d, `${sur(P(d.pid))} is not interested`, 'His club said yes. He did not.'); return; }
      if (d.type === 'buy' && !lastDay() && !quiet && chance(.75)) { ask('visit', { ...dealCtx(d), c: careOf(P(d.pid)) }); continue; }
    }
    if (!quiet) dmail(d, t);
  }
}
function pressure(d) { // a rival club does not wait for you, but you hear them coming
  if (!d.riv || !['quoted', 'waiting', 'counter', 'hold', 'terms', 'agent', 'medical', 'sign'].includes(d.stage) || d.type !== 'buy' || !inWindow()) return; const p = P(d.pid), s = C(d.riv).s; if (p.own !== d.from) return;
  if (!d.rw) { if (chance(.12 * (1 + edge(d.riv, BUY) * .06))) { d.rw = G.day; dsay(d, s, 'have put an offer in writing'); dmail(d, `${s} have made their move for ${sur(p)}`, `${dirOf(d.riv) ? dirOf(d.riv).n + ' has' : 'They have'} an offer on the table. You have a couple of days before it gets serious. Improve yours, hurry up, or let them have him.`); } return; }
  if ((G.day - d.rw < 2 && !lastDay()) || !chance((d.stage === 'medical' || d.stage === 'sign' ? .07 : .17) * (1 + edge(d.riv, BUY) * .06))) return;
  stolen(d); dmail(d, `${s} have signed ${sur(p)}`, `You were still talking. ${dirOf(d.riv) ? dirOf(d.riv).n + ' was' : 'They were'} not.`);
}
function stolen(d) { const p = P(d.pid); if (d.stage === 'dead') return; d.stage = 'dead'; if (p.own === d.from && p.jwin !== winKey()) transfer(p, d.riv, d.rf, { y: age(p) > 30 ? 2 : 4, w: nwage(p.w * 1.3) }); dsay(d, C(d.riv).s, 'have signed him'); duel(dirOf(d.riv), 0, `${C(d.riv).s} signed ${p.n} while you were haggling`); }
function payHold(d) { const x = nice(offerCost(d.o) * .07); if (d.o.up + x > G.fin.bud) return 'There is not enough left in the budget.'; d.o = { ...d.o, up: d.o.up + x }; dsay(d, 'You', `offer ${money(x)} more to let him go now`); d.stage = 'terms'; dsay(d, C(d.from).s, 'Go on, then. Talk to him.'); if (!openTerms(d)) return 'He has decided he is not coming.'; return ''; }

// what he cares about: read the hint, make the right pitch
const careOf = p => trait(p, 1) > 13 ? 'win' : age(p) < 23 ? 'path' : trait(p, 2) < 6 ? 'pay' : trait(p, 3) < 8 || age(p) > 30 ? 'home' : styleFit(p, coach() ? coach().style : me().style) > .25 ? 'style' : 'path';
const HINT = { win: 'He asks who else you are signing, and where you think you will finish.', path: 'He has counted the players in his position. He wants to know how many of them you are keeping.', pay: 'He lets his agent talk. When the wage comes up, he looks at his shoes and smiles.', home: 'His partner has come too, and has a list: schools, commute, how long the last signing took to settle.', style: 'He has watched your last five games on his phone, and has questions about where the full backs stand.' };
const PITCH = { win: 'Show him where this club is going', path: 'Show him where he plays, and how often', pay: 'Tell him he will be looked after', home: 'Show the family round, schools first', style: 'Put him in a room with the coach and a tactics board' };

// ---------- personal terms ----------
function agentReply(d) {
  const p = P(d.pid), o = d.to, s = termsScore(p, d.dem, o), say = t => dsay(d, 'Agent', t), renewing = d.type === 'renew';
  if (s >= .995) { say(s > 1.12 ? 'Yes. Quickly, before you change your mind.' : 'We can shake on that.'); if (renewing || d.pre) d.stage = 'sign'; else { d.stage = 'medical'; d.due = G.day + wait(1, 2); } return `${sur(p)} says yes`; }
  d.tp--; if (d.tp <= 0 || s < .55) { d.stage = 'dead'; agBump(agOf(p), s < .55 ? -8 : -3); say(s < .55 ? 'That is an insult. We are leaving.' : 'We have been patient. We are taking another offer.'); (G.snub ||= {})[p.id] = G.day + 60; if (renewing) p.mor -= 8; return `Talks with ${sur(p)} are over`; }
  const gap = (o.role < d.dem.role ? `He wants to hear the words "${ROLES[d.dem.role].toLowerCase()}". ` : '') + (o.w < d.dem.w ? `The wage has to start nearer ${wage(nwage(d.dem.w * (1 + d.tp * .02)))}. ` : '') + (d.dem.rel && !o.rel ? 'He wants a release clause. ' : '') + (o.relg ? 'He does not like the pay cut if you go down. ' : '') + ((o.af ?? 100) < 85 ? 'And my own fee is not a rounding error. ' : '');
  d.stage = 'terms'; say((s > .9 ? 'Nearly there. ' : 'Not close enough. ') + gap); return `${sur(p)}'s agent wants more`;
}

// ---------- medical, and the last-minute call ----------
function medicalDay(d) {
  const p = P(d.pid), hot = d.riv || !lastDay() && d.type === 'buy' && chance(.05 + clamp((p.ab - me().lvl) * .006, 0, .05));
  if (hot && !d.hj && d.type === 'buy' && !lastDay() && (d.riv ? chance(.5) : 1)) {
    if (!d.riv) rival(p, d); if (d.riv) { d.hj = 1; d.due = G.day + 3; ask('hijack', dealCtx(d)); return ''; }
  }
  if (EV.hijack && openAsks().some(m => m.x.ev === 'hijack' && m.x.ctx.d === d.id)) { d.due = G.day + 1; return ''; }
  const r = p.ip > 11 ? .75 : p.ip > 7 ? .35 : .04; d.stage = 'sign'; if (!lastDay() || p.ip > 7) d.med = chance(r) ? p.ip > 11 ? 2 : 1 : 0; G.kn[p.id] = Math.max(G.kn[p.id] || 0, 88);
  dsay(d, 'Club doctor', d.med === 2 ? 'I would not sign him. There is an old injury in there that will come back.' : d.med ? 'Something shows up on the scan. Not today\'s problem. Possibly next winter\'s.' : 'All clear.'); return d.med ? `The doctor has a worry about ${sur(p)}` : `${sur(p)} passes his medical`;
}
function renego(d) { // use the scan to get money off
  const p = P(d.pid); if (d.rn || !d.med) return 'You have already tried that.'; d.rn = 1; const s = d.type === 'buy' ? C(d.from).s : 'Agent', r = rnd() - (d.med - 1) * .15;
  if (r < .5) { if (d.type === 'buy') { const k = 1 - (.08 + d.med * .05 + rnd() * .04); d.o = { ...d.o, up: nice(d.o.up * k), ins: nice((d.o.ins || 0) * k) }; dsay(d, s, `Fine. ${money(offerCost(d.o))}, and nobody mentions the scan.`); } else { d.to.w = nwage(d.to.w * .88); dsay(d, s, `He would rather be fit and paid less than explain it to somebody else. ${wage(d.to.w)}.`); } dBump(dirOf(d.from), -2); return 'They give way'; }
  if (r < .88) { dsay(d, s, 'He has played all season with it. The price is the price.'); return 'They will not move'; }
  d.stage = 'dead'; dsay(d, s, 'If you do not want him, somebody will. We are done.'); dBump(dirOf(d.from), -5); return 'They have walked away';
}

// ---------- loans ----------
function askLoan(pid) { // '' when the question has been put
  const p = P(pid), a = loanAsk(p); if (!a) return `${C(p.own).s} will not lend him out.`; if (a.i < 40) return 'He would rather stay and fight for his place.'; if (squad(G.club).filter(q => q.own !== G.club).length >= 6) return 'You already have six loan players, which is the most you can register.'; if (liveDeal(pid)) return 'Talks are already open.';
  G.deals.unshift({ id: G.msgId++, pid, type: 'loan', from: p.own, o: { up: 0 }, lw: a.lw, stage: 'waiting', due: G.day + wait(1, 2), log: [[G.day, 'You', 'ask to borrow him until the summer']] }); return '';
}
function loanReply(d) { const p = P(d.pid), s = C(d.from).s; if (chance(.1)) { d.stage = 'dead'; dsay(d, s, 'We have had injuries. He is staying.'); return `${s} keep ${sur(p)}`; } d.lw = clamp(d.lw * (.95 + rnd() * .2), .3, 1); d.stage = 'sign'; dsay(d, s, `You can have him if you pay ${pc(d.lw)} of his wages and he plays.`); return `${s} will lend you ${sur(p)}`; }
function loanLess(d) { d.rn = 1; const s = C(d.from).s; if (chance(.45 + (dirOf(d.from) ? (dRel(dirOf(d.from)) - 50) * .006 : 0))) { d.lw = clamp(d.lw * .82, .2, 1); dsay(d, s, `${pc(d.lw)}, then. Look after him.`); return 'They agree to pay more of it'; } if (chance(.2)) { d.stage = 'dead'; dsay(d, s, 'Then somebody else can have him.'); return 'They have changed their mind'; } dsay(d, s, 'No. That is the deal.'); return 'They will not move'; }

// ---------- selling ----------
const bidCost = (amt, so, now, b) => amt * (1 + (so || 0) / 100 * .4) * (now && b.ins ? 1.05 : 1); // what your price feels like to the buyer
function finishSale(b) {
  const p = P(b.pid), c = C(b.from); b.stage = 'done'; dsayb(b, c.s, 'He has signed. The first payment is on its way.'); const r = rankIn(p), book = b.fee; let cut = 0; if (p.so) { cut = Math.max(0, (b.fee - p.so[2]) * p.so[1] / 100); post('Sell-on clauses', -cut); }
  const later = nice(b.fee * (b.ins || 0)); post('Transfer fees received', b.fee - later); if (later) G.fin.dues.push([dayOf(G.season + 1, 7, 5), -later, p.n]);
  const keep = clamp(OWNERS[G.owner].keep + (G.trust - 50) * .003, .3, 1); G.fin.bud += (b.fee - cut) * keep; sellMood(p, r, b.fee); soldTo(p, b.from, b.fee); dBump(dirOf(b.from), 3); agBump(agOf(p), 2); transfer(p, b.from, book, { y: 4, w: nwage(Math.max(p.w * 1.2, mktWage(p.ab, 2))) }); if (b.so) p.mso = [G.club, b.so, b.fee]; G.sold.push([p.id, b.fee, r]);
  settle('sell', p, b.fee); news(`${p.n} sold to ${c.s}`, `${money(b.fee)}${later ? `, ${money(later)} of it next summer` : ''}. ${cut ? money(cut) + ' goes to his old club. ' : ''}${b.so ? `You keep ${b.so}% of any profit they make on him. ` : ''}You keep ${pc(keep)} of what is left for the transfer budget.`); return `Sold for ${money(b.fee)}. ${pc(keep)} goes back into your budget.`;
}
const dsayb = (b, who, t) => b.log.push([G.day, who, t]);
function saleTick(b) { // agreed is not signed: his own terms, a medical, and a buyer with second thoughts
  if (b.stage !== 'talks') return; const p = P(b.pid), s = C(b.from).s, die = (t, m) => { b.stage = 'dead'; dsayb(b, s, t); mail('bid', `${sur(p)} is not going to ${s} after all`, m, { bid: b.id }); };
  if (p.own !== G.club || p.x) { b.stage = 'dead'; return; } if (p.inj - G.day > 45) return die('He is injured. We are out.', `${injT(p)[0].toUpperCase() + injT(p).slice(1)}, and the buyer has gone with it.`);
  if (G.day < b.due) return; if (openAsks().some(m => m.x.ev === 'chip' && m.x.ctx.b === b.id)) { b.due = G.day + 1; return; }
  if (!b.ok) { const v = rnd(); if (v < .03 + p.ip * .004) return die('We are not happy with the medical.', 'The scan found something. He is back in training on Monday, embarrassed, and everybody knows why.'); if (v < .1) { p.mor -= 4; return die('We could not agree a wage with him.', 'The fee was fine. His agent wanted the moon, and they do not have one.'); } if (v < .24 && !lastDay() && !b.chip) { b.chip = 1; b.due = G.day + 3; ask('chip', { b: b.id, p: p.id, x: nice(b.fee * (.84 + rnd() * .06)) }); return; } }
  const t = finishSale(b); mail('bid', `${p.n} joins ${s}`, t, { bid: b.id });
}
function pullSale(b) { const p = P(b.pid), c = C(b.from); b.stage = 'dead'; dsayb(b, 'You', 'pull out'); p.mor = clamp(p.mor - 16, 0, 100); if (trait(p, 1) > 10) p.want = 1; dBump(dirOf(b.from), -6); agBump(agOf(p), -6); bump({ trust: b.fee > value(p) ? -4 : -1, fans: rankIn(p) < 8 ? 4 : 0, coach: rankIn(p) < 12 ? 4 : 0 }); return `The deal is off. ${c.s} are furious and ${sur(p)} has to unpack.`; }
function offerOut(p) { if (!inWindow()) return 'The window is shut.'; if (p.shk === winKey()) return 'You have already hawked him round once this window.'; p.shk = winKey(); p.shp = G.day + wait(2, 4); if (!p.tl) p.mor = clamp(p.mor - 5, 0, 100); return ''; }
function shopDay() {
  for (const p of squad(G.club)) if (p.shp && p.shp <= G.day) { p.shp = 0; if (p.own !== G.club || !inWindow()) continue; const l = G.clubs.filter(c => c.id !== G.club && c.bud > value(p) * .7 && c.lvl > p.ab - 8 && c.lvl < p.ab + 6 && interest(p, c.id, 2) > 40).sort(() => rnd() - .5).slice(0, 4); let b; for (const c of l) if (b = incoming(p, c, .94)) break; if (!b) mail('bid', `No takers for ${sur(p)}`, `You rang round. ${l.length ? 'Two said they would think about it, which means no.' : 'Nobody at his level has the money or the need.'} Try a lower price, or a loan.`, { pid: p.id }); }
}
function payClauses(moved) { // wages that go up or down with the club
  if (!moved) return; const l = squad(G.club).filter(p => p.own === G.club && (moved > 0 ? p.pro : p.relg)); for (const p of l) { p.w = nwage(p.w * (moved > 0 ? 1.2 : .65)); } if (l.length) mail('money', moved > 0 ? 'Promotion pay rises' : 'Relegation pay cuts', `${l.length > 3 ? `${l.length} contracts` : l.map(p => p.n).join(' and ')} ${moved > 0 ? 'go up 20%, as you agreed.' : 'drop 35%, as you agreed. That clause was worth the argument.'}`);
}

// ---------- questions that come out of a deal ----------
EV.visit = { exp: 3, d: 2, t: x => { const p = P(x.p), s = p.own >= 0 ? C(p.own).s : 'His club'; return [`${p.n} comes to look round`, `${s} have accepted. He has an hour, and then the agent sends you numbers.\n\n${HINT[x.c]}\n\nWhat do you lead with?`]; },
  o: x => { const p = P(x.p), d = dealOf(x), ks = Object.keys(PITCH), i = ks.indexOf(x.c), l = [x.c, ks[(i + 1 + p.id % 2) % 5], ks[(i + 3) % 5]].sort((a, b) => ks.indexOf(a) - ks.indexOf(b)); return l.map(k => [PITCH[k], () => { if (LATE || !LIVE.includes(d.stage) || !d.dem) { return 'He looked round on his own, and found the vending machine.'; } if (k === x.c) { d.dem.w = nwage(d.dem.w * (k === 'pay' ? .97 : .93)); d.tp = (d.tp || 3) + 1; agBump(agOf(p), 2); dsay(d, p.n, 'liked what he heard'); return pick(['He stops checking his phone. That usually means yes.', 'He asks what number is free.', 'His agent looks annoyed. Good: it will cost less.']); } d.dem.w = nwage(d.dem.w * 1.04); dsay(d, p.n, 'was polite about it'); return pick(['He nods in the right places. It was not what he came to hear.', 'A nice tour. You could have been any club.', 'He thanks you and asks where the toilet is.']); }]); } };
EV.hijack = { exp: 3, d: 2, t: x => { const p = P(x.p), d = dealOf(x), s = d.riv >= 0 ? C(d.riv).s : 'A rival club'; return [`${s} are trying to take ${sur(p)} off you`, `He is halfway through your medical and his phone will not stop. ${d.riv >= 0 && dirOf(d.riv) ? dirOf(d.riv).n + ' has' : 'They have'} matched the fee and offered him more.`]; },
  o: x => { const p = P(x.p), d = dealOf(x), dr = d.riv >= 0 ? dirOf(d.riv) : null, live = () => d.stage === 'medical', win = t => { d.riv = undefined; d.rw = 0; d.due = G.day + 1; duel(dr, 1, `You held on to ${p.n} at the medical`); dsay(d, p.n, 'is staying put'); return t; }, up = d.to ? nwage(d.to.w * 1.12) : 0; return [[`Match it: ${wage(up)} a week`, () => { if (!live()) return 'Too late. It is already settled.'; if (up > wageRoom() + 1) { stolen(d); return 'You do not have the wage room, and the agent knew it before you did. He is gone.'; } d.to.w = up; return win('He puts the phone away. It cost you, and it will cost you every week.'); }], ['Look him in the eye and remind him why he chose you', () => { if (!live()) return 'Too late. It is already settled.'; if (!LATE && chance(clamp(.3 + interest(p) / 260 + (agRel(p) - 50) * .004 + trait(p, 2) * .008, .2, .85))) return win('"I gave you my word." Not many of those left.'); stolen(d); return 'He listens. He is sorry. He is in a taxi.'; }], ['Let him go. There are other players', () => { if (!live()) return 'It is already settled.'; stolen(d); return LATE ? 'Nobody rang him back, so he went.' : 'You keep your money and your dignity. The coach has views on both.'; }]]; } };
EV.chip = { exp: 3, d: 1, t: x => { const b = G.bids.find(b => b.id === x.b), s = b ? C(b.from).s : 'The buyers'; return [`${s} want to pay less for ${sur(P(x.p))}`, `The medical is done, his house is on the market, and now they say ${money(x.x)}. You agreed ${money(b ? b.fee : x.x)}.`]; },
  o: x => { const b = G.bids.find(b => b.id === x.b) || { stage: 'gone', log: [] }, p = P(x.p), on = () => b.stage === 'talks' && p.own === G.club; return [[`Take ${money(x.x)} and be done with it`, () => { if (!on()) return 'It has already fallen through.'; b.fee = x.x; b.ok = 1; dirOf(b.from) && duel(dirOf(b.from), 0, `Knocked your price down for ${p.n}`); return finishSale(b); }], ['The price is the price', () => { if (!on()) return 'It has already fallen through.'; if (LATE || chance(.4)) { b.stage = 'dead'; dsayb(b, C(b.from).s, 'walk away'); p.mor = clamp(p.mor - 8, 0, 100); return 'They walk. He comes back with his boots in a carrier bag.'; } b.ok = 1; dsayb(b, C(b.from).s, 'pay in full'); b.due = G.day + 1; dirOf(b.from) && duel(dirOf(b.from), 1, `Tried to knock you down over ${p.n}, and paid in full`); return 'A long silence, then a short email. Full price.'; }], ['Call it off. Nobody does this to us', () => { if (!on()) return 'It has already fallen through.'; pullSale(b); return 'Your fans hear about it by lunchtime, and like it. The player does not.'; }]]; } };

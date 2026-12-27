'use strict';
// ---------- prices, talks, bids ----------
const rankIn = (p, ci = p.c) => squad(ci).reduce((n, q) => n + (q.ab > p.ab ? 1 : 0), 0);
const leaguePremium = c => lg(c).id === 'E1' ? 1.18 : lg(c).id === 'E2' ? 1.05 : 1;
function askFor(p, to = G.club) { // what it really takes. Never shown to the player directly.
  if (p.c < 0) return 0; const c = C(p.own), r = rankIn(p, p.own);
  let k = r < 3 ? 1.55 : r < 11 ? 1.28 : r < 17 ? 1.08 : .92;
  if (p.tl) k *= .82; if (p.mor < 40) k *= .88; if (c.rep > C(to).rep + 6) k *= 1.08; if (p.jy === G.season) k *= 1.3;
  if (c.lg === C(to).lg) k *= 1.08;
  if (to === G.club) k *= relAsk(p); k *= leaguePremium(C(to)) * (.9 + hash(p.id, G.season * 31 + (G.day > sday(12, 1) ? 1 : 0)) * .34);
  k *= 1 + edge(p.own, SELL) * .015; if (G.day === windowEnd()) k *= hash(p.id, 77) < .45 ? .86 : 1.2;
  return nice(value(p) * k);
}
function guide(p) { // the price range your people would quote you, built on how good they think he is
  if (ours(p)) return [nice(value(p) * .9), nice(value(p) * 1.15)];
  const u = 1 - know(p) / 100, sp = 1.06 + (6 - me().dep.data) * .02 + u * .75, q = Object.assign({}, p, { ab: p.ab + (looks(p) - p.ab) * .6, pot: p.pot + (estMid(p, 'pot') - p.pot) * .6 });
  const mid = value(q) * (rankIn(p, p.own) < 11 ? 1.35 : 1.02) * (p.tl ? .8 : 1) * leaguePremium(me());
  return [nice(mid / sp), nice(mid * sp)];
}
const worth = (o, p) => { const n = NW[needOf(p)]; return o.up + (o.ins || 0) * n[0] + (o.add || 0) * n[1] + (o.so || 0) / 100 * value(p) * n[2]; }; // each club counts the same offer its own way
const offerCost = o => o.up + (o.ins || 0);
// Where a player belongs: the reputation of a club whose first team is as good as he is. The young carry some of their promise, and older players come down a little.
const standing = p => { const a = age(p), ab = p.ab + (a < 23 ? (p.pot - p.ab) * .3 : 0); return clamp(41 + (ab - 45) * 1.2, 10, 100) - (a > 31 ? Math.min(9, (a - 31) * 1.5) : 0); };
const HOME = ['England', 'Scotland', 'Wales', 'Northern Ireland', 'Republic of Ireland', 'Ireland'];
const clubPull = c => c.rep + (G.euro.some(e => e.tab[c.id]) ? 2 : 0);
function gapTo(p, ci = G.club, loan = 0) { // [club against the player, club against his current club, how much a step down bothers him]
  const r = clubPull(C(ci)), free = p.c < 0, on = free ? 0 : C(p.own).rep;
  return [r - standing(p) + (loan ? 8 : 0) + (free ? Math.min(12, (G.day - (p.fa ?? G.day)) / 20) : 0), free ? 0 : r - on, free ? 0 : clamp((.7 + trait(p, 1) * .03) * (rankIn(p) > 14 ? .5 : 1) * (p.tl ? .7 : 1) * (p.mor < 45 ? .6 : 1) * (yrsLeft(p) < 1 ? .8 : 1) * (age(p) > 32 ? .8 : 1) * (loan ? .3 : 1), .25, 1.3)];
}
function interest(p, ci = G.club, role = 2, loan = 0) { // 0-100: how keen he is. Under 40 he will not even talk
  const c = C(ci), [up, step, minds] = gapTo(p, ci, loan), free = p.c < 0;
  let s = 56 + [-8, -3, 3, 6][role] + (up > 0 ? Math.min(up * 1.1, 18) : up * 3) + (step > 0 ? Math.min(step, 16) : step * 1.8 * minds), x = 0;
  if (free) x += 7; else { x -= (trait(p, 2) - 10) * .5; if (rankIn(p) > 14) x += 5; if (p.mor < 45) x += 8; if (yrsLeft(p) < 1) x += 3; if (p.tl) x += 4; }
  if (isEng(c) && (free ? !HOME.includes(G.nat[p.nat]) : !isEng(C(p.c)))) x += (free ? [0, 0, -5, -12, -12, -14] : [0, 6, -1, -9, -9, -12])[lg(c).tier] - (10 - trait(p, 3)) * .3; if (age(p) < 21) x += (c.dep.academy - 3) * 2;
  if (ci === G.club) x += clamp(relInt(p) + clamp((G.career.rep - c.rep) * .2, -5, 5) + styleFit(p, coach() ? coach().style : c.style) * 3 - (G.leak && G.leak[p.id] ? 6 : 0), -12, 12);
  s += clamp(x, -16, 16); if (up < 0) s = Math.min(s, 74 + up * 3.6); // charm only goes so far
  return clamp(Math.round(s), 0, 100);
}
function whyNot(p, loan = 0) { // the main thing on his mind, in words
  const [up, step, minds] = gapTo(p, G.club, loan), at = p.c >= 0 ? C(p.own).s : '';
  if (up < -7) return 'He belongs at a bigger club than this, and he knows it.'; if (step * minds < -9) return `Leaving ${at} for here would be a big step down.`;
  if (up < -3) return 'He thinks he can do a little better than this.'; if (step < -5 && minds < .6) return `It is a step down from ${at}, but he is not settled there.`; if (step < -4) return `It would be a step down from ${at}.`;
  if (up > 8 || step > 8) return 'This would be the biggest club he could hope for.'; if (step > 3) return `It is a step up from ${at}.`; return p.c < 0 ? 'He needs a club, and this is about his level.' : 'This is about his level, so it comes down to the deal.';
}
function fairRole(p, ci = G.club) { const r = squad(ci).filter(q => q !== p && q.ab > p.ab).length; return age(p) < 20 && r > 13 ? 0 : r < 3 ? 3 : r < 12 ? 2 : r < 20 ? 1 : 0; }
function demand(p, renew) {
  const c = me(), t = lg(c).tier, i = renew ? 45 + p.mor * .4 + (trait(p, 2) - 10) : interest(p, G.club, fairRole(p)), role = fairRole(p);
  let w = mktWage(p.ab, t, age(p)) * (1.42 - i / 190) * (.93 + hash(p.id, G.season + 5) * .2);
  w = Math.max(w, p.w * (renew ? 1.02 : p.c < 0 ? .75 : p.ab > c.lvl + 6 ? .95 : 1.05)); if (age(p) > 32) w *= .92; w *= relWage(p);
  const y = age(p) > 32 ? 1 : age(p) > 30 ? 2 : age(p) > 28 ? 3 : 4;
  return { w: nwage(w), y, role: Math.min(3, role + (trait(p, 1) > 15 && role > 0 ? 1 : 0)), fee: nice(w * 52 * (p.c < 0 && !renew ? .4 : .12) * (.6 + hash(p.id, 91)) * (G.agc && G.agc['x' + agOf(p)] > G.day ? .7 : 1)), rel: trait(p, 1) > 12 && p.ab > c.lvl - 2 ? 1 : 0, i };
}
function termsScore(p, d, o) { // 1 or more means he signs
  let s = Math.pow(o.w / d.w, 1.15); s += (o.role - d.role) * .07; const pref = age(p) > 29 ? .05 : .02; s += (o.y - d.y) * pref;
  if (d.rel) s += o.rel ? (o.rel < value(p) * 2.2 ? .05 : .01) : -.04; else if (o.rel) s += .03;
  s += clamp((o.bonus || 0) / (d.w * 52) * .55, 0, .18); s += clamp(((o.af ?? 100) - 100) / 100 * .13, -.08, .06); if (o.relg) s -= expPos(G.club) > lg(me()).clubs.length * .6 ? .06 : .035; if (o.pro) s += expPos(G.club) < lg(me()).clubs.length * .5 ? .04 : .02; return s;
}

// ---------- buying ----------
const liveDeal = pid => G.deals.find(d => d.pid === pid && d.stage !== 'dead' && d.stage !== 'done');
const wageRoom = () => G.fin.wb - wages(G.club);
function blocked(p, type) { // the reason you cannot even ask, or ''
  if (p.own === G.club) return 'He is already yours.'; if (liveDeal(p.id)) return 'Talks are already open.';
  if (type !== 'free' && !inWindow()) return 'The window is shut.'; if (p.own !== p.c) return `He is on loan at ${C(p.c).s}. Come back in the summer.`;
  if (p.jwin === winKey()) return 'He has only just moved.'; if (type === 'buy' && chIs('nofee')) return 'Your challenge: no transfer fees.'; if (G.embargo && type === 'buy') return 'You are under a transfer embargo: loans and free agents only.';
  if (squad(G.club).filter(p => !inRes(p)).length >= 34) return 'The squad list is full. Move someone on first.'; if ((G.snub || {})[p.id] > G.day) return 'They have stopped taking your calls for now.'; return '';
}
const winKey = () => G.season * 2 + (G.day > sday(12, 1) ? 1 : 0);
function bid(pid, o) {
  const p = P(pid), d = { id: G.msgId++, pid, type: 'buy', from: p.own, o, stage: 'waiting', due: G.day + wait(1, 3), pat: 3 + (hash(pid, 12) > .5 ? 1 : 0), log: [[G.day, 'You', bidText(o)]] };
  G.deals.unshift(d); if (know(p) > 60 && chance(.12)) rival(p, d); return d;
}
const bidText = o => [money(o.up) + ' up front', o.ins && money(o.ins) + ' over two years', o.add && money(o.add) + ' in add-ons', o.so && o.so + '% of any profit'].filter(Boolean).join(', ');
function rebid(d, o) { d.o = o; d.stage = 'waiting'; d.due = G.day + wait(1, 2); d.log.push([G.day, 'You', bidText(o)]); }
function rival(p, d) { const r = G.clubs.filter(c => c.id !== G.club && c.id !== p.own && Math.abs(c.lvl - p.ab) < 6 && c.bud > value(p)); if (r.length) { d.riv = pick(r).id; d.rf = nice(askFor(p) * (.95 + rnd() * .15)); d.log.push([G.day, C(d.riv).s, dirOf(d.riv) ? `have also made an approach, led by ${dirOf(d.riv).n}` : 'have also made an approach']); } }
function clubReply(d) {
  const p = P(d.pid), ask = Math.max(askFor(p), d.riv && d.rf ? d.rf * .96 : 0), w = worth(d.o, p), s = C(d.from).s; d.due = 0;
  const say = t => d.log.push([G.day, s, t]);
  if (p.own !== d.from) { d.stage = 'dead'; say(`He has gone to ${p.own >= 0 ? C(p.own).s : 'another club'}.`); return `${sur(p)} has moved elsewhere`; }
  if (p.rc && offerCost(d.o) >= p.rc) { d.stage = 'terms'; say('Release clause met. We cannot stop you talking to him.'); return 'Release clause met'; }
  if (refuses(p) && w < ask * 1.5) { d.stage = 'dead'; say('Not for sale. Not to you, not this window.'); return `${s} refuse to sell ${sur(p)}`; }
  if (w >= ask * .985 && holdsOut(p)) { d.stage = 'hold'; d.due = G.day + Math.min(ri(3, 7), windowEnd() - G.day); say('Agreed, but not yet. We need somebody in before he goes.'); return `${s} accept, with a catch`; }
  if (w >= ask * .985) { d.stage = 'terms'; say('Accepted. You may speak to the player.'); return `${s} accept your bid for ${sur(p)}`; }
  d.pat--; const r = w / ask;
  if (r < .45) d.pat--; if (d.pat <= 0 || r < .25) { d.stage = 'dead'; (G.snub ||= {})[p.id] = G.day + 45; dBump(dirOf(p.own), r < .25 ? -7 : -2); say(r < .25 ? 'We will not dignify that with a number.' : 'We are done here. Do not call again.'); return `${s} end talks over ${sur(p)}`; }
  d.stage = 'counter'; const c = nice(ask * (1 + d.pat * .035)); d.ask = c;
  d.nd = needOf(p);
  say(r > .9 ? `Close. ${money(c)} all in and it is done.` : r > .72 ? `Not enough. We would want nearer ${money(c)}.` : `A long way off. Our number starts at ${money(c)}.` + ` The club ${NEED[d.nd][0]}.`);
  return `${s} want more for ${sur(p)}`;
}
function openTerms(d) { const p = P(d.pid); d.dem = demand(p); if (d.dem.i < 40) { d.stage = 'dead'; d.log.push([G.day, 'Agent', 'With respect, no. ' + whyNot(p)]); (G.snub ||= {})[p.id] = G.day + 60; return false; } d.tp = agRel(p) > 65 ? 4 : agRel(p) < 30 ? 2 : 3; return true; }
function talk(d, o) { // put an offer to the agent, who goes away and thinks
  d.to = o; d.stage = 'agent'; d.due = G.day + wait(1, 2);
  d.log.push([G.day, 'You', `${wage(o.w)} a week, ${o.y} year${o.y > 1 ? 's' : ''}, ${ROLES[o.role].toLowerCase()}${o.rel ? ', ' + money(o.rel) + ' release clause' : ''}${o.bonus ? ', ' + money(o.bonus) + ' signing bonus' : ''}${o.pro ? ', a rise if we go up' : ''}${o.relg ? ', a cut if we go down' : ''}`]);
}
function ownerSays(p, fee, w) { // 0 veto, 1 grumble, 2 happy
  const a = G.owner, ag = age(p), b = G.fin.bud0 || 1, top = Math.max(...squad(G.club).map(q => q.w), 1);
  if (a === 'trader' && ag >= 28 && fee > b * .12) return [0, `"He is ${ag}. Who do we sell him to?"`]; if (a === 'custodian' && w > top * 1.35) return [0, '"That wage changes the whole dressing room. I will not sign it."'];
  if (a === 'investor' && costRatio(w, fee / 4) > TIER[lg(me()).tier].cap - .02) return [0, '"Our cost ratio cannot take it. The model says no."']; if (a === 'benefactor' && fee > b * .15 && looks(p) < me().lvl - 1) return [1, '"That is a lot of money for a squad player."'];
  if (a === 'showman' && looks(p) < me().lvl - 3 && fee > b * .1) return [1, '"Never heard of him. Will he sell a shirt?"']; if (fee > b * .75 && a !== 'benefactor') return [1, '"One player, that much of the budget? On your head be it."'];
  return [2, a === 'showman' && looks(p) > me().lvl + 2 ? '"Now that is a signing. Get me in the photo."' : '"Your department, your call."'];
}
function coachSays(p) {
  const k = coach(); if (!k) return [1, 'No head coach in place.']; const f = styleFit(p, k.style), slots = FORMS[k.form], best = squad(G.club).filter(q => q.pos === p.pos && q !== p).sort((a, b) => b.ab - a.ab), v = looks(p), need = !best[0] || v > best[0].ab || best.length < 2;
  const e = v + f * 4 + gauss0(p.id, 44, 3) - (age(p) < 21 ? (12 - k.youth) * .5 : 0); if (slots.every(s => posFit(p, s) < .85)) return [0, `"There is no place for a ${POSN[p.pos].toLowerCase()} in my ${k.form}."`];
  if (!ours(p) && know(p) < 36) return [1, '"I have not seen enough of him to say. Get him watched first."'];
  if (e > me().lvl + 1 && need) return [2, '"Yes. Get him and I will play him."']; if (f < -.35) return [0, `"Good player, wrong player. He does not suit ${STYLES[k.style].n.toLowerCase()} football."`];
  return e > me().lvl - 4 ? [1, '"Useful. I would not say no."'] : [0, '"He is not good enough for what we are trying to do."'];
}
const gauss0 = (a, b, s) => (hash(a, b) + hash(a, b + 1) - 1) * 1.6 * s;
function sign(d, force) { // final step: checks, then paper
  const p = P(d.pid), o = d.to, fee = d.type === 'buy' ? offerCost(d.o) : 0, k = coachSays(p), ow = ownerSays(p, fee, o.w), agent = d.dem ? nice(d.dem.fee * (o.af ?? 100) / 100) : 0;
  if (d.type === 'buy' && d.o.up + agent + (o.bonus || 0) > G.fin.bud) return 'The up-front cost is more than your transfer budget.';
  if (d.type === 'free' && agent + (o.bonus || 0) > G.fin.bud) return 'The signing costs are more than your transfer budget.';
  if (d.type !== 'renew' && o.w > wageRoom() + 1) return 'That wage breaks your wage budget.'; if (d.type === 'renew' && o.w - p.w > wageRoom() + 1) return 'That raise breaks your wage budget.';
  if (d.type === 'buy' && !inWindow()) { d.stage = 'dead'; return 'The window has shut.'; }
  if (d.type !== 'renew' && ow[0] === 0 && !force) return 'veto';
  if (d.type === 'renew') { G.fin.bud -= agent + (o.bonus || 0); post('Agents and bonuses', -agent - (o.bonus || 0)); p.w = o.w; p.ce = G.season + 1 + o.y; p.byr = Math.min(5, o.y); p.rc = o.rel || 0; p.relg = o.relg ? 1 : undefined; p.pro = o.pro ? 1 : undefined; p.prole = o.role; p.mor = clamp(p.mor + 12, 0, 100); p.want = 0; d.stage = 'done'; agBump(agOf(p), 4); news(`${p.n} signs on until ${p.ce}`, `${sur(p)} has agreed ${wage(o.w)} a week.`); if (rankIn(p) < 4) bump({ fans: 3, room: 1 }); return ''; }
  if (ow[0] === 0) bump({ trust: -6 }); if (ow[0] === 1) bump({ trust: -1 });
  const from = p.own;
  if (d.type === 'buy') { G.fin.bud -= d.o.up; post('Transfer fees paid', -d.o.up); if (d.o.ins) { G.fin.dues.push([dayOf(G.season + 1, 7, 5), d.o.ins / 2, p.n], [dayOf(G.season + 2, 7, 5), d.o.ins / 2, p.n]); } if (d.o.add) p.adds = [d.o.add, from]; if (d.o.so) p.so = [from, d.o.so, fee]; G.spent += fee; }
  G.fin.bud -= agent + (o.bonus || 0); post('Agents and bonuses', -agent - (o.bonus || 0));
  agBump(agOf(p), 6 + ((o.af ?? 100) - 100) * .1); dBump(dirOf(from), 4); sty({ m: fee > (G.fin.bud0 || 1) * .4 ? 3 : 0, y: age(p) < 22 ? 2.5 : age(p) > 28 ? -2.5 : 0 }); signedOver(p, d); transfer(p, G.club, fee, { y: o.y, w: o.w }); p.rc = o.rel || 0; p.relg = o.relg ? 1 : undefined; p.pro = o.pro ? 1 : undefined; p.prole = o.role; p.mor = 74; p.want = 0;
  p.cv = [-5, 0, 2][k[0]]; p.ck = k[0]; p.settle = clamp(Math.round((14 - trait(p, 3)) * (isEng(C(from >= 0 ? from : G.club)) ? .4 : 1.2)), 0, 14) * 7 + G.day; d.stage = 'done'; bump({ coach: [-9, 1, 7][k[0]], fans: p.ab > me().lvl + 3 ? 5 : p.ab > me().lvl ? 2 : 0 });
  const topw = squad(G.club).filter(q => q !== p).map(q => q.w).sort((a, b) => b - a); if (o.w > topw[0] * 1.3 && topw[0] > 1000) { for (const q of squad(G.club)) if (rankIn(q) < 8 && q !== p) { q.mor -= 7; } mail('room', 'The wage packet has been noticed', `${sur(p)} is now the best-paid player at the club by a distance. Your senior players know, their agents know, and they will all be in touch.`); }
  if (G.day === windowEnd()) mark('dl'); G.sgn.push([p.id, fee, age(p), p.ab > me().lvl + 1.5 ? 1 : 0]); { const u = squad(G.club).filter(q => q !== p && q.pos === p.pos && own_(q) && q.ab > me().lvl - 5 && q.ab < p.ab + 2).sort((a, b) => b.ab - a.ab)[0]; if (u && p.ab > me().lvl - 2) (G.pq ||= []).unshift([u.id, p.id, G.day]), G.pq.length = Math.min(G.pq.length, 4); } settle('sign', p); return '';
}
function transfer(p, to, fee, o = {}) {
  const from = p.own, book = p.bk, ms = p.mso; if (ms && from !== G.club) { if (ms[0] === G.club && fee > ms[2]) { const x = nice((fee - ms[2]) * ms[1] / 100); post('Sell-on clauses', x); G.fin.bud += x * .6; mail('money', `${sur(p)} has been sold on`, `${money(fee)}, so your ${ms[1]}% share of the profit is ${money(x)}. You did not have to do anything.`, { pid: p.id }); } p.mso = undefined; }
  if (from === G.club && to !== G.club) { G.fin.profit += fee - book; G.career.profit += fee - book; saleDone(p, fee); }
  if (to === G.club) { p.paid = fee; p.fre = fee === 0 ? 1 : 0; }
  if (from >= 0 && from !== G.club) { C(from).bud += fee * .75; } if (to !== G.club && to >= 0) C(to).bud = Math.max(0, C(to).bud - fee);
  p.own = to; p.lw = undefined; moveTo(p, to); p.bk = fee; p.byr = clamp(o.y || 4, 1, 5); p.ce = G.season + 1 + (o.y || 4); p.w = o.w || p.w; p.tl = 0; p.jy = G.season; p.jwin = winKey(); p.mor = 70; p.role = -1; p.cv = 0; p.rc = 0; p.fa = undefined; p.pro = p.relg = undefined; if (to !== G.club) { p.so = p.adds = undefined; }
  if (fee >= 0) { G.transfers.push([G.day, p.id, from, to, fee]); if (G.transfers.length > 1500) G.transfers.splice(0, 400); }
  if (from === G.club) for (const d of G.deals) if (d.pid === p.id && d.stage !== 'done') d.stage = 'dead';
  if (fee > 4e7 * G.infl || (to >= 0 && from >= 0 && fee > 5e5 && (C(to).lg === me().lg || C(from).lg === me().lg) && fee > value(p) * .5 && p.ab > me().lvl)) if (from !== G.club && to !== G.club) news(`${p.n} joins ${C(to).s}`, `${from >= 0 ? C(from).s : 'Out of contract'} to ${C(to).s} for ${money(fee)}.`);
}

// ---------- loans ----------
function loanAsk(p) { // will the parent club lend him to you, and on what split
  if (age(p) > 24 && !p.tl) return null; const r = rankIn(p, p.own); if (r < 14 && !p.tl) return null; if (C(p.own).rep < me().rep - 4) return null; return { lw: clamp(.35 + (p.ab - me().lvl) * .05 + hash(p.id, G.season) * .3, .3, 1), i: interest(p, G.club, fairRole(p), 1) };
}
function loanIn(pid, lw) {
  const p = P(pid), a = loanAsk(p); if (a && lw) a.lw = lw; if (!a) return `${C(p.own).s} will not lend him out.`; if (a.i < 40) return 'He would rather stay and fight for his place.'; if (squad(G.club).filter(q => q.own !== G.club).length >= 6) return 'You already have six loan players, which is the most you can register.';
  if (p.w * a.lw > wageRoom()) return 'Your share of his wage breaks the wage budget.'; const k = coachSays(p); p.lw = a.lw; moveTo(p, G.club); p.prole = fairRole(p); p.mor = 72; p.cv = [-4, 0, 2][k[0]]; p.ck = k[0]; bump({ coach: [-4, 1, 5][k[0]] }); news(`${p.n} arrives on loan`, `${sur(p)} joins from ${C(p.own).s} until the end of the season. You pay ${Math.round(a.lw * 100)}% of his wage.`); settle('sign', p); G.transfers.push([G.day, p.id, p.own, G.club, -1]); return '';
}
function loanOut(p, ci) { p.lw = .7; p.role = -1; moveTo(p, ci); p.mt = 0; news(`${p.n} goes out on loan`, `${sur(p)} joins ${C(ci).s} until the end of the season. They pay 70% of his wage.`); G.transfers.push([G.day, p.id, G.club, ci, -1]); }
function loanTakers(p) { return G.clubs.filter(c => isEng(c) && c.id !== G.club && c.lvl < p.ab + 4 && c.lvl > p.ab - 5 && c.rep < me().rep && squad(c.id).length < 30).sort((a, b) => hash(p.id, a.id + G.season) - hash(p.id, b.id + G.season)).slice(0, 4); }

// ---------- selling ----------
function incoming(p, c, k = 1) {
  if (['BRA1', 'ARG1', 'JAP1', 'RSK1', 'MEXA'].includes(lg(c).id) && G.nat[p.nat] !== lg(c).country) return;
  if (G.bids.some(b => b.pid === p.id && ['open', 'talks'].includes(b.stage))) return; const v = value(p), want = clamp(.95 + rnd() * .5 + (p.ab - c.lvl) * .03, .8, 1.7) * (p.tl ? .82 : 1) * leaguePremium(c), max = nice(Math.min(v * want * k * (1 + ax('d') * .0006 + pf('sell')), c.bud * .95)); if (max < v * .5) return;
  const fee = nice(max * (.68 + rnd() * .2 - edge(c.id, BUY) * .012)), ins = windowEnd() === G.day ? 0 : [0, 0, .3, .45][ri(0, 3)], b = { id: G.msgId++, pid: p.id, from: c.id, fee, max, ins, pat: 3, stage: 'open', exp: Math.min(G.day + 7, windowEnd() > 0 ? windowEnd() : G.day + 7), log: [[G.day, C(c.id).s, `offer ${money(fee)}${ins ? `, ${money(nice(fee * ins))} of it next summer` : ''}`]] };
  G.bids.unshift(b); mail('bid', `${c.s} bid ${money(fee)} for ${sur(p)}`, '', { bid: b.id }); return b;
}
function views(p, fee) { // what everyone in the building thinks of a sale
  const r = rankIn(p), i = interest(p, G.club, 2), v = value(p), k = coach(), pr = fee - p.bk;
  return {
    Owner: fee > v * 1.25 ? 'Take the money.' : { trader: pr > 0 ? 'This is what we do. Is it the top price?' : 'Selling at a loss is not a strategy.', investor: `It moves the cost ratio to ${pc(costRatio(-p.w, -p.bk / Math.max(1, p.byr), pr))}. That is the only number I have.`, benefactor: r < 5 ? 'We do not sell our best players. Not while I am here.' : 'Fine, if you replace him.', custodian: 'If he wants to go, let him. If he does not, think hard.', showman: r < 5 ? 'He is on the posters. What do I tell people?' : 'Who are we getting instead?' }[G.owner],
    'Head coach': !k ? 'Vacant.' : r < 5 ? 'Sell him and you sell my season.' : r < 12 ? 'Not without someone in first.' : 'I can live without him.',
    Fans: r < 3 || p.hg === G.club ? 'They will not forgive this quickly.' : r < 11 ? 'Grumbling, unless a replacement arrives.' : 'Few will notice.',
    Player: p.mor < 45 ? 'Wants to go.' : trait(p, 1) > 13 ? 'Listening. Very much listening.' : 'Happy here, for now.',
  };
}
const pc = x => (x * 100).toFixed(0) + '%';
function bidReply(b, act, amt, so = 0, now = 0) {
  const p = P(b.pid), c = C(b.from);
  if (act === 'reject') { b.stage = 'dead'; if (trait(p, 1) + (c.rep - me().rep) * .5 > 15 && b.fee > value(p) * .9) { p.mor -= 14; p.want = 1; mail('room', `${sur(p)} is unhappy you turned down ${c.s}`, `His agent has made it clear that a club like ${c.s} does not come along every year. Expect a knock on the door.`, { pid: p.id }); } if (p.w && rankIn(p) < 4) bump({ fans: 2, coach: 3 }); const q = G.promises.find(q => !q.st && q.k === 'letgo' && q.pid === p.id); if (q && b.fee >= q.amt) endPromise(q, 0); else if (rankIn(p) < 12 && (c.rep > me().rep || b.fee > value(p))) (G.rq ||= []).unshift([p.id, c.id, b.fee, G.day]), G.rq.length = Math.min(G.rq.length, 4); return 'Rejected.'; }
  if (act === 'counter') {
    b.pat--; b.log.push([G.day, 'You', `want ${money(amt)}${now && b.ins ? ', all of it now' : ''}${so ? `, and ${so}% of any profit` : ''}`]); const x = bidCost(amt, so, now, b);
    if (x <= b.max * 1.02) { b.fee = amt; b.so = so; if (now) b.ins = 0; b.log.push([G.day, c.s, 'agree']); return 'agreed'; }
    if (b.pat <= 0 || x > b.max * 2.2) { b.stage = 'dead'; b.log.push([G.day, c.s, 'walk away']); return `${c.s} walk away. They will spend it elsewhere.`; }
    b.fee = nice(b.fee + (b.max - b.fee) * (.4 + rnd() * .3)); b.log.push([G.day, c.s, `come up to ${money(b.fee)}`]); return `${c.s} come up to ${money(b.fee)}.`;
  }
  // accept: he still has to agree terms and pass a medical there
  if (interest(p, b.from, 2) < 34 && p.mor > 45) { b.stage = 'dead'; b.log.push([G.day, p.n, 'turns the move down']); return `${sur(p)} turns them down. He does not want to leave.`; }
  if (lastDay()) return finishSale(b);
  b.stage = 'talks'; b.due = Math.min(G.day + wait(2, 4), windowEnd() > 0 ? windowEnd() : G.day + 3); b.log.push([G.day, 'You', `accept ${money(b.fee)}. He can talk to them`]); return `Fee agreed. ${sur(p)} goes to talk terms. Expect news by ${fdate(b.due, 2)}.`;
}
function sellMood(p, r, fee) { const good = fee > value(p) * 1.2; bump({ fans: (r < 3 ? -9 : r < 8 ? -4 : 0) - (p.hg === G.club ? 4 : 0) + (good ? 2 : 0), coach: p.okc === G.season ? 1 : r < 5 ? -11 : r < 11 ? -5 : 0, room: r < 5 ? -3 : 0, trust: good ? 2 : fee < value(p) * .8 ? -3 : 0 }); }
function release(p) { const cost = p.w * 26 * Math.max(.5, yrsLeft(p) + .5); post('Contract pay-offs', -cost); G.fin.profit -= p.bk; if (rankIn(p) < 10) bump({ coach: -6, fans: -4 }); freeAgent(p); return cost; }
function freeAgent(p) { p.own = -1; p.lw = undefined; p.bk = 0; moveTo(p, -1); p.fa = G.day; p.tl = 0; p.cv = 0; p.adds = p.so = undefined; }

// ---------- keeping the football world level over a long career ----------
const TOPS = [80, 85, 90], above = v => G.players.filter(p => !p.x && p.ab >= v).length, leagueAvg = l => avg(l.clubs.map(lvl));
function worldBase() { G.w0 = { s: G.leagues.map(leagueAvg), e: TOPS.map(above) }; G.wd = G.leagues.map(() => 0); } // how strong each division was, and how many top players there were, when the career began
const heat = c => (G.wd && G.wd[c.lg]) || 0; // above nought: the division has outgrown its wages, so rivals there shop lower down
function worldTune() { if (!G.w0) worldBase(); G.wd = G.leagues.map((l, i) => clamp((leagueAvg(l) - G.w0.s[i]) * 1.6, -3, 7)); }
const outgrown = p => { const c = C(p.own), h = heat(c); return h > .4 && p.ab > c.lvl + 2 && chance(Math.min(.85, h * .4)); }; // too good for the level, and off when the contract is up
function breakouts() { // young regulars who kick on: more of them in years when the top end of the game is thin
  if (!G.w0) worldBase(); const out = [];
  TOPS.forEach((v, i) => {
    const n = G.w0.e[i] - above(v), lo = v - (i ? 5 : 7); if (n <= 0) return;
    const l = G.players.filter(p => !p.x && p.c >= 0 && p.ab >= lo && p.ab < v && age(p) > 19 && age(p) < 28 && (p.c !== G.club || p.st[0] > 14)).map(p => [p, rnd() * 6 + p.ab - lo + (24 - age(p)) * .5 + (p.pot - p.ab) * .6]).sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
    for (const p of l) { p.ab = v + rnd() * rnd() * (i ? 4 : 7); p.pot = Math.max(p.pot, Math.min(96, p.ab + rnd() * Math.max(0, 27 - age(p)) * .6)); if (!out.includes(p)) out.push(p); }
  }); return out;
}

// ---------- everyone else's transfers ----------
function poolIndex() { const pp = POS.map(() => []); for (const p of G.players) if (!p.x && p.own === p.c && !(p.res && age(p) < 19 && p.ab < 58)) pp[p.pos].push(p); Object.defineProperty(G, 'pp', { value: pp, writable: true, configurable: true, enumerable: false }); }
function aiShop(c) {
  const s = squad(c.id); if (s.filter(p => age(p) > 20).length >= 27) return; const k = G.coaches[c.coach], slots = FORMS[k ? k.form : '4-3-3'], g = POS.map(() => []), hot = heat(c); s.forEach(p => g[p.pos].push(p.ab));
  let need = -1, worst = 1e9; for (let i = 0; i < 10; i++) { const n = slots.filter(x => x === i).length; if (!n) continue; const a = g[i].sort((x, y) => y - x); const q = (a[n - 1] ?? c.lvl - 14) + (a.length < n + 1 ? -4 : 0) + rnd() * 5; if (q < worst) { worst = q; need = i; } }
  if (need < 0 || worst > c.lvl + 2 && s.length > 23) return; let best = null, bs = 0; const pool = G.pp[need];
  for (let i = 0, look = 26 + edge(c.id, REC) * 1.6; i < look; i++) { // a sharper director sees more players
    const p = pool[Math.floor(rnd() * pool.length)]; if (!p || p.own === c.id || p.jwin === winKey() || p.x || p.own !== p.c) continue; if (p.ab < c.lvl - 5 - hot || p.ab > c.lvl + 7 - hot * 2.5) continue;
    const price = p.c < 0 ? 0 : value(p) * (rankIn(p) < 6 ? 1.45 : 1.1) * (p.tl ? .8 : 1) * leaguePremium(c); if (price > c.bud * .8) continue; if (p.c >= 0 && p.own !== G.club && seniors(p.c) < 19) continue;
    if (interest(p, c.id, 2) < 48) continue; const sc = p.ab - worst + (p.pot - p.ab) * .3 - Math.max(0, age(p) - 28) * .9 - price / (c.bud + 1) * 3; if (sc > bs) { bs = sc; best = [p, price]; }
  }
  if (!best) return; const [p, price] = best; if (p.own === G.club) { incoming(p, c); return; }
  if (p.rb) return; if (p.c >= 0 && G.short.includes(p.id) && G.day < windowEnd() - 3) { p.rb = 1; (G.rb ||= []).push([p.id, c.id, G.day + 3, price, p.own]); mail('deal', `${c.s} have bid for ${sur(p)}`, `He is on your shortlist.${dirOf(c.id) ? ` ${dirOf(c.id).n} is leading it.` : ''} ${C(p.own).s} are thinking about it. You have about three days to get your own bid in, or watch him go.`, { pid: p.id }); return; }
  const d = liveDeal(p.id); if (d && d.type === 'buy' && !d.riv && !lastDay()) { d.riv = c.id; d.rf = nice(price); d.log.push([G.day, c.s, 'have made an approach']); return; } transfer(p, c.id, nice(price * (.9 + rnd() * .3) * (1 - edge(c.id, BUY) * .015)), { y: age(p) > 30 ? 2 : 4, w: nwage(Math.max(p.w * 1.05, mktWage(p.ab, isEng(c) ? lg(c).tier : 2, age(p)))) });
  if (d) { d.stage = 'dead'; duel(dirOf(c.id), 0, `${c.s} signed ${p.n} while you were talking`); mail('deal', `Beaten to ${sur(p)}`, `${p.n} has signed for ${c.s} while you were still talking.`, { pid: p.id }); }
}
function rivalBids() { // shortlisted players do not vanish without a warning
  for (const r of (G.rb || []).filter(r => G.day >= r[2])) { const p = P(r[0]); p.rb = 0; if (p.x || p.own !== r[4] || p.c !== p.own || p.jwin === winKey()) continue; { const d = liveDeal(p.id); if (d && d.type === 'buy' && !lastDay()) { d.riv = r[1]; d.rf = nice(r[3]); d.rw = G.day; d.log.push([G.day, C(r[1]).s, 'have agreed a fee as well']); mail('deal', `It is you or ${C(r[1]).s} for ${sur(p)}`, 'Both clubs have a bid in. Whoever finishes the job first gets him.', { pid: p.id, deal: d.id }); continue; } } if (chance(.25 - edge(r[1], BUY) * .02)) { mail('deal', `${sur(p)} stays put, for now`, `${C(r[4]).s} turned ${C(r[1]).s} down. They now know what he is worth.`, { pid: p.id }); continue; }
    transfer(p, r[1], nice(r[3] * (.9 + rnd() * .3)), { y: age(p) > 30 ? 2 : 4, w: nwage(Math.max(p.w * 1.05, mktWage(p.ab, isEng(C(r[1])) ? lg(C(r[1])).tier : 2, age(p)))) }); const sl = G.short.includes(p.id); G.short = G.short.filter(i => i !== p.id); const d = G.deals.find(d => d.pid === p.id && !['dead', 'done'].includes(d.stage)); if (d) d.stage = 'dead'; if (d || sl) duel(dirOf(r[1]), 0, `${C(r[1]).s} signed ${p.n} ahead of you`); mail('deal', `${sur(p)} signs for ${C(r[1]).s}`, d ? 'You were still talking.' : sl ? 'One to cross off the shortlist.' : 'You left that one to them.', { pid: p.id }); }
  if (G.rb) G.rb = G.rb.filter(r => G.day < r[2]);
}
function suggest(pos, n = 4) { // your staff's shopping list: only as good as what they know
  const L = me().lvl, b = Math.max(G.fin.bud, 1), room = Math.max(wageRoom(), 0), out = [];
  for (const p of G.players) { if (p.x || p.own === G.club || p.c !== p.own || posFit(p, pos) < .95 || know(p) < 34 && hash(p.id, G.season) > me().dep.scouting * .16) continue; const q = estMid(p), g = p.c < 0 ? [0, 0] : guide(p), m = (g[0] + g[1]) / 2; if (q < L - 3 || q > L + 14 || m > b * 1.05 || p.w > Math.max(room, 1) * 1.15 || interest(p, G.club, fairRole(p)) < 48 || p.jwin === winKey()) continue; out.push([p, q + (age(p) < 24 ? (estMid(p, 'pot') - q) * .3 : 0) - Math.max(0, age(p) - 28) * .8 - m / b * 3 - (100 - know(p)) * .04, m]); }
  return out.sort((a, b) => b[1] - a[1]).slice(0, n);
}
function marketDay() {
  rivalBids();
  if (!G.pp) poolIndex(); const last = G.day === windowEnd(), n = last ? 90 : G.day > windowEnd() - 7 ? 46 : 26; for (let i = 0; i < n; i++) { const c = pick(G.clubs); if (c.id !== G.club) aiShop(c); }
  // clubs looking at your players
  for (const p of squad(G.club)) { if (p.own !== G.club || p.jwin === winKey()) continue; const pr = p.tl ? .075 : p.want ? .03 : .0045 * clamp(1 + (p.ab - me().lvl) * .22 + (age(p) < 24 ? (p.pot - p.ab) * .05 : 0), .1, 4) * (last ? 2 : 1); if (!chance(pr)) continue;
    const cs = G.clubs.filter(c => c.id !== G.club && c.bud > value(p) * .8 && (p.tl ? c.lvl > p.ab - 7 && c.lvl < p.ab + 5 : c.rep > me().rep - 1 && c.lvl < p.ab + 7) && interest(p, c.id, 2) > 40); if (cs.length) incoming(p, pick(cs), last ? 1.15 : 1); }
}
function needs() { // where the squad falls short: the data view, used by the planner and by the coach
  const c = me(), k = coach(), slots = FORMS[k ? k.form : '4-3-3'], par = avg(lg(c).clubs.filter(x => x !== c.id).map(x => C(x).lvl).sort((a, b) => b - a).slice(Math.max(0, G.obj ? G.obj.pos - 2 : 6), (G.obj ? G.obj.pos : 8) + 3)) || c.lvl, res = [];
  for (const s of new Set(slots)) {
    const n = slots.filter(x => x === s).length, ps = squad(c.id).map(p => [p, p.ab - (1 - posFit(p, s)) * 30]).filter(x => posFit(x[0], s) >= .86).sort((a, b) => b[1] - a[1]), st = ps.slice(0, n), q = st.length < n ? 0 : avg(st.map(x => x[1])), dep = ps.slice(n, 2 * n);
    let u = (par + .5 - q) * 6; const why = []; if (st.length < n) { u = 95; why.push('nobody who can play there'); } else if (q < par - 2) why.push(`${Math.round(par - q)} points short of your target rivals`); if (!dep.length) { u += 22; why.push('no cover'); } else if (dep[0][1] < q - 11) { u += 9; why.push('weak cover'); }
    const old = st.filter(x => age(x[0]) >= 31).length, exp = st.filter(x => yrsLeft(x[0]) < 1).length, ln = st.filter(x => x[0].own !== c.id).length; if (old) { u += 9 * old / n; why.push('ageing'); } if (exp) { u += 11 * exp / n; why.push('contract running out'); } if (ln) { u += 7 * ln / n; why.push('relying on a loan'); }
    res.push({ s, n, ps: ps.slice(0, n + 3).map(x => x[0]), q, u: clamp(Math.round(u), 0, 100), why: why.join(', ') || 'in good shape' });
  }
  return res.sort((a, b) => b.u - a.u);
}

// The landing page: a mind map of what's pulling at you. Today in the middle, areas of life around it; tap a branch to break it down.
const MAILERS = ['gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.co.uk', 'outlook.com', 'live.co.uk', 'icloud.com', 'me.com', 'yahoo.co.uk', 'yahoo.com', 'btinternet.com', 'gov.uk', 'nhs.uk'];
// Every JSON text block of a connector's reply, whichever wrapper it came in.
const blocks = r => { const c = r?.content || r?.result?.content || r?.payload?.content || []; const out = c.map(x => { try { return JSON.parse(x.text); } catch { return null; } }).filter(Boolean); if (out.length) return out; const p = r?.payload; try { return p ? [typeof p === 'string' ? JSON.parse(p) : p] : []; } catch { return []; } };

// Mail from people, not newsletters: personal and government addresses, your work domains, and anyone you name in the Mail sheet.
const Mail = (() => {
  const st = { rows: null, err: {}, at: 0, busy: false }; let mcp = null, listen = () => {};
  const text = s => new DOMParser().parseFromString(String(s || ''), 'text/html').body.textContent.replace(/[\u034f\u200b-\u200f\u2007\ufeff\u00ad]/g, '').replace(/\s+/g, ' ').trim();
  const froms = () => { const mine = Cal.st.cals.map(c => c.name.match(/^[^@\s]+@([\w.-]+)$/)?.[1]).filter(Boolean), extra = (cfg().vips || '').split(',').map(x => x.trim().replace(/["()]/g, '')).filter(Boolean); return [...new Set([...MAILERS, ...mine, ...extra])]; };
  const robot = a => !/\.gov\.uk$|\.nhs\.uk$/i.test(a) && /no.?reply|notification|mailer|donotreply/i.test(a);
  const why = e => ({ server_not_connected: "isn't connected to your Claude account", needs_reauth: 'needs signing in again', consent_required: 'needs your OK to show mail here', approval_required: 'needs your OK to show mail here', not_in_manifest: 'was declined' })[e?.code] || "didn't load";
  const opt = { cache: { staleTime: 3e5, gcTime: 864e5 } };
  async function gmail(fs) {
    const r = blocks(await mcp.callTool('Gmail', 'search_threads', { query: `in:inbox newer_than:30d -from:me from:(${fs.map(f => /\s/.test(f) ? `"${f}"` : f).join(' OR ')})`, pageSize: 15, view: 'THREAD_VIEW_SUMMARY' }, opt));
    return (r[0]?.threads || []).map(t => { const m = t.messages?.at(-1) || {}; return { id: 'g' + t.id, from: m.addressDisplayNames?.find(a => a.emailAddress === m.sender)?.displayName || m.sender || '', addr: m.sender || '', subject: text(m.subject), text: text(m.snippet), at: m.date, unread: (m.labelIds || []).includes('UNREAD'), url: t.viewUrl, box: 'Gmail' }; });
  }
  async function outlook(fs) {
    const me = blocks(await mcp.callTool('Microsoft 365', 'get_me', {}, opt))[0] || {}, own = [me.mail, me.userPrincipalName].filter(Boolean).map(x => x.toLowerCase());
    const since = D.add(D.of(), -30), r = blocks(await mcp.callTool('Microsoft 365', 'outlook_email_search', { query: fs.map(f => `from:${/\s/.test(f) ? `"${f}"` : f}`).join(' OR '), afterDateTime: since, limit: 25 }, opt));
    return r.filter(m => m.sender && !own.includes(m.sender.toLowerCase())).map(m => ({ id: 'o' + m.id, from: m.senderName || m.sender, addr: m.sender, subject: text(m.subject), text: text(m.summary).slice(0, 200), at: m.receivedDateTime, unread: !m.isRead, url: m.webLink, box: 'Outlook' }));
  }
  async function load() {
    if (!mcp || st.busy) return; st.busy = true; st.at = Date.now(); const fs = froms();
    const got = await Promise.all([['Gmail', gmail], ['Outlook', outlook]].map(([n, f]) => f(fs).then(x => { delete st.err[n]; return x; }, e => { st.err[n] = `${n} ${why(e)}.`; return []; })));
    st.rows = got.flat().filter(m => !robot(m.addr)).sort((a, b) => String(b.at).localeCompare(String(a.at))); st.busy = false; listen();
  }
  return { st, async init(fn) { listen = fn; mcp = await window.claude?.use?.('mcp'); listen(); }, get on() { return !!mcp; }, need() { if (mcp && Date.now() - st.at > 3e5) load(); }, again() { st.at = 0; listen(); }, get: id => st.rows?.find(m => m.id === id) };
})();

// Health: a web page can't open Apple Health, so an iPhone shortcut writes a calendar event such as "Health steps 8432 sleep 7.5". Typed figures work too.
const Health = (() => {
  const st = { days: {}, err: '', at: 0 }; let mcp = null, listen = () => {};
  async function load() {
    st.at = Date.now();
    try { const r = blocks(await mcp.callTool('Microsoft 365', 'outlook_calendar_search', { query: 'Health', afterDateTime: D.add(D.of(), -7), beforeDateTime: D.add(D.of(), 2), limit: 25 }, { cache: { staleTime: 6e5, gcTime: 864e5 } })); st.err = '';
      r.forEach(e => { const h = Core.health(e.subject), d = String(e.start?.dateTime || e.start || '').slice(0, 10); if (h && d) st.days[d] = { ...st.days[d], ...h }; }); } catch { st.err = "Outlook's calendar didn't load."; }
    listen();
  }
  return { st, async init(fn) { listen = fn; mcp = await window.claude?.use?.('mcp'); listen(); }, need() { if (mcp && cfg().health === 'on' && Date.now() - st.at > 9e5) load(); },
    day(d) { const h = { ...Cal.health(d), ...st.days[d], ...S.days[d]?.health }; return Object.keys(h).length ? h : null; } };
})();

const Aim = { all: () => S.meta.aims || {}, of: id => Aim.all().areas?.[id] || {}, main: () => Aim.all().main || '', on: id => !!Aim.all().items?.[id] };
const Home = {
  areas() { const b = Brain.boards(); return (b.length ? b : Q.lists().map(l => ({ id: l, name: l }))).slice(0, 6).map((a, i) => ({ ...a, hue: [1, 3, 2, 6, 5, 0][i] })); },
  items() {
    const as = Home.areas(), at = t => as.find(a => [t.list, ...(t.tags || [])].some(x => x && x.toLowerCase() === a.name.toLowerCase()))?.id || '';
    const skip = S.days[D.of()]?.skip || [], soon = [0, 1, 2, 3, 4].map(i => D.add(D.of(), i)).flatMap(d => Q.events(d).filter(e => !e.allDay && (e.with || []).length <= 5 && (d > D.of() || e.e > nowMin())).map(e => ({ d, who: e.title + ' ' + (e.with || []).join(' ') })));
    const sees = to => to && soon.find(e => Brain.names(to, e.who))?.d;
    return [...Brain.open().filter(c => !Brain.linked(c.id)).map(c => ({ k: 'card', id: c.id, title: c.title, area: c.board, due: c.due, to: c.to, star: c.star, wait: c.wait, doing: /doing|this week/i.test(c.col) })),
      ...vals('tasks').filter(t => !t.done && !t.aside && (!t.date || t.date <= D.add(D.of(), 7))).map(t => ({ k: 'edit', id: t.id, title: t.title, area: at(t), due: t.date, pri: t.pri, mine: t.date === D.of() }))]
      .map(x => { const s = Core.score({ ...x, aimed: Aim.on(x.id), main: !!x.area && x.area === Aim.main(), sees: sees(x.to) }, D.of()); return { ...x, ...s, aimed: Aim.on(x.id), skip: skip.includes(x.id) }; }).sort((a, b) => b.n - a.n || a.title.localeCompare(b.title));
  },
  // Three worth choosing between, no more than two from one area.
  picks(xs) { const n = {}; return xs.filter(x => !x.wait && !x.skip && x.n > 0 && (n[x.area] = (n[x.area] || 0) + 1) <= (ui.map.length ? 3 : 2)).slice(0, 3); },
  calsOf(a) { const pick = cfg().calArea || {}; return Cal.plain().filter(c => c.id in pick ? pick[c.id] === a.id : a.name.toLowerCase().split(/\W+/).some(w => w.length > 3 && c.name.toLowerCase().includes(w)) || (/football/i.test(a.name) && /\b(fc|afc|united|city|rovers|football)\b/i.test(c.name))); },
  events(a) { const ids = Home.calsOf(a).map(c => c.id), seen = new Set(); return [0, 1, 2, 3, 4, 5, 6].map(i => D.add(D.of(), i)).flatMap(d => Q.events(d).filter(e => ids.includes(e.cal) && !seen.has(e.id) && seen.add(e.id) && (d > D.of() || e.allDay || e.e > nowMin())).map(e => ({ k: 'event', id: e.id, title: e.title, day: d, time: e.allDay ? '' : T.str(e.s) }))); },
  groups(a, xs) {
    const left = xs.filter(x => x.area === a.id), take = f => { const y = left.filter(f); y.forEach(x => left.splice(left.indexOf(x), 1)); return y; }, wk = D.add(D.of(), 7);
    return [['aim', 'Moves the objective', take(x => x.aimed)], ['wait', 'Waiting on others', take(x => x.wait)], ['due', 'Has a date', take(x => x.due && x.due <= wk)], ['owe', 'Promised', take(x => x.to)], ['doing', 'Under way', take(x => x.doing)], ['next', 'Coming up', Home.events(a)], ['rest', 'Everything else', left]].filter(g => g[2].length);
  },
};
const clip = (s, n) => s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s;

// Nodes sit on two sides of the centre; branches are drawn behind them. Thicker means pulling harder.
function MindMap(key, centre, nodes, twigs = []) {
  const L = Math.ceil(nodes.length / 2), rows = Math.max(L, 1), pos = (i, n) => n === 1 ? (nodes.length === 1 ? 22 : 78) : n === 2 ? [19, 81][i] : 11 + i * 78 / (n - 1);
  nodes.forEach((n, i) => { const right = i % 2, side = right ? Math.floor(nodes.length / 2) : L; n.x = right ? 80 : 20; n.y = pos(i >> 1, side); });
  const spots = rows > 2 ? [[14, 97], [38, 97], [62, 97], [86, 97]] : [[50, 9], [50, 91], [11, 50], [89, 50]]; twigs.forEach((t, i) => { [t.x, t.y] = spots[i]; });
  const line = (n, w) => `<path class="${n.hue == null ? 'tw' : 'h' + n.hue}" d="M50 50C${50 + (n.x - 50) * .55} 50 ${50 + (n.x - 50) * .45} ${n.y} ${n.x} ${n.y}" stroke-width="${w}"/>`;
  return `<div class="map r${rows}" data-k="${esc(key)}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${twigs.map(t => rows > 2 ? '' : line(t, 1.5)).join('')}${nodes.map(n => line(n, 2 + Math.min(1, n.pull || 0) * 9)).join('')}</svg>
    ${centre}${nodes.map(n => `<button class="node ${n.hue == null ? '' : 'h' + n.hue} ${n.quiet ? 'quiet' : ''}" style="left:${n.x}%;top:${n.y}%" data-a="${n.a}" ${n.v != null ? `data-v="${esc(n.v)}"` : ''} ${n.id ? `data-id="${esc(n.id)}"` : ''}><b>${n.star ? '<i class="mainp" title="Main priority"></i>' : ''}${esc(n.title)}${n.count ? ` <em>${n.count}</em>` : ''}</b>${n.sub ? `<small>${esc(n.sub)}</small>` : ''}</button>`).join('')}
    ${twigs.map(t => `<button class="twig ${t.off ? 'off' : ''}" style="left:${t.x}%;top:${t.y}%" data-a="${t.a}" ${t.v ? `data-v="${t.v}"` : ''}><b>${esc(t.n)}</b><small>${esc(t.title)}</small></button>`).join('')}</div>`;
}
const pickRow = x => `<li data-k="${esc(x.id)}" class="${x.area ? 'h' + (Home.areas().find(a => a.id === x.area)?.hue ?? 7) : 'h7'}"><button class="what" data-a="${x.k}" data-id="${esc(x.id)}"><b>${esc(x.title)}</b><small>${esc(x.why.join(' · '))}</small></button><div class="pbtn">${x.mine ? '<span class="hint">In today\'s plan</span>' : btn(x.k === 'card' ? 'cardPlan' : 'taskToday', 'plus', 'Do it today', `data-id="${esc(x.id)}"`)}${btn('notToday', 'x', 'Not today', `data-id="${esc(x.id)}"`)}</div></li>`;

const wxBar = () => {
  const today = D.of(), days = [0, 1, 2, 3, 4, 5].map(i => D.add(today, i)).map(d => [d, Cal.forecast(d)]).filter(x => x[1]), w = days[0]?.[0] === today && days[0][1], own = S.brain.weather;
  if (!w) return Cal.st.pick === 'off' ? '' : `<div class="wbar"><p>${Cal.weather || own ? 'No forecast for today yet' : 'Weather arrives with the next sync'}</p></div>`;
  const sun = String(w.note || '').match(/Sunrise (\d+:\d\d) and sets (\d+:\d\d)/), mins = sun?.slice(1).map(T.min), next = sun && (nowMin() < mins[0] ? `Sunrise ${sun[1]}` : nowMin() < mins[1] ? `Sunset ${sun[2]}` : ''), old = !Cal.weather && own && Date.now() - new Date(own.at) > 36e5 * 30;
  return `<div class="wbar"><div class="wnow">${sky(w.sky, 58)}<b>${w.hi}°</b><span>${SKY[w.sky] || ''}<small>${[w.lo != null && `Low ${w.lo}°`, next].filter(Boolean).join(' · ')}</small><small class="wat">${esc(Cal.weather ? '' : own.place)}${old ? `, forecast from ${stamp(own.at)}` : ''}</small></span></div>
    <ul>${days.slice(1).map(([d, x]) => `<li aria-label="${D.fmt(d, { weekday: 'long' })}: ${wxSay(x)}"><small>${D.fmt(d, { weekday: 'short' })}</small>${sky(x.sky, 28)}<b>${x.hi}°</b></li>`).join('')}</ul></div>`;
};
const todayCard = () => {
  const d = D.of(), all = Q.events(d).filter(e => e.allDay), n = Q.events(d).length - all.length;
  return `<section class="card day"><h2><button data-a="tab" data-v="daily">Today</button><small>${n ? plural(n, 'event') : Cal.st.err ? '' : Cal.st.on ? 'Nothing booked' : ''}</small></h2>${Cal.st.err ? `<p class="hint">${esc(Cal.st.err)} <button class="link" data-a="calRetry">Try again</button></p>` : ''}${all.length ? `<div class="alld">${all.slice(0, 3).map(e => `<button class="chip h${e.hue}" data-a="event" data-id="${esc(e.id)}">${esc(e.title)}</button>`).join('')}${all.length > 3 ? `<button class="link" data-a="tab" data-v="daily">${all.length - 3} more</button>` : ''}</div>` : ''}${Grid(d)}</section>`;
};

function HomeView() {
  Mail.need(); Health.need();
  const today = D.of(), xs = Home.items(), areas = Home.areas(), a = areas.find(x => x.id === ui.map[0]), gs = a && Home.groups(a, xs), g = gs?.find(x => x[0] === ui.map[1]);
  let map, panel, crumbs = '';
  if (!a) {
    const evs = Q.events(today).filter(e => !e.allDay && e.e > nowMin()), nx = evs.find(e => e.s > nowMin()) || evs[0], heat = areas.map(r => xs.filter(x => x.area === r.id && !x.wait).slice(0, 3).reduce((n, x) => n + x.n, 0)), top = Math.max(60, ...heat);
    const mail = Mail.st.rows?.filter(m => m.unread).length || 0, errs = Object.keys(Mail.st.err).length, rec = Otter.recent(), h = Health.day(today) || Health.day(D.add(today, -1)), left = evs.length + Q.day(today).filter(t => !t.done).length;
    map = MindMap('home', `<button class="orb clock" data-a="tab" data-v="daily" aria-label="${T.str(nowMin())}. Open today"><b>${T.str(nowMin())}</b><span>${nx ? `${nx.s > nowMin() ? T.str(nx.s) : 'Now'} ${esc(clip(nx.title, 26))}` : Cal.st.on && !Cal.st.err ? 'Nothing else booked' : 'No calendar yet'}</span></button>`,
      areas.map((r, i) => { const mine = xs.filter(x => x.area === r.id && !x.wait), hot = mine.filter(x => x.n >= 20).length; return { a: 'mapIn', v: r.id, title: r.name, hue: r.hue, pull: heat[i] / top, quiet: !heat[i], star: r.id === Aim.main(), count: hot, sub: clip(Aim.of(r.id).text || mine[0]?.title || 'All quiet', 58) }; }),
      [{ a: 'tab', v: 'daily', n: left || (Cal.st.on && !Cal.st.err ? 'Clear' : '–'), title: left ? 'left today' : 'today' },
        { a: 'homeSheet', v: 'talk', n: rec?.rows ? rec.rows.length : rec?.err ? '!' : '–', title: rec?.rows?.length === 1 ? 'meeting' : 'meetings', off: !rec?.rows?.length },
        { a: 'homeSheet', v: 'mail', n: Mail.st.rows ? mail || (errs > 1 ? '!' : '0') : '–', title: 'unread', off: !mail },
        { a: 'homeSheet', v: 'health', n: h?.steps ? (h.steps >= 1000 ? (h.steps / 1000).toFixed(1) + 'k' : h.steps) : h?.sleep ? h.sleep + 'h' : '+', title: h ? (h.steps ? 'steps' : 'sleep') : 'health', off: !h }]);
    const ps = Home.picks(xs), stale = xs.filter(x => x.k === 'card' && !x.wait && x.due && D.diff(today, x.due) > 21).length, aims = areas.some(r => Aim.of(r.id).text);
    panel = `<h2>Choose your focus</h2>${ps.length ? `<ol class="fpicks">${ps.map(pickRow).join('')}</ol>` : `<p class="hint">Nothing is pressing. Pick a branch, or enjoy it.</p>`}${!aims && areas.length ? `<p class="hint">Going on dates and promises alone. Tap a branch to set an objective.</p>` : ''}${stale ? `<p class="hint">${plural(stale, 'card')} over three weeks late. ${/^https:\/\//.test(Brain.info()?.url) ? `<a href="${esc(Brain.info().url)}" target="_blank" rel="noopener">${stale > 1 ? 'Re-date or drop them' : 'Re-date or drop it'} on the board</a>` : `Re-date or drop ${stale > 1 ? 'them' : 'it'} on the board.`}</p>` : ''}`;
  } else {
    crumbs = `<nav class="crumbs" aria-label="Where you are"><button data-a="mapTo" data-v="0">Today</button><button data-a="mapTo" data-v="1" ${g ? '' : 'aria-current="page"'}>${esc(a.name)}</button>${g ? `<span aria-current="page">${esc(g[1])}</span>` : ''}</nav>`;
    const orb = (n, s) => `<button class="orb small h${a.hue}" data-a="mapTo" data-v="${g ? 1 : 0}" aria-label="Back to ${g ? esc(a.name) : 'today'}"><b>${esc(clip(n, 22))}</b><span>${esc(s)}</span></button>`;
    const all = g ? g[2] : gs.flatMap(x => x[2]); // small branches skip the grouping step
    if (g || all.length <= 6) {
      const show = all.slice(0, all.length > 8 ? 7 : 8), more = all.length - show.length;
      map = MindMap('g' + a.id + (g?.[0] || ''), g ? orb(g[1], 'Back to ' + a.name) : orb(a.name, 'Back to today'), [...show.map(x => ({ a: x.k, id: x.id, title: clip(x.title, 62), sub: x.k === 'event' ? `${relDay(x.day)} ${x.time}` : x.wait ? 'Waiting on others' : x.why[0] || '', hue: a.hue, quiet: x.wait, pull: Math.max(0, x.n || 0) / 90 })), ...(more ? [{ a: 'mapList', v: a.id, title: `${more} more`, sub: 'Open the list', hue: a.hue, quiet: true }] : [])]);
    } else map = MindMap('a' + a.id, orb(a.name, 'Back to today'), gs.map(([k, n, y]) => ({ a: 'mapGo', v: k, title: n, count: y.length, sub: clip(y[0].k === 'event' ? `${relDay(y[0].day)} ${y[0].time} ${y[0].title}` : y[0].title, 58), hue: a.hue, pull: { aim: 1, due: .7, owe: .5, doing: .4 }[k] || .1, quiet: k === 'rest' || k === 'wait' })));
    const o = Aim.of(a.id), ps = Home.picks(xs.filter(x => x.area === a.id && (!g || g[2].includes(x)))), cs = Cal.plain();
    panel = `${g ? '' : `<h2>Objective</h2><textarea id="aim-${esc(a.id)}" rows="2" data-c="aim" data-v="${esc(a.id)}" placeholder="What would make ${esc(a.name)} a success?" aria-label="Objective for ${esc(a.name)}">${esc(o.text)}</textarea><div class="row"><button class="tog" data-a="aimMain" data-v="${esc(a.id)}" aria-pressed="${Aim.main() === a.id}">Main priority</button><label class="by">By <input id="aimby-${esc(a.id)}" type="date" data-c="aimBy" data-v="${esc(a.id)}" value="${esc(o.by)}"></label></div>`}
      <h2>${ps.length ? 'Start with' : 'Nothing pressing here'}</h2>${ps.length ? `<ol class="fpicks">${ps.map(pickRow).join('')}</ol>` : ''}${!g && cs.length ? `<details><summary>Calendars on this branch</summary><ul class="secs">${cs.map(c => `<li><label><input type="checkbox" data-c="calArea" data-v="${esc(a.id)}" data-id="${esc(c.id)}" ${Home.calsOf(a).includes(c) ? 'checked' : ''}> ${esc(c.name)}</label></li>`).join('')}</ul></details>` : ''}`;
  }
  const ph = Photo.now(), top = a ? crumbs : `<header class="htop"><h1><small>${D.fmt(today, { weekday: 'long' })}</small>${D.fmt(today, { day: 'numeric', month: 'long' })}</h1>${wxBar()}</header>`;
  return `<article class="home ${a ? 'deep' : ''}"><section class="mapbox">${top}${map}</section><aside>${a ? '' : todayCard()}<section class="card focus">${panel}</section></aside>${ph ? Photo.credit(ph) : ''}</article>`;
}

const healthLine = h => [h.steps && `${h.steps.toLocaleString('en-GB')} steps`, h.sleep && `${h.sleep}h sleep`, h.heart && `${h.heart} resting heart rate`, h.active && `${h.active} kcal active`].filter(Boolean).join(', ');
Object.assign(Sheet, {
  mail() {
    const r = Mail.st.rows, es = Object.values(Mail.st.err);
    return `<h2>Mail from people</h2>${es.map(e => `<p class="hint">${esc(e)}</p>`).join('')}${es.length ? '<button class="link" data-a="mailRetry">Try again</button>' : ''}${!r ? `<p class="hint">${Mail.on ? 'Checking your inboxes…' : 'Your mail shows up here when you open this in Claude.'}</p>` : r.length ? `<ul class="mail">${r.map(m => `<li data-k="${esc(m.id)}"><div><b>${m.unread ? '<i class="dot"></i>' : ''}${esc(m.from)}</b><span>${esc(m.subject)}</span><small>${esc(clip(m.text, 110))}</small><small>${esc(m.box)}, ${stamp(m.at)}${/^https:\/\//.test(m.url) ? ` · <a href="${esc(m.url)}" target="_blank" rel="noopener">Open</a>` : ''}</small></div>${vals('tasks').some(t => t.from === m.id) ? '<small class="hint">Added</small>' : btn('mailTask', 'plus', 'Add as a task', `data-id="${esc(m.id)}"`)}</li>`).join('')}</ul>` : es.length < 2 ? '<p class="hint">Nothing from a person in the last 30 days.</p>' : ''}
      ${field('Also show mail from', `<input id="vips" data-c="setv" data-v="vips" value="${esc(cfg().vips)}" placeholder="Names or domains, with commas">`)}<p class="hint">Newsletters and shops are left out. Only personal, government and your work addresses get through, plus anyone you add. This page can't send, move or delete mail.</p>`;
  },
  talk() { const r = Otter.recent(); return `<h2>Recent meetings</h2>${!r ? '<p class="hint">Your Otter notes show up here when you open this in Claude.</p>' : r.err ? `<p class="hint">${esc(r.err)} <button class="link" data-a="otterRetry">Try again</button></p>` : !r.rows ? '<p class="hint">Asking Otter…</p>' : r.rows.length ? `<ul class="mtg">${r.rows.map(m => `<li data-k="${esc(m.id)}"><button data-a="meeting" data-id="${esc(m.id)}"><time>${D.fmt(m.date, { day: 'numeric', month: 'short' })}</time><span><b>${esc(m.title)}</b><small>${lead(m.text)}</small></span>${m.items.length ? `<i>${plural(m.items.length, 'action')}</i>` : ''}</button></li>`).join('')}</ul>` : '<p class="hint">No meetings recorded in the last two weeks.</p>'}`; },
  health({ d }) {
    const days = [6, 5, 4, 3, 2, 1, 0].map(i => D.add(D.of(), -i)), hs = days.map(Health.day), top = Math.max(1, ...hs.map(h => h?.steps || 0)), t = hs[6];
    return `<h2>Health</h2>${hs.some(Boolean) ? `<p class="lede">${t ? esc(healthLine(t)) : 'Nothing in for today yet.'}</p><div class="hbars">${days.map((x, i) => `<span><i style="height:${Math.round((hs[i]?.steps || 0) / top * 100)}%"></i><small>${D.fmt(x, { weekday: 'short' })}</small></span>`).join('')}</div>` : ''}${Health.st.err ? `<p class="hint">${esc(Health.st.err)}</p>` : ''}
      <form data-s="health"><div class="two">${field('Steps today', inp('steps', d.steps, 'number', 'min="0" inputmode="numeric"'))}${field('Hours slept', inp('sleep', d.sleep, 'number', 'min="0" max="24" step="0.1" inputmode="decimal"'))}</div><footer><button class="solid">Save</button></footer></form>
      <h3>Fill it from Apple Health</h3><p class="hint">Apple doesn't let web pages read Health, so your iPhone passes the numbers over as a calendar event.</p>
      <ol class="steps"><li>On your iPhone, add your personal Outlook account under Settings, Apps, Calendar, if it isn't there already.</li><li>In the Shortcuts app, make a shortcut: <b>Find Health Samples</b> (Steps, start date is today), then <b>Calculate Statistics</b> (Sum), then <b>Round Number</b>.</li><li>Add <b>Add New Event</b>: title "Health steps" followed by the rounded number, all day, today, in your Outlook calendar.</li><li>Run it from an automation each evening.</li></ol>
      <div class="row"><button class="tog" data-a="set" data-v="health:${cfg().health === 'on' ? 'off' : 'on'}" aria-pressed="${cfg().health === 'on'}">Read it from Outlook</button></div><p class="hint">Avoid your work calendar for this: colleagues or admins may be able to see it. You can add "sleep 7.5" or "heart 58" to the title too.</p>`;
  },
});

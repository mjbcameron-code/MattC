// Every view is a function that returns HTML from saved data (Store.S) and screen state (ui).
const { D, T, H } = Core, S = Store.S;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const vals = c => Object.values(S[c]);

const DEFAULTS = {
  photo: 'day', layout: 'desk', paper: 'charcoal', scene: 'hills', start: 0, from: '09:00', to: '17:30', hideCals: [], hide: [],
  sections: ['agenda', 'brief', 'journal', 'jotter', 'forecast', 'running', 'meetings', 'outstanding', 'tasks', 'news', 'focus', 'habits'],
  intents: [{ id: 'hol', name: 'Holiday', c: 1 }, { id: 'focus', name: 'Deep work', c: 2 }, { id: 'travel', name: 'Travel', c: 3 }, { id: 'dead', name: 'Deadline', c: 4 }, { id: 'rest', name: 'Rest', c: 5 }],
};
const cfg = () => {
  const c = { ...DEFAULTS, ...S.meta.settings };
  const sections = [...c.sections]; // new sections slot into saved orders after their default neighbour
  DEFAULTS.sections.forEach((k, i, a) => { if (!sections.includes(k)) sections.splice(sections.indexOf(a[i - 1]) + 1, 0, k); });
  return { ...c, sections: sections.filter(k => SECTION[k]) };
};
// Calendars to leave out right now: the hidden ones, or all but one while soloing.
const hid = () => ui.solo ? Cal.st.cals.map(c => c.id).filter(id => id !== ui.solo) : cfg().hideCals;
const SECTION = { agenda: 'Agenda', outstanding: 'Outstanding', tasks: 'To do', focus: 'Focus', habits: 'Habits', journal: 'Journal', jotter: 'Jotter', running: 'Running today', forecast: 'Forecast', brief: 'Morning brief', meetings: 'Meeting notes', news: "What's changed" };
const PAPERS = { charcoal: 'Charcoal', foolscap: 'Foolscap', ledger: 'Ledger', manila: 'Manila', blueprint: 'Blueprint' };
const PRI = ['None', 'Low', 'Medium', 'High'];

const I = (p, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  dots: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>', grow: '<path d="M10 14 5 19M5 14v5h5M14 10l5-5M19 10V5h-5"/>', shrink: '<path d="M4 20l6-6M10 19v-5H5M20 4l-6 6M14 5v5h5"/>', map: '<path d="m4 6 5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="2.500"/><path d="M4 9h16" stroke-width="3"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 16.500h.01M12 16.500h.01" stroke-width="2"/>',
  speak: '<path d="M4 10v4h4l5 4V6L8 10zM16.500 9.500a4 4 0 0 1 0 5M19 7a8 8 0 0 1 0 10"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', inbox: '<path d="M4 13 7 5h10l3 8v6H4zM4 13h5l1 2h4l1-2h5"/>', clock: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3 2"/>',
  daily: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h5"/>', planner: '<rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 10h17M9 10v10M15 10v10M8 3v3M16 3v3"/>',
  lists: '<path d="m4 6 1.5 1.5L8 5M4 12.500l1.500 1.500L8 11.500M4 19l1.500 1.500L8 18M12 6h8M12 13h8M12 19.500h8"/>', notes: '<path d="M5 4h14v16H5zM5 8H3M5 12H3M5 16H3M9 9h6M9 13h6"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', cog: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  prev: '<path d="m15 5-7 7 7 7"/>', next: '<path d="m9 5 7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', tick: '<path d="m5 12.500 4.500 4.500L19 7"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="2.600"/>', later: '<path d="M4 12h13M12 6l6 6-6 6M21 5v14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', plan: '<path d="M3 20h18M6 16a6 6 0 0 1 12 0M12 4v3M4 9l2 1.500M20 9l-2 1.500"/>', repeat: '<path d="M5 11a6 6 0 0 1 11-3l2 2M19 13a6 6 0 0 1-11 3l-2-2M18 5v5h-5M6 19v-5h5"/>', pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>',
};
const DOCK = { // solid tab icons
  home: '<circle cx="12" cy="12" r="4.200"/><circle cx="4.500" cy="5" r="2.300"/><circle cx="19.500" cy="5" r="2.300"/><circle cx="4.500" cy="19" r="2.300"/><circle cx="19.500" cy="19" r="2.300"/><path d="m5 5.500 14 13M19 5.500l-14 13" stroke="currentColor" stroke-width="1.600"/>',
  daily: '<path d="M4 5.500 15 3v16.500L4 21z"/><path d="M17 5h3v15.500h-9" fill="none" stroke="currentColor" stroke-width="1.700"/><path d="m6.500 9 6-1.300M6.500 12.500l6-1.300M6.500 16l4-.900" class="cut"/>', planner: '<rect x="3" y="4.500" width="18" height="16" rx="3"/><path d="M3.500 9.500h17M12 9.500V20" class="cut"/>', journal: '<path d="M5.500 4h13A2.500 2.500 0 0 1 21 6.500v8a2.500 2.500 0 0 1-2.500 2.500H17v4l-5-4H5.500A2.500 2.500 0 0 1 3 14.500v-8A2.500 2.500 0 0 1 5.500 4z"/>', lists: '<path d="M8 3h8M6 6h12" fill="none" stroke="currentColor" stroke-width="1.500"/><rect x="3" y="8" width="18" height="13" rx="2.500"/><path d="m8.500 14.500 2.500 2.500 4.500-5" class="cut"/>', notes: '<rect x="3" y="5" width="4" height="16" rx="1"/><rect x="8.500" y="8" width="4" height="13" rx="1"/><path d="m14 5.500 3.500-.700L21 20l-3.500.800z"/><path d="M8.500 11.500h4" class="cut"/>',
};
const btn = (a, icon, label, more = '') => `<button class="icon" data-a="${a}" aria-label="${label}" title="${label}" ${more}>${I(IC[icon])}</button>`;
const seg = (a, opts, cur, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, n]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;

// The day a task sits on: the one you chose for it or, until you choose, its deadline.
const dayOf = t => t.date || t.due || null;
const LOGS = { decision: 'Decision', win: 'Win', risk: 'Risk', feedback: 'Feedback' };

// ---------- queries ----------
const byOrder = (a, b) => (a.time ? 0 : 1) - (b.time ? 0 : 1) || (a.time || '').localeCompare(b.time || '') || (a.order || 0) - (b.order || 0);
const Q = {
  day: d => vals('tasks').filter(t => dayOf(t) === d && !t.aside).sort(byOrder),
  overdue: () => vals('tasks').filter(t => !t.done && !t.aside && dayOf(t) && dayOf(t) < D.of()).sort((a, b) => dayOf(a).localeCompare(dayOf(b)) || byOrder(a, b)),
  loose: () => vals('tasks').filter(t => !t.done && !t.aside && !dayOf(t) && !t.wait).sort(byOrder),
  aside: () => vals('tasks').filter(t => !t.done && t.aside).sort(byOrder),
  lists: () => [...new Set([...Areas.all().map(a => a.name), ...vals('tasks').filter(t => !t.done).map(t => t.list).filter(Boolean).sort((a, b) => a.localeCompare(b))])],
  tags: () => [...new Set(vals('tasks').flatMap(t => t.tags || []))].sort(),
  books: () => [...new Set(vals('notes').map(n => n.book).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
  events: d => Cal.on(d, hid()),
  habits: () => vals('habits').filter(h => !h.archived).sort((a, b) => (a.order || 0) - (b.order || 0)),
  mark: d => { const m = S.days[d]?.mark; const i = m && cfg().intents.find(x => x.id === m.i); return i && { ...i, cap: m.cap || '' }; },
};
const match = t => !ui.filter || (ui.filter[0] === '#' ? (t.tags || []).includes(ui.filter.slice(1)) : t.list === ui.filter.slice(1));

// ---------- shared pieces ----------
const when = t => t.time ? t.time + (t.dur ? '–' + T.str((T.min(t.time) + t.dur) % 1440) : '') : t.dur ? T.dur(t.dur) : '';
const relDay = d => { const n = D.diff(d, D.of()); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : D.fmt(d, { weekday: 'short', day: 'numeric', month: 'short', ...(d.slice(0, 4) !== D.of().slice(0, 4) && { year: 'numeric' }) }); };
const low = d => relDay(d).replace(/^(Today|Tomorrow|Yesterday)$/, w => w.toLowerCase());
const tick = t => `<button class="tick" role="checkbox" aria-checked="${!!t.done}" data-a="toggle" data-id="${esc(t.id)}" aria-label="Done: ${esc(t.title)}">${I(IC.tick, 15)}</button>`;
function taskRow(t, o = {}) {
  const meta = [
    when(t) && `<b>${when(t)}</b>`, t.to && `<b>Promised to ${esc(t.to)}</b>`, t.wait && '<span>Waiting on others</span>',
    o.date && dayOf(t) && `<span class="${!t.done && dayOf(t) < D.of() ? 'late' : ''}">${t.date ? '' : 'Due '}${t.date ? relDay(t.date) : low(t.due)}</span>`, t.date && t.due && t.due !== t.date && !t.done && `<span class="${t.due < D.of() ? 'late' : ''}">Due ${low(t.due)}</span>`,
    t.repeat && `<span title="Repeats ${t.repeat}">${I(IC.repeat, 13)}<span class="sr">Repeats ${t.repeat}</span></span>`, t.list && `<span>${esc([t.list, Topics.for(t)?.name].filter(Boolean).join(': '))}</span>`, ...(t.tags || []).map(x => `<span class="tag">#${esc(x)}</span>`),
    t.noteId && S.notes[t.noteId] && !o.note && `<span>${I(IC.notes, 13)} ${esc(S.notes[t.noteId].title || 'Note')}</span>`,
  ].filter(Boolean).join('');
  const subs = (t.subs || []).length && !t.done ? `<ul class="subs">${t.subs.map((s, i) => `<li><label><input type="checkbox" data-c="sub" data-id="${esc(t.id)}" data-i="${i}" ${s.d ? 'checked' : ''}><span>${esc(s.t)}</span></label></li>`).join('')}</ul>` : '';
  const tmr = D.add(D.of(), 1);
  return `<li class="task ${t.done ? 'done' : ''}" data-k="${esc(t.id)}" data-row="${esc(t.id)}">
    <span class="grip" data-grip="${esc(t.id)}" aria-hidden="true">${I(IC.grip, 16)}</span>${tick(t)}
    <button class="body" data-a="edit" data-id="${esc(t.id)}"><span class="t">${t.pri ? `<i class="pri p${t.pri}" title="${PRI[t.pri]} priority">${'!'.repeat(t.pri)}</i>` : ''}${esc(t.title)}</span>${meta ? `<span class="meta">${meta}</span>` : ''}</button>
    ${!t.done && dayOf(t) !== tmr ? btn('tomorrow', 'later', 'Move to tomorrow', `data-id="${esc(t.id)}"`) : ''}${subs}</li>`;
}
const taskList = (ts, o, drop = '') => `<ul class="tasks" ${drop}>${ts.map(t => taskRow(t, o)).join('')}</ul>`;
const isPast = (e, d) => d < D.of() || (d === D.of() && !e.allDay && e.e <= nowMin());
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const hm = m => m % 60 ? Math.floor(m / 60) + ':' + Core.pad(m % 60) : m / 60 + 'h';
const eventRow = e => `<li class="event h${e.hue}" data-k="${esc(e.id)}"><button data-a="event" data-id="${esc(e.id)}"><b>${e.allDay ? 'All day' : T.str(e.s) + '–' + T.str(e.e % 1440)}</b><span>${esc(e.title)}</span>${e.where ? `<small>${esc(e.where)}</small>` : ''}</button></li>`;

// ---------- daily sections: add a function here and a name in SECTION to get a new one ----------
// Weather: icons and words for each kind of sky.
const SKY = { storm: 'Thunderstorms', snow: 'Snow', rain: 'Rain', fog: 'Fog', part: 'Sunny spells', cloud: 'Cloudy', wind: 'Windy', sun: 'Sunny' };
const wxSay = w => `${SKY[w.sky] ? SKY[w.sky] + ', ' : ''}${w.lo == null ? '' : w.lo + ' to '}${w.hi} degrees`;
const sky = (k, n) => {
  const cl = '<path class="wc" d="M9 24a5.500 5.500 0 0 1 .6-11A7.500 7.500 0 0 1 24 14.500 4.800 4.800 0 0 1 24 24z"/>', orb = (x, y, r) => `<circle class="ws" cx="${x}" cy="${y}" r="${r}"/>`, drops = (c, d) => `<path class="${c}" d="${d}"/>`;
  return `<svg viewBox="0 0 32 32" width="${n}" height="${n}" class="sky" aria-hidden="true">${{ sun: orb(16, 16, 7) + drops('wr', 'M16 3v3M16 26v3M3 16h3M26 16h3M7 7l2 2M23 23l2 2M7 25l2-2M23 9l2-2'), part: orb(21, 11, 6) + cl, cloud: cl, rain: cl + drops('wd', 'M11 27l-1 3M17 27l-1 3M23 27l-1 3'), snow: cl + drops('wf', 'M11 28h.01M17 30h.01M23 28h.01'), storm: cl + drops('wr', 'M18 20l-4 5h4l-3 5'), fog: drops('wl', 'M6 11h20M4 16h24M7 21h18'), wind: drops('wl', 'M4 12h15a3 3 0 1 0-3-3M4 17h21a3 3 0 1 1-3 3M4 22h10') }[k] || ''}</svg>`;
};
const Section = {
  agenda(d) {
    const evs = Q.events(d), ts = Q.day(d).filter(t => t.time), now = new Date().getHours() * 60 + new Date().getMinutes();
    const all = [...evs.map(e => ({ s: e.allDay ? -1 : e.s, h: eventRow(e) })), ...ts.map(t => ({ s: T.min(t.time), h: taskRow(t) }))].sort((a, b) => a.s - b.s);
    if (d === D.of() && all.some(x => x.s >= 0)) { const i = all.findIndex(x => x.s > now); all.splice(i < 0 ? all.length : i, 0, { h: `<li class="now" data-k="now"><span>${T.str(now)}</span></li>` }); }
    const err = Cal.st.err ? `<p class="hint">${esc(Cal.st.err)} <button class="link" data-a="calRetry">Try again</button></p>` : '';
    return `<ul class="tasks">${all.map(x => x.h).join('')}</ul>${all.length ? '' : `<p class="hint">Nothing at a set time.</p>`}${err}`;
  },
  forecast(d) {
    if (d < D.of() || (!Cal.st.on && !S.brain.weather)) return null;
    if (!Cal.weather && !S.brain.weather) return Cal.st.pick === 'off' ? null : `<p class="hint">No weather calendar yet. <button class="link" data-a="wxHelp">Show me how to add one</button></p>`;
    const days = [0, 1, 2, 3, 4, 5, 6].map(i => D.add(d, i)).map(x => [x, Cal.forecast(x)]);
    if (!days.some(x => x[1])) return `<p class="hint">${Cal.st.loading ? 'Fetching the forecast…' : d === D.of() ? `${esc(Cal.weather?.name || 'The forecast')} has no forecast in it yet. Google can take a day to fill a new calendar.` : 'Too far ahead for a forecast.'}</p>`;
    return `<div class="wx">${days.map(([x, w]) => `<button data-a="day" data-v="${x}" aria-label="${D.fmt(x, { weekday: 'long' })}: ${w ? wxSay(w) : 'no forecast'}"><small>${x === D.of() ? 'Today' : D.fmt(x, { weekday: 'short' })}</small>${w ? sky(w.sky, 34) + `<b>${w.hi}°</b><i>${w.lo == null ? '' : w.lo + '°'}</i>` : '<b>–</b>'}</button>`).join('')}</div>`;
  },
  running(d) {
    const es = Q.events(d).filter(e => e.allDay); if (!es.length) return null;
    return `<ul class="run">${es.map(e => { const n = D.diff(e.to, d); return `<li class="h${e.hue}" data-k="${esc(e.id)}"><button data-a="event" data-id="${esc(e.id)}">${I(IC.cal, 20)}<span>${esc(e.title)}</span><i></i><small>${n > 0 ? plural(n, 'day') + ' left' : e.from < d ? 'Last day' : 'Today'}</small></button></li>`; }).join('')}</ul>`;
  },
  jotter: d => `<textarea id="jot-${d}" class="jot" data-i="jot" data-id="jot-${d}" rows="2" placeholder="Jot something down…" aria-label="Jotter">${esc(S.notes['jot-' + d]?.body)}</textarea>`,
  outstanding(d) {
    if (d !== D.of()) return null; const o = Q.overdue(); if (!o.length) return null;
    return taskList(o.slice(0, 6), { date: 1 }) + (o.length > 6 ? `<button class="link" data-a="openList" data-v="overdue">See all ${o.length}</button> ` : '') + '<button class="link" data-a="clearOut">Sort these out</button>';
  },
  tasks(d) {
    const desk = cfg().layout === 'desk', ts = Q.day(d).filter(t => desk || !t.time), open = ts.filter(t => !t.done), done = ts.filter(t => t.done);
    return taskList([...open, ...done], {}, `data-drop-day="${d}" data-drop-tray="${d}"`) + (ts.length ? '' : `<p class="hint">${d < D.of() ? 'Nothing was written here.' : 'No tasks for this day.'}</p>`) + loadLine(d) + `<button class="ghostrow" data-a="quick"><i></i><span>Add a task</span></button>`;
  },
  focus: d => `<div class="focus">${[['am', 'Morning'], ['pm', 'Afternoon'], ['eve', 'Evening']].map(([k, n]) => `<label><span>${n}</span><input id="f-${k}-${d}" data-c="focus" data-day="${d}" data-v="${k}" value="${esc(S.days[d]?.[k])}" placeholder="What matters?" autocomplete="off"></label>`).join('')}</div>`,
  habits(d) {
    const hs = Q.habits().filter(h => H.due(h, d));
    return (hs.length ? `<ul class="habits">${hs.map(h => habitRow(h, d)).join('')}</ul>` : `<p class="hint">${Q.habits().length ? 'No habits due.' : 'Track a number, minutes, money, a rating, or just a tick.'}</p>`) + `<button class="link" data-a="newHabit">Add a habit</button>`;
  },
  journal(d) {
    const js = vals('journal').filter(j => j.date === d).sort((a, b) => a.at.localeCompare(b.at));
    return `${js.map(j => `<div class="entry" data-k="${esc(j.id)}"><time>${esc(new Date(j.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))}</time><textarea id="j-${esc(j.id)}" data-c="journal" data-id="${esc(j.id)}" aria-label="Journal entry" rows="1">${esc(j.text)}</textarea></div>`).join('')}
      <form data-s="journal" class="entry new" data-k="new-${d}"><textarea id="jnew-${d}" name="text" rows="2" data-day="${d}" placeholder="Write in your journal…" aria-label="New journal entry"></textarea><button class="soft">Add entry</button></form>`;
  },
};
const amount = (h, v) => h.kind === 'money' ? '£' + (+v.toFixed(2)) : h.kind === 'time' ? T.dur(Math.round(v)) : (+v.toFixed(1)) + (h.unit ? ' ' + h.unit : '');
function habitRow(h, d) {
  const raw = (h.log || {})[d], tot = H.total(h, d), tg = H.target(h), pc = Math.min(100, tot / tg * 100), met = H.logged(h, d) && H.met(h, d), over = H.over(h, d), st = H.streak(h), id = `data-id="${esc(h.id)}" data-day="${d}"`;
  const wk = h.period === 'week' ? ' this week' : '';
  const label = raw === 's' ? 'Skipped' : h.kind === 'check' ? (h.period === 'week' ? `${tot} of ${tg}${wk}` : met ? 'Done' : 'Not yet') : `${amount(h, tot)} ${h.limit ? 'of ' + amount(h, tg) + ' limit' : 'of ' + amount(h, tg)}${wk}`;
  return `<li class="habit i${h.c || 1} ${met && !h.limit ? 'met' : ''} ${over ? 'over' : ''}" data-k="${esc(h.id)}"><button class="hname" data-a="habitLog" ${id}><span>${esc(h.name)}</span><small>${esc(label)}${st > 1 ? ` · ${st} ${h.period === 'week' ? 'week' : 'day'} streak` : ''}</small></button>
    ${h.kind === 'check' ? `<button class="tick" role="checkbox" aria-checked="${raw === 1}" data-a="habitTick" ${id} aria-label="${esc(h.name)}">${I(IC.tick, 15)}</button>` : btn('habitStep', 'minus', 'Less ' + esc(h.name), id + ' data-v="-1"') + btn('habitStep', 'plus', 'More ' + esc(h.name), id + ' data-v="1"')}
    <span class="bar"><i style="width:${pc}%"></i></span></li>`;
}

// ---------- daily ----------
function upNext(d) {
  const now = nowMin(), today = d === D.of();
  const all = [...Q.events(d).filter(e => !e.allDay).map(e => ({ s: e.s, e: e.e, title: e.title, sub: e.where, hue: 'h' + e.hue, a: 'event', id: e.id, ic: 'cal' })), ...Q.day(d).filter(t => t.time && !t.done).map(t => ({ s: T.min(t.time), e: T.min(t.time) + (t.dur || 30), title: t.title, sub: t.list, hue: '', a: 'edit', id: t.id, ic: 'tick' }))].sort((a, b) => a.s - b.s);
  const next = today ? all.find(x => x.s > now) : all[0], cur = today && all.find(x => x.s <= now && x.e > now), x = next || cur;
  const big = m => `${m >= 60 ? `<b>${Math.floor(m / 60)}</b> h ` : ''}${m % 60 || m < 60 ? `<b>${m % 60}</b> min` : ''}`;
  if (!x) return `<section class="card next"><h2>Up next</h2><p class="big0">${all.length || Q.day(d).length ? 'Nothing else timed' : 'A clear day'}</p><p class="hint">${plural(Q.day(d).filter(t => !t.done).length, 'task')} to do</p></section>`;
  return `<section class="card next ${x.hue}"><h2>${I(IC[x.ic], 18)} ${next ? (today ? 'Up next' : 'First up') : 'On now'} <small>${T.str(x.s)}</small></h2><button class="what" data-a="${x.a}" data-id="${esc(x.id)}"><b>${esc(x.title)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</button>${today ? `<p>${next ? 'Starts in' : 'Ends in'}</p><p class="count">${big(next ? x.s - now : x.e - now)}</p>` : `<p>Runs for</p><p class="count">${big(x.e - x.s)}</p>`}</section>`;
}
const pager = (a, cells) => `<nav class="pager" aria-label="Turn the page">${cells.map(([v, n, l, on, drop]) => `<button data-a="${a}" data-v="${v}" aria-current="${on ? 'date' : 'false'}" ${drop ? `data-drop-day="${drop}"` : ''}><b>${n}</b><small>${l}</small></button>`).join('')}</nav>`;
function Desk(d) {
  const c = cfg(), m = Q.mark(d), today = D.of();
  const secs = c.sections.filter(k => k !== 'agenda' && !c.hide.includes(k)).map(k => [k, Section[k](d)]).filter(x => x[1] != null);
  const card = ([k, h]) => { const shut = (c.shut || []).includes(k), n = k === 'outstanding' ? Q.overdue().length : k === 'tasks' ? Q.day(d).filter(t => !t.done).length : 0; return `<section class="card s-${k} ${shut ? 'shut' : ''}" data-k="${k}"><h2><button data-a="fold" data-v="${k}" aria-expanded="${!shut}">${SECTION[k]}${n ? ` <small>${n}</small>` : ''}</button></h2>${shut ? '' : h}</section>`; };
  return `<article class="desk" data-swipe><div class="dl">${upNext(d)}<section class="card tcard">${btn('mode', 'grow', 'Open the full timeline', 'data-v="time"')}${Grid(d)}</section></div>
    <div class="dr" id="dr"><header class="dhead"><span class="${d === today ? 'today' : ''}"><b>${+d.slice(8)}</b><small>${D.fmt(d, { month: 'short' })}</small></span><h1>${D.fmt(d, { weekday: 'long' })}</h1>${m ? `<button class="mark i${m.c}" data-a="tab" data-v="planner">${esc(m.cap || m.name)}</button>` : ''}${d !== today ? '<button class="soft" data-a="day" data-v="today">Today</button>' : ''}</header>${secs.map(card).join('')}</div>
    ${pager('day', [-1, 0, 1].map(i => { const x = D.add(d, i); return [x, +x.slice(8), D.fmt(x, { weekday: 'short' }), !i, x]; }))}</article>`;
}
function headline(d) {
  const open = Q.day(d).filter(t => !t.done).length, evs = Q.events(d).filter(e => !e.allDay), first = evs[0];
  if (!open && !evs.length) return Q.day(d).length ? 'Everything on this page is done' : 'Nothing planned yet';
  return [open && `${open} to do`, evs.length && `${plural(evs.length, 'event')}, the first at ${T.str(first.s)}`].filter(Boolean).join(' and ');
}
function strip(d) {
  const w = D.week(d, cfg().start);
  return `<nav class="strip" aria-label="Week">${[0, 1, 2, 3, 4, 5, 6].map(i => {
    const x = D.add(w, i), n = Q.day(x).filter(t => !t.done).length + Q.events(x).length, m = Q.mark(x);
    return `<button data-a="day" data-v="${x}" data-drop-day="${x}" class="${m ? 'i' + m.c + ' marked' : ''} ${x === D.of() ? 'today' : ''}" aria-current="${x === d ? 'date' : 'false'}" aria-label="${D.fmt(x, { weekday: 'long', day: 'numeric', month: 'long' })}, ${plural(n, 'item')}"><small>${D.fmt(x, { weekday: 'narrow' })}</small><b>${+x.slice(8)}</b><i class="${n ? 'dot' : ''}"></i></button>`;
  }).join('')}</nav>`;
}
function Daily() {
  if (cfg().layout === 'desk' && ui.mode !== 'time') return Desk(ui.day);
  const d = ui.day, c = cfg(), m = Q.mark(d), today = D.of(), gaz = c.layout === 'gazette', desk = c.layout === 'desk';
  const nav = `<div class="tools">${btn('shift', 'prev', 'Previous day', 'data-v="-1"')}${btn('shift', 'next', 'Next day', 'data-v="1"')}${d !== today ? '<button class="soft" data-a="day" data-v="today">Today</button>' : ''}<span class="gap"></span>${desk ? `<button class="soft" data-a="mode" data-v="plan">${I(IC.shrink, 16)} Back to the day</button>` : seg('mode', [['plan', 'Plan'], ['time', 'Timeline']], ui.mode, 'Day layout')}<button class="soft strong" data-a="planDay" aria-label="Plan your day">${I(IC.plan, 18)}<span> Plan your day</span></button></div>`;
  const badge = m ? `<button class="mark i${m.c}" data-a="tab" data-v="planner">${esc(m.name)}${m.cap ? ': ' + esc(m.cap) : ''}</button>` : '';
  const wk = D.fmt(d, { weekday: 'long' }), rest = D.fmt(d, { month: 'long', year: 'numeric' });
  const head = gaz
    ? `<header class="mast"><h1>${wk}</h1><p><span>${D.fmt(d, { day: 'numeric', month: 'long', year: 'numeric' })}</span><span>Week ${D.weekNo(d)}, day ${D.yearDay(d)}</span><span>${badge || (d === today ? 'Today’s edition' : relDay(d))}</span></p></header>`
    : `<header class="date"><span class="num ${d === today ? 'today' : ''}">${+d.slice(8)}</span><div><h1>${wk}</h1><p>${rest} · Week ${D.weekNo(d)} ${badge}</p></div></header>`;
  let body;
  if (ui.mode === 'time') body = Timeline(d);
  else {
    const secs = c.sections.filter(k => !c.hide.includes(k)).filter(k => k !== 'running').map(k => [k, Section[k](d)]).filter(x => x[1] != null);
    const html = ([k, h]) => { const n = k === 'outstanding' ? Q.overdue().length : k === 'tasks' ? Q.day(d).filter(t => !t.done && !t.time).length : 0; return `<section class="s-${k}" data-k="${k}"><h2>${SECTION[k]}${n ? ` <small>${n}</small>` : ''}</h2>${h}</section>`; };
    const left = secs.filter(([k]) => ['agenda', 'brief', 'meetings', 'outstanding', 'tasks'].includes(k)), right = secs.filter(x => !left.includes(x));
    body = gaz ? `<p class="lead">${headline(d)}</p><div class="cols">${secs.map(html).join('')}</div>` : `<div class="spread"><div class="leaf">${left.map(html).join('')}</div><div class="leaf">${right.map(html).join('')}</div></div>`;
  }
  return `<article class="daily ${gaz ? 'gaz' : ''}" data-swipe>${nav}${strip(d)}<div class="sheet">${head}${body}${c.scene === 'blank' || desk ? '' : scene(d)}</div></article>`;
}

// Cut-paper scenery: sun or moon sits where it would be right now; winter puts snow on the hills.
function scene(d) {
  const n = new Date(), h = d === D.of() ? n.getHours() + n.getMinutes() / 60 : 12, mo = +d.slice(5, 7), winter = mo === 12 || mo < 3;
  const half = 6 + 2.2 * Math.cos((D.yearDay(d) - 172) / 365 * 2 * Math.PI), rise = 12.3 - half, set = 12.3 + half, day = h >= rise && h <= set;
  const f = day ? (h - rise) / (set - rise) : ((h - set + 24) % 24) / (24 - set + rise), x = 80 + f * 840, y = 160 - Math.sin(f * Math.PI) * 78;
  const phase = ((D.diff(d, '2000-01-06') % 29.53) + 29.53) % 29.53 / 29.53, off = (phase < .5 ? -1 : 1) * (phase < .5 ? phase : 1 - phase) * 2 * 56;
  const tree = (x, y, s) => `<path d="M${x} ${y - 46 * s}l${15 * s} ${26 * s}h${-7 * s}l${11 * s} ${20 * s}h${-38 * s}l${11 * s} ${-20 * s}h${-7 * s}z"/>`;
  return `<svg class="scene ${day ? 'sun' : 'moon'} ${winter ? 'winter' : ''}" viewBox="0 0 1000 240" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Paper hills under the ${day ? 'sun' : 'moon'}">
    <defs><mask id="mn"><rect width="1000" height="240" fill="#fff"/><circle cx="${x + off}" cy="${y}" r="28" fill="#000"/></mask></defs>
    <circle class="orb" cx="${x}" cy="${y}" r="28" ${day ? '' : 'mask="url(#mn)"'}/>
    <g class="h1"><path d="M0 150C120 95 230 105 350 140S600 85 740 118 920 150 1000 110V240H0z"/></g>
    <g class="h2"><path d="M0 190C160 135 300 175 440 178S700 125 860 160 960 175 1000 165V240H0z"/>${tree(205, 172, .8)}${tree(236, 175, .6)}${tree(735, 150, .8)}${tree(705, 153, .6)}</g>
    <g class="h3"><path d="M0 205C180 215 260 185 430 200S760 225 1000 185V240H0z"/>${tree(505, 212, 1.1)}${tree(545, 214, .8)}${tree(905, 204, 1.2)}${tree(80, 214, 1)}</g></svg>`;
}

// Full-width hills behind the desk layout and Lists.
function backdrop() {
  const h = nowMin() / 60, day = h > 8 && h < 17, f = day ? (h - 8) / 9 : ((h - 17 + 24) % 24) / 15;
  return `<svg viewBox="0 0 1000 300" preserveAspectRatio="none" class="${day ? 'sun' : 'moon'}"><path class="w1" d="M0 74C90 40 210 48 330 66S560 96 640 104V300H0z"/><path class="w2" d="M0 170C190 176 330 150 520 116S840 40 1000 78V300H0z"/><path class="w3" d="M0 138C110 118 240 122 420 142S820 176 1000 134V300H0z"/><path class="w4" d="M0 178C130 142 330 148 540 176S860 206 1000 184V300H0z"/></svg><i class="${day ? 'sun' : 'moon'}" style="left:${8 + f * 78}%;bottom:${58 + Math.sin(f * Math.PI) * 60}%"></i>`;
}

// ---------- timeline ----------
const PX = 1; // pixels per minute
function Grid(d) {
  const c = cfg(), ts = Q.day(d), evs = Q.events(d);
  const blocks = Core.columns([
    ...evs.filter(e => !e.allDay).map(e => ({ s: e.s, e: Math.max(e.e, e.s + 24), ev: e })),
    ...ts.filter(t => t.time).map(t => ({ s: T.min(t.time), e: Math.min(1440, T.min(t.time) + Math.max(t.dur || 30, 24)), t })),
    ...ts.filter(t => !t.time && ui.drafts[t.id] != null).map(t => ({ s: ui.drafts[t.id], e: ui.drafts[t.id] + (t.dur || 30), t, draft: 1 })),
  ]);
  const box = b => {
    const len = b.e - b.s, pos = `top:${b.s * PX}px;height:${Math.max(23, len * PX - 2)}px;left:${b.col / b.cols * 100}%;width:calc(${100 / b.cols}% - 4px)`;
    if (b.ev) return `<button class="blk ev h${b.ev.hue} ${isPast(b.ev, d) ? 'past' : ''}" data-k="${esc(b.ev.id)}" style="${pos}" data-a="event" data-id="${esc(b.ev.id)}"><b>${esc(b.ev.title)}</b><small>${T.str(b.ev.s)}–${T.str(b.ev.e % 1440)}</small>${b.ev.where && len >= 60 ? `<em>${I(IC.map, 14)} ${esc(b.ev.where)}</em>` : ''}</button>`;
    return `<div class="blk tk ${b.draft ? 'draft' : ''} ${b.t.done ? 'done' : ''}" data-k="${esc(b.t.id)}" style="${pos}"><span class="grip" data-grip="${esc(b.t.id)}">${I(IC.grip, 16)}</span><button data-a="edit" data-id="${esc(b.t.id)}"><b>${esc(b.t.title)}</b><small>${T.str(b.s)}</small></button>${b.draft ? '' : `<span class="size" data-size="${esc(b.t.id)}"></span>`}</div>`;
  };
  return `<div class="grid" id="grid"><div class="hours" data-drop-time="${d}" data-a="gridNew" style="height:${1440 * PX}px"><span class="work" style="top:${T.min(c.from) * PX}px;height:${Math.max(0, T.min(c.to) - T.min(c.from)) * PX}px"></span>${Array.from({ length: 24 }, (_, h) => `<i style="top:${h * 60 * PX}px"><span>${Core.pad(h)}</span></i>`).join('')}
    ${d === D.of() ? `<em class="nowline" style="top:${nowMin() * PX}px"></em>` : ''}<div class="blks">${blocks.map(box).join('')}</div></div></div>`;
}
function Timeline(d) {
  const ts = Q.day(d), evs = Q.events(d), tray = ts.filter(t => !t.time && !t.done && ui.drafts[t.id] == null), nd = Object.keys(ui.drafts).length;
  return `<div class="tl"><section class="tray" data-drop-tray="${d}"><h2>Untimed ${tray.length ? `<small>${tray.length}</small>` : ''}</h2>${evs.filter(e => e.allDay).length ? `<ul class="tasks">${evs.filter(e => e.allDay).map(eventRow).join('')}</ul>` : ''}${taskList(tray, {})}
    <p class="hint">${tray.length ? 'Drag a task by its dots onto the grid, or let me pencil some times in.' : nd ? 'Pencilled in. Move them about, then keep or rub out.' : 'Drag a task here to clear its time.'}</p>
    <div class="row">${nd ? '<button class="solid" data-a="keepDrafts">Keep these times</button><button class="soft" data-a="dropDrafts">Rub out</button>' : tray.length ? '<button class="solid" data-a="suggest">Suggest times</button>' : ''}</div></section>${Grid(d)}</div>`;
}

// ---------- planner ----------
function Planner() {
  const p = ui.pdate, c = cfg(), v = ui.pview;
  const w = D.week(p, c.start), title = v === 'year' ? p.slice(0, 4) : v === 'week' || (v === 'habits' && ui.hspan === 'week') ? `${D.fmt(w, { day: 'numeric', month: 'short' })} to ${D.fmt(D.add(w, 6), { day: 'numeric', month: 'short', year: 'numeric' })}` : D.fmt(p, { month: 'long', year: 'numeric' });
  const opts = [...Q.lists().map(l => '@' + l), ...Q.tags().map(t => '#' + t)];
  const filt = (v === 'week' || v === 'month') && opts.length ? `<select id="filter" data-c="filter" aria-label="Filter"><option value="">Everything</option>${opts.map(o => `<option value="${esc(o)}" ${o === ui.filter ? 'selected' : ''}>${esc(o[0] === '@' ? o.slice(1) : o)}</option>`).join('')}</select>` : '';
  const k = v === 'habits' ? ui.hspan : v, at = i => k === 'week' ? D.add(w, 7 * i) : D.addMonths(D.month(p), k === 'year' ? 12 * i : i);
  const pg = pager('pgo', [-1, 0, 1].map(i => { const x = at(i); return k === 'week' ? [x, +x.slice(8), D.fmt(x, { month: 'short' }), !i] : k === 'month' ? [x, D.fmt(x, { month: 'short' }), x.slice(0, 4), !i] : [x, x.slice(0, 4), 'Year', !i]; }));
  return `<article class="planner"><div class="tools"><h1 class="cap">Planner</h1><span class="when">${title}</span><span class="gap"></span>${filt}${v === 'habits' ? seg('hspan', [['week', 'Week'], ['month', 'Month']], ui.hspan, 'Habit range') : ''}${seg('pview', [['week', 'Weekly'], ['month', 'Monthly'], ['year', 'Yearly'], ['habits', 'Habits']], v, 'Planner view')}</div>
    ${{ week: Week, month: Month, year: Year, habits: HabitGrid }[v]()}${pg}</article>`;
}
const mini = d => [
  ...(ui.filter ? [] : Q.events(d)).map(e => [e.allDay ? -1 : e.s, `<li class="mev h${e.hue}" data-k="${esc(e.id)}"><button data-a="event" data-id="${esc(e.id)}">${e.allDay ? '' : `<b>${T.str(e.s)}</b> `}${esc(e.title)}</button></li>`]),
  ...Q.day(d).filter(match).map(t => [t.time ? T.min(t.time) : 1441, `<li class="mtk ${t.done ? 'done' : ''}" data-k="${esc(t.id)}"><span class="grip" data-grip="${esc(t.id)}">${I(IC.grip, 14)}</span>${tick(t)}<button data-a="edit" data-id="${esc(t.id)}">${t.time ? `<b>${t.time}</b> ` : ''}${esc(t.title)}</button></li>`]),
].sort((a, b) => a[0] - b[0]).map(x => x[1]);
function Week() {
  const w = D.week(ui.pdate, cfg().start), today = D.of();
  const day = i => {
    const d = D.add(w, i), m = Q.mark(d), evs = ui.filter ? [] : Q.events(d), all = evs.filter(e => e.allDay);
    const rows = [...evs.filter(e => !e.allDay).map(e => [e.s, `<li class="wk h${e.hue} ${isPast(e, d) ? 'past' : ''}" data-k="${esc(e.id)}"><time>${hm(e.s)}</time>${I(IC.cal, 20)}<button data-a="event" data-id="${esc(e.id)}">${esc(e.title)}</button></li>`]),
      ...Q.day(d).filter(match).map(t => [t.time ? T.min(t.time) : 1441, `<li class="wk tsk ${t.done ? 'past' : ''}" data-k="${esc(t.id)}"><time>${t.time ? hm(T.min(t.time)) : `<span class="grip" data-grip="${esc(t.id)}">${I(IC.grip, 16)}</span>`}</time>${tick(t)}<button data-a="edit" data-id="${esc(t.id)}">${esc(t.title)}</button></li>`])].sort((a, b) => a[0] - b[0]);
    const f = d >= today && Cal.forecast(d);
    return `<section data-drop-day="${d}" class="${d === today ? 'today' : ''} ${m ? 'marked i' + m.c : ''}"><button class="wd" data-a="day" data-v="${d}" aria-label="${D.fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}"><b>${+d.slice(8)}</b><small>${D.fmt(d, { weekday: 'short' })}</small></button><div>${f ? `<span class="wday" role="img" aria-label="${wxSay(f)}">${sky(f.sky, 22)}${f.hi}°</span>` : ''}${m ? `<span class="mark i${m.c}">${esc(m.cap || m.name)}</span>` : ''}${all.map(e => `<button class="chip h${e.hue} ${e.to < today ? 'past' : ''}" data-a="event" data-id="${esc(e.id)}">${esc(e.title)}</button>`).join('')}${all.length || m ? '<hr>' : ''}<ul>${rows.map(r => r[1]).join('')}</ul><button class="addhere" data-a="newOn" data-v="${d}" aria-label="Add a task on ${D.fmt(d, { weekday: 'long' })}">${I(IC.plus, 16)}</button></div></section>`;
  };
  return `<div class="week"><div>${[0, 1, 2].map(day).join('')}</div><div>${[3, 4, 5, 6].map(day).join('')}</div></div>`;
}
function Month() {
  const first = D.month(ui.pdate), c = cfg(), g = D.week(first, c.start), rows = Math.ceil((D.diff(first, g) + D.dim(first)) / 7);
  return `<div class="month"><div class="dow">${[0, 1, 2, 3, 4, 5, 6].map(i => `<span>${D.fmt(D.add(g, i), { weekday: 'short' })}</span>`).join('')}</div><div class="cells">${Array.from({ length: rows * 7 }, (_, i) => {
    const d = D.add(g, i), m = Q.mark(d), it = mini(d);
    return `<section data-drop-day="${d}" class="${d === D.of() ? 'today' : ''} ${d.slice(0, 7) !== first.slice(0, 7) ? 'out' : ''} ${m ? 'marked i' + m.c : ''}"><button class="dn" data-a="day" data-v="${d}" aria-label="${D.fmt(d, { day: 'numeric', month: 'long' })}, ${plural(it.length, 'item')}">${+d.slice(8)}</button><ul>${it.slice(0, 3).join('')}</ul>${it.length > 3 ? `<button class="more" data-a="day" data-v="${d}">${it.length - 3} more</button>` : ''}<span class="dots">${'<i></i>'.repeat(Math.min(4, it.length))}</span></section>`;
  }).join('')}</div></div>`;
}
function Year() {
  const y = ui.pdate.slice(0, 4), c = cfg(), runs = [];
  const days = Object.keys(S.days).filter(d => d.startsWith(y) && Q.mark(d)).sort();
  days.forEach(d => { const m = Q.mark(d), l = runs.at(-1); if (l && l.id === m.id && l.cap === m.cap && D.add(l.b, 1) === d) l.b = d; else runs.push({ ...m, a: d, b: d }); });
  return `<div class="brush"><p>${ui.brush ? 'Drag across days to paint them.' : 'Pick a colour, then drag across days.'}</p><div class="row">${c.intents.map(i => `<button class="mark i${i.c}" data-a="brush" data-v="${i.id}" aria-pressed="${ui.brush === i.id}">${esc(i.name)}</button>`).join('')}<button class="mark" data-a="brush" data-v="rub" aria-pressed="${ui.brush === 'rub'}">Rub out</button></div>${ui.brush && ui.brush !== 'rub' ? `<input id="cap" data-i="cap" value="${esc(ui.cap)}" placeholder="Caption, such as Lisbon" aria-label="Caption" autocomplete="off">` : ''}</div>
    <div class="year ${ui.brush ? 'painting' : ''}">${Array.from({ length: 12 }, (_, i) => {
      const f = `${y}-${Core.pad(i + 1)}-01`, lead = (D.dow(f) - c.start + 7) % 7;
      return `<section><h2><button data-a="openMonth" data-v="${f}">${D.fmt(f, { month: 'long' })}</button></h2><div>${'<i></i>'.repeat(lead)}${Array.from({ length: D.dim(f) }, (_, n) => { const d = D.add(f, n), m = Q.mark(d), k = Q.day(d).length; return `<button data-a="yday" data-v="${d}" data-paint="${d}" class="${m ? 'marked i' + m.c : ''} ${d === D.of() ? 'today' : ''} ${k ? 'busy' : ''}" title="${D.fmt(d, { day: 'numeric', month: 'long' })}${m ? ', ' + esc(m.cap || m.name) : ''}">${n + 1}</button>`; }).join('')}</div></section>`;
    }).join('')}</div>${runs.length ? `<section class="runs"><h2>Highlights</h2><ul>${runs.map(r => `<li><button data-a="day" data-v="${r.a}"><span class="mark i${r.c}">${esc(r.name)}</span> ${D.fmt(r.a, { day: 'numeric', month: 'short' })}${r.a === r.b ? '' : ' to ' + D.fmt(r.b, { day: 'numeric', month: 'short' })}${r.cap ? ` <b>${esc(r.cap)}</b>` : ''}</button></li>`).join('')}</ul></section>` : ''}`;
}
function HabitGrid() {
  const wk = ui.hspan === 'week', a = wk ? D.week(ui.pdate, cfg().start) : D.month(ui.pdate), n = wk ? 7 : D.dim(a), hs = Q.habits(), ds = Array.from({ length: n }, (_, i) => D.add(a, i));
  if (!hs.length) return `<div class="empty"><h2>No habits yet</h2><p>Pick one to start. You can change every detail.</p><div class="row">${TEMPLATES.map((t, i) => `<button class="soft" data-a="template" data-v="${i}">${esc(t.name)}</button>`).join('')}</div></div>`;
  return `<div class="scroll"><table class="hgrid ${wk ? 'bywk' : ''}"><thead><tr><th class="name">Habit</th>${ds.map(d => `<th class="${d === D.of() ? 'today' : ''}">${wk ? D.fmt(d, { weekday: 'narrow' }) + '<br>' : ''}${+d.slice(8)}</th>`).join('')}</tr></thead><tbody>${hs.map(h => `<tr class="i${h.c || 1}" data-k="${esc(h.id)}"><th class="name"><button data-a="editHabit" data-id="${esc(h.id)}">${esc(h.name)}<small>${H.streak(h) ? 'Streak ' + H.streak(h) : h.period === 'week' ? 'Weekly' : 'Daily'}</small></button></th>${ds.map(d => {
    const v = (h.log || {})[d], due = H.due(h, d), tg = H.target(h), frac = typeof v === 'number' ? (h.period === 'week' || h.kind === 'check' ? 1 : Math.min(1, v / tg)) : 0, ov = typeof v === 'number' && H.over(h, d);
    return `<td><button class="cell ${due ? '' : 'nodue'} ${v === 's' ? 'skip' : ''} ${ov ? 'over' : ''}" style="--f:${Math.round(frac * 100)}%" data-a="${h.kind === 'check' ? 'habitTick' : 'habitLog'}" data-id="${esc(h.id)}" data-day="${d}" ${d > D.of() ? 'disabled' : ''} aria-label="${esc(h.name)}, ${D.fmt(d, { day: 'numeric', month: 'short' })}: ${v === 's' ? 'skipped' : v == null ? 'nothing' : v}">${v === 's' ? '–' : typeof v === 'number' ? (h.kind === 'check' ? '✓' : +v.toFixed(1)) : ''}</button></td>`;
  }).join('')}</tr>`).join('')}</tbody></table></div><button class="soft" data-a="newHabit">${I(IC.plus, 16)} Add a habit</button>`;
}
const TEMPLATES = [
  { name: 'Exercise', kind: 'time', target: 150, step: 15, period: 'week', c: 2 }, { name: 'Water', kind: 'number', unit: 'glasses', target: 8, step: 1, period: 'day', c: 3 }, { name: 'Read', kind: 'check', target: 1, period: 'day', c: 1 },
  { name: 'Sleep', kind: 'number', unit: 'hours', target: 8, step: .5, period: 'day', c: 5 }, { name: 'Mood', kind: 'rating', target: 3, step: 1, period: 'day', c: 4 }, { name: 'Takeaway spend', kind: 'money', target: 25, step: 5, period: 'week', limit: true, c: 4 },
];

// ---------- lists ----------
const LISTS = { overdue: ['Outstanding', Q.overdue], loose: ['Unscheduled', Q.loose], upcoming: ['Upcoming', () => vals('tasks').filter(t => !t.done && !t.aside && dayOf(t) >= D.of()).sort((a, b) => dayOf(a).localeCompare(dayOf(b)) || byOrder(a, b))], to: ['Promised', () => vals('tasks').filter(t => !t.done && !t.aside && t.to).sort((a, b) => (dayOf(a) || '9').localeCompare(dayOf(b) || '9'))], wait: ['Waiting on others', () => vals('tasks').filter(t => !t.done && !t.aside && t.wait).sort((a, b) => (dayOf(a) || '9').localeCompare(dayOf(b) || '9'))], aside: ['Set aside', Q.aside], done: ['Done', () => vals('tasks').filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')).slice(0, 200)], log: ['Decisions and wins', () => vals('log').sort((a, b) => (b.at || '').localeCompare(a.at || ''))] };
function listItems(k) {
  if (LISTS[k]) return LISTS[k][1]();
  const v = k.slice(1); return vals('tasks').filter(t => !t.done && (k[0] === '#' ? (t.tags || []).includes(v) : t.list === v)).sort((a, b) => (dayOf(a) || '9').localeCompare(dayOf(b) || '9') || byOrder(a, b));
}
function Lists() {
  const cur = ui.list, ts = listItems(cur), name = LISTS[cur]?.[0] || (cur[0] === '#' ? cur : cur.slice(1));
  const link = (k, n) => `<button data-a="openList" data-v="${esc(k)}" aria-current="${k === cur}">${esc(n)}${k === 'done' || k === 'log' ? '' : `<small>${listItems(k).length || ''}</small>`}</button>`;
  let body;
  if (cur === 'overdue') {
    const g = [['Yesterday', 1, 1], ['Earlier this week', 2, 7], ['This past month', 8, 31], ['Older', 32, 1e9]].map(([n, a, b]) => [n, ts.filter(t => { const x = D.diff(D.of(), dayOf(t)); return x >= a && x <= b; })]).filter(x => x[1].length);
    body = g.map(([n, x]) => `<section data-k="${n}"><h2>${n} <small>${x.length}</small></h2>${taskList(x, { date: 1 })}</section>`).join('');
  } else if (cur === 'log') body = `<ul class="news log">${ts.map(x => `<li data-k="${esc(x.id)}"><b>${esc(x.text)}</b><small>${[LOGS[x.kind] || 'Note', relDay(x.date), x.list, x.source].filter(Boolean).map(esc).join(' · ')}</small>${btn('delLog', 'bin', 'Delete', `data-id="${esc(x.id)}"`)}</li>`).join('')}</ul>`;
  else if (cur[0] === '@') body = [['Overdue', t => !t.wait && dayOf(t) && dayOf(t) < D.of()], ['Coming up', t => !t.wait && dayOf(t) >= D.of()], ['No date', t => !t.wait && !dayOf(t) && !t.aside], ['Waiting on others', t => t.wait && !t.aside], ['Set aside', t => t.aside]].map(([n, f]) => [n, ts.filter(f)]).filter(x => x[1].length).map(([n, x]) => `<section data-k="${n}"><h2>${n} <small>${x.length}</small></h2>${taskList(x, { date: 1 })}</section>`).join('');
  else body = taskList(ts, { date: 1 });
  const none = { overdue: 'Nothing has slipped. Lovely.', loose: 'Every task has a home.', upcoming: 'Nothing ahead yet.', aside: 'Nothing set aside. Use it for "not now" without the guilt.', done: 'Finished tasks land here.', to: 'Nothing promised to anyone.', wait: 'Nobody owes you anything.', log: 'Decisions, wins, risks and feedback from your meetings land here.' }[cur] || 'Nothing open here.';
  return `<article class="lists"><nav class="side" aria-label="Lists"><h1 class="cap">Lists</h1>${link('overdue', 'Outstanding')}<h2>Smart lists</h2>${Object.entries(LISTS).filter(([k]) => k !== 'overdue').map(([k, v]) => link(k, v[0])).join('')}${Q.lists().length ? '<h2>Lists</h2>' + Q.lists().map(l => link('@' + l, l)).join('') : ''}${Q.tags().length ? '<h2>Tags</h2>' + Q.tags().map(t => link('#' + t, '#' + t)).join('') : ''}</nav><div class="main"><header class="ptitle"><h1>${esc(name)}</h1></header>${body}${ts.length ? '' : `<p class="hint">${none}</p>`}${cur === 'overdue' && ts.length ? '<button class="solid" data-a="clearOut">Sort these out one by one</button>' : ''}</div></article>`;
}

// ---------- notes ----------
const ago = iso => { const m = Math.round((Date.now() - new Date(iso)) / 6e4), n = (x, w) => plural(x, w) + ' ago'; return m < 1 ? 'Just now' : m < 60 ? n(m, 'minute') : m < 1440 ? n(Math.floor(m / 60), 'hour') : m < 43200 ? n(Math.floor(m / 1440), 'day') : m < 525600 ? n(Math.floor(m / 43200), 'month') : n(Math.floor(m / 525600), 'year'); };
const noteName = n => n.title || (n.id.startsWith('jot-') ? D.fmt(n.id.slice(4), { weekday: 'short', day: 'numeric', month: 'short' }) : 'Untitled');
function Notes() {
  const q = ui.nq.toLowerCase(), n = S.notes[ui.note], full = vals('notes').filter(x => x.body || x.title || !x.id.startsWith('jot-'));
  const inB = x => !ui.book || (ui.book === '~' ? !x.book : x.book === ui.book), ns = full.filter(x => inB(x) && (!q || (noteName(x) + ' ' + x.body + ' ' + (x.tags || []).join(' ')).toLowerCase().includes(q))).sort((a, b) => !!b.pin - !!a.pin || b.at.localeCompare(a.at));
  const bk = (v, ic, l, c) => `<li><button data-a="bookOpen" data-v="${esc(v)}" aria-current="${ui.book === v}">${I(IC[ic])}<span>${esc(l)}</span><small>${c}</small>${I(IC.next, 16)}</button></li>`;
  const side = `<div class="nindex"><div class="tools"><h1 class="cap">Notes</h1><span class="gap"></span><button class="add" data-a="newNote" aria-label="New note">${I(IC.plus)}</button></div>
    <ul class="group"><li class="srch">${I(IC.search)}<input id="nq" type="search" data-i="nq" value="${esc(ui.nq)}" placeholder="Search" aria-label="Search notes"></li>${bk('~', 'inbox', 'Inbox', full.filter(x => !x.book).length)}${Q.books().map(b => bk(b, 'notes', b, full.filter(x => x.book === b).length)).join('')}</ul>
    <h2>${ui.book ? `${esc(ui.book === '~' ? 'Inbox' : ui.book)} <button class="link" data-a="bookOpen" data-v="">Show all</button>` : q ? 'Found' : 'Recent'}</h2>
    ${ns.length ? `<ul class="group">${ns.map(x => `<li data-k="${esc(x.id)}"><button data-a="note" data-id="${esc(x.id)}">${I(IC[x.pin ? 'pin' : 'daily'])}<span>${esc(noteName(x))}</span><small>${ago(x.at)}</small></button></li>`).join('')}</ul>` : `<p class="hint">${q ? 'No notes match.' : 'No notes here yet.'}</p>`}</div>`;
  const ts = n ? vals('tasks').filter(t => t.noteId === n.id).sort(byOrder) : [];
  const ed = n ? `<div class="main ed" data-k="ed-${esc(n.id)}"><div class="tools"><button class="soft back" data-a="note" data-id="">${I(IC.prev, 16)} Notes</button><span class="gap"></span>${btn('pinNote', 'pin', n.pin ? 'Unpin' : 'Pin', `aria-pressed="${!!n.pin}"`)}${btn('delNote', 'bin', 'Delete note')}</div>
    <input id="n-title" class="ntitle" data-i="note" data-v="title" value="${esc(n.title)}" placeholder="Title" aria-label="Title"><div class="row two"><input id="n-book" list="books" data-i="note" data-v="book" value="${esc(n.book)}" placeholder="Notebook" aria-label="Notebook"><input id="n-tags" data-i="note" data-v="tags" value="${esc((n.tags || []).join(' '))}" placeholder="Tags" aria-label="Tags"></div><datalist id="books">${Q.books().map(b => `<option value="${esc(b)}">`).join('')}</datalist>
    <textarea id="n-body" data-i="note" data-v="body" placeholder="Write here. Start a line with [] to make it a real task." aria-label="Note">${esc(n.body)}</textarea>${ts.length ? `<h2>Tasks in this note</h2>${taskList(ts, { date: 1, note: 1 })}` : ''}</div>`
    : '';
  return `<article class="notes">${n ? ed : side}</article>`;
}

// ---------- journal ----------
function Journal() {
  const today = D.of(), ds = new Set([today, ...vals('journal').map(j => j.date), ...Object.keys(S.days).filter(d => S.days[d].am || S.days[d].pm || S.days[d].eve), ...vals('habits').flatMap(h => Object.keys(h.log || {}))]);
  const done = {}; vals('tasks').forEach(t => { if (t.done && t.doneAt) { const d = D.of(new Date(t.doneAt)); done[d] = (done[d] || 0) + 1; ds.add(d); } });
  const list = [...ds].filter(d => d <= today).sort().reverse();
  return `<article class="jrnl"><div class="tools"><h1 class="cap">Journal</h1></div>${list.slice(0, ui.jn).map(d => {
    const stats = [...(done[d] ? [[done[d], 'Done', 1]] : []), ...Q.habits().filter(h => H.val(h, d) != null).map(h => [h.kind === 'check' ? '✓' : amount({ ...h, unit: '' }, H.val(h, d)).trim(), h.name, h.kind === 'check' || h.period === 'week' ? 1 : Math.min(1, H.val(h, d) / H.target(h))])].slice(0, 6), y = S.days[d] || {};
    return `<section data-k="${d}" class="${d === today ? 'today' : ''}"><div class="jd"><button class="jh" data-a="day" data-v="${d}"><b>${+d.slice(8)}</b><span><small>${D.fmt(d, { month: 'long', ...(d.slice(0, 4) !== today.slice(0, 4) && { year: 'numeric' }) })}</small>${D.fmt(d, { weekday: 'long' })}</span></button><div class="stats">${stats.map(([v, l, f]) => `<span><b>${esc(v)}</b><small>${esc(l)}</small><i style="--f:${Math.round(f * 100)}%"></i></span>`).join('') || '<small class="hint">Nothing logged</small>'}</div>${[y.am, y.pm, y.eve].filter(Boolean).map(x => `<p class="hint">${esc(x)}</p>`).join('')}</div><div class="je">${Section.journal(d).replace('Write in your journal…', d === today ? 'Add a moment from today…' : 'Add a memory to this day…')}</div></section>`;
  }).join('')}${list.length > ui.jn ? '<button class="soft" data-a="older">Show older days</button>' : ''}</article>`;
}

// ---------- lens: one ribbon per calendar, fatter with more of the day left ----------
const leftToday = id => Cal.on(D.of(), Cal.st.cals.map(c => c.id).filter(x => x !== id)).filter(e => !e.allDay).reduce((n, e) => n + Math.max(0, e.e - Math.max(e.s, nowMin())), 0);
function Lens(size) {
  const cs = Cal.plain().filter(c => !hid().includes(c.id)).slice(0, 14), n = Math.max(cs.length, 7);
  return `<svg viewBox="-50 -50 100 100" width="${size}" height="${size}" aria-hidden="true">${Array.from({ length: n }, (_, i) => { const c = cs[i], on = c && leftToday(c.id); return `<path class="${c ? 'h' + Cal.st.cals.indexOf(c) % 8 : 'off'}" transform="rotate(${i * 360 / n})" d="${on ? 'M-3-45C10-49 17-35 9-26 6-22 5-19 2-16 3-23-14-38-3-45z' : 'M-2-44C9-43 17-36 19-25 14-33 7-39-2-40-5-41-5-44-2-44z'}"/>`; }).join('')}</svg>`;
}

// ---------- sheets ----------
const field = (l, h) => `<label class="f"><span>${l}</span>${h}</label>`;
const sel = (k, opts, v) => `<select id="d-${k}" data-d="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(a) === String(v ?? '') ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
const inp = (k, v, type = 'text', more = '') => `<input id="d-${k}" data-d="${k}" type="${type}" value="${esc(v)}" ${more} autocomplete="off">`;
const Sheet = {
  weather: ({ d, link }) => `<h2>Add a weather calendar</h2><p>Your planner reads the forecast from a free calendar you subscribe to in Google. Do this on a computer: Google's phone app can't add one.</p><ol class="steps"><li>${field('Your town, with its country so you get the right one', `<input id="d-town" data-d="town" value="${esc(d.town)}" placeholder="Leeds, GB" autocomplete="off">`)}<button class="solid" data-a="wxLink">Copy my link</button>${link ? `<input id="wx-link" class="wxl" readonly value="${esc(link)}" aria-label="Your weather link">` : ''}</li><li>Open <a href="https://calendar.google.com/calendar/r/settings/addbyurl" target="_blank" rel="noopener">Google Calendar, Add by URL</a>, paste the link and choose Add calendar.</li><li>Come back here and choose Check again.</li></ol><p class="hint">The forecast is from <a href="https://weather-in-calendar.com/" target="_blank" rel="noopener">Weather in Calendar</a>. Google decides when to refresh it, so use it to plan the week, not to dodge the next shower.</p><footer><button class="soft" data-a="wxCheck">Check again</button></footer>`,
  lens() {
    const c = cfg(), tg = (k, ic, l) => `<button class="tog" data-a="flip" data-v="${k}" aria-pressed="${!c.hide.includes(k)}">${I(IC[ic], 18)} ${l}</button>`, act = (a, ic, l) => `<button data-a="${a}">${I(IC[ic], 24)}<span>${l}</span></button>`;
    return `<div class="lhead">${Lens(96)}<div><h2>Lens</h2><p class="hint">One ribbon per calendar. The fat ones still have something on today.</p></div></div><div class="row">${Cal.st.cals.length ? `<button class="tog" data-a="soloMode" aria-pressed="${!!(ui.sheet.solo || ui.solo)}">Solo</button>` : ''}${tg('tasks', 'lists', 'To do')}${tg('habits', 'repeat', 'Habits')}</div>
      ${Cal.st.cals.length ? `<p class="hint">${ui.sheet.solo || ui.solo ? 'Tap a calendar to see only that one.' : 'Tap a calendar to show or hide it.'}</p><div class="cals">${Cal.plain().map(x => { const i = Cal.st.cals.indexOf(x); const m = leftToday(x.id); return `<button class="h${i % 8}" data-a="calTap" data-id="${esc(x.id)}" aria-pressed="${!hid().includes(x.id)}"><i></i><span>${esc(x.name)}</span><small>${m ? T.dur(m) : '–'}</small></button>`; }).join('')}</div>` : `<p class="hint">${esc(Cal.st.err || (Cal.available ? 'Loading your calendars…' : 'Your calendars show up here when you open this in Claude.'))}${Cal.st.err ? ' <button class="link" data-a="calRetry">Try again</button>' : ''}</p>`}
      <div class="acts">${act('planDay', 'inbox', 'Plan your day')}${act('clearOut', 'bin', 'Clear-out')}${act('shutDay', 'tick', 'Close the day')}${act('planSuggest', 'clock', 'Suggest times')}${act('hear', 'speak', 'Hear summary')}${act('copyDay', 'copy', 'Copy day')}${act('search', 'search', 'Search')}${act('settings', 'cog', 'Settings')}</div>`;
  },
  task({ d, isNew }) {
    return `<h2>${isNew ? 'New task' : 'Edit task'}</h2><form data-s="task">${inp('title', d.title, 'text', 'placeholder="What needs doing?" aria-label="Task" class="big" required')}
      ${(d.log || []).length ? `<h3>Updates</h3><ul class="news">${d.log.slice(-6).reverse().map(x => `<li><span>${esc(x.text)}</span><small>${[x.source || (x.by === 'me' ? 'You' : 'Claude'), x.at && !x.source && ago(x.at).toLowerCase()].filter(Boolean).map(esc).join(', ')}</small></li>`).join('')}</ul>` : ''}${isNew ? '' : inp('upd', d.upd, 'text', 'placeholder="Add an update" aria-label="Add an update"')}
      <div class="two">${field('Do it on', inp('date', d.date, 'date'))}${field('Due by', inp('due', d.due, 'date'))}${field('Time', inp('time', d.time, 'time'))}${field('Minutes', inp('dur', d.dur, 'number', 'min="5" max="1440" step="5" inputmode="numeric"'))}${field('Priority', sel('pri', PRI.map((x, i) => [i, x]), d.pri || 0))}${field('Repeats', sel('repeat', [['', 'Never'], ['daily', 'Daily'], ['weekdays', 'Weekdays'], ['weekly', 'Weekly'], ['fortnightly', 'Fortnightly'], ['monthly', 'Monthly'], ['yearly', 'Yearly']], d.repeat))}${field('List', inp('list', d.list, 'text', 'list="ls" placeholder="None"'))}${Topics.all().length ? field('Topic', sel('topic', [['', 'Not sorted'], ...Topics.all().map(t => [esc(t.id), esc(t.area.name + ': ' + t.name)])], d.topic)) : ''}${field('Promised to', inp('to', d.to, 'text', 'placeholder="Nobody"'))}${field('Whose move', sel('wait', [['', 'Mine'], ['1', 'Waiting on someone']], d.wait))}</div><datalist id="ls">${Q.lists().map(l => `<option value="${esc(l)}">`).join('')}</datalist>
      ${field('Tags', inp('tags', d.tags, 'text', 'placeholder="work home"'))}${field('Subtasks, one per line', `<textarea id="d-subs" data-d="subs" rows="3">${esc(d.subs)}</textarea>`)}${field('Notes', `<textarea id="d-notes" data-d="notes" rows="3">${esc(d.notes)}</textarea>`)}
      <footer>${isNew ? '' : `<button type="button" class="soft warn" data-a="delTask" data-id="${esc(d.id)}">Delete</button><button type="button" class="soft" data-a="asideTask" data-id="${esc(d.id)}">${S.tasks[d.id]?.aside ? 'Bring back' : 'Set aside'}</button><button type="button" class="tog" data-a="aimItem" data-id="${esc(d.id)}" aria-pressed="${Aim.on(d.id)}">Moves the objective</button>`}<span class="gap"></span><button class="solid">Save</button></footer></form>`;
  },
  event({ id }) {
    const e = Cal.get(id); if (!e) return '<h2>Event</h2><p>This event is no longer loaded.</p>';
    const safe = u => /^https:\/\//.test(u);
    return `<h2>${esc(e.title)}</h2><p>${D.fmt(e.from, { weekday: 'long', day: 'numeric', month: 'long' })}${e.to !== e.from ? ' to ' + D.fmt(e.to, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}${e.allDay ? ', all day' : `, ${T.str(e.s)} to ${T.str(e.e % 1440)}`}</p>${e.where ? `<p>${esc(e.where)}</p>` : ''}<p class="hint">${esc(Cal.st.cals.find(c => c.id === e.cal)?.name)}</p>${eventContext(e)}<footer>${safe(e.join) ? `<a class="solid" href="${esc(e.join)}" target="_blank" rel="noopener">Join call</a>` : ''}${e.where && !safe(e.where) ? `<a class="soft" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(e.where)}" target="_blank" rel="noopener">Map</a>` : ''}${safe(e.link) ? `<a class="soft" href="${esc(e.link)}" target="_blank" rel="noopener">Open in Google Calendar</a>` : ''}<button class="soft" data-a="eventTask" data-id="${esc(id)}">Add a prep task</button></footer>`;
  },
  habit({ d, isNew }) {
    const num = d.kind !== 'check';
    return `<h2>${isNew ? 'New habit' : 'Edit habit'}</h2>${isNew ? `<div class="row">${TEMPLATES.map((t, i) => `<button class="soft" data-a="template" data-v="${i}">${esc(t.name)}</button>`).join('')}</div>` : ''}<form data-s="habit">${inp('name', d.name, 'text', 'placeholder="Habit name" aria-label="Habit name" class="big" required')}
      <div class="two">${field('Track', sel('kind', [['check', 'A tick'], ['number', 'A number'], ['time', 'Minutes'], ['money', 'Money'], ['rating', 'A rating']], d.kind))}${field('Measured', sel('period', [['day', 'Each day'], ['week', 'Across the week']], d.period))}
      ${num || d.period === 'week' ? field(num ? 'Target' : 'Days a week', inp('target', d.target, 'number', 'min="0" step="any" inputmode="decimal"')) : ''}${num ? field('Step', inp('step', d.step, 'number', 'min="0" step="any" inputmode="decimal"')) : ''}${d.kind === 'number' ? field('Unit', inp('unit', d.unit, 'text', 'placeholder="pages"')) : ''}${num ? field('Target is a', sel('limit', [['', 'Goal to reach'], ['1', 'Limit to stay under']], d.limit ? '1' : '')) : ''}${field('Colour', sel('c', [[1, 'Yellow'], [2, 'Blue'], [3, 'Teal'], [4, 'Red'], [5, 'Violet']], d.c))}</div>
      ${d.period === 'week' ? '' : `<fieldset class="days"><legend>On</legend>${['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((x, i) => `<button type="button" data-a="habitDay" data-v="${i}" aria-pressed="${!d.days?.length || d.days.includes(i)}">${x}</button>`).join('')}</fieldset>`}
      <footer>${isNew ? '' : `<button type="button" class="soft warn" data-a="delHabit" data-id="${esc(d.id)}">Delete with history</button>`}<span class="gap"></span><button class="solid">Save</button></footer></form>`;
  },
  hlog({ id, day, d }) {
    const h = S.habits[id]; if (!h) return '';
    return `<h2>${esc(h.name)}</h2><p>${relDay(day)}</p><form data-s="hlog">${h.kind === 'check' ? '' : field({ time: 'Minutes', money: 'Pounds', rating: 'Rating' }[h.kind] || h.unit || 'Amount', inp('v', d.v, 'number', 'min="0" step="any" inputmode="decimal" class="big"'))}<footer><button type="button" class="soft" data-a="editHabit" data-id="${esc(id)}">Edit habit</button><button type="button" class="soft" data-a="habitSkip" data-id="${esc(id)}" data-day="${day}">${(h.log || {})[day] === 's' ? 'Undo skip' : 'Skip this day'}</button><span class="gap"></span>${h.kind === 'check' ? '' : '<button class="solid">Save</button>'}</footer></form>`;
  },
  search({ q }) {
    const s = q.trim().toLowerCase(), hit = x => x.toLowerCase().includes(s);
    const ts = s ? vals('tasks').filter(t => hit(t.title + ' ' + (t.notes || '') + ' ' + (t.list || '') + ' ' + (t.to || '') + ' ' + (t.tags || []).map(x => '#' + x).join(' '))).slice(0, 30) : [], ns = s ? vals('notes').filter(n => hit(n.title + ' ' + n.body)).slice(0, 15) : [], ls = s ? vals('log').filter(x => hit(x.text)).slice(0, 15) : [], js = s ? vals('journal').filter(j => hit(j.text)).slice(0, 15) : [];
    return `<h2>Search</h2><input id="q" type="search" data-i="q" value="${esc(q)}" class="big" placeholder="Tasks, notes, journal, decisions" aria-label="Search everything">${ts.length ? `<h3>Tasks</h3>${taskList(ts, { date: 1 })}` : ''}${ls.length ? `<h3>Decisions and wins</h3><ul class="found">${ls.map(x => `<li><button data-a="openList" data-v="log"><b>${LOGS[x.kind] || 'Note'}</b> ${esc(x.text)}</button></li>`).join('')}</ul>` : ''}${ns.length ? `<h3>Notes</h3><ul class="found">${ns.map(n => `<li><button data-a="note" data-id="${esc(n.id)}"><b>${esc(n.title || 'Untitled')}</b> ${esc((n.body || '').slice(0, 80))}</button></li>`).join('')}</ul>` : ''}${js.length ? `<h3>Journal</h3><ul class="found">${js.map(j => `<li><button data-a="day" data-v="${j.date}"><b>${relDay(j.date)}</b> ${esc(j.text.slice(0, 90))}</button></li>`).join('')}</ul>` : ''}${s && !ts.length && !ns.length && !js.length && !ls.length ? '<p class="hint">Nothing found.</p>' : ''}`;
  },
  settings({ d }) {
    const c = cfg(), opt = (k, o) => seg('set', o.map(([v, n]) => [k + ':' + v, n]), k + ':' + c[k], k);
    return `<h2>Settings</h2><h3>Daily design</h3>${opt('layout', [['desk', 'Desk'], ['page', 'Page'], ['gazette', 'Gazette']])}<h3>Paper</h3><div class="papers">${Object.entries(PAPERS).map(([k, n]) => `<button data-a="set" data-v="paper:${k}" data-paper="${k}" aria-pressed="${c.paper === k}">${n}</button>`).join('')}</div><h3>Home photo</h3>${opt('photo', [['day', 'New each day'], ['hour', 'Each hour'], ['stay', 'Keep this one'], ['off', 'None']])}<h3>Weather for</h3>${field('Your town, with its country', `<input id="town" data-c="setv" data-v="town" value="${esc(c.town || S.brain.weather?.place)}" placeholder="Leeds, GB" autocomplete="off">`)}<p class="hint">A new town shows after the next sync.</p><h3>Scenery</h3>${opt('scene', [['hills', 'Paper hills'], ['blank', 'Blank']])}
      <h3>Daily sections</h3><ul class="secs">${c.sections.map((k, i) => `<li data-k="${k}"><label><input type="checkbox" data-c="section" data-v="${k}" ${c.hide.includes(k) ? '' : 'checked'}> ${SECTION[k]}</label>${i ? btn('secUp', 'prev', 'Move ' + SECTION[k] + ' up', `data-v="${k}"`) : ''}</li>`).join('')}</ul>
      <h3>Working hours</h3><div class="two">${field('From', `<input id="s-from" type="time" data-c="setv" data-v="from" value="${c.from}">`)}${field('To', `<input id="s-to" type="time" data-c="setv" data-v="to" value="${c.to}">`)}</div><h3>Week starts</h3>${opt('start', [[0, 'Monday'], [6, 'Sunday']])}
      <h3>Areas of life</h3><p class="hint">The branches on your map, up to six. Renaming one renames its list too.</p><div class="two">${[...Areas.all(), ...(Areas.all().length < 6 ? [{ id: '', name: '' }] : [])].map(a => `<input id="ar-${esc(a.id)}" data-c="area" data-v="${esc(a.id)}" value="${esc(a.name)}" placeholder="Add an area" aria-label="${a.id ? 'Area' : 'Add an area'}">`).join('')}</div>${Areas.all().map(a => `<h4>Topics in ${esc(a.name)}</h4><div class="two">${[...(a.topics || []), ...((a.topics || []).length < 6 ? [{ id: '', name: '' }] : [])].map(t => `<input id="tn-${esc(a.id)}-${esc(t.id)}" data-c="topicName" data-id="${esc(a.id)}" data-v="${esc(t.id)}" value="${esc(t.name)}" placeholder="Add a topic" aria-label="${t.id ? 'Topic' : 'Add a topic'} in ${esc(a.name)}">`).join('')}</div>`).join('')}${/^https:\/\//.test(Sync.info().url) ? `<p class="hint">Your old board is kept as it was on the day you moved. <a href="${esc(Sync.info().url)}" target="_blank" rel="noopener">Open it</a></p>` : ''}
      <h3>Highlight names</h3><div class="two">${c.intents.map(i => `<label class="f"><span class="mark i${i.c}">${esc(i.name)}</span><input id="in-${i.id}" data-c="intent" data-v="${i.id}" value="${esc(i.name)}"></label>`).join('')}</div>
      <h3>Calendars</h3>${Cal.st.cals.length ? `<ul class="secs">${Cal.plain().map(x => [x, Cal.st.cals.indexOf(x)]).map(([x, i]) => `<li><label><input type="checkbox" data-c="cal" data-v="${esc(x.id)}" ${c.hideCals.includes(x.id) ? '' : 'checked'}> <i class="sw h${i % 8}"></i>${esc(x.name)}</label></li>`).join('')}</ul>${field('Forecast comes from', `<select id="s-wx" data-c="setv" data-v="wxCal"><option value="" ${c.wxCal ? '' : 'selected'}>Find it for me${!c.wxCal && Cal.weather ? ` (${esc(Cal.weather.name)})` : ''}</option>${Cal.st.cals.map(x => `<option value="${esc(x.id)}" ${c.wxCal === x.id ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}<option value="off" ${c.wxCal === 'off' ? 'selected' : ''}>No forecast</option></select>`)}<button class="link" data-a="wxHelp">How to add a weather calendar</button> <button class="link" data-a="calRefresh">Refresh events</button>` : `<p class="hint">${esc(Cal.st.err || (Cal.available ? 'Loading…' : 'Google Calendar shows up here when you open this in Claude.'))}</p>`}
      <h3>Backup</h3><p class="hint">${plural(vals('tasks').length, 'task')}, ${plural(vals('notes').length, 'note')}, ${plural(vals('journal').length, 'journal entry').replace('entrys', 'entries')}. Copy it somewhere safe now and then.</p><div class="row"><button class="soft" data-a="backup">Copy backup</button></div>${field('Restore: paste a backup', `<textarea id="d-paste" data-d="paste" rows="2">${esc(d.paste)}</textarea>`)}<button class="soft" data-a="restore">Restore</button>`;
  },
};

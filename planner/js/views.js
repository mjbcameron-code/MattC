// Every view is a function that returns HTML from saved data (Store.S) and screen state (ui).
const { D, T, H } = Core, S = Store.S;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const vals = c => Object.values(S[c]);

const DEFAULTS = {
  layout: 'page', paper: 'foolscap', scene: 'hills', start: 0, from: '09:00', to: '17:30', hideCals: [], hide: [],
  sections: ['agenda', 'outstanding', 'tasks', 'focus', 'habits', 'journal'],
  intents: [{ id: 'hol', name: 'Holiday', c: 1 }, { id: 'focus', name: 'Deep work', c: 2 }, { id: 'travel', name: 'Travel', c: 3 }, { id: 'dead', name: 'Deadline', c: 4 }, { id: 'rest', name: 'Rest', c: 5 }],
};
const cfg = () => ({ ...DEFAULTS, ...S.meta.settings });
const SECTION = { agenda: 'Agenda', outstanding: 'Outstanding', tasks: 'Tasks', focus: 'Focus', habits: 'Habits', journal: 'Journal' };
const PAPERS = { foolscap: 'Foolscap', ledger: 'Ledger', manila: 'Manila', blueprint: 'Blueprint' };
const PRI = ['None', 'Low', 'Medium', 'High'];

const I = (p, w = 22) => `<svg viewBox="0 0 24 24" width="${w}" height="${w}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
const IC = {
  daily: '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 16h5"/>', planner: '<rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 10h17M9 10v10M15 10v10M8 3v3M16 3v3"/>',
  lists: '<path d="m4 6 1.5 1.5L8 5M4 12.500l1.500 1.500L8 11.500M4 19l1.500 1.500L8 18M12 6h8M12 13h8M12 19.500h8"/>', notes: '<path d="M5 4h14v16H5zM5 8H3M5 12H3M5 16H3M9 9h6M9 13h6"/>',
  search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>', cog: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  prev: '<path d="m15 5-7 7 7 7"/>', next: '<path d="m9 5 7 7-7 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', tick: '<path d="m5 12.500 4.500 4.500L19 7"/>',
  grip: '<path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" stroke-width="2.600"/>', later: '<path d="M4 12h13M12 6l6 6-6 6M21 5v14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>',
  bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', plan: '<path d="M3 20h18M6 16a6 6 0 0 1 12 0M12 4v3M4 9l2 1.500M20 9l-2 1.500"/>', repeat: '<path d="M5 11a6 6 0 0 1 11-3l2 2M19 13a6 6 0 0 1-11 3l-2-2M18 5v5h-5M6 19v-5h5"/>', pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>',
};
const btn = (a, icon, label, more = '') => `<button class="icon" data-a="${a}" aria-label="${label}" title="${label}" ${more}>${I(IC[icon])}</button>`;
const seg = (a, opts, cur, label) => `<div class="seg" role="group" aria-label="${label}">${opts.map(([v, n]) => `<button data-a="${a}" data-v="${v}" aria-pressed="${v === cur}">${n}</button>`).join('')}</div>`;

// ---------- queries ----------
const byOrder = (a, b) => (a.time ? 0 : 1) - (b.time ? 0 : 1) || (a.time || '').localeCompare(b.time || '') || (a.order || 0) - (b.order || 0);
const Q = {
  day: d => vals('tasks').filter(t => t.date === d && !t.aside).sort(byOrder),
  overdue: () => vals('tasks').filter(t => !t.done && !t.aside && t.date && t.date < D.of()).sort((a, b) => a.date.localeCompare(b.date) || byOrder(a, b)),
  loose: () => vals('tasks').filter(t => !t.done && !t.aside && !t.date).sort(byOrder),
  aside: () => vals('tasks').filter(t => !t.done && t.aside).sort(byOrder),
  lists: () => [...new Set(vals('tasks').map(t => t.list).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
  tags: () => [...new Set(vals('tasks').flatMap(t => t.tags || []))].sort(),
  books: () => [...new Set(vals('notes').map(n => n.book).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
  events: d => Cal.on(d, cfg().hideCals),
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
    when(t) && `<b>${when(t)}</b>`, o.date && t.date && `<span class="${!t.done && t.date < D.of() ? 'late' : ''}">${relDay(t.date)}</span>`,
    t.repeat && `<span title="Repeats ${t.repeat}">${I(IC.repeat, 13)}<span class="sr">Repeats ${t.repeat}</span></span>`, t.list && `<span>${esc(t.list)}</span>`, ...(t.tags || []).map(x => `<span class="tag">#${esc(x)}</span>`),
    t.noteId && S.notes[t.noteId] && !o.note && `<span>${I(IC.notes, 13)} ${esc(S.notes[t.noteId].title || 'Note')}</span>`,
  ].filter(Boolean).join('');
  const subs = (t.subs || []).length && !t.done ? `<ul class="subs">${t.subs.map((s, i) => `<li><label><input type="checkbox" data-c="sub" data-id="${esc(t.id)}" data-i="${i}" ${s.d ? 'checked' : ''}><span>${esc(s.t)}</span></label></li>`).join('')}</ul>` : '';
  const tmr = D.add(D.of(), 1);
  return `<li class="task ${t.done ? 'done' : ''}" data-k="${esc(t.id)}" data-row="${esc(t.id)}">
    <span class="grip" data-grip="${esc(t.id)}" aria-hidden="true">${I(IC.grip, 16)}</span>${tick(t)}
    <button class="body" data-a="edit" data-id="${esc(t.id)}"><span class="t">${t.pri ? `<i class="pri p${t.pri}" title="${PRI[t.pri]} priority">${'!'.repeat(t.pri)}</i>` : ''}${esc(t.title)}</span>${meta ? `<span class="meta">${meta}</span>` : ''}</button>
    ${!t.done && t.date !== tmr ? btn('tomorrow', 'later', 'Move to tomorrow', `data-id="${esc(t.id)}"`) : ''}${subs}</li>`;
}
const taskList = (ts, o, drop = '') => `<ul class="tasks" ${drop}>${ts.map(t => taskRow(t, o)).join('')}</ul>`;
const eventRow = e => `<li class="event h${e.hue}" data-k="${esc(e.id)}"><button data-a="event" data-id="${esc(e.id)}"><b>${e.allDay ? 'All day' : T.str(e.s) + '–' + T.str(e.e % 1440)}</b><span>${esc(e.title)}</span>${e.where ? `<small>${esc(e.where)}</small>` : ''}</button></li>`;

// ---------- daily sections: add a function here and a name in SECTION to get a new one ----------
const Section = {
  agenda(d) {
    const evs = Q.events(d), ts = Q.day(d).filter(t => t.time), now = new Date().getHours() * 60 + new Date().getMinutes();
    const all = [...evs.map(e => ({ s: e.allDay ? -1 : e.s, h: eventRow(e) })), ...ts.map(t => ({ s: T.min(t.time), h: taskRow(t) }))].sort((a, b) => a.s - b.s);
    if (d === D.of() && all.some(x => x.s >= 0)) { const i = all.findIndex(x => x.s > now); all.splice(i < 0 ? all.length : i, 0, { h: `<li class="now" data-k="now"><span>${T.str(now)}</span></li>` }); }
    const err = Cal.st.err ? `<p class="hint">${esc(Cal.st.err)} <button class="link" data-a="calRetry">Try again</button></p>` : '';
    return `<ul class="tasks">${all.map(x => x.h).join('')}</ul>${all.length ? '' : `<p class="hint">Nothing at a set time.</p>`}${err}`;
  },
  outstanding(d) {
    if (d !== D.of()) return null; const o = Q.overdue(); if (!o.length) return null;
    return taskList(o.slice(0, 6), { date: 1 }) + (o.length > 6 ? `<button class="link" data-a="openList" data-v="overdue">See all ${o.length}</button> ` : '') + '<button class="link" data-a="planDay">Sort these out</button>';
  },
  tasks(d) {
    const ts = Q.day(d).filter(t => !t.time), open = ts.filter(t => !t.done), done = ts.filter(t => t.done);
    return taskList([...open, ...done], {}, `data-drop-day="${d}"`) + (ts.length ? '' : `<p class="hint">${d < D.of() ? 'Nothing was written here.' : 'A clear page. Add something below.'}</p>`);
  },
  focus: d => `<div class="focus">${[['am', 'Morning'], ['pm', 'Afternoon'], ['eve', 'Evening']].map(([k, n]) => `<label><span>${n}</span><input id="f-${k}-${d}" data-c="focus" data-day="${d}" data-v="${k}" value="${esc(S.days[d]?.[k])}" placeholder="What matters?" autocomplete="off"></label>`).join('')}</div>`,
  habits(d) {
    const hs = Q.habits().filter(h => H.due(h, d));
    return (hs.length ? `<ul class="habits">${hs.map(h => habitRow(h, d)).join('')}</ul>` : `<p class="hint">${Q.habits().length ? 'No habits due.' : 'Track a number, minutes, money, a rating, or just a tick.'}</p>`) + `<button class="link" data-a="newHabit">Add a habit</button>`;
  },
  journal(d) {
    const js = vals('journal').filter(j => j.date === d).sort((a, b) => a.at.localeCompare(b.at));
    return `${js.map(j => `<div class="entry" data-k="${esc(j.id)}"><time>${esc(new Date(j.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }))}</time><textarea id="j-${esc(j.id)}" data-c="journal" data-id="${esc(j.id)}" aria-label="Journal entry" rows="1">${esc(j.text)}</textarea></div>`).join('')}
      <form data-s="journal" class="entry new" data-k="new-${d}"><textarea id="jnew-${d}" name="text" rows="2" data-day="${d}" placeholder="A thought, a win, a gripe" aria-label="New journal entry"></textarea><button class="soft">Add entry</button></form>`;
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
  const d = ui.day, c = cfg(), m = Q.mark(d), today = D.of(), gaz = c.layout === 'gazette';
  const nav = `<div class="tools">${btn('shift', 'prev', 'Previous day', 'data-v="-1"')}${btn('shift', 'next', 'Next day', 'data-v="1"')}${d !== today ? '<button class="soft" data-a="day" data-v="today">Today</button>' : ''}<span class="gap"></span>${seg('mode', [['plan', 'Plan'], ['time', 'Timeline']], ui.mode, 'Day layout')}<button class="soft strong" data-a="planDay" aria-label="Plan your day">${I(IC.plan, 18)}<span> Plan your day</span></button></div>`;
  const badge = m ? `<button class="mark i${m.c}" data-a="tab" data-v="planner">${esc(m.name)}${m.cap ? ': ' + esc(m.cap) : ''}</button>` : '';
  const wk = D.fmt(d, { weekday: 'long' }), rest = D.fmt(d, { month: 'long', year: 'numeric' });
  const head = gaz
    ? `<header class="mast"><h1>${wk}</h1><p><span>${D.fmt(d, { day: 'numeric', month: 'long', year: 'numeric' })}</span><span>Week ${D.weekNo(d)}, day ${D.yearDay(d)}</span><span>${badge || (d === today ? 'Today’s edition' : relDay(d))}</span></p></header>`
    : `<header class="date"><span class="num ${d === today ? 'today' : ''}">${+d.slice(8)}</span><div><h1>${wk}</h1><p>${rest} · Week ${D.weekNo(d)} ${badge}</p></div></header>`;
  let body;
  if (ui.mode === 'time') body = Timeline(d);
  else {
    const secs = c.sections.filter(k => !c.hide.includes(k)).map(k => [k, Section[k](d)]).filter(x => x[1] != null);
    const html = ([k, h]) => { const n = k === 'outstanding' ? Q.overdue().length : k === 'tasks' ? Q.day(d).filter(t => !t.done && !t.time).length : 0; return `<section class="s-${k}" data-k="${k}"><h2>${SECTION[k]}${n ? ` <small>${n}</small>` : ''}</h2>${h}</section>`; };
    const left = secs.filter(([k]) => ['agenda', 'outstanding', 'tasks'].includes(k)), right = secs.filter(x => !left.includes(x));
    body = gaz ? `<p class="lead">${headline(d)}</p><div class="cols">${secs.map(html).join('')}</div>` : `<div class="spread"><div class="leaf">${left.map(html).join('')}</div><div class="leaf">${right.map(html).join('')}</div></div>`;
  }
  return `<article class="daily ${gaz ? 'gaz' : ''}" data-swipe>${nav}${strip(d)}<div class="sheet">${head}${body}${c.scene === 'blank' ? '' : scene(d)}</div></article>`;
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

// ---------- timeline ----------
const PX = 0.9; // pixels per minute
function Timeline(d) {
  const c = cfg(), ts = Q.day(d), evs = Q.events(d), tray = [...ts.filter(t => !t.time && !t.done && ui.drafts[t.id] == null)];
  const blocks = Core.columns([
    ...evs.filter(e => !e.allDay).map(e => ({ s: e.s, e: Math.max(e.e, e.s + 20), ev: e })),
    ...ts.filter(t => t.time).map(t => ({ s: T.min(t.time), e: Math.min(1440, T.min(t.time) + Math.max(t.dur || 30, 20)), t })),
    ...ts.filter(t => !t.time && ui.drafts[t.id] != null).map(t => ({ s: ui.drafts[t.id], e: ui.drafts[t.id] + (t.dur || 30), t, draft: 1 })),
  ]);
  const nd = Object.keys(ui.drafts).length, now = new Date(), nm = now.getHours() * 60 + now.getMinutes();
  const box = b => {
    const pos = `top:${b.s * PX}px;height:${Math.max(22, (b.e - b.s) * PX - 2)}px;left:${b.col / b.cols * 100}%;width:calc(${100 / b.cols}% - 4px)`;
    if (b.ev) return `<button class="blk ev h${b.ev.hue}" data-k="${esc(b.ev.id)}" style="${pos}" data-a="event" data-id="${esc(b.ev.id)}"><b>${esc(b.ev.title)}</b><small>${T.str(b.ev.s)}</small></button>`;
    return `<div class="blk tk ${b.draft ? 'draft' : ''} ${b.t.done ? 'done' : ''}" data-k="${esc(b.t.id)}" style="${pos}"><span class="grip" data-grip="${esc(b.t.id)}">${I(IC.grip, 16)}</span><button data-a="edit" data-id="${esc(b.t.id)}"><b>${esc(b.t.title)}</b><small>${T.str(b.s)}</small></button>${b.draft ? '' : `<span class="size" data-size="${esc(b.t.id)}"></span>`}</div>`;
  };
  return `<div class="tl"><section class="tray" data-drop-tray="${d}"><h2>Untimed ${tray.length ? `<small>${tray.length}</small>` : ''}</h2>${evs.filter(e => e.allDay).length ? `<ul class="tasks">${evs.filter(e => e.allDay).map(eventRow).join('')}</ul>` : ''}${taskList(tray, {})}
    <p class="hint">${tray.length ? 'Drag a task by its dots onto the grid, or let me pencil some times in.' : nd ? 'Pencilled in. Move them about, then keep or rub out.' : 'Drag a task here to clear its time.'}</p>
    <div class="row">${nd ? '<button class="solid" data-a="keepDrafts">Keep these times</button><button class="soft" data-a="dropDrafts">Rub out</button>' : tray.length ? '<button class="solid" data-a="suggest">Suggest times</button>' : ''}</div></section>
    <div class="grid" id="grid"><div class="hours" data-drop-time="${d}" data-a="gridNew" style="height:${1440 * PX}px"><span class="work" style="top:${T.min(c.from) * PX}px;height:${Math.max(0, T.min(c.to) - T.min(c.from)) * PX}px"></span>${Array.from({ length: 24 }, (_, h) => `<i style="top:${h * 60 * PX}px"><span>${Core.pad(h)}:00</span></i>`).join('')}
    ${d === D.of() ? `<em class="nowline" style="top:${nm * PX}px"></em>` : ''}<div class="blks">${blocks.map(box).join('')}</div></div></div></div>`;
}

// ---------- planner ----------
function Planner() {
  const p = ui.pdate, c = cfg(), v = ui.pview;
  const w = D.week(p, c.start), title = v === 'year' ? p.slice(0, 4) : v === 'week' || (v === 'habits' && ui.hspan === 'week') ? `${D.fmt(w, { day: 'numeric', month: 'short' })} to ${D.fmt(D.add(w, 6), { day: 'numeric', month: 'short', year: 'numeric' })}` : D.fmt(p, { month: 'long', year: 'numeric' });
  const opts = [...Q.lists().map(l => '@' + l), ...Q.tags().map(t => '#' + t)];
  const filt = (v === 'week' || v === 'month') && opts.length ? `<select id="filter" data-c="filter" aria-label="Filter"><option value="">Everything</option>${opts.map(o => `<option value="${esc(o)}" ${o === ui.filter ? 'selected' : ''}>${esc(o[0] === '@' ? o.slice(1) : o)}</option>`).join('')}</select>` : '';
  return `<article class="planner"><div class="tools">${btn('pshift', 'prev', 'Back', 'data-v="-1"')}${btn('pshift', 'next', 'Forward', 'data-v="1"')}<button class="soft" data-a="pnow">Now</button><span class="gap"></span>${filt}${v === 'habits' ? seg('hspan', [['week', 'By week'], ['month', 'By month']], ui.hspan, 'Habit range') : ''}${seg('pview', [['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['habits', 'Habits']], v, 'Planner view')}</div>
    <header class="ptitle"><h1>${title}</h1></header>${{ week: Week, month: Month, year: Year, habits: HabitGrid }[v]()}</article>`;
}
const mini = d => [
  ...(ui.filter ? [] : Q.events(d)).map(e => [e.allDay ? -1 : e.s, `<li class="mev h${e.hue}" data-k="${esc(e.id)}"><button data-a="event" data-id="${esc(e.id)}">${e.allDay ? '' : `<b>${T.str(e.s)}</b> `}${esc(e.title)}</button></li>`]),
  ...Q.day(d).filter(match).map(t => [t.time ? T.min(t.time) : 1441, `<li class="mtk ${t.done ? 'done' : ''}" data-k="${esc(t.id)}"><span class="grip" data-grip="${esc(t.id)}">${I(IC.grip, 14)}</span>${tick(t)}<button data-a="edit" data-id="${esc(t.id)}">${t.time ? `<b>${t.time}</b> ` : ''}${esc(t.title)}</button></li>`]),
].sort((a, b) => a[0] - b[0]).map(x => x[1]);
function Week() {
  const w = D.week(ui.pdate, cfg().start);
  return `<div class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => {
    const d = D.add(w, i), m = Q.mark(d), it = mini(d);
    return `<section data-drop-day="${d}" class="${d === D.of() ? 'today' : ''} ${m ? 'marked i' + m.c : ''}"><h2><button data-a="day" data-v="${d}"><b>${+d.slice(8)}</b> ${D.fmt(d, { weekday: 'long' })}</button>${m ? `<small>${esc(m.cap || m.name)}</small>` : ''}</h2><ul>${it.join('')}</ul><button class="addhere" data-a="newOn" data-v="${d}" aria-label="Add a task on ${D.fmt(d, { weekday: 'long' })}">${I(IC.plus, 16)}</button></section>`;
  }).join('')}</div>`;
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
  return `<div class="scroll"><table class="hgrid ${wk ? 'wk' : ''}"><thead><tr><th class="name">Habit</th>${ds.map(d => `<th class="${d === D.of() ? 'today' : ''}">${wk ? D.fmt(d, { weekday: 'narrow' }) + '<br>' : ''}${+d.slice(8)}</th>`).join('')}</tr></thead><tbody>${hs.map(h => `<tr class="i${h.c || 1}" data-k="${esc(h.id)}"><th class="name"><button data-a="editHabit" data-id="${esc(h.id)}">${esc(h.name)}<small>${H.streak(h) ? 'Streak ' + H.streak(h) : h.period === 'week' ? 'Weekly' : 'Daily'}</small></button></th>${ds.map(d => {
    const v = (h.log || {})[d], due = H.due(h, d), tg = H.target(h), frac = typeof v === 'number' ? (h.period === 'week' || h.kind === 'check' ? 1 : Math.min(1, v / tg)) : 0, ov = typeof v === 'number' && H.over(h, d);
    return `<td><button class="cell ${due ? '' : 'nodue'} ${v === 's' ? 'skip' : ''} ${ov ? 'over' : ''}" style="--f:${Math.round(frac * 100)}%" data-a="${h.kind === 'check' ? 'habitTick' : 'habitLog'}" data-id="${esc(h.id)}" data-day="${d}" ${d > D.of() ? 'disabled' : ''} aria-label="${esc(h.name)}, ${D.fmt(d, { day: 'numeric', month: 'short' })}: ${v === 's' ? 'skipped' : v == null ? 'nothing' : v}">${v === 's' ? '–' : typeof v === 'number' ? (h.kind === 'check' ? '✓' : +v.toFixed(1)) : ''}</button></td>`;
  }).join('')}</tr>`).join('')}</tbody></table></div><button class="soft" data-a="newHabit">${I(IC.plus, 16)} Add a habit</button>`;
}
const TEMPLATES = [
  { name: 'Exercise', kind: 'time', target: 150, step: 15, period: 'week', c: 2 }, { name: 'Water', kind: 'number', unit: 'glasses', target: 8, step: 1, period: 'day', c: 3 }, { name: 'Read', kind: 'check', target: 1, period: 'day', c: 1 },
  { name: 'Sleep', kind: 'number', unit: 'hours', target: 8, step: .5, period: 'day', c: 5 }, { name: 'Mood', kind: 'rating', target: 3, step: 1, period: 'day', c: 4 }, { name: 'Takeaway spend', kind: 'money', target: 25, step: 5, period: 'week', limit: true, c: 4 },
];

// ---------- lists ----------
const LISTS = { overdue: ['Outstanding', Q.overdue], loose: ['Unscheduled', Q.loose], upcoming: ['Upcoming', () => vals('tasks').filter(t => !t.done && !t.aside && t.date >= D.of()).sort((a, b) => a.date.localeCompare(b.date) || byOrder(a, b))], aside: ['Set aside', Q.aside], done: ['Done', () => vals('tasks').filter(t => t.done).sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || '')).slice(0, 200)] };
function listItems(k) {
  if (LISTS[k]) return LISTS[k][1]();
  const v = k.slice(1); return vals('tasks').filter(t => !t.done && (k[0] === '#' ? (t.tags || []).includes(v) : t.list === v)).sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || byOrder(a, b));
}
function Lists() {
  const cur = ui.list, ts = listItems(cur), name = LISTS[cur]?.[0] || (cur[0] === '#' ? cur : cur.slice(1));
  const link = (k, n) => `<button data-a="openList" data-v="${esc(k)}" aria-current="${k === cur}">${esc(n)}${k === 'done' ? '' : `<small>${listItems(k).length || ''}</small>`}</button>`;
  let body;
  if (cur === 'overdue') {
    const g = [['Yesterday', 1, 1], ['Earlier this week', 2, 7], ['This past month', 8, 31], ['Older', 32, 1e9]].map(([n, a, b]) => [n, ts.filter(t => { const x = D.diff(D.of(), t.date); return x >= a && x <= b; })]).filter(x => x[1].length);
    body = g.map(([n, x]) => `<section data-k="${n}"><h2>${n} <small>${x.length}</small></h2>${taskList(x, { date: 1 })}</section>`).join('');
  } else body = taskList(ts, { date: 1 });
  const none = { overdue: 'Nothing has slipped. Lovely.', loose: 'Every task has a home.', upcoming: 'Nothing ahead yet.', aside: 'Nothing set aside. Use it for "not now" without the guilt.', done: 'Finished tasks land here.' }[cur] || 'Nothing open here.';
  return `<article class="lists"><nav class="side" aria-label="Lists">${Object.entries(LISTS).map(([k, v]) => link(k, v[0])).join('')}${Q.lists().length ? '<h2>Lists</h2>' + Q.lists().map(l => link('@' + l, l)).join('') : ''}${Q.tags().length ? '<h2>Tags</h2>' + Q.tags().map(t => link('#' + t, '#' + t)).join('') : ''}</nav><div class="main"><header class="ptitle"><h1>${esc(name)}</h1></header>${body}${ts.length ? '' : `<p class="hint">${none}</p>`}${cur === 'overdue' && ts.length ? '<button class="solid" data-a="planDay">Sort these out one by one</button>' : ''}</div></article>`;
}

// ---------- notes ----------
function Notes() {
  const q = ui.nq.toLowerCase(), ns = vals('notes').filter(n => (!ui.book || n.book === ui.book) && (!q || (n.title + ' ' + n.body + ' ' + (n.tags || []).join(' ')).toLowerCase().includes(q))).sort((a, b) => !!b.pin - !!a.pin || b.at.localeCompare(a.at)), n = S.notes[ui.note];
  const side = `<nav class="side nlist" aria-label="Notes"><div class="row"><input id="nq" type="search" data-i="nq" value="${esc(ui.nq)}" placeholder="Search notes" aria-label="Search notes">${btn('newNote', 'plus', 'New note')}</div>${Q.books().length ? `<select id="book" data-c="book" aria-label="Notebook"><option value="">All notebooks</option>${Q.books().map(b => `<option ${b === ui.book ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>` : ''}
    ${ns.map(x => `<button data-a="note" data-id="${esc(x.id)}" data-k="${esc(x.id)}" aria-current="${x.id === ui.note}"><b>${x.pin ? I(IC.pin, 14) + ' ' : ''}${esc(x.title || 'Untitled')}</b><span>${esc((x.body || '').slice(0, 70)) || 'Empty'}</span><small>${esc(x.book || 'Inbox')} · ${relDay(D.of(new Date(x.at)))}</small></button>`).join('') || `<p class="hint">${q ? 'No notes match.' : 'No notes yet.'}</p>`}</nav>`;
  const ts = n ? vals('tasks').filter(t => t.noteId === n.id).sort(byOrder) : [];
  const ed = n ? `<div class="main ed" data-k="ed-${esc(n.id)}"><div class="tools"><button class="soft back" data-a="note" data-id="">${I(IC.prev, 16)} Notes</button><span class="gap"></span>${btn('pinNote', 'pin', n.pin ? 'Unpin' : 'Pin', `aria-pressed="${!!n.pin}"`)}${btn('delNote', 'bin', 'Delete note')}</div>
    <input id="n-title" class="ntitle" data-i="note" data-v="title" value="${esc(n.title)}" placeholder="Title" aria-label="Title"><div class="row two"><input id="n-book" list="books" data-i="note" data-v="book" value="${esc(n.book)}" placeholder="Notebook" aria-label="Notebook"><input id="n-tags" data-i="note" data-v="tags" value="${esc((n.tags || []).join(' '))}" placeholder="Tags" aria-label="Tags"></div><datalist id="books">${Q.books().map(b => `<option value="${esc(b)}">`).join('')}</datalist>
    <textarea id="n-body" data-i="note" data-v="body" placeholder="Write here. Start a line with [] to make it a real task." aria-label="Note">${esc(n.body)}</textarea>${ts.length ? `<h2>Tasks in this note</h2>${taskList(ts, { date: 1, note: 1 })}` : ''}</div>`
    : `<div class="main none"><p class="hint">Pick a note, or start a new one.</p><button class="solid" data-a="newNote">New note</button></div>`;
  return `<article class="lists notes ${n ? 'open' : ''}">${side}${ed}</article>`;
}

// ---------- sheets ----------
const field = (l, h) => `<label class="f"><span>${l}</span>${h}</label>`;
const sel = (k, opts, v) => `<select id="d-${k}" data-d="${k}">${opts.map(([a, b]) => `<option value="${a}" ${String(a) === String(v ?? '') ? 'selected' : ''}>${b}</option>`).join('')}</select>`;
const inp = (k, v, type = 'text', more = '') => `<input id="d-${k}" data-d="${k}" type="${type}" value="${esc(v)}" ${more} autocomplete="off">`;
const Sheet = {
  task({ d, isNew }) {
    return `<h2>${isNew ? 'New task' : 'Edit task'}</h2><form data-s="task">${inp('title', d.title, 'text', 'placeholder="What needs doing?" aria-label="Task" class="big" required')}
      <div class="two">${field('Date', inp('date', d.date, 'date'))}${field('Time', inp('time', d.time, 'time'))}${field('Minutes', inp('dur', d.dur, 'number', 'min="5" max="1440" step="5" inputmode="numeric"'))}${field('Priority', sel('pri', PRI.map((x, i) => [i, x]), d.pri || 0))}${field('Repeats', sel('repeat', [['', 'Never'], ['daily', 'Daily'], ['weekdays', 'Weekdays'], ['weekly', 'Weekly'], ['fortnightly', 'Fortnightly'], ['monthly', 'Monthly'], ['yearly', 'Yearly']], d.repeat))}${field('List', inp('list', d.list, 'text', 'list="ls" placeholder="None"'))}</div><datalist id="ls">${Q.lists().map(l => `<option value="${esc(l)}">`).join('')}</datalist>
      ${field('Tags', inp('tags', d.tags, 'text', 'placeholder="work home"'))}${field('Subtasks, one per line', `<textarea id="d-subs" data-d="subs" rows="3">${esc(d.subs)}</textarea>`)}${field('Notes', `<textarea id="d-notes" data-d="notes" rows="3">${esc(d.notes)}</textarea>`)}
      <footer>${isNew ? '' : `<button type="button" class="soft warn" data-a="delTask" data-id="${esc(d.id)}">Delete</button><button type="button" class="soft" data-a="asideTask" data-id="${esc(d.id)}">${S.tasks[d.id]?.aside ? 'Bring back' : 'Set aside'}</button>`}<span class="gap"></span><button class="solid">Save</button></footer></form>`;
  },
  event({ id }) {
    const e = Cal.get(id); if (!e) return '<h2>Event</h2><p>This event is no longer loaded.</p>';
    const safe = u => /^https:\/\//.test(u);
    return `<h2>${esc(e.title)}</h2><p>${D.fmt(e.from, { weekday: 'long', day: 'numeric', month: 'long' })}${e.to !== e.from ? ' to ' + D.fmt(e.to, { weekday: 'long', day: 'numeric', month: 'long' }) : ''}${e.allDay ? ', all day' : `, ${T.str(e.s)} to ${T.str(e.e % 1440)}`}</p>${e.where ? `<p>${esc(e.where)}</p>` : ''}<p class="hint">${esc(Cal.st.cals.find(c => c.id === e.cal)?.name)}</p><footer>${safe(e.join) ? `<a class="solid" href="${esc(e.join)}" target="_blank" rel="noopener">Join call</a>` : ''}${safe(e.link) ? `<a class="soft" href="${esc(e.link)}" target="_blank" rel="noopener">Open in Google Calendar</a>` : ''}<button class="soft" data-a="eventTask" data-id="${esc(id)}">Add a prep task</button></footer>`;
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
  plan({ ids, at }) {
    const left = ids.slice(at).filter(i => S.tasks[i] && !S.tasks[i].done), t = left[0] && S.tasks[left[0]], today = D.of();
    if (!t) {
      const n = Q.day(today).filter(x => !x.done), un = n.filter(x => !x.time).length;
      return `<h2>${ids.length ? "That's the lot" : 'Nothing to sort out'}</h2><p>${plural(n.length, 'task')} on today’s page, ${plural(Q.events(today).filter(e => !e.allDay).length, 'event')} in the calendar.</p><ul class="mini">${n.map(x => `<li>${x.time ? `<b>${x.time}</b> ` : ''}${esc(x.title)}</li>`).join('')}</ul><footer>${un ? '<button class="solid" data-a="planSuggest">Pencil in some times</button>' : ''}<button class="soft" data-a="close">Done</button></footer>`;
    }
    const why = t.aside ? 'Set aside' : !t.date ? 'Unscheduled' : `Was due ${low(t.date)}`, i = ids.indexOf(t.id);
    const b = (v, n, c = 'soft') => `<button class="${c}" data-a="planDo" data-id="${esc(t.id)}" data-v="${v}">${n}</button>`;
    return `<h2>Plan your day</h2><div class="prog"><i style="width:${i / ids.length * 100}%"></i></div><p class="hint">${i + 1} of ${ids.length}. ${why}${t.list ? ', ' + esc(t.list) : ''}</p><p class="card">${esc(t.title)}</p><div class="picks">${b('today', 'Today', 'solid')}${b('tomorrow', 'Tomorrow')}${b('next', 'Next week')}${b('aside', t.aside ? 'Leave aside' : 'Set aside')}${b('done', 'Already done')}${b('bin', 'Delete')}</div>${field('Or pick a date', `<input id="pdate" type="date" data-c="planDate" data-id="${esc(t.id)}">`)}<footer><button class="soft" data-a="planDo" data-id="${esc(t.id)}" data-v="skip">Skip for now</button></footer>`;
  },
  search({ q }) {
    const s = q.trim().toLowerCase(), hit = x => x.toLowerCase().includes(s);
    const ts = s ? vals('tasks').filter(t => hit(t.title + ' ' + (t.notes || '') + ' ' + (t.list || '') + ' ' + (t.tags || []).map(x => '#' + x).join(' '))).slice(0, 30) : [], ns = s ? vals('notes').filter(n => hit(n.title + ' ' + n.body)).slice(0, 15) : [], js = s ? vals('journal').filter(j => hit(j.text)).slice(0, 15) : [];
    return `<h2>Search</h2><input id="q" type="search" data-i="q" value="${esc(q)}" class="big" placeholder="Tasks, notes, journal" aria-label="Search everything">${ts.length ? `<h3>Tasks</h3>${taskList(ts, { date: 1 })}` : ''}${ns.length ? `<h3>Notes</h3><ul class="found">${ns.map(n => `<li><button data-a="note" data-id="${esc(n.id)}"><b>${esc(n.title || 'Untitled')}</b> ${esc((n.body || '').slice(0, 80))}</button></li>`).join('')}</ul>` : ''}${js.length ? `<h3>Journal</h3><ul class="found">${js.map(j => `<li><button data-a="day" data-v="${j.date}"><b>${relDay(j.date)}</b> ${esc(j.text.slice(0, 90))}</button></li>`).join('')}</ul>` : ''}${s && !ts.length && !ns.length && !js.length ? '<p class="hint">Nothing found.</p>' : ''}`;
  },
  settings({ d }) {
    const c = cfg(), opt = (k, o) => seg('set', o.map(([v, n]) => [k + ':' + v, n]), k + ':' + c[k], k);
    return `<h2>Settings</h2><h3>Daily design</h3>${opt('layout', [['page', 'Page'], ['gazette', 'Gazette']])}<h3>Paper</h3><div class="papers">${Object.entries(PAPERS).map(([k, n]) => `<button data-a="set" data-v="paper:${k}" data-paper="${k}" aria-pressed="${c.paper === k}">${n}</button>`).join('')}</div><h3>Scenery</h3>${opt('scene', [['hills', 'Paper hills'], ['blank', 'Blank']])}
      <h3>Daily sections</h3><ul class="secs">${c.sections.map((k, i) => `<li data-k="${k}"><label><input type="checkbox" data-c="section" data-v="${k}" ${c.hide.includes(k) ? '' : 'checked'}> ${SECTION[k]}</label>${i ? btn('secUp', 'prev', 'Move ' + SECTION[k] + ' up', `data-v="${k}"`) : ''}</li>`).join('')}</ul>
      <h3>Working hours</h3><div class="two">${field('From', `<input id="s-from" type="time" data-c="setv" data-v="from" value="${c.from}">`)}${field('To', `<input id="s-to" type="time" data-c="setv" data-v="to" value="${c.to}">`)}</div><h3>Week starts</h3>${opt('start', [[0, 'Monday'], [6, 'Sunday']])}
      <h3>Highlight names</h3><div class="two">${c.intents.map(i => `<label class="f"><span class="mark i${i.c}">${esc(i.name)}</span><input id="in-${i.id}" data-c="intent" data-v="${i.id}" value="${esc(i.name)}"></label>`).join('')}</div>
      <h3>Calendars</h3>${Cal.st.cals.length ? `<ul class="secs">${Cal.st.cals.map((x, i) => `<li><label><input type="checkbox" data-c="cal" data-v="${esc(x.id)}" ${c.hideCals.includes(x.id) ? '' : 'checked'}> <i class="sw h${i % 5}"></i>${esc(x.name)}</label></li>`).join('')}</ul><button class="link" data-a="calRefresh">Refresh events</button>` : `<p class="hint">${esc(Cal.st.err || (Cal.available ? 'Loading…' : 'Google Calendar shows up here when you open this in Claude.'))}</p>`}
      <h3>Backup</h3><p class="hint">${plural(vals('tasks').length, 'task')}, ${plural(vals('notes').length, 'note')}, ${plural(vals('journal').length, 'journal entry').replace('entrys', 'entries')}. Copy it somewhere safe now and then.</p><div class="row"><button class="soft" data-a="backup">Copy backup</button></div>${field('Restore: paste a backup', `<textarea id="d-paste" data-d="paste" rows="2">${esc(d.paste)}</textarea>`)}<button class="soft" data-a="restore">Restore</button>`;
  },
};

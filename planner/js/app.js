// Screen state, actions and events. To add a feature: a view in views.js, an action in A, done.
const isoNow = () => new Date().toISOString();
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ui = { tab: 'home', map: [], day: D.of(), mode: 'plan', pview: 'week', pdate: D.of(), hspan: 'week', filter: '', list: 'overdue', note: '', nq: '', book: '', brush: '', cap: '', sum: { view: 'sum', span: 'week', area: '', topic: '', n: 80 }, sheet: null, drafts: {}, quick: '', adding: false, solo: '', jn: 20, more: {}, syncAt: '', nb: { id: '', n: 0, tool: 'type', ink: 0, at: {} } };
const $ = s => document.querySelector(s);
const TABS = { home: HomeView, daily: Daily, planner: Planner, journal: Journal, lists: Lists, notes: Notes, habits: Habits, book: Notebook, summary: Summary };

// ---------- rendering: patch the page in place, never touch the field being typed in ----------
function morph(a, b) {
  const x = [...a.childNodes], y = [...b.childNodes];
  y.forEach((n, i) => {
    let o = x[i];
    const k = n.dataset?.k;
    if (k && o?.dataset?.k !== k) { const f = x.findIndex((e, j) => j > i && e.dataset?.k === k); if (f > 0) { const [m] = x.splice(f, 1); a.insertBefore(m, o); x.splice(i, 0, m); o = m; } }
    if (!o) { a.appendChild(n); return; }
    if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName || (o.dataset?.k !== n.dataset?.k) || (o.id !== n.id)) { a.replaceChild(n, o); x[i] = n; return; }
    if (n.nodeType !== 1) { if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue; return; }
    for (const { name } of [...o.attributes]) if (!n.hasAttribute(name)) o.removeAttribute(name);
    for (const { name, value } of n.attributes) if (o.getAttribute(name) !== value) o.setAttribute(name, value);
    if (o === document.activeElement && /INPUT|TEXTAREA|SELECT/.test(o.nodeName) && !/checkbox/.test(o.type)) return;
    if (o.nodeName === 'TEXTAREA') { if (o.name !== 'text' && o.value !== n.value) o.value = n.value; return; }
    if (o.nodeName === 'INPUT') { if (o.type === 'checkbox') o.checked = n.checked; else if (o.value !== n.value) o.value = n.value; return; }
    morph(o, n);
    if (o.nodeName === 'SELECT') o.value = n.value;
  });
  x.slice(y.length).forEach(e => e.remove());
}
const patch = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; morph(el, t.content); };
let queued = 0, dragging = null;
const render = () => { queued ||= requestAnimationFrame(() => { queued = 0; draw(); }); };
function draw() {
  if (dragging) return;
  const c = cfg(), main = $('#main'), loading = Store.st.mode === 'loading' || (!Store.st.ready && Store.st.mode === 'sync');
  document.documentElement.dataset.paper = c.paper;
  const [a, b] = (ui.tab === 'planner' && ui.pview !== 'year') ? [D.add(D.month(ui.pdate), -7), D.add(D.addMonths(D.month(ui.pdate), 1), 7)] : [D.week(ui.day, c.start), D.add(D.week(ui.day, c.start), 6)];
  Cal.st.pick = c.wxCal || '';
  if (Store.st.ready) { Cal.need(a, b, c.hideCals); Cal.need(D.of(), D.add(ui.day < D.of() ? D.of() : ui.day, 6), c.hideCals); }
  main.dataset.view = ui.tab === 'daily' && c.layout === 'desk' && ui.mode !== 'time' ? 'desk' : ui.tab;
  const key = main.dataset.view + ui.tab + ui.mode + ui.pview + ui.day + (paged() ? ui.pdate : '') + ui.list + ui.map + ui.nb.id + (ui.tab === 'summary' ? ui.sum.view + ui.sum.area + ui.sum.topic : ''), moved = draw.key !== key;
  patch(main, TABS[ui.tab]()); wires();
  if (moved) { main.scrollTop = 0; draw.key = key; const r = $('#dr'); if (r) r.scrollTop = 0; const g = $('#grid'); if (g) g.scrollTop = Math.max(0, (ui.tab === 'home' || ui.day === D.of() ? nowMin() - 45 : T.min(c.from) - 30) * PX); }
  const hg = ui.tab === 'home' && $('#grid'); if (hg && !hg.seen) { hg.seen = 1; hg.scrollTop = Math.max(0, (nowMin() - 45) * PX); }
  document.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-current', x.dataset.tab === (ui.tab === 'notes' ? 'book' : ui.tab) ? 'page' : 'false'));
  const s = $('#status'); s.textContent = Store.st.note || (loading ? 'Opening your planner…' : ''); s.hidden = !s.textContent;
  $('#composer').hidden = !ui.adding;
  const root = document.documentElement, ph = Photo.now(); root.dataset.view = ui.tab; root.toggleAttribute('data-photo', !!ph); if (ph) { root.style.setProperty('--ph', ph.h); root.style.setProperty('--pg', ph.g); }
  $('#backdrop').classList.toggle('photo', !!ph && ui.tab === 'home');
  patch($('#backdrop'), ph && ui.tab === 'home' ? Photo.html(ph) : c.scene !== 'blank' && (main.dataset.view === 'desk' || ui.tab === 'lists' || ui.tab === 'home') ? backdrop() : ''); patch($('#lens'), Lens(46));
  const dlg = $('#sheet');
  if (ui.sheet) {
    patch($('#sheetBody'), Sheet[ui.sheet.type](ui.sheet));
    if (!dlg.open) { dlg.showModal(); dlg.scrollTop = 0; (dlg.querySelector('.big') || dlg.querySelector('#sheetBody button'))?.focus({ preventScroll: true }); }
  } else if (dlg.open) { const t = $('#toast'); if (t.parentNode === dlg) document.body.append(t); dlg.close(); }
  preview();
  try { localStorage.setItem('foolscap-ui', JSON.stringify({ mode: ui.mode, pview: ui.pview, hspan: ui.hspan, nb: { ...ui.nb, q: '' } })); } catch { }
}
const sheet = (type, o = {}) => { ui.sheet = { type, d: {}, ...o }; $('#sheetBody').replaceChildren(); render(); };

// ---------- saving, with undo ----------
const undo = []; let batch = null, toastT;
function put(c, id, doc) { const before = S[c][id]; if (c === 'tasks' && doc) { const at = isoNow(); doc = { ...doc, edited: at, ...(before && { log: Core.record(before, doc, at, () => uid().slice(-6), Act.spot, Act.named) }) }; } if (!Store.put(c, id, doc)) return false; (batch || (undo.push([]), undo.at(-1))).push([c, id, before]); if (undo.length > 60) undo.shift(); return true; }
const upd = (c, id, o) => put(c, id, { ...(S[c][id] || { id }), ...o });
// Runs fn as one undoable step. Shows a toast with Undo when given a message.
function step(msg, fn) { batch = []; try { fn(); } finally { const b = batch; batch = null; if (b.length) { undo.push(b); if (msg) toast(msg, true); } } }
function undoLast() { const b = undo.pop(); if (!b) return toast('Nothing to undo'); b.reverse().forEach(([c, id, doc]) => Store.put(c, id, doc)); toast('Undone'); }
// While a sheet is open it covers the page, so the toast moves in with it.
function toast(msg, canUndo, more = '') { const t = $('#toast'), dlg = $('#sheet'); (dlg.open && ui.sheet ? dlg : document.body).append(t); t.innerHTML = `<span>${esc(msg)}</span>${canUndo ? '<button data-a="undo">Undo</button>' : ''}${more}`; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 5000); }

const setAim = (id, o) => { const a = Aim.all(); put('meta', 'aims', { ...a, areas: { ...a.areas, [id]: { ...a.areas?.[id], ...o } } }); };
const setCfg = o => put('meta', 'settings', { ...S.meta.settings, ...o });
const setDay = (d, o) => put('days', d, { ...S.days[d], ...o });
const addTask = p => put('tasks', p.id ||= uid(), { order: Date.now(), at: isoNow(), done: false, tags: [], ...p });
// Moving a task past its deadline moves the deadline too. put() writes every change into the task's history.
const shift = (t, date) => upd('tasks', t.id, { date, aside: false, ...(date !== t.date && { time: null }), ...(t.due && t.due < date && { due: date }) });
const move = (id, date, msg) => step(msg || 'Moved to ' + low(date), () => shift(S.tasks[id], date));
const logged = (t, text, k) => [...(t.log || []), { id: uid().slice(-6), at: isoNow(), text, by: 'me', ...(k && { k }) }].slice(-500);
const toggle = id => { const t = S.tasks[id]; if (t) step(t.done ? 'Back on the list' : 'Done', () => flip(id)); };
// Finish or reopen a task. Call inside step().
function flip(id) {
    const t = S.tasks[id];
    if (t.done) { const n = S.tasks[t.nextId]; if (n && !n.done) put('tasks', n.id, null); return upd('tasks', id, { done: false, doneAt: null, nextId: null}); }
    let nextId = null;
    if (t.repeat && t.date) { // a repeat's deadline and history stay with the one you finished
      const date = Core.nextDate(t.date, t.repeat, D.of(), t.anchor), root = t.root || t.id; nextId = root + '-' + date;
      if (!S.tasks[nextId]) addTask({ ...t, id: nextId, root, date, anchor: t.anchor || +t.date.slice(8), done: false, doneAt: null, due: null, log: [], subs: (t.subs || []).map(s => ({ ...s, d: false })) });
    }
    upd('tasks', id, { done: true, doneAt: isoNow(), nextId, ask: undefined });
}
const habitSet = (id, day, v) => { const h = S.habits[id], log = { ...h.log }; if (v == null) delete log[day]; else log[day] = v; step('', () => upd('habits', id, { log })); };
const openTask = id => { if (anyTask(id)) sheet('act', { id }); };
const newTask = o => sheet('task', { isNew: true, d: { title: '', date: ui.day, tags: '', ...o } });
const newHabit = o => sheet('habit', { isNew: true, d: { name: '', kind: 'check', period: 'day', target: 1, step: 1, c: 1, days: [], ...o } });
const go = (tab, o = {}) => { Object.assign(ui, { tab, sheet: null }, o); if (location.hash !== '#' + tab) history.replaceState(null, '', '#' + tab); render(); };
function suggestTimes(d) {
  const c = cfg(), now = new Date(), busy = [...Q.events(d).filter(e => !e.allDay && !e.free).map(e => [e.s, e.e]), ...Q.day(d).filter(t => t.time && !t.done).map(t => [T.min(t.time), T.min(t.time) + (t.dur || 30)])];
  const todo = Q.day(d).filter(t => !t.time && !t.done), from = Math.max(T.min(c.from), d === D.of() ? now.getHours() * 60 + now.getMinutes() : 0);
  ui.drafts = Core.suggest(todo, busy, from, T.min(c.to)); const n = Object.keys(ui.drafts).length; ui.mode = 'time';
  if (n < todo.length) toast(n ? `${todo.length - n} didn't fit in your working hours` : 'No room left in your working hours today');
}

const dayText = d => [D.fmt(d, { weekday: 'long', day: 'numeric', month: 'long' }), ...(Cal.forecast(d) ? [wxSay(Cal.forecast(d))] : []), ...Q.events(d).map(e => (e.allDay ? '' : T.str(e.s) + ' ') + e.title), ...Q.day(d).filter(t => !t.done).map(t => (t.time ? t.time + ' ' : 'To do: ') + t.title)].join('\n');

// ---------- actions: data-a="name" on any button ----------
const A = {
  ...LoopActions, ...HabitActions, ...BookActions, ...ActActions,
  tab: v => go(v.v, v.v === 'home' ? { map: [] } : {}), mapIn: v => { ui.map = [v.v, v.id].filter(Boolean); }, mapGo: v => { ui.map = [ui.map[0], v.v]; }, mapTo: v => { ui.map = ui.map.slice(0, +v.v); }, mapList: v => go('lists', { list: '@' + (Home.areas().find(a => a.id === v.v)?.name || v.v) }),
  homeSheet: v => sheet(v.v, { d: { ...(v.v === 'health' && S.days[D.of()]?.health) } }), mailRetry: () => Mail.again(),
  notToday: v => step('Left for today', () => setDay(D.of(), { skip: [...(S.days[D.of()]?.skip || []), v.id] })), taskToday: v => move(v.id, D.of(), 'Added to today'),
  aimMain: v => { const a = Aim.all(); put('meta', 'aims', { ...a, main: a.main === v.v ? '' : v.v }); }, aimItem: v => { const a = Aim.all(); put('meta', 'aims', { ...a, items: { ...a.items, [v.id]: !a.items?.[v.id] } }); },
  photoNext: () => setCfg({ photoSkip: (cfg().photoSkip || 0) + 1 }), 
  mailTask: v => { const m = Mail.get(v.id); if (m) step('Added to today', () => addTask({ title: `Reply to ${m.from}: ${m.subject}`, date: D.of(), from: m.id })); }, pgo: v => { ui.pdate = v.v; }, older: () => { ui.jn += 30; }, bookOpen: v => { ui.book = v.v; },
  quick: () => { ui.adding = true; $('#composer').hidden = false; $('#quick').focus(); }, quickShut: () => { ui.adding = false; },
  fold: v => { const s = cfg().shut || []; setCfg({ shut: s.includes(v.v) ? s.filter(x => x !== v.v) : [...s, v.v] }); }, flip: v => { const h = cfg().hide; setCfg({ hide: h.includes(v.v) ? h.filter(x => x !== v.v) : [...h, v.v] }); },
  more: v => { ui.more[v.v] = !ui.more[v.v]; }, meeting: v => sheet('meeting', { id: v.id }), otterRetry: () => Otter.again(),
  newsUndo: v => { const n = S.brain.news, x = Sync.news().find(x => x.id === v.id), t = x && S.tasks[x.task]; if (!x) return; step('Undone', () => { if (x.log) put('log', x.log, null); else if (t) x.action === 'new' ? put('tasks', t.id, null) : put('tasks', t.id, { ...t, ...x.before, log: (t.log || []).filter(l => l.id !== x.update) }); put('brain', 'news', { ...n, items: n.items.map(y => y === x ? { ...x, undone: true } : y) }); }); },
  delLog: v => step('Deleted', () => put('log', v.id, null)),
  itemTask: v => { const m = Otter.get(v.id), x = m?.items[v.i]; if (x) step('Added to today', () => addTask({ title: x.text, date: D.of(), notes: `From ${m.title}, ${relDay(m.date)}`, from: m.id + '|' + v.i })); },
  syncNow: async () => { const id = Sync.info().trigger; if (!id) return; ui.syncAt = isoNow(); render(); try { await Otter.fire(id); toast('Checking your meetings. It takes a few minutes and updates by itself.'); } catch { ui.syncAt = ''; toast("Couldn't start it. It still runs on its own three times a day."); render(); } },
  wxHelp: () => sheet('weather'),
  wxLink: async () => { const t = ($('#d-town').value || '').trim(); if (!t) return toast('Type your town first'); const l = 'https://weather-in-calendar.com/cal/weather-cal.php?city=' + encodeURIComponent(t.replace(/\s*,\s*/g, ',')) + '&units=metric&temperature=low-high'; Object.assign(ui.sheet, { link: l }); ui.sheet.d.town = t; render(); try { await navigator.clipboard.writeText(l); toast('Link copied'); } catch { toast('Copy the link shown'); } }, wxCheck: async () => { await Cal.retry(); const w = Cal.weather; ui.sheet = null; toast(w ? 'Found ' + w.name : 'No weather calendar yet'); render(); },
  lens: () => sheet('lens'), soloMode: () => { ui.sheet.solo = !(ui.sheet.solo || ui.solo); ui.solo = ''; },
  calTap: v => { if (ui.sheet.solo || ui.solo) { ui.solo = ui.solo === v.id ? '' : v.id; ui.sheet.solo = true; } else { const h = cfg().hideCals; setCfg({ hideCals: h.includes(v.id) ? h.filter(x => x !== v.id) : [...h, v.id] }); } },
  hear: () => { if (!window.speechSynthesis) return toast("This device can't read aloud here"); if (speechSynthesis.speaking) return speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(dayText(ui.day).replace(/\n/g, '. ')); u.lang = 'en-GB'; speechSynthesis.speak(u); },
  copyDay: async () => { try { await navigator.clipboard.writeText(dayText(ui.day)); toast('Day copied'); } catch { toast("Couldn't reach the clipboard"); } }, day: v => { ui.drafts = {}; go('daily', { day: v.v === 'today' ? D.of() : v.v }); }, shift: v => { ui.drafts = {}; ui.day = D.add(ui.day, +v.v); },
  mode: v => { ui.mode = v.v; draw.key = ''; }, pview: v => { ui.pview = v.v; }, hspan: v => { ui.hspan = v.v; }, pnow: () => { ui.pdate = D.of(); },
  pshift: v => { const n = +v.v, k = ui.tab === 'habits' ? ui.hspan : ui.pview; ui.pdate = k === 'week' ? D.add(ui.pdate, 7 * n) : D.addMonths(D.month(ui.pdate), k === 'year' ? 12 * n : n); },
  openMonth: v => { ui.pview = 'month'; ui.pdate = v.v; }, yday: v => { if (!ui.brush) A.day(v); }, brush: v => { ui.brush = ui.brush === v.v ? '' : v.v; },
  openList: v => go('lists', { list: v.v }),
  toggle: v => toggle(v.id), edit: v => openTask(v.id), tomorrow: v => move(v.id, D.add(D.of(), 1)), newOn: v => newTask({ date: v.v }),
  gridNew: (v, e) => { if (e.target.closest('.blk')) return; const m = Math.floor((e.clientY - e.target.closest('.hours').getBoundingClientRect().top) / PX / 30) * 30; newTask({ time: T.str(Math.max(0, Math.min(1410, m))), dur: 30 }); },
  asideTask: v => { const t = S.tasks[v.id]; step(t.aside ? 'Back in play' : 'Set aside', () => upd('tasks', v.id, { aside: !t.aside, ...(!t.aside && { date: null, time: null }) })); ui.sheet = null; },
  suggest: () => suggestTimes(ui.day), dropDrafts: () => { ui.drafts = {}; },
  keepDrafts: () => { step('Times kept', () => Object.entries(ui.drafts).forEach(([id, m]) => S.tasks[id] && upd('tasks', id, { time: T.str(m), dur: S.tasks[id].dur || 30 }))); ui.drafts = {}; },
  planSuggest: () => { go('daily', { day: D.of() }); suggestTimes(D.of()); },
  event: v => sheet('event', { id: v.id }), eventTask: v => { const e = Cal.get(v.id); newTask({ title: 'Prep: ' + e.title, date: e.from }); },
  calRetry: () => Cal.retry(), calRefresh: () => { Cal.refresh(D.week(ui.day), D.add(D.week(ui.day), 6), cfg().hideCals); toast('Refreshing events'); },
  newHabit: () => newHabit(), template: v => newHabit(TEMPLATES[v.v]), editHabit: v => sheet('habit', { d: { ...S.habits[v.id] } }),
  habitDay: v => { const d = ui.sheet.d, a = d.days?.length ? [...d.days] : [0, 1, 2, 3, 4, 5, 6], n = +v.v; d.days = a.includes(n) ? a.filter(x => x !== n) : [...a, n].sort(); if (d.days.length === 7) d.days = []; },
  habitTick: v => habitSet(v.id, v.day, (S.habits[v.id].log || {})[v.day] === 1 ? null : 1),
  habitStep: v => { const h = S.habits[v.id], n = Math.max(0, (H.val(h, v.day) || 0) + v.v * (+h.step || 1)); habitSet(v.id, v.day, n || null); },
  habitLog: v => sheet('hlog', { id: v.id, day: v.day, d: { v: H.val(S.habits[v.id], v.day) ?? '' } }),
  habitSkip: v => { habitSet(v.id, v.day, (S.habits[v.id].log || {})[v.day] === 's' ? null : 's'); ui.sheet = null; },
  delHabit: v => { step('Habit deleted', () => put('habits', v.id, null)); ui.sheet = null; },
  note: v => go('notes', { note: v.id }), newNote: () => { const id = uid(); if (put('notes', id, { id, title: '', body: '', book: ui.book === '~' ? '' : ui.book, tags: [], at: isoNow() })) { go('notes', { note: id }); requestAnimationFrame(() => requestAnimationFrame(() => $('#n-title')?.focus())); } },
  pinNote: () => upd('notes', ui.note, { pin: !S.notes[ui.note].pin }), delNote: () => { step('Note deleted', () => put('notes', ui.note, null)); ui.note = ''; },
  search: () => sheet('search', { q: '' }), settings: () => sheet('settings'), close: () => { ui.sheet = null; }, undo: () => { $('#toast').classList.remove('on'); undoLast(); },
  set: v => { const [k, x] = v.v.split(':'); setCfg({ [k]: k === 'start' ? +x : x, ...(v.v === 'photo:stay' && { photoSkip: PHOTOS.indexOf(Photo.now()) }) }); }, secUp: v => { const s = [...cfg().sections], i = s.indexOf(v.v); [s[i - 1], s[i]] = [s[i], s[i - 1]]; setCfg({ sections: s }); },
  backup: async () => { const t = JSON.stringify({ foolscap: 1, ...S, brain: undefined }); try { await navigator.clipboard.writeText(t); toast('Backup copied'); } catch { ui.sheet.d.paste = t; toast("Couldn't reach the clipboard. Copy it from the box below."); render(); } },
  restore: () => {
    let d; try { d = JSON.parse(ui.sheet.d.paste); } catch { } if (!d?.foolscap) return toast("That doesn't look like a backup");
    let n = 0; step('', () => Store.COLLS.filter(c => c !== 'brain').forEach(c => Object.entries(d[c] || {}).forEach(([id, doc]) => { if (doc && typeof doc === 'object' && /^[\w.~:@+-]+$/.test(id)) { put(c, id, doc); n++; } }))); ui.sheet.d.paste = ''; toast(`${plural(n, 'item')} restored`, true);
  },
};
const F = { // forms: data-s="name"
  book: () => {
    const { d, isNew } = ui.sheet, name = (d.name || '').trim() || 'Notebook', o = { name, cover: d.cover, band: d.band, paper: d.paper, font: d.font, ink: +d.ink || 0 }; ui.sheet = null;
    if (!isNew) return upd('books', d.id, o); const id = 'b' + uid(); put('books', id, { id, ...o, order: Date.now(), at: isoNow() }); ui.nb.id = id; ui.nb.n = 1;
  },
  ...LoopForms, ...ActForms,
  quick: () => {
    const i = $('#quick'), p = Core.parse(i.value, base()); if (!p.title) return i.focus();
    if (ui.tab === 'home' && ui.map[0] && !p.list) { const ar = Home.areas().find(x => x.id === ui.map[0]); p.list = ar?.name || ''; if (ar?.topics?.some(t => t.id === ui.map[1])) p.topic = ui.map[1]; }
    if (ui.tab === 'lists' && ui.list[0] === '@' && !p.list) p.list = ui.list.slice(1); if (ui.tab === 'lists' && ui.list[0] === '#') p.tags = [...new Set([...p.tags, ui.list.slice(1)])];
    if (addTask(p)) { i.value = ui.quick = ''; toast(`Added${p.date ? ' to ' + low(p.date) : p.aside ? ', set aside' : ', unscheduled'}`); }
  },
  task: () => {
    const d = ui.sheet.d, title = d.title.trim(); if (!title) return;
    const subs = (d.subs || '').split('\n').map(s => s.trim()).filter(Boolean).map(s => { const m = s.match(/^\[(x| )?\]\s*(.*)$/i); return { t: m ? m[2] : s, d: !!m && /x/i.test(m[1] || '') }; }).filter(s => s.t);
    const was = S.tasks[d.id], o = { ...d, title, due: d.due || null, to: (d.to || '').trim(), wait: !!d.wait, log: was?.log || [], date: d.date || null, time: d.time || null, dur: +d.dur || null, pri: +d.pri || 0, tags: (d.tags || '').toLowerCase().split(/[\s,#]+/).filter(Boolean), list: (d.list || '').trim(), subs };
    if (o.date && o.date !== was?.date) o.aside = false; if (o.time && !o.date) o.date = D.of(); if (o.date && o.date !== S.tasks[o.id]?.date) o.anchor = +o.date.slice(8);
    const tp = Topics.get(o.topic); if (tp && tp.area.name !== o.list) { if (o.list && o.list !== (was?.list || ui.sheet.list0 || '')) o.topic = ''; else o.list = tp.area.name; } // the one you changed wins
    let ok; step('', () => { ok = ui.sheet.isNew ? addTask(o) : upd('tasks', d.id, o); }); if (ok) ui.sheet = null;
  },
  habit: () => {
    const d = ui.sheet.d; if (!d.name.trim()) return; const id = d.id || uid(), log = S.habits[id]?.log || {}; let ok;
    step('', () => { ok = put('habits', id, { order: Date.now(), ...d, id, log, name: d.name.trim(), target: d.kind === 'check' && d.period === 'day' ? 1 : +d.target || 1, step: +d.step || 1, limit: d.kind !== 'check' && !!d.limit, c: +d.c || 1, e: (d.e || '').trim() }); }); if (ok) ui.sheet = null;
  },
  health: () => { const { d } = ui.sheet, h = {}; for (const k of ['steps', 'sleep']) if (d[k] !== '' && d[k] != null) h[k] = Math.max(0, +d[k]); if (setDay(D.of(), { health: h })) ui.sheet = null; },
  hlog: () => { const { id, day, d } = ui.sheet; habitSet(id, day, d.v === '' ? null : Math.max(0, +d.v)); ui.sheet = null; },
  journal: f => { const t = f.elements.text, text = t.value.trim(), id = uid(); if (text && put('journal', id, { id, date: t.dataset.day, at: isoNow(), text })) t.value = ''; },
};
const C = { // committed field changes: data-c="name"
  ...ActChanges,
  sub: (v, e) => { const subs = S.tasks[v.id].subs.map((s, i) => i === +v.i ? { ...s, d: e.checked } : s); upd('tasks', v.id, { subs }); },
  focus: (v, e) => setDay(v.day, { [v.v]: e.value.trim() }), journal: (v, e) => { const t = e.value.trim(); step(t ? '' : 'Entry deleted', () => t ? upd('journal', v.id, { text: t }) : put('journal', v.id, null)); },
  filter: (v, e) => { ui.filter = e.value; }, book: (v, e) => { ui.book = e.value; }, planDate: (v, e) => { if (/^\d{4}-/.test(e.value) && e.value > '2000') A.planDo({ id: v.id, v: e.value }); },
  section: (v, e) => setCfg({ hide: e.checked ? cfg().hide.filter(x => x !== v.v) : [...cfg().hide, v.v] }), cal: (v, e) => setCfg({ hideCals: e.checked ? cfg().hideCals.filter(x => x !== v.v) : [...cfg().hideCals, v.v] }),
  setv: (v, e) => { if (v.v === 'town' && !e.value.trim()) return; if (e.value || v.v === 'vips') setCfg({ [v.v]: e.value }); if (v.v === 'vips') Mail.again(); },
  dur: (v, e) => upd('tasks', v.id, { dur: +e.value || null }),
  area: (v, e) => { // renaming an area carries its tasks along; clearing one takes it off the map and leaves its tasks alone
    const n = e.value.trim(), items = Areas.all(), a = items.find(x => x.id === v.v); if (items.some(x => x !== a && x.name.toLowerCase() === n.toLowerCase()) || (!a && !n)) return;
    step(a && !n ? `${a.name} is off the map. Its tasks are still in Lists` : '', () => { put('meta', 'areas', { items: !a ? [...items, { id: uid(), name: n }] : n ? items.map(x => x === a ? { ...a, name: n } : x) : items.filter(x => x !== a) }); if (a && n) vals('tasks').forEach(t => t.list === a.name && upd('tasks', t.id, { list: n })); }); if (!a) e.value = '';
  },
  topic: (v, e) => { const t = Topics.get(e.value); if (t) step(`Moved to ${t.name}`, () => upd('tasks', v.id, { topic: t.id, list: t.area.name })); },
  topicName: (v, e) => { // clearing a topic leaves its tasks in the area, not sorted
    const n = e.value.trim(), items = Areas.all(), a = items.find(x => x.id === v.id), ts = a.topics || [], t = ts.find(x => x.id === v.v); if ((!t && !n) || ts.some(x => x !== t && x.name.toLowerCase() === n.toLowerCase())) return;
    step(t && !n ? `${t.name} is off the map. Its tasks are under Not sorted` : '', () => put('meta', 'areas', { items: items.map(x => x !== a ? x : { ...a, topics: !t ? [...ts, { id: uid(), name: n }] : n ? ts.map(y => y === t ? { ...t, name: n } : y) : ts.filter(y => y !== t) }) })); if (!t) e.value = '';
  },
  aim: (v, e) => setAim(v.v, { text: e.value.trim() }), aimBy: (v, e) => setAim(v.v, { by: e.value }), calArea: (v, e) => setCfg({ calArea: { ...cfg().calArea, [v.id]: e.checked ? v.v : '' } }), intent: (v, e) => e.value.trim() && setCfg({ intents: cfg().intents.map(i => i.id === v.v ? { ...i, name: e.value.trim() } : i) }),
};
let noteT; const noteDraft = {};
function saveNote() {
  clearTimeout(noteT); savePages();
  for (const id in noteDraft) { const o = noteDraft[id]; delete noteDraft[id]; if (S.notes[id] || id.startsWith('jot-')) Store.put('notes', id, { ...(S.notes[id] || { id, title: '', book: '', tags: [] }), ...o, at: isoNow() }); }
}
const N = { // live typing: data-i="name"
  ...BookInput,
  q: (v, e) => { ui.sheet.q = e.value; render(); }, nq: (v, e) => { ui.nq = e.value; render(); }, cap: (v, e) => { ui.cap = e.value; },
  jot: (v, e) => { noteDraft[v.id] = { body: e.value }; clearTimeout(noteT); noteT = setTimeout(saveNote, 700); },
  note: (v, e) => {
    const d = noteDraft[ui.note] ||= {};
    if (v.v === 'body') { // a finished line starting with [] becomes a real task
      liftTask(e, { noteId: ui.note });
    }
    d[v.v] = v.v === 'tags' ? e.value.toLowerCase().split(/[\s,#]+/).filter(Boolean) : e.value; clearTimeout(noteT); noteT = setTimeout(saveNote, 700);
  },
};
const base = () => ui.tab === 'daily' ? ui.day : null;
function preview() {
  const v = $('#quick').value.trim(), el = $('#parsed'); ui.quick = v; if (!v) { el.hidden = true; return; }
  const p = Core.parse(v, base());
  el.hidden = false; el.innerHTML = [p.date ? relDay(p.date) : p.aside ? 'Set aside' : 'Unscheduled', p.time, p.dur && T.dur(p.dur), p.repeat, p.list, ...p.tags.map(t => '#' + t), p.pri && PRI[p.pri] + ' priority'].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join('');
}

// ---------- events ----------
let justDragged = 0;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b || Date.now() - justDragged < 60 || !A[b.dataset.a]) return;
  A[b.dataset.a](b.dataset, e); render();
});
document.addEventListener('submit', e => { const f = e.target.closest('[data-s]'); if (!f) return; e.preventDefault(); F[f.dataset.s](f); render(); });
document.addEventListener('change', e => { const x = e.target; if (x.dataset.c) { C[x.dataset.c](x.dataset, x); render(); } if (x.dataset.d && x.nodeName === 'SELECT') { ui.sheet.d[x.dataset.d] = x.value; render(); } });
document.addEventListener('input', e => { const x = e.target; if (x.id === 'quick') return preview(); if (x.dataset.i) N[x.dataset.i]?.(x.dataset, x, e); if (x.dataset.d && ui.sheet) ui.sheet.d[x.dataset.d] = x.value; });
document.addEventListener('focusout', e => { if (/^(note|jot|pg)$/.test(e.target.dataset?.i)) { saveNote(); render(); } });
$('#sheet').addEventListener('close', () => { ui.sheet = null; }); $('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') { ui.sheet = null; render(); } });
const paged = () => ui.tab === 'planner' || ui.tab === 'habits';
document.addEventListener('keydown', e => {
  const typing = /INPUT|TEXTAREA|SELECT/.test(e.target.nodeName), blank = e.target.id === 'quick' && !e.target.value;
  if ((e.metaKey || e.ctrlKey) && e.key === 'z' && (!typing || blank)) { e.preventDefault(); undoLast(); return; }
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && 'enter' in e.target.dataset) { e.preventDefault(); return e.target.form.requestSubmit(); }
  if (e.target.name === 'text' && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) return e.target.form.requestSubmit();
  if (typing || ui.sheet || e.metaKey || e.ctrlKey || e.altKey) { if (e.key === 'Escape' && e.target.id === 'quick') { ui.adding = false; e.target.blur(); render(); } return; }
  const k = { n: A.quick, '/': A.search, t: () => paged() ? A.pnow() : A.day({ v: 'today' }), p: A.planDay, c: A.clearOut, e: A.shutDay, ArrowLeft: () => ui.tab === 'book' ? A.nbPrev() : paged() ? A.pshift({ v: -1 }) : ui.tab === 'daily' && A.shift({ v: -1 }), ArrowRight: () => ui.tab === 'book' ? A.nbNext() : paged() ? A.pshift({ v: 1 }) : ui.tab === 'daily' && A.shift({ v: 1 }), 1: () => go('home', { map: [] }), 2: () => go('daily'), 3: () => go('planner'), 4: () => go('journal'), 5: () => go('lists'), 6: () => go('book'), 7: () => go('habits'), 8: () => go('summary'), l: A.lens }[e.key];
  if (k) { e.preventDefault(); k(); render(); }
});

// Drag by the dots: reorder, move to another day, onto the timeline, or back to the tray. Drag a block's foot to resize.
const hitAt = (x, y, sel) => document.elementFromPoint(x, y)?.closest(sel);
document.addEventListener('pointerdown', e => {
  if (ui.adding && !$('#quick').value && !e.target.closest('#composer,#toast,[data-a=quick]')) { ui.adding = false; render(); }
  const p = e.target.closest('[data-paint]');
  if (p && ui.brush) { e.preventDefault(); batch = []; dragging = { paint: 1, seen: {} }; paint(p); return; }
  const z = e.target.closest('[data-size]'); if (z) { e.preventDefault(); const t = S.tasks[z.dataset.size]; dragging = { size: t.id, el: z.parentNode, y: e.clientY, dur: t.dur || 30, n: t.dur || 30 }; return; }
  const g = e.target.closest('[data-grip]'); if (!g) return; e.preventDefault();
  const el = g.parentNode, r = el.getBoundingClientRect(); dragging = { id: g.dataset.grip, el, x: e.clientX, y: e.clientY, dy: e.clientY - r.top };
});
function paint(b) { const d = b.dataset.paint; if (dragging.seen[d]) return; dragging.seen[d] = 1; if (ui.brush === 'rub') { if (S.days[d]?.mark) setDay(d, { mark: null }); b.className = ''; } else { const i = cfg().intents.find(x => x.id === ui.brush); if (setDay(d, { mark: { i: ui.brush, cap: ui.cap.trim() } })) b.className = 'marked i' + i.c; } }
document.addEventListener('pointermove', e => {
  const g = dragging; if (!g || g.nb) return;
  if (g.paint) { const b = hitAt(e.clientX, e.clientY, '[data-paint]'); if (b) paint(b); return; }
  if (g.size) { g.n = Math.max(15, Math.round((g.dur + (e.clientY - g.y) / PX) / 15) * 15); g.el.style.height = g.n * PX - 2 + 'px'; return; }
  if (!g.ghost) { if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return; g.ghost = document.createElement('div'); g.ghost.className = 'ghost'; g.ghost.textContent = S.tasks[g.id].title; document.body.append(g.ghost); g.el.classList.add('lifted'); }
  g.ghost.style.transform = `translate(${e.clientX + 12}px,${e.clientY - 18}px)`; g.last = e;
  document.querySelectorAll('.over-drop').forEach(x => x.classList.remove('over-drop'));
  const t = hitAt(e.clientX, e.clientY, '[data-row],[data-drop-time],[data-drop-day],[data-drop-tray]'); if (t) t.classList.add('over-drop');
  const time = hitAt(e.clientX, e.clientY, '[data-drop-time]'); g.ghost.textContent = (time ? T.str(slot(g, e, time)) + ' ' : '') + S.tasks[g.id].title;
  const sc = hitAt(e.clientX, e.clientY, '#grid,#dr') || $('#main'), r = sc.getBoundingClientRect(); if (e.clientY > r.bottom - 40) sc.scrollTop += 12; else if (e.clientY < r.top + 40) sc.scrollTop -= 12;
});
const slot = (g, e, el) => Math.max(0, Math.min(1425, Math.round((e.clientY - (g.el.classList.contains('blk') ? g.dy : 0) - el.getBoundingClientRect().top) / PX / 15) * 15));
function endDrag(e) {
  const g = dragging; if (!g || g.nb) return; dragging = null; document.querySelectorAll('.over-drop,.lifted').forEach(x => x.classList.remove('over-drop', 'lifted')); g.ghost?.remove();
  if (g.paint) { const b = batch; batch = null; if (b.length) { undo.push(b); toast(ui.brush === 'rub' ? 'Rubbed out' : plural(b.length, 'day') + ' painted', true); } justDragged = Date.now(); return render(); }
  if (e.type === 'pointercancel') return render();
  justDragged = Date.now();
  if (g.size) { step('', () => upd('tasks', g.size, { dur: g.n })); return render(); }
  if (!g.ghost) { justDragged = 0; return render(); }
  const at = s => hitAt(e.clientX, e.clientY, s), t = S.tasks[g.id], time = at('[data-drop-time]'), tray = at('[data-drop-tray]'), row = at('[data-row]'), day = at('[data-drop-day]');
  if (time) { const m = slot(g, e, time); if (ui.drafts[g.id] != null) ui.drafts[g.id] = m; else step('Set for ' + T.str(m), () => upd('tasks', g.id, { date: time.dataset.dropTime, time: T.str(m), dur: t.dur || 30 })); }
  else if (tray && g.el.classList.contains('blk')) { if (ui.drafts[g.id] != null) delete ui.drafts[g.id]; else if (t.time) step('Time cleared', () => upd('tasks', g.id, { time: null })); }
  else if (day && (day.dataset.dropDay !== t.date)) move(g.id, day.dataset.dropDay);
  else if (row && row.dataset.row !== g.id) {
    const o = S.tasks[row.dataset.row], sib = [...row.parentNode.children].map(x => S.tasks[x.dataset.row]).filter(x => x && x.id !== g.id), r = row.getBoundingClientRect(), i = sib.indexOf(o) + (e.clientY > r.top + r.height / 2 ? 1 : 0), a = sib[i - 1]?.order, b = sib[i]?.order;
    step('', () => upd('tasks', g.id, { order: a == null ? (b ?? 0) - 1000 : b == null ? a + 1000 : (a + b) / 2 }));
  }
  render();
}
document.addEventListener('pointerup', endDrag); document.addEventListener('pointercancel', endDrag);

let sw = null; // swipe between days
document.addEventListener('touchstart', e => { sw = e.touches.length === 1 && e.target.closest('[data-swipe]') && !e.target.closest('input,textarea,.grip,[data-size]') ? e.touches[0] : null; }, { passive: true });
document.addEventListener('touchend', e => { if (!sw || dragging) return; const t = e.changedTouches[0], x = t.clientX - sw.clientX, y = t.clientY - sw.clientY; sw = null; if (Math.abs(x) > 70 && Math.abs(y) < 45) { justDragged = Date.now(); A.shift({ v: x < 0 ? 1 : -1 }); render(); } });

// ---------- start ----------
try { Object.assign(ui, JSON.parse(localStorage.getItem('foolscap-ui') || '{}')); } catch { }
if (ui.pview === 'habits') ui.pview = 'week';
const fromHash = () => { const h = location.hash.slice(1); if (TABS[h]) ui.tab = h; };
fromHash(); addEventListener('hashchange', () => { fromHash(); render(); });
let lastDay = D.of(), lastRefresh = Date.now(); // turn the page at midnight
const wake = () => {
  if (D.of() !== lastDay) { if (ui.day === lastDay) ui.day = D.of(); lastDay = D.of(); }
  if (!document.hidden && Date.now() - lastRefresh > 3e5) { lastRefresh = Date.now(); const w = D.week(ui.day); Cal.refresh(w, D.add(D.of(), 6) > D.add(w, 6) ? D.add(D.of(), 6) : D.add(w, 6), cfg().hideCals); }
  render();
};
(function tock() { setTimeout(() => { wake(); tock(); }, 60050 - Date.now() % 60000); })(); // on the minute, so the clock is right
 document.addEventListener('visibilitychange', () => { saveNote(); wake(); });
const hot = window.claude?.hot;
hot?.snapshot?.(() => { saveNote(); return { ui, quick: $('#quick').value, jn: [...document.querySelectorAll('textarea[name=text]')].map(t => [t.id, t.value]) }; });
const boot = d => { if (d?.ui) { Object.assign(ui, d.ui); $('#quick').value = d.quick || ''; } render(); (d?.jn || []).forEach(([id, v]) => requestAnimationFrame(() => { const t = document.getElementById(id); if (t) t.value = v; })); };
if (hot?.ready) hot.ready(boot); else boot(hot?.data);
Store.init(render, toast); Cal.init(render); Otter.init(render); Mail.init(render); Reader.init(); Health.init(render);

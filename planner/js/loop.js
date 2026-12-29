// The daily loop: clear out what has slipped, plan a day that fits, close it. Each part is a sheet, and every choice saves as you go, so you can stop anywhere.
const BATCH = 10;
const nextWork = () => D.add(D.of(), { 4: 3, 5: 2 }[D.dow(D.of())] || 1); // Friday and Saturday close onto Monday
const sugs = () => vals('inbox').sort((a, b) => (b.at || '').localeCompare(a.at || ''));
const openOn = d => Q.day(d).filter(t => !t.done);

// ---------- does the day fit? ----------
function dayLoad(d, more = []) {
  const c = cfg(), to = T.min(c.to), from = Math.max(T.min(c.from), d === D.of() ? nowMin() : 0), ts = [...openOn(d).filter(t => !t.wait), ...more];
  return { ...Core.load(ts, Q.events(d).filter(e => !e.allDay && !e.free).map(e => [e.s, e.e]), from, to), n: ts.length, late: d === D.of() && nowMin() >= to };
}
function loadLine(d, more) {
  if (d < D.of()) return ''; const l = dayLoad(d, more); if (!l.n) return '';
  if (l.late) return `<p class="fit">Working hours are over, with ${plural(l.n, 'task')} left. <button class="link" data-a="shutDay">Close the day</button></p>`;
  const over = l.need - l.free, about = l.guess ? 'about ' : '';
  return `<p class="fit ${over > 0 ? 'over' : ''}">${over > 0 ? `<b>${T.dur(over)} too much.</b> ` : ''}You've planned ${about}${T.dur(l.need)} and have ${l.free ? T.dur(l.free) : 'no time'} free. <button class="link" data-a="trimDay" data-v="${d}">${over > 0 ? 'Trim it' : 'Adjust'}</button></p>`;
}
// The row of buttons under the focus picks.
function loopBar() {
  const o = Q.overdue().length, s = sugs().length, shut = S.days[D.of()]?.shut, end = nowMin() >= T.min(cfg().to) - 60, what = [o && `${o} past ${o === 1 ? 'its' : 'their'} date`, s && `${plural(s, 'suggestion')} to check`].filter(Boolean).join(' and ');
  return `${what ? `<p class="hint">${what}. <button class="link" data-a="clearOut">Clear ${o + s === 1 ? 'it' : 'them'} out</button></p>` : ''}<div class="row loop"><button class="${end ? 'soft' : 'solid'}" data-a="planDay">Plan your day</button><button class="${end && !shut ? 'solid' : 'soft'}" data-a="shutDay">${shut ? 'Day closed' : 'Close the day'}</button></div>`;
}

const clearIds = seen => [...Q.overdue().map(t => t.id), ...sugs().map(x => 'in:' + x.id)].filter(i => !seen.includes(i));
const choice = (a, id, v, n, c = 'soft') => `<button class="${c}" data-a="${a}" data-id="${esc(id)}" data-v="${v}">${n}</button>`;
const areaName = id => Areas.all().find(a => a.id === id)?.name || '';

Object.assign(Sheet, {
  plan({ ids, at, kind, seen }) {
    const live = i => i.startsWith('in:') ? S.inbox[i.slice(3)] : S.tasks[i] && !S.tasks[i].done, id = ids.slice(at).find(live), today = D.of();
    if (!id) {
      const rest = kind === 'clear' ? clearIds(seen).length : 0, ts = openOn(today), un = ts.filter(x => !x.time).length;
      return `<h2>${rest ? "That's a good chunk" : ids.length ? "That's the lot" : 'Nothing to sort out'}</h2>${rest ? `<p>${rest} still to look at. They'll keep, or do another batch now.</p>` : ''}<p>${plural(ts.length, 'task')} on today’s page, ${plural(Q.events(today).filter(e => !e.allDay).length, 'event')} in the calendar.</p>${loadLine(today)}<ul class="mini">${ts.slice(0, 12).map(x => `<li>${x.time ? `<b>${x.time}</b> ` : ''}${esc(x.title)}</li>`).join('')}</ul><footer>${rest ? '<button class="solid" data-a="clearMore">Do another batch</button>' : un ? '<button class="solid" data-a="planSuggest">Pencil in some times</button>' : ''}<button class="soft" data-a="close">Done</button></footer>`;
    }
    const i = ids.indexOf(id), head = `<h2>${kind === 'clear' ? 'Clear-out' : 'Plan your day'}</h2><div class="prog"><i style="width:${i / ids.length * 100}%"></i></div>`, count = `${i + 1} of ${ids.length}. `;
    if (id.startsWith('in:')) {
      const x = S.inbox[id.slice(3)], b = (v, n, c) => choice('sugDo', x.id, v, n, c), t = x.task && S.tasks[x.task], log = LOGS[x.kind], soon = x.due >= today;
      return `${head}<p class="hint">${count}Claude wasn't sure about this${x.source ? `, from ${esc(x.source)}` : ''}</p><p class="pcard">${esc(x.title)}</p>${x.notes ? `<p class="why">${esc(x.notes)}</p>` : ''}<div class="picks">${t ? b('done', "Yes, it's done", 'solid') + b('no', 'Not yet') : log ? b('log', 'Keep a record', 'solid') + b('today', 'Make it a task') + b('no', 'Not needed') : b('today', 'Do today', 'solid') + b('next', 'Next week') + b('add', soon ? 'Add for ' + low(x.due) : 'Add, no date') + b('wait', 'Waiting on them') + b('no', 'Not needed')}</div><footer>${choice('sugDo', x.id, 'skip', 'Skip for now')}</footer>`;
    }
    const t = S.tasks[id], day = dayOf(t), n = day ? D.diff(today, day) : 0, b = (v, l, c) => choice('planDo', t.id, v, l, c), last = (t.log || []).at(-1);
    const why = [t.list, t.aside ? 'Set aside' : !day ? 'Unscheduled' : t.wait ? `Waiting on someone, due ${low(day)}` : n > 21 ? `${Math.floor(n / 7)} weeks past its date. Still real?` : `Was due ${low(day)}`].filter(Boolean).join('. ');
    return `${head}<p class="hint">${count}${esc(why)}</p><p class="pcard">${esc(t.title)}</p>${t.to ? `<p class="why"><b>Promised to ${esc(t.to)}</b></p>` : ''}${last || t.notes ? `<p class="why">${esc(clip(last?.text || t.notes, 220))}${last?.source ? ` <small>${esc(last.source)}</small>` : ''}</p>` : ''}<div class="picks">${b('today', t.wait ? 'Chase today' : 'Today', 'solid')}${b('tomorrow', 'Tomorrow')}${b('next', 'Next week')}${t.wait ? '' : b('wait', 'Waiting on them')}${b('aside', t.aside ? 'Leave aside' : 'Set aside')}${b('done', 'Already done')}${b('bin', kind === 'clear' ? 'Drop it' : 'Delete')}</div>${field('Or pick a date', `<input id="pdate" type="date" data-c="planDate" data-id="${esc(t.id)}">`)}<footer>${b('skip', 'Skip for now')}</footer>`;
  },
  trim({ day }) {
    const n = Object.fromEntries(Home.items().map(x => [x.id, x.n])), ts = openOn(day).filter(t => !t.wait).sort((a, b) => (n[a.id] || 0) - (n[b.id] || 0)), tmr = day === D.of() ? 'Tomorrow' : 'Next day';
    return `<h2>Make ${low(day)} fit</h2>${loadLine(day).replace(/ <button.*<\/button>/, '') || '<p class="hint">Nothing left on this day.</p>'}<p class="hint">Easiest to move first. Anything without a time counts as 30 minutes.</p><ul class="left">${ts.map(t => `<li data-k="${esc(t.id)}"><b>${esc(t.title)}</b><div><select id="du-${esc(t.id)}" data-c="dur" data-id="${esc(t.id)}" aria-label="How long: ${esc(t.title)}">${[...new Set([0, 10, 15, 30, 45, 60, 90, 120, 180, 240, t.dur || 0])].sort((a, b) => a - b).map(m => `<option value="${m || ''}" ${m === (t.dur || 0) ? 'selected' : ''}>${m ? T.dur(m) : 'Not set'}</option>`).join('')}</select>${choice('leftDo', t.id, D.add(day, 1), tmr)}${choice('leftDo', t.id, D.add(D.week(day), 7), 'Next week')}</div></li>`).join('')}</ul><footer><button class="solid" data-a="close">Done</button></footer>`;
  },
  shut({ d, top }) {
    const today = D.of(), nx = nextWork(), nd = nx === D.add(today, 1) ? 'Tomorrow' : D.fmt(nx, { weekday: 'long' }), done = vals('tasks').filter(t => t.done && t.doneAt && D.of(new Date(t.doneAt)) === today), left = openOn(today);
    const xs = Home.items().filter(x => !x.wait && (!x.later || S.tasks[x.id].date === nx)), pool = [...new Set([...top.filter(i => S.tasks[i] && !S.tasks[i].done), ...openOn(nx).filter(t => !t.wait).map(t => t.id), ...xs.filter(x => !x.mine).map(x => x.id)])].slice(0, 6), extra = top.filter(i => S.tasks[i] && dayOf(S.tasks[i]) !== nx).map(i => S.tasks[i]);
    return `<h2>Close the day</h2><h3>Got done</h3>${done.length ? `<ul class="mini">${done.map(t => `<li>${esc(t.title)}</li>`).join('')}</ul>` : '<p class="hint">Nothing ticked off here. Meetings and rest count too.</p>'}
      <h3>Left over${left.length > 1 ? ` <button class="link" data-a="leftAll" data-v="${nx}">Move all ${left.length} to ${low(nx) === 'tomorrow' ? 'tomorrow' : nd}</button>` : ''}</h3>${left.length ? `<ul class="left">${left.map(t => `<li data-k="${esc(t.id)}"><b>${esc(t.title)}</b><div>${choice('leftDo', t.id, nx, nd)}${choice('leftDo', t.id, D.add(D.week(today), 7), 'Next week')}${choice('leftDo', t.id, 'aside', 'Set aside')}${choice('leftDo', t.id, 'done', 'Done')}</div></li>`).join('')}</ul>` : '<p class="hint">Nothing. Today’s page is clear.</p>'}
      <h3>Top three for ${nd === 'Tomorrow' ? 'tomorrow' : nd}</h3>${pool.length ? `<ul class="tops">${pool.map(i => `<li data-k="${esc(i)}"><button data-a="topPick" data-id="${esc(i)}" aria-pressed="${top.includes(i)}"><i>${top.includes(i) ? top.indexOf(i) + 1 : ''}</i><span>${esc(S.tasks[i].title)}</span></button></li>`).join('')}</ul>${loadLine(nx, extra).replace(/ <button.*<\/button>/, '')}` : '<p class="hint">Nothing waiting. Enjoy it.</p>'}
      <form data-s="shut">${field('A line about today, if you like', inp('line', d.line, 'text', 'placeholder="It goes in your journal"'))}<footer><button class="solid">Close the day</button></footer></form>`;
  },
});

const LoopActions = {
  planDay: () => sheet('plan', { kind: 'plan', seen: [], ids: [...Q.overdue().map(t => t.id), ...Home.items().filter(x => !x.wait && !x.due).slice(0, 5).map(x => x.id)], at: 0 }), // the five undated tasks that pull hardest, not the whole pile
  clearOut: () => { const ids = clearIds([]).slice(0, BATCH); sheet('plan', { kind: 'clear', seen: ids, ids, at: 0 }); },
  clearMore: () => { const seen = ui.sheet.seen, ids = clearIds(seen).slice(0, BATCH); sheet('plan', { kind: 'clear', seen: [...seen, ...ids], ids, at: 0 }); },
  planDo: v => {
    const p = ui.sheet, d = D.of(), k = v.v, id = v.id, to = S.tasks[id]?.to, day = k === 'today' ? d : k === 'tomorrow' ? D.add(d, 1) : D.add(D.week(d), 7);
    if (k === 'done') toggle(id); else if (k === 'bin') step('Task deleted', () => put('tasks', id, null)); else if (k === 'aside') step('Set aside', () => upd('tasks', id, { aside: true, date: null, due: null, time: null }));
    else if (k === 'wait') step(`Waiting on them. It comes back ${low(day)}`, () => upd('tasks', id, { wait: true, date: day, due: null, time: null, log: logged(S.tasks[id], 'Now waiting on someone else') }));
    else if (k !== 'skip') { const x = /^\d/.test(k) ? k : day; move(id, x, to && x > d ? `Moved to ${low(x)}. Worth telling ${to}` : ''); }
    p.at = p.ids.indexOf(id) + 1;
  },
  sugDo: v => {
    const x = S.inbox[v.id], k = v.v, d = D.of(), p = ui.sheet; p.at = p.ids.indexOf('in:' + v.id) + 1; if (!x || k === 'skip') return;
    step({ no: 'Dropped', log: 'Kept in Decisions and wins', done: 'Done' }[k] || 'Added', () => {
      if (k === 'done') upd('tasks', x.task, { done: true, doneAt: isoNow() });
      else if (k === 'log') put('log', x.id, { id: x.id, kind: x.kind, text: x.title, list: areaName(x.board) || x.list || '', date: D.of(new Date(x.at)), at: x.at, source: x.source || '' });
      else if (k !== 'no') addTask({ title: x.title, list: areaName(x.board) || x.list || '', topic: x.topic || '', to: k === 'wait' ? '' : x.person && x.kind === 'promise' ? x.person : '', wait: k === 'wait', date: k === 'today' ? d : k === 'next' || k === 'wait' ? D.add(D.week(d), 7) : null, due: x.due >= d ? x.due : null, notes: x.notes || '', log: [{ id: uid().slice(-6), at: x.at, text: 'Suggested by Claude, added by you', source: x.source || '', by: 'claude' }] });
      put('inbox', x.id, null);
    });
  },
  trimDay: v => sheet('trim', { day: v.v }),
  leftDo: v => { if (v.v === 'done') toggle(v.id); else if (v.v === 'aside') step('Set aside', () => upd('tasks', v.id, { aside: true, date: null, due: null, time: null })); else move(v.id, v.v); },
  leftAll: v => { const ts = openOn(D.of()); step(`${plural(ts.length, 'task')} moved to ${low(v.v)}`, () => ts.forEach(t => shift(t, v.v))); },
  shutDay: () => sheet('shut', { d: {}, top: (S.days[nextWork()]?.top || []).slice(0, 3) }),
  topPick: v => { const p = ui.sheet; if (p.top.includes(v.id)) p.top = p.top.filter(i => i !== v.id); else if (p.top.length < 3) p.top = [...p.top, v.id]; else toast('Three is the limit. Swap one out first'); },
};
const LoopForms = {
  shut: () => {
    const { d, top } = ui.sheet, nx = nextWork(), line = (d.line || '').trim(), id = uid();
    step('Day closed. Enjoy your evening', () => { top.map(i => S.tasks[i]).filter(t => t && !t.done && t.date !== nx).forEach(t => shift(t, nx)); setDay(nx, { top }); setDay(D.of(), { shut: isoNow() }); if (line) put('journal', id, { id, date: D.of(), at: isoNow(), text: line }); });
    ui.sheet = null;
  },
};

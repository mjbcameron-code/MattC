// Pure logic: dates, quick-add parsing, repeats, habits, scheduling. No DOM, no storage.
(function (root) {
  const pad = n => String(n).padStart(2, '0');
  const D = {
    of: (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
    js: s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); },
    add: (s, n) => { const d = D.js(s); d.setDate(d.getDate() + n); return D.of(d); },
    diff: (a, b) => Math.round((D.js(a) - D.js(b)) / 864e5),
    dow: s => (D.js(s).getDay() + 6) % 7, // Monday = 0
    week: (s, start = 0) => D.add(s, -((D.dow(s) - start + 7) % 7)),
    month: s => s.slice(0, 7) + '-01',
    dim: s => { const [y, m] = s.split('-').map(Number); return new Date(y, m, 0).getDate(); },
    addMonths: (s, n, day) => {
      const [y, m, d] = s.split('-').map(Number), t = new Date(y, m - 1 + n, 1, 12), first = D.of(t);
      return first.slice(0, 8) + pad(Math.min(day || d, D.dim(first)));
    },
    fmt: (s, o) => D.js(s).toLocaleDateString('en-GB', o),
    weekNo: s => { const th = D.add(D.week(s), 3); return 1 + Math.floor(D.diff(th, th.slice(0, 4) + '-01-01') / 7); },
    yearDay: s => D.diff(s, s.slice(0, 4) + '-01-01') + 1,
  };
  const T = {
    min: t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; },
    str: m => pad(Math.floor(m / 60)) + ':' + pad(m % 60),
    dur: m => m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? pad(m % 60) : ''),
  };
  const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  const MON = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
  const dayRe = '(mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?|sun(?:day)?)';
  const monRe = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';

  // "Call Sam tomorrow 3pm for 30m #work @Clients !!" -> a task. `base` is the day being viewed.
  function parse(text, base, today = D.of()) {
    let s = ' ' + text.trim() + ' ';
    const t = { title: '', date: base || null, time: null, dur: null, tags: [], list: '', pri: 0, repeat: '', aside: false };
    const take = (re, fn) => {
      const m = s.match(re);
      if (m && fn(m) !== false) { s = s.replace(m[0], ' '); return true; }
      return false;
    };
    while (take(/\s#([\w-]*[a-z][\w-]*)(?=\s)/i, m => { t.tags.push(m[1].toLowerCase()); }));
    take(/\s@([\w-]+)(?=\s)/, m => { t.list = m[1].replace(/_/g, ' '); });
    take(/\s(!{1,3})(?=\s)/, m => { t.pri = m[1].length; });
    take(/\s(someday|set aside)(?=\s)/i, () => { t.aside = true; t.date = null; });
    let dated = false;
    const on = d => { t.date = d; t.aside = false; dated = true; };
    const nextDow = (w, after) => { const n = DAYS.indexOf(w.slice(0, 3).toLowerCase()); return D.add(after, (n - D.dow(after) + 7) % 7); };
    take(/\severy (day|weekday|week|month|year)(?=\s)/i, m => {
      t.repeat = { day: 'daily', weekday: 'weekdays', week: 'weekly', month: 'monthly', year: 'yearly' }[m[1].toLowerCase()];
      if (!t.date) t.date = today;
      if (t.repeat === 'weekdays') while (D.dow(t.date) > 4) t.date = D.add(t.date, 1);
    }) || take(new RegExp('\\severy ' + dayRe + '(?=\\s)', 'i'), m => { t.repeat = 'weekly'; on(nextDow(m[1], today)); });
    const md = (d, mo) => {
      const m = MON.indexOf(mo.slice(0, 3).toLowerCase()) + 1; d = +d;
      let y = +today.slice(0, 4), r = `${y}-${pad(m)}-01`;
      if (d < 1 || d > D.dim(r)) return false;
      r = r.slice(0, 8) + pad(d);
      on(r < today ? (y + 1) + r.slice(4) : r);
    };
    take(/\s(?:on |by )?(today|tonight|tomorrow|tmrw|tmr)(?=\s)/i, m => on(/^tod|^ton/i.test(m[1]) ? today : D.add(today, 1)))
      || take(/\sin (\d{1,3}) (day|week|month)s?(?=\s)/i, m => on(m[2].toLowerCase() === 'month' ? D.addMonths(today, +m[1]) : D.add(today, m[1] * (/week/i.test(m[2]) ? 7 : 1))))
      || take(/\snext week(?=\s)/i, () => on(D.add(D.week(today), 7)))
      || take(new RegExp('\\s(?:on |by )?(\\d{1,2})(?:st|nd|rd|th)? ' + monRe + '(?=\\s)', 'i'), m => md(m[1], m[2]))
      || take(new RegExp('\\s(?:on |by )?' + monRe + ' (\\d{1,2})(?:st|nd|rd|th)?(?=\\s)', 'i'), m => md(m[2], m[1]))
      || (!dated && take(new RegExp('\\snext ' + dayRe + '(?=\\s)', 'i'), m => on(nextDow(m[1], D.add(D.week(today), 7)))))
      || (!dated && take(new RegExp('\\s(?:on |by )?' + dayRe + '(?=\\s)', 'i'), m => on(nextDow(m[1], D.add(today, 1)))));
    const clock = (h, m, ap) => {
      h = +h; m = +(m || 0); ap = (ap || '').toLowerCase();
      if (m > 59 || h > 23 || (ap && (h > 12 || h < 1))) return null;
      if (ap === 'pm' && h < 12) h += 12; if (ap === 'am' && h === 12) h = 0;
      return h * 60 + m;
    };
    take(/\s(?:at |from )?(\d{1,2})(?:[:.](\d\d))?\s?(am|pm)?\s?(?:-|–|to)\s?(\d{1,2})(?:[:.](\d\d))?\s?(am|pm)?(?=\s)/i, m => {
      if (!m[3] && !m[6] && !(m[2] && m[5])) return false;
      let b = clock(m[4], m[5], m[6]), a = clock(m[1], m[2], m[3] || m[6]);
      if (a == null || b == null) return false;
      if (a >= b && !m[3] && m[6]) a = clock(m[1], m[2], 'am');
      if (a >= b) return false;
      t.time = T.str(a); t.dur = b - a;
    }) || take(/\s(?:at )?(\d{1,2})(?:[:.](\d\d))?\s?(am|pm)(?=\s)/i, m => { const c = clock(m[1], m[2], m[3]); if (c == null) return false; t.time = T.str(c); })
      || take(/\s(?:at )?(\d{1,2}):(\d\d)(?=\s)/, m => { const c = clock(m[1], m[2]); if (c == null) return false; t.time = T.str(c); })
      || take(/\sat (\d{1,2})(?=\s)/i, m => { let h = +m[1]; if (h > 23) return false; if (h > 0 && h < 7) h += 12; t.time = T.str(h * 60); });
    take(/\s(?:for )?(\d{1,2})\s?h(?:ours?|rs?)?\s?(\d{1,2})?\s?(?:m(?:in(?:ute)?s?)?)?(?=\s)/i, m => { t.dur = m[1] * 60 + +(m[2] || 0); })
      || take(/\s(?:for )?(\d{1,3})\s?m(?:in(?:ute)?s?)?(?=\s)/i, m => { t.dur = +m[1]; });
    if (!t.dur) t.dur = null;
    if (t.time && !t.date) t.date = today;
    t.title = s.replace(/\s+/g, ' ').trim();
    return t;
  }

  // Next date for a repeating task: after its own date, and never in the past.
  function nextDate(date, rule, today = D.of(), anchor) {
    let n = date, i = 0;
    const day = anchor || +date.slice(8);
    do {
      i++;
      if (rule === 'daily') n = D.add(date, i);
      else if (rule === 'weekdays') { do n = D.add(n, 1); while (D.dow(n) > 4); }
      else if (rule === 'weekly') n = D.add(date, 7 * i);
      else if (rule === 'fortnightly') n = D.add(date, 14 * i);
      else if (rule === 'monthly') n = D.addMonths(date, i, day);
      else if (rule === 'yearly') n = D.addMonths(date, 12 * i, day);
      else return null;
    } while (n < today && i < 5000);
    return n;
  }

  // Habits. log = {date: number | 's'} where 's' is a skipped day.
  const H = {
    due: (h, d) => h.period === 'week' || !h.days || !h.days.length || h.days.includes(D.dow(d)),
    val: (h, d) => { const v = (h.log || {})[d]; return typeof v === 'number' ? v : null; },
    total(h, d) {
      if (h.period !== 'week') return H.val(h, d) || 0;
      const w = D.week(d); let sum = 0, n = 0;
      for (let i = 0; i < 7; i++) { const v = H.val(h, D.add(w, i)); if (v != null) { sum += v; n++; } }
      return h.kind === 'rating' ? (n ? sum / n : 0) : sum;
    },
    target: h => +h.target || 1,
    over: (h, d) => !!h.limit && H.total(h, d) > H.target(h),
    met: (h, d) => h.limit ? !H.over(h, d) : H.total(h, d) >= H.target(h),
    logged(h, d) {
      if (h.period !== 'week') return H.val(h, d) != null;
      const w = D.week(d); for (let i = 0; i < 7; i++) if (H.val(h, D.add(w, i)) != null) return true;
      return false;
    },
    // Skipped and not-due days never break a streak. Today only counts once it is met.
    streak(h, today = D.of()) {
      const first = Object.keys(h.log || {}).sort()[0]; if (!first) return 0;
      const step = h.period === 'week' ? 7 : 1; let d = step === 7 ? D.week(today) : today, n = 0;
      const now = d, stop = step === 7 ? D.week(first) : first;
      for (; d >= stop; d = D.add(d, -step)) {
        if (step === 1 && (!H.due(h, d) || (h.log || {})[d] === 's')) continue;
        if (H.logged(h, d) && H.met(h, d)) n++;
        else if (d !== now || (h.kind === 'check' && (h.log || {})[d] === 0)) break;
      }
      return n;
    },
    // The longest run ever, by the same rules.
    best(h, today = D.of()) {
      const first = Object.keys(h.log || {}).sort()[0]; if (!first) return 0;
      const step = h.period === 'week' ? 7 : 1; let n = 0, top = 0;
      for (let d = step === 7 ? D.week(first) : first; d <= today; d = D.add(d, step)) {
        if (step === 1 && (!H.due(h, d) || (h.log || {})[d] === 's')) continue;
        if (H.logged(h, d) && H.met(h, d)) top = Math.max(top, ++n); else if (d !== today) n = 0;
      }
      return top;
    },
    // Share kept between two days, counted from the first mark. Today only counts once it is marked. Null when there is nothing to go on.
    rate(h, from, to, today = D.of()) {
      const first = Object.keys(h.log || {}).sort()[0]; if (!first) return null;
      const step = h.period === 'week' ? 7 : 1, begin = step === 7 ? D.week(first) : first; let yes = 0, n = 0;
      for (let d = step === 7 ? D.week(from) : from; d <= to && d <= today; d = D.add(d, step)) {
        if (d < begin || (step === 1 && (!H.due(h, d) || (h.log || {})[d] === 's'))) continue;
        const ok = H.logged(h, d) && H.met(h, d);
        if (!ok && (step === 7 ? D.add(d, 6) >= today : d === today && !H.logged(h, d))) continue;
        n++; yes += ok;
      }
      return n ? yes / n : null;
    },
  };

  // Fit untimed tasks into the gaps. busy = [[startMin, endMin]]. Returns {id: startMin}.
  function suggest(tasks, busy, from, to) {
    const taken = busy.map(b => [b[0], b[1]]), out = {};
    const order = [...tasks].sort((a, b) => (b.pri || 0) - (a.pri || 0) || (a.order || 0) - (b.order || 0));
    for (const t of order) {
      const len = t.dur || 30;
      for (let s = Math.ceil(from / 15) * 15; s + len <= to; s += 15)
        if (!taken.some(b => s < b[1] && s + len > b[0])) { out[t.id] = s; taken.push([s, s + len]); break; }
    }
    return out;
  }

  // Is the day realistic? Minutes asked for by the tasks against minutes free of events inside working hours. guess counts tasks with no length, taken as 30.
  function load(tasks, busy, from, to) {
    let free = Math.max(0, to - from), end = from;
    for (const [s, e] of [...busy].sort((a, b) => a[0] - b[0])) { const a = Math.max(s, end), b = Math.min(e, to); if (b > a) free -= b - a; end = Math.max(end, Math.min(e, to)); }
    return { need: tasks.reduce((n, t) => n + (t.dur || 30), 0), free, guess: tasks.filter(t => !t.dur).length };
  }

  // Side-by-side columns for overlapping timeline blocks: adds col and cols.
  function columns(blocks) {
    const bs = [...blocks].sort((a, b) => a.s - b.s || b.e - a.e); let group = [], end = -1;
    const close = () => { const n = Math.max(0, ...group.map(b => b.col + 1)); group.forEach(b => b.cols = n); group = []; };
    for (const b of bs) {
      if (b.s >= end) { close(); end = -1; }
      let c = 0; while (group.some(x => x.col === c && x.e > b.s)) c++;
      b.col = c; group.push(b); end = Math.max(end, b.e);
    }
    close(); return bs;
  }

  // Google Calendar event -> the shape the views use.
  function normEvent(e, cal) {
    const allDay = !!(e.start && e.start.date);
    const s = allDay ? D.js(e.start.date) : new Date(e.start.dateTime), f = allDay ? D.js(e.end.date) : new Date(e.end.dateTime);
    if (isNaN(s) || isNaN(f)) return null;
    const last = allDay ? D.add(e.end.date, -1) : D.of(new Date(Math.max(+s, f - 1)));
    const me = (e.attendees || []).find(a => a.self);
    return {
      id: cal + '|' + e.id, cal, title: e.summary || 'Busy', allDay, from: D.of(s), to: last,
      s: allDay ? 0 : s.getHours() * 60 + s.getMinutes(), e: allDay ? 1440 : f.getHours() * 60 + f.getMinutes(),
      free: e.transparency === 'transparent' || e.availability === 'AVAILABILITY_FREE',
      declined: !!me && me.responseStatus === 'declined', cancelled: e.status === 'cancelled',
      with: (e.attendees || []).filter(a => !a.self && !a.resource).map(a => a.displayName || String(a.email || '').split('@')[0].replace(/[._]/g, ' ')),
      where: e.location || '', note: e.description || '', join: e.conferenceUrl || '', link: e.htmlLink || '',
    };
  }
  // The part of an event that falls on day d.
  const slice = (ev, d) => ({ ...ev, s: ev.from < d ? 0 : ev.s, e: ev.to > d ? 1440 : (ev.e || 1440) });

  // Reads one weather event, e.g. '⛅ 9°/4°', 'Light rain, High 9°C Low 4°C' or '9|4☔'. Null when there is no temperature in the title.
  const SKY = [['storm', /[⛈🌩⚡]/u, /thunder|storm/i], ['snow', /[❄☃⛄🌨]/u, /snow|sleet|hail|flurr/i], ['rain', /[🌧☔🌦]/u, /rain|shower|drizzle/i], ['fog', /🌫/u, /fog|mist|haz[ey]/i], ['part', /[⛅🌤🌥]/u, /part(ly|ial)|interval|scattered|few clouds|mostly (sunny|clear)|bright/i], ['cloud', /☁/u, /cloud|overcast|dull/i], ['wind', /[💨🌬]/u, /wind|gale|breez/i], ['sun', /[☀🌞]/u, /sun|clear|fair/i]];
  function weather(title, note) {
    const t = String(title || '').replace(/[−–—]/g, '-').replace(/℃/g, '°C').replace(/℉/g, '°F').replace(/º/g, '°'), n = String(note || '').replace(/[−–—]/g, '-').replace(/℃/g, '°C').replace(/º/g, '°');
    const read = (s, unit) => {
      const out = [], re = new RegExp('(^|[^\\d.,-])(-?\\d{1,3})(?:[.,]\\d+)?(?:\\s*(?:to|-|/|\\|)\\s*(-?\\d{1,3})(?:[.,]\\d+)?)?\\s*°\\s*(C|F)?', 'gi');
      for (const m of s.matchAll(re)) if (!unit || (m[4] || 'C').toUpperCase() === unit) { out.push(+m[2]); if (m[3] != null) out.push(+m[3]); }
      return out;
    };
    let ts = /°\s*C/i.test(t) ? read(t, 'C') : read(t); const bare = t.match(/^\s*(-?\d{1,2})\|(-?\d{1,2})/); if (!ts.length && bare) ts = [+bare[1], +bare[2]];
    if (!ts.length) return null;
    if (ts.length === 1) { const lab = w => { const m = n.match(new RegExp('\\b(?:' + w + ')\\b[^\\d\\n-]{0,16}(-?\\d{1,3})(?:[.,]\\d+)?\\s*°', 'i')); return m && +m[1]; }; const lo = lab('low|min|minimum'), hi = lab('high|max|maximum'); if (lo != null) ts.push(lo); if (hi != null) ts.push(hi); }
    const sky = s => (SKY.find(k => k[1].test(s)) || SKY.find(k => k[2].test(s)) || [])[0];
    return { hi: Math.max(...ts), lo: ts.length > 1 ? Math.min(...ts) : null, sky: /\bsnow/i.test(n) && !/no snow|thunder/i.test(n) && !/☀|⛅|☁/.test(t) ? 'snow' : sky(t) || sky(n) || '' }; // some feeds draw snow as a storm
  }

  // Reads a health event, e.g. 'Health steps 8,432 sleep 7.5'. Null when it isn't one.
  function health(title) {
    if (!/^\s*health\b/i.test(title || '')) return null; const o = {};
    for (const m of String(title).matchAll(/(steps|sleep|heart|active)\D{0,3}(\d[\d,]*(?:\.\d+)?)/gi)) o[m[1].toLowerCase()] = +m[2].replace(/,/g, '');
    return Object.keys(o).length ? o : null;
  }
  // How hard something pulls, and the two best reasons why. Old dates fade: weeks late usually means the date is wrong, not that it's urgent.
  function score(x, today) {
    const why = []; const add = (n, w) => why.push([n, w]), l = x.due ? D.diff(x.due, today) : null, days = n => `${n} day${n === 1 ? '' : 's'}`;
    if (l != null) { if (l < -21) add(8, `${Math.floor(-l / 7)} weeks past its date`); else if (l < -7) add(26, `${days(-l)} late`); else if (l < 0) add(38, `${days(-l)} late`); else if (l === 0) add(48, 'Due today'); else if (l === 1) add(36, 'Due tomorrow'); else if (l <= 7) add(22, `Due in ${days(l)}`); }
    if (x.top) add(100, 'You picked this for today'); else if (x.mine && l !== 0) add(44, "In today's plan");
    if (x.sees) { const n = D.diff(x.sees, today); add(40, `You see ${x.to} ${n === 0 ? 'today' : n === 1 ? 'tomorrow' : 'on ' + D.fmt(x.sees, { weekday: 'long' })}`); } else if (x.to) add(16, `Promised to ${x.to}`);
    if (x.aimed) add(34, 'Moves your objective'); if (x.main) add(12, 'Your main priority'); if (x.star) add(14, 'Starred'); if (x.pri) add(x.pri * 9, `${['', 'Low', 'Medium', 'High'][x.pri]} priority`); if (x.doing) add(6, 'Already under way');
    why.sort((a, b) => b[0] - a[0]);
    return { n: why.reduce((n, w) => n + w[0], 0), why: why.slice(0, 2).map(w => w[1]) };
  }
  // ---------- a task's story ----------
  const STATUS = { todo: 'To do', doing: 'Under way', wait: 'Waiting on someone', aside: 'Set aside', done: 'Done' };
  const status = t => t.done ? 'done' : t.aside ? 'aside' : t.wait ? 'wait' : (t.tags || []).includes('doing') ? 'doing' : 'todo';
  // The log of `now`, with a line for each thing that changed since `was`. Changing your mind within five minutes leaves one line, or none.
  function record(was, now, at, id, place = () => '', named = k => k) {
    const log = [...(now.log || [])], day = d => D.fmt(d, { day: 'numeric', month: 'short' });
    const add = (k, from, to, text) => {
      if (from === to) return; const i = log.findLastIndex(l => l.k === k && l.by === 'me' && new Date(at) - new Date(l.at) < 3e5);
      if (i >= 0) { from = log[i].from; log.splice(i, 1); if (from === to) return; }
      log.push({ id: id(), at, by: 'me', k, from, to, text: text(from, to) });
    };
    add('title', was.title || '', now.title || '', f => `Renamed from "${f}"`);
    add('status', status(was), status(now), (f, t) => t === 'done' ? 'Finished' : f === 'done' ? `Reopened: ${STATUS[t].toLowerCase()}` : STATUS[t]);
    if ((was.due || '') !== (now.due || '')) add('due', was.due || '', now.due || '', (f, t) => !t ? `Deadline of ${day(f)} removed` : f ? `Deadline moved from ${day(f)} to ${day(t)}` : `Deadline set for ${day(t)}`);
    else add('date', was.date || '', now.date || '', (f, t) => t ? `Planned for ${day(t)}` : `No longer planned for ${day(f)}`);
    add('pri', was.pri || 0, now.pri || 0, (f, t) => `Priority: ${['none', 'low', 'medium', 'high'][t]}`);
    const p = [place(was), place(now)]; if (p[1] && (p[0] || !was.list || (was.topic || '') !== (now.topic || ''))) add('place', ...p, (f, t) => `Moved to ${named(t)}`); // a renamed area is not a move
    for (const s of now.subs || []) { const o = (was.subs || []).find(x => x.t === s.t); if (o) add('sub:' + s.t, !!o.d, !!s.d, (f, t) => `${t ? 'Ticked off' : 'Unticked'}: ${s.t}`); }
    return log.slice(-500);
  }
  // Everything known about a task, oldest first. Fills in the start and finish of tasks from before history was kept.
  function story(t) {
    const near = (a, b, m) => Math.abs(new Date(a) - new Date(b)) < m * 6e4, log = (t.log || []).filter(l => l.at && !isNaN(new Date(l.at))).map(l => ({ ...l, done: l.k === 'status' && l.to === 'done' }));
    if (t.at && !log.some(l => /^(Added|Suggested)/.test(l.text) && near(l.at, t.at, 1440))) log.unshift({ id: 'new', at: t.at, by: 'me', k: 'new', text: 'Added' });
    if (t.done && t.doneAt && !log.some(l => l.done && near(l.at, t.doneAt, 5))) { const l = log.findLast(l => l.by === 'claude' && near(l.at, t.doneAt, 5)); if (l) l.done = true; else log.push({ id: 'done', at: t.doneAt, by: 'me', k: 'status', done: true, text: 'Finished' }); }
    return log.map((l, i) => [l, i]).sort((a, b) => new Date(a[0].at) - new Date(b[0].at) || a[1] - b[1]).map(x => x[0]);
  }
  // A first guess at what an update means, without asking Claude. Only a bare "done" is sure; the rest needs a yes.
  function reads(text, today = D.of()) {
    const s = text.trim().toLowerCase().replace(/[’]/g, "'"), sure = /^(it'?s |this is |that'?s |all )?(now )?(done|finished|completed?|sorted)( now)?[.! ]*$/.test(s);
    const but = /\b(not|cannot|nearly|almost|half|partly|will|should|could|might|to be|once|when|until|before|if|unless|needs?|want|get|waiting)\b|n't|\?/.test(s);
    const st = sure || (!but && /\b(done|finished|completed?|sent|submitted|signed off|closed|delivered|sorted)\b/.test(s)) ? 'done' : /\b(waiting (on|for)|chased|chasing|blocked by|over to|in their hands)\b/.test(s) ? 'wait' : !but && /\b(started|under ?way|working on|in progress)\b/.test(s) ? 'doing' : '';
    const due = st === 'done' ? '' : parse(text, null, today).date || '';
    return { st, due, subs: [], sure };
  }
  // Claude's answer about an update, checked against the task: only real changes, real dates and real sub-tasks get through.
  function checked(r, t, today = D.of()) {
    const st = STATUS[r?.st] && r.st !== 'aside' && r.st !== status(t) ? r.st : '', due = typeof r?.due === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.due) && D.add(r.due, 0) === r.due && r.due >= today && r.due < D.add(today, 1500) && r.due !== (t.due || t.date) && st !== 'done' ? r.due : '';
    const subs = (Array.isArray(r?.subs) ? r.subs : []).filter((i, n, a) => Number.isInteger(i) && t.subs?.[i] && !t.subs[i].d && a.indexOf(i) === n);
    return st || due || subs.length ? { st, due, subs, sure: r.sure === true, q: typeof r.q === 'string' ? r.q.slice(0, 200) : '' } : null;
  }
  const api = { STATUS, status, record, story, reads, checked, health, score, weather, D, T, H, parse, nextDate, suggest, load, columns, normEvent, slice, pad };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(this);

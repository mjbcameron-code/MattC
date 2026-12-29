const test = require('node:test'), eq = require('node:assert').deepStrictEqual;
const assert = require('node:assert'), Core = require('../js/core.js');
const { D, H, parse, nextDate, suggest, columns, normEvent, slice, weather } = require('../js/core.js');
const today = '2026-12-27'; // a Sunday
const p = (s, base = today) => parse(s, base, today);
const pick = (o, ...k) => Object.fromEntries(k.map(x => [x, o[x]]));

test('quick add', () => {
  eq(pick(p('Call Sam tomorrow 3pm for 30m #work @Clients !!'), 'title', 'date', 'time', 'dur', 'tags', 'list', 'pri'),
    { title: 'Call Sam', date: '2026-12-28', time: '15:00', dur: 30, tags: ['work'], list: 'Clients', pri: 2 });
  eq(pick(p('Workshop fri 2-3:30pm'), 'title', 'date', 'time', 'dur'), { title: 'Workshop', date: '2027-01-01', time: '14:00', dur: 90 });
  eq(pick(p('Standup every weekday at 9'), 'title', 'date', 'time', 'repeat'), { title: 'Standup', date: '2026-12-28', time: '09:00', repeat: 'weekdays' });
  eq(p('Bins every tuesday').date, '2026-12-29');
  eq(p('Tax return 31 jan').date, '2027-01-31');
  eq(p('Dentist in 2 weeks').date, '2027-01-10');
  eq(pick(p('Learn piano someday'), 'title', 'date', 'aside'), { title: 'Learn piano', date: null, aside: true });
  eq(pick(p('Plan 11-1pm'), 'time', 'dur'), { time: '11:00', dur: 120 });
});
test('quick add leaves ordinary words and numbers alone', () => {
  for (const s of ['Buy 6 eggs', 'Read pages 20-30', 'You may ask Bob', 'Ticket #123 follow up', 'Fix iPhone 15', '31 feb plan'])
    eq(pick(p(s), 'title', 'date', 'time'), { title: s, date: today, time: null });
});
test('repeats', () => {
  eq(nextDate('2026-01-31', 'monthly', '2026-02-01'), '2026-02-28');
  eq(nextDate('2026-02-28', 'monthly', '2026-03-01', 31), '2026-03-31');
  eq(nextDate('2026-12-20', 'daily', today), today);
  eq(nextDate('2026-12-25', 'weekdays', '2026-12-25'), '2026-12-28');
  eq(nextDate('2028-02-29', 'yearly', '2028-03-01'), '2029-02-28');
});
test('weeks', () => { eq(D.week(today), '2026-12-21'); eq(D.week(today, 6), today); eq(D.weekNo('2027-01-01'), 53); });
test('habits', () => {
  const h = { kind: 'check', target: 1, period: 'day', log: { '2026-12-26': 1, '2026-12-25': 's', '2026-12-24': 1, '2026-12-22': 1 } };
  eq(H.streak(h, today), 2);
  const w = { kind: 'time', target: 150, period: 'week', log: { '2026-12-22': 90, '2026-12-24': 60 } };
  eq([H.total(w, today), H.met(w, today), H.streak(w, today)], [150, true, 1]);
  eq(H.over({ kind: 'money', target: 20, limit: true, log: { [today]: 25 } }, today), true);
});
test('a day fits when its tasks fit between the events', () => {
  eq(Core.load([{ dur: 60 }, {}], [[570, 630], [600, 660], [1000, 1200]], 540, 1050), { need: 90, free: 370, guess: 1 });
  eq(Core.load([], [[0, 1440]], 540, 1050), { need: 0, free: 0, guess: 0 }); eq(Core.load([{}], [], 1100, 1050).free, 0);
});
test('suggested times avoid events and put priority first', () => {
  eq(suggest([{ id: 'a', dur: 60 }, { id: 'b', pri: 3 }], [[540, 600]], 540, 720), { b: 600, a: 630 });
  eq(suggest([{ id: 'a', dur: 60 }], [], 540, 570), {});
});
test('overlap columns', () => eq(columns([{ s: 0, e: 60 }, { s: 30, e: 90 }, { s: 90, e: 100 }]).map(b => [b.col, b.cols]), [[0, 2], [1, 2], [0, 1]]));
test('weather titles from different feeds', () => {
  const w = (t, n) => { const r = weather(t, n); return r && [r.sky, r.hi, r.lo]; };
  eq(w('🌦️ 1°/5°', '🌦️ Light rain\n⚡️ Pressure 1017 hPa'), ['rain', 5, 1]); eq(w('☁️ -3°/-1°'), ['cloud', -1, -3]);
  eq(w('⛅ 9°/4°'), ['part', 9, 4]); eq(w('🌧️ 12°'), ['rain', 12, null]); eq(w('⛅️ 20°', 'Low: 11°C, wind 14 km/h'), ['part', 20, 11]);
  eq(w('Light rain, High 9°C Low -2°C'), ['rain', 9, -2]); eq(w('8–14°C Partly cloudy'), ['part', 14, 8]); eq(w('-5 to -1 °C snow'), ['snow', -1, -5]);
  eq(w('3|-2❄12㎜11.2⇶'), ['snow', 3, -2]); eq(w('Sunny 20°C (68°F)'), ['sun', 20, null]); eq(w('☁️ 11.6° / 3.2°'), ['cloud', 11, 3]);
  eq(w('Newcastle 2-1 Leeds'), null); eq(w('Dentist'), null);
});
test('events', () => {
  const e = normEvent({ id: 1, summary: 'Hol', start: { date: '2026-12-28' }, end: { date: '2026-12-29' } }, 'c');
  eq([e.from, e.to, e.allDay], ['2026-12-28', '2026-12-28', true]);
  const n = normEvent({ id: 2, start: { dateTime: '2026-12-28T22:00:00' }, end: { dateTime: '2026-12-29T00:00:00' } }, 'c');
  eq([n.from, n.to, slice(n, n.from).e], ['2026-12-28', '2026-12-28', 1440]);
});
test('health titles', () => {
  eq(Core.health('Health steps 8,432 sleep 7.5'), { steps: 8432, sleep: 7.5 }); eq(Core.health('Health and safety briefing'), null); eq(Core.health('GP: health check'), null);
});
test('what pulls hardest', () => {
  const s = o => Core.score(o, '2026-12-28'), n = o => s(o).n;
  assert.ok(n({ due: '2026-12-28' }) > n({ due: '2026-12-31' }) && n({ due: '2026-12-31' }) > n({ due: '2026-08-01' }), 'stale dates fade');
  assert.ok(n({ aimed: true }) > n({ star: true })); eq(s({ due: '2026-08-03' }).why, ['21 weeks past its date']);
  eq(s({ to: 'Priya', sees: '2026-12-29', star: true }).why, ['You see Priya tomorrow', 'Starred']); eq(n({}), 0);
});
test('best run and share kept', () => {
  const h = { kind: 'check', period: 'day', target: 1, log: { '2026-12-20': 1, '2026-12-21': 1, '2026-12-22': 's', '2026-12-23': 1, '2026-12-24': 0, '2026-12-25': 1 } };
  eq(H.best(h, '2026-12-27'), 3); eq(H.rate(h, '2026-12-01', '2026-12-31', '2026-12-26'), 4 / 5, 'skips and an unmarked today are left out'); eq(H.rate({ ...h, log: {} }, '2026-12-01', '2026-12-31'), null);
  eq(H.streak({ ...h, log: { '2026-12-26': 1, '2026-12-27': 0 } }, '2026-12-27'), 0, 'a no ends the run');
});

test('history: every change leaves a line, and second thoughts leave none', () => {
  let n = 0; const id = () => 'i' + n++, at = m => new Date(Date.UTC(2026, 11, 28, 10, m)).toISOString(), t0 = { title: 'A', due: null, pri: 0, log: [], subs: [{ t: 'one', d: false }] };
  const go = (was, o, m) => { const now = { ...was, ...o }; return { ...now, log: Core.record(was, now, at(m), id) }; };
  const a = go(t0, { due: '2027-01-04' }, 0), b = go(a, { due: '2027-01-08' }, 2), c = go(b, { done: true }, 20), d = go(c, { done: false }, 22), e = go(d, { tags: ['doing'] }, 30), f = go(e, { subs: [{ t: 'one', d: true }], date: '2026-12-30' }, 40), g = go(f, { due: '2027-01-11', date: '2027-01-02' }, 50);
  assert.deepEqual(b.log.map(l => l.text), ['Deadline set for 8 Jan']); assert.deepEqual(d.log.map(l => l.text), ['Deadline set for 8 Jan'], 'a slip of the finger is forgotten');
  assert.deepEqual(g.log.map(l => l.text), ['Deadline set for 8 Jan', 'Under way', 'Planned for 30 Dec', 'Ticked off: one', 'Deadline moved from 8 Jan to 11 Jan']);
  assert.equal(go(g, { order: 5 }, 60).log.length, 5, 'reordering is not news');
});
test('history: old tasks get a start and a finish', () => {
  const s = Core.story({ at: '2026-12-01T09:00:00Z', done: true, doneAt: '2026-12-05T09:00:00Z', log: [{ at: '2026-12-03T09:00:00Z', text: 'Chased', by: 'me' }, { at: 'nonsense', text: 'x' }] });
  assert.deepEqual(s.map(l => [l.text, !!l.done]), [['Added', false], ['Chased', false], ['Finished', true]]);
  const c = Core.story({ done: true, doneAt: '2026-12-05T09:00:30Z', log: [{ at: '2026-12-05T09:00:00Z', text: 'You said it went out', by: 'claude' }] }); assert.deepEqual(c.map(l => [l.text, l.done]), [['You said it went out', true]]);
});
test('updates: only a bare "done" is acted on unasked', () => {
  const r = x => { const { st, due, sure } = Core.reads(x, '2026-12-28'); return [st, due, sure]; };
  assert.deepEqual(r('Done!'), ['done', '', true]); assert.deepEqual(r("It's finished"), ['done', '', true]); assert.deepEqual(r('Sent it to Jo this morning'), ['done', '', false]);
  assert.deepEqual(r("Not done yet, isn't finished"), ['', '', false]); assert.deepEqual(r('Nearly finished'), ['', '', false]); assert.deepEqual(r('Waiting on legal, back by 8 Jan'), ['wait', '2027-01-08', false]); assert.deepEqual(r('Pushed to next week'), ['', '2027-01-04', false]); assert.deepEqual(r('Talked it through'), ['', '', false]);
  const t = { due: '2027-01-08', subs: [{ t: 'a', d: true }, { t: 'b', d: false }] }, c = x => Core.checked(x, t, '2026-12-28');
  assert.equal(c({ st: 'todo', due: '2027-01-08' }), null, 'no change, no fuss'); assert.equal(c({ st: 'nuke', due: '2027-02-31' }), null); assert.equal(c(null), null); assert.equal(c({ due: '2025-01-01' }), null);
  assert.deepEqual(c({ st: 'wait', due: '2027-01-09', subs: [0, 1, 1, 9], sure: 'yes' }), { st: 'wait', due: '2027-01-09', subs: [1], sure: false, q: '' });
});

const test = require('node:test'), eq = require('node:assert').deepStrictEqual;
const { D, H, parse, nextDate, suggest, columns, normEvent, slice } = require('../js/core.js');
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
test('suggested times avoid events and put priority first', () => {
  eq(suggest([{ id: 'a', dur: 60 }, { id: 'b', pri: 3 }], [[540, 600]], 540, 720), { b: 600, a: 630 });
  eq(suggest([{ id: 'a', dur: 60 }], [], 540, 570), {});
});
test('overlap columns', () => eq(columns([{ s: 0, e: 60 }, { s: 30, e: 90 }, { s: 90, e: 100 }]).map(b => [b.col, b.cols]), [[0, 2], [1, 2], [0, 1]]));
test('events', () => {
  const e = normEvent({ id: 1, summary: 'Hol', start: { date: '2026-12-28' }, end: { date: '2026-12-29' } }, 'c');
  eq([e.from, e.to, e.allDay], ['2026-12-28', '2026-12-28', true]);
  const n = normEvent({ id: 2, start: { dateTime: '2026-12-28T22:00:00' }, end: { dateTime: '2026-12-29T00:00:00' } }, 'c');
  eq([n.from, n.to, slice(n, n.from).e], ['2026-12-28', '2026-12-28', 1440]);
});

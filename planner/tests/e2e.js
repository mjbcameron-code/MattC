// Drives the real page with a stand-in for claude.ai's database and calendar. Run: node tests/e2e.js [screenshot folder]
const { chromium } = require('playwright'), assert = require('assert'), path = require('path');
const shots = process.argv[2], url = 'file://' + path.resolve(__dirname, '../index.html');
const mock = () => {
  const KEY = '__db', all = () => JSON.parse(sessionStorage.getItem(KEY) || '{}'), subs = [];
  const save = d => { sessionStorage.setItem(KEY, JSON.stringify(d)); subs.forEach(f => f()); };
  const col = p => ({
    doc: id => ({ set: async v => { await new Promise(r => setTimeout(r, 30)); const d = all(); d[p + '/' + id] = v; save(d); }, delete: async () => { const d = all(); delete d[p + '/' + id]; save(d); }, collection: c => col(p + '/' + id + '/' + c) }),
    onSnapshot: f => { const go = () => f({ metadata: { fromCache: false }, docs: Object.entries(all()).filter(([k]) => k.startsWith(p + '/') && !k.slice(p.length + 1).includes('/')).map(([k, v]) => ({ id: k.split('/').pop(), data: () => Object.freeze(v) })) }); subs.push(go); setTimeout(go, 50); },
  });
  const db = { doc: p => { if (p.split('/').length % 2) throw new TypeError('parity'); return { collection: c => col(p + '/' + c) }; } };
  const iso = (o, h, m = 0) => { const d = new Date(2026, 11, 28); d.setDate(d.getDate() + o); d.setHours(h, m, 0, 0); return d.toISOString(); };
  const day = o => iso(o, 12).slice(0, 10);
  const ev = [{ id: 'a', summary: 'Team &amp; client catch up', start: { dateTime: iso(0, 9, 30) }, end: { dateTime: iso(0, 10) }, conferenceUrl: 'https://meet.example.com/x' }, { id: 'b', summary: 'Design review <img src=x onerror=window.pwned=1>', location: 'Room 4', start: { dateTime: iso(0, 14) }, end: { dateTime: iso(0, 15, 30) } }, { id: 'c', summary: 'Bank holiday', start: { date: day(1) }, end: { date: day(2) } }];
  const mcp = { callTool: async (s, t, i) => ({ payload: t === 'list_calendars' ? { calendars: [{ id: 'me', summary: 'Work' }, { id: 'x', summary: 'https://feeds.example.com/c.ics?token=SECRET' }] } : { events: i.calendarId === 'me' ? ev : [] } }) };
  window.claude = { use: async n => ({ db, mcp, user: { id: async () => 'u1' } })[n] || null };
};
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async o => { const c = await b.newContext({ timezoneId: 'Europe/London', ...o }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(mock); await p.clock.install({ time: new Date('2026-12-28T11:10:00Z') }); await p.goto(url); await p.waitForFunction(() => Store.st.ready); return p; };
  const shot = (p, n) => shots && p.waitForTimeout(120).then(() => p.screenshot({ path: path.join(shots, n + '.png') }));
  const p = await open({ viewport: { width: 1280, height: 900 } });
  const settle = () => p.waitForTimeout(80);
  const add = async t => { await p.fill('#quick', t); await p.press('#quick', 'Enter'); };
  const tasks = () => p.evaluate(() => Object.values(Store.S.tasks)), find = async t => (await tasks()).find(x => x.title === t);
  await shot(p, '0-empty');
  for (const t of ['Send Priya the budget !!! 45m #work', 'Book train to Leeds @Personal', 'Water the plants every day', 'Call the plumber 4pm 30m', 'Expenses yesterday', 'Renew passport 20 dec', 'Learn piano someday']) { await add(t.replace('yesterday', '27 dec')); await p.waitForTimeout(3); }
  // the parser rolls past dates to next year, so backdate these two directly
  await p.evaluate(() => { for (const t of Object.values(S.tasks)) if (/Expenses|Renew/.test(t.title)) upd('tasks', t.id, { date: t.date.replace('2027', '2026') }); });
  await settle(); assert.equal((await tasks()).length, 7);
  assert.equal(await p.locator('.s-outstanding .task').count(), 2);
  assert.ok(await p.locator('.event', { hasText: 'Team & client' }).count(), 'calendar entities decoded');
  assert.ok(!await p.evaluate(() => window.pwned), 'event titles are text, not markup');
  // repeat: finishing makes the next one, unticking removes it
  const w = p.locator('.task', { hasText: 'Water the plants' }).first();
  await w.locator('.tick').click(); assert.equal((await tasks()).filter(t => t.title === 'Water the plants').length, 2);
  await w.locator('.tick').click(); assert.equal((await tasks()).filter(t => t.title === 'Water the plants').length, 1);
  // habits, focus, journal
  for (const h of ['Exercise', 'Water', 'Read']) { await p.click('[data-a=newHabit]'); await p.click(`#sheet [data-a=template]:has-text("${h}")`); await p.click('#sheet footer .solid'); }
  await p.locator('.habit', { hasText: 'Exercise' }).locator('[data-v="1"]').click(); await p.locator('.habit', { hasText: 'Read' }).locator('.tick').click(); await settle();
  assert.match(await p.locator('.habit', { hasText: 'Exercise' }).innerText(), /15m of 2h30 this week/);
  await p.fill('[id^=f-am]', 'Get the budget out of the door'); await p.press('[id^=f-am]', 'Tab');
  await p.fill('[id^=jnew]', 'Quiet morning. Good one for thinking.'); await p.click('.entry.new button'); await settle();
  assert.equal(await p.locator('.entry:not(.new)').count(), 1); assert.equal(await p.inputValue('[id^=jnew]'), '');
  await p.waitForTimeout(200); await p.locator('#toast').evaluate(e => e.classList.remove('on')); await shot(p, '1-daily');
  // timeline: suggest, keep, drag
  await p.click('[data-a=mode][data-v=time]'); await p.click('[data-a=suggest]'); await settle(); assert.equal(await p.locator('.draft').count(), 3); await shot(p, '2-timeline');
  await p.click('[data-a=keepDrafts]'); assert.equal((await find('Send Priya the budget')).time, '11:15');
  const drag = async (from, x, y) => { const r = await from.boundingBox(); await p.mouse.move(r.x + 5, r.y + 8); await p.mouse.down(); await p.mouse.move(r.x + 20, r.y + 20); await p.mouse.move(x, y, { steps: 4 }); await p.mouse.up(); await p.waitForTimeout(300); };
  const tr = await p.locator('.tray').boundingBox(); await drag(p.locator('.blk.tk', { hasText: 'Book train' }).locator('.grip'), tr.x + 60, tr.y + 200); assert.equal((await find('Book train to Leeds')).time, null);
  // reorder
  await p.click('[data-a=mode][data-v=plan]'); await add('Zebra'); await settle(); const z = p.locator('.s-tasks .task'); await p.evaluate(() => { document.querySelector('main').scrollTop = 250; }); const top = await z.first().boundingBox(); await drag(z.last().locator('.grip'), top.x + 100, top.y + 4); assert.match(await z.first().innerText(), /Zebra/);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(50); assert.match(await z.last().innerText(), /Zebra/);
  // plan your day
  await p.click('.tools [data-a=planDay]'); await settle(); await shot(p, '3-plan'); await p.click('.picks [data-v=today]'); await settle(); await p.click('.picks [data-v=tomorrow]'); await settle(); await p.click('.picks [data-v=aside]'); await settle(); assert.match(await p.locator('#sheetBody h2').innerText(), /the lot/); await p.click('#sheet footer [data-a=close]');
  assert.equal((await find('Renew passport')).date, '2026-12-28'); assert.equal((await find('Expenses')).date, '2026-12-29');
  // planner
  await p.click('[data-tab=planner]'); await settle(); await shot(p, '4-week'); const thu = await p.locator('[data-drop-day="2026-12-31"]').boundingBox(); await drag(p.locator('.mtk', { hasText: 'Zebra' }).locator('.grip'), thu.x + 80, thu.y + 120); assert.equal((await find('Zebra')).date, '2026-12-31');
  await p.click('[data-a=pview][data-v=month]'); await shot(p, '5-month');
  await p.click('[data-a=pview][data-v=year]'); await p.click('[data-a=brush][data-v=hol]'); await p.fill('#cap', 'Lisbon');
  const at = async d => { const e = p.locator(`[data-paint="${d}"]`); await e.scrollIntoViewIfNeeded(); const r = await e.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  let [x, y] = await at('2026-12-07'); await p.mouse.move(x, y); await p.mouse.down(); [x, y] = await at('2026-12-11'); await p.mouse.move(x, y, { steps: 25 }); await p.mouse.up(); await p.waitForTimeout(100);
  assert.match(await p.locator('.runs').innerText(), /7 Dec to 11 Dec\s+Lisbon/); await shot(p, '6-year');
  await p.click('[data-a=pview][data-v=habits]'); await shot(p, '7-habits');
  // notes: [] line becomes a task
  await p.click('[data-tab=notes]'); await p.click('.side [data-a=newNote]'); await p.waitForTimeout(100); await p.fill('#n-title', 'Kick-off prep'); await p.click('#n-body'); await p.keyboard.type('Things to settle\n[] Ask Jo about scope tomorrow\nand the rest', { delay: 5 }); await p.waitForTimeout(1000);
  assert.equal((await find('Ask Jo about scope')).date, '2026-12-29'); assert.equal(await p.inputValue('#n-body'), 'Things to settle\nand the rest'); await shot(p, '8-notes');
  await p.click('[data-tab=lists]'); await p.click('[data-v=upcoming]'); await shot(p, '9-lists');
  // settings, gazette, private calendar links never shown
  await p.click('[data-a=settings]'); await settle(); assert.ok(!/SECRET/.test(await p.innerText('#sheet'))); assert.match(await p.innerText('#sheet'), /feeds\.example\.com/); await shot(p, '10-settings');
  await p.click('[data-v="layout:gazette"]'); await p.click('.close'); await p.click('[data-tab=daily]'); await shot(p, '11-gazette');
  const n = (await tasks()).length; await p.waitForTimeout(400); await p.reload(); await p.waitForFunction(() => Store.st.ready); assert.equal((await tasks()).length, n, 'survives reload'); assert.equal(await p.locator('.mast').count(), 1);
  // phone
  const state = await p.evaluate(() => sessionStorage.getItem('__db'));
  for (const [scheme, paper] of [['light', 'foolscap'], ['dark', 'manila']]) {
    const m = await open({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, colorScheme: scheme }); await m.evaluate(s => sessionStorage.setItem('__db', s), state); await m.reload(); await m.waitForFunction(() => Store.st.ready); await m.evaluate(p => setCfg({ layout: 'page', paper: p }), paper);
    for (const [i, js] of ["go('daily')", "ui.mode='time';render()", "ui.mode='plan';go('planner',{pview:'week'})", "ui.pview='month';render()", "ui.pview='year';render()", "ui.pview='habits';render()", "go('lists')", "go('notes')", "A.settings()"].entries()) {
      await m.evaluate(js); await m.waitForTimeout(150); const o = await m.evaluate(() => [document.documentElement.scrollWidth, document.querySelector('#main').scrollWidth - document.querySelector('#main').clientWidth]); assert.ok(o[0] <= 390 && o[1] <= 0, 'overflow on ' + js + o); await shot(m, `m-${scheme}-${i}`);
    }
    await m.context().close();
  }
  assert.deepEqual(errs, []); console.log('e2e ok'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });

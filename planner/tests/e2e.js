// Drives the real page with a stand-in for claude.ai's database and calendar. Run: node tests/e2e.js [screenshot folder] [planner|home]
const { chromium } = require('playwright'), assert = require('assert'), path = require('path');
const shots = process.argv[2], part = process.argv[3], url = 'file://' + path.resolve(__dirname, '../index.html') + '#daily';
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
  const txt = a => ({ content: a.map(x => ({ type: 'text', text: JSON.stringify(x) })) });
  const mcp = { callTool: async (s, t, i, o) => t === 'get_me' ? txt([{ mail: 'me@hotmail.com' }]) : t === 'outlook_calendar_search' ? txt([{ subject: 'Health steps 6,210 sleep 7.5', start: { dateTime: '2026-12-28T00:00:00' } }]) : t === 'outlook_email_search' ? (window.asked = i.query, txt([{ id: '1', sender: 'me@hotmail.com', subject: 'Re: mine', receivedDateTime: iso(0, 8) }, { id: '2', sender: 'jo@gmail.com', senderName: 'Jo Field', subject: 'Van hire <img src=x onerror=window.pwned=1>', summary: 'Can you confirm?', receivedDateTime: iso(0, 9), isRead: false, webLink: 'javascript:alert(1)' }, { id: '3', sender: 'x@notifications.service.gov.uk', senderName: 'Clinic', subject: 'New message', receivedDateTime: iso(-9, 9), isRead: true }, { id: '4', sender: 'noreply@gmail.com', senderName: 'Robot', subject: 'Digest', receivedDateTime: iso(-1, 9), isRead: false }, { moreResults: false }])) : t === 'search_threads' ? Promise.reject(Object.assign(new Error('x'), { code: 'consent_required' })) : (t === 'list_calendars' && (window.fresh = o.cache.refresh), { payload: t === 'fire_trigger' ? (window.fired = i.trigger_id, {}) : t === 'otter_search' ? { content: [{ type: 'text', text: JSON.stringify({ results: [{ id: 'o1', title: 'Budget check-in', url: 'https://otter.ai/u/o1', start_time: i.query ? '2026/12/14 02:00:00' : '2026/12/28 01:35:00', duration: '20m', short_summary: 'Sam and Priya agreed the budget.\n\n## Next\n* **Priya** checks the <img src=x onerror=window.pwned=1> numbers', action_items: ['Speaker 2 - : Book a room', 'Priya Shah - p@example.com : Send the final numbers', 'Priya Shah - p@example.com : Send the final numbers'] }] }) }] } : t === 'list_calendars' ? { calendars: [...(sessionStorage.getItem('wx') ? [{ id: 'w', summary: sessionStorage.getItem('wx') }] : []), { id: 'me', summary: 'Work' }, { id: 'x', summary: 'https://feeds.example.com/c.ics?token=SECRET' }, ...['Home', 'Birthdays', 'Club', 'School', 'Fixtures'].map(n => ({ id: n, summary: n }))] } : { events: i.calendarId === 'w' ? ['⛅ 4°/9°', '🌦️ 3°/7°', '☀️ 5°/-2°', '❄️ 1°/-3°', '☁️ 6°/2°', '⛈️ 10°/6°', '🌫️ 8°/5°'].map((s, n) => ({ id: 'w' + n, summary: s, start: { date: day(n) }, end: { date: day(n + 1) } })).filter(e => e.start.date < i.endTime.slice(0, 10) && e.end.date > i.startTime.slice(0, 10)) : i.calendarId === 'me' ? ev : i.calendarId === 'Home' ? [{ id: 'h', summary: 'Half term', start: { date: day(-1) }, end: { date: day(4) } }] : i.calendarId === 'Club' ? [{ id: 'k', summary: 'Training', location: 'The rec', start: { dateTime: iso(0, 18) }, end: { dateTime: iso(0, 19, 30) } }] : [] } }) };
  window.claude = { use: async n => ({ db, mcp, user: { id: async () => 'u1' } })[n] || null };
};
(async () => {
  const b = await chromium.launch(), errs = [];
  const open = async o => { const c = await b.newContext({ timezoneId: 'Europe/London', ...o }), p = await c.newPage(); p.setDefaultTimeout(5000); p.on('pageerror', e => errs.push(e.message)); await p.addInitScript(mock); await p.clock.install({ time: new Date('2026-12-28T11:10:00Z') }); await p.goto(url); await p.waitForFunction(() => Store.st.ready); return p; };
  const shot = (p, n) => shots && p.waitForTimeout(120).then(() => p.screenshot({ path: path.join(shots, n + '.png') }));
  if (part !== 'home') {
  const p = await open({ viewport: { width: 1280, height: 900 } });
  const settle = () => p.waitForTimeout(80);
  const add = async t => { if (await p.locator('#composer').isHidden()) await p.click('.add'); await p.fill('#quick', t); await p.press('#quick', 'Enter'); };
  const tasks = () => p.evaluate(() => Object.values(Store.S.tasks)), find = async t => (await tasks()).find(x => x.title === t);
  await p.evaluate(() => setCfg({ layout: 'page', paper: 'foolscap' }));
  for (const t of ['Send Priya the budget !!! 45m #work', 'Book train to Leeds @Personal', 'Water the plants every day', 'Call the plumber 4pm 30m', 'Expenses yesterday', 'Renew passport 20 dec', 'Learn piano someday']) { await add(t.replace('yesterday', '27 dec')); await p.waitForTimeout(3); }
  // the parser rolls past dates to next year, so backdate these two directly
  await p.evaluate(() => { for (const t of Object.values(S.tasks)) if (/Expenses|Renew/.test(t.title)) upd('tasks', t.id, { date: t.date.replace('2027', '2026') }); });
  await settle(); assert.equal((await tasks()).length, 7);
  assert.equal(await p.locator('.s-outstanding .task').count(), 2);
  assert.ok(await p.locator('.event', { hasText: 'Team & client' }).count(), 'calendar entities decoded');
  assert.ok(!await p.evaluate(() => window.pwned), 'event titles are text, not markup');
  // repeat: finishing makes the next one, unticking removes it
  const w = p.locator('.task', { hasText: 'Water the plants' }).first(); await p.click('[data-a=quickShut]');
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
  await p.click('[data-a=mode][data-v=plan]'); await add('Zebra'); await p.click('[data-a=quickShut]'); await settle(); const z = p.locator('.s-tasks .task'); await p.evaluate(() => { document.querySelector('.s-tasks').scrollIntoView({ block: 'center' }); }); const top = await z.first().boundingBox(); await drag(z.last().locator('.grip'), top.x + 100, top.y + 4); assert.match(await z.first().innerText(), /Zebra/);
  await p.keyboard.press('Control+z'); await p.waitForTimeout(50); assert.match(await z.last().innerText(), /Zebra/);
  // plan your day
  await p.click('.tools [data-a=planDay]'); await settle(); await shot(p, '3-plan'); await p.click('.picks [data-v=today]'); await settle(); await p.click('.picks [data-v=tomorrow]'); await settle(); await p.click('.picks [data-v=aside]'); await settle(); assert.match(await p.locator('#sheetBody h2').innerText(), /the lot/); await p.click('#sheet footer [data-a=close]');
  assert.equal((await find('Renew passport')).date, '2026-12-28'); assert.equal((await find('Expenses')).date, '2026-12-29');
  // planner
  await p.click('[data-tab=planner]'); await settle(); await shot(p, '4-week'); const thu = await p.locator('[data-drop-day="2026-12-31"]').boundingBox(); await drag(p.locator('.wk', { hasText: 'Zebra' }).locator('.grip'), thu.x + 80, thu.y + 60); assert.equal((await find('Zebra')).date, '2026-12-31');
  await p.click('[data-a=pview][data-v=month]'); await shot(p, '5-month');
  await p.click('[data-a=pview][data-v=year]'); await p.click('[data-a=brush][data-v=hol]'); await p.fill('#cap', 'Lisbon');
  const at = async d => { const e = p.locator(`[data-paint="${d}"]`); await e.scrollIntoViewIfNeeded(); const r = await e.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  let [x, y] = await at('2026-12-07'); await p.mouse.move(x, y); await p.mouse.down(); [x, y] = await at('2026-12-11'); await p.mouse.move(x, y, { steps: 25 }); await p.mouse.up(); await p.waitForTimeout(100);
  assert.match(await p.locator('.runs').innerText(), /7 Dec to 11 Dec\s+Lisbon/); await shot(p, '6-year');
  await p.click('[data-a=pview][data-v=habits]'); await shot(p, '7-habits');
  // notes: [] line becomes a task
  await p.click('[data-tab=notes]'); await p.click('.nindex .add'); await p.waitForTimeout(100); await p.fill('#n-title', 'Kick-off prep'); await p.click('#n-body'); await p.keyboard.type('Things to settle\n[] Ask Jo about scope tomorrow\nand the rest', { delay: 5 }); await p.waitForTimeout(1000);
  assert.equal((await find('Ask Jo about scope')).date, '2026-12-29'); assert.equal(await p.inputValue('#n-body'), 'Things to settle\nand the rest'); await shot(p, '8-notes');
  await p.click('.back'); await p.click('[data-tab=lists]'); await p.click('[data-v=upcoming]'); await shot(p, '9-lists');
  // settings, gazette, private calendar links never shown
  await p.click('[data-a=settings]'); await settle(); assert.ok(!/SECRET/.test(await p.innerText('#sheet'))); assert.match(await p.innerText('#sheet'), /feeds\.example\.com/); await shot(p, '10-settings');
  await p.click('[data-v="layout:gazette"]'); await p.click('.close'); await p.click('[data-tab=daily]'); await shot(p, '11-gazette');
  const n = (await tasks()).length; await p.waitForTimeout(400); await p.reload(); await p.waitForFunction(() => Store.st.ready); assert.equal((await tasks()).length, n, 'survives reload'); assert.equal(await p.locator('.mast').count(), 1);
  const state = await p.evaluate(() => sessionStorage.getItem('__db'));
  // the default look, on a wide phone, an upright phone and a laptop
  for (const [name, w, h, scheme] of [['wide', 930, 655, 'dark'], ['tall', 390, 844, 'dark'], ['light', 1280, 860, 'light']]) {
    const m = await open({ viewport: { width: w, height: h }, hasTouch: name !== 'light', isMobile: name !== 'light', colorScheme: scheme, deviceScaleFactor: 1 }); await m.evaluate(s => sessionStorage.setItem('__db', s), state); await m.reload(); await m.waitForFunction(() => Store.st.ready); await m.evaluate(() => setCfg({ layout: 'desk', paper: 'charcoal' })); await m.waitForTimeout(100);
    // the board and Otter
    await m.evaluate(() => { const B = 'data/users/u1/planner/brain/', d = JSON.parse(sessionStorage.getItem('__db')), c = (id, title, o) => ({ id, title, board: 'b1', col: 'To do', wait: false, due: '', to: '', star: false, notes: '', log: [], ...o });
      d[B + 'cards'] = { at: '2026-12-28T07:07:00Z', boards: [{ id: 'b1', name: 'Work' }, { id: 'b2', name: 'Home' }], done: [], items: [c('k1', 'Send the client the revised plan', { due: '2026-12-21', to: 'Design', notes: 'Agreed on the call.', log: [{ at: '', text: 'They asked for it again', source: 'Budget check-in, 21 Dec' }] }), c('k2', 'Book the away day', { due: '2026-12-28' }), c('k3', 'Hear back on access', { wait: true, col: 'Waiting on' }), c('k4', 'Fix the gate', { board: 'b2' })] };
      d[B + 'info'] = { at: '2026-12-28T07:07:00Z', trigger: 'trig_x', url: 'https://claude.ai/artifact/x', brief: { date: '2026-12-28', headline: 'Get the revised plan out before the design review.', text: 'Two things are due.\n\nOne promise is late.' } };
      d[B + 'news'] = { items: [{ at: '', card: 'k1', title: 'Send the client the revised plan', text: 'Noted: they asked again', source: 'Budget check-in, 21 Dec' }], projects: [{ name: 'Office move', text: 'Shortlisting two places', at: '2026-12-27' }], checked: '2026-12-27' }; sessionStorage.setItem('__db', JSON.stringify(d)); });
    await m.reload(); await m.waitForFunction(() => Store.st.ready && Brain.on && document.querySelector('.mtg')); await m.waitForTimeout(80);
    assert.match(await m.innerText('.s-brain'), /revised plan[\s\S]*Promised to Design[\s\S]*away day[\s\S]*Copied today 07:07/); assert.match(await m.innerText('.s-meetings'), /09:35[\s\S]*Budget check-in[\s\S]*2 actions/);
    assert.match(await m.innerText('.s-news'), /checked yesterday[\s\S]*Office move/);
    await m.click('.mtg button'); await m.waitForSelector('.acts1'); assert.ok(!await m.evaluate(() => window.pwned)); await shot(m, name + '-meeting'); await m.click('.acts1 .icon'); await m.waitForTimeout(80); assert.ok(await m.evaluate(() => vals('tasks').some(t => t.title === 'Send the final numbers'))); await m.click('#sheet .close');
    await m.locator('.s-brain .task', { hasText: 'away day' }).locator('[data-a=cardPlan]').click(); await m.waitForTimeout(80); const pt = m.locator('.s-tasks .task', { hasText: 'away day' }); await pt.locator('.tick').click(); await m.waitForTimeout(80);
    assert.deepEqual(await m.evaluate(() => Object.keys(S.ticks)), ['k2']); await m.evaluate(() => undoLast()); await m.waitForTimeout(80); assert.equal(await m.evaluate(() => Object.keys(S.ticks).length), 0);
    await m.evaluate(() => Store.put('brain', 'cards', { ...S.brain.cards, items: S.brain.cards.items.filter(c => c.id !== 'k2'), done: ['k2'] })); await m.waitForTimeout(120); assert.ok(await m.evaluate(() => vals('tasks').find(t => t.card === 'k2').done), 'done on the board means done here');
    await m.click('.s-brain [data-a=syncNow]'); await m.waitForTimeout(60); assert.equal(await m.evaluate(() => window.fired), 'trig_x');
    await m.evaluate(() => sheet('event', { id: 'me|b' })); await m.waitForTimeout(150); assert.match(await m.innerText('#sheetBody'), /You owe them[\s\S]*revised plan[\s\S]*Earlier notes[\s\S]*14 Dec/); await shot(m, name + '-event'); await m.evaluate(() => { ui.sheet = null; go('lists', { list: '~' }); }); await m.waitForTimeout(80); await shot(m, name + '-board'); await m.evaluate(() => { go('daily', { list: 'overdue' }); $('#toast').classList.remove('on'); }); await m.waitForTimeout(80);
    for (const k of ['brain', 'news']) { await m.locator('.s-' + k).scrollIntoViewIfNeeded(); await shot(m, name + '-' + k); } await m.evaluate(() => { $('#dr').scrollTop = 0; });
    // forecast: help first, then found by name, or by its contents when the name gives nothing away
    assert.match(await m.innerText('.s-forecast'), /No weather calendar yet/); await m.click('[data-a=wxHelp]'); await m.waitForTimeout(80); await m.click('[data-a=wxLink]'); await m.fill('#d-town', 'Bury St Edmunds, GB'); await m.click('[data-a=wxLink]'); await m.waitForSelector('#wx-link'); assert.match(await m.inputValue('#wx-link'), /city=Bury%20St%20Edmunds%2CGB&units=metric&temperature=low-high$/); await shot(m, name + '-help');
    await m.evaluate(n => sessionStorage.setItem('wx', n), name === 'wide' ? 'Leeds' : 'Weather in Leeds'); await m.click('[data-a=wxCheck]'); await m.waitForFunction(() => document.querySelectorAll('.wx .sky').length === 7); assert.ok(await m.evaluate(() => window.fresh), 'check again skips the cache');
    assert.match((await m.innerText('.wx')).replace(/\s+/g, ' '), /today 9° 4° tue 7° 3° wed 5° -2°/i); assert.ok(!await m.evaluate(() => Q.events(ui.day).some(e => /°/.test(e.title))), 'weather stays out of events'); await m.evaluate(() => $('#toast').classList.remove('on'));
    if (name !== 'tall') {
      assert.match((await m.innerText('.next')).replace(/\s+/g, ' '), /up next 11:15.*Send Priya the budget.*Starts in 5 min/i); assert.match(await m.innerText('.s-running'), /Half term\s+3 days left/i);
      await m.fill('.jot', 'Ring the venue back'); await m.press('.jot', 'Tab'); await m.waitForTimeout(80); assert.equal(await m.evaluate(() => S.notes['jot-2026-12-28'].body), 'Ring the venue back');
      const r = await m.locator('.s-tasks .task', { hasText: 'Book train' }).locator('.grip'); await r.scrollIntoViewIfNeeded(); const f = await r.boundingBox(), g = await m.locator('#grid').boundingBox(); await m.mouse.move(f.x + 5, f.y + 10); await m.mouse.down(); await m.mouse.move(f.x - 20, f.y); await m.mouse.move(g.x + 120, g.y + 120, { steps: 3 }); await m.mouse.up(); await m.waitForTimeout(80);
      assert.ok(await m.evaluate(() => Object.values(S.tasks).find(t => /Book train/.test(t.title)).time), 'task dragged onto the side timeline'); await m.evaluate(() => { undoLast(); $('#toast').classList.remove('on'); $('#dr').scrollTop = 0; });
    }
    for (const [i, js] of ["go('daily')", "go('planner',{pview:'week'})", "go('journal')", "go('lists')", "go('notes')", "go('daily');A.lens()", "ui.sheet=null;ui.mode='time';render()", "ui.mode='plan';go('planner',{pview:'month'})", "ui.pview='year';render()", "ui.pview='habits';render()"].entries()) {
      await m.evaluate(js); await m.waitForTimeout(100); const o = await m.evaluate(() => [document.documentElement.scrollWidth, $('#main').scrollWidth - $('#main').clientWidth]); assert.ok(o[0] <= w && o[1] <= 0, 'overflow on ' + name + ' ' + js + o); await shot(m, `${name}-${i}`);
    }
    await m.evaluate(() => { go('daily'); sheet('lens'); }); await m.click('[data-a=soloMode]'); await m.locator('.cals button', { hasText: 'Club' }).click(); await m.waitForTimeout(60); assert.equal(await m.evaluate(() => Q.events(ui.day).map(e => e.title).join()), 'Training');
    await m.context().close();
  }
  }
  // the landing page: map, picks, branches, objectives, mail, health
  for (const [name, w, h] of part === 'planner' ? [] : [['tall', 390, 844], ['wide', 930, 655], ['desk', 1280, 860]]) {
    const m = await open({ viewport: { width: w, height: h }, hasTouch: w < 1000, isMobile: w < 1000, colorScheme: name === 'desk' ? 'light' : 'dark' });
    await m.evaluate(() => { const c = (id, title, board, o) => ({ id, title, board, col: 'To do', wait: false, due: '', to: '', star: false, notes: '', log: [], ...o });
      Store.put('brain', 'cards', { at: '2026-12-28T07:07:00Z', boards: ['Work', 'Career', 'Home', 'Club'].map((n, i) => ({ id: 'b' + i, name: n })), done: [], items: [c('k1', 'Send the revised plan', 'b0', { due: '2026-12-27', to: 'Priya' }), c('k2', 'Ancient thing', 'b0', { due: '2026-08-01' }), c('k3', 'Rewrite the profile', 'b1'), c('k4', 'Fix the gate', 'b2', { star: true }), c('k5', 'Waiting on the quote', 'b2', { wait: true, due: '2026-12-28' }), c('k6', 'Book the pitch', 'b3', { due: '2026-12-30' }), ...Array.from({ length: 12 }, (_, i) => c('m' + i, 'Someday item number ' + i, 'b0'))] }); setCfg({ health: 'on' }); Store.put('brain', 'weather', { at: '2026-12-28T07:11:00Z', place: 'Leeds', days: ['☁️ 5°/8°', '🌦️ 3°/7°', '⛈️ -1°/2°'].map((t, i) => ({ d: D.add(D.of(), i), t, n: i === 2 ? '⛈️ Light snow' : 'Cloudy\n\n🌅 Sunrise 8:20 and sets 15:50' })) }); }); await m.waitForTimeout(150);
    await m.goto(url.replace('#daily', '')); await m.reload(); await m.waitForFunction(() => Store.st.ready && Brain.on && document.querySelectorAll('.node').length === 4 && Mail.st.rows);
    const fit = async k => { await m.waitForTimeout(400); await m.evaluate(() => $('#toast').classList.remove('on')); await shot(m, 'home-' + name + '-' + k);
      const bad = await m.evaluate(() => { const bs = [...document.querySelectorAll('.map>button')], r = bs.map(b => b.getBoundingClientRect()), box = $('#main').getBoundingClientRect(), out = []; r.forEach((a, i) => { if (a.left < 0 || a.right > box.right + 1) out.push('off ' + bs[i].innerText); r.slice(i + 1).forEach((b, j) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 6 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6) out.push(bs[i].innerText + ' x ' + bs[i + j + 1].innerText); }); }); if ($('#main').scrollWidth > $('#main').clientWidth) out.push('scroll'); return out; });
      assert.ok(!bad.length, name + ' ' + k + ': ' + bad.join(' / ')); };
    await m.waitForFunction(() => { const i = document.querySelector('#backdrop img'); return i && i.complete && i.naturalWidth > 1000; });
    assert.match((await m.innerText('.htop')).replace(/\s+/g, ' '), /Monday 28 December 8° Cloudy Low 5° · Sunset 15:50/); assert.equal(await m.evaluate(() => Cal.forecast('2026-12-30').sky), 'snow'); assert.equal(await m.innerText('.clock b'), '11:10');
    assert.match(await m.innerText('.day'), /Design review/); assert.ok(await m.evaluate(() => $('#grid').scrollTop > 500), 'opens at now');
    const one = await m.getAttribute('#backdrop img', 'src'); await m.click('[data-a=photoNext]'); await m.waitForTimeout(80); const two = await m.getAttribute('#backdrop img', 'src'); assert.notEqual(one, two); await m.evaluate(() => A.set({ v: 'photo:stay' })); await m.clock.setFixedTime(new Date('2026-12-30T11:10:00Z')); await m.evaluate(() => render()); await m.waitForTimeout(60); assert.equal(await m.getAttribute('#backdrop img', 'src'), two, 'kept photo stays'); await m.clock.setFixedTime(new Date('2026-12-28T11:10:00Z')); await m.evaluate(() => { setCfg({ photo: 'day' }); });
    await fit('0'); assert.ok(await m.locator('.fpicks li').count() === 3); assert.match(await m.innerText('.fpicks li:first-child'), /revised plan[\s\S]*1 day late/); assert.ok(!/Waiting on the quote/.test(await m.innerText('.fpicks')));
    assert.match(await m.innerText('.map'), /6\.2k\s+steps/); assert.match(await m.innerText('.map'), /1\s+unread/);
    await m.click('[data-v=mail]'); await m.waitForTimeout(80); assert.match(await m.innerText('#sheetBody'), /Gmail needs your OK[\s\S]*Jo Field[\s\S]*Van hire[\s\S]*Clinic/); assert.ok(!/Re: mine|Robot/.test(await m.innerText('#sheetBody'))); assert.equal(await m.locator('#sheetBody .mail a').count(), 0); assert.ok(!await m.evaluate(() => window.pwned)); await shot(m, 'home-' + name + '-mail');
    await m.click('[data-a=mailTask]'); await m.waitForTimeout(80); assert.ok(await m.evaluate(() => vals('tasks').some(t => t.from === 'o2'))); await m.evaluate(() => { undoLast(); ui.sheet = null; render(); });
    await m.click('.node[data-v=b1]'); await m.waitForTimeout(100); await m.fill('#aim-b1', 'Land the next role'); await m.press('#aim-b1', 'Tab'); await m.click('[data-a=aimMain]'); await m.waitForTimeout(80); await fit('1');
    await m.evaluate(() => A.aimItem({ id: 'k3' })); await m.click('.crumbs button'); await m.waitForTimeout(80); assert.match(await m.innerText('.fpicks'), /Rewrite the profile\s+Moves your objective/); assert.match(await m.innerText('.node[data-v=b1]'), /Land the next role/);
    await m.click('.node[data-v=b0]'); await m.waitForTimeout(80); await fit('2'); await m.click('.node[data-v=rest]'); await m.waitForTimeout(80); await fit('3'); await m.evaluate(() => A.mapTo({ v: 0 })); await m.evaluate(() => render());
    await m.click('.fpicks li:first-child [data-a=notToday]'); await m.waitForTimeout(80); assert.ok(!/revised plan/.test(await m.innerText('.fpicks')));
    await m.click('.twig[data-v=health]'); await m.waitForTimeout(80); await m.fill('#sheet [data-d=steps]', '9000'); await m.click('#sheet footer .solid'); await m.waitForTimeout(80); assert.match(await m.innerText('.map'), /9\.0k/);
    await m.context().close();
  }
  assert.deepEqual(errs, []); console.log('e2e ok'); await b.close();
})().catch(e => { console.error(e); process.exit(1); });

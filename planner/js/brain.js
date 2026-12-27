// The live links: a synced copy of the action board (Matt's Brain) and meeting notes straight from Otter.
// A scheduled sync writes S.brain (cards, info, news). Nothing here changes the board: a card ticked here is remembered in S.ticks and stays open there.
const Brain = {
  info: () => S.brain.info || {}, all: () => S.brain.cards?.items || [], boards: () => S.brain.cards?.boards || [],
  get on() { return !!S.brain.cards; },
  get: id => Brain.all().find(c => c.id === id),
  ticked: c => !!S.ticks[c.id],
  open: () => Brain.all().filter(c => !Brain.ticked(c)),
  board: c => Brain.boards().find(b => b.id === c.board)?.name || '',
  linked: id => vals('tasks').find(t => t.card === id && !t.done),
  // Most pressing first: what's due, then promises, then starred.
  rank: (a, b) => (a.due || '9').localeCompare(b.due || '9') || !!b.to - !!a.to || !!b.star - !!a.star || a.title.localeCompare(b.title),
  day(d) { const t = D.of(); return Brain.all().filter(c => !c.wait && (d === t ? (c.due && c.due <= t) || c.star : c.due === d)).sort((a, b) => Brain.ticked(a) - Brain.ticked(b) || !!b.to - !!a.to || (b.due || '').localeCompare(a.due || '')); },
  // Promises to anyone named in a meeting's title.
  names(to, text) { const w = text.toLowerCase().split(/[^\p{L}]+/u); return to.toLowerCase().split(/[^\p{L}]+/u).some(n => n.length > 2 && n !== 'and' && n !== 'the' && w.includes(n)); },
  owed(text) { return Brain.open().filter(c => c.to && Brain.names(c.to, text)); },
  // Cards finished on the board finish their planner task too.
  settle() { const gone = S.brain.cards?.done || []; if (gone.length) vals('tasks').forEach(t => { if (t.card && !t.done && gone.includes(t.card)) Store.put('tasks', t.id, { ...t, done: true, doneAt: new Date().toISOString() }); }); gone.forEach(id => S.ticks[id] && Store.put('ticks', id, null)); },
  late() { const at = Brain.info().at, day = new Date().getDay(); return !at || Date.now() - new Date(at) > (day === 0 ? 48 : day === 1 ? 72 : day === 6 ? 24 : 20) * 36e5; },
};

const Otter = (() => {
  const SERVER = 'Otter.ai', st = { on: false, err: '' }, got = {}; let mcp = null, listen = () => {};
  const unwrap = p => { for (let i = 0; i < 6 && p; i++) { if (typeof p === 'string') { try { p = JSON.parse(p); } catch { return null; } } if (Array.isArray(p.results)) return p.results; p = p.result ?? p.structuredContent ?? (Array.isArray(p.content) ? p.content.find(x => x.text)?.text : null); } return null; };
  // Otter gives start times in US Pacific.
  const pacific = s => { const m = String(s).match(/(\d+)\/(\d+)\/(\d+) (\d+):(\d+)/); if (!m) return null; const utc = Date.UTC(m[1], m[2] - 1, m[3], m[4], m[5]), f = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour12: false, year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }), p = Object.fromEntries(f.formatToParts(utc + 288e5).map(x => [x.type, +x.value])); return new Date(utc + 288e5 + (utc - Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute))); };
  const tidy = r => { const at = pacific(r.start_time); return { id: r.id, title: r.title || 'Untitled meeting', url: r.url, date: at ? D.of(at) : '', time: at ? T.str(at.getHours() * 60 + at.getMinutes()) : '', len: r.duration || '', text: r.short_summary || '',
    items: [...new Map((r.action_items || []).map(x => { const m = String(x).match(/^(.*?)\s+-\s+\S*\s*:\s*(.+)$/s), o = { who: m ? m[1].trim() : '', text: m ? m[2].trim() : String(x) }; return [o.text.toLowerCase(), o]; })).values()].sort((a, b) => /^Speaker \d/.test(a.who) - /^Speaker \d/.test(b.who)) }; };
  async function find(key, input) {
    if (!mcp || got[key]?.busy || Date.now() - (got[key]?.at || 0) < 3e5) return; const g = got[key] ||= { rows: null }; g.busy = true;
    try { const r = await mcp.callTool(SERVER, 'otter_search', input, { cache: { staleTime: 3e5, gcTime: 864e5 } }), rows = unwrap(r.payload) || unwrap(r.result) || unwrap(r); if (!rows) throw {}; g.rows = rows.map(tidy); g.err = st.err = ''; }
    catch (e) { g.err = st.err = { server_not_connected: "Otter isn't connected to your Claude account.", needs_reauth: "Otter needs signing in again, in Claude's connector settings.", consent_required: 'Allow Otter to show your meeting notes here.', approval_required: 'Allow Otter to show your meeting notes here.', not_in_manifest: 'Otter access was declined.' }[e?.code] || "Otter didn't load."; }
    g.at = Date.now(); g.busy = false; listen();
  }
  const slash = d => d.replace(/-/g, '/');
  return {
    st, tidy, unwrap,
    async init(fn) { listen = fn; mcp = await window.claude?.use?.('mcp'); st.on = !!mcp; listen(); },
    day(d) { if (!mcp || d > D.of()) return null; find(d, { created_after: slash(D.add(d, -1)), created_before: slash(d), page_size: 25 }); const g = got[d]; return { busy: g?.busy && !g.rows, err: g?.err, rows: (g?.rows || []).filter(m => m.date === d).sort((a, b) => a.time.localeCompare(b.time)) }; },
    recent() { if (!mcp) return null; const k = '~'; find(k, { created_after: slash(D.add(D.of(), -14)), page_size: 10 }); return { err: got[k]?.err, rows: got[k]?.rows }; },
    about(title) { if (!mcp) return null; const k = '?' + title; find(k, { query: title, page_size: 3 }); return { busy: got[k]?.busy && !got[k].rows, err: got[k]?.err, rows: got[k]?.rows || [] }; },
    get(id) { for (const k in got) { const m = got[k].rows?.find(x => x.id === id); if (m) return m; } },
    again() { for (const k in got) got[k].at = 0; listen(); },
    async fire(id) { if (!mcp) throw {}; return mcp.callTool('Claude Code Remote', 'fire_trigger', { trigger_id: id }); },
  };
})();

// Safe rendering for the light markdown in summaries.
const bold = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const md = s => String(s || '').split('\n').map(l => l.trim()).filter(Boolean).map(l => /^#+ /.test(l) ? `<h3>${bold(l.replace(/^#+ /, ''))}</h3>` : /^[*-] /.test(l) ? `<p class="li">${bold(l.slice(2).trim())}</p>` : `<p>${bold(l)}</p>`).join('');
const lead = s => bold(String(s || '').split('\n').find(l => l.trim() && !/^#/.test(l)) || '');
const stamp = iso => { const d = new Date(iso); return isNaN(d) ? '' : `${low(D.of(d))} ${T.str(d.getHours() * 60 + d.getMinutes())}`; };

function cardRow(c, o = {}) {
  const on = Brain.ticked(c), l = Brain.linked(c.id), late = c.due && c.due < D.of();
  return `<li class="task ${on ? 'done' : ''}" data-k="${esc(c.id)}"><button class="tick" role="checkbox" aria-checked="${on}" data-a="cardTick" data-id="${esc(c.id)}" aria-label="Done: ${esc(c.title)}">${I(IC.tick, 15)}</button><button class="body" data-a="card" data-id="${esc(c.id)}"><span class="t">${esc(c.title)}</span><span class="meta">${c.to ? `<b>Promised to ${esc(c.to)}</b>` : ''}${c.due ? `<span class="${late && !on ? 'late' : ''}">${late ? 'Due ' : ''}${relDay(c.due)}</span>` : ''}${o.board === false ? '' : `<span>${esc(Brain.board(c))}</span>`}${c.wait ? '<span>Waiting</span>' : ''}${on ? '<span>Done here, still open on the board</span>' : l ? `<span>In your plan ${low(l.date || D.of())}</span>` : ''}</span></button>${on || l ? '' : btn('cardPlan', 'plus', 'Plan for this day', `data-id="${esc(c.id)}"`)}</li>`;
}
const cardList = (cs, o) => `<ul class="tasks cards">${cs.map(c => cardRow(c, o)).join('')}</ul>`;
const syncLine = () => { const i = Brain.info(), n = Brain.all().filter(Brain.ticked).length; return `<p class="hint sync">${i.at ? `Copied ${stamp(i.at)}${Brain.late() ? ', which is older than it should be' : ''}.` : 'Not copied yet.'}${n ? ` ${plural(n, 'card')} ticked here but still open on the board.` : ''} ${i.trigger && Otter.st.on ? `<button class="link" data-a="syncNow">${ui.syncAt && ui.syncAt > (i.at || '') && Date.now() - new Date(ui.syncAt) < 9e5 ? 'Syncing…' : 'Sync now'}</button>` : ''}</p>`; };

Object.assign(Section, {
  brief(d) {
    const b = Brain.info().brief; if (d !== D.of() || !b?.headline) return null;
    return `<div class="brief">${b.date === d ? '' : `<small class="hint">From ${low(b.date)}</small>`}<p class="lede">${esc(b.headline)}</p>${ui.more.brief ? md(b.text) : ''}<button class="link" data-a="more" data-v="brief">${ui.more.brief ? 'Show less' : 'Read the full brief'}</button></div>`;
  },
  brain(d) {
    if (!Brain.on) return null; const cs = Brain.day(d); if (!cs.length && d !== D.of()) return null; const n = ui.more.brain ? cs.length : 5;
    return (cs.length ? cardList(cs.slice(0, n)) : '<p class="hint">Nothing on the board is due.</p>') + `<div class="row">${cs.length > 5 ? `<button class="link" data-a="more" data-v="brain">${ui.more.brain ? 'Show fewer' : `${cs.length - 5} more`}</button>` : ''}<button class="link" data-a="boardList">All ${Brain.open().length} open cards</button></div>` + syncLine();
  },
  meetings(d) {
    const r = Otter.day(d); if (!r || (d !== D.of() && !r.busy && !r.err && !r.rows.length)) return null;
    if (r.err) return `<p class="hint">${esc(r.err)} <button class="link" data-a="otterRetry">Try again</button></p>`;
    return r.rows.length ? `<ul class="mtg">${r.rows.map(m => `<li data-k="${esc(m.id)}"><button data-a="meeting" data-id="${esc(m.id)}"><time>${m.time}</time><span><b>${esc(m.title)}</b><small>${lead(m.text)}</small></span>${m.items.length ? `<i>${plural(m.items.length, 'action')}</i>` : ''}</button></li>`).join('')}</ul>` : `<p class="hint">${r.busy ? 'Asking Otter…' : 'No meetings recorded today.'}</p>`;
  },
  news(d) {
    const n = S.brain.news; if (d !== D.of() || !n) return null; const it = (n.items || []).slice(0, ui.more.news ? 30 : 4), ps = (n.projects || []).slice(0, ui.more.news ? 30 : 4);
    if (!it.length && !ps.length) return null;
    return `<ul class="news">${it.map(x => `<li><button data-a="card" data-id="${esc(x.card)}"><b>${esc(x.title)}</b><span>${esc(x.text)}</span><small>${esc(x.source)}</small></button></li>`).join('')}</ul>${ps.length ? `<h3>Claude projects and chats${n.checked ? ` <small class="hint">checked ${low(n.checked)}</small>` : ''}</h3><ul class="news">${ps.map(p => `<li><b>${esc(p.name)}</b><span>${esc(p.text)}</span><small>Updated ${p.at ? ago(p.at).toLowerCase() : ''}</small></li>`).join('')}</ul>` : ''}${(n.items || []).length > 4 || (n.projects || []).length > 4 ? `<button class="link" data-a="more" data-v="news">${ui.more.news ? 'Show less' : 'Show more'}</button>` : ''}`;
  },
});
const meetingItems = m => m.items.length ? `<h3>Actions</h3><ul class="acts1">${m.items.map((x, i) => `<li><span>${x.who ? `<small>${esc(x.who)}</small>` : ''}${esc(x.text)}</span>${vals('tasks').some(t => t.from === m.id + '|' + i) ? `<small class="hint">Added</small>` : btn('itemTask', 'plus', 'Add as a task', `data-id="${esc(m.id)}" data-i="${i}"`)}</li>`).join('')}</ul>` : '';
Object.assign(Sheet, {
  card({ id }) {
    const c = Brain.get(id), u = Brain.info().url; if (!c) return `<h2>Not on the open list</h2><p>This card is finished, or it was archived on the board.</p>${/^https:\/\//.test(u) ? `<footer><a class="soft" href="${esc(u)}" target="_blank" rel="noopener">Open Matt's Brain</a></footer>` : ''}`;
    const l = Brain.linked(id), on = Brain.ticked(c);
    return `<h2>${esc(c.title)}</h2><p class="hint">${[Brain.board(c), c.col, c.due && 'Due ' + low(c.due), c.to && 'Promised to ' + c.to].filter(Boolean).map(esc).join(' · ')}</p>${c.notes ? md(c.notes) : ''}${(c.log || []).length ? `<h3>Latest</h3><ul class="news">${c.log.map(x => `<li><span>${esc(x.text)}</span><small>${esc(x.source)}</small></li>`).join('')}</ul>` : ''}<footer>${on || l ? '' : `<button class="solid" data-a="cardPlan" data-id="${esc(id)}">Add to ${low(ui.day)}</button>`}<button class="soft" data-a="cardTick" data-id="${esc(id)}">${on ? 'Not done after all' : 'Tick off here'}</button>${on ? '' : `<button class="tog" data-a="aimItem" data-id="${esc(id)}" aria-pressed="${Aim.on(id)}">Moves the objective</button>`}${/^https:\/\//.test(u) ? `<a class="soft" href="${esc(u)}" target="_blank" rel="noopener">Open Matt's Brain</a>` : ''}</footer>`;
  },
  meeting({ id }) {
    const m = Otter.get(id); if (!m) return '<h2>Meeting</h2><p>These notes are no longer loaded.</p>';
    return `<h2>${esc(m.title)}</h2><p class="hint">${relDay(m.date)} ${m.time}${m.len ? ', ' + esc(m.len) : ''}</p>${meetingItems(m)}<h3>Summary</h3>${md(m.text)}<footer>${/^https:\/\//.test(m.url) ? `<a class="soft" href="${esc(m.url)}" target="_blank" rel="noopener">Open in Otter</a>` : ''}</footer>`;
  },
});
// Shown under an event: what you owe the people in it, and earlier meetings like it.
function eventContext(e) {
  if (e.allDay) return ''; const owe = Brain.owed(e.title + ' ' + ((e.with || []).length <= 5 ? e.with.join(' ') : '')), r = Otter.about(e.title), rows = (r?.rows || []).filter(m => m.date < e.from || (m.date === e.from && T.min(m.time) < e.s));
  return `${owe.length ? `<h3>You owe them</h3>${cardList(owe)}` : ''}${r?.busy ? '<p class="hint">Looking for earlier notes…</p>' : rows.length ? `<h3>Earlier notes that look related</h3><ul class="mtg">${rows.map(m => `<li data-k="${esc(m.id)}"><button data-a="meeting" data-id="${esc(m.id)}"><time>${D.fmt(m.date, { day: 'numeric', month: 'short' })}</time><span><b>${esc(m.title)}</b><small>${lead(m.text)}</small></span></button></li>`).join('')}</ul>` : ''}`;
}

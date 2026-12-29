// What Claude's scheduled task keeps up to date: new tasks and updates from meetings (written straight into tasks, with their history in task.log),
// suggestions it wasn't sure about (inbox), decisions and wins (log), and the brief, changes and forecast (brain).
const Sync = {
  info: () => S.brain.info || {}, news: () => S.brain.news?.items || [],
  // Promises to anyone named in a meeting's title.
  names(to, text) { const w = text.toLowerCase().split(/[^\p{L}]+/u); return to.toLowerCase().split(/[^\p{L}]+/u).some(n => n.length > 2 && n !== 'and' && n !== 'the' && w.includes(n)); },
  owed(text) { return vals('tasks').filter(t => t.to && !t.done && !t.aside && Sync.names(t.to, text)); },
  late() { const at = Sync.info().at, day = new Date().getDay(); return !at || Date.now() - new Date(at) > (day === 0 ? 48 : day === 1 ? 72 : day === 6 ? 24 : 20) * 36e5; },
};
// Areas of life: the branches of the map. A task belongs to the area its list is named after.
const Areas = { all: () => S.meta.areas?.items || [], of: t => Areas.all().find(a => [t.list, ...(t.tags || [])].some(x => x && x.toLowerCase() === a.name.toLowerCase())) };
// Topics split an area: {id, name, topics: [{id, name}]}. A task holds its topic's id; one that doesn't match its area counts as not sorted.
const Topics = { of: id => Areas.all().find(a => a.id === id)?.topics || [], all: () => Areas.all().flatMap(a => (a.topics || []).map(t => ({ ...t, area: a }))), get: id => id && Topics.all().find(t => t.id === id), for: t => Areas.of(t)?.topics?.find(x => x.id === t.topic) };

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

const syncLine = () => { const i = Sync.info(); return i.at ? `<p class="hint sync">Meetings checked ${stamp(i.at)}${Sync.late() ? ', which is longer ago than it should be' : ''}. ${i.trigger && Otter.st.on ? `<button class="link" data-a="syncNow">${ui.syncAt && ui.syncAt > i.at && Date.now() - new Date(ui.syncAt) < 9e5 ? 'Checking…' : 'Check now'}</button>` : ''}</p>` : ''; };

Object.assign(Section, {
  brief(d) {
    const b = Sync.info().brief; if (d !== D.of() || !b?.headline) return null;
    return `<div class="brief">${b.date === d ? '' : `<small class="hint">From ${low(b.date)}</small>`}<p class="lede">${esc(b.headline)}</p>${ui.more.brief ? md(b.text) : ''}<button class="link" data-a="more" data-v="brief">${ui.more.brief ? 'Show less' : 'Read the full brief'}</button></div>`;
  },
  meetings(d) {
    const r = Otter.day(d); if (!r || (d !== D.of() && !r.busy && !r.err && !r.rows.length)) return null;
    if (r.err) return `<p class="hint">${esc(r.err)} <button class="link" data-a="otterRetry">Try again</button></p>`;
    return r.rows.length ? `<ul class="mtg">${r.rows.map(m => `<li data-k="${esc(m.id)}"><button data-a="meeting" data-id="${esc(m.id)}"><time>${m.time}</time><span><b>${esc(m.title)}</b><small>${lead(m.text)}</small></span>${m.items.length ? `<i>${plural(m.items.length, 'action')}</i>` : ''}</button></li>`).join('')}</ul>` : `<p class="hint">${r.busy ? 'Asking Otter…' : 'No meetings recorded today.'}</p>`;
  },
  news(d) {
    const n = S.brain.news; if (d !== D.of() || !n) return null; const all = Sync.news(), it = all.slice(0, ui.more.news ? 30 : 4), ps = (n.projects || []).slice(0, ui.more.news ? 30 : 4);
    const row = x => `<li data-k="${esc(x.id)}" class="${x.undone ? 'undone' : ''}"><button data-a="${x.log ? 'openList' : 'edit'}" data-v="log" data-id="${esc(x.task)}"><b>${esc(x.title)}</b><span>${esc(x.text)}</span><small>${esc(x.source)}</small></button>${x.undone ? '<small class="hint">Undone</small>' : x.id ? `<button class="link" data-a="newsUndo" data-id="${esc(x.id)}" aria-label="Undo: ${esc(x.title)}">Undo</button>` : ''}</li>`;
    return `${it.length ? `<ul class="news own">${it.map(row).join('')}</ul>` : '<p class="hint">Nothing new from your meetings.</p>'}${ps.length ? `<h3>Claude projects and chats${n.checked ? ` <small class="hint">checked ${low(n.checked)}</small>` : ''}</h3><ul class="news">${ps.map(p => `<li><b>${esc(p.name)}</b><span>${esc(p.text)}</span><small>Updated ${p.at ? ago(p.at).toLowerCase() : ''}</small></li>`).join('')}</ul>` : ''}${all.length > 4 || (n.projects || []).length > 4 ? `<button class="link" data-a="more" data-v="news">${ui.more.news ? 'Show less' : 'Show more'}</button>` : ''}${syncLine()}`;
  },
});
const meetingItems = m => m.items.length ? `<h3>Actions</h3><ul class="acts1">${m.items.map((x, i) => `<li><span>${x.who ? `<small>${esc(x.who)}</small>` : ''}${esc(x.text)}</span>${vals('tasks').some(t => t.from === m.id + '|' + i) ? `<small class="hint">Added</small>` : btn('itemTask', 'plus', 'Add as a task', `data-id="${esc(m.id)}" data-i="${i}"`)}</li>`).join('')}</ul>` : '';
Object.assign(Sheet, {
  meeting({ id }) {
    const m = Otter.get(id); if (!m) return '<h2>Meeting</h2><p>These notes are no longer loaded.</p>';
    return `<h2>${esc(m.title)}</h2><p class="hint">${relDay(m.date)} ${m.time}${m.len ? ', ' + esc(m.len) : ''}</p>${meetingItems(m)}<h3>Summary</h3>${md(m.text)}<footer>${/^https:\/\//.test(m.url) ? `<a class="soft" href="${esc(m.url)}" target="_blank" rel="noopener">Open in Otter</a>` : ''}</footer>`;
  },
});
// Shown under an event: what you owe the people in it, and earlier meetings like it.
function eventContext(e) {
  if (e.allDay) return ''; const owe = Sync.owed(e.title + ' ' + ((e.with || []).length <= 5 ? e.with.join(' ') : '')), r = Otter.about(e.title), rows = (r?.rows || []).filter(m => m.date < e.from || (m.date === e.from && T.min(m.time) < e.s));
  return `${owe.length ? `<h3>You owe them</h3>${taskList(owe, { date: 1 })}` : ''}${r?.busy ? '<p class="hint">Looking for earlier notes…</p>' : rows.length ? `<h3>Earlier notes that look related</h3><ul class="mtg">${rows.map(m => `<li data-k="${esc(m.id)}"><button data-a="meeting" data-id="${esc(m.id)}"><time>${D.fmt(m.date, { day: 'numeric', month: 'short' })}</time><span><b>${esc(m.title)}</b><small>${lead(m.text)}</small></span></button></li>`).join('')}</ul>` : ''}`;
}

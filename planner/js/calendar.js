// Google Calendar, read only, through the claude.ai connector.
const Cal = (() => {
  const SERVER = 'Google Calendar', st = { on: false, err: '', cals: [], loading: 0 }, months = {};
  let mcp = null, listen = () => {};
  const decode = s => new DOMParser().parseFromString(String(s || ''), 'text/html').body.textContent;
  // Some subscribed calendars are named after their own link, which can hold a private token.
  const nice = s => { s = decode(s); const m = s.match(/^https?:\/\/(?:www\.)?([^/?#]+)/i); return m ? m[1] : s; };
  const call = async (tool, input, fresh) => {
    const p = (await mcp.callTool(SERVER, tool, input, { cache: { staleTime: 3e5, gcTime: 864e5, refresh: !!fresh } })).payload;
    return typeof p === 'string' ? JSON.parse(p) : p || {};
  };
  const why = e => ({
    server_not_connected: 'Google Calendar isn\'t connected to your Claude account.', needs_reauth: 'Google Calendar needs signing in again, in Claude\'s connector settings.',
    consent_required: 'Allow Google Calendar to see your events here.', approval_required: 'Allow Google Calendar to see your events here.', not_in_manifest: 'Calendar access was declined.',
  })[e?.code] || 'Calendar didn\'t load.';

  async function connect(fresh) {
    st.err = '';
    try {
      const out = []; let pageToken;
      do { const r = await call('list_calendars', pageToken ? { pageToken } : {}, fresh); out.push(...(r.calendars || [])); pageToken = r.nextPageToken; } while (pageToken);
      st.cals = out.map(c => ({ id: c.id, name: nice(c.summary) || 'Calendar' })); st.on = true;
    } catch (e) { st.err = why(e); }
    listen();
  }
  async function load(month, cal, fresh) {
    const k = month + '|' + cal; if (months[k] && !fresh) return;
    months[k] ||= []; st.loading++;
    try {
      const evs = []; let pageToken, n = 0;
      do {
        const r = await call('list_events', { calendarId: cal, startTime: month + 'T00:00:00', endTime: Core.D.addMonths(month, 1) + 'T00:00:00', pageSize: 250, ...(pageToken && { pageToken }) }, fresh);
        evs.push(...(r.events || [])); pageToken = r.nextPageToken;
      } while (pageToken && ++n < 10);
      months[k] = evs.filter(e => e.start && e.end).map(e => Core.normEvent({ ...e, summary: decode(e.summary), location: decode(e.location), description: decode(e.description) }, cal)).filter(e => e && !e.declined && !e.cancelled);
      st.err = '';
    } catch (e) { st.err = why(e); if (!fresh) setTimeout(() => { delete months[k]; }, 60000); }
    st.loading--; listen();
  }
  // The weather calendar feeds the forecast and stays out of ordinary events. st.pick is the choice in Settings: '' finds it, 'off' ignores it.
  const NAMED = /weather|forecast|foreca|meteo|yr\.no|[⛅🌤☀🌦]/iu;
  const wx = () => {
    if (st.pick === 'off') return null; const by = st.pick && st.cals.find(c => c.id === st.pick); if (by) return by;
    const looks = c => { const es = Object.keys(months).filter(k => k.endsWith('|' + c.id)).flatMap(k => months[k]).slice(0, 12); return es.length > 2 && es.filter(e => Core.weather(e.title)).length > es.length * .7; };
    return st.cals.find(c => NAMED.test(c.name)) || st.cals.find(looks) || null;
  };
  const plain = () => { const w = wx(); return st.cals.filter(c => c !== w); };
  const visible = hidden => plain().filter(c => !hidden.includes(c.id));
  const wanted = hidden => [...visible(hidden), ...(wx() ? [wx()] : [])];
  return {
    st, plain, get weather() { return wx(); },
    // Whole-day forecast, or null. Feeds that split the day up get their extremes joined and the midday sky.
    forecast(d) {
      const w = wx(); if (st.pick === 'off') return null;
      if (!w) { const x = Store.S.brain.weather?.days?.find(x => x.d === d), r = x && Core.weather(x.t, x.n); return r ? { hi: r.hi, lo: r.lo, sky: r.sky, note: x.n } : null; } // the sync's copy
      const es = (months[Core.D.month(d) + '|' + w.id] || []).filter(e => e.from <= d && e.to >= d).map(e => ({ e, w: Core.weather(e.title, e.note) })).filter(x => x.w); if (!es.length) return null;
      const all = es.flatMap(x => [x.w.hi, x.w.lo]).filter(x => x != null), noon = es.find(x => x.e.allDay) || es.find(x => x.e.s <= 720 && x.e.e > 720) || es[0], hi = Math.max(...all), lo = Math.min(...all);
      return { hi, lo: all.length > 1 ? lo : null, sky: noon.w.sky, id: noon.e.id, note: noon.e.note };
    },
    async init(fn) { listen = fn; if (!window.claude?.use) return; mcp = await window.claude.use('mcp'); if (mcp) await connect(); },
    get available() { return !!mcp; },
    retry: () => connect(true),
    need(from, to, hidden) { if (st.on) for (let m = Core.D.month(from); m <= to; m = Core.D.addMonths(m, 1)) wanted(hidden).forEach(c => load(m, c.id)); },
    refresh(from, to, hidden) { if (st.on) for (let m = Core.D.month(from); m <= to; m = Core.D.addMonths(m, 1)) wanted(hidden).forEach(c => load(m, c.id, true)); },
    on(d, hidden) {
      const seen = new Map(), m = Core.D.month(d);
      visible(hidden).forEach((c, i) => (months[m + '|' + c.id] || []).forEach(e => { if (Core.health(e.title)) return; if (e.from <= d && e.to >= d) seen.set(e.id, { ...Core.slice(e, d), hue: st.cals.indexOf(c) % 8 }); }));
      return [...seen.values()].sort((a, b) => b.allDay - a.allDay || a.s - b.s);
    },
    health(d) { const o = {}; for (const k in months) if (k.startsWith(Core.D.month(d))) months[k].forEach(e => { if (e.from === d) Object.assign(o, Core.health(e.title)); }); return o; },
    get(id) { for (const k in months) { const e = months[k].find(x => x.id === id); if (e) return e; } },
  };
})();

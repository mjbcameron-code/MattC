// Storage. On claude.ai: a private, synced database per person. Opened anywhere else: this browser's localStorage.
// Every item is its own document, so two devices editing different things never overwrite each other.
const Store = (() => {
  const COLLS = ['tasks', 'habits', 'days', 'journal', 'notes', 'meta', 'inbox', 'log', 'brain', 'books', 'pages', 'inks', 'bin'], KEY = 'foolscap';
  const S = Object.fromEntries(COLLS.map(c => [c, {}])), loaded = {}, pend = {};
  let base = null, listen = () => {}, say = () => {};
  const st = { mode: 'loading', ready: false, note: '', saving: 0 };
  const clean = o => JSON.parse(JSON.stringify(o));
  const wait = ms => new Promise(r => setTimeout(r, ms));

  async function flush(path, c, id) {
    const p = pend[path]; if (p.busy) return;
    p.busy = true; st.saving++; listen();
    while (p.dirty) {
      p.dirty = false;
      const doc = S[c][id], ref = base.collection(c).doc(id);
      const go = () => doc ? ref.set(clean(doc)) : ref.delete();
      try {
        try { await go(); } catch (e) { if (e.code === 'invalid_argument' || e.code === 'quota_exceeded') throw e; await wait(700 + Math.random() * 600); await go(); }
        st.note = '';
      } catch (e) {
        st.note = e.code === 'quota_exceeded' ? 'Storage is full. Delete some old items.' : "Last change didn't save. Copy a backup from Settings before closing.";
        say(st.note);
      }
    }
    delete pend[path]; st.saving--; listen();
  }

  function put(c, id, doc) {
    if (!st.ready) { say(st.mode === 'off' ? "Saving isn't available in this view." : 'Still opening your planner. Try again in a second.'); return false; }
    if (doc) S[c][id] = doc; else delete S[c][id];
    if (st.mode === 'local') { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { say("This browser won't save data."); } }
    else { const path = c + '/' + id; (pend[path] ||= {}).dirty = true; flush(path, c, id); }
    listen(); return true;
  }

  function local() {
    st.mode = 'local';
    try { const d = JSON.parse(localStorage.getItem(KEY) || '{}'); for (const c of COLLS) Object.assign(S[c], d[c] || {}); } catch { }
    st.ready = true; listen();
  }

  async function init(onChange, toast) {
    listen = onChange; say = toast;
    if (!window.claude?.use) return local();
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
    const uid = db && await user?.id();
    if (!uid) { st.mode = 'off'; st.note = "Can't reach your saved planner here. Open it signed in to claude.ai."; return listen(); }
    base = db.doc(`data/users/${uid}/planner`); st.mode = 'sync';
    const slow = setTimeout(() => { if (!st.ready) { st.note = "Can't reach your saved planner yet. Still trying."; listen(); } }, 10000);
    for (const c of COLLS) base.collection(c).onSnapshot(snap => {
      const next = {};
      snap.docs.forEach(d => { next[d.id] = d.data(); });
      for (const path in pend) { const i = path.indexOf('/'); if (path.slice(0, i) !== c) continue; const id = path.slice(i + 1); if (S[c][id]) next[id] = S[c][id]; else delete next[id]; }
      S[c] = next;
      if (!snap.metadata.fromCache) loaded[c] = true;
      if (!st.ready && COLLS.every(x => loaded[x])) { st.ready = true; st.note = ''; clearTimeout(slow); }
      listen();
    }, () => { clearTimeout(slow); st.ready = false; st.mode = 'off'; st.note = 'Lost the connection to your planner. Reload the page.'; listen(); });
  }
  return { S, st, put, init, COLLS };
})();

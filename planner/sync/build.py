"""Turns saved listings of the board's database into the documents the planner reads. It only reads the board: nothing here writes to it.
python3 -I build.py IN OUT TRIGGER URL -> OUT/cards.json, OUT/info.json, OUT/news.json
IN holds one JSON object per line ({id, version, data}) in cards, boards, meta, changes, inbox (.jsonl), and the planner's current news document as news.json, whose projects are carried over."""
import sys, json, os
from datetime import datetime, timezone, timedelta
src, out, trigger, url = sys.argv[1:5]
now = datetime.now(timezone.utc); ms = int(now.timestamp() * 1000); iso = now.strftime('%Y-%m-%dT%H:%M:%SZ')
def load(name):
    p = os.path.join(src, name + '.jsonl')
    if not os.path.exists(p): return {}
    rows = [json.loads(l) for l in open(p, encoding='utf8') if l.lstrip().startswith('{')]
    return {r['id']: r for r in rows if 'id' in r and 'data' in r}
def save(name, o):
    os.makedirs(out, exist_ok=True); json.dump(o, open(os.path.join(out, name + '.json'), 'w', encoding='utf8'), ensure_ascii=False)
cards, boards = load('cards'), load('boards')
cols = {b: {c['id']: c['name'] for c in r['data'].get('columns', [])} for b, r in boards.items()}
items, done = [], []
for cid, r in cards.items():
    c = r['data']
    if c.get('done') or c.get('archived') or cols.get(c.get('board'), {}).get(c.get('column'), '').lower() == 'done':
        if max(c.get('doneAt') or 0, c.get('updated') or 0) > ms - 60 * 864e5: done.append(cid)
        continue
    if c.get('type') != 'task': continue
    col = cols.get(c.get('board'), {}).get(c.get('column'), '')
    items.append({'id': cid, 'title': c.get('title', ''), 'board': c.get('board', ''), 'col': col, 'wait': 'waiting' in col.lower(), 'due': c.get('due') or '', 'to': c.get('promiseTo') or '', 'star': bool(c.get('star')),
                  'notes': (c.get('notes') or '')[:900], 'log': [{'at': u.get('at', ''), 'text': u.get('text', '')[:400], 'source': u.get('source', '')} for u in (c.get('updates') or [])[-3:]][::-1]})
bs = [{'id': b, 'name': r['data'].get('name', '')} for b, r in sorted(boards.items(), key=lambda x: x[1]['data'].get('order', 0))]
meta = {k: r['data'] for k, r in load('meta').items()}; brief, sweep = meta.get('brief', {}), meta.get('sweep', {})
since = (now - timedelta(days=10)).strftime('%Y-%m-%d')
ch = sorted((r['data'] for r in load('changes').values() if not r['data'].get('undone') and r['data'].get('at', '') >= since), key=lambda x: x['at'], reverse=True)[:30]
pj = os.path.join(src, 'news.json'); old = json.load(open(pj, encoding='utf8')) if os.path.exists(pj) else {}
projects = old.get('projects', [])
save('cards', {'at': iso, 'items': items, 'done': done, 'boards': bs})
save('news', {'at': iso, 'items': [{'at': x['at'], 'card': x.get('cardId', ''), 'title': x.get('title', ''), 'text': x.get('summary', ''), 'source': x.get('source', '')} for x in ch], 'projects': projects, 'checked': old.get('checked', '')})
save('info', {'at': iso, 'boardAt': sweep.get('lastRun', ''), 'chatNote': sweep.get('chatNote', ''), 'trigger': trigger, 'url': url, 'brief': {k: brief.get(k, '') for k in ('date', 'headline', 'text')},
              'inbox': sum(1 for r in load('inbox').values() if not r['data'].get('dismissed'))})
print(len(items), 'open cards,', len(done), 'recently done,', len(ch), 'changes,', len(projects), 'projects')

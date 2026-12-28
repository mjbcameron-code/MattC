"""One-off: turns saved listings of the old action board into the planner's own documents. It only reads the board.
python3 -I move.py IN OUT TRIGGER URL -> OUT/<collection>/<id>.json and OUT/list.txt
IN holds one JSON object per line ({id, version, data}) in cards, boards, meta, inbox, log and changes (.jsonl), and the planner's news document as news.json."""
import sys, json, os, re
from datetime import datetime, timezone
src, out, trigger, url = sys.argv[1:5]
now = datetime.now(timezone.utc); iso = lambda ms: datetime.fromtimestamp(ms / 1000, timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
def load(name):
    rows = [json.loads(l) for l in open(os.path.join(src, name + '.jsonl'), encoding='utf8') if l.lstrip().startswith('{')]
    return {r['id']: r['data'] for r in rows if 'id' in r and 'data' in r}
names = []
def save(coll, i, o):
    os.makedirs(os.path.join(out, coll), exist_ok=True); json.dump(o, open(os.path.join(out, coll, i + '.json'), 'w', encoding='utf8'), ensure_ascii=False); names.append(coll + '/' + i)
cards, boards, meta = load('cards'), load('boards'), load('meta')
area = {b: d.get('name', '') for b, d in boards.items()}; col = {b: {c['id']: c['name'].lower() for c in d.get('columns', [])} for b, d in boards.items()}
save('meta', 'areas', {'items': [{'id': b, 'name': d.get('name', '')} for b, d in sorted(boards.items(), key=lambda x: x[1].get('order', 0))]})
for i, c in cards.items():
    where, body = col.get(c.get('board'), {}).get(c.get('column'), ''), '\n\n'.join(x for x in (c.get('notes'), c.get('body')) if x); L = area.get(c.get('board'), '')
    if c.get('type') == 'note' and not c.get('done'):
        save('notes', i, {'id': i, 'title': c.get('title', ''), 'body': body, 'book': L, 'tags': [], 'at': iso(c.get('updated') or c['created'])}); continue
    done = bool(c.get('done') or c.get('archived') or where == 'done')
    t = {'id': i, 'title': c.get('title', ''), 'list': L, 'date': None, 'due': c.get('due') or None, 'time': None, 'dur': None, 'pri': 3 if c.get('star') else 0, 'repeat': '', 'to': c.get('promiseTo') or '', 'wait': 'waiting' in where and not done, 'aside': False,
         'tags': ['doing'] if where in ('doing', 'this week') and not done else ['idea'] if where == 'ideas' else [], 'subs': [{'t': x.get('t', ''), 'd': bool(x.get('done'))} for x in c.get('items') or []], 'notes': body,
         'log': [{'id': u.get('id', ''), 'at': u.get('at', ''), 'text': u.get('text', ''), 'source': u.get('source', ''), 'by': 'claude' if u.get('by') == 'claude' else 'me'} for u in c.get('updates') or []][-40:],
         'order': c.get('order') or 0, 'at': iso(c.get('created') or c['updated']), 'edited': iso(c.get('updated') or c['created']), 'done': done, 'doneAt': iso(c.get('doneAt') or c.get('updated')) if done else None}
    save('tasks', i, t)
by = {c.get('title', '').lower().strip(): i for i, c in cards.items()}
for i, x in load('inbox').items():
    if x.get('dismissed'): continue
    m = re.match(r"Tick off '(.+)'\?$", x.get('title', '')); hit = m and next((c for t, c in by.items() if t.startswith(m[1].lower().rstrip('.…'))), None)
    if hit and cards[hit].get('done'): continue
    save('inbox', i, {'id': i, **{k: x.get(k) or '' for k in ('title', 'kind', 'board', 'due', 'person', 'notes', 'source', 'at')}, **({'task': hit} if hit else {})})
for i, x in load('log').items(): save('log', i, {'id': i, 'list': area.get(x.get('board'), ''), **{k: x.get(k) or '' for k in ('kind', 'text', 'date', 'at', 'source')}})
ch = sorted((dict(x, id=i) for i, x in load('changes').items() if not x.get('undone')), key=lambda x: x['at'], reverse=True)[:30]; old = json.load(open(os.path.join(src, 'news.json'), encoding='utf8'))
# History only: these changes were made on the old board, so they carry no id and get no Undo.
save('brain', 'news', {'at': iso(now.timestamp() * 1000), 'items': [{'at': x['at'], 'action': x.get('action', ''), 'task': x.get('cardId', ''), 'log': x.get('logId', ''), 'title': x.get('title', ''), 'text': x.get('summary', ''), 'source': x.get('source', '')} for x in ch], 'projects': old.get('projects', []), 'checked': old.get('checked', '')})
sw, br = meta.get('sweep', {}), meta.get('brief', {})
save('brain', 'info', {'at': sw.get('lastRun', ''), 'trigger': trigger, 'url': url, 'note': '', 'brief': {k: br.get(k, '') for k in ('date', 'headline', 'text')}})
save('brain', 'sweep', {'lastRun': sw.get('lastRun', ''), 'meetings': sw.get('meetings', {}), 'chats': sw.get('chats', {})})
open(os.path.join(out, 'list.txt'), 'w').write('\n'.join(names)); print({c: sum(n.startswith(c + '/') for n in names) for c in ('tasks', 'notes', 'inbox', 'log', 'meta', 'brain')})

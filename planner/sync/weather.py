"""Fetches a two-week forecast for the planner. python3 -I weather.py SETTINGS.json OUT "Town, GB"
SETTINGS.json is the planner's settings document; its "town", if the person set one, replaces the default. Writes OUT/weather.json, or nothing if the feed gives no days."""
import sys, json, os, re, subprocess
from datetime import datetime, timezone
settings, out, town = sys.argv[1:4]
try: town = str(json.load(open(settings, encoding='utf8')).get('town') or town)[:80]
except Exception: pass
text = subprocess.run(['curl', '-sfG', '-m', '30', '--data-urlencode', 'city=' + re.sub(r'\s*,\s*', ',', town), '-d', 'units=metric&temperature=low-high', 'https://weather-in-calendar.com/cal/weather-cal.php'], capture_output=True, check=True).stdout.decode('utf8', 'replace')
text = re.sub(r'\r?\n[ \t]', '', text); days = []
for ev in text.split('BEGIN:VEVENT')[1:]:
    f = {m[0]: m[1].strip() for m in re.findall(r'^(SUMMARY|DTSTART|DESCRIPTION)[^:\n]*:(.*)$', ev, re.M)}; d = re.match(r'(\d{4})(\d\d)(\d\d)', f.get('DTSTART', ''))
    if d and '°' in f.get('SUMMARY', ''): days.append({'d': '-'.join(d.groups()), 't': f['SUMMARY'][:60], 'n': f.get('DESCRIPTION', '').split('View full')[0].replace('\\n', '\n').replace('\\,', ',')[:300]})
if not days: sys.exit('no forecast for ' + town)
os.makedirs(out, exist_ok=True); json.dump({'at': datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'place': town.split(',')[0].strip(), 'days': days[:15]}, open(os.path.join(out, 'weather.json'), 'w', encoding='utf8'), ensure_ascii=False)
print(len(days), 'days of weather')

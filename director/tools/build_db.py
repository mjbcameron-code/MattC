#!/usr/bin/env python3
"""Build src/db.js from an open football dataset (see README, "Data").

Usage: python3 -I tools/build_db.py <folder with the csv files>

What goes in the game: name, nationality, birth date, position, foot, height, club, loan, contract year.
What is worked out here: ability, potential, book value, injury risk. No market values are shipped.
"""
import re, csv, json, math, os, random, sys, hashlib, collections, statistics, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import english_clubs as ec
csv.field_size_limit(10**9)
SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'db.js')
TODAY = datetime.date(2025, 7, 1)
rd = lambda f: csv.DictReader(open(os.path.join(SRC, f), encoding='utf8'))
seed = lambda s: random.Random(int(hashlib.md5(s.encode()).hexdigest(), 16))

# id, name, country, tier within country, league strength used for reputation and money (0-100)
FOREIGN = [
 ('ES1','La Liga','Spain',1,88),('IT1','Serie A','Italy',1,87),('L1','Bundesliga','Germany',1,86),('FR1','Ligue 1','France',1,80),
 ('PO1','Liga Portugal','Portugal',1,70),('NL1','Eredivisie','Netherlands',1,69),('BE1','Belgian Pro League','Belgium',1,66),
 ('TR1','Süper Lig','Turkey',1,66),('SC1','Scottish Premiership','Scotland',1,58),('GR1','Super League Greece','Greece',1,60),
 ('A1','Austrian Bundesliga','Austria',1,58),('C1','Swiss Super League','Switzerland',1,58),('DK1','Danish Superliga','Denmark',1,58),
 ('NO1','Eliteserien','Norway',1,54),('SE1','Allsvenskan','Sweden',1,54),('PL1','Ekstraklasa','Poland',1,57),('KR1','HNL','Croatia',1,54),
 ('TS1','Czech First League','Czech Republic',1,57),('UKR1','Ukrainian Premier League','Ukraine',1,54),
 ('ES2','LaLiga 2','Spain',2,62),('IT2','Serie B','Italy',2,61),('L2','2. Bundesliga','Germany',2,64),('FR2','Ligue 2','France',2,57),
 ('BRA1','Brasileirão','Brazil',1,68),('ARG1','Argentine Primera','Argentina',1,62),('MLS1','Major League Soccer','United States',1,59),
 ('MEXA','Liga MX','Mexico',1,61),('JAP1','J1 League','Japan',1,55),('RSK1','K League 1','South Korea',1,51),
]
ENG = [(1,'Premier League',97),(2,'Championship',74),(3,'League One',54),(4,'League Two',45),(5,'National League',36)]
POS = {'Goalkeeper':0,'Defender - Right-Back':1,'Defender - Centre-Back':2,'Defender - Sweeper':2,'Defender - Left-Back':3,
 'Midfield - Defensive Midfield':4,'Midfield - Central Midfield':5,'Midfield - Attacking Midfield':6,'Midfield - Right Midfield':7,
 'Midfield - Left Midfield':8,'Attack - Right Winger':7,'Attack - Left Winger':8,'Attack - Centre-Forward':9,'Attack - Second Striker':6,
 'Midfield':5,'Defender':2,'Attack':9}
AGE_UP = {15:6,16:5,17:4,18:3.1,19:2.5,20:2.0,21:1.6,22:1.35,23:1.18,24:1.08}
AGE_DN = {28:1.1,29:1.3,30:1.7,31:2.3,32:3.1,33:4.3,34:6,35:8.5}

def lvl(v): return 14.7 * math.log10(max(v, 15000)) - 27.2
def dt(s):
    try: return datetime.date.fromisoformat(s[:10])
    except Exception: return None
def clean(n, p=None):
    if not n.strip() and p:  # the source drops names with an apostrophe, so rebuild them from the slug
        home = {re.sub(r"['’`]", '', w).lower(): w for w in p['name_in_home_country'].split() if re.search(r"['’`]", w)}
        def part(w):
            fixed = {'dandrea': "D'Andrea", 'dalessandro': "D'Alessandro", 'songoo': "Songo'o"}
            if w in fixed: return fixed[w]
            if w in home: return home[w]
            m = re.match(r'(o|d|n|m)([b-df-hj-np-tv-z]\w{2,}|[ae]\w{3,}|i\w{3,})$', w)
            if m and (m[1] != 'o' or w not in ('omar', 'oscar', 'oliver', 'owen', 'orlando', 'ollie')) and (m[1] in 'o' or re.match(r'[nm][gdtb]|d[aeiou]?', w) and w[1] in 'gb' ): return m[1].upper() + "'" + m[2].title()
            return w.title()
        return ' '.join(part(w) for w in p['player_slug'].split('-'))
    return n.rsplit(' (', 1)[0].strip() if n.endswith(')') else n

profiles = [p for p in rd('player_profiles.csv')]
latest = {}
for r in rd('player_latest_market_value.csv'):
    try: latest[r['player_id']] = float(r['value'])
    except ValueError: pass
hist = collections.defaultdict(list)
for r in rd('player_market_value.csv'):
    try: hist[r['player_id']].append((r['date_unix'][:10], float(r['value'])))
    except ValueError: pass
inj = collections.Counter()
for r in rd('player_injuries.csv'):
    if r['from_date'] >= '2021-07-01':
        try: inj[r['player_id']] += min(250, float(r['days_missed']))
        except ValueError: pass
squad = collections.defaultdict(list)
for p in profiles: squad[p['current_club_id']].append(p)
name_ids = collections.defaultdict(collections.Counter)
for p in profiles: name_ids[p['current_club_name']][p['current_club_id']] += 1

clubs, leagues, cid_index = [], [], {}
SHORT = {'Atlético de Madrid': 'Atlético Madrid', 'Real Betis Balompié': 'Real Betis', 'Deportivo Alavés': 'Alavés', 'RCD Espanyol Barcelona': 'Espanyol', 'Bologna FC 1909': 'Bologna', 'Parma Calcio 1913': 'Parma', 'Pisa Sporting Club': 'Pisa', 'ACF Fiorentina': 'Fiorentina', 'AC Milan': 'AC Milan', 'Atalanta BC': 'Atalanta', 'AS Roma': 'Roma', 'SSC Napoli': 'Napoli', 'Bayer 04 Leverkusen': 'Leverkusen', 'Borussia Dortmund': 'Dortmund', 'Borussia Mönchengladbach': "M'gladbach", '1.FC Heidenheim 1846': 'Heidenheim', 'Eintracht Frankfurt': 'Frankfurt', '1.FC Köln': 'Köln', '1.FSV Mainz 05': 'Mainz', 'Hamburger SV': 'Hamburg', 'TSG 1899 Hoffenheim': 'Hoffenheim', '1.FC Union Berlin': 'Union Berlin', 'Paris FC': 'Paris FC', 'Olympique Lyon': 'Lyon', 'Olympique Marseille': 'Marseille', 'Stade Rennais FC': 'Rennes', 'Stade Brestois 29': 'Brest', 'Paris Saint-Germain': 'PSG', 'RC Strasbourg Alsace': 'Strasbourg', 'GD Estoril Praia': 'Estoril', 'Vitória Guimarães SC': 'Vit. Guimarães', 'CD Santa Clara': 'Santa Clara', 'Heracles Almelo': 'Heracles', 'Feyenoord Rotterdam': 'Feyenoord', 'Twente Enschede FC': 'Twente', 'Ajax Amsterdam': 'Ajax', 'Excelsior Rotterdam': 'Excelsior', 'Royal Antwerp FC': 'Antwerp', 'Royal Charleroi SC': 'Charleroi', 'Club Brugge KV': 'Club Brugge', 'Oud-Heverlee Leuven': 'OH Leuven', 'RAAL La Louvière': 'La Louvière', 'Union Saint-Gilloise': 'Union SG', 'Sint-Truidense VV': 'Sint-Truiden', 'RSC Anderlecht': 'Anderlecht', 'Genclerbirligi Ankara': 'Genclerbirligi', 'Heart of Midlothian FC': 'Hearts', 'PAOK Thessaloniki': 'PAOK', 'APO Levadiakos': 'Levadiakos', 'Atromitos Athens': 'Atromitos', 'Aris Thessaloniki': 'Aris', 'Panetolikos GFS': 'Panetolikos', 'Olympiacos Piraeus': 'Olympiacos', 'Red Bull Salzburg': 'Salzburg', 'FC St. Gallen 1879': 'St. Gallen', 'FC Basel 1893': 'Basel', 'BSC Young Boys': 'Young Boys', 'Grasshopper Club Zurich': 'Grasshoppers', 'Odense Boldklub': 'Odense', 'Vejle Boldklub': 'Vejle', 'Sönderjyske Fodbold': 'Sönderjyske', 'Bruk-Bet Termalica Nieciecza': 'Termalica', 'Jagiellonia Bialystok': 'Jagiellonia', 'NK Lokomotiva Zagreb': 'Lokomotiva', 'Slaven Belupo Koprivnica': 'Slaven Belupo', 'GNK Dinamo Zagreb': 'Dinamo Zagreb', 'HNK Hajduk Split': 'Hajduk Split', 'HNK Vukovar 1991': 'Vukovar', '1.FC Slovacko': 'Slovacko', 'SK Slavia Prague': 'Slavia Prague', 'SK Sigma Olomouc': 'Sigma Olomouc', 'FK Mlada Boleslav': 'Mlada Boleslav', 'Metalist 1925 Kharkiv': 'Metalist 1925', 'Epicentr Kamyanets-Podilskyi': 'Epicentr', 'Albacete Balompié': 'Albacete', 'Deportivo de La Coruña': 'Deportivo', 'US Avellino 1912': 'Avellino', 'Delfino Pescara 1936': 'Pescara', 'Carrarese Calcio 1908': 'Carrarese', 'AC Reggiana 1919': 'Reggiana', 'SV Darmstadt 98': 'Darmstadt', 'SC Paderborn 07': 'Paderborn', 'SG Dynamo Dresden': 'Dynamo Dresden', '1.FC Magdeburg': 'Magdeburg', '1.FC Kaiserslautern': 'Kaiserslautern', 'Eintracht Braunschweig': 'Braunschweig', '1.FC Nuremberg': 'Nuremberg', 'SV 07 Elversberg': 'Elversberg', 'SpVgg Greuther Fürth': 'Greuther Fürth', 'Stade Lavallois': 'Laval', 'AS Nancy-Lorraine': 'Nancy', 'Grenoble Foot 38': 'Grenoble', 'Clermont Foot 63': 'Clermont', 'AS Saint-Étienne': 'Saint-Étienne', 'Montpellier HSC': 'Montpellier', 'Sociedade Esportiva Palmeiras': 'Palmeiras', 'Botafogo de Futebol e Regatas': 'Botafogo', 'Sport Club Corinthians Paulista': 'Corinthians', 'Esporte Clube Bahia': 'Bahia', 'Clube de Regatas Vasco da Gama': 'Vasco da Gama', 'Cruzeiro Esporte Clube': 'Cruzeiro', 'Clube Atlético Mineiro': 'Atlético Mineiro', 'Sport Club Internacional': 'Internacional', 'São Paulo Futebol Clube': 'São Paulo', 'Red Bull Bragantino': 'Bragantino', 'Fluminense Football Club': 'Fluminense', 'Grêmio Foot-Ball Porto Alegrense': 'Grêmio', 'Fortaleza Esporte Clube': 'Fortaleza', 'Ceará Sporting Club': 'Ceará', 'Sport Club do Recife': 'Sport Recife', 'Esporte Clube Vitória': 'Vitória', 'Esporte Clube Juventude': 'Juventude', 'Mirassol Futebol Clube (SP)': 'Mirassol', 'CD Godoy Cruz Antonio Tomba': 'Godoy Cruz', 'Club Atlético Belgrano': 'Belgrano', 'Club Atlético Tucumán': 'Atlético Tucumán', 'Club Atlético Tigre': 'Tigre', 'CA Central Córdoba (SdE)': 'Central Córdoba', 'Club Deportivo Riestra': 'Riestra', 'CA San Martín (San Juan)': 'San Martín SJ', 'Los Angeles FC': 'LAFC', 'Los Angeles Galaxy': 'LA Galaxy', 'Vancouver Whitecaps FC': 'Vancouver', 'New England Revolution': 'New England', 'Philadelphia Union': 'Philadelphia', 'Deportivo Toluca': 'Toluca', 'Atlético de San Luis': 'San Luis', 'Deportivo Guadalajara': 'Guadalajara', 'Atlas Guadalajara': 'Atlas', 'Urawa Red Diamonds': 'Urawa Reds', 'Sanfrecce Hiroshima': 'Hiroshima', 'Kawasaki Frontale': 'Kawasaki', 'Daejeon Hana Citizen': 'Daejeon', 'Jeonbuk Hyundai Motors': 'Jeonbuk'}
def add_club(cid, league, short, full, extra):
    cid_index[cid] = len(clubs)
    clubs.append([full, short, league] + extra)
SENIOR_ID = {'Arsenal FC': '11', 'Truro City': '9165'}
for t, name, s in ENG:
    li = len(leagues); leagues.append(['E%d' % t, name, 'England', t, s])
    for r in ec.rows(t):
        cid = SENIOR_ID.get(r['src']) or name_ids[r['src']].most_common(1)[0][0]
        full = r['src'].replace(' FC','').replace(' AFC','') if not r['src'].startswith('AFC') else r['src']
        add_club(cid, li, r['short'], full, [r['cap'], r['att'], r['col'], r['coach'], r['style']])
seasons = {}
for s in rd('team_competitions_seasons.csv'):
    if s['season_id'] in ('2024', '2025') and s['season_league_competition_id']:
        k = s['club_id']
        if k not in seasons or s['season_id'] > seasons[k][0]:
            seasons[k] = (s['season_id'], s['season_league_competition_id'], s['team_name'].strip())
for code, name, country, tier, s in FOREIGN:
    li = len(leagues); leagues.append([code, name, country, tier, s])
    ids = [c for c, v in seasons.items() if v[1] == code and len(squad[c]) >= 11 and c not in cid_index]
    if code == 'ARG1' or code == 'MLS1' or code == 'BRA1':
        ids = sorted(ids, key=lambda c: -sum(sorted((latest.get(p['player_id'], 0) for p in squad[c]), reverse=True)[:16]))[:20]
    if len(ids) % 2: ids = sorted(ids, key=lambda c: -len(squad[c]))[:-1]
    for c in ids:
        full = seasons[c][2]
        short = full
        for bit in (' FC',' CF',' SK',' AC','FC ','CF ','1.','SV ','VfL ','VfB ','AC ','SC ','US ','SS ','RC ','CA ','CR ','AFC ',' Calcio',' SV'):
            if short.startswith(bit) or short.endswith(bit): short = short.replace(bit, '')
        rnd = seed('col' + full)
        hue = rnd.choice(['#c8102e','#0b4ea2','#111111','#00753e','#7a1f3d','#f2b705','#4aa3df','#5b2a86','#e8590c'])
        add_club(c, li, SHORT.get(full, short.strip()), full, [0, 0, [hue, rnd.choice(['#ffffff','#ffffff','#111111','#ffd23f'])], '', rnd.choice(['possession','press','direct','counter','block'])])

nats, ni = [], {}
def nat(n):
    n = (n or 'Unknown').split('  ')[0].strip() or 'Unknown'
    if n not in ni: ni[n] = len(nats); nats.append(n)
    return ni[n]

players = []; strength = [x[4] for x in leagues]
for cid, ci in cid_index.items():
    ps = [p for p in squad[cid] if dt(p['date_of_birth']) and p['position'] in POS]
    vals = [latest.get(p['player_id'], 0) for p in ps if latest.get(p['player_id'], 0) > 0]
    med = statistics.median(vals) if vals else 10 ** ((strength[clubs[ci][2]] + 18) / 14.7)
    rows = []
    for p in ps:
        pid = p['player_id']; dob = dt(p['date_of_birth']); age = (TODAY - dob).days / 365.25
        if age > 42 or age < 15: continue
        v = latest.get(pid, 0) or med * .45
        pos = POS[p['position']]
        if pos == 0: v *= 1.9
        a = int(age); r = seed('p' + pid)
        up = AGE_UP.get(max(15, a), 1); dn = AGE_DN.get(a, 1 if a < 28 else 11)
        if pos == 0: dn = 1 + (dn - 1) * .45
        now = v * dn / up
        peak = max([x for _, x in hist[pid]] or [v]) * (1.9 if pos == 0 else 1)
        ab = lvl(now)
        if a >= 27: ab = max(ab, lvl(peak) - (a - 26) * 1.7 - 1)   # decline from a known peak, not a cliff
        ab += r.gauss(0, .9)
        pot = ab if a >= 27 else max(ab + .5, lvl(v * (1.25 if a < 24 else 1.05)) + r.gauss(1.5 if a < 23 else .5, 3.2 if a < 21 else 1.8))
        ab = min(96, max(22, ab)); pot = min(98, max(ab, pot))
        ce = dt(p['contract_there_expires']) if p['on_loan_from_club_id'] else dt(p['contract_expires'])
        cy = ce.year if ce and ce.year >= 2026 else 2026 + (r.random() < .55) + (r.random() < .3)
        j = dt(p['joined']); book = 0
        if j and (j - dob).days / 365.25 > 17.5:
            at = [x for d, x in sorted(hist[pid]) if d <= (j + datetime.timedelta(days=60)).isoformat()]
            fee = (at[-1] if at else 0) * .87 * .85
            total = max(1, min(5, cy - j.year)); left = max(0, cy - 2025)
            book = fee * min(1, left / total) if fee > 150000 else 0
        loan = -1
        if p['on_loan_from_club_id']:
            loan = cid_index.get(str(p['on_loan_from_club_id']).split('.')[0], -1)
        try: h = int(float(p['height'] or 0))
        except ValueError: h = 0
        rows.append([clean(p['player_name'], p), nat(p['citizenship']), int(dob.strftime('%Y%m%d')), pos, {'left': 1, 'both': 2}.get(p['foot'], 0),
            h, ci, cy, round(ab * 10), round(pot * 10), round(book / 1000), loan, min(20, 1 + round(inj[pid] / 45)), j.year if j else 2024])
    rows.sort(key=lambda x: -x[8]); players += rows[:33 if clubs[ci][2] < 5 else 26]
coaches_free = ['Sean Dyche|block|80','Ange Postecoglou|possession|84','Gareth Southgate|block|82','Steve Cooper|counter|74','Russell Martin|possession|70',
 'Michael Carrick|possession|73','Xavi Hernández|possession|86','Edin Terzić|press|82','Roger Schmidt|press|80','Ralph Hasenhüttl|press|78',
 'Tony Mowbray|possession|62','Mark Warburton|possession|60','Michael Duff|direct|58','Rob Page|counter|60',
 'Gary O\'Neil|counter|77','Carlos Carvalhal|possession|71','Slaviša Jokanović|possession|68','Chris Wilder|direct|72','Steve Evans|direct|55','Paul Simpson|block|52',
 'Neil Critchley|possession|60','Leam Richardson|block|57','Des Buckingham|possession|59','Karel Geraerts|press|70','Kasper Hjulmand|possession|79','Gary Monk|possession|60',
 'Mark Bonner|press|54','Dean Holden|possession|55','Ian Evatt|possession|61','Michael Beale|possession|64','Steven Gerrard|press|74','Frank de Boer|possession|68',
 'Phil Neville|possession|62','Shaun Maloney|possession|58','Paul Hurst|direct|50','Mike Williamson|possession|56','Duncan Ferguson|direct|54',
 'Nigel Pearson|direct|64','Lee Johnson|press|59','Neil Warnock|direct|58','Tim Sherwood|press|56','Marco Rose|press|82','Bo Svensson|press|76']
free = [c.split('|') for c in coaches_free if not c.endswith('|0')]
db = dict(nat=nats, leagues=leagues, clubs=clubs, players=players, coaches=[[a, b, int(c)] for a, b, c in free])
with open(OUT, 'w', encoding='utf8') as f:
    f.write('// Generated by tools/build_db.py. Do not edit by hand.\nconst DB=' + json.dumps(db, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(leagues), 'leagues', len(clubs), 'clubs', len(players), 'players', os.path.getsize(OUT) // 1024, 'KB')
for li, l in enumerate(leagues):
    cs = [i for i, c in enumerate(clubs) if c[2] == li]
    xi = []
    for c in cs:
        a = sorted((p[8] / 10 for p in players if p[6] == c), reverse=True)[:14]; xi.append((round(statistics.mean(a), 1), clubs[c][1], sum(p[6] == c for p in players)))
    xi.sort(reverse=True); print(l[0], len(cs), xi[:3], xi[len(xi)//2], xi[-2:])

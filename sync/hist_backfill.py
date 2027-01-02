#!/usr/bin/env python3
"""hist_backfill.py <carpeta> — carga de una sola vez de meses cerrados antiguos en juego/meses/hist.json (01/01/2027, Christopher:
«los meses de inicio de campaña: setiembre, octubre, noviembre»). No toca meses que se calculan solos (el mes pasado vigente).
Entradas en <carpeta>:
  gen.json   {AAAA-MM:{nombre Genesys:[llamadas por día, días, % time out, llamadas, % fuera de cola, horas conectado]}}  (API de Genesys, voz)
  crm2.json  get_values V '🔰CRM'!H1:S60000  → matrículas por fecha de pago, preinscritos por fecha APEC, por usuario de preinscripción
  h_sep.json, h_oct.json  get_values I '🗓️H (Sep)' y '🗓️H (Oct)' A1:V320  → tardanzas y turnos (formato viejo: estado · asesor por día, sin hora)
  cal.json   Propuesta-de-Valor/data.json (evaluaciones de Calidad con fecha)
Lo que no existe para esos meses (seguimiento con fecha, programados, leads nuevos, chats) queda sin dato."""
import json, os, re, sys, statistics, unicodedata, datetime as dt
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); D = sys.argv[1]; MESES = ['2026-09', '2026-10']; CRMX = ['2026-09', '2026-10', '2026-11']
nn = lambda t: set(re.sub('[^a-z ]', '', unicodedata.normalize('NFD', str(t or '').lower()).encode('ascii', 'ignore').decode()).split())
IDX = json.load(open(R + '/fichas/index.json', encoding='utf-8'))['asesores']; DIV = ('daniel-matta', 'jose-augusto', 'karla-ash', 'maruzzella')
IX = [(a['s'], nn(a['n'])) for a in IDX if not a['s'].startswith(DIV)]; _S = {}
def slug(n):
    if n not in _S:
        t = nn(n); b = max(IX, key=lambda x: len(t & x[1])); _S[n] = b[0] if len(t & b[1]) >= min(3, len(b[1])) else None
    return _S[n]
rd = lambda f: json.load(open(os.path.join(D, f), encoding='utf-8'))
pdf = lambda x: (lambda z: dt.date(int(z[3]), int(z[2]), int(z[1])) if z else None)(re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(x)))
HP = R + '/juego/meses/hist.json'; H = json.load(open(HP, encoding='utf-8'))
O = {m: H['m'].get(m) or {'corte': 'Cierre recuperado el 01/01/2027', 'a': {}, 'as': {}, 'mp': {}} for m in CRMX}
# Genesys
for m, G in rd('gen.json').items():
    if m not in MESES: continue
    for n, v in G.items():
        s = slug(n)
        if not s: continue
        a = O[m]['a'].setdefault(s, {})
        if v[0] is not None: a['Llamadas por día'] = [v[0], v[1]]
        if v[2] is not None: a['Time out'] = [v[2], v[3]]
        if v[4] is not None: a['Fuera de cola'] = [v[4], v[5]]
# CRM
V = rd('crm2.json')['values']; hc = V[0]; ip, iu = hc.index('Fecha registro resultado creación APEC'), hc.index('Usuario de Preinscripción')
MAT, PRE, TT, COH = {}, {}, {}, {}   # COH: preinscritos del mes que ya pagaron (02/01/2027)
for h in V[1:]:
    h = h + [''] * (iu + 1 - len(h)); s = slug(h[iu]) if h[iu] else None
    if not s: continue
    pg, pr = pdf(h[0]), pdf(h[ip])
    if pg: k = pg.strftime('%Y-%m'); MAT.setdefault(k, {}); MAT[k][s] = MAT[k].get(s, 0) + 1
    if pr: k = pr.strftime('%Y-%m'); PRE.setdefault(k, {}); PRE[k][s] = PRE[k].get(s, 0) + 1; COH.setdefault(k, {}); COH[k][s] = COH[k].get(s, 0) + bool(pg)
    if pg and pr: TT.setdefault(pg.strftime('%Y-%m'), {}).setdefault(s, []).append(max(0, (pg - pr).days))
for m in CRMX:
    y, mm = int(m[:4]), int(m[5:]); nd = (dt.date(y + (mm == 12), mm % 12 + 1, 1) - dt.date(y, mm, 1)).days
    for s, _ in IX:
        mt, pr = MAT.get(m, {}).get(s, 0), PRE.get(m, {}).get(s, 0)
        if not mt and not pr: continue
        a = O[m]['a'].setdefault(s, {}); co = COH.get(m, {}).get(s, 0); O[m]['mp'][s] = [mt, pr, co]
        a['Preinscritos diarios'] = [round(pr / nd, 1), pr]
        if pr: a['Conversión de Pre a Mat'] = [round(100 * co / pr, 1), pr]
        t = TT.get(m, {}).get(s)
        if t: a['Time to market'] = [float(statistics.median(t)), len(t)]
# Horarios viejos: estado · asesor por día
OKE = ('puntual', 'tardanza', 'permiso', 'permiso justificado')
for m in MESES: O[m]['as'] = {}   # se recalcula entero: el script se puede correr más de una vez
for f in ('h_sep.json', 'h_oct.json'):
    if not os.path.exists(os.path.join(D, f)): continue
    W = rd(f)['values']; fechas = {}
    for r in W:
        if r and str(r[0]).strip() == 'Fecha':
            fechas = {c: re.match(r'(\d{1,2})/(\d{1,2})', str(x)) for c, x in enumerate(r) if c and re.match(r'\d{1,2}/\d{1,2}', str(x))}; continue
        for c, z in fechas.items():
            if c + 1 >= len(r): continue
            e, n = str(r[c]).strip().lower(), str(r[c + 1]).strip(); m = '2026-%02d' % int(z[2])
            if m not in MESES or e not in OKE or len(n) < 6: continue
            s = slug(n)
            if not s: continue
            t = O[m]['as'].setdefault(s, [0, 0, 0]); t[2] += 1; t[0] += e == 'tardanza'
# Calidad
ET = ['Ganar', 'Identificar', 'Solucionar', 'Cerrar']; NT = ['Ganar confianza', 'Identificar necesidades', 'Solucionar problemas', 'Cerrar']; C = {}
if os.path.exists(os.path.join(D, 'cal.json')):
    for e in rd('cal.json')['evaluacion']:
        z = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(e.get('Fecha', ''))); s = slug(e.get('ASESOR')); m = z and '%s-%02d' % (z[3], int(z[2]))
        if m not in MESES or not s: continue
        for i, k in enumerate(ET):
            q = next((e[c] for c in e if c.startswith(k) and c.rstrip().endswith('%)')), ''); q = re.sub(r'[^\d,.]', '', str(q)).replace(',', '.')
            if q: C.setdefault((m, s, i), []).append(float(q))
    for (m, s, i), v in C.items(): O[m]['a'].setdefault(s, {})[NT[i]] = [round(sum(v) / len(v), 1), len(v)]
# Llamadas a leads nuevos: historial del Tablero (histg.txt = db_list as_file). Setiembre tiene historial desde el 13/09.
if os.path.exists(os.path.join(D, 'histg.txt')):
    LR = {}
    for l in open(os.path.join(D, 'histg.txt'), encoding='utf-8'):
        i = l.find('{"id"')
        if i < 0: i = l.find('{')
        if i < 0: continue
        try: x = json.loads(l[i:])
        except Exception: continue
        if 'id' not in x: continue
        m = x['id'][:7]
        if m not in MESES: continue
        for n, y in (x.get('data') or {}).get('a', {}).items():
            s = slug(n)
            if s: q = LR.setdefault((m, s), [0, 0]); q[0] += int(y.get('man') or 0); q[1] += int(y.get('fr') or 0)
    for (m, s), (man, fr) in LR.items():
        if man >= 30 and s in O[m]['a']: O[m]['a'][s]['Leads recientes'] = [round(100 * fr / man, 1), man]
# Chats que preinscribe: chats.json = {AAAA-MM:{slug:[chats únicos, preinscritos]}} (reporte de Chattigo del mes cruzado con el CRM)
if os.path.exists(os.path.join(D, 'chats.json')):
    for m, X in rd('chats.json').items():
        for s, v in X.items():
            if m in MESES and s in O[m]['a'] and v[0]: O[m]['a'][s]['Chats que preinscribe'] = [round(100 * v[1] / v[0], 1), v[0]]
# 01/01/2027 (Christopher): Jean no gestionó en setiembre; no se cuenta ese mes
for k in ('a', 'as', 'mp'): O['2026-09'][k].pop('jean-carlos-espinoza', None)
for m in CRMX:
    if O[m]['a']: H['m'][m] = O[m]
H['meses'] = sorted(H['m'], reverse=True)
json.dump(H, open(HP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for m in CRMX:
    o = H['m'][m]; print(m, len(o['a']), 'asesores · turnos', len(o['as']), '· mat', sum(v[0] for v in o['mp'].values()), 'pre', sum(v[1] for v in o['mp'].values()), '· tardanzas', sum(v[0] for v in o['as'].values()), '· con calidad', sum('Cerrar' in a for a in o['a'].values()))

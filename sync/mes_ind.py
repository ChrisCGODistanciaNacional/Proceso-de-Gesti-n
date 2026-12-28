#!/usr/bin/env python3
"""Indicadores del MES por asesor (27/12/2026 18:52, Christopher: «aplica la ventana del mes en curso… y el mes pasado como referencia»).
Ventana: del día 1 al último día cerrado (hoy no entra). Todos los casos, no una muestra. Si hoy es día 1 no hay días cerrados: manda el mes pasado.
Uso: python3 sync/mes_ind.py [--gen gen.json] [--histg histg.txt] [--seg seg.json]   (cada entrada es opcional: lo que no llega se conserva)
  gen   = get_values Base Manual '📞 GEN MES'!A2:O1303 (Genesys por día: este mes A:G, mes pasado I:O; la llena el bloque GM de Genesys)
  histg = db_list del Tablero, colección «histg», as_file (manuales programadas y a leads nuevos por día)
  seg   = get_values Base Manual '📅SEG'!A2:F20000 (última tipificación positiva de cada cliente y su fecha de seguimiento)
Lee además juego/predia.json, juego/asistencia.json y las evaluaciones de Calidad (Propuesta-de-Valor/data.json).
Guarda lo crudo en juego/meses/AAAA-MM.json (d[DD].g = [conectado s, en cola s, llamadas, robot, time out] · d[DD].h = [manuales, programadas o útiles, a leads nuevos]) y
escribe juego/mes.json = {mes, ant, hasta, dias, lec, cob, a:{slug:{indicador:[valor, casos, valor mes pasado, casos mes pasado]}}} y sim/genesys_dia.json (Simulador)."""
import datetime as dt, json, os, re, sys, unicodedata, urllib.request
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); DIV = ('daniel-matta', 'jose-augusto', 'karla-ash', 'maruzzella')
arg = lambda k: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else None
def vals(p):
    J = json.load(open(p, encoding='utf-8')); J = J.get('content', J) if isinstance(J, dict) else J
    return J.get('values', []) if isinstance(J, dict) else J
nn = lambda t: set(re.sub('[^a-z ]', '', unicodedata.normalize('NFD', str(t or '').lower()).encode('ascii', 'ignore').decode()).split())
def rd(p, d):
    try: return json.load(open(os.path.join(R, p), encoding='utf-8'))
    except Exception: return d
def wr(p, x): json.dump(x, open(os.path.join(R, p), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
IDX = json.load(open(os.path.join(R, 'fichas/index.json'), encoding='utf-8'))['asesores']; IX = [(a['s'], nn(a['n'])) for a in IDX]; _S = {}
def slug(n):
    if n not in _S:
        t = nn(n); b = max(IX, key=lambda x: len(t & x[1])); _S[n] = b[0] if len(t & b[1]) >= min(3, len(b[1])) else None
    return _S[n]
hoy = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=5)).date(); mk = hoy.strftime('%Y-%m'); ma = (hoy.replace(day=1) - dt.timedelta(days=1)).strftime('%Y-%m')
os.makedirs(R + '/juego/meses', exist_ok=True); M = {m: rd('juego/meses/%s.json' % m, {'mes': m, 'a': {}}) for m in (mk, ma)}; lec = {m: M[m].setdefault('lec', {}) for m in M}
dia = lambda m, s, d: M[m]['a'].setdefault(s, {'d': {}, 'fin': []}).setdefault('d', {}).setdefault(d, {})
# 1) Genesys
if arg('--gen'):
    V = vals(arg('--gen')); up = str(V[0][0]).replace('Lectura ', '') if V and V[0] else ''; N = {mk: 0, ma: 0}
    for r in V[1:]:
        r = r + [''] * (15 - len(r))
        for o in (0, 8):
            f = str(r[o]).strip()
            if not re.match(r'^\d{8}$', f): continue
            m = f[:4] + '-' + f[4:6]; s = slug(r[o + 1])
            if m in M and s: dia(m, s, f[6:])['g'] = [int(float(x or 0)) for x in r[o + 2:o + 7]]; N[m] += 1
    if N[mk] + N[ma] < 100: sys.exit('GEN MES con pocas filas: no se cambia nada')
    for m in N:
        if N[m]: lec[m]['gen'] = up
    print('genesys', up, N)
# 2) historial del Tablero
if arg('--histg'):
    n = 0
    for l in open(arg('--histg'), encoding='utf-8'):
        if not l.strip().startswith('{'): continue
        x = json.loads(l); m = x['id'][:7]
        if m not in M: continue
        for a, y in x['data'].get('a', {}).items():
            s = slug(a)
            if not s: continue
            D_ = dia(m, s, x['id'][8:]); v_ = [int(y.get('man') or 0), int(y.get('efMan') or 0), int(y.get('fr') or 0)]; n += 1
            if M[m].get('progGen') and D_.get('h'): v_[1] = D_['h'][1]   # nov 2026: las programadas se recontaron en Genesys con la regla vigente (sin postergados); el historial las guardó con la regla vieja
            D_['h'] = v_
        lec[m]['tab'] = max(lec[m].get('tab', ''), x['id'])
    print('historial', n)
# 3) seguimiento con fecha (cliente cuya última tipificación positiva es del mes)
if arg('--seg'):
    C = {}
    for r in vals(arg('--seg')):
        if len(r) < 6: continue
        z = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(r[4])); s = slug(r[2])
        if not z or not s or '%s-%02d' % (z[3], int(z[2])) != mk: continue
        c = C.setdefault(s, [0, 0]); c[0] += 1; c[1] += r[5] not in ('Mismo día', 'Sin fecha')
    if len(C) >= 5:
        for s, c in C.items(): M[mk]['a'].setdefault(s, {'d': {}, 'fin': []})['seg'] = c
        lec[mk]['seg'] = hoy.isoformat()
    print('seguimiento', len(C), sum(c[0] for c in C.values()))
# 4) lo que ya vive en el repo
PRE = rd('juego/predia.json', {'a': {}}); ASI = rd('juego/asistencia.json', {'a': {}})
try:
    p = arg('--cal') or os.path.join(os.path.dirname(R), 'Propuesta-de-Valor', 'data.json')
    EV = json.load(open(p, encoding='utf-8')) if os.path.exists(p) else json.load(urllib.request.urlopen('https://raw.githubusercontent.com/ChrisCGODistanciaNacional/Propuesta-de-Valor/main/data.json', timeout=60))
    EV = EV['evaluacion']
except Exception as e: EV = None; print('calidad: no se leyó', str(e)[:80])
ET = [('Ganar confianza', 'Ganar'), ('Identificar necesidades', 'Identificar'), ('Solucionar problemas', 'Solucionar'), ('Cerrar', 'Cerrar')]
if EV:
    for m in M: [x.pop('cal', None) for x in M[m]['a'].values()]
    for e in EV:
        z = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(e.get('Fecha', ''))); s = slug(e.get('ASESOR'))
        m = z and '%s-%02d' % (z[3], int(z[2]))
        if m not in M or not s: continue
        v = []
        for n, k in ET:
            q = next((e[c] for c in e if c.startswith(k) and c.rstrip().endswith('%)')), ''); q = re.sub(r'[^\d,.]', '', str(q)).replace(',', '.'); v.append(float(q) if q else None)
        M[m]['a'].setdefault(s, {'d': {}, 'fin': []}).setdefault('cal', []).append(v)
        lec[m]['cal'] = max(lec[m].get('cal', ''), m + '-%02d' % int(z[1]))
# ---- cálculo
def ultimo(m):   # último día cerrado con operación
    ds = [m + '-' + d for x in M[m]['a'].values() for d, y in x['d'].items() if (y.get('g') or [0, 0, 0])[2] >= 20]
    ds = [d for d in ds if d < hoy.isoformat()]; return max(ds) if ds else None
def calc(m, s):
    x = M[m]['a'].get(s); O = {}
    if not x: return O
    D = {d: y for d, y in x['d'].items() if m + '-' + d < hoy.isoformat()}; G = [(d, y['g']) for d, y in D.items() if y.get('g')]
    asi = {z['f'][8:] for z in ASI['a'].get(s, []) if z['f'][:7] == m and re.match('puntual|tardanza', z.get('e', ''), re.I)}
    n = sum(g[2] for _, g in G); co = sum(g[0] for _, g in G); r1 = lambda v: round(v, 1)
    dt_ = [d for d, g in G if g[2] >= 20 or d in asi]
    if dt_: O['Llamadas por día'] = [round(sum(g[2] for d, g in G if d in dt_) / len(dt_)), len(dt_)]
    if n: O['Time out'] = [r1(100 * sum(g[4] for _, g in G) / n), n]
    if co: O['Fuera de cola'] = [r1(100 * (co - sum(g[1] for _, g in G)) / co), round(co / 3600)]
    H = [y['h'] for y in D.values() if y.get('h')]; man = sum(h[0] for h in H)
    if man >= 30: O['Programa'] = [r1(100 * sum(h[1] for h in H) / man), man]; O['Leads recientes'] = [r1(100 * sum(h[2] for h in H) / man), man]
    P = PRE['a'].get(s) or {}; fin = hoy if m == mk else hoy.replace(day=1); nd = (fin - dt.date.fromisoformat(m + '-01')).days
    if P and nd > 0: c = sum(v for f, v in P.items() if f[:7] == m and f < fin.isoformat()); O['Preinscritos diarios'] = [r1(c / nd), c]
    for i, (e, _) in enumerate(ET):
        v = [q[i] for q in x.get('cal', []) if q[i] is not None]
        if v: O[e] = [r1(sum(v) / len(v)), len(v)]
    if x.get('seg') and x['seg'][0]: O['Agenda con fecha'] = [r1(100 * x['seg'][1] / x['seg'][0]), x['seg'][0]]
    if m != mk:   # del cierre del mes pasado
        F = {f[0]: f for f in x.get('fin', [])}; q = lambda t: float(re.sub(r'[^\d,.]', '', t).replace(',', '.')) if re.search(r'\d', t or '') else None
        if 'Time to market' in F and q(F['Time to market'][1]) is not None: O['Time to market'] = [q(F['Time to market'][1]), int((re.search(r'\d+', F['Time to market'][2]) or [0])[0])]
        if 'MATPRE' in F:
            a, b = F['MATPRE'][1].split('/')
            if a and int(b): O['Conversión de Pre a Mat'] = [r1(100 * int(a) / int(b)), int(b)]
        if x.get('cht') and x['cht'][0]: O['Chats que preinscribe'] = [r1(100 * x['cht'][1] / x['cht'][0]), x['cht'][0]]
        elif M[m].get('chtRegla') and 'Chat → preinscrito' in F: O['Chats que preinscribe'] = [q(F['Chat → preinscrito'][1]), int((re.search(r'\d+', F['Chat → preinscrito'][2]) or [0])[0])]
    return O
M[mk]['chtRegla'] = 1   # desde diciembre 2026 la conversión de chats ya se guarda con la regla vigente
A = {}
for s, _ in IX:
    if s.startswith(DIV): continue
    c, p = calc(mk, s), calc(ma, s); A[s] = {k: (c.get(k) or [None, 0]) + (p.get(k) or [None, 0]) for k in dict.fromkeys(list(c) + list(p))}
hs = ultimo(mk); D = [(x['d'], s) for s, x in M[mk]['a'].items() if s in A]
gm = sum(y['g'][2] - y['g'][3] for d, _ in D for k, y in d.items() if y.get('g') and mk + '-' + k < hoy.isoformat()); hm = sum(y['h'][0] for d, _ in D for k, y in d.items() if y.get('h') and mk + '-' + k < hoy.isoformat())
cob = {'gen': 100 if (lec[mk].get('gen') or '')[:10] > (hs or '') else None, 'man': min(100, round(100 * hm / gm)) if gm else None, 'manN': [hm, gm]}
wr('juego/mes.json', {'mes': mk, 'ant': ma, 'hasta': hs, 'dias': len({k for d, _ in D for k, y in d.items() if (y.get('g') or [0, 0, 0])[2] >= 20 and mk + '-' + k < hoy.isoformat()}), 'lec': lec[mk], 'cob': cob, 'a': A})
for m in M: wr('juego/meses/%s.json' % m, M[m])
# ---- Simulador: mismo formato de siempre
NM = {a['s']: a['n'] for a in IDX}; g = {'mes': mk, 'upd': (lec[mk].get('gen') or '')[8:10] + '/' + (lec[mk].get('gen') or '')[5:7] + ' ' + (lec[mk].get('gen') or '')[11:16], 'fuente': 'Genesys (API) · 📞 GEN MES', 'd': {}, 'fc': {}, 'to': {}}
for s, x in M[mk]['a'].items():
    for d, y in x['d'].items():
        if not y.get('g') or mk + '-' + d >= (lec[mk].get('gen') or '')[:10]: continue   # solo días cerrados: hoy lo pone la ficha
        co, cq, n, r, to = y['g']
        if n: g['d'].setdefault(d, []).append([NM.get(s, s), r, n])
        if co: g['fc'].setdefault(d, []).append([NM.get(s, s), round(100 * (co - cq) / co)])
        if n: g['to'].setdefault(d, []).append([NM.get(s, s), to])
if g['d']: wr('sim/genesys_dia.json', {k: (dict(sorted(v.items())) if isinstance(v, dict) else v) for k, v in g.items()})
print('mes.json', mk, 'hasta', hs, '·', len(A), 'asesores · cobertura', cob)

#!/usr/bin/env python3
"""Indicadores del MES por asesor (27/12/2026 18:52, Christopher: «aplica la ventana del mes en curso… y el mes pasado como referencia»).
Ventana: del día 1 al último día cerrado (hoy no entra). Todos los casos, no una muestra. Si hoy es día 1 no hay días cerrados: manda el mes pasado.
Uso: python3 sync/mes_ind.py [--gen gen.json] [--histg histg.txt] [--seg seg.json]   (cada entrada es opcional: lo que no llega se conserva)
  gen   = get_values Base Manual '📞 GEN MES'!A2:O1303 (Genesys por día: este mes A:G, mes pasado I:O; la llena el bloque GM de Genesys)
  histg = db_list del Tablero, colección «histg», as_file (manuales programadas y a leads nuevos por día)
  seg   = get_values Base Manual '📅SEG'!A2:F20000 (última tipificación positiva de cada cliente y su fecha de seguimiento)
Lee además juego/predia.json, juego/asistencia.json y las evaluaciones de Calidad (Propuesta-de-Valor/data.json).
Guarda lo crudo en juego/meses/AAAA-MM.json (d[DD].g = [conectado s, en cola s, llamadas, robot, time out] · d[DD].h = [manuales, programadas o útiles, a leads nuevos]) y
escribe juego/mes.json = {mes, ant, hasta, dias, lec, cob, a:{slug:{indicador:[valor, casos, valor mes pasado, casos mes pasado]}}} y sim/genesys_dia.json (Simulador).
28/12/2026 (Christopher): ventana SEMANA (lunes a domingo) en mes.json › s = {ini, fin, hasta, sem, dias, cerrada, antIni, antFin, antSem, a:{igual que arriba, contra la semana pasada COMPLETA}, t:{slug:[[mat, pos, ing, pre] de la semana, los de la pasada]}}.
Solo días cerrados. El lunes la semana nueva aún no tiene días cerrados: se muestra la semana que acaba de cerrar contra la anterior. Lo que no se puede recalcular después
(matrículas y postulantes de la ficha, seguimiento con fecha) queda guardado por semana en juego/meses/semanas.json. 
Time to market y Chats que preinscribe por semana (28/12, Christopher 10:42): --crm1 V '🔰CRM'!A1:A60000 · --crm2 V '🔰CRM'!H1:S60000 · --cht V '🔰CHATTIGO'!A1:AG8000 (trae unos 10 días; cada semana queda guardada). Sembrar desde git: python3 sync/mes_ind.py --sembrar <commit> …"""
import datetime as dt, glob, html, json, os, re, subprocess, sys, unicodedata, urllib.request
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
SEGS = {}   # semana (lunes) → slug → [clientes, con fecha]
lunes = lambda d: d - dt.timedelta(days=d.weekday())
# 3) seguimiento con fecha (cliente cuya última tipificación positiva es del mes)
if arg('--seg'):
    C = {}
    for r in vals(arg('--seg')):
        if len(r) < 6: continue
        z = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(r[4])); s = slug(r[2])
        if z and s:
            w = SEGS.setdefault(lunes(dt.date(int(z[3]), int(z[2]), int(z[1]))).isoformat(), {}).setdefault(s, [0, 0])
            if dt.date(int(z[3]), int(z[2]), int(z[1])) < hoy: w[0] += 1; w[1] += r[5] not in ('Mismo día', 'Sin fecha')
        if not z or not s or '%s-%02d' % (z[3], int(z[2])) != mk: continue
        c = C.setdefault(s, [0, 0]); c[0] += 1; c[1] += r[5] not in ('Mismo día', 'Sin fecha')
    if len(C) >= 5:
        for s, c in C.items(): M[mk]['a'].setdefault(s, {'d': {}, 'fin': []})['seg'] = c
        lec[mk]['seg'] = hoy.isoformat()
    print('seguimiento', len(C), sum(c[0] for c in C.values()))
# 4) lo que ya vive en el repo
PRE = rd('juego/predia.json', {'a': {}}); ASI = rd('juego/asistencia.json', {'a': {}})
# 28/12/2026 (Christopher 10:54): la asistencia del mes queda archivada (as = {DD: [turno, estado, hora]}) y de ahí sale «Tardanzas» = Tardanza + Permiso y Permiso Justificado
# de quien entró tarde (recibió base igual). No cuenta el permiso de quien se conectó dentro de la tolerancia (08:07 / 11:07). Noviembre no tiene horas: cuentan todos sus permisos.
for m in M:
    if ASI.get('mes') == m:
        for s, L in ASI['a'].items():
            if any(x == s for x, _ in IX): M[m]['a'].setdefault(s, {'d': {}, 'fin': []})['as'] = {z['f'][8:]: [z.get('t'), z.get('e', ''), z.get('h', '')] for z in L}
def tardes(s, ok):   # [tardanzas, permisos con ingreso tarde, turnos asistidos] de las fechas que cumplen ok
    t = p = n = 0; ms = {}
    for m in M: ms[m] = M[m]
    for m, X in ms.items():
        for d, (tu, e, h) in X['a'].get(s, {}).get('as', {}).items():
            f = m + '-' + d; e = e.strip().lower()
            if f >= hoy.isoformat() or not ok(f) or e not in ('puntual', 'tardanza', 'permiso', 'permiso justificado'): continue
            n += 1
            if e == 'tardanza': t += 1
            elif e.startswith('permiso'):
                z = re.match(r'(\d{1,2}):(\d{2})', h or ''); p += not (z and '%02d:%s' % (int(z[1]), z[2]) <= ('08:07' if tu == 'M' else '11:07'))
    return [t, p, n] if n else None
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
        _c = (M[m].get('crm') or {}).get('a', {}).get(s)
        if _c and len(_c) > 2 and _c[1]: O['Conversión de Pre a Mat'] = [r1(100 * _c[2] / _c[1]), _c[1]]   # 02/01/2027 (Christopher 07:45): de los preinscritos del mes, cuántos ya pagaron matrícula; los pagos de preinscritos de otros meses no entran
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
# ---- ventana SEMANA (28/12/2026)
SP = 'juego/meses/semanas.json'; WS = rd(SP, {}); hj = lunes(hoy)
# 31/12/2026 (Christopher 10:32): matrículas del mes por usuario de preinscripción y fecha de pago, CON hoy → mes.json › mat; la carrera del gremio usa matrículas ÷ meta. Sin lectura del CRM se conserva la anterior.
MATM = rd('juego/mes.json', {}).get('mat') or {}
def ficha_sem(t):   # «Tú vs tu semana pasada» de la ficha: semana y [mat, pos, ing, pre]
    z = re.search(r'sem\. (\d+) \((?:lun)[^)]*\) vs sem\. (\d+)', t)
    if not z: return None
    v = {}
    for b in re.split(r'<div class="v3tvt[ "]', t)[1:]:
        n = re.search(r'v3tvh"><b>([^<]*)', b); q = re.search(r'Esta semana</b></span>.*?<b>(\d+)</b></div>', b[:1500], re.S)
        if n and q: v[n[1].strip().lower()] = int(q[1])
    x = re.search(r'También: (.*?)</small></div>', t, re.S)
    for n, q in re.findall(r'(Ingresantes|Matr[íi]culas) \d+ → (\d+)', html.unescape(re.sub(r'<[^>]+>', '', x[1]))) if x else []: v[n.lower().replace('í', 'i')] = int(q)
    return (int(z[1]), [v.get(k, 0) for k in ('matriculas', 'postulantes', 'ingresantes', 'preinscritos')]) if 'postulantes' in v else None
def guarda_fichas(leer, ref):   # ref = fecha del corte
    n = 0
    for s, _ in IX:
        r = ficha_sem(leer('fichas/%s.html' % s))
        if not r: continue
        l = next((lunes(ref) - dt.timedelta(days=7 * k) for k in (0, 1) if (lunes(ref) - dt.timedelta(days=7 * k)).isocalendar()[1] == r[0]), None)
        if l: WS.setdefault(l.isoformat(), {}).setdefault('f', {})[s] = r[1]; n += 1
    return n
if arg('--sembrar'):
    for c in arg('--sembrar').split(','):
        gt = lambda *a: subprocess.run(['git', '-C', R, *a], capture_output=True, text=True).stdout
        print('sembrado', c, guarda_fichas(lambda p: gt('show', c + ':' + p), dt.date.fromisoformat(gt('log', '-1', '--format=%cs', c).strip())))
_cf = re.search(r'(\d{2})/(\d{2})', str(rd('fichas/index.json', {}).get('corte', '')))
if _cf:
    _d = dt.date(hoy.year, int(_cf[2]), int(_cf[1])); _d = _d if _d <= hoy else _d.replace(year=hoy.year - 1)
    guarda_fichas(lambda p: open(os.path.join(R, p), encoding='utf-8').read() if os.path.exists(os.path.join(R, p)) else '', _d)
for l, x in SEGS.items():   # el CRM solo guarda la última tipificación: cada semana se congela al cerrar (se refresca hasta el lunes siguiente)
    if l > hj.isoformat() or l < (hj - dt.timedelta(days=21)).isoformat(): continue
    if hoy <= dt.date.fromisoformat(l) + dt.timedelta(days=7) or 'g' not in WS.get(l, {}): 
        _p = WS.setdefault(l, {}).get('g', {}) if l < hj.isoformat() else {}   # el lunes, al tipificar de nuevo a un cliente, sale de la semana pasada: se conserva la lectura con más clientes
        WS[l]['g'] = dict(_p, **{s: c for s, c in x.items() if c[0] and c[0] >= _p.get(s, [0])[0]})
# Time to market (mediana de días de preinscribir a pagar, por semana de pago) y Chats que preinscribe (clientes de chat de la semana que el mismo asesor preinscribió esa semana)
if arg('--crm1') and arg('--crm2'):
    pdf = lambda x: (lambda z: dt.date(int(z[3]), int(z[2]), int(z[1])) if z else None)(re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(x))); N_ = lambda q: ' '.join(unicodedata.normalize('NFD', str(q or '')).encode('ascii', 'ignore').decode().upper().split())
    C1, C2 = vals(arg('--crm1')), vals(arg('--crm2')); hc = C2[0] if C2 else []; CRM = {}; TM = {}
    ok_ = len(C1) == len(C2) > 5000 and 'Fecha registro resultado creación APEC' in hc and 'Usuario de Preinscripción' in hc and hc[0] == 'Fecha de pago matricula'
    if not ok_: print('CRM: lectura incompleta, Time to market y Chats a Pre se conservan', len(C1), len(C2))
    else:
        ip, iu = hc.index('Fecha registro resultado creación APEC'), hc.index('Usuario de Preinscripción')
        MT_ = {}; EM_ = {mk: {}, ma: {}}; SK_ = {}; KC_ = {}; ipo, iin = hc.index('Fecha de postulación'), hc.index('Fecha ingresante')
        # 31/12 11:52 (Christopher): todo lo de ventas de la ficha sale del CRM por usuario de preinscripción (oficial). EM_ = preinscritos del mes y hasta dónde llegaron · SK_ = [mat, pos, ing, pre] por semana
        for a, h in zip(C1[1:], C2[1:]):
            h = h + [''] * (iu + 1 - len(h)); f9 = re.sub(r'\D', '', a[0] if a else '')[-9:]; e = (pdf(h[ip]), slug(h[iu]) if h[iu] else None); m = pdf(h[0])
            if f9 and (f9 not in CRM or (not CRM[f9][0] and e[0])): CRM[f9] = e
            if e[1]:
                _f4 = (m, pdf(h[ipo]), pdf(h[iin]), e[0])
                for _j, _d in enumerate(_f4):
                    if _d and _d <= hoy: SK_.setdefault(lunes(_d).isoformat(), {}).setdefault(e[1], [0, 0, 0, 0])[_j] += 1
                if e[0] and m: _w = KC_.setdefault(lunes(e[0]).isoformat(), {}); _w[e[1]] = _w.get(e[1], 0) + 1   # preinscritos de esa semana que ya pagaron matrícula
                if e[0] and e[0].strftime('%Y-%m') in EM_:
                    _v = EM_[e[0].strftime('%Y-%m')].setdefault(e[1], [0, 0, 0, 0])
                    for _j, _d in enumerate((e[0], _f4[1], _f4[2], m)): _v[_j] += bool(_d)
            if m and e[1] and m.strftime('%Y-%m') == mk: MT_.setdefault(e[1], set()).add(f9 or len(CRM))
            if m and e[0] and e[1] and m < hoy: TM.setdefault(lunes(m).isoformat(), {}).setdefault(e[1], []).append(max(0, (m - e[0]).days))
        # 31/12 11:43 (Christopher): candado. Una lectura a medias o vieja del CRM no pisa la buena: se conserva la anterior y queda el motivo en mat.aviso (lo lee sync/salud_semana.py)
        _n = sum(len(q) for q in MT_.values()); _p = sum((MATM.get('a') or {}).values()) if MATM.get('mes') == mk else 0
        _uc = max((d for d in (pdf(h[hc.index('FECHA DE CREACIÓN')]) for h in C2[1:] if len(h) > 7) if d and d <= hoy), default=None) if 'FECHA DE CREACIÓN' in hc else hoy
        _mot = 'el CRM llegó con menos matrículas que antes (%d y eran %d)' % (_n, _p) if _n < _p * .9 - 1 else 'la base del CRM no tiene leads desde el %s' % (_uc.strftime('%d/%m') if _uc else 'inicio') if not _uc or (hoy - _uc).days > 1 else 'el CRM llegó sin matrículas del mes' if not _n and hoy.day > 3 else ''
        if _mot: MATM = dict(MATM, aviso=_mot); print('mat: se conserva la anterior ·', _mot)
        else: MATM = {'mes': mk, 'upd': (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=5)).strftime('%d/%m %H:%M'), 'a': {s: len(q) for s, q in sorted(MT_.items())}, 'e': dict(sorted(EM_[mk].items()))}
        if not _mot:
            for k in range(3):
                l = (hj - dt.timedelta(days=7 * k)).isoformat()
                if SK_.get(l) or not k: WS.setdefault(l, {})['k'] = {s: SK_.get(l, {}).get(s, [0, 0, 0, 0]) + [KC_.get(l, {}).get(s, 0)] for s, _ in IX if not s.startswith(DIV)}   # [mat, pos, ing, pre, pre de la semana ya matriculados]
            M[mk]['crm'] = {'upd': MATM['upd'], 'a': {s: [MATM['a'].get(s, 0), (EM_[mk].get(s) or [0])[0], (EM_[mk].get(s) or [0] * 4)[3]] for s, _ in IX if not s.startswith(DIV)}}   # [matrículas pagadas, preinscritos, preinscritos del mes ya matriculados]: con esto se cierra el mes
            _ult = (hoy.replace(day=1) - dt.timedelta(days=1)); _ma = {}
            if hoy.day <= 7 and ma >= '2026-12':   # los primeros 7 días se termina de cerrar el mes pasado (pagos registrados tarde)
                for h in C2[1:]:
                    h = h + [''] * (iu + 1 - len(h)); d_ = pdf(h[0]); s_ = slug(h[iu]) if h[iu] and d_ else None
                    if s_ and d_.strftime('%Y-%m') == ma: _ma[s_] = _ma.get(s_, 0) + 1
                if _ma: M[ma]['crm'] = {'upd': MATM['upd'], 'a': {s: [_ma.get(s, 0), (EM_[ma].get(s) or [0])[0], (EM_[ma].get(s) or [0] * 4)[3]] for s, _ in IX if not s.startswith(DIV)}}
        for k in range(3):
            l = (hj - dt.timedelta(days=7 * k)).isoformat(); WS.setdefault(l, {})['tm'] = {s: [(lambda q: (q[(len(q) - 1) // 2] + q[len(q) // 2]) / 2)(sorted(v)), len(v)] for s, v in TM.get(l, {}).items()}
        if arg('--cht'):
            NO_ = re.compile(r'^NO UT\b|CAMBIO (A|DE) MODALIDAD|ALUMNO ACTUAL|MATRICULAD|MATR\.?\s*OTRA UNI|REINCORPORA|REGISTRADO POR ERROR|TIRA\s*TEL|DO NOT CALL|ASIST\w*\s+(AL?\s+)?EVENTO|CIERRE DE PERIODO')
            SI_ = re.compile(r'^NO UT\b.*(MODALIDAD NO SATISFACE|DATOS INCORRECTOS|SELECCION PREVIA|SIN COBERTURA)'); K = {}
            for r in vals(arg('--cht'))[1:]:
                z = re.match(r'(\d{1,2})/(\d{1,2})$', str(r[5])) if len(r) > 17 else None
                if not z or r[8] not in ('HYO', 'MIR'): continue
                d = dt.date(hoy.year, int(z[2]), int(z[1])); d = d if d <= hoy else d.replace(year=hoy.year - 1); t = N_(r[17]); f9 = re.sub(r'\D', '', r[14])[-9:]; s = slug(r[0])
                if d >= hoy or not s or f9 not in CRM or (NO_.search(t) and not SI_.search(t)): continue
                q = K.setdefault(lunes(d).isoformat(), {}).setdefault(s, {}); q[f9] = min(d, q.get(f9, d))
            for l, x in K.items():
                f_ = dt.date.fromisoformat(l) + dt.timedelta(days=7); o = {s: [len(q), sum(1 for p, d in q.items() if CRM[p][0] and d <= CRM[p][0] < f_ and CRM[p][1] == s)] for s, q in x.items()}
                if l >= (hj - dt.timedelta(days=21)).isoformat() and sum(v[0] for v in o.values()) >= sum(v[0] for v in WS.get(l, {}).get('c', {}).values()): WS.setdefault(l, {})['c'] = o
for l in [l for l in WS if l < (hj - dt.timedelta(days=120)).isoformat()]: del WS[l]
wr(SP, WS)
def calc_sem(l, s):
    ds = [l + dt.timedelta(days=k) for k in range(7)]; ds = [d for d in ds if d < hoy]; O = {}
    if not ds: return O
    D = {}
    for d in ds:
        m = d.isoformat()[:7]; V_ = M[m] if m in M else rd('juego/meses/%s.json' % m, {'a': {}}); D[d.isoformat()] = V_['a'].get(s, {}).get('d', {}).get(d.isoformat()[8:], {})
    G = [(d, y['g']) for d, y in D.items() if y.get('g')]; asi = {z['f'] for z in ASI['a'].get(s, []) if re.match('puntual|tardanza', z.get('e', ''), re.I)}
    n = sum(g[2] for _, g in G); co = sum(g[0] for _, g in G); r1 = lambda v: round(v, 1); dt_ = [d for d, g in G if g[2] >= 20 or d in asi]
    if dt_: O['Llamadas por día'] = [round(sum(g[2] for d, g in G if d in dt_) / len(dt_)), len(dt_)]
    if n: O['Time out'] = [r1(100 * sum(g[4] for _, g in G) / n), n]
    if co: O['Fuera de cola'] = [r1(100 * (co - sum(g[1] for _, g in G)) / co), round(co / 3600)]
    H = [y['h'] for y in D.values() if y.get('h')]; man = sum(h[0] for h in H)
    if man >= 15: O['Programa'] = [r1(100 * sum(h[1] for h in H) / man), man]; O['Leads recientes'] = [r1(100 * sum(h[2] for h in H) / man), man]
    P = PRE['a'].get(s) or {}
    if P: c = sum(P.get(d.isoformat(), 0) for d in ds); O['Preinscritos diarios'] = [r1(c / len(ds)), c]
    E = []
    for e in EV or []:
        z = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(e.get('Fecha', '')))
        if z and '%s-%02d-%02d' % (z[3], int(z[2]), int(z[1])) in D and slug(e.get('ASESOR')) == s: E.append(e)
    for e_, k in ET:
        v = [re.sub(r'[^\d,.]', '', str(next((e[c] for c in e if c.startswith(k) and c.rstrip().endswith('%)')), ''))).replace(',', '.') for e in E]; v = [float(q) for q in v if q]
        if v: O[e_] = [r1(sum(v) / len(v)), len(v)]
    W = WS.get(l.isoformat(), {}); g = W.get('g', {}).get(s); f = W.get('k', {}).get(s) or W.get('f', {}).get(s)
    if g and g[0]: O['Agenda con fecha'] = [r1(100 * g[1] / g[0]), g[0]]
    c = W.get('c', {}).get(s); tm = W.get('tm', {}).get(s)
    if c and c[0]: O['Chats que preinscribe'] = [r1(100 * c[1] / c[0]), c[0]]
    if tm: O['Time to market'] = [r1(tm[0]), tm[1]]
    if f and len(f) > 4 and f[3]: O['Conversión de Pre a Mat'] = [r1(100 * f[4] / f[3]), f[3], f[4]]
    return O
sl_ = hj if hoy > hj else hj - dt.timedelta(days=7); sa_ = sl_ - dt.timedelta(days=7); SA = {}
for s in A:
    c, p = calc_sem(sl_, s), calc_sem(sa_, s); SA[s] = {k: (c.get(k) or [None, 0])[:2] + (p.get(k) or [None, 0])[:2] for k in dict.fromkeys(list(c) + list(p))}
_f = lambda l, s: WS.get(l.isoformat(), {}).get('k', {}).get(s) or WS.get(l.isoformat(), {}).get('f', {}).get(s); _i = dt.timedelta(days=6)
rgo = lambda l: (lambda f: l.isoformat() <= f <= (l + dt.timedelta(days=6)).isoformat())
SEM = {'ini': sl_.isoformat(), 'fin': (sl_ + _i).isoformat(), 'hasta': min(sl_ + _i, hoy - dt.timedelta(days=1)).isoformat(), 'sem': sl_.isocalendar()[1], 'cerrada': int(sl_ < hj), 'dias': min(7, (hoy - sl_).days),
       'antIni': sa_.isoformat(), 'antFin': (sa_ + _i).isoformat(), 'antSem': sa_.isocalendar()[1], 'a': SA, 't': {s: [_f(sl_, s), _f(sa_, s)] for s in A}, 'as': {s: [tardes(s, rgo(sl_)), tardes(s, rgo(sa_))] for s in A}}
# 28/12/2026: fuera de cola y time out por día (14 días, con hoy) para la Bitácora y el Piloto: piloto/datos.json los recibe con un corte de retraso y salían en 0 %
FD = {}
for m, X in M.items():
    for s, x in X['a'].items():
        for d, y in x['d'].items():
            f = m + '-' + d; g = y.get('g')
            if g and g[0] >= 3600 and (hoy - dt.timedelta(days=14)).isoformat() <= f <= hoy.isoformat(): FD.setdefault(s, {})[f] = [round(100 * (g[0] - g[1]) / g[0]), g[4]]
wr('juego/mes.json', {'mat': MATM, 'fd': FD, 's': SEM, 'mes': mk, 'ant': ma, 'hasta': hs, 'dias': len({k for d, _ in D for k, y in d.items() if (y.get('g') or [0, 0, 0])[2] >= 20 and mk + '-' + k < hoy.isoformat()}), 'lec': lec[mk], 'cob': cob, 'as': {s: [tardes(s, lambda f: f[:7] == mk), tardes(s, lambda f: f[:7] == ma)] for s in A}, 'a': A})
for m in M: wr('juego/meses/%s.json' % m, M[m])
# ---- 01/01/2027 (Christopher): historia por mes cerrado para el desplegable de la Ficha (diciembre, noviembre… lo que haya guardado).
# juego/meses/hist.json = {meses:[más nuevo primero], m:{AAAA-MM:{corte, a:{slug:{indicador:[valor, casos]}}, as:{slug:[tardanzas, permisos, turnos]}, mp:{slug:[matrículas, preinscritos]}}}}
# Un mes ya cerrado se recalcula solo mientras es «el mes pasado»; después queda como se guardó.
try:
    HP = 'juego/meses/hist.json'; H = rd(HP, {'meses': [], 'm': {}}); H.setdefault('m', {})
    for f in sorted(glob.glob(R + '/juego/meses/20??-??.json')):
        m = os.path.basename(f)[:-5]
        if m >= mk or (m in H['m'] and m != ma): continue
        if m not in M: M[m] = rd('juego/meses/%s.json' % m, {'mes': m, 'a': {}})
        o = {'corte': M[m].get('corte') or M[m].get('upd') or '', 'a': {}, 'as': {}, 'mp': {}}
        for s, _ in IX:
            if s.startswith(DIV): continue
            c = calc(m, s)
            if c: o['a'][s] = c
            t = tardes(s, lambda q, m=m: q[:7] == m)
            if t and t[2]: o['as'][s] = t
            x = M[m]['a'].get(s) or {}; cr = (M[m].get('crm') or {}).get('a', {}).get(s); F = {q[0]: q for q in x.get('fin', [])}
            if cr: o['mp'][s] = list(cr)
            elif 'MATPRE' in F and re.match(r'^\d+/\d+$', F['MATPRE'][1] or ''): o['mp'][s] = [int(z) for z in F['MATPRE'][1].split('/')]
            pd = (o['a'].get(s) or {}).get('Preinscritos diarios')
            if pd and not pd[1] and s in o['mp'] and o['mp'][s][1]:   # meses sin el detalle diario: preinscritos del cierre ÷ días del mes
                y, mm = int(m[:4]), int(m[5:]); nd = ((dt.date(y + (mm == 12), mm % 12 + 1, 1)) - dt.date(y, mm, 1)).days
                o['a'][s]['Preinscritos diarios'] = [round(o['mp'][s][1] / nd, 1), o['mp'][s][1]]
            elif pd and not pd[1]: del o['a'][s]['Preinscritos diarios']
        _v = H['m'].get(m) or {}   # 02/01/2027: los indicadores de chat ya guardados (sync/hist_chats.py) no se pierden al recalcular el mes pasado
        for s_, q_ in (_v.get('a') or {}).items():
            for k_ in ('Primera respuesta en chat', 'Ritmo de respuesta en chat', 'Mensajes por chat', 'Chats nuevos sin responder'):
                if k_ in q_ and s_ in o['a']: o['a'][s_].setdefault(k_, q_[k_])
        if _v.get('cht'): o['cht'] = _v['cht']
        if o['a']: H['m'][m] = o
    H['meses'] = sorted(H['m'], reverse=True); wr(HP, H); print('hist.json', H['meses'])
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import hist_chats; hist_chats.main()   # indicadores de chat del mes cerrado
except Exception as e: print('hist.json no se pudo armar:', e)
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

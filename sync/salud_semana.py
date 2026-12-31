#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""salud_semana.py (28/12/2026, Christopher 14:13): chequeo de la ventana «Semana» de la Ficha. Solo mira; no cambia nada.
Avisa cuando un indicador semanal sale vacío o en 0 % para varios asesores que SÍ trabajaron, cuando el dato es viejo o cuando la Bitácora se queda sin fuera de cola.
31/12/2026: también vigila la carrera del gremio (C0 dato viejo o incompleto · C1 ficha sin matrículas o meta · C2 brecha grande entre el CRM y DIV-ING · C3 fórmula cambiada).
No avisa por lo normal: descansos, pocos casos al inicio de semana ni ceros que son dato real (p. ej. seguimiento con fecha en 0 %).
Uso: python3 -I sync/salud_semana.py [raíz] [AAAA-MM-DD de hoy]  → imprime «ok | …» o «avisos | …» y una línea por aviso: código · texto · nombres."""
import datetime as dt, json, os, sys
R = sys.argv[1] if len(sys.argv) > 1 else os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
hoy = dt.date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else dt.datetime.now(dt.timezone(dt.timedelta(hours=-5))).date()
def rd(p):
    try: return json.load(open(os.path.join(R, p), encoding='utf-8'))
    except Exception: return {}
M, C, P, IX = rd('juego/mes.json'), rd('juego/chats.json'), rd('piloto/datos.json'), rd('fichas/index.json').get('asesores', [])
S = M.get('s') or {}; A = S.get('a') or {}; AV = []; ayer = hoy - dt.timedelta(days=1); dm = lambda x: '%s/%s' % (x[8:10], x[5:7])
nom = {a['s']: ' '.join(w.capitalize() for w in a['n'].split()[:1]) + ' ' + (a['n'].split()[-2].capitalize() if len(a['n'].split()) > 2 else '') for a in IX}
def av(c, t, q=()): AV.append((c, t, [nom.get(s, s).strip() for s in q]))
if not A: av('S0', 'No hay datos de la semana en la Ficha')
else:
    D = S['dias']; esp = min(dt.date.fromisoformat(S['fin']), ayer).isoformat(); lun = hoy - dt.timedelta(days=hoy.weekday())
    if S['hasta'] != esp or (hoy > lun and S['ini'] != lun.isoformat()): av('S0', 'La semana está al %s y debería estar al %s' % (dm(S['hasta']), dm(ayer.isoformat())))
    g = str((M.get('lec') or {}).get('gen', ''))
    if g[:10] < ayer.isoformat(): av('S0', 'Genesys (llamadas y fuera de cola) sin lectura desde el ' + (dm(g) if g else 'inicio'))
    try:
        d, m = C['upd'][:5].split('/'); u = dt.date(hoy.year, int(m), int(d)); u = u if u <= hoy else u.replace(year=hoy.year - 1)
        if (hoy - u).days > 1: av('S0', 'Los chats están sin actualizar desde el ' + C['upd'][:5])
    except Exception: av('S0', 'No se pudo leer la fecha de los chats')
    tr = {s: ((S.get('as') or {}).get(s) or [None])[0] for s in A}; W = [s for s in A if tr[s] and tr[s][2] >= (1 if D <= 2 else 2 if D <= 4 else 3)]   # trabajaron de verdad esta semana
    v = lambda s, i: (A[s].get(i) or [None, 0]); med = max(4, (len(W) + 1) // 2)
    if len(W) < 8 and D >= 2: av('S1', 'Solo %d asesores tienen asistencia registrada en la semana' % len(W))
    # vacíos: [indicador, nombre en la Ficha, días mínimos, cuántos asesores]
    for i, n, dmin, k in (('Llamadas por día', 'Llamadas por día', 1, 3), ('Time out', 'Time out', 1, 3), ('Fuera de cola', 'Fuera de cola', 1, 3), ('Preinscritos diarios', 'Preinscritos diarios', 1, 3),
                          ('Programa', 'Programados por llamada', 3, med), ('Leads recientes', 'Llamadas a leads nuevos', 3, med), ('Agenda con fecha', 'Seguimiento con fecha', 3, med), ('Chats que preinscribe', 'Conversión de Chats a Pre', 3, med),
                          ('Conversión de Pre a Mat', 'Conversión de Pre a Mat', 5, len(W)), ('Time to market', 'Time to Market', 5, len(W)), ('Ganar confianza', 'Calidad (Ganar confianza)', 6, len(W))):
        q = [s for s in W if v(s, i)[0] is None]
        if D >= dmin and W and len(q) >= k: av('S1', '%s: sin dato en %d asesores que trabajaron' % (n, len(q)), q)
    # ceros que no son creíbles: [indicador, nombre, casos mínimos por asesor, cuántos asesores]
    for i, n, cm, k in (('Fuera de cola', 'Fuera de cola', 3, 3), ('Llamadas por día', 'Llamadas por día', 0, 3), ('Time out', 'Time out', 150, 5), ('Programa', 'Programados por llamada', 30, 10), ('Chats que preinscribe', 'Conversión de Chats a Pre', 10, 12), ('Leads recientes', 'Llamadas a leads nuevos', 30, 5)):
        q = [s for s in W if v(s, i)[0] == 0 and (v(s, i)[1] or 0) >= cm]
        if len(q) >= k: av('S2', '%s: en 0 en %d asesores' % (n, len(q)), q)
    z = [s for s in W if v(s, 'Agenda con fecha')[0] == 0]
    if D >= 3 and W and len(z) == len(W): av('S2', 'Seguimiento con fecha: en 0 para todos')
    for i in {i for s in A for i in A[s]}:
        q = [s for s in A if v(s, i)[0] is not None and (v(s, i)[0] < 0 or (v(s, i)[0] > (450 if i.startswith('Llamadas') else 100) and i not in ('Conversión de Pre a Mat', 'Time to market')))]
        if q: av('S3', '%s: valor fuera de lo posible' % i, q)
    # cabecera: matrículas, postulantes y preinscritos
    T = S.get('t') or {}; f = [s for s in A if not (T.get(s) or [None])[0]]
    if D >= 2 and len(f) >= 3: av('S4', 'Matrículas, postulantes y preinscritos de la semana: faltan en %d asesores' % len(f), f)
    elif D >= 3:
        for j, n in ((0, 'Matrículas'), (1, 'Postulantes'), (3, 'Preinscritos')):
            if sum(((T.get(s) or [None])[0] or [0] * 4)[j] for s in A) == 0: av('S4', n + ' de la semana en 0 para todo el equipo')
    # chats de la semana
    X = (C.get('w') or {}).get(S['ini']) or {}; q = [s for s in W if not (X.get(s) or {}).get('n')]
    if D >= 3 and W and len(q) >= med: av('S1', 'Primera respuesta y ritmo de chat: sin dato en %d asesores' % len(q), q)
    # Bitácora: día cerrado con llamadas y sin fuera de cola (salía en 0 %)
    FD = M.get('fd') or {}; pp = {}
    for s in A:
        for k in range(7):
            f_ = (dt.date.fromisoformat(S['ini']) + dt.timedelta(days=k)).isoformat(); y = ((P.get('a') or {}).get(s) or {}).get('d', {}).get(f_)
            if f_ < hoy.isoformat() and y and (y.get('ll') or 0) >= 30 and y.get('fc') is None and f_ not in FD.get(s, {}): pp.setdefault(f_, []).append(s)
    for f_, q in sorted(pp.items()):
        if len(q) >= 3: av('S5', 'Bitácora del %s: llamadas sin fuera de cola en %d asesores' % (dm(f_), len(q)), q)
# ---- Carrera del gremio (31/12/2026, Christopher 11:43): que el avance no vuelva a salir atrasado, mezclado ni distinto entre pantallas
import re
X, IDX = M.get('mat') or {}, rd('fichas/index.json'); real_ = len(sys.argv) <= 2; ah = dt.datetime.now(dt.timezone(dt.timedelta(hours=-5))).replace(tzinfo=None)
def sello(t):
    z = re.search(r'(\d\d)/(\d\d) (\d\d):(\d\d)', str(t or ''))
    return dt.datetime(hoy.year - (int(z[2]) > hoy.month), int(z[2]), int(z[1]), int(z[3]), int(z[4])) if z else None
def ficha(s):
    try: z = re.search(r'Matrículas</span><b>(\d+) <small>/ (\d+)', open(os.path.join(R, 'fichas', s + '.html'), encoding='utf-8').read()); return (int(z[1]), int(z[2])) if z else None
    except Exception: return None
uX, uF = sello(X.get('upd')), sello(IDX.get('corte'))
if not X.get('a') and hoy.day > 3 or not uX: av('C0', 'Carrera del gremio: no hay matrículas del CRM')
else:
    if X.get('aviso'): av('C0', 'Carrera del gremio: se dejó el dato del %s porque %s' % (X['upd'], X['aviso']))
    elif X.get('mes') != hoy.isoformat()[:7] or uX.date() < hoy - dt.timedelta(days=0 if real_ and ah.hour >= 9 else 1) or (real_ and 9 <= ah.hour <= 21 and (ah - uX).total_seconds() > 4.5 * 3600): av('C0', 'Carrera del gremio: matrículas del CRM sin actualizar desde el ' + X['upd'])
    F = {s: ficha(s) for s in A}; q = [s for s in F if F[s] is None]
    if q: av('C1', 'Carrera del gremio: la ficha no trae matrículas o meta', q)
    if uF and X.get('mes') == uF.strftime('%Y-%m'):
        # 31/12 11:52 (Christopher): que DIV-ING tenga a un cliente con otro asesor es normal (la asignación se cambia en el CRM). Toda la ficha usa el CRM; solo se avisa si la brecha es grande: ahí falta dato
        f_, c_ = sum(v[0] for v in F.values() if v), sum(X['a'].values()); q = [s for s in F if F[s] and abs(F[s][0] - X['a'].get(s, 0)) >= 4]
        if abs((uF - uX).total_seconds()) <= 3600 and (abs(f_ - c_) > max(8, .06 * c_) or q): av('C2', 'Matrículas del mes: el CRM tiene %d y la hoja de DIV-ING %d; la diferencia es mayor a lo normal' % (c_, f_), q)
try:
    _h = open(os.path.join(R, 'index.html'), encoding='utf-8').read()
    if 'Math.round(mats(s, d) / d.meta * 100)' not in _h or _h.count('oficial(') < 3: av('C3', 'Carrera del gremio: alguien cambió la fórmula del avance (debe ser matrículas del CRM entre meta)')
except Exception: pass
print('%s | semana %s al %s | %d avisos' % ('avisos' if AV else 'ok', S.get('sem', '?'), dm(S['hasta']) if S.get('hasta') else '?', len(AV)))
for c, t, q in AV: print(c, '·', t, '·', ', '.join(q[:8]) + (' y %d más' % (len(q) - 8) if len(q) > 8 else ''))

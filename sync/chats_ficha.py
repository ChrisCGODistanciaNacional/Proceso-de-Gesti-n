#!/usr/bin/env python3
"""chats_ficha.py v2.7 (28/12/2026, Christopher) · tiempos de chat por asesor -> juego/chats.json y juego/chats_hist.json (repo Proceso-de-Gesti-n).
Uso: python3 -I sync/chats_ficha.py tramos.json /ruta/repo [ddc.json] [chattigo.json]   (SIEMPRE la copia del repo)
  tramos.json = get_values Base Manual '💬 CHATS TIEMPOS'!A4:P (abiertos: activos, pausados, agendados; una fila por tramo)
  ddc.json    = get_values V '🔎DETALLE CHATS'!B1:L (cerrados: un mensaje por fila) · opcional
Tramo = un chat mientras estuvo con un asesor (desde la derivación/transferencia hasta la siguiente). Clave = chat|inicio.
Reglas: 1.ª respuesta = derivación -> primer mensaje del asesor (solo tramos derivados de 08:00 a 19:30, todos los días) · ritmo = cada mensaje del
cliente -> respuesta (sin despedidas/acuses) · sin responder = POR (<24 h) + PERD (>24 h o cerrado sin respuesta) + TA (lo pasó el pase automático
estando el asesor en turno; TAF = automático fuera de turno y TRANSF = a mano: no cuentan). hist guarda 75 días (siempre está completo el mes pasado). La ficha muestra los últimos 7 días; «hoy» = tramos derivados el día de la lectura.
v2.2 · UTILIDAD ★ de TODOS los chats (Christopher 26/12 08:19): r = veces que el cliente escribió DESPUÉS del primer mensaje del asesor en el tramo.
  1★ r=0 (o el asesor no escribió) · 2★ 1-2 · 3★ 3-5 · 4★ 6-9 · 5★ 10+ (misma regla que «Chats Obs»). Útil = 3★ o más. No cuentan TRANSF ni TAF.
  Cerrados: r exacto. Abiertos: columna 17 de la hoja si el bloque la trae; si no, r = mensajes del cliente del tramo (aprox.; da casi lo mismo).
  Salida: chats.json › a[slug].ut = {m, u, s1, n} (7 días) · u15[slug] (15 días) · eq.*.ut. Solo reagrupar sin leer la hoja: python3 -I chats_ficha.py - /ruta/repo
v2.3 · QUÉ CHATS CUENTAN (Christopher 27/12 14:07): todos los que el asesor sí podía trabajar (incidencia, programado, útil, útil negativo y los que aún están abiertos).
  No cuentan en NINGÚN indicador de chat: tipificados «No Ut» (registrado por error, reincorporación, alumno actual, posgrado…), matriculado en otra uni,
  cierre de periodo, asiste a evento; ni el tramo de quien solo cerró el chat de otro («Consulta Tiempo Inscripción» puesto por un tercero: cuenta para el primero que escribió).
  Los TRANSF (pasados a mano) y TAF (fuera de turno) sin respuesta tampoco cuentan. chattigo.json = get_values V '🔰CHATTIGO'!A1:AG (ID Chat, Tipificación Chat, Asesor Asignado).
  v2.7 (28/12): «w» = los mismos indicadores por semana (clave = lunes, últimas 3 semanas) para la ventana «Semana» de la ficha.
  Útil = 4★ o 5★ (Christopher 26/12 15:54). La tipificación queda guardada en cada tramo («tp», «qt» = quien tipificó)."""
import json, re, sys, unicodedata, datetime as dt
ROOT = sys.argv[2]
def vals(p):
    V = json.load(open(p)); V = V.get('content', V) if isinstance(V, dict) else V
    return V.get('values', []) if isinstance(V, dict) else V
nzs = lambda s: ' '.join(re.sub(r'[^A-Z ]', ' ', unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().upper()).split())
num = lambda x: None if x in ('', None) else float(str(x).replace(',', '.'))
lim = lambda s: ' '.join(re.sub(r'[^a-z0-9ñ? ]', ' ', unicodedata.normalize('NFD', str(s or '').lower().replace('ñ', '\x00')).encode('ascii', 'ignore').decode().replace('\x00', 'ñ')).split())
CIERRE = re.compile(r'^((ok|okey|okay|oki|ya|listo|dale|vale|bueno|bien|esta bien|perfecto|entendido|de acuerdo|claro|genial|excelente|conforme|si|no|ya no|ninguna|ninguno|nada|nada mas|todo claro|todo bien|igualmente|bendiciones|hasta luego|buenas noches|buen dia|buenas tardes|nos vemos|chau|adios|te aviso|le aviso|yo le aviso|yo te aviso|lo pensare|mas adelante|luego|despues|otro dia|muy amable|por la informacion|por la atencion|señorita|joven|a ti|a usted|muchas|mil|gracias|por|la|su|tu|informacion|atencion|ayuda|tiempo) ?)+$')
def es_cierre(tx):
    t = [lim(x) for x in tx]; t = [x for x in t if x]
    return (not t) or (all(CIERRE.match(x) for x in t) and not any('?' in x for x in t))
def turno(d): return 8 <= d.hour + d.minute / 60 < 19.5   # 27/12: también domingo (hay turno)
HP = ROOT + '/juego/chats_hist.json'
try: H = json.load(open(HP, encoding='utf-8'))
except Exception: H = {'t': {}}
T = H.setdefault('t', {})
fh = lambda x: re.sub(r'(^|\s)(\d):', r'\g<1>0\2:', str(x or '').strip())   # v2.6: «8:12» y «08:12» son la misma hora (antes un chat podía entrar dos veces, abierto y cerrado)
for k in [k for k in T if fh(k) != k]:
    v = T.pop(k); v['d'] = fh(v['d']); T.setdefault(fh(k), v)
SOLO = sys.argv[1] == '-'   # v2.2: reagrupa el historial sin lectura nueva
# ---- abiertos (hoja) : última lectura manda
rows = [] if SOLO else [r + [''] * (17 - len(r)) for r in vals(sys.argv[1]) if r and str(r[0]).strip().isdigit()]
if not rows and not SOLO: sys.exit('sin filas en CHATS TIEMPOS')
if SOLO: run = 0; upd = H.get('upd', ''); hoy = H.get('hoy') or max(v.get('v', '') for v in T.values())
else: run = max(int(r[0]) // 1000 for r in rows); s = str(run); upd = '%s/%s %s:%s' % (s[4:6], s[2:4], s[6:8], s[8:10]); hoy = '20%s-%s-%s' % (s[0:2], s[2:4], s[4:6])
na = 0
for r in rows:
    if int(r[0]) // 1000 != run: continue
    r[6] = fh(r[6]); k = '%s|%s' % (r[3], r[6]); gaps = [float(x.replace(',', '.')) for x in str(r[9]).split(';') if x.strip()]
    T[k] = {'a': nzs(r[4]), 'd': r[6], 'tu': 1 if str(r[7]) in ('1', '1.0', '1,0') else 0, 'pr': num(r[8]), 'g': gaps, 'o': int(num(r[10]) or 0), 'i': int(num(r[11]) or 0),
            'sr': r[13], 'du': int(num(r[14]) or 0), 'e': r[5] or ('T' if r[12] == 'T' else ''), 'v': hoy}; na += 1
    if str(r[16]).strip() != '': T[k]['r'] = int(num(r[16]) or 0)   # v2.2: respuestas del cliente tras el 1.er mensaje del asesor (si el bloque la trae)
# ---- cerrados (DDC)
nc = 0
if len(sys.argv) > 3 and not SOLO:
    D = vals(sys.argv[3]); hd = [nzs(x) for x in D[0]] if D else []
    def col(*n):
        for i, h in enumerate(hd):
            if any(x in h for x in n): return i
        return None
    ci, cf, cm, ct, cr = col('ID CHAT'), col('FECHA'), col('MENSAJE'), col('TIPO'), col('REMITENTE')
    if None in (ci, cf, ct, cr): print('DDC: no reconozco las columnas', hd[:12])
    else:
        if cm == col('ID MENSAJE'): cm = [i for i, h in enumerate(hd) if h == 'MENSAJE'][0] if 'MENSAJE' in hd else None
        def pf(x):
            for f in ('%d/%m/%Y %H:%M:%S', '%Y-%m-%d %H:%M:%S', '%d/%m/%Y %H:%M', '%Y-%m-%d %H:%M', '%d-%m-%Y %H:%M:%S'):
                try: return dt.datetime.strptime(str(x).strip()[:19], f)
                except Exception: pass
            return None
        C = {}; vis = set(); im = col('ID MENSAJE')   # v2.6: la hoja trae mensajes repetidos; cada ID Mensaje cuenta una vez
        for r in D[1:]:
            if len(r) <= max(ci, cf, ct, cr): continue
            if im is not None and str(r[im]).strip():
                if r[im] in vis: continue
                vis.add(r[im])
            t = pf(r[cf])
            if t: C.setdefault(str(r[ci]).strip(), []).append((t, str(r[ct]).strip().upper(), r[cm] if cm is not None and len(r) > cm else '', r[cr]))
        for chat, ms in C.items():
            ms.sort(key=lambda x: x[0]); cur = None; segs = []
            def cerrar(fin, t):
                global cur
                if cur: cur['fin'] = fin; cur['tf'] = t; segs.append(cur); cur = None
            for t, tp, tx, rem in ms:
                if tp == 'NOTIFICATION':
                    c = nzs(str(tx).split('|')[0]); own = None; es = 0
                    if 'HACIA EL AGENTE ' in c: own = c.split('HACIA EL AGENTE ')[-1]; es = 1
                    elif 'ASIGNADO A AGENTE ' in c: own = c.split('ASIGNADO A AGENTE ')[-1]; es = 1
                    elif 'HACIA LA CAMPAN' in c: es = 2
                    if es:
                        cerrar('T', t)
                        if es == 1: cur = {'a': own, 't0': t, 'pr': None, 'g': [], 'o': 0, 'i': 0, 'r': 0, 'p': None, 'px': []}
                    continue
                if not cur: continue
                if tp == 'INBOUND':
                    cur['i'] += 1; cur['px'].append(tx)
                    if cur['o']: cur['r'] += 1
                    if cur['p'] is None: cur['p'] = t
                elif tp == 'OUTBOUND' and not re.search('AUTORESPUESTA', nzs(rem)) and (set(nzs(rem).split()) & set(cur['a'].split())):
                    cur['o'] += 1
                    if cur['pr'] is None: cur['pr'] = (t - cur['t0']).total_seconds() / 60
                    if cur['p'] is not None:
                        if not es_cierre(cur['px']): cur['g'].append(round((t - cur['p']).total_seconds() / 60, 1))
                        cur['p'] = None; cur['px'] = []
            if cur: cerrar('C', ms[-1][0])
            for sg in segs:
                d = sg['t0'].strftime('%Y-%m-%d %H:%M'); k = '%s|%s' % (chat, d)
                if k in T and T[k].get('v') == hoy and T[k].get('e') in ('ACTIVO', 'PAUSADO', 'AGENDADO'): continue  # sigue abierto: manda la lectura en vivo
                sr = '' if sg['o'] else ('TRANSF' if sg['fin'] == 'T' else 'PERD')
                if sr == 'TRANSF' and k in T and T[k].get('sr') in ('TA', 'TAF'): sr = T[k]['sr']  # conserva la marca del pase automático
                T[k] = {'a': sg['a'], 'd': d, 'tu': 1 if turno(sg['t0']) else 0, 'pr': None if sg['pr'] is None else round(sg['pr'], 1), 'g': sg['g'], 'o': sg['o'], 'i': sg['i'], 'r': sg['r'],
                        'sr': sr, 'du': int((sg['tf'] - sg['t0']).total_seconds() / 60), 'e': 'CERRADO' if sg['fin'] == 'C' else 'T', 'v': hoy}; nc += 1
# ---- tipificación de cada chat (v2.3)
nt = 0
if len(sys.argv) > 4 and not SOLO:
    C4 = vals(sys.argv[4]); h4 = [nzs(x) for x in C4[0]] if C4 else []
    if 'ID CHAT' in h4 and 'TIPIFICACION CHAT' in h4:
        a_, b_, c_ = h4.index('ID CHAT'), h4.index('TIPIFICACION CHAT'), h4.index('ASESOR ASIGNADO') if 'ASESOR ASIGNADO' in h4 else None
        TP = {str(r[a_]).strip(): (str(r[b_]).strip(), nzs(r[c_]) if c_ is not None else '') for r in C4[1:] if len(r) > max(a_, b_) and str(r[b_]).strip()}
        for k, v in T.items():
            x = TP.get(k.split('|')[0])
            if x: v['tp'], v['qt'] = x; nt += 1
    else: print('CHATTIGO: no reconozco las columnas', h4[:20])
# ---- limpiar y guardar historial
lim45 = (dt.date.fromisoformat(hoy) - dt.timedelta(days=75)).isoformat()
for k in [k for k, v in T.items() if v['d'][:10] < lim45]: del T[k]
if nc:   # la fecha que se muestra es la del dato más nuevo (abiertos o cerrados)
    H['ce'] = max(c_['d'] for c_ in T.values() if c_['e'] in ('CERRADO', 'T'))
H['ab'] = upd if not SOLO else H.get('ab', upd)
H['upd'] = upd; H['hoy'] = hoy; json.dump({k: ({a: {q: w for q, w in b.items() if q != '_c'} for a, b in v.items()} if k == 't' else v) for k, v in H.items()}, open(HP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# ---- agregar por asesor
idx = json.load(open(ROOT + '/fichas/index.json', encoding='utf-8'))['asesores']; SL = {}
def slug(a):
    if a not in SL:
        t = set(a.split()); b = max(idx, key=lambda x: len(t & set(nzs(x['n']).split()))); SL[a] = b['s'] if len(t & set(nzs(b['n']).split())) >= 3 else None
    return SL[a]
med = lambda a: None if not a else round(sorted(a)[(len(a) - 1) // 2], 1)
p5 = lambda a: None if not a else round(100 * sum(1 for x in a if x <= 5) / len(a))
d7 = (dt.date.fromisoformat(hoy) - dt.timedelta(days=6)).isoformat(); d15 = (dt.date.fromisoformat(hoy) - dt.timedelta(days=14)).isoformat()
# v2.2 utilidad ★
rr = lambda v: v['r'] if 'r' in v else (v['i'] if v['o'] else 0)
est = lambda v: (lambda r: 1 if (not v['o'] or r == 0) else 2 if r <= 2 else 3 if r <= 5 else 4 if r <= 9 else 5)(rr(v))
# 27/12 18:23 (Christopher): misma regla que el Tablero v730 (CH_NO / CH_SI). Todos los «No Ut» fuera, menos los 4 de SICUENTA; cambio de modalidad también fuera.
NOCUENTA = re.compile(r'^NO UT|CAMBIO (A|DE) MODALIDAD|MATRICULAD|MATR\.? ?OTRA UNI|CIERRE DE PERIODO|REINCORPORA|ALUMNO ACTUAL|REGISTRADO POR ERROR|ASIST\w* (AL? )?EVENTO')
SICUENTA = re.compile(r'^NO UT.*(MODALIDAD NO SATISFACE|DATOS INCORRECTOS|SELECCION PREVIA|SIN COBERTURA)')
PRIM = {}   # primer asesor que escribió en cada chat
for k_, v_ in sorted(T.items(), key=lambda z: dt.datetime.strptime(z[1]['d'], '%Y-%m-%d %H:%M')):
    if v_['o']: PRIM.setdefault(k_.split('|')[0], v_['a'])
for k_, v_ in T.items(): v_['_c'] = k_.split('|')[0]
mismo = lambda a, b: len(set(str(a).split()) & set(str(b).split())) >= 2
def trabajable(v):
    if v.get('sr') in ('TRANSF', 'TAF'): return False
    t = nzs(v.get('tp', ''))
    if NOCUENTA.search(t) and not SICUENTA.search(t): return False
    if 'TIEMPO INSCRIPCION' in t and mismo(v.get('qt', ''), v['a']) and PRIM.get(v['_c']) and not mismo(PRIM[v['_c']], v['a']): return False   # solo cerró el chat de otro
    return True
cuenta = trabajable
def util(E): return None if not E else {'m': round(sum(E) / len(E), 1), 'u': round(100 * sum(1 for x in E if x >= 4) / len(E)), 's1': round(100 * E.count(1) / len(E)), 'n': len(E), 'k': sum(1 for x in E if x >= 4)}
def agg(f):
    G = {}
    for v in T.values():
        if not f(v) or not cuenta(v): continue
        s_ = slug(v['a'])
        if not s_: continue
        g = G.setdefault(s_, {'n': 0, 'pr': [], 'g': [], 'o': 0, 'i': 0, 'por': 0, 'perd': 0, 'tr': 0, 'E': []})
        if cuenta(v): g['E'].append(est(v))
        g['n'] += 1; g['o'] += v['o']; g['i'] += v['i']; g['g'] += v['g']
        if v['pr'] is not None and v['tu']: g['pr'].append(v['pr'])
        if v['sr'] == 'POR': g['por'] += 1
        elif v['sr'] == 'PERD': g['perd'] += 1
        elif v['sr'] == 'TA': g['tr'] += 1  # 26/12 07:07 (Christopher): solo cuentan los que pasó el pase automático estando el asesor en turno; a mano o fuera de turno no cuentan
    return {s_: {'n': g['n'], 'pr': {'m': med(g['pr']), 'p5': p5(g['pr']), 'n': len(g['pr'])}, 'rt': {'m': med(g['g']), 'p5': p5(g['g']), 'n': len(g['g'])},
                 'ms': {'a': round(g['o'] / g['n'], 1), 'c': round(g['i'] / g['n'], 1)}, 'nv': {'por': g['por'], 'perd': g['perd'], 'tr': g['tr']}, 'ut': util(g['E'])} for s_, g in G.items()}
A7 = agg(lambda v: v['d'][:10] >= d7); AH = agg(lambda v: v['d'][:10] == hoy)
def equipo(f):
    pr = []; g = []; o = i = n = 0; E = []
    for v in T.values():
        if not f(v) or not cuenta(v) or not slug(v['a']): continue
        n += 1; o += v['o']; i += v['i']; g += v['g']
        if cuenta(v): E.append(est(v))
        if v['pr'] is not None and v['tu']: pr.append(v['pr'])
    return {'n': n, 'pr': med(pr), 'prn': len(pr), 'rt': med(g), 'out': o, 'inn': i, 'ut': util(E)}
lunes = (dt.date.fromisoformat(hoy) - dt.timedelta(days=dt.date.fromisoformat(hoy).weekday())).isoformat()
EQ = {'hoy': equipo(lambda v: v['d'][:10] == hoy), 'sem': equipo(lambda v: v['d'][:10] >= lunes), 'd7': equipo(lambda v: v['d'][:10] >= d7), 'd15': equipo(lambda v: v['d'][:10] >= d15)}
# v2.5 (27/12/2026 18:52, Christopher): ventana del MES. M = mes en curso · MA = mes pasado (hasta 75 días de historial). cobM = chats de 🔰CHATTIGO del mes que ya están leídos.
_mk = hoy[:7]; _ma = (dt.date.fromisoformat(_mk + '-01') - dt.timedelta(days=1)).isoformat()[:7]
MES = {'mes': _mk, 'ant': _ma, 'a': agg(lambda v: v['d'][:7] == _mk), 'p': agg(lambda v: v['d'][:7] == _ma)}
_lu = dt.date.fromisoformat(lunes); WK = {}
for _k in range(3):
    _a = (_lu - dt.timedelta(days=7 * _k)).isoformat(); _b = (_lu - dt.timedelta(days=7 * _k - 7)).isoformat(); WK[_a] = agg(lambda v: _a <= v['d'][:10] < _b)
U15 = {s_: x['ut'] for s_, x in agg(lambda v: v['d'][:10] >= d15).items() if x['ut']}
if len(A7) < 5: sys.exit('muy pocos asesores (%d): no se publica' % len(A7))
# v2.4 · cobertura: chats de Chattigo (🔰CHATTIGO, HYO y MIR) asignados en los 7 días que ya están leídos con sus mensajes. Sale en 🩺 Salud del dato.
COB = None
if len(sys.argv) > 4:
    _C = vals(sys.argv[4]); _h = [nzs(x) for x in _C[0]] if _C else []
    if 'ID CHAT' in _h and 'FECHA DE ASIGNACION' in _h and 'EQUIPO' in _h:
        _i, _f, _e = _h.index('ID CHAT'), _h.index('FECHA DE ASIGNACION'), _h.index('EQUIPO'); _T = {k.split('|')[0] for k in T}; _D = {}
        for r in _C[1:]:
            if len(r) <= max(_i, _f, _e) or r[_e] not in ('HYO', 'MIR'): continue
            m = re.match(r'(\d{1,2})/(\d{1,2})', str(r[_f]))
            if not m: continue
            d_ = '%s-%02d-%02d' % (hoy[:4], int(m[2]), int(m[1]))
            if min(d7, _mk) <= d_ <= hoy: _D.setdefault(d_, {}).__setitem__(re.sub(r'\D', '', str(r[_i])), 1)
        n_ = sum(len(v) for v in _D.values()); l_ = {d_: sum(1 for c in v if c in _T) for d_, v in _D.items()}
        _7 = [d_ for d_ in _D if d_ >= d7]; n_ = sum(len(_D[d_]) for d_ in _7)
        if n_: COB = {'n': n_, 'l': sum(l_[d_] for d_ in _7), 'falta': sorted(d_ for d_ in _7 for v in [_D[d_]] if l_[d_] < 0.5 * len(v))}
        _m = [d_ for d_ in _D if d_[:7] == _mk]
        if _m: MES['cob'] = {'n': sum(len(_D[d_]) for d_ in _m), 'l': sum(l_[d_] for d_ in _m), 'falta': sorted(d_ for d_ in _m if l_[d_] < 0.5 * len(_D[d_]))}
json.dump({'upd': upd, 'cob': COB, 'periodo': 'últimos 7 días (chats derivados desde el %s/%s)' % (d7[8:10], d7[5:7]), 'nota': 'Informativo: no cuenta para la estrella. Incluye activos, pausados, agendados y cerrados. Un chat cuenta para el asesor que lo tenía en cada tramo. No cuentan registrado por error, no llamar, reincorporación, alumno actual, posgrado, cambio de modalidad y similares, ni los que solo cerró por otro.', 'v': 2.7, 'm': MES, 'w': WK, 'abiertos': H.get('ab', ''), 'cerrados': H.get('ce', ''),
           'utilidad': 'ut = utilidad de todos los chats del asesor: m = estrellas promedio (1 a 5), u = % útiles (4★ o 5★), s1 = % donde el cliente no respondió al asesor, n = chats. u15 = lo mismo en 15 días.',
           'n': sum(v['n'] for v in A7.values()), 'a': A7, 'hoy': AH, 'eq': EQ, 'u15': U15}, open(ROOT + '/juego/chats.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('ok', upd, '· tipificados', nt, '· no cuentan (7 días)', sum(1 for v in T.values() if v['d'][:10] >= d7 and not cuenta(v)), '· abiertos', na, '· cerrados', nc, '· historial', len(T), 'tramos ·', len(A7), 'asesores (7 días) ·', len(AH), 'hoy')
try:   # 02/01/2027: los indicadores de chat del mes cerrado quedan guardados en juego/meses/hist.json (subir también ese archivo)
    import os as _os, sys as _sys; _sys.path.insert(0, _os.path.dirname(_os.path.abspath(__file__))); import hist_chats; hist_chats.main()
except Exception as _e: print('hist_chats no corrió:', _e)

#!/usr/bin/env python3
"""chats_ficha.py v2.1 (26/12/2026, Christopher) · tiempos de chat por asesor -> juego/chats.json y juego/chats_hist.json (repo Proceso-de-Gesti-n).
Uso: python3 -I chats_ficha.py tramos.json /ruta/repo [ddc.json]
  tramos.json = get_values Base Manual '💬 CHATS TIEMPOS'!A4:P (abiertos: activos, pausados, agendados; una fila por tramo)
  ddc.json    = get_values V '🔎DETALLE CHATS'!B1:L (cerrados: un mensaje por fila) · opcional
Tramo = un chat mientras estuvo con un asesor (desde la derivación/transferencia hasta la siguiente). Clave = chat|inicio.
Reglas: 1.ª respuesta = derivación -> primer mensaje del asesor (solo tramos derivados lun-sáb 08:00-19:30) · ritmo = cada mensaje del
cliente -> respuesta (sin despedidas/acuses) · sin responder = POR (<24 h) + PERD (>24 h o cerrado sin respuesta) + TA (lo pasó el pase automático
estando el asesor en turno; TAF = automático fuera de turno y TRANSF = a mano: no cuentan). hist guarda 45 días. La ficha muestra los últimos 7 días; «hoy» = tramos derivados el día de la lectura."""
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
def turno(d): return d.weekday() < 6 and 8 <= d.hour + d.minute / 60 < 19.5
HP = ROOT + '/juego/chats_hist.json'
try: H = json.load(open(HP, encoding='utf-8'))
except Exception: H = {'t': {}}
T = H.setdefault('t', {})
# ---- abiertos (hoja) : última lectura manda
rows = [r + [''] * (16 - len(r)) for r in vals(sys.argv[1]) if r and str(r[0]).strip().isdigit()]
if not rows: sys.exit('sin filas en CHATS TIEMPOS')
run = max(int(r[0]) // 1000 for r in rows); s = str(run); upd = '%s/%s %s:%s' % (s[4:6], s[2:4], s[6:8], s[8:10]); hoy = '20%s-%s-%s' % (s[0:2], s[2:4], s[4:6])
na = 0
for r in rows:
    if int(r[0]) // 1000 != run: continue
    k = '%s|%s' % (r[3], r[6]); gaps = [float(x.replace(',', '.')) for x in str(r[9]).split(';') if x.strip()]
    T[k] = {'a': nzs(r[4]), 'd': r[6], 'tu': 1 if str(r[7]) in ('1', '1.0', '1,0') else 0, 'pr': num(r[8]), 'g': gaps, 'o': int(num(r[10]) or 0), 'i': int(num(r[11]) or 0),
            'sr': r[13], 'du': int(num(r[14]) or 0), 'e': r[5] or ('T' if r[12] == 'T' else ''), 'v': hoy}; na += 1
# ---- cerrados (DDC)
nc = 0
if len(sys.argv) > 3:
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
        C = {}
        for r in D[1:]:
            if len(r) <= max(ci, cf, ct, cr): continue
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
                        if es == 1: cur = {'a': own, 't0': t, 'pr': None, 'g': [], 'o': 0, 'i': 0, 'p': None, 'px': []}
                    continue
                if not cur: continue
                if tp == 'INBOUND':
                    cur['i'] += 1; cur['px'].append(tx)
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
                T[k] = {'a': sg['a'], 'd': d, 'tu': 1 if turno(sg['t0']) else 0, 'pr': None if sg['pr'] is None else round(sg['pr'], 1), 'g': sg['g'], 'o': sg['o'], 'i': sg['i'],
                        'sr': sr, 'du': int((sg['tf'] - sg['t0']).total_seconds() / 60), 'e': 'CERRADO' if sg['fin'] == 'C' else 'T', 'v': hoy}; nc += 1
# ---- limpiar y guardar historial
lim45 = (dt.date.fromisoformat(hoy) - dt.timedelta(days=45)).isoformat()
for k in [k for k, v in T.items() if v['d'][:10] < lim45]: del T[k]
H['upd'] = upd; json.dump(H, open(HP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
# ---- agregar por asesor
idx = json.load(open(ROOT + '/fichas/index.json', encoding='utf-8'))['asesores']; SL = {}
def slug(a):
    if a not in SL:
        t = set(a.split()); b = max(idx, key=lambda x: len(t & set(nzs(x['n']).split()))); SL[a] = b['s'] if len(t & set(nzs(b['n']).split())) >= 3 else None
    return SL[a]
med = lambda a: None if not a else round(sorted(a)[(len(a) - 1) // 2], 1)
p5 = lambda a: None if not a else round(100 * sum(1 for x in a if x <= 5) / len(a))
d7 = (dt.date.fromisoformat(hoy) - dt.timedelta(days=6)).isoformat()
def agg(f):
    G = {}
    for v in T.values():
        if not f(v): continue
        s_ = slug(v['a'])
        if not s_: continue
        g = G.setdefault(s_, {'n': 0, 'pr': [], 'g': [], 'o': 0, 'i': 0, 'por': 0, 'perd': 0, 'tr': 0})
        g['n'] += 1; g['o'] += v['o']; g['i'] += v['i']; g['g'] += v['g']
        if v['pr'] is not None and v['tu']: g['pr'].append(v['pr'])
        if v['sr'] == 'POR': g['por'] += 1
        elif v['sr'] == 'PERD': g['perd'] += 1
        elif v['sr'] == 'TA': g['tr'] += 1  # 26/12 07:07 (Christopher): solo cuentan los que pasó el pase automático estando el asesor en turno; a mano o fuera de turno no cuentan
    return {s_: {'n': g['n'], 'pr': {'m': med(g['pr']), 'p5': p5(g['pr']), 'n': len(g['pr'])}, 'rt': {'m': med(g['g']), 'p5': p5(g['g']), 'n': len(g['g'])},
                 'ms': {'a': round(g['o'] / g['n'], 1), 'c': round(g['i'] / g['n'], 1)}, 'nv': {'por': g['por'], 'perd': g['perd'], 'tr': g['tr']}} for s_, g in G.items()}
A7 = agg(lambda v: v['d'][:10] >= d7); AH = agg(lambda v: v['d'][:10] == hoy)
def equipo(f):
    pr = []; g = []; o = i = n = 0
    for v in T.values():
        if not f(v) or not slug(v['a']): continue
        n += 1; o += v['o']; i += v['i']; g += v['g']
        if v['pr'] is not None and v['tu']: pr.append(v['pr'])
    return {'n': n, 'pr': med(pr), 'prn': len(pr), 'rt': med(g), 'out': o, 'inn': i}
lunes = (dt.date.fromisoformat(hoy) - dt.timedelta(days=dt.date.fromisoformat(hoy).weekday())).isoformat()
EQ = {'hoy': equipo(lambda v: v['d'][:10] == hoy), 'sem': equipo(lambda v: v['d'][:10] >= lunes), 'd7': equipo(lambda v: v['d'][:10] >= d7)}
if len(A7) < 5: sys.exit('muy pocos asesores (%d): no se publica' % len(A7))
json.dump({'upd': upd, 'periodo': 'últimos 7 días (chats derivados desde el %s/%s)' % (d7[8:10], d7[5:7]), 'nota': 'Informativo: no cuenta para la estrella. Incluye activos, pausados, agendados y cerrados. Un chat cuenta para el asesor que lo tenía en cada tramo.',
           'n': sum(v['n'] for v in A7.values()), 'a': A7, 'hoy': AH, 'eq': EQ}, open(ROOT + '/juego/chats.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('ok', upd, '· abiertos', na, '· cerrados', nc, '· historial', len(T), 'tramos ·', len(A7), 'asesores (7 días) ·', len(AH), 'hoy')

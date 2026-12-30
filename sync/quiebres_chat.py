#!/usr/bin/env python3
"""quiebres_chat.py v1 (30/12/2026, Christopher 29/12 23:37) · quiebres de TODOS los chats cerrados (no una muestra) -> juego/quiebres_chat.json
Uso: python3 -I sync/quiebres_chat.py RAIZ_REPO --ddc DIA.json [mas.json…] --cht CHATTIGO.json --gen GENESYS_A1J.json [--ll chats_mes.json]
Cuenta un chat por asesor si el asesor escribió. No cuentan los «No Ut» (registrado por error, posgrado, reincorporación…). Guarda 62 días; no guarda celulares ni nombres de clientes.
  P  Programado sin día ni hora: tipificó Programado, no dejó cita escrita, no lo pasó a su número corporativo (cualquier plantilla o enlace wa.me) y no hubo llamada de 2 min o más desde ese día
  L  Respuestas lentas: hizo esperar 10 min o más 2 o más veces (mismo día, de 8 a 21 h, desde su primer mensaje)
  C  Se cerró con el cliente escribiendo: tipificó IT y el cliente dejó una pregunta o 2 mensajes sin respuesta
  S  Positivo sin llamada: tipificó Programado o Útil y nadie lo llamó desde ese día (las del celular personal no se ven)
  N  IT sin llamada: el cliente sí le respondió, lo cerró como IT y nadie lo llamó desde ese día
Un chat puede tener más de uno. T = {chat|inicio: [asesor, grupo de tipificación, quiebres, costumbres y fortalezas, n.º de esperas de 10 min o más]}
Costumbres (no son falta): c pasó a su número antes de la 3.ª respuesta del cliente · f 1.ª respuesta después de 10 min · m 4 o más mensajes seguidos · e preguntó «¿estás en línea?» 
Fortalezas: r contestó siempre en menos de 5 min (2 o más respuestas) · i preguntó motivo, trabajo o situación · v retomó al cliente que llevaba 30 min callado · k Programado bien cerrado (cita, llamada de 2 min o pase a su número) · h el cliente le respondió 3 o más veces"""
import json, re, sys, collections, datetime as dt
A = sys.argv; ROOT = A[1]; src = open(ROOT + '/sync/chats_b2.py', encoding='utf-8').read()
def arg(k):
    if k not in A: return []
    i = A.index(k) + 1; r = []
    while i < len(A) and not A[i].startswith('--'): r.append(A[i]); i += 1
    return r
G = {}; sys.argv = ['x', ROOT, '-', '--ddc', *arg('--ddc'), '--cht', *arg('--cht')]      # misma lectura y mismos tramos que el Bloque 2
exec(src[:src.index('crm = {}; a1, a2')] + '\n' + src[src.index('# --- tramos (chat'):src.index("desde = args('--desde')")], G)
S, TIP, N, L_, cel, pf, V, slug = (G[k] for k in ('S', 'TIP', 'N', 'L', 'cel', 'pf', 'V', 'slug'))
HP = ROOT + '/juego/quiebres_chat.json'
try: H = json.load(open(HP, encoding='utf-8'))
except Exception: H = {}
T = H.setdefault('t', {}); _ = 0
try: HI = json.load(open(ROOT + '/juego/chats_hist.json', encoding='utf-8'))['t']
except Exception: HI = {}
TP2 = {}
for k, v in HI.items():
    if v.get('tp'): TP2[k.split('|')[0]] = v['tp']
CALL = collections.defaultdict(list)      # celular -> [(fecha, segundos)]
for p in arg('--ll'):
    j = json.load(open(p)); y, m = map(int, j['mes'].split('-'))
    for c, q in j['ll'].items(): CALL[c] += [(dt.date(y, m, x[0]), x[3]) for x in q]
gmin = None
for p in arg('--gen'):
    for r in V(p)[1:]:
        r = [str(x) for x in r] + [''] * 10
        if r[0] != 'voz' or not r[1]: continue
        t = pf(re.sub(r' (\d):', r' 0\1:', r[3])); c = cel(r[9])
        if t and c: CALL[c].append((t.date(), max(0, float(r[4] or 0) / 1000 - 30))); gmin = min(gmin or t.date(), t.date())
DIA = r'(hoy|mañana|lunes|martes|mi[eé]rcoles|jueves|viernes|s[aá]bado|domingo)'
HR = r'\d{1,2}(:\d\d)?\s?(am|pm|a\.\s?m|p\.\s?m|hrs|horas)'
CITA = re.compile(r'(te (llamo|llamar[eé]|escribo|escribir[eé]|contacto|contactar[eé])|agend|cita|coordin|quedamos|nos comunicamos|me comunico)[^.?!\n]{0,60}(\b' + DIA + r'\b|' + HR + r')|\b' + DIA + r'\b[^.?!\n]{0,25}\ba las \d', re.I)
TPL = re.compile(r'te encuentras ocupad|n[uú]mero corporativo|whatsapp personal|continuar[eé] tu atenci[oó]n por|asesora? asignad|escr[ií]beme directamente por aqu|wa\.me/|wa\.link|api\.whatsapp', re.I)
CORP = re.compile(TPL.pattern + r'|corporativ', re.I)
INDAGA = re.compile(r'(motiv|por qu[eé]|para qu[eé]).{0,40}(estudi|carrera)|a qu[eé] te dedicas|trabajas|cu[eé]ntame|te gustar[ií]a', re.I)
LINEA = re.compile(r'est[aá]s? (a[uú]n )?(en l[ií]nea|ah[ií])|sigues (ah[ií]|en l[ií]nea)', re.I)
despide = G.get('despide')
if not despide:
    i = src.index('CIERRE = re.compile'); exec(src[i:src.index('PIDE = re.compile')], G); despide = G['despide']
CMIN = min([z[0] for v in CALL.values() for z in v], default=dt.date.max); n = 0
for s in S:
    m = s['m']; f0 = next((i for i, x in enumerate(m) if x[1] == 'A'), None)
    if f0 is None: continue
    tip = TIP.get(s['ch'], ('', ''))[0] or TP2.get(s['ch'], ''); tn = N(tip); k = '%s|%s' % (s['ch'], s['t0'].strftime('%Y-%m-%d %H:%M'))
    if tn.startswith('NO UT'): T.pop(k, None); continue
    d0 = s['t0'].date()
    if d0 < CMIN and k in T: continue      # sin las llamadas de ese día: se queda el cálculo que ya tenía
    f = ''; txt = '\n'.join(x[2] for x in m if x[1] == 'A'); fin = s['fin'] == 'C'
    q = [z for z in CALL.get(s['ph'], []) if z[0] >= d0]; g = 'P' if tn.startswith('PROG') else 'U' if tn.startswith('UTIL') and 'NEG' not in tn else 'N' if tn.startswith('UTIL NEG') else 'I' if tn.startswith('IT') else '-'
    if fin and g == 'P' and not CITA.search(txt) and not TPL.search(txt) and not any(z[1] >= 120 for z in q): f += 'P'
    pend = None; len_ = lentas1 = 0
    for t, w, x in m[f0:]:
        if w == 'C':
            if pend is None and not despide(x): pend = t
        elif pend is not None:
            if 8 <= pend.hour < 21 and pend.date() == t.date() and (t - pend).total_seconds() >= 600: len_ += 1
            if (t - pend).total_seconds() >= 300: lentas1 += 1
            pend = None
    if len_ >= 2: f += 'L'
    ult = max(i for i, x in enumerate(m) if x[1] == 'A'); post = [x[2] for x in m[ult + 1:] if not despide(x[2])]
    if fin and g == 'I' and (len(post) >= 2 or any('?' in x for x in post)): f += 'C'
    if fin and g in 'PU' and s['ph'] and not q: f += 'S'
    if fin and g == 'I' and s['ph'] and not q and any(x[1] == 'C' for x in m[f0 + 1:]): f += 'N'
    if d0 < CMIN: f = ''.join(z for z in f if z in 'LC')      # de esos días no hay llamadas cargadas: no se puede decir que faltó llamar
    h = ''; nc = run = mx = cort = 0; pc = None; pend = None
    for i, (t, w, x) in enumerate(m):
        if i < f0: continue
        if w == 'C':
            nc += 1; run = 0
            if pend is None and not despide(x): pend = t
        elif w == 'A':
            run += 1; mx = max(mx, run)
            if pc is None and CORP.search(x): pc = nc
            if pend is not None: cort += (t - pend).total_seconds() < 300; pend = None
    pri = next((x[0] for x in m[:f0] if x[1] == 'C'), None); pri = max(pri, s['t0']) if pri else None
    if pc is not None and pc < 3: h += 'c'
    if pri and 8 <= pri.hour < 21 and pri.date() == m[f0][0].date() and (m[f0][0] - pri).total_seconds() >= 600: h += 'f'
    if mx >= 4: h += 'm'
    if LINEA.search(txt): h += 'e'
    if cort >= 2 and not len_ and not lentas1: h += 'r'
    if INDAGA.search(txt): h += 'i'
    if any(m[i][1] == 'A' and m[i - 1][1] == 'A' and (m[i][0] - m[i - 1][0]).total_seconds() >= 1800 for i in range(f0 + 1, len(m))): h += 'v'
    if g == 'P' and 'P' not in f: h += 'k'
    if nc >= 3: h += 'h'
    T[k] = [s['a'][0], g, f, h, len_]; n += 1
hoy = max(k.split('|')[1][:10] for k in T); lim = (dt.date.fromisoformat(hoy) - dt.timedelta(days=62)).isoformat()
for k in [k for k in T if k.split('|')[1][:10] < lim]: del T[k]
H['upd'] = hoy; json.dump(H, open(HP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('chats medidos', n, '| guardados', len(T), '| hasta', hoy, '|', dict(collections.Counter(z for v in T.values() for z in v[2])))

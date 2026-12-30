#!/usr/bin/env python3
"""chats_b2.py v3.1 (29/12/2026 22:16, Christopher: vista y conversaciones solo de los últimos 7 días) · v3 (29/12/2026, Christopher: grupo 🏷️ «Tipificación por corregir», prioridad 3) · v2 (28/12/2026: fecha de creación del lead, llamada y conversación completa con PDF) · Bloque 2 de «Chats Obs»: chats cerrados cuya atención no cumplió lo esperado.
Uso: python3 -I chats_b2.py RAIZ_REPO salida.json --ddc a.json [b.json…] --cht c.json [d.json…] --crm1 A:K.json --crm2 L:S.json --gen A:J.json [--conv conv.json] [--convx conv.xlsx] [--base base.json] [--desde AAAA-MM-DD]
  ddc = mensajes (DIA!B1:M o 🔎DETALLE CHATS) · cht = 🔰CHATTIGO!A1:AG · crm1 = 🔰CRM!A1:K · crm2 = 🔰CRM!L1:S · base = '🧮 CHATS B2'!A1:V (lo ya guardado: se conserva)
  gen = 🔰GENESYS!A1:J (llamadas de los últimos días) · conv = Conversaciones!A1:D del archivo de conversaciones (se conserva lo que ya no está en la descarga)
Reglas (una espera solo cuenta los minutos en que ese asesor estuvo escribiendo ese día: entre su primer y su último mensaje):
  OTRO  se preinscribió con otro asesor en los 10 días siguientes   · PRECIO pidió rebaja y se cerró sin alternativa ni próximo paso
  COMPRA quiso inscribirse o pagar y esperó 30 min o más, o nadie le contestó · SINRESP último mensaje del cliente (pregunta) sin contestar
  LENTO una espera de 30 min o más, o dos de 10 o más · PRIMERA primera respuesta de más de 30 min · DATO dato que contradice lo oficial
  Solo acompañan (no bastan solas): CORP pasó al corporativo antes de 3 respuestas · TIPI la tipificación no cuadra con el chat.
  Grupo 🏷️ (v3): TIPI sola entra con prioridad 3 si el chat terminó con ese asesor y el cliente no avanzó con él. Son casos por revisar, no errores confirmados."""
import json, re, sys, unicodedata, collections, datetime as dt
A = sys.argv; ROOT, OUT = A[1], A[2]
def args(k):
    if k not in A: return []
    i = A.index(k) + 1; r = []
    while i < len(A) and not A[i].startswith('--'): r.append(A[i]); i += 1
    return r
def V(p):
    j = json.load(open(p, encoding='utf-8'))
    if isinstance(j, dict): j = j.get('content', j)
    return j.get('values', []) if isinstance(j, dict) else j
N = lambda s: ' '.join(re.sub(r'[^A-Z ]', ' ', unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().upper()).split())
L = lambda s: ' '.join(unicodedata.normalize('NFD', str(s or '').lower()).encode('ascii', 'ignore').decode().split())
def pf(x):
    for f in ('%Y-%m-%d %H:%M:%S', '%d/%m/%Y %H:%M:%S', '%d/%m/%Y %H:%M', '%Y-%m-%d %H:%M'):
        try: return dt.datetime.strptime(str(x).strip(), f)
        except ValueError: pass
def pdia(x):
    m = re.match(r'(\d+)/(\d+)/(\d{4})', str(x or '')); return dt.date(int(m[3]), int(m[2]), int(m[1])) if m else None
IX = [(a['s'], set(N(a['n']).split()), a['n'], a['sede'], a['d']) for a in json.load(open(ROOT + '/fichas/index.json', encoding='utf-8'))['asesores']]
_c = {}
def slug(n):
    n = N(n)
    if n not in _c:
        t = set(n.split()); b = max(IX, key=lambda x: len(t & x[1])); _c[n] = b if len(t & b[1]) >= min(3, len(b[1])) else None
    return _c[n]
cel = lambda s: (lambda d: d[-9:] if re.fullmatch(r'(51)?9\d{8}', d) else '')(re.sub(r'\D', '', str(s or '')))
# --- mensajes por chat
C = collections.defaultdict(list); vis = set()
for p in args('--ddc'):
    v = V(p); h = [N(x) for x in v[0]]; g = lambda *k: next(i for i, x in enumerate(h) if x in k)
    ic, im, it, ip, ix, iy, ir = g('ID CHAT'), g('ID MENSAJE'), g('FECHA HORA'), g('ID CONTACTO'), g('MENSAJE'), g('TIPO'), g('REMITENTE')
    for r in v[1:]:
        if len(r) <= ir or (r[im] and r[im] in vis): continue
        vis.add(r[im]); t = pf(r[it])
        if t: C[str(r[ic]).strip()].append((t, int(r[im]) if str(r[im]).isdigit() else 0, r[iy].upper(), str(r[ix] or ''), r[ir], r[ip]))
TEL, TIP, FIN = {}, {}, {}
for p in args('--cht'):
    v = V(p); h = [N(x) for x in v[0]]; i1, i2, i3, i4 = h.index('ID CHAT'), h.index('ID'), h.index('TIPIFICACION CHAT'), h.index('ASESOR ASIGNADO')
    for r in v[1:]:
        r = list(r) + [''] * 40; k = str(r[i1]).strip()
        if cel(r[i2]): TEL[k] = cel(r[i2])
        TIP[k] = (str(r[i3]).strip(), N(r[i4]))
crm = {}; a1, a2 = V(args('--crm1')[0]), V(args('--crm2')[0])
if len(a1) < 20000 or abs(len(a1) - len(a2)) > 2: sys.exit('ALTO: la lectura del CRM está incompleta')
for x, y in zip(a1[1:], a2[1:]):
    x = list(x) + [''] * 11; y = list(y) + [''] * 8; k = cel(x[0])
    if not k: continue
    u = slug(y[7]) if y[7] else None
    e = dict(et=str(x[4]).upper(), car=x[3], ori=re.sub(r'^\d+:\s*', '', str(x[8])), can=x[9], pago=pdia(x[7]), pre=pdia(y[4]), up=u, cre=str(y[3]).split(' ')[0])
    if k not in crm or (crm[k]['et'] == 'ENGAGEMENT' and e['et'] != 'ENGAGEMENT'): crm[k] = e
# --- tramos (chat mientras estuvo con un asesor)
S = []
for ch, ms in C.items():
    ms.sort(key=lambda x: (x[0], x[1])); cur = None
    ph = TEL.get(ch) or next((cel(m[5]) for m in ms if m[2] in ('INBOUND', 'MASSIVE') and cel(m[5])), '')
    for t, _, tp, tx, rem, _p in ms:
        if tp == 'NOTIFICATION':
            c = N(tx.split('|')[0]); own = None; es = 0
            if 'HACIA EL AGENTE ' in c: own = c.split('HACIA EL AGENTE ')[-1]; es = 1
            elif 'ASIGNADO A AGENTE ' in c: own = c.split('ASIGNADO A AGENTE ')[-1]; es = 1
            elif 'HACIA LA CAMPAN' in c: es = 2
            if es:
                if cur: cur['fin'] = 'T'; S.append(cur); cur = None
                if es == 1: cur = dict(ch=ch, a=slug(own), own=set(own.split()), t0=t, ph=ph, m=[], fin='C')
            continue
        if not cur: continue
        if tp == 'INBOUND': cur['m'].append((t, 'C', tx))
        elif tp == 'OUTBOUND' and not {'AUTORESPUESTA', 'BOT'} & set(N(rem).split()) and set(N(rem).split()) & cur['own']: cur['m'].append((t, 'A', tx))
    if cur: S.append(cur)
S = [s for s in S if s['a']]
ACT = collections.defaultdict(lambda: [None, None])   # ventana en que el asesor estuvo escribiendo cada día
for s in S:
    for t, w, _ in s['m']:
        if w == 'A':
            q = ACT[(s['a'][0], t.date())]; q[0] = min(q[0] or t, t); q[1] = max(q[1] or t, t)
def espera(a, x, y):
    tot = 0; d = x.date()
    while d <= y.date():
        q = ACT.get((a, d))
        if q: tot += max(0, (min(y, q[1]) - max(x, q[0])).total_seconds())
        d += dt.timedelta(days=1)
    return tot / 60
CIERRE = re.compile(r'^((ok|okey|okay|oki|ya|listo|dale|vale|bueno|bien|esta bien|perfecto|entendido|entiendo|de acuerdo|claro|genial|excelente|conforme|si|no|ninguna|ninguno|nada|nada mas|todo claro|todo bien|igualmente|bendiciones|hasta luego|buenas noches|buen dia|buenas tardes|buenos dias|nos vemos|chau|adios|te aviso|le aviso|lo pensare|mas adelante|luego|despues|otro dia|muy amable|gracias|muchas|mil|por|la|su|tu|informacion|atencion|ayuda|tiempo|srta|señorita|joven) ?)+$')
def despide(x): x = ' '.join(re.sub(r'[^a-z0-9? ]', ' ', L(x)).split()); return not x or bool(CIERRE.match(x))
PIDE = re.compile(r'\?|\bcuant|\bcuando (es|ser|inici|empie|pued)|como (es|ser|hag|pued)|\bdonde (es|qued|pued|pag|esta)|costo|precio|(mas|deseo|recib\w*|busco|envi\w*|dan) (la )?info|llam(a|e|en|as|eme|ame)\b|me (puede|podria|envia|manda|explica)|quisiera|quiero|necesito|deseo')
OBJ = re.compile(r'(algun|hay|mas|otro|un|con|mayor|adicional\w*|extra) (descuento|rebaja|beneficio)|descuento (mas|adicional|extra)|rebaja|\bcar[oa]s?\b|muy alto|es alto|esta alto|elevad|no me alcanza|no alcanza|fuera de mi presupuesto|mi presupuesto|mas (barat|economic|comod)|menos (de )?(s/ ?)?\d{3}|pudiera ser menos|puede ser menos|no cuento con (el dinero|esa cantidad|ese monto|los recursos)|no tengo (dinero|esa cantidad|ese monto|tanto)|es mucho(?! tiempo)|mucho dinero')
ALTER = re.compile(r's/\.? ?\d|\d+ ?%|\d+ soles|semibeca|convenio|fraccion|te llam|puedo llam|una llamada|agend|inicia\w* (con )?tu (inscrip|proceso|postul)|reserv\w+ tu|qued\w+ (en|para)|\ba las \d|mañana|manana')
COMPRA = re.compile(r'(quiero|deseo|quisiera|me gustaria|como) (yo )?(me |poder |puedo |hago (para )?|podria )*(inscrib|matricul|postul|registr)|empezar (el|mi) (proceso|inscrip)|como (es|seria|inicio|empiezo|empezamos).{0,30}(proceso|inscripcion|matricula|postulaci)|donde (pago|deposito|se paga|realizo el pago)|a (donde|que (cuenta|banco)).{0,20}(pag|deposit)|si,? (quiero )?inscr|para inscribirme')
CORP = re.compile(r'numero corporativo|whatsapp personal|asesor\w* personal')
DATOS = [(re.compile(r'(nexus|clases|comien[sz]\w+|empie[sz]\w+|inicia\w*)[^.\n]{0,80}\b0?4 de enero|\b0?4 de enero[^.\n]{0,80}(nexus|clases|comien[sz]|empie[sz]|inicia)'), 'Le dijo que Nexus inicia el 4 de enero (es el 7)'), (re.compile(r'ingreso (es )?directo'), 'Le escribió «ingreso directo» (hay evaluación de admisión)')]
NO = re.compile(r'^NO UT|CAMBIO (A|DE) MODALIDAD|MATRICULAD|MATR ?OTRA UNI|CIERRE DE PERIODO|REINCORPORA|ALUMNO ACTUAL|REGISTRADO POR ERROR|TIRA ?TEL|DO NOT CALL|NO LLAMAR|ASIST\w* (AL? )?EVENTO'); SI = re.compile(r'^NO UT.*(MODALIDAD NO SATISFACE|DATOS INCORRECTOS|SELECCION PREVIA|SIN COBERTURA)')
FAM = re.compile(r'padre|papa\b|mama\b|mami|papi|espos|familia|hij|herman|pareja|consultar')
hm = lambda m: '%d min' % round(m) if round(m) < 60 else '%d h %02d' % divmod(round(m), 60)
corto = lambda x, n=90: (lambda y: y if len(y) <= n else y[:n - 1].rstrip() + '…')(re.sub(r'(\+?51)?\s?9\d{2}\s?\d{3}\s?\d{3}|\S+@\S+|\b\d{8}\b', '[dato]', ' '.join(str(x).split())))
NOMB = {'OTRO': 'Se preinscribió con otro asesor', 'PRECIO': 'Pidió mejor precio y se cerró sin alternativa', 'COMPRA': 'Quería inscribirse y no se atendió a tiempo', 'SINRESP': 'Última pregunta del cliente sin responder', 'LENTO': 'Respuestas lentas en la conversación', 'PRIMERA': 'Primera respuesta tardía', 'DATO': 'Dato por corregir', 'CORP': 'Pasó al corporativo sin indagar', 'TIPI': 'La tipificación no cuadra'}
HACER = {'OTRO': 'Comparar con el chat del otro asesor: qué ofreció que aquí faltó.', 'PRECIO': 'Antes de cerrar: ofrecer otra forma de pago o una llamada y dejar día y hora.', 'COMPRA': 'Atenderlo primero y pasar en el acto a la inscripción.', 'SINRESP': 'Escribirle hoy y responder lo que preguntó.', 'LENTO': 'Responder en menos de 5 min; si está en llamada, avisar «te escribo en un momento».', 'PRIMERA': 'Saludar en menos de 5 min desde que llega el chat.', 'DATO': 'Corregir el dato con el cliente y usar la Biblioteca de Mensajes.', 'CORP': 'Indagar (3 respuestas) antes de pasar al corporativo.', 'TIPI': 'Tipificar lo que realmente dijo el cliente.'}
PESO = {'OTRO': 50, 'PRECIO': 45, 'COMPRA': 45, 'SINRESP': 30, 'LENTO': 20, 'PRIMERA': 20, 'DATO': 15, 'CORP': 5, 'TIPI': 10}
TNOC = re.compile(r'REGISTRADO POR ERROR|DO NOT CALL|NO LLAMAR')
TJUST = re.compile(r'me equivoque|por error|equivocad|no (me )?(llam|escrib|molest)|no (estoy |me encuentro )?interesad|ya no (quiero|deseo)|no deseo|posgrado|maestria|doctorado|titula|bachiller|soy (alumn|estudiante de la continental)|ya me (dieron|informaron)|(les|te|le) aviso|solo (estaba )?(busca|averigu|consult)')
desde = args('--desde')[0] if args('--desde') else '2000'
casos = []; esperan = 0; BASE_ = bool(args('--base')); tot = 0; PORD = collections.Counter()
for s in S:
    if s['t0'].strftime('%Y-%m-%d') < desde: continue
    tip, qt = TIP.get(s['ch'], ('', '')); tn = N(tip); m = s['m']; a = s['a'][0]
    if s['ch'] not in TIP and BASE_: esperan += 1; continue      # aún sin tipificación (llega con el siguiente Avance): entra en la próxima vuelta
    noc = bool(NO.search(tn) and not SI.search(tn))
    if noc and not TNOC.search(tn): continue
    nA = sum(1 for x in m if x[1] == 'A'); nC = len(m) - nA
    if noc:      # «Registrado por Error» o «No llamar» cuando el cliente sí conversó: solo grupo 🏷️
        f0 = next((i for i, x in enumerate(m) if x[1] == 'A'), None); mc = [x[2] for x in m[f0:] if x[1] == 'C'] if f0 is not None else []; c = crm.get(s['ph'])
        if s['fin'] != 'C' or len([x for x in mc if not despide(x)]) < 3 or any('ya eres (o fuiste) estudi' in L(x[2]) for x in m if x[1] == 'A') or TJUST.search(L(' '.join(x[2] for x in m if x[1] == 'C'))): continue
        av = bool(c and c['et'] != 'ENGAGEMENT' and c['up'] and c['up'][0] == a)
        casos.append(dict(id='%s|%s' % (s['ch'], s['t0'].strftime('%Y-%m-%d %H:%M')), ch=s['ch'], t=s['t0'].strftime('%Y-%m-%d %H:%M'), s=a, n=s['a'][4], sede=s['a'][3], ph=s['ph'], ks=['TIPI'], f={'TIPI': '«%s», pero el cliente respondió %d veces' % (tip, len(mc))}, pt=10 + min(10, len(mc)), r=len(mc), tip=tip, et=(c or {}).get('et', ''), car=(c or {}).get('car', ''), can=' · '.join(x for x in ((c or {}).get('can', ''), (c or {}).get('ori', '')) if x),
            pr=round(espera(a, s['t0'], m[f0][0])), mx=0, av=av, mio=True, m=[(t.strftime('%d/%m %H:%M'), k, x) for t, k, x in m])); continue
    if not nA: continue            # chats que nunca atendió: los controla «chats nuevos sin responder»
    tot += 1; PORD[s['t0'].strftime('%Y-%m-%d')] += 1
    f0 = next(i for i, x in enumerate(m) if x[1] == 'A'); r = sum(1 for x in m[f0:] if x[1] == 'C'); F = {}; c = crm.get(s['ph'])
    T = []                                                   # turnos
    for t, w, x in m[f0:]:
        if T and T[-1][0] == w: T[-1][2].append(x); T[-1][3] = t
        else: T.append([w, t, [x], t])
    pr = espera(a, s['t0'], m[f0][0])
    if pr >= 30: F['PRIMERA'] = 'Esperó %s la primera respuesta' % hm(pr)
    W = []; corp = False
    for i, q in enumerate(T):
        if q[0] == 'A':
            if CORP.search(L(' '.join(q[2]))): corp = True
            continue
        if i + 1 < len(T) and not all(despide(x) for x in q[2]): W.append((espera(a, q[1], T[i + 1][1]), q[1], ' '.join(q[2]), corp))
    w = [x for x in W if not x[3]]                            # tras pasar al corporativo la charla sigue fuera de Chattigo
    g = [x for x in w if x[0] >= 10]
    if g and (max(g)[0] >= 30 or len(g) >= 2): F['LENTO'] = ('%d esperas de 10 min o más; la mayor, %s' % (len(g), hm(max(g)[0]))) if len(g) > 1 else 'Una espera de %s' % hm(g[0][0])
    ult = T[-1]; utx = re.sub(r'https?://\S+', '[enlace]', ' '.join(ult[2])); mio = s['fin'] == 'C'
    if ult[0] == 'C' and mio and not despide(utx) and PIDE.search(L(utx)) and not corp and ('?' in utx or not re.search(r'agradezc|gracias', L(ult[2][-1]))): F['SINRESP'] = 'Preguntó «%s» y se cerró sin respuesta' % corto(utx)
    kb = [(i, q) for i, q in enumerate(T) if q[0] == 'C' and COMPRA.search(L(' '.join(q[2]))) and len(' '.join(q[2])) < 220]
    if kb:
        i, q = kb[-1]; es = espera(a, q[1], T[i + 1][1]) if i + 1 < len(T) else None
        cb = any(CORP.search(L(' '.join(z[2]))) for z in T[:i] if z[0] == 'A')
        if not cb and ((es is None and mio) or (es or 0) >= 30): F['COMPRA'] = 'Escribió «%s» y %s' % (corto(' '.join(q[2])), 'nadie le contestó' if es is None else 'esperó %s' % hm(es)); F.pop('SINRESP', None) if es is None else 0
    ko = [i for i, q in enumerate(T) if q[0] == 'C' and OBJ.search(L(' '.join(q[2])))]
    avanza = c and c['et'] != 'ENGAGEMENT' and c['up'] and c['up'][0] == a
    if ko and mio and not avanza:
        i = ko[-1]; resto = L(' '.join(' '.join(q[2]) for q in T[i + 1:] if q[0] == 'A')); rc = sum(1 for q in T[i + 1:] if q[0] == 'C' and not all(despide(x) for x in q[2]))
        if not ALTER.search(resto) and rc == 0 and 'presencial' not in L(' '.join(T[i][2])): F['PRECIO'] = 'Dijo «%s»%s' % (corto(' '.join(T[i][2])), ' y no se le contestó' if not resto else ' y no se le ofreció otra opción ni un próximo paso')
    if c and c['pre'] and c['et'] != 'ENGAGEMENT' and c['up'] and c['up'][0] != a and r >= 3 and mio and 0 <= (c['pre'] - s['t0'].date()).days <= 10:
        F['OTRO'] = 'Se preinscribió el %s con %s%s' % (c['pre'].strftime('%d/%m'), c['up'][4].split()[0], (' y ya es matriculado' if c['et'] == 'MATRICULADO' else ''))
    ta = L(' '.join(x for _, k, x in m if k == 'A'))
    for rx, nm in DATOS:
        if rx.search(ta): F['DATO'] = (F['DATO'] + ' · ' if 'DATO' in F else '') + nm
    ncor = 0; vio = False
    for q in T:
        if q[0] == 'C': ncor += len(q[2])
        elif CORP.search(L(' '.join(q[2]))): vio = True; break
    if vio and ncor < 3 and r >= 1: F['CORP'] = 'Lo pasó al corporativo tras %d respuestas' % ncor
    tc = L(' '.join(x for _, k, x in m if k == 'C'))
    if 'PADRES' in tn and not FAM.search(tc): F['TIPI'] = '«%s», pero no mencionó a su familia' % tip
    elif re.search(r'ABANDONO|NO CONTESTA', tn) and r >= 3 and ult[0] == 'C' and not despide(utx): F['TIPI'] = '«%s», pero el cliente escribió último' % tip
    elif 'NO CONTESTA' in tn and r >= 3: F['TIPI'] = '«%s», pero el cliente respondió %d veces' % (tip, r)
    elif re.search(r'ABANDONO', tn) and r >= 5: F['TIPI'] = '«%s», pero conversó bastante (%d respuestas): revisar si hay una más precisa' % (tip, r)
    if not (set(F) - {'CORP'}): continue
    ks = sorted(F, key=lambda k: -PESO[k]); pt = sum(PESO[k] for k in F) + min(10, r)
    if c and c['et'] != 'ENGAGEMENT' and avanza: pt -= 25      # al final sí avanzó con él
    casos.append(dict(id='%s|%s' % (s['ch'], s['t0'].strftime('%Y-%m-%d %H:%M')), ch=s['ch'], t=s['t0'].strftime('%Y-%m-%d %H:%M'), s=a, n=s['a'][4], sede=s['a'][3], ph=s['ph'], ks=ks, f=F, pt=pt, r=r, tip=tip or 'Sin tipificar', et=(c or {}).get('et', ''), car=(c or {}).get('car', ''), can=' · '.join(x for x in ((c or {}).get('can', ''), (c or {}).get('ori', '')) if x),
        pr=round(pr), mx=round(max([x[0] for x in w], default=0)), av=bool(avanza), mio=mio, m=[(t.strftime('%d/%m %H:%M'), k, x) for t, k, x in m]))
# --- el cliente se preinscribió con otro: también chats de los últimos 10 días que ya no están en la descarga de mensajes
hechos = {c['ch'] for c in casos} | set(C)
try: HI = json.load(open(ROOT + '/juego/chats_hist.json', encoding='utf-8'))['t']
except Exception: HI = {}
corte = max((s['t0'] for s in S), default=dt.datetime.now()).date() - dt.timedelta(days=10)
for k, v in HI.items():
    ch, d = k.split('|'); t0 = pf(d)
    if ch in hechos or not t0 or t0.date() < corte or v.get('e') != 'CERRADO' or not v.get('o') or v.get('r', 0) < 3 or v.get('sr') in ('TRANSF', 'TAF') or ch not in TEL: continue
    tip = TIP.get(ch, (v.get('tp', ''), ''))[0]; tn = N(tip); a = slug(v['a']); c = crm.get(TEL[ch])
    if not a or not c or (NO.search(tn) and not SI.search(tn)) or c['et'] == 'ENGAGEMENT' or not c['pre'] or not c['up'] or c['up'][0] == a[0] or not 0 <= (c['pre'] - t0.date()).days <= 10: continue
    casos.append(dict(id=k, ch=ch, t=d, s=a[0], n=a[4], sede=a[3], ph=TEL[ch], ks=['OTRO'], f={'OTRO': 'Se preinscribió el %s con %s' % (c['pre'].strftime('%d/%m'), c['up'][4].split()[0])}, pt=50 + min(10, v['r']), r=v['r'], tip=tip or 'Sin tipificar', et=c['et'], car=c['car'], can=' · '.join(x for x in (c['can'], c['ori']) if x), pr=round(v.get('pr') or 0), mx=round(max(v.get('g') or [0])), av=False, m=[]))
# --- prioridad: 1 = se pierde el cliente · 2 = tiempos graves o dato equivocado · lo demás solo se cuenta (ya lo mide la ficha)
def prio(c):
    k = set(c['ks'])
    if 'OTRO' in k: return 1
    if c['av']: return 9                 # al final avanzó con él
    if k & {'PRECIO', 'COMPRA', 'SINRESP'}: return 1
    return 2 if ({'LENTO', 'PRIMERA'} <= k or (c['r'] >= 3 and max(c['mx'], c['pr']) >= 60) or 'Nexus' in c['f'].get('DATO', '')) else 3 if 'TIPI' in k and c.get('mio') else 9
limpia = lambda x: re.sub(r'\S+@\S+|https?://\S+|(\+?51)?\s?9\d{2}\s?\d{3}\s?\d{3}|\d{8,}', '[dato]', ' '.join(str(x).replace('*', '').replace('_', '').split()))
ADJ = re.compile(r'^\S*\.(ogg|opus|mp3|m4a|jpe?g|png|webp|gif|mp4|pdf|docx?|xlsx?)$', re.I)
def cola(m):
    R = []
    for t, k, x in m[-5:]:
        x = str(x).strip(); y = '[archivo]' if not x or ADJ.match(x) else limpia(x); R.append('%s %s %s' % (t, '👤 Cliente:' if k == 'C' else '🎧 Asesor:', y if len(y) <= 120 else y[:119] + '…'))
    return '\n'.join(R) or 'Sin mensajes a la mano: buscar el chat en Chattigo.'
ETQ = {'ENGAGEMENT': 'Engagement', 'PREINSCRITO': 'Preinscrito', 'POSTULANTE': 'Postulante', 'INGRESANTE': 'Ingresante', 'MATRICULADO': 'Matriculado'}
est = lambda r: 1 if r == 0 else 2 if r <= 2 else 3 if r <= 5 else 4 if r <= 9 else 5
CAB = ['id', 'fecha', 'asesor', 'sede', 'celular', 'fallas', 'qué pasó', 'qué hacer', 'prioridad', 'puntos', 'respuestas', '1.ª resp', 'espera máx', 'tipificación', 'estado · carrera', 'origen', 'últimos mensajes', '¿corregido?', 'nota', 'lead creado', 'llamada', 'conversación']
def fila(c):
    p = prio(c); ks = c['ks']
    return [c['id'], c['t'], c['n'], c['sede'], c['ph'], ' + '.join(NOMB[k] for k in ks), ' · '.join(c['f'][k] for k in ks), ' '.join(HACER[k] for k in ks[:2]), p, c['pt'], c['r'], c['pr'], c['mx'], c['tip'], ' · '.join(x for x in (ETQ.get(c['et'], c['et'].title()), c['car'].title()) if x) or 'Sin lead en el CRM', c['can'] or '—', cola(c['m']), 'Pendiente', '', '', '', '']
B = {}
if args('--base'):
    for r in V(args('--base')[0]):
        r = [str(x) for x in r] + [''] * 22
        if '|' in r[0]: B[r[0]] = r[:22]
n0 = len(B); notas = 0
nuevos = 0; nrojo = 0; ntip = 0; menores = 0
for c in casos:
    f = fila(c)
    if f[8] == 9: menores += 1; continue
    b = B.get(c['id'])
    if b:
        if not c['m']: continue          # sin mensajes a la mano: vale lo ya guardado
        f[17:22] = b[17:22]
        if int(float(b[8] or 9)) < f[8]: continue
    else: nuevos += 1; nrojo += f[8] == 1; ntip += f[8] == 3
    B[c['id']] = f
for b in B.values():    # estado de hoy en el CRM
    c = crm.get(cel(b[4]))
    if c: b[14] = ' · '.join(x for x in (ETQ.get(c['et'], c['et'].title()), c['car'].title()) if x)
    if c and c['cre']: b[19] = c['cre']
# --- llamada: la conversación más larga con ese celular desde el día del chat hasta 2 días después (duración aproximada)
LL = collections.defaultdict(list); COB = None
for r in (V(args('--gen')[0])[1:] if args('--gen') else []):
    r = [str(x) for x in r] + [''] * 10; t = pf(re.sub(r' (\d):', r' 0\1:', r[3])); k = cel(r[9])
    if not t: continue
    COB = min(COB or t.date(), t.date())
    if k: LL[k].append((t, max(0, round(float(r[4] or 0) / 1000) - 30) if r[0] == 'voz' else 0, r[1].split('; ')[-1], r[7]))
def llamada(k, t0):
    q = [x for x in LL.get(k, []) if 0 <= (x[0].date() - t0.date()).days <= 2]
    ok = [x for x in q if (x[1] >= 60 and not re.search('Buzon|MACHINE', x[3])) or (x[1] >= 10 and any(w and not re.match(r'ININ-|IT ', w) for w in x[3].split('; ')))]
    if ok:
        z = max(ok, key=lambda x: x[1]); a = slug(z[2])
        return '📞 Sí · %s\n%s · %s' % ('%d s' % z[1] if z[1] < 60 else hm(z[1] / 60), a[4].split()[0] if a else ' '.join(z[2].split()[:2]).title(), z[0].strftime('%d/%m %H:%M'))
    return 'No contestó\n%d intento%s' % (len(q), 's' if len(q) > 1 else '') if q else 'Sin llamada'
for b in B.values():
    t0 = pf(b[1])
    if not b[4]: b[20] = 'Sin celular'
    if COB and t0.date() >= COB and b[4]:
        n = llamada(cel(b[4]), t0)
        if not (b[20].startswith('📞') and not n.startswith('📞')): b[20] = n
filas = sorted(B.values(), key=lambda b: b[1], reverse=True)
json.dump(dict(cab=CAB, filas=filas, tot=tot, menores=menores, nuevos=nuevos, dias=dict(PORD)), open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)
print('chats revisados', tot, '| casos en la base', len(filas), '| antes', n0, '| nuevos', nuevos, '(🔴 %d · 🏷️ %d)' % (nrojo, ntip), '| avisos menores', menores)
if len(filas) < n0 or (args('--base') and not n0): sys.exit('ALTO: la base saldría más chica')

print('sin tipificar todavía', esperan, '(entran en la próxima vuelta)')
print('mensajes leídos hasta', max(x[0] for m in C.values() for x in m).strftime('%d/%m %H:%M'))
if not args('--xlsx'): sys.exit()
# ==== BLOQUE 2 (render v3, 29/12/2026) · mismo código en sync/chats_b2.py y obs_v12.py ====
B2_N = 450                                                  # filas reservadas (las que sobran van ocultas)
CONV = 'https://docs.google.com/spreadsheets/d/1uoEF_e2bnrUh_b2iyczah8rNi-TQRxKo8WSt3QYN_fI/'; CONV_GID = 1666948145      # archivo con las conversaciones completas
B2_HEAD = ('', 'Qué falló (evidencia)', 'Chat (toca para leerlo)', 'Asesor · qué hacer', 'Utilidad', 'Prioridad', '1.ª resp. asesor', 'Espera máx.', 'Fecha y hora', 'Tipificación del chat', 'Celular', 'Canal · origen del lead', 'Estado hoy · carrera', 'Creación del lead', 'Llamada · duración aprox.', 'Cómo terminó el chat (últimos mensajes)')
def b2_vista(filas, hoy):
    import datetime as D
    lim = (hoy - D.timedelta(days=7)).isoformat(); num = lambda x: int(float(x or 0))
    lt = lim      # 30/12/2026 (Christopher): el Bloque 2 muestra solo los últimos 7 días
    F_ = [f for f in filas if f[1][:10] >= (lt if num(f[8]) == 3 else lim)]
    F_.sort(key=lambda f: (f[1], num(f[9])), reverse=True); F_.sort(key=lambda f: num(f[8]))
    return F_[:B2_N], len(F_)
def b2_pinta(ws, r0, filas, total, sello):
    """Escribe el bloque desde la fila r0: título, resumen, encabezado y B2_N filas. Devuelve (primera, última con datos)."""
    import collections as K
    from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
    from openpyxl.worksheet.datavalidation import DataValidation
    from openpyxl.cell.rich_text import CellRichText, TextBlock
    from openpyxl.cell.text import InlineFont
    PF = lambda c: PatternFill('solid', fgColor=c); FT = lambda s, b=False, c='111B21': Font(name='Lexend', size=s, bold=b, color=c)
    t_ = Side(style='thin', color='D7DCE1'); BX = Border(top=t_, bottom=t_, left=t_, right=t_); CO = 'ABCDEFGHIJKLMNOP'
    hm = lambda m: '%d min' % m if m < 60 else '%d h %02d' % (m // 60, m % 60); num = lambda x: int(float(x or 0)); est = lambda r: 1 if r == 0 else 2 if r <= 2 else 3 if r <= 5 else 4 if r <= 9 else 5
    pend = filas; p1 = sum(num(f[8]) == 1 for f in pend); p3 = sum(num(f[8]) == 3 for f in pend)
    fe = sorted(f[1][:10] for f in filas); dm = lambda d: d[8:10] + '/' + d[5:7]
    for k in range(3):
        for x in CO: ws[f'{x}{r0 + k}'].fill = PF('F4F6FA')
    ws.merge_cells(f'B{r0}:O{r0}'); c = ws[f'B{r0}']; c.font = FT(12, True, '0E2240'); c.alignment = Alignment(vertical='bottom'); c.border = Border(bottom=Side(style='medium', color='E8B84A'))
    c.value = '🅱 Bloque 2 · Casos por corregir · %d casos%s · 🔴 %d · 🟠 %d · 🏷️ %d' % (len(filas), ' del %s al %s' % (dm(fe[0]), dm(fe[-1])) if fe else '', p1, len(pend) - p1 - p3, p3)
    ws.row_dimensions[r0].height = 24; ws[f'Z{r0}'] = 'B2S'
    q = K.Counter(f[2] for f in pend if num(f[8]) == 1).most_common(5)
    ws.merge_cells(f'B{r0 + 1}:O{r0 + 1}'); c = ws[f'B{r0 + 1}']; c.fill = PF('FFF7DD'); c.font = FT(9.5, False, '3B4A54'); c.alignment = Alignment(wrap_text=True, vertical='center', indent=1)
    c.value = ('🔴 = se pudo perder al cliente (precio sin alternativa, quería inscribirse, pregunta sin responder, se fue con otro asesor) · 🟠 = esperas graves o dato equivocado · 🏷️ = tipificación por corregir (la etiqueta no cuadra con lo que escribió el cliente; revisar). Solo chats de los últimos 7 días. La espera cuenta solo mientras el asesor estaba escribiendo ese día.\n'
               'Toca el N.º de chat para leer la conversación completa; arriba de cada una está «📄 Descargar PDF». Llamada = la más larga desde el día del chat hasta 2 días después. Más 🔴: %s. Actualizado %s.' % (', '.join('%s (%d)' % z for z in q) or 'ninguno', sello))
    ws.row_dimensions[r0 + 1].height = 54; ws[f'Z{r0 + 1}'] = 'B2T'
    h = r0 + 2
    for x, v in zip(CO, B2_HEAD):
        c = ws[f'{x}{h}']; c.value = v; c.fill = PF('0E2240'); c.font = FT(9, True, 'FFFFFF'); c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True)
    ws.row_dimensions[h].height = 26; ws[f'Z{h}'] = 'B2H'
    SD = {'HYO': ('FFF1B8', '5C4500'), 'MIR': ('D6E6FF', '0B3A75')}
    for k in range(B2_N):
        i = h + 1 + k; ws[f'Z{i}'] = 'B2'; ws.row_dimensions[i].height = 84
        if k >= len(filas):
            for x in CO: ws[f'{x}{i}'].fill = PF('F4F6FA')
            ws.row_dimensions[i].hidden = True; continue
        f = filas[k]; p = num(f[8]); col, bg = ('B3261E', 'FDECEA') if p == 1 else ('5B3A9E', 'F1EEFB') if p == 3 else ('C77700', 'FFF4E0'); f = list(f) + [''] * (22 - len(f))
        v = ('🔴' if p == 1 else '🏷️' if p == 3 else '🟠', f[5] + '\n' + f[6], ('=HYPERLINK("%sedit#gid=%d&range=%s","💬 Ver chat"&CHAR(10)&"%s")' % (CONV, CONV_GID, f[21], f[0].split('|')[0]) if f[21] else num(f[0].split('|')[0])), '%s · %s\n👉 %s' % (f[2], f[3], f[7]), '★' * est(num(f[10])) + '☆' * (5 - est(num(f[10]))), '1 · Hoy' if p == 1 else '3 · Tipificación' if p == 3 else '2 · Semana',
             hm(num(f[11])), hm(num(f[12])), '%s %s' % (dm(f[1]), f[1][11:16]), f[13], num(f[4]) or '—', f[15], f[14], f[19] or '—', f[20] or '—', f[16])
        for x, y in zip(CO, v):
            c = ws[f'{x}{i}']; c.value = ("'" + y if isinstance(y, str) and y[:1] in ('=', '+') and not y.startswith('=HYPERLINK(') else y); c.fill = PF('FFFFFF'); c.border = BX; c.font = FT(9, x in 'BD', '3B4A54'); lf = x in 'BDJLMOP'
            c.alignment = Alignment(vertical='center', horizontal='left' if lf else 'center', indent=1 if lf else 0, wrap_text=True)
        for x, q0, q1, cc_ in (('B', f[5], f[6], col), ('D', '%s · %s' % (f[2], f[3]), '👉 ' + f[7], '5C4500' if f[3] == 'HYO' else '0B3A75')):
            ws[f'{x}{i}'].value = CellRichText(TextBlock(InlineFont(rFont='Lexend', sz=9.5, b=True, color=cc_), q0 + '\n'), TextBlock(InlineFont(rFont='Lexend', sz=9, color='3B4A54'), q1))
        ws[f'B{i}'].fill = PF(bg); ws[f'F{i}'].fill = PF(bg); ws[f'F{i}'].font = FT(9, True, col)
        b_, g_ = SD.get(f[3], ('FFFFFF', '111B21')); ws[f'D{i}'].fill = PF(b_); ws[f'E{i}'].font = FT(11, num(f[10]) >= 6, '000000')
        if num(f[12]) >= 30: ws[f'H{i}'].font = FT(9, True, 'B3261E')
        if num(f[11]) >= 30: ws[f'G{i}'].font = FT(9, True, 'B3261E')
        if f[21]: ws[f'C{i}'].font = Font(name='Lexend', size=9, bold=True, color='1A73E8', underline='single')
        si = f[20].startswith('📞'); ws[f'O{i}'].fill = PF('E8F6EE' if si else 'FFFFFF'); ws[f'O{i}'].font = FT(9, si, '1E8E5A' if si else '667781'); ws[f'O{i}'].alignment = Alignment(vertical='center', horizontal='center', wrap_text=True)
        ws[f'P{i}'].font = FT(8.5, False, '3B4A54'); ws[f'Y{i}'] = f[0]
    return h + 1, h + len(filas)

# ==== CONVERSACIONES COMPLETAS (archivo privado «CGO · Conversaciones de casos por corregir») ====
def conv_filas(ms):      # (fecha, id, tipo, texto, remitente) → (fecha, quién, clase, texto)
    o = []
    for t, _, tp, tx, rem, *_r in ms:
        x = str(tx or '').strip(); n = set(N(rem).split())
        if tp == 'NOTIFICATION':
            c = N(x.split('|')[0]); d = re.split(r'(?i)hacia el agente |asignado a agente ', x.split('|')[0])
            if len(d) > 1: a = slug(d[-1]); o.append((t, 'Sistema', 'N', '➡️ El chat pasó a ' + (a[4].split()[0] if a else d[-1].strip().title())))
            elif 'HACIA LA CAMPAN' in c: o.append((t, 'Sistema', 'N', '➡️ Se envió a la bandeja del equipo para asignarlo'))
        elif tp in ('INBOUND', 'OUTBOUND', 'MASSIVE'):
            y = '📎 Archivo adjunto' if not x or ADJ.match(x) else x
            if tp == 'INBOUND': o.append((t, '👤 Cliente', 'C', y))
            elif tp == 'MASSIVE': o.append((t, '📣 Envío masivo', 'B', y))
            elif {'AUTORESPUESTA', 'BOT'} & n: o.append((t, '🤖 Automático', 'B', y))
            else: a = slug(rem); o.append((t, '🎧 ' + (a[4].split()[0] if a else ' '.join(str(rem).split()[:2]).title()), 'A', y))
    return o
if args('--convx'):
    from openpyxl import Workbook as WB
    from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
    G = collections.defaultdict(dict)                     # chat → {(fecha, clase, texto): quién}
    for p in args('--conv'):
        for r in V(p):
            r = [str(x) for x in r] + [''] * 4; q = r[0].split('|')
            if len(q) == 4 and q[0] == 'M': G[q[1]][(q[2], q[3], r[3])] = r[2].split('\n')[0]
    hoy = dt.datetime.now(dt.timezone(dt.timedelta(hours=-5))).date(); VS, _n = b2_vista(filas, hoy); quiero = {f[0].split('|')[0] for f in VS}
    for ch in quiero & set(C):
        a0 = min(m[0] for m in C[ch]).strftime('%Y-%m-%d %H:%M:%S')
        for k in [k for k in G[ch] if k[0] >= a0]: del G[ch][k]          # manda la descarga nueva; lo anterior se conserva
        for t, w, k, x in conv_filas(C[ch]): G[ch][(t.strftime('%Y-%m-%d %H:%M:%S'), k, x.strip())] = w
    wc = WB(); ws = wc.active; ws.title = 'TMPCONV'
    for k, v in {'A': 4, 'B': 17, 'C': 21, 'D': 92}.items(): ws.column_dimensions[k].width = v
    PF = lambda c: PatternFill('solid', fgColor=c); FT = lambda s, b=False, c='111B21', u=None: Font(name='Lexend', size=s, bold=b, color=c, underline=u)
    LN = Border(bottom=Side(style='thin', color='E3E7EB')); AL = lambda h='left', w=True: Alignment(horizontal=h, vertical='top', wrap_text=w, indent=0)
    def pon(i, x, v, f, bg, al=None):
        c = ws[f'{x}{i}']; c.fill = PF(bg); c.font = f; c.alignment = al or AL(); c.border = LN
        if isinstance(v, str) and v[:1] == '=' and not v.startswith('=HYPERLINK('): v = ' ' + v
        c.value = v
    ws['A1'] = 'T'; ws['B1'] = '💬 Conversaciones completas de los casos por corregir'; ws['B1'].font = FT(14, True, '0E2240')
    ws['A2'] = 'T'; ws['B2'] = 'Se abre desde Chats Obs → Bloque 2, tocando el N.º de chat. Tiene datos de clientes: no lo compartas fuera del equipo.'; ws['B2'].font = FT(9, False, '667781')
    dentro = {f[0] for f in VS}
    for f in filas:
        if f[0] not in dentro: f[21] = ''          # fuera de los 7 días: su conversación ya no está en el archivo
    i = 4; sin = 0
    for f in VS:
        ch = f[0].split('|')[0]; t0 = pf(f[1]); lim = (t0 - dt.timedelta(days=3)).strftime('%Y-%m-%d %H:%M:%S')
        M = sorted((k, w) for k, w in G.get(ch, {}).items() if k[0] >= lim)
        if not M: sin += 1; f[21] = ''; continue
        ini = i; p = str(f[8]) == '1'; q3 = str(f[8]) == '3'; col, bg = ('B3261E', 'FDECEA') if p else ('5B3A9E', 'F1EEFB') if q3 else ('C77700', 'FFF4E0'); fin_ = i + 9 + len(M)
        for x in 'BCD': pon(i, x, None, FT(12, True, 'FFFFFF'), col, AL(w=False))
        ws[f'B{i}'] = '%s Chat %s · %s · %s' % ('🔴' if p else '🏷️' if q3 else '🟠', ch, f[2], f[3]); ws[f'A{i}'] = 'H|' + f[0]
        pdf = CONV + 'export?format=pdf&gid=%d&range=B%d:D%d&size=A4&portrait=true&fitw=true&gridlines=false&sheetnames=false&printtitle=false&fzr=false' % (CONV_GID, ini, fin_)
        U = num0 = lambda x: int(float(x or 0))
        for lb, v in (('PDF', '=HYPERLINK("%s","📄 Descargar PDF de esta conversación")' % pdf), ('Fecha del chat', t0.strftime('%d/%m/%Y %H:%M') + ' · 1.ª respuesta: %s · espera máxima: %s' % (hm(U(f[11])), hm(U(f[12])))),
                      ('Cliente', '%s · %s' % (f[4] or 'sin celular', f[14])), ('Creación del lead', '%s · %s' % (f[19] or 'sin lead en el CRM', f[15])), ('Tipificación', f[13]), ('Llamada', (f[20] or 'Sin dato').replace('\n', ' · ')),
                      ('Qué falló', f[5] + '\n' + f[6]), ('Qué hacer', f[7])):
            i += 1; ws[f'A{i}'] = 'I'; z = lb == 'Qué falló'; pon(i, 'B', lb, FT(9, True, '667781'), 'F4F6FA'); pon(i, 'C', None, FT(9), 'F4F6FA')
            pon(i, 'D', v, FT(10, True, '1A73E8', 'single') if lb == 'PDF' else FT(10, z, col if z else '111B21'), bg if z else 'F4F6FA')
        i += 1; ws[f'A{i}'] = 'I'
        for x, v in (('B', 'Fecha y hora'), ('C', 'Quién'), ('D', 'Mensaje')): pon(i, x, v, FT(9, True, 'FFFFFF'), '0E2240')
        esp = None
        for (t, k, x), w in M:
            i += 1; ws[f'A{i}'] = 'M|%s|%s|%s' % (ch, t, k); tt = pf(t); dem = ''
            if k == 'C' and esp is None and not despide(x): esp = tt
            elif k == 'A':
                if esp and (tt - esp).total_seconds() >= 600: dem = '\n⏱ %s después' % (hm((tt - esp).total_seconds() / 60) if (tt - esp).days < 1 else '%d día%s' % ((tt - esp).days, 's' if (tt - esp).days > 1 else ''))
                esp = None
            b = {'C': 'FFFFFF', 'A': 'E7F8E4', 'B': 'F1EEFB', 'N': 'FFF9E3'}[k]; fg = '667781' if k in 'BN' else '111B21'
            pon(i, 'B', tt.strftime('%d/%m %H:%M'), FT(8.5, False, '667781'), b); pon(i, 'C', w + dem, FT(9, True, 'B3261E' if dem else {'C': '0B6E99', 'A': '1E8E5A'}.get(k, '667781')), b); pon(i, 'D', x[:4000], FT(9 if k in 'BN' else 10, False, fg), b)
        f[21] = 'B%d:D%d' % (ini, i); i += 3
        assert fin_ == i - 3, (fin_, i - 3)
    wc.save(args('--convx')[0]); NC = i
    print('conversaciones', len(VS) - sin, '| sin mensajes a la mano', sin, '| filas', NC)
    R4 = lambda sid, b: dict(sheetId=sid, startRowIndex=0, endRowIndex=b, startColumnIndex=0, endColumnIndex=4)
    print('PEDIDO_CONV', json.dumps([{'updateSheetProperties': {'properties': dict(sheetId=CONV_GID, gridProperties=dict(rowCount=NC + 5, columnCount=4)), 'fields': 'gridProperties.rowCount,gridProperties.columnCount'}},
        {'copyPaste': {'source': R4(333, NC), 'destination': R4(CONV_GID, NC), 'pasteType': 'PASTE_NORMAL'}}, {'autoResizeDimensions': {'dimensions': dict(sheetId=CONV_GID, dimension='ROWS', startIndex=0, endIndex=NC)}}, {'deleteSheet': dict(sheetId=333)}]))
    json.dump(dict(cab=CAB, filas=filas, tot=tot, menores=menores, nuevos=nuevos, dias=dict(PORD)), open(OUT, 'w', encoding='utf-8'), ensure_ascii=False)

from openpyxl import Workbook
wb = Workbook(); w = wb.active; w.title = 'TMPB2V'
for k, v in {'A': 6, 'B': 50, 'C': 12, 'D': 50, 'E': 11, 'F': 15, 'G': 11, 'H': 11, 'I': 13, 'J': 30, 'K': 13, 'L': 28, 'M': 30, 'N': 13, 'O': 24, 'P': 90}.items(): w.column_dimensions[k].width = v
ahora = dt.datetime.now(dt.timezone(dt.timedelta(hours=-5))); vis_, n_ = b2_vista(filas, ahora.date()); a_, b_ = b2_pinta(w, 1, vis_, n_, ahora.strftime('%d/%m %H:%M'))
w2 = wb.create_sheet('TMPB2D'); w2.append(CAB)
for f in filas: w2.append([f[0], f[1]] + [("'" + x if isinstance(x, str) and x[:1] in ('=', '+') else x) for x in f[2:]])
wb.save(args('--xlsx')[0]); print('vista', len(vis_), 'de', n_, '| filas de la vista', 3 + B2_N, '| filas de la base', len(filas) + 1)
print('casos a la vista: 🔴', sum(str(f[8]) == '1' for f in vis_), '🟠', sum(str(f[8]) == '2' for f in vis_), '🏷️', sum(str(f[8]) == '3' for f in vis_), '| más 🔴:', ', '.join('%s %d' % z for z in collections.Counter(f[2] for f in vis_ if str(f[8]) == '1' ).most_common(4)))
if args('--hoja'):      # pedido listo para update_spreadsheet: cambiar 111 y 222 por los sheetId de las dos copias (TMPB2V y TMPB2D)
    z = [i for i, r in enumerate(V(args('--hoja')[0])) if len(r) > 25 and r[25] == 'B2S']
    if len(z) != 1: sys.exit('ALTO: «Chats Obs» no tiene el Bloque 2; no pegar la vista')
    z = z[0]; G = 826725031; BS = 2026122802; n = len(filas) + 1; R = lambda sid, a, b, c: dict(sheetId=sid, startRowIndex=a, endRowIndex=b, startColumnIndex=0, endColumnIndex=c)
    dim = lambda a, b, p, f: {'updateDimensionProperties': {'range': dict(sheetId=G, dimension='ROWS', startIndex=a, endIndex=b), 'properties': p, 'fields': f}}
    q = [{'copyPaste': {'source': R(111, 0, 3 + B2_N, 26), 'destination': R(G, z, z + 3 + B2_N, 26), 'pasteType': 'PASTE_NORMAL'}}]
    q.append({'setDataValidation': {'range': dict(sheetId=G, startRowIndex=z + 3, endRowIndex=z + 3 + B2_N, startColumnIndex=13, endColumnIndex=14)}})
    if vis_: q.append(dim(z + 3, z + 3 + len(vis_), dict(hiddenByUser=False, pixelSize=112), 'hiddenByUser,pixelSize'))
    if len(vis_) < B2_N: q.append(dim(z + 3 + len(vis_), z + 3 + B2_N, dict(hiddenByUser=True), 'hiddenByUser'))
    q += [{'copyPaste': {'source': R(222, 0, n, 22), 'destination': R(BS, 0, n, 22), 'pasteType': 'PASTE_VALUES'}}, {'deleteSheet': dict(sheetId=111)}, {'deleteSheet': dict(sheetId=222)}]
    print('PEDIDO', json.dumps(q))

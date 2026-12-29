#!/usr/bin/env python3
"""Comparativo semanal de patrones de chats (lunes a domingo).
Uso: patrones_semana.py <repo> <base.json> <crm1.json> <crm2.json> [AAAA-MM-DD]
Sin fecha: la última semana completa. No imprime celulares ni nombres de clientes."""
import sys, json, re, statistics as st
from datetime import date, datetime, timedelta, timezone
from collections import Counter, defaultdict

repo, fb, f1, f2 = sys.argv[1:5]
hoy = date.fromisoformat(sys.argv[5]) if len(sys.argv) > 5 else (datetime.now(timezone.utc) - timedelta(hours=5)).date()
L0 = hoy - timedelta(days=hoy.weekday() + 7)                      # lunes de la última semana completa
SEM = [L0 - timedelta(days=7 * k) for k in range(4, -1, -1)]      # 5 semanas para tener contexto
SEM = [s for s in SEM if s >= date(2026, 11, 30)]
lun = lambda d: d - timedelta(days=d.weekday())
V = lambda p: json.load(open(p, encoding='utf-8'))['values']
cel = lambda x: re.sub(r'\D', '', str(x or ''))[-9:]
def pd(x):
    x = str(x or '')
    m = re.match(r'(\d{4})-(\d\d)-(\d\d)', x)
    if m: return date(*map(int, m.groups()))
    m = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', x)
    if m: return date(int(m[3]), int(m[2]), int(m[1]))
def alto(m): print('ALTO', m); sys.exit(1)

# 1) CRM: leads, PRE y MAT por semana
a, b = V(f1), V(f2)
if len(a) < 10000 or abs(len(a) - len(b)) > 5: alto('CRM incompleto %d/%d' % (len(a), len(b)))
def ix(h, t):
    for i, c in enumerate(h):
        if str(c).strip().upper() == t.upper(): return i
    alto('falta la columna ' + t)
iC, iF, iM = ix(a[0], 'CELULAR'), ix(a[0], 'ESTADO FUNNEL'), ix(a[0], 'Fecha de pago matricula')
iN, iP = ix(b[0], 'FECHA DE CREACIÓN'), ix(b[0], 'Fecha registro resultado creación APEC')
g = lambda r, i: r[i] if i < len(r) else ''
crm = {k: Counter() for k in SEM}; pre = {}
for x, y in zip(a[1:], b[1:]):
    n, p, m = pd(g(y, iN)), pd(g(y, iP)), pd(g(x, iM))
    if n and lun(n) in crm: crm[lun(n)]['leads'] += 1
    if p and 'engagement' not in g(x, iF).lower():
        if lun(p) in crm: crm[lun(p)]['pre'] += 1
        c = cel(g(x, iC)); pre[c] = max(p, pre.get(c, p))
    if m and lun(m) in crm: crm[lun(m)]['mat'] += 1

# 2) Chats y primera respuesta
H = json.load(open(repo + '/juego/chats_hist.json', encoding='utf-8'))
ch = {k: [] for k in SEM}; cha = defaultdict(Counter)
for c in H['t'].values():
    d = pd(c.get('d'))
    if d and lun(d) in ch and c.get('pr') is not None: ch[lun(d)].append(c)   # chats que el asesor respondió

# 3) Casos del Bloque 2
B = V(fb); h = B[0]
if len(B) < 100: alto('base del Bloque 2 incompleta %d' % len(B))
j = {k: ix(h, k) for k in ('id', 'fecha', 'asesor', 'celular', 'fallas', 'prioridad')}
cs = {k: [] for k in SEM}
for r in B[1:]:
    d = pd(g(r, j['fecha']))
    if d and lun(d) in cs: cs[lun(d)].append(r)

pc = lambda n, d: '—' if not d else ('%.1f' % (100 * n / d)).replace('.', ',')
f = lambda x: ('%.1f' % x).replace('.', ',')
print('chats leídos hasta', H.get('ab') or H.get('upd'), '| semana', L0.strftime('%d/%m'), 'a', (L0 + timedelta(6)).strftime('%d/%m'))
print('\nTABLA 1 · beneficio')
print('| Semana | Leads | PRE | PRE x100 | MAT | MAT x100 | Chats | 3+ resp. | 1.ª resp. mediana | 30 min o más | 🔴 | 🔴 x100 chats 3+ | 🔴 que luego se preinscribieron |')
print('|' + '---|' * 13)
for k in SEM:
    c = crm[k]; T = ch[k]; t3 = [x for x in T if (x.get('r') or 0) >= 3]
    pr = [x['pr'] for x in T]
    red = [r for r in cs[k] if str(g(r, j['prioridad'])) == '1']
    rec = sum(1 for r in red if pre.get(cel(g(r, j['celular']))) and pre[cel(g(r, j['celular']))] >= pd(g(r, j['fecha'])))
    print('| %s | %d | %d | %s | %d | %s | %d | %d | %s min | %s %% | %d | %s | %d |' % (k.strftime('%d/%m'), c['leads'], c['pre'], pc(c['pre'], c['leads']), c['mat'], pc(c['mat'], c['leads']),
        len(T), len(t3), f(st.median(pr)) if pr else '—', pc(sum(p >= 30 for p in pr), len(pr)), len(red), pc(len(red), len(t3)), rec))
print('\nTABLA 2 · patrones (casos y casos por cada 100 chats con 3+ respuestas)')
F = {k: Counter(x.strip() for r in cs[k] for x in g(r, j['fallas']).split(' + ') if x.strip()) for k in SEM}
N3 = {k: sum((x.get('r') or 0) >= 3 for x in ch[k]) for k in SEM}
print('| Patrón | ' + ' | '.join(k.strftime('%d/%m') for k in SEM) + ' |'); print('|' + '---|' * (len(SEM) + 1))
for p, _ in sum(F.values(), Counter()).most_common():
    print('| %s | %s |' % (p, ' | '.join('%d (%s)' % (F[k][p], pc(F[k][p], N3[k])) for k in SEM)))
print('Nota: «La tipificación no cuadra» y «Dato por corregir» solo se comparan bien desde la semana del 21/12: el grupo 🏷️ empezó el 29/12 y mira los últimos 10 días.')
print('\nTABLA 3 · por asesor, última semana (anterior): casos, 🔴 y falla principal')
u, an = SEM[-1], SEM[-2] if len(SEM) > 1 else None
A = {k: defaultdict(list) for k in SEM}
for k in SEM:
    for r in cs[k]: A[k][g(r, j['asesor'])].append(r)
rj = lambda q: sum(str(g(r, j['prioridad'])) == '1' for r in q)
print('| Asesor | Casos | 🔴 | Principal |'); print('|---|---|---|---|')
for n, q in sorted(A[u].items(), key=lambda z: (-rj(z[1]), -len(z[1]))):
    w = A[an][n] if an else []
    m = Counter(x.strip() for r in q for x in g(r, j['fallas']).split(' + ')).most_common(1)[0]
    print('| %s | %d (%d) | %d (%d) | %s (%d) |' % (n, len(q), len(w), rj(q), rj(w), m[0], m[1]))
print('\nPARA LEER · ids 🔴 de la última semana por asesor (máx. 3, solo uso interno)')
for n, q in sorted(A[u].items()):
    r3 = [g(r, j['id']).split('|')[0] for r in q if str(g(r, j['prioridad'])) == '1'][:3]
    if r3: print(n, ' '.join(r3))

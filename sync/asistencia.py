#!/usr/bin/env python3
"""asistencia.py <get_values_H.json> [salida]  ->  juego/asistencia.json

Lee la pestaña 🗓️H (archivo I, rango A1:V…, 3 columnas por día: estado · asesor · 🕘 hora)
y arma el calendario de asistencia del mes por asesor para la Ficha (Puntualidad).
Solo se publica estado + hora de conexión (sin otros datos).
"""
import json, sys, re, unicodedata, datetime as dt, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = json.load(open(sys.argv[1], encoding='utf-8'))
if isinstance(src, list): src = json.loads(src[0]['text'])
V = src['values']
out_p = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, 'juego', 'asistencia.json')

def norm(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z ]', ' ', s).split()

idx = json.load(open(os.path.join(ROOT, 'fichas', 'index.json'), encoding='utf-8'))
ASE = [(set(norm(a['n'])), a['s']) for a in idx['asesores']]
def slug(nombre):
    t = set(norm(nombre))
    if len(t) < 2: return None
    best = max(ASE, key=lambda a: len(a[0] & t))
    return best[1] if len(best[0] & t) >= min(3, len(t)) else None

hoy = dt.date.today()
anio = hoy.year
g = lambda r, j: str((V[r] if r < len(V) else []) [j] if j < len(V[r] if r < len(V) else []) else '').strip()
A = {}
r = 0
while r < len(V):
    if g(r, 0) == 'Fecha':
        fechas = {}
        for k in range(7):
            c = 1 + 3 * k; f = g(r, c)
            m = re.match(r'(\d{1,2})/(\d{1,2})', f)
            if m:
                mm = int(m.group(2)); y = anio - 1 if (mm == 12 and hoy.month == 1) else anio
                fechas[c] = dt.date(y, mm, int(m.group(1)))
        blk = None; rr = r + 1
        while rr < len(V):
            a0 = ' '.join(norm(g(rr, 0)))
            if a0.startswith('turno m'): blk = 'M'
            elif a0.startswith('turno t'): blk = 'T'
            elif a0.startswith('comida'):
                if blk == 'T': break
                blk = None; rr += 1; continue
            elif g(rr, 0) == 'Fecha' or a0.startswith('dia semana'): break
            if blk:
                for c, f in fechas.items():
                    nom = g(rr, c + 1); s = slug(nom) if nom else None
                    if not s or f > hoy: continue
                    est = g(rr, c); h = g(rr, c + 2)
                    if not est and not h: continue
                    A.setdefault(s, {})[f.isoformat()] = {'t': blk, 'e': est or ('Sin registro' if f < hoy else ''), 'h': h}
            rr += 1
        r = rr
    else:
        r += 1

mes = hoy.strftime('%Y-%m')
res = {}
for s, dias in A.items():
    L = [dict(f=f, **x) for f, x in sorted(dias.items()) if f.startswith(mes)]
    if L: res[s] = L
json.dump({'upd': dt.datetime.now().strftime('%d/%m %H:%M'), 'mes': mes, 'tol': {'M': '08:06', 'T': '11:06'}, 'a': res},
          open(out_p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('asesores', len(res), 'dias', sum(len(x) for x in res.values()))

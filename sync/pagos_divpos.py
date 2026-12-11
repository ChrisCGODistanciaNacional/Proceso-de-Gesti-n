#!/usr/bin/env python3
"""Concurso CGO · pagos de admisión por asesor y por día (regla de Christopher, 11/12/2026 14:55):
fuente = Drive DIV-POS (archivo II) pestaña ✅DIV/POS SUPER: columna «Fecha de POS» (día del pago de admisión)
y solo las filas con «Dto.» = S/100; cuenta por «Asesor» (el asesor que preinscribió).
El archivo I (supervisión) ya lo resume en la pestaña oculta '🏆CONCURSO'!A2:C (QUERY sobre IMPORTRANGE de II):
A asesor · B fecha (d/m/aaaa) · C cantidad. Esta lectura es pequeña y se hace en cada corte.
Uso: python3 sync/pagos_divpos.py lectura.json "dd/mm hh:mm"   (lectura = get_values de '🏆CONCURSO'!A2:C1500)
→ juego/pagos.json  {upd, fuente, a: {slug: {AAAA-MM-DD: n}}}"""
import json, sys, re, os, unicodedata
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
nz = lambda s: re.sub(r'\s+', ' ', re.sub(r'[^a-z ]', '', unicodedata.normalize('NFD', (s or '').lower()).encode('ascii', 'ignore').decode())).strip()
d = json.load(open(sys.argv[1], encoding='utf-8')); V = d.get('values', d) if isinstance(d, dict) else d
upd = sys.argv[2] if len(sys.argv) > 2 else ''
idx = json.load(open(os.path.join(ROOT, 'fichas', 'index.json'), encoding='utf-8'))
por = {a['s'].replace('-', ' '): a['s'] for a in idx['asesores']}
out, n = {}, 0
for r in V:
    if len(r) < 3: continue
    s = por.get(nz(r[0])); m = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', str(r[1]))
    if not s or not m: continue
    try: c = int(float(str(r[2]).replace(',', '.')))
    except ValueError: continue
    k = '%s-%02d-%02d' % (m.group(3), int(m.group(2)), int(m.group(1)))
    out.setdefault(s, {}); out[s][k] = out[s].get(k, 0) + c; n += c
if n == 0: sys.exit('lectura vacía: no se escribe pagos.json')
res = {'upd': upd, 'fuente': "Drive DIV-POS · ✅DIV/POS SUPER · Fecha de POS (pago de admisión) con Dto. S/100, por asesor (resumen en archivo I '🏆CONCURSO')", 'a': {s: dict(sorted(out[s].items())) for s in sorted(out)}}
json.dump(res, open(os.path.join(ROOT, 'juego', 'pagos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'asesores ·', n, 'pagos')

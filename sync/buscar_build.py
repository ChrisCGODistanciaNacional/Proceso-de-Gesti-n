#!/usr/bin/env python3
"""Arma buscar.json (buscador 🧭 de las 3 apps) desde los index.html.
Uso: python3 sync/buscar_build.py <index PV> <index Biblioteca> <index Proceso> [salida=buscar.json]"""
import json, re, sys
dec = json.JSONDecoder()
def obj(s, marca):
    i = s.index(marca); return dec.raw_decode(s[s.index('{', i):])[0]
def corto(t, n=110):
    t = re.sub(r'asset:\S+', '', str(t or '')); t = re.sub(r'[*_~>]', '', t); t = re.sub(r'\s+', ' ', t).strip()
    return t[:n]
pv, bib, pg = (open(p, encoding='utf-8').read() for p in sys.argv[1:4])
out = sys.argv[4] if len(sys.argv) > 4 else 'buscar.json'
items = []
db = obj(pv, 'let db =')
for sec, g in (('universidad', 'Universidad'), ('modalidad', 'Modalidad a distancia')):
    for it in db.get(sec, []):
        t = it.get('titulo', ''); items.append({'a': 'pv', 't': t, 'g': g, 'x': corto((it.get('speeches') or [''])[0]), 'h': 'cgo-buscar=' + t})
for k, car in db.get('carreras', {}).items():
    for it in car.get('subcategories', []):
        t = it.get('item', ''); items.append({'a': 'pv', 't': t, 'g': car.get('nombre', k), 'x': corto((it.get('speeches') or [''])[0]), 'h': 'cgo-buscar=' + t})
bd = obj(bib, 'const defaultData')
cats = {c['id']: c for c in bd['categorias']}
for m in bd['mensajes']:
    c = cats.get(m['catId'])
    if not c or c.get('oculta'): continue
    items.append({'a': 'bib', 't': m['titulo'], 'g': c['nombre'], 'x': '🖼️ Imagen' if m['tipo'] == 'imagen' else corto(m['contenido']), 'h': 'cgo-msg=' + m['id']})
cj = json.loads(re.search(r'<script id="cjData" type="application/json">(.*?)</script>', pg, re.S).group(1))
for e in cj['etapas']:
    items.append({'a': 'pg', 't': e['e'] + ' ' + e['n'], 'g': 'Customer Journey · etapa', 'x': corto(e.get('hacemos', '')), 'h': 'cgo-ir=journey'})
for s in cj['escenarios']:
    items.append({'a': 'pg', 't': s['e'] + ' ' + s['n'], 'g': 'Customer Journey · desvío', 'x': corto(s.get('acc', '')), 'h': 'cgo-ir=journey'})
for g in cj.get('ganchos', []):
    items.append({'a': 'pg', 't': '🎁 ' + g['n'], 'g': 'Customer Journey · gancho', 'x': corto(g.get('d', '')), 'h': 'cgo-ir=journey'})
json.dump({'v': 1, 'items': items}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(items), 'resultados →', out)

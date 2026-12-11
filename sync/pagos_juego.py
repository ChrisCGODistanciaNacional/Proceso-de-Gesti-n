#!/usr/bin/env python3
"""Concurso CGO · pagos de admisión del mes por asesor (preinscrito que pagó admisión, sin convenio).
Entrada: lectura de V. ANÁLISIS BD '🔰CRM'!Q2:X (get_values guardado en un archivo JSON) — columnas:
Q Fecha de postulación · R Fecha ingresante · S Usuario de Preinscripción · T Usuario de Postulación ·
U Usuario matrícula · V Último usuario · W Modalidad Admisión · X Descuento Admisión.
Cuenta, por Usuario de Preinscripción, las postulaciones (pago de admisión) del mes con Modalidad Admisión ≠ «Convenios».
Uso: python3 sync/pagos_juego.py lectura.json "dd/mm hh:mm"   → juego/pagos.json"""
import json, sys, re, unicodedata, datetime, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
nz = lambda s: re.sub(r'\s+', ' ', re.sub(r'[^a-z ]', '', unicodedata.normalize('NFD', (s or '').lower()).encode('ascii', 'ignore').decode())).strip()
d = json.load(open(sys.argv[1], encoding='utf-8')); V = d.get('values', d)
upd = sys.argv[2] if len(sys.argv) > 2 else datetime.datetime.now().strftime('%d/%m %H:%M')
hoy = datetime.date.today(); mes = '/%02d/%d' % (hoy.month, hoy.year)
idx = json.load(open(os.path.join(ROOT, 'fichas', 'index.json'), encoding='utf-8'))
por = {a['s'].replace('-', ' '): a['s'] for a in idx['asesores']}
out, conv = {}, {}
for r in V:
    f = r[0] if r else ''
    if not f.endswith(mes): continue
    s = por.get(nz(r[2] if len(r) > 2 else ''))
    if not s: continue
    if (r[6] if len(r) > 6 else '').strip().lower().startswith('convenio'): conv[s] = conv.get(s, 0) + 1; continue
    out[s] = out.get(s, 0) + 1
res = {'upd': upd, 'mes': '%d-%02d' % (hoy.year, hoy.month), 'fuente': "V '🔰CRM' Q:X · fecha de postulación del mes, usuario de preinscripción, sin Modalidad Admisión «Convenios»", 'a': {s: out.get(s, 0) for s in sorted(set(out) | set(conv))}, 'conv': conv}
json.dump(res, open(os.path.join(ROOT, 'juego', 'pagos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(res['a'], 'convenios', conv)

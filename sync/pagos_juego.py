#!/usr/bin/env python3
"""Concurso CGO · pagos de admisión del mes por asesor (preinscrito que pagó admisión, sin convenio).
Entrada: lectura de V. ANÁLISIS BD '🔰CRM'!Q2:X (get_values guardado en un archivo JSON) — columnas:
Q Fecha de postulación · R Fecha ingresante · S Usuario de Preinscripción · T Usuario de Postulación ·
U Usuario matrícula · V Último usuario · W Modalidad Admisión · X Descuento Admisión.
Cuenta, por Usuario de Preinscripción y por día, las postulaciones (pago de admisión) con Modalidad Admisión ≠ «Convenios».
Guarda los días del mes en curso y del anterior: cada concurso de juego/incentivos.json suma los días de su vigencia.
Uso: python3 sync/pagos_juego.py lectura.json "dd/mm hh:mm"   → juego/pagos.json"""
import json, sys, re, unicodedata, datetime, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
nz = lambda s: re.sub(r'\s+', ' ', re.sub(r'[^a-z ]', '', unicodedata.normalize('NFD', (s or '').lower()).encode('ascii', 'ignore').decode())).strip()
d = json.load(open(sys.argv[1], encoding='utf-8')); V = d.get('values', d)
upd = sys.argv[2] if len(sys.argv) > 2 else datetime.datetime.now().strftime('%d/%m %H:%M')
hoy = datetime.date.today(); ini = (hoy.replace(day=1) - datetime.timedelta(days=1)).replace(day=1)
idx = json.load(open(os.path.join(ROOT, 'fichas', 'index.json'), encoding='utf-8'))
por = {a['s'].replace('-', ' '): a['s'] for a in idx['asesores']}
out, conv = {}, 0
for r in V:
    f = r[0] if r else ''
    m = re.match(r'(\d{1,2})/(\d{1,2})/(\d{4})', f)
    if not m: continue
    d = datetime.date(int(m.group(3)), int(m.group(2)), int(m.group(1)))
    if d < ini or d > hoy: continue
    s = por.get(nz(r[2] if len(r) > 2 else ''))
    if not s: continue
    if (r[6] if len(r) > 6 else '').strip().lower().startswith('convenio'): conv += 1; continue
    k = d.isoformat(); out.setdefault(s, {}); out[s][k] = out[s].get(k, 0) + 1
res = {'upd': upd, 'desde': ini.isoformat(), 'fuente': "V '🔰CRM' Q:X · fecha de postulación (pago de admisión) por día, usuario de preinscripción, sin Modalidad Admisión «Convenios»", 'convenios_excluidos': conv,
       'a': {s: dict(sorted(out[s].items())) for s in sorted(out)}}
json.dump(res, open(os.path.join(ROOT, 'juego', 'pagos.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(out), 'asesores · convenios excluidos', conv, '· 11-13/12:', {s: sum(v for k, v in out[s].items() if '2026-12-11' <= k <= '2026-12-13') for s in out})

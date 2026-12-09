#!/usr/bin/env python3
"""Llena sim/datos.json (Simulador · pestaña Llamadas) con las llamadas por día de TODOS los asesores
a partir de la actividad diaria que trae cada ficha (`<div class="fx-act" data-act="{json}">`, d[DD].l.n).
Se corre solo al final de sync/build_fichas.py, o sea en cada publicación de fichas (tarea «Vista + Fichas → nube»).
- Mes nuevo → archivo nuevo (conserva meta y días).
- Llamadas: reemplaza los días que trae la ficha (la ficha es la fuente más completa del mes).
- Preinscritos: se conservan los que dejó sim_update.py (--pre) o el respaldo del CRM.
"""
import html, json, os, re, sys
from datetime import datetime, timezone, timedelta
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = os.path.join(R, 'sim', 'datos.json'); FI = os.path.join(R, 'fichas')
def main():
    idx = json.load(open(os.path.join(FI, 'index.json'), encoding='utf-8'))
    D = json.load(open(F, encoding='utf-8')) if os.path.exists(F) else {}
    mes = None; act = {}
    for a in idx.get('asesores', []):
        p = os.path.join(FI, a['s'] + '.html')
        if not os.path.exists(p): continue
        m = re.search(r'class="fx-act"[^>]*data-act="([^"]*)"', open(p, encoding='utf-8').read())
        if not m: continue
        try: x = json.loads(html.unescape(m.group(1)))
        except Exception: continue
        mes = mes or x.get('mes'); act[a['s']] = x
    if not mes: print('sim: sin actividad en las fichas'); return
    if D.get('mes') != mes: D = {'mes': mes, 'meta': D.get('meta', 26), 'dias': D.get('dias', 26), 'a': {}}
    A = D.setdefault('a', {}); n = 0
    for s, x in act.items():
        if x.get('mes') != mes: continue
        for dd, v in (x.get('d') or {}).items():
            l = (v or {}).get('l') or {}
            if isinstance(l.get('n'), (int, float)) and l['n'] >= 10:
                A.setdefault(s, {}).setdefault('ll', {})[dd] = int(l['n']); n += 1
    D['corte'] = (idx.get('corte') or '').replace('Corte ', '') or D.get('corte', '')
    D['fuente'] = 'llamadas: fichas (actividad diaria) · preinscritos: CRM'
    json.dump(D, open(F, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('sim: %s · %d asesores · %d días-asesor con llamadas' % (mes, len(A), n))
if __name__ == '__main__': main()

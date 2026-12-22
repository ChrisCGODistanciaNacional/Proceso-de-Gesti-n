#!/usr/bin/env python3
"""Llena sim/datos.json (Simulador · pestaña Llamadas) con las llamadas por día de TODOS los asesores
a partir de la actividad diaria que trae cada ficha (`<div class="fx-act" data-act="{json}">`, d[DD].l.n).
Se corre solo al final de sync/build_fichas.py, o sea en cada publicación de fichas (tarea «Vista + Fichas → nube»).
- Mes nuevo → archivo nuevo (conserva meta y días).
- Llamadas: reemplaza los días que trae la ficha (la ficha es la fuente más completa del mes).
- Llamadas de Genesys (sim/genesys_dia.json, 09/12): total del día («Manejo» de Rendimiento del agente) leído
  de Genesys por día; cuando un día está ahí, MANDA sobre la ficha (la ficha se corta en el último corte, ~19:51).
- Preinscritos (22/12): salen de juego/predia.json (CRM, lo refresca la tarea 20 en cada corte). Si ese archivo
  no trae datos del mes, se conservan los que había.
"""
import html, json, os, re, sys, unicodedata
from datetime import datetime, timezone, timedelta
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
F = os.path.join(R, 'sim', 'datos.json'); FG = os.path.join(R, 'sim', 'genesys_dia.json'); FI = os.path.join(R, 'fichas')
def nn(t): return ''.join(c for c in unicodedata.normalize('NFD', str(t or '').lower()) if unicodedata.category(c) != 'Mn')
def slug_de(agente, slugs):
    a = set(re.findall(r'[a-z]+', nn(agente))); best = (0, None)
    for s in slugs:
        k = sum(1 for w in s.split('-') if w in a)
        if k > best[0]: best = (k, s)
    return best[1] if best[0] >= 2 else None
def genesys(D, mes, slugs):
    if not os.path.exists(FG): return 0
    G = json.load(open(FG, encoding='utf-8'))
    if G.get('mes') != mes: return 0
    A = D.setdefault('a', {}); n = 0
    for dd, filas in (G.get('d') or {}).items():
        dia = {}
        for ag, rb, tot in filas:
            s = slug_de(ag, slugs)
            if s and tot: dia[s] = dia.get(s, 0) + int(tot)
        for s in slugs:  # el día está en Genesys: manda (también los ceros = no llamó)
            x = A.setdefault(s, {}).setdefault('ll', {})
            if dia.get(s, 0) >= 10: x[dd] = dia[s]; n += 1
            else: x.pop(dd, None)
    D['genesys'] = G.get('upd', '')
    return n
def preinscritos(D, mes):
    fp = os.path.join(R, 'juego', 'predia.json')
    if not os.path.exists(fp): return 0
    P = json.load(open(fp, encoding='utf-8')); A = D.setdefault('a', {}); n = 0
    M = {s: {k[8:]: int(v) for k, v in d.items() if k.startswith(mes + '-') and v} for s, d in (P.get('a') or {}).items()}
    if not any(M.values()): return 0
    for s in set(A) | {s for s in M if M[s]}:
        A.setdefault(s, {})['pre'] = dict(sorted(M.get(s, {}).items())); n += sum(M.get(s, {}).values())
    D['pre_upd'] = P.get('upd', '')
    return n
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
    ng = genesys(D, mes, list(act.keys()))
    np = preinscritos(D, mes)
    D['corte'] = (idx.get('corte') or '').replace('Corte ', '') or D.get('corte', '')
    D['fuente'] = 'llamadas: Genesys por día (días cerrados) + fichas (hoy) · preinscritos: CRM'
    json.dump(D, open(F, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('sim: %s · %d asesores · %d días-asesor de fichas · %d de Genesys · %d preinscritos' % (mes, len(A), n, ng, np))
if __name__ == '__main__': main()

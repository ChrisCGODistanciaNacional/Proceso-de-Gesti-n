#!/usr/bin/env python3
"""Mantiene al día piloto/datos.json (pestaña Simulador / #piloto) — 09/12/2026.
Antes se armaba a mano (quedó al 05/12). Ahora se corre solo al final de sync/build_fichas.py.
Por día y asesor:
- ll · m · r: Genesys (sim/genesys_dia.json: total «Manejo» y robot «Contestar»; m = total − robot) cuando el día
  está ahí; si no, la actividad de la ficha (.fx-act d[DD].l: n, m, r).
- p · q (positivos, postergados) y ch · cp · ci (chats, programados, sin respuesta): actividad de la ficha.
- fc · to: Genesys por día (sim/genesys_dia.json claves fc y to) cuando están; si no, se conservan.
- pre: sim/datos.json (CRM). pos, mat: se conservan los que ya estaban (no se inventan).
"""
import html, json, os, re, unicodedata
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FP = os.path.join(R, 'piloto', 'datos.json'); FI = os.path.join(R, 'fichas')
FG = os.path.join(R, 'sim', 'genesys_dia.json'); FS = os.path.join(R, 'sim', 'datos.json')
def nn(t): return ''.join(c for c in unicodedata.normalize('NFD', str(t or '').lower()) if unicodedata.category(c) != 'Mn')
def slug_de(ag, slugs):
    a = set(re.findall(r'[a-z]+', nn(ag))); b = (0, None)
    for s in slugs:
        k = sum(1 for w in s.split('-') if w in a)
        if k > b[0]: b = (k, s)
    return b[1] if b[0] >= 2 else None
def main():
    if not os.path.exists(FP): print('piloto: sin datos.json'); return
    P = json.load(open(FP, encoding='utf-8')); A = P.setdefault('a', {}); slugs = list(A.keys())
    idx = json.load(open(os.path.join(FI, 'index.json'), encoding='utf-8'))
    mes = None; ult = P.get('hasta', '')
    for s in slugs:
        p = os.path.join(FI, s + '.html')
        if not os.path.exists(p): continue
        m = re.search(r'class="fx-act"[^>]*data-act="([^"]*)"', open(p, encoding='utf-8').read())
        if not m: continue
        try: x = json.loads(html.unescape(m.group(1)))
        except Exception: continue
        mes = x.get('mes') or mes
        for dd, v in (x.get('d') or {}).items():
            f = '%s-%s' % (x['mes'], dd); l = (v or {}).get('l') or {}; k = (v or {}).get('k') or {}
            D = A[s].setdefault('d', {}).setdefault(f, {})
            if l.get('n'):
                D.update({'ll': int(l['n']), 'm': int(l.get('m') or 0), 'r': int(l.get('r') or 0), 'p': int(l.get('p') or 0), 'q': int(l.get('q') or 0)})
                ult = max(ult, f)
            if k.get('n'): D.update({'ch': int(k['n']), 'cp': int(k.get('p') or 0), 'ci': int(k.get('i') or 0)})
    ng = 0
    if os.path.exists(FG):
        G = json.load(open(FG, encoding='utf-8'))
        for dd, filas in (G.get('d') or {}).items():
            f = '%s-%s' % (G['mes'], dd); dia = {}
            for ag, rb, tot in filas:
                s = slug_de(ag, slugs)
                if s: o = dia.setdefault(s, [0, 0]); o[0] += int(rb or 0); o[1] += int(tot or 0)
            for s in slugs:
                D = A[s].setdefault('d', {}).setdefault(f, {})
                rb, tot = dia.get(s, [0, 0])
                if tot >= 10: D.update({'ll': tot, 'r': rb, 'm': max(0, tot - rb)}); ng += 1; ult = max(ult, f)
                else:
                    for kk in ('ll', 'm', 'r'): D.pop(kk, None)
        # fuera de cola % (Estado del agente) y time out (cantidad) por día, leídos de Genesys con el filtro «Hoy» y la flecha de días
        for key, campo in (('fc', 'fc'), ('to', 'to')):
            for dd, filas in (G.get(key) or {}).items():
                f = '%s-%s' % (G['mes'], dd)
                for ag, val in filas:
                    s = slug_de(ag, slugs)
                    if s and val is not None: A[s].setdefault('d', {}).setdefault(f, {})[campo] = val
    if os.path.exists(FS):
        S = json.load(open(FS, encoding='utf-8'))
        for s, x in (S.get('a') or {}).items():
            if s not in A: continue
            for dd, n in (x.get('pre') or {}).items():
                if n: A[s].setdefault('d', {}).setdefault('%s-%s' % (S['mes'], dd), {})['pre'] = int(n)
    for s in slugs:  # sin días vacíos
        A[s]['d'] = {f: v for f, v in A[s].get('d', {}).items() if v}
    P['hasta'] = ult
    P['corte'] = (idx.get('corte') or '').replace('Corte ', '') + ' · llamadas de Genesys por día'
    json.dump(P, open(FP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('piloto: hasta %s · %d días-asesor de Genesys' % (ult, ng))
if __name__ == '__main__': main()

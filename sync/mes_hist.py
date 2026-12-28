#!/usr/bin/env python3
"""Archivo mensual por asesor (27/12/2026, Christopher: «cada mes vamos acumulando la información»).
La actividad diaria de la ficha solo trae el mes en curso: el día 1 se pierde el mes anterior. Aquí queda guardada.
Escribe juego/meses/AAAA-MM.json = {mes, upd, corte, a:{slug:{d:{DD:{n,m,r,p,q,ch,chp,to,fc}}, fin:[[indicador, valor, base]]}}}
 n llamadas · m manuales · r robot · p positivos · q postergados · ch chats · chp chats positivos · to time out · fc fuera de cola %
 fin = última lectura de cada indicador de la ficha en ese mes (con la regla vigente ese día).
Nunca borra días guardados: si un corte llega incompleto se conserva lo anterior. Corre al final de sync/build_fichas.py.
Rellenar desde git: python3 sync/mes_hist.py <commit>"""
import datetime as dt, glob, html, json, os, re, subprocess, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def main(commit=None):
    git = lambda *a: subprocess.run(['git', '-C', R, *a], capture_output=True, text=True).stdout
    leer = (lambda p: git('show', '%s:%s' % (commit, p))) if commit else (lambda p: open(os.path.join(R, p), encoding='utf-8').read() if os.path.exists(os.path.join(R, p)) else '')
    F = git('ls-tree', '--name-only', commit, 'fichas/').split() if commit else ['fichas/' + os.path.basename(p) for p in glob.glob(R + '/fichas/*.html')]
    try: P = json.loads(leer('piloto/datos.json')).get('a', {})
    except Exception: P = {}
    M = {}
    for f in F:
        if not f.endswith('.html'): continue
        s = leer(f); m = re.search(r'class="fx-act"[^>]*data-act="([^"]*)"', s)
        if not m: continue
        A = json.loads(html.unescape(m[1])); mes, sl = A.get('mes'), os.path.basename(f)[:-5]
        if not mes: continue
        D = {}
        for dd, x in A.get('d', {}).items():
            l, k = x.get('l') or {}, x.get('k') or {}; pv = (P.get(sl, {}).get('d') or {}).get('%s-%s' % (mes, dd)) or {}
            y = {'n': l.get('n'), 'm': l.get('m'), 'r': l.get('r'), 'p': l.get('p'), 'q': l.get('q'), 'ch': k.get('n'), 'chp': k.get('p'), 'to': pv.get('to'), 'fc': pv.get('fc')}
            D[dd] = {a: b for a, b in y.items() if b is not None}
        fin = []
        for b in re.split(r'<div class="fq[ "]', s)[1:]:
            g = lambda c: (lambda z: ' '.join(html.unescape(re.sub(r'<[^>]+>', ' ', z[1])).split()) if z else '')(re.search(r'class="%s(?: [^"]*)?"[^>]*>(.*?)</(?:div|p|strong)>' % c, b[:4000], re.S))
            n = re.search(r'class="fqn"[^>]*>.*?<b>(.*?)</b>', b[:4000], re.S)
            if n: fin.append([html.unescape(re.sub(r'<[^>]+>', '', n[1])).strip(), g('fqv'), g('fqf')[:160]])
        for b in re.split(r'<div class="v2a v2m[ "]', s)[1:]:   # VOL, PRG, FRE, RIT, CHT, DIS, FDC
            k = re.search(r'class="fak">([^<]+)', b[:300]); v = re.search(r'class="v2lv"><b>([^<]*)</b>(?:<small>/?\s*([^<]*))?', b[:1500])
            if k and v: fin.append([k[1].strip(), html.unescape(v[1]).strip(), 'meta ' + html.unescape(v[2] or '').strip()])
        t = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', s))); g1 = lambda r: (lambda z: int(z[1]) if z else None)(re.search(r, t))
        pre = re.search(r'<span>PREINSCRITOS</span><b>(\d+)', s); mt = g1(r'(\d+) matr[íi]culas? del mes')
        if pre: fin.append(['MATPRE', '%s/%s' % (mt if mt is not None else '', pre[1]), 'matrículas y preinscritos del mes'])
        c = re.search(r'"corte": "([^"]*)"', s); M.setdefault(mes, {'a': {}, 'corte': c[1] if c else ''})['a'][sl] = {'d': D, 'fin': fin}
    os.makedirs(R + '/juego/meses', exist_ok=True)
    for mes, x in M.items():
        fo = R + '/juego/meses/%s.json' % mes
        try: V = json.load(open(fo, encoding='utf-8'))
        except Exception: V = {'a': {}}
        for s, y in x['a'].items():
            o = V['a'].setdefault(s, {'d': {}, 'fin': []})
            for dd, z in y['d'].items():
                if (z.get('n') or 0) >= (o['d'].get(dd, {}).get('n') or 0): o['d'][dd] = {**o['d'].get(dd, {}), **z}
            if y['fin']: o['fin'] = y['fin']
        json.dump({**V, 'mes': mes, 'upd': dt.datetime.now().strftime('%d/%m %H:%M'), 'corte': x['corte'], 'a': V['a']}, open(fo, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
        print('mes %s: %d asesores, %d días-asesor' % (mes, len(V['a']), sum(len(q['d']) for q in V['a'].values())))
    git('add', 'juego/meses')   # así entra en el commit de la tarea que publica las fichas
if __name__ == '__main__': main(sys.argv[1] if len(sys.argv) > 1 else None)

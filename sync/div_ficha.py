#!/usr/bin/env python3
"""div_ficha.py — indicadores de DIV-POS y DIV-ING para la Ficha de Proceso de Gestión (27/12/2026).

Maruzzella, Karla (DIV-POS), Daniel y José (DIV-ING) son tramitadores: no llevan la ficha de los asesores
de preinscripción. Su ficha muestra los indicadores del ENCABEZADO de sus pestañas del Drive (archivos II y III).

Uso:  python3 -I sync/div_ficha.py <carpeta_entradas> ["dd/mm hh:mm"]
Entradas (respuesta de Google Sheets get_values, {"values": [[...]]}):
  pos_maru.json   II  '🔰DIV/POS MARUZZELLA'!A2:Y8      pos_karla.json  II  '🔰DIV/POS KARLA'!A2:Y8
  pos_super.json  II  '✅DIV/POS SUPER'!A1:W7
  ing_daniel.json III '🔰DIV/ING DANIEL'!A2:AC8        ing_jose.json   III '🔰DIV/ING JOSE'!A2:AC8
  ing_super.json  III '✅DIV/ING SUPER'!A1:X7
Salida: juego/div.json. Solo cifras agregadas (sin clientes). El incentivo NO se publica: cada uno ve solo el suyo en su Drive.
Los bloques se ubican por su título (no por columna), así el archivo aguanta que se muevan columnas.
"""
import json, os, re, sys, datetime

TIT = [('avance', r'AVANCE'), ('reserva', r'OTRO EQUIPO'), ('recibidos', r'recibidos a la fecha'), ('eval', r'EVALUACIONES POR HORA'),
       ('funnel', r'FUNNEL'), ('alertas', r'ALERTAS'), ('juntos', r'JUNT[AO]S\s*·'), ('ritmo', r'RITMO'), ('incentivo', r'INCENTIVO'),
       ('prog', r'PROGRAMACIONES Y PENDIENTES|PAGOS Y COMPROMISOS')]

def grid(path):
    v = json.load(open(path, encoding='utf-8')).get('values') or []
    w = max((len(r) for r in v), default=0)
    return [[str(c).strip() for c in r] + [''] * (w - len(r)) for r in v]

def bloques(g):
    """{clave: [[etiqueta, valores...], ...]} leyendo de cada título hasta el siguiente."""
    if not g: return {}
    pos = []
    for c, cell in enumerate(g[0]):
        for k, rx in TIT:
            if cell and re.search(rx, cell, re.I) and not any(p[1] == k for p in pos):
                pos.append((c, k)); break
    out = {}
    for i, (c, k) in enumerate(pos):
        fin = pos[i + 1][0] if i + 1 < len(pos) else len(g[0])
        filas = []
        for r in g[1:]:
            if not r[c]: continue
            filas.append([r[c]] + [x for x in r[c + 1:fin] if x != ''])
        out[k] = {'t': g[0][c], 'cab': [x for x in g[0][c + 1:fin] if x != ''], 'f': filas}
    return out

def par(b, k):  # filas [etiqueta, valor]
    return [[f[0], f[1] if len(f) > 1 else ''] for f in (b.get(k) or {}).get('f', [])]

def persona(path):
    b = bloques(grid(path))
    j = [[f[0], f[1] if len(f) > 1 else '', f[2] if len(f) > 2 else ''] for f in (b.get('juntos') or {}).get('f', [])]
    fu = [[f[0], f[1] if len(f) > 1 else '', f[2] if len(f) > 2 else ''] for f in (b.get('funnel') or {}).get('f', [])]
    rec = [f[0] for f in (b.get('recibidos') or {}).get('f', [])]  # nombre, número, nombre, número, «Variación», número
    return {'juntos': j, 'funnel': fu, 'alertas': par(b, 'alertas'), 'equipo': par(b, 'avance'), 'ritmo': par(b, 'ritmo'), 'rec': rec,
            'cab': (b.get('funnel') or {}).get('cab', [])}

def division(d, k, nombre, juntos, pers, sup):
    P = {s: persona(os.path.join(d, f)) for s, _, f in pers}
    S = bloques(grid(os.path.join(d, sup)))
    a = P[pers[0][0]]
    recn = {}
    r = a['rec']
    for i in range(0, len(r) - 1, 2):
        if re.search(r'variaci', r[i], re.I): continue
        recn[re.sub(r'\s+', ' ', r[i]).upper()] = r[i + 1]
    def recibidos(slug):
        t = set(slug.upper().split('-'))
        best = max(recn.items(), key=lambda kv: len(t & set(kv[0].split())), default=(None, ''))
        return best[1]
    out = {'n': nombre, 'juntos': juntos, 'equipo': a['equipo'], 'ritmo': [x for x in a['ritmo'] if x[1]],
           'alertasEq': par(S, 'alertas'), 'prog': par(S, 'prog'), 'progT': (S.get('prog') or {}).get('t', ''), 'p': {}}
    for s, corto, _ in pers:
        x = P[s]
        out['p'][s] = {'d': corto, 'rec': recibidos(s), 'juntos': x['juntos'], 'funnel': x['funnel'], 'alertas': x['alertas'], 'cab': x['cab']}
    return out

def main():
    d = sys.argv[1]
    upd = sys.argv[2] if len(sys.argv) > 2 else datetime.datetime.now().strftime('%d/%m %H:%M')
    out = {'upd': upd, 'fuente': 'Encabezado de las pestañas de DIV-POS (archivo II) y DIV-ING (archivo III)', 'div': {
        'POS': division(d, 'POS', 'DIV-POS · Postulantes', 'Juntas', [('maruzzella-kruskaya-alvaro-carhuancho', 'Maruzzella', 'pos_maru.json'), ('karla-ashley-benavides-ponce', 'Karla', 'pos_karla.json')], 'pos_super.json'),
        'ING': division(d, 'ING', 'DIV-ING · Ingresantes', 'Juntos', [('jose-augusto-salles-gamarra', 'José', 'ing_jose.json'), ('daniel-matta-rodriguez', 'Daniel', 'ing_daniel.json')], 'ing_super.json')}}
    dst = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'juego', 'div.json')
    json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    for k, v in out['div'].items():
        print(k, {s: (p['rec'], len(p['juntos']), len(p['funnel']), len(p['alertas'])) for s, p in v['p'].items()}, len(v['equipo']), len(v['alertasEq']))

if __name__ == '__main__':
    main()

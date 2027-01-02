#!/usr/bin/env python3
"""div_ficha.py — indicadores de DIV-POS y DIV-ING para la Ficha de Proceso de Gestión (27/12/2026).

Maruzzella, Karla (DIV-POS), Daniel y José (DIV-ING) son tramitadores: no llevan la ficha de los asesores
de preinscripción. Su ficha muestra los indicadores del ENCABEZADO de sus pestañas del Drive (archivos II y III).

Uso:  python3 -I sync/div_ficha.py <carpeta_entradas> ["dd/mm hh:mm"]
Entradas (respuesta de Google Sheets get_values, {"values": [[...]]}):
  pos_maru.json   II  '🔰DIV/POS MARUZZELLA'!A2:Y8      pos_karla.json  II  '🔰DIV/POS KARLA'!A2:Y8
  pos_super.json  II  '✅DIV/POS SUPER'!A1:AC7
  ing_daniel.json III '🔰DIV/ING DANIEL'!A2:AC8        ing_jose.json   III '🔰DIV/ING JOSE'!A2:AC8
  ing_super.json  III '✅DIV/ING SUPER'!A1:AC7
01/01/2027: los encabezados del Drive cambiaron (AVANCE DEL MES, POSTULANTES RECIBIDOS, PENDIENTES, JUNTOS solo en SUPER).
El script acepta los títulos viejos y los nuevos y deja las etiquetas que la página ya conoce. Si el Drive está a medio
cambio de mes (proyección mayor a 3 veces la meta), escribe «nota» y no publica ritmo ni proyección.
Salida: juego/div.json. Solo cifras agregadas (sin clientes). El incentivo NO se publica: cada uno ve solo el suyo en su Drive.
Los bloques se ubican por su título (no por columna), así el archivo aguanta que se muevan columnas.
"""
import json, os, re, sys, datetime

TIT = [('avance', r'AVANCE'), ('reserva', r'OTRO EQUIPO'), ('recibidos', r'recibidos a la fecha|POSTULANTES RECIBIDOS|INGRESANTES RECIBIDOS'), ('eval', r'EVALUACIONES POR HORA'),
       ('funnel', r'FUNNEL'), ('alertas', r'ALERTAS'), ('juntos', r'JUNT[AO]S\s*·'), ('ritmo', r'RITMO'), ('incentivo', r'INCENTIVO'),
       ('prog', r'PROGRAMACIONES Y PENDIENTES|PAGOS Y COMPROMISOS|PENDIENTES'), ('abiertos', r'ABIERTOS')]

NORM = [(r'^Meta( del mes| Total)?$', 'Meta Total'), (r'^Logrado$', 'Avance Q.'), (r'^Avance$', 'Avance %.'), (r'^Faltan$', 'Faltan en Total'),
        (r'^Promedio por d', 'Ritmo del mes (por día)'), (r'^Necesario por d', 'Necesario desde hoy (por día)'), (r'^Proyecci[oó]n al cierre$', 'Proyección al cierre del mes'),
        (r'^D[ií]as que quedan$', 'Días hábiles que quedan'), (r'^Promedio esta semana$', 'Ritmo de esta semana (por día)')]

def norm(L):
    out = []
    for f in L:
        n = f[0]
        for rx, t in NORM:
            if re.search(rx, n, re.I): n = t; break
        out.append([n] + f[1:])
    return out

def numv(s):
    try: return float(str(s).replace('%', '').replace('.', '').replace(',', '.').strip())
    except Exception: return None

def suma(f):
    """[etiqueta, a, b] -> [etiqueta, a+b] cuando el bloque trae una columna por persona."""
    v = [numv(x) for x in f[1:3]]
    if len(f) > 2 and all(x is not None for x in v):
        t = sum(v); return [f[0], str(int(t)) if t == int(t) else str(t).replace('.', ',')]
    return [f[0], f[1] if len(f) > 1 else '']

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
            filas.append([r[c]] + [x for x in r[c + 1:fin] if x != '' and x.lower() != 'vs'])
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
        if re.search(r'variaci|diferencia', r[i], re.I): continue
        recn[re.sub(r'\s+', ' ', r[i]).upper()] = r[i + 1]
    def recibidos(slug):
        t = set(slug.upper().split('-'))
        best = max(recn.items(), key=lambda kv: len(t & set(kv[0].split())), default=(None, ''))
        return best[1]
    eq = norm(a['equipo']) or norm(par(S, 'avance')); rit = [x for x in norm(a['ritmo']) if x[1]]
    out = {'n': nombre, 'juntos': juntos, 'equipo': eq, 'ritmo': rit,
           'alertasEq': par(S, 'alertas'), 'prog': [suma(f) for f in (S.get('prog') or {}).get('f', [])], 'progT': (S.get('prog') or {}).get('t', ''), 'p': {}}
    g = lambda L, rx: next((numv(x[1]) for x in L if re.search(rx, x[0], re.I)), None)
    meta, proy = g(eq, r'^Meta Total'), g(rit, r'Proyecci')
    if meta and proy and proy > 3 * meta:
        out['nota'] = 'El Drive está a medio cambio de mes: la meta y el logrado todavía son del mes pasado. Se ordena al cargar la meta del mes nuevo.'
        out['ritmo'] = [x for x in rit if not re.search(r'Ritmo del mes|Necesario|Proyecci|D[ií]as', x[0], re.I)]
        out['equipo'] = [x for x in eq if not re.search(r'Meta por d', x[0], re.I)]
    # JUNTOS: si la pestaña de la persona ya no lo trae, sale del SUPER (1.ª columna = 1.ª persona del encabezado)
    SJ = S.get('juntos') or {}; orden = [c for c in SJ.get('cab', [])]
    for s, corto, _ in pers:
        x = P[s]; j = x['juntos']
        if not j and SJ.get('f'):
            inv = bool(orden) and not re.search(corto[:4], orden[0], re.I)
            j = []
            for f in SJ['f']:
                if re.search(r'^Recibidos', f[0], re.I): continue
                v1, v2 = (f[1] if len(f) > 1 else ''), (f[2] if len(f) > 2 else '')
                j.append([f[0], v2, v1] if inv else [f[0], v1, v2])
        out['p'][s] = {'d': corto, 'rec': recibidos(s), 'juntos': j, 'funnel': x['funnel'], 'alertas': x['alertas'], 'cab': x['cab']}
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

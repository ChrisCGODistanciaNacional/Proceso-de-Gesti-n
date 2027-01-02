#!/usr/bin/env python3
"""hist_chats.py (02/01/2027, Christopher: «que se quede guardado: si cambio de mes, ya sé con qué datos cerramos»).
Guarda en juego/meses/hist.json los indicadores de chat de cada mes cerrado, tomados de juego/chats.json (m.a = mes en curso, m.p = mes pasado):
  'Primera respuesta en chat'  [mediana min, respuestas]
  'Ritmo de respuesta en chat' [mediana min, respuestas]           (desde 10 respuestas)
  'Mensajes por chat'          [del asesor, chats, del cliente]    (desde 10 chats)
  'Chats nuevos sin responder' [sin responder, chats, por atender] (sin responder = por atender + perdidos + transferidos)
Solo escribe en meses ya cerrados que están en hist.json. Mientras chats.json todavía trae ese mes se actualiza; después queda como se guardó.
Lo llaman sync/mes_ind.py y sync/chats_ficha.py al terminar. A mano: python3 sync/hist_chats.py"""
import datetime as dt, json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLAVES = ['Primera respuesta en chat', 'Ritmo de respuesta en chat', 'Mensajes por chat', 'Chats nuevos sin responder']
def ind(x):
    o = {}; n = x.get('n') or 0
    for k, c in (('Primera respuesta en chat', 'pr'), ('Ritmo de respuesta en chat', 'rt')):
        q = x.get(c) or {}
        if q.get('m') is not None and (q.get('n') or 0) >= 10: o[k] = [q['m'], q['n']]
    ms = x.get('ms') or {}
    if ms.get('a') is not None and n >= 10: o['Mensajes por chat'] = [ms['a'], n, ms.get('c') or 0]
    nv = x.get('nv')
    if nv is not None and n >= 1: o['Chats nuevos sin responder'] = [(nv.get('por') or 0) + (nv.get('perd') or 0) + (nv.get('tr') or 0), n, nv.get('por') or 0]
    return o
def main():
    HP = R + '/juego/meses/hist.json'
    try: H = json.load(open(HP, encoding='utf-8')); C = json.load(open(R + '/juego/chats.json', encoding='utf-8'))
    except Exception as e: print('hist_chats: sin datos', e); return
    M = C.get('m') or {}; mk = (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=5)).strftime('%Y-%m'); n = 0
    for mes, A in ((M.get('mes'), M.get('a')), (M.get('ant'), M.get('p'))):
        if not mes or not A or mes >= mk or mes not in H.get('m', {}): continue
        X = H['m'][mes]
        for s, x in A.items():
            o = X['a'].get(s)
            if o is None: continue
            for k in CLAVES: o.pop(k, None)
            o.update(ind(x)); n += 1
        X['cht'] = C.get('upd') or ''
        print('hist_chats %s: %d asesores (chats al %s)' % (mes, sum(1 for s in A if s in X['a']), X['cht']))
    if n: json.dump(H, open(HP, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
if __name__ == '__main__': main()

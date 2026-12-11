#!/usr/bin/env python3
"""Seguimiento por asesor para la cabina del juego (10/12/2026).
Entrada: JSON con las filas de '🎮SEG-JUEGO'!A2:C de la Base Manual (asesor, estado, leads), que resume 📅SEG.
Salida: juego/seg.json = {upd, a:{slug:{tot, fecha, fut, cum, tar, ven}}}
  tot = positivos de 30 días · fecha = con fecha de seguimiento futura (no «Mismo día» ni «Sin fecha»)
  fut = Próximo + Hoy · cum = Cumplido + Llamó antes · tar = Cumplido tarde · ven = Vencido
Uso: python3 sync/seg_juego.py filas.json "10/12 14:35" """
import json, os, sys, unicodedata
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
nz = lambda s: ' '.join(unicodedata.normalize('NFD', str(s)).encode('ascii', 'ignore').decode().upper().split())
def main():
    rows = json.load(open(sys.argv[1], encoding='utf-8')); upd = sys.argv[2] if len(sys.argv) > 2 else ''
    idx = json.load(open(os.path.join(R, 'fichas', 'index.json'), encoding='utf-8'))
    slug = {nz(a['n']): a['s'] for a in idx['asesores']}
    A = {}; sin = set()
    for n, e, c in rows:
        s = slug.get(nz(n))
        if not s: sin.add(n); continue
        a = A.setdefault(s, {'tot': 0, 'fecha': 0, 'fut': 0, 'cum': 0, 'tar': 0, 'ven': 0}); c = int(c); a['tot'] += c
        if e not in ('Mismo día', 'Sin fecha'): a['fecha'] += c
        if e in ('Próximo', 'Hoy'): a['fut'] += c
        elif e in ('Cumplido', 'Llamó antes'): a['cum'] += c
        elif e == 'Cumplido tarde': a['tar'] += c
        elif e == 'Vencido': a['ven'] += c
    json.dump({'upd': upd, 'a': A}, open(os.path.join(R, 'juego', 'seg.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('seg.json: %d asesores%s' % (len(A), (' · sin ficha: ' + ', '.join(sorted(sin))) if sin else ''))
if __name__ == '__main__': main()

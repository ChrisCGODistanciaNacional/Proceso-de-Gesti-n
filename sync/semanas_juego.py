#!/usr/bin/env python3
"""Historial semanal de los requisitos de disciplina para el XP de la cabina (09/12/2026).
Lee piloto/datos.json (llamadas, fuera de cola y time out por día) y escribe juego/semanas.json:
{mes, upd, sem:[{id, ini, fin, cerrada, a:{slug:{VOL:[ok, valor], DIS:[ok, valor], FDC:[ok, valor]}}}]}
- VOL: promedio de llamadas por día trabajado ≥ reglas.ll (130).
- DIS: time out = suma de time out ÷ suma de llamadas ≤ reglas.to (5 %).
- FDC: promedio de fuera de cola de los días con dato ≤ reglas.fc (20 %).
Semanas lunes–domingo que tocan el mes en curso. Un requisito sin datos queda null (no suma ni resta).
Calidad no tiene historial semanal: la cabina usa solo la semana actual.
Se corre solo al final de sync/build_fichas.py."""
import datetime as dt, json, os
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FP = os.path.join(R, 'piloto', 'datos.json'); FO = os.path.join(R, 'juego', 'semanas.json')
def main():
    P = json.load(open(FP, encoding='utf-8')); rg = P.get('reglas', {}); fer = set(rg.get('feriados', []))
    hoy = dt.date.today(); mes = hoy.strftime('%Y-%m'); ini = hoy.replace(day=1)
    lun = ini - dt.timedelta(days=ini.weekday()); fin_mes = (ini.replace(day=28) + dt.timedelta(days=4)).replace(day=1) - dt.timedelta(days=1)
    sem = []
    while lun <= fin_mes:
        dom = lun + dt.timedelta(days=6); A = {}
        for s, x in P.get('a', {}).items():
            D = x.get('d', {}); ll = 0; dias = 0; to = 0; tl = 0; fc = []
            for k in range(7):
                f = (lun + dt.timedelta(days=k)).isoformat(); v = D.get(f) or {}
                if f in fer or not v.get('ll'): continue
                ll += v['ll']; dias += 1
                if v.get('to') is not None: to += v['to']; tl += v['ll']
                if v.get('fc') is not None: fc.append(v['fc'])
            if not dias: continue
            prom = round(ll / dias); top = round(to / tl * 100, 1) if tl else None; fcp = round(sum(fc) / len(fc), 1) if fc else None
            A[s] = {'VOL': [prom >= rg.get('ll', 130), prom], 'DIS': [None if top is None else top <= rg.get('to', 5), top], 'FDC': [None if fcp is None else fcp <= rg.get('fc', 20), fcp], 'dias': dias}
        iso = lun.isocalendar()[1]
        sem.append({'id': 'S%02d' % iso, 'ini': lun.isoformat(), 'fin': dom.isoformat(), 'cerrada': dom < hoy, 'a': A})
        lun += dt.timedelta(days=7)
    os.makedirs(os.path.dirname(FO), exist_ok=True)
    json.dump({'mes': mes, 'upd': dt.datetime.now().strftime('%d/%m %H:%M'), 'reglas': {k: rg.get(k) for k in ('ll', 'to', 'fc')}, 'sem': sem}, open(FO, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print('semanas: ' + ' · '.join('%s %s %d asesores' % (w['id'], 'cerrada' if w['cerrada'] else 'en curso', len(w['a'])) for w in sem))
if __name__ == '__main__': main()

#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
salud_fichas.py — Chequeo de salud de los indicadores de las fichas (Christopher, 25/12/2026).

Lee las fichas ya generadas (fichas/*.html) y los archivos de juego/ y deja fichas/salud.json con:
  - por indicador: cuántos asesores tienen dato, cuántos no, cuántos están en 0 exacto, mínimo, máximo y meta;
  - una lista de avisos solo cuando algo se sale de lo normal.
No cambia ninguna ficha ni ningún dato: solo mira. Si falla, no rompe el corte de fichas.

Reglas de aviso:
  A1  un indicador sin dato en 3 o más asesores (sin contar descansos).
  A2  cero exacto con volumen: Programados 0 % con 100+ llamadas por día; llamadas 0 habiendo trabajado.
  A3  una misma meta con dos valores distintos entre fichas, o meta de llamadas distinta a la regla del juego.
  A4  datos viejos: fichas de hace más de 1 día; seguimiento, asistencia, preinscritos o pagos de hace más de 2 días;
      historial de estrellas de hace más de 7 días.
  A5  valor fuera de rango (porcentaje fuera de 0–100, más de 450 llamadas por día).
  A6  hay 2 o más fichas menos que en el chequeo anterior.
  A7  faltan etapas de calidad, PRE → POS, time to market o puntualidad en 3 o más asesores.
Quien está de Descanso Médico, Vacaciones o Cumpleaños en su último día registrado no cuenta para A1, A2 ni A7.

Uso: python3 sync/salud_fichas.py [raíz_del_repo] [AAAA-MM-DD de hoy]
Imprime «salud: OK · N asesores» o «salud: N aviso(s) …».
"""
import glob
import json
import os
import re
import sys
from datetime import datetime, timezone, timedelta, date

LIMA = timezone(timedelta(hours=-5))
KEYS = ['VOL', 'RIT', 'DIS', 'FDC', 'CHT', 'PRG', 'FRE']
NOMBRE = {'VOL': 'Llamadas por día', 'RIT': 'Preinscritos diarios', 'DIS': 'Time out', 'FDC': 'Fuera de cola',
          'CHT': 'Chats que preinscribe', 'PRG': 'Programa', 'FRE': 'Leads recientes'}
DESCANSO = ('Descanso Médico', 'Vacaciones', 'Cumpleaños')


def num(s):
    if s is None:
        return None
    m = re.search(r'-?\d+(?:[.,]\d+)?', str(s))
    return float(m.group(0).replace(',', '.')) if m else None


def leer_ficha(html):
    """Devuelve None si no es una ficha de asesor CGO (las de DIV-POS/DIV-ING usan otro formato)."""
    q = {}
    for m in re.finditer(r'<div class="v2a v2m">\s*<span class="fak">([A-Z]+)</span>(.*?)</div>', html, re.S):
        k, resto = m.group(1), m.group(2)
        lv = re.search(r'<span class="v2lv"><b>(.*?)</b>(?:<small>(.*?)</small>)?', resto, re.S)
        q[k] = {'v': lv.group(1).strip() if lv else None, 'm': (lv.group(2) or '').strip() if lv else None}
    if not q:
        return None
    nm = re.search(r'class="v2nm"[^>]*>\s*<b>(.*?)</b>', html, re.S)
    etapas = [float(x) for x in re.findall(r'<div class="v3qb"><i class="[^"]*" style="width:\s*([\d.]+)', html)]
    paso = re.search(r'pasa el\s*([\d.,]+)\s*%\s*·\s*meta\s*([\d.,]+)', html)
    ttm = re.search(r'<b>Time to market</b>.*?<strong class="fqv[^"]*">(.*?)</strong>', html, re.S)
    pun = re.search(r'class="v2pp[^"]*">\s*([\d.,]+)\s*%', html)
    return {'nombre': re.sub(r'<[^>]+>', '', nm.group(1)).strip() if nm else '', 'q': q, 'etapas': etapas,
            'pre_pos': num(paso.group(1)) if paso else None, 'ttm': num(ttm.group(1)) if ttm else None,
            'punt': num(pun.group(1)) if pun else None}


def fecha_upd(txt, hoy):
    """«25/12 10:37» o «Corte 11/12 07:17» → date (año de hoy; si queda en el futuro, año anterior)."""
    m = re.search(r'(\d{1,2})/(\d{1,2})', str(txt or ''))
    if not m:
        return None
    try:
        d = date(hoy.year, int(m.group(2)), int(m.group(1)))
    except ValueError:
        return None
    return d if d <= hoy + timedelta(days=1) else date(hoy.year - 1, d.month, d.day)


def leer_json(p):
    try:
        with open(p, encoding='utf-8') as f:
            return json.load(f)
    except Exception:
        return None


def revisar(root, hoy=None):
    hoy = hoy or datetime.now(LIMA).date()
    F = os.path.join(root, 'fichas')
    J = os.path.join(root, 'juego')
    asis = (leer_json(os.path.join(J, 'asistencia.json')) or {}).get('a') or {}
    fichas, otras = {}, []
    for p in sorted(glob.glob(os.path.join(F, '*.html'))):
        slug = os.path.basename(p)[:-5]
        with open(p, encoding='utf-8') as f:
            d = leer_ficha(f.read())
        if d is None:
            otras.append(slug)
        else:
            fichas[slug] = d
    descanso = {}
    for s in fichas:
        reg = asis.get(s) or []
        if reg and reg[-1].get('e') in DESCANSO:
            descanso[s] = reg[-1]['e']
    activos = [s for s in fichas if s not in descanso]
    corto = lambda s: fichas[s]['nombre'] or s
    avisos = []

    def aviso(cod, texto, quienes=None):
        avisos.append({'c': cod, 't': texto, 'q': [corto(s) for s in (quienes or [])]})

    por = {}
    for k in KEYS:
        vals, sin, ceros, metas, fuera = [], [], [], set(), []
        for s in activos:
            x = fichas[s]['q'].get(k)
            v = num(x['v']) if x else None
            if x and x.get('m'):
                metas.add(x['m'])
            if v is None:
                sin.append(s)
                continue
            vals.append(v)
            if v == 0:
                ceros.append(s)
            if ('%' in str(x['v']) and not 0 <= v <= 100) or (k == 'VOL' and v > 450):
                fuera.append(s)
        por[k] = {'n': NOMBRE[k], 'con': len(vals), 'sin': len(sin), 'ceros': len(ceros),
                  'min': min(vals) if vals else None, 'max': max(vals) if vals else None, 'meta': sorted(metas)}
        if len(sin) >= 3:
            aviso('A1', '%s: sin dato en %d asesores' % (NOMBRE[k], len(sin)), sin)
        if len(metas) > 1:
            aviso('A3', '%s: metas distintas entre fichas (%s)' % (NOMBRE[k], ' y '.join(sorted(metas))))
        if fuera:
            aviso('A5', '%s: valor fuera de rango' % NOMBRE[k], fuera)
    # A2 · ceros con volumen
    prg0 = [s for s in activos if num((fichas[s]['q'].get('PRG') or {}).get('v')) == 0
            and (num((fichas[s]['q'].get('VOL') or {}).get('v')) or 0) >= 100]
    if prg0:
        aviso('A2', 'Programa en 0 % con 100 o más llamadas por día: revisar si el dato cruzó', prg0)
    ini_sem = hoy - timedelta(days=hoy.weekday())
    vol0 = []
    for s in activos:
        if num((fichas[s]['q'].get('VOL') or {}).get('v')) == 0:
            dias = [r for r in (asis.get(s) or []) if r.get('f', '') >= ini_sem.isoformat() and r.get('h')]
            if dias:
                vol0.append(s)
    if vol0:
        aviso('A2', 'Llamadas por día en 0 aunque marcó asistencia esta semana', vol0)
    # A3 · meta de llamadas vs regla del juego
    sem = leer_json(os.path.join(J, 'semanas.json')) or {}
    regla = (sem.get('reglas') or {}).get('ll')
    mv = {num(m) for m in por['VOL']['meta']} - {None}
    if regla is not None and mv and mv != {float(regla)}:
        aviso('A3', 'Meta de llamadas por día: la ficha dice %s y la regla del juego %s'
              % (' y '.join(str(int(x)) for x in sorted(mv)), regla))
    # A7 · otros indicadores
    falt = {'Calidad por etapa': [s for s in activos if len(fichas[s]['etapas']) < 4],
            'PRE → POS': [s for s in activos if fichas[s]['pre_pos'] is None],
            'Time to market': [s for s in activos if fichas[s]['ttm'] is None],
            'Puntualidad': [s for s in activos if fichas[s]['punt'] is None]}
    for n, L in falt.items():
        if len(L) >= 3:
            aviso('A7', '%s: falta en %d asesores' % (n, len(L)), L)
    # A4 · frescura
    idx = leer_json(os.path.join(F, 'index.json')) or {}
    gen = (idx.get('generado') or '')[:10]
    fresc = {'fichas': gen}
    try:
        if (hoy - date.fromisoformat(gen)).days > 1:
            aviso('A4', 'Las fichas son del %s (más de 1 día)' % gen)
    except ValueError:
        aviso('A4', 'fichas/index.json no trae la fecha del corte')
    for nombre, arch, tope in [('Seguimiento con fecha', 'seg.json', 2), ('Asistencia', 'asistencia.json', 2),
                               ('Preinscritos por día', 'predia.json', 2), ('Pagos de admisión', 'pagos.json', 2),
                               ('Historial de estrellas', 'estrellas.json', 7)]:
        d = leer_json(os.path.join(J, arch))
        f = fecha_upd((d or {}).get('upd'), hoy)
        fresc[arch] = f.isoformat() if f else None
        if d is None:
            aviso('A4', '%s: no se pudo leer juego/%s' % (nombre, arch))
        elif f is None or (hoy - f).days > tope:
            aviso('A4', '%s sin actualizar desde %s' % (nombre, (d.get('upd') or 'fecha desconocida')))
    # A6 · fichas que desaparecen
    prev = leer_json(os.path.join(F, 'salud.json')) or {}
    if prev.get('asesores') and prev['asesores'] - len(fichas) >= 2:
        aviso('A6', 'Hay %d fichas de asesor y antes había %d' % (len(fichas), prev['asesores']))
    return {'upd': datetime.now(LIMA).strftime('%d/%m %H:%M'), 'corte': idx.get('corte', ''),
            'estado': 'avisos' if avisos else 'ok', 'asesores': len(fichas), 'activos': len(activos),
            'descanso': {corto(s): e for s, e in descanso.items()}, 'otras': otras,
            'indicadores': por, 'frescura': fresc, 'avisos': avisos}


def main(root=None, hoy=None):
    root = root or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    r = revisar(root, hoy)
    with open(os.path.join(root, 'fichas', 'salud.json'), 'w', encoding='utf-8') as f:
        json.dump(r, f, ensure_ascii=False, indent=1)
        f.write('\n')
    if r['avisos']:
        print('salud: %d aviso(s) · ' % len(r['avisos']) + ' | '.join(a['t'] for a in r['avisos'][:6]))
    else:
        print('salud: OK · %d asesores' % r['asesores'])
    return r


if __name__ == '__main__':
    a = sys.argv[1:]
    main(a[0] if a else None, date.fromisoformat(a[1]) if len(a) > 1 else None)

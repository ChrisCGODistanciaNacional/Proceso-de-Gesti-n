#!/usr/bin/env python3
"""Foto diaria de las 3 estrellas (Gestión, Atención, Seguimiento) de cada asesor.
Abre la pantalla «Carrera a la Meta» en local, lee window.cabStars() y guarda el día del
último corte en juego/estrellas.json  ->  {"dias": {"AAAA-MM-DD": {"slug": "101"}}}.
Cada corte del mismo día pisa la foto del día: queda el estado del último corte.
Uso: python3 sync/estrellas_snap.py   (desde la raíz del repo; necesita playwright + chromium)"""
import asyncio, json, os, subprocess, sys, time
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'juego', 'estrellas.json')
PORT = 8791

async def main():
    from playwright.async_api import async_playwright
    idx = json.load(open(os.path.join(ROOT, 'fichas', 'index.json'), encoding='utf-8'))
    dia = (idx.get('generado') or '')[:10]
    if len(dia) != 10:
        sys.exit('fichas/index.json no trae la fecha del corte (generado)')
    srv = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT)], cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        time.sleep(1.2)
        async with async_playwright() as p:
            b = await p.chromium.launch()
            pg = await b.new_page(viewport={'width': 1440, 'height': 900})
            await pg.add_init_script("try{localStorage.setItem('cgo_ficha_asesor','%s')}catch(e){}" % idx['asesores'][0]['s'])
            await pg.goto('http://localhost:%d/index.html#cabina' % PORT)
            await pg.wait_for_function('() => window.cabStars && window.cabStars()', timeout=90000)
            rows = await pg.evaluate('() => window.cabStars()')
            await b.close()
    finally:
        srv.terminate()
    rows = [r for r in rows if r.get('v')]
    if len(rows) < 5:
        sys.exit('muy pocos asesores leídos (%d): no se guarda' % len(rows))
    d = json.load(open(OUT, encoding='utf-8')) if os.path.exists(OUT) else {'dias': {}}
    d.setdefault('dias', {})[dia] = {r['s']: r['v'] for r in sorted(rows, key=lambda r: r['s'])}
    d['upd'] = idx.get('corte', '')
    d['nota'] = 'Orden de cada valor: Gestión, Atención, Seguimiento (1 = estrella encendida en el último corte de ese día).'
    json.dump(d, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, indent=1, sort_keys=True)
    print(dia, len(rows), 'asesores', sum(r['v'].count('1') for r in rows), 'estrellas')

asyncio.run(main())

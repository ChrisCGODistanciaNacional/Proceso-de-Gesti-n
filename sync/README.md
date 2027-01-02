# Ficha de evaluación de cada asesor (pestaña «Ficha de asesor»)

La pestaña **Ficha de asesor** del Mapa de Procesos muestra, para cada asesor, la misma ficha que
arma el Tablero DIV-PRE del supervisor (gestión comercial, calidad de llamada, metas, foco de la
semana…). No se calcula aquí: se **publica** desde el último corte del tablero.

## Cómo fluye

1. Cada vez que el supervisor abre el Tablero (artefacto `A6ZRmsZQJsjgBsE6wKNSXk`), este guarda su
   «vista compartida» en su base de datos: `snap/meta` (corte, fecha, `savedAt`, partes) y
   `snapparts/ase2-<i>` (el HTML de la pestaña Asesor, ya sin datos personales de clientes).
2. La tarea programada **«📋 Ficha de asesor → Mapa de Procesos»** (cada 2 horas, 8:10–20:10 Lima)
   lee ese snapshot con `ArtifactData`, baja el `index.html` del tablero (para su CSS) y corre:

   ```bash
   python3 sync/build_fichas.py
   ```

   que genera `fichas/ficha.css`, `fichas/<asesor>.html` (una página por asesor) y
   `fichas/index.json` (versión = `savedAt` del corte, corte, lista de asesores). Si la versión
   ya estaba publicada, no hay commit.
3. `index.html` (pestaña Ficha) lee `fichas/index.json`, recuerda quién eres
   (`localStorage.cgo_ficha_asesor`; si no, intenta con `cgo_advisor_name` de Propuesta de Valor),
   muestra la ficha en un `<iframe>` de altura automática y la revisa cada 5 minutos: si hay un
   corte nuevo, aparece la ventana «¡Tu ficha se actualizó!».

## Entradas que espera el script (`sync/inputs/`, no se versionan)

| Archivo | Cómo se obtiene |
|---|---|
| `sync/inputs/snap/meta.json` | `ArtifactData` → action `get`, collection `snap`, doc_id `meta`, `out_dir` = `sync/inputs` |
| `sync/inputs/snapparts/<key>-ase2-<i>.json` | `ArtifactData` → action `list`, collection `snapparts`, `query.limit` 1000 (desde v228 cada parte lleva la clave `meta.key`; si `meta.key` falta, los ids son `ase2-<i>`), `out_dir` = `sync/inputs` (trae todas las vistas; el script usa solo `ase2-0…ase2-(parts.ase2-1)`) |
| `sync/inputs/tablero/index.html` | `Artifact` → action `read`, `path` `index.html`, `out_dir` = `sync/inputs/tablero` (si falta, se conserva `fichas/ficha.css`) |

## Reglas

- La tarea solo toca `fichas/*`. Nunca `index.html` ni `sync/build_fichas.py`.
- Los nombres de archivo salen del nombre completo del asesor (`ana-maria-padilla-parra.html`).
  Si un asesor deja de estar en el tablero, su archivo se borra en la siguiente corrida.
- El archivo descargado del Mapa (abierto desde el disco) no incluye las fichas: la pestaña muestra
  un enlace a la versión en línea.

## Customer Journey (desde 25/10/2026)

El Journey que Christopher edita en el Tablero (documento `ajustes/journey` de su base) se publica
aquí con `python3 sync/sync_journey.py`: lee `sync/inputs/ajustes/journey.json` (ArtifactData → get,
collection `ajustes`, doc_id `journey`, out_dir `sync/inputs`) y, solo si cambió, reemplaza el bloque
`<script id="cjData">` de `index.html` y sube `DATA_VERSION`. Es la única modificación de `index.html`
permitida desde la tarea programada; se hace commit de `index.html` con mensaje
"Customer Journey: sincronizado desde el Tablero".

## Entradas sin `out_dir` (desde el 04/11/2026)
ArtifactData ya no guarda en archivo los documentos que escribieron otras personas (calidad, ajustes,
historial, snap/snapparts), así que la tarea los lee **sin `out_dir`** (quedan en el registro de la
sesión) y `python3 -I sync/db_extract.py <dir> <colecciones…>` los pasa a `<dir>/<colección>/<id>.json`
(mismo formato que consumen `kit/dbprep.py.txt`, `build_fichas.py` y `sync_journey.py`).
`sync/grid2csv.py` convierte lecturas de Google Sheets (CGO_EXPORT_CRM por tramos con `get_values` y
los exports pequeños con `get_spreadsheet`) al JSON de Drive que espera `kit/prep.py.txt`.
Ambos scripts fueron autorizados por Christopher el 04/11/2026.

## Fichas de DIV-POS y DIV-ING y vistas de equipo (27/12/2026)
En la pestaña 🚀 Ficha el selector también ofrece **Equipo Distancia**, **Sede Huancayo**, **Sede Miraflores** (promedio de cada
indicador de sus asesores de preinscripción; se calcula en la página con las fichas publicadas) y **DIV-POS / DIV-ING** con sus
integrantes. Maruzzella, Karla, José y Daniel no entran en los promedios ni en el ranking: su ficha sale de `juego/div.json`,
que arma `python3 -I sync/div_ficha.py <carpeta> "dd/mm hh:mm"` con el encabezado de sus pestañas del Drive (archivos II y III;
los rangos están en la cabecera del script). Solo cifras agregadas; el incentivo no se publica.

## Salud del dato en las vistas de equipo (27/12/2026)
En Equipo Distancia, Sede Huancayo y Sede Miraflores cada indicador muestra su ventana de tiempo y la columna 🩺 Salud = % de asesores
activos con casos suficientes. Se calcula en la página (`SDEF`, `sdCtx`, `g27Salud`, `cabSalud` en index.html) con las fichas y `juego/*.json`;
no cambia ningún indicador ni la estrella. Si cambia la ventana o la fórmula de un indicador en el Tablero, actualizar su entrada en `SDEF`.

## Muestra y chats que cuentan (27/12/2026, tarde)
- Tablero v728: llamadas por día ÷ días que trabajó cada asesor; Programados y leads nuevos con los últimos 7 días cerrados y «sin muestra» con menos de 30 llamadas manuales.
- `sync/chats_ficha.py` v2.3: solo entran los chats que el asesor sí podía trabajar (`trabajable`). Uso: `python3 -I sync/chats_ficha.py tramos.json <repo> ddc.json chattigo.json`,
  donde chattigo.json = V `'🔰CHATTIGO'!A1:AG5000`. **Correr siempre la copia del repo** (tras `git pull`): una copia vieja borra «Chats útiles».
- Al tocar un indicador en las vistas de equipo sale el ranking (`g27Rank`): podio y barras.

## Pop-up de Salud y chats que no cuentan (27/12/2026, noche)
- 🩺 = cuánto de lo que hay en el sistema usa el indicador. Llamadas: contraste con `sim/genesys_dia.json` (`sdGen`). Chats: `cob` de `juego/chats.json` (v2.4, necesita el 4.º argumento). Calidad es la única muestra: manda su margen.
- El texto de cada pop-up sale de `SDX` en index.html. Si cambia un indicador, actualizar `SDEF` y `SDX`.
- Chats que no cuentan: `NOCUENTA` / `SICUENTA` en chats_ficha.py = `CH_NO` / `CH_SI` del Tablero v730. Cambiar siempre los dos.

## Archivo mensual (27/12/2026)
- `sync/mes_hist.py` (corre dentro de build_fichas.py) guarda la actividad diaria y el último valor de cada indicador por asesor en `juego/meses/AAAA-MM.json`. Subir siempre `juego/meses` junto con `fichas/`. Noviembre se rellenó desde git (commit 7847394).
- `chats_hist.json` guarda 75 días: siempre está completo el mes pasado.

## Ventana del mes en curso (27/12/2026 18:52, Christopher)
- Todos los indicadores de la ficha (asesor, sede, equipo) usan una sola ventana: del día 1 al último día cerrado, con TODOS los casos; debajo va el mes pasado («nov 135 ▲»). Días 1 a 7: gris, «juntando datos».
- Fuente: `juego/mes.json`, que arma `sync/mes_ind.py` (cabecera = uso). Crudo por día en `juego/meses/AAAA-MM.json` (`d[DD].g` Genesys, `d[DD].h` manuales, `cal`, `seg`, `cht`). Lo corre la tarea 20 en cada corte.
- Llamadas, robot, time out y fuera de cola: API de Genesys → Base Manual `📞 GEN MES` (bloque GM). `mes_ind.py` también escribe `sim/genesys_dia.json` (solo días cerrados), que alimenta el Simulador y la Bitácora.
- Programados de noviembre 2026 recontados en Genesys con la regla vigente (`progGen` en meses/2026-11.json): el historial los había guardado con la regla vieja.
- Chats: `m` de `juego/chats.json` (`a` este mes, `p` mes pasado, `cob` cobertura). `chats_ficha.py` v2.6: cada ID Mensaje cuenta una vez y «8:12» = «08:12».
- Sin referencia del mes pasado: «Seguimiento con fecha» (el CRM solo guarda la última tipificación; empieza a acumular en diciembre).
- Las estrellas y «Mi semana» siguen siendo semanales.
- `sync/hist_chats.py` (02/01/2027) guarda en `juego/meses/hist.json` los indicadores de chat del mes cerrado (primera respuesta, ritmo, mensajes por chat, chats nuevos sin responder) desde `juego/chats.json`. Lo llaman `mes_ind.py` y `chats_ficha.py` al terminar: **subir siempre `juego/meses/hist.json` junto con `juego/chats.json`**.

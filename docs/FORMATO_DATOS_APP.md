# Formato de datos que lee la app

La app lee los datos reales de `datos/procesados/`. `app/scripts/preparar-datos.js` los copia (más livianos) a `app/src/datos/reales/` al hacer `npm install` o `npm run datos`; esa carpeta no se sube al repositorio. Los tipos exactos están en `app/src/datos/tipos.ts`. Un campo sin fuente va como `null`, nunca inventado.

| Archivo | Lo arma | Formato |
| --- | --- | --- |
| `especies.json` | Tarea 3 (más `foto` en Tarea 5 y `ficha` en Tarea 6) | El de `docs/ESPECIES.md` (PR #2): `{version_formato, fuentes, especies: [...]}`, campos `nombre_comun`, `conservacion.chile`, `sonido`, etc. La app agrega dos campos opcionales: `foto` (mismo formato que `sonido`) y `ficha` (texto). |
| `lugares.geojson` | Tarea 2 | El de `docs/LUGARES.md` (PR #3): GeoJSON con `id`, `nombre`, `tipo`, `region`, `superficie_ha`, `centro`. |
| `presencia.json` | Tarea 4 | Ver abajo. |
| `zonas_aves.geojson` | Humedales y zonas (OSM, ODbL) | Igual que `lugares.geojson`, `tipo` puede ser `humedal`. La app lo copia aparte a `zonas.json` y lo junta con los lugares al mostrar. Ver `docs/ZONAS_AVES.md`. |
| `zona_piloto.json` | Aves de la zona piloto | `especies[id].clase`: `habitual`, `ocasional` o `rareza`. La app lo agrega a cada ave como `zona_piloto`. Ver `docs/ZONA_PILOTO.md`. |

## `presencia.json` (Tarea 4)

Lista de `{ "lugar": id, "especie": id, "porMes": [12 valores] }`, enero primero. Cada valor es `"muy_probable"`, `"a_veces"`, `"rara"` o `null` (sin registros). Nunca coordenadas: solo lugar.

Mientras no exista `datos/procesados/presencia.json`, la app dice "Pronto" donde iría la lista de aves por lugar. También lee `textos_wikipedia.json` (ver `docs/TEXTOS.md`) para la historia de cada ave.

## `lugares_seleccion.json` (qué lugares mostrar)

Un registro por cada lugar de `lugares.geojson` y `zonas_aves.geojson`: `mostrar`, `motivo`, `destacado`, `subzona` (solo Los Lagos: Chiloé, Llanquihue y Osorno, Patagonia Verde), `puntaje` (para ordenar), `especies`, `especies_frecuentes` (el número que conviene mostrar), `registros`, `meses_con_datos`, `con_foto`, `conteo_aproximado`. Detalle en `docs/LUGARES_SELECCION.md`.

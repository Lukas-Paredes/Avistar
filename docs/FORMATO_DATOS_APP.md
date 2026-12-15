# Formato de datos que lee la app

La app lee los datos reales de `datos/procesados/`. `app/scripts/preparar-datos.js` los copia (más livianos) a `app/src/datos/reales/` al hacer `npm install` o `npm run datos`; esa carpeta no se sube al repositorio. Los tipos exactos están en `app/src/datos/tipos.ts`. Un campo sin fuente va como `null`, nunca inventado.

| Archivo | Lo arma | Formato |
| --- | --- | --- |
| `especies.json` | Tarea 3 (más `foto` en Tarea 5 y `ficha` en Tarea 6) | El de `docs/ESPECIES.md` (PR #2): `{version_formato, fuentes, especies: [...]}`, campos `nombre_comun`, `conservacion.chile`, `sonido`, etc. La app agrega dos campos opcionales: `foto` (mismo formato que `sonido`) y `ficha` (texto). |
| `lugares.geojson` | Tarea 2 | El de `docs/LUGARES.md` (PR #3): GeoJSON con `id`, `nombre`, `tipo`, `region`, `superficie_ha`, `centro`. |
| `presencia.json` | Tarea 4 | Ver abajo. |

## `presencia.json` (Tarea 4)

Lista de `{ "lugar": id, "especie": id, "porMes": [12 valores] }`, enero primero. Cada valor es `"muy_probable"`, `"a_veces"`, `"rara"` o `null` (sin registros). Nunca coordenadas: solo lugar.

Mientras no exista `datos/procesados/presencia.json`, la app dice "Pronto" donde iría la lista de aves por lugar. También lee `textos_wikipedia.json` (ver `docs/TEXTOS.md`) para la historia de cada ave.

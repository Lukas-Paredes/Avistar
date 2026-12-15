# Formato de datos que lee la app

La app lee tres archivos. Hoy usa copias de **ejemplo (falsas)** en `app/src/datos/ejemplo/`, con la misma forma que tendrán los reales en `datos/procesados/`. Los tipos exactos están en `app/src/datos/tipos.ts`. Un campo sin fuente va como `null`, nunca inventado.

| Archivo | Lo arma | Formato |
| --- | --- | --- |
| `especies.json` | Tarea 3 (más `foto` en Tarea 5 y `ficha` en Tarea 6) | El de `docs/ESPECIES.md` (PR #2): `{version_formato, fuentes, especies: [...]}`, campos `nombre_comun`, `conservacion.chile`, `sonido`, etc. La app agrega dos campos opcionales: `foto` (mismo formato que `sonido`) y `ficha` (texto). |
| `lugares.geojson` | Tarea 2 | El de `docs/LUGARES.md` (PR #3): GeoJSON con `id`, `nombre`, `tipo`, `region`, `superficie_ha`, `centro`. |
| `presencia.json` | Tarea 4 | Ver abajo. |

## `presencia.json` (Tarea 4)

Lista de `{ "lugar": id, "especie": id, "porMes": [12 valores] }`, enero primero. Cada valor es `"muy_probable"`, `"a_veces"`, `"rara"` o `null` (sin registros). Nunca coordenadas: solo lugar.

Para pasar a datos reales se cambian las tres líneas `import ... from './ejemplo/...'` en `app/src/datos/index.ts`.

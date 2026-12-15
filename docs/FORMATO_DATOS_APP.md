# Formato de datos que lee la app

La app lee tres archivos. Hoy están en `app/src/datos/ejemplo/` con datos **falsos**. Las Tareas 2, 3 y 4 deben producir en `datos/procesados/` archivos con esta misma forma (los tipos exactos están en `app/src/datos/tipos.ts`). Un campo sin fuente va como `null`, nunca inventado.

## `especies.json` (Tarea 3, 5 y 6)

Lista de objetos:

| Campo | Tipo | Nota |
| --- | --- | --- |
| `id` | texto | estable, sin espacios (ej. `turdus-falcklandii`) |
| `nombreComun` | texto | español de Chile |
| `nombreCientifico` | texto | |
| `familia` | texto | |
| `endemica` | sí/no o `null` | |
| `migratoria` | sí/no o `null` | |
| `mesesPresente` | lista de meses 1 a 12, o `null` | solo migratorias |
| `conservacionChile` | texto o `null` | clasificación MMA |
| `conservacionUICN` | texto o `null` | |
| `sensible` | sí/no | si es sí, nunca se muestra nada más fino que el lugar |
| `ficha` | texto o `null` | 3 a 5 líneas, revisada (Tarea 6) |
| `foto` | crédito o `null` | `{archivo, autor, licencia, enlace}` (Tarea 5) |
| `canto` | crédito o `null` | igual que foto; solo licencias sin NC |

## `lugares.json` (Tarea 2)

GeoJSON `FeatureCollection`. Cada lugar es un `Polygon` o `MultiPolygon` con propiedades: `id`, `nombre`, `tipo` (`parque`, `reserva`, `monumento`, `otro`), `region`, `centro` (`[longitud, latitud]`), `superficieHa` (o `null`).

## `presencia.json` (Tarea 4)

Lista de `{ "lugar": id, "especie": id, "porMes": [12 valores] }`, enero primero. Cada valor es `"muy_probable"`, `"a_veces"`, `"rara"` o `null` (sin registros). Nunca coordenadas: solo lugar.

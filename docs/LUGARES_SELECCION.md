# Qué lugares muestra la app (`datos/procesados/lugares_seleccion.json`)

Había 190 lugares (103 SNASPE + 87 humedales y zonas de OpenStreetMap) y muchos no servían para salir a ver aves: humedales de 2 ha con un puñado de registros, reservas sin ninguna visita, o tres lugares casi en el mismo punto. Este archivo dice, para cada lugar, si la app lo muestra o lo esconde, y por qué. No se borra nada de `lugares.geojson` ni de `zonas_aves.geojson`.

Lo arma `herramientas/seleccionar_lugares.py` (solo biblioteca estándar), con los conteos de GBIF que ya están guardados (no pide nada a internet):

```bash
python3 herramientas/seleccionar_lugares.py           # arma el archivo
python3 herramientas/seleccionar_lugares.py resumen   # lista por región, con el motivo de cada uno
```

Hay que volver a correrlo cada vez que cambie `presencia.json`, `lugares.geojson` o `zonas_aves.geojson`.

## La regla

> **Desde el 16 dic 2026 manda la evidencia** (`docs/LUGARES_VERIFICADOS.md`): cada lugar se marca comprobado, dudoso o sin evidencia según visitas, personas y años. Sin evidencia nunca se muestra; humedales y zonas de OpenStreetMap necesitan estar comprobados, tener 20 ha o más, 10 o más "aves seguras" y 20 o más especies frecuentes (ya no se piden 500 registros ni 50 especies). Los parques del Estado dudosos se muestran al final, con aviso. Destacados: solo comprobados. Resultado: 106 de 190 se muestran, 17 destacados. La regla de abajo es la anterior y se usa solo si falta `lugares_evidencia.json`. Campos nuevos en el archivo: `evidencia`, `aves_seguras`, `visitas`, `observadores` (y `version_formato: 2`).


**Especies frecuentes**: especies que, al menos un mes, salen como `muy_probable` o `a_veces` en `presencia.json`. Deja fuera las aves con una sola observación suelta, que inflan el total (por ejemplo, un pelícano visto una vez desde un humedal urbano).

| | Parques, reservas y monumentos del Estado (SNASPE) | Humedales y zonas de OpenStreetMap |
| --- | --- | --- |
| Superficie | sin mínimo | al menos **20 ha** |
| Registros de aves (GBIF, desde 2000) | al menos 1 | al menos **500** |
| Especies frecuentes | al menos **20** | al menos **50** |
| Meses con registros | al menos **6** | al menos **10** |

A los del Estado se les pide menos porque son lugares oficiales, conocidos y con guardaparques; a los humedales de OpenStreetMap se les pide más porque hay muchos chicos y poco visitados.

**Sin repetidos:** si dos zonas de OpenStreetMap que pasan la regla están a menos de 3 km (centro a centro) o una queda dentro de la otra, se muestra solo la de más especies frecuentes. Ejemplos: Humedales de Maullín (RHRAP) queda y esconde a Las Lajas y al Santuario del Río Maullín; Estero Lircay esconde a Estero Coihueco (Temuco); Río Cruces y Chorocamayo esconde a Isla Teja (Valdivia).

**A mano** (`herramientas/lugares_destacados.json`, con el motivo escrito):

- `destacados`: lugares vitrina de cada región, para mostrarlos primero y con foto grande. Solo quedan destacados si además se muestran.
- `mostrar` / `ocultar`: excepciones. Hoy hay una: Santuario Bahía de Quinchao se muestra (47 especies frecuentes, 848 registros en los 12 meses, es el único lugar de Quinchao).

## Resultado (16 dic 2026)

97 de 190 lugares se muestran, 17 destacados.

| Región | Se muestran | Destacados |
| --- | --- | --- |
| La Araucanía | 15 de 33 | Conguillío, Malalcahuello, Cerro Ñielol, Huerquehue, Nahuelbuta |
| Los Ríos | 11 de 18 | Río Cruces y Chorocamayo, Puyehue, Villarrica, Reserva Costera Valdiviana, Huilo Huilo |
| Los Lagos | 23 de 63 (10 en Chiloé, 10 en Llanquihue y Osorno, 3 en Patagonia Verde) | Vicente Pérez Rosales, Alerce Andino, Pumalín, Chiloé, Tantauco, Lagos Huillinco y Cucao, Humedales de Maullín |
| Resto de Chile | 48 de 76 | — |

### Lugares que revisamos aparte

- **Humedal Urbano Vegas de Chivilcán (Temuco)** y **Labranza Alto – Camino Mollulco**: los números son reales. Chivilcán tiene 1.142 registros en 11 meses y 45 especies con 10 o más registros; Labranza, 1.752 registros en los 12 meses. Son aves comunes de campo y humedal del valle (queltehue, bandurria, taguas, patos jergón, loica, diuca, chercán de las vegas). Lo que inflaba el número era contar todas las especies (84): 20 de Chivilcán tienen solo 1 o 2 registros. Con especies frecuentes quedan 63 y 67. Se muestran.
- **Humedales urbanos muy chicos de Puerto Montt** (La Marina Sur 2 ha, Los Helechos 2 ha, Parque Luis Ebel 6 ha) y **Laguna de Huiscapi** (3 ha): tienen registros, pero son puntos dentro de la ciudad. Sus aves se ven también en los humedales grandes cercanos. Ocultos.
- **Parque Pumalín**: GBIF no aceptó su borde y se usó el contorno convexo (ver `docs/PRESENCIA.md`), así que su conteo incluye mar y alrededores (Chaitén). Queda marcado con `conteo_aproximado: true`.
- **Islotes de Puñihuil**: se esconden. Tiene 8 especies frecuentes y, por ser un lugar chico, ya no muestra el pingüino de Humboldt (regla de especies sensibles).

## Formato

```json
{"version_formato": 1, "regla": {...}, "lugares": [
 {"lugar": "parque-nacional-chiloe", "mostrar": true, "motivo": "Área protegida del Estado con datos suficientes",
  "destacado": true, "subzona": "Chiloé", "puntaje": 26, "especies": 89, "especies_frecuentes": 26,
  "registros": 242, "meses_con_datos": 8, "con_foto": true, "conteo_aproximado": false}
]}
```

| Campo | Qué es |
| --- | --- |
| `lugar` | id del lugar (de `lugares.geojson` o `zonas_aves.geojson`) |
| `mostrar` | `true` si la app lo muestra en listas y mapa; `false` si lo esconde |
| `motivo` | por qué, en palabras simples |
| `destacado` | lugar vitrina de su región (siempre con `mostrar: true`) |
| `subzona` | solo en Los Lagos: `"Chiloé"`, `"Llanquihue y Osorno"` o `"Patagonia Verde"`; `null` en las demás regiones |
| `puntaje` | para ordenar dentro de la región (hoy = especies frecuentes; más alto primero) |
| `especies` | todas las especies con al menos un registro (las filas de `presencia.json`) |
| `especies_frecuentes` | las que algún mes son `muy_probable` o `a_veces`. **Es el número que conviene mostrar** |
| `registros` | registros de aves en GBIF dentro del lugar (todos los meses) |
| `meses_con_datos` | meses del año con al menos un registro |
| `con_foto` | si `lugares_fichas.json` trae foto (hoy solo SNASPE; los humedales de OSM aún no tienen foto) |
| `conteo_aproximado` | el conteo usó un borde más amplio que el lugar (hoy Pumalín y Chepu) |

No trae coordenadas ni bordes: eso sigue en las capas. Las especies sensibles siguen la regla de siempre (no se muestran en lugares de menos de 1.000 ha).

### Subzonas de Los Lagos

Son las provincias, aproximadas con el punto central de cada lugar (no hay capa de provincias con licencia clara):

- **Chiloé**: al sur del canal de Chacao (latitud bajo 41,84° S) y al oeste de 73,3° O (isla grande y archipiélago, incluido Quinchao).
- **Patagonia Verde**: al sur del canal de Chacao y al este de 73,3° O (Hualaihué, Chaitén, Futaleufú, Palena).
- **Llanquihue y Osorno**: el resto (Puerto Montt, Puerto Varas, Maullín, Calbuco, Osorno).

## Pendientes

- Los humedales y zonas de OpenStreetMap no tienen foto ni descripción (`lugares_fichas.json` cubre solo SNASPE). Un destacado sin foto: Lagos Huillinco y Cucao, Río Cruces, Reserva Costera Valdiviana, Huilo Huilo, Tantauco y Humedales de Maullín.
- La regla usa conteos de GBIF; si más adelante se descargan de nuevo, los números cambian y algún lugar puede entrar o salir.

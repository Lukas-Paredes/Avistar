# Qué aves hay en cada lugar y mes (`datos/procesados/presencia.json`)

Lo arma `herramientas/calcular_presencia.py` (Tarea 4). La app lo lee tal cual (formato en `docs/FORMATO_DATOS_APP.md`).

```json
[
 {"lugar": "parque-nacional-la-campana", "especie": "turdus-falcklandii", "porMes": ["muy_probable", "a_veces", null, ...]}
]
```

`porMes` tiene 12 valores, enero primero: `"muy_probable"`, `"a_veces"`, `"rara"` o `null` (sin registros ese mes). **Nunca hay coordenadas**: solo el lugar. Así se cumple la regla de especies sensibles sin trato aparte: ninguna especie tiene ubicación más fina que el parque.

## De dónde salen los datos

- **GBIF** (api.gbif.org), clase Aves, solo registros con licencia **CC0 1.0 o CC BY 4.0** (GBIF tiene solo tres licencias; la tercera, CC BY-NC, queda fuera). Incluye el eBird Observation Dataset (CC BY 4.0), que llega por GBIF; no se usa la API de eBird.
- Solo observaciones en terreno (`HUMAN_OBSERVATION`, `MACHINE_OBSERVATION`, `OBSERVATION`), desde el año 2000, sin problemas de coordenadas marcados por GBIF.
- GBIF devuelve **conteos** (cuántos registros de cada especie dentro del polígono, por mes), no los puntos. Esos conteos quedan tal cual en `datos/fuentes/gbif/presencia/lugares.json` junto con la consulta usada y la fecha. Los conteos de todo Chile por mes están en `meses_chile.json`.
- **Cita:** GBIF.org (15 de diciembre de 2026), consultas a la API de búsqueda de registros. No hay DOI: un DOI de GBIF requiere una descarga con cuenta de usuario (o registrar un "derived dataset"). Ver "Pendientes".

## Cómo se pasa de conteos a nota

Para cada lugar y mes, `r` = registros de la especie ÷ registros de la especie más registrada en ese lugar y mes. Se compara con la más común (y no con el total) porque cada lista de eBird anota cada especie una vez: la más común está en casi todas las listas, así que `r` se parece a "en qué parte de las salidas se ve".

| Nota | Regla |
| --- | --- |
| `muy_probable` | `r` ≥ 0,30 y al menos 5 registros |
| `a_veces` | `r` ≥ 0,05 y al menos 2 registros |
| `rara` | cualquier otro caso con al menos 1 registro |
| `null` | sin registros ese mes |

Los mínimos de registros evitan que un lugar con muy pocas visitas diga "muy probable" por una sola observación.

## `meses_presente`, `estatus` y `migratoria` en especies.json

Se calculan con los conteos de todo Chile por mes (mismo filtro de licencias). Para corregir que en verano sale más gente a mirar aves, se usa la **proporción** de cada especie entre todos los registros de aves del mes.

- `meses_presente`: meses en que esa proporción llega al 15 % de su promedio del año. Si la especie tiene menos de 50 registros, queda vacío (con la razón en `faltantes`).
- `estatus`:
  - `residente`: está los 12 meses y ningún mes baja de la mitad de su promedio.
  - `visitante_estival`: falta al menos 3 meses y todos los que faltan están entre mayo y agosto (nunca entre noviembre y febrero).
  - `visitante_invernal`: al revés.
  - Vacío en cualquier otro caso (por ejemplo, aves que están todo el año pero mucho más en una estación, como el picaflor chico o los playeros del norte que se quedan en invierno). La razón queda en `faltantes`. Se prefiere vacío a una etiqueta equivocada.
- `migratoria`: `true` si es visitante estival o invernal, `false` si es residente, vacío si `estatus` está vacío.

`descargar_especies.py armar` llama a este cálculo, así que rearmar la lista no borra estos campos.

## Cómo se recorta cada lugar

GBIF rechaza direcciones web muy largas, así que el borde de cada lugar se simplifica (algoritmo de Douglas-Peucker) hasta caber en unos 1.700 caracteres. En `lugares.json` queda la geometría exacta que se usó y la tolerancia (en grados; 0,01° ≈ 1 km). Islotes muy chicos de un lugar con muchas islas pueden quedar fuera. Si GBIF rechaza la forma simplificada, se mandan sus partes por separado; si aun así la rechaza, se usa el contorno convexo de cada parte (tolerancia `-2`; hoy solo **Parque Pumalín**, cuyo borde así queda más amplio e incluye mar y alrededores).

## Aves amenazadas en lugares chicos

En lugares de menos de 1.000 ha no se guardan filas de especies sensibles (`SENSIBLE_MIN_HA`): un lugar chico casi marca el punto exacto. Ver `docs/ZONAS_AVES.md`.

## Humedales y zonas de OpenStreetMap

`descargar` también pide los lugares de `zonas_aves.geojson` (conteos en `datos/fuentes/gbif/presencia/zonas_aves.json`) y `armar` los junta en el mismo `presencia.json`.

## Aves que GBIF dejó sin especie (27 dic 2026)

La app creía que el tiuque era raro: 24 registros en la zona piloto y presente en solo 6 lugares. eBird le cambió el nombre a "Daptrius chimango" y el catálogo de GBIF no tiene ese nombre, así que casi todos sus registros en Chile (unos 210.000) quedaron solo con el género y no salían al contar por especie.

Se revisaron los nombres originales con 100 registros o más en Chile. A nueve aves de la app les pasa lo mismo: tiuque, carancho cordillerano, peuquito, huairavillo, chorlo cabezón, chorlo de la puna, chorlo de collar, chorlo de doble collar y chorlo nevado. `rescatar` las cuenta por su nombre original (`verbatimScientificName`) y guarda los conteos en `datos/fuentes/gbif/presencia/nombres_sin_especie.json`; `armar`, `aves_zona_piloto.py` y `verificar_lugares.py` los suman. La lista está en `SIN_ESPECIE`, en `calcular_presencia.py`.

El carancho cordillerano del sur, el carancho negro y la gallina ciega *Quechuavis decussata* también están sin especie en GBIF, pero no están en `especies.json`, así que no se agregaron. Si GBIF corrige su catálogo, hay que borrar los conteos y bajarlos de nuevo, sin `rescatar`, para no contar doble.

## Cómo actualizar

```bash
python3 herramientas/calcular_presencia.py descargar   # ~25 min, una consulta a la vez (GBIF limita)
python3 herramientas/calcular_presencia.py rescatar    # ~15 min, aves que GBIF dejó sin especie
python3 herramientas/calcular_presencia.py armar
python3 herramientas/calcular_presencia.py resumen
```

`descargar` es reanudable: solo pide los lugares que faltan. Para pedir todo de nuevo, borrar `datos/fuentes/gbif/presencia/`.

## Pendientes y límites conocidos

- **DOI**: para citar con DOI hay que crear una cuenta gratis en GBIF y registrar un "derived dataset" con las consultas. Es un trámite de Lucas (cuenta personal), no bloquea la app.
- 7 lugares no tienen ningún registro (La Portada, Lago Carlota, Laguna San Rafael, Altos de Pemehue, China Muerta, Los Queules, Los Ruiles): la app no debe mostrar lista vacía como "no hay aves", sino "aún no hay datos".
- Lugares con pocos registros (por ejemplo Contulmo, Malleco) tienen listas cortas: es falta de observaciones, no de aves.
- Pocas observaciones de aves nocturnas o difíciles: aparecen como `rara` aunque estén.

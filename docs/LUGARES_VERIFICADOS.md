# ¿Cada lugar tiene aves de verdad?

Lucas: *"no me tiren 30 pájaros distintos y yo voy y veo un peladero"*. Este documento revisa, lugar por lugar, si hay evidencia real de que ahí se ven aves, y cuáles se ven casi seguro.

## Respuesta corta (16 dic 2026)

- **Los 106 lugares que muestra la app tienen evidencia real**: 104 están **comprobados** (muchas visitas de muchas personas, en varios años y también en los últimos años) y 2 parques del Estado quedan como **dudosos** (se muestran al final de su región, con el aviso de que la lista es aproximada): Parque Nacional Hornopirén y Reserva Nacional Alto Biobío.
- **Ningún lugar "sin evidencia" se muestra.** De los 190 lugares revisados, 46 no tienen casi nadie anotando aves (0 a 7 visitas o 1 a 2 personas). Ya estaban ocultos y siguen ocultos.
- **Las listas de aves vienen de observaciones dentro del borde del lugar**, no de la región: GBIF cuenta solo registros que caen dentro del polígono de cada lugar (ver `docs/PRESENCIA.md`).
- **El número que inflaba la expectativa era "especies frecuentes"** (mediana 58 por lugar). Ahora hay un número más honesto: **aves seguras**, las que salen en al menos 1 de cada 4 listas de terreno. La mediana es **18**. Ejemplo: Humedal Vegas de Chivilcán (Temuco) tiene 63 especies frecuentes, pero 30 aves seguras (queltehue, diuca, bandurria, chirihue, zorzal…). **Recomendación para la app:** mostrar primero "Casi seguro las ves" (aves seguras) y después "Con suerte" (el resto).
- **Suben 9 lugares** que estaban ocultos solo porque tenían "pocas especies", aunque la gente va seguido y ve siempre las mismas aves: Santuario El Cañi, Parque Oncol, Rucamanque, Katalapi, Valle de Cochamó, Humedal Antiñir, Humedal Caicaén, Humedal San Juan y Humedal de Aituy. Ninguno sale.

## Cómo se mide

Con la API de GBIF, mismo borde y mismos filtros que `presencia.json` (aves, licencia CC0 o CC BY 4.0, observaciones desde el año 2000). Por lugar se cuentan:

| Medida | Qué es |
| --- | --- |
| Visitas | Listas de terreno distintas. En eBird (99 % de los registros) cada lista es una salida de una persona. Registros sueltos sin lista (casi todos de iNaturalist) cuentan como una visita cada uno |
| Personas | Observadores distintos. Solo se guarda el número, nunca nombres ni códigos |
| Años | Años con registros, y cuántos de ellos desde 2020 |
| Listas completas | Listas con 5 o más especies (deja fuera las de "vi un chucao al pasar") |
| Aves seguras | Aves que salen en al menos 1 de cada 4 listas completas (y con 3 o más registros) |

La consulta y los conteos crudos quedan en `datos/fuentes/gbif/evidencia/lugares.json`. El resultado por lugar, con la frecuencia de cada ave, está en `datos/procesados/lugares_evidencia.json`. Comandos:

```bash
python3 herramientas/verificar_lugares.py descargar   # 1 a 10 consultas a GBIF por lugar, de a una con pausa (~25 min)
python3 herramientas/verificar_lugares.py armar       # → datos/procesados/lugares_evidencia.json
python3 herramientas/seleccionar_lugares.py           # aplica la regla → lugares_seleccion.json
python3 herramientas/verificar_lugares.py tabla       # rehace la tabla de abajo
```

## La regla

| Nivel | Cuándo |
| --- | --- |
| ✅ **Comprobado** | 30 o más visitas, de 10 o más personas, en 5 o más años, y con registros en al menos 3 años desde 2020 |
| ⚠️ **Dudoso** | Tiene algo (8 o más visitas y 3 o más personas) pero no alcanza lo de arriba |
| ❌ **Sin evidencia** | Menos de 8 visitas o menos de 3 personas |

Qué hace la app con cada uno (`herramientas/seleccionar_lugares.py`):

- **Sin evidencia:** nunca se muestra.
- **Dudoso:** los humedales y zonas de OpenStreetMap no se muestran. Los parques del Estado se muestran (son oficiales y la gente igual va), pero al final de su región (`puntaje: 0`), sin vitrina y con el motivo "la lista de aves es aproximada".
- **Comprobado:** parques del Estado con 20 o más especies frecuentes y 6 o más meses con datos. Humedales y zonas de OpenStreetMap con 20 ha o más, 10 o más aves seguras y 20 o más especies frecuentes. Sigue la regla de no repetir zonas a menos de 3 km.
- **Destacados (vitrina):** solo lugares comprobados.

Las especies sensibles o amenazadas siguen la regla de siempre: en lugares de menos de 1.000 ha no aparecen, tampoco en "aves seguras".

## Límites (para no venderle humo a nadie)

- Que un lugar esté comprobado dice que **la gente va y anota aves**, no que todos los días se vean todas. Las aves seguras son lo más cercano a "casi seguro las ves", y aún así dependen de la hora, el clima y la paciencia.
- Las aves seguras se calculan con todo el año junto. Para un mes en particular sigue mandando `presencia.json` (aves de temporada).
- Los lugares grandes (Pumalín, Vicente Pérez Rosales) tienen muchas visitas en pocos sectores (los senderos y miradores más visitados). La lista sirve para esos sectores, no para todo el parque.
- eBird pone casi todos los datos. Si eBird cambiara su licencia en GBIF, habría que revisar todo.
- Los humedales urbanos chicos (menos de 20 ha) siguen ocultos aunque estén comprobados (por ejemplo La Marina Sur, Parque Luis Ebel, Los Helechos, Krahmer en Puerto Montt; Huiscapi en Temuco). Sus aves son las mismas de los humedales grandes cercanos. Si Lucas quiere una sección "humedales de ciudad, para ir a pie", se pueden sumar: la evidencia está.

## Tabla por lugar

"Frecuentes antes" = el número que se usaba hasta ahora (`especies_frecuentes`). Zona piloto primero. ★ = destacado.

<!-- tabla:inicio -->

### Región de La Araucanía

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Humedal Urbano Mallolafquen | OSM | sí | ✅ comprobado | 1901 | 487 | 23 (6) | 21 | 83 |
| Humedal Urbano La Poza y Delta del Trancura, Lago Villarrica | OSM | sí | ✅ comprobado | 1345 | 513 | 25 (7) | 18 | 74 |
| Parque Nacional Conguillío | Estado | ★ sí | ✅ comprobado | 1193 | 479 | 27 (7) | 22 | 87 |
| Monumento Natural Cerro Ñielol | Estado | ★ sí | ✅ comprobado | 467 | 315 | 25 (7) | 20 | 48 |
| Parque Nacional Huerquehue | Estado | ★ sí | ✅ comprobado | 316 | 212 | 25 (7) | 15 | 66 |
| Humedal Urbano Estero Lircay | OSM | sí | ✅ comprobado | 266 | 57 | 9 (6) | 28 | 59 |
| Parque Nacional Nahuelbuta | Estado | ★ sí | ✅ comprobado | 209 | 135 | 25 (6) | 21 | 53 |
| Reserva Nacional Malalcahuello | Estado | ★ sí | ✅ comprobado | 108 | 90 | 15 (6) | 19 | 38 |
| Santuario El Cañi | OSM | sí | ✅ comprobado | 108 | 81 | 11 (6) | 18 | 36 |
| Reserva Nacional Villarrica | Estado | sí | ✅ comprobado | 100 | 23 | 14 (6) | 17 | 33 |
| Humedal Urbano Labranza Alto - Camino Mollulco | OSM | sí | ✅ comprobado | 86 | 39 | 5 (5) | 33 | 67 |
| Humedal Urbano Vegas de Chivilcan | OSM | sí | ✅ comprobado | 79 | 58 | 15 (6) | 30 | 63 |
| Sitio Ramsar Humedales de Monkul | OSM | sí | ✅ comprobado | 57 | 39 | 6 (6) | 28 | 69 |
| Humedal Urbano Río Cautín-Sector Antumalén | OSM | sí | ✅ comprobado | 53 | 32 | 11 (6) | 30 | 65 |
| Parque Nacional Tolhuaca | Estado | sí | ✅ comprobado | 44 | 35 | 13 (4) | 29 | 53 |
| Parque Ecológico y Cultural Rucamanque | OSM | sí | ✅ comprobado | 36 | 31 | 12 (6) | 22 | 35 |
| Reserva Nacional Alto Biobío | Estado | sí | ⚠️ dudoso | 22 | 18 | 9 (4) | 26 | 33 |
| Humedal Urbano Estero Coihueco | OSM | no | ✅ comprobado | 271 | 27 | 8 (6) | 19 | 55 |
| Humedal Urbano Laguna de Huiscapi | OSM | no | ✅ comprobado | 47 | 21 | 7 (6) | 23 | 41 |
| Reserva Nacional Nalcas | Estado | no | ⚠️ dudoso | 22 | 15 | 6 (4) | 14 | 14 |
| Humedal Desembocadura Río Queule | OSM | no | ❌ sin evidencia | 7 | 9 | 4 (2) | 8 | 5 |
| Reserva Nacional Malleco | Estado | no | ❌ sin evidencia | 6 | 4 | 3 (0) | 0 | 0 |
| Humedal Urbano Laguna Temuco | OSM | no | ❌ sin evidencia | 5 | 6 | 4 (2) | 8 | 0 |
| Humedal Pumalal | OSM | no | ❌ sin evidencia | 3 | 3 | 3 (2) | 0 | 0 |
| Humedal Boroa | OSM | no | ❌ sin evidencia | 1 | 1 | 1 (0) | 0 | 0 |
| Monumento Natural Contulmo | Estado | no | ❌ sin evidencia | 1 | 1 | 1 (1) | 0 | 0 |
| Bien Nacional Protegido Predio Pellaifa | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Bien Nacional Protegido Villa Las Araucarias | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Humedal Boyeco | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Humedal San Pedro | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Humedal Urbano Las Obras | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Reserva Nacional China Muerta | Estado | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Vegas de Mahuidanche | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |

### Región de Los Lagos

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Parque Nacional Vicente Pérez Rosales | Estado | ★ sí | ✅ comprobado | 2097 | 840 | 27 (7) | 18 | 66 |
| Sitio RHRAP Humedal Marino de Coihuín | OSM | sí | ✅ comprobado | 1912 | 456 | 21 (6) | 16 | 78 |
| Parque Pumalín | Estado | ★ sí | ✅ comprobado | 1689 | 195 | 20 (7) | 19 | 79 |
| Sitio RHRAP Humedales Orientales de Chiloé | OSM | sí | ✅ comprobado | 1199 | 439 | 23 (7) | 14 | 79 |
| Sitio RHRAP Humedales de Maullín | OSM | ★ sí | ✅ comprobado | 701 | 247 | 18 (6) | 38 | 118 |
| Sistema de Humedales Hornopirén | OSM | sí | ✅ comprobado | 659 | 258 | 17 (7) | 20 | 90 |
| Santuario de la Naturaleza Lagos Huillinco y Cucao | OSM | ★ sí | ✅ comprobado | 657 | 382 | 26 (7) | 17 | 84 |
| Parque Nacional Alerce Andino | Estado | ★ sí | ✅ comprobado | 535 | 381 | 24 (7) | 16 | 54 |
| Parque Tepuhueico | OSM | sí | ✅ comprobado | 476 | 252 | 15 (6) | 21 | 75 |
| Monumento Natural Lahuen Ñadi | Estado | sí | ✅ comprobado | 328 | 325 | 18 (6) | 23 | 57 |
| Humedal Quenuir | OSM | sí | ✅ comprobado | 321 | 138 | 14 (6) | 37 | 108 |
| Circuito Humedales Pudeto Bajo | OSM | sí | ✅ comprobado | 302 | 204 | 15 (6) | 19 | 80 |
| Humedal Marino Bahía Lenca | OSM | sí | ✅ comprobado | 272 | 114 | 11 (6) | 17 | 71 |
| Sitio RHRAP Humedal de Pullao | OSM | sí | ✅ comprobado | 222 | 102 | 17 (6) | 37 | 82 |
| Parque Tantauco | OSM | ★ sí | ✅ comprobado | 189 | 94 | 16 (6) | 18 | 66 |
| Humedal Lepihue | OSM | sí | ✅ comprobado | 188 | 121 | 9 (6) | 31 | 84 |
| Santuario de la Naturaleza Valle de Cochamó | OSM | sí | ✅ comprobado | 156 | 77 | 17 (7) | 15 | 46 |
| Sitio RHRAP Humedal de Chullec | OSM | sí | ✅ comprobado | 126 | 73 | 16 (6) | 21 | 53 |
| Reserva Nacional Llanquihue | Estado | sí | ✅ comprobado | 110 | 67 | 11 (6) | 17 | 37 |
| Humedal Urbano Antiñir | OSM | sí | ✅ comprobado | 109 | 28 | 10 (6) | 18 | 41 |
| Humedal Urbano Valle Volcanes | OSM | sí | ✅ comprobado | 99 | 16 | 9 (6) | 23 | 50 |
| Santuario de la Naturaleza Parque Katalapi | OSM | sí | ✅ comprobado | 96 | 59 | 12 (6) | 22 | 37 |
| Sitio RHRAP Humedal San Juan | OSM | sí | ✅ comprobado | 64 | 42 | 12 (6) | 18 | 42 |
| Santuario de la Naturaleza Humedal Bahía de Quinchao | OSM | sí | ✅ comprobado | 60 | 45 | 10 (5) | 18 | 47 |
| Humedal Urbano Caicaén | OSM | sí | ✅ comprobado | 59 | 17 | 10 (6) | 18 | 38 |
| Sitio RHRAP Humedal de Rilán | OSM | sí | ✅ comprobado | 55 | 37 | 14 (5) | 26 | 59 |
| Parque Nacional Chiloé | Estado | ★ sí | ✅ comprobado | 51 | 23 | 17 (6) | 17 | 26 |
| Humedal de Aituy | OSM | sí | ✅ comprobado | 31 | 35 | 5 (5) | 26 | 22 |
| Parque Nacional Hornopirén | Estado | sí | ⚠️ dudoso | 18 | 16 | 6 (4) | 16 | 20 |
| Santuario de la Naturaleza Humedales del Río Maullín | OSM | no | ✅ comprobado | 2153 | 387 | 22 (7) | 14 | 99 |
| Humedal Las Lajas | OSM | no | ✅ comprobado | 359 | 170 | 16 (6) | 35 | 106 |
| Humedal Urbano Parque Luis Ebel | OSM | no | ✅ comprobado | 178 | 69 | 8 (6) | 20 | 46 |
| Humedal Los Helechos | OSM | no | ✅ comprobado | 95 | 61 | 8 (6) | 15 | 37 |
| Humedal Urbano La Marina Sur | OSM | no | ✅ comprobado | 92 | 49 | 10 (6) | 22 | 38 |
| Humedal Quinchao | OSM | no | ✅ comprobado | 56 | 43 | 9 (5) | 18 | 48 |
| Monumento Natural Islotes de Puñihuil | Estado | no | ✅ comprobado | 56 | 16 | 11 (5) | 8 | 8 |
| Humedal Urbano Pargua | OSM | no | ✅ comprobado | 36 | 44 | 6 (4) | 25 | 41 |
| Humedal Urbano Las Quemas | OSM | no | ⚠️ dudoso | 37 | 11 | 4 (4) | 33 | 41 |
| Humedal Urbano Mallinco Abtao Lawal | OSM | no | ⚠️ dudoso | 27 | 13 | 6 (6) | 17 | 23 |
| Sitio RHRAP Humedal de Teguel | OSM | no | ⚠️ dudoso | 24 | 30 | 13 (6) | 29 | 43 |
| Fundo Huinay | OSM | no | ⚠️ dudoso | 23 | 13 | 7 (4) | 18 | 22 |
| Humedal Urbano Quebrada Gramado | OSM | no | ⚠️ dudoso | 23 | 13 | 6 (6) | 11 | 9 |
| Parque Nacional Corcovado | Estado | no | ⚠️ dudoso | 23 | 16 | 9 (5) | 16 | 14 |
| Parque Nacional Tictoc - Golfo Corcovado | OSM | no | ⚠️ dudoso | 20 | 9 | 11 (5) | 11 | 8 |
| Reserva Nacional Futaleufú | Estado | no | ⚠️ dudoso | 16 | 15 | 9 (5) | 14 | 12 |
| Santuario de la Naturaleza Humedal Bahía Curaco de Vélez | OSM | no | ⚠️ dudoso | 13 | 11 | 7 (5) | 5 | 6 |
| Santuario de la Naturaleza Humedales de la Cuenca de Chepu | OSM | no | ⚠️ dudoso | 11 | 13 | 6 (4) | 11 | 8 |
| Humedal Urbano Estero Quellón | OSM | no | ⚠️ dudoso | 10 | 11 | 5 (3) | 12 | 12 |
| Humedal Tocoihue | OSM | no | ⚠️ dudoso | 9 | 11 | 8 (4) | 11 | 3 |
| Humedal Urbano San Rafael | OSM | no | ❌ sin evidencia | 14 | 2 | 2 (2) | 30 | 29 |
| Área Marina y Costera Protegida Lafken Mapu Lahual | OSM | no | ❌ sin evidencia | 7 | 5 | 4 (2) | 6 | 6 |
| Sitio RHRAP Humedal de Quinchao | OSM | no | ❌ sin evidencia | 5 | 4 | 3 (2) | 0 | 0 |
| Santuario de la Naturaleza Turberas de Aucar | OSM | no | ❌ sin evidencia | 3 | 3 | 2 (2) | 4 | 0 |
| Área Marina y Costera Protegida Fiordo Comau | OSM | no | ❌ sin evidencia | 2 | 3 | 2 (2) | 0 | 0 |
| Humedal Urbano La Marina | OSM | no | ❌ sin evidencia | 2 | 2 | 2 (2) | 0 | 0 |
| Reserva Nacional Lago Palena | Estado | no | ❌ sin evidencia | 2 | 2 | 2 (0) | 0 | 1 |
| Bien Nacional Protegido Fundo Putrihuen | OSM | no | ❌ sin evidencia | 1 | 1 | 1 (0) | 0 | 0 |
| Humedal Urbano Sistema de Humedales Ovejería | OSM | no | ❌ sin evidencia | 1 | 1 | 1 (1) | 0 | 0 |
| Humedal Urbano Pichi Llay Llay | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Humedal Urbano Rupallán | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Humedal Urbano Villa El Lago | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Santuario de la Naturaleza Turberas de Púlpito | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Santuario de la Naturaleza Turberas de Punta Lapa | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |

### Región de Los Ríos

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Santuario de la Naturaleza Humedales de Angachilla | OSM | sí | ✅ comprobado | 1645 | 393 | 20 (7) | 20 | 82 |
| Santuario de la Naturaleza Río Cruces y Chorocamayo | OSM | ★ sí | ✅ comprobado | 1441 | 318 | 21 (6) | 39 | 76 |
| Parque Nacional Puyehue | Estado | ★ sí | ✅ comprobado | 1233 | 446 | 27 (7) | 17 | 64 |
| Parque Nacional Villarrica | Estado | ★ sí | ✅ comprobado | 667 | 312 | 21 (6) | 19 | 75 |
| Reserva Biológica Huilo Huilo | OSM | ★ sí | ✅ comprobado | 543 | 215 | 15 (7) | 14 | 56 |
| Reserva Costera Valdiviana | OSM | ★ sí | ✅ comprobado | 374 | 143 | 19 (7) | 15 | 84 |
| Parque Oncol | OSM | sí | ✅ comprobado | 187 | 169 | 18 (6) | 15 | 39 |
| Santuario de la Naturaleza Humedal de Cutipay | OSM | sí | ✅ comprobado | 159 | 88 | 11 (6) | 27 | 59 |
| Reserva Costera Punta Curiñanco | OSM | sí | ✅ comprobado | 149 | 142 | 15 (6) | 17 | 60 |
| Reserva Nacional Mocho-Choshuenco | Estado | sí | ✅ comprobado | 112 | 45 | 13 (7) | 19 | 43 |
| Humedales Urbanos Bosque - Miraflores - Las Mulatas - Guacamayo | OSM | sí | ✅ comprobado | 97 | 60 | 17 (6) | 19 | 58 |
| Parque Nacional Alerce Costero | Estado | sí | ✅ comprobado | 37 | 38 | 11 (4) | 22 | 26 |
| Sistema de Humedales Urbanos Sector Isla Teja | OSM | no | ✅ comprobado | 2405 | 245 | 18 (6) | 13 | 56 |
| Humedal Urbano Krahmer | OSM | no | ✅ comprobado | 118 | 42 | 7 (6) | 16 | 36 |
| Santuario de la Naturaleza Llancahue | OSM | no | ⚠️ dudoso | 29 | 28 | 8 (6) | 20 | 30 |
| Bien Nacional Protegido Cerro Illi | OSM | no | ❌ sin evidencia | 11 | 2 | 2 (0) | 23 | 21 |
| Humedal Reina Sofia | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Humedal Urbano Collilelfu-Equil | OSM | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |

### Región Metropolitana

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Reserva Nacional Rio Clarillo | Estado | sí | ✅ comprobado | 328 | 224 | 24 (6) | 22 | 61 |
| Monumento Natural El Morado | Estado | sí | ✅ comprobado | 183 | 141 | 19 (7) | 27 | 66 |

### Región de Antofagasta

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Reserva Nacional Los Flamencos | Estado | sí | ✅ comprobado | 1488 | 829 | 27 (7) | 9 | 60 |
| Reserva Nacional La Chimba | Estado | sí | ✅ comprobado | 52 | 19 | 12 (5) | 12 | 20 |
| Parque Nacional Morro Moreno | Estado | no | ⚠️ dudoso | 18 | 12 | 11 (4) | 11 | 9 |
| Parque Nacional Llullaillaco | Estado | no | ⚠️ dudoso | 15 | 3 | 3 (1) | 11 | 11 |
| Monumento Natural Paposo Norte | Estado | no | ❌ sin evidencia | 4 | 7 | 3 (2) | 1 | 1 |
| Monumento Natural La Portada | Estado | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |

### Región de Arica y Parinacota

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Parque Nacional Lauca | Estado | sí | ✅ comprobado | 4581 | 882 | 27 (7) | 21 | 91 |
| Reserva Nacional Las Vicuñas | Estado | sí | ✅ comprobado | 490 | 200 | 16 (6) | 19 | 71 |
| Monumento Natural Salar de Surire | Estado | sí | ✅ comprobado | 114 | 59 | 17 (6) | 16 | 32 |
| Monumento Natural Quebrada de Cardones | Estado | no | ✅ comprobado | 116 | 139 | 19 (6) | 14 | 7 |

### Región de Atacama

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Parque Nacional Llanos de Challe | Estado | sí | ✅ comprobado | 284 | 170 | 16 (7) | 15 | 70 |
| Parque Nacional Nevado Tres Cruces | Estado | sí | ✅ comprobado | 128 | 70 | 20 (6) | 15 | 36 |

### Región de Atacama, Región de Antofagasta

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Parque Nacional Pan de Azucar | Estado | sí | ✅ comprobado | 139 | 81 | 22 (7) | 22 | 46 |

### Región de Aysén del General Carlos Ibáñez del Campo

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Reserva Nacional Cerro Castillo | Estado | sí | ✅ comprobado | 640 | 262 | 19 (7) | 17 | 84 |
| Parque Nacional Queulat | Estado | sí | ✅ comprobado | 163 | 143 | 19 (7) | 13 | 33 |
| Reserva Nacional Río Simpson | Estado | sí | ✅ comprobado | 146 | 126 | 16 (6) | 16 | 40 |
| Reserva Nacional Lago Jeinimeni | Estado | sí | ✅ comprobado | 145 | 75 | 16 (7) | 18 | 43 |
| Reserva Nacional Lago Cochrane | Estado | sí | ✅ comprobado | 137 | 89 | 19 (7) | 12 | 59 |
| Reserva Nacional Coihaique | Estado | sí | ✅ comprobado | 133 | 95 | 19 (7) | 18 | 45 |
| Monumento Natural Dos Lagunas | Estado | sí | ✅ comprobado | 70 | 49 | 19 (7) | 17 | 38 |
| Reserva Nacional Lago Rosselot | Estado | sí | ✅ comprobado | 37 | 34 | 12 (6) | 16 | 29 |
| Reserva Nacional Katalalixar | Estado | no | ⚠️ dudoso | 27 | 5 | 6 (1) | 2 | 3 |
| Reserva Nacional Las Guaitecas | Estado | no | ⚠️ dudoso | 22 | 5 | 5 (3) | 4 | 5 |
| Parque Nacional Isla Magdalena | Estado | no | ⚠️ dudoso | 14 | 10 | 5 (2) | 8 | 8 |
| Estero Quitralco | Estado | no | ⚠️ dudoso | 13 | 7 | 7 (3) | 16 | 19 |
| Monumento Natural Cinco Hermanos | Estado | no | ⚠️ dudoso | 9 | 10 | 5 (3) | 6 | 4 |
| Reserva Nacional Lago Las Torres | Estado | no | ❌ sin evidencia | 2 | 3 | 2 (2) | 0 | 0 |
| Parque Nacional Isla Guamblin | Estado | no | ❌ sin evidencia | 1 | 0 | 1 (0) | 0 | 0 |
| Reserva Nacional Trapananda | Estado | no | ❌ sin evidencia | 1 | 1 | 1 (1) | 0 | 0 |
| Parque Nacional Lago Carlota | Estado | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Parque Nacional Laguna San Rafael | Estado | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |

### Región de Coquimbo

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Reserva Nacional Pinguino de Humboldt | Estado | sí | ✅ comprobado | 615 | 305 | 24 (7) | 13 | 52 |
| Parque Nacional Bosque Fray Jorge | Estado | sí | ✅ comprobado | 385 | 195 | 24 (7) | 28 | 70 |
| Reserva Nacional Las Chinchillas | Estado | sí | ✅ comprobado | 307 | 69 | 20 (7) | 21 | 54 |
| Monumento Natural Pichasca | Estado | no | ❌ sin evidencia | 6 | 8 | 5 (3) | 2 | 2 |

### Región de Magallanes y Antártica Chilena

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Parque Nacional Bernardo OHiggins | Estado | sí | ✅ comprobado | 9540 | 3014 | 27 (7) | 15 | 93 |
| Parque Nacional Torres del Paine | Estado | sí | ✅ comprobado | 9146 | 2423 | 27 (7) | 17 | 91 |
| Monumento Natural Los Pinguinos | Estado | sí | ✅ comprobado | 818 | 636 | 26 (7) | 12 | 33 |
| Parque Nacional Alberto Agostini | Estado | sí | ✅ comprobado | 514 | 216 | 24 (6) | 14 | 53 |
| Reserva Nacional Magallanes | Estado | sí | ✅ comprobado | 362 | 278 | 20 (7) | 13 | 51 |
| Parque Nacional Cabo de Hornos | Estado | sí | ✅ comprobado | 353 | 203 | 23 (7) | 13 | 51 |
| Reserva Nacional Alacalufes | Estado | sí | ✅ comprobado | 289 | 68 | 21 (7) | 14 | 35 |
| Parque Nacional Pali Aike | Estado | sí | ✅ comprobado | 259 | 232 | 21 (6) | 17 | 59 |
| Monumento Natural Laguna de Los Cisnes | Estado | sí | ✅ comprobado | 127 | 133 | 22 (7) | 16 | 60 |
| Reserva Nacional Laguna Parrillar | Estado | sí | ✅ comprobado | 90 | 77 | 18 (6) | 19 | 41 |
| Monumento Natural Cueva del Milodón | Estado | sí | ✅ comprobado | 79 | 69 | 14 (7) | 15 | 27 |
| Parque Nacional Yendegaia | Estado | no | ⚠️ dudoso | 22 | 12 | 9 (2) | 2 | 6 |

### Región de Tarapacá

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Parque Nacional Volcan Isluga | Estado | sí | ✅ comprobado | 179 | 71 | 20 (6) | 13 | 78 |
| Reserva Nacional Pampa de Tamarugal | Estado | sí | ✅ comprobado | 176 | 122 | 22 (7) | 16 | 26 |
| Reserva Nacional Río Blanco | Estado | sí | ✅ comprobado | 121 | 49 | 11 (6) | 20 | 44 |

### Región de Valparaíso

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Parque Nacional Rapa Nui | Estado | sí | ✅ comprobado | 949 | 433 | 26 (7) | 7 | 20 |
| Parque Nacional La Campana | Estado | sí | ✅ comprobado | 796 | 543 | 26 (6) | 30 | 66 |
| Reserva Nacional Lago Peñuelas | Estado | sí | ✅ comprobado | 521 | 264 | 27 (7) | 34 | 98 |
| Parque Nacional Juan Fernández | Estado | sí | ✅ comprobado | 403 | 127 | 24 (5) | 13 | 31 |
| Reserva Nacional El Yali | Estado | sí | ✅ comprobado | 353 | 181 | 22 (6) | 30 | 109 |
| Monumento Natural Isla Cachagua | Estado | sí | ✅ comprobado | 278 | 314 | 21 (6) | 14 | 70 |

### Región de Ñuble

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Reserva Nacional Ñuble | Estado | no | ❌ sin evidencia | 6 | 4 | 4 (2) | 4 | 9 |
| Reserva Nacional Los Huemules | Estado | no | ❌ sin evidencia | 1 | 1 | 1 (1) | 0 | 0 |

### Región del Biobío

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Parque Nacional Laguna del Laja | Estado | sí | ✅ comprobado | 265 | 128 | 25 (7) | 25 | 98 |
| Reserva Nacional Nonguen | Estado | sí | ✅ comprobado | 148 | 103 | 13 (6) | 21 | 39 |
| Reserva Nacional Isla Mocha | Estado | no | ⚠️ dudoso | 14 | 9 | 7 (2) | 11 | 14 |
| Reserva Nacional Ralco | Estado | no | ⚠️ dudoso | 8 | 5 | 5 (3) | 14 | 19 |
| Reserva Nacional Altos de Pemehue | Estado | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |

### Región del Libertador Bernardo O'Higgins

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Reserva Nacional Río Los Cipreses | Estado | sí | ✅ comprobado | 333 | 198 | 23 (7) | 21 | 73 |
| Reserva Nacional Roblería Cobre de Lonch | Estado | no | ❌ sin evidencia | 2 | 2 | 2 (1) | 0 | 0 |
| Parque Nacional Palmas de Cocalán | Estado | no | ❌ sin evidencia | 1 | 1 | 1 (1) | 0 | 0 |

### Región del Maule

| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |
| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |
| Reserva Nacional Altos de Lircay | Estado | sí | ✅ comprobado | 492 | 314 | 23 (7) | 23 | 78 |
| Reserva Nacional Laguna de Torca | Estado | sí | ✅ comprobado | 228 | 145 | 20 (6) | 34 | 82 |
| Parque Nacional Radal 7 Tazas | Estado | sí | ✅ comprobado | 101 | 68 | 10 (5) | 19 | 35 |
| Reserva Nacional Federico Albert | Estado | sí | ✅ comprobado | 30 | 25 | 9 (4) | 15 | 27 |
| Reserva Nacional Radal 7 Tazas | Estado | no | ⚠️ dudoso | 13 | 10 | 4 (4) | 6 | 2 |
| Reserva Nacional Los Bellotos | Estado | no | ❌ sin evidencia | 4 | 6 | 4 (3) | 1 | 3 |
| Reserva Nacional Los Queules | Estado | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
| Reserva Nacional Los Ruiles | Estado | no | ❌ sin evidencia | 0 | 0 | 0 (0) | 0 | 0 |
<!-- tabla:fin -->

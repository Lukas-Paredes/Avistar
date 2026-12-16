# Más lugares: de dónde sacarlos

Lucas preguntó cómo encontrar lugares que **no están declarados** (no son parque ni humedal oficial) pero donde de verdad se ven aves. Hay tres caminos. Ninguno entra a la app sin pasar por el control de evidencia (`docs/LUGARES_VERIFICADOS.md`) y sin licencia clara.

## 1. Dónde anota aves la gente (eBird e iNaturalist vía GBIF) — hecho

GBIF deja contar, **sin bajar coordenadas**, cuántos registros de aves hay en cada comuna y cuántos sitios de eBird distintos están activos ahí. Una comuna con muchos registros y muchos sitios activos, pero con pocos lugares en la app, es donde hay que buscar lugares nuevos: costaneras, lagunas, caletas, parques urbanos.

Límite: eBird entrega sus sitios a GBIF solo como un código (por ejemplo `L5054215`), sin nombre. Los nombres de los sitios solo salen de la API de eBird, que está **prohibida** por nuestras reglas. Por eso la pista es por comuna y no por sitio.

Lo arma `herramientas/buscar_lugares_nuevos.py`.

**Qué hacer con una comuna prometedora:** buscar ahí humedales, parques y costaneras en OpenStreetMap (ODbL, vía Overture como `herramientas/descargar_osm_zonas.py`) o en la capa que mande el municipio por Transparencia; sumarlos a `zonas_aves.geojson` y correr `verificar_lugares.py`. Si no hay borde con licencia, no entra.

## 2. Fuentes oficiales

| Fuente | Qué trae | ¿Se puede usar? | Estado |
| --- | --- | --- | --- |
| Inventario Nacional de Humedales (MMA, servidor `arcgis.mma.gob.cl`, servicio SIMBIO_HUMEDALES_MASTER) | Bordes de humedales de todo Chile | **Pedir.** El servicio no declara licencia (campo de derechos vacío). Además el servidor está bloqueado en el ambiente de trabajo | Pedir por Transparencia al MMA con la licencia |
| Humedales urbanos declarados (Ley 21.202) | Bordes y decretos. A 2025 el MMA informaba más de 132 en Chile, 27 en Los Lagos (8 en Puerto Montt); Temuco y Valdivia tienen varios | **Pedir** (mismo servidor del MMA, sin licencia). Los decretos del Diario Oficial son públicos y sirven para confirmar nombre, comuna y hectáreas, no para el borde | Muchos ya están en `zonas_aves.geojson` vía OpenStreetMap |
| Santuarios de la naturaleza | Bordes oficiales | **Pedir** al MMA. La capa de BCN que usamos (SNASPE, 2019) no los trae todos | Varios ya están vía OpenStreetMap |
| Sitios Ramsar | Humedales de importancia internacional | El borde oficial está en el sitio de Ramsar con condiciones que no permiten uso comercial claro; se usa OpenStreetMap | En la zona piloto: Río Cruces (Carlos Anwandter) y Monkul ya están |
| IBA (BirdLife) y WDPA | Áreas importantes para aves y áreas protegidas | **No.** Sus términos prohíben uso comercial | Descartadas (ver `docs/CAPAS_PROPUESTAS.md`) |
| Municipios | Humedales en trámite, áreas verdes, estudios de aves | Solo si responden que permiten uso comercial | Borrador listo: `docs/SOLICITUD_TRANSPARENCIA_MUNICIPIOS.md` |

## 3. Transparencia a municipios

Ver `docs/SOLICITUD_TRANSPARENCIA_MUNICIPIOS.md`: texto para copiar, a qué municipios (74 en la zona piloto, con 29 de prioridad 1) y qué hacer con las respuestas.

## Registros de aves por comuna (zona piloto)

Registros de aves con licencia CC0 o CC BY, observaciones desde 2000, por comuna. Sirve para decidir a qué municipios escribir primero y dónde buscar lugares nuevos.

<!-- tabla:inicio -->

Consulta a GBIF del 2026-12-16. "Sitios activos" = sitios de eBird con 100 o más registros de aves en la comuna.


### Región de La Araucanía

| Comuna | Registros de aves | Sitios activos |
| --- | ---: | ---: |
| Temuco | 45.352 | 55 |
| Villarrica | 39.036 | 27 |
| Pucón | 28.874 | 36 |
| Saavedra | 20.762 | 29 |
| Lonquimay | 16.305 | 19 |
| Carahue | 13.710 | 17 |
| Curacautín | 12.657 | 20 |
| Melipeuco | 11.512 | 13 |
| Toltén | 8.096 | 12 |
| Purén | 5.118 | 13 |
| Teodoro Schmidt | 4.545 | 8 |
| Padre Las Casas | 3.979 | 6 |
| Freire | 3.962 | 7 |
| Curarrehue | 3.840 | 6 |
| Angol | 3.637 | 2 |
| Cunco | 3.295 | 3 |
| Lautaro | 2.976 | 2 |
| Loncoche | 2.887 | 2 |
| Victoria | 2.191 | 4 |
| Vilcún | 2.145 | 3 |
| Nueva Imperial | 2.066 | 4 |
| Pitrufquén | 1.347 | 1 |
| Galvarino | 1.316 | 2 |
| Collipulli | 1.194 | 2 |
| Gorbea | 913 | 3 |
| Renaico | 805 | 2 |
| Los Sauces | 759 | 0 |
| Traiguén | 690 | 1 |
| Cholchol | 682 | 1 |
| Lumaco | 553 | 1 |
| Perquenco | 308 | 0 |
| Ercilla | 303 | 0 |

### Región de Los Ríos

| Comuna | Registros de aves | Sitios activos |
| --- | ---: | ---: |
| Valdivia | 174.829 | 120 |
| Panguipulli | 26.478 | 32 |
| Lago Ranco | 20.044 | 21 |
| Mariquina | 11.120 | 19 |
| Corral | 10.159 | 16 |
| La Unión | 5.724 | 8 |
| Río Bueno | 5.697 | 10 |
| Futrono | 5.424 | 10 |
| Los Lagos | 2.871 | 4 |
| Paillaco | 1.596 | 0 |
| Máfil | 1.387 | 2 |
| Lanco | 1.292 | 1 |

### Región de Los Lagos

| Comuna | Registros de aves | Sitios activos |
| --- | ---: | ---: |
| Osorno | 161.920 | 76 |
| Puerto Montt | 135.707 | 101 |
| Puerto Varas | 97.010 | 95 |
| Ancud | 63.166 | 56 |
| Chaitén | 38.462 | 34 |
| Llanquihue | 37.908 | 29 |
| Maullín | 31.476 | 32 |
| Castro | 29.887 | 30 |
| Chonchi | 25.902 | 32 |
| Puyehue | 25.016 | 32 |
| Calbuco | 15.460 | 26 |
| Puerto Octay | 14.669 | 15 |
| San Pablo | 14.416 | 14 |
| Hualaihué | 11.297 | 20 |
| Quellón | 10.242 | 20 |
| Los Muermos | 9.911 | 13 |
| San Juan de la Costa | 8.855 | 13 |
| Cochamó | 8.651 | 12 |
| Frutillar | 8.133 | 9 |
| Río Negro | 7.351 | 8 |
| Curaco de Vélez | 4.630 | 3 |
| Dalcahue | 3.843 | 7 |
| Futaleufú | 3.762 | 5 |
| Quemchi | 3.239 | 4 |
| Queilén | 2.981 | 6 |
| Purranque | 2.936 | 5 |
| Quinchao | 2.656 | 3 |
| Palena | 1.855 | 2 |
| Puqueldón | 1.491 | 2 |
| Fresia | 1.419 | 0 |
<!-- tabla:fin -->

Fuentes consultadas el 16 dic 2026: [Diario Oficial, decreto Humedal San Rafael y Pudeto Bajo](https://www.diariooficial.interior.gob.cl/publicaciones/2022/03/04/43194/01/2094939.pdf), [MMA: Parque La Paloma, Puerto Montt](https://mma.gob.cl/nuevo-humedal-urbano-en-puerto-montt-parque-la-paloma-se-suma-a-la-red-de-humedales-protegidos/), [BioBioChile: Estero Coihueco](https://www.biobiochile.cl/noticias/nacional/region-de-la-araucania/2023/12/31/ministerio-de-medio-ambiente-declara-humedal-urbano-el-estero-coihueco-en-temuco.shtml), [Tercer Tribunal Ambiental: anulación parcial Coihueco](https://3ta.cl/noticias/tribunal-ambiental-anulo-parcialmente-declaratoria-de-humedal-urbano-estero-coihueco-en-temuco/), [servicio de mapas MMA](https://arcgis.mma.gob.cl/server/rest/services/SIMBIO/SIMBIO_HUMEDALES_MASTER/MapServer/layers).

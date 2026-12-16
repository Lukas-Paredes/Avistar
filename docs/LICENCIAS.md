# Licencias y fuentes

Todo lo que entra a `datos/procesados/` (y después a la app) necesita una fila aquí. **Nada entra sin su fila.**
Reglas completas: [REGLAS_DE_DATOS_Y_FOTOS.md](REGLAS_DE_DATOS_Y_FOTOS.md).

Cómo llenar la tabla:

- **Archivos**: ruta dentro de `datos/procesados/`. Se puede usar comodín, por ejemplo `fotos/*.webp`. Varias rutas separadas por coma.
- **Licencia**: solo licencias que permiten uso comercial (Dominio público, CC0, CC BY, CC BY-SA, ODbL, datos oficiales de uso libre). Nada con NC ni ND.
- **Fecha**: fecha de descarga, en formato AAAA-MM-DD.

El validador (`python3 herramientas/validar_licencias.py`) revisa que cada archivo tenga su fila, que la fila esté completa y que la licencia no sea NC ni ND.

| Archivos | Fuente | Autor | Licencia | Enlace | Fecha |
| --- | --- | --- | --- | --- | --- |
| `mapa_base_chile.geojson` | Natural Earth 1:10m (admin 1 regiones, admin 0 países, lagos), rama master versión 5.2.0-pre, simplificado con `herramientas/mapa_base_chile.py` | Natural Earth (Tom Patterson, Nathaniel Vaughn Kelso y colaboradores) | Dominio público | https://github.com/nvkelso/natural-earth-vector/tree/master/geojson | 2026-12-15 |
| `especies.json` | GBIF: especies de aves con registros en Chile y su taxonomía (api.gbif.org) | GBIF.org y las instituciones que publican los registros | CC BY 4.0 | https://www.gbif.org/ | 2026-12-15 |
| `especies.json` | Nómina de especies según estado de conservación, Reglamento de Clasificación de Especies (nombre común chileno, endemismo, categoría y decreto) | Ministerio del Medio Ambiente de Chile | Dato oficial de uso libre | https://clasificacionespecies.mma.gob.cl/ | 2026-12-15 |
| `especies.json` | Wikidata: nombres en español, categoría UICN y endemismo | Colaboradores de Wikidata | CC0 1.0 | https://www.wikidata.org/ | 2026-12-15 |
| `especies.json` | Nombres comunes en español recogidos por GBIF desde Catalogue of Life | Catalogue of Life | CC BY 4.0 | https://www.catalogueoflife.org/ | 2026-12-15 |
| `especies.json` | Nombres comunes en español recogidos por GBIF desde ITIS | Integrated Taxonomic Information System | CC0 1.0 | https://www.itis.gov/ | 2026-12-15 |
| `especies.json` | Wikimedia Commons: enlaces a grabaciones de cantos (autor, licencia y página guardados en cada ave) | Autor indicado en cada ave | CC0, dominio público, CC BY o CC BY-SA (según cada grabación) | https://commons.wikimedia.org/ | 2026-12-15 |
| `especies.json` | xeno-canto: enlaces a grabaciones de cantos; se revisa la licencia de cada grabación por separado y se guardan autor, licencia y página en cada ave | Autor indicado en cada ave | CC0, CC BY o CC BY-SA (según cada grabación; las demás se descartan) | https://xeno-canto.org/ | 2026-12-15 |
| `especies.json` | iNaturalist (observaciones grado de investigación, vía GBIF): enlaces a sonidos; licencia revisada sonido por sonido y guardada con autor y página en cada ave | Autor indicado en cada ave | CC0, CC BY o CC BY-SA (según cada sonido; los demás se descartan) | https://www.inaturalist.org/ | 2026-12-15 |
| `especies.json` | Wikipedia en español, «Anexo:Aves de Chile» (revisión 176552430): nombre común usado en Chile y marcas endémica, accidental, hipotética, introducida y extinta | Colaboradores de Wikipedia (historial del artículo) | CC BY-SA 4.0 | https://es.wikipedia.org/w/index.php?oldid=176552430 | 2026-12-15 |
| `lugares.geojson` | Mapoteca SIIT, capa "Áreas Silvestres Protegidas del Estado" (`Snaspe.zip`, archivos de 2019). Original en `datos/fuentes/bcn_snaspe/Snaspe.zip` (sha256 `f3fa0c6f…9f64`), descargado por Lucas y subido al proyecto porque el sitio bloquea descargas desde la nube. Convertido con `herramientas/procesar_snaspe.py` (bordes simplificados, nombres sin abreviar). | Biblioteca del Congreso Nacional de Chile (BCN) | Dato oficial de uso libre, citando a la BCN como fuente ("pueden usar libremente esta información, señalando como fuente a la Biblioteca del Congreso Nacional de Chile") | https://www.bcn.cl/siit/mapas_vectoriales/index_html | 2026-12-15 |
| `textos_wikipedia.json` | Wikipedia en español: resumen y secciones del artículo de cada ave (título, enlace, revisión e historial guardados en cada ave) | Colaboradores de Wikipedia (lista completa en el historial de cada artículo) | CC BY-SA 4.0 | https://es.wikipedia.org/ | 2026-12-15 |
| `textos_wikipedia.json` | Wikidata: qué artículo de Wikipedia corresponde a cada ave | Colaboradores de Wikidata | CC0 1.0 | https://www.wikidata.org/ | 2026-12-15 |
| `presencia.json` | GBIF: conteo de registros de aves por lugar y mes (lugares SNASPE y humedales/zonas de `zonas_aves.geojson`) (solo registros CC0 1.0 o CC BY 4.0, observaciones desde 2000; incluye eBird Observation Dataset vía GBIF). Conteos y consultas en `datos/fuentes/gbif/presencia/`. Ver docs/PRESENCIA.md | GBIF.org y las instituciones que publican los registros (citadas en GBIF) | CC BY 4.0 | https://www.gbif.org/ | 2026-12-15 |
| `especies.json` | GBIF: conteo de registros de aves por mes en todo Chile (CC0 1.0 o CC BY 4.0) para `meses_presente`, `estatus` y `migratoria` | GBIF.org y las instituciones que publican los registros | CC BY 4.0 | https://www.gbif.org/ | 2026-12-15 |
| `relieve.json` | Copernicus DEM GLO-90 (modelo de terreno, Cloud Optimized GeoTIFF del bucket público copernicus-dem-90m en AWS), sombreado con `herramientas/relieve.py` para La Araucanía, Los Ríos y Los Lagos | © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, entregado bajo COPERNICUS por la Unión Europea y la ESA; todos los derechos reservados | Licencia Copernicus DEM (GLO-90 de uso libre para el público general, también comercial, citando la fuente) | https://registry.opendata.aws/copernicus-dem/ | 2026-12-15 |
| `zonas_aves.geojson` | OpenStreetMap: humedales (`natural=wetland`) y áreas protegidas (`boundary=protected_area`, `leisure=nature_reserve`) de La Araucanía, Los Ríos y Los Lagos, tomadas de la copia de Overture Maps (release 2026-11-18.0, `theme=base`, tipos `land_use` y `land`) en Amazon S3. Original sin editar en `datos/fuentes/osm/`. Filtrado con `herramientas/procesar_zonas_aves.py`. Este archivo queda bajo ODbL (ver docs/ZONAS_AVES.md) | Colaboradores de OpenStreetMap; distribución Overture Maps Foundation | ODbL 1.0 (atribución: "© colaboradores de OpenStreetMap, Overture Maps Foundation") | https://www.openstreetmap.org/copyright | 2026-12-16 |
| `zona_piloto.json` | GBIF: conteo de registros de aves por región (GADM) y mes en La Araucanía, Los Ríos y Los Lagos (solo CC0 1.0 o CC BY 4.0, observaciones desde 2000). Conteos en `datos/fuentes/gbif/presencia/zona_piloto.json`. Ver docs/ZONA_PILOTO.md | GBIF.org y las instituciones que publican los registros | CC BY 4.0 | https://www.gbif.org/ | 2026-12-16 |
| `lugares_seleccion.json` | Selección de lugares que muestra la app (mostrar u ocultar, destacados, subzona de Los Lagos). Se calcula con `herramientas/seleccionar_lugares.py` a partir de los conteos de GBIF ya guardados (`datos/fuentes/gbif/presencia/`) y `presencia.json`; los destacados y excepciones están escritos a mano en `herramientas/lugares_destacados.json`. No trae bordes ni coordenadas. Ver docs/LUGARES_SELECCION.md | GBIF.org y las instituciones que publican los registros (conteos); criterio propio del proyecto | CC BY 4.0 | https://www.gbif.org/ | 2026-12-16 |
| `mundos.json` | Mundos del álbum (bosque del sur, lagos y humedales, costa y mar, cordillera, campo y ciudad) por ave. Se calcula con `herramientas/armar_mundos.py` desde `presencia.json` y los nombres de los lugares, con correcciones por familia y a mano (`herramientas/mundos_a_mano.json`). No trae coordenadas. Primera versión, para revisar | GBIF.org y las instituciones que publican los registros (presencia); criterio propio del proyecto | CC BY 4.0 | https://www.gbif.org/ | 2026-12-16 |
| `fotos.json`, `fotos/*.webp` | Wikimedia Commons: foto principal de cada ave según Wikidata; licencia, autor y enlace revisados foto por foto y guardados en `fotos.json` (ver `docs/FOTOS.md`) | Autor indicado en cada foto | CC0, dominio público, CC BY o CC BY-SA (según cada foto; las demás se descartan) | https://commons.wikimedia.org/ | 2026-12-16 |
| `fotos.json`, `fotos/*.webp` | iNaturalist, observaciones grado de investigación publicadas en GBIF (conjunto 50c9509d-22c7-4a22-a47d-8c48425ef4a7); licencia revisada foto por foto | Autor indicado en cada foto | CC0, CC BY o CC BY-SA (según cada foto; las demás se descartan) | https://www.gbif.org/dataset/50c9509d-22c7-4a22-a47d-8c48425ef4a7 | 2026-12-16 |
| `fotos.json` | Wikidata: qué foto de Commons corresponde a cada ave (propiedad P18) | Colaboradores de Wikidata | CC0 1.0 | https://www.wikidata.org/ | 2026-12-16 |
| `lugares_fichas.json`, `lugares_fotos/*.webp` | Wikimedia Commons: foto de cada lugar (la de Wikidata o una de su categoría de Commons); licencia, autor y enlace revisados foto por foto y guardados en `lugares_fichas.json` (ver `docs/LUGARES_FICHAS.md`) | Autor indicado en cada foto | CC0, dominio público, CC BY o CC BY-SA (según cada foto; las demás se descartan) | https://commons.wikimedia.org/ | 2026-12-16 |
| `lugares_fichas.json` | Wikipedia en español: primeras oraciones del artículo de cada lugar (título, enlace, revisión e historial guardados en cada lugar) | Colaboradores de Wikipedia (lista completa en el historial de cada artículo) | CC BY-SA 4.0 | https://es.wikipedia.org/ | 2026-12-16 |
| `lugares_fichas.json` | Wikidata: qué foto, categoría de Commons y artículo de Wikipedia corresponden a cada lugar | Colaboradores de Wikidata | CC0 1.0 | https://www.wikidata.org/ | 2026-12-16 |

## Recursos de la app (no son datos)

Letras y bibliotecas que van dentro de la app. Todas permiten uso comercial.

| Recurso | Fuente | Autor | Licencia | Enlace | Fecha |
| --- | --- | --- | --- | --- | --- |
| Letra Bricolage Grotesque (títulos), paquete `@expo-google-fonts/bricolage-grotesque` | Google Fonts | Mathieu Triay | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Bricolage+Grotesque | 2026-12-16 |
| Letra Figtree (texto), paquete `@expo-google-fonts/figtree` | Google Fonts | Erik Kennedy | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Figtree | 2026-12-16 |
| Letra Atkinson Hyperlegible ("Letra más fácil de leer"), paquete `@expo-google-fonts/atkinson-hyperlegible` | Google Fonts | Braille Institute of America | SIL Open Font License 1.1 | https://fonts.google.com/specimen/Atkinson+Hyperlegible | 2026-12-16 |
| Motor de mapas MapLibre GL JS 5 | MapLibre | Colaboradores de MapLibre | BSD 3-Clause | https://github.com/maplibre/maplibre-gl-js | 2026-12-15 |

## Marca de la app (fuera de `datos/procesados/`)

- `app/assets/icon.png`, `android-icon-*.png`, `splash-icon.png`, `favicon.png`, `logo.png`, `logo_blanco.png`: logo del chucao, propiedad de Avistar. Lo hizo Lucas con Gemini el 2026-12-16 a partir de dos fotos de referencia CC0 1.0 de Ricardo Barrientos en iNaturalist (https://www.inaturalist.org/photos/629699330 y https://www.inaturalist.org/photos/629699381). Al ser CC0, el logo no hereda condiciones de licencia. Originales en `/mnt/project-files/logo/`.

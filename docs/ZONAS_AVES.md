# Humedales y otras zonas para ver aves (`datos/procesados/zonas_aves.geojson`)

Además de los parques y reservas del Estado (`lugares.geojson`, SNASPE), la app muestra humedales, santuarios de la naturaleza, sitios Ramsar, sitios de la Red Hemisférica de Reservas para Aves Playeras (RHRAP) y algunas áreas protegidas privadas conocidas de **La Araucanía, Los Ríos y Los Lagos**. Revisado el 2026-12-16.

## Fuente y licencia

- **OpenStreetMap**, licencia **ODbL 1.0**. Es la única fuente con licencia clara para uso comercial (ver `docs/CAPAS_PROPUESTAS.md`: IBA/BirdLife y WDPA prohíben uso comercial; las capas del MMA/SMA no publican licencia).
- Los servidores de OpenStreetMap (Overpass, Geofabrik) no están permitidos en el ambiente de trabajo. Se usó la copia que publica **Overture Maps Foundation** en Amazon S3 (release `2026-11-18.0`, `theme=base`, tipos `land_use` y `land`), que trae los mismos objetos de OSM con sus etiquetas originales y su id OSM. Cada objeto descargado dice `ODbL-1.0` en su campo de licencia.
- Original sin editar: `datos/fuentes/osm/overture_osm_zona_piloto.geojson` (3.210 objetos dentro de la caja de la zona).
- Atribución que debe verse en la app: **"© colaboradores de OpenStreetMap"** (va en la esquina del mapa y en la pantalla de cada zona).

### Qué exige la ODbL (hecho el 23 dic 2026)

`zonas_aves.geojson` es una base de datos derivada de OSM, así que queda bajo ODbL. Si la app la usa en público hay que **ofrecer una copia** del archivo (o de los cambios) a quien la pida, en formato legible por máquina. Por eso va en un archivo aparte (no se mezcla con la capa de la BCN) y la app lo lee por separado (`app/src/datos/reales/zonas.json`). La pantalla de créditos tiene el enlace para bajar `zonas_aves.geojson` desde este repositorio público (`app/src/datos/contacto.ts`). Si el repositorio pasa a privado, hay que mover el archivo a la web y cambiar ese enlace.

## Cómo se arma

```bash
pip install pyarrow shapely                       # solo para descargar
python3 herramientas/descargar_osm_zonas.py       # lee de S3 solo los bloques de la zona (~1 min)
python3 herramientas/procesar_zonas_aves.py       # solo biblioteca estándar
python3 herramientas/validar_lugares.py datos/procesados/zonas_aves.geojson
python3 herramientas/calcular_presencia.py descargar   # pide a GBIF solo los lugares que faltan
python3 herramientas/calcular_presencia.py armar
```

### Reglas para que una zona entre

1. **Entra:** humedal con nombre (`natural=wetland` con nombre tipo "Humedal…", "Vega…", "Mallín…", "Laguna…"), humedal urbano, santuario de la naturaleza, sitio Ramsar o RHRAP, área pública protegida (parque, reserva o monumento nacional, bien nacional protegido, área marina costera protegida) o área privada **con ficha en Wikidata** (señal de que es conocida y abierta, como Parque Tantauco, Huilo Huilo, Parque Oncol o la Reserva Costera Valdiviana).
2. **No entra:** espacios costeros marinos y territorios indígenas (son de comunidades, no lugares turísticos), reservas de la biósfera (enormes y encima de otras áreas), reservas marinas de cultivo, áreas privadas sin ficha en Wikidata (no sabemos si se pueden visitar; no queremos mandar gente a un fundo cerrado) y nombres que no son nombres ("sn", "Humedal", "Chacra 7").
3. **Solo la zona piloto.** La región sale del mapa base de Natural Earth; en la costa, donde ese mapa es grueso, se usa la región más cercana. Áreas de Argentina quedan fuera.
4. **Sin repetir SNASPE:** si la mitad o más del área ya está en `lugares.geojson`, o el nombre es el mismo, no entra.
5. **Sin repetir entre ellas:** partes con el mismo nombre se juntan; un área nueva que queda en un 80 % o más dentro de otra nueva más grande se junta con esa (su nombre queda en `incluye`).
6. **Mínimo 2 hectáreas.**

Lo que quedó fuera y por qué: `datos/revision/zonas_aves_informe.json`.

### Resultado

87 zonas: 21 en La Araucanía, 14 en Los Ríos y 52 en Los Lagos. 67 humedales (urbanos, santuarios, Ramsar, RHRAP y humedales con nombre), 19 otras áreas (santuarios de bosque, bienes nacionales protegidos, áreas marinas costeras, privadas conocidas) y 1 parque nacional nuevo que no estaba en la capa SNASPE de 2019 (Tictoc–Golfo Corcovado).

## Formato

Igual que `lugares.geojson` (ver `docs/LUGARES.md`), con `tipo` que ahora también puede ser `"humedal"`, y estos campos extra:

| Campo | Qué es |
| --- | --- |
| `fuente` | `"OpenStreetMap"` |
| `osm` | ids de los objetos OSM (`w123@v` = camino, `r123@v` = relación) |
| `wikidata` | ficha en Wikidata, si OSM la trae |
| `etiquetas_osm` | etiquetas útiles de OSM (`protection_title`, `wetland`, `operator`, `website`…) |
| `incluye` | nombres de áreas más chicas que se juntaron con esta |

`superficie_ha` va vacío (OSM no trae superficie oficial); `superficie_calculada_ha` se calcula del borde.

## Aves amenazadas en lugares chicos

Un humedal de pocas hectáreas casi marca el punto exacto donde está un ave (por ejemplo, donde anida). Por la regla 3 de `CLAUDE.md`, **en lugares de menos de 1.000 ha no se dice qué aves sensibles (amenazadas) se han visto**: `calcular_presencia.py armar` saca esas filas de `presencia.json` (`SENSIBLE_MIN_HA`). Vale para todos los lugares, también los de SNASPE (19 lugares SNASPE chicos pierden 96 filas; por ejemplo, los Islotes de Puñihuil ya no muestran el pingüino de Humboldt). La app avisa en esos lugares: "Para cuidar a las aves amenazadas, en lugares chicos no mostramos cuáles se han visto". Las aves sensibles siguen en el álbum y en su ficha, solo sin lugar chico.

## Accesos por calle (27 dic 2026)

Un humedal de orilla puede rodear un pueblo entero. Caicaén (Calbuco) decía "0,8 km" (al borde más cercano) y "Cómo llegar" mandaba al centro del dibujo, en la otra punta. `herramientas/accesos_zonas.py` guarda en `datos/procesados/accesos_zonas.json` puntos en calles públicas junto al borde de cada humedal, y la app usa el más cercano a la persona tanto para los km como para "Cómo llegar". Los km son en línea recta: si hay agua entremedio, el camino puede ser más largo. Los accesos salen del mapa y no se han revisado en terreno.

Cada acceso dice cerca de qué pueblo o caserío queda (OpenStreetMap). Además se marca el que tiene más especies anotadas en GBIF a 400 m o menos, con al menos 5 días de registros desde 2010. Si queda a más de 1 km del más cercano a la persona, la ficha deja elegir entre "El más cerca de ti" y "Donde hay más aves anotadas". Que haya más aves anotadas también depende de cuánta gente va a mirar ahí. Los conteos se bajan con `python3 herramientas/accesos_zonas.py aves`.

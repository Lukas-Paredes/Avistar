# Capa de lugares (parques, reservas y monumentos)

Es la base del mapa: cada lugar es un área con nombre, tipo, región, superficie, un punto central y su borde.

## De dónde sale

| Qué | Fuente | Condiciones |
| --- | --- | --- |
| Áreas Silvestres Protegidas del Estado (SNASPE) | Biblioteca del Congreso Nacional (BCN), Mapoteca SIIT, archivo `Snaspe.zip`: <https://www.bcn.cl/siit/mapas_vectoriales/index_html> | La página dice: *"pueden usar libremente esta información, señalando como fuente a la Biblioteca del Congreso Nacional de Chile"*. Es material referencial, no sirve para precisión geodésica (para la app basta). |

Enlace directo del archivo (según la página de la Mapoteca): `https://www.bcn.cl/obtienearchivo?id=repositorio/10221/10404/2/Snaspe.zip`.
La página no dice la fecha de la capa; los archivos dentro del zip son de 2019. Por eso hay parques nuevos que faltan: ver [LUGARES_FALTANTES.md](LUGARES_FALTANTES.md).

## Cómo se genera

```bash
# 1. Descargar el original (se guarda tal cual, no se edita)
curl -L -o datos/fuentes/bcn_snaspe/Snaspe.zip \
  "https://www.bcn.cl/obtienearchivo?id=repositorio/10221/10404/2/Snaspe.zip"

# 2. Convertir a GeoJSON liviano
python3 herramientas/procesar_snaspe.py

# 3. Revisar
python3 herramientas/validar_lugares.py
python3 -m pytest
```

Después de descargar, agregar la fila de `lugares.geojson` en [LICENCIAS.md](LICENCIAS.md) con la fecha de descarga.

## Qué hace el convertidor (`herramientas/procesar_snaspe.py`)

- Lee el shapefile directo desde el zip, sin descomprimir ni tocar el original.
- Pasa las coordenadas a longitud y latitud (WGS84). Entiende coordenadas geográficas y UTM. Si la capa viniera en un datum antiguo (PSAD56 o SAD69) se detiene y avisa, para no dejar los bordes corridos.
- Junta en un solo lugar las filas con el mismo nombre (por ejemplo un parque con varias islas).
- Simplifica los bordes a unos 100 m (tolerancia 0,001°) y redondea a 5 decimales (~1 m), para que el archivo pese poco en el teléfono. Descarta islotes de menos de 1 ha (salvo el área principal). Si al simplificar un borde queda cruzado, lo simplifica menos.
- Elige un punto central que cae siempre dentro del área (no en el mar ni en un hueco).

## Campos de cada lugar (`datos/procesados/lugares.geojson`)

| Campo | Qué es |
| --- | --- |
| `id` | Identificador corto, por ejemplo `parque-nacional-la-campana` |
| `nombre` | Nombre para mostrar, por ejemplo "Parque Nacional La Campana" |
| `tipo` | `parque`, `reserva`, `monumento` (u `otro` si la fuente no lo deja claro) |
| `categoria_fuente`, `nombre_fuente` | Lo que dice la fuente, sin cambios |
| `region` | Región o regiones, según la fuente |
| `superficie_ha` | Superficie oficial en hectáreas según la fuente. Vacía si la fuente no la trae (no se inventa) |
| `superficie_calculada_ha` | Superficie medida sobre el borde (referencial) |
| `centro` | `[longitud, latitud]` de un punto dentro del área |

El borde va como `Polygon` o `MultiPolygon` (estándar GeoJSON RFC 7946).

## Resultado de la versión descargada (15 dic 2026)

- 103 lugares: 38 parques, 48 reservas, 16 monumentos y 1 santuario ("Estero Quitralco", queda como `otro`). Pesa 4,2 MB.
- La capa viene en Web Mercator (EPSG:3857); el convertidor la pasa a longitud y latitud.
- La fuente abrevia los nombres ("P.N.Lauca"); en `nombre` se escriben completos y `nombre_fuente` queda tal cual.
- La misma región viene escrita de varias formas ("Araucania" / "Araucanía", "Bío-Bío"); se unifica la escritura, sin cambiar la región.
- La fuente no trae superficie oficial: `superficie_ha` queda vacía.
- Se descartaron 12 polígonos chicos sin nombre (Aysén y Magallanes) y 4 anillos inválidos de la fuente.

Cosas raras de la fuente, que se dejan como vienen (no se inventa):

- **Reserva Nacional Río Blanco** dice "Región de Tarapacá", pero su borde está en la Región de Valparaíso (Los Andes).
- **Radal Siete Tazas** aparece dos veces, como parque y como reserva.
- **Parque Pumalín** figura sin "Nacional" (en 2019 era privado; hoy es Parque Nacional Pumalín Douglas Tompkins).

## Ubicaciones sensibles

Esta capa son áreas completas (parques y reservas), que ya son públicas. No contiene nidos ni puntos de especies. Cuando se crucen aves con lugares (Tarea 4), las especies sensibles se muestran solo a nivel de lugar.

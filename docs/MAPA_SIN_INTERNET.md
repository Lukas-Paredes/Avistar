# Mapa sin internet

En los parques casi nunca hay señal. Estado y plan:

| Parte | Sin internet | Estado |
| --- | --- | --- |
| Aves, lugares y "aves de este mes" | Sí: van dentro de la app | Listo |
| Anotar ("La vi") | Sí: se guarda en el teléfono | Listo |
| "¿Dónde estoy?" | Sí: el GPS no usa internet | Listo |
| Motor del mapa (MapLibre GL) | Sí: va dentro de la app (`app/scripts/empaquetar-mapa.js`) | Listo |
| Parques sobre el mapa | Sí: fondo liso con los parques encima si no carga el mapa base | Listo |
| Mapa base de Chile con poco detalle (costa, regiones, países vecinos, lagos grandes) | Incluido en la app (180 KB, Natural Earth, dominio público). Se ve cuando no hay señal | Listo |
| Relieve (sombra de cerros) en La Araucanía, Los Ríos y Los Lagos | Incluido en la app (1,3 MB, Copernicus DEM). Se ve con y sin internet | Listo (zona piloto) |
| Relieve del resto de Chile | Incluido en la app | Pendiente |
| Más detalle en el mapa base (ciudades, rutas) | Incluido en la app | Pendiente |
| Mapa detallado por parque (senderos, ríos) | Se descarga con wifi antes de salir | Pendiente. **Lucas decide después** si es gratis o Premium |

Datos para el mapa base y los detallados: OpenStreetMap (ODbL, citar "© OpenStreetMap"), en un archivo PMTiles generado una vez y guardado con su fila en LICENCIAS.md. Nunca desde tile.openstreetmap.org.

## Mapa de Chile sin internet

`herramientas/mapa_base_chile.py` arma `datos/procesados/mapa_base_chile.geojson` desde Natural Earth (dominio público): las 16 regiones, Argentina, Bolivia y Perú, y los lagos grandes, simplificado a ~1 km. Al instalar la app, `app/scripts/empaquetar-mapa.js` lo copia dentro del código. Si el mapa en línea no carga, se dibuja este mapa en su lugar, con los lugares encima.

![Mapa de Chile sin internet](capturas/mapa-sin-internet-chile.png)

La idea viene del proyecto de cartografía costera de Lucas (toda la geografía de fondo va dentro del archivo, nunca se pide a un servidor).

## Relieve (zona piloto)

`herramientas/relieve.py` (adaptado del constructor de relieve del proyecto costero de Lucas) lee el modelo de terreno Copernicus GLO-90 y arma teselas de sombra transparentes, zoom 5 a 9, para las regiones que se le pidan. Hoy: La Araucanía, Los Ríos y Los Lagos (`datos/procesados/relieve.json`, 120 teselas, 1,3 MB). Más cerca que zoom 9 se agranda la tesela de zoom 9. La app las entrega por un protocolo propio (`relieve://`), nunca desde internet, y la capa va encima del mapa en línea o del mapa de Chile sin internet, debajo de los parques.

Para sumar regiones: `pip install -r requirements-relieve.txt` y `python3 herramientas/relieve.py datos/procesados/relieve.json CL-AR CL-LR CL-LL CL-XX ...` (códigos ISO de `mapa_base_chile.geojson`). Todo Chile a zoom 9 pesaría unos 10 MB; con zoom 8 como máximo, unos 3 MB.

![Relieve sin internet, zoom 6](capturas/relieve-z6.png)

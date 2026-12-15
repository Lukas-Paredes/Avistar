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
| Más detalle en el mapa base (ciudades, rutas, relieve) | Incluido en la app | Pendiente |
| Mapa detallado por parque (senderos, ríos) | Se descarga con wifi antes de salir | Pendiente. **Lucas decide después** si es gratis o Premium |

Datos para el mapa base y los detallados: OpenStreetMap (ODbL, citar "© OpenStreetMap"), en un archivo PMTiles generado una vez y guardado con su fila en LICENCIAS.md. Nunca desde tile.openstreetmap.org.

## Mapa de Chile sin internet

`herramientas/mapa_base_chile.py` arma `datos/procesados/mapa_base_chile.geojson` desde Natural Earth (dominio público): las 16 regiones, Argentina, Bolivia y Perú, y los lagos grandes, simplificado a ~1 km. Al instalar la app, `app/scripts/empaquetar-mapa.js` lo copia dentro del código. Si el mapa en línea no carga, se dibuja este mapa en su lugar, con los lugares encima.

![Mapa de Chile sin internet](capturas/mapa-sin-internet-chile.png)

La idea viene del proyecto de cartografía costera de Lucas (toda la geografía de fondo va dentro del archivo, nunca se pide a un servidor).

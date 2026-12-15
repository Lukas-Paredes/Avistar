# Mapa sin internet

En los parques casi nunca hay señal. Estado y plan:

| Parte | Sin internet | Estado |
| --- | --- | --- |
| Aves, lugares y "aves de este mes" | Sí: van dentro de la app | Listo |
| Anotar ("La vi") | Sí: se guarda en el teléfono | Listo |
| "¿Dónde estoy?" | Sí: el GPS no usa internet | Listo |
| Motor del mapa (MapLibre GL) | Sí: va dentro de la app (`app/scripts/empaquetar-mapa.js`) | Listo |
| Parques sobre el mapa | Sí: fondo liso con los parques encima si no carga el mapa base | Listo |
| Mapa base de Chile con poco detalle (costa, ciudades, rutas) | Incluido en la app, unos pocos MB | Pendiente |
| Mapa detallado por parque (senderos, ríos) | Se descarga con wifi antes de salir | Pendiente. **Lucas decide después** si es gratis o Premium |

Datos para el mapa base y los detallados: OpenStreetMap (ODbL, citar "© OpenStreetMap"), en un archivo PMTiles generado una vez y guardado con su fila en LICENCIAS.md. Nunca desde tile.openstreetmap.org.

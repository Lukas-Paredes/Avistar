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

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
| `lugares.geojson` | Mapoteca SIIT, capa "Áreas Silvestres Protegidas del Estado" (`Snaspe.zip`, archivos de 2019). Original en `datos/fuentes/bcn_snaspe/Snaspe.zip` (sha256 `f3fa0c6f…9f64`), descargado por Lucas y subido al proyecto porque el sitio bloquea descargas desde la nube. Convertido con `herramientas/procesar_snaspe.py` (bordes simplificados, nombres sin abreviar). | Biblioteca del Congreso Nacional de Chile (BCN) | Dato oficial de uso libre, citando a la BCN como fuente ("pueden usar libremente esta información, señalando como fuente a la Biblioteca del Congreso Nacional de Chile") | https://www.bcn.cl/siit/mapas_vectoriales/index_html | 2026-12-15 |

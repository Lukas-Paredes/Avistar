# La web de Avistar

Página estática, sin servidor, sin cookies y sin medir visitas. Se arma con `python3 herramientas/armar_web.py`
y queda en `web/publicar/` (esa carpeta no se sube). GitHub la publica sola cuando algo entra a `main`
(`.github/workflows/web.yml`), una vez que Pages esté activado en el repositorio.

- `paginas/*.html`: el contenido de cada página. La cabecera y el pie los pone el script.
- `estilo.css`, `web.js`: aspecto y botones.
- `datos/web.json`: qué parques y aves se muestran. Las aves de cada mes salen de `presencia.json`.
- `datos/fotografos.json`: el muro.

## Agregar a alguien al muro

Solo cuando la persona haya dicho que sí **por escrito**. Guarda la captura fuera del repositorio
(es público) y agrega:

```json
{
  "nombre": "Nombre Apellido",
  "instagram": "sucuenta",
  "foto": "fotos/nombre-chucao.jpg",
  "especie": "scelorchilus-rubecula",
  "donde": "Parque Nacional Alerce Andino",
  "permiso": "2026-12-28"
}
```

La foto va en `web/fotos/`. El script le borra los metadatos (y con ellos la ubicación). Si el ave es
sensible o amenazada, `donde` solo puede ser una región, y el script se detiene si no lo es.
Las fotos de nidos no van.

Vista de una sola página para revisar en el celular: `python3 herramientas/armar_web.py --vista vista.html`.

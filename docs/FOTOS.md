# Fotos de cada ave (`datos/procesados/fotos.json` y `datos/procesados/fotos/`)

Una foto real por ave, con la licencia revisada **foto por foto**. Las arma `herramientas/descargar_fotos.py`
(pasos `wikidata`, `commons`, `gbif`, `armar`; cada uno guarda lo que encontró en `datos/fuentes/fotos/` y se puede repetir).

## De dónde salen

1. **Wikimedia Commons**: la foto principal que Wikidata asocia a cada ave. Se lee la página de cada archivo
   y su licencia en el formato legible por máquina de Commons.
2. **iNaturalist** (observaciones "grado de investigación", publicadas en GBIF): si Commons no tiene una foto que pase las reglas.
   La licencia se revisa en cada foto, no en la observación.

No se usan eBird, Macaulay Library, Google Imágenes ni libros.

## Reglas que aplica el script (y prueban los tests)

- Solo **CC0, dominio público, CC BY o CC BY-SA**. Cualquier NC, ND, GFDL sola o licencia ilegible: fuera.
  Si una foto tiene varias licencias, se usa la más libre de las permitidas.
- Sin autor claro: fuera. Fotos marcadas en Commons para borrar o con revisión de licencia pendiente: fuera.
- Fuera: nidos, huevos, aves muertas, ejemplares de museo, dibujos e ilustraciones antiguas, cautiverio y zoológicos, mapas, y aves con presa.
- Aves sensibles (`sensible: true`): fuera las fotos de Commons que tengan coordenadas en su página.
- Cada foto se achica a 640 px por el lado más largo y se guarda en WebP **sin metadatos** (sin GPS ni datos de cámara).

## Revisión a ojo

Además de las reglas automáticas, todas las fotos se miraron en hojas de contacto. Las descartadas (ave muerta o en la mano,
nido o colonia con polluelos, caja nido, bebedero, dibujo, foto de una pantalla, o el ave casi no se ve) quedan en
`herramientas/fotos_descartadas_a_mano.json` y el script elige la siguiente candidata.

## Formato

```json
{
 "version_formato": 1,
 "fotos": {
  "turdus-falcklandii": {
   "archivo": "fotos/turdus-falcklandii.webp",
   "pagina": "https://commons.wikimedia.org/wiki/File:...",
   "autor": "...",
   "licencia": "CC BY-SA 4.0",
   "licencia_url": "https://creativecommons.org/licenses/by-sa/4.0/",
   "fuente": "Wikimedia Commons",
   "fecha": "2026-12-16",
   "cambios": "achicada a 640 px y convertida a WebP, sin metadatos"
  }
 },
 "sin_foto": { "id-de-ave": "por qué no hay foto" }
}
```

La app junta cada foto con su ave (campo `foto`) al preparar sus datos. La conecta el trabajo de la app.

`datos/fuentes/fotos/` guarda lo que respondieron Wikidata, Commons y GBIF (licencias, autores, enlaces), no las fotos originales:
esas pesan mucho y se pueden volver a bajar desde su enlace.

## Créditos (lo que pide cada licencia)

- **CC BY y CC BY-SA:** mostrar autor, licencia con su enlace, enlace a la foto original y decir que se achicó. La ficha y la pantalla de créditos lo muestran.
- **CC BY-SA:** la foto achicada sigue siendo CC BY-SA. No afecta al resto de la app.
- **CC0 y dominio público:** no exigen crédito, pero igual se muestra.

# Foto y descripción de cada lugar (`datos/procesados/lugares_fichas.json`)

Para la portada de cada parque o reserva: una foto del lugar y una descripción corta. Lo arma
`herramientas/fichas_lugares.py` (pasos `wikidata`, `commons`, `wikipedia`, `armar`; agregar `--todas` para
todos los lugares, si no solo la zona piloto: La Araucanía, Los Ríos y Los Lagos).

## De dónde sale

- **Qué es cada lugar:** su elemento de Wikidata, buscado por nombre exacto (sin tildes ni mayúsculas).
  Los que tienen otro nombre allá se fijan a mano en `ELEMENTOS_A_MANO` (por ejemplo Parque Pumalín).
- **Foto:** Wikimedia Commons, la foto principal de Wikidata y, si no sirve, una de la categoría del lugar.
  Mismas reglas que las fotos de aves (`docs/FOTOS.md`): licencia revisada foto por foto (solo CC0, dominio
  público, CC BY o CC BY-SA), autor claro, sin mapas, dibujos ni logos. Se achica a 960 px en WebP sin metadatos.
  Revisadas a ojo; las descartadas (no muestra el lugar, collage, muy oscura) quedan en
  `herramientas/lugares_fotos_descartadas_a_mano.json`.
- **Descripción:** las primeras oraciones (hasta ~600 caracteres) del artículo de **Wikipedia en español**,
  sin notas. Licencia **CC BY-SA 4.0**: se muestra el crédito con enlace al artículo y a su historial, y el texto
  (cambiado o no) sigue siendo CC BY-SA.

## Formato

Una lista, un elemento por lugar de `lugares.geojson`:

```json
[
 {
  "lugar": "parque-nacional-conguillio",
  "wikidata": "http://www.wikidata.org/entity/Q680312",
  "foto": {
   "archivo": "lugares_fotos/parque-nacional-conguillio.webp",
   "pagina": "https://commons.wikimedia.org/wiki/File:...",
   "autor": "...", "licencia": "CC BY-SA 4.0",
   "licencia_url": "https://creativecommons.org/licenses/by-sa/4.0/",
   "fuente": "Wikimedia Commons", "fecha": "2026-12-16",
   "cambios": "achicada a 960 px y convertida a WebP, sin metadatos"
  },
  "descripcion": {
   "texto": "El parque nacional Conguillío está situado en ...",
   "titulo": "Parque nacional Conguillío",
   "url": "https://es.wikipedia.org/wiki/...",
   "historial": "https://es.wikipedia.org/w/index.php?title=...&action=history",
   "revision": 123, "autores": "Colaboradores de Wikipedia (lista completa en el historial)",
   "licencia": "CC BY-SA 4.0", "licencia_url": "https://creativecommons.org/licenses/by-sa/4.0/deed.es",
   "modificado": "solo las primeras oraciones del artículo, sin notas", "fecha": "2026-12-16"
  }
 }
]
```

`foto` o `descripcion` son `null` si no hay una que cumpla las reglas; el motivo queda en
`datos/fuentes/lugares_fichas/faltantes.json`.

`datos/fuentes/lugares_fichas/` guarda las respuestas de Wikidata y Commons. Los HTML de Wikipedia no se suben
(pesan mucho); se vuelven a bajar con el paso `wikipedia`.

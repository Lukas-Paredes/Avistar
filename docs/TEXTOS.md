# Textos de cada ave (`datos/procesados/textos_wikipedia.json`)

La "historia" de cada ave: el resumen y las secciones de su artículo en **Wikipedia en español**. Es la base para las fichas cortas de la Tarea 6 y la app la puede mostrar tal cual o mejorada.

Lo arma `herramientas/textos_wikipedia.py` (`todo` baja y arma; `armar` arma sin internet).

## Licencia: CC BY-SA 4.0

- **Se puede** usar en una app que cobra y **se puede** modificar (resumir, simplificar, corregir).
- **Hay que** citar: nombre del artículo, enlace al artículo y a su historial (ahí están todos los autores), y la licencia con su enlace. La app lo muestra en la ficha del ave y en la pantalla de créditos.
- **Compartir igual:** el texto de Wikipedia, cambiado o no, sigue siendo CC BY-SA 4.0. Si la app muestra un texto mejorado a partir de este, ese texto también es CC BY-SA 4.0 y se marca `modificado: true`. Esto no afecta al resto de la app (código, diseño ni otros textos).

## Formato

```json
{
 "version_formato": 1,
 "fuente": { "nombre": "Wikipedia en español", "enlace": "...", "licencia": "CC BY-SA 4.0", "licencia_url": "...", "autores": "Colaboradores de Wikipedia" },
 "aviso": "...",
 "textos": [
  {
   "id": "turdus-falcklandii",
   "wikipedia": {
     "titulo": "Turdus falcklandii",
     "url": "https://es.wikipedia.org/wiki/Turdus_falcklandii",
     "revision": 172188357,
     "url_revision": "https://es.wikipedia.org/w/index.php?oldid=172188357",
     "historial": "https://es.wikipedia.org/w/index.php?title=Turdus_falcklandii&action=history",
     "autores": "Colaboradores de Wikipedia (lista completa en el historial)",
     "licencia": "CC BY-SA 4.0",
     "licencia_url": "https://creativecommons.org/licenses/by-sa/4.0/deed.es",
     "fecha": "2026-12-15",
     "modificado": false,
     "resumen": "El zorzal patagónico (Turdus falcklandii) ...",
     "secciones": [ { "titulo": "Descripción", "texto": "Mide alrededor de 29 cm. ..." } ]
   },
   "faltantes": []
  }
 ]
}
```

- `id` es el mismo de `especies.json`. Hay una entrada por cada ave de esa lista.
- Si un ave no tiene artículo en Wikipedia en español, `wikipedia` queda `null` y `faltantes` dice por qué. **No se inventa texto.**
- `revision` guarda la versión exacta que se bajó, para poder revisarla o volver a bajarla igual.
- Se dejan fuera las fichas de taxón, tablas, notas al pie, galerías, coordenadas y secciones como Referencias o Enlaces externos.

## Cómo se buscan los artículos

1. Cada ave de `especies.json` se cruza con su elemento de Wikidata (el mismo de la Tarea 3).
2. Wikidata (CC0) dice qué artículo de Wikipedia en español corresponde a ese elemento. Así no se adivina por nombre.
   - Si Wikidata no tiene artículo enlazado (pasa cuando el ave cambió de nombre científico), se abre la página de Wikipedia con su nombre científico exacto. Wikipedia redirige los nombres antiguos al artículo actual (por ejemplo, *Bubulcus ibis* a *Ardea ibis*). Se acepta solo si es un artículo con ficha de especie, y queda anotado en `faltantes` para revisarlo. Resultado en `datos/fuentes/wikipedia/por_nombre.json`.
3. Se baja la página del artículo y se guarda en `datos/fuentes/wikipedia/html/` (no se sube al repositorio por su tamaño; con el número de revisión se puede volver a bajar exacta). La lista de títulos sí queda en `datos/fuentes/wikipedia/titulos.json`.

## Cuidados

- Frases quitadas: `datos/revision/textos_quitar.json` lista oraciones con lugares puntuales de nidos o colonias, o errores claros. `python3 herramientas/textos_wikipedia.py quitar` las saca del JSON ya armado (y `armar` las saca siempre). El ave queda con `modificado: true` y `cambios` dice cuántas se quitaron; el texto sigue CC BY-SA 4.0.
- Ubicaciones sensibles: Wikipedia a veces nombra lugares de nidificación. Se quitan las coordenadas, pero antes de mostrar el texto de un ave `sensible` en la app, la revisión de la Tarea 6 debe confirmar que no da un lugar exacto de nidos.
- Wikipedia puede tener errores. Las fichas cortas de la Tarea 6 cruzan estos textos con otras fuentes y pasan por el panel de revisión.

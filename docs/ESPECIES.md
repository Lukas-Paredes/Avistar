# Lista de especies (`datos/procesados/especies.json`)

Todas las aves de Chile, una ficha de datos por especie. Lo arma `herramientas/especies.py`; lo revisa `python3 herramientas/especies.py validar` y las pruebas.

## Formato

```json
{
 "version_formato": 1,
 "fuentes": [ { "id": "...", "nombre": "...", "enlace": "...", "licencia": "...", "fecha": "AAAA-MM-DD" } ],
 "especies": [
  {
   "id": "turdus-falcklandii",
   "nombre_comun": "Zorzal patagónico",
   "otros_nombres": ["Zorzal Patagón", "Zorzal"],
   "nombre_cientifico": "Turdus falcklandii",
   "familia": "Turdidae",
   "endemica": false,
   "estatus": "residente",
   "migratoria": false,
   "meses_presente": null,
   "conservacion": {
     "chile": { "categoria": "LC", "decreto": "DS ..." },
     "uicn": { "categoria": "LC" }
   },
   "sensible": false,
   "sonido": { "archivo": "...", "pagina": "...", "autor": "...", "licencia": "CC BY-SA 4.0", "fecha": "AAAA-MM-DD" },
   "faltantes": ["meses_presente: se llena en la Tarea 4 (GBIF)"]
  }
 ]
}
```

| Campo | Qué es | De dónde sale |
| --- | --- | --- |
| (qué aves entran) | Aves silvestres con al menos 20 registros en Chile en GBIF (sin fósiles ni aves domésticas), más todas las aves de la nómina del MMA. Se sacan las que no son de Chile y se unen los nombres repetidos (`FUERA_DE_CHILE` y `UNIR` en `herramientas/nombres_chile.py`; ver `docs/REVISION_DATOS.md`) | GBIF (CC BY 4.0) y MMA |
| `nombre_cientifico`, `familia` | Nombre aceptado y familia | Taxonomía de GBIF |
| `nombre_comun` | Nombre en español | 1) nombre oficial chileno de la nómina del MMA (solo filas de especie, no de subespecie); 2) nombre chileno del «Anexo:Aves de Chile» de Wikipedia (CC BY-SA; `herramientas/nombres_chile.py`, con tabla de sinónimos de género revisada a mano); 3) Wikidata (CC0); 4) Catalogue of Life o ITIS vía GBIF. Si no viene del MMA ni del anexo, `faltantes` avisa que puede no ser el nombre que se usa en Chile |
| `otros_nombres` | Los demás nombres en español de esas mismas fuentes | Igual que arriba |
| `endemica` | Solo vive en Chile | MMA (fila de la especie); si no está en la nómina, endémica si Wikidata ("endémica de" = Chile) o el anexo de Wikipedia (E) lo dicen. Una subespecie endémica (p. ej. el aguilucho de Más Afuera) no hace endémica a la especie |
| `registro_en_chile` | `accidental`, `hipotetica`, `introducida`, `extinta` o `null` | Marcas del anexo «Aves de Chile» de Wikipedia. Sirve para no prometer en el mapa aves que casi nunca se ven |
| `estatus`, `migratoria` | `residente`, `visitante_estival`, `visitante_invernal` | Deducido de los registros de GBIF por mes (Tarea 4). Vacío si el patrón no es claro. Reglas en `docs/PRESENCIA.md` |
| `meses_presente` | Meses del año (1 a 12) en que está en Chile | Registros de GBIF (CC0/CC BY) por mes en todo Chile (Tarea 4). Vacío si hay menos de 50 registros. Reglas en `docs/PRESENCIA.md` |
| `conservacion.chile` | Categoría oficial chilena y decreto | Nómina del MMA (Reglamento de Clasificación de Especies). Si tiene varias categorías por zona o subespecie, se usa la de mayor amenaza (igual que el MMA en sus estadísticas) y el texto completo va en `detalle` |
| `conservacion.uicn` | Categoría mundial | Lista Roja UICN, tomada desde Wikidata (CC0). No se usa iucnredlist.org: sus términos prohíben el uso comercial |
| `sensible` | No mostrar ubicación fina | Amenazada (CR, EN o VU) en Chile o en la UICN, o con una subespecie o forma chilena amenazada según el MMA (la categoría de la subespecie no se copia a la especie; va en `faltantes`) |
| `sonido` | Una grabación del canto o llamado | xeno-canto primero, después iNaturalist (vía GBIF) y Wikimedia Commons de respaldo, **solo** CC0, dominio público, CC BY o CC BY-SA, mirando la licencia de cada grabación. Se prefiere: sin uso de playback, grabada en Chile, mejor calidad, canto antes que llamado |
| `faltantes` | Qué campos quedaron vacíos y por qué | Lo anota el programa |

Cómo se arma: `python3 herramientas/descargar_especies.py todo` (necesita internet). Las descargas quedan tal cual en `datos/fuentes/` y `armar` las junta sin volver a descargar.

## Reglas

- **No se inventa nada.** Si una fuente no trae el dato, el campo queda `null` y la razón va en `faltantes`.
- **Sonidos:** cada grabación guarda archivo, página, autor, licencia y fecha. Se descarta toda grabación NC, ND o sin licencia clara (muchas de xeno-canto son NC). Si no hay una válida, `sonido` queda `null`.
- **Sensibles:** la app nunca muestra la ubicación fina de una especie sensible, solo el parque o la región.
- La app no usa los sonidos para atraer aves: son para escuchar y aprender a reconocerlas (regla 5 de REGLAS_DE_DATOS_Y_FOTOS.md). Esto se debe decir en la pantalla del sonido.

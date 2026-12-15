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
   "nombre_comun": "Zorzal",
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
| `nombre_comun`, `nombre_cientifico`, `familia`, `endemica`, `estatus` | Nombre en español de Chile y datos de la lista | Lista oficial de aves de Chile (Comité de Clasificación, Red de Observadores de Aves de Chile, ROC), versión más reciente |
| `estatus` | `residente`, `visitante_estival`, `visitante_invernal`, `ocasional`, `introducida` | Misma lista |
| `migratoria` | `true` si es visitante estival o invernal | Se deduce de `estatus`, nada más |
| `meses_presente` | Meses del año (1 a 12) en que está en Chile | **Vacío por ahora.** Se calcula en la Tarea 4 con registros de GBIF. No se supone a partir del estatus |
| `conservacion.chile` | Categoría oficial chilena y decreto | Reglamento de Clasificación de Especies, Ministerio del Medio Ambiente |
| `conservacion.uicn` | Categoría mundial | Lista Roja UICN, tomada desde Wikidata (CC0) |
| `sensible` | No mostrar ubicación fina | Regla: amenazada (CR, EN o VU) en Chile o en la UICN, o marcada a mano con fuente |
| `sonido` | Una grabación del canto o llamado | Wikimedia Commons y xeno-canto, **solo** CC0, dominio público, CC BY o CC BY-SA |
| `faltantes` | Qué campos quedaron vacíos y por qué | Lo anota el programa |

## Reglas

- **No se inventa nada.** Si una fuente no trae el dato, el campo queda `null` y la razón va en `faltantes`.
- **Sonidos:** cada grabación guarda archivo, página, autor, licencia y fecha. Se descarta toda grabación NC, ND o sin licencia clara (muchas de xeno-canto son NC). Si no hay una válida, `sonido` queda `null`.
- **Sensibles:** la app nunca muestra la ubicación fina de una especie sensible, solo el parque o la región.
- La app no usa los sonidos para atraer aves: son para escuchar y aprender a reconocerlas (regla 5 de REGLAS_DE_DATOS_Y_FOTOS.md). Esto se debe decir en la pantalla del sonido.

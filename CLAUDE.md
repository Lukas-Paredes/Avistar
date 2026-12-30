# Avistar (nombre de trabajo)

Juego para salir a terreno a ver aves chilenas reales y llenar un álbum. El mapa muestra parques, reservas y sectores, y la app dice qué aves es probable ver ahí **este mes**. Android primero (Expo), sin servidor y sin cuentas: los datos van dentro de la app y lo que anota cada persona queda en su teléfono.

Antes de trabajar, lee `docs/CONTEXTO.md` y `docs/REGLAS_DE_DATOS_Y_FOTOS.md`.

El dueño es Lucas. No es técnico: escríbele en español, en palabras simples. Decide tú los detalles técnicos y anota los supuestos en el PR; pregunta solo si cambia el producto, la forma de ganar plata, las reglas de datos y fotos, o algo que no se pueda deshacer.

## Carpetas

| Carpeta | Qué va |
| --- | --- |
| `datos/fuentes/` | Descargas originales, tal cual llegaron. **No se editan.** |
| `datos/procesados/` | Datos limpios que usa la app. Cada archivo con su fila en `docs/LICENCIAS.md`. |
| `herramientas/` | Scripts en Python 3, solo biblioteca estándar salvo que sea muy necesario. |
| `app/` | La app (Expo). Vacía hasta la Tarea 7. |
| `web/` | La página web (estática). Cómo armarla y cómo agregar fotógrafos: `web/LEEME.md`. |
| `servidor/` | La base de La Pajarera (Supabase): tablas y permisos. `pajarera.sql` se genera. Ver `docs/PAJARERA.md`. |
| `docs/` | Contexto, reglas, licencias y notas. |
| `tests/` | Pruebas con pytest. |

## Comandos

```bash
pip install -r requirements-dev.txt          # una vez
python3 -m pytest                             # todas las pruebas
python3 herramientas/validar_licencias.py     # revisa que todo dato tenga fuente y licencia
python3 herramientas/procesar_snaspe.py       # Snaspe.zip (BCN) → datos/procesados/lugares.geojson
python3 herramientas/validar_lugares.py       # cada lugar con nombre, región y polígono válido
python3 herramientas/calcular_presencia.py armar   # conteos GBIF → datos/procesados/presencia.json (+ meses en especies.json)
python3 herramientas/procesar_zonas_aves.py   # humedales y zonas OSM (zona piloto) → datos/procesados/zonas_aves.geojson
python3 herramientas/accesos_zonas.py          # accesos por calle de cada humedal (OSM; pide pyarrow y shapely) → accesos_zonas.json
python3 herramientas/aves_zona_piloto.py armar     # qué aves se ven en La Araucanía, Los Ríos y Los Lagos → zona_piloto.json
python3 herramientas/verificar_lugares.py armar     # visitas, personas y años por lugar → lugares_evidencia.json (antes de seleccionar)
python3 herramientas/seleccionar_lugares.py   # qué lugares se muestran, destacados y subzonas → lugares_seleccion.json
python3 herramientas/buscar_lugares_nuevos.py armar  # registros por comuna de la zona piloto → docs/LUGARES_CANDIDATOS.md
python3 herramientas/armar_mundos.py          # mundos del álbum por ave → mundos.json
python3 herramientas/verificar_cantos.py veredicto  # cantos comprobados escuchándolos (BirdNET) → docs/VERIFICACION_CANTOS.md
python3 herramientas/nombres_ingles.py armar      # nombres de las aves en inglés (IOC + Wikidata) → nombres_ingles.json
python3 herramientas/auditar_cantos.py            # auditoría estricta de todos los cantos (BirdNET) → cantos_auditoria.json + especies.json
python3 herramientas/cantos_comunes.py            # cantos de las aves más comunes, dentro de la app → cantos/*.mp3 (docs/AVES_COMUNES.md)
python3 herramientas/armar_web.py                 # la web, con los datos de la app → web/publicar/ (no se sube)
python3 herramientas/armar_pajarera.py            # lo que se pega en Supabase → servidor/pajarera.sql
python3 herramientas/probar_pajarera.py LLAVE     # permisos de La Pajarera, contra un Supabase local
python3 herramientas/comparar_cantos_chile.py referencias|comparar|aplicar  # 2.ª pasada: ¿se parece al canto grabado en Chile? → cantos_comparacion_chile.json
```

## Reglas duras (no se negocian)

1. **Licencias.** Todo dato, foto, texto o canto tiene fuente, autor, licencia, enlace y fecha en `docs/LICENCIAS.md`. Solo licencias que permiten uso comercial (dominio público, CC0, CC BY, CC BY-SA, ODbL, datos oficiales de uso libre). Nada "NC", nada "ND", nada sin licencia clara. Prohibido: API de eBird, Macaulay Library, Google Imágenes, libros y guías con derechos. El validador tiene que pasar siempre.
2. **Nada de Pokémon.** Ni nombres, ni personajes, ni pelotas, ni "atrapar", "entrenador", "gimnasio", combates, huevos, ni su estilo de dibujo, colores o letras. Los verbos son "avistar" y "anotar".
3. **Ubicaciones sensibles.** Nunca mostrar la ubicación exacta de nidos ni de especies amenazadas o sensibles: solo a nivel de parque o región. Nada que premie acercarse, tocar, perseguir o atraer aves con cantos.
4. **Privacidad.** La ubicación y los avistamientos de cada persona no salen del teléfono sin permiso (Ley 21.719).
5. **Git.** Trabajar siempre en una rama y abrir PR. **Merge a `main` solo con el ok de Lucas.**
6. **No inventar datos.** Si un campo no tiene fuente, se deja vacío y se anota.

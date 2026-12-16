# Revisión de cantos (16 dic 2026)

> **Actualizado:** después se comprobaron escuchándolos. Ver `VERIFICACION_CANTOS.md`; manda ese.

Lucas probó la app y el canto del tucúquere (*Bubo magellanicus*) no sonaba a búho. Se revisaron los **238** cantos que había.

## Qué se comprobó

- **La app no cruza datos.** Cada ficha usa el `sonido` guardado dentro de su propia ave (`Canto.tsx` solo reproduce el enlace que recibe) y `preparar-datos.js` copia `especies.json` sin tocar los sonidos. El error estaba en los datos, no en el código.
- **xeno-canto (113 cantos): todos correctos.** El nombre científico de cada grabación coincide con el del ave y ninguna usó playback.
- **Wikimedia Commons (1 canto):** sin cambios.
- **iNaturalist (124 cantos): ahí estaba el problema.** El nombre de la ave que aparece en iNaturalist se decide casi siempre mirando la **foto**; el sonido que viene adjunto puede ser de otra cosa (otra ave, gente hablando, viento, un zoológico). Mirando los metadatos (sin escuchar) 43 observaciones traían fotos, 14 traían más de un sonido y varias tenían comentarios del autor como "quizás es…", "no tengo idea" o "no es el zorzal".

## Regla nueva

Un canto de iNaturalist solo se usa si la observación es **solo sonido** (0 fotos), tiene **un solo sonido** y el autor **no dejó comentario**. Si no se puede asegurar que es del ave, no se usa (regla 6: ante la duda, vacío).

## Resultado

| | Cantos |
| --- | --- |
| Antes | 238 |
| Se mantienen (cumplen la regla) | 53 |
| Se cambian por otra grabación que sí la cumple | 32 |
| Se quitan (ave queda sin canto) | 39 |
| **Ahora** | **199** |

El tucúquere queda **sin canto**: su única grabación libre era de una observación con comentario ("Posado en la copa de un pino"), así que no hay certeza de que sea el búho. Se queda así hasta tener una grabación segura (por ejemplo, permiso de un grabador de xeno-canto, ver `GRABADORES.md`).

## Límite

Esto se hizo con metadatos, sin escuchar los audios (el sitio de audios de iNaturalist no está permitido en este ambiente). Una grabación solo-sonido sin comentario puede seguir siendo mala (ruido, ave lejana). Si Lucas oye otra que no calza, se quita igual: `descargar_especies.py armar` vuelve a armar todo.

## Cómo repetirlo

```bash
python3 herramientas/descargar_especies.py inaturalist-revisar   # trae fotos/sonidos/comentario de cada observación
python3 herramientas/descargar_especies.py armar
```

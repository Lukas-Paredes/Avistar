# ¿Quién canta? Reconocer aves por su canto

Pedido por Lucas (23 dic 2026): el sonido es el centro de la app, porque en el bosque las aves se escuchan más de lo que se ven.
Reemplaza la decisión anterior de no reconocer con inteligencia artificial. Las preguntas guiadas siguen como segunda opción.

## Cómo funciona

1. Tocas el micrófono (`app/src/app/escuchar.tsx`) y la app escucha hasta 60 segundos.
2. Pasa el audio por el motor en tramos de 3 segundos, uno cada segundo y medio (si el teléfono es lento, se salta los intermedios), **dentro del teléfono y sin internet** (`app/src/datos/oido.ts`, módulo nativo `app/modules/reconocer-canto`).
3. Mientras escucha va sumando **solo aves claras** (llegan a 0,7 y se oyen en 2 tramos). La que aparece ya no se va. Sigue hasta que la persona para, o 60 segundos.
4. Al final muestra todas: una sola en grande, o "Aquí se oyen 3 aves" con cada una. Si parece haber otra menos clara (0,3 o más) lo dice, sin nombrarla: queda detrás de un botón. Si no hay ninguna clara, dice "No estoy segura".
5. La persona compara con el canto grabado y confirma. Queda marcada como escuchada. La app nunca marca sola.

También se puede **elegir un audio** ya guardado (descargado, de la grabadora o de WhatsApp): mp3, m4a, ogg, wav o el sonido de un video. Android lo abre (`LectorDeAudio.kt`) y pasa por el mismo camino que el micrófono. Oye los primeros 2 minutos, sugiere aves de todo Chile porque no se sabe dónde se grabó, y no usa el parque donde estás.

En el sur solo sugiere aves habituales u ocasionales de la zona piloto. El audio no se guarda ni se envía, salvo que la persona toque "Guardar o mandar la grabación". No se guarda el punto exacto.

**Sin internet** funciona todo el reconocimiento. Lo único que necesita señal es "Cómo suena", la primera vez que se toca cada canto: si no carga en 25 segundos, avisa.

## El motor

BirdNET+ V3.0 (noviembre de 2026). Sus pesos son **Apache 2.0**, que permite uso comercial. BirdNET 2.4 sigue siendo no comercial y no puede ir en la app.
`herramientas/motor_canto.py` baja el archivo oficial, revisa su huella y lo recorta: de 11.725 clases a 463, de 174 a 53 MB, con los mismos puntajes. Se parte del modelo completo y no del "pruned" que ofrece BirdNET para teléfonos (tiene una de las tres cabezas): recortado pesa solo 9 MB más y acierta más.
La licencia pide incluir su texto y avisar que se modificó (`app/modules/reconocer-canto/LICENCIA_MOTOR.md` y Créditos). El proyecto pide no usar su nombre como marca.

### Qué otros hay (revisado el 24 dic 2026)

| Motor | Licencia | Por qué sí o por qué no |
| --- | --- | --- |
| **BirdNET+ V3.0** | Apache 2.0 | El que usamos. |
| Perch 2.0 (Google) | Apache 2.0 | Lo probamos con los mismos audios: acierta menos (tabla de abajo) y pesa 409 MB. |
| BirdCODE, AudioProtoPNet | No revisada | Según BirdNET, quedan por debajo en WABAD (0,536 y 0,398 contra 0,552) y piden unas 24 veces más cálculo: no caben en un teléfono. |
| BirdNET 2.4 | No comercial | No puede ir en la app. |

## ¿Acierta?

Medido el 24 dic 2026 con 1.290 grabaciones de 169 aves de la app hechas en Sudamérica (iNaturalist y xeno-canto): todas las de Chile y hasta 30 por ave del resto. Son posteriores al 13 de enero de 2026, cuando se cerraron los datos de entrenamiento, así que el motor no las conocía. Se oyen los primeros 20 segundos. "Con ruido" es la misma grabación con viento, lluvia, mar, agua, pasos o motores encima, igual de fuertes que el ave (sonidos de ESC-50, usados solo para medir).

| | Primera sugerencia correcta | Entre las 3 primeras |
| --- | --- | --- |
| **Chile, aves del sur (377 grabaciones, 66 aves)** | | |
| Versión del 23 dic | 84% | 97% |
| **Versión actual** | **87%** | **97%** |
| Perch 2.0 | 78% | 89% |
| Versión del 23 dic, con ruido | 77% | 87% |
| **Versión actual, con ruido** | **80%** | **87%** |
| Perch 2.0, con ruido | 69% | 81% |
| **Sudamérica, todas las aves de la app (1.290 grabaciones, 169 aves)** | | |
| Versión del 23 dic | 80% | 92% |
| **Versión actual** | **83%** | **93%** |
| Perch 2.0 | 75% | 87% |
| Versión actual, con ruido | 73% | 82% |

### Una respuesta en vez de una lista (27 dic 2026)

Lucas sintió que la app tiraba nombres al azar hasta acertar. Tenía razón en lo que se veía: mostraba desde un puntaje de 0,1, hasta 4 aves que iban cambiando mientras escuchaba, unos 2 nombres distintos por cada canto. Con las mismas 377 grabaciones del sur de Chile, la regla nueva:

| | Limpias | Con ruido |
| --- | --- | --- |
| Se atreve a nombrar un ave | 84% | 63% |
| Cuando la nombra, acierta la primera | 91% | 92% |

Cuando dice "No estoy segura", el ave correcta está entre las 3 parecidas en 44 de 51 casos (73 de 88 con ruido). Con 92 audios de voces, casa, calle, lluvia y animales (ESC-50, sin aves) no nombró ninguna ave; antes mostraba alguna en 5.

**Varias aves a la vez (27 dic).** Lucas la probó en un humedal: el micrófono funciona, pero solo decía "gorrión" aunque se oían varias. La primera versión de esta regla paraba sola 6 segundos después de la primera ave; se quitó. Con 120 mezclas de 3 aves del sur sonando juntas durante 20 segundos, nombra la más fuerte en 68% y cada una de las de atrás en 31 a 42%. Es lo más débil del motor: ayuda escuchar más rato, porque las aves se turnan. Bajar la exigencia a 0,5 sube eso solo 5 a 8 puntos y los nombres que no corresponden pasan de 22% a 31% (parte de ellos son aves de fondo de la grabación original), así que se dejó en 0,7.

Un ave que canta una sola vez y muy corto puede quedar en "No estoy segura": se prefirió eso a equivocarse.

Se repite con `herramientas/evaluar_motor_canto.py` (los números pueden moverse un poco si aparecen grabaciones nuevas).

**Qué se cambió:** el modelo completo en vez del reducido y tramos montados por la mitad. **Qué se probó y no sirvió:** filtrar los sonidos graves contra el viento (150 y 400 Hz), promediar en vez de quedarse con el mejor puntaje, y pesar cada ave según el lugar y el mes con el Geomodel de BirdNET (menos de un punto de mejora).

Cuidado con estos números:

- Son grabaciones que alguien eligió subir. En terreno, con viento o el ave lejos, va a acertar menos. Falta medirlo con teléfonos reales.
- Muchas "fallas" son dos aves cantando a la vez. Por eso la pantalla muestra varias.
- De 161 sonidos de ranas, insectos y mamíferos, en 25 sugirió (22 con la versión del 23 dic) un ave con seguridad. En varios hay aves de fondo, pero no se revisó uno por uno.
- La mayoría de las especies tiene pocas grabaciones de prueba (de 1 a 10).
- Hay 26 aves de la app que el motor no conoce (`sin_motor` en `motor_canto.json`), casi todas de alta mar.

## Pendiente

- iPhone: falta el módulo nativo.
- Guardar la grabación en una duda y, si la persona quiere, compartirla en La Pajarera (requiere permiso, servidor y moderación).

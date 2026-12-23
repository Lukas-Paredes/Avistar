# ¿Quién canta? Reconocer aves por su canto

Pedido por Lucas (23 dic 2026): el sonido es el centro de la app, porque en el bosque las aves se escuchan más de lo que se ven.
Reemplaza la decisión anterior de no reconocer con inteligencia artificial. Las preguntas guiadas siguen como segunda opción.

## Cómo funciona

1. Tocas el micrófono (`app/src/app/escuchar.tsx`) y la app escucha hasta 60 segundos.
2. Cada 3 segundos pasa el audio por el motor, **dentro del teléfono y sin internet** (`app/src/datos/oido.ts`, módulo nativo `app/modules/reconocer-canto`).
3. Muestra hasta 4 aves: "Suena mucho a" (puntaje 0,7 o más) o "Podría ser" (0,1 o más).
4. La persona compara con el canto grabado y confirma. Queda marcada como escuchada. La app nunca marca sola.

También se puede **elegir un audio** ya guardado (descargado, de la grabadora o de WhatsApp): mp3, m4a, ogg, wav o el sonido de un video. Android lo abre (`LectorDeAudio.kt`) y pasa por el mismo camino que el micrófono. Oye los primeros 2 minutos, sugiere aves de todo Chile porque no se sabe dónde se grabó, y no usa el parque donde estás.

En el sur solo sugiere aves habituales u ocasionales de la zona piloto. El audio no se guarda ni se envía. No se guarda el punto exacto.

## El motor

BirdNET+ V3.0 (noviembre de 2026). Sus pesos son **Apache 2.0**, que permite uso comercial. BirdNET 2.4 sigue siendo no comercial y no puede ir en la app.
`herramientas/motor_canto.py` baja el archivo oficial, revisa su huella y lo recorta: de 11.725 clases a 463, de 72 a 43 MB, con los mismos puntajes.
La licencia pide incluir su texto y avisar que se modificó (`app/modules/reconocer-canto/LICENCIA_MOTOR.md` y Créditos). El proyecto pide no usar su nombre como marca.

Se descartó Perch 2.0 (Google): también se publica como Apache 2.0, pero acierta menos en la comparación WABAD que publica BirdNET (0,351 contra 0,552).

## ¿Acierta?

`herramientas/evaluar_motor_canto.py`, 23 dic 2026. Grabaciones de iNaturalist y xeno-canto hechas después del 13 de enero de 2026: son posteriores al cierre de los datos de entrenamiento, así que el motor no las conocía. Se oyen los primeros 20 segundos.

| | Grabaciones | Especies | Primera sugerencia correcta | Correcta entre las 3 primeras |
| --- | --- | --- | --- | --- |
| Chile | 377 | 66 | 85% | 97% |
| Chile y Argentina | 660 | 88 | 84% | 96% |

Cuidado con estos números:

- Son grabaciones que alguien eligió subir. En terreno, con viento o el ave lejos, va a acertar menos. Falta medirlo con teléfonos reales.
- Muchas "fallas" son dos aves cantando a la vez. Por eso la pantalla muestra varias.
- De 161 sonidos de ranas, insectos y mamíferos, en 22 sugirió un ave con seguridad. En varios hay aves de fondo, pero no se revisó uno por uno.
- La mayoría de las especies tiene pocas grabaciones de prueba (de 1 a 10).
- Hay 26 aves de la app que el motor no conoce (`sin_motor` en `motor_canto.json`), casi todas de alta mar.

## Pendiente

- iPhone: falta el módulo nativo.
- Guardar la grabación en una duda y, si la persona quiere, compartirla en La Pajarera (requiere permiso, servidor y moderación).

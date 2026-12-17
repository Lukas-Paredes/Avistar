# Grupos focales: las partes que nadie había criticado (17 dic 2026, mañana)

La noche anterior (docs/CRITICAS_EQUIPO_17DIC.md) se criticó la entrada, Tu salida, el parque, la ficha, Marcar, la postal, las salidas y exportar.
Esta vez se revisó **lo demás**: mapa, Cerca de ti, colecciones, buscador, perfil y misiones, minijuegos, Entrena el oído, configuración y créditos. Además se agregaron los **sonidos de pajarito**.

## El grupo (perfiles nuevos, 20-40 años, zona piloto)

- **Javiera**, 22, estudiante de veterinaria en Valdivia. Juega en la micro, competitiva, quiere aprender rápido.
- **Tomás**, 35, guía de turismo en Puerto Varas. Usaría la app con sus grupos.
- **Ignacia**, 30, profesora básica en Castro. Piensa en usarla en clases.
- **Héctor**, 40, conductor en Villarrica. Daltónico, usa letra grande.
- **Constanza**, 27, corre trail en Huerquehue. Una mano, poco tiempo.
- Expertos nuevos: **Marta** (diseño de sonido) y **Nico** (juegos y puntos).

## Ronda 1 · lo que dijeron (capturas de la app real en web)

| Parte | Crítica | Cambio |
| --- | --- | --- |
| Mapa | **Tomás:** "Lo abro y me muestra todo Chile, desde Arica. Y arriba unas cápsulas cortadas." | Parte en tu zona (o en todo el sur). Arriba **pestañas con raya** como en el resto: Cerca de ti · Todo el sur · Araucanía · Los Ríos · Los Lagos · Todo Chile. |
| Cerca de ti | **Javiera:** "Una lista de 30 filas iguales. '87 aves frecuentes' no me dice nada." | **Baldosas de papel de a dos** con foto y km en matasellos, y lo tuyo: "**te faltan 48**" en ese lugar este mes. |
| Colecciones y buscador | **Ignacia:** "En el álbum son láminas con número y sello; en 'Todas las aves' son fichas con check amarillo y flechita. Parece otra app." | Colecciones y resultados del buscador usan **la misma lámina del álbum** (N°, nombre, sello del parque y fecha). |
| Minijuegos | **Javiera:** "Acerté el pato jergón y... ¿qué aprendí? Nada." | Después de responder aparece **la frase corta del ave** (porte, colores, dónde anda), como nota de libreta. |
| Perfil | **Nico:** "'Faltan 25' ¿para qué? Nadie sabe qué viene." | "25 para «Caminante»": se ve el nombre del próximo nivel. |
| Parque | **Tomás:** "Antes de salir le mando al grupo qué aves buscar. Hoy les saco pantallazo." | Línea **"Mandar la lista al grupo"**: texto simple con las casi seguras y las con suerte de este mes. Sin ubicaciones, solo el parque. |
| Créditos | **Héctor:** "'Lista completa: docs/LICENCIAS.md del proyecto'. ¿Dónde está eso? Y 'sin NC' no lo entiende nadie." | Textos en palabras simples; se agrega el crédito de los sonidos. |
| Sonidos | **Marta:** "Que suene poco y en los momentos que importan. Y en el bosque, nada." | Ver abajo. |

## Sonidos de pajarito

- Seis silbidos cortos **sintetizados por nosotros desde cero** (`herramientas/sintetizar_sonidos.py`): sin grabaciones de nadie, CC0, registrados en docs/LICENCIAS.md.
- Dónde suenan: **¡Pah!** al marcar un ave · **acierto / error** en los juegos y en Entrena el oído · **cobrar** una misión o ganar estampilla · **nivel** al subir de nivel o ganar un logro. No suenan al tocar botones comunes.
- **No suenan nunca en Modo terreno** (estás junto a las aves; regla de no atraer ni espantar) y se callan mientras suena un canto real.
- Volumen bajo. Se apagan en Configuración → **"Sonidos de pajarito"** (vienen encendidos).

## Ronda 2 · con letra muy grande y letra fácil de leer (Héctor)

- Las láminas, baldosas y el perfil se leen bien; los nombres largos pasan a dos líneas.
- En la lámina chica el sello del parque corta palabras largas ("Huerque/hue"): menor, queda anotado.
- El error en los juegos no depende del color: siempre lleva ✓ o ✕.

## Ronda 3 · equipo visual (pedido de Lucas: "que sea mortal")

Nuevos: **Rocío** (dirección de arte), **Bruno** (ilustrador), **Elena** (diseño de juegos), **Simón** (movimiento). Miraron el look de toda la app, menos la entrada y la letra (van en otros hilos).

| Parte | Crítica | Cambio |
| --- | --- | --- |
| Ficha del ave, arriba | **Rocío:** "El check amarillo en la foto es de app de tareas. Es tu ave: tiene que sentirse como un timbre." | El **sello del parque cae sobre la foto como un timbrazo** (gira y se asienta), con fecha y lugar. Arriba del nombre, **"LÁMINA N° 094"**, como en el álbum. |
| Ficha, datos | **Bruno:** "Tres cápsulas sueltas (18-19 cm, Todo el año) parecen filtros." | **Etiqueta de ejemplar de museo**: casillas con borde punteado, TAMAÑO · CUÁNDO · ORIGEN. |
| Ficha, dónde verla | **Rocío:** "Seis cápsulas con nombres de parques, sin una foto. Los parques son lo más lindo que tenemos." | **Baldosas de papel con la foto de cada parque**, de a tres. "Dónde encontrarla" en tarjetas de papel, sin flechitas. |
| Perfil | **Elena:** "Las tres cifras son cajitas genéricas; los boletos de misiones sí tienen onda." | Cifras como fichas de papel con sombra dura, que se hunden al tocarlas. |
| Sopa de aves | **Elena:** "Parece planilla." | **Hoja cuadriculada de libreta** con sombra de papel. |
| Movimiento | **Simón:** "El ¡Pah! se oye, pero no se ve en la ficha." | El timbrazo del sello; con "menos movimiento" del teléfono aparece quieto. |

## Lo que queda para que decida Lucas (no se construyó)

- **Ignacia:** "modo clase" (proyectar un juego para todo el curso, sin puntos personales).
- **Javiera:** competir con amigos en los juegos. Depende de la Pajarera real (cuentas y servidor).
- **Constanza:** marcar con una mano sin mirar (por ejemplo, botón grande en Modo terreno con las 3 aves más probables).
- Si los sonidos deben venir **apagados** al instalar en vez de encendidos.

## Supuestos técnicos

- Sonidos WAV mono 22 kHz (2 a 29 KB cada uno) dentro de la app; `createAudioPlayer` de expo-audio, uno por sonido, reutilizado.
- El ajuste `sonidos` se guarda con los demás ajustes (`avistar.ajustes.v1`); los que ya tenían ajustes quedan con sonido encendido.
- `Baldosa` (Papel.tsx) acepta `lleno` para ocupar la columna en listas de dos columnas.
- La página antigua `/logros` ("Tu plumaje") no se tocó: ya no tiene enlaces desde la app.

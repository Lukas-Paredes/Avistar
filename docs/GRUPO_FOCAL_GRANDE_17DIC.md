# Grupo focal grande (17 dic 2026, tarde)

Lucas: "haz el grupo focal más grande que puedas y haz cambios". Recorrido completo (Explorar, parque, ficha, marcar, ¿Qué ave es?, álbum, perfil, juego, configuración, Cerca de ti) capturado en **5 modos**: normal, letra muy grande + letra fácil, Noche de cóndor, teléfono chico (320 px) y daltonismo (filtro deuteranopía). Además revisión automática de contraste y lector de pantalla (axe, 14 pantallas) y prueba de rendimiento con el procesador 6 veces más lento.

## Quiénes (usuarios simulados)
| Persona | Perfil | Lo que dijo |
| --- | --- | --- |
| Gladys, 68 | Baja visión, letra muy grande | "¿Qué es el librito y las personitas de abajo?" · "Dice 'Modo oscuro …' y 'Marcar otra v…', no sé qué es" |
| Don Hernán, 74 | Chiloé rural, poca señal | "El canto me dice 'sin señal'; bien que avisa. Guardé los cantos del parque en la casa." |
| Paula y Tomás (8) | Mamá con hijo | "¿Cuándo conviene ir al parque? ¿Dónde dormimos?" |
| Javier, 29 | Daltónico (rojo-verde) | "Los niveles igual se entienden: tienen texto y ícono, no solo color." |
| Emma, 31 | Turista alemana | "Todo en español; los nombres científicos me salvan." |
| Matías, 26 | Teléfono barato de 5" | "Se cortan los botones; el título 'Tu salida' ocupa media pantalla." |
| Rodrigo, 45 | Pajarero | "'Casi seguro' tiene que ser lo que sale en las listas, no cualquier registro." · "Juan Fernández como opción para el siete colores es ridículo." |
| Camila y Andrés | Pareja de fin de semana | "Quiero saber qué me falta en ESE parque." |
| Fernanda, 34 | Sin interés en aves | "Me da lo mismo el ave, ¿qué hay para hacer ahí?" |
| Sofía, 22 | Usa lector de pantalla | "'La vi / La escuché' no decía cuál estaba marcada." (ya arreglado en PR 48) |
| Expertos | Inés (accesibilidad), Diego (Android), Ana (UX), Felipe (datos) | Deciden qué entra. |

## Qué se cambió
1. **Barra de abajo con nombres** bajo cada ícono (Explorar, Álbum, Pajarera), no solo en la pestaña activa (Gladys).
2. **Nada cortado con letra grande o teléfono chico:** botón amarillo de abajo, pestañas del álbum, títulos de Configuración y "Tu salida" se achican para caber en vez de cortarse con "…" (Gladys, Matías).
3. **Solo lugares cercanos** en la ficha del ave y en Cerca de ti (300 km o tu región); islas lejanas al final de "Ver todos" (Rodrigo, Lucas).
4. **"Casi seguro / Con suerte" con listas reales** (25 % de las listas completas del parque), como Merlin (Rodrigo). Ver `docs/ORDEN_SUGERENCIAS.md`.
5. **Postales de Explorar ordenadas** por cercanía + aves que te faltan + qué tan visitado + foto (Camila y Andrés).
6. **"Tu visita" en cada parque:** mejor época (de los datos), cuántas aves muy probables te faltan este mes, zona, año de protección, altura, página oficial (Wikidata, CC0), "Dónde quedarse" (búsqueda en Google Maps, sin patrocinios) y "ve temprano" (Paula, Fernanda).
7. **2 fotos chicas cambiadas** por versiones de 1.024 px del mismo autor (albatros real del sur, petrel-paloma de Belcher). Las otras 6 se quedan: las fotos más grandes disponibles tienen el ave diminuta o no se ve (revisadas a ojo).

## Lo que se revisó y está bien
- Contraste (WCAG AA): sin fallas en las 14 pantallas.
- Daltonismo: los niveles y sellos llevan texto e ícono, no solo color.
- Sin señal: el canto avisa "Sin señal" y se pueden guardar los cantos del parque.

## Rendimiento (teléfono barato simulado: navegador, 360×640, procesador 6× más lento)
Cada pantalla muestra contenido en 2,6 a 3,5 s en frío; hay una tarea larga de ~1 s al abrir (leer los datos de las 450 aves y los lugares). En Android la app usa Hermes (código ya compilado) y la entrada animada precarga mientras corre, así que el arranque real debería ser menor. Es una simulación en navegador, no un teléfono real.

## Queda para que decida Lucas
- **Inglés** para turistas (Emma).
- **Modo niños** (Paula y Tomás).

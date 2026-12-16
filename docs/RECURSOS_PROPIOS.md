# Recursos propios de Avistar

16 dic 2026. Lucas pidió que Avistar no se vea "hecha con IA": cada recurso genérico se cambia por uno propio, coherente con el chucao de papel recortado (docs/IDENTIDAD.md). Maqueta tocable con antes y después: https://claude.ai/artifact/Ws9GDEyHX1SyKbFz7J3Y7H (fuente en la carpeta del proyecto `ideas/recursos_propios/`).

Esta guía no cambia código. La aplican los hilos que tocan las pantallas, de a poco y reusando lo que ya existe (`Pestanas.tsx`, `Medalla.tsx`, `FotoSinCorte.tsx`, `MenuFlotante.tsx`, el chucao por piezas).

## La idea en una línea

Avistar es una **libreta de terreno de papel**: hojas recortadas, estampillas que se pegan, sellos de cada parque. Todo lo que se ve en pantalla tiene que poder existir en papel.

## Qué tomamos de otras apps (3 líneas)

1. **Álbum Panini y guías de campo impresas**: hueco impreso con número y nombre, la lámina se pega; varias aves por hoja, no una por pantalla.
2. **Merlin, Komoot y Headspace**: fotos o ilustraciones grandes, una pregunta por pantalla, un personaje propio (el chucao) en todo.
3. **Menús de videojuegos y Spotify Wrapped**: opciones en baldosas que caben en una pantalla, letras gigantes y color plano por pantalla.

## Los 12 cambios

| Genérico (fuera) | Propio de Avistar (dentro) | Dónde |
| --- | --- | --- |
| Tarjeta blanca redondeada con sombra difusa | **Papel recortado**: esquina de 4 a 6 px y sombra dura de 3 px en `osc`, sin difuminar (otra hoja debajo). | Todo |
| Check ✓ sobre la foto | **Matasellos**: anillo doble con el nombre del parque en curva, la fecha al centro y tres líneas onduladas. "De oído" si la escuchaste. | Lámina, ficha, ¡Pah! |
| Foto gris "Por avistar" | **Hueco impreso**: borde punteado `riel`, número grande en Bricolage y el nombre. Nunca silueta. | Álbum |
| Cápsulas y chips | **Cinta de papel** (bordes dentados, girada 1 a 2°) para datos sueltos; para filtrar, `Pestanas` con raya amarilla. | Ficha, parque |
| Botón píldora | **Boleto**: rectángulo con dos muescas redondas a los lados, como entrada de parque. Uno solo por pantalla, en `acento`. | Marcar, entradas |
| Lista larga de filas con flechita | **Baldosas** cuadradas de 2 o 3 por fila, todo en una pantalla, como el menú de un juego. Activa = fondo `osc` y etiqueta Sí/No. | Configuración, marcar, parque, ficha |
| Íconos de librería (Ionicons) | **Íconos de trazo propio**: 24 px, trazo 2,2 redondeado y un punto relleno en `acento` (pluma, oreja, huella, binoculares, sello, mapa, hoja). | Todo |
| Circulitos tipo historias de Instagram | **Estampillas chicas** con borde picado, levemente giradas. | Pajarera, "Para ver este mes" |
| Degradado negro sobre la foto para leer texto | **Pie de foto de papel** (franja `osc`) + **franja de plumaje** de 7 colores. | Parques, Pajarera |
| Barra de progreso fina | **Hoja que se pinta** (el paisaje se colorea a medida que pegas) y franjas de "Tu plumaje". | Álbum |
| Medalla de anillo | **Parche bordado** de terreno: círculo con puntada punteada; sin terminar se ve el avance como porción. | Logros |
| Rótulo en MAYÚSCULA chica ("APARIENCIA") | **Título grande** en Bricolage 800, en minúscula, y verbos propios: "Salir", "Su canto", "Pegar". | Todo |

## Cómo se completa el álbum (sin "marcadito")

- El álbum son **hojas de 9** por mundo (Bosque del sur, Lagos y humedales, Costa y mar, Cordillera, Campo y ciudad). Se pasan de lado como páginas; no hay lista larga.
- Ave que no viste: **hueco impreso**. Al marcarla, la foto **se pega** levemente chueca, con borde picado y el **matasellos del parque** y la fecha encima. Si la escuchaste, el sello dice "De oído".
- Arriba de cada hoja, el **paisaje de papel recortado** del mundo aparece en gris y **se va pintando** de izquierda a derecha con cada ave pegada. A medio camino se ve medio pintado.
- Hoja completa: el paisaje queda entero, el chucao se para en él y cae un **sello grande "Hoja completa"**. Mundo completo: su portada queda pintada en "Mi álbum".
- **Pasaporte de parques** (pestaña Parques): un sello por parque donde marcaste algo. Forma según el tipo: círculo parque nacional, rombo monumento, ondas humedal, hexágono reserva. Los que faltan, punteados con "?".
- Logros = **parches** en cuadrícula de 3.
- Reglas que no cambian: no hay rachas ni ranking; las amenazadas se sellan con el nombre del parque, nunca un punto.

## Fondo propio por plumaje

Lucas (16 dic): cada plumaje puede tener su propio fondo, no solo el acento. Propuesta (contraste revisado con WCAG):

| Plumaje | `fondo` | `tarjeta` (papel) | `riel` (nuevo, 3:1) | texto/fondo | textoSuave/fondo |
| --- | --- | --- | --- | --- | --- |
| Siete colores | `#DCE7EC` agua del totoral | `#FFFBF2` | `#6F786C` | 13,7 | 5,5 |
| Chucao | `#F2DCCB` pecho del chucao | `#FBF1E9` | `#766F63` | 13,3 | 5,6 |
| Carpintero negro | `#E3E6DE` liquen de la lenga | `#F6F7F3` | `#707076` | 14,6 | 5,8 |
| Noche de cóndor | `#111214` (sin cambio) | `#1C1D21` | `#8A8C94` | 16,6 | 8,1 |

- `riel` se oscurece porque sobre fondos con color el de antes quedaba bajo 3:1.
- El `acento` amarillo o naranja sobre estos fondos sigue llevando borde `osc` (regla de IDENTIDAD.md).
- Fondo de **grano de papel** muy suave (7 %) encima del color; en Noche, 5 %.
- Las fotos van siempre sobre `tarjeta` o con pie `osc`, así se ven igual en todos los plumajes.

## Navegación que no aburre

- Menú flotante (ya existe): ahora como tira de papel `osc` con sombra dura en `acento`, íconos propios y "+ Marcar" como boleto.
- Regla: **máximo una pantalla y media de bajada**. Si algo es más largo, se divide en hojas que se pasan de lado (álbum, aves de un parque, parques de una región).
- **Marcar**: en vez de la lista A-Z de 450 aves, las **9 más probables** de ese parque y mes en cuadrícula, más "La escuché" y "Otra ave" (buscador).
- Explorar se llama "Salir" en el título (el menú sigue diciendo Explorar).

## Supuestos

- Fotos de la maqueta: las mismas de la app (`datos/procesados/fotos.json`, CC BY / CC BY-SA, créditos en la maqueta). No se agregó ninguna foto nueva.
- Las letras siguen siendo Bricolage Grotesque y Figtree (SIL OFL).
- Los nombres de amigos en la Pajarera de la maqueta son de ejemplo.

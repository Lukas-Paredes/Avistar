# Rediseño 2: portada, ficha, álbum, logros y anotar

Elegido por Lucas el 16 dic 2026 sobre las maquetas del lienzo
https://claude.ai/artifact/KxvUDMPqg9rzyEGXHWmeEA (fila "Versión elegida"; las opciones descartadas quedan abajo para comparar).
Colores, letras y plumajes: los de `docs/IDENTIDAD.md`, sin cambios. Pide **menos números y más fotos**.

## 1. Menú

- Barra **flotante** (no pegada al borde): píldora blanca con sombra, separada 16 px de los lados y 18 px del borde de abajo.
- Pestaña activa: fondo `osc`, ícono + nombre en blanco. Las otras: solo ícono, con `accessibilityLabel`.
- Al lado, botón redondo `acento` con la pluma = **Anotar** (abre el buscador de aves y luego "La vi").
- Pestañas: Inicio, Explorar, Cerca de ti, Mi álbum (las del PR 20).
- Se esconde al bajar con el dedo y vuelve al subir. Toques de al menos 44 px.

## 2. Portada (Inicio)

En este orden:

1. Marca "avistar" y lugar aproximado ("Cerca de Puerto Montt"; sin ubicación: "Sur de Chile").
2. **Historias**: fila de círculos estilo Instagram, mezcla de aves (redondos) y lugares (esquinas redondeadas) cerca de ti y de este mes. El anillo de colores del plumaje marca lo que aún no abres; lo visto queda con anillo gris. Al tocar, se abre en modo historia (ver 3.3). Contenido: 2-3 aves muy probables cerca, 1 parque cercano, 1 humedal, 1 ave que llega este mes (`estatus` visitante_estival y presente en `meses_presente`). Nunca especies sensibles o amenazadas ligadas a un lugar chico (regla `SENSIBLE_MIN_HA`).
3. **Parque al frente**: el parque nacional más cercano (sin ubicación: un destacado del sur), foto grande (~380 px), tipo y km, una frase y botones "Ver sus aves" y "Cómo llegar".
4. Una fila de avance hacia el próximo logro (foto del ave, frase, barra fina). Nada de conteos grandes.
5. **"Este mes en (parque)"**: círculos con foto de las aves muy probables ahí este mes.
6. **"Más parques cerca"**: carrusel de tarjetas con foto (nombre y km, sin conteo de aves).
7. **"Humedales cerca"**: lista corta al final (2-3 filas): nombre, 2-3 aves típicas, km.

Se quita: la "revista del mes" y los bloques con "N aves registradas".

## 3. Ficha del ave

1. Foto (~280 px) con franja de plumaje, botón volver y botón **"Ver historia"**.
2. Nombre, científico, chips (Solo existen en Chile, tamaño en cm, Todo el año / Llega en verano).
3. **Canto** siempre visible (si hay `sonido`), con autor y licencia.
4. Pestañas: **Conocer · Dónde verla · Cómo vive**.
   - Conocer: "Cómo reconocerla", un cuadro "¿Sabías?" y "Cómo está" (MMA y UICN).
   - Dónde verla: lo que ya hace el PR 20 (lugares por cercanía, meses) + hábitat en una frase.
   - Cómo vive: comida, crianza y comportamiento. Nunca la ubicación de nidos.
5. Botón fijo abajo "La vi: anotar".
6. Créditos en una línea al final de cada pestaña.

### 3.1 De dónde sale el texto (450 aves)

Ya está en `textos_wikipedia.json` (hoy la app solo muestra `resumen`). Se reparte por el título de la sección:

| Pestaña / bloque | Títulos de Wikipedia | Aves con texto |
| --- | --- | --- |
| Cómo reconocerla | descripción, características, plumaje | 292 |
| Dónde verla (hábitat) | distribución, hábitat | 309 |
| Cómo vive | comportamiento, alimentación, reproducción, ecología, costumbres | 253 |
| Cómo está | conservación, amenazas + `conservacion` de especies.json | 420 con categoría |
| ¿Sabías? | cultura, etimología, nombres | 76 |

- Tamaño en cm: buscar "mide … cm" en el texto (284 aves). Peso: Wikidata P2067 (CC0, 212 aves). Si no hay, el chip no se muestra.
- Si falta una sección, la pestaña muestra el resumen. Las 46 aves con solo resumen quedan así.
- El texto se puede limpiar y acortar, pero sigue siendo **CC BY-SA 4.0** con crédito y la marca "adaptado". Nada NC.
- Antes de mostrar "Cómo vive" de especies `sensible: true`, revisar que no nombre lugares de nidos.

### 3.2 Pendiente de datos
- "¿Sabías?" a mano para las 257 aves del sur, con fuente.
- Foto del **fío-fío**: la actual es de Perú (`In_the_trail_to_Pogog`) y en Chile se ve distinto. Cambiarla por una foto tomada en Chile (hilo de fotos).

### 3.3 Modo historia
Láminas a pantalla completa (tocar derecha/izquierda, barras arriba): Cómo es, Dónde vive, ¿Sabías?, Canto, Cuándo verla, Cómo está. Se abre desde "Ver historia" y desde las historias de la portada.

## 4. Mi álbum

- Vista principal: **Mundos**. Interruptor chico arriba: **Mundos · Parques · Todas**.
- Mundos: Bosque del sur, Lagos y humedales, Costa y mar, Cordillera, Campo y ciudad. Carrusel de fotos; el elegido muestra una frase y la grilla.
- Cómo se arma: para cada ave, en qué tipo de lugar es más frecuente según `presencia.json` (parques de bosque, humedales OSM, áreas marinas/costeras, lugares sobre cierta altura) + revisión a mano. "Campo y ciudad" sale de humedales urbanos y se revisa a mano. Guardarlo en `datos/procesados/mundos.json` con su fuente en `LICENCIAS.md`. Un ave puede estar en más de un mundo.
- Tarjetas de 2 columnas que **se dan vuelta** al tocar. Frente: foto, N°, nombre ("Por avistar" en gris). Revés (`osc`): fecha y lugar en que la viste (o "Dónde verla este mes"), un dato corto, "Ver ficha".
- Parques: una página por parque con sus aves (lo que ya hace el modo Región).

## 5. Logros y celebración

- Pantalla "Tu plumaje": pluma con 7 franjas; cada logro pinta una. Debajo, lista de logros con barra y una frase que enseña algo.
- Primeros logros (grupos reales de especies.json):
  - Primera ave que solo existe en Chile (`endemica`).
  - Los que caminan el bosque: 3 tapaculos (familia Rhinocryptidae).
  - Llegaron con el verano: 3 visitantes de verano.
  - Cazadores y carroñeros: 5 de Accipitridae, Falconidae o Cathartidae.
  - Por parque, en pasos: 5, 15 y 30 aves en un mismo lugar (completar un parque es demasiado difícil).
- Al ganar uno: pantalla de celebración en `osc` con confeti, foto del ave en anillo de colores, "¡Pah! …", un dato del ave, una talla corta, sonido corto (trompetita, con licencia libre o hecho por nosotros) y botones Compartir / Seguir. El sonido respeta el modo silencio.

## 6. Anotar ("La vi")

Hoja inferior corta:
- Título "¿Viste un (ave)?".
- Fila **Cuándo**: "Hoy, 16 de diciembre" + "Cambiar" (selector de fecha).
- Fila **Dónde**: lugar sugerido + "Cambiar" (lista con buscador, funciona sin señal, ordenada por la última ubicación conocida; opción "Otro lugar" con texto libre).
- Botón "La vi" y la frase "Queda solo en tu teléfono. Avista a distancia: si se va, se fue."
- Se guarda el **lugar** (id o texto), nunca coordenadas. La última ubicación conocida solo vive en memoria del teléfono para ordenar la lista.

## Supuestos
- Las pestañas del menú siguen las del PR 20 ("Cerca de ti" en vez de Mapa).
- El sonido de celebración se agrega solo con licencia que permita uso comercial, anotado en `LICENCIAS.md`.
- Dios Contigo: no está en los repositorios de este proyecto; la mecánica de tarjeta que se da vuelta se diseñó sin copiarla.

# Identidad visual de Avistar

Aprobada por Lucas el 16 dic 2026 ("Propuesta 3"). Ese mismo día pidió las aves más lindas de Los Lagos (sale la cachaña, entran el carpintero negro y el cisne), un modo noche con un ave oscura y una pantalla de Ajustes. Maqueta: https://claude.ai/artifact/Y6yy2pyjdQmtT2yzNYDixT

Idea: moderna e institucional, con **fotos reales grandes** y poco texto. Los colores salen del plumaje de aves chilenas y cada persona elige su paleta. El avance se llama **"Tu plumaje"**.

## Paletas (temas)

Se llaman **plumajes**. Hay **cuatro básicos, todos disponibles desde el inicio** (Lucas, 16 dic 2026): **Siete colores** (por defecto), **Chucao**, **Carpintero negro** y **Noche de cóndor**, que es el modo oscuro y siempre está disponible. Por ahora no se desbloquea nada; eso se decide después. El **cisne de cuello negro** queda definido para más adelante y no aparece en la app todavía.

Si el teléfono está en modo oscuro y "Modo oscuro automático" está activo (por defecto), la app usa Noche de cóndor.

| Rol | Uso | Siete colores | Carpintero negro | Cisne (más adelante) | Chucao | Noche de cóndor |
| --- | --- | --- | --- | --- | --- | --- |
| id de especie | | `tachuris-rubrigastra` | `campephilus-magellanicus` | `cygnus-melancoryphus` | `scelorchilus-rubecula` | `vultur-gryphus` |
| frase | | Los totorales del sur | Cresta roja en el bosque de lenga y coihue | Los ríos y humedales de Valdivia y Llanquihue | El bosque húmedo de Chiloé | Las alturas de la cordillera |
| `osc` | Marca: franjas y botones oscuros | `#1E2B57` | `#17171A` | `#0E2233` | `#3A2A20` | `#26272C` |
| `acento` | Botón principal | `#F2D044` | `#C8202F` | `#D7263D` | `#E08A55` | `#F4F1EA` |
| `acentoTexto` | Texto sobre `acento` | `#1E2B57` | `#FFFFFF` | `#FFFFFF` | `#2A1C14` | `#141416` |
| `acentoClaro` | Texto chico o números sobre `osc` | `#F2D044` | `#FF8A80` | `#FF9AA2` | `#F0B48A` | `#F2B4A0` |
| `fondo` | Fondo de pantallas | `#F8F7F2` | `#F7F6F4` | `#F5F8FA` | `#F8F4EF` | `#111214` |
| `tarjeta` | Tarjetas, barra inferior y botones redondos | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` | `#1C1D21` |
| `texto` | Texto principal | `#151A2E` | `#141416` | `#101C26` | `#21170F` | `#F2F1EE` |
| `textoSuave` | Texto secundario | `#545A6B` | `#55565C` | `#4E5B66` | `#5F544B` | `#B3B3BA` |
| `linea` | Divisores decorativos | `#E3E2DA` | `#E4E3E0` | `#DFE6EB` | `#E8E0D7` | `#2C2D33` |
| `riel` | Bordes de controles y chips (3:1) | `#868F83` | `#86868C` | `#84909A` | `#8A857A` | `#6E7078` |
| `ok` | "Muy probable" | `#1B6B4F` | `#1B6B4F` | `#1B6B4F` | `#1B6B4F` | `#6FD3A5` |
| chip activo | Chip, pestaña y botón "Usar" activos (fondo / texto) | `osc` / `#FFFFFF` | `osc` / `#FFFFFF` | `osc` / `#FFFFFF` | `osc` / `#FFFFFF` | `#F4F1EA` / `#141416` |

**Plumaje** (7 colores, en orden; barra de avance, franja bajo la foto de la ficha, franja de la imagen para compartir e ícono):

- Siete colores: `#1E2B57` `#3B5BA5` `#6E7A22` `#7F8A22` `#D4A800` `#E98B2A` `#D2452D`
- Carpintero negro: `#17171A` `#3A3A40` `#6E6E76` `#9A9AA2` `#E85A4F` `#C8202F` `#8E1420`
- Cisne de cuello negro: `#101418` `#1D4466` `#2F6690` `#6F97B5` `#9AAFBF` `#D7263D` `#8C1C2B`
- Chucao: `#3A2A20` `#6B4A33` `#8A5A3A` `#B8502A` `#E08A55` `#7C8590` `#6B7580`
- Noche: `#F4F1EA` `#C9C6BF` `#8E8C88` `#5E5D5A` `#B9524A` `#F2B4A0` `#E0DDD6` (en modo noche se usa este, sea cual sea la paleta clara)

## Ajustes

- **Tu plumaje**: abre "Elige tu plumaje", con los cuatro plumajes básicos. Noche de cóndor muestra su franja sobre fondo oscuro.
- **Modo oscuro automático** (activo por defecto): usa Noche de cóndor cuando el teléfono está oscuro.
- **Tamaño de letra**: Normal / Grande / Muy grande (escala 1 / 1.15 / 1.3).
- **Letra más fácil de leer**: cambia el texto a Atkinson Hyperlegible (SIL OFL).
- **Créditos y licencias** y **Privacidad** ("Tus avistamientos quedan en tu teléfono").

Reglas de contraste (revisadas con WCAG y simulación de daltonismo):
- Botón con `acento` amarillo o naranja: borde de 1.5 px en `osc` (si no, no se distingue del fondo).
- Rojo `acento` (carpintero, cisne) sobre `osc`: solo en superficies grandes; para texto chico sobre `osc` usar `acentoClaro`.
- Modo noche revisado: texto/fondo 16.6, textoSuave/tarjeta 8.1, ok/fondo 10.3, riel/tarjeta 3.4.
- "Muy probable" lleva un punto (●) y "A veces" no: no depender solo del color.
- En la barra "Tu plumaje" sobre `osc`, un color igual a `osc` se reemplaza por `acentoClaro`.

## Letras (Google Fonts, licencia SIL OFL: uso comercial permitido)

- Títulos, números, negritas y marca: **Dosis** 800 (700 para subtítulos y negritas). Letra de cartel de parque: redonda, como ruteada en madera (Lucas, 17 dic: la anterior era "muy genérica").
- Todo lo demás: **Figtree** 400 y 500 (cursiva para nombre científico).
- En Expo: `@expo-google-fonts/dosis` y `@expo-google-fonts/figtree`. Anotar la fila en `docs/LICENCIAS.md`.
- Tamaños: título de pantalla 28, nombre del ave 34, sección 18, cuerpo 15 a 16, secundario 12 a 14. Mínimo 11 solo para créditos.

## Ícono y marca

- Ícono: **pluma** con las 7 franjas de color de la paleta en uso y raquis (línea central) del color de fondo. En la tienda, la pluma de Siete colores sobre `#1E2B57`.
- Marca escrita: "Avistar" en Dosis 800. En la entrada va en MAYÚSCULAS sobre una tabla de madera con 4 clavos, colgada de dos hilos (`CartelMadera.tsx`).

## Piezas

- **Portada**: foto de paisaje arriba (≈300 px), franja `osc` con "Bienvenido a / Las Aves de Chile" y "Tu plumaje" (7 barras, cada una se llena con su grupo). Debajo, botón grande **Explorador de aves** en `acento` con ícono de binoculares. Luego "Para ver en diciembre" (carrusel de fotos) y "Colecciones" (fotos 2×2 con etiqueta `osc`).
- **Explorador**: búsqueda, chips (44 px de alto), regiones con foto, grilla de aves. Vista a color con check en `acento`; no vista en gris con etiqueta "Sin avistar".
- **Parque**: foto grande, título 22 px, chips de mes, 3 cajas (muy probables en `osc`, a veces, raras) y lista con miniaturas.
- **Ficha del ave**: foto ≈270 px con franja de plumaje abajo, nombre, científico, una sola línea de datos ("Todo el año · Residente · Preocupación menor"), "Cómo suena", "N lugares para verla este mes", lugares en chips, crédito de foto en una línea. Botón **Anotar avistamiento** fijo abajo y debajo la frase "Avista a distancia. Si se va, se fue."
- **Compartir** (4:5): foto a sangre, pastilla "avistar" con la pluma arriba a la izquierda y franja `osc` abajo con "Avisté un", el nombre del ave, el lugar y la fecha, la franja de plumaje, "Ave n° X de mi álbum" y el crédito de la foto. Nunca coordenadas: solo parque o región.
- **Elige tu plumaje**: una tarjeta por plumaje con foto redonda, nombre, frase, franja de 7 colores y la acción en el mismo lugar ("En uso" o "Usar").
- Esquinas: tarjetas 18 a 22 px, chips y pestaña activa redondos. Toques de al menos 44 px.

## El chucao (logo y compañero)

Propuesta "Mascota", aprobada por Lucas el 16 dic 2026. Es un **sistema de formas**, no una imagen: `herramientas/formas_chucao.py` es la única fuente y escribe `app/src/componentes/chucao/formas.json` (lo lee la app) y los SVG de `app/assets/fuente-svg/` (`node app/scripts/dibujar-iconos.js` los pasa a PNG).

- **Piezas** (10): pluma de atrás, pluma de adelante, cuerpo, flancos con 2 zigzag blancos, mejilla gris, pecho naranja, ceja, pico y ojo (blanco, pupila, brillo). Las plumas de la cola giran en su base: así cambia la pose.
- **Trajes**: `natural` (el chucao de verdad: ícono, splash, láminas, marco) y uno por plumaje (`siete`, `carpintero`, `noche`; en Chucao es el natural). Dentro de la app el compañero se viste con el plumaje elegido (`traje="plumaje"`).
- **Una tinta**: silueta de un color con el ojo calado. Encabezado de Explorar (color `bosque`), sello del marco de compartir (blanco sobre `osc`) e ícono monocromo de Android.
- **Poses**: parado, alerta (cola más parada), celebra (cola en abanico, para el ¡Pah!) y durmiendo (cola baja, ojo cerrado).
- **Movimientos**: llegar (cae saltando al tronco), salto, buscar (mira a un lado y al otro), respirar (dormido) y parpadeo. Con "Reducir movimiento" del teléfono no se mueve nada.
- **Nunca**: ojos enormes, caritas humanas, ropa ni accesorios. Es compañero, no profesor.

**Bosque de papel recortado**: coigües con copa en pisos, nalcas, helechos, un volcán nevado y un tronco caído donde se para el chucao. Capas planas separadas por un borde color cielo (como papel cortado). Dos paletas: día y noche (azul `#1E2B57`, la del splash del sistema).

**Dónde va**: ícono adaptativo (chucao al 62 % sobre azul), splash del sistema (azul con el chucao) y luego la entrada animada (el bosque amanece, el chucao salta al tronco y aparece "avistar"; se salta tocando), bienvenida en 3 láminas (binoculares, lámina que se pega con ¡Pah!, La Pajarera), estados vacíos ("buscando" en álbum, postales y guardadas; "durmiendo" sin señal en La Pajarera), ¡Pah! al marcar y marco de compartir (sello en un color; si no hay foto, el bosque con el chucao). Maqueta tocable: https://claude.ai/artifact/6ucWyC6jjzKjGbeqEHmUik

## Ojo con licencias

- Las fotos de la maqueta son de Wikimedia Commons (CC BY y CC BY-SA, créditos en la maqueta). Siete colores: Hector Bottai, CC BY-SA 4.0. Carpintero negro: Serge Ouachée, CC BY-SA 3.0. Cisne: Jason Quinn, CC BY-SA 3.0. Cóndor: Martin St-Amant, CC BY-SA 3.0.
- Imagen para compartir con foto CC BY-SA: la imagen resultante queda CC BY-SA y debe llevar el crédito. Si la persona usa su propia foto, no hay problema.

## Recursos propios

Qué reemplaza a cada recurso genérico (tarjetas, chips, checks, listas, íconos), cómo se completa el álbum y el fondo propio de cada plumaje: ver `docs/RECURSOS_PROPIOS.md`.

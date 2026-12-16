# Identidad visual de Avistar

Aprobada por Lucas el 16 dic 2026 ("Propuesta 3"). Maqueta: https://claude.ai/artifact/Y6yy2pyjdQmtT2yzNYDixT

Idea: moderna e institucional, con **fotos reales grandes** y poco texto. Los colores salen del plumaje de aves chilenas y cada persona elige su paleta. El avance se llama **"Tu plumaje"**.

## Paletas (temas)

La app parte con **Siete colores**. Las otras se eligen en "Elige tus colores" (en Mi álbum o Perfil). **Chucao** se activa cuando la persona anota su primer chucao (ver un ave, no acercarse: no hay premio por distancia ni por foto de cerca).

| Rol | Uso | Siete colores | Cachaña | Chucao |
| --- | --- | --- | --- | --- |
| `osc` | Marca: franjas, botones oscuros, chip activo, pestaña activa (ícono blanco) | `#1E2B57` | `#1C3F2C` | `#3A2A20` |
| `acento` | Botón principal ("Anotar avistamiento", Explorador de aves) | `#F2D044` | `#B3261E` | `#E08A55` |
| `acentoTexto` | Texto sobre `acento` | `#1E2B57` | `#FFFFFF` | `#2A1C14` |
| `acentoClaro` | Texto chico o números sobre `osc` | `#F2D044` | `#F0A49B` | `#F0B48A` |
| `fondo` | Fondo de pantallas | `#F8F7F2` | `#F5F6F1` | `#F8F4EF` |
| `tarjeta` | Tarjetas y barra inferior | `#FFFFFF` | `#FFFFFF` | `#FFFFFF` |
| `texto` | Texto principal | `#151A2E` | `#14201B` | `#21170F` |
| `textoSuave` | Texto secundario | `#545A6B` | `#515C55` | `#5F544B` |
| `linea` | Divisores decorativos | `#E3E2DA` | `#E1E4DC` | `#E8E0D7` |
| `riel` | Bordes de controles y chips (3:1) | `#868F83` | `#868F83` | `#8A857A` |
| `ok` | "Muy probable" | `#1B6B4F` | `#1B6B4F` | `#1B6B4F` |

**Plumaje** (7 colores, en orden; barra de avance, franja bajo la foto de la ficha, franja de la imagen para compartir e ícono):

- Siete colores: `#1E2B57` `#3B5BA5` `#6E7A22` `#7F8A22` `#D4A800` `#E98B2A` `#D2452D`
- Cachaña: `#1C3F2C` `#3F7A3A` `#7FA94A` `#6F8A3A` `#8A8F88` `#C2413A` `#8E1F22`
- Chucao: `#3A2A20` `#6B4A33` `#8A5A3A` `#B8502A` `#E08A55` `#7C8590` `#6B7580`

Reglas de contraste (revisadas con WCAG y simulación de daltonismo):
- Botón con `acento` amarillo o naranja: borde de 1.5 px en `osc` (si no, no se distingue del fondo).
- En Cachaña, nunca rojo `acento` sobre `osc` verde: usar `acentoClaro`.
- "Muy probable" lleva un punto (●) y "A veces" no: no depender solo del color.
- En la barra "Tu plumaje" sobre `osc`, un color igual a `osc` se reemplaza por `acentoClaro`.

## Letras (Google Fonts, licencia SIL OFL: uso comercial permitido)

- Títulos, números y marca: **Bricolage Grotesque** 800 (600 para subtítulos).
- Todo lo demás: **Figtree** 400, 500, 600, 700 (cursiva para nombre científico).
- En Expo: `@expo-google-fonts/bricolage-grotesque` y `@expo-google-fonts/figtree`. Anotar la fila en `docs/LICENCIAS.md`.
- Tamaños: título de pantalla 28, nombre del ave 34, sección 18, cuerpo 15 a 16, secundario 12 a 14. Mínimo 11 solo para créditos.

## Ícono y marca

- Ícono: **pluma** con las 7 franjas de color de la paleta en uso y raquis (línea central) del color de fondo. En la tienda, la pluma de Siete colores sobre `#1E2B57`.
- Marca escrita: "avistar" en minúsculas, Bricolage Grotesque 800.

## Piezas

- **Portada**: foto de paisaje arriba (≈300 px), franja `osc` con "Bienvenido a / Las Aves de Chile" y "Tu plumaje" (7 barras, cada una se llena con su grupo). Debajo, botón grande **Explorador de aves** en `acento` con ícono de binoculares. Luego "Para ver en diciembre" (carrusel de fotos) y "Colecciones" (fotos 2×2 con etiqueta `osc`).
- **Explorador**: búsqueda, chips (44 px de alto), regiones con foto, grilla de aves. Vista a color con check en `acento`; no vista en gris con etiqueta "Sin avistar".
- **Parque**: foto grande, título 22 px, chips de mes, 3 cajas (muy probables en `osc`, a veces, raras) y lista con miniaturas.
- **Ficha del ave**: foto ≈270 px con franja de plumaje abajo, nombre, científico, una sola línea de datos ("Todo el año · Residente · Preocupación menor"), "Cómo suena", "N lugares para verla este mes", lugares en chips, crédito de foto en una línea. Botón **Anotar avistamiento** fijo abajo y debajo la frase "Avista a distancia. Si se va, se fue."
- **Compartir** (4:5): foto a sangre, pastilla "avistar" con la pluma arriba a la izquierda y franja `osc` abajo con "Avisté un", el nombre del ave, el lugar y la fecha, la franja de plumaje, "Ave n° X de mi álbum" y el crédito de la foto. Nunca coordenadas: solo parque o región.
- **Elige tus colores**: una tarjeta por ave con foto redonda, nombre, lugar ("Los totorales del sur", "El bosque del sur", "El bosque húmedo"), franja de 7 colores y la acción en el mismo lugar: "En uso", "Usar" o "Se activa con tu primer chucao".
- Esquinas: tarjetas 18 a 22 px, chips y pestaña activa redondos. Toques de al menos 44 px.

## Ojo con licencias

- Las fotos de la maqueta son de Wikimedia Commons (CC BY y CC BY-SA, créditos en la maqueta). Siete colores: Hector Bottai, CC BY-SA 4.0.
- Imagen para compartir con foto CC BY-SA: la imagen resultante queda CC BY-SA y debe llevar el crédito. Si la persona usa su propia foto, no hay problema.

# Auditoría de marca (17 dic 2026)

Lucas: "lo del logo no lo auditaste... todo lo que era". Se revisó todo lo que lleva la marca: ícono (normal, redondo, monocromo con tema de Android), pantalla de carga, favicon, logos (color y blanco), ícono de notificación, bienvenida, Explorar, postal para compartir, estados vacíos y créditos. Medido con el recorte real de Android (círculo de 72 de 108 y zona segura de 66) y en tamaños 48, 32 y 16 px.

Equipo simulado: Valentina (diseñadora de marca), Tomás (íconos Android), Inés (accesibilidad), Rodrigo (pajarero) y Fernanda (usuaria sin interés: "¿lo reconozco en mi pantalla de inicio?").

## Qué estaba mal y qué se hizo

| Hallazgo | Quién | Arreglo |
| --- | --- | --- |
| Patitas café oscuro sobre el azul de la marca: casi invisibles en el ícono, la carga y el avatar de Explorar | Inés, Tomás | Sobre fondo oscuro las patitas van en café claro (#C8B89C). Misma regla en el componente `Chucao` (detecta fondo oscuro solo) |
| Monocromo (ícono con tema de Android 13+): silueta lisa, parecía un pollito cualquiera | Valentina, Fernanda | Ojo, zigzag del flanco y la separación de las plumas de la cola calados. También en el logo blanco |
| Pantalla de carga corrida 4 % a la izquierda | Tomás | Centrada; sigue dentro del círculo que deja ver Android 12+ |
| Ícono adaptativo corrido a la derecha | Tomás | Centrado a ojo, sigue dentro de la zona segura (299 de 313 px) |
| Favicon: el ave chica dentro del cuadro, ilegible a 16 px | Valentina | Ave más grande, casi tocando el borde |
| Sin ícono de notificación: Android muestra un cuadrado blanco | Tomás | `assets/notificacion.png` (silueta blanca con huecos) en `app.json` |
| La postal que se comparte no tenía marca (solo "· avistar" en gris chico) | Valentina, Rodrigo | Chucao + "Avistar" abajo a la derecha |
| Postal en Noche de cóndor: textos y N° casi invisibles (usaban colores del tema sobre papel claro) | Inés | Colores fijos en la postal |
| "avistar" en minúscula en un lado, "Avistar" en otro, "AVISTAR" en el cartel | Valentina | Regla: siempre "Avistar" (Dosis, letra Ruteado); solo el cartel de madera va en mayúsculas |
| Créditos no decían de dónde salen el chucao, el ícono ni las letras | Rodrigo | Dos líneas nuevas y el logo al final |
| Comentarios viejos en el código ("logo con Gemini", "el ícono no lleva patas") | — | Corregidos |

Antes y después: `docs/capturas/marca_antes_despues_17dic.png`.

## Lo que se revisó y está bien
- Nada se corta en el círculo de Android (ícono, monocromo y carga dentro de la zona segura).
- Mismo chucao (formas de `herramientas/formas_chucao.py`) en ícono, carga, logos, entrada, vacíos, ¡Pah! y avatar: con patitas en todos.
- Bienvenida y Créditos ya usan la letra Ruteado (Dosis 800) por `Texto.tsx`.

Para rehacer los PNG: `python3 herramientas/formas_chucao.py && cd app && node scripts/dibujar-iconos.js`.

## Extra en el mismo PR (accesibilidad y pulido)
- Lector de pantalla: "La vi / La escuché" y los plumajes ahora dicen cuál está marcado (faltaba `checked` en los botones de opción).
- Sello del parque en la lámina chica: los nombres largos ("Huerquehue") se achican en vez de cortarse a media palabra.
- Revisión automática (axe) de 14 pantallas en web: lo demás que marca son fotos sin texto alternativo dentro de botones que ya tienen nombre; en Android no afecta.

## Color de la marca (Lucas: "si quieres el azul que no sea azul... audita el color")

Se probaron 7 fondos para el ícono (azul marino actual, bosque, liquen, papel, lago, ciruela, musgo) en pantalla clara, oscura y con foto, a 120, 48 y 32 px (`docs/capturas/marca_opciones_color_17dic.png`). Contraste del chucao contra el fondo:

| Fondo | Cuerpo café | Pecho naranjo | Cola | Comentario del equipo |
| --- | --- | --- | --- | --- |
| Azul marino #1E2B57 | 2,6 | 4,0 | 1,7 | Se lee, pero la cola se pierde y "parece app de banco" (Valentina) |
| Bosque #1F4A3A | 1,9 | 3,0 | 1,2 | Muy CONAF; el café se funde |
| **Liquen #C6E06A** | **3,5** | 2,3 | **5,6** | El chucao entero se lee; resalta en fondos oscuros y con foto; fresco para 20-40 años |
| Papel #F3ECDD | 4,4 | 2,9 | 7,0 | Desaparece en pantallas claras |
| Lago, ciruela, musgo | 1,1-2,4 | 1,7-3,6 | 1,4-1,5 | El café queda barroso |

**Decisión del equipo: verde liquen #C6E06A** (el liquen que cuelga de los coigües). Solo cambia la marca (ícono, tienda, favicon). Los 4 plumajes de adentro no se tocan.
- Pantalla de carga: fondo #2A2440, el mismo color con que parte la entrada de títeres (sin salto de color), y al centro el ícono: disco liquen con el chucao.
- Color de las notificaciones: naranjo del pecho, más oscuro (#B4561F), que se lee en el panel claro y en el oscuro.
- Antes y después: `docs/capturas/marca_color_17dic.png`.

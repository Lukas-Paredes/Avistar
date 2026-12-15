# App de aves chilenas: contexto del proyecto

Documento de entrada para cualquier sesión (Claude o Claude Code). Léelo antes de trabajar.

Nombre de trabajo: **Avistar** (provisorio; el nombre final lo elige Lucas después de revisar que esté libre en Google Play y como dominio).

## Qué es

Un juego para salir a terreno a ver aves chilenas reales y llenar tu álbum. Abres el mapa, eliges un parque, humedal, campo o sector, y la app te dice qué aves es probable ver ahí **este mes**. Cuando ves una, la anotas (con foto tuya si quieres) y entra a tu colección. Las raras valen más; completar un parque da una insignia.

- Para familias en vacaciones, turistas en parques nacionales, profesores y curiosos que no son expertos. No compite con eBird ni Merlin: es la puerta de entrada amable, en español chileno.
- Android primero (Expo, como Dios Contigo). iPhone después.
- Sin servidor y sin cuentas al lanzar: los datos de lugares y aves van dentro de la app; lo que anota cada persona queda en su teléfono.
- Estilo propio. **Nada de Pokémon**: ni nombres, ni pelotas, ni "atrapar", ni monstruos, ni su forma de dibujar. Aves reales con su nombre real; verbos "avistar" y "anotar".
- Fecha objetivo: **fines de enero o febrero 2027** (vacaciones de verano en Chile), a más tardar marzo. Se cruza con el lanzamiento de Dios Contigo (10 feb): ojo con el cupo compartido.

## Por qué ahora

- La idea existe fuera (Birdex en Reino Unido, febrero 2026) pero no en Chile ni en español.
- Chile tiene unas 500 especies de aves, 12 endémicas. El aviturismo mueve unos US$62,6 millones al año en Chile (Audubon, 2022).
- Estudio completo: https://claude.ai/artifact/3FJfdGNz7BoXn8qQKyXyXH

## Cómo gana plata (en este orden)

1. **Patrocinios en el mapa** (lo más prometedor): lodges, hoteles, guías de aves y tour operadores aparecen en el parque donde trabajan. Desde ~US$20 al mes cada uno. Requiere vender: lo hace Lucas.
2. **Clientes institucionales:** municipios, parques privados, colegios, oficinas de turismo pagan una ruta o desafío propio.
3. **Premium** chico (~US$1 a 2 al mes o ~US$10 a 15 al año): mapas sin internet, estadísticas, desafíos extra. Lo básico siempre gratis.
4. Fondos públicos de turismo o innovación para partir.
5. Sin publicidad en pantalla.

Cuenta de referencia (supuestos): 20.000 descargas al año, 2% paga US$15 + 10 lodges a US$20/mes ≈ US$8.000 al año. Crece si suma países o contratos institucionales.

**Prueba barata antes de cobrar:** preguntar a 5 a 10 lodges o guías si pagarían por aparecer. Si 3 dicen que sí, se arma la parte de patrocinios.

**Regla de parada (propuesta):** si en junio 2027 no hay 1.000 descargas al mes ni un patrocinador pagando, se deja en piloto automático y no se invierte más.

## Primera versión (lo mínimo para lanzar)

- Todos los parques, reservas y monumentos del SNASPE en el mapa, con su lista de aves por mes.
- Álbum con todas las especies de Chile, pero con foto y ficha revisada para las ~150 más fáciles de ver. Las demás muestran silueta y "ficha en camino".
- Anotar avistamiento con GPS y foto opcional.
- Insignias por parque, rachas de salidas y temporadas (verano: llegan las migratorias).
- Accesible (letra grande, buen contraste, lector de pantalla), como Dios Contigo.

## Cómo puede crecer

1. Argentina y Perú (Patagonia y Andes), luego Colombia y Ecuador.
2. Más fauna: mamíferos, plantas, insectos.
3. Enviar lo anotado a eBird o iNaturalist (ciencia ciudadana, alianzas con ONG y universidades).
4. Juntarla con la idea de turismo religioso (Chiloé, La Tirana): las dos son "mapa de lugares de Chile + colección + turismo".

## Decisiones tomadas

1. Se hace (Lucas, 15 dic 2026), en un proyecto y repositorio aparte de Dios Contigo.
2. No se usa la API de eBird (prohíbe uso comercial sin permiso). La distribución sale de GBIF, solo de bases CC0 o CC BY.
3. No hay reconocimiento de aves por IA en la primera versión: Merlin lo hace gratis; la app puede enviar a Merlin y la persona vuelve a anotar.
4. Nunca se muestra la ubicación exacta de nidos ni de especies amenazadas.
5. Lo que anota cada persona (incluida su ubicación) no sale del teléfono sin permiso.

## Pendientes de Lucas

- Crear el proyecto y el repositorio (ver PASOS.md).
- Elegir nombre final.
- Conversar con 5 a 10 lodges o guías (prueba de patrocinio).
- La cuenta de Google Play puede ser la misma de Dios Contigo; la prueba cerrada de 12 testers por 14 días se exige por app, así que hay que juntarlos de nuevo.

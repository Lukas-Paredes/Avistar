# Cómo ordena Avistar lo que sugiere (17 dic 2026)

Lucas: "busca popularidad, algoritmos, qué mostrarías". Todo se calcula en el teléfono, sin servidor, sin cuentas y sin rastrear a nadie.

## Qué hacen otras apps
- **Merlin (Cornell):** "aves probables" = porcentaje de listas completas de eBird que traen esa ave en ese lugar y fecha. Lo raro se marca aparte. Donde hay pocas listas, no adivina. ([fuente](https://www.allaboutbirds.org/explore-most-likely-birds-with-merlin/), [FAQ](https://support.ebird.org/en/support/solutions/articles/48000961587-merlin-bird-id-faqs))
- **Apps de senderos (tipo AllTrails/Komoot):** mezclan cercanía con popularidad (cuánta gente va) y con lo que ya hiciste.

## Lo que hace Avistar
| Dónde | Regla |
| --- | --- |
| "Casi seguro las ves" (parque) | Muy probable este mes **y** sale en 25 % o más de las listas completas de ese parque (`aves_seguras_ids`, `lugares_evidencia.json`), de la más segura a la menos. Igual que Merlin. Si el parque tiene pocas listas, basta con "muy probable". |
| "Con suerte" (parque) | Las de "a veces" este mes y las muy probables que no llegan al 25 %. |
| Postales de Explorar (con ubicación) | Los 5 lugares más cercanos de cualquier tipo (parques, humedales y zonas) y los 3 parques con mejor puntaje, a menos de 300 km. Todo ordenado por km. Puntaje: 45 % cercanía, 30 % aves muy probables este mes que te faltan, 15 % qué tan visitado es por pajareros (visitas con listas, escala log), 10 % si tiene foto. Los lugares "dudosos" pierden puntos. Cambió el 27 dic: en Calbuco solo salían parques a 40 km y Caicaén, al lado, quedaba al final. |
| Ficha del ave: "Muy probable en…", "Más cerca de ti", "Dónde encontrarla" | Primero lo de tu zona (con ubicación: menos de 300 km, por distancia; sin ubicación: tu región o el sur). El resto de Chile solo en "Ver los N lugares de Chile", con las islas oceánicas (Juan Fernández, Rapa Nui) al final. |
| Cerca de ti | Hasta 300 km, del más cercano al más lejano. Aves: solo las que tienen un lugar a menos de 300 km. |

Código: `soloCerca`, `esIsla`, `puntajeSalida` y `paraSalirCerca` en `app/src/datos/explorar.ts`; `casiSeguras` y `conSuerte` en `app/src/componentes/Papel.tsx`.

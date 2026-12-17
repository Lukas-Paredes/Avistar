# Auditoría de cantos, 17 de diciembre de 2026

Lucas encontró que el canto del ñuco en la app era otra cosa (una alarma grabada en Noruega) y perdió la confianza en los cantos. Se auditaron los 187 cantos uno por uno con una regla estricta. Resultado: **120 se quedan, 24 se cambian por una grabación mejor, 43 salen** (esas aves quedan sin canto). 29 aves ya estaban sin canto y siguen así. Total con canto: 144 de 450.

**Actualización, misma tarde:** tras la segunda pasada (comparar con grabaciones chilenas, abajo) salen 23 más: quedan **121 aves con canto**.

## La regla (un canto se queda solo si cumple todo)

1. Grabación con identificación confiable: xeno-canto calidad A o B, o iNaturalist grado de investigación (solo si no hay nada en xeno-canto). Licencia CC0, CC BY o CC BY-SA.
2. Sonido típico: canto o llamado. Nada de alarma, pichones, juvenil, llamado de vuelo, alas, imitación ni grabaciones con playback.
3. De la población de acá: primero Chile, después Argentina, después el resto de Sudamérica, y solo al final otros continentes.
4. BirdNET oye esa especie **en primer lugar** y con confianza de 0,7 o más.

Ante cualquier duda, el ave queda sin canto. Lo hace `python3 herramientas/auditar_cantos.py` (necesita BirdNET; el detalle de cada grabación revisada queda en `datos/revision/cantos_auditoria.json`).

## Cruces (archivo de otra ave)

No se encontró ningún id cambiado entre especies: cada archivo apunta a la grabación de su propia especie en xeno-canto o iNaturalist. Lo que sí había eran grabaciones donde BirdNET oye con más fuerza a OTRA ave (otra especie cantando al lado, o grabación mal identificada por quien la subió). Esas salen; están marcadas abajo con "BirdNET oye otra".

## Salen (43): el ave queda sin canto

- **Vari ceniciento** (Circus cinereus): BirdNET oye otra: Circus hudsonius (0.47) y a la especie solo 0.00; ninguna otra grabación con licencia pasó la regla.
- **Águila** (Geranoaetus melanoleucus): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Cisne coscoroba** (Coscoroba coscoroba): BirdNET oye otra: Phleocryptes melanops (1.00) y a la especie solo 0.99; ninguna otra grabación con licencia pasó la regla.
- **Pato real** (Mareca sibilatrix): BirdNET no la reconoce con confianza (0.47); ninguna otra grabación con licencia pasó la regla.
- **Garza grande** (Ardea alba): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Garza bueyera** (Bubulcus ibis): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Huairavo de corona amarilla** (Nyctanassa violacea): BirdNET no la reconoce con confianza (0.47); ninguna otra grabación con licencia pasó la regla.
- **Gallina ciega común** (Systellura longirostris): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Jote de cabeza negra** (Coragyps atratus): BirdNET oye otra: Strix chacoensis (0.81) y a la especie solo 0.54; ninguna otra grabación con licencia pasó la regla.
- **Chorlo ártico** (Pluvialis squatarola): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Halcón perdiguero** (Falco femoralis): BirdNET oye otra: Tapera naevia (0.95) y a la especie solo 0.71; ninguna otra grabación con licencia pasó la regla.
- **Halcón peregrino** (Falco peregrinus): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Tiuque** (Milvago chimango): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Minero cordillerano** (Geositta rufipennis): BirdNET oye otra: Acanthis flammea (0.78) y a la especie solo 0.69; ninguna otra grabación con licencia pasó la regla.
- **Bandurrilla de la puna** (Upucerthia validirostris): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Trile** (Agelasticus thilius): BirdNET no la reconoce con confianza (0.28); ninguna otra grabación con licencia pasó la regla.
- **Gaviotín de pico negro** (Gelochelidon nilotica): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Gaviota dominicana** (Larus dominicanus): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Gaviota de Franklin** (Leucophaeus pipixcan): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Gaviotín ártico** (Sterna paradisaea): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Tenca de alas blancas** (Mimus triurus): BirdNET no la reconoce con confianza (0.50); ninguna otra grabación con licencia pasó la regla.
- **Pitío del norte** (Colaptes rupicola): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Fardela de Cook** (Pterodroma cookii): BirdNET no la reconoce con confianza (0.45); ninguna otra grabación con licencia pasó la regla.
- **Fardela atlántica** (Puffinus puffinus): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Cotorra** (Myiopsitta monachus): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Burrito negruzco** (Porzana spiloptera): BirdNET oye otra: Himantopus mexicanus (0.88) y a la especie solo 0.62; ninguna otra grabación con licencia pasó la regla.
- **Hued-hued castaño** (Pteroptochos castaneus): BirdNET no la reconoce con confianza (0.69); ninguna otra grabación con licencia pasó la regla.
- **Playero de lomo blanco** (Calidris fuscicollis): BirdNET oye otra: Pluvialis squatarola (0.99) y a la especie solo 0.94; ninguna otra grabación con licencia pasó la regla.
- **Playero pectoral** (Calidris melanotos): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Becacina** (Gallinago magellanica): BirdNET oye otra: Gallinago paraguaiae (0.95) y a la especie solo 0.92; ninguna otra grabación con licencia pasó la regla.
- **Zarapito moteado** (Limosa fedoa): BirdNET no la reconoce con confianza (0.36); ninguna otra grabación con licencia pasó la regla.
- **Pingüino emperador** (Aptenodytes forsteri): BirdNET oye otra: Streptopelia decaocto (0.12) y a la especie solo 0.00; ninguna otra grabación con licencia pasó la regla.
- **Pingüino rey** (Aptenodytes patagonicus): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Pingüino de Adelia** (Pygoscelis adeliae): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Salteador chico** (Stercorarius parasiticus): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Nuco** (Asio flammeus): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Cometocino patagónico** (Phrygilus patagonicus): BirdNET oye otra: Passerella iliaca (0.72) y a la especie solo 0.57; ninguna otra grabación con licencia pasó la regla.
- **Yal común** (Rhopospina fruticeti): BirdNET no la reconoce con confianza (0.62); ninguna otra grabación con licencia pasó la regla.
- **Chirihue común** (Sicalis luteola): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.
- **Cuervo de pantano** (Plegadis chihi): BirdNET no la reconoce con confianza (0.43); ninguna otra grabación con licencia pasó la regla.
- **Chercán de las vegas** (Cistothorus platensis): BirdNET no la reconoce con confianza (0.38); ninguna otra grabación con licencia pasó la regla.
- **Run-run** (Hymenops perspicillatus): BirdNET oye otra: Serpophaga nigricans (0.12) y a la especie solo 0.00; ninguna otra grabación con licencia pasó la regla.
- **Pájaro amarillo** (Pseudocolopteryx citreola): grabación sin calidad A/B, tipo no típico (alarma, pichón, vuelo…) o con playback; ninguna otra grabación con licencia pasó la regla.

## Cambian (24): ahora con una grabación mejor

- **Pato silbón de ala blanca** (Dendrocygna autumnalis): antes United States → ahora Venezuela, call, BirdNET 1.00.
- **Huairavo común** (Nycticorax nycticorax): antes France → ahora Czech Republic, call, BirdNET 0.97.
- **Paloma manchada** (Patagioenas maculosa): antes AR → ahora AR, observación grado de investigación, BirdNET 0.94.
- **Cortarramas** (Phytotoma rutila): antes AR → ahora AR, observación grado de investigación, BirdNET 0.90.
- **Jilguero austral** (Spinus barbatus): antes CL → ahora CL, observación grado de investigación, BirdNET 0.90.
- **Zanate mexicano** (Quiscalus mexicanus): antes Panama → ahora Ecuador, call, song, calls, BirdNET 0.95.
- **Gaviotín de Sandwich** (Thalasseus sandvicensis): antes France → ahora France, call, BirdNET 0.99.
- **Aguila pescadora** (Pandion haliaetus): antes Switzerland → ahora Canada, call, BirdNET 0.99.
- **Chincol** (Zonotrichia capensis): antes Chile → ahora Argentina, song, BirdNET 0.97.
- **Carpintero negro** (Campephilus magellanicus): antes CL → ahora CL, observación grado de investigación, BirdNET 0.84.
- **Tagüita del norte** (Gallinula chloropus): antes Netherlands → ahora France, song, BirdNET 0.99.
- **Playero occidental** (Calidris mauri): antes MX → ahora MX, observación grado de investigación, BirdNET 0.79.
- **Zarapito común** (Numenius phaeopus): antes Norway → ahora Norway, song, BirdNET 0.72.
- **Pollito de mar boreal** (Phalaropus lobatus): antes Norway → ahora Norway, call, BirdNET 0.97.
- **Papúa** (Pygoscelis papua): antes Antarctica → ahora Antarctica, call, BirdNET 1.00.
- **Concón** (Strix rufipes): antes CL → ahora CL, observación grado de investigación, BirdNET 1.00.
- **Corbatita del norte** (Sporophila telasco): antes Ecuador → ahora Ecuador, song, BirdNET 1.00.
- **Negrillo** (Volatinia jacarina): antes Mexico → ahora Ecuador, call, song, BirdNET 0.87.
- **Perdiz andina** (Nothoprocta pentlandii): antes Ecuador → ahora Argentina, song, BirdNET 0.95.
- **Picaflor azul** (Colibri coruscans): antes Colombia → ahora Colombia, call, BirdNET 0.94.
- **Zorzal negro** (Turdus chiguanco): antes Ecuador → ahora Argentina, song, BirdNET 0.96.
- **Fío-fío** (Elaenia albiceps): antes Chile → ahora Chile, call, BirdNET 0.94.
- **Benteveo** (Pitangus sulphuratus): antes Panama → ahora Ecuador, call, BirdNET 0.82.
- **Saca-tu-real** (Pyrocephalus rubinus): antes PE → ahora AR, observación grado de investigación, BirdNET 0.76.

## Se quedan (120)

- Bailarín (Elanus leucurus): US, BirdNET 0.84.
- Peuco (Parabuteo unicinctus): Argentina, BirdNET 1.00.
- Martín pescador (Megaceryle torquata): Ecuador, BirdNET 1.00.
- Pato jergón chico (Anas flavirostris): AR, BirdNET 0.88.
- Pato silbón colorado (Dendrocygna bicolor): AR, BirdNET 1.00.
- Pato silbón pampa (Dendrocygna viduata): SN, BirdNET 0.96.
- Pato de alas azules (Spatula discors): United States, BirdNET 1.00.
- Vencejo de chimenea (Chaetura pelagica): United States, BirdNET 0.99.
- Vencejo de collar (Streptoprocne zonaris): Ecuador, BirdNET 0.99.
- Garcita azulada (Butorides striata): AR, BirdNET 0.93.
- Garza chica (Egretta thula): US, BirdNET 0.85.
- Chorlo semipalmado (Charadrius semipalmatus): Canada, BirdNET 1.00.
- Chorlo gritón (Charadrius vociferus): United States, BirdNET 1.00.
- Chorlo dorado (Pluvialis dominica): Canada, BirdNET 0.99.
- Queltehue común (Vanellus chilensis): CL, BirdNET 0.90.
- Paloma doméstica (Columba livia): France, BirdNET 1.00.
- Tortolita quiguagua (Columbina cruziana): PE, BirdNET 0.72.
- Tortolita cuyana (Columbina picui): AR, BirdNET 0.74.
- Paloma picazuró (Patagioenas picazuro): Argentina, BirdNET 0.99.
- Tórtola (Zenaida auriculata): Ecuador, BirdNET 0.95.
- Rara (Phytotoma rara): CL, BirdNET 1.00.
- Matacaballos (Crotophaga sulcirostris): Ecuador, BirdNET 1.00.
- Pirincho (Guira guira): AR, BirdNET 1.00.
- Albatros de ceja negra (Thalassarche melanophris): France, BirdNET 0.77.
- Cernícalo (Falco sparverius): United States, BirdNET 1.00.
- Jilguero peruano (Spinus magellanicus): Ecuador, BirdNET 0.91.
- Rayadito (Aphrastura spinicauda): CL, BirdNET 0.72.
- Canastero chico (Asthenes modesta): AR, BirdNET 0.92.
- Canastero de cola larga (Asthenes pyrrholeuca): CL, BirdNET 0.89.
- Churrete patagónico (Cinclodes patagonicus): AR, BirdNET 0.97.
- Tijeral común (Leptasthenura aegithaloides): AR, BirdNET 0.99.
- Trabajador (Phleocryptes melanops): CL, BirdNET 0.89.
- Comesebo grande (Pygarrhichas albogularis): AR, BirdNET 1.00.
- Colilarga (Sylviorthorhynchus desmursii): AR, BirdNET 0.93.
- Bandurrilla común (Upucerthia dumetaria): AR, BirdNET 0.96.
- Bandurrilla de los bosques (Upucerthia saturatior): AR, BirdNET 0.99.
- Pilpilén (Haematopus palliatus): US, BirdNET 0.99.
- Golondrina bermeja (Hirundo rustica): United States, BirdNET 1.00.
- Golondrina de dorso negro (Notiochelidon cyanoleuca): BR, BirdNET 0.89.
- Golondrina grande (Petrochelidon pyrrhonota): United States, BirdNET 1.00.
- Golondrina parda (Progne tapera): AR, BirdNET 0.89.
- Golondrina barranquera (Riparia riparia): Switzerland, BirdNET 0.99.
- Tordo (Curaeus curaeus): CL, BirdNET 1.00.
- Mirlo común (Molothrus bonariensis): Argentina, BirdNET 0.98.
- Mirlo de pico corto (Molothrus rufoaxillaris): Argentina, BirdNET 0.89.
- Loica común (Sturnella loyca): AR, BirdNET 0.87.
- Gaviotín de San Félix (Anous stolidus): PF, BirdNET 0.89.
- Gaviotín negro (Chlidonias niger): United States, BirdNET 1.00.
- Gaviota de capucho gris (Chroicocephalus cirrocephalus): AR, BirdNET 0.82.
- Gaviota andina (Chroicocephalus serranus): Ecuador, BirdNET 0.97.
- Gaviota peruana (Larus belcheri): PE, BirdNET 0.70.
- Gaviota reidora (Leucophaeus atricilla): US, BirdNET 0.99.
- Gaviotín apizarrado (Onychoprion fuscatus): US, BirdNET 0.92.
- Rayador (Rynchops niger): US, BirdNET 0.91.
- Gaviotín boreal (Sterna hirundo): Canada, BirdNET 0.97.
- Gaviotín chico boreal (Sternula antillarum): US, BirdNET 0.85.
- Gaviotín elegante (Thalasseus elegans): US, BirdNET 0.84.
- Tenca chilena (Mimus thenca): CL, BirdNET 0.98.
- Bailarín chico común (Anthus correndera): AR, BirdNET 0.99.
- Codorniz (Callipepla californica): United States, BirdNET 1.00.
- Gorrión (Passer domesticus): France, BirdNET 0.93.
- Ave del trópico de cola roja (Phaethon rubricauda): US, BirdNET 0.99.
- Yeco (Phalacrocorax brasilianus): US, BirdNET 0.93.
- Faisán de collar (Phasianus colchicus): United States, BirdNET 0.98.
- Pitío austral (Colaptes pitius): CL, BirdNET 1.00.
- Carpinterito (Veniliornis lignarius): CL, BirdNET 0.91.
- Picurio (Podilymbus podiceps): Argentina, BirdNET 0.99.
- Tricahue (Cyanoliseus patagonus): CL, BirdNET 0.99.
- Cachaña (Enicognathus ferrugineus): AR, BirdNET 1.00.
- Choroy (Enicognathus leptorhynchus): CL, BirdNET 0.85.
- Pidencito (Laterallus jamaicensis): US, BirdNET 1.00.
- Pidén común (Pardirallus sanguinolentus): AR, BirdNET 1.00.
- Churrín de la Mocha (Eugralla paradoxa): CL, BirdNET 1.00.
- Hued hued (Pteroptochos tarnii): CL, BirdNET 1.00.
- Tapaculo (Scelorchilus albicollis): CL, BirdNET 0.99.
- Chucao (Scelorchilus rubecula): Chile, BirdNET 1.00.
- Churrín del norte (Scytalopus fuscus): CL, BirdNET 1.00.
- Churrín del sur (Scytalopus magellanicus): Chile, BirdNET 1.00.
- Playero manchado (Actitis macularius): Canada, BirdNET 1.00.
- Playero vuelvepiedras (Arenaria interpres): France, BirdNET 0.99.
- Batitú (Bartramia longicauda): United States, BirdNET 1.00.
- Playero blanco (Calidris alba): France, BirdNET 0.98.
- Playero de Baird (Calidris bairdii): Canada, BirdNET 0.89.
- Playero enano (Calidris minutilla): CA, BirdNET 0.99.
- Playero semipalmado (Calidris pusilla): CA, BirdNET 0.92.
- Becacina chica (Limnodromus griseus): US, BirdNET 0.92.
- Pitotoy chico (Tringa flavipes): Canada, BirdNET 0.98.
- Playero gris (Tringa incana): US, BirdNET 1.00.
- Pitotoy grande (Tringa melanoleuca): Canada, BirdNET 1.00.
- Playero grande (Tringa semipalmata): Canada, BirdNET 1.00.
- Pitotoy solitario (Tringa solitaria): Canada, BirdNET 0.82.
- Pingüino azul (Eudyptula minor): NZ, BirdNET 0.96.
- Pingüino de barbijo (Pygoscelis antarcticus): Antarctica, BirdNET 0.99.
- Salteador de cola larga (Stercorarius longicaudus): Norway, BirdNET 0.99.
- Pequén (Athene cunicularia): Argentina, BirdNET 0.99.
- Chuncho austral (Glaucidium nana): Argentina, BirdNET 0.80.
- Chuncho del norte (Glaucidium peruanum): Ecuador, BirdNET 1.00.
- Piquero de patas rojas (Sula sula): US, BirdNET 0.98.
- Comesebo chico (Conirostrum cinereum): Ecuador, BirdNET 0.99.
- Diuca común (Diuca diuca): CL, BirdNET 0.94.
- Plebeyo (Geospizopsis plebejus): Ecuador, BirdNET 0.88.
- Platero (Porphyrospiza alaudina): Ecuador, BirdNET 1.00.
- Naranjero (Rauenia bonariensis): Argentina, BirdNET 0.98.
- Pepitero (Saltator aurantiirostris): AR, BirdNET 0.93.
- Chirihue verdoso (Sicalis olivascens): BO, BirdNET 0.82.
- Bandurria (Theristicus melanopis): CL, BirdNET 1.00.
- Picaflor chico (Sephanoides sephaniodes): CL, BirdNET 0.94.
- Chercán común (Troglodytes musculus): CL, BirdNET 0.74.
- Zorzal chalchalero (Turdus amaurochalinus): Argentina, BirdNET 1.00.
- Zorzal patagónico (Turdus falcklandii): Chile, BirdNET 0.89.
- Cachudito común (Anairetes parulus): Ecuador, BirdNET 1.00.
- Birro (Hirundinea ferruginea): Ecuador, BirdNET 0.99.
- Pintaguá (Megarynchus pitangua): Ecuador, BirdNET 0.98.
- Dormilona chica (Muscisaxicola maculirostris): AR, BirdNET 0.99.
- Cazamoscas pico chato (Myiophobus fasciatus): Ecuador, BirdNET 1.00.
- Siete colores (Tachuris rubrigastra): AR, BirdNET 0.90.
- Suirirí real (Tyrannus melancholicus): Ecuador, BirdNET 0.96.
- Cazamoscas tijereta (Tyrannus savana): Argentina, BirdNET 1.00.
- Suirirí boreal (Tyrannus tyrannus): United States, BirdNET 1.00.
- Lechuza (Tyto furcata): Colombia, BirdNET 1.00.

## Qué sigue

- Lucas escucha los 144 que quedaron en la página [Revisar cantos de Avistar](https://claude.ai/artifact/EddmRw5MHwk3aQJEapeGE7) (✓ suena bien / ✗ no es). Los ✗ se sacan de la app.
- Para las 43 + 29 aves sin canto: pedir permiso a grabadores chilenos (docs/GRABADORES.md) o grabar en terreno.

## Segunda pasada (misma tarde): ¿se parece al canto chileno?

Lucas escuchó la página y dijo que varios seguían sin pasar. Para cada uno de los 144 se bajaron hasta 8 grabaciones de la misma ave hechas en Chile (y Argentina si faltaban), de xeno-canto e iNaturalist vía GBIF, de cualquier licencia porque SOLO sirven para comparar y no se publican (722 grabaciones). Con BirdNET se sacó la "huella" (los 1024 números de la capa anterior a la clasificación) de cada tramo de 3 s donde se oye a la especie, y se comparó el canto de la app con las chilenas por similitud coseno. La vara es cuánto se parecen las chilenas entre sí. YouTube y Macaulay no se usaron (bloqueados en la red y prohibidos como fuente).

Resultado: **23 más salen** (5 no se parecen, 18 dudosos: con duda, sin canto). Quedan **121 aves con canto**. 44 no tienen grabación chilena con qué comparar (migratorias del norte, aves de mar, exóticas): se quedan porque pasaron la primera pasada y su canto no cambia con el país, pero quedan marcadas en la página. Lo hace `herramientas/comparar_cantos_chile.py` (referencias → comparar → aplicar); detalle en `datos/revision/cantos_comparacion_chile.json`.

### Salen en la segunda pasada (23)

- **Martín pescador** (Megaceryle torquata): un poco menos parecido que las chilenas entre sí (0.66 vs 0.67).
- **Pato silbón pampa** (Dendrocygna viduata): un poco menos parecido que las chilenas entre sí (0.59 vs 0.64).
- **Garcita azulada** (Butorides striata): un poco menos parecido que las chilenas entre sí (0.62 vs 0.65).
- **Tortolita quiguagua** (Columbina cruziana): un poco menos parecido que las chilenas entre sí (0.68 vs 0.71).
- **Jilguero austral** (Spinus barbatus): BirdNET no oye a la especie en ninguna de las 8 grabaciones chilenas: no sirve para comprobarla.
- **Rayadito** (Aphrastura spinicauda): no se parece al canto chileno (0.47 vs 0.67).
- **Bandurrilla común** (Upucerthia dumetaria): un poco menos parecido que las chilenas entre sí (0.75 vs 0.78).
- **Golondrina de dorso negro** (Notiochelidon cyanoleuca): un poco menos parecido que las chilenas entre sí (0.53 vs 0.55).
- **Gaviota andina** (Chroicocephalus serranus): un poco menos parecido que las chilenas entre sí (0.67 vs 0.68).
- **Rayador** (Rynchops niger): un poco menos parecido que las chilenas entre sí (0.72 vs 0.74).
- **Yeco** (Phalacrocorax brasilianus): no se parece al canto chileno (0.66 vs 0.72).
- **Choroy** (Enicognathus leptorhynchus): no se parece al canto chileno (0.65 vs 0.72).
- **Tagüita del norte** (Gallinula chloropus): un poco menos parecido que las chilenas entre sí (0.55 vs 0.58).
- **Batitú** (Bartramia longicauda): un poco menos parecido que las chilenas entre sí (0.62 vs 0.64).
- **Playero de Baird** (Calidris bairdii): un poco menos parecido que las chilenas entre sí (0.67 vs 0.67).
- **Platero** (Porphyrospiza alaudina): un poco menos parecido que las chilenas entre sí (0.74 vs 0.76).
- **Chirihue verdoso** (Sicalis olivascens): no se parece al canto chileno (0.64 vs 0.74).
- **Cachudito común** (Anairetes parulus): un poco menos parecido que las chilenas entre sí (0.64 vs 0.65).
- **Birro** (Hirundinea ferruginea): un poco menos parecido que las chilenas entre sí (0.59 vs 0.64).
- **Pintaguá** (Megarynchus pitangua): un poco menos parecido que las chilenas entre sí (0.63 vs 0.63).
- **Benteveo** (Pitangus sulphuratus): no se parece al canto chileno (0.69 vs 0.75).
- **Saca-tu-real** (Pyrocephalus rubinus): un poco menos parecido que las chilenas entre sí (0.59 vs 0.60).
- **Siete colores** (Tachuris rubrigastra): un poco menos parecido que las chilenas entre sí (0.72 vs 0.75).

### Sin grabación chilena para comparar (44, se quedan con aviso)

Bailarín, Pato de alas azules, Vencejo de chimenea, Chorlo semipalmado, Chorlo gritón, Chorlo dorado, Matacaballos, Albatros de ceja negra, Jilguero peruano, Colilarga, Golondrina barranquera, Zanate mexicano, Gaviotín de San Félix, Gaviotín negro, Gaviota peruana, Gaviota reidora, Gaviotín apizarrado, Gaviotín boreal, Gaviotín chico boreal, Gaviotín de Sandwich, Aguila pescadora, Ave del trópico de cola roja, Faisán de collar, Playero manchado, Playero vuelvepiedras, Playero blanco, Playero occidental, Playero enano, Playero semipalmado, Becacina chica, Zarapito común, Pollito de mar boreal, Playero gris, Playero grande, Pingüino azul, Pingüino de barbijo, Salteador de cola larga, Piquero de patas rojas, Comesebo chico, Plebeyo, Naranjero, Corbatita del norte, Cazamoscas pico chato, Suirirí boreal.

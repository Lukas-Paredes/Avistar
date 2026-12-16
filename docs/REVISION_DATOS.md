# Revisión de datos (diciembre 2026)

Revisión tipo "panel de expertos" de lo que estaba en `main`: lista de aves, cantos y textos de Wikipedia. La hizo Claude con un revisor ornitólogo (IA) para los textos de las 82 aves sensibles, cruzando con fuentes citadas. **No se inventó nada**: lo que se corrigió tiene fuente; lo que no, queda abajo como dudoso.

## Lo que se corrigió

| Qué | Antes | Ahora | Fuente |
| --- | --- | --- | --- |
| Nombres que no eran chilenos | 283 aves con nombres de otros países ("Remolinera", "Halconcito colorado", "Búho americano", "Mochuelo patagón", "Zenaida torcaza") | Nombre usado en Chile (churrete, cernícalo, tucúquere, chuncho austral, tórtola). El nombre anterior queda en `otros_nombres` | Nómina MMA y "Anexo:Aves de Chile" de Wikipedia (rev. 176552430) |
| Subespecies tomadas como especie | El aguilucho común figuraba como "Aguilucho de Más Afuera", endémico y en peligro crítico; el churrete chico como endémico y vulnerable | Aguilucho común y churrete chico, no endémicos, sin la categoría de la subespecie. Siguen **sensibles** (por la forma amenazada de Juan Fernández) y `faltantes` lo explica | Nómina MMA (la fila es de *G. p. exsul* y *C. o. baeckstroemii*) |
| Bandurria | La categoría podía salir de la bandurria de la puna (EN) o de la bandurria (LC) según el orden de la planilla | Se usa la fila de la especie aceptada (LC); la de la puna queda anotada y el ave queda sensible | Nómina MMA |
| Endémicas sin dato | Canastero chileno y chiricoca sin nombre ni endemismo | Con nombre y endémicas | Anexo de Wikipedia (E) |
| Canto equivocado | El comesebo grande tenía un sonido de iNaturalist que también está asociado a una observación de picaflor chico (no se sabe qué ave suena) | Se descartan los sonidos compartidos entre especies; el comesebo tiene otro sonido CC BY | iNaturalist vía GBIF |
| Nidos en los textos | 32 aves sensibles con frases que nombran islotes, colonias o quebradas donde anidan (p. ej. colonias del pingüino de Humboldt, islas de la fardela blanca, colonia del pingüino rey en Bahía Inútil) | 66 oraciones quitadas; el texto queda marcado `modificado: true` | Regla 3 de REGLAS_DE_DATOS_Y_FOTOS.md. Lista en `datos/revision/textos_quitar.json` |
| Errores claros en textos | p. ej. fardela de Cook "también llamada fardela blanca de Más a Tierra" (es otra especie), picaflor de Arica "muy frecuente en el siglo XXI", caranca "no catalogada" (hoy es VU) | Oraciones quitadas | Revisor ornitólogo; mismo archivo |
| Aves raras | Nada distinguía un ave accidental de una común | Campo nuevo `registro_en_chile`: 47 accidentales, 6 introducidas, 3 hipotéticas, 1 extinta | Anexo de Wikipedia |

Cantos revisados: los 126 de xeno-canto son de la especie correcta, ninguno usa playback y todos tienen licencia sin NC.

## Lo dudoso (no se tocó; hay que decidir)

### 1. Aves repetidas: UNIDAS (decisión de Lucas, 15 dic 2026)
GBIF tenía dos nombres científicos para la misma ave de Chile. Se dejó una ficha por ave y los registros del otro nombre cuentan para ella (meses y presencia por parque). Lista en `herramientas/nombres_chile.py` (`UNIR`):

Gavilán bicolor → Peuquito · Búho americano → Tucúquere · Lechuza común (*T. alba*) → Lechuza (*T. furcata*) · Tero real → Perrito · Malvasía rojiza → Pato rana de pico ancho · Becasina común y Agachadiza común → Becacina común · Bandurria común → Bandurria · Chochín criollo → Chercán · Chorlitejo patinegro → Chorlo nevado · Doradito común → Pájaro amarillo · *Leucocarbo albiventer* → Cormorán imperial · Chorlo trinador (*N. hudsonicus*) → Zarapito común · Fiofío chileno → Fío-fío · *Upucerthia jelskii* → Bandurrilla de la puna.

La gallineta común (*Gallinula chloropus*) no se unió: es la única ficha de esa ave y pasa a llamarse tagüita del norte, como en Chile.

### 2. Aves que no son de Chile: SACADAS (decisión de Lucas, 15 dic 2026)
13 aves que no están en la lista de aves de Chile (escapes de jaula o registros dudosos) salieron de la app: pato de collar, chorlitejo tricollar, zenaida aliblanca, loica pechirroja, lavandera blanca, carpintero real verde, loro cabeza roja, cacatúa ninfa, pingüino de las Snares, págalo grande, mochuelo caburé, cardenilla crestada y picaflor cometa (`FUERA_DE_CHILE`).

Se **quedan** el albatros de las antípodas y el albatros real del norte: sí llegan al mar de Chile; el anexo de Wikipedia los cuenta dentro del albatros errante y el albatros real.

Resultado: 450 aves (antes 478).

### 3. Endemismo discutido
Tenca y hued-hued castaño: Wikidata dice endémicas, el anexo de Wikipedia no. Se dejaron como endémicas (casi toda su población está en Chile).

### 4. Cantos grabados fuera de Chile
206 de 258 cantos son de otros países (no había grabación chilena con licencia libre). Para la mayoría da lo mismo, pero en algunas aves el canto chileno suena distinto: chercán de las vegas (Ecuador), cachudito (Ecuador), zorzal negro (Ecuador), lechuza (Francia/Colombia), nuco (Ucrania), halcón peregrino (Italia). Se arregla con el permiso de grabadores chilenos (`docs/GRABADORES.md`, en pausa).

### 5. Errores posibles en textos (confianza media, no se quitaron)
Para revisar al escribir las fichas cortas (Tarea 6):

- `chloephaga-hybrida`: «En Chile se distribuye desde la Región de los Ríos» → Normalmente se cita desde Chiloé (Región de Los Lagos) al sur; el mismo texto dice 'desde Chiloé'.
- `chloephaga-rubidiceps`: «En verano se distribuye en la cordillera de los Andes, mientras que en invierno ocupa zona» → La población continental cría en la estepa de Magallanes/Tierra del Fuego e inverna en la provincia de Buenos Aires; no es un ave de cordillera.
- `chloephaga-rubidiceps`: «Hace un par de años se creó en Magallanes el Monumento Natural Canquén Colorado» → No pude confirmar la existencia de ese monumento natural; verificar antes de publicar.
- `chaetura-pelagica`: «Es nativo de Aruba, Bahamas, Belice, Bermuda, Brasil, Canadá, Islas Caimán, Chile» → En Chile es solo divagante muy raro (registros ocasionales en el norte); 'nativo' exagera.
- `burhinus-superciliaris`: «En Chile se ubica en el extremo norte en las provincias de Arica y Putre.» → Putre es una comuna, no provincia (sería 'Arica y Parinacota'); en Chile es ave de valles y costa baja de Arica.
- `vultur-gryphus`: «Posee una tasa de reproducción muy baja pues suelen poner uno o dos huevos.» → El cóndor pone normalmente un solo huevo (cada 2 años). No específico de Chile.
- `pluvialis-squatarola`: «El chorlito gris o chorlo ártico (Pluvialis squatarola)» → El nombre de la app 'Chorlito cabezón' no corresponde: en Chile P. squatarola es 'chorlo ártico' (y 'chorlo cabezón' es Burhinus superciliaris, que también está en la app). Corregir el nombre en la app.
- `diomedea-antipodensis`: «endémcia de las islas Antípodas» → La especie incluye la subespecie gibsoni, que cría en las islas Auckland; además typo 'endémcia'. No específico de Chile.
- `thalassarche-eremita`: «ha sido listada como en peligro crítico por la UICN» → Hoy la UICN la lista como Vulnerable (coincide con el dato de la app).
- `oceanodroma-hornbyi`: «Su biología reproductiva es aun un misterio.» → Desactualizado: desde ~2017-2019 se han descrito colonias en el desierto del norte de Chile. Sugerencia: suavizar.
- `pterodroma-alba`: «está categorizada como «En Peligro»» → El texto dice EN y la app tiene UICN VU; verificar (creo que la vigente es EN).
- `pterodroma-neglecta`: «Nidifican o son visitantes recurrentes en Australia, Chile (continental e insular)» → No nidifica en Chile continental; solo en islas oceánicas.
- `cyanoliseus-patagonus`: «Está incluido en el Apéndice I de CITES» → Cyanoliseus patagonus está en el Apéndice II de CITES, no en el I. No específico de Chile.
- `rallus-antarcticus`: «también denominado rascón pidén o pidencito» → En Chile 'pidencito' es el nombre de Laterallus jamaicensis; puede confundir.
- `tinamotis-ingoufi`: «Esta especie es nativa del sudeste de Sudamérica» → Es del extremo sur (Patagonia de Chile y Argentina), no del sudeste.
- `anairetes-fernandezianus`: «ha sido calificado como casi amenazado por la Unión Internacional» → No coincide con la categoría UICN que tiene la app (EN); verificar cuál es la vigente.
## Zona piloto (La Araucanía, Los Ríos, Los Lagos)
Las aves típicas de la zona están todas y con su nombre chileno: chucao, hued-hued, rayadito, cachaña, carpintero negro, churrín del sur, churrín de la Mocha, torcaza, concón, picaflor chico, zorzal, chincol, tiuque, comesebo grande, fío-fío, diucón, viudita, colilarga, rara, tordo, jilguero, cisne de cuello negro, coscoroba, huala, blanquillo, quetru no volador, caranca, becacina grande, pidén, pingüino de Humboldt y de Magallanes. La presencia por parque y mes la calcula el PR 12.

## Cómo se repite
```bash
python3 herramientas/nombres_chile.py descargar      # (opcional) baja otra vez el anexo
python3 herramientas/descargar_especies.py armar     # rearma especies.json con las correcciones
python3 herramientas/textos_wikipedia.py quitar      # quita las frases de datos/revision/textos_quitar.json
```

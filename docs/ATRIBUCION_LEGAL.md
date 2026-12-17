# ¿Hay que citar? Textos, fotos y cantos en Avistar

> **Aviso.** Esto es una revisión hecha con IA, mirando la ley chilena y las licencias. No es la opinión de un abogado de verdad ni lo reemplaza. Antes de publicar en Google Play conviene que un abogado de propiedad intelectual lo lea (es corto).

Revisado el 16 de diciembre de 2026, a partir de la pregunta de Lucas: *"si digo que el chucao es café, no estoy citando a nadie"*.

## La respuesta corta

1. **Lucas tiene razón en lo principal.** Un hecho no tiene dueño. "El chucao es café con el pecho rojizo y vive en el bosque del sur" se puede escribir con nuestras palabras **sin citar a nadie**.
2. **Lo que sí tiene dueño son las palabras de otro**: un párrafo copiado o casi copiado de Wikipedia, una foto o una grabación. Eso hay que acreditarlo.
3. **El crédito no tiene que ir en medio de la ficha.** La ley y las licencias piden que esté "de forma razonable": un botón ⓘ en cada ficha más la pantalla de Créditos alcanza. Nada de "concepto + párrafo" en medio del texto.

## Tabla: qué hay que citar

| Qué | ¿Hay que citar? | Cómo, sin ensuciar la pantalla |
| --- | --- | --- |
| Hechos escritos con nuestras palabras (color, tamaño, dónde vive, cuándo se ve, qué come) | **No** | Nada en pantalla. Por dentro (en el repositorio) se guarda de dónde salió cada dato, para no inventar (regla 6 del proyecto). |
| Nombres de aves (común y científico), estado de conservación | No (son datos) | Una línea en Créditos: "Nombres: lista de aves de Chile; estado: MMA". |
| Párrafo de Wikipedia copiado o apenas cambiado | **Sí** (CC BY-SA 4.0) | En el ⓘ de la ficha: "Texto: Wikipedia, «Chucao» (modificado) · CC BY-SA 4.0" + enlace a los autores. **Ya está así en la app.** |
| Foto CC BY o CC BY-SA | **Sí** | En el ⓘ: autor + licencia + enlace a la foto. Y en Créditos. |
| Foto CC0 o dominio público | No es obligatorio | Igual se pone el autor en el ⓘ (es buena educación y no cuesta nada). |
| Canto CC BY o CC BY-SA (xeno-canto, iNaturalist) | **Sí** | En el ⓘ: grabador + número XC + licencia + enlace. |
| Imagen para compartir con foto CC BY / CC BY-SA | **Sí, dentro de la imagen** | Una línea chica al pie del marco: "Foto: Nombre Apellido · CC BY-SA 4.0". |
| Mapa (OpenStreetMap) | **Sí** | "© colaboradores de OpenStreetMap" visible en una esquina del mapa (lo exige su licencia). |
| Límites de parques (BCN) | Sí | Una línea en Créditos: "Fuente: Biblioteca del Congreso Nacional". |
| Registros de aves (GBIF) | Sí | Una línea en Créditos con el DOI de la descarga. |

## Las 4 preguntas, explicadas

### 1. ¿Un hecho escrito con nuestras palabras necesita cita?

**No.** La Ley 17.336 protege las "obras" (la forma en que alguien escribió, fotografió o grabó algo), no las ideas ni los datos. Chile además firmó el acuerdo ADPIC de la OMC y el Tratado de la OMPI sobre Derecho de Autor, que dicen lo mismo: se protege la expresión, no las ideas ni los hechos.

Que el chucao tenga el pecho rojizo es un hecho de la naturaleza. Nadie es dueño de eso. Si lo escribimos con nuestras palabras, el texto es **nuestro**, y no hay que citar ni ponerle licencia CC BY-SA.

Lo que sí sigue valiendo es la **regla interna** del proyecto de no inventar: cada dato tiene que salir de algún lado. Pero eso se cumple guardando la fuente **en el repositorio**, no mostrándola en la ficha. Es control de calidad, no una obligación legal.

### 2. Si "adaptamos" un párrafo de Wikipedia, ¿sigue siendo de Wikipedia?

Depende de **cuánto** se parece.

- **Sigue siendo obra derivada (CC BY-SA)** si se nota que es ese texto: se mantienen las mismas frases, el mismo orden, la misma estructura, cambiando algunas palabras o acortando. Eso es lo que hoy hace la app cuando quita frases (`modificado: true`). Ese texto sigue siendo CC BY-SA 4.0: se acredita y, si alguien lo pidiera, cualquiera podría reutilizarlo con la misma licencia.
- **Ya no es obra derivada** si sacamos los datos (color, tamaño, hábitat) y los escribimos de cero, con nuestra forma y nuestro orden, idealmente mirando varias fuentes. Ese texto es nuestro.

**Una prueba práctica para saber de qué lado estamos:** si alguien pone los dos textos lado a lado y se ve que uno salió del otro frase por frase, es derivado. Si solo coinciden los datos, es propio.

**Tranquilidad importante:** que un párrafo sea CC BY-SA **no contagia** al resto de la app. El código, el diseño, el chucao mascota, los otros textos y la marca siguen siendo de Lucas. La licencia CC BY-SA solo alcanza a ese párrafo (la licencia llama a esto "colección": poner cosas una al lado de otra no las convierte en una sola obra).

### 3. ¿Cómo cumplir con el crédito de forma mínima y legal?

Las licencias Creative Commons 4.0 (sección 3.a) dicen que el crédito se puede dar "de cualquier manera razonable según el medio", e incluso **con un enlace a una página que tenga la información**. Wikipedia pide lo mismo en sus condiciones de uso: un enlace al artículo o a la lista de autores, más la licencia.

Por eso basta con esto:

- **Botón ⓘ en cada ficha** (o "Créditos de esta ficha") que muestre: autor de la foto, autor del canto, texto de Wikipedia si se usa, cada uno con su licencia y enlace. La app ya tiene este bloque; solo hay que dejarlo escondido detrás del botón en vez de a la vista.
- **Pantalla de Créditos** general (ya existe en la app).
- **Decir si se modificó** algo (la licencia lo pide): "(modificado)" o "(recortada)". Ya se hace en textos.

Qué pide cada licencia, en simple:

| Licencia | Nombrar autor | Decir la licencia + enlace | Decir si se cambió | Lo cambiado queda con la misma licencia |
| --- | --- | --- | --- | --- |
| CC0 / dominio público | No | No | No | No |
| CC BY | Sí | Sí | Sí | No |
| CC BY-SA | Sí | Sí | Sí | **Sí** (solo eso que se cambió) |

Además, en Chile el autor tiene un **derecho moral** que no se puede renunciar (Ley 17.336, art. 14): que se le reconozca como autor y que no se deforme su obra. Esto refuerza que el crédito de fotos y cantos se tiene que dar, y que no se debe, por ejemplo, poner la foto de alguien con otro nombre.

### 4. ¿Y la imagen de compartir (con marco) que lleva una foto CC BY-SA?

La imagen sale de la app y viaja sola por WhatsApp o Instagram, donde no hay botón ⓘ. Por eso **el crédito tiene que ir dentro de la imagen**: una línea chica al pie del marco, por ejemplo *"Foto: Nombre Apellido · CC BY-SA 4.0"*.

- Si la foto va **entera, sin cambios**, dentro del marco: es una colección. Solo se acredita la foto. El marco y el diseño siguen siendo nuestros.
- Si la foto se **recorta o se le pone filtro**: eso es una obra derivada. La imagen compartida queda CC BY-SA (no la app, solo esa imagen). Se agrega "(recortada)" al crédito. No es problema: la gente igual la puede compartir.
- **Lo más simple:** cuando una persona comparte **su propia foto** de terreno, no hay crédito de terceros. Si se usa la foto de la app, se pone la línea de crédito.

## Recomendación

1. **Fichas: escribir pistas cortas con nuestras palabras** (3 a 5 líneas: cómo reconocerla, dónde vive, cuándo verla, un dato curioso). Sin cita en pantalla. La fuente de cada dato queda guardada en el repositorio. Esto es lo que ya dicen las reglas del proyecto (sección 3) y es lo que más ordena la ficha.
2. **El texto largo de Wikipedia puede quedarse** como "Leer más" o "Historia", con su crédito en el ⓘ. Es legal y gratis. Si algún día se quiere que todo sea propio, se reemplaza.
3. **Encargar textos propios** (a una persona o con ayuda de IA revisada por alguien que sepa de aves) es lo ideal a futuro: textos 100 % de Lucas, que además se pueden vender en una lámina o un libro sin pensar en licencias. Ojo: si se escriben con IA a partir de Wikipedia, hay que pedir que escriba **los datos con otras palabras**, no que resuma el párrafo frase por frase.
4. **Créditos de fotos, cantos y mapa: siempre**, pero escondidos en el ⓘ y en Créditos, y en una línea chica en la imagen de compartir. Más no hace falta.
5. **Nada cambia en lo prohibido:** sigue sin entrar nada NC, ND, sin licencia clara, de Macaulay, eBird directo, Google Imágenes ni libros.

## Base revisada

- Ley 17.336 de Propiedad Intelectual (Chile): art. 1 y 3 (qué se protege), art. 14 (derecho moral de paternidad e integridad), art. 71 B (citas breves indicando fuente, título y autor).
- Acuerdo ADPIC (OMC), art. 9.2, y Tratado de la OMPI sobre Derecho de Autor, art. 2: se protegen las expresiones, no las ideas ni los hechos.
- Licencias Creative Commons 4.0 (BY y BY-SA), secciones 1 (qué es "material adaptado"), 3.a (cómo dar crédito: de manera razonable, puede ser con un enlace) y 3.b (compartir igual, solo para lo adaptado). CC0 1.0 (sin condiciones).
- Condiciones de uso de la Fundación Wikimedia, sección "Licencias de contenido" (crédito con enlace al artículo o lista de autores).
- xeno-canto e iNaturalist: cada grabación o foto tiene su propia licencia elegida por su autor; se respeta la de cada una (el proyecto ya filtra las NC y ND).

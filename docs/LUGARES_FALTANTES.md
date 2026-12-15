# Lugares que faltan en la capa SNASPE de la BCN

La capa `Snaspe.zip` de la BCN es de ediciones entre 2014 y 2018 (la página no da la fecha exacta). Estas áreas se crearon o cambiaron de categoría después, así que **probablemente no están o están con su nombre o categoría antigua**. Revisado el 2026-12-15.

> Pendiente: confirmar cada una contra el archivo real cuando se pueda descargar `Snaspe.zip` (hoy el sitio de la BCN está bloqueado en la red de trabajo). Las que ya estén en la capa se tachan de esta lista.

## Creadas o recategorizadas (con norma publicada)

| Área | Región | Superficie aprox. | Norma | Fuente oficial |
| --- | --- | --- | --- | --- |
| Parque Nacional Pumalín Douglas Tompkins | Los Lagos | 402.392 ha | D.S. 28, Bienes Nacionales, 28-feb-2018; Diario Oficial 9-ago-2018 | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2018/08/09/42128/01/1443488.pdf) |
| Parque Nacional Melimoyu | Aysén | 105.499,78 ha | D.S. 5, Bienes Nacionales, 26-ene-2018; Diario Oficial 9-ago-2018 | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2018/08/09/42128/01/1443487.pdf) |
| Parque Nacional Kawésqar | Magallanes | 2.842.329,1 ha | D.S. 6, Bienes Nacionales, 26-ene-2018; Diario Oficial 30-ene-2019. Reemplaza a la Reserva Forestal Alacalufes | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2019/01/30/42267/01/1537812.pdf) |
| Reserva Nacional Kawésqar (marina) | Magallanes | 2.628.429,2 ha | Mismo D.S. 6 | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2019/01/30/42267/01/1537812.pdf) |
| Parque Nacional Nonguén | Biobío | ~3.000 ha | Decreto que recategoriza la Reserva Nacional Nonguén a parque nacional (2021) | [Ley Chile, BCN](https://www.bcn.cl/leychile/navegar?idNorma=1164296) |
| Parque Nacional Desierto Florido | Atacama | 57.108,4 ha | D.S. 12, Bienes Nacionales, 8-mar-2023; Diario Oficial 12-jun-2023 | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2023/06/12/43575/01/2328033.pdf) |
| Parque Nacional Glaciares de Santiago | Metropolitana | 75.114,63 ha | D.S. 25, Bienes Nacionales, 2-may-2023; Diario Oficial 16-ago-2023 | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2023/08/16/43628/01/2358264.pdf) |
| Reserva Nacional El Ajial (antes Santuario de la Naturaleza) | Metropolitana | ~2.134 ha | Res. Ex. 1.012, Medio Ambiente, 27-feb-2026; Diario Oficial 11-mar-2026 | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2026/03/11/44397/01/2780130.pdf) |
| Reserva Nacional San Juan de Piche (antes Santuario de la Naturaleza) | Metropolitana | ~1.610,6 ha | Res. Ex. 1.013, Medio Ambiente, 27-feb-2026; Diario Oficial 11-mar-2026 | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2026/03/11/44397/01/2780129.pdf) |

## Creadas, pero falta encontrar la norma oficial

| Área | Región | Superficie aprox. | Lo que se sabe | Fuente encontrada |
| --- | --- | --- | --- | --- |
| Parque Nacional Patagonia | Aysén | ~304.500 ha | Oficializado en diciembre de 2018. Une las ex reservas nacionales Jeinimeni y Lago Cochrane con la ex estancia Chacabuco (esas reservas sí deberían estar en la capa con su nombre antiguo) | Prensa: [The Clinic, 11-dic-2018](https://www.theclinic.cl/2018/12/11/chile-suma-15-millones-de-hectareas-protegidas-con-la-oficializacion-del-parque-nacional-patagonia/) |
| Parque Nacional Cerro Castillo | Aysén | ~179.550 ha | Era reserva nacional (1970); pasó a parque entre 2017 y 2018 | [Wikipedia](https://en.wikipedia.org/wiki/Cerro_Castillo_National_Park), que cita una nota del Ministerio del Medio Ambiente de oct-2017 |

## En trámite (todavía no son áreas protegidas oficiales)

| Área | Región | Estado | Fuente |
| --- | --- | --- | --- |
| Santuario El Natri → Reserva Nacional | Biobío | Consulta pública, Res. Ex. 6.538 Medio Ambiente; Diario Oficial 25-nov-2026 | [Diario Oficial](https://www.diariooficial.interior.gob.cl/publicaciones/2026/11/25/44608/01/2906915.pdf) |
| Seis parques en Antofagasta: Salar de Carcote, Loyoques–Quisquiro, Laguna Colache, Pili, Lessi Nisaya Hui'iantur Ckutckuntur, Laguna Azufrera (>184.000 ha en total) | Antofagasta | Aprobados por el Consejo de Ministros para la Sustentabilidad (marzo de 2026); no se encontró decreto publicado | Prensa: [El Cronista, 15-mar-2026](https://www.cronista.com/informacion-gral/crearan-seis-nuevos-parques-nacionales-para-proteger-mas-de-184-mil-hectareas-donde-estaran/) |

## Cómo agregar sus bordes (propuesta)

Estas áreas no tienen borde en la capa de la BCN. Dos caminos con licencia que sirve:

1. **Coordenadas del decreto.** Cada decreto trae los vértices del límite. Son normas oficiales y públicas. Sirve para áreas con pocos vértices; para Kawésqar o Pumalín (fiordos) es mucho trabajo.
2. **OpenStreetMap** (ODbL, permite uso comercial citando "© OpenStreetMap"). Tiene muchos de estos parques dibujados. Ojo: ODbL pide que, si se mezclan sus datos con otros en una base de datos, esa base quede también ODbL. Lo más simple es guardar esos bordes en un archivo aparte (`lugares_osm.geojson`) con su propia fila en LICENCIAS.md.

Recomendación: OpenStreetMap para los bordes, revisando la superficie contra la del decreto. Se hace cuando esté permitido descargar de OSM.

Desde 2023 la Ley 21.600 creó el Servicio de Biodiversidad y Áreas Protegidas (SBAP), que va a llevar el registro oficial de todas las áreas protegidas. Cuando publique sus capas con licencia clara, conviene cambiarse a esa fuente.

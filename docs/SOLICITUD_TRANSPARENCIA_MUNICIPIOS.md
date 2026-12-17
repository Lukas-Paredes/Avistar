# Borrador: solicitud por Transparencia a municipios (Ley 20.285)

**Para qué:** conseguir los bordes (polígonos) de humedales urbanos y áreas verdes con aves que tiene cada municipio, y el permiso para usarlos en una app que puede cobrar. Sin ese permiso escrito, los datos no entran a la app (regla 1 de `REGLAS_DE_DATOS_Y_FOTOS.md`).

**Cómo se manda:** en el [Portal de Transparencia](https://www.portaltransparencia.cl/) → "Solicitar información" → elegir el municipio. Cada municipio es una solicitud aparte (se puede copiar y pegar el mismo texto). El plazo legal de respuesta es de 20 días hábiles, prorrogable por 10 más. Es gratis; solo cobran si piden copias en papel.

**Quién la firma:** Lucas, como persona natural (no hace falta empresa).

---

## Texto para copiar

> **Materia:** Capas geográficas de humedales urbanos y áreas verdes de la comuna, y condiciones para reutilizarlas.
>
> De acuerdo con la Ley N° 20.285 sobre Acceso a la Información Pública, solicito a la Ilustre Municipalidad de **[COMUNA]** la siguiente información, en formato digital:
>
> 1. Los límites (polígonos) de los humedales urbanos de la comuna, tanto los **declarados** por el Ministerio del Medio Ambiente según la Ley N° 21.202 como los que el municipio **solicitó** declarar o tiene en trámite, en formato shapefile, KML, GeoJSON o GeoPackage, con el nombre de cada humedal y la fecha y número de la resolución o solicitud.
> 2. Los límites de parques, plazas y áreas verdes municipales de más de 1 hectárea, con su nombre, en los mismos formatos.
> 3. Cualquier catastro, estudio de línea de base, ficha técnica o informe de fauna (en especial aves) de esos humedales o áreas verdes que el municipio haya encargado o recibido, en PDF o planilla.
> 4. Si el municipio tiene ordenanza de humedales o reglas de visita (horarios, senderos habilitados, sectores cerrados a público por nidificación), copia de ese documento.
> 5. Que se indique si la información entregada puede **reutilizarse con fines comerciales** citando a la Municipalidad como fuente (por ejemplo, bajo licencia Creative Commons Atribución 4.0 o la que el municipio indique). Si hay restricciones, que se indiquen cuáles.
>
> No solicito datos personales ni ubicación de nidos o especies amenazadas; si alguna capa los contiene, pido que se entregue sin esos elementos (aplicando el principio de divisibilidad del artículo 11 letra e de la Ley N° 20.285).
>
> Prefiero recibir la respuesta por correo electrónico.
>
> Atentamente,
> **[Nombre completo]** · **[RUT]** · **[correo]**

---

## A qué municipios (zona piloto)

Primero los que tienen ciudad con humedales conocidos o en trámite (prioridad 1); después el resto (prioridad 2). Las prioridades son criterio propio, a partir de noticias y decretos del Diario Oficial: no es una lista oficial.

| Región | Prioridad 1 (mandar primero) | Prioridad 2 |
| --- | --- | --- |
| La Araucanía (32) | Temuco, Padre Las Casas, Villarrica, Pucón, Angol, Victoria, Lautaro, Nueva Imperial, Carahue, Saavedra, Toltén | Cholchol, Cunco, Curarrehue, Freire, Galvarino, Gorbea, Loncoche, Melipeuco, Perquenco, Pitrufquén, Teodoro Schmidt, Vilcún, Collipulli, Curacautín, Ercilla, Lonquimay, Los Sauces, Lumaco, Purén, Renaico, Traiguén |
| Los Ríos (12) | Valdivia, La Unión, Río Bueno, Panguipulli, Corral, Mariquina | Lanco, Los Lagos, Máfil, Paillaco, Futrono, Lago Ranco |
| Los Lagos (30) | Puerto Montt, Puerto Varas, Osorno, Castro, Ancud, Calbuco, Frutillar, Llanquihue, Maullín, Quellón, Chonchi, Dalcahue | Cochamó, Fresia, Los Muermos, Curaco de Vélez, Puqueldón, Queilén, Quemchi, Quinchao, Puerto Octay, Purranque, Puyehue, Río Negro, San Juan de la Costa, San Pablo, Chaitén, Futaleufú, Hualaihué, Palena |

Sugerencia: partir con 5 (Temuco, Valdivia, Puerto Montt, Osorno, Castro) para ver qué responden y ajustar el texto antes de mandar el resto.

## A otros organismos (misma ley, mismo texto adaptado)

| Organismo | Qué pedir | Por qué |
| --- | --- | --- |
| Ministerio del Medio Ambiente (Subsecretaría) | Capa del **Inventario Nacional de Humedales** y capa de **humedales urbanos declarados** (Ley 21.202), con la licencia de uso | Su servidor de mapas existe pero no dice licencia; sin licencia escrita no se puede usar |
| Ministerio del Medio Ambiente | Capa de **santuarios de la naturaleza** vigentes | La capa de BCN que usamos es de 2019; faltan los declarados después |
| CONAF | Capa SNASPE actualizada y senderos habilitados | Bordes nuevos y por dónde se puede caminar |
| SAG regional | Sitios de anillamiento o censos de aves acuáticas (solo a nivel de humedal) | Evidencia de aves en lugares sin otros datos |

## Qué hacer con lo que llegue

1. Guardar la respuesta y los archivos tal cual en `datos/fuentes/transparencia/[organismo]/` (no se editan).
2. Si la respuesta **permite uso comercial**: agregar la fila en `docs/LICENCIAS.md` y sumar los lugares con el mismo control de evidencia (`herramientas/verificar_lugares.py`).
3. Si **no lo dice o lo prohíbe**: no entra a la app. Se puede usar solo como pista para buscar el lugar en OpenStreetMap (ODbL).

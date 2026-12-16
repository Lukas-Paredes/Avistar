# Otras capas útiles para el mapa (propuesta)

**2026-12-16:** se agregaron humedales, santuarios y otras zonas de OpenStreetMap para la zona piloto (ver [ZONAS_AVES.md](ZONAS_AVES.md)). Las demás siguen sin agregarse. Solo entra una capa si su licencia permite uso comercial (ver [REGLAS_DE_DATOS_Y_FOTOS.md](REGLAS_DE_DATOS_Y_FOTOS.md)). Revisado el 2026-12-15.

| Capa | Para qué sirve | Fuente | Licencia | ¿Se puede usar? |
| --- | --- | --- | --- | --- |
| Áreas protegidas de OpenStreetMap (`boundary=protected_area`, `leisure=nature_reserve`) | Bordes de los parques nuevos que faltan y de áreas privadas abiertas al público | OpenStreetMap | ODbL | **Sí**, citando "© OpenStreetMap" y dejando ese archivo bajo ODbL |
| Santuarios de la Naturaleza | Muchos humedales costeros buenísimos para aves (Humedal Río Maipo, Laguna Quilo, Aguada La Chimba…) | Consejo de Monumentos Nacionales y Superintendencia del Medio Ambiente, capa en el [servidor IDE de la SMA](https://ideserver.sma.gob.cl/arcgis/rest/services/IDE/Areas_proteccion_oficial2/MapServer/layers) | El servicio no publica licencia; solo dice "Superintendencia del Medio Ambiente (2024) con base en capa del Consejo de Monumentos Nacionales (2023)" | **Todavía no.** Pedir por escrito (Ley de Transparencia) que confirmen uso libre citando la fuente. Alternativa: OpenStreetMap |
| Humedales urbanos declarados | Humedales dentro de ciudades, fáciles de visitar | Ministerio del Medio Ambiente, misma capa de la SMA | Igual que arriba, sin licencia explícita | **Todavía no**, mismo trámite |
| Áreas marinas costeras protegidas | Aves marinas y costeras | Ministerio del Medio Ambiente (SIMBIO), misma capa de la SMA | Sin licencia explícita | **Todavía no**, mismo trámite |
| Sitios Ramsar (humedales de importancia internacional) | 16 humedales clave para aves migratorias en Chile | [Ramsar Sites Information Service](https://rsis.ramsar.org/about) | Dice "acceso abierto" pero no nombra licencia | **Todavía no.** Escribir a ramsar@ramsar.org o usar el borde desde OpenStreetMap |
| Áreas Importantes para las Aves (IBA/KBA) | Sería ideal: son justo los sitios para aves | BirdLife International | [Prohíbe uso comercial](https://datazone.birdlife.org/info/dataterms) (cláusula 9) | **No** |
| Base mundial de áreas protegidas (WDPA / Protected Planet) | Todas las áreas en un archivo | UNEP-WCMC | Restringe uso comercial | **No** |
| "Hotspots" de eBird | Puntos de observación populares | Cornell Lab | Prohibido por las reglas del proyecto | **No** |

## Recomendación

1. Usar OpenStreetMap para los parques nuevos y, si sirve, para santuarios y sitios Ramsar (es la única fuente con licencia clara para uso comercial).
2. Mandar una solicitud por Ley de Transparencia al Ministerio del Medio Ambiente preguntando si sus capas de santuarios, humedales urbanos y áreas marinas se pueden usar en una app comercial citando la fuente. Si dicen que sí, se usan las oficiales.

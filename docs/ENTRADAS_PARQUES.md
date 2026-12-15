# Entradas y horarios de cada parque

Cada lugar tiene en la app un botón **"Ver entradas y horarios"** (pestaña Lugar). Los enlaces están en `app/src/datos/entradas.ts`.

## Qué se revisó (15 dic 2026)

- Los parques, reservas y monumentos del SNASPE venden sus pases en **pasesparques.cl**, el sitio oficial de CONAF. Ahí están el horario, la última hora de entrada, los cierres de senderos y la compra del pase.
- **No hay API pública** ni datos abiertos de entradas. Los términos del sitio no hablan de API ni de reglas para enlazar. La app solo **enlaza** al sitio y no copia sus datos.
- El traspaso de CONAF al nuevo Servicio de Biodiversidad y Áreas Protegidas (SBAP) está **postergado hasta marzo de 2027**. Cuando ocurra, hay que revisar estos enlaces.
- Los lugares que no son del SNASPE (por ejemplo el Santuario Estero Quitralco) no tienen botón: la app dice que revisen con quien los administra.

## Zona piloto: La Araucanía, Los Ríos y Los Lagos (27 lugares)

"Página propia" quiere decir que la app abre la página de ese parque en pasesparques.cl. Las páginas marcadas con ✓ se abrieron y mostraban el horario. Las demás aparecieron en el buscador dentro del mismo sitio. **Hay que probarlas en el teléfono antes de lanzar.** El resto de los lugares abre el sitio general.

| Lugar | Enlace en la app |
| --- | --- |
| PN Conguillío | Página propia ✓ (mar a dom 08:30 a 17:30, última entrada 14:00) |
| PN Huerquehue | Página propia ✓ (mar a dom 08:30 a 17:30; parte de los senderos cerrados) |
| PN Chiloé (sector Cucao-Chanquín) | Página propia ✓ (horario cambia por temporada) |
| MN Cerro Ñielol | Página propia |
| PN Vicente Pérez Rosales | Página propia |
| PN Alerce Andino | Página propia |
| PN Tolhuaca | Página propia |
| PN Alerce Costero | Página propia |
| PN Villarrica | Página propia (sector La Araucanía) |
| RN Mocho-Choshuenco | Página propia |
| MN Contulmo, MN Islotes de Puñihuil, MN Lahuen Ñadi, PN Corcovado, PN Hornopirén, PN Nahuelbuta, PN Puyehue, Parque Pumalín, RN Alto Biobío, RN China Muerta, RN Futaleufú, RN Lago Palena, RN Llanquihue, RN Malalcahuello, RN Malleco, RN Nalcas, RN Villarrica | Sitio general de pasesparques.cl. **Pendiente:** buscar su página (algunos pueden no vender pases en línea) |

Para agregar un enlace: ponerlo en `ENLACE_POR_LUGAR` con el `id` del lugar (el mismo de `lugares.geojson`).

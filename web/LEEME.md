# La web de Avistar

Página estática, sin cookies y sin medir visitas. Se arma con `python3 herramientas/armar_web.py`
y queda en `web/publicar/` (esa carpeta no se sube). GitHub la publica sola cuando algo entra a `main`
(`.github/workflows/web.yml`), una vez que Pages esté activado en el repositorio.

- `paginas/*.html`: el contenido de cada página. La cabecera y el pie los pone el script.
- `estilo.css`, `web.js`: aspecto y botones.
- `datos/web.json`: qué parques y aves se muestran. Las aves de cada mes salen de `presencia.json`.
- `datos/fotografos.json`: el muro.

- `datos/pajarera.json`: dirección y llave pública de Supabase. Vacío, la web queda sin La Pajarera: postulan
  por mensaje y no existen `galeria`, `misfotos` ni `revisar`. Lleno, aparece todo eso. Ver `docs/PAJARERA.md`.
- `pajarera.js`: galería, subida y panel. `pajarera-demo.js` es la versión de mentira de la vista previa.
- En las páginas, `{{#pajarera}}…{{/pajarera}}` sale solo con servidor y `{{^pajarera}}…{{/pajarera}}` solo sin él.

## Agregar a alguien al muro a mano

Solo cuando la persona haya dicho que sí **por escrito**. Guarda la captura fuera del repositorio
(es público) y agrega:

```json
{
  "nombre": "Nombre Apellido",
  "instagram": "sucuenta",
  "foto": "fotos/nombre-chucao.jpg",
  "especie": "scelorchilus-rubecula",
  "donde": "Parque Nacional Alerce Andino",
  "permiso": "2026-12-28"
}
```

La foto va en `web/fotos/`. El script le borra los metadatos (y con ellos la ubicación). Si el ave es
sensible o amenazada, `donde` solo puede ser una región, y el script se detiene si no lo es.
Las fotos de nidos no van.

## Agregar un aliado

Solo con su sí por escrito, y con una foto que nos haya pasado para esto. Va en `web/aliados/`, y en `datos/aliados.json`:

```json
{
  "nombre": "Nombre del negocio",
  "grupo": "emprendimiento",
  "linea": "Láminas de aves pintadas en acuarela",
  "foto": "aliados/nombre.jpg",
  "enlace": "https://www.instagram.com/sucuenta/",
  "permiso": "2026-12-28"
}
```

`grupo` es `guia` (sello Guía), `alojamiento`, `restaurante` o `emprendimiento` (sello Aliado).
`acredita` es opcional: por ejemplo `"Registro Sernatur y permiso CONAF"`, solo si vimos el documento vigente. Avistar no certifica. Si trabaja con animales
amenazados (pudú, huemul, huillín), ni la línea ni la foto pueden mostrar el lugar exacto: solo el parque o la región. No vendemos nada: el enlace lleva a su tienda o Instagram.

Vista de una sola página para revisar en el celular: `python3 herramientas/armar_web.py --vista vista.html`.

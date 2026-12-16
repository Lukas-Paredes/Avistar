# Pistas para identificar un ave sin IA ("¿Qué ave es?")

Lucas decidió (16 dic 2026) que por ahora no hay reconocimiento automático por foto ni sonido.
En su lugar, la app pregunta lo que preguntaría un amigo pajarero y ordena las candidatas:

1. **¿Dónde estás?** El parque donde estás (o el que elijas) y el mes de hoy. De `presencia.json`
   salen las aves registradas ahí ese mes, de más a menos probable.
2. **La escuché**: ¿cómo sonaba? (silbido, trino, grito o serie fuerte, golpes en madera, "bu-bu" de noche)
   y ¿de dónde venía? (suelo o quila, arbusto, tronco, arriba en un árbol, volando, agua).
3. **La vi**: ¿de qué tamaño? (como un chincol, un zorzal, una paloma, una gallina, más grande),
   ¿qué colores? (hasta dos) y ¿dónde estaba?
4. Quedan 1 a 3 candidatas. Se comparan cantos o fotos y se toca "Sí, es esta" → ficha → Marcar
   ("La vi" o "La escuché": las dos cuentan en el álbum).
5. Si nada calza: "Buscar en toda la región" o "Guardar la duda" (queda en Mi álbum para resolverla en casa).

## El archivo `datos/procesados/pistas.json`

Lo escribe `herramientas/armar_pistas.py`. Por ave: `sonido` (lista), `donde` (lista), `colores` (lista),
`tamano_cm` y `revisada`.

- `sonido` y `donde` salen de una tabla por **familia** (criterio editorial grueso) y, en 139 aves
  habituales del sur, están revisadas una por una.
- `colores`: solo en las revisadas una por una (1 a 3 colores dominantes del adulto).
- `tamano_cm`: del texto de Wikipedia en español, solo si la frase dice "mide", "longitud", "largo"
  o "tamaño" con un número en cm. Tamaños: chincol ≤ 15, zorzal 16 a 28, paloma 29 a 42,
  gallina 43 a 60, más grande > 60.
- Lo que no se sabe queda **vacío** y esa ave no entra cuando la persona filtra por esa pista.
  La pantalla lo dice ("N aves de aquí aún sin pistas") y ofrece hojear el parque o buscar por nombre.
- `revisar: true`: es una guía para ordenar candidatas, no un dato científico. Pendiente: escuchar
  cada grabación con licencia (docs/REVISION_CANTOS.md) y confirmar el tipo de sonido.

## Reglas que cuida

- Aves sensibles o amenazadas nunca salen como candidatas (y en lugares chicos, ninguna amenazada).
- Los cantos son para comparar: la pantalla recuerda "con audífonos o bajito, nunca para llamar al ave".
- Nunca se guarda ni se muestra un punto exacto: solo el parque y el mes.
- Si falta grabación o registro, la app lo dice; no se inventa.

## Más adelante (idea de Lucas, 16 dic 2026)

El álbum es también una herramienta de aprendizaje para curiosos: la estrategia central es **cómo detecto el pájaro**.
Etapa posterior, más ambiciosa: grabar el sonido en el teléfono y que la app diga qué ave era (identificación
automática por audio, por ejemplo con un modelo tipo BirdNET dentro de la app, sin servidor). El puente es
"Guardar la duda": hoy guarda parque, fecha y respuestas; después puede guardar también una grabación local de
20 segundos, que se compararía en el teléfono. No se construye ahora.

# «Tengo una foto»: reconocer aves por foto (beta)

Complemento de «La escuché»: en **¿Qué ave es?** hay una baldosa **Tengo una foto**. La persona saca o elige una foto,
la recorta para que el ave se vea grande y la app sugiere **3 aves**, con su foto y su canto para comparar. Nunca dice
«es esta»: la persona elige. Si acierta, puede poner su foto en la lámina del ave.

## Reglas

- **Sin servidor:** el modelo va dentro de la app (`app/assets/modelo/aves.tflite`). La foto se mira en el teléfono, sin internet, y no se guarda.
- **Licencias:** solo fotos CC0 y CC BY (iNaturalist vía GBIF). CC BY-SA queda fuera al entrenar para no dejar dudas sobre la licencia del modelo. Nada NC/ND. Créditos en `docs/FOTO_ID_CREDITOS.md`.
- **No BirdNET** ni otros modelos NC. La base es EfficientNetV2-B3 de Keras (Apache 2.0), congelada; encima, una capa que aprende nuestras aves.
- **Lugar y mes:** si la persona está en un parque, las aves con registros ahí este mes suben; las sin registros bajan (nunca a cero, los registros pueden faltar). Sin parque, bajan las aves fuera de temporada. Ver `app/src/datos/fotoId.ts`.
- **Gratis o Premium:** lo decide Lucas. Bandera `FOTO_ID` en `app/src/datos/funciones.ts` (`'gratis'`, `'premium'` o `'apagado'`).

## Cuánto acierta (27 dic 2026, 102 aves)

En 4.303 observaciones que el modelo nunca vio, mirando la foto como la app (entera + 5 recortes):
la correcta sale **1.ª en 72 de cada 100** y **entre las 3 sugerencias en 88 de cada 100**.
Sin recortes: 65 y 82. Antes, con 61 aves y sin recortes: 69 y 84.

Los recortes (centro y cuatro esquinas) ayudan cuando el ave sale chica en medio del paisaje.
Base: EfficientNetV2-B3 (14 MB, foto de 300 px). Se puede cambiar con `BASE_MODELO=b0|b2|b3`.

Prueba de Lucas en Caicaén (27 dic, tiuque nítido): con 61 aves el tiuque no existía; ahora sale 2.º o 3.º
(1.º el huairavo, que de joven es café rayado). Mejora posible: afinar las capas del «ojo» con tarjeta de video.

## Qué aves conoce

Las 100 más registradas en La Araucanía, Los Ríos y Los Lagos (`zona_piloto.json`) más tiuque, pilpilén negro y quetru volador: 102. El tiuque se busca por su nombre original en iNaturalist (Daptrius chimango), porque GBIF lo dejó solo como género, junto con los caranchos.
Lista en `datos/fuentes/modelo_foto/aves.json`. Precisión por ave en `datos/fuentes/modelo_foto/resultado.json`.
Con pocas fotos libres (reconoce peor): churrín de la Mocha, colilarga, torcaza, perdiz chilena, churrín del sur.

## Volver a entrenar (aquí o en el PC de Lucas)

En un PC con Python 3.10 a 3.13:

```bash
pip install tensorflow-cpu pillow          # con tarjeta NVIDIA: pip install "tensorflow[and-cuda]" pillow  (en Windows, usar WSL2)
python3 herramientas/modelo_foto/juntar_fotos.py lista      # (opcional) cambiar qué aves: N_AVES y EXTRA en el archivo
python3 herramientas/modelo_foto/juntar_fotos.py buscar     # listado de fotos con licencia
python3 herramientas/modelo_foto/juntar_fotos.py bajar ~/fotos_aves   # ~1,8 GB, no va al repositorio
python3 herramientas/modelo_foto/juntar_fotos.py creditos   # actualiza docs/FOTO_ID_CREDITOS.md
python3 herramientas/modelo_foto/entrenar.py ~/fotos_aves   # ~60 min sin tarjeta de video (BASE_MODELO=b0 para uno más liviano)
```

Deja `app/assets/modelo/aves.tflite` y `app/src/datos/modeloFoto.json` (orden de las aves y precisión) listos para la app.
Después se arma una APK nueva.

Para más aves: subir `N_AVES` en `juntar_fotos.py`. Para más precisión, el siguiente paso es afinar también las últimas capas
del «ojo» (necesita tarjeta de video; el PC de Lucas sirve).

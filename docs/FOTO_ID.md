# «Tengo una foto»: reconocer aves por foto (beta)

Complemento de «La escuché»: en **¿Qué ave es?** hay una baldosa **Tengo una foto**. La persona saca o elige una foto,
la recorta para que el ave se vea grande y la app sugiere **3 aves**, con su foto y su canto para comparar. Nunca dice
«es esta»: la persona elige. Si acierta, puede poner su foto en la lámina del ave.

## Reglas

- **Sin servidor:** el modelo va dentro de la app (`app/assets/modelo/aves.tflite`). La foto se mira en el teléfono, sin internet, y no se guarda.
- **Licencias:** solo fotos CC0 y CC BY (iNaturalist vía GBIF). CC BY-SA queda fuera al entrenar para no dejar dudas sobre la licencia del modelo. Nada NC/ND. Créditos en `docs/FOTO_ID_CREDITOS.md`.
- **No BirdNET** ni otros modelos NC. La base es ViT-S/16 de Google Research (Apache 2.0, `ojo_vit.py`), afinada con nuestras fotos.
- **Lugar y mes:** si la persona está en un parque, las aves con registros ahí este mes suben; las sin registros bajan (nunca a cero, los registros pueden faltar). Sin parque, bajan las aves fuera de temporada. Ver `app/src/datos/fotoId.ts`.
- **Gratis o Premium:** lo decide Lucas. Bandera `FOTO_ID` en `app/src/datos/funciones.ts` (`'gratis'`, `'premium'` o `'apagado'`).

## Cuánto acierta (30 dic 2026, 102 aves)

4.303 observaciones que nunca vio, miradas igual que en la app (foto entera y 5 recortes):

| | A la primera | Entre las 3 |
| --- | --- | --- |
| Antes (EfficientNetV2-B3 sin afinar) | 72 % | 88 % |
| **Ahora (ViT-S/16 afinado)** | **86 %** | **95 %** |
| Ahora, solo fotógrafos que no estaban al entrenar esa ave (1.009) | 81 % | 93 % |
| Las 30 más comunes | 85 % | 93 % |

Son fotos de iNaturalist, casi siempre mejores que una de teléfono: en terreno será menos.
Todavía flojas a la primera: choroy (se confunde con cachaña), golondrina chilena (con la de dorso negro), torcaza, pato jergón grande y tordo (con mirlo).

## Qué aves conoce

Las 100 más registradas en La Araucanía, Los Ríos y Los Lagos (`zona_piloto.json`) más tiuque, pilpilén negro y quetru volador: 102. El tiuque se busca por su nombre original en iNaturalist (Daptrius chimango), porque GBIF lo dejó solo como género, junto con los caranchos.
Lista en `datos/fuentes/modelo_foto/aves.json`. Precisión por ave en `datos/fuentes/modelo_foto/resultado.json`.
Con pocas fotos libres (reconoce peor): churrín de la Mocha, colilarga, torcaza, perdiz chilena, churrín del sur.

## Volver a entrenar (aquí o en el PC de Lucas)

En un PC con Python 3.10 a 3.13:

```bash
pip install tensorflow-cpu "numpy<2.3" pillow     # con tarjeta NVIDIA: "tensorflow[and-cuda]" (en Windows, usar WSL2)
python3 herramientas/modelo_foto/juntar_fotos.py lista      # (opcional) cambiar qué aves: N_AVES y EXTRA en el archivo
python3 herramientas/modelo_foto/juntar_fotos.py buscar     # listado de fotos con licencia
python3 herramientas/modelo_foto/juntar_fotos.py bajar ~/fotos_aves   # ~1,8 GB, no va al repositorio
python3 herramientas/modelo_foto/juntar_fotos.py creditos   # actualiza docs/FOTO_ID_CREDITOS.md
python3 herramientas/modelo_foto/entrenar.py ~/fotos_aves          # ~1 hora y media sin tarjeta de video (VUELTAS=3)
python3 herramientas/modelo_foto/entrenar.py ~/fotos_aves medir    # solo vuelve a medir el archivo de la app
```

Deja `app/assets/modelo/aves.tflite` y `app/src/datos/modeloFoto.json` (orden de las aves y precisión) listos para la app.
Después se arma una APK nueva.

Para más aves: subir `N_AVES` en `juntar_fotos.py`. Para más precisión: más vueltas (`VUELTAS`) o fotos de 384 px, mejor con tarjeta de video.

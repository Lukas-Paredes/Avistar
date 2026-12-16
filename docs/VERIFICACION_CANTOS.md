# Verificación de cantos escuchándolos (16 dic 2026)

La revisión anterior (`REVISION_CANTOS.md`) se hizo solo con metadatos, sin
escuchar. Esta vez se **bajó cada audio** y se comprobó que suene a su ave.

## Cómo

1. **BirdNET** (Cornell Lab of Ornithology y TU Chemnitz, versión 2.4): un
   modelo que reconoce más de 6.000 aves por su sonido. Se usa solo como
   herramienta de revisión; no va dentro de la app.
2. **Referencias**: para cada ave se bajaron hasta 4 grabaciones de
   xeno-canto de la misma especie, de **otros grabadores** (vía GBIF). Se pasan
   por el mismo modelo para saber si el modelo conoce bien esa ave. Son solo
   para comparar: no se guardan ni van en la app (muchas son NC).
3. **Espectrograma a ojo** (la "foto" del sonido: altura, ritmo, duración)
   frente a las referencias, para las aves que BirdNET no conoce o deja en
   empate. Notas en `datos/revision/cantos_revision_ojo.json`.

Veredicto por grabación (`datos/revision/cantos_verificacion.json`):

| Veredicto | Regla |
| --- | --- |
| coincide | BirdNET oye el ave con confianza ≥ 0,5, o es lo más probable del audio con ≥ 0,25, o el espectrograma calza con las referencias |
| no coincide | BirdNET oye otra ave con ≥ 0,5 y la esperada no pasa de 0,1 (y el modelo sí reconoce esa ave en las referencias) |
| dudoso | todo lo demás: ave apenas audible, solo ruido, modelo que no la reconoce |

**Solo entran a la app los "coincide".** Ante la duda, el ave queda sin
canto (regla 6). `descargar_especies.py armar` lee ese archivo y, si el canto
de un ave falla, prueba la siguiente grabación con licencia válida que sí se
comprobó.

## Resultado

| | Aves |
| --- | --- |
| Tenían canto antes | 199 |
| Canto comprobado, se queda igual | 135 |
| Canto malo o dudoso, cambiado por otra grabación comprobada | 38 |
| Canto malo o dudoso, sin reemplazo: el ave queda sin canto | 26 |
| Aves que no tenían canto y ahora tienen uno comprobado | 14 |
| **Con canto ahora (todos comprobados)** | **187** |
| Sin poder verificar | 0 (se bajaron los 705 audios revisados) |

De los 187: 183 confirmados por BirdNET y 4 por espectrograma (vari
ceniciento, pingüino emperador, run-run, chercán de las vegas).

Ejemplos de lo que se encontró: el queltehue y el tijeral tenían ruido de
motor; la tenca patagónica sonaba a otra ave; la gaviota cáhuil y la de
capucho gris sonaban a gaviota reidora; la tagüita purpúrea y el playero
ártico tenían otras aves encima.

**Quedan sin canto:** canquén común, garza cuca, paloma de alas blancas,
albatros real del norte, albatros de manto claro, traro, golondrina de mar de
Wilson, loica peruana, gaviota cáhuil, gaviota de Sabine, tenca patagónica,
petrel damero, tagua común, tagüita purpúrea, turca, playero ártico, zarapito
polinésico, pingüino macaroni, salteador polar, pájaro plomo, cometocino de
Gay, chirihue azafrán, perdiz copetona, picaflor de Cora, mero gaucho,
dormilona de ceja blanca.

**Nuevas con canto:** bailarín, pato real, garza chica, rara, canastero
chico, bandurrilla de los bosques, gaviota peruana, rayador, gaviotín
elegante, ave del trópico de cola roja, choroy, piquero de patas rojas,
chirihue verdoso, cuervo de pantano.

**Tucúquere:** BirdNET no tiene esta especie, pero oye su grabación como
búho cornudo americano (0,80), su pariente más cercano, igual que las
referencias. Aun así sigue fuera porque a Lucas no le sonó bien. Si él la
escucha de nuevo y le parece bien, se puede volver a poner.

## Cambio en la regla de iNaturalist

Antes, un sonido de iNaturalist solo servía si la observación era solo sonido,
con uno solo y sin comentario. Ahora manda el oído: vale si se comprobó
escuchándolo, aunque la observación tenga fotos. Igual se prefieren los que
cumplen la regla antigua.

## Límites

- BirdNET se equivoca a veces. Por eso se exige confianza alta o revisión a
  ojo, y lo dudoso queda fuera.
- Aves muy parecidas del mismo género podrían confundirse. El riesgo es bajo
  porque la especie también la dio quien grabó.

## Cómo repetirlo

```bash
python3 herramientas/verificar_cantos.py lista
python3 herramientas/verificar_cantos.py descargar
/tmp/bn/bin/python herramientas/verificar_cantos.py escuchar   # entorno con BirdNET, ver el script
python3 herramientas/verificar_cantos.py veredicto
python3 herramientas/descargar_especies.py armar
```

Necesita xeno-canto.org, api.gbif.org y static.inaturalist.org en la red.

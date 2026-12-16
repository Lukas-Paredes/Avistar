# Aves de la zona piloto (`datos/procesados/zona_piloto.json`)

La zona piloto es La Araucanía, Los Ríos y Los Lagos. De las **450 aves** de `especies.json`, **257** tienen al menos un registro abierto ahí (GBIF, desde el año 2000). Las otras 193 son del norte, del altiplano, de islas oceánicas, de alta mar o accidentales en Chile.

Lo arma `herramientas/aves_zona_piloto.py` (revisado el 2026-12-16):

```bash
python3 herramientas/aves_zona_piloto.py descargar   # 36 consultas a GBIF (3 regiones × 12 meses)
python3 herramientas/aves_zona_piloto.py armar
python3 herramientas/aves_zona_piloto.py resumen
```

## Cómo se cuenta

- Mismo filtro que `presencia.json` (ver `docs/PRESENCIA.md`): clase Aves, registros CC0 1.0 o CC BY 4.0, observaciones en terreno, desde 2000, sin problemas de coordenadas.
- El área es la región entera según GADM (campo `gadmGid` de GBIF: `CHL.3_1` Araucanía, `CHL.10_1` Los Ríos, `CHL.9_1` Los Lagos). GADM corta en la costa: un ave que solo se ve mar adentro puede quedar fuera.
- GBIF entrega conteos por especie y mes, nunca puntos.

| Clase | Regla (sumando las tres regiones) | Aves |
| --- | --- | --- |
| `habitual` | registrada en 6 meses o más y con 50 registros o más | 177 |
| `ocasional` | 20 registros o más, o registrada en 3 meses o más | 47 |
| `rareza` | al menos 1 registro, menos que lo anterior (muchas son aves perdidas) | 33 |

Por región: La Araucanía 209, Los Ríos 208, Los Lagos 232. Hay 33 aves sensibles (amenazadas) entre las 257.

## Formato

```json
{"zona": "...", "fuente": "...", "especies": {
  "turdus-falcklandii": {"clase": "habitual", "registros": 12345, "meses_con_registros": 12,
                         "regiones": ["Región de La Araucanía", "Región de Los Lagos", "Región de Los Ríos"]}}}
```

## En la app

El álbum parte en **"Del sur"** (las 257) y tiene un botón **"Todo Chile"** (las 450). Así nadie ve un álbum imposible de llenar en su zona, y el resto de Chile queda listo para cuando la app crezca.

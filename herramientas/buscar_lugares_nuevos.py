#!/usr/bin/env python3
"""Dónde anota aves la gente en la zona piloto, comuna por comuna.

    python3 herramientas/buscar_lugares_nuevos.py descargar  # consultas a GBIF (~80, de a una con pausa)
    python3 herramientas/buscar_lugares_nuevos.py armar      # escribe la tabla en docs/LUGARES_CANDIDATOS.md

Sirve para encontrar lugares "no declarados" donde de verdad se ven aves: una
comuna con muchos registros y muchos sitios de eBird activos, pero con pocos
lugares en la app, es donde conviene buscar bordes nuevos (OpenStreetMap o
capas municipales pedidas por Transparencia).

GBIF entrega conteos por comuna (GADM nivel 3) y, dentro de cada comuna,
cuántos sitios de eBird distintos tienen registros (faceta "locality"; en
eBird vía GBIF el sitio llega solo como un código, sin nombre ni punto).
Ninguna coordenada entra al repositorio. Solo biblioteca estándar.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import calcular_presencia as cp  # noqa: E402
import verificar_lugares as vl  # noqa: E402

RAIZ = cp.RAIZ
FUENTE = RAIZ / "datos" / "fuentes" / "gbif" / "evidencia" / "comunas_zona_piloto.json"
SALIDA = RAIZ / "docs" / "LUGARES_CANDIDATOS.md"
REGIONES = {"CHL.3_1": "Región de La Araucanía", "CHL.10_1": "Región de Los Ríos",
            "CHL.9_1": "Región de Los Lagos"}
SITIO_ACTIVO = 100  # registros mínimos para contar un sitio de eBird como "activo"


def _base(gid: str):
    return [x for x in cp.parametros(1, None) if x[0] not in ("month", "facet", "facetLimit", "country")] \
        + [("gadmGid", gid)]


def _pedir(params) -> dict:
    time.sleep(1.0)  # de a una y con pausa: GBIF responde 429 si se le pregunta rápido
    return cp.pedir(cp.API + "?" + urllib.parse.urlencode(params))


def _facetas(r) -> dict:
    return {f["field"]: {c["name"]: c["count"] for c in f["counts"]} for f in r.get("facets") or []}


def descargar() -> None:
    doc = {"fecha": cp.de.hoy(),
           "consulta": cp.API + "?" + urllib.parse.urlencode(_base("CHL.9_1") + [("facet", "gadmLevel3Gid")]),
           "comunas": {}}
    for gid_region, region in REGIONES.items():
        r = _pedir(_base(gid_region) + [("facet", "gadmLevel3Gid"), ("facetLimit", 200)])
        for gid, n in _facetas(r).get("GADM_LEVEL_3_GID", {}).items():
            nombre = cp.pedir(f"https://api.gbif.org/v1/geocode/gadm/{gid}")["name"]
            sitios = _facetas(_pedir(_base(gid) + [("facet", "locality"), ("facetLimit", 1000),
                                                   ("facetMincount", SITIO_ACTIVO)])).get("LOCALITY", {})
            doc["comunas"][gid] = {"comuna": nombre, "region": region, "registros": n,
                                   "sitios_activos": len(sitios)}
            print(f"  {region} · {nombre}: {n} registros, {len(sitios)} sitios activos", flush=True)
    cp.de.guardar_json(FUENTE, doc)


def armar() -> None:
    doc = json.loads(FUENTE.read_text(encoding="utf-8"))
    lineas = [f"\nConsulta a GBIF del {doc['fecha']}. \"Sitios activos\" = sitios de eBird con "
              f"{SITIO_ACTIVO} o más registros de aves en la comuna.\n"]
    for region in REGIONES.values():
        filas = sorted((c for c in doc["comunas"].values() if c["region"] == region),
                       key=lambda c: -c["registros"])
        lineas.append(f"\n### {region}\n")
        lineas.append("| Comuna | Registros de aves | Sitios activos |")
        lineas.append("| --- | ---: | ---: |")
        lineas += [f"| {c['comuna']} | {c['registros']:,} | {c['sitios_activos']} |".replace(",", ".")
                   for c in filas]
    texto = SALIDA.read_text(encoding="utf-8")
    a = texto.index(vl.MARCA_INI) + len(vl.MARCA_INI)
    b = texto.index(vl.MARCA_FIN)
    SALIDA.write_text(texto[:a] + "\n" + "\n".join(lineas) + "\n" + texto[b:], encoding="utf-8")
    print(f"{SALIDA.relative_to(RAIZ)} actualizado")


def main(argv: list[str]) -> int:
    orden = argv[1] if len(argv) > 1 else "armar"
    if orden == "descargar":
        descargar()
    elif orden == "armar":
        armar()
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

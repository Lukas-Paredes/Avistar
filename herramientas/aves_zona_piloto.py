#!/usr/bin/env python3
"""Cuántas de las aves de especies.json se ven en la zona piloto
(La Araucanía, Los Ríos y Los Lagos) y con qué frecuencia.

    python3 herramientas/aves_zona_piloto.py descargar   # conteos GBIF por región y mes (necesita internet)
    python3 herramientas/aves_zona_piloto.py armar       # datos/procesados/zona_piloto.json
    python3 herramientas/aves_zona_piloto.py resumen     # números para contar a Lucas

Mismo filtro que calcular_presencia.py (licencias CC0/CC BY, observaciones en
terreno desde 2000), pero el área es la región entera según GADM (campo
gadmGid de GBIF). GADM corta en la costa: aves que solo se ven mar adentro
(albatros, petreles lejos de la costa) pueden quedar fuera.

Solo biblioteca estándar. Detalle en docs/ZONA_PILOTO.md.
"""

from __future__ import annotations

import json
import sys
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import calcular_presencia as cp  # noqa: E402
import descargar_especies as de  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
CONTEO = cp.CARPETA / "zona_piloto.json"
SALIDA = RAIZ / "datos" / "procesados" / "zona_piloto.json"

REGIONES = {
    "CHL.3_1": "Región de La Araucanía",
    "CHL.10_1": "Región de Los Ríos",
    "CHL.9_1": "Región de Los Lagos",
}

# Cómo se clasifica cada ave en la zona (registros sumando las tres regiones):
#   habitual:   se registra en 6 meses o más y tiene 50 registros o más
#   ocasional:  20 registros o más (o 3 meses o más) sin llegar a habitual
#   rareza:     al menos 1 registro, menos que lo anterior
HABITUAL_MESES, HABITUAL_MIN = 6, 50
OCASIONAL_MIN, OCASIONAL_MESES = 20, 3


def parametros(mes: int, gid: str) -> list[tuple[str, str | int]]:
    p = [x for x in cp.parametros(mes, None) if x[0] != "country"]
    return p + [("gadmGid", gid)]


def descargar() -> None:
    doc = de.leer_json(CONTEO) if CONTEO.exists() else {
        "fecha": de.hoy(), "consulta": cp.API + "?" + urllib.parse.urlencode(parametros(1, "CHL.3_1")),
        "regiones": {}}
    for gid, nombre in REGIONES.items():
        if gid in doc["regiones"]:
            continue
        meses = {}
        for m in range(1, 13):
            cp.time.sleep(0.5)
            r = cp.pedir(cp.API + "?" + urllib.parse.urlencode(parametros(m, gid)))
            meses[str(m)] = {"total": r["count"], "especies": {
                c["name"]: c["count"] for c in (r["facets"] or [{"counts": []}])[0]["counts"]}}
        doc["regiones"][gid] = {"nombre": nombre, "meses": meses}
        de.guardar_json(CONTEO, doc)
        print(f"  {nombre}: listo")


def clase(registros: int, meses: int) -> str | None:
    if registros <= 0:
        return None
    if meses >= HABITUAL_MESES and registros >= HABITUAL_MIN:
        return "habitual"
    if registros >= OCASIONAL_MIN or meses >= OCASIONAL_MESES:
        return "ocasional"
    return "rareza"


def calcular(doc: dict, mapa: dict[str, str]) -> dict[str, dict]:
    """Por especie: registros por región y mes, y su clase en la zona."""
    por_especie: dict[str, dict] = {}
    for gid, reg in doc["regiones"].items():
        for m, datos in cp.sumar_rescate(gid, reg["meses"]).items():
            for id_, n in cp.sumar_por_id(datos["especies"], mapa).items():
                e = por_especie.setdefault(id_, {"porMes": [0] * 12, "regiones": {}})
                e["porMes"][int(m) - 1] += n
                e["regiones"][REGIONES[gid]] = e["regiones"].get(REGIONES[gid], 0) + n
    salida = {}
    for id_, e in por_especie.items():
        total = sum(e["porMes"])
        meses = sum(1 for n in e["porMes"] if n)
        salida[id_] = {"clase": clase(total, meses), "registros": total, "meses_con_registros": meses,
                       "regiones": sorted(e["regiones"])}
    return salida


def armar() -> None:
    especies = json.loads(cp.ESPECIES.read_text(encoding="utf-8"))["especies"]
    doc = de.leer_json(CONTEO)
    datos = calcular(doc, cp.mapa_claves_desde(especies))
    salida = {
        "zona": "La Araucanía, Los Ríos y Los Lagos",
        "fuente": "GBIF.org (" + doc["fecha"] + "), conteos por región (GADM) y mes; ver docs/ZONA_PILOTO.md",
        "especies": {k: datos[k] for k in sorted(datos)},
    }
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"zona_piloto.json: {len(datos)} aves con registros en la zona")


def resumen() -> str:
    especies = {e["id"]: e for e in json.loads(cp.ESPECIES.read_text(encoding="utf-8"))["especies"]}
    zona = json.loads(SALIDA.read_text(encoding="utf-8"))["especies"]
    lineas = [f"Aves en especies.json: {len(especies)}", f"Con registros en la zona: {len(zona)}"]
    for c in ("habitual", "ocasional", "rareza"):
        ids = [k for k, v in zona.items() if v["clase"] == c]
        nombres = sorted(especies[k]["nombre_comun"] or k for k in ids)
        lineas.append(f"  {c}: {len(ids)}  ej.: " + ", ".join(nombres[:8]))
    for r in REGIONES.values():
        lineas.append(f"  en {r}: {sum(1 for v in zona.values() if r in v['regiones'])}")
    end = [k for k, v in zona.items() if especies[k].get("endemica")]
    sens = [k for k, v in zona.items() if especies[k].get("sensible")]
    lineas.append(f"  endémicas de Chile en la zona: {len(end)}; sensibles: {len(sens)}")
    return "\n".join(lineas)


def main(argv: list[str]) -> int:
    orden = argv[1] if len(argv) > 1 else ""
    if orden == "descargar":
        descargar()
    elif orden == "armar":
        armar()
    elif orden == "resumen":
        print(resumen())
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

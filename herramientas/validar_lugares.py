#!/usr/bin/env python3
"""Revisa datos/procesados/lugares.geojson: cada lugar con nombre, región y polígono válido.

Uso:
    python3 herramientas/validar_lugares.py [ruta.geojson]   (también sirve para datos/procesados/zonas_aves.geojson)

Sale con código 0 si todo está bien y 1 si hay problemas (y los lista).
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from procesar_snaspe import SALIDA, anillo_valido, area_con_signo, punto_en_poligono  # noqa: E402

TIPOS = {"parque", "reserva", "monumento", "humedal", "otro"}
# Chile continental, insular (Rapa Nui, Juan Fernández, Salas y Gómez) y su mar.
LON_MIN, LON_MAX = -110.0, -66.0
LAT_MIN, LAT_MAX = -57.0, -17.0


def poligonos(geom: dict) -> list:
    if geom.get("type") == "Polygon":
        return [geom.get("coordinates") or []]
    if geom.get("type") == "MultiPolygon":
        return geom.get("coordinates") or []
    return []


def validar(datos: dict) -> list[str]:
    errores: list[str] = []
    if datos.get("type") != "FeatureCollection":
        return ["El archivo no es un FeatureCollection"]
    features = datos.get("features") or []
    if not features:
        return ["No hay lugares"]
    vistos = set()
    for i, f in enumerate(features):
        p = f.get("properties") or {}
        nombre = p.get("nombre") or f"(lugar {i})"
        donde = f"{nombre}"
        if not p.get("nombre"):
            errores.append(f"lugar {i}: sin nombre")
        if not p.get("region"):
            errores.append(f"{donde}: sin región")
        if p.get("tipo") not in TIPOS:
            errores.append(f"{donde}: tipo desconocido ({p.get('tipo')})")
        if not p.get("id"):
            errores.append(f"{donde}: sin id")
        elif p["id"] in vistos:
            errores.append(f"{donde}: id repetido ({p['id']})")
        vistos.add(p.get("id"))

        pols = poligonos(f.get("geometry") or {})
        if not pols:
            errores.append(f"{donde}: sin polígono")
            continue
        for pol in pols:
            if not pol:
                errores.append(f"{donde}: polígono vacío")
                continue
            for j, anillo in enumerate(pol):
                a = [tuple(pt) for pt in anillo]
                if not anillo_valido(a):
                    errores.append(f"{donde}: anillo {j} inválido (abierto, muy corto o se cruza)")
                    continue
                if any(not (LON_MIN <= x <= LON_MAX and LAT_MIN <= y <= LAT_MAX) for x, y in a):
                    errores.append(f"{donde}: coordenadas fuera de Chile")
                if j == 0 and area_con_signo(a) <= 0:
                    errores.append(f"{donde}: el borde exterior debe ir antihorario (RFC 7946)")

        centro = p.get("centro")
        if not (isinstance(centro, list) and len(centro) == 2):
            errores.append(f"{donde}: sin centro")
        else:
            conv = [[[tuple(pt) for pt in a] for a in pol] for pol in pols if pol]
            if not any(punto_en_poligono(tuple(centro), pol) for pol in conv):
                errores.append(f"{donde}: el centro cae fuera del lugar")
    return errores


def main(argv: list[str]) -> int:
    ruta = Path(argv[1]) if len(argv) > 1 else SALIDA
    if not ruta.exists():
        print(f"No existe {ruta}")
        return 1
    errores = validar(json.loads(ruta.read_text(encoding="utf-8")))
    if errores:
        print(f"Problemas en {ruta.name}:")
        for e in errores:
            print(f"  - {e}")
        return 1
    print(f"OK: {ruta.name} tiene nombre, región y polígono válido en cada lugar")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

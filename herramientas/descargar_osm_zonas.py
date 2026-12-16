#!/usr/bin/env python3
"""Descarga humedales y áreas protegidas de OpenStreetMap del sur de Chile
(zona piloto) desde la copia que publica Overture Maps en Amazon S3.

    pip install pyarrow shapely        # solo para este script
    python3 herramientas/descargar_osm_zonas.py

Por qué así: los servidores de OpenStreetMap (Overpass, Geofabrik) no están
permitidos en el ambiente de trabajo; Overture Maps publica gratis en S3 los
mismos objetos de OSM ("theme=base", licencia ODbL) con sus etiquetas
originales. Se leen por partes (HTTP Range) solo los bloques del archivo que
caen en la caja de la zona piloto, sin bajar los archivos completos.

Guarda tal cual, sin editar, en datos/fuentes/osm/:
  - overture_osm_zona_piloto.geojson: cada objeto con su id OSM, nombre,
    etiquetas OSM, wikidata, licencia y geometría.
Lo procesa después herramientas/procesar_zonas_aves.py (solo biblioteca estándar).
"""

from __future__ import annotations

import datetime as dt
import io
import json
import re
import sys
import urllib.request
from pathlib import Path

import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import mapping

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "datos" / "fuentes" / "osm" / "overture_osm_zona_piloto.geojson"

BUCKET = "https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com"
VERSION = "2026-11-18.0"
# Caja que cubre La Araucanía, Los Ríos y Los Lagos (con margen).
XMIN, XMAX, YMIN, YMAX = -75.0, -71.0, -44.2, -37.4
# Qué se toma de cada tipo de Overture.
CAPAS = {
    "land_use": {"protected"},   # parques, reservas, santuarios, áreas protegidas privadas
    "land": {"wetland"},         # humedales (natural=wetland)
}
COLUMNAS = ["id", "geometry", "sources", "names", "subtype", "class", "wikidata", "source_tags", "bbox"]


class HTTPRango(io.RawIOBase):
    """Archivo remoto que se lee por partes (HTTP Range)."""

    def __init__(self, url: str, largo: int):
        self.url, self.largo, self.pos = url, largo, 0

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, off, desde=0):
        self.pos = off if desde == 0 else (self.pos + off if desde == 1 else self.largo + off)
        return self.pos

    def read(self, n=-1):
        if n is None or n < 0:
            n = self.largo - self.pos
        if n == 0 or self.pos >= self.largo:
            return b""
        fin = min(self.largo, self.pos + n) - 1
        for i in range(6):
            try:
                req = urllib.request.Request(self.url, headers={"Range": f"bytes={self.pos}-{fin}"})
                with urllib.request.urlopen(req, timeout=300) as r:
                    datos = r.read()
                break
            except OSError:
                if i == 5:
                    raise
        self.pos += len(datos)
        return datos

    def readinto(self, b):
        d = self.read(len(b))
        b[:len(d)] = d
        return len(d)


def listar(tipo: str) -> list[tuple[str, int]]:
    url = f"{BUCKET}/?list-type=2&prefix=release/{VERSION}/theme=base/type={tipo}/"
    x = urllib.request.urlopen(url, timeout=120).read().decode()
    return list(zip(re.findall(r"<Key>([^<]*)", x), map(int, re.findall(r"<Size>([^<]*)", x))))


def cruza(b) -> bool:
    return b["xmin"] <= XMAX and b["xmax"] >= XMIN and b["ymin"] <= YMAX and b["ymax"] >= YMIN


def extraer(tipo: str, subtipos: set[str]) -> list[dict]:
    salida = []
    for clave, largo in listar(tipo):
        f = pq.ParquetFile(HTTPRango(f"{BUCKET}/{clave}", largo))
        md = f.metadata
        nombres = [md.schema.column(i).path for i in range(md.num_columns)]
        ix = {n: nombres.index(f"bbox.{n}") for n in ("xmin", "xmax", "ymin", "ymax")}
        grupos = []
        for i in range(md.num_row_groups):
            s = {n: md.row_group(i).column(j).statistics for n, j in ix.items()}
            if cruza({"xmin": s["xmin"].min, "xmax": s["xmax"].max, "ymin": s["ymin"].min, "ymax": s["ymax"].max}):
                grupos.append(i)
        if not grupos:
            continue
        print(f"  {tipo}: {clave.rsplit('/', 1)[-1][:10]} {len(grupos)} bloques", flush=True)
        t = f.read_row_groups(grupos, columns=COLUMNAS).to_pylist()
        for r in t:
            if r["subtype"] not in subtipos or not cruza(r["bbox"]):
                continue
            geom = wkb.loads(r["geometry"])
            if geom.geom_type not in ("Polygon", "MultiPolygon"):
                continue
            fuentes = r["sources"] or []
            salida.append({"type": "Feature", "geometry": mapping(geom), "properties": {
                "overture_id": r["id"],
                "overture_tipo": tipo, "subtype": r["subtype"], "class": r["class"],
                "nombre": (r["names"] or {}).get("primary"),
                "wikidata": r["wikidata"],
                "osm": [s["record_id"] for s in fuentes if s.get("dataset") == "OpenStreetMap"],
                "licencias": sorted({s.get("license") or "" for s in fuentes}),
                "etiquetas": dict(r["source_tags"] or []),
            }})
    return salida


def main() -> int:
    feats = []
    for tipo, subtipos in CAPAS.items():
        feats += extraer(tipo, subtipos)
    doc = {"type": "FeatureCollection",
           "fuente": f"Overture Maps Foundation, release {VERSION}, theme=base (datos de OpenStreetMap, ODbL)",
           "url": f"{BUCKET}/release/{VERSION}/theme=base/",
           "fecha_descarga": dt.date.today().isoformat(),
           "caja": [XMIN, YMIN, XMAX, YMAX],
           "features": feats}
    SALIDA.parent.mkdir(parents=True, exist_ok=True)
    SALIDA.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{len(feats)} objetos -> {SALIDA.relative_to(RAIZ)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

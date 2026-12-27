#!/usr/bin/env python3
"""Por dónde se llega a cada humedal: puntos en una calle o camino público que pasa junto a su borde.

    pip install pyarrow shapely        # solo para este script
    python3 herramientas/accesos_zonas.py aves     # GBIF: especies y días con registros cerca de cada acceso
    python3 herramientas/accesos_zonas.py          # arma accesos_zonas.json

Por qué: un humedal de orilla puede rodear un pueblo entero. Caicaén (Calbuco) decía "0,8 km" (al borde más
cercano) y "Cómo llegar" mandaba al centro del dibujo, en la otra punta (Lucas, 27 dic 2026). Con los accesos,
los km y "Cómo llegar" usan el mismo punto.

Lee datos/procesados/zonas_aves.geojson y las calles de OpenStreetMap que publica Overture Maps
(theme=transportation, ODbL). Escribe datos/procesados/accesos_zonas.json (ODbL). Se prueba en este orden y se
queda con lo primero que aparezca:
  1. calle pública a 100 m o menos del borde; 2. a 300 m o menos;
  3. huella, sendero o camino de servicio a 100 m o menos; 4. a 300 m o menos; 5. calle pública a 1,5 km o menos.
Quedan fuera las autopistas y lo marcado como cerrado o privado. Los puntos van a 250 m o más entre sí.
Cada punto lleva el pueblo o caserío más cercano (OpenStreetMap), para decir dónde queda, y "mejor" es el acceso
con más especies anotadas en GBIF a 400 m o menos (solo la cantidad: nunca qué ave ni dónde está cada una).
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

RAIZ = Path(__file__).resolve().parent.parent
ZONAS = RAIZ / "datos" / "procesados" / "zonas_aves.geojson"
SALIDA = RAIZ / "datos" / "procesados" / "accesos_zonas.json"
CONTEOS = RAIZ / "datos" / "fuentes" / "gbif" / "accesos" / "conteos.json"
CACHE = RAIZ / ".cache" / "calles_osm.parquet"
PUEBLOS = RAIZ / "datos" / "fuentes" / "osm" / "pueblos_zona_piloto.json"
RADIO_AVES_M = 400
MIN_DIAS = 5  # con menos días anotados no se recomienda un acceso por sus aves
VERSION = "2026-12-16.0"
CALLE = {"primary", "secondary", "tertiary", "unclassified", "residential", "living_street", "pedestrian"}
SENDERO = {"service", "track", "footway", "path", "steps"}
PASOS = ((CALLE, 100), (CALLE, 300), (SENDERO, 100), (SENDERO, 300), (CALLE, 1500))
SEPARACION_M = 250
KX, KY = 111_320 * 0.755, 111_320  # metros por grado cerca de 41° sur


def cerrada(restricciones) -> bool:
    """Cerrada para todos (no cuenta un sentido único ni una prohibición para un solo tipo de vehículo)."""
    for r in restricciones or []:
        cuando = r.get("when") or {}
        if r.get("access_type") == "denied" and not any(cuando.get(k) for k in ("heading", "mode", "vehicle", "during")):
            return True
        if "as_private" in (cuando.get("recognized") or []):
            return True
    return False


def separar(puntos: list[tuple[float, float]], metros: float = SEPARACION_M) -> list[tuple[float, float]]:
    """Deja puntos a `metros` o más entre sí, partiendo por el primero."""
    quedan: list[tuple[float, float]] = []
    for x, y in puntos:
        if all(((x - a) * KX) ** 2 + ((y - b) * KY) ** 2 >= metros ** 2 for a, b in quedan):
            quedan.append((x, y))
    return quedan


def clave(punto) -> str:
    return f"{punto[0]},{punto[1]}"


def elegir_mejor(puntos: list, conteos: dict) -> list | None:
    """El acceso con más especies anotadas cerca, si tiene al menos MIN_DIAS días de registros."""
    con = [(conteos[clave(p)]["especies"], conteos[clave(p)]["dias"], p) for p in puntos if clave(p) in conteos]
    con = [c for c in con if c[1] >= MIN_DIAS]
    return max(con, key=lambda c: c[:2])[2] if con else None


def pueblo_cercano(punto, pueblos: list) -> str | None:
    # "Condominio Lorena" o "Loteo San Andrés" no ayudan a ubicarse.
    pueblos = [u for u in pueblos if not re.match(r"(Condominio|Loteo|Parcelaci[oó]n)\b", u[2], re.I)]
    if not pueblos:
        return None
    return min(pueblos, key=lambda u: ((u[0] - punto[0]) * KX) ** 2 + ((u[1] - punto[1]) * KY) ** 2)[2]


def contar_aves() -> int:
    """Una consulta por acceso; se puede cortar y seguir. GBIF devuelve conteos, no puntos."""
    import calcular_presencia as cp
    zonas = json.loads(SALIDA.read_text(encoding="utf-8"))["zonas"]
    hechos = json.loads(CONTEOS.read_text(encoding="utf-8"))["accesos"] if CONTEOS.exists() else {}
    CONTEOS.parent.mkdir(parents=True, exist_ok=True)

    def guardar():
        CONTEOS.write_text(json.dumps({"consulta": cp.API, "radio_m": RADIO_AVES_M, "desde": 2010,
                                       "licencias": cp.LICENCIAS, "accesos": dict(sorted(hechos.items()))},
                                      ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    pendientes = [p for z in zonas.values() for p in z["puntos"] if clave(p) not in hechos]
    for n, p in enumerate(pendientes):
        pares = [("classKey", 212), ("occurrenceStatus", "PRESENT"), ("hasGeospatialIssue", "false"),
                 ("geoDistance", f"{p[1]},{p[0]},{RADIO_AVES_M}m"), ("year", "2010,*"), ("limit", 0),
                 ("facet", "speciesKey"), ("facet", "eventDate"), ("facetLimit", 5000)]
        pares += [("license", x) for x in cp.LICENCIAS] + [("basisOfRecord", x) for x in cp.TIPOS]
        d = cp.pedir(cp.API + "?" + urllib.parse.urlencode(pares))
        especies, dias = 0, set()
        for f in d["facets"]:
            if f["field"] == "SPECIES_KEY":
                especies = len(f["counts"])
            else:
                dias = {c["name"][:10] for c in f["counts"]}
        hechos[clave(p)] = {"registros": d["count"], "especies": especies, "dias": len(dias)}
        if n % 25 == 0:
            guardar()
            print(n, "de", len(pendientes), flush=True)
        time.sleep(0.3)
    guardar()
    return 0


def bajar_pueblos() -> list:
    """Pueblos y caseríos de OpenStreetMap: [longitud, latitud, nombre]."""
    if PUEBLOS.exists():
        return json.loads(PUEBLOS.read_text(encoding="utf-8"))["pueblos"]
    import descargar_osm_zonas as osm
    import pyarrow.parquet as pq
    url = f"{osm.BUCKET}/?list-type=2&prefix=release/{VERSION}/theme=divisions/type=division/"
    lista = urllib.request.urlopen(url, timeout=120).read().decode()
    pueblos = []
    for k, largo in zip(re.findall(r"<Key>([^<]*)", lista), map(int, re.findall(r"<Size>([^<]*)", lista))):
        f = pq.ParquetFile(osm.HTTPRango(f"{osm.BUCKET}/{k}", largo))
        md = f.metadata
        nombres = [md.schema.column(i).path for i in range(md.num_columns)]
        for i in range(md.num_row_groups):
            s = {n: md.row_group(i).column(nombres.index(f"bbox.{n}")).statistics for n in ("xmin", "xmax", "ymin", "ymax")}
            if not osm.cruza({n: s[n].min if n.endswith("min") else s[n].max for n in s}):
                continue
            for r in f.read_row_group(i, columns=["names", "subtype", "country", "bbox", "sources"]).to_pylist():
                if (r["country"] == "CL" and r["subtype"] == "locality" and osm.cruza(r["bbox"])
                        and all(x["dataset"] == "OpenStreetMap" for x in r["sources"])):
                    pueblos.append([round(r["bbox"]["xmin"], 5), round(r["bbox"]["ymin"], 5), r["names"]["primary"]])
    PUEBLOS.write_text(json.dumps({"fuente": f"OpenStreetMap vía Overture Maps, release {VERSION}, theme=divisions (ODbL 1.0)",
                                   "pueblos": sorted(pueblos)}, ensure_ascii=False) + "\n", encoding="utf-8")
    return pueblos


def bajar_calles():
    """Calles de la zona piloto (se guardan en .cache/, que no se sube)."""
    import descargar_osm_zonas as osm
    import pyarrow as pa
    import pyarrow.compute as pc
    import pyarrow.parquet as pq
    if CACHE.exists():
        return pq.read_table(CACHE)
    url = f"{osm.BUCKET}/?list-type=2&prefix=release/{VERSION}/theme=transportation/type=segment/"
    lista = urllib.request.urlopen(url, timeout=120).read().decode()
    archivos = list(zip(re.findall(r"<Key>([^<]*)", lista), map(int, re.findall(r"<Size>([^<]*)", lista))))
    lados = ("xmin", "xmax", "ymin", "ymax")

    def abrir(clave, largo):
        return pq.ParquetFile(osm.HTTPRango(f"{osm.BUCKET}/{clave}", largo))

    def bloques(a):
        md = abrir(*a).metadata
        nombres = [md.schema.column(i).path for i in range(md.num_columns)]
        ix = {n: nombres.index(f"bbox.{n}") for n in lados}
        salida = []
        for i in range(md.num_row_groups):
            s = {n: md.row_group(i).column(j).statistics for n, j in ix.items()}
            if osm.cruza({n: s[n].min if n.endswith("min") else s[n].max for n in lados}):
                salida.append((*a, i))
        return salida

    def leer(b):
        t = abrir(b[0], b[1]).read_row_group(b[2], columns=["geometry", "class", "subtype", "bbox", "access_restrictions"])
        c = t["bbox"].combine_chunks()
        return t.filter(pc.and_(
            pc.and_(pc.less_equal(c.field("xmin"), osm.XMAX), pc.greater_equal(c.field("xmax"), osm.XMIN)),
            pc.and_(pc.less_equal(c.field("ymin"), osm.YMAX), pc.greater_equal(c.field("ymax"), osm.YMIN))))

    with ThreadPoolExecutor(12) as e:
        todos = [b for bs in e.map(bloques, archivos) for b in bs]
    with ThreadPoolExecutor(4) as e:
        tabla = pa.concat_tables(list(e.map(leer, todos)))
    CACHE.parent.mkdir(exist_ok=True)
    pq.write_table(tabla, CACHE)
    return tabla


def main() -> int:
    from shapely import STRtree, wkb
    from shapely.affinity import scale
    from shapely.geometry import Point, shape

    def plano(g):
        return scale(g, KX, KY, origin=(0, 0))

    calles = {"calle": [], "sendero": []}
    for r in bajar_calles().to_pylist():
        tipo = "calle" if r["class"] in CALLE else "sendero" if r["class"] in SENDERO else None
        if r["subtype"] == "road" and tipo and not cerrada(r["access_restrictions"]):
            calles[tipo].append(plano(wkb.loads(r["geometry"])))
    arboles = {t: STRtree(gs) for t, gs in calles.items()}
    accesos, sin = {}, []
    pueblos = bajar_pueblos()
    conteos = json.loads(CONTEOS.read_text(encoding="utf-8"))["accesos"] if CONTEOS.exists() else {}
    for f in json.loads(ZONAS.read_text(encoding="utf-8"))["features"]:
        p = f["properties"]
        if p["tipo"] != "humedal":
            continue
        zona = plano(shape(f["geometry"])).buffer(0)
        for clases, metros in PASOS:
            tipo = "calle" if clases is CALLE else "sendero"
            franja = zona.buffer(metros)
            puntos = []
            for i in arboles[tipo].query(franja, predicate="intersects"):
                corte = calles[tipo][i].intersection(franja)
                for linea in getattr(corte, "geoms", [corte]):
                    puntos += [(x / KX, y / KY) for x, y in linea.segmentize(60).coords]
            if puntos:
                # Primero los puntos más pegados al borde.
                puntos.sort(key=lambda c: (round(zona.distance(Point(c[0] * KX, c[1] * KY))), c))
                if metros == 1500:
                    puntos = puntos[:1]
                puntos = [[round(x, 5), round(y, 5)] for x, y in separar(puntos)]
                mejor = elegir_mejor(puntos, conteos)
                accesos[p["id"]] = {"tipo": tipo, "a_menos_de_m": metros, "puntos": puntos,
                                    "cerca_de": [pueblo_cercano(a, pueblos) for a in puntos],
                                    "mejor": {"punto": mejor, "aves": conteos[clave(mejor)]["especies"],
                                              "dias": conteos[clave(mejor)]["dias"]} if mejor else None}
                break
        else:
            sin.append(p["nombre"])
    doc = {"fuente": f"OpenStreetMap vía Overture Maps, release {VERSION}, temas transportation y divisions (ODbL 1.0). \"mejor\": conteos de GBIF (CC0 y CC BY 4.0)",
           "zonas": dict(sorted(accesos.items()))}
    SALIDA.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(accesos)} humedales con acceso; sin acceso: {', '.join(sin) or 'ninguno'}")
    return 0


if __name__ == "__main__":
    sys.exit(contar_aves() if sys.argv[1:] == ["aves"] else main())

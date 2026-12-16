#!/usr/bin/env python3
"""Humedales, santuarios y otras zonas para ver aves en la zona piloto
(La Araucanía, Los Ríos y Los Lagos), desde OpenStreetMap.

    python3 herramientas/procesar_zonas_aves.py

Lee datos/fuentes/osm/overture_osm_zona_piloto.geojson (lo baja
herramientas/descargar_osm_zonas.py, sin editar) y escribe
datos/procesados/zonas_aves.geojson con el mismo formato de lugares.geojson,
más los campos de OpenStreetMap. Ese archivo queda bajo licencia ODbL.

Reglas (detalle y razones en docs/ZONAS_AVES.md):
  1. Entra un humedal con nombre (natural=wetland o "Humedal ..." protegido),
     un santuario de la naturaleza, un sitio Ramsar o de la Red Hemisférica de
     Reservas para Aves Playeras (RHRAP), un área pública protegida (parque,
     reserva o monumento nacional, bien nacional protegido, área marina
     costera protegida) o un área privada conocida (con ficha en Wikidata).
  2. No entran: territorios y espacios costeros indígenas (ECMPO), reservas
     de la biósfera (son enormes y se superponen), reservas marinas de
     cultivo, ni áreas privadas sin ficha en Wikidata (no sabemos si se
     pueden visitar).
  3. Solo la zona piloto (la región se saca del mapa base de Natural Earth).
  4. Si la mitad o más del área ya está en lugares.geojson (SNASPE), no entra.
  5. Partes con el mismo nombre se juntan. Si un área nueva queda en un 80 %
     o más dentro de otra área nueva más grande, se junta con esa.
  6. Mínimo 2 hectáreas.

Solo biblioteca estándar.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import procesar_snaspe as ps  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "datos" / "fuentes" / "osm" / "overture_osm_zona_piloto.geojson"
SALIDA = RAIZ / "datos" / "procesados" / "zonas_aves.geojson"
LUGARES = RAIZ / "datos" / "procesados" / "lugares.geojson"
MAPA_BASE = RAIZ / "datos" / "procesados" / "mapa_base_chile.geojson"

REGIONES = {"La Araucanía": "Región de La Araucanía", "Los Ríos": "Región de Los Ríos",
            "Los Lagos": "Región de Los Lagos"}
MIN_HA = 2.0
TOLERANCIA = 0.0003  # grados (~30 m): los humedales son chicos
YA_EN_SNASPE = 0.5
DENTRO_DE_OTRA = 0.8

PUBLICAS = re.compile(
    r"parque nacional|reserva nacional|monumento natural|santuario|humedal|ramsar|rhrap|whsrn|"
    r"bien nacional protegido|área marina|area marina", re.IGNORECASE)
NO_ENTRAN = re.compile(r"biósfera|biosfera|reserva marina|pueblos originarios|ecmpo|comunidad ind", re.IGNORECASE)
HUMEDAL_NOMBRE = re.compile(r"^(humedal|humedales|vegas?|mall[ií]n|ci[ée]naga|laguna|el juncal|playa)\b", re.IGNORECASE)
NOMBRES_BASURA = {"humedal", "sn", "humedal de altura", "pozo de lastre"}
ETIQUETAS_GUARDADAS = ("protection_title", "protect_class", "designation", "wetland", "operator",
                       "website", "wikipedia", "leisure", "boundary", "natural", "access")


def sin_plural(nombre: str) -> str:
    """Nombre normalizado sin eses ("Islote de Puñihuil" = "Islotes de Puñihuil")."""
    return ps._norm(nombre).replace("s", "")


def poligonos(geom: dict) -> list[list[list[tuple[float, float]]]]:
    pols = [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]
    return [[[tuple(p) for p in anillo] for anillo in pol] for pol in pols]


def area_ha(pols) -> float:
    return sum(ps.area_ha(pol[0]) - sum(ps.area_ha(h) for h in pol[1:]) for pol in pols)


def caja(pols):
    xs = [x for pol in pols for x, _ in pol[0]]
    ys = [y for pol in pols for _, y in pol[0]]
    return min(xs), min(ys), max(xs), max(ys)


def muestra(pols, n: int = 15) -> list[tuple[float, float]]:
    """Puntos de una grilla que caen dentro del área (para medir superposición)."""
    x0, y0, x1, y1 = caja(pols)
    pts = []
    for i in range(n):
        for j in range(n):
            p = (x0 + (i + 0.5) * (x1 - x0) / n, y0 + (j + 0.5) * (y1 - y0) / n)
            if any(ps.punto_en_poligono(p, pol) for pol in pols):
                pts.append(p)
    if not pts:
        pts = [ps.punto_representativo(max(pols, key=lambda q: ps.area_ha(q[0])))]
    return pts


def fraccion_dentro(pts, otros_pols, otra_caja) -> float:
    x0, y0, x1, y1 = otra_caja
    dentro = sum(1 for p in pts if x0 <= p[0] <= x1 and y0 <= p[1] <= y1
                 and any(ps.punto_en_poligono(p, pol) for pol in otros_pols))
    return dentro / len(pts)


def clasificar(props: dict) -> tuple[str, str] | None:
    """(tipo, categoria) o None si no entra (reglas 1 y 2)."""
    nombre = (props["nombre"] or "").strip()
    et = props["etiquetas"]
    titulo = et.get("protection_title") or ""
    texto = f"{nombre} {titulo} {et.get('designation', '')}"
    if not nombre or nombre.lower() in NOMBRES_BASURA:
        return None
    if props["subtype"] == "wetland":
        if not HUMEDAL_NOMBRE.match(nombre):
            return None
        return "humedal", "Humedal"
    if props["class"] == "aboriginal_land" or NO_ENTRAN.search(texto):
        return None
    if not (PUBLICAS.search(texto) or props["wikidata"]):
        return None
    n = texto.lower()
    if "ramsar" in n:
        cat = "Sitio Ramsar"
    elif "rhrap" in n or "whsrn" in n:
        cat = "Sitio de la Red Hemisférica de Reservas para Aves Playeras"
    elif "humedal urbano" in n or "humedales urbanos" in n:
        cat = "Humedal urbano"
    elif "santuario" in n:
        cat = "Santuario de la Naturaleza"
    elif "parque nacional" in n:
        cat = "Parque Nacional"
    elif "reserva nacional" in n:
        cat = "Reserva Nacional"
    elif "monumento natural" in n:
        cat = "Monumento Natural"
    elif "bien nacional protegido" in n:
        cat = "Bien Nacional Protegido"
    elif "área marina" in n or "area marina" in n:
        cat = "Área Marina Costera Protegida"
    else:
        cat = "Área protegida privada"
    if re.search(r"humedal|ramsar|rhrap|whsrn|turbera", n) or et.get("wetland"):
        tipo = "humedal"
    elif cat == "Parque Nacional":
        tipo = "parque"
    elif cat == "Reserva Nacional":
        tipo = "reserva"
    elif cat == "Monumento Natural":
        tipo = "monumento"
    else:
        tipo = "otro"
    return tipo, cat


def cargar_regiones():
    base = json.loads(MAPA_BASE.read_text(encoding="utf-8"))["features"]
    return [(REGIONES[f["properties"]["nombre"]], poligonos(f["geometry"]))
            for f in base if f["properties"]["capa"] == "region" and f["properties"]["nombre"] in REGIONES], \
        [poligonos(f["geometry"]) for f in base
         if (f["properties"]["capa"] == "region" and f["properties"]["nombre"] not in REGIONES)
         or f["properties"]["capa"] == "pais"]


def region_de(pols, regiones, otras) -> str | None:
    """Región piloto que contiene más vértices del área; None si queda fuera."""
    centro = ps.punto_representativo(max(pols, key=lambda q: ps.area_ha(q[0])))
    for nombre, rp in regiones:
        if any(ps.punto_en_poligono(centro, q) for q in rp):
            return nombre
    if any(ps.punto_en_poligono(centro, q) for o in otras for q in o):
        return None
    votos: dict[str, int] = {}
    fuera = 0
    pts = [p for pol in pols for p in pol[0][:: max(1, len(pol[0]) // 30)]]
    for p in pts:
        for nombre, rp in regiones:
            if any(ps.punto_en_poligono(p, q) for q in rp):
                votos[nombre] = votos.get(nombre, 0) + 1
                break
        else:
            if any(ps.punto_en_poligono(p, q) for o in otras for q in o):
                fuera += 1
    if not votos and not fuera:
        # En la costa el mapa base (1:10 millones) es grueso: se usa la región más cercana.
        cx = sum(x for x, _ in pts) / len(pts)
        cy = sum(y for _, y in pts) / len(pts)
        dist, nombre = min((min((x - cx) ** 2 + (y - cy) ** 2 for q in rp for x, y in q[0]), n)
                           for n, rp in regiones)
        cerca_otra = min(((x - cx) ** 2 + (y - cy) ** 2 for o in otras for q in o for x, y in q[0]))
        return nombre if dist ** 0.5 <= 0.3 and dist < cerca_otra else None
    if not votos or fuera > max(votos.values()):
        return None
    return max(votos, key=votos.get)


def simplificar(pols):
    salida = []
    for pol in pols:
        ext = ps.simplificar_valido(ps.cerrar(pol[0]), TOLERANCIA)
        if not ext:
            continue
        if ps.area_con_signo(ext) < 0:  # RFC 7946: exterior antihorario
            ext = ext[::-1]
        agujeros = []
        for h in pol[1:]:
            s = ps.simplificar_valido(ps.cerrar(h), TOLERANCIA)
            if s and ps.area_ha(s) >= 0.5:
                agujeros.append(s[::-1] if ps.area_con_signo(s) > 0 else s)
        salida.append([ext] + agujeros)
    return salida


def procesar() -> tuple[dict, dict]:
    fuente = json.loads(ENTRADA.read_text(encoding="utf-8"))
    regiones, otras = cargar_regiones()
    snaspe = [(f["properties"], poligonos(f["geometry"]))
              for f in json.loads(LUGARES.read_text(encoding="utf-8"))["features"]]
    snaspe = [(p, pols, caja(pols)) for p, pols in snaspe]
    nombres_snaspe = {sin_plural(p["nombre"]) for p, _, _ in snaspe}
    informe: dict[str, list[str]] = {"fuera_de_reglas": [], "fuera_de_zona": [], "ya_en_snaspe": [],
                                     "muy_chicos": [], "juntados": []}

    # Reglas 1, 2 y 5 (mismo nombre): agrupar por nombre.
    grupos: dict[str, dict] = {}
    for f in fuente["features"]:
        p = f["properties"]
        c = clasificar(p)
        if not c:
            if p["nombre"]:
                informe["fuera_de_reglas"].append(p["nombre"])
            continue
        clave = ps._norm(p["nombre"])
        g = grupos.setdefault(clave, {"nombre": p["nombre"].strip(), "tipo": c[0], "categoria": c[1],
                                      "pols": [], "osm": [], "wikidata": None, "etiquetas": {}})
        g["pols"] += poligonos(f["geometry"])
        g["osm"] += p["osm"]
        g["wikidata"] = g["wikidata"] or p["wikidata"]
        for k in ETIQUETAS_GUARDADAS:
            if p["etiquetas"].get(k) and k not in g["etiquetas"]:
                g["etiquetas"][k] = p["etiquetas"][k]
        if c[0] == "humedal":  # si alguna parte es humedal, el lugar es humedal
            g["tipo"] = "humedal"

    candidatos = []
    for g in grupos.values():
        # Islotes sueltos de menos de media hectárea no aportan.
        g["pols"] = [q for q in g["pols"] if ps.area_ha(q[0]) >= 0.5] or g["pols"]
        g["ha"] = area_ha(g["pols"])
        if g["ha"] < MIN_HA:
            informe["muy_chicos"].append(g["nombre"])
            continue
        region = region_de(g["pols"], regiones, otras)
        if not region:
            informe["fuera_de_zona"].append(g["nombre"])
            continue
        g["region"] = region
        g["caja"] = caja(g["pols"])
        g["muestra"] = muestra(g["pols"])
        if sin_plural(g["nombre"]) in nombres_snaspe or any(
                fraccion_dentro(g["muestra"], pols, cj) >= YA_EN_SNASPE for _, pols, cj in snaspe):
            informe["ya_en_snaspe"].append(g["nombre"])
            continue
        candidatos.append(g)

    # Regla 5: áreas nuevas casi enteras dentro de otra nueva más grande.
    candidatos.sort(key=lambda g: -g["ha"])
    quedan: list[dict] = []
    for g in candidatos:
        madre = next((m for m in quedan if fraccion_dentro(g["muestra"], m["pols"], m["caja"]) >= DENTRO_DE_OTRA), None)
        if madre:
            madre.setdefault("incluye", []).append(g["nombre"])
            madre["osm"] += g["osm"]
            informe["juntados"].append(f"{g['nombre']} → {madre['nombre']}")
            continue
        quedan.append(g)

    ids_snaspe = {p["id"] for p, _, _ in snaspe}
    features = []
    for g in sorted(quedan, key=lambda g: (g["region"], g["nombre"])):
        pols = simplificar(g["pols"])
        if not pols:
            continue
        id_ = ps.slug(g["nombre"])
        if id_ in ids_snaspe:
            id_ += "-osm"
        principal = max(pols, key=lambda q: ps.area_ha(q[0]))
        centro = ps.punto_representativo(principal)
        geom = ({"type": "Polygon", "coordinates": [[list(p) for p in a] for a in pols[0]]} if len(pols) == 1
                else {"type": "MultiPolygon", "coordinates": [[[list(p) for p in a] for a in q] for q in pols]})
        props = {
            "id": id_, "nombre": g["nombre"], "tipo": g["tipo"], "categoria_fuente": g["categoria"],
            "nombre_fuente": g["nombre"], "region": g["region"], "superficie_ha": None,
            "superficie_calculada_ha": round(area_ha(pols), 1),
            "centro": [round(centro[0], 5), round(centro[1], 5)],
            "fuente": "OpenStreetMap",
            "osm": sorted(set(g["osm"])), "wikidata": g["wikidata"],
            "etiquetas_osm": g["etiquetas"],
        }
        if g.get("incluye"):
            props["incluye"] = sorted(g["incluye"])
        features.append({"type": "Feature", "properties": props, "geometry": geom})

    ids = [f["properties"]["id"] for f in features]
    assert len(ids) == len(set(ids)), "ids repetidos"
    doc = {
        "type": "FeatureCollection",
        "fuente": {
            "nombre": "OpenStreetMap (vía Overture Maps, " + fuente["fuente"].split(",")[1].strip() + ")",
            "licencia": "ODbL 1.0", "licencia_url": "https://opendatacommons.org/licenses/odbl/1-0/",
            "atribucion": "© Colaboradores de OpenStreetMap, Overture Maps Foundation",
            "url": "https://www.openstreetmap.org/copyright",
            "fecha_descarga": fuente["fecha_descarga"],
        },
        "features": features,
    }
    return doc, informe


def main() -> int:
    doc, informe = procesar()
    SALIDA.write_text(json.dumps(doc, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    from collections import Counter
    print(f"{len(doc['features'])} zonas -> {SALIDA.relative_to(RAIZ)}")
    print("  por tipo:", dict(Counter(f["properties"]["tipo"] for f in doc["features"])))
    print("  por región:", dict(Counter(f["properties"]["region"] for f in doc["features"])))
    for k, v in informe.items():
        print(f"  {k}: {len(v)}")
    (RAIZ / "datos" / "revision" / "zonas_aves_informe.json").write_text(
        json.dumps(informe, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())

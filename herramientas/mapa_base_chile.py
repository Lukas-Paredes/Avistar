"""Mapa base de Chile, liviano y sin internet.

Arma `datos/procesados/mapa_base_chile.geojson` desde Natural Earth (dominio
público): las 16 regiones de Chile, los países vecinos y los lagos grandes.
La app lo usa como fondo cuando no hay señal (en vez de un color liso).

Idea traída del proyecto de cartografía costera de Lucas: la geografía de
fondo va DENTRO de la app, nunca se pide a un servidor.

Uso (los tres archivos se bajan del repositorio oficial de Natural Earth,
https://github.com/nvkelso/natural-earth-vector, carpeta geojson/):

    python3 herramientas/mapa_base_chile.py \
        ne_10m_admin_1_states_provinces.geojson \
        ne_10m_admin_0_countries.geojson \
        ne_10m_lakes.geojson \
        datos/procesados/mapa_base_chile.geojson

Solo biblioteca estándar.
"""
import json
import math
import sys

VECINOS = {"ARG", "BOL", "PER"}
# Caja de Chile continental con un margen (lon oeste, lat sur, lon este, lat norte).
CAJA = (-81.0, -56.5, -64.0, -17.0)
TOLERANCIA = 0.01  # grados (~1 km): suficiente para ver el país entero o una región
DECIMALES = 3      # ~100 m
AREA_MINIMA = 0.0004  # grados²: islotes más chicos que ~2 x 2 km no se dibujan


def _dist_segmento(p, a, b):
    (x, y), (x1, y1), (x2, y2) = p, a, b
    dx, dy = x2 - x1, y2 - y1
    if dx == 0 and dy == 0:
        return math.hypot(x - x1, y - y1)
    t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))


def simplificar(puntos, tol):
    """Douglas-Peucker sin recursión (los anillos de la costa chilena son largos)."""
    if len(puntos) < 3:
        return list(puntos)
    guardar = [False] * len(puntos)
    guardar[0] = guardar[-1] = True
    pila = [(0, len(puntos) - 1)]
    while pila:
        i, j = pila.pop()
        mayor, idx = 0.0, None
        for k in range(i + 1, j):
            d = _dist_segmento(puntos[k], puntos[i], puntos[j])
            if d > mayor:
                mayor, idx = d, k
        if idx is not None and mayor > tol:
            guardar[idx] = True
            pila.append((i, idx))
            pila.append((idx, j))
    return [p for p, g in zip(puntos, guardar) if g]


def area(anillo):
    return abs(sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(anillo, anillo[1:]))) / 2


def limpiar_anillo(anillo):
    r = simplificar(anillo, TOLERANCIA)
    r = [[round(x, DECIMALES), round(y, DECIMALES)] for x, y in r]
    sin_repetidos = [r[0]] + [p for a, p in zip(r, r[1:]) if p != a]
    if sin_repetidos[0] != sin_repetidos[-1]:
        sin_repetidos.append(sin_repetidos[0])
    if len(sin_repetidos) < 4 or area(sin_repetidos) < AREA_MINIMA:
        return None
    return sin_repetidos


def limpiar_geometria(geom):
    """Devuelve un MultiPolygon simplificado, o None si no queda nada."""
    poligonos = geom["coordinates"] if geom["type"] == "MultiPolygon" else [geom["coordinates"]]
    salida = []
    for pol in poligonos:
        exterior = limpiar_anillo(pol[0])
        if exterior is None:
            continue
        hoyos = [h for h in (limpiar_anillo(a) for a in pol[1:]) if h]
        salida.append([exterior] + hoyos)
    return {"type": "MultiPolygon", "coordinates": salida} if salida else None


def toca_caja(geom):
    w, s, e, n = CAJA
    for pol in geom["coordinates"]:
        for x, y in pol[0]:
            if w <= x <= e and s <= y <= n:
                return True
    return False


def armar(regiones, paises, lagos):
    features = []
    for f in regiones["features"]:
        p = f["properties"]
        if p.get("adm0_a3") != "CHL":
            continue
        g = limpiar_geometria(f["geometry"])
        if g:
            features.append({"type": "Feature",
                             "properties": {"capa": "region", "nombre": p.get("name_es") or p["name"],
                                            "codigo": p.get("iso_3166_2")},
                             "geometry": g})
    for f in paises["features"]:
        p = f["properties"]
        if p.get("ADM0_A3") not in VECINOS:
            continue
        g = limpiar_geometria(f["geometry"])
        if g:
            features.append({"type": "Feature",
                             "properties": {"capa": "pais", "nombre": p.get("NAME_ES") or p["NAME"]},
                             "geometry": g})
    for f in lagos["features"]:
        g = limpiar_geometria(f["geometry"])
        if g and toca_caja(g):
            features.append({"type": "Feature",
                             "properties": {"capa": "lago", "nombre": f["properties"].get("name") or ""},
                             "geometry": g})
    return {"type": "FeatureCollection", "features": features}


def main(argv):
    if len(argv) != 5:
        print(__doc__)
        return 2
    leer = lambda r: json.load(open(r, encoding="utf-8"))
    base = armar(leer(argv[1]), leer(argv[2]), leer(argv[3]))
    with open(argv[4], "w", encoding="utf-8") as s:
        json.dump(base, s, ensure_ascii=False, separators=(",", ":"))
        s.write("\n")
    cuenta = {}
    for f in base["features"]:
        cuenta[f["properties"]["capa"]] = cuenta.get(f["properties"]["capa"], 0) + 1
    print(f"Listo: {argv[4]} · {cuenta}")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

#!/usr/bin/env python3
"""Tarea 4: qué aves hay en cada lugar y en qué meses.

    python3 herramientas/calcular_presencia.py descargar   # pide conteos a GBIF (necesita internet)
    python3 herramientas/calcular_presencia.py rescatar    # aves que GBIF dejó sin especie (tiuque y otras)
    python3 herramientas/calcular_presencia.py armar       # arma presencia.json y completa especies.json
    python3 herramientas/calcular_presencia.py resumen     # 10 lugares con más especies y ejemplos

Cómo funciona (detalle en docs/PRESENCIA.md):

1. Para cada lugar de lugares.geojson se pregunta a la API de GBIF cuántos
   registros de aves hay dentro del polígono, mes por mes y especie por especie
   (solo bases con licencia CC0 o CC BY 4.0, solo observaciones desde el año
   2000). GBIF devuelve conteos, no puntos: ninguna coordenada de un registro
   entra al repositorio ni a la app.
2. Con los conteos se da una nota por mes: "muy_probable", "a_veces" o "rara".
3. Con los conteos de todo Chile por mes se llenan meses_presente, estatus y
   migratoria de cada especie en especies.json.

Solo biblioteca estándar.
"""

from __future__ import annotations

import concurrent.futures as cf
import json
import math
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import descargar_especies as de  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
LUGARES = RAIZ / "datos" / "procesados" / "lugares.geojson"
ESPECIES = RAIZ / "datos" / "procesados" / "especies.json"
PRESENCIA = RAIZ / "datos" / "procesados" / "presencia.json"
CARPETA = de.FUENTES / "gbif" / "presencia"
CONTEO_LUGARES = CARPETA / "lugares.json"
CONTEO_CHILE = CARPETA / "meses_chile.json"
# Humedales y otras zonas de OpenStreetMap (zona piloto): mismo cálculo, conteos aparte.
ZONAS = RAIZ / "datos" / "procesados" / "zonas_aves.geojson"
CONTEO_ZONAS = CARPETA / "zonas_aves.json"
CAPAS = [(LUGARES, CONTEO_LUGARES), (ZONAS, CONTEO_ZONAS)]
# Cuidado con especies sensibles: en un lugar de menos de estas hectáreas no se
# dice que hay una especie amenazada (un humedal chico casi marca el punto exacto,
# por ejemplo una colonia donde anidan). Ver docs/ZONAS_AVES.md.
SENSIBLE_MIN_HA = 1000

API = "https://api.gbif.org/v1/occurrence/search"
# Solo licencias que permiten uso comercial (GBIF tiene tres: CC0, CC BY y CC BY-NC).
LICENCIAS = ["CC0_1_0", "CC_BY_4_0"]
# Observaciones en terreno (sin museos ni fósiles): reflejan dónde y cuándo se ven hoy.
TIPOS = ["HUMAN_OBSERVATION", "MACHINE_OBSERVATION", "OBSERVATION"]
DESDE_ANIO = 2000
# GBIF rechaza direcciones muy largas: el polígono se simplifica hasta caber.
MAX_WKT = 1700

# Aves que GBIF no reconoce: eBird les cambió el nombre y el catálogo de GBIF aún no tiene el nuevo, así que sus
# registros quedan sin especie (el tiuque entero, como género "Daptrius") y no salen al contar por especie.
# Se cuentan aparte por el nombre original de cada registro. Nombre original → nombre en especies.json.
RESCATE = CARPETA / "nombres_sin_especie.json"
SIN_ESPECIE = {
    "daptrius chimango": "Milvago chimango",
    "daptrius megalopterus": "Phalcoboenus megalopterus",
    "astur chilensis": "Accipiter chilensis",
    "botaurus involucris": "Ixobrychus involucris",
    "hesperoburhinus superciliaris": "Burhinus superciliaris",
    "anarhynchus alticola": "Charadrius alticola",
    "anarhynchus collaris": "Charadrius collaris",
    "anarhynchus falklandicus": "Charadrius falklandicus",
    "anarhynchus nivosus": "Charadrius nivosus",
}

# Reglas de la nota (ver docs/PRESENCIA.md). r = registros de la especie en ese
# lugar y mes, dividido por los de la especie más registrada ahí ese mes.
MUY_PROBABLE_R, MUY_PROBABLE_MIN = 0.30, 5
A_VECES_R, A_VECES_MIN = 0.05, 2
# meses_presente: una especie está en Chile un mes si su proporción de los
# registros de ese mes llega al 15 % de su proporción promedio del año.
MES_PRESENTE = 0.15
# "residente" solo si está los 12 meses y ningún mes baja de la mitad del promedio
# (así un ave que está todo el año pero mucho más en una estación queda sin estatus).
RESIDENTE_MIN = 0.50
MIN_REGISTROS_MESES = 50
INVIERNO = {5, 6, 7, 8}
VERANO = {11, 12, 1, 2}


# ---------------------------------------------------------------- geometría

def area_firmada(anillo: list[list[float]]) -> float:
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(anillo, anillo[1:])) / 2


def _dist_segmento(p, a, b) -> float:
    (x, y), (x1, y1), (x2, y2) = p, a, b
    dx, dy = x2 - x1, y2 - y1
    if dx == dy == 0:
        return math.hypot(x - x1, y - y1)
    t = max(0.0, min(1.0, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - (x1 + t * dx), y - (y1 + t * dy))


def simplificar(puntos: list[list[float]], tol: float) -> list[list[float]]:
    """Douglas-Peucker sin recursión."""
    if len(puntos) < 3:
        return puntos
    guardar = [False] * len(puntos)
    guardar[0] = guardar[-1] = True
    pila = [(0, len(puntos) - 1)]
    while pila:
        i, j = pila.pop()
        mejor, k = 0.0, -1
        for m in range(i + 1, j):
            d = _dist_segmento(puntos[m], puntos[i], puntos[j])
            if d > mejor:
                mejor, k = d, m
        if mejor > tol:
            guardar[k] = True
            pila += [(i, k), (k, j)]
    return [p for p, g in zip(puntos, guardar) if g]


def _cruzan(a, b, c, d) -> bool:
    def o(p, q, r):
        v = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
        return (v > 0) - (v < 0)
    return o(a, b, c) * o(a, b, d) < 0 and o(c, d, a) * o(c, d, b) < 0


def se_cruza(anillo) -> bool:
    """True si dos lados no vecinos del anillo se cruzan (polígono inválido)."""
    lados = list(zip(anillo, anillo[1:]))
    for i in range(len(lados)):
        for j in range(i + 2, len(lados)):
            if i == 0 and j == len(lados) - 1:
                continue
            if _cruzan(*lados[i], *lados[j]):
                return True
    return False


def casco_convexo(puntos):
    pts = sorted({(p[0], p[1]) for p in puntos})
    if len(pts) < 3:
        return [list(p) for p in pts]

    def cruz(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
    abajo, arriba = [], []
    for p in pts:
        while len(abajo) >= 2 and cruz(abajo[-2], abajo[-1], p) <= 0:
            abajo.pop()
        abajo.append(p)
    for p in reversed(pts):
        while len(arriba) >= 2 and cruz(arriba[-2], arriba[-1], p) <= 0:
            arriba.pop()
        arriba.append(p)
    casco = abajo[:-1] + arriba[:-1]
    return [list(p) for p in casco + [casco[0]]]


def caja(anillo):
    xs, ys = [p[0] for p in anillo], [p[1] for p in anillo]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]


def _texto_anillo(anillo) -> str:
    return "(" + ",".join(f"{x:.4f} {y:.4f}" for x, y in anillo) + ")"


def wkt_simple(geometria: dict, max_largo: int = MAX_WKT) -> tuple[str, float]:
    """WKT del borde exterior, simplificado hasta caber en max_largo, en sentido
    antihorario (GBIF lee un polígono horario como "todo menos esto").
    Devuelve (wkt, tolerancia en grados)."""
    if geometria["type"] == "Polygon":
        partes = [geometria["coordinates"][0]]
    else:
        partes = [p[0] for p in geometria["coordinates"]]
    # Partes más grandes primero: si hay que botar islotes, se botan los más chicos.
    partes = sorted(partes, key=lambda a: -abs(area_firmada(a)))
    tol = 0.0002
    while True:
        anillos = []
        for a in partes:
            s = simplificar(a, tol)
            if len(s) < 4 or abs(area_firmada(s)) == 0:
                continue  # islote que desaparece a esta escala
            if area_firmada(s) < 0:
                s = s[::-1]
            anillos.append(s)
        if not anillos:
            anillos = [caja(partes[0])]
        if sum(len(a) for a in anillos) * 16 > max_largo:  # aún no cabe: no vale la pena revisar
            tol *= 1.5
            continue
        # Si el borde simplificado se cruza consigo mismo, GBIF lo rechaza: se usa su contorno convexo.
        anillos = [casco_convexo(a)[::-1] if se_cruza(a) else a for a in anillos]
        anillos = [a if area_firmada(a) > 0 else a[::-1] for a in anillos]
        if len(anillos) == 1:
            wkt = "POLYGON(" + _texto_anillo(anillos[0]) + ")"
        else:
            wkt = "MULTIPOLYGON(" + ",".join("(" + _texto_anillo(a) + ")" for a in anillos) + ")"
        if len(wkt) <= max_largo:
            return wkt, tol
        tol *= 1.5


# ---------------------------------------------------------------- descarga

def parametros(mes: int, geometria: str | list[str] | None = None) -> list[tuple[str, str | int]]:
    p: list[tuple[str, str | int]] = [
        ("classKey", de.CLASE_AVES_GBIF), ("occurrenceStatus", "PRESENT"),
        ("hasGeospatialIssue", "false"), ("year", f"{DESDE_ANIO},*"), ("month", mes),
        ("limit", 0), ("facet", "speciesKey"), ("facetLimit", 2000)]
    p += [("license", x) for x in LICENCIAS] + [("basisOfRecord", t) for t in TIPOS]
    if isinstance(geometria, str):
        geometria = [geometria]
    # Varias geometrías = "dentro de cualquiera" (un registro cuenta una vez).
    p += [("geometry", g) for g in geometria] if geometria else [("country", "CL")]
    return p


def pedir(url: str, intentos: int = 10) -> dict:
    """Como de.pedir_json, pero ante 429 (GBIF pide ir más lento) espera poco y
    reintenta; un 400 (geometría rechazada) no se reintenta."""
    req = urllib.request.Request(url, headers={"User-Agent": de.AGENTE, "Accept": "application/json"})
    for n in range(intentos):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return json.loads(r.read())
        except urllib.error.HTTPError as e:
            if e.code == 400 or n == intentos - 1:
                raise
            time.sleep(min(60, 5 * (n + 1)))
        except OSError:
            if n == intentos - 1:
                raise
            time.sleep(5 * (n + 1))
    raise RuntimeError("inalcanzable")


def contar(mes: int, geometria: str | list[str] | None = None) -> dict:
    time.sleep(0.5)  # una consulta a la vez y con pausa: GBIF limita a quien pregunta mucho
    r = pedir(API + "?" + urllib.parse.urlencode(parametros(mes, geometria)))
    return {"total": r["count"],
            "especies": {c["name"]: c["count"] for c in (r["facets"] or [{"counts": []}])[0]["counts"]}}


def consulta_ejemplo(mes: int = 1, geometria: str = "POLYGON(...)") -> str:
    return API + "?" + urllib.parse.urlencode(parametros(mes, geometria))


def descargar() -> None:
    CARPETA.mkdir(parents=True, exist_ok=True)
    if not CONTEO_CHILE.exists():
        meses = {str(m): contar(m) for m in range(1, 13)}
        de.guardar_json(CONTEO_CHILE, {"fecha": de.hoy(), "consulta": consulta_ejemplo(1, None),
                                       "meses": meses})
        print("Chile: listo")
    for capa, conteo in CAPAS:
        if capa.exists():
            descargar_capa(capa, conteo)


def descargar_capa(capa: Path, conteo: Path) -> None:
    doc = de.leer_json(conteo) if conteo.exists() else {
        "fecha": de.hoy(), "consulta": consulta_ejemplo(), "lugares": {}}
    lugares = json.loads(capa.read_text(encoding="utf-8"))["features"]
    # Los que cayeron a la caja con una versión anterior se vuelven a pedir.
    doc["lugares"] = {k: v for k, v in doc["lugares"].items() if v["tolerancia_grados"] != -1}
    pendientes = [f for f in lugares if f["properties"]["id"] not in doc["lugares"]]

    def uno(f):
        wkt, tol = wkt_simple(f["geometry"])
        try:
            meses = {str(m): contar(m, wkt) for m in range(1, 13)}
        except urllib.error.HTTPError as e:
            if e.code != 400:
                raise
            # GBIF rechaza un multipolígono cuyas partes simplificadas se tocan:
            # se manda cada parte como geometría aparte (GBIF las une sin contar doble).
            wkt = partes_wkt(wkt)
            try:
                meses = {str(m): contar(m, wkt) for m in range(1, 13)}
            except urllib.error.HTTPError as e2:
                if e2.code != 400:
                    raise
                # Última opción: el contorno convexo de cada parte (borde un poco más amplio).
                wkt = [partes_wkt(w)[0] for w in wkt]
                tol = -2
                meses = {str(m): contar(m, wkt) for m in range(1, 13)}
        return f["properties"]["id"], {"tolerancia_grados": tol, "geometria": wkt, "meses": meses}

    with cf.ThreadPoolExecutor(1) as ex:
        for n, (id_, datos) in enumerate(ex.map(uno, pendientes), 1):
            doc["lugares"][id_] = datos
            if n % 10 == 0 or n == len(pendientes):
                de.guardar_json(conteo, doc)
                print(f"  {capa.name}: {n}/{len(pendientes)}")
    de.guardar_json(conteo, doc)


def contar_rescate(filtro: list[tuple[str, str]]) -> dict[str, dict[str, int]]:
    """{nombre original: {mes: registros sin especie}} para una zona (geometría, país o región)."""
    base = [x for x in parametros(1) if x[0] not in ("country", "month", "facet")] + filtro

    def faceta(campo: str, nombres) -> dict[str, int]:
        time.sleep(0.3)
        p = base + [("facet", campo)] + [("verbatimScientificName", n) for n in nombres]
        r = pedir(API + "?" + urllib.parse.urlencode(p))
        return {c["name"].lower(): c["count"] for c in (r["facets"] or [{"counts": []}])[0]["counts"]}

    # Pedir "daptrius chimango" también trae sus subespecies: se junta todo en el nombre de la especie.
    hay = {" ".join(n.split()[:2]) for n in faceta("verbatimScientificName", SIN_ESPECIE)}
    return {n: faceta("month", [n]) for n in sorted(hay)}


def rescatar() -> None:
    import aves_zona_piloto
    doc = de.leer_json(RESCATE) if RESCATE.exists() else {"fecha": de.hoy(), "zonas": {}}
    pedidos = {"CL": [("country", "CL")]}
    pedidos |= {gid: [("gadmGid", gid)] for gid in aves_zona_piloto.REGIONES}
    for _, conteo in CAPAS:
        for id_, c in de.leer_json(conteo)["lugares"].items():
            g = c["geometria"]
            pedidos[id_] = [("geometry", x) for x in ([g] if isinstance(g, str) else g)]
    faltan = [k for k in pedidos if k not in doc["zonas"]]
    for n, k in enumerate(faltan, 1):
        doc["zonas"][k] = contar_rescate(pedidos[k])
        if n % 10 == 0 or n == len(faltan):
            de.guardar_json(RESCATE, doc)
            print(f"  {n}/{len(faltan)}", flush=True)


def sumar_rescate(zona: str, meses: dict) -> dict:
    """Agrega a los conteos por mes de una zona los registros que GBIF dejó sin especie."""
    extra = de.leer_json(RESCATE)["zonas"].get(zona, {}) if RESCATE.exists() else {}
    return {m: {**d, "especies": {**d["especies"], **{f"nombre:{n}": pm[m] for n, pm in extra.items() if m in pm}}}
            for m, d in meses.items()}


def partes_wkt(wkt: str) -> list[str]:
    """Separa un MULTIPOLYGON en polígonos; un POLYGON inválido pasa a su contorno convexo."""
    if not wkt.startswith("MULTIPOLYGON"):
        anillo = [[float(v) for v in p.split()] for p in wkt[len("POLYGON(("):-2].split(",")]
        return ["POLYGON(" + _texto_anillo(casco_convexo(anillo)) + ")"]
    piezas = wkt[len("MULTIPOLYGON("):-1].split(")),((")
    return ["POLYGON((" + p.strip("()") + "))" for p in piezas]


def wkt_partes_mayor(geometria: dict):
    if geometria["type"] == "Polygon":
        return geometria["coordinates"][0]
    return max((p[0] for p in geometria["coordinates"]), key=lambda a: abs(area_firmada(a)))


# ---------------------------------------------------------------- cálculo

def sumar_por_id(conteo: dict[str, int], mapa: dict[str, str]) -> dict[str, int]:
    out: dict[str, int] = {}
    for k, n in conteo.items():
        if k in mapa:
            out[mapa[k]] = out.get(mapa[k], 0) + n
    return out


def nota(n: int, maximo: int) -> str | None:
    if n <= 0:
        return None
    r = n / maximo
    if r >= MUY_PROBABLE_R and n >= MUY_PROBABLE_MIN:
        return "muy_probable"
    if r >= A_VECES_R and n >= A_VECES_MIN:
        return "a_veces"
    return "rara"


def calcular_presencia(conteos: dict, mapa: dict[str, str]) -> list[dict]:
    filas = []
    for lugar in sorted(conteos):
        por_mes = [sumar_por_id(conteos[lugar]["meses"][str(m)]["especies"], mapa) for m in range(1, 13)]
        ids = sorted({i for mes in por_mes for i in mes})
        maximos = [max(mes.values(), default=0) for mes in por_mes]
        for i in ids:
            filas.append({"lugar": lugar, "especie": i,
                          "porMes": [nota(mes.get(i, 0), mx) for mes, mx in zip(por_mes, maximos)]})
    return filas


def superficies() -> dict[str, float]:
    sup = {}
    for capa, _ in CAPAS:
        if capa.exists():
            for f in json.loads(capa.read_text(encoding="utf-8"))["features"]:
                p = f["properties"]
                sup[p["id"]] = p.get("superficie_ha") or p.get("superficie_calculada_ha") or 0
    return sup


def sin_sensibles_en_lugares_chicos(filas: list[dict], especies: list[dict]) -> list[dict]:
    sensibles = {e["id"] for e in especies if e.get("sensible")}
    sup = superficies()
    return [f for f in filas if not (f["especie"] in sensibles and sup.get(f["lugar"], 0) < SENSIBLE_MIN_HA)]


def meses_y_estatus(por_mes: list[dict[str, int]], totales: list[int], id_: str):
    """Devuelve (meses_presente, estatus, motivo si quedan vacíos)."""
    n = [m.get(id_, 0) for m in por_mes]
    if sum(n) < MIN_REGISTROS_MESES:
        return None, None, (f"meses_presente: menos de {MIN_REGISTROS_MESES} registros CC0/CC BY "
                            "en GBIF desde 2000, no alcanza para saber en qué meses está")
    prop = [x / t if t else 0 for x, t in zip(n, totales)]
    promedio = sum(prop) / 12
    meses = [m for m in range(1, 13) if n[m - 1] > 0 and prop[m - 1] >= MES_PRESENTE * promedio]
    ausentes = set(range(1, 13)) - set(meses)
    if not ausentes:
        if min(prop) >= RESIDENTE_MIN * promedio:
            return meses, "residente", None
        alto = [m for m in range(1, 13) if prop[m - 1] >= promedio]
        return meses, None, ("estatus y migratoria: está todo el año, pero mucho más en algunos "
                             f"meses ({', '.join(map(str, alto))}); puede ser migratoria en parte")
    if len(ausentes) >= 3 and ausentes & INVIERNO and not ausentes & VERANO:
        return meses, "visitante_estival", None
    if len(ausentes) >= 3 and ausentes & VERANO and not ausentes & INVIERNO:
        return meses, "visitante_invernal", None
    return meses, None, ("estatus y migratoria: los meses con registros no muestran un patrón "
                         "claro (ni todo el año, ni solo verano, ni solo invierno)")


def completar_especies(especies: list[dict]) -> None:
    """Llena meses_presente, estatus y migratoria con los conteos de Chile.
    Lo llama también descargar_especies.py armar, para no perderlos al rearmar."""
    if not CONTEO_CHILE.exists():
        return
    mapa = mapa_claves_desde(especies)
    meses_doc = sumar_rescate("CL", de.leer_json(CONTEO_CHILE)["meses"])
    por_mes = [sumar_por_id(meses_doc[str(m)]["especies"], mapa) for m in range(1, 13)]
    totales = [meses_doc[str(m)]["total"] for m in range(1, 13)]
    for e in especies:
        if e.get("estatus") == "introducida":
            continue
        meses, estatus, motivo = meses_y_estatus(por_mes, totales, e["id"])
        e["meses_presente"] = meses
        e["estatus"] = estatus
        e["migratoria"] = None if estatus is None else estatus in {"visitante_estival", "visitante_invernal"}
        falt = [f for f in e["faltantes"] if not f.startswith(("meses_presente", "estatus"))]
        if motivo:
            falt.append(motivo)
            if motivo.startswith("meses_presente"):
                falt.append("estatus y migratoria: sin meses no se pueden deducir")
        e["faltantes"] = falt


def mapa_claves_desde(especies: list[dict]) -> dict[str, str]:
    gbif = de.leer_json(de.FUENTES / "gbif" / "especies.json")["especies"]
    wd = de.leer_wikidata()
    por_nombre = {e["nombre_cientifico"]: e["id"] for e in especies}
    # Nombres repetidos por taxonomía: sus registros cuentan para el ave que queda.
    import nombres_chile  # noqa: E402
    for otro, queda in nombres_chile.UNIR.items():
        if queda in por_nombre:
            por_nombre.setdefault(otro, por_nombre[queda])
    mapa, por_item = {}, {}
    for k, g in gbif.items():
        id_ = por_nombre.get(g.get("canonicalName"))
        if id_:
            mapa[k] = id_
            if wd.get(k, {}).get("item"):
                por_item[wd[k]["item"]] = id_
    for k in gbif:
        item = wd.get(k, {}).get("item")
        if k not in mapa and item in por_item:
            mapa[k] = por_item[item]
    mapa.update({f"nombre:{n}": por_nombre[c] for n, c in SIN_ESPECIE.items() if c in por_nombre})
    return mapa


def armar() -> None:
    # Solo cambia los meses y el estatus: rearmar especies.json entero traería de vuelta los cantos que la
    # auditoría descartó (auditar_cantos.py los corrige después de armarlo).
    doc = json.loads(ESPECIES.read_text(encoding="utf-8"))
    especies = doc["especies"]
    completar_especies(especies)
    de.guardar_json(ESPECIES, doc)
    conteos: dict = {}
    for capa, conteo in CAPAS:
        if conteo.exists():
            conteos.update({k: {**c, "meses": sumar_rescate(k, c["meses"])}
                            for k, c in de.leer_json(conteo)["lugares"].items()})
    filas = calcular_presencia(conteos, mapa_claves_desde(especies))
    filas = sin_sensibles_en_lugares_chicos(filas, especies)
    # La app espera una lista simple (docs/FORMATO_DATOS_APP.md); la fuente y la
    # consulta quedan en docs/LICENCIAS.md, docs/PRESENCIA.md y datos/fuentes/gbif/presencia/.
    salida = filas
    PRESENCIA.write_text("[\n" + ",\n".join(json.dumps(f, ensure_ascii=False) for f in salida) + "\n]\n",
                         encoding="utf-8")
    print(f"presencia.json: {len(filas)} filas, {len({f['lugar'] for f in filas})} lugares")


# ---------------------------------------------------------------- resumen

def resumen(ejemplos=(("parque-nacional-la-campana", 1), ("parque-nacional-vicente-perez-rosales", 1),
                      ("parque-nacional-conguillio", 7))) -> str:
    esp_ = {e["id"]: e for e in json.loads(ESPECIES.read_text(encoding="utf-8"))["especies"]}
    lug = {f["properties"]["id"]: f["properties"]
           for f in json.loads(LUGARES.read_text(encoding="utf-8"))["features"]}
    filas = json.loads(PRESENCIA.read_text(encoding="utf-8"))
    por_lugar: dict[str, list] = {}
    for f in filas:
        por_lugar.setdefault(f["lugar"], []).append(f)
    lineas = ["Los 10 lugares con más especies:"]
    for l, fs in sorted(por_lugar.items(), key=lambda x: -len(x[1]))[:10]:
        lineas.append(f"  {len(fs):4d}  {lug[l]['nombre']}")
    for l, mes in ejemplos:
        fs = por_lugar.get(l, [])
        lineas.append(f"\n{lug[l]['nombre']}, mes {mes}:")
        for clase in ("muy_probable", "a_veces", "rara"):
            nombres = sorted(esp_[f["especie"]]["nombre_comun"] or f["especie"]
                             for f in fs if f["porMes"][mes - 1] == clase)
            lineas.append(f"  {clase} ({len(nombres)}): " + ", ".join(nombres[:15])
                          + (" ..." if len(nombres) > 15 else ""))
    return "\n".join(lineas)


def main(argv: list[str]) -> int:
    paso = argv[1] if len(argv) > 1 else ""
    if paso == "descargar":
        descargar()
    elif paso == "rescatar":
        rescatar()
    elif paso == "armar":
        armar()
    elif paso == "resumen":
        print(resumen())
    else:
        print(__doc__)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

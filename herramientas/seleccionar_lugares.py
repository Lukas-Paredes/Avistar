#!/usr/bin/env python3
"""Qué lugares muestra la app y cuáles se esconden (regla de calidad).

    python3 herramientas/seleccionar_lugares.py          # arma datos/procesados/lugares_seleccion.json
    python3 herramientas/seleccionar_lugares.py resumen  # lista por región: mostrados y ocultos

Hay muchos lugares con pocos datos (humedales de 2 ha con un puñado de
registros, reservas sin visitas). Este script mira los conteos de GBIF de cada
lugar y decide cuáles mostrar, con un motivo en palabras simples. No borra nada
de lugares.geojson ni de zonas_aves.geojson: la app esconde los que dicen
"mostrar": false. Detalle de la regla en docs/LUGARES_SELECCION.md.

Solo biblioteca estándar.
"""

from __future__ import annotations

import json
import math
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))
from procesar_snaspe import punto_en_poligono  # noqa: E402

PROCESADOS = RAIZ / "datos" / "procesados"
CONTEOS = RAIZ / "datos" / "fuentes" / "gbif" / "presencia"
CAPAS = [  # (capa, conteos de GBIF, origen)
    (PROCESADOS / "lugares.geojson", CONTEOS / "lugares.json", "snaspe"),
    (PROCESADOS / "zonas_aves.geojson", CONTEOS / "zonas_aves.json", "osm"),
]
PRESENCIA = PROCESADOS / "presencia.json"
FICHAS = PROCESADOS / "lugares_fichas.json"
# Evidencia por lugar (visitas, personas, años; ver herramientas/verificar_lugares.py
# y docs/LUGARES_VERIFICADOS.md). Si el archivo no está, se usa la regla anterior.
EVIDENCIA = PROCESADOS / "lugares_evidencia.json"
CURADURIA = RAIZ / "herramientas" / "lugares_destacados.json"
SALIDA = PROCESADOS / "lugares_seleccion.json"

# Regla de calidad. "Especies frecuentes" = especies que algún mes salen
# "muy_probable" o "a_veces" en presencia.json (o sea, con varios registros, no
# una sola observación suelta).
# Parques, reservas y monumentos del Estado (SNASPE): son lugares oficiales y
# conocidos; basta con que tengan datos suficientes.
SNASPE_MIN_FRECUENTES = 20
SNASPE_MIN_MESES = 6
# Humedales y zonas de OpenStreetMap: más exigentes, porque hay muchos chicos y
# poco visitados.
OSM_MIN_HA = 20
OSM_MIN_REGISTROS = 500
OSM_MIN_FRECUENTES = 50
OSM_MIN_MESES = 10
# Con evidencia (regla vigente desde el 16 dic 2026): en vez de pedir muchas
# especies, se pide que el lugar esté "comprobado" (muchas visitas de muchas
# personas, varios años) y que tenga aves que casi seguro se ven.
OSM_MIN_SEGURAS = 10
OSM_MIN_FRECUENTES_CON_EVIDENCIA = 20
# Dos zonas de OSM a menos de esta distancia (centro a centro) o una dentro de
# otra: se muestra solo la de más especies frecuentes.
OSM_CERCANIA_KM = 3.0

# Subzonas de Los Lagos (provincias, aproximadas con coordenadas del centro).
# Chiloé: isla grande y archipiélago (al oeste de 73,3° O y al sur del canal de
# Chacao). Patagonia Verde: provincia de Palena y comuna de Hualaihué (al sur
# del canal de Chacao y al este de 73,3° O).
LOS_LAGOS = "Región de Los Lagos"
CHACAO_LAT = -41.84
CHILOE_LON = -73.3


def leer(ruta: Path):
    return json.loads(ruta.read_text(encoding="utf-8"))


def distancia_km(a, b) -> float:
    lat = math.radians((a[1] + b[1]) / 2)
    return math.hypot((a[0] - b[0]) * math.cos(lat) * 111.32, (a[1] - b[1]) * 110.57)


def poligonos(geom: dict) -> list:
    return [geom["coordinates"]] if geom["type"] == "Polygon" else geom["coordinates"]


def dentro(punto, geom: dict) -> bool:
    return any(punto_en_poligono(tuple(punto), [[tuple(p) for p in a] for a in pol]) for pol in poligonos(geom))


def subzona(region: str, centro) -> str | None:
    if region != LOS_LAGOS:
        return None
    lon, lat = centro
    if lat > CHACAO_LAT:
        return "Llanquihue y Osorno"
    return "Chiloé" if lon < CHILOE_LON else "Patagonia Verde"


def metricas(meses: dict) -> dict:
    total = sum(m["total"] for m in meses.values())
    con_datos = sum(1 for m in meses.values() if m["total"] > 0)
    return {"registros": total, "meses_con_datos": con_datos}


def frecuentes_por_lugar(presencia: list[dict]) -> tuple[dict, dict]:
    todas: dict[str, int] = {}
    frec: dict[str, int] = {}
    for f in presencia:
        todas[f["lugar"]] = todas.get(f["lugar"], 0) + 1
        if any(n in ("muy_probable", "a_veces") for n in f["porMes"]):
            frec[f["lugar"]] = frec.get(f["lugar"], 0) + 1
    return todas, frec


def pasa_regla(l: dict) -> tuple[bool, str]:
    """Devuelve (mostrar, motivo) solo por datos, sin curaduría ni cercanía."""
    fr, meses = l["especies_frecuentes"], l["meses_con_datos"]
    if l["registros"] == 0:
        return False, "Sin registros de aves con licencia abierta"
    if l.get("evidencia"):
        return pasa_regla_con_evidencia(l)
    if l["origen"] == "snaspe":
        if fr < SNASPE_MIN_FRECUENTES:
            return False, f"Pocos datos: {fr} especies frecuentes (mínimo {SNASPE_MIN_FRECUENTES})"
        if meses < SNASPE_MIN_MESES:
            return False, f"Datos de pocos meses: {meses} (mínimo {SNASPE_MIN_MESES})"
        return True, "Área protegida del Estado con datos suficientes"
    if l["superficie_ha"] < OSM_MIN_HA:
        return False, f"Muy chico: {l['superficie_ha']:.0f} ha (mínimo {OSM_MIN_HA})"
    if l["registros"] < OSM_MIN_REGISTROS:
        return False, f"Pocos registros: {l['registros']} (mínimo {OSM_MIN_REGISTROS})"
    if fr < OSM_MIN_FRECUENTES:
        return False, f"Pocas especies frecuentes: {fr} (mínimo {OSM_MIN_FRECUENTES})"
    if meses < OSM_MIN_MESES:
        return False, f"Datos de pocos meses: {meses} (mínimo {OSM_MIN_MESES})"
    return True, "Humedal o zona con muchas aves y visitas todo el año"


def pasa_regla_con_evidencia(l: dict) -> tuple[bool, str]:
    fr, meses, ev = l["especies_frecuentes"], l["meses_con_datos"], l["evidencia"]
    if ev == "sin_evidencia":
        return False, l["motivo_evidencia"]
    if l["origen"] == "snaspe":
        if fr < SNASPE_MIN_FRECUENTES:
            return False, f"Pocos datos: {fr} especies frecuentes (mínimo {SNASPE_MIN_FRECUENTES})"
        if meses < SNASPE_MIN_MESES:
            return False, f"Datos de pocos meses: {meses} (mínimo {SNASPE_MIN_MESES})"
        if ev == "dudoso":
            return True, ("Área protegida del Estado, pero con pocas visitas anotadas: la lista de aves "
                          f"es aproximada ({l['motivo_evidencia'][len('Pocos datos: '):]})")
        return True, "Área protegida del Estado con datos comprobados"
    if l["superficie_ha"] < OSM_MIN_HA:
        return False, f"Muy chico: {l['superficie_ha']:.0f} ha (mínimo {OSM_MIN_HA})"
    if ev == "dudoso":
        return False, l["motivo_evidencia"]
    if l["aves_seguras"] < OSM_MIN_SEGURAS:
        return False, (f"Pocas aves que casi seguro se ven: {l['aves_seguras']} "
                       f"(mínimo {OSM_MIN_SEGURAS})")
    if fr < OSM_MIN_FRECUENTES_CON_EVIDENCIA:
        return False, f"Pocas especies frecuentes: {fr} (mínimo {OSM_MIN_FRECUENTES_CON_EVIDENCIA})"
    return True, f"Humedal o zona comprobada: {l['motivo_evidencia']}"


def seleccionar(lugares: list[dict], curaduria: dict) -> list[dict]:
    """lugares: dicts con id, region, origen, superficie_ha, centro, geometria y métricas."""
    for l in lugares:
        l["mostrar"], l["motivo"] = pasa_regla(l)
    # Zonas de OSM repetidas: una dentro de otra o a menos de OSM_CERCANIA_KM.
    osm = sorted((l for l in lugares if l["origen"] == "osm" and l["mostrar"]),
                 key=lambda l: (-l["especies_frecuentes"], l["id"]))
    elegidas: list[dict] = []
    for l in osm:
        tapa = next((o for o in elegidas
                     if distancia_km(l["centro"], o["centro"]) < OSM_CERCANIA_KM
                     or dentro(l["centro"], o["geometria"]) or dentro(o["centro"], l["geometria"])), None)
        if tapa:
            l["mostrar"] = False
            l["motivo"] = f"Muy cerca de {tapa['nombre']}, que tiene más especies: se muestra solo ese"
        else:
            elegidas.append(l)
    for id_, motivo in curaduria.get("ocultar", {}).items():
        for l in lugares:
            if l["id"] == id_:
                l["mostrar"], l["motivo"] = False, f"Oculto a mano: {motivo}"
    for id_, motivo in curaduria.get("mostrar", {}).items():
        for l in lugares:
            if l["id"] == id_:
                l["mostrar"], l["motivo"] = True, f"Mostrado a mano: {motivo}"
    destacados = {i for ids in curaduria.get("destacados", {}).values() for i in ids}
    for l in lugares:
        # Un lugar vitrina tiene que estar comprobado (si hay evidencia).
        l["destacado"] = (l["id"] in destacados and l["mostrar"]
                          and l.get("evidencia") in (None, "comprobado"))
    return lugares


def cargar() -> list[dict]:
    presencia = leer(PRESENCIA)
    todas, frec = frecuentes_por_lugar(presencia)
    fichas = {f["lugar"]: f for f in leer(FICHAS)} if FICHAS.exists() else {}
    evid = {e["lugar"]: e for e in leer(EVIDENCIA)["lugares"]} if EVIDENCIA.exists() else {}
    lugares = []
    for capa, conteo, origen in CAPAS:
        conteos = leer(conteo)["lugares"] if conteo.exists() else {}
        for f in leer(capa)["features"]:
            p = f["properties"]
            c = conteos.get(p["id"], {})
            l = {"id": p["id"], "nombre": p["nombre"], "region": p["region"], "origen": origen,
                 "tipo": p["tipo"],
                 "superficie_ha": p.get("superficie_ha") or p.get("superficie_calculada_ha") or 0,
                 "centro": p["centro"], "geometria": f["geometry"],
                 **metricas(c.get("meses", {})),
                 "especies": todas.get(p["id"], 0), "especies_frecuentes": frec.get(p["id"], 0),
                 "con_foto": bool((fichas.get(p["id"]) or {}).get("foto")),
                 # Borde reemplazado por su contorno convexo al pedir a GBIF: el
                 # conteo incluye alrededores (ver docs/PRESENCIA.md).
                 "conteo_aproximado": c.get("tolerancia_grados") == -2}
            e = evid.get(p["id"])
            if e:
                l.update({"evidencia": e["evidencia"], "motivo_evidencia": e["motivo"],
                          "aves_seguras": e["aves_seguras"], "visitas": e["visitas"],
                          "observadores": e["observadores"]})
            lugares.append(l)
    return lugares


CAMPOS = ["lugar", "mostrar", "motivo", "destacado", "subzona", "puntaje", "especies",
          "especies_frecuentes", "registros", "meses_con_datos", "con_foto", "conteo_aproximado",
          "evidencia", "aves_seguras", "visitas", "observadores"]


def puntaje(l: dict) -> int:
    # Los dudosos van al final de su región.
    return 0 if l.get("evidencia") == "dudoso" else l["especies_frecuentes"]


def salida(lugares: list[dict]) -> dict:
    filas = []
    for l in sorted(lugares, key=lambda l: l["id"]):
        filas.append({"lugar": l["id"], "mostrar": l["mostrar"], "motivo": l["motivo"],
                      "destacado": l["destacado"], "subzona": subzona(l["region"], l["centro"]),
                      "puntaje": puntaje(l), "especies": l["especies"],
                      "especies_frecuentes": l["especies_frecuentes"], "registros": l["registros"],
                      "meses_con_datos": l["meses_con_datos"], "con_foto": l["con_foto"],
                      "conteo_aproximado": l["conteo_aproximado"],
                      "evidencia": l.get("evidencia"), "aves_seguras": l.get("aves_seguras"),
                      "visitas": l.get("visitas"), "observadores": l.get("observadores")})
    return {
        "version_formato": 2,
        "regla": {
            "snaspe": {"min_especies_frecuentes": SNASPE_MIN_FRECUENTES, "min_meses": SNASPE_MIN_MESES},
            "osm": {"min_ha": OSM_MIN_HA, "evidencia": "comprobado", "min_aves_seguras": OSM_MIN_SEGURAS,
                    "min_especies_frecuentes": OSM_MIN_FRECUENTES_CON_EVIDENCIA,
                    "cercania_km": OSM_CERCANIA_KM},
            "evidencia": "docs/LUGARES_VERIFICADOS.md",
            "detalle": "docs/LUGARES_SELECCION.md",
        },
        "lugares": filas,
    }


def resumen(datos: dict, lugares: list[dict]) -> None:
    por_id = {l["id"]: l for l in lugares}
    regiones = sorted({l["region"] for l in lugares})
    for r in regiones:
        filas = [f for f in datos["lugares"] if por_id[f["lugar"]]["region"] == r]
        vis = [f for f in filas if f["mostrar"]]
        print(f"\n{r}: {len(vis)} de {len(filas)} se muestran")
        for f in sorted(filas, key=lambda f: (not f["mostrar"], not f["destacado"], -f["puntaje"])):
            marca = "★" if f["destacado"] else ("✓" if f["mostrar"] else " ")
            sz = f" [{f['subzona']}]" if f["subzona"] else ""
            print(f"  {marca} {por_id[f['lugar']]['nombre']}{sz}: {f['especies_frecuentes']} frecuentes"
                  f" de {f['especies']}, {f['registros']} registros. {f['motivo']}")


def main(argv: list[str]) -> int:
    lugares = seleccionar(cargar(), leer(CURADURIA))
    datos = salida(lugares)
    if argv[1:2] == ["resumen"]:
        resumen(datos, lugares)
        return 0
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    n = sum(f["mostrar"] for f in datos["lugares"])
    print(f"{SALIDA.relative_to(RAIZ)}: {n} de {len(datos['lugares'])} lugares se muestran, "
          f"{sum(f['destacado'] for f in datos['lugares'])} destacados")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

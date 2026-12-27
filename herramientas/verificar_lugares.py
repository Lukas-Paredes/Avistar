#!/usr/bin/env python3
"""¿Cada lugar tiene evidencia real de aves? (visitas, observadores, años).

    python3 herramientas/verificar_lugares.py descargar  # 1 consulta a GBIF por lugar (necesita internet)
    python3 herramientas/verificar_lugares.py armar      # arma datos/procesados/lugares_evidencia.json
    python3 herramientas/verificar_lugares.py tabla      # escribe la tabla de docs/LUGARES_VERIFICADOS.md

Los conteos de presencia.json dicen cuántos registros hay, pero no si vienen
de una sola persona que fue un día o de cientos de visitas a lo largo de los
años. Aquí se pregunta a GBIF, con el mismo borde y los mismos filtros que
presencia.json (aves, CC0 o CC BY 4.0, observaciones desde 2000), cuatro
recuentos por lugar:

- visitas: listas de terreno distintas (eventId; en eBird cada lista es una
  salida de una persona). Los registros sin eventId (casi todos de
  iNaturalist) se cuentan como una visita cada uno.
- observadores: personas distintas (recordedBy; en eBird es un código
  anónimo, nunca un nombre que se guarde en la app).
- años con registros, y cuántos desde 2020.
- de qué base viene (eBird, iNaturalist, otras).

Con eso cada lugar queda "comprobado", "dudoso" o "sin_evidencia" (regla en
docs/LUGARES_VERIFICADOS.md). Además, para cada ave del lugar se calcula en qué
parte de las listas aparece (registros de la especie / listas de 5 o más
especies; en eBird una lista nombra cada especie una vez), y se cuentan las
"aves seguras": las que salen en al menos 1 de cada 4 listas.

GBIF devuelve conteos, no puntos: ninguna coordenada ni nombre de persona
entra al repositorio procesado. Solo biblioteca estándar.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import calcular_presencia as cp  # noqa: E402

RAIZ = cp.RAIZ
PROCESADOS = RAIZ / "datos" / "procesados"
CONTEOS = RAIZ / "datos" / "fuentes" / "gbif" / "presencia"
CAPAS = [("snaspe", PROCESADOS / "lugares.geojson", CONTEOS / "lugares.json"),
         ("osm", PROCESADOS / "zonas_aves.geojson", CONTEOS / "zonas_aves.json")]
FUENTE = RAIZ / "datos" / "fuentes" / "gbif" / "evidencia" / "lugares.json"
SALIDA = PROCESADOS / "lugares_evidencia.json"
TABLA = RAIZ / "docs" / "LUGARES_VERIFICADOS.md"
ESPECIES = PROCESADOS / "especies.json"

# Bases de GBIF que más aportan en Chile.
EBIRD = "4fa7b334-ce0d-4e88-aaae-2e0c138d049e"  # eBird Observation Dataset (EOD)
INATURALIST = "50c9509d-22c7-4a22-a47d-8c48425ef4a7"  # iNaturalist Research-grade Observations
RECIENTE_DESDE = 2020
LISTA_MIN = 5

# Regla (ver docs/LUGARES_VERIFICADOS.md).
COMPROBADO = {"visitas": 30, "observadores": 10, "anios": 5, "anios_recientes": 3}
DUDOSO_MIN = {"visitas": 8, "observadores": 3}
# Ave "segura": sale en al menos esta parte de las visitas (con al menos 3 registros).
SEGURA_TASA, SEGURA_MIN = 0.25, 3
ZONA_PILOTO = {"Región de La Araucanía", "Región de Los Ríos", "Región de Los Lagos"}


def leer(ruta: Path):
    return json.loads(ruta.read_text(encoding="utf-8"))


FACETAS = ("eventId", "recordedBy", "year", "datasetKey")
PAGINA = 1000  # GBIF entrega como máximo 1000 valores por faceta y consulta


def parametros(geometria, facetas=FACETAS, desde: int = 0) -> list[tuple[str, str | int]]:
    p = [x for x in cp.parametros(1, geometria) if x[0] not in ("month", "facet", "facetLimit")]
    p += [("facet", f) for f in facetas]
    p += [("facetLimit", PAGINA), ("facetOffset", desde)]
    return p


def _pedir(geometria, facetas, desde=0) -> tuple[int, dict]:
    time.sleep(1.0)  # de a una y con pausa: GBIF responde 429 si se le pregunta rápido
    r = cp.pedir(cp.API + "?" + urllib.parse.urlencode(parametros(geometria, facetas, desde)))
    return r["count"], {x["field"]: {c["name"]: c["count"] for c in x["counts"]} for x in r.get("facets") or []}


def consultar(geometria) -> dict:
    total, f = _pedir(geometria, FACETAS)
    # Lugares muy visitados: se piden las páginas siguientes de visitas y personas.
    for faceta, campo in (("eventId", "EVENT_ID"), ("recordedBy", "RECORDED_BY")):
        desde = PAGINA
        while len(f.get(campo, {})) == desde:
            _, mas = _pedir(geometria, (faceta,), desde)
            if not mas.get(campo):
                break
            f[campo].update(mas[campo])
            desde += PAGINA
    r = {"count": total}
    eventos = f.get("EVENT_ID", {})
    return {
        "registros": r["count"],
        "eventos": len(eventos),
        "registros_con_evento": sum(eventos.values()),
        # Listas "de verdad" (5 o más especies): sin las listas de una sola ave
        # anotada al pasar, que bajan la proporción de todas las demás.
        "eventos_5_o_mas": sum(1 for n in eventos.values() if n >= LISTA_MIN),
        "observadores": len(f.get("RECORDED_BY", {})),
        "anios": f.get("YEAR", {}),
        "bases": f.get("DATASET_KEY", {}),
    }


def descargar() -> None:
    doc = leer(FUENTE) if FUENTE.exists() else {"fecha": cp.de.hoy(), "lugares": {}}
    doc["consulta"] = cp.API + "?" + urllib.parse.urlencode(parametros("POLYGON(...)"))
    # Los que quedaron cortados por el límite de 1000 de una versión anterior se vuelven a pedir.
    doc["lugares"] = {k: v for k, v in doc["lugares"].items()
                      if "eventos_5_o_mas" in v
                      and not any(n and n % PAGINA == 0 for n in (v["eventos"], v["observadores"]))}
    FUENTE.parent.mkdir(parents=True, exist_ok=True)
    pendientes = []
    for _, _, conteo in CAPAS:
        for id_, c in leer(conteo)["lugares"].items():
            if id_ not in doc["lugares"]:
                pendientes.append((id_, c["geometria"]))
    for n, (id_, geom) in enumerate(pendientes, 1):
        doc["lugares"][id_] = consultar(geom)
        if n % 10 == 0 or n == len(pendientes):
            cp.de.guardar_json(FUENTE, doc)
            print(f"  {n}/{len(pendientes)}", flush=True)
    cp.de.guardar_json(FUENTE, doc)


# ---------------------------------------------------------------- cálculo

def visitas(e: dict) -> int:
    return e["eventos"] + max(0, e["registros"] - e["registros_con_evento"])


def clasificar(m: dict) -> tuple[str, str]:
    """Devuelve (nivel, motivo en palabras simples)."""
    v, o, a, ar = m["visitas"], m["observadores"], m["anios"], m["anios_recientes"]
    if v < DUDOSO_MIN["visitas"] or o < DUDOSO_MIN["observadores"]:
        return "sin_evidencia", f"Casi nadie ha anotado aves aquí: {v} visitas de {o} personas"
    faltas = []
    if v < COMPROBADO["visitas"]:
        faltas.append(f"{v} visitas")
    if o < COMPROBADO["observadores"]:
        faltas.append(f"{o} personas")
    if a < COMPROBADO["anios"]:
        faltas.append(f"{a} años con datos")
    if ar < COMPROBADO["anios_recientes"]:
        faltas.append(f"{ar} años desde {RECIENTE_DESDE}")
    if faltas:
        return "dudoso", "Pocos datos: " + ", ".join(faltas)
    return "comprobado", f"{v} visitas de {o} personas en {a} años"


def tasas_especies(conteo_meses: dict, mapa: dict[str, str], e: dict) -> dict[str, tuple[int, float]]:
    """Para cada ave: (registros, parte de las listas de 5+ especies donde aparece).
    Solo cuenta la parte de los registros que viene en listas (eventId)."""
    total: dict[str, int] = {}
    for m in conteo_meses.values():
        for k, n in cp.sumar_por_id(m["especies"], mapa).items():
            total[k] = total.get(k, 0) + n
    listas = e.get("eventos_5_o_mas", 0)
    if not listas or not e["registros"]:
        return {k: (n, 0.0) for k, n in total.items()}
    en_listas = e["registros_con_evento"] / e["registros"]
    return {k: (n, min(1.0, n * en_listas / listas)) for k, n in total.items()}


def armar() -> dict:
    fuente = leer(FUENTE)["lugares"]
    especies = leer(ESPECIES)["especies"]
    mapa = cp.mapa_claves_desde(especies)
    sensibles = {x["id"] for x in especies if x.get("sensible")}
    filas = []
    for origen, capa, conteo in CAPAS:
        conteos = leer(conteo)["lugares"]
        for f in leer(capa)["features"]:
            p = f["properties"]
            e = fuente.get(p["id"])
            if e is None:
                continue
            anios = {int(k): v for k, v in e["anios"].items()}
            m = {"visitas": visitas(e), "observadores": e["observadores"], "anios": len(anios),
                 "anios_recientes": sum(1 for k in anios if k >= RECIENTE_DESDE)}
            nivel, motivo = clasificar(m)
            tasas = tasas_especies(cp.sumar_rescate(p["id"], conteos[p["id"]]["meses"]), mapa, e)
            ha = p.get("superficie_ha") or p.get("superficie_calculada_ha") or 0
            if ha < cp.SENSIBLE_MIN_HA:  # misma regla que presencia.json: un lugar chico casi marca el punto
                tasas = {k: v for k, v in tasas.items() if k not in sensibles}
            seguras = sorted((k for k, (n, t) in tasas.items() if t >= SEGURA_TASA and n >= SEGURA_MIN),
                             key=lambda k: -tasas[k][1])
            bases = e["bases"]
            filas.append({
                "lugar": p["id"], "nombre": p["nombre"], "region": p["region"], "origen": origen,
                "superficie_ha": round(p.get("superficie_ha") or p.get("superficie_calculada_ha") or 0),
                "evidencia": nivel, "motivo": motivo,
                "registros": e["registros"], **m, "listas_completas": e.get("eventos_5_o_mas", 0),
                "ultimo_anio": max(anios) if anios else None,
                "registros_ebird": bases.get(EBIRD, 0), "registros_inaturalist": bases.get(INATURALIST, 0),
                "registros_otras_bases": e["registros"] - bases.get(EBIRD, 0) - bases.get(INATURALIST, 0),
                "aves_seguras": len(seguras),
                "aves_seguras_ids": seguras,
                "frecuencia_por_ave": {k: round(t, 3) for k, (n, t) in sorted(tasas.items())},
            })
    return {"version_formato": 1, "fecha_consulta": leer(FUENTE)["fecha"],
            "regla": {"comprobado": COMPROBADO, "sin_evidencia_bajo": DUDOSO_MIN,
                      "ave_segura": {"parte_de_listas": SEGURA_TASA, "min_registros": SEGURA_MIN},
                      "detalle": "docs/LUGARES_VERIFICADOS.md"},
            "lugares": sorted(filas, key=lambda x: x["lugar"])}


NIVEL_TXT = {"comprobado": "✅ comprobado", "dudoso": "⚠️ dudoso", "sin_evidencia": "❌ sin evidencia"}


def tabla(datos: dict, seleccion: dict) -> str:
    sel = {s["lugar"]: s for s in seleccion["lugares"]}
    out = []
    for region in sorted({l["region"] for l in datos["lugares"]},
                         key=lambda r: (r not in ZONA_PILOTO, r)):
        filas = [l for l in datos["lugares"] if l["region"] == region]
        out.append(f"\n### {region}\n")
        out.append("| Lugar | Tipo | ¿Se muestra? | Evidencia | Visitas | Personas | Años (desde 2020) | Aves seguras | Frecuentes antes |")
        out.append("| --- | --- | --- | --- | ---: | ---: | --- | ---: | ---: |")
        orden = {"comprobado": 0, "dudoso": 1, "sin_evidencia": 2}
        for l in sorted(filas, key=lambda l: (not sel.get(l["lugar"], {}).get("mostrar"), orden[l["evidencia"]], -l["visitas"])):
            s = sel.get(l["lugar"], {})
            ver = "★ sí" if s.get("destacado") else ("sí" if s.get("mostrar") else "no")
            tipo = "Estado" if l["origen"] == "snaspe" else "OSM"
            out.append(f"| {l['nombre']} | {tipo} | {ver} | {NIVEL_TXT[l['evidencia']]} | {l['visitas']} | "
                       f"{l['observadores']} | {l['anios']} ({l['anios_recientes']}) | {l['aves_seguras']} | "
                       f"{s.get('especies_frecuentes', '')} |")
    return "\n".join(out) + "\n"


MARCA_INI = "<!-- tabla:inicio -->"
MARCA_FIN = "<!-- tabla:fin -->"


def main(argv: list[str]) -> int:
    orden = argv[1] if len(argv) > 1 else "armar"
    if orden == "descargar":
        descargar()
        return 0
    if orden == "armar":
        datos = armar()
        SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        cuenta = {}
        for l in datos["lugares"]:
            cuenta[l["evidencia"]] = cuenta.get(l["evidencia"], 0) + 1
        print(f"{SALIDA.relative_to(RAIZ)}: {len(datos['lugares'])} lugares {cuenta}")
        return 0
    if orden == "tabla":
        texto = TABLA.read_text(encoding="utf-8")
        nuevo = tabla(leer(SALIDA), leer(PROCESADOS / "lugares_seleccion.json"))
        a, b = texto.index(MARCA_INI) + len(MARCA_INI), texto.index(MARCA_FIN)
        TABLA.write_text(texto[:a] + "\n" + nuevo + texto[b:], encoding="utf-8")
        print(f"{TABLA.relative_to(RAIZ)} actualizado")
        return 0
    print(__doc__)
    return 1


if __name__ == "__main__":
    sys.exit(main(sys.argv))

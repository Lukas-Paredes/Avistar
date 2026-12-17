"""Nombres de las aves en inglés: lista IOC (CC BY 3.0) y, si falta, Wikidata (CC0).

1) IOC World Bird List 15.2 (Gill, Donsker y Rasmussen), el estándar internacional de nombres en inglés,
   buscando por nombre científico. Si el género cambió, se usa la sinonimia de SINONIMOS (misma especie).
2) Si IOC no la tiene: nombre común en inglés de Wikidata (P1843 @en) o su etiqueta en inglés.
Si no hay ninguno, el ave queda sin nombre en inglés (la app muestra el de español). Nada se inventa.

Uso:
  python3 herramientas/nombres_ingles.py descargar   # → datos/fuentes/wikidata_nombres_ingles.json
  python3 herramientas/nombres_ingles.py armar       # → datos/procesados/nombres_ingles.json
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import descargar_fotos as df  # noqa: E402

RAIZ = Path(__file__).resolve().parents[1]
ESPECIES = RAIZ / "datos/procesados/especies.json"
FUENTE = RAIZ / "datos/fuentes/wikidata_nombres_ingles.json"
IOC = RAIZ / "datos/fuentes/ioc/IOC_Names_File_Plus-15.2.xlsx"
# Nombre científico del proyecto → nombre científico en IOC 15.2 (misma especie, otro género o grafía).
SINONIMOS = {
    "Buteo polyosoma": "Geranoaetus polyosoma",
    "Ixobrychus involucris": "Botaurus involucris",
    "Charadrius alticola": "Anarhynchus alticola",
    "Charadrius collaris": "Anarhynchus collaris",
    "Charadrius falklandicus": "Anarhynchus falklandicus",
    "Charadrius modestus": "Zonibyx modestus",
    "Chilia melanura": "Ochetorhynchus melanurus",
    "Eremobius phoenicurus": "Ochetorhynchus phoenicurus",
    "Upucerthia ruficaudus": "Ochetorhynchus ruficaudus",
    "Sylviorthorhynchus desmursii": "Sylviorthorhynchus desmurii",
    "Porphyrospiza alaudina": "Rhopospina alaudina",
    "Agriornis andicola": "Agriornis albicauda",
}
SALIDA = RAIZ / "datos/procesados/nombres_ingles.json"

CONSULTA = """
SELECT ?cientifico ?item ?comun ?etiqueta WHERE {
  VALUES ?cientifico { %s }
  ?item wdt:P225 ?cientifico .
  OPTIONAL { ?item wdt:P1843 ?comun . FILTER(LANG(?comun) = "en") }
  OPTIONAL { ?item rdfs:label ?etiqueta . FILTER(LANG(?etiqueta) = "en") }
}"""


def especies() -> list[dict]:
    return json.loads(ESPECIES.read_text(encoding="utf-8"))["especies"]


def descargar() -> None:
    nombres = sorted({e["nombre_cientifico"] for e in especies()})
    filas: list = []
    for i in range(0, len(nombres), 150):
        valores = " ".join(json.dumps(n) for n in nombres[i:i + 150])
        codigo, cuerpo = df.curl("https://query.wikidata.org/sparql", datos="query=" + CONSULTA % valores,
                                 aceptar="application/sparql-results+json")
        if codigo != "200":
            raise SystemExit(f"Wikidata respondió {codigo}")
        filas += json.loads(cuerpo)["results"]["bindings"]
    FUENTE.write_text(json.dumps({"results": {"bindings": filas}}, ensure_ascii=False, indent=0), encoding="utf-8")
    print(f"{len(nombres)} nombres consultados, {len(filas)} filas → {FUENTE.relative_to(RAIZ)}")


def elegir(comunes: list[str]) -> str | None:
    """Varios nombres en inglés: prefiere el que empieza con mayúscula y es más corto (estilo IOC)."""
    if not comunes:
        return None
    return sorted(set(comunes), key=lambda s: (not s[:1].isupper(), len(s), s))[0]


def ioc() -> dict[str, str]:
    import xlsx
    hoja = next(iter(xlsx.leer(IOC).values()))
    return {r[7].strip(): r[6].strip() for r in hoja if len(r) > 7 and r[4] == "Species" and r[6]}


def armar() -> None:
    lista_ioc = ioc()
    filas = json.loads(FUENTE.read_text(encoding="utf-8"))["results"]["bindings"]
    comunes: dict[str, list[str]] = {}
    etiquetas: dict[str, list[str]] = {}
    for f in filas:
        c = f["cientifico"]["value"]
        if "comun" in f:
            comunes.setdefault(c, []).append(f["comun"]["value"])
        if "etiqueta" in f:
            etiquetas.setdefault(c, []).append(f["etiqueta"]["value"])
    salida = {}
    for e in especies():
        c = e["nombre_cientifico"]
        nombre = lista_ioc.get(c) or lista_ioc.get(SINONIMOS.get(c, ""))
        if not nombre:
            nombre = elegir(comunes.get(c, []))
        if not nombre:
            et = elegir([x for x in etiquetas.get(c, []) if x.lower() != c.lower()])
            nombre = et[:1].upper() + et[1:] if et else None
        if nombre:
            salida[e["id"]] = nombre
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, indent=1, sort_keys=True) + "\n", encoding="utf-8")
    print(f"{len(salida)} de {len(especies())} aves con nombre en inglés → {SALIDA.relative_to(RAIZ)}")


if __name__ == "__main__":
    {"descargar": descargar, "armar": armar}[sys.argv[1] if len(sys.argv) > 1 else "armar"]()

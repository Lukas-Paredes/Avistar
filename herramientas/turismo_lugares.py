"""Datos para la página de turismo de cada lugar, desde Wikidata (CC0).

Por cada lugar con elemento de Wikidata (lugares_fichas.json) guarda solo hechos verificables:
comuna donde está (P131), sitio web oficial (P856), altura (P2044) y año de creación (P571).
Nada se inventa: si Wikidata no lo tiene, el campo queda vacío (null).

Uso:
  python3 herramientas/turismo_lugares.py descargar   # consulta Wikidata → datos/fuentes/wikidata_turismo.json
  python3 herramientas/turismo_lugares.py armar       # → datos/procesados/lugares_turismo.json
"""
from __future__ import annotations

import json
import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import descargar_fotos as df  # noqa: E402

RAIZ = Path(__file__).resolve().parents[1]
FICHAS = RAIZ / "datos/procesados/lugares_fichas.json"
FUENTE = RAIZ / "datos/fuentes/wikidata_turismo.json"
SALIDA = RAIZ / "datos/procesados/lugares_turismo.json"

CONSULTA = """
SELECT ?item ?comunaLabel ?web ?altura ?creado WHERE {
  VALUES ?item { %s }
  OPTIONAL { ?item wdt:P131 ?comuna . }
  OPTIONAL { ?item wdt:P856 ?web . }
  OPTIONAL { ?item wdt:P2044 ?altura . }
  OPTIONAL { ?item wdt:P571 ?creado . }
  SERVICE wikibase:label { bd:serviceParam wikibase:language "es,en". }
}"""


def fichas() -> list[dict]:
    d = json.loads(FICHAS.read_text(encoding="utf-8"))
    return d if isinstance(d, list) else d["lugares"]


def descargar() -> None:
    qs = sorted({f["wikidata"].rsplit("/", 1)[1] for f in fichas() if f.get("wikidata")})
    codigo, cuerpo = df.curl("https://query.wikidata.org/sparql", datos="query=" + CONSULTA % " ".join(f"wd:{q}" for q in qs),
                             aceptar="application/sparql-results+json")
    if codigo != "200":
        raise SystemExit(f"Wikidata respondió {codigo}")
    FUENTE.parent.mkdir(parents=True, exist_ok=True)
    FUENTE.write_bytes(cuerpo)
    print(f"{len(qs)} elementos consultados → {FUENTE.relative_to(RAIZ)}")


def armar() -> None:
    filas = json.loads(FUENTE.read_text(encoding="utf-8"))["results"]["bindings"]
    por_item: dict[str, dict] = {}
    for f in filas:
        it = por_item.setdefault(f["item"]["value"], {"comunas": set(), "web": None, "altura": None, "creado": None})
        if "comunaLabel" in f and not f["comunaLabel"]["value"].startswith("Q"):
            it["comunas"].add(f["comunaLabel"]["value"])
        if "web" in f and not it["web"]:
            it["web"] = f["web"]["value"]
        if "altura" in f and it["altura"] is None:
            it["altura"] = round(float(f["altura"]["value"]))
        if "creado" in f and it["creado"] is None and f["creado"]["value"][:1] in "12":
            it["creado"] = int(f["creado"]["value"][:4])
    salida = []
    for fi in fichas():
        it = por_item.get(fi.get("wikidata") or "")
        if not it:
            continue
        comunas = sorted(c for c in it["comunas"] if not c.startswith("Región") and not c.startswith("Provincia") and c != "Chile")
        fila = {"lugar": fi["lugar"], "comunas": comunas, "web_oficial": it["web"], "altura_m": it["altura"], "creado": it["creado"]}
        if comunas or it["web"] or it["altura"] is not None or it["creado"]:
            salida.append(fila)
    SALIDA.write_text(json.dumps({"fuente": "Wikidata (CC0 1.0)", "fecha_consulta": date.today().isoformat(),
                                  "lugares": salida}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(salida)} lugares con datos de turismo → {SALIDA.relative_to(RAIZ)}")


if __name__ == "__main__":
    {"descargar": descargar, "armar": armar}[sys.argv[1] if len(sys.argv) > 1 else "armar"]()

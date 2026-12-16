#!/usr/bin/env python3
"""Mundos del álbum (docs/REDISENO_2.md §4): en qué tipo de lugar es más frecuente cada ave.

    python3 herramientas/armar_mundos.py           # arma datos/procesados/mundos.json
    python3 herramientas/armar_mundos.py resumen   # cuántas aves por mundo y ejemplos

Cómo se decide (primera versión, para revisar a mano):
1. Cada lugar (lugares.geojson + zonas_aves.geojson) recibe uno o más tipos por su
   nombre y su categoría: costa y mar, lagos y humedales, campo y ciudad (humedales
   urbanos), cordillera (parques de altura, lista en CORDILLERA) y bosque del sur
   (parques, reservas y monumentos al sur de -36°).
2. Para cada ave se suma su presencia en cada tipo de lugar (muy probable = 3,
   a veces = 1 por mes) y se divide por cuántos lugares hay de ese tipo (así los
   tipos con pocos lugares, como los humedales urbanos, no quedan aplastados). El
   ave entra al mundo donde más se ve y a los otros que tengan al menos el 80 % de
   ese puntaje (máximo 3 mundos).
3. Familias muy claras se corrigen a mano (FAMILIAS): aves marinas solo en "Costa y mar";
   patos, garzas y taguas siempre en "Lagos y humedales"; tapaculos y carpinteros en "Bosque del sur".
4. Lo escrito en `herramientas/mundos_a_mano.json` (si existe) manda sobre lo calculado.

Solo biblioteca estándar.
"""

from __future__ import annotations

import json
import re
import sys
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PROCESADOS = RAIZ / "datos" / "procesados"
A_MANO = RAIZ / "herramientas" / "mundos_a_mano.json"

MUNDOS = [
    {"id": "bosque", "titulo": "Bosque del sur", "frase": "Entre coigües, alerces y quilas: aves que se oyen antes de verse."},
    {"id": "humedales", "titulo": "Lagos y humedales", "frase": "Orillas, totorales y lagunas: patos, garzas, taguas y huairavos."},
    {"id": "costa", "titulo": "Costa y mar", "frase": "Playas, rocas y mar abierto: gaviotas, pingüinos, cormoranes y albatros."},
    {"id": "cordillera", "titulo": "Cordillera", "frase": "Volcanes, araucarias y altura: cóndores, loros y aves de las cumbres."},
    {"id": "ciudad", "titulo": "Campo y ciudad", "frase": "Plazas, potreros y humedales urbanos: las vecinas de todos los días."},
]

PESO = {"muy_probable": 3, "a_veces": 1}
MINIMO = 0.8
MAXIMO = 3

COSTA = re.compile(r"marin|costera|bah[ií]a|playa|isla|islote|desembocadura|fiordo|caleta|punta|ping[uü]ino|estuario|mar\b|costa", re.I)
HUMEDAL = re.compile(r"humedal|laguna|lago|r[ií]o|ramsar|vega|estero|pantano|tranque|embalse|ñadi", re.I)
URBANO = re.compile(r"urbano|parque luis ebel|parque urbano", re.I)
CORDILLERA = re.compile(
    r"lauca|surire|vicu[ñn]as|salar|altipl|nevado|volc[aá]n|llullaillaco|tres cruces|flamencos|andino|cordillera|conguill|"
    r"villarrica|puyehue|huerquehue|malalcahuello|tolhuaca|laguna del laja|ralco|lircay|clarillo|morado|yerba loca|"
    r"nalcas|china muerta|alto bio|pang[uü]ipulli|mocho|choshuenco|cerro castillo|paine|jeinimeni|pumal", re.I)

FAMILIAS = {
    "costa": {"Spheniscidae", "Diomedeidae", "Procellariidae", "Hydrobatidae", "Oceanitidae", "Pelecanoididae", "Sulidae",
              "Phalacrocoracidae", "Pelecanidae", "Laridae", "Stercorariidae", "Haematopodidae", "Chionidae", "Fregatidae", "Phaethontidae"},
    "humedales": {"Anatidae", "Podicipedidae", "Ardeidae", "Rallidae", "Threskiornithidae", "Phoenicopteridae", "Recurvirostridae",
                  "Jacanidae", "Rostratulidae"},
    "bosque": {"Rhinocryptidae", "Picidae"},
}


def tipos_de_lugar(p: dict) -> set[str]:
    nombre = p.get("nombre", "")
    lat = (p.get("centro") or [0, 0])[1]
    t: set[str] = set()
    if COSTA.search(nombre):
        t.add("costa")
    if p.get("tipo") == "humedal" or HUMEDAL.search(nombre):
        t.add("humedales")
    if URBANO.search(nombre):
        t.add("ciudad")
    if CORDILLERA.search(nombre):
        t.add("cordillera")
    if p.get("tipo") in ("parque", "reserva", "monumento") and lat < -36 and not (t & {"costa"}):
        t.add("bosque")
    return t


def calcular(lugares: list[dict], presencia: list[dict], especies: list[dict], a_mano: dict | None = None) -> dict:
    tipos = {p["id"]: tipos_de_lugar(p) for p in lugares}
    cuantos: dict[str, int] = defaultdict(int)
    for ts in tipos.values():
        for x in ts:
            cuantos[x] += 1
    puntos: dict[str, dict[str, float]] = defaultdict(lambda: defaultdict(float))
    for fila in presencia:
        peso = sum(PESO.get(n or "", 0) for n in fila["porMes"])
        for t in tipos.get(fila["lugar"], ()):
            puntos[fila["especie"]][t] += peso / cuantos[t]
    salida: dict[str, list[str]] = {}
    for e in especies:
        p = puntos.get(e["id"], {})
        total = sum(p.values())
        mundos: list[str] = []
        if total:
            orden = sorted(p.items(), key=lambda kv: -kv[1])
            mundos = ([orden[0][0]] + [m for m, v in orden[1:] if v >= MINIMO * orden[0][1]])[:MAXIMO]
        for m, fams in FAMILIAS.items():
            if e.get("familia") in fams and m not in mundos:
                mundos.insert(0, m)
        if e.get("familia") in FAMILIAS["costa"]:
            mundos = ["costa"]  # aves marinas: solo costa y mar
        if mundos:
            salida[e["id"]] = sorted(set(mundos), key=[m["id"] for m in MUNDOS].index)
    for id_, ms in (a_mano or {}).items():
        if id_.startswith("_"):
            continue
        if ms:
            salida[id_] = ms
        else:
            salida.pop(id_, None)
    return {
        "metodo": "Calculado con herramientas/armar_mundos.py desde presencia.json (GBIF) y los nombres de los lugares; "
                  "correcciones por familia y a mano. Primera versión: revisar.",
        "mundos": MUNDOS,
        "especies": dict(sorted(salida.items())),
    }


def leer(nombre: str):
    return json.loads((PROCESADOS / nombre).read_text(encoding="utf-8"))


def main(argv: list[str]) -> int:
    lugares = [f["properties"] for f in leer("lugares.geojson")["features"]]
    lugares += [f["properties"] for f in leer("zonas_aves.geojson")["features"]]
    especies = leer("especies.json")["especies"]
    a_mano = json.loads(A_MANO.read_text(encoding="utf-8")) if A_MANO.exists() else {}
    datos = calcular(lugares, leer("presencia.json"), especies, a_mano)
    if argv[1:2] == ["resumen"]:
        nombres = {e["id"]: e.get("nombre_comun") or e["id"] for e in especies}
        for m in MUNDOS:
            ids = [i for i, ms in datos["especies"].items() if m["id"] in ms]
            print(f"{m['titulo']}: {len(ids)} aves. Ej.: {', '.join(nombres[i] for i in ids[:8])}")
        print(f"Sin mundo: {len(especies) - len(datos['especies'])} aves")
        return 0
    (PROCESADOS / "mundos.json").write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"mundos.json: {len(datos['especies'])} aves con mundo")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

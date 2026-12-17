#!/usr/bin/env python3
"""Junta fotos con licencia comercial para entrenar el reconocedor de aves por foto (beta).

Fuente: observaciones de iNaturalist "grado de investigación" publicadas en GBIF
(conjunto 50c9509d-22c7-4a22-a47d-8c48425ef4a7). Solo se aceptan fotos cuya licencia
propia sea CC0, CC BY o CC BY-SA (se revisa foto por foto; NC y ND quedan fuera).

Primero busca en Chile; si no alcanza, completa con observaciones de otros países
(la misma especie se ve igual al otro lado de la cordillera).

Uso:
    python3 herramientas/modelo_foto/juntar_fotos.py lista              # elige las aves
    python3 herramientas/modelo_foto/juntar_fotos.py buscar             # arma el listado de fotos (con autor y licencia)
    python3 herramientas/modelo_foto/juntar_fotos.py bajar CARPETA      # descarga las fotos (tamaño medium, ~500 px)

Las fotos NO se guardan en el repositorio (pesan cientos de MB): solo el listado con
autor, licencia y enlace de cada una, en datos/fuentes/modelo_foto/fotos.csv.
Solo biblioteca estándar.
"""
from __future__ import annotations

import csv
import json
import sys
import time
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
SALIDA = RAIZ / "datos" / "fuentes" / "modelo_foto"
INAT = "50c9509d-22c7-4a22-a47d-8c48425ef4a7"
N_AVES = 60            # las más registradas en la zona piloto
EXTRA = ["tachuris-rubrigastra"]   # siete colores: es un plumaje de la app
POR_AVE = 240          # observaciones por ave (como máximo)
FOTOS_POR_OBS = 2
LICENCIAS_OK = {
    "http://creativecommons.org/publicdomain/zero/1.0/": "CC0 1.0",
    "http://creativecommons.org/licenses/by/4.0/": "CC BY 4.0",
    "http://creativecommons.org/licenses/by-sa/4.0/": "CC BY-SA 4.0",
    "http://creativecommons.org/licenses/by/3.0/": "CC BY 3.0",
    "http://creativecommons.org/licenses/by-sa/3.0/": "CC BY-SA 3.0",
}
UA = {"User-Agent": "avistar-datos/1.0"}


def get_json(url: str) -> dict:
    for intento in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return json.load(r)
        except Exception:  # noqa: BLE001
            time.sleep(2 + 3 * intento)
    raise RuntimeError(url)


def lista() -> list[dict]:
    zona = json.load(open(RAIZ / "datos/procesados/zona_piloto.json"))["especies"]
    esp = {e["id"]: e for e in json.load(open(RAIZ / "datos/procesados/especies.json"))["especies"]}
    ids = [k for k, _ in sorted(zona.items(), key=lambda kv: -kv[1]["registros"])[:N_AVES]]
    ids += [x for x in EXTRA if x not in ids]
    aves = [{"id": i, "nombre": esp[i]["nombre_comun"], "cientifico": esp[i]["nombre_cientifico"]} for i in ids]
    SALIDA.mkdir(parents=True, exist_ok=True)
    json.dump(aves, open(SALIDA / "aves.json", "w"), ensure_ascii=False, indent=1)
    print(f"{len(aves)} aves → {SALIDA / 'aves.json'}")
    return aves


def fotos_de(ave: dict) -> list[dict]:
    filas: list[dict] = []
    vistos: set[int] = set()
    for pais in ("CL", None):
        offset = 0
        while len(vistos) < POR_AVE and offset < 3000:
            q = [("scientificName", ave["cientifico"]), ("datasetKey", INAT), ("mediaType", "StillImage"),
                 ("limit", "300"), ("offset", str(offset))]
            if pais:
                q.append(("country", pais))
            d = get_json("https://api.gbif.org/v1/occurrence/search?" + urllib.parse.urlencode(q))
            for r in d["results"]:
                if r["key"] in vistos or len(vistos) >= POR_AVE:
                    continue
                n = 0
                for m in r.get("media", []):
                    lic = LICENCIAS_OK.get((m.get("license") or "").replace("https://", "http://").rstrip("/") + "/")
                    url = m.get("identifier") or ""
                    if not lic or "inaturalist" not in url or n >= FOTOS_POR_OBS:
                        continue
                    filas.append({
                        "ave": ave["id"], "observacion": r["key"], "pais": r.get("countryCode", ""),
                        "url": url.replace("/original.", "/medium."), "pagina": m.get("references", ""),
                        "autor": m.get("rightsHolder") or m.get("creator") or "", "licencia": lic,
                    })
                    n += 1
                if n:
                    vistos.add(r["key"])
            if d.get("endOfRecords"):
                break
            offset += 300
    print(f"  {ave['nombre']}: {len(vistos)} observaciones, {len(filas)} fotos", flush=True)
    return filas


def buscar() -> None:
    aves = json.load(open(SALIDA / "aves.json"))
    with ThreadPoolExecutor(4) as ex:
        todas = [f for fs in ex.map(fotos_de, aves) for f in fs]
    with open(SALIDA / "fotos.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(todas[0]))
        w.writeheader()
        w.writerows(todas)
    print(f"{len(todas)} fotos → {SALIDA / 'fotos.csv'}")


def bajar(carpeta: Path) -> None:
    filas = list(csv.DictReader(open(SALIDA / "fotos.csv")))

    def uno(f: dict) -> bool:
        destino = carpeta / f["ave"] / (f["url"].split("/photos/")[1].split("/")[0] + ".jpg")
        if destino.exists():
            return True
        destino.parent.mkdir(parents=True, exist_ok=True)
        for intento in range(3):
            try:
                with urllib.request.urlopen(urllib.request.Request(f["url"], headers=UA), timeout=60) as r:
                    destino.write_bytes(r.read())
                return True
            except Exception:  # noqa: BLE001
                time.sleep(1 + 2 * intento)
        return False

    with ThreadPoolExecutor(16) as ex:
        ok = sum(ex.map(uno, filas))
    print(f"{ok}/{len(filas)} fotos en {carpeta}")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "lista":
        lista()
    elif cmd == "buscar":
        buscar()
    elif cmd == "bajar":
        bajar(Path(sys.argv[2]))
    else:
        print(__doc__)

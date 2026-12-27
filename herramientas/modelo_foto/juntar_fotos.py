#!/usr/bin/env python3
"""Junta fotos con licencia comercial para entrenar el reconocedor de aves por foto (beta).

Fuente: observaciones de iNaturalist "grado de investigación" publicadas en GBIF
(conjunto 50c9509d-22c7-4a22-a47d-8c48425ef4a7). Solo se aceptan fotos cuya licencia
propia sea CC0, CC BY o CC BY-SA (se revisa foto por foto; NC y ND quedan fuera).

Primero busca en Chile; si no alcanza, completa con observaciones de otros países
(la misma especie se ve igual al otro lado de la cordillera).

Uso:
    python3 herramientas/modelo_foto/juntar_fotos.py lista              # elige las aves
    python3 herramientas/modelo_foto/juntar_fotos.py buscar [AVE]       # arma el listado de fotos (con autor y licencia)
    python3 herramientas/modelo_foto/juntar_fotos.py bajar CARPETA      # descarga las fotos (tamaño medium, ~500 px)
    python3 herramientas/modelo_foto/juntar_fotos.py creditos           # lista de fotógrafos → docs/FOTO_ID_CREDITOS.md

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
N_AVES = 100           # las más registradas en la zona piloto
# Fuera de las 100 pero muy comunes o pedidas por Lucas (prueba en Caicaén, 27 dic):
# siete colores (plumaje de la app), tiuque, pilpilén negro y quetru volador.
EXTRA = ["tachuris-rubrigastra", "milvago-chimango", "haematopus-ater", "tachyeres-patachonicus"]
# GBIF dejó al tiuque solo a nivel de género (Daptrius), junto con los caranchos. Se busca por el nombre que
# trae la observación original de iNaturalist (Daptrius chimango), así no se cuelan fotos de caranchos.
CONSULTA_ESPECIAL = {"milvago-chimango": ("verbatimScientificName", "Daptrius chimango")}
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
    especial = CONSULTA_ESPECIAL.get(ave["id"])
    for pais in ("CL", None):
        offset = 0
        while len(vistos) < POR_AVE and offset < 3000:
            nombre = especial or ("scientificName", ave["cientifico"])
            q = [nombre, ("datasetKey", INAT), ("mediaType", "StillImage"),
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
                    if m.get("type") != "StillImage" or "/photos/" not in url:
                        continue  # a veces vienen sonidos en la misma observación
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


def buscar(solo: str | None = None) -> None:
    """Arma fotos.csv. Con `solo`, vuelve a buscar solo esa ave y deja las demás como estaban."""
    aves = json.load(open(SALIDA / "aves.json"))
    if solo:
        otras = [f for f in csv.DictReader(open(SALIDA / "fotos.csv")) if f["ave"] != solo]
        todas = otras + fotos_de(next(a for a in aves if a["id"] == solo))
    else:
        with ThreadPoolExecutor(4) as ex:
            todas = [f for fs in ex.map(fotos_de, aves) for f in fs]
    with open(SALIDA / "fotos.csv", "w", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=list(todas[0]))
        w.writeheader()
        w.writerows(todas)
    print(f"{len(todas)} fotos → {SALIDA / 'fotos.csv'}")


def archivo_foto(carpeta: Path, fila: dict) -> Path:
    return carpeta / fila["ave"] / (fila["url"].split("/photos/")[1].split("/")[0] + ".jpg")


def filas_fotos() -> list[dict]:
    return [f for f in csv.DictReader(open(SALIDA / "fotos.csv")) if "/photos/" in f["url"]]


def bajar(carpeta: Path) -> None:
    filas = filas_fotos()

    def uno(f: dict) -> bool:
        destino = archivo_foto(carpeta, f)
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


def creditos() -> None:
    """Lista de quienes sacaron las fotos con que aprendió el modelo (las CC BY-SA no se usan al entrenar)."""
    filas = [f for f in filas_fotos() if "SA" not in f["licencia"]]
    por_autor: dict[str, dict[str, int]] = {}
    for f in filas:
        por_autor.setdefault(f["autor"] or "(sin nombre)", {}).setdefault(f["licencia"], 0)
        por_autor[f["autor"] or "(sin nombre)"][f["licencia"]] += 1
    lineas = [
        "# Fotos con que aprendió «Tengo una foto» (beta)",
        "",
        f"{len(filas)} fotos de {len(por_autor)} personas, de observaciones de iNaturalist publicadas en GBIF "
        f"(https://www.gbif.org/dataset/{INAT}). Solo CC0 y CC BY: cada foto, con su enlace y licencia, "
        "está en `datos/fuentes/modelo_foto/fotos.csv`. Las fotos no van dentro de la app; solo el modelo que aprendió de ellas.",
        "",
        "| Autor | Fotos | Licencias |",
        "| --- | --- | --- |",
    ]
    for autor, lic in sorted(por_autor.items(), key=lambda kv: kv[0].lower()):
        lineas.append(f"| {autor.replace('|', '/')} | {sum(lic.values())} | {', '.join(sorted(lic))} |")
    (RAIZ / "docs" / "FOTO_ID_CREDITOS.md").write_text("\n".join(lineas) + "\n")
    print(f"{len(por_autor)} autores → docs/FOTO_ID_CREDITOS.md")


if __name__ == "__main__":
    cmd = sys.argv[1] if len(sys.argv) > 1 else ""
    if cmd == "lista":
        lista()
    elif cmd == "buscar":
        buscar(sys.argv[2] if len(sys.argv) > 2 else None)
    elif cmd == "creditos":
        creditos()
    elif cmd == "bajar":
        bajar(Path(sys.argv[2]))
    else:
        print(__doc__)

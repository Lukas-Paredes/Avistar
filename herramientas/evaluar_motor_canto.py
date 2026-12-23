"""¿Acierta el motor de cantos? Lo prueba con grabaciones que nunca oyó.

Baja de GBIF (iNaturalist y xeno-canto) grabaciones de Chile y Argentina hechas DESPUÉS del
13 de enero de 2026, cuando se cerraron los datos con que se entrenó el motor, y sonidos de
ranas, insectos y mamíferos de Chile. Escucha los primeros 20 segundos igual que la app
(app/src/datos/oido.ts). Los audios son solo para medir: quedan en .cache y no se publican.

    python3 herramientas/motor_canto.py modelo
    python3 herramientas/evaluar_motor_canto.py      # necesita ffmpeg, onnxruntime y numpy; unos 5 minutos
"""
from __future__ import annotations

import concurrent.futures as cf
import json
import pathlib
import subprocess
import urllib.parse
import urllib.request

import motor_canto as mc

XC, INAT = "b1047888-ae52-4179-9dd5-5448ea342a24", "50c9509d-22c7-4a22-a47d-8c48425ef4a7"
AUDIO = mc.RAIZ / ".cache" / "evaluar_canto"
SEGUNDOS, LARGO, MINIMO, SEGURO = 20, 96000, 0.1, 0.7


def buscar(**consulta) -> list[dict]:
    salida, desde = [], 0
    while True:
        q = urllib.parse.urlencode({**consulta, "mediaType": "Sound", "limit": 300, "offset": desde})
        with urllib.request.urlopen(f"https://api.gbif.org/v1/occurrence/search?{q}", timeout=90) as r:
            d = json.load(r)
        for o in d["results"]:
            sonidos = [m["identifier"] for m in o.get("media", []) if m.get("type") == "Sound" and m.get("identifier")]
            if sonidos and o.get("species"):
                salida.append({"clave": o["key"], "especie": o["species"], "pais": consulta["country"], "url": sonidos[0]})
        desde += 300
        if d["endOfRecords"] or desde >= consulta.get("tope", 6000):
            return salida


def bajar(o: dict) -> bool:
    crudo, fuente = AUDIO / f"{o['clave']}.f32", AUDIO / f"{o['clave']}.src"
    if not crudo.exists():
        subprocess.run(["curl", "-sSL", "--retry", "2", "-m", "60", "-o", str(fuente), o["url"]], capture_output=True)
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", str(fuente), "-t", str(SEGUNDOS),
                        "-ac", "1", "-ar", "32000", "-f", "f32le", str(crudo)], capture_output=True)
        fuente.unlink(missing_ok=True)
    return crudo.exists() and crudo.stat().st_size > 9000


def escuchar(o: dict):
    import numpy as np
    import onnxruntime as ort
    if not hasattr(escuchar, "sesion"):
        op = ort.SessionOptions()
        op.intra_op_num_threads = 1
        escuchar.sesion = ort.InferenceSession(str(mc.MODELO), op)
    y = np.fromfile(AUDIO / f"{o['clave']}.f32", "f4")
    pico, mejor = 0.0, None
    for i in range(0, max(1, len(y) - LARGO // 2), LARGO):
        x = y[i:i + LARGO]
        pico = max(pico, float(np.abs(x).max()))
        if pico < 1e-3:
            continue
        x = np.pad(x / pico * 0.9, (0, LARGO - len(x))).astype("f4")
        p = escuchar.sesion.run(["predictions"], {"input": x[None]})[0][0]
        mejor = p if mejor is None else np.maximum(mejor, p)
    return o, None if mejor is None else mejor.tolist()


def main() -> None:
    especies = json.loads((mc.PROCESADOS / "especies.json").read_text(encoding="utf-8"))["especies"]
    zona = json.loads((mc.PROCESADOS / "zona_piloto.json").read_text(encoding="utf-8"))["especies"]
    clases = json.loads(mc.SALIDA.read_text(encoding="utf-8"))["clases"]
    sur = {e["nombre_cientifico"]: e["id"] for e in especies if zona.get(e["id"], {}).get("clase") in ("habitual", "ocasional")}
    posibles = [i for i, c in enumerate(clases) if c["id"] in set(sur.values())]
    AUDIO.mkdir(parents=True, exist_ok=True)
    pruebas = [{**o, "ave": True} for ds in (XC, INAT) for pais in ("CL", "AR")
               for o in buscar(datasetKey=ds, country=pais, taxonKey=212, eventDate="2026-01-13,2026-12-31") if o["especie"] in sur]
    for grupo in (131, 216, 359):  # anfibios, insectos, mamíferos
        pruebas += [{**o, "ave": False} for o in buscar(datasetKey=INAT, country="CL", taxonKey=grupo, tope=300)[:60]]
    with cf.ThreadPoolExecutor(8) as ex:
        pruebas = [o for o, ok in zip(pruebas, ex.map(bajar, pruebas)) if ok]
    with cf.ProcessPoolExecutor(4) as ex:
        oidas = [(o, p) for o, p in ex.map(escuchar, pruebas, chunksize=8) if p]
    for nombre, paises in (("Chile", {"CL"}), ("Chile y Argentina", {"CL", "AR"})):
        filas = []
        for o, p in oidas:
            if o["ave"] and o["pais"] in paises:
                orden = sorted(posibles, key=lambda i: -p[i])
                filas.append((sur[o["especie"]], [clases[i]["id"] for i in orden[:3]], p[orden[0]]))
        print(f"{nombre}: {len(filas)} grabaciones, {len({f[0] for f in filas})} especies")
        for minimo in (0, MINIMO, SEGURO):
            f = [x for x in filas if x[2] >= minimo]
            print(f"  puntaje ≥ {minimo}: responde {len(f) / len(filas):.0%}, primera {sum(v == t[0] for v, t, _ in f) / len(f):.0%}, "
                  f"entre las 3 primeras {sum(v in t for v, t, _ in f) / len(f):.0%}")
    otros = [max(p[i] for i in posibles) for o, p in oidas if not o["ave"]]
    print(f"Sin ave: {len(otros)} sonidos; sugiere un ave con seguridad en {sum(x >= SEGURO for x in otros)}")


if __name__ == "__main__":
    main()

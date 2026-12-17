"""Segunda pasada de la auditoría de cantos: ¿se parece cada canto de la app al
canto de la misma ave grabado EN CHILE?

Para cada ave con canto baja hasta 8 grabaciones de referencia hechas en Chile
(xeno-canto e iNaturalist vía GBIF; cualquier licencia, porque SOLO se usan para
comparar y no se publican) y, si hay menos de 3, completa con Argentina.
Saca la "huella" de BirdNET (la capa de 1024 números previa a la clasificación)
de cada tramo de 3 s donde BirdNET oye a esa ave, y compara el canto de la app
con las referencias por similitud coseno. Como vara usa cuánto se parecen las
referencias chilenas entre sí.

Uso (en el entorno /tmp/bn, ver auditar_cantos.py):
    python3 herramientas/comparar_cantos_chile.py referencias   # busca y baja
    python3 herramientas/comparar_cantos_chile.py comparar      # huellas y veredicto
Salida: datos/revision/cantos_comparacion_chile.json (sin audio).
"""
from __future__ import annotations

import concurrent.futures as cf
import json
import pathlib
import subprocess
import sys
import urllib.parse
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))
import verificar_cantos as vc  # noqa: E402

TRABAJO = pathlib.Path("/tmp/auditoria_cantos")
REF = TRABAJO / "ref"
SALIDA = RAIZ / "datos" / "revision" / "cantos_comparacion_chile.json"
XC_GBIF = "b1047888-ae52-4179-9dd5-5448ea342a24"
INAT_GBIF = "50c9509d-22c7-4a22-a47d-8c48425ef4a7"
MAX_REF = 8
MIN_REF = 3


def gbif(dataset: str, nombre: str, pais: str, limite: int) -> list[dict]:
    q = urllib.parse.urlencode({"datasetKey": dataset, "scientificName": nombre, "country": pais,
                                "mediaType": "Sound", "limit": limite})
    try:
        with urllib.request.urlopen(f"https://api.gbif.org/v1/occurrence/search?{q}", timeout=60) as r:
            d = json.load(r)
    except Exception as ex:  # noqa: BLE001
        print("gbif error", nombre, pais, ex, file=sys.stderr)
        return []
    out = []
    for o in d.get("results", []):
        sonidos = [m for m in o.get("media", []) if (m.get("type") or "").lower() == "sound"
                   or (m.get("identifier") or "").lower().endswith((".mp3", ".wav", ".m4a", ".ogg"))]
        if not sonidos:
            continue
        url = sonidos[0]["identifier"]
        out.append({"url": url, "pagina": o.get("references") or o.get("occurrenceID"), "pais": pais,
                    "fuente": "xc" if dataset == XC_GBIF else "inat",
                    "autor": o.get("recordedBy") or sonidos[0].get("creator") or "",
                    "clave": vc.clave(url) if ("xeno-canto" in url or "inaturalist" in url) else "g" + str(o.get("key"))})
    return out


def paso_referencias() -> None:
    especies = json.loads((RAIZ / "datos" / "procesados" / "especies.json").read_text())["especies"]
    REF.mkdir(parents=True, exist_ok=True)
    hecho = json.loads(SALIDA.read_text()) if SALIDA.exists() else {"aves": {}}
    for e in especies:
        s = e.get("sonido")
        if not s or e["nombre_cientifico"] in hecho["aves"] and hecho["aves"][e["nombre_cientifico"]].get("referencias"):
            continue
        actual = vc.clave(s["archivo"]) if ("xeno-canto" in s["archivo"] or "inaturalist" in s["archivo"]) else None
        refs = []
        for pais in ("CL", "AR"):
            if pais == "AR" and len(refs) >= MIN_REF:
                break
            refs += gbif(XC_GBIF, e["nombre_cientifico"], pais, MAX_REF)
            refs += gbif(INAT_GBIF, e["nombre_cientifico"], pais, 4)
        vistos, limpios = set(), []
        for r in refs:
            if r["clave"] == actual or r["clave"] in vistos:
                continue
            vistos.add(r["clave"])
            limpios.append(r)
        limpios = sorted(limpios, key=lambda r: (r["pais"] != "CL", r["fuente"] != "xc"))[:MAX_REF]
        hecho["aves"][e["nombre_cientifico"]] = {"id": e["id"], "nombre_comun": e["nombre_comun"],
                                                 "actual": actual, "referencias": limpios}
        print(e["nombre_comun"], len(limpios), "refs", flush=True)
        SALIDA.write_text(json.dumps(hecho, ensure_ascii=False, indent=1))
    todas = [r for a in hecho["aves"].values() for r in a["referencias"]]
    with cf.ThreadPoolExecutor(6) as ex:
        res = list(ex.map(lambda r: vc.bajar(r["url"], REF / (r["clave"] + ".audio")), todas))
    for r, ok in zip(todas, res):
        r["bajado"] = ok
    SALIDA.write_text(json.dumps(hecho, ensure_ascii=False, indent=1))
    print("bajadas", sum(res), "/", len(todas))


def cargar_audio(ruta: pathlib.Path):
    import numpy as np
    wav = TRABAJO / "tmp_cmp.wav"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(ruta), "-ac", "1", "-ar", "48000", "-t", "120",
                    "-f", "wav", str(wav)], capture_output=True)
    import soundfile as sf
    y, _ = sf.read(str(wav), dtype="float32")
    if y.ndim > 1:
        y = y.mean(axis=1)
    n = 144000
    tramos = [y[i:i + n] for i in range(0, max(len(y) - n // 2, 1), n // 2)]
    tramos = [np.pad(t, (0, n - len(t))) if len(t) < n else t for t in tramos]
    return np.array(tramos, dtype="float32")


_INTERP = None


def interprete(analizador):
    """Intérprete propio que conserva los tensores intermedios (la huella)."""
    global _INTERP
    if _INTERP is None:
        from ai_edge_litert.interpreter import Interpreter
        it = Interpreter(model_path=analizador.model_path, num_threads=2, experimental_preserve_all_tensors=True)
        it.allocate_tensors()
        _INTERP = (it, it.get_input_details()[0]["index"], it.get_output_details()[0]["index"])
    return _INTERP


def huellas(analizador, tramos):
    """Devuelve (huellas 1024-d, probabilidades por especie) por tramo."""
    import numpy as np
    it, entrada, salida = interprete(analizador)
    emb, prob = [], []
    for i in range(0, len(tramos), 8):
        lote = tramos[i:i + 8]
        it.resize_tensor_input(entrada, [len(lote), lote.shape[1]])
        it.allocate_tensors()
        it.set_tensor(entrada, lote)
        it.invoke()
        logit = it.get_tensor(salida)
        emb.append(it.get_tensor(salida - 1).copy())
        prob.append(1 / (1 + np.exp(-logit)))
    return np.concatenate(emb), np.concatenate(prob)


def vocal(analizador, ruta, objetivo_idx, umbral=0.2):
    """Huellas de los tramos donde BirdNET oye a la especie (normalizadas)."""
    import numpy as np
    tramos = cargar_audio(ruta)
    emb, prob = huellas(analizador, tramos)
    conf = prob[:, objetivo_idx].max(axis=1) if objetivo_idx else np.zeros(len(emb))
    sel = conf >= umbral
    if sel.sum() == 0:
        return None, float(conf.max())
    h = emb[sel]
    h = h / (np.linalg.norm(h, axis=1, keepdims=True) + 1e-9)
    return h, float(conf.max())


def similitud(a, b) -> float:
    """Promedio, sobre los tramos de A, del mejor parecido con algún tramo de B."""
    import numpy as np
    m = a @ b.T
    return float(np.sort(m.max(axis=1))[-5:].mean())


def paso_comparar() -> None:
    import numpy as np
    from birdnetlib.analyzer import Analyzer
    analizador = Analyzer()
    etiquetas = analizador.labels
    por_nombre = {}
    for i, lab in enumerate(etiquetas):
        por_nombre.setdefault(lab.split("_")[0], []).append(i)
    en = vc.etiquetas_birdnet()
    datos = json.loads(SALIDA.read_text())
    for nombre, a in datos["aves"].items():
        if "veredicto" in a:
            continue
        objetivo = vc.nombres_birdnet(nombre, en.get(nombre), en)
        idx = [i for n in objetivo for i in por_nombre.get(n, [])]
        actual = TRABAJO / "audio" / (a["actual"] + ".audio") if a["actual"] else None
        if not actual or not actual.exists():
            a.update({"veredicto": "sin audio", "parecido": None})
            continue
        hc, conf_c = vocal(analizador, actual, idx)
        refs = []
        for r in a["referencias"]:
            if not r.get("bajado"):
                continue
            try:
                h, conf = vocal(analizador, REF / (r["clave"] + ".audio"), idx)
            except Exception as ex:  # noqa: BLE001
                print("error", r["clave"], ex, file=sys.stderr)
                continue
            r["birdnet"] = round(conf, 3)
            if h is not None:
                refs.append(h)
        a["refs_con_voz"] = len(refs)
        if hc is None:
            a.update({"veredicto": "sale", "motivo": "BirdNET no oye a la especie en el canto de la app", "parecido": None})
        elif len(refs) < 2:
            a.update({"veredicto": "sin referencia", "motivo": f"solo {len(refs)} grabaciones chilenas/argentinas con la especie audible", "parecido": None})
        else:
            todas = np.concatenate(refs)
            parecido = similitud(hc, todas)
            vara = [similitud(refs[i], np.concatenate(refs[:i] + refs[i + 1:])) for i in range(len(refs))]
            a.update({"parecido": round(parecido, 3), "vara_min": round(min(vara), 3), "vara_media": round(float(np.mean(vara)), 3)})
            if parecido >= min(vara):
                a.update({"veredicto": "calza", "motivo": f"se parece a las chilenas tanto como ellas entre sí ({parecido:.2f} ≥ {min(vara):.2f})"})
            elif parecido >= min(vara) - 0.05:
                a.update({"veredicto": "dudoso", "motivo": f"un poco menos parecido que las chilenas entre sí ({parecido:.2f} vs {min(vara):.2f})"})
            else:
                a.update({"veredicto": "sale", "motivo": f"no se parece al canto chileno ({parecido:.2f} vs {min(vara):.2f})"})
        print(a["nombre_comun"], a["veredicto"], a.get("parecido"), a.get("vara_min"), flush=True)
        SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=1))




def paso_aplicar() -> None:
    """Saca de especies.json los cantos que no calzan con el canto chileno
    (veredicto "sale" o "dudoso": con duda, sin canto). Los que no tienen
    grabación chilena para comparar (migratorias, pelágicas) se quedan y se anotan."""
    datos = json.loads(SALIDA.read_text())
    ruta = RAIZ / "datos" / "procesados" / "especies.json"
    esp = json.loads(ruta.read_text())
    fuera = []
    for e in esp["especies"]:
        a = datos["aves"].get(e["nombre_cientifico"])
        if not a or not e.get("sonido"):
            continue
        bajadas = sum(1 for r in a["referencias"] if r.get("bajado"))
        if a["veredicto"] == "sin referencia" and bajadas >= 3 and a.get("refs_con_voz", 0) == 0:
            a["veredicto"], a["motivo"] = "dudoso", f"BirdNET no oye a la especie en ninguna de las {bajadas} grabaciones chilenas: no sirve para comprobarla"
        if a["veredicto"] in ("sale", "dudoso"):
            a["sonido_quitado"] = e["sonido"]
            e["sonido"] = None
            fuera.append(e["id"])
    ruta.write_text(json.dumps(esp, ensure_ascii=False, indent=1) + "\n")
    SALIDA.write_text(json.dumps(datos, ensure_ascii=False, indent=1))
    print("sin canto por la segunda pasada:", len(fuera), fuera)


if __name__ == "__main__":
    {"referencias": paso_referencias, "comparar": paso_comparar, "aplicar": paso_aplicar}[sys.argv[1]]()

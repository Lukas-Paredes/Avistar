#!/usr/bin/env python3
"""Comprueba ESCUCHANDO (con un clasificador de cantos) que cada canto sea de su ave.

La revisión de docs/REVISION_CANTOS.md se hizo solo con metadatos. Esta baja
cada audio y lo pasa por BirdNET (Cornell Lab / TU Chemnitz), un modelo que
reconoce más de 6.000 aves por su sonido. Además baja grabaciones de
referencia de la misma especie (xeno-canto vía GBIF, de OTROS grabadores) y
las pasa por el mismo modelo, para saber si el modelo conoce bien esa ave.

Las referencias se usan solo para comparar: no se guardan en el repo ni van
en la app (muchas son NC). BirdNET es solo una herramienta de revisión: no se
incluye en la app.

Necesita un entorno aparte (no es biblioteca estándar):
    python3 -m venv /tmp/bn && /tmp/bn/bin/pip install birdnetlib ai-edge-litert \
        librosa audioread resampy soundfile audioop-lts
    (si birdnetlib pide tflite_runtime: crear tflite_runtime/interpreter.py con
     `from ai_edge_litert.interpreter import *` dentro de site-packages)

Uso:
    python3 herramientas/verificar_cantos.py lista           # cantos a revisar (+ candidatos)
    python3 herramientas/verificar_cantos.py descargar       # baja audios y referencias
    /tmp/bn/bin/python herramientas/verificar_cantos.py escuchar
    python3 herramientas/verificar_cantos.py veredicto       # datos/revision/cantos_verificacion.json

Veredictos (por grabación):
    coincide     BirdNET oye el ave con confianza >= 0,5, o es lo más
                 probable del audio con >= 0,25.
    no_coincide  BirdNET oye otra ave con >= 0,5, el ave esperada no pasa de
                 0,1, y el modelo sí reconoce esa ave en las referencias.
    dudoso       todo lo demás (incluye aves que el modelo no conoce): se
                 revisa a ojo el espectrograma frente a las referencias.
    sin_audio    no se pudo bajar (red bloqueada): NO cuenta como bueno.
"""

from __future__ import annotations

import concurrent.futures as cf
import json
import pathlib
import re
import subprocess
import sys
import urllib.parse
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
ESPECIES = RAIZ / "datos" / "procesados" / "especies.json"
XC = RAIZ / "datos" / "fuentes" / "xenocanto" / "grabaciones.json"
SALIDA = RAIZ / "datos" / "revision" / "cantos_verificacion.json"
# Audios y referencias: fuera del repo (pesan y las referencias pueden ser NC).
TRABAJO = pathlib.Path("/tmp/verificar_cantos")
LISTA = TRABAJO / "lista.json"
OIDO = TRABAJO / "birdnet.json"
XC_GBIF = "b1047888-ae52-4179-9dd5-5448ea342a24"  # xeno-canto publicado en GBIF
CANDIDATOS_XC = 3  # grabaciones alternativas a revisar por ave
CANDIDATOS_IN = 5
INAT = RAIZ / "datos" / "fuentes" / "inaturalist" / "sonidos.json"

UMBRAL_SI = 0.5
UMBRAL_TOP = 0.25
UMBRAL_NO = 0.1


def get_json(url: str):
    req = urllib.request.Request(url, headers={"User-Agent": "avistar-revision/1.0"})
    with urllib.request.urlopen(req, timeout=60) as r:
        return json.load(r)


def clave(url: str) -> str:
    """Nombre de archivo estable para una URL de audio."""
    if "xeno-canto.org" in url:
        num = url.rstrip("/").split("/")[-2] if url.endswith("/download") else url.split("/XC")[-1].split("-")[0]
        return f"xc{num}"
    if "inaturalist" in url:
        return "inat" + url.split("/sounds/")[1].split(".")[0]
    return "wm_" + urllib.parse.unquote(url.rsplit("/", 1)[-1]).replace(" ", "_")[:80]


def orden_xc(g: dict) -> tuple:
    calidad = {"A": 0, "B": 1, "C": 2, "D": 3, "E": 4}
    return ((g.get("cnt") or "").lower() != "chile", calidad.get(g.get("q") or "", 5),
            "song" not in (g.get("type") or "").lower(), -int(g.get("id") or 0))


def paso_lista() -> None:
    """Canto actual de cada ave + hasta CANDIDATOS_XC alternativas de xeno-canto
    con licencia válida (por si hay que reemplazar)."""
    sys.path.insert(0, str(RAIZ / "herramientas"))
    import descargar_especies as de  # noqa: E402
    import especies as esp  # noqa: E402
    especies = json.loads(ESPECIES.read_text())["especies"]
    xc = json.loads(XC.read_text())["especies"]
    inat = json.loads(INAT.read_text())["especies"]
    paginas: dict[str, set] = {}
    for n, v in inat.items():
        for x in v.get("validas", []):
            paginas.setdefault(x.get("pagina"), set()).add(n)
    compartidos = {p for p, ns in paginas.items() if len(ns) > 1}
    lista = []
    for e in especies:
        nombre = e["nombre_cientifico"]
        validas = [g for g in (xc.get(nombre) or {}).get("validas", [])
                   if esp.licencia_sonido_valida(de.licencia_xc(g.get("lic")))
                   and g.get("rec") and g.get("file")
                   and f"{g.get('gen', '')} {g.get('sp', '')}".lower() == nombre.lower()
                   and (g.get("playback-used") or "").lower() != "yes"]
        validas.sort(key=orden_xc)
        audios = []
        if e.get("sonido"):
            s = e["sonido"]
            audios.append({"archivo": s["archivo"], "pagina": s["pagina"], "autor": s["autor"],
                           "licencia": s["licencia"], "actual": True})
        for g in validas[:CANDIDATOS_XC + 1]:
            if not any(a["archivo"] == g["file"] for a in audios):
                audios.append({"archivo": g["file"], "pagina": g["url"], "autor": g["rec"],
                               "licencia": de.licencia_xc(g["lic"]), "actual": False,
                               "en": g.get("en")})
        audios = audios[:CANDIDATOS_XC + 1]
        cand_in = [x for x in (inat.get(nombre) or {}).get("validas", [])
                   if x.get("pagina") not in compartidos and x.get("archivo") and x.get("autor")
                   and esp.licencia_sonido_valida(x.get("licencia"))
                   and (x.get("especie") or "").lower() == nombre.lower()]
        cand_in.sort(key=de_orden_in)
        for x in cand_in[:CANDIDATOS_IN]:
            if not any(a["pagina"] == x["pagina"] for a in audios):
                audios.append({"archivo": x["archivo"], "pagina": x["pagina"], "autor": x["autor"],
                               "licencia": x["licencia"], "actual": False})
        if audios:
            lista.append({"id": e["id"], "nombre_cientifico": nombre,
                          "nombre_comun": e["nombre_comun"], "audios": audios})
    TRABAJO.mkdir(parents=True, exist_ok=True)
    LISTA.write_text(json.dumps(lista, ensure_ascii=False, indent=1))
    print(len(lista), "aves;", sum(len(x["audios"]) for x in lista), "audios")


def de_orden_in(s: dict) -> tuple:
    """iNaturalist: primero las que ya cumplían la regla estricta (solo sonido,
    uno, sin comentario), después de Chile."""
    estricta = s.get("fotos") == 0 and s.get("sonidos") == 1 and s.get("comentario") is False
    return (not estricta, s.get("pais") != "CL")


def bajar(url: str, destino: pathlib.Path) -> bool:
    if destino.exists() and destino.stat().st_size > 1000:
        return True
    if "commons.wikimedia.org/wiki/Special:FilePath/" in url:
        nombre = urllib.parse.unquote(url.split("Special:FilePath/")[1]).replace(" ", "_")
        import hashlib
        h = hashlib.md5(nombre.encode()).hexdigest()
        url = f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(nombre)}"
    if destino.exists():
        destino.unlink()
    r = subprocess.run(["curl", "-sfL", "-m", "120", "-A", "avistar-revision/1.0", "-o",
                        str(destino), url], capture_output=True)
    ok = r.returncode == 0 and destino.exists() and destino.stat().st_size > 1000
    xc = re.search(r"XC(\d+)\.\w+$", url)
    if not ok and "wikimedia.org" in url and xc:
        # Commons responde 429 a menudo; si el archivo es copia de xeno-canto,
        # se baja el mismo audio desde allá.
        return bajar(f"https://xeno-canto.org/{xc.group(1)}/download", destino)
    if not ok and destino.exists():
        destino.unlink()
    return ok


def referencias(nombre: str, excluir_autores: set[str], excluir_ids: set[str]) -> list[dict]:
    """Hasta 4 grabaciones de xeno-canto de la especie (cualquier licencia, solo
    para comparar) de grabadores distintos a los de los audios revisados."""
    m = get_json("https://api.gbif.org/v1/species/match?" + urllib.parse.urlencode({"name": nombre, "class": "Aves"}))
    key = m.get("speciesKey") or m.get("usageKey")
    if not key:
        return []
    d = get_json("https://api.gbif.org/v1/occurrence/search?" + urllib.parse.urlencode(
        {"datasetKey": XC_GBIF, "taxonKey": key, "mediaType": "Sound", "limit": 60}))
    filas = d.get("results", [])
    filas.sort(key=lambda r: r.get("countryCode") != "CL")
    refs, autores = [], set()
    for r in filas:
        autor = (r.get("recordedBy") or "").strip()
        xcid = (r.get("references") or "").rsplit("XC", 1)[-1]
        mp3 = next((x["identifier"] for x in r.get("media", [])
                    if (x.get("identifier") or "").endswith(".mp3")), None)
        if not mp3 or xcid in excluir_ids or autor.lower() in excluir_autores or autor in autores:
            continue
        autores.add(autor)
        refs.append({"archivo": mp3, "xc": xcid, "autor": autor, "pais": r.get("countryCode"),
                     "licencia": r.get("license")})
        if len(refs) == 4:
            break
    return refs


def paso_descargar() -> None:
    lista = json.loads(LISTA.read_text())
    (TRABAJO / "audio").mkdir(parents=True, exist_ok=True)
    (TRABAJO / "ref").mkdir(parents=True, exist_ok=True)

    def una(ave):
        for a in ave["audios"]:
            a["clave"] = clave(a["archivo"])
            a["bajado"] = bajar(a["archivo"], TRABAJO / "audio" / (a["clave"] + ".audio"))
        if "referencias" not in ave:
            try:
                ave["referencias"] = referencias(
                    ave["nombre_cientifico"], {a["autor"].lower() for a in ave["audios"]},
                    {a["pagina"].rstrip("/").rsplit("/", 1)[-1] for a in ave["audios"]})
            except Exception as ex:  # noqa: BLE001
                print("ref", ave["nombre_cientifico"], ex)
                ave["referencias"] = []
        for r in ave["referencias"]:
            r["bajado"] = bajar(r["archivo"], TRABAJO / "ref" / f"xc{r['xc']}.mp3")
        return ave

    with cf.ThreadPoolExecutor(4) as ex:
        lista = list(ex.map(una, lista))
    LISTA.write_text(json.dumps(lista, ensure_ascii=False, indent=1))
    print("audios bajados:", sum(a["bajado"] for x in lista for a in x["audios"]), "de",
          sum(len(x["audios"]) for x in lista))
    print("referencias bajadas:", sum(r["bajado"] for x in lista for r in x["referencias"]))


def oir(analizador, Recording, ruta: pathlib.Path) -> dict[str, float]:
    rec = Recording(analizador, str(ruta), min_conf=0.05)
    rec.analyze()
    maximo: dict[str, float] = {}
    for d in rec.detections:
        n = d["scientific_name"]
        maximo[n] = max(maximo.get(n, 0), round(d["confidence"], 3))
    return maximo


def paso_escuchar() -> None:
    """Corre BirdNET (necesita el entorno aparte). Guarda, por archivo, la
    confianza máxima de cada especie en cualquier tramo de 3 s."""
    from birdnetlib import Recording
    from birdnetlib.analyzer import Analyzer
    analizador = Analyzer()
    hecho = json.loads(OIDO.read_text()) if OIDO.exists() else {}
    lista = json.loads(LISTA.read_text())
    archivos = [TRABAJO / "audio" / (a["clave"] + ".audio") for x in lista for a in x["audios"] if a.get("bajado")]
    archivos += [TRABAJO / "ref" / f"xc{r['xc']}.mp3" for x in lista for r in x["referencias"] if r.get("bajado")]
    for i, f in enumerate(archivos):
        if f.name in hecho and "_error" not in hecho[f.name]:
            continue
        maximo: dict[str, float] = {}
        try:
            maximo = oir(analizador, Recording, f)
        except Exception:  # noqa: BLE001
            # BirdNET no lee algunos .m4a de iNaturalist: se pasan a wav.
            wav = TRABAJO / "tmp.wav"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(f), "-ac", "1",
                            "-ar", "48000", str(wav)], capture_output=True)
            try:
                maximo = oir(analizador, Recording, wav)
            except Exception as ex:  # noqa: BLE001
                maximo = {"_error": str(ex)[:200]}
        hecho[f.name] = maximo
        if i % 20 == 0:
            OIDO.write_text(json.dumps(hecho))
            print(i, "/", len(archivos), flush=True)
    OIDO.write_text(json.dumps(hecho))


def etiquetas_birdnet() -> dict[str, str]:
    """Nombre científico -> nombre en inglés, según las etiquetas de BirdNET."""
    ruta = next(pathlib.Path("/tmp/bn").glob("**/BirdNET_GLOBAL_6K_V2.4_Labels.txt"), None)
    if not ruta:
        return {}
    return dict(line.strip().split("_", 1) for line in ruta.read_text().splitlines() if "_" in line)


# Nombres que BirdNET (taxonomía Clements 2021) escribe distinto.
def leer_revision(nombre: str) -> dict:
    """Archivo de datos/revision/ sin sus claves de nota ("_...")."""
    ruta = RAIZ / "datos" / "revision" / nombre
    if not ruta.exists():
        return {}
    return {k: v for k, v in json.loads(ruta.read_text()).items() if not k.startswith("_")}


SINONIMOS = leer_revision("cantos_sinonimos.json")


def nombres_birdnet(nombre: str, en: str | None, etiquetas: dict[str, str]) -> set[str]:
    nombres = {nombre}
    nombres.update(SINONIMOS.get(nombre, []))
    if en:
        nombres.update(s for s, e in etiquetas.items() if e.lower() == en.lower())
    return nombres


def juzgar(oido: dict, objetivo: set[str], conocida: bool) -> tuple[str, float, str, float]:
    oido = {k: v for k, v in oido.items() if not k.startswith("_")}
    propio = max((v for k, v in oido.items() if k in objetivo), default=0.0)
    otras = {k: v for k, v in oido.items() if k not in objetivo}
    otra, conf_otra = max(otras.items(), key=lambda kv: kv[1], default=("", 0.0))
    if propio >= UMBRAL_SI or (propio >= UMBRAL_TOP and propio >= conf_otra):
        v = "coincide"
    elif conf_otra >= UMBRAL_SI and propio < UMBRAL_NO and conocida:
        v = "no_coincide"
    else:
        v = "dudoso"
    return v, propio, otra, conf_otra


def paso_veredicto() -> None:
    lista = json.loads(LISTA.read_text())
    oido = json.loads(OIDO.read_text())
    etiquetas = etiquetas_birdnet()
    revision_ojo = leer_revision("cantos_revision_ojo.json")
    salida = {"metodo": "BirdNET V2.4 + referencias xeno-canto de otros grabadores; ver herramientas/verificar_cantos.py",
              "umbrales": {"coincide": UMBRAL_SI, "coincide_si_es_lo_mas_probable": UMBRAL_TOP,
                           "no_coincide_otra_ave": UMBRAL_SI, "no_coincide_propia_menor_a": UMBRAL_NO},
              "aves": {}}
    for ave in lista:
        en = next((a.get("en") for a in ave["audios"] if a.get("en")), None)
        objetivo = nombres_birdnet(ave["nombre_cientifico"], en, etiquetas)
        en_modelo = any(o in etiquetas for o in objetivo)
        refs = []
        for r in ave["referencias"]:
            o = oido.get(f"xc{r['xc']}.mp3")
            if o is None:
                continue
            refs.append(max((v for k, v in o.items() if k in objetivo), default=0.0))
        conocida = en_modelo and any(v >= UMBRAL_SI for v in refs)
        audios = []
        for a in ave["audios"]:
            fila = {"pagina": a["pagina"], "archivo": a["archivo"], "actual": a["actual"], "autor": a["autor"]}
            o = oido.get(a.get("clave", "") + ".audio")
            if not a.get("bajado") or o is None:
                fila["veredicto"] = "sin_audio"
            else:
                v, propio, otra, conf_otra = juzgar(o, objetivo, conocida)
                fila.update({"veredicto": v, "confianza_ave": propio,
                             "otra_ave": otra or None, "confianza_otra": conf_otra})
                ojo = revision_ojo.get(a["pagina"])
                if ojo:
                    fila["veredicto_birdnet"] = v
                    fila["veredicto"] = ojo["veredicto"]
                    fila["nota"] = ojo["nota"]
            audios.append(fila)
        salida["aves"][ave["nombre_cientifico"]] = {
            "id": ave["id"], "nombre_comun": ave["nombre_comun"], "en_birdnet": en_modelo,
            "birdnet_reconoce_referencias": conocida, "referencias_confianza": refs,
            "audios": audios}
    SALIDA.write_text(json.dumps(salida, ensure_ascii=False, indent=1) + "\n")
    actuales = [a for x in salida["aves"].values() for a in x["audios"] if a["actual"]]
    cuenta: dict[str, int] = {}
    for a in actuales:
        cuenta[a["veredicto"]] = cuenta.get(a["veredicto"], 0) + 1
    print("cantos actuales:", len(actuales), cuenta)


if __name__ == "__main__":
    pasos = {"lista": paso_lista, "descargar": paso_descargar, "escuchar": paso_escuchar,
             "veredicto": paso_veredicto}
    if len(sys.argv) != 2 or sys.argv[1] not in pasos:
        print(__doc__)
        sys.exit(1)
    pasos[sys.argv[1]]()

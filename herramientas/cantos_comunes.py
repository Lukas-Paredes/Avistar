"""Cantos de las 30 aves más comunes del sur, dentro de la app.

Para cada ave de ELEGIDOS baja la grabación, busca el trozo (hasta 20 s) donde el motor de cantos la oye
más clara y con menos aves ajenas, lo recorta, le empareja el volumen y lo guarda como mp3 chico. Así el
canto suena sin señal y desde el principio se oye el ave correcta. Después vuelve a oír el mp3 terminado:
si no pasa la regla, el ave no entra.

Regla: el ave es la más fuerte del trozo con puntaje >= 0,7, y ninguna otra ave llega a 0,5 en más tramos.
La elección de cada grabación (parecido con las chilenas) está en docs/AVES_COMUNES.md.

    python3 herramientas/motor_canto.py modelo
    python3 herramientas/cantos_comunes.py          # necesita ffmpeg, onnxruntime y numpy

Salida: datos/procesados/cantos/<id>.mp3, datos/procesados/cantos.json, y los campos `sonido` de especies.json
"""
from __future__ import annotations

import json
import pathlib
import subprocess
import tempfile

import motor_canto as mc

HZ, TRAMO, PASO, LARGO_S = 32000, 96000, 48000, 20
CARPETA = mc.PROCESADOS / "cantos"
SALIDA = mc.PROCESADOS / "cantos.json"
VERIFICACION = mc.RAIZ / "datos" / "revision" / "cantos_verificacion.json"
FECHA = "2026-12-30"
XC, INAT = "https://xeno-canto.org/sounds/uploaded/", "https://static.inaturalist.org/sounds/"
PAG_INAT = "https://www.inaturalist.org/sounds/"

# id → grabación nueva (página, archivo, autor, licencia, lugar). None: se queda la que ya tenía especies.json.
ELEGIDOS: dict[str, tuple | None] = {
    # Sin canto hasta ahora
    "milvago-chimango": (PAG_INAT + "1382175", INAT + "1382175.wav?1745063831", "Eric Schmidt", "CC BY 4.0", "Los Ríos, Chile"),
    "tachycineta-leucopyga": (PAG_INAT + "1293838", INAT + "1293838.m4a?1737984962", "Valentín Alfano", "CC BY 4.0", "Neuquén, Argentina"),
    "larus-dominicanus": (PAG_INAT + "1669730", INAT + "1669730.wav?1760652687", "Nicolas Olejnik", "CC BY 4.0", "Neuquén, Argentina"),
    "spinus-barbatus": (PAG_INAT + "2023633", INAT + "2023633.m4a?1781538343", "Camila", "CC0 1.0", "Región Metropolitana, Chile"),
    "sicalis-luteola": (PAG_INAT + "564577", INAT + "564577.m4a?1668762652", "Lauu", "CC BY 4.0", "Buenos Aires, Argentina"),
    "aphrastura-spinicauda": (PAG_INAT + "1390738", INAT + "1390738.wav?1745394835", "Eric Schmidt", "CC BY 4.0", "Los Ríos, Chile"),
    # Cambiados: en la grabación anterior se oía más otra ave, o no se pudo bajar para revisarla (zorzal)
    "scelorchilus-rubecula": (PAG_INAT + "927099", INAT + "927099.mp3?1710340895", "Christoph Moning", "CC BY 4.0", "Maule, Chile"),
    "elaenia-albiceps": (PAG_INAT + "927073", INAT + "927073.mp3?1710339412", "Christoph Moning", "CC BY 4.0", "Los Lagos, Chile"),
    "anas-flavirostris": (PAG_INAT + "1198036", INAT + "1198036.wav?1725983025", "Naelin", "CC BY 4.0", "Buenos Aires, Argentina"),
    "turdus-falcklandii": (PAG_INAT + "58145", INAT + "58145.mp3?1581998843", "Leonardo Mondaca Lara", "CC BY 4.0", "Los Lagos, Chile"),
    # Se quedan
    "vanellus-chilensis": None, "theristicus-melanopis": None, "sephanoides-sephaniodes": None,
    "troglodytes-musculus": None, "passer-domesticus": None, "zonotrichia-capensis": None,
    "cinclodes-patagonicus": None, "curaeus-curaeus": None, "mimus-thenca": None, "sturnella-loyca": None,
}
# La dirección corta de xeno-canto (/download) no responde desde el servidor donde se arma: se usa la del archivo mismo.
DIRECTO = {
    "https://xeno-canto.org/1152146/download": XC + "WYRMCTPCIX/XC1152146-passer-domesticus-02072026-4.wav",
    "https://xeno-canto.org/202064/download": XC + "UDUQPFTPOE/XC202064-Gabriele%20Magurno%20-%20Zonotrichia%20Capensis.mp3",
}


def leer_audio(ruta: str):
    import numpy as np
    crudo = subprocess.run(["ffmpeg", "-nostdin", "-v", "error", "-i", ruta, "-ac", "1", "-ar", str(HZ), "-f", "f32le", "-"],
                           capture_output=True, check=True).stdout
    return np.frombuffer(crudo, "f4")


def oir(y, sesion):
    """Puntajes por tramo de 3 s (uno cada 1,5 s), igual que en la app."""
    import numpy as np
    filas, pico = [], 1e-3
    for a in range(0, max(1, len(y) - PASO), PASO):
        x = y[a:a + TRAMO]
        pico = max(pico, float(np.abs(x).max()))
        x = np.pad(x / pico * 0.9, (0, TRAMO - len(x))).astype("f4")
        filas.append(sesion.run(["predictions"], {"input": x[None]})[0][0])
    return np.array(filas)


def medir(p, k: int, aves) -> dict:
    import numpy as np
    otras = np.where(aves, p, 0)
    otras[:, k] = 0
    b = int(otras.max(0).argmax())
    return {"puntaje": round(float(p[:, k].max()), 2), "tramos": int((p[:, k] >= 0.5).sum()), "de": len(p), "otra": b,
            "otra_puntaje": round(float(otras[:, b].max()), 2), "otra_tramos": int((otras.max(1) >= 0.5).sum())}


def mejor_trozo(p, k: int, aves) -> tuple[int, int]:
    """Primer y último tramo del trozo con más canto propio y menos ajeno; parte cuando el ave empieza."""
    import numpy as np
    otras = np.where(aves, p, 0)
    otras[:, k] = 0
    nota = np.minimum(p[:, k], 0.9) - 1.5 * np.where(otras.max(1) >= 0.4, otras.max(1), 0) - 0.05
    tope = int(LARGO_S / 1.5) - 1
    opciones = [(float(nota[a:b].sum()), a, b) for a in range(len(p)) for b in range(a + min(3, len(p)), min(len(p), a + tope) + 1)]
    _, a, b = max(opciones or [(0.0, 0, len(p))])
    return a, b


def main() -> None:
    import numpy as np
    import onnxruntime as ort
    doc = json.loads((mc.PROCESADOS / "especies.json").read_text(encoding="utf-8"))
    especies = {e["id"]: e for e in doc["especies"]}
    clases = json.loads(mc.SALIDA.read_text(encoding="utf-8"))["clases"]
    ids, aves = [c.get("id") for c in clases], np.array([c["tipo"] == "ave" for c in clases])
    sesion = ort.InferenceSession(str(mc.MODELO))
    ver = json.loads(VERIFICACION.read_text(encoding="utf-8"))
    CARPETA.mkdir(exist_ok=True)
    salida = {}
    for id_, nueva in ELEGIDOS.items():
        e, k = especies[id_], ids.index(id_)
        lugar = None
        if nueva:
            pagina, archivo, autor, licencia, lugar = nueva
            sonido = {"archivo": archivo, "pagina": pagina, "autor": autor, "licencia": licencia, "fecha": FECHA}
        else:
            sonido = e["sonido"]
        with tempfile.TemporaryDirectory() as tmp:
            f = f"{tmp}/original"
            subprocess.run(["curl", "-sSfL", "--retry", "2", "-m", "90", "-o", f, DIRECTO.get(sonido["archivo"], sonido["archivo"])], check=True)
            y = leer_audio(f)[:120 * HZ]
        a, b = mejor_trozo(oir(y, sesion), k, aves)
        x = y[a * PASO:(b - 1) * PASO + TRAMO]
        x = x[:LARGO_S * HZ]
        # Volumen parejo: los momentos fuertes de todos los cantos quedan igual, sin pasarse del tope.
        ventanas = np.sqrt((x[:len(x) // 1600 * 1600].reshape(-1, 1600) ** 2).mean(1))
        x = x * (0.16 / max(float(np.percentile(ventanas, 95)), 1e-5))
        x = x * min(1.0, 0.95 / max(float(np.abs(x).max()), 1e-5))
        borde = int(0.15 * HZ)
        x[:borde] *= np.linspace(0, 1, borde)
        x[-borde:] *= np.linspace(1, 0, borde)
        destino = CARPETA / f"{id_}.mp3"
        subprocess.run(["ffmpeg", "-nostdin", "-y", "-v", "error", "-f", "f32le", "-ar", str(HZ), "-ac", "1", "-i", "-", "-c:a", "libmp3lame",
                        "-b:a", "80k", "-map_metadata", "-1", str(destino)], input=x.astype("f4").tobytes(), check=True)
        m = medir(oir(leer_audio(str(destino)), sesion), k, aves)
        m["otra"] = ids[m["otra"]]
        ok = m["puntaje"] >= 0.7 and m["tramos"] > m["otra_tramos"] and m["puntaje"] > m["otra_puntaje"] - 0.05
        print("entra  " if ok else "NO PASA", id_, m, f"{len(x) / HZ:.0f} s", flush=True)
        if not ok:
            destino.unlink()
            continue
        e["sonido"] = sonido
        e["faltantes"] = [t for t in e["faltantes"] if not t.startswith("sonido:")]
        salida[id_] = {"archivo": f"cantos/{id_}.mp3", "original": sonido["archivo"], "pagina": sonido["pagina"], "autor": sonido["autor"],
                       "licencia": sonido["licencia"], "lugar": lugar, "fecha": FECHA,
                       "cambios": f"recortado a {len(x) / HZ:.0f} s, volumen parejo y convertido a mp3", "comprobado": m}
        if nueva:
            ficha = ver["aves"].setdefault(e["nombre_cientifico"], {"id": id_, "nombre_comun": e["nombre_comun"], "audios": []})
            for v in ficha["audios"]:
                v["actual"] = False
            ficha["audios"] = [v for v in ficha["audios"] if v["pagina"] != sonido["pagina"]] + [{
                "pagina": sonido["pagina"], "archivo": sonido["archivo"], "actual": True, "autor": sonido["autor"], "veredicto": "coincide",
                "confianza_ave": m["puntaje"], "revisado_con": "motor de la app (BirdNET+ V3.0), herramientas/cantos_comunes.py, " + FECHA}]
    guardar(SALIDA, {"version_formato": 1, "descripcion": "Trozo de canto que va dentro de la app (suena sin internet). Ver docs/AVES_COMUNES.md",
                     "cantos": salida})
    guardar(mc.PROCESADOS / "especies.json", doc)
    guardar(VERIFICACION, ver)
    print(len(salida), "cantos,", sum(f.stat().st_size for f in CARPETA.glob("*.mp3")) // 1000, "KB")


def guardar(ruta: pathlib.Path, doc: dict) -> None:
    ruta.write_text(json.dumps(doc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()

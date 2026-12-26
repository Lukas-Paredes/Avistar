"""Motor para reconocer aves por su canto dentro del teléfono, sin internet.

Parte de BirdNET+ V3.0 (pesos con licencia Apache 2.0, versión 3.0.1 del 19 nov 2026) y
le quita las salidas que no sirven aquí: de 11.725 clases del mundo quedan las aves de
especies.json, las ranas de Chile y los ruidos (persona, perro, motor...), que solo sirven
para decir "eso no es un ave". Los puntajes no cambian; el archivo baja de 174 a unos 53 MB.
Se parte del modelo completo (tres cabezas) y no del "pruned" (una): recortado pesa casi lo mismo
y acierta más (docs/ESCUCHAR.md).

    python3 herramientas/motor_canto.py etiquetas   # labels + GBIF → datos/procesados/motor_canto.json
    python3 herramientas/motor_canto.py modelo      # baja el modelo y lo recorta → app/modules/reconocer-canto/…/motor_canto.onnx

"modelo" necesita `pip install onnx numpy`. El .onnx no se sube al repositorio: lo arma apk.yml.
Los nombres "BirdNET" son del proyecto original: la app los cita en Créditos, pero no se llama así.
"""
from __future__ import annotations

import csv
import hashlib
import http.client
import json
import pathlib
import sys
import time
import urllib.parse
import urllib.request

RAIZ = pathlib.Path(__file__).resolve().parent.parent
PROCESADOS = RAIZ / "datos" / "procesados"
SALIDA = PROCESADOS / "motor_canto.json"
MODELO = RAIZ / "app/modules/reconocer-canto/android/src/main/assets/motor_canto.onnx"
CACHE = RAIZ / ".cache" / "motor_canto"
ZENODO = "https://zenodo.org/records/24362980/files/{}?download=1"
ARCHIVOS = {  # nombre en Zenodo → md5 publicado ahí
    "BirdNET+_V3.0_Global_12K_Labels.csv": "bb25847af8a581e1382081382f01e762",
    "BirdNET+_V3.0_Global_12K_FP16.onnx": "3f284bdeae7ffb38718c391839b58b60",
}
CLASES_ORIGINALES = 11725

# Nombre en especies.json → nombre que usa el motor (cambios de género recientes o misma ave
# tratada como subespecie). Revisado a mano.
SINONIMOS = {
    "Bubulcus ibis": "Ardea ibis", "Buteo polyosoma": "Geranoaetus polyosoma",
    "Charadrius modestus": "Zonibyx modestus", "Milvago chimango": "Daptrius chimango",
    "Notiochelidon cyanoleuca": "Pygochelidon cyanoleuca", "Phalacrocorax brasilianus": "Nannopterum brasilianum",
    "Phalacrocorax gaimardi": "Poikilocarbo gaimardi", "Phalacrocorax magellanicus": "Leucocarbo magellanicus",
    "Porphyrospiza alaudina": "Rhopospina alaudina", "Porzana spiloptera": "Laterallus spiloptera",
    "Puffinus creatopus": "Ardenna creatopus", "Puffinus griseus": "Ardenna grisea",
    "Sturnella loyca": "Leistes loyca", "Xolmis pyrope": "Pyrope pyrope",
    "Sylviorthorhynchus desmursii": "Sylviorthorhynchus desmurii", "Himantopus melanurus": "Himantopus mexicanus",
    "Gallinula melanops": "Porphyriops melanops", "Oxyura ferruginea": "Oxyura jamaicensis",
    "Accipiter chilensis": "Astur chilensis", "Ixobrychus involucris": "Botaurus involucris",
    "Burhinus superciliaris": "Hesperoburhinus superciliaris", "Charadrius alticola": "Anarhynchus alticola",
    "Charadrius collaris": "Anarhynchus collaris", "Charadrius falklandicus": "Anarhynchus falklandicus",
    "Charadrius nivosus": "Anarhynchus nivosus", "Phalcoboenus megalopterus": "Daptrius megalopterus",
    "Asthenes humicola": "Pseudasthenes humicola", "Eremobius phoenicurus": "Ochetorhynchus phoenicurus",
    "Upucerthia ruficaudus": "Ochetorhynchus ruficaudus", "Haplochelidon andecola": "Orochelidon andecola",
    "Oceanodroma hornbyi": "Hydrobates hornbyi", "Oceanodroma markhami": "Hydrobates markhami",
    "Oceanodroma tethys": "Hydrobates tethys", "Puffinus gravis": "Ardenna gravis",
    "Sturnella bellicosa": "Leistes bellicosus", "Agriornis andicola": "Agriornis albicauda",
    "Agriornis micropterus": "Agriornis murinus", "Polioxolmis rufipennis": "Cnemarchus rufipennis",
    "Chilia melanura": "Ochetorhynchus melanurus",
}
ANIMALES = {"Homo sapiens": "persona", "Canis familiaris": "perro", "Canis lupus familiaris": "perro", "Felis catus": "gato", "Bos taurus": "vaca", "Ovis aries": "oveja",
            "Equus caballus": "caballo", "Sus scrofa": "chancho"}


def bajar(nombre: str) -> pathlib.Path:
    CACHE.mkdir(parents=True, exist_ok=True)
    destino = CACHE / nombre
    if not destino.exists():
        pedido = urllib.request.Request(ZENODO.format(urllib.parse.quote(nombre)), headers={"User-Agent": "avistar-herramientas"})
        for intento in range(6):  # Zenodo a veces responde 504 o corta: se insiste con pausas cada vez más largas
            try:
                with urllib.request.urlopen(pedido, timeout=300) as r:
                    destino.write_bytes(r.read())
                break
            except (OSError, http.client.HTTPException) as ex:
                if intento == 5 or getattr(ex, "code", 500) in (403, 404):
                    raise
                print(f"{nombre}: {ex}; reintento {intento + 1}", file=sys.stderr)
                time.sleep(10 * 2 ** intento)
    md5 = hashlib.md5(destino.read_bytes()).hexdigest()
    if md5 != ARCHIVOS[nombre]:
        destino.unlink()
        raise SystemExit(f"{nombre}: md5 {md5} no calza con el publicado")
    return destino


def anfibios_de_chile() -> set[str]:
    base = "https://api.gbif.org/v1/"
    q = urllib.parse.urlencode({"country": "CL", "taxonKey": 131, "limit": 0, "facet": "speciesKey", "facetLimit": 150})
    with urllib.request.urlopen(f"{base}occurrence/search?{q}", timeout=90) as r:
        claves = [c["name"] for c in json.load(r)["facets"][0]["counts"]]
    nombres = set()
    for c in claves:
        with urllib.request.urlopen(f"{base}species/{c}", timeout=60) as r:
            nombres.add(json.load(r).get("canonicalName"))
    return nombres


def elegir(filas: list[dict], especies: list[dict], ranas: set[str]) -> tuple[list[dict], list[str]]:
    """Clases que se quedan, en el orden del motor original, y las aves que el motor no conoce."""
    por_nombre = {f["scientific_name"]: f for f in filas}
    clases, faltan = [], []
    for e in especies:
        f = por_nombre.get(SINONIMOS.get(e["nombre_cientifico"], e["nombre_cientifico"]))
        if f and f["taxon_group"] == "Aves":
            clases.append({"origen": int(f["ix"]), "tipo": "ave", "id": e["id"]})
        else:
            faltan.append(e["id"])
    usados = {c["origen"] for c in clases}
    for f in filas:
        n, ix = f["scientific_name"], int(f["ix"])
        if ix in usados:
            continue
        if f["taxon_group"] == "Amphibia" and n in ranas:
            clases.append({"origen": ix, "tipo": "rana", "id": n})
        elif n in ANIMALES:
            clases.append({"origen": ix, "tipo": ANIMALES[n], "id": n})
        elif f["taxon_group"] in ("Anthropogenic", "Geophony", "Music"):
            clases.append({"origen": ix, "tipo": "ruido", "id": n})
    clases.sort(key=lambda c: c["origen"])
    return clases, faltan


def paso_etiquetas() -> None:
    filas = list(csv.DictReader(bajar("BirdNET+_V3.0_Global_12K_Labels.csv").open(encoding="utf-8")))
    assert len(filas) == CLASES_ORIGINALES
    especies = json.loads((PROCESADOS / "especies.json").read_text(encoding="utf-8"))["especies"]
    clases, faltan = elegir(filas, especies, anfibios_de_chile())
    SALIDA.write_text(json.dumps({
        "fuente": "BirdNET+ V3.0 (3.0.1), https://doi.org/10.5281/zenodo.24362980, Apache 2.0; recortado por Avistar",
        "hz": 32000, "segundos": 3, "sin_motor": faltan, "clases": clases,
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    tipos = {t: sum(c["tipo"] == t for c in clases) for t in sorted({c["tipo"] for c in clases})}
    print(len(clases), "clases", tipos, "| aves que el motor no conoce:", len(faltan))


def paso_modelo() -> None:
    import numpy as np
    import onnx
    from onnx import numpy_helper

    clases = [c["origen"] for c in json.loads(SALIDA.read_text(encoding="utf-8"))["clases"]]
    m = onnx.load(str(bajar("BirdNET+_V3.0_Global_12K_FP16.onnx")))
    recortados = 0
    for t in m.graph.initializer:
        a = numpy_helper.to_array(t)
        if CLASES_ORIGINALES in a.shape:
            assert a.shape[0] == CLASES_ORIGINALES
            t.CopyFrom(numpy_helper.from_array(a[clases].copy(), t.name))
            recortados += 1
        elif a.dtype == np.int64 and a.size == 1 and int(a.reshape(-1)[0]) == CLASES_ORIGINALES:
            t.CopyFrom(numpy_helper.from_array(np.full_like(a, len(clases)), t.name))
            recortados += 1
    for s in [*m.graph.output, *m.graph.value_info]:
        for d in s.type.tensor_type.shape.dim:
            if d.dim_value == CLASES_ORIGINALES:
                d.dim_value = len(clases)
    assert recortados == 11, f"el modelo cambió por dentro ({recortados} partes)"
    aviso = m.metadata_props.add()
    aviso.key, aviso.value = "avistar", "Modificado por Avistar: solo se recortaron las clases de salida."
    onnx.checker.check_model(m)
    MODELO.parent.mkdir(parents=True, exist_ok=True)
    onnx.save(m, str(MODELO))
    print(MODELO.relative_to(RAIZ), round(MODELO.stat().st_size / 1e6, 1), "MB,", len(clases), "clases")


if __name__ == "__main__":
    pasos = {"etiquetas": paso_etiquetas, "modelo": paso_modelo}
    if len(sys.argv) != 2 or sys.argv[1] not in pasos:
        raise SystemExit(__doc__)
    pasos[sys.argv[1]]()

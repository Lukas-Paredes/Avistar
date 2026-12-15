"""Nombres usados en Chile y marcas de la lista «Anexo:Aves de Chile» de
Wikipedia en español (CC BY-SA 4.0).

La nómina del MMA solo trae nombre chileno para unas 150 aves. Para las demás,
Wikidata suele traer nombres de otros países («Remolinera» por churrete,
«Búho americano» por tucúquere). El anexo de Wikipedia lista todas las aves de
Chile con su nombre común chileno y marcas: (E) endémica, (A) accidental,
(H) hipotética, (I) introducida, (Ex) extinta, (Ins) insular, (Ant) antártica.

Los nombres comunes son datos (no tienen autor); igual se cita la fuente y la
revisión usada. Uso:

    python3 herramientas/nombres_chile.py descargar   # guarda el HTML en datos/fuentes
"""
from __future__ import annotations

import html
import json
import re
import sys
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
CARPETA = RAIZ / "datos" / "fuentes" / "wikipedia" / "anexo"
HTML = CARPETA / "Anexo_Aves_de_Chile.html"
DESCARGA = CARPETA / "descarga.json"
URL = "https://es.wikipedia.org/wiki/Anexo:Aves_de_Chile"

# Nombre científico en GBIF -> nombre en el anexo, cuando el género cambió.
# Revisado uno por uno (revisión de datos, dic 2026).
SINONIMOS = {
    "Buteo polyosoma": "Geranoaetus polyosoma",
    "Chloephaga melanoptera": "Oressochen melanopterus",
    "Asthenes humicola": "Pseudasthenes humicola",
    "Eremobius phoenicurus": "Ochetorhynchus phoenicurus",
    "Upucerthia ruficaudus": "Ochetorhynchus ruficaudus",
    "Chilia melanura": "Ochetorhynchus melanurus",
    "Haplochelidon andecola": "Orochelidon andecola",
    "Notiochelidon cyanoleuca": "Pygochelidon cyanoleuca",
    "Oceanodroma hornbyi": "Hydrobates hornbyi",
    "Oceanodroma markhami": "Hydrobates markhami",
    "Oceanodroma tethys": "Hydrobates tethys",
    "Sturnella loyca": "Leistes loyca",
    "Sturnella bellicosa": "Leistes bellicosus",
    "Veniliornis lignarius": "Dryobates lignarius",
    "Puffinus creatopus": "Ardenna creatopus",
    "Puffinus gravis": "Ardenna gravis",
    "Puffinus griseus": "Ardenna grisea",
    "Puffinus bulleri": "Ardenna bulleri",
    "Porphyrospiza alaudina": "Rhopospina alaudina",
    "Xolmis pyrope": "Pyrope pyrope",
    "Lophonetta specularioides": "Lophonetta specularoides",
    "Leucocarbo atriceps": "Phalacrocorax atriceps",
    "Leucocarbo bougainvilliorum": "Phalacrocorax bougainvillii",
    "Polioxolmis rufipennis": "Cnemarchus rufipennis",
    "Sicalis uropigyalis": "Sicalis uropygialis",
    "Gallinula melanops": "Porphyriops melanops",
    "Agriornis andicola": "Agriornis albicauda",
    # Ave de Chile que el anexo nombra con el nombre de la especie «madre».
    "Accipiter chilensis": "Accipiter bicolor",
    # En Chile la tagüita del norte es G. galeata; GBIF la tiene como G. chloropus.
    "Gallinula chloropus": "Gallinula galeata",
    "Bubo magellanicus": "Bubo virginianus",
    "Tyto furcata": "Tyto alba",
    "Himantopus melanurus": "Himantopus mexicanus",
    "Oxyura ferruginea": "Oxyura jamaicensis",
}

# Pares en que GBIF tiene dos especies y en Chile vive una sola (la de la
# derecha según el anexo y la taxonomía actual). La de la izquierda no recibe
# el nombre chileno y queda anotada como posible duplicado.
POSIBLES_DUPLICADOS = {
    "Accipiter bicolor": "Accipiter chilensis",
    "Bubo virginianus": "Bubo magellanicus",
    "Tyto alba": "Tyto furcata",
    "Himantopus mexicanus": "Himantopus melanurus",
    "Oxyura jamaicensis": "Oxyura ferruginea",
    "Gallinago paraguaiae": "Gallinago magellanica",
    "Gallinago gallinago": "Gallinago magellanica",
    "Theristicus caudatus": "Theristicus melanopis",
    "Troglodytes aedon": "Troglodytes musculus",
    "Charadrius alexandrinus": "Charadrius nivosus",
    "Pseudocolopteryx flaviventris": "Pseudocolopteryx citreola",
    "Leucocarbo albiventer": "Leucocarbo atriceps",
    "Numenius hudsonicus": "Numenius phaeopus",
    "Elaenia chilensis": "Elaenia albiceps",
    "Upucerthia jelskii": "Upucerthia validirostris",
}

# Lucas decidió (15 dic 2026) unir cada par: la especie de la izquierda sale de
# la lista y sus registros de GBIF cuentan para la de la derecha.
UNIR = POSIBLES_DUPLICADOS

# Aves con registros en GBIF que no están en la lista de aves de Chile (anexo
# de Wikipedia): escapes de jaula o registros dudosos. Lucas decidió sacarlas
# (15 dic 2026). Los albatros de las antípodas y real del norte se quedan: son
# visitantes reales del mar chileno que el anexo cuenta dentro de otra especie.
FUERA_DE_CHILE = {
    "Anas platyrhynchos", "Charadrius tricollaris", "Zenaida asiatica", "Sturnella militaris",
    "Motacilla alba", "Colaptes melanochloros", "Aratinga erythrogenys", "Nymphicus hollandicus",
    "Eudyptes robustus", "Stercorarius skua", "Glaucidium brasilianum", "Paroaria coronata",
    "Sappho sparganurus",
}


def _texto(s: str) -> str:
    s = re.sub(r"<sup.*?</sup>", "", s, flags=re.S)
    s = html.unescape(re.sub(r"<[^>]+>", "", s))
    s = re.sub(r"\{\{.*", "", s, flags=re.S)  # plantillas de cita sin procesar
    return re.sub(r"\s+", " ", s).strip()


def leer(ruta: Path = HTML) -> dict[str, dict]:
    """{nombre científico: {"nombre": ..., "marcas": [...]}} desde el HTML."""
    if not ruta.exists():
        return {}
    t = ruta.read_text(encoding="utf-8")
    out: dict[str, dict] = {}
    for fila in re.findall(r"<tr[^>]*>(.*?)</tr>", t, re.S):
        celdas = re.findall(r"<td[^>]*>(.*?)</td>", fila, re.S)
        for i, c in enumerate(celdas[:-1]):
            ct = _texto(c)
            if "<i" in c and re.fullmatch(r"[A-Z][a-z]+ [a-z]+", ct):
                bruto = _texto(celdas[i + 1])
                marcas = [m for g in re.findall(r"\(([A-Za-zÉ\-]+)\)", bruto) for m in g.split("-")]
                nombre = re.sub(r"\s*\([A-Za-zÉ\-]+\)", "", bruto).strip()
                if nombre:
                    out[ct] = {"nombre": nombre[0].upper() + nombre[1:], "marcas": marcas}
                break
    return out


def buscar(anexo: dict[str, dict], nombre_cientifico: str) -> dict | None:
    if nombre_cientifico in POSIBLES_DUPLICADOS:
        return None
    clave = nombre_cientifico if nombre_cientifico in anexo else SINONIMOS.get(nombre_cientifico)
    return anexo.get(clave) if clave else None


def descargar() -> None:
    CARPETA.mkdir(parents=True, exist_ok=True)
    req = urllib.request.Request(URL, headers={"User-Agent": "avistar-datos/0.1"})
    texto = urllib.request.urlopen(req, timeout=60).read().decode("utf-8")
    HTML.write_text(texto, encoding="utf-8")
    rev = re.search(r"oldid=(\d+)", texto)
    import datetime as dt
    DESCARGA.write_text(json.dumps({
        "url": URL, "revision": int(rev.group(1)) if rev else None,
        "url_revision": f"https://es.wikipedia.org/w/index.php?oldid={rev.group(1)}" if rev else None,
        "licencia": "CC BY-SA 4.0", "fecha": dt.date.today().isoformat()}, indent=1) + "\n")
    print(f"Anexo: {len(leer())} especies")


if __name__ == "__main__":
    if sys.argv[1:] == ["descargar"]:
        descargar()
    else:
        print(__doc__)

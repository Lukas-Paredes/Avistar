"""Pistas para identificar un ave sin IA: cómo suena, de dónde viene el sonido, tamaño y colores.

Escribe datos/procesados/pistas.json. Lo usa "¿Qué ave es?" en la app (docs/PISTAS.md).

De dónde sale cada pista:
- tamano_cm: del texto de Wikipedia en español (datos/procesados/textos_wikipedia.json, CC BY-SA 4.0),
  solo si la frase dice "mide", "longitud", "largo" o "tamaño" con un número en cm. Si no, queda vacío.
- sonido y donde: por FAMILIA (tabla de abajo, criterio editorial del proyecto) y, para las aves
  habituales del sur, revisadas una por una (ESPECIES). Es una clasificación gruesa para ordenar
  candidatas, no un dato científico: cada ave puede sonar de varias formas.
- colores: solo para las aves revisadas una por una (1 a 3 colores dominantes del plumaje adulto).
  Las demás quedan sin colores y solo aparecen si la persona no filtra por color.

Lo que no está en la tabla queda vacío: no se inventa. Marca `revisar: true` hasta que alguien
escuche cada grabación con licencia (docs/REVISION_CANTOS.md) y confirme la pista.

Uso: python3 herramientas/armar_pistas.py
"""
from __future__ import annotations

import json
import re
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PROC = RAIZ / "datos" / "procesados"

SONIDOS = ["silbido", "trino", "grito", "golpes", "bubu"]
DONDE = ["suelo", "arbusto", "tronco", "arbol", "cielo", "agua"]
COLORES = ["negro", "cafe", "gris", "blanco", "naranjo", "rojo", "amarillo", "verde", "azul", "rosado"]

# Por familia: (sonidos, dónde). Criterio editorial grueso.
FAMILIAS: dict[str, tuple[list[str], list[str]]] = {
    "Rhinocryptidae": (["grito"], ["suelo", "arbusto"]),
    "Picidae": (["golpes", "grito"], ["tronco"]),
    "Strigidae": (["bubu"], ["arbol", "tronco"]),
    "Tytonidae": (["grito"], ["arbol", "cielo"]),
    "Trochilidae": (["trino"], ["arbol", "arbusto", "cielo"]),
    "Tyrannidae": (["silbido", "trino"], ["arbol", "arbusto"]),
    "Furnariidae": (["trino"], ["arbol", "tronco", "suelo"]),
    "Thraupidae": (["silbido", "trino"], ["arbusto", "arbol", "suelo"]),
    "Turdidae": (["silbido"], ["suelo", "arbol"]),
    "Passerellidae": (["silbido"], ["suelo", "arbusto"]),
    "Passeridae": (["trino"], ["suelo", "arbusto"]),
    "Hirundinidae": (["trino"], ["cielo"]),
    "Apodidae": (["grito"], ["cielo"]),
    "Icteridae": (["silbido", "grito"], ["arbol", "suelo"]),
    "Fringillidae": (["trino"], ["arbol", "arbusto"]),
    "Troglodytidae": (["trino", "silbido"], ["arbusto"]),
    "Mimidae": (["silbido", "trino"], ["arbusto", "arbol"]),
    "Motacillidae": (["trino"], ["suelo", "cielo"]),
    "Cotingidae": (["grito"], ["arbusto", "arbol"]),
    "Psittacidae": (["grito"], ["arbol", "cielo"]),
    "Columbidae": (["bubu"], ["arbol", "suelo"]),
    "Cuculidae": (["silbido"], ["arbusto"]),
    "Caprimulgidae": (["silbido"], ["suelo", "cielo"]),
    "Accipitridae": (["grito"], ["cielo", "arbol"]),
    "Falconidae": (["grito"], ["cielo", "arbol", "suelo"]),
    "Cathartidae": ([], ["cielo"]),
    "Pandionidae": (["silbido"], ["cielo", "agua"]),
    "Anatidae": (["grito", "silbido"], ["agua"]),
    "Podicipedidae": (["grito"], ["agua"]),
    "Rallidae": (["grito"], ["agua", "suelo"]),
    "Ardeidae": (["grito"], ["agua", "suelo"]),
    "Threskiornithidae": (["grito"], ["suelo", "agua", "cielo"]),
    "Phoenicopteridae": (["grito"], ["agua"]),
    "Laridae": (["grito"], ["cielo", "agua", "suelo"]),
    "Stercorariidae": (["grito"], ["cielo", "agua"]),
    "Scolopacidae": (["silbido", "trino"], ["suelo", "agua"]),
    "Charadriidae": (["grito", "silbido"], ["suelo", "agua"]),
    "Recurvirostridae": (["grito"], ["agua", "suelo"]),
    "Haematopidae": (["silbido"], ["suelo", "agua"]),
    "Haematopodidae": (["silbido"], ["suelo", "agua"]),
    "Thinocoridae": (["silbido"], ["suelo"]),
    "Burhinidae": (["grito"], ["suelo"]),
    "Chionidae": ([], ["suelo"]),
    "Spheniscidae": (["grito"], ["agua", "suelo"]),
    "Phalacrocoracidae": ([], ["agua"]),
    "Sulidae": ([], ["cielo", "agua"]),
    "Pelecanidae": ([], ["agua", "cielo"]),
    "Procellariidae": ([], ["cielo", "agua"]),
    "Diomedeidae": ([], ["cielo", "agua"]),
    "Hydrobatidae": ([], ["cielo", "agua"]),
    "Oceanitidae": ([], ["cielo", "agua"]),
    "Pelecanoididae": ([], ["agua"]),
    "Fregatidae": ([], ["cielo"]),
    "Phaethontidae": ([], ["cielo"]),
    "Alcedinidae": (["grito"], ["agua", "arbol"]),
    "Tinamidae": (["silbido"], ["suelo"]),
    "Odontophoridae": (["grito"], ["suelo", "arbusto"]),
    "Phasianidae": (["grito"], ["suelo"]),
    "Rheidae": ([], ["suelo"]),
}

# Aves habituales del sur, revisadas una por una: sonidos, dónde, colores (1 a 3).
# Formato: id: (sonidos, donde, colores). Lista vacía = se usa la familia.
ESPECIES: dict[str, tuple[list[str], list[str], list[str]]] = {
    # Tapaculos
    "scelorchilus-rubecula": (["grito"], ["suelo", "arbusto"], ["cafe", "naranjo", "gris"]),
    "pteroptochos-tarnii": (["grito"], ["suelo"], ["negro", "cafe", "naranjo"]),
    "scytalopus-magellanicus": (["trino", "grito"], ["suelo", "arbusto"], ["gris", "negro"]),
    "eugralla-paradoxa": (["trino", "grito"], ["suelo", "arbusto"], ["gris", "negro"]),
    # Carpinteros y martín pescador
    "campephilus-magellanicus": (["golpes", "grito"], ["tronco"], ["negro", "rojo"]),
    "colaptes-pitius": (["grito"], ["tronco", "suelo"], ["cafe", "amarillo", "gris"]),
    "veniliornis-lignarius": (["golpes", "trino"], ["tronco"], ["negro", "blanco", "rojo"]),
    "megaceryle-torquata": (["grito"], ["agua", "arbol"], ["azul", "naranjo", "blanco"]),
    # Búhos
    "bubo-magellanicus": (["bubu"], ["arbol", "tronco", "cielo"], ["cafe", "gris"]),
    "strix-rufipes": (["bubu", "grito"], ["arbol", "tronco"], ["cafe", "naranjo"]),
    "glaucidium-nana": (["silbido", "bubu"], ["arbol"], ["cafe", "blanco"]),
    "athene-cunicularia": (["bubu", "grito"], ["suelo"], ["cafe", "blanco"]),
    "asio-flammeus": (["grito"], ["cielo", "suelo"], ["cafe", "amarillo"]),
    "tyto-furcata": (["grito"], ["cielo", "arbol"], ["blanco", "cafe"]),
    # Furnáridos y parecidos
    "aphrastura-spinicauda": (["trino"], ["arbol", "tronco"], ["cafe", "amarillo", "negro"]),
    "sylviorthorhynchus-desmursii": (["trino", "silbido"], ["arbusto"], ["cafe", "naranjo"]),
    "pygarrhichas-albogularis": (["trino"], ["tronco"], ["cafe", "blanco"]),
    "leptasthenura-aegithaloides": (["trino"], ["arbusto", "arbol"], ["cafe", "gris"]),
    "cinclodes-patagonicus": (["trino", "grito"], ["agua", "suelo"], ["cafe", "blanco"]),
    "cinclodes-fuscus": (["trino"], ["suelo", "agua"], ["cafe", "blanco"]),
    "cinclodes-oustaleti": (["trino"], ["suelo", "agua"], ["cafe", "blanco"]),
    "phleocryptes-melanops": (["golpes", "trino"], ["agua", "arbusto"], ["cafe", "negro"]),
    "upucerthia-saturatior": (["trino"], ["suelo"], ["cafe"]),
    "geositta-cunicularia": (["trino"], ["suelo", "cielo"], ["cafe", "blanco"]),
    "asthenes-anthoides": (["trino"], ["arbusto", "suelo"], ["cafe", "naranjo"]),
    "asthenes-pyrrholeuca": (["trino"], ["arbusto"], ["cafe", "gris"]),
    # Tiránidos
    "elaenia-albiceps": (["silbido"], ["arbol"], ["gris", "blanco"]),
    "anairetes-parulus": (["trino"], ["arbusto"], ["gris", "amarillo", "negro"]),
    "colorhamphus-parvirostris": (["silbido"], ["arbol"], ["gris", "cafe"]),
    "tachuris-rubrigastra": (["trino"], ["agua"], ["amarillo", "verde", "negro"]),
    "xolmis-pyrope": (["silbido"], ["arbol", "arbusto"], ["gris", "blanco"]),
    "hymenops-perspicillatus": (["trino"], ["arbusto", "agua"], ["negro", "amarillo"]),
    "lessonia-rufa": (["trino"], ["suelo", "agua"], ["negro", "naranjo"]),
    "muscisaxicola-maclovianus": (["silbido"], ["suelo"], ["gris", "cafe"]),
    "muscisaxicola-albilora": (["silbido"], ["suelo"], ["gris", "cafe"]),
    "muscisaxicola-flavinucha": (["silbido"], ["suelo"], ["gris", "amarillo"]),
    "agriornis-lividus": (["silbido"], ["arbusto", "suelo"], ["gris", "cafe"]),
    "agriornis-montanus": (["silbido"], ["suelo", "arbusto"], ["gris", "cafe"]),
    # Zorzal, chincol y parecidos
    "turdus-falcklandii": (["silbido"], ["suelo", "arbol"], ["cafe", "naranjo", "negro"]),
    "zonotrichia-capensis": (["silbido"], ["suelo", "arbusto"], ["cafe", "gris", "naranjo"]),
    "passer-domesticus": (["trino"], ["suelo", "arbusto"], ["cafe", "gris"]),
    "diuca-diuca": (["silbido"], ["arbusto", "suelo"], ["gris", "blanco"]),
    "phrygilus-patagonicus": (["silbido"], ["arbusto", "arbol"], ["amarillo", "gris", "verde"]),
    "rhopospina-fruticeti": (["trino"], ["arbusto"], ["gris", "negro"]),
    "melanodera-xanthogramma": (["silbido"], ["suelo"], ["amarillo", "verde", "gris"]),
    "geospizopsis-unicolor": (["silbido"], ["suelo"], ["gris"]),
    "sicalis-luteola": (["trino"], ["suelo", "arbusto", "cielo"], ["amarillo", "verde"]),
    "sicalis-flaveola": (["trino"], ["arbusto", "arbol"], ["amarillo"]),
    "spinus-barbatus": (["trino"], ["arbol", "arbusto"], ["amarillo", "verde", "negro"]),
    "curaeus-curaeus": (["silbido"], ["arbol", "suelo"], ["negro"]),
    "sturnella-loyca": (["silbido"], ["suelo", "arbusto"], ["cafe", "rojo"]),
    "agelasticus-thilius": (["trino"], ["agua", "arbusto"], ["negro", "amarillo"]),
    "molothrus-bonariensis": (["silbido", "trino"], ["arbol", "suelo"], ["negro", "cafe"]),
    "mimus-thenca": (["silbido", "trino"], ["arbusto", "arbol"], ["cafe", "gris", "blanco"]),
    "mimus-triurus": (["silbido", "trino"], ["arbusto"], ["gris", "blanco"]),
    "troglodytes-musculus": (["trino"], ["arbusto"], ["cafe"]),
    "cistothorus-platensis": (["trino"], ["arbusto", "agua"], ["cafe"]),
    "anthus-correndera": (["trino"], ["suelo", "cielo"], ["cafe"]),
    "anthus-hellmayri": (["trino"], ["suelo", "cielo"], ["cafe"]),
    "phytotoma-rara": (["grito"], ["arbusto", "arbol"], ["gris", "naranjo"]),
    "sephanoides-sephaniodes": (["trino"], ["arbol", "arbusto", "cielo"], ["verde", "rojo"]),
    # Golondrinas
    "tachycineta-leucopyga": (["trino"], ["cielo"], ["azul", "blanco"]),
    "notiochelidon-cyanoleuca": (["trino"], ["cielo"], ["azul", "blanco"]),
    "hirundo-rustica": (["trino"], ["cielo"], ["azul", "naranjo"]),
    # Loros y palomas
    "enicognathus-ferrugineus": (["grito"], ["arbol", "cielo"], ["verde", "rojo"]),
    "enicognathus-leptorhynchus": (["grito"], ["arbol", "cielo"], ["verde", "rojo"]),
    "myiopsitta-monachus": (["grito"], ["arbol", "cielo"], ["verde", "gris"]),
    "patagioenas-araucana": (["bubu"], ["arbol"], ["gris", "rosado"]),
    "zenaida-auriculata": (["bubu"], ["suelo", "arbol"], ["cafe", "gris"]),
    "columbina-picui": (["bubu"], ["suelo"], ["gris", "blanco"]),
    "columba-livia": (["bubu"], ["suelo", "cielo"], ["gris"]),
    # Rapaces
    "milvago-chimango": (["grito"], ["cielo", "suelo"], ["cafe"]),
    "caracara-plancus": (["grito"], ["suelo", "cielo"], ["negro", "blanco", "naranjo"]),
    "falco-sparverius": (["grito"], ["cielo", "arbol"], ["naranjo", "gris", "negro"]),
    "falco-peregrinus": (["grito"], ["cielo"], ["gris", "blanco"]),
    "falco-femoralis": (["grito"], ["cielo"], ["gris", "naranjo"]),
    "geranoaetus-melanoleucus": (["grito"], ["cielo"], ["gris", "blanco", "negro"]),
    "buteo-polyosoma": (["grito"], ["cielo"], ["gris", "blanco", "naranjo"]),
    "buteo-albigula": (["grito"], ["cielo", "arbol"], ["cafe", "blanco"]),
    "buteo-ventralis": (["grito"], ["cielo", "arbol"], ["cafe", "naranjo"]),
    "parabuteo-unicinctus": (["grito"], ["cielo", "arbol"], ["cafe", "naranjo"]),
    "circus-cinereus": ([], ["cielo"], ["gris", "blanco"]),
    "elanus-leucurus": (["silbido"], ["cielo"], ["blanco", "gris", "negro"]),
    "cathartes-aura": ([], ["cielo"], ["negro", "rojo"]),
    "coragyps-atratus": ([], ["cielo"], ["negro"]),
    "vultur-gryphus": ([], ["cielo"], ["negro", "blanco"]),
    # Aves de agua, orilla y campo abierto
    "vanellus-chilensis": (["grito"], ["suelo", "cielo"], ["gris", "blanco", "negro"]),
    "theristicus-melanopis": (["grito"], ["suelo", "cielo"], ["gris", "naranjo", "negro"]),
    "plegadis-chihi": ([], ["agua", "cielo"], ["cafe", "negro"]),
    "cygnus-melancoryphus": (["silbido"], ["agua"], ["blanco", "negro", "rojo"]),
    "coscoroba-coscoroba": (["grito"], ["agua"], ["blanco", "rosado"]),
    "chloephaga-picta": (["silbido", "grito"], ["suelo", "agua"], ["blanco", "cafe", "negro"]),
    "chloephaga-poliocephala": (["silbido", "grito"], ["suelo", "agua"], ["gris", "cafe", "blanco"]),
    "chloephaga-hybrida": (["silbido"], ["agua", "suelo"], ["blanco", "negro"]),
    "anas-flavirostris": (["silbido"], ["agua"], ["cafe", "amarillo"]),
    "anas-georgica": (["silbido"], ["agua"], ["cafe", "amarillo"]),
    "mareca-sibilatrix": (["silbido"], ["agua"], ["blanco", "negro", "verde"]),
    "spatula-platalea": ([], ["agua"], ["cafe", "azul"]),
    "spatula-cyanoptera": ([], ["agua"], ["naranjo", "azul"]),
    "spatula-versicolor": ([], ["agua"], ["cafe", "azul", "negro"]),
    "merganetta-armata": (["silbido"], ["agua"], ["blanco", "negro", "rojo"]),
    "speculanas-specularis": (["grito"], ["agua"], ["cafe", "blanco"]),
    "tachyeres-patachonicus": (["grito"], ["agua"], ["gris", "naranjo"]),
    "tachyeres-pteneres": (["grito"], ["agua"], ["gris", "naranjo"]),
    "fulica-armillata": (["grito"], ["agua"], ["negro", "amarillo"]),
    "fulica-leucoptera": (["grito"], ["agua"], ["negro", "amarillo"]),
    "fulica-rufifrons": (["grito"], ["agua"], ["negro", "rojo"]),
    "gallinula-melanops": (["grito"], ["agua"], ["gris", "verde"]),
    "pardirallus-sanguinolentus": (["grito"], ["agua", "arbusto"], ["gris", "cafe", "verde"]),
    "podiceps-major": (["grito"], ["agua"], ["gris", "naranjo"]),
    "podiceps-occipitalis": (["trino"], ["agua"], ["gris", "blanco", "amarillo"]),
    "rollandia-rolland": (["trino"], ["agua"], ["negro", "cafe", "blanco"]),
    "podilymbus-podiceps": (["grito"], ["agua"], ["cafe"]),
    "ardea-cocoi": (["grito"], ["agua"], ["gris", "blanco", "negro"]),
    "ardea-alba": (["grito"], ["agua", "suelo"], ["blanco"]),
    "egretta-thula": (["grito"], ["agua"], ["blanco", "amarillo"]),
    "bubulcus-ibis": (["grito"], ["suelo"], ["blanco"]),
    "nycticorax-nycticorax": (["grito"], ["agua", "arbol"], ["gris", "negro", "blanco"]),
    "phoenicopterus-chilensis": (["grito"], ["agua"], ["rosado"]),
    "himantopus-melanurus": (["grito"], ["agua"], ["negro", "blanco", "rosado"]),
    "larus-dominicanus": (["grito"], ["cielo", "suelo", "agua"], ["blanco", "negro", "amarillo"]),
    "chroicocephalus-maculipennis": (["grito"], ["cielo", "agua", "suelo"], ["blanco", "gris", "cafe"]),
    "leucophaeus-scoresbii": (["grito"], ["suelo", "cielo"], ["gris", "blanco", "rojo"]),
    "phalacrocorax-brasilianus": ([], ["agua", "arbol"], ["negro"]),
    "phalacrocorax-magellanicus": ([], ["agua"], ["negro", "blanco", "rojo"]),
    "leucocarbo-atriceps": ([], ["agua"], ["negro", "blanco", "azul"]),
    "haematopus-palliatus": (["silbido"], ["suelo", "agua"], ["negro", "blanco", "naranjo"]),
    "haematopus-ater": (["silbido"], ["suelo", "agua"], ["negro", "naranjo"]),
    "haematopus-leucopodus": (["silbido"], ["suelo"], ["negro", "blanco", "naranjo"]),
    "gallinago-magellanica": (["trino", "grito"], ["suelo", "cielo"], ["cafe"]),
    "numenius-phaeopus": (["silbido"], ["suelo", "agua"], ["cafe"]),
    "charadrius-modestus": (["silbido"], ["suelo"], ["cafe", "naranjo", "gris"]),
    "thinocorus-rumicivorus": (["silbido"], ["suelo"], ["cafe", "gris"]),
    "spheniscus-magellanicus": (["grito"], ["agua", "suelo"], ["negro", "blanco"]),
    "spheniscus-humboldti": (["grito"], ["agua", "suelo"], ["negro", "blanco"]),
    "pelecanus-thagus": ([], ["agua", "cielo"], ["cafe", "blanco"]),
    # Perdices y codorniz
    "nothoprocta-perdicaria": (["silbido"], ["suelo"], ["cafe"]),
    "callipepla-californica": (["grito"], ["suelo", "arbusto"], ["gris", "cafe", "negro"]),
    "systellura-longirostris": (["silbido"], ["suelo", "cielo"], ["cafe", "gris"]),
}

CM = re.compile(r"(\d{1,3}(?:[,.]\d)?)(?:\s*(?:-|–|y|a)\s*(\d{1,3}(?:[,.]\d)?))?\s*cm\b")


def tamano_de(textos: list[str]) -> float | None:
    """Largo en cm sacado de Wikipedia, solo si la frase habla de medida (igual que app/scripts/preparar-datos.js)."""
    for t in textos:
        for entera in re.split(r"(?<=\.)\s+", t or ""):
            frase = re.split(r"envergadura|alas? (?:abiertas|extendidas)", entera, flags=re.I)[0]
            if not re.search(r"mide|longitud|largo|tama[ñn]o|talla", frase, re.I):
                continue
            m = CM.search(frase)
            if m:
                a = float(m.group(1).replace(",", "."))
                b = float(m.group(2).replace(",", ".")) if m.group(2) else a
                if 5 <= a <= 150:
                    return round((a + b) / 2, 1)
    return None


def main() -> None:
    especies = json.load(open(PROC / "especies.json", encoding="utf-8"))["especies"]
    textos = {t["id"]: t.get("wikipedia") or {} for t in json.load(open(PROC / "textos_wikipedia.json", encoding="utf-8"))["textos"]}
    desconocidas = set(ESPECIES) - {e["id"] for e in especies}
    if desconocidas:
        raise SystemExit(f"ids que no están en especies.json: {sorted(desconocidas)}")
    salida: dict[str, dict] = {}
    n_fam = n_esp = n_cm = 0
    for e in especies:
        fam = FAMILIAS.get(e["familia"] or "")
        son, don = (list(fam[0]), list(fam[1])) if fam else ([], [])
        col: list[str] = []
        revisada = e["id"] in ESPECIES
        if revisada:
            s2, d2, col = ESPECIES[e["id"]]
            son = s2 or son
            don = d2 or don
            n_esp += 1
        elif fam:
            n_fam += 1
        w = textos.get(e["id"], {})
        cm = tamano_de([s.get("texto", "") for s in w.get("secciones", []) if re.search(r"descrip|caracter|morfolog|aspecto", s.get("titulo", ""), re.I)]
                       + [w.get("resumen", "")] + [s.get("texto", "") for s in w.get("secciones", [])])
        if cm:
            n_cm += 1
        for x in son:
            assert x in SONIDOS, (e["id"], x)
        for x in don:
            assert x in DONDE, (e["id"], x)
        for x in col:
            assert x in COLORES, (e["id"], x)
        salida[e["id"]] = {"sonido": son, "donde": don, "colores": col, "tamano_cm": cm, "revisada": revisada}
    doc = {
        "version_formato": 1,
        "metodo": "sonido y donde: por familia (criterio editorial) y, en las aves marcadas revisada, una por una. "
                  "colores: solo en las revisadas. tamano_cm: texto de Wikipedia en español (CC BY-SA 4.0). "
                  "Es una guía gruesa para ordenar candidatas; no es un dato científico. Vacío = sin pista, no se inventa.",
        "sonidos": SONIDOS, "donde": DONDE, "colores": COLORES,
        "revisar": True,
        "pistas": salida,
    }
    (PROC / "pistas.json").write_text(json.dumps(doc, ensure_ascii=False, indent=0) + "\n", encoding="utf-8")
    print(f"pistas.json: {len(salida)} aves; {n_esp} revisadas una por una, {n_fam} solo por familia, {n_cm} con tamaño de Wikipedia")


if __name__ == "__main__":
    main()

"""Foto y descripción corta de cada lugar de datos/procesados/lugares.geojson.

    python3 herramientas/fichas_lugares.py wikidata   # elemento de Wikidata de cada lugar: foto (P18), categoría de Commons, artículo de Wikipedia
    python3 herramientas/fichas_lugares.py commons    # licencia, autor y categorías de cada foto candidata
    python3 herramientas/fichas_lugares.py wikipedia  # artículo de Wikipedia en español de cada lugar
    python3 herramientas/fichas_lugares.py armar      # elige, baja, achica y escribe lugares_fichas.json
    python3 herramientas/fichas_lugares.py todo

Mismas reglas de fotos que las aves (herramientas/descargar_fotos.py): licencia revisada foto
por foto, solo CC0, dominio público, CC BY o CC BY-SA; con autor claro; sin metadatos.
La descripción es el comienzo del artículo de Wikipedia en español (CC BY-SA 4.0, con crédito).
Primero la zona piloto (La Araucanía, Los Ríos, Los Lagos); `--todas` para el resto.
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import descargar_fotos as df  # noqa: E402
import textos_wikipedia as tw  # noqa: E402
from especies import sin_tildes  # noqa: E402

RAIZ = df.RAIZ
LUGARES = RAIZ / "datos" / "procesados" / "lugares.geojson"
FUENTES = RAIZ / "datos" / "fuentes" / "lugares_fichas"
SALIDA = RAIZ / "datos" / "procesados" / "lugares_fichas.json"
CARPETA_FOTOS = RAIZ / "datos" / "procesados" / "lugares_fotos"
DESCARTADAS = RAIZ / "herramientas" / "lugares_fotos_descartadas_a_mano.json"
PILOTO = ("Araucanía", "Los Ríos", "Los Lagos")
LADO_MAXIMO = 960
MAX_CARACTERES = 600
# Para lugares no sirve el filtro de aves ("Muerta" es parte de un nombre): solo se sacan
# mapas, dibujos, logos y similares.
EXCLUIR = re.compile(r"\b(maps?|mapa|drawings?|illustrations?|ilustraci\w*|paintings?|logos?|"
                     r"stamps?|sellos?|diagrams?|diagrama)\b", re.IGNORECASE)

# Lugares cuyo elemento de Wikidata no sale en la consulta general (otro nombre o sin tipo/país).
ELEMENTOS_A_MANO = {
    "parque-pumalin": "Q239518",  # Parque Pumalín (Parque Nacional Pumalín Douglas Tompkins)
}

CONSULTA = """
SELECT ?item ?label ?alt ?imagen ?categoria ?articulo WHERE {
  { ?item wdt:P17 wd:Q298 ; wdt:P31/wdt:P279* wd:Q473972 . }
  UNION { VALUES ?item { %s } }
  ?item rdfs:label ?label FILTER(LANG(?label) = "es")
  OPTIONAL { ?item skos:altLabel ?alt FILTER(LANG(?alt) = "es") }
  OPTIONAL { ?item wdt:P18 ?imagen }
  OPTIONAL { ?item wdt:P373 ?categoria }
  OPTIONAL { ?articulo schema:about ?item ; schema:isPartOf <https://es.wikipedia.org/> }
}
"""


def clave(nombre: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", sin_tildes(nombre).lower()).strip()


def lugares(todas: bool = False) -> list[dict]:
    feats = df.leer_json(LUGARES)["features"]
    props = [f["properties"] for f in feats]
    if todas:
        return props
    return [p for p in props if any(r in p["region"] for r in PILOTO)]


# ---------------------------------------------------------------- Wikidata

def descargar_wikidata() -> None:
    extra = " ".join(f"wd:{q}" for q in ELEMENTOS_A_MANO.values())
    codigo, cuerpo = df.curl("https://query.wikidata.org/sparql", datos="query=" + CONSULTA % extra,
                             aceptar="application/sparql-results+json")
    if codigo != "200":
        raise RuntimeError("Wikidata no respondió")
    filas = json.loads(cuerpo)["results"]["bindings"]
    df.guardar_json(FUENTES / "wikidata.json",
                    {"fecha": df.hoy(), "licencia": "CC0 1.0", "consulta": CONSULTA, "filas": filas})
    print(f"Wikidata: {len(filas)} filas")


def elementos() -> dict[str, dict]:
    """item -> {nombres, imagenes, categoria, articulo}"""
    items: dict[str, dict] = {}
    for f in df.leer_json(FUENTES / "wikidata.json")["filas"]:
        i = items.setdefault(f["item"]["value"], {"nombres": set(), "imagenes": [], "categoria": None,
                                                   "articulo": None})
        i["nombres"].add(f["label"]["value"])
        if "alt" in f:
            i["nombres"].add(f["alt"]["value"])
        if "imagen" in f:
            t = "File:" + urllib.parse.unquote(f["imagen"]["value"].rsplit("/", 1)[-1])
            if t not in i["imagenes"]:
                i["imagenes"].append(t)
        if "categoria" in f:
            i["categoria"] = f["categoria"]["value"]
        if "articulo" in f:
            i["articulo"] = f["articulo"]["value"]
    return items


def elemento_de(lugar: dict, items: dict[str, dict]) -> tuple[str, dict] | None:
    """Busca el elemento de Wikidata por nombre exacto (sin tildes ni mayúsculas)."""
    q = ELEMENTOS_A_MANO.get(lugar["id"])
    if q and f"http://www.wikidata.org/entity/{q}" in items:
        return f"http://www.wikidata.org/entity/{q}", items[f"http://www.wikidata.org/entity/{q}"]
    buscados = {clave(lugar["nombre"]), clave(lugar.get("nombre_fuente") or "")}
    hallados = [(q, i) for q, i in items.items() if buscados & {clave(n) for n in i["nombres"]}]
    if len(hallados) == 1:
        return hallados[0]
    if len(hallados) > 1:  # preferir el que tenga artículo y foto
        hallados.sort(key=lambda x: (x[1]["articulo"] is None, not x[1]["imagenes"]))
        return hallados[0]
    return None


# ---------------------------------------------------------------- Commons

def archivos_de_categoria(categoria: str, maximo: int = 12) -> list[str]:
    url = f"{df.COMMONS}/wiki/{urllib.parse.quote(('Category:' + categoria).replace(' ', '_'))}"
    codigo, cuerpo = df.curl(url)
    if codigo != "200":
        return []
    vistos = []
    for f in re.findall(r'href="/wiki/(File:[^"#?]+)"', cuerpo.decode("utf-8", "replace")):
        f = urllib.parse.unquote(f).replace("_", " ")
        if f.lower().endswith((".jpg", ".jpeg", ".png", ".webp")) and f not in vistos:
            vistos.append(f)
    return vistos[:maximo]


def candidatos(lugar: dict, items: dict) -> list[str]:
    hallado = elemento_de(lugar, items)
    if not hallado:
        return []
    _, i = hallado
    lista = list(i["imagenes"])
    cats = df.leer_json(FUENTES / "commons.json")["categorias"] if (FUENTES / "commons.json").exists() else {}
    if i["categoria"]:
        lista += [t for t in cats.get(i["categoria"], []) if t not in lista]
    return lista


def descargar_commons(todas: bool = False) -> None:
    ruta = FUENTES / "commons.json"
    hechas = df.leer_json(ruta) if ruta.exists() else {"fecha": df.hoy(), "categorias": {}, "paginas": {}}
    items = elementos()
    for lugar in lugares(todas):
        hallado = elemento_de(lugar, items)
        if not hallado:
            continue
        cat = hallado[1]["categoria"]
        if cat and cat not in hechas["categorias"]:
            hechas["categorias"][cat] = archivos_de_categoria(cat)
            df.guardar_json(ruta, hechas)
    for lugar in lugares(todas):
        validas = 0
        for titulo in candidatos(lugar, items):
            # Basta con 3 fotos que pasen las reglas (para poder descartar a ojo).
            if validas >= 3:
                break
            if titulo in hechas["paginas"]:
                validas += df.revisar_commons(titulo, hechas["paginas"][titulo], False, excluir=EXCLUIR)[0] is not None
                continue
            url = f"{df.COMMONS}/wiki/{urllib.parse.quote(titulo.replace(' ', '_'))}"
            codigo, cuerpo = df.curl(url)
            info = df.leer_pagina_commons(cuerpo.decode("utf-8", "replace")) if codigo == "200" else {}
            info["codigo"] = codigo
            hechas["paginas"][titulo] = info
            validas += df.revisar_commons(titulo, info, False, excluir=EXCLUIR)[0] is not None
            df.guardar_json(ruta, hechas)
            time.sleep(0.5)
    print(f"Commons: {len(hechas['paginas'])} páginas")


# ---------------------------------------------------------------- Wikipedia

def descargar_wikipedia(todas: bool = False) -> None:
    carpeta = FUENTES / "wikipedia"
    carpeta.mkdir(parents=True, exist_ok=True)
    items = elementos()
    for lugar in lugares(todas):
        hallado = elemento_de(lugar, items)
        if not hallado or not hallado[1]["articulo"]:
            continue
        ruta = carpeta / f"{lugar['id']}.html"
        if ruta.exists():
            continue
        codigo, cuerpo = df.curl(hallado[1]["articulo"])
        if codigo == "200":
            ruta.write_bytes(cuerpo)
            (carpeta / f"{lugar['id']}.fecha").write_text(df.hoy())
        time.sleep(0.5)


def descripcion_corta(resumen: str) -> str:
    """Las primeras oraciones del resumen, hasta unos 600 caracteres, sin cortar una oración."""
    oraciones = re.split(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ«(])", resumen.replace("\n\n", " "))
    texto = ""
    for o in oraciones:
        if texto and len(texto) + len(o) > MAX_CARACTERES:
            break
        texto = f"{texto} {o}".strip()
    return texto


def ficha_wikipedia(lugar: dict, articulo: str | None) -> dict | None:
    ruta = FUENTES / "wikipedia" / f"{lugar['id']}.html"
    if not articulo or not ruta.exists():
        return None
    pagina = ruta.read_text(encoding="utf-8", errors="replace")
    resumen = tw.extraer(pagina)["resumen"]
    if not resumen:
        return None
    titulo = urllib.parse.unquote(articulo.rsplit("/", 1)[-1]).replace("_", " ")
    rev = tw.revision(pagina)
    return {
        "texto": descripcion_corta(resumen),
        "titulo": titulo,
        "url": articulo,
        "historial": f"{tw.WIKI}/w/index.php?title={urllib.parse.quote(titulo.replace(' ', '_'))}&action=history",
        "revision": rev,
        "autores": "Colaboradores de Wikipedia (lista completa en el historial)",
        "licencia": tw.LICENCIA,
        "licencia_url": tw.LICENCIA_URL,
        "modificado": "solo las primeras oraciones del artículo, sin notas",
        "fecha": (FUENTES / "wikipedia" / f"{lugar['id']}.fecha").read_text().strip(),
    }


# ---------------------------------------------------------------- Armar

def armar(todas: bool = False) -> None:
    items = elementos()
    paginas = df.leer_json(FUENTES / "commons.json")["paginas"] if (FUENTES / "commons.json").exists() else {}
    descartadas = df.leer_json(DESCARTADAS) if DESCARTADAS.exists() else {}
    fichas, faltan = [], {}
    for lugar in lugares(todas):
        hallado = elemento_de(lugar, items)
        foto = None
        motivos = []
        if not hallado:
            motivos.append("no se encontró el lugar en Wikidata")
        for titulo in candidatos(lugar, items):
            info = paginas.get(titulo)
            if not info:
                continue
            f, motivo = df.revisar_commons(titulo, info, sensible=False, excluir=EXCLUIR)
            if f and f["pagina"] in descartadas.get(lugar["id"], []):
                f, motivo = None, "revisada a ojo y descartada"
            if not f:
                motivos.append(f"{titulo}: {motivo}")
                continue
            cuerpo = df.bajar_con_cache(f["original"])
            if not cuerpo:
                motivos.append(f"{titulo}: no se pudo bajar")
                continue
            destino = CARPETA_FOTOS / f"{lugar['id']}.webp"
            df.LADO_MAXIMO, previo = LADO_MAXIMO, df.LADO_MAXIMO
            try:
                df.achicar(cuerpo, destino)
            finally:
                df.LADO_MAXIMO = previo
            foto = {
                "archivo": f"lugares_fotos/{lugar['id']}.webp",
                "pagina": f["pagina"],
                "autor": f["autor"],
                "licencia": f["licencia"],
                "licencia_url": df.url_de_licencia(f["licencia"]),
                "fuente": "Wikimedia Commons",
                "fecha": df.hoy(),
                "cambios": f"achicada a {LADO_MAXIMO} px y convertida a WebP, sin metadatos",
            }
            break
        descripcion = ficha_wikipedia(lugar, hallado[1]["articulo"] if hallado else None)
        if not foto:
            faltan[lugar["id"]] = {"foto": "; ".join(motivos) or "sin foto en Wikidata ni en su categoría de Commons"}
        if not descripcion:
            faltan.setdefault(lugar["id"], {})["descripcion"] = "sin artículo en Wikipedia en español"
        fichas.append({"lugar": lugar["id"], "wikidata": hallado[0] if hallado else None,
                       "foto": foto, "descripcion": descripcion})
    usados = {f["lugar"] for f in fichas if f["foto"]}
    for f in CARPETA_FOTOS.glob("*.webp"):
        if f.stem not in usados:
            f.unlink()
    df.guardar_json(SALIDA, fichas)
    df.guardar_json(FUENTES / "faltantes.json", faltan)
    print(f"Lugares: {len(fichas)}; con foto {len(usados)}; con descripción "
          f"{sum(1 for f in fichas if f['descripcion'])}")


def main(argv: list[str]) -> int:
    todas = "--todas" in argv
    argv = [a for a in argv if a != "--todas"]
    pasos = {"wikidata": lambda: descargar_wikidata(), "commons": lambda: descargar_commons(todas),
             "wikipedia": lambda: descargar_wikipedia(todas), "armar": lambda: armar(todas)}
    if not argv or argv[0] not in (*pasos, "todo"):
        print(__doc__)
        return 1
    for nombre in (pasos if argv[0] == "todo" else [argv[0]]):
        pasos[nombre]()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

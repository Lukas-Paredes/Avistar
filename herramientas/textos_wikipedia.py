#!/usr/bin/env python3
"""Baja el texto de Wikipedia en español de cada ave y arma textos_wikipedia.json.

Es la "historia" de cada ave: el resumen del artículo y sus secciones
(descripción, distribución, comportamiento, etc.). Sirve de base para las
fichas cortas de la Tarea 6 y se puede mostrar o mejorar en la app.

Licencia: el texto de Wikipedia es CC BY-SA 4.0. Permite uso comercial y
modificarlo, siempre que se cite (título, enlace al artículo y a su historial,
donde están todos los autores) y que el texto, cambiado o no, siga con
CC BY-SA 4.0. Ver docs/TEXTOS.md.

Uso (necesita internet, salvo "armar"):
    python3 herramientas/textos_wikipedia.py todo
    python3 herramientas/textos_wikipedia.py titulos   # qué artículo tiene cada ave (Wikidata)
    python3 herramientas/textos_wikipedia.py nombres   # las que faltan, por nombre científico
    python3 herramientas/textos_wikipedia.py paginas   # baja cada artículo (reanudable)
    python3 herramientas/textos_wikipedia.py armar     # arma el JSON sin descargar

Las páginas HTML bajadas quedan en datos/fuentes/wikipedia/html/ (no se suben
al repositorio por su tamaño; se pueden volver a bajar exactas con el número de
revisión guardado). En el repositorio queda datos/fuentes/wikipedia/titulos.json.

La API de Wikipedia responde 429 a esta red; las páginas normales sí
responden, así que se leen esas, con curl y HTTP/2, igual que Commons.

Solo biblioteca estándar.
"""

from __future__ import annotations

import json
import re
import sys
import time
import urllib.parse
from html import unescape
from html.parser import HTMLParser
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import descargar_especies as de  # noqa: E402

RAIZ = de.RAIZ
FUENTES = RAIZ / "datos" / "fuentes" / "wikipedia"
HTML_DIR = FUENTES / "html"
ESPECIES = RAIZ / "datos" / "procesados" / "especies.json"
SALIDA = RAIZ / "datos" / "procesados" / "textos_wikipedia.json"
WIKI = "https://es.wikipedia.org"
LICENCIA = "CC BY-SA 4.0"
LICENCIA_URL = "https://creativecommons.org/licenses/by-sa/4.0/deed.es"

CONSULTA_TITULOS = """
SELECT ?item ?titulo WHERE {
  VALUES ?item { %s }
  ?articulo schema:about ?item ;
            schema:isPartOf <https://es.wikipedia.org/> ;
            schema:name ?titulo .
}
"""

# Secciones que no son texto sobre el ave.
SECCIONES_FUERA = {
    "referencias", "notas", "bibliografía", "bibliografia", "enlaces externos",
    "véase también", "vease tambien", "galería", "galeria", "fuentes",
    "notas y referencias", "referencias y notas", "lectura adicional",
    "otras lecturas", "obras citadas", "sinonimia", "sinónimos",
}

# Elementos que se saltan enteros (fichas, tablas, notas, coordenadas, etc.).
CLASES_FUERA = {
    "infobox", "navbox", "reference", "mw-editsection", "noprint", "geo",
    "geo-default", "coordinates", "references", "reflist", "listaref",
    "metadata", "ambox", "hatnote", "dablink", "thumb", "gallery", "mw-gallery-traditional",
    "printfooter", "mw-authority-control", "wikidata-link", "mw-empty-elt",
    "sistersitebox", "plainlinks", "mw-references", "mbox-small", "noexcerpt",
}
ETIQUETAS_FUERA = {"table", "style", "script", "sup", "figure", "math", "figcaption", "ol"}
VACIAS = {"br", "img", "meta", "link", "hr", "input", "wbr", "source", "track", "area", "col", "embed", "param"}


def ahora() -> str:
    return de.hoy()


# ---------------------------------------------------------------- Títulos

def items_por_especie() -> dict[str, str]:
    """id de especie -> elemento Wikidata (Q...)."""
    gbif = de.leer_json(RAIZ / "datos" / "fuentes" / "gbif" / "especies.json")["especies"]
    wd = de.leer_wikidata()
    clave_de: dict[str, str] = {}
    for k, g in gbif.items():
        n = g.get("canonicalName")
        if n and k in wd and (n not in clave_de or g.get("taxonomicStatus") == "ACCEPTED"):
            clave_de[n] = k
    salida = {}
    for e in de.leer_json(ESPECIES)["especies"]:
        k = clave_de.get(e["nombre_cientifico"])
        if k:
            salida[e["id"]] = wd[k]["item"].rsplit("/", 1)[-1]
    return salida


def descargar_titulos() -> None:
    items = items_por_especie()
    qs = sorted(set(items.values()))
    filas = []
    for i in range(0, len(qs), 300):
        valores = " ".join(f"wd:{q}" for q in qs[i:i + 300])
        r = de.pedir_json("https://query.wikidata.org/sparql", {"query": CONSULTA_TITULOS % valores},
                          aceptar="application/sparql-results+json", post=True)
        filas += r["results"]["bindings"]
        time.sleep(2)
    de.guardar_json(FUENTES / "titulos.json", {
        "fecha": ahora(), "licencia": "CC0 1.0", "fuente": "https://query.wikidata.org/",
        "consulta": CONSULTA_TITULOS, "items_por_especie": items, "filas": filas})
    print(f"Wikidata: {len(filas)} artículos en Wikipedia en español para {len(qs)} elementos")


def titulos_wikidata() -> dict[str, str]:
    """id de especie -> título del artículo en es.wikipedia, según Wikidata."""
    doc = de.leer_json(FUENTES / "titulos.json")
    por_item = {f["item"]["value"].rsplit("/", 1)[-1]: f["titulo"]["value"] for f in doc["filas"]}
    return {e: por_item[q] for e, q in doc["items_por_especie"].items() if q in por_item}


def por_nombre() -> dict[str, dict]:
    ruta = FUENTES / "por_nombre.json"
    return de.leer_json(ruta)["especies"] if ruta.exists() else {}


def titulos() -> dict[str, str]:
    """id de especie -> título: primero Wikidata, si no, búsqueda por nombre científico."""
    t = {e: x["titulo"] for e, x in por_nombre().items() if x.get("titulo")}
    t.update(titulos_wikidata())
    return t


# ---------------------------------------------------------------- Páginas

def url_articulo(titulo: str) -> str:
    return f"{WIKI}/wiki/" + urllib.parse.quote(titulo.replace(" ", "_"), safe="(),'!:")


def titulo_de_pagina(html: str) -> str | None:
    m = re.search(r'"wgPageName":"((?:[^"\\]|\\.)*)"', html)
    return json.loads(f'"{m.group(1)}"').replace("_", " ") if m else None


def es_ficha_de_especie(html: str) -> bool:
    """Artículo con ficha de taxón (no una desambiguación ni un género)."""
    return 'class="infobox' in html and "desambiguación" not in html[:200000].lower()


def buscar_por_nombre() -> None:
    """Aves sin artículo enlazado en Wikidata: se prueba la página con su nombre
    científico. Wikipedia redirige los nombres antiguos al artículo actual."""
    HTML_DIR.mkdir(parents=True, exist_ok=True)
    con = titulos_wikidata()
    resultado = por_nombre()
    for e in de.leer_json(ESPECIES)["especies"]:
        eid, nombre = e["id"], e["nombre_cientifico"]
        if eid in con or eid in resultado:
            continue
        codigo, html = de.curl(url_articulo(nombre))
        r = {"buscado": nombre, "titulo": None, "redirigido": False, "fecha": ahora()}
        if codigo == "200" and es_ficha_de_especie(html):
            r["titulo"] = titulo_de_pagina(html)
            r["redirigido"] = r["titulo"] != nombre
            (HTML_DIR / f"{eid}.html").write_text(html, encoding="utf-8")
            (HTML_DIR / f"{eid}.fecha").write_text(ahora(), encoding="utf-8")
        resultado[eid] = r
        print(f"  {eid}: {nombre} -> {r['titulo']}")
        time.sleep(0.5)
    de.guardar_json(FUENTES / "por_nombre.json", {
        "fecha": ahora(), "fuente": WIKI,
        "metodo": "Página de Wikipedia con el nombre científico exacto (Wikipedia redirige sinónimos).",
        "especies": resultado})


def descargar_paginas() -> None:
    HTML_DIR.mkdir(parents=True, exist_ok=True)
    t = titulos()
    for n, (eid, titulo) in enumerate(sorted(t.items()), 1):
        ruta = HTML_DIR / f"{eid}.html"
        if ruta.exists() and ruta.stat().st_size > 1000:
            continue
        codigo, cuerpo = de.curl(url_articulo(titulo))
        if codigo != "200":
            print(f"  {eid}: {titulo} respondió {codigo}")
            continue
        ruta.write_text(cuerpo, encoding="utf-8")
        (HTML_DIR / f"{eid}.fecha").write_text(ahora(), encoding="utf-8")
        if n % 25 == 0:
            print(f"  {n}/{len(t)}")
        time.sleep(0.5)


# ---------------------------------------------------------------- Texto

class _Extractor(HTMLParser):
    """Saca párrafos y listas del contenido del artículo, por sección."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.dentro = 0            # profundidad dentro de mw-parser-output
        self.saltar = 0            # profundidad dentro de algo que se salta
        self.pila: list[bool] = []  # por etiqueta abierta: ¿abrió un salto?
        self.en_titulo = False
        self.titulo = ""
        self.bloque: list[str] | None = None
        self.secciones: list[dict] = [{"titulo": None, "parrafos": []}]

    def handle_starttag(self, tag, attrs):
        if tag in VACIAS:
            return
        a = dict(attrs)
        clases = set((a.get("class") or "").split())
        if not self.dentro:
            if "mw-parser-output" in clases:
                self.dentro = 1
                self.pila = []
            return
        self.dentro += 1
        salta = bool(tag in ETIQUETAS_FUERA or clases & CLASES_FUERA
                     or "display:none" in (a.get("style") or "").replace(" ", ""))
        self.pila.append(salta)
        if salta:
            self.saltar += 1
            return
        if self.saltar:
            return
        if tag in ("h2", "h3", "h4"):
            self.en_titulo, self.titulo, self.nivel = True, "", tag
        elif tag in ("p", "li", "dd") and self.bloque is None:
            self.bloque = []

    def handle_endtag(self, tag):
        if tag in VACIAS or not self.dentro:
            return
        self.dentro -= 1
        salta = self.pila.pop() if self.pila else False
        if salta:
            self.saltar -= 1
            return
        if self.saltar:
            return
        if tag in ("h2", "h3", "h4") and self.en_titulo:
            self.en_titulo = False
            t = limpiar(self.titulo)
            if self.nivel == "h2":
                self.secciones.append({"titulo": t, "parrafos": []})
            else:
                self.secciones[-1]["parrafos"].append({"subtitulo": t})
        elif tag in ("p", "li", "dd") and self.bloque is not None:
            texto = limpiar("".join(self.bloque))
            if texto:
                self.secciones[-1]["parrafos"].append(texto)
            self.bloque = None

    def handle_data(self, data):
        if not self.dentro or self.saltar:
            return
        if self.en_titulo:
            self.titulo += data
        elif self.bloque is not None:
            self.bloque.append(data)


def limpiar(texto: str) -> str:
    texto = unescape(texto).replace("\xa0", " ")
    texto = re.sub(r"\[(\d+|[a-z]|nota \d+|cita requerida|​)\]", "", texto)
    texto = re.sub(r"\s+", " ", texto).strip()
    return re.sub(r"\s+([,.;:)])", r"\1", texto)


def revision(html: str) -> int | None:
    m = re.search(r'"wgRevisionId":(\d+)', html)
    return int(m.group(1)) if m else None


def extraer(html: str) -> dict:
    """{'resumen': str, 'secciones': [{'titulo', 'texto'}]} desde el HTML de un artículo."""
    p = _Extractor()
    p.feed(html)
    resumen, secciones = "", []
    for s in p.secciones:
        lineas, sub = [], None
        for x in s["parrafos"]:
            if isinstance(x, dict):
                sub = x["subtitulo"]
                continue
            if sub:
                lineas.append(sub + ":")
                sub = None
            lineas.append(x)
        texto = "\n\n".join(lineas).strip()
        if s["titulo"] is None:
            resumen = texto
        elif texto and s["titulo"].lower() not in SECCIONES_FUERA:
            secciones.append({"titulo": s["titulo"], "texto": texto})
    return {"resumen": resumen, "secciones": secciones}


# ---------------------------------------------------------------- Armar

QUITAR = RAIZ / "datos" / "revision" / "textos_quitar.json"


def quitar_frases(texto: str, frases: list[str]) -> tuple[str, int]:
    """Quita cada oración (o línea) que contiene alguna de las frases."""
    quitadas = 0
    parrafos = []
    for parrafo in texto.split("\n"):
        oraciones = re.split(r"(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ«(\d])", parrafo)
        quedan = [o for o in oraciones if not any(f in o for f in frases)]
        quitadas += len(oraciones) - len(quedan)
        parrafos.append(" ".join(quedan))
    return re.sub(r"\n{3,}", "\n\n", "\n".join(parrafos)).strip(), quitadas


def frases_a_quitar() -> dict[str, list[str]]:
    if not QUITAR.exists():
        return {}
    por_id: dict[str, list[str]] = {}
    for f in de.leer_json(QUITAR)["frases"]:
        por_id.setdefault(f["id"], []).append(f["frase"])
    return por_id


def armar() -> None:
    lista = de.leer_json(ESPECIES)["especies"]
    tdoc = de.leer_json(FUENTES / "titulos.json")
    t = titulos()
    pn = por_nombre()
    textos, con, sin = [], 0, 0
    quitar = frases_a_quitar()
    for e in lista:
        eid = e["id"]
        reg = {"id": eid, "wikipedia": None, "faltantes": []}
        titulo = t.get(eid)
        ruta = HTML_DIR / f"{eid}.html"
        if not titulo:
            reg["faltantes"].append("wikipedia: no hay artículo en Wikipedia en español "
                                    "(ni enlazado en Wikidata ni con su nombre científico)")
        elif not ruta.exists():
            reg["faltantes"].append(f"wikipedia: el artículo «{titulo}» no se pudo bajar")
        else:
            html = ruta.read_text(encoding="utf-8")
            fecha_ruta = HTML_DIR / f"{eid}.fecha"
            fecha = fecha_ruta.read_text(encoding="utf-8").strip() if fecha_ruta.exists() else tdoc["fecha"]
            rev = revision(html)
            x = extraer(html)
            quitadas = 0
            if eid in quitar:
                x["resumen"], q = quitar_frases(x["resumen"], quitar[eid])
                quitadas += q
                for sec in x["secciones"]:
                    sec["texto"], q = quitar_frases(sec["texto"], quitar[eid])
                    quitadas += q
                x["secciones"] = [sec for sec in x["secciones"] if sec["texto"]]
                if not quitadas:
                    print(f"  aviso: {eid}: no se encontró ninguna frase a quitar")
            if not x["resumen"] and not x["secciones"]:
                reg["faltantes"].append(f"wikipedia: el artículo «{titulo}» no tiene texto")
            else:
                url = url_articulo(titulo)
                reg["wikipedia"] = {
                    "titulo": titulo,
                    "url": url,
                    "revision": rev,
                    "url_revision": f"{WIKI}/w/index.php?oldid={rev}" if rev else None,
                    "historial": f"{WIKI}/w/index.php?title={urllib.parse.quote(titulo.replace(' ', '_'))}&action=history",
                    "autores": "Colaboradores de Wikipedia (lista completa en el historial)",
                    "licencia": LICENCIA,
                    "licencia_url": LICENCIA_URL,
                    "fecha": fecha,
                    "modificado": quitadas > 0,
                    "cambios": (f"Se quitaron {quitadas} oraciones: lugares puntuales de nidos "
                                "o colonias, o errores de hecho (ver datos/revision/textos_quitar.json)"
                                if quitadas else None),
                    "resumen": x["resumen"],
                    "secciones": x["secciones"],
                }
                if eid in pn and pn[eid].get("redirigido"):
                    reg["faltantes"].append(
                        f"wikipedia: el artículo usa otro nombre científico ({titulo}); Wikipedia "
                        f"redirige «{pn[eid]['buscado']}» ahí. Revisar que sea la misma especie")
        if reg["wikipedia"]:
            con += 1
        else:
            sin += 1
        textos.append(reg)
    de.guardar_json(SALIDA, {
        "version_formato": 1,
        "fuente": {"nombre": "Wikipedia en español", "enlace": WIKI, "licencia": LICENCIA,
                   "licencia_url": LICENCIA_URL, "autores": "Colaboradores de Wikipedia"},
        "aviso": ("Texto de Wikipedia en español, CC BY-SA 4.0. Si se modifica, se marca "
                  "'modificado': true y el texto resultante sigue con CC BY-SA 4.0."),
        "textos": textos,
    })
    print(f"textos_wikipedia.json: {con} aves con texto, {sin} sin artículo")


def quitar() -> None:
    """Aplica datos/revision/textos_quitar.json sobre textos_wikipedia.json ya armado
    (sirve sin volver a bajar los artículos). Se puede correr varias veces."""
    doc = de.leer_json(SALIDA)
    ids = {e["id"] for e in de.leer_json(ESPECIES)["especies"]}
    antes_n = len(doc["textos"])
    doc["textos"] = [t for t in doc["textos"] if t["id"] in ids]  # aves sacadas de la lista
    if len(doc["textos"]) != antes_n:
        print(f"  {antes_n - len(doc['textos'])} textos de aves que ya no están en la lista")
    por_id = frases_a_quitar()
    total = 0
    for reg in doc["textos"]:
        w = reg.get("wikipedia")
        if not w or reg["id"] not in por_id:
            continue
        frases = por_id[reg["id"]]
        w["resumen"], q = quitar_frases(w["resumen"], frases)
        for sec in w["secciones"]:
            sec["texto"], q2 = quitar_frases(sec["texto"], frases)
            q += q2
        w["secciones"] = [sec for sec in w["secciones"] if sec["texto"]]
        if q:
            antes = int(re.search(r"\d+", w.get("cambios") or "0").group())
            w["modificado"] = True
            w["cambios"] = (f"Se quitaron {antes + q} oraciones: lugares puntuales de nidos "
                            "o colonias, o errores de hecho (ver datos/revision/textos_quitar.json)")
            total += q
    de.guardar_json(SALIDA, doc)
    print(f"textos_wikipedia.json: {total} oraciones quitadas")


PASOS = {"titulos": descargar_titulos, "nombres": buscar_por_nombre,
         "paginas": descargar_paginas, "armar": armar, "quitar": quitar}


def main(argv: list[str]) -> int:
    paso = argv[1] if len(argv) > 1 else "todo"
    if paso == "todo":
        for p in ("titulos", "nombres", "paginas", "armar"):
            PASOS[p]()
    elif paso in PASOS:
        PASOS[paso]()
    else:
        print(__doc__)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

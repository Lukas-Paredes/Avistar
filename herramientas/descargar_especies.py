#!/usr/bin/env python3
"""Descarga las fuentes de la lista de aves de Chile y arma especies.json.

Necesita internet. Guarda cada descarga tal cual en datos/fuentes/ (no se
editan) y después junta todo con herramientas/especies.py.

Uso:
    python3 herramientas/descargar_especies.py todo        # descarga y arma
    python3 herramientas/descargar_especies.py gbif        # solo un paso
    python3 herramientas/descargar_especies.py mma
    python3 herramientas/descargar_especies.py nombres     # nombres en español vía GBIF
    python3 herramientas/descargar_especies.py wikidata
    python3 herramientas/descargar_especies.py sonidos     # Wikimedia Commons (lento)
    XENO_CANTO_KEY=... python3 herramientas/descargar_especies.py xenocanto
    python3 herramientas/descargar_especies.py inaturalist # para las que siguen sin canto
    python3 herramientas/descargar_especies.py inaturalist-revisar # agrega la revisión de cada observación
    python3 herramientas/descargar_especies.py armar       # sin descargar

Fuentes (todas permiten uso comercial):
    GBIF (api.gbif.org): qué especies tienen registros en Chile, su nombre
        científico aceptado y familia. Taxonomía GBIF: CC BY 4.0.
    MMA (clasificacionespecies.mma.gob.cl): nómina oficial de especies
        clasificadas, con nombre común chileno, endemismo y categoría.
    Wikidata (query.wikidata.org): nombre en español, categoría UICN y
        endemismo. CC0.
    GBIF, nombres comunes: solo los que vienen de Catalogue of Life (CC BY 4.0)
        o ITIS (CC0).
    xeno-canto: grabaciones; solo CC0, dominio público, CC BY y CC BY-SA
        (la mayoría allí son NC y se descartan). Necesita clave personal.
    iNaturalist (vía GBIF): sonidos de observaciones "grado de investigación";
        GBIF trae la licencia de cada sonido. Mismas licencias.
    Wikimedia Commons: grabaciones de cantos; solo se aceptan CC0, dominio
        público, CC BY y CC BY-SA.

Solo biblioteca estándar.
"""

from __future__ import annotations

import datetime as dt
import json
import os
import re
import subprocess
import sys
import time
import urllib.parse
import urllib.request
from html import unescape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import especies as esp  # noqa: E402
import nombres_chile  # noqa: E402
import xlsx  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
FUENTES = RAIZ / "datos" / "fuentes"
AGENTE = "avistar-datos/0.1 (app educativa de aves de Chile; github.com/lukas-paredes/avistar)"

# Mínimo de registros en GBIF dentro de Chile para entrar a la lista.
# Deja fuera errores de identificación y aves de paso muy raras: la app
# muestra aves que es razonable ver. Ver docs/ESPECIES.md.
MIN_REGISTROS = 20

# Aves domésticas o de jaula con registros en Chile que no son aves silvestres.
# No entran al álbum (sí entran las asilvestradas, como la paloma o la cotorra argentina).
DOMESTICAS = {"Gallus gallus", "Anser anser", "Cairina moschata", "Numida meleagris",
              "Melopsittacus undulatus", "Anas platyrhynchos domesticus", "Pavo cristatus",
              "Meleagris gallopavo", "Coturnix japonica", "Branta leucopsis"}

MMA_PAGINA = "https://clasificacionespecies.mma.gob.cl/"
CLASE_AVES_GBIF = 212
TIPOS_DE_REGISTRO = ["HUMAN_OBSERVATION", "MACHINE_OBSERVATION", "OBSERVATION",
                     "PRESERVED_SPECIMEN", "MATERIAL_SAMPLE", "OCCURRENCE"]


def hoy() -> str:
    return dt.date.today().isoformat()


def pedir(url: str, params: dict | None = None, aceptar: str = "application/json",
          intentos: int = 4, post: bool = False) -> bytes:
    cuerpo = None
    if params and post:
        cuerpo = urllib.parse.urlencode(params).encode()
    elif params:
        url = url + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, data=cuerpo, headers={"User-Agent": AGENTE, "Accept": aceptar})
    for n in range(intentos):
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                return r.read()
        except Exception as e:  # noqa: BLE001
            if n == intentos - 1:
                raise
            print(f"  reintento ({e})")
            # Wikidata a veces limita a 1 consulta por minuto.
            time.sleep(65 if "429" in str(e) else 2 * (n + 1))
    raise RuntimeError("inalcanzable")


def pedir_json(url: str, params: dict | None = None, **kw):
    return json.loads(pedir(url, params, **kw))


def guardar_json(ruta: Path, datos) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def leer_json(ruta: Path):
    return json.loads(ruta.read_text(encoding="utf-8"))


# ---------------------------------------------------------------- MMA

def descargar_mma() -> Path:
    html = pedir(MMA_PAGINA, aceptar="text/html").decode("utf-8", "replace")
    enlaces = re.findall(r'href="([^"]+NominaDeEspecies[^"]+\.xlsx)"', html)
    if not enlaces:
        raise SystemExit("No encontré el enlace a la nómina en la página del MMA")
    url = enlaces[0]
    destino = FUENTES / "mma" / Path(urllib.parse.urlparse(url).path).name
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(pedir(url, aceptar="*/*"))
    guardar_json(FUENTES / "mma" / "descarga.json", {"url": url, "pagina": MMA_PAGINA, "fecha": hoy()})
    print(f"MMA: {destino.name}")
    return destino


def leer_mma() -> list[dict]:
    """Filas de aves de la nómina del MMA."""
    archivos = sorted((FUENTES / "mma").glob("*.xlsx"))
    if not archivos:
        raise SystemExit("Falta la nómina del MMA: corre el paso 'mma'")
    hoja = xlsx.leer(archivos[-1])["Especies"]
    cab = [re.sub(r"\s+", " ", c).strip().upper() for c in hoja[0]]

    def idx(prefijo: str) -> int:
        return next(i for i, c in enumerate(cab) if c.startswith(prefijo))

    i_nom, i_comun, i_clase = idx("NOMBRE CIENTÍFICO"), idx("NOMBRE COMÚN"), idx("CLASE")
    i_end, i_cat, i_dec = idx("ENDÉMICA"), idx("CATEGORÍA VIGENTE"), idx("REFERENCIA O DECRETO")
    filas = []
    for r in hoja[1:]:
        r = r + [""] * (len(cab) - len(r))
        if r[i_clase].strip().lower() != "aves":
            continue
        filas.append({
            "nombre_cientifico": re.sub(r"\s+", " ", r[i_nom]).strip(),
            "nombre_comun": r[i_comun].strip(),
            "endemica": r[i_end].strip().upper(),
            "categoria_texto": r[i_cat].strip(),
            "decreto": re.sub(r"\s+", " ", r[i_dec]).strip(),
        })
    return filas


def categoria_mma(texto: str) -> str | None:
    """La nómina puede dar varias categorías por zona o subespecie
    ('EN (V-XII); LC (XV-IV)'). Igual que el MMA en sus estadísticas,
    se usa la de mayor amenaza. 'EN-R' (en peligro, rara) cuenta como EN.
    'Taxón con presencia accidental' no tiene categoría."""
    orden = ["EX", "EW", "CR", "EN", "VU", "NT", "DD", "LC"]
    siglas = re.findall(r"\b(EX|EW|CR|EN|VU|NT|DD|LC)\b", texto)
    if not siglas:
        return None
    return min(siglas, key=orden.index)


# ---------------------------------------------------------------- GBIF

def descargar_gbif() -> None:
    # Sin fósiles: solo registros de aves vivas (observaciones, grabaciones, museos).
    params = [("country", "CL"), ("classKey", CLASE_AVES_GBIF), ("occurrenceStatus", "PRESENT"),
              ("limit", 0), ("facet", "speciesKey"), ("facetLimit", 3000)]
    params += [("basisOfRecord", b) for b in TIPOS_DE_REGISTRO]
    conteo = pedir_json("https://api.gbif.org/v1/occurrence/search?" + urllib.parse.urlencode(params))
    guardar_json(FUENTES / "gbif" / "conteo_aves_chile.json",
                 {"fecha": hoy(), "consulta": urllib.parse.urlencode(params), "respuesta": conteo})
    claves = {int(c["name"]): c["count"] for c in conteo["facets"][0]["counts"]}

    # Aves de la nómina del MMA que GBIF no trajo con suficientes registros:
    # se buscan por nombre para no dejarlas fuera.
    extra = {}
    for f in leer_mma():
        m = pedir_json("https://api.gbif.org/v1/species/match",
                       {"name": f["nombre_cientifico"], "class": "Aves", "strict": "true"})
        extra[f["nombre_cientifico"]] = m
    guardar_json(FUENTES / "gbif" / "match_mma.json", {"fecha": hoy(), "match": extra})

    elegidas = {k for k, n in claves.items() if n >= MIN_REGISTROS}
    for m in extra.values():
        if m.get("speciesKey"):
            elegidas.add(int(m["speciesKey"]))
    ruta = FUENTES / "gbif" / "especies.json"
    previas = leer_json(ruta)["especies"] if ruta.exists() else {}
    especies = {}
    for n, k in enumerate(sorted(elegidas)):
        if str(k) in previas:
            especies[str(k)] = previas[str(k)]
            continue
        d = pedir_json(f"https://api.gbif.org/v1/species/{k}")
        especies[str(k)] = {c: d.get(c) for c in (
            "key", "scientificName", "canonicalName", "rank", "taxonomicStatus",
            "acceptedKey", "family", "order", "genus", "species")}
        if n % 50 == 0:
            print(f"  GBIF especie {n}/{len(elegidas)}")
    guardar_json(ruta, {"fecha": hoy(), "min_registros": MIN_REGISTROS,
                        "registros_en_chile": {str(k): claves.get(k, 0) for k in sorted(elegidas)},
                        "especies": especies})
    print(f"GBIF: {len(especies)} especies")


# Fuentes de nombres comunes en GBIF que se aceptan (licencia abierta conocida).
FUENTES_NOMBRES_GBIF = {
    "Catalogue of Life": "CC BY 4.0",
    "Integrated Taxonomic Information System (ITIS)": "CC0 1.0",
}


def descargar_nombres_gbif() -> None:
    """Nombres comunes en español que GBIF recoge de otras listas."""
    gbif = leer_json(FUENTES / "gbif" / "especies.json")["especies"]
    nombres = {}
    for n, k in enumerate(sorted(gbif)):
        r = pedir_json(f"https://api.gbif.org/v1/species/{k}/vernacularNames", {"limit": 200})
        nombres[k] = [
            {"nombre": v.get("vernacularName"), "fuente": v.get("source")}
            for v in r.get("results", []) if v.get("language") == "spa"
        ]
        if n % 100 == 0:
            print(f"  GBIF nombres {n}/{len(gbif)}")
    guardar_json(FUENTES / "gbif" / "nombres_es.json", {"fecha": hoy(), "nombres": nombres})


def nombres_gbif(clave: str) -> list[str]:
    ruta = FUENTES / "gbif" / "nombres_es.json"
    if not ruta.exists():
        return []
    filas = leer_json(ruta)["nombres"].get(clave, [])
    return [f["nombre"] for f in filas if f["fuente"] in FUENTES_NOMBRES_GBIF and f["nombre"]]


# ---------------------------------------------------------------- Wikidata

# Elementos de Wikidata de las categorías de la Lista Roja UICN.
UICN_WIKIDATA = {
    "Q211005": "LC", "Q719675": "NT", "Q278113": "VU", "Q96377276": "EN", "Q11394": "EN",
    "Q219127": "CR", "Q239509": "EW", "Q237350": "EX", "Q3245245": "DD", "Q3350324": "NE",
}

WIKIDATA_POR_NOMBRE = """
SELECT ?nombre ?item ?es ?comun ?uicn ?endemicaChile ?audio WHERE {
  VALUES ?nombre { %s }
  ?item wdt:P225 ?nombre ; wdt:P105 wd:Q7432 ; wdt:P171* wd:Q5113 .
  OPTIONAL { ?item rdfs:label ?es FILTER(LANG(?es) = "es") }
  OPTIONAL { ?item wdt:P1843 ?comun FILTER(LANG(?comun) = "es") }
  OPTIONAL { ?item wdt:P141 ?uicn }
  OPTIONAL { ?item wdt:P183 wd:Q298 . BIND(true AS ?endemicaChile) }
  OPTIONAL { ?item wdt:P51 ?audio }
}
"""

WIKIDATA_CONSULTA = """
SELECT ?gbif ?item ?es ?comun ?uicn ?endemicaChile ?audio WHERE {
  VALUES ?gbif { %s }
  ?item wdt:P846 ?gbif .
  OPTIONAL { ?item rdfs:label ?es FILTER(LANG(?es) = "es") }
  OPTIONAL { ?item wdt:P1843 ?comun FILTER(LANG(?comun) = "es") }
  OPTIONAL { ?item wdt:P141 ?uicn }
  OPTIONAL { ?item wdt:P183 wd:Q298 . BIND(true AS ?endemicaChile) }
  OPTIONAL { ?item wdt:P51 ?audio }
}
"""


def descargar_wikidata() -> None:
    claves = sorted(leer_json(FUENTES / "gbif" / "especies.json")["especies"])
    filas = []
    for i in range(0, len(claves), 600):
        valores = " ".join(f'"{k}"' for k in claves[i:i + 600])
        r = pedir_json("https://query.wikidata.org/sparql",
                       {"query": WIKIDATA_CONSULTA % valores},
                       aceptar="application/sparql-results+json", post=True)
        filas += r["results"]["bindings"]
        time.sleep(1)
    # Especies cuyo número GBIF no está en Wikidata o cuyo elemento no tiene
    # nombre en español: se buscan por nombre científico (P225).
    gbif = leer_json(FUENTES / "gbif" / "especies.json")["especies"]
    con_nombre = {f["gbif"]["value"] for f in filas if "comun" in f or "es" in f}
    faltan = {gbif[k]["canonicalName"]: k for k in claves
              if k not in con_nombre and gbif[k].get("canonicalName")}
    por_nombre = []
    if faltan:
        time.sleep(61)
        valores = " ".join(f'"{n}"' for n in sorted(faltan))
        r = pedir_json("https://query.wikidata.org/sparql",
                       {"query": WIKIDATA_POR_NOMBRE % valores},
                       aceptar="application/sparql-results+json", post=True)
        por_nombre = r["results"]["bindings"]
    guardar_json(FUENTES / "wikidata" / "aves.json",
                 {"fecha": hoy(), "licencia": "CC0 1.0", "consulta": WIKIDATA_CONSULTA,
                  "filas": filas, "consulta_por_nombre": WIKIDATA_POR_NOMBRE,
                  "filas_por_nombre": por_nombre})
    print(f"Wikidata: {len(filas)} filas")


def leer_wikidata() -> dict[str, dict]:
    """Por clave GBIF: item, nombres en español, sigla UICN, endémica de Chile."""
    datos: dict[str, dict] = {}
    doc = leer_json(FUENTES / "wikidata" / "aves.json")
    gbif = leer_json(FUENTES / "gbif" / "especies.json")["especies"]
    clave_de = {e["canonicalName"]: k for k, e in gbif.items() if e.get("canonicalName")}
    filas = list(doc["filas"])
    for f in doc.get("filas_por_nombre", []):
        k = clave_de.get(f["nombre"]["value"])
        if k:
            filas.append({**f, "gbif": {"value": k}})
    for f in filas:
        k = f["gbif"]["value"]
        d = datos.setdefault(k, {"item": f["item"]["value"], "es": None, "comunes": [],
                                 "uicn": set(), "endemica_chile": False, "audios": []})
        if "audio" in f and f["audio"]["value"] not in d["audios"]:
            d["audios"].append(f["audio"]["value"])
        if "es" in f:
            d["es"] = f["es"]["value"]
        if "comun" in f and f["comun"]["value"] not in d["comunes"]:
            d["comunes"].append(f["comun"]["value"])
        if "uicn" in f:
            sigla = UICN_WIKIDATA.get(f["uicn"]["value"].rsplit("/", 1)[-1])
            if sigla:
                d["uicn"].add(sigla)
        if "endemicaChile" in f:
            d["endemica_chile"] = True
    return datos


# ---------------------------------------------------------------- Sonidos

# La API de Commons responde 429 a esta red casi siempre; las páginas normales
# (categoría y texto del archivo) sí responden. Se usan esas, con curl y HTTP/2.
COMMONS = "https://commons.wikimedia.org"
AUDIO = (".mp3", ".ogg", ".oga", ".wav", ".flac", ".opus")


def curl(url: str, intentos: int = 5) -> tuple[str, str]:
    """Devuelve (código HTTP, cuerpo)."""
    for n in range(intentos):
        r = subprocess.run(["curl", "-s", "--http2", "-m", "60", "-A", AGENTE,
                            "-w", "\n%{http_code}", url], capture_output=True, text=True)
        cuerpo, _, codigo = r.stdout.rpartition("\n")
        if codigo in ("200", "404"):
            return codigo, cuerpo
        espera = 60 if codigo == "429" else 5 * (n + 1)
        print(f"  El servidor respondió {codigo or r.returncode}; espero {espera} s")
        time.sleep(espera)
    raise RuntimeError(f"El servidor no respondió: {url}")


def archivos_de_audio(nombre: str) -> list[str]:
    """Archivos de 'Category:Audio files of <especie>' en Commons."""
    cat = urllib.parse.quote(f"Category:Audio files of {nombre}".replace(" ", "_"))
    codigo, html = curl(f"{COMMONS}/wiki/{cat}")
    if codigo != "200":
        return []
    vistos = []
    for f in re.findall(r'href="/wiki/(File:[^"#?]+)"', html):
        f = urllib.parse.unquote(f).replace("_", " ")
        if f.lower().endswith(AUDIO) and f not in vistos:
            vistos.append(f)
    return vistos


LICENCIAS_PLANTILLA = [
    (r"cc-zero|cc0", "CC0 1.0"),
    (r"pd-", "Public domain"),
    (r"cc-by-sa-(\d\.\d)", "CC BY-SA {}"),
    (r"cc-by-(\d\.\d)", "CC BY {}"),
]


def licencia_de_wikitexto(texto: str) -> str | None:
    """Lee la plantilla de licencia de la página del archivo, también dentro de
    {{self|...}}. Si aparece alguna licencia NC o ND se devuelve 'NC/ND' para
    que el filtro la descarte."""
    plantillas = " ".join(re.findall(r"\{\{[^{}]*\}\}", texto)).lower()
    if re.search(r"cc-by(-sa)?-n[cd]|cc-by-nc|cc-by-nd", plantillas):
        return "NC/ND"
    for trozo in re.split(r"[{}|\s]+", plantillas):
        for patron, formato in LICENCIAS_PLANTILLA:
            m = re.fullmatch(patron + r".*", trozo)
            if m:
                return formato.format(*m.groups())
    return None


def autor_de_wikitexto(texto: str) -> str | None:
    m = re.search(r"\|\s*author\s*=\s*(.+)", texto, re.I)
    if not m:
        return None
    autor = re.sub(r"\[\[(?:[^|\]]*\|)?([^\]]+)\]\]", r"\1", m.group(1))
    autor = re.sub(r"\[\S+\s+([^\]]+)\]", r"\1", autor)
    autor = re.sub(r"\{\{[^}]*\}\}|'{2,}", "", autor).strip()
    return autor or None


def info_archivo(titulo: str) -> dict:
    nombre = urllib.parse.quote(titulo.split(":", 1)[1].replace(" ", "_"))
    codigo, texto = curl(f"{COMMONS}/w/index.php?title=File:{nombre}&action=raw")
    ok = codigo == "200"
    return {
        "titulo": titulo,
        "archivo": f"{COMMONS}/wiki/Special:FilePath/{nombre}",
        "pagina": f"{COMMONS}/wiki/File:{nombre}",
        "licencia": licencia_de_wikitexto(texto) if ok else None,
        "autor": autor_de_wikitexto(texto) if ok else None,
        "descripcion": titulo,
    }


def sonidos_de_especie(nombre: str, audios_wikidata: list[str]) -> list[dict]:
    """El audio que Wikidata asocia a la especie y los de su categoría de audio.
    Se revisan en orden y se para en el primero con licencia válida."""
    titulos = ["File:" + urllib.parse.unquote(a.rsplit("/", 1)[-1]) for a in audios_wikidata]
    for f in archivos_de_audio(nombre):
        if f not in titulos:
            titulos.append(f)
    revisados = []
    for f in titulos[:5]:
        i = info_archivo(f)
        revisados.append(i)
        if esp.licencia_sonido_valida(i["licencia"]) and i["autor"]:
            break
    return revisados


def descargar_sonidos() -> None:
    gbif = leer_json(FUENTES / "gbif" / "especies.json")["especies"]
    wd = leer_wikidata()
    ruta = FUENTES / "commons" / "sonidos.json"
    resultado = leer_json(ruta)["especies"] if ruta.exists() else {}
    # Solo las que siguen sin canto (Commons es lento desde esta red).
    sin_canto = {e["nombre_cientifico"] for e in leer_json(esp.ESPECIES)["especies"]
                 if not e["sonido"]} if esp.ESPECIES.exists() else None
    pendientes = sorted({(e["canonicalName"], k) for k, e in gbif.items()
                         if e.get("canonicalName") and e["canonicalName"] not in resultado
                         and (sin_canto is None or e["canonicalName"] in sin_canto)})
    for n, (nombre, k) in enumerate(pendientes):
        try:
            resultado[nombre] = sonidos_de_especie(nombre, wd.get(k, {}).get("audios", []))
        except Exception as e:  # noqa: BLE001  se reintenta en la próxima corrida
            print(f"  {nombre}: falló ({e}); queda para la próxima corrida")
            continue
        if n % 25 == 0:
            print(f"  Commons {n}/{len(pendientes)}")
            guardar_json(ruta, {"fecha": hoy(), "especies": resultado})
        time.sleep(1)
    guardar_json(ruta, {"fecha": hoy(), "especies": resultado})
    con = sum(1 for v in resultado.values() if v)
    print(f"Commons: {con}/{len(resultado)} especies con algún audio")


def sonido_elegido(nombre: str, candidatos: list[dict], fecha: str,
                   verificados: dict[str, str] | None = None) -> dict | None:
    """Primer audio cuyo título o descripción nombra la especie y cuya licencia
    sirve (y, con `verificados`, que se comprobó escuchándolo)."""
    nombre_l = nombre.lower()
    for c in candidatos:
        if verificados is not None and verificados.get(c.get("pagina")) != "coincide":
            continue
        texto = f"{c.get('titulo', '')} {c.get('descripcion', '')} {c.get('categorias', '')}"
        texto = texto.replace("_", " ").lower()
        if nombre_l not in texto:
            continue
        if not esp.licencia_sonido_valida(c.get("licencia")):
            continue
        if not (c.get("autor") and c.get("archivo") and c.get("pagina")):
            continue
        return {"nombre_cientifico": nombre, "archivo": c["archivo"], "pagina": c["pagina"],
                "autor": c["autor"], "licencia": c["licencia"], "fecha": fecha}
    return None


# ---------------------------------------------------------------- xeno-canto

XC_API = "https://xeno-canto.org/api/3/recordings"
# Campos que se guardan de cada grabación. No se guardan coordenadas ni
# localidad: algunas especies son sensibles (regla 3).
XC_CAMPOS = ("id", "gen", "sp", "en", "rec", "cnt", "type", "q", "length", "url", "file",
             "file-name", "lic", "date", "playback-used")


def licencia_xc(url: str | None) -> str | None:
    """'https://creativecommons.org/licenses/by-sa/4.0/' -> 'CC BY-SA 4.0'."""
    if not url:
        return None
    m = re.search(r"/licenses/([a-z-]+)/(\d\.\d)", url)
    if m:
        return f"CC {m.group(1).upper()} {m.group(2)}"
    if "publicdomain/zero" in url:
        return "CC0 1.0"
    if "publicdomain/mark" in url:
        return "Public domain"
    return url


def descargar_xenocanto() -> None:
    """Necesita la clave personal de la API en la variable XENO_CANTO_KEY.
    La clave no se guarda en ningún archivo."""
    clave = os.environ.get("XENO_CANTO_KEY")
    if not clave:
        raise SystemExit("Falta la variable XENO_CANTO_KEY (clave de https://xeno-canto.org/account)")
    gbif = leer_json(FUENTES / "gbif" / "especies.json")["especies"]
    ruta = FUENTES / "xenocanto" / "grabaciones.json"
    resultado = leer_json(ruta)["especies"] if ruta.exists() else {}
    nombres = sorted({e["canonicalName"] for e in gbif.values()
                      if e.get("canonicalName") and e["canonicalName"] not in resultado})
    for n, nombre in enumerate(nombres):
        grabaciones, pagina = [], 1
        try:
            while True:
                r = pedir_json(XC_API, {"query": f'sp:"{nombre}"', "key": clave,
                                        "per_page": 500, "page": pagina})
                grabaciones += [{c: g.get(c) for c in XC_CAMPOS} for g in r.get("recordings", [])]
                if pagina >= int(r.get("numPages") or 1):
                    break
                pagina += 1
                time.sleep(1)
        except Exception as e:  # noqa: BLE001  se reintenta en la próxima corrida
            print(f"  {nombre}: falló ({str(e).replace(clave, '***')}); queda para después")
            continue
        resultado[nombre] = resumen_xc(grabaciones)
        if n % 25 == 0:
            print(f"  xeno-canto {n}/{len(nombres)}")
            guardar_json(ruta, {"fecha": hoy(), "especies": resultado})
        time.sleep(1)
    guardar_json(ruta, {"fecha": hoy(), "especies": resultado})
    ok = sum(1 for v in resultado.values() if v["validas"])
    print(f"xeno-canto: {ok}/{len(resultado)} especies con alguna grabación de licencia válida")


def resumen_xc(grabaciones: list[dict]) -> dict:
    """Para no guardar decenas de MB: cuántas grabaciones hay por licencia y,
    completas, solo las que tienen licencia permitida."""
    licencias: dict[str, int] = {}
    for g in grabaciones:
        lic = licencia_xc(g.get("lic")) or "sin licencia"
        licencias[lic] = licencias.get(lic, 0) + 1
    return {"total": len(grabaciones), "por_licencia": licencias,
            "validas": [g for g in grabaciones
                        if esp.licencia_sonido_valida(licencia_xc(g.get("lic")))]}


ORDEN_CALIDAD = {"A": 0, "B": 1, "C": 2, "D": 3, "E": 4}


def sonido_xenocanto(nombre: str, grabaciones: list[dict], fecha: str,
                     verificados: dict[str, str] | None = None) -> dict | None:
    """La mejor grabación con licencia válida: sin uso de playback, de Chile
    primero, de mejor calidad, canto antes que llamado. Con `verificados`
    (página -> veredicto de herramientas/verificar_cantos.py) solo vale una
    grabación que se comprobó escuchándola ("coincide")."""
    validas = [g for g in grabaciones
               if esp.licencia_sonido_valida(licencia_xc(g.get("lic")))
               and g.get("rec") and g.get("file")
               and f"{g.get('gen', '')} {g.get('sp', '')}".lower() == nombre.lower()
               and (g.get("playback-used") or "").lower() != "yes"
               and (verificados is None or verificados.get(g.get("url")) == "coincide")]
    if not validas:
        return None
    validas.sort(key=lambda g: (
        (g.get("cnt") or "").lower() != "chile",
        ORDEN_CALIDAD.get(g.get("q") or "", 5),
        "song" not in (g.get("type") or "").lower(),
        int(g.get("id") or 0) * -1,
    ))
    g = validas[0]
    return {"nombre_cientifico": nombre, "archivo": g["file"], "pagina": g["url"],
            "autor": g["rec"], "licencia": licencia_xc(g["lic"]), "fecha": fecha}


# ---------------------------------------------------------------- iNaturalist (vía GBIF)

# Observaciones "grado de investigación" de iNaturalist publicadas en GBIF.
# GBIF trae la licencia de cada sonido por separado (no la de la observación).
INAT_DATASET = "50c9509d-22c7-4a22-a47d-8c48425ef4a7"


def licencia_url(url: str | None) -> str | None:
    """URL de Creative Commons -> 'CC BY 4.0', 'CC0 1.0', etc. (misma regla que xeno-canto)."""
    return licencia_xc(url)


def observacion_confiable(o: dict) -> dict:
    """Datos de la observación para revisar que el sonido sea del ave anotada
    (docs/REVISION_CANTOS.md): cuántas fotos y sonidos trae y si el autor dejó
    un comentario (dudas, 'quizás', otra ave de fondo...)."""
    media = o.get("media", [])
    return {"fotos": sum(1 for m in media if m.get("type") == "StillImage"),
            "sonidos": sum(1 for m in media if m.get("type") == "Sound"),
            "comentario": bool((o.get("occurrenceRemarks") or "").strip())}


def descargar_inaturalist(rehacer: bool = False) -> None:
    """Sonidos de iNaturalist para las especies que todavía no tienen canto.
    Con `rehacer`, vuelve a pedir los de todas las ya bajadas (para agregar la
    revisión de cada observación)."""
    especies = leer_json(esp.ESPECIES)["especies"]
    gbif = leer_json(FUENTES / "gbif" / "especies.json")["especies"]
    clave_de = {e["canonicalName"]: k for k, e in gbif.items() if e.get("canonicalName")}
    ruta = FUENTES / "inaturalist" / "sonidos.json"
    resultado = leer_json(ruta)["especies"] if ruta.exists() else {}
    pendientes = [e["nombre_cientifico"] for e in especies
                  if not e["sonido"] and e["nombre_cientifico"] not in resultado]
    if rehacer:
        pendientes = [n for n, v in resultado.items()
                      if any("fotos" not in x for x in (v or {}).get("validas", []))]
    for n, nombre in enumerate(pendientes):
        k = clave_de.get(nombre)
        if not k:
            continue
        validas, por_licencia, total, offset = [], {}, 0, 0
        try:
            while True:
                r = pedir_json("https://api.gbif.org/v1/occurrence/search", {
                    "datasetKey": INAT_DATASET, "taxonKey": k, "mediaType": "Sound",
                    "limit": 300, "offset": offset})
                for o in r.get("results", []):
                    for m in o.get("media", []):
                        if m.get("type") != "Sound":
                            continue
                        total += 1
                        lic = licencia_url(m.get("license")) or "sin licencia"
                        por_licencia[lic] = por_licencia.get(lic, 0) + 1
                        if esp.licencia_sonido_valida(lic):
                            # Sin coordenadas ni localidad (regla 3).
                            validas.append({
                                "archivo": m.get("identifier"), "pagina": m.get("references"),
                                "autor": m.get("rightsHolder") or m.get("creator"),
                                "licencia": lic, "formato": m.get("format"),
                                "pais": o.get("countryCode"), "especie": o.get("species"),
                                "observacion": o.get("references"),
                                **observacion_confiable(o),
                            })
                offset += 300
                if r.get("endOfRecords") or offset >= 1500:
                    break
        except Exception as e:  # noqa: BLE001
            print(f"  {nombre}: falló ({e}); queda para después")
            continue
        resultado[nombre] = {"total": total, "por_licencia": por_licencia, "validas": validas}
        if n % 25 == 0:
            print(f"  iNaturalist {n}/{len(pendientes)}")
            guardar_json(ruta, {"fecha": hoy(), "dataset": INAT_DATASET, "especies": resultado})
    guardar_json(ruta, {"fecha": hoy(), "dataset": INAT_DATASET, "especies": resultado})
    print(f"iNaturalist: {sum(1 for v in resultado.values() if v['validas'])}/{len(resultado)} "
          "especies con algún sonido de licencia válida")


def sonido_inaturalist(nombre: str, sonidos: list[dict], fecha: str,
                       compartidos: set[str] | frozenset = frozenset(),
                       verificados: dict[str, str] | None = None) -> dict | None:
    """El primero con licencia válida, autor y especie correcta; de Chile primero.
    Se descartan los sonidos que iNaturalist asocia a observaciones de más de una
    especie (no se sabe cuál ave suena) y los que no se puede asegurar que sean
    del ave: observación con fotos (la especie se decidió por la foto y el sonido
    puede ser de otra cosa), con más de un sonido o con comentario del autor
    (dudas, otra ave de fondo). Sin esos datos de revisión, tampoco.

    Con `verificados` (docs/VERIFICACION_CANTOS.md) manda el oído: vale solo
    un sonido que se comprobó escuchándolo ("coincide"), aunque la
    observación tenga fotos; se prefieren los que además cumplen la regla
    anterior."""
    def estricta(s: dict) -> bool:
        return s.get("fotos") == 0 and s.get("sonidos") == 1 and s.get("comentario") is False

    validos = [s for s in sonidos
               if s.get("pagina") not in compartidos
               and esp.licencia_sonido_valida(s.get("licencia")) and s.get("autor")
               and s.get("archivo") and s.get("pagina")
               and (estricta(s) if verificados is None
                    else verificados.get(s.get("pagina")) == "coincide")
               and (s.get("especie") or "").lower() == nombre.lower()]
    if not validos:
        return None
    validos.sort(key=lambda s: (not estricta(s), s.get("pais") != "CL"))
    s = validos[0]
    return {"nombre_cientifico": nombre, "archivo": s["archivo"], "pagina": s["pagina"],
            "autor": s["autor"], "licencia": s["licencia"], "fecha": fecha}


# ---------------------------------------------------------------- Armar

VERIFICACION_CANTOS = RAIZ / "datos" / "revision" / "cantos_verificacion.json"


def leer_verificacion_cantos() -> dict[str, str] | None:
    """Página de cada grabación -> veredicto de herramientas/verificar_cantos.py.
    Si el archivo existe, solo entran a la app los cantos "coincide"."""
    if not VERIFICACION_CANTOS.exists():
        return None
    doc = leer_json(VERIFICACION_CANTOS)
    return {a["pagina"]: a["veredicto"] for ave in doc["aves"].values() for a in ave["audios"]}

def armar() -> None:
    gbif_doc = leer_json(FUENTES / "gbif" / "especies.json")
    gbif = gbif_doc["especies"]
    match_mma = leer_json(FUENTES / "gbif" / "match_mma.json")["match"]
    mma = leer_mma()
    mma_desc = leer_json(FUENTES / "mma" / "descarga.json")
    wd_doc = leer_json(FUENTES / "wikidata" / "aves.json")
    wd = leer_wikidata()
    ruta_son = FUENTES / "commons" / "sonidos.json"
    son_doc = leer_json(ruta_son) if ruta_son.exists() else {"fecha": hoy(), "especies": {}}
    ruta_in = FUENTES / "inaturalist" / "sonidos.json"
    in_doc = leer_json(ruta_in) if ruta_in.exists() else {"fecha": hoy(), "especies": {}}
    ruta_xc = FUENTES / "xenocanto" / "grabaciones.json"
    xc_doc = leer_json(ruta_xc) if ruta_xc.exists() else {"fecha": hoy(), "especies": {}}

    paginas_in: dict[str, set[str]] = {}
    for n_in, v_in in in_doc["especies"].items():
        for s_in in (v_in or {}).get("validas", []):
            paginas_in.setdefault(s_in.get("pagina"), set()).add(n_in)
    compartidos = {p for p, ns in paginas_in.items() if len(ns) > 1}
    verificados = leer_verificacion_cantos()

    # Clave GBIF de cada fila del MMA (para cruzar aunque cambie el nombre).
    # Las filas de subespecies (tres palabras, p. ej. el aguilucho de Más Afuera)
    # NO dan nombre, endemismo ni categoría a la especie completa: se anotan
    # aparte. Si dos filas de especie caen en la misma clave (una es sinónimo en
    # GBIF, p. ej. la bandurria de la puna), gana la que tiene el nombre aceptado.
    mma_por_clave: dict[str, dict] = {}
    mma_exacta: dict[str, bool] = {}
    mma_otras: dict[str, list[dict]] = {}
    for f in mma:
        m = match_mma.get(f["nombre_cientifico"]) or {}
        if not m.get("speciesKey"):
            continue
        k = str(m["speciesKey"])
        if len(f["nombre_cientifico"].split()) > 2:
            mma_otras.setdefault(k, []).append(f)
            continue
        exacta = m.get("status") == "ACCEPTED"
        if k in mma_por_clave and (mma_exacta[k] or not exacta):
            mma_otras.setdefault(k, []).append(f)
            continue
        if k in mma_por_clave:
            mma_otras.setdefault(k, []).append(mma_por_clave[k])
        mma_por_clave[k], mma_exacta[k] = f, exacta
    anexo = nombres_chile.leer()
    anexo_desc = leer_json(nombres_chile.DESCARGA) if nombres_chile.DESCARGA.exists() else None

    lista, chile, uicn, sonidos = [], [], [], []
    origen_nombre: dict[str, str] = {}
    notas_mma: dict[str, list[str]] = {}
    marcas_anexo: dict[str, list[str]] = {}
    # Una misma ave puede tener dos claves en GBIF (nombre repetido o escrito
    # distinto, p. ej. "desmurii" y "desmursii"). Se agrupan por nombre y por
    # elemento de Wikidata, y queda la clave con más registros en Chile; los
    # datos del MMA de cualquiera de ellas pasan a la elegida.
    registros = gbif_doc.get("registros_en_chile", {})
    grupo_de: dict[str, str] = {}
    for k, g in gbif.items():
        n = g.get("canonicalName")
        if (g.get("rank") != "SPECIES" or not n or n in DOMESTICAS
                or n in nombres_chile.FUERA_DE_CHILE or n in nombres_chile.UNIR):
            continue
        grupo_de[k] = wd.get(k, {}).get("item") or n
    por_nombre: dict[str, str] = {}
    for k in sorted(grupo_de):  # mismo nombre, distinto elemento: se unen igual
        n = gbif[k]["canonicalName"]
        if n in por_nombre:
            grupo_de[k] = grupo_de[por_nombre[n]]
        por_nombre.setdefault(n, k)
    grupos: dict[str, list[str]] = {}
    for k, gr in grupo_de.items():
        grupos.setdefault(gr, []).append(k)
    elegidas: dict[str, str] = {}
    for claves in grupos.values():
        claves.sort(key=lambda c: (gbif[c].get("taxonomicStatus") != "ACCEPTED",
                                   -registros.get(c, 0), c))
        principal = claves[0]
        elegidas[gbif[principal]["canonicalName"]] = principal
        for otra in claves[1:]:
            if otra in mma_por_clave and principal not in mma_por_clave:
                mma_por_clave[principal] = mma_por_clave[otra]
            if otra in mma_otras:
                mma_otras.setdefault(principal, []).extend(mma_otras[otra])
    for k in elegidas.values():
        g = gbif[k]
        nombre = g["canonicalName"]
        f_mma = mma_por_clave.get(k)
        w = wd.get(k, {})
        # Nombre: el oficial chileno del MMA (el primero que lista); si la especie
        # no está en la nómina, el primer nombre en español de Wikidata.
        # Después del MMA va el nombre chileno del anexo «Aves de Chile» de
        # Wikipedia; Wikidata y GBIF suelen traer nombres de otros países.
        a = nombres_chile.buscar(anexo, nombre)
        candidatos = []
        if f_mma and f_mma["nombre_comun"]:
            candidatos += [n.strip() for n in f_mma["nombre_comun"].split(",")]
        if a:
            candidatos.append(a["nombre"])
        candidatos += list(w.get("comunes") or [])
        candidatos += nombres_gbif(k)
        nombres, vistos = [], set()
        for c in candidatos:
            c = re.sub(r"\s+", " ", c).strip()
            if c and c.lower() not in vistos:
                vistos.add(c.lower())
                nombres.append(c[0].upper() + c[1:])
        nombre_comun = nombres[0] if nombres else None
        nombre_de_mma = bool(f_mma and f_mma["nombre_comun"])
        if nombre_de_mma:
            origen_nombre[nombre] = "mma"
        elif a and nombre_comun == a["nombre"]:
            origen_nombre[nombre] = "anexo"
        # Endémica: lo que diga el MMA; si no está en la nómina, endémica si
        # Wikidata ("endémica de" = Chile) o el anexo (E) lo dicen; si el anexo
        # la lista sin (E), no endémica. Sin ningún dato, se deja vacío.
        if f_mma and f_mma["endemica"] in ("SI", "SÍ"):
            endemica = True
        elif f_mma and f_mma["endemica"] == "NO":
            endemica = False
        elif (w and w["endemica_chile"]) or (a and "E" in a["marcas"]):
            endemica = True
        elif a or w:
            endemica = False
        else:
            endemica = None
        # Subespecies chilenas clasificadas por el MMA: la especie completa no
        # hereda la categoría, pero si alguna está amenazada la especie queda
        # sensible (ante la duda, no mostrar ubicación fina).
        otras = mma_otras.get(k, [])
        notas_mma[nombre] = [
            f"conservacion: la nómina del MMA clasifica aparte {o['nombre_cientifico']} "
            f"({o['nombre_comun'] or 'sin nombre'}) como {categoria_mma(o['categoria_texto']) or 'sin categoría'}; "
            "no se aplica a toda la especie" for o in otras]
        sensible_manual = any(categoria_mma(o["categoria_texto"]) in esp.AMENAZADAS for o in otras)
        if a:
            marcas_anexo[nombre] = a["marcas"]
        lista.append({"nombre_cientifico": nombre, "nombre_comun": nombre_comun,
                      "otros_nombres": nombres[1:], "nombre_de_mma": nombre_de_mma,
                      "familia": g.get("family"), "endemica": endemica, "estatus": None,
                      "sensible_manual": sensible_manual})
        if f_mma:
            cat = categoria_mma(f_mma["categoria_texto"])
            if cat:
                chile.append({"nombre_cientifico": nombre, "categoria": cat,
                              "decreto": f_mma["decreto"] or None,
                              "detalle": f_mma["categoria_texto"]})
        if len(w.get("uicn") or ()) == 1:
            uicn.append({"nombre_cientifico": nombre, "categoria": next(iter(w["uicn"]))})
        # xeno-canto primero; después iNaturalist; Commons de respaldo.
        s = (sonido_xenocanto(nombre, (xc_doc["especies"].get(nombre) or {}).get("validas", []),
                              xc_doc["fecha"], verificados)
             or sonido_inaturalist(nombre, (in_doc["especies"].get(nombre) or {}).get("validas", []),
                                   in_doc["fecha"], compartidos, verificados)
             or sonido_elegido(nombre, son_doc["especies"].get(nombre) or [], son_doc["fecha"],
                               verificados))
        if s:
            sonidos.append(s)

    especies = esp.construir(lista, chile, uicn, sonidos)
    detalle = {f["nombre_cientifico"]: f["detalle"] for f in chile}
    for e in especies:
        # Mensajes de faltantes propios de estas fuentes.
        e["faltantes"] = [
            "estatus y migratoria: ninguna fuente con licencia abierta lo indica por especie; "
            "se deducirá de los meses (Tarea 4)" if x.startswith("estatus") else x
            for x in e["faltantes"]
        ]
        if e["endemica"] is None:
            e["faltantes"].append("endemica: sin dato en el MMA ni en Wikidata")
        n = e["nombre_cientifico"]
        if not e["nombre_comun"]:
            e["faltantes"].append("nombre_comun: sin nombre en español en el MMA, el anexo "
                                  "de Wikipedia ni Wikidata")
        elif origen_nombre.get(n) is None:
            e["faltantes"].append("nombre_comun: no está en la nómina del MMA ni en el anexo "
                                  "«Aves de Chile» de Wikipedia; viene de Wikidata o GBIF y "
                                  "puede no ser el nombre usado en Chile")
        if anexo and n not in marcas_anexo:
            e["faltantes"].append("revisar: no aparece en el anexo «Aves de Chile» de Wikipedia; "
                                  "puede ser un registro dudoso o un nombre científico distinto")
        e["faltantes"] += notas_mma.get(n, [])
        marcas = marcas_anexo.get(n) or []
        e["registro_en_chile"] = next((v for m, v in (("Ex", "extinta"), ("H", "hipotetica"),
                                                     ("A", "accidental"), ("I", "introducida"))
                                       if m in marcas), None)
        if e["conservacion"]["chile"] and detalle.get(e["nombre_cientifico"]) not in (
                None, e["conservacion"]["chile"]["categoria"]):
            e["conservacion"]["chile"]["detalle"] = detalle[e["nombre_cientifico"]]

    fuentes = [
        {"id": "gbif", "nombre": "GBIF: especies de aves con registros en Chile "
         f"(al menos {gbif_doc['min_registros']}) y taxonomía", "enlace": "https://www.gbif.org/",
         "licencia": "CC BY 4.0", "fecha": gbif_doc["fecha"]},
        {"id": "mma", "nombre": "Ministerio del Medio Ambiente: Nómina de especies según estado "
         "de conservación (Reglamento de Clasificación de Especies)", "enlace": mma_desc["url"],
         "licencia": "Dato oficial de uso libre", "fecha": mma_desc["fecha"]},
        {"id": "wikidata", "nombre": "Wikidata: nombre en español, categoría UICN y endemismo",
         "enlace": "https://www.wikidata.org/", "licencia": "CC0 1.0", "fecha": wd_doc["fecha"]},
        {"id": "commons", "nombre": "Wikimedia Commons: grabaciones (autor y licencia en cada ave)",
         "enlace": "https://commons.wikimedia.org/", "licencia": "CC0, dominio público, CC BY o CC BY-SA",
         "fecha": son_doc["fecha"]},
    ]
    if anexo_desc:
        fuentes.append({"id": "wikipedia_anexo", "nombre": "Wikipedia en español, «Anexo:Aves de "
                        "Chile»: nombre común usado en Chile y marcas (endémica, accidental, "
                        "hipotética, introducida, extinta)", "enlace": anexo_desc["url_revision"],
                        "licencia": anexo_desc["licencia"], "fecha": anexo_desc["fecha"]})
    # Tarea 4: meses_presente, estatus y migratoria desde los conteos de GBIF por mes.
    import calcular_presencia  # noqa: E402 (import aquí para evitar import circular)
    calcular_presencia.completar_especies(especies)
    if calcular_presencia.CONTEO_CHILE.exists():
        fuentes.append({"id": "gbif_meses", "nombre": "GBIF: registros de aves por mes en Chile "
                        "(CC0 o CC BY 4.0, observaciones desde 2000) para meses_presente y estatus",
                        "enlace": "https://www.gbif.org/", "licencia": "CC BY 4.0",
                        "fecha": leer_json(calcular_presencia.CONTEO_CHILE)["fecha"]})
    esp.guardar(especies, fuentes)
    errores = esp.validar(especies)
    print(f"especies.json: {len(especies)} especies, {len(errores)} problemas")
    for e in errores[:30]:
        print("  -", e)


PASOS = {"mma": descargar_mma, "gbif": descargar_gbif, "nombres": descargar_nombres_gbif, "wikidata": descargar_wikidata,
         "sonidos": descargar_sonidos, "xenocanto": descargar_xenocanto,
         "inaturalist": descargar_inaturalist,
         "inaturalist-revisar": lambda: descargar_inaturalist(rehacer=True), "armar": armar}


def main(argv: list[str]) -> int:
    paso = argv[1] if len(argv) > 1 else ""
    if paso == "todo":
        for p in ("mma", "gbif", "nombres", "wikidata", "xenocanto", "armar",
                  "inaturalist", "sonidos", "armar"):
            PASOS[p]()
        return 0
    if paso not in PASOS:
        print(__doc__)
        return 2
    PASOS[paso]()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

"""Una foto real por ave de datos/procesados/especies.json.

Pasos (reanudables, cada uno guarda lo que encontró en datos/fuentes/fotos/):

    python3 herramientas/descargar_fotos.py wikidata   # foto principal (P18) de cada ave en Wikidata
    python3 herramientas/descargar_fotos.py commons    # lee la página de cada foto en Commons: licencia, autor, categorías
    python3 herramientas/descargar_fotos.py gbif       # fotos de iNaturalist publicadas en GBIF (respaldo)
    python3 herramientas/descargar_fotos.py armar      # elige, baja, achica a WebP y escribe fotos.json
    python3 herramientas/descargar_fotos.py todo

Reglas (docs/REGLAS_DE_DATOS_Y_FOTOS.md):
- La licencia se revisa foto por foto. Solo CC0, dominio público, CC BY o CC BY-SA.
  Si la foto tiene varias licencias, se usa la más libre de las permitidas.
  Si no se puede leer la licencia o el autor, la foto no entra.
- No entran fotos de nidos, huevos, aves muertas, ejemplares de museo ni dibujos.
- No entran fotos de Commons marcadas para borrar o con revisión de licencia pendiente.
- Aves sensibles: no entran fotos que tengan coordenadas en su página.
- Las fotos se guardan sin metadatos (sin GPS): solo los píxeles, achicados a WebP.

La API de Commons responde 429 a esta red, así que se leen las páginas normales
del archivo, que traen la licencia en el formato legible por máquina de Commons
(clases licensetpl_*), el mismo que usa su API.
"""

from __future__ import annotations

import hashlib
import html
import io
import json
import re
import subprocess
import sys
import time
import urllib.parse
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from especies import licencia_sonido_valida  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
FUENTES = RAIZ / "datos" / "fuentes" / "fotos"
PROCESADOS = RAIZ / "datos" / "procesados"
ESPECIES = PROCESADOS / "especies.json"
SALIDA = PROCESADOS / "fotos.json"
CARPETA_FOTOS = PROCESADOS / "fotos"
DESCARTADAS = RAIZ / "herramientas" / "fotos_descartadas_a_mano.json"  # revisión a ojo
ELEGIDAS = Path(__file__).resolve().parent / "fotos_elegidas_a_mano.json"
CACHE = RAIZ / ".cache" / "fotos"  # originales bajados; no van al repositorio

AGENTE = "avistar-datos/0.1 (app educativa de aves de Chile; github.com/lukas-paredes/avistar)"
COMMONS = "https://commons.wikimedia.org"
INAT_GBIF = "50c9509d-22c7-4a22-a47d-8c48425ef4a7"  # iNaturalist Research-grade Observations
LADO_MAXIMO = 1080  # píxeles del lado más largo (nítida en pantallas 3x)
CALIDAD = 80

# Palabras que sacan una foto (en nombre de archivo o categorías de Commons).
EXCLUIR = re.compile(
    r"\b(nests?|nesting|nido|nidos|eggs?|huevos?|dead|muert[oa]s?|carcass|roadkill|"
    r"specimens?|museum|museo|taxiderm\w*|skeleton|skull|esqueleto|mounted|stuffed|"
    r"drawings?|illustrations?|ilustraci\w*|paintings?|lithograph\w*|plate|"
    r"stamps?|sellos?|captive|cautiverio|zoo|aviar(y|ies)|map|maps|mapa|"
    r"eggshells?|chicks? in nest|with prey|con presa)\b|"
    # Ilustradores clásicos de aves: son dibujos, no fotos.
    r"(smit|gould|keulemans|audubon)\b",
    re.IGNORECASE,
)
CATEGORIAS_DUDOSAS = re.compile(
    r"(deletion|copyright violation|copyvio|review needed|unreviewed|"
    r"^unidentified (?:bird|aves)|no source|no permission|fair use|possibly unfree|"
    r"license (?:not|un)\w*|unknown author|author unknown)",
    re.IGNORECASE,
)


def hoy() -> str:
    return date.today().isoformat()


def leer_json(ruta: Path):
    return json.loads(ruta.read_text(encoding="utf-8"))


def guardar_json(ruta: Path, datos) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def curl(url: str, binario: bool = False, intentos: int = 5, datos: str | None = None,
         aceptar: str = "*/*") -> tuple[str, bytes]:
    """Devuelve (código HTTP, cuerpo). Reintenta 429 y errores de red."""
    for n in range(intentos):
        cmd = ["curl", "-s", "-L", "--http2", "-m", "90", "-A", AGENTE, "-H", f"Accept: {aceptar}",
               "-w", "\n%{http_code}"]
        if datos is not None:
            cmd += ["--data-urlencode", datos]
        r = subprocess.run(cmd + [url], capture_output=True)
        cuerpo, _, codigo = r.stdout.rpartition(b"\n")
        codigo = codigo.decode()
        if codigo in ("200", "404"):
            return codigo, cuerpo
        espera = 60 if codigo == "429" else 5 * (n + 1)
        print(f"  {url[:80]} respondió {codigo or r.returncode}; espero {espera} s", flush=True)
        time.sleep(espera)
    return "error", b""


def especies() -> list[dict]:
    return leer_json(ESPECIES)["especies"]


# ---------------------------------------------------------------- Wikidata

WIKIDATA_FOTOS = """
SELECT ?nombre ?item ?imagen WHERE {
  VALUES ?nombre { %s }
  ?item wdt:P225 ?nombre ; wdt:P105 wd:Q7432 ; wdt:P171* wd:Q5113 .
  OPTIONAL { ?item wdt:P18 ?imagen }
}
"""


def descargar_wikidata() -> None:
    nombres = sorted({e["nombre_cientifico"] for e in especies()})
    filas = []
    for i in range(0, len(nombres), 100):
        valores = " ".join(json.dumps(n) for n in nombres[i:i + 100])
        codigo, cuerpo = curl("https://query.wikidata.org/sparql",
                              datos="query=" + WIKIDATA_FOTOS % valores,
                              aceptar="application/sparql-results+json")
        if codigo != "200":
            raise RuntimeError("Wikidata no respondió")
        filas += json.loads(cuerpo)["results"]["bindings"]
    guardar_json(FUENTES / "wikidata_p18.json",
                 {"fecha": hoy(), "licencia": "CC0 1.0", "consulta": WIKIDATA_FOTOS, "filas": filas})
    print(f"Wikidata: {len(filas)} filas, {sum('imagen' in f for f in filas)} con foto")


def fotos_wikidata() -> dict[str, list[str]]:
    """nombre científico -> títulos 'File:...' de Commons."""
    por_nombre: dict[str, list[str]] = {}
    for f in leer_json(FUENTES / "wikidata_p18.json")["filas"]:
        if "imagen" not in f:
            continue
        titulo = "File:" + urllib.parse.unquote(f["imagen"]["value"].rsplit("/", 1)[-1])
        lista = por_nombre.setdefault(f["nombre"]["value"], [])
        if titulo not in lista:
            lista.append(titulo)
    return por_nombre


# ---------------------------------------------------------------- Commons

def texto_plano(trozo: str) -> str:
    trozo = re.sub(r"<(style|script)\b.*?</\1>", " ", trozo, flags=re.S | re.I)
    trozo = re.sub(r"<[^>]+>", " ", trozo)
    return re.sub(r"\s+", " ", html.unescape(trozo)).strip()


def normalizar_licencia(corta: str) -> str:
    c = re.sub(r"\s+", " ", corta).strip()
    if re.fullmatch(r"CC0( 1\.0)?|CC-zero", c, re.I):
        return "CC0 1.0"
    if re.match(r"public domain|PD\b", c, re.I):
        return "Dominio público"
    m = re.fullmatch(r"CC[ -]BY(-SA)? (\d\.\d)(?: [a-z]{2,})?", c, re.I)
    if m:
        return f"CC BY{'-SA' if m.group(1) else ''} {m.group(2)}"
    return c


def orden_licencia(lic: str) -> int:
    if lic.startswith(("CC0", "Dominio")):
        return 0
    if lic.startswith("CC BY-SA"):
        return 2
    return 1


def leer_pagina_commons(pagina: str) -> dict:
    """Saca licencia, autor, categorías y si tiene coordenadas, de la página HTML de un archivo."""
    pagina = pagina.replace("&#95;", "_")
    cortas = [texto_plano(c) for c in re.findall(r'licensetpl_short"[^>]*>(.*?)</span>', pagina, re.S)]
    atribucion = [texto_plano(c) for c in re.findall(r'licensetpl_attr"[^>]*>(.*?)</span>', pagina, re.S)]
    autor = None
    m = re.search(r'id="fileinfotpl_aut"[^>]*>.*?</td>\s*<td[^>]*>(.*?)</td>', pagina, re.S)
    if m:
        autor = texto_plano(m.group(1))
    m = re.search(r'"wgCategories":(\[.*?\])', pagina)
    categorias = json.loads(m.group(1)) if m else []
    coordenadas = bool(re.search(r'"wgCoordinates"|class="geo"|Camera location|Object location', pagina))
    m = re.search(r'"wgPageName":"(File:[^"]+)"', pagina)
    return {
        "titulo": m.group(1) if m else None,
        "licencias": cortas,
        "atribucion": [a for a in atribucion if a],
        "autor": autor,
        "categorias": categorias,
        "coordenadas": coordenadas,
    }


def limpiar_atribucion(texto: str) -> str:
    """A veces el texto de atribución sigue con el aviso de la licencia: se corta ahí."""
    texto = re.split(r"\s+You are free\b|\s+This file is licensed", texto)[0]
    texto = re.sub(r"^(©|\(c\)|I,)\s*", "", texto, flags=re.I)
    texto = re.sub(r"\s*\(\s*(talk|https?://[^)]*)\s*\)", "", texto)
    return texto.strip()


def descargar_commons() -> None:
    """Lee la página de cada foto de Wikidata. Reanudable."""
    ruta = FUENTES / "commons_paginas.json"
    hechas = leer_json(ruta) if ruta.exists() else {"fecha": hoy(), "paginas": {}}
    titulos = [t for lista in fotos_wikidata().values() for t in lista]
    faltan = [t for t in titulos if t not in hechas["paginas"]]
    print(f"Commons: {len(titulos)} fotos, faltan {len(faltan)}")
    for n, titulo in enumerate(faltan, 1):
        url = f"{COMMONS}/wiki/{urllib.parse.quote(titulo.replace(' ', '_'))}"
        codigo, cuerpo = curl(url)
        info = leer_pagina_commons(cuerpo.decode("utf-8", "replace")) if codigo == "200" else {}
        info["codigo"] = codigo
        hechas["paginas"][titulo] = info
        if n % 25 == 0:
            guardar_json(ruta, hechas)
            print(f"  {n}/{len(faltan)}", flush=True)
        time.sleep(0.3)
    guardar_json(ruta, hechas)


def url_original(nombre: str) -> str:
    """URL del archivo en upload.wikimedia.org (el original; las miniaturas vienen de thumb.wikimedia.org)."""
    h = hashlib.md5(nombre.encode("utf-8")).hexdigest()
    return f"https://upload.wikimedia.org/wikipedia/commons/{h[0]}/{h[:2]}/{urllib.parse.quote(nombre)}"


def url_miniatura(nombre: str, ancho: int = 960) -> str:
    h = hashlib.md5(nombre.encode("utf-8")).hexdigest()
    q = urllib.parse.quote(nombre)
    extra = ".jpg" if nombre.lower().endswith((".tif", ".tiff")) else ""
    prefijo = "lossy-page1-" if extra else ""
    return f"https://thumb.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/{prefijo}{ancho}px-{q}{extra}"


def revisar_commons(titulo: str, info: dict, sensible: bool, excluir: re.Pattern = EXCLUIR) -> tuple[dict | None, str]:
    """Devuelve (foto, motivo). foto es None si no pasa las reglas."""
    if info.get("codigo") != "200":
        return None, "página no disponible"
    if not titulo.lower().endswith((".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff")):
        return None, "no es una foto"
    textos = [titulo] + info["categorias"]
    if any(excluir.search(t.replace("_", " ")) for t in textos):
        return None, "nido, huevo, ejemplar muerto, dibujo, cautiverio u otro"
    if any(CATEGORIAS_DUDOSAS.search(c) for c in info["categorias"]):
        return None, "licencia o identificación en duda en Commons"
    if sensible and info["coordenadas"]:
        return None, "ave sensible y la foto tiene coordenadas"
    licencias = sorted({normalizar_licencia(c) for c in info["licencias"]}, key=orden_licencia)
    validas = [lic for lic in licencias if licencia_sonido_valida(lic.replace("Dominio público", "Public domain"))]
    if not validas:
        return None, f"licencia no permitida o ilegible: {licencias}"
    atribucion = [limpiar_atribucion(a) for a in info["atribucion"]]
    autor = next((a for a in atribucion if a), None) or limpiar_atribucion(info["autor"] or "")
    if (not autor or len(autor) > 200
            or re.match(r"(no machine-readable|unknown|desconocido|anonymous|an[oó]nimo)", autor, re.I)):
        return None, "sin autor claro"
    nombre = titulo.split(":", 1)[1].replace(" ", "_")
    return {
        "fuente": "Wikimedia Commons",
        "original": url_miniatura(nombre),
        "pagina": f"{COMMONS}/wiki/File:{urllib.parse.quote(nombre)}",
        "autor": autor,
        "licencia": validas[0],
    }, "ok"


# ---------------------------------------------------------------- GBIF / iNaturalist

LICENCIAS_GBIF = {
    "http://creativecommons.org/publicdomain/zero/1.0/": "CC0 1.0",
    "http://creativecommons.org/licenses/by/4.0/": "CC BY 4.0",
}


def licencia_url(url: str | None) -> str | None:
    """Licencia de una foto según su URL. None si no es CC0, CC BY o CC BY-SA."""
    if not url:
        return None
    u = url.lower().replace("https://", "http://").rstrip("/") + "/"
    if "/publicdomain/zero/" in u:
        return "CC0 1.0"
    if "/publicdomain/mark/" in u:
        return "Dominio público"
    m = re.search(r"/licenses/(by|by-sa)/(\d\.\d)/", u)
    if m:
        return f"CC {m.group(1).upper()} {m.group(2)}"
    return None


def claves_gbif() -> dict[str, list[int]]:
    """id de especie -> claves GBIF (puede haber dos si se unieron)."""
    from especies import id_especie
    por_id: dict[str, list[int]] = {}
    for clave, e in leer_json(RAIZ / "datos" / "fuentes" / "gbif" / "especies.json")["especies"].items():
        nombre = e.get("canonicalName") or e.get("species")
        if nombre:
            por_id.setdefault(id_especie(nombre), []).append(int(clave))
    return por_id


def descargar_gbif() -> None:
    """Respaldo para aves sin foto válida en Commons: fotos de iNaturalist vía GBIF.
    Se consulta para todas las aves (GBIF es rápido). Primero observaciones en
    Chile; si no hay, de cualquier país."""
    ruta = FUENTES / "gbif_inaturalist.json"
    hechas = leer_json(ruta) if ruta.exists() else {"fecha": hoy(), "conjunto": INAT_GBIF, "especies": {}}
    claves = claves_gbif()
    faltan = [e for e in especies() if e["id"] not in hechas["especies"]]
    print(f"GBIF: faltan {len(faltan)} aves")
    for n, e in enumerate(faltan, 1):
        candidatos = []
        for pais in ("CL", None):
            for clave in claves.get(e["id"], []):
                params = {"taxonKey": clave, "datasetKey": INAT_GBIF, "mediaType": "StillImage",
                          "limit": 60, "license": ["CC0_1_0", "CC_BY_4_0"]}
                if pais:
                    params["country"] = pais
                url = "https://api.gbif.org/v1/occurrence/search?" + urllib.parse.urlencode(params, doseq=True)
                codigo, cuerpo = curl(url, aceptar="application/json")
                if codigo != "200":
                    continue
                for o in json.loads(cuerpo).get("results", []):
                    for m in o.get("media", []):
                        if m.get("type") != "StillImage":
                            continue
                        candidatos.append({
                            "ocurrencia": o.get("key"),
                            "pais": o.get("countryCode"),
                            "pagina_observacion": o.get("references"),
                            "identifier": m.get("identifier"),
                            "references": m.get("references"),
                            "license": m.get("license"),
                            "rightsHolder": m.get("rightsHolder"),
                            "creator": m.get("creator"),
                            "lifeStage": o.get("lifeStage"),
                            "sex": o.get("sex"),
                        })
            if any(licencia_url(c["license"]) for c in candidatos):
                break
        hechas["especies"][e["id"]] = candidatos
        if n % 10 == 0:
            guardar_json(ruta, hechas)
            print(f"  {n}/{len(faltan)}", flush=True)
    guardar_json(ruta, hechas)


def elegir_gbif(e: dict, candidatos: list[dict], todas: bool = False):
    """La primera foto permitida (o todas, en orden, si todas=True)."""
    buenas = []
    vistas = set()
    for c in candidatos:
        lic = licencia_url(c.get("license"))
        autor = (c.get("rightsHolder") or c.get("creator") or "").strip()
        ident = c.get("identifier") or ""
        if not lic or not autor or "inaturalist-open-data" not in ident:
            continue
        if (c.get("lifeStage") or "").lower() in ("egg", "huevo"):
            continue
        if ident in vistas:
            continue
        vistas.add(ident)
        buenas.append({
            "fuente": "iNaturalist (vía GBIF)",
            "original": re.sub(r"/(original|medium|small|square|thumb)\.", "/large.", ident),
            "pagina": c.get("references") or c.get("pagina_observacion"),
            "autor": autor,
            "licencia": lic,
        })
    if todas:
        return buenas
    if buenas:
        return buenas[0], "ok"
    return None, "sin foto CC0, CC BY o CC BY-SA en iNaturalist"


# ---------------------------------------------------------------- Elegir y armar

_COMMONS_CACHE: dict | None = None


def elegir_commons(e: dict) -> tuple[dict | None, str]:
    global _COMMONS_CACHE
    if _COMMONS_CACHE is None:
        ruta = FUENTES / "commons_paginas.json"
        _COMMONS_CACHE = {
            "wd": fotos_wikidata(),
            "paginas": leer_json(ruta)["paginas"] if ruta.exists() else {},
        }
    motivo = "sin foto en Wikidata"
    for titulo in _COMMONS_CACHE["wd"].get(e["nombre_cientifico"], []):
        info = _COMMONS_CACHE["paginas"].get(titulo)
        if not info:
            continue
        foto, motivo = revisar_commons(titulo, info, e["sensible"])
        if foto:
            return foto, "ok"
    return None, motivo


def bajar_con_cache(url: str) -> bytes | None:
    """Baja una foto una sola vez y la guarda en .cache/. Si el servidor dice
    que vamos muy rápido (429) no se insiste: se pasa a la siguiente foto."""
    cache = CACHE / (hashlib.sha1(url.encode()).hexdigest() + ".bin")
    if cache.exists():
        return cache.read_bytes()
    r = subprocess.run(["curl", "-s", "--http2", "-m", "120", "-A", AGENTE, "-w", "\n%{http_code}", url],
                       capture_output=True)
    cuerpo, _, codigo = r.stdout.rpartition(b"\n")
    time.sleep(1)
    if codigo.decode() != "200" or len(cuerpo) < 2000:
        return None
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_bytes(cuerpo)
    return cuerpo


def url_de_licencia(lic: str) -> str | None:
    if lic.startswith("CC0"):
        return "https://creativecommons.org/publicdomain/zero/1.0/"
    m = re.fullmatch(r"CC (BY(?:-SA)?) (\d\.\d)", lic)
    if m:
        return f"https://creativecommons.org/licenses/{m.group(1).lower()}/{m.group(2)}/"
    return None  # dominio público: no hay licencia que enlazar


def achicar(contenido: bytes, destino: Path, recorte: list[float] | None = None) -> None:
    """`recorte`: [izquierda, arriba, derecha, abajo] en fracciones, para que el ave se vea grande."""
    from PIL import Image, ImageOps
    with Image.open(io.BytesIO(contenido)) as img:
        img = ImageOps.exif_transpose(img).convert("RGB")
        if recorte:
            w, h = img.size
            img = img.crop((round(recorte[0] * w), round(recorte[1] * h), round(recorte[2] * w), round(recorte[3] * h)))
        img.thumbnail((LADO_MAXIMO, LADO_MAXIMO), Image.LANCZOS)
        destino.parent.mkdir(parents=True, exist_ok=True)
        # Sin exif ni otros metadatos: solo la imagen.
        img.save(destino, "WEBP", quality=CALIDAD, method=6)


def armar(solo: set[str] | None = None) -> None:
    # fotos_descartadas_a_mano.json: {id: [páginas descartadas], "_sin_foto": [ids sin ninguna foto buena]}
    excluidas = leer_json(DESCARTADAS) if DESCARTADAS.exists() else {}
    elegidas = {k: v for k, v in leer_json(ELEGIDAS).items() if not k.startswith("_")} if ELEGIDAS.exists() else {}
    ruta_inat = FUENTES / "gbif_inaturalist.json"
    inat = leer_json(ruta_inat)["especies"] if ruta_inat.exists() else {}
    previas = leer_json(SALIDA)["fotos"] if SALIDA.exists() else {}
    fotos, sin_foto = {}, {}
    for e in especies():
        id_ = e["id"]
        if solo and id_ not in solo and id_ in previas:
            fotos[id_] = previas[id_]
            continue
        if id_ in excluidas.get("_sin_foto", []):
            sin_foto[id_] = "revisada a ojo: ninguna foto disponible sirve (lejos, colonia de nidos o no se ve el ave)"
            continue
        malas = set(excluidas.get(id_, []))
        elegida = elegidas.get(id_)  # fotos_elegidas_a_mano.json manda sobre lo automático
        candidatos, motivos = [elegida] if elegida else [], []
        foto, motivo = elegir_commons(e)
        if foto and foto["pagina"] not in malas:
            candidatos.append(foto)
        else:
            motivos.append(f"Commons: {motivo if not foto else 'revisada a mano y descartada'}")
        de_inat = [c for c in inat.get(id_, [])
                   if (c.get("references") or c.get("pagina_observacion")) not in malas]
        fotos_inat = elegir_gbif(e, de_inat, todas=True)
        candidatos += fotos_inat[:5]
        if not fotos_inat:
            motivos.append("iNaturalist: sin foto CC0, CC BY o CC BY-SA")
        foto = cuerpo = None
        for c in candidatos:
            cuerpo = bajar_con_cache(c["original"])
            if cuerpo:
                foto = c
                break
            motivos.append(f"{c['fuente']}: no se pudo bajar {c['pagina']}")
        if not foto:
            sin_foto[id_] = "; ".join(motivos)
            continue
        destino = CARPETA_FOTOS / f"{id_}.webp"
        try:
            achicar(cuerpo, destino, foto.get("recorte"))
        except Exception as err:  # archivo dañado o formato raro
            sin_foto[id_] = f"no se pudo abrir la foto: {err}"
            continue
        fotos[id_] = {
            "archivo": f"fotos/{id_}.webp",
            "pagina": foto["pagina"],
            "autor": foto["autor"],
            "licencia": foto["licencia"],
            "licencia_url": url_de_licencia(foto["licencia"]),
            "fuente": foto["fuente"],
            "fecha": hoy(),
            "cambios": f"{'recortada, ' if foto.get('recorte') else ''}achicada a {LADO_MAXIMO} px y convertida a WebP, sin metadatos",
        }
    # Borrar fotos viejas que ya no se usan.
    for f in CARPETA_FOTOS.glob("*.webp"):
        if f.stem not in fotos:
            f.unlink()
    guardar_json(SALIDA, {
        "version_formato": 1,
        "descripcion": "Una foto por ave (clave = id de especies.json). Licencia revisada foto por foto.",
        "fotos": dict(sorted(fotos.items())),
        "sin_foto": dict(sorted(sin_foto.items())),
    })
    total = len(especies())
    print(f"Fotos: {len(fotos)} de {total} aves; sin foto: {len(sin_foto)}")


def main(argv: list[str]) -> int:
    pasos = {"wikidata": descargar_wikidata, "commons": descargar_commons,
             "gbif": descargar_gbif, "armar": armar}
    if not argv or argv[0] not in (*pasos, "todo"):
        print(__doc__)
        return 1
    for nombre in (pasos if argv[0] == "todo" else [argv[0]]):
        pasos[nombre]()
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))

#!/usr/bin/env python3
"""Arma la web de Avistar en web/publicar/ con los mismos datos que usa la app.

Uso:
    python3 herramientas/armar_web.py                     # sitio completo
    python3 herramientas/armar_web.py --vista vista.html  # todo en un archivo, para revisar en el celular

Necesita Pillow (requirements-dev.txt) para recortar las fotos. Ver web/LEEME.md.
"""

from __future__ import annotations

import argparse
import base64
import html
import io
import json
import mimetypes
import re
import shutil
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
WEB = RAIZ / "web"
PROCESADOS = RAIZ / "datos" / "procesados"
SALIDA = WEB / "publicar"
# Dirección de la web, cuenta de Instagram y correo: los mismos que usa la app. Ver docs/DOMINIO.md.
CONTACTO = json.loads((RAIZ / "app/src/datos/contacto.json").read_text(encoding="utf-8"))
SITIO = CONTACTO["sitio"]

MESES = ("enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre").split()
AMENAZADAS = {"VU", "EN", "CR", "EW", "EX"}
ORDEN_REGIONES = [
    "Arica y Parinacota", "Tarapacá", "Antofagasta", "Atacama", "Coquimbo", "Valparaíso", "Metropolitana",
    "O'Higgins", "Maule", "Ñuble", "Biobío", "La Araucanía", "Los Ríos", "Los Lagos", "Aysén", "Magallanes",
]
REGIONES = set(ORDEN_REGIONES)
OCULTAS = {"misfotos", "revisar"}
# Versión de los términos que acepta quien publica en La Pajarera. Cambiarla cuando cambie lo que se autoriza.
TERMINOS = "2026-12-23"
MENU = [("index.html#album", "Álbum"), ("fotografos.html", "Fotógrafos"), ("aliados.html", "Aliados"), ("sumate.html", "Súmate")]


def leer(ruta: Path):
    return json.loads(ruta.read_text(encoding="utf-8"))


def es_delicada(ave: dict) -> bool:
    """Sensible o amenazada en Chile o el mundo: su lugar solo se muestra a nivel de región."""
    categorias = {(c or {}).get("categoria") for c in ave["conservacion"].values()}
    return bool(ave["sensible"] or categorias & AMENAZADAS)


def revisar_fotografos(lista: list[dict], especies: dict[str, dict]) -> list[str]:
    """Problemas que impiden publicar el muro. Lista vacía = todo bien."""
    errores = []
    for n, f in enumerate(lista, 1):
        quien = f.get("nombre") or f"entrada {n}"
        for campo in ("nombre", "instagram", "foto", "especie", "donde", "permiso"):
            if not f.get(campo):
                errores.append(f"{quien}: falta «{campo}»")
        if f.get("instagram") and not re.fullmatch(r"[A-Za-z0-9._]{1,30}", f["instagram"]):
            errores.append(f"{quien}: la cuenta de Instagram va sin @ ni enlace")
        if f.get("permiso") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", f["permiso"]):
            errores.append(f"{quien}: «permiso» es la fecha en que autorizó, AAAA-MM-DD")
        if f.get("foto") and not re.fullmatch(r"fotos/[\w.-]+", f["foto"]):
            errores.append(f"{quien}: la foto debe estar en web/fotos/")
        if f.get("donde") and re.search(r"-?\d+[.,]\d{2,}", f["donde"]):
            errores.append(f"{quien}: «donde» no puede llevar coordenadas")
        ave = especies.get(f.get("especie", ""))
        if f.get("especie") and not ave:
            errores.append(f"{quien}: no existe la especie {f['especie']}")
        elif ave and es_delicada(ave) and f.get("donde") not in REGIONES:
            errores.append(f"{quien}: {ave['nombre_comun']} es delicada, «donde» solo puede ser una región")
    return errores


# Grupo de cada aliado → palabra de su sello.
GRUPOS_ALIADOS = {"guia": "GUÍA", "alojamiento": "ALIADO", "restaurante": "ALIADO",
                  "emprendimiento": "ALIADO"}


def revisar_aliados(lista: list[dict]) -> list[str]:
    errores = []
    for n, a in enumerate(lista, 1):
        quien = a.get("nombre") or f"entrada {n}"
        for campo in ("nombre", "grupo", "linea", "foto", "enlace", "permiso"):
            if not a.get(campo):
                errores.append(f"{quien}: falta «{campo}»")
        if a.get("grupo") and a["grupo"] not in GRUPOS_ALIADOS:
            errores.append(f"{quien}: «grupo» es {", ".join(GRUPOS_ALIADOS)}")
        if len(a.get("linea", "")) > 100:
            errores.append(f"{quien}: «linea» va en 100 letras o menos")
        if a.get("enlace") and not re.fullmatch(r"https://[^\s\"<>]+", a["enlace"]):
            errores.append(f"{quien}: el enlace debe partir con https://")
        if a.get("foto") and not re.fullmatch(r"aliados/[\w.-]+", a["foto"]):
            errores.append(f"{quien}: la foto debe estar en web/aliados/")
        if a.get("permiso") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a["permiso"]):
            errores.append(f"{quien}: «permiso» es la fecha en que aceptó, AAAA-MM-DD")
    return errores


def armar_aliados(lista: list[dict], grupo: str, destino: Path) -> str:
    e, tarjetas = html.escape, []
    for n, a in enumerate(x for x in lista if x["grupo"] == grupo):
        acredita = f'<br>{e(a["acredita"])}' if a.get("acredita") else ""
        nombre = f"img/{Path(a['foto']).with_suffix('.webp')}"
        achicar(WEB / a["foto"], destino / nombre, 640)
        tarjetas.append(f'<a class="foto" href="{e(a["enlace"])}">{sello(f"{grupo}{n}", GRUPOS_ALIADOS[grupo])}<figure><img src="{e(nombre)}" alt="" loading="lazy">'
                        f'<figcaption><b>{e(a["nombre"])}</b>{e(a["linea"])}{acredita}</figcaption></figure></a>')
    return "".join(tarjetas)


def armar_red(lista: list[dict], destino: Path) -> str:
    """Los grupos que ya tienen gente. Mientras no haya nadie, una sola invitación en vez de cajones vacíos."""
    grupos = [("Guías de naturaleza", ["guia"]), ("Dónde dormir y comer", ["alojamiento", "restaurante"]),
              ("Ilustradores y emprendimientos", ["emprendimiento"])]
    partes = []
    for titulo, claves in grupos:
        if tarjetas := "".join(armar_aliados(lista, g, destino) for g in claves):
            partes.append(f'<h3 class="grupo">{titulo}</h3><div class="red">{tarjetas}</div>')
    partes.append('<a class="invita" href="sumate.html#conversemos"><b>Este espacio puede ser tuyo</b>'
                  'Guías, hoteles, cabañas, restaurantes, ilustradores y emprendimientos.</a>')
    return "".join(partes)


def aves_del_mes(presencia: list[dict], lugares: list[str], mes: int, orden: list[str], tope: int = 6) -> dict:
    """Aves «muy probables» de cada lugar. Parte con las dos primeras de `orden` y sigue con las que
    se repiten en menos lugares, para que cada parque muestre lo suyo."""
    seguras = {l: set() for l in lugares}
    for r in presencia:
        if r["lugar"] in seguras and r["porMes"][mes] == "muy_probable":
            seguras[r["lugar"]].add(r["especie"])
    en_cuantos = {i: sum(i in s for s in seguras.values()) for i in orden}
    elegidas = {}
    for lugar, s in seguras.items():
        hay = [i for i in orden if i in s]
        elegidas[lugar] = (hay[:2] + sorted(hay[2:], key=lambda i: en_cuantos[i]))[:tope]
    return elegidas


def donde_verla() -> dict:
    """Los tres mejores lugares de cada ave en cada mes, para la fichita de las fotos: {ave: {cientifico,
    meses: [[1 si es muy probable, [lugares]] o null]}}. Las aves delicadas van sin lugares."""
    from armar_pajarera import lugares

    # El sur primero, porque es por donde parte Avistar.
    piloto = ("La Araucanía", "Los Ríos", "Los Lagos")
    muestra = {i: (n, r not in piloto) for i, n, r in lugares()}
    registros: dict[str, list] = {}
    for r in leer(PROCESADOS / "presencia.json"):
        if r["lugar"] in muestra:
            registros.setdefault(r["especie"], []).append((muestra[r["lugar"]], r["porMes"]))
    nombres: dict[str, int] = {}
    aves = {}
    crudas = leer(PROCESADOS / "especies.json")
    for a in crudas["especies"] if isinstance(crudas, dict) else crudas:
        aves[a["id"]] = ave = {"cientifico": a["nombre_cientifico"]}
        if es_delicada(a):
            continue
        ave["meses"] = []
        suyos = registros.get(a["id"], [])
        for mes in range(12):
            for nivel in ("muy_probable", "a_veces"):
                hay = sorted((lejos, -pm.count("muy_probable"), n) for (n, lejos), pm in suyos if pm[mes] == nivel)[:3]
                if hay:
                    break
            ave["meses"].append([int(nivel == "muy_probable"), [nombres.setdefault(n, len(nombres)) for *_, n in hay]]
                                if hay else None)
    return {"lugares": list(nombres), "aves": aves}


def credito(foto: dict) -> str:
    autor = re.sub(r"^Flickr user ", "", foto["autor"])
    autor = re.split(r" from | Alternative| \. ", autor)[0].strip()
    e = html.escape
    return (f'<a href="{e(foto["pagina"])}">{e(autor)}</a>, '
            f'<a href="{e(foto["licencia_url"] or foto["pagina"])}">{e(foto["licencia"])}</a>')


def achicar(origen: Path, destino: Path, lado: int, centro=None) -> None:
    """Guarda una copia WebP sin metadatos. Con `centro`, recorta en cuadrado."""
    from PIL import Image, ImageOps

    im = ImageOps.exif_transpose(Image.open(origen)).convert("RGB")
    if centro:
        im = ImageOps.fit(im, (lado, lado), centering=tuple(centro))
    else:
        im.thumbnail((lado, lado * 2))
    destino.parent.mkdir(parents=True, exist_ok=True)
    limpia = Image.new("RGB", im.size)
    limpia.paste(im)
    limpia.save(destino, "WEBP", quality=80)


def sello(n: str, palabra: str = "FOTÓGRAFO") -> str:
    dientes = "".join(f'<circle cx="60" cy="4" r="5" transform="rotate({g} 60 60)"/>' for g in range(0, 360, 12))
    return (f'<svg class="sello" viewBox="0 0 120 120" role="img" aria-label="Sello {palabra.capitalize()} Avistar">'
            f'<g fill="#C6E06A"><circle cx="60" cy="60" r="56"/>{dientes}</g>'
            f'<circle cx="60" cy="60" r="53" fill="none" stroke="#1E2B57" stroke-width="2" stroke-dasharray="5 4"/>'
            f'<defs><path id="{n}a" d="M22 60a38 38 0 0 1 76 0"/><path id="{n}b" d="M17 60a43 43 0 0 0 86 0"/></defs>'
            f'<g fill="#1E2B57" font-family="Dosis,sans-serif" font-weight="800" font-size="14" text-anchor="middle">'
            f'<text><textPath href="#{n}a" startOffset="50%">{palabra}</textPath></text>'
            f'<text letter-spacing="1"><textPath href="#{n}b" startOffset="50%">AVISTAR</textPath></text></g>'
            f'<image href="img/chucao.webp" x="37" y="37" width="46" height="44"/></svg>')


def armar_muro(fotografos, conf, especies, fotos, destino: Path) -> tuple[str, str]:
    e = html.escape
    tarjetas = []
    for n, f in enumerate(fotografos):
        nombre = f"img/muro/{Path(f['foto']).stem}.webp"
        achicar(WEB / f["foto"], destino / nombre, 760)
        ave = especies[f["especie"]]["nombre_comun"]
        tarjetas.append(
            f'<figure class="foto">{sello(f"m{n}")}<img src="{e(nombre)}" alt="{e(ave)}" loading="lazy"><figcaption>'
            f'<b>{e(ave)}</b><a href="https://www.instagram.com/{e(f["instagram"])}/">{e(f["nombre"])}, '
            f'@{e(f["instagram"])}</a><br>{e(f["donde"])}</figcaption></figure>')
    vacia = '<a class="foto vacia" href="#postula">{}Este espacio puede ser tuyo</a>'
    if len(fotografos) >= 9:
        return "".join(tarjetas), "Quienes comparten sus fotos con Avistar."
    libres = []
    for i in conf["muro_libre"]:
        achicar(PROCESADOS / fotos[i]["archivo"], destino / f"img/muro/{i}.webp", 760)
        ave = e(especies[i]["nombre_comun"])
        libres.append(f'<figure class="foto"><img src="img/muro/{i}.webp" alt="{ave}" loading="lazy">'
                      f'<figcaption><b>{ave}</b>{credito(fotos[i])}</figcaption></figure>')
    libres.insert(1, vacia.format(sello("v1")))
    libres.insert(6, vacia.format(sello("v2")))
    intro = ("Estamos partiendo. Las fotos sin sello son de personas que las publicaron con licencia libre; "
             "no son parte de Avistar. Las del sello serán de quienes se sumen.")
    return "".join(tarjetas + libres), intro


def tira_muro(fotografos, conf, especies, fotos) -> str:
    """Cuatro fotos del muro para la portada. Usa los archivos que ya dejó `armar_muro`."""
    e = html.escape
    suyas = [(Path(f["foto"]).stem, f["especie"], f'{e(f["nombre"])}, @{e(f["instagram"])}') for f in fotografos]
    libres = [(i, i, credito(fotos[i])) for i in conf["muro_libre"]] if len(suyas) < 4 else []
    return "".join(f'<figure class="foto"><img src="img/muro/{e(a)}.webp" alt="{e(especies[i]["nombre_comun"])}" loading="lazy">'
                   f'<figcaption><b>{e(especies[i]["nombre_comun"])}</b>{autor}</figcaption></figure>'
                   for a, i, autor in (suyas + libres)[:4])


def leer_servidor() -> dict | None:
    """Dirección y llave pública de La Pajarera, o None si todavía no hay servidor. La llave va en la página,
    así que solo puede ser la que Supabase llama «publishable»."""
    s = leer(WEB / "datos" / "pajarera.json")
    if not s["url"]:
        return None
    if not re.fullmatch(r"https://[a-z0-9]+\.supabase\.co", s["url"]):
        raise SystemExit("pajarera.json: la dirección debe ser https://….supabase.co")
    if not re.fullmatch(r"sb_publishable_[\w-]+", s["clave"]):
        raise SystemExit("pajarera.json: la llave debe partir con sb_publishable_. Nunca pongas aquí la secreta.")
    return s


def elegir(texto: str, hay_pajarera: bool) -> str:
    """Deja {{#pajarera}}…{{/pajarera}} solo si hay servidor, y {{^pajarera}}…{{/pajarera}} solo si no."""
    return re.sub(r"\{\{([#^])pajarera\}\}(.*?)\{\{/pajarera\}\}",
                  lambda m: m[2] if (m[1] == "#") == hay_pajarera else "", texto, flags=re.S)


def pagina(nombre: str, cuerpo: str) -> tuple[str, str, str]:
    """Saca título y descripción de los comentarios de la página."""
    titulo = re.search(r"<!-- titulo: (.*?) -->", cuerpo)[1]
    desc = re.search(r"<!-- descripcion: (.*?) -->", cuerpo)[1]
    return titulo, desc, re.sub(r"<!-- .*? -->\n?", "", cuerpo)


def cabecera(actual: str) -> str:
    enlaces = "".join(f'<a href="{p}"{" aria-current=page" if p == f"{actual}.html" else ""}>{t}</a>' for p, t in MENU)
    return (f'<header class="cab"><a class="marca" href="index.html"><img src="img/logo.webp" alt=""><span>Avistar</span></a>'
            f'<nav aria-label="Páginas">{enlaces}</nav></header>')


def enlace_correo() -> str:
    correo = html.escape(CONTACTO["correo"])
    return f'<a href="mailto:{correo}">{correo}</a>' if correo else ""


def contacto() -> str:
    """Dónde escribirnos, para privacidad y términos: el correo si ya hay uno, y siempre Instagram."""
    cuenta = CONTACTO["instagram"]
    insta = f'<a href="https://www.instagram.com/{cuenta}/">@{cuenta} en Instagram</a>'
    return f"{enlace_correo()} o a {insta}" if CONTACTO["correo"] else insta


def con_cuenta(texto: str) -> str:
    return texto.replace("{{cuenta}}", CONTACTO["instagram"])


PIE = f"""<footer><div><a href="https://www.instagram.com/{CONTACTO["instagram"]}/">@{CONTACTO["instagram"]}</a>{enlace_correo()}<a href="fotografos.html">Fotógrafos</a><a href="aliados.html">Aliados</a><a href="sumate.html">Súmate</a><a href="privacidad.html">Privacidad</a><a href="terminos.html">Términos</a><a href="creditos.html">Créditos</a></div>
<p>Avistar. Hecho en el sur de Chile.</p></footer>"""


def contenidos(destino: Path, con_pajarera: bool) -> dict[str, tuple[str, str, str]]:
    """Copia los recursos a `destino` y devuelve (título, descripción, cuerpo) de cada página."""
    conf = leer(WEB / "datos" / "web.json")
    crudas = leer(PROCESADOS / "especies.json")
    especies = {x["id"]: x for x in (crudas["especies"] if isinstance(crudas, dict) else crudas)}
    fotos = leer(PROCESADOS / "fotos.json")["fotos"]
    presencia = leer(PROCESADOS / "presencia.json")
    fotografos = leer(WEB / "datos" / "fotografos.json")
    if errores := revisar_fotografos(fotografos, especies):
        raise SystemExit("El muro tiene problemas:\n- " + "\n- ".join(errores))
    aliados = leer(WEB / "datos" / "aliados.json")
    if errores := revisar_aliados(aliados):
        raise SystemExit("Los aliados tienen problemas:\n- " + "\n- ".join(errores))
    if malas := [i for i in conf["aves"] + conf["muro_libre"] if es_delicada(especies[i])]:
        raise SystemExit(f"Aves delicadas en web.json: {malas}")

    for carpeta in ("img", "fuentes", "canto"):
        shutil.copytree(WEB / carpeta, destino / carpeta, dirs_exist_ok=True)
    por_mes = [aves_del_mes(presencia, [i for i, _ in conf["parques"]], m, conf["aves"]) for m in range(12)]
    fichas = {x["lugar"]: x for x in leer(PROCESADOS / "lugares_fichas.json")}
    parques = []
    for i, n in conf["parques"]:
        parques.append({"id": i, "nombre": n, "meses": [m[i] for m in por_mes]})
        if foto := fichas.get(i, {}).get("foto"):
            achicar(PROCESADOS / foto["archivo"], destino / f"img/parques/{i}.webp", 760)
            parques[-1]["foto"] = f"img/parques/{i}.webp"
    usadas = sorted({a for p in parques for m in p["meses"] for a in m})
    for i in usadas:
        achicar(PROCESADOS / fotos[i]["archivo"], destino / f"img/aves/{i}.webp", 400,
                conf["encuadre"].get(i, [0.5, 0.4]))
    datos = {"parques": parques,
             "aves": {i: {"nombre": especies[i]["nombre_comun"], "foto": f"img/aves/{i}.webp"} for i in usadas}}
    muro, intro = armar_muro(fotografos, conf, especies, fotos, destino)
    en_creditos = sorted(set(usadas) | set(conf["muro_libre"]), key=lambda i: especies[i]["nombre_comun"])
    # En las capturas de la app también salen estas fotos.
    en_creditos += [i for i in ("scelorchilus-rubecula", "tachuris-rubrigastra", "campephilus-magellanicus",
                                "zonotrichia-capensis", "troglodytes-musculus", "cathartes-aura") if i not in en_creditos]
    ficha = fichas["parque-nacional-alerce-andino"]
    valores = {
        "opciones_parques": "".join(f'<option value="{p["id"]}">{html.escape(p["nombre"])}</option>' for p in parques),
        "tira_muro": tira_muro(fotografos, conf, especies, fotos),
        "meses": "".join(f'<option value="{k}">{m}</option>' for k, m in enumerate(MESES)),
        "datos": json.dumps(datos, ensure_ascii=False).replace("<", "\\u003c"),
        "sello_grande": sello("g").replace('class="sello"', 'class="sello" style="width:min(270px,70%)"'),
        "muro": muro,
        "intro_muro": intro,
        "n_lugares": str(sum(x["mostrar"] for x in leer(PROCESADOS / "lugares_seleccion.json")["lugares"])),
        "n_aves": str(len(leer(PROCESADOS / "zona_piloto.json")["especies"])),
        "creditos_fotos": "".join(f'<li>{html.escape(especies[i]["nombre_comun"])}: {credito(fotos[i])}</li>'
                                  for i in en_creditos)
        + "".join(f'<li>{html.escape(n)}: {credito(fichas[i]["foto"])}</li>' for i, n in conf["parques"]
                  if fichas.get(i, {}).get("foto")),
        "aliados": armar_red(aliados, destino),
        "intro_aliados": ("Gente que ayuda a que más personas miren aves. Aparecer aquí es gratis." if aliados else
                          "Estamos partiendo. Los primeros que se sumen aparecen gratis, como aliados fundadores."),
        "regiones": "".join(f"<option>{html.escape(r)}</option>" for r in ORDEN_REGIONES),
        "credito_parque": credito(ficha["foto"]),
        "cuenta": CONTACTO["instagram"],
        "contacto": contacto(),
    }
    paginas = {}
    for ruta in sorted((WEB / "paginas").glob("*.html")):
        crudo = ruta.read_text(encoding="utf-8")
        if "<!-- solo: pajarera" in crudo and not con_pajarera:
            continue
        cuerpo = re.sub(r"\{\{(\w+)\}\}", lambda m: valores[m[1]], elegir(crudo, con_pajarera))
        paginas[ruta.stem] = pagina(ruta.stem, cuerpo)
    return paginas


def armar(destino: Path = SALIDA) -> Path:
    if destino.exists():
        shutil.rmtree(destino)
    destino.mkdir(parents=True)
    servidor = leer_servidor()
    guiones = '<script src="web.js"></script>'
    nube = f" {servidor['url']}" if servidor else ""
    conecta = f"'self'{nube}" if servidor else "'none'"  # 'self' es por donde.json
    # Lista cerrada de lo que la página puede cargar: aunque alguien lograra colar código, el navegador no lo corre.
    csp = (f"default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; media-src 'self'; "
           f"img-src 'self' data: blob:{nube}; connect-src {conecta}; base-uri 'none'; form-action 'none'")
    if servidor:
        conf = json.dumps({**servidor, "terminos": TERMINOS})
        (destino / "conf.js").write_text(f"window.PAJARERA={conf};\n", encoding="utf-8")
        guiones += '<script src="conf.js"></script><script src="pajarera.js"></script>'
        shutil.copy(WEB / "pajarera.js", destino / "pajarera.js")
        (destino / "donde.json").write_text(json.dumps(donde_verla(), ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    for nombre, (titulo, desc, cuerpo) in contenidos(destino, bool(servidor)).items():
        url = SITIO + ("" if nombre == "index" else f"{nombre}.html")
        t, d = html.escape(titulo), html.escape(desc)
        (destino / f"{nombre}.html").write_text(f"""<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="{csp}"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{t}</title><meta name="description" content="{d}"><link rel="canonical" href="{url}">
<meta property="og:title" content="{t}"><meta property="og:description" content="{d}"><meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta property="og:image" content="{SITIO}img/icono.png">
<meta name="theme-color" content="#1E2B57"><link rel="icon" href="img/icono.png"><link rel="stylesheet" href="estilo.css">{'<meta name="robots" content="noindex">' if nombre in OCULTAS else ''}</head><body>
{cabecera(nombre)}<main>{cuerpo}</main>{PIE}{guiones}</body></html>
""", encoding="utf-8")
    for f in ("estilo.css", "web.js"):
        shutil.copy(WEB / f, destino / f)
    for guion in destino.glob("*.js"):
        guion.write_text(con_cuenta(guion.read_text(encoding="utf-8")), encoding="utf-8")
    (destino / ".nojekyll").touch()
    return destino


def datos_demo(base: Path) -> str:
    """Fotos libres del muro, para mostrar La Pajarera en la vista previa sin servidor ni personas inventadas."""
    fotos = leer(PROCESADOS / "fotos.json")["fotos"]
    from armar_pajarera import aves, lugares

    nombres = {i: n for i, n, _ in aves()}
    muestra = [{"id": i, "ave": nombres[i], "foto": f"img/muro/{i}.webp", "autor": fotos[i]["autor"],
                "licencia": fotos[i]["licencia"], "medidas": medidas(base / f"img/muro/{i}.webp")}
               for i in leer(WEB / "datos" / "web.json")["muro_libre"]]
    return json.dumps({"fotos": muestra, "aves": [{"id": i, "nombre": n, "delicada": d} for i, n, d in aves()],
                       "lugares": [{"id": i, "nombre": n, "region": r} for i, n, r in lugares()],
                       "donde": donde_verla()},
                      ensure_ascii=False).replace("<", "\\u003c")


def medidas(ruta: Path) -> tuple[int, int]:
    from PIL import Image

    with Image.open(ruta) as im:
        return im.size


def armar_vista(archivo: Path) -> None:
    """Todas las páginas en un solo archivo, con las imágenes adentro. Solo para revisar. La Pajarera
    funciona de mentira: lo que se suba queda en la memoria de esa pestaña."""
    import tempfile

    with tempfile.TemporaryDirectory() as tmp:
        base = Path(tmp)
        paginas = contenidos(base, True)
        incrustar = lambda r: (f"data:{mimetypes.guess_type(r)[0] or 'font/woff2'};base64,"
                               + base64.b64encode((base / r).read_bytes()).decode())
        ruta = r"(?:img|fuentes|canto)/[\w./-]+\.(?:webp|png|svg|woff2|mp3)"
        cuerpo = cabecera("index") + "".join(
            f'<main data-pagina="{n}"{"" if n == "index" else " hidden"}>{c}</main>' for n, (_, _, c) in paginas.items()) + PIE
        cuerpo += f'<script type="application/json" id="demo">{datos_demo(base)}</script>'
        cuerpo = re.sub(r'href="(\w+)\.html(?:#(\w+))?"', lambda m: f'href="#{m[2] or m[1]}"', cuerpo)
        estilo = re.sub(ruta, lambda m: incrustar(m[0]), (WEB / "estilo.css").read_text(encoding="utf-8"))
        cambio = """<script>{const ver=()=>{const h=(location.hash.slice(1)||'index').replace(/^de-.*/,'galeria'),m=[...document.querySelectorAll('main')];
let d=m.find(x=>x.dataset.pagina===h),t=null;if(!d){t=document.getElementById(h);d=t&&t.closest('main')}if(!d)d=m[0];
m.forEach(x=>x.hidden=x!==d);document.querySelectorAll('.cab nav a').forEach(a=>a.toggleAttribute('aria-current',a.hash==='#'+d.dataset.pagina));
t?t.scrollIntoView():scrollTo(0,0)};addEventListener('hashchange',ver);ver()}</script>"""
        pajarera = "".join(f"<script>{con_cuenta((WEB / f).read_text(encoding='utf-8'))}</script>" for f in ("pajarera-demo.js", "pajarera.js"))
        pajarera = f'<script>window.PAJARERA={{demo:true,terminos:"{TERMINOS}"}}</script>{pajarera}'
        archivo.write_text(f"""<!DOCTYPE html>
<html lang="es-CL"><head><meta charset="utf-8"><title>Web de Avistar</title>
<meta name="claude:search" content="Vista previa de la web de Avistar, una app de aves del sur de Chile: portada, adivinar quién canta, aves por parque y mes, muro de fotógrafos, página para aliados, privacidad y términos. Estilo de papel recortado y cartel de madera.">
<meta name="viewport" content="width=device-width,initial-scale=1"><style>{estilo}</style></head><body>
{re.sub(ruta, lambda m: incrustar(m[0]), cuerpo)}<script>{con_cuenta((WEB / 'web.js').read_text(encoding='utf-8'))}</script>{cambio}{pajarera}</body></html>
""", encoding="utf-8")


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--vista", type=Path, help="un solo archivo para revisar en el celular")
    a = p.parse_args()
    if a.vista:
        armar_vista(a.vista)
        print(f"Vista lista: {a.vista}")
    else:
        print(f"Web lista en {armar().relative_to(RAIZ)}")

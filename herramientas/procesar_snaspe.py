#!/usr/bin/env python3
"""Convierte Snaspe.zip (BCN, Mapoteca) en un GeoJSON liviano para la app.

Uso:
    python3 herramientas/procesar_snaspe.py \
        [--entrada datos/fuentes/bcn_snaspe/Snaspe.zip] \
        [--salida datos/procesados/lugares.geojson] \
        [--tolerancia 0.001]

Lee el shapefile directo desde el zip (el original no se toca), pasa las
coordenadas a longitud/latitud WGS84, junta los polígonos de una misma área,
los simplifica y guarda por cada lugar: id, nombre, tipo (parque, reserva,
monumento), región, superficie y un punto central que cae dentro del área.

Solo usa la biblioteca estándar de Python 3.
"""

from __future__ import annotations

import argparse
import json
import math
import re
import struct
import sys
import unicodedata
import zipfile
from dataclasses import dataclass, field
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ENTRADA = RAIZ / "datos" / "fuentes" / "bcn_snaspe" / "Snaspe.zip"
SALIDA = RAIZ / "datos" / "procesados" / "lugares.geojson"

FUENTE = {
    "nombre": "Áreas Silvestres Protegidas del Estado (SNASPE), Mapoteca SIIT",
    "autor": "Biblioteca del Congreso Nacional de Chile",
    "enlace": "https://www.bcn.cl/siit/mapas_vectoriales/index_html",
    "condiciones": "Uso libre citando como fuente a la Biblioteca del Congreso Nacional de Chile",
}

TOLERANCIA = 0.001  # grados (~100 m): suficiente para ver un parque en el teléfono
MIN_ISLA_HA = 1.0  # islotes más chicos que esto se descartan (salvo el polígono principal)
DECIMALES = 5  # ~1 m

Punto = tuple[float, float]
Anillo = list[Punto]


# ---------------------------------------------------------------------------
# Lectura del shapefile (.shp + .dbf + .prj) sin dependencias
# ---------------------------------------------------------------------------

@dataclass
class Registro:
    atributos: dict[str, object]
    partes: list[Anillo] = field(default_factory=list)


def leer_shp(datos: bytes) -> list[list[Anillo]]:
    """Devuelve, por cada registro, la lista de anillos (partes) del polígono."""
    codigo, = struct.unpack(">i", datos[0:4])
    if codigo != 9994:
        raise ValueError("El archivo .shp no parece un shapefile")
    tipo, = struct.unpack("<i", datos[32:36])
    if tipo not in (5, 15, 25):
        raise ValueError(f"Se esperaban polígonos y el shapefile es de tipo {tipo}")
    salida: list[list[Anillo]] = []
    pos = 100
    while pos + 8 <= len(datos):
        _num, largo = struct.unpack(">ii", datos[pos:pos + 8])
        contenido = datos[pos + 8:pos + 8 + largo * 2]
        pos += 8 + largo * 2
        t, = struct.unpack("<i", contenido[0:4])
        if t == 0:  # forma vacía
            salida.append([])
            continue
        num_partes, num_puntos = struct.unpack("<ii", contenido[36:44])
        inicios = list(struct.unpack(f"<{num_partes}i", contenido[44:44 + 4 * num_partes]))
        base = 44 + 4 * num_partes
        coords = struct.unpack(f"<{2 * num_puntos}d", contenido[base:base + 16 * num_puntos])
        puntos = [(coords[2 * i], coords[2 * i + 1]) for i in range(num_puntos)]
        inicios.append(num_puntos)
        salida.append([puntos[inicios[i]:inicios[i + 1]] for i in range(num_partes)])
    return salida


def leer_dbf(datos: bytes, codificacion: str) -> list[dict[str, object]]:
    num_reg, largo_cab, largo_reg = struct.unpack("<IHH", datos[4:12])
    campos = []
    pos = 32
    while datos[pos] != 0x0D:
        nombre = datos[pos:pos + 11].split(b"\x00")[0].decode("ascii", "replace").strip()
        tipo = chr(datos[pos + 11])
        largo = datos[pos + 16]
        campos.append((nombre, tipo, largo))
        pos += 32
    filas = []
    for i in range(num_reg):
        ini = largo_cab + i * largo_reg
        reg = datos[ini:ini + largo_reg]
        if reg[:1] == b"*":  # registro borrado
            continue
        off = 1
        fila: dict[str, object] = {}
        for nombre, tipo, largo in campos:
            crudo = reg[off:off + largo]
            off += largo
            texto = crudo.decode(codificacion, "replace").strip()
            if tipo in "NF":
                try:
                    fila[nombre] = float(texto) if texto else None
                except ValueError:
                    fila[nombre] = None
            else:
                fila[nombre] = texto
        filas.append(fila)
    return filas


def adivinar_codificacion(cpg: str | None, dbf: bytes) -> str:
    if cpg:
        c = cpg.strip().lower()
        if "utf" in c:
            return "utf-8"
        if "1252" in c:
            return "cp1252"
        if "8859" in c or "latin" in c:
            return "latin-1"
    try:
        dbf.decode("utf-8")
        return "utf-8"
    except UnicodeDecodeError:
        return "cp1252"


def leer_zip(ruta: Path) -> tuple[list[Registro], str]:
    """Lee el primer shapefile de polígonos dentro del zip. Devuelve registros y el .prj."""
    with zipfile.ZipFile(ruta) as z:
        nombres = z.namelist()
        shps = [n for n in nombres if n.lower().endswith(".shp")]
        if not shps:
            raise ValueError(f"No hay .shp dentro de {ruta}")
        errores = []
        for shp in shps:
            base = shp[:-4]

            def buscar(ext: str) -> str | None:
                for n in nombres:
                    if n.lower() == (base + ext).lower():
                        return n
                return None

            dbf_n, prj_n, cpg_n = buscar(".dbf"), buscar(".prj"), buscar(".cpg")
            if not dbf_n or not prj_n:
                errores.append(f"{shp}: falta .dbf o .prj")
                continue
            try:
                geoms = leer_shp(z.read(shp))
            except ValueError as e:
                errores.append(f"{shp}: {e}")
                continue
            dbf = z.read(dbf_n)
            cpg = z.read(cpg_n).decode("ascii", "replace") if cpg_n else None
            atributos = leer_dbf(dbf, adivinar_codificacion(cpg, dbf))
            if len(atributos) != len(geoms):
                raise ValueError(f"{shp}: {len(geoms)} formas y {len(atributos)} filas en el .dbf")
            prj = z.read(prj_n).decode("latin-1")
            return [Registro(a, g) for a, g in zip(atributos, geoms)], prj
        raise ValueError("No se encontró un shapefile de polígonos usable: " + "; ".join(errores))


# ---------------------------------------------------------------------------
# Proyección: UTM / Transversa de Mercator → longitud, latitud
# ---------------------------------------------------------------------------

def _param(prj: str, nombre: str) -> float | None:
    m = re.search(rf'PARAMETER\["{nombre}",\s*([-\d.eE+]+)\]', prj, re.IGNORECASE)
    return float(m.group(1)) if m else None


RADIO_WEB_MERCATOR = 6378137.0


def web_mercator_inversa(x: float, y: float) -> tuple[float, float]:
    """Web Mercator (EPSG:3857) → longitud, latitud WGS84 en grados."""
    lon = math.degrees(x / RADIO_WEB_MERCATOR)
    lat = math.degrees(2 * math.atan(math.exp(y / RADIO_WEB_MERCATOR)) - math.pi / 2)
    return lon, lat


def crear_transformador(prj: str):
    """Devuelve una función (x, y) -> (lon, lat) en grados según el .prj."""
    p = prj.upper()
    if any(d in p for d in ("PSAD", "SAD_1969", "SAD69", "PROVISIONAL_S_AMERICAN", "SOUTH_AMERICAN_1969")):
        raise ValueError(
            "El .prj usa un datum antiguo (PSAD56/SAD69). Hay que agregar el cambio de datum "
            "antes de usarlo; sin eso los bordes quedan corridos cientos de metros."
        )
    if not p.strip().startswith("PROJCS"):
        if p.strip().startswith("GEOGCS"):
            return lambda x, y: (x, y)
        raise ValueError(f"No entiendo el .prj: {prj[:80]}")
    if "WEB_MERCATOR" in p or "MERCATOR_AUXILIARY_SPHERE" in p or "PSEUDO_MERCATOR" in p:
        # Web Mercator (EPSG:3857): esfera de radio 6378137 m. Así viene Snaspe.zip (2019).
        return web_mercator_inversa
    if "TRANSVERSE_MERCATOR" not in p:
        raise ValueError(f"Proyección no soportada: {prj[:120]}")
    m = re.search(r'SPHEROID\["[^"]*",\s*([-\d.eE+]+),\s*([-\d.eE+]+)', prj, re.IGNORECASE)
    if not m:
        raise ValueError("El .prj no trae el elipsoide")
    a, inv_f = float(m.group(1)), float(m.group(2))
    return transversa_mercator_inversa(
        a=a,
        inv_f=inv_f,
        lon0=_param(prj, "central_meridian") or 0.0,
        lat0=_param(prj, "latitude_of_origin") or 0.0,
        k0=_param(prj, "scale_factor") or 1.0,
        fe=_param(prj, "false_easting") or 0.0,
        fn=_param(prj, "false_northing") or 0.0,
    )


def _arco_meridiano(lat: float, a: float, e2: float) -> float:
    e4, e6 = e2 * e2, e2 * e2 * e2
    return a * (
        (1 - e2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * lat
        - (3 * e2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * math.sin(2 * lat)
        + (15 * e4 / 256 + 45 * e6 / 1024) * math.sin(4 * lat)
        - (35 * e6 / 3072) * math.sin(6 * lat)
    )


def transversa_mercator_inversa(a, inv_f, lon0, lat0, k0, fe, fn):
    """Fórmulas de Snyder (USGS PP 1395, págs. 60-64). Error < 1 mm dentro de una zona UTM."""
    f = 1 / inv_f
    e2 = 2 * f - f * f
    ep2 = e2 / (1 - e2)
    e1 = (1 - math.sqrt(1 - e2)) / (1 + math.sqrt(1 - e2))
    m0 = _arco_meridiano(math.radians(lat0), a, e2)
    lam0 = math.radians(lon0)

    def inversa(x: float, y: float) -> Punto:
        m = m0 + (y - fn) / k0
        mu = m / (a * (1 - e2 / 4 - 3 * e2 ** 2 / 64 - 5 * e2 ** 3 / 256))
        phi1 = (
            mu
            + (3 * e1 / 2 - 27 * e1 ** 3 / 32) * math.sin(2 * mu)
            + (21 * e1 ** 2 / 16 - 55 * e1 ** 4 / 32) * math.sin(4 * mu)
            + (151 * e1 ** 3 / 96) * math.sin(6 * mu)
            + (1097 * e1 ** 4 / 512) * math.sin(8 * mu)
        )
        s, c, t = math.sin(phi1), math.cos(phi1), math.tan(phi1)
        c1 = ep2 * c * c
        t1 = t * t
        n1 = a / math.sqrt(1 - e2 * s * s)
        r1 = a * (1 - e2) / (1 - e2 * s * s) ** 1.5
        d = (x - fe) / (n1 * k0)
        lat = phi1 - (n1 * t / r1) * (
            d * d / 2
            - (5 + 3 * t1 + 10 * c1 - 4 * c1 * c1 - 9 * ep2) * d ** 4 / 24
            + (61 + 90 * t1 + 298 * c1 + 45 * t1 * t1 - 252 * ep2 - 3 * c1 * c1) * d ** 6 / 720
        )
        lon = lam0 + (
            d
            - (1 + 2 * t1 + c1) * d ** 3 / 6
            + (5 - 2 * c1 + 28 * t1 - 3 * c1 * c1 + 8 * ep2 + 24 * t1 * t1) * d ** 5 / 120
        ) / c
        return math.degrees(lon), math.degrees(lat)

    return inversa


# ---------------------------------------------------------------------------
# Geometría
# ---------------------------------------------------------------------------

def area_con_signo(anillo: Anillo) -> float:
    s = 0.0
    for (x1, y1), (x2, y2) in zip(anillo, anillo[1:] + anillo[:1]):
        s += x1 * y2 - x2 * y1
    return s / 2


def area_ha(anillo: Anillo) -> float:
    """Área aproximada en hectáreas de un anillo en lon/lat."""
    if len(anillo) < 3:
        return 0.0
    r = 6371008.8
    # Lambert cilíndrica de igual área (esfera de radio medio): error < 0,5 %
    pts = [(math.radians(lon) * r, math.sin(math.radians(lat)) * r) for lon, lat in anillo]
    return abs(area_con_signo(pts)) / 10000


def punto_en_anillo(p: Punto, anillo: Anillo) -> bool:
    x, y = p
    dentro = False
    n = len(anillo)
    j = n - 1
    for i in range(n):
        xi, yi = anillo[i]
        xj, yj = anillo[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            dentro = not dentro
        j = i
    return dentro


def punto_en_poligono(p: Punto, poligono: list[Anillo]) -> bool:
    return punto_en_anillo(p, poligono[0]) and not any(punto_en_anillo(p, h) for h in poligono[1:])


def cerrar(anillo: Anillo) -> Anillo:
    if anillo and anillo[0] != anillo[-1]:
        return anillo + [anillo[0]]
    return anillo


def armar_poligonos(anillos: list[Anillo]) -> list[list[Anillo]]:
    """Agrupa anillos de shapefile: exteriores (horario) y agujeros (antihorario)."""
    exteriores: list[list[Anillo]] = []
    agujeros: list[Anillo] = []
    for a in anillos:
        a = cerrar(a)
        if len(a) < 4:
            continue
        (exteriores.append([a]) if area_con_signo(a) < 0 else agujeros.append(a))
    if not exteriores and agujeros:  # orientación invertida en la fuente
        exteriores, agujeros = [[a] for a in agujeros], []
    for h in agujeros:
        for pol in sorted(exteriores, key=lambda q: abs(area_con_signo(q[0]))):
            if punto_en_anillo(h[0], pol[0]) or punto_en_anillo(h[len(h) // 2], pol[0]):
                pol.append(h)
                break
        else:
            exteriores.append([h[::-1]])  # agujero huérfano: se trata como exterior
    return exteriores


def douglas_peucker(puntos: Anillo, tol: float) -> Anillo:
    if len(puntos) < 3:
        return puntos[:]
    conservar = [False] * len(puntos)
    conservar[0] = conservar[-1] = True
    pila = [(0, len(puntos) - 1)]
    tol2 = tol * tol
    while pila:
        i, j = pila.pop()
        (x1, y1), (x2, y2) = puntos[i], puntos[j]
        dx, dy = x2 - x1, y2 - y1
        largo2 = dx * dx + dy * dy
        peor, idx = -1.0, -1
        for k in range(i + 1, j):
            px, py = puntos[k]
            if largo2 == 0:
                d2 = (px - x1) ** 2 + (py - y1) ** 2
            else:
                t = max(0.0, min(1.0, ((px - x1) * dx + (py - y1) * dy) / largo2))
                d2 = (px - x1 - t * dx) ** 2 + (py - y1 - t * dy) ** 2
            if d2 > peor:
                peor, idx = d2, k
        if peor > tol2:
            conservar[idx] = True
            pila.append((i, idx))
            pila.append((idx, j))
    return [p for p, c in zip(puntos, conservar) if c]


def simplificar_anillo(anillo: Anillo, tol: float) -> Anillo:
    # Se parte el anillo en dos mitades para que DP no colapse el cierre.
    anillo = cerrar(anillo)
    mitad = len(anillo) // 2
    a = douglas_peucker(anillo[: mitad + 1], tol)
    b = douglas_peucker(anillo[mitad:], tol)
    return a[:-1] + b


def redondear(anillo: Anillo) -> Anillo:
    salida: Anillo = []
    for x, y in anillo:
        p = (round(x, DECIMALES), round(y, DECIMALES))
        if not salida or salida[-1] != p:
            salida.append(p)
    return cerrar(salida)


def _cruzan(p1: Punto, p2: Punto, p3: Punto, p4: Punto) -> bool:
    def orient(a, b, c):
        v = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
        return (v > 0) - (v < 0)

    def sobre(a, b, c):
        return min(a[0], b[0]) <= c[0] <= max(a[0], b[0]) and min(a[1], b[1]) <= c[1] <= max(a[1], b[1])

    o1, o2, o3, o4 = orient(p1, p2, p3), orient(p1, p2, p4), orient(p3, p4, p1), orient(p3, p4, p2)
    if o1 != o2 and o3 != o4:
        return True
    return (
        (o1 == 0 and sobre(p1, p2, p3))
        or (o2 == 0 and sobre(p1, p2, p4))
        or (o3 == 0 and sobre(p3, p4, p1))
        or (o4 == 0 and sobre(p3, p4, p2))
    )


def anillo_se_cruza(anillo: Anillo) -> bool:
    """True si el anillo (cerrado) se corta a sí mismo. Usa una grilla para ir rápido."""
    segs = list(zip(anillo[:-1], anillo[1:]))
    n = len(segs)
    if n < 3:
        return True
    xs = [p[0] for p in anillo]
    ys = [p[1] for p in anillo]
    ancho = max(max(xs) - min(xs), max(ys) - min(ys)) or 1.0
    celda = ancho / max(1, int(math.sqrt(n)))
    x0, y0 = min(xs), min(ys)
    grilla: dict[tuple[int, int], list[int]] = {}
    for i, (a, b) in enumerate(segs):
        for cx in range(int((min(a[0], b[0]) - x0) / celda), int((max(a[0], b[0]) - x0) / celda) + 1):
            for cy in range(int((min(a[1], b[1]) - y0) / celda), int((max(a[1], b[1]) - y0) / celda) + 1):
                grilla.setdefault((cx, cy), []).append(i)
    revisados = set()
    for indices in grilla.values():
        for ii in range(len(indices)):
            for jj in range(ii + 1, len(indices)):
                i, j = indices[ii], indices[jj]
                if (i, j) in revisados:
                    continue
                revisados.add((i, j))
                if j == i + 1 or (i == 0 and j == n - 1):  # vecinos comparten un punto
                    continue
                if _cruzan(*segs[i], *segs[j]):
                    return True
    return False


def anillo_valido(anillo: Anillo) -> bool:
    return (
        len(anillo) >= 4
        and anillo[0] == anillo[-1]
        and all(math.isfinite(c) for p in anillo for c in p)
        and area_con_signo(anillo) != 0
        and not anillo_se_cruza(anillo)
    )


def simplificar_valido(anillo: Anillo, tol: float) -> Anillo | None:
    """Simplifica y, si queda inválido, prueba con menos tolerancia. None si no se puede."""
    for t in (tol, tol / 4, tol / 16, 0.0):
        s = redondear(simplificar_anillo(anillo, t) if t else anillo)
        if anillo_valido(s):
            return s
    return None


def punto_representativo(poligono: list[Anillo]) -> Punto:
    """Centroide si cae dentro; si no, el medio del tramo más ancho en esa latitud."""
    ext = poligono[0]
    a = area_con_signo(ext)
    if a:
        cx = cy = 0.0
        for (x1, y1), (x2, y2) in zip(ext[:-1], ext[1:]):
            c = x1 * y2 - x2 * y1
            cx += (x1 + x2) * c
            cy += (y1 + y2) * c
        centro = (cx / (6 * a), cy / (6 * a))
        if punto_en_poligono(centro, poligono):
            return centro
        y = centro[1]
    else:
        y = sum(p[1] for p in ext) / len(ext)
    ys = sorted({p[1] for p in ext})
    candidatos = [y] + [(ys[i] + ys[i + 1]) / 2 for i in range(0, len(ys) - 1, max(1, len(ys) // 20))]
    mejor, ancho = ext[0], -1.0
    for yy in candidatos:
        cortes = []
        for anillo in poligono:
            for (x1, y1), (x2, y2) in zip(anillo[:-1], anillo[1:]):
                if (y1 > yy) != (y2 > yy):
                    cortes.append(x1 + (yy - y1) * (x2 - x1) / (y2 - y1))
        cortes.sort()
        for i in range(0, len(cortes) - 1, 2):
            if cortes[i + 1] - cortes[i] > ancho:
                ancho = cortes[i + 1] - cortes[i]
                mejor = ((cortes[i] + cortes[i + 1]) / 2, yy)
    return mejor


# ---------------------------------------------------------------------------
# Atributos
# ---------------------------------------------------------------------------

def _norm(texto: str) -> str:
    t = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "", t.lower())


CANDIDATOS = {
    "nombre": ["nombre", "nombreasp", "nomsnaspe", "nomasp", "unidad", "nom", "name"],
    "categoria": ["categoria", "tipo", "cat", "categ", "clase", "tipoasp"],
    "region": ["region", "nomreg", "nombrereg", "regiones", "reg"],
    "superficie": ["hectareas", "superficie", "superf", "supha", "areaha", "sup", "hect", "has", "ha"],
}


def elegir_campos(nombres: list[str]) -> dict[str, str | None]:
    normales = {_norm(n): n for n in nombres}
    elegidos: dict[str, str | None] = {}
    for clave, opciones in CANDIDATOS.items():
        elegidos[clave] = None
        for op in opciones:  # coincidencia exacta primero
            if op in normales:
                elegidos[clave] = normales[op]
                break
        if elegidos[clave] is None:
            for op in opciones:
                hit = next((orig for n, orig in normales.items() if n.startswith(op)), None)
                if hit:
                    elegidos[clave] = hit
                    break
    return elegidos


def tipo_de(categoria: str, nombre: str) -> str:
    t = _norm(categoria + " " + nombre)
    if "parque" in t:
        return "parque"
    if "reserva" in t:
        return "reserva"
    if "monumento" in t:
        return "monumento"
    return "otro"


MINUSCULAS = {"de", "del", "la", "las", "los", "el", "y", "e", "en", "a", "al"}
SIGLAS = {"pn", "rn", "mn", "ii", "iii", "iv", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiv", "xv", "xvi"}


def nombre_bonito(nombre: str) -> str:
    """Si viene TODO EN MAYÚSCULAS, lo pasa a 'Parque Nacional Torres del Paine'."""
    nombre = re.sub(r"\s+", " ", nombre).strip()
    if nombre != nombre.upper():
        return nombre
    palabras = nombre.lower().split(" ")
    salida = []
    for i, p in enumerate(palabras):
        if p in SIGLAS:
            salida.append(p.upper())
        elif i > 0 and p in MINUSCULAS and palabras[i - 1] not in {"nacional", "natural"}:
            # "Torres del Paine", pero "Parque Nacional La Campana"
            salida.append(p)
        else:
            salida.append("-".join(s[:1].upper() + s[1:] for s in p.split("-")))
    return " ".join(salida)


def slug(texto: str) -> str:
    t = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", t).strip("-")


PREFIJOS = {
    "parque": "Parque Nacional",
    "reserva": "Reserva Nacional",
    "monumento": "Monumento Natural",
}


# La capa 2019 de la BCN abrevia: "P.N.Lauca", "R.N. El Yali", "M.N.La Portada".
ABREVIATURAS = re.compile(r"^\s*(?:P|R|M)\.\s*N\.\s*", re.IGNORECASE)

# Misma región escrita de distintas formas en la fuente → nombre oficial.
REGIONES = {
    "region de la araucania": "Región de La Araucanía",
    "region del bio-bio": "Región del Biobío",
    "region del biobio": "Región del Biobío",
    "region de aysen del gral.ibanez del campo": "Región de Aysén del General Carlos Ibáñez del Campo",
    "region de aysen del gral. ibanez del campo": "Región de Aysén del General Carlos Ibáñez del Campo",
}


def region_oficial(region: str) -> str:
    """Unifica la escritura de cada región (sin cambiar cuál región es)."""
    partes = [r.strip() for r in region.split(",") if r.strip()]
    oficiales = {_norm(k): v for k, v in REGIONES.items()}
    return ", ".join(oficiales.get(_norm(r), r) for r in partes)


def nombre_completo(nombre: str, tipo: str) -> str:
    """Agrega 'Parque Nacional' etc. si el nombre de la fuente no lo trae."""
    nombre = ABREVIATURAS.sub("", nombre).strip()
    prefijo = PREFIJOS.get(tipo)
    if prefijo and tipo not in _norm(nombre):
        return f"{prefijo} {nombre}"
    return nombre


# ---------------------------------------------------------------------------
# Proceso principal
# ---------------------------------------------------------------------------

def procesar(entrada: Path, tolerancia: float = TOLERANCIA) -> tuple[dict, list[str]]:
    registros, prj = leer_zip(entrada)
    transformar = crear_transformador(prj)
    avisos: list[str] = []

    campos = elegir_campos(list(registros[0].atributos) if registros else [])
    if not campos["nombre"]:
        raise ValueError(f"No encontré el campo de nombre. Campos: {list(registros[0].atributos)}")
    for clave in ("categoria", "region", "superficie"):
        if not campos[clave]:
            avisos.append(f"La fuente no trae campo de {clave}; queda vacío.")

    grupos: dict[str, dict] = {}
    for r in registros:
        at = r.atributos
        nombre_fuente = str(at.get(campos["nombre"]) or "").strip()
        if not nombre_fuente:
            avisos.append(f"Registro sin nombre descartado: {at}")
            continue
        categoria = str(at.get(campos["categoria"]) or "") if campos["categoria"] else ""
        tipo = tipo_de(categoria, nombre_fuente)
        nombre = nombre_completo(nombre_bonito(nombre_fuente), tipo)
        clave = slug(nombre)
        g = grupos.setdefault(
            clave,
            {"nombre": nombre, "tipo": tipo, "categoria": categoria, "regiones": [], "sup": 0.0,
             "sup_ok": True, "anillos": [], "fuente": nombre_fuente},
        )
        region = str(at.get(campos["region"]) or "").strip() if campos["region"] else ""
        region = region_oficial(nombre_bonito(region))
        if region and region not in g["regiones"]:
            g["regiones"].append(region)
        sup = at.get(campos["superficie"]) if campos["superficie"] else None
        if isinstance(sup, float):
            g["sup"] += sup
        else:
            g["sup_ok"] = False
        g["anillos"].extend([[transformar(x, y) for x, y in parte] for parte in r.partes])

    features = []
    for clave, g in sorted(grupos.items()):
        poligonos = armar_poligonos(g["anillos"])
        if not poligonos:
            avisos.append(f"{g['nombre']}: sin polígono, descartado.")
            continue
        poligonos.sort(key=lambda p: -area_ha(p[0]))
        sup_calc = sum(area_ha(p[0]) - sum(area_ha(h) for h in p[1:]) for p in poligonos)
        salida = []
        for i, pol in enumerate(poligonos):
            if i > 0 and area_ha(pol[0]) < MIN_ISLA_HA:
                continue
            ext = simplificar_valido(pol[0], tolerancia)
            if ext is None:
                avisos.append(f"{g['nombre']}: un anillo inválido en la fuente, descartado.")
                continue
            hoyos = []
            for h in pol[1:]:
                if area_ha(h) < MIN_ISLA_HA:
                    continue
                hs = simplificar_valido(h, tolerancia)
                if hs and punto_en_anillo(hs[0], ext):
                    hoyos.append(hs[::-1] if area_con_signo(hs) > 0 else hs)
            # GeoJSON (RFC 7946): exterior antihorario, agujeros horarios
            ext = ext if area_con_signo(ext) > 0 else ext[::-1]
            salida.append([ext] + hoyos)
        if not salida:
            avisos.append(f"{g['nombre']}: todos los anillos inválidos, descartado.")
            continue
        cx, cy = punto_representativo(salida[0])
        features.append({
            "type": "Feature",
            "id": clave,
            "properties": {
                "id": clave,
                "nombre": g["nombre"],
                "tipo": g["tipo"],
                "categoria_fuente": g["categoria"] or None,
                "nombre_fuente": g["fuente"],
                "region": ", ".join(g["regiones"]) or None,
                "superficie_ha": round(g["sup"], 1) if g["sup_ok"] and g["sup"] else None,
                "superficie_calculada_ha": round(sup_calc, 1),
                "centro": [round(cx, DECIMALES), round(cy, DECIMALES)],
            },
            "geometry": (
                {"type": "Polygon", "coordinates": [[list(p) for p in a] for a in salida[0]]}
                if len(salida) == 1
                else {"type": "MultiPolygon",
                      "coordinates": [[[list(p) for p in a] for a in pol] for pol in salida]}
            ),
        })
        if not g["regiones"]:
            avisos.append(f"{g['nombre']}: sin región en la fuente.")

    coleccion = {"type": "FeatureCollection", "fuente": FUENTE, "features": features}
    return coleccion, avisos


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--entrada", type=Path, default=ENTRADA)
    ap.add_argument("--salida", type=Path, default=SALIDA)
    ap.add_argument("--tolerancia", type=float, default=TOLERANCIA)
    args = ap.parse_args(argv)
    if not args.entrada.exists():
        print(f"No existe {args.entrada}. Descárgalo primero (ver docs/LUGARES.md).")
        return 1
    coleccion, avisos = procesar(args.entrada, args.tolerancia)
    args.salida.parent.mkdir(parents=True, exist_ok=True)
    texto = json.dumps(coleccion, ensure_ascii=False, separators=(",", ":"))
    args.salida.write_text(texto + "\n", encoding="utf-8")
    tipos: dict[str, int] = {}
    for f in coleccion["features"]:
        tipos[f["properties"]["tipo"]] = tipos.get(f["properties"]["tipo"], 0) + 1
    print(f"{len(coleccion['features'])} lugares → {args.salida} ({len(texto) / 1e6:.2f} MB)")
    print("Por tipo: " + ", ".join(f"{k}: {v}" for k, v in sorted(tipos.items())))
    for a in avisos:
        print(f"  aviso: {a}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""El chucao de Avistar como sistema de formas, y el bosque de papel recortado.

Una sola fuente para todo:
- escribe app/src/componentes/chucao/formas.json (lo leen la app y el lienzo),
- escribe app/assets/fuente-svg/*.svg (ícono, splash, logo), que luego pasa a PNG
  app/scripts/dibujar-iconos.js.

El chucao es la propuesta "Mascota" aprobada por Lucas el 16 dic 2026 (lienzo "Logo de Avistar"),
dibujada a mano en SVG. Se separa en piezas para poder re-colorearlo y moverle la cola.

Uso:  python3 herramientas/formas_chucao.py
"""
from __future__ import annotations

import json
import math
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA_JSON = RAIZ / "app/src/componentes/chucao/formas.json"
SALIDA_SVG = RAIZ / "app/assets/fuente-svg"

# ---------------------------------------------------------------- chucao (caja de 100 x 100)
CUERPO = "M37 62 C39 46 49 31 62 27 C71 24 78 28 80.5 34 L81 41 C87 49 87 65 79 75 C71 84 53 85 45 79 C38 74 35 69 37 62 Z"
CHUCAO = {
    "cuerpo": CUERPO,
    # Plumas de la cola: se dibujan desde la base (0,0) hacia arriba y se giran en su punto de unión.
    "colaAtras": {"d": "M0 0 C-2.8 -9 -8 -24 -7.2 -33 C-6.8 -39 -3.2 -41.5 0 -41.5 C3.2 -41.5 6.8 -39 7.2 -33 C8 -24 2.8 -9 0 0 Z", "x": 44, "y": 58},
    "colaFrente": {"d": "M0 0 C-3.3 -9 -9.5 -30 -8.55 -39 C-8.1 -45 -3.8 -47.5 0 -47.5 C3.8 -47.5 8.1 -45 8.55 -39 C9.5 -30 3.3 -9 0 0 Z", "x": 45, "y": 59},
    "flancos": "M33 63 C46 70 64 73 92 68 L92 100 L30 100 Z",
    "mejilla": {"cx": 69, "cy": 41, "rx": 10, "ry": 7.5},
    "pecho": "M86 40 C76 42 66 50 66 62 C69 71 80 74 92 70 L92 38 Z",
    "zigzag": [
        "M42 72 l5 -2.5 l5 2.5 l5 -2.5 l5 2.5 l5 -2.5 l5 2.5",
        "M42 77.5 l5 -2.5 l5 2.5 l5 -2.5 l5 2.5 l5 -2.5 l5 2.5",
    ],
    "ceja": "M80.5 33.5 C76 28.5 68 27.5 61 30.5",
    "pico": "M79.5 33 C83 33.5 86.5 35 89 37 C86.5 39 83 40.5 79.8 41 Z",
    "ojo": {"cx": 70, "cy": 38, "r": 6.6, "pupila": {"cx": 71.6, "cy": 38.3, "r": 4.3}, "brillo": {"cx": 73, "cy": 36.6, "r": 1.4}},
    "ojoCerrado": "M64.2 38.2 Q70 43 75.8 38.2",
    # Poses: giro de cada pluma de la cola (grados) y ojo.
    "poses": {
        "parado": {"colaAtras": -30, "colaFrente": -14, "ojo": "abierto"},
        "alerta": {"colaAtras": -20, "colaFrente": -2, "ojo": "abierto"},
        "celebra": {"colaAtras": -44, "colaFrente": 4, "ojo": "abierto"},
        "durmiendo": {"colaAtras": -62, "colaFrente": -48, "ojo": "cerrado"},
    },
    # Trajes: el chucao de verdad (natural) y vestido con cada plumaje de la app.
    "trajes": {
        "natural": {"colaAtras": "#5E4C36", "cuerpo": "#7D6A4C", "flancos": "#9AA3B0", "mejilla": "#A9B1BD", "pecho": "#DD6B2E",
                     "zigzag": "#FFFFFF", "ceja": "#DD6B2E", "pico": "#6D727C", "ojo": "#FFFFFF", "pupila": "#1B1B1F"},
        "siete": {"colaAtras": "#1E2B57", "cuerpo": "#6E7A22", "flancos": "#9AA3B0", "mejilla": "#A9B1BD", "pecho": "#D2452D",
                   "zigzag": "#FFFFFF", "ceja": "#F2D044", "pico": "#1E2B57", "ojo": "#FFFFFF", "pupila": "#1B1B1F"},
        "carpintero": {"colaAtras": "#17171A", "cuerpo": "#3A3A40", "flancos": "#9AA3B0", "mejilla": "#A9B1BD", "pecho": "#C8202F",
                        "zigzag": "#FFFFFF", "ceja": "#E85A4F", "pico": "#6E6E76", "ojo": "#FFFFFF", "pupila": "#1B1B1F"},
        "noche": {"colaAtras": "#5E5D5A", "cuerpo": "#8E8C88", "flancos": "#C9C6BF", "mejilla": "#E0DDD6", "pecho": "#B9524A",
                   "zigzag": "#F4F1EA", "ceja": "#F2B4A0", "pico": "#5E5D5A", "ojo": "#F4F1EA", "pupila": "#111214"},
    },
}
CHUCAO["trajes"]["chucao"] = dict(CHUCAO["trajes"]["natural"])


# ---------------------------------------------------------------- bosque de papel recortado (390 x 844, vertical)
def _n(v: float) -> str:
    return f"{v:.1f}".rstrip("0").rstrip(".")


def lente(x0, y0, x1, y1, ancho):
    """Hoja o copa en forma de lente entre dos puntos."""
    mx, my = (x0 + x1) / 2, (y0 + y1) / 2
    dx, dy = x1 - x0, y1 - y0
    L = math.hypot(dx, dy) or 1
    px, py = -dy / L * ancho, dx / L * ancho
    return (f"M{_n(x0)} {_n(y0)} Q{_n(mx + px)} {_n(my + py)} {_n(x1)} {_n(y1)} "
            f"Q{_n(mx - px)} {_n(my - py)} {_n(x0)} {_n(y0)} Z")


def coigue(x, base, alto, ancho, lado=1):
    """Coigüe: tronco fino y copa en pisos horizontales (así se ve el coigüe de lejos)."""
    tw = max(3.0, ancho * 0.08)
    tope = base - alto * 0.86
    tronco = f"M{_n(x - tw / 2)} {_n(base)} L{_n(x - tw * 0.3)} {_n(tope)} L{_n(x + tw * 0.3)} {_n(tope)} L{_n(x + tw / 2)} {_n(base)} Z"
    pisos = []
    n = 4 if alto < 200 else 5
    for i in range(n):
        y = base - alto * (0.40 + i * (0.5 / n))
        w = ancho * (1 - 0.17 * i)
        off = lado * (1 if i % 2 else -1) * ancho * 0.07
        t = alto * 0.075
        cx = x + off
        pisos.append(f"M{_n(cx - w / 2)} {_n(y)} C{_n(cx - w / 4)} {_n(y - t)} {_n(cx + w / 4)} {_n(y - t)} {_n(cx + w / 2)} {_n(y)} "
                     f"C{_n(cx + w / 4)} {_n(y + t * 0.45)} {_n(cx - w / 4)} {_n(y + t * 0.45)} {_n(cx - w / 2)} {_n(y)} Z")
    return tronco, " ".join(pisos)


def helecho(bx, by, largo, abre=1.0):
    hojas = []
    for a in (-118, -104, -90, -76, -62):
        r = math.radians(a + (a + 90) * (abre - 1))
        l = largo * (1 - abs(a + 90) / 110)
        hojas.append(lente(bx, by, bx + math.cos(r) * l, by + math.sin(r) * l, l * 0.13))
    return " ".join(hojas)


def nalca(cx, cy, r):
    """Hoja de nalca: redonda y con lóbulos."""
    pts = []
    for i in range(14):
        a = math.pi * 2 * i / 14
        rr = r * (1 if i % 2 == 0 else 0.84)
        pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * 0.78))
    d = f"M{_n((pts[0][0] + pts[1][0]) / 2)} {_n((pts[0][1] + pts[1][1]) / 2)}"
    for i in range(1, 15):
        p, q = pts[i % 14], pts[(i + 1) % 14]
        d += f" Q{_n(p[0])} {_n(p[1])} {_n((p[0] + q[0]) / 2)} {_n((p[1] + q[1]) / 2)}"
    nervios = " ".join(f"M{_n(cx)} {_n(cy + r * 0.1)} L{_n(cx + math.cos(math.radians(a)) * r * 0.8)} {_n(cy + math.sin(math.radians(a)) * r * 0.62)}"
                       for a in (-160, -125, -90, -55, -20))
    return d + " Z", nervios


def bosque():
    capas = [{"rol": "cielo", "d": "M0 0 H390 V844 H0 Z"},
             {"rol": "sol", "circulo": [292, 296, 44]},
             {"rol": "volcan", "d": "M104 486 L194 350 Q205 336 216 350 L306 486 Z"},
             {"rol": "nieve", "d": "M174 381 L194 350 Q205 336 216 350 L236 381 L225 375 L214 388 L204 376 L193 389 L184 377 Z"},
             {"rol": "neblina", "d": "M-20 452 H250 A12 12 0 0 1 250 476 H-20 Z"},
             {"rol": "cerros", "d": "M0 478 C70 446 120 468 180 458 C250 446 300 472 390 450 V844 H0 Z"}]
    lt, lc = [], []
    for i, x in enumerate(range(-6, 400, 26)):
        t, c = coigue(x, 566, 92 + (i * 37 % 34), 42 + (i * 13 % 12), 1 if i % 2 else -1)
        lt.append(t)
        lc.append(c)
    capas.append({"rol": "lejos", "d": " ".join(lc + lt)})
    mt, mc = [], []
    for x, h, w in ((28, 210, 92), (98, 170, 74), (166, 136, 62), (252, 150, 66), (318, 200, 86), (382, 176, 78)):
        t, c = coigue(x, 676, h, w)
        mt.append(t)
        mc.append(c)
    capas.append({"rol": "tronco", "d": " ".join(mt)})
    capas.append({"rol": "medio", "d": " ".join(mc)})
    capas.append({"rol": "suelo", "d": "M0 652 C100 626 250 640 390 618 V844 H0 Z"})
    ct, cc = [], []
    for x, h, w, lado in ((-14, 470, 150, 1), (404, 430, 140, -1)):
        t, c = coigue(x, 900, h, w, lado)
        ct.append(t)
        cc.append(c)
    capas.append({"rol": "tronco", "d": " ".join(ct)})
    capas.append({"rol": "cerca", "d": " ".join(cc)})
    capas.append({"rol": "helecho", "d": helecho(70, 742, 92) + " " + helecho(330, 736, 84, 1.1) + " " + helecho(210, 790, 60, 0.9)})
    capas.append({"rol": "log", "d": "M124 690 H270 A17 17 0 0 1 270 724 H124 A17 17 0 0 1 124 690 Z"})
    capas.append({"rol": "logfin", "d": "M270 690 A9 17 0 0 1 270 724 A9 17 0 0 1 270 690 Z"})
    capas.append({"rol": "musgo", "d": "M128 693 q8 -9 16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t16 0 t12 0 V699 H128 Z"})
    h1, n1 = nalca(26, 790, 70)
    h2, n2 = nalca(372, 800, 62)
    capas.append({"rol": "nalca", "d": h1 + " " + h2})
    capas.append({"rol": "nervio", "d": n1 + " " + n2, "trazo": 2.2})
    return {
        "w": 390, "h": 844,
        # Donde se para el chucao (encima del tronco caído), en coordenadas del bosque.
        "percha": {"x": 196, "y": 691},
        "capas": capas,
        "paletas": {
            "dia": {"cielo": "#EFE8D6", "sol": "#F2D044", "volcan": "#C9D2CB", "nieve": "#FBF8F0", "neblina": "#F6F1E4",
                    "cerros": "#AFC2B5", "lejos": "#8DAA97", "tronco": "#4A3527", "medio": "#5F8A70", "suelo": "#2F4A3A",
                    "cerca": "#3D6650", "helecho": "#7DA67A", "log": "#6B4A33", "logfin": "#B08A5E", "musgo": "#9DB86F",
                    "nalca": "#4E7F5B", "nervio": "#2F4A3A", "corte": "#EFE8D6"},
            "noche": {"cielo": "#1E2B57", "sol": "#F4F1EA", "volcan": "#34457A", "nieve": "#C9D3E8", "neblina": "#2B3B70",
                      "cerros": "#2A3A6B", "lejos": "#24336A", "tronco": "#121A38", "medio": "#1C2A58", "suelo": "#121B3E",
                      "cerca": "#16214A", "helecho": "#2F4380", "log": "#3A3550", "logfin": "#5A5270", "musgo": "#3E5288",
                      "nalca": "#1D2C5E", "nervio": "#121B3E", "corte": "#1E2B57"},
        },
    }


# ---------------------------------------------------------------- dibujar a SVG (para íconos y lienzo)
def svg_chucao(traje="natural", pose="parado", uid="c", tinta=None, borde="#1E2B57", grupo=True, colores=None, piezas=False):
    """Devuelve el <g> del chucao (caja 100x100). tinta = un solo color (silueta)."""
    c = CHUCAO
    p = c["poses"][pose]
    col = dict(colores or c["trajes"][traje])
    if tinta:
        col = {k: tinta for k in col}
    cl = f'clip-path="url(#{uid})"'
    o = [f'<clipPath id="{uid}"><path d="{c["cuerpo"]}"/></clipPath>']
    for pieza, fill in (("colaAtras", col["colaAtras"]), ("colaFrente", col["cuerpo"])):
        q = c[pieza]
        o.append(f'<path d="{q["d"]}" transform="translate({q["x"]} {q["y"]}) rotate({p[pieza]})" fill="{fill}" stroke="{borde}" stroke-width="1.6" paint-order="stroke"/>')
    o.append(f'<path d="{c["cuerpo"]}" fill="{col["cuerpo"]}"/>')
    if not tinta:
        o.append(f'<path d="{c["flancos"]}" fill="{col["flancos"]}" {cl}/>')
        m = c["mejilla"]
        o.append(f'<ellipse cx="{m["cx"]}" cy="{m["cy"]}" rx="{m["rx"]}" ry="{m["ry"]}" fill="{col["mejilla"]}" {cl}/>')
        o.append(f'<path d="{c["pecho"]}" fill="{col["pecho"]}" {cl}/>')
        for z in c["zigzag"]:
            o.append(f'<path d="{z}" stroke="{col["zigzag"]}" stroke-width="1.7" fill="none" stroke-linejoin="round" stroke-linecap="round" {cl}/>')
        o.append(f'<path d="{c["ceja"]}" stroke="{col["ceja"]}" stroke-width="3.2" fill="none" stroke-linecap="round"/>')
    o.append(f'<path d="{c["pico"]}" fill="{col["pico"]}"/>')
    e = c["ojo"]
    if p["ojo"] == "cerrado":
        o.append(f'<path d="{c["ojoCerrado"]}" stroke="{borde if tinta else col["pupila"]}" stroke-width="2.2" fill="none" stroke-linecap="round"/>')
    elif tinta:
        o.append(f'<circle cx="70.5" cy="38" r="4" fill="{borde}"/>')
    else:
        o.append(f'<circle cx="{e["cx"]}" cy="{e["cy"]}" r="{e["r"]}" fill="{col["ojo"]}"/>')
        o.append(f'<circle cx="{e["pupila"]["cx"]}" cy="{e["pupila"]["cy"]}" r="{e["pupila"]["r"]}" fill="{col["pupila"]}"/>')
        o.append(f'<circle cx="{e["brillo"]["cx"]}" cy="{e["brillo"]["cy"]}" r="{e["brillo"]["r"]}" fill="{col["ojo"]}"/>')
    return "".join(o)


def svg_bosque(paleta="dia"):
    b = bosque()
    pal = b["paletas"][paleta]
    o = []
    for capa in b["capas"]:
        f = pal[capa["rol"]]
        if "circulo" in capa:
            x, y, r = capa["circulo"]
            o.append(f'<circle cx="{x}" cy="{y}" r="{r}" fill="{f}"/>')
        elif capa.get("trazo"):
            o.append(f'<path d="{capa["d"]}" stroke="{f}" stroke-width="{capa["trazo"]}" fill="none" stroke-linecap="round"/>')
        elif capa["rol"] == "cielo":
            o.append(f'<path d="{capa["d"]}" fill="{f}"/>')
        else:
            # El borde color cielo da el corte de papel entre capas.
            o.append(f'<path d="{capa["d"]}" fill="{f}" stroke="{pal["corte"]}" stroke-width="2.4" stroke-linejoin="round" paint-order="stroke"/>')
    return "".join(o)


def _svg(caja, cuerpo):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {caja} {caja}" width="1024" height="1024">{cuerpo}</svg>\n'


def escribir():
    datos = {"chucao": CHUCAO, "bosque": bosque()}
    SALIDA_JSON.parent.mkdir(parents=True, exist_ok=True)
    SALIDA_JSON.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    SALIDA_SVG.mkdir(parents=True, exist_ok=True)
    # Patitas (las mismas del componente Chucao de la app). Lucas, 17 dic: el chucao siempre con patitas,
    # también en el ícono, la pantalla de carga y los logos.
    def patas(tinta="#3B3631"):
        return (f'<g stroke="{tinta}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none">'
                '<path d="M55 79 L53 93 M53 93 L47 94 M53 93 L59 94"/><path d="M65 79 L66 93 M66 93 L60 94 M66 93 L72 94"/></g>')
    # Sobre fondo oscuro las patitas van en café claro (#C8B89C), sobre claro en café oscuro: la misma regla que usa
    # el componente Chucao de la app. Con el fondo liquen de la marca van oscuras.

    def silueta(uid, color="#FFFFFF"):
        """Chucao de un color con el ojo y el zigzag del flanco calados (transparentes): así se reconoce
        como chucao también en el ícono monocromo de Android y en tamaños chicos."""
        c = CHUCAO
        hueco = "".join(f'<path d="{z}" stroke="#000" stroke-width="2.6" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' for z in c["zigzag"])
        mascara = (f'<mask id="{uid}k" maskUnits="userSpaceOnUse" x="-20" y="-20" width="140" height="140">'
                   f'<rect x="-20" y="-20" width="140" height="140" fill="#000"/>'
                   f'<g fill="#FFF" stroke="#FFF">{patas("#FFF")}{svg_chucao(uid=uid, tinta="#FFF", borde="#000")}</g>'
                   f'<circle cx="70.5" cy="38" r="4.6" fill="#000"/><g clip-path="url(#{uid}c)">{hueco}</g></mask>'
                   f'<clipPath id="{uid}c"><path d="{c["cuerpo"]}"/></clipPath>')
        return f'<defs>{mascara}</defs><rect x="-20" y="-20" width="140" height="140" fill="{color}" mask="url(#{uid}k)"/>'

    # Color de marca (auditoría de color, 17 dic): verde liquen, el liquen de los coigües del sur. Antes era azul
    # marino (#1E2B57). El chucao café y naranjo contrasta más sobre liquen (3,5:1 el cuerpo, 5,6:1 la cola) que
    # sobre azul (2,6 y 1,7), y el ícono se distingue en fondos de pantalla oscuros y con foto.
    MARCA = "#C6E06A"
    # Ícono completo (tienda y Android antiguo): fondo liquen, chucao al 84 % (con patas es más alto).
    (SALIDA_SVG / "icon.svg").write_text(_svg(100, f'<rect width="100" height="100" fill="{MARCA}"/><g transform="translate(7 6) scale(0.84)">{patas()}{svg_chucao(uid="i", borde=MARCA)}</g>'))
    # Ícono adaptativo: el sistema recorta un círculo o una gota; el ave va dentro del círculo seguro (66 de 108)
    # y centrada a ojo (la cola pesa a la izquierda, el pico a la derecha).
    (SALIDA_SVG / "android-icon-foreground.svg").write_text(_svg(100, f'<g transform="translate(16.6 16.4) scale(0.62)">{patas()}{svg_chucao(uid="f", borde=MARCA)}</g>'))
    (SALIDA_SVG / "android-icon-background.svg").write_text(_svg(100, f'<rect width="100" height="100" fill="{MARCA}"/>'))
    (SALIDA_SVG / "android-icon-monochrome.svg").write_text(_svg(100, f'<g transform="translate(16.6 16.4) scale(0.62)">{silueta("m")}</g>'))
    # Pantalla de carga: fondo del color de la noche de la entrada (#2A2440, app.json) para que no haya salto de color,
    # y al centro el ícono: disco liquen con el chucao. Android 12+ recorta el dibujo en un círculo de 2/3: el disco
    # cabe justo y nada se corta.
    (SALIDA_SVG / "splash-icon.svg").write_text(_svg(100, f'<circle cx="50" cy="50" r="31" fill="{MARCA}"/><g transform="translate(24 23.6) scale(0.5)">{patas()}{svg_chucao(uid="s", borde=MARCA)}</g>'))
    (SALIDA_SVG / "logo.svg").write_text(_svg(100, f'<g transform="translate(5 5) scale(0.9)">{patas()}{svg_chucao(uid="l", borde="#FFFFFF")}</g>'))
    (SALIDA_SVG / "logo_blanco.svg").write_text(_svg(100, f'<g transform="translate(5 5) scale(0.9)">{silueta("b")}</g>'))
    # Ícono de notificación (barra de arriba de Android): solo blanco sobre transparente, ave grande y con huecos.
    (SALIDA_SVG / "notificacion.svg").write_text(_svg(100, f'<g transform="translate(-2 -1) scale(1.02)">{silueta("n")}</g>'))
    # Favicon (pestaña del navegador, 16 a 32 px): el ave más grande, casi tocando el borde, para que se lea.
    (SALIDA_SVG / "favicon.svg").write_text(_svg(100, f'<rect width="100" height="100" rx="22" fill="{MARCA}"/><g transform="translate(-3 -1) scale(1.02)">{patas()}{svg_chucao(uid="v", borde=MARCA)}</g>'))
    (SALIDA_SVG / "bosque-dia.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844">{svg_bosque("dia")}</svg>\n')
    (SALIDA_SVG / "bosque-noche.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844">{svg_bosque("noche")}</svg>\n')
    print("formas.json y", len(list(SALIDA_SVG.glob("*.svg"))), "SVG escritos")


if __name__ == "__main__":
    escribir()

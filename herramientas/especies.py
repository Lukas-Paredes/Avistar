#!/usr/bin/env python3
"""Arma y revisa datos/procesados/especies.json (todas las aves de Chile).

El archivo final se arma juntando varias fuentes, cada una ya leída como
una lista de filas (diccionarios). Este módulo no descarga nada: solo junta,
aplica las reglas y revisa el resultado. Las descargas viven en
herramientas/descargar_especies.py (necesita internet).

Uso:
    python3 herramientas/especies.py validar     # revisa especies.json

Solo biblioteca estándar.
"""

from __future__ import annotations

import json
import re
import sys
import unicodedata
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
ESPECIES = RAIZ / "datos" / "procesados" / "especies.json"

VERSION_FORMATO = 1

# Estatus de presencia en Chile, tal como lo usa la lista oficial.
ESTATUS = {"residente", "visitante_estival", "visitante_invernal", "ocasional", "introducida"}
ESTATUS_MIGRATORIOS = {"visitante_estival", "visitante_invernal"}

# Categorías UICN (también las usa el Reglamento de Clasificación de Especies del MMA).
CATEGORIAS = {"EX", "EW", "CR", "EN", "VU", "NT", "LC", "DD", "RE", "NE"}
AMENAZADAS = {"CR", "EN", "VU"}
NOMBRES_CATEGORIA = {
    "extinta": "EX",
    "extinta en estado silvestre": "EW",
    "extinta regionalmente": "RE",
    "en peligro critico": "CR",
    "en peligro": "EN",
    "vulnerable": "VU",
    "casi amenazada": "NT",
    "preocupacion menor": "LC",
    "datos insuficientes": "DD",
    "no evaluada": "NE",
}

# Licencias de sonidos: solo las que permiten uso comercial.
LICENCIA_PROHIBIDA = re.compile(
    r"(\bNC\b|\bND\b|non[-\s]*commercial|no\s*comercial|noderiv|no[-\s]*deriv|"
    r"all\s+rights\s+reserved|derechos\s+reservados)",
    re.IGNORECASE,
)
LICENCIA_PERMITIDA = re.compile(
    r"^(CC0(\s*1\.0)?|public\s+domain|dominio\s+p[uú]blico|PD|"
    r"CC[\s-]BY(-SA)?(\s+\d\.\d)?)$",
    re.IGNORECASE,
)


def sin_tildes(texto: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn"
    )


def id_especie(nombre_cientifico: str) -> str:
    """'Turdus falcklandii' -> 'turdus-falcklandii'."""
    return re.sub(r"[^a-z0-9]+", "-", sin_tildes(nombre_cientifico).lower()).strip("-")


def normalizar_categoria(valor: str | None) -> str | None:
    """Acepta 'VU', 'Vulnerable', 'En Peligro (EN)', etc. Devuelve la sigla o None."""
    if not valor:
        return None
    v = valor.strip()
    sigla = re.search(r"\b(EX|EW|RE|CR|EN|VU|NT|LC|DD|NE)\b", v)
    if sigla:
        return sigla.group(1)
    clave = re.sub(r"\s+", " ", sin_tildes(v).lower()).strip()
    return NOMBRES_CATEGORIA.get(clave)


def licencia_sonido_valida(licencia: str | None) -> bool:
    """True solo para CC0, dominio público, CC BY y CC BY-SA (cualquier versión)."""
    if not licencia:
        return False
    lic = licencia.strip()
    if LICENCIA_PROHIBIDA.search(lic):
        return False
    return bool(LICENCIA_PERMITIDA.match(lic))


def es_sensible(chile: str | None, uicn: str | None, sensible_manual: bool = False) -> bool:
    """Regla: sensible si está amenazada en Chile o en la UICN (CR, EN, VU),
    o si una fuente citada la marca a mano (por ejemplo, por nidos fáciles de molestar)."""
    return sensible_manual or chile in AMENAZADAS or uicn in AMENAZADAS


def construir(
    lista: list[dict],
    clasificacion_chile: list[dict] | None = None,
    uicn: list[dict] | None = None,
    sonidos: list[dict] | None = None,
) -> list[dict]:
    """Junta las fuentes en una lista de especies.

    lista: filas de la lista oficial con nombre_cientifico, nombre_comun, familia,
        endemica (bool o None), estatus (uno de ESTATUS o None).
    clasificacion_chile: filas del MMA con nombre_cientifico, categoria, decreto.
    uicn: filas con nombre_cientifico, categoria.
    sonidos: filas con nombre_cientifico, archivo, pagina, autor, licencia, fecha.
        Las con licencia no permitida se descartan.
    """
    por_nombre = lambda filas: {  # noqa: E731
        f["nombre_cientifico"].strip().lower(): f for f in (filas or [])
    }
    chile = por_nombre(clasificacion_chile)
    mundial = por_nombre(uicn)
    sonidos_ok: dict[str, dict] = {}
    for s in sonidos or []:
        clave = s["nombre_cientifico"].strip().lower()
        if licencia_sonido_valida(s.get("licencia")) and clave not in sonidos_ok:
            sonidos_ok[clave] = s

    especies = []
    for fila in lista:
        nombre = fila["nombre_cientifico"].strip()
        clave = nombre.lower()
        faltantes: list[str] = []

        estatus = fila.get("estatus") or None
        if estatus is None:
            faltantes.append("estatus: la lista oficial no lo indica")
        migratoria = None if estatus is None else estatus in ESTATUS_MIGRATORIOS

        endemica = fila.get("endemica")
        if endemica is None:
            faltantes.append("endemica: la lista oficial no lo indica")

        cat_chile = None
        if clave in chile:
            cat_chile = {
                "categoria": normalizar_categoria(chile[clave].get("categoria")),
                "decreto": chile[clave].get("decreto") or None,
            }
        else:
            faltantes.append("conservacion.chile: no está clasificada por el MMA")

        cat_uicn = None
        if clave in mundial:
            cat_uicn = {"categoria": normalizar_categoria(mundial[clave].get("categoria"))}
        else:
            faltantes.append("conservacion.uicn: sin dato en la fuente")

        sonido = None
        if clave in sonidos_ok:
            s = sonidos_ok[clave]
            sonido = {k: s.get(k) or None for k in ("archivo", "pagina", "autor", "licencia", "fecha")}
        else:
            faltantes.append("sonido: no hay grabación con licencia que permita uso comercial")

        # Los meses los calcula la Tarea 4 con registros de GBIF; no se suponen.
        faltantes.append("meses_presente: se llena en la Tarea 4 (GBIF)")

        especies.append(
            {
                "id": id_especie(nombre),
                "nombre_comun": (fila.get("nombre_comun") or "").strip() or None,
                "otros_nombres": list(fila.get("otros_nombres") or []),
                "nombre_cientifico": nombre,
                "familia": (fila.get("familia") or "").strip() or None,
                "endemica": endemica,
                "estatus": estatus,
                "migratoria": migratoria,
                "meses_presente": None,
                "conservacion": {"chile": cat_chile, "uicn": cat_uicn},
                "sensible": es_sensible(
                    cat_chile and cat_chile["categoria"],
                    cat_uicn and cat_uicn["categoria"],
                    bool(fila.get("sensible_manual")),
                ),
                "sonido": sonido,
                "faltantes": faltantes,
            }
        )
    especies.sort(key=lambda e: (e["familia"] or "", e["nombre_cientifico"]))
    return especies


def validar(especies: list[dict]) -> list[str]:
    """Revisa el formato y las reglas. Devuelve la lista de problemas."""
    errores: list[str] = []
    vistos: set[str] = set()
    for i, e in enumerate(especies):
        donde = e.get("nombre_cientifico") or f"fila {i}"
        for campo in ("id", "nombre_cientifico", "conservacion", "sensible", "faltantes"):
            if campo not in e:
                errores.append(f"{donde}: falta el campo '{campo}'")
        if e.get("id") in vistos:
            errores.append(f"{donde}: id repetido ({e.get('id')})")
        vistos.add(e.get("id"))
        if not e.get("nombre_comun") and not any(
            f.startswith("nombre_comun") for f in e.get("faltantes") or []
        ):
            errores.append(f"{donde}: sin nombre común y sin explicar en 'faltantes'")
        if e.get("estatus") is not None and e["estatus"] not in ESTATUS:
            errores.append(f"{donde}: estatus desconocido ({e['estatus']})")
        meses = e.get("meses_presente")
        if meses is not None and (
            not isinstance(meses, list) or any(m not in range(1, 13) for m in meses)
        ):
            errores.append(f"{donde}: meses_presente debe ser una lista de 1 a 12")
        cons = e.get("conservacion") or {}
        cats = {}
        for nivel in ("chile", "uicn"):
            dato = cons.get(nivel)
            if dato is not None:
                cats[nivel] = dato.get("categoria")
                if dato.get("categoria") not in CATEGORIAS:
                    errores.append(f"{donde}: categoría {nivel} inválida ({dato.get('categoria')})")
        if any(c in AMENAZADAS for c in cats.values()) and not e.get("sensible"):
            errores.append(f"{donde}: está amenazada y no está marcada como sensible")
        sonido = e.get("sonido")
        if sonido is not None:
            if not licencia_sonido_valida(sonido.get("licencia")):
                errores.append(f"{donde}: sonido con licencia no permitida ({sonido.get('licencia')})")
            for campo in ("archivo", "pagina", "autor", "licencia", "fecha"):
                if not sonido.get(campo):
                    errores.append(f"{donde}: al sonido le falta '{campo}'")
    return errores


def guardar(especies: list[dict], fuentes: list[dict], ruta: Path = ESPECIES) -> None:
    ruta.parent.mkdir(parents=True, exist_ok=True)
    datos = {"version_formato": VERSION_FORMATO, "fuentes": fuentes, "especies": especies}
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def main(argv: list[str]) -> int:
    if argv[1:2] != ["validar"]:
        print(__doc__)
        return 2
    if not ESPECIES.exists():
        print(f"No existe {ESPECIES.relative_to(RAIZ)} todavía.")
        return 1
    especies = json.loads(ESPECIES.read_text(encoding="utf-8"))["especies"]
    errores = validar(especies)
    for e in errores:
        print(f"  - {e}")
    print(f"{len(especies)} especies, {len(errores)} problemas")
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

#!/usr/bin/env python3
"""Revisa que todo archivo de datos/procesados/ tenga su fuente en docs/LICENCIAS.md.

Uso:
    python3 herramientas/validar_licencias.py

Sale con código 0 si todo está bien y 1 si hay problemas (y los lista).
Solo usa la biblioteca estándar de Python 3.
"""

from __future__ import annotations

import fnmatch
import re
import sys
from dataclasses import dataclass
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
PROCESADOS = RAIZ / "datos" / "procesados"
LICENCIAS = RAIZ / "docs" / "LICENCIAS.md"

COLUMNAS = ["archivos", "fuente", "autor", "licencia", "enlace", "fecha"]

# Archivos que no son datos y no necesitan fila.
IGNORADOS = {".gitkeep", "README.md", ".DS_Store"}

# Cualquier licencia "no comercial" o "sin derivadas" queda fuera,
# igual que "todos los derechos reservados".
LICENCIA_PROHIBIDA = re.compile(
    r"(\bNC\b|\bND\b|no\s*comercial|non[-\s]*commercial|noderiv|"
    r"sin\s+derivad|derechos\s+reservados|all\s+rights\s+reserved)",
    re.IGNORECASE,
)
FECHA = re.compile(r"^\d{4}-\d{2}-\d{2}$")


@dataclass
class Fila:
    linea: int
    datos: dict[str, str]

    @property
    def patrones(self) -> list[str]:
        crudo = self.datos.get("archivos", "").replace("`", "")
        return [p.strip() for p in crudo.split(",") if p.strip()]


def leer_tabla(texto: str) -> list[Fila]:
    """Lee la tabla Markdown cuya cabecera tiene las columnas esperadas."""
    filas: list[Fila] = []
    cabecera: list[str] | None = None
    for n, linea in enumerate(texto.splitlines(), start=1):
        s = linea.strip()
        if not s.startswith("|"):
            cabecera = None  # la tabla terminó
            continue
        celdas = [c.strip() for c in s.strip("|").split("|")]
        if cabecera is None:
            nombres = [c.lower() for c in celdas]
            if all(col in nombres for col in COLUMNAS):
                cabecera = nombres
            continue
        if all(set(c) <= set("-: ") for c in celdas):
            continue  # línea separadora | --- |
        filas.append(Fila(n, dict(zip(cabecera, celdas))))
    return filas


def archivos_de_datos(carpeta: Path) -> list[str]:
    if not carpeta.exists():
        return []
    return sorted(
        p.relative_to(carpeta).as_posix()
        for p in carpeta.rglob("*")
        if p.is_file() and p.name not in IGNORADOS
    )


def validar(carpeta: Path = PROCESADOS, licencias: Path = LICENCIAS) -> list[str]:
    errores: list[str] = []
    if not licencias.exists():
        return [f"No existe {licencias}"]
    filas = leer_tabla(licencias.read_text(encoding="utf-8"))

    for fila in filas:
        donde = f"LICENCIAS.md línea {fila.linea}"
        for col in COLUMNAS:
            if not fila.datos.get(col):
                errores.append(f"{donde}: falta la columna '{col}'")
        lic = fila.datos.get("licencia", "")
        if lic and LICENCIA_PROHIBIDA.search(lic):
            errores.append(f"{donde}: licencia no permitida ({lic})")
        fecha = fila.datos.get("fecha", "")
        if fecha and not FECHA.match(fecha):
            errores.append(f"{donde}: la fecha debe ser AAAA-MM-DD ({fecha})")

    for archivo in archivos_de_datos(carpeta):
        if not any(
            fnmatch.fnmatch(archivo, patron) for fila in filas for patron in fila.patrones
        ):
            errores.append(f"datos/procesados/{archivo}: no tiene fila en LICENCIAS.md")
    return errores


def main() -> int:
    errores = validar()
    if errores:
        print("Problemas de licencias:")
        for e in errores:
            print(f"  - {e}")
        return 1
    print("OK: todos los archivos de datos/procesados/ tienen su fuente en LICENCIAS.md")
    return 0


if __name__ == "__main__":
    sys.exit(main())

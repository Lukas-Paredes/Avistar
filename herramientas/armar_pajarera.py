#!/usr/bin/env python3
"""Arma servidor/pajarera.sql, lo que se pega una vez en Supabase para echar a andar La Pajarera.

Junta servidor/base.sql (tablas y permisos) con las aves y los lugares de la app. Hay que correrlo, y volver
a pegar el resultado, cuando cambien las especies, su estado de conservación o los lugares. Ver docs/PAJARERA.md.
"""

from __future__ import annotations

from armar_web import PROCESADOS, RAIZ, es_delicada, leer

SALIDA = RAIZ / "servidor" / "pajarera.sql"
REGIONES = {
    "Región de Arica y Parinacota": "Arica y Parinacota", "Región de Tarapacá": "Tarapacá",
    "Región de Antofagasta": "Antofagasta", "Región de Atacama": "Atacama", "Región de Coquimbo": "Coquimbo",
    "Región de Valparaíso": "Valparaíso", "Región Metropolitana": "Metropolitana",
    "Región del Libertador Bernardo O'Higgins": "O'Higgins", "Región del Maule": "Maule", "Región de Ñuble": "Ñuble",
    "Región del Biobío": "Biobío", "Región de La Araucanía": "La Araucanía", "Región de Los Ríos": "Los Ríos",
    "Región de Los Lagos": "Los Lagos", "Región de Aysén del General Carlos Ibáñez del Campo": "Aysén",
    "Región de Magallanes y Antártica Chilena": "Magallanes",
}


def texto(v: str) -> str:
    return "'" + v.replace("'", "''") + "'"


def aves() -> list[tuple[str, str, bool]]:
    crudas = leer(PROCESADOS / "especies.json")
    crudas = crudas["especies"] if isinstance(crudas, dict) else crudas
    return sorted((a["id"], a["nombre_comun"], es_delicada(a)) for a in crudas)


def lugares() -> list[tuple[str, str, str]]:
    """Los lugares que muestra la app, con su región. Si un parque está en dos, vale la primera."""
    todos = {f["properties"]["id"]: f["properties"] for n in ("lugares", "zonas_aves")
             for f in leer(PROCESADOS / f"{n}.geojson")["features"]}
    muestra = [x["lugar"] for x in leer(PROCESADOS / "lugares_seleccion.json")["lugares"] if x["mostrar"]]
    return sorted((i, todos[i]["nombre"], REGIONES[todos[i]["region"].split(",")[0]]) for i in muestra)


def armar() -> str:
    filas_aves = ",\n".join(f"({texto(i)}, {texto(n)}, {str(d).lower()})" for i, n, d in aves())
    filas_lugares = ",\n".join(f"({texto(i)}, {texto(n)}, {texto(r)})" for i, n, r in lugares())
    base = (RAIZ / "servidor" / "base.sql").read_text(encoding="utf-8")
    base = base[base.index("--\n") + 3:]
    return f"""-- La Pajarera de Avistar. Generado por herramientas/armar_pajarera.py: no se edita a mano.
-- Se pega completo en Supabase > SQL Editor y se aprieta Run. Pasos: docs/PAJARERA.md.
begin;
{base}
insert into public.aves values
{filas_aves}
on conflict (id) do update set nombre = excluded.nombre, delicada = excluded.delicada;

insert into public.lugares values
{filas_lugares}
on conflict (id) do update set nombre = excluded.nombre, region = excluded.region;
commit;
"""


if __name__ == "__main__":
    SALIDA.write_text(armar(), encoding="utf-8")
    print(f"Listo: {SALIDA.relative_to(RAIZ)}")

#!/usr/bin/env python3
"""Lista de grabadores de xeno-canto a quienes pedir permiso para usar sus
grabaciones de las aves que siguen sin canto con licencia comercial.

Uso:
    XENO_CANTO_KEY=... python3 herramientas/grabadores.py

Escribe docs/GRABADORES.md. Ordena a los grabadores con el método "goloso":
primero quien cubre más aves sin canto, después quien cubre más de las que
quedan, etc. Solo cuenta grabaciones hechas en Chile y sin playback.
No guarda la clave ni coordenadas. Solo biblioteca estándar.
"""

from __future__ import annotations

import os
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import descargar_especies as d  # noqa: E402
import especies as esp  # noqa: E402

SALIDA = d.RAIZ / "docs" / "GRABADORES.md"


def main() -> int:
    clave = os.environ.get("XENO_CANTO_KEY")
    if not clave:
        print("Falta la variable XENO_CANTO_KEY")
        return 1
    especies = d.leer_json(esp.ESPECIES)["especies"]
    sin_canto = {e["nombre_cientifico"]: e for e in especies if not e["sonido"]}
    cubre: dict[str, set[str]] = {}
    total: dict[str, int] = {}
    for n, nombre in enumerate(sorted(sin_canto)):
        pagina = 1
        while True:
            try:
                r = d.pedir_json(d.XC_API, {"query": f'sp:"{nombre}" cnt:chile', "key": clave,
                                            "per_page": 500, "page": pagina})
            except Exception as e:  # noqa: BLE001
                print(f"  {nombre}: falló ({str(e).replace(clave, '***')})")
                break
            for g in r.get("recordings", []):
                if (g.get("playback-used") or "").lower() == "yes" or not g.get("rec"):
                    continue
                cubre.setdefault(g["rec"], set()).add(nombre)
                total[g["rec"]] = total.get(g["rec"], 0) + 1
            if pagina >= int(r.get("numPages") or 1):
                break
            pagina += 1
            time.sleep(1)
        if n % 25 == 0:
            print(f"  {n}/{len(sin_canto)}")
        time.sleep(1)

    pendientes = set(sin_canto)
    orden = []
    while pendientes:
        rec = max(cubre, key=lambda r: (len(cubre[r] & pendientes), total[r]), default=None)
        if rec is None or not cubre[rec] & pendientes:
            break
        nuevas = cubre[rec] & pendientes
        orden.append((rec, nuevas))
        pendientes -= nuevas

    lineas = [
        "# Grabadores a quienes pedir permiso",
        "",
        f"Generado el {d.hoy()} con `herramientas/grabadores.py`. De {len(sin_canto)} aves sin "
        "canto con licencia comercial, estas personas tienen en xeno-canto grabaciones "
        "hechas en Chile (sin playback). Están en orden: cada persona suma las aves que "
        "las anteriores no cubren.",
        "",
        "Su perfil está en xeno-canto (buscar por nombre). Lo que hay que pedir: permiso por "
        "escrito para usar esas grabaciones en una app comercial, con su nombre como autor, "
        "o que cambien esas grabaciones a CC BY o CC BY-SA.",
        "",
        "| # | Grabador | Aves nuevas que cubre | Acumulado | Algunas de esas aves |",
        "| --- | --- | --- | --- | --- |",
    ]
    acumulado = 0
    for i, (rec, nuevas) in enumerate(orden, 1):
        acumulado += len(nuevas)
        ej = ", ".join(sorted(sin_canto[n]["nombre_comun"] or n for n in nuevas)[:6])
        lineas.append(f"| {i} | {rec} | {len(nuevas)} | {acumulado} | {ej} |")
    lineas += ["", f"Aves sin ninguna grabación hecha en Chile en xeno-canto: {len(pendientes)}.", ""]
    if pendientes:
        lineas.append(", ".join(sorted(sin_canto[n]["nombre_comun"] or n for n in pendientes)))
        lineas.append("")
    SALIDA.write_text("\n".join(lineas), encoding="utf-8")
    print(f"{len(orden)} grabadores cubren {len(sin_canto) - len(pendientes)} de {len(sin_canto)} aves")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""Vuelve a bajar las MISMAS fotos de datos/procesados/fotos.json en mejor calidad.

Las primeras fotos se guardaron a 640 px y calidad 72: en pantallas grandes (3x) se ven
blandas. Aquí se baja de nuevo cada foto elegida (la misma página, mismo autor y licencia),
se achica a LADO px por el lado más largo y se guarda en WebP calidad CALIDAD.
No cambia qué foto tiene cada ave: solo su calidad.

Commons: miniatura oficial de 1280 px (thumb.wikimedia.org).
iNaturalist: el archivo original de inaturalist-open-data.

Uso:  python3 herramientas/fotos_hd.py [--solo id1,id2]
Al final escribe docs/FOTOS_CALIDAD.md con las fotos que aún quedan chicas o poco nítidas.
"""
import argparse
import io
import json
import re
import sys
import urllib.parse
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import descargar_fotos as F  # noqa: E402

LADO = F.LADO_MAXIMO
CALIDAD = F.CALIDAD
INFORME = F.RAIZ / "docs" / "FOTOS_CALIDAD.md"


def url_hd(id_: str, foto: dict, inat: dict) -> str | None:
    pagina = foto["pagina"]
    if "commons.wikimedia.org/wiki/File:" in pagina:
        nombre = urllib.parse.unquote(pagina.split("File:", 1)[1]).replace(" ", "_")
        return F.url_miniatura(nombre, 1280)
    for c in inat.get(id_, []):
        if (c.get("references") or c.get("pagina_observacion")) == pagina and c.get("identifier"):
            return re.sub(r"/(large|medium|small|square|thumb)\.", "/original.", c["identifier"])
    return None


def nitidez(img) -> float:
    """Varianza del detalle fino en una copia de 320 px (más alto = más nítida)."""
    from PIL import ImageFilter, ImageStat
    g = img.convert("L").copy()
    g.thumbnail((320, 320))
    return ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).var[0]


def main() -> int:
    from PIL import Image, ImageOps
    ap = argparse.ArgumentParser()
    ap.add_argument("--solo", default="")
    args = ap.parse_args()
    solo = {s for s in args.solo.split(",") if s}
    datos = F.leer_json(F.SALIDA)
    fotos = datos["fotos"]
    ruta_inat = F.FUENTES / "gbif_inaturalist.json"
    inat = F.leer_json(ruta_inat)["especies"] if ruta_inat.exists() else {}
    hechas, fallidas, filas = 0, [], []
    for id_, foto in sorted(fotos.items()):
        destino = F.PROCESADOS / foto["archivo"]
        if not solo or id_ in solo:
            url = url_hd(id_, foto, inat)
            cuerpo = F.bajar_con_cache(url) if url else None
            if cuerpo:
                with Image.open(io.BytesIO(cuerpo)) as img:
                    img = ImageOps.exif_transpose(img).convert("RGB")
                    actual = Image.open(destino).size if destino.exists() else (0, 0)
                    if max(img.size) > max(actual):
                        img.thumbnail((LADO, LADO), Image.LANCZOS)
                        img.save(destino, "WEBP", quality=CALIDAD, method=6)
                        foto["cambios"] = f"achicada a {max(img.size)} px por el lado más largo y convertida a WebP, sin metadatos"
                        hechas += 1
            else:
                fallidas.append(id_)
        if destino.exists():
            with Image.open(destino) as img:
                filas.append((id_, max(img.size), nitidez(img)))
    F.guardar_json(F.SALIDA, datos)
    # Informe: las más chicas y las menos nítidas, para cambiarlas por otras.
    filas.sort(key=lambda f: f[2])
    chicas = [f for f in filas if f[1] < 900]
    borrosas = filas[:25]
    lineas = [
        "# Calidad de las fotos de aves",
        "",
        f"Generado por `herramientas/fotos_hd.py`. Fotos a {LADO} px y WebP calidad {CALIDAD}.",
        f"Mejoradas en esta pasada: {hechas}. No se pudieron bajar: {len(fallidas)}.",
        "",
        "Para cambiar una foto: agregar su página a `herramientas/fotos_descartadas_a_mano.json`",
        "y correr `descargar_fotos.py armar` solo para esa ave; después `fotos_hd.py --solo <id>`.",
        "",
        f"## Aún chicas (menos de 900 px): {len(chicas)}",
        "",
        *[f"- {i} ({lado} px)" for i, lado, _ in chicas],
        "",
        "## Las 25 menos nítidas (revisar a ojo; algunas son aves en vuelo o de fondo liso)",
        "",
        *[f"- {i} (nitidez {n:.0f}, {lado} px)" for i, lado, n in borrosas],
        "",
    ]
    if fallidas:
        lineas += ["## No se pudieron bajar", "", *[f"- {i}" for i in fallidas], ""]
    INFORME.write_text("\n".join(lineas), encoding="utf-8")
    print(f"mejoradas {hechas}, fallidas {len(fallidas)}, chicas {len(chicas)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

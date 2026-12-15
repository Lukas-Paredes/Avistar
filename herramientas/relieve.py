"""Relieve (sombra de cerros) liviano para el mapa sin internet.

Adaptado del constructor de relieve del proyecto de cartografía costera de
Lucas (catastro-costero-loslagos, relieve_build_4131.py): mismo método
(modelo de terreno Copernicus leído en el momento de armar, sombreado propio,
teselas WebP que viajan dentro de la app; la app nunca descarga terreno).

Cambios para Avistar:
- Copernicus GLO-90 (90 m) en vez de GLO-30: alcanza para zoom 5 a 9 y pesa menos.
- La tesela es una capa TRANSPARENTE (solo sombra, con alfa), así
  se puede poner encima del mapa en línea o del mapa de Chile sin internet.
- Zona por regiones (código ISO de `mapa_base_chile.geojson`), con un borde
  que se desvanece para que el relieve no termine en una línea recta.
- El mar (cota <= 0) queda transparente.

Fuente y licencia: Copernicus DEM GLO-90, © DLR e.V. 2010-2014 y © Airbus
Defence and Space GmbH 2014-2018, entregado bajo COPERNICUS por la Unión
Europea y la ESA. Uso libre, también comercial, citando la fuente.

Uso (necesita numpy, rasterio y Pillow; ver requirements-relieve.txt):

    python3 herramientas/relieve.py datos/procesados/relieve.json CL-AR CL-LR CL-LL
"""
import base64
import concurrent.futures as cf
import io
import json
import math
import sys
from pathlib import Path

import numpy as np
import rasterio
from PIL import Image

RAIZ = Path(__file__).resolve().parents[1]
BASE_CHILE = RAIZ / "datos" / "procesados" / "mapa_base_chile.geojson"

Z_MIN, Z_MAX = 5, 9
MARGEN_GRADOS = 0.35       # ~35 km alrededor de las regiones
DESVANECE_GRADOS = 0.30    # el alfa cae a cero en esta franja del borde
PX_GRADO = 600             # mosaico a 180 m/px (GLO-90 decimado x2): sobra para z9
AZ, ALT = math.radians(315), math.radians(45)
SOMBRA_MAX = 170  # alfa máximo (0-255) de la sombra
CALIDAD = 60
# Crédito corto en la esquina del mapa; el texto completo está en docs/LICENCIAS.md.
ATRIBUCION = "Relieve: Copernicus DEM © DLR 2010-2014, © Airbus DS 2014-2018, UE y ESA"


def merc_y(lat):
    s = math.sin(math.radians(lat))
    return 0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)


def merc_lat(y):
    return math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y))))


def caja_regiones(codigos):
    datos = json.loads(BASE_CHILE.read_text(encoding="utf-8"))
    xs, ys = [], []
    for f in datos["features"]:
        if f["properties"].get("codigo") in codigos:
            for pol in f["geometry"]["coordinates"]:
                for x, y in pol[0]:
                    xs.append(x)
                    ys.append(y)
    if not xs:
        raise SystemExit(f"No encontré las regiones {codigos} en {BASE_CHILE}")
    m = MARGEN_GRADOS
    return dict(w=min(xs) - m, e=max(xs) + m, s=min(ys) - m, n=max(ys) + m)


def nombre_cog(la, lo):
    return "Copernicus_DSM_COG_30_%s%02d_00_%s%03d_00_DEM" % (
        "S" if la < 0 else "N", abs(la), "W" if lo < 0 else "E", abs(lo))


def mosaico(caja):
    las = list(range(math.floor(caja["s"]), math.ceil(caja["n"])))
    los = list(range(math.floor(caja["w"]), math.ceil(caja["e"])))
    M = np.zeros((len(las) * PX_GRADO, len(los) * PX_GRADO), dtype=np.float32)

    def baja(t):
        i, j, la, lo = t
        nm = nombre_cog(la, lo)
        url = f"https://copernicus-dem-90m.s3.amazonaws.com/{nm}/{nm}.tif"
        try:
            with rasterio.open(url) as ds:
                return i, j, ds.read(1, out_shape=(PX_GRADO, PX_GRADO))
        except rasterio.errors.RasterioIOError:
            return i, j, None  # no existe: océano abierto

    tareas = [(i, j, la, lo) for i, la in enumerate(las) for j, lo in enumerate(los)]
    con_dato = 0
    with cf.ThreadPoolExecutor(max_workers=8) as ex:
        for i, j, a in ex.map(baja, tareas):
            if a is None:
                continue
            f = len(las) - 1 - i
            M[f * PX_GRADO:(f + 1) * PX_GRADO, j * PX_GRADO:(j + 1) * PX_GRADO] = a
            con_dato += 1
    print(f"Terreno: {con_dato} de {len(tareas)} cuadros de 1° con dato (el resto es mar)")
    return M, las[-1] + 1, los[0]


def sombrea(M, la_norte):
    """Devuelve RGBA: gris oscuro con alfa según la sombra. Mar transparente."""
    lat = np.linspace(la_norte, la_norte - M.shape[0] / PX_GRADO, M.shape[0], endpoint=False)
    paso = 1.0 / PX_GRADO
    gy, gx = np.gradient(M)
    gy /= np.float32(111320.0 * paso)
    gx /= (111320.0 * np.cos(np.radians(lat)) * paso).astype(np.float32)[:, None]
    pend = np.arctan(np.hypot(gx, gy))
    orient = np.arctan2(-gx, gy)
    hs = np.sin(ALT) * np.cos(pend) + np.cos(ALT) * np.sin(pend) * np.cos(AZ - orient)
    np.clip(hs, 0, 1, out=hs)
    plano = math.sin(ALT)  # lo que da un terreno plano: ni sombra ni luz
    sombra = np.clip((plano - hs) / plano, 0, 1)
    rgba = np.zeros(M.shape + (4,), dtype=np.uint8)
    # Color fijo (gris oscuro) y todo el dibujo en el alfa: comprime mucho mejor.
    # Las laderas al sol quedan sin tapar; las de sombra se oscurecen.
    rgba[..., :3] = 40
    rgba[..., 3] = (sombra * SOMBRA_MAX).astype(np.uint8)
    rgba[M <= 0, 3] = 0
    return rgba


def teselas(rgba, la_norte, lo_oeste, caja):
    salida, total = {}, 0
    for z in range(Z_MIN, Z_MAX + 1):
        n = 2 ** z
        tx0 = math.floor((caja["w"] + 180) / 360 * n)
        tx1 = math.ceil((caja["e"] + 180) / 360 * n)
        ty0 = math.floor(merc_y(caja["n"]) * n)
        ty1 = math.ceil(merc_y(caja["s"]) * n)
        W, H = (tx1 - tx0) * 256, (ty1 - ty0) * 256
        lons = (tx0 * 256 + np.arange(W) + 0.5) / (n * 256) * 360 - 180
        lats = np.array([merc_lat((ty0 * 256 + k + 0.5) / (n * 256)) for k in range(H)])
        cols = np.clip(((lons - lo_oeste) * PX_GRADO).astype(np.int64), 0, rgba.shape[1] - 1)
        filas = np.clip(((la_norte - lats) * PX_GRADO).astype(np.int64), 0, rgba.shape[0] - 1)
        img = rgba[np.ix_(filas, cols)].copy()
        # Borde que se desvanece (y nada fuera de la caja).
        dx = np.minimum(lons - caja["w"], caja["e"] - lons)
        dy = np.minimum(lats - caja["s"], caja["n"] - lats)
        f = np.clip(np.minimum(dx[None, :], dy[:, None]) / DESVANECE_GRADOS, 0, 1)
        img[..., 3] = (img[..., 3] * f).astype(np.uint8)
        im = Image.fromarray(img, "RGBA")
        emitidas = 0
        for iy in range(ty1 - ty0):
            for ix in range(tx1 - tx0):
                c = (ix * 256, iy * 256, (ix + 1) * 256, (iy + 1) * 256)
                if img[c[1]:c[3], c[0]:c[2], 3].max() < 3:
                    continue  # tesela vacía (mar o fuera de la zona): no se guarda
                buf = io.BytesIO()
                im.crop(c).save(buf, "WEBP", quality=CALIDAD, alpha_quality=50, method=6)
                b64 = base64.b64encode(buf.getvalue()).decode("ascii")
                salida[f"{z}/{tx0 + ix}/{ty0 + iy}"] = b64
                total += len(b64)
                emitidas += 1
        print(f"  z{z}: {emitidas} teselas · acumulado {total / 1024:.0f} KB")
    return salida


def main(argv):
    if len(argv) < 3:
        print(__doc__)
        return 2
    salida, codigos = Path(argv[1]), set(argv[2:])
    caja = caja_regiones(codigos)
    print("Zona: lon %.2f..%.2f · lat %.2f..%.2f" % (caja["w"], caja["e"], caja["s"], caja["n"]))
    M, la_norte, lo_oeste = mosaico(caja)
    rgba = sombrea(M, la_norte)
    del M
    piezas = teselas(rgba, la_norte, lo_oeste, caja)
    datos = {"regiones": sorted(codigos), "zmin": Z_MIN, "zmax": Z_MAX,
             "caja": [round(caja[k], 3) for k in ("w", "s", "e", "n")],
             "atribucion": ATRIBUCION, "formato": "webp", "teselas": piezas}
    salida.write_text(json.dumps(datos, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"Listo: {salida} · {len(piezas)} teselas · {salida.stat().st_size / 1024:.0f} KB")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))

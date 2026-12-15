"""Pruebas de la capa de lugares (Tarea 2).

- Convertidor: se arma un shapefile chico de mentira dentro de un zip y se procesa.
- Datos reales: si existe datos/procesados/lugares.geojson, cada lugar debe tener
  nombre, región y un polígono válido.
"""

import json
import math
import struct
import sys
import zipfile
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import procesar_snaspe as ps  # noqa: E402
import validar_lugares as vl  # noqa: E402

PRJ_UTM19S = (
    'PROJCS["WGS_1984_UTM_Zone_19S",GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",'
    'SPHEROID["WGS_1984",6378137.0,298.257223563]],PRIMEM["Greenwich",0.0],'
    'UNIT["Degree",0.0174532925199433]],PROJECTION["Transverse_Mercator"],'
    'PARAMETER["False_Easting",500000.0],PARAMETER["False_Northing",10000000.0],'
    'PARAMETER["Central_Meridian",-69.0],PARAMETER["Scale_Factor",0.9996],'
    'PARAMETER["Latitude_Of_Origin",0.0],UNIT["Meter",1.0]]'
)
PRJ_GEO = (
    'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]],'
    'PRIMEM["Greenwich",0.0],UNIT["Degree",0.0174532925199433]]'
)


# ---------------------------------------------------------------------------
# Shapefile de mentira
# ---------------------------------------------------------------------------

def _shp(registros_partes):
    cuerpo = b""
    for i, partes in enumerate(registros_partes, start=1):
        pts = [p for parte in partes for p in parte]
        inicios, n = [], 0
        for parte in partes:
            inicios.append(n)
            n += len(parte)
        xs, ys = [p[0] for p in pts], [p[1] for p in pts]
        c = struct.pack("<i4d2i", 5, min(xs), min(ys), max(xs), max(ys), len(partes), len(pts))
        c += struct.pack(f"<{len(inicios)}i", *inicios)
        c += b"".join(struct.pack("<2d", *p) for p in pts)
        cuerpo += struct.pack(">2i", i, len(c) // 2) + c
    cab = struct.pack(">7i", 9994, 0, 0, 0, 0, 0, (100 + len(cuerpo)) // 2)
    cab += struct.pack("<2i4d4d", 1000, 5, 0, 0, 0, 0, 0, 0, 0, 0)
    return cab + cuerpo


def _dbf(campos, filas, cod="latin-1"):
    defs = b""
    for nombre, tipo, largo in campos:
        defs += nombre.encode().ljust(11, b"\x00") + tipo.encode() + b"\x00" * 4
        defs += bytes([largo, 1 if tipo == "N" else 0]) + b"\x00" * 14
    largo_reg = 1 + sum(c[2] for c in campos)
    cab = struct.pack("<B3BIHH20x", 3, 126, 1, 1, len(filas), 32 + len(defs) + 1, largo_reg)
    cuerpo = b""
    for fila in filas:
        cuerpo += b" "
        for (nombre, tipo, largo), valor in zip(campos, fila):
            txt = ("" if valor is None else str(valor)).encode(cod)
            cuerpo += txt.rjust(largo) if tipo == "N" else txt.ljust(largo)
    return cab + defs + b"\x0d" + cuerpo + b"\x1a"


def _zip(ruta, partes, filas, campos, prj=PRJ_UTM19S):
    with zipfile.ZipFile(ruta, "w") as z:
        z.writestr("Snaspe/Snaspe.shp", _shp(partes))
        z.writestr("Snaspe/Snaspe.dbf", _dbf(campos, filas))
        z.writestr("Snaspe/Snaspe.prj", prj)
    return ruta


def _cuadrado(cx, cy, r, horario=True):
    a = [(cx - r, cy - r), (cx - r, cy + r), (cx + r, cy + r), (cx + r, cy - r), (cx - r, cy - r)]
    return a if horario else a[::-1]


def _circulo_ondulado(cx, cy, r, n=2000):
    # Horario (como exige el shapefile), con ondas chicas que la simplificación debe borrar
    return [
        (cx + (r + 3 * math.sin(40 * t)) * math.cos(-t), cy + (r + 3 * math.sin(40 * t)) * math.sin(-t))
        for t in (2 * math.pi * i / n for i in range(n + 1))
    ]


def _forma_c(cx, cy, r):
    # "C" en sentido horario: el centroide queda en el hueco de la C
    a = [
        (cx - r, cy - r), (cx - r, cy + r), (cx + r, cy + r), (cx + r, cy + r / 2),
        (cx - r / 2, cy + r / 2), (cx - r / 2, cy - r / 2), (cx + r, cy - r / 2),
        (cx + r, cy - r), (cx - r, cy - r),
    ]
    return a


CAMPOS = [("NOMBRE", "C", 60), ("CATEGORIA", "C", 30), ("REGION", "C", 40), ("HECTAREAS", "N", 12)]


@pytest.fixture
def zip_prueba(tmp_path):
    partes = [
        # Parque con un agujero (el agujero va antihorario)
        [_cuadrado(300000, 6350000, 5000), _cuadrado(300000, 6350000, 1000, horario=False)],
        # Segundo trozo del mismo parque (una isla), en otra fila
        [_cuadrado(320000, 6350000, 2000)],
        # Monumento con forma de C
        [_forma_c(380000, 6280000, 3000)],
        # Reserva con borde muy detallado
        [_circulo_ondulado(250000, 4000000, 8000)],
    ]
    filas = [
        ["PARQUE NACIONAL LA PRUEBA", "Parque Nacional", "REGIÓN DE VALPARAÍSO", 9600.0],
        ["PARQUE NACIONAL LA PRUEBA", "Parque Nacional", "REGIÓN METROPOLITANA", 1600.0],
        ["El Morado", "Monumento Natural", "Región Metropolitana", 1500.0],
        ["Laguna Ondulada", "Reserva Nacional", "Región de Magallanes", None],
    ]
    return _zip(tmp_path / "Snaspe.zip", partes, filas, CAMPOS)


# ---------------------------------------------------------------------------
# Convertidor
# ---------------------------------------------------------------------------

def test_utm_19s_coincide_con_pyproj():
    inv = ps.crear_transformador(PRJ_UTM19S)
    # Valores de referencia calculados con pyproj (EPSG:32719 → EPSG:4326)
    casos = [
        ((345000, 6300000), (-70.66725473254954, -33.42818699872303)),
        ((500000, 6000000), (-69.0, -36.14471809881776)),
        ((250000, 4000000), (-72.8227996259796, -54.08735633752043)),
        ((700000, 7900000), (-67.10023233969662, -18.982771612515812)),
    ]
    for (x, y), (lon, lat) in casos:
        got = inv(x, y)
        assert got[0] == pytest.approx(lon, abs=1e-7)  # ~1 cm
        assert got[1] == pytest.approx(lat, abs=1e-7)


def test_proyecciones_no_soportadas():
    assert ps.crear_transformador(PRJ_GEO)(-70.5, -33.2) == (-70.5, -33.2)
    with pytest.raises(ValueError, match="datum antiguo"):
        ps.crear_transformador(PRJ_UTM19S.replace("D_WGS_1984", "D_Provisional_S_American_1956"))


def test_convierte_y_pasa_el_validador(zip_prueba):
    col, avisos = ps.procesar(zip_prueba)
    assert vl.validar(col) == []
    por_id = {f["id"]: f for f in col["features"]}
    assert set(por_id) == {
        "parque-nacional-la-prueba", "monumento-natural-el-morado", "reserva-nacional-laguna-ondulada"
    }

    parque = por_id["parque-nacional-la-prueba"]
    p = parque["properties"]
    assert p["nombre"] == "Parque Nacional La Prueba"
    assert p["tipo"] == "parque"
    assert p["region"] == "Región de Valparaíso, Región Metropolitana"
    assert p["superficie_ha"] == 11200.0
    # 10x10 km - 2x2 km + 4x4 km = 112 km² = 11.200 ha (con la deformación de UTM ~0,1 %)
    assert p["superficie_calculada_ha"] == pytest.approx(11200, rel=0.01)
    assert parque["geometry"]["type"] == "MultiPolygon"
    principal = parque["geometry"]["coordinates"][0]
    assert len(principal) == 2  # conserva el agujero

    # El centro del monumento en C no cae en el hueco
    mon = por_id["monumento-natural-el-morado"]["properties"]
    assert mon["tipo"] == "monumento"
    assert mon["nombre"] == "Monumento Natural El Morado"

    # Sin superficie en la fuente: queda vacía, no se inventa
    res = por_id["reserva-nacional-laguna-ondulada"]
    assert res["properties"]["superficie_ha"] is None
    assert len(res["geometry"]["coordinates"][0]) < 300  # 2001 puntos simplificados
    assert avisos == []


def test_main_escribe_archivo(zip_prueba, tmp_path):
    salida = tmp_path / "lugares.geojson"
    assert ps.main(["--entrada", str(zip_prueba), "--salida", str(salida)]) == 0
    assert vl.main(["x", str(salida)]) == 0


def test_campo_region_ausente_avisa(tmp_path):
    campos = [("Nombre", "C", 40), ("Categoria", "C", 30)]
    z = _zip(tmp_path / "s.zip", [[_cuadrado(300000, 6350000, 5000)]], [["Lago X", "Reserva Nacional"]], campos)
    col, avisos = ps.procesar(z)
    assert col["features"][0]["properties"]["region"] is None
    assert any("región" in a or "region" in a for a in avisos)
    assert any("sin región" in e for e in vl.validar(col))


def test_nombres():
    assert ps.nombre_bonito("PARQUE NACIONAL TORRES DEL PAINE") == "Parque Nacional Torres del Paine"
    assert ps.nombre_bonito("RESERVA NACIONAL LAS CHINCHILLAS") == "Reserva Nacional Las Chinchillas"
    assert ps.nombre_bonito("Lauca") == "Lauca"
    assert ps.nombre_completo("Lauca", "parque") == "Parque Nacional Lauca"
    assert ps.nombre_completo("Parque Nacional Lauca", "parque") == "Parque Nacional Lauca"
    assert ps.tipo_de("", "Monumento Natural La Portada") == "monumento"


def test_elegir_campos():
    c = ps.elegir_campos(["OBJECTID", "Nombre", "Categoria", "Region", "Sup_ha"])
    assert c == {"nombre": "Nombre", "categoria": "Categoria", "region": "Region", "superficie": "Sup_ha"}


# ---------------------------------------------------------------------------
# Validador
# ---------------------------------------------------------------------------

def _col(coords, **props):
    base = {"id": "x", "nombre": "X", "tipo": "parque", "region": "Aysén", "centro": [-72.5, -45.5]}
    base.update(props)
    return {"type": "FeatureCollection", "features": [
        {"type": "Feature", "properties": base, "geometry": {"type": "Polygon", "coordinates": coords}}
    ]}


CUADRADO = [[[-73, -46], [-72, -46], [-72, -45], [-73, -45], [-73, -46]]]


def test_validador_acepta_bueno():
    assert vl.validar(_col(CUADRADO)) == []


def test_validador_rechaza_corbata():
    corbata = [[[-73, -46], [-72, -45], [-72, -46], [-73, -45], [-73, -46]]]
    assert any("inválido" in e for e in vl.validar(_col(corbata)))


def test_validador_rechaza_sin_region_y_centro_fuera():
    errores = vl.validar(_col(CUADRADO, region="", centro=[-70, -30]))
    assert any("sin región" in e for e in errores)
    assert any("centro cae fuera" in e for e in errores)


def test_validador_rechaza_anillo_abierto():
    abierto = [[[-73, -46], [-72, -46], [-72, -45], [-73, -45]]]
    assert vl.validar(_col(abierto))


# ---------------------------------------------------------------------------
# Datos reales
# ---------------------------------------------------------------------------

@pytest.mark.skipif(not ps.SALIDA.exists(), reason="Aún no se genera datos/procesados/lugares.geojson")
def test_lugares_reales_tienen_nombre_region_y_poligono_valido():
    datos = json.loads(ps.SALIDA.read_text(encoding="utf-8"))
    errores = vl.validar(datos)
    assert errores == [], "\n".join(errores[:30])


def test_web_mercator():
    prj = ('PROJCS["WGS_1984_Web_Mercator_Auxiliary_Sphere",GEOGCS["GCS_WGS_1984",'
           'DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137.0,298.257223563]]],'
           'PROJECTION["Mercator_Auxiliary_Sphere"],UNIT["Meter",1.0]]')
    t = ps.crear_transformador(prj)
    lon, lat = t(0.0, 0.0)
    assert abs(lon) < 1e-9 and abs(lat) < 1e-9
    # Santiago aprox. (-70.65, -33.45) en EPSG:3857
    lon, lat = t(-7864722.0, -3955187.4)
    assert abs(lon + 70.65) < 0.01 and abs(lat + 33.45) < 0.01


def test_abreviaturas_y_regiones():
    assert ps.nombre_completo("P.N.Alerce Costero", "parque") == "Parque Nacional Alerce Costero"
    assert ps.nombre_completo("R.N. El Yali", "reserva") == "Reserva Nacional El Yali"
    assert ps.nombre_completo("M.N.La Portada", "monumento") == "Monumento Natural La Portada"
    assert ps.region_oficial("Región de la Araucania") == "Región de La Araucanía"
    assert ps.region_oficial("Región del Bío-Bío, Región de Ñuble") == "Región del Biobío, Región de Ñuble"

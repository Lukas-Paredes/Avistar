import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "herramientas"))
import mapa_base_chile as mb  # noqa: E402


def cuadrado(x, y, lado):
    return [[x, y], [x + lado, y], [x + lado, y + lado], [x, y + lado], [x, y]]


def test_simplificar_quita_puntos_alineados():
    linea = [[0, 0], [0.001, 0], [0.002, 0], [1, 0]]
    assert mb.simplificar(linea, 0.01) == [[0, 0], [1, 0]]


def test_islotes_muy_chicos_se_descartan():
    geom = {"type": "Polygon", "coordinates": [cuadrado(-72, -40, 0.001)]}
    assert mb.limpiar_geometria(geom) is None
    geom = {"type": "Polygon", "coordinates": [cuadrado(-72, -40, 0.5)]}
    assert mb.limpiar_geometria(geom)["type"] == "MultiPolygon"


def test_armar_filtra_chile_vecinos_y_lagos_cercanos():
    regiones = {"features": [
        {"properties": {"adm0_a3": "CHL", "name": "Los Lagos", "name_es": "Los Lagos", "iso_3166_2": "CL-LL"},
         "geometry": {"type": "Polygon", "coordinates": [cuadrado(-73, -42, 1)]}},
        {"properties": {"adm0_a3": "URY", "name": "Montevideo"},
         "geometry": {"type": "Polygon", "coordinates": [cuadrado(-56, -35, 1)]}},
    ]}
    paises = {"features": [
        {"properties": {"ADM0_A3": "ARG", "NAME": "Argentina", "NAME_ES": "Argentina"},
         "geometry": {"type": "Polygon", "coordinates": [cuadrado(-70, -40, 2)]}},
        {"properties": {"ADM0_A3": "BRA", "NAME": "Brazil"},
         "geometry": {"type": "Polygon", "coordinates": [cuadrado(-50, -20, 2)]}},
    ]}
    lagos = {"features": [
        {"properties": {"name": "Lago Llanquihue"},
         "geometry": {"type": "Polygon", "coordinates": [cuadrado(-73, -41.2, 0.4)]}},
        {"properties": {"name": "Lago lejano"},
         "geometry": {"type": "Polygon", "coordinates": [cuadrado(30, 0, 0.4)]}},
    ]}
    nombres = [(f["properties"]["capa"], f["properties"]["nombre"])
               for f in mb.armar(regiones, paises, lagos)["features"]]
    assert nombres == [("region", "Los Lagos"), ("pais", "Argentina"), ("lago", "Lago Llanquihue")]


def test_archivo_procesado_es_liviano_y_trae_las_16_regiones():
    ruta = RAIZ / "datos" / "procesados" / "mapa_base_chile.geojson"
    assert ruta.stat().st_size < 400_000  # va dentro de la app
    datos = json.loads(ruta.read_text(encoding="utf-8"))
    regiones = [f for f in datos["features"] if f["properties"]["capa"] == "region"]
    assert len(regiones) == 16

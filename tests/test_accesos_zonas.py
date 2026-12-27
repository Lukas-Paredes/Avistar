import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))
import accesos_zonas as az  # noqa: E402

PROCESADOS = RAIZ / "datos" / "procesados"


def test_cerrada_solo_si_es_para_todos():
    assert az.cerrada([{"access_type": "denied", "when": None}])
    assert az.cerrada([{"access_type": "allowed", "when": {"recognized": ["as_private"]}}])
    assert not az.cerrada([{"access_type": "denied", "when": {"heading": "backward"}}])
    assert not az.cerrada(None)


def test_separar_deja_puntos_a_250_m():
    assert az.separar([(-73.0, -41.0), (-73.0, -41.001), (-73.0, -41.01)]) == [(-73.0, -41.0), (-73.0, -41.01)]


def test_todo_humedal_tiene_un_acceso():
    zonas = json.loads((PROCESADOS / "zonas_aves.geojson").read_text(encoding="utf-8"))["features"]
    accesos = json.loads((PROCESADOS / "accesos_zonas.json").read_text(encoding="utf-8"))["zonas"]
    humedales = {f["properties"]["id"] for f in zonas if f["properties"]["tipo"] == "humedal"}
    assert humedales == set(accesos)
    for a in accesos.values():
        assert a["puntos"] and all(-76 < x < -71 and -45 < y < -37 for x, y in a["puntos"])


def test_caicaen_tiene_acceso_en_la_costanera_de_calbuco():
    """Lucas, 27 dic 2026: la app lo mandó a la otra punta de la península."""
    accesos = json.loads((PROCESADOS / "accesos_zonas.json").read_text(encoding="utf-8"))["zonas"]
    assert any(abs(x + 73.1247) < 0.003 and abs(y + 41.7789) < 0.003 for x, y in accesos["humedal-urbano-caicaen"]["puntos"])


def test_mejor_acceso_pide_varios_dias_y_es_uno_de_los_puntos():
    puntos = [[-73.0, -41.0], [-73.1, -41.0]]
    conteos = {"-73.0,-41.0": {"especies": 40, "dias": 2}, "-73.1,-41.0": {"especies": 30, "dias": 20}}
    assert az.elegir_mejor(puntos, conteos) == [-73.1, -41.0]
    assert az.elegir_mejor(puntos[:1], conteos) is None
    accesos = json.loads((PROCESADOS / "accesos_zonas.json").read_text(encoding="utf-8"))["zonas"]
    for a in accesos.values():
        assert len(a["cerca_de"]) == len(a["puntos"])
        assert a["mejor"] is None or a["mejor"]["punto"] in a["puntos"]


def test_caicaen_recomienda_la_orilla_de_caicaen():
    accesos = json.loads((PROCESADOS / "accesos_zonas.json").read_text(encoding="utf-8"))["zonas"]
    a = accesos["humedal-urbano-caicaen"]
    assert a["cerca_de"][a["puntos"].index(a["mejor"]["punto"])] == "Caicaén"

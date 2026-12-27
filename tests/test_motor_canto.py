"""El motor de cantos y la lista de clases que lee la app calzan con las aves de la app."""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(RAIZ / "herramientas"))
import motor_canto as mc  # noqa: E402

MOTOR = json.loads(mc.SALIDA.read_text(encoding="utf-8"))
AVES = {e["id"]: e for e in json.loads((mc.PROCESADOS / "especies.json").read_text(encoding="utf-8"))["especies"]}


def test_clases_en_orden_y_sin_repetir():
    origen = [c["origen"] for c in MOTOR["clases"]]
    assert origen == sorted(set(origen))
    assert origen[-1] < mc.CLASES_ORIGINALES


def test_cada_ave_de_la_app_esta_en_el_motor_o_avisada():
    con = [c["id"] for c in MOTOR["clases"] if c["tipo"] == "ave"]
    assert len(con) == len(set(con))
    assert set(con) | set(MOTOR["sin_motor"]) == set(AVES)
    assert not set(con) & set(MOTOR["sin_motor"])


def test_reconoce_casi_todas_las_habituales_del_sur():
    zona = json.loads((mc.PROCESADOS / "zona_piloto.json").read_text(encoding="utf-8"))["especies"]
    habituales = {i for i, v in zona.items() if v["clase"] == "habitual"}
    assert len(habituales & set(MOTOR["sin_motor"])) <= 6


def test_elegir_usa_sinonimos_y_separa_lo_que_no_es_ave():
    filas = [{"ix": str(i), "scientific_name": n, "taxon_group": g} for i, (n, g) in enumerate([
        ("Daptrius chimango", "Aves"), ("Corvus corax", "Aves"), ("Pleurodema thaul", "Amphibia"),
        ("Rana temporaria", "Amphibia"), ("Homo sapiens", "Mammalia"), ("Engine", "Anthropogenic")])]
    clases, faltan = mc.elegir(filas, [{"id": "milvago-chimango", "nombre_cientifico": "Milvago chimango"},
                                       {"id": "x-y", "nombre_cientifico": "X y"}], {"Pleurodema thaul"})
    assert [(c["origen"], c["tipo"]) for c in clases] == [(0, "ave"), (2, "rana"), (4, "persona"), (5, "ruido")]
    assert faltan == ["x-y"]

"""Pruebas del control de evidencia por lugar."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import verificar_lugares as vl  # noqa: E402


def m(visitas, personas, anios, recientes):
    return {"visitas": visitas, "observadores": personas, "anios": anios, "anios_recientes": recientes}


def test_clasificar():
    assert vl.clasificar(m(200, 80, 15, 6))[0] == "comprobado"
    assert vl.clasificar(m(20, 15, 8, 5))[0] == "dudoso"  # pocas visitas
    assert vl.clasificar(m(100, 50, 10, 1))[0] == "dudoso"  # nadie ha ido hace años
    assert vl.clasificar(m(5, 4, 3, 2))[0] == "sin_evidencia"
    assert vl.clasificar(m(40, 2, 3, 2))[0] == "sin_evidencia"  # casi todo de una o dos personas


def test_visitas_cuenta_registros_sin_lista():
    e = {"eventos": 10, "registros": 120, "registros_con_evento": 100}
    assert vl.visitas(e) == 30


def test_tasas_usan_listas_de_5_o_mas():
    meses = {"1": {"especies": {"1": 8, "2": 1}}}
    e = {"eventos_5_o_mas": 10, "registros": 100, "registros_con_evento": 100}
    t = vl.tasas_especies(meses, {"1": "chucao", "2": "huet"}, e)
    assert t["chucao"] == (8, 0.8) and t["huet"] == (1, 0.1)


def test_archivo_sin_coordenadas_ni_personas():
    datos = json.loads(vl.SALIDA.read_text(encoding="utf-8"))
    assert len(datos["lugares"]) == 190
    for l in datos["lugares"]:
        assert l["evidencia"] in ("comprobado", "dudoso", "sin_evidencia")
        assert not {"centro", "geometria", "recordedBy", "eventId"} & set(l)
    fuente = vl.FUENTE.read_text(encoding="utf-8")
    assert "obsr" not in fuente  # nunca códigos de observadores de eBird


def test_lugares_chicos_sin_especies_sensibles():
    import calcular_presencia as cp
    especies = json.loads(vl.ESPECIES.read_text(encoding="utf-8"))["especies"]
    sensibles = {e["id"] for e in especies if e.get("sensible")}
    datos = json.loads(vl.SALIDA.read_text(encoding="utf-8"))
    for l in datos["lugares"]:
        if l["superficie_ha"] < cp.SENSIBLE_MIN_HA:
            assert not sensibles & set(l["frecuencia_por_ave"])
            assert not sensibles & set(l["aves_seguras_ids"])

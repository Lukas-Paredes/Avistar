import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import especies as esp  # noqa: E402

LISTA = [
    {"nombre_cientifico": "Turdus falcklandii", "nombre_comun": "Zorzal",
     "familia": "Turdidae", "endemica": False, "estatus": "residente"},
    {"nombre_cientifico": "Pteroptochos megapodius", "nombre_comun": "Turca",
     "familia": "Rhinocryptidae", "endemica": True, "estatus": "residente"},
    {"nombre_cientifico": "Elaenia albiceps", "nombre_comun": "Fío-fío",
     "familia": "Tyrannidae", "endemica": False, "estatus": "visitante_estival"},
    {"nombre_cientifico": "Pelecanoides garnotii", "nombre_comun": "Yunco",
     "familia": "Procellariidae", "endemica": None, "estatus": None},
]


@pytest.mark.parametrize("lic", ["CC0", "CC0 1.0", "CC BY 4.0", "CC BY-SA 3.0", "CC-BY-SA 4.0",
                                 "Public domain", "Dominio público"])
def test_licencias_de_sonido_permitidas(lic):
    assert esp.licencia_sonido_valida(lic)


@pytest.mark.parametrize("lic", ["CC BY-NC-SA 4.0", "CC BY-NC 4.0", "CC BY-ND 4.0", "CC BY-NC-ND 2.5",
                                 "All rights reserved", "", None, "GFDL", "desconocida"])
def test_licencias_de_sonido_rechazadas(lic):
    assert not esp.licencia_sonido_valida(lic)


def test_normalizar_categoria():
    assert esp.normalizar_categoria("Vulnerable") == "VU"
    assert esp.normalizar_categoria("En Peligro Crítico") == "CR"
    assert esp.normalizar_categoria("Preocupación menor (LC)") == "LC"
    assert esp.normalizar_categoria("") is None
    assert esp.normalizar_categoria("cosa rara") is None


def test_construir_junta_fuentes_y_reglas():
    especies = esp.construir(
        LISTA,
        clasificacion_chile=[{"nombre_cientifico": "Pelecanoides garnotii",
                              "categoria": "En Peligro", "decreto": "DS 79/2018"}],
        uicn=[{"nombre_cientifico": "Turdus falcklandii", "categoria": "LC"},
              {"nombre_cientifico": "Pelecanoides garnotii", "categoria": "NT"}],
        sonidos=[
            {"nombre_cientifico": "Turdus falcklandii", "archivo": "a.ogg", "pagina": "p",
             "autor": "X", "licencia": "CC BY-NC-SA 4.0", "fecha": "2026-12-15"},
            {"nombre_cientifico": "Turdus falcklandii", "archivo": "b.ogg", "pagina": "p",
             "autor": "Y", "licencia": "CC BY-SA 4.0", "fecha": "2026-12-15"},
        ],
    )
    por_id = {e["id"]: e for e in especies}
    zorzal = por_id["turdus-falcklandii"]
    assert zorzal["sonido"]["archivo"] == "b.ogg"  # el NC se descartó
    assert zorzal["conservacion"]["uicn"] == {"categoria": "LC"}
    assert zorzal["conservacion"]["chile"] is None
    assert not zorzal["sensible"]

    yunco = por_id["pelecanoides-garnotii"]
    assert yunco["sensible"]  # EN en Chile
    assert yunco["estatus"] is None and yunco["migratoria"] is None
    assert any(f.startswith("estatus") for f in yunco["faltantes"])

    assert por_id["elaenia-albiceps"]["migratoria"] is True
    assert por_id["pteroptochos-megapodius"]["endemica"] is True
    assert all(e["meses_presente"] is None for e in especies)  # no se inventan
    assert esp.validar(especies) == []


def test_validar_detecta_problemas():
    e = esp.construir(LISTA[:1])[0]
    e["conservacion"]["chile"] = {"categoria": "VU", "decreto": None}
    e["sonido"] = {"archivo": "a", "pagina": "p", "autor": "", "licencia": "CC BY-NC 4.0", "fecha": "x"}
    e["meses_presente"] = [0, 13]
    errores = " ".join(esp.validar([e, dict(e)]))
    assert "sensible" in errores
    assert "licencia no permitida" in errores
    assert "falta 'autor'" in errores
    assert "meses_presente" in errores
    assert "id repetido" in errores


def test_nombre_vacio_solo_si_se_explica():
    e = esp.construir(LISTA[:1])[0]
    e["nombre_comun"] = None
    assert any("sin nombre común" in x for x in esp.validar([e]))
    e["faltantes"].append("nombre_comun: sin nombre en español en las fuentes")
    assert esp.validar([e]) == []


def test_archivo_real_si_existe():
    if not esp.ESPECIES.exists():
        pytest.skip("especies.json aún no se genera")
    datos = json.loads(esp.ESPECIES.read_text(encoding="utf-8"))
    assert datos["version_formato"] == esp.VERSION_FORMATO
    assert esp.validar(datos["especies"]) == []

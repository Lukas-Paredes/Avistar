"""Pruebas de humedales y zonas de OpenStreetMap (zonas_aves.geojson), de la
cuenta de aves de la zona piloto y del cuidado de especies sensibles."""

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import aves_zona_piloto as zp  # noqa: E402
import calcular_presencia as cp  # noqa: E402
import procesar_zonas_aves as pz  # noqa: E402
import validar_lugares as vl  # noqa: E402


def props(nombre, subtype="protected", clase="nature_reserve", wikidata=None, **etiquetas):
    return {"nombre": nombre, "subtype": subtype, "class": clase, "wikidata": wikidata,
            "etiquetas": etiquetas}


def test_clasificar_humedales_y_santuarios():
    assert pz.clasificar(props("Humedal Urbano Krahmer", protection_title="Humedal Urbano")) == (
        "humedal", "Humedal urbano")
    assert pz.clasificar(props("Santuario de la Naturaleza Río Cruces y Chorocamayo",
                               protection_title="Sitio Ramsar")) == ("humedal", "Sitio Ramsar")
    assert pz.clasificar(props("Santuario de la Naturaleza Valle de Cochamó")) == (
        "otro", "Santuario de la Naturaleza")
    assert pz.clasificar(props("Humedal Lepihue", subtype="wetland", clase="wetland")) == ("humedal", "Humedal")


def test_clasificar_deja_fuera_lo_que_no_corresponde():
    # Territorios indígenas, reservas de la biósfera, privados sin ficha y nombres basura.
    assert pz.clasificar(props("Espacio Costero Marino de los Pueblos Originarios Koldita",
                               clase="aboriginal_land")) is None
    assert pz.clasificar(props("Reserva de Biósfera Andina Norpatagónica", wikidata="Q1")) is None
    assert pz.clasificar(props("Fundo Rucalemu")) is None
    assert pz.clasificar(props("Parque Oncol", wikidata="Q3647893")) == ("otro", "Área protegida privada")
    assert pz.clasificar(props("sn", subtype="wetland", clase="wetland")) is None
    assert pz.clasificar(props("Chacra 7", subtype="wetland", clase="wetland")) is None


def test_sin_plural_junta_islote_e_islotes():
    assert pz.sin_plural("Monumento Natural Islote de Puñihuil") == pz.sin_plural(
        "Monumento Natural Islotes de Puñihuil")


def test_fraccion_dentro():
    grande = [[[(0, 0), (10, 0), (10, 10), (0, 10), (0, 0)]]]
    chico = [[[(1, 1), (2, 1), (2, 2), (1, 2), (1, 1)]]]
    afuera = [[[(20, 20), (21, 20), (21, 21), (20, 21), (20, 20)]]]
    assert pz.fraccion_dentro(pz.muestra(chico), grande, pz.caja(grande)) == 1
    assert pz.fraccion_dentro(pz.muestra(afuera), grande, pz.caja(grande)) == 0


def test_sensibles_no_aparecen_en_lugares_chicos(monkeypatch):
    monkeypatch.setattr(cp, "superficies", lambda: {"humedal-chico": 50, "parque-grande": 50000})
    especies = [{"id": "amenazada", "sensible": True}, {"id": "comun", "sensible": False}]
    filas = [{"lugar": l, "especie": e, "porMes": ["a_veces"] * 12}
             for l in ("humedal-chico", "parque-grande") for e in ("amenazada", "comun")]
    quedan = {(f["lugar"], f["especie"]) for f in cp.sin_sensibles_en_lugares_chicos(filas, especies)}
    assert quedan == {("humedal-chico", "comun"), ("parque-grande", "amenazada"), ("parque-grande", "comun")}


def test_clase_zona_piloto():
    assert zp.clase(0, 0) is None
    assert zp.clase(500, 12) == "habitual"
    assert zp.clase(40, 2) == "ocasional"
    assert zp.clase(5, 4) == "ocasional"
    assert zp.clase(3, 1) == "rareza"


@pytest.mark.skipif(not pz.SALIDA.exists(), reason="Aún no se genera zonas_aves.geojson")
def test_zonas_reales_validas_y_en_la_zona_piloto():
    datos = json.loads(pz.SALIDA.read_text(encoding="utf-8"))
    assert vl.validar(datos) == []
    assert datos["fuente"]["licencia"] == "ODbL 1.0"
    ids_snaspe = {f["properties"]["id"] for f in json.loads(pz.LUGARES.read_text(encoding="utf-8"))["features"]}
    for f in datos["features"]:
        p = f["properties"]
        assert p["region"] in pz.REGIONES.values()
        assert p["fuente"] == "OpenStreetMap" and p["osm"]
        assert p["id"] not in ids_snaspe

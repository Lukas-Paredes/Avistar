"""Pruebas de los mundos del álbum."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import armar_mundos as am  # noqa: E402


def test_tipos_de_lugar_por_nombre():
    assert "costa" in am.tipos_de_lugar({"nombre": "Humedal Marino Bahía Lenca", "tipo": "humedal", "centro": [-72.6, -41.6]})
    assert "ciudad" in am.tipos_de_lugar({"nombre": "Humedal Urbano Antiñir", "tipo": "humedal", "centro": [-73, -41.5]})
    assert "bosque" in am.tipos_de_lugar({"nombre": "Parque Nacional Alerce Andino", "tipo": "parque", "centro": [-72.6, -41.5]})
    assert "bosque" not in am.tipos_de_lugar({"nombre": "Parque Nacional Lauca", "tipo": "parque", "centro": [-69.3, -18.2]})
    assert "cordillera" in am.tipos_de_lugar({"nombre": "Parque Nacional Lauca", "tipo": "parque", "centro": [-69.3, -18.2]})


def test_ave_va_al_mundo_donde_mas_se_ve_y_marinas_solo_costa():
    lugares = [{"id": "b", "nombre": "Reserva Nacional X", "tipo": "reserva", "centro": [-72, -40]},
               {"id": "h", "nombre": "Humedal Y", "tipo": "humedal", "centro": [-72, -40]}]
    presencia = [{"lugar": "b", "especie": "a1", "porMes": ["muy_probable"] * 12},
                 {"lugar": "h", "especie": "a1", "porMes": ["a_veces"] * 2 + [None] * 10},
                 {"lugar": "h", "especie": "a2", "porMes": ["muy_probable"] * 12}]
    especies = [{"id": "a1", "familia": "Furnariidae"}, {"id": "a2", "familia": "Laridae"}, {"id": "a3", "familia": "Anatidae"}]
    d = am.calcular(lugares, presencia, especies)["especies"]
    assert d["a1"] == ["bosque"]
    assert d["a2"] == ["costa"]
    assert d["a3"] == ["humedales"]


def test_a_mano_manda():
    d = am.calcular([], [], [{"id": "z", "familia": "Anatidae"}], {"z": ["ciudad"], "_nota": "x"})["especies"]
    assert d == {"z": ["ciudad"]}

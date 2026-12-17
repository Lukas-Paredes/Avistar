"""Pruebas de la regla que decide qué lugares muestra la app."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import seleccionar_lugares as sl  # noqa: E402


def cuadrado(lon, lat, lado=0.01):
    return {"type": "Polygon", "coordinates": [[[lon, lat], [lon + lado, lat], [lon + lado, lat + lado],
                                                [lon, lat + lado], [lon, lat]]]}


def lugar(id_, origen="osm", ha=100, registros=1000, frecuentes=60, meses=12, centro=(-73.0, -40.0)):
    return {"id": id_, "nombre": id_, "region": "Región de Los Ríos", "origen": origen, "tipo": "humedal",
            "superficie_ha": ha, "centro": list(centro), "geometria": cuadrado(*centro),
            "registros": registros, "especies": frecuentes + 10, "especies_frecuentes": frecuentes,
            "meses_con_datos": meses}


def test_humedal_chico_o_con_pocos_datos_queda_oculto():
    assert sl.pasa_regla(lugar("a"))[0]
    assert not sl.pasa_regla(lugar("b", ha=2))[0]
    assert not sl.pasa_regla(lugar("c", registros=100))[0]
    assert not sl.pasa_regla(lugar("d", frecuentes=20))[0]
    assert not sl.pasa_regla(lugar("e", meses=5))[0]
    assert sl.pasa_regla(lugar("f", registros=0)) == (False, "Sin registros de aves con licencia abierta")


def test_parques_del_estado_tienen_regla_mas_suave():
    # Un parque nacional grande con pocas visitas igual se muestra si tiene datos.
    assert sl.pasa_regla(lugar("p", origen="snaspe", ha=40000, registros=240, frecuentes=26, meses=8))[0]
    assert not sl.pasa_regla(lugar("q", origen="snaspe", registros=13, frecuentes=0, meses=4))[0]


def test_zonas_repetidas_muestran_solo_la_mejor():
    a = lugar("grande", frecuentes=100, centro=(-73.0, -40.0))
    b = lugar("vecino", frecuentes=60, centro=(-73.01, -40.01))  # ~1,4 km
    c = lugar("lejos", frecuentes=60, centro=(-72.0, -40.0))
    snaspe = lugar("parque", origen="snaspe", frecuentes=30, centro=(-73.0, -40.0))
    out = {l["id"]: l for l in sl.seleccionar([a, b, c, snaspe], {})}
    assert out["grande"]["mostrar"] and out["lejos"]["mostrar"] and out["parque"]["mostrar"]
    assert not out["vecino"]["mostrar"] and "grande" in out["vecino"]["motivo"]


def test_curaduria_a_mano_y_destacados():
    a, b = lugar("a"), lugar("b", ha=2, centro=(-72.0, -41.0))
    cur = {"destacados": {"Región de Los Ríos": ["a", "b"]}, "mostrar": {"b": "porque sí"}, "ocultar": {}}
    out = {l["id"]: l for l in sl.seleccionar([a, b], cur)}
    assert out["b"]["mostrar"] and out["b"]["motivo"].startswith("Mostrado a mano")
    assert out["a"]["destacado"] and out["b"]["destacado"]
    cur = {"destacados": {"Región de Los Ríos": ["a"]}, "ocultar": {"a": "cerrado"}}
    out = {l["id"]: l for l in sl.seleccionar([lugar("a")], cur)}
    assert not out["a"]["mostrar"] and not out["a"]["destacado"]


def test_subzonas_de_los_lagos():
    assert sl.subzona("Región de Los Ríos", [-73.2, -39.8]) is None
    assert sl.subzona(sl.LOS_LAGOS, [-73.79, -41.885]) == "Chiloé"  # Pudeto, Ancud
    assert sl.subzona(sl.LOS_LAGOS, [-74.093, -43.256]) == "Chiloé"  # Tantauco
    assert sl.subzona(sl.LOS_LAGOS, [-73.454, -41.79]) == "Llanquihue y Osorno"  # Pargua, continente
    assert sl.subzona(sl.LOS_LAGOS, [-72.347, -42.665]) == "Patagonia Verde"  # Pumalín


def test_archivo_generado_es_coherente():
    datos = json.loads(sl.SALIDA.read_text(encoding="utf-8"))
    filas = datos["lugares"]
    ids = [f["lugar"] for f in filas]
    assert len(ids) == len(set(ids))
    capas = set()
    for capa, _, _ in sl.CAPAS:
        capas |= {f["properties"]["id"] for f in json.loads(capa.read_text(encoding="utf-8"))["features"]}
    assert set(ids) == capas  # un registro por cada lugar de las dos capas
    for f in filas:
        assert set(f) == set(sl.CAMPOS)
        assert f["motivo"]
        assert not f["destacado"] or f["mostrar"]
        assert "centro" not in f and "geometria" not in f  # nada de coordenadas
    por_id = {f["lugar"]: f for f in filas}
    assert por_id["parque-nacional-conguillio"]["destacado"]
    assert por_id["parque-nacional-chiloe"]["subzona"] == "Chiloé"
    assert not por_id["humedal-boyeco"]["mostrar"]


def con_evidencia(l, nivel="comprobado", seguras=15):
    l.update({"evidencia": nivel, "motivo_evidencia": "Pocos datos: 9 visitas" if nivel != "comprobado" else "ok",
              "aves_seguras": seguras, "visitas": 50, "observadores": 20})
    return l


def test_con_evidencia_se_pide_lugar_comprobado():
    # Un humedal comprobado con 30 especies frecuentes ahora se muestra (antes pedía 50).
    assert sl.pasa_regla(con_evidencia(lugar("a", frecuentes=30, registros=300)))[0]
    assert not sl.pasa_regla(con_evidencia(lugar("b"), "dudoso"))[0]
    assert not sl.pasa_regla(con_evidencia(lugar("c"), "sin_evidencia"))[0]
    assert not sl.pasa_regla(con_evidencia(lugar("d", ha=5)))[0]
    assert not sl.pasa_regla(con_evidencia(lugar("e"), seguras=3))[0]
    # Parque del Estado dudoso: se muestra, avisando que la lista es aproximada.
    ok, motivo = sl.pasa_regla(con_evidencia(lugar("p", origen="snaspe", frecuentes=25, meses=8), "dudoso"))
    assert ok and "aproximada" in motivo
    assert not sl.pasa_regla(con_evidencia(lugar("q", origen="snaspe"), "sin_evidencia"))[0]


def test_destacado_dudoso_pierde_la_vitrina():
    p = con_evidencia(lugar("p", origen="snaspe", frecuentes=25, meses=8), "dudoso")
    out = sl.seleccionar([p], {"destacados": {"Región de Los Ríos": ["p"]}})
    assert out[0]["mostrar"] and not out[0]["destacado"]
    assert sl.puntaje(p) == 0

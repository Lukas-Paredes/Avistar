import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import descargar_fotos as df  # noqa: E402
import fichas_lugares as fl  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent


def test_clave_sin_tildes_ni_mayusculas():
    assert fl.clave("Parque Nacional Conguillío") == fl.clave("parque nacional conguillio")


def test_descripcion_no_corta_oraciones():
    texto = "Primera oración. " * 100
    corta = fl.descripcion_corta(texto)
    assert len(corta) <= fl.MAX_CARACTERES
    assert corta.endswith(".")


def test_elemento_por_nombre_y_a_mano():
    items = {
        "http://www.wikidata.org/entity/Q1": {"nombres": {"Parque nacional Conguillío"}, "imagenes": [],
                                              "categoria": None, "articulo": None},
        "http://www.wikidata.org/entity/Q239518": {"nombres": {"Parque Pumalín Douglas Tompkins"},
                                                   "imagenes": [], "categoria": None, "articulo": None},
    }
    assert fl.elemento_de({"id": "x", "nombre": "Parque Nacional Conguillio"}, items)[0].endswith("Q1")
    assert fl.elemento_de({"id": "parque-pumalin", "nombre": "Parque Pumalín"}, items)[0].endswith("Q239518")
    assert fl.elemento_de({"id": "y", "nombre": "Otro lugar"}, items) is None


def test_filtro_de_lugares_no_saca_nombres_con_muerta():
    info = {"codigo": "200", "licencias": ["CC BY 4.0"], "atribucion": [], "autor": "Ana",
            "categorias": ["China Muerta National Reserve"], "coordenadas": True}
    assert df.revisar_commons("File:Reserva China Muerta.jpg", info, False, excluir=fl.EXCLUIR)[0] is not None
    info["categorias"] = ["Maps of Chile"]
    assert df.revisar_commons("File:Reserva.jpg", info, False, excluir=fl.EXCLUIR)[0] is None


def test_archivo_real_si_existe():
    ruta = RAIZ / "datos" / "procesados" / "lugares_fichas.json"
    if not ruta.exists():
        return
    fichas = json.loads(ruta.read_text(encoding="utf-8"))
    ids = {f["properties"]["id"] for f in json.loads(
        (RAIZ / "datos" / "procesados" / "lugares.geojson").read_text(encoding="utf-8"))["features"]}
    for f in fichas:
        assert f["lugar"] in ids
        if f["foto"]:
            assert (RAIZ / "datos" / "procesados" / f["foto"]["archivo"]).exists()
            assert f["foto"]["autor"] and f["foto"]["pagina"]
            assert df.licencia_sonido_valida(f["foto"]["licencia"].replace("Dominio público", "Public domain"))
        if f["descripcion"]:
            assert f["descripcion"]["licencia"] == "CC BY-SA 4.0"
            assert f["descripcion"]["url"].startswith("https://es.wikipedia.org/")
            assert f["descripcion"]["texto"]

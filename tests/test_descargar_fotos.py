import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import descargar_fotos as df  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent

PAGINA = """
<script>"wgPageName":"File:Turdus_falcklandii.jpg","wgCategories":["CC-BY-SA-4.0","Turdus falcklandii"]</script>
<table><tr><td id="fileinfotpl&#95;aut" class="fileinfo-paramfield">Author</td>
<td><a href="/wiki/User:X">Ana P&#233;rez</a></td></tr></table>
<span class="licensetpl&#95;short" style="display:none;">CC BY-SA 4.0 </span>
"""


def info(**cambios):
    base = {"codigo": "200", "licencias": ["CC BY 4.0"], "atribucion": [], "autor": "Ana Pérez",
            "categorias": ["Turdus falcklandii"], "coordenadas": False}
    base.update(cambios)
    return base


def test_lee_pagina_commons():
    i = df.leer_pagina_commons(PAGINA)
    assert i["licencias"] == ["CC BY-SA 4.0"]
    assert i["autor"] == "Ana Pérez"
    assert i["categorias"] == ["CC-BY-SA-4.0", "Turdus falcklandii"]
    assert not i["coordenadas"]


@pytest.mark.parametrize("corta,esperado", [
    ("CC BY-SA 4.0", "CC BY-SA 4.0"), ("CC BY 2.0", "CC BY 2.0"), ("CC0", "CC0 1.0"),
    ("Public domain", "Dominio público"), ("CC BY-SA 3.0 de", "CC BY-SA 3.0"),
])
def test_normalizar_licencia(corta, esperado):
    assert df.normalizar_licencia(corta) == esperado


def test_foto_buena_pasa():
    foto, motivo = df.revisar_commons("File:Zorzal.jpg", info(), sensible=False)
    assert motivo == "ok" and foto["licencia"] == "CC BY 4.0" and foto["autor"] == "Ana Pérez"
    assert foto["original"].startswith("https://thumb.wikimedia.org/")


@pytest.mark.parametrize("licencias", [["CC BY-NC 4.0"], ["CC BY-ND 4.0"], ["GFDL 1.2"], [],
                                       ["CC BY-NC-SA 2.0"]])
def test_licencias_malas_no_pasan(licencias):
    assert df.revisar_commons("File:Zorzal.jpg", info(licencias=licencias), False)[0] is None


def test_doble_licencia_usa_la_mas_libre():
    foto, _ = df.revisar_commons("File:Zorzal.jpg", info(licencias=["GFDL", "CC BY-SA 3.0", "CC BY 2.0"]), False)
    assert foto["licencia"] == "CC BY 2.0"


@pytest.mark.parametrize("titulo,cats", [
    ("File:Zorzal en el nido.jpg", []), ("File:Zorzal nest.jpg", []),
    ("File:Zorzal.jpg", ["Turdus falcklandii nests"]), ("File:Zorzal.jpg", ["Eggs of Turdus"]),
    ("File:Zorzal.jpg", ["Bird illustrations by Joseph Smit"]), ("File:Zorzal.jpg", ["Dead birds"]),
    ("File:Zorzal.jpg", ["Museum specimens"]), ("File:Zorzal.svg", []),
    ("File:Zorzal.jpg", ["Deletion requests December 2026"]),
    ("File:Zorzal.jpg", ["Flickr review needed"]),
])
def test_fotos_excluidas(titulo, cats):
    assert df.revisar_commons(titulo, info(categorias=cats), False)[0] is None


def test_categorias_de_mantenimiento_no_excluyen():
    cats = ["Files with coordinates missing SDC location of creation", "Unidentified fish as animal prey"]
    assert df.revisar_commons("File:Zorzal.jpg", info(categorias=cats), False)[0] is not None


@pytest.mark.parametrize("autor", [None, "", "Unknown author",
                                   "No machine-readable author provided. X assumed (based on copyright claims)."])
def test_sin_autor_no_pasa(autor):
    assert df.revisar_commons("File:Zorzal.jpg", info(autor=autor), False)[0] is None


def test_atribucion_se_limpia():
    texto = "© Hans Hillewaert You are free: to share – to copy ..."
    assert df.limpiar_atribucion(texto) == "Hans Hillewaert"
    assert df.limpiar_atribucion("Jason Quinn ( talk )") == "Jason Quinn"


def test_sensible_con_coordenadas_no_pasa():
    assert df.revisar_commons("File:Zorzal.jpg", info(coordenadas=True), sensible=True)[0] is None
    assert df.revisar_commons("File:Zorzal.jpg", info(coordenadas=True), sensible=False)[0] is not None


@pytest.mark.parametrize("url,esperado", [
    ("http://creativecommons.org/publicdomain/zero/1.0/", "CC0 1.0"),
    ("http://creativecommons.org/licenses/by/4.0/", "CC BY 4.0"),
    ("https://creativecommons.org/licenses/by-sa/4.0/legalcode", "CC BY-SA 4.0"),
    ("http://creativecommons.org/licenses/by-nc/4.0/", None),
    ("http://creativecommons.org/licenses/by-nd/4.0/", None),
    ("http://creativecommons.org/licenses/by-nc-sa/4.0/", None),
    (None, None),
])
def test_licencia_url(url, esperado):
    assert df.licencia_url(url) == esperado


def test_gbif_elige_la_primera_permitida():
    candidatos = [
        {"license": "http://creativecommons.org/licenses/by-nc/4.0/", "rightsHolder": "A",
         "identifier": "https://inaturalist-open-data.s3.amazonaws.com/photos/1/original.jpg"},
        {"license": "http://creativecommons.org/licenses/by/4.0/", "rightsHolder": "",
         "identifier": "https://inaturalist-open-data.s3.amazonaws.com/photos/2/original.jpg"},
        {"license": "http://creativecommons.org/licenses/by/4.0/", "rightsHolder": "B",
         "identifier": "https://inaturalist-open-data.s3.amazonaws.com/photos/3/original.jpg",
         "references": "https://www.inaturalist.org/photos/3"},
    ]
    foto, _ = df.elegir_gbif({}, candidatos)
    assert foto["autor"] == "B" and foto["licencia"] == "CC BY 4.0"
    assert foto["original"].endswith("/photos/3/large.jpg")


def test_achicar_quita_metadatos(tmp_path):
    from PIL import Image
    import io
    img = Image.new("RGB", (2000, 1000), "green")
    exif = Image.Exif()
    exif[0x8825] = {2: (33.0, 26.0, 0.0)}  # GPS
    b = io.BytesIO()
    img.save(b, "JPEG", exif=exif)
    destino = tmp_path / "x.webp"
    df.achicar(b.getvalue(), destino)
    with Image.open(destino) as out:
        assert max(out.size) == df.LADO_MAXIMO
        assert not out.getexif()


def test_archivo_real_si_existe():
    ruta = RAIZ / "datos" / "procesados" / "fotos.json"
    if not ruta.exists():
        pytest.skip("sin fotos.json")
    datos = json.loads(ruta.read_text(encoding="utf-8"))
    ids = {e["id"] for e in json.loads((RAIZ / "datos" / "procesados" / "especies.json")
                                        .read_text(encoding="utf-8"))["especies"]}
    for id_, f in datos["fotos"].items():
        assert id_ in ids
        assert (RAIZ / "datos" / "procesados" / f["archivo"]).exists()
        assert f["autor"] and f["pagina"] and f["fecha"]
        assert df.licencia_sonido_valida(f["licencia"].replace("Dominio público", "Public domain"))
    assert set(datos["fotos"]).isdisjoint(datos["sin_foto"])


@pytest.mark.parametrize("lic,url", [
    ("CC BY-SA 4.0", "https://creativecommons.org/licenses/by-sa/4.0/"),
    ("CC BY 2.0", "https://creativecommons.org/licenses/by/2.0/"),
    ("CC0 1.0", "https://creativecommons.org/publicdomain/zero/1.0/"),
    ("Dominio público", None),
])
def test_url_de_licencia(lic, url):
    assert df.url_de_licencia(lic) == url

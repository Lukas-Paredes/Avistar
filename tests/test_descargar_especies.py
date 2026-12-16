"""Pruebas de las partes de descargar_especies.py que no usan internet."""
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import descargar_especies as d  # noqa: E402
import especies as esp  # noqa: E402


@pytest.mark.parametrize("texto,esperado", [
    ("LC", "LC"),
    ("EN-R", "EN"),
    ("EN (V-XII); LC (XV-IV)", "EN"),
    ("VU (XV-X);\nLC (XI-XII)", "VU"),
    ("NT [Merganetta armata leucogenis];\nNT [M. a. armata]", "NT"),
    ("Taxón con presencia accidental en Chile", None),
])
def test_categoria_mma_usa_la_de_mayor_amenaza(texto, esperado):
    assert d.categoria_mma(texto) == esperado


@pytest.mark.parametrize("wikitexto,esperado", [
    ("=={{int:license-header}}==\n{{Cc-by-sa-3.0}}", "CC BY-SA 3.0"),
    ("{{self|cc-by-sa-4.0|GFDL}}", "CC BY-SA 4.0"),
    ("{{self|Cc-zero}}", "CC0 1.0"),
    ("{{PD-self}}", "Public domain"),
    ("{{cc-by-4.0}}", "CC BY 4.0"),
    ("{{cc-by-nc-sa-4.0}}", "NC/ND"),
    ("{{self|cc-by-sa-4.0|cc-by-nd-4.0}}", "NC/ND"),
    ("{{Information|author=Alguien}}", None),
])
def test_licencia_de_wikitexto(wikitexto, esperado):
    assert d.licencia_de_wikitexto(wikitexto) == esperado


def test_nc_nunca_pasa_el_filtro():
    assert not esp.licencia_sonido_valida(d.licencia_de_wikitexto("{{cc-by-nc-4.0}}"))


def test_autor_de_wikitexto():
    assert d.autor_de_wikitexto("|author=[[User:Ana|Ana Pérez]]\n") == "Ana Pérez"
    assert d.autor_de_wikitexto("|author=[https://x.org/u Juan]\n") == "Juan"
    assert d.autor_de_wikitexto("|source=x\n") is None


def test_sonido_elegido_salta_nc_y_sin_autor():
    cands = [
        {"titulo": "File:Turdus falcklandii 1.mp3", "archivo": "a", "pagina": "p",
         "autor": "X", "licencia": "NC/ND"},
        {"titulo": "File:Turdus falcklandii 2.mp3", "archivo": "b", "pagina": "p",
         "autor": None, "licencia": "CC BY 4.0"},
        {"titulo": "File:Otra especie.mp3", "archivo": "c", "pagina": "p",
         "autor": "Z", "licencia": "CC BY 4.0"},
        {"titulo": "File:Turdus falcklandii 3.mp3", "archivo": "d", "pagina": "p",
         "autor": "Y", "licencia": "CC BY-SA 4.0"},
    ]
    s = d.sonido_elegido("Turdus falcklandii", cands, "2026-12-15")
    assert s["archivo"] == "d" and s["autor"] == "Y"
    assert d.sonido_elegido("Turdus falcklandii", cands[:2], "2026-12-15") is None


def test_licencia_xc():
    assert d.licencia_xc("https://creativecommons.org/licenses/by-sa/4.0/") == "CC BY-SA 4.0"
    assert d.licencia_xc("//creativecommons.org/licenses/by-nc-sa/4.0/") == "CC BY-NC-SA 4.0"
    assert d.licencia_xc("https://creativecommons.org/publicdomain/zero/1.0/") == "CC0 1.0"


def test_sonido_xenocanto_elige_bien():
    base = {"gen": "Turdus", "sp": "falcklandii", "rec": "R", "file": "f", "url": "u",
            "type": "song", "playback-used": "no"}
    grab = [
        {**base, "id": "1", "lic": "//creativecommons.org/licenses/by-nc-sa/4.0/", "cnt": "Chile", "q": "A"},
        {**base, "id": "2", "lic": "//creativecommons.org/licenses/by-sa/4.0/", "cnt": "Chile", "q": "A",
         "playback-used": "yes"},
        {**base, "id": "3", "lic": "//creativecommons.org/licenses/by-sa/4.0/", "cnt": "Argentina", "q": "A"},
        {**base, "id": "4", "lic": "//creativecommons.org/licenses/by/4.0/", "cnt": "Chile", "q": "C",
         "file": "elegido"},
    ]
    s = d.sonido_xenocanto("Turdus falcklandii", grab, "2026-12-15")
    assert s["archivo"] == "elegido" and s["licencia"] == "CC BY 4.0"
    assert d.sonido_xenocanto("Turdus falcklandii", grab[:2], "2026-12-15") is None


def test_sonido_inaturalist_filtra_licencia_y_especie():
    base = {"archivo": "a", "pagina": "p", "autor": "X", "especie": "Mimus thenca", "pais": "CL",
            "fotos": 0, "sonidos": 1, "comentario": False}
    sonidos = [
        {**base, "licencia": "CC BY-NC 4.0"},
        {**base, "licencia": "CC BY 4.0", "especie": "Mimus saturninus"},
        {**base, "licencia": "CC BY 4.0", "pais": "AR", "archivo": "argentina"},
        {**base, "licencia": "CC0 1.0", "archivo": "chile"},
    ]
    s = d.sonido_inaturalist("Mimus thenca", sonidos, "2026-12-15")
    assert s["archivo"] == "chile" and s["licencia"] == "CC0 1.0"
    assert d.sonido_inaturalist("Mimus thenca", sonidos[:2], "2026-12-15") is None


def test_sonido_inaturalist_descarta_los_que_no_se_pueden_asegurar():
    base = {"archivo": "a", "pagina": "p", "autor": "X", "especie": "Bubo magellanicus", "pais": "CL",
            "licencia": "CC BY 4.0", "fotos": 0, "sonidos": 1, "comentario": False}
    for malo in ({"fotos": 2}, {"sonidos": 2}, {"comentario": True}):
        assert d.sonido_inaturalist("Bubo magellanicus", [{**base, **malo}], "2026-12-16") is None
    sin_revision = {k: v for k, v in base.items() if k not in ("fotos", "sonidos", "comentario")}
    assert d.sonido_inaturalist("Bubo magellanicus", [sin_revision], "2026-12-16") is None
    assert d.sonido_inaturalist("Bubo magellanicus", [base], "2026-12-16") is not None


def test_con_verificacion_solo_entra_lo_que_se_escucho():
    """docs/VERIFICACION_CANTOS.md: con veredictos, solo vale "coincide"."""
    base = {"gen": "Turdus", "sp": "falcklandii", "rec": "R", "file": "f", "type": "song",
            "playback-used": "no", "lic": "//creativecommons.org/licenses/by/4.0/", "cnt": "Chile",
            "q": "A"}
    grab = [{**base, "id": "2", "url": "u2", "file": "malo"},
            {**base, "id": "1", "url": "u1", "file": "bueno", "q": "C"}]
    ver = {"u2": "no_coincide", "u1": "coincide"}
    assert d.sonido_xenocanto("Turdus falcklandii", grab, "f", ver)["archivo"] == "bueno"
    assert d.sonido_xenocanto("Turdus falcklandii", grab, "f", {}) is None

    inat = {"archivo": "a", "pagina": "p", "autor": "X", "especie": "Bubo magellanicus",
            "pais": "CL", "licencia": "CC BY 4.0", "fotos": 0, "sonidos": 1, "comentario": False}
    # Cumple la regla de metadatos pero al escucharlo no es el ave: fuera.
    assert d.sonido_inaturalist("Bubo magellanicus", [inat], "f", verificados={"p": "dudoso"}) is None
    # Tiene fotos, pero se escuchó y sí es el ave: entra.
    con_fotos = {**inat, "pagina": "q", "fotos": 3}
    assert d.sonido_inaturalist("Bubo magellanicus", [con_fotos], "f",
                                verificados={"q": "coincide"})["pagina"] == "q"

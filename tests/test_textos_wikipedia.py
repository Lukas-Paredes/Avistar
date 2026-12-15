"""Pruebas de textos_wikipedia.py (sin internet) y del archivo que arma."""
import json
import sys
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))

import textos_wikipedia as tw  # noqa: E402

HTML = """
<html><script>RLCONF={"wgRevisionId":12345,"wgPageName":"X"}</script>
<div class="mw-content-ltr mw-parser-output" lang="es">
<table class="infobox"><tr><td><p>Ficha que no va</p></td></tr></table>
<p>El <b>chucao</b> (<i>Scelorchilus rubecula</i>) es un ave.<sup class="reference"><a>[1]</a></sup></p>
<span class="geo">-41.1; -72.3</span>
<div class="mw-heading mw-heading2"><h2 id="Descripción">Descripción</h2><span class="mw-editsection">[editar]</span></div>
<p>Mide 19&nbsp;cm .</p>
<figure><figcaption><p>Foto</p></figcaption></figure>
<div class="mw-heading mw-heading3"><h3>Canto</h3></div>
<ul><li>Fuerte y claro.</li></ul>
<div class="mw-heading mw-heading2"><h2>Referencias</h2></div>
<ol class="references"><li>Una cita</li></ol>
<p>Texto en referencias</p>
</div>
<div class="printfooter">Obtenido de</div></html>
"""


def test_extrae_resumen_y_secciones():
    x = tw.extraer(HTML)
    assert x["resumen"] == "El chucao (Scelorchilus rubecula) es un ave."
    assert x["secciones"] == [{"titulo": "Descripción", "texto": "Mide 19 cm.\n\nCanto:\n\nFuerte y claro."}]


def test_revision():
    assert tw.revision(HTML) == 12345
    assert tw.revision("<p>nada</p>") is None


def test_limpiar_quita_llamadas_a_notas():
    assert tw.limpiar("Ave [2] chica [cita requerida] .") == "Ave chica."


ARCHIVO = RAIZ / "datos" / "procesados" / "textos_wikipedia.json"


@pytest.mark.skipif(not ARCHIVO.exists(), reason="todavía no se arma")
def test_archivo_textos():
    doc = json.loads(ARCHIVO.read_text(encoding="utf-8"))
    especies = json.loads((RAIZ / "datos" / "procesados" / "especies.json").read_text(encoding="utf-8"))
    ids = [e["id"] for e in especies["especies"]]
    assert [t["id"] for t in doc["textos"]] == ids
    for t in doc["textos"]:
        w = t["wikipedia"]
        if w is None:
            assert t["faltantes"], t["id"]
            continue
        assert w["licencia"] == "CC BY-SA 4.0"
        assert w["url"].startswith("https://es.wikipedia.org/wiki/")
        assert w["historial"].startswith("https://es.wikipedia.org/w/index.php?title=")
        assert isinstance(w["revision"], int)
        assert w["fecha"] and w["autores"]
        assert isinstance(w["modificado"], bool)
        assert w["resumen"] or w["secciones"]
        for s in w["secciones"]:
            assert s["titulo"].lower() not in tw.SECCIONES_FUERA
            assert s["texto"]


def test_titulo_de_pagina():
    assert tw.titulo_de_pagina('{"wgPageName":"Ardea_ibis","x":1}') == "Ardea ibis"
    assert tw.titulo_de_pagina('{"wgPageName":"Ganso_\\u00e1ndino"}') == "Ganso ándino"
    assert tw.titulo_de_pagina("<p>nada</p>") is None

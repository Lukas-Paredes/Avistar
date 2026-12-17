"""Versión en inglés: cada ave tiene nombre en inglés y el diccionario de la app está completo."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]


def test_cada_ave_tiene_nombre_en_ingles():
    especies = json.loads((RAIZ / "datos/procesados/especies.json").read_text(encoding="utf-8"))["especies"]
    nombres = json.loads((RAIZ / "datos/procesados/nombres_ingles.json").read_text(encoding="utf-8"))
    faltan = [e["id"] for e in especies if not nombres.get(e["id"])]
    assert not faltan, faltan


def test_diccionario_sin_vacios_y_plantillas_cuadran():
    d = json.loads((RAIZ / "app/src/i18n/en.json").read_text(encoding="utf-8"))
    for es, en in d.items():
        assert en.strip(), es
        assert es.count("{x}") == en.count("{x}"), es

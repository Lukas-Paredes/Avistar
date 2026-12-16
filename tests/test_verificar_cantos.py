import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))
import verificar_cantos as v  # noqa: E402


def test_juzgar():
    ave = {"Bubo magellanicus"}
    assert v.juzgar({"Bubo magellanicus": 0.8}, ave, True)[0] == "coincide"
    # Lo más probable del audio, aunque con poca confianza.
    assert v.juzgar({"Bubo magellanicus": 0.3, "Strix rufipes": 0.2}, ave, True)[0] == "coincide"
    # Otra ave clara y la esperada ausente: no coincide (si el modelo la conoce).
    assert v.juzgar({"Strix rufipes": 0.9}, ave, True)[0] == "no_coincide"
    assert v.juzgar({"Strix rufipes": 0.9}, ave, False)[0] == "dudoso"
    assert v.juzgar({}, ave, True)[0] == "dudoso"
    assert v.juzgar({"_error": "x"}, ave, True)[0] == "dudoso"


def test_clave():
    assert v.clave("https://xeno-canto.org/250871/download") == "xc250871"
    assert v.clave("https://static.inaturalist.org/sounds/862980.m4a?1703185811") == "inat862980"


def test_cantos_en_app_estan_verificados():
    """Todo canto de especies.json pasó la verificación por oído."""
    import json
    raiz = Path(__file__).resolve().parent.parent
    ruta = raiz / "datos" / "revision" / "cantos_verificacion.json"
    if not ruta.exists():
        return
    ver = {a["pagina"]: a["veredicto"] for ave in json.loads(ruta.read_text())["aves"].values()
           for a in ave["audios"]}
    especies = json.loads((raiz / "datos" / "procesados" / "especies.json").read_text())["especies"]
    for e in especies:
        if e.get("sonido"):
            assert ver.get(e["sonido"]["pagina"]) == "coincide", e["id"]

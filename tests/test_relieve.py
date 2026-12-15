import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
RELIEVE = RAIZ / "datos" / "procesados" / "relieve.json"


def test_relieve_es_liviano_y_cubre_la_zona_piloto():
    assert RELIEVE.stat().st_size < 2_000_000  # va dentro de la app
    d = json.loads(RELIEVE.read_text(encoding="utf-8"))
    assert d["regiones"] == ["CL-AR", "CL-LL", "CL-LR"]
    assert "Copernicus" in d["atribucion"]
    w, s, e, n = d["caja"]
    assert w < -73.5 and e > -71.5 and s < -43.5 and n > -38.0


def test_teselas_dentro_de_los_zoom_declarados():
    d = json.loads(RELIEVE.read_text(encoding="utf-8"))
    assert d["teselas"]
    for clave in d["teselas"]:
        z, x, y = (int(v) for v in clave.split("/"))
        assert d["zmin"] <= z <= d["zmax"]
        assert 0 <= x < 2 ** z and 0 <= y < 2 ** z

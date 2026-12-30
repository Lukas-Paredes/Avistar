"""Las 30 aves más registradas en la zona piloto: foto, canto dentro de la app y reconocimiento."""
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
P = RAIZ / "datos" / "procesados"


def leer(ruta):
    return json.loads(ruta.read_text(encoding="utf-8"))


ESPECIES = {e["id"]: e for e in leer(P / "especies.json")["especies"]}
ZONA = leer(P / "zona_piloto.json")["especies"]
COMUNES = sorted(ZONA, key=lambda i: -ZONA[i]["registros"])[:30]
CANTOS = leer(P / "cantos.json")["cantos"]


def test_el_tiuque_es_la_mas_registrada():
    assert COMUNES[0] == "milvago-chimango"


def test_todas_tienen_foto_y_las_reconocen_los_dos_motores():
    fotos = leer(P / "fotos.json")["fotos"]
    canto = {c["id"] for c in leer(P / "motor_canto.json")["clases"] if c["tipo"] == "ave"}
    foto = set(leer(RAIZ / "app/src/datos/modeloFoto.json")["aves"])
    for i in COMUNES:
        assert (P / fotos[i]["archivo"]).exists(), i
        assert i in canto and i in foto, i


def test_cantos_dentro_de_la_app():
    """Si una de las 30 tiene canto, va dentro de la app y calza con el crédito de su ficha."""
    assert {i for i in COMUNES if ESPECIES[i]["sonido"]} == set(CANTOS)
    for i, c in CANTOS.items():
        s = ESPECIES[i]["sonido"]
        assert (c["original"], c["autor"], c["licencia"]) == (s["archivo"], s["autor"], s["licencia"]), i
        assert 20_000 < (P / c["archivo"]).stat().st_size < 260_000, i
        assert c["comprobado"]["puntaje"] >= 0.7 and c["comprobado"]["tramos"] > c["comprobado"]["otra_tramos"], i
    assert {f.stem for f in (P / "cantos").glob("*.mp3")} == set(CANTOS)

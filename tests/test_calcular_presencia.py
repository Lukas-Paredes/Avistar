import json
import math
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))
import calcular_presencia as cp  # noqa: E402


def circulo(n=2000, horario=True):
    pts = [[-71 + 0.1 * math.cos(2 * math.pi * i / n), -33 + 0.1 * math.sin(2 * math.pi * i / n)]
           for i in range(n)]
    if horario:
        pts = pts[::-1]
    return pts + [pts[0]]


def test_wkt_cabe_y_queda_antihorario():
    wkt, tol = cp.wkt_simple({"type": "Polygon", "coordinates": [circulo()]})
    assert len(wkt) <= cp.MAX_WKT and wkt.startswith("POLYGON((")
    pts = [[float(v) for v in p.split()] for p in wkt[9:-2].split(",")]
    assert cp.area_firmada(pts) > 0  # antihorario: GBIF lo lee como "adentro"


def test_wkt_multipoligono_bota_islotes_si_no_cabe():
    islote = [[-72, -34], [-72.00001, -34], [-72.00001, -34.00001], [-72, -34]]
    wkt, _ = cp.wkt_simple({"type": "MultiPolygon", "coordinates": [[circulo()], [islote]]})
    assert len(wkt) <= cp.MAX_WKT


def test_nota():
    assert cp.nota(0, 100) is None
    assert cp.nota(40, 100) == "muy_probable"
    assert cp.nota(4, 10) == "a_veces"  # proporción alta pero muy pocos registros
    assert cp.nota(10, 100) == "a_veces"
    assert cp.nota(1, 100) == "rara"
    assert cp.nota(1, 1) == "rara"


def test_presencia_une_claves_repetidas_y_no_lleva_coordenadas():
    conteos = {"parque-x": {"geometria": "POLYGON(...)", "meses": {
        str(m): {"total": 100, "especies": {"1": 50, "2": 10, "3": 5, "9": 99}} for m in range(1, 13)}}}
    filas = cp.calcular_presencia(conteos, {"1": "a", "2": "b", "3": "b"})
    assert {f["especie"] for f in filas} == {"a", "b"}
    b = next(f for f in filas if f["especie"] == "b")
    assert b["porMes"] == ["muy_probable"] * 12  # 15 de 50
    assert set(filas[0]) == {"lugar", "especie", "porMes"}


def test_meses_y_estatus():
    totales = [1000] * 12
    residente = [{"r": 20} for _ in range(12)]
    assert cp.meses_y_estatus(residente, totales, "r")[:2] == (list(range(1, 13)), "residente")
    estival = [{"e": 0 if m in (5, 6, 7, 8) else 30} for m in range(1, 13)]
    meses, estatus, _ = cp.meses_y_estatus(estival, totales, "e")
    assert estatus == "visitante_estival" and 6 not in meses
    invernal = [{"i": 0 if m in (11, 12, 1, 2) else 30} for m in range(1, 13)]
    assert cp.meses_y_estatus(invernal, totales, "i")[1] == "visitante_invernal"
    pocos = [{"p": 1} for _ in range(12)]
    meses, estatus, motivo = cp.meses_y_estatus(pocos, totales, "p")
    assert meses is None and estatus is None and motivo.startswith("meses_presente")


def test_aves_sin_especie_en_gbif_se_suman(tmp_path, monkeypatch):
    """GBIF dejó al tiuque como género "Daptrius" (Lucas, 27 dic 2026): se cuenta por el nombre original."""
    ruta = tmp_path / "nombres.json"
    ruta.write_text(json.dumps({"zonas": {"lago": {"daptrius chimango": {"1": 40, "3": 2}}}}), encoding="utf-8")
    monkeypatch.setattr(cp, "RESCATE", ruta)
    meses = {"1": {"total": 90, "especies": {"7": 10}}, "2": {"total": 5, "especies": {"7": 5}}}
    r = cp.sumar_rescate("lago", meses)
    assert r["1"]["especies"] == {"7": 10, "nombre:daptrius chimango": 40}
    assert r["2"]["especies"] == {"7": 5}
    assert meses["1"]["especies"] == {"7": 10}


def test_nombres_rescatados_existen_y_el_tiuque_es_habitual_en_el_sur():
    especies = {e["nombre_cientifico"]: e["id"] for e in json.loads(cp.ESPECIES.read_text(encoding="utf-8"))["especies"]}
    assert set(cp.SIN_ESPECIE.values()) <= set(especies)
    zona = json.loads((cp.RAIZ / "datos" / "procesados" / "zona_piloto.json").read_text(encoding="utf-8"))["especies"]
    assert zona["milvago-chimango"]["clase"] == "habitual" and zona["milvago-chimango"]["registros"] > 10000
    filas = json.loads(cp.PRESENCIA.read_text(encoding="utf-8"))
    assert sum(f["especie"] == "milvago-chimango" for f in filas) > 80

"""Pruebas de la revisión de datos: nombres chilenos, subespecies y frases quitadas."""
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))

import nombres_chile  # noqa: E402
import textos_wikipedia  # noqa: E402

ESPECIES = {e["nombre_cientifico"]: e for e in
            json.loads((RAIZ / "datos/procesados/especies.json").read_text())["especies"]}


def test_leer_anexo(tmp_path):
    html = ("<table><tr><td><i>Cinclodes</i></td><td><i><a>Cinclodes nigrofumosus</a></i></td>"
            "<td>Churrete costero <small><b>(E)</b></small></td><td>LC</td></tr>"
            "<tr><td><i>Aphrastura masafuerae</i></td><td>Rayadito de Masafuera (E-Ins)</td></tr></table>")
    ruta = tmp_path / "a.html"
    ruta.write_text(html, encoding="utf-8")
    a = nombres_chile.leer(ruta)
    assert a["Cinclodes nigrofumosus"] == {"nombre": "Churrete costero", "marcas": ["E"]}
    assert a["Aphrastura masafuerae"]["marcas"] == ["E", "Ins"]


def test_buscar_sinonimo_y_duplicado():
    a = {"Geranoaetus polyosoma": {"nombre": "Aguilucho común", "marcas": []},
         "Accipiter bicolor": {"nombre": "Peuquito", "marcas": []}}
    assert nombres_chile.buscar(a, "Buteo polyosoma")["nombre"] == "Aguilucho común"
    assert nombres_chile.buscar(a, "Accipiter bicolor") is None  # posible duplicado


def test_subespecie_no_cambia_la_especie():
    """El aguilucho de Más Afuera es una subespecie: el aguilucho común no es endémico
    ni CR, pero queda sensible."""
    e = ESPECIES["Buteo polyosoma"]
    assert e["nombre_comun"] == "Aguilucho común"
    assert e["endemica"] is False
    assert e["conservacion"]["chile"] is None
    assert e["sensible"] is True
    assert any("exsul" in f for f in e["faltantes"])
    assert ESPECIES["Cinclodes oustaleti"]["endemica"] is False


def test_nombres_chilenos_y_unicos():
    assert ESPECIES["Falco sparverius"]["nombre_comun"] == "Cernícalo"
    assert ESPECIES["Bubo magellanicus"]["nombre_comun"] == "Tucúquere"
    nombres = [e["nombre_comun"] for e in ESPECIES.values() if e["nombre_comun"]]
    assert len(nombres) == len(set(nombres))


def test_sonido_compartido_descartado():
    e = ESPECIES["Pygarrhichas albogularis"]
    assert e["sonido"]["pagina"] != "https://www.inaturalist.org/sounds/1390735"


def test_quitar_frases():
    texto = "Vive en Chile. Anida en el islote X. Come peces.\n\nOtra línea."
    nuevo, n = textos_wikipedia.quitar_frases(texto, ["islote X"])
    assert n == 1
    assert nuevo == "Vive en Chile. Come peces.\n\nOtra línea."


def test_frases_ya_quitadas():
    doc = json.loads((RAIZ / "datos/procesados/textos_wikipedia.json").read_text())
    por_id = {t["id"]: json.dumps(t["wikipedia"], ensure_ascii=False) for t in doc["textos"]}
    for f in json.loads((RAIZ / "datos/revision/textos_quitar.json").read_text())["frases"]:
        assert f["frase"] not in por_id[f["id"]], f["id"]


def test_fuera_de_chile_y_duplicados_unidos():
    for n in nombres_chile.FUERA_DE_CHILE | set(nombres_chile.UNIR):
        assert n not in ESPECIES, n
    for n in nombres_chile.UNIR.values():
        assert n in ESPECIES, n


def test_presencia_solo_con_aves_de_la_lista():
    ids = {e["id"] for e in ESPECIES.values()}
    filas = json.loads((RAIZ / "datos/procesados/presencia.json").read_text())
    assert {f["especie"] for f in filas} <= ids
    textos = json.loads((RAIZ / "datos/procesados/textos_wikipedia.json").read_text())["textos"]
    assert {t["id"] for t in textos} == ids

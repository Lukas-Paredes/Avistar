import json
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))
import armar_pajarera as p  # noqa: E402
import armar_web as w  # noqa: E402


def test_el_sql_esta_al_dia():
    assert p.SALIDA.read_text(encoding="utf-8") == p.armar(), "Corre herramientas/armar_pajarera.py"


def test_la_base_conoce_las_mismas_regiones_que_la_web():
    base = (RAIZ / "servidor" / "base.sql").read_text(encoding="utf-8")
    lista = re.search(r"region in \((.*?)\)\)", base, re.S)[1]
    assert {x.replace("''", "'") for x in re.findall(r"'((?:[^']|'')+)'", lista)} == w.REGIONES
    assert {r for _, _, r in p.lugares()} <= w.REGIONES


def test_app_y_web_usan_el_mismo_servidor():
    web = json.loads((RAIZ / "web" / "datos" / "pajarera.json").read_text(encoding="utf-8"))
    app = (RAIZ / "app" / "src" / "datos" / "galeria.ts").read_text(encoding="utf-8")
    assert re.search(r"SERVIDOR = \{ url: '(.*?)', clave: '(.*?)' \}", app).groups() == (web["url"], web["clave"])

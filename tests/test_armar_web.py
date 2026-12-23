import re
import sys
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))
import armar_web as w  # noqa: E402

LC = {"categoria": "LC"}
AVES = {
    "chucao": {"nombre_comun": "Chucao", "sensible": False, "conservacion": {"chile": LC, "uicn": LC}},
    "rara": {"nombre_comun": "Rara", "sensible": False, "conservacion": {"chile": {"categoria": "EN"}, "uicn": LC}},
}
BUENA = {"nombre": "Ana Soto", "instagram": "ana.aves", "foto": "fotos/a.jpg", "especie": "chucao",
         "donde": "Parque Nacional Alerce Andino", "permiso": "2026-12-28"}


def test_muro_acepta_una_entrada_completa():
    assert w.revisar_fotografos([BUENA], AVES) == []


@pytest.mark.parametrize("cambio", [
    {"permiso": ""}, {"permiso": "sí"}, {"instagram": "@ana"}, {"donde": "-41.5819, -72.5235"},
    {"especie": "no-existe"}, {"foto": "../secreto.jpg"}, {"especie": "rara"},
])
def test_muro_rechaza(cambio):
    assert w.revisar_fotografos([{**BUENA, **cambio}], AVES)


def test_ave_amenazada_va_solo_con_region():
    assert w.revisar_fotografos([{**BUENA, "especie": "rara", "donde": "Los Lagos"}], AVES) == []


@pytest.fixture(scope="module")
def sitio(tmp_path_factory):
    return w.armar(tmp_path_factory.mktemp("web") / "publicar")


def test_enlaces_y_archivos_existen(sitio):
    paginas = {p.name: p.read_text(encoding="utf-8") for p in sitio.glob("*.html")}
    assert {"index.html", "privacidad.html", "terminos.html"} <= set(paginas)
    for nombre, texto in paginas.items():
        assert "{{" not in texto
        for ref in re.findall(r'(?:href|src)="([^"]+)"', texto):
            if ref.startswith(("http", "mailto:")):
                continue
            archivo, _, ancla = ref.partition("#")
            destino = paginas[archivo or nombre] if (archivo or nombre).endswith(".html") else None
            assert (sitio / (archivo or nombre)).exists(), ref
            if ancla and destino and "textPath" not in ref and not re.fullmatch(r"\w+[ab]", ancla):
                assert f'id="{ancla}"' in destino, ref


def test_cambiar_la_direccion_cambia_toda_la_web(tmp_path, monkeypatch):
    """El día que se compre el dominio basta con tocar contacto.json."""
    monkeypatch.setattr(w, "leer_servidor", lambda: {"url": "https://ejemplo.supabase.co", "clave": "sb_publishable_x"})
    monkeypatch.setitem(w.CONTACTO, "instagram", "cuentanueva")
    monkeypatch.setitem(w.CONTACTO, "correo", "hola@ejemplo.cl")
    sitio = w.armar(tmp_path / "publicar")
    for archivo in [*sitio.glob("*.html"), *sitio.glob("*.js")]:
        texto = archivo.read_text(encoding="utf-8").split("<footer>")[0]
        assert "{{" not in texto and "avistar.app" not in texto, archivo.name
    assert "mailto:hola@ejemplo.cl" in (sitio / "privacidad.html").read_text(encoding="utf-8")


@pytest.fixture(scope="module")
def sitio_con_pajarera(tmp_path_factory):
    con = pytest.MonkeyPatch()
    con.setattr(w, "leer_servidor", lambda: {"url": "https://ejemplo.supabase.co", "clave": "sb_publishable_x"})
    sitio = w.armar(tmp_path_factory.mktemp("web") / "publicar")
    con.undo()
    return sitio


def test_sin_servidor_no_hay_pajarera(tmp_path, monkeypatch):
    monkeypatch.setattr(w, "leer_servidor", lambda: None)
    sitio = w.armar(tmp_path / "publicar")
    assert not (sitio / "misfotos.html").exists() and not (sitio / "pajarera.js").exists()
    assert "Avistar no tiene cuentas ni servidor propio" in (sitio / "privacidad.html").read_text(encoding="utf-8")


def test_el_album_va_antes_que_el_resto(sitio):
    portada = (sitio / "index.html").read_text(encoding="utf-8")
    partes = [portada.index(f'id="{p}"') for p in ("album", "canta", "app", "gente")]
    assert partes == sorted(partes)


def test_toda_foto_de_parque_tiene_credito(sitio):
    creditos = (sitio / "creditos.html").read_text(encoding="utf-8")
    datos = w.leer(w.WEB / "datos" / "web.json")["parques"]
    for i, nombre in datos:
        assert not (sitio / f"img/parques/{i}.webp").exists() or f"<li>{nombre}: " in creditos


def test_sin_aliados_hay_una_sola_invitacion(tmp_path):
    assert w.armar_red([], tmp_path).count("Este espacio puede ser tuyo") == 1
    assert "Guías de naturaleza</h3>" not in w.armar_red([], tmp_path)


def test_donde_verla_no_dice_lugares_de_aves_delicadas(sitio_con_pajarera):
    import json
    d = json.loads((sitio_con_pajarera / "donde.json").read_text(encoding="utf-8"))
    crudas = w.leer(w.PROCESADOS / "especies.json")
    for a in crudas["especies"] if isinstance(crudas, dict) else crudas:
        assert w.es_delicada(a) == ("meses" not in d["aves"][a["id"]]), a["id"]
    nivel, lugares = d["aves"]["scelorchilus-rubecula"]["meses"][11]
    assert nivel == 1 and 1 <= len(lugares) <= 3 and all(d["lugares"][k] for k in lugares)


def test_con_servidor_la_privacidad_lo_dice(sitio_con_pajarera):
    test_enlaces_y_archivos_existen(sitio_con_pajarera)
    privacidad = (sitio_con_pajarera / "privacidad.html").read_text(encoding="utf-8")
    assert "Supabase" in privacidad and "ni servidor propio" not in privacidad
    assert "noindex" in (sitio_con_pajarera / "revisar.html").read_text(encoding="utf-8")
    assert not (sitio_con_pajarera / "pajarera-demo.js").exists()


def test_la_web_solo_carga_lo_suyo(sitio, sitio_con_pajarera):
    for carpeta, conecta in ((sitio, "'none'"), (sitio_con_pajarera, "'self' https://ejemplo.supabase.co")):
        for p in carpeta.glob("*.html"):
            texto = p.read_text(encoding="utf-8")
            assert "script-src 'self';" in texto and f"connect-src {conecta};" in texto
            # Con esa regla, un script o un onclick escrito en la página no correría.
            assert not re.search(r"<script(?![^>]*(?:src=|application/json))|<[^>]+\son\w+=", texto), p.name


@pytest.mark.parametrize("clave", ["sb_secret_abc", "eyJhbGciOiJIUzI1NiJ9.x.y", ""])
def test_nunca_publica_una_llave_secreta(clave, tmp_path, monkeypatch):
    (tmp_path / "datos").mkdir()
    (tmp_path / "datos" / "pajarera.json").write_text(f'{{"url": "https://abc.supabase.co", "clave": "{clave}"}}')
    monkeypatch.setattr(w, "WEB", tmp_path)
    with pytest.raises(SystemExit):
        w.leer_servidor()


ALIADO = {"nombre": "Taller", "grupo": "emprendimiento", "linea": "Láminas", "foto": "aliados/a.jpg",
          "enlace": "https://www.instagram.com/taller/", "permiso": "2026-12-28"}


def test_aliado_completo_pasa():
    assert w.revisar_aliados([ALIADO]) == []


@pytest.mark.parametrize("cambio", [{"permiso": ""}, {"grupo": "otro"}, {"enlace": "javascript:alert(1)"},
                                    {"foto": "../x.jpg"}, {"linea": "x" * 101}])
def test_aliado_rechaza(cambio):
    assert w.revisar_aliados([{**ALIADO, **cambio}])


def test_aliado_sale_en_su_grupo(tmp_path, monkeypatch):
    from PIL import Image

    (tmp_path / "aliados").mkdir()
    Image.new("RGB", (900, 600)).save(tmp_path / "aliados" / "a.jpg")
    monkeypatch.setattr(w, "WEB", tmp_path)
    assert "Taller" in w.armar_aliados([ALIADO], "emprendimiento", tmp_path / "sale")
    assert "Taller" not in w.armar_aliados([ALIADO], "guia", tmp_path / "sale")
    guia = w.armar_aliados([{**ALIADO, "grupo": "guia"}], "guia", tmp_path / "sale")
    assert "Sello Guía Avistar" in guia
    aloja = w.armar_aliados([{**ALIADO, "grupo": "restaurante", "acredita": "Registro Sernatur"}], "restaurante", tmp_path / "sale")
    assert "Sello Aliado Avistar" in aloja and "Registro Sernatur" in aloja
    assert (tmp_path / "sale" / "img" / "aliados" / "a.webp").exists()

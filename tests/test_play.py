"""Ficha de Google Play: los textos caben, los gráficos miden lo que piden y no vuelven permisos problemáticos."""
import json
import re
import struct
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
PLAY = RAIZ / "docs/play"
MAXIMOS = {"Nombre": 30, "Name": 30, "Descripción corta": 80, "Short description": 80,
           "Descripción larga": 4000, "Full description": 4000}


def test_textos_de_la_tienda_caben():
    md = (PLAY / "FICHA_TIENDA.md").read_text(encoding="utf-8")
    bloques = dict(re.findall(r"### (.+?)\n\n```\n(.*?)\n```", md, re.S))
    assert set(bloques) == set(MAXIMOS)
    for titulo, texto in bloques.items():
        assert 0 < len(texto) <= MAXIMOS[titulo], (titulo, len(texto))
        assert "@@" not in texto and "pok" not in texto.lower(), titulo


def _medida_jpg(ruta):
    d = ruta.read_bytes()
    i = 2
    while i < len(d):
        marca, largo = d[i + 1], struct.unpack(">H", d[i + 2:i + 4])[0]
        if marca in (0xC0, 0xC1, 0xC2):
            alto, ancho = struct.unpack(">HH", d[i + 5:i + 9])
            return ancho, alto
        i += 2 + largo
    raise AssertionError(ruta)


def test_graficos_miden_lo_que_pide_google():
    g = PLAY / "graficos"
    icono = (g / "icono-512.png").read_bytes()
    assert struct.unpack(">II", icono[16:24]) == (512, 512) and len(icono) <= 1024 * 1024
    for lengua in ("es", "en"):
        assert _medida_jpg(g / f"destacado-{lengua}.jpg") == (1024, 500)
        capturas = sorted((g / lengua).glob("*.jpg"))
        assert 4 <= len(capturas) <= 8
        assert all(_medida_jpg(c) == (1080, 1920) for c in capturas)


def test_permisos_que_google_pide_justificar_siguen_bloqueados():
    android = json.loads((RAIZ / "app/app.json").read_text(encoding="utf-8"))["expo"]["android"]
    bloqueados = {p.rsplit(".", 1)[1] for p in android["blockedPermissions"]}
    assert {"ACCESS_FINE_LOCATION", "FOREGROUND_SERVICE", "SYSTEM_ALERT_WINDOW"} <= bloqueados


def test_identificador_y_direcciones_calzan():
    """El identificador no se puede cambiar después de la primera subida."""
    assert json.loads((RAIZ / "app/app.json").read_text(encoding="utf-8"))["expo"]["android"]["package"] == "cl.avistarchile.app"
    contacto = json.loads((RAIZ / "app/src/datos/contacto.json").read_text(encoding="utf-8"))
    assert contacto["sitio"].endswith("/") and not contacto["instagram"].startswith("@")
    for doc in ("FICHA_TIENDA.md", "SEGURIDAD_DE_DATOS.md"):
        assert f'{contacto["sitio"]}privacidad.html' in (PLAY / doc).read_text(encoding="utf-8"), doc

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "herramientas"))

import validar_licencias as v  # noqa: E402

CABECERA = (
    "| Archivos | Fuente | Autor | Licencia | Enlace | Fecha |\n"
    "| --- | --- | --- | --- | --- | --- |\n"
)


def preparar(tmp_path, filas: str, archivos: list[str]):
    procesados = tmp_path / "procesados"
    procesados.mkdir()
    (procesados / ".gitkeep").write_text("")
    for a in archivos:
        ruta = procesados / a
        ruta.parent.mkdir(parents=True, exist_ok=True)
        ruta.write_text("{}")
    lic = tmp_path / "LICENCIAS.md"
    lic.write_text("# Licencias\n\n" + CABECERA + filas, encoding="utf-8")
    return procesados, lic


def test_repositorio_real_pasa():
    assert v.validar() == []


def test_carpeta_vacia_pasa(tmp_path):
    assert v.validar(*preparar(tmp_path, "", [])) == []


def test_archivo_sin_fila_falla(tmp_path):
    errores = v.validar(*preparar(tmp_path, "", ["especies.json"]))
    assert len(errores) == 1
    assert "especies.json" in errores[0]


def test_archivo_con_fila_pasa(tmp_path):
    fila = "| `especies.json` | Lista | Autor | CC BY 4.0 | https://x.cl | 2026-12-15 |\n"
    assert v.validar(*preparar(tmp_path, fila, ["especies.json"])) == []


def test_comodin_en_subcarpeta(tmp_path):
    fila = "| fotos/*.webp | Commons | Varios | CC BY-SA 4.0 | https://x.org | 2026-12-15 |\n"
    archivos = ["fotos/a.webp", "fotos/b.webp", "fotos/c.jpg"]
    errores = v.validar(*preparar(tmp_path, fila, archivos))
    assert errores == ["datos/procesados/fotos/c.jpg: no tiene fila en LICENCIAS.md"]


def test_varias_rutas_en_una_fila(tmp_path):
    fila = "| a.json, b.json | BCN | BCN | Uso libre citando | https://bcn.cl | 2026-12-15 |\n"
    assert v.validar(*preparar(tmp_path, fila, ["a.json", "b.json"])) == []


def test_licencia_nc_rechazada(tmp_path):
    fila = "| a.json | X | Y | CC BY-NC 4.0 | https://x | 2026-12-15 |\n"
    errores = v.validar(*preparar(tmp_path, fila, ["a.json"]))
    assert any("licencia no permitida" in e for e in errores)


def test_licencia_nd_rechazada(tmp_path):
    fila = "| a.json | X | Y | CC BY-ND 4.0 | https://x | 2026-12-15 |\n"
    errores = v.validar(*preparar(tmp_path, fila, ["a.json"]))
    assert any("licencia no permitida" in e for e in errores)


def test_fila_incompleta_falla(tmp_path):
    fila = "| a.json | X |  | CC0 | https://x | 2026-12-15 |\n"
    errores = v.validar(*preparar(tmp_path, fila, ["a.json"]))
    assert any("'autor'" in e for e in errores)


def test_fecha_mal_escrita_falla(tmp_path):
    fila = "| a.json | X | Y | CC0 | https://x | 15/12/2026 |\n"
    errores = v.validar(*preparar(tmp_path, fila, ["a.json"]))
    assert any("AAAA-MM-DD" in e for e in errores)

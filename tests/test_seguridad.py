"""El repositorio es público: sin llaves adentro y sin acciones de GitHub que puedan cambiar solas. Ver docs/SEGURIDAD.md."""
import re
import subprocess
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LLAVES = re.compile(
    rb"-----BEGIN [A-Z ]*PRIVATE KEY-----|sb_secret_\w{12,}|sbp_\w{30,}|gh[pousr]_\w{30,}|github_pat_\w{30,}|AKIA[0-9A-Z]{16}"
    rb"|AIza[\w-]{35}|eyJ[\w-]{15,}\.eyJ[\w-]{15,}\.[\w-]{15,}|postgres(?:ql)?://[^:\s]+:(?!postgres@)[^@\s]{6,}@")
ARCHIVOS = re.compile(r"\.(p12|jks|keystore|pem|key|p8)$|(^|/)\.env(\.|$)|(^|/)privado/")


def _archivos():
    return subprocess.run(["git", "ls-files", "-z"], cwd=RAIZ, capture_output=True, text=True, check=True).stdout.split("\0")[:-1]


def test_no_hay_llaves_en_el_repositorio():
    nombres = _archivos()
    assert not [n for n in nombres if ARCHIVOS.search(n)]
    con_llave = [n for n in nombres if (RAIZ / n).is_file() and LLAVES.search((RAIZ / n).read_bytes())]
    assert not con_llave, "Cambia esa llave ahora: borrarla de aquí no basta"


def test_el_buscador_de_llaves_encuentra():
    assert LLAVES.search(b"sb_secret_" + b"a" * 20) and LLAVES.search(b"postgresql://" + b"postgres:clavelarga@db.x.co")
    assert not LLAVES.search(b"sb_publishable_" + b"a" * 20)


def test_acciones_de_github_fijas():
    for flujo in (RAIZ / ".github" / "workflows").glob("*.yml"):
        texto = flujo.read_text(encoding="utf-8")
        assert re.search(r"^permissions:", texto, re.M), flujo.name
        for accion in re.findall(r"uses: (\S+)", texto):
            assert re.search(r"@[0-9a-f]{40}$", accion), f"{flujo.name}: {accion}"

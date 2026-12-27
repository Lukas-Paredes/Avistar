"""La app muestra fotos solo con componentes/Imagen.tsx (que no guarda en disco las fotos de adentro)."""

from pathlib import Path

FUENTE = Path(__file__).resolve().parents[1] / "app" / "src"


def test_nadie_usa_expo_image_directo():
    directos = [str(f.relative_to(FUENTE)) for f in FUENTE.rglob("*.tsx")
                if f.name != "Imagen.tsx" and "from 'expo-image'" in f.read_text(encoding="utf-8")]
    assert directos == []

#!/usr/bin/env python3
"""Entrena el reconocedor de aves por foto (beta) y lo deja listo para la app.

Cómo funciona, en simple:
  1. Parte de un "ojo" ya entrenado para mirar fotos en general (ViT-S/16 de Google, Apache 2.0; ver ojo_vit.py).
  2. Lo afina con las fotos de `juntar_fotos.py` (iNaturalist vía GBIF, solo CC0 y CC BY) para distinguir nuestras aves.
  3. Guarda 1 de cada 5 observaciones aparte (nunca vistas al entrenar). Al final mide en ellas el archivo .tflite
     terminado, mirando cada foto como la app: entera y en 5 recortes.

Requisitos (una vez):  pip install tensorflow-cpu "numpy<2.3" pillow     (en un PC con NVIDIA: tensorflow[and-cuda])
Uso:
    python3 herramientas/modelo_foto/juntar_fotos.py bajar ~/fotos_aves
    python3 herramientas/modelo_foto/entrenar.py ~/fotos_aves            # ~1 hora y media sin tarjeta de video
    python3 herramientas/modelo_foto/entrenar.py ~/fotos_aves medir      # solo vuelve a medir el .tflite de la app

Salida:
    app/assets/modelo/aves.tflite        el modelo (entra una foto cuadrada RGB 0-255, salen probabilidades)
    app/src/datos/modeloFoto.json        orden de las aves + precisión medida
    datos/fuentes/modelo_foto/resultado.json   precisión por ave (para revisar)
"""
from __future__ import annotations

import collections
import concurrent.futures as cf
import hashlib
import json
import os
import sys
import time
from pathlib import Path

os.environ.setdefault("TF_CPP_MIN_LOG_LEVEL", "2")
import numpy as np  # noqa: E402
import tensorflow as tf  # noqa: E402
from PIL import Image, ImageOps  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent))
import juntar_fotos  # noqa: E402

RAIZ = Path(__file__).resolve().parents[2]
FUENTES = RAIZ / "datos" / "fuentes" / "modelo_foto"
MODELO = RAIZ / "app" / "assets" / "modelo" / "aves.tflite"
CACHE = RAIZ / ".cache" / "modelo_foto"
TAM, LOTE = 224, 32
VUELTAS = float(os.environ.get("VUELTAS", "3"))  # cuántas veces ve cada foto
SEMILLA = 7
# Igual que VISTAS en app/src/datos/motorFoto.native.ts: foto entera + centro + 4 esquinas (x, y, lado en fracciones).
VISTAS = [None, (0.2, 0.2, 0.6), (0, 0, 0.6), (0.4, 0, 0.6), (0, 0.4, 0.6), (0.4, 0.4, 0.6)]


def es_prueba(observacion: str) -> bool:
    """1 de cada 5 observaciones va al conjunto de prueba (fijo, no depende del azar)."""
    return int(hashlib.sha1(observacion.encode()).hexdigest(), 16) % 5 == 0


def cargar(ruta: Path) -> Image.Image | None:
    try:
        return ImageOps.exif_transpose(Image.open(ruta)).convert("RGB")
    except Exception:  # noqa: BLE001
        return None


def vista(im: Image.Image, r) -> np.ndarray:
    """Como en la app: la foto entera, o un recorte, aplastada a TAM×TAM."""
    if r is not None:
        w, h = im.size
        x, y, lado = r
        im = im.crop((int(w * x), int(h * y), int(w * (x + lado)), int(h * (y + lado))))
    return np.asarray(im.resize((TAM, TAM), Image.BILINEAR), dtype=np.uint8)


def juntar(carpeta: Path, ids: list[str]) -> tuple[list, list]:
    """(entrenamiento, prueba), cada uno lista de (ruta, número de ave). Una sola foto por observación al medir."""
    indice, ya, entreno, prueba = {a: i for i, a in enumerate(ids)}, set(), [], []
    for f in juntar_fotos.filas_fotos():
        ruta = juntar_fotos.archivo_foto(carpeta, f)
        # Sin CC BY-SA: así no queda la duda de si el modelo tendría que publicarse también como CC BY-SA.
        if "SA" in f["licencia"] or not ruta.exists():
            continue
        if not es_prueba(f["observacion"]):
            entreno.append((str(ruta), indice[f["ave"]]))
        elif f["observacion"] not in ya:
            ya.add(f["observacion"])
            prueba.append((str(ruta), indice[f["ave"]]))
    return entreno, prueba


def entrenar(entreno: list, n_aves: int) -> tf.keras.Model:
    import ojo_vit
    tf.keras.utils.set_random_seed(SEMILLA)
    tf.keras.mixed_precision.set_global_policy("mixed_bfloat16")
    ojo = ojo_vit.vit(ojo_vit.bajar_pesos(CACHE), TAM)
    cabeza = tf.keras.layers.Dense(n_aves, dtype="float32", name="aves", kernel_initializer="zeros")
    modelo = tf.keras.Model(ojo.input, cabeza(ojo.output))

    cuenta = np.bincount([y for _, y in entreno], minlength=n_aves).astype("float32")
    peso = np.sqrt(cuenta.sum() / (n_aves * np.maximum(cuenta, 1)))  # las que tienen pocas fotos no quedan olvidadas

    def leer(ruta, y):
        im = tf.cast(tf.io.decode_image(tf.io.read_file(ruta), 3, expand_animations=False), tf.float32)
        t = tf.cast(tf.shape(im)[:2], tf.float32)
        lado = tf.random.uniform([], 0.45, 1.0)  # a veces casi entera, a veces un recorte como los de la app
        alto = tf.cast(t[0] * lado, tf.int32)
        ancho = tf.cast(t[1] * tf.clip_by_value(lado * tf.random.uniform([], 0.85, 1.15), 0.4, 1.0), tf.int32)
        im = tf.image.random_crop(im, [alto, ancho, 3])
        im = tf.image.random_flip_left_right(tf.image.resize(im, (TAM, TAM), antialias=True))
        im = tf.image.random_contrast(tf.image.random_brightness(im, 30), 0.8, 1.25)
        return tf.clip_by_value(im, 0, 255), y

    datos = (tf.data.Dataset.from_tensor_slices(([r for r, _ in entreno], [y for _, y in entreno]))
             .shuffle(len(entreno), seed=SEMILLA).repeat().map(leer, 4).batch(LOTE, drop_remainder=True).prefetch(4))
    pasos = int(VUELTAS * len(entreno) / LOTE)
    ritmo = lambda alto: tf.keras.optimizers.schedules.CosineDecay(alto / 20, pasos, warmup_target=alto, warmup_steps=pasos // 20 or 1)  # noqa: E731
    # El ojo ya sabe mirar: se mueve de a poquito. La capa nueva parte de cero y aprende rápido.
    op_ojo, op_cabeza = tf.keras.optimizers.AdamW(ritmo(4e-5), weight_decay=0.05), tf.keras.optimizers.AdamW(ritmo(1.5e-3), weight_decay=0.05)
    v_ojo, v_cabeza = ojo.trainable_variables, cabeza.trainable_variables
    op_ojo.build(v_ojo)
    op_cabeza.build(v_cabeza)
    peso_t = tf.constant(peso)

    @tf.function
    def paso(x, y):
        with tf.GradientTape() as g:
            blanco = tf.one_hot(y, n_aves) * 0.9 + 0.1 / n_aves
            p = tf.reduce_mean(tf.gather(peso_t, y) * tf.nn.softmax_cross_entropy_with_logits(blanco, modelo(x, training=True)))
        d = g.gradient(p, v_ojo + v_cabeza)
        d, _ = tf.clip_by_global_norm(d, 1.0)
        op_ojo.apply_gradients(zip(d[:len(v_ojo)], v_ojo))
        op_cabeza.apply_gradients(zip(d[len(v_ojo):], v_cabeza))
        return p

    t0, media = time.time(), None
    for n, (x, y) in enumerate(datos.take(pasos), 1):
        p = float(paso(x, y))
        media = p if media is None else 0.98 * media + 0.02 * p
        if n % 50 == 0 or n == pasos:
            print(f"  paso {n}/{pasos}, error {media:.2f} ({time.time() - t0:.0f} s)", flush=True)
        if n % 500 == 0 or n == pasos:
            modelo.save_weights(CACHE / "afinado.weights.h5")
    return modelo


def exportar(n_aves: int) -> None:
    """Pasa los pesos afinados a un .tflite con pesos en 8 bits (~4 veces más liviano)."""
    import ojo_vit
    tf.keras.mixed_precision.set_global_policy("float32")
    ojo = ojo_vit.vit(ojo_vit.bajar_pesos(CACHE), TAM)
    modelo = tf.keras.Model(ojo.input, tf.keras.layers.Dense(n_aves, name="aves")(ojo.output))
    modelo.load_weights(CACHE / "afinado.weights.h5")
    entrada = tf.keras.Input((TAM, TAM, 3), batch_size=1)
    conv = tf.lite.TFLiteConverter.from_keras_model(tf.keras.Model(entrada, tf.keras.layers.Softmax()(modelo(entrada))))
    conv.optimizations = [tf.lite.Optimize.DEFAULT]
    MODELO.parent.mkdir(parents=True, exist_ok=True)
    MODELO.write_bytes(conv.convert())
    print(f"Modelo para la app: {MODELO} ({MODELO.stat().st_size / 1e6:.1f} MB)")


def mirar_como_la_app(rutas: list[str], modelo: Path = MODELO) -> np.ndarray:
    """Probabilidades del .tflite para cada foto: entera + 5 recortes, mitad promedio y mitad máximo."""
    def parte(lista):
        it = tf.lite.Interpreter(str(modelo), num_threads=1)
        it.allocate_tensors()
        ent, sal = it.get_input_details()[0]["index"], it.get_output_details()[0]["index"]
        lado = it.get_input_details()[0]["shape"][1]
        assert lado == TAM, f"el modelo pide {lado} px"
        filas = []
        for r in lista:
            im, p = cargar(Path(r)), []
            for v in VISTAS:
                it.set_tensor(ent, vista(im, v)[None].astype("float32"))
                it.invoke()
                p.append(it.get_tensor(sal)[0].copy())
            filas.append(0.5 * np.mean(p, 0) + 0.5 * np.max(p, 0))
        return filas
    with cf.ThreadPoolExecutor(os.cpu_count()) as ex:
        n = -(-len(rutas) // (os.cpu_count() or 1))
        return np.array([f for fs in ex.map(parte, [rutas[i:i + n] for i in range(0, len(rutas), n)]) for f in fs])


def medir(aves: list[dict], entreno: list, prueba: list) -> None:
    prueba = [(r, y) for r, y in prueba if cargar(Path(r)) is not None]
    y = np.array([b for _, b in prueba])
    prob = mirar_como_la_app([r for r, _ in prueba])
    np.savez(CACHE / "prueba.npz", prob=prob, y=y, rutas=np.array([r for r, _ in prueba]))
    orden = np.argsort(-prob, axis=1)
    bien1, bien3 = orden[:, 0] == y, (orden[:, :3] == y[:, None]).any(1)
    cuenta = np.bincount([b for _, b in entreno], minlength=len(aves))
    por_ave = {}
    for i, a in enumerate(aves):
        m = y == i
        confunde = collections.Counter(aves[k]["id"] for k in orden[m, 0] if k != i).most_common(3)
        por_ave[a["id"]] = {"nombre": a["nombre"], "fotos_entrenamiento": int(cuenta[i]), "prueba": int(m.sum()),
                            "top1": round(float(bien1[m].mean()), 3) if m.any() else None,
                            "top3": round(float(bien3[m].mean()), 3) if m.any() else None, "confunde_con": dict(confunde)}
    precision = {"top1": round(float(bien1.mean()), 3), "top3": round(float(bien3.mean()), 3), "fotos_prueba": int(len(y))}
    print(f"En fotos nunca vistas, como la app: 1.ª sugerencia {precision['top1']:.1%}, entre las 3 primeras {precision['top3']:.1%}")
    meta = {"version": time.strftime("%Y-%m-%d"),
            "entrada": {"ancho": TAM, "alto": TAM, "formato": "RGB 0-255 float32, foto entera aplastada"},
            "aves": [a["id"] for a in aves], "precision": precision,
            "base": "ViT-S/16 augreg ImageNet-21k (Google Research), Apache 2.0, afinado"}
    json.dump(meta, open(RAIZ / "app" / "src" / "datos" / "modeloFoto.json", "w"), ensure_ascii=False, indent=1)
    json.dump({"precision": precision, "por_ave": por_ave}, open(FUENTES / "resultado.json", "w"), ensure_ascii=False, indent=1)


def main(carpeta: Path, solo_medir: bool) -> None:
    aves = json.load(open(FUENTES / "aves.json"))
    CACHE.mkdir(parents=True, exist_ok=True)
    entreno, prueba = juntar(carpeta, [a["id"] for a in aves])
    print(f"{len(entreno)} fotos para aprender, {len(prueba)} observaciones para medir", flush=True)
    if not solo_medir:
        entrenar(entreno, len(aves))
        exportar(len(aves))
    medir(aves, entreno, prueba)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    main(Path(sys.argv[1]).expanduser(), "medir" in sys.argv[2:])

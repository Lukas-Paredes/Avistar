#!/usr/bin/env python3
"""Entrena el reconocedor de aves por foto (beta) y lo deja listo para la app.

Cómo funciona, en simple:
  1. Usa un "ojo" ya entrenado para mirar fotos en general (EfficientNetV2 de Keras,
     licencia Apache 2.0, uso comercial permitido). Ese ojo no se toca.
  2. Encima le enseña una capa chica que aprende a distinguir nuestras aves, con las fotos
     de `juntar_fotos.py` (iNaturalist vía GBIF, solo CC0 / CC BY / CC BY-SA).
  3. Guarda 1 de cada 5 observaciones aparte (nunca vistas al entrenar) y mide en ellas
     cuántas veces el ave correcta queda entre las 3 primeras sugerencias ("top-3").
  4. Exporta un archivo .tflite chico que va dentro de la app (sin servidor).

Requisitos (una vez):  pip install tensorflow-cpu pillow    (en un PC con NVIDIA: pip install tensorflow[and-cuda] pillow)
Uso:
    python3 herramientas/modelo_foto/juntar_fotos.py bajar ~/fotos_aves
    python3 herramientas/modelo_foto/entrenar.py ~/fotos_aves

Salida:
    app/assets/modelo/aves.tflite        el modelo (entra una foto cuadrada RGB 0-255, salen probabilidades)
    app/src/datos/modeloFoto.json        orden de las aves + precisión medida
    datos/fuentes/modelo_foto/resultado.json   precisión por ave (para revisar)
"""
from __future__ import annotations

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
# "Ojos" posibles (todos Keras Applications, Apache 2.0). Más grande = acierta más, pesa más y tarda más.
BASES = {
    "b0": ("EfficientNetV2B0", 224),
    "b2": ("EfficientNetV2B2", 260),
    "b3": ("EfficientNetV2B3", 300),
}
BASE = os.environ.get("BASE_MODELO", "b3")
NOMBRE_BASE, TAM = BASES[BASE]
VUELTAS_AUMENTO = 2   # copias recortadas/espejadas de cada foto de entrenamiento
SEMILLA = 7
# Igual que VISTAS en app/src/datos/motorFoto.native.ts: foto entera + centro + 4 esquinas (x, y, lado en fracciones).
VISTAS = [None, (0.2, 0.2, 0.6), (0, 0, 0.6), (0.4, 0, 0.6), (0, 0.4, 0.6), (0.4, 0.4, 0.6)]


def vista(im: Image.Image, r) -> np.ndarray:
    if r is None:
        return a_entrada(im)
    w, h = im.size
    x, y, lado = r
    return a_entrada(im.crop((int(w * x), int(h * y), int(w * (x + lado)), int(h * (y + lado)))))


def es_prueba(observacion: str) -> bool:
    """1 de cada 5 observaciones va al conjunto de prueba (fijo, no depende del azar)."""
    return int(hashlib.sha1(observacion.encode()).hexdigest(), 16) % 5 == 0


def cargar(ruta: Path) -> Image.Image | None:
    try:
        im = ImageOps.exif_transpose(Image.open(ruta))
        return im.convert("RGB")
    except Exception:  # noqa: BLE001
        return None


def a_entrada(im: Image.Image) -> np.ndarray:
    # Igual que en la app: la foto entera (o el recorte que eligió la persona) aplastada a TAM×TAM.
    return np.asarray(im.resize((TAM, TAM), Image.BILINEAR), dtype=np.uint8)


def aumentar(im: Image.Image, rng: np.random.Generator) -> Image.Image:
    w, h = im.size
    escala = rng.uniform(0.55, 1.0)
    cw, ch = int(w * escala), int(h * escala * rng.uniform(0.85, 1.15))
    cw, ch = min(cw, w), min(ch, h)
    x, y = int(rng.integers(0, w - cw + 1)), int(rng.integers(0, h - ch + 1))
    im = im.crop((x, y, x + cw, y + ch))
    if rng.random() < 0.5:
        im = ImageOps.mirror(im)
    return im


def main(carpeta: Path) -> None:
    aves = json.load(open(FUENTES / "aves.json"))
    ids = [a["id"] for a in aves]
    indice = {a: i for i, a in enumerate(ids)}
    # Sin CC BY-SA: así no queda la duda de si el modelo tendría que publicarse también como CC BY-SA.
    filas = [f for f in juntar_fotos.filas_fotos() if "SA" not in f["licencia"]]
    rng = np.random.default_rng(SEMILLA)

    base = getattr(tf.keras.applications, NOMBRE_BASE)(
        include_top=False, weights="imagenet", pooling="avg", input_shape=(TAM, TAM, 3), include_preprocessing=True
    )
    base.trainable = False

    @tf.function(reduce_retracing=True)
    def mirar(x):
        return base(x, training=False)

    def rasgos(lotes: list[np.ndarray]) -> np.ndarray:
        salida = []
        for i in range(0, len(lotes), 64):
            salida.append(mirar(tf.constant(np.stack(lotes[i:i + 64]).astype("float32"))).numpy())
        return np.concatenate(salida)

    Xtr, ytr, Xte, yte, ote = [], [], [], [], []
    rutas_te: list[Path] = []
    t0 = time.time()
    pend_tr, pend_te = [], []
    for n, f in enumerate(filas):
        ruta = juntar_fotos.archivo_foto(carpeta, f)
        im = cargar(ruta) if ruta.exists() else None
        if im is None:
            continue
        y = indice[f["ave"]]
        if es_prueba(f["observacion"]):
            if f["observacion"] in ote:   # una sola foto por observación al medir
                continue
            ote.append(f["observacion"])
            rutas_te.append(ruta)
            pend_te.append((a_entrada(im), y))
        else:
            pend_tr.append((a_entrada(im), y))
            for _ in range(VUELTAS_AUMENTO):
                pend_tr.append((a_entrada(aumentar(im, rng)), y))
        if len(pend_tr) >= 960 or n == len(filas) - 1:
            Xtr.append(rasgos([p[0] for p in pend_tr])); ytr += [p[1] for p in pend_tr]; pend_tr = []
        if len(pend_te) >= 320 or n == len(filas) - 1:
            if pend_te:
                Xte.append(rasgos([p[0] for p in pend_te])); yte += [p[1] for p in pend_te]; pend_te = []
        if n % 1000 == 0:
            print(f"  {n}/{len(filas)} fotos miradas ({time.time() - t0:.0f} s)", flush=True)
    if pend_tr:
        Xtr.append(rasgos([p[0] for p in pend_tr])); ytr += [p[1] for p in pend_tr]
    if pend_te:
        Xte.append(rasgos([p[0] for p in pend_te])); yte += [p[1] for p in pend_te]
    Xtr, Xte = np.concatenate(Xtr), np.concatenate(Xte)
    ytr, yte = np.array(ytr), np.array(yte)
    print(f"Entrenamiento: {len(ytr)} (con copias), prueba: {len(yte)} observaciones")

    # Pesos por ave: las que tienen pocas fotos no quedan olvidadas.
    cuenta = np.bincount(ytr, minlength=len(ids)).astype("float32")
    peso = (cuenta.sum() / (len(ids) * np.maximum(cuenta, 1))) ** 0.5

    cabeza = tf.keras.Sequential([
        tf.keras.layers.Input((Xtr.shape[1],)),
        tf.keras.layers.Dropout(0.3),
        tf.keras.layers.Dense(len(ids), activation="softmax", kernel_regularizer=tf.keras.regularizers.l2(1e-4)),
    ])
    cabeza.compile(optimizer=tf.keras.optimizers.Adam(1e-3), loss="sparse_categorical_crossentropy",
                   metrics=[tf.keras.metrics.SparseTopKCategoricalAccuracy(k=3, name="top3"), "accuracy"])
    cabeza.fit(Xtr, ytr, sample_weight=peso[ytr], epochs=40, batch_size=128, verbose=2,
               validation_data=(Xte, yte), shuffle=True)

    prob = cabeza.predict(Xte, verbose=0)
    orden = np.argsort(-prob, axis=1)
    top1 = float(np.mean(orden[:, 0] == yte))
    top3 = float(np.mean(np.any(orden[:, :3] == yte[:, None], axis=1)))
    por_ave = {}
    for i, a in enumerate(aves):
        m = yte == i
        por_ave[a["id"]] = {
            "nombre": a["nombre"], "fotos_entrenamiento": int(cuenta[i] / (1 + VUELTAS_AUMENTO)), "prueba": int(m.sum()),
            "top1": round(float(np.mean(orden[m, 0] == i)), 3) if m.any() else None,
            "top3": round(float(np.mean(np.any(orden[m, :3] == i, axis=1))), 3) if m.any() else None,
        }
    print(f"\nPrecisión en fotos nunca vistas: 1.ª sugerencia {top1:.1%}, entre las 3 primeras {top3:.1%}")

    # Modelo completo para la app: foto 224×224×3 (0-255) → probabilidades por ave.
    entrada = tf.keras.Input((TAM, TAM, 3), dtype="float32")
    completo = tf.keras.Model(entrada, cabeza(base(entrada, training=False)))
    # Precisión mirando la foto como la app: entera + 5 recortes, mitad promedio y mitad máximo.
    combinado = []
    for i in range(0, len(rutas_te), 32):
        lote = [cargar(r) for r in rutas_te[i:i + 32]]
        x = np.stack([vista(im, v) for im in lote for v in VISTAS]).astype("float32")
        p = completo.predict(x, verbose=0, batch_size=96).reshape(len(lote), len(VISTAS), -1)
        combinado.append(0.5 * p.mean(axis=1) + 0.5 * p.max(axis=1))
    orden_v = np.argsort(-np.concatenate(combinado), axis=1)
    top1_v = float(np.mean(orden_v[:, 0] == yte))
    top3_v = float(np.mean(np.any(orden_v[:, :3] == yte[:, None], axis=1)))
    print(f"Con recortes (como la app): 1.ª sugerencia {top1_v:.1%}, entre las 3 primeras {top3_v:.1%}")

    conv = tf.lite.TFLiteConverter.from_keras_model(completo)
    conv.optimizations = [tf.lite.Optimize.DEFAULT]   # pesos en 8 bits: ~4 veces más liviano
    tfl = conv.convert()
    destino = RAIZ / "app" / "assets" / "modelo" / "aves.tflite"
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(tfl)

    print(f"Modelo para la app: {destino} ({len(tfl) / 1e6:.1f} MB)")

    meta = {
        "version": time.strftime("%Y-%m-%d"),
        "entrada": {"ancho": TAM, "alto": TAM, "formato": "RGB 0-255 float32, foto entera aplastada"},
        "aves": ids,
        "precision": {"top1": round(top1_v, 3), "top3": round(top3_v, 3), "fotos_prueba": int(len(yte)),
                      "sin_recortes": {"top1": round(top1, 3), "top3": round(top3, 3)}},
        "base": f"{NOMBRE_BASE} (Keras Applications, ImageNet), Apache 2.0",
    }
    json.dump(meta, open(RAIZ / "app" / "src" / "datos" / "modeloFoto.json", "w"), ensure_ascii=False, indent=1)
    json.dump({"precision": meta["precision"], "por_ave": por_ave}, open(FUENTES / "resultado.json", "w"),
              ensure_ascii=False, indent=1)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__)
        sys.exit(1)
    main(Path(sys.argv[1]).expanduser())

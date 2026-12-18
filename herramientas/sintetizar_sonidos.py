#!/usr/bin/env python3
"""Sonidos de la interfaz de Avistar, hechos desde cero con matemática (sin grabaciones de nadie).

Cada sonido es un silbido corto tipo pajarito: una onda que sube o baja de tono, con un
poco de "trino" (vibrato rápido) y una envolvente suave para que no pique en el oído.
Al ser sintetizados por nosotros, son propiedad de Avistar (se publican como CC0).

Uso:
    python3 herramientas/sintetizar_sonidos.py      # escribe app/assets/sonidos/*.wav

Solo biblioteca estándar.
"""
from __future__ import annotations

import math
import struct
import wave
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SALIDA = RAIZ / "app" / "assets" / "sonidos"
TASA = 22050


def silbido(dur, f0, f1, *, curva=1.0, trino=0.0, vel_trino=38.0, vol=0.5, ataque=0.012, armonico=0.12):
    """Una nota silbada que va de f0 a f1 Hz. `curva` > 1 cambia rápido al final."""
    n = int(dur * TASA)
    fase = 0.0
    out = []
    for i in range(n):
        t = i / n
        f = f0 + (f1 - f0) * (t ** curva)
        f *= 1 + trino * math.sin(2 * math.pi * vel_trino * i / TASA)
        fase += 2 * math.pi * f / TASA
        # Envolvente: sube rápido y se apaga suave (como un silbido real).
        env = min(1.0, (i / TASA) / ataque) * (1 - t) ** 1.6
        out.append(vol * env * (math.sin(fase) + armonico * math.sin(2 * fase)))
    return out


def pausa(dur):
    return [0.0] * int(dur * TASA)


def unir(*partes):
    s = []
    for p in partes:
        s.extend(p)
    return s


def guardar(nombre, muestras):
    pico = max(1e-9, max(abs(x) for x in muestras))
    escala = min(1.0, 0.9 / pico)
    SALIDA.mkdir(parents=True, exist_ok=True)
    with wave.open(str(SALIDA / f"{nombre}.wav"), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(TASA)
        w.writeframes(b"".join(struct.pack("<h", int(x * escala * 32767)) for x in muestras))


SONIDOS = {
    # ¡Pah! al pegar un ave nueva en el álbum: "tui-tiiü", dos notas que suben.
    "pah": lambda: unir(
        silbido(0.09, 2300, 3300, curva=0.6, vol=0.55),
        pausa(0.035),
        silbido(0.20, 2900, 4300, curva=0.5, trino=0.025, vol=0.6),
    ),
    # Acierto en un juego: "pi-pip" cortito.
    "acierto": lambda: unir(
        silbido(0.06, 3000, 3600, vol=0.45),
        pausa(0.03),
        silbido(0.08, 3400, 4100, vol=0.45),
    ),
    # Error en un juego: un "tüu" grave que baja, bajito; no castiga.
    "fallo": lambda: silbido(0.22, 1500, 1050, curva=0.8, vol=0.28, armonico=0.05),
    # Cobrar misión o recibir estampilla: trino corto de 5 notas que sube (como un rayadito apurado).
    "cobrar": lambda: unir(*[
        p
        for k in range(5)
        for p in (silbido(0.045, 2600 + 260 * k, 3100 + 300 * k, vol=0.42), pausa(0.018))
    ]),
    # Subir de nivel: pequeña frase silbada de 4 notas.
    "nivel": lambda: unir(
        silbido(0.10, 2100, 2350, vol=0.5),
        pausa(0.03),
        silbido(0.10, 2600, 2800, vol=0.5),
        pausa(0.03),
        silbido(0.10, 3100, 3300, vol=0.5),
        pausa(0.03),
        silbido(0.26, 3500, 4200, curva=0.4, trino=0.03, vol=0.58),
    ),
    # Saludo de la entrada: silbido suave de 3 notas al estilo "chu-ca-o", bajito, cuando el chucao títere llega.
    "saludo": lambda: unir(
        silbido(0.11, 1900, 2250, curva=0.7, vol=0.34, armonico=0.08),
        pausa(0.05),
        silbido(0.10, 2500, 2300, curva=0.8, vol=0.32, armonico=0.08),
        pausa(0.04),
        silbido(0.30, 2050, 2700, curva=0.45, trino=0.03, vel_trino=30, vol=0.38, armonico=0.10),
    ),
    # Toque: un "pit" mínimo para elegir algo importante (no se usa en cada botón).
    "toque": lambda: silbido(0.045, 3200, 3900, vol=0.3, ataque=0.004),
}


def main():
    for nombre, hacer in SONIDOS.items():
        guardar(nombre, hacer())
        print("listo", nombre)


if __name__ == "__main__":
    main()

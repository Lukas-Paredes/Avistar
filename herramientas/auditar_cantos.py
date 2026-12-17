#!/usr/bin/env python3
"""Auditoría estricta de cantos (17 dic 2026, pedido de Lucas: "cero confianza").

Un canto se queda (o entra) solo si cumple TODO:
  1. Identificación confiable: xeno-canto con calidad A o B (o iNaturalist grado de
     investigación, solo si no hay nada en xeno-canto), licencia CC0/CC BY/CC BY-SA.
  2. Sonido típico: tipo "song" o "call"; NO alarma, pichones, juvenil, vuelo, alas,
     ni grabaciones con playback.
  3. De la población de acá: primero Chile, después Argentina, después el resto de
     Sudamérica, y solo al final otros continentes.
  4. BirdNET oye esa especie EN PRIMER LUGAR con confianza >= 0,7.

Ante cualquier duda el ave queda sin canto. Usa las fuentes ya bajadas en
datos/fuentes/xenocanto y datos/fuentes/inaturalist y el entorno /tmp/bn (ver
verificar_cantos.py). Escribe datos/revision/cantos_auditoria.json y actualiza
datos/procesados/especies.json.

Uso:
    /tmp/bn/bin/python herramientas/auditar_cantos.py        # todo
"""
from __future__ import annotations

import datetime as dt
import json
import pathlib
import re
import subprocess
import sys

RAIZ = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(RAIZ / "herramientas"))
import especies as esp  # noqa: E402
import verificar_cantos as vc  # noqa: E402

TRABAJO = pathlib.Path("/tmp/auditoria_cantos")
AUDIO = TRABAJO / "audio"
OIDO = TRABAJO / "oido.json"
SALIDA = RAIZ / "datos" / "revision" / "cantos_auditoria.json"
ESPECIES = RAIZ / "datos" / "procesados" / "especies.json"

UMBRAL = 0.7
MAX_CANDIDATOS = 5
SUDAMERICA = {"argentina", "bolivia", "peru", "perú", "uruguay", "paraguay", "brazil", "brasil",
              "ecuador", "colombia", "venezuela", "guyana", "suriname", "french guiana", "falkland islands"}
TIPO_MALO = re.compile(r"alarm|begging|juvenile|nestling|chick|flight|wing|distress|imitation|mimic|aberrant|uncertain", re.I)
TIPO_BUENO = re.compile(r"song|call|duet|drumming|display", re.I)


def pais_orden(pais: str | None) -> int:
    p = (pais or "").strip().lower()
    if p == "chile":
        return 0
    if p == "argentina":
        return 1
    if p in SUDAMERICA:
        return 2
    return 3


def candidatos_xc(nombre: str, xc: dict) -> list[dict]:
    out = []
    for g in xc.get(nombre, {}).get("validas", []):
        tipo = g.get("type") or ""
        if (g.get("q") or "") not in ("A", "B"):
            continue
        if (g.get("playback-used") or "").lower() == "yes":
            continue
        if TIPO_MALO.search(tipo) or not TIPO_BUENO.search(tipo):
            continue
        if f"{g.get('gen', '')} {g.get('sp', '')}".lower() != nombre.lower():
            continue
        out.append({"fuente": "xc", "id": f"xc{g['id']}", "archivo": g["file"], "pagina": g["url"], "autor": g["rec"],
                    "licencia": esp_lic_xc(g.get("lic")), "pais": g.get("cnt"), "calidad": g.get("q"), "tipo": tipo,
                    "orden": (pais_orden(g.get("cnt")), 0 if g.get("q") == "A" else 1, 0 if "song" in tipo.lower() else 1)})
    out.sort(key=lambda c: c["orden"])
    return out


def esp_lic_xc(url: str | None) -> str | None:
    if not url:
        return None
    m = re.search(r"/licenses/([a-z-]+)/(\d\.\d)", url)
    if "publicdomain/zero" in url:
        return "CC0 1.0"
    return f"CC {m.group(1).upper()} {m.group(2)}" if m else None


def candidatos_inat(nombre: str, inat: dict) -> list[dict]:
    out = []
    for g in inat.get(nombre, {}).get("validas", []):
        if not esp.licencia_sonido_valida(g.get("licencia")):
            continue
        if g.get("comentario"):
            continue
        out.append({"fuente": "inat", "id": vc.clave(g["archivo"]), "archivo": g["archivo"], "pagina": g["pagina"],
                    "autor": g["autor"], "licencia": g["licencia"], "pais": g.get("pais"), "calidad": "iNat",
                    "tipo": "observación grado de investigación",
                    "orden": (pais_orden({"CL": "chile", "AR": "argentina"}.get(g.get("pais") or "", g.get("pais") or "")), 2, 1)})
    out.sort(key=lambda c: c["orden"])
    return out


def escuchar(rutas: list[pathlib.Path]) -> dict:
    from birdnetlib import Recording
    from birdnetlib.analyzer import Analyzer
    analizador = Analyzer()
    hecho = json.loads(OIDO.read_text()) if OIDO.exists() else {}
    for i, f in enumerate(rutas):
        if f.name in hecho and "_error" not in hecho[f.name]:
            continue
        try:
            maximo = vc.oir(analizador, Recording, f)
        except Exception:  # noqa: BLE001
            wav = TRABAJO / "tmp.wav"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(f), "-ac", "1", "-ar", "48000", str(wav)], capture_output=True)
            try:
                maximo = vc.oir(analizador, Recording, wav)
            except Exception as ex:  # noqa: BLE001
                maximo = {"_error": str(ex)[:200]}
        hecho[f.name] = maximo
        if i % 10 == 0:
            OIDO.write_text(json.dumps(hecho))
            print("oído", i, "/", len(rutas), flush=True)
    OIDO.write_text(json.dumps(hecho))
    return hecho


def veredicto(oido: dict, objetivo: set[str]) -> tuple[bool, float, str, float]:
    oido = {k: v for k, v in oido.items() if not k.startswith("_")}
    propio = max((v for k, v in oido.items() if k in objetivo), default=0.0)
    otras = {k: v for k, v in oido.items() if k not in objetivo}
    otra, conf_otra = max(otras.items(), key=lambda kv: kv[1], default=("", 0.0))
    return (propio >= UMBRAL and propio >= conf_otra), propio, otra, conf_otra


def main() -> None:
    AUDIO.mkdir(parents=True, exist_ok=True)
    datos = json.loads(ESPECIES.read_text())
    xc = json.loads((RAIZ / "datos/fuentes/xenocanto/grabaciones.json").read_text())["especies"]
    inat = json.loads((RAIZ / "datos/fuentes/inaturalist/sonidos.json").read_text())["especies"]
    etiquetas = vc.etiquetas_birdnet()
    hoy = dt.date.today().isoformat()

    plan = []  # (especie, actual, candidatos)
    for e in datos["especies"]:
        nombre = e["nombre_cientifico"]
        cands = candidatos_xc(nombre, xc)
        if not cands:
            cands = candidatos_inat(nombre, inat)
        actual = None
        if e.get("sonido"):
            s = e["sonido"]
            actual = {"fuente": "xc" if "xeno-canto" in s["archivo"] else "inat", "id": vc.clave(s["archivo"]), "archivo": s["archivo"],
                      "pagina": s["pagina"], "autor": s["autor"], "licencia": s["licencia"]}
            # datos de calidad/país/tipo del actual, si están en la fuente
            for c in candidatos_xc(nombre, xc) + candidatos_inat(nombre, inat):
                if c["id"] == actual["id"]:
                    actual.update({k: c[k] for k in ("pais", "calidad", "tipo")})
            if "calidad" not in actual:
                g = next((g for g in xc.get(nombre, {}).get("validas", []) if f"xc{g['id']}" == actual["id"]), None)
                if g:
                    actual.update({"pais": g.get("cnt"), "calidad": g.get("q"), "tipo": g.get("type")})
                    actual["motivo_filtro"] = "calidad C/D, tipo no típico (alarma, pichón, vuelo…) o playback"
                else:
                    gi = next((g for g in inat.get(nombre, {}).get("validas", []) if vc.clave(g["archivo"]) == actual["id"]), None)
                    actual.update({"pais": gi.get("pais") if gi else None, "calidad": "iNat", "tipo": "iNat"})
        if not actual and not cands:
            continue
        plan.append((e, actual, cands[:MAX_CANDIDATOS]))

    # bajar
    por_bajar = {}
    for e, actual, cands in plan:
        for c in ([actual] if actual else []) + cands:
            por_bajar[c["id"]] = c["archivo"]
    print("audios a bajar:", len(por_bajar), flush=True)
    import concurrent.futures as cf
    def una(item):
        cid, url = item
        return cid, vc.bajar(url, AUDIO / f"{cid}.audio")
    bajados = {}
    with cf.ThreadPoolExecutor(6) as ex:
        for i, (cid, ok) in enumerate(ex.map(una, por_bajar.items())):
            bajados[cid] = ok
            if i % 50 == 0:
                print("bajado", i, "/", len(por_bajar), flush=True)
    print("bajados ok:", sum(bajados.values()), "/", len(bajados), flush=True)

    oido = escuchar([AUDIO / f"{cid}.audio" for cid, ok in bajados.items() if ok])

    resultado = {"fecha": hoy, "regla": __doc__.strip().splitlines()[2:12], "umbral_birdnet": UMBRAL, "aves": []}
    for e, actual, cands in plan:
        nombre = e["nombre_cientifico"]
        en = next((g.get("en") for g in xc.get(nombre, {}).get("validas", []) if g.get("en")), None)
        objetivo = vc.nombres_birdnet(nombre, en, etiquetas)  # sinónimos de cantos_sinonimos.json + nombre en inglés
        fila = {"id": e["id"], "nombre_comun": e["nombre_comun"], "nombre_cientifico": nombre, "antes": None, "ahora": None,
                "estado": "", "motivo": "", "revisados": []}
        def juzgar(c):
            o = oido.get(f"{c['id']}.audio", {})
            ok, propio, otra, conf_otra = veredicto(o, objetivo) if o else (False, 0.0, "", 0.0)
            r = dict(c); r.pop("orden", None)
            r.update({"birdnet": round(propio, 3), "otra_ave": otra, "otra_conf": round(conf_otra, 3), "pasa": bool(ok) and c["id"] in bajados and bajados[c["id"]]})
            if not bajados.get(c["id"]):
                r["pasa"] = False; r["motivo"] = "no se pudo bajar"
            elif "motivo_filtro" in c:
                r["pasa"] = False; r["motivo"] = c["motivo_filtro"]
            elif not ok:
                r["motivo"] = f"BirdNET oye {otra or 'nada claro'} ({conf_otra:.2f}) y a la especie solo {propio:.2f}" if conf_otra > propio else f"BirdNET confianza {propio:.2f} < {UMBRAL}"
            return r
        if actual:
            fila["antes"] = juzgar(actual)
        elegido = None
        for c in cands:
            # el actual, si cumple todo, se prefiere solo si es tan bueno como el mejor candidato (mismo orden de país)
            r = juzgar(c)
            fila["revisados"].append(r)
            if r["pasa"]:
                elegido = r
                break
        if actual and fila["antes"]["pasa"] and (not elegido or pais_orden(actual.get("pais")) <= pais_orden(elegido.get("pais"))):
            elegido = fila["antes"]
        fila["ahora"] = elegido
        if elegido and actual and elegido["id"] == actual["id"]:
            fila["estado"] = "se queda"; fila["motivo"] = f"{elegido.get('pais')}, calidad {elegido.get('calidad')}, {elegido.get('tipo')}, BirdNET {elegido['birdnet']:.2f}"
        elif elegido:
            fila["estado"] = "cambiado" if actual else "nuevo"
            fila["motivo"] = (f"antes: {actual.get('pais')}, {actual.get('calidad')}, {actual.get('tipo')}, {fila['antes'].get('motivo') or 'pasa pero hay uno de más cerca'}; " if actual else "") + \
                             f"ahora: {elegido.get('pais')}, calidad {elegido.get('calidad')}, {elegido.get('tipo')}, BirdNET {elegido['birdnet']:.2f}"
        elif actual:
            fila["estado"] = "sale"; fila["motivo"] = fila["antes"].get("motivo") or "ningún candidato cumple la regla"
        else:
            fila["estado"] = "sigue sin canto"; fila["motivo"] = "ningún candidato cumple la regla"
        resultado["aves"].append(fila)
        # aplicar
        if elegido:
            e["sonido"] = {"archivo": elegido["archivo"], "pagina": elegido["pagina"], "autor": elegido["autor"],
                           "licencia": elegido["licencia"], "fecha": e["sonido"]["fecha"] if e.get("sonido") and e["sonido"]["pagina"] == elegido["pagina"] else hoy}
        else:
            e["sonido"] = None

    SALIDA.write_text(json.dumps(resultado, ensure_ascii=False, indent=1) + "\n")
    ESPECIES.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n")
    from collections import Counter
    print(Counter(f["estado"] for f in resultado["aves"]))


def sincronizar_verificacion():
    """Deja cantos_verificacion.json al día con lo que decidió la auditoría,
    para que tests/test_verificar_cantos.py siga comprobando que todo canto
    de la app fue oído con BirdNET."""
    ruta = RAIZ / "datos" / "revision" / "cantos_verificacion.json"
    ver = json.loads(ruta.read_text())
    aud = json.loads((RAIZ / "datos" / "revision" / "cantos_auditoria.json").read_text())
    for f in aud["aves"]:
        ave = ver["aves"].setdefault(f["nombre_cientifico"], {
            "id": f["id"], "nombre_comun": f["nombre_comun"], "en_birdnet": True,
            "birdnet_reconoce_referencias": True, "referencias_confianza": [], "audios": []})
        for a in ave["audios"]:
            a["actual"] = False
        ahora = f.get("ahora")
        if not ahora:
            continue
        ent = next((a for a in ave["audios"] if a["pagina"] == ahora["pagina"]), None)
        if ent is None:
            ent = {"pagina": ahora["pagina"], "archivo": ahora["archivo"], "autor": ahora["autor"]}
            ave["audios"].append(ent)
        ent.update({"actual": True, "veredicto": "coincide", "confianza_ave": ahora["birdnet"],
                    "otra_ave": ahora.get("otra_ave", ""), "confianza_otra": ahora.get("otra_conf", 0.0),
                    "auditoria": aud["fecha"]})
    ruta.write_text(json.dumps(ver, ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "sincronizar":
        sincronizar_verificacion()
    else:
        main()
        sincronizar_verificacion()

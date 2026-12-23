#!/usr/bin/env python3
"""Prueba los permisos de La Pajarera contra un Supabase LOCAL (nunca el de verdad: crea cuentas de mentira).

    npx supabase init && npx supabase start          # en una carpeta aparte; necesita Docker
    psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -f servidor/pajarera.sql
    python3 herramientas/probar_pajarera.py PUBLISHABLE_KEY
"""

from __future__ import annotations

import json
import subprocess
import sys
import urllib.error
import urllib.request
import uuid

API = "http://127.0.0.1:54321"
BASE = "postgresql://postgres:postgres@127.0.0.1:54322/postgres"
JPG = b"\xff\xd8\xff\xd9"
CHUCAO, DELICADA, PARQUE = "scelorchilus-rubecula", "vultur-gryphus", "parque-nacional-alerce-andino"
malas = 0


def pedir(metodo, ruta, cuerpo=None, llave=None, tipo="application/json"):
    datos = cuerpo if isinstance(cuerpo, bytes) else None if cuerpo is None else json.dumps(cuerpo).encode()
    cab = {"apikey": CLAVE, "Prefer": "return=representation"}
    if datos:
        cab["Content-Type"] = tipo
    if llave:
        cab["Authorization"] = f"Bearer {llave}"
    try:
        with urllib.request.urlopen(urllib.request.Request(API + ruta, datos, cab, method=metodo)) as r:
            t = r.read()
            try:
                return r.status, json.loads(t or b"null")
            except ValueError:
                return r.status, t
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


def ver(que, bien, detalle=""):
    global malas
    malas += not bien
    print(("ok   " if bien else "MAL  ") + que + ("" if bien else f"  -> {detalle}"))


def cuenta(nombre):
    est, r = pedir("POST", "/auth/v1/signup", {"email": f"{nombre}-{uuid.uuid4().hex[:8]}@ejemplo.test", "password": uuid.uuid4().hex})
    assert est == 200, r
    return r["access_token"], r["user"]["id"]


def subir(llave, balde, ruta):
    return pedir("POST", f"/storage/v1/object/{balde}/{ruta}", JPG, llave, "image/jpeg")[0]


def main():
    ana, id_ana = cuenta("ana")
    beto, id_beto = cuenta("beto")
    jefa, id_jefa = cuenta("jefa")
    subprocess.run(["psql", "-q", BASE, "-c", f"insert into public.admins values ('{id_jefa}')"], check=True)
    ig = "ana" + uuid.uuid4().hex[:8]
    ficha = {"nombre": "Ana", "instagram": ig, "comuna": "Ancud", "terminos": "2026-12-23"}

    ver("sin cuenta no se puede postular", pedir("POST", "/rest/v1/fotografos", ficha)[0] in (401, 403))
    ver("nadie se aprueba al postular", pedir("POST", "/rest/v1/fotografos", {**ficha, "estado": "aprobado"}, ana)[0] == 403)
    ver("postula con su cuenta", pedir("POST", "/rest/v1/fotografos", ficha, ana)[0] == 201)
    ver("nadie se aprueba después", pedir("PATCH", f"/rest/v1/fotografos?id=eq.{id_ana}", {"estado": "aprobado"}, ana)[0] == 403)
    ver("otra persona no ve la postulación", pedir("GET", "/rest/v1/fotografos", None, beto)[1] == [])
    ver("el público no ve postulaciones", pedir("GET", "/rest/v1/fotografos")[0] in (401, 403))
    ver("nadie se hace admin", pedir("POST", "/rest/v1/admins", {"id": id_ana}, ana)[0] == 403)
    ver("solo un admin aprueba", pedir("POST", "/rest/v1/rpc/decidir_fotografo", {"cual": id_ana, "aprobar": True}, ana)[0] >= 400)

    f1, f2 = str(uuid.uuid4()), str(uuid.uuid4())
    foto = {"id": f1, "ave": CHUCAO, "lugar": PARQUE, "region": "Los Lagos", "tomada": "2026-11-15", "nota": "Cantaba", "ancho": 4000, "alto": 3000, "terminos": "2026-12-23"}
    ver("sin aprobar no sube archivos", subir(ana, "revision", f"{id_ana}/{f1}/grande.jpg") >= 400)
    ver("sin aprobar no sube fotos", pedir("POST", "/rest/v1/fotos", foto, ana)[0] == 403)
    r = pedir("POST", "/rest/v1/rpc/decidir_fotografo", {"cual": id_ana, "aprobar": True}, jefa)
    ver("la admin aprueba a la persona", r[0] in (200, 204), r)

    for n in ("grande", "chica"):
        e = subir(ana, "revision", f"{id_ana}/{f1}/{n}.jpg")
        ver(f"aprobada sube {n}", e == 200, e)
    ver("no sube a la carpeta de otra persona", subir(ana, "revision", f"{id_beto}/{f1}/grande.jpg") >= 400)
    ver("no sube directo a lo público", subir(ana, "pajarera", f"{f1}/grande.jpg") >= 400)
    r = pedir("POST", "/rest/v1/fotos", foto, ana)
    ver("anota la foto y queda pendiente", r[0] == 201 and r[1][0]["estado"] == "pendiente", r)
    ver("no sube una foto ya aprobada", pedir("POST", "/rest/v1/fotos", {**foto, "id": f2, "estado": "aprobada"}, ana)[0] == 403)
    ver("ave delicada con parque se rechaza", pedir("POST", "/rest/v1/fotos", {**foto, "id": f2, "ave": DELICADA}, ana)[0] == 400)
    ver("ave delicada con región pasa", pedir("POST", "/rest/v1/fotos", {**foto, "id": f2, "ave": DELICADA, "lugar": None, "nota": ""}, ana)[0] == 201)
    ver("ave delicada con nota se rechaza", pedir("POST", "/rest/v1/fotos", {**foto, "id": str(uuid.uuid4()), "ave": DELICADA, "lugar": None}, ana)[0] == 400)
    for nota in ("Está en -41.5866, -72.5218", "41° 35' sur", "Mira https://maps.app/x"):
        ver(f"nota rechazada: {nota}", pedir("POST", "/rest/v1/fotos", {**foto, "id": str(uuid.uuid4()), "nota": nota}, ana)[0] == 400)
    ver("fecha futura se rechaza", pedir("POST", "/rest/v1/fotos", {**foto, "id": str(uuid.uuid4()), "tomada": "2090-01-01"}, ana)[0] == 400)
    ver("sin fecha se rechaza", pedir("POST", "/rest/v1/fotos", {k: v for k, v in foto.items() if k != "tomada"} | {"id": str(uuid.uuid4())}, ana)[0] == 400)
    ver("región inventada se rechaza", pedir("POST", "/rest/v1/fotos", {**foto, "id": str(uuid.uuid4()), "lugar": None, "region": "-41.58, -72.52"}, ana)[0] == 400)

    en_galeria = lambda: [x for x in pedir("GET", f"/rest/v1/galeria?instagram=eq.{ig}")[1]]
    ver("pendiente no sale en la galería", en_galeria() == [])
    ver("el público no abre un archivo en revisión", pedir("GET", f"/storage/v1/object/public/revision/{id_ana}/{f1}/grande.jpg")[0] >= 400)
    ver("otra persona tampoco", pedir("GET", f"/storage/v1/object/revision/{id_ana}/{f1}/grande.jpg", None, beto)[0] >= 400)
    ver("la admin sí", pedir("GET", f"/storage/v1/object/revision/{id_ana}/{f1}/grande.jpg", None, jefa)[0] == 200)
    yo = str(uuid.uuid4())
    ver("no hay ♥ a una foto sin publicar", pedir("POST", "/rest/v1/rpc/aletear", {"cual": f1, "de": yo, "si": True})[0] >= 400)
    ver("solo un admin publica", pedir("POST", "/rest/v1/rpc/decidir_foto", {"cual": f1, "aprobar": True}, ana)[0] >= 400)
    for n in ("grande", "chica"):
        ver(f"la admin copia {n} a lo público", subir(jefa, "pajarera", f"{f1}/{n}.jpg") == 200)
    ver("la admin publica", pedir("POST", "/rest/v1/rpc/decidir_foto", {"cual": f1, "aprobar": True}, jefa)[0] in (200, 204))
    g = en_galeria()
    ver("sale en la galería", len(g) == 1 and g[0]["autor"] == "Ana", g)
    ver("lleva su fichita", (g[0]["tomada"], g[0]["nota"], g[0]["lugar_id"], g[0]["delicada"]) == ("2026-11-15", "Cantaba", PARQUE, False), g)
    pedir("POST", "/rest/v1/rpc/decidir_foto", {"cual": f2, "aprobar": True}, jefa)
    d = next((x for x in en_galeria() if x["id"] == f2), {})
    ver("de la delicada se ve solo región y mes", (d.get("lugar"), d.get("tomada"), d.get("delicada")) == (None, "2026-11-01", True), d)
    pedir("DELETE", f"/rest/v1/fotos?id=eq.{f2}", None, ana)
    ver("la galería no muestra ids de persona ni correos", not {"fotografo", "codigo", "email"} & set(g[0]))
    ver("el público abre la foto", pedir("GET", f"/storage/v1/object/public/pajarera/{f1}/grande.jpg")[0] == 200)

    a = lambda si: pedir("POST", "/rest/v1/rpc/aletear", {"cual": f1, "de": yo, "si": si})[1]
    ver("♥ cuenta uno por persona y se puede sacar", [a(True), a(True), a(False)] == [1, 1, 0])
    ver("nadie lee la lista de ♥", pedir("GET", "/rest/v1/aleteos")[0] in (401, 403))

    ver("otra persona no borra el archivo", pedir("DELETE", f"/storage/v1/object/pajarera/{f1}/grande.jpg", None, beto)[0] >= 400)
    pedir("DELETE", f"/rest/v1/fotos?id=eq.{f1}", None, beto)
    ver("otra persona no borra la foto", len(en_galeria()) == 1)
    r = pedir("DELETE", f"/storage/v1/object/pajarera/{f1}/grande.jpg", None, ana)
    ver("quien la tomó borra el archivo", r[0] == 200, r)
    pedir("DELETE", f"/rest/v1/fotos?id=eq.{f1}", None, ana)
    ver("quien la tomó retira la foto", en_galeria() == [])
    print("\nTodo bien" if not malas else f"\n{malas} fallas")
    return bool(malas)


if __name__ == "__main__":
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    CLAVE = sys.argv[1]
    sys.exit(main())

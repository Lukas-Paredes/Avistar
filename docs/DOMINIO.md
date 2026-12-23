# Pasar a avistarchile.cl

Decidido el 23 de diciembre de 2026: dominio `avistarchile.cl`, correo `hola@avistarchile.cl`, Instagram `@avistarchile`
(o `@avistar.chile` si está ocupado). La app se sigue llamando **Avistar** bajo el ícono. **Nada de esto existe todavía**:
no cambiar enlaces hasta que Lucas confirme la compra y el cambio de cuenta.

## Cuando Lucas confirme

Cada dato se cambia por separado, a medida que exista, en `app/src/datos/contacto.json`. La app y la web lo leen de ahí.

1. **Instagram:** `"instagram": "avistarchile"`, sin arroba.
2. **Dominio.** En este orden, para que la web no quede caída:
   1. En nic.cl, apuntar el dominio a un servicio de DNS (por ejemplo, Cloudflare).
   2. En ese DNS, registros A de `@` a `185.199.108.153`, `185.199.109.153`, `185.199.110.153` y `185.199.111.153`,
      y un CNAME de `www` a `lukas-paredes.github.io`.
   3. En GitHub, **Settings > Pages > Custom domain**: `avistarchile.cl`. Un archivo CNAME en el repositorio no sirve,
      porque la web se publica con Actions.
   4. Cuando GitHub lo deje, marcar **Enforce HTTPS**.
   5. Recién ahí, `"sitio": "https://avistarchile.cl/"` (termina en `/`).
3. **Correo:** crear `hola@avistarchile.cl` con reenvío al Gmail de Lucas, mandarle uno de prueba y después
   `"correo": "hola@avistarchile.cl"`. Con eso, "Reportar un problema" abre el correo en vez de Instagram.
4. Cambiar las direcciones de `docs/play/FICHA_TIENDA.md` y `docs/play/SEGURIDAD_DE_DATOS.md`.
   `tests/test_play.py` avisa si quedan distintas.
5. Si La Pajarera ya funciona, agregar la dirección nueva en Supabase (ver `docs/PAJARERA.md`).

Fuente de los pasos de GitHub: https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site

## El identificador de la app

Es `cl.avistarchile.app`. Las APK de prueba anteriores usaban `cl.avistar.app`: para Android son dos apps distintas,
así que la nueva se instala al lado y parte con el álbum vacío.

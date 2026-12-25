# La Pajarera de fotógrafos

Primera etapa, decidida por Lucas el 23 de diciembre de 2026: publican solo fotógrafos aprobados, cada uno con su
perfil. El resto mira y da ♥. Nada se publica sin que un admin lo apruebe. Publicar es gratis.

## Cómo funciona

1. La persona postula en `misfotos.html` y recibe un código. Lo manda por Instagram desde su cuenta, y así
   sabemos que es suya.
2. Un admin la aprueba en `revisar.html`.
3. Sube fotos y llena la fichita de cada una: ave, parque o región, fecha y una nota opcional. El navegador borra la ubicación y los datos de la cámara antes de enviarlas. Si la foto es un JPG de hasta
   4096 píxeles y 8 MB, la imagen queda intacta, sin volver a comprimirla. Si es más grande, se achica a 4096.
4. El admin publica o elige un motivo. Al publicar, los archivos se limpian otra vez.
5. Sale en `fotografos.html`, en su perfil (`galeria.html?de=cuenta`) y en la pestaña Pajarera de la app.

Al abrir una foto se ve su fichita. En la web dice además en qué parques es más probable ver esa ave este mes, según los
registros de GBIF (`donde.json`, lo arma `armar_web.py`). En la app lleva a la ficha del ave, a dónde verla y al parque.

Si el ave es sensible o amenazada, la base solo acepta la región, el público ve solo el mes y no hay nota, porque podría
decir el lugar. No hay dónde guardar coordenadas, y la nota no acepta nada que parezca una.

## Echarla a andar (una vez)

1. Crear el proyecto **avistar** en Supabase, región São Paulo.
2. En **SQL Editor**, pegar completo `servidor/pajarera.sql` y apretar **Run**.
3. En **Authentication > Sign In / Providers > Email**, apagar **Confirm email**. El correo gratis de Supabase no le
   llega a cualquiera, así que nadie podría confirmar. La identidad la revisamos con el código de Instagram.
4. Crear la cuenta de admin **antes de que la web esté encendida**, con una clave larga que no se use en otra parte:
   en **Authentication > Users > Add user**. Si dice que ese correo ya existe, parar: alguien se registró con él. Se
   borra ese usuario y se crea de nuevo. Después, en **SQL Editor**, con ese correo:

   ```sql
   insert into public.admins select id from auth.users where email = 'CORREO';
   ```

   El orden importa: como no se confirman correos, cualquiera podría registrarse primero con el correo del admin
   y quedar con sus permisos.
5. Poner la dirección y la llave **publishable** en `web/datos/pajarera.json` y en `app/src/datos/galeria.ts`. Las dos
   son públicas. La llave secreta no se usa en ninguna parte y nunca va en el repositorio.
6. Juntar el PR. Con eso la web se publica sola.
7. Entrar en `misfotos.html` y abrir `revisar.html`.

## Cuánto aguanta gratis

El plan gratis da 1 GB para archivos y 5 GB de descargas al mes, y se pausa tras una semana sin uso (revisado el 23 de
diciembre de 2026, sobre todo en fuentes de terceros; confirmar en supabase.com/pricing). Con fotos de 2 a 5 MB
son entre 200 y 500 fotos. Las galerías cargan versiones de 900 píxeles y la grande solo se baja al tocarla.

Cuando se acerque al límite, los archivos se pueden pasar a Cloudflare R2 (10 GB gratis y no cobra descargas).
Cambian `foto`, `subirA`, `bajarDe` y `borrarDe` en `web/pajarera.js`, y `urlFoto` en la app. R2 necesita además una función que
revise los permisos, por eso no va en esta etapa.

## Lo que todavía no hace

- Recuperar la clave por correo. Mientras tanto se cambia a mano en Authentication > Users.
- Editar el perfil o borrar la cuenta sola. Se pide por Instagram. Para borrarla: retirar sus fotos en Storage y en
  la tabla `fotos`, y después borrar a la persona en Authentication > Users.
- Frenar a quien quiera inflar los ♥ a propósito. El número al azar evita contar dos veces a la gente normal, y hay
  un tope de 5.000 por foto para que nadie llene la base.
- Copias de respaldo. El plan gratis no las hace. Una vez al mes, y antes de cambiar algo en Supabase, sacar una con
  `pg_dump` (la dirección sale en el botón **Connect**) y bajar los archivos de Storage. Se guarda en un lugar
  privado, nunca en este repositorio: lleva correos.
- Pedir un segundo paso (código en el teléfono) a la cuenta de admin. Mientras tanto la protege solo su clave.
- Cobrar por estar. Lo decide Lucas más adelante.

## Antes de subir a Google Play una versión con La Pajarera encendida

Revisar `docs/play/SEGURIDAD_DE_DATOS.md`: el ♥ manda al servidor un número al azar por teléfono.

## Probar

`herramientas/probar_pajarera.py` revisa los permisos contra un Supabase local con Docker.
`python3 herramientas/armar_web.py --vista vista.html` arma una vista donde todo funciona de mentira.

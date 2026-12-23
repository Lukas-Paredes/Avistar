# Paso a paso para publicar Avistar

Calendario: con la cuenta lista esta semana y los probadores inscritos cerca del 5 de enero, los 14 días terminan cerca del 19. Google puede tardar unos días más en aprobar. **Fines de enero es posible, pero justo.** Cada día que se atrase la cuenta se atrasa el lanzamiento.

## 1. El dominio y el correo de Avistar

Compra **avistarchile.cl** en https://www.nic.cl y avísame. El correo público será `hola@avistarchile.cl` y te guío para que te llegue a tu Gmail (ver `docs/DOMINIO.md`). Google lo muestra a todos en la tienda.

No subas la app a Google antes de tener el dominio: el identificador `cl.avistarchile.app` no se puede cambiar después.

## 2. La cuenta de Google Play (US$25, una sola vez)

Si ya abriste una para Dios Contigo, usa la misma y salta al paso 3.

1. Entra a https://play.google.com/console/signup con tu cuenta de Google.
2. Elige cuenta **personal**.
3. Escribe tu nombre y dirección legales, iguales a los de tu carnet.
4. Nombre de desarrollador, que es el que verá la gente: **Avistar**.
5. Paga los US$25 con tarjeta.
6. Sube tu documento cuando lo pida, y confirma tu teléfono y los correos con los códigos.
7. Instala la app **Play Console** en tu Android y confirma ahí que tienes un teléfono.

Google puede tardar unos días en revisar tu identidad. Parte por aquí.

## 3. Junta a los probadores (hoy mismo, mientras esperas)

Pide a unas 20 personas con Android su correo de Gmail. El mensaje está en MENSAJE_PROBADORES.md.

## 4. Guarda la llave de la app (10 minutos, en el computador)

La llave demuestra que las versiones nuevas las mandas tú. Está en los archivos del proyecto, carpeta `privado`: `avistar-llave-subida.p12` y `LEEME_LLAVE.txt`.

1. Copia los dos archivos a un lugar tuyo, como un pendrive o tu Drive personal. No los mandes por chat.
2. Abre https://github.com/Lukas-Paredes/Avistar/settings/secrets/actions y toca **New repository secret**.
3. Crea los dos secretos con el nombre y el valor que dice `LEEME_LLAVE.txt`.

## 5. Arma el archivo para Google

Dime "arma el archivo para Google" o hazlo tú: https://github.com/Lukas-Paredes/Avistar/actions/workflows/play.yml, botón **Run workflow**. En unos 20 minutos queda aquí: https://github.com/Lukas-Paredes/Avistar/releases/download/play/avistar.aab

## 6. Crea la app en Play Console

1. **Crear app**: nombre "Avistar Chile: aves y cantos", español (Latinoamérica), app, gratis.
2. **Contenido de la app**: copia las respuestas de SEGURIDAD_DE_DATOS.md.
3. **Ficha de Play Store**: copia los textos de FICHA_TIENDA.md y sube las imágenes de `graficos`. Después agrega el inglés.

Ojo: una app gratis no puede pasar a ser pagada después. Sí puede vender cosas adentro.

## 7. Parte la prueba cerrada

1. **Probar y publicar > Prueba cerrada > Crear versión**. Sube `avistar.aab` y acepta que Google guarde la llave final.
2. En **Países**, elige Chile.
3. En **Testers**, crea una lista con los correos.
4. Envía a revisión. Cuando la aprueben, copia el enlace para unirse y mándalo.
5. Anota el día en que haya 12 inscritos. Desde ahí se cuentan 14 días seguidos. Si bajan de 12, puede partir de nuevo.

## 8. Pide el lanzamiento

Pasados los 14 días, en el **Panel** aparece **Solicitar acceso a producción**. Pregunta cómo fue la prueba, qué dijeron las personas y qué cambiaste. Pásame los reportes y te escribo las respuestas.

Al publicar, elige Chile y los países de los turistas que más vienen. Si dejas solo Chile, muchos turistas no la podrán instalar.

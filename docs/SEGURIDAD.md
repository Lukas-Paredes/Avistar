# Seguridad de Avistar

Revisión del 23 de diciembre de 2026. Los pasos que son de Lucas (cuentas y claves) están al final.

## Qué puede pasar y qué no

| Miedo | Realidad |
| --- | --- |
| Que entren a la app y roben datos de la gente | La app no tiene cuentas y lo anotado vive en cada teléfono. No hay una base nuestra que robar. Cambia cuando se encienda La Pajarera. |
| Que borren la app | Solo desde las cuentas de Lucas: GitHub (código y web) y Google Play (tienda). **Ahí está el riesgo mayor.** |
| Que copien el código | Se puede: el repositorio es público. Usarlo no está permitido (`LICENCIA.md`), pero eso se reclama, no se impide. |
| Que suban una copia a la tienda | Se puede intentar. No pueden actualizar la nuestra: Google exige nuestra cuenta y nuestra llave. Se denuncia en Google Play. |
| Que alguien reparta una APK falsa de prueba | Se puede: la APK de prueba va firmada con la llave de prueba de Expo, que es pública. Instalar solo desde nuestro enlace. La de la tienda usa otra llave. |
| Que se filtre una llave | El 23 de diciembre se buscaron llaves en todo el historial, ramas y PR incluidos, y no apareció ninguna. |

## Cómo está protegido

- **Llaves fuera del repositorio.** `.gitignore` las bloquea y `tests/test_seguridad.py` falla si aparece una.
- **Firma de la tienda.** `play.yml` abre la llave al final, cuando ya no corre código de terceros, y solo desde `main`.
- **Acciones de GitHub fijas** a una versión exacta (el código largo después de `@`). Para actualizar una, se cambia el código y el
  comentario. No reciben más permisos ni la credencial del repositorio salvo donde hace falta.
- **Web.** Cada página trae una lista cerrada de lo que puede cargar (CSP). Un código ajeno no corre.
- **La Pajarera** (apagada). Los permisos los pone la base, no la página. Lo que se publica es el mismo archivo que
  vio el admin. Hay topes de archivos por persona y de ♥ por foto.

## Pendiente conocido

- La Pajarera: copias de respaldo y segundo paso para el admin. Ver `docs/PAJARERA.md`.
- El mapa de la app abre los enlaces de sus créditos dentro del mismo recuadro. Riesgo bajo: conviene que se abran en
  el navegador. Va con el próximo cambio de la app, para no reemplazar la APK que se está probando.
- `npm audit` avisa de paquetes de Expo y de `react-native-svg` que podrían ponerse lentos con archivos preparados para eso.
  La app solo usa archivos propios. Se resuelve al subir de versión de Expo, no con `npm audit fix --force`.

## Pasos de Lucas

1. **Verificación en dos pasos** en Google (la cuenta de Play y del correo), GitHub e Instagram, con claves distintas. Guardar los
   códigos de recuperación en papel.
2. **Copia de la llave** de la app (`avistar-llave-subida.p12` y `LEEME_LLAVE.txt`) en un pendrive.
3. **Cuidar `main`**: https://github.com/Lukas-Paredes/Avistar/settings/rules > New branch ruleset. Nombre "Cuidar main", Enforcement
   **Active**, en Target branches elegir **Include default branch**, dejar marcadas **Restrict deletions** y **Block force pushes**, y **Create**.
4. **Avisos de llaves y paquetes**: https://github.com/Lukas-Paredes/Avistar/settings/security_analysis, activar Dependabot alerts, Secret
   scanning y Push protection.

## Si algo pasa

- **Se filtró una llave o clave:** cambiarla primero, y después borrar el rastro. Borrarla del repositorio no basta.
- **Se perdió o robaron la llave de subida:** en Play Console se pide una nueva (Request upload key reset). La app no se pierde.
- **Entraron a una cuenta:** cambiar la clave, cerrar las demás sesiones y revisar qué se cambió. El código se recupera desde
  cualquier copia de git.
- **Se filtraron datos de fotógrafos:** apagar La Pajarera vaciando los dos archivos de configuración, pausar el proyecto en Supabase y
  avisar a las personas. Revisar qué pide la Ley 21.719.

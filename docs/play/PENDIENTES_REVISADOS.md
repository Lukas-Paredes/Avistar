# Pendientes antes de Google Play (revisado el 23 de diciembre de 2026)

| Pendiente | Estado |
| --- | --- |
| Licencia del relieve (Copernicus) | **Se puede usar.** Es la versión GLO-90 "Full, Free & Open": gratis, mundial y sin plazo. La app ahora muestra el aviso que pide la licencia para datos modificados y la frase de responsabilidad. No pudimos abrir el PDF oficial desde aquí (sitio bloqueado): el texto del aviso viene de las páginas de Copernicus que lo citan. Conviene que alguien lo compare una vez con [la página oficial](https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM) |
| Enlace de descarga ODbL (humedales) | **Listo** en Créditos y privacidad |
| Lista completa de licencias, visible para cualquiera | **Listo**: enlace a `docs/LICENCIAS.md` |
| Política de privacidad | **Publicada** y enlazada en Configuración y en Créditos. Se corrigió: faltaba decir que el mapa parte cerca de ti y que los cantos se bajan de otros sitios |
| Firma definitiva | **Armada**, falta que Lucas guarde la llave en GitHub (ver PASOS_PARA_LUCAS.md) |
| Seguridad de los datos | **Respuestas listas** en SEGURIDAD_DE_DATOS.md |
| Versión de Android que exige Google (API 36) | **Cumple** |
| Enlaces de entradas de CONAF en el teléfono | **Falta probar** en un teléfono |
| Correo de contacto público | **Falta.** Será hola@avistarchile.cl cuando exista el dominio. Al tenerlo: `correo` en `app/src/datos/contacto.json` (cambia la app y la web) |

## Permisos que se quitaron

- **Ubicación precisa.** Google la hace justificar desde el 27 de enero de 2027. La app solo necesita saber qué parques están cerca y ya usaba precisión baja, así que ahora pide la aproximada.
- **Servicio en primer plano (audio de fondo).** Obligaba a grabar un video para Google. Los cantos ahora suenan solo con la app abierta.
- **Mostrar sobre otras apps.** Venía de las herramientas de desarrollo.

`.github/workflows/play.yml` falla si alguno vuelve a aparecer.

## Por decidir

- **La Pajarera.** La muestra tenía personas y fotos inventadas, y Google puede verla como una función sin terminar. Por ahora la pestaña dice "Muy pronto" y Explorar no muestra esas fotos (`VER_MUESTRA` en `app/src/datos/pajarera.ts`). Lucas confirma.
- **Identificador de la app.** Queda `cl.avistarchile.app` (lo decidió el consejo de marca el 23 de diciembre). No se puede cambiar después de la primera subida, así que no se sube nada hasta que avistarchile.cl sea de Lucas.

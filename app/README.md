# App Avistar (Expo, Android primero)

La app usa los datos reales de `datos/procesados/` (478 aves, 103 lugares, historias y cantos). `npm install` los copia a `src/datos/reales/`. Si cambian los datos, correr `npm run datos`.

## Cómo correrla

```bash
cd app
npm install
npx expo start          # escanear el QR con Expo Go en Android
npx expo start --web    # ver en el navegador (solo para revisar)
npx tsc --noEmit        # revisar tipos
```

## Dónde está cada cosa

| Ruta | Qué es |
| --- | --- |
| `src/app/(tabs)/index.tsx` | Mapa: lugares sobre OpenStreetMap, botón "¿Dónde estoy?" |
| `src/app/(tabs)/lugar.tsx` | Lugar: aves de este mes, de más a menos probable (se puede cambiar el mes) |
| `src/app/(tabs)/album.tsx` | Álbum: todas las especies; vistas a color, el resto en silueta |
| `src/app/(tabs)/perfil.tsx` | Perfil: tus números, tus anotaciones, privacidad, créditos |
| `src/app/ave/[id].tsx` | Ficha del ave: foto, canto, datos, dónde verla este mes, créditos |
| `src/app/anotar.tsx` | "La vi": anotar un avistamiento (pide confirmar si es rara) |
| `src/datos/` | Tipos y acceso a datos. `entradas.ts`: enlaces de entradas y horarios de cada parque |
| `src/almacen/Estado.tsx` | Avistamientos guardados solo en el teléfono (AsyncStorage) |
| `src/componentes/mapaHtml.ts` | El mapa (MapLibre GL dentro de un WebView) |

El formato de los datos está en [`docs/FORMATO_DATOS_APP.md`](../docs/FORMATO_DATOS_APP.md).

## APK de prueba (para instalar en el teléfono)

Cada cambio en `main` (y cada PR que toca `app/`) arma una APK con GitHub Actions (`.github/workflows/apk.yml`).
Para bajarla: GitHub > pestaña **Actions** > "APK de prueba" > la última ejecución en verde > **Artifacts** > `avistar-prueba-apk`.
Se descomprime el .zip, se pasa el `.apk` al teléfono y se instala (Android pide permitir "instalar apps desconocidas").
Va firmada con la llave de prueba: sirve para probar, no para Google Play.

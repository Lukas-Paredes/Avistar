# App Avistar (Expo, Android primero)

Esqueleto de la app. Hoy usa **datos de ejemplo falsos** (`src/datos/ejemplo/`); se nota con un aviso amarillo en cada pantalla.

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
| `src/datos/` | Tipos y acceso a datos. Para usar datos reales se cambian 3 líneas en `index.ts` |
| `src/almacen/Estado.tsx` | Avistamientos guardados solo en el teléfono (AsyncStorage) |
| `src/componentes/mapaHtml.ts` | El mapa (MapLibre GL dentro de un WebView) |

El formato de los datos está en [`docs/FORMATO_DATOS_APP.md`](../docs/FORMATO_DATOS_APP.md).

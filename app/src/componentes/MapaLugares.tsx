// Versión Android/iOS: el mapa va dentro de un WebView.
import { forwardRef, useImperativeHandle, useMemo, useRef } from 'react';
import { WebView as WebViewOriginal } from 'react-native-webview';
import type { ComponentType } from 'react';

// Los tipos de react-native-webview 14 no calzan con RN 0.88; se usa sin tipos estrictos.
const WebView = WebViewOriginal as unknown as ComponentType<any>;
import { coleccionLugares } from '../datos';
import { mapaHtml } from './mapaHtml';

export interface MapaRef {
  centrar: (lon: number, lat: number, marcar?: boolean, zoom?: number) => void;
  encuadrar: (oeste: number, sur: number, este: number, norte: number) => void;
}
export interface MapaProps { alElegirLugar: (id: string) => void }

export const MapaLugares = forwardRef<MapaRef, MapaProps>(function MapaLugares({ alElegirLugar }, ref) {
  const web = useRef<{ injectJavaScript: (js: string) => void }>(null);
  const html = useMemo(() => mapaHtml(coleccionLugares), []);
  useImperativeHandle(ref, () => ({
    centrar: (lon, lat, marcar, zoom) => web.current?.injectJavaScript(`window.centrar(${lon},${lat},${!!marcar},${zoom ?? 0});true;`),
    encuadrar: (o, s, e, n) => web.current?.injectJavaScript(`window.encuadrar(${o},${s},${e},${n});true;`),
  }));
  return (
    <WebView
      ref={web}
      originWhitelist={['*']}
      source={{ html }}
      style={{ flex: 1 }}
      onMessage={(e: { nativeEvent: { data: string } }) => {
        const m = JSON.parse(e.nativeEvent.data);
        if (m.tipo === 'lugar') alElegirLugar(m.id);
      }}
    />
  );
});

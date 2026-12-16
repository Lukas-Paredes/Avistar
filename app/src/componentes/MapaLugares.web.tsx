// Versión web (solo para revisar la maqueta en el navegador): el mapa va en un iframe.
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react';
import { View } from 'react-native';
import { coleccionLugares } from '../datos';
import { mapaHtml } from './mapaHtml';
import type { MapaProps, MapaRef } from './MapaLugares';

export const MapaLugares = forwardRef<MapaRef, MapaProps>(function MapaLugares({ alElegirLugar }, ref) {
  const marco = useRef<HTMLIFrameElement>(null);
  const html = useMemo(() => mapaHtml(coleccionLugares), []);
  useImperativeHandle(ref, () => ({
    centrar: (lon, lat, marcar, zoom) => (marco.current?.contentWindow as any)?.centrar?.(lon, lat, marcar, zoom),
    encuadrar: (o, s, e, n) => (marco.current?.contentWindow as any)?.encuadrar?.(o, s, e, n),
  }));
  useEffect(() => {
    const oir = (e: MessageEvent) => {
      if (e.source !== marco.current?.contentWindow || typeof e.data !== 'string') return;
      const m = JSON.parse(e.data);
      if (m.tipo === 'lugar') alElegirLugar(m.id);
    };
    window.addEventListener('message', oir);
    return () => window.removeEventListener('message', oir);
  }, [alElegirLugar]);
  return (
    <View style={{ flex: 1 }}>
      <iframe ref={marco} srcDoc={html} title="Mapa de lugares" style={{ border: 0, width: '100%', height: '100%', display: 'block' }} />
    </View>
  );
});

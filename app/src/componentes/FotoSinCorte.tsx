// Foto que no corta demasiado al ave. Llena el espacio como siempre, pero nunca esconde más
// del 40 % del ancho o del alto de la foto. Si para llenar tendría que cortar más, la foto se
// achica lo justo y los bordes se rellenan con la misma foto desenfocada (como hacen las apps
// de fotos). Así una foto ancha en una pantalla alta no deja al ave sin cola ni cabeza.
import { Imagen as Image } from './Imagen';
import { useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { t as tr } from '../i18n';
import { claveFoto } from './claveFoto';

const MINIMO_VISIBLE = 0.6;

export function FotoSinCorte({ source, proporcion, style, opacidad = 1, etiqueta, centroAlto = 0.5 }: {
  source: number | { uri: string };
  /** Ancho / alto de la foto. Sin dato, llena el espacio como una foto normal. */
  proporcion?: number;
  style?: StyleProp<ViewStyle>;
  opacidad?: number;
  etiqueta?: string;
  /** Dónde va el centro de la foto, de 0 (arriba) a 1 (abajo), cuando queda espacio libre. */
  centroAlto?: number;
}) {
  const [caja, setCaja] = useState<{ w: number; h: number } | null>(null);
  let medida: { w: number; h: number; x: number; y: number } | null = null;
  if (proporcion && caja && caja.w > 0 && caja.h > 0) {
    const r = proporcion;
    let w = Math.max(caja.w, caja.h * r);
    let h = w / r;
    if (caja.w / w < MINIMO_VISIBLE) { w = caja.w / MINIMO_VISIBLE; h = w / r; }
    if (caja.h / h < MINIMO_VISIBLE) { h = caja.h / MINIMO_VISIBLE; w = h * r; }
    const x = (caja.w - w) / 2;
    const y = h >= caja.h ? (caja.h - h) / 2 : Math.max(0, Math.min(caja.h - h, caja.h * centroAlto - h / 2));
    medida = { w, h, x, y };
  }
  const deja = medida && (medida.w < caja!.w - 1 || medida.h < caja!.h - 1);
  return (
    <View style={[{ overflow: 'hidden' }, style]} accessibilityLabel={tr(etiqueta)}
      onLayout={(e) => { const { width, height } = e.nativeEvent.layout; setCaja({ w: width, h: height }); }}>
      {deja && (
        <>
          <Image source={source} recyclingKey={claveFoto(source)} style={[StyleSheet.absoluteFill, { opacity: opacidad }]} contentFit="cover" blurRadius={24} cachePolicy="disk" />
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.15)' }]} />
        </>
      )}
      <Image source={source} recyclingKey={claveFoto(source)} contentFit="cover" cachePolicy="disk" transition={150}
        style={medida ? { position: 'absolute', left: medida.x, top: medida.y, width: medida.w, height: medida.h, opacity: opacidad }
          : { flex: 1, opacity: opacidad }} />
    </View>
  );
}

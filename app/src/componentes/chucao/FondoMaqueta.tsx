// La escena de la entrada (set de marionetas realista: fieltro, lana, cartón, tela) como fondo quieto para otras
// pantallas. Es UNA imagen (assets/maqueta/escena.webp, hecha con scripts/dibujar-maqueta.js), así que no pesa
// nada dibujarla. Se recorta como "cover".
import { Image, ImageStyle, StyleProp } from 'react-native';

const ESCENA = require('../../../assets/maqueta/escena.webp');
// Lienzo del dibujo y dónde se paran los pies del chucao (sobre el cerro de adelante).
export const LIENZO = { w: 360, h: 690, pieX: 180, pieY: 592 };

export function FondoMaqueta({ ancho, alto, style }: { ancho: number; alto: number; style?: StyleProp<ImageStyle> }) {
  return <Image source={ESCENA} resizeMode="cover" style={[{ width: ancho, height: alto }, style]} />;
}

/** Dónde quedan los pies del chucao en una caja de ancho × alto rellenada como "cover". */
export function perchaMaqueta(ancho: number, alto: number) {
  const s = Math.max(ancho / LIENZO.w, alto / LIENZO.h);
  return { x: ancho / 2 + (LIENZO.pieX - LIENZO.w / 2) * s, y: alto - (LIENZO.h - LIENZO.pieY) * s, escala: s };
}

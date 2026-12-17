// Bosque del sur en papel recortado (coigües, nalcas, helechos, volcán). Formas en formas.json.
// Se dibuja pegado abajo y recortado a lo ancho/alto (como una foto "cover").
import { memo } from 'react';
import Svg, { Circle, G, Path } from 'react-native-svg';
import formas from './formas.json';

const B = formas.bosque;
type Paleta = keyof typeof B.paletas;

/** `parte="frente"`: sin cielo ni sol (para animar el amanecer por detrás, como en la entrada). */
export const Bosque = memo(function Bosque({ ancho, alto, paleta = 'dia', parte = 'todo' }: { ancho: number; alto: number; paleta?: Paleta; parte?: 'todo' | 'frente' }) {
  const pal = B.paletas[paleta] as Record<string, string>;
  return (
    <Svg width={ancho} height={alto} viewBox={`0 0 ${B.w} ${B.h}`} preserveAspectRatio="xMidYMax slice">
      {B.capas.map((c, i) => {
        if (parte === 'frente' && (c.rol === 'cielo' || c.rol === 'sol')) return null;
        const f = pal[c.rol];
        if ('circulo' in c && c.circulo) return <Circle key={i} cx={c.circulo[0]} cy={c.circulo[1]} r={c.circulo[2]} fill={f} />;
        if ('trazo' in c && c.trazo) return <Path key={i} d={c.d} stroke={f} strokeWidth={c.trazo} fill="none" strokeLinecap="round" />;
        if (c.rol === 'cielo') return <Path key={i} d={c.d} fill={f} />;
        // Borde color cielo detrás de cada capa: el corte de papel (el relleno va encima, como paint-order: stroke).
        return (
          <G key={i}>
            <Path d={c.d} fill={pal.corte} stroke={pal.corte} strokeWidth={2.4} strokeLinejoin="round" />
            <Path d={c.d} fill={f} />
          </G>
        );
      })}
    </Svg>
  );
});

/** Dónde queda el tronco caído (para pararle encima al chucao) en una caja de ancho x alto. */
export function percha(ancho: number, alto: number) {
  const s = Math.max(ancho / B.w, alto / B.h);
  return { x: ancho / 2 + (B.percha.x - B.w / 2) * s, y: alto - (B.h - B.percha.y) * s, escala: s };
}

/** Dónde va el sol del bosque (centro y radio) en una caja de ancho x alto. */
export function solDe(ancho: number, alto: number) {
  const s = Math.max(ancho / B.w, alto / B.h);
  const [cx, cy, r] = (B.capas.find((c) => c.rol === 'sol') as { circulo: number[] }).circulo;
  return { x: ancho / 2 + (cx - B.w / 2) * s, y: alto - (B.h - cy) * s, r: r * s };
}

// Piezas de "libreta de terreno" (docs/RECURSOS_PROPIOS.md): papel con sombra dura, matasellos de km,
// postales de lugares, boleto con muescas, cinta, estampillas de aves, sellos de humedal y baldosas.
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, View, type ViewStyle } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { avesDelLugar, subzonaDe, nombreCorto, regionDe } from '../datos/explorar';
import type { Especie, Lugar } from '../datos/tipos';
import { seleccionDe } from '../datos';
import { color } from '../tema';
import { nombreSinTipo, tipoLugar } from './Cercania';
import { FotoAve } from './FotoAve';
import { FotoLugar } from './Tarjetas';
import { Text } from './Texto';
import { t as tr } from '../i18n';

export const esHumedal = (l: Lugar) => tipoLugar(l) === 'Humedal' || l.properties.tipo === ('humedal' as string);
const PREFIJO_HUMEDAL = /^(Sitio RHRAP|Santuario de la Naturaleza|Humedal Urbano|Humedal Marino|Humedal Costero|Circuito Humedales|Sistema de Humedales|Humedales|Humedal)\s*(de la |de los |de las |de |del )?/i;
/** "Sitio RHRAP Humedal Marino de Coihuín" → "Coihuín" (se sacan los prefijos uno tras otro). */
const sinPrefijoHumedal = (n: string) => {
  let r = n.trim();
  for (let i = 0; i < 4; i++) { const s = r.replace(PREFIJO_HUMEDAL, '').trim(); if (s === r || !s) break; r = s; }
  return r.charAt(0).toUpperCase() + r.slice(1);
};
export const nombreCortoLugar = (l: Lugar) => (esHumedal(l) ? sinPrefijoHumedal(l.properties.nombre) : nombreSinTipo(l.properties.nombre));
export const zonaDe = (l: Lugar) => subzonaDe(l) ?? nombreCorto(regionDe(l));

/** El tipo del lugar en palabras chicas, para ir bajo el nombre corto ("humedal junto al mar"). */
export function tipoCorto(l: Lugar): string {
  const t = tipoLugar(l);
  if (t === 'Humedal') return /marin|coster|bah[ií]a|estuario|playa|desembocadura|marisma|caleta/i.test(l.properties.nombre) ? 'humedal junto al mar' : 'humedal';
  return t.toLowerCase();
}

/** Dibujo chico del tipo de lugar: olas (humedal), pino (parque o reserva), cerro (monumento), flor (santuario). */
export function DibujoTipo({ lugar, tam = 22, trazo }: { lugar: Lugar; tam?: number; trazo?: string }) {
  const t = tipoLugar(lugar);
  const c = trazo ?? color.osc;
  if (t === 'Humedal') return <Olas ancho={tam * 1.25} trazo={c} />;
  const d = t === 'Monumento natural' ? 'M2 21 L9 8 L13 14 L16 10 L22 21 Z'
    : t === 'Santuario de la naturaleza' ? 'M12 21 V12 M12 12 C8 12 7 7 9 5 C10 7 11 8 12 9 C13 8 14 7 15 5 C17 7 16 12 12 12 Z'
    : 'M12 2 L5 11 H9 L4 17 H11 V22 H13 V17 H20 L15 11 H19 Z';
  return (
    <Svg width={tam} height={tam} viewBox="0 0 24 24">
      <Path d={d} stroke={c} strokeWidth={1.8} fill="none" strokeLinejoin="round" strokeLinecap="round" />
    </Svg>
  );
}

/** "Casi seguro las ves": muy probables este mes y, si el lugar tiene suficientes listas, además "aves seguras"
 *  (salen en 25 % o más de las listas completas de ese lugar). Ordenadas de la más segura a la menos. Sin sensibles. */
function segurasDe(l: Lugar) {
  const ids = seleccionDe(l.properties.id)?.aves_seguras_ids;
  return ids?.length ? new Map(ids.map((id, i) => [id, i])) : null;
}
export const casiSeguras = (l: Lugar, mes: number) => {
  const seg = segurasDe(l);
  return avesDelLugar(l.properties.id, mes)
    .filter((a) => a.nivelMes === 'muy_probable' && !a.especie.sensible && a.especie.foto && (!seg || seg.has(a.especie.id)))
    .sort((a, b) => (seg ? (seg.get(a.especie.id)! - seg.get(b.especie.id)!) : 0))
    .map((a) => a.especie);
};
/** "Con suerte": las que salen a veces este mes, y las muy probables que no alcanzan a ser seguras en este lugar. */
export const conSuerte = (l: Lugar, mes: number) => {
  const seg = segurasDe(l);
  return avesDelLugar(l.properties.id, mes)
    .filter((a) => !a.especie.sensible && a.especie.foto
      && (a.nivelMes === 'a_veces' || (a.nivelMes === 'muy_probable' && !!seg && !seg.has(a.especie.id))))
    .map((a) => a.especie);
};

/** Papel recortado: sombra dura de 3 px, sin difuminar. */
export function Papel({ children, style, sombra = 3 }: { children: ReactNode; style?: ViewStyle; sombra?: number }) {
  return (
    <View style={[{ position: 'relative' }, style]}>
      <View style={{ position: 'absolute', top: sombra, left: sombra, right: -sombra, bottom: -sombra, borderRadius: (style?.borderRadius as number) ?? 5, backgroundColor: color.osc }} />
      <View style={{ flex: 1, borderRadius: (style?.borderRadius as number) ?? 5, backgroundColor: color.tarjeta, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

/** Matasellos redondo con los km (doble anillo, girado). */
export function Matasellos({ km, tam = 64, style }: { km: number; tam?: number; style?: ViewStyle }) {
  const n = km < 10 ? km.toFixed(1).replace('.', ',') : String(Math.round(km));
  return (
    <View accessibilityLabel={tr(`a ${n} kilómetros`)} style={[{ width: tam, height: tam, borderRadius: tam / 2, borderWidth: 2.5, borderColor: color.osc,
      backgroundColor: `${color.tarjeta}E0`, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '8deg' }] }, style]}>
      <View style={{ position: 'absolute', top: 3, left: 3, right: 3, bottom: 3, borderRadius: tam, borderWidth: 1.5, borderColor: color.osc }} />
      <Text style={{ fontSize: tam * 0.27, fontWeight: '800', color: color.osc, lineHeight: tam * 0.3 }}>{n}</Text>
      <Text style={{ fontSize: tam * 0.14, fontWeight: '700', color: color.osc, letterSpacing: 0.5 }}>KM</Text>
    </View>
  );
}

export function Olas({ ancho = 70, trazo }: { ancho?: number; trazo?: string }) {
  return (
    <Svg width={ancho} height={ancho * 0.57} viewBox="0 0 70 40">
      <Path d="M4 12c8-8 14 8 22 0s14 8 22 0 10 8 18 0" stroke={trazo ?? color.osc} strokeWidth={3} fill="none" strokeLinecap="round" />
      <Path d="M4 26c8-8 14 8 22 0s14 8 22 0 10 8 18 0" stroke={trazo ?? color.osc} strokeWidth={3} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** Postal de un lugar para "Cerca de ti": foto, matasellos de km y pie de papel oscuro. Los humedales, más angostos y con olas. */
export function Postal({ lugar, km, mes, mesNombre }: { lugar: Lugar; km?: number; mes: number; mesNombre: string }) {
  const hum = esHumedal(lugar);
  const n = hum ? 0 : casiSeguras(lugar, mes).length;
  return (
    <Pressable onPress={() => router.push(`/lugar/${lugar.properties.id}`)} accessibilityRole="button"
      accessibilityLabel={tr(`${lugar.properties.nombre}${km != null ? `, a ${Math.round(km)} kilómetros` : ''}`)}
      style={({ pressed }) => ({ width: hum ? 170 : 236, opacity: pressed ? 0.9 : 1 })}>
      <Papel style={{ borderRadius: 5 }}>
        <View style={{ height: hum ? 96 : 148, alignItems: 'center', justifyContent: 'center', backgroundColor: hum ? `${color.osc}1F` : color.riel }}>
          {hum ? <Olas /> : <FotoLugar lugar={lugar} alto={148} sinTexto />}
          {km != null && <Matasellos km={km} style={{ position: 'absolute', top: 8, right: 8 }} tam={hum ? 52 : 64} />}
        </View>
        <View style={{ backgroundColor: color.osc, paddingHorizontal: 10, paddingTop: 8, paddingBottom: 10, minHeight: 64 }}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: '#FFFFFF', lineHeight: 21 }} numberOfLines={2}>{nombreCortoLugar(lugar)}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
            <DibujoTipo lugar={lugar} tam={16} trazo="rgba(255,255,255,0.9)" />
            <Text style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.85)', flexShrink: 1 }} numberOfLines={1}>{tipoCorto(lugar)} · {zonaDe(lugar)}</Text>
          </View>
          {!hum && n > 0 && (
            <Text style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.85)', marginTop: 2 }}>
              <Text style={{ color: '#7BD389', fontWeight: '800' }}>● </Text>{n} aves casi seguras en {mesNombre}
            </Text>
          )}
        </View>
      </Papel>
    </Pressable>
  );
}

/** Boleto: botón con muescas a los lados (como entrada de cine). */
export function Boleto({ onPress, children, etiqueta, oscuro, alto = 56 }: { onPress: () => void; children: ReactNode; etiqueta: string; oscuro?: boolean; alto?: number }) {
  const fondo = oscuro ? color.osc : color.acento;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tr(etiqueta)}
      style={({ pressed }) => ({ minHeight: alto, borderRadius: 4, backgroundColor: fondo, borderWidth: 1.5, borderColor: color.osc,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 22, overflow: 'hidden', opacity: pressed ? 0.88 : 1 })}>
      <View style={{ position: 'absolute', left: -10, width: 18, height: 18, borderRadius: 9, backgroundColor: color.fondo, borderWidth: 1.5, borderColor: color.osc }} />
      <View style={{ position: 'absolute', right: -10, width: 18, height: 18, borderRadius: 9, backgroundColor: color.fondo, borderWidth: 1.5, borderColor: color.osc }} />
      {children}
    </Pressable>
  );
}

/** Cinta de papel (en vez de chips). */
export function Cinta({ texto, oscura }: { texto: string; oscura?: boolean }) {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 11, paddingVertical: 3, backgroundColor: oscura ? color.osc : color.acento, transform: [{ rotate: '-2deg' }] }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: oscura ? '#FFFFFF' : color.acentoTexto }}>{texto}</Text>
    </View>
  );
}

const GIROS = ['-2deg', '1.5deg', '-1deg'];
const SE_OYE = new Set(['scelorchilus-rubecula', 'pteroptochos-tarnii', 'scytalopus-magellanicus']);

/** Estampilla de un ave (borde de papel picado, girada un poco). Toque → ficha. */
export function EstampillaAve({ especie, i = 0, ancho, conNombre = true, vista, lugarId }: { especie: Especie; i?: number; ancho?: number; conNombre?: boolean; vista?: boolean; lugarId?: string }) {
  return (
    <Pressable onPress={() => router.push(`/ave/${especie.id}${lugarId ? `?lugar=${lugarId}` : ''}`)} accessibilityRole="button" accessibilityLabel={tr(especie.nombre_comun)}
      style={{ width: ancho, flex: ancho ? undefined : 1 }}>
      <View style={{ padding: 4, backgroundColor: '#FFFDF6', borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#C9BC9F', transform: [{ rotate: GIROS[i % 3] }],
        shadowColor: '#000', shadowOpacity: 0.18, shadowOffset: { width: 2, height: 2 }, shadowRadius: 0, elevation: 2 }}>
        <FotoAve especie={especie} vista={false} alto={ancho ? ancho - 11 : 92} redondeo={1} atenuar={false} />
        {vista && (
          <View style={{ position: 'absolute', right: -6, bottom: -6, width: 30, height: 30, borderRadius: 15, borderWidth: 2, borderColor: '#2E6B3F', backgroundColor: '#FFFDF6E0',
            alignItems: 'center', justifyContent: 'center', transform: [{ rotate: '-12deg' }] }}>
            <Text style={{ fontSize: 8, fontWeight: '800', color: '#2E6B3F' }}>VISTA</Text>
          </View>
        )}
      </View>
      {conNombre && (
        <View style={{ marginTop: 5 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: color.texto, lineHeight: 14 }} numberOfLines={2}>{especie.nombre_comun}</Text>
          {SE_OYE.has(especie.id) && <Text style={{ fontSize: 10, color: color.textoSuave }}>se oye más que se ve</Text>}
        </View>
      )}
    </Pressable>
  );
}

/** Humedal chico, como sello (3 por fila). */
export function SelloHumedal({ lugar, km }: { lugar: Lugar; km?: number }) {
  return (
    <Pressable onPress={() => router.push(`/lugar/${lugar.properties.id}`)} accessibilityRole="button" accessibilityLabel={tr(lugar.properties.nombre)}
      style={{ width: '31%', flexGrow: 1, maxWidth: '33%' }}>
      <Papel sombra={2}>
        <View style={{ alignItems: 'center', gap: 4, paddingVertical: 8, paddingHorizontal: 4, minHeight: 92 }}>
          <Olas ancho={44} />
          <Text style={{ fontSize: 13, fontWeight: '800', color: color.texto, textAlign: 'center', lineHeight: 15 }} numberOfLines={2}>{nombreCortoLugar(lugar).slice(0, 40)}</Text>
          <Text style={{ fontSize: 10.5, color: color.textoSuave, textAlign: 'center' }} numberOfLines={1}>{tipoCorto(lugar) === 'humedal' ? 'humedal' : 'junto al mar'}{km != null ? ` · ${Math.round(km)} km` : ''}</Text>
        </View>
      </Papel>
    </Pressable>
  );
}

/** Baldosa cuadrada con foto y pie de papel oscuro (parques de una región, regiones). */
export function Baldosa({ lugar, km, titulo, detalle, onPress, dos, tipo, lleno }: { lugar?: Lugar; km?: number; titulo: string; detalle?: string; onPress: () => void; dos?: boolean; tipo?: boolean; lleno?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tr(`${titulo}${detalle ? `, ${detalle}` : ''}`)}
      style={lleno ? { flex: 1 } : { width: dos ? '47%' : '30%', flexGrow: 1, maxWidth: dos ? '49%' : '33%' }}>
      <Papel>
        <View style={{ aspectRatio: 1, justifyContent: 'flex-end', backgroundColor: color.riel }}>
          {lugar && <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}><FotoLugar lugar={lugar} alto={400} sinTexto /></View>}
          {km != null && <Matasellos km={km} tam={dos ? 56 : 46} style={{ position: 'absolute', top: 6, right: 6 }} />}
          <View style={{ backgroundColor: color.osc, paddingHorizontal: 9, paddingVertical: 7 }}>
            <Text style={{ fontSize: dos ? 18 : 15, fontWeight: '800', color: '#FFFFFF', lineHeight: dos ? 20 : 17 }} numberOfLines={2}>{titulo}</Text>
            {detalle && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                {lugar && tipo && <DibujoTipo lugar={lugar} tam={14} trazo="rgba(255,255,255,0.9)" />}
                <Text style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)', flexShrink: 1 }} numberOfLines={1}>{detalle}</Text>
              </View>
            )}
          </View>
        </View>
      </Papel>
    </Pressable>
  );
}

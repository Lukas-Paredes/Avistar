// Lugares en cuadrícula (no en una fila que corre hacia el lado) y el botón para ordenarlos por cercanía.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, View } from 'react-native';
import { useUbicacion } from '../almacen/Ubicacion';
import { accesoCercano, kmEntre, textoDistancia } from '../datos/geo';
import { nombreCorto } from '../datos/explorar';
import type { Acceso, Lugar } from '../datos/tipos';
import { color } from '../tema';
import { FotoLugar } from './Tarjetas';
import { Text } from './Texto';
import { t as tr } from '../i18n';

/** Nombre corto para listas: sin "Parque Nacional", "Sitio RHRAP", etc. (la categoría se muestra aparte). */
export const nombreSinTipo = (n: string) =>
  n.replace(/^(Sitio RHRAP |Santuario de la Naturaleza |Bien Nacional Protegido |Parque Nacional |Reserva Nacional |Monumento Natural |Área Marina y Costera Protegida (de Múltiples Usos )?)+/i, '');

/** Qué es el lugar, en palabras simples, para no confundir "Chiloé" (la isla) con el Parque Nacional Chiloé. */
export function tipoLugar(l: Lugar): string {
  const n = l.properties.nombre;
  if (/^Parque Nacional/i.test(n) || l.properties.tipo === 'parque') return 'Parque nacional';
  if (/^Reserva Nacional/i.test(n)) return 'Reserva nacional';
  if (/^Monumento Natural/i.test(n) || l.properties.tipo === 'monumento') return 'Monumento natural';
  if (/^Santuario/i.test(n)) return 'Santuario de la naturaleza';
  if (/humedal|laguna|estuario|bahía|marisma|desembocadura/i.test(n) || (l.properties.tipo as string) === 'humedal') return 'Humedal';
  if (l.properties.tipo === 'reserva') return 'Área protegida';
  return 'Lugar';
}
const esAreaProtegida = (l: Lugar) => tipoLugar(l) !== 'Humedal' && tipoLugar(l) !== 'Lugar';

/** Un lugar como cuadro: foto arriba, nombre y a cuántos km (o su región). */
export function CuadroLugar({ lugar, km, detalle }: { lugar: Lugar; km?: number; detalle?: string }) {
  const p = lugar.properties;
  const abajo = [km != null ? textoDistancia(km) : null, detalle ?? (km != null ? null : nombreCorto(p.region.split(',')[0]))].filter(Boolean).join(' · ');
  return (
    <Pressable onPress={() => router.push(`/lugar/${p.id}`)} accessibilityRole="button" accessibilityLabel={tr(`${p.nombre}, ${abajo}`)}
      style={({ pressed }) => ({ width: '47%', flexGrow: 1, maxWidth: '49%', backgroundColor: color.tarjeta, borderRadius: 18, overflow: 'hidden',
        borderWidth: 1, borderColor: color.borde, opacity: pressed ? 0.85 : 1 })}>
      <FotoLugar lugar={lugar} alto={104} sinTexto />
      <View style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 2, minHeight: 64 }}>
        <Text style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.6, color: esAreaProtegida(lugar) ? color.bosque : color.textoSuave }} numberOfLines={1}>
          {tipoLugar(lugar).toUpperCase()}
        </Text>
        <Text style={{ fontSize: 15, fontWeight: '700', lineHeight: 19, color: color.texto }} numberOfLines={2}>{nombreSinTipo(p.nombre)}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          {km != null && <Ionicons name="navigate" size={12} color={color.bosque} />}
          <Text style={{ fontSize: 13, fontWeight: km != null ? '700' : '400', color: km != null ? color.bosque : color.textoSuave }} numberOfLines={1}>{abajo}</Text>
        </View>
      </View>
    </Pressable>
  );
}

export function GrillaLugares({ lista, detalle }: { lista: Lugar[]; detalle?: (l: Lugar) => string }) {
  const { distancias } = useUbicacion();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {lista.map((l) => <CuadroLugar key={l.properties.id} lugar={l} km={distancias?.get(l.properties.id)} detalle={detalle?.(l)} />)}
    </View>
  );
}

/** Parques, reservas y monumentos primero (son el corazón del viaje); después humedales y otros.
 *  Con `soloKm` y sabiendo dónde estás, manda la distancia: quien sale hoy busca lo más cerca, sea parque o humedal.
 *  Dentro de cada grupo, por cercanía si sabemos dónde estás; si no, deja el orden que venía. */
export function useOrdenCercania({ soloKm = false }: { soloKm?: boolean } = {}) {
  const { distancias } = useUbicacion();
  return (lista: Lugar[]) => {
    const km = (l: Lugar) => distancias?.get(l.properties.id) ?? 1e9;
    const grupo = (l: Lugar) => ((soloKm && distancias) || esAreaProtegida(l) ? 0 : 1);
    return lista.map((l, i) => [l, i] as const)
      .sort(([a, i], [b, j]) => grupo(a) - grupo(b) || (distancias ? km(a) - km(b) : i - j))
      .map(([l]) => l);
  };
}

/** Botón amable para usar tu ubicación. Desaparece cuando ya la tenemos. */
export function BotonCercania({ texto = 'Ver los más cercanos a ti' }: { texto?: string }) {
  const { estado, pedir } = useUbicacion();
  if (estado === 'lista') {
    return (
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Ionicons name="navigate" size={14} color={color.textoSuave} />
        <Text style={{ fontSize: 13, color: color.textoSuave, flexShrink: 1 }}>Ordenados por cercanía. Tu ubicación no sale de tu teléfono.</Text>
      </View>
    );
  }
  const buscando = estado === 'buscando';
  return (
    <View style={{ gap: 6 }}>
      <Pressable onPress={pedir} disabled={buscando} accessibilityRole="button"
        accessibilityLabel={tr(`${texto}. Usa tu ubicación solo en el teléfono`)}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, borderRadius: 14,
          borderWidth: 1.5, borderColor: color.activo, backgroundColor: color.tarjeta, opacity: pressed || buscando ? 0.7 : 1 })}>
        <Ionicons name="navigate-outline" size={18} color={color.bosque} />
        <Text style={{ fontSize: 15, fontWeight: '700', color: color.bosque }}>{buscando ? 'Buscando dónde estás…' : texto}</Text>
      </Pressable>
      <Text style={{ fontSize: 12, color: color.textoSuave, textAlign: 'center' }}>
        {estado === 'negada' ? 'No diste permiso de ubicación. Puedes activarlo en los ajustes del teléfono.'
          : estado === 'error' ? 'No pudimos saber dónde estás. Intenta al aire libre.'
          : 'Usamos tu ubicación solo en el teléfono, nunca sale de ahí.'}
      </Text>
    </View>
  );
}

export const TIPO_LUGAR: Record<string, string> = { parque: 'Parque nacional', reserva: 'Reserva nacional', monumento: 'Monumento natural', humedal: 'Humedal' };

/** Cómo va la persona: los modos que entiende el enlace de Google Maps (travelmode). */
export type Modo = 'driving' | 'transit' | 'bicycling' | 'walking';
const MODOS: { modo: Modo; texto: string; icono: keyof typeof Ionicons.glyphMap }[] = [
  { modo: 'driving', texto: 'Auto', icono: 'car-outline' },
  { modo: 'transit', texto: 'Micro', icono: 'bus-outline' },
  { modo: 'bicycling', texto: 'Bici', icono: 'bicycle-outline' },
  { modo: 'walking', texto: 'A pie', icono: 'walk-outline' },
];

/**
 * Enlace de Google Maps. Humedales: un acceso por calle. Los demás se buscan por su nombre: el centro del dibujo
 * puede quedar en medio del bosque o de un lago. La app no manda la ubicación: Maps usa la suya.
 */
export function comoLlegar(l: Lugar, acceso: Acceso | null, modo: Modo) {
  const p = l.properties;
  const punto = acceso?.punto ?? (p.tipo === 'humedal' ? p.centro : null);
  const destino = punto ? `${punto[1]},${punto[0]}` : `${p.nombre}, ${nombreCorto(p.region.split(',')[0])}, Chile`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}&travelmode=${modo}`;
}

/**
 * "Cómo llegar" en la ficha del lugar: auto, micro, bici o a pie. Un humedal largo (Caicaén rodea Calbuco) tiene accesos muy
 * distintos: si el que tiene más aves anotadas queda a más de 1 km del más cercano, la persona elige a cuál ir.
 */
export function ComoLlegar({ l }: { l: Lugar }) {
  const { distancias, punto } = useUbicacion();
  const [alMejor, setAlMejor] = useState(false);
  const km = distancias?.get(l.properties.id);
  const mejor = l.properties.mejorAcceso ?? null;
  const cercano = punto ? accesoCercano(punto[0], punto[1], l) : null;
  const dos = !!cercano && !!mejor && kmEntre(cercano.punto, mejor.punto) > 1;
  // Sin ubicación se va al que tiene más aves anotadas.
  const acceso = dos && !alMejor ? cercano : mejor ?? cercano ?? l.properties.accesos?.[0] ?? null;
  const distancia = (n: number) => (n < 0.05 ? 'Estás aquí' : `${textoDistancia(n)} en línea recta`);
  const opciones = dos ? [
    { mejor: false, titulo: 'El más cerca de ti', cerca: cercano.cerca, detalle: distancia(cercano.km) },
    { mejor: true, titulo: 'Donde hay más aves anotadas', cerca: mejor.cerca, detalle: `${mejor.aves} aves · ${distancia(kmEntre(punto!, mejor.punto))}` },
  ] : [];
  return (
    <View style={{ gap: 8, paddingVertical: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 8 }}>
        <Text accessibilityRole="header" style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>Cómo llegar</Text>
        {!dos && km != null && <Text style={{ fontSize: 14, color: color.textoSuave }}>{distancia(km)}</Text>}
      </View>
      {!dos && acceso?.cerca && <Text style={{ fontSize: 14, color: color.texto }}>{`Entrada cerca de ${acceso.cerca}`}</Text>}
      {opciones.map((o) => (
        <Pressable key={o.titulo} accessibilityRole="radio" accessibilityState={{ checked: alMejor === o.mejor }}
          accessibilityLabel={[o.titulo, o.cerca ? `Cerca de ${o.cerca}` : null, o.detalle].filter(Boolean).map((x) => tr(x!)).join('. ')}
          onPress={() => setAlMejor(o.mejor)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}>
          <Ionicons name={alMejor === o.mejor ? 'radio-button-on' : 'radio-button-off'} size={22} color={color.bosque} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }}>{o.titulo}</Text>
            {o.cerca && <Text style={{ fontSize: 14, color: color.texto }}>{`Cerca de ${o.cerca}`}</Text>}
            <Text style={{ fontSize: 13, color: color.textoSuave }}>{o.detalle}</Text>
          </View>
        </Pressable>
      ))}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {MODOS.map((m) => (
          <Pressable key={m.modo} accessibilityRole="link" accessibilityLabel={tr(`Cómo llegar: ${m.texto}. Se abre Google Maps`)}
            onPress={() => Linking.openURL(comoLlegar(l, acceso, m.modo))}
            style={({ pressed }) => ({ flex: 1, minHeight: 56, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 6,
              borderRadius: 5, borderWidth: 1.5, borderColor: color.osc, backgroundColor: color.tarjeta, opacity: pressed ? 0.6 : 1 })}>
            <Ionicons name={m.icono} size={24} color={color.bosque} />
            <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }}>{m.texto}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}


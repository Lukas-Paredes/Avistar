// Lugares en cuadrícula (no en una fila que corre hacia el lado) y el botón para ordenarlos por cercanía.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useUbicacion } from '../almacen/Ubicacion';
import { textoDistancia } from '../datos/geo';
import { nombreCorto } from '../datos/explorar';
import type { Lugar } from '../datos/tipos';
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
 *  Dentro de cada grupo, por cercanía si sabemos dónde estás; si no, deja el orden que venía. */
export function useOrdenCercania() {
  const { distancias } = useUbicacion();
  return (lista: Lugar[]) => {
    const km = (l: Lugar) => distancias?.get(l.properties.id) ?? 1e9;
    const grupo = (l: Lugar) => (esAreaProtegida(l) ? 0 : 1);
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

/** "Cómo llegar": abre Google Maps (app o web) con el lugar como destino. Lo pide la persona y Maps usa su ubicación, no la app. */
export function comoLlegar(l: Lugar) {
  const p = l.properties;
  const porNombre = ['parque', 'reserva', 'monumento'].includes(p.tipo);
  const destino = porNombre ? `${p.nombre}, ${nombreCorto(p.region.split(',')[0])}, Chile` : `${p.centro[1]},${p.centro[0]}`;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}`;
}


// Selectores propios de Avistar, en vez de "cápsulas" genéricas.
// - Pestanas: texto con una raya de color debajo (como en las guías de campo y apps de terreno).
// - Segmentos: barra de ancho completo dividida en partes iguales, con ícono opcional.
// - DiaCalendario: casillas de día (número grande y día de la semana), como un calendario de bolsillo.
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, View } from 'react-native';
import { color } from '../tema';
import { Text } from './Texto';
import { t as tr } from '../i18n';

type Opcion<K extends string> = readonly [K, string] | readonly [K, string, number | undefined];

export function Pestanas<K extends string>({ opciones, valor, onCambio, desplazable }: {
  opciones: readonly Opcion<K>[]; valor: K; onCambio: (k: K) => void; desplazable?: boolean;
}) {
  const fila = opciones.map(([k, n, cuenta]) => {
    const activo = k === valor;
    return (
      <Pressable key={k} onPress={() => onCambio(k)} accessibilityRole="tab" accessibilityState={{ selected: activo }}
        accessibilityLabel={cuenta != null ? `${n}, ${cuenta}` : n}
        style={{ minHeight: 48, justifyContent: 'flex-end', paddingHorizontal: 2, flex: desplazable ? undefined : 1, alignItems: desplazable ? 'flex-start' : 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5, paddingBottom: 9 }}>
          <Text style={{ fontSize: 16, fontWeight: activo ? '800' : '600', color: activo ? color.texto : color.textoSuave, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{n}</Text>
          {cuenta != null && cuenta > 0 && (
            <Text style={{ fontSize: 13, fontWeight: '700', color: activo ? color.bosque : color.textoSuave }}>{cuenta}</Text>
          )}
        </View>
        <View style={{ height: 4, borderRadius: 2, alignSelf: 'stretch', backgroundColor: activo ? color.acento : 'transparent' }} />
      </Pressable>
    );
  });
  return (
    <View accessibilityRole="tablist" style={{ borderBottomWidth: 1, borderBottomColor: color.borde }}>
      {desplazable ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 22 }}>{fila}</ScrollView>
      ) : (
        <View style={{ flexDirection: 'row', gap: 12 }}>{fila}</View>
      )}
    </View>
  );
}

type IconoNombre = React.ComponentProps<typeof Ionicons>['name'];

export function Segmentos<K extends string>({ opciones, valor, onCambio }: {
  opciones: readonly (readonly [K, string, IconoNombre?])[]; valor: K; onCambio: (k: K) => void;
}) {
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: color.borde, borderRadius: 14, padding: 3 }}>
      {opciones.map(([k, n, icono]) => {
        const activo = k === valor;
        return (
          <Pressable key={k} onPress={() => onCambio(k)} accessibilityRole="tab" accessibilityState={{ selected: activo }}
            style={{ flex: 1, minHeight: 46, borderRadius: 11, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
              backgroundColor: activo ? color.tarjeta : 'transparent',
              shadowColor: '#000', shadowOpacity: activo ? 0.12 : 0, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: activo ? 2 : 0 }}>
            {icono && <Ionicons name={icono} size={17} color={activo ? color.bosque : color.textoSuave} />}
            <Text style={{ fontSize: 15, fontWeight: activo ? '800' : '600', color: activo ? color.texto : color.textoSuave }}>{n}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
export function DiaCalendario({ fecha, activo, etiqueta, arriba, onPress }: { fecha: Date; activo: boolean; etiqueta: string; arriba?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: activo }} accessibilityLabel={tr(etiqueta)}
      style={{ width: 56, minHeight: 64, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 1,
        backgroundColor: activo ? color.osc : color.tarjeta, borderWidth: 1, borderColor: activo ? color.osc : color.borde }}>
      <Text style={{ fontSize: 12, fontWeight: '700', color: activo ? color.acentoClaro : color.textoSuave }}>{arriba ?? DIAS[fecha.getDay()]}</Text>
      <Text style={{ fontSize: 21, fontWeight: '800', color: activo ? '#FFFFFF' : color.texto }}>{fecha.getDate()}</Text>
    </Pressable>
  );
}

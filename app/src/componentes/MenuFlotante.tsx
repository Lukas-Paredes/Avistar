// Menú flotante (docs/REDISENO_2.md §1): píldora con las 4 pestañas y, al lado, el botón redondo "Anotar".
// Cada pestaña muestra ícono y su nombre chico debajo; la activa, sobre fondo oscuro (grupo focal 17 dic:
// Gladys, 68 años, no sabía qué eran "el libro" y "las personitas").
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import { Platform, Pressable, View } from 'react-native';
import { color } from '../tema';
import { Text } from './Texto';
import { t as tr } from '../i18n';

const ICONOS: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'compass-outline', album: 'book-outline', pajarera: 'people-outline',
};

/** Nombre corto bajo el ícono de cada pestaña. */
const CORTO: Record<string, string> = { index: 'Explorar', album: 'Álbum', pajarera: 'Pajarera' };

const sombra = Platform.select({
  android: { elevation: 8 },
  default: { shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
});

export function MenuFlotante({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8,
      paddingBottom: Math.max(insets.bottom, 0) + 18, backgroundColor: color.fondo }}>
      <View accessibilityRole="tablist" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: color.tarjeta,
        borderRadius: 999, padding: 6, gap: 2, justifyContent: 'space-between', ...sombra }}>
        {state.routes.map((route, i) => {
          const activa = i === state.index;
          const titulo = (descriptors[route.key]?.options.title as string) ?? route.name;
          const tocar = () => {
            const ev = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!activa && !ev.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable key={route.key} onPress={tocar} accessibilityRole="tab" accessibilityState={{ selected: activa }}
              accessibilityLabel={tr(titulo)}
              style={{ flex: 1, minWidth: 48, minHeight: 48, borderRadius: 999, flexDirection: 'row', alignItems: 'center',
                justifyContent: 'center', gap: 6, paddingHorizontal: 6, backgroundColor: activa ? color.osc : 'transparent' }}>
              <View style={{ alignItems: 'center' }}>
                <Ionicons name={ICONOS[route.name] ?? 'ellipse-outline'} size={20} color={activa ? '#FFFFFF' : color.textoSuave} />
                <Text style={{ color: activa ? '#FFFFFF' : color.textoSuave, fontWeight: activa ? '800' : '600', fontSize: 10, lineHeight: 12 }} numberOfLines={1}>{CORTO[route.name] ?? titulo}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={() => router.push('/anotar')} accessibilityRole="button" accessibilityLabel={tr('Marcar avistamiento')}
        style={{ height: 60, paddingHorizontal: 16, borderRadius: 30, backgroundColor: color.acento, flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', ...sombra }}>
        <Ionicons name="add" size={28} color={color.acentoTexto} />
        <Text style={{ fontSize: 16, fontWeight: '800', color: color.acentoTexto }}>Marcar</Text>
      </Pressable>
    </View>
  );
}

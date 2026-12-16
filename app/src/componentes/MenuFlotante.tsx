// Menú flotante (docs/REDISENO_2.md §1): píldora con las 4 pestañas y, al lado, el botón redondo "Anotar".
// La pestaña activa muestra ícono y nombre; las otras solo el ícono (con nombre para lectores de pantalla).
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/build/react-navigation/bottom-tabs/types';
import { Platform, Pressable, View } from 'react-native';
import { color } from '../tema';
import { Pluma } from './Marca';
import { Text } from './Texto';

const ICONOS: Record<string, keyof typeof Ionicons.glyphMap> = {
  index: 'home-outline', explorar: 'search', cerca: 'navigate-outline', album: 'book-outline',
};

const sombra = Platform.select({
  android: { elevation: 8 },
  default: { shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
});

export function MenuFlotante({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, paddingTop: 8,
      paddingBottom: Math.max(insets.bottom, 0) + 18, backgroundColor: color.fondo }}>
      <View accessibilityRole="tablist" style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: color.tarjeta,
        borderRadius: 999, padding: 6, gap: 2, ...sombra }}>
        {state.routes.map((route, i) => {
          const activa = i === state.index;
          const titulo = (descriptors[route.key]?.options.title as string) ?? route.name;
          const tocar = () => {
            const ev = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!activa && !ev.defaultPrevented) navigateToTab(route.key);
          };
          return (
            <Pressable key={route.key} onPress={tocar} accessibilityRole="tab" accessibilityState={{ selected: activa }}
              accessibilityLabel={titulo}
              style={{ flexGrow: activa ? 1 : 0, minWidth: 48, minHeight: 48, borderRadius: 999, flexDirection: 'row', alignItems: 'center',
                justifyContent: 'center', gap: 6, paddingHorizontal: activa ? 14 : 10, backgroundColor: activa ? color.osc : 'transparent' }}>
              <Ionicons name={ICONOS[route.name] ?? 'ellipse-outline'} size={22} color={activa ? '#FFFFFF' : color.textoSuave} />
              {activa && <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 14 }} numberOfLines={1}>{titulo}</Text>}
            </Pressable>
          );
        })}
      </View>
      <Pressable onPress={() => router.push('/anotar')} accessibilityRole="button" accessibilityLabel="Anotar un avistamiento"
        style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center', ...sombra }}>
        <Pluma alto={30} colores={Array(7).fill(color.acentoTexto)} raquis={color.acento} />
      </Pressable>
    </View>
  );
}

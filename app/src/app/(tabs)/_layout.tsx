import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';
import { color } from '../../tema';

const icono = (nombre: keyof typeof Ionicons.glyphMap) =>
  ({ color: c, size }: { color: ColorValue; size: number }) => <Ionicons name={nombre} size={size} color={c as string} />;

export default function Pestanas() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: color.bosque,
        tabBarInactiveTintColor: color.textoSuave,
        tabBarStyle: { backgroundColor: color.tarjeta, height: 64, paddingBottom: 8 },
        tabBarLabelStyle: { fontSize: 14, fontWeight: '600' },
        headerStyle: { backgroundColor: color.fondo },
        headerTintColor: color.bosque,
        headerTitleStyle: { fontWeight: '700', fontSize: 22 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Inicio', headerShown: false, tabBarIcon: icono('home') }} />
      <Tabs.Screen name="parques" options={{ title: 'Parques', tabBarIcon: icono('leaf') }} />
      <Tabs.Screen name="album" options={{ title: 'Álbum', tabBarIcon: icono('book') }} />
      <Tabs.Screen name="mapa" options={{ title: 'Mapa', tabBarIcon: icono('map') }} />
    </Tabs>
  );
}

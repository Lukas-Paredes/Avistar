import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { color, fuente } from '../../tema';
import { t } from '../../i18n';

// Pestaña activa: pastilla con fondo de marca e ícono claro (docs/IDENTIDAD.md).
const icono = (nombre: keyof typeof Ionicons.glyphMap) =>
  ({ focused }: { focused: boolean }) => (
    <View style={{ borderRadius: 99, paddingHorizontal: 16, paddingVertical: 4, backgroundColor: focused ? color.activo : 'transparent' }}>
      <Ionicons name={nombre} size={22} color={focused ? color.activoTexto : color.textoSuave} />
    </View>
  );

export default function Pestanas() {
  return (
    <Tabs
      // Sin barra propia: la BarraGlobal del layout raíz va en todas las pantallas (Lucas, 18 dic).
      tabBar={() => null}
      screenOptions={{
        tabBarActiveTintColor: color.bosque,
        tabBarInactiveTintColor: color.textoSuave,
        tabBarStyle: { backgroundColor: color.tarjeta, borderTopColor: color.borde, height: 72, paddingTop: 6, paddingBottom: 10 },
        tabBarLabelStyle: { fontSize: 12, fontFamily: fuente.semi },
        headerStyle: { backgroundColor: color.fondo },
        headerShadowVisible: false,
        headerTintColor: color.texto,
        headerTitleStyle: { fontFamily: fuente.titulo, fontSize: 26 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t('Explorar'), headerShown: false, tabBarIcon: icono('compass-outline') }} />
      <Tabs.Screen name="album" options={{ title: t('Mi álbum'), tabBarIcon: icono('book-outline') }} />
      <Tabs.Screen name="pajarera" options={{ title: t('Pajarera'), tabBarIcon: icono('people-outline') }} />
    </Tabs>
  );
}

import { Stack } from 'expo-router/stack';
import { StatusBar } from 'expo-status-bar';
import { ProveedorEstado } from '../almacen/Estado';
import { color } from '../tema';

export default function Raiz() {
  return (
    <ProveedorEstado>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: color.fondo },
          headerTintColor: color.bosque,
          headerTitleStyle: { fontWeight: '700' },
          contentStyle: { backgroundColor: color.fondo },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ave/[id]" options={{ title: 'Ficha del ave' }} />
        <Stack.Screen name="anotar" options={{ title: 'La vi', presentation: 'modal' }} />
        <Stack.Screen name="compartir/[id]" options={{ title: 'Compartir' }} />
        <Stack.Screen name="lugar/[id]" options={{ title: '' }} />
        <Stack.Screen name="region/[id]" options={{ title: '' }} />
        <Stack.Screen name="coleccion/[id]" options={{ title: '' }} />
        <Stack.Screen name="buscar-parque" options={{ title: 'Buscar un parque' }} />
        <Stack.Screen name="creditos" options={{ title: 'Créditos y privacidad' }} />
      </Stack>
    </ProveedorEstado>
  );
}

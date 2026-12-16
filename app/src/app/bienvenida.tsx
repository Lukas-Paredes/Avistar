// Bienvenida de la primera vez: qué es Avistar, dónde funciona mejor y una primera ave para buscar.
// Se muestra una sola vez (queda anotado en el teléfono).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Canto } from '../componentes/Canto';
import { FotoAve } from '../componentes/FotoAve';
import { Logo } from '../componentes/Marca';
import { Text } from '../componentes/Texto';
import { MESES, mesActual } from '../datos';
import { avesParaVerAhora } from '../datos/explorar';
import { color } from '../tema';

export const CLAVE_BIENVENIDA = 'avistar.bienvenida.v1';

function Punto({ icono, texto }: { icono: keyof typeof Ionicons.glyphMap; texto: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icono} size={20} color={color.bosque} />
      </View>
      <Text style={{ flex: 1, fontSize: 17, lineHeight: 24, color: color.texto }}>{texto}</Text>
    </View>
  );
}

export default function Bienvenida() {
  const insets = useSafeAreaInsets();
  const mes = mesActual();
  // La que se ve en más lugares del sur este mes (según los registros), sin aves sensibles.
  const primera = avesParaVerAhora(mes, 20).find((e) => !e.sensible);
  const cerrar = (a?: string) => {
    AsyncStorage.setItem(CLAVE_BIENVENIDA, '1').catch(() => {});
    if (a) router.replace(a as never); else router.back();
  };
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }}
      contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 22, gap: 18 }}>
      <Logo alto={28} />
      <Text style={{ fontSize: 32, fontWeight: '800', lineHeight: 36, color: color.texto }} accessibilityRole="header">Sal a ver aves y llena tu álbum</Text>
      <View style={{ gap: 14 }}>
        <Punto icono="leaf-outline" texto="Parques, reservas y humedales de Chile, con más detalle en La Araucanía, Los Ríos y Los Lagos." />
        <Punto icono="calendar-outline" texto="En cada lugar, qué aves es probable ver este mes, con foto y canto." />
        <Punto icono="add-circle-outline" texto="Marca las que veas. Todo queda solo en tu teléfono." />
      </View>
      {primera && (
        <View style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
          <FotoAve especie={primera} vista={false} alto={200} redondeo={0} atenuar={false} />
          <View style={{ padding: 14, gap: 8 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: color.textoSuave }}>Tu primera ave para buscar</Text>
            <Text style={{ fontSize: 24, fontWeight: '800', color: color.texto }}>{primera.nombre_comun}</Text>
            <Text style={{ fontSize: 15, color: color.textoSuave }}>Es la que se ha visto en más lugares del sur en {MESES[mes - 1].toLowerCase()}.</Text>
            {primera.sonido && <View style={{ flexDirection: 'row' }}><Canto sonido={primera.sonido} nombre={primera.nombre_comun} /></View>}
            {primera.foto && <Text style={{ fontSize: 12, color: color.textoSuave }} numberOfLines={1}>Foto: {primera.foto.autor}, {primera.foto.licencia}</Text>}
          </View>
        </View>
      )}
      <Pressable onPress={() => cerrar()} accessibilityRole="button"
        style={{ minHeight: 56, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 18, fontWeight: '800', color: color.acentoTexto }}>Empezar a explorar</Text>
      </Pressable>
      {primera && (
        <Pressable onPress={() => cerrar(`/ave/${primera.id}`)} accessibilityRole="button" style={{ minHeight: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: color.bosque }}>Ver dónde encontrar {primera.nombre_comun.toLowerCase()}</Text>
        </Pressable>
      )}
    </ScrollView>
  );
}

// Después de "Guardar la duda": no todo se resuelve en el bosque. La duda queda en Mi álbum.
import { router, Stack } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Chucao } from '../componentes/chucao/Chucao';
import { Text } from '../componentes/Texto';
import { color } from '../tema';
import { t as tr } from '../i18n';

export default function DudaGuardada() {
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: tr('') }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32, alignItems: 'center' }}>
        <Chucao tamano={130} pose="alerta" animacion="buscar" borde={color.fondo} style={{ marginTop: 12 }} />
        <Text style={{ fontSize: 26, fontWeight: '800', color: color.texto, textAlign: 'center' }} accessibilityRole="header">Duda guardada</Text>
        <Text style={{ fontSize: 16, lineHeight: 23, color: color.textoSuave, textAlign: 'center' }}>
          No todo se resuelve en el bosque, y está bien. Guardamos el lugar, lo que respondiste y las candidatas. Las encuentras en Mi álbum, para escucharlas en casa con calma y audífonos.
        </Text>
        <Text style={{ fontSize: 14, color: color.textoSuave, textAlign: 'center' }}>Nada de esto sale de tu teléfono.</Text>
        <Pressable onPress={() => router.navigate('/album')} accessibilityRole="button"
          style={{ alignSelf: 'stretch', minHeight: 56, borderRadius: 999, backgroundColor: color.acento, borderWidth: 1.5, borderColor: color.osc, alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: color.acentoTexto }}>Ver en Mi álbum</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '700', color: color.bosque }}>Seguir mirando aves</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

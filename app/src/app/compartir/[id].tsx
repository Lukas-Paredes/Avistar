// Compartir un avistamiento como imagen con un marco simple: ave, lugar y fecha.
// No incluye coordenadas: solo el nombre del lugar (o "Chile" si fue fuera de un parque).
// Nada se comparte solo: la persona elige con quién, desde el menú de su teléfono.
import { Stack, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Platform, Share, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { useEstado } from '../../almacen/Estado';
import { Boton, s } from '../../componentes/ui';
import { especie, lugar } from '../../datos';
import { color } from '../../tema';

export default function Compartir() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { avistamientos } = useEstado();
  const marco = useRef<any>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const a = avistamientos.find((x) => x.id === id);
  const e = a ? especie(a.especie) : undefined;
  if (!a || !e) return <Text style={s.texto}>No encontramos esta anotación.</Text>;
  const donde = a.lugar ? lugar(a.lugar)?.properties.nombre ?? 'Chile' : 'Chile';
  const fecha = new Date(a.fecha).toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
  const texto = `Avisté ${e.nombre_comun} (${e.nombre_cientifico}) en ${donde} con Avistar.`;

  async function compartir() {
    setMensaje(null);
    try {
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(marco, { format: 'png', quality: 1 });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: texto });
      } else {
        await Share.share({ message: texto });
      }
    } catch {
      setMensaje('No se pudo compartir. Intenta de nuevo.');
    }
  }

  return (
    <View style={[s.pantalla, s.contenido]}>
      <Stack.Screen options={{ title: 'Compartir' }} />
      <View ref={marco} collapsable={false} accessible accessibilityLabel={texto}
        style={{ backgroundColor: color.bosque, borderRadius: 18, padding: 10 }}>
        <View style={{ backgroundColor: color.fondo, borderRadius: 12, padding: 22, gap: 10, alignItems: 'center' }}>
          <Text style={{ fontSize: 14, letterSpacing: 2, color: color.tierra, fontWeight: '700' }}>AVISTÉ</Text>
          <Text style={{ fontSize: 30, fontWeight: '800', color: color.texto, textAlign: 'center' }}>{e.nombre_comun}</Text>
          <Text style={{ fontSize: 18, fontStyle: 'italic', color: color.textoSuave, textAlign: 'center' }}>{e.nombre_cientifico}</Text>
          <View style={{ height: 2, width: 60, backgroundColor: color.bosque, marginVertical: 6 }} />
          <Text style={{ fontSize: 20, fontWeight: '700', color: color.bosque, textAlign: 'center' }}>{donde}</Text>
          <Text style={{ fontSize: 16, color: color.textoSuave }}>{fecha}</Text>
          <Text style={{ fontSize: 14, color: color.textoSuave, marginTop: 8 }}>Avistar · aves de Chile</Text>
        </View>
      </View>
      <Boton texto="Compartir" onPress={compartir} etiqueta="Compartir esta imagen" />
      {mensaje && <Text style={s.texto}>{mensaje}</Text>}
      <Text style={s.textoSuave}>Se comparte solo esta imagen: el ave, el lugar y la fecha. Nunca tu ubicación exacta.</Text>
    </View>
  );
}

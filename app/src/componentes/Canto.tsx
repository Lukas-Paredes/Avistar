// Botón para escuchar el canto propio de cada ave. Solo para aprender a reconocerla:
// nunca para atraer aves en terreno (regla 5 de REGLAS_DE_DATOS_Y_FOTOS.md).
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Texto';
import type { Credito } from '../datos/tipos';
import { color } from '../tema';

export function Canto({ sonido, nombre }: { sonido: Credito; nombre: string }) {
  // El audio se baja solo cuando la persona aprieta el botón (cuida sus datos móviles).
  const player = useAudioPlayer(null);
  const cargado = useRef(false);
  const estado = useAudioPlayerStatus(player);
  const sonando = estado.playing;
  const cargando = cargado.current && estado.isBuffering && !sonando;
  return (
    <Pressable
      onPress={() => {
        if (sonando) return player.pause();
        if (!cargado.current) { player.replace({ uri: sonido.archivo }); cargado.current = true; }
        if (estado.didJustFinish || (estado.duration && estado.currentTime >= estado.duration)) player.seekTo(0);
        player.play();
      }}
      accessibilityRole="button"
      accessibilityLabel={sonando ? `Detener el canto de ${nombre}` : `Escuchar el canto de ${nombre}`}
      style={{ flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 }}
    >
      <View style={{ backgroundColor: color.activo, borderRadius: 999, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={sonando ? 'pause' : 'play'} size={20} color={color.activoTexto} />
      </View>
      <Text style={{ color: color.texto, fontSize: 16, fontWeight: '700', flexShrink: 1 }}>{sonando ? 'Escuchando…' : cargando ? 'Cargando…' : 'Cómo suena'}</Text>
    </Pressable>
  );
}

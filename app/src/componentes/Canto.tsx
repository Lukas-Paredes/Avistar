// Botón para escuchar el canto propio de cada ave. Solo para aprender a reconocerla:
// nunca para atraer aves en terreno (regla 5 de REGLAS_DE_DATOS_Y_FOTOS.md).
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useRef } from 'react';
import { Pressable, Text, View } from 'react-native';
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
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: color.bosque, borderRadius: 999, paddingVertical: 10, paddingLeft: 10, paddingRight: 20, alignSelf: 'flex-start' }}
    >
      <View style={{ backgroundColor: '#fff', borderRadius: 999, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={sonando ? 'pause' : 'play'} size={22} color={color.bosque} />
      </View>
      <Text style={{ color: '#fff', fontSize: 17, fontWeight: '700' }}>{sonando ? 'Escuchando…' : cargando ? 'Cargando…' : 'Escuchar su canto'}</Text>
    </Pressable>
  );
}

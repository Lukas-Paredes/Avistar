// Botón para escuchar el canto propio de cada ave. Solo para aprender a reconocerla:
// nunca para atraer aves en terreno (regla 5 de REGLAS_DE_DATOS_Y_FOTOS.md).
import { Ionicons } from '@expo/vector-icons';
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { useRef } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Texto';
import type { Credito } from '../datos/tipos';
import { color } from '../tema';
import { pasito } from '../almacen/Preferencias';

/** `sobreFoto`: versión clara para ir encima de una foto (aves del parque, historias). */
export function Canto({ sonido, nombre, sobreFoto }: { sonido: Credito; nombre: string; sobreFoto?: boolean }) {
  // El audio se baja solo cuando la persona aprieta el botón (cuida sus datos móviles).
  const player = useAudioPlayer(null);
  const cargado = useRef(false);
  const estado = useAudioPlayerStatus(player);
  const sonando = estado.playing;
  const cargando = cargado.current && estado.isBuffering && !sonando;
  return (
    <Pressable
      onPress={() => {
        pasito('canto');
        if (sonando) return player.pause();
        if (!cargado.current) { player.replace({ uri: sonido.archivo }); cargado.current = true; }
        if (estado.didJustFinish || (estado.duration && estado.currentTime >= estado.duration)) player.seekTo(0);
        player.play();
      }}
      accessibilityRole="button"
      accessibilityLabel={sonando ? `Detener el canto de ${nombre}` : `Escuchar el canto de ${nombre}`}
      style={sobreFoto
        ? { flex: 1, minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.35)', borderWidth: 1.5, borderColor: '#FFFFFF', borderRadius: 999, paddingHorizontal: 12 }
        : { flex: 1, minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.riel, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 10 }}
    >
      {sobreFoto ? (
        <Ionicons name={sonando ? 'pause' : 'musical-notes'} size={20} color="#FFFFFF" />
      ) : (
        <View style={{ backgroundColor: color.activo, borderRadius: 999, width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={sonando ? 'pause' : 'play'} size={20} color={color.activoTexto} />
        </View>
      )}
      <Text style={{ color: sobreFoto ? '#FFFFFF' : color.texto, fontSize: 16, fontWeight: '700', flexShrink: 1 }}>{sonando ? 'Escuchando…' : cargando ? 'Cargando…' : sobreFoto ? 'Canto' : 'Cómo suena'}</Text>
    </Pressable>
  );
}

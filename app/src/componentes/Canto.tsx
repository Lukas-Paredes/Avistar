// Botón para escuchar el canto propio de cada ave. Solo para aprender a reconocerla:
// nunca para atraer aves en terreno (regla 5 de REGLAS_DE_DATOS_Y_FOTOS.md).
import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Linking, Pressable, Text } from 'react-native';
import type { Credito } from '../datos/tipos';
import { color } from '../tema';
import { Boton, s } from './ui';

export function Canto({ sonido, nombre }: { sonido: Credito; nombre: string }) {
  const player = useAudioPlayer({ uri: sonido.archivo });
  const estado = useAudioPlayerStatus(player);
  const sonando = estado.playing;
  return (
    <>
      <Boton
        texto={sonando ? 'Detener' : estado.isLoaded || !estado.isBuffering ? 'Escuchar canto' : 'Cargando…'}
        etiqueta={sonando ? `Detener el canto de ${nombre}` : `Escuchar el canto de ${nombre}`}
        onPress={() => {
          if (sonando) return player.pause();
          if (estado.didJustFinish || (estado.duration && estado.currentTime >= estado.duration)) player.seekTo(0);
          player.play();
        }}
      />
      <Text style={s.textoSuave}>
        Grabación: {sonido.autor} · {sonido.licencia}. Por ahora necesita internet.
      </Text>
      {sonido.pagina && (
        <Pressable onPress={() => Linking.openURL(sonido.pagina!)} accessibilityRole="link">
          <Text style={[s.textoSuave, { color: color.bosque, textDecorationLine: 'underline' }]}>Ver la grabación original</Text>
        </Pressable>
      )}
    </>
  );
}

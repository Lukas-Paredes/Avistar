// Celebración al ganar un logro (docs/REDISENO_2.md §5): fondo oscuro, confeti, el ave en un anillo de colores.
// Suena el silbido de "nivel" (sintetizado por nosotros, CC0) al abrir.
import { useEffect } from 'react';
import { sonar } from '../../almacen/Sonidos';
import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../../almacen/Estado';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { Anillo } from '../../componentes/Anillo';
import { Confeti } from '../../componentes/Confeti';
import { FotoAve } from '../../componentes/FotoAve';
import { Text } from '../../componentes/Texto';
import { especie } from '../../datos';
import { LOGROS } from '../../datos/logros';
import { color } from '../../tema';

const TALLAS = ['Vas volando.', 'Esto ya es en serio.', 'Ojo de terreno, como los buenos.', 'Bien avistado.'];

export default function Celebracion() {
  const { id, av } = useLocalSearchParams<{ id: string; av?: string }>();
  const { avistamientos } = useEstado();
  const insets = useSafeAreaInsets();
  const menos = useMenosMovimiento();
  const l = LOGROS.find((x) => x.id === id);
  useEffect(() => { const t = setTimeout(() => sonar('nivel'), 250); return () => clearTimeout(t); }, []);
  const a = avistamientos.find((x) => x.id === av);
  const e = a ? especie(a.especie) : undefined;
  if (!l) return null;
  const talla = TALLAS[(l.id.length + (av?.length ?? 0)) % TALLAS.length];
  return (
    <View style={{ flex: 1, backgroundColor: color.osc, paddingTop: insets.top + 24, paddingBottom: insets.bottom + 20, paddingHorizontal: 24, justifyContent: 'center', gap: 18 }}>
      {!menos && <Confeti />}
      {e && <View style={{ alignItems: 'center' }}><Anillo tam={180} visto={false}><FotoAve especie={e} vista={false} alto={170} redondeo={0} atenuar={false} /></Anillo></View>}
      <View style={{ gap: 8, alignItems: 'center' }} accessible accessibilityLiveRegion="polite">
        <Text style={{ fontSize: 15, fontWeight: '800', letterSpacing: 1, color: color.acentoClaro }}>LOGRO NUEVO</Text>
        <Text style={{ fontSize: 32, fontWeight: '800', lineHeight: 36, color: '#FFFFFF', textAlign: 'center' }} accessibilityRole="header">¡Pah! {l.titulo}</Text>
        <Text style={{ fontSize: 17, lineHeight: 24, color: 'rgba(255,255,255,0.9)', textAlign: 'center' }}>{l.frase}</Text>
        <Text style={{ fontSize: 15, fontStyle: 'italic', color: 'rgba(255,255,255,0.75)' }}>{talla}</Text>
      </View>
      <View style={{ gap: 10, marginTop: 8 }}>
        {av && (
          <Pressable onPress={() => router.replace(`/compartir/${av}`)} accessibilityRole="button"
            style={{ minHeight: 54, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: color.acentoTexto }}>Compartir</Text>
          </Pressable>
        )}
        <Pressable onPress={() => router.back()} accessibilityRole="button"
          style={{ minHeight: 54, borderRadius: 999, borderWidth: 1.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>Seguir</Text>
        </Pressable>
      </View>
    </View>
  );
}

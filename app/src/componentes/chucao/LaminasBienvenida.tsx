// Bienvenida en 3 láminas ilustradas: explorar con binoculares, marcar (la lámina se pega) y La Pajarera con amigos.
// Se pasan deslizando de lado o con "Siguiente". La ilustración se anima al entrar a cada lámina.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { color } from '../../tema';
import { Text } from '../Texto';
import { Bosque, percha } from './Bosque';
import { Chucao } from './Chucao';
import { t as tr } from '../../i18n';

function useEntrada(activo: boolean, ms = 900, retraso = 0) {
  const menos = useMenosMovimiento();
  const v = useRef(new Animated.Value(menos ? 1 : 0)).current;
  useEffect(() => {
    if (!activo) return;
    if (menos) { v.setValue(1); return; }
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: ms, delay: retraso, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [activo, menos, ms, retraso, v]);
  return v;
}

function Binoculares({ activo, ancho }: { activo: boolean; ancho: number }) {
  const v = useEntrada(activo, 1600);
  const r = Math.min(ancho * 0.3, 120);
  const vista = r * 2.9; // ancho del bosque que se ve
  const alto = r * 2;
  const bosqueAlto = vista * (844 / 390);
  const p = percha(vista, bosqueAlto);
  const desplazar = v.interpolate({ inputRange: [0, 1], outputRange: [-r * 0.8, 0] });
  const ojo = (izq: number) => (
    <View style={{ position: 'absolute', left: izq, top: 0, width: r * 2, height: r * 2, borderRadius: r, overflow: 'hidden', borderWidth: 5, borderColor: '#0F1736' }}>
      <Animated.View style={{ position: 'absolute', left: -izq, top: -(p.y - alto * 0.78), width: vista, height: bosqueAlto, transform: [{ translateX: desplazar }] }}>
        <Bosque ancho={vista} alto={bosqueAlto} />
        <Chucao tamano={r * 0.95} traje="natural" borde="#6B4A33" style={{ position: 'absolute', left: p.x - r * 0.57, top: p.y - r * 1.35 }} parpadea={false} />
      </Animated.View>
    </View>
  );
  return (
    <View style={{ width: vista, height: alto }}>
      {ojo(0)}
      {ojo(vista - r * 2)}
      <View style={{ position: 'absolute', left: vista / 2 - 10, top: 0, width: 20, height: r * 0.5, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, backgroundColor: '#0F1736' }} />
    </View>
  );
}

function LaminaPegada({ activo }: { activo: boolean }) {
  const v = useEntrada(activo, 700, 200);
  const pah = useEntrada(activo, 450, 750);
  const hueco = { width: 88, height: 116, borderRadius: 12, borderWidth: 2, borderStyle: 'dashed' as const, borderColor: '#868F83' };
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, width: 288 }}>
        <Animated.View style={{ width: 88, height: 116, borderRadius: 12, backgroundColor: '#FFFFFF', overflow: 'hidden', opacity: v,
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.9, 1] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) }] }}>
          <View style={{ flex: 1, backgroundColor: '#DCE6DD', alignItems: 'center', justifyContent: 'flex-end' }}>
            <Chucao tamano={80} traje="natural" borde="#DCE6DD" style={{ marginBottom: -8 }} />
          </View>
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#151A2E', paddingHorizontal: 8, paddingVertical: 5 }}>Chucao</Text>
        </Animated.View>
        {[1, 2, 3, 4, 5].map((i) => <View key={i} style={hueco} />)}
      </View>
      <Animated.View style={{ position: 'absolute', top: 70, left: 120, backgroundColor: '#F2D044', borderWidth: 2, borderColor: '#1E2B57', borderRadius: 99, paddingHorizontal: 18, paddingVertical: 6,
        transform: [{ scale: pah }, { rotate: '-8deg' }] }}>
        <Text style={{ fontSize: 32, fontWeight: '800', color: '#1E2B57' }}>¡Pah!</Text>
      </Animated.View>
    </View>
  );
}

function Amigos({ activo }: { activo: boolean }) {
  const v = useEntrada(activo, 800, 150);
  const gente: [string, string, boolean][] = [['C', '#3B5BA5', true], ['N', '#6E7A22', true], ['J', '#D2452D', false], ['F', '#1E2B57', false]];
  return (
    <View style={{ alignItems: 'center', gap: 18 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {gente.map(([l, c, nuevo]) => (
          <View key={l} style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c, borderWidth: 3, borderColor: nuevo ? '#F2D044' : '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 20, fontWeight: '800', color: '#FFFFFF' }}>{l}</Text>
          </View>
        ))}
      </View>
      <Animated.View style={{ width: 240, borderRadius: 18, backgroundColor: '#FFFFFF', overflow: 'hidden', opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }] }}>
        <View style={{ height: 136, backgroundColor: '#DCE6DD', alignItems: 'center', justifyContent: 'flex-end' }}>
          <Chucao tamano={128} traje="natural" pose="alerta" borde="#DCE6DD" style={{ marginBottom: -12 }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: '800', fontSize: 16, color: '#151A2E' }}>Chucao</Text>
            <Text style={{ fontSize: 13, color: '#545A6B' }}>Parque Nacional Chiloé</Text>
          </View>
          <Text style={{ fontWeight: '800', fontSize: 15, color: '#D2452D' }}>♥ 12</Text>
        </View>
      </Animated.View>
    </View>
  );
}

const LAMINAS = [
  { titulo: 'Explora con binoculares', texto: 'Cada parque te dice qué aves es probable ver este mes.', fondo: '#1E2B57' },
  { titulo: 'Marca y se pega tu lámina', texto: 'Viste un ave: la marcas y queda en tu álbum. Sin señal también.', fondo: '#EFE8D6' },
  { titulo: 'La Pajarera, con amigos', texto: 'Muy pronto: mira qué avistan tus amigos y regálales un Aleteo.', fondo: '#E6EBF3' },
];

export function LaminasBienvenida({ alTerminar }: { alTerminar: () => void }) {
  const { width: W, height: H } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const ref = useRef<ScrollViewInstance>(null);
  const ir = (n: number) => { if (n > 2) return alTerminar(); setI(n); ref.current?.scrollTo({ x: n * W, animated: true }); };
  const altoDibujo = Math.max(300, H * 0.56);
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <ScrollView ref={ref} horizontal pagingEnabled showsHorizontalScrollIndicator={false} style={{ flex: 1 }}
        onMomentumScrollEnd={(e) => setI(Math.round(e.nativeEvent.contentOffset.x / W))}>
        {LAMINAS.map((l, n) => (
          <View key={n} style={{ width: W, flex: 1 }} accessible accessibilityLabel={tr(`Lámina ${n + 1} de 3. ${l.titulo}. ${l.texto}`)}>
            <View style={{ height: altoDibujo, backgroundColor: l.fondo, alignItems: 'center', justifyContent: 'center', paddingTop: insets.top }}>
              {n === 0 && <Binoculares activo={i === 0} ancho={W} />}
              {n === 1 && <LaminaPegada activo={i === 1} />}
              {n === 2 && <Amigos activo={i === 2} />}
            </View>
            <View style={{ paddingHorizontal: 26, paddingTop: 28, gap: 10 }}>
              <Text style={{ fontSize: 32, lineHeight: 35, fontWeight: '800', color: color.texto }} accessibilityRole="header">{l.titulo}</Text>
              <Text style={{ fontSize: 17, lineHeight: 24, color: color.textoSuave }}>{l.texto}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 22, paddingBottom: insets.bottom + 20, paddingTop: 10 }}>
        <View style={{ flexDirection: 'row', gap: 6, flex: 1 }} accessible accessibilityLabel={tr(`Lámina ${i + 1} de 3`)}>
          {[0, 1, 2].map((k) => <View key={k} style={{ width: k === i ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: k === i ? color.bosque : color.borde }} />)}
        </View>
        {i < 2 && (
          <Pressable onPress={alTerminar} accessibilityRole="button" style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: '700', color: color.textoSuave }}>Saltar</Text>
          </Pressable>
        )}
        <Pressable onPress={() => ir(i + 1)} accessibilityRole="button"
          style={{ minHeight: 54, borderRadius: 999, paddingHorizontal: 24, justifyContent: 'center', backgroundColor: color.acento, borderWidth: 1.5, borderColor: color.osc }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: color.acentoTexto }}>{i === 2 ? 'Empezar' : 'Siguiente'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

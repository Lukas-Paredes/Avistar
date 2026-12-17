// Bienvenida en 3 láminas con el mismo mundo de la entrada: la maqueta de papel y lana (cerros, río, volcán)
// y el chucao de fieltro con sus patitas. 1) Lo miras con binoculares, colgado de sus hilos; 2) su lámina se pega
// en el álbum; 3) La Pajarera con amigos. Se pasan deslizando de lado o con "Siguiente".
// El chucao siempre entra entero: los tamaños se calculan con altoChucaoMaqueta para que nada lo corte.
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, Pressable, ScrollView, useWindowDimensions, View, type ScrollViewInstance } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { color } from '../../tema';
import { Text } from '../Texto';
import { altoChucaoMaqueta, ChucaoMaqueta } from './ChucaoMaqueta';
import { t as tr } from '../../i18n';

const CAPAS = [
  require('../../../assets/maqueta/fondo.webp'),
  require('../../../assets/maqueta/medio.webp'),
  require('../../../assets/maqueta/frente.webp'),
  require('../../../assets/maqueta/trama.webp'),
];
const LW = 360;
const LH = 690;
const PISO = 592; // donde se para el chucao en la entrada (cerro de adelante)
const VERDE_FRENTE = '#3F5F35';
const FIELTRO = '#2B2119';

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

/** La maqueta de la entrada, quieta. escala = px por unidad del lienzo; arriba = dónde queda su borde de arriba. */
function Escena({ ancho, escala, arriba, desplazar }: { ancho: number; escala: number; arriba: number; desplazar?: Animated.AnimatedInterpolation<number> }) {
  const w = LW * escala;
  const capa = { position: 'absolute' as const, left: 0, top: 0, width: w, height: LH * escala };
  return (
    <Animated.View style={{ position: 'absolute', left: (ancho - w) / 2, top: arriba, width: w, height: LH * escala, transform: desplazar ? [{ translateX: desplazar }] : [] }}>
      {CAPAS.map((c, k) => <Image key={k} source={c} style={capa} />)}
    </Animated.View>
  );
}

/** Escena de fondo que llena el cuadro, con los cerros abajo (como la entrada). */
function EscenaLlena({ ancho, alto, oscurecer = 0 }: { ancho: number; alto: number; oscurecer?: number }) {
  const s = Math.max(ancho / LW, alto / (LH - 230));
  return (
    <>
      <Escena ancho={ancho} escala={s} arriba={alto - LH * s} />
      {oscurecer > 0 && <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, backgroundColor: `rgba(30,22,16,${oscurecer})` }} />}
    </>
  );
}

function Binoculares({ activo, ancho, alto, arribaLibre }: { activo: boolean; ancho: number; alto: number; arribaLibre: number }) {
  const v = useEntrada(activo, 1500);
  const baja = useEntrada(activo, 1100, 350);
  const r = Math.min(ancho * 0.29, (alto - arribaLibre) * 0.4);
  const d = r * 0.66;
  const cx = ancho / 2;
  const cy = arribaLibre + (alto - arribaLibre) / 2;
  const h = Math.sqrt(r * r - d * d);
  const s = (ancho / LW) * 1.25; // un poco de zoom, como al mirar por binoculares
  const chuAncho = Math.min(r * 1.05, ancho * 0.3);
  const chuAlto = altoChucaoMaqueta(chuAncho);
  const piso = cy + h * 0.78; // los pies, dentro de la parte común de los dos lentes
  const hueco = `M${cx} ${cy - h} A${r} ${r} 0 1 0 ${cx} ${cy + h} A${r} ${r} 0 1 0 ${cx} ${cy - h} Z`;
  return (
    <View style={{ width: ancho, height: alto, backgroundColor: VERDE_FRENTE, overflow: 'hidden' }}>
      <Escena ancho={ancho} escala={s} arriba={piso - PISO * s} desplazar={v.interpolate({ inputRange: [0, 1], outputRange: [-r * 0.7, 0] })} />
      <Animated.View style={{ position: 'absolute', left: cx - chuAncho / 2, top: piso - chuAlto,
        transform: [{ translateY: baja.interpolate({ inputRange: [0, 1], outputRange: [-(piso + 20), 0] }) }] }}>
        <ChucaoMaqueta ancho={chuAncho} hilos />
      </Animated.View>
      <Svg width={ancho} height={alto} style={{ position: 'absolute', left: 0, top: 0 }}>
        <Path d={`M0 0H${ancho}V${alto}H0Z ${hueco}`} fill={FIELTRO} fillRule="evenodd" />
        <Path d={hueco} stroke="#1A130E" strokeWidth={8} fill="none" />
        <Path d={hueco} stroke="#8A6A4C" strokeWidth={2} strokeDasharray="6 5" fill="none" />
      </Svg>
    </View>
  );
}

function LaminaPegada({ activo }: { activo: boolean }) {
  const v = useEntrada(activo, 700, 200);
  const pah = useEntrada(activo, 450, 750);
  const hueco = { width: 84, height: 112, borderRadius: 10, borderWidth: 2, borderStyle: 'dashed' as const, borderColor: '#A8977A' };
  return (
    <View style={{ backgroundColor: '#FBF6E9', borderRadius: 14, padding: 14, borderWidth: 1.5, borderColor: '#D9CBAE',
      shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 6 }, elevation: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, width: 272 }}>
        <Animated.View style={{ width: 84, height: 112, borderRadius: 10, backgroundColor: '#FFFFFF', overflow: 'hidden', opacity: v, borderWidth: 1, borderColor: '#D9CBAE',
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1.9, 1] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['-14deg', '0deg'] }) }] }}>
          <View style={{ flex: 1, backgroundColor: '#DCE6DD', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4 }}>
            <ChucaoMaqueta ancho={62} />
          </View>
          <Text style={{ fontSize: 12, fontWeight: '800', color: '#151A2E', paddingHorizontal: 7, paddingVertical: 4 }}>Chucao</Text>
        </Animated.View>
        {[1, 2, 3, 4, 5].map((i) => <View key={i} style={hueco} />)}
      </View>
      <Animated.View style={{ position: 'absolute', top: 64, left: 112, backgroundColor: '#F2D044', borderWidth: 2, borderColor: '#5A4636', borderRadius: 99, paddingHorizontal: 18, paddingVertical: 6,
        transform: [{ scale: pah }, { rotate: '-8deg' }] }}>
        <Text style={{ fontSize: 30, fontWeight: '800', color: '#3A2A1E' }}>¡Pah!</Text>
      </Animated.View>
    </View>
  );
}

function Amigos({ activo }: { activo: boolean }) {
  const v = useEntrada(activo, 800, 150);
  const gente: [string, string, boolean][] = [['C', '#3B5BA5', true], ['N', '#6E7A22', true], ['J', '#D2452D', false], ['F', '#5A4636', false]];
  return (
    <View style={{ alignItems: 'center', gap: 16 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        {gente.map(([l, c, nuevo]) => (
          <View key={l} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: c, borderWidth: 3, borderColor: nuevo ? '#F2D044' : '#FBF6E9', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 19, fontWeight: '800', color: '#FFFFFF' }}>{l}</Text>
          </View>
        ))}
      </View>
      <Animated.View style={{ width: 236, borderRadius: 14, backgroundColor: '#FBF6E9', overflow: 'hidden', opacity: v, borderWidth: 1.5, borderColor: '#D9CBAE',
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }, { rotate: '-2deg' }] }}>
        <View style={{ height: 140, backgroundColor: '#DCE6DD', alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 6 }}>
          <ChucaoMaqueta ancho={108} />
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
  { titulo: 'Explora con binoculares', texto: 'Cada parque te dice qué aves es probable ver este mes.' },
  { titulo: 'Marca y se pega tu lámina', texto: 'Viste un ave: la marcas y queda en tu álbum. Sin señal también.' },
  { titulo: 'La Pajarera, con amigos', texto: 'Muy pronto: mira qué avistan tus amigos y regálales un Aleteo.' },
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
            <View style={{ height: altoDibujo, overflow: 'hidden', alignItems: 'center', justifyContent: 'center', paddingTop: insets.top }}>
              {n === 0 ? <View style={{ position: 'absolute', left: 0, top: 0 }}><Binoculares activo={i === 0} ancho={W} alto={altoDibujo} arribaLibre={insets.top} /></View>
                : <EscenaLlena ancho={W} alto={altoDibujo} oscurecer={0.18} />}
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

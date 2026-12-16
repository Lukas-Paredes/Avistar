// Tarjeta del álbum que se da vuelta al tocarla (docs/REDISENO_2.md §4).
// Frente: foto, número y nombre ("Por avistar" si aún no la ves). Revés: cuándo y dónde la viste
// (o dónde verla este mes), un dato corto y "Ver ficha".
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useMenosMovimiento } from '../almacen/MenosMovimiento';
import { ponerMiFoto, quitarMiFoto, useMisFotos } from '../almacen/MisFotos';
import { useUbicacion } from '../almacen/Ubicacion';
import { especies, lugar, MESES, mesActual, textoDe } from '../datos';
import { dondeVerAve } from '../datos/explorar';
import { textoDistancia } from '../datos/geo';
import type { Especie } from '../datos/tipos';
import { color } from '../tema';
import { nombreSinTipo } from './Cercania';
import { FotoAve } from './FotoAve';
import { Text } from './Texto';

const numero = new Map(especies.map((e, i) => [e.id, i + 1]));

function datoCorto(e: Especie) {
  const t = textoDe(e.id);
  // Mejor un dato de cómo es o cómo vive; la etimología ("término latinizado del griego…") no sirve en terreno.
  const raro = /t[ée]rmino|lat[ií]n|griego|cient[ií]fico|etimolog|epíteto|g[ée]nero/i;
  const textos = [t?.bloques?.sabias?.[0]?.texto, t?.bloques?.reconocer?.[0]?.texto, t?.bloques?.vive?.[0]?.texto, t?.resumen];
  const f = textos.flatMap((x) => (x ?? '').split(/(?<=\.)\s+/))
    .find((x) => x.length > 25 && x.length < 160 && !raro.test(x) && !/es una especie/.test(x));
  return f ?? (t?.tamano ? `Mide unos ${t.tamano}.` : '');
}

export function TarjetaGiratoria({ especie: e, alto: ALTO = 220 }: { especie: Especie; alto?: number }) {
  const { avistamientos, vistas } = useEstado();
  const { distancias } = useUbicacion();
  const giro = useRef(new Animated.Value(0)).current;
  const [atras, setAtras] = useState(false);
  const [elegirFoto, setElegirFoto] = useState(false);
  const menos = useMenosMovimiento();
  const misFotos = useMisFotos();
  const miFoto = misFotos[e.id];
  const vista = vistas.has(e.id);
  const dar = () => {
    // Con "reducir movimiento" la tarjeta cambia sin girar.
    if (menos) giro.setValue(atras ? 0 : 1);
    else Animated.spring(giro, { toValue: atras ? 0 : 1, useNativeDriver: true, friction: 8, tension: 60 }).start();
    setAtras(!atras);
    setElegirFoto(false);
  };
  const frente = giro.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const reves = giro.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  const n = String(numero.get(e.id) ?? 0).padStart(3, '0');

  let linea1 = ''; let linea2 = '';
  if (atras) {
    if (vista) {
      const a = avistamientos.filter((x) => x.especie === e.id).sort((x, y) => x.fecha.localeCompare(y.fecha))[0];
      const d = new Date(a.fecha);
      linea1 = `La viste el ${d.getDate()} de ${MESES[d.getMonth()].toLowerCase()} de ${d.getFullYear()}`;
      linea2 = a.lugar ? nombreSinTipo(lugar(a.lugar)?.properties.nombre ?? '') : a.lugarTexto ?? '';
    } else {
      const mes = mesActual();
      const donde = dondeVerAve(e.id).filter((x) => x.porMes[mes - 1] && x.porMes[mes - 1] !== 'rara');
      const mejor = distancias
        ? donde.slice().sort((x, y) => (distancias.get(x.lugar.properties.id) ?? 1e9) - (distancias.get(y.lugar.properties.id) ?? 1e9))[0]
        : donde[0];
      linea1 = 'Dónde verla este mes';
      linea2 = mejor ? `${nombreSinTipo(mejor.lugar.properties.nombre)}${distancias?.has(mejor.lugar.properties.id) ? `, ${textoDistancia(distancias.get(mejor.lugar.properties.id)!)}` : ''}` : 'Este mes es difícil de ver';
    }
  }

  return (
    <Pressable onPress={dar} accessibilityRole="button" accessibilityHint={atras ? 'Toca para ver la foto' : 'Toca para dar vuelta la tarjeta'}
      accessibilityLabel={`N° ${n}. ${vista ? e.nombre_comun : `${e.nombre_comun}, por avistar`}${atras ? `. ${linea1}: ${linea2}` : ''}`}
      style={{ height: ALTO }}>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backfaceVisibility: 'hidden', transform: [{ perspective: 800 }, { rotateY: frente }],
        borderRadius: 18, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
        {miFoto ? <Image source={{ uri: miFoto }} style={{ height: ALTO - 58, width: '100%' }} contentFit="cover" accessibilityLabel={`Tu foto de ${e.nombre_comun}`} />
          : <FotoAve especie={e} vista={vista} alto={ALTO - 58} redondeo={0} />}
        {miFoto && (
          <View style={{ position: 'absolute', top: 8, right: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: color.acento }}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: color.acentoTexto }}>Tu foto</Text>
          </View>
        )}
        <View style={{ paddingHorizontal: 10, paddingVertical: 6 }}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: color.textoSuave }}>N° {n}</Text>
          <Text style={{ fontSize: 15, fontWeight: '700', color: vista ? color.texto : color.textoSuave }} numberOfLines={1}>
            {vista ? e.nombre_comun : `${e.nombre_comun}`}
          </Text>
        </View>
        {!vista && (
          <View style={{ position: 'absolute', top: 8, left: 8, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.55)' }}>
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>Por avistar</Text>
          </View>
        )}
      </Animated.View>
      <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backfaceVisibility: 'hidden', transform: [{ perspective: 800 }, { rotateY: reves }],
        borderRadius: 18, backgroundColor: color.osc, padding: 12, gap: 6, justifyContent: 'space-between' }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: color.acentoClaro }}>N° {n} · {e.nombre_comun}</Text>
          <Text style={{ fontSize: 13, fontWeight: '700', color: '#FFFFFF' }}>{linea1}</Text>
          <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.85)' }} numberOfLines={2}>{linea2}</Text>
          {atras && <Text style={{ fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.75)' }} numberOfLines={4}>{datoCorto(e)}</Text>}
        </View>
        {elegirFoto ? (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Boton icono="camera" texto="Cámara" onPress={() => ponerMiFoto(e.id, 'camara').then(() => setElegirFoto(false))} />
            <Boton icono="images" texto="Galería" onPress={() => ponerMiFoto(e.id, 'galeria').then(() => setElegirFoto(false))} />
            {miFoto && <Boton icono="trash" texto="Quitar" onPress={() => { quitarMiFoto(e.id); setElegirFoto(false); }} />}
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={`Ver ficha de ${e.nombre_comun}`}
              style={{ flex: 1, minHeight: 48, borderRadius: 999, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontWeight: '800', color: '#111' }}>Ver ficha</Text>
            </Pressable>
            <Pressable onPress={() => setElegirFoto(true)} accessibilityRole="button" accessibilityLabel={miFoto ? 'Cambiar tu foto' : 'Poner tu foto en esta lámina'}
              style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="camera-outline" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        )}
      </Animated.View>
    </Pressable>
  );
}

function Boton({ icono, texto, onPress }: { icono: 'camera' | 'images' | 'trash'; texto: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={texto}
      style={{ flex: 1, minHeight: 48, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
      <Ionicons name={icono} size={18} color="#FFFFFF" />
      <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>{texto}</Text>
    </Pressable>
  );
}

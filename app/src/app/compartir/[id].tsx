// Compartir un avistamiento como imagen con un marco simple: ave, lugar y fecha.
// No incluye coordenadas: solo el nombre del lugar (o "Chile" si fue fuera de un parque).
// Nada se comparte solo: la persona elige con quién, desde el menú de su teléfono.
import { router, Stack, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, Share, View } from 'react-native';
import { useMenosMovimiento } from '../../almacen/MenosMovimiento';
import { Confeti } from '../../componentes/Confeti';
import { useMisFotos } from '../../almacen/MisFotos';
import { FotoSinCorte } from '../../componentes/FotoSinCorte';
import { Text } from '../../componentes/Texto';
import { captureRef } from 'react-native-view-shot';
import { useEstado } from '../../almacen/Estado';
import { Boton, s } from '../../componentes/ui';
import { especie, fuenteFoto, lugar, proporcionFoto } from '../../datos';
import { FranjaPlumaje } from '../../componentes/Marca';
import { Bosque, percha } from '../../componentes/chucao/Bosque';
import { Chucao } from '../../componentes/chucao/Chucao';
import { FotoAve } from '../../componentes/FotoAve';
import { Canto } from '../../componentes/Canto';
import { Ionicons } from '@expo/vector-icons';
import { avesDelLugar } from '../../datos/explorar';
import { mesActual } from '../../datos';
import { color, nivelColor } from '../../tema';
import { pasito } from '../../almacen/Preferencias';

export default function Compartir() {
  const { id, nueva } = useLocalSearchParams<{ id: string; nueva?: string }>();
  const { avistamientos } = useEstado();
  const misFotos = useMisFotos();
  const marco = useRef<any>(null);
  const menos = useMenosMovimiento();
  // La lámina "se pega": llega un poco más grande y girada, y se asienta.
  const pegar = useRef(new Animated.Value(nueva && !menos ? 0 : 1)).current;
  useEffect(() => { if (nueva && !menos) Animated.spring(pegar, { toValue: 1, friction: 5, tension: 60, useNativeDriver: true }).start(); }, [nueva, menos, pegar]);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const a = avistamientos.find((x) => x.id === id);
  const e = a ? especie(a.especie) : undefined;
  if (!a || !e) return <Text style={s.texto}>No encontramos esta anotación.</Text>;
  const donde = a.lugar ? lugar(a.lugar)?.properties.nombre ?? 'Chile' : a.lugarTexto || 'Chile';
  const fecha = new Date(a.fecha).toLocaleDateString('es-CL', { day: 'numeric', month: 'short', year: 'numeric' });
  const miFoto = misFotos[e.id];
  const foto = miFoto ? { uri: miFoto } : fuenteFoto(e);
  // Número de esta ave en el álbum: orden en que se anotó cada ave por primera vez.
  const orden = [...new Set([...avistamientos].sort((x, y) => x.fecha.localeCompare(y.fecha)).map((x) => x.especie))];
  const numero = orden.indexOf(e.id) + 1;
  const texto = `${a.como === 'oi' ? 'Escuché' : 'Avisté'} ${e.nombre_comun} (${e.nombre_cientifico}) en ${donde} con Avistar.`;

  async function compartir() {
    setMensaje(null);
    try {
      if (Platform.OS !== 'web' && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(marco, { format: 'png', quality: 1 });
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: texto });
        pasito('postal');
      } else {
        await Share.share({ message: texto });
        pasito('postal');
      }
    } catch {
      setMensaje('No se pudo compartir. Intenta de nuevo.');
    }
  }

  return (
    <View style={[s.pantalla, s.contenido]}>
      {nueva && !menos && <Confeti />}
      <Stack.Screen options={{ title: nueva ? '¡Pah!' : 'Compartir' }} />
      {nueva && (
        <View accessible accessibilityLiveRegion="polite" style={{ gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Chucao tamano={56} traje="plumaje" pose="celebra" animacion={menos ? null : 'salto'} borde={color.fondo} />
            <Text style={{ flex: 1, fontSize: 26, fontWeight: '800', color: color.texto }} accessibilityRole="header">¡Pah! Nueva en tu álbum</Text>
          </View>
          <Text style={{ fontSize: 16, color: color.textoSuave }}>{e.nombre_comun} es tu ave n° {numero}.</Text>
        </View>
      )}
      <Animated.View style={{ transform: [{ scale: pegar.interpolate({ inputRange: [0, 1], outputRange: [1.12, 1] }) },
        { rotate: pegar.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '0deg'] }) }], opacity: pegar.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }) }}>
      <View ref={marco} collapsable={false} accessible accessibilityLabel={texto}
        style={{ width: '100%', maxWidth: 420, alignSelf: 'center', aspectRatio: 4 / 5, borderRadius: 18, overflow: 'hidden', backgroundColor: color.osc }}>
        {foto ? <FotoSinCorte source={foto} proporcion={miFoto ? undefined : proporcionFoto(e.id)} style={{ position: 'absolute', width: '100%', height: '100%' }} />
          : <SinFoto />}
        <View style={{ position: 'absolute', top: 14, left: 14, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.osc, borderRadius: 99, paddingVertical: 6, paddingLeft: 8, paddingRight: 12 }}>
          <Chucao tamano={26} tinta="#FFFFFF" borde={color.osc} />
          <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>avistar</Text>
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: color.osc, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 12, gap: 3 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', letterSpacing: 1, color: color.acentoClaro }}>{a.como === 'oi' ? 'ESCUCHÉ UN' : 'AVISTÉ UN'}</Text>
          <Text style={{ fontSize: 36, fontWeight: '800', lineHeight: 38, color: '#FFFFFF' }} numberOfLines={2}>{e.nombre_comun}</Text>
          <Text style={{ fontSize: 15, color: '#FFFFFF' }}>{donde} · {fecha}</Text>
          <View style={{ marginTop: 8 }}><FranjaPlumaje redonda /></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 4 }}>
            <Text style={{ fontSize: 11, color: '#FFFFFF', opacity: 0.85 }}>Ave n° {numero} de mi álbum</Text>
            {miFoto ? <Text style={{ fontSize: 11, color: '#FFFFFF', opacity: 0.85 }}>Foto: mía</Text> : e.foto && <Text style={{ fontSize: 11, color: '#FFFFFF', opacity: 0.85, flexShrink: 1, textAlign: 'right' }} numberOfLines={1}>Foto: {e.foto.autor}, {e.foto.licencia}</Text>}
          </View>
        </View>
      </View>
      </Animated.View>
      <Boton texto="Compartir" onPress={compartir} etiqueta="Compartir esta imagen" />
      {nueva && a.lugar && <MientrasEstasAqui lugarId={a.lugar} especieId={e.id} />}
      <Pressable onPress={() => router.navigate('/album')} accessibilityRole="button"
        style={{ minHeight: 52, borderRadius: 999, borderWidth: 1.5, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>Ver mi álbum</Text>
      </Pressable>
      {mensaje && <Text style={s.texto}>{mensaje}</Text>}
      <Text style={s.textoSuave}>Se comparte solo esta imagen: el ave, el lugar y la fecha. Nunca tu ubicación exacta. Si la foto no es tuya, lleva el nombre de su autor y su licencia.</Text>
    </View>
  );
}

/** Mientras estás aquí: aves del mismo grupo (familia) que te faltan en este lugar y son probables este mes. Lo que más vale es quedarse mirando. */
function MientrasEstasAqui({ lugarId, especieId }: { lugarId: string; especieId: string }) {
  const { vistas } = useEstado();
  const e = especie(especieId);
  const mes = mesActual();
  const faltan = avesDelLugar(lugarId, mes)
    .filter((x) => x.especie.familia && x.especie.familia === e?.familia && x.especie.id !== especieId && !vistas.has(x.especie.id) && !x.especie.sensible
      && (x.nivelMes === 'muy_probable' || x.nivelMes === 'a_veces'))
    .slice(0, 3);
  if (!e || !faltan.length) return null;
  const nombreLugar = lugar(lugarId)?.properties.nombre.replace(/^(Parque|Reserva|Monumento) (Nacional|Natural) /, '') ?? '';
  return (
    <View style={{ gap: 8, marginTop: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Ionicons name="binoculars-outline" size={20} color={color.bosque} />
        <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }} accessibilityRole="header">Mientras estás aquí</Text>
      </View>
      <Text style={{ fontSize: 14, color: color.textoSuave }}>{faltan.length === 1 ? 'Te falta una parecida' : `Te faltan ${faltan.length} parecidas`} en {nombreLugar}. Quédate quieto unos minutos.</Text>
      {faltan.map((x) => (
        <View key={x.especie.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 16, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
          <Pressable onPress={() => router.push(`/ave/${x.especie.id}?lugar=${lugarId}`)} accessibilityRole="button" accessibilityLabel={`Ficha de ${x.especie.nombre_comun}`} style={{ width: 56 }}>
            <FotoAve especie={x.especie} vista={false} alto={56} atenuar={false} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: color.texto }} numberOfLines={1}>{x.especie.nombre_comun}</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: x.nivelMes ? nivelColor[x.nivelMes] : color.textoSuave }}>{x.nivelMes === 'muy_probable' ? '● Muy probable' : 'A veces'} este mes</Text>
          </View>
          {x.especie.sonido && <View style={{ width: 110 }}><Canto sonido={x.especie.sonido} nombre={x.especie.nombre_comun} sobreFoto /></View>}
        </View>
      ))}
    </View>
  );
}

/** Sin foto del ave: el bosque de papel recortado con el chucao parado en el tronco. */
function SinFoto() {
  const [caja, setCaja] = useState({ w: 0, h: 0 });
  const p = percha(caja.w, caja.h);
  const t = 110 * p.escala;
  return (
    <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0 }} onLayout={(e) => setCaja({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height - 110 })}>
      {caja.w > 0 && <Bosque ancho={caja.w} alto={caja.h} />}
      {caja.w > 0 && <Chucao tamano={t} pose="alerta" borde="#6B4A33" parpadea={false} style={{ position: 'absolute', left: p.x - t * 0.6, top: p.y - t * 1.42 }} />}
    </View>
  );
}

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
import { LaminaPostal } from '../../componentes/Lamina';
import { nombreCortoLugar } from '../../componentes/Papel';
import { Text } from '../../componentes/Texto';
import { captureRef } from 'react-native-view-shot';
import { useEstado } from '../../almacen/Estado';
import { s } from '../../componentes/ui';
import { especie, lugar } from '../../datos';
import { Chucao } from '../../componentes/chucao/Chucao';
import { FotoAve } from '../../componentes/FotoAve';
import { Canto } from '../../componentes/Canto';
import { Ionicons } from '@expo/vector-icons';
import { avesDelLugar } from '../../datos/explorar';
import { mesActual } from '../../datos';
import { color, nivelColor } from '../../tema';
import { pasito } from '../../almacen/Preferencias';
import { localeFechas, t as tr } from '../../i18n';

export default function Compartir() {
  const { id, nueva } = useLocalSearchParams<{ id: string; nueva?: string }>();
  const { avistamientos, borrar } = useEstado();
  const [borrando, setBorrando] = useState(false);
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
  const fecha = new Date(a.fecha).toLocaleDateString(localeFechas(), { day: 'numeric', month: 'short', year: 'numeric' });
  const miFoto = misFotos[e.id];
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
      <Stack.Screen options={{ title: tr(nueva ? '¡Pah!' : 'Compartir') }} />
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
      <View ref={marco} collapsable={false} accessible accessibilityLabel={tr(texto)} style={{ width: '100%', maxWidth: 420, alignSelf: 'center', backgroundColor: color.fondo, padding: 6 }}>
        <LaminaPostal especie={e} lugarTexto={a.lugar ? nombreCortoLugar(lugar(a.lugar)!) : donde} fecha={new Date(a.fecha)} oido={a.como === 'oi'} miFoto={miFoto} numeroAlbum={numero} />
      </View>
      </Animated.View>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {a.lugar && (
          <Pressable onPress={() => router.push(`/anotar?lugar=${a.lugar}`)} accessibilityRole="button" accessibilityLabel={tr(`Marcar otra ave en ${nombreCortoLugar(lugar(a.lugar)!)}`)}
            style={{ flex: 1, minHeight: 56, borderRadius: 999, backgroundColor: color.acento, borderWidth: 1.5, borderColor: color.osc, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <Ionicons name="add" size={22} color={color.acentoTexto} />
            <Text style={{ fontSize: 16, fontWeight: '800', color: color.acentoTexto }} numberOfLines={1}>Marcar otra aquí</Text>
          </Pressable>
        )}
        <Pressable onPress={compartir} accessibilityRole="button" accessibilityLabel={tr('Compartir esta postal')}
          style={{ flex: 1, minHeight: 56, borderRadius: 999, backgroundColor: color.osc, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
          <Ionicons name="share-outline" size={20} color="#FFFFFF" />
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>Compartir</Text>
        </Pressable>
      </View>
      {nueva && a.lugar && <MientrasEstasAqui lugarId={a.lugar} especieId={e.id} />}
      <Pressable onPress={() => router.navigate('/album')} accessibilityRole="button"
        style={{ minHeight: 52, borderRadius: 999, borderWidth: 1.5, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>Ver mi álbum</Text>
      </Pressable>
      {mensaje && <Text style={s.texto}>{mensaje}</Text>}
      {/* Marcada por error: se puede borrar esta sola anotación (crítica de Matías). */}
      {!nueva && (
        borrando ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, backgroundColor: color.aviso }} accessibilityLiveRegion="polite">
            <Text style={{ flex: 1, fontSize: 15, color: color.texto }}>¿Borrar esta anotación de {e.nombre_comun}?</Text>
            <Pressable onPress={() => setBorrando(false)} accessibilityRole="button" style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
              <Text style={{ fontWeight: '800', color: color.texto }}>No</Text>
            </Pressable>
            <Pressable onPress={() => { borrar(a.id); router.back(); }} accessibilityRole="button" accessibilityLabel={tr('Sí, borrar esta anotación')}
              style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 999, backgroundColor: color.osc }}>
              <Text style={{ fontWeight: '800', color: '#FFFFFF' }}>Sí, borrar</Text>
            </Pressable>
          </View>
        ) : (
          <Pressable onPress={() => setBorrando(true)} accessibilityRole="button" accessibilityLabel={tr('Borrar esta anotación (la marqué por error)')}
            style={{ alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }}>
            <Text style={{ fontSize: 14, color: color.textoSuave, textDecorationLine: 'underline' }}>La marqué por error: borrar</Text>
          </Pressable>
        )
      )}
      <Text style={s.textoSuave}>Se comparte solo esta lámina: el ave, el parque y la fecha. Nunca tu ubicación exacta. Si la foto no es tuya, lleva el nombre de su autor y su licencia.</Text>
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
          <Pressable onPress={() => router.push(`/ave/${x.especie.id}?lugar=${lugarId}`)} accessibilityRole="button" accessibilityLabel={tr(`Ficha de ${x.especie.nombre_comun}`)} style={{ width: 56 }}>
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

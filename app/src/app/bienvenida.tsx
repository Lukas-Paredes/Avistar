// Bienvenida de la primera vez, en 3 pantallas cortas:
// 1) qué es Avistar, 2) dónde vives (ubicación o región), 3) tu primera ave en un minuto (+ avisos, si quieres).
// Todo queda en el teléfono.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../almacen/Estado';
import { cambiarPrefs, pasito, usePrefs } from '../almacen/Preferencias';
import { useUbicacion } from '../almacen/Ubicacion';
import { activarAvisos } from '../almacen/Avisos';
import { FotoAve } from '../componentes/FotoAve';
import { Logo } from '../componentes/Marca';
import { Text } from '../componentes/Texto';
import { especie } from '../datos';
import { nombreCorto, PILOTO } from '../datos/explorar';
import { color } from '../tema';

// Aves que casi todos han visto en el sur (también en ciudades y campos).
const COMUNES = ['turdus-falcklandii', 'zonotrichia-capensis', 'milvago-chimango', 'vanellus-chilensis'];

function Punto({ icono, texto }: { icono: keyof typeof Ionicons.glyphMap; texto: string }) {
  return (
    <View style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icono} size={20} color={color.bosque} />
      </View>
      <Text style={{ flex: 1, fontSize: 17, lineHeight: 24, color: color.texto }}>{texto}</Text>
    </View>
  );
}

function BotonGrande({ texto, onPress, suave }: { texto: string; onPress: () => void; suave?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={{ minHeight: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16,
        backgroundColor: suave ? 'transparent' : color.acento, borderWidth: suave ? 1.5 : 0, borderColor: color.borde }}>
      <Text style={{ fontSize: 17, fontWeight: '800', color: suave ? color.texto : color.acentoTexto }}>{texto}</Text>
    </Pressable>
  );
}

export default function Bienvenida() {
  const insets = useSafeAreaInsets();
  const { anotar } = useEstado();
  const { pedir, estado } = useUbicacion();
  const prefs = usePrefs();
  const [paso, setPaso] = useState(0);
  const [avisos, setAvisos] = useState(true);

  async function terminar(especieId?: string) {
    cambiarPrefs({ bienvenida: true, inicio: prefs.inicio ?? new Date().toISOString() });
    if (avisos) activarAvisos();
    if (especieId) {
      const id = await anotar({ especie: especieId, lugar: null });
      pasito('marcar');
      router.replace(`/compartir/${id}?nueva=1`);
    } else router.back();
  }

  const puntos = (
    <View style={{ flexDirection: 'row', gap: 6, alignSelf: 'center' }} accessible accessibilityLabel={`Paso ${paso + 1} de 3`}>
      {[0, 1, 2].map((i) => <View key={i} style={{ width: i === paso ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: i === paso ? color.bosque : color.borde }} />)}
    </View>
  );

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }}
      contentContainerStyle={{ paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24, paddingHorizontal: 22, gap: 18, flexGrow: 1 }}>
      {paso > 0 && <Logo alto={28} />}
      {paso === 0 && (
        <>
          <View style={{ alignItems: 'center', gap: 6, marginTop: 8 }}>
            <View style={{ width: 132, height: 132, borderRadius: 34, backgroundColor: '#1E2B57', alignItems: 'center', justifyContent: 'center' }}>
              <Image source={require('../../assets/logo.png')} style={{ width: 104, height: 104 }} contentFit="contain" accessibilityLabel="Chucao, logo de Avistar" />
            </View>
            <Text style={{ fontSize: 26, fontWeight: '800', color: color.texto }}>Avistar</Text>
          </View>
          <Text style={{ fontSize: 32, fontWeight: '800', lineHeight: 36, color: color.texto }} accessibilityRole="header">Sal a ver aves y llena tu álbum</Text>
          <View style={{ gap: 14 }}>
            <Punto icono="leaf-outline" texto="Parques, reservas y humedales de Chile, con más detalle en La Araucanía, Los Ríos y Los Lagos." />
            <Punto icono="calendar-outline" texto="En cada lugar, qué aves es probable ver este mes, con foto y canto." />
            <Punto icono="add-circle-outline" texto="Marca las que veas. Todo queda solo en tu teléfono." />
          </View>
          <View style={{ flex: 1 }} />
          {puntos}
          <BotonGrande texto="Empezar" onPress={() => setPaso(1)} />
        </>
      )}
      {paso === 1 && (
        <>
          <Text style={{ fontSize: 30, fontWeight: '800', lineHeight: 34, color: color.texto }} accessibilityRole="header">¿Dónde vives?</Text>
          <Text style={{ fontSize: 17, lineHeight: 24, color: color.textoSuave }}>Para mostrarte primero los lugares y aves de tu zona. No sale de tu teléfono.</Text>
          <Pressable onPress={() => { pedir(); setPaso(2); }} accessibilityRole="button"
            style={{ minHeight: 56, borderRadius: 16, backgroundColor: color.osc, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
            <Ionicons name="navigate" size={20} color="#FFFFFF" />
            <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>{estado === 'buscando' ? 'Buscando…' : 'Usar mi ubicación ahora'}</Text>
          </Pressable>
          <Text style={{ fontSize: 15, fontWeight: '700', color: color.textoSuave, marginTop: 6 }}>O elige tu región</Text>
          {[...PILOTO, 'Otra región de Chile'].map((r) => (
            <Pressable key={r} onPress={() => { cambiarPrefs({ region: r }); setPaso(2); }} accessibilityRole="button"
              style={{ minHeight: 52, borderRadius: 16, borderWidth: 1.5, borderColor: prefs.region === r ? color.activo : color.borde, backgroundColor: color.tarjeta,
                flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16 }}>
              <Text style={{ flex: 1, fontSize: 17, fontWeight: '700', color: color.texto }}>{PILOTO.includes(r) ? nombreCorto(r) : r}</Text>
              <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
            </Pressable>
          ))}
          <View style={{ flex: 1 }} />
          {puntos}
          <BotonGrande texto="Saltar" suave onPress={() => setPaso(2)} />
        </>
      )}
      {paso === 2 && (
        <>
          <Text style={{ fontSize: 30, fontWeight: '800', lineHeight: 34, color: color.texto }} accessibilityRole="header">¿Cuál viste esta semana?</Text>
          <Text style={{ fontSize: 17, lineHeight: 24, color: color.textoSuave }}>Toca una y será tu primera lámina.</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {COMUNES.map(especie).filter((e) => e && e.foto).map((e) => (
              <Pressable key={e!.id} onPress={() => terminar(e!.id)} accessibilityRole="button" accessibilityLabel={`La vi: ${e!.nombre_comun}`}
                style={{ flexBasis: '47%', flexGrow: 1, borderRadius: 18, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
                <FotoAve especie={e!} vista={false} alto={130} redondeo={0} atenuar={false} />
                <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto, padding: 10 }} numberOfLines={1}>{e!.nombre_comun}</Text>
              </Pressable>
            ))}
          </View>
          <Pressable onPress={() => setAvisos(!avisos)} accessibilityRole="checkbox" accessibilityState={{ checked: avisos }}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingVertical: 6 }}>
            <Ionicons name={avisos ? 'checkbox' : 'square-outline'} size={26} color={color.bosque} />
            <Text style={{ flex: 1, fontSize: 16, lineHeight: 22, color: color.texto }}>Avísame qué aves llegan y un plan para el fin de semana (máximo 2 veces por semana)</Text>
          </Pressable>
          {puntos}
          <BotonGrande texto="Ninguna todavía" suave onPress={() => terminar()} />
        </>
      )}
    </ScrollView>
  );
}

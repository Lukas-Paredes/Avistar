// Aves de un lugar: una ave por pantalla, se pasan de lado.
// Lleva foto, nombre, si se ve este mes, canto y "Marcar avistamiento". Tocar la foto abre la ficha.
// En lugares chicos no se muestran especies sensibles o amenazadas (regla de ubicaciones sensibles).
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../../almacen/Estado';
import { useMisFotos } from '../../almacen/MisFotos';
import { Canto } from '../../componentes/Canto';
import { nombreSinTipo } from '../../componentes/Cercania';
import { FotoSinCorte } from '../../componentes/FotoSinCorte';
import { Text } from '../../componentes/Texto';
import { fuenteFoto, lugar, MESES, mesMin, mesActual, proporcionFoto, SENSIBLE_MIN_HA } from '../../datos';
import { avesDelLugar, type AveEnLugar } from '../../datos/explorar';
import { color } from '../../tema';
import { t as tr } from '../../i18n';

const NIVEL: Record<string, string> = { muy_probable: 'Muy probable', a_veces: 'A veces', rara: 'Rara' };
const PUNTO: Record<string, string> = { muy_probable: '#7BD88F', a_veces: '#F2D044', rara: '#FFFFFF' };

function textoMeses(meses: number[]) {
  if (meses.length >= 11) return 'casi todo el año';
  return meses.map((m) => mesMin(m - 1).slice(0, 3)).join(', ');
}

export default function AvesDelLugar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { height, width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { vistas } = useEstado();
  const misFotos = useMisFotos();
  const lista = useRef<FlatList<AveEnLugar>>(null);
  const [actual, setActual] = useState(0);
  const mes = mesActual();
  const l = lugar(id);
  const chico = (l?.properties.superficie_ha ?? l?.properties.superficie_calculada_ha ?? 0) < SENSIBLE_MIN_HA;
  const aves = useMemo(() => avesDelLugar(id, mes).filter((a) => (a.especie.foto || misFotos[a.especie.id]) && !(chico && a.especie.sensible)), [id, mes, chico, misFotos]);
  const alVer = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => { if (viewableItems[0]?.index != null) setActual(viewableItems[0].index); }).current;
  if (!l) return null;

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      <FlatList
        ref={lista}
        data={aves}
        keyExtractor={(a) => a.especie.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={alVer}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        initialNumToRender={2}
        windowSize={3}
        renderItem={({ item: a, index }) => {
          const e = a.especie;
          const foto = misFotos[e.id] ? { uri: misFotos[e.id] } : fuenteFoto(e);
          const nivel = a.nivelMes ? `${NIVEL[a.nivelMes]} en ${mesMin(mes - 1)}` : `Este mes es difícil. Se ve en ${textoMeses(a.meses)}`;
          return (
            <View style={{ height, width }}>
              <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={tr(`Ver ficha de ${e.nombre_comun}`)}
                style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>
                {foto && <FotoSinCorte source={foto} proporcion={misFotos[e.id] ? undefined : proporcionFoto(e.id)} centroAlto={0.4} style={{ width: '100%', height: '100%' }} />}
              </Pressable>
              <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingTop: 28, paddingBottom: insets.bottom + 20, gap: 8, backgroundColor: 'rgba(0,0,0,0.5)' }}>
                {vistas.has(e.id) && <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 13 }}>✓ Ya la viste</Text>}
                <Text style={{ color: '#FFFFFF', fontSize: 34, fontWeight: '800', lineHeight: 38 }} accessibilityRole="header">{e.nombre_comun}</Text>
                <Text style={{ color: '#FFFFFF', fontSize: 16, fontWeight: '600' }}>
                  <Text style={{ color: a.nivelMes ? PUNTO[a.nivelMes] : '#FFFFFF' }}>● </Text>{nivel}
                </Text>
                <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
                  {e.sonido ? <Canto sonido={e.sonido} nombre={e.nombre_comun} sobreFoto /> : null}
                  <Pressable onPress={() => router.push(`/anotar?especie=${e.id}&lugar=${l.properties.id}`)} accessibilityRole="button" accessibilityLabel={tr(`Marcar avistamiento de ${e.nombre_comun}`)}
                    style={{ flex: 1, minHeight: 52, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontSize: 17, fontWeight: '800', color: color.acentoTexto }} numberOfLines={1}>+ Marcar</Text>
                  </Pressable>
                </View>
                {index < aves.length - 1 && (
                  <Pressable onPress={() => lista.current?.scrollToIndex({ index: index + 1, animated: true })} accessibilityRole="button"
                    accessibilityLabel={tr('Siguiente ave')} style={{ alignSelf: 'center', minHeight: 48, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="chevron-forward" size={18} color="#FFFFFF" />
                    <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>Siguiente ave</Text>
                  </Pressable>
                )}
                <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }} numberOfLines={1}>
                  {misFotos[e.id] ? 'Tu foto' : e.foto ? `Foto: ${e.foto.autor}, ${e.foto.licencia}` : ''}
                </Text>
              </View>
            </View>
          );
        }}
        ListEmptyComponent={<View style={{ height, alignItems: 'center', justifyContent: 'center', padding: 24 }}><Text style={{ color: '#FFFFFF', fontSize: 17 }}>Aún no tenemos aves con foto para este lugar.</Text></View>}
      />
      {/* Arriba: volver, lugar y en cuál vas */}
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 6, left: 8, right: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr('Volver')}
          style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
        </Pressable>
        <View style={{ flex: 1, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.4)' }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }} numberOfLines={1}>{nombreSinTipo(l.properties.nombre)}</Text>
          {aves.length > 0 && <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 12 }}>Ave {actual + 1} de {aves.length}</Text>}
        </View>
      </View>
    </View>
  );
}

// Modo terreno: al llegar a un parque, una pantalla simple con las 10 aves más probables hoy,
// letras grandes y "Marcar" de un toque. Funciona sin señal (fotos y datos van en la app; el canto no).
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { pasito } from '../../almacen/Preferencias';
import { nombreSinTipo } from '../../componentes/Cercania';
import { FotoAve } from '../../componentes/FotoAve';
import { Text } from '../../componentes/Texto';
import { lugar, MESES, mesMin, mesActual, SENSIBLE_MIN_HA } from '../../datos';
import { avesDelLugar } from '../../datos/explorar';
import { color } from '../../tema';
import { t as tr } from '../../i18n';

const NIVEL: Record<string, string> = { muy_probable: 'Muy probable', a_veces: 'A veces', rara: 'Rara' };

export default function Terreno() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { anotar, vistas } = useEstado();
  const [hoy, setHoy] = useState<Set<string>>(new Set());
  const l = lugar(id);
  if (!l) return null;
  const p = l.properties;
  const mes = mesActual();
  const chico = (p.superficie_ha ?? p.superficie_calculada_ha ?? 0) < SENSIBLE_MIN_HA;
  const aves = avesDelLugar(p.id, mes).filter((a) => a.nivelMes && a.especie.foto && !(chico && a.especie.sensible)).slice(0, 10);

  async function marcar(especieId: string) {
    if (hoy.has(especieId)) return;
    await anotar({ especie: especieId, lugar: p.id });
    pasito('marcar');
    // En terreno no suena nada: estás junto a las aves (regla 5: nada que las atraiga o espante).
    if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setHoy((s) => new Set(s).add(especieId));
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Stack.Screen options={{ title: tr('Modo terreno') }} />
      <Text style={{ fontSize: 28, fontWeight: '800', color: color.texto }} accessibilityRole="header">{nombreSinTipo(p.nombre)}</Text>
      <Text style={{ fontSize: 17, color: color.textoSuave }}>Las {aves.length} más probables en {mesMin(mes - 1)}. Toca "Marcar" cuando veas una. Funciona sin señal.</Text>
      {aves.length === 0 && <Text style={{ fontSize: 18, color: color.textoSuave }}>No hay aves probables con foto para este lugar este mes.</Text>}
      {aves.map(({ especie: e, nivelMes }) => {
        const marcada = hoy.has(e.id);
        return (
          <View key={e.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18, backgroundColor: color.tarjeta,
            borderWidth: 2, borderColor: marcada ? color.bosque : color.borde }}>
            <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={tr(`Ficha de ${e.nombre_comun}`)}
              style={{ width: 84, height: 84, borderRadius: 14, overflow: 'hidden' }}>
              <FotoAve especie={e} vista={false} alto={84} redondeo={14} atenuar={false} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 21, fontWeight: '800', color: color.texto }} numberOfLines={2}>{e.nombre_comun}</Text>
              <Text style={{ fontSize: 15, color: color.textoSuave }}>{nivelMes ? NIVEL[nivelMes] : ''}{vistas.has(e.id) && !marcada ? ' · ya la tienes' : ''}</Text>
            </View>
            <Pressable onPress={() => marcar(e.id)} accessibilityRole="button" accessibilityState={{ checked: marcada }}
              accessibilityLabel={marcada ? `${e.nombre_comun} marcada` : `Marcar ${e.nombre_comun}`}
              style={{ width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', backgroundColor: marcada ? color.bosque : color.acento }}>
              <Ionicons name={marcada ? 'checkmark' : 'add'} size={32} color={marcada ? '#FFFFFF' : color.acentoTexto} />
            </Pressable>
          </View>
        );
      })}
      {hoy.size > 0 && (
        <Pressable onPress={() => router.navigate('/')} accessibilityRole="button"
          style={{ minHeight: 56, borderRadius: 999, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#FFFFFF' }}>Listo: {hoy.size} {hoy.size === 1 ? 'ave' : 'aves'} hoy</Text>
        </Pressable>
      )}
      <Text style={{ fontSize: 14, color: color.textoSuave }}>Avista a distancia: si se va, se fue. No uses cantos para atraerlas.</Text>
    </ScrollView>
  );
}

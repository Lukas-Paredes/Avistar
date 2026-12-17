// Entrena el oído: 5 cantos de aves del sur que se ven este mes. Escuchas y eliges entre 4 fotos.
// Las preguntas cambian cada día. Nunca aves sensibles. El canto se baja de internet al apretar.
import { sonar } from '../almacen/Sonidos';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, Stack } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { pasito } from '../almacen/Preferencias';
import { Canto } from '../componentes/Canto';
import { FotoAve } from '../componentes/FotoAve';
import { Text } from '../componentes/Texto';
import { mesActual } from '../datos';
import { avesParaVerAhora } from '../datos/explorar';
import { color } from '../tema';
import { t as tr } from '../i18n';

export default function Oido() {
  const mes = mesActual();
  const dia = Math.floor(Date.now() / 864e5);
  const rondas = useMemo(() => {
    const pozo = avesParaVerAhora(mes, 60).filter((e) => e.foto && !e.sensible);
    const conCanto = pozo.filter((e) => e.sonido);
    if (conCanto.length < 5 || pozo.length < 4) return [];
    return [0, 1, 2, 3, 4].map((k) => {
      const e = conCanto[(dia * 3 + k * 7) % conCanto.length];
      const otras = pozo.filter((x) => x.id !== e.id);
      const tres = [...new Set([0, 1, 2, 3, 4].map((j) => otras[(dia + k * 11 + j * 17) % otras.length]))].slice(0, 3);
      const op = [e, ...tres];
      return { e, op: op.sort((a, b) => ((a.id.charCodeAt(1) + k + dia) % 5) - ((b.id.charCodeAt(1) + k + dia) % 5)) };
    }).filter((r, i, arr) => arr.findIndex((x) => x.e.id === r.e.id) === i);
  }, [mes, dia]);
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [buenas, setBuenas] = useState(0);
  const fin = i >= rondas.length;
  const r = rondas[i];

  function elegir(id: string) {
    if (elegida) return;
    setElegida(id);
    const ok = id === r.e.id;
    if (ok) setBuenas((b) => b + 1);
    sonar(ok ? 'acierto' : 'fallo');
    if (Platform.OS !== 'web') Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
  }
  function siguiente() {
    setElegida(null);
    if (i + 1 >= rondas.length) pasito('oido');
    setI(i + 1);
  }

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
      <Stack.Screen options={{ title: tr('Entrena el oído') }} />
      {rondas.length === 0 ? (
        <Text style={{ fontSize: 17, color: color.textoSuave }}>Este mes no tenemos suficientes cantos para jugar. Vuelve el próximo mes.</Text>
      ) : fin ? (
        <View style={{ gap: 14, alignItems: 'center', paddingTop: 30 }} accessibilityLiveRegion="polite">
          <Text style={{ fontSize: 30, fontWeight: '800', color: color.texto, textAlign: 'center' }} accessibilityRole="header">
            {buenas >= 4 ? '¡Pah! Buen oído.' : buenas >= 2 ? 'Vas bien.' : 'El oído se entrena.'}
          </Text>
          <Text style={{ fontSize: 20, color: color.texto }}>{buenas} de {rondas.length} cantos</Text>
          <Text style={{ fontSize: 16, color: color.textoSuave, textAlign: 'center' }}>Mañana hay 5 cantos nuevos.</Text>
          <Pressable onPress={() => router.back()} accessibilityRole="button"
            style={{ alignSelf: 'stretch', minHeight: 56, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 17, fontWeight: '800', color: color.acentoTexto }}>Volver</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 6 }} accessible accessibilityLabel={tr(`Canto ${i + 1} de ${rondas.length}`)}>
            {rondas.map((_, k) => <View key={k} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: k < i ? color.bosque : k === i ? color.acento : color.borde }} />)}
          </View>
          <Text style={{ fontSize: 22, fontWeight: '800', color: color.texto }} accessibilityRole="header">Escucha. ¿Cuál es?</Text>
          <View style={{ flexDirection: 'row' }} key={r.e.id}><Canto sonido={r.e.sonido!} nombre="esta ave" /></View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
            {r.op.map((o) => {
              const marca = elegida ? (o.id === r.e.id ? 'bien' : o.id === elegida ? 'mal' : null) : null;
              return (
                <Pressable key={o.id} onPress={() => elegir(o.id)} accessibilityRole="button" accessibilityLabel={tr(o.nombre_comun)}
                  accessibilityState={{ selected: elegida === o.id }}
                  style={{ flexBasis: '47%', flexGrow: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 3,
                    borderColor: marca === 'bien' ? '#2E8B57' : marca === 'mal' ? '#C0392B' : color.borde, opacity: elegida && !marca ? 0.5 : 1 }}>
                  <FotoAve especie={o} vista={false} alto={120} redondeo={0} atenuar={false} />
                  <View style={{ flexDirection: 'row', alignItems: 'center', padding: 8, gap: 4 }}>
                    <Text style={{ flex: 1, fontSize: 15, fontWeight: '700', color: color.texto }} numberOfLines={2}>{o.nombre_comun}</Text>
                    {marca && <Ionicons name={marca === 'bien' ? 'checkmark-circle' : 'close-circle'} size={22} color={marca === 'bien' ? '#2E8B57' : '#C0392B'} />}
                  </View>
                </Pressable>
              );
            })}
          </View>
          {elegida && (
            <View style={{ gap: 10 }} accessibilityLiveRegion="polite">
              <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }}>{elegida === r.e.id ? '¡Pah! Le achuntaste.' : `Era ${r.e.nombre_comun}.`}</Text>
              <Pressable onPress={siguiente} accessibilityRole="button"
                style={{ minHeight: 56, borderRadius: 999, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: color.acentoTexto }}>{i + 1 < rondas.length ? 'Siguiente canto' : 'Ver resultado'}</Text>
              </Pressable>
            </View>
          )}
          <Text style={{ fontSize: 13, color: color.textoSuave }}>
            {r.e.sonido?.autor ? `Canto: ${r.e.sonido.autor}, ${r.e.sonido.licencia}. ` : ''}Fotos con su autor en la ficha de cada ave. Escucha para aprender: no uses cantos para atraer aves en terreno.
          </Text>
        </>
      )}
    </ScrollView>
  );
}

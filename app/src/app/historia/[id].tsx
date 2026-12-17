// Modo historia de un ave (docs/REDISENO_2.md §3.3): láminas a pantalla completa.
// Tocar a la derecha avanza, a la izquierda retrocede. Barras arriba. Sin avance automático (cada uno lee a su ritmo).
import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { marcarHistoria } from '../../almacen/Historias';
import { Canto } from '../../componentes/Canto';
import { color } from '../../tema';
import { FotoSinCorte } from '../../componentes/FotoSinCorte';
import { Text } from '../../componentes/Texto';
import { especie, fuenteFoto, MESES, mesMin, proporcionFoto, textoDe } from '../../datos';
import { descripcionCorta } from '../../datos/pistas';
import { t as tr } from '../../i18n';

const CATEGORIA: Record<string, string> = {
  CR: 'En peligro crítico', EN: 'En peligro', VU: 'Vulnerable', NT: 'Casi amenazada', LC: 'Preocupación menor', DD: 'Datos insuficientes',
};
const corto = (s: string, n = 260) => (s.length > n ? `${s.slice(0, s.lastIndexOf(' ', n))}…` : s);

export default function Historia() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const e = especie(id);
  useEffect(() => { if (e) marcarHistoria(`ave:${e.id}`); }, [e]);
  if (!e) return null;
  const t = textoDe(e.id);
  const foto = fuenteFoto(e);
  const b = t?.bloques ?? {};
  const meses = e.meses_presente?.length && e.meses_presente.length < 12
    ? `Se ve de ${mesMin(Math.min(...e.meses_presente) - 1)} a ${mesMin(Math.max(...e.meses_presente) - 1)}.`
    : 'Se puede ver todo el año.';
  const cat = e.conservacion.chile?.categoria ?? e.conservacion.uicn?.categoria;
  const laminas: { titulo: string; texto?: string; canto?: boolean }[] = [
    // Primero nuestra frase corta (porte, colores, dónde anda); el párrafo de Wikipedia solo si no la hay (regla de Lucas: nada de concepto + párrafo).
    { titulo: 'Cómo es', texto: descripcionCorta(e.id) ?? corto(b.reconocer?.[0]?.texto ?? t?.resumen ?? '') },
    b.habitat?.[0] ? { titulo: 'Dónde vive', texto: corto(b.habitat[0].texto) } : null,
    b.sabias?.[0] ? { titulo: '¿Sabías?', texto: corto(b.sabias[0].texto) } : null,
    e.sonido ? { titulo: 'Cómo suena', texto: 'Escúchala para reconocerla. En terreno, no le pongas el canto: avista a distancia.', canto: true } : null,
    { titulo: 'Cuándo verla', texto: meses },
    { titulo: 'Cómo está', texto: cat ? `${CATEGORIA[cat] ?? cat}${e.conservacion.chile?.categoria ? ' en Chile' : ' en el mundo'}.${e.endemica ? ' Solo existe en Chile.' : ''}` : undefined },
  ].filter((x) => x && x.texto) as { titulo: string; texto?: string; canto?: boolean }[];
  const l = laminas[Math.min(i, laminas.length - 1)];
  const avanzar = () => (i < laminas.length - 1 ? setI(i + 1) : router.back());

  return (
    <View style={{ flex: 1, backgroundColor: '#000' }}>
      {foto && <FotoSinCorte source={foto} proporcion={proporcionFoto(e.id)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.35)' }} />
      <View style={{ flexDirection: 'row', flex: 1 }}>
        <Pressable style={{ flex: 1 }} onPress={() => setI(Math.max(0, i - 1))} accessibilityRole="button" accessibilityLabel={tr('Lámina anterior')} />
        <Pressable style={{ flex: 2 }} onPress={avanzar} accessibilityRole="button" accessibilityLabel={tr('Lámina siguiente')} />
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', top: insets.top + 8, left: 12, right: 12, gap: 10 }}>
        <View style={{ flexDirection: 'row', gap: 4 }}>
          {laminas.map((_, k) => <View key={k} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: k <= i ? '#FFFFFF' : 'rgba(255,255,255,0.4)' }} />)}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, color: '#FFFFFF', fontWeight: '800', fontSize: 17 }}>{e.nombre_comun}</Text>
          <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={tr('Cerrar historia')} hitSlop={10}
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="close" size={28} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>
      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: 20, paddingBottom: insets.bottom + 24, gap: 10,
        backgroundColor: 'rgba(0,0,0,0.55)' }}>
        {/* Al pasar de lámina, el lector de pantalla lee la nueva. */}
        <View accessible accessibilityLiveRegion="polite" style={{ gap: 10 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 30, fontWeight: '800' }} accessibilityRole="header">{l.titulo}</Text>
          <Text style={{ color: '#FFFFFF', fontSize: 18, lineHeight: 25 }}>{l.texto}</Text>
        </View>
        {l.canto && e.sonido && <View style={{ flexDirection: 'row' }}><Canto sonido={e.sonido} nombre={e.nombre_comun} /></View>}
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <Pressable onPress={() => router.replace(`/ave/${e.id}`)} accessibilityRole="button"
            style={{ minHeight: 48, paddingHorizontal: 16, borderRadius: 999, backgroundColor: '#FFFFFF', justifyContent: 'center' }}>
            <Text style={{ color: '#111', fontWeight: '800' }}>Ver ficha</Text>
          </Pressable>
          <Pressable onPress={() => router.replace(`/anotar?especie=${e.id}`)} accessibilityRole="button" accessibilityLabel={tr(`Marcar avistamiento de ${e.nombre_comun}`)}
            style={{ minHeight: 48, paddingHorizontal: 16, borderRadius: 999, backgroundColor: color.acento, justifyContent: 'center' }}>
            <Text style={{ color: color.acentoTexto, fontWeight: '800' }}>+ Marcar</Text>
          </Pressable>
          <Text style={{ flex: 1, color: 'rgba(255,255,255,0.75)', fontSize: 13 }} numberOfLines={2}>
            {e.foto ? `Foto: ${e.foto.autor}, ${e.foto.licencia}. ` : ''}{t ? `Texto: Wikipedia (adaptado), ${t.licencia}.` : ''}
          </Text>
        </View>
      </View>
    </View>
  );
}

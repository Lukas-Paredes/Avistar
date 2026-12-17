// Buscador de lugares (son más de 100: no caben como botones).
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Text } from './Texto';
import { buscarLugares } from '../datos';
import { color, letra } from '../tema';
import { s } from './ui';
import { t as tr } from '../i18n';

export function SelectorLugar({ alElegir, conOtroSector }: { alElegir: (id: string | null) => void; conOtroSector?: boolean }) {
  const [q, setQ] = useState('');
  const lista = buscarLugares(q).slice(0, 8);
  return (
    <View style={{ gap: 4 }}>
      <TextInput value={q} onChangeText={setQ} placeholder={tr('Busca un parque o reserva')} placeholderTextColor={color.textoSuave} accessibilityLabel={tr('Buscar lugar por nombre')}
        style={{ fontSize: letra.normal, borderWidth: 1, borderColor: color.borde, borderRadius: 10, padding: 12, backgroundColor: color.fondo, color: color.texto }} />
      {lista.map((l) => (
        <Pressable key={l.properties.id} style={s.fila} onPress={() => alElegir(l.properties.id)} accessibilityRole="button"
          accessibilityLabel={tr(`${l.properties.nombre}, ${l.properties.region}`)}>
          <View style={{ flex: 1, paddingHorizontal: 6 }}>
            <Text style={s.texto}>{l.properties.nombre}</Text>
            <Text style={s.textoSuave} numberOfLines={1}>{l.properties.region}</Text>
          </View>
        </Pressable>
      ))}
      {lista.length === 0 && <Text style={s.textoSuave}>No encontramos ese lugar.</Text>}
      {conOtroSector && (
        <Pressable style={s.fila} onPress={() => alElegir(null)} accessibilityRole="button">
          <Text style={[s.texto, { paddingHorizontal: 6 }]}>Otro sector (fuera de un parque)</Text>
        </Pressable>
      )}
    </View>
  );
}

// Configuración: Tu plumaje, modo oscuro automático, tamaño y tipo de letra, créditos y privacidad.
// Todo se guarda solo en el teléfono.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useAjustes, type TamanoLetra } from '../almacen/Ajustes';
import { Pluma } from '../componentes/Marca';
import { Text } from '../componentes/Texto';
import { color, TEMAS } from '../tema';
import { activarAvisos, desactivarAvisos } from '../almacen/Avisos';
import { useEstado } from '../almacen/Estado';
import { usePrefs } from '../almacen/Preferencias';

function Opciones<T extends string>({ valor, opciones, alElegir }: { valor: T; opciones: { v: T; t: string }[]; alElegir: (v: T) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {opciones.map((o) => (
        <Pressable key={o.v} onPress={() => alElegir(o.v)} accessibilityRole="radio" accessibilityState={{ selected: valor === o.v }}
          style={{ minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, borderRadius: 99,
            backgroundColor: valor === o.v ? color.activo : color.tarjeta, borderWidth: valor === o.v ? 0 : 1, borderColor: color.riel }}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: valor === o.v ? color.activoTexto : color.texto }}>{o.t}</Text>
        </Pressable>
      ))}
    </View>
  );
}

function Bloque({ titulo, detalle, children }: { titulo: string; detalle?: string; children?: React.ReactNode }) {
  return (
    <View style={{ backgroundColor: color.tarjeta, borderRadius: 20, padding: 14, gap: 10, borderWidth: 1, borderColor: color.borde }}>
      <View>
        <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }}>{titulo}</Text>
        {detalle && <Text style={{ fontSize: 13, color: color.textoSuave }}>{detalle}</Text>}
      </View>
      {children}
    </View>
  );
}

function Fila({ icono, texto, onPress }: { icono: keyof typeof Ionicons.glyphMap; texto: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, backgroundColor: color.tarjeta, borderRadius: 18, paddingHorizontal: 14, borderWidth: 1, borderColor: color.borde }}>
      <Ionicons name={icono} size={22} color={color.bosque} />
      <Text style={{ flex: 1, fontSize: 16, fontWeight: '600', color: color.texto }}>{texto}</Text>
      <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
    </Pressable>
  );
}

export default function Configuracion() {
  const { ajustes, cambiar } = useAjustes();
  const prefs = usePrefs();
  const { vistas } = useEstado();
  const paleta = TEMAS[ajustes.paleta];
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Pressable onPress={() => router.push('/colores')} accessibilityRole="button" accessibilityLabel={`Tu plumaje: ${paleta.nombre}. Cambiar`}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: color.tarjeta, borderRadius: 20, padding: 14, borderWidth: 1, borderColor: color.borde }}>
        <Pluma alto={42} colores={paleta.plumaje} raquis={color.tarjeta} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }}>Tu plumaje</Text>
          <Text style={{ fontSize: 13, color: color.textoSuave }}>{paleta.nombre}</Text>
        </View>
        <Text style={{ fontSize: 14, fontWeight: '700', color: color.bosque }}>Cambiar</Text>
      </Pressable>

      <Bloque titulo="Modo oscuro automático" detalle="Usa Noche de cóndor cuando tu teléfono está en modo oscuro.">
        <Opciones<'si' | 'no'> valor={ajustes.oscuroAuto ? 'si' : 'no'} alElegir={(v) => cambiar({ oscuroAuto: v === 'si' })}
          opciones={[{ v: 'si', t: 'Sí' }, { v: 'no', t: 'No' }]} />
      </Bloque>

      <Bloque titulo="Tamaño de letra">
        <Opciones<TamanoLetra> valor={ajustes.letra} alElegir={(v) => cambiar({ letra: v })}
          opciones={[{ v: 'normal', t: 'Normal' }, { v: 'grande', t: 'Grande' }, { v: 'muy_grande', t: 'Muy grande' }]} />
      </Bloque>

      <Bloque titulo="Letra más fácil de leer" detalle="Cambia el texto a Atkinson Hyperlegible, pensada para leer mejor.">
        <Opciones<'no' | 'si'> valor={ajustes.legible ? 'si' : 'no'} alElegir={(v) => cambiar({ legible: v === 'si' })}
          opciones={[{ v: 'no', t: 'No' }, { v: 'si', t: 'Sí' }]} />
      </Bloque>

      <Bloque titulo="Avisos" detalle="Máximo 2 por semana: el lunes, aves de temporada; el jueves, un plan para el fin de semana. Salen de tu mismo teléfono.">
        <Opciones<'si' | 'no'> valor={prefs.avisos ? 'si' : 'no'} alElegir={(v) => { if (v === 'si') activarAvisos(vistas); else desactivarAvisos(); }}
          opciones={[{ v: 'si', t: 'Sí' }, { v: 'no', t: 'No' }]} />
      </Bloque>

      <Fila icono="information-circle-outline" texto="Créditos y licencias" onPress={() => router.push('/creditos')} />
      <View style={{ flexDirection: 'row', gap: 10, padding: 6 }}>
        <Ionicons name="lock-closed-outline" size={18} color={color.textoSuave} />
        <Text style={{ flex: 1, fontSize: 13, color: color.textoSuave }}>Privacidad: tus avistamientos y tu configuración quedan solo en tu teléfono.</Text>
      </View>
    </ScrollView>
  );
}

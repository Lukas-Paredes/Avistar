// Configuración: una lista compacta, como la de ajustes del teléfono.
// Cada ajuste en una fila: título a la izquierda (con una línea gris chica si hace falta) e interruptor a la derecha.
// Todo se guarda solo en el teléfono.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { useAjustes, type TamanoLetra } from '../almacen/Ajustes';
import { activarAvisos, desactivarAvisos, programarAvisos } from '../almacen/Avisos';
import { useEstado } from '../almacen/Estado';
import { cambiarPrefs, usePrefs } from '../almacen/Preferencias';
import { Pluma } from '../componentes/Marca';
import { Text } from '../componentes/Texto';
import { color, TEMAS } from '../tema';

/** Grupo de filas en una sola tarjeta, con líneas finas entre filas. */
function Grupo({ titulo, children }: { titulo?: string; children: ReactNode }) {
  const filas = (Array.isArray(children) ? children : [children]).filter(Boolean);
  return (
    <View style={{ gap: 6 }}>
      {titulo && <Text style={{ fontSize: 13, fontWeight: '700', color: color.textoSuave, marginLeft: 6 }}>{titulo.toUpperCase()}</Text>}
      <View style={{ backgroundColor: color.tarjeta, borderRadius: 16, borderWidth: 1, borderColor: color.borde, overflow: 'hidden' }}>
        {filas.map((f, i) => (
          <View key={i} style={{ borderTopWidth: i ? 1 : 0, borderColor: color.borde }}>{f}</View>
        ))}
      </View>
    </View>
  );
}

function Fila({ titulo, detalle, derecha, onPress, etiqueta }: { titulo: string; detalle?: string; derecha?: ReactNode; onPress?: () => void; etiqueta?: string }) {
  const cuerpo = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 8 }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 16, fontWeight: '600', color: color.texto }}>{titulo}</Text>
        {detalle && <Text style={{ fontSize: 13, color: color.textoSuave }} numberOfLines={1}>{detalle}</Text>}
      </View>
      {derecha}
    </View>
  );
  return onPress ? <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={etiqueta ?? titulo}>{cuerpo}</Pressable> : cuerpo;
}

function Interruptor({ valor, alCambiar, etiqueta }: { valor: boolean; alCambiar: (v: boolean) => void; etiqueta: string }) {
  return (
    <Switch value={valor} onValueChange={alCambiar} accessibilityLabel={etiqueta}
      trackColor={{ false: color.borde, true: color.bosque }} thumbColor="#FFFFFF" ios_backgroundColor={color.borde} />
  );
}

/** Tamaño de letra: tres "A" de distinto tamaño, en un selector chico. */
function SelectorLetra({ valor, alElegir }: { valor: TamanoLetra; alElegir: (v: TamanoLetra) => void }) {
  const op: { v: TamanoLetra; t: string; tam: number }[] = [
    { v: 'normal', t: 'Normal', tam: 14 }, { v: 'grande', t: 'Grande', tam: 18 }, { v: 'muy_grande', t: 'Muy grande', tam: 22 },
  ];
  return (
    <View style={{ flexDirection: 'row', borderRadius: 12, borderWidth: 1, borderColor: color.borde, overflow: 'hidden' }} accessibilityRole="radiogroup">
      {op.map((o) => (
        <Pressable key={o.v} onPress={() => alElegir(o.v)} accessibilityRole="radio" accessibilityState={{ selected: valor === o.v }} accessibilityLabel={o.t}
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: valor === o.v ? color.activo : 'transparent' }}>
          <Text style={{ fontSize: o.tam, fontWeight: '800', color: valor === o.v ? color.activoTexto : color.texto }}>A</Text>
        </Pressable>
      ))}
    </View>
  );
}

export default function Configuracion() {
  const { ajustes, cambiar } = useAjustes();
  const prefs = usePrefs();
  const { vistas } = useEstado();
  const paleta = TEMAS[ajustes.paleta];
  const flecha = <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 18, paddingBottom: 32 }}>
      <Grupo titulo="Apariencia">
        <Pressable onPress={() => router.push('/colores')} accessibilityRole="button" accessibilityLabel={`Tu plumaje: ${paleta.nombre}. Cambiar`}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 14 }}>
          <Pluma alto={34} colores={paleta.plumaje} raquis={color.tarjeta} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '600', color: color.texto }}>Tu plumaje</Text>
            <Text style={{ fontSize: 13, color: color.textoSuave }}>{paleta.nombre}</Text>
          </View>
          {flecha}
        </Pressable>
        <Fila titulo="Modo oscuro automático" detalle="Noche de cóndor si tu teléfono está oscuro"
          derecha={<Interruptor valor={ajustes.oscuroAuto} alCambiar={(v) => cambiar({ oscuroAuto: v })} etiqueta="Modo oscuro automático" />} />
      </Grupo>

      <Grupo titulo="Lectura">
        <Fila titulo="Tamaño de letra" derecha={<SelectorLetra valor={ajustes.letra} alElegir={(v) => cambiar({ letra: v })} />} />
        <Fila titulo="Letra fácil de leer" detalle="Atkinson Hyperlegible"
          derecha={<Interruptor valor={ajustes.legible} alCambiar={(v) => cambiar({ legible: v })} etiqueta="Letra fácil de leer" />} />
      </Grupo>

      <Grupo titulo="Avisos">
        <Fila titulo="Aves de temporada" detalle="Solo cuando llega o se va un ave que te falta. Unas pocas veces al año."
          derecha={<Interruptor valor={prefs.avisos} alCambiar={(v) => { if (v) activarAvisos(vistas); else desactivarAvisos(); }} etiqueta="Avisos de aves de temporada" />} />
        {prefs.avisos && (
          <Fila titulo="Plan de fin de semana" detalle="Los jueves: un lugar cercano y cuántas aves te faltan ahí"
            derecha={<Interruptor valor={!!prefs.planFinde} alCambiar={(v) => { cambiarPrefs({ planFinde: v }); programarAvisos(vistas); }} etiqueta="Plan de fin de semana los jueves" />} />
        )}
      </Grupo>

      <Grupo>
        <Fila titulo="Créditos y licencias" onPress={() => router.push('/creditos')} derecha={flecha} />
      </Grupo>

      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 6 }}>
        <Ionicons name="lock-closed-outline" size={16} color={color.textoSuave} />
        <Text style={{ flex: 1, fontSize: 13, color: color.textoSuave }}>Tus avistamientos y tu configuración quedan solo en tu teléfono.</Text>
      </View>
    </ScrollView>
  );
}

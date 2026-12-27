// "Elige tu plumaje": una paleta por ave de Chile, todas disponibles desde el inicio.
import { Ionicons } from '@expo/vector-icons';
import { Imagen as Image } from '../componentes/Imagen';
import { Pressable, ScrollView, View } from 'react-native';
import { useSinRearmar, useAjustes } from '../almacen/Ajustes';
import { useEstado } from '../almacen/Estado';
import { Text } from '../componentes/Texto';
import { especie, fuenteFoto } from '../datos';
import { color, ORDEN_TEMAS, TEMAS, type IdTema } from '../tema';
import { t as tr } from '../i18n';
import { claveFoto } from '../componentes/claveFoto';

export default function Colores() {
  useSinRearmar();
  const { ajustes, cambiar, noche } = useAjustes();
  const { vistas } = useEstado();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
      <Text style={{ fontSize: 28, fontWeight: '800', color: color.texto }} accessibilityRole="header">Elige tu plumaje</Text>
      <Text style={{ fontSize: 15, color: color.textoSuave, marginTop: -6 }}>Cada paleta sale de un ave de Chile.</Text>
      {noche && ajustes.paleta !== 'noche' && (
        <Text style={{ fontSize: 14, color: color.textoSuave }}>Tu teléfono está en modo oscuro, por eso ves Noche de cóndor. Lo puedes cambiar en Configuración.</Text>
      )}
      {ORDEN_TEMAS.map((id) => {
        const t = TEMAS[id];
        const e = especie(t.ave);
        const foto = e ? fuenteFoto(e) : undefined;
        const bloqueada = !!t.activaCon && !vistas.has(t.activaCon);
        const enUso = ajustes.paleta === id;
        return (
          <View key={id} style={{ backgroundColor: color.tarjeta, borderRadius: 20, padding: 12, gap: 10,
            borderWidth: enUso ? 2 : 1, borderColor: enUso ? color.bosque : color.borde }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 56, height: 56, borderRadius: 99, overflow: 'hidden', backgroundColor: color.borde }}>
                {foto && <Image source={foto} recyclingKey={claveFoto(foto)} style={{ width: 56, height: 56 }} contentFit="cover" />}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }}>{t.nombre}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave }}>{t.lugar}</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', borderRadius: 8, overflow: 'hidden', backgroundColor: id === 'noche' ? '#111214' : undefined, padding: id === 'noche' ? 4 : 0, gap: id === 'noche' ? 2 : 0 }}>
              {t.plumaje.map((c, i) => <View key={i} style={{ flex: 1, height: 22, backgroundColor: c, borderRadius: id === 'noche' ? 3 : 0 }} />)}
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', minHeight: 48 }}>
              {enUso ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="checkmark-circle" size={18} color={color.ok} />
                  <Text style={{ fontSize: 14, fontWeight: '700', color: color.ok }}>En uso</Text>
                </View>
              ) : bloqueada ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="lock-closed-outline" size={16} color={color.textoSuave} />
                  <Text style={{ fontSize: 13, color: color.textoSuave }}>Se activa con tu primer {e?.nombre_comun.toLowerCase() ?? 'avistamiento'}</Text>
                </View>
              ) : (
                <Pressable onPress={() => cambiar({ paleta: id as IdTema })} accessibilityRole="button" accessibilityLabel={tr(`Usar los colores ${t.nombre}`)}
                  style={{ backgroundColor: color.activo, minHeight: 48, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 99 }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: color.activoTexto }}>Usar</Text>
                </Pressable>
              )}
            </View>
          </View>
        );
      })}
      <Text style={{ fontSize: 12, color: color.textoSuave }}>Fotos de las aves: créditos en la ficha de cada una.</Text>
    </ScrollView>
  );
}

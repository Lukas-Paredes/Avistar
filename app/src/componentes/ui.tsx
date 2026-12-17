import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { Text } from './Texto';
import { DATOS_DE_EJEMPLO } from '../datos';
import type { Nivel } from '../datos/tipos';
import { TEXTO_NIVEL } from '../datos';
import { color, letra, nivelColor, temaActual } from '../tema';
import { t as tr } from '../i18n';

export function AvisoEjemplo() {
  if (!DATOS_DE_EJEMPLO) return null;
  return (
    <View style={s.aviso} accessibilityRole="text">
      <Text style={s.avisoTexto}>Maqueta: aves y lugares de EJEMPLO, no son reales.</Text>
    </View>
  );
}

export function Boton({ texto, onPress, secundario, desactivado, etiqueta, estilo }: {
  texto: string; onPress?: () => void; secundario?: boolean; desactivado?: boolean; etiqueta?: string; estilo?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={desactivado}
      accessibilityRole="button"
      accessibilityLabel={tr(etiqueta ?? texto)}
      accessibilityState={{ disabled: !!desactivado }}
      style={({ pressed }) => [
        s.boton,
        secundario && s.botonSec,
        desactivado && s.botonDes,
        pressed && { opacity: 0.8 },
        estilo,
      ]}
    >
      <Text style={[s.botonTexto, secundario && { color: color.bosque }, desactivado && { color: color.textoSuave }]}>{texto}</Text>
    </Pressable>
  );
}

export function Etiqueta({ nivel }: { nivel: Nivel }) {
  return (
    <View style={[s.etiqueta, { backgroundColor: nivelColor[nivel] }]}>
      <Text style={s.etiquetaTexto}>{TEXTO_NIVEL[nivel]}</Text>
    </View>
  );
}

export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <View style={s.seccion}>
      <Text style={s.seccionTitulo} accessibilityRole="header">{titulo}</Text>
      {children}
    </View>
  );
}

// Se arma en cada uso para tomar los colores del tema en uso.
const estilos = () => StyleSheet.create({
  pantalla: { flex: 1, backgroundColor: color.fondo },
  contenido: { padding: 16, gap: 12 },
  titulo: { fontSize: letra.titulo, fontWeight: '700', color: color.texto },
  texto: { fontSize: letra.normal, color: color.texto, lineHeight: 26 },
  textoSuave: { fontSize: letra.chica, color: color.textoSuave, lineHeight: 22 },
  aviso: { backgroundColor: color.aviso, padding: 10, borderBottomWidth: 1, borderColor: color.borde },
  avisoTexto: { fontSize: letra.chica, color: color.texto, textAlign: 'center', fontWeight: '600' },
  boton: { backgroundColor: color.activo, paddingVertical: 14, paddingHorizontal: 18, borderRadius: 12, alignItems: 'center', minHeight: 52, justifyContent: 'center' },
  botonSec: { backgroundColor: color.tarjeta, borderWidth: 2, borderColor: color.bosque },
  botonDes: { backgroundColor: color.borde, borderColor: color.borde },
  botonTexto: { color: color.activoTexto, fontSize: letra.normal, fontWeight: '700' },
  etiqueta: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  etiquetaTexto: { color: '#fff', fontSize: 14, fontWeight: '700' },
  seccion: { backgroundColor: color.tarjeta, borderRadius: 14, padding: 14, gap: 8, borderWidth: 1, borderColor: color.borde },
  seccionTitulo: { fontSize: letra.grande, fontWeight: '700', color: color.bosque },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.borde, minHeight: 56 },
});
// Se rehacen solo cuando cambia el plumaje (antes se rehacían en cada uso y eso hacía lenta la app).
let cache: { tema: string; e: ReturnType<typeof estilos> } | null = null;
const actuales = () => {
  if (!cache || cache.tema !== temaActual.nombre) cache = { tema: temaActual.nombre, e: estilos() };
  return cache.e;
};
export const s = new Proxy({} as ReturnType<typeof estilos>, { get: (_, k) => actuales()[k as keyof ReturnType<typeof estilos>] });

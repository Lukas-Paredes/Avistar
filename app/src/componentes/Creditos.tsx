// Créditos plegados: un ícono pequeño "ⓘ Créditos" que se abre al tocarlo.
// Mostrar autor y licencia es obligatorio, pero no tiene que tapar la foto ni el texto.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Texto';
import { color } from '../tema';
import { t as tr } from '../i18n';

export function Creditos({ children, claro }: { children: ReactNode; claro?: boolean }) {
  const [abierto, setAbierto] = useState(false);
  const c = claro ? 'rgba(255,255,255,0.85)' : color.textoSuave;
  return (
    <View style={{ gap: 4 }}>
      <Pressable onPress={() => setAbierto(!abierto)} accessibilityRole="button" accessibilityState={{ expanded: abierto }}
        accessibilityLabel={tr(abierto ? 'Ocultar créditos' : 'Ver créditos')}
        style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, alignSelf: 'flex-start' }}>
        <Ionicons name="information-circle-outline" size={16} color={c} />
        <Text style={{ fontSize: 13, color: c }}>Créditos</Text>
      </Pressable>
      {abierto && <View style={{ gap: 2 }}>{children}</View>}
    </View>
  );
}

export function LineaCredito({ texto }: { texto: string }) {
  return <Text style={{ fontSize: 13, color: color.textoSuave, lineHeight: 18 }}>{texto}</Text>;
}

/** Al pie de la ficha: avisar que un canto, foto o dato está mal, sin tener que explicar de qué ficha se trata. */
export function EnlaceReportar({ ave, lugar }: { ave?: string; lugar?: string }) {
  return (
    <Pressable onPress={() => router.push(ave ? `/reportar?ave=${ave}` : `/reportar?lugar=${lugar}`)} accessibilityRole="button"
      style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 48, alignSelf: 'flex-start' }}>
      <Ionicons name="flag-outline" size={16} color={color.textoSuave} />
      <Text style={{ fontSize: 13, color: color.textoSuave, textDecorationLine: 'underline' }}>¿Algo está mal? Avísanos</Text>
    </Pressable>
  );
}

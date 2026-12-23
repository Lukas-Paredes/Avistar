// Reportar un problema: eliges qué pasó, lo cuentas y la app arma el mensaje.
// La app no envía nada sola: lo mandas tú (por correo si hay uno, si no por Instagram) y antes ves todo lo que va.
// Nunca se agrega tu ubicación ni tus avistamientos.
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Clipboard from 'expo-clipboard';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, TextInput, useWindowDimensions, View } from 'react-native';
import { Boton, s } from '../componentes/ui';
import { Text } from '../componentes/Texto';
import { especie, lugar } from '../datos';
import { CORREO, enlaceCorreo, INSTAGRAM, URL_CHAT_INSTAGRAM } from '../datos/contacto';
import { idioma, t as tr } from '../i18n';
import { color, letra } from '../tema';

type Icono = React.ComponentProps<typeof Ionicons>['name'];
const TIPOS: { id: string; icono: Icono; titulo: string }[] = [
  { id: 'falla', icono: 'bug', titulo: 'Algo no funciona' },
  { id: 'canto', icono: 'musical-notes', titulo: 'Un canto está mal' },
  { id: 'ave', icono: 'image', titulo: 'Foto o dato de un ave' },
  { id: 'lugar', icono: 'map', titulo: 'Un parque o lugar' },
  { id: 'derechos', icono: 'ribbon', titulo: 'Autor o crédito' },
  { id: 'idea', icono: 'bulb', titulo: 'Tengo una idea' },
];

/** Versión de la app y del teléfono: sirve para repetir la falla. No identifica a la persona. */
function datosTecnicos() {
  const c = Platform.constants as { Model?: string; Release?: string };
  const telefono = Platform.OS === 'android' ? `${c.Model ?? 'Android'}, Android ${c.Release ?? Platform.Version}` : Platform.OS;
  return `Avistar ${Constants.expoConfig?.version ?? ''} · ${telefono} · ${idioma()}`;
}

export default function Reportar() {
  const p = useLocalSearchParams<{ ave?: string; lugar?: string }>();
  const { width } = useWindowDimensions();
  const lado = (Math.min(width, 480) - 32 - 2 * 10) / 3;
  const sobre = p.ave ? especie(p.ave)?.nombre_comun : p.lugar ? lugar(p.lugar)?.properties.nombre : undefined;
  const [tipo, setTipo] = useState<string | null>(p.lugar ? 'lugar' : null);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const titulo = TIPOS.find((x) => x.id === tipo)?.titulo;
  const listo = !!titulo && texto.trim().length > 0;

  const mensaje = [
    `${tr('Reporte de Avistar')}: ${tr(titulo ?? '')}`,
    sobre ? `${tr('Sobre')}: ${sobre}` : null,
    '',
    texto.trim(),
    '',
    datosTecnicos(),
  ].filter((l) => l !== null).join('\n');

  const enviar = async () => {
    try {
      if (CORREO) {
        await Linking.openURL(enlaceCorreo(`${tr('Reporte de Avistar')}: ${tr(titulo ?? '')}`, mensaje));
        return;
      }
      await Clipboard.setStringAsync(mensaje);
      setAviso('Mensaje copiado. Pégalo en el chat y mándalo.');
      await Linking.openURL(URL_CHAT_INSTAGRAM);
    } catch {
      setAviso(CORREO ? `No se pudo abrir el correo. Escríbenos a ${CORREO}` : `No se pudo abrir Instagram. Escríbenos a ${INSTAGRAM}`);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={90}>
      <ScrollView style={s.pantalla} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32, width: '100%', maxWidth: 480, alignSelf: 'center' }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: letra.grande, fontWeight: '800', color: color.texto }} accessibilityRole="header">¿Qué pasó?</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }} accessibilityRole="radiogroup">
          {TIPOS.map((x) => {
            const on = tipo === x.id;
            return (
              <Pressable key={x.id} onPress={() => setTipo(x.id)} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={tr(x.titulo)}
                style={({ pressed }) => ({ width: lado, minHeight: 88, borderRadius: 18, padding: 10, justifyContent: 'space-between', gap: 8,
                  backgroundColor: on ? color.osc : color.tarjeta, borderWidth: 1, borderColor: on ? color.osc : color.borde, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
                <Ionicons name={x.icono} size={24} color={on ? color.acento : color.bosque} />
                <Text style={{ fontSize: 14, lineHeight: 17, fontWeight: '800', color: on ? '#FFFFFF' : color.texto }}>{x.titulo}</Text>
              </Pressable>
            );
          })}
        </View>

        {sobre && <Text style={s.textoSuave}>{`${tr('Sobre')}: ${sobre}`}</Text>}
        <TextInput value={texto} onChangeText={setTexto} multiline maxLength={800} textAlignVertical="top"
          accessibilityLabel={tr('Cuéntanos qué pasó')} placeholder={tr('Cuéntanos qué pasó')} placeholderTextColor={color.textoSuave}
          style={{ minHeight: 120, borderRadius: 14, borderWidth: 1.5, borderColor: color.riel, backgroundColor: color.tarjeta, color: color.texto, padding: 12, fontSize: letra.normal }} />

        <Boton texto={CORREO ? 'Enviar por correo' : 'Copiar y abrir Instagram'} desactivado={!listo} onPress={enviar} />
        {aviso && <Text style={s.texto} accessibilityLiveRegion="polite">{aviso}</Text>}
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
          <Ionicons name="lock-closed" size={14} color={color.textoSuave} style={{ marginTop: 3 }} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontSize: 13, color: color.textoSuave }}>Lo mandas tú. No agregamos tu ubicación ni tus avistamientos. Al final del mensaje va solo esto:</Text>
            <Text style={{ fontSize: 13, color: color.textoSuave }}>{datosTecnicos()}</Text>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

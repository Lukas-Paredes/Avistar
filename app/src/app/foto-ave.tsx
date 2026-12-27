// "¿Qué ave es? Por foto" (beta). Complemento de "La escuché": la foto sugiere 3 aves y el canto de cada una
// ayuda a confirmar. Nunca da una respuesta "segura": la persona compara y elige.
// La foto se mira en el teléfono (sin internet, sin servidor) y no se guarda, salvo que la persona la ponga en su lámina.
import { Ionicons } from '@expo/vector-icons';
import { Asset } from 'expo-asset';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { ponerMiFotoDesdeUri } from '../almacen/MisFotos';
import { Canto } from '../componentes/Canto';
import { nombreSinTipo } from '../componentes/Cercania';
import { Chucao } from '../componentes/chucao/Chucao';
import { FotoAve } from '../componentes/FotoAve';
import { Text } from '../componentes/Texto';
import { especie, fuenteFoto, lugar, mesActual, mesMin, TEXTO_NIVEL } from '../datos';
import { cuantasConoce, PRECISION, sugerir, type Confianza, type Sugerencia } from '../datos/fotoId';
import { mirarFoto, MOTOR_DISPONIBLE, prepararMotor } from '../datos/motorFoto';
import type { Especie } from '../datos/tipos';
import { color, nivelColor } from '../tema';
import { t as tr } from '../i18n';

const FRASE: Record<Confianza, string> = {
  alta: 'Se parece mucho a la primera. Igual compara.',
  media: 'Puede ser alguna de estas. Compara la foto y escucha el canto.',
  baja: 'No estoy seguro. Puede que no sea ninguna de las aves que conozco.',
};

function Boton({ texto, icono, onPress, secundario }: { texto: string; icono?: keyof typeof Ionicons.glyphMap; onPress: () => void; secundario?: boolean }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={{ minHeight: 56, borderRadius: 999, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18,
        backgroundColor: secundario ? color.tarjeta : color.acento, borderWidth: 1.5, borderColor: secundario ? color.riel : color.osc }}>
      {icono && <Ionicons name={icono} size={20} color={secundario ? color.texto : color.acentoTexto} />}
      <Text style={{ fontSize: 17, fontWeight: '800', color: secundario ? color.texto : color.acentoTexto }}>{texto}</Text>
    </Pressable>
  );
}

function SelloBeta() {
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, borderWidth: 1.5, borderColor: color.tierra, transform: [{ rotate: '-2deg' }] }}>
      <Text style={{ fontSize: 12, fontWeight: '800', color: color.tierra, letterSpacing: 1 }}>PRUEBA</Text>
    </View>
  );
}

export default function FotoAveScreen() {
  const params = useLocalSearchParams<{ lugar?: string; prueba?: string }>();
  const { vistas } = useEstado();
  const mes = mesActual();
  const lugarId = params.lugar ?? null;
  const l = lugarId ? lugar(lugarId) : undefined;
  const [uri, setUri] = useState<string | null>(null);
  const [res, setRes] = useState<{ lista: Sugerencia[]; confianza: Confianza } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [detalle, setDetalle] = useState<string | null>(null);  // el error técnico, chiquito, para mandarlo en una captura
  const [elegida, setElegida] = useState<Especie | null>(null);

  useEffect(() => { prepararMotor(); }, []);

  // Autoprueba escondida (avistar://foto-ave?prueba=1): mira la foto de la paloma que trae la app, de punta a punta,
  // igual que una foto de la cámara. Sirve para comprobar la APK en un Android simulado.
  useEffect(() => {
    if (params.prueba !== '1') return;
    const e = especie('columba-livia');
    const f = e ? fuenteFoto(e) : undefined;
    if (typeof f !== 'number') { setDetalle('AUTOPRUEBA: sin foto de muestra'); return; }
    (async () => {
      try {
        const a = Asset.fromModule(f);
        await a.downloadAsync();
        const u = a.localUri ?? a.uri;
        setUri(u);
        const r = sugerir(await mirarFoto(u), null, mes);
        setRes(r);
        setDetalle(`AUTOPRUEBA OK: ${r.lista.map((x) => x.especie.id).join(', ')}`);
      } catch (err) {
        setUri(null);
        setError('No pude mirar esta foto. Prueba con otra.');
        setDetalle(`AUTOPRUEBA ERROR: ${String((err as Error)?.message ?? err).slice(0, 160)}`);
      }
    })();
  }, [params.prueba]);

  const elegir = async (desde: 'camara' | 'galeria') => {
    setError(null); setDetalle(null);
    const permiso = desde === 'camara' ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permiso.granted) { setError('Sin permiso no puedo mirar la foto. Puedes darlo en los ajustes del teléfono.'); return; }
    // Recorte cuadrado: así la persona deja al ave grande, que es lo que más ayuda.
    const opciones: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8, exif: false };
    const r = desde === 'camara' ? await ImagePicker.launchCameraAsync(opciones) : await ImagePicker.launchImageLibraryAsync(opciones);
    if (r.canceled || !r.assets?.[0]) return;
    const u = r.assets[0].uri;
    setUri(u); setRes(null); setElegida(null);
    try {
      const prob = await mirarFoto(u);
      setRes(sugerir(prob, lugarId, mes));
    } catch (e) {
      setError('No pude mirar esta foto. Prueba con otra.');
      setDetalle(String((e as Error)?.message ?? e).slice(0, 160));
      setUri(null);
    }
  };

  const verFicha = (e: Especie) => router.replace(`/ave/${e.id}${lugarId ? `?lugar=${lugarId}` : ''}`);

  const cabecera = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={() => (res || uri ? (setUri(null), setRes(null), setElegida(null)) : router.back())} accessibilityRole="button" accessibilityLabel={tr('Volver')}
        style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.5, borderColor: color.borde, backgroundColor: color.tarjeta, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="chevron-back" size={22} color={color.texto} />
      </Pressable>
      {l && <Text style={{ flex: 1, fontSize: 14, fontWeight: '700', color: color.textoSuave }} numberOfLines={1}>{nombreSinTipo(l.properties.nombre)} · {mesMin(mes - 1)}</Text>}
    </View>
  );

  if (!MOTOR_DISPONIBLE) {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo, padding: 16, gap: 12 }}>
        <Stack.Screen options={{ title: tr('') }} />
        {cabecera}
        <Text style={{ fontSize: 16, color: color.texto }}>Reconocer por foto funciona solo en el teléfono.</Text>
      </View>
    );
  }

  // ---------- Acertó: ¿usar su foto en la lámina? ----------
  if (elegida && uri) {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
          {cabecera}
          <Image source={{ uri }} style={{ width: '100%', aspectRatio: 1, borderRadius: 20 }} contentFit="cover" accessibilityLabel={tr('Tu foto')} />
          <Text style={{ fontSize: 26, fontWeight: '800', color: color.texto }} accessibilityRole="header">{elegida.nombre_comun}</Text>
          <Text style={{ fontSize: 15, color: color.textoSuave }}>¿Pones tu foto en su lámina? Queda solo en tu teléfono.</Text>
          <Boton texto="Sí, usar mi foto" icono="image" onPress={() => { ponerMiFotoDesdeUri(elegida.id, uri); verFicha(elegida); }} />
          <Boton texto="No, solo ver su ficha" secundario onPress={() => verFicha(elegida)} />
        </ScrollView>
      </View>
    );
  }

  // ---------- Mirando ----------
  if (uri && !res) {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo, padding: 16, gap: 16, alignItems: 'center', justifyContent: 'center' }}>
        <Stack.Screen options={{ title: tr('') }} />
        <Image source={{ uri }} style={{ width: 200, height: 200, borderRadius: 20 }} contentFit="cover" />
        <Chucao tamano={90} pose="alerta" animacion="buscar" borde={color.fondo} />
        <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto }}>Mirando tu foto…</Text>
      </View>
    );
  }

  // ---------- Resultado: 3 sugerencias ----------
  if (uri && res) {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <Stack.Screen options={{ title: tr('') }} />
        <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
          {cabecera}
          <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Image source={{ uri }} style={{ width: 84, height: 84, borderRadius: 16 }} contentFit="cover" accessibilityLabel={tr('Tu foto')} />
            <View style={{ flex: 1, gap: 6 }}>
              <SelloBeta />
              <Text style={{ fontSize: 22, fontWeight: '800', lineHeight: 26, color: color.texto }} accessibilityRole="header">Te sugerimos 3</Text>
            </View>
          </View>
          <Text style={{ fontSize: 15, color: res.confianza === 'baja' ? color.tierra : color.textoSuave, fontWeight: res.confianza === 'baja' ? '700' : '400' }}>{FRASE[res.confianza]}</Text>
          {detalle && <Text style={{ fontSize: 11, color: color.textoSuave }}>{detalle}</Text>}
          {res.lista.map((s) => (
            <View key={s.especie.id} style={{ flexDirection: 'row', gap: 12, padding: 10, borderRadius: 20, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center' }}>
              <View style={{ width: 96 }}>
                <FotoAve especie={s.especie} vista={vistas.has(s.especie.id)} alto={96} redondeo={14} atenuar={false} />
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto }} numberOfLines={1}>{s.especie.nombre_comun}</Text>
                {l && <Text style={{ fontSize: 13, fontWeight: '700', color: s.nivel ? nivelColor[s.nivel] : color.textoSuave }}>
                  {s.nivel ? `${TEXTO_NIVEL[s.nivel]} aquí en ${mesMin(mes - 1)}` : 'Sin registros en este lugar'}
                </Text>}
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  {s.especie.sonido ? <View style={{ width: 118 }}><Canto sonido={s.especie.sonido} nombre={s.especie.nombre_comun} sobreFoto /></View>
                    : <Text style={{ fontSize: 12, color: color.textoSuave, alignSelf: 'center' }}>Sin canto aún</Text>}
                  <Pressable onPress={() => setElegida(s.especie)} accessibilityRole="button" accessibilityLabel={tr(`Sí, es ${s.especie.nombre_comun}`)}
                    style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1.5, borderColor: color.riel, justifyContent: 'center' }}>
                    <Text style={{ fontWeight: '800', color: color.texto }}>Es esta</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))}
          <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Ionicons name="volume-low-outline" size={18} color={color.textoSuave} />
            <Text style={{ flex: 1, fontSize: 13, color: color.textoSuave }}>Cantos bajito, para comparar. Nunca para llamar al ave.</Text>
          </View>
          <Text style={{ fontSize: 14, fontWeight: '800', color: color.texto, marginTop: 6 }}>¿Ninguna?</Text>
          <Boton texto="Probar con otra foto" icono="camera" secundario onPress={() => { setUri(null); setRes(null); }} />
          <Boton texto="Responder preguntas" icono="eye" secundario onPress={() => router.replace(`/identificar${lugarId ? `?lugar=${lugarId}` : ''}`)} />
        </ScrollView>
      </View>
    );
  }

  // ---------- Inicio ----------
  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <Stack.Screen options={{ title: tr('') }} />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 32 }}>
        {cabecera}
        <SelloBeta />
        <Text style={{ fontSize: 26, fontWeight: '800', lineHeight: 30, color: color.texto }} accessibilityRole="header">¿Qué ave es? Por foto</Text>
        <Text style={{ fontSize: 15, color: color.textoSuave }}>
          Te sugerimos 3 y tú eliges. Conoce {cuantasConoce()} aves comunes del sur.
        </Text>
        <View style={{ gap: 10, marginTop: 4 }}>
          <Boton texto="Sacar una foto" icono="camera" onPress={() => elegir('camara')} />
          <Boton texto="Elegir de mis fotos" icono="images" secundario onPress={() => elegir('galeria')} />
        </View>
        {error && <Text style={{ fontSize: 14, fontWeight: '700', color: color.tierra }}>{error}</Text>}
        {detalle && <Text style={{ fontSize: 11, color: color.textoSuave }}>{detalle}</Text>}
        <View style={{ gap: 8, marginTop: 6 }}>
          {[
            ['scan-outline', 'Recorta para que el ave se vea grande.'],
            ['lock-closed-outline', 'Tu foto no sale del teléfono.'],
            ['ear-outline', 'Escucha el canto de cada una para confirmar.'],
          ].map(([icono, texto]) => (
            <View key={texto} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
              <Ionicons name={icono as keyof typeof Ionicons.glyphMap} size={20} color={color.bosque} />
              <Text style={{ flex: 1, fontSize: 14, color: color.texto }}>{texto}</Text>
            </View>
          ))}
        </View>
        <Text style={{ fontSize: 12, color: color.textoSuave, marginTop: 8 }}>
          En fotos que nunca vio, la correcta quedó entre las 3 sugerencias {Math.round(PRECISION.top3 * 100)} de cada 100 veces.
        </Text>
      </ScrollView>
    </View>
  );
}

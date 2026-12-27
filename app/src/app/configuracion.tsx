// Configuración como el menú de opciones de un juego: todo en una pantalla, sin listas largas.
// Arriba los plumajes en cuadrados; abajo una cuadrícula de baldosas que se prenden y apagan al tocarlas.
// Todo se guarda solo en el teléfono.
import { reiniciarPistas } from '../almacen/Pistas';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Imagen as Image } from '../componentes/Imagen';
import { router } from 'expo-router';
import { Linking, Platform, Pressable, ScrollView, Share, useWindowDimensions, View } from 'react-native';
import { useSinRearmar, useAjustes, type TamanoLetra } from '../almacen/Ajustes';
import { activarAvisos, desactivarAvisos, programarAvisos } from '../almacen/Avisos';
import { useEstado } from '../almacen/Estado';
import { cambiarPrefs, usePrefs } from '../almacen/Preferencias';
import { sonar, sonidosEncendidos } from '../almacen/Sonidos';
import { Text } from '../componentes/Texto';
import { especie, fuenteFoto, lugar } from '../datos';
import { URL_PRIVACIDAD } from '../datos/contacto';
import { color, ORDEN_TEMAS, TEMAS } from '../tema';
import { t as tr } from '../i18n';
import { claveFoto } from '../componentes/claveFoto';

type Icono = React.ComponentProps<typeof Ionicons>['name'];
const toque = () => { if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {}); };

const LETRAS: { v: TamanoLetra; t: string; tam: number }[] = [
  { v: 'normal', t: 'Normal', tam: 26 }, { v: 'grande', t: 'Grande', tam: 34 }, { v: 'muy_grande', t: 'Muy grande', tam: 42 },
];

/** Baldosa cuadrada. `encendida` = interruptor prendido (fondo oscuro); sin valor = botón que abre algo. */
function Baldosa({ lado, icono, titulo, estado, encendida, centro, onPress, etiqueta }: {
  lado: number; icono?: Icono; titulo: string; estado?: string; encendida?: boolean; centro?: React.ReactNode; onPress: () => void; etiqueta: string;
}) {
  const on = encendida === true;
  return (
    <Pressable onPress={() => { toque(); onPress(); }} accessibilityLabel={tr(etiqueta)}
      accessibilityRole={encendida === undefined ? 'button' : 'switch'} accessibilityState={encendida === undefined ? undefined : { checked: on }}
      style={({ pressed }) => ({ width: lado, height: lado, borderRadius: 18, padding: 10, justifyContent: 'space-between',
        backgroundColor: on ? color.osc : color.tarjeta, borderWidth: on ? 0 : 1, borderColor: color.borde, transform: [{ scale: pressed ? 0.96 : 1 }] })}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {centro ?? <Ionicons name={icono ?? 'ellipse'} size={26} color={on ? color.acento : color.bosque} />}
        {estado && (
          <View style={{ borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: on ? color.acento : color.borde }}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: on ? color.acentoTexto : color.textoSuave }}>{estado}</Text>
          </View>
        )}
      </View>
      <Text style={{ fontSize: 14, lineHeight: 17, fontWeight: '800', color: on ? '#FFFFFF' : color.texto }} numberOfLines={3} adjustsFontSizeToFit minimumFontScale={0.8}>{titulo}</Text>
    </Pressable>
  );
}

// Nombres de idioma en su propio idioma (no se traducen), así cualquiera encuentra el suyo.
const IDIOMAS = { auto: 'Auto', es: 'Español', en: 'English' } as const;

export default function Configuracion() {
  useSinRearmar();
  const { ajustes, cambiar } = useAjustes();
  const prefs = usePrefs();
  const { vistas, avistamientos } = useEstado();
  const { width } = useWindowDimensions();
  const ancho = Math.min(width, 480) - 32;
  const ladoPlumaje = (ancho - 3 * 10) / 4;
  const lado = (ancho - 2 * 10) / 3;
  const letra = LETRAS.find((l) => l.v === ajustes.letra) ?? LETRAS[0];
  const siguienteLetra = LETRAS[(LETRAS.indexOf(letra) + 1) % LETRAS.length];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 28, alignItems: 'center' }}>
      <View style={{ width: ancho, gap: 12 }}>
        <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 1, color: color.textoSuave }}>TU PLUMAJE</Text>
        <View style={{ flexDirection: 'row', gap: 10 }} accessibilityRole="radiogroup">
          {ORDEN_TEMAS.map((id) => {
            const t = TEMAS[id];
            const e = especie(t.ave);
            const foto = e ? fuenteFoto(e) : undefined;
            const bloqueada = !!t.activaCon && !vistas.has(t.activaCon);
            const enUso = ajustes.paleta === id;
            return (
              <Pressable key={id} disabled={bloqueada} onPress={() => { toque(); cambiar({ paleta: id }); }}
                accessibilityRole="radio" accessibilityState={{ checked: enUso, selected: enUso, disabled: bloqueada }} accessibilityLabel={tr(`Plumaje ${t.nombre}`)}
                style={{ width: ladoPlumaje, gap: 5, opacity: bloqueada ? 0.45 : 1 }}>
                <View style={{ width: ladoPlumaje, height: ladoPlumaje, borderRadius: 18, overflow: 'hidden', backgroundColor: color.borde,
                  borderWidth: 3, borderColor: enUso ? color.acento : 'transparent' }}>
                  {foto && <Image source={foto} recyclingKey={claveFoto(foto)} style={{ flex: 1 }} contentFit="cover" />}
                  <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 10, flexDirection: 'row' }}>
                    {t.plumaje.map((c, i) => <View key={i} style={{ flex: 1, backgroundColor: c }} />)}
                  </View>
                  {enUso && (
                    <View style={{ position: 'absolute', top: 5, right: 5, width: 22, height: 22, borderRadius: 11, backgroundColor: color.acento, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name="checkmark" size={15} color={color.acentoTexto} />
                    </View>
                  )}
                </View>
                <Text style={{ fontSize: 12, lineHeight: 14, textAlign: 'center', fontWeight: enUso ? '800' : '600', color: enUso ? color.texto : color.textoSuave }} numberOfLines={2}>{t.nombre}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={{ fontSize: 13, fontWeight: '800', letterSpacing: 1, color: color.textoSuave, marginTop: 6 }}>OPCIONES</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          <Baldosa lado={lado} icono="moon" titulo="Modo oscuro automático" estado={ajustes.oscuroAuto ? 'Sí' : 'No'} encendida={ajustes.oscuroAuto}
            etiqueta="Modo oscuro automático: Noche de cóndor si tu teléfono está oscuro" onPress={() => cambiar({ oscuroAuto: !ajustes.oscuroAuto })} />
          <Baldosa lado={lado} titulo={`Letra ${letra.t.toLowerCase()}`} etiqueta={`Tamaño de letra: ${letra.t}. Tocar para ${siguienteLetra.t}`}
            centro={<Text style={{ fontSize: letra.tam, lineHeight: letra.tam + 2, fontWeight: '800', color: color.bosque }}>Aa</Text>}
            estado={`${LETRAS.indexOf(letra) + 1}/3`} onPress={() => cambiar({ letra: siguienteLetra.v })} />
          <Baldosa lado={lado} icono="language" titulo="Idioma" estado={IDIOMAS[ajustes.idioma]}
            etiqueta={`Idioma: ${IDIOMAS[ajustes.idioma]}. Tocar para cambiar`}
            onPress={() => cambiar({ idioma: ajustes.idioma === 'auto' ? 'es' : ajustes.idioma === 'es' ? 'en' : 'auto' })} />
          <Baldosa lado={lado} icono="glasses" titulo="Letra fácil de leer" estado={ajustes.legible ? 'Sí' : 'No'} encendida={ajustes.legible}
            etiqueta="Letra fácil de leer (Atkinson Hyperlegible)" onPress={() => cambiar({ legible: !ajustes.legible })} />
          <Baldosa lado={lado} icono={ajustes.sonidos ? 'volume-high' : 'volume-mute'} titulo="Sonidos de pajarito" estado={ajustes.sonidos ? 'Sí' : 'No'} encendida={ajustes.sonidos}
            etiqueta="Sonidos de pajarito: silbidos cortos al pegar un ave, en los juegos y al cobrar misiones. Los cantos de las aves suenan igual"
            onPress={() => { const v = !ajustes.sonidos; cambiar({ sonidos: v }); if (v) { sonidosEncendidos(true); sonar('acierto'); } }} />
          <Baldosa lado={lado} icono="notifications" titulo="Aves de temporada" estado={prefs.avisos ? 'Sí' : 'No'} encendida={prefs.avisos}
            etiqueta="Aviso de aves de temporada: solo cuando llega o se va un ave que te falta, unas pocas veces al año" onPress={() => { if (prefs.avisos) desactivarAvisos(); else activarAvisos(vistas); }} />
          <Baldosa lado={lado} icono="calendar" titulo="Plan de fin de semana" estado={prefs.avisos && prefs.planFinde ? 'Sí' : 'No'} encendida={!!(prefs.avisos && prefs.planFinde)}
            etiqueta="Aviso del jueves con un lugar cercano y cuántas aves te faltan ahí; necesita avisos encendidos"
            onPress={() => { if (!prefs.avisos) { activarAvisos(vistas).then(() => { cambiarPrefs({ planFinde: true }); programarAvisos(vistas); }); } else { cambiarPrefs({ planFinde: !prefs.planFinde }); programarAvisos(vistas); } }} />
          <Baldosa lado={lado} icono="play-circle" titulo="Ver la bienvenida" etiqueta="Ver la bienvenida y las pistas del chucao otra vez"
            onPress={() => { reiniciarPistas(); cambiarPrefs({ bienvenida: false }); router.replace('/'); }} />
          <Baldosa lado={lado} icono="download" titulo="Mis avistamientos en texto" estado={avistamientos.length ? String(avistamientos.length) : undefined}
            etiqueta="Llevarme mis avistamientos: una lista de texto para guardar o compartir. Son tuyos (Ley 21.719)"
            onPress={() => {
              const lineas = [...avistamientos].sort((a, b) => a.fecha.localeCompare(b.fecha)).map((a) => {
                const e = especie(a.especie);
                const l = a.lugar ? lugar(a.lugar)?.properties.nombre : a.lugarTexto;
                return `${a.fecha.slice(0, 10)}\t${e?.nombre_comun ?? a.especie}\t${e?.nombre_cientifico ?? ''}\t${l ?? ''}\t${a.como === 'oi' ? 'escuchada' : 'vista'}`;
              });
              Share.share({ title: tr('Mis avistamientos (Avistar)'), message: ['Fecha\tAve\tNombre científico\tLugar\tCómo', ...lineas].join('\n') }).catch(() => {});
            }} />
          <Baldosa lado={lado} icono="ribbon" titulo="Créditos y licencias" etiqueta="Créditos y licencias" onPress={() => router.push('/creditos')} />
          <Baldosa lado={lado} icono="shield-checkmark" titulo="Política de privacidad" etiqueta="Política de privacidad. Se abre el navegador"
            onPress={() => { Linking.openURL(URL_PRIVACIDAD).catch(() => {}); }} />
          <Baldosa lado={lado} icono="chatbox-ellipses" titulo="Reportar un problema" etiqueta="Reportar un problema" onPress={() => router.push('/reportar')} />
        </View>

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 4 }}>
          <Ionicons name="lock-closed" size={14} color={color.textoSuave} />
          <Text style={{ flex: 1, fontSize: 13, color: color.textoSuave }}>Todo queda solo en tu teléfono. Avisos solo por temporada, sin rachas.</Text>
        </View>
      </View>
    </ScrollView>
  );
}

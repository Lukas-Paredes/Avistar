// Barra de abajo para pantallas "para mirar" fuera de las pestañas (ficha del ave, parque):
// la misma píldora Explorar / Mi álbum / Pajarera y el botón amarillo de marcar (decisión del equipo, 16 dic).
// En tareas (marcar, ¿Qué ave es?, cámara) no va barra: arriba queda una ✕ (BotonCerrar).
import { Ionicons } from '@expo/vector-icons';
import { router, usePathname, type Href } from 'expo-router';
import { Platform, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { color } from '../tema';
import { Text } from './Texto';
import { t as tr } from '../i18n';

const sombra = Platform.select({
  android: { elevation: 8 },
  default: { shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 14, shadowOffset: { width: 0, height: 4 } },
});

const PESTANAS: { ruta: Href; titulo: string; corto: string; icono: keyof typeof Ionicons.glyphMap }[] = [
  { ruta: '/', titulo: 'Explorar', corto: 'Explorar', icono: 'compass-outline' },
  { ruta: '/album', titulo: 'Mi álbum', corto: 'Álbum', icono: 'book-outline' },
  { ruta: '/pajarera', titulo: 'Pajarera', corto: 'Pajarera', icono: 'people-outline' },
];

/** Vuelve a las pestañas (cierra lo que esté encima) y abre la elegida. */
export function irAPestana(ruta: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.navigate(ruta);
}

export function BarraAbajo({ marcar, etiquetaMarcar = 'Marcar', nota, actual }: { marcar: () => void; etiquetaMarcar?: string; nota?: string; actual?: string }) {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 0) + 12, backgroundColor: color.fondo, gap: 6 }}>
      {nota && <Text style={{ fontSize: 12, color: color.textoSuave, textAlign: 'center' }}>{nota}</Text>}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View accessibilityRole="tablist" style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: color.tarjeta, borderRadius: 999, padding: 6, gap: 2, ...sombra }}>
          {PESTANAS.map((p) => {
            const activa = p.ruta === actual;
            return (
              <Pressable key={p.titulo} onPress={() => irAPestana(p.ruta)} accessibilityRole="tab" accessibilityState={{ selected: activa }} accessibilityLabel={tr(p.titulo)}
                style={{ minWidth: 48, minHeight: 48, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 8, backgroundColor: activa ? color.osc : 'transparent' }}>
                <Ionicons name={p.icono} size={20} color={activa ? '#FFFFFF' : color.textoSuave} />
                <Text style={{ color: activa ? '#FFFFFF' : color.textoSuave, fontWeight: activa ? '800' : '600', fontSize: 10, lineHeight: 12 }} numberOfLines={1}>{p.corto}</Text>
              </Pressable>
            );
          })}
        </View>
        <Pressable onPress={marcar} accessibilityRole="button" accessibilityLabel={tr(etiquetaMarcar)}
          style={({ pressed }) => ({ flex: 1, height: 60, paddingHorizontal: 14, borderRadius: 30, backgroundColor: color.acento, borderWidth: 1.5, borderColor: color.osc,
            flexDirection: 'row', gap: 4, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.85 : 1, ...sombra })}>
          <Ionicons name="add" size={26} color={color.acentoTexto} />
          <Text style={{ fontSize: 16, fontWeight: '800', color: color.acentoTexto, flexShrink: 1 }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>{etiquetaMarcar}</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Flecha ← grande para volver (pantallas para mirar). Si no hay a dónde volver, lleva a Explorar: nunca quedas atrapado. */
export function BotonVolver() {
  return (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : irAPestana('/'))} accessibilityRole="button" accessibilityLabel={tr('Volver')} hitSlop={8}
      style={{ minWidth: 48, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 2, marginLeft: Platform.OS === 'web' ? 8 : -4 }}>
      <Ionicons name="arrow-back" size={30} color={color.texto} />
    </Pressable>
  );
}

/** ✕ para salir de una tarea (marcar, ¿Qué ave es?, cámara) y volver a donde estabas. */
export function BotonCerrar() {
  return (
    <Pressable onPress={() => (router.canGoBack() ? router.back() : router.navigate('/'))} accessibilityRole="button" accessibilityLabel={tr('Cerrar y volver')} hitSlop={8}
      style={{ minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', marginLeft: Platform.OS === 'web' ? 8 : -4 }}>
      <Ionicons name="close" size={30} color={color.texto} />
    </Pressable>
  );
}

// Pantallas donde la barra NO va: tareas y pantallas a pantalla completa (marcar, ¿Qué ave es?, bienvenida, historia,
// mundo del álbum, logro, modo terreno, compartir) y las dos que ya traen su propia barra con "Marcar aquí" (ave, lugar).
const SIN_BARRA = [/^\/anotar/, /^\/identificar/, /^\/bienvenida/, /^\/historia\//, /^\/aves\//, /^\/logro\//, /^\/terreno\//, /^\/compartir\//, /^\/ave\//, /^\/lugar\//];

/** Barra siempre abajo, en todas las pantallas (Lucas, 18 dic: "como Instagram, para saltar de una sección a otra").
 *  Resalta la sección en la que estás. */
export function BarraGlobal() {
  const ruta = usePathname();
  if (SIN_BARRA.some((r) => r.test(ruta))) return null;
  const actual = ruta === '/' || ruta === '/index' ? '/' : ruta.startsWith('/album') ? '/album' : ruta.startsWith('/pajarera') ? '/pajarera' : undefined;
  return <BarraAbajo marcar={() => router.push('/anotar')} actual={actual} />;
}

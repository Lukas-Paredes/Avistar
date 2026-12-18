import { AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_400Regular_Italic, AtkinsonHyperlegible_700Bold } from '@expo-google-fonts/atkinson-hyperlegible';
import { BotonCerrar, BotonVolver } from '../componentes/BarraAbajo';
import { Dosis_700Bold, Dosis_800ExtraBold } from '@expo-google-fonts/dosis';
import {
  Figtree_400Regular, Figtree_400Regular_Italic, Figtree_500Medium,
} from '@expo-google-fonts/figtree';
import { useFonts } from 'expo-font';
import { router } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

// La pantalla de carga del sistema (chucao sobre la noche) se queda hasta que las pantallas de la app estén armadas:
// así la espera se ve como carga normal y no como una noche con el telón cerrado (Lucas, 18 dic).
SplashScreen.preventAutoHideAsync().catch(() => {});
import { StatusBar } from 'expo-status-bar';
import { ProveedorAjustes, useAjustes } from '../almacen/Ajustes';
import { ProveedorEstado } from '../almacen/Estado';
import { ProveedorUbicacion } from '../almacen/Ubicacion';
import { IntroMaqueta as Intro } from '../componentes/chucao/IntroMaqueta';
import { color, fuente } from '../tema';
import { t } from '../i18n';

/** Al tocar un aviso, abre la pantalla que nombra (un ave o un lugar). */
function AbrirAviso() {
  const r = Notifications.useLastNotificationResponse();
  useEffect(() => {
    const url = r?.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) router.push(url as never);
  }, [r]);
  return null;
}

function Navegacion({ clave, alMontar }: { clave: string; alMontar?: () => void }) {
  const { noche } = useAjustes();
  // Avisa una vez que las pantallas ya están armadas (la entrada espera esto para partir).
  useEffect(() => { alMontar?.(); // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      {Platform.OS !== 'web' && <AbrirAviso />}
      <StatusBar style={noche ? 'light' : 'dark'} />
      <Stack
        key={clave}
        screenOptions={{
          headerStyle: { backgroundColor: color.fondo },
          headerTintColor: color.bosque,
          headerTitleStyle: { fontFamily: fuente.titulo },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: color.fondo },
          // Flecha ← grande para volver (decisión del equipo: se ve fácil desde cualquier ficha).
          headerLeft: () => <BotonVolver />,
          headerBackVisible: false,
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="ave/[id]" options={{ title: '' }} />
        <Stack.Screen name="anotar" options={{ headerShown: false, presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="compartir/[id]" options={{ title: t('Compartir') }} />
        <Stack.Screen name="lugar/[id]" options={{ title: '' }} />
        <Stack.Screen name="region/[id]" options={{ title: '' }} />
        <Stack.Screen name="coleccion/[id]" options={{ title: '' }} />
        <Stack.Screen name="buscar-parque" options={{ title: t('Buscar un lugar') }} />
        <Stack.Screen name="creditos" options={{ title: t('Créditos y privacidad') }} />
        <Stack.Screen name="configuracion" options={{ title: t('Configuración') }} />
        <Stack.Screen name="colores" options={{ title: '' }} />
        <Stack.Screen name="mapa" options={{ title: t('Mapa (beta)') }} />
        <Stack.Screen name="buscar" options={{ title: t('Buscar') }} />
        <Stack.Screen name="cerca" options={{ title: t('Cerca de ti') }} />
        <Stack.Screen name="logros" options={{ title: t('Tu plumaje') }} />
        <Stack.Screen name="logro/[id]" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="aves/[id]" options={{ headerShown: false }} />
        <Stack.Screen name="oido" options={{ title: t('Minijuego del día') }} />
        <Stack.Screen name="identificar" options={{ title: '', headerLeft: () => <BotonCerrar /> }} />
        <Stack.Screen name="duda-guardada" options={{ title: '' }} />
        <Stack.Screen name="terreno/[id]" options={{ title: t('Modo terreno') }} />
        <Stack.Screen name="bienvenida" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="historia/[id]" options={{ headerShown: false, presentation: 'fullScreenModal', animation: 'fade' }} />
      </Stack>
    </>
  );
}

export default function Raiz() {
  const [cargadas] = useFonts({
    Dosis_700Bold, Dosis_800ExtraBold,
    Figtree_400Regular, Figtree_400Regular_Italic, Figtree_500Medium,
    AtkinsonHyperlegible_400Regular, AtkinsonHyperlegible_400Regular_Italic, AtkinsonHyperlegible_700Bold,
  });
  // Entrada animada (teatro de títeres con el chucao) al abrir la app. En web no va, salvo para revisarla
  // cuadro por cuadro con ?intro en la dirección (así la probamos sin teléfono).
  const [intro, setIntro] = useState(Platform.OS !== 'web' || (typeof location !== 'undefined' && location.search.includes('intro')));
  // Las pantallas de verdad (Explorar y el resto) se arman desde el principio, junto con la entrada, pero la entrada
  // no parte hasta que estén armadas; mientras tanto sigue la pantalla de carga del sistema. Armarlas a mitad de la
  // animación o al final la dejaba pegada uno o dos segundos (Lucas lo vio en el teléfono, 17 dic). Por si el aviso
  // nunca llega, la entrada parte igual a los 6 s.
  const [appLista, setAppLista] = useState(!intro);
  const [montada, setMontada] = useState(false);
  // Que las pantallas estén montadas no basta: después del montaje Explorar sigue trabajando un rato y traba el hilo de
  // JS, y el telón (que parte desde JS) se quedaba cerrado hasta 5 s (Lucas, 18 dic). Sonda: un temporizador corto que
  // se cumple a tiempo = JS libre; recién ahí se va la pantalla de carga y parte la entrada. Tope 6 s por si acaso.
  useEffect(() => {
    if (appLista) return;
    let vivo = true;
    const inicio = Date.now();
    const sonda = () => {
      const t = Date.now();
      setTimeout(() => {
        if (!vivo) return;
        const libre = Date.now() - t < 120;
        if ((montada && libre) || Date.now() - inicio > 6000) setAppLista(true);
        else sonda();
      }, 60);
    };
    sonda();
    return () => { vivo = false; };
  }, [appLista, montada]);
  useEffect(() => {
    if (cargadas && appLista) SplashScreen.hideAsync().catch(() => {});
  }, [cargadas, appLista]);
  if (!cargadas) return null;
  return (
    <>
    <ProveedorEstado>
      <ProveedorUbicacion>
        <ProveedorAjustes>{(clave) => <Navegacion clave={clave} alMontar={() => setMontada(true)} />}</ProveedorAjustes>
      </ProveedorUbicacion>
    </ProveedorEstado>
    {intro && <Intro esperar={!appLista} alTerminar={() => setIntro(false)} />}
    </>
  );
}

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
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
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

function Navegacion({ clave }: { clave: string }) {
  const { noche } = useAjustes();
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
        <Stack.Screen name="fotografo/[cuenta]" options={{ title: '' }} />
        <Stack.Screen name="anotar" options={{ headerShown: false, presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
        <Stack.Screen name="compartir/[id]" options={{ title: t('Compartir') }} />
        <Stack.Screen name="lugar/[id]" options={{ title: '' }} />
        <Stack.Screen name="region/[id]" options={{ title: '' }} />
        <Stack.Screen name="coleccion/[id]" options={{ title: '' }} />
        <Stack.Screen name="buscar-parque" options={{ title: t('Buscar un lugar') }} />
        <Stack.Screen name="creditos" options={{ title: t('Créditos y privacidad') }} />
        <Stack.Screen name="reportar" options={{ title: t('Reportar un problema') }} />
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
        <Stack.Screen name="foto-ave" options={{ title: '', headerLeft: () => <BotonCerrar /> }} />
        <Stack.Screen name="escuchar" options={{ title: '', headerLeft: () => <BotonCerrar /> }} />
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
  // La app de fondo (Explorar) se arma 1,2 s después de que parte la entrada: armarla al mismo tiempo trababa
  // el primer segundo de la animación en teléfonos (Lucas, 17 dic: "se queda pegado un seg").
  const [montarApp, setMontarApp] = useState(!intro);
  useEffect(() => {
    if (montarApp) return;
    const t = setTimeout(() => setMontarApp(true), 1200);
    return () => clearTimeout(t);
  }, [montarApp]);
  if (!cargadas) return null;
  return (
    <>
    {montarApp && <ProveedorEstado>
      <ProveedorUbicacion>
        <ProveedorAjustes>{(clave) => <Navegacion clave={clave} />}</ProveedorAjustes>
      </ProveedorUbicacion>
    </ProveedorEstado>}
    {intro && <Intro alTerminar={() => setIntro(false)} />}
    </>
  );
}

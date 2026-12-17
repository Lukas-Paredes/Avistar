// Campanita de avisos en Explorar (Lucas, 17 dic): aparte del botón de perfil.
// Solo cosas tuyas o de la temporada, máximo 3, sin números que presionen: un puntito rojo si hay algo.
// Al tocarla se despliega un papelito con los avisos ahí mismo; cada uno lleva a su parte.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useGuardadas } from '../almacen/Guardadas';
import { hoy, useJuegos } from '../almacen/Juegos';
import { cambiarPrefs, usePrefs } from '../almacen/Preferencias';
import { mesActual } from '../datos';
import { avesParaVerAhora } from '../datos/explorar';
import { juegoDelDia } from '../datos/juegos';
import { misionesActivas, type Contexto } from '../datos/misiones';
import { llegadas } from '../datos/temporada';
import { color } from '../tema';
import { Text } from './Texto';
import { t as tr } from '../i18n';

export type Aviso = { icono: keyof typeof Ionicons.glyphMap; texto: string; ir: string; /** Se repite todos los días: no enciende el puntito rojo (sin presión diaria). */ diario?: boolean };

export function useAvisos(): Aviso[] {
  const { vistas } = useEstado();
  const guardadas = useGuardadas();
  const prefs = usePrefs();
  const juegos = useJuegos();
  const mes = mesActual();
  const jugoHoy = !!juegos.dias[hoy()];
  const aveDelDia = useMemo(() => avesParaVerAhora(mes, 20).find((e) => e.sonido && !e.sensible)?.id, [mes]);
  const llego = useMemo(() => llegadas(mes).find((e) => e.foto && !e.sensible && e.zona_piloto), [mes]);
  const ctx: Contexto = { vistas: vistas.size, guardadas: guardadas.size, pasos: prefs.pasos, jugoHoy, estampillas: juegos.estampillas.length, aveDelDia };
  const porCobrar = misionesActivas(juegos.misiones).filter((m) => m.hecha(ctx) && !juegos.misiones.includes(m.id)).length;

  const avisos: Aviso[] = [];
  if (!jugoHoy) avisos.push({ icono: 'game-controller', texto: `Tu juego de hoy te espera: ${juegoDelDia().nombre}`, ir: '/juegos', diario: true });
  if (porCobrar > 0) avisos.push({ icono: 'gift', texto: porCobrar === 1 ? 'Tienes una misión lista para cobrar' : `Tienes ${porCobrar} misiones listas para cobrar`, ir: '/perfil' });
  if (llego) avisos.push({ icono: 'airplane', texto: `Llegó ${llego.nombre_comun}: ya se puede ver en el sur`, ir: `/ave/${llego.id}` });
  return avisos;
}

/** Cuántos avisos no has visto todavía (para el puntito rojo). */
export function useAvisosNuevos(avisos: Aviso[]) {
  const vistos = usePrefs().avisosVistos ?? [];
  return avisos.filter((a) => !a.diario && !vistos.includes(a.texto)).length;
}

/** Al abrir el papelito, lo que hay queda como visto. */
export const marcarAvisosVistos = (avisos: Aviso[]) => cambiarPrefs({ avisosVistos: avisos.map((a) => a.texto) });

/** El botón redondo con la campanita y el puntito rojo cuando hay algo nuevo. */
export function BotonCampanita({ abierta, alTocar, hay }: { abierta: boolean; alTocar: () => void; hay: number }) {
  return (
    <Pressable onPress={alTocar} accessibilityRole="button" accessibilityState={{ expanded: abierta }}
      accessibilityLabel={hay ? `Avisos: hay ${hay === 1 ? 'uno nuevo' : `${hay} nuevos`}` : 'Avisos: nada nuevo'}
      style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: color.osc, alignItems: 'center', justifyContent: 'center',
        backgroundColor: abierta ? color.osc : 'transparent' }}>
      <Ionicons name={hay ? 'notifications' : 'notifications-outline'} size={22} color={abierta ? '#FFFFFF' : color.texto} />
      {hay > 0 && <View style={{ position: 'absolute', top: 2, right: 2, width: 13, height: 13, borderRadius: 7, backgroundColor: '#D9483B', borderWidth: 2, borderColor: color.fondo }} />}
    </Pressable>
  );
}

/** Papelito con los avisos, bajo la cabecera. */
export function PanelAvisos({ avisos, alCerrar }: { avisos: Aviso[]; alCerrar: () => void }) {
  return (
    <View style={{ marginHorizontal: 16, marginTop: 10, padding: 10, gap: 6, borderRadius: 18, backgroundColor: color.tarjeta, borderWidth: 1.5, borderColor: color.osc }}>
      {avisos.length === 0 && (
        <Text style={{ fontSize: 15, color: color.textoSuave, padding: 6 }}>Nada nuevo por ahora. Te avisamos cuando llegue un ave o tengas algo por cobrar.</Text>
      )}
      {avisos.map((a) => (
        <Pressable key={a.texto} onPress={() => { alCerrar(); router.push(a.ir as never); }} accessibilityRole="button" accessibilityLabel={tr(a.texto)}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, paddingHorizontal: 10, borderRadius: 12, backgroundColor: color.fondo }}>
          <Ionicons name={a.icono} size={20} color={color.bosque} />
          <Text style={{ flex: 1, fontSize: 15, color: color.texto }}>{a.texto}</Text>
          <Ionicons name="chevron-forward" size={18} color={color.textoSuave} />
        </Pressable>
      ))}
    </View>
  );
}

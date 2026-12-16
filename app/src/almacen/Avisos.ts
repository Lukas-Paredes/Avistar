// Avisos desde el mismo teléfono (sin servidor), MÁXIMO 2 POR SEMANA (decisión de Lucas, 16 dic 2026):
//  - lunes 19:00: aves de temporada (las que llegan, las que se van o las que están y te faltan);
//  - jueves 19:00: plan de fin de semana (un lugar cercano, cuántas aves muy probables y cuántas te faltan).
// Cada vez que se abre la app se borran los avisos pendientes y se programan los 2 de la semana con datos frescos.
// Nada sale del teléfono. Solo si la persona dijo que sí.
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { lugar, lugaresVisibles, MESES } from '../datos';
import { avesDelLugar, esDestacado, regionDe } from '../datos/explorar';
import { deTemporadaEn, despedidas, llegadas } from '../datos/temporada';
import { nombreSinTipo } from '../componentes/Cercania';
import { cambiarPrefs, leerPrefs } from './Preferencias';

const WEB = Platform.OS === 'web';

if (!WEB) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

/** Pide permiso y, si dice que sí, deja programados los avisos. */
export async function activarAvisos(vistas?: Set<string>) {
  if (WEB) { cambiarPrefs({ avisos: true }); return true; }
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('avisos', { name: 'Aves de la semana', importance: Notifications.AndroidImportance.DEFAULT });
    }
    const p = await Notifications.requestPermissionsAsync();
    if (!p.granted) { cambiarPrefs({ avisos: false }); return false; }
    cambiarPrefs({ avisos: true });
    await programarAvisos(vistas ?? new Set());
    return true;
  } catch { return false; }
}

export async function desactivarAvisos() {
  cambiarPrefs({ avisos: false });
  if (!WEB) await Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

/** Próximo día de la semana (0 = domingo) a las 19:00, siempre en el futuro. */
function proximo(diaSemana: number) {
  const d = new Date(); d.setHours(19, 0, 0, 0);
  let suma = (diaSemana - d.getDay() + 7) % 7;
  if (suma === 0 && d.getTime() <= Date.now()) suma = 7;
  d.setDate(d.getDate() + suma);
  return d;
}

function textoTemporada(mes: number, vistas: Set<string>) {
  const llega = llegadas(mes).find((e) => !vistas.has(e.id));
  if (llega) return { title: `Llegó ${llega.nombre_comun.toLowerCase()} al sur`, body: 'Viene a pasar la temporada. Mira dónde es más fácil verla.', url: `/ave/${llega.id}` };
  const seVa = despedidas(mes).find((e) => !vistas.has(e.id));
  if (seVa) return { title: `${seVa.nombre_comun} se va pronto`, body: `Después de ${MESES[mes - 1].toLowerCase()} es difícil verla. Mira dónde está ahora.`, url: `/ave/${seVa.id}` };
  const falta = deTemporadaEn(mes).filter((e) => !vistas.has(e.id));
  if (falta.length) {
    const e = falta[new Date().getDate() % falta.length];
    return { title: `${e.nombre_comun} está en el sur`, body: `Es de temporada: no está todo el año. Mira dónde verla en ${MESES[mes - 1].toLowerCase()}.`, url: `/ave/${e.id}` };
  }
  return null;
}

function textoPlan(mes: number, vistas: Set<string>) {
  const p = leerPrefs();
  // El lugar cercano que se calculó la última vez que diste tu ubicación; si no, un destacado de tu región.
  let id = p.cercano?.id;
  if (!id && p.region) id = lugaresVisibles.find((l) => regionDe(l) === p.region && esDestacado(l))?.properties.id;
  const l = id ? lugar(id) : undefined;
  if (!l) return null;
  const aves = avesDelLugar(l.properties.id, mes).filter((a) => a.nivelMes === 'muy_probable');
  const faltan = aves.filter((a) => !vistas.has(a.especie.id)).length;
  const km = p.cercano?.id === l.properties.id ? ` a ${Math.round(p.cercano.km)} km` : '';
  return {
    title: `Este sábado: ${nombreSinTipo(l.properties.nombre)}${km}`,
    body: aves.length ? `${aves.length} aves muy probables${faltan ? ` y ${faltan} que te faltan` : ''}.` : 'Mira qué aves se han visto ahí este mes.',
    url: `/lugar/${l.properties.id}`,
  };
}

/** Borra lo pendiente y deja los 2 avisos de la semana (si la persona los quiere). */
export async function programarAvisos(vistas: Set<string>) {
  if (WEB || !leerPrefs().avisos) return;
  try {
    const p = await Notifications.getPermissionsAsync();
    if (!p.granted) return;
    await Notifications.cancelAllScheduledNotificationsAsync();
    const lunes = proximo(1); const jueves = proximo(4);
    const a = textoTemporada(lunes.getMonth() + 1, vistas);
    const b = textoPlan(jueves.getMonth() + 1, vistas);
    for (const [cuando, c] of [[lunes, a], [jueves, b]] as const) {
      if (!c) continue;
      await Notifications.scheduleNotificationAsync({
        content: { title: c.title, body: c.body, data: { url: c.url } },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: cuando, channelId: 'avisos' },
      });
    }
  } catch { /* sin avisos esta vez */ }
}


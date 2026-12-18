// Minijuegos. Uno por día (vence a medianoche, no se acumula) y los demás se pueden repetir cuando quieras.
// El del día da puntos y una estampilla de regalo para el álbum (no cuenta como avistada).
// Juegos: ¿Qué ave es? (foto → nombre), ¿Quién canta? (canto → foto), Sopa de aves (2 nombres escondidos),
// Memorice de láminas (foto con su nombre) y ¿Cuál es más grande? (aprender tamaños). Sin reloj ni rachas.
import { cmDe, descripcionCorta } from '../datos/pistas';
import { sonar } from '../almacen/Sonidos';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, View } from 'react-native';
import { pasito } from '../almacen/Preferencias';
import { hoy, nivelDe, terminarJuego, useJuegos } from '../almacen/Juegos';
import { Canto } from '../componentes/Canto';
import { Chucao } from '../componentes/chucao/Chucao';
import { FotoAve } from '../componentes/FotoAve';
import { Text } from '../componentes/Texto';
import { especie as buscarEspecie, especiesDelSur, mesActual } from '../datos';
import { avesParaVerAhora } from '../datos/explorar';
import type { Especie } from '../datos/tipos';
import { color } from '../tema';
import { Estampilla } from '../componentes/Estampilla';
import { JUEGOS, juegoDelDia, numeroDia, type IdJuego } from '../datos/juegos';
import { enIngles, t as tr } from '../i18n';

/** Números al azar pero iguales todo el día (mismo juego para todos ese día). */
function azar(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function mezclar<T>(arr: T[], r: () => number) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export default function Juegos() {
  const { j } = useLocalSearchParams<{ j?: IdJuego }>();
  const deHoy = juegoDelDia();
  const juego = JUEGOS.find((x) => x.id === j) ?? deHoy;
  const estado = useJuegos();
  const jugadoHoy = !!estado.dias[hoy()];
  const esDelDia = juego.id === deHoy.id && !jugadoHoy;
  const [vuelta, setVuelta] = useState(0); // para "jugar otra vez"
  const [fin, setFin] = useState<{ buenas: number; total: number; puntos: number; estampilla?: string } | null>(null);
  const semilla = numeroDia() * 31 + JUEGOS.indexOf(juego) * 7 + vuelta * 101;

  const terminar = (buenas: number, total: number, regalo?: string) => {
    pasito('minijuego');
    const antes = nivelDe(estado.puntos).n;
    const r = terminarJuego(juego.id, buenas, total, esDelDia, regalo);
    // Estampilla de regalo o subir de nivel: un trino corto, después del último acierto.
    setTimeout(() => sonar(nivelDe(estado.puntos + r.puntos).n > antes ? 'nivel' : r.estampilla ? 'cobrar' : 'toque'), 350);
    setFin({ buenas, total, ...r });
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
      <Stack.Screen options={{ title: tr(juego.nombre) }} />
      {/* Cinta: del día o para repetir */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6, backgroundColor: esDelDia ? color.acento : color.riel }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: esDelDia ? color.acentoTexto : color.texto }}>
            {esDelDia ? 'JUEGO DE HOY · +30 Y ESTAMPILLA' : 'PARA REPETIR · +5'}
          </Text>
        </View>
      </View>
      {fin ? (
        <Final fin={fin} juego={juego.id} otraVez={() => { setFin(null); setVuelta((v) => v + 1); }} />
      ) : juego.id === 'sopa' ? (
        <Sopa key={semilla} semilla={semilla} alTerminar={terminar} />
      ) : juego.id === 'memorice' ? (
        <Memorice key={semilla} semilla={semilla} alTerminar={terminar} />
      ) : juego.id === 'mas-grande' ? (
        <MasGrande key={semilla} semilla={semilla} alTerminar={terminar} />
      ) : (
        <Preguntas key={semilla} semilla={semilla} conCanto={juego.id === 'quien-canta'} alTerminar={terminar} />
      )}
    </ScrollView>
  );
}

/** 3 preguntas: foto → 4 nombres, o canto → 4 fotos. Nunca aves sensibles. */
function Preguntas({ semilla, conCanto, alTerminar }: { semilla: number; conCanto: boolean; alTerminar: (b: number, t: number, regalo?: string) => void }) {
  const rondas = useMemo(() => {
    const r = azar(semilla);
    const pozo = avesParaVerAhora(mesActual(), 80).filter((e) => e.foto && !e.sensible);
    const base = conCanto ? pozo.filter((e) => e.sonido) : pozo;
    if (base.length < 3 || pozo.length < 4) return [];
    return mezclar(base, r).slice(0, 3).map((e) => ({ e, op: mezclar([e, ...mezclar(pozo.filter((x) => x.id !== e.id), r).slice(0, 3)], r) }));
  }, [semilla, conCanto]);
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [buenas, setBuenas] = useState(0);
  if (rondas.length === 0) return <Text style={{ fontSize: 17, color: color.textoSuave }}>Este mes no hay suficientes aves para este juego. Prueba otro.</Text>;
  const ronda = rondas[i];

  const elegir = (id: string) => {
    if (elegida) return;
    setElegida(id);
    const ok = id === ronda.e.id;
    if (ok) setBuenas((b) => b + 1);
    sonar(ok ? 'acierto' : 'fallo');
    if (Platform.OS !== 'web') Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
  };
  const siguiente = () => {
    if (i + 1 >= rondas.length) return alTerminar(buenas, rondas.length, rondas[0].e.id);
    setElegida(null);
    setI(i + 1);
  };

  return (
    <View style={{ gap: 14 }}>
      {/* Puntitos de avance */}
      <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }} accessibilityLabel={tr(`Pregunta ${i + 1} de ${rondas.length}`)}>
        {rondas.map((_, k) => <View key={k} style={{ width: k === i ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: k <= i ? color.bosque : color.riel }} />)}
      </View>
      {conCanto ? (
        <View style={{ alignItems: 'center', gap: 10, paddingVertical: 10 }}>
          <Chucao tamano={88} pose="alerta" etiqueta="El chucao escucha" />
          <Canto key={ronda.e.id} sonido={ronda.e.sonido!} nombre="esta ave" />
        </View>
      ) : (
        <View style={{ borderRadius: 20, overflow: 'hidden' }} accessible accessibilityLabel={tr('Foto del ave misteriosa')}>
          <FotoAve especie={ronda.e} vista={false} alto={260} redondeo={20} atenuar={false} />
        </View>
      )}
      {/* Opciones: en "¿Qué ave es?" nombres en baldosas 2×2; en "¿Quién canta?" fotos 2×2 */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {ronda.op.map((o) => {
          const ok = o.id === ronda.e.id;
          const marcar = elegida && (ok || o.id === elegida);
          const borde = marcar ? (ok ? '#2E8B57' : '#C0392B') : color.borde;
          return (
            <Pressable key={o.id} onPress={() => elegir(o.id)} accessibilityRole="button" accessibilityLabel={conCanto ? `Foto de ${o.nombre_comun}` : o.nombre_comun}
              style={{ width: '48%', flexGrow: 1, minHeight: 64, borderRadius: 16, borderWidth: 3, borderColor: borde, backgroundColor: color.tarjeta, overflow: 'hidden', justifyContent: 'center' }}>
              {conCanto ? (
                <View>
                  <FotoAve especie={o} vista={false} alto={120} redondeo={0} atenuar={false} />
                  {elegida && <Text style={{ fontSize: 13, fontWeight: '700', color: color.texto, padding: 6 }} numberOfLines={1}>{o.nombre_comun}</Text>}
                </View>
              ) : (
                <Text style={{ fontSize: 17, fontWeight: '800', color: color.texto, textAlign: 'center', padding: 10 }}>{o.nombre_comun}</Text>
              )}
              {marcar && (
                <View style={{ position: 'absolute', top: 6, right: 6, width: 28, height: 28, borderRadius: 14, backgroundColor: ok ? '#2E8B57' : '#C0392B', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={ok ? 'checkmark' : 'close'} size={18} color="#FFFFFF" />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      {/* Grupo focal (Javiera): "acerté y ¿qué aprendí?". Después de responder, la frase corta del ave, como nota de libreta. */}
      {elegida && descripcionCorta(ronda.e.id) && (
        <View style={{ backgroundColor: color.tarjeta, borderLeftWidth: 4, borderLeftColor: color.acento, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10 }}>
          <Text style={{ fontSize: 15, lineHeight: 21, color: color.texto }}>
            <Text style={{ fontWeight: '800' }}>{ronda.e.nombre_comun}: </Text>{descripcionCorta(ronda.e.id)}
          </Text>
        </View>
      )}
      {elegida && (
        <Pressable onPress={siguiente} accessibilityRole="button" style={{ minHeight: 56, borderRadius: 16, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>{elegida === ronda.e.id ? '¡Bien! ' : `Era ${ronda.e.nombre_comun}. `}{i + 1 >= rondas.length ? 'Ver resultado' : 'Siguiente'}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Quita tildes (menos la ñ) y deja mayúsculas: "Tiuque" → "TIUQUE". */
const limpiar = (s: string) => s.toUpperCase().replace(/Ñ/g, '\u0001').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\u0001/g, 'Ñ');
const LADO = 6;
type Puesta = { e: Especie; palabra: string; celdas: number[] };

/** Sopa de letras de 6×6 con 2 nombres cortos de aves del sur (uno acostado, otro de pie). Pista: su foto y la primera letra.
 *  Más fácil desde el 17 dic (Lucas: "está difícil"): tablero más chico, solo de izquierda a derecha y de arriba abajo. */
function Sopa({ semilla, alTerminar }: { semilla: number; alTerminar: (b: number, t: number, regalo?: string) => void }) {
  const { letras, puestas } = useMemo(() => {
    const r = azar(semilla);
    // En inglés casi no hay nombres de una palabra: se esconde la última ("Thrush", "Condor") y al hallarla se ve el nombre entero.
    const palabraDe = (e: Especie) => (enIngles() ? e.nombre_comun.split(/[\s-]+/).pop() ?? '' : e.nombre_comun);
    const candidatas = mezclar(especiesDelSur().filter((e) => e.foto && !e.sensible && /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{4,6}$/.test(palabraDe(e))), r);
    const grilla: (string | null)[] = Array(LADO * LADO).fill(null);
    const puestas: Puesta[] = [];
    for (const e of candidatas) {
      if (puestas.length === 2) break;
      const palabra = limpiar(palabraDe(e));
      if (puestas.some((p) => p.palabra === palabra)) continue;
      const dePie = puestas.length === 1;
      for (let intento = 0; intento < 30; intento++) {
        const fila = Math.floor(r() * (dePie ? LADO - palabra.length + 1 : LADO));
        const col = Math.floor(r() * (dePie ? LADO : LADO - palabra.length + 1));
        const celdas = [...palabra].map((_, k) => (dePie ? (fila + k) * LADO + col : fila * LADO + col + k));
        if (celdas.every((c, k) => grilla[c] === null || grilla[c] === palabra[k])) {
          celdas.forEach((c, k) => { grilla[c] = palabra[k]; });
          puestas.push({ e, palabra, celdas });
          break;
        }
      }
    }
    const ABC = 'AEIOUAEIOULNRSTCHMPQUGBDYZ';
    return { letras: grilla.map((l) => l ?? ABC[Math.floor(r() * ABC.length)]), puestas };
  }, [semilla]);
  const [inicio, setInicio] = useState<number | null>(null);
  const [halladas, setHalladas] = useState<string[]>([]);
  const [arrastre, setArrastre] = useState<{ desde: number; hasta: number } | null>(null);
  const tablero = useRef({ x: 0, y: 0, lado: 0 });
  const [error, setError] = useState<number | null>(null);

  useEffect(() => {
    if (puestas.length > 0 && halladas.length === puestas.length) {
      const t = setTimeout(() => alTerminar(puestas.length, puestas.length, puestas[0].e.id), 700);
      return () => clearTimeout(t);
    }
  }, [halladas, puestas, alTerminar]);

  if (puestas.length < 2) return <Text style={{ fontSize: 17, color: color.textoSuave }}>Hoy no se pudo armar la sopa. Prueba otro juego.</Text>;

  const tocar = (c: number) => {
    if (inicio === null) return setInicio(c);
    const p = puestas.find((x) => !halladas.includes(x.palabra)
      && ((x.celdas[0] === inicio && x.celdas[x.celdas.length - 1] === c) || (x.celdas[0] === c && x.celdas[x.celdas.length - 1] === inicio)));
    if (p) {
      setHalladas((h) => [...h, p.palabra]);
      sonar('acierto');
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      setError(c);
      setTimeout(() => setError(null), 400);
    }
    setInicio(null);
  };
  const enHallada = new Set(puestas.filter((p) => halladas.includes(p.palabra)).flatMap((p) => p.celdas));

  // Arrastrar el dedo sobre la palabra, como subrayando con lápiz (Lucas, 17 dic). Tocar primera y última sigue sirviendo.
  const celdaEn = (x: number, y: number) => {
    const b = tablero.current;
    if (!b.lado) return null;
    const col = Math.floor(((x - b.x) / b.lado) * LADO);
    const fila = Math.floor(((y - b.y) / b.lado) * LADO);
    if (col < 0 || fila < 0 || col >= LADO || fila >= LADO) return null;
    return fila * LADO + col;
  };
  const linea = (a: number, b: number): number[] => {
    const [fa, ca, fb, cb] = [Math.floor(a / LADO), a % LADO, Math.floor(b / LADO), b % LADO];
    if (fa === fb) { const [d, h] = ca < cb ? [ca, cb] : [cb, ca]; return Array.from({ length: h - d + 1 }, (_, k) => fa * LADO + d + k); }
    if (ca === cb) { const [d, h] = fa < fb ? [fa, fb] : [fb, fa]; return Array.from({ length: h - d + 1 }, (_, k) => (d + k) * LADO + ca); }
    return [a];
  };
  const soltar = (a: number, b: number) => {
    if (a === b) return tocar(a);
    const p = puestas.find((x) => !halladas.includes(x.palabra)
      && ((x.celdas[0] === a && x.celdas[x.celdas.length - 1] === b) || (x.celdas[0] === b && x.celdas[x.celdas.length - 1] === a)));
    if (p) {
      setHalladas((h) => [...h, p.palabra]);
      sonar('acierto');
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else { setError(b); setTimeout(() => setError(null), 400); }
    setInicio(null);
  };
  const trazo = arrastre ? linea(arrastre.desde, arrastre.hasta) : [];

  return (
    <View style={{ gap: 14 }}>
      {/* Pistas: la foto y los espacios */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {puestas.map((p) => {
          const ok = halladas.includes(p.palabra);
          return (
            <View key={p.palabra} style={{ flex: 1, borderRadius: 16, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 2, borderColor: ok ? '#2E8B57' : color.borde }}>
              <FotoAve especie={p.e} vista={false} alto={110} redondeo={0} atenuar={false} />
              <Text style={{ fontSize: 16, fontWeight: '800', letterSpacing: ok ? 0 : 3, color: color.texto, textAlign: 'center', paddingVertical: 6 }}>
                {ok ? p.e.nombre_comun : `${p.palabra[0]} ${p.palabra.slice(1).replace(/./g, '_ ').trim()}`}
              </Text>
            </View>
          );
        })}
      </View>
      <Text style={{ fontSize: 14, color: color.textoSuave, textAlign: 'center' }}>
        {inicio === null ? 'Pasa el dedo sobre un nombre, como subrayando.' : '…ahora toca la última letra.'}
      </Text>
      {/* Tablero */}
      <View collapsable={false}
        onLayout={(ev) => { tablero.current = { x: 0, y: 0, lado: ev.nativeEvent.layout.width }; }}
        onStartShouldSetResponder={() => true} onMoveShouldSetResponder={() => true}
        onResponderGrant={(ev) => {
          const c = celdaEn(ev.nativeEvent.locationX, ev.nativeEvent.locationY);
          if (c !== null) setArrastre({ desde: c, hasta: c });
        }}
        onResponderMove={(ev) => {
          const c = celdaEn(ev.nativeEvent.locationX, ev.nativeEvent.locationY);
          if (c !== null) setArrastre((a) => (a && a.hasta !== c ? { ...a, hasta: c } : a));
        }}
        onResponderRelease={() => { if (arrastre) soltar(arrastre.desde, arrastre.hasta); setArrastre(null); }}
        onResponderTerminate={() => setArrastre(null)}
        accessibilityLabel={tr('Sopa de letras: pasa el dedo sobre un nombre')}
        style={{ alignSelf: 'stretch', borderRadius: 4, overflow: 'hidden', borderWidth: 2, borderColor: color.osc, backgroundColor: color.tarjeta,
          // Equipo visual (Elena, juegos): hoja cuadriculada de libreta con sombra de papel, no una planilla.
          shadowColor: color.osc, shadowOffset: { width: 4, height: 4 }, shadowOpacity: 1, shadowRadius: 0, elevation: 4 }}>
        {Array.from({ length: LADO }, (_, fila) => (
          <View key={fila} pointerEvents="none" style={{ flexDirection: 'row' }}>
            {letras.slice(fila * LADO, fila * LADO + LADO).map((l, k) => {
              const c = fila * LADO + k;
              const marcando = trazo.includes(c);
              const fondo = enHallada.has(c) ? color.acento : marcando ? '#9CC7A4' : c === inicio ? color.bosque : c === error ? '#E8A39B' : 'transparent';
              return (
                <View key={c} accessibilityLabel={tr(`Letra ${l}`)}
                  style={{ flex: 1, aspectRatio: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: fondo,
                    borderRightWidth: k === LADO - 1 ? 0 : 1, borderBottomWidth: fila === LADO - 1 ? 0 : 1, borderColor: `${color.bosque}22` }}>
                  <Text style={{ fontSize: 24, fontWeight: '800', color: c === inicio ? '#FFFFFF' : enHallada.has(c) ? color.acentoTexto : color.texto }}>{l}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Memorice de láminas: 4 aves de este mes, 8 cartas (4 fotos y 4 nombres). Se dan vuelta de a dos; sin reloj. */
function Memorice({ semilla, alTerminar }: { semilla: number; alTerminar: (b: number, t: number, regalo?: string) => void }) {
  const { aves, cartas } = useMemo(() => {
    const r = azar(semilla);
    const pozo = avesParaVerAhora(mesActual(), 40).filter((e) => e.foto && !e.sensible);
    const aves = mezclar(pozo, r).slice(0, 4);
    const cartas = mezclar(aves.flatMap((e) => [{ k: `f-${e.id}`, e, foto: true }, { k: `n-${e.id}`, e, foto: false }]), r);
    return { aves, cartas };
  }, [semilla]);
  const [abiertas, setAbiertas] = useState<string[]>([]);
  const [pares, setPares] = useState<string[]>([]);
  const [vueltas, setVueltas] = useState(0);
  const [ultimo, setUltimo] = useState<Especie | null>(null);

  useEffect(() => {
    if (aves.length && pares.length === aves.length) {
      // Puntaje amable: 4 de 4 si te tomó pocas vueltas; nunca menos de 2.
      const buenas = Math.max(2, Math.min(4, 4 - Math.floor(Math.max(0, vueltas - 6) / 2)));
      const t = setTimeout(() => alTerminar(buenas, 4, aves[0].id), 1400);
      return () => clearTimeout(t);
    }
  }, [pares, aves, vueltas, alTerminar]);
  if (aves.length < 4) return <Text style={{ fontSize: 17, color: color.textoSuave }}>Este mes no hay suficientes aves para este juego. Prueba otro.</Text>;

  const tocar = (k: string) => {
    if (abiertas.length === 2 || abiertas.includes(k) || pares.includes(k.slice(2))) return;
    const n = [...abiertas, k];
    setAbiertas(n);
    if (n.length < 2) return;
    setVueltas((v) => v + 1);
    const [a, b] = n;
    if (a.slice(2) === b.slice(2)) {
      setPares((p) => [...p, a.slice(2)]);
      setUltimo(buscarEspecie(a.slice(2)) ?? null);
      setAbiertas([]);
      sonar('acierto');
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    } else {
      setTimeout(() => setAbiertas([]), 900);
    }
  };

  return (
    <View style={{ gap: 14 }}>
      <Text style={{ fontSize: 14, color: color.textoSuave, textAlign: 'center' }}>Da vuelta dos cartas: una foto y su nombre.</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'center' }}>
        {cartas.map((c) => {
          const lista = pares.includes(c.e.id);
          const vista = lista || abiertas.includes(c.k);
          return (
            <Pressable key={c.k} onPress={() => tocar(c.k)} accessibilityRole="button"
              accessibilityLabel={vista ? (c.foto ? tr(`Foto de ${c.e.nombre_comun}`) : c.e.nombre_comun) : tr('Carta tapada')}
              style={{ width: '47%', aspectRatio: 1.25, borderRadius: 14, borderWidth: 3, overflow: 'hidden',
                borderColor: lista ? '#2E8B57' : color.osc, backgroundColor: vista ? color.tarjeta : color.osc, alignItems: 'center', justifyContent: 'center' }}>
              {!vista ? (
                <Chucao tamano={54} tinta="#FFFFFF" borde={color.osc} parpadea={false} />
              ) : c.foto ? (
                <FotoAve especie={c.e} vista={false} alto={140} redondeo={0} atenuar={false} />
              ) : (
                <Text style={{ fontSize: 18, fontWeight: '800', color: color.texto, textAlign: 'center', padding: 8 }}>{c.e.nombre_comun}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
      {ultimo && descripcionCorta(ultimo.id) && (
        <View style={{ backgroundColor: color.tarjeta, borderLeftWidth: 4, borderLeftColor: color.acento, borderRadius: 6, paddingHorizontal: 12, paddingVertical: 10 }}>
          <Text style={{ fontSize: 15, lineHeight: 21, color: color.texto }}>
            <Text style={{ fontWeight: '800' }}>{ultimo.nombre_comun}: </Text>{descripcionCorta(ultimo.id)}
          </Text>
        </View>
      )}
    </View>
  );
}

/** ¿Cuál es más grande? 4 rondas con dos aves de este mes; al tocar se ven los cm de cada una (largo, de pico a cola). */
function MasGrande({ semilla, alTerminar }: { semilla: number; alTerminar: (b: number, t: number, regalo?: string) => void }) {
  const rondas = useMemo(() => {
    const r = azar(semilla);
    const pozo = mezclar(avesParaVerAhora(mesActual(), 80).filter((e) => e.foto && !e.sensible && cmDe(e.id) != null), r);
    const out: [Especie, Especie][] = [];
    const usadas = new Set<string>();
    // Diferencia relativa entre las dos aves: que se note (≥ 12 %) pero que no sea obvia (≤ 40 %); si no, es muy fácil
    // (Lucas, 17 dic: 4 de 4 al tiro). Si el mes no da para 4 pares así, se completa con pares más fáciles.
    const dif = (x: Especie, y: Especie) => Math.abs(cmDe(x.id)! - cmDe(y.id)!) / Math.max(cmDe(x.id)!, cmDe(y.id)!);
    for (const [min, max] of [[0.12, 0.4], [0.12, 1]] as const) {
      for (const a of pozo) {
        if (out.length === 4) break;
        if (usadas.has(a.id)) continue;
        const b = pozo.find((x) => !usadas.has(x.id) && x.id !== a.id && dif(x, a) >= min && dif(x, a) <= max);
        if (!b) continue;
        usadas.add(a.id); usadas.add(b.id);
        out.push([a, b]);
      }
    }
    return out;
  }, [semilla]);
  const [i, setI] = useState(0);
  const [elegida, setElegida] = useState<string | null>(null);
  const [buenas, setBuenas] = useState(0);
  if (rondas.length < 3) return <Text style={{ fontSize: 17, color: color.textoSuave }}>Este mes no hay suficientes aves para este juego. Prueba otro.</Text>;
  const [a, b] = rondas[i];
  const grande = cmDe(a.id)! > cmDe(b.id)! ? a : b;
  const elegir = (id: string) => {
    if (elegida) return;
    setElegida(id);
    const ok = id === grande.id;
    if (ok) setBuenas((n) => n + 1);
    sonar(ok ? 'acierto' : 'fallo');
    if (Platform.OS !== 'web') Haptics.notificationAsync(ok ? Haptics.NotificationFeedbackType.Success : Haptics.NotificationFeedbackType.Warning).catch(() => {});
  };
  const siguiente = () => {
    if (i + 1 >= rondas.length) return alTerminar(buenas, rondas.length, rondas[0][0].id);
    setElegida(null);
    setI(i + 1);
  };
  return (
    <View style={{ gap: 14 }}>
      <View style={{ flexDirection: 'row', gap: 6, justifyContent: 'center' }} accessibilityLabel={tr(`Pregunta ${i + 1} de ${rondas.length}`)}>
        {rondas.map((_, k) => <View key={k} style={{ width: k === i ? 22 : 8, height: 8, borderRadius: 4, backgroundColor: k <= i ? color.bosque : color.riel }} />)}
      </View>
      <Text style={{ fontSize: 16, color: color.texto, textAlign: 'center', fontWeight: '700' }}>¿Cuál es más grande, de pico a cola?</Text>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        {[a, b].map((e) => {
          const ok = e.id === grande.id;
          const marcar = elegida && (ok || e.id === elegida);
          return (
            <Pressable key={e.id} onPress={() => elegir(e.id)} accessibilityRole="button" accessibilityLabel={e.nombre_comun}
              style={{ flex: 1, borderRadius: 16, borderWidth: 3, overflow: 'hidden', backgroundColor: color.tarjeta, borderColor: marcar ? (ok ? '#2E8B57' : '#C0392B') : color.borde }}>
              <FotoAve especie={e} vista={false} alto={150} redondeo={0} atenuar={false} />
              <Text style={{ fontSize: 15, fontWeight: '800', color: color.texto, textAlign: 'center', paddingTop: 8, paddingHorizontal: 6 }} numberOfLines={2}>{e.nombre_comun}</Text>
              <Text style={{ fontSize: 15, color: elegida ? color.bosque : 'transparent', textAlign: 'center', paddingBottom: 8, fontWeight: '700' }}>{`${cmDe(e.id)} cm`}</Text>
            </Pressable>
          );
        })}
      </View>
      {elegida && (
        <Text style={{ fontSize: 14, color: color.textoSuave, textAlign: 'center' }}>Las fotos engañan: el tamaño de verdad se ve en terreno.</Text>
      )}
      {elegida && (
        <Pressable onPress={siguiente} accessibilityRole="button" style={{ minHeight: 56, borderRadius: 16, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '800' }}>{elegida === grande.id ? '¡Bien! ' : `Era ${grande.nombre_comun}. `}{i + 1 >= rondas.length ? 'Ver resultado' : 'Siguiente'}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Resultado: el chucao celebra y la estampilla se pega con un golpe. */
function Final({ fin, juego, otraVez }: { fin: { buenas: number; total: number; puntos: number; estampilla?: string }; juego: IdJuego; otraVez: () => void }) {
  const golpe = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([Animated.delay(250), Animated.spring(golpe, { toValue: 1, friction: 5, tension: 90, useNativeDriver: true })]).start();
  }, [golpe]);
  const regalo = fin.estampilla ? buscarEspecie(fin.estampilla) : undefined;
  return (
    <View style={{ alignItems: 'center', gap: 14, paddingTop: 10 }} accessibilityLiveRegion="polite">
      <Chucao tamano={110} pose="celebra" animacion="salto" etiqueta="El chucao celebra" />
      <Text style={{ fontSize: 28, fontWeight: '800', color: color.texto, textAlign: 'center' }} accessibilityRole="header">
        {fin.buenas === fin.total ? '¡Pah! Perfecto.' : fin.buenas > 0 ? '¡Bien!' : 'Se aprende jugando.'}
      </Text>
      <Text style={{ fontSize: 18, color: color.texto }}>{fin.buenas} de {fin.total} · <Text style={{ fontWeight: '800', color: color.bosque }}>+{fin.puntos} puntos</Text></Text>
      {regalo && (
        <Animated.View style={{ alignItems: 'center', gap: 10, opacity: golpe }}>
          {/* Solo la estampilla va torcida; el texto queda derecho y centrado (Lucas, 17 dic). */}
          <Animated.View style={{ transform: [{ scale: golpe.interpolate({ inputRange: [0, 1], outputRange: [2.2, 1] }) }, { rotate: '-4deg' }] }}>
            <Estampilla especie={regalo} ancho={130} />
          </Animated.View>
          <Text style={{ fontSize: 14, color: color.textoSuave, textAlign: 'center', paddingHorizontal: 24 }}>Estampilla de regalo para tu álbum.{'\n'}No cuenta como avistada: esa la marcas tú en terreno.</Text>
        </Animated.View>
      )}
      <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch', marginTop: 6 }}>
        <Pressable onPress={otraVez} accessibilityRole="button" style={{ flex: 1, minHeight: 52, borderRadius: 14, borderWidth: 2, borderColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: color.texto }}>Otra vez</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} accessibilityRole="button" style={{ flex: 1, minHeight: 52, borderRadius: 14, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 16, fontWeight: '800', color: '#FFFFFF' }}>Listo</Text>
        </Pressable>
      </View>
      {/* Otros juegos para repetir */}
      <View style={{ flexDirection: 'row', gap: 10, alignSelf: 'stretch' }}>
        {JUEGOS.filter((x) => x.id !== juego).map((x) => (
          <Pressable key={x.id} onPress={() => router.replace(`/juegos?j=${x.id}`)} accessibilityRole="button" accessibilityLabel={tr(`Jugar ${x.nombre}`)}
            style={{ flex: 1, minHeight: 64, borderRadius: 14, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 8 }}>
            <Ionicons name={x.icono} size={20} color={color.bosque} />
            <Text style={{ fontSize: 14, fontWeight: '700', color: color.texto }}>{x.nombre}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

// Tu perfil: un panel tipo videojuego, todo en una pantalla. Nivel y puntos arriba;
// luego el juego del día, misiones (cada una te lleva a su parte) y tus estampillas de regalo.
// Todo se calcula y se guarda en el teléfono. Sin rachas ni ranking.
import { sonar } from '../almacen/Sonidos';
import { Ionicons } from '@expo/vector-icons';
import { router, Stack } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useGuardadas } from '../almacen/Guardadas';
import { hoy, nivelDe, premiarMision, useJuegos } from '../almacen/Juegos';
import { usePrefs } from '../almacen/Preferencias';
import { Chucao, trajeDelPlumaje } from '../componentes/chucao/Chucao';
import { Estampilla } from '../componentes/Estampilla';
import { Text } from '../componentes/Texto';
import { especie as buscarEspecie, mesActual } from '../datos';
import { avesParaVerAhora } from '../datos/explorar';
import { juegoDelDia } from '../datos/juegos';
import { LOGROS, logrado } from '../datos/logros';
import { misionesActivas, type Contexto } from '../datos/misiones';
import { color } from '../tema';
import { t as tr } from '../i18n';

export default function Perfil() {
  const { avistamientos, vistas } = useEstado();
  const guardadas = useGuardadas();
  const prefs = usePrefs();
  const juegos = useJuegos();
  const mes = mesActual();
  const jugoHoy = !!juegos.dias[hoy()];
  const aveDelDia = useMemo(() => avesParaVerAhora(mes, 20).find((e) => e.sonido && !e.sensible)?.id, [mes]);
  const ctx: Contexto = { vistas: vistas.size, guardadas: guardadas.size, pasos: prefs.pasos, jugoHoy, estampillas: juegos.estampillas.length, aveDelDia };
  const misiones = misionesActivas(juegos.misiones);
  const nivel = nivelDe(juegos.puntos);
  const logros = LOGROS.filter((l) => logrado(l, avistamientos)).length;
  const juego = juegoDelDia();
  const [pah, setPah] = useState<string | null>(null);
  // Los avisos (juego de hoy, misión por cobrar, ave que llegó) viven en la campanita de Explorar.

  const barra = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(barra, { toValue: nivel.avance, duration: 700, useNativeDriver: false }).start(); }, [barra, nivel.avance]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 40 }}>
      <Stack.Screen options={{
        title: tr('Tu perfil'),
        headerRight: () => (
          <Pressable onPress={() => router.push('/configuracion')} accessibilityRole="button" accessibilityLabel={tr('Configuración')} hitSlop={10} style={{ padding: 6 }}>
            <Ionicons name="settings-outline" size={24} color={color.texto} />
          </Pressable>
        ),
      }} />

      {/* Nivel */}
      <View style={{ backgroundColor: color.osc, borderRadius: 22, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
          <Chucao tamano={70} traje={trajeDelPlumaje()} pose={jugoHoy ? 'celebra' : 'parado'} etiqueta="Tu chucao" />
          <View style={{ position: 'absolute', bottom: -4, right: -4, minWidth: 32, height: 32, borderRadius: 16, backgroundColor: color.acento, borderWidth: 3, borderColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: color.acentoTexto }}>{nivel.n}</Text>
          </View>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: color.acentoClaro, letterSpacing: 1 }}>NIVEL {nivel.n}</Text>
          <Text style={{ fontSize: 22, fontWeight: '800', color: '#FFFFFF' }}>{nivel.nombre}</Text>
          <View style={{ height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.18)', overflow: 'hidden' }}
            accessibilityLabel={tr(`${juegos.puntos} puntos. Faltan ${nivel.faltan} para el nivel ${nivel.n + 1}`)}>
            <Animated.View style={{ height: 10, borderRadius: 5, backgroundColor: color.acento, width: barra.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }} />
          </View>
          <Text style={{ fontSize: 13, color: 'rgba(255,255,255,0.8)' }}>{juegos.puntos} puntos · {nivel.faltan} para «{nivel.siguiente}»</Text>
        </View>
      </View>

      {/* Tres números, en baldosas */}
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <Cifra n={vistas.size} texto="aves vistas" icono="eye" onPress={() => router.navigate('/album')} />
        <Cifra n={juegos.estampillas.length} texto="estampillas" icono="ribbon" onPress={() => router.push('/juegos')} />
        <Cifra n={logros} texto={`de ${LOGROS.length} logros`} icono="medal" onPress={() => router.navigate('/album')} />
      </View>

      {/* Juego del día: la baldosa grande */}
      <Pressable onPress={() => router.push('/juegos')} accessibilityRole="button" accessibilityLabel={jugoHoy ? `Juego de hoy jugado. Puedes repetir ${juego.nombre}` : `Juego de hoy: ${juego.nombre}`}
        style={{ borderRadius: 20, backgroundColor: jugoHoy ? color.tarjeta : color.acento, borderWidth: 2, borderColor: jugoHoy ? color.borde : color.osc, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={juego.icono} size={28} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', letterSpacing: 1, color: jugoHoy ? color.textoSuave : color.acentoTexto }}>{jugoHoy ? 'JUGADO HOY · VUELVE MAÑANA' : 'JUEGO DE HOY'}</Text>
          <Text style={{ fontSize: 20, fontWeight: '800', color: jugoHoy ? color.texto : color.acentoTexto }}>{juego.nombre}</Text>
          <Text style={{ fontSize: 14, color: jugoHoy ? color.textoSuave : color.acentoTexto }}>{jugoHoy ? 'Puedes repetirlo cuando quieras (+5)' : `${juego.frase} · +30 y estampilla`}</Text>
        </View>
        <Ionicons name="play-circle" size={36} color={color.osc} />
      </Pressable>

      {/* Misiones como boletos: cada una te lleva a su parte; lista = se cobra con un ¡Pah! */}
      <Titulo texto="Misiones" />
      <View style={{ gap: 10 }}>
        {misiones.map((m) => {
          const lista = m.hecha(ctx);
          const cobrada = juegos.misiones.includes(m.id);
          const encendida = lista && !cobrada;
          const tinta = encendida ? color.acentoTexto : color.texto;
          const recien = pah === m.id;
          return (
            <Pressable key={m.id} accessibilityRole="button"
              accessibilityLabel={cobrada ? `${m.titulo}: cobrada` : lista ? `${m.titulo}: lista, cobrar ${m.puntos} puntos` : `${m.titulo}: ir`}
              onPress={() => {
                if (cobrada) return;
                if (lista) { sonar(nivelDe(juegos.puntos + m.puntos).n > nivel.n ? 'nivel' : 'cobrar'); premiarMision(m.id, m.puntos); setPah(m.id); setTimeout(() => setPah(null), 1600); } else router.push(m.ir(ctx) as never);
              }}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'stretch', minHeight: 72, borderRadius: 4, overflow: 'hidden',
                backgroundColor: encendida ? color.acento : color.tarjeta, borderWidth: 1.5, borderColor: color.osc, opacity: cobrada && !recien ? 0.55 : pressed ? 0.88 : 1 })}>
              {/* Muescas del boleto */}
              <View style={{ position: 'absolute', left: -10, top: '50%', marginTop: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: color.fondo, borderWidth: 1.5, borderColor: color.osc }} />
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 18, paddingRight: 10, paddingVertical: 10 }}>
                <View style={{ width: 40, height: 40, borderRadius: 4, backgroundColor: encendida ? color.osc : color.riel, alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name={cobrada ? 'checkmark' : m.icono} size={22} color={encendida ? '#FFFFFF' : color.texto} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontSize: recien ? 20 : 15, fontWeight: '800', color: tinta }} numberOfLines={2}>{recien ? `¡Pah! +${m.puntos}` : m.titulo}</Text>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: encendida ? color.acentoTexto : color.textoSuave }}>
                    {cobrada ? 'Cobrada' : lista ? 'Lista: toca para cobrar' : 'Ir →'}
                  </Text>
                </View>
              </View>
              {/* Talón con los puntos, separado por línea punteada */}
              <View style={{ width: 1.5, justifyContent: 'space-evenly', paddingVertical: 4 }}>
                {[0, 1, 2, 3, 4, 5].map((k) => <View key={k} style={{ height: 6, backgroundColor: color.osc }} />)}
              </View>
              <View style={{ width: 70, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 20, fontWeight: '800', color: encendida ? color.acentoTexto : color.bosque }}>+{m.puntos}</Text>
                <Text style={{ fontSize: 11, color: encendida ? color.acentoTexto : color.textoSuave }}>puntos</Text>
              </View>
              <View style={{ position: 'absolute', right: -10, top: '50%', marginTop: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: color.fondo, borderWidth: 1.5, borderColor: color.osc }} />
            </Pressable>
          );
        })}
      </View>

      {/* Estampillas de regalo */}
      <Titulo texto="Estampillas de regalo" n={juegos.estampillas.length} />
      {juegos.estampillas.length === 0 ? (
        <Pressable onPress={() => router.push('/juegos')} accessibilityRole="button"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: color.riel }}>
          <Ionicons name="ribbon-outline" size={28} color={color.textoSuave} />
          <Text style={{ flex: 1, fontSize: 15, color: color.textoSuave }}>Juega el juego del día y gana tu primera estampilla.</Text>
        </Pressable>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 4 }}>
          {[...juegos.estampillas].reverse().map((id, i) => {
            const e = buscarEspecie(id);
            if (!e) return null;
            return (
              <Pressable key={id} onPress={() => router.push(`/ave/${id}`)} accessibilityRole="button" style={{ transform: [{ rotate: `${((i % 3) - 1) * 2}deg` }] }}>
                <Estampilla especie={e} ancho={92} />
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <Text style={{ fontSize: 12, color: color.textoSuave, textAlign: 'center' }}>Las estampillas son regalos: no cuentan como aves vistas.</Text>
    </ScrollView>
  );
}

function Cifra({ n, texto, icono, onPress }: { n: number; texto: string; icono: keyof typeof Ionicons.glyphMap; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tr(`${n} ${texto}`)}
      // Equipo visual: las tres cifras como fichas de papel con sombra dura, igual que láminas y boletos.
      style={({ pressed }) => ({ flex: 1, minHeight: 76, borderRadius: 4, backgroundColor: color.tarjeta, borderWidth: 1.5, borderColor: color.osc, alignItems: 'center', justifyContent: 'center', gap: 2,
        shadowColor: color.osc, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0, elevation: 3, transform: [{ translateY: pressed ? 2 : 0 }] })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
        <Ionicons name={icono} size={16} color={color.bosque} />
        <Text style={{ fontSize: 24, fontWeight: '800', color: color.texto }}>{n}</Text>
      </View>
      <Text style={{ fontSize: 12, color: color.textoSuave }}>{texto}</Text>
    </Pressable>
  );
}

function Titulo({ texto, n }: { texto: string; n?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }} accessibilityRole="header">{texto}</Text>
      {n !== undefined && n > 0 && (
        <View style={{ minWidth: 24, height: 24, borderRadius: 12, paddingHorizontal: 6, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 13, fontWeight: '800', color: '#FFFFFF' }}>{n}</Text>
        </View>
      )}
    </View>
  );
}

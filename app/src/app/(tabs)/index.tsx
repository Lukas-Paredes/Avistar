// Portada (docs/REDISENO_2.md §2): historias, un parque al frente, avance al próximo logro,
// "Este mes en (parque)", más parques y humedales cerca. Pocas cifras, muchas fotos.
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../../almacen/Estado';
import { marcarHistoria, useHistoriasAbiertas } from '../../almacen/Historias';
import { useUbicacion } from '../../almacen/Ubicacion';
import { Anillo } from '../../componentes/Anillo';
import { BotonCercania, comoLlegar, nombreSinTipo, TIPO_LUGAR } from '../../componentes/Cercania';
import { FotoAve } from '../../componentes/FotoAve';
import { Logo } from '../../componentes/Marca';
import { FotoLugar } from '../../componentes/Tarjetas';
import { Text } from '../../componentes/Texto';
import { especies, lugaresVisibles, MESES, mesActual } from '../../datos';
import { textoDistancia } from '../../datos/geo';
import { aveDeLogro, proximoLogro } from '../../datos/logros';
import {
  avesCercaEsteMes, avesDelLugar, avesParaVerAhora, esDestacado, fichaLugar, lugaresDelSur, nombreCorto, regionDe, subzonaDe,
} from '../../datos/explorar';
import type { Especie, Lugar } from '../../datos/tipos';
import { color } from '../../tema';

function Seccion({ texto, accion, onPress }: { texto: string; accion?: string; onPress?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 24, marginBottom: 10 }}>
      <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto, flex: 1 }} accessibilityRole="header">{texto}</Text>
      {accion && (
        <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: color.bosque, fontWeight: '700', fontSize: 14 }}>{accion}</Text>
        </Pressable>
      )}
    </View>
  );
}

const primeraFrase = (t?: string | null) => (t ? (t.split(/(?<=\.)\s+/)[0] ?? '').slice(0, 180) : '');

type Historia = { clave: string; titulo: string; ave?: Especie; lugar?: Lugar };

export default function Inicio() {
  const arriba = useSafeAreaInsets().top;
  const { vistas, avistamientos } = useEstado();
  const { distancias } = useUbicacion();
  const abiertas = useHistoriasAbiertas();
  const mes = mesActual();
  const km = (l: Lugar) => distancias?.get(l.properties.id);

  const { parque, otrosParques, humedales, historias } = useMemo(() => {
    const orden = (ls: Lugar[]) => (distancias ? ls.slice().sort((a, b) => (distancias.get(a.properties.id) ?? 1e9) - (distancias.get(b.properties.id) ?? 1e9)) : ls);
    const base = distancias ? lugaresVisibles : lugaresDelSur();
    const parques = orden(base.filter((l) => l.properties.tipo === 'parque'));
    // Sin ubicación: un parque destacado del sur con foto.
    const parque = distancias ? parques[0] : parques.find((l) => esDestacado(l) && fichaLugar(l.properties.id)?.foto) ?? parques[0];
    const otrosParques = parques.filter((l) => l !== parque).slice(0, 8);
    const humedales = orden(base.filter((l) => l.properties.tipo === 'humedal')).slice(0, 3);

    // Historias: 3 aves muy probables cerca, 1 parque, 1 humedal y 1 ave que llega este mes. Nunca aves sensibles.
    const cerca = (distancias ? avesCercaEsteMes(distancias, mes) : []).filter((e) => !e.sensible && e.foto);
    const aves = (cerca.length >= 3 ? cerca : avesParaVerAhora(mes).filter((e) => !e.sensible && e.foto)).slice(0, 3);
    const llega = especies.find((e) => e.estatus === 'visitante_estival' && e.meses_presente?.includes(mes) && e.zona_piloto === 'habitual'
      && e.foto && !e.sensible && !aves.includes(e));
    const historias: Historia[] = [
      ...aves.slice(0, 2).map((e) => ({ clave: `ave:${e.id}`, titulo: e.nombre_comun, ave: e })),
      parque ? { clave: `lugar:${parque.properties.id}`, titulo: nombreSinTipo(parque.properties.nombre), lugar: parque } : null,
      llega ? { clave: `ave:${llega.id}`, titulo: llega.nombre_comun, ave: llega } : null,
      humedales[0] ? { clave: `lugar:${humedales[0].properties.id}`, titulo: nombreSinTipo(humedales[0].properties.nombre), lugar: humedales[0] } : null,
      aves[2] ? { clave: `ave:${aves[2].id}`, titulo: aves[2].nombre_comun, ave: aves[2] } : null,
    ].filter(Boolean) as Historia[];
    return { parque, otrosParques, humedales, historias };
  }, [distancias, mes]);

  const zona = parque && distancias ? (subzonaDe(parque) ?? nombreCorto(regionDe(parque))) : null;
  const delParque = parque ? avesDelLugar(parque.properties.id, mes).filter((a) => a.especie.foto && (a.nivelMes === 'muy_probable' || a.nivelMes === 'a_veces')) : [];
  // Primero las muy probables; si son pocas, se suman las que se ven a veces.
  const muyProb = delParque.filter((a) => a.nivelMes === 'muy_probable');
  const avesParque = muyProb.length >= 4 ? muyProb : delParque;
  const logro = proximoLogro(avistamientos);
  const aveLogro = logro ? aveDeLogro(logro, vistas) : undefined;
  const ficha = parque ? fichaLugar(parque.properties.id) : undefined;

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ paddingBottom: 16, paddingTop: arriba + 8 }}>
      {/* Marca y zona */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 10 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Logo alto={26} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="location-outline" size={14} color={color.textoSuave} />
            <Text style={{ fontSize: 14, color: color.textoSuave }}>{zona ? `Cerca de ${zona}` : 'Sur de Chile'}</Text>
          </View>
        </View>
        <Pressable onPress={() => router.push('/configuracion')} accessibilityRole="button" accessibilityLabel="Configuración"
          style={{ width: 44, height: 44, borderRadius: 99, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="settings-outline" size={22} color={color.texto} />
        </Pressable>
      </View>

      {/* Historias */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12, paddingTop: 16 }}>
        {historias.map((h) => (
          <Pressable key={h.clave} accessibilityRole="button" accessibilityLabel={`Historia: ${h.titulo}`} style={{ width: 76, alignItems: 'center', gap: 4 }}
            onPress={() => { marcarHistoria(h.clave); router.push(h.ave ? `/historia/${h.ave.id}` : `/lugar/${h.lugar!.properties.id}`); }}>
            <Anillo tam={72} visto={abiertas.has(h.clave)} redondo={!!h.ave}>
              {h.ave ? <FotoAve especie={h.ave} vista={false} alto={62} redondeo={0} atenuar={false} /> : <FotoLugar lugar={h.lugar!} alto={62} sinTexto />}
            </Anillo>
            <Text style={{ fontSize: 12, color: color.texto, textAlign: 'center' }} numberOfLines={1}>{h.titulo}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* Parque al frente */}
      {parque && (
        <View style={{ marginHorizontal: 16, marginTop: 18, borderRadius: 24, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
          <Pressable onPress={() => router.push(`/lugar/${parque.properties.id}`)} accessibilityRole="button" accessibilityLabel={parque.properties.nombre}>
            <FotoLugar lugar={parque} alto={300} sinTexto />
          </Pressable>
          <View style={{ padding: 14, gap: 6 }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: color.textoSuave }}>
              {TIPO_LUGAR[parque.properties.tipo] ?? 'Lugar'}{km(parque) != null ? ` · ${textoDistancia(km(parque)!)}` : ` · ${nombreCorto(regionDe(parque))}`}
            </Text>
            <Text style={{ fontSize: 26, fontWeight: '800', lineHeight: 29, color: color.texto }}>{nombreSinTipo(parque.properties.nombre)}</Text>
            {!!ficha?.descripcion?.texto && <Text style={{ fontSize: 15, lineHeight: 21, color: color.textoSuave }} numberOfLines={3}>{primeraFrase(ficha.descripcion.texto)}</Text>}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
              <Pressable onPress={() => router.push(`/lugar/${parque.properties.id}`)} accessibilityRole="button"
                style={{ flex: 1, minHeight: 48, borderRadius: 999, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>Ver sus aves</Text>
              </Pressable>
              <Pressable onPress={() => Linking.openURL(comoLlegar(parque))} accessibilityRole="link"
                style={{ flex: 1, minHeight: 48, borderRadius: 999, borderWidth: 1.5, borderColor: color.osc, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 6 }}>
                <Ionicons name="car-outline" size={18} color={color.texto} />
                <Text style={{ color: color.texto, fontWeight: '800', fontSize: 15 }}>Cómo llegar</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
      {!distancias && <View style={{ paddingHorizontal: 16, marginTop: 10 }}><BotonCercania /></View>}

      {/* Avance al próximo logro */}
      {logro && (
        <Pressable onPress={() => router.push('/logros')} accessibilityRole="button" accessibilityLabel={`Próximo logro: ${logro.titulo}`}
          style={{ marginHorizontal: 16, marginTop: 14, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 18,
            backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
          {aveLogro && <View style={{ width: 52 }}><FotoAve especie={aveLogro} vista={false} alto={52} atenuar={false} /></View>}
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }} numberOfLines={1}>{logro.titulo}</Text>
            <View style={{ height: 6, borderRadius: 3, backgroundColor: color.borde, overflow: 'hidden' }}>
              <View style={{ width: `${Math.max(4, (logro.progreso(avistamientos) / logro.meta) * 100)}%`, height: '100%', backgroundColor: color.bosque }} />
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
        </Pressable>
      )}

      {/* Este mes en (parque) */}
      {parque && avesParque.length > 0 && (
        <>
          <Seccion texto={`Este mes en ${nombreSinTipo(parque.properties.nombre)}`} accion="Ver todas" onPress={() => router.push(`/lugar/${parque.properties.id}`)} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {avesParque.slice(0, 12).map(({ especie: e }) => (
              <Pressable key={e.id} onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={e.nombre_comun}
                style={{ width: 80, alignItems: 'center', gap: 4 }}>
                <View style={{ width: 76, height: 76, borderRadius: 38, overflow: 'hidden' }}>
                  <FotoAve especie={e} vista={vistas.has(e.id)} alto={76} redondeo={38} atenuar={false} />
                </View>
                <Text style={{ fontSize: 12, color: color.texto, textAlign: 'center' }} numberOfLines={2}>{e.nombre_comun}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={{ fontSize: 13, color: color.textoSuave, paddingHorizontal: 16, marginTop: 6 }}>{avesParque === muyProb ? 'Muy probables' : 'Probables'} en {MESES[mes - 1].toLowerCase()}</Text>
        </>
      )}

      {/* Más parques cerca */}
      {otrosParques.length > 0 && (
        <>
          <Seccion texto={distancias ? 'Más parques cerca' : 'Más parques del sur'} accion="Ver todos" onPress={() => router.navigate('/cerca')} />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 12 }}>
            {otrosParques.map((l) => (
              <Pressable key={l.properties.id} onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button" accessibilityLabel={l.properties.nombre}
                style={{ width: 200, borderRadius: 18, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
                <FotoLugar lugar={l} alto={130} sinTexto />
                <View style={{ padding: 10 }}>
                  <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }} numberOfLines={1}>{nombreSinTipo(l.properties.nombre)}</Text>
                  <Text style={{ fontSize: 13, color: color.textoSuave }}>{km(l) != null ? textoDistancia(km(l)!) : nombreCorto(regionDe(l))}</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}

      {/* Humedales cerca, al final */}
      {humedales.length > 0 && (
        <>
          <Seccion texto={distancias ? 'Humedales cerca' : 'Humedales del sur'} />
          <View style={{ marginHorizontal: 16, borderRadius: 18, backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
            {humedales.map((l, i) => {
              // Aves típicas: nunca sensibles o amenazadas (muchos humedales son chicos).
              const tip = avesDelLugar(l.properties.id, mes).filter((a) => a.nivelMes === 'muy_probable' && !a.especie.sensible).slice(0, 3);
              return (
                <Pressable key={l.properties.id} onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button" accessibilityLabel={l.properties.nombre}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderTopWidth: i ? 1 : 0, borderColor: color.borde }}>
                  <Ionicons name="water-outline" size={22} color={color.bosque} />
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }} numberOfLines={1}>{nombreSinTipo(l.properties.nombre)}</Text>
                    {tip.length > 0 && <Text style={{ fontSize: 13, color: color.textoSuave }} numberOfLines={1}>{tip.map((a) => a.especie.nombre_comun).join(', ')}</Text>}
                  </View>
                  {km(l) != null && <Text style={{ fontSize: 13, fontWeight: '700', color: color.texto }}>{textoDistancia(km(l)!)}</Text>}
                </Pressable>
              );
            })}
          </View>
        </>
      )}

      <Pressable onPress={() => router.push('/creditos')} accessibilityRole="button"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'center', marginTop: 24, minHeight: 44 }}>
        <Ionicons name="information-circle-outline" size={16} color={color.textoSuave} />
        <Text style={{ color: color.textoSuave, fontSize: 13 }}>Créditos y privacidad</Text>
      </Pressable>
    </ScrollView>
  );
}

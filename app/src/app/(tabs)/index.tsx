// Portada: "Bienvenido a las Aves de Chile" con Tu plumaje, el Explorador de aves al centro,
// aves para ver ahora, colecciones con foto y regiones del sur. Identidad: docs/IDENTIDAD.md.
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEstado } from '../../almacen/Estado';
import { useUbicacion } from '../../almacen/Ubicacion';
import { BotonCercania, GrillaLugares, useOrdenCercania } from '../../componentes/Cercania';
import { FotoAve } from '../../componentes/FotoAve';
import { Plumaje } from '../../componentes/Marca';
import { Text } from '../../componentes/Texto';
import { especie, especies, fuenteFoto, lugar, lugaresVisibles, MESES, mesActual, textoDe } from '../../datos';
import {
  aveDePortada, avesCercaEsteMes, avesParaVerAhora, COLECCIONES, fichaLugar, lugarDePortada, lugaresDelSur, lugaresDeRegion, nombreCorto, PILOTO, slug,
} from '../../datos/explorar';
import { FOTOS_LUGARES } from '../../datos/reales/lugares_fotos.generado';
import { color, plumajeSobreOsc } from '../../tema';

const fotoDeLugar = (id?: string) => {
  const a = id ? fichaLugar(id)?.foto?.archivo : undefined;
  return a?.startsWith('local:') ? FOTOS_LUGARES[a.slice(6)] : a ? { uri: a } : undefined;
};

function Seccion({ texto, accion, onPress }: { texto: string; accion?: string; onPress?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, marginTop: 22, marginBottom: 10 }}>
      <Text style={{ fontSize: 19, fontWeight: '800', color: color.texto }} accessibilityRole="header">{texto}</Text>
      {accion && (
        <Pressable onPress={onPress} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
          <Text style={{ color: color.bosque, fontWeight: '700', fontSize: 14 }}>{accion}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Ave del día: cambia cada día, entre las del sur con foto e historia. */
function AveDelDia() {
  const { vistas } = useEstado();
  const delSur = COLECCIONES[0].ids();
  // Solo aves cuyo texto usa su mismo nombre chileno (si Wikipedia la llama distinto, confunde).
  const lista = especies.filter((e) => e.foto && delSur.has(e.id) && textoDe(e.id)?.resumen.toLowerCase().includes(e.nombre_comun.toLowerCase()));
  const e = lista[Math.floor(Date.now() / 86400000) % Math.max(lista.length, 1)];
  if (!e) return null;
  // Mejor un dato curioso que la definición ("es una especie de ave…"), que además a veces usa otro nombre común.
  const frases = textoDe(e.id)!.resumen.split(/(?<=\.)\s+/).filter((f) => f.length > 30);
  const dato = frases.find((f) => !/es una especie|^(El|La|Los|Las) [^.]*\(/.test(f)) ?? frases[0] ?? '';
  return (
    <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityLabel={`Ave del día: ${e.nombre_comun}. ${dato}`}
      style={{ marginHorizontal: 16, backgroundColor: color.tarjeta, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: color.borde, flexDirection: 'row' }}>
      <View style={{ width: 120 }}><FotoAve especie={e} vista={vistas.has(e.id)} alto={140} redondeo={0} atenuar={false} /></View>
      <View style={{ flex: 1, padding: 12, gap: 2 }}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: color.tierra, letterSpacing: 1 }}>AVE DEL DÍA</Text>
        <Text style={{ fontSize: 20, fontWeight: '800', color: color.texto }} numberOfLines={1}>{e.nombre_comun}</Text>
        <Text style={{ fontSize: 14, color: color.textoSuave, lineHeight: 19 }} numberOfLines={4}>{dato}</Text>
      </View>
    </Pressable>
  );
}

export default function Inicio() {
  const arriba = useSafeAreaInsets().top;
  const { vistas, avistamientos } = useEstado();
  const { distancias } = useUbicacion();
  const ordenCercania = useOrdenCercania();
  const mes = mesActual();
  const cerca = distancias ? avesCercaEsteMes(distancias, mes) : [];
  const ahora = cerca.length >= 3 ? cerca : avesParaVerAhora(mes);
  const usadas = new Set<string>();
  const colores = plumajeSobreOsc();
  const portada = fotoDeLugar('parque-nacional-vicente-perez-rosales') ?? fotoDeLugar(lugarDePortada(PILOTO[2])?.properties.id);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.fondo }} contentContainerStyle={{ paddingBottom: 28 }}>
      {/* Portada: foto de paisaje + franja con Tu plumaje */}
      <View>
        <View style={{ height: 230 + arriba, backgroundColor: color.osc }}>
          {portada && <Image source={portada} style={{ width: '100%', height: '100%' }} contentFit="cover" accessibilityLabel="Volcán Osorno y saltos del Petrohué" />}
          <Pressable onPress={() => router.push('/configuracion')} accessibilityRole="button" accessibilityLabel="Configuración"
            style={{ position: 'absolute', top: arriba + 10, right: 14, width: 44, height: 44, borderRadius: 99, backgroundColor: color.tarjeta,
              alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="settings-outline" size={22} color={color.texto} />
          </Pressable>
        </View>
        <View style={{ backgroundColor: color.osc, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 18, gap: 12 }}>
          <View>
            <Text style={{ fontSize: 13, fontWeight: '700', letterSpacing: 0.8, color: color.acentoClaro }}>BIENVENIDO A</Text>
            <Text style={{ fontSize: 32, fontWeight: '800', lineHeight: 34, color: '#FFFFFF' }} accessibilityRole="header">Las Aves de Chile</Text>
          </View>
          <Plumaje vistas={vistas} />
        </View>
      </View>

      {/* Explorador de aves, al centro */}
      <Pressable onPress={() => router.navigate('/explorar')} accessibilityRole="button" accessibilityLabel="Explorador de aves: buscar por nombre, parque o región"
        style={({ pressed }) => ({ margin: 16, marginBottom: 0, backgroundColor: color.acento, borderWidth: 1.5, borderColor: color.osc, borderRadius: 22,
          paddingVertical: 18, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', gap: 14, opacity: pressed ? 0.85 : 1 })}>
        <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: color.osc, alignItems: 'center', justifyContent: 'center' }}>
          <MaterialCommunityIcons name="binoculars" size={30} color={color.acentoClaro} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 22, fontWeight: '800', lineHeight: 25, color: color.acentoTexto }}>Explorador de aves</Text>
          <Text style={{ fontSize: 14, fontWeight: '600', color: color.acentoTexto }}>Por nombre, parque o región</Text>
        </View>
        <Ionicons name="chevron-forward" size={24} color={color.acentoTexto} />
      </Pressable>

      {/* Aves muy probables este mes: cerca de ti si das tu ubicación; si no, en el sur */}
      {ahora.length > 0 && (
        <>
          <Seccion texto={distancias ? 'Cerca de ti este mes' : 'Este mes en el sur'} accion="Ver más" onPress={() => router.push('/coleccion/sur')} />
          <Text style={{ fontSize: 14, color: color.textoSuave, paddingHorizontal: 16, marginTop: -6, marginBottom: 10 }}>
            {distancias ? `Aves muy probables en ${MESES[mes - 1].toLowerCase()} a menos de 50 km de ti` : `Aves muy probables en ${MESES[mes - 1].toLowerCase()} en La Araucanía, Los Ríos y Los Lagos`}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
            {ahora.map((e) => (
              <Pressable key={e.id} onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button"
                accessibilityLabel={`${e.nombre_comun}. Muy probable este mes`} style={{ width: 136, gap: 4 }}>
                <FotoAve especie={e} vista={vistas.has(e.id)} alto={150} redondeo={18} atenuar={false} />
                <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }} numberOfLines={1}>{e.nombre_comun}</Text>
                <Text style={{ fontSize: 12, fontWeight: '600', color: color.ok }}>● Muy probable</Text>
              </Pressable>
            ))}
          </ScrollView>
        </>
      )}

      <Seccion texto="Ave del día" />
      <AveDelDia />

      {/* Colecciones con foto */}
      <Seccion texto="Colecciones" accion="Mi álbum" onPress={() => router.navigate('/album')} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 }}>
        {COLECCIONES.map((c, i) => {
          const ids = c.ids();
          const e = aveDePortada(ids, usadas);
          const v = [...ids].filter((id) => vistas.has(id)).length;
          return (
            <Pressable key={c.id} onPress={() => router.push(`/coleccion/${c.id}`)} accessibilityRole="button"
              accessibilityLabel={`${c.titulo}. ${v} de ${ids.size} aves vistas`}
              style={{ width: '47%', flexGrow: 1, maxWidth: '49%', borderRadius: 18, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
              <View style={{ height: 96, backgroundColor: color.osc }}>
                {e && <Image source={fuenteFoto(e)} style={{ width: '100%', height: '100%' }} contentFit="cover" />}
              </View>
              <View style={{ paddingHorizontal: 10, paddingVertical: 8, gap: 2 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 8, height: 8, borderRadius: 99, backgroundColor: colores[i % 7] }} />
                  <Text style={{ fontSize: 15, fontWeight: '700', lineHeight: 19, color: color.texto, flex: 1 }} numberOfLines={2}>{c.titulo}</Text>
                </View>
                <Text style={{ fontSize: 13, color: color.textoSuave }}>{v} de {ids.size}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Parques nacionales en cuadrícula: los más cercanos si das tu ubicación; si no, los del sur */}
      <Seccion texto={distancias ? 'Parques nacionales cerca de ti' : 'Parques nacionales del sur'} accion="Todos los lugares" onPress={() => router.navigate('/cerca')} />
      <View style={{ paddingHorizontal: 16, gap: 10 }}>
        <GrillaLugares lista={ordenCercania(distancias ? lugaresVisibles : lugaresDelSur()).filter((l) => l.properties.tipo === 'parque').slice(0, 6)} />
        <BotonCercania />
      </View>

      {/* Tus últimas aves */}
      {avistamientos.length > 0 && (
        <>
          <Seccion texto="Tus últimas aves" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}>
            {avistamientos.slice(0, 10).map((a) => {
              const e = especie(a.especie);
              if (!e) return null;
              return (
                <Pressable key={a.id} onPress={() => router.push(`/compartir/${a.id}`)} accessibilityRole="button"
                  accessibilityLabel={`${e.nombre_comun}. Compartir`} style={{ width: 120, gap: 4 }}>
                  <FotoAve especie={e} vista alto={100} redondeo={16} />
                  <Text style={{ fontSize: 15, fontWeight: '700', color: color.texto }} numberOfLines={1}>{e.nombre_comun}</Text>
                  <Text style={{ fontSize: 12, color: color.textoSuave }} numberOfLines={1}>{a.lugar ? lugar(a.lugar)?.properties.nombre : 'Otro sector'}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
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

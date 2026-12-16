// Pestaña "Cerca de ti": lugares o aves, del más cercano al más lejano (sin límite de km).
// Lugares: foto, km y aves frecuentes. Aves: las probables este mes, con el lugar más cercano donde verlas.
// Sin ubicación: primero los del sur. El mapa queda dentro de cada lugar ("Ver en el mapa"): los lugares están lejos
// unos de otros, así que una lista con km sirve más que un mapa lleno de puntos.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useUbicacion } from '../../almacen/Ubicacion';
import { BotonCercania, nombreSinTipo, useOrdenCercania } from '../../componentes/Cercania';
import { Text } from '../../componentes/Texto';
import { lugaresVisibles, MESES, mesActual, TEXTO_NIVEL } from '../../datos';
import { FotoAve } from '../../componentes/FotoAve';
import { useEstado } from '../../almacen/Estado';
import { avesFrecuentes, avesMasCercanas, avesParaVerAhora, esDestacado, fichaLugar, lugaresDelSur, nombreCorto, regionDe } from '../../datos/explorar';
import { textoDistancia } from '../../datos/geo';
import { FOTOS_LUGARES } from '../../datos/reales/lugares_fotos.generado';
import type { Especie, Lugar, Nivel } from '../../datos/tipos';
import { color, nivelColor } from '../../tema';

type Filtro = 'todos' | 'parques' | 'humedales';
const FILTROS: { id: Filtro; texto: string }[] = [
  { id: 'todos', texto: 'Todos' }, { id: 'parques', texto: 'Parques y reservas' }, { id: 'humedales', texto: 'Humedales' },
];
const pasa = (f: Filtro, l: Lugar) =>
  f === 'todos' || (f === 'humedales' ? l.properties.tipo === 'humedal' : l.properties.tipo !== 'humedal');

function Foto({ l }: { l: Lugar }) {
  const a = fichaLugar(l.properties.id)?.foto?.archivo;
  const f = a?.startsWith('local:') ? FOTOS_LUGARES[a.slice(6)] : undefined;
  return f ? (
    <Image source={f} style={{ width: 72, height: 72, borderRadius: 14 }} contentFit="cover" accessibilityIgnoresInvertColors />
  ) : (
    <View style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: `${color.textoSuave}1F`, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={l.properties.tipo === 'humedal' ? 'water-outline' : 'leaf-outline'} size={26} color={color.textoSuave} />
    </View>
  );
}

export default function Cerca() {
  const { distancias } = useUbicacion();
  const ordenCercania = useOrdenCercania();
  const { vistas } = useEstado();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [verAves, setVerAves] = useState(false);
  const mes = mesActual();
  const base = distancias ? lugaresVisibles : lugaresDelSur();
  const lista = ordenCercania(base).filter((l) => pasa(filtro, l));
  type FilaAve = { e: Especie; km: number | null; lugar: Lugar | null; nivel: Nivel };
  const aves: FilaAve[] = verAves ? (distancias ? avesMasCercanas(distancias, mes) : avesParaVerAhora(mes, 60).map((e) => ({ e, km: null, lugar: null, nivel: 'muy_probable' as const }))) : [];

  const Selector = (
    <View style={{ flexDirection: 'row', backgroundColor: color.tarjeta, borderRadius: 14, borderWidth: 1, borderColor: color.borde, padding: 4 }}>
      {[{ v: false, t: 'Lugares' }, { v: true, t: 'Aves' }].map(({ v, t: txt }) => (
        <Pressable key={txt} onPress={() => setVerAves(v)} accessibilityRole="button" accessibilityState={{ selected: verAves === v }}
          style={{ flex: 1, minHeight: 42, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: verAves === v ? color.activo : 'transparent' }}>
          <Text style={{ fontSize: 15, fontWeight: '800', color: verAves === v ? color.activoTexto : color.texto }}>{txt}</Text>
        </Pressable>
      ))}
    </View>
  );

  if (verAves) {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo }}>
        <FlatList
          data={aves}
          keyExtractor={(x) => x.e.id}
          contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}
          initialNumToRender={8}
          ListHeaderComponent={
            <View style={{ gap: 10, marginBottom: 4 }}>
              {Selector}
              <Text style={{ fontSize: 15, color: color.textoSuave }}>
                {distancias ? `Aves probables en ${MESES[mes - 1].toLowerCase()}, con el lugar más cercano para verlas.` : `Aves muy probables en ${MESES[mes - 1].toLowerCase()} en el sur. Da tu ubicación para saber dónde verlas más cerca.`}
              </Text>
              <BotonCercania texto="Ordenar por cercanía" />
            </View>
          }
          renderItem={({ item: x }) => (
            <Pressable onPress={() => router.push(`/ave/${x.e.id}`)} accessibilityRole="button"
              accessibilityLabel={`${x.e.nombre_comun}${x.lugar ? `, ${TEXTO_NIVEL[x.nivel]} en ${x.lugar.properties.nombre}, ${textoDistancia(x.km!)}` : ''}`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 18,
                backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, opacity: pressed ? 0.85 : 1 })}>
              <View style={{ width: 72 }}><FotoAve especie={x.e} vista={vistas.has(x.e.id)} alto={72} redondeo={14} atenuar={false} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', color: color.texto }} numberOfLines={1}>{x.e.nombre_comun}</Text>
                {x.lugar && <Text style={{ fontSize: 13, color: color.textoSuave }} numberOfLines={1}>en {nombreSinTipo(x.lugar.properties.nombre)}</Text>}
                <Text style={{ fontSize: 13, fontWeight: '700', color: nivelColor[x.nivel] }}>● {TEXTO_NIVEL[x.nivel]}</Text>
              </View>
              {x.km != null ? (
                <Text style={{ fontSize: 16, fontWeight: '800', color: color.bosque }}>{x.km < 0.05 ? 'Aquí' : textoDistancia(x.km).replace(/^a /, '')}</Text>
              ) : (
                <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
              )}
            </Pressable>
          )}
        />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.fondo }}>
      <FlatList
        data={lista}
        keyExtractor={(l) => l.properties.id}
        contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 32 }}
        initialNumToRender={8}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 4 }}>
            {Selector}
            <Text style={{ fontSize: 15, color: color.textoSuave }}>
              {distancias ? 'Lugares buenos para ver aves, del más cercano al más lejano.' : 'Lugares buenos para ver aves en el sur. Da tu ubicación para verlos por cercanía.'}
            </Text>
            <BotonCercania texto="Ordenar por cercanía" />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {FILTROS.map((f) => (
                <Pressable key={f.id} onPress={() => setFiltro(f.id)} accessibilityRole="button" accessibilityState={{ selected: filtro === f.id }}
                  style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 99,
                    backgroundColor: filtro === f.id ? color.activo : color.tarjeta, borderWidth: filtro === f.id ? 0 : 1, borderColor: color.riel }}>
                  <Text style={{ fontSize: 14, fontWeight: '700', color: filtro === f.id ? color.activoTexto : color.texto }}>{f.texto}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        }
        renderItem={({ item: l }) => {
          const km = distancias?.get(l.properties.id);
          const n = avesFrecuentes(l);
          return (
            <Pressable onPress={() => router.push(`/lugar/${l.properties.id}`)} accessibilityRole="button"
              accessibilityLabel={`${l.properties.nombre}${km != null ? `, ${textoDistancia(km)}` : ''}, ${n} aves frecuentes`}
              style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 8, borderRadius: 18,
                backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde, opacity: pressed ? 0.85 : 1 })}>
              <Foto l={l} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontSize: 16, fontWeight: '700', lineHeight: 20, color: color.texto }} numberOfLines={2}>{nombreSinTipo(l.properties.nombre)}</Text>
                <Text style={{ fontSize: 13, color: color.textoSuave }} numberOfLines={1}>
                  {nombreCorto(regionDe(l))}{esDestacado(l) ? ' · Destacado' : ''}
                </Text>
                <Text style={{ fontSize: 13, fontWeight: '700', color: color.ok }}>{n} aves frecuentes</Text>
              </View>
              {km != null ? (
                <Text style={{ fontSize: 16, fontWeight: '800', color: color.bosque }}>{km < 0.05 ? 'Aquí' : textoDistancia(km).replace(/^a /, '')}</Text>
              ) : (
                <Ionicons name="chevron-forward" size={20} color={color.textoSuave} />
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}

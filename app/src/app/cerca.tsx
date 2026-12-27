// Pestaña "Cerca de ti": lugares o aves, del más cercano al más lejano (hasta 300 km, sin islas lejanas).
// Lugares: foto, km y aves frecuentes. Aves: las probables este mes, con el lugar más cercano donde verlas.
// Sin ubicación: primero los del sur. El mapa queda dentro de cada lugar ("Ver en el mapa"): los lugares están lejos
// unos de otros, así que una lista con km sirve más que un mapa lleno de puntos.
import { Ionicons } from '@expo/vector-icons';
import { Imagen as Image } from '../componentes/Imagen';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { useUbicacion } from '../almacen/Ubicacion';
import { BotonCercania, nombreSinTipo, useOrdenCercania } from '../componentes/Cercania';
import { Text } from '../componentes/Texto';
import { Segmentos } from '../componentes/Pestanas';
import { lugaresVisibles, MESES, mesMin, mesActual, TEXTO_NIVEL } from '../datos';
import { FotoAve } from '../componentes/FotoAve';
import { useEstado } from '../almacen/Estado';
import { PILOTO, soloCerca, avesDelLugar, avesFrecuentes, avesMasCercanas, avesParaVerAhora, fichaLugar, lugaresDelSur, nombreCorto, regionDe } from '../datos/explorar';
import { Baldosa, nombreCortoLugar } from '../componentes/Papel';
import { textoDistancia } from '../datos/geo';
import { FOTOS_LUGARES } from '../datos/reales/lugares_fotos.generado';
import type { Especie, Lugar, Nivel } from '../datos/tipos';
import { color, nivelColor } from '../tema';
import { t as tr } from '../i18n';
import { claveFoto } from '../componentes/claveFoto';

type Filtro = 'todos' | 'parques' | 'humedales';
const FILTROS: { id: Filtro; texto: string; icono: 'grid-outline' | 'leaf-outline' | 'water-outline' }[] = [
  { id: 'todos', texto: 'Todos', icono: 'grid-outline' }, { id: 'parques', texto: 'Parques', icono: 'leaf-outline' }, { id: 'humedales', texto: 'Humedales', icono: 'water-outline' },
];
const pasa = (f: Filtro, l: Lugar) =>
  f === 'todos' || (f === 'humedales' ? l.properties.tipo === 'humedal' : l.properties.tipo === 'parque');

function Foto({ l }: { l: Lugar }) {
  const a = fichaLugar(l.properties.id)?.foto?.archivo;
  const f = a?.startsWith('local:') ? FOTOS_LUGARES[a.slice(6)] : undefined;
  return f ? (
    <Image source={f} recyclingKey={claveFoto(f)} style={{ width: 72, height: 72, borderRadius: 14 }} contentFit="cover" accessibilityIgnoresInvertColors />
  ) : (
    <View style={{ width: 72, height: 72, borderRadius: 14, backgroundColor: `${color.textoSuave}1F`, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={l.properties.tipo === 'humedal' ? 'water-outline' : 'leaf-outline'} size={26} color={color.textoSuave} />
    </View>
  );
}

export default function Cerca() {
  const { distancias } = useUbicacion();
  const ordenCercania = useOrdenCercania({ soloKm: true });
  const { vistas } = useEstado();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [verAves, setVerAves] = useState(false);
  const mes = mesActual();
  // Con ubicación: solo lo que está a menos de 300 km (nunca islas lejanas); sin ella, el sur.
  const base = distancias ? soloCerca(lugaresVisibles, (l) => l, distancias, PILOTO) : lugaresDelSur();
  const lista = ordenCercania(base).filter((l) => pasa(filtro, l));
  type FilaAve = { e: Especie; km: number | null; lugar: Lugar | null; nivel: Nivel };
  const aves: FilaAve[] = verAves ? (distancias ? avesMasCercanas(distancias, mes) : avesParaVerAhora(mes, 60).map((e) => ({ e, km: null, lugar: null, nivel: 'muy_probable' as const }))) : [];

  const Selector = (
    <View style={{ flexDirection: 'row', backgroundColor: color.tarjeta, borderRadius: 14, borderWidth: 1, borderColor: color.borde, padding: 4 }}>
      {[{ v: false, t: 'Lugares' }, { v: true, t: 'Aves' }].map(({ v, t: txt }) => (
        <Pressable key={txt} onPress={() => setVerAves(v)} accessibilityRole="button" accessibilityState={{ selected: verAves === v }}
          style={{ flex: 1, minHeight: 48, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: verAves === v ? color.activo : 'transparent' }}>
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
                {distancias ? `Aves probables en ${mesMin(mes - 1)}, con el lugar más cercano para verlas.` : `Aves muy probables en ${mesMin(mes - 1)} en el sur. Da tu ubicación para saber dónde verlas más cerca.`}
              </Text>
              <BotonCercania texto="Ordenar por cercanía" />
            </View>
          }
          renderItem={({ item: x }) => (
            <Pressable onPress={() => router.push(`/ave/${x.e.id}`)} accessibilityRole="button"
              accessibilityLabel={tr(`${x.e.nombre_comun}${x.lugar ? `, ${TEXTO_NIVEL[x.nivel]} en ${x.lugar.properties.nombre}, ${textoDistancia(x.km!)}` : ''}`)}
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
        contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}
        initialNumToRender={6}
        ListHeaderComponent={
          <View style={{ gap: 10, marginBottom: 4 }}>
            {Selector}
            <Text style={{ fontSize: 15, color: color.textoSuave }}>
              {distancias ? 'Lugares buenos para ver aves a menos de 300 km, del más cercano al más lejano.' : 'Lugares buenos para ver aves en el sur. Da tu ubicación para verlos por cercanía.'}
            </Text>
            <BotonCercania texto="Ordenar por cercanía" />
            <Segmentos valor={filtro} onCambio={setFiltro} opciones={FILTROS.map((f) => [f.id, f.texto, f.icono] as const)} />
          </View>
        }
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        renderItem={({ item: l, index }) => {
          // Grupo focal (Tomás y Javiera): una lista de 30 filas iguales no invita; "87 aves frecuentes" no dice nada.
          // Ahora: baldosas de papel con foto, km en matasellos y lo que te falta a ti en ese lugar.
          const km = distancias?.get(l.properties.id) ?? undefined;
          const frec = avesDelLugar(l.properties.id, mes).filter((a) => a.nivelMes === 'muy_probable' || a.nivelMes === 'a_veces');
          const faltan = frec.filter((a) => !vistas.has(a.especie.id)).length;
          const detalle = vistas.size ? (faltan ? `te faltan ${faltan}` : 'las tienes todas') : `${frec.length || avesFrecuentes(l)} aves`;
          return (
            <>
              <Baldosa lleno dos lugar={l} km={km} titulo={nombreCortoLugar(l)} detalle={`${nombreCorto(regionDe(l))} · ${detalle}`}
                onPress={() => router.push(`/lugar/${l.properties.id}`)} />
              {index === lista.length - 1 && index % 2 === 0 && <View style={{ flex: 1 }} />}
            </>
          );
        }}
      />
    </View>
  );
}

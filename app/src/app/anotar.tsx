// "La vi": anotar un avistamiento. Se guarda solo en el teléfono.
// Guarda el lugar (parque) y no las coordenadas exactas.
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { AvisoEjemplo, Boton, s, Seccion } from '../componentes/ui';
import { avesDelMes, especie, especies, lugar, lugares, MESES, mesActual, nivelEn } from '../datos';
import { color, letra } from '../tema';

export default function Anotar() {
  const params = useLocalSearchParams<{ especie?: string; lugar?: string }>();
  const { anotar, lugarElegido } = useEstado();
  const [especieId, setEspecieId] = useState(params.especie ?? '');
  const [lugarId, setLugarId] = useState<string | null>(params.lugar ?? lugarElegido ?? null);
  const [busqueda, setBusqueda] = useState('');
  const [pedirConfirmar, setPedirConfirmar] = useState(false);
  const mes = mesActual();

  const opciones = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    if (q) return especies.filter((e) => e.nombre_comun.toLowerCase().includes(q) || e.nombre_cientifico.toLowerCase().includes(q));
    return lugarId ? avesDelMes(lugarId, mes).map((x) => x.especie) : especies;
  }, [busqueda, lugarId, mes]);

  const elegida = especie(especieId);
  const nivel = elegida ? nivelEn(lugarId, elegida.id, mes) : null;
  const esRara = !!elegida && !!lugarId && (nivel === 'rara' || nivel === null);

  async function guardar() {
    if (!elegida) return;
    if (esRara && !pedirConfirmar) return setPedirConfirmar(true);
    await anotar({ especie: elegida.id, lugar: lugarId });
    if (router.canGoBack()) router.back();
    else router.replace('/album');
  }

  return (
    <ScrollView style={s.pantalla} keyboardShouldPersistTaps="handled">
      <AvisoEjemplo />
      <View style={s.contenido}>
        <Seccion titulo="¿Dónde?">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {lugares.map((l) => (
              <Boton key={l.properties.id} texto={l.properties.nombre} secundario={lugarId !== l.properties.id}
                onPress={() => { setLugarId(l.properties.id); setPedirConfirmar(false); }} estilo={{ paddingVertical: 8, minHeight: 44 }} />
            ))}
            <Boton texto="Otro sector" secundario={lugarId !== null} onPress={() => setLugarId(null)} estilo={{ paddingVertical: 8, minHeight: 44 }} />
          </View>
        </Seccion>

        <Seccion titulo="¿Qué ave?">
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Busca por nombre"
            accessibilityLabel="Buscar ave por nombre"
            style={{ fontSize: letra.normal, borderWidth: 1, borderColor: color.borde, borderRadius: 10, padding: 12, backgroundColor: color.fondo }}
          />
          {!busqueda && lugarId && <Text style={s.textoSuave}>Mostrando las aves de {lugar(lugarId)?.properties.nombre} en {MESES[mes - 1]}.</Text>}
          {opciones.map((e) => (
            <Pressable key={e.id} onPress={() => { setEspecieId(e.id); setPedirConfirmar(false); }} style={[s.fila, especieId === e.id && { backgroundColor: color.bosqueClaro }]}
              accessibilityRole="radio" accessibilityState={{ checked: especieId === e.id }} accessibilityLabel={e.nombre_comun}>
              <Text style={[s.texto, { flex: 1, paddingHorizontal: 6 }]}>{e.nombre_comun}</Text>
              {especieId === e.id && <Text style={{ color: color.bosque, fontWeight: '700' }}>Elegida</Text>}
            </Pressable>
          ))}
          <Pressable onPress={() => Linking.openURL('https://merlin.allaboutbirds.org/')} accessibilityRole="link">
            <Text style={[s.texto, { color: color.bosque, textDecorationLine: 'underline' }]}>¿No sabes cuál es? Pregúntale a Merlin (app gratis) y vuelve a anotarla.</Text>
          </Pressable>
        </Seccion>

        <Seccion titulo="Foto (opcional)">
          <Text style={s.textoSuave}>Pronto podrás sumar una foto tuya. Se guardará solo en tu teléfono.</Text>
        </Seccion>

        {pedirConfirmar && elegida && (
          <View style={[s.seccion, { backgroundColor: color.aviso }]} accessibilityLiveRegion="assertive">
            <Text style={s.texto}>¿Seguro? {elegida.nombre_comun} es muy poco común aquí en {MESES[mes - 1]}.</Text>
          </View>
        )}
        <Boton texto={pedirConfirmar ? 'Sí, la vi' : 'Anotar'} desactivado={!elegida} onPress={guardar} />
      </View>
    </ScrollView>
  );
}

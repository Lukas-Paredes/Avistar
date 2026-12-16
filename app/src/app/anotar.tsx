// "La vi": anotar un avistamiento. Se guarda solo en el teléfono.
// Guarda el lugar (parque) y no las coordenadas exactas.
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Text } from '../componentes/Texto';
import { useEstado } from '../almacen/Estado';
import { AvisoEjemplo, Boton, s, Seccion } from '../componentes/ui';
import { SelectorLugar } from '../componentes/SelectorLugar';
import { avesDelMes, buscarEspecies, especie, HAY_PRESENCIA, lugar, MESES, mesActual, nivelEn } from '../datos';
import { color, letra } from '../tema';

export default function Anotar() {
  const params = useLocalSearchParams<{ especie?: string; lugar?: string }>();
  const { anotar, lugarElegido } = useEstado();
  const [especieId, setEspecieId] = useState(params.especie ?? '');
  const [lugarId, setLugarId] = useState<string | null>(params.lugar ?? lugarElegido ?? null);
  const [busqueda, setBusqueda] = useState('');
  const [pedirConfirmar, setPedirConfirmar] = useState(false);
  const [cambiarLugar, setCambiarLugar] = useState(false);
  const mes = mesActual();

  const opciones = useMemo(() => {
    if (!busqueda.trim() && lugarId && HAY_PRESENCIA) {
      const delLugar = avesDelMes(lugarId, mes).map((x) => x.especie);
      if (delLugar.length) return delLugar;
    }
    // Son casi 500 aves: se muestran las primeras 30 que calzan con la búsqueda.
    return buscarEspecies(busqueda).slice(0, 30);
  }, [busqueda, lugarId, mes]);

  const elegida = especie(especieId);
  const nivel = elegida ? nivelEn(lugarId, elegida.id, mes) : null;
  // Sin datos de presencia (Tarea 4) no se puede saber si es rara: no se pregunta.
  const esRara = HAY_PRESENCIA && !!elegida && !!lugarId && (nivel === 'rara' || nivel === null);

  async function guardar() {
    if (!elegida) return;
    if (esRara && !pedirConfirmar) return setPedirConfirmar(true);
    const id = await anotar({ especie: elegida.id, lugar: lugarId });
    // Queda anotada; se ofrece compartirla (la persona decide si comparte o no).
    router.replace(`/compartir/${id}`);
  }

  return (
    <ScrollView style={s.pantalla} keyboardShouldPersistTaps="handled">
      <AvisoEjemplo />
      <View style={s.contenido}>
        <Seccion titulo="¿Dónde?">
          <Text style={s.texto}>{lugarId ? lugar(lugarId)?.properties.nombre : 'Otro sector (fuera de un parque)'}</Text>
          <Boton texto={cambiarLugar ? 'Cerrar' : 'Cambiar'} secundario onPress={() => setCambiarLugar(!cambiarLugar)} />
          {cambiarLugar && (
            <SelectorLugar conOtroSector alElegir={(id) => { setLugarId(id); setPedirConfirmar(false); setCambiarLugar(false); }} />
          )}
        </Seccion>

        <Seccion titulo="¿Qué ave?">
          <TextInput
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Busca por nombre"
            placeholderTextColor={color.textoSuave}
            accessibilityLabel="Buscar ave por nombre"
            style={{ fontSize: letra.normal, borderWidth: 1, borderColor: color.borde, borderRadius: 10, padding: 12, backgroundColor: color.fondo, color: color.texto }}
          />
          {!busqueda && lugarId && HAY_PRESENCIA && <Text style={s.textoSuave}>Mostrando las aves de {lugar(lugarId)?.properties.nombre} en {MESES[mes - 1]}.</Text>}
          {elegida && !opciones.some((e) => e.id === elegida.id) && (
            <View style={[s.fila, { backgroundColor: color.bosqueClaro }]}>
              <Text style={[s.texto, { flex: 1, paddingHorizontal: 6 }]}>{elegida.nombre_comun}</Text>
              <Text style={{ color: color.bosque, fontWeight: '700' }}>Elegida</Text>
            </View>
          )}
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

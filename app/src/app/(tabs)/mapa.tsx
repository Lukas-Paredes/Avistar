// Pestaña Mapa: parques, reservas y sectores. Tocar uno abre su pestaña "Lugar".
import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { View } from 'react-native';
import { Text } from '../../componentes/Texto';
import { useEstado } from '../../almacen/Estado';
import { AvisoEjemplo, Boton, s } from '../../componentes/ui';
import { MapaLugares, type MapaRef } from '../../componentes/MapaLugares';
import { lugares } from '../../datos';
import { lugarEnPunto } from '../../datos/geo';

export default function Mapa() {
  const mapa = useRef<MapaRef>(null);
  const { elegirLugar } = useEstado();
  const [mensaje, setMensaje] = useState<string | null>(null);

  const abrirLugar = useCallback((id: string) => {
    elegirLugar(id);
    router.push(`/lugar/${id}`);
  }, [elegirLugar]);

  async function dondeEstoy() {
    setMensaje('Buscando tu ubicación…');
    const permiso = await Location.requestForegroundPermissionsAsync();
    if (!permiso.granted) return setMensaje('Sin permiso de ubicación. Puedes elegir un lugar tocando el mapa.');
    try {
      const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      mapa.current?.centrar(coords.longitude, coords.latitude, true);
      const aqui = lugarEnPunto(coords.longitude, coords.latitude, lugares);
      if (aqui) {
        elegirLugar(aqui.properties.id);
        setMensaje(`Estás en ${aqui.properties.nombre}.`);
      } else setMensaje('No estás dentro de un lugar del mapa ("otro sector").');
    } catch {
      setMensaje('No pudimos saber dónde estás. Intenta al aire libre.');
    }
  }

  return (
    <View style={s.pantalla}>
      <AvisoEjemplo />
      <MapaLugares ref={mapa} alElegirLugar={abrirLugar} />
      <View style={{ padding: 12, gap: 8 }}>
        {mensaje && <Text style={s.textoSuave} accessibilityLiveRegion="polite">{mensaje}</Text>}
        <Boton texto="¿Dónde estoy?" onPress={dondeEstoy} etiqueta="¿Dónde estoy? Centra el mapa en tu ubicación" />
        <Text style={[s.textoSuave, { fontSize: 13 }]}>Tu ubicación no sale de tu teléfono.</Text>
      </View>
    </View>
  );
}

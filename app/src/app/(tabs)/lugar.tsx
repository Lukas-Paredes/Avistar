// Pestaña Lugar: aves de este mes en el lugar elegido, de más a menos probable.
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { FotoAve } from '../../componentes/FotoAve';
import { AvisoEjemplo, Boton, Etiqueta, s, Seccion } from '../../componentes/ui';
import { avesDelMes, lugar, lugares, MESES, mesActual, TEXTO_NIVEL } from '../../datos';
import { color } from '../../tema';

export default function PantallaLugar() {
  const { lugarElegido, elegirLugar, vistas } = useEstado();
  const [mes, setMes] = useState(mesActual());
  const l = lugar(lugarElegido);
  if (!l) return null;
  const aves = avesDelMes(l.properties.id, mes);
  const vistasAqui = aves.filter((a) => vistas.has(a.especie.id)).length;

  return (
    <ScrollView style={s.pantalla}>
      <AvisoEjemplo />
      <View style={s.contenido}>
        <View style={{ height: 140, borderRadius: 14, backgroundColor: color.bosqueClaro, justifyContent: 'center', alignItems: 'center' }}
          accessible accessibilityLabel="Foto del lugar (pendiente)">
          <Text style={s.textoSuave}>Foto del lugar (pendiente)</Text>
        </View>
        <Text style={s.titulo} accessibilityRole="header">{l.properties.nombre}</Text>
        <Text style={s.textoSuave}>{l.properties.tipo} · {l.properties.region}</Text>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {lugares.map((x) => (
            <Boton key={x.properties.id} texto={x.properties.nombre} secundario={x.properties.id !== l.properties.id}
              onPress={() => elegirLugar(x.properties.id)} estilo={{ paddingVertical: 8, minHeight: 44 }} />
          ))}
        </ScrollView>

        <Seccion titulo={`Aves de ${MESES[mes - 1]}`}>
          <Text style={s.textoSuave}>Has visto {vistasAqui} de {aves.length} en este mes.</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
            {MESES.map((nombre, i) => (
              <Pressable key={nombre} onPress={() => setMes(i + 1)} accessibilityRole="button"
                accessibilityLabel={`Ver ${nombre}`} accessibilityState={{ selected: mes === i + 1 }}
                style={{ paddingHorizontal: 10, paddingVertical: 8, borderRadius: 8, minHeight: 40, justifyContent: 'center',
                  backgroundColor: mes === i + 1 ? color.bosque : color.fondo }}>
                <Text style={{ color: mes === i + 1 ? '#fff' : color.texto, fontWeight: '600' }}>{nombre.slice(0, 3)}</Text>
              </Pressable>
            ))}
          </ScrollView>
          {aves.length === 0 && <Text style={s.texto}>Sin registros para este mes.</Text>}
          {aves.map(({ especie, nivel }) => (
            <Pressable key={especie.id} style={s.fila} onPress={() => router.push(`/ave/${especie.id}`)}
              accessibilityRole="button"
              accessibilityLabel={`${especie.nombre_comun}, ${TEXTO_NIVEL[nivel]}${vistas.has(especie.id) ? ', ya la viste' : ''}`}>
              <View style={{ width: 56 }}><FotoAve especie={especie} vista={vistas.has(especie.id)} alto={56} /></View>
              <View style={{ flex: 1 }}>
                <Text style={s.texto}>{especie.nombre_comun}</Text>
                <Text style={s.textoSuave}>{especie.nombre_cientifico}</Text>
              </View>
              <Etiqueta nivel={nivel} />
            </Pressable>
          ))}
        </Seccion>
        <Boton texto="La vi" onPress={() => router.push(`/anotar?lugar=${l.properties.id}`)} etiqueta="La vi: anotar un ave que viste aquí" />
      </View>
    </ScrollView>
  );
}

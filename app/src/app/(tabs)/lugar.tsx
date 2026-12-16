// Pestaña Lugar: el lugar elegido, cómo entrar, y sus aves de este mes.
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useEstado } from '../../almacen/Estado';
import { FotoAve } from '../../componentes/FotoAve';
import { SelectorLugar } from '../../componentes/SelectorLugar';
import { AvisoEjemplo, Boton, Etiqueta, s, Seccion } from '../../componentes/ui';
import { avesDelMes, HAY_PRESENCIA, lugar, MESES, mesActual, SENSIBLE_MIN_HA, TEXTO_NIVEL } from '../../datos';
import { enlaceEntradas } from '../../datos/entradas';
import { color } from '../../tema';

const ha = (n: number) => `${Math.round(n).toLocaleString('es-CL')} ha`;

export default function PantallaLugar() {
  const { lugarElegido, elegirLugar, vistas } = useEstado();
  const [mes, setMes] = useState(mesActual());
  const [cambiando, setCambiando] = useState(false);
  const l = lugar(lugarElegido);
  if (!l) return null;
  const p = l.properties;
  const aves = avesDelMes(p.id, mes);
  const vistasAqui = aves.filter((a) => vistas.has(a.especie.id)).length;
  const entradas = enlaceEntradas(l);
  const superficie = p.superficie_ha ?? (p as { superficie_calculada_ha?: number }).superficie_calculada_ha;

  return (
    <ScrollView style={s.pantalla} keyboardShouldPersistTaps="handled">
      <AvisoEjemplo />
      <View style={s.contenido}>
        <View style={{ height: 120, borderRadius: 14, backgroundColor: color.bosqueClaro, justifyContent: 'center', alignItems: 'center' }}
          accessible accessibilityLabel="Foto del lugar (pendiente)">
          <Text style={s.textoSuave}>Foto del lugar (pendiente)</Text>
        </View>
        <Text style={s.titulo} accessibilityRole="header">{p.nombre}</Text>
        <Text style={s.textoSuave}>
          {p.categoria_fuente ?? p.tipo} · {p.region}{superficie ? ` · ${ha(superficie)}` : ''}
        </Text>
        {p.fuente === 'OpenStreetMap' && (
          <Text style={s.textoSuave}>Borde del lugar: © colaboradores de OpenStreetMap (licencia ODbL).</Text>
        )}
        <Boton texto={cambiando ? 'Cerrar' : 'Cambiar de lugar'} secundario onPress={() => setCambiando(!cambiando)} />
        {cambiando && (
          <SelectorLugar alElegir={(id) => { if (id) elegirLugar(id); setCambiando(false); }} />
        )}

        <Seccion titulo="Entradas y horarios">
          {entradas ? (
            <>
              <Text style={s.texto}>Revisa antes de ir: algunos lugares piden comprar el pase o reservar por internet, y los horarios cambian según la temporada.</Text>
              <Boton texto="Ver entradas y horarios" onPress={() => Linking.openURL(entradas.url)}
                etiqueta={`Ver entradas y horarios en ${entradas.quien}. Se abre el navegador`} />
              <Text style={s.textoSuave}>Se abre el sitio de {entradas.quien}. Necesita internet: hazlo antes de salir.</Text>
            </>
          ) : (
            <Text style={s.texto}>Este lugar no lo administra CONAF. Revisa con quien lo administra si se puede visitar.</Text>
          )}
        </Seccion>

        <Seccion titulo={`Aves de ${MESES[mes - 1]}`}>
          {!HAY_PRESENCIA ? (
            <>
              <Text style={s.texto}>Pronto: estamos calculando qué aves se ven en cada lugar y mes, con registros abiertos de GBIF.</Text>
              <Boton texto="Ver todas las aves de Chile" secundario onPress={() => router.navigate('/album')} />
            </>
          ) : (
            <>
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
              {(superficie ?? 0) < SENSIBLE_MIN_HA && (
                <Text style={s.textoSuave}>Para cuidar a las aves amenazadas, en lugares chicos no mostramos cuáles se han visto.</Text>
              )}
            </>
          )}
        </Seccion>
        <Boton texto="La vi" onPress={() => router.push(`/anotar?lugar=${p.id}`)} etiqueta="La vi: anotar un ave que viste aquí" />
      </View>
    </ScrollView>
  );
}

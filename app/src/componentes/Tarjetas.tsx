import { Ionicons } from '@expo/vector-icons';
import { Imagen as Image } from './Imagen';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { Text } from './Texto';
import { TEXTO_NIVEL } from '../datos';
import { aveDePortadaDeLugar, fichaLugar } from '../datos/explorar';
import { FOTOS_LUGARES } from '../datos/reales/lugares_fotos.generado';
import type { Especie, Lugar, Nivel } from '../datos/tipos';
import { color, letra, nivelColor } from '../tema';
import { FotoAve } from './FotoAve';
import { t as tr } from '../i18n';
import { claveFoto } from './claveFoto';

export function Progreso({ vistas, total, claro, sinTexto, deQue = 'aves' }: { vistas: number; total: number; claro?: boolean; sinTexto?: boolean; deQue?: string }) {
  const pct = total ? Math.round((vistas / total) * 100) : 0;
  return (
    <View accessible accessibilityLabel={tr(`${vistas} de ${total} ${deQue} vistas`)} style={{ gap: 4 }}>
      <View style={{ height: 10, borderRadius: 999, backgroundColor: claro ? 'rgba(255,255,255,0.3)' : color.borde, overflow: 'hidden' }}>
        <View style={{ width: `${Math.max(pct, vistas ? 3 : 0)}%`, height: '100%', backgroundColor: claro ? '#fff' : color.bosque, borderRadius: 999 }} />
      </View>
      {!sinTexto && <Text style={{ fontSize: 14, color: claro ? '#fff' : color.textoSuave, fontWeight: '600' }}>{vistas} de {total} {deQue} vistas</Text>}
    </View>
  );
}

/** Tarjeta de un ave en un álbum: foto, nombre y, si corresponde, qué tan fácil es verla. */
export function TarjetaAve({ especie, vista, nivel, lugarId }: { especie: Especie; vista: boolean; nivel?: Nivel | null; lugarId?: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: color.tarjeta, borderRadius: 14, overflow: 'hidden', borderWidth: 2, borderColor: vista ? color.bosque : color.borde }}>
      <Pressable onPress={() => router.push(`/ave/${especie.id}`)} accessibilityRole="button"
        accessibilityLabel={tr(`${especie.nombre_comun}${vista ? ', vista' : ''}${nivel ? `, ${TEXTO_NIVEL[nivel]} ahora` : ''}. Abrir ficha`)}>
        <FotoAve especie={especie} vista={vista} alto={120} redondeo={0} />
        <View style={{ padding: 8, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 2 }}>
            <Text style={{ flex: 1, fontSize: 16, fontWeight: '700', color: color.texto }} numberOfLines={2}>{especie.nombre_comun}</Text>
            <Ionicons name="chevron-forward" size={18} color={color.textoSuave} style={{ marginTop: 2 }} />
          </View>
          {nivel ? (
            <Text style={{ fontSize: 13, fontWeight: '700', color: nivelColor[nivel] }}>{TEXTO_NIVEL[nivel]} ahora</Text>
          ) : (
            <Text style={{ fontSize: 13, color: color.textoSuave, fontStyle: 'italic' }} numberOfLines={1}>{especie.nombre_cientifico}</Text>
          )}
        </View>
      </Pressable>
      {!vista && (
        <Pressable onPress={() => router.push(`/anotar?especie=${especie.id}${lugarId ? `&lugar=${lugarId}` : ''}`)}
          accessibilityRole="button" accessibilityLabel={tr(`Marcar avistamiento de ${especie.nombre_comun}`)}
          style={{ flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', borderTopWidth: 1, borderColor: color.borde, minHeight: 48 }}>
          <Ionicons name="checkmark-circle-outline" size={20} color={color.bosque} />
          <Text style={{ color: color.bosque, fontWeight: '700', fontSize: 15 }}>Marcar</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Foto de un lugar, o un espacio con su nombre si todavía no hay foto con licencia. */
export function FotoLugar({ lugar, alto, sinTexto }: { lugar: Lugar; alto: number; sinTexto?: boolean }) {
  const archivo = fichaLugar(lugar.properties.id)?.foto?.archivo;
  const foto = archivo?.startsWith('local:') ? FOTOS_LUGARES[archivo.slice(6)] : archivo ? { uri: archivo } : undefined;
  return foto ? (
    <Image source={foto} recyclingKey={claveFoto(foto)} style={{ height: alto, width: '100%' }} contentFit="cover" cachePolicy="disk"
      accessibilityLabel={tr(`Foto de ${lugar.properties.nombre}`)} />
  ) : sinTexto && aveDePortadaDeLugar(lugar.properties.id) ? (
    <FotoAve especie={aveDePortadaDeLugar(lugar.properties.id)!} vista={false} alto={alto} redondeo={0} atenuar={false} />
  ) : sinTexto ? (
    <View style={{ height: alto, backgroundColor: `${color.textoSuave}1F`, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={lugar.properties.tipo === 'humedal' ? 'water-outline' : 'leaf-outline'} size={30} color={color.textoSuave} />
    </View>
  ) : (
    <View style={{ height: alto, backgroundColor: color.osc, justifyContent: 'flex-end', padding: 12 }}>
      <Ionicons name="image-outline" size={28} color="rgba(255,255,255,0.5)" style={{ position: 'absolute', top: 12, right: 12 }} />
      {!sinTexto && <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>Foto en camino</Text>}
    </View>
  );
}

export function TarjetaParque({ lugar, vistas, total }: { lugar: Lugar; vistas: number; total: number }) {
  const p = lugar.properties;
  return (
    <Pressable onPress={() => router.push(`/lugar/${p.id}`)} accessibilityRole="button"
      accessibilityLabel={tr(`${p.nombre}. ${vistas} de ${total} aves vistas`)}
      style={{ backgroundColor: color.tarjeta, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: color.borde }}>
      <FotoLugar lugar={lugar} alto={130} />
      <View style={{ padding: 12, gap: 6 }}>
        <Text style={{ fontSize: letra.grande, fontWeight: '800', color: color.texto }}>{p.nombre}</Text>
        <Text style={{ fontSize: 14, color: color.textoSuave }}>{p.categoria_fuente ?? p.tipo}{total ? ` · ${total} aves registradas` : ''}</Text>
        {total > 0 && <Progreso vistas={vistas} total={total} />}
      </View>
    </Pressable>
  );
}

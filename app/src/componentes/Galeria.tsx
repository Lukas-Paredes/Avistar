// Fotos de La Pajarera. Sin `cuenta` muestra las de todos; con `cuenta`, el perfil de esa persona.
import { Ionicons } from '@expo/vector-icons';
import { Imagen as Image } from './Imagen';
import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Modal, Pressable, ScrollView, View } from 'react-native';
import { especie, lugar, mesMin } from '../datos';
import { aletear, misAleteos, pedirFotos, pedirPerfil, urlFoto, type Foto, type Perfil } from '../datos/galeria';
import { t as tr } from '../i18n';
import { color } from '../tema';
import { EstadoVacio } from './chucao/EstadoVacio';
import { Text } from './Texto';
import { Boton } from './ui';

export function Galeria({ cuenta }: { cuenta?: string }) {
  const [fotos, setFotos] = useState<Foto[] | null>(null);
  const [perfil, setPerfil] = useState<Perfil>();
  const [mios, setMios] = useState<Set<string>>(new Set());
  const [falla, setFalla] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [grande, setGrande] = useState<Foto | null>(null);

  const cargar = useCallback(async () => {
    setCargando(true); setFalla(false);
    try {
      const [f, p, m] = await Promise.all([pedirFotos(cuenta), cuenta ? pedirPerfil(cuenta) : undefined, misAleteos()]);
      setFotos(f); setPerfil(p); setMios(m);
    } catch { setFalla(true); }
    setCargando(false);
  }, [cuenta]);
  useEffect(() => { cargar(); }, [cargar]);

  const tocarCorazon = async (f: Foto) => {
    const si = !mios.has(f.id);
    const poner = (v: boolean, total: number) => {
      setMios((s) => { const n = new Set(s); if (v) n.add(f.id); else n.delete(f.id); return n; });
      setFotos((l) => l && l.map((x) => (x.id === f.id ? { ...x, aleteos: total } : x)));
    };
    poner(si, f.aleteos + (si ? 1 : -1));
    try { poner(si, await aletear(f.id, si)); } catch { poner(!si, f.aleteos); }
  };

  if (!fotos) {
    return (
      <View style={{ flex: 1, backgroundColor: color.fondo, justifyContent: 'center', padding: 24, gap: 16 }}>
        {falla ? <>
          <EstadoVacio tipo="durmiendo" titulo="Sin señal, el chucao duerme" texto="La Pajarera vuelve cuando haya internet. Lo que marques se guarda igual en tu teléfono." />
          <Boton texto="Probar de nuevo" onPress={cargar} />
        </> : <ActivityIndicator size="large" color={color.bosque} />}
      </View>
    );
  }
  return (
    <>
      <FlatList data={fotos} keyExtractor={(f) => f.id} style={{ flex: 1, backgroundColor: color.fondo }}
        contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 32, flexGrow: 1 }} refreshing={cargando} onRefresh={cargar}
        ListHeaderComponent={perfil ? <Cabecera p={perfil} total={fotos.reduce((n, f) => n + f.aleteos, 0)} /> : undefined}
        ListEmptyComponent={<EstadoVacio tipo="buscando" titulo="Todavía no hay fotos" texto="Pronto verás aquí las primeras." />}
        renderItem={({ item: f }) => <Tarjeta f={f} mio={mios.has(f.id)} conAutor={!cuenta} onCorazon={() => tocarCorazon(f)} onAbrir={() => setGrande(f)} />} />
      <Modal visible={!!grande} transparent={false} animationType="fade" onRequestClose={() => setGrande(null)}>
        {grande && (
          <View style={{ flex: 1, backgroundColor: '#0C1226' }}>
            <Image source={{ uri: urlFoto(grande, 'grande') }} placeholder={{ uri: urlFoto(grande, 'chica') }} placeholderContentFit="contain"
              style={{ flex: 1 }} contentFit="contain" accessibilityLabel={grande.ave_nombre} />
            <Fichita f={grande} alCerrar={() => setGrande(null)} />
          </View>
        )}
      </Modal>
    </>
  );
}

const CLARO = '#F4F1EA';
const enTexto = (f: Foto) => (f.lugar ? `${f.lugar}, ${f.region}` : f.region);

/** Lo que se lee al abrir una foto: ave, lugar, fecha y nota, con el paso a la ficha del ave y a dónde verla. */
function Fichita({ f, alCerrar }: { f: Foto; alCerrar: () => void }) {
  const ave = especie(f.ave);
  const [a, m, d] = f.tomada.split('-').map(Number);
  const ir = (ruta: `/${string}`) => { alCerrar(); router.push(ruta); };
  const conFicha = !!f.lugar_id && !!lugar(f.lugar_id);
  return (
    <ScrollView style={{ flexGrow: 0, maxHeight: '48%' }} contentContainerStyle={{ padding: 16, paddingBottom: 32, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 24, fontWeight: '800', color: '#C6E06A' }} accessibilityRole="header">{f.ave_nombre}</Text>
          {ave && <Text style={{ fontSize: 15, fontStyle: 'italic', color: CLARO }}>{ave.nombre_cientifico}</Text>}
        </View>
        <Pressable onPress={alCerrar} accessibilityRole="button" accessibilityLabel={tr('Cerrar')}
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="close" size={28} color={CLARO} />
        </Pressable>
      </View>
      <Dato icono="location-outline" texto={enTexto(f)} alTocar={conFicha ? () => ir(`/lugar/${f.lugar_id}`) : undefined} />
      <Dato icono="calendar-outline" texto={`${f.delicada ? '' : `${d} `}${mesMin(m - 1)} ${a}`} />
      <Dato icono="camera-outline" texto={`${f.autor}, @${f.instagram}`} />
      {!!f.nota && <Dato icono="create-outline" texto={f.nota} />}
      {f.delicada && <Text style={{ fontSize: 14, color: CLARO }}>Ave delicada: mostramos solo la región y el mes.</Text>}
      {ave && (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
          <Boton texto="Ficha del ave" onPress={() => ir(`/ave/${f.ave}`)} estilo={{ flex: 1 }} />
          <Boton texto="Dónde verla" onPress={() => ir(`/ave/${f.ave}?ver=donde`)} estilo={{ flex: 1 }} />
        </View>
      )}
    </ScrollView>
  );
}

function Dato({ icono, texto, alTocar }: { icono: keyof typeof Ionicons.glyphMap; texto: string; alTocar?: () => void }) {
  return (
    <Pressable disabled={!alTocar} onPress={alTocar} accessibilityRole={alTocar ? 'link' : 'text'}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: alTocar ? 44 : undefined }}>
      <Ionicons name={icono} size={20} color="#C6E06A" />
      <Text style={{ flex: 1, fontSize: 16, lineHeight: 22, color: CLARO, textDecorationLine: alTocar ? 'underline' : 'none' }}>{texto}</Text>
    </Pressable>
  );
}

function Cabecera({ p, total }: { p: Perfil; total: number }) {
  return (
    <View style={{ borderRadius: 20, padding: 18, gap: 8, backgroundColor: color.osc }}>
      <Text style={{ alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, overflow: 'hidden', backgroundColor: '#C6E06A', color: '#1E2B57', fontSize: 13, fontWeight: '800' }}>Fotógrafo Avistar</Text>
      <Text style={{ fontSize: 28, fontWeight: '800', color: '#FFFFFF' }} accessibilityRole="header">{p.nombre}</Text>
      <Text style={{ fontSize: 15, color: '#FFFFFF' }}>{`${p.comuna} · ${p.fotos} ${tr(p.fotos === 1 ? 'foto' : 'fotos')} · ${total} ♥`}</Text>
      {!!p.sobre && <Text style={{ fontSize: 16, lineHeight: 22, color: '#FFFFFF' }}>{p.sobre}</Text>}
      <Pressable onPress={() => { Linking.openURL(`https://www.instagram.com/${encodeURIComponent(p.instagram)}/`).catch(() => {}); }} accessibilityRole="link"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 }}>
        <Ionicons name="logo-instagram" size={20} color={color.acentoClaro} />
        <Text style={{ fontSize: 16, fontWeight: '800', color: color.acentoClaro }}>{`@${p.instagram}`}</Text>
      </Pressable>
    </View>
  );
}

function Tarjeta({ f, mio, conAutor, onCorazon, onAbrir }: { f: Foto; mio: boolean; conAutor: boolean; onCorazon: () => void; onAbrir: () => void }) {
  const chica = urlFoto(f, 'chica');
  return (
    <View style={{ borderRadius: 20, overflow: 'hidden', backgroundColor: color.tarjeta, borderWidth: 1, borderColor: color.borde }}>
      <Pressable onPress={onAbrir} accessibilityRole="button" accessibilityLabel={tr(`Ver ${f.ave_nombre} en grande`)}>
        <Image source={{ uri: chica }} recyclingKey={chica} contentFit="cover"
          style={{ width: '100%', aspectRatio: Math.max(0.7, f.ancho / f.alto), backgroundColor: color.borde }} />
      </Pressable>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 }}>
        <View style={{ flex: 1 }}>
          <Pressable disabled={!especie(f.ave)} onPress={() => router.push(`/ave/${f.ave}`)} accessibilityRole="button" accessibilityLabel={tr(`Ver ficha de ${f.ave_nombre}`)}>
            <Text style={{ fontSize: 19, fontWeight: '800', color: color.texto }}>{f.ave_nombre}</Text>
          </Pressable>
          {conAutor && (
            <Pressable onPress={() => router.push(`/fotografo/${f.instagram}`)} accessibilityRole="button" style={{ minHeight: 44, justifyContent: 'center' }}>
              <Text style={{ fontSize: 15, fontWeight: '700', color: color.bosque, textDecorationLine: 'underline' }}>{f.autor}</Text>
            </Pressable>
          )}
          <Text style={{ fontSize: 14, color: color.textoSuave }}>{enTexto(f)}</Text>
        </View>
        <Pressable onPress={onCorazon} accessibilityRole="button" accessibilityState={{ selected: mio }} accessibilityLabel={tr(`Aletear, ${f.aleteos} aleteos`)}
          style={{ minWidth: 72, minHeight: 48, paddingHorizontal: 14, borderRadius: 999, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
            backgroundColor: mio ? color.acento : 'transparent', borderWidth: 1.5, borderColor: mio ? color.acento : color.borde }}>
          <Ionicons name={mio ? 'heart' : 'heart-outline'} size={20} color={mio ? color.acentoTexto : color.texto} />
          <Text style={{ fontWeight: '800', color: mio ? color.acentoTexto : color.texto }}>{String(f.aleteos)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

// Lámina del álbum (decisión del equipo, 16 dic): ficha numerada con marco de álbum de fotos.
// Arriba "N° 094 Chucao" con margen fino. Por avistar: hueco punteado con la foto apagada, sin etiqueta encima.
// Vista: esquinas de foto y sello del parque con la fecha. De oído: sello azul punteado con oreja.
// Tu foto: reemplaza la nuestra y las esquinas son naranjas. Al tocarla se abre la ficha del ave.
import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useEstado } from '../almacen/Estado';
import { useMisFotos } from '../almacen/MisFotos';
import { especies, fuenteFoto, lugar, proporcionFoto } from '../datos';
import type { Especie } from '../datos/tipos';
import { color, temaActual } from '../tema';
import { Chucao } from './chucao/Chucao';
import { FotoAve } from './FotoAve';
import { FotoSinCorte } from './FotoSinCorte';
import { nombreCortoLugar } from './Papel';
import { Text } from './Texto';

const numero = new Map(especies.map((e, i) => [e.id, i + 1]));
const AZUL = '#2F4C8A';
const VERDE = '#2E6B3F';
const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** Esquina de álbum de fotos (triángulo) en una de las 4 puntas. */
export function Esquina({ pos, tam, c }: { pos: 'a' | 'b' | 'c' | 'd'; tam: number; c: string }) {
  const arriba = pos === 'a' || pos === 'b';
  const izq = pos === 'a' || pos === 'c';
  return (
    <View pointerEvents="none" style={{
      position: 'absolute', zIndex: 2, width: 0, height: 0, borderStyle: 'solid',
      ...(arriba ? { top: -2, borderTopWidth: tam, borderTopColor: c } : { bottom: -2, borderBottomWidth: tam, borderBottomColor: c }),
      ...(izq ? { left: -2, borderRightWidth: tam, borderRightColor: 'transparent' } : { right: -2, borderLeftWidth: tam, borderLeftColor: 'transparent' }),
    }} />
  );
}

/** Sello redondo girado: parque y fecha (vista) u oreja y "De oído". */
export function Sello({ oido, linea1, fecha, tam }: { oido: boolean; linea1: string; fecha: string; tam: number }) {
  // Colores fijos: el sello va sobre papel claro fijo, así que no sigue al plumaje (en Noche de cóndor se perdía).
  const c = oido ? AZUL : VERDE;
  const chico = tam < 60;
  const grande = tam >= 80;
  // Nombres largos ("Huerquehue") se achican en vez de cortarse a media palabra.
  const fs = chico ? 7.5 : grande ? Math.round(tam * 0.12) : 8.5;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', right: 5, bottom: 5, width: tam, height: tam, borderRadius: tam / 2,
      borderWidth: grande ? 4 : 2.5, borderColor: c, borderStyle: oido ? 'dashed' : 'solid', backgroundColor: 'rgba(255,255,255,0.86)',
      alignItems: 'center', justifyContent: 'center', padding: 3, transform: [{ rotate: '-14deg' }] }}>
      <Ionicons name={oido ? 'ear-outline' : 'eye-outline'} size={grande ? 22 : 14} color={c} />
      <Text style={{ fontSize: fs, fontWeight: '800', color: c, textAlign: 'center', lineHeight: fs + 1.5 }} numberOfLines={chico ? 1 : 2} adjustsFontSizeToFit minimumFontScale={0.7}>{linea1}</Text>
      <Text style={{ fontSize: fs, fontWeight: '800', color: c, textAlign: 'center', lineHeight: fs + 1.5 }}>{fecha}</Text>
    </View>
  );
}

/** Número de la lámina en el álbum ("094"). */
export const numeroLamina = (id: string) => String(numero.get(id) ?? 0).padStart(3, '0');

/** La misma lámina, grande, para compartir como postal: N° y nombre arriba, foto con esquinas y sello del parque,
 *  y abajo la marca y el crédito de la foto. Se lee como estampilla de colección, no como foto propia (crítica de Camila). */
export function LaminaPostal({ especie: e, lugarTexto, fecha, oido, miFoto, numeroAlbum }: {
  especie: Especie; lugarTexto: string; fecha: Date; oido: boolean; miFoto?: string; numeroAlbum: number;
}) {
  const n = numeroLamina(e.id);
  const esq = miFoto ? color.acento : color.osc;
  const f = `${fecha.getDate()} ${MESES_CORTOS[fecha.getMonth()]} ${fecha.getFullYear()}`;
  return (
    <View style={{ width: '100%', aspectRatio: 4 / 5, borderRadius: 10, borderWidth: 2, borderColor: color.osc, backgroundColor: '#FFFDF6', padding: 12, gap: 8 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: temaActual.id === 'noche' ? '#8A4A26' : color.tierra, fontVariant: ['tabular-nums'] }}>N° {n}</Text>
        <Text style={{ flex: 1, fontSize: 24, fontWeight: '800', lineHeight: 27, color: '#1E2B57' }} numberOfLines={2}>{e.nombre_comun}</Text>
      </View>
      <View style={{ flex: 1, padding: 6, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E3E2DA' }}>
        {miFoto ? <Image source={{ uri: miFoto }} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={`Tu foto de ${e.nombre_comun}`} />
          : fuenteFoto(e) ? <FotoSinCorte source={fuenteFoto(e)!} proporcion={proporcionFoto(e.id)} style={{ flex: 1 }} />
          : <View style={{ flex: 1 }}><FotoAve especie={e} vista={false} atenuar={false} alto={260} redondeo={0} /></View>}
        {(['a', 'b', 'c', 'd'] as const).map((p) => <Esquina key={p} pos={p} tam={18} c={esq} />)}
        <Sello oido={oido} linea1={oido ? 'De oído' : lugarTexto} fecha={`${fecha.getDate()} ${MESES_CORTOS[fecha.getMonth()]}`} tam={84} />
        {miFoto && (
          <View style={{ position: 'absolute', left: 10, top: 10, backgroundColor: color.acento, paddingHorizontal: 8, paddingVertical: 3, transform: [{ rotate: '-4deg' }] }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: color.acentoTexto }}>Mi foto</Text>
          </View>
        )}
      </View>
      {/* Pie: dónde y cuándo, y la marca (chucao + Avistar) para que la postal se reconozca al compartirla.
          Colores fijos: la postal es papel claro también en Noche de cóndor. */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontSize: 13, color: '#1E2B57' }} numberOfLines={1}>{oido ? 'La escuché' : 'La vi'} en {lugarTexto} · {f}</Text>
          <Text style={{ fontSize: 11, color: '#545A6B' }} numberOfLines={1}>Ave n° {numeroAlbum} de mi álbum</Text>
          <Text style={{ fontSize: 10, color: '#545A6B' }} numberOfLines={1}>
            {miFoto ? 'Foto: mía' : e.foto ? `Foto: ${e.foto.autor}, ${e.foto.licencia}` : ''}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }} accessible accessibilityLabel="Avistar">
          <Chucao tamano={34} borde="#FFFDF6" parpadea={false} />
          <Text style={{ fontSize: 17, fontWeight: '800', color: '#1E2B57' }}>Avistar</Text>
        </View>
      </View>
    </View>
  );
}

export function Lamina({ especie: e, alto: ALTO = 220 }: { especie: Especie; alto?: number }) {
  const { vistas, avistamientos } = useEstado();
  const miFoto = useMisFotos()[e.id];
  const vista = vistas.has(e.id);
  const mias = avistamientos.filter((a) => a.especie === e.id).sort((a, b) => a.fecha.localeCompare(b.fecha));
  // Solo escuchada (nunca vista): sello azul con oreja.
  const soloOida = vista && mias.every((a) => a.como === 'oi');
  const primera = mias.find((a) => (soloOida ? true : a.como !== 'oi')) ?? mias[0];
  const n = String(numero.get(e.id) ?? 0).padStart(3, '0');
  const l = primera?.lugar ? lugar(primera.lugar) : undefined;
  const dondeSello = soloOida ? 'De oído' : l ? nombreCortoLugar(l) : primera?.lugarTexto ?? 'Vista';
  const d = primera ? new Date(primera.fecha) : null;
  const fecha = d ? `${d.getDate()} ${MESES_CORTOS[d.getMonth()]}` : '';
  const altoFoto = ALTO - 50;
  const esq = miFoto ? color.acento : color.osc;
  const tamEsq = ALTO < 190 ? 11 : 14;
  return (
    <Pressable onPress={() => router.push(`/ave/${e.id}`)} accessibilityRole="button" accessibilityHint="Abre la ficha del ave"
      accessibilityLabel={`N° ${n}. ${e.nombre_comun}${vista ? (soloOida ? ', de oído' : `, vista${l ? ` en ${dondeSello}` : ''}`) : ', por avistar'}`}
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}>
      <View style={{ position: 'absolute', top: 3, left: 3, right: -3, bottom: -3, borderRadius: 8, backgroundColor: color.osc }} />
      <View style={{ height: ALTO, borderRadius: 8, borderWidth: 1.5, borderColor: color.osc, backgroundColor: color.tarjeta, padding: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, paddingHorizontal: 3, paddingBottom: 6, minHeight: 36 }}>
          <Text style={{ fontSize: 12, fontWeight: '800', color: color.tierra, fontVariant: ['tabular-nums'] }}>N° {n}</Text>
          <Text style={{ flex: 1, fontSize: 15, fontWeight: '800', lineHeight: 17, color: vista ? color.texto : color.textoSuave }} numberOfLines={2}>{e.nombre_comun}</Text>
        </View>
        <View style={{ flex: 1, padding: 5, backgroundColor: vista ? '#FFFFFF' : 'transparent',
          borderWidth: vista ? 1 : 2, borderColor: vista ? color.borde : color.riel, borderStyle: vista ? 'solid' : 'dashed' }}>
          {miFoto ? <Image source={{ uri: miFoto }} style={{ flex: 1 }} contentFit="cover" accessibilityLabel={`Tu foto de ${e.nombre_comun}`} />
            : <View style={{ flex: 1, opacity: vista ? 1 : 0.6 }}><FotoAve especie={e} vista={false} atenuar={!vista} alto={altoFoto - 12} redondeo={0} /></View>}
          {vista && (['a', 'b', 'c', 'd'] as const).map((p) => <Esquina key={p} pos={p} tam={tamEsq} c={esq} />)}
          {vista && <Sello oido={soloOida} linea1={dondeSello} fecha={fecha} tam={ALTO < 190 ? 56 : 64} />}
          {miFoto && (
            <View style={{ position: 'absolute', left: 8, top: 8, backgroundColor: color.acento, paddingHorizontal: 7, paddingVertical: 2, transform: [{ rotate: '-4deg' }] }}>
              <Text style={{ fontSize: 11, fontWeight: '800', color: color.acentoTexto }}>Tu foto</Text>
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
}

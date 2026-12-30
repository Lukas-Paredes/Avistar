// Créditos, licencias y privacidad (lo que antes estaba en Perfil).
import { Logo } from '../componentes/Marca';
import { useState } from 'react';
import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Text } from '../componentes/Texto';
import { useEstado } from '../almacen/Estado';
import { Boton, s, Seccion } from '../componentes/ui';
import { URL_LICENCIA_ODBL, URL_LICENCIAS, URL_PRIVACIDAD, URL_TERMINOS, URL_ZONAS_ODBL } from '../datos/contacto';
import { HAY_PAJARERA } from '../datos/galeria';
import { color } from '../tema';

const AVISO_COPERNICUS = 'produced using Copernicus WorldDEM-90 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.';

function Enlace({ texto, url }: { texto: string; url: string }) {
  return (
    <Pressable onPress={() => { Linking.openURL(url).catch(() => {}); }} accessibilityRole="link" style={{ minHeight: 48, justifyContent: 'center' }}>
      <Text style={[s.textoSuave, { color: color.bosque, textDecorationLine: 'underline' }]}>{texto}</Text>
    </Pressable>
  );
}

export default function Creditos() {
  const { avistamientos, borrarTodo } = useEstado();
  const [confirmar, setConfirmar] = useState(false);
  return (
    <ScrollView style={s.pantalla}>
      <View style={s.contenido}>
        <Seccion titulo="Tu privacidad">
          <Text style={s.texto}>Tus aves y tu ubicación quedan solo en este teléfono. No necesitas cuenta. Llevas {avistamientos.length} anotaciones.</Text>
          {HAY_PAJARERA && <Text style={s.textoSuave}>La Pajarera trae sus fotos de nuestro servidor. Si das un ♥, guardamos un número al azar que no dice quién eres.</Text>}
          <Text style={s.textoSuave}>El mapa necesita internet: OpenFreeMap recibe la zona que miras (si diste permiso de ubicación, parte cerca de ti), sin tu nombre ni tus aves. Los cantos de las aves más comunes vienen en la app; los demás se bajan de xeno-canto e iNaturalist.</Text>
          <Text style={s.textoSuave}>Si usas "Tengo una foto", la foto se mira dentro del teléfono, sin internet, y no se guarda (salvo que la pongas en tu lámina).</Text>
          <Enlace texto="Política de privacidad" url={URL_PRIVACIDAD} />
          <Enlace texto="Términos de uso" url={URL_TERMINOS} />
          {!confirmar ? (
            <Boton texto="Borrar mis anotaciones" secundario onPress={() => setConfirmar(true)} />
          ) : (
            <View style={{ gap: 8 }}>
              <Text style={s.texto}>¿Seguro? Esto no se puede deshacer.</Text>
              <Boton texto="Sí, borrar todo" onPress={() => { borrarTodo(); setConfirmar(false); }} />
              <Boton texto="Cancelar" secundario onPress={() => setConfirmar(false)} />
            </View>
          )}
        </Seccion>
        <Seccion titulo="Contacto">
          <Boton texto="Reportar un problema" secundario onPress={() => router.push('/reportar')} />
        </Seccion>
        <Seccion titulo="De dónde sale todo">
          <Text style={s.textoSuave}>Cada foto, canto y texto tiene su autor y licencia en el botón "Créditos" de su ficha. Todas las licencias permiten usarlos en esta app nombrando al autor (CC0, CC BY, CC BY-SA o datos oficiales de uso libre).</Text>
          <Text style={s.textoSuave}>Parques y reservas: Biblioteca del Congreso Nacional de Chile (Mapoteca SIIT), uso libre citando la fuente.</Text>
          <Text style={s.textoSuave}>Qué aves hay en cada lugar y mes: GBIF.org, registros CC0 y CC BY 4.0 (incluye eBird Observation Dataset).</Text>
          <Text style={s.textoSuave}>Lista de aves: GBIF, Ministerio del Medio Ambiente, Wikidata, Catalogue of Life e ITIS.</Text>
          <Text style={s.textoSuave}>Textos: Wikipedia en español, CC BY-SA 4.0.</Text>
          <Text style={s.textoSuave}>Nombres de las aves en inglés: IOC World Bird List (Gill, Donsker y Rasmussen), CC BY 3.0, y Wikidata (CC0).</Text>
          <Text style={s.textoSuave}>Fotos: Wikimedia Commons e iNaturalist (solo CC0, CC BY y CC BY-SA).</Text>
          <Text style={s.textoSuave}>Cantos: Wikimedia Commons, xeno-canto e iNaturalist (solo los que se pueden usar en una app comercial).</Text>
          <Text style={s.textoSuave}>Reconocer por foto (prueba): aprendió con miles de fotos de iNaturalist de cientos de personas (solo CC0 y CC BY; lista completa en las fuentes y licencias). Base ViT-S/16 de Google Research (Apache 2.0), motor LiteRT de Google (Apache 2.0).</Text>
          <Text style={s.textoSuave}>Reconocer por el canto: usa los pesos de BirdNET+ V3.0 (Lasseck, Eibl, Klinck y Kahl, 2026, doi.org/10.5281/zenodo.24362980), licencia Apache 2.0, recortados por Avistar a las aves de Chile. Avistar no es parte del proyecto BirdNET. Corre con ONNX Runtime (Microsoft, MIT). Canto de ejemplo: Alex Toledo, xeno-canto XC884167, CC BY-SA 4.0, recortado.</Text>
          <Text style={s.textoSuave}>Mapa: © colaboradores de OpenStreetMap (ODbL), vía OpenFreeMap; Natural Earth (dominio público). Motor: MapLibre GL (BSD-3).</Text>
          <Text style={s.textoSuave}>Humedales y zonas: © colaboradores de OpenStreetMap, Overture Maps Foundation. Esta base de datos tiene licencia ODbL 1.0: puedes bajarla y reutilizarla.</Text>
          <Enlace texto="Bajar los datos de humedales y zonas" url={URL_ZONAS_ODBL} />
          <Enlace texto="Leer la licencia ODbL" url={URL_LICENCIA_ODBL} />
          {/* Aviso que pide la licencia Copernicus DEM cuando los datos se modifican (aquí: sombreado). El original va en inglés. */}
          <Text style={s.textoSuave}>Relieve: {AVISO_COPERNICUS}</Text>
          <Text style={s.textoSuave}>Las organizaciones a cargo del programa Copernicus, por ley o por delegación, no asumen ninguna responsabilidad por el uso del Copernicus WorldDEM-90.</Text>
          <Text style={[s.textoSuave, { color: color.textoSuave }]}>Sonidos de la app (los silbidos del ¡Pah!, juegos y misiones): hechos por Avistar desde cero, sin grabaciones de nadie (CC0).</Text>
          <Text style={s.textoSuave}>El chucao, el logo, el ícono, la entrada de títeres y los dibujos: dibujados para Avistar desde cero, sin usar imágenes de nadie más.</Text>
          <Text style={s.textoSuave}>Letras: Dosis (títulos) y Figtree (texto), de Google Fonts, licencia SIL Open Font License 1.1.</Text>
          <Enlace texto="Ver la lista completa de fuentes y licencias" url={URL_LICENCIAS} />
        </Seccion>
        <View style={{ alignItems: 'center', paddingVertical: 8 }}><Logo alto={24} /></View>
      </View>
    </ScrollView>
  );
}

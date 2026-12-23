// Créditos, licencias y privacidad (lo que antes estaba en Perfil).
import { Logo } from '../componentes/Marca';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Text } from '../componentes/Texto';
import { useEstado } from '../almacen/Estado';
import { Boton, s, Seccion } from '../componentes/ui';
import { color } from '../tema';

export default function Creditos() {
  const { avistamientos, borrarTodo } = useEstado();
  const [confirmar, setConfirmar] = useState(false);
  return (
    <ScrollView style={s.pantalla}>
      <View style={s.contenido}>
        <Seccion titulo="Tu privacidad">
          <Text style={s.texto}>Tus aves y tu ubicación quedan solo en este teléfono. No hay cuentas ni servidor. Llevas {avistamientos.length} anotaciones.</Text>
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
        <Seccion titulo="De dónde sale todo">
          <Text style={s.textoSuave}>Cada foto, canto y texto tiene su autor y licencia en el botón "Créditos" de su ficha. Todas las licencias permiten usarlos en esta app nombrando al autor (CC0, CC BY, CC BY-SA o datos oficiales de uso libre).</Text>
          <Text style={s.textoSuave}>Parques y reservas: Biblioteca del Congreso Nacional de Chile (Mapoteca SIIT), uso libre citando la fuente.</Text>
          <Text style={s.textoSuave}>Qué aves hay en cada lugar y mes: GBIF.org, registros CC0 y CC BY 4.0 (incluye eBird Observation Dataset).</Text>
          <Text style={s.textoSuave}>Lista de aves: GBIF, Ministerio del Medio Ambiente, Wikidata, Catalogue of Life e ITIS.</Text>
          <Text style={s.textoSuave}>Textos: Wikipedia en español, CC BY-SA 4.0.</Text>
          <Text style={s.textoSuave}>Nombres de las aves en inglés: IOC World Bird List (Gill, Donsker y Rasmussen), CC BY 3.0, y Wikidata (CC0).</Text>
          <Text style={s.textoSuave}>Fotos: Wikimedia Commons e iNaturalist (solo CC0, CC BY y CC BY-SA).</Text>
          <Text style={s.textoSuave}>Cantos: Wikimedia Commons, xeno-canto e iNaturalist (solo los que se pueden usar en una app comercial).</Text>
          <Text style={s.textoSuave}>Reconocer por el canto: usa los pesos de BirdNET+ V3.0 (Lasseck, Eibl, Klinck y Kahl, 2026, doi.org/10.5281/zenodo.24362980), licencia Apache 2.0, recortados por Avistar a las aves de Chile. Avistar no es parte del proyecto BirdNET. Corre con ONNX Runtime (Microsoft, MIT). Canto de ejemplo: Alex Toledo, xeno-canto XC884167, CC BY-SA 4.0, recortado.</Text>
          <Text style={s.textoSuave}>Mapa: © OpenStreetMap (ODbL) vía OpenFreeMap; Natural Earth (dominio público); relieve Copernicus DEM. Motor: MapLibre GL (BSD-3).</Text>
          <Text style={[s.textoSuave, { color: color.textoSuave }]}>Sonidos de la app (los silbidos del ¡Pah!, juegos y misiones): hechos por Avistar desde cero, sin grabaciones de nadie (CC0). La lista completa de fuentes va con cada versión de la app.</Text>
          <Text style={s.textoSuave}>El chucao, el logo, el ícono, la entrada de títeres y los dibujos: dibujados para Avistar desde cero, sin usar imágenes de nadie más.</Text>
          <Text style={s.textoSuave}>Letras: Dosis (títulos) y Figtree (texto), de Google Fonts, licencia SIL Open Font License 1.1.</Text>
        </Seccion>
        <View style={{ alignItems: 'center', paddingVertical: 8 }}><Logo alto={24} /></View>
      </View>
    </ScrollView>
  );
}

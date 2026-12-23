// Perfil de un fotógrafo de La Pajarera.
import { useLocalSearchParams } from 'expo-router';
import { Galeria } from '../../componentes/Galeria';

export default function Fotografo() {
  const { cuenta } = useLocalSearchParams<{ cuenta: string }>();
  return <Galeria cuenta={cuenta} />;
}

import { Redirect, useLocalSearchParams } from 'expo-router';

/*
  Eski kategori adresi. Webdeki gibi tek Fırsatlar ekranı var ve kategori
  onun süzgeci; paylaşılmış bağlantı aynı listeyi açsın diye yönlendiriyor
  (karşılıklar: firsat-suzgeci.ts · adresSuzgeci).
*/
export default function EskiKategoriAdresi() {
  const { kategori } = useLocalSearchParams<{ kategori: string }>();
  return <Redirect href={{ pathname: '/firsatlar', params: { kategori: String(kategori ?? '') } }} />;
}

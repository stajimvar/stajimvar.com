import { Redirect, useLocalSearchParams } from 'expo-router';

/*
  Konu webde ayrı sayfa değil, Rehber sayfasının seçimi (?konu=). Bu adres
  daha önce paylaşılmış bağlantılar için duruyor ve aynı konuyu seçili açıyor.
*/
export default function EskiKonuAdresi() {
  const { konu } = useLocalSearchParams<{ konu: string }>();
  return <Redirect href={{ pathname: '/rehber', params: { konu: String(konu ?? '') } }} />;
}

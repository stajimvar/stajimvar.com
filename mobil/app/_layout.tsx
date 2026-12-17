import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';
import { ayarOku } from '../src/veri/istemci';
import { renk } from '../src/tema/renkler';
import { HataEkrani } from '../src/bilesenler/HataEkrani';

/*
  Uygulama geneli hata sınırı (mobil Y6): expo-router kök düzenden export
  edilen ErrorBoundary'yi tüm rotaların çevresine sarıyor; tek sınır
  sekmeleri de kapsadığı için (sekmeler)/_layout ayrıca export etmiyor.
*/
export const ErrorBoundary = HataEkrani;

/*
  AYAR KAPISI (mobil B2b): bağlantı ayarı onaylı değilse (yabancı adres,
  servis anahtarı, yayında yerel adres) uygulama hiçbir ekranı açmaz.
  Hata metni sabit ve Türkçe; ayarın kendisi gösterilmez.
*/
function ayarGecerliMi(): boolean {
  try {
    ayarOku();
    return true;
  } catch {
    return false;
  }
}

export default function KokDuzen() {
  if (!ayarGecerliMi()) {
    return (
      <View style={s.hata}>
        <Text style={s.hataBaslik}>Uygulama açılamadı</Text>
        <Text style={s.hataMetin}>Bağlantı yapılandırması geçersiz. Lütfen uygulamayı güncelleyin.</Text>
      </View>
    );
  }
  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: renk.zemin } }} />
    </>
  );
}

const s = StyleSheet.create({
  hata: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: renk.zemin },
  hataBaslik: { fontSize: 20, fontWeight: '700', color: renk.metin },
  hataMetin: { marginTop: 8, fontSize: 15, color: renk.ikincil, textAlign: 'center' },
});

import { router, type ErrorBoundaryProps } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { renk } from '../tema/renkler';

/*
  HATA SINIRI EKRANI (mobil Y6): render sırasında fırlayan bir JS hatası
  (ör. beklenmeyen null) önceden tüm uygulamayı beyaz ekrana düşürüyordu.
  expo-router kök düzenden export edilen ErrorBoundary'yi bu bileşenle
  çiziyor. Ağ/sunucu hataları burada değil; onlar ekranların kendi
  BaglantiHatasi akışında kalır.
*/

/*
  Hata ayrıntısı yalnız geliştirmede gösterilir. Üretimde ham hata metni
  kullanıcı verisi (ad, e-posta, sunucu yanıtı) taşıyabilir ve yığın izi
  kullanıcıya bir şey anlatmaz; o yüzden üretimde null döner.
  Saf fonksiyon: __DEV__ dalı testte iki değerle denenebilsin diye
  parametre olarak alınıyor.
*/
export function gelistirmeAyrintisi(hata: Error, gelistirme: boolean): string | null {
  if (!gelistirme) return null;
  return `${hata.name}: ${hata.message}`;
}

export function HataEkrani({ error, retry }: ErrorBoundaryProps) {
  /*
    Günlük yalnız console.error. Ek hata servisi (Sentry vb.) bilerek yok:
    yerel çökmeleri Play Console vitals zaten topluyor, JS hataları için
    yeni paket ve yeni bir veri işleyen eklemek ayrı bir karar.
  */
  useEffect(() => {
    console.error(error);
  }, [error]);

  const ayrinti = gelistirmeAyrintisi(error, __DEV__);

  /*
    Önce ana sayfaya yönlen, sonra sınırı sıfırla: tersi hatalı ekranı
    yeniden çizer ve aynı hata hemen tekrar fırlar.
  */
  const anaSayfayaDon = () => {
    router.replace('/');
    void retry();
  };

  return (
    <View style={s.kutu}>
      <Text accessibilityRole="header" style={s.baslik}>Bir şeyler ters gitti.</Text>
      <Text style={s.metin}>Bu ekranı yeniden yüklemeyi dene.</Text>
      <Pressable accessibilityRole="button" onPress={() => void retry()} style={s.dugme}>
        <Text style={s.dugmeMetni}>Yeniden dene</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={anaSayfayaDon} style={s.ikincilDugme}>
        <Text style={s.ikincilDugmeMetni}>Ana sayfaya dön</Text>
      </Pressable>
      {ayrinti !== null ? (
        <ScrollView style={s.ayrintiKutu}>
          <Text selectable style={s.ayrinti}>{ayrinti}</Text>
        </ScrollView>
      ) : null}
    </View>
  );
}

const s = StyleSheet.create({
  kutu: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 16, backgroundColor: renk.zemin },
  baslik: { fontSize: 20, fontWeight: '700', color: renk.metin, textAlign: 'center' },
  metin: { fontSize: 16, color: renk.ikincil, textAlign: 'center' },
  dugme: { minHeight: 48, paddingHorizontal: 24, borderRadius: 12, backgroundColor: renk.vurgu, justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikincilDugme: { minHeight: 48, paddingHorizontal: 24, borderRadius: 12, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey, justifyContent: 'center' },
  ikincilDugmeMetni: { color: renk.vurgu, fontSize: 16, fontWeight: '700' },
  ayrintiKutu: { maxHeight: 160, alignSelf: 'stretch' },
  ayrinti: { fontSize: 12, color: renk.soluk },
});

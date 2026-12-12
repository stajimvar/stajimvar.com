import { Stack } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { sifreSifirlamaIste } from '../src/veri/hesap';
import { Alan, BASLIK, s } from '../src/bilesenler/HesapFormu';

/*
  ŞİFRE SIFIRLAMA İSTEĞİ (mobil B4-1): bağlantı e-postayla gelir ve web'deki
  /sifre-yenile sayfasını açar; yeni şifre orada belirlenir, sonra
  uygulamadan giriş yapılır. Var olmayan e-postada da aynı yanıt verilir
  (hesap varlığı sızdırılmaz; Supabase davranışı).
*/
export default function SifreSifirla() {
  const [eposta, setEposta] = useState('');
  const [hata, setHata] = useState<string | null>(null);
  const [gonderildi, setGonderildi] = useState(false);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const gonder = async () => {
    if (gonderiliyor) return;
    setHata(null);
    setGonderiliyor(true);
    try {
      await sifreSifirlamaIste(eposta);
      setGonderildi(true);
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Bir sorun oluştu. Lütfen tekrar dene.');
    } finally {
      setGonderiliyor(false);
    }
  };

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Şifremi unuttum')} />
      <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
        {gonderildi ? (
          <View style={s.bilgi}>
            <Text style={yazi.bolumBasligi}>E-postanı kontrol et</Text>
            <Text style={yazi.govde}>
              Bu adrese kayıtlı bir hesap varsa şifre yenileme bağlantısı gönderildi. Bağlantı stajimvar.com'da açılır; yeni şifreni orada belirleyip buradan giriş yapabilirsin.
            </Text>
          </View>
        ) : (
          <>
            <Text style={yazi.govde}>Hesabının e-posta adresini yaz; şifre yenileme bağlantısı gönderelim.</Text>
            <Alan etiket="E-posta" deger={eposta} degis={setEposta} klavye="email-address" otomatik="email" onSubmit={gonder} />
            {hata ? <Text style={s.hata} accessibilityLiveRegion="polite">{hata}</Text> : null}
            <Pressable accessibilityRole="button" onPress={gonder} disabled={gonderiliyor} style={({ pressed }) => [s.dugme, (pressed || gonderiliyor) && s.basili]}>
              {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.dugmeMetni}>Bağlantı gönder</Text>}
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

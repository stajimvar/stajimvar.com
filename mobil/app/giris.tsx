import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Alan, BASLIK, s } from '../src/bilesenler/HesapFormu';
import { UYE_GIRISI_ACIK, UYELIK_YENILENIYOR } from '../src/ortak/ortak';
import { yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { girisEksigi, girisYap } from '../src/veri/hesap';

/*
  GİRİŞ (mobil B4-1): e-posta ve şifre, web'le aynı Supabase hesabı.
  `don=1` ile açıldıysa (üyelik ekranından) giriş sonrası geri döner;
  yoksa sekmelere geçer. Hata metni web'in Türkçe çevirisi.
*/
export default function GirisEkrani() {
  const { don } = useLocalSearchParams<{ don?: string }>();
  const [eposta, setEposta] = useState('');
  const [sifre, setSifre] = useState('');
  const [hata, setHata] = useState<string | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const gonder = async () => {
    if (gonderiliyor) return;
    const eksik = girisEksigi(eposta, sifre);
    setHata(eksik);
    if (eksik) return;
    setGonderiliyor(true);
    try {
      await girisYap(eposta, sifre);
      if (don === '1' && router.canGoBack()) router.back();
      else router.replace('/(sekmeler)');
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Bir sorun oluştu. Lütfen tekrar dene.');
    } finally {
      setGonderiliyor(false);
    }
  };

  /* Üye girişi kapalı (src/lib/acik-site). */
  if (!UYE_GIRISI_ACIK) {
    return (
      <View style={s.sayfa}>
        <Stack.Screen options={BASLIK('Üyelik')} />
        <View style={s.icerik}>
          <View style={s.bilgi}>
            <Text style={yazi.bolumBasligi}>{UYELIK_YENILENIYOR.baslik}</Text>
            <Text style={yazi.govde}>{UYELIK_YENILENIYOR.ogrenci}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.replace('/(sekmeler)')} style={s.dugme}>
            <Text style={s.dugmeMetni}>İlanlara dön</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.sayfa} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={BASLIK('Giriş yap')} />
      <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
        <Text style={yazi.ekranBasligi}>Hesabına giriş yap</Text>
        <Alan etiket="E-posta" deger={eposta} degis={setEposta} klavye="email-address" otomatik="email" />
        <Alan etiket="Şifre" deger={sifre} degis={setSifre} gizli otomatik="password" onSubmit={gonder} />
        {hata ? <Text style={s.hata} accessibilityLiveRegion="polite">{hata}</Text> : null}
        <Pressable accessibilityRole="button" onPress={gonder} disabled={gonderiliyor} style={({ pressed }) => [s.dugme, (pressed || gonderiliyor) && s.basili]}>
          {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.dugmeMetni}>Giriş yap</Text>}
        </Pressable>
        <Pressable accessibilityRole="link" onPress={() => router.push('/sifre-sifirla')} hitSlop={8}>
          <Text style={s.baglanti}>Şifremi unuttum</Text>
        </Pressable>
        <View style={s.alt}>
          <Text style={yazi.ikincil}>Hesabın yok mu?</Text>
          <Pressable accessibilityRole="link" onPress={() => router.replace({ pathname: '/kayit', params: don ? { don } : {} })} hitSlop={8}>
            <Text style={s.baglanti}>Kayıt ol</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

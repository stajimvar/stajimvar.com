import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { ESLESME_RIZA_METNI, UYELIK_YENILENIYOR, YENI_UYELIK_ACIK } from '../src/ortak/ortak';
import { yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { kayitOl, type KayitSonucu } from '../src/veri/hesap';
import { SITE_ADRESI } from '../src/veri/ilan-bicimi';
import { Alan, BASLIK, s } from '../src/bilesenler/HesapFormu';

/*
  ÖĞRENCİ KAYDI (mobil B4-1): web'deki öğrenci kaydıyla aynı.
  · Meta veri (KVKK damgası dahil) ortak modülden; rol tetikleyicide 'student'.
  · Aydınlatma ve kullanım koşulları metni web'deki cümleyle aynı; ayrıntı
    web sayfalarında açılır. Bülten izni isteğe bağlı, metni ortak.
  · E-posta doğrulaması açıksa oturum açılmaz; doğrulama bağlantısı web'e gider.
  · Kayıtlı e-postada "hesabın oluşturuldu" denmez (kayitSonucu).
*/
export default function KayitEkrani() {
  const { don } = useLocalSearchParams<{ don?: string }>();
  const [ad, setAd] = useState('');
  const [eposta, setEposta] = useState('');
  const [sifre, setSifre] = useState('');
  const [izin, setIzin] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [sonuc, setSonuc] = useState<KayitSonucu | null>(null);
  const [gonderiliyor, setGonderiliyor] = useState(false);

  const gonder = async () => {
    if (gonderiliyor) return;
    setHata(null);
    setGonderiliyor(true);
    try {
      const r = await kayitOl({ ad, eposta, sifre, pazarlamaIzni: izin });
      if (!r.dogrulamaGerekli && !r.mevcutHesapMesaji) {
        if (don === '1' && router.canGoBack()) router.back();
        else router.replace('/(sekmeler)');
        return;
      }
      setSonuc(r);
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Bir sorun oluştu. Lütfen tekrar dene.');
    } finally {
      setGonderiliyor(false);
    }
  };

  /* Yeni üyelik kapalı (src/lib/acik-site); giriş açık. */
  if (!YENI_UYELIK_ACIK) {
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

  if (sonuc) {
    return (
      <View style={s.sayfa}>
        <Stack.Screen options={BASLIK('Kayıt ol')} />
        <View style={s.icerik}>
          <View style={s.bilgi}>
            <Text style={yazi.bolumBasligi}>{sonuc.mevcutHesapMesaji ? 'Bu e-posta zaten kayıtlı' : 'E-postanı doğrula'}</Text>
            <Text style={yazi.govde}>
              {sonuc.mevcutHesapMesaji ?? 'Hesabın oluşturuldu. E-posta adresine gelen bağlantıyla hesabını doğrula, ardından giriş yap.'}
            </Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => router.replace({ pathname: '/giris', params: don ? { don } : {} })} style={s.dugme}>
            <Text style={s.dugmeMetni}>Giriş ekranına git</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={s.sayfa} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={BASLIK('Kayıt ol')} />
      <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
        <Text style={yazi.ekranBasligi}>Öğrenci hesabı oluştur</Text>
        <Alan etiket="Ad soyad" deger={ad} degis={setAd} otomatik="name" />
        <Alan etiket="E-posta" deger={eposta} degis={setEposta} klavye="email-address" otomatik="email" />
        <Alan etiket="Şifre (en az 8 karakter, harf ve rakam)" deger={sifre} degis={setSifre} gizli otomatik="new-password" />
        <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <Switch value={izin} onValueChange={setIzin} trackColor={{ true: renk.vurgu, false: renk.kenar }} accessibilityLabel={ESLESME_RIZA_METNI} />
          <Text style={[yazi.ikincil, { flex: 1 }]}>{ESLESME_RIZA_METNI}.</Text>
        </View>
        <Text style={yazi.kucuk}>
          Hesap oluşturduğunda kişisel verilerin, staj ilanlarını eşleştirebilmek için işlenir. Ayrıntısı{' '}
          <Text style={s.metinIciBaglanti} onPress={() => Linking.openURL(`${SITE_ADRESI}/kvkk-aydinlatma-metni`)}>aydınlatma metninde</Text>.
          {' '}Bilgilerin, sen başvuru sırasında ayrıca izin vermeden hiçbir şirketle paylaşılmaz; iletişim bilgilerin ise ancak bir teklifi kabul edersen açılır.
          {' '}Hesap açarak{' '}
          <Text style={s.metinIciBaglanti} onPress={() => Linking.openURL(`${SITE_ADRESI}/kullanim-kosullari`)}>kullanım koşullarını</Text> kabul etmiş olursun.
        </Text>
        {hata ? <Text style={s.hata} accessibilityLiveRegion="polite">{hata}</Text> : null}
        <Pressable accessibilityRole="button" onPress={gonder} disabled={gonderiliyor} style={({ pressed }) => [s.dugme, (pressed || gonderiliyor) && s.basili]}>
          {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.dugmeMetni}>Hesap oluştur</Text>}
        </Pressable>
        <View style={s.alt}>
          <Text style={yazi.ikincil}>Hesabın var mı?</Text>
          <Pressable accessibilityRole="link" onPress={() => router.replace({ pathname: '/giris', params: don ? { don } : {} })} hitSlop={8}>
            <Text style={s.baglanti}>Giriş yap</Text>
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

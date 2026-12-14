import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ProfilKarti } from '../../src/bilesenler/ProfilKarti';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { ProfilBaglantisi } from '../../src/bilesenler/ProfilBaglantisi';
import { cikisYap, useOturum } from '../../src/veri/hesap';

/*
  PROFİL (mobil B4-1/B4-2): hesap ve profil kartı (temel bilgiler, CV
  durumu), çıkış ve en altta Hesabımı sil (Y1). Şirket/yönetici hesabında işveren paneli web'de;
  yetki yalnız RLS'te, bu ekran yalnız yönlendirir.
*/
export default function ProfilSekmesi() {
  const oturum = useOturum();
  const [cikiliyor, setCikiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  if (oturum.durum === 'yukleniyor') {
    return (
      <View style={s.orta}>
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }

  if (oturum.durum === 'misafir') {
    return (
      <ScrollView contentContainerStyle={s.icerik}>
        <Text style={yazi.ekranBasligi}>Hesabın</Text>
        <Text style={yazi.govde}>Başvurularını takip etmek ve ilan kaydetmek için giriş yap ya da ücretsiz hesap oluştur.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.anaDugme}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/kayit')} style={s.ikinciDugme}>
          <Text style={s.ikinciDugmeMetni}>Kayıt ol</Text>
        </Pressable>
      </ScrollView>
    );
  }

  const cik = async () => {
    setHata(null);
    setCikiliyor(true);
    try {
      await cikisYap();
      router.replace('/hosgeldin');
    } catch (e) {
      setHata(e instanceof Error ? e.message : 'Bir sorun oluştu. Lütfen tekrar dene.');
      setCikiliyor(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.icerik}>
      <ProfilKarti kullaniciId={oturum.kullaniciId} eposta={oturum.eposta} />
      {oturum.rol === 'company' || oturum.rol === 'admin' ? (
        <View style={s.bilgi}>
          <Text style={yazi.govde}>İşveren ve yönetim paneli şu an yalnız stajimvar.com'da.</Text>
        </View>
      ) : null}
      <ProfilBaglantisi metin="Kaydedilen ilanlar" hedef="/kaydedilenler" />
      <ProfilBaglantisi metin="Kaydedilen fırsatlar" hedef="/kaydedilen-firsatlar" />
      <ProfilBaglantisi metin="Kaydedilen gönderiler" hedef="/kaydedilen-paylasimlar" />
      {hata ? <Text style={s.hata}>{hata}</Text> : null}
      <ProfilBaglantisi metin="Başvurularım" hedef="/basvurularim" />
      <ProfilBaglantisi metin="Engellediklerim" hedef="/engellediklerim" />
      <Pressable accessibilityRole="button" onPress={cik} disabled={cikiliyor} style={({ pressed }) => [s.ikinciDugme, (pressed || cikiliyor) && s.basili]}>
        {cikiliyor ? <ActivityIndicator color={renk.vurgu} /> : <Text style={s.ikinciDugmeMetni}>Çıkış yap</Text>}
      </Pressable>
      {/* Web'deki gibi soluk bir yazı bağlantısı: aranınca bulunur, gezinirken göze batmaz. */}
      <Pressable accessibilityRole="link" onPress={() => router.push('/hesap-sil')} style={s.silBaglantisi}>
        <Text style={s.silBaglantisiMetni}>Hesabımı sil</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  icerik: { padding: bosluk.xl, gap: bosluk.l, backgroundColor: renk.zemin, flexGrow: 1 },
  bilgi: { backgroundColor: renk.vurguZemin, borderRadius: kose.m, padding: bosluk.l },
  hata: { color: '#B91C1C', fontSize: 14 },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikinciDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  ikinciDugmeMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },
  basili: { opacity: 0.8 },
  silBaglantisi: { minHeight: 44, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: bosluk.l },
  silBaglantisiMetni: { color: '#B91C1C', fontSize: 14, fontWeight: '600' },
});

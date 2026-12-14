import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ProfilKarti } from '../../src/bilesenler/ProfilKarti';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { ProfilBaglantisi } from '../../src/bilesenler/ProfilBaglantisi';
import { cikisYap, useOturum } from '../../src/veri/hesap';
import { SITE_ADRESI } from '../../src/veri/ilan-bicimi';

/*
  PROFİL (mobil B4-1/B4-2, v2 tasarımı): yukarıdan aşağı açık mavi başlık
  kartı (baş harf, ad, rol, e-posta, eğitim, şehir, Profili Düzenle,
  öğrencide tamamlama yüzdesi), CV'm kartı, bölüm satırları, Hesap
  Ayarları (web'e), Çıkış Yap ve en altta Hesabımı sil (Y1).
  Şirket/yönetici hesabında işveren paneli web'de; bilgi başlık kartında.
  Yetki yalnız RLS'te, bu ekran yalnız yönlendirir.
  Referans görseldeki istatistik şeridi (Başvuru/Kaydedilen/Mesaj/Takipçi),
  Bildirimler ve Yardım satırları bilerek yok: takipçi modeli yok, sayılar
  ek sorgu ister, bildirim zili zaten üst başlıkta, yardım ekranı yok.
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
        <View style={s.misafir}>
          <Text style={yazi.ekranBasligi}>Hesabın</Text>
          <Text style={yazi.govde}>Başvurularını takip etmek ve ilan kaydetmek için giriş yap ya da ücretsiz hesap oluştur.</Text>
        </View>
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
      <ProfilKarti kullaniciId={oturum.kullaniciId} eposta={oturum.eposta} rol={oturum.rol} yedekAd={oturum.ad} />
      <ProfilBaglantisi metin="Başvurularım" hedef="/basvurularim" simge="briefcase-outline" aciklama="Yaptığın başvuruları takip et" />
      <ProfilBaglantisi metin="Kaydedilen İlanlar" hedef="/kaydedilenler" simge="bookmark-outline" aciklama="Kaydettiğin staj ve iş ilanları" />
      <ProfilBaglantisi metin="Kaydedilen Fırsatlar" hedef="/kaydedilen-firsatlar" simge="ribbon-outline" aciklama="Kaydettiğin burs ve fırsatlar" />
      <ProfilBaglantisi metin="Kaydedilen Gönderiler" hedef="/kaydedilen-paylasimlar" simge="albums-outline" aciklama="Toplulukta kaydettiğin paylaşımlar" />
      <ProfilBaglantisi metin="Engellediklerim" hedef="/engellediklerim" simge="ban-outline" aciklama="Engellediğin hesapları gör, engeli kaldır" />
      {/*
        Mobilde ayar ekranı yok ve ayrı bir ayar sistemi kurulmadı: satır web
        profilini açar (ana sayfadaki ilerleme satırıyla aynı adres). Dışarı
        açıldığı simgeden (open-outline) ve açıklamadan belli.
      */}
      <ProfilBaglantisi metin="Hesap Ayarları" webAdresi={`${SITE_ADRESI}/profil`} simge="settings-outline" aciklama="stajimvar.com'da açılır" />
      {hata ? <Text style={s.hata}>{hata}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: cikiliyor, disabled: cikiliyor }}
        onPress={cik}
        disabled={cikiliyor}
        style={({ pressed }) => [s.cikis, (pressed || cikiliyor) && s.basili]}
      >
        <View style={s.cikisSimge}>
          {cikiliyor ? <ActivityIndicator color={KIRMIZI} /> : <Ionicons name="log-out-outline" size={22} color={KIRMIZI} />}
        </View>
        <Text style={s.cikisMetni}>Çıkış Yap</Text>
      </Pressable>
      {/* Web'deki gibi soluk bir yazı bağlantısı: aranınca bulunur, gezinirken göze batmaz. */}
      <Pressable accessibilityRole="link" onPress={() => router.push('/hesap-sil')} style={s.silBaglantisi}>
        <Text style={s.silBaglantisiMetni}>Hesabımı sil</Text>
      </Pressable>
    </ScrollView>
  );
}

/* Ekranın önceki hata/silme kırmızısı (web'in red-700'ü); yeni renk belirteci eklenmedi. */
const KIRMIZI = '#B91C1C';

const s = StyleSheet.create({
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  /*
    Yatay boşluk 16 (önceden 24): 360 dp'de satır kartında metne hesapla
    206 dp kalıyor (360 − 2×16 kenar − 2 çerçeve − 2×16 iç − 44 simge −
    2×12 ara − 20 yön simgesi); 24'le 190 dp olurdu. Cihazda ölçülmedi.
  */
  icerik: { padding: bosluk.l, gap: bosluk.m, backgroundColor: renk.zemin, flexGrow: 1 },
  misafir: { backgroundColor: renk.vurguZemin, borderRadius: kose.l, padding: bosluk.l, gap: bosluk.s },
  hata: { color: KIRMIZI, fontSize: 14 },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikinciDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  ikinciDugmeMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },
  cikis: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    backgroundColor: renk.yuzey,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.kenar,
    paddingHorizontal: bosluk.l,
    paddingVertical: bosluk.s,
    marginTop: bosluk.s,
  },
  cikisSimge: { width: 44, height: 44, borderRadius: kose.m, backgroundColor: '#FEF2F2', alignItems: 'center', justifyContent: 'center' },
  cikisMetni: { color: KIRMIZI, fontSize: 16, fontWeight: '700' },
  basili: { opacity: 0.8 },
  silBaglantisi: { minHeight: 44, alignSelf: 'center', justifyContent: 'center', paddingHorizontal: bosluk.l },
  silBaglantisiMetni: { color: KIRMIZI, fontSize: 14, fontWeight: '600' },
});

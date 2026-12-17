import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AyarGrubu, AyarSatiri, KIRMIZI } from '../src/bilesenler/AyarSatiri';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { cikisYap, useOturum } from '../src/veri/hesap';
import { SITE_ADRESI } from '../src/veri/ilan-bicimi';
import { ogrenciSatiriVarMi, ogrenciSatirlariGorunur } from '../src/veri/profil-ozeti';

/*
  HESAP VE AYARLAR (Profil v3/v4) — Profil başlığındaki dişli düğmesinden tam
  ekran (modal). Profil sekmesindeki eski satır kartları (Başvurularım …
  Çıkış Yap, Hesabımı sil) buraya taşındı; hiçbiri kaybolmadı.

  HER SATIRIN HEDEFİ GERÇEK (AyarSatiri'nin dört türü):
  · Mobilde ekranı olan → uygulama içi.
  · Mobilde ekranı yok ama web'de düzenleme yeri var → web'e dış bağlantı.
    Eğitim, İlgi Alanları ve Hakkımda'nın düzenleyicisi web'in birleşik CV
    ekranında (ProfilDuzenleme, DilVeYetenek, KisiselBilgiler); /profil
    sahibini oraya götürüyor. Çalışma Tercihleri 14 Aralık 2026'dan beri
    uygulama içi (calisma-tercihleri.tsx → tercihler/[tur].tsx): web'le
    aynı sütunlara yazıyor, öğrenci siteye gönderilmiyor.
  · İkisinde de yok → "Yakında", dokunulamaz. Tek örnek Gizlilik ve
    Güvenlik: /gizlilik bir POLİTİKA metni, ayar sayfası değil; ona
    bağlamak var olmayan bir ayarı varmış gibi gösterirdi.
  /sss ve /yardim web'de YOK; Yardım ve Destek gerçek /iletisim sayfasına.

  ÖĞRENCİYE ÖZGÜ SATIRLAR VERİYE BAĞLI (v4, kullanıcı kararı 14 Aralık
  2026): Profil grubu (Profil Bilgileri — ogrenci_profilini_kaydet RPC'si,
  Eğitim, Çalışma Tercihleri, İlgi Alanları, Hakkımda) ve Başvurularım
  yalnız kendi `student_profiles` satırın varsa — yönetici hesabında da;
  satırı olmayan şirket hesabında çizilmez. Profil sekmesindeki "Ne
  arıyorsun?" ile aynı kural (profil-ozeti.ts, ogrenciSatirlariGorunur).
  Satır henüz okunmadıysa ya da okunamadıysa v3'ün rol kuralı geçerli:
  öğrencinin satırları açılışta kaybolup geri gelmesin; yetki zaten RLS'te.

  İŞVEREN PANELİ NOTU (Profil v5): "İşveren ve yönetim paneli şu an yalnız
  stajimvar.com'da." cümlesi Profil ekranından kalktı (referans görsel);
  bilgi kaybolmasın diye burada, en üstte küçük not. Bu ROLE bağlı, veriye
  değil: panelin kapısı web'de rol (company/admin) — öğrenci satırı olan
  yöneticide de not görünür. Dokunulabilir değil: mobilde panel yok.
*/
export default function HesapAyarlari() {
  const oturum = useOturum();
  const [cikiliyor, setCikiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  /* null: bilinmiyor (yükleniyor ya da okunamadı) — "yok" ile karıştırılmaz. */
  const [ogrenciSatiri, setOgrenciSatiri] = useState<boolean | null>(null);
  useEffect(() => {
    setOgrenciSatiri(null);
    if (!kullaniciId) return;
    let canli = true;
    ogrenciSatiriVarMi(kullaniciId).then((x) => canli && setOgrenciSatiri(x));
    return () => {
      canli = false;
    };
  }, [kullaniciId]);

  const kapat = () => (router.canGoBack() ? router.back() : router.replace('/profil'));

  const baslik = (
    <Stack.Screen
      options={{
        headerShown: true,
        presentation: 'modal',
        title: 'Hesap ve Ayarlar',
        headerStyle: { backgroundColor: renk.yuzey },
        headerTitleStyle: { color: renk.metin, fontWeight: '700' },
        headerLeft: () => (
          <Pressable accessibilityRole="button" accessibilityLabel="Kapat" onPress={kapat} hitSlop={8} style={({ pressed }) => [s.kapat, pressed && s.basili]}>
            <Ionicons name="close" size={26} color={renk.metin} />
          </Pressable>
        ),
      }}
    />
  );

  if (oturum.durum !== 'giris') {
    return (
      <View style={s.sayfa}>
        {baslik}
        {oturum.durum === 'yukleniyor' ? (
          <ActivityIndicator style={s.orta} color={renk.vurgu} accessibilityLabel="Yükleniyor" />
        ) : (
          <Text style={[yazi.govde, s.bos]}>Hesap ayarlarını görmek için giriş yap.</Text>
        )}
      </View>
    );
  }

  const ogrenciSatirlari = ogrenciSatirlariGorunur(ogrenciSatiri, oturum.rol);
  const panelNotu = oturum.rol === 'company' || oturum.rol === 'admin';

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
    <View style={s.sayfa}>
      {baslik}
      <ScrollView contentContainerStyle={s.icerik}>
        {panelNotu ? (
          <View style={s.not}>
            <Ionicons name="information-circle-outline" size={18} color={renk.vurgu} />
            <Text style={s.notMetni}>İşveren ve yönetim paneli şu an yalnız stajimvar.com'da.</Text>
          </View>
        ) : null}
        {ogrenciSatirlari ? (
          <AyarGrubu etiket="Profil">
            <AyarSatiri metin="Profil Bilgileri" hedef="/profil/temel-bilgiler" simge="person-outline" />
            <AyarSatiri metin="Eğitim Bilgileri" webAdresi={`${SITE_ADRESI}/profil`} simge="school-outline" />
            <AyarSatiri metin="Çalışma Tercihleri" hedef="/calisma-tercihleri" simge="briefcase-outline" aciklama="Staj ve iş tercihlerin" />
            <AyarSatiri metin="İlgi Alanları" webAdresi={`${SITE_ADRESI}/profil`} simge="sparkles-outline" />
            <AyarSatiri metin="Hakkımda" webAdresi={`${SITE_ADRESI}/profil`} simge="document-text-outline" />
          </AyarGrubu>
        ) : null}

        <AyarGrubu etiket="Kayıtlar ve başvurular">
          <AyarSatiri metin="Kaydedilenler" hedef="/kaydedilenler-menu" simge="bookmark-outline" aciklama="İlanlar ve gönderiler" />
          <AyarSatiri metin="Fırsatlarım" hedef="/kaydedilen-firsatlar" simge="ribbon-outline" aciklama="Kaydettiğin burs ve fırsatlar" />
          {ogrenciSatirlari ? <AyarSatiri metin="Başvurularım" hedef="/basvurularim" simge="file-tray-full-outline" /> : null}
          <AyarSatiri metin="Bildirim Ayarları" webAdresi={`${SITE_ADRESI}/ayarlar/bildirimler`} simge="notifications-outline" />
        </AyarGrubu>

        <AyarGrubu etiket="Gizlilik ve hesap">
          <AyarSatiri metin="Gizlilik ve Güvenlik" yakinda simge="shield-checkmark-outline" />
          <AyarSatiri metin="Engellediklerim" hedef="/engellediklerim" simge="ban-outline" aciklama="Engellediğin hesapları gör, engeli kaldır" />
          <AyarSatiri metin="Hesap Ayarları" webAdresi={`${SITE_ADRESI}/profil`} simge="settings-outline" />
          <AyarSatiri metin="Yardım ve Destek" webAdresi={`${SITE_ADRESI}/iletisim`} simge="help-circle-outline" />
        </AyarGrubu>

        {hata ? (
          <Text style={s.hata} accessibilityLiveRegion="polite">
            {hata}
          </Text>
        ) : null}
        <AyarGrubu etiket="Oturum">
          <AyarSatiri metin="Çıkış Yap" eylem={cik} mesgul={cikiliyor} simge="log-out-outline" tehlike />
          <AyarSatiri metin="Hesabımı Sil" hedef="/hesap-sil" simge="trash-outline" tehlike />
        </AyarGrubu>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { marginTop: bosluk.xxl },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xxl, gap: bosluk.l },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  kapat: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: bosluk.xs },
  hata: { color: KIRMIZI, fontSize: 14 },
  not: { flexDirection: 'row', alignItems: 'flex-start', gap: bosluk.s, backgroundColor: renk.vurguZemin, borderRadius: kose.m, paddingVertical: bosluk.s, paddingHorizontal: bosluk.m },
  notMetni: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 19, color: renk.metin },
  basili: { opacity: 0.6 },
});

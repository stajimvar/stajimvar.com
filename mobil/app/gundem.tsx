import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { DuyuruKarti } from '../src/bilesenler/DuyuruKarti';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { gundemOku, type Gundem } from '../src/veri/gundem';
import { useOturum, type Rol } from '../src/veri/hesap';
import { hataTuru, type KatalogHataTuru } from '../src/veri/katalog';

/*
  GÜNDEM (ana sayfa v2): bakan öğrencinin üniversitesinin resmî duyuruları,
  web Kampüsüm panelinin duyuru bölümüyle aynı RPC (gundem.ts). Görsel,
  haber ya da örnek içerik yok; veri ne diyorsa o.
  Durumların her biri ayrı cümle: misafir, profilde okul yok, okulun
  kaynağı yok, son 30 günde duyuru yok, kaynak okunamadı, yüklenemedi.
  Ekrana her dönüşte yeniden okunur: temel bilgilerde okul eklenince
  geri dönüşte liste gelir.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; gundem: Gundem };

export default function GundemEkrani() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(
    (yenileme = false) => {
      if (!kullaniciId) return;
      if (yenileme) setYenileniyor(true);
      gundemOku(kullaniciId)
        .then(
          (gundem) => gundem && setDurum({ durum: 'veri', gundem }),
          /* Yenileme düşerse eldeki liste korunur. */
          (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
        )
        .finally(() => setYenileniyor(false));
    },
    [kullaniciId],
  );

  useFocusEffect(useCallback(() => yukle(), [yukle]));

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Gündem')} />
      {oturum.durum === 'misafir' ? (
        <Misafir />
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Duyurular şu an yüklenemedi." />
      ) : (
        <ScrollView
          contentContainerStyle={s.icerik}
          refreshControl={
            kullaniciId ? (
              <RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />
            ) : undefined
          }
        >
          {durum.durum === 'yukleniyor' ? <Iskelet /> : <Icerik gundem={durum.gundem} rol={oturum.durum === 'giris' ? oturum.rol : null} />}
        </ScrollView>
      )}
    </View>
  );
}

function Misafir() {
  return (
    <View style={s.ortala}>
      <Text style={[yazi.govde, s.bos]}>Giriş yaptığında üniversitenin resmî duyuruları burada görünür.</Text>
      {/* Profil bir sekme ve Giriş/Kayıt orada (ana sayfanın misafir davranışıyla aynı). */}
      <Pressable accessibilityRole="button" onPress={() => router.navigate('/profil')} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
        <Text style={s.dugmeMetni}>Giriş yap</Text>
      </Pressable>
    </View>
  );
}

/*
  Okul ekleme düğmesi yalnız öğrencide: temel bilgiler ekranı öğrenci profilini yazıyor.
  Şirket hesabının öğrenci profili yok, RPC okul vermiyor: ona "üniversiteni ekle"
  denmez (canlıda role='company' ile görüldü). Yönetici dışlanmıyor; öğrenci
  profilinde okul dolu olabiliyor.
*/
function Icerik({ gundem, rol }: { gundem: Gundem; rol: Rol | null }) {
  const ogrenci = rol === 'student';
  if (gundem.durum === 'okul-yok' && rol === 'company') {
    return <Text style={[yazi.govde, s.bos]}>Gündem, öğrenci hesaplarında üniversitenin resmî duyurularını gösterir.</Text>;
  }
  if (gundem.durum === 'okul-yok') {
    return (
      <View style={s.ortala}>
        <Text style={[yazi.govde, s.bos]}>Profilinde üniversite yazmıyor. Eklediğinde okulunun resmî duyuruları burada görünür.</Text>
        {ogrenci ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/profil/temel-bilgiler')} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
            <Text style={s.dugmeMetni}>Üniversiteni ekle</Text>
          </Pressable>
        ) : null}
      </View>
    );
  }
  if (gundem.durum === 'kaynak-yok') {
    return <Text style={[yazi.govde, s.bos]}>{gundem.okul} için resmî duyuru kaynağı henüz eklenmedi.</Text>;
  }
  const tumu = gundem.tumuAdresi;
  return (
    <>
      <View style={s.ust}>
        <Text style={yazi.bolumBasligi} accessibilityRole="header">
          {gundem.universite}
        </Text>
        <Text style={yazi.ikincil}>Resmî duyurular · son 30 gün</Text>
      </View>
      {gundem.duyurular.length === 0 ? (
        <Text style={[yazi.govde, s.bosKisa]}>{gundem.kaynakOkundu ? 'Son 30 günde duyuru yok.' : 'Duyuru kaynağı henüz okunamadı.'}</Text>
      ) : (
        gundem.duyurular.map((d) => <DuyuruKarti key={d.adres} duyuru={d} kaynak={gundem.universite} />)
      )}
      {tumu ? (
        <Pressable
          accessibilityRole="link"
          accessibilityHint="Üniversitenin duyuru sayfasını tarayıcıda açar"
          onPress={() => Linking.openURL(tumu).catch(() => undefined)}
          style={({ pressed }) => [s.tumu, pressed && s.basili]}
        >
          <Text style={s.tumuMetni}>Tüm duyurular</Text>
          <Ionicons name="open-outline" size={18} color={renk.vurgu} />
        </Pressable>
      ) : null}
    </>
  );
}

/* Kartla aynı ölçüde düz kutular; sahte metin yok. */
function Iskelet() {
  return (
    <View style={s.iskeletler} accessible accessibilityLabel="Yükleniyor">
      {[0, 1, 2].map((i) => (
        <View key={i} style={s.iskelet} importantForAccessibility="no-hide-descendants" />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { flexGrow: 1, padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xxl },
  ust: { gap: 2, marginBottom: bosluk.xs },
  ortala: { flex: 1, alignItems: 'center', gap: bosluk.l },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  bosKisa: { color: renk.ikincil },
  dugme: { minHeight: 48, paddingHorizontal: bosluk.xl, borderRadius: kose.m, backgroundColor: renk.vurgu, justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  tumu: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: bosluk.xs, minHeight: 48 },
  tumuMetni: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  iskeletler: { gap: bosluk.m },
  iskelet: { height: 76, borderRadius: kose.l, backgroundColor: renk.iskelet },
  basili: { opacity: 0.85 },
});

import * as Linking from 'expo-linking';
import { Redirect, router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { BASLIK, s } from '../../src/bilesenler/HesapFormu';
import { basvuruSonucMesaji, basvuruyaAcikMi, basvuruYolu, istanbulBugun, toInternshipListing } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { basvuruHazirligi, basvuruyuGonder, sonucuBirak, type Hazirlik } from '../../src/veri/basvuru';
import { useOturum } from '../../src/veri/hesap';
import { SITE_ADRESI } from '../../src/veri/ilan-bicimi';
import { supabaseAl } from '../../src/veri/istemci';
import { tekIlanSatiri } from '../../src/veri/katalog';

/*
  STAJIMVAR ÜZERİNDEN BAŞVURU (mobil B4-4d) — web'in ApplyDialog kuralları.
  · İlan taze okunur (ön eleme soruları katalogda yok; yayında mı, süresi
    geçmiş mi). Yalnız şirkete iletilen yöntemde (basvuruYolu.teslimEdiliyor).
  · Profil şartı: okul + bölüm (uygulamada tamamlanır) ve profil fotoğrafı
    (uygulamada yükleme yok; web profiline yönlendirilir).
  · KVKK rızası zorunlu, metin web'inkiyle aynı (şirket adı cümlede);
    paylaşım izni ayrı, isteğe bağlı, yalnız internal yöntemde.
  · Ön eleme: en çok 3 soru, hepsi zorunlu, cevap en çok 1000 karakter.
  · Çift dokunma ref kilidiyle; önceki başvuru varsa form hiç açılmaz.
  · Sonuç Başvurularım'da gösterilir (web'in sonuç cümlesi).
*/
const CEVAP_EN_FAZLA = 1000;

type Ilan = ReturnType<typeof toInternshipListing>;
type Durum =
  | { tur: 'yukleniyor' }
  | { tur: 'hata'; mesaj: string }
  | { tur: 'kapali'; mesaj: string }
  | { tur: 'hazir'; ilan: Ilan; hazirlik: Hazirlik };

export default function Basvur() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const oturum = useOturum();
  const [durum, setDurum] = useState<Durum>({ tur: 'yukleniyor' });
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;

  const yukle = () => {
    if (!kullaniciId) return;
    setDurum({ tur: 'yukleniyor' });
    Promise.all([tekIlanSatiri(supabaseAl(), String(id)), basvuruHazirligi(kullaniciId, String(id))]).then(
      ([satir, hazirlik]) => {
        if (!satir) return setDurum({ tur: 'kapali', mesaj: 'Bu ilan artık yayında değil.' });
        const ilan = toInternshipListing(satir as Parameters<typeof toInternshipListing>[0]);
        if (!basvuruYolu(ilan).teslimEdiliyor) return setDurum({ tur: 'kapali', mesaj: 'Bu ilana StajımVar üzerinden başvurulmuyor.' });
        if (!hazirlik.zatenBasvurdu && !basvuruyaAcikMi(ilan, istanbulBugun()))
          return setDurum({ tur: 'kapali', mesaj: 'Bu ilanın başvuru süresi doldu.' });
        setDurum({ tur: 'hazir', ilan, hazirlik });
      },
      (e) => setDurum({ tur: 'hata', mesaj: e instanceof Error ? e.message : 'Başvuru bilgileri yüklenemedi.' }),
    );
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(yukle, [kullaniciId, id]);

  if (oturum.durum === 'misafir') return <Redirect href={{ pathname: '/uyelik', params: { ilan: String(id), yol: 'platform-ici' } }} />;

  return (
    <KeyboardAvoidingView style={s.sayfa} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen options={BASLIK('Başvuru')} />
      {durum.tur === 'hazir' && durum.hazirlik.profil ? (
        <Form ilan={durum.ilan} hazirlik={durum.hazirlik} profil={durum.hazirlik.profil} tazele={yukle} />
      ) : (
        <View style={s.icerik}>
          {durum.tur === 'yukleniyor' ? (
            <ActivityIndicator color={renk.vurgu} />
          ) : (
            <Text style={durum.tur === 'hata' ? s.hata : yazi.govde}>
              {durum.tur === 'hazir' ? 'Öğrenci profilin bulunamadı. stajimvar.com\'da profilini oluşturup yeniden dene.' : durum.mesaj}
            </Text>
          )}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function Form({ ilan, hazirlik, profil, tazele }: { ilan: Ilan; hazirlik: Hazirlik; profil: NonNullable<Hazirlik['profil']>; tazele: () => void }) {
  const [riza, setRiza] = useState(false);
  const [paylasimIzni, setPaylasimIzni] = useState(false);
  const sorular = (ilan.onElemeSorulari ?? []).slice(0, 3);
  const [cevaplar, setCevaplar] = useState<string[]>(sorular.map(() => ''));
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const kilit = useRef(false);

  const paylasimKutusu = ilan.applicationMethod === 'internal';
  const okulBolumVar = Boolean(profil.university.trim() && profil.department.trim());
  const cevaplarTamam = cevaplar.every((c) => c.trim().length > 0);
  const hazir = riza && okulBolumVar && hazirlik.fotografVar && cevaplarTamam;

  if (hazirlik.zatenBasvurdu) {
    return (
      <View style={s.icerik}>
        <Text style={yazi.ekranBasligi}>Bu ilana zaten başvurdun.</Text>
        <Text style={yazi.govde}>Başvurun başvuru listende; durumu değiştiğinde orada görürsün.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.replace('/basvurularim')} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
          <Text style={s.dugmeMetni}>Başvurularım</Text>
        </Pressable>
      </View>
    );
  }

  const gonder = async () => {
    if (kilit.current || !hazir) return;
    kilit.current = true;
    setHata(null);
    setGonderiliyor(true);
    try {
      const sonuc = await basvuruyuGonder({
        ilan,
        profil,
        riza,
        paylasimIzni: paylasimKutusu && paylasimIzni,
        cevaplar: sorular.length ? sorular.map((soru, i) => ({ soru, cevap: cevaplar[i].trim() })) : undefined,
      });
      /* Web'in sonuç cümlesi ve uyarıları (App.tsx · submitApplication). */
      const mesaj =
        (sonuc.cvEklenemedi
          ? 'Başvurun kaydedildi ama CV eklenemedi. Profilinden CV dosyanı kontrol edip tekrar deneyebilirsin.'
          : basvuruSonucMesaji(ilan, ilan.companyName)) +
        (sonuc.paylasimIzniKaydedilemedi ? ' Paylaşım iznin kaydedilemedi.' : '');
      sonucuBirak(mesaj);
      router.replace('/basvurularim');
    } catch (e) {
      const m = e instanceof Error ? e.message : 'Başvuru gönderilemedi.';
      setHata(m);
      /* Önceki bir dokunuşla yazılmış olabilir: durum yeniden okunur. */
      if (/zaten başvurdun/i.test(m)) tazele();
    } finally {
      kilit.current = false;
      setGonderiliyor(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
      <View>
        <Text style={[yazi.ikincil, { color: renk.vurgu, fontWeight: '700' }]}>{ilan.companyName}</Text>
        <Text style={yazi.ekranBasligi}>{ilan.title}</Text>
      </View>

      <View style={s.bilgi}>
        <Text style={yazi.kartBasligi}>Başvurunca ne olacak?</Text>
        <Text style={yazi.govde}>•  Başvurun StajımVar'a kaydedilir ve Başvurularım'dan takip edebilirsin.</Text>
        <Text style={yazi.govde}>•  Profilin ve iletişim bilgilerin, şirketin doğrulanmış başvuru kanalına iletilir.</Text>
        <Text style={yazi.govde}>•  Şirketin cevabı geldiğinde başvurunun durumu güncellenir.</Text>
      </View>

      {!okulBolumVar || !hazirlik.fotografVar ? (
        <View style={kutu.uyari}>
          <Text style={yazi.kartBasligi}>Başvurmak için profilinde eksik var</Text>
          {!okulBolumVar ? (
            <>
              <Text style={yazi.govde}>Şirket başvurunda okulunu ve bölümünü görür; ikisi de gerekli.</Text>
              <Pressable accessibilityRole="link" onPress={() => router.push('/profil/temel-bilgiler')} hitSlop={8}>
                <Text style={s.baglanti}>Okulu ve bölümü ekle</Text>
              </Pressable>
            </>
          ) : null}
          {!hazirlik.fotografVar ? (
            <>
              <Text style={yazi.govde}>
                Şirkete iletilen başvurularda profil fotoğrafı gerekli. Fotoğraf yükleme şimdilik uygulamada yok; stajimvar.com'daki profil sayfandan, aynı hesapla ekleyebilirsin. Ekledikten sonra buraya dönüp yenile.
              </Text>
              <Pressable accessibilityRole="link" onPress={() => Linking.openURL(`${SITE_ADRESI}/profil`)} hitSlop={8}>
                <Text style={s.baglanti}>Web'de profil fotoğrafı ekle</Text>
              </Pressable>
            </>
          ) : null}
          <Pressable accessibilityRole="button" onPress={tazele} hitSlop={8}>
            <Text style={s.baglanti}>Yenile</Text>
          </Pressable>
        </View>
      ) : null}

      <View style={kutu.kart}>
        <Text style={yazi.kartBasligi}>{ilan.companyName} ile paylaşılacak bilgiler</Text>
        <Text style={yazi.govde}>Ad: {profil.fullName || '—'}</Text>
        <Text style={yazi.govde}>E-posta: {profil.email || '—'}</Text>
        <Text style={yazi.govde}>Telefon: {profil.phone || 'Eklenmemiş (isteğe bağlı)'}</Text>
        <Text style={yazi.govde}>CV: {profil.cvPath ? 'Profilindeki CV\'nin bu başvuruya ait bir kopyası' : 'Yüklenmemiş (isteğe bağlı)'}</Text>
      </View>

      {sorular.map((soru, i) => (
        <View key={i} style={s.alan}>
          <Text style={[yazi.ikincil, s.etiket]}>{soru}</Text>
          <TextInput
            value={cevaplar[i]}
            onChangeText={(d) => setCevaplar((o) => o.map((c, j) => (j === i ? d : c)))}
            maxLength={CEVAP_EN_FAZLA}
            multiline
            style={[s.girdi, kutu.cokSatir]}
            accessibilityLabel={soru}
          />
          <Text style={[yazi.kucuk, { textAlign: 'right' }]}>{cevaplar[i].length}/{CEVAP_EN_FAZLA}</Text>
        </View>
      ))}

      <View style={kutu.satir}>
        <Switch value={riza} onValueChange={setRiza} trackColor={{ true: renk.vurgu, false: renk.kenar }} accessibilityLabel="Bilgilerimin paylaşılmasına izin veriyorum" />
        <Text style={[yazi.ikincil, { flex: 1 }]}>
          Profilimin, <Text style={{ fontWeight: '700' }}>telefon numaramın ve e-posta adresimin</Text>{' '}
          <Text style={{ fontWeight: '700' }}>{ilan.companyName}</Text> ile paylaşılmasına izin veriyorum. Bu bilgiler yalnızca bu şirketin doğrulanmış yetkililerine açılır, herkese açık profilimde görünmez ve başka şirketlerle paylaşılmaz.{' '}
          <Text style={s.metinIciBaglanti} onPress={() => Linking.openURL(`${SITE_ADRESI}/kvkk-aydinlatma-metni`)}>Aydınlatma metni</Text>
        </Text>
      </View>

      {paylasimKutusu ? (
        <View style={kutu.satir}>
          <Switch value={paylasimIzni} onValueChange={setPaylasimIzni} trackColor={{ true: renk.vurgu, false: renk.kenar }} accessibilityLabel="Paylaşımlarımın görülmesine izin veriyorum" />
          <Text style={[yazi.ikincil, { flex: 1 }]}>
            Profilimdeki paylaşımlarımın ve görsellerimin bu başvuru kapsamında {ilan.companyName} tarafından görülmesine izin veriyorum (isteğe bağlı, istediğin zaman geri alabilirsin).
          </Text>
        </View>
      ) : null}

      {hata ? <Text style={s.hata} accessibilityLiveRegion="polite">{hata}</Text> : null}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !hazir || gonderiliyor }}
        onPress={gonder}
        disabled={!hazir || gonderiliyor}
        style={({ pressed }) => [s.dugme, (pressed || gonderiliyor) && s.basili, !hazir && kutu.kapali]}
      >
        {gonderiliyor ? <ActivityIndicator color={renk.vurguMetin} /> : <Text style={s.dugmeMetni}>Başvuruyu gönder</Text>}
      </Pressable>
      {!riza ? <Text style={yazi.kucuk}>Göndermek için paylaşım iznini açman gerekiyor.</Text> : null}
      {riza && !cevaplarTamam ? <Text style={yazi.kucuk}>Göndermek için şirketin sorularını cevapla.</Text> : null}
    </ScrollView>
  );
}

const kutu = {
  uyari: { backgroundColor: renk.uyariZemin, borderRadius: kose.m, padding: bosluk.l, gap: bosluk.s },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.xs },
  satir: { flexDirection: 'row' as const, gap: bosluk.m, alignItems: 'flex-start' as const },
  cokSatir: { minHeight: 96, paddingTop: bosluk.s, textAlignVertical: 'top' as const },
  kapali: { opacity: 0.45 },
};

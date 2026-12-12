import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { Rozet } from '../../src/bilesenler/Rozet';
import { SirketLogosu } from '../../src/bilesenler/SirketLogosu';
import { aciklamaBloklari, deadlineLabel, firsatDurumu, firsatRozetleri, opportunityCta, opportunityTypeLabel } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { dogrulanmisTutar, dogrulanmisUygunluk, firsatAyrintisi, firsatKaydet, firsatKaydiniKaldir, kayitliFirsatKimlikleri, type Firsat } from '../../src/veri/firsat';
import { useOturum } from '../../src/veri/hesap';
import { gunMetni, trGunu } from '../../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';

/*
  FIRSAT AYRINTISI (mobil B6-2), web'in OpportunityDetailPage'inin sade
  hâli. Başvuru kurumun kendi sayfasında: düğme etiketi ve adresi
  opportunityCta'dan (yalnız güvenli https), cihazın tarayıcısında açılır.
  Süresi dolmuş kayıtta düğme yok (web'le aynı: kapalı forma gönderilmez).
  Açıklama aciklamaBloklari ile paragraf/başlık/madde; HTML çizilmiyor,
  satır içi bağlantılar düz metin (yalnız tek, denetlenmiş dış düğme var).
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; firsat: Firsat | null };
type Parca = { metin: string };
type Blok = { tur: 'baslik' | 'paragraf'; parcalar: Parca[] } | { tur: 'liste'; maddeler: Parca[][] };

const duz = (parcalar: Parca[]) => parcalar.map((p) => p.metin).join('');

export default function FirsatAyrintisi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });

  const yukle = useCallback(() => {
    setDurum({ durum: 'yukleniyor' });
    firsatAyrintisi(String(id ?? '')).then(
      (firsat) => setDurum({ durum: 'veri', firsat }),
      (e) => setDurum({ durum: 'hata', tur: hataTuru(e) }),
    );
  }, [id]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Fırsat')} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.orta}>
          <ActivityIndicator color={renk.vurgu} accessibilityLabel="Fırsat yükleniyor" />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={yukle} sunucuMetni="Fırsat şu an yüklenemedi." />
      ) : durum.firsat ? (
        <Ayrinti f={durum.firsat} />
      ) : (
        <View style={s.orta}>
          <Text style={[yazi.govde, s.ortaMetin]}>Bu fırsat bulunamadı ya da artık yayında değil.</Text>
        </View>
      )}
    </View>
  );
}

/* Son başvuru satırı: kesin gün ("20 Ara") ve yakınsa kalan süre; tarih yoksa bilinmediği söylenir. */
function sonBasvuruMetni(f: Firsat, kapandi: boolean): string {
  const gun = trGunu(f.applicationDeadline);
  const bugun = trGunu(new Date().toISOString());
  if (gun == null || bugun == null) return 'Tarih belirtilmemiş; resmî kaynağı kontrol et.';
  const tarih = gunMetni(gun, bugun);
  const kalan = kapandi ? null : deadlineLabel(f);
  return kalan ? `${tarih} · ${kalan}` : tarih;
}

function Ayrinti({ f }: { f: Firsat }) {
  const alt = useSafeAreaInsets().bottom;
  const durum = firsatDurumu(f.status, f.applicationDeadline ?? null);
  const kapandi = durum === 'expired';
  const cta = kapandi ? null : (opportunityCta(f) as { adres: string; etiket: string } | null);
  const tutar = dogrulanmisTutar(f, 'ayrinti');
  const kurum = f.organizationName.trim();
  /*
    Web'deki gibi: açıklama yoksa kısa açıklama, ikisi birden yazılmaz.
    Yapılı (çok satırlı) açıklama koşulları kendi bölümünde anlatıyor;
    o zaman "Kimler başvurabilir" kutusu tekrar etmiyor. Kutu ayrıca
    yalnız doğrulanmış ve dolu uygunluk metniyle çiziliyor (kullanıcı
    kararı, B6-2): bilinmeyen şart için yedek cümle yazılmıyor.
  */
  const aciklama = f.description.trim() || f.shortDescription.trim();
  const uygunluk = /\n/.test(f.description.trim()) ? null : dogrulanmisUygunluk(f);
  const bloklar = aciklamaBloklari(aciklama) as Blok[];
  const [mesaj, setMesaj] = useState<string | null>(null);

  const ac = () => {
    if (!cta) return;
    setMesaj(null);
    Linking.openURL(cta.adres).catch(() => setMesaj('Bağlantı açılamadı. Daha sonra tekrar dene.'));
  };

  return (
    <>
      <ScrollView contentContainerStyle={s.icerik}>
        <View style={s.kart}>
          <View style={s.ust}>
            <SirketLogosu ad={kurum || f.title} adres={f.organizationLogoUrl} boyut={64} />
            <View style={s.ustMetin}>
              <Text style={yazi.ekranBasligi} accessibilityRole="header">{f.title}</Text>
              {kurum ? <Text style={[yazi.ikincil, s.kurum]}>{kurum}</Text> : null}
            </View>
          </View>
          <View style={s.rozetler}>
            <Rozet metin={opportunityTypeLabel(f.opportunityType)} tur="vurgu" />
            {kapandi ? <Rozet metin="Kapandı" /> : null}
            {(firsatRozetleri(f) as { id: string; etiket: string }[]).map((r) => (
              <Rozet key={r.id} metin={r.etiket} tur={r.id === 'son_gunler' ? 'uyari' : 'vurgu'} />
            ))}
          </View>
        </View>

        <View style={s.kart}>
          <Bilgi ad="Son başvuru" deger={kapandi ? `Başvuru dönemi kapandı · ${sonBasvuruMetni(f, true)}` : sonBasvuruMetni(f, false)} />
          {tutar ? <Bilgi ad="Tutar" deger={tutar} /> : null}
        </View>

        {bloklar.length ? (
          <Bolum baslik="Açıklama">
            {bloklar.map((b, i) =>
              b.tur === 'liste' ? (
                <View key={i} style={s.liste}>
                  {b.maddeler.map((m, j) => (
                    <Text key={j} style={[yazi.govde, s.madde]} selectable>•  {duz(m)}</Text>
                  ))}
                </View>
              ) : (
                <Text key={i} style={b.tur === 'baslik' ? yazi.kartBasligi : yazi.govde} selectable accessibilityRole={b.tur === 'baslik' ? 'header' : undefined}>
                  {duz(b.parcalar)}
                </Text>
              ),
            )}
          </Bolum>
        ) : null}
        {uygunluk ? (
          <Bolum baslik="Kimler başvurabilir">
            <Text style={yazi.govde} selectable>{uygunluk}</Text>
          </Bolum>
        ) : null}
        {f.requiredDocuments.length ? (
          <Bolum baslik="Gerekli belgeler">
            {f.requiredDocuments.map((b, i) => (
              <Text key={i} style={[yazi.govde, s.madde]}>•  {b}</Text>
            ))}
          </Bolum>
        ) : null}
      </ScrollView>

      <View style={[s.altKutu, { paddingBottom: bosluk.m + alt }]}>
        {mesaj ? <Text style={[yazi.ikincil, s.mesaj]} accessibilityLiveRegion="polite">{mesaj}</Text> : null}
        <View style={s.altBar}>
          <KaydetDugmesi firsatId={f.id} onHata={setMesaj} genis={!cta} />
          {cta ? (
            <Pressable
              accessibilityRole="link"
              accessibilityHint="Kurumun sayfasını tarayıcıda açar"
              onPress={ac}
              style={({ pressed }) => [s.dugme, s.anaDugme, pressed && s.basili]}
            >
              <Text style={s.dugmeMetni}>{cta.etiket}</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
    </>
  );
}

/*
  KAYDET: web'le aynı saved_opportunities. Misafir giriş ekranına gider
  (girişten sonra buraya döner). İyimser: düğme hemen değişir, sunucu
  reddederse eski hâline döner ve nedeni yazılır.
*/
function KaydetDugmesi({ firsatId, onHata, genis }: { firsatId: string; onHata: (m: string | null) => void; genis: boolean }) {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [kayitli, setKayitli] = useState<boolean | null>(null);
  const [mesgul, setMesgul] = useState(false);

  useEffect(() => {
    if (!kullaniciId) return;
    let canli = true;
    kayitliFirsatKimlikleri(kullaniciId).then(
      (idler) => canli && setKayitli(idler.includes(firsatId)),
      () => canli && setKayitli(false),
    );
    return () => {
      canli = false;
    };
  }, [kullaniciId, firsatId]);

  const bas = async () => {
    if (!kullaniciId) {
      router.push({ pathname: '/giris', params: { don: '1' } });
      return;
    }
    if (mesgul || kayitli === null) return;
    const onceki = kayitli;
    setKayitli(!onceki);
    setMesgul(true);
    onHata(null);
    try {
      if (onceki) await firsatKaydiniKaldir(kullaniciId, firsatId);
      else await firsatKaydet(kullaniciId, firsatId);
    } catch {
      setKayitli(onceki);
      onHata(onceki ? 'Kayıt kaldırılamadı. Bağlantını kontrol edip tekrar dene.' : 'Fırsat kaydedilemedi. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setMesgul(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={kayitli ? 'Kaydedildi, kaydı kaldır' : 'Kaydet'}
      accessibilityState={{ selected: kayitli === true, busy: mesgul }}
      onPress={bas}
      style={({ pressed }) => [s.kaydet, genis && s.anaDugme, kayitli && s.kaydetAktif, pressed && s.basili]}
    >
      <Text style={[s.kaydetMetni, kayitli && s.kaydetAktifMetni]}>{kayitli ? 'Kaydedildi' : 'Kaydet'}</Text>
    </Pressable>
  );
}

function Bilgi({ ad, deger }: { ad: string; deger: string }) {
  return (
    <View style={s.bilgi}>
      <Text style={[yazi.ikincil, s.bilgiAd]}>{ad}</Text>
      <Text style={[yazi.govde, s.bilgiDeger]}>{deger}</Text>
    </View>
  );
}

function Bolum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <View style={s.kart}>
      <Text style={[yazi.bolumBasligi, s.bolumBaslik]} accessibilityRole="header">{baslik}</Text>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl },
  ortaMetin: { color: renk.ikincil, textAlign: 'center' },
  icerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xl },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  ust: { flexDirection: 'row', gap: bosluk.m, alignItems: 'flex-start' },
  ustMetin: { flex: 1, minWidth: 0 },
  kurum: { marginTop: bosluk.xs, fontWeight: '600' },
  rozetler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  bilgi: { flexDirection: 'row', gap: bosluk.m },
  bilgiAd: { width: 110 },
  bilgiDeger: { flex: 1 },
  bolumBaslik: { marginBottom: -bosluk.xs },
  liste: { gap: bosluk.xs },
  madde: { paddingLeft: bosluk.xs },
  altKutu: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.kenar, paddingHorizontal: bosluk.l, paddingTop: bosluk.m, gap: bosluk.s },
  altBar: { flexDirection: 'row', gap: bosluk.s },
  mesaj: { textAlign: 'center' },
  anaDugme: { flex: 1 },
  kaydet: { minHeight: 50, minWidth: 110, paddingHorizontal: bosluk.l, borderRadius: kose.m, borderWidth: 1, borderColor: renk.vurgu, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' },
  kaydetAktif: { backgroundColor: renk.vurguZemin },
  kaydetMetni: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  kaydetAktifMetni: { color: renk.vurguKoyu },
  dugme: { minHeight: 50, paddingHorizontal: bosluk.l, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700', textAlign: 'center' },
  basili: { opacity: 0.85 },
});

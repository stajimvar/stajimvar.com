import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { ARA, FOTO, GORUNURLUK_AYARI, kareBoyu, PaylasimKaresi, ProfilUstBlogu, SUTUN, useIzgaraGorunurlugu } from '../../src/bilesenler/ProfilParcalari';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { useOturum } from '../../src/veri/hesap';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import { bolumSinifMetni, GORUNTULENEMIYOR, kisiOkulu, kisiProfiliOku, ogrenciKimligiCizilir, type KisiProfili } from '../../src/veri/kisi';
import { katilmaMetni, paylasimlariGetir, profilSayaclariGetir, type ProfilSayaclari } from '../../src/veri/profil-ozeti';
import { ekranHataTuru, type SosyalPaylasim } from '../../src/veri/topluluk';

/*
  BAŞKASININ PROFİLİ (mobil, salt okunur, 14 Aralık 2026) — topluluk
  akışında yazar adına dokununca açılır (PaylasimKarti).

  EYLEM YOK: bağlan, mesaj, takip et düğmesi çizilmiyor (kullanıcı
  kararı). Bu ekran yalnız okur; sahibe özel hiçbir parça (düzenle, CV,
  arayış anahtarı) DOM'a girmez.

  NE GÖSTERİLİYOR (yalnız RLS'in verdiği herkese açık alanlar,
  veri/kisi.ts): foto ya da baş harf, ad, doğrulama tiki (yalnız
  resmi_mi), @kullanıcı adı, okul (sosyal_okullari), bölüm · sınıf,
  şehir, katılma; Paylaşım | Bağlantı | Takip sayaçları (aynı RPC, aynı
  bileşen); Hakkında yalnız herkese açık biyografi varsa; Paylaşımlar
  ızgarası (dokununca /paylasim/[id]). Şirket sayfası ve resmî hesapta
  öğrenci kimliği (okul, bölüm, sınıf) çizilmez (web kuralı).

  DÖRT DURUM AYRI: yükleniyor (iskelet), alınamadı (Tekrar dene),
  görüntülenemiyor (satır gelmedi: profil gizli, engel var ya da ad yok —
  üçü bilerek AYNI cümle, "böyle biri var mı" sızmasın), ve profil.
  Misafir: profiller yalnız giriş yapmış kullanıcıya açık (web kararı).

  PROFİL v5: üst blok kendi profilindekiyle AYNI bileşen (ProfilUstBlogu:
  foto solda; ad, @, sayaçlar sağda; bilgi satırları altta). Blok eylem
  taşımıyor; düğme, arayış ve başlıktaki "+" yalnız Profil sekmesinde.
  Başlık mevcut yığın başlığı (BASLIK('Profil')).
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'yok' } | { durum: 'veri'; profil: KisiProfili };
type PaylasimDurumu = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: SosyalPaylasim[] };

export default function KisiProfiliEkrani() {
  const { kullaniciAdi } = useLocalSearchParams<{ kullaniciAdi: string }>();
  const oturum = useOturum();
  const girisli = oturum.durum === 'giris';
  const ad = typeof kullaniciAdi === 'string' ? kullaniciAdi : '';

  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);

  const yukle = useCallback(
    (cekme = false) => {
      if (!girisli) return;
      if (cekme) setYenileniyor(true);
      else setDurum({ durum: 'yukleniyor' });
      kisiProfiliOku(ad)
        .then(
          (p) => canli.current && setDurum(p ? { durum: 'veri', profil: p } : { durum: 'yok' }),
          (e) => canli.current && setDurum((d) => (cekme && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
        )
        .finally(() => canli.current && setYenileniyor(false));
    },
    [ad, girisli],
  );
  useEffect(() => {
    yukle();
  }, [yukle]);

  let icerik: ReactElement;
  if (oturum.durum === 'yukleniyor' || (girisli && durum.durum === 'yukleniyor')) {
    icerik = <ProfilIskeleti />;
  } else if (oturum.durum === 'misafir') {
    icerik = (
      <View style={s.kutu}>
        <Text style={[yazi.govde, s.kalin]}>Profilleri görmek için giriş yap.</Text>
        <Text style={yazi.ikincil}>Profiller yalnızca giriş yapmış kullanıcılara açık.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={({ pressed }) => [s.anaDugme, pressed && s.basili]}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
      </View>
    );
  } else if (durum.durum === 'hata') {
    icerik = <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Profil şu an yüklenemedi." />;
  } else if (durum.durum === 'veri') {
    icerik = <KisiGorunumu key={durum.profil.profilId} profil={durum.profil} yenileniyor={yenileniyor} yenile={() => yukle(true)} />;
  } else {
    icerik = (
      <View style={s.kutu}>
        <Text style={[yazi.govde, s.kalin]} accessibilityRole="header">
          {GORUNTULENEMIYOR}
        </Text>
      </View>
    );
  }

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Profil')} />
      {icerik}
    </View>
  );
}

/*
  Profil geldikten sonra okul, sayaçlar ve ızgara birbirinden bağımsız:
  biri düşerse yalnız onun parçası çizilmez (okul, sayaç) ya da kendi
  hata cümlesini yazar (ızgara). Aşağı çekme profili ve üçünü yeniler.
*/
function KisiGorunumu({ profil, yenileniyor, yenile }: { profil: KisiProfili; yenileniyor: boolean; yenile: () => void }) {
  const { width } = useWindowDimensions();
  const kare = kareBoyu(width);
  const [okul, setOkul] = useState<string | null>(null);
  const [sayac, setSayac] = useState<ProfilSayaclari | null>(null);
  const [paylasimlar, setPaylasimlar] = useState<PaylasimDurumu>({ durum: 'yukleniyor' });
  const [deneme, setDeneme] = useState(0);

  useEffect(() => {
    let canli = true;
    kisiOkulu(profil).then((x) => canli && setOkul(x));
    profilSayaclariGetir(profil.profilId).then((x) => canli && setSayac(x));
    paylasimlariGetir(profil.profilId).then(
      (liste) => canli && setPaylasimlar({ durum: 'veri', liste }),
      (e) => canli && setPaylasimlar((d) => (d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
    );
    return () => {
      canli = false;
    };
  }, [profil, deneme]);

  const liste = paylasimlar.durum === 'veri' ? paylasimlar.liste : BOS;
  const { istenebilir, gorunurlukDegisti } = useIzgaraGorunurlugu(liste);
  const renderItem = useCallback(
    ({ item }: { item: SosyalPaylasim }) => <PaylasimKaresi paylasim={item} boyut={kare} etkin={istenebilir.has(item.id)} />,
    [kare, istenebilir],
  );

  const gorunenAd = profil.gorunenAd ?? `@${profil.kullaniciAdi}`;
  const ogrenciKimligi = ogrenciKimligiCizilir(profil);
  const bolumSinif = ogrenciKimligi ? bolumSinifMetni(profil) : '';
  const katilma = katilmaMetni(profil.katilmaAni);

  const ust = (
    <View>
      <View style={s.ust}>
        <ProfilUstBlogu
          ad={gorunenAd}
          kullaniciAdi={profil.gorunenAd ? profil.kullaniciAdi : null}
          resmiMi={profil.resmiMi}
          avatarYolu={profil.avatarYolu}
          sayac={sayac}
          okul={ogrenciKimligi && okul ? okul : ''}
          bolumSinif={bolumSinif}
          sehir={profil.sehir ?? ''}
          katilma={katilma}
        />

        {profil.biyografi ? (
          <View style={s.hakkinda}>
            <Text style={yazi.kartBasligi} accessibilityRole="header">
              Hakkında
            </Text>
            <Text style={yazi.govde}>{profil.biyografi}</Text>
          </View>
        ) : null}
      </View>

      <View style={s.bolumBasligi}>
        <Ionicons name="grid-outline" size={18} color={renk.vurgu} />
        <Text style={s.bolumBasligiMetni} accessibilityRole="header">
          Paylaşımlar
        </Text>
      </View>
    </View>
  );

  const bos =
    paylasimlar.durum === 'yukleniyor' ? (
      <ActivityIndicator style={s.sekmeIcerik} color={renk.vurgu} accessibilityLabel="Paylaşımlar yükleniyor" />
    ) : paylasimlar.durum === 'hata' ? (
      <View style={s.hataKutusu}>
        <BaglantiHatasi tur={paylasimlar.tur} onTekrar={() => setDeneme((n) => n + 1)} sunucuMetni="Paylaşımlar şu an yüklenemedi." />
      </View>
    ) : (
      <View style={s.sekmeIcerik}>
        {/* RLS yalnız sana açık olanları veriyor: "hiç paylaşımı yok" iddia edilmez. */}
        <Text style={[yazi.govde, s.ortaMetin]}>Sana açık bir paylaşım yok.</Text>
      </View>
    );

  return (
    <FlatList
      style={s.sayfa}
      data={liste}
      keyExtractor={anahtar}
      numColumns={SUTUN}
      columnWrapperStyle={s.sutunlar}
      ItemSeparatorComponent={AraCizgi}
      renderItem={renderItem}
      ListHeaderComponent={ust}
      ListEmptyComponent={bos}
      ListFooterComponent={<View style={{ height: bosluk.xl }} />}
      onViewableItemsChanged={gorunurlukDegisti}
      viewabilityConfig={GORUNURLUK_AYARI}
      initialNumToRender={9}
      windowSize={5}
      refreshControl={
        <RefreshControl
          refreshing={yenileniyor}
          onRefresh={() => {
            yenile();
            setDeneme((n) => n + 1);
          }}
          colors={[renk.vurgu]}
          tintColor={renk.vurgu}
        />
      }
    />
  );
}

/* Gerçek üst blokla aynı yerleşim (v5: ad, @ ve sayaçlar fotonun yanında, satırlar altta); sahte metin yok, sabit (Iskelet.tsx'teki gerekçe). */
function ProfilIskeleti() {
  return (
    <View style={s.ust} accessible accessibilityLabel="Yükleniyor">
      <View style={s.kimlik}>
        <View style={[s.iskelet, { width: FOTO, height: FOTO, borderRadius: FOTO / 2 }]} />
        <View style={s.kimlikMetin}>
          <View style={[s.iskelet, { width: '70%', height: 18 }]} />
          <View style={[s.iskelet, { width: '45%' }]} />
          <View style={[s.iskelet, { width: '100%', height: 40, borderRadius: kose.s }]} />
        </View>
      </View>
      <View style={s.kimlikMetin}>
        <View style={[s.iskelet, { width: '75%' }]} />
        <View style={[s.iskelet, { width: '55%' }]} />
        <View style={[s.iskelet, { width: '40%' }]} />
      </View>
    </View>
  );
}

const BOS: SosyalPaylasim[] = [];
const anahtar = (p: SosyalPaylasim) => p.id;
const AraCizgi = () => <View style={{ height: ARA }} />;

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  kutu: { margin: bosluk.l, padding: bosluk.l, gap: bosluk.s, borderRadius: kose.l, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar },
  kalin: { fontWeight: '700' },
  anaDugme: { marginTop: bosluk.s, minHeight: 48, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },

  /* Kendi profilindeki kapla aynı (profil.tsx); bloğun iç ölçüleri ProfilUstBlogu'nda. */
  ust: { backgroundColor: renk.yuzey, padding: bosluk.l, gap: bosluk.l },
  /* Yalnız iskelet için: gerçek blok ProfilParcalari'ndaki kimlik ölçüleriyle aynı. */
  kimlik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  kimlikMetin: { flex: 1, minWidth: 0, gap: bosluk.s },
  hakkinda: { gap: bosluk.xs },

  bolumBasligi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 48,
    paddingHorizontal: bosluk.l,
    backgroundColor: renk.yuzey,
    borderBottomWidth: 1,
    borderBottomColor: renk.kenar,
    marginBottom: ARA,
  },
  bolumBasligiMetni: { fontSize: 14, fontWeight: '700', color: renk.vurgu },

  sekmeIcerik: { padding: bosluk.l, gap: bosluk.m, alignItems: 'stretch' },
  hataKutusu: { minHeight: 220 },
  ortaMetin: { textAlign: 'center', color: renk.ikincil },
  sutunlar: { gap: ARA },
  iskelet: { height: 12, borderRadius: 6, backgroundColor: renk.iskelet },
  basili: { opacity: 0.8 },
});

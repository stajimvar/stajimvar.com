import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { OneriSeridi, useKisiOnerileri } from '../../src/bilesenler/OneriSeridi';
import { usePaylasimEylemleri } from '../../src/bilesenler/PaylasimEylemleri';
import { PaylasimIskeleti, PaylasimKarti, useEtkilesim } from '../../src/bilesenler/PaylasimKarti';
import { Simge } from '../../src/bilesenler/Simge';
import { YaziPaylasimKutusu } from '../../src/bilesenler/YaziPaylasimKutusu';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { istenecekKimlikler } from '../../src/veri/akis-yukleme';
import { useOturum } from '../../src/veri/hesap';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import {
  akisEskiMi,
  akisiGetir,
  ekranHataTuru,
  kendiSosyalProfilimiGetir,
  PAYLASIM_TURLERI,
  paylasabilirMi,
  resmiSesiAc,
  SosyalHata,
  type AkisPaylasimi,
  type BegeniDurumu,
  type KendiSosyalProfilim,
  type PaylasimTuru,
} from '../../src/veri/topluluk';

/*
  TOPLULUK (mobil B6-5; webin telefon görünümü 25 Aralık 2026).

  · Misafire içerik yok: paylaşımlar yalnız giriş yapmış kullanıcıya açık.
  · Sıra web AgimSayfasi'ndaki gibi: hızlı paylaşım, tür süzgeci, kartlar;
    ikinci karttan sonra "Tanışabileceğin kişiler". Web'in üstündeki
    bağlantı daireleri yok: bağlantı yönetimi ekranı uygulamada yok.
  · Kulüpler ayrı ekran (/topluluklar, web'deki gibi); buradaki satır oraya
    götürüyor. Eskiden bu sekmede ikinci dilimdi.
  · Akış sunucu imleciyle sayfalı; aşağı çekme ilk sayfayı yeniden okur.
    Paylaşım tamamlanınca sekmeye dönüşte akış bir kez baştan okunur
    (akisEskiMi); her odakta okumak kaydırma yerini sıfırlardı.
*/
type Suzgec = 'tumu' | PaylasimTuru;

export default function ToplulukSekmesi() {
  const oturum = useOturum();

  if (oturum.durum === 'yukleniyor') {
    return (
      <View style={s.orta}>
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }

  if (oturum.durum === 'misafir') {
    return (
      <ScrollView contentContainerStyle={s.misafir}>
        <Text style={yazi.ekranBasligi}>Topluluk</Text>
        <Text style={yazi.govde}>
          Alanındaki öğrencilerin ve takip ettiğin şirketlerin paylaşımları burada. Paylaşımlar ve alan grupları yalnızca giriş yapmış kullanıcılara açık.
        </Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.anaDugme}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
      </ScrollView>
    );
  }

  return (
    <View style={s.sayfa}>
      <Akis key={oturum.kullaniciId} kullaniciId={oturum.kullaniciId} />
    </View>
  );
}

/* --------------------------------------------------------------- akış */

type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri' };

/*
  AKIŞ PERFORMANSI (Y6). Emülatörde ilk açılış 10 saniyeyi aştı; FlatList
  varsayılanları (initialNumToRender 10, windowSize 21) ilk sayfanın 20
  kartının hepsini bağlıyor, her kart görselini ve beğeni sayısını aynı
  anda istiyordu. Şimdi:
  · Görsel ve beğeni toplamı yalnız görünen kart + öndeki ONDEN_ISTENEN
    kart için istenir (onViewableItemsChanged). Bir kez istenen kart
    "istenebilir" kalır; geri kaydırmada görsel önbellekten gelir.
  · Telefonda bir ekranda ~2 kart (4:5 görsel + başlık) görünüyor:
    initialNumToRender 3, pencere 5 ekran (2 yukarı, 2 aşağı).
  · Kart memo'lu, eylemler kimlik alan sabit işlevler: bir beğeni yalnız
    o kartı yeniden çizer.
*/
const ONDEN_ISTENEN = 2;
/* Kişi önerileri kaçıncı karttan sonra (web); akış daha kısaysa son karttan sonra. */
const ONERI_SIRASI = 2;
const anahtar = (p: AkisPaylasimi) => p.id;
const GORUNURLUK_AYARI = { itemVisiblePercentThreshold: 10, minimumViewTime: 100 };
const AyiriciCizgi = () => <View style={{ height: bosluk.m }} />;

const BOS_LISTE: AkisPaylasimi[] = [];

const AkisSatiri = memo(function AkisSatiri({
  paylasim,
  begeni,
  kayitli,
  hata,
  yorumAdedi,
  benimMi,
  gorselEtkin,
  onBegen,
  onKaydet,
  onMenu,
}: {
  paylasim: AkisPaylasimi;
  begeni: BegeniDurumu | undefined;
  kayitli: boolean;
  hata: string | undefined;
  yorumAdedi: number | undefined;
  benimMi: boolean;
  gorselEtkin: boolean;
  onBegen: (id: string) => void;
  onKaydet: (id: string) => void;
  onMenu: (p: AkisPaylasimi) => void;
}) {
  return (
    <PaylasimKarti
      paylasim={paylasim}
      begeni={begeni}
      kayitli={kayitli}
      hata={hata}
      benimMi={benimMi}
      gorselEtkin={gorselEtkin}
      onBegen={() => onBegen(paylasim.id)}
      onKaydet={() => onKaydet(paylasim.id)}
      onMenu={() => onMenu(paylasim)}
      onAc={() => router.push({ pathname: '/paylasim/[id]', params: { id: paylasim.id } })}
      onYorum={() => router.push({ pathname: '/paylasim/[id]', params: { id: paylasim.id, yorum: '1' } })}
      yorumAdedi={yorumAdedi}
    />
  );
});

function Akis({ kullaniciId }: { kullaniciId: string }) {
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [liste, setListe] = useState<AkisPaylasimi[]>([]);
  const [imlec, setImlec] = useState<string | null>(null);
  const [sonMu, setSonMu] = useState(true);
  const [sessiz, setSessiz] = useState(false);
  const [yenileniyor, setYenileniyor] = useState(false);
  const [dahaYukleniyor, setDahaYukleniyor] = useState(false);
  const [dahaHatasi, setDahaHatasi] = useState(false);
  const [gizliler, setGizliler] = useState<Set<string>>(new Set());
  const [sesHatasi, setSesHatasi] = useState<string | null>(null);
  const etk = useEtkilesim(kullaniciId, { sayilarGorunurlukle: true });
  const { durumuOku, sayilariIste, begeniDegistir, kayitDegistir } = etk;
  const [istenebilir, setIstenebilir] = useState<Set<string>>(new Set());
  const [suzgec, setSuzgec] = useState<Suzgec>('tumu');
  /* Kutudaki fotoğraf, paylaşım ön koşulu ve önerilerin alanı aynı satırdan; ekran ömründe bir okuma. */
  const [profilim, setProfilim] = useState<KendiSosyalProfilim | null | undefined>(undefined);
  const [oneriGorundu, setOneriGorundu] = useState(false);
  useEffect(() => {
    let canli = true;
    kendiSosyalProfilimiGetir(kullaniciId).then(
      (p) => canli && setProfilim(p),
      () => canli && setProfilim(null),
    );
    return () => {
      canli = false;
    };
  }, [kullaniciId]);
  /* Üst üste okumalarda yalnız en son isteğin sonucu yazılır (mesajlar.tsx kalıbı). */
  const sira = useRef(0);

  const yukle = useCallback(
    (bicim: 'ilk' | 'sessiz' | 'cekme') => {
      const benim = ++sira.current;
      if (bicim === 'ilk') setDurum({ durum: 'yukleniyor' });
      if (bicim === 'cekme') setYenileniyor(true);
      setDahaHatasi(false);
      akisiGetir(kullaniciId)
        .then(
          (sayfa) => {
            if (benim !== sira.current) return;
            setListe(sayfa.paylasimlar);
            setImlec(sayfa.imlec);
            setSonMu(sayfa.sonMu);
            setSessiz(sayfa.sessiz);
            setDurum({ durum: 'veri' });
            void durumuOku(
              sayfa.paylasimlar.map((p) => p.id),
              true,
            );
          },
          (e) => {
            if (benim !== sira.current) return;
            /* Tazelemede liste varsa yerinde kalır; ilk okumada hata ekranı. */
            setDurum((d) => (bicim !== 'ilk' && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) }));
          },
        )
        .finally(() => {
          if (bicim === 'cekme') setYenileniyor(false);
        });
    },
    [kullaniciId, durumuOku],
  );

  useEffect(() => {
    yukle('ilk');
  }, [yukle]);

  useFocusEffect(
    useCallback(() => {
      if (akisEskiMi()) yukle('ilk');
    }, [yukle]),
  );

  const dahaYukle = () => {
    if (sonMu || dahaYukleniyor || !imlec || durum.durum !== 'veri') return;
    const benim = sira.current;
    setDahaYukleniyor(true);
    setDahaHatasi(false);
    akisiGetir(kullaniciId, { oncesi: imlec })
      .then(
        (sayfa) => {
          if (benim !== sira.current) return;
          setListe((l) => {
            const var_ = new Set(l.map((p) => p.id));
            return [...l, ...sayfa.paylasimlar.filter((p) => !var_.has(p.id))];
          });
          setImlec(sayfa.imlec);
          setSonMu(sayfa.sonMu);
          void durumuOku(
            sayfa.paylasimlar.map((p) => p.id),
            false,
          );
        },
        () => {
          if (benim === sira.current) setDahaHatasi(true);
        },
      )
      .finally(() => setDahaYukleniyor(false));
  };

  const eylemler = usePaylasimEylemleri({
    kullaniciId,
    onEngellendi: (yazarId) => {
      setListe((l) => l.filter((p) => p.yazarId !== yazarId));
      yukle('sessiz');
    },
    onSikayetEdildi: (postId) => setGizliler((g) => new Set(g).add(postId)),
    /* Web'deki gibi: resmî kartlar yerelden kalkar, "Sesi aç" satırı belirir. */
    onSessizeAlindi: () => {
      setSessiz(true);
      setListe((l) => l.filter((p) => !p.resmiMi));
    },
  });

  /* Her çizimde yeni dizi FlatList'in görünürlük kaydını sıfırlıyordu; yalnız liste, gizliler ya da süzgeç değişince. */
  const gorunen = useMemo(
    () => liste.filter((p) => !gizliler.has(p.id) && (suzgec === 'tumu' || p.tur === suzgec)),
    [liste, gizliler, suzgec],
  );
  const gorunenRef = useRef(gorunen);
  gorunenRef.current = gorunen;
  const sayilariIsteRef = useRef(sayilariIste);
  sayilariIsteRef.current = sayilariIste;
  const eylemRef = useRef(eylemler);
  eylemRef.current = eylemler;
  const menuyuAc = useCallback((p: AkisPaylasimi) => eylemRef.current.menuyuAc(p), []);

  /* FlatList bu işlevin değişmesini desteklemiyor: ref'lerle sabit. */
  const gorunurlukDegisti = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const idler = istenecekKimlikler(
      viewableItems.map((v) => v.index),
      gorunenRef.current.map((p) => p.id),
      ONDEN_ISTENEN,
    );
    if (viewableItems.some((v) => (v.index ?? 0) >= ONERI_SIRASI - 1) || gorunenRef.current.length < ONERI_SIRASI) setOneriGorundu(true);
    if (!idler.length) return;
    setIstenebilir((k) => (idler.every((id) => k.has(id)) ? k : new Set([...k, ...idler])));
    sayilariIsteRef.current(idler);
  }).current;

  /* Süzgeçliyken öneri yok: seçilen türün arasına başka bir şey girmesin. */
  const oneriYeri = suzgec === 'tumu' ? Math.min(ONERI_SIRASI, gorunen.length) - 1 : -1;
  const { kisiler, istekler, kur } = useKisiOnerileri(kullaniciId, profilim?.bolumId ?? null, oneriGorundu || (durum.durum === 'veri' && liste.length === 0));
  /* Nesne yalnız öneri durumu değişince yenilensin: renderItem sabit kalsın. */
  const oneriler = useMemo(() => ({ kisiler, istekler, kur }), [kisiler, istekler, kur]);
  const renderItem = useCallback(
    ({ item, index }: { item: AkisPaylasimi; index: number }) => (
      <>
        <View style={s.kartKabi}>
          <AkisSatiri
            paylasim={item}
            begeni={etk.begeniler.get(item.id)}
            kayitli={etk.kayitlilar.has(item.id)}
            hata={etk.hatalar.get(item.id)}
            yorumAdedi={etk.yorumSayilari.get(item.id)}
            benimMi={item.yazarId === kullaniciId}
            gorselEtkin={istenebilir.has(item.id)}
            onBegen={begeniDegistir}
            onKaydet={kayitDegistir}
            onMenu={menuyuAc}
          />
        </View>
        {index === oneriYeri ? <OneriSeridi {...oneriler} /> : null}
      </>
    ),
    [etk.begeniler, etk.kayitlilar, etk.hatalar, etk.yorumSayilari, istenebilir, kullaniciId, begeniDegistir, kayitDegistir, menuyuAc, oneriYeri, oneriler],
  );

  /* Yeni paylaşım süzgecin dışında kalıp "gitmedi" sanılmasın. */
  const paylasildi = () => {
    setSuzgec('tumu');
    yukle('sessiz');
  };

  const sesiAc = () => {
    setSesHatasi(null);
    resmiSesiAc(kullaniciId).then(
      () => yukle('sessiz'),
      (e) => setSesHatasi(e instanceof SosyalHata ? e.message : 'Sesi açılamadı. Yeniden deneyebilirsin.'),
    );
  };

  /*
    Dört durum da aynı listenin içinde: yükleme bitince ya da hata
    düzelince paylaşım kutusu yeniden bağlanmıyor, yazılan metin kaybolmuyor.
  */
  const hazir = durum.durum === 'veri';
  return (
    <>
      <FlatList
        data={hazir ? gorunen : BOS_LISTE}
        keyExtractor={anahtar}
        contentContainerStyle={s.liste}
        keyboardShouldPersistTaps="handled"
        ItemSeparatorComponent={AyiriciCizgi}
        renderItem={renderItem}
        onViewableItemsChanged={gorunurlukDegisti}
        viewabilityConfig={GORUNURLUK_AYARI}
        initialNumToRender={3}
        maxToRenderPerBatch={3}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        onEndReached={dahaYukle}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle('cekme')} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
        ListHeaderComponent={
          <View style={s.bas}>
            <YaziPaylasimKutusu
              ad={profilim?.gorunenAd ?? profilim?.kullaniciAdi ?? 'Sen'}
              avatarYolu={profilim?.avatarYolu ?? null}
              izin={profilim === undefined ? undefined : paylasabilirMi(profilim)}
              sirketMi={Boolean(profilim?.sirketId)}
              onTamamlandi={paylasildi}
            />
            <TurSuzgeci secili={suzgec} onSec={setSuzgec} />
            <Pressable accessibilityRole="link" onPress={() => router.push('/topluluklar')} style={({ pressed }) => [s.kulupler, pressed && s.basili]}>
              <Simge ad="users" boyut={20} renk={renk.vurgu} />
              <Text style={s.kulupMetni}>Kulüpler</Text>
              <Simge ad="chevron-right" boyut={18} renk={renk.soluk} />
            </Pressable>
            {sessiz ? (
              <View style={s.sessizSatiri}>
                <Text style={[yazi.ikincil, s.esnek]}>StajımVar'ın resmî içerikleri sessizde.</Text>
                <Pressable accessibilityRole="button" onPress={sesiAc} style={({ pressed }) => [s.metinDugme, pressed && s.basili]}>
                  <Text style={s.metinDugmeYazi}>Sesi aç</Text>
                </Pressable>
                {sesHatasi ? <Text style={s.hata}>{sesHatasi}</Text> : null}
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          durum.durum === 'yukleniyor' ? (
            <View style={s.kartKabi} accessible accessibilityLabel="Yükleniyor">
              <PaylasimIskeleti />
            </View>
          ) : durum.durum === 'hata' ? (
            <View style={s.hataAlani}>
              <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle('ilk')} sunucuMetni="Akış şu an yüklenemedi." />
            </View>
          ) : suzgec !== 'tumu' ? (
            <View style={s.bos}>
              {/* Sayfalı akış: devamı varsa "hiç yok" denemez, yalnız yüklenenler biliniyor. */}
              <Text style={[yazi.govde, s.bosBaslik]}>{sonMu ? 'Bu türde henüz paylaşım yok.' : 'Yüklenen paylaşımlarda bu tür yok.'}</Text>
              {!sonMu ? (
                <Pressable accessibilityRole="button" disabled={dahaYukleniyor} onPress={dahaYukle} style={({ pressed }) => [s.metinDugme, pressed && s.basili]}>
                  <Text style={s.metinDugmeYazi}>Daha eskileri yükle</Text>
                </Pressable>
              ) : null}
              <Pressable accessibilityRole="button" onPress={() => setSuzgec('tumu')} style={({ pressed }) => [s.metinDugme, pressed && s.basili]}>
                <Text style={s.metinDugmeYazi}>Tüm paylaşımlara dön</Text>
              </Pressable>
            </View>
          ) : (
            <>
              <View style={s.bos}>
                <Text style={[yazi.govde, s.bosBaslik]}>Akışın henüz boş</Text>
                <Text style={[yazi.ikincil, s.bosMetin]}>
                  Akışın, mesleki alanındaki öğrencilerin paylaşımlarından ve takip ettiğin şirketlerden oluşuyor.
                </Text>
              </View>
              <OneriSeridi {...oneriler} />
            </>
          )
        }
        ListFooterComponent={
          dahaYukleniyor ? (
            <ActivityIndicator style={s.altGosterge} color={renk.vurgu} accessibilityLabel="Daha fazla paylaşım yükleniyor" />
          ) : dahaHatasi ? (
            <View style={s.dahaHata}>
              <Text style={yazi.ikincil}>Daha fazla paylaşım yüklenemedi.</Text>
              <Pressable accessibilityRole="button" onPress={dahaYukle} style={({ pressed }) => [s.metinDugme, pressed && s.basili]}>
                <Text style={s.metinDugmeYazi}>Tekrar dene</Text>
              </Pressable>
            </View>
          ) : undefined
        }
      />
      {eylemler.katman}
    </>
  );
}

/*
  TÜR SÜZGECİ — yüklü paylaşımlarda, istek atmadan (web de böyle). Haplar
  kaydırmadan yayılıyor (kullanıcı kuralı); sığmayan alt satıra iniyor,
  kesilmiyor. "Soru & Cevap" web AgimSayfasi'ndaki süzgeç adı.
*/
function TurSuzgeci({ secili, onSec }: { secili: Suzgec; onSec: (x: Suzgec) => void }) {
  const secenekler: { id: Suzgec; ad: string }[] = [{ id: 'tumu', ad: 'Tümü' }, ...PAYLASIM_TURLERI.map((t) => ({ id: t.deger, ad: t.deger === 'soru' ? 'Soru & Cevap' : t.cogul }))];
  return (
    <View style={s.suzgec}>
      {secenekler.map((x) => {
        const aktif = x.id === secili;
        return (
          <Pressable
            key={x.id}
            accessibilityRole="button"
            accessibilityState={{ selected: aktif }}
            onPress={() => onSec(x.id)}
            style={({ pressed }) => [s.hap, aktif && s.hapEtkin, pressed && s.basili]}
          >
            <Text style={[s.hapMetni, aktif && s.hapMetniEtkin]} numberOfLines={1} maxFontSizeMultiplier={1.2}>
              {x.ad}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  misafir: { padding: bosluk.xl, gap: bosluk.l, backgroundColor: renk.zemin, flexGrow: 1 },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.6 },
  liste: { paddingBottom: bosluk.xl, flexGrow: 1 },
  bas: { gap: bosluk.m, marginBottom: bosluk.m },
  kartKabi: { marginHorizontal: 10 },
  hataAlani: { minHeight: 260 },
  /* Paylar 360 dp'de beş hapı tek satırda tutacak kadar: 6'lık payda "Etkinlikler" tek başına alt satıra düşüyordu. */
  suzgec: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, paddingHorizontal: 10 },
  hap: {
    flexGrow: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4,
    borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey,
  },
  hapEtkin: { borderColor: renk.vurgu, backgroundColor: renk.vurgu },
  hapMetni: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.metinKoyu },
  hapMetniEtkin: { color: renk.vurguMetin },
  kulupler: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 10, paddingHorizontal: 14,
    borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey,
  },
  kulupMetni: { flex: 1, fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  bos: { alignItems: 'center', paddingTop: bosluk.xl, paddingHorizontal: bosluk.l, gap: bosluk.xs },
  bosBaslik: { textAlign: 'center', fontWeight: '700' },
  bosMetin: { textAlign: 'center' },
  altGosterge: { paddingVertical: bosluk.l },
  dahaHata: { alignItems: 'center', paddingVertical: bosluk.l, gap: bosluk.xs },
  sessizSatiri: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: bosluk.s, marginHorizontal: 10,
    paddingHorizontal: 14, paddingVertical: 4, borderRadius: kose.l, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.griKenar,
  },
  metinDugme: { minHeight: 44, justifyContent: 'center', paddingHorizontal: bosluk.s },
  metinDugmeYazi: { color: renk.vurguKoyu, fontSize: 15, fontWeight: '700' },
  hata: { color: '#B91C1C', fontSize: 14, fontWeight: '600', width: '100%' },
});

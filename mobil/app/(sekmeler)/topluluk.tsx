import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { KapsamSecici } from '../../src/bilesenler/KapsamSecici';
import { usePaylasimEylemleri } from '../../src/bilesenler/PaylasimEylemleri';
import { PaylasimIskeleti, PaylasimKarti, useEtkilesim } from '../../src/bilesenler/PaylasimKarti';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { istenecekKimlikler } from '../../src/veri/akis-yukleme';
import { useOturum } from '../../src/veri/hesap';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import {
  akisEskiMi,
  akisiGetir,
  ekranHataTuru,
  resmiSesiAc,
  SosyalHata,
  toplulugaKatil,
  topluluklariGetir,
  topluluktanAyril,
  type AkisPaylasimi,
  type AlanToplulugu,
  type BegeniDurumu,
} from '../../src/veri/topluluk';

/*
  TOPLULUK (mobil B6-5): web'in Ağım akışı ve Alan grupları sayfası.

  · Misafire içerik yok: paylaşımlar ve gruplar yalnız giriş yapmış
    kullanıcıya açık (web PaylasimSayfasi / TopluluklarSayfasi).
  · Üstte tek parça seçici (Akış / Topluluklar): yatay çip satırı yok
    (kullanıcı kuralı). Yanında "Paylaş"; ön koşul oluşturma ekranında
    okunup orada anlatılıyor.
  · Akış sunucu imleciyle sayfalı; aşağı çekme ilk sayfayı yeniden okur.
    Paylaşım tamamlanınca sekmeye dönüşte akış bir kez baştan okunur
    (akisEskiMi); her odakta okumak kaydırma yerini sıfırlardı.
*/
type Bolum = 'akis' | 'topluluklar';
const BOLUMLER: { id: Bolum; etiket: string }[] = [
  { id: 'akis', etiket: 'Akış' },
  { id: 'topluluklar', etiket: 'Topluluklar' },
];

export default function ToplulukSekmesi() {
  const oturum = useOturum();
  const [bolum, setBolum] = useState<Bolum>('akis');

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
      <View style={s.ustSatir}>
        <View style={s.esnek}>
          <KapsamSecici<Bolum> secili={bolum} onSec={setBolum} secenekler={BOLUMLER} />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fotoğraf paylaş"
          onPress={() => router.push('/paylasim-olustur')}
          style={({ pressed }) => [s.paylasDugme, pressed && s.basili]}
        >
          <Ionicons name="add" size={20} color={renk.vurguMetin} />
          <Text style={s.paylasMetni}>Paylaş</Text>
        </Pressable>
      </View>
      {bolum === 'akis' ? <Akis kullaniciId={oturum.kullaniciId} /> : <Topluluklar />}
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
const anahtar = (p: AkisPaylasimi) => p.id;
const GORUNURLUK_AYARI = { itemVisiblePercentThreshold: 10, minimumViewTime: 100 };
const AyiriciCizgi = () => <View style={{ height: bosluk.l }} />;

const AkisSatiri = memo(function AkisSatiri({
  paylasim,
  begeni,
  kayitli,
  hata,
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

  /* Her çizimde yeni dizi FlatList'in görünürlük kaydını sıfırlıyordu; yalnız liste ya da gizliler değişince. */
  const gorunen = useMemo(() => liste.filter((p) => !gizliler.has(p.id)), [liste, gizliler]);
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
    if (!idler.length) return;
    setIstenebilir((k) => (idler.every((id) => k.has(id)) ? k : new Set([...k, ...idler])));
    sayilariIsteRef.current(idler);
  }).current;

  const renderItem = useCallback(
    ({ item }: { item: AkisPaylasimi }) => (
      <AkisSatiri
        paylasim={item}
        begeni={etk.begeniler.get(item.id)}
        kayitli={etk.kayitlilar.has(item.id)}
        hata={etk.hatalar.get(item.id)}
        benimMi={item.yazarId === kullaniciId}
        gorselEtkin={istenebilir.has(item.id)}
        onBegen={begeniDegistir}
        onKaydet={kayitDegistir}
        onMenu={menuyuAc}
      />
    ),
    [etk.begeniler, etk.kayitlilar, etk.hatalar, istenebilir, kullaniciId, begeniDegistir, kayitDegistir, menuyuAc],
  );

  const sesiAc = () => {
    setSesHatasi(null);
    resmiSesiAc(kullaniciId).then(
      () => yukle('sessiz'),
      (e) => setSesHatasi(e instanceof SosyalHata ? e.message : 'Sesi açılamadı. Yeniden deneyebilirsin.'),
    );
  };

  if (durum.durum === 'yukleniyor') {
    return (
      <View style={s.icerik} accessible accessibilityLabel="Yükleniyor">
        <PaylasimIskeleti />
      </View>
    );
  }
  if (durum.durum === 'hata') {
    return <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle('ilk')} sunucuMetni="Akış şu an yüklenemedi." />;
  }


  return (
    <>
      <FlatList
        data={gorunen}
        keyExtractor={anahtar}
        contentContainerStyle={s.icerik}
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
          sessiz ? (
            <View style={s.sessizSatiri}>
              <Text style={[yazi.ikincil, s.esnek]}>StajımVar'ın resmî içerikleri sessizde.</Text>
              <Pressable accessibilityRole="button" onPress={sesiAc} style={({ pressed }) => [s.metinDugme, pressed && s.basili]}>
                <Text style={s.metinDugmeYazi}>Sesi aç</Text>
              </Pressable>
              {sesHatasi ? <Text style={s.hata}>{sesHatasi}</Text> : null}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={s.bos}>
            <Text style={[yazi.govde, s.bosBaslik]}>Akışın henüz boş</Text>
            <Text style={[yazi.ikincil, s.bosMetin]}>
              Akışın, mesleki alanındaki öğrencilerin paylaşımlarından ve takip ettiğin şirketlerden oluşuyor.
            </Text>
          </View>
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

/* --------------------------------------------------------- topluluklar */

type GrupDurumu = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: AlanToplulugu[] };

/*
  Web TopluluklarSayfasi'nın listesi: ad, üye sayısı (yalnız üyeye ve
  yalnız geldiyse), Katıl/Ayrıl (yalnız uygun ya da üye olunan grupta).
  İYİMSER GÜNCELLEME YOK: katıl/ayrıl sonrası liste sunucudan yeniden
  okunur; üye sayısı istemcide artırılmaz (web'deki gerekçe). Web'in grup
  ayrıntı sayfası listede olmayan bir bilgi göstermediği için ayrı ekran yok.
*/
function Topluluklar() {
  const [durum, setDurum] = useState<GrupDurumu>({ durum: 'yukleniyor' });
  const [islemdeki, setIslemdeki] = useState<string | null>(null);
  const [islemHatasi, setIslemHatasi] = useState<string | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback((bicim: 'ilk' | 'sessiz' | 'cekme') => {
    if (bicim === 'ilk') setDurum({ durum: 'yukleniyor' });
    if (bicim === 'cekme') setYenileniyor(true);
    return topluluklariGetir()
      .then(
        (liste) => setDurum({ durum: 'veri', liste }),
        (e) => setDurum((d) => (bicim !== 'ilk' && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
      )
      .finally(() => setYenileniyor(false));
  }, []);

  useEffect(() => {
    void yukle('ilk');
  }, [yukle]);

  const uyelikDegistir = async (t: AlanToplulugu) => {
    if (islemdeki) return;
    setIslemdeki(t.sektorId);
    setIslemHatasi(null);
    try {
      if (t.uyeMiyim) await topluluktanAyril(t.sektorId);
      else await toplulugaKatil(t.sektorId);
      await yukle('sessiz');
    } catch (e) {
      setIslemHatasi(e instanceof SosyalHata ? e.message : 'İşlem tamamlanamadı. Yeniden deneyebilirsin.');
    } finally {
      setIslemdeki(null);
    }
  };

  if (durum.durum === 'yukleniyor') {
    return (
      <View style={s.orta}>
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }
  if (durum.durum === 'hata') {
    return <BaglantiHatasi tur={durum.tur} onTekrar={() => void yukle('ilk')} sunucuMetni="Alan grupları alınamadı. Üyeliğinde bir değişiklik olmadı." />;
  }

  const uygunVarMi = durum.liste.some((t) => t.uygunMu);

  return (
    <FlatList
      data={durum.liste}
      keyExtractor={(t) => t.sektorId}
      contentContainerStyle={s.icerik}
      ItemSeparatorComponent={() => <View style={{ height: bosluk.s }} />}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => void yukle('cekme')} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
      ListHeaderComponent={
        <View style={s.grupBasi}>
          <Text style={yazi.bolumBasligi} accessibilityRole="header">
            Alan grupları
          </Text>
          <Text style={yazi.ikincil}>
            Bölümünün alanına açık gruba katılabilirsin. Üyelik profil görünürlüğünden ayrı: katılmak ya da ayrılmak profilini değiştirmiyor.
          </Text>
          {durum.liste.length > 0 && !uygunVarMi ? <Text style={[yazi.ikincil, s.not]}>Bölümün için grup henüz tanımlı değil.</Text> : null}
          {islemHatasi ? (
            <Text style={s.hata} accessibilityLiveRegion="polite">
              {islemHatasi}
            </Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={<Text style={[yazi.ikincil, s.not]}>Şu anda açık bir alan grubu yok.</Text>}
      renderItem={({ item: t }) => {
        const suruyor = islemdeki === t.sektorId;
        const etiket = t.uyeMiyim ? (suruyor ? 'Ayrılıyor…' : 'Ayrıl') : suruyor ? 'Katılıyor…' : 'Katıl';
        return (
          <View style={s.grupSatiri}>
            <View style={s.grupSimgesi} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              <Ionicons name="people-outline" size={20} color={renk.ikincil} />
            </View>
            <View style={s.esnek}>
              <Text style={yazi.kartBasligi} numberOfLines={2}>
                {t.ad}
              </Text>
              {/* Sayı yalnız üyede ve yalnız geldiyse; null iken satır yok (web). */}
              {t.uyeMiyim && t.uyeSayisi !== null ? <Text style={yazi.kucuk}>{t.uyeSayisi} üye</Text> : null}
            </View>
            {/* Uygun olmayan grupta düğme hiç çizilmiyor: her basışta reddedilecek eylem yok (web). */}
            {t.uyeMiyim || t.uygunMu ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${t.ad}: ${etiket}`}
                disabled={islemdeki !== null}
                onPress={() => void uyelikDegistir(t)}
                style={({ pressed }) => [t.uyeMiyim ? s.ikinciKucuk : s.anaKucuk, (pressed || islemdeki !== null) && s.basili]}
              >
                <Text style={t.uyeMiyim ? s.ikinciKucukMetni : s.anaKucukMetni}>{etiket}</Text>
              </Pressable>
            ) : null}
          </View>
        );
      }}
    />
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  misafir: { padding: bosluk.xl, gap: bosluk.l, backgroundColor: renk.zemin, flexGrow: 1 },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ustSatir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s, paddingHorizontal: bosluk.l, paddingTop: bosluk.l },
  esnek: { flex: 1, minWidth: 0 },
  paylasDugme: {
    minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 2, paddingHorizontal: bosluk.m,
    borderRadius: kose.m, backgroundColor: renk.vurgu,
  },
  paylasMetni: { color: renk.vurguMetin, fontSize: 15, fontWeight: '700' },
  basili: { opacity: 0.6 },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl, flexGrow: 1 },
  bos: { paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l, gap: bosluk.xs },
  bosBaslik: { textAlign: 'center', fontWeight: '700' },
  bosMetin: { textAlign: 'center' },
  altGosterge: { paddingVertical: bosluk.l },
  dahaHata: { alignItems: 'center', paddingVertical: bosluk.l, gap: bosluk.xs },
  sessizSatiri: {
    flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: bosluk.s, marginBottom: bosluk.l,
    padding: bosluk.m, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar,
  },
  metinDugme: { minHeight: 44, justifyContent: 'center', paddingHorizontal: bosluk.s },
  metinDugmeYazi: { color: renk.vurguKoyu, fontSize: 15, fontWeight: '700' },
  hata: { color: '#B91C1C', fontSize: 14, fontWeight: '600', width: '100%' },
  grupBasi: { gap: bosluk.s, marginBottom: bosluk.l },
  not: { paddingVertical: bosluk.s },
  grupSatiri: {
    minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, padding: bosluk.m,
    borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar,
  },
  grupSimgesi: { width: 40, height: 40, borderRadius: kose.m, backgroundColor: renk.zemin, alignItems: 'center', justifyContent: 'center' },
  anaKucuk: { minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.tam, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaKucukMetni: { color: renk.vurguMetin, fontSize: 14, fontWeight: '700' },
  ikinciKucuk: { minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  ikinciKucukMetni: { color: renk.metin, fontSize: 14, fontWeight: '700' },
});

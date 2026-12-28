import { router } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { FlatList, Platform, RefreshControl, StyleSheet, useWindowDimensions, View } from 'react-native';
import { bosluk } from '../tema/olcu';
import { renk } from '../tema/renkler';
import { istenecekKimlikler } from '../veri/akis-yukleme';
import { paylasimiAlanaAc, type AkisPaylasimi, type SosyalPaylasim } from '../veri/topluluk';
import { usePaylasimEylemleri } from './PaylasimEylemleri';
import { PaylasimKarti, useEtkilesim } from './PaylasimKarti';
import { ARA, GORUNURLUK_AYARI, kareBoyu, PaylasimKaresi, SUTUN } from './ProfilParcalari';

/*
  PROFİLİN KAYAN GÖVDESİ — kendi profilin ve başkasınınki aynı liste
  (web ProfilPaylasimListesi + PaylasimIzgarasi, 25 Aralık 2026).

  · 'liste': akıştaki kartın kendisi, alt alta. 'medya': 3 sütun kare.
    'metin': satır yok, yalnız `bos` (Hakkında).
  · TEK FlatList: numColumns çalışırken değiştirilemiyor, `key` ile yeniden
    kurmak da başlıktaki paylaşım kutusunu ve arayış kartını sıfırlardı.
    Izgara bu yüzden üçerli SATIR olarak veriliyor.
  · Beğeni ve kayıt durumu yalnız 'liste' görünürken ve toplu okunuyor;
    beğeni toplamı ve görseller yalnız görünen kart ve bir sonrası için
    (Topluluk akışıyla aynı kural).
*/
export type ProfilGorunumTuru = 'liste' | 'medya' | 'metin';
type Satir = { anahtar: string; kartlar: SosyalPaylasim[] };

const satirAnahtari = (x: Satir) => x.anahtar;
const BOS: Satir[] = [];

const ProfilKarti = memo(function ProfilKarti({
  paylasim,
  yazar,
  yazarId,
  etk,
  benimMi,
  etkin,
  onMenu,
  onAlanaAc,
}: {
  paylasim: SosyalPaylasim;
  yazar: AkisPaylasimi['yazar'];
  yazarId: string;
  etk: ReturnType<typeof useEtkilesim>;
  benimMi: boolean;
  etkin: boolean;
  onMenu: (p: AkisPaylasimi) => void;
  onAlanaAc: (postId: string) => Promise<void>;
}) {
  const p: AkisPaylasimi = { ...paylasim, yazarId, resmiMi: paylasim.kitle === 'resmi', yazar };
  return (
    <View style={s.kart}>
      <PaylasimKarti
        paylasim={p}
        begeni={etk.begeniler.get(p.id)}
        kayitli={etk.kayitlilar.has(p.id)}
        hata={etk.hatalar.get(p.id)}
        benimMi={benimMi}
        yazarBaglantisi={false}
        gorselEtkin={etkin}
        onBegen={() => etk.begeniDegistir(p.id)}
        onKaydet={() => etk.kayitDegistir(p.id)}
        onMenu={() => onMenu(p)}
        onAc={() => router.push({ pathname: '/paylasim/[id]', params: { id: p.id } })}
        onYorum={() => router.push({ pathname: '/paylasim/[id]', params: { id: p.id, yorum: '1' } })}
        yorumAdedi={etk.yorumSayilari.get(p.id)}
        onAlanaAc={benimMi ? () => onAlanaAc(p.id) : undefined}
      />
    </View>
  );
});

export function ProfilListesi({
  kullaniciId,
  yazarId,
  yazar,
  paylasimlar,
  gorunum,
  ust,
  bos,
  yenileniyor,
  onYenile,
}: {
  kullaniciId: string | null;
  yazarId: string;
  yazar: AkisPaylasimi['yazar'];
  /** Yüklenmeden boş dizi; durum cümlesi `bos`ta. */
  paylasimlar: SosyalPaylasim[];
  gorunum: ProfilGorunumTuru;
  ust: ReactElement;
  bos: ReactElement;
  yenileniyor: boolean;
  onYenile: () => void;
}) {
  const { width } = useWindowDimensions();
  const kare = kareBoyu(width);
  const etk = useEtkilesim(kullaniciId, { sayilarGorunurlukle: true });
  const { durumuOku, sayilariIste } = etk;
  const benimMi = kullaniciId === yazarId;

  const [gizliler, setGizliler] = useState<Set<string>>(() => new Set());
  const eylemler = usePaylasimEylemleri({
    kullaniciId,
    /* Engelden sonra bu profil okunamıyor: geri dönülür (paylaşım ayrıntısıyla aynı). */
    onEngellendi: () => router.back(),
    onSikayetEdildi: (id) => setGizliler((g) => new Set(g).add(id)),
    onSessizeAlindi: () => undefined,
  });
  const eylemRef = useRef(eylemler);
  eylemRef.current = eylemler;
  const menuyuAc = useCallback((p: AkisPaylasimi) => eylemRef.current.menuyuAc(p), []);

  /* Sunucu kabul edince kitle burada da değişiyor: düğme, liste yeniden okunmadan kalksın. */
  const [acilanlar, setAcilanlar] = useState<Set<string>>(() => new Set());
  const alanaAc = useCallback(async (postId: string) => {
    await paylasimiAlanaAc(postId);
    setAcilanlar((a) => new Set(a).add(postId));
  }, []);

  const satirlar = useMemo<Satir[]>(() => {
    if (gorunum === 'metin') return BOS;
    const acik = paylasimlar.filter((p) => !gizliler.has(p.id)).map((p) => (acilanlar.has(p.id) ? { ...p, kitle: 'profil' as const } : p));
    if (gorunum === 'liste') return acik.map((p) => ({ anahtar: p.id, kartlar: [p] }));
    const fotografli = acik.filter((p) => p.gorselSayisi > 0);
    const l: Satir[] = [];
    for (let i = 0; i < fotografli.length; i += SUTUN) l.push({ anahtar: `i-${fotografli[i].id}`, kartlar: fotografli.slice(i, i + SUTUN) });
    return l;
  }, [paylasimlar, gorunum, gizliler, acilanlar]);

  const kimlikler = paylasimlar.map((p) => p.id).join(',');
  const okunan = useRef('');
  useEffect(() => {
    if (gorunum !== 'liste' || !kimlikler || okunan.current === kimlikler) return;
    okunan.current = kimlikler;
    void durumuOku(kimlikler.split(','), true).then(() => sayilariRef.current(sonGorunen.current));
  }, [gorunum, kimlikler, paylasimlar, durumuOku]);

  const [istenebilir, setIstenebilir] = useState<Set<string>>(() => new Set());
  const satirRef = useRef(satirlar);
  satirRef.current = satirlar;
  const gorunumRef = useRef(gorunum);
  gorunumRef.current = gorunum;
  const sayilariRef = useRef(sayilariIste);
  sayilariRef.current = sayilariIste;
  /* Sayı isteği durum okumasının sıfırlamasına denk gelirse kaybolmasın: okuma bitince görünenler yeniden istenir. */
  const sonGorunen = useRef<string[]>([]);
  /* FlatList bu işlevin değişmesini desteklemiyor: ref'lerle sabit. */
  const gorunurlukDegisti = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const anahtarlar = new Set(istenecekKimlikler(viewableItems.map((v) => v.index), satirRef.current.map((x) => x.anahtar), 1));
    const idler = satirRef.current.filter((x) => anahtarlar.has(x.anahtar)).flatMap((x) => x.kartlar.map((p) => p.id));
    if (!idler.length) return;
    setIstenebilir((k) => (idler.every((id) => k.has(id)) ? k : new Set([...k, ...idler])));
    if (gorunumRef.current !== 'liste') return;
    sonGorunen.current = idler;
    sayilariRef.current(idler);
  }).current;

  const renderItem = useCallback(
    ({ item }: { item: Satir }) =>
      gorunum === 'medya' ? (
        <View style={s.satir}>
          {item.kartlar.map((p) => (
            <PaylasimKaresi key={p.id} paylasim={p} boyut={kare} etkin={istenebilir.has(p.id)} />
          ))}
        </View>
      ) : (
        <ProfilKarti paylasim={item.kartlar[0]} yazar={yazar} yazarId={yazarId} etk={etk} benimMi={benimMi} etkin={istenebilir.has(item.kartlar[0].id)} onMenu={menuyuAc} onAlanaAc={alanaAc} />
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gorunum, kare, istenebilir, yazar, yazarId, benimMi, menuyuAc, alanaAc, etk.begeniler, etk.kayitlilar, etk.hatalar, etk.yorumSayilari],
  );

  return (
    <>
      <FlatList
        style={s.sayfa}
        data={satirlar}
        keyExtractor={satirAnahtari}
        ItemSeparatorComponent={gorunum === 'medya' ? AraCizgi : KartArasi}
        renderItem={renderItem}
        ListHeaderComponent={ust}
        ListEmptyComponent={bos}
        ListFooterComponent={<View style={s.alt} />}
        keyboardShouldPersistTaps="handled"
        onViewableItemsChanged={gorunurlukDegisti}
        viewabilityConfig={GORUNURLUK_AYARI}
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => {
              /* Çekince beğeni ve kayıt durumu da yeniden okunsun. */
              okunan.current = '';
              onYenile();
            }} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
      />
      {eylemler.katman}
    </>
  );
}

const AraCizgi = () => <View style={{ height: ARA }} />;
const KartArasi = () => <View style={{ height: 10 }} />;

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  kart: { marginHorizontal: 10 },
  satir: { flexDirection: 'row', gap: ARA },
  alt: { height: bosluk.xl },
});

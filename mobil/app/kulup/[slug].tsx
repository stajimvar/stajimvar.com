import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { KarsiGorseli } from '../../src/bilesenler/KarsiGorseli';
import { KulupBekle, kulupGorselAdresi, KulupMisafir, KuralListesi, useKulubeKatil } from '../../src/bilesenler/KulupParcalari';
import { LOGO_BASLIK } from '../../src/bilesenler/Logo';
import { usePaylasimEylemleri } from '../../src/bilesenler/PaylasimEylemleri';
import { PaylasimIskeleti, PaylasimKarti, useEtkilesim } from '../../src/bilesenler/PaylasimKarti';
import { GORUNURLUK_AYARI } from '../../src/bilesenler/ProfilParcalari';
import { Simge, type SimgeAdi } from '../../src/bilesenler/Simge';
import { YaziPaylasimKutusu } from '../../src/bilesenler/YaziPaylasimKutusu';
import { ilgiKulubuMu, KULUP_GORSELI_OLANLAR, KULUP_KURALLARI, kulupAciklamasi } from '../../src/ortak/ortak';
import { bosluk, golge, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { istenecekKimlikler } from '../../src/veri/akis-yukleme';
import { useOturum } from '../../src/veri/hesap';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import { yazarHedefi } from '../../src/veri/kisi';
import {
  ekranHataTuru,
  kendiSosyalProfilimiGetir,
  kulubeKatilabilirMi,
  kulupAkisiGetir,
  kulupEskiMi,
  kulupteYazabilirMi,
  kulupUyeleriGetir,
  kurucuDurumumuGetir,
  SosyalHata,
  topluluklariGetir,
  topluluktanAyril,
  type AkisPaylasimi,
  type AlanToplulugu,
  type KendiSosyalProfilim,
  type KulupUyesi,
  type KurucuDurumu,
} from '../../src/veri/topluluk';

/*
  KULÜP EKRANI — web KulupSayfasi'nın telefon görünümü (28 Aralık 2026).

  Kulüp profilden bağımsız özel bir grup: içeride yazılan profilde ve ana
  akışta çıkmıyor, profil paylaşımı da burada çıkmıyor.

  · ÜYE OLMAYAN yalnız kulübün ne olduğunu görüyor. Paylaşım ve üye isteği
    ATILMIYOR: o istekler yalnız üyede bağlanan `UyeIcerigi`nde. Asıl sınır
    sunucuda (posts ve community_members politikaları); buradaki ikinci kapı.
  · Üye SAYISI içeride de yazılmıyor (kullanıcı kararı).
  · "Kulüpten Ayrıl" web'de ayarlarda; uygulamada o ekran olmadığı için
    Hakkında'da, web'in onay cümlesiyle.
*/
type Veri = { kulup: AlanToplulugu | null; benim: KendiSosyalProfilim | null; profilOkunamadi: boolean; kurucu: KurucuDurumu | null };
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; veri: Veri };

export default function KulupEkrani() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const oturum = useOturum();
  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Kulüp')} />
      {oturum.durum === 'yukleniyor' ? (
        <KulupBekle />
      ) : oturum.durum === 'misafir' ? (
        <KulupMisafir />
      ) : (
        <Kulup key={`${oturum.kullaniciId}/${slug}`} slug={slug} kullaniciId={oturum.kullaniciId} rol={oturum.rol} />
      )}
    </View>
  );
}

function Kulup({ slug, kullaniciId, rol }: { slug: string; kullaniciId: string; rol: string | null }) {
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [ayriliyor, setAyriliyor] = useState(false);
  const [yenileniyor, setYenileniyor] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);

  const yukle = useCallback(
    async (bicim: 'ilk' | 'sessiz') => {
      if (bicim === 'ilk') setDurum({ durum: 'yukleniyor' });
      try {
        const [liste, profil, kurucular] = await Promise.all([
          topluluklariGetir(),
          kendiSosyalProfilimiGetir(kullaniciId).then(
            (benim) => ({ benim, profilOkunamadi: false }),
            () => ({ benim: null, profilOkunamadi: true }),
          ),
          /* Okunamazsa yalnız rozet satırı ve "ilk 50" sözü çıkmıyor. */
          kurucuDurumumuGetir().catch(() => null),
        ]);
        if (!canli.current) return;
        const kulup = liste.find((k) => k.slug === slug) ?? null;
        setDurum({ durum: 'veri', veri: { kulup, ...profil, kurucu: (kulup && kurucular?.get(kulup.sektorId)) ?? null } });
      } catch (e) {
        if (canli.current) setDurum((d) => (bicim === 'sessiz' && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) }));
      }
    },
    [slug, kullaniciId],
  );
  useEffect(() => {
    void yukle('ilk');
  }, [yukle]);

  const { ac, islemdeki, katman } = useKulubeKatil(() => yukle('sessiz'));

  if (durum.durum === 'yukleniyor') return <KulupBekle />;
  if (durum.durum === 'hata') return <BaglantiHatasi tur={durum.tur} onTekrar={() => void yukle('ilk')} sunucuMetni="Kulüp alınamadı. Üyeliğinde bir değişiklik olmadı." />;
  const { kulup, benim, profilOkunamadi, kurucu } = durum.veri;
  /* "Böyle bir kulüp yok" ile "kapanmış" ayrı cümle değil: hangisi olduğu buradan bilinmiyor (web). */
  if (!kulup) {
    return (
      <View style={[s.kart, s.yok]}>
        <Text style={yazi.bolumBasligi} accessibilityRole="header">
          Bu grup görüntülenemiyor
        </Text>
        <Text style={yazi.ikincil}>Adres yanlış olabilir ya da bu grup artık açık olmayabilir.</Text>
        <Pressable accessibilityRole="link" onPress={() => router.navigate('/topluluklar')} style={({ pressed }) => [s.hap, pressed && s.basili]}>
          <Text style={s.hapMetni}>Bütün kulüpler</Text>
        </Pressable>
      </View>
    );
  }

  const ayril = () =>
    Alert.alert(
      'Kulüpten ayrılmak istiyor musun?',
      `${kulup.ad} kulübünden ayrılınca kulübün paylaşımlarını göremezsin ve orada paylaşamazsın. İstediğin zaman yeniden katılabilirsin.${kurucu?.kurucuMuyum ? ' Kurucu Üye rozetin profilinde kalır.' : ''}`,
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Kulüpten Ayrıl',
          style: 'destructive',
          onPress: () => {
            setAyriliyor(true);
            topluluktanAyril(kulup.sektorId)
              .then(
                () => yukle('sessiz'),
                (e) => Alert.alert('Ayrılamadın', e instanceof SosyalHata ? e.message : 'İşlem tamamlanamadı. Yeniden deneyebilirsin.'),
              )
              .finally(() => canli.current && setAyriliyor(false));
          },
        },
      ],
    );

  if (kulup.uyeMiyim) {
    return (
      <UyeIcerigi
        kulup={kulup}
        kullaniciId={kullaniciId}
        benim={benim}
        /* Bilinmeyen koşul "eksik" sayılmıyor: kutu açık kalıyor, kararı sunucu veriyor (web). */
        izin={profilOkunamadi || kulupteYazabilirMi(benim)}
        kurucu={kurucu}
        ayriliyor={ayriliyor}
        onAyril={ayril}
        onYenile={() => yukle('sessiz')}
      />
    );
  }

  const katilabilir = kulubeKatilabilirMi(rol, benim);
  return (
    <>
      <ScrollView
        contentContainerStyle={[s.icerik, { paddingBottom: bottom + bosluk.xl }]}
        refreshControl={
          <RefreshControl
            refreshing={yenileniyor}
            onRefresh={() => {
              setYenileniyor(true);
              void yukle('sessiz').finally(() => canli.current && setYenileniyor(false));
            }}
            colors={[renk.vurgu]}
            tintColor={renk.vurgu}
          />
        }
      >
        <Tanitim kulup={kulup} katilabilir={katilabilir} kontenjanAcik={kurucu ? kurucu.kontenjanAcik : null} islemde={islemdeki !== null} onKatil={() => ac(kulup)} />
      </ScrollView>
      {katman}
    </>
  );
}

/* ------------------------------------------------------------- üst başlık */

/*
  KULÜP GÖRSELİNİN YAZISIZ KISMI (web KulupFotografi). `kart-<slug>`
  görsellerinin solunda ikon, alt yarısında kulüp adı gömülü; hepsinde
  yazısız kalan ortak bölge sağ üst şerit. Oranlar web'dekiyle aynı, kutu
  oranı sabit: oran değişirse yazı kadraja girer.
*/
function KulupBasligi({ kulup, kurucuMu }: { kulup: AlanToplulugu; kurucuMu: boolean }) {
  const [bozuk, setBozuk] = useState(false);
  const gorsel = KULUP_GORSELI_OLANLAR.has(kulup.slug) && !bozuk ? { uri: kulupGorselAdresi(`kart-${kulup.slug}`) } : null;
  return (
    <View style={s.kapak}>
      {gorsel ? (
        <View style={s.kapakGorseli} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Image source={gorsel} onError={() => setBozuk(true)} style={s.kapakResmi} accessible={false} />
          {/* Fotoğrafı koyu zemine eritiyor: telefonda ad onun üstünde kalıyor. */}
          <View style={s.kapakEritme} />
        </View>
      ) : null}
      <View style={s.kare} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        {gorsel ? <Image source={gorsel} style={s.kareResmi} accessible={false} /> : <Simge ad="users" boyut={30} renk={renk.vurguMetin} />}
      </View>
      <View style={s.esnek}>
        <Text style={s.kulupAdi} accessibilityRole="header">
          {kulup.ad}
        </Text>
        <View style={s.ozel}>
          <View style={s.ozelSimge}>
            <Simge ad="lock" boyut={14} renk="#E2E8F0" />
          </View>
          <Text style={s.ozelMetni}>Özel kulüp · Paylaşımları yalnız üyeler görür</Text>
        </View>
        {kulup.uyeMiyim ? (
          <View style={[s.uyelik, kurucuMu && s.uyelikKurucu]}>
            {kurucuMu ? <Simge ad="tac" boyut={16} renk={KURUCU_METNI} /> : null}
            <Text style={[s.uyelikMetni, kurucuMu && { color: KURUCU_METNI }]}>{kurucuMu ? 'Kurucu Üye' : 'Üyesin'}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

function Kurallar() {
  return (
    <View style={[s.kart, s.dolgu]}>
      <Text style={yazi.bolumBasligi} accessibilityRole="header">
        Kulüp kuralları
      </Text>
      <KuralListesi kurallar={KULUP_KURALLARI} />
      <Pressable accessibilityRole="link" onPress={() => router.navigate('/topluluklar')} style={({ pressed }) => [s.baglanti, pressed && s.basili]}>
        <Text style={s.baglantiMetni}>Bütün kuralları oku</Text>
      </Pressable>
    </View>
  );
}

/* ------------------------------------------------------------ üye olmayan */

function Tanitim({ kulup, katilabilir, kontenjanAcik, islemde, onKatil }: { kulup: AlanToplulugu; katilabilir: boolean; kontenjanAcik: boolean | null; islemde: boolean; onKatil: () => void }) {
  /* İlgi kulübü bir meslek alanı değil; ayrım slug önekinden (sectors.tur misafire kapalı). */
  const ilgi = ilgiKulubuMu(kulup.slug);
  const iceride: { simge: SimgeAdi; baslik: string; metin: string }[] = [
    { simge: 'message-circle', baslik: 'Yalnız üyelere açık sohbet', metin: 'Rahatça yaz, dışarıdan kimse görmez.' },
    { simge: 'help-circle', baslik: 'Soru sor, deneyim oku', metin: ilgi ? 'Merak ettiğini sor, bildiğini anlat.' : 'Staj, okul ve sektör hakkında.' },
    { simge: 'users', baslik: 'Aynı konuya ilgi duyanlarla tanış', metin: 'Üye listesi içeride açılır.' },
    /* Rozet yalnız kişinin kendi alanının kulübünde; kontenjan dolduysa da söz verilmiyor. */
    ...(!kulup.uygunMu || !katilabilir || kontenjanAcik === false ? [] : [{ simge: 'tac' as const, baslik: 'Kurucu Üye rozeti', metin: 'İlk 50 öğrenciye kalıcı rozet.' }]),
  ];
  return (
    <>
      <View style={s.kart}>
        <KulupBasligi kulup={kulup} kurucuMu={false} />
        <View style={s.dolgu}>
          <Text style={s.metin}>{ilgi ? kulupAciklamasi(kulup.slug, kulup.ad) : 'Bu alanda okuyan, çalışmak isteyen ya da merak eden öğrencilerin kendi yeri.'}</Text>
          {katilabilir ? (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: islemde, busy: islemde }}
              disabled={islemde}
              onPress={onKatil}
              style={({ pressed }) => [s.katil, (pressed || islemde) && s.basili]}
            >
              <Text style={s.katilMetni}>Kulübe katıl</Text>
            </Pressable>
          ) : null}
        </View>
      </View>
      <View style={[s.kart, s.dolgu, s.iceride]}>
        <Text style={s.buyukBaslik} accessibilityRole="header">
          İçeride neler var?
        </Text>
        {iceride.map((x) => (
          <View key={x.baslik} style={s.madde}>
            <View style={s.maddeSimge}>
              <Simge ad={x.simge} boyut={20} renk={renk.vurgu} />
            </View>
            <View style={s.esnek}>
              <Text style={s.maddeBasligi}>{x.baslik}</Text>
              <Text style={yazi.ikincil}>{x.metin}</Text>
            </View>
          </View>
        ))}
      </View>
      <View style={[s.kart, s.kilit]}>
        <View style={s.kilitSimge}>
          <Simge ad="lock" boyut={20} renk={renk.vurguMetin} />
        </View>
        <Text style={s.kilitBasligi}>Paylaşımlar kulüp üyelerine özel</Text>
        <Text style={[yazi.ikincil, s.ortali]}>{katilabilir ? 'Katılınca hemen görürsün.' : 'Kulüplere yalnız öğrenciler katılabilir.'}</Text>
      </View>
      <Kurallar />
    </>
  );
}

/* -------------------------------------------------------------------- üye */

type Sekme = 'akis' | 'uyeler' | 'hakkinda';
const SEKMELER: { id: Sekme; etiket: string }[] = [
  { id: 'akis', etiket: 'Paylaşımlar' },
  { id: 'uyeler', etiket: 'Üyeler' },
  { id: 'hakkinda', etiket: 'Hakkında' },
];
type Satir = { tur: 'paylasim'; id: string; p: AkisPaylasimi } | { tur: 'uye'; id: string; u: KulupUyesi };
const BOS: Satir[] = [];
const ONDEN_ISTENEN = 2;

function UyeIcerigi({
  kulup,
  kullaniciId,
  benim,
  izin,
  kurucu,
  ayriliyor,
  onAyril,
  onYenile,
}: {
  kulup: AlanToplulugu;
  kullaniciId: string;
  benim: KendiSosyalProfilim | null;
  izin: boolean;
  kurucu: KurucuDurumu | null;
  ayriliyor: boolean;
  onAyril: () => void;
  /** Üyelik de tazeleniyor: web'den ayrılan kişi burada üye görünmesin. */
  onYenile: () => Promise<void>;
}) {
  const kulupId = kulup.sektorId;
  const [sekme, setSekme] = useState<Sekme>('akis');
  const [liste, setListe] = useState<AkisPaylasimi[] | null>(null);
  const [imlec, setImlec] = useState<string | null>(null);
  const [okuma, setOkuma] = useState<'bosta' | 'okuyor' | 'hata'>('bosta');
  const [yenileniyor, setYenileniyor] = useState(false);
  const [gizliler, setGizliler] = useState<Set<string>>(new Set());
  const [istenebilir, setIstenebilir] = useState<Set<string>>(new Set());
  const [uyeler, setUyeler] = useState<KulupUyesi[] | null>(null);
  const [uyeHatasi, setUyeHatasi] = useState(false);
  const [uyeDeneme, setUyeDeneme] = useState(0);
  const { bottom } = useSafeAreaInsets();
  const etk = useEtkilesim(kullaniciId, { sayilarGorunurlukle: true });
  const { durumuOku, sayilariIste } = etk;

  /* Geç dönen eski istek yeni listenin üstüne yazmasın; ekran kapanınca da yazmasın. */
  const istek = useRef(0);
  const okuyor = useRef(false);
  const oku = useCallback(
    async (oncesi: string | null) => {
      /* Kaydırma aynı sayfayı iki kez istemesin; baştan okuma ise her zaman öncekini geçersiz kılıyor. */
      if (oncesi && okuyor.current) return;
      const benimSira = ++istek.current;
      okuyor.current = true;
      setOkuma('okuyor');
      try {
        const sayfa = await kulupAkisiGetir(kulupId, { oncesi });
        if (benimSira !== istek.current) return;
        setListe((l) => {
          if (!oncesi || !l) return sayfa.paylasimlar;
          const var_ = new Set(l.map((p) => p.id));
          return [...l, ...sayfa.paylasimlar.filter((p) => !var_.has(p.id))];
        });
        setImlec(sayfa.imlec);
        setOkuma('bosta');
        if (sayfa.paylasimlar.length) void durumuOku(sayfa.paylasimlar.map((p) => p.id), !oncesi).then(() => sayilariRef.current(sonGorunen.current));
      } catch {
        if (benimSira === istek.current) setOkuma('hata');
      } finally {
        if (benimSira === istek.current) okuyor.current = false;
      }
    },
    [kulupId, durumuOku],
  );
  useEffect(() => {
    void oku(null);
    return () => {
      istek.current += 1;
    };
  }, [oku]);
  /* Fotoğraflı paylaşım ayrı ekranda bitiyor; yalnız o durumda baştan okunur, her odakta değil. */
  useFocusEffect(
    useCallback(() => {
      if (kulupEskiMi(kulupId)) void oku(null);
    }, [kulupId, oku]),
  );

  /* Üye listesi yalnız sekmesi açılınca isteniyor. */
  const uyelerAcik = sekme === 'uyeler';
  useEffect(() => {
    if (!uyelerAcik) return;
    let canli = true;
    setUyeHatasi(false);
    kulupUyeleriGetir(kulupId).then(
      (u) => canli && setUyeler(u),
      () => canli && setUyeHatasi(true),
    );
    return () => {
      canli = false;
    };
  }, [uyelerAcik, kulupId, uyeDeneme]);

  const eylemler = usePaylasimEylemleri({
    kullaniciId,
    onEngellendi: (yazarId) => {
      setListe((l) => l?.filter((p) => p.yazarId !== yazarId) ?? null);
      setUyeler((l) => l?.filter((u) => u.profilId !== yazarId) ?? null);
    },
    onSikayetEdildi: (id) => setGizliler((g) => new Set(g).add(id)),
    onKaldirildi: (p) => setListe((l) => l?.filter((x) => x.id !== p.id) ?? null),
  });

  const satirlar = useMemo<Satir[]>(() => {
    if (sekme === 'akis') return (liste ?? []).filter((p) => !gizliler.has(p.id)).map((p) => ({ tur: 'paylasim', id: p.id, p }));
    if (sekme === 'uyeler') return uyeHatasi ? BOS : (uyeler ?? []).map((u) => ({ tur: 'uye', id: u.profilId, u }));
    return BOS;
  }, [sekme, liste, gizliler, uyeler, uyeHatasi]);

  /* FlatList görünürlük işlevinin değişmesini desteklemiyor: ref'lerle sabit (Topluluk akışıyla aynı kural). */
  const satirRef = useRef(satirlar);
  satirRef.current = satirlar;
  const sayilariRef = useRef(sayilariIste);
  sayilariRef.current = sayilariIste;
  const sonGorunen = useRef<string[]>([]);
  const gorunurlukDegisti = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    if (satirRef.current[0]?.tur !== 'paylasim') return;
    const idler = istenecekKimlikler(viewableItems.map((v) => v.index), satirRef.current.map((x) => x.id), ONDEN_ISTENEN);
    if (!idler.length) return;
    setIstenebilir((k) => (idler.every((id) => k.has(id)) ? k : new Set([...k, ...idler])));
    sonGorunen.current = idler;
    sayilariRef.current(idler);
  }).current;

  const devam = () => {
    if (sekme === 'akis' && imlec && okuma === 'bosta') void oku(imlec);
  };
  const yenile = () => {
    setYenileniyor(true);
    if (sekme === 'uyeler') setUyeDeneme((n) => n + 1);
    void Promise.all([onYenile(), oku(null)]).finally(() => setYenileniyor(false));
  };

  const hataKutusu = (cumle: string, onDene: () => void) => (
    <View style={[s.kart, s.durumKutusu]}>
      <Text style={[s.metin, s.ortali]} accessibilityLiveRegion="polite">
        {cumle}
      </Text>
      <Pressable accessibilityRole="button" onPress={onDene} style={({ pressed }) => [s.hap, pressed && s.basili]}>
        <Text style={s.hapMetni}>Yeniden dene</Text>
      </Pressable>
    </View>
  );

  const bos =
    sekme === 'hakkinda' ? (
      <Hakkinda kulup={kulup} kurucu={kurucu} ayriliyor={ayriliyor} onAyril={onAyril} />
    ) : sekme === 'uyeler' ? (
      uyeHatasi ? (
        hataKutusu('Üyeler alınamadı.', () => setUyeDeneme((n) => n + 1))
      ) : uyeler === null ? (
        <ActivityIndicator style={s.gosterge} color={renk.vurgu} accessibilityLabel="Üyeler yükleniyor" />
      ) : (
        <View style={[s.kart, s.durumKutusu]}>
          <Text style={[s.metin, s.ortali]}>Görüntülenebilen üye yok.</Text>
        </View>
      )
    ) : liste === null ? (
      okuma === 'hata' ? (
        hataKutusu('Kulüp paylaşımları alınamadı.', () => void oku(null))
      ) : (
        <View accessible accessibilityLabel="Paylaşımlar yükleniyor">
          <PaylasimIskeleti />
        </View>
      )
    ) : imlec || okuma === 'hata' ? null : (
      <View style={[s.kart, s.durumKutusu]}>
        <Text style={[s.metin, s.ortali]}>Kulüpte henüz paylaşım yok. İlk paylaşımı sen yap.</Text>
      </View>
    );

  /* İlk sayfanın hatası `bos`ta; burada yalnız devamı. Düğme, sayfanın bütün satırları gizliyken de ilerlesin diye. */
  const alt =
    sekme !== 'akis' || liste === null ? null : okuma === 'hata' ? (
      hataKutusu('Paylaşımlar alınamadı.', () => void oku(imlec))
    ) : imlec ? (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: okuma === 'okuyor', busy: okuma === 'okuyor' }}
        disabled={okuma === 'okuyor'}
        onPress={devam}
        style={({ pressed }) => [s.hap, pressed && s.basili]}
      >
        <Text style={s.hapMetni}>{okuma === 'okuyor' ? 'Yükleniyor…' : 'Daha eski paylaşımlar'}</Text>
      </Pressable>
    ) : null;

  return (
    <>
      <FlatList
        data={satirlar}
        keyExtractor={(x) => x.id}
        contentContainerStyle={[s.liste, { paddingBottom: bottom + bosluk.xl }]}
        keyboardShouldPersistTaps="handled"
        onViewableItemsChanged={gorunurlukDegisti}
        viewabilityConfig={GORUNURLUK_AYARI}
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        onEndReached={devam}
        onEndReachedThreshold={0.5}
        refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={yenile} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
        ListHeaderComponent={
          <View style={s.bas}>
            <View style={s.kart}>
              <KulupBasligi kulup={kulup} kurucuMu={kurucu?.kurucuMuyum === true} />
              <View style={s.sekmeler} accessibilityRole="tablist">
                {SEKMELER.map((x) => {
                  const secili = sekme === x.id;
                  return (
                    <Pressable
                      key={x.id}
                      accessibilityRole="tab"
                      accessibilityState={{ selected: secili }}
                      onPress={() => setSekme(x.id)}
                      style={({ pressed }) => [s.sekme, secili && s.sekmeSecili, pressed && s.basili]}
                    >
                      <Text style={[s.sekmeMetni, secili && s.sekmeMetniSecili]} numberOfLines={1} maxFontSizeMultiplier={1.3}>
                        {x.etiket}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
            {/* Öteki sekmelerde gizleniyor ama sökülmüyor: yazılan metin sekme değişince kaybolmasın. */}
            <View style={[s.kart, sekme !== 'akis' && s.gizli]}>
              <YaziPaylasimKutusu
                ad={benim?.gorunenAd ?? benim?.kullaniciAdi ?? 'Sen'}
                avatarYolu={benim?.avatarYolu ?? null}
                izin={izin}
                kulupId={kulupId}
                onTamamlandi={() => void oku(null)}
                yerTutucu="Kulübe bir şey yaz…"
              />
            </View>
          </View>
        }
        renderItem={({ item, index }) =>
          item.tur === 'uye' ? (
            <UyeSatiri uye={item.u} benimMi={item.u.profilId === kullaniciId} ilk={index === 0} son={index === satirlar.length - 1} />
          ) : (
            <View style={s.paylasim}>
              <PaylasimKarti
                paylasim={item.p}
                begeni={etk.begeniler.get(item.id)}
                kayitli={etk.kayitlilar.has(item.id)}
                hata={etk.hatalar.get(item.id)}
                benimMi={item.p.yazarId === kullaniciId}
                gorselEtkin={istenebilir.has(item.id)}
                onBegen={() => etk.begeniDegistir(item.id)}
                onKaydet={() => etk.kayitDegistir(item.id)}
                onMenu={() => eylemler.menuyuAc(item.p)}
                onAc={() => router.push({ pathname: '/paylasim/[id]', params: { id: item.id } })}
                onYorum={() => router.push({ pathname: '/paylasim/[id]', params: { id: item.id, yorum: '1' } })}
                yorumAdedi={etk.yorumSayilari.get(item.id)}
              />
            </View>
          )
        }
        ListEmptyComponent={bos ?? undefined}
        ListFooterComponent={alt ?? undefined}
      />
      {eylemler.katman}
    </>
  );
}

function UyeSatiri({ uye, benimMi, ilk, son }: { uye: KulupUyesi; benimMi: boolean; ilk: boolean; son: boolean }) {
  const ad = uye.gorunenAd ?? `@${uye.kullaniciAdi}`;
  const hedef = yazarHedefi(benimMi, uye.kullaniciAdi);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={[ad, uye.resmiMi ? 'doğrulanmış hesap' : null, uye.bolumEtiketi, uye.kurucuMu ? 'Kurucu Üye' : null, benimMi ? 'profilin' : 'profilini aç'].filter(Boolean).join(', ')}
      onPress={() => (hedef?.tur === 'kisi' ? router.push({ pathname: '/kisi/[kullaniciAdi]', params: { kullaniciAdi: hedef.kullaniciAdi } }) : router.navigate('/profil'))}
      style={({ pressed }) => [s.uye, ilk && s.uyeIlk, son && s.uyeSon, pressed && s.basili]}
    >
      <KarsiGorseli ad={ad} logo={null} yol={uye.avatarYolu} boyut={40} />
      <View style={s.esnek}>
        <View style={s.uyeAdSatiri}>
          <Text style={s.uyeAdi} numberOfLines={1}>
            {ad}
          </Text>
          {uye.resmiMi ? <Ionicons name="checkmark-circle" size={16} color={renk.vurgu} accessibilityLabel="Doğrulanmış hesap" /> : null}
        </View>
        {uye.bolumEtiketi ? (
          <Text style={s.uyeBolumu} numberOfLines={1}>
            {uye.bolumEtiketi}
          </Text>
        ) : null}
      </View>
      {uye.kurucuMu ? (
        <View style={s.kurucuRozeti}>
          <Simge ad="tac" boyut={14} renk={KURUCU_METNI} />
          <Text style={s.kurucuRozetiMetni}>Kurucu Üye</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

function Hakkinda({ kulup, kurucu, ayriliyor, onAyril }: { kulup: AlanToplulugu; kurucu: KurucuDurumu | null; ayriliyor: boolean; onAyril: () => void }) {
  const bilgiler = [
    [ilgiKulubuMu(kulup.slug) ? 'Konu' : 'Sektör', kulup.ad],
    ['Kimler katılır', 'Giriş yapmış her öğrenci'],
    ...(kulup.uygunMu && kurucu ? [['Kurucu Üye', kurucu.kontenjanAcik ? 'İlk 50 öğrenci üyeye kalıcı rozet; kontenjan açık' : 'İlk 50 kontenjanı doldu']] : []),
  ];
  return (
    <View style={s.bas}>
      <View style={[s.kart, s.dolgu]}>
        <Text style={yazi.bolumBasligi} accessibilityRole="header">
          Kulüp hakkında
        </Text>
        <Text style={s.metin}>{kulupAciklamasi(kulup.slug, kulup.ad)}</Text>
        {bilgiler.map(([baslik, deger]) => (
          <View key={baslik} style={s.bilgi} accessible>
            <Text style={s.bilgiBasligi}>{baslik}</Text>
            <Text style={[s.metin, s.esnek]}>{deger}</Text>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: ayriliyor, busy: ayriliyor }}
          disabled={ayriliyor}
          onPress={onAyril}
          style={({ pressed }) => [s.hap, s.solda, (pressed || ayriliyor) && s.basili]}
        >
          <Text style={[s.hapMetni, { color: '#C70036' }]}>{ayriliyor ? 'Ayrılıyor…' : 'Kulüpten Ayrıl'}</Text>
        </Pressable>
      </View>
      <Kurallar />
    </View>
  );
}

const KOYU = '#0F172B';
/* Web amber-50/200/900. */
const KURUCU_METNI = '#7B3306';

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.6 },
  gizli: { display: 'none' },
  ortali: { textAlign: 'center' },
  solda: { alignSelf: 'flex-start' },
  icerik: { padding: 10, gap: bosluk.m },
  liste: { padding: 10, flexGrow: 1 },
  bas: { gap: bosluk.m, marginBottom: bosluk.m },
  kart: { overflow: 'hidden', borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, ...golge },
  dolgu: { padding: bosluk.l, gap: bosluk.m },
  yok: { margin: bosluk.l, padding: bosluk.l, gap: bosluk.s },
  durumKutusu: { padding: bosluk.xl, gap: bosluk.m, marginBottom: bosluk.m },
  gosterge: { paddingVertical: bosluk.xl },
  metin: { fontSize: 15, lineHeight: 23, color: renk.metinKoyu },
  buyukBaslik: { fontSize: 20, lineHeight: 28, fontWeight: '800', color: renk.metin },
  hap: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  hapMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metinKoyu },
  baglanti: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  baglantiMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },

  kapak: { minHeight: 132, flexDirection: 'row', alignItems: 'center', gap: bosluk.l, overflow: 'hidden', paddingHorizontal: bosluk.l, paddingVertical: 20, backgroundColor: KOYU },
  kapakGorseli: { position: 'absolute', top: 0, bottom: 0, right: 0, aspectRatio: 29 / 10, overflow: 'hidden' },
  kapakResmi: { position: 'absolute', top: '-6%', right: '-4%', width: '160%', aspectRatio: 320 / 170 },
  kapakEritme: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundImage: 'linear-gradient(to right, #0F172B, rgba(15,23,43,0.85), rgba(15,23,43,0.6))' },
  kare: { width: 64, height: 64, overflow: 'hidden', borderRadius: kose.l, borderWidth: 3, borderColor: '#FFFFFF', backgroundColor: '#1D293D', alignItems: 'center', justifyContent: 'center' },
  kareResmi: { position: 'absolute', top: '-6%', left: '-307%', width: '459%', aspectRatio: 320 / 170 },
  kulupAdi: { fontSize: 20, lineHeight: 25, fontWeight: '800', color: '#FFFFFF' },
  ozel: { marginTop: 6, flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  ozelSimge: { marginTop: 3 },
  ozelMetni: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 19, color: '#E2E8F0' },
  uyelik: { alignSelf: 'flex-start', marginTop: 10, minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  uyelikKurucu: { borderColor: '#FEE685', backgroundColor: '#FFFBEB' },
  uyelikMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metinKoyu },

  sekmeler: { flexDirection: 'row', paddingHorizontal: 4 },
  sekme: { flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4, borderBottomWidth: 3, borderBottomColor: 'transparent' },
  sekmeSecili: { borderBottomColor: renk.vurgu },
  sekmeMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.ikincil },
  sekmeMetniSecili: { color: renk.vurguKoyu },

  katil: { minHeight: 48, borderRadius: kose.tam, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  katilMetni: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: renk.vurguMetin },
  iceride: { gap: 20 },
  madde: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  maddeSimge: { width: 44, height: 44, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  maddeBasligi: { fontSize: 15, lineHeight: 21, fontWeight: '700', color: renk.metin },
  kilit: { alignItems: 'center', paddingHorizontal: 20, paddingVertical: 36 },
  kilitSimge: { width: 48, height: 48, borderRadius: 24, backgroundColor: KOYU, alignItems: 'center', justifyContent: 'center' },
  kilitBasligi: { marginTop: bosluk.l, marginBottom: 6, fontSize: 17, lineHeight: 23, fontWeight: '800', color: renk.metin, textAlign: 'center' },

  paylasim: { marginBottom: bosluk.m },
  uye: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, paddingHorizontal: bosluk.l, paddingVertical: bosluk.m, backgroundColor: renk.yuzey, borderWidth: 1, borderTopWidth: 0, borderColor: renk.griKenar },
  uyeIlk: { borderTopWidth: 1, borderTopLeftRadius: kose.l, borderTopRightRadius: kose.l },
  uyeSon: { borderBottomLeftRadius: kose.l, borderBottomRightRadius: kose.l },
  uyeAdSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  uyeAdi: { flexShrink: 1, fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  uyeBolumu: { fontSize: 13, lineHeight: 18, color: renk.ikincil },
  kurucuRozeti: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 2, borderRadius: kose.tam, backgroundColor: '#FFFBEB' },
  kurucuRozetiMetni: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: KURUCU_METNI },
  bilgi: { flexDirection: 'row', gap: bosluk.l },
  bilgiBasligi: { width: 104, fontSize: 15, lineHeight: 23, color: renk.ikincil },
});

import { useLocalSearchParams, useNavigation } from 'expo-router';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, FlatList, Image, Platform, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { BaglantiHatasi, HATA_METNI } from '../../src/bilesenler/BaglantiHatasi';
import { useBasvurular, useKayitlar, useOnayliSirketler, type KayitGorunumu } from '../../src/bilesenler/ilan-durumu';
import { IlanKarti } from '../../src/bilesenler/IlanKarti';
import { IlanSeridi } from '../../src/bilesenler/IlanSeridi';
import { IskeletListesi } from '../../src/bilesenler/Iskelet';
import { Simge } from '../../src/bilesenler/Simge';
import { SuzgecPaneli } from '../../src/bilesenler/SuzgecPaneli';
import { ilaniAc } from '../../src/bilesenler/yonlendirme';
import { basvurulduMu, BOLUM_YOK, IL_YOK_CUMLESI, tamKatalogGerekir, VARSAYILAN_SIRALAMA, type SiralamaDegeri, type StudentProfile } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { aramaKutusu, BOSALTMA_ERTELEMESI_MS, denemeliSayfa, ilanEslestirici, SAYFA_SURESI_MS, type AramaKutusuDurumu } from '../../src/veri/birlesik-arama';
import { useOturum } from '../../src/veri/hesap';
import { bolgedekiler, bolgeMi, ilanlariSuz, seritSirketleri, uygunlukOlculebilir, type Bolge } from '../../src/veri/ilan-karti';
import { acikSuzgecSayisi, BOS_SECIM, bolumeGoreDiz, panelSuz, sektorleriOku, type PanelSecimi, type Sektor } from '../../src/veri/ilan-suzgeci';
import { supabaseAl } from '../../src/veri/istemci';
import { ilanListesi, katalogSayfasi, type IlanOzeti, type Kapsam, type ListeDurumu } from '../../src/veri/katalog';
import { tamProfilOku } from '../../src/veri/profil';

/*
  İLANLAR (mobil B2c): canlı katalog, salt okunur.
  WEBİN TELEFON GÖRÜNÜMÜ (25 Aralık 2026): başlık kartı, bölge hapları,
  şirket üçlüsü, sayı ve sıralama, haplı kart (web MobilIlanUstu ve
  InternshipCard). Kurallar ortak modüllerden (src/veri/ilan-karti.ts).
  · Bölge: Türkiye sunucuda süzülüyor (RPC 'TR'); Yurtdışı istemcide,
    çünkü konumu belirsiz ilan yurtdışı sayılmıyor (ilan-cografyasi.mjs).
    Web gibi Türkiye ile açılır; ?bolge= ile değişir.
  · Yurtdışı, şirket, Senin İçin ve "En yeni" dışındaki sıralama bütün
    katalogla doğru: seçilince kalan sayfalar aramadaki yoldan yüklenir.
  · Süzgeç paneli başlığın solundaki simgeden (web telefon başlığı); kurallar
    src/veri/ilan-suzgeci.ts. Panel açıkken bütün katalog yükleniyor: seçenek
    sayıları ilk sayfadan sayılsaydı eksik olurdu.
  · ?odak=arama (B5b): arama kutusu odaklanır.
  · ?q= (ana sayfa v3): birleşik aramadan "Tümünü gör", şirket ya da şehir;
    metin kutuya yazılır ve aşağıdaki aynı arama çalışır (ikinci arama yolu yok).
  · Liste sonuna gelince sunucu imleciyle sonraki sayfa; aşağı çekince yenileme.
  · Sayaç: süzme yokken sunucunun `total` değeri; varken sayılan ilanlar,
    ve bütün sayfalar gelmeden kesin sayı yazılmaz.
  · Arama (mobil B3b): tüm katalogda. Yazmak bitince (250 ms) kalan
    sayfalar aynı anlık görüntüyle SIRAYLA yüklenir ve web'in kurallarıyla
    (aramaEslesiyorMu) istemcide süzülür; sonuçlar sayfalar geldikçe
    güncellenir. Sorgu yalnız süzmeyi değiştirir, yeni istek açmaz.
    Temizlenince normal liste (yüklenen sayfalar) geri gelir.
  İLANLAR ARAMASI (14 Aralık 2026, birleşik aramadaki cihaz ölçümlerinden
  sonra; ayrıntı birlesik-arama.ts başında) — aynı üç düzeltme:
  · Eşleşme ilanEslestirici ile: web kuralı (aramaEslesiyorMu) aynı, ama
    her ilan bir sorgu için bir kez; eskiden her sayfa gelişinde birikmiş
    listenin tamamı baştan süzülüyordu (439 ilanda ~12 kat fazla yerel
    ayarlı küçük harf çağrısı, ölçüldü).
  · Her sayfa denemeliSayfa ile: kendi zaman aşımı ve bir yeniden deneme.
    Yine düşerse ekHata; eldeki sonuçlar kalır, "Tekrar dene" kaldığı
    imleçten sürer (ilanListesi.tumunuYukle).
  · Kutu kontrolsüz, × onu anahtarla yeniden kurar (aramaKutusu): yalnız
    value='' vermek Android klavyesinin yarım kelimesini silmiyordu.
    Gecikme (250 ms) ve tek harfle arama eskisi gibi.
*/
const ARAMA_GECIKMESI_MS = 250;
/* İlanlar araması tek harfle de çalışıyor (eskisi gibi); birleşik arama 2 harf istiyor. */
const EN_AZ_HARF = 1;
/* × sonrası tam listeye dönüş ertelenir (BOSALTMA_ERTELEMESI_MS, birlesik-arama.ts; cihaz ölçümü orada). */

/*
  LİSTE ÇİZİMİ: FlatList varsayılanları (initialNumToRender 10,
  windowSize 21) tam listeye dönüşte ekranın 10 katı aşağısına kadar kart
  bağlıyordu. Topluluk akışındaki desen (Y6): memo'lu satır, sabit
  renderItem/keyExtractor, küçük pencere. Bir ekranda ~4-5 ilan kartı.
  Çizim süresi cihazda ölçülmedi.
*/
const anahtarCikar = (ilan: IlanOzeti) => ilan.id;
const IlanSatiri = memo(function IlanSatiri(p: {
  ilan: IlanOzeti;
  kayit: KayitGorunumu;
  onKaydet: (id: string) => void;
  onayli: boolean;
  basvuruldu: boolean;
  /** Bölüm seçiliyken "Bölüm kaynakta yok" grubunun ilk kartı. */
  baslik: string | null;
}) {
  return (
    <View style={s.yatay}>
      {p.baslik ? <Text style={s.grupBasligi} accessibilityRole="header">{p.baslik}</Text> : null}
      <IlanKarti ilan={p.ilan} onPress={() => ilaniAc(p.ilan.id)} kayit={p.kayit} onKaydet={() => p.onKaydet(p.ilan.id)} onayli={p.onayli} basvuruldu={p.basvuruldu} />
    </View>
  );
});
const BOS_METNI: Record<Bolge, string> = {
  tumu: 'Şu an yayında ilan yok.',
  turkiye: 'Türkiye’de şu an yayında ilan yok.',
  yurtdisi: 'Şu an yayında yurt dışı ilanı yok.',
};
const kapsami = (b: Bolge): Kapsam => (b === 'turkiye' ? 'TR' : 'all');
type IlanListesi = FlatList<IlanOzeti>;
const BOS_LISTE: IlanOzeti[] = [];
const BOS_SERIT: ReturnType<typeof seritSirketleri> = [];

export default function IlanlarSekmesi() {
  /* `an`: Ana Sayfa her dokunuşta yeni değer gönderir; aynı kapsama ikinci geliş de uygulanır. */
  const parametre = useLocalSearchParams<{ bolge?: string; odak?: string; q?: string; an?: string }>();
  const gelenBolge: Bolge = bolgeMi(parametre.bolge) ? parametre.bolge : 'turkiye';
  const [bolge, setBolge] = useState<Bolge>(gelenBolge);
  const [sirketler, setSirketler] = useState<string[]>([]);
  const [siralama, setSiralama] = useState<SiralamaDegeri>(VARSAYILAN_SIRALAMA);
  const [uygunSecili, setUygunSecili] = useState(false);
  const [panel, setPanel] = useState<PanelSecimi>(BOS_SECIM);
  const [panelAcik, setPanelAcik] = useState(false);
  const [durum, setDurum] = useState<ListeDurumu>({ durum: 'yukleniyor', kapsam: kapsami(gelenBolge) });
  const liste = useMemo(
    () => ilanListesi((s) => denemeliSayfa(() => katalogSayfasi(supabaseAl(), s, SAYFA_SURESI_MS)), setDurum, kapsami(gelenBolge)),
    // Liste denetleyicisi bir kez kurulur; bölge değişimi aşağıdaki etkide.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  /* Yeni geliş (`an`): bölge parametreden, öteki süzgeçler sıfır; "Yurt Dışı" kutucuğu eski şirket seçimiyle açılmasın. */
  useEffect(() => {
    setBolge(gelenBolge);
    setSirketler([]);
    setUygunSecili(false);
    setPanel(BOS_SECIM);
    setPanelAcik(false);
    liste.kapsam(kapsami(gelenBolge));
  }, [liste, gelenBolge, parametre.an]);

  const bolgeSec = useCallback(
    (b: Bolge) => {
      setBolge(b);
      setUygunSecili(false);
      /* Şehir Türkiye'nin, ülke ötekilerin süzgeci; bölge değişince görünmeyen bir seçim listeyi boşaltmasın. */
      setPanel((o) => ({ ...o, il: 'all', ulke: 'all' }));
      /* "Tümü" şirket seçimini de kaldırıyor (web bolgeSec). */
      if (b === 'tumu') setSirketler([]);
      const d = liste.durum();
      /* Tümü ↔ Yurtdışı aynı katalog; elde varken yeniden istenmiyor. */
      if (d.kapsam !== kapsami(b) || d.durum === 'hata') liste.kapsam(kapsami(b));
    },
    [liste],
  );
  const sirketSec = useCallback((ad: string) => setSirketler((o) => (o.includes(ad) ? o.filter((x) => x !== ad) : [...o, ad])), []);
  const panelDegis = useCallback((degisen: Partial<PanelSecimi>) => setPanel((o) => ({ ...o, ...degisen })), []);
  const panelSayisi = acikSuzgecSayisi(panel, sirketler);
  const suzgecleriTemizle = useCallback(() => {
    setPanel(BOS_SECIM);
    setSirketler([]);
  }, []);
  const listeRef = useRef<IlanListesi>(null);
  const navigation = useNavigation();
  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={panelSayisi > 0 ? `Süzgeçler, ${panelSayisi} açık` : 'Süzgeçler'}
          accessibilityState={{ expanded: panelAcik }}
          onPress={() => {
            setPanelAcik((o) => !o);
            listeRef.current?.scrollToOffset({ offset: 0, animated: false });
          }}
          style={({ pressed }) => [s.suzgecDugmesi, pressed && s.basili]}
        >
          <Simge ad="suzgec" boyut={24} renk={panelAcik ? renk.vurgu : renk.metin} />
          {panelSayisi > 0 ? (
            <View style={s.rozet}>
              <Text style={s.rozetMetni} allowFontScaling={false}>{panelSayisi}</Text>
            </View>
          ) : null}
        </Pressable>
      ),
    });
  }, [navigation, panelAcik, panelSayisi]);
  /* Alan adları panel ilk açılınca bir kez; okunamadıysa sonraki açılışta yeniden denenir. */
  const [sektorler, setSektorler] = useState<Sektor[]>([]);
  useEffect(() => {
    if (!panelAcik || sektorler.length > 0) return;
    let canli = true;
    sektorleriOku(supabaseAl()).then((x) => canli && x.length > 0 && setSektorler(x), () => undefined);
    return () => {
      canli = false;
    };
  }, [panelAcik, sektorler.length]);

  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const ogrenciId = oturum.durum === 'giris' && oturum.rol === 'student' ? oturum.kullaniciId : null;
  const { gorunum, degistir } = useKayitlar(kullaniciId);
  const basvurular = useBasvurular(ogrenciId);
  const onaylilar = useOnayliSirketler();

  /*
    SENİN İÇİN: yalnız girişli öğrencide. Profil, hap ilk kez açılınca
    okunuyor; kullanmayan için istek yok. undefined = okunuyor.
  */
  const uygunAcik = Boolean(ogrenciId && uygunSecili);
  const [profil, setProfil] = useState<{ ogrenciId: string; veri: StudentProfile | null } | null>(null);
  useEffect(() => {
    if (!uygunAcik || !ogrenciId) return;
    let canli = true;
    const yaz = (veri: StudentProfile | null) => canli && setProfil({ ogrenciId, veri });
    tamProfilOku(ogrenciId).then(yaz, () => yaz(null));
    return () => {
      canli = false;
    };
  }, [uygunAcik, ogrenciId]);
  const ogrenci = uygunAcik && profil?.ogrenciId === ogrenciId ? profil.veri : undefined;
  const uygunSorunu = !uygunAcik || ogrenci === undefined ? null : !ogrenci ? 'okunamadi' : uygunlukOlculebilir(ogrenci) ? null : 'profil-eksik';

  const [kutu, setKutu] = useState<AramaKutusuDurumu>({ metin: '', sorgu: '', anahtar: 0 });
  const denetci = useMemo(() => aramaKutusu(setKutu, ARAMA_GECIKMESI_MS, EN_AZ_HARF, BOSALTMA_ERTELEMESI_MS), []);
  /*
    Yalnız × ile yeniden kurulan kutu odak alır (autoFocus: bağlanır
    bağlanmaz, zamanlayıcı beklemeden). ?q= ile gelişte de kutu yeniden
    kuruluyor ama orada klavye açılmamalı (ana sayfadan İlanlar kutusu).
  */
  const odakAnahtari = useRef(-1);
  const temizle = useCallback(() => {
    odakAnahtari.current = denetci.durum().anahtar + 1;
    denetci.temizle();
  }, [denetci]);
  useEffect(() => () => denetci.iptal(), [denetci]);
  const { metin, sorgu: aranan } = kutu;
  /* ?q= yalnız yeni bir gelişte (`an`) uygulanır; sekmede elle yazılan aramayı ezmez. */
  useEffect(() => {
    if (typeof parametre.q === 'string') denetci.disaridan(parametre.q);
  }, [parametre.q, parametre.an, denetci]);
  /*
    KUTUNUN İLK METNİ (cihazda ölçüldü, 14 Aralık 2026): × sonrası yeniden
    kurulan kutuya yazılan "cern" kutuda göründü ama aramaya ulaşmadı ve
    kutu odak almadı; aynı senaryo birleşik aramada çalıştı. İki ekran
    arasındaki iki fark kaldırıldı:
    · defaultValue her tuşta `metin` oluyordu. React Native defaultValue'yu
      da yerel `text` prop'u olarak gönderiyor (TextInput.js: text = value
      ?? defaultValue); kutu fiilen yarı kontrollüydü. Artık yalnız
      yeniden kurulduğu anın metni: × ile boş, ?q= ile gelen metin.
    · Kutu FlatList başlığındaydı ve yükleme / hata / liste dalları arasında
      farklı ağaçlarda yeniden kuruluyordu. Artık dört durum da aynı
      FlatList'te; kutu başlıkta kalıyor ama hiç yeniden bağlanmıyor.
  */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const ilkMetin = useMemo(() => metin, [kutu.anahtar]);
  /*
    Ana Sayfa'dan arama isteği: her yeni `an` değerinde kutu odaklanır.
    Kısa gecikme: odak, sekme geçişi bitip kutu ekrana gelince istenir;
    yükleme bitene kadar bir kez daha istenir.
  */
  const aramaRef = useRef<ComponentRef<typeof TextInput>>(null);
  const odakBekliyor = useRef(false);
  useEffect(() => {
    if (parametre.odak === 'arama') odakBekliyor.current = true;
  }, [parametre.odak, parametre.an]);
  useEffect(() => {
    if (!odakBekliyor.current) return;
    const t = setTimeout(() => {
      aramaRef.current?.focus();
      if (durum.durum !== 'yukleniyor') odakBekliyor.current = false;
    }, 150);
    return () => clearTimeout(t);
  }, [parametre.odak, parametre.an, durum.durum]);
  /* Yedek: autoFocus bazı Android sürümlerinde tutmazsa kısa gecikmeyle bir kez daha (yalnız × sonrası). */
  useEffect(() => {
    if (kutu.anahtar !== odakAnahtari.current) return;
    const t = setTimeout(() => aramaRef.current?.focus(), 150);
    return () => clearTimeout(t);
  }, [kutu.anahtar]);
  const aramaVar = aranan.length > 0;
  /* Süzme istemcide: sunucu yalnız bölgeyi (Türkiye) ve tarih sırasını biliyor. */
  const suzgecVar = bolge === 'yurtdisi' || panelSayisi > 0 || uygunAcik;
  const tumuGerek = aramaVar || suzgecVar || panelAcik || tamKatalogGerekir(siralama);
  const anlik = durum.durum === 'veri' ? durum.sayfa.anlik : null;
  /* Arama ya da süzgeç açıkken kalan sayfalar; kapsam değişince ya da yenilenince (yeni anlık görüntü) yeniden. */
  useEffect(() => {
    if (tumuGerek && durum.durum === 'veri') liste.tumunuYukle();
  }, [tumuGerek, durum.durum, durum.kapsam, anlik, liste]);
  /* Kapsam ya da anlık görüntü değişince (yenileme) eşleştirici sıfırlanır: aynı kimlik güncel veriyle yeniden değerlendirilir. */
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const eslestir = useMemo(ilanEslestirici, [durum.kapsam, anlik]);
  const yuklenen = durum.durum === 'veri' ? durum.ilanlar : BOS_LISTE;
  /* Şerit seçili bölgenin şirketlerinden: başka bölgeninki dokununca boş liste açardı. */
  const serit = useMemo(() => seritSirketleri(bolgedekiler(yuklenen, bolge)), [yuklenen, bolge]);
  /* Panel öncesi küme: seçenek sayıları da buradan (arama ve "Senin İçin" dahil, panel süzgeçleri hariç). */
  const onceki = useMemo(() => {
    if (uygunAcik && (!ogrenci || uygunSorunu)) return BOS_LISTE;
    const bulunan = aramaVar ? eslestir(yuklenen, aranan) : yuklenen;
    return ilanlariSuz(bulunan, { bolge, sirketler: [], siralama, ogrenci: ogrenci ?? null });
  }, [yuklenen, aranan, aramaVar, eslestir, bolge, siralama, uygunAcik, ogrenci, uygunSorunu]);
  const { liste: gorunen, bolumsuzIlk } = useMemo(
    () => bolumeGoreDiz(panelSayisi > 0 ? panelSuz(onceki, panel, sirketler) : onceki, panel.bolum, siralama),
    [onceki, panel, sirketler, panelSayisi, siralama],
  );
  const taraniyor = tumuGerek && durum.durum === 'veri' && durum.sayfa.dahaVar && !durum.ekHata;
  const profilOkunuyor = uygunAcik && ogrenci === undefined;
  /* null: henüz bilinmiyor · undefined: ölçülemiyor (hata, yarım tarama, eksik profil); satırda sayı yok. */
  const adet =
    durum.durum === 'yukleniyor' || profilOkunuyor
      ? null
      : durum.durum === 'hata' || uygunSorunu
        ? undefined
        : !aramaVar && !suzgecVar
          ? durum.sayfa.toplam
          : durum.sayfa.dahaVar
            ? durum.ekHata
              ? undefined
              : null
            : gorunen.length;

  /*
    TEK AĞAÇ: yükleme, hata, boş ve dolu durum aynı FlatList'te. Kutu bu
    sayede liste başlığında durup içerikle birlikte kayabiliyor (web'deki
    gibi) ama durum değişince yeniden kurulmuyor; yeniden kurulduğunda
    yazılan metin aramaya ulaşmıyordu (yukarıdaki cihaz ölçümü).
  */
  const ust = (
    <View style={s.ust}>
      <View style={s.giris}>
        <Image source={require('../../assets/ilanlar-laptop.webp')} accessibilityIgnoresInvertColors style={s.laptop} />
        <Text style={s.girisBasligi} accessibilityRole="header">
          Staj İlanları
        </Text>
        <Text style={s.girisMetni}>Staj, part-time ve yeni mezun programlarını keşfet.</Text>
        <View style={s.aramaKutusu}>
          <Simge ad="search" boyut={20} renk={renk.soluk} />
          <TextInput
            key={kutu.anahtar}
            ref={aramaRef}
            defaultValue={ilkMetin}
            autoFocus={kutu.anahtar === odakAnahtari.current}
            onChangeText={denetci.yaz}
            onSubmitEditing={(e) => denetci.gonder(e.nativeEvent.text)}
            placeholder="Pozisyon, şirket veya anahtar kelime ara"
            placeholderTextColor={renk.soluk}
            /* Webde yazı 16, yer tutucu 13: uzun yer tutucu 16'da kesiliyor. */
            style={[s.aramaGirdisi, !metin && s.yerTutucu]}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Pozisyon, şirket veya anahtar kelime ara"
          />
          {metin ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={temizle} hitSlop={8} style={s.temizle}>
              <Simge ad="x" boyut={18} renk={renk.soluk} />
            </Pressable>
          ) : null}
        </View>
      </View>
      {panelAcik && durum.durum === 'veri' ? (
        <SuzgecPaneli
          ilanlar={onceki}
          bolge={bolge}
          secim={panel}
          onSecim={panelDegis}
          sirketler={sirketler}
          onSirket={sirketSec}
          sektorler={sektorler}
          acikSayi={panelSayisi}
          onTemizle={suzgecleriTemizle}
          taraniyor={taraniyor}
          adet={adet}
          onKapat={() => setPanelAcik(false)}
        />
      ) : null}
      <IlanSeridi
        bolge={bolge}
        onBolge={bolgeSec}
        uygun={ogrenciId ? { acik: uygunAcik, onDegis: () => setUygunSecili((o) => !o) } : undefined}
        sirketler={panelAcik ? BOS_SERIT : serit}
        secili={sirketler}
        onSec={sirketSec}
        adet={adet}
        siralama={siralama}
        onSiralama={setSiralama}
      />
    </View>
  );

  const satirCiz = useCallback(
    ({ item }: { item: IlanOzeti }) => (
      <IlanSatiri
        ilan={item}
        kayit={gorunum(item.id)}
        onKaydet={degistir}
        onayli={onaylilar.has(item.ham.companyId ?? '')}
        basvuruldu={basvurulduMu(item.ham, ogrenciId, basvurular)}
        baslik={item.id === bolumsuzIlk ? BOLUM_YOK : null}
      />
    ),
    [gorunum, degistir, onaylilar, ogrenciId, basvurular, bolumsuzIlk],
  );

  const bos =
    durum.durum === 'yukleniyor' || profilOkunuyor ? (
      <View style={s.yatay}>
        <IskeletListesi />
      </View>
    ) : durum.durum === 'hata' ? (
      <BaglantiHatasi tur={durum.tur} onTekrar={() => liste.kapsam(durum.kapsam)} />
    ) : uygunSorunu ? (
      <Text style={[yazi.govde, s.bos]}>
        {uygunSorunu === 'okunamadi' ? 'Profilin şu an okunamadı. Biraz sonra yeniden dene.' : 'Sana uygun ilanları seçebilmemiz için bölümün ya da şehrin gerekli.'}
      </Text>
    ) : taraniyor || (tumuGerek && durum.ekHata) ? undefined : (
      /* Tarama sürerken ya da yarım kaldıysa "sonuç yok" denmez; altta durum/hata yazıyor. */
      <Text style={[yazi.govde, s.bos]}>
        {panel.il !== 'all' && panelSayisi === 1 && !aramaVar ? IL_YOK_CUMLESI : aramaVar && panelSayisi === 0 ? 'Aramana uyan ilan yok.' : uygunAcik || panelSayisi > 0 ? 'Bu seçime uyan ilan yok.' : BOS_METNI[bolge]}
      </Text>
    );

  return (
    <FlatList
      ref={listeRef}
      style={s.sayfa}
      data={gorunen}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      keyExtractor={anahtarCikar}
      ListHeaderComponent={ust}
      contentContainerStyle={s.liste}
      ItemSeparatorComponent={Ayrac}
      renderItem={satirCiz}
      initialNumToRender={6}
      maxToRenderPerBatch={6}
      windowSize={5}
      removeClippedSubviews={Platform.OS === 'android'}
      onEndReached={tumuGerek ? undefined : () => liste.dahaFazla()}
      onEndReachedThreshold={0.6}
      refreshControl={
        <RefreshControl refreshing={durum.durum === 'veri' && durum.yenileniyor} onRefresh={() => liste.yenile()} colors={[renk.vurgu]} tintColor={renk.vurgu} />
      }
      ListEmptyComponent={bos}
      ListFooterComponent={
        durum.durum !== 'veri' || uygunSorunu ? undefined : durum.ekYukleniyor ? (
          <View style={[s.alt, s.ekHata]}>
            <ActivityIndicator color={renk.vurgu} accessibilityLabel="Daha fazla ilan yükleniyor" />
            {tumuGerek ? <Text style={yazi.kucuk}>{aramaVar ? 'Tüm katalogda aranıyor…' : 'Tüm ilanlar taranıyor…'}</Text> : null}
          </View>
        ) : durum.ekHata ? (
          <View style={[s.alt, s.ekHata]}>
            <Text style={yazi.ikincil}>{HATA_METNI[durum.ekHata]}</Text>
            <Pressable accessibilityRole="button" onPress={() => (tumuGerek ? liste.tumunuYukle() : liste.dahaFazla())} style={s.ikincilDugme}>
              <Text style={s.ikincilDugmeMetni}>Tekrar dene</Text>
            </Pressable>
          </View>
        ) : !tumuGerek && durum.ilanlar.length > 0 && !durum.sayfa.dahaVar ? (
          <Text style={[yazi.kucuk, s.alt, s.son]}>Tüm ilanlar listelendi.</Text>
        ) : undefined
      }
    />
  );
}

function Ayrac() {
  return <View style={s.ayrac} />;
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.yuzey },
  ust: { paddingHorizontal: bosluk.l, paddingTop: bosluk.l, paddingBottom: 10, gap: bosluk.m },
  giris: {
    padding: 14,
    borderRadius: kose.l,
    overflow: 'hidden',
    backgroundColor: '#E3EDFE',
    backgroundImage: 'linear-gradient(to bottom, #DDE9FE, #E9F1FE)',
  },
  laptop: { position: 'absolute', top: 6, right: 4, width: 136, height: 83 },
  girisBasligi: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.5, color: renk.metin },
  girisMetni: { marginTop: 4, minHeight: 40, maxWidth: '60%', fontSize: 13, lineHeight: 20, color: renk.ikincil },
  aramaKutusu: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: bosluk.m,
    paddingLeft: bosluk.m,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.vurguKenar,
    borderRadius: kose.m,
  },
  aramaGirdisi: { flex: 1, minHeight: 46, paddingHorizontal: 8, paddingVertical: 0, fontSize: 16, color: renk.metin },
  yerTutucu: { fontSize: 13 },
  temizle: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  liste: { paddingBottom: bosluk.xl },
  yatay: { paddingHorizontal: 10 },
  ayrac: { height: 10 },
  basili: { opacity: 0.6 },
  suzgecDugmesi: { width: 44, height: 44, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  rozet: { position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  rozetMetni: { color: renk.vurguMetin, fontSize: 11, lineHeight: 14, fontWeight: '700' },
  grupBasligi: { paddingTop: bosluk.s, paddingBottom: 10, fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.ikincil },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.xl },
  alt: { paddingVertical: bosluk.l },
  son: { textAlign: 'center' },
  ekHata: { alignItems: 'center', gap: bosluk.s },
  ikincilDugme: { minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.m, borderWidth: 1, borderColor: renk.vurgu, justifyContent: 'center' },
  ikincilDugmeMetni: { color: renk.vurgu, fontWeight: '700', fontSize: 15 },
});

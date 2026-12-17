import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { GUNDEM_KARTI_YUKSEKLIGI, GundemKarti } from '../../src/bilesenler/GundemKarti';
import { IlanKartiIskeleti } from '../../src/bilesenler/Iskelet';
import { Rozet } from '../../src/bilesenler/Rozet';
import { SirketLogosu } from '../../src/bilesenler/SirketLogosu';
import { ilanlaraGit } from '../../src/bilesenler/yonlendirme';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { anaSayfaVerisi, ilkAd, type AnaSayfaVerisi } from '../../src/veri/ana-sayfa';
import { ARAMA_YER_TUTUCU } from '../../src/veri/birlesik-arama';
import { ANA_SAYFA_DUYURU_ADEDI, gundemOku, type Duyuru, type Gundem } from '../../src/veri/gundem';
import { useOturum, type Oturum } from '../../src/veri/hesap';
import { supabaseAl } from '../../src/veri/istemci';
import { sayiMetni, SITE_ADRESI } from '../../src/veri/ilan-bicimi';
import { hataTuru, ilanYukleyici, type IlanOzeti, type KatalogHataTuru, type YuklemeSonucu } from '../../src/veri/katalog';
import { ilaniKaydet, kaydiKaldir, kayitliKimlikler } from '../../src/veri/kayitli';
import { ilerlemeHedefi, profilIlerlemesi } from '../../src/veri/profil';

/*
  ANA SAYFA v3 (14 Aralık 2026, kullanıcının yeni görseli): yukarıdan aşağı
  karşılama, arama kutusu (birleşik arama ekranını açar), hızlı menü
  (Gündem, İlanlar, Burslar, Etkinlikler, Rehber), sayı kartı, profil
  ilerlemesi, gündemden öne çıkanlar (yatay, fotoğrafsız), son eklenen
  ilanlar (alt alta, kaydetli), "Burslar ve Diğer Fırsatlar" kartı.
  v3 ile kalkanlar: mavi ilan bandı (yerinde açık mavi sayı kartı),
  avatarlı karşılama, "Öne Çıkan İlanlar" yatay şeridi.
  Her sayı ve içerik sunucudan; 0 olan sayı yazılmaz, veri yoksa bölüm
  dürüst bir cümle gösterir. Karşılama, arama, hızlı menü ve Burslar
  kartı veriye bağlı değil: yüklenirken ve katalog düştüğünde de çizilir.
  Katalog hatası yalnız ilan bölümlerini etkiler; gündem kendi durumunu
  kendisi taşır (biri düşünce öteki kilitlenmez).
*/
type Durum = YuklemeSonucu<AnaSayfaVerisi> | { durum: 'yukleniyor' };
type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

export default function AnaSayfa() {
  const yukleyici = useMemo(() => ilanYukleyici(() => anaSayfaVerisi(supabaseAl())), []);
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  /* Çekerek yenileme gündemi de yeniden okutur; sayaç değişince bölüm kendi isteğini atar. */
  const [yenilemeSayaci, setYenilemeSayaci] = useState(0);
  /* Tek oturum aboneliği: karşılama, ilerleme, gündem ve kaydet aynı değeri okur (profiles iki kez sorgulanmaz). */
  const oturum = useOturum();

  const yukle = useCallback(
    (yenileme = false) => {
      if (yenileme) {
        setYenileniyor(true);
        setYenilemeSayaci((n) => n + 1);
      } else setDurum({ durum: 'yukleniyor' });
      yukleyici.yukle().then((sonuc) => {
        setYenileniyor(false);
        if (!sonuc) return; /* eski istek */
        /* Yenileme düşerse eldeki özet korunur. */
        setDurum((onceki) => (yenileme && sonuc.durum === 'hata' && onceki.durum === 'veri' ? onceki : sonuc));
      });
    },
    [yukleyici],
  );

  useEffect(() => {
    yukle();
  }, [yukle]);

  return (
    <ScrollView
      style={s.sayfa}
      contentContainerStyle={s.icerik}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
    >
      <View style={s.bolumler}>
        <Karsilama oturum={oturum} />
        <AramaAlani />
        <HizliErisim />
        <SayiKarti durum={durum} />
        <ProfilIlerlemesi oturum={oturum} />
        <GundemOzeti oturum={oturum} yenilemeSayaci={yenilemeSayaci} />
        <SonIlanlar durum={durum} oturum={oturum} onTekrar={() => yukle()} />
        <BurslarKarti />
      </View>
    </ScrollView>
  );
}

/*
  Karşılama: yalnız giriş yapmış ve profilinde adı olan kullanıcıda.
  v3'te avatar yok (görsel). Misafirde ve ad okunamadıysa satır hiç yer
  kaplamaz (v2 kuralı aynen): adsız bir "Merhaba!" kimseye seslenmiyor.
  El sallama simgesi okuyucuya okunmuyor; etiket düz cümle.
*/
function Karsilama({ oturum }: { oturum: Oturum }) {
  const ad = oturum.durum === 'giris' ? ilkAd(oturum.ad) : null;
  if (oturum.durum !== 'giris' || !ad) return null;
  return (
    <View style={s.karsilama} accessible accessibilityLabel={`Merhaba ${ad}. Kariyerine değer katacak yeni fırsatları keşfet.`}>
      <Text style={s.selam} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        Merhaba {ad}! 👋
      </Text>
      <Text style={yazi.ikincil}>Kariyerine değer katacak yeni fırsatları keşfet.</Text>
    </View>
  );
}

/*
  Girdi görünümlü düğme: yazma birleşik arama ekranında (app/arama.tsx;
  orada giriş otomatik odaklanıyor). Metin ekranın gerçekten aradığı
  içerikleri sayıyor: ilan, burs, etkinlik, şirket, şehir (ve rehber).
*/
function AramaAlani() {
  return (
    <Pressable
      accessibilityRole="search"
      accessibilityLabel={ARAMA_YER_TUTUCU}
      accessibilityHint="Arama ekranını açar"
      onPress={() => router.push('/arama')}
      style={({ pressed }) => [s.arama, pressed && s.basili]}
    >
      <Ionicons name="search" size={20} color={renk.soluk} />
      <Text style={s.aramaMetni} numberOfLines={1}>
        {ARAMA_YER_TUTUCU}
      </Text>
    </Pressable>
  );
}

/*
  HIZLI MENÜ (v2 sırası, kullanıcı kararı): tek satır beş kutu. Hepsi
  misafire açık; oturum gereken yer hedef ekranın kendisi söylüyor.
  v3: Gündem kutusu DOLU MAVİ zemin, beyaz simge ve yazı (görsel);
  diğerleri beyaz kart. İlanlar bir sekme: navigate yığına kopya eklemez.
  360 dp genişlikte kutu ~60 dp; "Etkinlikler" gerekirse küçülüyor.
*/
const HIZLI_MENU: Array<{ etiket: string; simge: SimgeAdi; git: () => void; vurgulu?: boolean }> = [
  { etiket: 'Gündem', simge: 'newspaper-outline', git: () => router.push('/gundem'), vurgulu: true },
  { etiket: 'İlanlar', simge: 'briefcase-outline', git: () => ilanlaraGit() },
  { etiket: 'Burslar', simge: 'school-outline', git: () => router.push('/firsatlar') },
  { etiket: 'Etkinlikler', simge: 'calendar-outline', git: () => router.push('/etkinlikler') },
  { etiket: 'Rehber', simge: 'book-outline', git: () => router.push('/rehber') },
];

function HizliErisim() {
  return (
    <View style={s.hizli}>
      {HIZLI_MENU.map((k) => (
        <Pressable
          key={k.etiket}
          accessibilityRole="button"
          accessibilityLabel={k.etiket}
          onPress={k.git}
          style={({ pressed }) => [s.hizliKutu, k.vurgulu && s.hizliVurgulu, pressed && s.basili]}
        >
          <Ionicons name={k.simge} size={24} color={k.vurgulu ? renk.vurguMetin : renk.vurgu} />
          <Text style={[s.hizliMetin, k.vurgulu && s.hizliVurguluMetin]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {k.etiket}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/*
  SAYI KARTI (v3, mavi bandın yerinde): açık mavi tek kart, ince dikey
  ayraçlı en çok üç sütun. Sayılar katalogun total / companyTotal /
  cityTotal değerleri (anaSayfaVerisi). 0 olan sütun çizilmez; hiçbiri
  yoksa ya da katalog düştüyse kart yok. Yüklenirken aynı ölçüde düz kutu.
  Görseldeki "Staj İlanı" yerine "İlan": katalog toplamı staj dışı türleri
  de (MT, erken kariyer) sayıyor (RPC p_tip = null); bu sayıya "staj"
  demek yanlış olurdu.
*/
function SayiKarti({ durum }: { durum: Durum }) {
  if (durum.durum === 'yukleniyor') return <View style={[s.sayiKarti, s.sayiIskelet]} importantForAccessibility="no-hide-descendants" />;
  if (durum.durum !== 'veri') return null;
  const v = durum.veri;
  const sutunlar = (
    [
      { simge: 'briefcase-outline', sayi: v.toplam, etiket: 'İlan' },
      { simge: 'business-outline', sayi: v.sirketToplam, etiket: 'Şirket' },
      { simge: 'location-outline', sayi: v.sehirToplam, etiket: 'Şehir' },
    ] as Array<{ simge: SimgeAdi; sayi: number; etiket: string }>
  ).filter((k) => k.sayi > 0);
  if (sutunlar.length === 0) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${sutunlar.map((k) => `${sayiMetni(k.sayi)} ${k.etiket}`).join(', ')}. İlanlara göz at`}
      onPress={() => ilanlaraGit()}
      style={({ pressed }) => [s.sayiKarti, pressed && s.basili]}
    >
      {sutunlar.map((k, i) => (
        <View key={k.etiket} style={[s.sayiSutun, i > 0 && s.sayiAyrac]}>
          <Ionicons name={k.simge} size={20} color={renk.vurgu} />
          <Text style={s.sayiDeger} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {sayiMetni(k.sayi)}
          </Text>
          <Text style={s.sayiEtiket} numberOfLines={1}>
            {k.etiket}
          </Text>
        </View>
      ))}
    </Pressable>
  );
}

type Ilerleme = NonNullable<Awaited<ReturnType<typeof profilIlerlemesi>>>;

/*
  Profil ilerlemesi (B5c): yalnız öğrenci hesabında ve sonuç gelmiş, profil
  eksikken çizilir. Yüklenirken, hata olursa, profil satırı yoksa ya da
  profil tamamsa hiçbir şey çizilmez (iskelet de yok): yanlış ya da boş bir
  yüzde göstermektense satır hiç yer kaplamaz. Rol okunamadıysa (null)
  öğrenci sayılmaz. Ekrana her dönüşte yeniden okunur; düzenlemeden
  dönünce satır güncellenir ya da kaybolur. Sonuç kullanıcı kimliğine
  bağlı tutulur: hesap değişince öncekinin yüzdesi görünmez.
  Hedef ilk eksik adıma göre (ilerlemeHedefi): mobilde yazılabilen adım
  uygulama içinde, diğerleri web profilinde; dışarı açıldığı simgeden ve
  rolden belli. Adrese kişisel veri ya da kimlik girmez.
  v3 görünümü: solda kısmi yay çizen yüzde halkası, başlık "Profilini
  Tamamla", görseldeki alt cümle; sıradaki adım okuyucu etiketinde.
*/
function ProfilIlerlemesi({ oturum }: { oturum: Oturum }) {
  const kullaniciId = oturum.durum === 'giris' && oturum.rol === 'student' ? oturum.kullaniciId : null;
  const [sonuc, setSonuc] = useState<{ kullaniciId: string; ilerleme: Ilerleme } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId) return;
      let canli = true;
      profilIlerlemesi(kullaniciId).then(
        (ilerleme) => canli && setSonuc(ilerleme ? { kullaniciId, ilerleme } : null),
        () => canli && setSonuc(null),
      );
      return () => {
        canli = false;
      };
    }, [kullaniciId]),
  );

  if (!kullaniciId || !sonuc || sonuc.kullaniciId !== kullaniciId || sonuc.ilerleme.tamam) return null;
  const { oran, adimlar } = sonuc.ilerleme;
  /* tamam === false ise en az bir eksik adım var; etiket web'deki gibi küçük harfle. */
  const sirada = adimlar.find((a) => !a.tamam)?.etiket ?? '';
  const hedef = ilerlemeHedefi(adimlar);
  if (!hedef) return null;
  const web = hedef.tur === 'web';
  const git = () => {
    if (hedef.tur === 'uygulama') router.push(hedef.yol);
    /* Tarayıcı açılamazsa sessiz kalır; satır uygulamayı çökertmez. */
    else Linking.openURL(`${SITE_ADRESI}/profil`).catch(() => undefined);
  };
  return (
    <Pressable
      accessibilityRole={web ? 'link' : 'button'}
      accessibilityLabel={`Profilin yüzde ${oran} tamam, sırada: ${sirada}. ${web ? "stajimvar.com'da düzenle" : 'Profili düzenle'}`}
      onPress={git}
      style={({ pressed }) => [s.ilerleme, pressed && s.basili]}
    >
      <YuzdeHalkasi oran={oran} />
      <View style={s.metinler}>
        <Text style={yazi.kartBasligi} numberOfLines={1}>
          Profilini Tamamla
        </Text>
        <Text style={yazi.ikincil} numberOfLines={2}>
          Daha uygun fırsatlar için profil bilgilerini tamamla.
        </Text>
      </View>
      <Ionicons name={web ? 'open-outline' : 'chevron-forward'} size={20} color={renk.soluk} />
    </Pressable>
  );
}

/*
  YÜZDE HALKASI: SVG paketi yok (yeni paket eklenmiyor); yay iki yarım
  kırpma kutusuyla çiziliyor. Her kutuda yalnız iki kenarı renkli bir
  daire (yarım yay) döndürülüyor: sağ kutu 0–%50'yi, sol kutu %50–%100'ü
  gösteriyor. Altta açık mavi tam halka (iz). Yüzde ortada metin olarak
  da var: renk tek başına bilgi taşımıyor.
*/
const HALKA = 52;
const KALINLIK = 5;

function YuzdeHalkasi({ oran }: { oran: number }) {
  const p = Math.max(0, Math.min(100, oran)) / 100;
  const sag = Math.min(p, 0.5) * 360;
  const sol = Math.max(0, p - 0.5) * 360;
  return (
    <View style={s.halka} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <View style={[s.yay, s.iz]} />
      {sag > 0 ? (
        <View style={[s.halkaKirp, { left: HALKA / 2 }]}>
          <View style={[s.yay, s.yaySol, { left: -HALKA / 2, transform: [{ rotate: `${sag + 45}deg` }] }]} />
        </View>
      ) : null}
      {sol > 0 ? (
        <View style={[s.halkaKirp, { left: 0 }]}>
          <View style={[s.yay, s.yaySag, { left: 0, transform: [{ rotate: `${sol + 45}deg` }] }]} />
        </View>
      ) : null}
      <Text style={s.halkaMetni} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
        %{oran}
      </Text>
    </View>
  );
}

/* Bölüm başlığı ve sağda "Tümünü Gör"; başlık dar ekranda küçülür, bağlantı her zaman görünür. */
function BolumUst({ baslik, tumu }: { baslik: string; tumu?: () => void }) {
  return (
    <View style={s.bolumUst}>
      <Text style={[yazi.bolumBasligi, s.bolumBaslik]} accessibilityRole="header" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
        {baslik}
      </Text>
      {tumu ? (
        <Pressable accessibilityRole="link" accessibilityLabel={`${baslik}: tümünü gör`} onPress={tumu} hitSlop={12} style={s.tumu}>
          <Text style={s.baglanti}>Tümünü Gör</Text>
          <Ionicons name="chevron-forward" size={16} color={renk.vurgu} />
        </Pressable>
      ) : null}
    </View>
  );
}

type GundemSonucu = { kullaniciId: string } & ({ durum: 'veri'; gundem: Gundem } | { durum: 'hata'; tur: KatalogHataTuru });

/*
  GÜNDEMDEN ÖNE ÇIKANLAR: kullanıcının üniversitesinin en yeni resmî
  duyuruları (gundem.ts, web Kampüsüm ile aynı RPC), en çok 3. Misafirde
  istek atılmaz, tek satır. Okul yoksa, kaynak yoksa, son 30 günde duyuru
  yoksa ya da kaynak okunamadıysa her biri kendi cümlesi; yüklenemezse
  yalnız bu bölüm "Tekrar dene" gösterir. Ekrana her dönüşte ve çekerek
  yenilemede yeniden okunur; o sırada eldeki liste ekranda kalır.
  v3: duyurular yatay kaydırılan, fotoğrafsız kompakt kartlar (GundemKarti).
*/
function GundemOzeti({ oturum, yenilemeSayaci }: { oturum: Oturum; yenilemeSayaci: number }) {
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [sonuc, setSonuc] = useState<GundemSonucu | null>(null);
  const [deneme, setDeneme] = useState(0);

  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId) return;
      let canli = true;
      gundemOku(kullaniciId).then(
        (gundem) => {
          if (canli && gundem) setSonuc({ kullaniciId, durum: 'veri', gundem });
        },
        /* Eldeki liste varken düşen yenileme onu silmez. */
        (e) => {
          if (canli) setSonuc((o) => (o?.kullaniciId === kullaniciId && o.durum === 'veri' ? o : { kullaniciId, durum: 'hata', tur: hataTuru(e) }));
        },
      );
      return () => {
        canli = false;
      };
      /* yenilemeSayaci ve deneme yalnız yeniden okutmak için bağımlılıkta. */
    }, [kullaniciId, yenilemeSayaci, deneme]),
  );

  let govde: ReactNode;
  if (oturum.durum === 'misafir') {
    govde = <Text style={yazi.ikincil}>Giriş yaptığında üniversitenin resmî duyuruları burada görünür.</Text>;
  } else if (!kullaniciId || !sonuc || sonuc.kullaniciId !== kullaniciId) {
    govde = <View style={s.duyuruIskelet} accessible accessibilityLabel="Duyurular yükleniyor" />;
  } else if (sonuc.durum === 'hata') {
    govde = (
      <View style={s.satirHata}>
        <Text style={[yazi.ikincil, s.esnek]}>{sonuc.tur === 'sunucu' ? 'Duyurular şu an yüklenemedi.' : 'Duyurular için bağlantı kurulamadı.'}</Text>
        <Pressable accessibilityRole="button" onPress={() => setDeneme((n) => n + 1)} hitSlop={12} style={s.tekrar}>
          <Text style={s.baglanti}>Tekrar dene</Text>
        </Pressable>
      </View>
    );
  } else {
    const g = sonuc.gundem;
    govde =
      g.durum === 'okul-yok' ? (
        /*
          Şirket hesabının öğrenci profili yok; RPC okul vermiyor. "Üniversiteni
          ekle" ona yanlış yönlendirme olurdu (canlıda role='company' ile görüldü).
          Yönetici dışlanmıyor: öğrenci profilinde okul dolu olabiliyor.
        */
        oturum.durum === 'giris' && oturum.rol === 'company' ? (
          <Text style={yazi.ikincil}>Gündem, öğrenci hesaplarında üniversitenin resmî duyurularını gösterir.</Text>
        ) : (
          <Text style={yazi.ikincil}>Profiline üniversiteni eklediğinde okulunun resmî duyuruları burada görünür.</Text>
        )
      ) : g.durum === 'kaynak-yok' ? (
        <Text style={yazi.ikincil}>{g.okul} için resmî duyuru kaynağı henüz eklenmedi.</Text>
      ) : g.duyurular.length === 0 ? (
        <Text style={yazi.ikincil}>{g.kaynakOkundu ? 'Son 30 günde duyuru yok.' : 'Duyuru kaynağı henüz okunamadı.'}</Text>
      ) : (
        <GundemSeridi duyurular={g.duyurular.slice(0, ANA_SAYFA_DUYURU_ADEDI)} kaynak={g.universite} />
      );
  }

  return (
    <View style={s.bolum}>
      <BolumUst baslik="Gündemden Öne Çıkanlar" tumu={() => router.push('/gundem')} />
      {govde}
    </View>
  );
}

/*
  Yatay duyuru şeridi: kart ekran genişliğinin %80'i, sonraki kartın
  kenarı görünür (kaydırılabildiği belli) ve kaydırma kart sınırına
  oturur (snapToInterval). Altındaki noktalar kart sayısı kadar; tek
  kartta nokta yok. Noktalar yalnız görsel: okuyucu kartları sırayla geziyor.
*/
function GundemSeridi({ duyurular, kaynak }: { duyurular: Duyuru[]; kaynak: string }) {
  const { width } = useWindowDimensions();
  const genislik = Math.round(width * 0.8);
  const adim = genislik + bosluk.m;
  const [etkin, setEtkin] = useState(0);
  return (
    <View style={s.gundemSerit}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        snapToInterval={adim}
        decelerationRate="fast"
        style={s.serit}
        contentContainerStyle={s.seritIcerik}
        scrollEventThrottle={32}
        onScroll={(e) => setEtkin(Math.max(0, Math.min(duyurular.length - 1, Math.round(e.nativeEvent.contentOffset.x / adim))))}
      >
        {duyurular.map((d) => (
          <GundemKarti key={d.adres} duyuru={d} kaynak={kaynak} genislik={genislik} />
        ))}
      </ScrollView>
      {duyurular.length > 1 ? (
        <View style={s.noktalar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {duyurular.map((d, i) => (
            <View key={d.adres} style={[s.nokta, i === etkin && s.noktaEtkin]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

type KayitDurumu = { kullaniciId: string; kayitli: Set<string> };
type KayitGorunumu = 'misafir' | 'kayitli' | 'kayitsiz' | 'bilinmiyor';

/*
  SON EKLENEN İLANLAR (v3): katalogun ilk sayfasındaki ilk 5 ilan
  (anaSayfaVerisi.yeniler; sunucunun yayın tarihine göre azalan sırası),
  alt alta kartlar: logo, şirket, başlık, tür rozeti ve konum hapı.
  KAYDET: web'le aynı saved_listings (kayitli.ts). Kayıt durumu beş kart
  için TEK sorguyla (kayitliKimlikler), ekrana her dönüşte yeniden:
  ayrıntıda kaydedilen ilan geri dönünce dolu görünür. Durum okunamazsa
  ya da henüz gelmediyse girişli kullanıcıda simge çizilmez (bilinmeyen
  durum "kaydedilmemiş" gibi gösterilmez). Misafirde simge giriş ekranına
  gider (ilan ayrıntısındaki Kaydet ile aynı yol).
*/
function SonIlanlar({ durum, oturum, onTekrar }: { durum: Durum; oturum: Oturum; onTekrar: () => void }) {
  const ilanlar = durum.durum === 'veri' ? durum.veri.yeniler : [];
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const kimlikler = ilanlar.map((i) => i.id).join(',');
  const [kayit, setKayit] = useState<KayitDurumu | null>(null);
  const [mesgul, setMesgul] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (!kullaniciId || !kimlikler) return;
      let canli = true;
      kayitliKimlikler(kullaniciId, kimlikler.split(',')).then(
        (kayitli) => canli && setKayit({ kullaniciId, kayitli }),
        () => canli && setKayit(null),
      );
      return () => {
        canli = false;
      };
    }, [kullaniciId, kimlikler]),
  );

  const bilinen = kullaniciId && kayit?.kullaniciId === kullaniciId ? kayit.kayitli : null;

  const degistir = async (ilanId: string) => {
    if (!kullaniciId) {
      router.push({ pathname: '/giris', params: { don: '1' } });
      return;
    }
    if (!bilinen || mesgul) return;
    const kayitliydi = bilinen.has(ilanId);
    setMesgul(ilanId);
    try {
      if (kayitliydi) await kaydiKaldir(kullaniciId, ilanId);
      else await ilaniKaydet(kullaniciId, ilanId);
      setKayit((o) => {
        if (!o || o.kullaniciId !== kullaniciId) return o;
        const yeni = new Set(o.kayitli);
        if (kayitliydi) yeni.delete(ilanId);
        else yeni.add(ilanId);
        return { kullaniciId, kayitli: yeni };
      });
    } catch {
      /* Durum değişmedi; simge eski hâlinde kalır. */
    } finally {
      setMesgul(null);
    }
  };

  const gorunum = (id: string): KayitGorunumu => (!kullaniciId ? 'misafir' : !bilinen ? 'bilinmiyor' : bilinen.has(id) ? 'kayitli' : 'kayitsiz');

  return (
    <View style={s.bolum}>
      <BolumUst baslik="Son Eklenen İlanlar" tumu={ilanlar.length > 0 ? () => ilanlaraGit() : undefined} />
      {durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={onTekrar} />
      ) : durum.durum === 'yukleniyor' ? (
        <IlanKartiIskeleti />
      ) : ilanlar.length === 0 ? (
        <Text style={yazi.ikincil}>Şu an yayında ilan yok.</Text>
      ) : (
        <View style={s.ilanlar}>
          {ilanlar.map((ilan) => (
            <SonIlanKarti key={ilan.id} ilan={ilan} kayit={gorunum(ilan.id)} mesgul={mesgul === ilan.id} onKaydet={() => degistir(ilan.id)} />
          ))}
        </View>
      )}
    </View>
  );
}

function SonIlanKarti({ ilan, kayit, mesgul, onKaydet }: { ilan: IlanOzeti; kayit: KayitGorunumu; mesgul: boolean; onKaydet: () => void }) {
  const kayitli = kayit === 'kayitli';
  return (
    <View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={[ilan.baslik, ilan.sirket, ilan.tip, ilan.konum].filter(Boolean).join(', ')}
        onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: ilan.id } })}
        style={({ pressed }) => [s.ilanKart, pressed && s.basili]}
      >
        <SirketLogosu ad={ilan.sirket} adres={ilan.logo} boyut={48} />
        <View style={s.metinler}>
          <Text style={s.ilanSirket} numberOfLines={1}>
            {ilan.sirket}
          </Text>
          <Text style={s.ilanBaslik} numberOfLines={2}>
            {ilan.baslik}
          </Text>
          {ilan.tip || ilan.konum ? (
            <View style={s.ilanRozetler}>
              {ilan.tip ? <Rozet metin={ilan.tip} tur="vurgu" /> : null}
              {ilan.konum ? (
                <View style={s.konumHap}>
                  <Ionicons name="location-outline" size={12} color={renk.ikincil} />
                  <Text style={s.konumMetni} numberOfLines={1}>
                    {ilan.konum}
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </Pressable>
      {kayit === 'bilinmiyor' ? null : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={kayit === 'misafir' ? 'Kaydetmek için giriş yap' : kayitli ? 'Kaydı kaldır' : 'Kaydet'}
          accessibilityState={{ selected: kayitli, busy: mesgul }}
          onPress={onKaydet}
          disabled={mesgul}
          style={({ pressed }) => [s.kaydet, (pressed || mesgul) && s.basili]}
        >
          <Ionicons name={kayitli ? 'bookmark' : 'bookmark-outline'} size={22} color={kayitli ? renk.vurgu : renk.soluk} />
        </Pressable>
      )}
    </View>
  );
}

/*
  BURSLAR VE DİĞER FIRSATLAR (v3, görselde geri geldi): /firsatlar
  ekranının iki parçasını ("Burslar | Diğer Fırsatlar") anan kart. Sayı
  yok: ekran kendi sayılarını gösteriyor; kart veriye bağlı değil.
*/
function BurslarKarti() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Burslar ve Diğer Fırsatlar. Burs, gençlik programı, yarışma ve destekleri keşfet."
      onPress={() => router.push('/firsatlar')}
      style={({ pressed }) => [s.bursKarti, pressed && s.basili]}
    >
      <View style={s.bursSimge}>
        <Ionicons name="gift-outline" size={22} color={renk.vurguMetin} />
      </View>
      <View style={s.metinler}>
        <Text style={yazi.kartBasligi} numberOfLines={1}>
          Burslar ve Diğer Fırsatlar
        </Text>
        <Text style={yazi.ikincil} numberOfLines={2}>
          Burs, gençlik programı, yarışma ve destekleri keşfet.
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={renk.vurgu} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { flexGrow: 1, padding: bosluk.l, paddingBottom: bosluk.xxl },
  bolumler: { gap: bosluk.l },
  bolum: { gap: bosluk.m, marginTop: bosluk.s },
  bolumUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.s },
  bolumBaslik: { flexShrink: 1 },
  tumu: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  karsilama: { gap: 2 },
  selam: { fontSize: 24, lineHeight: 30, fontWeight: '800', color: renk.metin },
  arama: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    minHeight: 48,
    paddingHorizontal: bosluk.m,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.tam,
  },
  aramaMetni: { flex: 1, fontSize: 15, color: renk.soluk },
  hizli: { flexDirection: 'row', gap: 6 },
  hizliKutu: {
    flex: 1,
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: bosluk.xs,
    paddingVertical: bosluk.m,
    paddingHorizontal: 2,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.l,
  },
  hizliVurgulu: { backgroundColor: renk.vurgu, borderColor: renk.vurgu },
  hizliMetin: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.metin },
  hizliVurguluMetin: { color: renk.vurguMetin },
  sayiKarti: { flexDirection: 'row', alignItems: 'stretch', paddingVertical: bosluk.m, backgroundColor: renk.vurguZemin, borderRadius: kose.l },
  sayiIskelet: { height: 84, backgroundColor: renk.iskelet },
  sayiSutun: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, paddingHorizontal: bosluk.s },
  /* Ayraç açık mavi zeminde ince kenar rengi (yeni renk yok). */
  sayiAyrac: { borderLeftWidth: 1, borderLeftColor: renk.kenar },
  sayiDeger: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: renk.metin },
  sayiEtiket: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.ikincil },
  ilerleme: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    minHeight: 76,
    paddingVertical: bosluk.m,
    paddingHorizontal: bosluk.l,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.l,
  },
  halka: { width: HALKA, height: HALKA, alignItems: 'center', justifyContent: 'center' },
  halkaKirp: { position: 'absolute', top: 0, width: HALKA / 2, height: HALKA, overflow: 'hidden' },
  yay: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: HALKA,
    height: HALKA,
    borderRadius: HALKA / 2,
    borderWidth: KALINLIK,
    borderTopColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: 'transparent',
  },
  iz: { borderTopColor: renk.vurguZemin, borderRightColor: renk.vurguZemin, borderBottomColor: renk.vurguZemin, borderLeftColor: renk.vurguZemin },
  /* Sol yarım yay (alt + sol kenar 135–315°, +45° ile 180–360°): sağ kırpmada dönerek 0–180°'yi doldurur. */
  yaySol: { borderBottomColor: renk.vurgu, borderLeftColor: renk.vurgu },
  /* Sağ yarım yay (üst + sağ kenar 315–135°, +45° ile 0–180°): sol kırpmada dönerek 180–360°'yi doldurur. */
  yaySag: { borderTopColor: renk.vurgu, borderRightColor: renk.vurgu },
  halkaMetni: { fontSize: 13, fontWeight: '800', color: renk.vurguKoyu, paddingHorizontal: KALINLIK + 1 },
  duyuruIskelet: { height: GUNDEM_KARTI_YUKSEKLIGI, borderRadius: kose.l, backgroundColor: renk.iskelet },
  satirHata: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  esnek: { flex: 1 },
  tekrar: { minHeight: 44, justifyContent: 'center' },
  gundemSerit: { gap: bosluk.s },
  serit: { marginHorizontal: -bosluk.l },
  seritIcerik: { paddingHorizontal: bosluk.l, gap: bosluk.m },
  noktalar: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
  nokta: { width: 6, height: 6, borderRadius: 3, backgroundColor: renk.kenar },
  noktaEtkin: { width: 16, backgroundColor: renk.vurgu },
  ilanlar: { gap: bosluk.m },
  /* Sağda kaydet simgesine yer: metin simgenin altına girmez. */
  ilanKart: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: bosluk.m,
    padding: bosluk.m,
    paddingRight: 48,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.l,
  },
  ilanSirket: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: renk.metin },
  ilanBaslik: { fontSize: 14, lineHeight: 19, color: renk.ikincil },
  ilanRozetler: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: bosluk.s, marginTop: bosluk.xs },
  konumHap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    maxWidth: '100%',
    paddingHorizontal: bosluk.s,
    paddingVertical: 3,
    borderRadius: kose.tam,
    backgroundColor: renk.zemin,
  },
  konumMetni: { flexShrink: 1, fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.ikincil },
  kaydet: { position: 'absolute', top: 2, right: 2, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  bursKarti: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    minHeight: 76,
    paddingVertical: bosluk.m,
    paddingHorizontal: bosluk.l,
    backgroundColor: renk.vurguZemin,
    borderRadius: kose.l,
    marginTop: bosluk.s,
  },
  bursSimge: { width: 44, height: 44, borderRadius: 22, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  basili: { opacity: 0.85 },
  baglanti: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
});

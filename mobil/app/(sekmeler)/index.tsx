import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { DuyuruKarti } from '../../src/bilesenler/DuyuruKarti';
import { IlanKartiIskeleti } from '../../src/bilesenler/Iskelet';
import { Rozet } from '../../src/bilesenler/Rozet';
import { SirketLogosu } from '../../src/bilesenler/SirketLogosu';
import { basHarfler } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { anaSayfaVerisi, ilkAd, selamlama, type AnaSayfaVerisi } from '../../src/veri/ana-sayfa';
import { ANA_SAYFA_DUYURU_ADEDI, gundemOku, type Gundem } from '../../src/veri/gundem';
import { useOturum, type Oturum } from '../../src/veri/hesap';
import { supabaseAl } from '../../src/veri/istemci';
import { sayiMetni, SITE_ADRESI } from '../../src/veri/ilan-bicimi';
import { hataTuru, ilanYukleyici, type IlanOzeti, type KatalogHataTuru, type YuklemeSonucu } from '../../src/veri/katalog';
import { ilerlemeHedefi, profilIlerlemesi } from '../../src/veri/profil';

/*
  ANA SAYFA (mobil B2c → ana sayfa v2, 14 Aralık 2026): yukarıdan aşağı
  karşılama, arama alanı, hızlı menü (Gündem, İlanlar, Burslar,
  Etkinlikler, Rehber), ilan bandı, profil ilerlemesi, gündemden öne
  çıkanlar, öne çıkan ilanlar. Her sayı ve içerik sunucudan; 0 olan sayı
  yazılmaz, veri yoksa bölüm dürüst bir cümle gösterir.
  v2 ile kalkanlar: CV / Başvurularım / Kaydedilenler kutuları (Profil
  sekmesinde zaten var) ve "Fırsatlar ve Burslar" kartı (Burslar kutusu
  aynı ekrana gidiyor).
  Tasarımdaki kapak görseli, kaydırmalı tanıtım ve "Başvurular başladı"
  gibi kampanya metinleri yok: yerinde gerçek sayılı ilan bandı.
  Karşılama, arama ve hızlı menü veriye bağlı değil: yüklenirken ve
  katalog düştüğünde de çizilir, kullanıcı hata ekranında takılı kalmaz.
  Katalog hatası yalnız ilan bölümünü etkiler; gündem kendi durumunu
  kendisi taşır (biri düşünce öteki kilitlenmez).
*/
type Durum = YuklemeSonucu<AnaSayfaVerisi> | { durum: 'yukleniyor' };
type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  `an`: her dokunuşta yeni değer; İlanlar aynı parametrelerle ikinci gelişte de uygular.
  `odak` her seferinde açık gönderilir: sekmeye dönüşte parametreler birleşirse
  önceki 'arama' kalıp "Tümünü gör" klavyeyi açmasın.
*/
function ilanlaraGit(odak: 'arama' | '' = '') {
  router.navigate({ pathname: '/ilanlar', params: { kapsam: 'all', odak, an: String(Date.now()) } });
}

export default function AnaSayfa() {
  const yukleyici = useMemo(() => ilanYukleyici(() => anaSayfaVerisi(supabaseAl())), []);
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  /* Çekerek yenileme gündemi de yeniden okutur; sayaç değişince bölüm kendi isteğini atar. */
  const [yenilemeSayaci, setYenilemeSayaci] = useState(0);
  /* Tek oturum aboneliği: karşılama, ilerleme ve gündem aynı değeri okur (profiles iki kez sorgulanmaz). */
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
        <IlanBandi durum={durum} />
        <ProfilIlerlemesi oturum={oturum} />
        <GundemOzeti oturum={oturum} yenilemeSayaci={yenilemeSayaci} />
        <IlanSeridi durum={durum} onTekrar={() => yukle()} />
      </View>
    </ScrollView>
  );
}

/*
  Karşılama: yalnız giriş yapmış ve profilinde adı olan kullanıcıda.
  Profil fotoğrafı özel kovada ve mobilde oturumla indirme yolu yok
  (KarsiGorseli.tsx başındaki gerekçe); yerine baş harf dairesi.
  Misafirde ve ad okunamadıysa satır hiç yer kaplamaz.
*/
function Karsilama({ oturum }: { oturum: Oturum }) {
  const ad = oturum.durum === 'giris' ? ilkAd(oturum.ad) : null;
  if (oturum.durum !== 'giris' || !ad) return null;
  const selam = `${selamlama()}, ${ad}`;
  return (
    <View style={s.karsilama} accessible accessibilityLabel={`${selam}. Kariyer yolculuğuna devam edelim.`}>
      <View style={s.avatar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Text style={s.avatarHarf}>{basHarfler(oturum.ad)}</Text>
      </View>
      <View style={s.karsilamaMetin}>
        <Text style={s.selam} numberOfLines={1}>
          {selam}
        </Text>
        <Text style={yazi.ikincil} numberOfLines={1}>
          Kariyer yolculuğuna devam edelim.
        </Text>
      </View>
    </View>
  );
}

/*
  Girdi görünümlü düğme: yazma İlanlar'daki gerçek arama kutusunda (aynı
  arama mantığı, tek yer). Arama yalnız ilanlarda; metin de yalnız onu
  söylüyor. Tasarımdaki süzgeç simgesi yok: arkasında bir işlev yok.
*/
function AramaAlani() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Staj, şirket veya şehir ara"
      accessibilityHint="İlanlar sekmesinde aramayı açar"
      onPress={() => ilanlaraGit('arama')}
      style={({ pressed }) => [s.arama, pressed && s.basili]}
    >
      <Ionicons name="search" size={20} color={renk.soluk} />
      <Text style={s.aramaMetni} numberOfLines={1}>
        Staj, şirket veya şehir ara
      </Text>
    </Pressable>
  );
}

/*
  HIZLI MENÜ (v2, kullanıcı kararı): tek satır beş kutu, bu sırayla.
  Hepsi misafire açık; oturum gereken yer hedef ekranın kendisi söylüyor.
  Gündem ilk ve açık mavi zeminli (tasarımdaki vurgu). İlanlar bir sekme:
  navigate yığına kopya eklemez; diğerleri yığın ekranı.
  360 dp genişlikte kutu ~60 dp; en uzun etiket "Etkinlikler" gerekirse
  küçülüyor (adjustsFontSizeToFit). Dokunma alanı kutunun kendisi, 72 yüksekliğinde.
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
          <Ionicons name={k.simge} size={24} color={renk.vurgu} />
          <Text style={s.hizliMetin} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
            {k.etiket}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

/*
  İlan bandı: tasarımdaki kapak kartının yerinde, katalogdan gerçek
  sayılarla. Yüklenirken aynı ölçüde düz kutu; katalog düşerse ya da
  yayında ilan yoksa bant yok ("0 ilan" yazılmaz; ilan bölümü dürüst
  cümleyi kendisi söylüyor).
*/
function IlanBandi({ durum }: { durum: Durum }) {
  if (durum.durum === 'yukleniyor') return <View style={[s.bant, s.bantIskelet]} importantForAccessibility="no-hide-descendants" />;
  if (durum.durum !== 'veri' || durum.veri.toplam <= 0) return null;
  const veri = durum.veri;
  const alt = [
    veri.sirketToplam > 0 ? `${sayiMetni(veri.sirketToplam)} şirket` : null,
    veri.sehirToplam > 0 ? `${sayiMetni(veri.sehirToplam)} şehir` : null,
  ].filter(Boolean).join(' · ');
  return (
    <View style={s.bant}>
      <View style={s.bantMetinler}>
        <Text style={s.bantSayi} accessibilityRole="header">
          {sayiMetni(veri.toplam)} <Text style={s.bantBirim}>ilan yayında</Text>
        </Text>
        {alt ? <Text style={s.bantAlt}>{alt}</Text> : null}
      </View>
      <Pressable accessibilityRole="button" onPress={() => ilanlaraGit()} style={({ pressed }) => [s.bantDugme, pressed && s.basili]}>
        <Text style={s.bantDugmeMetni}>İlanlara göz at</Text>
        <Ionicons name="chevron-forward" size={16} color={renk.vurguKoyu} />
      </Pressable>
    </View>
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
  v2 görünümü: solda yüzde dairesi (paket yok; kenarlıklı daire ve
  metin), başlık "Profilini Tamamla", altında sıradaki adım. Daire dolu
  çizgi: kısmi yay çizmek SVG ister; yüzde metinde.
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
      <View style={s.halka}>
        <Text style={s.halkaMetni} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          %{oran}
        </Text>
      </View>
      <View style={s.ilerlemeMetinler}>
        <Text style={yazi.kartBasligi} numberOfLines={1}>
          Profilini Tamamla
        </Text>
        <Text style={yazi.ikincil} numberOfLines={2}>
          Sırada: {sirada}
        </Text>
      </View>
      <Ionicons name={web ? 'open-outline' : 'chevron-forward'} size={20} color={renk.soluk} />
    </Pressable>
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
    govde = (
      <View style={s.gundemIskelet} accessible accessibilityLabel="Duyurular yükleniyor">
        {[0, 1].map((i) => (
          <View key={i} style={s.duyuruIskelet} importantForAccessibility="no-hide-descendants" />
        ))}
      </View>
    );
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
        <View style={s.duyurular}>
          {g.duyurular.slice(0, ANA_SAYFA_DUYURU_ADEDI).map((d) => (
            <DuyuruKarti key={d.adres} duyuru={d} kaynak={g.universite} />
          ))}
        </View>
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
  ÖNE ÇIKAN İLANLAR: katalogun ilk sayfasındaki ilk 5 ilan (anaSayfaVerisi,
  sunucunun sırası), yatay kaydırılan küçük kartlar. Bu bir içerik
  şeridi, süzgeç satırı değil. Kartta logo, şirket, başlık (2 satır) ve
  varsa tür rozeti; dokununca ilan ayrıntısı. Kaydet simgesi yok: kayıt
  durumunu her kart için okumak ayrı istek ister, şeritte yarım çalışan
  bir düğme olurdu.
*/
function IlanSeridi({ durum, onTekrar }: { durum: Durum; onTekrar: () => void }) {
  const ilanlar = durum.durum === 'veri' ? durum.veri.yeniler : [];
  return (
    <View style={s.bolum}>
      <BolumUst baslik="Öne Çıkan İlanlar" tumu={ilanlar.length > 0 ? () => ilanlaraGit() : undefined} />
      {durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={onTekrar} />
      ) : durum.durum === 'yukleniyor' ? (
        <IlanKartiIskeleti />
      ) : ilanlar.length === 0 ? (
        <Text style={yazi.ikincil}>Şu an yayında ilan yok.</Text>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.serit} contentContainerStyle={s.seritIcerik}>
          {ilanlar.map((ilan) => (
            <KucukIlanKarti key={ilan.id} ilan={ilan} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function KucukIlanKarti({ ilan }: { ilan: IlanOzeti }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[ilan.baslik, ilan.sirket, ilan.tip].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: ilan.id } })}
      style={({ pressed }) => [s.kucukKart, pressed && s.basili]}
    >
      <SirketLogosu ad={ilan.sirket} adres={ilan.logo} boyut={40} />
      <Text style={s.kucukSirket} numberOfLines={1}>
        {ilan.sirket}
      </Text>
      <Text style={s.kucukBaslik} numberOfLines={2}>
        {ilan.baslik}
      </Text>
      {ilan.tip ? (
        <View style={s.kucukRozet}>
          <Rozet metin={ilan.tip} tur="vurgu" />
        </View>
      ) : null}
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
  karsilama: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  avatar: { width: 48, height: 48, borderRadius: kose.tam, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  avatarHarf: { fontSize: 17, fontWeight: '800', color: renk.vurguKoyu },
  karsilamaMetin: { flex: 1, minWidth: 0, gap: 2 },
  selam: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: renk.metin },
  arama: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    minHeight: 48,
    paddingHorizontal: bosluk.m,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.m,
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
  hizliVurgulu: { backgroundColor: renk.vurguZemin, borderColor: renk.vurguZemin },
  hizliMetin: { fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.metin },
  bant: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: bosluk.m,
    backgroundColor: renk.vurgu,
    borderRadius: kose.l,
    paddingVertical: bosluk.xl,
    paddingHorizontal: bosluk.l,
  },
  bantIskelet: { height: 104, backgroundColor: renk.iskelet },
  bantMetinler: { flexShrink: 1, gap: 2 },
  bantSayi: { color: renk.vurguMetin, fontSize: 24, lineHeight: 30, fontWeight: '800' },
  bantBirim: { fontSize: 16, fontWeight: '600' },
  bantAlt: { color: '#DBE6FD', fontSize: 14, lineHeight: 19 },
  bantDugme: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    minHeight: 44,
    paddingHorizontal: bosluk.l,
    borderRadius: kose.tam,
    backgroundColor: renk.yuzey,
  },
  bantDugmeMetni: { color: renk.vurguKoyu, fontSize: 15, fontWeight: '700' },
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
  halka: {
    width: 52,
    height: 52,
    borderRadius: kose.tam,
    borderWidth: 4,
    borderColor: renk.vurgu,
    backgroundColor: renk.vurguZemin,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  halkaMetni: { fontSize: 14, fontWeight: '800', color: renk.vurguKoyu },
  ilerlemeMetinler: { flex: 1, minWidth: 0, gap: 2 },
  gundemIskelet: { gap: bosluk.m },
  duyuruIskelet: { height: 76, borderRadius: kose.l, backgroundColor: renk.iskelet },
  duyurular: { gap: bosluk.m },
  satirHata: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  esnek: { flex: 1 },
  tekrar: { minHeight: 44, justifyContent: 'center' },
  serit: { marginHorizontal: -bosluk.l },
  seritIcerik: { paddingHorizontal: bosluk.l, gap: bosluk.m },
  kucukKart: {
    width: 156,
    minHeight: 168,
    padding: bosluk.m,
    gap: bosluk.s,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.l,
  },
  kucukSirket: { fontSize: 13, lineHeight: 17, fontWeight: '700', color: renk.ikincil },
  kucukBaslik: { fontSize: 14, lineHeight: 19, fontWeight: '700', color: renk.metin },
  kucukRozet: { flexDirection: 'row', marginTop: 'auto' },
  basili: { opacity: 0.85 },
  baglanti: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
});

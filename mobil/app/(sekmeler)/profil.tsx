import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ArayisKarti } from '../../src/bilesenler/ArayisKarti';
import { WEB_NOTU } from '../../src/bilesenler/AyarSatiri';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { ARA, GORUNURLUK_AYARI, kareBoyu, PaylasimKaresi, ProfilUstBlogu, SUTUN, useIzgaraGorunurlugu } from '../../src/bilesenler/ProfilParcalari';
import { ProfilTamamlama } from '../../src/bilesenler/ProfilTamamlama';
import { temelBilgilerEksik, type StudentProfile } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { arayisDurumu } from '../../src/veri/arayis';
import { useOturum, type Rol } from '../../src/veri/hesap';
import { SITE_ADRESI } from '../../src/veri/ilan-bicimi';
import type { KatalogHataTuru } from '../../src/veri/katalog';
import { tamProfilOku } from '../../src/veri/profil';
import {
  egitimSatirlari,
  hakkindaMetni,
  katilmaMetni,
  kendiPaylasimlarimiGetir,
  profilBasligiOku,
  profilSayaclariGetir,
  type ProfilBasligi,
} from '../../src/veri/profil-ozeti';
import { ekranHataTuru, type SosyalPaylasim } from '../../src/veri/topluluk';

type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  PROFİL (mobil, v5) — yukarıdan aşağı: üst blok (fotoğraf ya da baş
  harf; yanında ad, @kullanıcı adı, Paylaşım | Bağlantı | Takip; altında
  okul, bölüm · sınıf, şehir, katılma), Profili Düzenle + Özgeçmiş (CV),
  "Ne arıyorsun?", profil tamamlama, sonra profil içi sekmeler:
  Paylaşımlar | Hakkında | Eğitim. Hesap satırları başlıktaki ☰ ile
  açılan Hesap ve Ayarlar ekranında (hesap-ayarlar.tsx); CV işlemleri
  Özgeçmiş ekranında (profil/cv.tsx).

  v3'TEN v4'E (kullanıcı kararları, 14 Aralık 2026):
  · Takip sayacı eklendi (kişinin takip ettiği sayı). Takipçi sayısı
    hâlâ YOK — ne okunuyor ne çiziliyor (profil-ozeti.ts başlığı).
  · Profil fotoğrafı: `sosyal-avatar` özel kovasından oturumla indirme
    (ProfilFotografi; imzalı adres yok). Yükleme/değiştirme ("+") YOK:
    mobilde yükleme yolu yok, olmayan bir işlevin düğmesi çizilmez.
  · "Ne arıyorsun?" rolle değil veriyle: kendi `student_profiles`
    satırın varsa (yönetici hesabında da) görünür.
  Sayaç, foto, bilgi satırı ve ızgara karesi başkasının profiliyle
  (app/kisi/[kullaniciAdi].tsx) aynı bileşenler (ProfilParcalari.tsx).
  Olmayan satır çizilmez; yer tutucu ya da örnek değer yok.

  v4'TEN v5'E (referans görsel, kullanıcı kararı 14 Aralık 2026: "Görseli
  uygula, Ne arıyorsun? kalsın"):
  · Başlık: solda "+" (yalnız paylaşabilene, aşağıdaki useLayoutEffect),
    ortada yazı logosu, sağda ☰ → Hesap ve Ayarlar; zil yok (_layout.tsx).
  · Üst blok: foto solda; ad, @, sayaçlar sağda; bilgi satırları altta tam
    genişlik — başkasının profiliyle ortak ProfilUstBlogu.
  · Rol satırı ("Yönetici hesabı" …) ve "İşveren ve yönetim paneli …"
    kutusu kalktı; panel notu Hesap ve Ayarlar'ın en üstünde.
  · Profili Düzenle + Özgeçmiş (CV) rolle değil veriyle: "Ne arıyorsun?"
    gibi kendi student_profiles satırın varsa.

  Yetki yalnız RLS'te; bu ekran yalnız oturum sahibinin kendi satırlarını
  okuyor (veri/profil-ozeti.ts başlığı).
*/
export default function ProfilSekmesi() {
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
      <ScrollView contentContainerStyle={s.misafirIcerik}>
        <View style={s.misafir}>
          <Text style={yazi.ekranBasligi}>Hesabın</Text>
          <Text style={yazi.govde}>Başvurularını takip etmek ve ilan kaydetmek için giriş yap ya da ücretsiz hesap oluştur.</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.anaDugme}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => router.push('/kayit')} style={s.ikinciDugme}>
          <Text style={s.ikinciDugmeMetni}>Kayıt ol</Text>
        </Pressable>
      </ScrollView>
    );
  }

  /* Hesap değişince (çıkış → başka hesapla giriş) önceki hesabın durumu taşınmasın. */
  return <ProfilGorunumu key={oturum.kullaniciId} kullaniciId={oturum.kullaniciId} rol={oturum.rol} yedekAd={oturum.ad} />;
}

type Sekme = 'paylasimlar' | 'hakkinda' | 'egitim';
const SEKMELER: { ad: Sekme; metin: string; simge: SimgeAdi }[] = [
  { ad: 'paylasimlar', metin: 'Paylaşımlar', simge: 'grid-outline' },
  { ad: 'hakkinda', metin: 'Hakkında', simge: 'information-circle-outline' },
  { ad: 'egitim', metin: 'Eğitim', simge: 'school-outline' },
];

type OgrenciDurumu = { durum: 'yukleniyor' } | { durum: 'hata'; mesaj: string } | { durum: 'veri'; profil: StudentProfile | null };
type PaylasimDurumu = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: SosyalPaylasim[] };
type Sayaclar = Awaited<ReturnType<typeof profilSayaclariGetir>>;

function ProfilGorunumu({ kullaniciId, rol, yedekAd }: { kullaniciId: string; rol: Rol | null; yedekAd: string }) {
  const { width } = useWindowDimensions();
  const kare = kareBoyu(width);
  const isveren = rol === 'company' || rol === 'admin';

  const [ogrenci, setOgrenci] = useState<OgrenciDurumu>({ durum: 'yukleniyor' });
  const [baslik, setBaslik] = useState<ProfilBasligi | null>(null);
  const [sayac, setSayac] = useState<Sayaclar>(null);
  const [paylasimlar, setPaylasimlar] = useState<PaylasimDurumu>({ durum: 'yukleniyor' });
  const [sekme, setSekme] = useState<Sekme>('paylasimlar');
  const [yenileniyor, setYenileniyor] = useState(false);

  /*
    Dört okuma birbirinden bağımsız: biri düşerse yalnız onun parçası
    çizilmez ya da kendi hata cümlesini yazar. Ekrana her dönüşte yeniden
    okunur (düzenleme ve paylaşım oluşturmadan dönüş dahil).
  */
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);
  const yukle = useCallback(
    (cekme = false) => {
      if (cekme) setYenileniyor(true);
      const p1 = tamProfilOku(kullaniciId).then(
        (profil) => canli.current && setOgrenci({ durum: 'veri', profil }),
        (e) => canli.current && setOgrenci((o) => (o.durum === 'veri' ? o : { durum: 'hata', mesaj: e instanceof Error ? e.message : 'Profil yüklenemedi.' })),
      );
      const p2 = profilBasligiOku(kullaniciId).then((b) => canli.current && setBaslik(b));
      const p3 = profilSayaclariGetir(kullaniciId).then((x) => canli.current && setSayac(x));
      const p4 = kendiPaylasimlarimiGetir(kullaniciId).then(
        (liste) => canli.current && setPaylasimlar({ durum: 'veri', liste }),
        (e) => canli.current && setPaylasimlar((d) => (d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
      );
      Promise.allSettled([p1, p2, p3, p4]).then(() => canli.current && setYenileniyor(false));
    },
    [kullaniciId],
  );
  useFocusEffect(useCallback(() => yukle(), [yukle]));

  /*
    BAŞLIKTAKİ "+" (Profil v5): boş ızgaradaki "Fotoğraf paylaş" ile AYNI
    kapı ve aynı okuma (baslik.paylasabilir — web'in paylasabilirMi'si:
    social_profiles yayında ve alanı bağlı). Düğme sekme düzeninde değil
    burada konuyor: düzen ayrı bir okuma yapsaydı iki kopya ayrışabilirdi
    (ızgara "paylaş" derken başlık demez). Okunamadıysa ya da false ise
    çizilmez; misafirde bu bileşen hiç bağlanmıyor. Ekrandan çıkınca
    (çıkış yapma, hesap değişimi) kaldırılır, önceki hesabınki kalmasın.
  */
  const navigation = useNavigation();
  const paylasabilir = baslik?.paylasabilir === true;
  useLayoutEffect(() => {
    navigation.setOptions({ headerLeft: paylasabilir ? PaylasimEkle : undefined });
    return () => navigation.setOptions({ headerLeft: undefined });
  }, [navigation, paylasabilir]);

  const profil = ogrenci.durum === 'veri' ? ogrenci.profil : null;
  /*
    "Ne arıyorsun?" VERİYE bağlı: kendi student_profiles satırın geldiyse
    (yönetici hesabında da) arayış durumu var ve kart çizilir; satır yoksa
    (şirket hesabı) ya da okunamadıysa yok. Yalnız yeni okuma gelince
    değişir: ArayisKarti sunucunun son hâline o an döner.
  */
  const arayis = useMemo(() => (profil ? arayisDurumu(profil) : null), [profil]);

  const liste = sekme === 'paylasimlar' && paylasimlar.durum === 'veri' ? paylasimlar.liste : BOS;
  const { istenebilir, gorunurlukDegisti } = useIzgaraGorunurlugu(liste);

  const renderItem = useCallback(
    ({ item }: { item: SosyalPaylasim }) => <PaylasimKaresi paylasim={item} boyut={kare} etkin={istenebilir.has(item.id)} />,
    [kare, istenebilir],
  );

  /* ---------------------------------------------------------- kimlik bloğu */
  const ad = profil?.fullName?.trim() || yedekAd || 'Hesabın';
  const okul = profil?.university?.trim() || '';
  const bolumSinif = [profil?.department?.trim(), profil?.gradeLevel].filter(Boolean).join(' · ');
  const sehir = profil?.city?.trim() || '';
  const katilma = katilmaMetni(baslik?.katilmaAni);
  const eksik = !isveren && profil ? temelBilgilerEksik({ university: profil.university, department: profil.department, city: profil.city }) : false;

  const ust = (
    <View>
      <View style={s.ust}>
        <ProfilUstBlogu
          ad={ad}
          kullaniciAdi={baslik?.kullaniciAdi ?? null}
          resmiMi={baslik?.resmiMi === true}
          avatarYolu={baslik?.avatarYolu ?? null}
          sayac={sayac}
          okul={okul}
          bolumSinif={bolumSinif}
          sehir={sehir}
          katilma={katilma}
        />

        {ogrenci.durum === 'hata' ? <Text style={s.hata}>{ogrenci.mesaj}</Text> : null}

        {eksik ? (
          <View style={s.uyari}>
            <Text style={yazi.govde}>Başvuru yapabilmek için okulunu, bölümünü ve şehrini ekle.</Text>
          </View>
        ) : null}

        {/*
          v5: rol değil VERİ — "Ne arıyorsun?" ile aynı kural. Kendi
          student_profiles satırın geldiyse (yönetici hesabında da) iki
          düğme var; satırı olmayan şirket hesabında düzenlenecek öğrenci
          profili ve CV'si yok (ogrenci_profilini_kaydet, cvs kovası).
          Satır okunurken ya da okunamadıysa çizilmez.
        */}
        {profil ? (
          <View style={s.dugmeler}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={eksik ? 'Profili Düzenle: temel bilgileri ekle' : 'Profili Düzenle'}
              onPress={() => router.push('/profil/temel-bilgiler')}
              style={({ pressed }) => [s.dugme, s.duzenle, pressed && s.basili]}
            >
              <Ionicons name="pencil-outline" size={18} color={renk.vurguMetin} />
              <Text style={s.duzenleMetni} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Profili Düzenle
              </Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/profil/cv')} style={({ pressed }) => [s.dugme, s.cv, pressed && s.basili]}>
              <Ionicons name="document-text-outline" size={18} color={renk.metin} />
              <Text style={s.cvMetni} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Özgeçmiş (CV)
              </Text>
            </Pressable>
          </View>
        ) : null}

        {/* Rol değil veri: student_profiles satırı varsa (yukarıdaki arayis notu). */}
        {arayis ? <ArayisKarti kullaniciId={kullaniciId} ilk={arayis} /> : null}
        {rol === 'student' ? <ProfilTamamlama kullaniciId={kullaniciId} /> : null}
      </View>

      <View style={s.sekmeler} accessibilityRole="tablist">
        {SEKMELER.map((x) => {
          const secili = sekme === x.ad;
          return (
            <Pressable
              key={x.ad}
              accessibilityRole="tab"
              accessibilityState={{ selected: secili }}
              onPress={() => setSekme(x.ad)}
              style={[s.sekme, secili && s.sekmeSecili]}
            >
              <Ionicons name={x.simge} size={18} color={secili ? renk.vurgu : renk.ikincil} />
              <Text style={[s.sekmeMetni, secili && s.sekmeMetniSecili]} numberOfLines={1}>
                {x.metin}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );

  /* ---------------------------------------------------------- sekme içeriği */
  const webBaglantisi = (metin: string) => (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${metin}. ${WEB_NOTU}`}
      onPress={() => Linking.openURL(`${SITE_ADRESI}/profil`).catch(() => undefined)}
      style={({ pressed }) => [s.webBaglanti, pressed && s.basili]}
    >
      <Text style={s.webBaglantiMetni}>{metin}</Text>
      <Ionicons name="open-outline" size={18} color={renk.vurgu} />
    </Pressable>
  );

  let bos: ReactElement;
  if (sekme === 'paylasimlar') {
    bos =
      paylasimlar.durum === 'yukleniyor' ? (
        <ActivityIndicator style={s.sekmeIcerik} color={renk.vurgu} accessibilityLabel="Paylaşımlar yükleniyor" />
      ) : paylasimlar.durum === 'hata' ? (
        <View style={s.hataKutusu}>
          <BaglantiHatasi tur={paylasimlar.tur} onTekrar={() => yukle()} sunucuMetni="Paylaşımların şu an yüklenemedi." />
        </View>
      ) : (
        <View style={s.sekmeIcerik}>
          <Text style={[yazi.govde, s.ortaMetin]}>Henüz paylaşımın yok.</Text>
          {/* Web'in paylasabilirMi kapısı: profil yayında ve alanı bağlıysa. */}
          {baslik?.paylasabilir ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/paylasim-olustur')} style={({ pressed }) => [s.paylas, pressed && s.basili]}>
              <Ionicons name="add" size={20} color={renk.vurguMetin} />
              <Text style={s.duzenleMetni}>Fotoğraf paylaş</Text>
            </Pressable>
          ) : null}
        </View>
      );
  } else if (ogrenci.durum === 'yukleniyor') {
    bos = <ActivityIndicator style={s.sekmeIcerik} color={renk.vurgu} accessibilityLabel="Yükleniyor" />;
  } else if (sekme === 'hakkinda') {
    const metin = hakkindaMetni(profil, baslik);
    bos = metin ? (
      <View style={s.sekmeIcerik}>
        <Text style={yazi.govde}>{metin}</Text>
      </View>
    ) : (
      <View style={s.sekmeIcerik}>
        <Text style={[yazi.govde, s.ortaMetin]}>Henüz kendini tanıtan bir yazı eklemedin.</Text>
        {webBaglantisi('Hakkımda yazısı ekle')}
      </View>
    );
  } else {
    const satirlar = egitimSatirlari(profil);
    bos = satirlar.length ? (
      <View style={[s.sekmeIcerik, s.egitimler]}>
        {satirlar.map((e) => (
          <View key={e.anahtar} style={s.egitim}>
            <View style={s.egitimSimge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
              <Ionicons name="school-outline" size={20} color={renk.vurgu} />
            </View>
            <View style={s.esnek}>
              <Text style={yazi.kartBasligi} numberOfLines={2}>
                {e.okul}
              </Text>
              {e.alt ? <Text style={yazi.ikincil}>{e.alt}</Text> : null}
              {e.donem ? <Text style={yazi.ikincil}>{e.donem}</Text> : null}
            </View>
          </View>
        ))}
      </View>
    ) : (
      <View style={s.sekmeIcerik}>
        <Text style={[yazi.govde, s.ortaMetin]}>Eğitim bilgisi eklenmemiş.</Text>
        {isveren ? null : webBaglantisi('Eğitim bilgisi ekle')}
      </View>
    );
  }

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
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
    />
  );
}

/* Başlığın solundaki "+" — yalnız paylasabilir iken bağlanır (yukarıdaki not). */
function PaylasimEkle() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Paylaşım oluştur"
      onPress={() => router.push('/paylasim-olustur')}
      style={({ pressed }) => [s.baslikDugmesi, pressed && s.basili]}
    >
      <Ionicons name="add" size={28} color={renk.metin} />
    </Pressable>
  );
}

const BOS: SosyalPaylasim[] = [];
const anahtar = (p: SosyalPaylasim) => p.id;
const AraCizgi = () => <View style={{ height: ARA }} />;

/* Hata kırmızısı web'in red-700'ü; yeni renk belirteci eklenmedi. */
const KIRMIZI = '#B91C1C';

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  misafirIcerik: { padding: bosluk.l, gap: bosluk.m, backgroundColor: renk.zemin, flexGrow: 1 },
  misafir: { backgroundColor: renk.vurguZemin, borderRadius: kose.l, padding: bosluk.l, gap: bosluk.s },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikinciDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  ikinciDugmeMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },

  /* Kimlik bloğunun ölçüleri ProfilUstBlogu'nda (başkasının profiliyle ortak). */
  ust: { backgroundColor: renk.yuzey, padding: bosluk.l, gap: bosluk.l },
  hata: { color: KIRMIZI, fontSize: 14 },
  /* 44 dp dokunma hedefi; öteki başlık düğmeleriyle (zil, ☰) aynı kutu. */
  baslikDugmesi: { width: 44, height: 44, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },

  uyari: { backgroundColor: renk.uyariZemin, borderRadius: kose.m, padding: bosluk.m },

  /*
    İki düğme eşit genişlik (ikisi de flexGrow 1, aynı taban). 360 dp'de
    her biri (328 − 8) / 2 = 160 dp; "Profili Düzenle" 15 pt kalın + simge
    bu genişliğe sınırda (hesap, cihazda ölçülmedi): metin önce %80'e
    kadar küçülür (adjustsFontSizeToFit), büyük yazı ölçeğinde 140 dp
    tabanın altına inince düğmeler flexWrap ile alt alta düşer.
  */
  dugmeler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  dugme: { flexGrow: 1, flexBasis: 140, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: bosluk.s, borderRadius: kose.m, paddingHorizontal: bosluk.s },
  duzenle: { backgroundColor: renk.vurgu },
  duzenleMetni: { flexShrink: 1, color: renk.vurguMetin, fontSize: 15, fontWeight: '700' },
  cv: { backgroundColor: renk.vurguZemin },
  cvMetni: { flexShrink: 1, color: renk.metin, fontSize: 15, fontWeight: '700' },

  sekmeler: { flexDirection: 'row', backgroundColor: renk.yuzey, borderBottomWidth: 1, borderBottomColor: renk.kenar, marginBottom: ARA },
  sekme: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderBottomWidth: 2, borderBottomColor: 'transparent', paddingHorizontal: bosluk.xs },
  sekmeSecili: { borderBottomColor: renk.vurgu },
  sekmeMetni: { flexShrink: 1, fontSize: 14, fontWeight: '600', color: renk.ikincil },
  sekmeMetniSecili: { color: renk.vurgu, fontWeight: '700' },

  sekmeIcerik: { padding: bosluk.l, gap: bosluk.m, alignItems: 'stretch' },
  hataKutusu: { minHeight: 220 },
  ortaMetin: { textAlign: 'center', color: renk.ikincil },
  paylas: { alignSelf: 'center', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: bosluk.s, borderRadius: kose.tam, backgroundColor: renk.vurgu, paddingHorizontal: bosluk.l },
  webBaglanti: { alignSelf: 'center', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: bosluk.xs, paddingHorizontal: bosluk.m },
  webBaglantiMetni: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  egitimler: { gap: bosluk.s },
  egitim: { flexDirection: 'row', gap: bosluk.m, backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.m },
  egitimSimge: { width: 40, height: 40, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  esnek: { flex: 1, minWidth: 0, gap: 2 },

  sutunlar: { gap: ARA },
  basili: { opacity: 0.8 },
});

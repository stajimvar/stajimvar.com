import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ArayisKarti } from '../../src/bilesenler/ArayisKarti';
import { WEB_NOTU } from '../../src/bilesenler/AyarSatiri';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { ProfilListesi } from '../../src/bilesenler/ProfilListesi';
import { ProfilUstBlogu } from '../../src/bilesenler/ProfilParcalari';
import { ProfilSekmeleri } from '../../src/bilesenler/ProfilSekmeleri';
import { ProfilTamamlama } from '../../src/bilesenler/ProfilTamamlama';
import { Simge, type SimgeAdi } from '../../src/bilesenler/Simge';
import { YaziPaylasimKutusu } from '../../src/bilesenler/YaziPaylasimKutusu';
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
  kurucuRozetleri,
  profilBasligiOku,
  profilSayaclariGetir,
  type ProfilBasligi,
} from '../../src/veri/profil-ozeti';
import { akisiEskit, ekranHataTuru, type AkisPaylasimi, type SosyalPaylasim } from '../../src/veri/topluluk';

/*
  PROFİL (mobil) — webin telefon profili (25 Aralık 2026). Yukarıdan aşağı:
  üst blok (foto, ad, @, biyografi, bilgi satırı, sayaçlar, Kurucu Üye),
  arayış anahtarları, Profili düzenle + Özgeçmiş, profil tamamlama, sonra
  Paylaşımlar | Medya | Hakkında. Paylaşımlar akıştaki kartların aynısı,
  üstünde hızlı paylaşım; Medya fotoğraf ızgarası; eğitim Hakkında'nın
  içinde. Hesap satırları başlıktaki ☰ ile açılan Hesap ve Ayarlar'da.

  Duran kararlar (14 Aralık 2026):
  · Takipçi sayısı YOK — ne okunuyor ne çiziliyor (profil-ozeti.ts başlığı).
  · Profil fotoğrafı özel kovadan oturumla iniyor; yükleme düğmesi yok,
    çünkü mobilde yükleme yolu yok.
  · Arayış, düzenleme ve özgeçmiş ROLE değil kendi `student_profiles`
    satırına bağlı (yönetici hesabında da); satırı olmayan şirkette yok.
  · Başlık: solda "+" (yalnız paylaşabilene), ortada logo, sağda ☰.
  Olmayan satır çizilmez; yer tutucu ya da örnek değer yok. Yetki yalnız
  RLS'te; ekran yalnız oturum sahibinin kendi satırlarını okuyor.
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

type Sekme = 'paylasimlar' | 'medya' | 'hakkinda';
const SEKMELER: { ad: Sekme; metin: string; simge: SimgeAdi }[] = [
  { ad: 'paylasimlar', metin: 'Paylaşımlar', simge: 'edit' },
  { ad: 'medya', metin: 'Medya', simge: 'image' },
  { ad: 'hakkinda', metin: 'Hakkında', simge: 'info' },
];

type OgrenciDurumu = { durum: 'yukleniyor' } | { durum: 'hata'; mesaj: string } | { durum: 'veri'; profil: StudentProfile | null };
type PaylasimDurumu = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: SosyalPaylasim[] };
type Sayaclar = Awaited<ReturnType<typeof profilSayaclariGetir>>;

function ProfilGorunumu({ kullaniciId, rol, yedekAd }: { kullaniciId: string; rol: Rol | null; yedekAd: string }) {
  const isveren = rol === 'company' || rol === 'admin';

  const [ogrenci, setOgrenci] = useState<OgrenciDurumu>({ durum: 'yukleniyor' });
  const [baslik, setBaslik] = useState<ProfilBasligi | null>(null);
  const [sayac, setSayac] = useState<Sayaclar>(null);
  const [paylasimlar, setPaylasimlar] = useState<PaylasimDurumu>({ durum: 'yukleniyor' });
  const [sekme, setSekme] = useState<Sekme>('paylasimlar');
  const [yenileniyor, setYenileniyor] = useState(false);
  /* Rozet nadiren değişiyor: ekran ömründe bir kez, her odakta değil. */
  const [kurucuAdlari, setKurucuAdlari] = useState<string[]>([]);
  useEffect(() => {
    let acik = true;
    kurucuRozetleri(kullaniciId).then((x) => acik && setKurucuAdlari(x));
    return () => {
      acik = false;
    };
  }, [kullaniciId]);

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

  const liste = paylasimlar.durum === 'veri' ? paylasimlar.liste : BOS;

  /* ---------------------------------------------------------- kimlik bloğu */
  const ad = profil?.fullName?.trim() || yedekAd || 'Hesabın';
  const okul = profil?.university?.trim() || '';
  const bolumSinif = [profil?.department?.trim(), profil?.gradeLevel].filter(Boolean).join(' · ');
  const sehir = profil?.city?.trim() || '';
  const katilma = katilmaMetni(baslik?.katilmaAni);
  const eksik = !isveren && profil ? temelBilgilerEksik({ university: profil.university, department: profil.department, city: profil.city }) : false;

  const yazar = useMemo<AkisPaylasimi['yazar']>(
    () => ({
      kullaniciAdi: baslik?.kullaniciAdi ?? null,
      gorunenAd: ad,
      sektorAdi: null,
      bolumAdi: profil?.department?.trim() || null,
      avatarYolu: baslik?.avatarYolu ?? null,
      resmiMi: baslik?.resmiMi === true,
      sirketId: null,
      logoAdresi: null,
    }),
    [ad, baslik, profil],
  );

  const ust = (
    <View>
      <View style={s.ust}>
        <ProfilUstBlogu
          ad={ad}
          kullaniciAdi={baslik?.kullaniciAdi ?? null}
          resmiMi={baslik?.resmiMi === true}
          avatarYolu={baslik?.avatarYolu ?? null}
          sayac={sayac}
          biyografi={baslik?.biyografi ?? null}
          kurucuAdlari={kurucuAdlari}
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

        {/* Rol değil VERİ: student_profiles satırı varsa. Satır okunurken ya da okunamadıysa çizilmez. */}
        {arayis ? <ArayisKarti kullaniciId={kullaniciId} ilk={arayis} /> : null}
        {profil ? (
          <View style={s.dugmeler}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={eksik ? 'Profili düzenle: temel bilgileri ekle' : 'Profili düzenle'}
              onPress={() => router.push('/profil/duzenle')}
              style={({ pressed }) => [s.dugme, pressed && s.basili]}
            >
              <Text style={s.dugmeMetni} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Profili düzenle
              </Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/profil/cv')} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
              <Simge ad="file-text" boyut={16} renk={renk.metinKoyu} />
              <Text style={s.dugmeMetni} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
                Özgeçmiş
              </Text>
            </Pressable>
          </View>
        ) : null}
        {rol === 'student' ? <ProfilTamamlama kullaniciId={kullaniciId} /> : null}
      </View>

      <ProfilSekmeleri sekmeler={SEKMELER} secili={sekme} onSec={setSekme} />
      {/* Hakkında'da gizleniyor ama sökülmüyor: yazılan metin sekme değişince kaybolmasın. */}
      <View style={sekme === 'hakkinda' ? s.gizli : null}>
        <YaziPaylasimKutusu
          ad={ad}
          avatarYolu={baslik?.avatarYolu ?? null}
          izin={baslik?.paylasabilir}
          sirketMi={Boolean(baslik?.sirketId)}
          onTamamlandi={() => {
            akisiEskit();
            setSekme('paylasimlar');
            yukle();
          }}
          yerTutucu="Ne paylaşmak istersin?"
        />
      </View>
      <View style={s.ara} />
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
      <Simge ad="external-link" boyut={16} renk={renk.vurguKoyu} />
    </Pressable>
  );

  let bos: ReactElement;
  if (sekme !== 'hakkinda') {
    bos =
      paylasimlar.durum === 'yukleniyor' ? (
        <ActivityIndicator style={s.sekmeIcerik} color={renk.vurgu} accessibilityLabel="Paylaşımlar yükleniyor" />
      ) : paylasimlar.durum === 'hata' ? (
        <View style={s.hataKutusu}>
          <BaglantiHatasi tur={paylasimlar.tur} onTekrar={() => yukle()} sunucuMetni="Paylaşımların şu an yüklenemedi." />
        </View>
      ) : (
        <View style={s.sekmeIcerik}>
          <Text style={[yazi.ikincil, s.ortaMetin]}>
            {sekme === 'medya' ? 'Henüz fotoğraflı paylaşımın yok.' : 'Henüz paylaşımın yok. Yukarıdaki kutudan ilk paylaşımını yap.'}
          </Text>
          {/* Web'in paylasabilirMi kapısı: profil yayında ve alanı bağlıysa. */}
          {sekme === 'medya' && baslik?.paylasabilir ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/paylasim-olustur')} style={({ pressed }) => [s.paylas, pressed && s.basili]}>
              <Ionicons name="add" size={20} color={renk.vurguMetin} />
              <Text style={s.anaDugmeMetni}>Fotoğraf paylaş</Text>
            </Pressable>
          ) : null}
        </View>
      );
  } else if (ogrenci.durum === 'yukleniyor') {
    bos = <ActivityIndicator style={s.sekmeIcerik} color={renk.vurgu} accessibilityLabel="Yükleniyor" />;
  } else {
    const metin = hakkindaMetni(profil, baslik);
    const satirlar = egitimSatirlari(profil);
    bos = (
      <View style={s.sekmeIcerik}>
        <View style={s.kart}>
          <Text style={yazi.kartBasligi} accessibilityRole="header">
            Hakkında
          </Text>
          {metin ? <Text style={yazi.govde}>{metin}</Text> : <Text style={yazi.ikincil}>Henüz kendini tanıtan bir yazı eklemedin.</Text>}
          {metin ? null : webBaglantisi('Hakkımda yazısı ekle')}
        </View>
        <View style={s.kart}>
          <Text style={yazi.kartBasligi} accessibilityRole="header">
            Eğitim
          </Text>
          {satirlar.length ? (
            satirlar.map((e) => (
              <View key={e.anahtar} style={s.egitim}>
                <View style={s.egitimSimge} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                  <Simge ad="kep" boyut={20} renk={renk.vurgu} />
                </View>
                <View style={s.esnek}>
                  <Text style={s.egitimOkul} numberOfLines={2}>
                    {e.okul}
                  </Text>
                  {e.alt ? <Text style={yazi.ikincil}>{e.alt}</Text> : null}
                  {e.donem ? <Text style={yazi.ikincil}>{e.donem}</Text> : null}
                </View>
              </View>
            ))
          ) : (
            <>
              <Text style={yazi.ikincil}>Eğitim bilgisi eklenmemiş.</Text>
              {isveren ? null : webBaglantisi('Eğitim bilgisi ekle')}
            </>
          )}
        </View>
      </View>
    );
  }

  return (
    <ProfilListesi
      kullaniciId={kullaniciId}
      yazarId={kullaniciId}
      yazar={yazar}
      paylasimlar={liste}
      gorunum={sekme === 'paylasimlar' ? 'liste' : sekme === 'medya' ? 'medya' : 'metin'}
      ust={ust}
      bos={bos}
      yenileniyor={yenileniyor}
      onYenile={() => yukle(true)}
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

/* Hata kırmızısı web'in red-700'ü; yeni renk belirteci eklenmedi. */
const KIRMIZI = '#B91C1C';

const s = StyleSheet.create({
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  misafirIcerik: { padding: bosluk.l, gap: bosluk.m, backgroundColor: renk.zemin, flexGrow: 1 },
  misafir: { backgroundColor: renk.vurguZemin, borderRadius: kose.l, padding: bosluk.l, gap: bosluk.s },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikinciDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, alignItems: 'center', justifyContent: 'center' },
  ikinciDugmeMetni: { color: renk.metin, fontSize: 16, fontWeight: '700' },

  /* Kimlik bloğunun ölçüleri ProfilUstBlogu'nda (başkasının profiliyle ortak). */
  ust: { backgroundColor: renk.yuzey, paddingHorizontal: bosluk.l, paddingTop: bosluk.m, paddingBottom: bosluk.s, gap: bosluk.m },
  hata: { color: KIRMIZI, fontSize: 14 },
  /* 44 dp dokunma hedefi; öteki başlık düğmeleriyle (zil, ☰) aynı kutu. */
  baslikDugmesi: { width: 44, height: 44, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },

  uyari: { backgroundColor: renk.uyariZemin, borderRadius: kose.m, padding: bosluk.m },

  /* İki düğme eşit genişlik; büyük yazı ölçeğinde 140 dp tabanın altına inince alt alta düşer. */
  dugmeler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  dugme: {
    flexGrow: 1, flexBasis: 140, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: bosluk.s,
    borderRadius: kose.tam, borderWidth: 1, borderColor: renk.nokta, backgroundColor: renk.yuzey, paddingHorizontal: bosluk.m,
  },
  dugmeMetni: { flexShrink: 1, color: renk.metin, fontSize: 14, lineHeight: 20, fontWeight: '700' },
  gizli: { display: 'none' },
  ara: { height: 10 },

  sekmeIcerik: { padding: 10, gap: 10, alignItems: 'stretch' },
  kart: { gap: bosluk.s, backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, padding: 14 },
  hataKutusu: { minHeight: 220 },
  ortaMetin: { textAlign: 'center', color: renk.ikincil },
  paylas: { alignSelf: 'center', minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: bosluk.s, borderRadius: kose.tam, backgroundColor: renk.vurgu, paddingHorizontal: bosluk.l },
  webBaglanti: { alignSelf: 'flex-start', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6 },
  webBaglantiMetni: { color: renk.vurguKoyu, fontSize: 14, fontWeight: '700' },
  egitim: { flexDirection: 'row', gap: bosluk.m, paddingVertical: bosluk.xs },
  egitimOkul: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: renk.metin },
  egitimSimge: { width: 40, height: 40, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  esnek: { flex: 1, minWidth: 0, gap: 2 },

  basili: { opacity: 0.8 },
});

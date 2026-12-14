import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import { memo, useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type ReactElement } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { ArayisKarti } from '../../src/bilesenler/ArayisKarti';
import { WEB_NOTU } from '../../src/bilesenler/AyarSatiri';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { ProfilTamamlama } from '../../src/bilesenler/ProfilTamamlama';
import { basHarfler, temelBilgilerEksik, type StudentProfile } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { istenecekKimlikler } from '../../src/veri/akis-yukleme';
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
import { ekranHataTuru, gorselIndir, gorselOnbellektenAl, type SosyalPaylasim } from '../../src/veri/topluluk';

type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/*
  PROFİL (mobil, v3 tasarımı) — yukarıdan aşağı: kimlik bloğu (baş harf,
  ad, @kullanıcı adı, okul, bölüm · sınıf, şehir, katılma), Paylaşım ve
  Bağlantı sayaçları, Profili Düzenle + Özgeçmiş (CV), "Ne arıyorsun?",
  profil tamamlama, sonra profil içi sekmeler: Paylaşımlar | Hakkında |
  Eğitim. Hesap satırları (Başvurularım … Çıkış Yap, Hesabımı Sil)
  başlıktaki ☰ ile açılan Hesap ve Ayarlar ekranına (hesap-ayarlar.tsx)
  taşındı; CV işlemleri Özgeçmiş ekranına (profil/cv.tsx).

  GÖRSELDEN BİLEREK ALINMAYANLAR:
  · Takipçi / Takip sayaçları: ürün kararı — takipçi modeli yok, tek
    ilişki karşılıklı Bağlantı. Sayaçlar yalnız Paylaşım ve Bağlantı.
  · Profil fotoğrafı ve "+" rozeti: fotoğraf `sosyal-avatar` özel
    kovasında; mobilde oturumla indirme ve yükleme yolu yok
    (KarsiGorseli.tsx'teki gerekçe). Baş harf çiziliyor, "+" yok.
  · "Ne arıyorsun?" iki kutu yan yana değil alt alta (ArayisKarti notu).
  Olmayan satır çizilmez; yer tutucu ya da örnek değer yok.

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

/* Izgara: 3 sütun, kareler arası 2 dp; bir satır ötesi önden istenir. */
const SUTUN = 3;
const ARA = 2;
const ONDEN_ISTENEN = SUTUN;
const GORUNURLUK_AYARI = { itemVisiblePercentThreshold: 10, minimumViewTime: 100 };
const ROL_METNI: Record<Rol, string> = { student: 'Öğrenci', company: 'İşveren hesabı', admin: 'Yönetici hesabı' };

function ProfilGorunumu({ kullaniciId, rol, yedekAd }: { kullaniciId: string; rol: Rol | null; yedekAd: string }) {
  const { width } = useWindowDimensions();
  /* Kare boyu ekran genişliğinden: 360 dp'de (360 − 2×2) / 3 = 118 dp. */
  const kare = Math.floor((width - ARA * (SUTUN - 1)) / SUTUN);
  const isveren = rol === 'company' || rol === 'admin';

  const [ogrenci, setOgrenci] = useState<OgrenciDurumu>({ durum: 'yukleniyor' });
  const [baslik, setBaslik] = useState<ProfilBasligi | null>(null);
  const [sayac, setSayac] = useState<Sayaclar>(null);
  const [paylasimlar, setPaylasimlar] = useState<PaylasimDurumu>({ durum: 'yukleniyor' });
  const [sekme, setSekme] = useState<Sekme>('paylasimlar');
  const [istenebilir, setIstenebilir] = useState<Set<string>>(() => new Set());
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

  const profil = ogrenci.durum === 'veri' ? ogrenci.profil : null;
  /* Yalnız yeni okuma gelince değişir: ArayisKarti sunucunun son hâline o an döner. */
  const arayis = useMemo(() => (profil ? arayisDurumu(profil) : null), [profil]);

  const liste = sekme === 'paylasimlar' && paylasimlar.durum === 'veri' ? paylasimlar.liste : BOS;
  const listeRef = useRef(liste);
  listeRef.current = liste;
  /* FlatList bu işlevin değişmesini desteklemiyor: ref'le sabit (topluluk akışıyla aynı kalıp). */
  const gorunurlukDegisti = useRef(({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
    const idler = istenecekKimlikler(
      viewableItems.map((v) => v.index),
      listeRef.current.map((p) => p.id),
      ONDEN_ISTENEN,
    );
    if (!idler.length) return;
    setIstenebilir((k) => (idler.every((id) => k.has(id)) ? k : new Set([...k, ...idler])));
  }).current;

  const renderItem = useCallback(
    ({ item }: { item: SosyalPaylasim }) => <Kare paylasim={item} boyut={kare} etkin={istenebilir.has(item.id)} />,
    [kare, istenebilir],
  );

  /* ---------------------------------------------------------- kimlik bloğu */
  const ad = profil?.fullName?.trim() || yedekAd || 'Hesabın';
  const okul = profil?.university?.trim() || '';
  const bolumSinif = [profil?.department?.trim(), profil?.gradeLevel].filter(Boolean).join(' · ');
  const sehir = profil?.city?.trim() || '';
  const katilma = katilmaMetni(baslik?.katilmaAni);
  const eksik = !isveren && profil ? temelBilgilerEksik({ university: profil.university, department: profil.department, city: profil.city }) : false;
  const sayaclar = [
    sayac?.paylasim != null ? { ad: 'Paylaşım', deger: sayac.paylasim } : null,
    sayac?.baglanti != null ? { ad: 'Bağlantı', deger: sayac.baglanti } : null,
  ].filter((x): x is { ad: string; deger: number } => x !== null);

  const ust = (
    <View>
      <View style={s.ust}>
        <View style={s.kimlik}>
          {/* Dekoratif: ad hemen yanında yazılı. Fotoğraf yok (başlıktaki gerekçe). */}
          <View style={s.avatar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Text style={s.avatarHarf}>{basHarfler(ad)}</Text>
          </View>
          <View style={s.kimlikMetin}>
            <View style={s.adSatiri}>
              <Text style={s.ad} numberOfLines={2} accessibilityRole="header">
                {ad}
              </Text>
              {/* Tik yalnız sunucudaki resmi_mi true iken (web'deki kural). */}
              {baslik?.resmiMi ? <Ionicons name="checkmark-circle" size={18} color={renk.vurgu} accessibilityLabel="Doğrulanmış hesap" /> : null}
            </View>
            {isveren && rol ? <Text style={s.rol}>{ROL_METNI[rol]}</Text> : null}
            {baslik?.kullaniciAdi ? (
              <Text style={yazi.ikincil} numberOfLines={1}>
                @{baslik.kullaniciAdi}
              </Text>
            ) : null}
            {okul ? <BilgiSatiri simge="school-outline" metin={okul} vurgu /> : null}
            {bolumSinif ? <BilgiSatiri simge="book-outline" metin={bolumSinif} /> : null}
            {sehir ? <BilgiSatiri simge="location-outline" metin={sehir} /> : null}
            {katilma ? <BilgiSatiri simge="calendar-outline" metin={katilma} /> : null}
          </View>
        </View>

        {ogrenci.durum === 'hata' ? <Text style={s.hata}>{ogrenci.mesaj}</Text> : null}

        {sayaclar.length ? (
          <View style={s.sayaclar}>
            {sayaclar.map((x, i) => (
              <View key={x.ad} style={[s.sayac, i > 0 && s.sayacAyrac]} accessible accessibilityLabel={`${x.deger} ${x.ad}`}>
                <Text style={s.sayacDeger}>{x.deger}</Text>
                <Text style={yazi.ikincil}>{x.ad}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Şirket/yönetici: panel mobilde yok; bilgi kimliğin hemen altında. */}
        {isveren ? (
          <View style={s.bilgiKutusu}>
            <Text style={yazi.govde}>İşveren ve yönetim paneli şu an yalnız stajimvar.com'da.</Text>
          </View>
        ) : null}
        {eksik ? (
          <View style={s.uyari}>
            <Text style={yazi.govde}>Başvuru yapabilmek için okulunu, bölümünü ve şehrini ekle.</Text>
          </View>
        ) : null}

        {/*
          Öğrenci (ya da rolü okunamayan) hesapta: önceki Profil kartındaki
          gibi düzenleme ve CV burada. İşveren/yönetici hesabının öğrenci
          profili ve CV'si yok (ogrenci_profilini_kaydet, cvs kovası).
        */}
        {isveren ? null : (
          <View style={s.dugmeler}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={eksik ? 'Profili Düzenle: temel bilgileri ekle' : 'Profili Düzenle'}
              onPress={() => router.push('/profil/temel-bilgiler')}
              style={({ pressed }) => [s.dugme, s.duzenle, pressed && s.basili]}
            >
              <Ionicons name="create-outline" size={18} color={renk.vurguMetin} />
              <Text style={s.duzenleMetni} numberOfLines={1}>
                Profili Düzenle
              </Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/profil/cv')} style={({ pressed }) => [s.dugme, s.cv, pressed && s.basili]}>
              <Ionicons name="document-text-outline" size={18} color={renk.metin} />
              <Text style={s.cvMetni} numberOfLines={1}>
                Özgeçmiş (CV)
              </Text>
            </Pressable>
          </View>
        )}

        {/* Web'de de yalnız öğrenci profilinde; rol okunamadıysa (null) rıza anahtarı çizilmez. */}
        {rol === 'student' && arayis ? <ArayisKarti kullaniciId={kullaniciId} ilk={arayis} /> : null}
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

const BOS: SosyalPaylasim[] = [];
const anahtar = (p: SosyalPaylasim) => p.id;
const AraCizgi = () => <View style={{ height: ARA }} />;

function BilgiSatiri({ simge, metin, vurgu }: { simge: SimgeAdi; metin: string; vurgu?: boolean }) {
  return (
    <View style={s.bilgiSatiri}>
      <Ionicons name={simge} size={16} color={vurgu ? renk.vurgu : renk.ikincil} />
      <Text style={[s.bilgiMetni, vurgu && s.bilgiVurgu]} numberOfLines={2}>
        {metin}
      </Text>
    </View>
  );
}

/*
  IZGARA KARESİ. Görsel topluluk akışıyla aynı yoldan: gorselIndir (oturumla
  özel kovadan, imzalı adres yok) + paylaşılan önbellek. `etkin` false iken
  indirme BAŞLAMAZ (ekran dışındaki kare); önbellekte varsa yine görünür.
  Görselsiz paylaşımda açıklamanın ilk satırları. Çok görselde köşede
  çoklu simgesi; sayı erişilebilirlik etiketinde.
*/
const Kare = memo(function Kare({ paylasim, boyut, etkin }: { paylasim: SosyalPaylasim; boyut: number; etkin: boolean }) {
  const kapak = paylasim.kapakYolu;
  const [adres, setAdres] = useState<string | null | undefined>(() => (kapak ? gorselOnbellektenAl(kapak) : undefined));
  useEffect(() => {
    if (!kapak) return;
    const hazir = gorselOnbellektenAl(kapak);
    if (hazir !== undefined) {
      setAdres(hazir);
      return;
    }
    if (!etkin) return;
    let canli = true;
    gorselIndir(kapak).then((a) => canli && setAdres(a));
    return () => {
      canli = false;
    };
  }, [kapak, etkin]);
  const etiket = [paylasim.aciklama?.trim() || 'Paylaşım', paylasim.gorselSayisi > 1 ? `${paylasim.gorselSayisi} fotoğraf` : null].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={etiket}
      onPress={() => router.push({ pathname: '/paylasim/[id]', params: { id: paylasim.id } })}
      style={({ pressed }) => [{ width: boyut, height: boyut }, s.kare, pressed && s.basili]}
    >
      {kapak ? (
        adres ? (
          <Image source={{ uri: adres }} resizeMode="cover" style={s.kareGorsel} accessibilityIgnoresInvertColors />
        ) : adres === null ? (
          <Ionicons name="image-outline" size={24} color={renk.soluk} />
        ) : null
      ) : (
        <Text style={s.kareMetin} numberOfLines={5}>
          {paylasim.aciklama ?? ''}
        </Text>
      )}
      {paylasim.gorselSayisi > 1 ? (
        <View style={s.coklu} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          <Ionicons name="copy-outline" size={16} color={renk.yuzey} />
        </View>
      ) : null}
    </Pressable>
  );
});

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

  /*
    360 dp hesabı (cihazda ölçülmedi): kenar 2×16 → 328; avatar 80 + ara
    12 → metin sütununa 236 dp. Ad ve okul iki satıra kırılır, simgeyi
    itmez (flex:1, minWidth:0).
  */
  ust: { backgroundColor: renk.yuzey, padding: bosluk.l, gap: bosluk.l },
  kimlik: { flexDirection: 'row', alignItems: 'flex-start', gap: bosluk.m },
  avatar: { width: 80, height: 80, borderRadius: 40, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  avatarHarf: { fontSize: 26, fontWeight: '800', color: renk.vurgu },
  kimlikMetin: { flex: 1, minWidth: 0, gap: 3 },
  adSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  ad: { flexShrink: 1, fontSize: 20, lineHeight: 26, fontWeight: '800', color: renk.metin },
  rol: { fontSize: 14, lineHeight: 19, fontWeight: '600', color: renk.vurguKoyu },
  bilgiSatiri: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  bilgiMetni: { flex: 1, minWidth: 0, fontSize: 14, lineHeight: 19, color: renk.ikincil },
  bilgiVurgu: { color: renk.vurgu, fontWeight: '600' },
  hata: { color: KIRMIZI, fontSize: 14 },

  /* Sayaçlar eşit esnek: biri okunamazsa öteki tüm genişliği alır, boşluk kalmaz. */
  sayaclar: { flexDirection: 'row' },
  sayac: { flex: 1, alignItems: 'center', paddingVertical: bosluk.xs },
  sayacAyrac: { borderLeftWidth: 1, borderLeftColor: renk.kenar },
  sayacDeger: { fontSize: 20, lineHeight: 26, fontWeight: '800', color: renk.metin },

  bilgiKutusu: { backgroundColor: renk.vurguZemin, borderRadius: kose.m, padding: bosluk.m },
  uyari: { backgroundColor: renk.uyariZemin, borderRadius: kose.m, padding: bosluk.m },

  /* İki düğme eşit genişlik; büyük yazı tipinde 140 dp altına inince alt alta. */
  dugmeler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  dugme: { flexGrow: 1, flexBasis: 140, minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: bosluk.s, borderRadius: kose.tam, paddingHorizontal: bosluk.m },
  duzenle: { backgroundColor: renk.vurgu },
  duzenleMetni: { color: renk.vurguMetin, fontSize: 15, fontWeight: '700' },
  cv: { backgroundColor: renk.iskelet },
  cvMetni: { color: renk.metin, fontSize: 15, fontWeight: '700' },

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
  kare: { backgroundColor: renk.iskelet, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  kareGorsel: { width: '100%', height: '100%' },
  kareMetin: { fontSize: 13, lineHeight: 17, color: renk.metin, padding: bosluk.s, alignSelf: 'stretch' },
  coklu: { position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(11,27,63,0.45)', borderRadius: kose.s, padding: 3 },
  basili: { opacity: 0.8 },
});

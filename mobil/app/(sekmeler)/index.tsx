import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ComponentProps } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { IlanKarti } from '../../src/bilesenler/IlanKarti';
import { IskeletListesi } from '../../src/bilesenler/Iskelet';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { anaSayfaVerisi, type AnaSayfaVerisi } from '../../src/veri/ana-sayfa';
import { useOturum, type Oturum } from '../../src/veri/hesap';
import { supabaseAl } from '../../src/veri/istemci';
import { sayiMetni, SITE_ADRESI } from '../../src/veri/ilan-bicimi';
import { ilanYukleyici, type YuklemeSonucu } from '../../src/veri/katalog';
import { ilerlemeHedefi, profilIlerlemesi } from '../../src/veri/profil';

/*
  ANA SAYFA (mobil B2c, B5b düzeni): yukarıdan aşağı arama alanı, hızlı
  erişim, sayı bandı, son ilanlar. Her sayı sunucudan; 0 olan sayı
  yazılmaz. Bağlantılar yalnız var olan ekranlara gider; zil ve mobilde
  ekranı olmayan bölümler (B5b kararı) çizilmez.
  Arama ve hızlı erişim veriye bağlı değil: yüklenirken ve katalog
  düştüğünde de çizilir, kullanıcı hata ekranında takılı kalmaz.
  B5c: hızlı erişimin altında, yalnız profili eksik öğrenciye tek satırlık
  ilerleme; web'in yüzdesi ve sıradaki adımı (profilDolulugu).
  B6-2: sayı bandının altında, Son ilanlar'ın üstünde Fırsatlar ve Burslar
  girişi. Statik: sayı taşımıyor, veri beklemiyor; yüklenirken ve hata
  ekranında da aynı yerde (arama ve hızlı erişim gibi), misafire de açık.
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
  /* Tek oturum aboneliği: hızlı erişim ve ilerleme satırı aynı değeri okur (profiles iki kez sorgulanmaz). */
  const oturum = useOturum();

  const yukle = useCallback(
    (yenileme = false) => {
      if (yenileme) setYenileniyor(true);
      else setDurum({ durum: 'yukleniyor' });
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
        <AramaAlani />
        <HizliErisim oturum={oturum} />
        <ProfilIlerlemesi oturum={oturum} />
      </View>
      {durum.durum === 'hata' ? (
        <>
          <View style={s.alt}>
            <FirsatlarKarti />
          </View>
          <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} />
        </>
      ) : durum.durum === 'yukleniyor' ? (
        <Yukleniyor />
      ) : (
        <Icerik veri={durum.veri} />
      )}
    </ScrollView>
  );
}

/* Girdi görünümlü düğme: yazma İlanlar'daki gerçek arama kutusunda (aynı arama mantığı, tek yer). */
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
  Hızlı erişim: giriş yapmışsa ilgili ekran. Misafirde (ve oturum henüz
  okunurken) ilk üçü Profil'e gider; orada Giriş/Kayıt var. CV yönetimi
  Profil sekmesindeki ProfilKarti'nda, ayrı CV ekranı yok.
  B6-3: dördüncü kutu Rehber; oturum istemiyor, misafire de açık.
  Dört kutu tek satırda: aralık 8, etiket gerekirse küçülüyor (en uzunu
  "Kaydedilenler"); dokunma alanı kutunun kendisi, 76 yüksekliğinde.
*/
function HizliErisim({ oturum }: { oturum: Oturum }) {
  const girisli = oturum.durum === 'giris';
  const kutular: Array<{ etiket: string; simge: SimgeAdi; hedef: '/basvurularim' | '/kaydedilenler' | '/profil' | '/rehber'; misafireAcik?: boolean }> = [
    { etiket: 'Başvurularım', simge: 'document-text-outline', hedef: girisli ? '/basvurularim' : '/profil' },
    { etiket: 'Kaydedilenler', simge: 'bookmark-outline', hedef: girisli ? '/kaydedilenler' : '/profil' },
    { etiket: 'CV', simge: 'person-circle-outline', hedef: '/profil' },
    { etiket: 'Rehber', simge: 'book-outline', hedef: '/rehber', misafireAcik: true },
  ];
  return (
    <View style={s.hizli}>
      {kutular.map((k) => (
        <Pressable
          key={k.etiket}
          accessibilityRole="button"
          accessibilityLabel={k.etiket}
          accessibilityHint={girisli || k.misafireAcik ? undefined : 'Giriş yapmak için Profil sekmesini açar'}
          /* Profil bir sekme: navigate yığına kopya eklemez; diğerleri yığın ekranı. */
          onPress={() => (k.hedef === '/profil' ? router.navigate(k.hedef) : router.push(k.hedef))}
          style={({ pressed }) => [s.hizliKutu, pressed && s.basili]}
        >
          <Ionicons name={k.simge} size={24} color={renk.vurgu} />
          <Text style={s.hizliMetin} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
            {k.etiket}
          </Text>
        </Pressable>
      ))}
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
      <Text style={s.ilerlemeMetni} numberOfLines={1}>
        <Text style={s.ilerlemeOran}>Profilin %{oran} tamam</Text> · {sirada}
      </Text>
      <Ionicons name={web ? 'open-outline' : 'chevron-forward'} size={20} color={renk.soluk} />
    </Pressable>
  );
}

/*
  Fırsatlar girişi: bant mavisinin açık tonu (vurguZemin), kenarlıksız
  beyaz kartlardan ayrılıyor ama staj bandının dolu mavisini gölgelemiyor.
*/
function FirsatlarKarti() {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Fırsatlar ve Burslar. Burs, destek, yurt dışı ve yarışmalar"
      onPress={() => router.push('/firsatlar')}
      style={({ pressed }) => [s.firsat, pressed && s.basili]}
    >
      <View style={s.firsatSimge}>
        <Ionicons name="school-outline" size={24} color={renk.vurgu} />
      </View>
      <View style={s.firsatMetinler}>
        <Text style={yazi.kartBasligi}>Fırsatlar ve Burslar</Text>
        <Text style={yazi.ikincil}>Burs, destek, yurt dışı ve yarışmalar</Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color={renk.vurgu} />
    </Pressable>
  );
}

function Yukleniyor() {
  return (
    <View style={[s.bolumler, s.alt]}>
      <View style={[s.bant, s.bantIskelet]} importantForAccessibility="no-hide-descendants" />
      <FirsatlarKarti />
      <IskeletListesi adet={3} />
    </View>
  );
}

function Icerik({ veri }: { veri: AnaSayfaVerisi }) {
  const alt = [
    veri.sirketToplam > 0 ? `${sayiMetni(veri.sirketToplam)} şirket` : null,
    veri.sehirToplam > 0 ? `${sayiMetni(veri.sehirToplam)} şehir` : null,
  ].filter(Boolean).join(' · ');

  return (
    <View style={[s.bolumler, s.alt]}>
      {/* Yayında ilan yoksa bant yok; "0 ilan" yazılmaz, aşağıda dürüst boş metin var. */}
      {veri.toplam > 0 ? (
        <View style={s.bant}>
          <View style={s.bantMetinler}>
            <Text style={s.bantSayi} accessibilityRole="header">
              {sayiMetni(veri.toplam)} <Text style={s.bantBirim}>ilan yayında</Text>
            </Text>
            {alt ? <Text style={s.bantAlt}>{alt}</Text> : null}
          </View>
          <Pressable accessibilityRole="button" onPress={() => ilanlaraGit()} style={({ pressed }) => [s.bantDugme, pressed && s.basili]}>
            <Text style={s.bantDugmeMetni}>İlanlara göz at</Text>
          </Pressable>
        </View>
      ) : null}

      <FirsatlarKarti />

      <View style={s.bolum}>
        <View style={s.bolumUst}>
          <Text style={yazi.bolumBasligi}>Son ilanlar</Text>
          {veri.yeniler.length > 0 ? (
            <Pressable accessibilityRole="link" onPress={() => ilanlaraGit()} hitSlop={8}>
              <Text style={s.baglanti}>Tümünü gör</Text>
            </Pressable>
          ) : null}
        </View>
        {veri.yeniler.length === 0 ? (
          <Text style={yazi.ikincil}>Şu an yayında ilan yok.</Text>
        ) : (
          veri.yeniler.map((ilan) => (
            <IlanKarti key={ilan.id} ilan={ilan} onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: ilan.id } })} />
          ))
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  /* flexGrow: hata kutusu kalan alanı doldurup ortalansın. */
  icerik: { flexGrow: 1, padding: bosluk.l, paddingBottom: bosluk.xxl },
  bolumler: { gap: bosluk.l },
  alt: { marginTop: bosluk.xl, gap: bosluk.xl },
  bolum: { gap: bosluk.m },
  bolumUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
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
  hizli: { flexDirection: 'row', gap: bosluk.s },
  hizliKutu: {
    flex: 1,
    minHeight: 76,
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
  hizliMetin: { fontSize: 13, lineHeight: 17, fontWeight: '600', color: renk.metin },
  ilerleme: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    minHeight: 48,
    paddingHorizontal: bosluk.m,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.l,
  },
  ilerlemeMetni: { flex: 1, fontSize: 14, lineHeight: 19, color: renk.ikincil },
  ilerlemeOran: { fontWeight: '700', color: renk.metin },
  bant: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: bosluk.m,
    backgroundColor: renk.vurgu,
    borderRadius: kose.l,
    paddingVertical: bosluk.l,
    paddingHorizontal: bosluk.l,
  },
  bantIskelet: { height: 84, backgroundColor: renk.iskelet },
  bantMetinler: { flexShrink: 1, gap: 2 },
  bantSayi: { color: renk.vurguMetin, fontSize: 22, lineHeight: 28, fontWeight: '800' },
  bantBirim: { fontSize: 15, fontWeight: '600' },
  bantAlt: { color: '#DBE6FD', fontSize: 14, lineHeight: 19 },
  bantDugme: {
    minHeight: 44,
    paddingHorizontal: bosluk.l,
    borderRadius: kose.m,
    backgroundColor: renk.yuzey,
    justifyContent: 'center',
  },
  bantDugmeMetni: { color: renk.vurguKoyu, fontSize: 15, fontWeight: '700' },
  firsat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    minHeight: 72,
    paddingVertical: bosluk.m,
    paddingHorizontal: bosluk.l,
    backgroundColor: renk.vurguZemin,
    borderRadius: kose.l,
  },
  firsatSimge: { width: 44, height: 44, borderRadius: kose.tam, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' },
  firsatMetinler: { flex: 1, gap: 2 },
  basili: { opacity: 0.85 },
  baglanti: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
});

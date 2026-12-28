import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { KulupBekle, KulupGorseli, kulupGorselAdresi, KulupMisafir, KuralListesi, useKulubeKatil } from '../src/bilesenler/KulupParcalari';
import { SecimPenceresi } from '../src/bilesenler/SecimPenceresi';
import { Simge, type SimgeAdi } from '../src/bilesenler/Simge';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { KULUP_KATEGORILERI, kulupAciklamasi, kulupAramaEslesir, kulupBolumleri, kulupKategorisi } from '../src/ortak/ortak';
import { bosluk, golge, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import type { KatalogHataTuru } from '../src/veri/katalog';
import {
  ekranHataTuru,
  kendiSosyalProfilimiGetir,
  kulubeKatilabilirMi,
  kurucuDurumumuGetir,
  topluluklariGetir,
  type AlanToplulugu,
  type KendiSosyalProfilim,
} from '../src/veri/topluluk';

/*
  KULÜPLER — web KuluplerMobil'in (24 Aralık 2026) uygulamadaki karşılığı;
  eskiden Topluluk sekmesinin ikinci dilimiydi, web'deki gibi ayrı ekran.

  · ÜYE SAYISI YOK (kullanıcı kararı); sunucudan gelse de çizilmiyor.
  · "Kulübe Katıl" her kulüpte (28 Aralık 2026): bölüm şartı yok, birden
    çok kulübe katılınabiliyor. Şirket ve resmî hesapta düğme yerine
    "Kulübü Keşfet". Katılma kural onayından geçiyor (useKulubeKatil).
  · İki bölüm: İlgi kulüpleri ve Sektör kulüpleri; arama ve kategori
    ikisinde de. Ayrım slug önekinden (kulupBolumleri): `sectors.tur`
    sütunu misafire kapalı, sorguda geçmiyor.
  · Kart ve "Kulübe Git" uygulamadaki kulüp ekranını açıyor (/kulup/<slug>);
    ayrılma da orada, Hakkında'da.
  · Kategoriler web'deki seçim kutusu yerine açılan pencerede
    (uygulamada tek seçim hep SecimPenceresi).
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: AlanToplulugu[] };

const kulubuAc = (slug: string) => router.push({ pathname: '/kulup/[slug]', params: { slug } });

/* Yalnız sitede bugün çalışan üç şey (web'in listesi ve gerekçesi). */
const FAYDALAR: { simge: SimgeAdi; metin: string }[] = [
  { simge: 'users', metin: 'Öğrencilerle tanış' },
  { simge: 'message-circle', metin: 'Deneyim ve soru paylaş' },
  { simge: 'briefcase', metin: 'Sektörün ilanlarını gör' },
];

/* Web TopluluklarSayfasi'ndaki kurallar: yalnız gerçekten uygulananlar. */
const KURALLAR = [
  'Hangi bölümde okursan oku istediğin kulübe katılabilirsin; birden çok kulübe de.',
  'Üyelik profil görünürlüğünden ayrı: katılmak ya da ayrılmak profilini değiştirmez.',
  'Kulüpte yazdığını yalnız o kulübün üyeleri görür; profilinde ve ana akışta çıkmaz.',
  'Profil paylaşımın kulüpte görünmez.',
  'Kendi alanının kulübüne katılan ilk 50 öğrenci kalıcı “Kurucu Üye” rozeti alır.',
  'Saygılı ol: rahatsız eden kulüp paylaşımını şikâyet edebilir, kişiyi engelleyebilirsin; şikâyetleri StajımVar inceler.',
];

export default function KuluplerEkrani() {
  const oturum = useOturum();
  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Kulüpler')} />
      {oturum.durum === 'yukleniyor' ? (
        <KulupBekle />
      ) : oturum.durum === 'misafir' ? (
        <KulupMisafir />
      ) : (
        <Kulupler key={oturum.kullaniciId} kullaniciId={oturum.kullaniciId} rol={oturum.rol} />
      )}
    </View>
  );
}

/* Bölüm başlıkları ve kartlar tek FlatList'te satır: "Kurallar" düğmesi listenin sonuna inebiliyor. */
type Satir = { anahtar: string; baslik: string } | { anahtar: string; kulup: AlanToplulugu };

function Kulupler({ kullaniciId, rol }: { kullaniciId: string; rol: string | null }) {
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [kurucu, setKurucu] = useState<Set<string>>(new Set());
  const [benim, setBenim] = useState<KendiSosyalProfilim | null | undefined>(undefined);
  const [kategori, setKategori] = useState('tumu');
  const [kategoriAcik, setKategoriAcik] = useState(false);
  const [arama, setArama] = useState('');
  const [yenileniyor, setYenileniyor] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const listeRef = useRef<FlatList<Satir>>(null);
  const [listeBasi, setListeBasi] = useState(0);
  const canli = useRef(true);
  useEffect(() => {
    canli.current = true;
    return () => {
      canli.current = false;
    };
  }, []);

  const yukle = useCallback(async (bicim: 'ilk' | 'sessiz' | 'cekme') => {
    if (bicim === 'ilk') setDurum({ durum: 'yukleniyor' });
    if (bicim === 'cekme') setYenileniyor(true);
    /* Rozet ayrı: okunamazsa yalnız "Kurucu üyesin" yerine "Üyesin" yazar. */
    kurucuDurumumuGetir().then(
      (m) => canli.current && setKurucu(new Set([...m].filter(([, d]) => d.kurucuMuyum).map(([id]) => id))),
      () => undefined,
    );
    try {
      /* Profil listeyle birlikte bekleniyor: katıl düğmesi sonradan belirip kartları oynatmasın. */
      const [liste, profil] = await Promise.all([topluluklariGetir(), kendiSosyalProfilimiGetir(kullaniciId).catch(() => null)]);
      if (canli.current) {
        setBenim(profil);
        setDurum({ durum: 'veri', liste });
      }
    } catch (e) {
      if (canli.current) setDurum((d) => (bicim !== 'ilk' && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) }));
    } finally {
      if (canli.current) setYenileniyor(false);
    }
  }, [kullaniciId]);

  /* Kulüp ekranında katılıp ya da ayrılıp dönünce kartlar eski üyeliği göstermesin. */
  const okundu = useRef(false);
  useFocusEffect(
    useCallback(() => {
      void yukle(okundu.current ? 'sessiz' : 'ilk');
      okundu.current = true;
    }, [yukle]),
  );

  const { ac, islemdeki, katman } = useKulubeKatil(() => yukle('sessiz'));

  const liste = durum.durum === 'veri' ? durum.liste : null;
  /* Sıra: üye olunan, sana uygun, sonra ötekiler (web); bölüm içinde korunuyor. */
  const satirlar = useMemo<Satir[]>(() => {
    const sira = (t: AlanToplulugu) => (t.uyeMiyim ? 0 : t.uygunMu ? 1 : 2);
    const gorunen = (liste ?? [])
      .filter((t) => (kategori === 'tumu' || kulupKategorisi(t.slug) === kategori) && kulupAramaEslesir(t.ad, arama))
      .sort((a, b) => sira(a) - sira(b));
    return (kulupBolumleri(gorunen) as { id: string; baslik: string; kulupler: AlanToplulugu[] }[]).flatMap((b): Satir[] => [
      { anahtar: `bolum-${b.id}`, baslik: b.baslik },
      ...b.kulupler.map((kulup) => ({ anahtar: kulup.sektorId, kulup })),
    ]);
  }, [liste, kategori, arama]);

  if (durum.durum === 'yukleniyor') return <KulupBekle />;
  if (durum.durum === 'hata' || !liste) {
    return (
      <BaglantiHatasi
        tur={durum.durum === 'hata' ? durum.tur : 'sunucu'}
        onTekrar={() => void yukle('ilk')}
        sunucuMetni="Kulüpler alınamadı. Üyeliğinde bir değişiklik olmadı."
      />
    );
  }

  const katilabilir = kulubeKatilabilirMi(rol, benim);
  /*
    Karşılamadaki kişisel satırlar: üye olunan kulüplerin ilk üçü (çok
    kulüpte liste ekrandan itilmesin; hepsi aşağıda en üstte), hiç yoksa
    "Sana uygun" kulüp, o da yoksa listeye indiren düğme (web).
  */
  const uyelikler = liste.filter((t) => t.uyeMiyim);
  const oneri = katilabilir ? liste.find((t) => t.uygunMu) : undefined;
  const kisisel = uyelikler.length ? uyelikler.slice(0, 3) : oneri ? [oneri] : [];
  const kategoriler = [{ deger: 'tumu', ad: 'Bütün kategoriler' }, ...KULUP_KATEGORILERI.map((k: { id: string; etiket: string }) => ({ deger: k.id, ad: k.etiket }))];

  return (
    <>
      <FlatList
        ref={listeRef}
        data={satirlar}
        keyExtractor={(x) => x.anahtar}
        contentContainerStyle={[s.icerik, { paddingBottom: bottom + bosluk.xl }]}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={4}
        windowSize={5}
        refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => void yukle('cekme')} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
        renderItem={({ item }) =>
          'baslik' in item ? (
            <Text style={s.bolumBasligi} accessibilityRole="header">
              {item.baslik}
            </Text>
          ) : (
            <KulupKarti kulup={item.kulup} kurucu={kurucu.has(item.kulup.sektorId)} katilabilir={katilabilir} suruyor={islemdeki === item.kulup.sektorId} kilitli={islemdeki !== null} onKatil={() => ac(item.kulup)} />
          )
        }
        ListHeaderComponent={
          <View style={s.bas}>
            <View style={s.karsilama}>
              <View>
                {/* Fotoğraf yalnız yazı satırının boyunda: kişisel satırlar da arkasında kalsaydı büyüyüp yüzleri kesiyordu. */}
                <View style={s.afis} pointerEvents="none">
                  <Image source={{ uri: kulupGorselAdresi('afis-800') }} style={s.afisResmi} accessible={false} />
                  <View style={s.eritme} />
                </View>
                <View style={s.karsilamaMetni}>
                  <View style={s.rozet}>
                    <Simge ad="users" boyut={14} renk={renk.vurguKoyu} />
                    <Text style={s.rozetMetni}>StajımVar Kulüpleri</Text>
                  </View>
                  <Text style={s.karsilamaBasligi} accessibilityRole="header">
                    Aynı ilgiyi paylaşan öğrencilerle bir araya gel
                  </Text>
                  <Text style={s.karsilamaAlt}>İstediğin kulüplere katıl, deneyimini paylaş, sorularını sor.</Text>
                </View>
              </View>
              <View style={s.kisisel}>
                {kisisel.map((k) => (
                  <View key={k.sektorId} style={s.benimki}>
                    <KulupGorseli kulup={k} stil={s.benimkiGorsel} />
                    <View style={s.esnek}>
                      <Text style={s.benimkiUst}>{k.uyeMiyim ? 'Kulübün' : 'Sana uygun'}</Text>
                      <Text style={s.benimkiAd} numberOfLines={2}>
                        {k.ad}
                      </Text>
                    </View>
                    {k.uyeMiyim ? (
                      <GitDugmesi kulup={k} metin="Kulübe Git" bicim="mavi" />
                    ) : (
                      <KatilDugmesi kulup={k} suruyor={islemdeki === k.sektorId} kilitli={islemdeki !== null} onBas={() => ac(k)} />
                    )}
                  </View>
                ))}
                {!kisisel.length && liste.length ? (
                  <Pressable accessibilityRole="button" onPress={() => listeRef.current?.scrollToOffset({ offset: listeBasi, animated: true })} style={({ pressed }) => [s.dugme, s.mavi, s.solda, pressed && s.basili]}>
                    <Text style={s.maviMetin}>Kulüpleri Keşfet</Text>
                    <Simge ad="arrow-down" boyut={16} renk={renk.vurguMetin} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            <View style={s.faydalar}>
              {FAYDALAR.map((f) => (
                <View key={f.metin} style={s.fayda}>
                  <View style={s.faydaSimge}>
                    <Simge ad={f.simge} boyut={16} renk={renk.vurgu} />
                  </View>
                  <Text style={s.faydaMetni}>{f.metin}</Text>
                </View>
              ))}
            </View>

            <View style={s.baslikSatiri} onLayout={(e) => setListeBasi(e.nativeEvent.layout.y)}>
              <Text style={s.baslik} accessibilityRole="header">
                Tüm Kulüpler <Text style={s.baslikSayi}>{liste.length}</Text>
              </Text>
              <Pressable accessibilityRole="button" accessibilityHint="Sayfanın sonundaki kurallara iner" onPress={() => listeRef.current?.scrollToEnd({ animated: true })} style={({ pressed }) => [s.kurallarDugme, pressed && s.basili]}>
                <Text style={s.baglanti}>Kurallar</Text>
                <Simge ad="chevron-right" boyut={16} renk={renk.vurguKoyu} />
              </Pressable>
            </View>

            <View style={s.arama}>
              <Simge ad="search" boyut={16} renk={renk.silik} />
              <TextInput
                value={arama}
                onChangeText={setArama}
                placeholder="Kulüp ara…"
                placeholderTextColor={renk.soluk}
                accessibilityLabel="Kulüp ara"
                autoCorrect={false}
                returnKeyType="search"
                clearButtonMode="while-editing"
                style={s.aramaGirdisi}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Kulüp kategorisi: ${kategoriler.find((k) => k.deger === kategori)?.ad}`}
              accessibilityHint="Kategorileri açar"
              onPress={() => setKategoriAcik(true)}
              style={({ pressed }) => [s.kategori, pressed && s.basili]}
            >
              <Text style={s.kategoriMetni} numberOfLines={1}>
                {kategoriler.find((k) => k.deger === kategori)?.ad}
              </Text>
              <Simge ad="chevron-down" boyut={18} renk={renk.soluk} />
            </Pressable>

            {liste.length === 0 ? <Text style={s.mesaj}>Şu anda açık bir kulüp yok.</Text> : null}
          </View>
        }
        ListEmptyComponent={liste.length ? <Text style={s.mesaj}>Bu aramaya uyan kulüp yok.</Text> : undefined}
        ListFooterComponent={
          <View style={s.kurallar}>
            <Text style={yazi.bolumBasligi} accessibilityRole="header">
              Kulüp kuralları
            </Text>
            <KuralListesi kurallar={KURALLAR} />
          </View>
        }
      />
      <SecimPenceresi acik={kategoriAcik} kapat={() => setKategoriAcik(false)} baslik="Kulüp kategorisi" secili={kategori} secenekler={kategoriler} onSec={setKategori} />
      {katman}
    </>
  );
}

function KatilDugmesi({ kulup, suruyor, kilitli, onBas }: { kulup: AlanToplulugu; suruyor: boolean; kilitli: boolean; onBas: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${kulup.ad}: ${suruyor ? 'Katılıyor' : 'Kulübe Katıl'}`}
      accessibilityState={{ disabled: kilitli, busy: suruyor }}
      disabled={kilitli}
      onPress={onBas}
      style={({ pressed }) => [s.dugme, s.mavi, (pressed || kilitli) && s.basili]}
    >
      <Text style={s.maviMetin}>{suruyor ? 'Katılıyor…' : 'Kulübe Katıl'}</Text>
    </Pressable>
  );
}

function GitDugmesi({ kulup, metin, bicim }: { kulup: AlanToplulugu; metin: string; bicim: 'mavi' | 'acik' | 'sade' }) {
  const metinRengi = bicim === 'mavi' ? renk.vurguMetin : bicim === 'acik' ? renk.vurguKoyu : renk.metinKoyu;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${kulup.ad}: ${metin}`}
      onPress={() => kulubuAc(kulup.slug)}
      style={({ pressed }) => [s.dugme, bicim === 'mavi' ? s.mavi : bicim === 'acik' ? s.acik : s.sade, pressed && s.basili]}
    >
      <Text style={[s.maviMetin, { color: metinRengi }]}>{metin}</Text>
      <Simge ad="chevron-right" boyut={16} renk={metinRengi} />
    </Pressable>
  );
}

function KulupKarti({ kulup, kurucu, katilabilir, suruyor, kilitli, onKatil }: { kulup: AlanToplulugu; kurucu: boolean; katilabilir: boolean; suruyor: boolean; kilitli: boolean; onKatil: () => void }) {
  return (
    <View style={s.kart}>
      <Pressable accessibilityRole="link" accessibilityLabel={`${kulup.ad} kulübünü aç`} onPress={() => kulubuAc(kulup.slug)} style={({ pressed }) => [s.kartUst, pressed && s.basili]}>
        <KulupGorseli kulup={kulup} stil={s.kartGorsel} />
        <View style={s.esnek}>
          <Text style={s.kartAd} numberOfLines={2}>
            {kulup.ad}
          </Text>
          <Text style={s.kartAciklama} numberOfLines={2}>
            {kulupAciklamasi(kulup.slug, kulup.ad)}
          </Text>
        </View>
      </Pressable>
      <View style={s.kartAlt}>
        <View style={[s.uyelik, s.esnek]}>
          {kulup.uyeMiyim ? (
            <Text style={[s.durum, { color: renk.vurguKoyu }]}>{kurucu ? 'Kurucu üyesin' : 'Üyesin'}</Text>
          ) : katilabilir && kulup.uygunMu ? (
            <>
              <View style={s.nokta} />
              <Text style={[s.durum, { color: renk.basari }]}>Sana uygun</Text>
            </>
          ) : null}
        </View>
        {kulup.uyeMiyim ? (
          <GitDugmesi kulup={kulup} metin="Kulübe Git" bicim="acik" />
        ) : katilabilir ? (
          <KatilDugmesi kulup={kulup} suruyor={suruyor} kilitli={kilitli} onBas={onKatil} />
        ) : (
          <GitDugmesi kulup={kulup} metin="Kulübü Keşfet" bicim="sade" />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.6 },
  icerik: { paddingHorizontal: bosluk.l, paddingTop: bosluk.l, flexGrow: 1 },
  bas: { gap: bosluk.l, marginBottom: bosluk.m },

  karsilama: {
    overflow: 'hidden', borderRadius: kose.l, borderWidth: 1, borderColor: renk.vurguKenar,
    backgroundColor: renk.vurguZemin, backgroundImage: 'linear-gradient(to bottom right, #EFF6FF 0%, #FFFFFF 28%)',
  },
  /* Zemin fotoğrafın başladığı yerde tam beyaz olmalı; değilse eritmenin beyazı dikey bir çizgi bırakıyor. */
  afis: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '38%', overflow: 'hidden', backgroundColor: '#FFFFFF' },
  /* RN'de object-position yok. Afişin %74'ü (ortadaki yüz) kutunun ortasına geliyor; ortalı `cover` iki yüzü de kesiyordu. */
  afisResmi: { position: 'absolute', top: 0, bottom: 0, left: '50%', aspectRatio: 800 / 162, transform: [{ translateX: '-74%' }] },
  eritme: { position: 'absolute', top: 0, bottom: 0, left: 0, width: '50%', backgroundImage: 'linear-gradient(to right, #FFFFFF 0%, rgba(255,255,255,0.75) 40%, rgba(255,255,255,0) 100%)' },
  /* Fotoğraf %62'den başlıyor; yazı kutusu tam orada bitiyor, üstüne binmiyor. */
  karsilamaMetni: { width: '62%', paddingLeft: bosluk.l, paddingTop: bosluk.l, paddingBottom: bosluk.m, paddingRight: 0 },
  rozet: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: kose.tam, backgroundColor: renk.vurguKenar },
  rozetMetni: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: renk.vurguKoyu },
  karsilamaBasligi: { marginTop: bosluk.s, fontSize: 19, lineHeight: 24, fontWeight: '800', color: renk.metin },
  karsilamaAlt: { marginTop: 6, fontSize: 13, lineHeight: 18, color: renk.ikincil },
  kisisel: { gap: bosluk.s, paddingHorizontal: bosluk.m, paddingBottom: bosluk.m },
  solda: { alignSelf: 'flex-start' },
  benimki: {
    flexDirection: 'row', alignItems: 'center', gap: 10, padding: bosluk.s,
    borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, ...golge,
  },
  benimkiGorsel: { width: 64, borderRadius: kose.s },
  benimkiUst: { fontSize: 13, lineHeight: 17, fontWeight: '600', color: renk.vurguKoyu },
  benimkiAd: { fontSize: 14, lineHeight: 18, fontWeight: '700', color: renk.metin },

  faydalar: { flexDirection: 'row', gap: bosluk.s },
  fayda: { flex: 1, gap: 6, padding: 10, borderRadius: kose.m, borderWidth: 1, borderColor: renk.gri, backgroundColor: renk.yuzey },
  faydaSimge: { width: 32, height: 32, borderRadius: kose.s, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  faydaMetni: { fontSize: 13, lineHeight: 17, fontWeight: '600', color: renk.metinKoyu },

  baslikSatiri: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.m, marginBottom: -bosluk.s },
  baslik: { flexShrink: 1, fontSize: 18, lineHeight: 28, fontWeight: '800', color: renk.metin },
  baslikSayi: { fontSize: 14, fontWeight: '600', color: renk.soluk },
  kurallarDugme: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  baglanti: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },

  arama: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14,
    borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey,
  },
  aramaGirdisi: { flex: 1, minWidth: 0, minHeight: 44, paddingVertical: 0, fontSize: 15, color: renk.metin },
  kategori: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 4, paddingHorizontal: 14,
    borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey,
  },
  kategoriMetni: { flexShrink: 1, fontSize: 15, lineHeight: 21, fontWeight: '600', color: renk.metinKoyu },
  mesaj: { fontSize: 14, lineHeight: 20, color: renk.ikincil },

  bolumBasligi: { marginTop: bosluk.xs, marginBottom: bosluk.m, fontSize: 16, lineHeight: 24, fontWeight: '800', color: renk.metin },
  kart: { marginBottom: bosluk.m, padding: bosluk.m, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, ...golge },
  kartUst: { flexDirection: 'row', gap: bosluk.m },
  kartGorsel: { width: 116, alignSelf: 'flex-start', borderRadius: kose.m },
  kartAd: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  kartAciklama: { marginTop: 2, fontSize: 13, lineHeight: 18, color: renk.ikincil },
  kartAlt: { marginTop: bosluk.m, paddingTop: bosluk.s, borderTopWidth: 1, borderTopColor: renk.gri, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.s },
  uyelik: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  durum: { flexShrink: 1, fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.soluk },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00BC7D' },
  dugme: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14, borderRadius: kose.tam },
  mavi: { backgroundColor: renk.vurgu },
  acik: { backgroundColor: renk.vurguZemin, borderWidth: 1, borderColor: renk.vurguKenar },
  sade: { backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.griKenar },
  maviMetin: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguMetin },

  kurallar: { marginTop: bosluk.m, padding: bosluk.m, gap: bosluk.s, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
});

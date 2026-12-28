import { Stack } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { SecimPenceresi } from '../src/bilesenler/SecimPenceresi';
import { Simge, type SimgeAdi } from '../src/bilesenler/Simge';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { giriseGit, webAdresineGit } from '../src/bilesenler/yonlendirme';
import { KULUP_GORSELI_OLANLAR, KULUP_KATEGORILERI, kulupAciklamasi, kulupAramaEslesir, kulupKategorisi } from '../src/ortak/ortak';
import { bosluk, golge, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import { SITE_ADRESI } from '../src/veri/ilan-bicimi';
import type { KatalogHataTuru } from '../src/veri/katalog';
import {
  ekranHataTuru,
  kurucuKuluplerim,
  SosyalHata,
  toplulugaKatil,
  topluluklariGetir,
  topluluktanAyril,
  type AlanToplulugu,
} from '../src/veri/topluluk';

/*
  KULÜPLER — web KuluplerMobil'in (24 Aralık 2026) uygulamadaki karşılığı;
  eskiden Topluluk sekmesinin ikinci dilimiydi, web'deki gibi ayrı ekran.

  · ÜYE SAYISI YOK (kullanıcı kararı); sunucudan gelse de çizilmiyor.
  · "Kulübe Katıl" yalnız bölüme açık kulüpte. İYİMSER GÜNCELLEME YOK:
    katıl/ayrıl sonrası liste sunucudan yeniden okunuyor (web).
  · KULÜP SAYFASI UYGULAMADA YOK: "Kulübe Git" ve "Keşfet" stajimvar.com'u
    açıyor; dışarı çıktığı düğmedeki simgede ve okuyucu ipucunda yazıyor.
  · "Ayrıl" web'de ayarlarda; uygulamada o ekran olmadığı için kartta.
  · Kategoriler web'de yana kayan çip satırı; burada açılan pencere
    (yatay süzgeç satırı kullanıcı kuralıyla yok).
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: AlanToplulugu[] };

const gorselAdresi = (ad: string) => `${SITE_ADRESI}/kulup-gorselleri/${ad}.webp`;

/* Yalnız sitede bugün çalışan üç şey (web'in listesi ve gerekçesi). */
const FAYDALAR: { simge: SimgeAdi; metin: string }[] = [
  { simge: 'users', metin: 'Alanından öğrencilerle tanış' },
  { simge: 'message-circle', metin: 'Deneyim ve soru paylaş' },
  { simge: 'briefcase', metin: 'Alanındaki ilanları gör' },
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
        <Bekle />
      ) : oturum.durum === 'misafir' ? (
        <View style={s.misafir}>
          <Text style={yazi.bolumBasligi} accessibilityRole="header">
            Kulüpler için giriş gerekiyor
          </Text>
          <Text style={yazi.ikincil}>Kulüpler yalnızca giriş yapmış kullanıcılara açık.</Text>
          <Pressable accessibilityRole="button" onPress={giriseGit} style={({ pressed }) => [s.genisDugme, pressed && s.basili]}>
            <Text style={s.maviMetin}>Giriş yap</Text>
          </Pressable>
        </View>
      ) : (
        <Kulupler key={oturum.kullaniciId} />
      )}
    </View>
  );
}

function Bekle() {
  return (
    <View style={s.orta}>
      <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
    </View>
  );
}

function Kulupler() {
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [kurucu, setKurucu] = useState<Set<string>>(new Set());
  const [kategori, setKategori] = useState('tumu');
  const [kategoriAcik, setKategoriAcik] = useState(false);
  const [arama, setArama] = useState('');
  const [islemdeki, setIslemdeki] = useState<string | null>(null);
  const [islemHatasi, setIslemHatasi] = useState<string | null>(null);
  const [yenileniyor, setYenileniyor] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const listeRef = useRef<FlatList<AlanToplulugu>>(null);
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
    kurucuKuluplerim().then(
      (x) => canli.current && setKurucu(x),
      () => undefined,
    );
    try {
      const liste = await topluluklariGetir();
      if (canli.current) setDurum({ durum: 'veri', liste });
    } catch (e) {
      if (canli.current) setDurum((d) => (bicim !== 'ilk' && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) }));
    } finally {
      if (canli.current) setYenileniyor(false);
    }
  }, []);

  useEffect(() => {
    void yukle('ilk');
  }, [yukle]);

  const uyelikDegistir = async (t: AlanToplulugu) => {
    if (islemdeki) return;
    setIslemdeki(t.sektorId);
    setIslemHatasi(null);
    try {
      if (t.uyeMiyim) await topluluktanAyril(t.sektorId);
      else await toplulugaKatil(t.sektorId);
      await yukle('sessiz');
    } catch (e) {
      if (canli.current) setIslemHatasi(e instanceof SosyalHata ? e.message : 'İşlem tamamlanamadı. Yeniden deneyebilirsin.');
    } finally {
      if (canli.current) setIslemdeki(null);
    }
  };

  const liste = durum.durum === 'veri' ? durum.liste : null;
  /* Sıra: üye olunan, bölüme açık, sonra ötekiler (web). */
  const gorunen = useMemo(() => {
    const sira = (t: AlanToplulugu) => (t.uyeMiyim ? 0 : t.uygunMu ? 1 : 2);
    return (liste ?? [])
      .filter((t) => (kategori === 'tumu' || kulupKategorisi(t.slug) === kategori) && kulupAramaEslesir(t.ad, arama))
      .sort((a, b) => sira(a) - sira(b));
  }, [liste, kategori, arama]);

  if (durum.durum === 'yukleniyor') return <Bekle />;
  if (durum.durum === 'hata' || !liste) {
    return (
      <BaglantiHatasi
        tur={durum.durum === 'hata' ? durum.tur : 'sunucu'}
        onTekrar={() => void yukle('ilk')}
        sunucuMetni="Kulüpler alınamadı. Üyeliğinde bir değişiklik olmadı."
      />
    );
  }

  const benimki = liste.find((t) => t.uyeMiyim) ?? liste.find((t) => t.uygunMu) ?? null;
  const kategoriler = [{ deger: 'tumu', ad: 'Tümü' }, ...KULUP_KATEGORILERI.map((k: { id: string; etiket: string }) => ({ deger: k.id, ad: k.etiket }))];
  const mesaj =
    liste.length === 0
      ? 'Şu anda açık bir kulüp yok.'
      : !liste.some((t) => t.uygunMu || t.uyeMiyim)
        ? 'Bölümün için kulüp henüz tanımlı değil. Kulüpleri inceleyebilirsin; katılmak bölümüne açık kulüpte mümkün.'
        : null;

  return (
    <>
      <FlatList
        ref={listeRef}
        data={gorunen}
        keyExtractor={(t) => t.sektorId}
        contentContainerStyle={[s.icerik, { paddingBottom: bottom + bosluk.xl }]}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={4}
        windowSize={5}
        refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => void yukle('cekme')} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
        ItemSeparatorComponent={Ayirici}
        renderItem={({ item }) => (
          <KulupKarti
            kulup={item}
            kurucu={kurucu.has(item.sektorId)}
            suruyor={islemdeki === item.sektorId}
            kilitli={islemdeki !== null}
            onUyelik={() => void uyelikDegistir(item)}
          />
        )}
        ListHeaderComponent={
          <View style={s.bas}>
            <View style={s.karsilama}>
              <Image source={{ uri: gorselAdresi('afis-800') }} resizeMode="cover" style={s.afis} accessible={false} />
              {/* Fotoğrafın sol kenarını zemine eritiyor; yazı düz zeminde kalıyor. */}
              <View style={s.eritme} pointerEvents="none" />
              <View style={s.karsilamaMetni}>
                <View style={s.rozet}>
                  <Simge ad="users" boyut={14} renk={renk.vurguKoyu} />
                  <Text style={s.rozetMetni}>StajımVar Kulüpleri</Text>
                </View>
                <Text style={s.karsilamaBasligi} accessibilityRole="header">
                  Alanındaki öğrencilerle bir araya gel
                </Text>
                <Text style={s.karsilamaAlt}>Bölümüne uygun kulübe katıl, deneyimini paylaş, sorularını sor.</Text>
              </View>
              {benimki ? (
                <View style={s.benimki}>
                  <KulupGorseli kulup={benimki} stil={s.benimkiGorsel} />
                  <View style={s.esnek}>
                    <Text style={s.benimkiUst}>{benimki.uyeMiyim ? 'Kulübün' : 'Bölümüne açık kulüp'}</Text>
                    <Text style={s.benimkiAd} numberOfLines={3}>
                      {benimki.ad}
                    </Text>
                  </View>
                  {benimki.uyeMiyim ? (
                    <WebDugmesi kulup={benimki} metin="Kulübe Git" bicim="mavi" />
                  ) : (
                    <KatilDugmesi kulup={benimki} suruyor={islemdeki === benimki.sektorId} kilitli={islemdeki !== null} onBas={() => void uyelikDegistir(benimki)} />
                  )}
                </View>
              ) : null}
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

            <View style={s.baslikSatiri}>
              <Text style={s.baslik} accessibilityRole="header">
                Tüm Kulüpler <Text style={s.baslikSayi}>{liste.length}</Text>
              </Text>
              <Pressable accessibilityRole="button" accessibilityHint="Sayfanın sonundaki kurallara iner" onPress={() => listeRef.current?.scrollToEnd({ animated: true })} style={({ pressed }) => [s.kurallarDugme, pressed && s.basili]}>
                <Text style={s.baglanti}>Kurallar</Text>
                <Simge ad="chevron-right" boyut={16} renk={renk.vurguKoyu} />
              </Pressable>
            </View>

            <View style={s.aramaSatiri}>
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
                accessibilityLabel={`Kategori: ${kategoriler.find((k) => k.deger === kategori)?.ad}`}
                accessibilityHint="Kategorileri açar"
                onPress={() => setKategoriAcik(true)}
                style={({ pressed }) => [s.kategori, kategori !== 'tumu' && s.kategoriEtkin, pressed && s.basili]}
              >
                <Text style={[s.kategoriMetni, kategori !== 'tumu' && s.kategoriMetniEtkin]} numberOfLines={1}>
                  {kategori === 'tumu' ? 'Kategori' : kategoriler.find((k) => k.deger === kategori)?.ad}
                </Text>
                <Simge ad="chevron-down" boyut={16} renk={kategori !== 'tumu' ? renk.vurguKoyu : renk.soluk} />
              </Pressable>
            </View>

            {mesaj ? <Text style={s.mesaj}>{mesaj}</Text> : null}
            {islemHatasi ? (
              <Text style={s.hata} accessibilityLiveRegion="polite">
                {islemHatasi}
              </Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={liste.length ? <Text style={s.mesaj}>Bu aramaya uyan kulüp yok.</Text> : undefined}
        ListFooterComponent={
          <View style={s.kurallar}>
            <Text style={yazi.bolumBasligi} accessibilityRole="header">
              Kulüp kuralları
            </Text>
            {KURALLAR.map((k) => (
              <View key={k} style={s.kural}>
                <Text style={s.kuralMetni} accessible={false}>
                  •
                </Text>
                <Text style={[s.kuralMetni, s.esnek]}>{k}</Text>
              </View>
            ))}
          </View>
        }
      />
      <SecimPenceresi acik={kategoriAcik} kapat={() => setKategoriAcik(false)} baslik="Kulüp kategorisi" secili={kategori} secenekler={kategoriler} onSec={setKategori} />
    </>
  );
}

const Ayirici = () => <View style={{ height: bosluk.m }} />;

/* Görsel ad taşıdığı için dekoratif: kulübün adı yanında yazılı. */
function KulupGorseli({ kulup, stil }: { kulup: AlanToplulugu; stil: object }) {
  const [bozuk, setBozuk] = useState(false);
  return (
    <View style={[s.gorsel, stil]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {KULUP_GORSELI_OLANLAR.has(kulup.slug) && !bozuk ? (
        <Image source={{ uri: gorselAdresi(`kart-${kulup.slug}`) }} resizeMode="cover" onError={() => setBozuk(true)} style={s.tam} />
      ) : (
        <Simge ad="users" boyut={24} renk={renk.vurguMetin} />
      )}
    </View>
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

function WebDugmesi({ kulup, metin, bicim }: { kulup: AlanToplulugu; metin: string; bicim: 'mavi' | 'acik' | 'sade' }) {
  const metinRengi = bicim === 'mavi' ? renk.vurguMetin : bicim === 'acik' ? renk.vurguKoyu : renk.metinKoyu;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${kulup.ad}: ${metin}`}
      accessibilityHint="stajimvar.com'da açılır"
      onPress={() => webAdresineGit(`/topluluklar/${kulup.slug}`)}
      style={({ pressed }) => [s.dugme, bicim === 'mavi' ? s.mavi : bicim === 'acik' ? s.acik : s.sade, pressed && s.basili]}
    >
      <Text style={[s.maviMetin, { color: metinRengi }]}>{metin}</Text>
      <Simge ad="external-link" boyut={14} renk={metinRengi} />
    </Pressable>
  );
}

function KulupKarti({ kulup, kurucu, suruyor, kilitli, onUyelik }: { kulup: AlanToplulugu; kurucu: boolean; suruyor: boolean; kilitli: boolean; onUyelik: () => void }) {
  return (
    <View style={s.kart}>
      <View style={s.kartUst}>
        <KulupGorseli kulup={kulup} stil={s.kartGorsel} />
        <View style={s.esnek}>
          <Text style={s.kartAd} numberOfLines={2}>
            {kulup.ad}
          </Text>
          <Text style={s.kartAciklama} numberOfLines={2}>
            {kulupAciklamasi(kulup.slug, kulup.ad)}
          </Text>
        </View>
      </View>
      <View style={s.kartAlt}>
        {kulup.uyeMiyim ? (
          <View style={s.uyelik}>
            <Text style={[s.durum, { color: renk.vurguKoyu }]}>{kurucu ? 'Kurucu üyesin' : 'Üyesin'}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${kulup.ad}: ${suruyor ? 'Ayrılıyor' : 'Ayrıl'}`}
              accessibilityState={{ disabled: kilitli, busy: suruyor }}
              disabled={kilitli}
              onPress={onUyelik}
              style={({ pressed }) => [s.ayril, (pressed || kilitli) && s.basili]}
            >
              <Text style={s.ayrilMetni}>{suruyor ? 'Ayrılıyor…' : 'Ayrıl'}</Text>
            </Pressable>
          </View>
        ) : kulup.uygunMu ? (
          <View style={[s.uyelik, s.esnek]}>
            <View style={s.nokta} />
            <Text style={[s.durum, { color: renk.basari }]}>Bölümüne açık</Text>
          </View>
        ) : (
          <Text style={[s.durum, s.esnek]}>Bölümüne açık değil</Text>
        )}
        {kulup.uyeMiyim ? (
          <WebDugmesi kulup={kulup} metin="Kulübe Git" bicim="acik" />
        ) : kulup.uygunMu ? (
          <KatilDugmesi kulup={kulup} suruyor={suruyor} kilitli={kilitli} onBas={onUyelik} />
        ) : (
          <WebDugmesi kulup={kulup} metin="Kulübü Keşfet" bicim="sade" />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  esnek: { flex: 1, minWidth: 0 },
  basili: { opacity: 0.6 },
  tam: { width: '100%', height: '100%' },
  misafir: { margin: bosluk.l, padding: bosluk.l, gap: bosluk.s, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  genisDugme: { marginTop: bosluk.s, minHeight: 48, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  icerik: { paddingHorizontal: bosluk.l, paddingTop: bosluk.l, flexGrow: 1 },
  bas: { gap: bosluk.l, marginBottom: bosluk.m },

  karsilama: {
    overflow: 'hidden', borderRadius: kose.l, borderWidth: 1, borderColor: renk.vurguKenar,
    backgroundColor: renk.vurguZemin, backgroundImage: 'linear-gradient(to bottom right, #EFF6FF, #FFFFFF, #FFFFFF)',
  },
  afis: { position: 'absolute', top: 0, bottom: 0, right: 0, width: '42%', height: '100%' },
  eritme: { position: 'absolute', top: 0, bottom: 0, right: '22%', width: '24%', backgroundImage: 'linear-gradient(to right, #FFFFFF, rgba(255,255,255,0.8), rgba(255,255,255,0))' },
  karsilamaMetni: { width: '60%', paddingLeft: bosluk.l, paddingRight: bosluk.s, paddingTop: bosluk.l, paddingBottom: bosluk.m },
  rozet: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: kose.tam, backgroundColor: renk.vurguKenar },
  rozetMetni: { fontSize: 11, lineHeight: 16, fontWeight: '700', color: renk.vurguKoyu },
  karsilamaBasligi: { marginTop: bosluk.s, fontSize: 19, lineHeight: 24, fontWeight: '800', color: renk.metin },
  karsilamaAlt: { marginTop: 6, fontSize: 13, lineHeight: 18, color: renk.ikincil },
  benimki: {
    flexDirection: 'row', alignItems: 'center', gap: 10, margin: bosluk.m, marginTop: 0, padding: bosluk.s,
    borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, ...golge,
  },
  benimkiGorsel: { width: 64, borderRadius: kose.s },
  benimkiUst: { fontSize: 11, lineHeight: 15, fontWeight: '600', color: renk.vurguKoyu },
  benimkiAd: { fontSize: 14, lineHeight: 18, fontWeight: '700', color: renk.metin },

  faydalar: { flexDirection: 'row', gap: bosluk.s },
  fayda: { flex: 1, gap: 6, padding: 10, borderRadius: kose.m, borderWidth: 1, borderColor: renk.gri, backgroundColor: renk.yuzey },
  faydaSimge: { width: 32, height: 32, borderRadius: kose.s, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  faydaMetni: { fontSize: 12, lineHeight: 15, fontWeight: '600', color: renk.metinKoyu },

  baslikSatiri: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.m, marginBottom: -bosluk.s },
  baslik: { flexShrink: 1, fontSize: 18, lineHeight: 28, fontWeight: '800', color: renk.metin },
  baslikSayi: { fontSize: 14, fontWeight: '600', color: renk.soluk },
  kurallarDugme: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 2 },
  baglanti: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },

  aramaSatiri: { flexDirection: 'row', gap: bosluk.s },
  arama: {
    flex: 1, minWidth: 0, minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14,
    borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey,
  },
  aramaGirdisi: { flex: 1, minWidth: 0, minHeight: 44, paddingVertical: 0, fontSize: 15, color: renk.metin },
  kategori: {
    maxWidth: '45%', minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 4, paddingLeft: 14, paddingRight: 10,
    borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey,
  },
  kategoriEtkin: { borderColor: renk.vurgu, backgroundColor: renk.vurguZemin },
  kategoriMetni: { flexShrink: 1, fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.metinKoyu },
  kategoriMetniEtkin: { color: renk.vurguKoyu },
  mesaj: { fontSize: 14, lineHeight: 20, color: renk.ikincil },
  hata: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: '#C70036' },

  gorsel: { aspectRatio: 32 / 17, overflow: 'hidden', backgroundColor: '#1D293D', alignItems: 'center', justifyContent: 'center' },
  kart: { padding: bosluk.m, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, ...golge },
  kartUst: { flexDirection: 'row', gap: bosluk.m },
  kartGorsel: { width: 116, alignSelf: 'flex-start', borderRadius: kose.m },
  kartAd: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  kartAciklama: { marginTop: 2, fontSize: 13, lineHeight: 18, color: renk.ikincil },
  kartAlt: { marginTop: bosluk.m, paddingTop: bosluk.s, borderTopWidth: 1, borderTopColor: renk.gri, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.s },
  uyelik: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  durum: { flexShrink: 1, fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.soluk },
  nokta: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#00BC7D' },
  ayril: { minHeight: 44, justifyContent: 'center', paddingHorizontal: bosluk.s },
  ayrilMetni: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.ikincil, textDecorationLine: 'underline' },
  dugme: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 14, borderRadius: kose.tam },
  mavi: { backgroundColor: renk.vurgu },
  acik: { backgroundColor: renk.vurguZemin, borderWidth: 1, borderColor: renk.vurguKenar },
  sade: { backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.griKenar },
  maviMetin: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguMetin },

  kurallar: { marginTop: bosluk.xl, padding: bosluk.m, gap: bosluk.s, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  kural: { flexDirection: 'row', gap: bosluk.s },
  kuralMetni: { fontSize: 14, lineHeight: 21, color: renk.metinKoyu },
});

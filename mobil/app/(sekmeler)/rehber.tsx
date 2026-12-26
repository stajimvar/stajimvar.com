import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { Pano, type PanoBanneri } from '../../src/bilesenler/anasayfa/Pano';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { RehberKarti } from '../../src/bilesenler/RehberKarti';
import { Simge, type SimgeAdi } from '../../src/bilesenler/Simge';
import { webAdresineGit } from '../../src/bilesenler/yonlendirme';
import { gosterilecekBannerlar, PANO_ARALIGI, rehberBannerGorseli } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { SITE_ADRESI } from '../../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';
import { aramaYeterliMi, konuBul, konuRehberleri, konuSayilari, rehberAra, rehberleriOku, VARSAYILAN_KONU, type Rehber } from '../../src/veri/rehber';

/*
  REHBER — web RehberMerkezi'nin telefon düzeni: fırsat panosu, konu menüsü,
  seçili konunun kartları (açılışta Staj). Menü webde yana kayıyor; burada
  sarıyor (yatay kayan satır yok, ürün kuralı). Arama web gibi başlıktaki
  simgeden açılıyor ve bütün konularda arıyor. Yol haritası kartları yok:
  götürdükleri sayfalar (işveren dizini, araçlar) uygulamada yok.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; rehberler: Rehber[] };

const KONU_SIMGESI: Record<string, SimgeAdi> = {
  staj: 'kep', cv: 'file-text', burs: 'layers', yurtdisi: 'ucak', universite: 'book', yurt: 'home', kariyer: 'briefcase',
};
const BOS: Rehber[] = [];

export default function RehberEkrani() {
  const { konu: adresKonusu } = useLocalSearchParams<{ konu?: string }>();
  const navigation = useNavigation();
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [konu, setKonu] = useState<string>(konuBul(adresKonusu)?.id ?? VARSAYILAN_KONU);
  const [aramaAcik, setAramaAcik] = useState(false);
  const [sorgu, setSorgu] = useState('');

  useEffect(() => {
    const k = konuBul(adresKonusu);
    if (k) setKonu(k.id);
  }, [adresKonusu]);

  const yukle = useCallback((yenileme = false) => {
    if (yenileme) setYenileniyor(true);
    else setDurum({ durum: 'yukleniyor' });
    rehberleriOku({ zorla: yenileme })
      .then(
        (rehberler) => setDurum({ durum: 'veri', rehberler }),
        /* Yenileme düşerse eldeki liste korunur. */
        (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
      )
      .finally(() => setYenileniyor(false));
  }, []);
  useEffect(() => {
    yukle();
  }, [yukle]);

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={aramaAcik ? 'Aramayı kapat' : 'Rehberlerde ara'}
          accessibilityState={{ expanded: aramaAcik }}
          onPress={() => {
            setSorgu('');
            setAramaAcik(!aramaAcik);
          }}
          style={({ pressed }) => [s.baslikDugmesi, pressed && s.basili]}
        >
          <Simge ad={aramaAcik ? 'x' : 'search'} boyut={24} renk={renk.metin} />
        </Pressable>
      ),
    });
  }, [navigation, aramaAcik]);

  const hepsi = durum.durum === 'veri' ? durum.rehberler : BOS;
  const aranan = sorgu.trim();
  const liste = useMemo(() => (aranan ? rehberAra(hepsi, aranan) : konuRehberleri(hepsi, konu)), [hepsi, aranan, konu]);
  const konular = useMemo(() => konuSayilari(hepsi), [hepsi]);
  const bannerlar = useMemo<PanoBanneri[]>(
    () =>
      (gosterilecekBannerlar() as { id: string; dosya: string; slug: string; alt: string }[]).map((b) => ({
        id: b.id,
        alt: b.alt,
        href: `/firsatlar/${b.slug}`,
        gorsel: `${SITE_ADRESI}${rehberBannerGorseli(b.dosya).darSrc}`,
      })),
    [],
  );

  const ust = (
    <View style={s.ust}>
      {aramaAcik ? (
        <View style={s.arama}>
          <Simge ad="search" boyut={20} renk={renk.silik} />
          {/* Kontrolsüz kutu: Android klavyesinde her tuşta value yazmak girdiyi bozuyor (ilanlar.tsx). */}
          <TextInput
            autoFocus
            defaultValue=""
            onChangeText={setSorgu}
            placeholder="Rehberlerde ara"
            placeholderTextColor={renk.soluk}
            style={s.girdi}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Rehberlerde ara"
          />
        </View>
      ) : (
        <Pano bannerlar={bannerlar} oran={3} aralik={PANO_ARALIGI} git={webAdresineGit} />
      )}
      {konular.length > 0 && !aranan ? (
        <View style={s.menu} accessibilityLabel="Rehber kategorileri">
          {konular.map((k) => {
            const secili = k.id === konu;
            return (
              <Pressable
                key={k.id}
                accessibilityRole="button"
                accessibilityState={{ selected: secili }}
                onPress={() => setKonu(k.id)}
                style={({ pressed }) => [s.konu, secili && s.konuSecili, pressed && s.basili]}
              >
                <Simge ad={KONU_SIMGESI[k.id]} boyut={17} renk={renk.vurgu} />
                <Text style={[s.konuMetni, secili && s.konuMetniSecili]}>{k.menu}</Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}
      {durum.durum === 'veri' && liste.length > 0 ? (
        <Text style={s.adet} accessibilityLiveRegion="polite">
          <Text style={s.adetKoyu}>{aranan ? 'Sonuçlar' : konuBul(konu)?.menu}</Text> · {liste.length} rehber
        </Text>
      ) : null}
    </View>
  );

  return (
    <FlatList
      style={s.sayfa}
      data={liste}
      keyExtractor={(r) => r.slug}
      ListHeaderComponent={ust}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={s.icerik}
      ItemSeparatorComponent={Ayrac}
      renderItem={({ item }) => <RehberKarti rehber={item} />}
      initialNumToRender={6}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
      ListEmptyComponent={
        durum.durum === 'yukleniyor' ? (
          <Iskelet />
        ) : durum.durum === 'hata' ? (
          <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Rehberler şu an yüklenemedi." />
        ) : (
          <Text style={[yazi.govde, s.bos]}>
            {!aranan ? 'Bu konuda şu an rehber yok.' : aramaYeterliMi(aranan) ? `“${aranan}” için rehber bulunamadı.` : 'Aramak için en az 2 harf yaz.'}
          </Text>
        )
      }
    />
  );
}

function Ayrac() {
  return <View style={s.ayrac} />;
}

/* Kartla aynı ölçüde düz kutular; sahte metin ya da sayı yok. */
function Iskelet() {
  return (
    <View style={s.iskeletler} accessible accessibilityLabel="Yükleniyor">
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={s.iskelet} importantForAccessibility="no-hide-descendants" />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xxl },
  ust: { gap: 14, paddingBottom: bosluk.m },
  ayrac: { height: bosluk.m },
  baslikDugmesi: { width: 44, height: 44, marginLeft: 8, alignItems: 'center', justifyContent: 'center' },
  arama: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  girdi: { flex: 1, minHeight: 46, paddingVertical: 0, paddingRight: 10, fontSize: 16, color: renk.metin },
  menu: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  konu: { flexGrow: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 12, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  konuSecili: { borderColor: '#BEDBFF', backgroundColor: renk.vurguZemin },
  konuMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metinKoyu },
  konuMetniSecili: { color: renk.vurguKoyu },
  adet: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.ikincil },
  adetKoyu: { fontWeight: '800', color: renk.metin },
  iskeletler: { gap: bosluk.m },
  iskelet: { height: 124, borderRadius: kose.l, backgroundColor: renk.iskelet },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xl },
  basili: { opacity: 0.85 },
});

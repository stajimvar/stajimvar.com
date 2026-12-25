import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { firsatiAc, FirsatKarti, KategoriEtiketi } from '../../src/bilesenler/FirsatKarti';
import { FirsatSuzgecPaneli } from '../../src/bilesenler/FirsatSuzgecPaneli';
import { useFirsatKayitlari } from '../../src/bilesenler/ilan-durumu';
import { IskeletListesi } from '../../src/bilesenler/Iskelet';
import { LOGO_BASLIK } from '../../src/bilesenler/Logo';
import { SecimPenceresi } from '../../src/bilesenler/Secim';
import { Simge } from '../../src/bilesenler/Simge';
import { SirketLogosu } from '../../src/bilesenler/SirketLogosu';
import { firsatKategorisi, kisaTarihMetni, oneCikanFirsatlar } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { listeFirsatlari, type Firsat } from '../../src/veri/firsat';
import { adresSuzgeci, BOS_SUZGEC, firsatlariSuz, KATEGORI_GORUNUMU, kategoriAdetleri, panelSayisi, type FirsatSuzgeci } from '../../src/veri/firsat-suzgeci';
import { useOturum } from '../../src/veri/hesap';
import { sayiMetni } from '../../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';

/*
  FIRSATLAR — web /firsatlar'ın telefon düzeni: mavi üst kart, arama ve süzgeç,
  öne çıkanlar, sayı ve sıralama, kartlar. Kategori bir süzgeç, ayrı ekran değil.
  WEBDEN İKİ FARK (ürün kuralı: aynı süzgeç ekranda iki kez olmaz, yatay kayan
  hap satırı yok): webin hem üst karttaki kutucukları hem hap şeridi kategoriyi
  seçtiriyor, burada yalnız kutucuklar; öne çıkanlar kayan şerit yerine ikişerli.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; firsatlar: Firsat[] };

const SIRALAMALAR: { id: FirsatSuzgeci['siralama']; etiket: string }[] = [
  { id: '', etiket: 'Varsayılan' },
  { id: 'yeni', etiket: 'En yeni' },
  { id: 'son-tarih', etiket: 'Son başvuru' },
];

export default function Firsatlar() {
  const { kategori } = useLocalSearchParams<{ kategori?: string }>();
  const oturum = useOturum();
  const kayitlar = useFirsatKayitlari(oturum.durum === 'giris' ? oturum.kullaniciId : null);
  const [suzgec, setSuzgec] = useState<FirsatSuzgeci>(() => ({ ...BOS_SUZGEC, ...adresSuzgeci(kategori) }));
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  /* Katalog sayıları süzgeçten ve arşivden bağımsız; arşive geçince üst kart boşalmasın. */
  const [katalog, setKatalog] = useState<Firsat[]>([]);
  const [yenileniyor, setYenileniyor] = useState(false);
  const [panel, setPanel] = useState(false);
  const [siralamaAcik, setSiralamaAcik] = useState(false);
  const [aramaNo, setAramaNo] = useState(0);
  const istek = useRef(0);
  const { arsiv } = suzgec;

  const degis = useCallback((d: Partial<FirsatSuzgeci>) => setSuzgec((s) => ({ ...s, ...d })), []);
  useEffect(() => setSuzgec((s) => ({ ...s, kategori: '', kaynak: '', ...adresSuzgeci(kategori) })), [kategori]);

  const yukle = useCallback(
    (yenileme = false) => {
      const no = ++istek.current;
      if (yenileme) setYenileniyor(true);
      else setDurum({ durum: 'yukleniyor' });
      listeFirsatlari(arsiv)
        .then(
          (firsatlar) => {
            /* Süzgeç arada değiştiyse geç gelen yanıt yeni listenin üstüne yazmasın. */
            if (no !== istek.current) return;
            setDurum({ durum: 'veri', firsatlar });
            if (!arsiv) setKatalog(firsatlar);
          },
          (e) => no === istek.current && setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
        )
        .finally(() => setYenileniyor(false));
    },
    [arsiv],
  );
  useEffect(() => yukle(), [yukle]);

  const hepsi = durum.durum === 'veri' ? durum.firsatlar : BOS;
  const { gorunum, degistir } = kayitlar;
  const kayitSurumu = suzgec.kaydedilen ? gorunum : null;
  const sonuc = useMemo(
    () => firsatlariSuz(hepsi, suzgec, (id) => kayitSurumu?.(id) === 'kayitli'),
    [hepsi, suzgec, kayitSurumu],
  );
  const kategoriler = useMemo(() => kategoriAdetleri(katalog), [katalog]);
  const oneCikan = useMemo(() => {
    if (suzgec.query || arsiv) return BOS;
    const liste = oneCikanFirsatlar(sonuc.liste) as Firsat[];
    /* İkişerli ızgara: tek kalan kart yarım satır bırakmasın. */
    return liste.slice(0, liste.length >= 4 ? 4 : 2 * Math.floor(liste.length / 2));
  }, [sonuc.liste, suzgec.query, arsiv]);
  const modVar = useMemo(() => hepsi.some((f) => f.eventMode), [hepsi]);
  const panelAdedi = panelSayisi(suzgec);

  const temizle = () => {
    setSuzgec((s) => ({ ...BOS_SUZGEC, siralama: s.siralama }));
    setAramaNo((n) => n + 1);
  };
  const siralamaAdi = SIRALAMALAR.find((x) => x.id === suzgec.siralama)?.etiket;

  const ust = (
    <View style={s.ust}>
      <View style={s.kahraman}>
        <View style={s.kahramanMetin}>
          <Text style={s.kahramanBaslik} accessibilityRole="header">Burs, program ve kariyer fırsatlarını keşfet.</Text>
          <Text style={s.kahramanAlt}>Burslar, öğrenci programları, yarışmalar ve daha fazlası tek yerde.</Text>
        </View>
        {kategoriler.length > 0 ? (
          <View style={s.kutucuklar}>
            {kategoriler.map((k) => {
              const g = KATEGORI_GORUNUMU[k.id];
              const secili = suzgec.kategori === k.id;
              return (
                <Pressable
                  key={k.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: secili }}
                  accessibilityLabel={`${k.adet} ${g.tekil}`}
                  accessibilityHint={secili ? 'Süzgeci kaldırır' : 'Listeyi süzer'}
                  onPress={() => degis({ kategori: secili ? '' : k.id, kaynak: '' })}
                  style={({ pressed }) => [s.kutucuk, secili && s.kutucukSecili, pressed && s.basili]}
                >
                  <Simge ad={g.simge} boyut={17} renk={secili ? renk.vurguMetin : renk.vurgu} />
                  <Text style={[s.kutucukMetni, secili && s.beyaz]}>
                    <Text style={s.kalin}>{sayiMetni(k.adet)}</Text> {g.tekil}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </View>

      <View style={s.aramaSatiri}>
        <View style={s.arama}>
          <Simge ad="search" boyut={20} renk={renk.silik} />
          {/* Kontrolsüz kutu: Android klavyesinde her tuşta value yazmak girdiyi bozuyor (ilanlar.tsx). */}
          <TextInput
            key={aramaNo}
            defaultValue=""
            onChangeText={(query) => degis({ query })}
            placeholder="Burs, program veya fırsat ara..."
            placeholderTextColor={renk.soluk}
            accessibilityLabel="Fırsat ara"
            autoCorrect={false}
            returnKeyType="search"
            style={s.girdi}
          />
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={panelAdedi ? `Filtreler, ${panelAdedi} açık` : 'Filtreler'}
          onPress={() => setPanel(true)}
          style={({ pressed }) => [s.filtre, pressed && s.basili]}
        >
          <Simge ad="sliders" boyut={20} renk={renk.metin} />
          {panelAdedi ? (
            <View style={s.rozet}>
              <Text style={s.rozetMetni}>{panelAdedi}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {durum.durum === 'veri' && oneCikan.length > 0 ? (
        <View style={s.oneCikan}>
          <View style={s.baslikSatiri}>
            <View style={s.oneCikanBaslik}>
              <Simge ad="zap" boyut={19} renk="#E17100" />
              <Text style={s.bolumBasligi} accessibilityRole="header">Öne Çıkan Fırsatlar</Text>
            </View>
          </View>
          <View style={s.izgara}>
            {oneCikan.map((f) => <OneCikanKart key={f.id} f={f} />)}
          </View>
        </View>
      ) : null}

      {durum.durum === 'veri' ? (
        <View style={s.baslikSatiri}>
          <Text style={s.adet} accessibilityLiveRegion="polite">
            {sayiMetni(sonuc.liste.length)} {arsiv ? 'süresi dolan fırsat' : 'fırsat'}
          </Text>
          <Pressable accessibilityRole="button" accessibilityLabel={`Sıralama: ${siralamaAdi}`} onPress={() => setSiralamaAcik(true)} style={({ pressed }) => [s.siralama, pressed && s.basili]}>
            <Text style={s.siralamaMetni}>{siralamaAdi}</Text>
            <Simge ad="chevron-down" boyut={16} renk={renk.soluk} />
          </Pressable>
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Fırsatlar')} />
      <FlatList
        data={sonuc.liste}
        extraData={kayitlar}
        keyExtractor={(f) => f.id}
        ListHeaderComponent={ust}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={s.icerik}
        ItemSeparatorComponent={Ayrac}
        renderItem={({ item }) => <FirsatKarti firsat={item} kayit={gorunum(item.id)} onKaydet={degistir} />}
        refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
        ListEmptyComponent={
          durum.durum === 'yukleniyor' ? (
            <IskeletListesi adet={3} />
          ) : durum.durum === 'hata' ? (
            <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Fırsatlar şu an yüklenemedi." />
          ) : hepsi.length === 0 ? (
            <Text style={[yazi.govde, s.bosMetin]}>{arsiv ? 'Süresi dolmuş fırsat yok.' : 'Şu anda yayında olan fırsat bulunmuyor.'}</Text>
          ) : (
            <View style={s.bos}>
              <Text style={s.bosBaslik}>Bu süzgeçlere uyan fırsat yok</Text>
              <Text style={[yazi.ikincil, s.orta]}>Listede {sayiMetni(hepsi.length)} fırsat var; süzgeçlerden birini kaldırmayı dene.</Text>
              <Pressable accessibilityRole="button" onPress={temizle} style={({ pressed }) => [s.temizle, pressed && s.basili]}>
                <Text style={s.temizleMetni}>Tüm süzgeçleri temizle</Text>
              </Pressable>
            </View>
          )
        }
      />
      <FirsatSuzgecPaneli
        acik={panel}
        kapat={() => setPanel(false)}
        suzgec={suzgec}
        degis={degis}
        /* Panelin "Temizle"si yalnız paneldekileri sıfırlar; arama ve kategori kendi yerinde. */
        temizle={() => degis({ kaynak: '', sehir: '', bolge: '', mod: '', sonGun: '', kaydedilen: false })}
        adet={sonuc.liste.length}
        kaynak={sonuc.kaynak}
        modVar={modVar}
        kaydedilenVar={oturum.durum === 'giris'}
      />
      <SecimPenceresi acik={siralamaAcik} kapat={() => setSiralamaAcik(false)} baslik="Sırala" secili={suzgec.siralama} secenekler={SIRALAMALAR} onSec={(siralama) => degis({ siralama })} />
    </View>
  );
}

const BOS: Firsat[] = [];

function Ayrac() {
  return <View style={s.ayrac} />;
}

function OneCikanKart({ f }: { f: Firsat }) {
  const tarih = f.applicationDeadline ? kisaTarihMetni(f.applicationDeadline, { yil: false }) : null;
  const ton = KATEGORI_GORUNUMU[firsatKategorisi(f.opportunityType)]?.ton ?? renk.zemin;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={['Öne çıkan', f.title, f.organizationName, tarih ? `Son başvuru: ${tarih}` : null].filter(Boolean).join(', ')}
      onPress={() => firsatiAc(f.id)}
      style={({ pressed }) => [s.oneKart, { backgroundImage: `linear-gradient(to bottom right, #FFFFFF, ${ton})` }, pressed && s.basili]}
    >
      <View style={s.oneUst}>
        <SirketLogosu ad={f.organizationName || f.title} adres={f.organizationLogoUrl} boyut={48} />
        <KategoriEtiketi tur={f.opportunityType} />
      </View>
      <Text style={s.oneBaslik} numberOfLines={2}>{f.title}</Text>
      <Text style={s.oneKurum} numberOfLines={1}>{f.organizationName}</Text>
      <View style={s.oneTarih}>
        <Simge ad="calendar" boyut={14} renk={renk.silik} />
        <Text style={s.oneTarihMetni}>{tarih ? `Son: ${tarih}` : 'Tarih resmî kaynakta'}</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.yuzey },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xxl },
  ust: { gap: bosluk.l, paddingBottom: bosluk.m },
  ayrac: { height: 10 },
  kahraman: {
    flexDirection: 'row', alignItems: 'center', gap: bosluk.m, padding: bosluk.l, borderRadius: 20,
    backgroundColor: '#1447E6', backgroundImage: 'linear-gradient(to bottom right, #1C398E, #155DFC)',
  },
  kahramanMetin: { flex: 1, minWidth: 0 },
  kahramanBaslik: { fontSize: 20, lineHeight: 24, fontWeight: '800', letterSpacing: -0.4, color: '#FFFFFF' },
  kahramanAlt: { marginTop: 6, fontSize: 12, lineHeight: 17, color: '#DBEAFE' },
  kutucuklar: { gap: 8 },
  kutucuk: { minHeight: 44, minWidth: 124, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderRadius: kose.m, backgroundColor: '#FFFFFF' },
  kutucukSecili: { backgroundColor: renk.metin },
  kutucukMetni: { fontSize: 13, lineHeight: 18, color: renk.metinKoyu },
  kalin: { fontWeight: '800' },
  beyaz: { color: '#FFFFFF' },
  aramaSatiri: { flexDirection: 'row', gap: 8 },
  arama: { flex: 1, minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 14, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  girdi: { flex: 1, minHeight: 46, paddingVertical: 0, paddingRight: 10, fontSize: 15, color: renk.metin },
  filtre: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  rozet: { position: 'absolute', top: -5, right: -5, minWidth: 20, height: 20, paddingHorizontal: 5, borderRadius: 10, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  rozetMetni: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: '#FFFFFF' },
  oneCikan: { gap: 10 },
  oneCikanBaslik: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bolumBasligi: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: renk.metin },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  oneKart: { flexBasis: '47%', flexGrow: 1, padding: 12, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  oneUst: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  oneBaslik: { marginTop: 10, minHeight: 40, fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.metin },
  oneKurum: { marginTop: 2, fontSize: 12, lineHeight: 16, color: renk.ikincil },
  oneTarih: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 8 },
  oneTarihMetni: { flexShrink: 1, fontSize: 12, lineHeight: 16, color: renk.ikincil },
  baslikSatiri: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.m },
  adet: { fontSize: 15, lineHeight: 20, fontWeight: '700', color: renk.metin },
  siralama: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar },
  siralamaMetni: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.metinKoyu },
  bosMetin: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xl },
  bos: { alignItems: 'center', gap: 6, padding: bosluk.xl, borderRadius: kose.l, borderWidth: 1, borderStyle: 'dashed', borderColor: renk.nokta },
  bosBaslik: { fontSize: 16, lineHeight: 22, fontWeight: '800', color: renk.metin, textAlign: 'center' },
  orta: { textAlign: 'center' },
  temizle: { marginTop: 10, minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.m, backgroundColor: renk.vurgu, justifyContent: 'center' },
  temizleMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: '#FFFFFF' },
  basili: { opacity: 0.85 },
});

import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { Rozet } from '../../src/bilesenler/Rozet';
import { SirketLogosu } from '../../src/bilesenler/SirketLogosu';
import { basvuruYolu, toInternshipListing } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { sonBasvuruEtiketi, yayinEtiketi } from '../../src/veri/ilan-bicimi';
import { supabaseAl } from '../../src/veri/istemci';
import { useOturum } from '../../src/veri/hesap';
import { ilaniKaydet, kaydiKaldir, kayitliMi } from '../../src/veri/kayitli';
import { basvurdumIsaretle, isaretliMi } from '../../src/veri/takip';
import { bellektekiSatir, ilanOzeti, ilanYukleyici, tekIlanSatiri, type KatalogSatiri, type YuklemeSonucu } from '../../src/veri/katalog';

/*
  İLAN AYRINTISI (mobil B3c), salt okunur.
  · Karttan açılınca katalogda zaten gelen satır kullanılır (istek yok);
    doğrudan bağlantıyla (stajimvar://ilan/<id>) açılınca tek satır okunur.
  · Alanlar web'in toInternshipListing dönüştürücüsünden; kart etiketleri
    (konum, tarih, rozetler) İlanlar'la aynı fonksiyonlardan. Boş alan
    gösterilmez, yerine bir şey yazılmaz.
  · Başvuru düğmesinin metni web'in basvuruYolu kuralından. Mobilde henüz
    giriş yok: düğme dışarı göndermez, kayıt oluşturmaz; üyelik bilgi
    ekranını açar.
*/
const CALISMA: Record<string, string> = { Remote: 'Uzaktan', Hybrid: 'Hibrit', 'On-site': 'Ofiste' };

function evetHayir(d: boolean | null | undefined): string | null {
  return d === true ? 'Kabul ediliyor' : d === false ? 'Kabul edilmiyor' : null;
}

type Durum = YuklemeSonucu<KatalogSatiri | null> | { durum: 'yukleniyor' };

export default function IlanAyrintisi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const bellekte = useMemo(() => bellektekiSatir(String(id)), [id]);
  const yukleyici = useMemo(() => ilanYukleyici(() => tekIlanSatiri(supabaseAl(), String(id))), [id]);
  const [durum, setDurum] = useState<Durum>(bellekte ? { durum: 'veri', veri: bellekte } : { durum: 'yukleniyor' });

  const yukle = useCallback(() => {
    setDurum({ durum: 'yukleniyor' });
    yukleyici.yukle().then((sonuc) => {
      if (sonuc) setDurum(sonuc);
    });
  }, [yukleyici]);

  useEffect(() => {
    if (!bellekte) yukle();
  }, [bellekte, yukle]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: 'İlan',
          headerStyle: { backgroundColor: renk.yuzey },
          headerTintColor: renk.vurgu,
          headerTitleStyle: { color: renk.metin, fontWeight: '700' },
        }}
      />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.orta}>
          <ActivityIndicator color={renk.vurgu} accessibilityLabel="İlan yükleniyor" />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={yukle} />
      ) : durum.veri ? (
        <Ayrinti satir={durum.veri} />
      ) : (
        <View style={s.orta}>
          <Text style={[yazi.govde, s.ortaMetin]}>Bu ilan artık yayında değil.</Text>
        </View>
      )}
    </View>
  );
}

function Ayrinti({ satir }: { satir: KatalogSatiri }) {
  const alt = useSafeAreaInsets().bottom;
  const ozet = ilanOzeti(satir);
  const ilan = toInternshipListing(satir as Parameters<typeof toInternshipListing>[0]);
  const yol = basvuruYolu(ilan);
  const son = sonBasvuruEtiketi(ozet.sonBasvuru);
  const yayin = yayinEtiketi(ozet.yayin);
  const ucret = ilan.stipend.amountText?.trim() || (ilan.stipend.isPaid === true ? 'Ücretli' : ilan.stipend.isPaid === false ? 'Ücretsiz' : null);
  const bilgiler: Array<[string, string | null]> = [
    ['Konum', ozet.konum || null],
    ['Çalışma şekli', CALISMA[ilan.workType] ?? null],
    [ozet.yayinDogrulandi ? 'Yayın tarihi' : 'Eklenme tarihi', yayin],
    ['Staj türü', ozet.tip],
    ['Staj süresi', ilan.duration.trim() || null],
    ['Ücret', ucret],
    ['Zorunlu staj', evetHayir(ilan.mandatoryStajAccepted)],
    ['Gönüllü staj', evetHayir(ilan.voluntaryStajAccepted)],
  ];
  const liste = (d: unknown) => (Array.isArray(d) ? d.filter((x): x is string => typeof x === 'string' && x.trim() !== '') : []);
  const sorumluluklar = liste(ilan.responsibilities);
  const beceriler = liste(ilan.requiredSkills);
  const olanaklar = liste(ilan.perks);

  return (
    <>
      <ScrollView contentContainerStyle={s.icerik}>
        <View style={s.kart}>
          <View style={s.ust}>
            <SirketLogosu ad={ozet.sirket} adres={ozet.logo} boyut={64} />
            <View style={s.ustMetin}>
              <Text style={yazi.ekranBasligi} accessibilityRole="header">{ozet.baslik}</Text>
              <Text style={[yazi.ikincil, s.sirket]}>{ozet.sirket}</Text>
            </View>
          </View>
          {ozet.tip || ozet.ucretli || son ? (
            <View style={s.rozetler}>
              {ozet.tip ? <Rozet metin={ozet.tip} tur="vurgu" /> : null}
              {ozet.ucretli ? <Rozet metin="Ücretli" tur="basari" /> : null}
              {son ? <Rozet metin={son.metin} tur={son.yakin ? 'uyari' : 'notr'} /> : null}
            </View>
          ) : null}
        </View>

        <View style={s.kart}>
          {bilgiler.filter(([, d]) => d).map(([ad, deger]) => (
            <View key={ad} style={s.bilgi}>
              <Text style={[yazi.ikincil, s.bilgiAd]}>{ad}</Text>
              <Text style={[yazi.govde, s.bilgiDeger]}>{deger}</Text>
            </View>
          ))}
        </View>

        {ilan.description.trim() ? (
          <Bolum baslik="Açıklama">
            <Text style={yazi.govde} selectable>{ilan.description.trim()}</Text>
          </Bolum>
        ) : null}
        {sorumluluklar.length ? (
          <Bolum baslik="Sorumluluklar">
            {sorumluluklar.map((m, i) => (
              <Text key={i} style={[yazi.govde, s.madde]}>•  {m}</Text>
            ))}
          </Bolum>
        ) : null}
        {beceriler.length ? (
          <Bolum baslik="Aranan beceriler">
            <View style={s.rozetler}>
              {beceriler.map((b, i) => <Rozet key={i} metin={b} />)}
            </View>
          </Bolum>
        ) : null}
        {olanaklar.length ? (
          <Bolum baslik="Sunulan olanaklar">
            {olanaklar.map((m, i) => (
              <Text key={i} style={[yazi.govde, s.madde]}>•  {m}</Text>
            ))}
          </Bolum>
        ) : null}
      </ScrollView>
      <BasvuruCubugu ilan={ilan} yol={yol} alt={alt} />
    </>
  );
}

/*
  BAŞVURU ÇUBUĞU (mobil B4-4a): metin ve hedef web'in basvuruYolu'ndan.
  · Misafir: üyelik ekranı (değişmedi).
  · Giriş yapmış + şirket sitesi (resmi-site): güvenli adres açılır; altında
    "Başvurduğumu işaretle" (application_tracking). Adres yoksa (kayit) ana
    düğme doğrudan işaretler. İşaret şirkete bir şey göndermez.
  · StajımVar içi başvuru (platform-ici, B4-4d): giriş yapmışsa başvuru
    ekranı (/basvur/<id>), misafirse üyelik ekranı.
*/
function BasvuruCubugu({ ilan, yol, alt }: { ilan: ReturnType<typeof toInternshipListing>; yol: ReturnType<typeof basvuruYolu>; alt: number }) {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const takipli = kullaniciId !== null && yol.anaEylem !== 'platform-ici';
  const [isaretli, setIsaretli] = useState<boolean | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);

  useEffect(() => {
    if (!takipli) return;
    isaretliMi(ilan.id).then(setIsaretli, () => setIsaretli(false));
  }, [takipli, ilan.id]);

  const isaretle = async () => {
    if (!kullaniciId || mesgul || isaretli) return;
    setMesgul(true);
    try {
      await basvurdumIsaretle(kullaniciId, { id: ilan.id, title: ilan.title, companyName: ilan.companyName });
      setIsaretli(true);
      setMesaj('Takip listene eklendi. Şirkete başvuru gönderilmedi.');
    } catch (e) {
      setMesaj(e instanceof Error ? e.message : 'Takip kaydı oluşturulamadı.');
    } finally {
      setMesgul(false);
    }
  };

  const anaBas = () => {
    if (kullaniciId && yol.anaEylem === 'platform-ici') router.push({ pathname: '/basvur/[id]', params: { id: ilan.id } });
    else if (!takipli) router.push({ pathname: '/uyelik', params: { ilan: ilan.id, yol: yol.anaEylem } });
    else if (yol.anaEylem === 'resmi-site' && yol.resmiAdres) Linking.openURL(yol.resmiAdres);
    else isaretle();
  };
  const isaretSatiri = takipli && yol.anaEylem === 'resmi-site';

  return (
    <View style={[s.altKutu, { paddingBottom: bosluk.m + alt }]}>
      {mesaj ? <Text style={[yazi.ikincil, s.mesaj]} accessibilityLiveRegion="polite">{mesaj}</Text> : null}
      <View style={s.altBar}>
        <KaydetDugmesi ilanId={ilan.id} />
        <Pressable accessibilityRole="button" onPress={anaBas} style={({ pressed }) => [s.dugme, s.anaDugme, pressed && s.basili]}>
          <Text style={s.dugmeMetni}>{yol.anaEylem === 'kayit' && isaretli ? 'Başvurdum olarak işaretli' : yol.anaEtiket}</Text>
        </Pressable>
      </View>
      {isaretSatiri ? (
        <Pressable accessibilityRole="button" onPress={isaretle} disabled={isaretli !== false || mesgul} hitSlop={8} style={s.isaret}>
          {mesgul ? (
            <ActivityIndicator color={renk.vurgu} />
          ) : (
            <Text style={[s.isaretMetni, isaretli && s.isaretliMetni]}>
              {isaretli ? '✓ Başvurdum olarak işaretli' : yol.takipEtiketi}
            </Text>
          )}
        </Pressable>
      ) : null}
    </View>
  );
}

/*
  KAYDET (mobil B4-3): web'le aynı saved_listings. Misafir giriş ekranına
  gider (girişten sonra buraya döner); kayıt durumu açılışta okunur.
*/
function KaydetDugmesi({ ilanId }: { ilanId: string }) {
  const oturum = useOturum();
  const [kayitli, setKayitli] = useState<boolean | null>(null);
  const [mesgul, setMesgul] = useState(false);
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;

  useEffect(() => {
    if (!kullaniciId) return;
    kayitliMi(kullaniciId, ilanId).then(setKayitli, () => setKayitli(false));
  }, [kullaniciId, ilanId]);

  const bas = async () => {
    if (!kullaniciId) {
      router.push({ pathname: '/giris', params: { don: '1' } });
      return;
    }
    if (mesgul || kayitli === null) return;
    setMesgul(true);
    try {
      if (kayitli) await kaydiKaldir(kullaniciId, ilanId);
      else await ilaniKaydet(kullaniciId, ilanId);
      setKayitli(!kayitli);
    } catch {
      /* Durum değişmedi; düğme eski hâlinde kalır. */
    } finally {
      setMesgul(false);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: kayitli === true, busy: mesgul }}
      onPress={bas}
      style={({ pressed }) => [s.kaydet, kayitli && s.kaydetAktif, pressed && s.basili]}
    >
      {mesgul ? <ActivityIndicator color={renk.vurgu} /> : <Text style={[s.kaydetMetni, kayitli && s.kaydetAktifMetni]}>{kayitli ? 'Kaydedildi' : 'Kaydet'}</Text>}
    </Pressable>
  );
}

function Bolum({ baslik, children }: { baslik: string; children: React.ReactNode }) {
  return (
    <View style={s.kart}>
      <Text style={[yazi.bolumBasligi, s.bolumBaslik]}>{baslik}</Text>
      {children}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl },
  ortaMetin: { color: renk.ikincil, textAlign: 'center' },
  icerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xl },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  ust: { flexDirection: 'row', gap: bosluk.m, alignItems: 'flex-start' },
  ustMetin: { flex: 1, minWidth: 0 },
  sirket: { marginTop: bosluk.xs, fontWeight: '600' },
  rozetler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  bilgi: { flexDirection: 'row', gap: bosluk.m },
  bilgiAd: { width: 120 },
  bilgiDeger: { flex: 1 },
  bolumBaslik: { marginBottom: -bosluk.xs },
  madde: { paddingLeft: bosluk.xs },
  altKutu: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.kenar, paddingHorizontal: bosluk.l, paddingTop: bosluk.m, gap: bosluk.s },
  altBar: { flexDirection: 'row', gap: bosluk.s },
  mesaj: { textAlign: 'center' },
  isaret: { alignItems: 'center', minHeight: 32, justifyContent: 'center' },
  isaretMetni: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  isaretliMetni: { color: renk.basari },
  anaDugme: { flex: 1 },
  kaydet: { minHeight: 50, minWidth: 110, paddingHorizontal: bosluk.l, borderRadius: kose.m, borderWidth: 1, borderColor: renk.vurgu, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' },
  kaydetAktif: { backgroundColor: renk.vurguZemin },
  kaydetMetni: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  kaydetAktifMetni: { color: renk.vurguKoyu },
  dugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  basili: { opacity: 0.85 },
});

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
      <View style={[s.altBar, { paddingBottom: bosluk.m + alt }]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/uyelik', params: { ilan: ilan.id, yol: yol.anaEylem } })}
          style={({ pressed }) => [s.dugme, pressed && s.basili]}
        >
          <Text style={s.dugmeMetni}>{yol.anaEtiket}</Text>
        </Pressable>
      </View>
    </>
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
  altBar: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.kenar, paddingHorizontal: bosluk.l, paddingTop: bosluk.m },
  dugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  basili: { opacity: 0.85 },
});

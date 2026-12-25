import * as Linking from 'expo-linking';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { LOGO_BASLIK } from '../../src/bilesenler/Logo';
import { Rozet } from '../../src/bilesenler/Rozet';
import { Simge, type SimgeAdi } from '../../src/bilesenler/Simge';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import {
  etkinlikAyrintisi,
  etkinlikEylemi,
  etkinlikTarihi,
  etkinlikYeri,
  hedefKitleMetni,
  sonKayitMetni,
  ucretMetni,
  type Etkinlik,
} from '../../src/veri/etkinlik';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';

/*
  ETKİNLİK AYRINTISI (ana sayfa v2). Her satır veride doluysa çiziliyor:
  görsel, kategori, başlık, tarih, yer (açık adres ayrı satır), hedef
  kitle, ücret, son kayıt, düzenleyen, açıklama. Tasarımdaki "Etkinlikte
  neler var?" listesi veride yapılandırılmış alan değil; çizilmiyor,
  açıklama metni olduğu gibi. Alt düğme bilet/kayıt adresine, yoksa resmî
  kaynağa (yalnız http/https; etkinlik.ts) cihazın tarayıcısında. Kaydet
  ve paylaş simgeleri yok: arka uçları yok.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; etkinlik: Etkinlik | null };

export default function EtkinlikAyrintisi() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });

  const yukle = useCallback(() => {
    setDurum({ durum: 'yukleniyor' });
    etkinlikAyrintisi(String(id ?? '')).then(
      (etkinlik) => setDurum({ durum: 'veri', etkinlik }),
      (e) => setDurum({ durum: 'hata', tur: hataTuru(e) }),
    );
  }, [id]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Etkinlik Detayı')} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.orta}>
          <ActivityIndicator color={renk.vurgu} accessibilityLabel="Etkinlik yükleniyor" />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={yukle} sunucuMetni="Etkinlik şu an yüklenemedi." />
      ) : durum.etkinlik ? (
        <Ayrinti e={durum.etkinlik} />
      ) : (
        <View style={s.orta}>
          <Text style={[yazi.govde, s.ortaMetin]}>Bu etkinlik bulunamadı ya da artık yayında değil.</Text>
        </View>
      )}
    </View>
  );
}

function Ayrinti({ e }: { e: Etkinlik }) {
  const alt = useSafeAreaInsets().bottom;
  const [gorselBozuk, setGorselBozuk] = useState(false);
  const [mesaj, setMesaj] = useState<string | null>(null);
  const eylem = etkinlikEylemi(e);
  const tarih = etkinlikTarihi(e);
  const yer = etkinlikYeri(e);
  const kitle = hedefKitleMetni(e);
  const ucret = ucretMetni(e);
  const sonKayit = sonKayitMetni(e);
  /* Web'deki gibi: açıklama yoksa kısa açıklama; ikisi birden yazılmaz. */
  const paragraflar = (e.aciklama || e.ozet).split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

  const ac = () => {
    if (!eylem) return;
    setMesaj(null);
    Linking.openURL(eylem.adres).catch(() => setMesaj('Bağlantı açılamadı. Daha sonra tekrar dene.'));
  };

  return (
    <>
      <ScrollView contentContainerStyle={s.icerik}>
        {e.ayrintiGorseli && !gorselBozuk ? (
          /* Dekoratif: başlık hemen altta; alt metin tekrar olurdu. */
          <Image
            source={{ uri: e.ayrintiGorseli }}
            resizeMode="cover"
            onError={() => setGorselBozuk(true)}
            style={s.gorsel}
            accessibilityElementsHidden
            importantForAccessibility="no"
          />
        ) : null}
        <View style={s.ust}>
          {e.kategori ? (
            <View style={s.rozet}>
              <Rozet metin={e.kategori} tur="vurgu" />
            </View>
          ) : null}
          <Text style={yazi.ekranBasligi} accessibilityRole="header" selectable>
            {e.baslik}
          </Text>
        </View>

        <View style={s.kart}>
          {tarih ? <Satir simge="calendar" metin={tarih} /> : null}
          {yer ? <Satir simge="map-pin" metin={yer} /> : null}
          {e.adres && e.bicim !== 'online' ? <Satir simge="map" metin={e.adres} /> : null}
          {kitle ? <Satir simge="users" metin={kitle} /> : null}
          {ucret ? <Satir simge="tag" metin={ucret} /> : null}
          {sonKayit ? <Satir simge="clock" metin={sonKayit} /> : null}
          {e.duzenleyen ? <Satir simge="bina" metin={`Düzenleyen: ${e.duzenleyen}`} /> : null}
        </View>

        {paragraflar.length ? (
          <View style={s.aciklama}>
            {paragraflar.map((p, i) => (
              <Text key={i} style={yazi.govde} selectable>
                {p}
              </Text>
            ))}
          </View>
        ) : null}
      </ScrollView>

      {eylem ? (
        <View style={[s.altKutu, { paddingBottom: bosluk.m + alt }]}>
          {mesaj ? (
            <Text style={[yazi.ikincil, s.mesaj]} accessibilityLiveRegion="polite">
              {mesaj}
            </Text>
          ) : null}
          <Pressable
            accessibilityRole="link"
            accessibilityHint="Etkinliğin sayfasını tarayıcıda açar"
            onPress={ac}
            style={({ pressed }) => [s.dugme, pressed && s.basili]}
          >
            <Text style={s.dugmeMetni}>{eylem.etiket}</Text>
            <Simge ad="external-link" boyut={17} renk={renk.vurguMetin} />
          </Pressable>
        </View>
      ) : null}
    </>
  );
}

/* Simge dekoratif; bilgi yanındaki metinde. */
function Satir({ simge, metin }: { simge: SimgeAdi; metin: string }) {
  return (
    <View style={s.satir}>
      <Simge ad={simge} boyut={18} renk={renk.vurgu} />
      <Text style={[yazi.govde, s.satirMetni]} selectable>
        {metin}
      </Text>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl },
  ortaMetin: { textAlign: 'center', color: renk.ikincil },
  icerik: { padding: bosluk.l, gap: bosluk.l, paddingBottom: bosluk.xxl },
  gorsel: { width: '100%', aspectRatio: 16 / 9, borderRadius: kose.l, backgroundColor: renk.iskelet },
  ust: { gap: bosluk.s },
  rozet: { flexDirection: 'row' },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, padding: bosluk.l, gap: bosluk.m },
  satir: { flexDirection: 'row', alignItems: 'flex-start', gap: bosluk.s },
  satirMetni: { flex: 1 },
  aciklama: { gap: bosluk.m },
  altKutu: { backgroundColor: renk.yuzey, borderTopWidth: 1, borderTopColor: renk.griKenar, paddingHorizontal: bosluk.l, paddingTop: bosluk.m, gap: bosluk.s },
  mesaj: { textAlign: 'center' },
  dugme: {
    flexDirection: 'row',
    gap: bosluk.s,
    minHeight: 50,
    paddingHorizontal: bosluk.l,
    borderRadius: kose.m,
    backgroundColor: renk.vurgu,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  basili: { opacity: 0.85 },
});

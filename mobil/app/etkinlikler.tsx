import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Image, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { Rozet } from '../src/bilesenler/Rozet';
import { SayfaBasligi } from '../src/bilesenler/SayfaBasligi';
import { Simge } from '../src/bilesenler/Simge';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { etkinlikTarihi, etkinlikYeri, yayindakiEtkinlikler, type Etkinlik } from '../src/veri/etkinlik';
import { hataTuru, type KatalogHataTuru } from '../src/veri/katalog';

/*
  ETKİNLİKLER (ana sayfa v2): yayındaki ve bitmemiş etkinlikler,
  başlangıca göre (etkinlik.ts). Bugün yayında etkinlik yok; ekran dürüst
  boş durum gösteriyor, örnek etkinlik çizmiyor. Tasarımdaki
  "Tümü / Fuar / Webinar / Eğitim" süzgeç satırı yok (kullanıcı kuralı;
  ayrıca o türler veride yok — kategoriler Keşfet'inki).
  Kart: solda görsel yalnız veride gerçek adres varsa; yoksa ya da
  yüklenemezse simgeli düz kutu. Kaydet simgesi yok: etkinlik kaydetme
  tablosu yok.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; etkinlikler: Etkinlik[] };

export default function Etkinlikler() {
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback((yenileme = false) => {
    if (yenileme) setYenileniyor(true);
    else setDurum({ durum: 'yukleniyor' });
    yayindakiEtkinlikler()
      .then(
        (etkinlikler) => setDurum({ durum: 'veri', etkinlikler }),
        /* Yenileme düşerse eldeki liste korunur. */
        (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
      )
      .finally(() => setYenileniyor(false));
  }, []);

  useEffect(() => {
    yukle();
  }, [yukle]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Etkinlikler')} />
      {durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Etkinlikler şu an yüklenemedi." />
      ) : durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <Iskelet />
        </View>
      ) : (
        <FlatList
          data={durum.etkinlikler}
          ListHeaderComponent={<SayfaBasligi baslik="Etkinlikler" />}
          keyExtractor={(e) => e.id}
          contentContainerStyle={s.icerik}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          renderItem={({ item }) => <EtkinlikKarti etkinlik={item} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={
            <View style={s.bos}>
              <Text style={[yazi.kartBasligi, s.ortaMetin]}>Şu an yayında etkinlik yok.</Text>
              <Text style={[yazi.ikincil, s.ortaMetin]}>Yeni bir etkinlik yayınlandığında burada görünecek.</Text>
            </View>
          }
        />
      )}
    </View>
  );
}

function EtkinlikKarti({ etkinlik }: { etkinlik: Etkinlik }) {
  const tarih = etkinlikTarihi(etkinlik);
  const yer = etkinlikYeri(etkinlik);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[etkinlik.kategori, etkinlik.baslik, tarih, yer].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/etkinlik/[id]', params: { id: etkinlik.id } })}
      style={({ pressed }) => [s.kart, pressed && s.basili]}
    >
      <KartGorseli adres={etkinlik.kartGorseli} />
      <View style={s.metinler}>
        {etkinlik.kategori ? (
          <View style={s.rozet}>
            <Rozet metin={etkinlik.kategori} tur="vurgu" />
          </View>
        ) : null}
        <Text style={yazi.kartBasligi} numberOfLines={2}>
          {etkinlik.baslik}
        </Text>
        {tarih ? <Satir simge="calendar" metin={tarih} /> : null}
        {yer ? <Satir simge="map-pin" metin={yer} /> : null}
      </View>
    </Pressable>
  );
}

/* Dekoratif: başlık kartın erişilebilirlik etiketinde. Bozuk adres simgeli kutuya düşer. */
function KartGorseli({ adres }: { adres: string | null }) {
  const [bozuk, setBozuk] = useState(false);
  if (adres && !bozuk) {
    return (
      <Image
        source={{ uri: adres }}
        resizeMode="cover"
        onError={() => setBozuk(true)}
        style={s.gorsel}
        accessibilityElementsHidden
        importantForAccessibility="no"
      />
    );
  }
  return (
    <View style={[s.gorsel, s.gorselYok]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      <Simge ad="calendar" boyut={26} renk={renk.vurgu} />
    </View>
  );
}

function Satir({ simge, metin }: { simge: 'calendar' | 'map-pin'; metin: string }) {
  return (
    <View style={s.satir}>
      <Simge ad={simge} boyut={14} renk={renk.silik} />
      <Text style={[yazi.kucuk, s.satirMetni]} numberOfLines={1}>
        {metin}
      </Text>
    </View>
  );
}

function Iskelet() {
  return (
    <View style={s.iskeletler} accessible accessibilityLabel="Yükleniyor">
      {[0, 1, 2].map((i) => (
        <View key={i} style={s.iskelet} importantForAccessibility="no-hide-descendants" />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { flexGrow: 1, padding: bosluk.l, paddingBottom: bosluk.xxl },
  kart: {
    flexDirection: 'row',
    gap: bosluk.m,
    padding: bosluk.m,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.griKenar,
    borderRadius: kose.l,
  },
  gorsel: { width: 96, height: 96, borderRadius: kose.m, backgroundColor: renk.iskelet },
  gorselYok: { backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  metinler: { flex: 1, minWidth: 0, gap: bosluk.xs },
  rozet: { flexDirection: 'row' },
  satir: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs },
  satirMetni: { flex: 1, color: renk.ikincil },
  bos: { paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l, gap: bosluk.s },
  ortaMetin: { textAlign: 'center' },
  iskeletler: { gap: bosluk.m },
  iskelet: { height: 122, borderRadius: kose.l, backgroundColor: renk.iskelet },
  basili: { opacity: 0.85 },
});

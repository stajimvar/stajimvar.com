import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { logoPaleti, renk } from '../../src/tema/renkler';
import { FIRSAT_KATEGORILERI, firsatSayilari, type FirsatKategorisi, type FirsatSayilari } from '../../src/veri/firsat';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';
import { sayiMetni } from '../../src/veri/ilan-bicimi';

/*
  FIRSATLAR VE BURSLAR (mobil B6-2): beş kategori, alt alta. Sayılar tek
  sorgudan (firsatSayilari); sıfır olan kategori çizilmez — "0 fırsat"
  yazan bir kart, açılınca boş liste gösterecek bir kapı olurdu.
  Yatay çip satırı yok (kullanıcı kuralı); kategori seçimi bu ekranın kendisi.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; sayilar: FirsatSayilari };

/* Simge dairesinin tonu: logo yedeği paletinden (yeni renk yok), kart zemini beyaz kalıyor. */
const TON: Record<FirsatKategorisi, (typeof logoPaleti)[number]> = {
  kyk: logoPaleti[0],
  'diger-burslar': logoPaleti[3],
  'destek-genclik': logoPaleti[1],
  'yurt-disi': logoPaleti[5],
  yarismalar: logoPaleti[2],
};

export default function Firsatlar() {
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback((yenileme = false) => {
    if (yenileme) setYenileniyor(true);
    else setDurum({ durum: 'yukleniyor' });
    firsatSayilari()
      .then(
        (sayilar) => setDurum({ durum: 'veri', sayilar }),
        /* Yenileme düşerse eldeki sayılar korunur. */
        (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
      )
      .finally(() => setYenileniyor(false));
  }, []);

  useEffect(() => {
    yukle();
  }, [yukle]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Fırsatlar ve Burslar')} />
      {durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Fırsatlar şu an yüklenemedi." />
      ) : (
        <ScrollView
          contentContainerStyle={s.icerik}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
        >
          {durum.durum === 'yukleniyor' ? <Iskelet /> : <Kategoriler sayilar={durum.sayilar} />}
        </ScrollView>
      )}
    </View>
  );
}

function Kategoriler({ sayilar }: { sayilar: FirsatSayilari }) {
  const dolu = FIRSAT_KATEGORILERI.filter((k) => sayilar[k.kimlik] > 0);
  if (dolu.length === 0) {
    return <Text style={[yazi.govde, s.bos]}>Şu an başvurusu açık fırsat yok.</Text>;
  }
  return (
    <>
      {dolu.map((k) => {
        const adet = `${sayiMetni(sayilar[k.kimlik])} fırsat`;
        const ton = TON[k.kimlik];
        return (
          <Pressable
            key={k.kimlik}
            accessibilityRole="button"
            accessibilityLabel={`${k.etiket}, ${adet}`}
            onPress={() => router.push({ pathname: '/firsatlar/[kategori]', params: { kategori: k.kimlik } })}
            style={({ pressed }) => [s.kart, pressed && s.basili]}
          >
            <View style={[s.simge, { backgroundColor: ton.zemin }]}>
              <Ionicons name={k.ikon} size={24} color={ton.metin} />
            </View>
            <View style={s.metinler}>
              <Text style={yazi.kartBasligi}>{k.etiket}</Text>
              <Text style={yazi.ikincil}>{adet}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={renk.soluk} />
          </Pressable>
        );
      })}
    </>
  );
}

/* Kartla aynı ölçüde düz kutular; sahte metin ya da sayı yok. */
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
  icerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xxl },
  kart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    minHeight: 76,
    paddingVertical: bosluk.m,
    paddingHorizontal: bosluk.l,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.l,
  },
  simge: { width: 48, height: 48, borderRadius: kose.tam, alignItems: 'center', justifyContent: 'center' },
  metinler: { flex: 1, gap: 2 },
  iskeletler: { gap: bosluk.m },
  iskelet: { height: 76, borderRadius: kose.l, backgroundColor: renk.iskelet },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  basili: { opacity: 0.85 },
});

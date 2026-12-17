import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { BURS_SEKMELERI, firsatSayilari, sekmeKategorileri, type BursSekmesi, type FirsatSayilari } from '../../src/veri/firsat';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';
import { sayiMetni } from '../../src/veri/ilan-bicimi';

/*
  BURSLAR (mobil B6-2; ana sayfa v2 ile yeniden düzenlendi): üstte iki
  parçalı seçici "Burslar | Diğer Fırsatlar" (BURS_SEKMELERI), altında o
  parçanın kategorileri alt alta. Rota (/firsatlar) ve kategori ekranları
  aynı; yalnız gruplama yeni. Seçici iki sabit parçalı bir segment
  denetimi, kaydırılan süzgeç satırı değil (kullanıcı kuralı yalnız
  ikincisini yasaklıyor; bu seçici açıkça istendi).
  Sayılar tek sorgudan (firsatSayilari); sıfır olan kategori çizilmez —
  "0 fırsat" yazan bir kart, açılınca boş liste gösterecek bir kapı olurdu.
  Tasarımdaki "Üniversite / Vakıf / Şirket" alt başlıkları veride yok,
  çizilmiyor. Simge dairesi tek ton (vurguZemin): tasarımın açık mavisi.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; sayilar: FirsatSayilari };

/* Parçada açık kayıt yoksa: "0" yazılmıyor, parçanın adıyla tek cümle. */
const BOS_METNI: Record<BursSekmesi, string> = {
  burslar: 'Şu an başvurusu açık burs yok.',
  diger: 'Şu an başvurusu açık başka fırsat yok.',
};

export default function Firsatlar() {
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  /* Varsayılan "Burslar"; seçim ekran açıkken korunur, yenileme sıfırlamaz. */
  const [sekme, setSekme] = useState<BursSekmesi>('burslar');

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
      <Stack.Screen options={BASLIK('Burslar')} />
      <Secici sekme={sekme} sec={setSekme} />
      {durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Fırsatlar şu an yüklenemedi." />
      ) : (
        <ScrollView
          contentContainerStyle={s.icerik}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
        >
          {durum.durum === 'yukleniyor' ? <Iskelet /> : <Kategoriler sekme={sekme} sayilar={durum.sayilar} />}
        </ScrollView>
      )}
    </View>
  );
}

/*
  İki parçalı seçici: dolu mavi seçili, beyaz seçili olmayan. Her parça
  en az 44 yüksekliğinde; ekran okuyucuya sekme olarak ve seçili hâliyle
  bildiriliyor.
*/
function Secici({ sekme, sec }: { sekme: BursSekmesi; sec: (s: BursSekmesi) => void }) {
  return (
    <View style={s.secici} accessibilityRole="tablist">
      {BURS_SEKMELERI.map((t) => {
        const secili = t.kimlik === sekme;
        return (
          <Pressable
            key={t.kimlik}
            accessibilityRole="tab"
            accessibilityState={{ selected: secili }}
            onPress={() => sec(t.kimlik)}
            style={({ pressed }) => [s.parca, secili && s.parcaSecili, pressed && s.basili]}
          >
            <Text style={[s.parcaMetni, secili && s.parcaMetniSecili]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>
              {t.etiket}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Kategoriler({ sekme, sayilar }: { sekme: BursSekmesi; sayilar: FirsatSayilari }) {
  const dolu = sekmeKategorileri(sekme).filter((k) => sayilar[k.kimlik] > 0);
  if (dolu.length === 0) {
    return <Text style={[yazi.govde, s.bos]}>{BOS_METNI[sekme]}</Text>;
  }
  return (
    <>
      {dolu.map((k) => {
        const adet = `${sayiMetni(sayilar[k.kimlik])} fırsat`;
        return (
          <Pressable
            key={k.kimlik}
            accessibilityRole="button"
            accessibilityLabel={`${k.etiket}, ${adet}`}
            onPress={() => router.push({ pathname: '/firsatlar/[kategori]', params: { kategori: k.kimlik } })}
            style={({ pressed }) => [s.kart, pressed && s.basili]}
          >
            <View style={s.simge}>
              <Ionicons name={k.ikon} size={24} color={renk.vurgu} />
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
  secici: { flexDirection: 'row', gap: bosluk.s, paddingHorizontal: bosluk.l, paddingTop: bosluk.l },
  parca: {
    flex: 1,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: bosluk.s,
    borderRadius: kose.tam,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
  },
  parcaSecili: { backgroundColor: renk.vurgu, borderColor: renk.vurgu },
  parcaMetni: { fontSize: 15, fontWeight: '700', color: renk.metin },
  parcaMetniSecili: { color: renk.vurguMetin },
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
  simge: { width: 48, height: 48, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  metinler: { flex: 1, gap: 2 },
  iskeletler: { gap: bosluk.m },
  iskelet: { height: 76, borderRadius: kose.l, backgroundColor: renk.iskelet },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  basili: { opacity: 0.85 },
});

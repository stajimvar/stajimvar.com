import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { logoPaleti, renk } from '../../src/tema/renkler';
import { sayiMetni } from '../../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';
import { aramaYeterliMi, konuSayilari, rehberAra, rehberleriOku, type Rehber } from '../../src/veri/rehber';
import { RehberKarti } from './konu/[konu]';

/*
  REHBER (mobil B6-3): arama kutusu ve konular, alt alta. Konu kartları
  fırsat kategorileriyle aynı dil (app/firsatlar/index.tsx); rehberi
  olmayan konu çizilmez. Yatay çip satırı yok (kullanıcı kuralı): konu
  seçimi bu ekranın kendisi. Arama yazınca konu kartlarının yerini 77
  rehberin tamamındaki sonuçlar alır; temizlenince konular geri gelir.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; rehberler: Rehber[] };

/* Simge dairesi: logo yedeği paletinden (yeni renk yok). */
const TON: Record<string, (typeof logoPaleti)[number]> = {
  cv: logoPaleti[0],
  burs: logoPaleti[3],
  staj: logoPaleti[1],
  yurtdisi: logoPaleti[5],
  universite: logoPaleti[2],
  yurt: logoPaleti[4],
  kariyer: logoPaleti[0],
};

export default function RehberEkrani() {
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [sorgu, setSorgu] = useState('');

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

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Rehber')} />
      {durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Rehberler şu an yüklenemedi." />
      ) : (
        <ScrollView
          contentContainerStyle={s.icerik}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
        >
          <Text style={[yazi.govde, s.giris]}>Staj, burs, CV ve öğrenci hayatı için hazırlanan rehberler.</Text>
          <View style={s.aramaKutusu}>
            <Ionicons name="search" size={20} color={renk.soluk} />
            <TextInput
              value={sorgu}
              onChangeText={setSorgu}
              placeholder="Rehberlerde ara"
              placeholderTextColor={renk.soluk}
              style={s.aramaGirdisi}
              returnKeyType="search"
              autoCorrect={false}
              accessibilityLabel="Rehberlerde ara"
            />
            {sorgu ? (
              <Pressable accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={() => setSorgu('')} style={s.temizle}>
                <Ionicons name="close" size={20} color={renk.ikincil} />
              </Pressable>
            ) : null}
          </View>
          {durum.durum === 'yukleniyor' ? <Iskelet /> : sorgu.trim() ? <Sonuclar rehberler={durum.rehberler} sorgu={sorgu} /> : <Konular rehberler={durum.rehberler} />}
        </ScrollView>
      )}
    </View>
  );
}

function Sonuclar({ rehberler, sorgu }: { rehberler: Rehber[]; sorgu: string }) {
  const sonuclar = useMemo(() => rehberAra(rehberler, sorgu), [rehberler, sorgu]);
  if (!aramaYeterliMi(sorgu)) return <Text style={[yazi.ikincil, s.bilgi]}>Aramak için en az 2 harf yaz.</Text>;
  if (sonuclar.length === 0) return <Text style={[yazi.ikincil, s.bilgi]}>Bu aramayla eşleşen rehber yok.</Text>;
  return (
    <>
      <Text style={[yazi.ikincil, s.bilgi]} accessibilityLiveRegion="polite">
        {sayiMetni(sonuclar.length)} rehber
      </Text>
      {sonuclar.map((r) => (
        <RehberKarti key={r.slug} rehber={r} />
      ))}
    </>
  );
}

function Konular({ rehberler }: { rehberler: Rehber[] }) {
  const konular = konuSayilari(rehberler);
  if (konular.length === 0) return <Text style={[yazi.govde, s.bos]}>Şu an gösterilecek rehber yok.</Text>;
  return (
    <>
      {konular.map((k) => {
        const adet = `${sayiMetni(k.adet)} rehber`;
        const ton = TON[k.id] ?? logoPaleti[0];
        return (
          <Pressable
            key={k.id}
            accessibilityRole="button"
            accessibilityLabel={`${k.etiket}, ${adet}`}
            onPress={() => router.push({ pathname: '/rehber/konu/[konu]', params: { konu: k.id } })}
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
      {[0, 1, 2, 3].map((i) => (
        <View key={i} style={s.iskelet} importantForAccessibility="no-hide-descendants" />
      ))}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xxl },
  giris: { color: renk.ikincil },
  aramaKutusu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.m,
    paddingLeft: bosluk.m,
  },
  aramaGirdisi: { flex: 1, minHeight: 46, fontSize: 15, color: renk.metin },
  temizle: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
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
  bilgi: { paddingHorizontal: 2 },
  iskeletler: { gap: bosluk.m },
  iskelet: { height: 76, borderRadius: kose.l, backgroundColor: renk.iskelet },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  basili: { opacity: 0.85 },
});

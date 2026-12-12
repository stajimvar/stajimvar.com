import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../../src/bilesenler/HesapFormu';
import { IskeletListesi } from '../../../src/bilesenler/Iskelet';
import { bosluk, kose, yazi } from '../../../src/tema/olcu';
import { renk } from '../../../src/tema/renkler';
import { gunMetni, trGunu } from '../../../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../../../src/veri/katalog';
import { konuBul, konuRehberleri, rehberleriOku, type Rehber } from '../../../src/veri/rehber';

/*
  KONU LİSTESİ (mobil B6-3): konunun rehberleri, web'in sırasıyla (JSON
  sırası). Ek süzgeç ya da sıralama seçeneği yok. Geçersiz konu adresinde
  istek atılmaz; dürüst "bulunamadı".
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; rehberler: Rehber[] };

export default function KonuRehberleri() {
  const { konu } = useLocalSearchParams<{ konu: string }>();
  const k = konuBul(konu);
  const kimlik = k?.id ?? null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(
    (yenileme = false) => {
      if (!kimlik) return;
      if (yenileme) setYenileniyor(true);
      else setDurum({ durum: 'yukleniyor' });
      rehberleriOku({ zorla: yenileme })
        .then(
          (hepsi) => setDurum({ durum: 'veri', rehberler: konuRehberleri(hepsi, kimlik) }),
          (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
        )
        .finally(() => setYenileniyor(false));
    },
    [kimlik],
  );

  useEffect(() => {
    yukle();
  }, [yukle]);

  if (!k) {
    return (
      <View style={s.orta}>
        <Stack.Screen options={BASLIK('Rehber')} />
        <Text style={[yazi.govde, s.ortaMetin]}>Bu konu bulunamadı.</Text>
      </View>
    );
  }

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK(k.etiket)} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={3} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Rehberler şu an yüklenemedi." />
      ) : (
        <FlatList
          data={durum.rehberler}
          keyExtractor={(r) => r.slug}
          contentContainerStyle={s.icerik}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          renderItem={({ item }) => <RehberKarti rehber={item} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={<Text style={[yazi.govde, s.bos]}>Bu konuda şu an rehber yok.</Text>}
        />
      )}
    </View>
  );
}

/** "10 Ara" (başka yılsa "10 Ara 2025"), ilanlarla aynı biçim; tarih yoksa null (uydurulmuyor). */
export function gunTarihi(guncelleme: string | null, simdi: Date = new Date()): string | null {
  const gun = trGunu(guncelleme);
  const bugun = trGunu(simdi.toISOString());
  return gun == null || bugun == null ? null : gunMetni(gun, bugun);
}

/** "Güncelleme: 10 Ara"; detay ekranı da kullanıyor. */
export function guncellemeMetni(guncelleme: string | null, simdi: Date = new Date()): string | null {
  const tarih = gunTarihi(guncelleme, simdi);
  return tarih ? `Güncelleme: ${tarih}` : null;
}

/* REHBER KARTI: başlık, özet, güncelleme tarihi (varsa). Arama sonuçları da bu kartı kullanıyor. */
export function RehberKarti({ rehber: r }: { rehber: Rehber }) {
  const tarih = guncellemeMetni(r.guncelleme);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[r.baslik, r.ozet, tarih].filter(Boolean).join(', ')}
      onPress={() => router.push({ pathname: '/rehber/[slug]', params: { slug: r.slug } })}
      style={({ pressed }) => [s.kart, pressed && s.basili]}
    >
      <View style={s.metinler}>
        <Text style={yazi.kartBasligi}>{r.baslik}</Text>
        {r.ozet ? <Text style={yazi.ikincil}>{r.ozet}</Text> : null}
        {tarih ? <Text style={[yazi.kucuk, s.tarih]}>{tarih}</Text> : null}
      </View>
      <Ionicons name="chevron-forward" size={20} color={renk.soluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl, backgroundColor: renk.zemin },
  ortaMetin: { color: renk.ikincil, textAlign: 'center' },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl },
  kart: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    minHeight: 76,
    backgroundColor: renk.yuzey,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.kenar,
    padding: bosluk.l,
  },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  tarih: { marginTop: bosluk.xs, color: renk.ikincil },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  basili: { opacity: 0.85 },
});

import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { IlanKarti } from '../src/bilesenler/IlanKarti';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { bosluk, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import { hataTuru, type IlanOzeti, type KatalogHataTuru } from '../src/veri/katalog';
import { kayitliIlanlar } from '../src/veri/kayitli';

/*
  KAYDEDİLEN İLANLAR (mobil B4-3): kaydedilmiş ve yayındaki ilanlar
  (web'in sayım kuralı). Ekrana her dönüşte yenilenir; karta dokununca
  ilan ayrıntısı açılır.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; ilanlar: IlanOzeti[] };

export default function Kaydedilenler() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(
    (yenileme = false) => {
      if (!kullaniciId) return;
      if (yenileme) setYenileniyor(true);
      kayitliIlanlar(kullaniciId).then(
        (ilanlar) => setDurum({ durum: 'veri', ilanlar }),
        (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
      ).finally(() => setYenileniyor(false));
    },
    [kullaniciId],
  );

  useFocusEffect(useCallback(() => yukle(), [yukle]));

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Kaydedilen ilanlar')} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={3} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} />
      ) : (
        <FlatList
          data={durum.ilanlar}
          keyExtractor={(i) => i.id}
          contentContainerStyle={s.icerik}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          renderItem={({ item }) => (
            <IlanKarti ilan={item} onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: item.id } })} />
          )}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={
            <Text style={[yazi.govde, s.bos]}>Kaydettiğin açık ilan yok. İlan ayrıntısındaki “Kaydet” ile buraya ekleyebilirsin.</Text>
          }
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
});

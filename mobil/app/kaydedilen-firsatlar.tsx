import { Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { FirsatKarti } from '../src/bilesenler/FirsatKarti';
import { useFirsatKayitlari } from '../src/bilesenler/ilan-durumu';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { SayfaBasligi } from '../src/bilesenler/SayfaBasligi';
import { bosluk, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { kaydedilenFirsatlar, type Firsat } from '../src/veri/firsat';
import { useOturum } from '../src/veri/hesap';
import { hataTuru, type KatalogHataTuru } from '../src/veri/katalog';

/*
  KAYDEDİLEN FIRSATLAR (mobil B6-2): kaydedilenler.tsx kalıbı. İlanlardan
  farkı: süresi dolan fırsat listede kalıyor ve kartında "Kapandı" yazıyor
  (web fırsat arşivini okutuyor; kaydı kaybolmuş gibi göstermek yanlış
  olurdu). Ekrana her dönüşte yenilenir: ayrıntıda kaldırılan kayıt
  geri dönüldüğünde listeden düşer. Bağlantı yalnız giriş yapmış
  kullanıcının Profil sekmesinde.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; firsatlar: Firsat[] };

export default function KaydedilenFirsatlar() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const { gorunum, degistir } = useFirsatKayitlari(kullaniciId);
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(
    (yenileme = false) => {
      if (!kullaniciId) return;
      if (yenileme) setYenileniyor(true);
      kaydedilenFirsatlar(kullaniciId).then(
        (firsatlar) => setDurum({ durum: 'veri', firsatlar }),
        (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
      ).finally(() => setYenileniyor(false));
    },
    [kullaniciId],
  );

  useFocusEffect(useCallback(() => yukle(), [yukle]));

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Kaydedilen fırsatlar')} />
      {oturum.durum === 'misafir' ? (
        <Text style={[yazi.govde, s.bos]}>Kaydettiğin fırsatları görmek için giriş yap.</Text>
      ) : durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={3} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Fırsatlar şu an yüklenemedi." />
      ) : (
        <FlatList
          data={durum.firsatlar}
          extraData={gorunum}
          ListHeaderComponent={<SayfaBasligi baslik="Kaydedilen fırsatlar" alt={durum.firsatlar.length ? `${durum.firsatlar.length} fırsat` : undefined} />}
          keyExtractor={(f) => f.id}
          contentContainerStyle={s.icerik}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          renderItem={({ item }) => <FirsatKarti firsat={item} kayit={gorunum(item.id)} onKaydet={degistir} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={
            <Text style={[yazi.govde, s.bos]}>Kaydettiğin fırsat yok. Fırsat ayrıntısındaki “Kaydet” ile buraya ekleyebilirsin.</Text>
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

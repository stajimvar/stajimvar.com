import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { SayfaBasligi } from '../src/bilesenler/SayfaBasligi';
import { PaylasimFotografi } from '../src/bilesenler/PaylasimKarti';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import type { KatalogHataTuru } from '../src/veri/katalog';
import { ekranHataTuru, kaydedilenleriGetir, paylasimZamani, type SosyalPaylasim } from '../src/veri/topluluk';

/*
  KAYDEDİLEN GÖNDERİLER (mobil B6-5) — web'in Kaydedilenler listesi
  (SahipListesi 'kayit'). Kayıt tamamen özel. Artık okunamayan paylaşım
  sunucuda eleniyor; boş metin bunu söylüyor (web'in cümlesi). Satıra
  dokununca ayrıntı; kaydı kaldırma ayrıntıdaki düğmeyle, ekrana dönüşte
  liste yenileniyor (kaydedilen-firsatlar.tsx kalıbı).
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; liste: SosyalPaylasim[] };

export default function KaydedilenPaylasimlar() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(
    (cekme = false) => {
      if (!kullaniciId) return;
      if (cekme) setYenileniyor(true);
      kaydedilenleriGetir(kullaniciId)
        .then(
          (liste) => setDurum({ durum: 'veri', liste }),
          (e) => setDurum((d) => (cekme && d.durum === 'veri' ? d : { durum: 'hata', tur: ekranHataTuru(e) })),
        )
        .finally(() => setYenileniyor(false));
    },
    [kullaniciId],
  );

  useFocusEffect(useCallback(() => yukle(), [yukle]));

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Kaydedilen gönderiler')} />
      {oturum.durum === 'misafir' ? (
        <Text style={[yazi.govde, s.bos]}>Kaydettiğin gönderileri görmek için giriş yap.</Text>
      ) : durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={3} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Kaydedilenler şu an yüklenemedi." />
      ) : (
        <FlatList
          data={durum.liste}
          keyExtractor={(p) => p.id}
          contentContainerStyle={s.icerik}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListHeaderComponent={<SayfaBasligi baslik="Kaydedilen gönderiler" alt="Kaydettiklerini yalnızca sen görüyorsun; paylaşımın sahibi bile göremiyor." />}
          ListEmptyComponent={
            <Text style={[yazi.govde, s.bos]}>
              Şu anda görüntülenebilen bir kaydın yok. Kaydettiğin bir paylaşım sonradan arşivlenmiş ya da sana kapanmışsa bu listede olmaz.
            </Text>
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={[item.aciklama ?? 'Paylaşım', item.gorselSayisi > 1 ? `${item.gorselSayisi} fotoğraf` : null].filter(Boolean).join(', ')}
              onPress={() => router.push({ pathname: '/paylasim/[id]', params: { id: item.id } })}
              style={({ pressed }) => [s.satir, pressed && s.basili]}
            >
              <View style={s.kucukGorsel}>{item.gorseller[0] ? <PaylasimFotografi gorsel={item.gorseller[0]} /> : null}</View>
              <View style={s.metinler}>
                <Text style={yazi.govde} numberOfLines={3}>
                  {item.aciklama ?? ''}
                </Text>
                <Text style={yazi.kucuk}>
                  {[paylasimZamani(item.olusturmaAni), item.gorselSayisi > 1 ? `${item.gorselSayisi} fotoğraf` : null].filter(Boolean).join(' · ')}
                </Text>
              </View>
            </Pressable>
          )}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl, flexGrow: 1 },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
  satir: {
    flexDirection: 'row', gap: bosluk.m, padding: bosluk.m, borderRadius: kose.m,
    backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar,
  },
  kucukGorsel: { width: 80, borderRadius: kose.s, overflow: 'hidden' },
  metinler: { flex: 1, minWidth: 0, gap: bosluk.xs },
  basili: { opacity: 0.7 },
});

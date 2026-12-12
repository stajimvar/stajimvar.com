import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { Rozet, type RozetTuru } from '../src/bilesenler/Rozet';
import { SirketLogosu } from '../src/bilesenler/SirketLogosu';
import { DURUM_ADI, OGRENCI_CUMLESI, ogrenciGeriCekebilir } from '../src/ortak/ortak';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { basvurulariOku, basvuruyuGeriCek, type Basvuru } from '../src/veri/basvurular';
import { useOturum } from '../src/veri/hesap';
import { yayinEtiketi } from '../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../src/veri/katalog';

/*
  BAŞVURULARIM (mobil B4-5): durum adı ve öğrenci cümlesi web'in
  basvuru-durumu modülünden. Geri çekme yalnız web'in izin verdiği
  durumlarda (ogrenciGeriCekebilir) ve onayla. Ekrana her dönüşte yenilenir.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; basvurular: Basvuru[] };

const ROZET: Record<string, RozetTuru> = { offer_extended: 'basari', offer_accepted: 'basari', rejected: 'notr', withdrawn: 'notr', offer_declined: 'notr' };

export default function Basvurularim() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);

  const yukle = useCallback(
    (yenileme = false) => {
      if (!kullaniciId) return;
      if (yenileme) setYenileniyor(true);
      basvurulariOku(kullaniciId).then(
        (basvurular) => setDurum({ durum: 'veri', basvurular }),
        (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
      ).finally(() => setYenileniyor(false));
    },
    [kullaniciId],
  );

  useFocusEffect(useCallback(() => yukle(), [yukle]));

  const geriCek = (b: Basvuru) =>
    Alert.alert('Başvurunu geri çekmek istiyor musun?', b.ilan?.baslik ?? '', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Evet, geri çek',
        style: 'destructive',
        onPress: () => {
          setHata(null);
          basvuruyuGeriCek(b.id).then(
            () => yukle(true),
            (e) => setHata(e instanceof Error ? e.message : 'Bir sorun oluştu. Lütfen tekrar dene.'),
          );
        },
      },
    ]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Başvurularım')} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={3} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} />
      ) : (
        <FlatList
          data={durum.basvurular}
          keyExtractor={(b) => b.id}
          contentContainerStyle={s.icerik}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          ListHeaderComponent={hata ? <Text style={s.hata}>{hata}</Text> : undefined}
          renderItem={({ item }) => <Kart b={item} onGeriCek={() => geriCek(item)} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={<Text style={[yazi.govde, s.bos]}>Henüz başvurun yok.</Text>}
        />
      )}
    </View>
  );
}

function Kart({ b, onGeriCek }: { b: Basvuru; onGeriCek: () => void }) {
  const adi = (DURUM_ADI as Record<string, string>)[b.durum] ?? b.durum;
  const cumle = (OGRENCI_CUMLESI as Record<string, string>)[b.durum];
  const tarih = yayinEtiketi(b.basvuruAni);
  return (
    <Pressable
      disabled={!b.ilan}
      onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: b.ilanId } })}
      style={({ pressed }) => [s.kart, pressed && s.basili]}
      accessibilityRole={b.ilan ? 'button' : undefined}
    >
      <View style={s.ust}>
        <SirketLogosu ad={b.ilan?.sirket || '?'} adres={b.ilan?.logo ?? null} boyut={44} />
        <View style={s.metinler}>
          <Text style={yazi.kartBasligi} numberOfLines={2}>{b.ilan?.baslik || 'İlan artık yayında değil'}</Text>
          {b.ilan?.sirket ? <Text style={yazi.ikincil}>{b.ilan.sirket}</Text> : null}
        </View>
      </View>
      <View style={s.alt}>
        <Rozet metin={adi} tur={ROZET[b.durum] ?? 'vurgu'} />
        {tarih ? <Text style={yazi.kucuk}>Başvuru · {tarih}</Text> : null}
      </View>
      {cumle ? <Text style={yazi.govde}>{cumle}</Text> : null}
      {ogrenciGeriCekebilir(b.durum) ? (
        <Pressable accessibilityRole="button" onPress={onGeriCek} hitSlop={8} style={s.geriCek}>
          <Text style={s.geriCekMetni}>Başvuruyu geri çek</Text>
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  ust: { flexDirection: 'row', gap: bosluk.m, alignItems: 'flex-start' },
  metinler: { flex: 1, minWidth: 0 },
  alt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  geriCek: { alignSelf: 'flex-start' },
  geriCekMetni: { color: '#B91C1C', fontSize: 14, fontWeight: '700' },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl },
  hata: { color: '#B91C1C', fontSize: 14, marginBottom: bosluk.m },
  basili: { opacity: 0.85 },
});

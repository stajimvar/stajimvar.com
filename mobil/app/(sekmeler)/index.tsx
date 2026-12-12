import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { IlanKarti } from '../../src/bilesenler/IlanKarti';
import { IskeletListesi } from '../../src/bilesenler/Iskelet';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { anaSayfaVerisi, type AnaSayfaVerisi } from '../../src/veri/ana-sayfa';
import { supabaseAl } from '../../src/veri/istemci';
import { sayiMetni } from '../../src/veri/ilan-bicimi';
import { ilanYukleyici, type Kapsam, type YuklemeSonucu } from '../../src/veri/katalog';

/*
  ANA SAYFA (mobil B2c): canlı katalogdan özet, salt okunur.
  Her sayı sunucudan; alınamayan sayı kutusu çizilmez. Bağlantılar yalnız
  var olan ekrana (İlanlar) gider; henüz olmayan ekrana düğme yok.
*/
type Durum = YuklemeSonucu<AnaSayfaVerisi> | { durum: 'yukleniyor' };

function ilanlaraGit(kapsam: Kapsam) {
  router.navigate({ pathname: '/ilanlar', params: { kapsam, an: String(Date.now()) } });
}

export default function AnaSayfa() {
  const yukleyici = useMemo(() => ilanYukleyici(() => anaSayfaVerisi(supabaseAl())), []);
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);

  const yukle = useCallback(
    (yenileme = false) => {
      if (yenileme) setYenileniyor(true);
      else setDurum({ durum: 'yukleniyor' });
      yukleyici.yukle().then((sonuc) => {
        setYenileniyor(false);
        if (!sonuc) return; /* eski istek */
        /* Yenileme düşerse eldeki özet korunur. */
        setDurum((onceki) => (yenileme && sonuc.durum === 'hata' && onceki.durum === 'veri' ? onceki : sonuc));
      });
    },
    [yukleyici],
  );

  useEffect(() => {
    yukle();
  }, [yukle]);

  if (durum.durum === 'hata') return <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} />;

  return (
    <ScrollView
      style={s.sayfa}
      contentContainerStyle={s.icerik}
      refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
    >
      {durum.durum === 'yukleniyor' ? <Yukleniyor /> : <Icerik veri={durum.veri} />}
    </ScrollView>
  );
}

function Yukleniyor() {
  return (
    <View style={s.bolumler}>
      <View style={[s.vitrin, s.vitrinIskelet]} />
      <IskeletListesi adet={3} />
    </View>
  );
}

function Icerik({ veri }: { veri: AnaSayfaVerisi }) {
  const alt = [
    veri.sirketToplam > 0 ? `${sayiMetni(veri.sirketToplam)} şirket` : null,
    veri.sehirToplam > 0 ? `${sayiMetni(veri.sehirToplam)} şehir` : null,
  ].filter(Boolean).join(' · ');
  const kutular = [
    veri.turkiye != null ? { kapsam: 'TR' as const, etiket: 'Türkiye', sayi: veri.turkiye } : null,
    veri.uzaktan != null ? { kapsam: 'remote' as const, etiket: 'Uzaktan', sayi: veri.uzaktan } : null,
  ].filter((k) => k !== null);

  return (
    <View style={s.bolumler}>
      <View style={s.vitrin}>
        <Text style={s.vitrinUst}>Şu an yayında</Text>
        <Text style={s.vitrinSayi} accessibilityRole="header">
          {sayiMetni(veri.toplam)} <Text style={s.vitrinBirim}>ilan</Text>
        </Text>
        {alt ? <Text style={s.vitrinAlt}>{alt}</Text> : null}
        <Pressable accessibilityRole="button" onPress={() => ilanlaraGit('all')} style={({ pressed }) => [s.vitrinDugme, pressed && s.basili]}>
          <Text style={s.vitrinDugmeMetni}>İlanlara göz at</Text>
        </Pressable>
      </View>

      {kutular.length > 0 ? (
        <View style={s.bolum}>
          <Text style={yazi.bolumBasligi}>Keşfet</Text>
          <View style={s.kutular}>
            {kutular.map((k) => (
              <Pressable
                key={k.kapsam}
                accessibilityRole="button"
                accessibilityLabel={`${k.etiket}: ${k.sayi} ilan`}
                onPress={() => ilanlaraGit(k.kapsam)}
                style={({ pressed }) => [s.kutu, pressed && s.basili]}
              >
                <Text style={s.kutuSayi}>{sayiMetni(k.sayi)}</Text>
                <Text style={yazi.ikincil}>{k.etiket} ilanı</Text>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}

      <View style={s.bolum}>
        <View style={s.bolumUst}>
          <Text style={yazi.bolumBasligi}>Son ilanlar</Text>
          {veri.yeniler.length > 0 ? (
            <Pressable accessibilityRole="link" onPress={() => ilanlaraGit('all')} hitSlop={8}>
              <Text style={s.baglanti}>Tümünü gör</Text>
            </Pressable>
          ) : null}
        </View>
        {veri.yeniler.length === 0 ? (
          <Text style={yazi.ikincil}>Şu an yayında ilan yok.</Text>
        ) : (
          veri.yeniler.map((ilan) => (
            <IlanKarti key={ilan.id} ilan={ilan} onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: ilan.id } })} />
          ))
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xxl },
  bolumler: { gap: bosluk.xl },
  bolum: { gap: bosluk.m },
  bolumUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  vitrin: { backgroundColor: renk.vurgu, borderRadius: kose.l, padding: bosluk.xl, gap: bosluk.xs },
  vitrinIskelet: { height: 184, backgroundColor: renk.iskelet },
  vitrinUst: { color: '#DBE6FD', fontSize: 14, fontWeight: '600' },
  vitrinSayi: { color: renk.vurguMetin, fontSize: 40, lineHeight: 46, fontWeight: '800' },
  vitrinBirim: { fontSize: 22, fontWeight: '700' },
  vitrinAlt: { color: '#DBE6FD', fontSize: 15 },
  vitrinDugme: {
    marginTop: bosluk.l,
    alignSelf: 'flex-start',
    minHeight: 44,
    paddingHorizontal: bosluk.l,
    borderRadius: kose.m,
    backgroundColor: renk.yuzey,
    justifyContent: 'center',
  },
  vitrinDugmeMetni: { color: renk.vurguKoyu, fontSize: 15, fontWeight: '700' },
  kutular: { flexDirection: 'row', gap: bosluk.m },
  kutu: {
    flex: 1,
    backgroundColor: renk.yuzey,
    borderRadius: kose.l,
    borderWidth: 1,
    borderColor: renk.kenar,
    padding: bosluk.l,
    gap: 2,
  },
  kutuSayi: { fontSize: 24, lineHeight: 30, fontWeight: '800', color: renk.vurguKoyu },
  basili: { opacity: 0.85 },
  baglanti: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
});

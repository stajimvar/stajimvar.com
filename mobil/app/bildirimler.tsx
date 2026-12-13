import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, ScrollView, SectionList, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { bildirimleriGrupla } from '../src/ortak/ortak';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import {
  bildirimHedefi,
  bildirimiOkunduYap,
  bildirimleriOku,
  bildirimZamani,
  ilanKimliginiCoz,
  tumunuOkunduYap,
  type Bildirim,
} from '../src/veri/bildirim';
import { useOturum } from '../src/veri/hesap';
import { hataTuru, type KatalogHataTuru } from '../src/veri/katalog';

/*
  BİLDİRİMLER (mobil B6-1): web'in son 30 bildirimi, web'in zaman
  gruplarıyla. Dokunma önce okundu yazar (iyimser; hata olursa geri alır),
  sonra mobilde karşılığı olan hedefe gider (mesaj bildirimleri B6-4'ten
  beri Mesajlar sekmesine; paylaşım ve ağ bildirimleri B6-5'ten beri
  paylaşım ayrıntısına ya da Topluluk sekmesine). Karşılığı olmayan
  hedefte (başkasının profili, şirket…) yalnız okundu olur; satırda ok
  simgesi çizilmez.
  Ekrana her dönüşte ve aşağı çekince yenilenir; Realtime yok.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; bildirimler: Bildirim[] };

export default function Bildirimler() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [tumuIsleniyor, setTumuIsleniyor] = useState(false);
  const [islemHatasi, setIslemHatasi] = useState<string | null>(null);
  /* Çift dokunma aynı satırı iki kez yazmasın, iki ekran açmasın. */
  const mesgul = useRef(false);

  const yukle = useCallback(
    (yenileme = false) => {
      if (!kullaniciId) return;
      if (yenileme) setYenileniyor(true);
      bildirimleriOku(kullaniciId).then(
        (bildirimler) => setDurum({ durum: 'veri', bildirimler }),
        (e) => setDurum((d) => (yenileme && d.durum === 'veri' ? d : { durum: 'hata', tur: hataTuru(e) })),
      ).finally(() => setYenileniyor(false));
    },
    [kullaniciId],
  );

  useFocusEffect(useCallback(() => yukle(), [yukle]));

  const okunduGoster = (id: string, okunduMu: boolean) =>
    setDurum((d) => (d.durum === 'veri' ? { ...d, bildirimler: d.bildirimler.map((b) => (b.id === id ? { ...b, okunduMu } : b)) } : d));

  const dokun = async (b: Bildirim) => {
    if (mesgul.current) return;
    mesgul.current = true;
    setIslemHatasi(null);
    try {
      if (!b.okunduMu) {
        okunduGoster(b.id, true);
        try {
          await bildirimiOkunduYap(b.id);
        } catch {
          okunduGoster(b.id, false);
          setIslemHatasi('Bildirim okundu olarak işaretlenemedi. Bağlantını kontrol edip tekrar dene.');
          return;
        }
      }
      const hedef = bildirimHedefi(b.hedef);
      if (!hedef) return;
      if (hedef.tur === 'mesajlar') {
        /* Kutu her zaman açık verilir: önceki gelişin ?kutu=istekler değeri sekmede kalmasın. */
        router.navigate({ pathname: '/mesajlar', params: { kutu: hedef.kutu } });
        return;
      }
      if (hedef.tur === 'paylasim') {
        router.push({ pathname: '/paylasim/[id]', params: { id: hedef.id } });
        return;
      }
      if (hedef.tur === 'topluluk') {
        router.navigate('/topluluk');
        return;
      }
      if (hedef.tur === 'yol') {
        if (hedef.yol === '/basvurularim') router.push('/basvurularim');
        else router.navigate(hedef.yol);
        return;
      }
      try {
        const id = await ilanKimliginiCoz(hedef.onek);
        if (id) router.push({ pathname: '/ilan/[id]', params: { id } });
        else router.navigate('/ilanlar');
      } catch {
        setIslemHatasi('İlan açılamadı. Bağlantını kontrol edip tekrar dene.');
      }
    } finally {
      mesgul.current = false;
    }
  };

  const tumunuOku = async () => {
    setIslemHatasi(null);
    setTumuIsleniyor(true);
    try {
      await tumunuOkunduYap();
      yukle();
    } catch {
      setIslemHatasi('Bildirimler okundu olarak işaretlenemedi. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setTumuIsleniyor(false);
    }
  };

  if (oturum.durum === 'yukleniyor') {
    return (
      <View style={s.orta}>
        <Stack.Screen options={BASLIK('Bildirimler')} />
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }

  if (oturum.durum === 'misafir') {
    return (
      <ScrollView contentContainerStyle={s.misafir}>
        <Stack.Screen options={BASLIK('Bildirimler')} />
        <Text style={yazi.govde}>Bildirimlerini görmek için giriş yap.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.anaDugme}>
          <Text style={s.anaDugmeMetni}>Giriş yap</Text>
        </Pressable>
      </ScrollView>
    );
  }

  const okunmamisVar = durum.durum === 'veri' && durum.bildirimler.some((b) => !b.okunduMu);
  const bolumler =
    durum.durum === 'veri'
      ? (bildirimleriGrupla(durum.bildirimler) as { baslik: string; ogeler: Bildirim[] }[]).map((g) => ({ title: g.baslik, data: g.ogeler }))
      : [];

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Bildirimler')} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={3} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} sunucuMetni="Bildirimler şu an yüklenemedi." />
      ) : (
        <SectionList
          sections={bolumler}
          keyExtractor={(b) => b.id}
          contentContainerStyle={s.icerik}
          stickySectionHeadersEnabled={false}
          ListHeaderComponent={
            okunmamisVar || islemHatasi ? (
              <View style={s.ust}>
                {okunmamisVar ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={tumunuOku}
                    disabled={tumuIsleniyor}
                    style={({ pressed }) => [s.tumuDugme, (pressed || tumuIsleniyor) && s.basili]}
                  >
                    {tumuIsleniyor ? <ActivityIndicator color={renk.vurgu} /> : <Text style={s.tumuMetni}>Tümünü okundu yap</Text>}
                  </Pressable>
                ) : null}
                {islemHatasi ? (
                  <Text style={s.hata} accessibilityLiveRegion="polite">
                    {islemHatasi}
                  </Text>
                ) : null}
              </View>
            ) : undefined
          }
          renderSectionHeader={({ section }) => <Text style={s.grup} accessibilityRole="header">{section.title}</Text>}
          renderItem={({ item }) => <Satir bildirim={item} onPress={() => dokun(item)} />}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.s }} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={<Text style={[yazi.govde, s.bos]}>Henüz bildirimin yok.</Text>}
        />
      )}
    </View>
  );
}

function Satir({ bildirim: b, onPress }: { bildirim: Bildirim; onPress: () => void }) {
  const gidilir = bildirimHedefi(b.hedef) !== null;
  const zaman = bildirimZamani(b.tarih);
  const etiket = [b.okunduMu ? null : 'Okunmadı', b.baslik, b.govde, zaman].filter(Boolean).join(', ');
  return (
    <Pressable
      accessibilityRole={gidilir ? 'link' : 'button'}
      accessibilityLabel={etiket}
      onPress={onPress}
      style={({ pressed }) => [s.satir, !b.okunduMu && s.satirOkunmamis, pressed && s.basili]}
    >
      <View style={[s.nokta, !b.okunduMu && s.noktaDolu]} />
      <View style={s.metinler}>
        <Text style={[yazi.govde, b.okunduMu ? s.baslikOkunmus : s.baslikOkunmamis]}>{b.baslik}</Text>
        {b.govde ? <Text style={yazi.ikincil}>{b.govde}</Text> : null}
        {zaman ? <Text style={yazi.kucuk}>{zaman}</Text> : null}
      </View>
      {gidilir ? <Ionicons name="chevron-forward" size={18} color={renk.soluk} accessibilityElementsHidden importantForAccessibility="no" /> : null}
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl, flexGrow: 1 },
  misafir: { padding: bosluk.xl, gap: bosluk.l, backgroundColor: renk.zemin, flexGrow: 1 },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ust: { gap: bosluk.s, marginBottom: bosluk.s },
  tumuDugme: { alignSelf: 'flex-end', minHeight: 44, paddingHorizontal: bosluk.l, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, justifyContent: 'center' },
  tumuMetni: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
  hata: { color: '#B91C1C', fontSize: 14 },
  grup: { ...yazi.bolumBasligi, fontSize: 15, paddingTop: bosluk.l, paddingBottom: bosluk.s },
  satir: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, padding: bosluk.m, borderRadius: kose.m, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar },
  satirOkunmamis: { backgroundColor: renk.vurguZemin, borderColor: renk.vurguZemin },
  nokta: { width: 8, height: 8, borderRadius: 4 },
  noktaDolu: { backgroundColor: renk.vurgu },
  metinler: { flex: 1, gap: 2 },
  baslikOkunmus: { fontWeight: '400' },
  baslikOkunmamis: { fontWeight: '700' },
  basili: { opacity: 0.7 },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl, paddingHorizontal: bosluk.l },
});

import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { Rozet, type RozetTuru } from '../src/bilesenler/Rozet';
import { SirketLogosu } from '../src/bilesenler/SirketLogosu';
import { DURUM_ADI, OGRENCI_CUMLESI, ogrenciGeriCekebilir } from '../src/ortak/ortak';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { basvurulariOku, basvuruyuGeriCek, type Basvuru } from '../src/veri/basvurular';
import { sonucuAl } from '../src/veri/basvuru';
import { useOturum } from '../src/veri/hesap';
import { yayinEtiketi } from '../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../src/veri/katalog';
import { KISISEL_DURUM, sirketSitesiTakipleri, type Takip } from '../src/veri/takip';

/*
  BAŞVURULARIM (mobil B4-5): durum adı ve öğrenci cümlesi web'in
  basvuru-durumu modülünden. Geri çekme yalnız web'in izin verdiği
  durumlarda (ogrenciGeriCekebilir) ve onayla. Ekrana her dönüşte yenilenir.
  B4-4a: şirket sitesinde "başvurdum" diye işaretlenen kayıtlar
  (application_tracking) ayrı bölümde, kişisel durum etiketiyle; bunların
  şirkete gönderilmediği açıkça yazılır.
*/
type Veri = { basvurular: Basvuru[]; takipler: Takip[] };
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | ({ durum: 'veri' } & Veri);
type Satir = { tur: 'basvuru'; b: Basvuru } | { tur: 'takip'; t: Takip };

const ROZET: Record<string, RozetTuru> = { offer_extended: 'basari', offer_accepted: 'basari', rejected: 'notr', withdrawn: 'notr', offer_declined: 'notr' };

export default function Basvurularim() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  /* Az önce gönderilen başvurunun sonucu (B4-4d): web'in sonuç cümlesi. */
  const [mesaj] = useState(sonucuAl);

  const yukle = useCallback(
    (yenileme = false) => {
      if (!kullaniciId) return;
      if (yenileme) setYenileniyor(true);
      Promise.all([basvurulariOku(kullaniciId), sirketSitesiTakipleri()]).then(
        ([basvurular, takipler]) => setDurum({ durum: 'veri', basvurular, takipler }),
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
        <SectionList<Satir>
          sections={[
            { baslik: 'StajımVar üzerinden başvurular', data: durum.basvurular.map((b): Satir => ({ tur: 'basvuru', b })) },
            { baslik: 'Şirket sitesinde başvurduklarım', data: durum.takipler.map((t): Satir => ({ tur: 'takip', t })) },
          ].filter((b) => b.data.length > 0)}
          keyExtractor={(x) => (x.tur === 'basvuru' ? `b-${x.b.id}` : `t-${x.t.id}`)}
          contentContainerStyle={s.icerik}
          stickySectionHeadersEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          renderSectionHeader={({ section }) => <Text style={[yazi.bolumBasligi, s.bolum]}>{(section as unknown as { baslik: string }).baslik}</Text>}
          ListHeaderComponent={
            hata || mesaj ? (
              <View>
                {mesaj ? (
                  <View style={s.sonuc} accessibilityLiveRegion="polite">
                    <Text style={yazi.govde}>{mesaj}</Text>
                  </View>
                ) : null}
                {hata ? <Text style={s.hata}>{hata}</Text> : null}
              </View>
            ) : undefined
          }
          renderItem={({ item }) => (item.tur === 'basvuru' ? <Kart b={item.b} onGeriCek={() => geriCek(item.b)} /> : <TakipKarti t={item.t} />)}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={<Text style={[yazi.govde, s.bos]}>Henüz başvurun yok.</Text>}
        />
      )}
    </View>
  );
}

function TakipKarti({ t }: { t: Takip }) {
  const tarih = yayinEtiketi(t.tarih);
  return (
    <Pressable
      disabled={!t.ilanId}
      onPress={() => t.ilanId && router.push({ pathname: '/ilan/[id]', params: { id: t.ilanId } })}
      style={({ pressed }) => [s.kart, pressed && s.basili]}
    >
      <Text style={yazi.kartBasligi} numberOfLines={2}>{t.baslik}</Text>
      {t.sirket ? <Text style={yazi.ikincil}>{t.sirket}</Text> : null}
      <View style={s.alt}>
        <Rozet metin={KISISEL_DURUM[t.durum] ?? t.durum} tur="notr" />
        {tarih ? <Text style={yazi.kucuk}>İşaretlendi · {tarih}</Text> : null}
      </View>
      <Text style={yazi.ikincil}>Şirketin kendi sayfasından başvurdun. Bu kayıt yalnız senin takibin; StajımVar şirkete bir şey göndermedi.</Text>
    </Pressable>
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
  bolum: { marginTop: bosluk.s, marginBottom: bosluk.m },
  hata: { color: '#B91C1C', fontSize: 14, marginBottom: bosluk.m },
  sonuc: { backgroundColor: renk.basariZemin, borderRadius: kose.m, padding: bosluk.l, marginBottom: bosluk.m },
  basili: { opacity: 0.85 },
});

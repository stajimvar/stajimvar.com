import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { GirisGerek } from '../src/bilesenler/GirisGerek';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { Rozet } from '../src/bilesenler/Rozet';
import { SayfaBasligi } from '../src/bilesenler/SayfaBasligi';
import { SirketLogosu } from '../src/bilesenler/SirketLogosu';
import { gorusmeOgrenciCumlesi, ogrenciDurumCumlesi, ogrenciGeriCekebilir, tarihMetni } from '../src/ortak/ortak';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk, ton } from '../src/tema/renkler';
import { BASVURU_SEKMELERI, basvurulariOku, basvuruyuGeriCek, sekmedekiler, type Basvuru, type BasvuruSekmesi } from '../src/veri/basvurular';
import { sonucuAl } from '../src/veri/basvuru';
import { useOturum } from '../src/veri/hesap';
import { yayinEtiketi } from '../src/veri/ilan-bicimi';
import { hataTuru, type KatalogHataTuru } from '../src/veri/katalog';
import { KISISEL_DURUM, sirketSitesiTakipleri, type Takip } from '../src/veri/takip';

/*
  BAŞVURULARIM (mobil B4-5): durum cümlesi web'in basvuru-durumu
  modülünden; sekmeler ve kart web ApplicationsTrackerView (25 Aralık 2026). Geri çekme yalnız web'in izin verdiği
  durumlarda (ogrenciGeriCekebilir) ve onayla. Ekrana her dönüşte yenilenir.
  B4-4a: şirket sitesinde "başvurdum" diye işaretlenen kayıtlar
  (application_tracking) ayrı bölümde, kişisel durum etiketiyle; bunların
  şirkete gönderilmediği açıkça yazılır.
*/
type Veri = { basvurular: Basvuru[]; takipler: Takip[] };
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | ({ durum: 'veri' } & Veri);
type Satir = { tur: 'basvuru'; b: Basvuru } | { tur: 'takip'; t: Takip };

/* Web DURUM_RENGI: öğrencinin kendi kararı ve ret nötr, dolu yeşil yalnız kabul edilmiş teklif. */
type RozetRengi = { zemin: string; metin: string; kenar: string };
const NOTR: RozetRengi = { zemin: renk.gri, metin: renk.ikincil, kenar: renk.griKenar };
const AMBER: RozetRengi = { zemin: ton.amber.zemin, metin: ton.amber.metin, kenar: '#FEE685' };
const DURUM_RENGI: Record<string, RozetRengi> = {
  under_review: AMBER,
  technical_assessment: AMBER,
  interview_scheduled: { zemin: renk.vurguZemin, metin: renk.vurguKoyu, kenar: '#BEDBFF' },
  offer_extended: { zemin: ton.yesil.zemin, metin: ton.yesil.metin, kenar: '#A4F4CF' },
  offer_accepted: { zemin: renk.basari, metin: renk.vurguMetin, kenar: renk.basari },
};

export default function Basvurularim() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });
  const [yenileniyor, setYenileniyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [sekme, setSekme] = useState<BasvuruSekmesi>('tumu');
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
      <Stack.Screen options={LOGO_BASLIK('Başvurularım')} />
      {oturum.durum === 'misafir' ? (
        <GirisGerek baslik="Başvurularım" metin="Başvurularını görmek için giriş yap." />
      ) : durum.durum === 'yukleniyor' ? (
        <View style={s.icerik}>
          <IskeletListesi adet={3} />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={() => yukle()} />
      ) : (
        <SectionList<Satir>
          sections={[
            { baslik: 'StajımVar üzerinden başvurular', data: sekmedekiler(durum.basvurular, sekme).map((b): Satir => ({ tur: 'basvuru', b })) },
            { baslik: 'Şirket sitesinde başvurduklarım', /* Kişisel takip kaydının şirket süreci yok; yalnız Tümü'nde. */ data: (sekme === 'tumu' ? durum.takipler : []).map((t): Satir => ({ tur: 'takip', t })) },
          ].filter((b) => b.data.length > 0)}
          keyExtractor={(x) => (x.tur === 'basvuru' ? `b-${x.b.id}` : `t-${x.t.id}`)}
          contentContainerStyle={s.icerik}
          stickySectionHeadersEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: bosluk.m }} />}
          renderSectionHeader={({ section }) => <Text style={[yazi.bolumBasligi, s.bolum]}>{(section as unknown as { baslik: string }).baslik}</Text>}
          ListHeaderComponent={
              <View>
                <SayfaBasligi baslik="Başvurularım" />
                {mesaj ? (
                  <View style={s.sonuc} accessibilityLiveRegion="polite">
                    <Text style={yazi.govde}>{mesaj}</Text>
                  </View>
                ) : null}
                {hata ? <Text style={s.hata}>{hata}</Text> : null}
                {durum.basvurular.length > 0 ? (
                  <View style={s.sekmeler}>
                    {BASVURU_SEKMELERI.map((x) => {
                      const secili = x.id === sekme;
                      /* Teklif sayısı yalnız yanıt bekleyenler: sayı bir işi işaret ediyor (web). */
                      const sayi =
                        x.id === 'inceleme' ? 0 : x.id === 'teklif' ? durum.basvurular.filter((b) => b.durum === 'offer_extended').length : sekmedekiler(durum.basvurular, x.id).length;
                      return (
                        <Pressable key={x.id} accessibilityRole="button" accessibilityState={{ selected: secili }} onPress={() => setSekme(x.id)} style={[s.sekme, secili && s.sekmeSecili]}>
                          <Text style={[s.sekmeMetni, secili && s.sekmeMetniSecili]}>{sayi > 0 ? `${x.etiket} (${sayi})` : x.etiket}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
          }
          renderItem={({ item }) => (item.tur === 'basvuru' ? <Kart b={item.b} onGeriCek={() => geriCek(item.b)} /> : <TakipKarti t={item.t} />)}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={<Text style={[yazi.govde, s.bos]}>{sekme === 'tumu' ? 'Henüz başvurun yok.' : 'Bu bölümde başvurun yok.'}</Text>}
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
  /* Görüşme aşamasında rozet yanıta göre: davet mi geldi, katılacağını mı bildirdi (web). */
  const cumle: string = b.durum === 'interview_scheduled' ? gorusmeOgrenciCumlesi(b.gorusmeYaniti) : ogrenciDurumCumlesi(b.durum);
  const t = DURUM_RENGI[b.durum] ?? NOTR;
  const tarih = b.basvuruAni ? tarihMetni(b.basvuruAni) : '';
  const goruntulenme = b.goruntulenme ? tarihMetni(b.goruntulenme) : '';
  return (
    <Pressable
      disabled={!b.ilan}
      onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: b.ilanId } })}
      style={({ pressed }) => [s.kart, pressed && s.basili]}
      accessibilityRole={b.ilan ? 'button' : undefined}
    >
      <View style={s.ust}>
        <SirketLogosu ad={b.ilan?.sirket || '?'} adres={b.ilan?.logo ?? null} boyut={48} yuvarlak />
        <View style={s.metinler}>
          {b.ilan?.sirket ? <Text style={s.sirket}>{b.ilan.sirket}</Text> : null}
          <Text style={s.baslik} numberOfLines={2}>{b.ilan?.baslik || 'İlan artık yayında değil'}</Text>
        </View>
      </View>
      <Text style={[s.durum, { backgroundColor: t.zemin, color: t.metin, borderColor: t.kenar }]}>{cumle}</Text>
      <View style={s.olaylar}>
        {/* "Ulaştı" yalnız bizden geçen başvuruda; ötekinde doğru söz "takibine eklendi" (web). */}
        {tarih ? <Text style={s.olay}>{b.yontem === 'internal' ? 'Başvuru ulaştı' : 'Takibine eklendi'} · {tarih}</Text> : null}
        <Text style={[s.olay, goruntulenme ? s.olayMavi : s.olaySoluk]}>
          {goruntulenme ? `Şirket başvurunu görüntüledi · ${goruntulenme}` : 'Görüntülenme bilgisi yok'}
        </Text>
      </View>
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
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, padding: bosluk.l, gap: bosluk.m },
  ust: { flexDirection: 'row', gap: bosluk.m, alignItems: 'flex-start' },
  metinler: { flex: 1, minWidth: 0 },
  alt: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  geriCek: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  sekmeler: { flexDirection: 'row', flexWrap: 'wrap', gap: 4, padding: 4, marginBottom: bosluk.m, borderRadius: 24, backgroundColor: renk.gri },
  sekme: { flexGrow: 1, minHeight: 44, paddingHorizontal: 12, alignItems: 'center', justifyContent: 'center', borderRadius: kose.tam },
  sekmeSecili: { backgroundColor: renk.yuzey },
  sekmeMetni: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: renk.ikincil },
  sekmeMetniSecili: { color: renk.vurguKoyu },
  sirket: { fontSize: 12, lineHeight: 16, fontWeight: '700', color: renk.vurgu },
  baslik: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: renk.metin },
  durum: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 6, borderRadius: kose.l, borderWidth: 1, overflow: 'hidden', fontSize: 12, lineHeight: 16, fontWeight: '600' },
  olaylar: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  olay: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8, overflow: 'hidden', backgroundColor: renk.gri, fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.metinKoyu },
  olayMavi: { backgroundColor: renk.vurguZemin, color: renk.vurguKoyu },
  olaySoluk: { backgroundColor: renk.zemin, fontWeight: '400', color: renk.soluk },
  geriCekMetni: { color: '#B91C1C', fontSize: 14, fontWeight: '700' },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xxl },
  bolum: { marginTop: bosluk.s, marginBottom: bosluk.m },
  hata: { color: '#B91C1C', fontSize: 14, marginBottom: bosluk.m },
  sonuc: { backgroundColor: renk.basariZemin, borderRadius: kose.m, padding: bosluk.l, marginBottom: bosluk.m },
  basili: { opacity: 0.85 },
});

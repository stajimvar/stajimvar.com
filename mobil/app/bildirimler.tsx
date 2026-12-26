import { router, Stack, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { GirisGerek } from '../src/bilesenler/GirisGerek';
import { IskeletListesi } from '../src/bilesenler/Iskelet';
import { LOGO_BASLIK } from '../src/bilesenler/Logo';
import { SayfaBasligi } from '../src/bilesenler/SayfaBasligi';
import { Simge, type SimgeAdi } from '../src/bilesenler/Simge';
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
  beri Mesajlar ekranına; paylaşım ve ağ bildirimleri B6-5'ten beri
  paylaşım ayrıntısına ya da Topluluk sekmesine). Karşılığı olmayan
  hedefte (başkasının profili, şirket…) yalnız okundu olur.
  Satır web'in telefon listesi: kartsız, solda tür simgesi, kalın başlık ve
  metin tek paragrafta, sağda okunmamış noktası. Webdeki silme, satır içi
  istek yanıtı ve kişi fotoğrafı burada yok.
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
        <Stack.Screen options={LOGO_BASLIK('Bildirimler')} />
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }

  if (oturum.durum === 'misafir') {
    return (
      <View style={s.sayfa}>
        <Stack.Screen options={LOGO_BASLIK('Bildirimler')} />
        <GirisGerek baslik="Bildirimler" metin="Bildirimlerini görmek için giriş yap." />
      </View>
    );
  }

  const okunmamisVar = durum.durum === 'veri' && durum.bildirimler.some((b) => !b.okunduMu);
  const bolumler =
    durum.durum === 'veri'
      ? (bildirimleriGrupla(durum.bildirimler) as { baslik: string; ogeler: Bildirim[] }[]).map((g) => ({ title: g.baslik, data: g.ogeler }))
      : [];

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Bildirimler')} />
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
              <View style={s.ust}>
                <View style={s.ustSatir}>
                <View style={s.metinler}><SayfaBasligi baslik="Bildirimler" /></View>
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
                </View>
                {islemHatasi ? (
                  <Text style={s.hata} accessibilityLiveRegion="polite">
                    {islemHatasi}
                  </Text>
                ) : null}
              </View>
          }
          renderSectionHeader={({ section }) => <Text style={s.grup} accessibilityRole="header">{section.title}</Text>}
          renderItem={({ item }) => <Satir bildirim={item} onPress={() => dokun(item)} />}
          refreshControl={<RefreshControl refreshing={yenileniyor} onRefresh={() => yukle(true)} colors={[renk.vurgu]} tintColor={renk.vurgu} />}
          ListEmptyComponent={<View style={s.bos}>
              <View style={s.bosSimge}>
                <Simge ad="bell" boyut={28} renk={renk.metin} />
              </View>
              <Text style={yazi.ikincil}>Henüz bildirimin yok.</Text>
            </View>}
        />
      )}
    </View>
  );
}

/* Web BildirimMerkezi · turSimgesi; tanınmayan türde nötr belge simgesi. */
const TUR_SIMGELERI: [SimgeAdi, string[]][] = [
  ['calendar', ['gorusme_daveti', 'gorusme_guncellendi', 'son_basvuru_yaklasiyor', 'firsat_son_basvuru', 'ilan_suresi_doluyor']],
  ['check-circle', ['teklif', 'teklif_kabul', 'ilan_yayinda', 'sirket_onaylandi', 'sahiplenme_onaylandi', 'sirket_dogrulandi']],
  ['alert-circle', ['ilan_degisiklik_ret', 'sirket_reddedildi', 'sahiplenme_reddedildi', 'sirket_dogrulama_reddedildi', 'kayitli_ilan_kapandi', 'ilan_kapandi']],
  ['briefcase', ['uygun_yeni_ilan', 'takip_ilan', 'yeni_basvuru']],
  ['user-plus', ['baglanti_istegi', 'baglanti_kabul', 'takip']],
  ['heart', ['paylasim_begeni', 'yorum_begeni']],
  ['message-circle', ['paylasim_yorum', 'yorum_yanit', 'yeni_mesaj', 'mesaj_istegi']],
  ['eye', ['basvuru_goruntulendi']],
];
function turSimgesi(tur: string): SimgeAdi {
  if (tur.startsWith('ilan_yonetici_')) return 'alert-circle';
  if (tur.startsWith('yonetici_')) return 'inbox';
  return TUR_SIMGELERI.find(([, turler]) => turler.includes(tur))?.[0] ?? 'file-text';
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
      style={({ pressed }) => [s.satir, pressed && s.basili]}
    >
      <View style={s.simge}>
        <Simge ad={turSimgesi(b.tur)} boyut={22} renk={renk.vurgu} />
      </View>
      <View style={s.metinler}>
        <Text style={s.satirMetni}>
          <Text style={s.satirBaslik}>{b.baslik}</Text>
          {b.govde ? ` ${b.govde}` : ''}
          {zaman ? <Text style={s.zaman}> {zaman}</Text> : null}
        </Text>
      </View>
      {b.okunduMu ? null : <View style={s.nokta} />}
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.yuzey },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, paddingBottom: bosluk.xl, flexGrow: 1 },
  ust: { gap: bosluk.s, marginBottom: bosluk.s },
  ustSatir: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' },
  tumuDugme: { minHeight: 44, marginTop: -8, paddingHorizontal: bosluk.s, justifyContent: 'center' },
  tumuMetni: { color: renk.vurgu, fontSize: 14, fontWeight: '700' },
  hata: { color: '#B91C1C', fontSize: 14 },
  grup: { fontSize: 16, lineHeight: 22, fontWeight: '800', color: renk.metin, paddingTop: bosluk.m, paddingBottom: bosluk.xs },
  satir: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: bosluk.m, paddingVertical: 10 },
  simge: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.vurguZemin },
  nokta: { width: 9, height: 9, borderRadius: 5, backgroundColor: renk.vurgu },
  metinler: { flex: 1, minWidth: 0 },
  satirMetni: { fontSize: 15, lineHeight: 21, color: renk.metinKoyu },
  satirBaslik: { fontWeight: '700', color: renk.metin },
  zaman: { color: renk.soluk },
  basili: { opacity: 0.7 },
  bos: { alignItems: 'center', gap: bosluk.m, paddingTop: bosluk.xxl },
  bosSimge: { width: 64, height: 64, borderRadius: 32, borderWidth: 2, borderColor: renk.metin, alignItems: 'center', justifyContent: 'center' },
});

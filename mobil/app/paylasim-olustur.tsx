import * as DocumentPicker from 'expo-document-picker';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { KapsamSecici } from '../src/bilesenler/KapsamSecici';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import { useOturum } from '../src/veri/hesap';
import type { KatalogHataTuru } from '../src/veri/katalog';
import {
  ACIKLAMA_SINIRI,
  akisiEskit,
  EN_FAZLA_FOTOGRAF,
  ekranHataTuru,
  IZIN_VERILEN_TURLER,
  kendiSosyalProfilimiGetir,
  olusturmaAnahtari,
  PAYLASIM_CUMLELERI,
  paylasabilirMi,
  paylasimOlustur,
  secimSorunu,
  SosyalHata,
  topluluklariGetir,
  type KendiSosyalProfilim,
  type PaylasimKitlesi,
  type SecilenGorsel,
} from '../src/veri/topluluk';

/*
  PAYLAŞIM OLUŞTUR (mobil B6-5) — web PaylasimOlustur'un karşılığı.

  · Ön koşul web'in kapısıyla (profil yayında + alan bağlı); sağlanmıyorsa
    fotoğraf seçtirilmeden sebep yazılıyor. Sunucu kendi kapısını ayrıca
    tutuyor; reddederse kodu cümleye çevrilip gösteriliyor.
  · Seçici expo-document-picker (yeni paket yok): yalnız JPEG/PNG/WebP,
    1–10 dosya, her biri ≤ 5 MB; aşan seçim yüklenmeden reddediliyor.
    Ölçü Image.getSize ile; baytlar CV kalıbıyla (fetch → arrayBuffer).
  · KÜÇÜLTME YOK: web 1600 piksele indiriyor; mobilde küçültme paketi
    olmadığı için dosya olduğu gibi gidiyor (ayrıntı topluluk.ts'te).
  · Kitle varsayılanı web'deki gibi "Bağlantılarım" (dar olan). "Alan
    grubum" yalnız grup üyesine seçilebilir; üyelik okunamazsa da kapalı.
    Şirket sayfasında kitle sabit 'sirket', seçici yok.
  · Oluşturma anahtarı ekran ömrü boyunca tek: yeniden denemede sunucu
    yeni satır açmıyor.
  · İlerleme gerçek sayıyla (yüklenen dosya / toplam); yüzde uydurulmuyor.
*/

type Hazirlik =
  | { durum: 'yukleniyor' }
  | { durum: 'hata'; tur: KatalogHataTuru }
  | { durum: 'hazir'; profil: KendiSosyalProfilim | null; uyelik: 'hazir' | 'hata'; uyeMiyim: boolean };

type Onizleme = SecilenGorsel & { anahtar: string };

const KITLELER: { id: PaylasimKitlesi; etiket: string; aciklama: string }[] = [
  { id: 'baglantilarim', etiket: 'Bağlantılarım', aciklama: 'Yalnızca karşılıklı bağlantı kurduğun kişiler görür.' },
  { id: 'alan-toplulugum', etiket: 'Alan grubum', aciklama: 'Aynı alandaki, gruba katılmış herkes görür.' },
];

let onizlemeSayaci = 0;

export default function PaylasimOlusturEkrani() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const [hazirlik, setHazirlik] = useState<Hazirlik>({ durum: 'yukleniyor' });
  const [secilenler, setSecilenler] = useState<Onizleme[]>([]);
  const [aciklama, setAciklama] = useState('');
  const [kitle, setKitle] = useState<PaylasimKitlesi>('baglantilarim');
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [ilerleme, setIlerleme] = useState<{ yuklenen: number; toplam: number } | null>(null);
  const [hata, setHata] = useState<string | null>(null);
  const anahtar = useRef<string | null>(null);
  if (anahtar.current === null) anahtar.current = olusturmaAnahtari();

  const hazirla = useCallback(() => {
    if (!kullaniciId) return;
    setHazirlik({ durum: 'yukleniyor' });
    Promise.all([
      kendiSosyalProfilimiGetir(kullaniciId),
      topluluklariGetir().then(
        (l) => ({ uyelik: 'hazir' as const, uyeMiyim: l.some((t) => t.uyeMiyim) }),
        () => ({ uyelik: 'hata' as const, uyeMiyim: false }),
      ),
    ]).then(
      ([profil, u]) => setHazirlik({ durum: 'hazir', profil, ...u }),
      (e) => setHazirlik({ durum: 'hata', tur: ekranHataTuru(e) }),
    );
  }, [kullaniciId]);

  useEffect(() => {
    hazirla();
  }, [hazirla]);

  const fotografSec = async () => {
    if (hazirlaniyor || gonderiliyor) return;
    setHata(null);
    const secim = await DocumentPicker.getDocumentAsync({ type: [...IZIN_VERILEN_TURLER], multiple: true, copyToCacheDirectory: true });
    if (secim.canceled || !secim.assets?.length) return;
    const adaylar = secim.assets.map((a) => ({ uri: a.uri, mimeType: a.mimeType ?? null, boyut: a.size ?? null }));
    const sorun = secimSorunu([...secilenler, ...adaylar]);
    if (sorun) {
      setHata(sorun);
      return;
    }
    setHazirlaniyor(true);
    try {
      const yeni: Onizleme[] = [];
      for (const a of adaylar) {
        const { width, height } = await Image.getSize(a.uri);
        onizlemeSayaci += 1;
        yeni.push({ ...a, genislik: Math.round(width), yukseklik: Math.round(height), anahtar: `o${onizlemeSayaci}` });
      }
      setSecilenler((l) => [...l, ...yeni]);
    } catch {
      setHata('Fotoğraf okunamadı. Başka bir fotoğraf seç.');
    } finally {
      setHazirlaniyor(false);
    }
  };

  const gonder = async () => {
    if (gonderiliyor || hazirlik.durum !== 'hazir') return;
    if (secilenler.length === 0) {
      setHata('Paylaşım için en az bir fotoğraf seçmen gerekiyor.');
      return;
    }
    setHata(null);
    setGonderiliyor(true);
    setIlerleme({ yuklenen: 0, toplam: secilenler.length });
    try {
      const sabit = hazirlik.profil?.sirketId ? ('sirket' as const) : null;
      const postId = await paylasimOlustur({
        istemciAnahtari: anahtar.current as string,
        aciklama,
        kitle: sabit ?? kitle,
        dosyalar: secilenler.map(({ anahtar: _a, ...g }) => g),
        ilerleme: (yuklenen, toplam) => setIlerleme({ yuklenen, toplam }),
      });
      /* Başarı yalnız tamamla döndükten sonra; akış dönüşte baştan okunur. */
      akisiEskit();
      router.replace({ pathname: '/paylasim/[id]', params: { id: postId } });
    } catch (e) {
      setHata(e instanceof SosyalHata ? e.message : 'Paylaşım tamamlanamadı. Bağlantını kontrol edip yeniden dene.');
      setGonderiliyor(false);
      setIlerleme(null);
    }
  };

  const baslik = <Stack.Screen options={{ ...BASLIK('Fotoğraf paylaş'), headerBackVisible: !gonderiliyor, gestureEnabled: !gonderiliyor }} />;

  if (oturum.durum === 'yukleniyor' || (kullaniciId && hazirlik.durum === 'yukleniyor')) {
    return (
      <View style={s.orta}>
        {baslik}
        <ActivityIndicator color={renk.vurgu} accessibilityLabel="Yükleniyor" />
      </View>
    );
  }
  if (oturum.durum === 'misafir') {
    return (
      <View style={s.sayfa}>
        {baslik}
        <View style={s.kutu}>
          <Text style={yazi.govde}>Paylaşım yapmak için giriş yap.</Text>
          <Pressable accessibilityRole="button" onPress={() => router.push('/giris')} style={s.anaDugme}>
            <Text style={s.anaDugmeMetni}>Giriş yap</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  if (hazirlik.durum === 'hata') {
    return (
      <View style={s.sayfa}>
        {baslik}
        <BaglantiHatasi tur={hazirlik.tur} onTekrar={hazirla} sunucuMetni="Sosyal profilin şu an okunamadı." />
      </View>
    );
  }
  if (hazirlik.durum !== 'hazir') return null;

  /* Ön koşul yoksa fotoğraf seçtirilmiyor (web: seçtirip sonra reddetmek olurdu). */
  if (!paylasabilirMi(hazirlik.profil)) {
    return (
      <View style={s.sayfa}>
        {baslik}
        <View style={s.kutu}>
          <Text style={[yazi.govde, s.kalin]}>{PAYLASIM_CUMLELERI['toplulukta-degil']}</Text>
          <Text style={yazi.ikincil}>Profil görünürlüğünü şimdilik stajimvar.com'daki profilinden açabilirsin.</Text>
        </View>
      </View>
    );
  }

  const sirketMi = Boolean(hazirlik.profil?.sirketId);
  const kilitli = gonderiliyor || hazirlaniyor;

  return (
    <View style={s.sayfa}>
      {baslik}
      <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
        <View style={s.izgara}>
          {secilenler.map((g, i) => (
            <View key={g.anahtar} style={s.onizleme}>
              <Image source={{ uri: g.uri }} style={s.onizlemeGorsel} resizeMode="cover" accessibilityLabel={`${i + 1}. fotoğraf`} accessibilityIgnoresInvertColors />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${i + 1}. fotoğrafı kaldır`}
                disabled={kilitli}
                onPress={() => setSecilenler((l) => l.filter((x) => x.anahtar !== g.anahtar))}
                style={({ pressed }) => [s.kaldir, pressed && s.basili]}
              >
                <Text style={s.kaldirMetni}>Kaldır</Text>
              </Pressable>
            </View>
          ))}
        </View>

        {secilenler.length < EN_FAZLA_FOTOGRAF ? (
          <Pressable accessibilityRole="button" onPress={fotografSec} disabled={kilitli} style={({ pressed }) => [s.ikinciDugme, (pressed || kilitli) && s.basili]}>
            {hazirlaniyor ? <ActivityIndicator color={renk.vurgu} /> : <Text style={s.ikinciDugmeMetni}>{secilenler.length ? 'Fotoğraf ekle' : 'Fotoğraf seç'}</Text>}
          </Pressable>
        ) : null}
        <Text style={yazi.kucuk}>
          {secilenler.length} / {EN_FAZLA_FOTOGRAF} fotoğraf · JPEG, PNG ya da WebP · her biri en çok 5 MB
        </Text>

        <Text style={yazi.ikincil}>Açıklama</Text>
        <TextInput
          value={aciklama}
          onChangeText={setAciklama}
          multiline
          maxLength={ACIKLAMA_SINIRI}
          editable={!gonderiliyor}
          accessibilityLabel="Açıklama"
          style={s.girdi}
        />
        <Text style={[yazi.kucuk, s.sayac]}>
          {aciklama.length} / {ACIKLAMA_SINIRI}
        </Text>

        {!sirketMi ? (
          <View style={s.kitle}>
            <Text style={[yazi.govde, s.kalin]}>Kimler görebilir?</Text>
            {hazirlik.uyeMiyim ? (
              <KapsamSecici<PaylasimKitlesi> secili={kitle} onSec={(k) => !kilitli && setKitle(k)} secenekler={KITLELER} />
            ) : (
              <Text style={[yazi.govde, s.kalin]}>Bağlantılarım</Text>
            )}
            <Text style={yazi.ikincil}>{KITLELER.find((k) => k.id === (hazirlik.uyeMiyim ? kitle : 'baglantilarim'))?.aciklama}</Text>
            {!hazirlik.uyeMiyim ? (
              <Text style={yazi.kucuk}>
                {hazirlik.uyelik === 'hata'
                  ? 'Grup üyeliğin okunamadı; "Alan grubum" bu yüzden kapalı. Paylaşımın bağlantılarına açılabilir.'
                  : '"Alan grubum" alan grubuna katılınca açılıyor (Topluluk › Topluluklar).'}
              </Text>
            ) : null}
          </View>
        ) : null}

        {hata ? (
          <Text style={s.hata} accessibilityLiveRegion="polite">
            {hata}
          </Text>
        ) : null}
        {ilerleme ? (
          <Text style={[yazi.ikincil, s.kalin]} accessibilityLiveRegion="polite">
            {ilerleme.yuklenen < ilerleme.toplam ? `Fotoğraflar yükleniyor… ${ilerleme.yuklenen} / ${ilerleme.toplam}` : 'Paylaşım tamamlanıyor…'}
          </Text>
        ) : null}

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: kilitli || secilenler.length === 0 }}
          disabled={kilitli || secilenler.length === 0}
          onPress={gonder}
          style={({ pressed }) => [s.anaDugme, (pressed || kilitli || secilenler.length === 0) && s.basili]}
        >
          <Text style={s.anaDugmeMetni}>{gonderiliyor ? 'Paylaşılıyor…' : 'Paylaş'}</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  icerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xxl },
  kutu: { margin: bosluk.l, padding: bosluk.l, gap: bosluk.s, borderRadius: kose.l, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar },
  kalin: { fontWeight: '700' },
  izgara: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  onizleme: { width: '31%', gap: bosluk.xs },
  onizlemeGorsel: { width: '100%', aspectRatio: 1, borderRadius: kose.s, backgroundColor: renk.iskelet },
  kaldir: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  kaldirMetni: { color: '#B91C1C', fontSize: 14, fontWeight: '700' },
  girdi: {
    minHeight: 100, borderWidth: 1, borderColor: renk.kenar, borderRadius: kose.m, padding: bosluk.m,
    fontSize: 15, color: renk.metin, backgroundColor: renk.yuzey, textAlignVertical: 'top',
  },
  sayac: { textAlign: 'right' },
  kitle: { gap: bosluk.s, padding: bosluk.l, borderRadius: kose.l, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar },
  hata: { color: '#B91C1C', fontSize: 14, fontWeight: '600' },
  basili: { opacity: 0.6 },
  anaDugme: { minHeight: 50, borderRadius: kose.m, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ikinciDugme: { minHeight: 48, borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center' },
  ikinciDugmeMetni: { color: renk.vurguKoyu, fontSize: 16, fontWeight: '700' },
});

import * as DocumentPicker from 'expo-document-picker';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useRef, useState, type ComponentRef } from 'react';
import { ActivityIndicator, Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BaglantiHatasi } from '../src/bilesenler/BaglantiHatasi';
import { GorselKontrol, type GorselKontrolKolu } from '../src/bilesenler/GorselKontrol';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { Simge, type SimgeAdi } from '../src/bilesenler/Simge';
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
  PAYLASIM_TURLERI,
  paylasabilirMi,
  paylasimOlustur,
  secimSorunu,
  SosyalHata,
  topluluklariGetir,
  type KendiSosyalProfilim,
  type PaylasimKitlesi,
  type PaylasimTuru,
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
  · İlk fotoğraf kapak; sıra Yukarı/Aşağı ile değişir (web'deki düğmeler).
  · Paylaşım türü isteğe bağlı; akıştaki süzgeç bunu okuyor.
  · Uygunsuz görsel süzgeci paylaşmadan önce telefonda çalışıyor
    (GorselKontrol.tsx); ilk fotoğraf seçilince bağlanıyor.
  · İlerleme gerçek sayıyla (yüklenen dosya / toplam); yüzde uydurulmuyor.
*/

type Hazirlik =
  | { durum: 'yukleniyor' }
  | { durum: 'hata'; tur: KatalogHataTuru }
  | { durum: 'hazir'; profil: KendiSosyalProfilim | null; uyelik: 'hazir' | 'hata'; uyeMiyim: boolean };

/* Web'in alt metin alanıyla aynı üst sınır. */
const ALT_METIN_SINIRI = 200;
type Onizleme = SecilenGorsel & { anahtar: string };

const KITLELER: { id: PaylasimKitlesi; etiket: string; aciklama: string }[] = [
  { id: 'baglantilarim', etiket: 'Bağlantılarım', aciklama: 'Yalnızca karşılıklı bağlantı kurduğun kişiler görür.' },
  { id: 'alan-toplulugum', etiket: 'Alan grubum', aciklama: 'Aynı alandaki, gruba katılmış herkes görür.' },
];

let onizlemeSayaci = 0;

export default function PaylasimOlusturEkrani() {
  const oturum = useOturum();
  const kullaniciId = oturum.durum === 'giris' ? oturum.kullaniciId : null;
  const kok = useRef<ComponentRef<typeof View>>(null);
  const [ustKenar, setUstKenar] = useState(0);
  const [hazirlik, setHazirlik] = useState<Hazirlik>({ durum: 'yukleniyor' });
  const [secilenler, setSecilenler] = useState<Onizleme[]>([]);
  const [aciklama, setAciklama] = useState('');
  const [kitle, setKitle] = useState<PaylasimKitlesi>('baglantilarim');
  const [tur, setTur] = useState<PaylasimTuru | null>(null);
  const [hazirlaniyor, setHazirlaniyor] = useState(false);
  const [gonderiliyor, setGonderiliyor] = useState(false);
  const [denetleniyor, setDenetleniyor] = useState(false);
  /* Bir kez açılınca kalıyor: fotoğraf kaldırılıp yenisi seçilince model yeniden inmesin. */
  const [denetimAcik, setDenetimAcik] = useState(false);
  const kontrol = useRef<GorselKontrolKolu>(null);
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
      setDenetimAcik(true);
    } catch {
      setHata('Fotoğraf okunamadı. Başka bir fotoğraf seç.');
    } finally {
      setHazirlaniyor(false);
    }
  };

  const tasi = (i: number, yon: -1 | 1) =>
    setSecilenler((l) => {
      const j = i + yon;
      if (j < 0 || j >= l.length) return l;
      const y = [...l];
      [y[i], y[j]] = [y[j], y[i]];
      return y;
    });

  const gonder = async () => {
    if (gonderiliyor || hazirlik.durum !== 'hazir') return;
    if (secilenler.length === 0) {
      setHata('Paylaşım için en az bir fotoğraf seçmen gerekiyor.');
      return;
    }
    setHata(null);
    setGonderiliyor(true);
    setDenetleniyor(true);
    try {
      const sabit = hazirlik.profil?.sirketId ? ('sirket' as const) : null;
      const postId = await paylasimOlustur({
        istemciAnahtari: anahtar.current as string,
        aciklama,
        kitle: sabit ?? kitle,
        tur: sabit ? null : tur,
        dosyalar: secilenler.map(({ anahtar: _a, ...g }) => g),
        denetle: async (bayt, mime) => kontrol.current?.denetle(bayt, mime) ?? 'calismadi',
        denetimBitti: () => {
          setDenetleniyor(false);
          setIlerleme({ yuklenen: 0, toplam: secilenler.length });
        },
        ilerleme: (yuklenen, toplam) => setIlerleme({ yuklenen, toplam }),
      });
      /* Başarı yalnız tamamla döndükten sonra; akış dönüşte baştan okunur. */
      akisiEskit();
      router.replace({ pathname: '/paylasim/[id]', params: { id: postId } });
    } catch (e) {
      setHata(e instanceof SosyalHata ? e.message : 'Paylaşım tamamlanamadı. Bağlantını kontrol edip yeniden dene.');
      setGonderiliyor(false);
      setDenetleniyor(false);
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
  const dolu = secilenler.length >= EN_FAZLA_FOTOGRAF;

  return (
    <View ref={kok} style={s.sayfa} onLayout={() => kok.current?.measureInWindow((_x: number, y: number) => setUstKenar(y))}>
      {baslik}
      {/* Birden çok fotoğrafta "Görselde ne var?" ve açıklama ekranın altına iniyor; klavyenin arkasında kalmasın. */}
      <KeyboardAvoidingView style={s.sayfa} behavior="padding" keyboardVerticalOffset={ustKenar}>
        <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled">
          <View style={s.kart}>
            <View style={s.secimSatiri}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: kilitli || dolu, busy: hazirlaniyor }}
                onPress={fotografSec}
                disabled={kilitli || dolu}
                style={({ pressed }) => [s.secim, (pressed || kilitli || dolu) && s.basili]}
              >
                {hazirlaniyor ? <ActivityIndicator size="small" color={renk.vurgu} /> : <Simge ad="image" boyut={16} renk={renk.vurguKoyu} />}
                <Text style={s.secimMetni}>{secilenler.length ? 'Fotoğraf ekle' : 'Fotoğraf seç'}</Text>
              </Pressable>
              <Text style={s.kucuk}>
                {secilenler.length} / {EN_FAZLA_FOTOGRAF} fotoğraf
              </Text>
            </View>
            <Text style={s.kucuk}>JPEG, PNG ya da WebP · her biri en çok 5 MB</Text>
            {/* Seçim yokken boş kutu yok: doldurulacak sabit sayıda yer varmış gibi görünürdü. */}
            {secilenler.map((g, i) => (
              <View key={g.anahtar} style={s.gorsel}>
                <View style={s.gorselUst}>
                  <Image source={{ uri: g.uri }} style={s.gorselResim} resizeMode="cover" accessible={false} accessibilityIgnoresInvertColors />
                  <View style={s.esnek}>
                    <Text style={s.gorselAdi}>
                      {i + 1}. fotoğraf{i === 0 ? ' (kapak)' : ''}
                    </Text>
                    <Text style={s.kucuk}>
                      {g.genislik}×{g.yukseklik} piksel
                    </Text>
                  </View>
                </View>
                <TextInput
                  value={g.alt ?? ''}
                  onChangeText={(alt) => setSecilenler((l) => l.map((x) => (x.anahtar === g.anahtar ? { ...x, alt } : x)))}
                  maxLength={ALT_METIN_SINIRI}
                  editable={!gonderiliyor}
                  placeholder="Görselde ne var? (isteğe bağlı)"
                  placeholderTextColor={renk.soluk}
                  accessibilityLabel={`${i + 1}. fotoğrafta ne var? İsteğe bağlı, ekran okuyucu için`}
                  style={s.altMetin}
                />
                <View style={s.siraDugmeleri}>
                  <SiraDugmesi simge="arrow-up" metin="Yukarı" etiket={`${i + 1}. fotoğrafı yukarı taşı`} kapali={kilitli || i === 0} onPress={() => tasi(i, -1)} />
                  <SiraDugmesi simge="arrow-down" metin="Aşağı" etiket={`${i + 1}. fotoğrafı aşağı taşı`} kapali={kilitli || i === secilenler.length - 1} onPress={() => tasi(i, 1)} />
                  <SiraDugmesi
                    simge="trash-2"
                    metin="Kaldır"
                    etiket={`${i + 1}. fotoğrafı kaldır`}
                    kapali={kilitli}
                    onPress={() => setSecilenler((l) => l.filter((x) => x.anahtar !== g.anahtar))}
                  />
                </View>
              </View>
            ))}
          </View>

          <View style={s.kart}>
            <Text style={s.kartBasligi}>Açıklama</Text>
            <TextInput
              value={aciklama}
              onChangeText={setAciklama}
              multiline
              maxLength={ACIKLAMA_SINIRI}
              editable={!gonderiliyor}
              accessibilityLabel="Açıklama"
              style={s.girdi}
            />
            <Text style={[s.kucuk, s.sayac]}>
              {aciklama.length} / {ACIKLAMA_SINIRI}
            </Text>
          </View>

          {!sirketMi ? (
            <>
              <View style={s.kart}>
                <Text style={s.kartBasligi}>
                  Paylaşım türü <Text style={s.istegeBagli}>(isteğe bağlı)</Text>
                </Text>
                <View style={s.turler} accessibilityLabel="Paylaşım türü">
                  {PAYLASIM_TURLERI.map((t) => {
                    const secili = tur === t.deger;
                    return (
                      <Pressable
                        key={t.deger}
                        accessibilityRole="button"
                        accessibilityState={{ selected: secili, disabled: kilitli }}
                        disabled={kilitli}
                        /* Seçili türe yeniden dokunmak seçimi kaldırır (web'deki davranış). */
                        onPress={() => setTur(secili ? null : t.deger)}
                        style={({ pressed }) => [s.tur, secili && s.turSecili, pressed && s.basili]}
                      >
                        <Text style={[s.turMetni, secili && s.turMetniSecili]}>{t.etiket}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={s.kart} accessibilityRole="radiogroup">
                <Text style={s.kartBasligi}>Kimler görebilir?</Text>
                {KITLELER.map((k) => {
                  /* Üye olmayanda kapalı ama görünür: neden kapalı olduğu altta yazıyor. */
                  const uyelikYok = k.id === 'alan-toplulugum' && !hazirlik.uyeMiyim;
                  const secili = kitle === k.id;
                  return (
                    <Pressable
                      key={k.id}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: secili, disabled: kilitli || uyelikYok }}
                      accessibilityLabel={`${k.etiket}. ${k.aciklama}`}
                      disabled={kilitli || uyelikYok}
                      onPress={() => setKitle(k.id)}
                      style={({ pressed }) => [s.kitle, secili && s.kitleSecili, (pressed || uyelikYok) && s.basili]}
                    >
                      <View style={[s.radyo, secili && s.radyoSecili]}>{secili ? <View style={s.radyoIc} /> : null}</View>
                      <View style={s.esnek}>
                        <Text style={s.kitleAdi}>{k.etiket}</Text>
                        <Text style={s.kucuk}>{k.aciklama}</Text>
                      </View>
                    </Pressable>
                  );
                })}
                {!hazirlik.uyeMiyim ? (
                  <>
                    <Text style={s.kucuk}>
                      {hazirlik.uyelik === 'hata'
                        ? 'Grup üyeliğin okunamadı; "Alan grubum" bu yüzden kapalı. Paylaşımın bağlantılarına açılabilir.'
                        : '"Alan grubum" alan grubuna katılınca açılıyor.'}
                    </Text>
                    <Pressable accessibilityRole="link" disabled={kilitli} onPress={() => router.push('/topluluklar')} style={({ pressed }) => [s.gruplar, pressed && s.basili]}>
                      <Text style={s.gruplarMetni}>Alan grupları</Text>
                    </Pressable>
                  </>
                ) : null}
              </View>
            </>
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

          <View style={s.eylemler}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: kilitli || secilenler.length === 0 }}
              disabled={kilitli || secilenler.length === 0}
              onPress={gonder}
              style={({ pressed }) => [s.anaDugme, s.esnek, (pressed || kilitli || secilenler.length === 0) && s.basili]}
            >
              <Text style={[s.anaDugmeMetni, s.ortali]} accessibilityLiveRegion="polite">
                {denetleniyor ? 'Fotoğraf kontrol ediliyor' : gonderiliyor ? 'Paylaşılıyor…' : 'Paylaş'}
              </Text>
            </Pressable>
            {/* Gönderim sırasında kilitli: yarıda çıkmak sunucuda taslak bırakırdı. */}
            <Pressable
              accessibilityRole="button"
              disabled={kilitli}
              onPress={() => (router.canGoBack() ? router.back() : router.navigate('/topluluk'))}
              style={({ pressed }) => [s.vazgec, (pressed || kilitli) && s.basili]}
            >
              <Text style={s.vazgecMetni}>Vazgeç</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      {denetimAcik ? <GorselKontrol ref={kontrol} /> : null}
    </View>
  );
}

function SiraDugmesi({ simge, metin, etiket, kapali, onPress }: { simge: SimgeAdi; metin: string; etiket: string; kapali: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={etiket}
      accessibilityState={{ disabled: kapali }}
      disabled={kapali}
      onPress={onPress}
      style={({ pressed }) => [s.sira, (pressed || kapali) && s.siraKapali]}
    >
      <Simge ad={simge} boyut={16} renk={renk.metinKoyu} />
      <Text style={s.siraMetni} numberOfLines={1}>
        {metin}
      </Text>
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.zemin },
  icerik: { padding: 10, gap: 10, paddingBottom: bosluk.xxl },
  esnek: { flex: 1, minWidth: 0 },
  kart: { gap: 10, padding: bosluk.m, borderRadius: kose.l, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.griKenar },
  kartBasligi: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  istegeBagli: { fontWeight: '400', color: renk.soluk },
  kucuk: { fontSize: 12, lineHeight: 17, color: renk.ikincil },
  kutu: { margin: bosluk.l, padding: bosluk.l, gap: bosluk.s, borderRadius: kose.l, backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar },
  kalin: { fontWeight: '700' },
  secimSatiri: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: bosluk.m, rowGap: bosluk.xs },
  secim: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: bosluk.s, borderRadius: kose.tam, borderWidth: 1, borderColor: '#BEDBFF', backgroundColor: renk.vurguZemin, paddingHorizontal: bosluk.l },
  secimMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },
  gorsel: { gap: bosluk.s, padding: bosluk.s, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.zemin },
  gorselUst: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  gorselResim: { width: 56, height: 56, borderRadius: kose.s, backgroundColor: renk.iskelet },
  gorselAdi: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: renk.metin },
  altMetin: {
    minHeight: 44, borderWidth: 1, borderColor: renk.kenar, borderRadius: kose.s, paddingHorizontal: bosluk.m,
    fontSize: 14, color: renk.metin, backgroundColor: renk.yuzey,
  },
  siraDugmeleri: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  sira: { flexGrow: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, paddingHorizontal: 10 },
  siraKapali: { opacity: 0.4 },
  siraMetni: { fontSize: 13, lineHeight: 18, fontWeight: '600', color: renk.metinKoyu },
  turler: { flexDirection: 'row', flexWrap: 'wrap', gap: bosluk.s },
  tur: { minHeight: 44, justifyContent: 'center', borderRadius: kose.tam, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, paddingHorizontal: bosluk.m },
  turSecili: { borderColor: renk.vurgu, backgroundColor: renk.vurgu },
  turMetni: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.metinKoyu },
  turMetniSecili: { color: renk.vurguMetin },
  girdi: {
    minHeight: 100, borderWidth: 1, borderColor: renk.kenar, borderRadius: kose.m, padding: bosluk.m,
    fontSize: 15, color: renk.metin, backgroundColor: renk.yuzey, textAlignVertical: 'top',
  },
  sayac: { textAlign: 'right' },
  kitle: { minHeight: 44, flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 10, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  kitleSecili: { borderColor: '#BEDBFF', backgroundColor: renk.vurguZemin },
  kitleAdi: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  radyo: { width: 18, height: 18, marginTop: 1, borderRadius: 9, borderWidth: 2, borderColor: renk.silik, alignItems: 'center', justifyContent: 'center' },
  radyoSecili: { borderColor: renk.vurgu },
  radyoIc: { width: 8, height: 8, borderRadius: 4, backgroundColor: renk.vurgu },
  gruplar: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
  gruplarMetni: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.vurguKoyu, textDecorationLine: 'underline' },
  eylemler: { flexDirection: 'row', gap: bosluk.s },
  hata: { color: '#B91C1C', fontSize: 14, fontWeight: '600' },
  basili: { opacity: 0.6 },
  anaDugme: { minHeight: 48, borderRadius: kose.tam, backgroundColor: renk.vurgu, alignItems: 'center', justifyContent: 'center' },
  anaDugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700' },
  ortali: { textAlign: 'center' },
  vazgec: { minHeight: 48, borderRadius: kose.tam, borderWidth: 1, borderColor: renk.nokta, backgroundColor: renk.yuzey, alignItems: 'center', justifyContent: 'center', paddingHorizontal: bosluk.xl },
  vazgecMetni: { color: renk.metinKoyu, fontSize: 15, fontWeight: '700' },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { BASLIK } from '../src/bilesenler/HesapFormu';
import { SirketLogosu } from '../src/bilesenler/SirketLogosu';
import { ilanlaraGit } from '../src/bilesenler/yonlendirme';
import { bosluk, kose, yazi } from '../src/tema/olcu';
import { renk } from '../src/tema/renkler';
import {
  ARAMA_YER_TUTUCU,
  ARAMA_GECIKMESI_MS,
  aramaKutusu,
  BOSALTMA_ERTELEMESI_MS,
  EN_AZ_HARF,
  BOLUM_SINIRI,
  etkinlikEslesmeleri,
  firsatEslesmeleri,
  ilanEslestirici,
  katalogKaynagi,
  kaynakYukleyici,
  sehirEslesmeleri,
  sirketEslesmeleri,
  sonucYokMu,
  type AramaKutusuDurumu,
  type KatalogIlerlemesi,
  type KaynakDurumu,
} from '../src/veri/birlesik-arama';
import { etkinlikTarihi, yayindakiEtkinlikler, type Etkinlik } from '../src/veri/etkinlik';
import { aramaIcinFirsatlar, type FirsatAramaSatiri } from '../src/veri/firsat';
import { supabaseAl } from '../src/veri/istemci';
import { hataTuru, katalogSayfasi, type KatalogHataTuru } from '../src/veri/katalog';
import { rehberAra, rehberleriOku, type Rehber } from '../src/veri/rehber';

/*
  BİRLEŞİK ARAMA (ana sayfa v3, kullanıcı kararı: "tüm içeriklerde arama
  çalışsın"). Ana sayfadaki arama kutusundan ve başlıktaki büyüteçten
  açılır; giriş otomatik odaklı. En az 2 harften sonra, yazma durunca
  300 ms beklenir (birlesik-arama.ts · aramaZamanlayici).
  Bölümler: İlanlar, Şirketler, Şehirler, Burslar ve Fırsatlar,
  Etkinlikler, Rehber. Kaynaklar ve süzgeçler birlesik-arama.ts başında.
  Kaynaklar ilk geçerli sorguda BİR KEZ okunur; sonraki harfler yalnız
  süzer. Her kaynak kendi durumunu taşır: biri düşerse o bölüm "Tekrar
  dene" gösterir, ötekiler sonuçlarını göstermeye devam eder. İlanlar,
  Şirketler ve Şehirler aynı katalog yükünden: katalog düşerse üçü
  birlikte düşer ve tek satırda söylenir.
  Eşleşmesi olmayan bölüm çizilmez. "Sonuç bulunamadı" yalnız her kaynak
  tam okunduğunda ve hiçbir bölümde eşleşme yokken.
  Boş girişte son aramalar YOK (kapsam dışı); yalnız kısa yönlendirme.
  Katalog (cihaz ölçümünden sonra, birlesik-arama.ts başı): oturum boyu
  ortak kaynak, sayfa sayfa kademeli sonuç; altta "Diğer ilanlar
  yükleniyor…", bir sayfa kalıcı düşerse eldeki eşleşmeler kalır ve
  yalnız küçük bir "Tekrar dene" satırı çıkar.
*/
type SimgeAdi = ComponentProps<typeof Ionicons>['name'];

/* Uygulama ömrü boyunca tek katalog kaynağı: ekran kapanıp açılınca katalog ikinci kez çekilmez (5 dk). */
let ortakKatalog: ReturnType<typeof katalogKaynagi> | null = null;
function katalogAl() {
  ortakKatalog ??= katalogKaynagi(({ imlec, anlik, sure }) => katalogSayfasi(supabaseAl(), { kapsam: 'all', imlec, anlik }, sure));
  return ortakKatalog;
}

export default function AramaEkrani() {
  /*
    Kutu, metin ve sorgu tek denetçide (birlesik-arama.ts · aramaKutusu).
    İki cihaz ölçümü: (1) yalnız value='' vermek klavyenin "oluşturuluyor"
    kelimesini silmedi, sonraki harfler eskisine eklendi; (2) clear() +
    kontrollü value sonrası kutu "cern" gösterirken arama tetiklenmedi.
    Bu yüzden kutu kontrolsüz ve × onu `anahtar` ile yeniden kuruyor.
  */
  const [kutu, setKutu] = useState<AramaKutusuDurumu>({ metin: '', sorgu: '', anahtar: 0 });
  /* × anında yalnız kutu yeniden kurulur; bölümlerin boşalması ertelenir (İlanlar sekmesiyle aynı sabit). */
  const denetci = useMemo(() => aramaKutusu(setKutu, ARAMA_GECIKMESI_MS, EN_AZ_HARF, BOSALTMA_ERTELEMESI_MS), []);
  useEffect(() => () => denetci.iptal(), [denetci]);
  const { metin, sorgu } = kutu;

  /*
    Odak: autoFocus bazı Android sürümlerinde geçiş bitmeden istenince
    klavyeyi açmıyor; kısa gecikmeyle bir kez daha. × sonrası yeniden
    kurulan kutu da odak alır (anahtar bağımlılığı).
  */
  const girdi = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    const t = setTimeout(() => girdi.current?.focus(), 150);
    return () => clearTimeout(t);
  }, [kutu.anahtar]);

  /* Katalog: ortak kaynağa abone; her sayfa geldikçe eldeki ilanlar. */
  const kaynak = useMemo(katalogAl, []);
  const [katalog, setKatalog] = useState<KatalogIlerlemesi>(() => kaynak.durum());
  useEffect(() => kaynak.abone(setKatalog), [kaynak]);
  const katalogYukle = useCallback(() => {
    kaynak.yukle();
  }, [kaynak]);

  const [firsat, setFirsat] = useState<KaynakDurumu<FirsatAramaSatiri[]>>({ durum: 'bekliyor' });
  const [etkinlik, setEtkinlik] = useState<KaynakDurumu<Etkinlik[]>>({ durum: 'bekliyor' });
  const [rehber, setRehber] = useState<KaynakDurumu<Rehber[]>>({ durum: 'bekliyor' });
  const firsatY = useMemo(() => kaynakYukleyici(() => aramaIcinFirsatlar(), setFirsat), []);
  const etkinlikY = useMemo(() => kaynakYukleyici(() => yayindakiEtkinlikler(), setEtkinlik), []);
  const rehberY = useMemo(() => kaynakYukleyici(() => rehberleriOku(), setRehber), []);

  /* İlk geçerli sorguda kaynaklar açılır; okunmuş kaynak yeniden istenmez (kaynakYukleyici). */
  useEffect(() => {
    if (!sorgu) return;
    /* Tamamlanmış ya da süren okumada istek açmaz; yarım kalmışsa kaldığı yerden sürer. */
    if (kaynak.durum().durum !== 'yarim') katalogYukle();
    firsatY.yukle();
    etkinlikY.yukle();
    rehberY.yukle();
  }, [sorgu, kaynak, katalogYukle, firsatY, etkinlikY, rehberY]);

  /* Yeni sorguda açılmış bölümler yeniden kapanır. */
  const [acik, setAcik] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => setAcik(new Set()), [sorgu]);
  const ac = (anahtar: string) => setAcik((o) => new Set(o).add(anahtar));

  const yuklenenIlanlar = katalog.ilanlar.length > 0 ? katalog.ilanlar : null;
  /* Her ilan bir sorgu için bir kez değerlendirilir; yeni sayfada yalnız yeniler. */
  const eslestir = useMemo(ilanEslestirici, []);
  const ilanlar = useMemo(() => (sorgu && yuklenenIlanlar ? eslestir(yuklenenIlanlar, sorgu) : []), [sorgu, yuklenenIlanlar, eslestir]);
  const sirketler = useMemo(() => (sorgu && yuklenenIlanlar ? sirketEslesmeleri(yuklenenIlanlar, sorgu) : []), [sorgu, yuklenenIlanlar]);
  const sehirler = useMemo(() => (sorgu && yuklenenIlanlar ? sehirEslesmeleri(yuklenenIlanlar, sorgu) : []), [sorgu, yuklenenIlanlar]);
  const firsatlar = useMemo(() => (sorgu && firsat.durum === 'veri' ? firsatEslesmeleri(firsat.veri, sorgu) : []), [sorgu, firsat]);
  const etkinlikler = useMemo(() => (sorgu && etkinlik.durum === 'veri' ? etkinlikEslesmeleri(etkinlik.veri, sorgu) : []), [sorgu, etkinlik]);
  const rehberler = useMemo(() => (sorgu && rehber.durum === 'veri' ? rehberAra(rehber.veri, sorgu) : []), [sorgu, rehber]);

  const katalogTamam = katalog.durum === 'tamam';
  const katalogSuruyor = katalog.durum === 'yukleniyor' || katalog.durum === 'bekliyor';
  const kaynaklarTamam = katalogTamam && firsat.durum === 'veri' && etkinlik.durum === 'veri' && rehber.durum === 'veri';
  /* Üstteki "Aranıyor…" yalnız henüz hiçbir sonuç kaynağı gelmemişken; katalogun kalanı altta ayrı satırda. */
  const digerleriSuruyor = [firsat, etkinlik, rehber].some((k) => k.durum === 'yukleniyor' || k.durum === 'bekliyor');
  const araniyor = digerleriSuruyor || (katalogSuruyor && katalog.ilanlar.length === 0);
  const bos = sonucYokMu(kaynaklarTamam, [ilanlar.length, sirketler.length, sehirler.length, firsatlar.length, etkinlikler.length, rehberler.length]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={BASLIK('Ara')} />
      <View style={s.ust}>
        <View style={s.aramaKutusu}>
          <Ionicons name="search" size={20} color={renk.soluk} />
          <TextInput
            key={kutu.anahtar}
            ref={girdi}
            autoFocus
            onChangeText={denetci.yaz}
            onSubmitEditing={(e) => denetci.gonder(e.nativeEvent.text)}
            placeholder={ARAMA_YER_TUTUCU}
            placeholderTextColor={renk.soluk}
            style={s.aramaGirdisi}
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Tüm içeriklerde ara"
          />
          {metin ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Aramayı temizle" onPress={denetci.temizle} hitSlop={4} style={s.temizle}>
              <Ionicons name="close-circle" size={20} color={renk.soluk} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {!sorgu ? (
        <Text style={[yazi.ikincil, s.yonlendirme]}>
          En az 2 harf yaz. İlanlarda, şirketlerde, şehirlerde, burslarda, etkinliklerde ve rehberlerde aranır.
        </Text>
      ) : (
        <ScrollView contentContainerStyle={s.icerik} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
          {araniyor ? (
            <View style={s.durumSatiri} accessibilityLiveRegion="polite">
              <ActivityIndicator color={renk.vurgu} />
              <Text style={yazi.ikincil}>Aranıyor…</Text>
            </View>
          ) : null}

          {katalog.durum === 'yarim' && katalog.ilanlar.length === 0 ? (
            <HataSatiri metin={hataMetni('İlanlar, şirketler ve şehirler', katalog.tur)} onTekrar={katalogYukle} />
          ) : null}
          {firsat.durum === 'hata' ? <HataSatiri metin={hataMetni('Burslar ve fırsatlar', hataTuru(firsat.hata))} onTekrar={() => firsatY.yukle()} /> : null}
          {etkinlik.durum === 'hata' ? <HataSatiri metin={hataMetni('Etkinlikler', hataTuru(etkinlik.hata))} onTekrar={() => etkinlikY.yukle()} /> : null}
          {rehber.durum === 'hata' ? <HataSatiri metin={hataMetni('Rehberler', hataTuru(rehber.hata))} onTekrar={() => rehberY.yukle()} /> : null}

          {bos ? <Text style={[yazi.govde, s.bos]}>“{sorgu}” için sonuç bulunamadı.</Text> : null}

          <Bolum baslik="İlanlar" adet={ilanlar.length} tumu={() => ilanlaraGit({ q: sorgu })}>
            {ilanlar.slice(0, BOLUM_SINIRI).map((i) => (
              <Satir
                key={i.id}
                sol={<SirketLogosu ad={i.sirket} adres={i.logo} boyut={40} />}
                baslik={i.baslik}
                alt={[i.sirket, i.konum].filter(Boolean).join(' · ')}
                onPress={() => router.push({ pathname: '/ilan/[id]', params: { id: i.id } })}
              />
            ))}
          </Bolum>

          <Bolum baslik="Şirketler" adet={sirketler.length} acik={acik.has('sirket')} onAc={() => ac('sirket')}>
            {(acik.has('sirket') ? sirketler : sirketler.slice(0, BOLUM_SINIRI)).map((sr) => (
              <Satir
                key={sr.ad}
                sol={<SirketLogosu ad={sr.ad} adres={sr.logo} boyut={40} />}
                baslik={sr.ad}
                alt="Yayındaki ilanlarını gör"
                onPress={() => ilanlaraGit({ q: sr.ad })}
              />
            ))}
          </Bolum>

          <Bolum baslik="Şehirler" adet={sehirler.length} acik={acik.has('sehir')} onAc={() => ac('sehir')}>
            {(acik.has('sehir') ? sehirler : sehirler.slice(0, BOLUM_SINIRI)).map((ad) => (
              <Satir key={ad} sol={<Simge ad="location-outline" />} baslik={ad} alt="Bu şehirdeki ilanları gör" onPress={() => ilanlaraGit({ q: ad })} />
            ))}
          </Bolum>

          {katalogSuruyor && katalog.ilanlar.length > 0 ? (
            <View style={s.durumSatiri} accessibilityLiveRegion="polite">
              <ActivityIndicator size="small" color={renk.soluk} />
              <Text style={yazi.kucuk}>Diğer ilanlar yükleniyor…</Text>
            </View>
          ) : katalog.durum === 'yarim' && katalog.ilanlar.length > 0 ? (
            <HataSatiri metin="İlanların bir kısmı yüklenemedi." onTekrar={katalogYukle} kucuk />
          ) : null}

          <Bolum baslik="Burslar ve Fırsatlar" adet={firsatlar.length} acik={acik.has('firsat')} onAc={() => ac('firsat')}>
            {(acik.has('firsat') ? firsatlar : firsatlar.slice(0, BOLUM_SINIRI)).map((f) => (
              <Satir
                key={f.id}
                sol={<SirketLogosu ad={f.organizationName || f.title} adres={f.organizationLogoUrl} boyut={40} />}
                baslik={f.title}
                alt={f.organizationName}
                onPress={() => router.push({ pathname: '/firsat/[id]', params: { id: f.id } })}
              />
            ))}
          </Bolum>

          <Bolum baslik="Etkinlikler" adet={etkinlikler.length} acik={acik.has('etkinlik')} onAc={() => ac('etkinlik')}>
            {(acik.has('etkinlik') ? etkinlikler : etkinlikler.slice(0, BOLUM_SINIRI)).map((e) => (
              <Satir
                key={e.id}
                sol={<Simge ad="calendar-outline" />}
                baslik={e.baslik}
                alt={etkinlikTarihi(e) ?? ''}
                onPress={() => router.push({ pathname: '/etkinlik/[id]', params: { id: e.id } })}
              />
            ))}
          </Bolum>

          <Bolum baslik="Rehber" adet={rehberler.length} acik={acik.has('rehber')} onAc={() => ac('rehber')}>
            {(acik.has('rehber') ? rehberler : rehberler.slice(0, BOLUM_SINIRI)).map((r) => (
              <Satir
                key={r.slug}
                sol={<Simge ad="book-outline" />}
                baslik={r.baslik}
                alt={r.ozet}
                onPress={() => router.push({ pathname: '/rehber/[slug]', params: { slug: r.slug } })}
              />
            ))}
          </Bolum>
        </ScrollView>
      )}
    </View>
  );
}

/* "Bağlantı yok" ile "sunucu yanıt vermedi" ayrı cümle (BaglantiHatasi ile aynı ayrım). */
function hataMetni(ne: string, tur: KatalogHataTuru): string {
  return tur === 'sunucu' ? `${ne} şu an aranamadı.` : `${ne} için bağlantı kurulamadı.`;
}

function HataSatiri({ metin, onTekrar, kucuk }: { metin: string; onTekrar: () => void; kucuk?: boolean }) {
  return (
    <View style={s.durumSatiri}>
      <Text style={[kucuk ? yazi.kucuk : yazi.ikincil, s.esnek]}>{metin}</Text>
      <Pressable accessibilityRole="button" onPress={onTekrar} hitSlop={8} style={s.tekrar}>
        <Text style={s.baglanti}>Tekrar dene</Text>
      </Pressable>
    </View>
  );
}

/*
  Bölüm: eşleşme yoksa hiç çizilmez. "Tümünü gör" yalnız sınırdan fazla
  sonuç varken: İlanlar'da sekmeye aynı sorguyla gider (orada tam liste
  ve süzgeçler var); öteki bölümlerin uygulamada sorgu alan bir liste
  ekranı yok, bu yüzden kalan sonuçlar burada açılır.
*/
function Bolum({
  baslik,
  adet,
  tumu,
  acik,
  onAc,
  children,
}: {
  baslik: string;
  adet: number;
  tumu?: () => void;
  acik?: boolean;
  onAc?: () => void;
  children: ReactNode;
}) {
  if (adet === 0) return null;
  const fazla = adet > BOLUM_SINIRI;
  const git = tumu ?? (acik ? undefined : onAc);
  return (
    <View style={s.bolum}>
      <View style={s.bolumUst}>
        <Text style={yazi.bolumBasligi} accessibilityRole="header">
          {baslik}
        </Text>
        {fazla && git ? (
          <Pressable accessibilityRole={tumu ? 'link' : 'button'} accessibilityLabel={`${baslik}: tümünü gör`} onPress={git} hitSlop={12} style={s.tumu}>
            <Text style={s.baglanti}>Tümünü gör</Text>
            <Ionicons name="chevron-forward" size={16} color={renk.vurgu} />
          </Pressable>
        ) : null}
      </View>
      <View style={s.kart}>{children}</View>
    </View>
  );
}

function Simge({ ad }: { ad: SimgeAdi }) {
  return (
    <View style={s.simge}>
      <Ionicons name={ad} size={20} color={renk.vurgu} />
    </View>
  );
}

function Satir({ sol, baslik, alt, onPress }: { sol: ReactNode; baslik: string; alt: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[baslik, alt].filter(Boolean).join(', ')}
      onPress={onPress}
      style={({ pressed }) => [s.satir, pressed && s.basili]}
    >
      {sol}
      <View style={s.metinler}>
        <Text style={s.satirBaslik} numberOfLines={2}>
          {baslik}
        </Text>
        {alt ? (
          <Text style={yazi.kucuk} numberOfLines={1}>
            {alt}
          </Text>
        ) : null}
      </View>
      <Ionicons name="chevron-forward" size={18} color={renk.soluk} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  ust: { paddingHorizontal: bosluk.l, paddingTop: bosluk.m, paddingBottom: bosluk.s },
  aramaKutusu: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.s,
    backgroundColor: renk.yuzey,
    borderWidth: 1,
    borderColor: renk.kenar,
    borderRadius: kose.tam,
    paddingLeft: bosluk.m,
  },
  aramaGirdisi: { flex: 1, minHeight: 48, fontSize: 15, color: renk.metin },
  temizle: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  yonlendirme: { paddingHorizontal: bosluk.l, paddingTop: bosluk.m },
  icerik: { padding: bosluk.l, paddingTop: bosluk.s, gap: bosluk.l, paddingBottom: bosluk.xxl },
  durumSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  esnek: { flex: 1 },
  tekrar: { minHeight: 44, justifyContent: 'center' },
  bos: { textAlign: 'center', color: renk.ikincil, paddingTop: bosluk.xl },
  bolum: { gap: bosluk.s },
  bolumUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.s },
  tumu: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 32 },
  kart: { backgroundColor: renk.yuzey, borderWidth: 1, borderColor: renk.kenar, borderRadius: kose.l, overflow: 'hidden' },
  satir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: bosluk.m,
    minHeight: 60,
    paddingVertical: bosluk.s,
    paddingHorizontal: bosluk.m,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: renk.kenar,
  },
  simge: { width: 40, height: 40, borderRadius: kose.m, backgroundColor: renk.vurguZemin, alignItems: 'center', justifyContent: 'center' },
  metinler: { flex: 1, minWidth: 0, gap: 2 },
  satirBaslik: { fontSize: 15, lineHeight: 20, fontWeight: '600', color: renk.metin },
  basili: { backgroundColor: renk.zemin },
  baglanti: { color: renk.vurgu, fontSize: 15, fontWeight: '700' },
});

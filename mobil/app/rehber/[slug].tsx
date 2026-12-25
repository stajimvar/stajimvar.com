import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { DevamListesi } from '../../src/bilesenler/DevamListesi';
import { LOGO_BASLIK } from '../../src/bilesenler/Logo';
import { Simge, type SimgeAdi } from '../../src/bilesenler/Simge';
import { webAdresineGit } from '../../src/bilesenler/yonlendirme';
import { rehberEylemleri, tarihMetni } from '../../src/ortak/ortak';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';
import { semaGorseli } from '../../src/veri/rehber-semalari';
import { bellektekiRehberler, konuBul, okumaDakika, rehberBul, rehberKapakAdresi, rehberleriOku, type Rehber } from '../../src/veri/rehber';
import { baglantiHedefi, govdeyiAyir, metinParcalari, parcaMetni, rehberBloklari, SITE, type Blok, type Parca } from '../../src/veri/rehber-html';

/*
  REHBER OKUMA (mobil B6-3) — web okuma sayfasının sırası (GuidePages ·
  RehberGirisi ve devamı): konu rozeti, başlık, özet, güncelleme; kısa
  cevap; gövde; sık sorulanlar; dayanak (yalnız kaynak yoksa, web'deki
  gibi); resmî kaynaklar; sıradaki adım.
  · `aciklama` web'de yalnız meta açıklaması; mobilde kullanıcı kararıyla
    (B6-3) özetin altında ikincil metin, doluysa ve özetten farklıysa.
  · Etkileşimli burs çakışma aracı yeniden yazılmadı; tek bilgi satırı
    ve web'deki rehber sayfasına bağlantı (rehber-html.ts).
  · Gövde HTML'i rehber-html.ts ile yerel bloklara çevriliyor; metin düşmüyor.
  · Bağlantı: /rehber/<slug> öğrenci rehberiyse uygulama içinde; öteki
    göreli adresler stajimvar.com'da, https dış adresler cihazın
    tarayıcısında. Başka şema açılmıyor.
  · Bölüm fotoğrafları kısa cevabın altında kart; içindekiler, numaralı
    başlıklar ve açılır sorular webin telefon düzeni (25 Aralık 2026).
  · Kaydet yok: uygulamada rehber kaydı okuyan ekran yok.
*/
type Durum = { durum: 'yukleniyor' } | { durum: 'hata'; tur: KatalogHataTuru } | { durum: 'veri'; rehber: Rehber | null };

export default function RehberOkuma() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [durum, setDurum] = useState<Durum>({ durum: 'yukleniyor' });

  const yukle = useCallback(() => {
    setDurum({ durum: 'yukleniyor' });
    rehberleriOku().then(
      (rehberler) => setDurum({ durum: 'veri', rehber: rehberBul(rehberler, slug) }),
      (e) => setDurum({ durum: 'hata', tur: hataTuru(e) }),
    );
  }, [slug]);

  useEffect(() => {
    yukle();
  }, [yukle]);

  return (
    <View style={s.sayfa}>
      <Stack.Screen options={LOGO_BASLIK('Rehber')} />
      {durum.durum === 'yukleniyor' ? (
        <View style={s.orta}>
          <ActivityIndicator color={renk.vurgu} accessibilityLabel="Rehber yükleniyor" />
        </View>
      ) : durum.durum === 'hata' ? (
        <BaglantiHatasi tur={durum.tur} onTekrar={yukle} sunucuMetni="Rehber şu an yüklenemedi." />
      ) : durum.rehber ? (
        <Okuma r={durum.rehber} />
      ) : (
        <View style={s.orta}>
          <Text style={[yazi.govde, s.ortaMetin]}>Bu rehber bulunamadı.</Text>
        </View>
      )}
    </View>
  );
}

/* Tarayıcı açılamazsa sessiz kalır; ekran çökmez. */
const disAc = (adres: string) => Linking.openURL(adres).catch(() => undefined);

/** Bağlantı kuralı tek yerde: öğrenci rehberi uygulamada, gerisi tarayıcıda, güvensiz şema hiç. */
function baglantiAc(href: string) {
  const hedef = baglantiHedefi(href);
  if (!hedef) return;
  if (hedef.tur === 'dis') {
    /* Site içi adresin uygulamada ekranı varsa orada (ilanlar, burslar…), yoksa tarayıcıda. */
    if (href.trim().startsWith('/')) webAdresineGit(href.trim());
    else disAc(hedef.adres);
    return;
  }
  const liste = bellektekiRehberler();
  if (liste && rehberBul(liste, hedef.slug)) router.push({ pathname: '/rehber/[slug]', params: { slug: hedef.slug } });
  else disAc(`${SITE}/rehber/${hedef.slug}`);
}

function Okuma({ r }: { r: Rehber }) {
  const { fotograflar, govde } = useMemo(() => govdeyiAyir(rehberBloklari(r.html)), [r.html]);
  const basliklar = useMemo(() => govde.flatMap((b, i) => (b.tur === 'baslik' ? [{ i, metin: parcaMetni(b.parcalar).trim() }] : [])), [govde]);
  /* Yazar başlıkları kendi numaraladıysa bizim sayımız eklenmiyor ("1. 1. …" olurdu). */
  const kendiNumarasi = basliklar.some((b) => /^\d+[.)]\s/.test(b.metin));
  const konu = konuBul(r.konu);
  const tarih = r.guncelleme ? tarihMetni(r.guncelleme) || null : null;
  const kaynakVar = r.kaynaklar.length > 0;
  /* Açıklama yalnız doluysa ve özeti birebir tekrar etmiyorsa (kullanıcı kararı, B6-3). */
  const aciklama = r.aciklama.trim() && r.aciklama.trim() !== r.ozet.trim() ? r.aciklama.trim() : null;

  const kaydirici = useRef<ComponentRef<typeof ScrollView>>(null);
  const govdeY = useRef(0);
  const baslikY = useRef<Record<number, number>>({});
  const bolumeGit = (i: number) => {
    const y = baslikY.current[i];
    if (y !== undefined) kaydirici.current?.scrollTo({ y: govdeY.current + y - bosluk.m, animated: true });
  };

  return (
    <ScrollView ref={kaydirici} contentContainerStyle={s.icerik}>
      <Pressable accessibilityRole="link" onPress={() => router.navigate({ pathname: '/rehber', params: { konu: r.konu } })} style={({ pressed }) => [s.geri, pressed && s.basili]}>
        <Simge ad="arrow-left" boyut={16} renk={renk.vurguKoyu} />
        <Text style={s.geriMetni}>Tüm rehberler</Text>
      </Pressable>
      <View style={s.giris}>
        {konu ? <Text style={s.konu} accessibilityLabel={konu.etiket}>{konu.etiket.toLocaleUpperCase('tr')}</Text> : null}
        <Text style={s.baslik} accessibilityRole="header" selectable>{r.baslik}</Text>
        {r.ozet ? <Text style={s.ozet} selectable>{r.ozet}</Text> : null}
        <View style={s.kunye}>
          <Kunye simge="clock" metin={`${okumaDakika(r)} dk okuma`} />
          {basliklar.length > 0 ? <Kunye simge="list" metin={`${basliklar.length} bölüm`} /> : null}
          {tarih ? <Kunye simge="calendar" metin={tarih} /> : null}
        </View>
        {aciklama ? <Text style={yazi.ikincil} selectable>{aciklama}</Text> : null}
      </View>
      <Temsili adres={rehberKapakAdresi(r.slug)} alt="" oran={16 / 9} yuvarlak />

      {r.hizliCevap ? (
        <View style={[s.kart, s.kisaCevap]}>
          <View style={s.kisaCevapBaslik}>
            <Simge ad="info" boyut={17} renk={renk.vurgu} />
            <Text style={s.kisaCevapEtiket} accessibilityRole="header">Kısa cevap</Text>
          </View>
          <Satir parcalar={metinParcalari(r.hizliCevap)} stil={s.metin} />
        </View>
      ) : null}

      {fotograflar.map((f) => (
        <View key={f.adres} style={s.fotoKart}>
          <Temsili adres={f.adres} alt={f.alt} oran={f.oran ?? 16 / 9} />
          <View style={s.fotoMetin}>
            <Text style={s.fotoBaslik} selectable>{f.baslik}</Text>
            {f.ozet ? <Text style={s.fotoOzet} selectable>{f.ozet}</Text> : null}
          </View>
        </View>
      ))}

      {/* Dört başlıktan az yazıda içindekiler gereksiz (web RehberOkuma). */}
      {basliklar.length >= 4 ? (
        <Acilir ust={<Text style={s.acilirBaslik}>İçindekiler · {basliklar.length} bölüm</Text>} simge="list">
          {basliklar.map((b, n) => (
            <Pressable key={b.i} accessibilityRole="link" onPress={() => bolumeGit(b.i)} style={({ pressed }) => [s.icindekiler, pressed && s.basili]}>
              {kendiNumarasi ? null : (
                <View style={s.kucukNumara}>
                  <Text style={s.kucukNumaraMetni}>{n + 1}</Text>
                </View>
              )}
              <Text style={s.icindekilerMetni}>{b.metin}</Text>
            </Pressable>
          ))}
        </Acilir>
      ) : null}

      {govde.length ? (
        <View style={s.govde} onLayout={(e) => (govdeY.current = e.nativeEvent.layout.y)}>
          {govde.map((b, i) => {
            const sira = basliklar.findIndex((x) => x.i === i);
            if (sira < 0) return <BlokCiz key={i} b={b} slug={r.slug} />;
            return (
              <View key={i} style={[s.bolumBasligi, i > 0 && s.baslikUst]} onLayout={(e) => (baslikY.current[i] = e.nativeEvent.layout.y)}>
                {kendiNumarasi ? null : (
                  <View style={s.numara}>
                    <Text style={s.numaraMetni}>{sira + 1}</Text>
                  </View>
                )}
                <Text style={s.bolumMetni} accessibilityRole="header" selectable>{basliklar[sira].metin}</Text>
              </View>
            );
          })}
        </View>
      ) : null}

      {r.sss.length ? (
        <View style={s.sss}>
          <Text style={s.altBaslik} accessibilityRole="header">Sık sorulanlar</Text>
          {r.sss.map((x, i) => (
            <Acilir key={i} ust={<Text style={s.soru}>{x.soru}</Text>}>
              <View style={s.cevap}>
                <Satir parcalar={metinParcalari(x.cevap)} stil={s.metin} />
              </View>
            </Acilir>
          ))}
        </View>
      ) : null}

      {!kaynakVar && r.dayanak ? (
        <Bolum baslik="Bu rehber neye dayanıyor">
          <Text style={[yazi.govde, s.ikincil]} selectable>{r.dayanak}</Text>
        </Bolum>
      ) : null}

      {kaynakVar ? (
        <Bolum baslik="Resmî kaynaklar">
          {r.kaynaklar.map((k, i) => {
            const guvenli = /^https:\/\//i.test(k.adres);
            const meta = [k.kurum, k.tur === 'belge' ? 'Doğrudan sayfa' : 'Kurumun ana sayfası', tarih ? `Erişim: ${tarih}` : null]
              .filter(Boolean)
              .join(' · ');
            return (
              <View key={i} style={[s.kaynak, i > 0 && s.ayirici]}>
                {guvenli ? (
                  <Pressable
                    accessibilityRole="link"
                    accessibilityHint="Kaynağı tarayıcıda açar"
                    onPress={() => disAc(k.adres)}
                    style={({ pressed }) => [s.kaynakBag, pressed && s.basili]}
                  >
                    <Text style={[s.bag, s.kaynakEtiket]}>{k.etiket}</Text>
                    <Simge ad="external-link" boyut={15} renk={renk.vurgu} />
                  </Pressable>
                ) : (
                  <Text style={[yazi.govde, s.kaynakEtiket]} selectable>{k.etiket}</Text>
                )}
                <Text style={[yazi.kucuk, s.ikincil]}>{meta}</Text>
                {k.destekledigi ? <Text style={[yazi.ikincil, s.destek]} selectable>Neyi doğruluyor: {k.destekledigi}</Text> : null}
              </View>
            );
          })}
        </Bolum>
      ) : null}

      {r.sonrakiAdim ? (
        <Bolum baslik="Sıradaki adım">
          {r.sonrakiAdim.aciklama ? <Text style={[yazi.govde, s.ikincil]}>{r.sonrakiAdim.aciklama}</Text> : null}
          {baglantiHedefi(r.sonrakiAdim.yol) ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => baglantiAc(r.sonrakiAdim!.yol)}
              style={({ pressed }) => [s.dugme, pressed && s.basili]}
            >
              <Text style={s.dugmeMetni}>{r.sonrakiAdim.etiket}</Text>
              <Simge ad="arrow-right" boyut={17} renk={renk.vurguMetin} />
            </Pressable>
          ) : (
            <Text style={yazi.kartBasligi}>{r.sonrakiAdim.etiket}</Text>
          )}
        </Bolum>
      ) : null}
      <DevamListesi eylemler={rehberEylemleri(r.slug)} />
    </ScrollView>
  );
}

function Kunye({ simge, metin }: { simge: SimgeAdi; metin: string }) {
  return (
    <View style={s.kunyeOgesi}>
      <Simge ad={simge} boyut={15} renk={renk.ikincil} />
      <Text style={s.kunyeMetni}>{metin}</Text>
    </View>
  );
}

/* Üretilmiş fotoğraf: webdeki gibi üstünde "Temsili görsel" yazıyor. Yüklenemezse hiç çizilmez. */
function Temsili({ adres, alt, oran, yuvarlak }: { adres: string; alt: string; oran: number; yuvarlak?: boolean }) {
  const [hata, setHata] = useState(false);
  if (hata) return null;
  return (
    <View style={yuvarlak && s.yuvarlak}>
      <Image source={{ uri: adres }} resizeMode="cover" onError={() => setHata(true)} style={[s.gorselZemini, s.gorselBoyu, { aspectRatio: oran }]} accessible={Boolean(alt)} accessibilityLabel={alt || undefined} />
      <Text style={s.temsili}>Temsili görsel</Text>
    </View>
  );
}

/* Web <details>: kapalı başlar, dokununca açılır. */
function Acilir({ ust, simge, children }: { ust: ReactNode; simge?: SimgeAdi; children: ReactNode }) {
  const [acik, setAcik] = useState(false);
  return (
    <View style={s.acilir}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: acik }} onPress={() => setAcik(!acik)} style={({ pressed }) => [s.acilirUst, pressed && s.basili]}>
        {simge ? <Simge ad={simge} boyut={17} renk={renk.vurgu} /> : null}
        <View style={s.maddeMetni}>{ust}</View>
        <Simge ad={acik ? 'chevron-up' : 'chevron-down'} boyut={18} renk={renk.silik} />
      </Pressable>
      {acik ? <View style={s.acilirGovde}>{children}</View> : null}
    </View>
  );
}

function Bolum({ baslik, children }: { baslik: string; children: ReactNode }) {
  return (
    <View style={s.kart}>
      <Text style={yazi.bolumBasligi} accessibilityRole="header">{baslik}</Text>
      {children}
    </View>
  );
}

/* Satır içi parçalar: kalın ve bağlantı; '\n' satır sonu olarak kalıyor. */
function Satir({ parcalar, stil }: { parcalar: Parca[]; stil: StyleProp<TextStyle> }) {
  return (
    <Text style={stil} selectable>
      {parcalar.map((p, i) =>
        p.adres && baglantiHedefi(p.adres) ? (
          <Text key={i} style={[s.bag, p.kalin && s.kalin]} accessibilityRole="link" onPress={() => baglantiAc(p.adres!)}>
            {p.metin}
          </Text>
        ) : p.kalin ? (
          <Text key={i} style={s.kalin}>{p.metin}</Text>
        ) : (
          p.metin
        ),
      )}
    </Text>
  );
}

function BlokCiz({ b, slug }: { b: Blok; slug: string }) {
  switch (b.tur) {
    case 'baslik':
      return (
        <Text style={yazi.bolumBasligi} accessibilityRole="header" selectable>
          {parcaMetni(b.parcalar)}
        </Text>
      );
    case 'paragraf':
      return <Satir parcalar={b.parcalar} stil={s.metin} />;
    case 'not':
      return <Satir parcalar={b.parcalar} stil={yazi.ikincil} />;
    case 'liste':
      return (
        <View style={s.liste}>
          {b.maddeler.map((m, i) => (
            <View key={i} style={s.madde}>
              <View style={b.sirali ? s.adim : s.onay}>
                {b.sirali ? <Text style={s.adimMetni}>{m.numara}</Text> : <Simge ad="check" boyut={12} renk={renk.vurgu} />}
              </View>
              <View style={s.maddeMetni}>
                <Satir parcalar={m.parcalar} stil={s.metin} />
              </View>
            </View>
          ))}
        </View>
      );
    case 'gorsel':
      return <Gorsel adres={b.adres} oran={b.oran} alt={b.alt} />;
    case 'sema': {
      /*
        Haritadaki şema yerel PNG (rehber-semalari.ts); alt metni görselin
        altında da yazılı, çünkü şemanın anlattığı süreç orada metin olarak
        duruyor. Haritada olmayan (sonradan eklenen) şema için web bağlantısı.
      */
      const yerel = semaGorseli(b.yol);
      return yerel != null ? (
        <View style={s.liste}>
          <View style={s.semaKabi}>
            <Image
              source={yerel}
              style={[s.gorselBoyu, { aspectRatio: b.oran ?? 1 }]}
              resizeMode="contain"
              accessible={Boolean(b.alt)}
              accessibilityRole={b.alt ? 'image' : undefined}
              accessibilityLabel={b.alt || undefined}
            />
          </View>
          {b.alt ? <Text style={yazi.ikincil} selectable importantForAccessibility="no">{b.alt}</Text> : null}
        </View>
      ) : (
        <View style={s.kutu}>
          {b.alt ? <Text style={yazi.ikincil} selectable>{b.alt}</Text> : null}
          <DisBaglanti etiket="Şemayı stajimvar.com'da aç" adres={b.adres} />
        </View>
      );
    }
    case 'tablo':
      return (
        <View style={s.liste}>
          {b.baslik.length ? <Satir parcalar={b.baslik} stil={yazi.ikincil} /> : null}
          {b.satirlar.map((satir, i) => (
            <View key={i} style={s.tabloSatiri}>
              {satir.map((h, j) =>
                h.etiket ? (
                  <Text key={j} style={yazi.govde} selectable>
                    <Text style={s.hucreEtiketi}>{h.etiket}: </Text>
                    {h.parcalar.map((p, k) =>
                      p.adres && baglantiHedefi(p.adres) ? (
                        <Text key={k} style={s.bag} accessibilityRole="link" onPress={() => baglantiAc(p.adres!)}>{p.metin}</Text>
                      ) : (
                        <Text key={k} style={p.kalin ? s.kalin : undefined}>{p.metin}</Text>
                      ),
                    )}
                  </Text>
                ) : (
                  <Satir key={j} parcalar={h.parcalar} stil={yazi.govde} />
                ),
              )}
            </View>
          ))}
        </View>
      );
    case 'kod':
      return (
        <View style={s.kod}>
          <Text style={s.kodMetni} selectable>{b.metin}</Text>
        </View>
      );
    case 'tanim':
      return (
        <View style={s.liste}>
          {b.ogeler.map((o, i) => (
            <View key={i}>
              {o.terim.length ? <Satir parcalar={o.terim} stil={[yazi.ikincil, s.kalin]} /> : null}
              <Satir parcalar={o.tanim} stil={yazi.govde} />
            </View>
          ))}
        </View>
      );
    case 'etkilesim':
      return (
        <View style={s.kutu}>
          <Text style={yazi.govde}>
            {slug === 'burs-cakisma' ? 'Burs çakışma aracı' : 'Bu bölümdeki etkileşimli araç'} stajimvar.com'da çalışıyor.
          </Text>
          <DisBaglanti etiket="Aracı stajimvar.com'da aç" adres={`${SITE}/rehber/${slug}`} />
        </View>
      );
  }
}

function DisBaglanti({ etiket, adres }: { etiket: string; adres: string }) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityHint="Tarayıcıda açar"
      onPress={() => disAc(adres)}
      style={({ pressed }) => [s.kaynakBag, pressed && s.basili]}
    >
      <Text style={s.bag}>{etiket}</Text>
      <Simge ad="external-link" boyut={15} renk={renk.vurgu} />
    </Pressable>
  );
}

/* Görsel yüklenemezse alt metni yazılıyor: içerik boş kutuyla kaybolmuyor. */
function Gorsel({ adres, oran, alt }: { adres: string; oran: number | null; alt: string }) {
  const [hata, setHata] = useState(false);
  if (hata) return alt ? <Text style={[yazi.ikincil, s.kutu]}>{alt}</Text> : null;
  return (
    <Image
      source={{ uri: adres }}
      style={[s.gorsel, s.gorselBoyu, { aspectRatio: oran ?? 16 / 9 }]}
      resizeMode="cover"
      accessible={Boolean(alt)}
      accessibilityRole={alt ? 'image' : undefined}
      accessibilityLabel={alt || undefined}
      onError={() => setHata(true)}
    />
  );
}

const s = StyleSheet.create({
  sayfa: { flex: 1, backgroundColor: renk.zemin },
  orta: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: bosluk.xl },
  ortaMetin: { color: renk.ikincil, textAlign: 'center' },
  icerik: { padding: bosluk.l, gap: bosluk.m, paddingBottom: bosluk.xxl },
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, padding: bosluk.l, gap: bosluk.m },
  ikincil: { color: renk.ikincil },
  kisaCevap: { backgroundColor: '#F5F9FF', borderColor: renk.vurguKenar, gap: bosluk.s },
  kisaCevapBaslik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  kisaCevapEtiket: { fontSize: 14, fontWeight: '700', color: renk.vurguKoyu },
  baslikUst: { marginTop: bosluk.m },
  liste: { gap: bosluk.s },
  madde: { flexDirection: 'row', gap: bosluk.s },
  maddeMetni: { flex: 1, minWidth: 0 },
  gorsel: { borderRadius: kose.m, backgroundColor: renk.iskelet },
  /*
    Yerel require görseli @2x son eki olmadığı için 1x sayılıyor ve RN
    Image ona kendi piksel boyunu (800 genişlik) stil olarak veriyor;
    Pixel_8'de şema kartın sağından taştı. Genişlik %100 + yükseklik
    açıkça boş + oran: boyu kap genişliği belirliyor. Uzak webp de aynı
    kalıpla (uri'de içsel boy yok ama kural tek yerde).
  */
  gorselBoyu: { width: '100%', height: undefined, maxWidth: '100%', alignSelf: 'stretch' },
  semaKabi: { width: '100%', overflow: 'hidden', borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  kutu: { backgroundColor: renk.zemin, borderRadius: kose.m, padding: bosluk.m, gap: bosluk.xs },
  tabloSatiri: { borderWidth: 1, borderColor: renk.griKenar, borderRadius: kose.m, padding: bosluk.m, gap: bosluk.xs },
  hucreEtiketi: { fontWeight: '700', color: renk.ikincil },
  kod: { backgroundColor: renk.zemin, borderRadius: kose.m, borderWidth: 1, borderColor: renk.griKenar, padding: bosluk.m },
  kodMetni: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 13, lineHeight: 19, color: renk.metin },
  ayirici: { borderTopWidth: 1, borderTopColor: renk.griKenar, paddingTop: bosluk.m },
  kaynak: { gap: 2 },
  kaynakBag: { flexDirection: 'row', alignItems: 'center', gap: bosluk.xs, minHeight: 44, alignSelf: 'flex-start' },
  kaynakEtiket: { flexShrink: 1 },
  destek: { marginTop: bosluk.xs },
  bag: { color: renk.vurgu, fontWeight: '600' },
  kalin: { fontWeight: '700', color: renk.metin },
  dugme: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: bosluk.xs,
    minHeight: 48,
    paddingHorizontal: bosluk.l,
    borderRadius: kose.m,
    backgroundColor: renk.vurgu,
  },
  dugmeMetni: { color: renk.vurguMetin, fontSize: 16, fontWeight: '700', textAlign: 'center', flexShrink: 1 },
  geri: { minHeight: 44, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6 },
  geriMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.vurguKoyu },
  giris: { gap: 8 },
  konu: { alignSelf: 'flex-start', paddingHorizontal: 12, paddingVertical: 4, borderRadius: kose.tam, overflow: 'hidden', backgroundColor: renk.vurguZemin, fontSize: 12, lineHeight: 16, fontWeight: '700', letterSpacing: 0.4, color: renk.vurguKoyu },
  baslik: { fontSize: 24, lineHeight: 31, fontWeight: '800', letterSpacing: -0.5, color: renk.metin },
  ozet: { fontSize: 16, lineHeight: 24, color: renk.ikincil },
  kunye: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 16, rowGap: 4 },
  kunyeOgesi: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  kunyeMetni: { fontSize: 14, lineHeight: 20, fontWeight: '500', color: renk.ikincil },
  yuvarlak: { borderRadius: kose.l, overflow: 'hidden' },
  gorselZemini: { backgroundColor: renk.gri },
  temsili: { position: 'absolute', right: 8, bottom: 8, paddingHorizontal: 10, paddingVertical: 2, borderRadius: kose.tam, overflow: 'hidden', backgroundColor: 'rgba(255,255,255,0.9)', fontSize: 12, lineHeight: 16, fontWeight: '600', color: renk.metinKoyu },
  fotoKart: { borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey, overflow: 'hidden' },
  fotoMetin: { gap: 4, padding: bosluk.l },
  fotoBaslik: { fontSize: 16, lineHeight: 22, fontWeight: '800', color: renk.metin },
  fotoOzet: { fontSize: 15, lineHeight: 23, color: renk.ikincil },
  metin: { fontSize: 16, lineHeight: 27, color: renk.metinKoyu },
  acilir: { borderRadius: kose.l, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  acilirUst: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: bosluk.l, paddingVertical: 12 },
  acilirBaslik: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  acilirGovde: { paddingBottom: bosluk.m },
  icindekiler: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: bosluk.l },
  icindekilerMetni: { flex: 1, fontSize: 14, lineHeight: 20, color: renk.metinKoyu },
  kucukNumara: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.vurguZemin },
  kucukNumaraMetni: { fontSize: 11, lineHeight: 15, fontWeight: '700', color: renk.vurguKoyu },
  govde: { gap: bosluk.l, padding: 20, borderRadius: 24, borderWidth: 1, borderColor: renk.griKenar, backgroundColor: renk.yuzey },
  bolumBasligi: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m },
  bolumMetni: { flex: 1, fontSize: 19, lineHeight: 25, fontWeight: '800', color: renk.metin },
  numara: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.vurgu, backgroundImage: 'linear-gradient(135deg, #2563EB, #60A5FA)' },
  numaraMetni: { fontSize: 15, lineHeight: 20, fontWeight: '800', color: renk.vurguMetin },
  adim: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.vurgu },
  adimMetni: { fontSize: 13, lineHeight: 18, fontWeight: '700', color: renk.vurguMetin },
  onay: { width: 21, height: 21, marginTop: 3, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: renk.vurguKenar },
  sss: { gap: 10, marginTop: bosluk.m },
  altBaslik: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4, color: renk.metin },
  soru: { fontSize: 16, lineHeight: 22, fontWeight: '700', color: renk.metin },
  cevap: { paddingHorizontal: bosluk.l },
  basili: { opacity: 0.85 },
});

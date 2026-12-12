import Ionicons from '@expo/vector-icons/Ionicons';
import * as Linking from 'expo-linking';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View, type StyleProp, type TextStyle } from 'react-native';
import { BaglantiHatasi } from '../../src/bilesenler/BaglantiHatasi';
import { BASLIK } from '../../src/bilesenler/HesapFormu';
import { Rozet } from '../../src/bilesenler/Rozet';
import { bosluk, kose, yazi } from '../../src/tema/olcu';
import { renk } from '../../src/tema/renkler';
import { hataTuru, type KatalogHataTuru } from '../../src/veri/katalog';
import { semaGorseli } from '../../src/veri/rehber-semalari';
import { bellektekiRehberler, konuBul, rehberBul, rehberleriOku, type Rehber } from '../../src/veri/rehber';
import { baglantiHedefi, metinParcalari, parcaMetni, rehberBloklari, SITE, type Blok, type Parca } from '../../src/veri/rehber-html';
import { gunTarihi, guncellemeMetni } from './konu/[konu]';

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
  · Paylaş/kaydet yok (kapsam dışı). Uzun metin seçilebilir.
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
      <Stack.Screen options={BASLIK('Rehber')} />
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
    disAc(hedef.adres);
    return;
  }
  const liste = bellektekiRehberler();
  if (liste && rehberBul(liste, hedef.slug)) router.push({ pathname: '/rehber/[slug]', params: { slug: hedef.slug } });
  else disAc(`${SITE}/rehber/${hedef.slug}`);
}

function Okuma({ r }: { r: Rehber }) {
  const bloklar = useMemo(() => rehberBloklari(r.html), [r.html]);
  const konu = konuBul(r.konu);
  const tarih = guncellemeMetni(r.guncelleme);
  const kaynakVar = r.kaynaklar.length > 0;
  /* Açıklama yalnız doluysa ve özeti birebir tekrar etmiyorsa (kullanıcı kararı, B6-3). */
  const aciklama = r.aciklama.trim() && r.aciklama.trim() !== r.ozet.trim() ? r.aciklama.trim() : null;
  return (
    <ScrollView contentContainerStyle={s.icerik}>
      <View style={s.kart}>
        {konu ? (
          <View style={s.rozetler}>
            <Rozet metin={konu.etiket} tur="vurgu" />
          </View>
        ) : null}
        <Text style={yazi.ekranBasligi} accessibilityRole="header" selectable>{r.baslik}</Text>
        {r.ozet ? <Text style={[yazi.govde, s.ikincil]} selectable>{r.ozet}</Text> : null}
        {aciklama ? <Text style={yazi.ikincil} selectable>{aciklama}</Text> : null}
        {tarih ? <Text style={yazi.ikincil}>{tarih}</Text> : null}
      </View>

      {r.hizliCevap ? (
        <View style={[s.kart, s.kisaCevap]}>
          <View style={s.kisaCevapBaslik}>
            <Ionicons name="bulb-outline" size={18} color={renk.vurgu} importantForAccessibility="no" />
            <Text style={s.kisaCevapEtiket} accessibilityRole="header">Kısa cevap</Text>
          </View>
          <Satir parcalar={metinParcalari(r.hizliCevap)} stil={yazi.govde} />
        </View>
      ) : null}

      {bloklar.length ? (
        <View style={s.kart}>
          {bloklar.map((b, i) => (
            <BlokCiz key={i} b={b} slug={r.slug} ilk={i === 0} />
          ))}
        </View>
      ) : null}

      {r.sss.length ? (
        <Bolum baslik="Sık sorulanlar">
          {r.sss.map((x, i) => (
            <View key={i} style={[s.sss, i > 0 && s.ayirici]}>
              <Text style={yazi.kartBasligi} selectable>{x.soru}</Text>
              <Satir parcalar={metinParcalari(x.cevap)} stil={[yazi.govde, s.ikincil]} />
            </View>
          ))}
        </Bolum>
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
            const meta = [k.kurum, k.tur === 'belge' ? 'Doğrudan sayfa' : 'Kurumun ana sayfası', gunTarihi(r.guncelleme) ? `Erişim: ${gunTarihi(r.guncelleme)}` : null]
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
                    <Ionicons name="open-outline" size={16} color={renk.vurgu} importantForAccessibility="no" />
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
              <Ionicons name="chevron-forward" size={18} color={renk.vurguMetin} importantForAccessibility="no" />
            </Pressable>
          ) : (
            <Text style={yazi.kartBasligi}>{r.sonrakiAdim.etiket}</Text>
          )}
        </Bolum>
      ) : null}
    </ScrollView>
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

function BlokCiz({ b, slug, ilk }: { b: Blok; slug: string; ilk: boolean }) {
  switch (b.tur) {
    case 'baslik':
      return (
        <Text style={[yazi.bolumBasligi, !ilk && s.baslikUst]} accessibilityRole="header" selectable>
          {parcaMetni(b.parcalar)}
        </Text>
      );
    case 'paragraf':
      return <Satir parcalar={b.parcalar} stil={yazi.govde} />;
    case 'not':
      return <Satir parcalar={b.parcalar} stil={yazi.ikincil} />;
    case 'liste':
      return (
        <View style={s.liste}>
          {b.maddeler.map((m, i) => (
            <View key={i} style={s.madde}>
              <Text style={[yazi.govde, s.isaret]} importantForAccessibility="no">{b.sirali ? `${m.numara}.` : '•'}</Text>
              <View style={s.maddeMetni}>
                <Satir parcalar={m.parcalar} stil={yazi.govde} />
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
      <Ionicons name="open-outline" size={16} color={renk.vurgu} importantForAccessibility="no" />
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
  kart: { backgroundColor: renk.yuzey, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.l, gap: bosluk.m },
  rozetler: { flexDirection: 'row' },
  ikincil: { color: renk.ikincil },
  kisaCevap: { backgroundColor: renk.vurguZemin, borderColor: renk.vurguZemin, gap: bosluk.s },
  kisaCevapBaslik: { flexDirection: 'row', alignItems: 'center', gap: bosluk.s },
  kisaCevapEtiket: { fontSize: 14, fontWeight: '700', color: renk.vurguKoyu },
  baslikUst: { marginTop: bosluk.m },
  liste: { gap: bosluk.s },
  madde: { flexDirection: 'row', gap: bosluk.s },
  isaret: { minWidth: 20, color: renk.vurgu, fontWeight: '700' },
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
  semaKabi: { width: '100%', overflow: 'hidden', borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey },
  kutu: { backgroundColor: renk.zemin, borderRadius: kose.m, padding: bosluk.m, gap: bosluk.xs },
  tabloSatiri: { borderWidth: 1, borderColor: renk.kenar, borderRadius: kose.m, padding: bosluk.m, gap: bosluk.xs },
  hucreEtiketi: { fontWeight: '700', color: renk.ikincil },
  kod: { backgroundColor: renk.zemin, borderRadius: kose.m, borderWidth: 1, borderColor: renk.kenar, padding: bosluk.m },
  kodMetni: { fontFamily: Platform.select({ ios: 'Menlo', default: 'monospace' }), fontSize: 13, lineHeight: 19, color: renk.metin },
  sss: { gap: bosluk.xs },
  ayirici: { borderTopWidth: 1, borderTopColor: renk.kenar, paddingTop: bosluk.m },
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
  basili: { opacity: 0.85 },
});

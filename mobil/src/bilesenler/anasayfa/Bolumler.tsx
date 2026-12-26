import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { firsatKategorisi, type anaSayfaBannerlari, type anaSayfaDuyurulari, type kariyerTakvimi } from '../../ortak/ortak';
import { bosluk, golge, kose } from '../../tema/olcu';
import { renk, ton } from '../../tema/renkler';
import type { Firsat } from '../../veri/firsat';
import { SITE_ADRESI, trGunu, gunMetni } from '../../veri/ilan-bicimi';
import { Simge, type SimgeAdi } from '../Simge';
import { giriseGit, ilanlaraGit, webAdresineGit } from '../yonlendirme';

/* ANA SAYFANIN İLAN DIŞI BÖLÜMLERİ — sıra app/(sekmeler)/index.tsx'te, metin ve ölçüler web AnaSayfaVitrini'nden. */

const GORSEL = `${SITE_ADRESI}/anasayfa-gorselleri`;

/*
  Girdi görünümlü düğme. Web kutusu /staj-ilanlari?q= sayfasına gidiyor;
  orada ilan, şirket ve burs sonuçları birlikte çıkıyor. Uygulamada o üçünü
  birlikte arayan ekran /arama. Webdeki süzgeç simgesi YOK: açtığı süzgeç
  paneli uygulamada yok, hiçbir şey açmayan düğme olurdu.
*/
export function AramaKutusu() {
  return (
    <Pressable
      accessibilityRole="search"
      accessibilityLabel="Staj, burs veya şirket ara"
      accessibilityHint="Arama ekranını açar"
      onPress={() => router.push('/arama')}
      style={({ pressed }) => [s.arama, pressed && s.basili]}
    >
      <Simge ad="search" boyut={20} renk={renk.silik} />
      <Text style={s.aramaMetni} numberOfLines={1}>
        Staj, burs veya şirket ara
      </Text>
    </Pressable>
  );
}

/*
  KATEGORİ KUTUCUKLARI: içinde kayıt olmayan kutucuk çizilmiyor. Fırsat
  kutucukları fırsatlar okunana kadar bekliyor; o sürede iki satırlık yer
  ayrılıyor ki altındaki ilanlar zıplamasın. Fırsatlar okunamazsa yalnız
  ilan kutucukları kalıyor.
*/
export function Kategoriler({ toplam, yurtDisi, firsatlar }: { toplam: number; yurtDisi: number; firsatlar: Firsat[] | null }) {
  const var_ = (k: string) => (firsatlar ?? []).some((f) => firsatKategorisi(f.opportunityType) === k);
  const kutular: Array<{ etiket: string; var: boolean; simge: SimgeAdi; renk: string; dolu?: boolean; git: () => void }> = [
    { etiket: 'Staj İlanları', var: toplam > 0, simge: 'briefcase', renk: renk.vurguMetin, dolu: true, git: () => ilanlaraGit() },
    { etiket: 'Yurt Dışı', var: yurtDisi > 0, simge: 'globe', renk: ton.gok.metin, git: () => ilanlaraGit({ bolge: 'yurtdisi' }) },
    { etiket: 'Burslar', var: var_('burslar'), simge: 'kep', renk: ton.yesil.simge, git: () => webAdresineGit('/firsatlar?kategori=burslar') },
    { etiket: 'Programlar', var: var_('programlar'), simge: 'ucak', renk: ton.mor.simge, git: () => webAdresineGit('/firsatlar?kategori=programlar') },
    { etiket: 'Yarışmalar', var: var_('yarismalar'), simge: 'kupa', renk: ton.amber.simge, git: () => webAdresineGit('/firsatlar?kategori=yarismalar') },
    { etiket: 'Tüm Fırsatlar', var: Boolean(firsatlar?.length), simge: 'grid', renk: renk.ikincil, git: () => webAdresineGit('/firsatlar') },
  ];
  const gorunen = kutular.filter((k) => k.var);
  if (gorunen.length === 0 && firsatlar) return null;
  /* Üçer kutuluk satırlar; üçüncü sütun biraz geniş (en uzun etiket orada). */
  const satirlar = [gorunen.slice(0, 3), gorunen.slice(3)].filter((x) => x.length > 0);
  return (
    <View style={[s.kategoriler, !firsatlar && s.kategoriYeri]} accessibilityLabel="Kategoriler">
      {satirlar.map((satir, i) => (
        <View key={i} style={s.kategoriSatiri}>
          {[0, 1, 2].map((j) => {
            const k = satir[j];
            const esnek = { flex: j === 2 ? 1.15 : 1 };
            if (!k) return <View key={j} style={esnek} />;
            return (
              <Pressable
                key={j}
                accessibilityRole="button"
                accessibilityLabel={k.etiket}
                onPress={k.git}
                style={({ pressed }) => [s.kategori, esnek, k.dolu && s.kategoriDolu, pressed && s.basili]}
              >
                <Simge ad={k.simge} boyut={16} renk={k.renk} />
                <Text style={[s.kategoriMetni, k.dolu && s.beyaz]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.2}>
                  {k.etiket}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** Misafirin karşılama kartı. */
export function HosGeldin() {
  return (
    <View style={s.kart}>
      <Text style={s.kartBasligi} accessibilityRole="header">
        StajımVar'a hoş geldin
      </Text>
      <Text style={s.hosMetin}>Ücretsiz hesap aç; bölümüne ve şehrine uyan ilanları ve yeni bursları sana önce gösterelim.</Text>
      <View style={s.ikiDugme}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/kayit', params: { don: '1' } })}
          style={({ pressed }) => [s.dugme, s.dugmeDolu, pressed && s.basili]}
        >
          <Text style={[s.dugmeMetni, s.beyaz]}>Kayıt Ol</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={giriseGit} style={({ pressed }) => [s.dugme, pressed && s.basili]}>
          <Text style={s.dugmeMetni}>Giriş Yap</Text>
        </Pressable>
      </View>
    </View>
  );
}

/** Eksik profil kartı; yüzde web'in profilDolulugu'su. Tamamsa çağıran hiç çizmiyor. */
export function ProfilKarti({ oran }: { oran: number }) {
  return (
    <View style={[s.kart, s.profil]}>
      <YuzdeHalkasi oran={oran} />
      <View style={s.dikey} />
      <View style={s.esnek}>
        <Text style={s.profilBaslik} accessibilityRole="header">
          Profilini Tamamla
        </Text>
        <Text style={s.profilMetin}>Daha fazla fırsat için profilini eksiksiz doldur.</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.navigate('/profil')} style={({ pressed }) => [s.profilDugme, pressed && s.basili]}>
        <Text style={[s.dugmeMetni, s.beyaz]}>Profilini Gör</Text>
        <Simge ad="arrow-right" boyut={16} renk={renk.vurguMetin} />
      </Pressable>
    </View>
  );
}

/*
  YÜZDE HALKASI: SVG paketi yok (yeni paket eklenmiyor); yay iki yarım
  kırpma kutusuyla çiziliyor. Her kutuda yalnız iki kenarı renkli bir
  daire (yarım yay) döndürülüyor: sağ kutu 0–%50'yi, sol kutu %50–%100'ü
  gösteriyor. Altta açık mavi tam halka (iz). Yüzde ortada metin olarak
  da var: renk tek başına bilgi taşımıyor.
*/
const HALKA = 48;
const KALINLIK = 5;

function YuzdeHalkasi({ oran }: { oran: number }) {
  const p = Math.max(0, Math.min(100, oran)) / 100;
  const sag = Math.min(p, 0.5) * 360;
  const sol = Math.max(0, p - 0.5) * 360;
  return (
    <View style={s.halka} accessible accessibilityRole="image" accessibilityLabel={`Profilin yüzde ${oran} dolu`}>
      <View style={[s.yay, s.iz]} />
      {sag > 0 ? (
        <View style={[s.halkaKirp, { left: HALKA / 2 }]}>
          <View style={[s.yay, s.yaySol, { left: -HALKA / 2, transform: [{ rotate: `${sag + 45}deg` }] }]} />
        </View>
      ) : null}
      {sol > 0 ? (
        <View style={[s.halkaKirp, { left: 0 }]}>
          <View style={[s.yay, s.yaySag, { left: 0, transform: [{ rotate: `${sol + 45}deg` }] }]} />
        </View>
      ) : null}
      <Text style={s.halkaMetni} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        %{oran}
      </Text>
    </View>
  );
}

/** Dönem bannerları; hangisinin ne zaman görüneceği ortak takvim kuralında (anaSayfaBannerlari). */
export function Bannerlar({ liste }: { liste: ReturnType<typeof anaSayfaBannerlari> }) {
  return liste.map((b) => (
    <Pressable key={b.id} accessibilityRole="link" accessibilityLabel={b.alt} onPress={() => webAdresineGit(b.href)} style={({ pressed }) => [s.banner, pressed && s.basili]}>
      <Image
        source={{ uri: `${GORSEL}/${b.dosya}-${b.genislik}.webp` }}
        accessibilityIgnoresInvertColors
        style={{ width: '100%', aspectRatio: b.genislik / b.yukseklik }}
      />
    </Pressable>
  ));
}

function KartUstu({ simge, simgeRengi, baslik, sag }: { simge: SimgeAdi; simgeRengi: string; baslik: string; sag?: { etiket: string; git: () => void } }) {
  return (
    <View style={s.kartUstu}>
      <View style={s.kartUstuSol}>
        <Simge ad={simge} boyut={18} renk={simgeRengi} />
        <Text style={s.kartBasligi} accessibilityRole="header">
          {baslik}
        </Text>
      </View>
      {sag ? (
        <Pressable accessibilityRole="link" onPress={sag.git} hitSlop={14}>
          <Text style={s.kartBaglantisi}>{sag.etiket}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const REHBERLER = [
  { baslik: 'CV Hazırlama', aciklama: "Staj CV'si nasıl yazılır?", slug: 'staj-cv-nasil-yazilir', gorsel: 'rehber-cv' },
  { baslik: 'Mülakat Rehberi', aciklama: 'Staj mülakatına hazırlan.', slug: 'staj-mulakati', gorsel: 'rehber-mulakat' },
  { baslik: 'Staj Başvuru Rehberi', aciklama: 'Staj nasıl bulunur, adım adım.', slug: 'staj-nasil-bulunur', gorsel: 'rehber-basvuru' },
  { baslik: 'Maaş Beklentisi', aciklama: 'Maaş beklentisi nasıl söylenir?', slug: 'maas-beklentisi-nasil-soylenir', gorsel: 'rehber-maas' },
  { baslik: 'Staj Defteri', aciklama: 'Staj defteri nasıl doldurulur?', slug: 'staj-defteri-nasil-doldurulur', gorsel: 'rehber-staj-defteri' },
  { baslik: 'Staj Sigortası', aciklama: 'Staj sigortasını kim yapar?', slug: 'staj-sigortasi-kim-yapar', gorsel: 'rehber-sigorta' },
] as const;

export function KariyeriniGelistir() {
  return (
    <View style={s.kart}>
      <KartUstu simge="book-open" simgeRengi={renk.vurgu} baslik="Kariyerini Geliştir" sag={{ etiket: 'Tüm Rehberleri Gör', git: () => webAdresineGit('/rehber') }} />
      <Text style={s.altMetin}>Staj, CV, mülakat ve kariyer planlaması için rehber içerikler.</Text>
      <View style={s.rehberler}>
        {[0, 2, 4].map((i) => (
          <View key={i} style={s.rehberSatiri}>
            {REHBERLER.slice(i, i + 2).map((r) => (
              <Pressable
                key={r.slug}
                accessibilityRole="button"
                accessibilityLabel={`${r.baslik}. ${r.aciklama}`}
                onPress={() => webAdresineGit(`/rehber/${r.slug}`)}
                style={({ pressed }) => [s.rehber, pressed && s.basili]}
              >
                <View style={s.rehberMetni}>
                  <Text style={s.rehberBaslik}>{r.baslik}</Text>
                  <Text style={s.rehberAlt}>{r.aciklama}</Text>
                </View>
                <Image source={{ uri: `${GORSEL}/${r.gorsel}-256.webp` }} accessibilityIgnoresInvertColors style={s.rehberGorsel} />
              </Pressable>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

/*
  Uygulamada olup web telefon ana sayfasında olmayan iki ekranın girişi
  (Gündem, Etkinlikler). Başka hiçbir yerden açılmıyorlar; eski hızlı menü
  kalkınca erişilemez olurlardı. Webdeki kartların son satırı oldular.
*/
function EkSatir({ simge, metin, git }: { simge: SimgeAdi; metin: string; git: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={git} style={({ pressed }) => [s.ekSatir, pressed && s.basili]}>
      <Simge ad={simge} boyut={16} renk={renk.vurguKoyu} />
      <Text style={[s.kartBaglantisi, s.esnek]}>{metin}</Text>
      <Simge ad="chevron-right" boyut={16} renk={renk.vurguKoyu} />
    </Pressable>
  );
}

export function Duyurular({ satirlar }: { satirlar: ReturnType<typeof anaSayfaDuyurulari> }) {
  return (
    <View style={s.kart}>
      <KartUstu simge="megafon" simgeRengi={renk.vurgu} baslik="Duyurular" />
      <View style={s.liste}>
        {satirlar.map((d, i) => {
          const sonTarih = d.tur === 'son-tarih';
          const simge: SimgeAdi = sonTarih ? 'clock' : d.tur === 'rehber' ? 'book-open' : 'takvimSaat';
          return (
            <Pressable
              key={d.href}
              accessibilityRole="button"
              onPress={() => webAdresineGit(d.href)}
              style={({ pressed }) => [s.duyuru, i > 0 && s.ustCizgi, pressed && s.basili]}
            >
              <View style={[s.duyuruSimge, { backgroundColor: sonTarih ? ton.gul.zemin : ton.mavi.zemin }]}>
                <Simge ad={simge} boyut={16} renk={sonTarih ? ton.gul.simge : renk.vurgu} />
              </View>
              <View style={s.esnek}>
                <View style={s.duyuruBasligi}>
                  <Text style={[s.satirBasligi, s.kisal]} numberOfLines={2}>
                    {d.baslik}
                  </Text>
                  {d.yeni ? <Text style={s.yeni}>Yeni</Text> : null}
                </View>
                <Text style={s.satirAlt}>{d.alt}</Text>
              </View>
            </Pressable>
          );
        })}
      </View>
      <EkSatir simge="bell" metin="Üniversitenin duyuruları" git={() => router.push('/gundem')} />
    </View>
  );
}

const TUR_TONU: Record<string, { zemin: string; metin: string }> = {
  Staj: ton.mavi,
  Burs: ton.yesil,
  Program: ton.mor,
  Yarışma: ton.amber,
  Etkinlik: ton.gok,
};

export function KariyerTakvimi({ satirlar }: { satirlar: ReturnType<typeof kariyerTakvimi> }) {
  return (
    <View style={s.kart}>
      <KartUstu simge="takvimSaat" simgeRengi={ton.gul.simge} baslik="Kariyer Takvimi" sag={{ etiket: 'Tümünü Gör', git: () => webAdresineGit('/firsatlar') }} />
      <View style={s.liste}>
        {satirlar.map((t) => {
          const gun = trGunu(t.tarih);
          const [g, ay] = gun == null ? [] : gunMetni(gun, gun).split(' ');
          const tr = TUR_TONU[t.tur] ?? { zemin: renk.hap, metin: renk.ikincil };
          return (
            <Pressable key={t.anahtar} accessibilityRole="button" onPress={() => webAdresineGit(t.href)} style={({ pressed }) => [s.takvimSatiri, pressed && s.basili]}>
              {g ? (
                <View style={s.gun}>
                  <Text style={s.gunSayi} maxFontSizeMultiplier={1.2}>{g}</Text>
                  <Text style={s.gunAy} maxFontSizeMultiplier={1.2}>{ay.toLocaleUpperCase('tr-TR')}</Text>
                </View>
              ) : null}
              <View style={s.esnek}>
                <Text style={s.satirBasligi} numberOfLines={1}>{t.baslik}</Text>
                <View style={s.takvimAlt}>
                  <Text style={[s.tur, { backgroundColor: tr.zemin, color: tr.metin }]}>{t.tur}</Text>
                  {t.alt ? <Text style={[s.satirAlt, s.kisal]} numberOfLines={1}>{t.alt}</Text> : null}
                </View>
              </View>
            </Pressable>
          );
        })}
      </View>
      <EkSatir simge="calendar" metin="Etkinlikler" git={() => router.push('/etkinlikler')} />
    </View>
  );
}

/** İlan bölümünün başlığı ve sağdaki bağlantı. */
export function BolumBasligi({ baslik, sag }: { baslik: string; sag?: ReactNode }) {
  return (
    <View style={s.bolumUst}>
      <Text style={s.bolumBasligi} accessibilityRole="header">
        {baslik}
      </Text>
      {sag}
    </View>
  );
}

const s = StyleSheet.create({
  esnek: { flex: 1, minWidth: 0 },
  kisal: { flexShrink: 1 },
  basili: { opacity: 0.75 },
  beyaz: { color: renk.vurguMetin },
  arama: {
    flexDirection: 'row', alignItems: 'center', gap: bosluk.m, minHeight: 44, paddingHorizontal: bosluk.l,
    borderRadius: kose.tam, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey, ...golge,
  },
  aramaMetni: { flex: 1, fontSize: 14, lineHeight: 20, color: renk.soluk },
  kategoriler: { marginTop: -4, padding: 8, gap: 8, borderRadius: 24, borderWidth: 1, borderColor: renk.vurguKenar, backgroundColor: '#F4F8FF' },
  kategoriYeri: { minHeight: 114 },
  kategoriSatiri: { flexDirection: 'row', gap: 6 },
  kategori: {
    minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingHorizontal: 6,
    borderRadius: kose.tam, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey, ...golge,
  },
  kategoriDolu: { backgroundColor: renk.vurgu, borderColor: renk.vurgu },
  kategoriMetni: { flexShrink: 1, fontSize: 13, lineHeight: 17, fontWeight: '600', color: renk.metinKoyu },
  kart: { padding: bosluk.l, borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey, ...golge },
  kartUstu: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: bosluk.m },
  kartUstuSol: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  kartBasligi: { fontSize: 16, lineHeight: 24, fontWeight: '700', color: renk.metin, flexShrink: 1 },
  kartBaglantisi: { fontSize: 12, lineHeight: 24, fontWeight: '700', color: renk.vurguKoyu },
  altMetin: { marginTop: 4, fontSize: 14, lineHeight: 20, color: renk.soluk },
  hosMetin: { marginTop: 6, fontSize: 14, lineHeight: 22, color: renk.ikincil },
  ikiDugme: { flexDirection: 'row', gap: 8, marginTop: bosluk.l },
  dugme: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: kose.m, borderWidth: 1, borderColor: renk.nokta },
  dugmeDolu: { backgroundColor: renk.vurgu, borderColor: renk.vurgu },
  dugmeMetni: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.ikincil },
  profil: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m, padding: bosluk.m },
  dikey: { width: 1, height: 40, backgroundColor: renk.kenar },
  profilBaslik: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  profilMetin: { marginTop: 2, fontSize: 12, lineHeight: 16, color: renk.soluk },
  profilDugme: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 14, borderRadius: kose.tam, backgroundColor: renk.vurgu },
  halka: { width: HALKA, height: HALKA, alignItems: 'center', justifyContent: 'center' },
  halkaKirp: { position: 'absolute', top: 0, width: HALKA / 2, height: HALKA, overflow: 'hidden' },
  yay: { position: 'absolute', top: 0, width: HALKA, height: HALKA, borderRadius: HALKA / 2, borderWidth: KALINLIK, borderColor: 'transparent' },
  iz: { left: 0, borderColor: renk.vurguKenar, backgroundColor: renk.vurguZemin },
  yaySol: { borderBottomColor: renk.vurgu, borderLeftColor: renk.vurgu },
  yaySag: { borderTopColor: renk.vurgu, borderRightColor: renk.vurgu },
  halkaMetni: { fontSize: 11, lineHeight: 14, fontWeight: '700', color: renk.metin },
  banner: { overflow: 'hidden', borderRadius: kose.l, borderWidth: 1, borderColor: renk.kenar, backgroundColor: renk.yuzey },
  rehberler: { gap: 10, marginTop: bosluk.m },
  rehberSatiri: { flexDirection: 'row', gap: 10 },
  rehber: {
    flex: 1, minHeight: 104, padding: 14, borderRadius: kose.m, borderWidth: 1, borderColor: renk.vurguKenar, overflow: 'hidden',
    backgroundColor: renk.vurguZemin, backgroundImage: 'linear-gradient(to bottom right, #EFF6FF, #FFFFFF, #EEF2FF)',
  },
  rehberMetni: { paddingRight: 64, zIndex: 1 },
  rehberBaslik: { fontSize: 14, lineHeight: 20, fontWeight: '700', color: renk.metin },
  rehberAlt: { marginTop: 2, fontSize: 12, lineHeight: 16, color: renk.soluk },
  rehberGorsel: { position: 'absolute', right: 6, bottom: 6, width: 72, height: 72 },
  liste: { marginTop: bosluk.m },
  ustCizgi: { borderTopWidth: 1, borderTopColor: renk.hap },
  duyuru: { flexDirection: 'row', gap: bosluk.m, paddingVertical: bosluk.m },
  duyuruSimge: { width: 32, height: 32, borderRadius: kose.s, alignItems: 'center', justifyContent: 'center' },
  duyuruBasligi: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  satirBasligi: { fontSize: 14, lineHeight: 20, fontWeight: '600', color: renk.metin },
  satirAlt: { marginTop: 2, fontSize: 12, lineHeight: 16, color: renk.soluk },
  yeni: { paddingHorizontal: 6, borderRadius: kose.s, overflow: 'hidden', fontSize: 10, lineHeight: 15, fontWeight: '700', color: ton.amber.metin, backgroundColor: ton.amber.zemin },
  takvimSatiri: { flexDirection: 'row', alignItems: 'center', gap: bosluk.m, paddingVertical: 8 },
  gun: { width: 44, height: 44, borderRadius: kose.m, alignItems: 'center', justifyContent: 'center', backgroundColor: ton.gul.zemin },
  gunSayi: { fontSize: 16, lineHeight: 18, fontWeight: '800', color: ton.gul.metin },
  gunAy: { fontSize: 10, lineHeight: 13, fontWeight: '600', color: ton.gul.metin },
  takvimAlt: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  tur: { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, overflow: 'hidden', fontSize: 10, lineHeight: 14, fontWeight: '700' },
  ekSatir: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44, marginTop: 4, borderTopWidth: 1, borderTopColor: renk.hap },
  bolumUst: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: bosluk.m, minHeight: 44 },
  bolumBasligi: { flexShrink: 1, fontSize: 18, lineHeight: 24, fontWeight: '700', color: renk.metin },
});

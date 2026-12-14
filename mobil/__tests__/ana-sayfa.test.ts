/**
 * Ana Sayfa (mobil B5b → v2 → v3): tek katalog isteği, sayılar sunucudan, ilk 5 ilan;
 * v3 düzeni (karşılama, birleşik arama kutusu, hızlı menü, sayı kartı, ilerleme,
 * yatay gündem, alt alta son ilanlar, Burslar kartı) ve Ana Sayfa başlığı.
 * Sahte istemci; ağ yok. Ekran denetimi kaynak metinden (render yok).
 */
import { anaSayfaOzeti, anaSayfaVerisi, ilkAd, selamlama, YENI_ILAN_ADEDI } from '../src/veri/ana-sayfa';
import { ilanOzeti, type KatalogSayfasi } from '../src/veri/katalog';

jest.mock('expo-secure-store', () => ({}));

const satir = (i: number) => ({ id: `id-${i}`, title: `Deneme İlanı ${i}`, companies: { name: `Şirket ${i}` } });
const yanit = (adet: number) => ({
  listings: Array.from({ length: adet }, (_, i) => satir(i + 1)),
  facets: { countries: [{ code: 'TR', count: 278 }] },
  total: 432, companyTotal: 129, cityTotal: 9, verifiedTotal: 0,
  hasMore: true, nextCursor: { value: '2026-12-01T00:00:00Z', id: `id-${adet}` },
  snapshot: '2026-12-12T00:00:00Z',
});
const sayfa = (adet: number, ek: Partial<KatalogSayfasi> = {}): KatalogSayfasi => ({
  ilanlar: Array.from({ length: adet }, (_, i) => ilanOzeti(satir(i + 1))),
  toplam: 30, sirketToplam: 10, sehirToplam: 3, ulkeler: [{ code: 'TR', count: 20 }],
  dahaVar: false, imlec: null, anlik: 'snap',
  ...ek,
});

test('özet: toplam/şirket/şehir sunucudan aynen, yeniler 5 ile sınırlı, Türkiye/Uzaktan alanı yok', () => {
  const v = anaSayfaOzeti(sayfa(24));
  expect(v).toEqual({ toplam: 30, sirketToplam: 10, sehirToplam: 3, yeniler: sayfa(24).ilanlar.slice(0, 5) });
  expect(YENI_ILAN_ADEDI).toBe(5);
  expect(Object.keys(v).sort()).toEqual(['sehirToplam', 'sirketToplam', 'toplam', 'yeniler']);
  expect(anaSayfaOzeti(sayfa(2)).yeniler).toHaveLength(2);
  expect(anaSayfaOzeti(sayfa(0, { toplam: 0, sirketToplam: 0, sehirToplam: 0 }))).toEqual({ toplam: 0, sirketToplam: 0, sehirToplam: 0, yeniler: [] });
});

test('veri: yalnız bir RPC isteği, kapsam all; ikinci (remote) istek yok', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: yanit(24), error: null });
  const v = await anaSayfaVerisi({ rpc } as never);
  expect(rpc).toHaveBeenCalledTimes(1);
  expect(rpc.mock.calls[0][1]).toMatchObject({ p_country: 'all', p_cursor_id: null, p_snapshot: null });
  expect(v).toMatchObject({ toplam: 432, sirketToplam: 129, sehirToplam: 9 });
  expect(v.yeniler.map((i) => i.id)).toEqual(['id-1', 'id-2', 'id-3', 'id-4', 'id-5']);
});

test('veri: katalog düşerse hata yükselir (ekran hata durumuna geçer)', async () => {
  const rpc = jest.fn().mockResolvedValue({ data: null, error: { message: 'TypeError: Network request failed' } });
  await expect(anaSayfaVerisi({ rpc } as never)).rejects.toThrow(/Network request failed/);
});

test('karşılama: selam İstanbul saatine göre (UTC+3), üç selam', () => {
  /* UTC 02:00 = İstanbul 05:00; UTC 08:59 = 11:59; UTC 09:00 = 12:00; UTC 15:00 = 18:00; UTC 01:59 = 04:59. */
  expect(selamlama(new Date('2026-12-14T02:00:00Z'))).toBe('Günaydın');
  expect(selamlama(new Date('2026-12-14T08:59:00Z'))).toBe('Günaydın');
  expect(selamlama(new Date('2026-12-14T09:00:00Z'))).toBe('İyi günler');
  expect(selamlama(new Date('2026-12-14T14:59:00Z'))).toBe('İyi günler');
  expect(selamlama(new Date('2026-12-14T15:00:00Z'))).toBe('İyi akşamlar');
  expect(selamlama(new Date('2026-12-14T21:30:00Z'))).toBe('İyi akşamlar');
  expect(selamlama(new Date('2026-12-14T01:59:00Z'))).toBe('İyi akşamlar');
});

test('karşılama: ilk ad; boş addan null (satır çizilmez); v3 metni, avatar yok', () => {
  expect(ilkAd('  Ayşe Nur Yılmaz ')).toBe('Ayşe');
  expect(ilkAd('Deniz')).toBe('Deniz');
  expect(ilkAd('')).toBeNull();
  expect(ilkAd('   ')).toBeNull();
  const ana = kaynak('../app/(sekmeler)/index.tsx');
  const karsilama = ana.slice(ana.indexOf('function Karsilama('), ana.indexOf('function AramaAlani('));
  expect(karsilama).toMatch(/if \(oturum\.durum !== 'giris' \|\| !ad\) return null;/);
  /* Ana sayfa v3: "Merhaba <ilk ad>! 👋" ve görseldeki alt cümle; avatar (baş harf dairesi) yok. */
  expect(karsilama).toContain('Merhaba {ad}! 👋');
  expect(karsilama).toContain('Kariyerine değer katacak yeni fırsatları keşfet.');
  expect(karsilama).not.toMatch(/basHarfler|avatar/);
});

/* Düz okuma: tip denetimine Node tipleri eklemeden (kaynak-denetimi.test.js ile aynı yol). */
declare const __dirname: string;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { readFileSync } = require('fs') as { readFileSync: (yol: string, kod: string) => string };
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { join } = require('path') as { join: (...p: string[]) => string };
const kaynak = (yol: string) => readFileSync(join(__dirname, yol), 'utf8');
/* Yorumlar atılıyor: kaldırılan kutuların adı gerekçe yorumunda geçebiliyor (firsat-kaynak.test.js ile aynı yol). */
const kod = (yol: string) => kaynak(yol).replace(/\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}|^\s*\/\/.*$/gm, '');

/*
  ANA SAYFA v3 (14 Aralık 2026, kullanıcının yeni görseli). v2 denetimleri
  silinmedi, yeni yapıya çevrildi: arama kutusu artık İlanlar'a değil
  birleşik arama ekranına gidiyor (metin de tüm içerikleri sayıyor);
  mavi ilan bandı yerine simgeli sayı kartı; "Öne Çıkan İlanlar" şeridi
  yerine alt alta "Son Eklenen İlanlar"; "Burslar ve Diğer Fırsatlar"
  kartı geri geldi.
*/
const ANA = () => kod('../app/(sekmeler)/index.tsx');
const parca = (k: string, bas: string, son: string) => k.slice(k.indexOf(bas), k.indexOf(son));

test('v3 bölüm sırası: karşılama, arama, hızlı menü, sayı kartı, ilerleme, gündem, son ilanlar, burslar', () => {
  const k = ANA();
  const govde = parca(k, '<View style={s.bolumler}>', '</ScrollView>');
  const sira = ['<Karsilama', '<AramaAlani', '<HizliErisim', '<SayiKarti', '<ProfilIlerlemesi', '<GundemOzeti', '<SonIlanlar', '<BurslarKarti'].map((p) => govde.indexOf(p));
  expect(sira.every((i) => i > -1)).toBe(true);
  expect([...sira].sort((a, b) => a - b)).toEqual(sira);
  /* Kalkanlar: mavi bant, avatarlı karşılama, yatay ilan şeridi. */
  for (const yasak of [/IlanBandi/, /IlanSeridi/, /KucukIlanKarti/, /Öne Çıkan İlanlar/, /ilan yayında/, /s\.avatar/]) {
    expect([String(yasak), yasak.test(k)]).toEqual([String(yasak), false]);
  }
});

test('arama kutusu: birleşik arama ekranını açar; yer tutucu tüm içerikleri sayar', () => {
  const k = ANA();
  const arama = parca(k, 'function AramaAlani(', 'const HIZLI_MENU');
  expect(arama).toMatch(/router\.push\('\/arama'\)/);
  expect(arama).toContain('{ARAMA_YER_TUTUCU}');
  expect(arama).not.toMatch(/ilanlaraGit/);
  expect(kaynak('../src/veri/birlesik-arama.ts')).toContain("export const ARAMA_YER_TUTUCU = 'Staj, burs, etkinlik, şirket veya şehir ara…';");
  /* İşlevsiz süzgeç simgesi yok. */
  expect(k).not.toMatch(/options-outline|filter-outline/);
});

test('hızlı menü: v2 sırası ve hedefleri aynı; Gündem kutusu dolu mavi, beyaz simge ve yazı', () => {
  const k = ANA();
  const menu = parca(k, 'const HIZLI_MENU', 'function HizliErisim(');
  expect([...menu.matchAll(/\{ etiket: '([^']+)'/g)].map((m) => m[1])).toEqual(['Gündem', 'İlanlar', 'Burslar', 'Etkinlikler', 'Rehber']);
  for (const hedef of ["router.push('/gundem')", 'ilanlaraGit()', "router.push('/firsatlar')", "router.push('/etkinlikler')", "router.push('/rehber')"]) {
    expect([hedef, menu.includes(hedef)]).toEqual([hedef, true]);
  }
  expect(menu).toMatch(/\{ etiket: 'Gündem', [^}]*vurgulu: true \}/);
  expect((menu.match(/vurgulu: true/g) ?? []).length).toBe(1);
  expect(k).toMatch(/hizliVurgulu: \{ backgroundColor: renk\.vurgu, borderColor: renk\.vurgu \}/);
  expect(k).toMatch(/hizliVurguluMetin: \{ color: renk\.vurguMetin \}/);
  expect(k).toMatch(/color=\{k\.vurgulu \? renk\.vurguMetin : renk\.vurgu\}/);
});

test('sayı kartı: üç sayı katalogdan, 0 olan sütun yok, hiçbiri yoksa kart yok, İlanlar sekmesine gider', () => {
  const k = ANA();
  const kart = parca(k, 'function SayiKarti(', 'type Ilerleme');
  for (const p of ['v.toplam', 'v.sirketToplam', 'v.sehirToplam', "'briefcase-outline'", "'business-outline'", "'location-outline'"]) {
    expect([p, kart.includes(p)]).toEqual([p, true]);
  }
  expect(kart).toMatch(/\.filter\(\(k\) => k\.sayi > 0\)/);
  expect(kart).toMatch(/if \(sutunlar\.length === 0\) return null;/);
  expect(kart).toMatch(/if \(durum\.durum !== 'veri'\) return null;/);
  expect(kart).toMatch(/onPress=\{\(\) => ilanlaraGit\(\)\}/);
  /* Sayı yalnız sayiMetni ile veriden. "Staj İlanı" denmiyor: katalog staj dışı türleri de sayıyor. */
  expect(kart).toContain('sayiMetni(k.sayi)');
  expect(kart).not.toMatch(/Staj İlanı/);
  expect(kart).toMatch(/sayiAyrac/);
});

test('son eklenen ilanlar: alt alta (yatay yok), kaydet saved_listings tablosuna bağlı, durum tek sorguyla', () => {
  const k = ANA();
  const bolum = parca(k, 'function SonIlanlar(', 'function BurslarKarti(');
  expect(bolum).toContain('baslik="Son Eklenen İlanlar"');
  expect(bolum).toContain('durum.veri.yeniler');
  expect(bolum).not.toMatch(/horizontal/);
  /* Toplu okuma; ilan başına kayitliMi yok. */
  expect(bolum).toMatch(/kayitliKimlikler\(kullaniciId, kimlikler\.split\(','\)\)/);
  expect(k).not.toMatch(/kayitliMi\(/);
  expect(bolum).toMatch(/await kaydiKaldir\(kullaniciId, ilanId\)/);
  expect(bolum).toMatch(/await ilaniKaydet\(kullaniciId, ilanId\)/);
  /* Misafir giriş ekranına; bilinmeyen durumda simge çizilmez. */
  expect(bolum).toMatch(/router\.push\(\{ pathname: '\/giris', params: \{ don: '1' \} \}\)/);
  expect(bolum).toMatch(/kayit === 'bilinmiyor' \? null :/);
  expect(bolum).toMatch(/'bookmark' : 'bookmark-outline'/);
  /* Kartta logo, şirket, başlık, tür rozeti ve konum hapı. */
  for (const p of ['<SirketLogosu', '{ilan.sirket}', '{ilan.baslik}', '<Rozet metin={ilan.tip}', '"location-outline"', '{ilan.konum}']) {
    expect([p, bolum.includes(p)]).toEqual([p, true]);
  }
  expect(bolum).toMatch(/pathname: '\/ilan\/\[id\]'/);
});

test('kayitliKimlikler: tek sorgu, kullanıcı ve verilen kimliklerle; boş listede istek yok', async () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { kayitliKimlikler } = require('../src/veri/kayitli') as typeof import('../src/veri/kayitli');
  const cagri: unknown[][] = [];
  const zincir: any = {
    select: (...a: unknown[]) => (cagri.push(['select', ...a]), zincir),
    eq: (...a: unknown[]) => (cagri.push(['eq', ...a]), zincir),
    in: (...a: unknown[]) => (cagri.push(['in', ...a]), Promise.resolve({ data: [{ listing_id: 'b' }], error: null })),
  };
  const from = jest.fn(() => zincir);
  const sonuc = await kayitliKimlikler('k1', ['a', 'b'], { from } as never);
  expect(from).toHaveBeenCalledTimes(1);
  expect(from).toHaveBeenCalledWith('saved_listings');
  expect(cagri).toEqual([['select', 'listing_id'], ['eq', 'user_id', 'k1'], ['in', 'listing_id', ['a', 'b']]]);
  expect([...sonuc]).toEqual(['b']);
  const bosFrom = jest.fn();
  expect((await kayitliKimlikler('k1', [], { from: bosFrom } as never)).size).toBe(0);
  expect(bosFrom).not.toHaveBeenCalled();
});

test('Burslar ve Diğer Fırsatlar kartı geri geldi: /firsatlar, gift simgesi, veriye bağlı değil', () => {
  const k = ANA();
  const kart = parca(k, 'function BurslarKarti(', 'const s = StyleSheet');
  expect(kart).toMatch(/router\.push\('\/firsatlar'\)/);
  expect(kart).toContain('Burslar ve Diğer Fırsatlar');
  expect(kart).toContain('Burs, gençlik programı, yarışma ve destekleri keşfet.');
  expect(kart).toMatch(/name="gift-outline"/);
  expect(kart).toMatch(/name="chevron-forward"/);
  expect(kart).not.toMatch(/durum|sayi/);
});

test('profil kartı: görseldeki metinler, yüzde halkası; mantık ve hedef aynen', () => {
  const k = ANA();
  const kart = parca(k, 'function ProfilIlerlemesi(', 'const HALKA');
  expect(kart).toContain('Profilini Tamamla');
  expect(kart).toContain('Daha uygun fırsatlar için profil bilgilerini tamamla.');
  expect(kart).toContain('<YuzdeHalkasi oran={oran} />');
  expect(kart).toMatch(/sırada: \$\{sirada\}/);
  expect(kaynak('../app/(sekmeler)/index.tsx')).toContain('%{oran}');
});

test('ekran: gerçek veri dışı sabit içerik yok (görsel, kampanya metni, örnek ad ya da sayı)', () => {
  const ana = kaynak('../app/(sekmeler)/index.tsx');
  expect(ana).not.toMatch(/require\(['"][^'"]+\.(png|jpe?g|webp)['"]\)/);
  expect(ana).not.toMatch(/https?:\/\//);
  expect(ana).not.toMatch(/import \{[^}]*\bImage\b[^}]*\} from 'react-native'/);
  const calisan = kod('../app/(sekmeler)/index.tsx');
  for (const ornek of ['Lenovo', 'LC Waikiki', 'P&G', 'Oğulcan', 'YÖK', 'Yeni Dönem', 'Başvuruları Başladı', '%68', '2 saat önce', 'Kariyer Fuarı']) {
    expect([ornek, calisan.includes(ornek)]).toEqual([ornek, false]);
  }
  expect(ana).not.toMatch(/>\s*\d[\d.]*\s*(ilan|İlan|şirket|Şirket|şehir|Şehir)/);
});

/*
  GÜNDEM KARTI (v3, kullanıcı kararı): fotoğrafsız, yatay kaydırılan
  kompakt kart; kaynak hapı, başlık, takvimli tarih. Açıklama alanı
  veride yok, çizilmiyor.
*/
test('gündem: yatay şerit, fotoğraf yok, kartta kaynak/başlık/tarih, noktalar kart sayısı kadar', () => {
  const k = ANA();
  const serit = parca(k, 'function GundemSeridi(', 'type KayitDurumu');
  expect(serit).toMatch(/horizontal/);
  expect(serit).toMatch(/width \* 0\.8/);
  expect(serit).toMatch(/snapToInterval=\{adim\}/);
  expect(serit).toMatch(/duyurular\.length > 1 \?/);
  expect(serit).toMatch(/duyurular\.map\(\(d, i\) => \(\s*<View key=\{d\.adres\} style=\{\[s\.nokta/);
  const kart = kod('../src/bilesenler/GundemKarti.tsx');
  expect(kart).not.toMatch(/\bImage\b|uri:|gorsel/i);
  for (const p of ['{kaynak}', '{duyuru.baslik}', 'calendar-outline', 'numberOfLines={2}', 'tarihKutusu(duyuru.tarih)', 'Linking.openURL(duyuru.adres)']) {
    expect([p, kart.includes(p)]).toEqual([p, true]);
  }
  expect(kart).not.toMatch(/aciklama|ozet/);
  expect(kart).toMatch(/height: GUNDEM_KARTI_YUKSEKLIGI/);
});

/*
  BAŞLIK (v3): yalnız index sekmesinde "+" (paylaşım kapısı açıksa) ve
  büyüteç; zil aynı bileşen. Sekme listesi, sırası, simgeleri ve öteki
  başlıklar değişmedi; Profil sekmesinin başlığı aynen.
*/
test('başlık: + yalnız paylaşabilen hesapta (paylasabilirMi), büyüteç birleşik aramaya; sekmeler aynen', () => {
  const d = kod('../app/(sekmeler)/_layout.tsx');
  expect([...d.matchAll(/<Tabs\.Screen\s+name="([^"]+)"/g)].map((m) => m[1])).toEqual(['index', 'ilanlar', 'topluluk', 'mesajlar', 'profil']);
  expect([...d.matchAll(/title: '([^']+)'/g)].map((m) => m[1])).toEqual(['Ana Sayfa', 'İlanlar', 'Topluluk', 'Mesajlar', 'Profil']);
  for (const [dolu, cizgi] of [['home', 'home-outline'], ['briefcase', 'briefcase-outline'], ['people', 'people-outline'], ['chatbubbles', 'chatbubbles-outline'], ['person', 'person-outline']]) {
    expect([dolu, d.includes(`simge('${dolu}', '${cizgi}')`)]).toEqual([dolu, true]);
  }
  const index = parca(d, 'name="index"', 'name="ilanlar"');
  expect(index).toMatch(/headerLeft: paylasabilir \? \(\) => <PaylasimDugmesi \/> : undefined/);
  expect(index).toMatch(/headerRight: \(\) => <AnaBaslikSag kullaniciId=\{kullaniciId\} \/>/);
  expect(index).toMatch(/headerTitle: Logo/);
  /* "+" ve büyüteç başka sekmede yok. */
  expect(d.match(/<PaylasimDugmesi /g)).toHaveLength(1);
  expect(d.match(/<AnaBaslikSag /g)).toHaveLength(1);
  expect(parca(d, 'name="ilanlar"', '</Tabs>')).not.toMatch(/headerLeft|AnaBaslikSag|PaylasimDugmesi/);
  const kapi = parca(d, 'function usePaylasabilir(', 'function PaylasimDugmesi(');
  expect(kapi).toMatch(/kendiSosyalProfilimiGetir\(kullaniciId\)/);
  expect(kapi).toMatch(/paylasabilirMi\(p\)/);
  expect(kapi).toMatch(/if \(!kullaniciId\) return;/);
  expect(kapi).toMatch(/\(\) => canli && setSonuc\(\{ kullaniciId, acik: false \}\)/);
  const dugme = parca(d, 'function PaylasimDugmesi(', 'function AnaBaslikSag(');
  expect(dugme).toMatch(/router\.push\('\/paylasim-olustur'\)/);
  const sag = parca(d, 'function AnaBaslikSag(', 'function useMesajRozeti');
  expect(sag).toMatch(/\{kullaniciId \? <Zil kullaniciId=\{kullaniciId\} \/> : null\}/);
  expect(sag).toMatch(/name="search-outline"/);
  expect(sag).toMatch(/router\.push\('\/arama'\)/);
  /* Profil sekmesinin başlığı ve genel zil aynen (Profil v4). */
  expect(parca(d, 'name="profil"', '</Tabs>')).toMatch(/headerRight: kullaniciId \? \(\) => <ProfilBasligiSag kullaniciId=\{kullaniciId\} \/> : undefined/);
  expect(d).toMatch(/screenOptions=\{\{\s*headerRight: kullaniciId \? \(\) => <Zil kullaniciId=\{kullaniciId\} \/> : undefined,/);
});

test('Profil dosyalarına dokunulmadı: ana sayfa ve arama Profil ekranını içe aktarmıyor, profil başlığı aynı', () => {
  for (const yol of ['../app/(sekmeler)/index.tsx', '../app/arama.tsx']) {
    expect([yol, /from '[^']*\(sekmeler\)\/profil'|ProfilParcalari|ProfilTamamlama/.test(kaynak(yol))]).toEqual([yol, false]);
  }
  const d = kod('../app/(sekmeler)/_layout.tsx');
  const sag = parca(d, 'function ProfilBasligiSag', 'function usePaylasabilir(');
  expect(sag).toMatch(/accessibilityLabel="Hesap ve Ayarlar"/);
  expect(sag).toMatch(/<Ionicons name="settings-outline"/);
});

test('İlanlar: odak=arama ve q parametresi okunuyor; q yalnız yeni gelişte kutuya yazılıyor (İlanlar araması: denetçi ile)', () => {
  const ilanlar = kaynak('../app/(sekmeler)/ilanlar.tsx');
  expect(ilanlar).toMatch(/useLocalSearchParams<\{[^}]*odak\?: string/);
  expect(ilanlar).toMatch(/useLocalSearchParams<\{[^}]*q\?: string/);
  expect(ilanlar).toMatch(/parametre\.odak === 'arama'/);
  expect(ilanlar).toMatch(/ref=\{aramaRef\}/);
  expect(ilanlar).toMatch(/if \(typeof parametre\.q === 'string'\) denetci\.disaridan\(parametre\.q\);\s*\}, \[parametre\.q, parametre\.an, denetci\]\);/);
  const git = kaynak('../src/bilesenler/yonlendirme.ts');
  expect(git).toMatch(/params: \{ kapsam: 'all', odak: secenek\.odak \?\? '', q: secenek\.q \?\? '', an: String\(Date\.now\(\)\) \}/);
});

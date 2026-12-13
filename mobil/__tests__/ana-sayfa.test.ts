/**
 * Ana Sayfa (mobil B5b → v2): tek katalog isteği, sayılar sunucudan, ilk 5 ilan;
 * ekranda karşılama, arama alanı ve v2 hızlı menüsü var, Keşfet/Uzaktan/zil yok.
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

test('karşılama: ilk ad; boş addan null (satır çizilmez)', () => {
  expect(ilkAd('  Ayşe Nur Yılmaz ')).toBe('Ayşe');
  expect(ilkAd('Deniz')).toBe('Deniz');
  expect(ilkAd('')).toBeNull();
  expect(ilkAd('   ')).toBeNull();
  const ana = kaynak('../app/(sekmeler)/index.tsx');
  const karsilama = ana.slice(ana.indexOf('function Karsilama('), ana.indexOf('function AramaAlani('));
  expect(karsilama).toMatch(/if \(oturum\.durum !== 'giris' \|\| !ad\) return null;/);
  expect(karsilama).toContain('Kariyer yolculuğuna devam edelim.');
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
  ANA SAYFA v2 (14 Aralık 2026, kullanıcı kararı): hızlı menü Gündem,
  İlanlar, Burslar, Etkinlikler, Rehber. B6'daki Başvurularım /
  Kaydedilenler / CV kutuları ve "Fırsatlar ve Burslar" kartı kalktı —
  Profil sekmesinde zaten varlar, Burslar kutusu aynı ekrana gidiyor.
  Eski denetim bu kutuların VARLIĞINI istiyordu; artık YOKLUĞUNU istiyor.
*/
test('ekran: arama alanı ve hızlı menü v2 sırasıyla; eski kutular, Keşfet, Uzaktan ve zil yok', () => {
  const ana = kaynak('../app/(sekmeler)/index.tsx');
  for (const parca of ['Staj, şirket veya şehir ara', "'arama'", 'useOturum()']) {
    expect([parca, ana.includes(parca)]).toEqual([parca, true]);
  }
  expect(ana).toContain("odak: 'arama'");
  expect(ana).toContain("ilanlaraGit('arama')");
  const menu = ana.slice(ana.indexOf('const HIZLI_MENU'), ana.indexOf('function HizliErisim('));
  expect([...menu.matchAll(/\{ etiket: '([^']+)'/g)].map((m) => m[1])).toEqual(['Gündem', 'İlanlar', 'Burslar', 'Etkinlikler', 'Rehber']);
  for (const hedef of ["router.push('/gundem')", 'ilanlaraGit()', "router.push('/firsatlar')", "router.push('/etkinlikler')", "router.push('/rehber')"]) {
    expect([hedef, menu.includes(hedef)]).toEqual([hedef, true]);
  }
  /* Arama yalnız ilanlarda: burs/etkinlik/gündem araması vaat edilmez; işlevsiz süzgeç simgesi yok. */
  const calisan = kod('../app/(sekmeler)/index.tsx');
  for (const yasak of [
    /Keşfet/, /Uzaktan/, /'remote'/, /notifications/, /Bildirim/,
    /'CV'/, /Başvurularım/, /Kaydedilenler/, /'\/basvurularim'/, /'\/kaydedilenler'/,
    /FirsatlarKarti/, /Fırsatlar ve Burslar/, /options-outline|filter-outline/,
  ]) {
    expect([String(yasak), yasak.test(calisan)]).toEqual([String(yasak), false]);
  }
  const arama = calisan.slice(calisan.indexOf('function AramaAlani('), calisan.indexOf('const HIZLI_MENU'));
  expect(arama).not.toMatch(/burs|etkinlik|gündem|rehber/i);
});

test('ekran: gerçek veri dışı sabit içerik yok (görsel, kampanya metni, örnek ad ya da sayı)', () => {
  const ana = kaynak('../app/(sekmeler)/index.tsx');
  /* Kapak/stok görseli ya da dış adresten görsel yok; logo SirketLogosu'ndan veriyle geliyor. */
  expect(ana).not.toMatch(/require\(['"][^'"]+\.(png|jpe?g|webp)['"]\)/);
  expect(ana).not.toMatch(/https?:\/\//);
  expect(ana).not.toMatch(/import \{[^}]*\bImage\b[^}]*\} from 'react-native'/);
  /* Tasarım görselindeki örnek içerik koda girmedi. */
  const calisan = kod('../app/(sekmeler)/index.tsx');
  for (const ornek of ['Lenovo', 'LC Waikiki', 'P&G', 'Oğulcan', 'YÖK', 'Yeni Dönem', 'Başvuruları Başladı', 'Fırsatları Keşfet', '%68', '2 saat önce', 'Kariyer Fuarı']) {
    expect([ornek, calisan.includes(ornek)]).toEqual([ornek, false]);
  }
  /* Kod içinde yazılmış sayı metni yok: bant ve yüzde yalnız veriden. */
  expect(ana).not.toMatch(/>\s*\d[\d.]*\s*(ilan|şirket|şehir)/);
  expect(ana).toContain('sayiMetni(veri.toplam)');
  expect(ana).toContain('%{oran}');
  /* Bölüm sırası: karşılama, arama, hızlı menü, bant, ilerleme, gündem, ilanlar. */
  const govde = ana.slice(ana.indexOf('<View style={s.bolumler}>'), ana.indexOf('</ScrollView>'));
  const sira = ['<Karsilama', '<AramaAlani', '<HizliErisim', '<IlanBandi', '<ProfilIlerlemesi', '<GundemOzeti', '<IlanSeridi'].map((p) => govde.indexOf(p));
  expect(sira.every((i) => i > -1)).toBe(true);
  expect([...sira].sort((a, b) => a - b)).toEqual(sira);
});

test('İlanlar: odak=arama parametresi okunuyor ve arama kutusuna ref bağlı', () => {
  const ilanlar = kaynak('../app/(sekmeler)/ilanlar.tsx');
  expect(ilanlar).toMatch(/useLocalSearchParams<\{[^}]*odak\?: string/);
  expect(ilanlar).toMatch(/parametre\.odak === 'arama'/);
  expect(ilanlar).toMatch(/ref=\{aramaRef\}/);
});

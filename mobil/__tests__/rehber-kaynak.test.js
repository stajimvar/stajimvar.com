/**
 * Rehber kaynak denetimi (mobil B6-3). Düz JS: tip denetimine Node tipleri
 * eklemeden dosya okunuyor (firsat-kaynak.test.js ile aynı neden).
 */
const { readFileSync } = require('fs');
const { join } = require('path');

jest.mock('expo-secure-store', () => ({}));

const oku = (yol) => readFileSync(join(__dirname, '..', yol), 'utf8');
/* Yorumlar atılıyor: kural yorumlarda adı geçen yasak sözcükleri anlatabiliyor. */
const kod = (yol) => oku(yol).replace(/\/\*[\s\S]*?\*\/|\{\/\*[\s\S]*?\*\/\}|^\s*\/\/.*$/gm, '');

const DOSYALAR = ['src/veri/rehber.ts', 'src/veri/rehber-html.ts', 'app/rehber/index.tsx', 'app/rehber/konu/[konu].tsx', 'app/rehber/[slug].tsx'];

test('konu etiketleri web src/data/rehberler.tsx KONULAR ile birebir aynı; işveren konusu mobilde yok', () => {
  const web = readFileSync(join(__dirname, '../../src/data/rehberler.tsx'), 'utf8');
  const blok = web.slice(web.indexOf('export const KONULAR'), web.indexOf('] as const', web.indexOf('export const KONULAR')));
  const webEtiketleri = Object.fromEntries([...blok.matchAll(/\{\s*id:\s*'([^']+)',\s*etiket:\s*'([^']+)'\s*\}/g)].map((m) => [m[1], m[2]]));
  expect(Object.keys(webEtiketleri).length).toBeGreaterThanOrEqual(7);
  const { REHBER_KONULARI } = require('../src/veri/rehber');
  for (const k of REHBER_KONULARI) expect([k.id, k.etiket]).toEqual([k.id, webEtiketleri[k.id]]);
  const ogrenciKonulari = Object.keys(webEtiketleri).filter((id) => id !== 'isveren');
  expect(REHBER_KONULARI.map((k) => k.id).sort()).toEqual(ogrenciKonulari.sort());
});

/*
  19 Aralık 2026: web rehber merkezindeki konu bölümleri (KONU_BOLUMU_SIRASI)
  kalktı; konular artık KATEGORI_MENUSU'nde. Uygulamanın kendi sırası
  değişmedi; sınanan, iki tarafın AYNI konuları sunması.
*/
test('konular web rehber merkezinin kategori menüsüyle aynı', () => {
  const web = readFileSync(join(__dirname, '../../src/components/RehberMerkezi.tsx'), 'utf8');
  const blok = web.slice(web.indexOf('const KATEGORI_MENUSU'), web.indexOf('] as const;', web.indexOf('const KATEGORI_MENUSU')));
  const webKonulari = [...blok.matchAll(/id: '([a-z]+)'/g)].map((m) => m[1]);
  const { REHBER_KONULARI } = require('../src/veri/rehber');
  expect(REHBER_KONULARI.map((k) => k.id).sort()).toEqual(webKonulari.sort());
});

test('işveren rehberi gösterilmiyor: süzgeç web fonksiyonu, veri katmanında uygulanıyor', () => {
  expect(kod('src/ortak/ortak.ts')).toMatch(/ogrenciRehberleri\s*\}\s*from '\.\.\/\.\.\/\.\.\/src\/lib\/rehber-mobil-verisi\.mjs'/);
  expect(kod('src/veri/rehber.ts')).toMatch(/rehberler:\s*ogrenciRehberleri\(hepsi\)/);
  for (const yol of DOSYALAR) expect([yol, /'isveren'/.test(kod(yol))]).toEqual([yol, false]);
});

test('WebView, svg ya da HTML çizim paketi yok; yeni paket eklenmedi', () => {
  const paket = JSON.parse(oku('package.json'));
  const hepsi = Object.keys({ ...paket.dependencies, ...paket.devDependencies });
  for (const ad of ['react-native-webview', 'react-native-svg', 'react-native-render-html']) expect(hepsi).not.toContain(ad);
  for (const yol of DOSYALAR) {
    expect([yol, /from '(react-native-webview|react-native-svg|react-native-render-html)'|WebView/.test(kod(yol))]).toEqual([yol, false]);
  }
});

/*
  ANA SAYFA v2 (14 Aralık 2026): hızlı menü beş kutu, Rehber beşinci ve
  son. v2'de kutuların hepsi misafire açık; ayrı bir misafireAcik bayrağı
  kalmadı, hedef doğrudan /rehber. Sıranın tamamı ana-sayfa.test.ts'te.
*/
test('ana sayfa: hızlı menüde son kutu Rehber, /rehber', () => {
  const k = kod('app/(sekmeler)/index.tsx');
  const hizli = k.slice(k.indexOf('const HIZLI_MENU'), k.indexOf('function HizliErisim('));
  expect(hizli).toMatch(/\{ etiket: 'Rehber', simge: 'book-outline', git: \(\) => router\.push\('\/rehber'\) \}/);
  const etiketler = [...hizli.matchAll(/\{ etiket: '([^']+)'/g)].map((m) => m[1]);
  expect(etiketler[etiketler.length - 1]).toBe('Rehber');
  expect(etiketler).toHaveLength(5);
});

test('yatay kaydırma ya da çip satırı yok', () => {
  for (const yol of DOSYALAR) {
    const k = kod(yol);
    expect([yol, /horizontal/.test(k)]).toEqual([yol, false]);
    expect([yol, /\bChip|\bcip/i.test(k)]).toEqual([yol, false]);
  }
});

test('rehber verisi yalnız okunuyor: Supabase istemcisi ya da yazma yok', () => {
  for (const yol of DOSYALAR) {
    expect([yol, /supabaseAl|\.from\(|\.(insert|update|upsert|delete|rpc)\(/.test(kod(yol))]).toEqual([yol, false]);
  }
});

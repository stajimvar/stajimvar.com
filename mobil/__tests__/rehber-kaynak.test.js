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

const DOSYALAR = ['src/veri/rehber.ts', 'src/veri/rehber-html.ts', 'app/(sekmeler)/rehber.tsx', 'app/rehber/konu/[konu].tsx', 'app/rehber/[slug].tsx', 'src/bilesenler/RehberKarti.tsx'];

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

/* 25 Aralık 2026: uygulama web menüsünün kendisini çiziyor; ad, sıra ve açılış konusu da aynı. */
test('konular web rehber merkezinin kategori menüsüyle aynı ad ve sırada', () => {
  const web = readFileSync(join(__dirname, '../../src/components/RehberMerkezi.tsx'), 'utf8');
  const blok = web.slice(web.indexOf('const KATEGORI_MENUSU'), web.indexOf('] as const;', web.indexOf('const KATEGORI_MENUSU')));
  const webKonulari = [...blok.matchAll(/id: '([a-z]+)', etiket: '([^']+)'/g)].map((m) => [m[1], m[2]]);
  const { REHBER_KONULARI, VARSAYILAN_KONU } = require('../src/veri/rehber');
  expect(webKonulari.length).toBeGreaterThanOrEqual(7);
  expect(REHBER_KONULARI.map((k) => [k.id, k.menu])).toEqual(webKonulari);
  expect(web).toContain(`const VARSAYILAN_KONU: KonuId = '${VARSAYILAN_KONU}';`);
});

test('işveren rehberi gösterilmiyor: süzgeç web fonksiyonu, veri katmanında uygulanıyor', () => {
  expect(kod('src/ortak/ortak.ts')).toMatch(/ogrenciRehberleri\s*\}\s*from '\.\.\/\.\.\/\.\.\/src\/lib\/rehber-mobil-verisi\.mjs'/);
  expect(kod('src/veri/rehber.ts')).toMatch(/rehberler:\s*ogrenciRehberleri\(hepsi\)/);
  for (const yol of DOSYALAR) expect([yol, /'isveren'/.test(kod(yol))]).toEqual([yol, false]);
});

/*
  react-native-webview 26 Aralık 2026'da kullanıcı onayıyla eklendi: yalnız
  paylaşım fotoğrafının görsel denetimi (topluluk-kaynak testi başka yerde
  kullanılmadığını denetliyor). Rehber yine WebView'siz çiziliyor.
*/
test('rehberde WebView, svg ya da HTML çizim paketi yok', () => {
  const paket = JSON.parse(oku('package.json'));
  const hepsi = Object.keys({ ...paket.dependencies, ...paket.devDependencies });
  for (const ad of ['react-native-svg', 'react-native-render-html']) expect(hepsi).not.toContain(ad);
  for (const yol of DOSYALAR) {
    expect([yol, /from '(react-native-webview|react-native-svg|react-native-render-html)'|WebView/.test(kod(yol))]).toEqual([yol, false]);
  }
});

/* 25 Aralık 2026: Rehber alt menü sekmesi oldu (web gibi); /rehber adresi ve alt sayfaları aynı. */
test('Rehber bir sekme; konu onun seçimi, eski konu adresi oraya yönleniyor', () => {
  expect(kod('app/(sekmeler)/_layout.tsx')).toMatch(/<Tabs\.Screen name="rehber" options=\{\{ title: 'Rehber'/);
  expect(kod('app/rehber/konu/[konu].tsx')).toMatch(/<Redirect href=\{\{ pathname: '\/rehber', params: \{ konu:/);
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

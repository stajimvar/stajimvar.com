import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import url from 'node:url';

/*
  ANA SAYFA İLAN KARTI — SON BAŞVURU ÇİPİ (21 Aralık 2026)

  Çip her ilanda kırmızı ve yılsızdı: 21 Ara 2026'da son başvurusu
  21 Ara 2027 olan ilan "21 Ara" kırmızı görünüp bugün bitiyor sanıldı.
  Kırmızı yalnız 0-7 gün kala; başka yılın tarihi yılıyla yazılır.
  Kalıp tests/anasayfa-profil-karti.test.mjs ile aynı: gerçek bileşen
  renderToStaticMarkup ile çiziliyor, saat `simdi` ile sabit.
*/

const KOK = path.resolve(import.meta.dirname, '..');

async function ciziciyiKur() {
  const giris = path.join(KOK, 'node_modules', '.cache', 'anasayfa-son-basvuru-giris.tsx');
  const cikti = path.join(KOK, 'node_modules', '.cache', 'anasayfa-son-basvuru-giris.mjs');
  fs.mkdirSync(path.dirname(giris), { recursive: true });
  const kaynak = (goreli) => JSON.stringify(path.join(KOK, goreli).replace(/\\/g, '/'));
  fs.writeFileSync(
    giris,
    [
      "import React from 'react';",
      "import { renderToStaticMarkup } from 'react-dom/server';",
      `import { IlanKarti } from ${kaynak('src/components/anasayfa/AnaSayfaVitrini.tsx')};`,
      'const bos = () => {};',
      'export const ciz = (ilan, simdi, ek = {}) =>',
      '  renderToStaticMarkup(React.createElement(IlanKarti, {',
      '    ilan, simdi, tik: () => bos, kayitli: false, onKaydet: bos, ...ek,',
      '  }));',
      '',
    ].join('\n')
  );
  const esbuild = await import('esbuild');
  await (esbuild.build || esbuild.default.build)({
    entryPoints: [giris],
    outfile: cikti,
    bundle: true,
    format: 'esm',
    platform: 'node',
    jsx: 'automatic',
    logLevel: 'silent',
    packages: 'external',
    /* Vitrin modülü lib/supabase'i yüklüyor; çizimde istek atılmıyor. */
    define: {
      'import.meta.env': JSON.stringify({
        VITE_SUPABASE_URL: 'http://127.0.0.1:9',
        VITE_SUPABASE_ANON_KEY: 'test',
      }),
    },
  });
  return import(url.pathToFileURL(cikti).href + `?t=${Date.now()}`);
}

const { ciz } = await ciziciyiKur();

/* İstanbul'da 21 Aralık 2026 öğlen. */
const SIMDI = new Date('2026-12-21T09:00:00Z');
const ilan = (applicationDeadline) => ({
  id: 1,
  title: 'Yazılım Stajyeri',
  companyName: 'Örnek A.Ş.',
  city: 'İstanbul',
  workType: 'Hybrid',
  applicationDeadline,
});
/* 27 Aralık 2026: kalan süre yazıyorsa tarih hapı yok, tarih o hapın içinde ekran okuyucuya. "Yeni" ve "Son Çağrı" çizilmiyor. */
const tarih = (html) => html.match(/Son başvuru: <\/span>([^<]+)</)?.[1];
const okunan = (html) => html.match(/<span class="sr-only">, son başvuru (?:<!-- -->)?([^<]+)</)?.[1];
const kalan = (html) => html.match(/data-kalan="true" class="([^"]+)">.*?<\/svg> ([^<]+)</);

test('3 gün kala: kırmızı kalan süre, tarih yalnız ekran okuyucuda, aynı yıl → yılsız', () => {
  const h = ciz(ilan('2026-12-24'), SIMDI);
  assert.equal(tarih(h), undefined);
  assert.equal(okunan(h), '24 Ara');
  assert.doesNotMatch(h, /data-etiket/);
  assert.match(kalan(h)[1], /text-rose-700/);
  assert.equal(kalan(h)[2], '3 gün kaldı');
});

test('7 gün kala hâlâ kırmızı, 8 gün kala değil', () => {
  assert.match(ciz(ilan('2026-12-28'), SIMDI), /rose/);
  const h = ciz(ilan('2026-12-29'), SIMDI);
  assert.doesNotMatch(h, /rose|son-cagri/);
  assert.equal(kalan(h)[2], '8 gün kaldı');
});

test('gelecek yıl: yıl görünür, kırmızı ve kalan süre yok', () => {
  const h = ciz(ilan('2027-12-21'), SIMDI);
  assert.equal(tarih(h), '21 Ara 2027');
  assert.doesNotMatch(h, /rose|data-kalan/);
});

test('verisi olmayan parça çizilmez: etiket, tik, halka, başvuru sayısı', () => {
  const h = ciz(ilan(''), SIMDI);
  assert.doesNotMatch(h, /Son başvuru|data-etiket|Onaylı şirket|uygunluk|data-basvuru|data-kalan/);
});

test('tik, uygunluk çubuğu, başvuru sayısı ve kalan süre birlikte; "Sana Uygun" etiketi yok', () => {
  const h = ciz({ ...ilan('2026-12-24'), applicantsCount: 11 }, SIMDI, { onayli: true, uyum: 92 });
  assert.equal(h.split('aria-label="Onaylı şirket"').length - 1, 1);
  assert.equal(h.split('11 başvuru').length - 1, 1);
  assert.equal(kalan(h)[2], '3 gün kaldı');
  assert.match(h, /aria-label="Sana uygunluk yüzde 92"/);
  assert.match(h, /width:92%/);
  assert.doesNotMatch(h, /data-etiket="sana-uygun"/);
});

test('10 başvuruda sayı yazmaz', () => {
  assert.doesNotMatch(ciz({ ...ilan(''), applicantsCount: 10 }, SIMDI), /data-basvuru|10 başvuru/);
});

test('bugün son gün: tarih hapı tekrar etmez', () => {
  const h = ciz(ilan('2026-12-21'), SIMDI);
  assert.equal(kalan(h)[2], 'Bugün son gün!');
  assert.equal(tarih(h), undefined);
});

test('konum ve çalışma modeli hapları ikonlu; Uzaktan etikette tekrarlanmaz', () => {
  for (const [tur, ikon, metin] of [['Hybrid', 'laptop', 'Hibrit'], ['Remote', 'wifi', 'Uzaktan'], ['On-site', 'building', 'Ofiste']]) {
    const h = ciz({ ...ilan(null), workType: tur }, SIMDI);
    assert.match(h, /lucide-map-pin/);
    assert.match(h, new RegExp(`lucide-${ikon}[^>]*>.*?</svg>${metin}</span>`));
    assert.equal(h.split(metin).length - 1, 1);
  }
});

test('"Yeni" çizilmez, yerini de tutmaz: "Öne Çıkan" ve "Uzun Dönem" kalır', () => {
  const h = ciz({ ...ilan('2026-12-24'), postedAt: '2026-12-20T00:00:00Z', featured: true, ilanTipi: 'uzun_donem' }, SIMDI);
  assert.deepEqual([...h.matchAll(/data-etiket="([^"]+)"/g)].map((m) => m[1]), ['one-cikan', 'uzun-donem']);
});

test('Türkiye ilanında il adı Türkçe; yurt dışı şehir olduğu gibi', () => {
  const sehir = (ek) => ciz({ ...ilan(''), ...ek }, SIMDI).match(/lucide-map-pin.*?<span class="truncate">([^<]+)</)[1];
  assert.equal(sehir({ city: 'Istanbul', countryCode: 'TR' }), 'İstanbul');
  assert.equal(sehir({ city: 'Berlin, DE', countryCode: 'DE' }), 'Berlin, DE');
  assert.equal(sehir({ city: 'Istanbul, Ankara', countryCode: 'TR' }), 'Istanbul, Ankara');
});

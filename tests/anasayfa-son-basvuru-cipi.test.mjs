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
      'export const ciz = (ilan, simdi) =>',
      '  renderToStaticMarkup(React.createElement(IlanKarti, {',
      '    ilan, simdi, tik: () => bos, kayitli: false, onKaydet: bos,',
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
const cip = (html) => html.match(/<span class="inline-flex items-center gap-1 rounded-full px-2 py-0\.5 ([^"]+)">(.*?)<\/span><\/div>/);

test('3 gün kala çip kırmızı, aynı yıl → yılsız', () => {
  const m = cip(ciz(ilan('2026-12-24'), SIMDI));
  assert.ok(m);
  assert.equal(m[1], 'bg-rose-50 text-rose-700');
  assert.match(m[2], /Son başvuru: <\/span>24 Ara$/);
});

test('7 gün kala hâlâ kırmızı, 8 gün kala nötr', () => {
  assert.equal(cip(ciz(ilan('2026-12-28'), SIMDI))[1], 'bg-rose-50 text-rose-700');
  assert.equal(cip(ciz(ilan('2026-12-29'), SIMDI))[1], 'bg-slate-100 text-slate-600');
});

test('30 gün kala nötr (yer/çalışma şekli çipleriyle aynı)', () => {
  const m = cip(ciz(ilan('2027-01-20'), SIMDI));
  assert.equal(m[1], 'bg-slate-100 text-slate-600');
});

test('gelecek yıl: yıl görünür, kırmızı değil', () => {
  const m = cip(ciz(ilan('2027-12-21'), SIMDI));
  assert.equal(m[1], 'bg-slate-100 text-slate-600');
  assert.match(m[2], /Son başvuru: <\/span>21 Ara 2027$/);
});

test('son başvuru yoksa çip çizilmez', () => {
  assert.doesNotMatch(ciz(ilan(''), SIMDI), /Son başvuru/);
});

test('telefon kartı: konum ve çalışma modeli çipleri ikonlu, model ikonu geniş ekranda gizli', () => {
  const html = ciz(ilan('2027-03-01'), SIMDI);
  assert.match(html, /<svg[^>]*lucide-map-pin[^>]*>.*?<\/svg> İstanbul<\/span>/);
  assert.match(html, /<svg[^>]*lucide-laptop[^>]*h-3 w-3 lg:hidden[^>]*>.*?<\/svg>Hibrit<\/span>/);
  for (const [tur, ikon, metin] of [['Remote', 'wifi', 'Uzaktan'], ['On-site', 'building', 'Ofiste']]) {
    const h = ciz({ ...ilan(null), workType: tur }, SIMDI);
    assert.match(h, new RegExp(`lucide-${ikon}[^>]*>.*?</svg>${metin}</span>`));
  }
});

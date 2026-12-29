/**
 * SİTE HIZI (22 Aralık 2026, kullanıcı isteği): ana sayfa zıplamıyor, panonun
 * görünmeyen slaytları ilk açılışı beklemeye sokmuyor, görseller önbellekte.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const PANO = oku('src/components/anasayfa/AnaSayfaPanosu.tsx');
const VITRIN = oku('src/components/anasayfa/AnaSayfaVitrini.tsx');
const APP = oku('src/App.tsx');

/** _headers: yol → Cache-Control. */
const kurallar = new Map();
let yol = null;
for (const satir of oku('public/_headers').split('\n')) {
  if (/^\//.test(satir)) yol = satir.trim();
  const m = satir.match(/^\s+Cache-Control:\s*(.+)$/);
  if (m) kurallar.set(yol, m[1]);
}

test('adında özet olmayan dosyalar bir gün önbellekte; immutable yalnız /assets', () => {
  for (const y of ['/anasayfa-gorselleri/*', '/isveren-logolari/*', '/ilan-gorselleri/*', '/favicon*', '/icon-*', '/manifest.webmanifest']) {
    assert.match(kurallar.get(y) ?? '', /^public, max-age=86400\b/, y);
  }
  for (const [y, deger] of kurallar) if (y !== '/assets/*') assert.doesNotMatch(deger, /immutable/, y);
});

test('vitrin yüklenirken alt bilgi ekrana girmiyor; kategori satırlarının yeri ayrılı', () => {
  assert.match(APP, /<Suspense fallback=\{<AnaSayfaYedegi \/>\}>\s*<AnaSayfaVitrini/);
  const yedek = oku('src/components/anasayfa/AnaSayfaYedegi.tsx');
  assert.match(yedek, /<div className="min-h-screen" aria-busy="true">/);
  assert.match(VITRIN, /gap-x-1\.5 gap-y-2 content-start \$\{firsatlarHazir \? '' : 'min-h-24'\}/);
  assert.match(VITRIN, /xl:grid-cols-5 \$\{firsatlarHazir \? '' : 'lg:max-xl:min-h-32'\}/);
});

test('pano: ilk slayt hemen, ötekiler sonra; görseli gelmeyen slayta geçilmiyor', () => {
  assert.match(PANO, /\{\(i === 0 \|\| digerleri\) && <picture /);
  assert.match(PANO, /if \(sira === TESVIK \|\| gelenler\.has\(sira\)\) setGorunen\(sira\);/);
  assert.match(PANO, /const gorunur = i === gorunen;/);
  assert.match(PANO, /onError=\{\(\) => geldi\(i\)\}/, 'bozuk görsel panoyu kilitlemiyor');
  assert.match(PANO, /onTouchStart=\{\(\) => setDigerleri\(true\)\}/);
});

test('/firsatlar: yüklenirken başlık altı ve satırların yeri ayrılı', () => {
  const sayfa = oku('src/components/OpportunitiesPage.tsx');
  assert.match(sayfa, /listeDurumu === 'loading' \? \(\s*<div aria-hidden className="mt-2 h-5/);
  assert.match(sayfa, /h-\[90px\] animate-pulse rounded-2xl bg-gray-100 sm:h-\[98px\]/);
});

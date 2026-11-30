import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ilanBolumBaglantilari } from '../src/lib/ilan-bolum-baglantisi.mjs';
import { ilanGorunurGovde } from '../src/lib/seo/ilan-sayfasi.mjs';

/* İLAN → BÖLÜM SAYFASI (30 Kasım 2026): yalnız ilan metninde açıkça yazan bölüm. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('açıkça yazan bölüm bağlanıyor; tahmin ve sayfası olmayan bölüm yok', () => {
  assert.deepEqual(
    ilanBolumBaglantilari({ title: 'Stajyer', description: 'Makine Mühendisliği öğrencileri başvurabilir.' }),
    [{ yol: '/bolum/makine-muhendisligi', ad: 'Makine Mühendisliği' }],
  );
  assert.deepEqual(ilanBolumBaglantilari({ title: 'Software Intern' }), []);
  assert.deepEqual(ilanBolumBaglantilari({}), []);
  const cok = ilanBolumBaglantilari({
    description: 'Makine, Endüstri, Elektrik-Elektronik, Bilgisayar ve İnşaat Mühendisliği bölümlerinde okuyan öğrenciler.',
  });
  assert.ok(cok.length <= 4);
});

test('ön render ve React aynı işlevi çağırıyor; bölümsüz ilanda blok yok', () => {
  const etiket = (c) => c || '';
  const ilan = { id: 'abc12345-0000', title: 'Stajyer', description: 'Endüstri Mühendisliği öğrencileri başvurabilir. ' + 'x '.repeat(60), companies: {} };
  const html = ilanGorunurGovde(ilan, etiket);
  assert.match(html, /<h2>İlanda adı geçen bölümler<\/h2><p class="sv-bolumler"><a href="\/bolum\/endustri-muhendisligi">Endüstri Mühendisliği staj rehberi<\/a><\/p>/);
  assert.doesNotMatch(ilanGorunurGovde({ ...ilan, description: 'Genel staj.' }, etiket), /sv-bolumler/);
  assert.match(oku('src/lib/seo/ilan-sayfasi.mjs'), /'department,' \+/);
  assert.match(oku('src/components/ListingPage.tsx'), /ilanBolumBaglantilari\(\{ title: listing\.title, description: listing\.description, department: listing\.department \}\)/);
});

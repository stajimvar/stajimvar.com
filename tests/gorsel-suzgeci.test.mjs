import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ESIKLER, uygunsuzGorselKarari } from '../src/lib/gorsel-karari.mjs';

/* Uygunsuz görsel süzgeci (20 Aralık 2026): tarayıcıda nsfwjs, karar saf fonksiyonda. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const tahmin = (o) => Object.entries(o).map(([className, probability]) => ({ className, probability }));

test('açık cinsel içerik engelleniyor', () => {
  assert.equal(uygunsuzGorselKarari(tahmin({ Porn: 0.81, Neutral: 0.1 })), true);
  assert.equal(uygunsuzGorselKarari(tahmin({ Hentai: 0.65, Drawing: 0.3 })), true);
  assert.equal(uygunsuzGorselKarari(tahmin({ Porn: 0.4, Hentai: 0.35 })), true);
});

test('masum ve "Sexy" sınıfı serbest (moda/manken fotoğrafları)', () => {
  /* Sitenin kendi afişinde ölçülen dağılım (yerel tarayıcı, 20 Aralık 2026). */
  assert.equal(uygunsuzGorselKarari(tahmin({ Neutral: 0.6, Drawing: 0.27, Porn: 0.1, Hentai: 0.02, Sexy: 0.01 })), false);
  assert.equal(uygunsuzGorselKarari(tahmin({ Sexy: 0.95, Neutral: 0.05 })), false);
  assert.equal(uygunsuzGorselKarari([]), false);
  assert.deepEqual(ESIKLER, { tekSinif: 0.6, toplam: 0.7 });
});

test('model yalnız ihtiyaçta iniyor ve beş yükleme noktası süzgeçten geçiyor', () => {
  const suzgec = oku('src/lib/gorsel-suzgeci.ts');
  assert.match(suzgec, /import\('@tensorflow\/tfjs'\)/);
  assert.match(suzgec, /import\('nsfwjs\/core'\)/);
  assert.doesNotMatch(suzgec, /^import .*(tfjs|nsfwjs)/m);
  const sosyal = oku('src/lib/queries/sosyal.ts');
  assert.match(sosyal, /await gorselleriDenetle\(girdi\.dosyalar\.map\(\(d\) => d\.veri\)\);/);
  assert.equal((sosyal.match(/await gorselleriDenetle\(\[gorsel\.veri\]\);/g) ?? []).length, 2);
  assert.match(oku('src/lib/queries/index.ts'), /await gorselSuzgecindenGecir\(file\);/);
  assert.match(oku('src/lib/sirket-galerisi.ts'), /await gorselSuzgecindenGecir\(dosya\);/);
});

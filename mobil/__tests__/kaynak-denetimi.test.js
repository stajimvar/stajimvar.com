/**
 * Kaynak denetimi (mobil B2a): oturum ve veri katmanı hiçbir şeyi log'a
 * yazmıyor. Düz JS: tip denetimine Node tipleri eklemeden dosya okunuyor.
 */
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');

test.each(['../src/veri', '../app/gelistirme'])('%s altında console kullanımı yok', (yol) => {
  const klasor = join(__dirname, yol);
  const dosyalar = readdirSync(klasor).filter((f) => /\.(ts|tsx|js)$/.test(f));
  expect(dosyalar.length).toBeGreaterThan(0);
  for (const f of dosyalar) {
    expect([f, /console\./.test(readFileSync(join(klasor, f), 'utf8'))]).toEqual([f, false]);
  }
});

/*
  HERMES UYUMU (mobil B2c): ortak kapıdan (src/ortak/ortak.ts) ulaşılan
  dosyaların hiçbiri modül yüklenirken Hermes'te olmayan Intl.DisplayNames'i
  kullanmamalı; mappers.ts / global-preferences.mjs katalog akışına girmemeli.
*/
test('ortak kapının bağımlılık ağacında Intl.DisplayNames ve global-preferences yok', () => {
  const { dirname, resolve } = require('path');
  const gorulen = new Set();
  const sorunlu = [];
  const dolas = (dosya) => {
    let gercek = dosya;
    for (const aday of [dosya, `${dosya}.ts`, `${dosya}.tsx`, `${dosya}.mjs`, `${dosya}.js`]) {
      try { readFileSync(aday); gercek = aday; break; } catch { /* sonraki */ }
    }
    if (gorulen.has(gercek)) return;
    gorulen.add(gercek);
    const kaynak = readFileSync(gercek, 'utf8');
    if (/Intl\.DisplayNames|global-preferences/.test(kaynak.replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''))) sorunlu.push(gercek);
    const calisan = kaynak.replace(/import\s+type\s[^;]*;/g, '');
    for (const m of calisan.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) dolas(resolve(dirname(gercek), m[1]));
  };
  dolas(join(__dirname, '../src/ortak/ortak.ts'));
  dolas(join(__dirname, '../src/veri/katalog.ts'));
  expect(gorulen.size).toBeGreaterThan(3);
  expect(sorunlu).toEqual([]);
});

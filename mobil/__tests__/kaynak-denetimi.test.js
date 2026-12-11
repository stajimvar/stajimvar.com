/**
 * Kaynak denetimi (mobil B2a): oturum ve veri katmanı hiçbir şeyi log'a
 * yazmıyor. Düz JS: tip denetimine Node tipleri eklemeden dosya okunuyor.
 */
const { readdirSync, readFileSync } = require('fs');
const { join } = require('path');

test('src/veri altında console kullanımı yok', () => {
  const klasor = join(__dirname, '../src/veri');
  const dosyalar = readdirSync(klasor).filter((f) => /\.(ts|tsx|js)$/.test(f));
  expect(dosyalar.length).toBeGreaterThan(0);
  for (const f of dosyalar) {
    expect([f, /console\./.test(readFileSync(join(klasor, f), 'utf8'))]).toEqual([f, false]);
  }
});

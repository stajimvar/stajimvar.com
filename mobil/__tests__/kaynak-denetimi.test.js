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

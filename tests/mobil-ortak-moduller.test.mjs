/**
 * MOBİL UYGULAMANIN ORTAK KURALLARI TARAYICIYA BAĞLI DEĞİL (11 Aralık 2026)
 *
 * Mobil uygulama (mobil/, Expo) arama, başvuru yolu, zorunlu bilgi, fırsat
 * ve bildirim kurallarını kopyalamadan bu modüllerden alıyor. Bu modüllerden
 * birine ya da içe aktardığı bir dosyaya tarayıcı API'si (window, document,
 * localStorage…) ya da Vite'a özgü `import.meta` girerse telefonda çalışmaz.
 * Test bütün bağımlılık ağacını dolaşıyor ve sorunlu dosyanın adını veriyor.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';

const MOBIL_MODULLER = [
  'kayitli-arama', 'sirket-takma-adlari', 'anasayfa-arama', 'basvuru-yolu',
  'ogrenci-temel-bilgileri', 'firsat-kategori', 'opportunity-domain', 'bildirim-turu',
  'bildirim-basvurusu', 'profil-taslagi', 'burs-uygunluk',
];
const TARAYICI = /\b(window|document|localStorage|sessionStorage|navigator)\.|import\.meta/;

test('mobilin kullandığı ortak modüller ve bağımlılıkları tarayıcı API kullanmıyor', () => {
  const gorulen = new Set();
  const sorunlu = [];
  const dolas = (dosya) => {
    if (gorulen.has(dosya)) return;
    gorulen.add(dosya);
    const kaynak = readFileSync(dosya, 'utf8');
    if (TARAYICI.test(kaynak)) sorunlu.push(relative(process.cwd(), dosya));
    for (const m of kaynak.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) dolas(resolve(dirname(dosya), m[1]));
  };
  for (const ad of MOBIL_MODULLER) dolas(resolve('src/lib', `${ad}.mjs`));
  assert.ok(gorulen.size >= MOBIL_MODULLER.length);
  assert.deepEqual(sorunlu, []);
});

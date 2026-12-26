import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { uygunsuzAdMi } from '../src/lib/uygunsuz-ad.mjs';

/* Örnekler supabase/tests/uygunsuz-ad.test.sql ile aynı. */
const ENGEL = [
  'alekssandr siksallandır', 'Ali Siktir', 'aliSİKTİR', 'Orospu Çocuğu', 'yaaarrak',
  'amk', 'Amcık', 'Mehmet Göt', 'p1ç', 'Fuck You', 'gotveren', 's1kici',
  'Pala BABA Domal', 'Ali Şerefsiz', 'oç', 'Salak Kaya',
  'sakso zartingen', 'Ahmet Penis', 'Ayşe Ahlaksız', 'Pussy Cat', 'Kaşar Ali', 'S4KS0',
];
const SERBEST = [
  'Ayşe Işık', 'Sıkı Mehmet', 'SIKI', 'Amina Yılmaz', 'Nigar Aliyeva', 'Sikandar Khan',
  'Sikke Koleksiyon', 'Göktuğ Yarar', 'Mustafa Oğulcan Doğan', 'Dick Smith', 'Picasso',
  'Tasarım', 'Ibrahim', 'İbrahim Halil', 'Gotham', 'Yaren Kaya', 'serhatt568',
  'Amini Reza', 'Anan Demir', 'Bokova', 'Kancı Ali', 'Seksen Dokuz',
  'Saksofon Kulübü', 'Bob Marley', 'Oral Çelik', 'Zekai Yılmaz', 'Anıl Analiz',
];

test('küfürlü adlar engelleniyor', () => {
  for (const ad of ENGEL) assert.equal(uygunsuzAdMi(ad), true, ad);
});

test('gerçek adlar serbest', () => {
  for (const ad of SERBEST) assert.equal(uygunsuzAdMi(ad), false, ad);
  assert.equal(uygunsuzAdMi(null), false);
});

test('SQL testi aynı örnekleri kullanıyor ve CI’da koşuyor', () => {
  const sql = readFileSync(new URL('../supabase/tests/uygunsuz-ad.test.sql', import.meta.url), 'utf8');
  for (const ad of [...ENGEL, ...SERBEST]) assert.ok(sql.includes(`'${ad}'`), ad);
  const is = readFileSync(new URL('../.github/workflows/pr-dogrulama.yml', import.meta.url), 'utf8');
  assert.match(is, /supabase\/tests\/uygunsuz-ad\.test\.sql/);
});

test('kayıt, profil ve sosyal profil formları süzgeci kullanıyor', () => {
  const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
  assert.match(oku('src/components/AuthModal.tsx'), /uygunsuzAdMi\(fullName\)/);
  assert.match(oku('src/lib/profil-taslagi.mjs'), /uygunsuzAdMi\(ad\)/);
  assert.match(oku('src/lib/sosyal-kullanici-adi.mjs'), /uygunsuzAdMi\(ad\)/);
  assert.match(oku('src/components/sosyal/SosyalProfilDuzenleme.tsx'), /uygunsuzAdMi\(gorunenAd\)/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* /sirket/<slug> TAKİP (30 Kasım 2026): aramadan gelen öğrenci şirketi takip edebiliyor. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('şirket sayfası topluluk profilinin takip düğmesini çiziyor; oturumsuzda giriş açıyor', () => {
  const s = oku('src/components/CompanyPage.tsx');
  assert.match(s, /sirketSosyalProfili\(sirketKimligi\)/);
  assert.match(s, /<TakipDugmesi bakanId=\{userId\} hedefId=\{sosyal\.profilId\}/);
  assert.match(s, /sosyal\.profilId !== userId/);
  assert.match(s, /onClick=\{onOgrenciGirisi\}/);
  assert.match(s, /takipEylemi=\{takipEylemi\}/);
  assert.match(oku('src/lib/queries/sosyal.ts'), /\.eq\('sirket_id', sirketId\)\s*\.eq\('yayinda_mi', true\)/);
  const app = oku('src/App.tsx');
  assert.match(app, /onOgrenciGirisi=\{\(\) => \{[\s\S]{0,120}setAuthBaglam\('ogrenci'\);\s*setAuthDonusYolu\(`\/sirket\/\$\{sirketSlug\}`\);/);
});

test('şirket sayfasında takipçi sayısı: topluluk profili bulunduysa, dokunuşla değişiyor', () => {
  const s = oku('src/components/CompanyPage.tsx');
  assert.match(s, /sosyalSayaclariGetir\(sosyal\.profilId\)/);
  /* Sayı yalnız topluluk profili bulunduysa (null değilse) çiziliyor; 0 uydurulmuyor. */
  assert.match(s, /takipciSayisi=\{takipciSayisi === null \? null : Math\.max\(0, takipciSayisi \+ takipciFarki\)\}/);
  assert.match(oku('src/components/sirket-profili/SirketKariyerSayfasi.tsx'), /typeof takipciSayisi === 'number' && \(/);
  assert.match(s, /onTakipciFarki=\{\(fark\) => setTakipciFarki\(\(f\) => f \+ fark\)\}/);
  assert.match(oku('src/sirket/SirketProfilGorunumu.tsx'), /\.\.\.\(takipciGoster \? \[\{ etiket: 'takipçi', deger: sayaclar\.takipci \}\] : \[\]\)/);
});

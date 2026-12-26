import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  KULÜP SAYFASI (/topluluklar/<slug>, 19 Aralık 2026, kullanıcı tasarımı).
  Yalnız gerçek veri: sayı, Etkinlikler/Dosyalar ve "Kuruluş" yok.
*/
const KULUP = readFileSync(new URL('../src/components/sosyal/KulupSayfasi.tsx', import.meta.url), 'utf8');
const TOPLULUK = readFileSync(new URL('../src/components/sosyal/TopluluklarSayfasi.tsx', import.meta.url), 'utf8');
const SORGU = readFileSync(new URL('../src/lib/queries/sosyal.ts', import.meta.url), 'utf8');
const oku_ = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const kod = KULUP.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

test('kulüp sayfası: geri bağlantısı, afiş, Akış/Üyeler sekmeleri, Kulüp Hakkında', () => {
  assert.match(kod, /href="\/topluluklar"[\s\S]*?Topluluklara Dön/);
  /* 21 Aralık 2026 tasarımı: Kulüp Menüsü, Medya/Hakkında sekmeleri, gerçek sektör ilanları. */
  assert.match(kod, /Kulüp Menüsü/);
  assert.match(kod, /etiket: 'Medya'/);
  assert.match(kod, /fetchSektorIlanlari\(topluluk\.sektorId, 3\)/);
  assert.match(oku_('src/lib/queries/anasayfa.ts'), /\.contains\('alan_idleri', \[sektorId\]\)/);
  assert.match(kod, /<h1[^>]*>\{topluluk\.ad\}<\/h1>/);
  assert.match(kod, /etiket: 'Akış'/);
  assert.match(kod, /etiket: 'Üyeler'/);
  assert.match(kod, /yerTutucu="Kulüpte bir paylaşım yap…"/);
  assert.match(kod, /Kulüp Hakkında/);
  assert.match(TOPLULUK, /<KulupSayfasi\b/);
});

test('kulüp sayfası uydurma veri göstermiyor', () => {
  assert.doesNotMatch(kod, /Etkinlikler|Dosyalar|Kuruluş|uyeSayisi|\.length\} üye/);
  assert.doesNotMatch(kod, /Ayrıl/);
});

test('akış ve üyeler gerçek sorgudan, yalnız üyeye', () => {
  assert.match(kod, /if \(!topluluk\.uyeMiyim\) return;/);
  assert.match(kod, /kulupUyeleriGetir\(topluluk\.sektorId\)/);
  assert.match(kod, /kulupAkisiGetir\(u\.map\(\(x\) => x\.profilId\)\)/);
  assert.match(SORGU, /export async function kulupAkisiGetir[\s\S]*?\.eq\('durum', 'hazir'\)[\s\S]*?\.is\('archived_at', null\)/);
  assert.match(SORGU, /export async function kulupUyeleriGetir[\s\S]*?from\('community_members'\)/);
});

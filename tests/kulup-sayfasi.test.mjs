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

test('kulüp sayfası: geri bağlantısı, afiş, sekmeler, kurallar, gerçek ilanlar', () => {
  assert.match(kod, /href="\/topluluklar"[\s\S]*?Bütün kulüpler/);
  for (const e of ['Paylaşımlar', 'Medya', 'Üyeler', 'Hakkında']) assert.ok(kod.includes(`etiket: '${e}'`), e);
  assert.match(kod, /fetchSektorIlanlari\(topluluk\.sektorId, 3\)/);
  assert.match(oku_('src/lib/queries/anasayfa.ts'), /\.contains\('alan_idleri', \[sektorId\]\)/);
  assert.match(kod, /<h1[^>]*>\{topluluk\.ad\}<\/h1>/);
  assert.match(kod, /yerTutucu="Kulübe bir şey yaz…"/);
  assert.match(kod, /<KulupKurallari /);
  assert.match(TOPLULUK, /<KulupSayfasi\b/);
  /* Sekmeler yatay kaymıyor. */
  assert.doesNotMatch(kod, /overflow-x-auto/);
});

test('kulüp sayfası uydurma veri göstermiyor', () => {
  assert.doesNotMatch(kod, /Etkinlikler|Dosyalar|Kuruluş|uyeSayisi|\.length\} üye/);
  assert.doesNotMatch(kod, /Ayrıl/);
});

test('akış ve üyeler gerçek sorgudan, yalnız üyeye', () => {
  assert.match(kod, /useKulupAkisi\(topluluk\.sektorId, uye, false, tazele, kullaniciId\)/);
  assert.match(kod, /const uyelerAcik = uye && sekme === 'uyeler';/);
  assert.match(kod, /const icerik = !uye \? \(\s*disaridan/);
  assert.match(SORGU, /export async function kulupUyeleriGetir[\s\S]*?from\('community_members'\)/);
});

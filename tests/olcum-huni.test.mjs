import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* ÖLÇÜM TEMELİ (20270210010000): üç yeni olay + yalnız yöneticinin hunisi. */
const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const GOC = oku('supabase/migrations/20270210010000_olcum_huni.sql');
const KOD = GOC.replace(/\/\*[\s\S]*?\*\//g, '');
const YENI = ['dis_basvuru', 'basvuru_basladi', 'cv_indirildi'];

test('tablo kuralı, uç nokta ve istemci aynı üç yeni türü tanıyor; eski türler duruyor', () => {
  const olay = oku('functions/api/olay.ts');
  for (const t of [...YENI, 'girdi', 'sayfa', 'basvuru', 'cikti']) {
    assert.match(KOD, new RegExp(`'${t}'`), `göç kuralında ${t}`);
    assert.match(olay, new RegExp(`'${t}'`), `uç noktada ${t}`);
  }
  /* Uç nokta türü 16 karakterle kesiyor; yeni türler sığmalı. */
  for (const t of YENI) assert.ok(t.length <= 16, t);
});

test('huni yalnız yöneticiye; dönem 45 günle sınırlı (olaylar 90 gün saklanıyor)', () => {
  assert.match(KOD, /if not public\.is_admin\(\) then\s+raise exception/);
  assert.match(KOD, /least\(greatest\(coalesce\(p_gun, 30\), 1\), 45\)/);
  assert.match(KOD, /revoke all on function public\.yonetim_huni\(integer\) from public/);
  assert.doesNotMatch(KOD, /grant execute on function public\.yonetim_huni\(integer\) to anon/);
});

test('veritabanında kaydı olan adımlar olay olarak yazılmıyor, tablodan sayılıyor', () => {
  assert.match(KOD, /'anahtar', 'basvuru_gonderildi', 'kaynak', 'tablo'/);
  assert.match(KOD, /'anahtar', 'ilan_kaydetme', 'kaynak', 'tablo'/);
  assert.match(KOD, /'anahtar', 'kayit', 'kaynak', 'tablo'/);
  const izleme = oku('src/lib/izleme.mjs');
  assert.doesNotMatch(izleme, /olayGonder\('(kayit|basvuru_gonderildi|ilan_kaydetme)'/);
});

test('olaylar doğru aksiyonda gönderiliyor', () => {
  /* Dış başvuru: yalnız bağlantı gerçekten dışarı açıldığında (giriş kapısında değil). */
  const dis = oku('src/ui/DisBaglanti.tsx');
  assert.match(dis, /onClick=\{onDisaGit\}/);
  const ilan = oku('src/components/ListingPage.tsx');
  assert.equal((ilan.match(/onDisaGit=\{disaGitti\}/g) || []).length, 2);
  assert.match(oku('src/components/ApplyDialog.tsx'), /onClick=\{\(\) => disBasvuruBildir\(/);
  assert.match(oku('src/components/InternshipDetailModal.tsx'), /onClick=\{\(\) => disBasvuruBildir\(/);
  assert.match(oku('src/components/sirket-profili/SirketKariyerSayfasi.tsx'), /disBasvuruBildir\(ilanYolu, ilan\.title\);\s+window\.open\(adres/);
  /* İç başvuru başladı: pencere açılırken ve yalnız iç ilanda. */
  assert.match(
    oku('src/App.tsx'),
    /setApplyTarget\(\{ listing: b\.ilan, matchScore: b\.matchScore \}\);[\s\S]{0,200}if \(b\.ilan\.applicationMethod === 'internal'\) \{\s+basvuruBasladiBildir\(/,
  );
  /* CV: yazdırma penceresi açılırken. */
  assert.match(oku('src/components/CvPage.tsx'), /cvIndirildiBildir\(\);\s+window\.print\(\);/);
});

test('huni kartı 90 gün seçeneği vermiyor ve eski dönemi sıfır gibi göstermiyor', () => {
  const kart = oku('src/components/yonetim/HuniKarti.tsx');
  assert.match(kart, /\[7, 30\]\.map/);
  assert.match(kart, /'ölçülmüyordu'/);
  assert.match(oku('src/components/yonetim/OzetSayfasi.tsx'), /<HuniKarti \/>/);
});

test('göç yorumlarında noktalı virgül yok', () => {
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

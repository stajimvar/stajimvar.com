import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  EXCEL TESLİMİ TASLAKLARI YAYINDA (20270303010000, 10 Aralık 2026)

  Yöneticinin verdiği bağlantılardan açıklığı doğrulanmamış hatta düşen
  taslaklar onun isteğiyle yayına alınıyor. Kapsam dar: yalnız listelenen
  adresler, yalnız taslaklar, yalnız logolu şirketler.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const GOC = oku('supabase/migrations/20270303010000_excel_taslaklari_yayinda.sql');
const KAYNAKLAR = JSON.parse(oku('automation/sources.json')).sources;

test('yalnız taslak, yalnız logolu, yalnız listedeki adresler', () => {
  assert.match(GOC, /and l\.status = 'draft'/);
  assert.match(GOC, /and coalesce\(c\.logo_url, ''\) <> ''/);
  assert.match(GOC, /and l\.canonical_url = any \(array\[/);
  assert.doesNotMatch(GOC, /\bdelete\b/i);
  assert.doesNotMatch(GOC, /like '%/, 'joker karakterle toplu eşleşme yok');
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

test('liste kaynaklardaki bağlantılarla aynı, kapanmış Siemens yok', () => {
  const adresler = [...GOC.matchAll(/'(https:\/\/[^']+)'/g)].map((m) => m[1]);
  assert.equal(adresler.length, 147);
  assert.equal(new Set(adresler).size, 147);
  const kaynakta = new Set(KAYNAKLAR.flatMap((k) => k.urls ?? []).map((u) => u.replace('://www.', '://').replace(/\/$/, '')));
  for (const a of adresler) assert.ok(kaynakta.has(a.replace('://www.', '://').replace(/\/$/, '')), a);
  const siemens = KAYNAKLAR.find((k) => k.id === 'siemens-tr-ilan-sayfasi').urls;
  for (const kapali of ['527065', '524655']) assert.ok(!siemens.some((u) => u.endsWith(`/${kapali}`)), kapali);
});

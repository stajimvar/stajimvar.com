import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

/* İŞ BANKASI MASTERCLASS 2027 (20270218010000): logolu, resmî siteye yönlendiren tek ilan. */
const GOC = readFileSync(new URL('../supabase/migrations/20270218010000_is_bankasi_masterclass_2027.sql', import.meta.url), 'utf8');

test('logo depoda, resmî ilan adresi ve son tarih', () => {
  assert.ok(existsSync(new URL('../public/isveren-logolari/is-bankasi.png', import.meta.url)));
  assert.match(GOC, /'\/isveren-logolari\/is-bankasi\.png'/);
  assert.match(GOC, /'external',\s*\n\s*'https:\/\/ik\.isbank\.com\.tr\/is-ilani-detayi\/masterclass-dijital-gelisim-programi-2027-2026MCDGP1'/);
  assert.match(GOC, /date '2026-12-11'/);
  assert.match(GOC, /'Remote', true/);
});

test('tekrar eklemiyor, silmiyor, kurucu şirketlerine dokunmuyor', () => {
  assert.match(GOC, /where not exists \(select 1 from public\.companies where slug = 'is-bankasi'\)/);
  assert.match(GOC, /and not exists \(\s*select 1 from public\.listings l/);
  assert.doesNotMatch(GOC, /\bdelete\b/i);
  assert.doesNotMatch(GOC, /32065e10|c45398eb|b06a206a|1db9b3ef/);
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

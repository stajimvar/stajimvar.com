import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

/* AÇIK HOLDİNG (20270219010000): logolu, resmî ilan sayfasına yönlendiren tek ilan. */
const GOC = readFileSync(new URL('../supabase/migrations/20270219010000_acik_holding_staj.sql', import.meta.url), 'utf8');

test('logo 128×128 depoda; resmî adres takip parametresiz; son tarih', () => {
  const b = readFileSync(new URL('../public/isveren-logolari/acik-holding.png', import.meta.url));
  assert.equal(b.readUInt32BE(16), 128);
  assert.equal(b.readUInt32BE(20), 128);
  assert.match(GOC, /'external',\s*\n\s*'https:\/\/kariyer\.acik\.com\/jobs\/1500000021'/);
  assert.doesNotMatch(GOC, /utm_/);
  assert.match(GOC, /date '2026-12-08'/);
});

test('tekrar eklemiyor, silmiyor, kurucu şirketlerine dokunmuyor', () => {
  assert.match(GOC, /where not exists \(select 1 from public\.companies where slug = 'acik-holding'\)/);
  assert.match(GOC, /and not exists \(\s*select 1 from public\.listings l/);
  assert.doesNotMatch(GOC, /\bdelete\b/i);
  assert.doesNotMatch(GOC, /32065e10|c45398eb|b06a206a|1db9b3ef/);
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

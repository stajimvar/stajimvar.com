import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

/* ULUSAL STAJ PROGRAMI 2027 (20270217010000): logolu, resmî siteye yönlendiren tek ilan. */
const GOC = readFileSync(new URL('../supabase/migrations/20270217010000_ulusal_staj_programi_2027.sql', import.meta.url), 'utf8');

test('ilan logolu: İŞKUR logosu depoda ve 128×128 PNG', () => {
  const yol = new URL('../public/isveren-logolari/iskur.png', import.meta.url);
  assert.ok(existsSync(yol));
  const b = readFileSync(yol);
  assert.equal(b.toString('ascii', 1, 4), 'PNG');
  assert.equal(b.readUInt32BE(16), 128);
  assert.equal(b.readUInt32BE(20), 128);
  assert.match(GOC, /'\/isveren-logolari\/iskur\.png'/);
});

test('dış başvuru resmî siteye, son tarih 14 Aralık 2026, kaynağı yazılı', () => {
  assert.match(GOC, /'external',\s*\n\s*'https:\/\/ulusalstajprogrami\.iskur\.gov\.tr'/);
  assert.match(GOC, /date '2026-12-14'/);
  assert.match(GOC, /son_tarih_kaynagi/);
});

test('tekrar eklemiyor, silmiyor, kurucu şirketlerine dokunmuyor', () => {
  assert.match(GOC, /where not exists \(select 1 from public\.companies where slug = 'iskur'\)/);
  assert.match(GOC, /and not exists \(\s*select 1 from public\.listings l/);
  assert.match(GOC, /and application_deadline is null;/);
  assert.doesNotMatch(GOC, /\bdelete\b/i);
  assert.doesNotMatch(GOC, /32065e10|c45398eb|b06a206a|1db9b3ef/);
  for (const blok of GOC.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

test('konum düzeltmesi yalnız bu ilanın şehir alanını boşaltıyor', () => {
  const g = readFileSync(new URL('../supabase/migrations/20270218020000_ulusal_staj_konum.sql', import.meta.url), 'utf8');
  assert.match(g, /set city = null\s*\n\s*where id = 'c2c002d0-a4da-4329-979c-177d605825d1'\s*\n\s*and city = 'Türkiye geneli';/);
  for (const blok of g.match(/\/\*[\s\S]*?\*\//g) ?? []) assert.doesNotMatch(blok, /;/);
});

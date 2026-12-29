import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  FIRSAT SAYISI

  Sayaç kutuları 28 Aralık 2026'da kalktı; sayı sayfa başlığının altında bir
  cümle. Korunan şey aynı: sayı ekrandaki süzülmüş listeden ve veri yokken
  sıfır yazılmıyor.
*/
const firsatlar = readFileSync(new URL('../src/components/OpportunitiesPage.tsx', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('sayı süzülmüş listeden ve yalnız liste geldiyse yazılıyor', () => {
  assert.match(firsatlar, /listeDurumu === 'ready' && filtered\.length > 0 \? \(\s*<p[^>]*>\s*\{filtered\.length\.toLocaleString\('tr-TR'\)\}/);
});

test('"her birinin kaynağı kontrol edildi" yalnız hepsi damgalıysa', () => {
  assert.match(firsatlar, /const hepsiDogrulandi = filtered\.length > 0 && filtered\.every\(\(item\) => Boolean\(item\.verifiedAt\)\);/);
  assert.match(firsatlar, /\{hepsiDogrulandi \? 'Her birinin resmî kaynağı kontrol edildi\.'/);
});

test('sayaç için ikinci bir sorgu açılmadı', () => {
  const cagrilar = firsatlar.match(/fetch[A-Za-z]+\(/g) ?? [];
  assert.deepEqual(
    [...new Set(cagrilar)].sort(),
    ['fetchExpiredOpportunities(', 'fetchOpportunities(', 'fetchSavedOpportunityIds('].sort()
  );
});

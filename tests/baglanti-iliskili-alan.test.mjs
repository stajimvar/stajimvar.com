/**
 * BAĞLANTI KURALI B-3 (19 Aralık 2026, kullanıcı kararı "getir"): aynı sektör
 * YA DA aynı/ilişkili mesleki alan. Davranış SQL testinde
 * (supabase/tests/baglanti-iliskili-alan.test.sql, CI'da gerçek rollerle).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const GOC = oku('supabase/migrations/20270322010000_baglanti_iliskili_alan.sql');
const CI = oku('.github/workflows/pr-dogrulama.yml');

test('kural tek yardımcıda: eski sektör kuralı korunuyor, ilişkili alan ekleniyor', () => {
  assert.match(GOC, /sosyal_gizli\.ayni_sektorde\(hedef\)\s*or sosyal_gizli\.alanlar_iliskili\(sosyal_gizli\.mesleki_alan\(auth\.uid\(\)\), sosyal_gizli\.mesleki_alan\(hedef\)\)/);
});

test('iki uçta da aynı yardımcı; engel kontrolü duruyor', () => {
  assert.match(GOC, /and sosyal_gizli\.sosyal_gorunur\(addressee_id\)\s*and sosyal_gizli\.baglanabilir\(addressee_id\)/);
  assert.match(GOC, /if not sosyal_gizli\.baglanabilir\(karsi_taraf\)\s*or sosyal_gizli\.engelli_mi\(karsi_taraf\) then/);
  assert.match(GOC, /when sosyal_gizli\.engelli_mi\(hedef\) then 'engel'/);
  assert.match(GOC, /when sosyal_gizli\.baglanabilir\(hedef\) then 'yok'/);
});

test('görünürlük kurallarına dokunulmuyor; anonim yardımcıyı çağıramıyor', () => {
  assert.doesNotMatch(GOC, /function sosyal_gizli\.sosyal_gorunur|function sosyal_gizli\.paylasim_gorunur|function sosyal_gizli\.ayni_sektorde/);
  assert.match(GOC, /revoke all on function sosyal_gizli\.baglanabilir\(uuid\) from public, anon, authenticated;/);
});

test('SQL davranış testi CI’da koşuyor', () => {
  assert.match(CI, /supabase\/tests\/baglanti-iliskili-alan\.test\.sql/);
});

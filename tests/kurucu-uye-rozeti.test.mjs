/**
 * KURUCU ÜYE ROZETİ (19 Aralık 2026, kullanıcı kararı): her sektör kulübünün
 * ilk 50 öğrenci üyesi kalıcı rozet alır. Davranış SQL testinde
 * (supabase/tests/kurucu-uye-rozeti.test.sql, CI'da gerçek rollerle);
 * burada göçün güvenlik kalıpları ve istemci sözleşmesi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const GOC = oku('supabase/migrations/20270321010000_kurucu_uye_rozeti.sql');
const CI = oku('.github/workflows/pr-dogrulama.yml');
const SORGU = oku('src/lib/queries/sosyal.ts');

test('kontenjan 50, sıra tekil, eşzamanlılık kilitli', () => {
  assert.match(GOC, /sira\s+integer not null check \(sira between 1 and 50\)/);
  assert.match(GOC, /unique \(sector_id, sira\)/);
  assert.match(GOC, /pg_advisory_xact_lock\(hashtext\('kurucu-uye:' \|\| new\.sector_id::text\)\)/);
  assert.match(GOC, /if verilen < 50 then/);
});

test('kalıcı: ayrılınca silinmiyor, yalnız katılma tetikliyor', () => {
  assert.match(GOC, /after insert on public\.community_members/);
  assert.doesNotMatch(GOC, /after delete on public\.community_members/);
});

test('şirket sayfası ve resmî hesap kontenjan dışı', () => {
  assert.match(GOC, /s\.sirket_id is not null or coalesce\(s\.resmi_mi, false\)/);
});

test('görünürlük üyelikle aynı; anonim ve doğrudan yazma kapalı', () => {
  assert.match(GOC, /profile_id = auth\.uid\(\)\s*or sosyal_gizli\.toplulukta_mi\(auth\.uid\(\), sector_id\)/);
  assert.match(GOC, /revoke all on public\.kurucu_uyeler from anon, authenticated;\ngrant select on public\.kurucu_uyeler to authenticated;/);
  assert.match(GOC, /revoke all on function public\.kurucu_durumum\(\) from public, anon;/);
  /* Kalan kontenjan SAYISI verilmiyor; yalnız açık/kapalı. */
  assert.doesNotMatch(GOC, /kalan_kontenjan|50 - /);
});

test('SQL davranış testi CI’da koşuyor; istemci yalnız okuyor', () => {
  assert.match(CI, /supabase\/tests\/kurucu-uye-rozeti\.test\.sql/);
  assert.match(SORGU, /db\.rpc\('kurucu_durumum', \{\}\)/);
  assert.doesNotMatch(SORGU, /from\('kurucu_uyeler'\)\s*\.(insert|update|upsert|delete)/);
});

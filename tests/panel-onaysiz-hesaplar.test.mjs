import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* Uydurma e-postayla açılan, onaylanmamış hesaplar panelde öğrenci sayılmıyor (19 Aralık 2026). */
const GOC = readFileSync(new URL('../supabase/migrations/20270329020000_panel_onaysiz_hesaplar.sql', import.meta.url), 'utf8');
const SAYFA = readFileSync(new URL('../src/components/yonetim/OgrencilerSayfasi.tsx', import.meta.url), 'utf8');

test('liste ve özet yalnız e-postası onaylı öğrencileri sayıyor', () => {
  assert.match(GOC, /u\.email_confirmed_at is not null/);
  assert.equal((GOC.match(/p\.role = 'student' and public\.eposta_onayli\(sp\.id\)/g) ?? []).length, 5);
  assert.match(GOC, /'onaysiz', \(select count\(\*\)/);
  assert.match(GOC, /revoke all on function public\.eposta_onayli\(uuid\) from public, anon, authenticated;/);
});

test('panel onaysız hesap sayısını ayrı yazıyor', () => {
  assert.match(SAYFA, /hesap e-postasını onaylamadı \(listede yok\)/);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { stajBilgileri, ucDurumKayit, ucDurumSecim } from '../src/lib/sirket-sayfasi-ek.mjs';

test('zorunlu staj üç durumlu, ücret yalnız olumlu bilgi', () => {
  assert.equal(ucDurumKayit('evet'), true);
  assert.equal(ucDurumKayit('hayir'), false);
  assert.equal(ucDurumKayit(''), null);
  assert.equal(ucDurumSecim(true), 'evet');
  assert.equal(ucDurumSecim(false), 'hayir');
  assert.equal(ucDurumSecim(null), '');
  assert.deepEqual(stajBilgileri({}), []);
  assert.deepEqual(stajBilgileri({ zorunluStajKabul: false, stajyereUcret: false }).map((b) => b.metin), ['Zorunlu staj kabul etmiyor']);
  assert.deepEqual(stajBilgileri({ zorunluStajKabul: true, stajyereUcret: true }).map((b) => b.metin), [
    'Zorunlu stajı kabul ediyor',
    'Stajyere ücret ödüyor',
  ]);
});

test('göç ücret için "ödemiyor" tutmuyor ve iki sütunu herkese açıyor', () => {
  const goc = readFileSync(new URL('../supabase/migrations/20270412010000_sirket_staj_bilgileri.sql', import.meta.url), 'utf8');
  assert.match(goc, /stajyere_ucret is null or stajyere_ucret/);
  assert.match(goc, /grant select \(zorunlu_staj_kabul, stajyere_ucret\)\s+on public\.companies to anon, authenticated/);
});

test('künyede staj satırı yalnız bilgi varsa', () => {
  const sayfa = readFileSync(new URL('../src/components/sirket-profili/SirketKariyerSayfasi.tsx', import.meta.url), 'utf8');
  assert.match(sayfa, /stajBilgisi\.length > 0 && \['Staj'/);
});

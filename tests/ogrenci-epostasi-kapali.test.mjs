import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  Öğrencilere otomatik e-posta kapalı (1 Ocak 2027, kullanıcı kararı).
  Kapı yanlışlıkla açılırsa ya da bir kuyruk kapının dışında kalırsa
  öğrenciye eşleşme/özet e-postası gider; bu test o hatayı yakalıyor.
*/
const sql = readFileSync('supabase/migrations/20270422010000_ogrenci_epostasi_kapali.sql', 'utf8');

test('ogrenci_epostasi_acik() kapalı döndürüyor', () => {
  assert.match(sql, /function public\.ogrenci_epostasi_acik\(\)[\s\S]*?as \$\$ select false \$\$/);
});

test('beş öğrenci e-posta kuyruğunun hepsinde kapı var', () => {
  for (const tablo of ['notifications', 'ogrenci_hosgeldin_epostalari', 'eslesme_anlik_epostalari', 'eslesme_eposta_kosulari', 'digest_runs']) {
    assert.match(sql, new RegExp(`create trigger zz_ogrenci_eposta_kapisi before insert on public\\.${tablo}\\b`), tablo);
  }
});

test('kapı yalnız öğrenci hesabını etkiliyor', () => {
  assert.match(sql, /p\.role = 'student'/);
});

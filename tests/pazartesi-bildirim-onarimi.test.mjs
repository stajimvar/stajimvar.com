import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { ESLESME_RIZA_METNI, ESLESME_RIZA_METNI_SURUMU } from '../src/lib/eslesme-riza.mjs';

/*
  PAZARTESİ ONARIMI (20270309010000) VE KAYIT İZİN METNİ.

  gunluk_bildirimler() pazartesi haftalık özet bloğunda "ogrenci" hem
  değişken hem sütun adıydı; 42702 her pazartesi tüm işi geri alıyordu.
*/
const KOK = path.resolve(import.meta.dirname, '..');
const oku = (p) => readFileSync(path.join(KOK, p), 'utf8');
const GOC = oku('supabase/migrations/20270309010000_pazartesi_bildirim_onarimi.sql').replace(/--[^\n]*/g, '');
const GOVDE = GOC.replace(/\/\*[\s\S]*?\*\//g, '');

test('ogrenci adında değişken kalmadı (sütun adıyla çakışıyordu)', () => {
  const declare = GOVDE.slice(GOVDE.indexOf('declare'), GOVDE.indexOf('begin'));
  assert.doesNotMatch(declare, /\bogrenci\s+jsonb/);
  assert.match(declare, /\bilan_sonucu\s+jsonb/);
  assert.match(GOVDE, /ilan_sonucu\s*:=\s*public\.ogrenci_ilan_bildirimleri\(\)/);
  assert.match(GOVDE, /return ilan_sonucu \|\|/);
});

test('haftalık özet pazartesi, pazartesi koşusu yoksa salı', () => {
  assert.match(GOVDE, /extract\(isodow from bugun\) = 1/);
  assert.match(GOVDE, /extract\(isodow from bugun\) = 2[\s\S]*?not exists[\s\S]*?is_adi = 'gunluk_bildirimler'[\s\S]*?= bugun - 1/);
  // Aynı ISO haftası tek özet: salı telafisi pazartesiyle çakışmıyor.
  assert.match(GOVDE, /'haftalik-ozet:' \|\| ogrenci::text \|\| ':' \|\| to_char\(bugun, 'IYYY-IW'\)/);
});

test('yalnız servis rolü çalıştırabiliyor', () => {
  assert.match(GOVDE, /revoke all on function public\.gunluk_bildirimler\(\) from public, anon, authenticated/);
  assert.match(GOVDE, /grant execute on function public\.gunluk_bildirimler\(\) to service_role/);
});

test('kayıt kutusu ve ayar anahtarı aynı izin metnini gösteriyor', () => {
  assert.match(ESLESME_RIZA_METNI, /staj ve iş ilanlarını/);
  assert.match(ESLESME_RIZA_METNI, /burs/);
  assert.equal(ESLESME_RIZA_METNI_SURUMU, 1);
  const modal = oku('src/components/AuthModal.tsx');
  assert.match(modal, /\{ESLESME_RIZA_METNI\}/);
  assert.doesNotMatch(modal, /Yeni staj ilanı ve burs duyurularını e-posta ile almak/);
  assert.match(oku('src/components/EslesmeEpostasiAnahtari.tsx'), /from '\.\.\/lib\/eslesme-riza\.mjs'/);
});

test('kayıt, onaylanan metnin sürümünü metadataya yazıyor', () => {
  /* Kayıt meta verisi B4-0'dan beri ortak modülde; auth.ts onu kullanıyor. */
  assert.match(oku('src/lib/auth.ts'), /data: ogrenciKayitMetaVerisi\(input\)/);
  const sozlesme = oku('src/lib/auth-sozlesmesi.mjs');
  assert.match(sozlesme, /marketing_consent_metin_surumu: ESLESME_RIZA_METNI_SURUMU/);
  assert.match(sozlesme, /girdi\.marketingConsent \? \{ marketing_consent_metin_surumu/);
});

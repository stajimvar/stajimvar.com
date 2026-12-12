/**
 * KAYIT VE ŞİFRE SÖZLEŞMESİ (B4-0): auth.ts'ten saf modüle taşındı; web
 * davranışı aynı kalmalı. Beklenen nesneler, taşımadan önce auth.ts'te satır
 * içinde kurulan nesnenin birebir kopyası.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ESLESME_RIZA_METNI_SURUMU } from '../src/lib/eslesme-riza.mjs';
import { KVKK_VERSION, SIFRE_EN_AZ, ogrenciKayitMetaVerisi, sifreSorunu } from '../src/lib/auth-sozlesmesi.mjs';

test('KVKK sürümü ve şifre alt sınırı taşımadan önceki değerler', () => {
  assert.equal(KVKK_VERSION, '2026-11-v3');
  assert.equal(SIFRE_EN_AZ, 8);
});

test('öğrenci kayıt meta verisi eski satır içi nesneyle birebir aynı', () => {
  assert.deepEqual(ogrenciKayitMetaVerisi({ fullName: '  Ada Yılmaz ' }), {
    full_name: 'Ada Yılmaz',
    role: 'student',
    kvkk_consent: true,
    kvkk_consent_version: '2026-11-v3',
    marketing_consent: false,
  });
  assert.deepEqual(ogrenciKayitMetaVerisi({ fullName: 'Ada', marketingConsent: true, niyet: 'isveren' }), {
    full_name: 'Ada',
    role: 'student',
    kvkk_consent: true,
    kvkk_consent_version: '2026-11-v3',
    marketing_consent: true,
    marketing_consent_metin_surumu: ESLESME_RIZA_METNI_SURUMU,
    kayit_niyeti: 'isveren',
  });
  assert.deepEqual(ogrenciKayitMetaVerisi({ fullName: 'Ada', marketingConsent: false, niyet: 'ogrenci' }), {
    full_name: 'Ada',
    role: 'student',
    kvkk_consent: true,
    kvkk_consent_version: '2026-11-v3',
    marketing_consent: false,
  });
});

test('şifre kuralı aynı mesajlar', () => {
  assert.equal(sifreSorunu('abc1234'), 'Şifre en az 8 karakter olmalı.');
  assert.equal(sifreSorunu('12345678'), 'Şifre en az bir harf içermeli.');
  assert.equal(sifreSorunu('abcdefgh'), 'Şifre en az bir rakam içermeli.');
  assert.equal(sifreSorunu('çalışkan1'), null);
});

test('auth.ts aynı adları yeniden dışa aktarıyor, kendi kopyasını tutmuyor', () => {
  const auth = readFileSync(new URL('../src/lib/auth.ts', import.meta.url), 'utf8');
  assert.match(auth, /from '\.\/auth-sozlesmesi\.mjs'/);
  assert.match(auth, /export \{ KVKK_VERSION, SIFRE_EN_AZ, sifreSorunu \};/);
  assert.match(auth, /data: ogrenciKayitMetaVerisi\(input\)/);
  assert.doesNotMatch(auth, /KVKK_VERSION\s*=\s*'/);
  assert.doesNotMatch(auth, /function sifreSorunu/);
});

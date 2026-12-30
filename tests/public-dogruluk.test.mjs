import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITE_ICI_BASVURU_ACIK, UYE_GIRISI_ACIK } from '../src/lib/acik-site.mjs';

/*
  PUBLIC METİN — ÜRÜNÜN GERÇEĞİ

  Kurumsal sayfalar üründen geride kalmıştı: CV yükleme aylardır
  çalışırken sayfa "henüz yapamıyoruz" diyordu, günlük bağlantı
  kontrolü kapanan ilanları düşürürken sayfa "bu otomatik düşürme şu an
  devre dışı" diyordu.

  İki yönlü kural:
    ÜRÜNDE VAR OLANA "YOK" DENMEYECEK.
    ÜRÜNDE OLMAYANA "VAR" DENMEYECEK.
*/

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');
const kurumsal = oku('src/components/CorporatePages.tsx');

/* ------------------------------- 2. olmayana "var" denmiyor */

test('otomatik düşürme "devre dışı" denmiyor', () => {
  /*
    Günlük bağlantı kontrolü kaynağı kapanan ilanı gerçekten
    düşürüyor (scripts/ilan-baglanti-kontrol.mjs → status='closed').
  */
  assert.ok(
    !/Bu otomatik düşürme şu an devre dışı/.test(kurumsal),
    'çalışan kapanma tespiti "devre dışı" diye anlatılıyor',
  );
  assert.match(kurumsal, /her gün/);
});

test('geçici hataların ilanı kapatmadığı yazıyor', () => {
  /* Gerçek davranış: yalnız 404/410 ve sayfanın kendi kapandı metni. */
  assert.match(kurumsal, /Geçici erişim hataları tek başına/);
});

test('doğrulanmamış büyük sayı vaadi yok', () => {
  for (const abarti of ['binlerce ilan', "Türkiye'deki tüm staj", 'tüm staj ilanları']) {
    assert.ok(!kurumsal.includes(abarti), `doğrulanmamış vaat: ${abarti}`);
  }
});

/* ------------------------------------ 3. iki ilan modeli */

test('üyeliksiz model anlatılıyor: başvuru ve özgeçmiş alınmıyor', () => {
  /*
    30 Aralık 2026: üyelik ve site içi başvuru kapalı (lib/acik-site).
    Hakkımızda sayfası kapalı akışı "yapabiliyoruz" diye anlatmamalı.
    Ayarlar geri açılırsa metin de değişmeli.
  */
  assert.deepEqual([UYE_GIRISI_ACIK, SITE_ICI_BASVURU_ACIK], [false, false]);
  assert.match(kurumsal, /başvuru ve özgeçmiş almıyoruz/);
  assert.match(kurumsal, /doğrudan şirkete gidiyor/);
  assert.match(kurumsal, /Üyelik yenileniyor/);
  assert.doesNotMatch(kurumsal, /başvuru siteden çıkmadan|Üç ilan modelimiz var|işareti şirkete gitmiyor/);
});

/* -------------------------------- 4. tarama sıklığı gerçek */

test('tarama ve bağlantı kontrolü sıklığı ayrı ayrı doğru', () => {
  /*
    Ölçüldü: tarama cron "17 * * * *" (saatlik), bağlantı kontrolü
    cron "40 4 * * *" (günlük). Sayfa ikisini tek cümlede
    birleştiriyordu.
  */
  assert.match(kurumsal, /saatte bir taranıyor/);
  assert.match(kurumsal, /her\s*\n?\s*gün yeniden kontrol/);
});

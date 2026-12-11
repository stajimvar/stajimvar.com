import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ana = readFileSync('src/data/rehberler.tsx', 'utf8');
const burs = readFileSync('src/data/rehber-yazilari/burs.tsx', 'utf8');
const yurt = readFileSync('src/data/rehber-yazilari/yurt.tsx', 'utf8');

/*
  BU TEST NEYİ KORUYOR (10 Aralık 2026)

  KYK rehberlerinde resmî kaynakla çelişen üç cümle vardı:

  1. "alınan tutara kanunda tanımlı bir artış uygulanarak hesaplanıyor":
     KYGM Genel Bilgiler ve SSS, borcun öğrenciye ödenen miktar kadar
     olduğunu söylüyor (351 sayılı Kanun).
  2. Erken ödemede "indirim" ima ediliyordu: KYGM erken ödemede indirim
     uygulanmadığını yazıyor.
  3. "Lisansüstüne devam edersem ödeme genellikle ertelenir": resmî
     erteleme sebepleri arasında lisansüstü öğrenim yok.

  Ayrıca 2026-2027 takvimi artık tarihli ve kaynaklı yazılıyor; 2027-2028
  için açıklanmamış tarih uydurulmuyor.
*/

test('KYK borcu artışla hesaplanmıyor, verilen miktar kadar', () => {
  for (const [ad, metin] of [['rehberler', ana], ['burs', burs]]) {
    assert.doesNotMatch(metin, /artış uygulanarak/, `${ad}: borç verilen miktar kadar`);
  }
  assert.match(burs, /ödenen miktar kadar|verilen miktar kadar/);
});

test('erken ödemede indirim ve lisansüstü ertelemesi vaat edilmiyor', () => {
  assert.doesNotMatch(burs, /varsa indirimi/);
  assert.doesNotMatch(burs, /Lisansüstüne devam edersem ödeme genellikle ertelenir/);
});

test('2026-2027 KYK tarihleri resmî duyuruya bağlı yazılıyor', () => {
  assert.match(ana, /12-16 Ekim 2026/);
  assert.match(ana, /6 Kasım 2026/);
  assert.match(ana, /kygm\.gsb\.gov\.tr\/HaberDetaylari\/1\/10008\/305967/, 'ödeme takvimi duyurusu kaynak olmalı');
  assert.match(yurt, /25-29 Ağustos 2026/);
  assert.match(yurt, /302548-yurt-basvurulari-duyurusu/);
});

test('2027-2028 tarihleri uydurulmuyor', () => {
  for (const metin of [ana, burs, yurt]) {
    assert.doesNotMatch(metin, /(Ekim|Ağustos|Kasım) 2027/, 'açıklanmamış KYK tarihi yazılmamalı');
  }
  assert.match(ana, /henüz açıklanmadı/);
  assert.match(yurt, /henüz açıklanmadı|tarih henüz yok/);
});

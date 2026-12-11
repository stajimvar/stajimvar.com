/**
 * MOBİL REHBER VERİSİ (11 Aralık 2026, mobil A3) — bkz. src/lib/rehber-mobil-verisi.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { ogrenciRehberleri, rehberKayitlari } from '../src/lib/rehber-mobil-verisi.mjs';

const oku = (yol) => readFileSync(new URL(`../${yol}`, import.meta.url), 'utf8');

test('ön render çıktısı mobil kayda dönüşüyor; tarih uydurulmuyor', () => {
  const [k] = rehberKayitlari({
    'ornek-rehber': { baslik: 'Başlık', ozet: 'Özet', kategori: 'ogrenci', konu: 'staj', govde: '<p>Gövde</p>', gizli: 'x' },
  });
  assert.equal(k.slug, 'ornek-rehber');
  assert.equal(k.html, '<p>Gövde</p>');
  assert.equal(k.guncelleme, null);
  assert.deepEqual(k.sss, []);
  assert.ok(!('gizli' in k) && !('govde' in k));
});

test('öğrenci uygulaması işveren rehberlerini gizliyor, içerik silinmiyor', () => {
  const kayitlar = [{ slug: 'a', kategori: 'ogrenci' }, { slug: 'b', kategori: 'isveren' }];
  assert.deepEqual(ogrenciRehberleri(kayitlar).map((r) => r.slug), ['a']);
  assert.equal(kayitlar.length, 2);
});

test('işveren kategorisi yalnız isveren.tsx\'teki 5 yazıda', () => {
  const dosyalar = ['src/data/rehberler.tsx', ...readdirSync(new URL('../src/data/rehber-yazilari/', import.meta.url)).map((d) => `src/data/rehber-yazilari/${d}`)];
  const sayilar = Object.fromEntries(dosyalar.map((d) => [d, (oku(d).match(/kategori: 'isveren'/g) ?? []).length]));
  assert.equal(sayilar['src/data/rehber-yazilari/isveren.tsx'], 5);
  assert.equal(Object.values(sayilar).reduce((a, b) => a + b, 0), 5);
});

test('ön render dosyayı yazıyor ve eksikse derlemeyi durduruyor', () => {
  const o = oku('scripts/onrender.mjs');
  assert.match(o, /const kayitlar = rehberKayitlari\(cizilen\);/);
  assert.match(o, /kayitlar\.length !== rehberler\.length/);
  assert.match(o, /path\.join\(dist, 'mobil', 'rehber-veri\.json'\)/);
});

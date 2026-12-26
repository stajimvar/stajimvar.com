/**
 * REHBER DÖNÜŞÜMLÜ PANO (19 Aralık 2026): beş banner, her biri yayındaki
 * gerçek bir fırsata gidiyor; görselin üstüne metin bindirilmiyor.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { REHBER_BANNERLARI, gosterilecekBannerlar, PANO_ARALIGI } from '../src/lib/rehber-bannerlari.mjs';

const PANO = readFileSync(new URL('../src/components/RehberBannerPanosu.tsx', import.meta.url), 'utf8');
const REHBER = readFileSync(new URL('../src/components/RehberMerkezi.tsx', import.meta.url), 'utf8');

test('beş banner, kullanıcının istediği sırayla ve fırsat sayfalarına', () => {
  assert.deepEqual(
    REHBER_BANNERLARI.map((b) => b.slug),
    [
      'teknofest-yarismalari',
      'tubitak-2213-a-yurt-disi-doktora-bursu',
      'esenler-egitim-destegi',
      'ibb-ogrenci-yurtlari-basvurusu',
      'erasmus-ogrenim-hareketliligi',
    ],
  );
  assert.match(PANO, /const yol = `\/firsatlar\/\$\{b\.slug\}`;/);
});

test('hazır bannerın dört görsel dosyası var', () => {
  for (const b of REHBER_BANNERLARI.filter((x) => x.gorselHazir)) {
    for (const g of ['genis-1086.avif', 'genis-2172.avif', 'genis-1086.webp', 'genis-2172.webp', 'dar-540.avif', 'dar-1080.avif', 'dar-540.webp', 'dar-1080.webp']) {
      const yol = new URL(`../public/rehber-bannerlari/${b.dosya}-${g}`, import.meta.url);
      assert.ok(existsSync(yol), `${b.dosya}-${g} yok`);
    }
  }
});

test('görseli hazır olmayan ve son tarihi geçen banner gösterilmiyor', () => {
  const liste = [
    { id: 'a', gorselHazir: true },
    { id: 'b', gorselHazir: false },
    { id: 'c', gorselHazir: true, sonTarih: '2026-12-31' },
  ];
  assert.deepEqual(gosterilecekBannerlar(liste, new Date('2026-12-19T10:00:00Z')).map((b) => b.id), ['a', 'c']);
  assert.deepEqual(gosterilecekBannerlar(liste, new Date('2027-01-01T10:00:00Z')).map((b) => b.id), ['a']);
});

test('dönüş 5–7 sn, fare ve odakta duruyor, hareketi azalt tercihine uyuyor', () => {
  assert.ok(PANO_ARALIGI >= 5000 && PANO_ARALIGI <= 7000);
  assert.match(PANO, /onMouseEnter=\{\(\) => setDurdu\(true\)\}/);
  assert.match(PANO, /matches\?\.\(':focus-visible'\)\) setDurdu\(true\)/);
  assert.match(PANO, /prefers-reduced-motion: reduce/);
  assert.match(PANO, /aria-current=\{i === sira \? 'true' : undefined\}/);
  assert.match(PANO, /transition-opacity duration-700/);
});

test('pano ince şerit: masaüstünde 4,5:1, telefonda 3:1', () => {
  assert.match(PANO, /aspect-\[3\/1\][^"]*sm:aspect-\[9\/2\]/);
  assert.match(PANO, /media="\(min-width: 640px\)"/);
});

test('rehber sayfası: pano ve kategori menüsü, h1 yerinde', () => {
  assert.match(REHBER, /<RehberBannerPanosu onNavigate=\{onNavigate\} \/>/);
  for (const etiket of ['Staj', 'CV ve Mülakat', 'Burs ve KYK', 'Yurt Dışı', 'Üniversite Hayatı', 'Yurt ve Barınma', 'İlk İş ve Kariyer']) {
    assert.match(REHBER, new RegExp(`etiket: '${etiket}'`));
  }
  assert.doesNotMatch(REHBER, /etiket: 'Tümü'/);
  assert.match(REHBER, /<h1 className="sr-only">Öğrenci rehberleri, tek listede\.<\/h1>/);
});

/** Akış kartında fotoğraf kendi oranında, kırpılmadan (29 Aralık 2026, kullanıcı isteği). */
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { cerceveOrani, cerceveyiDolduruyorMu, fotografOrani, genisCerceveOrani } from '../src/lib/fotograf-orani.mjs';

const adres = (yol) => new URL(`../src/components/sosyal/${yol}`, import.meta.url);
const F = readFileSync(adres('PaylasimFotograflari.tsx'), 'utf8');
const KART = readFileSync(adres('AkisKarti.tsx'), 'utf8');

test('çerçeve ilk fotoğrafın oranı; ölçü yoksa 4:5, 9:16’dan uzunu 9:16', () => {
  assert.equal(cerceveOrani(fotografOrani(1080, 1440)), 0.75);
  assert.equal(cerceveOrani(fotografOrani(1920, 1080)), 1920 / 1080);
  assert.equal(cerceveOrani(fotografOrani(1000, 3000)), 9 / 16);
  for (const [g, y] of [[null, null], [0, 100], [100, null]]) assert.equal(cerceveOrani(fotografOrani(g, y)), 0.8);
});

test('geniş ekranda çerçeve 3:4 ile 1.91:1 arasında; aradaki oran değişmiyor', () => {
  for (const [ilk, beklenen] of [[9 / 16, 0.75], [0.75, 0.75], [1, 1], [16 / 9, 16 / 9], [3, 1.91], [null, 0.8]]) {
    assert.equal(genisCerceveOrani(ilk), beklenen);
  }
});

test('dolgu yalnız oran farklıysa; yuvarlama farkı boşluk sayılmıyor', () => {
  assert.equal(cerceveyiDolduruyorMu(1079 / 1440, 0.75), true);
  assert.equal(cerceveyiDolduruyorMu(1, 0.75), false);
  assert.equal(cerceveyiDolduruyorMu(null, 0.8), false);
});

test('geniş ekranda fotoğraf kaplıyor, telefonda tam; düğme yok, çubuk gizli, şerit klavyeyle geziliyor', () => {
  assert.match(F, /\$\{genis \? 'object-cover' : 'object-contain'\}/);
  /* Bulanık kopya yalnız telefonda; yükseklik sınırı yanlarda şerit açıyordu. */
  assert.match(F, /\{!genis && !cerceveyiDolduruyorMu\(orani\(g\), cerceve\) && \(/);
  assert.doesNotMatch(F, /max-h-/);
  assert.match(F, /\[scrollbar-width:none\] \[&::-webkit-scrollbar\]:hidden/);
  assert.match(F, /tabIndex: 0/);
  assert.match(KART, /<PaylasimFotograflari/);
  assert.doesNotMatch(KART + F, /Tamamını gör|aspect-\[4\/5\]|max-w-\[520px\]/);
  assert.equal(existsSync(adres('KisalanGorsel.tsx')), false);
});

test('seride ok düğmeleri yalnız geniş ekranda; uçta sökülüyor, odak şeride geçiyor', () => {
  assert.match(F, /\{genis && seri && sira > 0 && okDugmesi\(-1\)\}/);
  assert.match(F, /\{genis && seri && sira < gorseller\.length - 1 && okDugmesi\(1\)\}/);
  assert.match(F, /'Önceki fotoğraf' : 'Sonraki fotoğraf'/);
  assert.match(F, /type="button"\n\s*data-yon=\{yon\}/);
  assert.match(F, /h-11 w-11 [^`]*\$\{ODAK_HALKASI\}/);
  assert.match(F, /o\.stopPropagation\(\);\n\s*kaydir\(yon\);/);
  /* Hızlı tıklama yarım kaymadan değil hedeften sayıyor; başa sarma yok. */
  assert.match(F, /const yeni = \(hedef\.current \?\? sira\) \+ yon;\n\s*if \(!k \|\| yeni < 0 \|\| yeni >= gorseller\.length\) return;/);
  assert.match(F, /serit\.current\.focus\(\{ preventScroll: true \}\)/);
  assert.match(F, /motion-reduce:scroll-auto/);
});

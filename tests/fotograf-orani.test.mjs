/** Akış kartında fotoğraf kendi oranında, kırpılmadan (29 Aralık 2026, kullanıcı isteği). */
import { readFileSync, existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { cerceveOrani, cerceveyiDolduruyorMu, fotografOrani } from '../src/lib/fotograf-orani.mjs';

const adres = (yol) => new URL(`../src/components/sosyal/${yol}`, import.meta.url);
const F = readFileSync(adres('PaylasimFotograflari.tsx'), 'utf8');
const KART = readFileSync(adres('AkisKarti.tsx'), 'utf8');

test('çerçeve ilk fotoğrafın oranı; ölçü yoksa 4:5, 9:16’dan uzunu 9:16', () => {
  assert.equal(cerceveOrani(fotografOrani(1080, 1440)), 0.75);
  assert.equal(cerceveOrani(fotografOrani(1920, 1080)), 1920 / 1080);
  assert.equal(cerceveOrani(fotografOrani(1000, 3000)), 9 / 16);
  for (const [g, y] of [[null, null], [0, 100], [100, null]]) assert.equal(cerceveOrani(fotografOrani(g, y)), 0.8);
});

test('dolgu yalnız oran farklıysa; yuvarlama farkı boşluk sayılmıyor', () => {
  assert.equal(cerceveyiDolduruyorMu(1079 / 1440, 0.75), true);
  assert.equal(cerceveyiDolduruyorMu(1, 0.75), false);
  assert.equal(cerceveyiDolduruyorMu(null, 0.8), false);
});

test('fotoğraf kırpılmıyor, düğme yok, çubuk gizli, şerit klavyeyle geziliyor', () => {
  assert.match(F, /absolute inset-0 h-full w-full object-contain/);
  /* `object-cover` yalnız bulanık dolguda. */
  assert.deepEqual(F.match(/className="[^"]*object-cover[^"]*"/g)?.map((s) => /blur-2xl brightness-50/.test(s)), [true]);
  assert.match(F, /md:max-h-\[min\(85vh,820px\)\]/);
  assert.match(F, /\[scrollbar-width:none\] \[&::-webkit-scrollbar\]:hidden/);
  assert.match(F, /tabIndex: 0/);
  assert.match(KART, /<PaylasimFotograflari/);
  assert.doesNotMatch(KART + F, /Tamamını gör|aspect-\[4\/5\]|max-w-\[520px\]/);
  assert.equal(existsSync(adres('KisalanGorsel.tsx')), false);
});

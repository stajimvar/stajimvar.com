/**
 * PROFİL FOTOĞRAFINI DÖNDÜRME (28 Aralık 2026, kullanıcı isteği). Pikseller
 * tarayıcıda ölçüldü (0/90/180/270, elle döndürülmüş referansla); burada
 * bozulursa sessizce geri gelecek üç kural tutuluyor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const YUKLEME = oku('src/components/sosyal/ProfilFotografiYukleme.tsx');
const CV = oku('src/components/CvOlusturucu.tsx');

test('her açı özgün dosyadan; geç kalan istek ekrana gelmiyor ve adresi bırakılıyor', () => {
  assert.match(YUKLEME, /kareyeCevir\(yeni\.dosya, \{ x: 0\.5, y: 0\.5, yakinlik: 1, aci: yeni\.aci \}\)/);
  assert.match(YUKLEME, /if \(sira !== istek\.current\) \{\s*URL\.revokeObjectURL\(hazir\.onizleme\);\s*return;/);
  assert.match(YUKLEME, /URL\.revokeObjectURL\(secilenRef\.current\.onizleme\);\s*kaynak\.current = yeni;/);
});

test('CV kırpması: ekrandaki hâlin karesi hazır olmadan kaydedilemiyor', () => {
  assert.match(CV, /const kareGuncel = kare !== null && kare\.kirpma === kirpma;/);
  assert.match(CV, /disabled=\{!kareGuncel \|\| durum === 'gonderiliyor'\}/);
});

test('iki ekranda da adı olan düğme', () => {
  for (const k of [YUKLEME, CV]) assert.match(k, /onClick=\{dondur\}[^>]*aria-label="Fotoğrafı saat yönünde döndür"/);
});

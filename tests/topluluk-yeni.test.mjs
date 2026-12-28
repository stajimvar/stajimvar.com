/**
 * TOPLULUK (28 Aralık 2026, kullanıcı tasarımı): haftanın sorusu, sade kutu,
 * yazılı eylemler, kısaltılmış fotoğraf, kırpılmamış kulüp görselleri;
 * bildirim şeridi açık sohbeti örtmüyor.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HAFTANIN_SORULARI, haftaNumarasi, haftaninSorusu, soruyuKutuyaYaz } from '../src/lib/haftanin-sorusu.mjs';

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const S = 'src/components/sosyal/';
const KART = oku(`${S}AkisKarti.tsx`);

test('hafta Türkiye saatiyle pazartesi dönüyor; soru hafta boyunca aynı', () => {
  /* 28 Aralık 2026 pazartesi; gece yarısı TR = 21:00 UTC. */
  const once = new Date('2026-12-27T20:59:59Z');
  const sonra = new Date('2026-12-27T21:00:00Z');
  const pazar = new Date('2027-01-03T20:59:59Z');
  assert.equal(haftaNumarasi(sonra), haftaNumarasi(once) + 1);
  assert.equal(haftaninSorusu(sonra), HAFTANIN_SORULARI[0]);
  assert.equal(haftaninSorusu(sonra), haftaninSorusu(pazar));
  assert.notEqual(haftaninSorusu(once), haftaninSorusu(sonra));
});

test('sorular benzersiz, soru işaretiyle bitiyor, cevaba yer kalıyor', () => {
  assert.equal(new Set(HAFTANIN_SORULARI).size, HAFTANIN_SORULARI.length);
  for (const s of HAFTANIN_SORULARI) assert.ok(s.endsWith('?') && s.length <= 80, s);
});

test('soru kutuya yazılırken yarım kalmış yazı silinmiyor, soru iki kez eklenmiyor', () => {
  assert.equal(soruyuKutuyaYaz('A?'), 'A?\n');
  assert.equal(soruyuKutuyaYaz('A?', 'yarım'), 'A?\nyarım');
  assert.equal(soruyuKutuyaYaz('A?', 'A?\ncevap'), 'A?\ncevap');
});

test('yazılı eylemler yalnız Topluluk akışında; sayı yoksa sayı yazılmıyor', () => {
  assert.match(oku(`${S}AgimSayfasi.tsx`), /^\s+yazili$/m);
  for (const y of ['KulupSayfasi', 'PaylasimSayfasi', 'ProfilPaylasimListesi']) assert.doesNotMatch(oku(`${S}${y}.tsx`), /\byazili\b/);
  assert.match(KART, /> 0 \? `\$\{begeni!\.adet\} beğeni` : 'Beğen'/);
  assert.match(KART, /> 0 \? `\$\{yorumSayisi\} yorum` : 'Yorum yap'/);
  assert.match(KART, /\{yazili && paylasim\.yazar\.sirketId && \(/);
});

test('uzun fotoğraf kısalıyor ve bunu söylüyor; yatay fotoğraf kesilmiyor', () => {
  const g = oku(`${S}KisalanGorsel.tsx`);
  assert.match(g, /Tamamını gör/);
  assert.match(g, /aria-expanded=\{acik\}/);
  assert.match(g, /if \(!kisalir\) \{[\s\S]*?object-contain/);
});

test('kulüp görseli 32:17 ve kırpılmıyor; üye sayısı ve katılma isteği yok; hata "kulübün yok" demiyor', () => {
  const k = oku(`${S}ToplulukKulupleri.tsx`).replace(/\/\*[\s\S]*?\*\//g, '');
  assert.match(k, /aspect-\[32\/17\]/);
  assert.doesNotMatch(k, /object-cover|uyeSayisi|sosyalToplulugaKatil/);
  assert.match(k, /if \(veri\.durum === 'hata'\) return null;/);
});

test('bildirim şeridi açık sohbet penceresinin soluna kayıyor', () => {
  assert.match(oku('src/App.tsx'), /right-\[calc\(1\.5rem\+var\(--mesaj-pencereleri-genisligi,0px\)\)\]/);
  const p = oku('src/components/mesaj/MesajPencereleri.tsx');
  assert.match(p, /setProperty\('--mesaj-pencereleri-genisligi'/);
  assert.match(p, /removeProperty\('--mesaj-pencereleri-genisligi'\)/);
});

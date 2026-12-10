import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/*
  FAZ B-2 ARAYÜZÜ — alan tamamlama kartı (kullanıcı kararları 8 Aralık 2026)
  Zorunlu değil, kapatılabilir; bölüm seçiminde alan önizlemesi; listede
  olmayan bölüm için talep; ortak programda 45 alandan seçim.
*/

const oku = (y) => readFileSync(new URL(`../${y}`, import.meta.url), 'utf8');
const yorumsuz = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const kart = oku('src/components/sosyal/AlanTamamlamaKarti.tsx');
const parca = oku('src/components/sosyal/MeslekiAlanParcalari.tsx');
const agim = oku('src/components/sosyal/AgimSayfasi.tsx');
const sorgu = oku('src/lib/queries/mesleki-alan.ts');

test('kart zorunlu değil: kapatılabilir, 7 gün görünmez, depolama hatası kartı kırmıyor', () => {
  assert.match(kart, /aria-label="Kartı kapat"/);
  assert.match(kart, /const KAPALI_SURE = 7 \* 24 \* 60 \* 60 \* 1000;/);
  assert.match(kart, /İsteğe bağlı/);
  assert.equal((yorumsuz(kart).match(/try \{/g) ?? []).length >= 2, true);
});

test('bölüm seçiminde alan önizlemesi; önizleme gelmeden kaydet kapalı', () => {
  assert.match(kart, /Bu bölümle alanın:/);
  assert.match(kart, /bolumAlanOnizlemesi\(bolum\.id\)/);
  assert.match(kart, /disabled=\{!seciliSlug \|\| onizleme\.durum !== 'hazir' \|\| islemde\}/);
  assert.match(kart, /await sosyalBolumSec\(seciliSlug\)/);
});

test('listede olmayan bölüm: alan seçimi yok, mevcut bölüm talebi akışı', () => {
  assert.match(kart, /Bölümüm listede yok/);
  assert.match(kart, /<BolumTalebi kip="bolum-yok" kullaniciId=\{kullaniciId\} bolum=\{null\}/);
  /* Bölümsüz dalda 45 alan seçici çizilmiyor: seçici yalnız bölümü olan (ortak program) dalda. */
  assert.match(yorumsuz(kart), /\{!bolumYok \? \(\s*<MeslekiAlanSecici onKaydedildi=\{onTamamlandi\} \/>/);
});

test('ortak program: 45 alan üst kategoriye göre, sunucu kuralı (30 gün) cümlesi', () => {
  assert.match(kart, /<optgroup key=\{g\.k\} label=\{g\.ad\}>/);
  assert.match(kart, /await meslekiAlanSec\(secili\)/);
  assert.match(sorgu, /Mesleki alanını 30 günde bir değiştirebilirsin\. Bir sonraki değişiklik/);
});

test('kart yalnız alanı olmayanda; seçilen alanda not ve değiştirme; veri yeniden okunuyor', () => {
  assert.match(parca, /if \(!veri\.alan && kullaniciId && onAlanDegisti\) \{/);
  assert.match(parca, /veri\.kaynak === 'secim'/);
  assert.match(parca, /Alanımı değiştir/);
  assert.match(agim, /onAlanDegisti=\{\(\) => setTazeleme\(\(n\) => n \+ 1\)\}/);
  assert.match(parca, /\}, \[kullaniciId, bolumId, haricAnahtari, yenile\]\);/);
});

test('profil: seçilen alan notu; veri profilinMeslekiAlani üzerinden', () => {
  const g = oku('src/components/sosyal/SosyalProfilGorunumu.tsx');
  assert.match(g, /profilinMeslekiAlani\(profil\.profilId, profil\.bolumId\)/);
  assert.match(g, /\(seçilen alan\)/);
});

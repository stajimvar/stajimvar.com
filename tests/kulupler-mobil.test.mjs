/**
 * TÜM KULÜPLER — TELEFON YERLEŞİMİ (24 Aralık 2026, kullanıcı isteği):
 * karşılama alanı, yalnız gerçek faydalar, arama + süzgeç, yatay kartlar
 * ve belirgin eylem. Masaüstü sunumu değişmedi.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { KULUP_ACIKLAMALARI, KULUP_GORSELI_OLANLAR, kulupAciklamasi } from '../src/lib/kulup-kategorileri.mjs';

const oku = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const yorumsuz = (k) => k.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const MOBIL = yorumsuz(oku('src/components/sosyal/KuluplerMobil.tsx'));
const SAYFA = oku('src/components/sosyal/TopluluklarSayfasi.tsx');

test('lg altında mobil yerleşim çiziliyor; masaüstü afişi ve ızgarası yerinde', () => {
  assert.match(SAYFA, /const genisEkran = useGenisEkran\(\);/);
  assert.match(SAYFA, /if \(!genisEkran\) \{[\s\S]*?<KuluplerMobil\b/);
  assert.match(SAYFA, /afis-1547\.webp/);
  /* Kurallar iki sunumda da aynı bölüm (afiş / "Kurallar" bağlantısının hedefi). */
  assert.equal((SAYFA.match(/\{kurallar\}/g) ?? []).length, 2);
  assert.match(MOBIL, /href="#kulup-kurallari"/);
});

test('faydalar yalnız sitede olan özellikler: etkinlik ve proje vaadi yok', () => {
  assert.doesNotMatch(MOBIL, /[Ee]tkinlik|[Pp]roje/);
  assert.match(MOBIL, /Alanından öğrencilerle tanış/);
  assert.match(MOBIL, /Deneyim ve soru paylaş/);
  assert.match(MOBIL, /Alanındaki ilanları gör/);
});

test('sayı uydurulmuyor: üye sayısı yalnız sunucu verdiğinde, paylaşım sayısı yok', () => {
  assert.match(MOBIL, /topluluk\.uyeSayisi !== null &&/);
  assert.doesNotMatch(MOBIL, /paylaşım<|paylasimSayisi/i);
});

test('kart eylemi: üyede Kulübe Git, bölüme açıkta Kulübe Katıl, ötekinde Kulübü Keşfet', () => {
  assert.match(MOBIL, /'Kulübe Katıl'/);
  assert.match(MOBIL, /Kulübe Git/);
  assert.match(MOBIL, /Kulübü Keşfet/);
  assert.match(MOBIL, /onClick=\{\(\) => onKatil\(t\)\}/);
});

test('24 kulübün kısa açıklaması var; yeni kulüp genel cümle alıyor', () => {
  for (const s of KULUP_GORSELI_OLANLAR) assert.ok(KULUP_ACIKLAMALARI[s], s);
  assert.equal(Object.keys(KULUP_ACIKLAMALARI).length, 24);
  assert.equal(kulupAciklamasi('yeni-alan', 'Yeni Alan'), 'Yeni Alan alanına ilgi duyan öğrenciler.');
});
